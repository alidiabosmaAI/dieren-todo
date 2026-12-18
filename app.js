import { ANIMALS } from './animals.js?v=202612182245';
import { megaFeest } from './feest.js?v=202612182245';
import { createStore, chooseLocal } from './store.js?v=202612182245';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => ymd(new Date());
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const nice = d => parse(d).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' });
const PRIO = { 1: 'Hoog', 2: 'Belangrijk', 3: 'Normaal', 4: 'Laag' };
const XP = { 1: 40, 2: 30, 3: 20, 4: 10 };
const STEP_XP = 5, START_XP = 5;
const DEF_STATS = { xp: 0, total: 0, byDay: {}, goal: 5, goalDays: 0, sound: true, calm: false, animal: null };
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
const addXp = n => {
  const d = today(), xd = { ...(S.stats.xpByDay || {}) };
  xd[d] = Math.max(0, (xd[d] || 0) + n);
  S.stats = { ...S.stats, xp: Math.max(0, (S.stats.xp || 0) + n), xpByDay: xd }; saveStats(); renderStats();
};

function checkReady() {
  if (!ready && got.t && got.l && got.s) ready = true;
  render();
  if (ready && !Array.isArray(S.stats.earned)) checkMiles();
  if (ready) setTimeout(autoReview, 1500);
}
function syncText(state) {
  const m = store?.mode;
  $('#saveInfo').textContent = m === 'local' ? 'Je taken worden nu alleen in deze browser bewaard.'
    : state === 'wacht' ? 'Nog niet alles is opgeslagen. Dat gebeurt vanzelf zodra er verbinding is.'
    : m === 'github' ? 'Je taken worden bewaard in je GitHub-repository en zijn op al je apparaten te zien.'
    : 'Je taken worden bewaard op je eigen server en zijn op al je apparaten te zien.';
}
let confirmNew = false;
function showLogin() {
  const gh = store?.mode === 'github';
  $('#ghFields').hidden = !gh; $('#pbFields').hidden = gh;
  $('#localBtn').hidden = !gh;
  confirmNew = false; $('#loginBtn').textContent = 'Inloggen';
  // Persoonlijke link: ?repo=dieren-todo-simon&naam=simon vult de velden alvast in.
  const q = new URLSearchParams(location.search);
  let repo = (q.get('repo') || '').trim();
  const owner = (store.defaults?.repo || '').split('/')[0];
  if (repo && !repo.includes('/') && owner) repo = owner + '/' + repo;
  if (gh && !$('#ghRepo').value) $('#ghRepo').value = repo || store.defaults?.repo || '';
  if (gh && repo) $('#ghRepo').closest('details').open = true;
  if (gh && q.get('naam') && !$('#ghName').value) $('#ghName').value = q.get('naam');
  $('#login').hidden = false;
  setTimeout(() => (gh ? ($('#ghName').value ? $('#ghToken') : $('#ghName')) : $('#loginEmail')).focus());
}
async function boot() {
  applyAnimal();
  renderPrioPick(); renderStats(); renderTasks();
  $('#meadow').innerHTML = `<div class="cv">${A().draw(0, 'sleep')}</div>`;
  store = await createStore({
    onAuth(user) {
      ready = false; got = { t: 0, l: 0, s: 0 };
      S = { lists: [], tasks: [], stats: { ...DEF_STATS } };
      if (!user) { setTimeout(showLogin); return; }
      $('#login').hidden = true;
      $('#who').textContent = user.local ? '' : `Ingelogd als ${user.name}`;
      $('#logoutBtn').hidden = !!user.local;
      setTimeout(() => { $('#linkBtn').hidden = !(user.local && store?.mode === 'local'); syncText('ok'); });
      renderTasks();
    },
    onTasks(arr) { S.tasks = arr; got.t = 1; checkReady(); },
    onLists(arr) { S.lists = arr; got.l = 1; checkReady(); },
    onMeta(m) {
      S.stats = { ...DEF_STATS, ...(m || {}) };
      got.s = 1;
      document.documentElement.classList.toggle('calm', !!S.stats.calm);
      if (!urlAnimal && S.stats.animal && S.stats.animal !== animal && ANIMALS[S.stats.animal]) {
        animal = S.stats.animal;
        try { localStorage.setItem(AKEY, animal); } catch (e) { /* niet erg */ }
        applyAnimal();
      }
      checkReady();
    },
    onSync: syncText,
    onError(msg) {
      if (!$('#login').hidden) { $('#loginErr').textContent = msg; $('#loginErr').hidden = false; }
      toast(msg);
    },
  });
}

/* ---------- afgeleide gegevens ---------- */
const INBOX_NAME = 'Losse taken';
const LIST_COLORS = ['#e03131', '#f03e3e', '#c2255c', '#e64980', '#f783ac', '#ae3ec9', '#9c36b5', '#7048e8', '#5f3dc4', '#4263eb',
  '#1c7ed6', '#339af0', '#1098ad', '#22b8cf', '#0ca678', '#20c997', '#2f9e44', '#5c940d', '#94d82d', '#fab005',
  '#f59f00', '#fd7e14', '#e8590c', '#a0522d', '#795548', '#868e96', '#495057', '#212529'];
const DEF_COLORS = ['#1c7ed6', '#e64980', '#0ca678', '#fd7e14', '#7048e8', '#fab005', '#1098ad', '#e03131', '#5c940d', '#ae3ec9'];
function allLists() {
  const ib = S.lists.find(l => l.id === 'inbox');
  const ls = [{ id: 'inbox', order: 0, ...ib, name: ib?.name || INBOX_NAME }, ...S.lists.filter(l => l.id !== 'inbox')]
    .sort((a, b) => (a.order || 0) - (b.order || 0));
  // Een lijst zonder gekozen kleur krijgt vanzelf een kleur.
  return ls.map((l, i) => l.color ? l : { ...l, color: DEF_COLORS[i % DEF_COLORS.length] });
}
const listName = id => allLists().find(l => l.id === id)?.name || INBOX_NAME;
const listColor = id => allLists().find(l => l.id === id)?.color || '';
// Lijst zoeken bij "/privé": hoofdletters, accenten en spaties tellen niet mee.
const norm = x => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
function findList(word) {
  const w = norm(word); if (!w) return null;
  const ls = allLists();
  return ls.find(l => norm(l.name) === w) || ls.find(l => norm(l.name).startsWith(w)) || null;
}
const level = xp => { let L = 1; while (xp >= 50 * L * (L + 1)) L++; return L; };
const lvlStart = L => 50 * (L - 1) * L;
const titleFor = L => { const t = A().titles; return L <= t.length ? t[L - 1] : `${t[t.length - 1]} ${L - t.length + 1}`; };
// Maandag van deze week, als 'jjjj-mm-dd'.
function weekStart() { const n = new Date(); n.setHours(12); n.setDate(n.getDate() - (n.getDay() + 6) % 7); return n.toLocaleDateString('sv-SE'); }
// XP waarmee het niveau berekend wordt: alles sinds 'opnieuw beginnen', of alleen deze week.
function levelXp(st = S.stats) {
  if (st.levelMode === 'week') { const m = weekStart(); return Object.entries(st.xpByDay || {}).reduce((s, [d, n]) => d >= m ? s + n : s, 0); }
  return Math.max(0, (st.xp || 0) - (st.xpReset || 0));
}
// Reeks: één rustdag per week mag, dan loopt hij gewoon door.
function streak() {
  const b = S.stats.byDay || {};
  let d = today(), n = 0, rest = 0;
  if (!b[d]) d = addDays(d, -1);
  for (let i = 0; i < 800; i++) {
    if (b[d] > 0) n++;
    else if (n > 0 && rest < 1 + Math.floor(n / 7) && b[addDays(d, -1)] > 0) rest++;
    else break;
    d = addDays(d, -1);
  }
  return n;
}
const todayCount = () => (S.stats.byDay || {})[today()] || 0;
// Taken in de huidige ronde: na "Nieuwe ronde" begint de teller van de wei weer bij 0.
const roundBase = (st = S.stats) => st.roundDay === today() ? (st.roundBase || 0) : 0;
const roundNo = (st = S.stats) => st.roundDay === today() ? (st.roundNo || 1) : 1;
const roundCount = (st = S.stats) => Math.max(0, ((st.byDay || {})[today()] || 0) - roundBase(st));
// Aantal dieren: 1 bij de start, 6 als het dagdoel gehaald is. Daartussen gelijk verdeeld.
const herdSize = (n, g) => 1 + Math.min(5, Math.floor(5 * n / Math.max(1, g)));
const isPicked = t => t.myDay === today();
const isLate = t => !t.done && t.due && t.due < today();
function inView(t) {
  if (view === 'all') return true;
  if (view === 'today') return isPicked(t) || (t.due && t.due <= today());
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
  if (diff === -1) return ['Was voor gisteren', 'late'];
  if (diff < 0) return [`Was voor ${nice(due)}`, 'late'];
  return [nice(due), ''];
}
const REPEAT = { day: 'elke dag', weekdays: 'elke werkdag', week: 'elke week', month: 'elke maand', year: 'elk jaar' };
const ENERGY = { low: 'weinig energie', high: 'veel energie' };
// Volgende datum voor een herhalende taak. Altijd na vandaag.
function nextDue(t) {
  const r = t.repeat, day = t.repDay || +(t.due || today()).slice(8);
  const step = x => {
    if (r === 'day') return addDays(x, 1);
    if (r === 'weekdays') { let y = addDays(x, 1); while ([0, 6].includes(parse(y).getDay())) y = addDays(y, 1); return y; }
    if (r === 'week') return addDays(x, 7);
    const p = parse(x), m = p.getMonth() + (r === 'year' ? 12 : 1);
    const last = new Date(p.getFullYear(), m + 1, 0).getDate();
    return ymd(new Date(p.getFullYear(), m, Math.min(day, last)));
  };
  let n = step(t.due || today());
  while (n <= today()) n = step(n);
  return n;
}
const estLabel = m => !m ? '' : m >= 120 ? '2 uur of meer' : m >= 60 ? `${m / 60} uur` : `${m} min`;

/* ---------- snel invoeren: "mail Jan morgen !1 15m" ---------- */
const DAYS = { zondag: 0, zo: 0, maandag: 1, ma: 1, dinsdag: 2, di: 2, woensdag: 3, wo: 3, donderdag: 4, do: 4, vrijdag: 5, vr: 5, zaterdag: 6, za: 6 };
function quickParse(text) {
  let s = ' ' + text + ' ', due = null, prio = null, est = null, listId = null, listMiss = null, steps = [], repeat = null, energy = null;
  const take = (re, fn) => { const m = s.match(re); if (m) { fn(m); s = s.replace(m[0], ' '); } };
  take(/\s\/(\p{L}[\p{L}\p{N}_-]*)(?=\s)/u, m => { const l = findList(m[1]); if (l) listId = l.id; else listMiss = m[1]; });
  take(/\s(?:elke|iedere|elk|ieder)\s(dag|werkdag|week|maand|jaar|maandag|dinsdag|woensdag|donderdag|vrijdag|zaterdag|zondag)(?=\s)/i, m => {
    const w = m[1].toLowerCase();
    if (w in DAYS) { repeat = 'week'; due = addDays(today(), (DAYS[w] - new Date().getDay() + 7) % 7); }
    else repeat = { dag: 'day', werkdag: 'weekdays', week: 'week', maand: 'month', jaar: 'year' }[w];
  });
  take(/\s(weinig|veel)\senergie(?=\s)/i, m => { energy = m[1].toLowerCase() === 'weinig' ? 'low' : 'high'; });
  take(/\s!([1-4])(?=\s)/, m => { prio = +m[1]; });
  take(/\s(\d{1,3})\s?(m|min|minuten|u|uur)(?=\s)/i, m => { est = /^u/i.test(m[2]) ? +m[1] * 60 : +m[1]; });
  take(/\s(vandaag)(?=\s)/i, () => { due = today(); });
  take(/\s(overmorgen)(?=\s)/i, () => { due = addDays(today(), 2); });
  take(/\s(morgen)(?=\s)/i, () => { due = addDays(today(), 1); });
  take(/\s(volgende week)(?=\s)/i, () => { due = addDays(today(), 7); });
  take(/\s(?:op\s)?(maandag|dinsdag|woensdag|donderdag|vrijdag|zaterdag|zondag)(?=\s)/i, m => {
    const want = DAYS[m[1].toLowerCase()], now = new Date().getDay();
    due = addDays(today(), ((want - now + 7) % 7) || 7);
  });
  take(/\s(\d{1,2})[-/](\d{1,2})(?=\s)/, m => {
    const t = new Date(); let d = new Date(t.getFullYear(), +m[2] - 1, +m[1]);
    if (d.getMonth() !== +m[2] - 1) return;
    if (ymd(d) < today()) d = new Date(t.getFullYear() + 1, +m[2] - 1, +m[1]);
    due = ymd(d);
  });
  let title = s.replace(/\s+/g, ' ').trim();
  // "Kerstkaarten schrijven: oma; opa; buren" wordt een taak met drie subtaken.
  const c = title.indexOf(':');
  if (c > 0 && title.slice(c + 1).includes(';')) {
    steps = title.slice(c + 1).split(';').map(x => x.trim().replace(/[.]+$/, '').trim()).filter(Boolean);
    title = title.slice(0, c).trim();
  }
  return { title, due, prio, est, listId, listMiss, steps, repeat, energy };
}
function showParseHint() {
  const v = $('#newTask').value, p = quickParse(v), bits = [];
  if (p.due) bits.push(`deadline ${dueLabel(p.due)[0].toLowerCase()}`);
  if (p.prio) bits.push(`prioriteit ${p.prio}`);
  if (p.est) bits.push(estLabel(p.est));
  if (p.repeat) bits.push(REPEAT[p.repeat]);
  if (p.energy) bits.push(ENERGY[p.energy]);
  if (p.listId) bits.push(`lijst ${listName(p.listId)}`);
  if (p.listMiss) bits.push(`geen lijst "${p.listMiss}" gevonden`);
  if (p.steps.length) bits.push(p.steps.length === 1 ? '1 subtaak' : `${p.steps.length} subtaken`);
  $('#parseHint').textContent = bits.length && p.title ? `Wordt: “${p.title}” · ${bits.join(' · ')}` : '';
}

/* ---------- render ---------- */
function render() { renderStats(); renderMeadow(); renderLists(); renderTasks(); renderStale(); }
function renderStats() {
  const st = S.stats, x = levelXp(st), L = level(x), a = lvlStart(L), b = lvlStart(L + 1);
  $('#lvlName').textContent = titleFor(L);
  $('#lvlNum').textContent = 'Niveau ' + L;
  $('#xpBar').style.width = ((x - a) / (b - a) * 100) + '%';
  $('#xpTxt').textContent = x + ' XP' + (st.levelMode === 'week' ? ' deze week' : '');
  $('#xpNext').textContent = `nog ${b - x} XP tot niveau ${L + 1}`;
  $('#lvlMode').value = st.levelMode === 'week' ? 'week' : 'all';
  $('#lvlReset').hidden = st.levelMode === 'week';
  const n = roundCount(st), g = st.goal || 5, rn = roundNo(st);
  $('#goalBar').style.width = Math.min(100, n / g * 100) + '%';
  $('#goalTxt').textContent = (rn > 1 ? `Ronde ${rn} · ` : '') + (n >= g ? `Dagdoel gehaald: ${n} van ${g}` : `Dagdoel: ${n} van ${g}`);
  $('#newRound').classList.toggle('ready', n >= g);
  $('#newRound').hidden = n === 0;
  $('#goalSel').value = String(g);
  const sk = streak();
  $('#nToday').textContent = todayCount(); $('#nStreak').textContent = sk; $('#nTotal').textContent = st.total || 0;
  $('#soundBtn').textContent = st.sound === false ? 'Geluid uit' : 'Geluid aan';
  $('#soundBtn').setAttribute('aria-pressed', String(st.sound !== false));
  $('#calmBtn').textContent = st.calm ? 'Rustige wei aan' : 'Rustige wei uit';
  $('#calmBtn').setAttribute('aria-pressed', String(!!st.calm));
  $('#staleSel').value = staleFreq();
  const tot = st.total || 0;
  renderMiles();
}
/* ---------- mijlpalen ---------- */
const MILES = [
  ...[1, 10, 50, 100, 250, 500, 1000].map(n => ({ id: 't' + n, n, label: n === 1 ? 'Eerste taak' : `${n} taken`, of: st => st.total || 0, unit: 'taken' })),
  ...[7, 30].map(n => ({ id: 's' + n, n, label: n === 7 ? 'Week vol' : `${n} dagen op rij`, of: () => streak(), unit: 'dagen op rij' })),
  ...[1, 10].map(n => ({ id: 'g' + n, n, label: n === 1 ? 'Dagdoel gehaald' : `${n}× dagdoel`, of: st => st.goalDays || 0, unit: 'keer dagdoel' })),
  { id: 'l10', n: 10, label: 'Niveau 10', of: st => level(st.xp || 0), unit: 'niveau' },
];
const earnedNow = st => MILES.filter(m => m.of(st) >= m.n).map(m => m.id);
let showAllMiles = false, feestQueue = [], feestBusy = false;
function checkMiles() {
  if (!ready) return;
  const st = S.stats, now = earnedNow(st);
  if (!Array.isArray(st.earned)) { S.stats = { ...st, earned: now }; saveStats(); return; }   // eerste keer: niets inhalen
  const fresh = now.filter(id => !st.earned.includes(id));
  if (!fresh.length) return;
  const at = { ...(st.earnedAt || {}) }; fresh.forEach(id => { at[id] = today(); });
  S.stats = { ...st, earned: [...st.earned, ...fresh], earnedAt: at }; saveStats(); renderMiles();
  // Meerdere mijlpalen tegelijk? Dan één feest voor de grootste, met de rest erbij genoemd.
  const ms = fresh.map(id => MILES.find(m => m.id === id)), main = ms[ms.length - 1];
  const others = ms.slice(0, -1).map(m => m.label);
  feestQueue.push({ ...main, text: others.length ? `Ook gehaald: ${others.join(', ')}` : null });
  if (!feestBusy) setTimeout(nextFeest, 1200);
}
function nextFeest() {
  const m = feestQueue.shift(); if (!m) { feestBusy = false; return; }
  feestBusy = true; showFeest(m, nextFeest);
}
function showFeest(m, onClose) {
  let snd = null;
  if (S.stats.sound !== false) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); snd = ac; } catch (e) { /* geen geluid */ } }
  megaFeest({ title: m.label + '!', text: m.text || null, animal: A(), sound: snd, onClose });
}
function renderMiles() {
  const st = S.stats, have = new Set(Array.isArray(st.earned) ? st.earned : earnedNow(st));
  const got = MILES.filter(m => have.has(m.id));
  // Per soort de eerstvolgende mijlpaal die nog niet gehaald is.
  const next = []; const seen = new Set();
  for (const m of MILES) if (!have.has(m.id) && !seen.has(m.unit)) { seen.add(m.unit); next.push(m); }
  next.sort((a, b) => (a.n - a.of(st)) / a.n - (b.n - b.of(st)) / b.n);
  const nm = next[0];
  $('#nextMile').textContent = nm ? `Volgende mijlpaal: ${nm.label} (nog ${Math.max(1, nm.n - nm.of(st))})` : 'Alle mijlpalen gehaald!';
  const list = showAllMiles ? MILES : [...got, ...next.slice(0, 3)];
  $('#badges').innerHTML = list.map(m => have.has(m.id)
    ? `<button type="button" class="badge ok" data-mile="${m.id}" title="Tik om het feest nog een keer te zien">${esc(m.label)}</button>`
    : `<span class="badge" title="Nog ${Math.max(1, m.n - m.of(st))} te gaan">${esc(m.label)}</span>`).join('');
  $('#allMiles').textContent = showAllMiles ? 'Minder tonen' : `Alle mijlpalen (${got.length} van ${MILES.length})`;
}
function moodOf() { const n = roundCount(), g = S.stats.goal || 5; return n === 0 ? 'sleep' : n >= g ? 'party' : n >= g / 2 ? 'happy' : 'ok'; }
function renderMeadow() {
  if (!ready) return;
  const n = roundCount(), g = S.stats.goal || 5, m = moodOf(), count = herdSize(n, g), say = A().say;
  const left = Math.max(0, g - n);
  $('#bubble').textContent = m === 'sleep' ? (roundNo() > 1 ? say.again : say.sleep) : m === 'party' ? say.party(count) + ' Zin in meer? Start een nieuwe ronde.' : m === 'happy' ? say.happy(left) : say.ok(left);
  const key = animal + m + count;
  if (key === lastMeadow) return;
  lastMeadow = key;
  const el = $('#meadow'); el.className = 'meadow mood-' + m; el.dataset.a = animal;
  el.innerHTML = Array.from({ length: count }, (_, i) => `<div class="cv">${A().draw(i, m)}</div>`).join('');
}
function renderLists() {
  const open = S.tasks.filter(t => !t.done);
  const cnt = id => open.filter(t => id === 'all' ? 1 : id === 'today' ? isPicked(t) || (t.due && t.due <= today()) : (t.listId || 'inbox') === id).length;
  const item = (id, name, smart) => `<button class="li${smart ? ' smart' : ''}${view === id ? ' on' : ''}" data-list="${esc(id)}" type="button"><span class="dot"${!smart && listColor(id) ? ` style="background:${listColor(id)}"` : ''}></span><span>${esc(name)}</span><span class="n">${cnt(id) || ''}</span></button>`;
  if (view !== 'all' && view !== 'today' && ready && !allLists().some(l => l.id === view)) view = 'all';
  $('#lists').innerHTML = item('all', 'Alle taken', 1) + item('today', 'Mijn dag', 1) + '<div class="sep"></div>' + allLists().map(l => item(l.id, l.name, 0)).join('');
  const isSmart = view === 'all' || view === 'today';
  const vt = $('#viewTitle');
  const title = view === 'all' ? 'Alle taken' : view === 'today' ? 'Mijn dag' : listName(view);
  if (document.activeElement !== vt) vt.value = title;
  vt.readOnly = isSmart; vt.title = isSmart ? '' : 'Klik om de naam te wijzigen';
  $('#delList').hidden = isSmart || view === 'inbox';
  $('#renameList').hidden = isSmart; $('#colorBtn').hidden = isSmart;
  $('#colorBtn .cdot').style.background = listColor(view) || 'var(--band)';
  if (isSmart) $('#colorRow').hidden = true;
  $('#colorRow').innerHTML = LIST_COLORS.map(c => `<button type="button" data-color="${c}" style="background:${c}" aria-label="Kleur ${c}" aria-pressed="${listColor(view) === c}"></button>`).join('')
    + `<label class="own" title="Eigen kleur kiezen">Eigen kleur<input type="color" id="ownColor" value="${listColor(view) || '#1c7ed6'}"></label>`;
}
const BIN = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const STAR = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" fill="currentColor"/></svg>';
function taskHTML(t) {
  const [dl, dc] = dueLabel(t.due);
  const meta = [];
  if (view === 'all' || view === 'today') { const lc = listColor(t.listId || 'inbox'); meta.push(`<span class="ltag"${lc ? ` style="--lc:${lc}"` : ''}>${esc(listName(t.listId || 'inbox'))}</span>`); }
  if (dl && !t.done) meta.push(`<span class="${dc}">${esc(dl)}</span>`);
  if (t.est && !t.done) meta.push(`<span>${esc(estLabel(t.est))}</span>`);
  if (t.repeat && !t.done) meta.push(`<span>↻ ${esc(REPEAT[t.repeat] || '')}</span>`);
  if (t.energy === 'low' && !t.done) meta.push('<span>weinig energie</span>');
  const steps = t.steps || [];
  if (steps.length) meta.push(`<span>${steps.filter(s => s.done).length}/${steps.length} subtaken</span>`);
  if (t.source === 'email') meta.push('<span class="tag">e-mail</span>');
  if (t.done && t.doneAt) meta.push(`<span>afgerond ${esc(parse(t.doneAt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }))}</span>`);
  const note = (t.notes || '').split('\n').find(x => x.trim()) || '';
  const p = [1, 2, 3, 4].includes(+t.prio) ? +t.prio : 3;
  const subs = !t.done && steps.length ? `<ul class="subs">${steps.map(s => `<li class="sub${s.done ? ' ok' : ''}"><button type="button" class="schk" data-act="step" data-step="${esc(s.id)}" aria-pressed="${!!s.done}" aria-label="${esc(s.text)}${s.done ? ', af' : ''}"><svg width="12" height="12" viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button><span>${esc(s.text)}</span></li>`).join('')}<li class="subadd"><button type="button" data-act="addsub">+ Volgende stap</button></li></ul>` : '';
  const right = t.done
    ? `<button class="del" type="button" data-act="del" title="Verwijderen" aria-label="Taak verwijderen">${BIN}</button>`
    : `<button class="star" type="button" data-act="star" aria-pressed="${isPicked(t)}" title="${isPicked(t) ? 'Van mijn dag halen' : 'Op mijn dag zetten'}" aria-label="${isPicked(t) ? 'Van mijn dag halen' : 'Op mijn dag zetten'}">${STAR}</button>
 <button class="pb" type="button" data-act="prio" title="Prioriteit ${p} · ${PRIO[p]} (klik om te wijzigen)" aria-label="Prioriteit ${p}, klik om te wijzigen">${p}</button>`;
  return `<li class="task${t.done ? ' done' : ''}" style="--c:var(--p${p})" data-id="${esc(t.id)}" draggable="${!t.done}">
 <button class="chk" type="button" data-act="done" aria-label="${t.done ? 'Markeer als niet af' : 'Markeer als af'}"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
 <button class="body" type="button" data-act="edit"><div class="ttl">${esc(t.title)}</div>${note ? `<div class="note">${esc(note)}</div>` : ''}${meta.length ? `<div class="meta">${meta.join('')}</div>` : ''}</button>
 ${right}${subs}</li>`;
}
function visibleOpen() {
  const ql = q.trim().toLowerCase();
  return S.tasks.filter(t => !t.done && inView(t)
    && (sortBy !== 'quick' || (t.est && t.est <= 15))
    && (sortBy !== 'low' || t.energy === 'low')
    && (!ql || (t.title + ' ' + (t.notes || '')).toLowerCase().includes(ql)));
}
function renderTasks() {
  if (!ready) { $('#tasks').innerHTML = '<li class="empty">Je taken worden geladen…</li>'; $('#doneBox').hidden = true; $('#nudge').hidden = true; return; }
  const ql = q.trim().toLowerCase();
  const open = visibleOpen().sort(cmp);
  const done = S.tasks.filter(t => t.done && inView(t) && (!ql || (t.title + ' ' + (t.notes || '')).toLowerCase().includes(ql)))
    .sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || '') || (b.created || 0) - (a.created || 0));
  let h = '';
  if (view === 'today') {
    const picked = open.filter(isPicked), rest = open.filter(t => !isPicked(t));
    if (picked.length) h += '<li class="grp" style="--c:var(--acc)">Gekozen voor vandaag</li>' + picked.map(taskHTML).join('');
    if (rest.length) h += '<li class="grp" style="--c:var(--band)">Deadline vandaag of eerder</li>' + rest.map(taskHTML).join('');
  } else {
    let g = null;
    for (const t of open) {
      const k = sortBy === 'due' ? null : t.prio;
      if (k !== null && k !== g) { g = k; h += `<li class="grp" style="--c:var(--p${k})">Prioriteit ${k} · ${PRIO[k]}</li>`; }
      h += taskHTML(t);
    }
  }
  const emptyTxt = ql ? 'Geen taken gevonden.'
    : sortBy === 'quick' ? 'Geen snelle klusjes. Geef taken een tijd van 5 of 15 minuten om ze hier te zien.'
    : sortBy === 'low' ? 'Geen taken voor weinig energie. Kies bij een taak "Energie: weinig", of typ "weinig energie" bij het invoeren. Rustig aan vandaag is ook goed.'
    : view === 'today' ? 'Nog niets voor vandaag. Tik op het sterretje bij een taak om hem op je dag te zetten. Kies er niet meer dan 3.'
    : done.length ? 'Alles af in deze lijst. Mooi werk!' : 'Nog geen taken. Voeg hierboven je eerste taak toe.';
  $('#tasks').innerHTML = h || `<li class="empty"><span class="cv">${A().draw(2, 'happy')}</span>${emptyTxt}</li>`;
  $('#doneSum').textContent = `Afgerond (${done.length})`;
  $('#clearDone').textContent = done.length === 1 ? 'Afgeronde taak verwijderen' : `Alle ${done.length} afgeronde taken verwijderen`;
  $('#doneBox').hidden = !done.length;
  $('#doneList').innerHTML = done.slice(0, 200).map(taskHTML).join('');
  // Rustige melding over taken die uitliepen.
  const late = S.tasks.filter(t => isLate(t) && inView(t));
  const nd = $('#nudge');
  if ((view === 'all' || view === 'today') && late.length) {
    nd.hidden = false;
    nd.innerHTML = `<span>${late.length === 1 ? '1 taak liep uit.' : `${late.length} taken liepen uit.`} Geen probleem.</span><button type="button" data-late="today">Zet op vandaag</button><button type="button" data-late="tomorrow">Naar morgen</button>`;
  } else nd.hidden = true;
}

/* ---------- acties ---------- */
function addTask(title, due, prio, extra = {}) {
  const listId = extra.listId || (view === 'all' || view === 'today' ? 'inbox' : view);
  const t = { id: uid(), title, listId, prio, due: due || null, notes: '', steps: [], est: null, myDay: view === 'today' ? today() : null, done: false, doneAt: null, xp: 0, created: Date.now(), ...extra, listId };
  S.tasks.push(t); saveTask(t); render();
  return t;
}
function toggleDone(id, from) {
  const t = S.tasks.find(x => x.id === id); if (!t) return;
  const st = { ...S.stats, byDay: { ...S.stats.byDay } };
  if (!t.done) {
    const d = today(), before = level(levelXp(st)), hadGoal = roundCount(st) >= st.goal, herdBefore = herdSize(roundCount(st), st.goal);
    const xp = (XP[t.prio] || 10) + (t.due && t.due >= d ? 10 : 0);
    Object.assign(t, { done: true, doneAt: d, xp });
    if (t.repeat) {
      const nx = { ...t, id: uid(), done: false, doneAt: null, xp: 0, created: Date.now(), myDay: null, due: nextDue(t), repDay: t.repDay || +(t.due || d).slice(8), snooze: null,
        steps: (t.steps || []).map(x => ({ id: uid(), text: x.text, done: false })) };
      delete nx.nextId;
      S.tasks.push(nx); saveTask(nx); t.nextId = nx.id;
      setTimeout(() => toast(`Komt terug op ${nice(nx.due)}`), 900);
    }
    st.xp += xp; st.total = (st.total || 0) + 1; st.byDay[d] = (st.byDay[d] || 0) + 1;
    st.xpByDay = { ...(st.xpByDay || {}) }; st.xpByDay[d] = (st.xpByDay[d] || 0) + xp;
    for (const k of Object.keys(st.xpByDay).sort().slice(0, -60)) delete st.xpByDay[k];
    const keys = Object.keys(st.byDay).sort();
    if (keys.length > 400) for (const k of keys.slice(0, keys.length - 400)) delete st.byDay[k];
    const goalNow = !hadGoal && roundCount(st) >= st.goal;
    const newFriend = herdSize(roundCount(st), st.goal) > herdBefore ? herdSize(roundCount(st), st.goal) - 1 : -1;
    if (goalNow) st.goalDays = (st.goalDays || 0) + 1;
    S.stats = st;
    celebrate(from, xp, t.due && t.due >= d, newFriend);
    const L = level(levelXp(st));
    if (L > before) setTimeout(() => banner(`Niveau ${L}!`, titleFor(L)), goalNow ? 3400 : 500);
    if (goalNow) setTimeout(() => { banner('Dagdoel gehaald!', A().say.goal); parade(); }, 400);
  } else {
    st.xp = Math.max(0, st.xp - (t.xp || 0)); st.total = Math.max(0, (st.total || 0) - 1);
    if (t.doneAt && st.byDay[t.doneAt]) st.byDay[t.doneAt]--;
    if (t.doneAt && st.xpByDay?.[t.doneAt]) { st.xpByDay = { ...st.xpByDay }; st.xpByDay[t.doneAt] = Math.max(0, st.xpByDay[t.doneAt] - (t.xp || 0)); }
    Object.assign(t, { done: false, doneAt: null, xp: 0 }); S.stats = st;
    if (t.nextId) { const i = S.tasks.findIndex(x => x.id === t.nextId && !x.done); if (i >= 0) { delTask(t.nextId); S.tasks.splice(i, 1); } t.nextId = null; }
  }
  saveTask(t); saveStats();
  checkMiles();
  const li = from?.closest('.task');
  if (li && t.done) { li.classList.add('leaving'); setTimeout(render, 330); } else render();
}
function togglePick(t) {
  if (isPicked(t)) { t.myDay = null; saveTask(t); render(); return; }
  const n = S.tasks.filter(x => !x.done && isPicked(x)).length;
  t.myDay = today(); saveTask(t); render();
  toast(n >= 3 ? 'Staat op je dag. Je hebt er nu meer dan 3. Dat mag, maar 3 is vaak genoeg.' : 'Staat op je dag');
}
function toTomorrow(t) { t.due = addDays(today(), 1); if (isPicked(t)) t.myDay = null; saveTask(t); }
function moveTask(id, to) {
  const t = S.tasks.find(x => x.id === id); if (!t) return;
  if (to === 'today') { if (!isPicked(t)) togglePick(t); return; }
  if (to === 'all' || (t.listId || 'inbox') === to) return;
  t.listId = to; saveTask(t); render(); toast(`Verplaatst naar ${listName(to)}`);
}
function removeTask(id) {
  const i = S.tasks.findIndex(x => x.id === id); if (i < 0) return;
  const [t] = S.tasks.splice(i, 1); delTask(id); render();
  toast(`"${t.title}" verwijderd`, () => { S.tasks.push(t); saveTask(t); render(); });
}
function toggleStep(t, sid, from) {
  const s = (t.steps || []).find(x => x.id === sid); if (!s) return;
  s.done = !s.done;
  S.stats = { ...S.stats, stepsDone: Math.max(0, (S.stats.stepsDone || 0) + (s.done ? 1 : -1)) };
  addXp(s.done ? STEP_XP : -STEP_XP);
  checkMiles();
  saveTask(t);
  if (s.done) feed(from);
}
function clearDone() {
  const gone = S.tasks.filter(t => t.done && inView(t)); if (!gone.length) return;
  const ids = new Set(gone.map(t => t.id));
  S.tasks = S.tasks.filter(t => !ids.has(t.id));
  gone.forEach(t => delTask(t.id)); render();
  toast(gone.length === 1 ? '1 afgeronde taak verwijderd' : `${gone.length} afgeronde taken verwijderd`, () => { gone.forEach(t => { S.tasks.push(t); saveTask(t); }); render(); });
}
function addSubInline(li, t) {
  const add = li.querySelector('.subadd'); if (!add) return;
  add.innerHTML = '<input type="text" maxlength="120" placeholder="Volgende stap" aria-label="Volgende stap">';
  const inp = add.firstChild; inp.focus();
  inp.addEventListener('keydown', e => {
    if (e.key === 'Escape') { renderTasks(); return; }
    if (e.key !== 'Enter') return;
    e.preventDefault(); const v = inp.value.trim(); if (!v) return renderTasks();
    t.steps = [...(t.steps || []), { id: uid(), text: v, done: false }]; saveTask(t); renderTasks();
    $(`#tasks .task[data-id="${CSS.escape(t.id)}"] .subadd button`)?.click();
  });
  inp.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== inp && !inp.value.trim()) renderTasks(); }, 150));
}

/* ---------- feest ---------- */
let ac = null;
function playSound() {
  if (S.stats.sound === false) return;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); A().sound(ac); } catch (e) { /* geen geluid */ }
}
function cheer() {
  document.querySelectorAll('#meadow .cv').forEach((m, i) => {
    clearTimeout(m._cheer);
    m.classList.remove('pop'); void m.offsetWidth;
    m.style.animationDelay = (i * .15) + 's'; m.classList.add('pop');
    m._cheer = setTimeout(() => { m.classList.remove('pop'); m.style.animationDelay = ''; }, 3200 + i * 150);
  });
}
function celebrate(from, xp, bonus, newFriend = -1) {
  playSound();
  const r = from?.getBoundingClientRect();
  const x = r ? r.left + r.width / 2 : innerWidth / 2, y = r ? r.top : innerHeight / 2;
  const p = document.createElement('div'); p.className = 'fly xp'; p.style.left = (x + 36) + 'px'; p.style.top = (y - 10) + 'px'; p.textContent = `+${xp} XP${bonus ? ' op tijd!' : ''}`;
  document.body.append(p); setTimeout(() => p.remove(), 1900);
  if (newFriend >= 0) {
    // Er komt een nieuw dier bij in de wei.
    const c = document.createElement('div'); c.className = 'fly cv'; c.style.left = x + 'px'; c.style.top = (y - 30) + 'px'; c.innerHTML = A().draw(newFriend, 'party');
    document.body.append(c); setTimeout(() => c.remove(), 1900);
  }
  // Alle dieren in de wei springen even mee, één voor één.
  setTimeout(() => cheer(), 350);
}
// Subtaak af: het dier krijgt een snoepje (wortel, mango of aardbei).
function snackSound() {
  if (S.stats.sound === false) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = ac.currentTime;
    [0, .09].forEach((d, k) => {
      const o = ac.createOscillator(), g = ac.createGain(), s = t0 + d;
      o.type = 'sine'; o.frequency.setValueAtTime(k ? 880 : 660, s);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.08, s + .01); g.gain.exponentialRampToValueAtTime(.001, s + .12);
      o.connect(g).connect(ac.destination); o.start(s); o.stop(s + .14);
    });
  } catch (e) { /* geen geluid */ }
}
let fedTurn = +(localStorage.getItem('dierenTodo.fed') || -1);
function feed(from) {
  snackSound();
  const tr = A().treat;
  if (!tr) { toast(`+${STEP_XP} XP`); return; }
  const visible = c => { const b = c.getBoundingClientRect(); return b.bottom > 40 && b.top < innerHeight - 40; };
  // De dieren krijgen om de beurt een snack: steeds het volgende dier in de wei.
  const herd = [...document.querySelectorAll('#meadow .cv')];
  fedTurn = (fedTurn + 1) % Math.max(1, herd.length);
  try { localStorage.setItem('dierenTodo.fed', fedTurn); } catch (e) { /* geen opslag */ }
  let target = herd[fedTurn] && visible(herd[fedTurn]) ? herd[fedTurn] : null, peek = null;
  if (!target) {
    // De wei is niet in beeld: het dier dat aan de beurt is komt onderin het scherm kijken.
    peek = document.createElement('div'); peek.className = 'peek cv';
    peek.innerHTML = A().draw(fedTurn, 'happy');
    document.body.append(peek); target = peek;
  }
  // Slaapt het dier? Dan wordt het eerst wakker van het fruit, en daarna slaapt het weer verder.
  const sleeping = !peek && $('#meadow').classList.contains('mood-sleep');
  const myTurn = fedTurn;
  if (sleeping) {
    target.innerHTML = A().draw(myTurn, 'ok');
    target.classList.add('wake');
    const tb0 = target.getBoundingClientRect(), ex = document.createElement('div');
    ex.className = 'yum wakeup'; ex.textContent = '!'; ex.style.left = (tb0.left + tb0.width * .75) + 'px'; ex.style.top = (tb0.top + 4) + 'px';
    document.body.append(ex); setTimeout(() => { ex.remove(); target.classList.remove('wake'); }, 900);
  }
  const r = from?.getBoundingClientRect?.() || { left: innerWidth / 2, top: innerHeight / 2, width: 0 };
  const sx = r.left + r.width / 2, sy = r.top;
  const xp = document.createElement('div'); xp.className = 'fly xp small'; xp.style.left = (sx + 18) + 'px'; xp.style.top = (sy - 6) + 'px'; xp.textContent = `+${STEP_XP} XP`;
  document.body.append(xp); setTimeout(() => xp.remove(), 1900);
  // Waar zit de mond? (verhouding binnen de tekening van het dier)
  const svgBox = (peek || target.querySelector('svg')).getBoundingClientRect();
  const [mx, my] = A().mouth || [.9, .6];
  const tx = svgBox.left + svgBox.width * mx, ty = svgBox.top + svgBox.height * my;
  const el = document.createElement('div'); el.className = 'treat'; el.innerHTML = tr.svg;
  el.style.left = tx + 'px'; el.style.top = ty + 'px';
  document.body.append(el);
  const dx = sx - tx, dy = sy - ty, lift = Math.min(sy, ty) - Math.max(sy, ty) - 60;
  // 1. Het fruit vliegt in een boog naar de mond.
  const fly = el.animate([
    { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.6) rotate(0)`, opacity: 0 },
    { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1.2) rotate(0)`, opacity: 1, offset: .12 },
    { transform: `translate(calc(-50% + ${dx * .5}px), calc(-50% + ${(dy * .5) + lift * .5}px)) scale(1.3) rotate(-25deg)`, opacity: 1, offset: .55 },
    { transform: 'translate(-50%,-50%) scale(1) rotate(0)', opacity: 1 },
  ], { duration: 1500, easing: 'ease-in-out', fill: 'forwards' });
  fly.onfinish = () => {
    // 2. Het dier eet het fruit op in drie happen.
    target.classList.add('munch');
    const say = document.createElement('div'); say.className = 'yum'; say.textContent = 'Mmm!';
    say.style.left = tx + 'px'; say.style.top = (svgBox.top - 6) + 'px';
    document.body.append(say);
    const bite = el.animate([
      { clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 0)', offset: .2 },
      { clipPath: 'inset(0 0 0 34%)', offset: .25 }, { clipPath: 'inset(0 0 0 34%)', offset: .5 },
      { clipPath: 'inset(0 0 0 67%)', offset: .55 }, { clipPath: 'inset(0 0 0 67%)', offset: .8 },
      { clipPath: 'inset(0 0 0 100%)', offset: .85 }, { clipPath: 'inset(0 0 0 100%)' },
    ], { duration: 2000, fill: 'forwards' });
    [450, 1050, 1650].forEach(ms => setTimeout(() => crumbs(tx, ty, tr.crumb || '#f28a1e'), ms));
    bite.onfinish = () => {
      el.remove(); say.remove(); target.classList.remove('munch');
      const h = document.createElement('div'); h.className = 'fly heart'; h.textContent = '♥';
      h.style.left = (svgBox.left + svgBox.width * .6) + 'px'; h.style.top = svgBox.top + 'px';
      document.body.append(h); setTimeout(() => h.remove(), 1900);
      if (peek) setTimeout(() => { peek.classList.add('away'); setTimeout(() => peek.remove(), 600); }, 1400);
      if (sleeping) setTimeout(() => { if (target.isConnected && $('#meadow').classList.contains('mood-sleep')) target.innerHTML = A().draw(myTurn, 'sleep'); }, 900);
    };
  };
}
function crumbs(x, y, color) {
  for (let k = 0; k < 4; k++) {
    const c = document.createElement('i'); c.className = 'crumb'; c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.background = color;
    document.body.append(c);
    c.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${(Math.random() - .3) * 30}px, ${28 + Math.random() * 18}px)`, opacity: 0 }], { duration: 700, easing: 'ease-in' }).onfinish = () => c.remove();
  }
}
function banner(t, s) {
  const b = document.createElement('div'); b.className = 'banner'; b.innerHTML = `${esc(t)}<small>${esc(s)}</small>`;
  document.body.append(b); setTimeout(() => b.remove(), 3300);
}
function parade() {
  const w = document.createElement('div'); w.className = 'parade';
  w.innerHTML = Array.from({ length: 7 }, (_, i) => `<div class="cv" style="animation-delay:${i * .28}s;bottom:${8 + (i % 3) * 14}px">${A().draw(i, 'party')}</div>`).join('');
  document.body.append(w); setTimeout(() => w.remove(), 8500);
}

/* ---------- melding ---------- */
let tt = null, undoFn = null;
function toast(msg, undo) {
  $('#toastTxt').textContent = msg; undoFn = undo || null; $('#toastBtn').hidden = !undo;
  $('#toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('#toast').classList.remove('on'), undo ? 6000 : 3000);
}
$('#toastBtn').addEventListener('click', () => { undoFn?.(); undoFn = null; $('#toast').classList.remove('on'); });

/* ---------- e-mail plakken ---------- */
function parseMail(raw) {
  const lines = raw.replace(/\r/g, '').split('\n');
  const H = { from: /^(van|from|afzender)\s*:\s*(.+)$/i, subject: /^(onderwerp|subject)\s*:\s*(.+)$/i, date: /^(verzonden|sent|datum|date)\s*:\s*(.+)$/i, skip: /^(aan|to|cc|bcc)\s*:/i };
  const out = { from: '', subject: '', date: '' };
  let i = 0, lastHeader = -1;
  for (; i < Math.min(lines.length, 25); i++) {
    const l = lines[i].trim();
    let hit = false;
    for (const k of ['from', 'subject', 'date']) { const m = l.match(H[k]); if (m && !out[k]) { out[k] = m[2].trim(); hit = true; } }
    if (hit || H.skip.test(l)) lastHeader = i;
  }
  let body = (lastHeader >= 0 ? lines.slice(lastHeader + 1) : lines).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!out.subject) {
    const first = body.split('\n').find(x => x.trim()) || '';
    out.subject = first.trim().slice(0, 120);
  }
  out.from = out.from.replace(/\s*<[^>]*>\s*$/, m => ` ${m.trim()}`).trim();
  return { ...out, body: body.slice(0, 3000) };
}
function mailNotes() {
  const p = parseMail($('#mText').value);
  const head = [p.from && `Van: ${p.from}`, p.date && `Datum: ${p.date}`].filter(Boolean).join('\n');
  return $('#mShort').checked ? head : [head, p.body].filter(Boolean).join('\n\n');
}
function fillMail() {
  const p = parseMail($('#mText').value);
  $('#mTitle').value = p.subject;
  $('#mNotes').value = mailNotes();
}
function openMail() {
  if (!ready) return;
  $('#mText').value = ''; $('#mTitle').value = ''; $('#mNotes').value = ''; $('#mDue').value = ''; $('#mPrio').value = '3'; $('#mShort').checked = false;
  $('#mList').innerHTML = allLists().map(l => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('');
  $('#mList').value = view === 'all' || view === 'today' ? 'inbox' : view;
  $('#mailSheet').hidden = false; $('#mText').focus();
}
const closeMail = () => { $('#mailSheet').hidden = true; };
$('#mailBtn').addEventListener('click', openMail);
$('#mText').addEventListener('input', fillMail);
$('#mShort').addEventListener('change', () => { $('#mNotes').value = mailNotes(); });
$('#mPaste').addEventListener('click', async () => {
  try { const t = await navigator.clipboard.readText(); if (t) { $('#mText').value = t; fillMail(); } else throw new Error('leeg'); }
  catch (e) { toast('Plakken lukte niet. Houd je vinger in het vak en kies Plakken.'); $('#mText').focus(); }
});
$('#mClose').addEventListener('click', closeMail);
$('#mailSheet').addEventListener('click', e => { if (e.target.id === 'mailSheet') closeMail(); });
$('#mailForm').addEventListener('submit', e => {
  e.preventDefault();
  const title = $('#mTitle').value.trim(); if (!title) { $('#mTitle').focus(); return; }
  addTask(title, $('#mDue').value, +$('#mPrio').value, { notes: $('#mNotes').value, source: 'email', listId: $('#mList').value });
  closeMail(); toast('E-mail opgeslagen als taak');
});

/* ---------- focus ---------- */
let fQueue = [], fIdx = 0, fTimer = null, fEnd = 0;
function focusTask() { return S.tasks.find(t => t.id === fQueue[fIdx] && !t.done); }
function openFocus() {
  if (!ready) return;
  const open = visibleOpen();
  const picked = open.filter(isPicked).sort(cmp), rest = open.filter(t => !isPicked(t)).sort(cmp);
  fQueue = [...picked, ...rest].map(t => t.id); fIdx = 0;
  $('#focus').hidden = false; renderFocus();
}
function renderFocus() {
  if ($('#focus').hidden) return;
  let t = focusTask();
  while (!t && fIdx < fQueue.length - 1) { fIdx++; t = focusTask(); }
  if (!t) {
    $('#fLab').textContent = 'Klaar';
    $('#fTitle').textContent = 'Geen taken meer in deze lijst. Goed gedaan!';
    $('#fMeta').textContent = ''; $('#fNotes').textContent = ''; $('#fSteps').innerHTML = '';
    for (const b of ['#fDone', '#fStart', '#fNext', '#fTomorrow']) $(b).hidden = true;
    return;
  }
  for (const b of ['#fDone', '#fStart', '#fNext', '#fTomorrow']) $(b).hidden = false;
  $('#fLab').textContent = isPicked(t) ? 'Nu doen · gekozen voor vandaag' : 'Nu doen';
  $('#fTitle').textContent = t.title;
  const [dl] = dueLabel(t.due);
  $('#fMeta').textContent = [`Prioriteit ${t.prio}`, dl, estLabel(t.est), listName(t.listId || 'inbox')].filter(Boolean).join(' · ');
  $('#fNotes').textContent = t.notes || '';
  $('#fSteps').innerHTML = (t.steps || []).map(s => `<li class="step${s.done ? ' ok' : ''}"><input type="checkbox" data-step="${esc(s.id)}" ${s.done ? 'checked' : ''} aria-label="${esc(s.text)}"><span>${esc(s.text)}</span></li>`).join('');
  $('#fNext').hidden = fQueue.length < 2;
}
function stopTimer() { clearInterval(fTimer); fTimer = null; $('#fTimer').hidden = true; $('#fStart').textContent = 'Start 10 minuten'; }
function tick() {
  const left = Math.max(0, Math.round((fEnd - Date.now()) / 1000));
  $('#fTime').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  if (left === 0) {
    clearInterval(fTimer); fTimer = null;
    $('#fTimeTxt').textContent = '10 minuten gedaan! Is het klaar, of ga je nog even door?';
    $('#fStart').textContent = 'Nog 10 minuten';
    playSound();
  }
}
$('#focusBtn').addEventListener('click', openFocus);
$('#fClose').addEventListener('click', () => { stopTimer(); $('#focus').hidden = true; render(); });
$('#fNext').addEventListener('click', () => { stopTimer(); fIdx = (fIdx + 1) % fQueue.length; renderFocus(); });
$('#fDone').addEventListener('click', e => { const t = focusTask(); if (!t) return; stopTimer(); toggleDone(t.id, e.currentTarget); fIdx++; setTimeout(renderFocus, 50); });
$('#fTomorrow').addEventListener('click', () => { const t = focusTask(); if (!t) return; stopTimer(); toTomorrow(t); toast('Staat op morgen'); fIdx++; renderFocus(); });
$('#fStart').addEventListener('click', () => {
  const t = focusTask(); if (!t) return;
  fEnd = Date.now() + 10 * 60 * 1000;
  $('#fTimer').hidden = false; $('#fTimeTxt').textContent = 'Gewoon beginnen. Na 10 minuten mag je stoppen.';
  $('#fStart').textContent = 'Opnieuw 10 minuten';
  clearInterval(fTimer); fTimer = setInterval(tick, 1000); tick();
  if (t.startedOn !== today()) { t.startedOn = today(); saveTask(t); addXp(START_XP); toast(`+${START_XP} XP omdat je begint`); }
});
$('#fSteps').addEventListener('change', e => { const id = e.target.dataset.step, t = focusTask(); if (id && t) { toggleStep(t, id, e.target); renderFocus(); } });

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
$('#newTask').addEventListener('input', showParseHint);
$('#addForm').addEventListener('submit', e => {
  e.preventDefault(); if (!ready) return;
  const raw = $('#newTask').value.trim(); if (!raw) { $('#newTask').focus(); return; }
  const p = quickParse(raw);
  const extra = { est: p.est, steps: p.steps.map(text => ({ id: uid(), text, done: false })) };
  if (p.repeat) extra.repeat = p.repeat;
  if (p.energy) extra.energy = p.energy;
  if (p.listId) extra.listId = p.listId;
  addTask(p.title || raw, p.due || $('#newDue').value || (p.repeat ? today() : null), p.prio || newPrio, extra);
  if (p.listId && view !== 'all' && view !== 'today' && p.listId !== view) toast(`Toegevoegd aan "${listName(p.listId)}"`);
  $('#newTask').value = ''; $('#newDue').value = ''; $('#parseHint').textContent = ''; $('#newTask').focus();
});
$('#newListForm').addEventListener('submit', e => {
  e.preventDefault(); if (!ready) return;
  const n = $('#newListName').value.trim(); if (!n) return;
  const l = { id: uid(), name: n, order: Date.now() }; S.lists.push(l); saveList(l); $('#newListName').value = ''; view = l.id; render();
});
$('#lists').addEventListener('click', e => { if (noClick || sortMode) return; const b = e.target.closest('[data-list]'); if (b) { view = b.dataset.list; q = ''; $('#search').value = ''; render(); } });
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
$('#renameList').addEventListener('click', () => { const vt = $('#viewTitle'); vt.focus(); vt.select(); });
$('#colorBtn').addEventListener('click', () => { $('#colorRow').hidden = !$('#colorRow').hidden; });
function setListColor(c) {
  if (!c || !ready) return;
  let l = S.lists.find(x => x.id === view);
  if (!l) { if (view !== 'inbox') return; l = { id: 'inbox', name: listName('inbox'), order: 0 }; S.lists.push(l); }
  l.color = c; saveList(l); $('#colorRow').hidden = true; render();
}
$('#colorRow').addEventListener('click', e => setListColor(e.target.closest('[data-color]')?.dataset.color));
$('#colorRow').addEventListener('change', e => { if (e.target.id === 'ownColor') setListColor(e.target.value); });

/* volgorde van lijsten slepen
   Computer: lijst met de muis slepen.
   Telefoon: lijst even vasthouden, dan staan de lijsten los en schuif je ze. Tik op Klaar. */
let lDrag = null, noClick = false, sortMode = false;
function setSortMode(on) {
  sortMode = on; document.body.classList.toggle('lsortmode', on);
  $('#sortDone').hidden = !on;
  if (on) navigator.vibrate?.(15);
}
function lStart() { if (!lDrag) return; lDrag.on = true; lDrag.el.classList.add('lifting'); document.body.classList.add('lsorting'); }
function lEnd(save) {
  if (!lDrag) return;
  clearTimeout(lDrag.timer);
  const was = lDrag.on; lDrag.el.classList.remove('lifting'); document.body.classList.remove('lsorting'); lDrag = null;
  if (!was) return;
  noClick = true; setTimeout(() => { noClick = false; }, 50);
  if (!save) return render();
  const ids = [...document.querySelectorAll('#lists .li[data-list]:not(.smart)')].map(b => b.dataset.list);
  ids.forEach((id, i) => {
    let l = S.lists.find(x => x.id === id);
    if (!l) { if (id !== 'inbox') return; l = { id: 'inbox', name: listName('inbox') }; S.lists.push(l); }
    if (l.order !== (i + 1) * 10) { l.order = (i + 1) * 10; saveList(l); }
  });
  render();
}
$('#lists').addEventListener('pointerdown', e => {
  const b = e.target.closest('.li[data-list]'); if (!b || b.classList.contains('smart') || !ready || e.button > 0) return;
  lDrag = { el: b, x: e.clientX, y: e.clientY, on: false, free: e.pointerType === 'mouse' || sortMode };
  if (!lDrag.free) lDrag.timer = setTimeout(() => { setSortMode(true); noClick = true; setTimeout(() => { noClick = false; }, 600); }, 450);
});
addEventListener('pointermove', e => {
  if (!lDrag) return;
  const d = Math.hypot(e.clientX - lDrag.x, e.clientY - lDrag.y);
  if (!lDrag.on) {
    if (lDrag.free && d > 6) lStart();
    else if (!lDrag.free && d > 10) { clearTimeout(lDrag.timer); lDrag = null; }
    if (!lDrag?.on) return;
  }
  const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('#lists .li[data-list]:not(.smart)');
  if (!over || over === lDrag.el) return;
  const r = over.getBoundingClientRect(), me = lDrag.el.getBoundingClientRect();
  const row = Math.abs(r.top - me.top) < r.height / 2;   // lijsten naast elkaar (telefoon) of onder elkaar
  const after = row ? e.clientX > r.left + r.width / 2 : e.clientY > r.top + r.height / 2;
  over.parentNode.insertBefore(lDrag.el, after ? over.nextSibling : over);
});
addEventListener('pointerup', () => lEnd(true));
addEventListener('pointercancel', () => lEnd(false));
$('#lists').addEventListener('contextmenu', e => { if (lDrag || sortMode) e.preventDefault(); });
$('#sortDone').addEventListener('click', () => setSortMode(false));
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
$('#nudge').addEventListener('click', e => {
  const b = e.target.closest('[data-late]'); if (!b) return;
  const late = S.tasks.filter(t => isLate(t) && inView(t));
  for (const t of late) { if (b.dataset.late === 'today') t.due = today(); else toTomorrow(t); saveTask(t); }
  render(); toast(b.dataset.late === 'today' ? 'Staan op vandaag' : 'Staan op morgen');
});
$('#badges').addEventListener('click', e => { const id = e.target.closest('[data-mile]')?.dataset.mile; const m = MILES.find(x => x.id === id); if (m && !feestBusy) { feestBusy = true; showFeest(m, () => { feestBusy = false; }); } });
$('#allMiles').addEventListener('click', () => { showAllMiles = !showAllMiles; renderMiles(); });
$('#newRound').addEventListener('click', () => {
  if (!ready) return;
  const old = { roundDay: S.stats.roundDay, roundBase: S.stats.roundBase, roundNo: S.stats.roundNo };
  S.stats = { ...S.stats, roundDay: today(), roundBase: todayCount(), roundNo: roundNo() + 1 };
  saveStats(); lastMeadow = ''; render();
  checkMiles();
  toast(`Ronde ${roundNo()} begint`, () => { S.stats = { ...S.stats, ...old }; saveStats(); lastMeadow = ''; render(); });
});
$('#goalSel').addEventListener('change', e => { if (!ready) return; S.stats = { ...S.stats, goal: +e.target.value }; saveStats(); lastMeadow = ''; render(); });
$('#soundBtn').addEventListener('click', () => { if (!ready) return; S.stats = { ...S.stats, sound: S.stats.sound === false }; saveStats(); renderStats(); playSound(); });
$('#calmBtn').addEventListener('click', () => { if (!ready) return; S.stats = { ...S.stats, calm: !S.stats.calm }; saveStats(); document.documentElement.classList.toggle('calm', S.stats.calm); renderStats(); });
$('#animalSel').addEventListener('change', e => setAnimal(e.target.value, true));
$('#loginPick').addEventListener('click', e => { const b = e.target.closest('[data-animal]'); if (b) setAnimal(b.dataset.animal, false); });
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  $('#loginErr').hidden = true; $('#loginBtn').disabled = true;
  try {
    if (store?.mode === 'github') {
      await store.signIn({ name: $('#ghName').value, token: $('#ghToken').value, repo: $('#ghRepo').value, confirmNew });
      $('#ghToken').value = ''; confirmNew = false; $('#loginBtn').textContent = 'Inloggen';
    } else {
      await store?.signIn($('#loginEmail').value.trim(), $('#loginPass').value); $('#loginPass').value = '';
    }
  } catch (err) {
    console.error(err);
    if (err?.code === 'NEW') { confirmNew = true; $('#loginBtn').textContent = 'Ja, begin met deze naam'; }
    $('#loginErr').textContent = err?.userMsg || (err?.status === 400 ? 'E-mailadres of wachtwoord klopt niet.' : err?.status === 429 ? 'Te veel pogingen. Wacht even en probeer het opnieuw.' : 'Inloggen lukte niet. Controleer je internet.');
    $('#loginErr').hidden = false;
  } finally { $('#loginBtn').disabled = false; }
});
$('#logoutBtn').addEventListener('click', () => store?.signOut());
$('#localBtn').addEventListener('click', () => chooseLocal(true));
$('#ghName').addEventListener('input', () => { confirmNew = false; $('#loginBtn').textContent = 'Inloggen'; $('#loginErr').hidden = true; });
$('#linkBtn').addEventListener('click', () => chooseLocal(false));

function onTaskClick(e) {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const id = b.closest('.task').dataset.id, t = S.tasks.find(x => x.id === id); if (!t) return;
  if (b.dataset.act === 'done') toggleDone(id, b);
  else if (b.dataset.act === 'step') { toggleStep(t, b.dataset.step, b); renderTasks(); }
  else if (b.dataset.act === 'addsub') addSubInline(b.closest('.task'), t);
  else if (b.dataset.act === 'del') removeTask(id);
  else if (b.dataset.act === 'prio') { t.prio = t.prio % 4 + 1; saveTask(t); renderTasks(); }
  else if (b.dataset.act === 'star') togglePick(t);
  else openEdit(id);
}
$('#tasks').addEventListener('click', onTaskClick);
$('#doneList').addEventListener('click', onTaskClick);
$('#clearDone').addEventListener('click', clearDone);
$('#lvlMode').addEventListener('change', e => {
  if (!ready) return;
  S.stats = { ...S.stats, levelMode: e.target.value === 'week' ? 'week' : 'all' }; saveStats(); renderStats();
  toast(e.target.value === 'week' ? 'Je niveau begint elke maandag opnieuw' : 'Je niveau loopt door');
});
$('#lvlReset').addEventListener('click', () => {
  if (!ready) return;
  const old = S.stats.xpReset || 0;
  S.stats = { ...S.stats, xpReset: S.stats.xp || 0 }; saveStats(); renderStats();
  toast('Je niveau begint opnieuw bij 1', () => { S.stats = { ...S.stats, xpReset: old }; saveStats(); renderStats(); });
});

/* slepen */
let dragId = null;
$('#tasks').addEventListener('dragstart', e => { const li = e.target.closest('.task'); if (!li) return; dragId = li.dataset.id; li.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragId); } catch (x) { /* oude browser */ } });
$('#tasks').addEventListener('dragend', e => { e.target.closest?.('.task')?.classList.remove('dragging'); document.querySelectorAll('.li.over').forEach(x => x.classList.remove('over')); dragId = null; });
$('#lists').addEventListener('dragover', e => { const b = e.target.closest('[data-list]'); if (!b || !dragId || b.dataset.list === 'all') return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; document.querySelectorAll('.li.over').forEach(x => x !== b && x.classList.remove('over')); b.classList.add('over'); });
$('#lists').addEventListener('dragleave', e => { const b = e.target.closest('[data-list]'); if (b && !b.contains(e.relatedTarget)) b.classList.remove('over'); });
$('#lists').addEventListener('drop', e => { const b = e.target.closest('[data-list]'); if (!b) return; e.preventDefault(); b.classList.remove('over'); const id = dragId || e.dataTransfer.getData('text/plain'); if (id) moveTask(id, b.dataset.list); });

/* bewerken */
const editTask = () => S.tasks.find(x => x.id === editId);
function renderSteps() {
  const t = editTask(); if (!t) return;
  $('#eSteps').innerHTML = (t.steps || []).map(s => `<li class="step${s.done ? ' ok' : ''}"><input type="checkbox" data-step="${esc(s.id)}" ${s.done ? 'checked' : ''} aria-label="${esc(s.text)}"><span>${esc(s.text)}</span><button type="button" class="x" data-del="${esc(s.id)}" aria-label="Subtaak verwijderen">×</button></li>`).join('');
}
function openEdit(id) {
  const t = S.tasks.find(x => x.id === id); if (!t) return; editId = id;
  $('#eTitle').value = t.title; $('#eNotes').value = t.notes || ''; $('#eDue').value = t.due || ''; $('#ePrio').value = String(t.prio);
  $('#eEst').value = t.est ? String(t.est) : '';
  $('#eRepeat').value = t.repeat || ''; $('#eEnergy').value = t.energy || '';
  $('#eList').innerHTML = allLists().map(l => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('');
  $('#eList').value = t.listId || 'inbox';
  $('#eToday').textContent = isPicked(t) ? 'Van mijn dag halen' : 'Op mijn dag zetten';
  renderSteps();
  $('#sheet').hidden = false; $('#eTitle').focus();
}
const closeEdit = () => { $('#sheet').hidden = true; editId = null; render(); };
function addStep() {
  const t = editTask(), v = $('#eStepNew').value.trim(); if (!t || !v) return;
  t.steps = [...(t.steps || []), { id: uid(), text: v, done: false }];
  saveTask(t); $('#eStepNew').value = ''; renderSteps(); $('#eStepNew').focus();
}
$('#eStepAdd').addEventListener('click', addStep);
$('#eStepNew').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addStep(); } });
$('#eSteps').addEventListener('change', e => { const id = e.target.dataset.step, t = editTask(); if (id && t) { toggleStep(t, id, e.target); renderSteps(); } });
$('#eSteps').addEventListener('click', e => {
  const id = e.target.closest('[data-del]')?.dataset.del, t = editTask(); if (!id || !t) return;
  const s = t.steps.find(x => x.id === id); if (s?.done) addXp(-STEP_XP);
  t.steps = t.steps.filter(x => x.id !== id); saveTask(t); renderSteps();
});
$('#eToday').addEventListener('click', () => { const t = editTask(); if (!t) return; togglePick(t); $('#eToday').textContent = isPicked(t) ? 'Van mijn dag halen' : 'Op mijn dag zetten'; });
$('#eTomorrow').addEventListener('click', () => { const t = editTask(); if (!t) return; toTomorrow(t); $('#eDue').value = t.due; toast('Staat op morgen'); });
$('#editForm').addEventListener('submit', e => {
  e.preventDefault(); const t = editTask(); if (!t) return closeEdit();
  const rp = $('#eRepeat').value || null;
  Object.assign(t, { title: $('#eTitle').value.trim() || t.title, notes: $('#eNotes').value, due: $('#eDue').value || (rp ? today() : null), prio: +$('#ePrio').value, est: +$('#eEst').value || null, listId: $('#eList').value, repeat: rp, energy: $('#eEnergy').value || null });
  if (!rp) t.repDay = null; else if ($('#eDue').value) t.repDay = +t.due.slice(8);
  saveTask(t); closeEdit();
});
$('#eClose').addEventListener('click', closeEdit);
$('#eDel').addEventListener('click', () => { const id = editId; $('#sheet').hidden = true; editId = null; removeTask(id); });
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeEdit(); });
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!$('#sheet').hidden) closeEdit();
  else if (!$('#mailSheet').hidden) closeMail();
  else if (!$('#focus').hidden) $('#fClose').click();
  else if (!$('#review').hidden) closeReview();
});

/* ---------- blijft liggen: oude taken met een lage prioriteit ---------- */
const STALE_DAYS = 21;
const STALE_GAP = { day: 1, week: 7, '2weeks': 14, month: 30 };
const STALE_AGAIN = { day: 'morgen', week: 'over een week', '2weeks': 'over 2 weken', month: 'over een maand' };
const staleFreq = () => S.stats.staleFreq || (S.stats.stale === false ? 'off' : 'day');
// Mag het blok vandaag verschijnen? Dat hangt af van hoe vaak je het wilt zien.
function staleDue() {
  const f = staleFreq(), st = S.stats;
  if (f === 'off' || !STALE_GAP[f] || st.staleHidden === today()) return false;
  if (f === 'day' || st.staleShown === today()) return true;
  return !st.staleShown || addDays(st.staleShown, STALE_GAP[f]) <= today();
}
function staleTasks() {
  const now = Date.now();
  return S.tasks.filter(t => !t.done && +t.prio >= 3 && t.created && now - t.created >= STALE_DAYS * 864e5
    && !t.repeat && !isPicked(t) && !(t.snooze && t.snooze > today()))
    .sort((a, b) => a.created - b.created);
}
function ageLabel(ms) {
  const d = Math.floor((Date.now() - ms) / 864e5);
  if (d >= 60) return `ligt er al ruim ${Math.floor(d / 30)} maanden`;
  return `ligt er al ${Math.floor(d / 7)} weken`;
}
function renderStale() {
  const box = $('#stale');
  const list = ready && view === 'all' && !q.trim() && staleDue() ? staleTasks() : [];
  if (!list.length) { box.hidden = true; box.innerHTML = ''; return; }
  if (S.stats.staleShown !== today()) { S.stats = { ...S.stats, staleShown: today() }; saveStats(); }
  box.hidden = false;
  box.innerHTML = `<div class="sthead"><b>Blijft al even liggen</b><button type="button" class="linkbtn" data-st="hide">Verbergen</button></div>
  <p>Zin om er eentje op te pakken? Een kleine stap is ook goed. Of laat hem los: weggooien mag ook.</p>
  <ul>${list.slice(0, 3).map(t => `<li data-id="${esc(t.id)}"><button type="button" class="sttl" data-st="edit">${esc(t.title)}<small>${ageLabel(t.created)} · prioriteit ${t.prio}</small></button>
  <button type="button" class="btn ghost" data-st="pick">Op mijn dag</button><button type="button" class="btn ghost" data-st="later">Later</button><button type="button" class="btn ghost" data-st="drop">Weg ermee</button></li>`).join('')}</ul>
  ${list.length > 3 ? `<p class="small">En nog ${list.length - 3} andere.</p>` : ''}`;
}
$('#stale').addEventListener('click', e => {
  const b = e.target.closest('[data-st]'); if (!b || !ready) return;
  const act = b.dataset.st;
  if (act === 'hide') { S.stats = { ...S.stats, staleHidden: today() }; saveStats(); render(); toast(`Verborgen tot ${STALE_AGAIN[staleFreq()] || 'later'}. Onderaan stel je bij "Blijft liggen" in hoe vaak je dit ziet.`); return; }
  const id = b.closest('li')?.dataset.id, t = S.tasks.find(x => x.id === id); if (!t) return;
  if (act === 'edit') openEdit(id);
  else if (act === 'pick') togglePick(t);
  else if (act === 'later') { t.snooze = addDays(today(), 14); saveTask(t); render(); toast('Prima. Over 2 weken vraag ik het nog een keer.', () => { t.snooze = null; saveTask(t); render(); }); }
  else if (act === 'drop') removeTask(id);
});
$('#staleSel').addEventListener('change', e => {
  if (!ready) return; const v = e.target.value;
  S.stats = { ...S.stats, staleFreq: v, stale: v !== 'off', staleShown: null, staleHidden: null }; saveStats(); render();
  toast(v === 'off' ? '"Blijft liggen" staat uit' : `Je ziet "Blijft liggen" ${$('#staleSel').selectedOptions[0].textContent.toLowerCase()}`);
});

/* ---------- terugblik op de week ---------- */
const DAYNAME = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
// Zondag: deze week. Maandag: de week ervoor. Andere dagen: deze week tot nu toe.
const reviewWeek = () => new Date().getDay() === 1 ? addDays(weekStart(), -7) : weekStart();
function weekData(ws) {
  const st = S.stats, days = Array.from({ length: 7 }, (_, i) => addDays(ws, i)).filter(d => d <= today());
  const per = days.map(d => [d, (st.byDay || {})[d] || 0]);
  const n = per.reduce((a, [, c]) => a + c, 0);
  const best = per.reduce((a, b) => b[1] > a[1] ? b : a, ['', 0]);
  const xp = days.reduce((a, d) => a + ((st.xpByDay || {})[d] || 0), 0);
  const active = per.filter(([, c]) => c > 0).length;
  const miles = Object.entries(st.earnedAt || {}).filter(([, d]) => days.includes(d)).map(([id]) => MILES.find(m => m.id === id)?.label).filter(Boolean);
  const tasks = S.tasks.filter(t => t.done && t.doneAt && days.includes(t.doneAt)).sort((a, b) => a.prio - b.prio).slice(0, 5);
  return { n, best, xp, active, miles, tasks };
}
function openReview(ws = reviewWeek()) {
  const w = weekData(ws), a = A();
  const end = addDays(ws, 6) > today() ? today() : addDays(ws, 6);
  $('#rvRange').textContent = `${nice(ws)} t/m ${nice(end)}`;
  $('#rvAnimal').innerHTML = a.draw(w.n ? 1 : 0, w.n ? 'party' : 'ok');
  let h;
  if (!w.n) h = '<p class="rvtxt">Een rustige week. Dat mag ook. Volgende week is er weer een nieuwe kans.</p>';
  else {
    h = `<div class="rvnums"><div><b>${w.n}</b><span>${w.n === 1 ? 'taak af' : 'taken af'}</span></div><div><b>${w.active}</b><span>${w.active === 1 ? 'dag bezig' : 'dagen bezig'}</span></div><div><b>${w.xp}</b><span>XP</span></div></div>`;
    if (w.best[1] > 1) h += `<p class="rvtxt">Je drukste dag was <b>${DAYNAME[parse(w.best[0]).getDay()]}</b>, met ${w.best[1]} taken.</p>`;
    if (w.miles.length) h += `<p class="rvtxt">Mijlpaal gehaald: <b>${w.miles.map(esc).join(', ')}</b></p>`;
    if (w.tasks.length) h += `<p class="rvlab">Hier mag je trots op zijn</p><ul class="rvlist">${w.tasks.map(t => `<li>${esc(t.title)}</li>`).join('')}</ul>`;
  }
  $('#rvBody').innerHTML = h;
  $('#rvAuto').checked = S.stats.review !== false;
  $('#review').hidden = false;
  if (w.n) { playSound(); cheer(); }
}
function autoReview() {
  if (!ready || S.stats.review === false || !$('#review').hidden) return;
  const d = new Date().getDay(); if (d !== 0 && d !== 1) return;
  const ws = reviewWeek(); if (S.stats.reviewSeen === ws || !weekData(ws).n) return;
  S.stats = { ...S.stats, reviewSeen: ws }; saveStats();
  openReview(ws);
}
const closeReview = () => { $('#review').hidden = true; };
$('#rvClose').addEventListener('click', closeReview);
$('#review').addEventListener('click', e => { if (e.target.id === 'review') closeReview(); });
$('#rvAuto').addEventListener('change', e => { S.stats = { ...S.stats, review: e.target.checked }; saveStats(); });
$('#reviewBtn').addEventListener('click', () => { if (ready) openReview(); });

setInterval(() => { if (ready && $('#sheet').hidden && $('#mailSheet').hidden) render(); }, 60000);
boot();
