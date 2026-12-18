// Groot feest bij een mijlpaal: vuurwerk in de lucht, de dieren dansen eronder.
// Het vuurwerk blijft boven de dieren, zodat het niet tegen ze aan komt.

const CHEERS = ['Wat een topper!', 'Ongelofelijk goed bezig!', 'Hoera, hoera, hoera!', 'Je bent niet te stoppen!', 'Wat een prestatie!', 'Feest!'];

export function megaFeest({ title, text, animal, sound, onClose }) {
  const ov = document.createElement('div');
  ov.className = 'mega';
  ov.dataset.a = animal.key;
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-label', title);
  const herd = Array.from({ length: 6 }, (_, i) => `<div class="joy" style="--d:${(i * .13).toFixed(2)}s;--r:${i % 2 ? -1 : 1}">${animal.draw(i, 'party')}</div>`).join('');
  ov.innerHTML = `<canvas class="sky"></canvas>
    <div class="card"><div class="medal" aria-hidden="true">★</div><h2>${title}</h2><p>${text || CHEERS[Math.floor(Math.random() * CHEERS.length)]}</p><button type="button" class="btn">Hoera!</button></div>
    <div class="stage2"><div class="herd">${herd}</div><div class="floor"></div></div>`;
  document.body.append(ov);

  // Vuurwerk
  const cv = ov.querySelector('.sky'), ctx = cv.getContext('2d');
  const dpr = Math.min(2, devicePixelRatio || 1);
  let W = 0, H = 0;
  const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); addEventListener('resize', size);
  const COLORS = ['#ffd23f', '#ff5c8a', '#6fe3ff', '#8dff6f', '#ff9f43', '#c77dff', '#ffffff'];
  const rockets = [], sparks = [];
  let t0 = performance.now(), lastLaunch = 0, alive = true;
  function launch() {
    rockets.push({ x: W * (.1 + Math.random() * .8), y: H, vx: (Math.random() - .5) * 1.2, vy: -(H * .012 + Math.random() * H * .006), c: COLORS[Math.floor(Math.random() * COLORS.length)], top: H * (.12 + Math.random() * .45) });
  }
  function boom(r) {
    const n = 55 + Math.floor(Math.random() * 30), sp = 2 + Math.random() * 2.5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, v = sp * (.6 + Math.random() * .5);
      sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: Math.random() < .25 ? '#fff' : r.c });
    }
    if (sound) pop(sound);
  }
  function frame(now) {
    if (!alive) return;
    const el = now - t0;
    if (el < 6500 && now - lastLaunch > 260 + Math.random() * 260) { launch(); if (Math.random() < .4) launch(); lastLaunch = now; }
    ctx.clearRect(0, 0, W, H);
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i]; r.x += r.vx; r.y += r.vy; r.vy += .05;
      ctx.fillStyle = r.c; ctx.beginPath(); ctx.arc(r.x, r.y, 2.4, 0, 7); ctx.fill();
      if (r.y <= r.top || r.vy >= 0) { boom(r); rockets.splice(i, 1); }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.x += s.vx; s.y += s.vy; s.vy += .035; s.vx *= .985; s.vy *= .985; s.life -= .012;
      if (s.life <= 0 || s.y > H) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, s.life * 1.4); ctx.fillStyle = s.c;
      ctx.beginPath(); ctx.arc(s.x, s.y, 2.2, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Hartjes en sterretjes die uit de dieren opstijgen
  const stage = ov.querySelector('.stage2');
  const bubbles = setInterval(() => {
    const h = document.createElement('span'); h.className = 'joyfx';
    h.textContent = animal.key === 'olifant' && Math.random() < .5 ? '♪' : animal.key === 'pinguin' && Math.random() < .4 ? '❄' : Math.random() < .6 ? '♥' : '★';
    h.style.left = (5 + Math.random() * 90) + '%';
    h.style.color = Math.random() < .6 ? '#ff5c8a' : '#ffd23f';
    h.style.fontSize = (18 + Math.random() * 18) + 'px';
    stage.append(h); setTimeout(() => h.remove(), 2200);
  }, 140);

  if (sound) { fanfare(sound); if (animal.key === 'olifant') setTimeout(() => toeter(sound), 1300); }

  let closed = false;
  function close() {
    if (closed) return; closed = true;
    clearInterval(bubbles); clearTimeout(auto);
    ov.classList.add('out');
    setTimeout(() => { alive = false; removeEventListener('resize', size); ov.remove(); onClose?.(); }, 450);
  }
  const auto = setTimeout(close, 8500);
  ov.querySelector('.btn').addEventListener('click', close);
  ov.addEventListener('click', e => { if (e.target === ov || e.target === cv) close(); });
  ov.querySelector('.btn').focus({ preventScroll: true });
}

function tone(ac, f, start, len, type = 'triangle', vol = .12) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, start);
  g.gain.setValueAtTime(0, start); g.gain.linearRampToValueAtTime(vol, start + .02); g.gain.exponentialRampToValueAtTime(.001, start + len);
  o.connect(g).connect(ac.destination); o.start(start); o.stop(start + len + .05);
}
function fanfare(ac) {
  const t = ac.currentTime + .05;
  [[523, 0], [659, .14], [784, .28], [1047, .42], [784, .62], [1047, .76]].forEach(([f, d]) => tone(ac, f, t + d, .35));
  tone(ac, 523, t + .42, .9, 'sine', .08); tone(ac, 659, t + .42, .9, 'sine', .06);
}
function pop(ac) {
  const t = ac.currentTime, n = ac.sampleRate * .25, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 900 + Math.random() * 900;
  g.gain.value = .05; s.buffer = buf; s.connect(f).connect(g).connect(ac.destination); s.start(t);
}
// Olifant: een heldere, korte trompetstoot (hoog, zodat het niet laag en brommerig klinkt).
function toeter(ac) {
  const t = ac.currentTime + .02;
  [[0, 620, 880], [.32, 700, 990]].forEach(([d, f0, f1]) => {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), bp = ac.createBiquadFilter();
    o.type = 'sawtooth'; o2.type = 'square';
    o.frequency.setValueAtTime(f0, t + d); o.frequency.exponentialRampToValueAtTime(f1, t + d + .12);
    o2.frequency.setValueAtTime(f0 * 2, t + d); o2.frequency.exponentialRampToValueAtTime(f1 * 2, t + d + .12);
    bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 1.2;
    g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.06, t + d + .03); g.gain.setValueAtTime(.06, t + d + .2); g.gain.exponentialRampToValueAtTime(.001, t + d + .3);
    o.connect(bp); o2.connect(bp); bp.connect(g).connect(ac.destination);
    o.start(t + d); o2.start(t + d); o.stop(t + d + .32); o2.stop(t + d + .32);
  });
}
