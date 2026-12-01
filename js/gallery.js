/* The 3D work gallery. Reads the list in assets/work/work.js and builds the section;
   it stays hidden when the list is empty. */
(function () {
  var items = window.WORK || [];
  if (!items.length) return;
  var grid = document.getElementById('gallery-grid');
  items.forEach(function (it) {
    var f = document.createElement('figure'), img = document.createElement('img');
    img.src = 'assets/work/' + it.file; img.alt = it.title || ''; img.loading = 'lazy'; img.decoding = 'async';
    f.appendChild(img);
    if (it.title || it.note) {
      var cap = document.createElement('figcaption'), b = document.createElement('strong');
      b.textContent = it.title || '';
      cap.appendChild(b);
      if (it.note) cap.appendChild(document.createTextNode(' ' + it.note));
      f.appendChild(cap);
    }
    grid.appendChild(f);
  });
  document.getElementById('gallery').hidden = false;
  document.getElementById('nav-gallery').hidden = false;
})();
