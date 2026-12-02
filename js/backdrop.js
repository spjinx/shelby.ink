/* The flower video behind the page: flowers open in black and white, then take a blue wash.
   Nothing is downloaded until this script runs, which is after the page has loaded.
   It fades in once it is actually playing, and dims as you scroll into the page so the
   text stays easy to read. With motion turned off, or autoplay refused, a still frame shows. */
(function () {
  var v = document.querySelector('.backdrop');
  if (!v) return;

  var ticking = false;
  function dim() {
    ticking = false;
    var k = Math.min(1, scrollY / (innerHeight * .7));          // 0 at the top, 1 once the hero has gone
    v.style.setProperty('--backdrop', (1 - k * .68).toFixed(3));
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(dim); } }, { passive: true });
  dim();

  function still() { v.poster = v.getAttribute('data-poster'); v.classList.add('on'); }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return still();
  [].forEach.call(v.querySelectorAll('source'), function (s) { s.src = s.getAttribute('data-src'); });
  v.addEventListener('playing', function () { v.classList.add('on'); }, { once: true });
  v.addEventListener('error', still, true);
  v.load();
  // "Pause motion" (js/reveal.js) holds the video on its current frame
  function run() {
    if (document.documentElement.classList.contains('still')) { v.pause(); if (!v.currentTime) v.poster = v.getAttribute('data-poster'); v.classList.add('on'); return; }
    var p = v.play();
    if (p && p.catch) p.catch(still);
  }
  run();
  document.addEventListener('motion-change', run);

  // Don't decode video nobody can see.
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) v.pause();
    else run();
  });
})();
