/* From the code to the page: see the note at the top of css/flow.css.
   What plays, and for how long, is in cues(); pace.js runs it. */
Calm.ready(function () {
  'use strict';
  var C = Calm, $ = function (i) { return document.getElementById(i); }, NS = 'http://www.w3.org/2000/svg';
  var W, H, ph, m, Y = [], docH;                  /* Y[n]: where each part of the land starts */
  var lim = 1.2, om = 2, dec = 4, tau = 8, amp = 60, data = [[0, 80], [2, 67], [4, 57], [6, 48], [8, 43], [10, 37]];

  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); (p || $('fields')).append(e); return e; }
  function put(e, x, y, s) { e.style.left = x + 'px'; e.style.top = y + 'px'; if (s) e.style.fontSize = s + 'px'; }
  function tex(e, t, d) { if (e._t !== t) { e._t = t; C.tex(e, t, d); } }
  function ok(l, c, h) { return 'oklch(' + l.toFixed(4) + ' ' + c.toFixed(4) + ' ' + h.toFixed(1) + ')'; }
  function px(e, o) { for (var k in o) e.style[k] = typeof o[k] === 'number' ? o[k] + 'px' : o[k]; }

  /* ------------------------------------------------ the wall of source */
  var R = String.raw, HEAD = [R`\documentclass[11pt,a4paper]{article}  \usepackage[T1]{fontenc}  \usepackage{lmodern}  \usepackage{microtype}  \usepackage[margin=25mm]{geometry}  \usepackage{hyperref}`, R`\usepackage{amsmath,amssymb,amsthm,booktabs}  \usepackage{pgfplots}  \pgfplotsset{compat=1.18}  \usepackage{graphicx}  \usepackage{siunitx}  \usepackage[backend=biber]{biblatex}`];
  /* the rest of the paper, set as one long run of source */
  var BODY = [
    R`\author{A. Student}  \date{\today}  \begin{document}  \maketitle  \begin{abstract} We prove the closed form of the Gaussian integral and use it to read a cooling curve. \end{abstract}  \section{Introduction}`,
    R`For a quantity $x$ with mean $\langle x\rangle$, the variance is $\sigma^2 = \langle x^2\rangle - \langle x\rangle^2$. The integral of a Gaussian over the whole real line has a closed form,`,
    R`\begin{equation}\label{eq:gauss} \int_{-\infty}^{\infty} e^{-x^{2}}\,dx = \sqrt{\pi} \end{equation} which we prove in Section~\ref{sec:proof}. For two quantities the variances and the covariance form a matrix,`,
    R`\[ \Sigma = \begin{pmatrix} \sigma_x^2 & \rho\sigma_x\sigma_y \\ \rho\sigma_x\sigma_y & \sigma_y^2 \end{pmatrix}. \]  \section{Proof}\label{sec:proof}  Write $I$ for the integral in~\eqref{eq:gauss}. Squaring it gives a double integral`,
    R`over the plane, which polar coordinates make elementary: \[ I^2 = \int_0^{2\pi}\!\int_0^{\infty} e^{-r^2}\,r\,dr\,d\theta = \pi. \] Hence $I = \sqrt{\pi}$, as claimed.\qed  \section{Measurements}`,
    R`\begin{tabular}{rr} \toprule $t$ (min) & $T$ (\si{\celsius}) \\ \midrule 0 & 80 \\ 2 & 67 \\ 4 & 57 \\ 6 & 48 \\ 8 & 43 \\ 10 & 37 \\ \bottomrule \end{tabular}  Newton's law gives $T = 20 + 60\,e^{-t/\tau}$`,
    R`\begin{axis}[axis lines=middle, domain=0:12, samples=200] \addplot[thick] {sin(deg(2*x))*exp(-x/4)}; \addplot[dashed] {exp(-x/4)}; \addplot[dashed] {-exp(-x/4)}; \end{axis}  \printbibliography`
  ].join('  ');
  /* these rows show themselves typeset under the pointer */
  var LIVE = [
    [R`\int_{-\infty}^{\infty} e^{-x^{2}}\,dx = \sqrt{\pi}`, R`\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}`],
    [R`\sigma^2 = \langle x^2\rangle - \langle x\rangle^2`, R`\sigma^2 = \langle x^2\rangle - \langle x\rangle^2`],
    [R`I^2 = \int_0^{2\pi}\!\int_0^{\infty} e^{-r^2}\,r\,dr\,d\theta = \pi`, R`I^2 = \int_0^{2\pi}\int_0^{\infty} e^{-r^2}\, r\,dr\,d\theta = \pi`],
    [R`T = 20 + 60\,e^{-t/\tau}`, R`T = 20 + 60\,e^{-t/\tau}`]
  ];
  var row, fs, ttl, H1top = 0;
  function wall() {
    var w = $('wall'), h1 = $('h1'), t1 = $('t1'), y = ph ? 58 : H * .05, at = 0, live = 0, end = Y[2] + H * .12, n = 0;
    w.innerHTML = ''; fs = ph ? 12.5 : C.clamp(W * .0112, 13, 23); row = fs * 2.12; var cw = fs * .586, big = Math.min(fs * 1.5, (W - 2 * m) / 39 / .586);
    function add(x, y, t, size, cls) { var p = document.createElement('p'), a = document.createElement('span'); a.textContent = t; p.append(a); p.className = cls || ''; px(p, { left: x, top: y, fontSize: size || fs }); w.append(p); return a; }
    function body(len) { var t = ''; while (t.length < len) { if (BODY[at] === ' ' && !t) { at++; continue; } var got = BODY.slice(at, at + len - t.length); t += got; at += got.length; if (at >= BODY.length) { at = 0; t += '  '; } } return t; }
    HEAD.forEach(function (t) { add(m, y, t); y += row; });
    y += row * .45; ttl = add(m, y, R`\title{Write the paper, not the code.}`, big, 'ttl'); var ty = y; H1top = y; var tw = m + ttl.offsetWidth + cw * 4; y += big * 1.25;
    var top = y + row * .35; h1.style.top = top + 'px'; put(t1, m, top + h1.offsetHeight + H * (ph ? .035 : .04));
    /* how far in from the left each row must start to clear what stands there */
    var L1 = leafs(h1), half = h1.offsetHeight / 2, wide = [0, 1].map(function (k) { return Math.max.apply(0, L1.filter(function (g) { return (g.y + g.h / 2 - top) > half === !!k; }).map(function (g) { return g.x + g.w; })); });
    var p1 = t1.querySelector('p').getBoundingClientRect().right, b1 = t1.offsetTop, b2 = b1 + t1.offsetHeight, gap = cw * 4;
    function clear(y) { var a = y - row * .3, b = y + row * 1.1; if (ph && b < b2 + row * .5) return W; if (b < ty + big * 1.5) return tw; if (a < top + half) return wide[0] + gap; if (a < top + h1.offsetHeight) return (b < top + half ? wide[0] : wide[1]) + gap; if (a < b1 - row * .4) return wide[1] + gap; if (a < b2 + row * .5) return p1 + gap; return m; }
    for (y = ty; y < end; y += row, n++) {
      var x = clear(y), len = Math.ceil((W - x) / cw) + 1; if (len < 8) { continue; }
      if (x === m && n % 4 === 1 && live < LIVE.length * 2) { var L = LIVE[live++ % LIVE.length], a = add(m + (live % 2 ? 0 : cw * 24), y, L[0], 0, 'm'), i = document.createElement('i'); i.style.fontSize = fs * 1.5 + 'px'; a.parentNode.append(i); C.tex(i, L[1], false); if (live % 2 === 0) add(m, y, body(22)); var rx = m + (live % 2 ? 0 : cw * 24) + (L[0].length + 2) * cw; add(rx, y, body(Math.max(0, Math.ceil((W - rx) / cw) + 1))); }
      else add(x, y, body(len));
    }
    px(w, { height: end, overflow: 'clip' });
  }

  /* ---------------- letters fly from the title line to the headline */
  var fly = [];
  function leafs(n0) {
    var w = document.createTreeWalker(n0, NodeFilter.SHOW_TEXT), n, o = [], sy = scrollY;
    while ((n = w.nextNode())) for (var i = 0; i < n.data.length; i++) {
      var g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 1);
      var b = g.getBoundingClientRect(), s = getComputedStyle(n.parentElement);
      o.push({ ch: n.data[i], x: b.left, y: b.top + sy, w: b.width, h: b.height, z: parseFloat(s.fontSize), f: s.fontFamily });
    }
    return o;
  }
  function flight() {
    var f = $('fly'), S = leafs(ttl), G = leafs($('h1')).filter(function (g) { return /\S/.test(g.ch); }), k = 0;
    f.innerHTML = ''; fly = [];
    function mk(cls, o) { var e = document.createElement('span'); e.className = cls; e.textContent = o.ch; e.style.fontSize = o.z + 'px'; e.style.fontFamily = o.f; f.append(e); return e; }
    S.forEach(function (c, n) {
      if (n < 7 || n === S.length - 1 || !/\S/.test(c.ch)) return;
      var g = G[k++]; if (!g) return;
      var e = mk('c', c), a = mk('g', g);
      fly.push({ n: n, c: c, g: g, e: e, a: a, w: a.offsetWidth, h: a.offsetHeight, ew: e.offsetWidth, eh: e.offsetHeight });
    });
    fly.S = S;
  }
  function land(t) {
    var reach = 5, S = fly.S, X = t * (S.length + reach), i = C.clamp(Math.floor(X), 0, S.length - 1), c = S[i], x = c.x + c.w * C.clamp(X - i, 0, 1) + 3;
    fly.forEach(function (o) {
      var q = C.smooth((X - o.n) / reach), cx = C.lerp(o.c.x + o.c.w / 2, o.g.x + o.g.w / 2, q), cy = C.lerp(o.c.y + o.c.h / 2, o.g.y + o.g.h / 2, q);
      o.e.style.transform = 'translate(' + (cx - o.ew / 2) + 'px,' + (cy - o.eh / 2) + 'px)'; o.e.style.opacity = q > 0 ? 1 - C.smooth(q / .5) : 0;
      o.a.style.transform = 'translate(' + (cx - o.w / 2) + 'px,' + (cy - o.h / 2) + 'px) scale(' + C.lerp(o.c.z / o.g.z, 1, q) + ')'; o.a.style.opacity = C.smooth((q - .12) / .4);
    });
    $('caret').style.transform = 'translate(' + x + 'px,' + (c.y - c.h * .25) + 'px)'; $('caret').style.height = c.h * 1.5 + 'px';
    $('h1').style.opacity = t >= 1 ? 1 : .2; $('fly').style.visibility = t >= 1 ? 'hidden' : 'visible';
  }

  /* ---------------------------------------------- shapes of the land */
  var gx, gu, gb, ga, wz, wa, dx0, dx1, dy0, dk, tabY, P, rise = 0, swell = 0;
  function X3(x) { return gx + x * gu; }
  function Y3(v) { return gb - v * ga; }
  function X4(x) { return x / 12 * W; }
  function Y4(v) { return wz - v * wa; }
  function wave(x) { return Math.sin(om * x) * Math.exp(-x / dec); }
  function X5(t) { return dx0 + t * dx1; }
  function Y5(T) { return dy0 - (T - 20) * dk; }
  function model(t) { return 20 + amp * Math.exp(-t / tau); }
  function bell(x) { return Math.exp(-x * x); }

  var RN = 13, WN = 11, ridges = [], seas = [], bumps = [], F = {};
  (function () {                                   /* every ridge is a sum of bell curves; fixed, not random per visit */
    var s = 7; function r() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (var k = 0; k < RN; k++) { var b = []; for (var j = 0; j < 5; j++) b.push([r() * 8 - 4.4, .35 + r() * .75, .25 + r() * .75]); bumps.push(b); }
  })();
  function area(p, bottom) { return C.pathOf(p) + 'V' + bottom + 'H-4Z'; }
  function across(n, f) { var p = []; for (var i = 0; i <= n; i++) { var x = i / n * (W + 8) - 4; p.push([x, f(x, i / n)]); } return p; }
  function drawRidges() {
    ridges.forEach(function (r, k) {
      var b = gb + (k + 1) * H * .047, h = H * .085 * (.12 + .88 * rise);
      r.setAttribute('d', area(across(110, function (x) { var v = 0, u = (x - gx) / gu; bumps[k].forEach(function (q) { v += q[2] * Math.exp(-Math.pow((u - q[0]) / q[1], 2)); }); return b - v * h; }), k === RN - 1 ? wz + H * .5 : gb + H * 1.2));
    });
  }
  function drawSeas() {
    seas.forEach(function (s, k) {
      var a = wa * Math.pow(.86, k + 1) * (.1 + .9 * swell), b = wz + (k + 1) * H * .062, d = dec * (1 + k * .12);
      s.setAttribute('d', area(across(130, function (_, u) { var x = u * 12; return b - Math.sin(om * x + (k + 1) * .5) * Math.exp(-x / d) * a; }), k === WN - 1 ? Y[6] + H * 1.6 : wz + H * 1.4));
    });
  }
  function fit() {
    var best = 1e9;
    for (var t = 2; t < 40; t += .1) {
      var a = 0, b = 0, r = 0;
      data.forEach(function (d) { var e = Math.exp(-d[0] / t); a += e * (d[1] - 20); b += e * e; });
      data.forEach(function (d) { var q = 20 + a / b * Math.exp(-d[0] / t) - d[1]; r += q * q; });
      if (r < best) { best = r; tau = t; amp = a / b; }
    }
  }
  function ground() {
    $('fields').innerHTML = ''; ridges = []; seas = []; strata = [];
    var i, t, g = H * .045, o = $('grid'), gy = cellY(Math.ceil(H * 1.02 / sh.h) + .5);
    el('path', { fill: 'var(--night)', d: 'M0 0H' + W + 'V' + docH + 'H0Z' });
    F.hill = el('path', { fill: ok(.315, .042, 222) }); F.in3 = el('path', { fill: 'oklch(.80 .125 66 / .24)' });
    for (i = 1; i <= RN; i++) { t = i / RN; ridges.push(el('path', { fill: ok(.315 + t * .105, .042 + t * .016, 222 - t * 38), stroke: ok(.42 + t * .13, .05 + t * .012, 215 - t * 40), 'stroke-width': 1.5 })); }
    F.sea = el('path', { fill: ok(.475, .062, 182) });
    for (i = 1; i <= WN; i++) { t = i / WN; seas.push(el('path', { fill: i === WN ? 'var(--pad)' : ok(.475 + Math.pow(t, .9) * .45, .062 - t * .03, 182 - t * 54) })); }
    el('rect', { x: 0, y: gy, width: W, height: dy0 - gy + H * .2, fill: 'url(#grid)' });
    F.sel = el('rect', { x: 0, y: cellY(sh.r0), width: cellX(3), height: sh.h * 7, fill: 'oklch(.62 .19 32 / .12)' });
    F.cool = el('path', { fill: ok(.84, .062, 140) });
    for (i = 1; i <= STRATA; i++) { t = i / STRATA; strata.push(el('path', { fill: i === STRATA ? 'var(--deep)' : ok(.84 - Math.pow(t, .85) * .50, .062 + Math.sin(t * Math.PI) * .022 - t * .008, 140 + t * 34) })); }
    deeps = []; for (i = 0; i < 24; i++) deeps.push(el('path', { fill: 'none', stroke: 'oklch(' + (.43 - i * .003).toFixed(4) + ' .058 170)', 'stroke-width': 1.5 }));
    el('path', { fill: 'var(--sheet)', d: 'M0 ' + Y[7] + 'H' + W + 'V' + docH + 'H0Z' });
    o.setAttribute('width', g); o.setAttribute('height', g); o.setAttribute('y', gy); $('gp').setAttribute('d', 'M' + g + ' 0H0V' + g);
  }
  function shape3() {
    var q = [[X3(-lim), gb]], s = 0, n = 200, h = 2 * lim / n, i, x, l = lim.toFixed(1);
    F.hill.setAttribute('d', area(across(160, function (x) { return Y3(bell((x - gx) / gu)); }), gb + H * .3));
    for (i = 0; i <= 60; i++) { x = C.lerp(-lim, lim, i / 60); q.push([X3(x), Y3(bell(x))]); }
    q.push([X3(lim), gb]); F.in3.setAttribute('d', C.pathOf(q) + 'Z');
    for (i = 0; i < n; i++) s += bell(-lim + (i + .5) * h) * h;
    tex($('v3'), '\\int_{-' + l + '}^{' + l + '} e^{-x^2}\\,dx \\approx ' + s.toFixed(3), true); put($('k3'), X3(lim), gb);
  }
  function shape4() {
    F.sea.setAttribute('d', area(across(240, function (_, u) { return Y4(wave(u * 12)); }), wz + H)); drawSeas();
    tex($('v4'), 'y = \\sin ' + om.toFixed(1) + 'x \\cdot e^{-x/' + dec.toFixed(1) + '}', true);
    var xp = Math.PI / 2 / om; put($('k4'), X4(xp), Y4(wave(xp)));
  }
  /* ------------------------------------------------- the wall of cells */
  var sh = {}, STRATA = 9, strata = [], deeps = [];
  function noise(a, b) { var v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }
  function cellX(c) { return sh.x + c * sh.w; }
  function cellY(r) { return sh.y + r * sh.h; }
  function sheet() {
    var cv = $('cells'), dpr = Math.min(2, devicePixelRatio || 1), rows = Math.ceil(H * 1.02 / sh.h), hgt = (rows + .5) * sh.h, top = sh.y, g, c, r, cols = Math.ceil((W - sh.x) / sh.w);
    px(cv, { top: top, width: W, height: hgt }); cv.width = W * dpr; cv.height = hgt * dpr; g = cv.getContext('2d'); g.scale(dpr, dpr);
    var css = getComputedStyle(document.documentElement), ink = css.getPropertyValue('--cell'), rule = css.getPropertyValue('--cellrule'), sans = css.getPropertyValue('--sans'), t5 = $('t5'), R = [t5.offsetLeft - sh.w * .25, t5.offsetTop - sh.h * .6, t5.offsetLeft + t5.offsetWidth + sh.w * .1, t5.offsetTop + t5.offsetHeight + sh.h * .6];
    g.fillStyle = css.getPropertyValue('--cellhead'); g.fillRect(0, 0, W, sh.h); g.fillRect(0, 0, sh.x, hgt);
    g.strokeStyle = rule; g.lineWidth = 1; g.beginPath(); for (r = 0; r <= rows; r++) { g.moveTo(0, r * sh.h + .5); g.lineTo(W, r * sh.h + .5); } for (c = 0; c <= cols; c++) { g.moveTo(sh.x + c * sh.w + .5, 0); g.lineTo(sh.x + c * sh.w + .5, hgt); } g.stroke();
    /* room for the words */
    g.fillStyle = css.getPropertyValue('--pad'); g.fillRect(R[0], R[1] - top, W - R[0], R[3] - R[1]);
    g.font = '400 ' + sh.f * .86 + 'px ' + sans; g.fillStyle = ink; g.textBaseline = 'middle';
    g.textAlign = 'center'; for (c = 0; c < cols; c++) g.fillText(String.fromCharCode(65 + c), sh.x + (c + .5) * sh.w, sh.h * .52); for (r = 1; r < rows; r++) if (R[0] > sh.x || top + (r + 1) * sh.h < R[1] || top + r * sh.h > R[3]) g.fillText(r, sh.x * .5, (r + .52) * sh.h);
    var NAMES = ['note', 't (min)', 'T (°C)', 'room', 'glass', 'steel', 'flask', 'lid on', 'stirred', 'cup 2', 'cup 3', 'cup 4', 'mean', 'sd'], TAUS = [0, 0, 8, 0, 6.5, 5.2, 46, 14, 5.8, 8.4, 7.7, 8.1, 8, 0];
    for (r = 1; r < rows; r++) for (c = 0; c < cols; c++) {
      var x = cellX(c), y = r * sh.h, yy = y + top; if (x + sh.w > R[0] && yy + sh.h > R[1] && yy < R[3]) continue;
      var inSel = (c === 1 || c === 2) && r >= sh.r0 && r <= sh.r0 + 6; if (inSel) continue;
      var k = r - sh.r0, t = k > 0 ? (k - 1) * 2 : null, s = '';
      if (k < 0) s = k === -1 ? '' : c === 0 && k === -2 ? 'kitchen' : c === 1 && k === -2 ? '12 Nov' : c > 2 && k > -5 ? (18 + noise(r, c) * 4).toFixed(1) : '';
      else if (k === 0) s = NAMES[c % 14];
      else if (c === 0) s = k % 4 === 1 ? 'stirred' : ''; else if (c === 1) s = String(t); else if (c === 3) s = (19.8 + noise(r, c) * .6).toFixed(1); else if (c === 13) s = (.2 + noise(r, 9) * .5).toFixed(2);
      else s = (20 + 60 * Math.exp(-t / TAUS[c % 14]) + (noise(r, c) - .5) * 1.4).toFixed(1);
      if (!s) continue; var num = /^[\d.]+$/.test(s); g.textAlign = num ? 'right' : 'left'; g.fillText(s, num ? x + sh.w - sh.f * .6 : x + sh.f * .6, y + sh.h * .53, sh.w - sh.f);
    }
  }

  /* ------------------------------ the readings, the curve, the layers under it */
  function drawStrata(p) {
    strata.forEach(function (s, k) {
      var open = C.smooth(C.clamp(p * 1.5 - k / STRATA * .5, 0, 1)), n = k + 1, tk = tau * (1 + .09 * n), lift = n * H * .062 * (.12 + .88 * open);
      s.setAttribute('d', area(across(90, function (x) { return Y5(20 + amp * Math.exp(-((x - dx0) / dx1) / tk)) + lift; }), Y[7] + 4));
    });
  }
  function drawDeeps(p) {
    deeps.forEach(function (s, k) {
      var n = STRATA + 1 + k, flat = Math.pow(.9, k), lift = n * H * .062 * (.12 + .88 * C.smooth(p)), b = bumps[k % RN];
      s.setAttribute('d', C.pathOf(across(90, function (x) { var v = 0, u = x / W * 8 - 4; b.forEach(function (q) { v += q[2] * Math.exp(-Math.pow((u - q[0]) / q[1], 2)); }); return Y5(20 + amp * Math.exp(-((x - dx0) / dx1) / (tau * (1 + .09 * n)))) * flat + (dy0 - H * .34) * (1 - flat) + lift - v * H * .02 * Math.min(1, k / 4); })));
    });
  }
  var seenStrata = 0, nums = [];
  function shape5() {
    F.cool.setAttribute('d', area(across(120, function (x) { return Y5(model((x - dx0) / dx1)); }), Y[7] + 4)); drawStrata(seenStrata); drawDeeps(seenStrata);
    var live = document.querySelectorAll('.live'), tv = document.querySelectorAll('#table .v');
    data.forEach(function (q, i) { var v = String(Math.round(q[1])); live[i].textContent = v; tv[i].textContent = v; nums[i].textContent = v; put(dots[i], X5(q[0]), Y5(q[1])); });
    tex($('v5'), 'T = 20 + ' + amp.toFixed(0) + '\\,e^{-t/' + tau.toFixed(1) + '}', true); flyNums(numsAt);
  }
  /* the copied cells drop out of the sheet and become the labels of their points */
  var numsAt = 0;
  function flyNums(p) {
    numsAt = p; var land = 0;
    data.forEach(function (q, i) {
      var t = C.clamp(p * 1.7 - i * .14, 0, 1), e = C.smooth(Math.pow(t, .85)), x0 = cellX(3) - sh.f * .6, y0 = cellY(sh.r0 + 1 + i + .53), x1 = X5(q[0]) + sh.f * 1.15, y1 = Y5(q[1]) - sh.f * 1.05;
      nums[i].style.transform = 'translate(' + C.lerp(x0, x1, e).toFixed(1) + 'px,' + (C.lerp(y0, y1, e) - Math.sin(e * Math.PI) * H * .05).toFixed(1) + 'px) translate(-50%,-50%) scale(' + C.lerp(1, 1.25, e).toFixed(3) + ')'; nums[i].style.opacity = t > 0 ? 1 : 0;
      dots[i].classList.toggle('in', t >= .92); if (t >= .92) land++;
    });
    $('table').classList.toggle('in', land > 2); $('v5').classList.toggle('in', land > 5);
  }

  /* ------------------------------------------------------- the pages */
  var LOG = ['This is pdfTeX, running in your browser', '(./main.tex (article.cls) (amsmath.sty)', ' (pgfplots.sty) (booktabs.sty) (main.bbl)', '[1] [2] [3] [4] [5]', 'Output written on main.pdf (5 pages).'], logAt = -1;
  function drawPages(p) {
    var n = Math.floor(C.clamp(p * 1.25, 0, 1) * LOG.join('\n').length); if (Math.abs(n - logAt) > 2 || (p === 1 && n !== logAt)) { logAt = n; $('log').textContent = LOG.join('\n').slice(0, n); }
    sheets.forEach(function (s, i) { var g = P.pages[i], t = C.clamp(p * 1.9 - g[4] * .9, 0, 1), e = 1 - Math.pow(1 - t, 3.2); s.style.transform = 'translate(0,' + ((1 - e) * H * .75).toFixed(1) + 'px) rotate(' + C.lerp(g[3] + (g[3] < 0 ? -7 : 7), g[3], e).toFixed(2) + 'deg)'; s.style.opacity = C.smooth(t / .3); });
  }

  /* -------------------------------------------------------- the line */
  /* A stroke is a run of the line that plays in one go. It is made of parts,
     each with its colour and its share of the stroke's time. */
  var strokes = {}, CH = 40;
  /* quick off the mark, then a long soft landing */
  function pull(t) { t = Math.pow(C.clamp(t, 0, 1), .78); return t * t * (3 - 2 * t); }
  /* centripetal Catmull-Rom: passes through every point and never overshoots
     where a short piece meets a long one */
  function spline(k) {
    var o = [], far = function (a, b) { return Math.max(.01, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1]))); };
    for (var i = 0; i < k.length - 1; i++) {
      var b = k[i], c = k[i + 1], a = k[i - 1] || [2 * b[0] - c[0], 2 * b[1] - c[1], b[2]], d = k[i + 2] || [2 * c[0] - b[0], 2 * c[1] - b[1], c[2]];
      var t1 = far(a, b), t2 = t1 + far(b, c), t3 = t2 + far(c, d), n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 7));
      for (var j = 0; j < n; j++) {
        var u = j / n, t = t1 + (t2 - t1) * u, r = [0, 1].map(function (z) {
          var A1 = C.lerp(a[z], b[z], t / t1), A2 = C.lerp(b[z], c[z], u), A3 = C.lerp(c[z], d[z], (t - t2) / (t3 - t2));
          return C.lerp(C.lerp(A1, A2, t / t2), C.lerp(A2, A3, (t - t1) / (t3 - t1)), u);
        });
        o.push([r[0], r[1], C.lerp(b[2], c[2], u)]);
      }
    }
    o.push(k[k.length - 1].slice()); return o;
  }
  function stroke(name, parts) {
    var old = strokes[name], at = 0, sum = parts.reduce(function (a, p) { return a + p[2]; }, 0);
    var s = strokes[name] = { p: old ? old.p : 0, parts: parts.map(function (q, n) {
      var L = [0], p = q[0], i, o = old && old.parts[n], ch = o ? o.ch : []; for (i = 1; i < p.length; i++) L[i] = L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      while (ch.length < Math.ceil((p.length - 1) / CH)) ch.push(el('path', { 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, $('ink')));
      ch.forEach(function (c) { c._n = -1; c.setAttribute('fill', q[1]); c.setAttribute('stroke', q[1]); });
      var r = { pts: p, L: L, ch: ch, a: at / sum, b: (at + q[2]) / sum }; at += q[2]; return r;
    }) };
    return s;
  }
  function strip(pts, a, b) {
    var l = [], r = [];
    for (var i = a; i <= b; i++) {
      var g = pts[Math.max(0, i - 1)], h = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(h[0] - g[0], h[1] - g[1]) || 1, w = pts[i][2] / 2, x = -(h[1] - g[1]) / d * w, y = (h[0] - g[0]) / d * w;
      l.push([pts[i][0] + x, pts[i][1] + y]); r.unshift([pts[i][0] - x, pts[i][1] - y]);
    }
    return C.pathOf(l.concat(r)) + 'Z';
  }
  function ink(name, p) {
    var s = strokes[name], e = pull(p); s.p = p;
    s.parts.forEach(function (q) {
      var all = q.L[q.L.length - 1], want = C.clamp((e - q.a) / (q.b - q.a), 0, 1) * all, a = 0, b = q.pts.length - 1;
      while (a < b) { var mid = (a + b + 1) >> 1; if (q.L[mid] <= want) a = mid; else b = mid - 1; }
      q.ch.forEach(function (c, k) { var i0 = k * CH, n = i0 >= q.pts.length - 1 ? 0 : C.clamp(a - i0, 0, Math.min(q.pts.length - 1, i0 + CH) - i0); if (n === c._n) return; c._n = n; c.setAttribute('d', n < 1 ? '' : strip(q.pts, i0, i0 + n)); });
    });
  }
  function route() {
    var T = ph ? 4 : 6.5, A = 'var(--apricot)', V = 'var(--pen)', i, x, p, p2;
    function line(a, b, w) { var o = [], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9); for (var j = 0; j <= n; j++) o.push([C.lerp(a[0], b[0], j / n), C.lerp(a[1], b[1], j / n), w || T]); return o; }
    /* square corners drawn out to their points */
    function bend(k) { var o = []; for (var j = 0; j < k.length - 1; j++) { var s = line(k[j], k[j + 1]); if (j) { s.shift(); } if (j < k.length - 2) s[s.length - 1][2] = T * 1.42; o = o.concat(s); } return o; }
    var e = fly.S[fly.S.length - 1], cx = e.x + e.w + 6, cy = e.y + e.h * .75, u = P.u, ix = P.ix, iy = P.iy, ty = iy - u * 1.065, rx = W - m * .5;
    function q(x, y, w) { return [ix + x * u, iy + y * u, Math.max(T, w * u)]; }
    var mid = [rx, Math.min(H * .96, ty - m * 1.4), T], run = [[cx, cy, T], [cx + W * .06, cy + row * .75, T], [W * .72, cy + row * .75, T], [W - m * .62, cy + H * .13, T], [rx, H * .62, T], mid];
    if (cx + W * .06 > W * .6) run.splice(1, 2, [W - m * .9, cy + row * .5, T]);
    stroke('run', [[spline(run), A, 1]]);
    var far = W - m * 2.2, inn = [mid, [rx, ty - m * .9, T], [W - m * .76, ty - m * .26, T], [W - m * 1.4, ty, T]];
    if (far > ix + u * .95) inn.push([far, ty, T], [C.lerp(far, ix + u * .6, .5), ty, T]);
    stroke('sign', [[spline(inn.concat([q(.6, -1.05, .014)])), A, .36], [spline([q(.6, -1.05, .014), q(.41, -1.03, .02), q(.275, -.92, .034), q(.185, -.70, .062), q(.095, -.38, .088), q(0, 0, .098), q(-.095, .38, .088), q(-.185, .70, .062), q(-.275, .92, .034), q(-.41, 1.03, .02), q(-.6, 1.05, .014)]), A, .64]]);
    p = []; for (i = 0; i <= 200; i++) { x = i / 200 * (W + 40) - 20; p.push([x, Y3(bell((x - gx) / gu)), T]); }
    stroke('hill', [[spline([q(-.6, 1.05, .014), [Math.min(m * .72, ix - u * .72), iy + u * 1.24, T], [m * .46, C.lerp(iy + u, gb, .42), T], [m * .3, C.lerp(iy + u, gb, .78), T], [-30, gb - 2, T]]), A, .3], [p, A, .7]]);
    p = []; for (i = 260; i >= 0; i--) p.push([i / 260 * (W + 8) - 4, Y4(wave(i / 260 * 12)), T]); stroke('sea', [[p, A, 1]]);
    /* round the copied cells: in from the left edge, and out by it again */
    var yt = cellY(sh.r0), yb = cellY(sh.r0 + 7), xr = cellX(3);
    stroke('pick', [[bend([[-20, yt], [xr, yt], [xr, yb], [-20, yb]]), V, 1]]);
    p = []; for (i = 0; i <= 160; i++) { x = i / 160 * (W + 40) - 20; p.push([x, Y5(model((x - dx0) / dx1)), T]); } stroke('cool', [[p, V, 1]]);
    /* round the page, then down on to the empty sheet to be the caret again */
    var f = P.f, fb = f.y + f.h, fr = f.x + f.w, c = P.c, cross = Y[7];
    stroke('page', [[line([W + 30, fb], [fr, fb]), A, .22], [bend([[fr, fb], [fr, f.y], [f.x, f.y], [f.x, fb], [fr + T / 2, fb]]), A, .78]]);
    p = spline([[fr - T * .5, fb, T], [C.lerp(fr, c.x, .4), fb + (cross - fb) * .28, T], [C.lerp(fr, c.x, .86), C.lerp(fb, c.y, .5), T], [c.x, C.lerp(fb, c.y, .82), T], [c.x, c.y, T]]);
    p2 = p.findIndex(function (z) { return z[1] >= cross; }); if (p2 < 2) p2 = 2; if (p2 > p.length - 2) p2 = p.length - 2;
    stroke('tail', [[p.slice(0, p2 + 1), A, .3], [p.slice(p2), V, .35], [line([c.x, c.y], [c.x, c.y + c.h], Math.max(T, c.h * .045)), V, .35]]);
    Object.keys(strokes).forEach(function (n) { ink(n, strokes[n].p); });
  }

  /* ---------------------------------------------------------- layout */
  var dots = data.map(function (d, i) { var b = document.createElement('button'); b.className = 'h sun'; b.setAttribute('aria-label', 'Reading ' + (i + 1)); $('m').append(b); return b; });
  nums = data.map(function () { var n = document.createElement('span'); $('nums').append(n); return n; });
  var sheets = [].slice.call(document.querySelectorAll('.page'));
  C.tex($('rest'), R`\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}`, true); C.tex($('hi'), R`\infty`); C.tex($('lo'), R`-\infty`);
  $('rest').setAttribute('role', 'img'); $('rest').setAttribute('aria-label', 'The integral of e to the minus x squared equals the square root of pi');
  var atoms = [].slice.call($('rest').querySelectorAll('.mroot > .matom:not(.mbigi)'));
  (function () { var d = []; for (var i = 0; i <= 120; i++) d.push([6 + i * 1.56, 45 - Math.sin(i / 5) * Math.exp(-i / 40) * 40]); $('pw').querySelector('path').setAttribute('d', C.pathOf(d) + 'M6 4V86M6 45H196'); })();
  (function () { var d = []; for (var i = 0; i <= 120; i++) { var a = i / 120 * Math.PI, r = Math.cos(3 * a) * 40; d.push([49 + r * Math.cos(a), 48 - r * Math.sin(a)]); } $('rose2').setAttribute('d', C.pathOf(d)); })();
  /* other people's equations, far off in the dark: [tex, x, y, size] */
  var GH = [[R`\sum_{n=1}^{\infty}\frac{1}{n^2}=\frac{\pi^2}{6}`, .50, .17, 4.2], [R`\nabla\times\mathbf{B}=\mu_0\mathbf{J}+\mu_0\varepsilon_0\frac{\partial\mathbf{E}}{\partial t}`, .40, 1.27, 3.5], [R`e^{i\pi}+1=0`, .80, .24, 4.2], [R`\hat{H}\psi=E\psi`, .025, .30, 3], [R`\oint_C \mathbf{F}\cdot d\mathbf{r}`, .85, 1.0, 4.6], [R`\zeta(s)=\prod_p\frac{1}{1-p^{-s}}`, .10, 1.24, 3.2], [R`f(x)=\frac{1}{\sigma\sqrt{2\pi}}\,e^{-\frac{(x-\mu)^2}{2\sigma^2}}`, .80, 1.93, 1.9], [R`\lim_{n\to\infty}\left(1+\frac{1}{n}\right)^{n}=e`, .07, 2.02, 3.2]];
  GH.forEach(function (g) { var e = document.createElement('div'); e.className = 'math ghost'; e.style.position = 'absolute'; $('ghosts').append(e); C.tex(e, g[0], true); });

  function tell() {
    function sea(k, x) { var v = x / W * 12; return k ? wz + k * H * .062 - Math.sin(om * v + k * .5) * Math.exp(-v / (dec * (1 + (k - 1) * .12))) * wa * Math.pow(.86, k) * (.1 + .9 * swell) : Y4(wave(v)); }
    Land.onLayout({ W: W, H: H, Y: Y, ph: ph, m: m, P: P, gb: gb, row: row, top: H1top, leafs: leafs, hill: function (x) { return Y3(bell((x - gx) / gu)); }, sea: sea, slope: function (k, x) { return Math.atan2(sea(k, x + 12) - sea(k, x - 12), 24) * 57.3 * .7; } });
  }

  function text(id, x, y, w, size) { var e = $(id), h = e.querySelector('h2'); e.style.width = w + 'px'; if (h) h.style.fontSize = size + 'px'; put(e, x, y); return e; }
  function layout() {
    W = document.documentElement.clientWidth; ph = W <= 760; H = Math.max(ph ? 700 : 650, innerHeight); m = parseFloat(getComputedStyle($('foot')).left);
    var full = W - 2 * m;
    Y[2] = H * (ph ? .97 : .95);
    Y[3] = Y[2] + H * (ph ? 1.13 : 1.31);
    Y[4] = Y[3] + H * 1.21;
    Y[5] = Y[4] + H * 1.48;
    Y[6] = Y[5] + H * (ph ? 2.18 : 1.94);
    Y[7] = Y[6] + H * (ph ? 1.48 : 1.32);
    wall(); flight();
    /* the sign */
    P = { u: H * (ph ? .33 : .43), ix: W * (ph ? .24 : .235), iy: Y[2] + H * (ph ? .45 : .60) };
    var r = $('rest'), a = P.ix + P.u * .3 + (ph ? 0 : W * .03), z;
    put(r, 0, 0, 100); z = 100 * Math.min((W - m - a) / r.offsetWidth, 1.9); r.style.fontSize = z + 'px'; put(r, a, P.iy - r.offsetHeight / 2);
    put($('hi'), P.ix + P.u * .33, P.iy - P.u * .86, z * .78); put($('lo'), P.ix + P.u * .02, P.iy + P.u * .66, z * .78);
    text('t2', ph ? m : W * .48, ph ? P.iy + P.u * 1.14 : P.iy + H * .27, ph ? full : W * .4, ph ? Math.min(34, W * .085) : C.clamp(W * .041, 34, 80));
    [].forEach.call($('ghosts').children, function (e, i) { var g = GH[i]; put(e, g[1] * W, Y[2] + g[2] * H, g[3] * W / 100 * (ph ? 1.5 : 1)); e.style.display = ph && (i % 2 || !i) ? 'none' : ''; });
    /* the hills */
    gx = W * (ph ? .5 : .62); gu = W / (ph ? 5.4 : 7.6); gb = Y[3] + H * .96; ga = H * (ph ? .48 : .68);
    text('t3', m, Y[3] + H * (ph ? .02 : .16), ph ? full : W * .34, ph ? Math.min(46, W * .118) : C.clamp(W * .066, 46, 128));
    /* the sea */
    wz = Y[4] + H * (ph ? .86 : .80); wa = H * (ph ? .3 : .40);
    text('t4', ph ? m : W * .5, Y[4] + H * (ph ? .14 : .24), ph ? full : W * .44, ph ? Math.min(44, W * .108) : C.clamp(W * .062, 44, 120));
    /* the sheet of cells, then the chart the copied ones turn into */
    sh = { w: ph ? W * .245 : C.clamp(W * .104, 96, 190), h: ph ? C.clamp(H * .047, 32, 40) : C.clamp(H * .058, 36, 62), f: ph ? 16 : C.clamp(W * .0148, 16, 28), x: ph ? 34 : Math.round(m * .72), y: Y[5] + H * .0, r0: 4 };
    if (ph) sh.r0 = Math.ceil(H * .46 / sh.h); sh.h = Math.round(sh.h); sh.w = Math.round(sh.w);
    text('t5', ph ? m : cellX(3) + sh.w * .9, ph ? Y[5] + sh.h * 1.9 : cellY(sh.r0) + sh.h * .5, ph ? full : W - m - cellX(3) - sh.w * .9, ph ? Math.min(44, W * .112) : C.clamp(W * .064, 44, 140));
    dx0 = W * (ph ? .12 : .1); dx1 = (W * (ph ? .86 : .92) - dx0) / 10; dy0 = Y[5] + H * (ph ? 1.98 : 1.80); dk = H * (ph ? .56 : .64) / 60;
    sheet(); $('sel').innerHTML = ''; [['t (min)', 'T (°C)']].concat(data).forEach(function (d, i) { d.forEach(function (v, c) { var e = document.createElement('span'); e.textContent = v; if (i && c) e.className = 'live'; px(e, { left: cellX(1 + c), top: cellY(sh.r0 + i), width: sh.w, height: sh.h, lineHeight: sh.h * 1.04 + 'px', fontSize: sh.f, padding: '0 ' + sh.f * .6 + 'px', textAlign: i ? 'right' : 'left' }); $('sel').append(e); }); });
    nums.forEach(function (n) { n.style.fontSize = sh.f + 'px'; });
    var tb = $('table'); tb.style.fontSize = (ph ? 17 : C.clamp(W * .0168, 18, 32)) + 'px'; put(tb, W - m - tb.offsetWidth, Y[5] + H * (ph ? 1.2 : 1.1)); put($('v5'), ph ? m : W * .36, Y[5] + H * (ph ? 1.12 : 1.13), ph ? 22 : C.clamp(W * .026, 24, 50));
    /* the pages, deep down where the layers are darkest */
    var portraitPDF = !ph && H > W;
    var fw = ph ? Math.min(W * .60, H * .46) : portraitPDF ? W * .43 : Math.min(W * .30, H * .60), fh = fw * 1.38;
    P.pages = ph ? [[W * .02, H * .66, 0, -6, .1], [W * .62, H * .61, 0, 7, .35], [W * .70, H * 1.12, 0, 4, .5], [-W * .16, H * 1.18, 0, 5, .65], [(W - fw) / 2, H * .74, 0, 0, .8]]
      : portraitPDF ? [[W * .57, H * .07, 0, -5, .1], [W * .91, H * .23, 0, 6, .3], [W * .78, H * .71, 0, 4, .5], [W * .10, H * .66, 0, 5, .65], [W * .45, H * .49, 0, 0, .8]]
      : [[W * .40, H * .06, 0, -5, .1], [W * .775, -H * .02, 0, 6, .3], [W * .83, H * .56, 0, 4, .5], [W * .385, H * .73, 0, 5, .65], [W * .575, H * .30, 0, 0, .8]];
    var f = P.pages[4]; P.f = { x: Math.round(f[0]), y: Math.round(Y[6] + f[1]), w: Math.round(fw), h: Math.round(fh) };
    px($('pages'), { top: Y[6] - H * .3, height: Y[7] - Y[6] + H * .3 }); sheets.forEach(function (s, i) { var g = P.pages[i]; px(s, { left: i === 4 ? P.f.x : g[0], top: (i === 4 ? P.f.y - Y[6] : g[1]) + H * .3, width: fw, height: fh, padding: fw * .09, fontSize: fw / 27 }); });
    text('t6', m, Y[6] + H * (ph ? .0 : .12), ph ? full : W * (portraitPDF ? .43 : .32), ph ? Math.min(44, W * .112) : C.clamp(W * .052, 40, 104)); $('log').style.fontSize = (ph ? 12.5 : C.clamp(W * .0104, 13, 20)) + 'px';
    /* the empty sheet, and the ones that are not quite empty */
    var en = $('end'), ey = Y[7] + H * (ph ? .12 : .13); put(en, m, ey);
    P.c = { x: Math.min(W - 14, m + en.offsetWidth + en.offsetHeight * .07), y: ey + en.offsetHeight * .02, h: en.offsetHeight * .98 };
    var t7 = $('t7'); put(t7, m, ey + en.offsetHeight + H * .045); t7.style.width = full + 'px';
    var st = $('starts'), gap = ph ? 16 : W * .016, n = W < 600 ? 2 : W < 1050 ? 3 : 6, cw = (full - gap * (n - 1)) / n, sy = t7.offsetTop + t7.offsetHeight + H * .085; put(st, m, sy); st.style.width = full + 'px';
    [].forEach.call(st.children, function (c, i) { if (c.tagName !== 'A') return; var k = i - 1; px(c, { left: (k % n) * (cw + gap), top: 54 + Math.floor(k / n) * (cw * 1.2 + 62), width: cw }); px(c.firstElementChild, { height: cw * 1.2, fontSize: cw / 27 }); });
    docH = sy + 54 + (6 / n) * (cw * 1.2 + 62) + (ph ? 150 : 110); $('m').style.height = docH + 'px'; $('foot').style.top = docH - (ph ? 112 : 56) + 'px';
    ground(); shape3(); drawRidges(); shape4(); shape5(); route(); place(); cues(); tell();
  }
  function place() {
    var v = $('v3'), w = $('t4');
    put(v, ph ? W / 2 - v.offsetWidth / 2 : Math.min(X3(1.25), W - m * .5 - v.offsetWidth), ph ? gb - ga - H * .1 : Y[3] + H * .3);
    put($('v4'), ph ? m : W * .5, w.offsetTop + w.offsetHeight + H * .03);
  }

  /* ------------------------------------------- what plays, where, how long */
  var ready = false;
  function cues() {
    var old = Pace.clear(), c = {}, s = function (n, at, ms, zone, more) { c[n] = Pace.cue({ name: n, at: at, ms: ms, zone: zone, wait: more && more.wait, after: more && more.after, from: more && more.from, play: function (p) { ink(n, p); if (more && more.play) more.play(p); } }); return c[n]; };
    function on(id, v) { $(id).classList.toggle('in', v); }
    s('run', 24, 1200, [0, H]);
    s('sign', Y[2] - H * .66, 2100, [Y[2] - H * .3, Y[2] + H * 1.1], { after: c.run, from: 1, play: function (p) { on('hi', p > .34); on('lo', p > .8); atoms.forEach(function (a, i) { a.classList.toggle('in', p > .42 + i / atoms.length * .4); }); } });
    s('hill', Y[3] - H * .6, 2500, [Y[2] + H * .9, gb], { after: c.sign, play: function (p) { F.in3.style.opacity = C.smooth((p - .62) / .3); on('k3', p > .94); } });
    Pace.cue({ name: 'rise', at: Y[3] - H * .05, ms: 2000, zone: [gb - H * .1, gb + H * .8], play: function (p) { rise = pull(p); drawRidges(); } });
    Pace.cue({ name: 'swell', at: Y[4] - H * .25, ms: 2600, zone: [wz - wa, wz + H * .9], play: function (p) { swell = pull(p); drawSeas(); } });
    s('sea', Y[4] - H * .18, 2500, [wz - wa, wz + wa], { after: c.hill, play: function (p) { on('k4', p > .95); } });
    s('pick', cellY(sh.r0) - H * .62, 1500, [cellY(sh.r0) - 20, cellY(sh.r0 + 7) + 20], { after: c.sea, play: function (p) { F.sel.style.opacity = C.smooth((p - .55) / .4); } });
    Pace.cue({ name: 'strata', at: Y[5] + H * (ph ? .66 : .42), ms: 2200, zone: [Y[5] + H, Y[6]], play: function (p) { seenStrata = p; drawStrata(p); drawDeeps(p); } });
    var fall = Pace.cue({ name: 'nums', at: Y[5] + H * (ph ? .74 : .5), ms: 2000, zone: [cellY(sh.r0), dy0], after: c.pick, from: .9, play: flyNums });
    s('cool', Y[5] + H * (ph ? .74 : .5), 2000, [Y[5] + H, dy0], { after: c.pick, from: .9, wait: 1100 });
    Pace.cue({ name: 'pages', at: Y[6] - H * .5, ms: 2900, zone: [Y[6] - H * .1, Y[7]], play: drawPages });
    s('page', P.f.y - H * .6, 2100, [P.f.y - 20, P.f.y + P.f.h + 20], { after: c.cool, wait: 1500 });
    s('tail', Y[7] - H * .42, 2000, [P.f.y + P.f.h, P.c.y + P.c.h], { after: c.page, wait: 250 });
    Pace.cue({ name: 'letters', at: Y[7] - H * .42, ms: 1900, zone: [P.f.y + P.f.h * .8, P.c.y + P.c.h], play: function (p) { if (Land.enders) Land.enders(p); } });
    Pace.cue({ name: 'starts', at: $('starts').offsetTop - H * .86, ms: 1300, zone: [$('starts').offsetTop, docH], play: function (p) { [].forEach.call($('starts').children, function (c, i) { var t = C.clamp(p * 1.8 - i * .13, 0, 1), e = 1 - Math.pow(1 - t, 3); c.style.setProperty('--up', ((1 - e) * 90).toFixed(1) + 'px'); c.style.opacity = C.smooth(t / .5); }); } });
    Pace.restore(old); ready = true;
  }
  document.body.classList.add('flow-ready');
  layout();
  function redraw() { route(); place(); Land.onDraw(); }
  function set3(v) { lim = C.clamp(v, .1, 2.6); shape3(); place(); }
  function set4(o, d) { om = C.clamp(o, .65, 4.5); dec = C.clamp(d, .6, 30); shape4(); redraw(); }
  function set5(i, v) { data[i][1] = C.clamp(v, 24, 84); fit(); shape5(); redraw(); }
  C.drag($('k3'), function (x) { set3((x - gx) / gu); }, function (d) { set3(lim + d * .1); });
  C.drag($('k4'), function (x, y) { var xp = C.clamp(x / W * 12, .35, 2.4), a = C.clamp((wz - y - scrollY) / wa, .12, .95); set4(Math.PI / 2 / xp, -xp / Math.log(a)); }, function (dx, dy) { set4(om - dx * .1, dec - dy * .5); });
  dots.forEach(function (b, i) { C.drag(b, function (x, y) { set5(i, 20 + (dy0 - y - scrollY) / dk); }, function (dx, dy) { set5(i, data[i][1] - dy); }); });
  document.addEventListener('pointerdown', function (e) { if (e.target.classList.contains('h')) document.body.classList.add('used'); });
  // Returning readers can resume the most recently edited local document.
  PT.home.recent(1).then(function (docs) {
    if (!docs.length) return;
    var link = document.querySelector('#t1 .go');
    link.href = docs[0].href;
    link.textContent = 'Continue "' + docs[0].title + '"';
    link.title = link.textContent;
  });

  // Show a single shortcut between the two full-size editor links.
  var quick = $('quick'), intro = $('t1'), finish = $('end');
  var protectedItems = document.querySelectorAll('.t, .h, #v3, #v4, #v5, #table, #rest');
  function shortcut() {
    var visible = intro.getBoundingClientRect().bottom < 0 &&
      finish.getBoundingClientRect().top > innerHeight;
    if (visible) {
      // Leave text, equations and drag targets unobstructed near the upper edge.
      visible = !Array.prototype.some.call(protectedItems, function (item) {
        var r = item.getBoundingClientRect();
        return r.right > W - (ph ? 175 : m + 192) && r.top < 76 && r.bottom > 6;
      });
    }
    quick.hidden = !visible && document.activeElement !== quick;
  }
  addEventListener('scroll', shortcut, { passive: true });
  addEventListener('resize', shortcut);
  quick.addEventListener('blur', shortcut);
  shortcut();
  var lw = innerWidth; addEventListener('resize', function () { if (ph && innerWidth === lw) return; lw = innerWidth; layout(); land(1); Pace.wake(); });
  if (C.reduce) { land(1); }
  else { var t0 = performance.now(); (function run(n) { var t = C.clamp(.14 + Math.max(0, n - t0) / 2200, 0, 1); land(t); if (t < 1) requestAnimationFrame(run); })(t0); }
  Pace.wake();
});
