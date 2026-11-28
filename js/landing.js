/* PaperTeX — the home page's behaviour.

   The page is one fixed stage (index.html, css/landing.css) and it does not
   scroll. There are three kinds of place:

     'open'   the opening. Pull the handle along its arc to the end: the ball
              flies out of the ring to the middle of the screen and the map
              grows round it (bloom).
     'hub'    the map: a compass with five ways 72 degrees apart. Four lead
              to rooms, the fifth to the editor. The ball keeps going round
              it as a satellite.
     a room   'eq', 'ch', 'da', 'pdf': a page in focus, with marks on it that
              open the LaTeX behind that spot.

   The map and the rooms lie on one plane; a room sits off in its arrow's
   direction. A move between places slides the plane, and the head of the
   arrow you took flies ahead of it (dart) and lands as the bracket of the
   place you reach; the loose arrow parts round the map (the props) turn
   to the way you aim at and fly after it. Motion made by script uses the
   Web Animations API (element.animate). This file
   keeps where you are in custom properties on .stage, which the stylesheet
   turns into all the movement:
     --p        the opening's handle, 0 at the start of the arc, 1 at its end
     --cx --cy  where the window is on the plane (0 0 is the map)
     --px --py  a small lean towards the arrow under the pointer

   No libraries. Nothing here is needed to reach the editor: every link on
   the page is a plain link. */
(function () {
  'use strict';
  var REDUCE = false;
  try { REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }

  var stage = $('.stage');
  if (!stage) return;
  var open = $('#open'), rooms = $$('.room'), view = '', busy = false;
  function set(name, v) { stage.style.setProperty(name, v); }
  /* a direction given in degrees, anticlockwise from the right, as screen x and y */
  function vec(deg) { var r = deg * Math.PI / 180; return { x: Math.cos(r), y: -Math.sin(r) }; }
  /* a sound (js/sound.js); RS is one from a room's page as it plays, which
     with reduced motion all happens at once, so stays quiet */
  function S(name, arg) { if (window.PT && PT.sound) PT.sound.play(name, arg); }
  function RS(name, arg) { if (!REDUCE) S(name, arg); }

  /* ---- the figures drawn by script: the function plot, the polar rose,
     and the data chart with its fitted curve ---- */
  (function () {
    var w = '', e = '', e2 = '';
    for (var i = 0; i <= 235; i++) {
      var x = i / 235 * 12, px = 30 + i * 2, env = Math.exp(-x / 4);
      w += (i ? 'L' : 'M') + px + ' ' + (100 - Math.sin(2 * x) * env * 80).toFixed(1);
      e += (i ? 'L' : 'M') + px + ' ' + (100 - env * 80).toFixed(1);
      e2 += (i ? 'L' : 'M') + px + ' ' + (100 + env * 80).toFixed(1);
    }
    $('#wave').setAttribute('d', w);
    $('#env').setAttribute('d', e + e2);
    var r = '';
    for (var k = 0; k <= 180; k++) {
      var th = Math.PI * k / 180, rr = 36 * Math.cos(3 * th);
      r += (k ? 'L' : 'M') + (rr * Math.cos(th)).toFixed(2) + ' ' + (-rr * Math.sin(th)).toFixed(2);
    }
    $('#rose').setAttribute('d', r);
  })();
  var DATA = [[0, 80], [2, 67], [4, 57], [6, 48], [8, 43], [10, 37]];
  function model(t, tau) { return 20 + 60 * Math.exp(-t / tau); }
  function rms(tau) { var s = 0; DATA.forEach(function (p) { var d = p[1] - model(p[0], tau); s += d * d; }); return Math.sqrt(s / DATA.length); }
  function DX(t) { return 24 + t * 26.8; }
  function DY(T) { return 172 - (T - 20) * 2.34; }
  (function () {
    var pts = $('#pts'), NSv = 'http://www.w3.org/2000/svg';
    DATA.forEach(function (p) {
      var c = document.createElementNS(NSv, 'circle');
      c.setAttribute('class', 'pt'); c.setAttribute('r', 4.5);
      c.setAttribute('cx', DX(p[0]).toFixed(1)); c.setAttribute('cy', DY(p[1]).toFixed(1));
      pts.appendChild(c);
    });
    var d = '';
    for (var t = 0; t <= 10.001; t += 0.25) d += (t ? 'L' : 'M') + DX(t).toFixed(1) + ' ' + DY(model(t, 8)).toFixed(1);
    $('#fit').setAttribute('d', d);
  })();

  /* ---- what happens on the page in each room ----
     Arriving in a room plays its page once: the equation is typed into
     its slots, the curve draws itself, the table is pasted, the PDF prints.
     Each step reveals one thing, so there is one thing to look at at a
     time. Leaving puts the page back, ready to play again. With reduced
     motion the page is simply shown finished. */
  var timers = [], loops = [];
  function later(ms, fn) { timers.push(setTimeout(fn, REDUCE ? 0 : ms)); }
  function cancelPlays() {
    timers.forEach(clearTimeout); timers = [];
    loops.forEach(cancelAnimationFrame); loops = [];
  }
  function reveal(room, k) { $$('[data-k="' + k + '"]', room).forEach(function (n) { n.classList.add('on'); }); }
  function press(room, text) {
    var box = $('.typed__keys', room);
    if (!box) return;
    $$('kbd', box).forEach(function (n) { n.classList.add('old'); });
    var kb = document.createElement('kbd'); kb.textContent = text; box.appendChild(kb);
    RS('key');
    while (box.children.length > 4) box.removeChild(box.firstChild);
  }
  /* a path drawn from its start, with an optional pen riding its tip */
  function stroke(path, ms, pen) {
    var L = 0;
    try { L = path.getTotalLength(); } catch (e) { L = 0; }
    if (!L) return;
    path.style.strokeDasharray = L; path.style.strokeDashoffset = L;
    if (pen) pen.classList.add('on');
    var t0 = performance.now();
    function finish() { path.style.strokeDashoffset = 0; if (pen) pen.classList.remove('on'); }
    if (REDUCE) { finish(); return; }
    (function step(now) {
      var u = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - u, 2);
      path.style.strokeDashoffset = L * (1 - e);
      if (pen) { var p = path.getPointAtLength(L * e); pen.setAttribute('cx', p.x.toFixed(1)); pen.setAttribute('cy', p.y.toFixed(1)); }
      if (u < 1) loops.push(requestAnimationFrame(step)); else finish();
    })(t0);
    /* a tab in the background runs no frames: draw it anyway */
    timers.push(setTimeout(finish, ms + 300));
  }
  function count(el, from, to, ms, digits) {
    var t0 = performance.now();
    function put(v) { el.textContent = v.toFixed(digits); }
    if (REDUCE) { put(to); return; }
    (function step(now) {
      var u = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - u, 3);
      put(from + (to - from) * e);
      if (u < 1) loops.push(requestAnimationFrame(step));
    })(t0);
    timers.push(setTimeout(function () { put(to); }, ms + 300));
  }
  /* back to the start: everything still to come is hidden */
  function prep(room) {
    room.classList.add('pre');
    $$('[data-k]', room).forEach(function (n) { n.classList.remove('on'); });
    $$('.slot', room).forEach(function (n) { n.classList.remove('wait'); });
    $$('.typed__keys', room).forEach(function (n) { n.textContent = ''; });
    $$('path.cv, .rose', room).forEach(function (p) { p.style.strokeDasharray = ''; p.style.strokeDashoffset = ''; });
    $$('.pt, .bar, .pie, #env', room).forEach(function (n) { n.classList.remove('on'); });
    var fx = $('.fx', room); if (fx) { $('.fx__in', fx).textContent = ''; fx.classList.remove('done'); }
    var st = $('.pdfstate', room); if (st) { st.textContent = 'Running pdflatex…'; room.style.setProperty('--prog', 0); }
    $$('path.cv', room).forEach(function (p) {
      var L = 0; try { L = p.getTotalLength(); } catch (e) { L = 0; }
      if (L) { p.style.strokeDasharray = L; p.style.strokeDashoffset = L; }
    });
  }
  function finished(room) {
    later(350, function () {
      room.classList.remove('pre');
      if (room.classList.contains('on')) RS('done');
      var h = $('.hot', room);
      if (h && room.classList.contains('on')) h.setAttribute('aria-expanded', 'true');
    });
  }
  var PLAYS = {
    eq: function (room) {
      var t = 350;
      [['int', 1], ['-inf ↵', 2], ['inf ↵', 3], ['e^-x^2', 4], ['dx = sqrt pi', 5]].forEach(function (s, i) {
        later(t, function () { press(room, s[0]); });
        later(t + 420, function () {
          reveal(room, s[1]); RS('blip', s[1]);
          if (s[1] === 1) $$('.slot', room).forEach(function (n) { n.classList.add('wait'); });
        });
        t += i === 4 ? 1100 : 820;
      });
      later(t, function () { press(room, 'matrix'); });
      later(t + 450, function () { reveal(room, 6); RS('blip', 6); });
      later(t + 900, function () { finished(room); });
    },
    ch: function (room) {
      var text = 'sin 2x * e^(-x/4)', inEl = $('.fx__in', room);
      text.split('').forEach(function (c, i) { later(300 + i * 55, function () { inEl.textContent = text.slice(0, i + 1); RS('key'); }); });
      var t = 300 + text.length * 55;
      later(t, function () { $('.fx', room).classList.add('done'); press(room, '↵'); });
      later(t + 200, function () { stroke($('#wave'), 1900, $('#pen')); });
      later(t + 1700, function () { $('#env').classList.add('on'); });
      later(t + 2200, function () { reveal(room, 2); RS('blip', 1); });
      later(t + 2700, function () { reveal(room, 3); RS('blip', 2); $$('.pie', room).forEach(function (n) { n.classList.add('on'); }); });
      later(t + 3300, function () { reveal(room, 4); RS('blip', 3); $$('.bar', room).forEach(function (n) { n.classList.add('on'); }); });
      later(t + 3900, function () { reveal(room, 5); RS('blip', 4); stroke($('#rose'), 1100); });
      later(t + 5100, function () { finished(room); });
    },
    da: function (room) {
      var rows = $$('tbody tr', room), pts = $$('.pt', room);
      rows.forEach(function (r, i) {
        later(350 + i * 200, function () { r.classList.add('on'); if (pts[i]) pts[i].classList.add('on'); RS('blip', i); });
      });
      var t = 350 + rows.length * 200 + 250;
      later(t, function () {
        reveal(room, 3);
        stroke($('#fit'), 1500);
        count($('.n-tau', room), 4, 8, 1500, 0);
        count($('.n-rms', room), rms(4), rms(8), 1500, 1);
      });
      later(t + 1800, function () { finished(room); });
    },
    pdf: function (room) {
      var st = $('.pdfstate', room), t0 = performance.now();
      /* the clock reads 1 s at one second, and the page is done at 1.9 */
      later(1300, function () { st.textContent = 'Running pdflatex… 1 s'; });
      later(300, function () { room.style.setProperty('--prog', 1); });
      later(2100, function () { st.textContent = '137 kB · made in 1.9 s'; });
      $$('.print', room).forEach(function (p, i) { later(2200 + i * 230, function () { p.classList.add('on'); RS('blip', i); }); });
      later(2200 + $$('.print', room).length * 230 + 200, function () { finished(room); });
    }
  };
  function play(room) {
    var fn = PLAYS[room.dataset.r];
    if (!fn) return;
    cancelPlays();
    prep(room);
    /* after the slide has brought the room in */
    later(750, function () { fn(room); });
  }
  /* ---- the background: a title page, then a copy of every sheet ----
     The copies are taken once the maths is typeset (js/landing-tex.js),
     and the rooms are set back to their start only after that, so the
     background shows the finished pages. */
  var typeset = window.PT && PT.landingTex ? PT.landingTex.ready : Promise.resolve();
  typeset.catch(function () {}).then(function () {
    copyPages();
    $$('.room').forEach(function (r) { if (PLAYS[r.dataset.r] && !r.classList.contains('on')) prep(r); });
  });
  function copyPages() {
    var far = $('#far');
    var tp = document.createElement('div');
    tp.className = 'sheet title-pg';
    var b = document.createElement('b'); b.textContent = 'Write the paper, not the code.';
    var s = document.createElement('span'); s.textContent = 'PaperTeX';
    tp.appendChild(b); tp.appendChild(s); far.appendChild(tp);
    $$('.room .sheet').forEach(function (sheet) {
      var c = sheet.cloneNode(true);
      c.removeAttribute('aria-label');
      $$('.hot, .code, .typed, .pen', c).forEach(function (n) { n.remove(); });
      $$('[data-k]', c).forEach(function (n) { n.removeAttribute('data-k'); });
      $$('[id]', c).forEach(function (n) { n.removeAttribute('id'); });
      far.appendChild(c);
    });
    var blank = document.createElement('div'); blank.className = 'sheet'; far.appendChild(blank);
  }

  /* ---- put every room and way in its direction ---- */
  var where = { hub: { x: 0, y: 0 } };
  rooms.forEach(function (r) {
    if (r.dataset.a === undefined) return;
    var a = +r.dataset.a, v = vec(a);
    where[r.dataset.r] = v;
    r.style.setProperty('--x', v.x.toFixed(4)); r.style.setProperty('--y', v.y.toFixed(4));
    /* its way back points at the map */
    r.style.setProperty('--rot', (-(a + 180)) + 'deg');
  });
  where.go = vec(0);
  var hub = $('.hub'), dirs = $$('.dir');

  /* ---- a way's disc (css/landing.css "a way") ----
     Drawn in its SVG's own units, 150 across, the centre at 0 0. The arc,
     the ticks, the orbit and the head turn with the way (.n-rot); the disc
     and its picture stay upright. A back button is the same disc with a
     picture of the map. */
  var GLYPH = {
    eq: '<text class="g-int" x="-17" y="13">\u222B</text><rect class="g-slot" x="2" y="-13" width="13" height="15"/>',
    ch: '<path class="g-ax" d="M-22 -17V15H24"/><path class="g-line" pathLength="1" d="M-19 0C-14 -18 -8 -18 -3 0S8 18 13 0S20 -10 23 -8"/>',
    da: '<path class="g-ax" d="M-22 -17V15H24"/><path class="g-line" pathLength="1" d="M-18 -13C-9 3 3 9 22 11"/><circle class="g-pt" cx="-16" cy="-9" r="3.3"/><circle class="g-pt" cx="-5" cy="1" r="3.3"/><circle class="g-pt" cx="7" cy="8" r="3.3"/><circle class="g-pt" cx="19" cy="9" r="3.3"/>',
    pdf: '<rect class="g-page" x="-14" y="-19" width="28" height="38"/><path class="g-fold" d="M5 -19H14V-10Z"/><path class="g-lines" pathLength="1" d="M-9 -9H3M-9 -2H9M-9 5H9M-9 12H2"/>',
    go: '<path class="g-lines" pathLength="1" d="M-19 -10H17M-19 -1H19M-19 8H3"/><rect class="g-caret" x="6" y="1" width="3" height="14"/>',
    hub: '<circle class="g-ring" r="15"/><path class="g-arc" d="M-15 0A15 15 0 0 1 0 -15"/><circle class="g-core" r="5"/>'
  };
  function dpt(a, r) { var v = vec(a); return (v.x * r).toFixed(1) + ' ' + (v.y * r).toFixed(1); }
  var TICKS = '';
  for (var ta = 80; ta <= 280; ta += 20) TICKS += 'M' + dpt(ta, 55) + 'L' + dpt(ta, ta % 60 ? 59 : 62);
  $$('.node').forEach(function (n) {
    var own = n.closest('.dir'), kind = own ? own.dataset.to : 'hub';
    n.innerHTML = '<g class="n-rot"><circle class="n-orbit" r="66"/><path class="n-ticks" d="' + TICKS + '"/>' +
      '<path class="n-arc" pathLength="1" d="M' + dpt(-62, 50) + 'A50 50 0 0 0 ' + dpt(62, 50) + '"/>' +
      '<path class="n-echo" d="M45 -12L57 0L45 12"/><path class="n-head" d="M56 -15L70 0L56 15"/></g>' +
      '<circle class="n-ring" r="45"/><circle class="n-disc" r="40"/><g class="n-glyph">' + (GLYPH[kind] || '') + '</g>';
  });

  /* ---- the compass on the map ----
     Drawn in the SVG's own units: 600 across, the centre at 0 0. From the
     middle out: a grey disc behind the words (the opening's panel, made
     round), a thin ring and a slow toothed rim, the yellow bracket bent
     into an arc, a scale of degrees, and the dotted orbit the five ways sit
     on. On the orbit runs the opening's ball, which never stops (the
     satellite): it drifts round on its own and runs to the way you point
     at. */
  var rays = $('#rays'), NS = 'http://www.w3.org/2000/svg', rayOf = {}, notchOf = {};
  function shape(tag, cls, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    if (cls) n.setAttribute('class', cls);
    for (var key in attrs) n.setAttribute(key, attrs[key]);
    (parent || rays).appendChild(n); return n;
  }
  function pt(a, r) { var v = vec(a); return (v.x * r).toFixed(1) + ' ' + (v.y * r).toFixed(1); }
  var ORB = 273;
  var orbit = shape('circle', 'c-orbit', { r: ORB });
  var ticks = shape('g', 'c-scale', {});
  for (var s = 0; s < 360; s += 6) shape('path', s % 18 ? '' : 'maj', { d: 'M' + pt(s, s % 18 ? 203 : 198) + 'L' + pt(s, 209) }, ticks);
  shape('circle', 'c-disc', { r: 158 });
  shape('circle', 'c-wave', { r: 172 });
  shape('circle', 'rose', { r: 172, pathLength: 1 });
  shape('circle', 'rose-teeth', { r: 181 });
  /* the bracket: an arc with a leg turned in at its leading end, like the
     opening's corner bracket bent round the disc */
  var brk = shape('g', 'c-brk', {});
  shape('path', 'c-brk__arc', { d: 'M' + pt(-30, 166) + 'A166 166 0 0 0 ' + pt(30, 166) + 'L' + pt(30, 140), pathLength: 1 }, brk);
  dirs.forEach(function (d, n) {
    var a = +d.dataset.a, v = vec(a);
    d.style.setProperty('--n', n);
    d.style.setProperty('--x', v.x.toFixed(4)); d.style.setProperty('--y', v.y.toFixed(4));
    d.style.setProperty('--rot', (-a) + 'deg');
    /* a notch on the ring at this bearing, and the ray out to the node */
    notchOf[d.dataset.to] = shape('path', 'notch', { d: 'M' + pt(a, 160) + 'L' + pt(a, 181) });
    rayOf[d.dataset.to] = shape('line', 'ray', { x1: (v.x * 213).toFixed(1), y1: (v.y * 213).toFixed(1), x2: (v.x * 226).toFixed(1), y2: (v.y * 226).toFixed(1) });
  });
  var tails = [0, 1, 2].map(function (i) { return shape('circle', 'sat-tail sat-tail--' + i, { r: ORB }); });
  var sat = shape('g', 'sat', {});
  shape('circle', 'sat__glow', { r: 12 }, sat); shape('circle', 'sat__core', { r: 4.5 }, sat);

  /* the orbit runs through the nodes, wherever the stylesheet put them */
  function measure() {
    var box = rays.getBoundingClientRect(), d = $('.dir[data-to="eq"]');
    if (!box.width || !d || !hub.offsetWidth) return;
    var dx = d.offsetLeft + d.offsetWidth / 2 - hub.offsetWidth / 2, dy = d.offsetTop + d.offsetHeight / 2 - hub.offsetHeight / 2;
    ORB = Math.round(Math.sqrt(dx * dx + dy * dy) / (box.width / 600));
    orbit.setAttribute('r', ORB);
  }
  measure();
  window.addEventListener('resize', measure);

  /* the satellite: an angle (anticlockwise from the right, as everywhere
     here), a radius, and a spring that pulls it to the way aimed at */
  var satA = 0, satV = 0, satR = ORB, satTo = null, satOn = false, satRaf = 0, satT = 0, satPrev = 0, spiral = null;
  function satDraw(v) {
    sat.setAttribute('transform', 'rotate(' + (-satA).toFixed(2) + ') translate(' + satR.toFixed(1) + ' 0)');
    /* the tail is as long as the satellite is fast, and trails behind it */
    var len = Math.min(70, Math.abs(v) * .32), C = 2 * Math.PI * satR;
    tails.forEach(function (c, i) {
      var l = len * [.3, .62, 1][i];
      c.setAttribute('r', satR.toFixed(1));
      c.setAttribute('stroke-dasharray', l < 2 ? '0 ' + C.toFixed(0) : (l / 360 * C).toFixed(1) + ' ' + C.toFixed(0));
      c.setAttribute('transform', 'rotate(' + (v >= 0 ? -satA : -satA - l).toFixed(2) + ')');
    });
  }
  function satStep(now) {
    satRaf = 0;
    if (!satOn) return;
    var dt = Math.min(.05, Math.max(.001, (now - satT) / 1000)); satT = now;
    satPrev = satA;
    if (spiral) {
      /* out of the middle and onto the orbit, a little more than half a turn */
      var u = Math.max(0, Math.min(1, (now - spiral) / 1000)), e = 1 - Math.pow(1 - u, 3);
      satA = -200 + 200 * e; satR = ORB * (1 - Math.pow(1 - u, 4));
      if (u >= 1) { spiral = null; satV = 0; }
    } else if (satTo === null) {
      satV += (12 - satV) * Math.min(1, dt * 1.5);
      satA += satV * dt; satR = ORB;
    } else {
      var diff = ((satTo - satA) % 360 + 540) % 360 - 180;
      satV += (diff * 95 - satV * 15) * dt;
      satA += satV * dt; satR = ORB;
    }
    satA = ((satA % 360) + 360) % 360;
    var dv = ((satA - satPrev) % 360 + 540) % 360 - 180;
    satDraw(dv / dt);
    satRaf = requestAnimationFrame(satStep);
  }
  function satStart(fromMiddle, at) {
    satOn = true; rays.classList.add('sat-on');
    if (fromMiddle && !REDUCE) { spiral = performance.now(); satR = 0; satA = -200; }
    else { spiral = null; satR = ORB; satA = at || 0; satV = 0; }
    satDraw(0);
    satT = performance.now();
    if (!satRaf && !REDUCE) satRaf = requestAnimationFrame(satStep);
  }
  function satStop() { satOn = false; cancelAnimationFrame(satRaf); satRaf = 0; rays.classList.remove('sat-on'); }

  /* the bracket turns to the way aimed at, by the short way round */
  var baNow = 36;
  function aimBracket(a) {
    var t = a === null ? 36 : a, d = ((t - baNow) % 360 + 540) % 360 - 180;
    baNow += d;
    rays.style.setProperty('--ba', baNow.toFixed(1) + 'deg');
    rays.classList.toggle('aimed', a !== null);
  }
  aimBracket(null);

  /* ---- the props: the page's shapes, loose round the compass ----
     Each goes through its own small motion (css/landing.css "the props").
     The heads and the dotted trail are pointers: at rest they go with a
     slow flow round the compass, the way the satellite goes, and aiming
     at a way turns them to it, the far ones a moment later. Every part
     is drawn a little towards the way aimed at; going there they all fly
     off after the arrowhead, and coming back they fly in with it. Out of
     the opening they burst from the middle. Given by their centres (vw,
     vh), sizes in vmin, and a depth. */
  var PROPS = [
    ['panel', 14, 26, 12, .55], ['trail', 8, 46, 11, 1.2], ['head', 23, 42, 3.4, 1.6], ['gear', 11, 64, 6.5, 1],
    ['dot', 24, 57, 1.6, 1.8], ['roll', 13, 86, 3, .8], ['plus', 5, 80, 2.8, .6], ['dot', 6, 16, 1, .7],
    ['arcs', 86, 17, 9, .8], ['pend', 79, 25, 6, 1.25], ['meter', 92, 47, 7, 1.5], ['dot', 79, 64, 1.1, 2],
    ['orbit', 86, 77, 9, .7], ['panel', 94, 89, 5, 1.05], ['head', 95, 30, 3, 1.6], ['plus', 71, 88, 2.2, 1.3]
  ];
  var TURNS = { head: 1, trail: 1 };
  var props = $('#props'), propR = [], propRot = [];
  PROPS.forEach(function (q, i) {
    var o = document.createElement('div'), f = document.createElement('i'), r = document.createElement('i'), sh = document.createElement('i');
    o.className = 'prop pp-' + q[0]; f.className = 'pf'; r.className = 'pr'; sh.className = 'ps';
    o.style.cssText = 'left:' + q[1] + 'vw;top:' + q[2] + 'vh;--s:' + q[3] + 'vmin;--d:' + q[4] + ';--i:' + i +
      ';--ox:' + (50 - q[1]) + 'vw;--oy:' + (50 - q[2]) + 'vh';
    r.appendChild(sh); f.appendChild(r); o.appendChild(f); props.appendChild(o);
    propR.push(r); propRot.push(0);
  });
  function bearing(p, q) { return Math.atan2(-(q.y - p.y), q.x - p.x) * 180 / Math.PI; }
  /* turn the pointers to the direction fn gives for each (degrees,
     anticlockwise from the right), by the short way round, and draw every
     part a little towards `pull`; the further a part is from `from`, the
     later it moves */
  function turnProps(fn, from, pull) {
    var c = { x: W() / 2, y: H() / 2 }, diag = Math.sqrt(W() * W() + H() * H()), m = Math.min(W(), H());
    PROPS.forEach(function (q, i) {
      var p = { x: q[1] / 100 * W(), y: q[2] / 100 * H() }, r = propR[i];
      if (TURNS[q[0]]) {
        var want = -fn(p, i, c);
        propRot[i] += ((want - propRot[i]) % 360 + 540) % 360 - 180;
        r.style.setProperty('--r', propRot[i].toFixed(1) + 'deg');
      }
      var ax = 0, ay = 0;
      if (pull) {
        var dx = pull.x - p.x, dy = pull.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        ax = dx / d * m * .028 * q[4]; ay = dy / d * m * .028 * q[4];
      }
      r.style.setProperty('--ax', ax.toFixed(1) + 'px'); r.style.setProperty('--ay', ay.toFixed(1) + 'px');
      var o = from || c;
      r.style.setProperty('--dl', (Math.sqrt((p.x - o.x) * (p.x - o.x) + (p.y - o.y) * (p.y - o.y)) / diag * .35).toFixed(3) + 's');
    });
  }
  var LEAN = [8, -6, 4, -10, 0, 6, -4, 10, -8, 5, -3, 0, 7, -5, 9, -7], flowT = 0;
  function flowProps() { clearTimeout(flowT); turnProps(function (p, i, c) { return bearing(c, p) + 90 + LEAN[i]; }); }
  function aimProps(at) { clearTimeout(flowT); turnProps(function (p) { return bearing(p, at); }, at, at); }
  function alignProps(deg) { clearTimeout(flowT); turnProps(function () { return deg; }); }
  /* the same, at once */
  function snapProps(fn) { props.classList.add('snap'); fn(); void props.offsetWidth; props.classList.remove('snap'); }

  /* ---- the marks at the edge: every place, in order ---- */
  var ORDER = ['open', 'hub', 'eq', 'ch', 'da', 'pdf'], pager = $('#pager'), marks = {};
  ORDER.forEach(function (id) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', id === 'open' ? 'Opening' : id === 'hub' ? 'Map' : $('.room[data-r="' + id + '"]').getAttribute('aria-label'));
    b.addEventListener('click', function () { go(id, centre(b)); });
    pager.appendChild(b); marks[id] = b;
  });

  function closeHots(root) { $$('.hot', root).forEach(function (h) { h.setAttribute('aria-expanded', 'false'); }); }
  function centre(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function W() { return stage.clientWidth; }
  function H() { return stage.clientHeight; }

  /* ---- be at a place ---- */
  function show(id) {
    /* where you came from: the map arrives one way out of the opening and
       another way back from a room */
    stage.dataset.from = view;
    view = id;
    stage.dataset.v = id;
    var at = where[id] || where.hub;
    set('--cx', at.x.toFixed(4)); set('--cy', at.y.toFixed(4)); set('--px', 0); set('--py', 0);
    open.inert = id !== 'open';
    rooms.forEach(function (r) {
      var on = r.dataset.r === id;
      r.classList.toggle('on', on); r.inert = !on;
      if (!on) r.classList.remove('darted', 'landed');
    });
    ORDER.forEach(function (k) { marks[k].setAttribute('aria-current', String(k === id)); });
    closeHots(document);
    if (id !== 'hub') { satStop(); unaim(); }
    /* the page in a room plays as you arrive; one you leave is put back
       once it is out of sight */
    var here = rooms.filter(function (r) { return r.dataset.r === id; })[0];
    if (here && PLAYS[id]) play(here);
    else cancelPlays();
    rooms.forEach(function (r) {
      if (r !== here && PLAYS[r.dataset.r] && !r.classList.contains('pre')) setTimeout(function () { if (!r.classList.contains('on')) prep(r); }, 900);
    });
  }
  /* ---- the arrowhead ----
     The head of the way you took leaves its shaft and flies ahead of the
     move: first straight out along the way, quickening, then (as the plane
     brings the next place in) round onto its landing. A head is the
     bracket turned on its point, so it lands on the bracket of the room you
     reach, turning and opening out into it; back on the map it docks in
     the way you came back by. Two fainter copies follow a few frames
     behind it. Each is a box with a top and a right border, placed by its
     outer corner, which is the tip. */
  var darts = $('#darts'), DART = [], running = [];
  for (var di = 0; di < 3; di++) { var dv = document.createElement('i'); dv.className = 'dart'; darts.appendChild(dv); DART.push(dv); }
  /* an animation's end, or a little after it should have ended: a tab in
     the background may hold animation events back */
  function ended(a, ms) {
    return new Promise(function (res) {
      var t = setTimeout(res, ms + 250);
      a.finished.then(function () { clearTimeout(t); res(); }, function () { clearTimeout(t); res(); });
    });
  }
  function headAt(x, y, w, h, bw, rot, op, offset, easing) {
    var f = { transform: 'translate(' + (x - w).toFixed(1) + 'px, ' + y.toFixed(1) + 'px) rotate(' + rot.toFixed(1) + 'deg)',
      width: w.toFixed(1) + 'px', height: h.toFixed(1) + 'px', borderTopWidth: bw.toFixed(1) + 'px', borderRightWidth: bw.toFixed(1) + 'px', opacity: op, offset: offset };
    if (easing) f.easing = easing;
    return f;
  }
  /* the head in a way's disc: its tip 74 units out of 150, its sides 21 long and 6 thick */
  var HEAD = 24, TIP = 74, LEG = 21, THICK = 6;
  function dart(p, deg, land, ms) {
    var v = vec(deg), rot = 45 - deg, far = Math.max(W(), H()) * 1.1, d1 = Math.min(W(), H()) * .26;
    if (land) rot = land.rot + (((rot - land.rot) % 360 + 540) % 360 - 180);
    var end = land || { x: p.x + v.x * far, y: p.y + v.y * far, w: HEAD, h: HEAD, bw: 7, rot: rot }, first;
    DART.forEach(function (el, i) {
      var op = [1, .4, .16][i];
      var a = el.animate([
        headAt(p.x, p.y, HEAD, HEAD, 7, rot, op, 0, 'cubic-bezier(.45, 0, .75, .45)'),
        headAt(p.x + v.x * d1, p.y + v.y * d1, HEAD * 1.1, HEAD * 1.1, 7, rot, op, .3, land ? 'cubic-bezier(.25, .55, .3, 1)' : 'cubic-bezier(.4, 0, 1, 1)'),
        headAt(end.x, end.y, end.w, end.h, end.bw, end.rot, land && !i ? 1 : 0, 1)
      ], { duration: ms, delay: i * 34, fill: 'forwards' });
      running.push(a);
      if (!i) first = a;
    });
    return first;
  }
  /* the tip of an arrow's head, on the screen, and the way it points */
  function tip(el) {
    var n = $('.node', el), c = centre(n), cs = getComputedStyle(n), deg = -parseFloat(cs.getPropertyValue('--rot')) || 0, k = parseFloat(cs.width) / 150, v = vec(deg);
    return { x: c.x + v.x * TIP * k, y: c.y + v.y * TIP * k, deg: deg, k: k };
  }
  /* where the head lands, worked out before the move: the place's mark as
     it will be once the plane has slid (72vw and 72vh a step) and the
     room's type has ridden in (9vw and 9vh) */
  function landing(id, from) {
    var cur = where[view] || where.hub, to = where[id] || where.hub;
    var dx = (cur.x - to.x) * .72 * W(), dy = (cur.y - to.y) * .72 * H();
    if (id === 'hub') {
      var d = $('.dir[data-to="' + from + '"]');
      if (!d) return null;
      var t = tip(d);
      return { x: t.x + dx, y: t.y + dy, w: LEG * t.k, h: LEG * t.k, bw: THICK * t.k, rot: 45 - t.deg, dock: d };
    }
    var room = $('.room[data-r="' + id + '"]'), lead = room && $('.lead', room), b = lead && $('.brk', lead);
    if (!b || getComputedStyle(b).display === 'none') return null;
    var r = b.getBoundingClientRect(), cs = getComputedStyle(b);
    if (!r.width) return null;
    dx -= to.x * .09 * W(); dy -= to.y * .09 * H();
    var L = r.left + dx, T = r.top + dy, R = r.right + dx, B = r.bottom + dy, w = r.width, h = r.height;
    var bw = Math.max(parseFloat(cs.borderTopWidth), parseFloat(cs.borderBottomWidth)) || 9;
    var c = /\bc-(tl|bl|br)\b/.exec(lead.className), kind = c ? c[1] : 'tr';
    if (kind === 'tr') return { x: R, y: T, w: w, h: h, bw: bw, rot: 0, room: room };
    if (kind === 'tl') return { x: L, y: T, w: h, h: w, bw: bw, rot: -90, room: room };
    if (kind === 'br') return { x: R, y: B, w: h, h: w, bw: bw, rot: 90, room: room };
    return { x: L, y: B, w: w, h: h, bw: bw, rot: 180, room: room };
  }
  /* the direction of a move across the plane; the opening counts as the map */
  function heading(from, id) {
    var f = where[from] || where.hub, t = where[id] || where.hub;
    return f.x === t.x && f.y === t.y ? 180 : bearing(f, t);
  }
  function settle() {
    running.forEach(function (a) { a.cancel(); }); running = [];
    hub.classList.remove('leaving');
    stage.classList.remove('exiting');
  }
  var MOVE = 1350;
  function travel(id, p1) {
    if (REDUCE) { if (id === 'open') place(0); show(id); busy = false; S(id === 'hub' ? 'dock' : 'land', id); if (id === 'hub') satStart(false); return; }
    busy = true;
    var from = view, deg = heading(from, id), v = vec(deg), land = landing(id, from);
    S('fly', MOVE);
    p1 = p1 || { x: W() / 2, y: H() / 2 };
    if (from === 'hub') {
      hub.style.setProperty('--fx', v.x.toFixed(3)); hub.style.setProperty('--fy', v.y.toFixed(3));
      alignProps(deg); hub.classList.add('leaving');
    }
    if (land && land.dock) land.dock.classList.add('docking');
    if (land && land.room) land.room.classList.add('darted');
    var a = dart(p1, deg, land, MOVE);
    /* a beat for the head to leave, then the plane moves */
    setTimeout(function () {
      if (id === 'open') { stage.classList.remove('launched'); place(0); }
      if (id === 'hub') {
        hub.classList.remove('leaving');
        hub.style.setProperty('--fx', v.x.toFixed(3)); hub.style.setProperty('--fy', v.y.toFixed(3));
        snapProps(function () { alignProps(deg); });
      }
      show(id);
      /* back on the map, the satellite waits at the way you came back by,
         and the parts swing back into their flow */
      if (id === 'hub') {
        var came = $('.dir[data-to="' + from + '"]');
        satStart(false, came ? +came.dataset.a : 0);
        flowT = setTimeout(flowProps, 1150);
      }
    }, 140);
    ended(a, MOVE + 120).then(function () {
      if (land && land.room && land.room.classList.contains('on')) { land.room.classList.add('landed'); S('land', id); }
      if (land && land.dock) { land.dock.classList.remove('docking'); S('dock'); }
      settle(); busy = false;
    });
  }

  /* go to a place, from a point on the screen (what was pressed) */
  function go(id, p) {
    if (busy || id === view) return;
    if (view === 'open') { leaveOpen(id); return; }
    travel(id, p);
  }
  /* ---- into the editor ----
     The sheet you will write on comes out of what you pressed: the yellow
     disc (or the button) draws in to a yellow line, the line moves up to
     where the editor's page will be and drops open into the page, and the
     first lines of a new document are set on it, with the caret waiting at
     the title. Everything else fades to the editor's dark. The editor
     (js/arrive.js) takes the page from exactly there, so the move does not
     cut. */
  var handoff = $('#handoff'), HANDOFF = 'papertex.handoff';
  /* where the editor will put its page: between its two panels on a wide
     screen (css/app.css .pal, .side), across the screen below 900 px; the
     editor corrects any difference as it arrives */
  /* the width of a scrollbar here (0 where they lie over the content): the
     editor's page sits in a column that scrolls, between the panels' borders */
  var barw = null;
  function barW() {
    if (barw === null) {
      var t = document.createElement('div');
      t.style.cssText = 'position:absolute;top:-200px;width:100px;height:100px;overflow:scroll';
      document.body.appendChild(t); barw = t.offsetWidth - t.clientWidth; document.body.removeChild(t);
    }
    return barw;
  }
  function sheetAt() {
    var w = W(), h = H(), wide = w > 900;
    var palw = wide ? Math.min(234, Math.max(208, w * .155)) : 0, sidew = wide ? Math.min(380, Math.max(300, w * .24)) : 0;
    var pad = wide ? 28 : 12, col = w - palw - sidew - (wide ? barW() : 0), pw = Math.min(794, col - 2 * pad);
    return { x: palw + (col - pw) / 2, y: 52 + pad, w: pw, h: h - 52 - pad + 60 };
  }
  /* the top of a new document on a 794 px sheet: [middle y, left x or 'c'
     for centred, width, type size, shade] — title, author, date, abstract,
     the first heading, its paragraph and the equation under it */
  var SKETCH = [[115, 'c', 236, 24, 'ink'], [154, 'c', 86, 15, 'faint'], [202, 'c', 112, 14, 'mid'], [245, 'c', 62, 14, 'ink'],
    [271, 94, 124, 13, 'faint'], [320, 94, 138, 19, 'ink'], [350, 94, 606, 15, 'mid'], [371, 94, 606, 15, 'mid'], [392, 94, 330, 15, 'mid'], [431, 'c', 118, 18, 'mid']];
  function sketch(g) {
    var k = g.w / 794;
    handoff.textContent = '';
    SKETCH.forEach(function (s, i) {
      var b = document.createElement('i'), bw = s[2] * k, bh = Math.max(2, s[3] * k * .55);
      b.className = 'ho-' + s[4] + (s[1] === 'c' ? ' c' : '');
      b.style.cssText = 'left:' + (s[1] === 'c' ? (g.w - bw) / 2 : s[1] * k).toFixed(1) + 'px;top:' + (s[0] * k - bh / 2).toFixed(1) + 'px;width:' + bw.toFixed(1) + 'px;height:' + bh.toFixed(1) + 'px;transition-delay:' + (i * 40) + 'ms';
      handoff.appendChild(b);
    });
    var c = document.createElement('b');
    c.style.cssText = 'left:' + (g.w / 2 + 122 * k).toFixed(1) + 'px;top:' + (101 * k).toFixed(1) + 'px;height:' + (28 * k).toFixed(1) + 'px';
    handoff.appendChild(c);
  }
  function unhand() {
    handoff.getAnimations().forEach(function (a) { a.cancel(); });
    handoff.classList.remove('on', 'write');
  }
  /* from: the box pressed, { x, y, w, h, round } */
  function toEditor(href, from) {
    if (busy) return;
    if (REDUCE) { window.location.href = href; return; }
    busy = true;
    S('exit');
    if (view === 'hub') {
      hub.style.setProperty('--fx', 1); hub.style.setProperty('--fy', 0);
      alignProps(0); hub.classList.add('leaving');
    }
    stage.classList.add('exiting');
    var g = sheetAt(), line = { x: g.x, y: g.y, w: g.w, h: 4 };
    function box(b, bg, rad, ease, at) {
      return { left: b.x.toFixed(1) + 'px', top: b.y.toFixed(1) + 'px', width: b.w.toFixed(1) + 'px', height: b.h.toFixed(1) + 'px', backgroundColor: bg, borderRadius: rad, offset: at, easing: ease };
    }
    sketch(g);
    handoff.classList.add('on');
    handoff.animate([
      box(from, '#f2c230', from.round ? '50%' : '0px', 'cubic-bezier(.55, 0, .35, 1)', 0),
      box({ x: from.x + from.w / 2 - 6, y: from.y + from.h / 2 - 2, w: 12, h: 4 }, '#f2c230', '0px', 'cubic-bezier(.45, 0, .2, 1)', .2),
      /* the line stays yellow as the page's top edge (::before); the page
         under it is paper from the start */
      box(line, '#f2c230', '0px', 'linear', .55),
      box({ x: g.x, y: g.y, w: g.w, h: 6 }, '#fffefb', '0px', 'cubic-bezier(.2, .8, .2, 1)', .58),
      box(g, '#fffefb', '0px', 'linear', 1)
    ], { duration: 820, fill: 'forwards' });
    setTimeout(function () { handoff.classList.add('write'); }, 650);
    try { sessionStorage.setItem(HANDOFF, JSON.stringify({ x: g.x, y: g.y, w: g.w, t: Date.now() })); } catch (e) {}
    setTimeout(function () { window.location.href = href; }, 1080);
  }
  function boxOf(el, round) { var r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, round: round }; }
  /* a click meant for a new tab or window stays an ordinary link */
  function plain(ev) { return !(ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey); }
  var goBtn0 = $('#go');
  if (goBtn0) goBtn0.addEventListener('click', function (ev) {
    if (!plain(ev)) return;
    ev.preventDefault();
    toEditor(goBtn0.getAttribute('href'), boxOf(goBtn0, false));
  });
  /* coming back to this page from the editor with the browser's back
     button can bring the page back as it was left */
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    settle(); unhand(); busy = false;
    try { sessionStorage.removeItem(HANDOFF); } catch (x) {}
    if (view === 'hub') flowProps();
  });

  /* ---- the opening's handle ---- */
  var svg = $('#invite'), arc = $('#arc'), handle = $('#handle'), comet = $('#comet');
  var L = arc.getTotalLength(), pts = [], t = 0, held = false, moved = false, raf = 0, want = null, notch = 0;
  for (var k = 0; k <= 80; k++) { var q = arc.getPointAtLength(L * k / 80); pts.push([q.x, q.y]); }
  function place(v) {
    t = Math.max(0, Math.min(1, v));
    var p = arc.getPointAtLength(L * t);
    handle.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')');
    set('--p', t.toFixed(3));
    /* a tick at each of 16 notches along the arc, as the handle passes it */
    var n = Math.round(t * 16);
    if (n !== notch) { notch = n; S('notch', t); }
  }
  function nearest(x, y) {
    var m = svg.getScreenCTM();
    if (!m) return t;
    var p = new DOMPoint(x, y).matrixTransform(m.inverse()), best = 0, bd = Infinity;
    for (var j = 0; j < pts.length; j++) {
      var d = (pts[j][0] - p.x) * (pts[j][0] - p.x) + (pts[j][1] - p.y) * (pts[j][1] - p.y);
      if (d < bd) { bd = d; best = j; }
    }
    return best / 80;
  }
  /* --p moved by the script, frame by frame, with the CSS transitions held
     off so the two do not fight (.scrub) */
  function glide(to, then) {
    cancelAnimationFrame(raf);
    var finish = function () { if (finish.done) return; finish.done = true; raf = 0; place(to); stage.classList.remove('scrub'); if (then) then(); };
    if (REDUCE) { finish(); return; }
    stage.classList.add('scrub');
    var from = t, t0 = performance.now(), ms = Math.max(40, Math.abs(to - from) * 1250);
    (function step(now) {
      if (finish.done) return;
      var u = Math.min(1, (now - t0) / ms), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      place(from + (to - from) * e);
      if (u < 1) raf = requestAnimationFrame(step); else finish();
    })(t0);
    /* a tab in the background runs no animation frames: finish anyway */
    setTimeout(finish, ms + 400);
  }
  /* out of the opening: the handle runs to the end of its arc and the ring
     there fills; then the ball leaves the ring and flies to the middle of
     the screen, where the map grows round it (bloom). Asked for a room
     instead, the shutter takes over from the ring. */
  function leaveOpen(id) {
    if (busy) return;
    busy = true;
    glide(1, function () {
      S('fill');
      if (id && id !== 'hub') { travel(id, centre($('.invite .end'))); return; }
      bloom();
    });
  }
  /* the ball: a short swell in the ring, a flight along a curve that bows
     out the way the arc did, and at the middle a flash that leaves a ring
     running outward. The map's parts arrive behind it from the stylesheet
     (.stage[data-from="open"]), timed to the flight; the ball itself goes
     on as the satellite, spiralling out from the middle onto the orbit. */
  var cometRun = [];
  function bloom() {
    if (REDUCE) { show('hub'); satStart(false); busy = false; return; }
    /* the parts burst from the middle pointing out, then swing into the flow */
    snapProps(function () { turnProps(function (p, i, c) { return bearing(c, p); }); });
    flowT = setTimeout(flowProps, 1700);
    var e = $('.invite .end').getBoundingClientRect(), d = e.width || 60;
    var x0 = e.left + e.width / 2, y0 = e.top + e.height / 2, x1 = W() / 2, y1 = H() / 2;
    var cx = Math.max(x0, x1) + W() * .13, cy = (y0 + y1) / 2;
    function at(u, s) {
      var a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u;
      return 'translate(' + (a * x0 + b * cx + c * x1 - d / 2).toFixed(1) + 'px, ' + (a * y0 + b * cy + c * y1 - d / 2).toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
    }
    comet.style.width = comet.style.height = d + 'px';
    comet.style.transform = at(0, 1);
    comet.classList.add('on');
    stage.classList.add('launched');
    cometRun.push(comet.animate([{ transform: at(0, 1) }, { transform: at(0, 1.3), offset: .45 }, { transform: at(0, 1) }], { duration: 220, easing: 'ease-in-out', fill: 'forwards' }));
    var frames = [];
    for (var i = 0; i <= 16; i++) { var u = i / 16; frames.push({ transform: at(u, 1 - .5 * u) }); }
    var fly = comet.animate(frames, { duration: 620, delay: 220, easing: 'cubic-bezier(.55, 0, .2, 1)', fill: 'forwards' });
    cometRun.push(fly);
    setTimeout(function () { S('launch'); }, 200);
    show('hub');
    ended(fly, 840).then(function () {
      S('bloom');
      cometRun.push(comet.animate([{ transform: at(1, .5), opacity: 1 }, { transform: at(1, 2.4), opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.2, .7, .3, 1)', fill: 'forwards' }));
      satStart(true);
      busy = false;
      setTimeout(function () { cometRun.forEach(function (a) { a.cancel(); }); cometRun = []; comet.classList.remove('on'); }, 520);
    });
  }

  handle.addEventListener('pointerdown', function (ev) {
    if (busy) return;
    held = true; moved = false; cancelAnimationFrame(raf); raf = 0;
    stage.classList.add('scrub');
    try { handle.setPointerCapture(ev.pointerId); } catch (e) {}
    ev.preventDefault();
  });
  handle.addEventListener('pointermove', function (ev) {
    if (!held) return;
    moved = true; want = [ev.clientX, ev.clientY];
    /* at most one move a frame */
    if (!raf) raf = requestAnimationFrame(function () { raf = 0; if (held && want) place(nearest(want[0], want[1])); });
  });
  function release() {
    if (!held) return;
    held = false;
    if (want) place(nearest(want[0], want[1]));
    want = null;
    if (t > 0.5) leaveOpen('hub'); else { if (t > 0.02) S('back'); glide(0); }
  }
  handle.addEventListener('pointerup', release);
  handle.addEventListener('pointercancel', release);
  handle.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); leaveOpen('hub'); } });
  /* a plain click on the handle moves on too */
  handle.addEventListener('click', function () { if (!moved) leaveOpen('hub'); });

  /* ---- the five arrows ---- */
  var mid = $('.hub__mid'), midI = $('.hub__idx', mid), midH = $('h2', mid), midP = $('p:not(.hub__idx)', mid), tellT;
  var HOME = ['THE MAP · 5 WAYS', 'Pick a', 'direction', 'Four of them play a short demo. The fifth opens the editor.'];
  var SAYS = {
    eq: ['072° · 01 / 04', 'Type its', 'name', 'Words become symbols.'], ch: ['144° · 02 / 04', 'Type a', 'function', 'Plotted on the page and in the PDF.'],
    da: ['216° · 03 / 04', 'Paste your', 'data', 'Chart it, fit a model.'], pdf: ['288° · 04 / 04', 'Make the', 'PDF', 'Typeset in your browser.'],
    go: ['000° · the editor', 'Start', 'writing', 'Free. No account.']
  };
  function write(w) {
    midI.textContent = w[0];
    midH.textContent = ''; midH.appendChild(document.createTextNode(w[1])); midH.appendChild(document.createElement('br')); midH.appendChild(document.createTextNode(w[2] + ' '));
    var sl = document.createElement('i'); sl.textContent = '/'; midH.appendChild(sl); midP.textContent = w[3];
  }
  function tell(d) {
    var w = d ? SAYS[d.dataset.to] : HOME;
    clearTimeout(tellT);
    if (REDUCE) { write(w); return; }
    mid.classList.add('swap');
    tellT = setTimeout(function () { write(w); mid.classList.remove('swap'); }, 150);
  }
  function fire(el) { el.classList.remove('fired'); void el.offsetWidth; el.classList.add('fired'); setTimeout(function () { el.classList.remove('fired'); }, 750); }
  /* take every aim off the map, without a word change */
  function unaim() {
    dirs.forEach(function (d) { d.classList.remove('aim'); });
    hub.classList.remove('aiming');
    for (var r in rayOf) { rayOf[r].classList.remove('lit'); notchOf[r].classList.remove('lit'); }
    satTo = null; aimBracket(null);
    clearTimeout(tellT); mid.classList.remove('swap'); write(HOME);
  }
  dirs.forEach(function (d) {
    var to = d.dataset.to, v = where[to], a = +d.dataset.a;
    /* pointing at an arrow leans the window that way, lights its ray, turns
       the bracket to it and calls the satellite over */
    function lean(on) {
      if (view !== 'hub' || busy) return;
      set('--px', on ? (v.x * 0.022).toFixed(4) : 0); set('--py', on ? (v.y * 0.022).toFixed(4) : 0);
      if (rayOf[to]) rayOf[to].classList.toggle('lit', on);
      if (notchOf[to]) notchOf[to].classList.toggle('lit', on);
      d.classList.toggle('aim', on); hub.classList.toggle('aiming', on);
      satTo = on ? a : null; aimBracket(on ? a : null);
      /* every loose part turns to this way */
      if (on) aimProps(centre($('.node', d))); else flowProps();
      /* the words in the middle name where this way goes */
      tell(on ? d : null);
      if (on) S('hover', to);
    }
    d.addEventListener('pointerenter', function () { lean(true); });
    d.addEventListener('pointerleave', function () { lean(false); });
    d.addEventListener('focus', function () { lean(true); });
    d.addEventListener('blur', function () { lean(false); });
    d.addEventListener('click', function (ev) {
      if (to === 'go' && !plain(ev)) return;
      if (busy) { ev.preventDefault(); return; }
      fire(d); S('fire', to);
      satTo = a; aimBracket(a);
      if (to === 'go') { ev.preventDefault(); toEditor(d.getAttribute('href'), boxOf($('.n-disc', d) || $('.node', d), true)); return; }
      var p = tip(d);
      calm();
      go(to, p);
    });
  });
  $$('.back').forEach(function (b) {
    b.addEventListener('click', function () {
      if (busy) return;
      fire(b); S('fire', 'hub');
      go('hub', tip(b));
    });
  });

  /* the nodes feel the pointer: each swells as it comes near, and within
     reach is pulled towards it; the props lean with the pointer, the near
     ones most */
  var mv = null, mraf = 0;
  function calm() {
    dirs.forEach(function (d) { d.style.setProperty('--near', 0); d.style.setProperty('--mx', '0px'); d.style.setProperty('--my', '0px'); });
    hub.style.setProperty('--hx', 0); hub.style.setProperty('--hy', 0);
  }
  hub.addEventListener('pointermove', function (ev) {
    if (ev.pointerType === 'touch' || REDUCE) return;
    mv = [ev.clientX, ev.clientY];
    if (mraf) return;
    mraf = requestAnimationFrame(function () {
      mraf = 0;
      if (view !== 'hub' || !mv || busy) return;
      hub.style.setProperty('--hx', (mv[0] / W() * 2 - 1).toFixed(3)); hub.style.setProperty('--hy', (mv[1] / H() * 2 - 1).toFixed(3));
      dirs.forEach(function (d) {
        var r = d.getBoundingClientRect(), dx = mv[0] - (r.left + r.width / 2), dy = mv[1] - (r.top + r.height / 2), dist = Math.sqrt(dx * dx + dy * dy);
        var near = Math.max(0, 1 - dist / 300), pull = dist < 130 ? 0.34 : 0;
        d.style.setProperty('--near', near.toFixed(3));
        d.style.setProperty('--mx', (dx * pull).toFixed(1) + 'px'); d.style.setProperty('--my', (dy * pull).toFixed(1) + 'px');
      });
    });
  });
  hub.addEventListener('pointerleave', calm);

  /* Escape closes an open mark, or goes back to the map. A turn of the wheel
     on the opening does nothing but make the handle pulse. */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if ($('.hot[aria-expanded="true"]')) closeHots(document);
    else if (view !== 'open' && view !== 'hub') {
      var b = $('.room[data-r="' + view + '"] .back');
      go('hub', b ? tip(b) : null);
    }
  });
  var nudgeT;
  function nudge() {
    if (held || busy || view !== 'open') return;
    stage.classList.remove('nudge'); void stage.offsetWidth; stage.classList.add('nudge');
    clearTimeout(nudgeT); nudgeT = setTimeout(function () { stage.classList.remove('nudge'); }, 750);
  }
  window.addEventListener('wheel', nudge, { passive: true });
  window.addEventListener('touchmove', function (e) { if (!e.target.closest || !e.target.closest('.handle')) nudge(); }, { passive: true });

  /* ---- the LaTeX behind a mark ---- */
  $$('.room .hot').forEach(function (h) {
    h.addEventListener('click', function () {
      var was = h.getAttribute('aria-expanded') === 'true';
      closeHots(h.parentNode);
      h.setAttribute('aria-expanded', String(!was));
      S('mark', !was);
    });
  });

  /* ---- a returning visitor continues where they left off ---- */
  if (window.PT && PT.home) {
    PT.home.recent(1).then(function (docs) {
      var goBtn = $('#go');
      if (!docs.length || !goBtn) return;
      goBtn.textContent = 'Continue “' + docs[0].title + '” →';
      goBtn.href = docs[0].href;
    });
  }

  /* ---- the sound switch ---- */
  var snd = $('#snd');
  if (snd && window.PT && PT.sound && PT.sound.supported) {
    snd.hidden = false;
    var says = function () { snd.setAttribute('aria-pressed', String(PT.sound.on)); };
    snd.setAttribute('aria-label', 'Sound');
    says();
    snd.addEventListener('click', function () { PT.sound.set(!PT.sound.on); says(); });
  }

  snapProps(flowProps);
  place(0);
  show('open');
})();
