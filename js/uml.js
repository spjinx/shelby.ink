/* Makes the diagrams on a case-study page interactive.
   Every <figure class="diagram"> gets zoom buttons and can be dragged around.
   Figures marked data-select also let you pick something in them:
     - a class or component (.uml-box): it is highlighted along with everything it connects to,
       and a panel describes it, what it inherits from and its links;
     - a commit in a git graph (.uml-pick): the panel shows its date, author and message.
   A figure with data-window="1100" is wider than the page and starts showing that much of itself.
   js/gitlive.js may add commit dots later; it announces the new width with a "uml-resize" event.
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
    var lead = c ? (c.kind ? c.kind + '. ' : c.language + ' script. ') : 'Part of the framework. ';
    lines.push(['', lead + (c || e).about]);
    var up = chain(name);
    if (up.length) lines.push(['Inherits from', up.join(', then ')]);
    if (c && c.members && c.members.length) lines.push(['Main members', c.members.join(', ')]);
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
    var WB = Math.min(W, +fig.getAttribute('data-window') || W);   // how much is shown before any zooming
    var view = { x: 0, y: 0, w: WB, h: H };
    svg.removeAttribute('width'); svg.removeAttribute('height');
    svg.style.maxWidth = WB + 'px';                       // never drawn larger than it was designed
    fig.classList.add('live');

    // ---- zoom and drag: both just change which part of the picture is shown
    function apply() {
      view.w = Math.min(WB, Math.max(WB / 5, view.w)); view.h = view.w * H / WB;
      view.x = Math.min(W - view.w, Math.max(0, view.x)); view.y = Math.min(H - view.h, Math.max(0, view.y));
      svg.setAttribute('viewBox', view.x + ' ' + view.y + ' ' + view.w + ' ' + view.h);
      fig.classList.toggle('zoomed', view.w < W - .5);
      if (pans) pans.forEach(function (b) { b.hidden = view.w >= WB - .5; });   // only useful once zoomed in
      out.disabled = view.w >= WB - .5;
      inn.disabled = view.w <= WB / 5 + .5;
      reset.disabled = view.w >= WB - .5 && view.x < .5 && view.y < .5;
    }
    function zoom(factor) {
      var cx = view.x + view.w / 2, cy = view.y + view.h / 2;
      view.w /= factor; view.h = view.w * H / WB;
      view.x = cx - view.w / 2; view.y = cy - view.h / 2;
      apply();
    }
    var inn = button('Zoom in', function () { zoom(1.5); });
    var out = button('Zoom out', function () { zoom(1 / 1.5); });
    var reset = button('Reset', function () { view = { x: 0, y: 0, w: WB, h: H }; apply(); });
    var tools = document.createElement('div');
    tools.className = 'tools';
    tools.appendChild(inn); tools.appendChild(out); tools.appendChild(reset);
    if (W > WB) {                                         // a long diagram: step along it
      tools.appendChild(button('Earlier', function () { view.x -= view.w * .8; apply(); }));
      tools.appendChild(button('Later', function () { view.x += view.w * .8; apply(); }));
    }
    var pans = [['Left', -1, 0], ['Right', 1, 0], ['Up', 0, -1], ['Down', 0, 1]].map(function (p) {   // moving a zoomed picture without dragging
      var b = button(p[0], function () { view.x += p[1] * view.w * .4; view.y += p[2] * view.h * .4; apply(); });
      b.hidden = true; tools.appendChild(b); return b;
    });
    fig.insertBefore(tools, fig.firstChild);

    var drag = null, moved = false;
    svg.addEventListener('pointerdown', function (e) {
      moved = false;
      if (view.w >= W - .5) return;                       // nothing to drag while the whole picture is showing
      drag = { px: e.clientX, py: e.clientY, x: view.x, y: view.y };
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
    apply();
    svg.addEventListener('uml-resize', function (e) {      // js/gitlive.js added dots: the picture is wider now
      W = e.detail.width;
      if (e.detail.showEnd) view.x = W;                    // show the newest end; apply() keeps it in range
      apply();
    });

    svg.setAttribute('tabindex', '0');                     // with the keyboard: the arrow keys move a zoomed picture
    svg.addEventListener('keydown', function (e) {
      var step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!step || view.w >= WB - .5 || (e.target.closest && e.target.closest('.uml-pick'))) return;
      view.x += step[0] * view.w * .4; view.y += step[1] * view.h * .4; apply(); e.preventDefault();
    });

    // ---- selecting something
    if (!fig.hasAttribute('data-select')) return;
    var info = document.createElement('div');
    info.className = 'uml-info';
    info.setAttribute('aria-live', 'polite');
    fig.insertBefore(info, fig.querySelector('figcaption'));
    var boxes = [].slice.call(svg.querySelectorAll('.uml-box[data-name]'));
    var picks = [].slice.call(svg.querySelectorAll('.uml-pick'));
    var links = [].slice.call(svg.querySelectorAll('[data-from], [data-to]'));
    var current = null;

    function say(title, rows) {
      info.textContent = '';
      var head = document.createElement('p');
      if (title) { var b = document.createElement('strong'); b.textContent = title; head.appendChild(b); }
      else head.textContent = picks.length ? 'Select a commit to read it. With a keyboard, the Left and Right arrow keys move along the graph.' : 'Select a box to see what it does and what it connects to.';
      info.appendChild(head);
      (rows || []).forEach(function (line) {
        var row = document.createElement('p');
        if (line[0]) { var s = document.createElement('strong'); s.textContent = line[0] + ': '; row.appendChild(s); }
        row.appendChild(document.createTextNode(line[1]));
        info.appendChild(row);
      });
    }
    function show(name) {
      current = name;
      say(name, name ? describe(name) : null);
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
    // Commits, including dots added later. data-info holds: date | author | message.
    // The whole graph is one keyboard stop: Left and Right move along it, Home and End jump to its ends.
    function dots() {
      return [].slice.call(svg.querySelectorAll('.uml-pick')).sort(function (a, b) { return a.getAttribute('cx') - b.getAttribute('cx') || a.getAttribute('cy') - b.getAttribute('cy'); });
    }
    function choose(dot, focus) {
      dots().forEach(function (d) { d.classList.toggle('on', d === dot); d.setAttribute('tabindex', d === dot ? '0' : '-1'); });
      var p = dot.getAttribute('data-info').split('|');
      say('Commit ' + dot.getAttribute('data-name'), [['Date', p[0]], ['Author', p[1]], ['Message', p.slice(2).join('|')]]);
      var cx = +dot.getAttribute('cx');
      if (cx < view.x + 10 || cx > view.x + view.w - 10) { view.x = cx - view.w / 2; apply(); }   // bring it into view
      if (focus) dot.focus();
    }
    function prepare() {
      var all = dots();
      if (!all.length) return;
      all.forEach(function (d) {
        var p = d.getAttribute('data-info').split('|');
        d.setAttribute('role', 'button');
        d.setAttribute('aria-label', 'Commit ' + d.getAttribute('data-name') + ', ' + p[0] + ', ' + p[1]);
        if (!d.hasAttribute('tabindex')) d.setAttribute('tabindex', '-1');
      });
      if (!svg.querySelector('.uml-pick[tabindex="0"]')) all[all.length - 1].setAttribute('tabindex', '0');
    }
    svg.addEventListener('click', function (e) {
      var dot = e.target.closest ? e.target.closest('.uml-pick') : null;
      if (dot && !moved) choose(dot, false);
    });
    svg.addEventListener('keydown', function (e) {
      var dot = e.target.closest ? e.target.closest('.uml-pick') : null;
      if (!dot) return;
      if (e.key === 'Enter' || e.key === ' ') { choose(dot, false); e.preventDefault(); return; }
      var all = dots(), i = all.indexOf(dot), to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: all.length - 1 }[e.key];
      if (to === undefined) return;
      choose(all[Math.max(0, Math.min(all.length - 1, to))], true); e.preventDefault();
    });
    svg.addEventListener('uml-resize', prepare);
    prepare();
    if (boxes.length) show(null); else say(null);
  });
})();
