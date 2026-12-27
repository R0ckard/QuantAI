// The sector pages' moving parts, in the homepage's style: the nav turns solid
// once the hero has gone, the headline thickens under the pointer, and the job
// tiles carry a spotlight. Everything here is decoration, so the page reads the
// same without it.
(function () {
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(pointer: fine)').matches;
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  var nav = document.querySelector('.nav'), hero = document.querySelector('.hero');
  if (nav && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { nav.classList.toggle('solid', !e[0].isIntersecting); }, { rootMargin: '-60px 0px 0px 0px' }).observe(hero);
  }

  var h1 = document.querySelector('[data-flex]');
  if (h1 && fine && !calm) {
    h1.setAttribute('aria-label', h1.textContent.trim());
    var words = h1.textContent.trim().split(/\s+/);
    h1.textContent = '';
    words.forEach(function (w, i) {
      var wd = document.createElement('span'); wd.className = 'wd'; wd.setAttribute('aria-hidden', 'true');
      w.split('').forEach(function (ch) { var c = document.createElement('span'); c.className = 'c'; c.textContent = ch; wd.appendChild(c); });
      h1.appendChild(wd);
      if (i < words.length - 1) h1.appendChild(document.createTextNode(' '));
    });
    var cs = $$('.c', h1), raf = 0, mx = -1e4, my = -1e4;
    var paint = function () {
      raf = 0;
      cs.forEach(function (c) {
        var r = c.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - mx, r.top + r.height / 2 - my);
        c.style.setProperty('--w', Math.round(600 + 300 * Math.max(0, 1 - d / 240)));
      });
    };
    addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
  }

  $$('.grid').forEach(function (g) {
    g.addEventListener('pointermove', function (e) {
      $$('.card', g).forEach(function (t) {
        var r = t.getBoundingClientRect();
        t.style.setProperty('--mx', (e.clientX - r.left) + 'px'); t.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  });

  // The live background, the same glass mark as the homepage. Without WebGL the
  // page keeps its CSS aura.
  var gl = document.getElementById('gl');
  if (gl) import('/assets/scene.js').then(function (m) { m.start(gl, { calm: calm }); }).catch(function () { document.documentElement.classList.add('nogl'); });
  else document.documentElement.classList.add('nogl');

  // The photo scan runs once the photo is mostly in view, and the counter in
  // its corner follows the beam across.
  $$('[data-scan]').forEach(function (fig) {
    var out = fig.querySelector('.hud output'), boxes = $$('.box', fig);
    var go = function () {
      fig.classList.add('go');
      boxes.forEach(function (b, i) {
        var x = parseFloat(b.style.getPropertyValue('--x')) || 0;
        setTimeout(function () { out.textContent = String(i + 1); }, calm ? 0 : x * 26 + 300);
      });
      setTimeout(function () { fig.classList.add('done'); }, calm ? 0 : 2800);
    };
    boxes.sort(function (a, b) { return parseFloat(a.style.getPropertyValue('--x')) - parseFloat(b.style.getPropertyValue('--x')); });
    if (calm || !('IntersectionObserver' in window)) { go(); return; }
    var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); go(); } }, { threshold: 0.55 });
    io.observe(fig.querySelector('.shot'));
  });

  // The example's yearly figure counts up from nothing when it scrolls in.
  $$('.money .big').forEach(function (el) {
    if (calm || !('IntersectionObserver' in window)) return;
    var text = el.textContent, nums = text.match(/[\d,]+/g);
    if (!nums) return;
    var io = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      io.disconnect();
      var t0 = performance.now();
      var tick = function (t) {
        var p = Math.min(1, (t - t0) / 1400), k = 1 - Math.pow(1 - p, 3), n = 0;
        el.textContent = text.replace(/[\d,]+/g, function (s) {
          var v = +s.replace(/,/g, ''); n++;
          return p < 1 ? (Math.round(v * k / 100) * 100).toLocaleString('en-AU') : s;
        });
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 1 });
    io.observe(el);
  });

  if (fine && !calm) $$('.hero .btn.primary, section.contact .btn.primary').forEach(function (b) {
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      b.style.transform = 'translate(' + (e.clientX - r.left - r.width / 2) * 0.25 + 'px,' + (e.clientY - r.top - r.height / 2) * 0.35 + 'px)';
    });
    b.addEventListener('pointerleave', function () { b.style.transform = ''; });
  });
})();
