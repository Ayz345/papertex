/* Pace: scrolling only says WHEN something plays, never how fast.

   A cue waits at a place on the page. Once the page has been scrolled that
   far it plays through on the clock, in its own time, whether the reader
   flicked past or crept there, and whether or not they keep scrolling.

     Pace.cue({ at: 1200,          scroll position that starts it
                ms: 1800,          how long it plays
                wait: 300,         a pause before it starts
                zone: [y0, y1],    where on the page it can be seen
                after: otherCue,   not before that one is well under way
                from: .6,          how far along it must be (1: finished)
                play: fn(p) })     draws it, p from 0 to 1 in time

   A cue plays once and stays played. If its zone has left the window it is
   simply finished off screen, so nothing is ever waited for that nobody can
   see. Nothing is ever hurried. */
(function () {
  'use strict';
  var cues = [], raf = 0, last = 0, still = matchMedia('(prefers-reduced-motion: reduce)').matches, P = window.Pace = { steps: [] };
  function seen(c) { if (!c.zone) return true; var h = innerHeight, s = scrollY; return c.zone[1] > s - h * .1 && c.zone[0] < s + h * 1.1; }
  function due(c) { return (c.t > 0 || scrollY >= c.at) && (!c.after || c.after.t >= c.after.wait + c.after.ms * c.from); }
  function step(now) {
    var dt = Math.max(0, Math.min(250, now - last)), busy = false; last = now;
    cues.forEach(function (c) {
      var end = c.wait + c.ms; if (c.t >= end || !due(c)) return;
      c.t = still || !seen(c) ? end : Math.min(end, c.t + dt);
      c.play(Math.max(0, c.t - c.wait) / c.ms); busy = true;
    });
    P.steps.forEach(function (f) { if (f(still ? 1e6 : dt)) busy = true; });
    raf = busy ? requestAnimationFrame(step) : 0;
  }
  P.cue = function (o) { var c = { at: o.at, ms: o.ms, wait: o.wait || 0, zone: o.zone, after: o.after, from: o.from || .6, play: o.play, t: 0, name: o.name }; cues.push(c); return c; };
  P.clear = function () { var old = {}; cues.forEach(function (c) { if (c.name) old[c.name] = c.t / (c.wait + c.ms); }); cues = []; return old; };
  /* after a resize every cue takes up where it was */
  P.restore = function (old) { cues.forEach(function (c) { if (old[c.name]) { c.t = old[c.name] * (c.wait + c.ms); } c.play(Math.max(0, c.t - c.wait) / c.ms); }); };
  P.redraw = function (c) { c.play(Math.max(0, c.t - c.wait) / c.ms); };
  P.wake = function () { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
  P.busy = function () { return !!raf; };
  P.cues = function () { return cues; };
  addEventListener('scroll', P.wake, { passive: true });
})();
