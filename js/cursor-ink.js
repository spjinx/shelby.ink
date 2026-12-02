/* Ink that drips from the pointer.
   Drops fall off the pointer as it moves over the page. Each one flies for a moment, then lands
   as a splat. How it lands depends on how the pointer was moving:
     - resting or slow: round blots straight below, some with a run of ink down the page;
     - fast: long splats thrown along the direction of travel;
     - whipped around (a sudden change of direction): a burst flung the way the pointer WAS going.
   Every splat is different (shape, rays, flecks, strength) and fades out after about five seconds.
   Splats still on screen are handed to the next page through sessionStorage, so the ink carries
   across a link. Only for a mouse or trackpad, and not when reduced motion is asked for. */
(function () {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var canvas = document.createElement('canvas');
  if (!canvas.getContext) return;
  var KEY = 'cursor-ink', LIFE = 5000, FADE = 1500, MOST = 60, GRAVITY = .42;
  var g = canvas.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2), W = 0, H = 0;
  canvas.className = 'cursor-ink';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  function size() { W = innerWidth; H = innerHeight; canvas.width = W * dpr; canvas.height = H * dpr; }
  size();
  addEventListener('resize', function () { size(); wake(); });

  function dice(seed) {                                  // a repeatable random source, so a splat can be redrawn on the next page
    return function () {
      seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // ---- one splat, drawn once onto its own small canvas
  // s: x, y (page position), r (size), dir (angle it was thrown at), stretch (1 = round), a (strength), seed, born, run (length of drip)
  function draw(s) {
    var R = dice(s.seed), r = s.r, reach = r * (2.4 + s.stretch * 2.4) + 8, c = document.createElement('canvas'), k = c.getContext('2d'), i, a, d;
    c.width = c.height = Math.ceil(reach * 2 * dpr);
    k.scale(dpr, dpr); k.translate(reach, reach); k.rotate(s.dir);
    k.fillStyle = '#000';
    var spread = Math.PI / Math.pow(s.stretch, 1.1), long = 1 + (s.stretch - 1) * .45;     // round splats throw ink all around, fast ones mostly forwards
    function aim() { return R() < .3 ? R() * 6.2832 : (R() - R()) * spread; }   // mostly forwards, some anywhere
    // body: a blot with a wandering edge
    var n = 22, pts = [], squash = 1 / Math.sqrt(long);
    for (i = 0; i < n; i++) { a = i / n * 6.2832; d = r * (.74 + R() * .34); pts.push([Math.cos(a) * d * long, Math.sin(a) * d * squash]); }
    k.beginPath();
    for (i = 0; i <= n; i++) {
      var p = pts[i % n], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      if (i === 0) k.moveTo(mx, my); else k.quadraticCurveTo(p[0], p[1], mx, my);
    }
    k.fill();
    // rays: thin spikes running out of the blot, some ending in a bead
    var rays = 7 + R() * 12 | 0;
    for (i = 0; i < rays; i++) {
      a = aim(); var from = r * .55, len = r * (.5 + R() * 1.2) * Math.sqrt(s.stretch), wide = r * (.05 + R() * .12), ca = Math.cos(a), sa = Math.sin(a);
      k.beginPath();
      k.moveTo(ca * from - sa * wide, sa * from + ca * wide);
      k.lineTo(ca * (from + len), sa * (from + len));
      k.lineTo(ca * from + sa * wide, sa * from - ca * wide);
      k.fill();
      if (R() < .45) { k.beginPath(); k.arc(ca * (from + len + 1), sa * (from + len + 1), .5 + R() * r * .09, 0, 6.2832); k.fill(); }
    }
    // flecks: separate round drops thrown clear of the blot
    var flecks = 2 + R() * (4 + r * .55) | 0;
    for (i = 0; i < flecks; i++) {
      a = aim(); d = r * (1.25 + R() * R() * 2.6) * (.6 + s.stretch * .5);
      k.globalAlpha = .6 + R() * .4;
      k.beginPath(); k.arc(Math.cos(a) * d, Math.sin(a) * d, .6 + R() * R() * r * .3, 0, 6.2832); k.fill();
    }
    // spray: a fine mist
    var mist = 8 + R() * 26 | 0;
    for (i = 0; i < mist; i++) {
      a = aim() * 1.3; d = r * (.9 + R() * 2.6) * (.6 + s.stretch * .5);
      k.globalAlpha = .3 + R() * .5;
      k.beginPath(); k.arc(Math.cos(a) * d, Math.sin(a) * d, .3 + R() * .6, 0, 6.2832); k.fill();
    }
    // grain: pinholes in the blot, like ink on rough paper
    k.globalCompositeOperation = 'destination-out';
    for (i = 0; i < r * 1.6; i++) {
      a = R() * 6.2832; d = R() * r * .8;
      k.globalAlpha = .25 + R() * .4;
      k.beginPath(); k.arc(Math.cos(a) * d * long, Math.sin(a) * d * squash, .3 + R() * .7, 0, 6.2832); k.fill();
    }
    s.img = c; s.reach = reach;
  }

  var splats = [], drops = [], raf = 0;
  function land(x, y, vx, vy, size) {
    var speed = Math.sqrt(vx * vx + vy * vy), round = speed < 7;
    var s = { x: x, y: y, r: size * (2 + Math.random() * 1.6), dir: Math.atan2(vy, vx), stretch: 1 + Math.min(1.1, Math.max(0, speed - 5) / 14),
              a: .35 + Math.random() * .65, seed: Math.random() * 1e9 | 0, born: Date.now(), run: round && Math.random() < .5 ? 14 + Math.random() * 46 : 0 };
    splats.push(s);
    if (splats.length > MOST) splats.shift();
  }
  function drop(x, y, vx, vy, size, air) {
    if (document.documentElement.classList.contains('still')) return;       // "Pause motion" is on
    drops.push({ x: x, y: y, vx: vx, vy: vy, r: size, air: air }); wake();
  }

  function frame() {
    raf = 0;
    var now = Date.now(), sx = scrollX, sy = scrollY, i, s, d;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.fillStyle = g.strokeStyle = '#000'; g.lineCap = 'round';
    for (i = splats.length - 1; i >= 0; i--) {
      s = splats[i];
      var age = now - s.born;
      if (age >= LIFE) { splats.splice(i, 1); continue; }
      if (!s.img) draw(s);
      var x = s.x - sx, y = s.y - sy, pop = age < 130 ? .5 + .5 * age / 130 : 1, half = s.reach * pop;   // it splashes outwards as it lands
      if (y + s.reach + s.run < 0 || y - s.reach > H) continue;
      g.globalAlpha = s.a * Math.min(1, (LIFE - age) / FADE);
      g.drawImage(s.img, x - half, y - half, half * 2, half * 2);
      if (s.run) {                                       // a run of ink creeping down from the blot
        var len = s.run * Math.min(1, age / 1700), wide = Math.max(1.4, s.r * .2);
        var end = y + s.r * .6 + len;
        g.lineWidth = wide;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x, end); g.stroke();
        g.beginPath(); g.arc(x, end, wide * .85, 0, 6.2832); g.fill();
      }
    }
    g.globalAlpha = .9;
    for (i = drops.length - 1; i >= 0; i--) {            // drops still in the air
      d = drops[i];
      d.vy += GRAVITY; d.x += d.vx; d.y += d.vy; d.air--;
      if (d.air <= 0) { land(d.x, d.y, d.vx, d.vy, d.r); drops.splice(i, 1); continue; }
      g.lineWidth = d.r * 1.3;
      g.beginPath(); g.moveTo(d.x - sx - d.vx * .9, d.y - sy - d.vy * .9); g.lineTo(d.x - sx, d.y - sy); g.stroke();
      g.beginPath(); g.arc(d.x - sx, d.y - sy, d.r, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;
    if (splats.length || drops.length) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }

  // ---- the pointer
  var last = null, vel = { x: 0, y: 0 }, travelled = 0, gap = 70, whipped = 0, inside = false, moved = 0;
  function between(a, b) { return a + Math.random() * (b - a); }
  addEventListener('mousemove', function (e) {
    var t = performance.now();
    inside = true; moved = t;
    if (last) {
      var dt = Math.max(8, Math.min(60, t - last.t)), k = 16 / dt;                // speed in pixels per frame
      var vx = (e.clientX - last.x) * k, vy = (e.clientY - last.y) * k, speed = Math.sqrt(vx * vx + vy * vy);
      var px = e.clientX + scrollX, py = e.clientY + scrollY;
      // a whip: the pointer was fast and its direction has just swung round
      var was = Math.sqrt(vel.x * vel.x + vel.y * vel.y), turn = was > 9 && speed > 5 ? (vel.x * vx + vel.y * vy) / (was * speed) : 1;
      if (turn < .2 && t - whipped > 220) {
        whipped = t;
        for (var i = 0, many = 3 + Math.min(5, was / 7) | 0; i < many; i++)
          drop(px, py, vel.x * between(.35, .8) + between(-2.5, 2.5), vel.y * between(.35, .8) + between(-2.5, 2.5), between(2, 4.6), between(7, 16) | 0);
      }
      travelled += Math.sqrt(Math.pow(e.clientX - last.x, 2) + Math.pow(e.clientY - last.y, 2));
      if (travelled > gap) {                                                       // the faster it moves, the more it sheds
        travelled = 0; gap = between(55, 120) - Math.min(40, speed * 1.5);
        drop(px, py, vx * between(.25, .5) + between(-.8, .8), vy * between(.25, .5) + between(-.8, .4), between(1.4, 3) + Math.min(1.6, speed * .04), between(7, 20) | 0);
      }
      vel.x += (vx - vel.x) * .5; vel.y += (vy - vel.y) * .5;
    }
    last = { x: e.clientX, y: e.clientY, t: t };
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', function () { inside = false; last = null; });
  setInterval(function () {                                                        // resting on the page: it keeps dripping, straight down
    if (!inside || !last || document.hidden || performance.now() - moved < 260 || Math.random() < .35) return;
    vel.x = vel.y = 0;
    drop(last.x + scrollX + between(-2, 2), last.y + scrollY + 6, between(-.3, .3), between(.5, 2), between(1.8, 3.4), between(12, 26) | 0);
  }, 650);

  // ---- carry the ink over to the next page
  addEventListener('pagehide', function () {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(splats.map(function (s) {
        return [Math.round(s.x - scrollX), Math.round(s.y - scrollY), +s.r.toFixed(1), +s.dir.toFixed(2), +s.stretch.toFixed(2), +s.a.toFixed(2), s.seed, s.born, Math.round(s.run)];
      })));
    } catch (e) {}
  });
  try {
    JSON.parse(sessionStorage.getItem(KEY) || '[]').forEach(function (v) {
      if (Date.now() - v[7] < LIFE) splats.push({ x: v[0] + scrollX, y: v[1] + scrollY, r: v[2], dir: v[3], stretch: v[4], a: v[5], seed: v[6], born: v[7], run: v[8] });
    });
  } catch (e) {}
  if (splats.length) wake();
})();
