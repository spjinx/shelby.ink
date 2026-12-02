/* A framed gallery that scrolls sideways, used on case-study pages.
   Markup: <div class="viewer"> holding one <figure> per item (image or video).
   Without scripts the figures simply stack.
   With scripts the frame keeps one fixed size. The current item sits on the left, and the
   edge of the next one shows on the right, darkened and blurred. Next and Previous go round
   in a loop; clicking the edge also moves on. The stylesheet does the sliding. */
(function () {
  [].forEach.call(document.querySelectorAll('.viewer'), function (viewer) {
    var slides = [].slice.call(viewer.querySelectorAll('figure'));
    var n = slides.length;
    if (n < 2) return;
    var at = 0, busy = false;
    var SLIDE_MS = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 600;   // matches the stylesheet

    var stage = document.createElement('div');
    stage.className = 'viewer-stage';
    viewer.insertBefore(stage, slides[0]);
    slides.forEach(function (s) { stage.appendChild(s); });

    var caption = document.createElement('p');
    caption.className = 'viewer-caption';
    caption.setAttribute('aria-live', 'polite');
    var count = document.createElement('p');
    count.className = 'viewer-count';
    function button(label, fn) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'tool'; b.textContent = label;
      b.addEventListener('click', fn);
      return b;
    }
    var bar = document.createElement('div');
    bar.className = 'viewer-bar';
    bar.appendChild(button('Previous', function () { go(-1); }));
    bar.appendChild(count);
    bar.appendChild(button('Next', function () { go(1); }));
    viewer.appendChild(caption);
    viewer.appendChild(bar);
    viewer.classList.add('live');
    viewer.tabIndex = 0;

    function offset(k) { return ((k - at) % n + n) % n; }          // 0 = current, 1 = next, ...
    // Put a slide somewhere at once, without it sliding there.
    function jump(slide, pos) {
      slide.classList.add('jump');
      slide.setAttribute('data-pos', pos);
      void slide.offsetWidth;                                        // make the browser apply it now
      slide.classList.remove('jump');
    }
    function settle() {
      slides.forEach(function (s, k) {
        var o = offset(k), video = s.querySelector('video');
        var pos = o === 0 ? 'current' : (o === 1 ? 'peek' : 'wait');
        if (pos !== 'current' && s.getAttribute('data-pos') === 'gone') jump(s, 'wait');   // come back round from the right
        s.setAttribute('data-pos', pos);
        s.setAttribute('aria-hidden', o === 0 ? 'false' : 'true');
        if (video) { video.controls = o === 0; if (o !== 0) video.pause(); }
      });
      var cap = slides[at].querySelector('figcaption');
      caption.innerHTML = cap ? cap.innerHTML : '';
      count.textContent = (at + 1) + ' of ' + n;
    }
    function go(step) {
      if (busy) return;
      busy = true;
      var leaving = slides[at];
      if (step > 0 || n === 2) {                                     // forward: current leaves to the left
        at = (at + 1) % n;
        leaving.setAttribute('data-pos', 'gone');
        slides.forEach(function (s, k) { if (s !== leaving) s.setAttribute('data-pos', offset(k) === 0 ? 'current' : (offset(k) === 1 ? 'peek' : 'wait')); });
      } else {                                                       // back: the previous one enters from the left
        at = (at - 1 + n) % n;
        jump(slides[at], 'gone');
        slides.forEach(function (s, k) { s.setAttribute('data-pos', offset(k) === 0 ? 'current' : (offset(k) === 1 ? 'peek' : 'wait')); });
      }
      setTimeout(function () { settle(); busy = false; }, SLIDE_MS + 30);
    }

    stage.addEventListener('click', function (e) {
      var fig = e.target.closest('figure');
      if (fig && fig.getAttribute('data-pos') === 'peek') go(1);
    });
    viewer.addEventListener('keydown', function (e) {
      if (e.target.tagName === 'VIDEO') return;                     // leave the video's own keys alone
      if (e.key === 'ArrowLeft') { go(-1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { go(1); e.preventDefault(); }
    });
    slides.forEach(function (s, k) { jump(s, offset(k) === 0 ? 'current' : (offset(k) === 1 ? 'peek' : 'wait')); });
    settle();
  });
})();
