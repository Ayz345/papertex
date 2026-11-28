/* PaperTeX — arriving in the editor from the home page.

   "Start writing" on the home page ends with the page you will write on
   already drawn where this page puts it (js/landing.js toEditor), and
   leaves that place in sessionStorage ('papertex.handoff'). Here the page
   is taken from exactly there into its real place, and the top bar and
   the two panels come in around it (css/arrive.css). Only on that one
   move, within a few seconds of it, and never with reduced motion. */
(function () {
  'use strict';
  var KEY = 'papertex.handoff', from = null;
  try { from = JSON.parse(sessionStorage.getItem(KEY) || 'null'); sessionStorage.removeItem(KEY); } catch (e) { return; }
  if (!from || !(Date.now() - from.t < 5000) || !(from.w > 0)) return;
  try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
  var root = document.documentElement;
  root.classList.add('arrive');
  var paper = null;
  /* the page keeps no rise-in of its own afterwards (css/app.css paper-in) */
  function done() { if (paper) paper.style.animation = 'none'; root.classList.remove('arrive', 'arrived'); }
  function go() {
    paper = document.getElementById('paper');
    var r = paper && paper.getBoundingClientRect();
    if (!r || !r.width || !paper.animate) { done(); return; }
    var s = from.w / r.width, dx = from.x - r.left, dy = from.y - r.top;
    paper.animate([
      { transform: 'translate(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px) scale(' + s.toFixed(4) + ')' },
      { transform: 'none' }
    ], { duration: 700, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    requestAnimationFrame(function () { root.classList.add('arrived'); });
    setTimeout(done, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
