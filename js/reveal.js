/* Scroll reactions, shared by every page.
   1. Ink underlines and button rows get the class "seen" the first time they scroll into view;
      the stylesheet does the drawing.
   2. The navigation marks the section you are currently reading. */
(function () {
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
  var here = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var a = links[e.target.id];
      if (!a || !e.isIntersecting) return;
      for (var id in links) links[id].classList.toggle('here', links[id] === a);
    });
  }, { rootMargin: '-45% 0px -50% 0px' });               // a thin band across the middle of the window
  [].forEach.call(document.querySelectorAll('section[id]'), function (s) { if (links[s.id]) here.observe(s); });
})();
