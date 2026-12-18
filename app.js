import { ANIMALS } from './animals.js';
import { createStore } from './store.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => ymd(new Date());
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const PRIO = { 1: 'Hoog', 2: 'Belangrijk', 3: 'Normaal', 4: 'Laag' };
const XP = { 1: 40, 2: 30, 3: 20, 4: 10 };
const DEF_STATS = { xp: 0, total: 0, byDay: {}, goal: 5, goalDays: 0, sound: true, animal: null };
const AKEY = 'dierenTodo.dier';

let S = { lists: [], tasks: [], stats: { ...DEF_STATS } };
let view = 'all', sortBy = 'prio', newPrio = 3, q = '', editId = null, ready = false, lastMeadow = '';
let got = { t: 0, l: 0, s: 0 };
let store = null;

/* ---------- dier ---------- */
const urlAnimal = new URLSearchParams(location.search).get('dier');
let animal = ANIMALS[urlAnimal] ? urlAnimal : (() => { try { return localStorage.getItem(AKEY); } catch (e) { return null; } })();
if (!ANIMALS[animal]) animal = 'cavia';
const A = () => ANIMALS[animal];
function applyAnimal() {
  const a = A(), r = document.documentElement.style;
  r.setProperty('--band', a.colors.band);
  r.setProperty('--band2', a.colors.band2);
  r.setProperty('--ground', a.colors.ground);
  document.title = a.title;
  $('#brand').textContent = a.title;
  $('#tagline').textContent = a.tagline;
  $('#loginTitle').textContent = a.title;
  $('#loginAnimal').innerHTML = a.draw(0, 'happy');
  $('#loginPick').innerHTML = Object.values(ANIMALS).map(x => `<button type="button" data-animal="${x.key}" aria-pressed="${x.key === animal}">${x.name}</button>`).join('');
  $('#animalSel').innerHTML = Object.values(ANIMALS).map(x => `<option value="${x.key}">${x.name}</option>`).join('');
  $('#animalSel').value = animal;
  lastMeadow = '';
}
function setAnimal(key, save) {
  if (!ANIMALS[key] || key === animal) return;
  animal = key;
  try { localStorage.setItem(AKEY, key); } catch (e) { /* niet erg */ }
  if (urlAnimal) history.replaceState(null, '', location.pathname);
  if (save && ready) { S.stats = { ...S.stats, animal: key }; saveStats(); }
  applyAnimal(); render();
}

/* ---------- opslag ---------- */
const saveTask = t => store?.put('tasks', t.id, t);
const delTask = id => store?.put('tasks', id, null);
const saveList = l => store?.put('lists', l.id, l);
const delListDoc = id => store?.put('lists', id, null);
const saveStats = () => store?.put('meta', 'stats', S.stats);

function checkReady() {
  if (!ready && got.t && got.l && got.s) { ready = true; }
  render();
}
async function boot() {
  applyAnimal();
  renderPrioPick(); renderStats(); renderTasks();
  $('#meadow').innerHTML = `<div class="cv">${A().draw(0, 'sleep')}</div>`;
  store = await createStore({
    onAuth(user) {
      ready = false; got = { t: 0, l: 0, s: 0 };
      S = { lists: [], tasks: [], stats: { ...DEF_STATS } };
      if (!user) { $('#login').hidden = false; return; }
      $('#login').hidden = true;
      $('#who').textContent = user.local ? '' : `Ingelogd als ${user.name}`;
      $('#logoutBtn').hidden = !!user.local;
      $('#saveInfo').textContent = user.local
        ? 'Je taken worden nu alleen in deze browser bewaard. Koppel Firebase om ze op al je apparaten te hebben.'
        : 'Je taken worden online bewaard en zijn op al je apparaten te zien.';
      renderTasks();
    },
    onTasks(arr) { S.tasks = arr; got.t = 1; checkReady(); },
    onLists(arr) { S.lists = arr; got.l = 1; checkReady(); },
    onMeta(m) {
      S.stats = { ...DEF_STATS, ...(m || {}) };
      got.s = 1;
      if (!urlAnimal && S.stats.animal && S.stats.animal !== animal && ANIMALS[S.stats.animal]) {
        animal = S.stats.animal;
        try { localStorage.setItem(AKEY, animal); } catch (e) { /* niet erg */ }
        applyAnimal();
      }
      checkReady();
    },
    onError(msg) {
      if (!$('#login').hidden) { $('#loginErr').textContent = msg; $('#loginErr').hidden = false; }
      toast(msg);
    },
  });
}

/* ---------- afgeleide gegevens ---------- */
function allLists() {
  const ib = S.lists.find(l => l.id === 'inbox');
  return [{ id: 'inbox', name: ib?.name || 'Taken', order: 0 }, ...S.lists.filter(l => l.id !== 'inbox').sort((a, b) => (a.order || 0) - (b.order || 0))];
}
const listName = id => allLists().find(l => l.id === id)?.name || 'Taken';
const level = xp => { let L = 1; while (xp >= 50 * L * (L + 1)) L++; return L; };
const lvlStart = L => 50 * (L - 1) * L;
const titleFor = L => { const t = A().titles; return t[Math.min(L - 1, t.length - 1)]; };
function streak() { const b = S.stats.byDay || {}; let d = today(), n = 0; if (!b[d]) d = addDays(d, -1); while (b[d] > 0) { n++; d = addDays(d, -1); } return n; }
const todayCount = () => (S.stats.byDay || {})[today()] || 0;
function inView(t) {
  if (view === 'all') return true;
  if (view === 'today') return t.due && t.due <= today();
  return (t.listId || 'inbox') === view;
}
const dueKey = t => t.due || '9999-99-99';
function cmp(a, b) {
  const d = dueKey(a) < dueKey(b) ? -1 : dueKey(a) > dueKey(b) ? 1 : 0;
  return (sortBy === 'due' ? d || a.prio - b.prio : a.prio - b.prio || d) || (a.created || 0) - (b.created || 0);
}
function dueLabel(due) {
  if (!due) return [];
  const diff = Math.round((parse(due) - parse(today())) / 864e5);
  if (diff === 0) return ['Vandaag', 'soon'];
  if (diff === 1) return ['Morgen', 'soon'];
  if (diff === -1) return ['Gisteren · te laat', 'late'];
  if (diff < 0) return [`${-diff} dagen te laat`, 'late'];
  return [parse(due).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' }), ''];
}

/* ---------- render ---------- */
function render() { renderStats(); renderMeadow(); renderLists(); renderTasks(); }
function renderStats() {
  const st = S.stats, L = level(st.xp), a = lvlStart(L), b = lvlStart(L + 1);
  $('#lvlName').textContent = titleFor(L);
  $('#lvlNum').textContent = 'Niveau ' + L;
  $('#xpBar').style.width = ((st.xp - a) / (b - a) * 100) + '%';
  $('#xpTxt').textContent = st.xp + ' XP';
  $('#xpNext').textContent = `nog ${b - st.xp} XP tot niveau ${L + 1}`;
  const n = todayCount(), g = st.goal || 5;
  $('#goalBar').style.width = Math.min(100, n / g * 100) + '%';
  $('#goalTxt').textContent = n >= g ? `Dagdoel gehaald: ${n} van ${g}` : `Dagdoel: ${n} van ${g}`;
  $('#goalSel').value = String(g);
  const sk = streak();
  $('#nToday').textContent = n; $('#nStreak').textContent = sk; $('#nTotal').textContent = st.total || 0;
  $('#soundBtn').textContent = st.sound === false ? 'Geluid uit' : 'Geluid aan';
  $('#soundBtn').setAttribute('aria-pressed', String(st.sound !== false));
  const tot = st.total || 0;
  const B = [['Eerste taak', tot >= 1], ['10 taken', tot >= 10], ['50 taken', tot >= 50], ['100 taken', tot >= 100], ['3 dagen op rij', sk >= 3], ['Week vol', sk >= 7], ['Dagdoel gehaald', (st.goalDays || 0) >= 1], ['Niveau 5', L >= 5]];
  $('#badges').innerHTML = B.map(([t, ok]) => `<span class="badge${ok ? ' ok' : ''}" title="${ok ? 'Behaald' : 'Nog niet behaald'}">${t}</span>`).join('');
}
function moodOf() { const n = todayCount(), g = S.stats.goal || 5; return n === 0 ? 'sleep' : n >= g ? 'party' : n >= g / 2 ? 'happy' : 'ok'; }
function renderMeadow() {
  if (!ready) return;
  const n = todayCount(), g = S.stats.goal || 5, m = moodOf(), count = 1 + Math.min(5, n), say = A().say;
  const left = Math.max(0, g - n);
  $('#bubble').textContent = m === 'sleep' ? say.sleep : m === 'party' ? say.party(count) : m === 'happy' ? say.happy(left) : say.ok(left);
  const key = animal + m + count;
  if (key === lastMeadow) return;
  lastMeadow = key;
  const el = $('#meadow'); el.className = 'meadow mood-' + m;
  el.innerHTML = Array.from({ length: count }, (_, i) => `<div class="cv">${A().draw(i, m)}</div>`).join('');
}
function renderLists() {
  const open = S.tasks.filter(t => !t.done);
  const cnt = id => open.filter(t => id === 'all' ? 1 : id === 'today' ? t.due && t.due <= today() : (t.listId || 'inbox') === id).length;
  const item = (id, name, smart) => `<button class="li${smart ? ' smart' : ''}${view === id ? ' on' : ''}" data-list="${esc(id)}" type="button"><span class="dot"></span><span>${esc(name)}</span><span class="n">${cnt(id) || ''}</span></button>`;
  const smart = view === 'all' || view === 'today';
  if (!smart && ready && !allLists().some(l => l.id === view)) view = 'all';
  $('#lists').innerHTML = item('all', 'Alle taken', 1) + item('today', 'Vandaag en te laat', 1) + '<div class="sep"></div>' + allLists().map(l => item(l.id, l.name, 0)).join('');
  const isSmart = view === 'all' || view === 'today';
  const vt = $('#viewTitle');
  const title = view === 'all' ? 'Alle taken' : view === 'today' ? 'Vandaag en te laat' : listName(view);
  if (document.activeElement !== vt) vt.value = title;
  vt.readOnly = isSmart; vt.title = isSmart ? '' : 'Klik om de naam te wijzigen';
  $('#delList').hidden = isSmart || view === 'inbox';
}
function taskHTML(t) {
  const [dl, dc] = dueLabel(t.due);
  const meta = [];
  if (view === 'all' || view === 'today') meta.push(`<span>${esc(listName(t.listId || 'inbox'))}</span>`);
  if (dl && !t.done) meta.push(`<span class="${dc}">${esc(dl)}</span>`);
  if (t.done && t.doneAt) meta.push(`<span>afgerond ${esc(parse(t.doneAt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }))}</span>`);
  if (t.notes) meta.push('<span>notitie</span>');
  const p = [1, 2, 3, 4].includes(+t.prio) ? +t.prio : 3;
  return `<li class="task${t.done ? ' done' : ''}" style="--c:var(--p${p})" data-id="${esc(t.id)}" draggable="${!t.done}">
 <button class="chk" type="button" data-act="done" aria-label="${t.done ? 'Markeer als niet af' : 'Markeer als af'}"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
 <button class="body" type="button" data-act="edit"><div class="ttl">${esc(t.title)}</div>${meta.length ? `<div class="meta">${meta.join('')}</div>` : ''}</button>
 <button class="pb" type="button" data-act="prio" title="Prioriteit ${p} · ${PRIO[p]} (klik om te wijzigen)" aria-label="Prioriteit ${p}, klik om te wijzigen">${p}</button></li>`;
}
function renderTasks() {
  if (!ready) { $('#tasks').innerHTML = '<li class="empty">Je taken worden geladen…</li>'; $('#doneBox').hidden = true; return; }
  const ql = q.trim().toLowerCase();
  const vis = S.tasks.filter(t => inView(t) && (!ql || (t.title + ' ' + (t.notes || '')).toLowerCase().includes(ql)));
  const open = vis.filter(t => !t.done).sort(cmp);
  const done = vis.filter(t => t.done).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || '') || (b.created || 0) - (a.created || 0));
  let h = '', g = null;
  for (const t of open) {
    const k = sortBy === 'prio' ? t.prio : null;
    if (k !== null && k !== g) { g = k; h += `<li class="grp" style="--c:var(--p${k})">Prioriteit ${k} · ${PRIO[k]}</li>`; }
    h += taskHTML(t);
  }
  $('#tasks').innerHTML = h || `<li class="empty"><span class="cv">${A().draw(2, 'happy')}</span>${ql ? 'Geen taken gevonden.' : done.length ? 'Alles af in deze lijst. Mooi werk!' : 'Nog geen taken. Voeg hierboven je eerste taak toe.'}</li>`;
  $('#doneSum').textContent = `Afgerond (${done.length})`;
  $('#doneBox').hidden = !done.length;
  $('#doneList').innerHTML = done.slice(0, 200).map(taskHTML).join('');
}

/* ---------- acties ---------- */
function addTask(title, due, prio) {
  const listId = view === 'all' || view === 'today' ? 'inbox' : view;
  if (view === 'today' && !due) due = today();
  const t = { id: uid(), title, listId, prio, due: due || null, notes: '', done: false, doneAt: null, xp: 0, created: Date.now() };
  S.tasks.push(t); saveTask(t); render();
}
function toggleDone(id, from) {
  const t = S.tasks.find(x => x.id === id); if (!t) return;
  const st = { ...S.stats, byDay: { ...S.stats.byDay } };
  if (!t.done) {
    const d = today(), before = level(st.xp), hadGoal = (st.byDay[d] || 0) >= st.goal;
    const xp = (XP[t.prio] || 10) + (t.due && t.due >= d ? 10 : 0);
    Object.assign(t, { done: true, doneAt: d, xp });
    st.xp += xp; st.total = (st.total || 0) + 1; st.byDay[d] = (st.byDay[d] || 0) + 1;
    const keys = Object.keys(st.byDay).sort();
    if (keys.length > 400) for (const k of keys.slice(0, keys.length - 400)) delete st.byDay[k];
    const goalNow = !hadGoal && st.byDay[d] >= st.goal;
    if (goalNow) st.goalDays = (st.goalDays || 0) + 1;
    S.stats = st;
    celebrate(from, xp, t.due && t.due >= d);
    const L = level(st.xp);
    if (L > before) setTimeout(() => banner(`Niveau ${L}!`, titleFor(L)), goalNow ? 3400 : 500);
    if (goalNow) setTimeout(() => { banner('Dagdoel gehaald!', A().say.goal); parade(); }, 400);
  } else {
    st.xp = Math.max(0, st.xp - (t.xp || 0)); st.total = Math.max(0, (st.total || 0) - 1);
    if (t.doneAt && st.byDay[t.doneAt]) st.byDay[t.doneAt]--;
    Object.assign(t, { done: false, doneAt: null, xp: 0 }); S.stats = st;
  }
  saveTask(t); saveStats();
  const li = from?.closest('.task');
  if (li && t.done) { li.classList.add('leaving'); setTimeout(render, 330); } else render();
}
function moveTask(id, to) {
  const t = S.tasks.find(x => x.id === id); if (!t) return;
  if (to === 'today') { t.due = today(); saveTask(t); render(); toast(`"${t.title}" staat nu op vandaag`); return; }
  if (to === 'all' || (t.listId || 'inbox') === to) return;
  t.listId = to; saveTask(t); render(); toast(`Verplaatst naar ${listName(to)}`);
}
function removeTask(id) {
  const i = S.tasks.findIndex(x => x.id === id); if (i < 0) return;
  const [t] = S.tasks.splice(i, 1); delTask(id); render();
  toast(`"${t.title}" verwijderd`, () => { S.tasks.push(t); saveTask(t); render(); });
}

/* ---------- feest ---------- */
let ac = null;
function playSound() {
  if (S.stats.sound === false) return;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); A().sound(ac); } catch (e) { /* geen geluid */ }
}
function celebrate(from, xp, bonus) {
  playSound();
  const r = from?.getBoundingClientRect();
  const x = r ? r.left + r.width / 2 : innerWidth / 2, y = r ? r.top : innerHeight / 2;
  const c = document.createElement('div'); c.className = 'fly cv'; c.style.left = x + 'px'; c.style.top = (y - 30) + 'px'; c.innerHTML = A().draw(Math.floor(Math.random() * 6), 'party');
  const p = document.createElement('div'); p.className = 'fly xp'; p.style.left = (x + 36) + 'px'; p.style.top = (y - 10) + 'px'; p.textContent = `+${xp} XP${bonus ? ' op tijd!' : ''}`;
  document.body.append(c, p); setTimeout(() => { c.remove(); p.remove(); }, 1300);
  setTimeout(() => { const m = $('#meadow .cv'); if (m) { m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop'); } }, 350);
}
function banner(t, s) {
  const b = document.createElement('div'); b.className = 'banner'; b.innerHTML = `${esc(t)}<small>${esc(s)}</small>`;
  document.body.append(b); setTimeout(() => b.remove(), 3300);
}
function parade() {
  const w = document.createElement('div'); w.className = 'parade';
  w.innerHTML = Array.from({ length: 7 }, (_, i) => `<div class="cv" style="animation-delay:${i * .28}s;bottom:${8 + (i % 3) * 14}px">${A().draw(i, 'party')}</div>`).join('');
  document.body.append(w); setTimeout(() => w.remove(), 6000);
}

/* ---------- melding ---------- */
let tt = null, undoFn = null;
function toast(msg, undo) {
  $('#toastTxt').textContent = msg; undoFn = undo || null; $('#toastBtn').hidden = !undo;
  $('#toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('#toast').classList.remove('on'), undo ? 6000 : 2600);
}
$('#toastBtn').addEventListener('click', () => { undoFn?.(); undoFn = null; $('#toast').classList.remove('on'); });

/* ---------- back-up ---------- */
$('#exportBtn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({ app: 'dieren-todo', versie: 1, tasks: S.tasks, lists: S.lists, stats: S.stats }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `taken-backup-${today()}.json`;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});
$('#importFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || !ready) return;
  try {
    const d = JSON.parse(await f.text());
    if (!Array.isArray(d.tasks)) throw new Error('geen taken');
    for (const l of d.lists || []) if (l && l.id && l.name) { const i = S.lists.findIndex(x => x.id === l.id); const v = { id: String(l.id), name: String(l.name), order: +l.order || 0 }; if (i >= 0) S.lists[i] = v; else S.lists.push(v); saveList(v); }
    let n = 0;
    for (const t of d.tasks) if (t && t.id && t.title) { const i = S.tasks.findIndex(x => x.id === t.id); if (i >= 0) S.tasks[i] = t; else S.tasks.push(t); saveTask(t); n++; }
    if (d.stats && (d.stats.xp || 0) > (S.stats.xp || 0)) { S.stats = { ...DEF_STATS, ...d.stats, animal: S.stats.animal || animal }; saveStats(); }
    render(); toast(`${n} taken teruggezet`);
  } catch (err) { toast('Dit bestand is geen geldige back-up.'); }
});

/* ---------- invoer ---------- */
function renderPrioPick() {
  $('#newPrio').innerHTML = [1, 2, 3, 4].map(p => `<button type="button" data-p="${p}" aria-pressed="${p === newPrio}" title="Prioriteit ${p} · ${PRIO[p]}">${p}</button>`).join('');
}
$('#newPrio').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { newPrio = +b.dataset.p; renderPrioPick(); } });
$('#addForm').addEventListener('submit', e => {
  e.preventDefault(); if (!ready) return;
  const t = $('#newTask').value.trim(); if (!t) { $('#newTask').focus(); return; }
  addTask(t, $('#newDue').value, newPrio); $('#newTask').value = ''; $('#newDue').value = ''; $('#newTask').focus();
});
$('#newListForm').addEventListener('submit', e => {
  e.preventDefault(); if (!ready) return;
  const n = $('#newListName').value.trim(); if (!n) return;
  const l = { id: uid(), name: n, order: Date.now() }; S.lists.push(l); saveList(l); $('#newListName').value = ''; view = l.id; render();
});
$('#lists').addEventListener('click', e => { const b = e.target.closest('[data-list]'); if (b) { view = b.dataset.list; q = ''; $('#search').value = ''; render(); } });
function renameView() {
  const vt = $('#viewTitle'); if (vt.readOnly) return;
  const n = vt.value.trim();
  if (!n) { vt.value = listName(view); return; }
  if (n === listName(view)) return;
  let l = S.lists.find(x => x.id === view);
  if (!l) { l = { id: view, name: n, order: 0 }; S.lists.push(l); } else l.name = n;
  saveList(l); render(); toast('Naam gewijzigd');
}
$('#viewTitle').addEventListener('change', renameView);
$('#viewTitle').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
let delArm = null;
$('#delList').addEventListener('click', e => {
  const b = e.currentTarget;
  if (!delArm) { b.textContent = `Zeker weten? Taken gaan naar "${listName('inbox')}"`; b.classList.add('warn'); delArm = setTimeout(() => { delArm = null; b.textContent = 'Lijst verwijderen'; b.classList.remove('warn'); }, 4000); return; }
  clearTimeout(delArm); delArm = null; b.textContent = 'Lijst verwijderen'; b.classList.remove('warn');
  const id = view, name = listName(id);
  for (const t of S.tasks) if (t.listId === id) { t.listId = 'inbox'; saveTask(t); }
  S.lists = S.lists.filter(l => l.id !== id); delListDoc(id); view = 'inbox'; render(); toast(`Lijst "${name}" verwijderd`);
});
$('#search').addEventListener('input', e => { q = e.target.value; renderTasks(); });
$('#sortSel').addEventListener('change', e => { sortBy = e.target.value; renderTasks(); });
$('#goalSel').addEventListener('change', e => { if (!ready) return; S.stats = { ...S.stats, goal: +e.target.value }; saveStats(); lastMeadow = ''; render(); });
$('#soundBtn').addEventListener('click', () => { if (!ready) return; S.stats = { ...S.stats, sound: S.stats.sound === false }; saveStats(); renderStats(); playSound(); });
$('#animalSel').addEventListener('change', e => setAnimal(e.target.value, true));
$('#loginPick').addEventListener('click', e => { const b = e.target.closest('[data-animal]'); if (b) setAnimal(b.dataset.animal, false); });
$('#loginBtn').addEventListener('click', async () => {
  $('#loginErr').hidden = true;
  try { await store?.signIn(); } catch (err) { console.error(err); $('#loginErr').textContent = 'Inloggen lukte niet. Probeer het opnieuw.'; $('#loginErr').hidden = false; }
});
$('#logoutBtn').addEventListener('click', () => store?.signOut());

function onTaskClick(e) {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const id = b.closest('.task').dataset.id, t = S.tasks.find(x => x.id === id); if (!t) return;
  if (b.dataset.act === 'done') toggleDone(id, b);
  else if (b.dataset.act === 'prio') { t.prio = t.prio % 4 + 1; saveTask(t); renderTasks(); }
  else openEdit(id);
}
$('#tasks').addEventListener('click', onTaskClick);
$('#doneList').addEventListener('click', onTaskClick);

/* slepen */
let dragId = null;
$('#tasks').addEventListener('dragstart', e => { const li = e.target.closest('.task'); if (!li) return; dragId = li.dataset.id; li.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragId); } catch (x) { /* oude browser */ } });
$('#tasks').addEventListener('dragend', e => { e.target.closest?.('.task')?.classList.remove('dragging'); document.querySelectorAll('.li.over').forEach(x => x.classList.remove('over')); dragId = null; });
$('#lists').addEventListener('dragover', e => { const b = e.target.closest('[data-list]'); if (!b || !dragId || b.dataset.list === 'all') return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; document.querySelectorAll('.li.over').forEach(x => x !== b && x.classList.remove('over')); b.classList.add('over'); });
$('#lists').addEventListener('dragleave', e => { const b = e.target.closest('[data-list]'); if (b && !b.contains(e.relatedTarget)) b.classList.remove('over'); });
$('#lists').addEventListener('drop', e => { const b = e.target.closest('[data-list]'); if (!b) return; e.preventDefault(); b.classList.remove('over'); const id = dragId || e.dataTransfer.getData('text/plain'); if (id) moveTask(id, b.dataset.list); });

/* bewerken */
function openEdit(id) {
  const t = S.tasks.find(x => x.id === id); if (!t) return; editId = id;
  $('#eTitle').value = t.title; $('#eNotes').value = t.notes || ''; $('#eDue').value = t.due || ''; $('#ePrio').value = String(t.prio);
  $('#eList').innerHTML = allLists().map(l => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('');
  $('#eList').value = t.listId || 'inbox';
  $('#sheet').hidden = false; $('#eTitle').focus();
}
const closeEdit = () => { $('#sheet').hidden = true; editId = null; };
$('#editForm').addEventListener('submit', e => {
  e.preventDefault(); const t = S.tasks.find(x => x.id === editId); if (!t) return closeEdit();
  Object.assign(t, { title: $('#eTitle').value.trim() || t.title, notes: $('#eNotes').value, due: $('#eDue').value || null, prio: +$('#ePrio').value, listId: $('#eList').value });
  saveTask(t); closeEdit(); render();
});
$('#eClose').addEventListener('click', closeEdit);
$('#eDel').addEventListener('click', () => { const id = editId; closeEdit(); removeTask(id); });
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeEdit(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) closeEdit(); });

setInterval(() => { if (ready) render(); }, 60000);
boot();
