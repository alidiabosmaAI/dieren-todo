// Opslag: Firebase (inloggen met Google, taken op al je apparaten)
// of, zonder Firebase-gegevens in config.js, alleen in deze browser.

import { firebaseConfig } from './config.js';

const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const copy = o => JSON.parse(JSON.stringify(o ?? null));

// h: { onAuth(user|null), onTasks(arr), onLists(arr), onMeta(obj|null), onError(msg) }
export async function createStore(h) {
  if (!firebaseConfig || !firebaseConfig.apiKey) return localStore(h);
  try {
    return await firebaseStore(h);
  } catch (e) {
    console.error(e);
    h.onError('De verbinding met de database lukt niet. Controleer je internet en herlaad de pagina.');
    return { mode: 'error', signIn() {}, signOut() {}, put() {} };
  }
}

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

async function firebaseStore(h) {
  const [{ initializeApp }, A, F] = await Promise.all([
    import(SDK + 'firebase-app.js'),
    import(SDK + 'firebase-auth.js'),
    import(SDK + 'firebase-firestore.js'),
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = A.getAuth(app);
  let fs;
  try {
    // Werkt ook offline: wijzigingen worden later verstuurd.
    fs = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
  } catch (e) {
    fs = F.getFirestore(app);
  }
  let uid = null, unsubs = [];
  const fail = e => { console.error(e); h.onError('Je taken konden niet geladen worden. Herlaad de pagina.'); };

  A.onAuthStateChanged(auth, u => {
    unsubs.forEach(f => f()); unsubs = [];
    uid = u?.uid || null;
    h.onAuth(u ? { name: u.displayName || u.email || '', email: u.email || '' } : null);
    if (!u) return;
    const col = name => F.collection(fs, 'users', uid, name);
    unsubs.push(F.onSnapshot(col('tasks'), s => h.onTasks(s.docs.map(d => ({ ...d.data(), id: d.id }))), fail));
    unsubs.push(F.onSnapshot(col('lists'), s => h.onLists(s.docs.map(d => ({ ...d.data(), id: d.id }))), fail));
    unsubs.push(F.onSnapshot(F.doc(fs, 'users', uid, 'meta', 'stats'), s => h.onMeta(s.exists() ? s.data() : null), fail));
  });

  return {
    mode: 'firebase',
    async signIn() {
      const p = new A.GoogleAuthProvider();
      p.setCustomParameters({ prompt: 'select_account' });
      try {
        await A.signInWithPopup(auth, p);
      } catch (e) {
        const c = e.code || '';
        if (/popup-blocked|operation-not-supported/.test(c)) await A.signInWithRedirect(auth, p);
        else if (!/popup-closed|cancelled-popup/.test(c)) throw e;
      }
    },
    signOut: () => A.signOut(auth),
    put(kind, id, data) {
      if (!uid) return;
      const ref = F.doc(fs, 'users', uid, kind, id);
      (data === null ? F.deleteDoc(ref) : F.setDoc(ref, copy(data)))
        .catch(e => { console.error(e); h.onError('Opslaan lukte niet. Probeer het opnieuw.'); });
    },
  };
}
