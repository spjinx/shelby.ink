/* An ink wash behind the site name.
   When the name is hovered (or focused), ink bleeds out behind the letters the way it does on
   wet paper: one stain with a dense dark core, paler pools past both ends, a darker line where
   the edge dried, and a few flung specks. When the pointer leaves, it draws back in slowly.
   The stain is worked out once as two fields of "how much ink is here" (the pale wash and the
   dark core, each with its own ragged shape); each frame only decides how far the ink has spread. The letters turn white while the core is dark (class "inked").
   With motion turned off, or without scripts, the stylesheet's plain blot is used instead. */
(function () {
  var mark = document.querySelector('.mark');
  if (!mark || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var canvas = document.createElement('canvas');
  if (!canvas.getContext) return;
  var PAD_X = 78, PAD_Y = 40;                            // room around the name for the stain to spread into
  var EDGE = 40, DEEP = 100, DENSE = 120;                // field values: where the wash starts and deepens, where the core turns solid
  var g = canvas.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2), W = 0, H = 0, pw = 0, ph = 0;
  canvas.className = 'mark-ink';
  canvas.setAttribute('aria-hidden', 'true');
  mark.appendChild(canvas);
  mark.classList.add('ink-live');

  var rgb = [11, 17, 32];
  (function () {                                         // the ink is the page's dark colour
    var probe = document.createElement('i');
    probe.style.color = 'var(--background)';
    mark.appendChild(probe);
    var m = getComputedStyle(probe).color.match(/[\d.]+/g);
    if (m && m.length >= 3) rgb = [+m[0], +m[1], +m[2]];
    mark.removeChild(probe);
  })();

  var seed = 7919;                                       // fixed, so the stain has the same shape on every visit
  function rnd(a, b) {
    seed = seed + 0x6D2B79F5 | 0;
    var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return a + ((t ^ t >>> 14) >>> 0) / 4294967296 * (b - a);
  }
  // Smooth noise: random values on a grid, blended between grid points.
  function noise(cols, rows) {
    var v = [], i;
    for (i = 0; i < (cols + 2) * (rows + 2); i++) v.push(rnd(0, 1));
    return function (x, y) {                             // x, y in grid cells
      var x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, at = y0 * (cols + 2) + x0;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      var top = v[at] + (v[at + 1] - v[at]) * fx, low = v[at + cols + 2] + (v[at + cols + 3] - v[at + cols + 2]) * fx;
      return top + (low - top) * fy;
    };
  }

  // alpha for each amount of ink. Wash: nothing, a darker dried edge, a pale pool, a deeper pool. Core: a soft edge, then solid.
  var washTone = new Uint8Array(1024), coreTone = new Uint8Array(1024);
  (function () {
    function mix(a, b, t) { t = Math.min(1, Math.max(0, t)); return a + (b - a) * t; }
    for (var i = 0; i < 1024; i++) {
      var v = i / 4;
      washTone[i] = 255 * (v < EDGE ? mix(0, .5, (v - EDGE + 3) / 3) : v < DEEP ? mix(.5, .22, (v - EDGE - 2) / 4) : mix(.22, .42, (v - DEEP) / 3));
      coreTone[i] = 255 * (v < DENSE ? mix(0, .5, (v - DENSE + 16) / 16) : mix(.5, .96, (v - DENSE) / 8));
    }
  })();

  var wash = null, core = null, grain = null, image = null, specks = [], level = 0, on = false, raf = 0;
  function build() {
    var nameW = mark.offsetWidth, nameH = mark.offsetHeight, i, x, y;
    W = nameW + PAD_X * 2; H = nameH + PAD_Y * 2; pw = Math.round(W * dpr); ph = Math.round(H * dpr);
    canvas.style.cssText = 'left:' + -PAD_X + 'px;top:' + -PAD_Y + 'px;width:' + W + 'px;height:' + H + 'px';
    canvas.width = pw; canvas.height = ph;
    var cx = W / 2, cy = H / 2, A = nameW / 2, B = nameH / 2;

    // paint "how much ink" in white on black; overlapping patches add up. Returns the red channel.
    function layer(paint) {
      var off = document.createElement('canvas'), k = off.getContext('2d');
      off.width = pw; off.height = ph;
      k.fillStyle = '#000'; k.fillRect(0, 0, pw, ph);
      k.globalCompositeOperation = 'lighter';
      k.scale(dpr, dpr);
      paint(k, function (px, py, r, squash, strength) {
        k.save(); k.translate(px, py); k.scale(1, squash);
        var grad = k.createRadialGradient(0, 0, 0, 0, 0, r);
        grad.addColorStop(0, 'rgba(255,255,255,' + strength + ')');
        grad.addColorStop(.6, 'rgba(255,255,255,' + strength * .45 + ')');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        k.fillStyle = grad; k.beginPath(); k.arc(0, 0, r, 0, 6.2832); k.fill(); k.restore();
      });
      return k.getImageData(0, 0, pw, ph).data;
    }
    var cores = Math.max(5, Math.round(nameW / 14));
    var coreData = layer(function (k, patch) {
      for (i = 0; i < cores; i++)                        // the core runs the whole length of the name, thicker in places
        patch(cx - A - 2 + (nameW + 4) * (i + .5) / cores, cy + rnd(-3, 4), B * rnd(1.7, 2.7), 1, .8);
      k.lineCap = 'round';                               // a few fine streaks where its edge feathers
      for (i = 0; i < 4; i++) {
        var fx = cx + rnd(-A * .9, A * .9), up = i % 2 ? 1 : -1, lean = rnd(-.5, .5);
        for (var j = 0; j < 7; j++) {
          var an = lean + rnd(-.45, .45), len = rnd(5, 15), sx = fx + rnd(-9, 9), sy = cy + up * B * rnd(1.1, 1.4);
          k.strokeStyle = 'rgba(255,255,255,' + rnd(.3, .5) + ')'; k.lineWidth = rnd(.9, 1.8);
          k.beginPath(); k.moveTo(sx, sy); k.lineTo(sx + Math.sin(an) * len, sy + up * Math.cos(an) * len); k.stroke();
        }
      }
    });
    var washData = layer(function (k, patch) {
      for (i = 0; i < 4; i++) patch(cx - A + nameW * (i + .5) / 4, cy, B * 2.6, 1, .55);   // under the core
      for (i = 0; i < 9; i++) {                          // pools reaching past both ends, uneven on purpose
        var side = i % 2 ? 1 : -1;
        patch(cx + side * (A + rnd(-4, PAD_X * .5)), cy + rnd(-B * 1.2, B * 1.3), rnd(17, 30), rnd(.7, 1), rnd(.5, .95));
      }
      for (i = 0; i < 4; i++) patch(cx + rnd(-A, A), cy + (i % 2 ? 1 : -1) * rnd(B * 1.1, B * 1.7), rnd(13, 20), .85, rnd(.5, .8));
    });

    var big = noise(Math.ceil(W / 11), Math.ceil(H / 11)), other = noise(Math.ceil(W / 16), Math.ceil(H / 16)), small = noise(Math.ceil(W / 4), Math.ceil(H / 4));
    wash = new Float32Array(pw * ph); core = new Float32Array(pw * ph); grain = new Float32Array(pw * ph);
    for (y = 0; y < ph; y++) for (x = 0; x < pw; x++) {
      var n = y * pw + x, ux = x / dpr, uy = y / dpr, fine = small(ux / 4, uy / 4);
      core[n] = coreData[n * 4] * (.42 + .95 * big(ux / 11, uy / 11) + .16 * fine);     // each layer gets its own ragged spread
      wash[n] = washData[n * 4] * (.45 + .9 * other(ux / 16, uy / 16) + .12 * fine);
      grain[n] = .7 + .6 * fine;                                                        // mottling inside the paler ink
    }
    image = g.createImageData(pw, ph);
    for (n = 0; n < pw * ph; n++) { image.data[n * 4] = rgb[0]; image.data[n * 4 + 1] = rgb[1]; image.data[n * 4 + 2] = rgb[2]; }
    specks = [];
    for (i = 0; i < 18; i++) specks.push([cx + rnd(-A - PAD_X * .8, A + PAD_X * .8), cy + rnd(-B * 2.6, B * 2.9), rnd(.6, 2.3), rnd(.55, .95), rnd(.55, .9)]);
  }

  function frame() {
    raf = 0;
    level += ((on ? 1 : 0) - level) * (on ? .07 : .016);            // spreads quickly, draws back slowly
    var px = image.data, n = pw * ph, i, a;
    var late = Math.max(0, (level - .12) / .88), c;                  // the core goes down first, the wash follows it out
    for (i = 0; i < n; i++) {
      a = washTone[Math.min(1023, wash[i] * late * 4 | 0)] * grain[i];
      c = coreTone[Math.min(1023, core[i] * level * 4 | 0)];
      px[i * 4 + 3] = c > a ? c : a;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.putImageData(image, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = 'rgb(' + rgb.join(',') + ')';
    specks.forEach(function (s) {                                    // specks land once the stain is mostly out
      var t = Math.min(1, Math.max(0, (level - s[4] * .8) / .2));
      if (t <= 0) return;
      g.globalAlpha = s[3] * t; g.beginPath(); g.arc(s[0], s[1], s[2] * (.5 + .5 * t), 0, 6.2832); g.fill();
    });
    g.globalAlpha = 1;
    mark.classList.toggle('inked', level > .6);                      // white letters only while the core behind them is dark
    var settled = on ? level > .998 : level < .004;
    if (!settled) raf = requestAnimationFrame(frame);
    else if (!on) { level = 0; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, pw, ph); }
  }

  function start() { on = true; if (!core || mark.offsetWidth + PAD_X * 2 !== W) build(); if (!raf) raf = requestAnimationFrame(frame); }
  function stop() { on = false; if (core && !raf) raf = requestAnimationFrame(frame); }
  mark.addEventListener('mouseenter', start);
  mark.addEventListener('mouseleave', stop);
  mark.addEventListener('focus', start);
  mark.addEventListener('blur', stop);
})();
