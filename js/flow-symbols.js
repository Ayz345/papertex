/* The second thing that changes: the symbols.

   The line carries the form of the page; these carry what is in it. They
   begin as commands in the wall of source (\alpha, \int, \pi), come loose
   as you scroll, turn into the symbols they stand for, and go with you:
   stars over the hills that drop into the sea and go out. The wave and the
   readings are left alone: there the visitor has something to pull, and the
   sea and the falling numbers move instead. Past the table they rise once
   more, settle on the printed page as its last paragraph, and the letters
   of "Start writing" come out of it.

   Scrolling decides which place they belong to; they travel there in their
   own time. A symbol near the pointer shows its command again. */
(function () {
  'use strict';
  var C = Calm, L = window.Land = { onLayout: layout, onDraw: draw, enders: endersAt }, $ = function (i) { return document.getElementById(i); };
  var TOK = [['\\alpha', 'α'], ['\\int', '∫'], ['\\pi', 'π'], ['\\sum', '∑'], ['\\infty', '∞'], ['\\partial', '∂'], ['\\theta', 'θ'], ['\\nabla', '∇'], ['\\lambda', 'λ'], ['\\sigma', 'σ'], ['\\sqrt', '√'], ['\\mu', 'μ'], ['\\omega', 'ω'], ['\\Delta', 'Δ'], ['\\beta', 'β'], ['\\approx', '≈'], ['\\phi', 'ϕ'], ['\\in', '∈'], ['\\rho', 'ρ'], ['\\le', '≤'], ['\\gamma', 'γ'], ['\\to', '→'], ['\\tau', 'τ'], ['\\Sigma', 'Σ'], ['\\epsilon', 'ϵ'], ['\\pm', '±']];
  var boxes = [], box = $('letters'), all = [], keys = [], words = [], g = null, enders = [], stage = 0, last = -1;   /* stage: 2.4 is on the way from the third place to the fourth */

  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function rect(e, pad) { var x = 0, y = 0, n = e; while (n && n.id !== 'm') { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return [x - pad, y - pad, x + e.offsetWidth + pad, y + e.offsetHeight + pad]; }
  function free(x, y, R) { return R.every(function (r) { return x < r[0] || x > r[2] || y < r[1] || y > r[3]; }); }
  /* scatter n places evenly over an area, clear of the words and of each other */
  function scatter(n, r, x0, y0, x1, y1, R, gap, ok) {
    var o = [], tries = 0; while (o.length < n && tries < 6000) { tries++; var x = C.lerp(x0, x1, r()), y = C.lerp(y0, y1, r()); if (!free(x, y, R) || (ok && !ok(x, y))) continue; var d = gap * (tries > 3000 ? .4 : 1); if (o.some(function (p) { return Math.abs(p[0] - x) < d && Math.abs(p[1] - y) < d * .7; })) continue; o.push([x, y]); }
    while (o.length < n) o.push(o[o.length % Math.max(1, tries ? 7 : 1)] || [x0, y0]); return o;
  }

  function layout(l) {
    g = l; var W = l.W, H = l.H, Y = l.Y, ph = l.ph, m = l.m, N = ph ? 20 : 40, r = rnd(41), i;
    if (all.length !== N) {
      box.innerHTML = ''; all = [];
      for (i = 0; i < N; i++) { var t = TOK[i % TOK.length], e = document.createElement('div'), a = document.createElement('span'), b = document.createElement('span'); a.className = 'k'; b.className = 's'; a.textContent = t[0]; b.textContent = t[1]; e.append(a, b); box.append(e); all.push({ e: e, r: r(), q: r(), z: .75 + r() * .75, x: 0, y: 0 }); }
    }
    var R = function (ids, pad) { return ids.map(function (q) { return rect($(q), pad); }); };
    var fs = parseFloat(getComputedStyle(document.querySelector('#wall p')).fontSize), row = l.row;
    words = R(ph ? ['t1', 'h1', 'rest', 'hi', 'lo', 't2', 't3', 'v3', 't4', 'v4', 't5', 'v5', 't6'] : ['t1', 'h1', 'rest', 'hi', 'lo', 't2', 't3', 'v3', 't4', 'v4', 't5', 'v5', 't6'], 6);
    words.push(rect($('log'), 6));
    /* 0: among the source, on its rows */
    var wall = scatter(N, r, ph ? m : W * .30, H * .05, W * .95, Y[2] - H * .06, R(['h1', 't1'], 26).concat([[0, 0, W, l.top + row * 1.6], [W - 220, 0, W, 70]]), ph ? 60 : 120);
    wall.forEach(function (p) { p[1] = l.top + Math.round((p[1] - l.top) / row) * row + fs * .55 + 6; });
    var far = [].slice.call($('ghosts').children).filter(function (e) { return e.offsetWidth; }).map(function (e) { return rect(e, 14); });
    /* 1: loose round the big integral */
    var P = l.P, sign = [P.ix - P.u * .5, P.iy - P.u * 1.1, P.ix + P.u * .5, P.iy + P.u * 1.1];
    var loose = scatter(N, r, W * .02, Y[2] - H * .02, W * .98, Y[3] - H * .02, R(['rest', 'hi', 'lo', 't2', 't3'], 44).concat([sign], far), ph ? 70 : 130);
    /* 2: stars over the hills */
    var stars = scatter(N, r, W * .05, Y[3] - H * .22, W * .98, l.gb - H * .1, R(['t3', 'v3', 't2'], 46).concat(far), ph ? 50 : 96, function (x, y) { return y < l.hill(x) - H * .05; });
    /* 5: the last lines of the page */
    var f = P.f, rows = 5, per = Math.ceil(N / rows), pw = f.w * .82, page = [];
    for (i = 0; i < N; i++) page.push([f.x + f.w * .09 + (i % per + .5) / per * pw, f.y + f.h * .695 + Math.floor(i / per) * f.w / 27 * 1.42 + f.w * .022]);
    /* from: the scroll position at which they leave for this place; ms: how long the journey takes */
    keys = [
      { from: -1, ms: 1, at: function (i) { return wall[i]; }, size: 1, o: .7 },
      { from: H * .14, ms: 2000, at: function (i) { return loose[i]; }, size: 1.45, o: .5 },
      { from: Y[3] - H * .72, ms: 2100, at: function (i) { return stars[i]; }, size: 1, o: .62 },
      { from: Y[4] - H * .74, ms: 1900, at: function (i, p) { var k = i % 3, n = Math.ceil(N / 4), x = W * (.03 + .94 * (Math.floor(i / 4) + .5 + (k % 2) * .45) / (n + .5)); return [x, l.sea(k, x) - 11 - k, l.slope(k, x)]; }, size: 1.3, o: .85 },
      { from: Y[5] + H * .3, ms: 1, at: function (i, p) { return [W * (.06 + .9 * p.q), Y[6] - H * (.02 + .16 * p.r)]; }, size: 1, o: .8 },
      { from: Y[6] - H * .12, ms: 2600, at: function (i) { return page[i]; }, size: f.w / 27 / (fs * 1.25), o: 1 }
    ];
    boxes = [].map.call(document.querySelectorAll('.page'), function (e) { return rect(e, 4); });
    all.forEach(function (p) { p.e.style.fontSize = fs * 1.25 + 'px'; p.e.firstChild.style.fontSize = fs + 'px'; });
    /* the last words: each letter comes out of the page */
    var G = l.leafs($('end')).filter(function (q) { return /\S/.test(q.ch); }), b0 = $('enders'); b0.innerHTML = ''; enders = G.map(function (q, n) { var e = document.createElement('span'); e.textContent = q.ch; e.style.fontSize = q.z + 'px'; e.style.fontFamily = q.f; e.style.letterSpacing = 'normal'; b0.append(e); return { e: e, g: q, w: e.offsetWidth, h: e.offsetHeight, from: page[Math.floor((n + .5) / G.length * per) + per * (rows - 2)] || page[0], n: n / G.length }; });
    last = -1; draw(); endersAt(endP);
  }

  var DARK = [.93, .022, 95], GREEN = [.93, .03, 120], INK = [.28, .046, 168];
  function mix(a, b, t) { return 'oklch(' + C.lerp(a[0], b[0], t).toFixed(3) + ' ' + C.lerp(a[1], b[1], t).toFixed(3) + ' ' + C.lerp(a[2], b[2], t).toFixed(1) + ')'; }
  function draw() {
    if (!g) return; var H = g.H, s = scrollY, k = Math.min(keys.length - 2, Math.floor(stage)), u = stage - k, A = keys[k], B = keys[k + 1], f = g.P.f, v0 = s - H * .3, v1 = s + H * 1.3;
    all.forEach(function (p, i) {
      /* each sets off in its own time, and the way there bends a little */
      var t = C.smooth(Math.pow(C.clamp(u * 1.5 - p.r * .5, 0, 1), .82)), a = A.at(i, p), b = B.at(i, p), bend = Math.sin(t * Math.PI) * (p.q - .5) * g.W * .06;
      var x = C.lerp(a[0], b[0], t) + bend, y = C.lerp(a[1], b[1], t), z = C.lerp(A.size * (k ? p.z : 1), B.size * (k + 1 === 5 ? 1 : p.z), t), rot = C.lerp(a[2] || 0, b[2] || 0, t) + Math.sin(t * Math.PI) * (p.r - .5) * 30;
      var o = k === 2 ? A.o * (1 - C.smooth((t - .74) / .22)) : k === 3 ? 0 : k === 4 ? .8 * C.smooth(t / .14) * (1 - C.smooth((t - .9) / .1)) : C.lerp(A.o, B.o, t);
      p.x = x; p.y = y; var hide = y < v0 || y > v1 || o < .004; if (hide !== p.hide) { p.hide = hide; p.e.style.visibility = hide ? 'hidden' : 'visible'; } if (hide) return;
      var near = 1, home = k === 4 && y > f.y + f.h * .67 && x > f.x && x < f.x + f.w; words.forEach(function (R) { var dx = Math.max(R[0] - x, 0, x - R[2]), dy = Math.max(R[1] - y, 0, y - R[3]); near = Math.min(near, Math.hypot(dx, dy) / 46); });
      if (k === 4 && !home) boxes.forEach(function (R) { var dx = Math.max(R[0] - x, 0, x - R[2]), dy = Math.max(R[1] - y, 0, y - R[3]); near = Math.min(near, Math.hypot(dx, dy) / 30); });
      p.e.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + rot.toFixed(1) + 'deg) scale(' + z.toFixed(3) + ')'; p.e.style.opacity = (o * C.smooth(near)).toFixed(3);
      var sym = k > 0 ? 1 : C.smooth((t - .25) / .3); if (sym !== p.sym) { p.sym = sym; p.e.style.setProperty('--sym', sym.toFixed(3)); }
      p.e.style.color = k < 2 ? mix(DARK, DARK, 0) : k === 2 ? mix(DARK, GREEN, t) : home ? mix(INK, INK, 0) : mix(GREEN, GREEN, 0);
    });
    $('typeset').style.opacity = C.smooth((stage - 4.82) / .16);
  }
  var endP = 0;
  function endersAt(p) {
    endP = p; var done = p >= 1; $('end').style.opacity = done ? 1 : .1; $('enders').style.visibility = done || p <= 0 ? 'hidden' : 'visible';
    if (!done && p > 0) enders.forEach(function (q) { var t = C.smooth(Math.pow(C.clamp(p * 1.6 - q.n * .6, 0, 1), .85)), z = C.lerp(.09, 1, t), x = C.lerp(q.from[0], q.g.x + q.g.w / 2, t), y = C.lerp(q.from[1], q.g.y + q.g.h / 2, t); q.e.style.transform = 'translate(' + (x - q.w / 2) + 'px,' + (y - q.h / 2) + 'px) rotate(' + Math.sin(t * Math.PI) * (q.n - .5) * 40 + 'deg) scale(' + z + ')'; q.e.style.opacity = C.smooth(t / .12); });
  }
  /* the clock: from where they are to where the scroll says, one place at a time.
     With more than one place to go they hurry; nobody is there to see the ones between. */
  Pace.steps.push(function (dt) {
    if (!g) return false; var s = scrollY, to = 0, n; for (n = 1; n < keys.length; n++) if (s >= keys[n].from) to = n;
    if (stage === to) { if (last !== stage) { last = stage; draw(); } return false; }
    var up = to > stage, leg = keys[up ? Math.floor(stage) + 1 : Math.ceil(stage)], far = Math.abs(to - stage) > 1.01 ? 4 : 1, d = dt / leg.ms * far;
    stage = up ? Math.min(to, Math.floor(stage) + 1, stage + d) : Math.max(to, Math.ceil(stage) - 1, stage - d);
    last = stage; draw(); return true;
  });
  addEventListener('scroll', function () { if (g) draw(); }, { passive: true });

  /* near the pointer a symbol says which command it was */
  var near = null; addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return; var best = 46 * 46, hit = null, x = e.clientX, y = e.clientY + scrollY;
    all.forEach(function (p) { if (p.hide || !p.sym) return; var d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (d < best) { best = d; hit = p; } });
    if (hit !== near) { if (near) near.e.classList.remove('say'); near = hit; if (hit) hit.e.classList.add('say'); }
  }, { passive: true });
})();
