/* Makes the UML diagrams on a case-study page interactive.
   Every <figure class="diagram"> gets zoom buttons and can be dragged around.
   Figures marked data-select also let you pick a class: it is highlighted along with
   everything it connects to, and a panel describes it, its inheritance chain and its links.
   The facts come from the JSON block the page carries (#uml-data), so this file holds no content. */
(function () {
  var source = document.getElementById('uml-data');
  var model = source ? JSON.parse(source.textContent) : { classes: {}, engine: {}, edges: [] };

  // ---- what the panel says about a class
  function chain(name) {                                // RoomDungeon -> Node2D -> CanvasItem -> Node
    var out = [], at = (model.classes[name] || model.engine[name] || {}).extends;
    while (at) { out.push(at); at = (model.engine[at] || {}).extends; }
    return out;
  }
  function describe(name) {
    var c = model.classes[name], e = model.engine[name], lines = [];
    if (!c && !e) return lines;
    lines.push(['', (c ? c.language + ' script. ' : 'Part of Godot. ') + (c || e).about]);
    var up = chain(name);
    if (up.length) lines.push(['Inherits from', up.join(', then ')]);
    if (c && c.members.length) lines.push(['Main members', c.members.join(', ')]);
    var uses = [], usedBy = [];
    model.edges.forEach(function (d) {
      if (d.from === name) uses.push(d.label + ' ' + d.to);
      if (d.to === name) usedBy.push(d.from + ' (' + d.label + ')');
    });
    if (uses.length) lines.push(['It', uses.join('; ')]);
    if (usedBy.length) lines.push(['Used by', usedBy.join('; ')]);
    var kids = [];
    [model.classes, model.engine].forEach(function (set) { for (var k in set) if (set[k].extends === name && k.indexOf(',') < 0) kids.push(k); });
    if (kids.length) lines.push(['Extended by', kids.join(', ')]);
    return lines;
  }

  function button(label, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tool'; b.textContent = label;
    b.addEventListener('click', fn);
    return b;
  }

  [].forEach.call(document.querySelectorAll('figure.diagram'), function (fig) {
    var svg = fig.querySelector('svg.uml');
    if (!svg) return;
    var full = svg.viewBox.baseVal, W = full.width, H = full.height;
    var view = { x: 0, y: 0, w: W, h: H };
    svg.removeAttribute('width'); svg.removeAttribute('height');
    svg.style.maxWidth = W + 'px';                      // never drawn larger than it was designed
    fig.classList.add('live');

    // ---- zoom and drag: both just change which part of the picture is shown
    function apply() {
      view.w = Math.min(W, Math.max(W / 5, view.w)); view.h = view.w * H / W;
      view.x = Math.min(W - view.w, Math.max(0, view.x)); view.y = Math.min(H - view.h, Math.max(0, view.y));
      svg.setAttribute('viewBox', view.x + ' ' + view.y + ' ' + view.w + ' ' + view.h);
      var zoomed = view.w < W - .5;
      fig.classList.toggle('zoomed', zoomed);
      out.disabled = reset.disabled = !zoomed;
      inn.disabled = view.w <= W / 5 + .5;
    }
    function zoom(factor) {
      var cx = view.x + view.w / 2, cy = view.y + view.h / 2;
      view.w /= factor; view.h = view.w * H / W;
      view.x = cx - view.w / 2; view.y = cy - view.h / 2;
      apply();
    }
    var inn = button('Zoom in', function () { zoom(1.5); });
    var out = button('Zoom out', function () { zoom(1 / 1.5); });
    var reset = button('Reset', function () { view = { x: 0, y: 0, w: W, h: H }; apply(); });
    var tools = document.createElement('div');
    tools.className = 'tools';
    tools.appendChild(inn); tools.appendChild(out); tools.appendChild(reset);
    fig.insertBefore(tools, fig.firstChild);

    var drag = null, moved = false;
    svg.addEventListener('pointerdown', function (e) {
      if (view.w >= W - .5) return;                     // nothing to drag until zoomed in
      drag = { px: e.clientX, py: e.clientY, x: view.x, y: view.y }; moved = false;
    });
    svg.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var k = view.w / svg.getBoundingClientRect().width;
      var dx = (e.clientX - drag.px) * k, dy = (e.clientY - drag.py) * k;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 4 * k) return;
      if (!moved) { moved = true; svg.setPointerCapture(e.pointerId); svg.classList.add('dragging'); }
      view.x = drag.x - dx; view.y = drag.y - dy;
      apply();
    });
    ['pointerup', 'pointercancel'].forEach(function (type) {
      svg.addEventListener(type, function () { drag = null; svg.classList.remove('dragging'); });
    });
    svg.addEventListener('keydown', function (e) {       // arrow keys move a zoomed diagram
      var step = view.w / 6, map = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!map || view.w >= W - .5) return;
      view.x += map[0] * step; view.y += map[1] * step; apply(); e.preventDefault();
    });
    apply();

    // ---- selecting a class
    if (!fig.hasAttribute('data-select')) return;
    var info = document.createElement('div');
    info.className = 'uml-info';
    info.setAttribute('aria-live', 'polite');
    fig.insertBefore(info, fig.querySelector('figcaption'));
    var boxes = [].slice.call(svg.querySelectorAll('.uml-box[data-name]'));
    var links = [].slice.call(svg.querySelectorAll('[data-from], [data-to]'));
    var current = null;

    function show(name) {
      current = name;
      info.textContent = '';
      var p = document.createElement('p');
      if (!name) {
        p.textContent = 'Select a class to see what it does and what it connects to.';
        info.appendChild(p);
      } else {
        var head = document.createElement('p'), b = document.createElement('strong');
        b.textContent = name; head.appendChild(b); info.appendChild(head);
        describe(name).forEach(function (line) {
          var row = document.createElement('p');
          if (line[0]) { var s = document.createElement('strong'); s.textContent = line[0] + ': '; row.appendChild(s); }
          row.appendChild(document.createTextNode(line[1]));
          info.appendChild(row);
        });
      }
      var near = {}, line = {};                          // line: the selected class and everything it inherits from
      if (name) { line[name] = true; chain(name).forEach(function (a) { line[a] = true; }); }
      links.forEach(function (el) {
        var f = el.getAttribute('data-from'), t = el.getAttribute('data-to');
        var on = !!name && (f === name || t === name || (line[t] && t !== name && (f ? line[f] : true)));
        el.classList.toggle('on', on);
        if (on) { if (f) near[f] = true; if (t) near[t] = true; }
      });
      boxes.forEach(function (g) {
        var n = g.getAttribute('data-name');
        g.classList.toggle('on', n === name);
        g.classList.toggle('near', !!near[n] && n !== name);
        g.setAttribute('aria-pressed', n === name ? 'true' : 'false');
      });
      svg.classList.toggle('has-selection', !!name);
    }
    boxes.forEach(function (g) {
      var name = g.getAttribute('data-name');
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', name);
      g.addEventListener('click', function () { if (!moved) show(current === name ? null : name); });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { show(current === name ? null : name); e.preventDefault(); }
        if (e.key === 'Escape') show(null);
      });
    });
    show(null);
  });
})();
