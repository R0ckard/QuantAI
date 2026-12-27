// The homepage's moving parts. The 3D hero lives in scene.js.
//
// The hero is a small demonstration of what the audit does: jobs from a
// working week arrive one at a time, are read, and are sorted into what AI
// can take on, what it drafts for a person to check, and what stays with a
// person. Visitors can type one of their own. The sorting is a handful of
// keyword rules, labelled on the page as a simple demonstration, because the
// real sorting is done in the audit's interviews.
//
// The sum in the example section uses the 6-minute check's own model, so this
// page can never quote a different number of weeks or a different
// recoverable share from the check.
import { CONSTANTS, roundTo } from '/check/model.js';

{
const { WEEKS, RECOVERABLE_LOW: LO, RECOVERABLE_HIGH: HI } = CONSTANTS;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const money = n => '$' + Math.round(n).toLocaleString('en-AU');
const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));

/* ---------- the console ---------- */
const JOBS = [
  { from: 'Email from a client', text: 'Hi, could you send our certificate of currency for the Henley Street site?', lane: 1, hl: ['certificate of currency'],
    why: 'Same request, same documents, every time. AI drafts the reply with the certificate attached, and a person checks it and sends it.' },
  { from: 'Renewals list', text: 'Renewal information is still outstanding from 14 clients due next month', lane: 0, hl: ['still outstanding'],
    why: 'Chasing on a schedule is legwork. AI sends the reminders and tracks the replies, and flags anyone who goes quiet.' },
  { from: 'Admin task', text: 'Enter the new client details into the insurer portal as well as our own system', lane: 0, hl: ['insurer portal', 'our own system'],
    why: 'The same details typed in twice. AI carries them across, and a person only looks at the ones that don\'t match.' },
  { from: 'Email from a client', text: 'Are we covered for storm damage to the warehouse roof?', lane: 2, hs: ['covered'],
    why: 'That\'s a question about cover, which is advice, so it stays with a licensed person. AI can pull the policy wording together first.' },
  { from: 'Finance task', text: 'Funder report due Friday, and the figures are spread across three spreadsheets', lane: 1, hl: ['Funder report', 'three spreadsheets'],
    why: 'AI gathers the figures and drafts the report, and a person checks every number before it goes to the funder.' },
  { from: 'Practice inbox', text: 'Third reminder to the Nguyens for their bank statements', lane: 0, hl: ['Third reminder'],
    why: 'Document chasing follows a pattern. AI sends the reminders and files what comes back, and the accountant does the accounting.' },
  { from: 'Recruitment task', text: 'Decide the shortlist for the Collins Street role', lane: 2, hs: ['Decide the shortlist'],
    why: 'A decision about a candidate stays with the recruiter. AI never screens, ranks or shortlists anyone.' },
  { from: 'Recruitment task', text: 'Write up this morning\'s three interviews for the client', lane: 1, hl: ['Write up'],
    why: 'Write-ups follow the same shape, so AI drafts them from the notes, and the recruiter checks each one before the client sees it.' },
];

// Rules for a job the visitor types in. First match wins.
const RULES = [
  { lane: 2, re: /\b(advice|advis\w*|cover(ed|age)?|claims?|eligib\w*|diagnos\w*|shortlist\w*|hir(e|ing)|fir(e|ing)|tax position|sign(ing)? ?off|approv\w*|legal|lodg\w*|decid\w*|decision\w*|recommend\w*|disciplin\w*|counsel\w*|complain\w*|pric(e|ing) a)\b/i,
    why: 'That\'s a judgement call, so it stays with a person. AI can pull the file together first, so the decision takes less time.' },
  { lane: 0, re: /\b(chas\w*|remind\w*|follow(ing)?[- ]?ups?|re-?key\w*|enter\w*|entry|typ(e|ing)|copy\w*|past(e|ing)|portals?|spreadsheets?|data|schedul\w*|book\w*|diar(y|ies)|calendar\w*|sort\w*|triag\w*|fil(e|ing)|tag\w*|reconcil\w*|timesheets?|onboard\w*|status|track\w*|inbox\w*|admin|forms?|updat\w*|renew\w*)\b/i,
    why: 'Repeat work with a clear pattern. AI can do the legwork and flag anything odd to a person.' },
  { lane: 1, re: /\b(emails?|repl(y|ies|ying)|respon\w*|letters?|reports?|proposals?|quot(e|es|ing)|grants?|applications?|newsletters?|minutes|notes|write[- ]?ups?|writ(e|ing)|summar\w*|certificates?|ads?|invoic\w*|board papers?|draft\w*|posts?|content|brief\w*)\b/i,
    why: 'It follows the same shape most of the time, so AI drafts it and a person checks it before it goes anywhere.' },
];

const job = $('#job'), from = $('#from'), txt = $('#txt'), why = $('#why'), jobn = $('#jobn');
const lanes = $$('[data-lane]');
const queue = [];
let demo = 0, seen = 0, visible = true, running = false;

function classify(text) {
  for (const r of RULES) {
    const m = text.match(r.re);
    if (m) return { lane: r.lane, why: r.why, [r.lane === 2 ? 'hs' : 'hl']: [m[0]] };
  }
  return { lane: 1, why: 'Hard to tell from one line, which is exactly what the interviews are for. For now, AI drafts and a person checks.' };
}

function wordsOf(text) { return text.split(/(\s+)/).filter(Boolean); }

async function stream(text) {
  txt.textContent = '';
  const caret = document.createElement('span'); caret.className = 'caret';
  const spans = [];
  for (const w of wordsOf(text)) {
    const s = document.createElement('span'); s.textContent = w; spans.push(s);
  }
  if (calm) { spans.forEach(s => txt.append(s)); return spans; }
  txt.append(caret);
  for (const s of spans) { caret.before(s); if (/\S/.test(s.textContent)) await wait(55); }
  await wait(250);
  caret.remove();
  return spans;
}

function mark(spans, phrases, cls) {
  const words = spans.map(s => s.textContent.toLowerCase().replace(/[^\w'-]/g, ''));
  for (const p of phrases || []) {
    const pw = p.toLowerCase().split(/\s+/).map(w => w.replace(/[^\w'-]/g, ''));
    const solid = words.map((w, i) => [w, i]).filter(([w]) => w);
    for (let a = 0; a + pw.length <= solid.length; a++) {
      if (pw.every((w, k) => solid[a + k][0] === w)) {
        const first = solid[a][1], last = solid[a + pw.length - 1][1];
        for (let i = first; i <= last; i++) spans[i].classList.add(cls);
        break;
      }
    }
  }
}

async function typeWhy(item) {
  why.textContent = '';
  const tag = document.createElement('b');
  tag.textContent = ['AI does the legwork. ', 'AI drafts, a person checks. ', 'Stays with a person. '][item.lane];
  if (item.lane === 2) tag.className = 's';
  why.append(tag);
  const rest = document.createTextNode('');
  why.append(rest);
  // A visitor's own job is read out once it's sorted, since the typing effect isn't.
  const tell = () => { const said = $('#said'); if (item.yours && said) said.textContent = `${item.text}: ${tag.textContent}${item.why}`; };
  if (calm) { rest.textContent = item.why; tell(); return; }
  for (let i = 0; i <= item.why.length; i += 3) { rest.textContent = item.why.slice(0, i); await wait(14); }
  rest.textContent = item.why;
  tell();
}

async function file(item) {
  const lane = lanes[item.lane], ul = $('ul', lane), out = $('output', lane);
  const chip = document.createElement('li');
  chip.className = 'chip' + (item.yours ? ' yours' : '');
  chip.textContent = item.text;
  const move = () => {
    ul.prepend(chip);
    while (ul.children.length > 3) ul.lastElementChild.remove();
    out.textContent = +out.textContent + 1;
  };
  const r = job.getBoundingClientRect();
  const onScreen = r.bottom > 0 && r.top < innerHeight;
  if (!calm && onScreen && document.startViewTransition) {
    // The browser morphs the card into its place in the lane.
    job.style.viewTransitionName = 'moving';
    const vt = document.startViewTransition(() => {
      job.style.viewTransitionName = '';
      chip.style.viewTransitionName = 'moving';
      move();
      txt.textContent = ''; why.textContent = ''; from.innerHTML = '&nbsp;';
    });
    await vt.finished.catch(() => {});
    chip.style.viewTransitionName = '';
    return;
  }
  chip.style.opacity = '0';
  move();
  if (!calm && onScreen) {
    const b = chip.getBoundingClientRect();
    const fly = document.createElement('p');
    fly.className = 'chip flyer' + (item.yours ? ' yours' : '');
    fly.textContent = item.text;
    document.body.append(fly);
    await fly.animate([
      { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px' },
      { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px' },
    ], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }).finished.catch(() => {});
    fly.remove();
  }
  chip.style.opacity = '';
}

async function one(item) {
  seen += 1;
  jobn.textContent = item.yours ? 'Yours' : `Job ${seen}`;
  from.textContent = item.from;
  why.textContent = '';
  job.classList.remove('scan'); void job.offsetWidth; job.classList.add('scan');
  const spans = await stream(item.text);
  mark(spans, item.hl, 'hl');
  mark(spans, item.hs, 'hs');
  await wait(350);
  await typeWhy(item);
  await wait(item.yours ? 2600 : 1500);
  await file(item);
  await wait(500);
}

async function loop() {
  if (running) return;
  running = true;
  while (visible || queue.length) {
    const item = queue.shift() || JOBS[demo++ % JOBS.length];
    await one(item);
    if (calm && !queue.length) break;
  }
  running = false;
}

if (job) {
  $('#ask').addEventListener('submit', e => {
    e.preventDefault();
    const input = $('#mine'), text = input.value.trim().slice(0, 120);
    if (!text) { input.focus(); return; }
    input.value = '';
    queue.length = 0;
    queue.push({ from: 'Your job', text, yours: true, ...classify(text) });
    loop();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => { visible = es[0].isIntersecting && !document.hidden; if (visible) loop(); }).observe(job);
    document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) loop(); });
  } else loop();
  if (calm) { for (let i = 0; i < 6; i++) queue.push(JOBS[demo++]); loop(); }
}

/* ---------- the sum ---------- */
const hrs = $('#hrs'), rate = $('#rate');
function sums() {
  const h = +hrs.value, c = +rate.value, total = h * c * WEEKS;
  $('#hrs-o').textContent = h;
  $('#rate-o').textContent = money(c);
  hrs.setAttribute('aria-valuetext', `${h} hours a week`);
  rate.setAttribute('aria-valuetext', `${money(c)} an hour`);
  $('#weeks').textContent = WEEKS;
  $('#share').textContent = `${Math.round(LO * 100)}% to ${Math.round(HI * 100)}%`;
  $('#y-cost').textContent = money(roundTo(total, 1000));
  $('#y-range').textContent = `${money(roundTo(total * LO, 1000))} to ${money(roundTo(total * HI, 1000))} a year`;
  $('#y-hrs').textContent = `${roundTo(h * WEEKS * LO, 10).toLocaleString('en-AU')} to ${roundTo(h * WEEKS * HI, 10).toLocaleString('en-AU')}`;
  $('#whose').textContent = h === 30 && c === 50
    ? 'The example broker\'s figures. Real results vary, because every business is different.'
    : 'Your rough numbers, with the same weeks and recoverable share as the 6-minute check. The audit replaces them with what your team tells us.';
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
  const kicks = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { kicks.unobserve(e.target); scramble(e.target); } }), { threshold: 1 });
  $$('[data-scramble]').forEach(el => kicks.observe(el));
}

// The 5 to 50 bar grows when it comes into view.
const scale = $('[data-scale] .on');
if (scale && !calm && 'IntersectionObserver' in window) {
  scale.style.setProperty('--grow', 0);
  const grow = new IntersectionObserver(es => { if (es[0].isIntersecting) { scale.style.setProperty('--grow', 1); grow.disconnect(); } }, { threshold: 0.6 });
  grow.observe(scale);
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

/* ---------- version 2 ---------- */
// The live 3D hero: loaded on its own so the rest of the page never waits for it.
const gl = $('#gl');
if (gl) import('./scene.js').then(m => m.start(gl, { calm })).catch(() => document.documentElement.classList.add('nogl'));

// The headline thickens under the pointer, letter by letter, on the font's weight axis.
const flex = $('[data-flex]');
if (flex) {
  const wrap = n => {
    [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(w); return; }
          const wd = document.createElement('span'); wd.className = 'wd';
          [...w].forEach(ch => { const s = document.createElement('span'); s.className = 'c'; s.textContent = ch; wd.append(s); });
          frag.append(wd);
        });
        c.replaceWith(frag);
      } else wrap(c);
    });
  };
  const plain = flex.textContent.replace(/\s+/g, ' ').trim();
  wrap(flex);
  // Screen readers get the headline once, as plain text, instead of letter by letter.
  $$('.wd', flex).forEach(w => w.setAttribute('aria-hidden', 'true'));
  const said = document.createElement('span'); said.className = 'sr'; said.textContent = plain;
  flex.append(said);
  const cs = $$('.c', flex);
  if (finePointer && !calm) {
    let raf = 0, mx = -1e4, my = -1e4;
    const paint = () => {
      raf = 0;
      for (const c of cs) {
        const r = c.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - mx, r.top + r.height / 2 - my);
        c.style.setProperty('--w', Math.round(500 + 380 * Math.max(0, 1 - d / 240)));
      }
    };
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
  }
}

// The manifesto lights up word by word as it scrolls past.
$$('[data-words]').forEach(p => {
  const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) {
      const frag = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(w => { if (/^\s+$/.test(w) || !w) frag.append(w); else { const s = document.createElement('span'); s.className = 'wv'; s.textContent = w; frag.append(s); } });
      c.replaceWith(frag);
    } else walk(c);
  });
  walk(p);
});

// Bento tiles: a spotlight follows the pointer, and the example figure counts up.
const bento = $('[data-bento]');
if (bento) {
  bento.addEventListener('pointermove', e => $$('.tile', bento).forEach(t => {
    const r = t.getBoundingClientRect();
    t.style.setProperty('--mx', `${e.clientX - r.left}px`); t.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));
  if ('IntersectionObserver' in window) {
    const cio = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target);
      const el = e.target, to = +el.dataset.count;
      if (calm) return;
      const t0 = performance.now();
      const tick = t => { const p = clamp((t - t0) / 1400); el.textContent = money(roundTo(to * (1 - (1 - p) ** 3), 100)); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }), { threshold: 1 });
    $$('[data-count]', bento).forEach(el => cio.observe(el));
  }
}

// Main buttons lean towards the pointer when it comes close.
if (finePointer && !calm) $$('[data-magnet], .final .btn.go').forEach(b => {
  b.addEventListener('pointermove', e => {
    const r = b.getBoundingClientRect();
    b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
  });
  b.addEventListener('pointerleave', () => { b.style.transform = ''; });
});

}
