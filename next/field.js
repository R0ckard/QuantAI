// The homepage's moving parts: the field of dots behind the story, the
// "your turn" sums, and a few small touches. One dot is one hour of a working
// week. As the reader scrolls, the dots are laid out by whichever scene is on
// screen, and each layout is read from the page itself (the stage, the tray,
// the matrix markers, the bar), so the picture always lines up with the words.
//
// The sums use the 6-minute check's own model, so this page can never quote a
// different number of weeks or a different recoverable share from the check.
import { CONSTANTS, roundTo } from '/check/model.js';

const { WEEKS, RECOVERABLE_LOW: LO, RECOVERABLE_HIGH: HI } = CONSTANTS;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const money = n => '$' + Math.round(n).toLocaleString('en-AU');

/* ---------- the dots ---------- */
const COLS = 14, ROWS = 40, N = COLS * ROWS, REP = 30;
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Which 30 hours are the repeat work: scattered through the week, a few per person.
const isRep = new Uint8Array(N);
const repOrder = [];
while (repOrder.length < REP) {
  const i = Math.floor(rnd() * N);
  if (!isRep[i]) { isRep[i] = 1; repOrder.push(i); }
}
const repIndex = new Int16Array(N).fill(-1);
repOrder.forEach((i, k) => { repIndex[i] = k; });
// "Your turn" fills its grid with the repeat dots first, then the rest.
const fillOrder = [...repOrder];
for (let i = 0; i < N; i++) if (!isRep[i]) fillOrder.push(i);
const fillIndex = new Int16Array(N);
fillOrder.forEach((i, k) => { fillIndex[i] = k; });

const bx = new Float32Array(N), by = new Float32Array(N), ph = new Float32Array(N), sp = new Float32Array(N);
for (let i = 0; i < N; i++) { bx[i] = rnd(); by[i] = rnd(); ph[i] = rnd() * Math.PI * 2; sp[i] = 0.6 + rnd() * 0.8; }

const C = {
  pale: [199, 208, 220], v3: [79, 209, 190], v4: [46, 156, 142], brass: [217, 176, 106], dim: [74, 91, 112],
};

function buf() {
  return { x: new Float32Array(N), y: new Float32Array(N), r: new Float32Array(N), a: new Float32Array(N),
    cr: new Float32Array(N), cg: new Float32Array(N), cb: new Float32Array(N) };
}
const cur = buf(), A = buf(), B = buf();
function put(o, i, x, y, r, a, c) { o.x[i] = x; o.y[i] = y; o.r[i] = r; o.a[i] = a; o.cr[i] = c[0]; o.cg[i] = c[1]; o.cb[i] = c[2]; }

const rectOf = el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
let W = innerWidth, H = innerHeight, now = 0;

/* ---------- layouts, one per scene ---------- */
function ambient(o, alpha, repAlpha, i) {
  const x = bx[i] * W + Math.sin(now * 0.00021 * sp[i] + ph[i]) * 34;
  const y = by[i] * H + Math.cos(now * 0.00017 * sp[i] + ph[i]) * 34;
  if (isRep[i]) put(o, i, x, y, 2.3, repAlpha, C.v3);
  else put(o, i, x, y, 1.5, alpha * (0.55 + 0.45 * Math.sin(now * 0.0011 * sp[i] + ph[i]) ** 2), C.pale);
}

function weekGrid(o, R, i, alpha) {
  const col = i % COLS, row = Math.floor(i / COLS);
  const cx = (R.w * 0.62) / COLS, cy = R.h / ROWS;
  put(o, i, R.x + (col + 0.5) * cx, R.y + (row + 0.5) * cy, Math.min(cx, cy) * 0.3, alpha, C.pale);
}

const L = {
  hero(o) { for (let i = 0; i < N; i++) ambient(o, 0.42, 0.95, i); },
  drift(o) { for (let i = 0; i < N; i++) ambient(o, 0.16, 0.35, i); },
  week(o, s) {
    const R = rectOf(s.stage);
    for (let i = 0; i < N; i++) weekGrid(o, R, i, 0.62);
  },
  repeat(o, s) {
    const R = rectOf(s.stage), T = rectOf(s.tray);
    const tc = 6, tr = 5, cw = T.w / tc, ch = T.h / tr;
    for (let i = 0; i < N; i++) {
      const k = repIndex[i];
      if (k < 0) { weekGrid(o, R, i, 0.3); continue; }
      const breathe = calm ? 0 : Math.sin(now * 0.002 + k) * 0.4;
      put(o, i, T.x + ((k % tc) + 0.5) * cw, T.y + (Math.floor(k / tc) + 0.5) * ch, Math.min(cw, ch) * 0.22 + breathe, 1, C.v3);
    }
  },
  sorted(o, s) {
    // Each finding's hours gather in its quadrant and orbit there.
    const R = rectOf(s.stage), pools = s.pools.map(rectOf);
    const QUAD = [0, 0, 1, 1, 2, 2, 3];
    for (let i = 0; i < N; i++) {
      const k = repIndex[i];
      if (k < 0) { weekGrid(o, R, i, 0.05); continue; }
      const q = QUAD[k % 7], P = pools[q];
      const rad = (0.2 + 0.8 * bx[i]) * Math.min(P.w * 0.45, P.h * 0.46);
      const ang = ph[i] + (calm ? 0 : now * 0.00045 * sp[i] * (k % 2 ? 1 : -1));
      put(o, i, P.x + P.w / 2 + Math.cos(ang) * rad, P.y + P.h / 2 + Math.sin(ang) * rad * 0.8, 2.8, 1, q === 3 ? C.brass : C.v3);
    }
  },
  priced(o, s) {
    const R = rectOf(s.stage), Bb = rectOf(s.bar);
    const step = Bb.w / REP, r = Math.min(step * 0.34, 7);
    for (let i = 0; i < N; i++) {
      const k = repIndex[i];
      if (k < 0) { weekGrid(o, R, i, 0); continue; }
      const c = k < REP * LO ? C.v3 : k < REP * HI ? C.v4 : C.dim;
      put(o, i, Bb.x + (k + 0.5) * step, Bb.y + Bb.h / 2, r, 1, c);
    }
  },
  yours(o, s) {
    const G = rectOf(s.grid), n = yours.hours;
    const cols = 20, rows = 5, cw = G.w / cols, ch = G.h / rows, r = Math.min(cw, ch) * 0.27;
    const lo = Math.round(n * LO), hi = Math.round(n * HI);
    for (let i = 0; i < N; i++) {
      const k = fillIndex[i];
      if (k >= 100) { ambient(o, 0, 0, i); o.a[i] = 0; continue; }
      if (k >= n) { put(o, i, G.x + ((k % cols) + 0.5) * cw, G.y + (Math.floor(k / cols) + 0.5) * ch, r * 0.45, 0.5, C.dim); continue; }
      put(o, i, G.x + ((k % cols) + 0.5) * cw, G.y + (Math.floor(k / cols) + 0.5) * ch, r, 1, k < lo ? C.v3 : k < hi ? C.v4 : C.dim);
    }
  },
  final(o, s) {
    const R = rectOf(s.orb), cx = R.x + R.w / 2, cy = R.y + R.h / 2, rad = R.w / 2;
    for (let i = 0; i < N; i++) {
      const ang = (i / N) * Math.PI * 2 + (calm ? 0 : now * 0.00006);
      const band = 0.8 + 0.2 * bx[i] + (calm ? 0 : Math.sin(now * 0.0007 + ph[i]) * 0.012);
      put(o, i, cx + Math.cos(ang) * rad * band, cy + Math.sin(ang) * rad * band, isRep[i] ? 2.2 : 1.3, isRep[i] ? 0.9 : 0.3 + 0.2 * by[i], isRep[i] ? C.v3 : C.pale);
    }
  },
};

/* ---------- scenes ---------- */
const scenes = $$('[data-scene]').map(el => ({
  el, name: el.dataset.scene,
  stage: $('[data-stage]', el), tray: $('[data-tray]', el), bar: $('[data-bar]', el),
  grid: $('[data-ygrid]', el), orb: $('[data-orb]', el), pools: $$('[data-pool]', el),
})).filter(s => L[s.name]);

function where() {
  const line = H * 0.55;
  let i = 0;
  for (let j = 0; j < scenes.length; j++) if (scenes[j].el.getBoundingClientRect().top <= line) i = j;
  if (i === 0) return { i, t: 1 };
  const top = scenes[i].el.getBoundingClientRect().top;
  return { i, t: ease((line - top) / line) };
}

/* ---------- drawing ---------- */
const cv = $('#field'), ctx = cv && cv.getContext('2d');
let dpr = 1;
function size() {
  W = innerWidth; H = innerHeight;
  dpr = Math.min(2, devicePixelRatio || 1);
  const r = cv.getBoundingClientRect();
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

const mouse = { x: -1e4, y: -1e4 };
if (finePointer) {
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });
}

let started = false, last = 0, lastScene = -1;
function frame(ts) {
  const dt = Math.min(64, last ? ts - last : 16.7); last = ts; now = ts;
  const { i, t } = where();
  const s = scenes[i], p = scenes[Math.max(0, i - 1)];
  L[p.name](A, p); L[s.name](B, s);
  scenes.forEach((sc, j) => sc.el.classList.toggle('on', j === i && t > 0.6));
  if (i !== lastScene && t > 0.9) { lastScene = i; onScene(s.name); }

  const k = !started || calm ? 1 : 1 - Math.pow(1 - 0.085, dt / 16.7);
  const push = finePointer && !calm && (s.name === 'hero' || s.name === 'final' || s.name === 'drift');
  ctx.clearRect(0, 0, W, H);
  for (let j = 0; j < N; j++) {
    const tx = mix(A.x[j], B.x[j], t), ty = mix(A.y[j], B.y[j], t);
    cur.x[j] += (tx - cur.x[j]) * k; cur.y[j] += (ty - cur.y[j]) * k;
    cur.r[j] += (mix(A.r[j], B.r[j], t) - cur.r[j]) * k;
    cur.a[j] += (mix(A.a[j], B.a[j], t) - cur.a[j]) * k;
    cur.cr[j] += (mix(A.cr[j], B.cr[j], t) - cur.cr[j]) * k;
    cur.cg[j] += (mix(A.cg[j], B.cg[j], t) - cur.cg[j]) * k;
    cur.cb[j] += (mix(A.cb[j], B.cb[j], t) - cur.cb[j]) * k;
    if (push) {
      const dx = cur.x[j] - mouse.x, dy = cur.y[j] - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < 14400 && d2 > 1) { const d = Math.sqrt(d2), f = (120 - d) / 120 * 6; cur.x[j] += dx / d * f; cur.y[j] += dy / d * f; }
    }
    const a = cur.a[j], r = cur.r[j], x = cur.x[j], y = cur.y[j];
    if (a < 0.01 || r < 0.2 || x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
    const col = `${cur.cr[j] | 0},${cur.cg[j] | 0},${cur.cb[j] | 0}`;
    if (Math.abs(cur.cr[j] - cur.cb[j]) > 60 && r > 1.8) {
      ctx.fillStyle = `rgba(${col},${(a * 0.12).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, 6.2832); ctx.fill();
    }
    ctx.fillStyle = `rgba(${col},${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
  }
  started = true;
  requestAnimationFrame(frame);
}

if (ctx) {
  size();
  addEventListener('resize', size);
  requestAnimationFrame(frame);
}

/* ---------- scene moments ---------- */
const counted = new Set();
function onScene(name) {
  if (name === 'priced') $$('#priced [data-count]').forEach(countUp);
}
function countUp(el) {
  if (counted.has(el)) return;
  counted.add(el);
  const to = +el.dataset.count;
  if (calm) { el.textContent = money(to); return; }
  const t0 = performance.now(), dur = 1300;
  const tick = t => { const p = clamp((t - t0) / dur); el.textContent = money(roundTo(to * (1 - (1 - p) ** 3), 100)); if (p < 1) requestAnimationFrame(tick); else el.textContent = money(to); };
  requestAnimationFrame(tick);
}

/* ---------- your turn ---------- */
const yours = { hours: 20, rate: 50 };
const hrs = $('#hrs'), rate = $('#rate');
function sums() {
  yours.hours = +hrs.value; yours.rate = +rate.value;
  const total = yours.hours * yours.rate * WEEKS;
  $('#hrs-o').textContent = yours.hours;
  $('#rate-o').textContent = money(yours.rate);
  $('#y-cost').textContent = money(roundTo(total, 1000));
  $('#y-range').textContent = `${money(roundTo(total * LO, 1000))} to ${money(roundTo(total * HI, 1000))}`;
  $('#y-hrs').textContent = `${roundTo(yours.hours * WEEKS * LO, 10).toLocaleString('en-AU')} to ${roundTo(yours.hours * WEEKS * HI, 10).toLocaleString('en-AU')}`;
  [hrs, rate].forEach(r => r.style.setProperty('--p', `${((r.value - r.min) / (r.max - r.min)) * 100}%`));
}
if (hrs && rate) { hrs.addEventListener('input', sums); rate.addEventListener('input', sums); sums(); }

/* ---------- small touches ---------- */
// Labels decode into place the first time they come into view.
const GLYPHS = '01#%/<>+=·';
function scramble(el) {
  const nodes = [];
  const walk = n => n.childNodes.forEach(c => c.nodeType === 3 ? nodes.push([c, c.textContent]) : walk(c));
  walk(el);
  const t0 = performance.now(), dur = 650;
  const tick = t => {
    const p = clamp((t - t0) / dur);
    nodes.forEach(([n, s]) => {
      const keep = Math.floor(s.length * p);
      n.textContent = s.slice(0, keep) + [...s.slice(keep)].map(ch => ch === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0]).join('');
    });
    if (p < 1) requestAnimationFrame(tick); else nodes.forEach(([n, s]) => { n.textContent = s; });
  };
  requestAnimationFrame(tick);
}
if (!calm && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); scramble(e.target); } }), { threshold: 1 });
  $$('[data-scramble]').forEach(el => io.observe(el));
}

// The 5 to 50 bar grows when it comes into view.
const scale = $('[data-scale] .on');
if (scale && !calm && 'IntersectionObserver' in window) {
  scale.style.setProperty('--grow', 0);
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { scale.style.setProperty('--grow', 1); io.disconnect(); } }, { threshold: 0.6 });
  io.observe(scale);
}

// Cards lean towards the pointer.
if (finePointer && !calm) $$('[data-tilt]').forEach(c => {
  c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
    c.style.setProperty('--ry', `${px * 7}deg`); c.style.setProperty('--rx', `${-py * 7}deg`);
  });
  c.addEventListener('pointerleave', () => { c.style.setProperty('--ry', '0deg'); c.style.setProperty('--rx', '0deg'); });
});

// The menu bar firms up once the hero has scrolled away, and on phones the
// call button follows the reader until the final call to action.
const nav = $('.nav'), hero = $('.hero'), bar = $('#callbar'), end = $('#contact');
if ('IntersectionObserver' in window && hero) {
  let past = false, atEnd = false;
  const set = () => { bar && bar.classList.toggle('on', past && !atEnd); nav && nav.classList.toggle('solid', past); };
  new IntersectionObserver(e => { past = !e[0].isIntersecting && e[0].boundingClientRect.top < 0; set(); }).observe(hero);
  if (end) new IntersectionObserver(e => { atEnd = e[0].isIntersecting || e[0].boundingClientRect.top < 0; set(); }).observe(end);
}
