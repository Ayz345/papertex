/* Home page helpers: the editor's maths engine, a scroll
   value that is followed softly, and nothing that runs while you are still. */
(function () {
  'use strict';
  var C = window.Calm = {};
  C.reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  C.clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  C.lerp = function (a, b, t) { return a + (b - a) * t; };
  C.smooth = function (x) { x = C.clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };
  C.tex = function (el, tex, display) {
    var r = PT.math.parseTex(tex);
    if (display) PT.math.renderStatic(el, r, true); else PT.math.renderInline(el, r);
    return el;
  };
  C.ready = function (fn) { PT.landingTex.ready.then(fn); };
  /* follow: calls draw(value) until it has caught up with target(), then stops */
  C.follow = function (target, draw, ms, cap) {
    var v = target(), raf = 0, last = 0;
    function step(now) {
      var dt = C.clamp(now - last, 0, 50); last = now;
      var t = target(), k = C.reduce ? 1 : 1 - Math.exp(-dt / (ms || 140));
      var d = (t - v) * k, m = cap && !C.reduce ? cap(v) * dt / 1000 : Infinity;
      v += C.clamp(d, -m, m);
      if (Math.abs(t - v) < .0006) { v = t; raf = 0; draw(v); return; }
      draw(v); raf = requestAnimationFrame(step);
    }
    function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } }
    return { wake: wake, now: function () { draw(v); }, jump: function () { v = target(); draw(v); }, get: function () { return v; } };
  };
  C.pathOf = function (p) { return p.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(''); };
  /* a handle: pointer and arrow keys, both end in move(dx, dy, x, y) */
  C.drag = function (el, move, keyStep) {
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', function (e) { el.setPointerCapture(e.pointerId); el.classList.add('held'); e.preventDefault(); el.focus({ preventScroll: true }); });
    el.addEventListener('pointermove', function (e) { if (el.classList.contains('held')) move(e.clientX, e.clientY, false); });
    ['pointerup', 'pointercancel'].forEach(function (n) { el.addEventListener(n, function () { el.classList.remove('held'); }); });
    el.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d) return; e.preventDefault(); e.stopPropagation(); keyStep(d[0], d[1]);
    });
  };
})();
