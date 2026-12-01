/* The 3D work gallery. Reads the list in assets/work/work.js and builds the section;
   it stays hidden when the list is empty. Pictures start black and white and colour in on scroll. */
(function () {
    var items = window.WORK || [];
    if (!items.length) return;
    var grid = document.getElementById('gallery-grid');
    var watch = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('inked'); watch.unobserve(e.target); } });
    }, { threshold: .35 }) : null;
    items.forEach(function (it) {
      var f = document.createElement('figure'), ph = document.createElement('div');
      ph.className = 'ph';
      ['bw', 'col'].forEach(function (cls) {             // same file twice: one download, two layers
        var img = document.createElement('img');
        img.src = 'assets/work/' + it.file; img.className = cls; img.loading = 'lazy'; img.decoding = 'async';
        img.alt = cls === 'bw' ? (it.title || '') : '';
        ph.appendChild(img);
      });
      f.appendChild(ph);
      if (it.title || it.note) {
        var cap = document.createElement('figcaption'), b = document.createElement('strong');
        b.textContent = it.title || '';
        cap.appendChild(b);
        if (it.note) cap.appendChild(document.createTextNode(' ' + it.note));
        f.appendChild(cap);
      }
      grid.appendChild(f);
      if (watch) watch.observe(f); else f.classList.add('inked');
    });
    document.getElementById('gallery').hidden = false;
    document.getElementById('nav-gallery').hidden = false;
})();
