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
  <ellipse cx="80" cy="23" rx="9" ry="6.5" fill="#e59a9a" transform="rotate(-20 80 23)"/>
  <ellipse cx="80" cy="23.5" rx="5" ry="3.5" fill="#f6c2c2" transform="rotate(-20 80 23.5)"/>
  ${eyes(mood, 95, 38)}
  <ellipse cx="111" cy="46" rx="3.2" ry="2.4" fill="#e86f8e"/>
  ${mouth}
  <circle cx="100" cy="48" r="4" fill="#ff8fab" opacity="${mood === 'sleep' ? 0 : .55}"/>
  <path d="M112 50l9-2M112 52l9 2" stroke="#7a5a4a" stroke-width="1" opacity=".6"/>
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
const GREYS = [['#9ba6b2', '#87929f', '#f2b8c6'], ['#7f8b98', '#6b7684', '#e9a9b9'], ['#b9c3cc', '#a2adb8', '#f6c7d2'], ['#f3a9c4', '#e58fb0', '#ffd6e4'], ['#8e9aa8', '#7a8694', '#f0b3c3'], ['#a99f98', '#958b84', '#f2bccb']];
function olifant(i, mood) {
  const [f, d, e] = GREYS[i % GREYS.length];
  const trunk = mood === 'party' ? 'M106 40q16-4 15-22q-1-6-6-7' : 'M107 42q10 8 8 22q-1 7-7 8';
  const drops = mood === 'party'
    ? '<circle cx="112" cy="5" r="2.4" fill="#5ab4f0"/><circle cx="121" cy="3" r="2" fill="#5ab4f0"/><circle cx="104" cy="3" r="1.8" fill="#5ab4f0"/><circle cx="117" cy="-2" r="1.6" fill="#5ab4f0"/>'
    : '';
  return `<svg viewBox="0 -6 124 88" aria-hidden="true">${zz(mood)}${shadow}
  <path d="M13 40q-8 4-6 14" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/>
  <rect x="20" y="54" width="13" height="23" rx="5" fill="${d}"/><rect x="60" y="54" width="13" height="23" rx="5" fill="${d}"/>
  <ellipse cx="50" cy="44" rx="38" ry="25" fill="${f}"/>
  <rect x="34" y="56" width="13" height="22" rx="5" fill="${f}"/><rect x="72" y="56" width="13" height="22" rx="5" fill="${f}"/>
  <path d="${trunk}" stroke="${f}" stroke-width="10" fill="none" stroke-linecap="round"/>
  <circle cx="94" cy="36" r="20" fill="${f}"/>
  <ellipse cx="80" cy="37" rx="14" ry="19" fill="${d}"/>
  <ellipse cx="80" cy="38" rx="8.5" ry="12.5" fill="${e}"/>
  ${eyes(mood, 100, 31)}
  <path d="M103 48q6 3 10 1" stroke="#fffaf0" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  <circle cx="103" cy="40" r="3.6" fill="#ff8fab" opacity="${mood === 'sleep' ? 0 : .5}"/>
  ${drops}</svg>`;
}
function toeter(ac) {
  const t0 = ac.currentTime;
  const o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter();
  const l = ac.createOscillator(), lg = ac.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(220, t0);
  o.frequency.exponentialRampToValueAtTime(560, t0 + .12);
  o.frequency.exponentialRampToValueAtTime(430, t0 + .45);
  l.frequency.value = 14; lg.gain.value = 14;
  l.connect(lg).connect(o.frequency);
  fl.type = 'lowpass'; fl.frequency.value = 1800;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(.08, t0 + .05);
  g.gain.setValueAtTime(.08, t0 + .35);
  g.gain.exponentialRampToValueAtTime(.001, t0 + .5);
  o.connect(fl).connect(g).connect(ac.destination);
  o.start(t0); l.start(t0); o.stop(t0 + .52); l.stop(t0 + .52);
}

export const ANIMALS = {
  cavia: {
    key: 'cavia', name: 'Cavia', title: 'Cavia To Do',
    tagline: 'Rond je taken af en kijk hoe de wei volloopt.',
    colors: { band: 'light-dark(#ff8a1f,#b8560a)', band2: 'light-dark(#ffb25c,#8f430a)', ground: 'light-dark(#69b34c,#3f7a2c)' },
    titles: ['Babycavia', 'Hooiknabbelaar', 'Wortelzoeker', 'Komkommerkenner', 'Paprikaprof', 'Popcornkampioen', 'Wiekmeester', 'Hooibaal-baas', 'Cavialegende'],
    draw: cavia, sound: wheek,
    say: {
      sleep: 'Zzz… maak me wakker door een taak af te ronden.',
      ok: left => `Goed bezig. Nog ${left} voor je dagdoel. Elke taak brengt een vriendje mee.`,
      happy: left => `Wiek wiek! Nog ${left} voor je dagdoel.`,
      party: n => `Dagdoel gehaald! Popcornfeest voor ${n} cavia's.`,
      goal: "De cavia's vieren feest",
    },
  },
  olifant: {
    key: 'olifant', name: 'Olifant', title: 'Olifant To Do',
    tagline: 'Rond je taken af en kijk hoe de kudde groeit.',
    colors: { band: 'light-dark(#2f8ed6,#174c7a)', band2: 'light-dark(#79c1f0,#1f6399)', ground: 'light-dark(#e0b45a,#8a6a2c)' },
    titles: ['Babyolifant', 'Pinda-eter', 'Slurfzwaaier', 'Stampvoeter', 'Waterspuiter', 'Toeteraar', 'Kuddeleider', 'Savannekoning', 'Olifantenlegende'],
    draw: olifant, sound: toeter,
    say: {
      sleep: 'Zzz… maak me wakker door een taak af te ronden.',
      ok: left => `Goed bezig. Nog ${left} voor je dagdoel. Elke taak brengt een olifant mee.`,
      happy: left => `Toeteroe! Nog ${left} voor je dagdoel.`,
      party: n => `Dagdoel gehaald! ${n} olifanten spuiten van blijdschap.`,
      goal: 'De kudde viert feest',
    },
  },
};
