// Opslag. Drie mogelijkheden:
// - GitHub: versleuteld in een privé repository (gratis, op al je apparaten).
// - Eigen PocketBase-server (als config.js een server noemt).
// - Alleen in deze browser.

import { server, dataRepo, githubApi } from './config.js';

const copy = o => JSON.parse(JSON.stringify(o ?? null));
const MODE_KEY = 'dierenTodo.mode';

// h: { onAuth(user|null), onTasks(arr), onLists(arr), onMeta(obj|null), onError(msg), onSync(state) }
export async function createStore(h) {
  if (server !== null && server !== undefined) {
    try {
      return await serverStore(h);
    } catch (e) {
      console.error(e);
      h.onError('De verbinding met de server lukt niet. Controleer je internet en herlaad de pagina.');
      return { mode: 'error', signIn() {}, signOut() {}, put() {} };
    }
  }
  let mode = null;
  try { mode = localStorage.getItem(MODE_KEY); } catch (e) { /* geen opslag */ }
  if (mode === 'local' || !window.crypto?.subtle) return localStore(h);
  return githubStore(h);
}

// Kies "alleen dit apparaat" of ga terug naar het inlogscherm.
export function chooseLocal(on) {
  try { if (on) localStorage.setItem(MODE_KEY, 'local'); else localStorage.removeItem(MODE_KEY); } catch (e) { /* geen opslag */ }
  location.reload();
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

/* ---------- GitHub: versleuteld bestand in een privé repository ---------- */
// Elke gebruiker heeft één bestand: data/<naam>.json in de repository uit config.js.
// De inhoud wordt op het apparaat versleuteld (AES-GCM) met een sleutel uit de
// geheime zin van de gebruiker. GitHub ziet alleen onleesbare tekst.
const GH_KEY = 'dierenTodo.github';
const GH_CACHE = 'dierenTodo.githubCache';
const enc8 = new TextEncoder(), dec8 = new TextDecoder();
function b64(bytes) {
  const a = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000));
  return btoa(s);
}
function unb64(s) {
  const b = atob(s.replace(/\s/g, '')), a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return a;
}
async function deriveKey(pass, salt) {
  const base = await crypto.subtle.importKey('raw', enc8.encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}
async function seal(key, salt, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc8.encode(JSON.stringify(obj)));
  return JSON.stringify({ app: 'dieren-todo', v: 1, salt: b64(salt), iv: b64(iv), ct: b64(ct) });
}
async function open(key, text) {
  const f = JSON.parse(text);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(f.iv) }, key, unb64(f.ct));
  return JSON.parse(dec8.decode(pt));
}
const emptyDoc = () => ({ tasks: {}, lists: {}, stats: null, del: {} });

// Voeg twee versies samen: per taak wint de nieuwste wijziging.
// Geeft ook terug of de eerste versie iets nieuwers had dan de tweede.
function merge(a, b) {
  let newer = false;
  const out = emptyDoc();
  const ids = new Set([...Object.keys(a.del || {}), ...Object.keys(b.del || {})]);
  for (const id of ids) {
    const x = a.del?.[id] || 0, y = b.del?.[id] || 0;
    out.del[id] = Math.max(x, y);
    if (x > y) newer = true;
  }
  for (const kind of ['tasks', 'lists']) {
    const all = new Set([...Object.keys(a[kind] || {}), ...Object.keys(b[kind] || {})]);
    for (const id of all) {
      const x = a[kind]?.[id], y = b[kind]?.[id];
      const pick = !y || (x && (x.u || 0) > (y.u || 0)) ? x : y;
      if (x && (!y || (x.u || 0) > (y.u || 0))) newer = true;
      if (out.del[id] && out.del[id] >= (pick.u || 0)) continue;
      out[kind][id] = pick;
    }
  }
  const sa = a.stats, sb = b.stats;
  if (sa || sb) {
    const base = !sb || (sa && (sa.u || 0) > (sb.u || 0)) ? sa : sb;
    if (sa && (!sb || (sa.u || 0) > (sb.u || 0))) newer = true;
    const byDay = { ...(sb?.byDay || {}) };
    for (const [d, n] of Object.entries(sa?.byDay || {})) byDay[d] = Math.max(n, byDay[d] || 0);
    out.stats = {
      ...base, byDay,
      xp: Math.max(sa?.xp || 0, sb?.xp || 0),
      total: Math.max(sa?.total || 0, sb?.total || 0),
      goalDays: Math.max(sa?.goalDays || 0, sb?.goalDays || 0),
    };
  }
  // Verwijderde items na 90 dagen vergeten.
  const old = Date.now() - 90 * 864e5;
  for (const [id, u] of Object.entries(out.del)) if (u < old) delete out.del[id];
  return [out, newer];
}

function githubStore(h) {
  let cfg = null, key = null, salt = null, path = '';
  let doc = emptyDoc(), sha = null, etag = null;
  let dirty = false, saving = false, saveTimer = null, pollTimer = null, failures = 0;

  const api = (p, opt = {}) => fetch(githubApi + p, {
    cache: 'no-store', ...opt,
    headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', Authorization: 'Bearer ' + cfg.token, ...(opt.headers || {}) },
  });
  const httpErr = (r, msg) => Object.assign(new Error(msg || 'HTTP ' + r.status), { status: r.status });
  const contents = () => `/repos/${cfg.repo}/contents/${path}`;

  function emit() {
    const live = kind => Object.entries(doc[kind]).map(([id, v]) => { const { u, ...rest } = v; return { ...rest, id }; });
    h.onTasks(live('tasks')); h.onLists(live('lists'));
    if (doc.stats) { const { u, ...st } = doc.stats; h.onMeta(st); } else h.onMeta(null);
  }
  function cache() {
    try { localStorage.setItem(GH_CACHE, JSON.stringify({ who: cfg.repo + '/' + cfg.name, doc, sha, dirty })); } catch (e) { /* vol */ }
  }

  async function pull() {
    const r = await api(contents(), { headers: etag ? { 'If-None-Match': etag } : {} });
    if (r.status === 304) return false;
    if (r.status === 404) { sha = null; etag = null; return false; }
    if (r.status === 401) throw httpErr(r, 'sleutel');
    if (!r.ok) throw httpErr(r);
    etag = r.headers.get('ETag');
    const j = await r.json();
    sha = j.sha;
    const remote = await open(key, dec8.decode(unb64(j.content)));
    const [merged, newer] = merge(doc, remote);
    doc = merged;
    if (newer) dirty = true;
    cache(); emit();
    return true;
  }

  async function save() {
    clearTimeout(saveTimer);
    if (saving || !dirty || !cfg) return;
    saving = true; dirty = false;
    let retryIn = 0;
    try {
      const text = await seal(key, salt, doc);
      const r = await api(contents(), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: `Taken van ${cfg.name} bijgewerkt`, content: b64(enc8.encode(text)), ...(sha ? { sha } : {}) }),
      });
      if (r.status === 409 || r.status === 422) {
        // Een ander apparaat was eerder: haal die versie op, voeg samen en probeer opnieuw.
        etag = null; dirty = true;
        await pull();
        retryIn = 200;
      } else if (r.status === 401) {
        dirty = true; h.onError('Je GitHub-sleutel werkt niet meer. Log opnieuw in met een nieuwe sleutel.');
      } else if (!r.ok) {
        throw httpErr(r);
      } else {
        const j = await r.json();
        sha = j.content.sha; etag = null; failures = 0;
      }
    } catch (e) {
      console.error(e);
      dirty = true; failures++;
      retryIn = Math.min(60000, 5000 * failures);
    } finally {
      saving = false;
      cache();
      h.onSync?.(dirty ? 'wacht' : 'ok');
      if (dirty) saveTimer = setTimeout(save, retryIn || 1200);
    }
  }
  const scheduleSave = () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 1200); };

  async function refresh() {
    if (!cfg || document.visibilityState !== 'visible') return;
    try { await pull(); if (dirty) scheduleSave(); } catch (e) { if (e.status === 401) h.onError('Je GitHub-sleutel werkt niet meer. Log opnieuw in met een nieuwe sleutel.'); }
  }
  function startSync() {
    clearInterval(pollTimer);
    pollTimer = setInterval(refresh, 30000);
  }
  document.addEventListener('visibilitychange', () => {
    if (!cfg) return;
    if (document.visibilityState === 'hidden') save(); else refresh();
  });
  addEventListener('online', () => { if (cfg) { refresh(); save(); } });

  async function begin(c, k, s) {
    cfg = c; key = k; salt = s; path = `data/${cfg.name}.json`;
    h.onAuth({ name: cfg.name });
    try {
      const cached = JSON.parse(localStorage.getItem(GH_CACHE) || 'null');
      if (cached && cached.who === cfg.repo + '/' + cfg.name) { doc = cached.doc; sha = cached.sha; dirty = !!cached.dirty; emit(); }
    } catch (e) { /* geen cache */ }
    try { await pull(); }
    catch (e) {
      console.error(e);
      if (e.status === 401) h.onError('Je GitHub-sleutel werkt niet meer. Log opnieuw in met een nieuwe sleutel.');
      else h.onSync?.('wacht');
    }
    emit();
    if (dirty) scheduleSave();
    startSync();
  }

  // Al eerder ingelogd op dit apparaat?
  setTimeout(async () => {
    try {
      const saved = JSON.parse(localStorage.getItem(GH_KEY) || 'null');
      if (saved?.jwk) {
        const k = await crypto.subtle.importKey('jwk', saved.jwk, { name: 'AES-GCM' }, true, ['encrypt', 'decrypt']);
        return begin(saved.cfg, k, unb64(saved.salt));
      }
    } catch (e) { console.error(e); }
    h.onAuth(null);
  });

  return {
    mode: 'github',
    defaults: { repo: dataRepo },
    // f: { name, pass, pass2, token, repo }
    async signIn(f) {
      const name = String(f.name || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
      const repo = String(f.repo || dataRepo).trim().replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '');
      const token = String(f.token || '').trim();
      if (!name) throw Object.assign(new Error(), { userMsg: 'Vul je naam in.' });
      if ((f.pass || '').length < 8) throw Object.assign(new Error(), { userMsg: 'Je geheime zin moet minstens 8 tekens hebben.' });
      if (!token) throw Object.assign(new Error(), { userMsg: 'Vul je GitHub-sleutel in.' });
      const c = { name, repo, token };
      cfg = c;
      const rr = await api(`/repos/${repo}`);
      if (rr.status === 401) { cfg = null; throw Object.assign(new Error(), { userMsg: 'De GitHub-sleutel klopt niet.' }); }
      if (rr.status === 404 || rr.status === 403) { cfg = null; throw Object.assign(new Error(), { userMsg: `De sleutel heeft geen toegang tot ${repo}. Controleer de naam van de repository en de rechten van de sleutel.` }); }
      if (!rr.ok) { cfg = null; throw Object.assign(new Error(), { userMsg: 'GitHub reageert niet. Probeer het later opnieuw.' }); }
      const fr = await api(`/repos/${repo}/contents/data/${name}.json`);
      let s, k;
      if (fr.status === 404) {
        // Nieuw account: geheime zin twee keer laten typen.
        if (!f.pass2) { cfg = null; throw Object.assign(new Error(), { code: 'NEW', userMsg: `Er is nog geen account met de naam "${name}". Typ je geheime zin nog een keer om het aan te maken.` }); }
        if (f.pass2 !== f.pass) { cfg = null; throw Object.assign(new Error(), { code: 'NEW', userMsg: 'De twee geheime zinnen zijn niet hetzelfde.' }); }
        s = crypto.getRandomValues(new Uint8Array(16));
        k = await deriveKey(f.pass, s);
        // Taken die al in deze browser stonden, gaan mee.
        doc = emptyDoc();
        try {
          const j = JSON.parse(localStorage.getItem('dierenTodo.v1') || 'null');
          const now = Date.now();
          for (const t of j?.tasks || []) doc.tasks[t.id] = { ...t, u: now };
          for (const l of j?.lists || []) doc.lists[l.id] = { ...l, u: now };
          if (j?.stats) doc.stats = { ...j.stats, u: now };
        } catch (e) { /* niets mee te nemen */ }
        dirty = true; sha = null;
      } else if (fr.ok) {
        const j = await fr.json();
        const text = dec8.decode(unb64(j.content));
        s = unb64(JSON.parse(text).salt);
        k = await deriveKey(f.pass, s);
        try { await open(k, text); }
        catch (e) { cfg = null; throw Object.assign(new Error(), { userMsg: 'Deze geheime zin klopt niet.' }); }
        doc = emptyDoc(); sha = null; etag = null; dirty = false;
      } else {
        cfg = null; throw Object.assign(new Error(), { userMsg: 'GitHub reageert niet. Probeer het later opnieuw.' });
      }
      const jwk = await crypto.subtle.exportKey('jwk', k);
      try { localStorage.setItem(GH_KEY, JSON.stringify({ cfg: c, jwk, salt: b64(s) })); } catch (e) { /* geen opslag */ }
      try { localStorage.removeItem(GH_CACHE); } catch (e) { /* geen opslag */ }
      const startDirty = dirty, startDoc = doc;
      await begin(c, k, s);
      if (startDirty) { doc = merge(doc, startDoc)[0]; dirty = true; emit(); await save(); }
    },
    async signOut() {
      if (dirty) await save();
      clearInterval(pollTimer); clearTimeout(saveTimer);
      cfg = null; key = null; doc = emptyDoc(); sha = null; etag = null; dirty = false;
      try { localStorage.removeItem(GH_KEY); localStorage.removeItem(GH_CACHE); } catch (e) { /* geen opslag */ }
      h.onAuth(null);
    },
    put(kind, id, data) {
      if (!cfg) return;
      const now = Date.now();
      if (kind === 'meta') doc.stats = { ...copy(data), u: now };
      else if (data === null) { delete doc[kind][id]; doc.del[id] = now; }
      else { doc[kind][id] = { ...copy(data), u: now }; delete doc.del[id]; }
      dirty = true; cache(); h.onSync?.('wacht');
      scheduleSave();
    },
  };
}
