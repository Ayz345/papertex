/* PaperTeX — the home page's sounds.

   Every sound is made here with the Web Audio API: short tones and bursts
   of filtered noise, no sound files. A browser lets a page make sound only
   after the visitor has pressed something, so nothing plays until the first
   press or key; after that the page answers what you do: a tick for every
   notch the handle passes, a note for each way you point at, a whoosh for
   a move and a knock where the arrowhead lands.

   The switch at the top right turns it all off, and the choice is kept
   (localStorage 'papertex.sound'). landing.js calls PT.sound.play(name, arg). */
(function () {
  'use strict';
  var KEY = 'papertex.sound';
  var Ctx = window.AudioContext || window.webkitAudioContext;
  var on = true;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}
  var ctx = null, out = null, noiseBuf = null, armed = false;

  function start() {
    if (!Ctx || !on) return;
    if (!ctx) {
      try { ctx = new Ctx(); } catch (e) { ctx = null; return; }
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.ratio.value = 4;
      out = ctx.createGain(); out.gain.value = 0.55;
      out.connect(comp); comp.connect(ctx.destination);
      var n = ctx.sampleRate, d;
      noiseBuf = ctx.createBuffer(1, n, n); d = noiseBuf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    armed = true;
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, start, { capture: true, passive: true }); });
  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (on && armed) ctx.resume();
  });

  /* one tone: a frequency (optionally sliding to f2), a quick rise and a fall */
  function tone(f, o) {
    o = o || {};
    var t = ctx.currentTime + (o.at || 0), dur = o.dur || 0.12, g = ctx.createGain(), osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + (o.glide || dur));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain || 0.1, t + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o.dest || out);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  /* a burst of noise through a filter, the filter's frequency moving f -> f2 (-> f3) */
  function hiss(o) {
    var t = ctx.currentTime + (o.at || 0), dur = o.dur || 0.05, src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf; src.loop = true;
    src.playbackRate.value = o.rate || 1;
    fl.type = o.filter || 'bandpass'; fl.Q.value = o.q || 1;
    fl.frequency.setValueAtTime(o.f || 2000, t);
    if (o.f3) { fl.frequency.exponentialRampToValueAtTime(o.f2, t + dur * (o.peak || 0.5)); fl.frequency.exponentialRampToValueAtTime(o.f3, t + dur); }
    else if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    var peak = o.peakAt != null ? o.peakAt : 0.004;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain || 0.1, t + Math.max(0.004, dur * peak));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl); fl.connect(g); g.connect(out);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }

  /* the notes of the five ways, a pentatonic run round the compass */
  var NOTE = { eq: 523.25, ch: 587.33, da: 659.25, pdf: 783.99, go: 880, hub: 440 };
  var last = {};
  function often(name, ms) {
    var now = performance.now();
    if (last[name] && now - last[name] < ms) return true;
    last[name] = now; return false;
  }

  var SOUNDS = {
    /* the handle passing a notch on its arc; higher the further it goes */
    notch: function (u) {
      tone(700 + u * 700, { type: 'triangle', dur: 0.035, gain: 0.05 });
      hiss({ f: 5000, filter: 'highpass', dur: 0.012, gain: 0.03 });
    },
    /* let go too early: the handle runs back */
    back: function () { tone(520, { f2: 260, type: 'triangle', dur: 0.16, gain: 0.07 }); },
    /* the ring at the end of the arc fills */
    fill: function () {
      tone(392, { f2: 784, glide: 0.35, type: 'triangle', dur: 0.4, gain: 0.06 });
      tone(784, { at: 0.34, type: 'sine', dur: 0.25, gain: 0.07 });
    },
    /* the ball leaves the ring and flies to the middle */
    launch: function () {
      hiss({ f: 400, f2: 3200, dur: 0.62, q: 2.5, gain: 0.09, peakAt: 0.7 });
      tone(330, { f2: 990, glide: 0.6, dur: 0.62, gain: 0.035 });
    },
    /* the ball reaches the middle and the map opens round it */
    bloom: function () {
      tone(110, { f2: 48, dur: 0.35, gain: 0.22, glide: 0.3 });
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, { at: i * 0.045, dur: 1.4 - i * 0.15, gain: 0.06 - i * 0.008, attack: 0.008 }); });
      hiss({ f: 6000, filter: 'highpass', dur: 0.5, gain: 0.025, peakAt: 0.02 });
    },
    /* pointing at a way: its own note, softly */
    hover: function (to) {
      /* the same way again at once (the pointer crossing its edge) stays quiet */
      if (often('hover:' + to, 400) || often('hover', 70)) return;
      var f = NOTE[to] || 523.25;
      tone(f, { dur: 0.22, gain: 0.045, attack: 0.006 });
      tone(f * 2, { dur: 0.08, gain: 0.015 });
    },
    /* pressing a way: the head comes off its shaft */
    fire: function (to) {
      var f = NOTE[to] || 523.25;
      tone(f * 2, { f2: f * 3, type: 'triangle', dur: 0.07, gain: 0.07 });
      hiss({ f: 3500, filter: 'highpass', dur: 0.02, gain: 0.06 });
    },
    /* the head in flight, as long as the move */
    fly: function (ms) {
      var s = (ms || 1350) / 1000;
      hiss({ f: 600, f2: 2600, f3: 700, peak: 0.35, dur: s, q: 3, gain: 0.08, peakAt: 0.3 });
    },
    /* the head lands on a room's bracket */
    land: function (to) {
      var f = NOTE[to] || 523.25;
      tone(180, { f2: 70, dur: 0.14, gain: 0.2, glide: 0.1 });
      hiss({ f: 1800, dur: 0.03, q: 1.5, gain: 0.09 });
      tone(f / 2, { at: 0.02, type: 'triangle', dur: 0.5, gain: 0.05 });
      tone(f, { at: 0.06, dur: 0.6, gain: 0.04 });
    },
    /* the head docks back in the way on the map */
    dock: function () {
      tone(260, { f2: 130, dur: 0.12, gain: 0.14, glide: 0.08 });
      hiss({ f: 2600, dur: 0.025, gain: 0.06 });
      tone(440, { at: 0.03, dur: 0.35, gain: 0.035 });
    },
    /* off to the editor */
    exit: function () {
      hiss({ f: 500, f2: 5000, dur: 0.8, q: 2, gain: 0.08, peakAt: 0.6 });
      [440, 659.25, 880].forEach(function (f, i) { tone(f, { at: 0.1 + i * 0.09, dur: 0.5, gain: 0.04 }); });
    },
    /* a key pressed in a room's typing */
    key: function () {
      if (often('key', 25)) return;
      hiss({ f: 2500 + Math.random() * 2500, dur: 0.018, q: 3, gain: 0.05 });
      tone(160 + Math.random() * 40, { dur: 0.03, gain: 0.04 });
    },
    /* something appears on a room's page: a soft blip, pitched by its place in line */
    blip: function (i) {
      var SC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
      tone(SC[(i || 0) % SC.length], { dur: 0.1, gain: 0.035 });
    },
    /* a room's page is finished */
    done: function () {
      tone(783.99, { dur: 0.3, gain: 0.04 });
      tone(1046.5, { at: 0.08, dur: 0.45, gain: 0.04 });
    },
    /* a LaTeX mark opens or closes */
    mark: function (open) { tone(open ? 1200 : 900, { f2: open ? 1600 : 700, type: 'triangle', dur: 0.05, gain: 0.05 }); },
    /* the switch itself, so turning sound on says so */
    on: function () { tone(659.25, { dur: 0.12, gain: 0.05 }); tone(987.77, { at: 0.07, dur: 0.2, gain: 0.05 }); }
  };

  function play(name, arg) {
    if (!on || !armed || !ctx || ctx.state !== 'running') return;
    var fn = SOUNDS[name];
    if (fn) try { fn(arg); } catch (e) { if (window.console) console.warn('sound', name, e); }
  }
  function set(v) {
    on = !!v;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {}
    if (on) { start(); if (ctx) ctx.resume().then(function () { play('on'); }, function () {}); }
    else if (ctx) ctx.suspend();
    return on;
  }

  window.PT = window.PT || {};
  PT.sound = { play: play, set: set, get on() { return on; }, supported: !!Ctx };
})();
