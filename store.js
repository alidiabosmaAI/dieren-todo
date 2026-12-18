// Opslag: op je eigen PocketBase-server (inloggen met e-mail en wachtwoord,
// taken op al je apparaten) of, zonder server in config.js, alleen in deze browser.

import { server } from './config.js';

const copy = o => JSON.parse(JSON.stringify(o ?? null));

// h: { onAuth(user|null), onTasks(arr), onLists(arr), onMeta(obj|null), onError(msg), onSync(state) }
export async function createStore(h) {
  if (server === null || server === undefined) return localStore(h);
  try {
    return await serverStore(h);
  } catch (e) {
    console.error(e);
    h.onError('De verbinding met de server lukt niet. Controleer je internet en herlaad de pagina.');
    return { mode: 'error', signIn() {}, signOut() {}, put() {} };
  }
}

/* ---------- alleen deze browser ---------- */
function localStore(h) {
  const K = 'dierenTodo.v1';
  const d = { tasks: [], lists: [], stats: null };
  try {
    const old = localStorage.getItem(K) ? null : JSON.parse(localStorage.getItem('caviaTodo.v1') || 'null');
    const j = old || JSON.parse(localStorage.getItem(K) || '{}');
    d.tasks = j.tasks || []; d.lists = j.lists || []; d.stats = j.stats || null;
  } catch (e) { /* lege start */ }
  const save = () => { try { localStorage.setItem(K, JSON.stringify(d)); } catch (e) { /* vol of geblokkeerd */ } };
  setTimeout(() => {
    h.onAuth({ name: '', local: true });
    h.onTasks(copy(d.tasks)); h.onLists(copy(d.lists)); h.onMeta(copy(d.stats));
  });
  return {
    mode: 'local',
    signIn() {}, signOut() {},
    put(kind, id, data) {
      if (kind === 'meta') d.stats = copy(data);
      else {
        const arr = d[kind], i = arr.findIndex(x => x.id === id);
        if (data === null) { if (i >= 0) arr.splice(i, 1); }
        else if (i >= 0) arr[i] = copy(data);
        else arr.push(copy(data));
      }
      save();
    },
  };
}

/* ---------- eigen server (PocketBase) ---------- */
async function serverStore(h) {
  const { default: PocketBase } = await import('./vendor/pocketbase.es.mjs');
  const pb = new PocketBase(server || location.origin);
  pb.autoCancellation(false);
  const col = () => pb.collection('items');

  let cache = new Map(), unsub = null, emitTimer = null;
  const chains = new Map();   // één schrijfactie tegelijk per item
  const pending = new Map();  // nog niet bevestigd door de server

  const emit = () => {
    clearTimeout(emitTimer);
    emitTimer = setTimeout(() => {
      const t = [], l = []; let m = null;
      for (const r of cache.values()) {
        if (r.kind === 'tasks') t.push({ ...r.data, id: r.key });
        else if (r.kind === 'lists') l.push({ ...r.data, id: r.key });
        else if (r.kind === 'meta') m = r.data;
      }
      h.onTasks(t); h.onLists(l); h.onMeta(m);
    }, 30);
  };

  // Vast record-id per gebruiker + soort + sleutel, zodat opslaan altijd hetzelfde record raakt.
  async function recId(kind, key) {
    const b = new TextEncoder().encode(pb.authStore.record.id + '|' + kind + '|' + key);
    const d = await crypto.subtle.digest('SHA-256', b);
    return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 15);
  }

  async function write(id, op) {
    if (op.data === null) {
      try { await col().delete(id); } catch (e) { if (e.status !== 404) throw e; }
      return;
    }
    try { await col().update(id, { data: op.data }); }
    catch (e) {
      if (e.status !== 404) throw e;
      await col().create({ id, user: pb.authStore.record.id, kind: op.kind, key: op.key, data: op.data });
    }
  }
  function queue(id, op) {
    const prev = chains.get(id) || Promise.resolve();
    const next = prev.then(() => write(id, op)).then(() => {
      if (pending.get(id) === op) pending.delete(id);
      h.onSync?.(pending.size ? 'wacht' : 'ok');
    }).catch(e => {
      console.error(e);
      if (!e.status) { h.onSync?.('wacht'); return; }   // geen verbinding: later opnieuw
      if (pending.get(id) === op) pending.delete(id);
      h.onError('Opslaan lukte niet. Probeer het opnieuw.');
    });
    chains.set(id, next);
  }
  function retry() { for (const [id, op] of [...pending]) queue(id, op); }
  addEventListener('online', retry);
  setInterval(() => { if (pending.size) retry(); }, 15000);

  async function start() {
    const u = pb.authStore.record;
    h.onAuth({ name: u.name || u.email, email: u.email });
    try {
      const all = await col().getFullList({ batch: 500 });
      cache = new Map(all.map(r => [r.id, r]));
      for (const [id, op] of pending) { if (op.data === null) cache.delete(id); else cache.set(id, { id, ...op }); }
      emit();
      unsub = await col().subscribe('*', e => {
        if (pending.has(e.record.id)) return; // eigen wijziging nog onderweg
        if (e.action === 'delete') cache.delete(e.record.id); else cache.set(e.record.id, e.record);
        emit();
      });
    } catch (e) {
      console.error(e);
      if (e.status === 401 || e.status === 403) { pb.authStore.clear(); h.onAuth(null); }
      else h.onError('Je taken konden niet geladen worden. Herlaad de pagina.');
    }
  }
  async function stop() {
    try { await unsub?.(); } catch (e) { /* al weg */ }
    unsub = null; cache = new Map(); pending.clear();
  }

  if (pb.authStore.isValid) {
    try { await pb.collection('users').authRefresh(); }
    catch (e) { if (e.status) pb.authStore.clear(); }
  }
  setTimeout(() => (pb.authStore.isValid ? start() : h.onAuth(null)));

  return {
    mode: 'server',
    async signIn(email, password) {
      await pb.collection('users').authWithPassword(email, password);
      await start();
    },
    async signOut() { await stop(); pb.authStore.clear(); h.onAuth(null); },
    async put(kind, key, data) {
      if (!pb.authStore.record) return;
      const id = await recId(kind, key);
      const op = { kind, key, data: data === null ? null : copy(data) };
      if (op.data === null) cache.delete(id); else cache.set(id, { id, kind, key, data: op.data });
      pending.set(id, op);
      queue(id, op);
    },
  };
}
