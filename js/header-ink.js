/* Ink blots spattered below the two ends of the header, shared by every page.
   Each blot is drawn the way ink lands on paper: a round body whose edge breaks into
   short spikes, with a mottled surface (the #blot filter in the page). Sizes run from
   a few large blots down to flecks, as if flung in an arc. Purely decoration. */
(function () {
  var bar = document.querySelector('.top');
  if (!bar) return;
  var NS = 'http://www.w3.org/2000/svg';

  var seed = 20261201;                               // fixed, so the spatter is the same on every visit
  function rnd() {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }

  // [x, y, radius] inside a 250 x 200 box whose top-left corner sits under the end of the bar.
  var BLOTS = [
    [48, 44, 20], [150, 34, 12], [72, 122, 15],                                  // large
    [104, 72, 7], [22, 98, 6], [182, 84, 8], [122, 130, 5], [30, 152, 5], [208, 40, 5],   // medium
    [88, 22, 2.5], [132, 58, 2], [160, 112, 3], [12, 62, 2], [96, 162, 2.5], [202, 122, 2],
    [230, 72, 1.8], [54, 178, 2], [142, 162, 1.5], [238, 22, 2.2], [176, 148, 1.6], [8, 130, 1.6]   // flecks
  ];

  // The outline of one blot: a slightly squashed circle with spikes where the ink ran out.
  function outline(cx, cy, r) {
    var n = Math.max(14, Math.round(r * 3.2)), squash = .86 + rnd() * .2, tilt = rnd() * 3.14, pts = [], i;
    for (i = 0; i < n; i++) {
      var a = i / n * 6.2832, rr = r * (.96 + rnd() * .07);
      if (r > 4 && rnd() < .1) rr += r * (.08 + rnd() * .16);                    // a spike
      var x = Math.cos(a) * rr, y = Math.sin(a) * rr * squash;
      pts.push([cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)]);
    }
    var d = '', m;
    for (i = 0; i < n; i++) {                        // smooth through the midpoints so spikes stay soft
      var p = pts[i], q = pts[(i + 1) % n];
      m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      d += (i ? 'Q' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' ' : 'M') + m[0].toFixed(1) + ' ' + m[1].toFixed(1);
    }
    return d + 'Q' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1) + ' ' + ((pts[0][0] + pts[1][0]) / 2).toFixed(1) + ' ' + ((pts[0][1] + pts[1][1]) / 2).toFixed(1) + 'Z';
  }

  var paths = BLOTS.map(function (b) { return outline(b[0], b[1], b[2]); });
  ['left', 'right'].forEach(function (side) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 250 200');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'blots ' + side);
    var g = document.createElementNS(NS, 'g');
    g.setAttribute('fill', 'currentColor');
    g.setAttribute('filter', 'url(#blot)');
    paths.forEach(function (d) {
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      g.appendChild(p);
    });
    svg.appendChild(g);
    bar.appendChild(svg);
  });
})();
