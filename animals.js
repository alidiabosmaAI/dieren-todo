// Elk dier heeft eigen tekeningen, kleuren, niveaunamen, teksten en geluid.
// Een nieuw dier toevoegen: kopieer een blok in ANIMALS en pas het aan.

const shadow = '<ellipse cx="62" cy="78" rx="46" ry="4" fill="rgba(0,0,0,.15)"/>';
const zz = mood => mood === 'sleep'
  ? '<text x="100" y="14" font-size="14" font-weight="800" fill="#fff" font-family="Nunito,sans-serif">z</text><text x="110" y="6" font-size="10" font-weight="800" fill="#fff" font-family="Nunito,sans-serif">z</text>'
  : '';
function eyes(mood, x, y) {
  if (mood === 'sleep') return `<path d="M${x - 5} ${y + 1}q4.5 3 9 0" stroke="#1b120c" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  if (mood === 'party') return `<path d="M${x - 5} ${y + 3}q4.5-6 9 0" stroke="#1b120c" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  return `<circle cx="${x}" cy="${y}" r="4" fill="#1b120c"/><circle cx="${x + 1.4}" cy="${y - 1.4}" r="1.3" fill="#fff"/>`;
}

/* ---------- cavia ---------- */
// Een kleur wat donkerder maken (voor de oortjes).
const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const FURS = [['#c9772f', '#fff4e6'], ['#3d2b20', '#e8a464'], ['#f0cfa3', '#ffffff'], ['#8a5536', '#2a1c13'], ['#e9e2d8', '#c07a3c'], ['#b5652b', '#3a2618']];
function cavia(i, mood) {
  const [f, p] = FURS[i % FURS.length];
  const mouth = mood === 'sleep'
    ? '<path d="M106 53h5" stroke="#5a3a2a" stroke-width="1.8" stroke-linecap="round"/>'
    : '<path d="M104 52q3.5 4 7 0" stroke="#5a3a2a" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
  return `<svg viewBox="0 0 124 82" aria-hidden="true">${zz(mood)}${shadow}
  <ellipse cx="30" cy="72" rx="7" ry="5" fill="#e9a3a0"/><ellipse cx="84" cy="73" rx="7" ry="5" fill="#e9a3a0"/>
  <path d="M10 52C10 28 34 18 62 18s50 10 50 32-20 26-50 26S10 74 10 52z" fill="${f}"/>
  <path d="M70 22c14-2 34 2 40 16 4 10 2 22-8 28-10 3-24 2-30-6-8-10-10-30-2-38z" fill="${p}"/>
  <path d="M20 34c6-10 18-12 22-6s-2 18-12 22-14-6-10-16z" fill="${p}" opacity=".9"/>

  <g class="ear"><path d="M91 22C85 15 74 17 72 26c-1 6 3 10 8 8 4-2 7-7 11-12z" fill="${shade(f, .72)}"/>
  <path d="M87 22c-5-2-10 0-11 6" stroke="${shade(f, .5)}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"/></g>
  ${eyes(mood, 95, 38)}
  <ellipse cx="111" cy="46" rx="3.2" ry="2.4" fill="#e86f8e"/>
  ${mouth}
  <circle cx="100" cy="48" r="4" fill="#ff8fab" opacity="${mood === 'sleep' ? 0 : .55}"/>
  <path class="whisk" d="M112 50l9-2M112 52l9 2" stroke="#7a5a4a" stroke-width="1" opacity=".6"/>
  </svg>`;
}
function wheek(ac) {
  const t0 = ac.currentTime;
  for (let k = 0; k < 2; k++) {
    const o = ac.createOscillator(), g = ac.createGain(), s = t0 + k * .16;
    o.type = 'triangle';
    o.frequency.setValueAtTime(900, s);
    o.frequency.exponentialRampToValueAtTime(1900, s + .11);
    g.gain.setValueAtTime(0, s);
    g.gain.linearRampToValueAtTime(.12, s + .02);
    g.gain.exponentialRampToValueAtTime(.001, s + .14);
    o.connect(g).connect(ac.destination);
    o.start(s); o.stop(s + .15);
  }
}

/* ---------- olifant ---------- */
const sparkle = (x, y, r = 5) => `<path d="M${x} ${y - r}L${x + r * .3} ${y - r * .3}L${x + r} ${y}L${x + r * .3} ${y + r * .3}L${x} ${y + r}L${x - r * .3} ${y + r * .3}L${x - r} ${y}L${x - r * .3} ${y - r * .3}Z" fill="#ffd23f"/>`;
const GREYS = [['#9ba6b2', '#87929f', '#f2b8c6'], ['#7f8b98', '#6b7684', '#e9a9b9'], ['#b9c3cc', '#a2adb8', '#f6c7d2'], ['#f3a9c4', '#e58fb0', '#ffd6e4'], ['#8e9aa8', '#7a8694', '#f0b3c3'], ['#a99f98', '#958b84', '#f2bccb']];
function olifant(i, mood) {
  const [f, d, e] = GREYS[i % GREYS.length];
  const extra = mood === 'party' ? sparkle(100, 6) + sparkle(116, 12, 4) + sparkle(86, 2, 3.5) : '';
  return `<svg viewBox="0 -6 124 88" aria-hidden="true">${zz(mood)}${shadow}
  <path class="tail" d="M13 40q-8 4-6 14" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/>
  <rect x="20" y="54" width="13" height="23" rx="5" fill="${d}"/><rect x="60" y="54" width="13" height="23" rx="5" fill="${d}"/>
  <ellipse cx="50" cy="44" rx="38" ry="25" fill="${f}"/>
  <rect x="34" y="56" width="13" height="22" rx="5" fill="${f}"/><rect x="72" y="56" width="13" height="22" rx="5" fill="${f}"/>
  <path class="trunk" d="M107 42q10 8 8 22q-1 7-7 8" stroke="${f}" stroke-width="10" fill="none" stroke-linecap="round"/>
  <circle cx="94" cy="36" r="20" fill="${f}"/>
  <g class="ear"><ellipse cx="80" cy="37" rx="14" ry="19" fill="${d}"/>
  <ellipse cx="80" cy="38" rx="8.5" ry="12.5" fill="${e}"/></g>
  ${eyes(mood, 100, 31)}
  <circle cx="103" cy="40" r="3.6" fill="#ff8fab" opacity="${mood === 'sleep' ? 0 : .5}"/>
  ${extra}</svg>`;
}
// Zacht, warm belletje (twee tonen, zoals een houten xylofoon).
function chime(ac, notes, type = 'sine', len = .35) {
  const t0 = ac.currentTime;
  notes.forEach((f, k) => {
    const o = ac.createOscillator(), g = ac.createGain(), s = t0 + k * .13;
    o.type = type;
    o.frequency.setValueAtTime(f, s);
    g.gain.setValueAtTime(0, s);
    g.gain.linearRampToValueAtTime(.14, s + .01);
    g.gain.exponentialRampToValueAtTime(.001, s + len);
    o.connect(g).connect(ac.destination);
    o.start(s); o.stop(s + len + .02);
  });
}
const olifantGeluid = ac => chime(ac, [523, 659, 784]);

/* ---------- schildpad ---------- */
const SHELLS = [['#4f8f46', '#3a6d34', '#8cc07a', '#a9cf85'], ['#7a5a3a', '#5c432a', '#b08a5e', '#b9d08f'], ['#2f7d7a', '#215c5a', '#6fb5ae', '#a7d3a0'], ['#8f8a3c', '#6c682c', '#c4bd6a', '#b4cf8a'], ['#5d6fa8', '#45537f', '#9aa8d6', '#a9cf95'], ['#a3683a', '#7c4f2b', '#d59a62', '#b6d28c']];
function schildpad(i, mood) {
  const [sh, dk, lt, skin] = SHELLS[i % SHELLS.length];
  const head = mood === 'sleep' ? 'cx="99" cy="58" r="10"' : 'cx="106" cy="50" r="13"';
  const face = mood === 'sleep'
    ? ''
    : `${eyes(mood, 110, 46)}<path d="M108 55q4 3 8 0" stroke="#2c3a22" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="104" cy="53" r="3" fill="#ff8fab" opacity=".5"/>`;
  const extra = mood === 'party' ? sparkle(96, 14) + sparkle(114, 22, 4) + sparkle(30, 12, 3.5) : '';
  return `<svg viewBox="0 0 124 82" aria-hidden="true">${zz(mood)}${shadow}
  <path class="tail" d="M18 60l-10 4 10 2z" fill="${skin}"/>
  <rect class="leg l1" x="24" y="60" width="14" height="16" rx="6" fill="${skin}"/><rect class="leg l2" x="76" y="60" width="14" height="16" rx="6" fill="${skin}"/>
  <g class="head"><path d="M88 58q8-8 14-8" stroke="${skin}" stroke-width="12" fill="none" stroke-linecap="round"/>
  <circle ${head} fill="${skin}"/></g>
  <path d="M16 62C16 34 36 18 60 18s44 16 44 44z" fill="${sh}"/>
  <path d="M48 26l12-4 12 4 2 13-14 7-14-7z" fill="${lt}" opacity=".85"/>
  <path d="M28 46l14-6 8 12-6 10H30z" fill="${lt}" opacity=".85"/>
  <path d="M92 46l-14-6-8 12 6 10h14z" fill="${lt}" opacity=".85"/>
  <rect x="12" y="58" width="96" height="8" rx="4" fill="${dk}"/>
  <g class="head">${face}</g>${extra}</svg>`;
}
const schildpadGeluid = ac => chime(ac, [440, 660], 'triangle', .25);


/* ---------- panda ---------- */
const PANDAS = [['#1f1f22', '#ffffff'], ['#e58fb0', '#ffffff'], ['#3a3d45', '#ffffff'], ['#1f1f22', '#ffffff'], ['#5b6170', '#ffffff'], ['#2a2730', '#ffffff']];
let clipNo = 0;
function pandaEye(mood, x, y) {
  if (mood === 'sleep') return `<path d="M${x - 4} ${y + 1}q4 3 8 0" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  if (mood === 'party') return `<path d="M${x - 4} ${y + 2}q4-5 8 0" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  return `<circle cx="${x}" cy="${y}" r="3.4" fill="#fff"/><circle cx="${x + .6}" cy="${y}" r="2.2" fill="#1b120c"/><circle cx="${x + 1.3}" cy="${y - .9}" r=".8" fill="#fff"/>`;
}
function panda(i, mood) {
  const [k, w] = PANDAS[i % PANDAS.length];
  const id = 'pc' + (clipNo++);
  const extra = mood === 'party' ? sparkle(100, 6) + sparkle(116, 12, 4) + sparkle(84, 2, 3.5) : '';
  const mouth = mood === 'sleep'
    ? '<path d="M110 50h4" stroke="#3a2a22" stroke-width="1.6" stroke-linecap="round"/>'
    : '<path d="M108 49q3 3.5 6 0" stroke="#3a2a22" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
  return `<svg viewBox="0 0 124 82" aria-hidden="true">${zz(mood)}${shadow}
  <defs><clipPath id="${id}"><ellipse cx="52" cy="47" rx="38" ry="26"/></clipPath></defs>
  <rect x="20" y="54" width="15" height="22" rx="7" fill="${k}"/><rect x="62" y="54" width="15" height="22" rx="7" fill="${k}"/>
  <ellipse cx="52" cy="47" rx="38" ry="26" fill="${w}"/>
  <path d="M62 18h16l-2 62H58z" fill="${k}" clip-path="url(#${id})"/>
  <circle class="tail" cx="15" cy="40" r="5" fill="${w}"/>
  <rect x="34" y="58" width="15" height="20" rx="7" fill="${k}"/><rect x="72" y="58" width="15" height="20" rx="7" fill="${k}"/>
  <g class="ear"><circle cx="81" cy="19" r="7.5" fill="${k}"/><circle cx="103" cy="17" r="7.5" fill="${k}"/></g>
  <circle cx="94" cy="36" r="20" fill="${w}"/>
  <ellipse cx="99" cy="33" rx="6.5" ry="8.5" fill="${k}" transform="rotate(-25 99 33)"/>
  ${pandaEye(mood, 99, 33)}
  <ellipse cx="110" cy="44" rx="7.5" ry="6" fill="${w}"/>
  <ellipse cx="114" cy="41.5" rx="3.2" ry="2.3" fill="${k}"/>
  ${mouth}
  <circle cx="96" cy="46" r="3.6" fill="#ff8fab" opacity="${mood === 'sleep' ? 0 : .5}"/>
  ${i % PANDAS.length === 1 ? '<g transform="translate(104 14)"><circle cx="0" cy="-4" r="3" fill="#ffb3c9"/><circle cx="4" cy="0" r="3" fill="#ffb3c9"/><circle cx="0" cy="4" r="3" fill="#ffb3c9"/><circle cx="-4" cy="0" r="3" fill="#ffb3c9"/><circle r="2.4" fill="#ffd23f"/></g><g transform="translate(84 55) rotate(-10)"><path d="M0 0L-9-6Q-11 0-9 6z" fill="#ff5c93"/><path d="M0 0L9-6Q11 0 9 6z" fill="#ff5c93"/><path d="M-7-3.5q-1 3.5 0 7M7-3.5q1 3.5 0 7" stroke="#d63a72" stroke-width="1" fill="none" opacity=".7"/><circle r="2.8" fill="#e8407c"/></g>' : ''}
  ${extra}</svg>`;
}
const pandaGeluid = ac => chime(ac, [330, 392, 494], 'sine', .3);

/* ---------- pinguïn ---------- */
const PENGS = [['#1f2a3a', '#ffffff', '#ff9f1c'], ['#2b2f36', '#fffaf0', '#ff8a3d'], ['#26364f', '#ffffff', '#ffb02e'], ['#8c96a3', '#d9dee5', '#f2994a'], ['#3a3f4a', '#ffffff', '#ff9f1c'], ['#1c2533', '#fff8e6', '#ffc233']];
function pinguin(i, mood) {
  const [b, w, o] = PENGS[i % PENGS.length];
  const extra = mood === 'party' ? sparkle(96, 8) + sparkle(110, 16, 4) + sparkle(30, 12, 3.5) : '';
  const cheek = i % PENGS.length === 5 ? `<ellipse cx="62" cy="34" rx="5" ry="7" fill="#ffd23f" opacity=".85"/>` : '';
  return `<svg viewBox="0 0 124 82" aria-hidden="true">${zz(mood)}${shadow}
  <ellipse cx="52" cy="76" rx="9" ry="4" fill="${o}"/><ellipse cx="72" cy="76" rx="9" ry="4" fill="${o}"/>
  <path class="wing w1" d="M40 36c-10 8-14 20-12 30 6-4 12-12 14-22z" fill="${b}"/>
  <ellipse cx="60" cy="44" rx="26" ry="33" fill="${b}"/>
  <ellipse cx="66" cy="52" rx="18" ry="24" fill="${w}"/>
  <ellipse cx="70" cy="30" rx="14" ry="12" fill="${w}"/>
  ${cheek}
  <path class="wing w2" d="M80 40c9 6 13 16 12 26-6-3-12-10-14-19z" fill="${b}"/>
  ${eyes(mood, 75, 27)}
  <path d="M82 30q8 1 12 4q-4 3-12 4z" fill="${o}"/>
  <circle cx="74" cy="36" r="3.4" fill="#ff8fab" opacity="${mood === 'sleep' ? 0 : .55}"/>
  ${extra}</svg>`;
}
function pinguinGeluid(ac) {
  const t0 = ac.currentTime;
  for (let k = 0; k < 2; k++) {
    const o = ac.createOscillator(), g = ac.createGain(), s = t0 + k * .17;
    o.type = 'triangle';
    o.frequency.setValueAtTime(1150, s);
    o.frequency.exponentialRampToValueAtTime(720, s + .12);
    g.gain.setValueAtTime(0, s);
    g.gain.linearRampToValueAtTime(.12, s + .015);
    g.gain.exponentialRampToValueAtTime(.001, s + .15);
    o.connect(g).connect(ac.destination);
    o.start(s); o.stop(s + .16);
  }
}

/* ---------- snoepjes voor een afgeronde subtaak ---------- */
const WORTEL = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M27 9c3 1 5 3 5 5L13 36c-2 1-4-1-3-3z" fill="#f28a1e"/><path d="M17 24l4 2M20 19l4 2M14 29l3 1.5" stroke="#c9660c" stroke-width="1.6" stroke-linecap="round"/><path d="M28 10c-1-4 0-7 2-8 0 3 1 5 2 7M30 11c2-3 5-4 7-3-2 2-4 3-6 4M29 10c-3-2-4-5-3-7 2 1 3 4 4 6" fill="#4aa63a"/></svg>';
const MANGO = '<svg viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="mg" x1="0" y1=".9" x2="1" y2=".2"><stop offset="0" stop-color="#ffd21f"/><stop offset=".5" stop-color="#f58a1f"/><stop offset="1" stop-color="#d42a33"/></linearGradient></defs><path d="M30 12c6 1 9 7 8 14-1 7-8 11-17 11-8 0-15-3-16-8-1-4 3-6 7-9 4-3 7-9 18-8z" fill="url(#mg)"/><ellipse cx="17" cy="21" rx="5" ry="2.6" fill="#fff" opacity=".35" transform="rotate(-25 17 21)"/><path d="M30.5 11c-4-6-15-7-22 3 7-3 15-4 22-3z" fill="#4c9a2a"/><path d="M30 11c-7-2-14-1-20 2" stroke="#8cc63f" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M30 12l1.5-3" stroke="#3f7a1f" stroke-width="2.4" stroke-linecap="round"/></svg>';
const AARDBEI = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 15c0-3 5-5 12-5s12 2 12 5c0 9-7 20-12 22C15 35 8 24 8 15z" fill="#e8364a"/><g fill="#ffe08a"><circle cx="14" cy="18" r="1.1"/><circle cx="20" cy="16" r="1.1"/><circle cx="26" cy="18" r="1.1"/><circle cx="17" cy="24" r="1.1"/><circle cx="23" cy="24" r="1.1"/><circle cx="20" cy="30" r="1.1"/></g><path d="M20 12l-7-5 4 6-7 0 8 3zM20 12l7-5-4 6 7 0-8 3z" fill="#3f9a36"/><path d="M20 12V5" stroke="#3f9a36" stroke-width="2" stroke-linecap="round"/></svg>';

const BAMBOE = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M30 17c3-7 8-10 10-10-1 4-4 8-10 10zM31 24c4 1 8 5 8 9-4-1-7-4-8-9z" fill="#4fae34"/><rect x="0" y="17" width="34" height="7" rx="3" fill="#6cbf3f"/><rect x="1" y="18.5" width="32" height="1.8" rx="1" fill="#a3dc6f" opacity=".8"/><path d="M11 16.5v8M23 16.5v8" stroke="#3f8a26" stroke-width="2" stroke-linecap="round"/></svg>';
const VIS = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 20c5-8 16-10 24-4l7-6v20l-7-6c-8 6-19 4-24-4z" fill="#5fa8e0"/><path d="M10 22c5 4 13 5 19 1" stroke="#3f7fb8" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M16 14c3 3 3 9 0 12" stroke="#8cc8f2" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="11.5" cy="18" r="1.8" fill="#1b2a3a"/><circle cx="12" cy="17.5" r=".6" fill="#fff"/></svg>';

export const ANIMALS = {
  cavia: {
    key: 'cavia', name: 'Cavia', title: 'Cavia To Do',
    tagline: 'Rond je taken af en kijk hoe de wei volloopt.',
    colors: { band: 'light-dark(#ff8a1f,#b8560a)', band2: 'light-dark(#ffb25c,#8f430a)', ground: 'light-dark(#69b34c,#3f7a2c)' },
    titles: ['Babycavia', 'Hooiknabbelaar', 'Wortelzoeker', 'Komkommerkenner', 'Paprikaprof', 'Popcornkampioen', 'Tunnelverkenner', 'Paardenbloemplukker', 'Wiekmeester', 'Knuffelkampioen', 'Hooibaal-baas', 'Weidewachter', 'Hooiheld', 'Caviacoach', 'Cavialegende'],
    draw: cavia, sound: wheek,
    treat: { name: 'een wortel', svg: WORTEL, crumb: '#f28a1e' }, mouth: [.9, .64],
    say: {
      sleep: 'Zzz… maak me wakker door een taak af te ronden.',
      ok: left => `Goed bezig. Nog ${left} voor je dagdoel. Onderweg komen er vriendjes bij.`,
      again: 'Nieuwe ronde! Rond een taak af en de wei loopt weer vol.',
      happy: left => `Wiek wiek! Nog ${left} voor je dagdoel.`,
      party: n => `Dagdoel gehaald! Popcornfeest voor ${n} cavia's.`,
      goal: "De cavia's vieren feest",
    },
  },
  olifant: {
    key: 'olifant', name: 'Olifant', title: 'Olifant To Do',
    tagline: 'Rond je taken af en kijk hoe de kudde groeit.',
    colors: { band: 'light-dark(#2f8ed6,#174c7a)', band2: 'light-dark(#79c1f0,#1f6399)', ground: 'light-dark(#e0b45a,#8a6a2c)' },
    titles: ['Babyolifant', 'Pinda-eter', 'Flapoor', 'Stapper', 'Kuddevriend', 'Modderbader', 'Slimme olifant', 'Bananenplukker', 'Grote stapper', 'Savannewandelaar', 'Kuddeleider', 'Wijze olifant', 'Reuzenstapper', 'Savannekoning', 'Olifantenlegende'],
    draw: olifant, sound: olifantGeluid,
    treat: { name: 'een mango', svg: MANGO, crumb: '#ffb020' }, mouth: [.9, .86],
    say: {
      sleep: 'Zzz… maak me wakker door een taak af te ronden.',
      ok: left => `Goed bezig. Nog ${left} voor je dagdoel. Onderweg komen er olifanten bij.`,
      again: 'Nieuwe ronde! Rond een taak af en de kudde groeit weer.',
      happy: left => `Wat goed! Nog ${left} voor je dagdoel.`,
      party: n => `Dagdoel gehaald! ${n} olifanten maken een vreugdedansje.`,
      goal: 'De kudde viert feest',
    },
  },
  schildpad: {
    key: 'schildpad', name: 'Schildpad', title: 'Schildpad To Do',
    tagline: 'Rond je taken af. Stap voor stap komen er schildpadden bij.',
    colors: { band: 'light-dark(#139a8f,#0c5e58)', band2: 'light-dark(#6fd3c6,#127a72)', ground: 'light-dark(#e6c88c,#86703f)' },
    titles: ['Babyschildpad', 'Blaadjeseter', 'Rustige stapper', 'Schildpoetser', 'Zonnebader', 'Volhouder', 'Strandwandelaar', 'Golfjesrijder', 'Zeegrasproever', 'Rotsklimmer', 'Wijze schildpad', 'Oceaanzwemmer', 'Eeuwenoude schildpad', 'Zeekapitein', 'Schildpadlegende'],
    draw: schildpad, sound: schildpadGeluid,
    treat: { name: 'een aardbei', svg: AARDBEI, crumb: '#e8364a' }, mouth: [.93, .67],
    say: {
      sleep: 'Zzz… ik zit nog in mijn schild. Rond een taak af om me wakker te maken.',
      ok: left => `Goed bezig. Nog ${left} voor je dagdoel. Onderweg komen er schildpadden bij.`,
      again: 'Nieuwe ronde! Rond een taak af en het strand loopt weer vol.',
      happy: left => `Stap voor stap! Nog ${left} voor je dagdoel.`,
      party: n => `Dagdoel gehaald! ${n} schildpadden vieren feest.`,
      goal: 'De schildpadden vieren feest',
    },
  },
  panda: {
    key: 'panda', name: 'Panda', title: 'Panda To Do',
    tagline: 'Rond je taken af en kijk hoe het bamboebos volloopt.',
    colors: { band: 'light-dark(#3f9a52,#1f5a2c)', band2: 'light-dark(#9fd88a,#2e7a3c)', ground: 'light-dark(#7fbf4f,#3c6e28)' },
    titles: ['Babypanda', 'Bamboeknabbelaar', 'Koprolletje', 'Boomklimmer', 'Luie panda', 'Bamboebaas', 'Knuffelpanda', 'Bergwandelaar', 'Bamboekenner', 'Rollebolkampioen', 'Mistbosverkenner', 'Wijze panda', 'Grote panda', 'Bamboekoning', 'Pandalegende'],
    draw: panda, sound: pandaGeluid,
    treat: { name: 'een stukje bamboe', svg: BAMBOE, crumb: '#6cbf3f' }, mouth: [1.0, .6],
    say: {
      sleep: 'Zzz… ik doe een dutje tussen het bamboe. Rond een taak af om me wakker te maken.',
      ok: left => `Goed bezig. Nog ${left} voor je dagdoel. Onderweg komen er panda's bij.`,
      again: 'Nieuwe ronde! Rond een taak af en het bamboebos loopt weer vol.',
      happy: left => `Rollebollen! Nog ${left} voor je dagdoel.`,
      party: n => `Dagdoel gehaald! ${n} panda's maken een koprol.`,
      goal: "De panda's vieren feest",
    },
  },
  pinguin: {
    key: 'pinguin', name: 'Pinguïn', title: 'Pinguïn To Do',
    tagline: 'Rond je taken af en kijk hoe de ijsschots volloopt.',
    colors: { band: 'light-dark(#4aa3df,#1d4f78)', band2: 'light-dark(#bfe6fa,#2b6c9c)', ground: 'light-dark(#eef7fc,#8fa9bd)' },
    titles: ['Babypinguïn', 'Visjesvanger', 'Waggelaar', 'IJsschotsspringer', 'Buikglijder', 'Duikertje', 'Kolonievriend', 'Sneeuwstapper', 'Golfduiker', 'IJsbergklimmer', 'Pinguïnkapitein', 'Wijze pinguïn', 'Keizer van het ijs', 'Zuidpoolheld', 'Pinguïnlegende'],
    draw: pinguin, sound: pinguinGeluid,
    treat: { name: 'een visje', svg: VIS, crumb: '#5fa8e0' }, mouth: [.74, .41],
    say: {
      sleep: 'Zzz… ik slaap op de ijsschots. Rond een taak af om me wakker te maken.',
      ok: left => `Goed bezig. Nog ${left} voor je dagdoel. Onderweg komen er pinguïns bij.`,
      again: 'Nieuwe ronde! Rond een taak af en de ijsschots loopt weer vol.',
      happy: left => `Waggel waggel! Nog ${left} voor je dagdoel.`,
      party: n => `Dagdoel gehaald! ${n} pinguïns glijden op hun buik.`,
      goal: 'De pinguïns vieren feest',
    },
  },
};
