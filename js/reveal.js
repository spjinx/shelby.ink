/* Scroll reactions, shared by every page.
   1. Ink underlines and button rows get the class "seen" the first time they scroll into view;
      the stylesheet does the drawing.
   2. The navigation marks the section you are currently reading.
   3. The Projects menu closes when you pick something, click elsewhere or press Escape.
   4. A "Pause motion" control in the navigation stops what moves by itself (the ink under the
      header, the flower video, the ink from the pointer). The choice is remembered. */
(function () {
  var menu = document.querySelector('details.menu');
  if (menu) {
    document.addEventListener('click', function (e) { if (menu.open && (!menu.contains(e.target) || e.target.closest('.menu-list a'))) menu.open = false; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
  }

  var nav = document.querySelector('.top nav'), root = document.documentElement;
  if (nav && !matchMedia('(prefers-reduced-motion: reduce)').matches) {       // with reduced motion nothing moves, so there is nothing to pause
    var control = document.createElement('button'), still = false;
    try { still = localStorage.getItem('motion') === 'paused'; } catch (e) {}
    control.type = 'button'; control.className = 'motion';
    var set = function (on, remember) {
      still = on;
      root.classList.toggle('still', on);
      control.textContent = on ? 'Play motion' : 'Pause motion';
      control.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (remember) { try { localStorage.setItem('motion', on ? 'paused' : 'playing'); } catch (e) {} }
      document.dispatchEvent(new Event('motion-change'));
    };
    control.addEventListener('click', function () { set(!still, true); });
    nav.appendChild(control);
    set(still, false);
  }

  var targets = document.querySelectorAll('h2, .stroke, .actions');
  if (!('IntersectionObserver' in window)) {
    [].forEach.call(targets, function (el) { el.classList.add('seen'); });
    return;
  }
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: .6 });
  [].forEach.call(targets, function (el) { seen.observe(el); });

  var links = {};
  [].forEach.call(document.querySelectorAll('nav a[href^="#"]'), function (a) { links[a.getAttribute('href').slice(1)] = a; });
  [].forEach.call(document.querySelectorAll('nav [data-section]'), function (el) {     // one nav item can stand for several sections
    el.getAttribute('data-section').split(' ').forEach(function (id) { links[id] = el; });
  });
  var here = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var a = links[e.target.id];
      if (!a || !e.isIntersecting) return;
      for (var id in links) links[id].classList.toggle('here', links[id] === a);
    });
  }, { rootMargin: '-45% 0px -50% 0px' });               // a thin band across the middle of the window
  [].forEach.call(document.querySelectorAll('section[id]'), function (s) { if (links[s.id]) here.observe(s); });
})();
