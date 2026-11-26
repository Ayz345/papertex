/* PaperTeX — the maths on the home page, typeset by the editor's own engine.

   Every formula on the home page is written as LaTeX in a
   data-tex attribute and drawn here by js/math.js, the renderer the editor
   uses: display-size integrals with their limits where TeX puts them, math
   italic letters, scripts by TeX's rules. Hand-made HTML (∫ with <sub> and
   <sup>) cannot do that, and looked it.

     <span data-tex="x^2"></span>                    in a line of text
     <span data-tex="\int_0^1 f" data-display></span> a displayed equation

   The text inside the element is the fallback without scripts; it is
   replaced. aria-label (or data-say) is what a screen reader reads.

   A face is fetched only once something uses it, and a formula measured in
   a fallback face is laid out wrong. So nothing is typeset until every
   maths face is in; PT.landingTex.ready resolves after that, and the home
   page copies its sheets into the background only then (js/landing.js).

   data-build on a displayed integral splits it into the steps the
   Equations room types one by one: the sign (data-k 1), its lower and upper
   limits (2 and 3, as empty slots first), then runs of the atoms after it,
   counted in data-build: "4:2 5:*" — two atoms for step 4, the rest for 5. */
(function () {
  'use strict';
  var M = window.PT && PT.math;
  var FACES = ['"PaperTeX"', '"PaperTeX Math"', '"PaperTeX AMS"', '"PaperTeX Size1"', '"PaperTeX Size2"'];

  function fontsIn() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var asked = FACES.map(function (f) { return document.fonts.load('16px ' + f, 'x∫∑√⟨').catch(function () {}); });
    return Promise.all(asked).then(function () { return document.fonts.ready; });
  }

  function tagBuild(box, spec) {
    var root = box.querySelector('.mroot');
    var big = root && root.querySelector(':scope > .mbigi');
    if (!big) return;
    function mark(n, k, cls) { if (n) { n.setAttribute('data-k', k); n.classList.add(cls); } }
    mark(big.querySelector(':scope > .mbigop'), 1, 'b');
    mark(big.querySelector('.milim > .msubr'), 2, 'slot');
    mark(big.querySelector('.milim > .msupr'), 3, 'slot');
    var rest = [], n = big.nextElementSibling;
    for (; n; n = n.nextElementSibling) rest.push(n);
    String(spec).trim().split(/\s+/).forEach(function (step) {
      var p = step.split(':'), k = p[0], take = p[1] === '*' ? rest.length : +p[1];
      rest.splice(0, take).forEach(function (a) { mark(a, k, 'b'); });
    });
  }

  function typeset(scope) {
    [].slice.call((scope || document).querySelectorAll('[data-tex]')).forEach(function (box) {
      var tex = box.getAttribute('data-tex'), display = box.hasAttribute('data-display');
      var say = box.getAttribute('data-say') || box.getAttribute('aria-label') || box.textContent.replace(/\s+/g, ' ').trim();
      var r;
      try { r = M.parseTex(tex); } catch (e) { return; }   /* keep the fallback */
      box.classList.add('tex', display ? 'tex-d' : 'tex-i');
      if (display) M.renderStatic(box, r, true);
      else M.renderInline(box, r);
      box.setAttribute('role', 'img');
      box.setAttribute('aria-label', say);
      if (box.hasAttribute('data-build')) tagBuild(box, box.getAttribute('data-build'));
    });
  }

  window.PT = window.PT || {};
  PT.landingTex = {
    typeset: typeset,
    ready: M ? fontsIn().then(function () { typeset(document); }) : Promise.resolve()
  };
})();
