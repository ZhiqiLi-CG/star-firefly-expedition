// 翠原星 verda — hand-painted backdrops for the planet's three areas (theme 'forest', variants 0 / 1 / 2).
//   forest_0  萤火降落坪  sunny landing meadow: the 萤火信标 beacon tower beside a moss-ringed landing pad,
//                         floating moss islets and, far away in the haze, the silhouette of the ancient tree.
//   forest_1  苔毯林地    misty moss woodland: the 灯伞 glowcap mushroom post (a house in a giant mushroom),
//                         a fallen giant lying as a moss bridge over a spring pool, light shafts through the canopy.
//   forest_2  古树深处    twilight sanctuary: the 千年古树 itself, its hollow heart glowing gold around a floating seed,
//                         rune-veins in the bark, a ring of inlaid stones where the guardian waits.
// Contract: G.BACKDROP_ART[key] = { paint(ctx, rnd), live(ctx, t, rnd) } (see js/scene_art_core.js).
(function () {
  'use strict';
  const G = window.G;
  if (!G || !G.BACKDROP_ART) return;
  const W = 960, H = 600, TAU = Math.PI * 2;

  // =================================================================== maths & colour
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const sstep = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const HEX = {};
  function hx(c) {
    let v = HEX[c];
    if (!v) {
      let s = c.charAt(0) === '#' ? c.slice(1) : c;
      if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
      const n = parseInt(s, 16);
      v = HEX[c] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    return v;
  }
  const h2 = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  function mix(a, b, k) {
    const A = hx(a), B = hx(b);
    return '#' + h2(A[0] + (B[0] - A[0]) * k) + h2(A[1] + (B[1] - A[1]) * k) + h2(A[2] + (B[2] - A[2]) * k);
  }
  const shade = (c, k) => (k >= 0 ? mix(c, '#ffffff', k) : mix(c, '#000000', -k));
  function rgba(c, a) { const v = hx(c); return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + clamp(a, 0, 1).toFixed(3) + ')'; }

  // deterministic random kit on top of the core PRNG factory
  function kit(rnd, seed) {
    const r = rnd(seed), R = () => r();
    R.range = (a, b) => a + (b - a) * r();
    R.int = (a, b) => Math.floor(a + (b - a + 1) * r());
    R.pick = (arr) => arr[Math.floor(r() * arr.length) % arr.length];
    R.sign = () => (r() < 0.5 ? -1 : 1);
    return R;
  }

  // =================================================================== drawing primitives
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
  function poly(c, pts) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); }
  function strokePts(c, pts) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); }
  // smooth path through the midpoints of pts
  function curve(c, pts, close) {
    const n = pts.length;
    c.beginPath();
    if (close) {
      c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
      for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
      c.closePath();
    } else {
      c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < n - 1; i++) { const p = pts[i], q = pts[i + 1]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
      c.lineTo(pts[n - 1][0], pts[n - 1][1]);
    }
  }
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); for (const s of stops) g.addColorStop(s[0], s[1]); return g; }
  function rad(c, x, y, r, stops, fx, fy) {
    const g = c.createRadialGradient(fx == null ? x : fx, fy == null ? y : fy, 0, x, y, Math.max(0.1, r));
    for (const s of stops) g.addColorStop(s[0], s[1]);
    return g;
  }
  function glow(c, x, y, r, col, a, op) {
    c.save(); if (op) c.globalCompositeOperation = op;
    c.fillStyle = rad(c, x, y, r, [[0, rgba(col, a)], [0.3, rgba(col, a * 0.55)], [0.65, rgba(col, a * 0.16)], [1, rgba(col, 0)]]);
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }
  // soft elliptical glow / shadow (radial gradient squashed vertically)
  function softEll(c, x, y, rx, ry, col, a, op) {
    c.save(); if (op) c.globalCompositeOperation = op;
    c.translate(x, y); c.scale(1, ry / rx);
    c.fillStyle = rad(c, 0, 0, rx, [[0, rgba(col, a)], [0.5, rgba(col, a * 0.55)], [1, rgba(col, 0)]]);
    c.fillRect(-rx, -rx, rx * 2, rx * 2);
    c.restore();
  }
  const shadowEll = (c, x, y, rx, ry, a, col) => softEll(c, x, y, rx, ry, col || '#0b1d16', a);
  function layer(fn) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const k = cv.getContext('2d'); k.lineJoin = 'round'; k.lineCap = 'round';
    fn(k); return cv;
  }
  function blit(c, cv, o) {
    o = o || {};
    c.save();
    if (o.blur) c.filter = 'blur(' + o.blur + 'px)';
    if (o.alpha != null) c.globalAlpha = o.alpha;
    if (o.op) c.globalCompositeOperation = o.op;
    c.drawImage(cv, 0, 0);
    c.restore();
  }
  // wash everything already drawn in a layer towards a colour (aerial perspective)
  function tint(k, col, a) { k.save(); k.globalCompositeOperation = 'source-atop'; k.fillStyle = rgba(col, a); k.fillRect(0, 0, W, H); k.restore(); }
  function vignette(c, col, a, inner, cy) {
    c.save(); c.globalCompositeOperation = 'multiply';
    c.fillStyle = rad(c, W / 2, cy || H * 0.55, W * 0.72, [[0, rgba(col, 0)], [inner || 0.55, rgba(col, 0)], [1, rgba(col, a)]]);
    c.fillRect(0, 0, W, H);
    c.restore();
  }

  // ------------------------------------------------------------------ curves & tubes
  function qpts(p0, p1, p2, n) {
    const out = [];
    for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]); }
    return out;
  }
  function cpts(p0, p1, p2, p3, n) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
      out.push([a * p0[0] + b * p1[0] + d * p2[0] + e * p3[0], a * p0[1] + b * p1[1] + d * p2[1] + e * p3[1]]);
    }
    return out;
  }
  // Catmull-Rom through [x, y, w] points -> dense [x, y, w]
  function catmull(pts, per) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let j = 0; j < per; j++) {
        const t = j / per, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c2, d) => 0.5 * (2 * b + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d) * t2 + (-a + 3 * b - 3 * c2 + d) * t3);
        out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1]), lerp(p1[2] || 0, p2[2] || 0, t)]);
      }
    }
    out.push(pts[pts.length - 1].slice());
    return out;
  }
  // tapered tube along a polyline (roots, branches, logs)
  function tube(c, pts, w0, w1, fill) {
    const n = pts.length, L = [], Rt = [];
    for (let i = 0; i < n; i++) {
      const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const w = lerp(w0, w1, i / (n - 1)) / 2;
      L.push([p[0] - dy * w, p[1] + dx * w]); Rt.push([p[0] + dy * w, p[1] - dx * w]);
    }
    c.beginPath(); c.moveTo(L[0][0], L[0][1]);
    for (const q of L) c.lineTo(q[0], q[1]);
    for (let i = n - 1; i >= 0; i--) c.lineTo(Rt[i][0], Rt[i][1]);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    return { L, R: Rt };
  }
  function yAt(pts, x) {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (pts[i][0] >= x) { const a = pts[i - 1], b = pts[i], k = (x - a[0]) / (b[0] - a[0] || 1); return a[1] + (b[1] - a[1]) * k; }
    return pts[pts.length - 1][1];
  }
  function fillBelow(c, pts, style, bottom) {
    const b = bottom == null ? H + 2 : bottom;
    c.beginPath(); c.moveTo(pts[0][0], b);
    for (const p of pts) c.lineTo(p[0], p[1]);
    c.lineTo(pts[pts.length - 1][0], b); c.closePath();
    c.fillStyle = style; c.fill();
  }
  // midpoint-displacement ridge -> points
  function ridgeLine(R, base, amp, o) {
    o = o || {};
    const N = 1 << (o.levels || 7), a = new Array(N + 1).fill(0);
    a[0] = R.range(-1, 1); a[N] = R.range(-1, 1);
    let step = N, sc = 1;
    while (step > 1) { const h = step >> 1; for (let i = h; i < N; i += step) a[i] = (a[i - h] + a[i + h]) / 2 + R.range(-1, 1) * sc; step = h; sc *= o.rough || 0.55; }
    let mn = Infinity, mx = -Infinity; for (const v of a) { mn = Math.min(mn, v); mx = Math.max(mx, v); }
    const pts = [];
    for (let i = 0; i <= N; i++) { const x = -12 + (W + 24) * i / N; pts.push([x, base - amp * ((a[i] - mn) / (mx - mn || 1)) * (o.shape ? o.shape(x) : 1)]); }
    return pts;
  }

  // =================================================================== painterly elements
  function leaflet(c, x, y, len, ang, w) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const ax = x + len * 0.5 * ca + w * sa, ay = y + len * 0.5 * sa - w * ca;
    const bx = x + len * ca, by = y + len * sa;
    const dx = x + len * 0.5 * ca - w * sa, dy = y + len * 0.5 * sa + w * ca;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(ax, ay, bx, by); c.quadraticCurveTo(dx, dy, x, y); c.fill();
  }
  function blade(c, x, y, h, lean, w, col) {
    c.beginPath(); c.moveTo(x - w, y);
    c.quadraticCurveTo(x - w * 0.2 + lean * 0.35, y - h * 0.55, x + lean, y - h);
    c.quadraticCurveTo(x + w * 0.2 + lean * 0.35, y - h * 0.55, x + w, y);
    c.closePath(); c.fillStyle = col; c.fill();
  }
  function tuft(c, R, x, y, s, cols, n) {
    n = n || R.int(3, 6);
    for (let i = 0; i < n; i++) blade(c, x + R.range(-4, 4) * s, y + R.range(-0.4, 0.4) * s, R.range(5, 12) * s, R.range(-5, 5) * s, R.range(0.7, 1.15) * s, R.pick(cols));
  }
  // a small flower seen at a low angle (petals squashed vertically)
  function blossom(c, x, y, r, petal, centre, n, rot) {
    n = n || 5; rot = rot || 0;
    c.fillStyle = petal;
    for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU; ell(c, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.4, r * 0.48, r * 0.3, a); c.fill(); }
    c.fillStyle = centre; circ(c, x, y, r * 0.3); c.fill();
  }
  // lit clump of foliage. P = {d, m, l, h}; (lx, ly) points towards the light
  function foliage(c, R, cx, cy, rw, rh, P, o) {
    o = o || {};
    const n = o.n || 9, lx = o.lx == null ? 0.6 : o.lx, ly = o.ly == null ? -0.8 : o.ly, blobs = [];
    for (let i = 0; i < n; i++) {
      const a = R.range(0, TAU), d = Math.sqrt(R());
      const r = R.range(0.36, 0.55) * Math.min(rw, rh) * (1 - d * 0.25);
      blobs.push([cx + Math.cos(a) * (rw - r) * d, cy + Math.sin(a) * (rh - r) * d, r]);
    }
    blobs.sort((a, b) => a[1] - b[1]);
    c.fillStyle = P.d; for (const b of blobs) { circ(c, b[0], b[1] + b[2] * 0.08, b[2] * 1.04); c.fill(); }
    c.fillStyle = P.m; for (const b of blobs) { circ(c, b[0] + lx * b[2] * 0.15, b[1] + ly * b[2] * 0.15, b[2] * 0.84); c.fill(); }
    c.fillStyle = P.l;
    for (const b of blobs) {
      const f = ((b[0] - cx) * lx) / rw + ((b[1] - cy) * ly) / rh;
      if (f > -0.25) { circ(c, b[0] + lx * b[2] * 0.34, b[1] + ly * b[2] * 0.34, b[2] * 0.48); c.fill(); }
    }
    const dabs = o.dabs == null ? n * 6 : o.dabs;
    for (let i = 0; i < dabs; i++) {
      const b = R.pick(blobs), a = R.range(0, TAU), x = b[0] + Math.cos(a) * b[2] * 0.95, y = b[1] + Math.sin(a) * b[2] * 0.95;
      const lit = Math.cos(a) * lx + Math.sin(a) * ly;
      c.fillStyle = lit > 0.35 ? P.l : lit > -0.3 ? P.m : P.d;
      ell(c, x, y, b[2] * 0.2 + 1, b[2] * 0.11 + 0.6, a); c.fill();
    }
    if (P.h) { c.fillStyle = P.h; for (const b of blobs) { const f = ((b[0] - cx) * lx) / rw + ((b[1] - cy) * ly) / rh; if (f > 0.1) { circ(c, b[0] + lx * b[2] * 0.52, b[1] + ly * b[2] * 0.52, b[2] * 0.13 + 0.4); c.fill(); } } }
    return blobs;
  }
  // round broadleaf tree, feet at (x, y)
  function roundTree(c, R, x, y, s, P, o) {
    o = o || {};
    const lx = o.lx == null ? 0.6 : o.lx;
    if (!o.noShadow) shadowEll(c, x - lx * 14 * s, y + 1, 32 * s, 6 * s, 0.22);
    const th = (o.th || 44) * s;
    c.fillStyle = P.trunk;
    c.beginPath(); c.moveTo(x - 6.5 * s, y + 1); c.quadraticCurveTo(x - 2 * s, y - th * 0.5, x - 3.5 * s, y - th);
    c.lineTo(x + 3.5 * s, y - th); c.quadraticCurveTo(x + 2 * s, y - th * 0.5, x + 7 * s, y + 1); c.closePath(); c.fill();
    if (P.trunkL) { c.fillStyle = P.trunkL; c.beginPath(); c.moveTo(x + lx * 3 * s, y); c.quadraticCurveTo(x + lx * 1.5 * s, y - th * 0.5, x + lx * 2.5 * s, y - th); c.lineTo(x + lx * 3.5 * s, y - th); c.quadraticCurveTo(x + lx * 2.5 * s, y - th * 0.5, x + lx * 6 * s, y); c.closePath(); c.fill(); }
    c.strokeStyle = P.trunk; c.lineWidth = 2.4 * s;
    c.beginPath(); c.moveTo(x, y - th * 0.7); c.quadraticCurveTo(x - 8 * s, y - th * 0.9, x - 14 * s, y - th - 6 * s); c.stroke();
    c.beginPath(); c.moveTo(x + 1 * s, y - th * 0.78); c.quadraticCurveTo(x + 9 * s, y - th * 0.95, x + 13 * s, y - th - 8 * s); c.stroke();
    return foliage(c, R, x, y - th - 20 * s, (o.rw || 36) * s, (o.rh || 28) * s, P, { n: o.n || 10, lx, ly: o.ly, dabs: o.dabs });
  }
  // cumulus clouds in one layer; list = [[x, baseY, w, h], ...]
  function cloudLayer(R, list, P, lx) {
    return layer((k) => {
      for (const cl of list) {
        const x = cl[0], y = cl[1], w = cl[2], h = cl[3], puffs = [];
        const n = Math.max(5, Math.round(w / 22));
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1), bell = Math.sin(Math.PI * (0.06 + t * 0.88));
          const r = h * (0.26 + 0.5 * bell) * R.range(0.8, 1.12);
          puffs.push([x - w / 2 + w * t + R.range(-5, 5), y - r * 0.5, r]);
        }
        const m = Math.round(n * 0.8);
        for (let i = 0; i < m; i++) {
          const t = R.range(0.14, 0.86), bell = Math.sin(Math.PI * t), r = h * (0.22 + 0.42 * bell) * R.range(0.8, 1.2);
          puffs.push([x - w / 2 + w * t, y - h * 0.3 - bell * h * 0.5 + R.range(-4, 4), r]);
        }
        puffs.sort((a, b) => a[1] - b[1]);
        k.save(); k.beginPath(); k.rect(x - w, y - h * 3, w * 2, h * 3); k.clip();
        for (const p of puffs) {
          const g = k.createRadialGradient(p[0] + lx * p[2] * 0.32, p[1] - p[2] * 0.45, p[2] * 0.05, p[0], p[1], p[2] * 1.06);
          g.addColorStop(0, P.lit); g.addColorStop(0.5, P.mid); g.addColorStop(1, P.shade);
          k.fillStyle = g; circ(k, p[0], p[1], p[2]); k.fill();
        }
        k.restore();
      }
      k.save(); k.globalCompositeOperation = 'source-atop';
      for (const cl of list) {
        const x = cl[0], y = cl[1], w = cl[2], h = cl[3];
        k.fillStyle = lin(k, 0, y - h * 0.55, 0, y, [[0, rgba(P.base, 0)], [1, rgba(P.base, 0.5)]]);
        k.fillRect(x - w, y - h * 0.55, w * 2, h * 0.55);
      }
      k.restore();
    });
  }
  // fern frond: spine curls by `curl` radians along its length
  function frond(c, x, y, len, ang, curl, col, o) {
    o = o || {};
    const n = o.n || 18, pts = [];
    let a = ang, px = x, py = y;
    for (let i = 0; i <= n; i++) { pts.push([px, py, a]); a += curl / n; px += (Math.cos(a) * len) / n; py += (Math.sin(a) * len) / n; }
    c.strokeStyle = o.spine || col; c.lineWidth = o.lw || Math.max(1.2, len * 0.018);
    strokePts(c, pts); c.stroke();
    const wMax = o.w || len * 0.26, spread = o.spread || 1.05;
    for (let i = 1; i < n; i++) {
      const k = i / n, q = pts[i];
      const L = wMax * Math.sin(Math.PI * Math.min(1, k * 1.25 + 0.05)) * (1 - k * 0.6);
      c.fillStyle = o.cols ? o.cols[i % o.cols.length] : col;
      leaflet(c, q[0], q[1], L, q[2] - spread, L * 0.22);
      leaflet(c, q[0], q[1], L, q[2] + spread, L * 0.22);
    }
  }
  function bigLeaf(c, x, y, len, ang, wid, col, colD, vein) {
    c.save(); c.translate(x, y); c.rotate(ang);
    const shape = () => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * 0.2, -wid, len * 0.72, -wid * 0.9, len, 0); c.bezierCurveTo(len * 0.72, wid * 0.9, len * 0.2, wid, 0, 0); };
    shape(); c.fillStyle = col; c.fill();
    if (colD) { c.save(); shape(); c.clip(); c.fillStyle = colD; c.fillRect(0, 0, len, wid * 1.2); c.restore(); }
    if (vein) {
      c.strokeStyle = vein; c.lineWidth = Math.max(0.8, wid * 0.07);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -wid * 0.06, len * 0.96, 0); c.stroke();
      c.lineWidth *= 0.6;
      for (let i = 1; i < 7; i++) {
        const u = (len * i) / 7.6, e = wid * 0.62 * Math.sin((Math.PI * (u + len * 0.12)) / len);
        c.beginPath(); c.moveTo(u, 0); c.quadraticCurveTo(u + len * 0.05, -e * 0.5, u + len * 0.12, -e); c.stroke();
        c.beginPath(); c.moveTo(u, 0); c.quadraticCurveTo(u + len * 0.05, e * 0.5, u + len * 0.12, e); c.stroke();
      }
    }
    c.restore();
  }
  // mossy boulder sitting on (x, y). C = {base, dark, lite, moss, mossL}
  function boulder(c, R, x, y, w, h, C, o) {
    o = o || {};
    const lx = o.lx == null ? 0.6 : o.lx, pts = [], n = 10;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI + (i / n) * Math.PI, r = R.range(0.86, 1.06);
      pts.push([x + (Math.cos(a) * w * r) / 2, y + Math.sin(a) * h * r]);
    }
    pts.push([x + w * 0.47, y + 2]); pts.push([x - w * 0.47, y + 2]);
    const path = () => curve(c, pts, true);
    if (!o.noShadow) shadowEll(c, x - lx * w * 0.1, y + 1, w * 0.62, h * 0.14 + 3, 0.35);
    path(); c.fillStyle = lin(c, x + lx * w * 0.4, y - h, x - lx * w * 0.4, y, [[0, C.lite], [0.5, C.base], [1, C.dark]]); c.fill();
    c.save(); path(); c.clip();
    if (C.moss && o.moss !== false) {
      const top = o.mossTop == null ? 0.55 : o.mossTop;
      c.beginPath(); c.moveTo(x - w, y - h * 2);
      for (let i = 0; i <= 14; i++) c.lineTo(x - w / 2 + (w * i) / 14, y - h * R.range(top - 0.1, top + 0.08));
      c.lineTo(x + w, y - h * 2); c.closePath();
      c.fillStyle = lin(c, 0, y - h, 0, y - h * top, [[0, C.mossL], [1, C.moss]]); c.fill();
      c.fillStyle = C.moss;
      for (let i = 0; i < w / 7; i++) { const xx = x + R.range(-0.46, 0.46) * w; ell(c, xx, y - h * top + R.range(0, h * 0.12), R.range(1.5, 3.2), R.range(3, 8)); c.fill(); }
      c.fillStyle = rgba(C.mossL, 0.8);
      for (let i = 0; i < w / 5; i++) { circ(c, x + R.range(-0.4, 0.4) * w, y - h * R.range(top + 0.05, 0.98), R.range(0.8, 2)); c.fill(); }
    }
    c.strokeStyle = rgba(C.dark, 0.45); c.lineWidth = 1;
    for (let i = 0; i < 2; i++) { let cx = x + R.range(-0.3, 0.3) * w, cy = y - h * R.range(0.2, 0.45); c.beginPath(); c.moveTo(cx, cy); for (let j = 0; j < 3; j++) { cx += R.range(-6, 6); cy += R.range(2, 6); c.lineTo(cx, cy); } c.stroke(); }
    c.fillStyle = lin(c, 0, y - h * 0.32, 0, y + 2, [[0, rgba(C.dark, 0)], [1, rgba(C.dark, 0.55)]]); c.fillRect(x - w, y - h * 0.32, w * 2, h * 0.32 + 3);
    c.restore();
  }
  function strand(c, R, x, y, len, col, w) {
    c.strokeStyle = col; c.lineWidth = w || 1.3;
    const sway = R.range(-5, 5), ph = R.range(0, TAU);
    c.beginPath(); c.moveTo(x, y);
    for (let i = 1; i <= 8; i++) { const k = i / 8; c.lineTo(x + Math.sin(k * 3 + ph) * 2.2 + sway * k, y + len * k); }
    c.stroke();
  }
  function vine(c, R, x, y, len, col, leafCols) {
    const pts = [], sw = R.range(-1, 1) * 10, ph = R.range(0, TAU);
    for (let i = 0; i <= 14; i++) { const k = i / 14; pts.push([x + Math.sin(k * Math.PI) * sw + Math.sin(k * 8 + ph) * 2, y + len * k]); }
    c.strokeStyle = col; c.lineWidth = 1.5; strokePts(c, pts); c.stroke();
    for (let i = 1; i <= 14; i++) {
      const p = pts[i], side = i % 2 ? 1 : -1, s = 1 - (i / 14) * 0.35;
      c.fillStyle = leafCols[i % leafCols.length];
      leaflet(c, p[0], p[1], R.range(6, 10) * s, Math.PI / 2 + side * 1.05 + R.range(-0.3, 0.3), R.range(2.2, 3.4) * s);
    }
    return pts[pts.length - 1];
  }
  // shelf fungus bracket
  function bracket(c, x, y, w, h, col, colL) {
    c.fillStyle = shade(col, -0.35); ell(c, x, y + h * 0.25, w / 2, h * 0.45); c.fill();
    c.fillStyle = lin(c, 0, y - h, 0, y + h * 0.2, [[0, colL], [1, col]]);
    c.beginPath(); c.ellipse(x, y, w / 2, h, 0, Math.PI, 0); c.closePath(); c.fill();
    c.strokeStyle = rgba(shade(col, -0.3), 0.45); c.lineWidth = 0.8;
    for (let i = 1; i < 3; i++) { c.beginPath(); c.ellipse(x, y, (w / 2) * (1 - i * 0.25), h * (1 - i * 0.25), 0, Math.PI, 0); c.stroke(); }
    c.fillStyle = rgba('#ffffff', 0.25); ell(c, x - w * 0.12, y - h * 0.7, w * 0.18, h * 0.15); c.fill();
  }
  // giant mushroom with feet at (x, y). o = {sh, sw, cw, ch, lean, flare, lx, spots}
  function shroom(c, R, x, y, o, C, S) {
    const sh = o.sh, sw = o.sw, cw = o.cw, ch = o.ch, lean = o.lean || 0, fl = o.flare == null ? sw * 0.6 : o.flare;
    const lx = o.lx == null ? -0.5 : o.lx, cx = x + lean, cy = y - sh, ry = ch * 0.22;
    shadowEll(c, x, y + 2, sw * 1.4 + fl, sw * 0.28 + 4, 0.42);
    const stem = () => {
      c.beginPath(); c.moveTo(x - sw / 2 - fl, y + 2);
      c.bezierCurveTo(x - sw / 2, y - 3, x - sw / 2 + lean * 0.1, y - sh * 0.45, cx - sw * 0.36, cy + ry * 0.3);
      c.lineTo(cx + sw * 0.36, cy + ry * 0.3);
      c.bezierCurveTo(x + sw / 2 + lean * 0.1, y - sh * 0.45, x + sw / 2, y - 3, x + sw / 2 + fl, y + 2);
      c.closePath();
    };
    stem();
    const gx0 = x - sw / 2 - fl * 0.3, gx1 = x + sw / 2 + fl * 0.3;
    c.fillStyle = lx < 0
      ? lin(c, gx0, 0, gx1, 0, [[0, S.stemL], [0.3, S.stem], [0.75, S.stemD], [1, shade(S.stemD, -0.25)]])
      : lin(c, gx0, 0, gx1, 0, [[0, shade(S.stemD, -0.25)], [0.25, S.stemD], [0.7, S.stem], [1, S.stemL]]);
    c.fill();
    c.save(); stem(); c.clip();
    c.lineWidth = 0.8;
    for (let i = 0; i < Math.max(5, sw / 2.2); i++) {
      const k = R.range(-0.45, 0.45);
      c.strokeStyle = rgba(S.stemD, R.range(0.14, 0.32));
      c.beginPath(); c.moveTo(x + k * sw * 1.3, y + 2); c.quadraticCurveTo(x + k * sw + lean * 0.3, y - sh * 0.5, cx + k * sw * 0.7, cy); c.stroke();
    }
    c.fillStyle = lin(c, 0, cy, 0, cy + sh * 0.6, [[0, rgba(S.glow, 0.55)], [1, rgba(S.glow, 0)]]);
    c.fillRect(Math.min(x, cx) - sw * 3, cy, sw * 6 + Math.abs(lean), sh * 0.6);
    const mh = Math.min(40, sh * 0.25);
    c.fillStyle = lin(c, 0, y - mh, 0, y + 2, [[0, rgba(S.moss || '#4f8f42', 0)], [1, rgba(S.moss || '#4f8f42', 0.9)]]);
    c.fillRect(x - sw * 3, y - mh, sw * 6, mh + 4);
    c.restore();
    // gills (front underside)
    c.fillStyle = rad(c, cx, cy, cw * 0.5, [[0, shade(S.gill, -0.4)], [0.28, S.gill], [0.85, shade(S.gill, 0.25)], [1, shade(S.gill, -0.1)]]);
    ell(c, cx, cy, cw / 2, ry); c.fill();
    c.strokeStyle = rgba(shade(S.gill, -0.35), 0.45); c.lineWidth = 0.8;
    const nG = Math.round(cw / 3.5);
    for (let i = 1; i < nG; i++) {
      const a = (Math.PI * i) / nG;
      c.beginPath(); c.moveTo(cx + Math.cos(a) * sw * 0.42, cy + Math.sin(a) * ry * 0.3); c.lineTo(cx + Math.cos(a) * cw * 0.49, cy + Math.sin(a) * ry * 0.95); c.stroke();
    }
    // cap dome
    const dome = () => {
      c.beginPath(); c.moveTo(cx - cw / 2, cy);
      c.bezierCurveTo(cx - cw * 0.5, cy - ch * 0.72, cx - cw * 0.3, cy - ch * 1.02, cx, cy - ch);
      c.bezierCurveTo(cx + cw * 0.3, cy - ch * 1.02, cx + cw * 0.5, cy - ch * 0.72, cx + cw / 2, cy);
      c.ellipse(cx, cy, cw / 2, ry, 0, 0, Math.PI, true);
      c.closePath();
    };
    dome(); c.fillStyle = lin(c, 0, cy - ch, 0, cy, [[0, C.capL], [0.5, C.cap], [1, C.capD]]); c.fill();
    c.save(); dome(); c.clip();
    c.fillStyle = rad(c, cx + lx * cw * 0.22, cy - ch * 0.75, cw * 0.48, [[0, rgba(C.capL, 0.9)], [1, rgba(C.capL, 0)]]);
    c.fillRect(cx - cw, cy - ch * 2, cw * 2, ch * 2.4);
    c.fillStyle = rad(c, cx - lx * cw * 0.5, cy - ch * 0.15, cw * 0.55, [[0, rgba(C.capD, 0.6)], [1, rgba(C.capD, 0)]]);
    c.fillRect(cx - cw, cy - ch * 2, cw * 2, ch * 2.4);
    const nS = o.spots == null ? 9 : o.spots;
    for (let i = 0; i < nS; i++) {
      const u = R.range(-0.84, 0.84), v = R.range(0.12, 0.86);
      const half = (cw / 2) * Math.sqrt(1 - v * v * 0.8);
      const sx = cx + u * half, sy = cy - ch * v * 0.98 - ry * 0.25 * (1 - v);
      const r = R.range(0.035, 0.075) * cw * (1 - Math.abs(u) * 0.35), rx = r * Math.sqrt(1 - u * u * 0.75), ryy = r * (0.45 + 0.4 * v);
      c.fillStyle = rgba(C.capD, 0.3); ell(c, sx + 0.8, sy + ryy * 0.35, rx, ryy * 0.9, u * 0.35); c.fill();
      c.fillStyle = C.spot; ell(c, sx, sy, rx, ryy, u * 0.35); c.fill();
      c.fillStyle = rgba('#ffffff', 0.55); ell(c, sx + lx * rx * 0.3, sy - ryy * 0.35, rx * 0.4, ryy * 0.3, u * 0.35); c.fill();
    }
    c.restore();
    c.strokeStyle = C.capD; c.lineWidth = Math.max(1.6, ch * 0.055);
    c.beginPath(); c.ellipse(cx, cy, cw / 2 - 0.5, ry, 0, 0.04, Math.PI - 0.04); c.stroke();
    c.strokeStyle = rgba(C.capL, 0.5); c.lineWidth = 1;
    c.beginPath(); c.ellipse(cx, cy - 1, cw / 2 - 1, ry, 0, Math.PI + 0.25, TAU - 0.25); c.stroke();
    return { cx, cy, ry };
  }
  // flat flagstone / stepping stone
  function flagstone(c, R, x, y, rx, ry, col, colL, moss) {
    const pts = [];
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + R.range(-0.2, 0.2), r = R.range(0.8, 1.05); pts.push([x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]); }
    shadowEll(c, x, y + ry * 0.5, rx * 1.1, ry * 0.9, 0.3);
    curve(c, pts, true); c.fillStyle = lin(c, 0, y - ry, 0, y + ry, [[0, colL], [1, col]]); c.fill();
    if (moss) { c.save(); curve(c, pts, true); c.clip(); c.fillStyle = rgba(moss, 0.7); for (let i = 0; i < 4; i++) { const a = R.range(0, TAU); ell(c, x + Math.cos(a) * rx, y + Math.sin(a) * ry, rx * R.range(0.25, 0.5), ry * R.range(0.3, 0.6)); c.fill(); } c.restore(); }
  }
  // soft trodden path along [x, y, width] control points; returns the dense centre line
  function softPath(c, R, ctrl, col, tex) {
    const pts = catmull(ctrl, 14);
    const mask = layer((k) => {
      k.strokeStyle = '#000'; k.lineCap = 'round';
      for (let i = 0; i < pts.length - 1; i++) { k.lineWidth = pts[i][2]; k.beginPath(); k.moveTo(pts[i][0], pts[i][1]); k.lineTo(pts[i + 1][0], pts[i + 1][1]); k.stroke(); }
    });
    const base = layer((k) => { k.drawImage(mask, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = col; k.fillRect(0, 0, W, H); });
    blit(c, base, { blur: 3.5, alpha: tex.alpha == null ? 1 : tex.alpha });
    const t = layer((k) => {
      for (let i = 0; i < tex.n; i++) {
        const p = R.pick(pts), d = R.range(-0.5, 0.5) * p[2];
        k.fillStyle = rgba(R.pick(tex.cols), R.range(0.15, 0.5));
        ell(k, p[0] + R.range(-8, 8), p[1] + d * 0.9, R.range(1, 3.5), R.range(0.6, 1.6)); k.fill();
      }
      if (tex.worn) { k.strokeStyle = rgba(tex.worn, 0.22); k.lineCap = 'round'; for (let i = 0; i < pts.length - 1; i++) { k.lineWidth = pts[i][2] * 0.4; k.beginPath(); k.moveTo(pts[i][0], pts[i][1] + 1); k.lineTo(pts[i + 1][0], pts[i + 1][1] + 1); k.stroke(); } }
      k.globalCompositeOperation = 'destination-in'; k.drawImage(mask, 0, 0);
    });
    blit(c, t, { blur: 0.4 });
    return pts;
  }
  // edge grass overhanging a path
  function pathEdges(c, R, pts, cols, s, every) {
    for (let i = 0; i < pts.length; i += every || 3) {
      const p = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1;
      for (const side of [-1, 1]) {
        if (R() < 0.35) continue;
        const ex = p[0] + (-dy / d) * side * p[2] * 0.5, ey = p[1] + (dx / d) * side * p[2] * 0.5 * 0.9;
        tuft(c, R, ex + R.range(-3, 3), ey + R.range(-2, 2), s * (0.6 + (ey - 300) / 300), cols, R.int(2, 4));
      }
    }
  }
  // fine grass strokes over an area (painterly sheen); size grows with y (perspective)
  function grassSheen(c, R, n, y0, y1, cols, alpha, s0, s1, skip) {
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const y = lerp(y0, y1, Math.pow(R(), 0.85)), x = R.range(-8, W + 8);
      if (skip && skip(x, y)) continue;
      const s = lerp(s0, s1, (y - y0) / (y1 - y0)), h = s * R.range(3, 7), lean = R.range(-1.2, 1.2) * s * 1.6;
      c.globalAlpha = alpha * R.range(0.4, 1);
      c.strokeStyle = R.pick(cols); c.lineWidth = Math.max(0.6, s * 0.75);
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * 0.3, y - h * 0.6, x + lean, y - h); c.stroke();
    }
    c.globalAlpha = 1;
  }
  function softPatches(c, R, n, y0, y1, cols, a0, a1, blur) {
    blit(c, layer((k) => {
      for (let i = 0; i < n; i++) {
        const y = R.range(y0, y1), sc = 0.4 + ((y - y0) / (y1 - y0)) * 0.9;
        k.fillStyle = rgba(R.pick(cols), R.range(a0, a1));
        ell(k, R.range(-40, W + 40), y, R.range(40, 130) * sc, R.range(6, 18) * sc, R.range(-0.08, 0.08)); k.fill();
      }
    }), { blur: blur || 7 });
  }
  function lightShaft(c, x0, w0, x1, w1, y0, y1, col, a) {
    c.fillStyle = lin(c, x0, y0, x1, y1, [[0, rgba(col, a)], [0.55, rgba(col, a * 0.55)], [1, rgba(col, 0)]]);
    poly(c, [[x0 - w0 / 2, y0], [x0 + w0 / 2, y0], [x1 + w1 / 2, y1], [x1 - w1 / 2, y1]]); c.fill();
  }
  // glowing mote with a halo (used by the live layers)
  function mote(ctx, x, y, r, col, a) {
    if (a <= 0.01) return;
    ctx.fillStyle = rgba(col, a * 0.18); circ(ctx, x, y, r * 4); ctx.fill();
    ctx.fillStyle = rgba(col, a); circ(ctx, x, y, r); ctx.fill();
  }
  const wrap = (v, lo, hi) => { const s = hi - lo; return lo + ((((v - lo) % s) + s) % s); };
  function bgTrunk(c, x, yTop, yBot, w, col, litCol, litSide) {
    const fl = w * 0.55;
    c.beginPath();
    c.moveTo(x - w / 2 - fl, yBot); c.quadraticCurveTo(x - w / 2, yBot - 22, x - w / 2, yBot - 60);
    c.lineTo(x - w * 0.42, yTop); c.lineTo(x + w * 0.42, yTop); c.lineTo(x + w / 2, yBot - 60);
    c.quadraticCurveTo(x + w / 2, yBot - 22, x + w / 2 + fl, yBot); c.closePath();
    c.fillStyle = col; c.fill();
    if (litCol) {
      const sx = x + litSide * w * 0.36;
      c.fillStyle = lin(c, 0, yTop, 0, yBot, [[0, rgba(litCol, 0.75)], [1, rgba(litCol, 0.05)]]);
      c.fillRect(Math.min(sx, sx + litSide * w * 0.12), yTop, w * 0.14, yBot - yTop - 30);
    }
  }

  // =================================================================== AREA 1 · 萤火降落坪
  const P1 = {
    skyTop: '#2c84cf', skyMid: '#74bcea', skyLow: '#b2e0ef', horizon: '#f7eecd', sun: '#fffbea', haze: '#c4e2e0',
    mtnA: '#76a4c4', mtnB: '#62a0a0', hillFar: '#93c78f', hillA: '#80c066', hillAL: '#b4de84',
    g0: '#8fcc62', g1: '#6db251', g2: '#4b9044', path: '#ddd19c',
    leaf: { d: '#2f6e42', m: '#4f9b4c', l: '#8fcd5e', h: '#d8f7a0', trunk: '#76503a', trunkL: '#a8784e' },
    flowers: ['#ffd84a', '#ff9ec0', '#ffffff', '#c6b6ff', '#8fdcff', '#ffb36a'],
    fgD: '#1b4a30', fgM: '#2a673c',
  };
  const SUN1 = [818, 92];
  const TOWER1 = { x: 126, base: 296, top: 178 };            // shaft top (balcony) at y 178
  const LAMP1 = [126, 164];
  const PAD1 = { x: 268, y: 302, rx: 116, ry: 19 };
  const ISLES1 = [[420, 152, 116], [516, 206, 44], [348, 214, 26]];
  const HUT1 = [46, 268];

  function sisterPlanet(c, x, y, r) {
    blit(c, layer((k) => {
      const rot = -0.34;
      const ring = (front) => {
        k.save(); k.translate(x, y); k.rotate(rot);
        if (front) { k.beginPath(); k.rect(-r * 3, 0, r * 6, r * 3); k.clip(); }
        for (let i = 0; i < 4; i++) { k.strokeStyle = rgba(i % 2 ? '#fff6e6' : '#d6cff0', 0.6 - i * 0.1); k.lineWidth = 3.2 - i * 0.6; ell(k, 0, 0, r * (1.7 + i * 0.17), r * (0.34 + i * 0.035)); k.stroke(); }
        k.restore();
      };
      ring(false);
      k.fillStyle = rad(k, x, y, r * 1.02, [[0, '#fbf7ff'], [0.55, '#d2caf2'], [1, '#8f8bc6']], x + r * 0.42, y - r * 0.38);
      circ(k, x, y, r); k.fill();
      k.save(); circ(k, x, y, r); k.clip();
      k.translate(x, y); k.rotate(rot);
      for (let i = -4; i <= 4; i++) { k.fillStyle = rgba(i % 2 ? '#a9a2da' : '#f3eaff', 0.28); k.fillRect(-r * 1.2, i * r * 0.22 - r * 0.05, r * 2.4, r * 0.1); }
      k.restore();
      k.fillStyle = rad(k, x - r * 0.45, y + r * 0.4, r * 1.1, [[0, 'rgba(70,70,140,0.45)'], [1, 'rgba(70,70,140,0)']]);
      circ(k, x, y, r); k.fill();
      ring(true);
    }), { alpha: 0.82 });
  }

  function floatIsle(c, R, x, y, w, P) {
    const h = w * 0.7, pts = [[x - w / 2, y]], n = 10;
    for (let i = 1; i < n; i++) {
      const k = i / n, d = Math.pow(Math.sin(Math.PI * k), 1.25) * h * R.range(0.8, 1.05) * (1 - 0.4 * Math.abs(k - 0.58));
      pts.push([x - w / 2 + w * k + R.range(-2, 2), y + d]);
    }
    pts.push([x + w / 2, y]);
    curve(c, pts, true);
    c.fillStyle = lin(c, x - w / 2, y, x + w / 2, y + h * 0.5, [[0, '#5f6f7a'], [0.55, '#8a9796'], [1, '#c5c8b4']]); c.fill();
    c.save(); curve(c, pts, true); c.clip();
    for (let i = 0; i < 6; i++) {
      const yy = y + 5 + (i * h) / 7;
      c.strokeStyle = rgba(i % 2 ? '#4e5c66' : '#d8d4c0', 0.3); c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(x - w / 2, yy); c.quadraticCurveTo(x, yy + R.range(-3, 6), x + w / 2, yy - 2); c.stroke();
    }
    c.fillStyle = lin(c, 0, y, 0, y + h, [[0, 'rgba(40,50,64,0)'], [1, 'rgba(40,50,64,0.4)']]); c.fillRect(x - w, y, w * 2, h + 4);
    c.restore();
    c.strokeStyle = '#5a5a48'; c.lineWidth = 1;
    for (let i = 0; i < Math.round(w / 7); i++) {
      const k = R.range(0.15, 0.85), sx = x - w / 2 + w * k, sy = y + Math.pow(Math.sin(Math.PI * k), 1.25) * h * 0.72, len = (R.range(10, 40) * w) / 100;
      c.beginPath(); c.moveTo(sx, sy - 4); c.quadraticCurveTo(sx + R.range(-6, 6), sy + len * 0.5, sx + R.range(-4, 4), sy + len); c.stroke();
    }
    for (let i = 0; i < Math.round(w / 14); i++) {
      const sx = x + R.range(-0.4, 0.4) * w;
      c.strokeStyle = '#4f8a3e'; c.lineWidth = 1.1;
      const end = [sx + R.range(-4, 4), y + (R.range(20, 48) * w) / 100];
      c.beginPath(); c.moveTo(sx, y + 3); c.quadraticCurveTo(sx + 5, (y + end[1]) / 2, end[0], end[1]); c.stroke();
      c.fillStyle = '#6faf52'; leaflet(c, end[0], end[1], 4, 1.2, 1.6);
    }
    const tr = w / 2 + 3, th = w * 0.11;
    c.fillStyle = '#5c9c48'; ell(c, x, y + 1.5, tr, th); c.fill();
    c.fillStyle = lin(c, 0, y - th, 0, y + th, [[0, '#b4e27e'], [1, '#6cab50']]); ell(c, x, y - 1, tr - 2, th - 1); c.fill();
    for (let i = 0; i < Math.round(w / 5); i++) {
      const a = R.range(0.12, Math.PI - 0.12);
      c.fillStyle = R.pick(['#5c9c48', '#78b85a', '#4c8c40']);
      ell(c, x + Math.cos(a) * tr, y + Math.sin(a) * th + 2, R.range(1.8, 3.6), R.range(3, 6 + w / 30)); c.fill();
    }
    if (w > 80) {
      roundTree(c, R, x - w * 0.2, y + 1, 0.34, P.leaf, { noShadow: true });
      roundTree(c, R, x + w * 0.16, y - 1, 0.24, P.leaf, { noShadow: true });
      c.fillStyle = '#e9e4d6'; ell(c, x + w * 0.02, y - 3, 3.5, 6); c.fill();   // tiny standing stone
    } else if (w > 35) foliage(c, R, x, y - 5, 10, 7, P.leaf, { n: 5 });
  }

  // the ancient tree of area 3, seen from far away on the horizon
  function farAncient(c, R, x, by, P) {
    const col = mix('#6c9da0', P.haze, 0.28), colD = mix('#5a8b90', P.haze, 0.24), colL = mix('#a6d0c2', P.haze, 0.25);
    blit(c, layer((k) => {
      k.fillStyle = colD;
      k.beginPath(); k.moveTo(x - 34, by); k.bezierCurveTo(x - 12, by - 26, x - 15, by - 64, x - 10, by - 96);
      k.lineTo(x + 10, by - 96); k.bezierCurveTo(x + 15, by - 64, x + 12, by - 26, x + 36, by); k.closePath(); k.fill();
      for (const [dx, dy, w] of [[-92, -26, 9], [-58, -46, 8], [-18, -58, 7], [24, -56, 7], [66, -42, 8], [98, -22, 9]]) {
        tube(k, qpts([x + dx * 0.04, by - 88], [x + dx * 0.45, by - 96 + dy * 0.35], [x + dx, by - 100 + dy], 10), w, 2.5, colD);
      }
      const blobs = [];
      for (let i = 0; i < 80; i++) {
        const u = R.range(-1, 1);
        blobs.push([x + u * 112, by - 124 - Math.sqrt(1 - u * u) * 30 + R.range(-9, 12), R.range(9, 18) * (1 - Math.abs(u) * 0.3)]);
      }
      k.fillStyle = colD; for (const b of blobs) { circ(k, b[0], b[1] + 4, b[2]); k.fill(); }
      k.fillStyle = col; for (const b of blobs) { circ(k, b[0] + 2, b[1] - 1, b[2] * 0.84); k.fill(); }
      k.fillStyle = colL; for (const b of blobs) if (b[1] < by - 140 || b[0] > x + 30) { circ(k, b[0] + 4, b[1] - 4, b[2] * 0.42); k.fill(); }
      k.strokeStyle = rgba(colD, 0.8); k.lineWidth = 1;
      for (let i = 0; i < 26; i++) { const sx = x + R.range(-100, 100), sy = by - 112 + R.range(-4, 6); k.beginPath(); k.moveTo(sx, sy); k.lineTo(sx + R.range(-2, 2), sy + R.range(8, 24)); k.stroke(); }
    }), { blur: 0.6 });
    glow(c, x, by - 120, 150, '#f6ffd8', 0.16, 'screen');
    for (let i = 0; i < 16; i++) {
      const gx = x + R.range(-100, 100), gy = by - 112 + R.range(-6, 10);
      glow(c, gx, gy, 7, '#fff2a0', 0.55); c.fillStyle = '#fffbe0'; circ(c, gx, gy, 0.9); c.fill();
    }
  }

  function cottage(c, x, y) {
    shadowEll(c, x - 6, y + 1, 26, 5, 0.3);
    c.fillStyle = '#d9cfb8'; c.fillRect(x - 14, y - 16, 28, 16);
    c.fillStyle = '#b8ab90'; c.fillRect(x - 14, y - 16, 6, 16);
    c.fillStyle = '#8a8070'; c.fillRect(x + 7, y - 30, 4, 12);           // chimney
    c.fillStyle = lin(c, 0, y - 34, 0, y - 12, [[0, '#8fcf5e'], [1, '#4f8f40']]);
    c.beginPath(); c.moveTo(x - 19, y - 13); c.quadraticCurveTo(x - 12, y - 36, x + 1, y - 37); c.quadraticCurveTo(x + 15, y - 36, x + 19, y - 13); c.closePath(); c.fill();
    c.fillStyle = '#3f7a38'; for (let i = 0; i < 7; i++) { ell(c, x - 16 + i * 5.3, y - 13, 3.2, 2.4); c.fill(); }
    c.fillStyle = '#ffe9a0'; circ(c, x + 4, y - 8, 3); c.fill(); glow(c, x + 4, y - 8, 9, '#ffe08a', 0.5);
    c.fillStyle = '#6a4a34'; c.fillRect(x - 6, y - 10, 5, 10);
    c.strokeStyle = '#b8b8c0'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 4, y - 36); c.lineTo(x - 4, y - 44); c.stroke();  // aerial
    c.beginPath(); c.arc(x - 4, y - 46, 3, 0.2, Math.PI - 0.2); c.stroke();
  }

  function landingPad(c, R) {
    const { x, y, rx, ry } = PAD1;
    shadowEll(c, x - 8, y + ry * 0.55, rx * 1.12, ry * 1.25, 0.28);
    c.fillStyle = lin(c, 0, y, 0, y + 9, [[0, '#9c9786'], [1, '#6f6a58']]); ell(c, x, y + 5, rx, ry); c.fill();
    c.fillStyle = lin(c, x - rx, y - ry, x + rx, y + ry, [[0, '#c9c5b2'], [0.6, '#dcd8c5'], [1, '#efebdc']]); ell(c, x, y, rx, ry); c.fill();
    c.save(); ell(c, x, y, rx, ry); c.clip();
    c.strokeStyle = 'rgba(130,124,104,0.4)'; c.lineWidth = 0.8;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * rx * 0.62, y + Math.sin(a) * ry * 0.62); c.lineTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry); c.stroke(); }
    ell(c, x, y, rx * 0.62, ry * 0.62); c.stroke();
    ell(c, x, y, rx * 0.3, ry * 0.3); c.stroke();
    c.strokeStyle = rgba('#4cbcac', 0.75); c.lineWidth = 2.6; ell(c, x, y, rx * 0.8, ry * 0.8); c.stroke();
    c.strokeStyle = rgba('#4cbcac', 0.4); c.lineWidth = 1.2; ell(c, x, y, rx * 0.86, ry * 0.86); c.stroke();
    softEll(c, x, y, rx * 0.44, ry * 0.44, '#5a4a32', 0.28);
    // painted firefly emblem (in the pad's plane)
    c.save(); c.translate(x, y); c.scale(1, ry / rx);
    c.globalAlpha = 0.6;
    c.fillStyle = '#f2c84a'; ell(c, 0, 4, 9, 20); c.fill();
    c.fillStyle = '#f7e6a0'; ell(c, -20, -8, 22, 9, -0.5); c.fill(); ell(c, 20, -8, 22, 9, 0.5); c.fill();
    c.fillStyle = '#4cbcac'; ell(c, 0, -16, 6, 6); c.fill();
    for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      c.save(); c.rotate(a); c.fillStyle = '#e8c070'; poly(c, [[0, -rx * 0.74], [-9, -rx * 0.66], [0, -rx * 0.7], [9, -rx * 0.66]]); c.fill(); c.restore();
    }
    c.restore();
    for (let i = 0; i < 46; i++) {
      const a = R.range(0, TAU), k = R.range(0.84, 1.03);
      c.fillStyle = rgba(R.pick(['#6fae4c', '#8cc45a', '#4f8f3c', '#a8d870']), R.range(0.6, 0.95));
      ell(c, x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k, R.range(4, 13), R.range(1.4, 3.4)); c.fill();
    }
    c.strokeStyle = 'rgba(110,100,84,0.5)'; c.lineWidth = 0.9;
    for (let i = 0; i < 5; i++) { let cx = x + R.range(-rx * 0.8, rx * 0.8), cy = y + R.range(-ry * 0.6, ry * 0.6); c.beginPath(); c.moveTo(cx, cy); for (let j = 0; j < 4; j++) { cx += R.range(-9, 9); cy += R.range(-2, 2); c.lineTo(cx, cy); } c.stroke(); }
    c.restore();
    c.strokeStyle = 'rgba(255,255,240,0.55)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y, rx - 1, ry - 1, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, lx = x + Math.cos(a) * rx * 0.93, ly = y + Math.sin(a) * ry * 0.93;
      c.fillStyle = '#857f6a'; ell(c, lx, ly, 3, 1.6); c.fill();
      c.fillStyle = '#fff2a0'; ell(c, lx, ly - 0.4, 1.7, 1); c.fill();
    }
  }

  function beaconTower(c, R) {
    const x = TOWER1.x, by = TOWER1.base, y1 = TOWER1.top, hw0 = 18, hw1 = 11.5;
    blit(c, layer((k) => {
      k.fillStyle = 'rgba(24,64,34,0.34)';
      k.beginPath(); k.moveTo(x - hw0, by - 1); k.lineTo(x + hw0, by + 2); k.lineTo(x - 64, by + 24); k.lineTo(x - 112, by + 26); k.closePath(); k.fill();
    }), { blur: 3 });
    c.fillStyle = '#958f7e'; ell(c, x, by + 1, hw0 + 12, 6); c.fill();
    c.fillStyle = '#d6d0bf'; ell(c, x, by - 1, hw0 + 10, 5); c.fill();
    c.fillStyle = '#aaa492'; ell(c, x, by - 3, hw0 + 5, 4); c.fill();
    const shaft = () => { c.beginPath(); c.moveTo(x - hw0, by - 3); c.quadraticCurveTo(x - hw0 * 0.8, by - 60, x - hw1, y1); c.lineTo(x + hw1, y1); c.quadraticCurveTo(x + hw0 * 0.8, by - 60, x + hw0, by - 3); c.closePath(); };
    shaft(); c.fillStyle = lin(c, x - hw0, 0, x + hw0, 0, [[0, '#7f7a6c'], [0.3, '#c8c2b0'], [0.7, '#f3eedf'], [0.9, '#fffbea'], [1, '#d4ccb8']]); c.fill();
    c.save(); shaft(); c.clip();
    c.lineWidth = 0.8; c.strokeStyle = 'rgba(120,112,96,0.35)';
    let row = 0;
    for (let yy = by - 12; yy > y1; yy -= 10, row++) {
      c.beginPath(); c.moveTo(x - hw0, yy); c.lineTo(x + hw0, yy); c.stroke();
      for (let bx = -hw0 + (row % 2 ? 6 : 0); bx < hw0; bx += 12) { c.beginPath(); c.moveTo(x + bx, yy); c.lineTo(x + bx, yy + 10); c.stroke(); }
    }
    for (const yb of [by - 42, by - 86]) { c.fillStyle = '#4cbcac'; c.fillRect(x - hw0, yb, hw0 * 2, 5); c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(x + 2, yb, hw0, 1.4); }
    c.fillStyle = lin(c, 0, by - 34, 0, by, [[0, 'rgba(90,120,60,0)'], [1, 'rgba(90,120,60,0.5)']]); c.fillRect(x - hw0, by - 34, hw0 * 2, 34);
    c.restore();
    // ivy
    const vp = [];
    for (let i = 0; i <= 22; i++) { const k = i / 22, yy = by - 4 - k * 96, hw = lerp(hw0, hw1, (by - yy) / (by - y1)); vp.push([x - hw * 0.85 + Math.sin(k * 8) * hw * 0.45 + hw * 0.5 * k, yy]); }
    c.strokeStyle = '#3e6a32'; c.lineWidth = 1.4; strokePts(c, vp); c.stroke();
    for (let i = 1; i < vp.length; i++) { c.fillStyle = i % 3 ? '#5c9c44' : '#8fcf5e'; leaflet(c, vp[i][0], vp[i][1], 6, R.range(-2.7, -0.4), 2.5); }
    // door + lamp, slit window
    c.fillStyle = '#5a3a26'; c.beginPath(); c.moveTo(x - 6.5, by - 3); c.lineTo(x - 6.5, by - 16); c.arc(x, by - 16, 6.5, Math.PI, 0); c.lineTo(x + 6.5, by - 3); c.closePath(); c.fill();
    c.strokeStyle = '#8f8774'; c.lineWidth = 1.8; c.stroke();
    glow(c, x + 11, by - 24, 12, '#ffe9a0', 0.6); c.fillStyle = '#fff3b0'; circ(c, x + 11, by - 24, 1.8); c.fill();
    c.fillStyle = '#4a3a30'; c.fillRect(x - 2.5, by - 70, 5, 11); c.beginPath(); c.arc(x, by - 70, 2.5, Math.PI, 0); c.fill();
    c.fillStyle = 'rgba(255,230,150,0.85)'; c.fillRect(x - 1.5, by - 69, 3, 8);
    // balcony
    c.fillStyle = '#8e8676'; ell(c, x, y1 + 2, hw1 + 10, 4.5); c.fill();
    c.fillStyle = '#e8e2d0'; ell(c, x, y1, hw1 + 10, 4); c.fill();
    c.strokeStyle = '#7e5a3c'; c.lineWidth = 1.2;
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI, px = x + Math.cos(a) * (hw1 + 9), py = y1 + Math.sin(a) * 3.6; c.beginPath(); c.moveTo(px, py); c.lineTo(px, py - 7); c.stroke(); }
    c.beginPath(); c.ellipse(x, y1 - 7, hw1 + 9, 3.6, 0, 0, Math.PI); c.stroke();
    // lamp room
    const ly0 = y1 - 1, ly1 = y1 - 26;
    glow(c, LAMP1[0], LAMP1[1], 70, '#fff2a0', 0.55, 'screen');
    c.fillStyle = lin(c, x - 9, 0, x + 9, 0, [[0, '#ffe680'], [0.5, '#fffbe0'], [1, '#ffe27a']]); c.fillRect(x - 9, ly1, 18, ly0 - ly1);
    c.fillStyle = '#fffff4'; ell(c, x, LAMP1[1], 4.5, 7); c.fill();
    c.strokeStyle = '#8a5432'; c.lineWidth = 1.4;
    for (const dx of [-9, -3, 3, 9]) { c.beginPath(); c.moveTo(x + dx, ly0); c.lineTo(x + dx, ly1); c.stroke(); }
    c.fillStyle = '#7e4b2e'; c.fillRect(x - 11, ly0 - 1, 22, 3); c.fillRect(x - 11, ly1 - 2, 22, 3);
    // firefly-wing vanes
    for (const s of [-1, 1]) {
      c.fillStyle = 'rgba(160,250,232,0.55)'; ell(c, x + s * 19, ly1 + 4, 12, 4.5, s * -0.55); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1; c.stroke();
      c.strokeStyle = 'rgba(80,170,160,0.6)'; c.beginPath(); c.moveTo(x + s * 9, ly1 + 8); c.lineTo(x + s * 28, ly1 - 1); c.stroke();
    }
    // copper dome + finial
    c.fillStyle = lin(c, x - 12, 0, x + 12, 0, [[0, '#7e4b2e'], [0.6, '#d8945a'], [1, '#f0bc84']]);
    c.beginPath(); c.moveTo(x - 12, ly1 - 1); c.quadraticCurveTo(x - 11, ly1 - 15, x, ly1 - 17); c.quadraticCurveTo(x + 11, ly1 - 15, x + 12, ly1 - 1); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(100,200,176,0.6)'; c.lineWidth = 1.2;
    for (const dx of [-7, -2, 4]) { c.beginPath(); c.moveTo(x + dx, ly1 - 12 + Math.abs(dx) * 0.4); c.lineTo(x + dx - 0.5, ly1 - 2); c.stroke(); }
    c.strokeStyle = '#6a4a34'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, ly1 - 17); c.lineTo(x, ly1 - 34); c.stroke();
    glow(c, x, ly1 - 35, 8, '#7ff0d8', 0.7); c.fillStyle = '#c8fff4'; circ(c, x, ly1 - 35, 1.8); c.fill();
  }

  function padProps(c) {
    const crate = (x, y, s) => {
      c.fillStyle = '#a8743f'; c.fillRect(x - s / 2, y - s, s, s);
      c.fillStyle = '#d9a466'; poly(c, [[x - s / 2, y - s], [x - s / 2 + 5, y - s - 4], [x + s / 2 + 5, y - s - 4], [x + s / 2, y - s]]); c.fill();
      c.fillStyle = '#7e5430'; poly(c, [[x + s / 2, y - s], [x + s / 2 + 5, y - s - 4], [x + s / 2 + 5, y - 4], [x + s / 2, y]]); c.fill();
      c.strokeStyle = 'rgba(80,50,24,0.7)'; c.lineWidth = 1; c.strokeRect(x - s / 2 + 1.5, y - s + 1.5, s - 3, s - 3);
      c.beginPath(); c.moveTo(x - s / 2 + 2, y - 2); c.lineTo(x + s / 2 - 2, y - s + 2); c.stroke();
    };
    shadowEll(c, 410, 304, 28, 5, 0.3);
    crate(400, 304, 15); crate(416, 305, 13); crate(406, 290, 12);
    c.fillStyle = '#5a8aa8'; c.fillRect(424, 293, 7, 12); c.fillStyle = '#7fb0cc'; c.fillRect(424, 293, 7, 2.5);  // fuel canister
    // wind-sock
    c.strokeStyle = '#6a6458'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(446, 304); c.lineTo(446, 252); c.stroke();
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#fffaf0' : '#ff8a4a'; const x0 = 447 + i * 7, x1 = x0 + 7, r0 = 5 - i * 0.8, r1 = 5 - (i + 1) * 0.8, d0 = i * 1.2, d1 = (i + 1) * 1.2; poly(c, [[x0, 252 + d0 - r0], [x1, 252 + d1 - r1], [x1, 252 + d1 + r1], [x0, 252 + d0 + r0]]); c.fill(); }
    // two firefly lamp posts at the back corners of the pad
    for (const [lx, ly] of [[178, 288], [358, 288]]) {
      c.strokeStyle = '#5a5248'; c.lineWidth = 2; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx, ly - 20); c.stroke();
      glow(c, lx, ly - 23, 12, '#fff0a0', 0.7); c.fillStyle = '#fffbe0'; circ(c, lx, ly - 23, 2.6); c.fill();
    }
  }

  function signpost(c, x, y) {
    shadowEll(c, x - 4, y + 1, 10, 2.5, 0.3);
    c.fillStyle = '#7a5236'; c.fillRect(x - 1.8, y - 34, 3.6, 34);
    c.fillStyle = '#c99a62';
    poly(c, [[x - 2, y - 32], [x + 20, y - 32], [x + 25, y - 28], [x + 20, y - 24], [x - 2, y - 24]]); c.fill();
    poly(c, [[x + 2, y - 21], [x - 18, y - 21], [x - 22, y - 17.5], [x - 18, y - 14], [x + 2, y - 14]]); c.fill();
    c.fillStyle = 'rgba(90,60,30,0.6)'; c.fillRect(x + 3, y - 29, 13, 1.2); c.fillRect(x - 15, y - 18, 12, 1.2);
    c.fillStyle = '#6faf52'; for (let i = 0; i < 5; i++) leaflet(c, x - 1, y - 6 - i * 3, 5, -0.4 - i * 0.5, 2);
  }

  function paintMeadow(c, rnd) {
    const R = kit(rnd, 1101), P = P1, HZ = 297;
    // ---- sky
    c.fillStyle = lin(c, 0, 30, 0, HZ, [[0, P.skyTop], [0.42, P.skyMid], [0.8, P.skyLow], [1, P.horizon]]);
    c.fillRect(0, 0, W, HZ + 4);
    glow(c, SUN1[0], SUN1[1], 430, '#fff1c4', 0.44);
    c.save(); c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 22; i++) {
      const a = R.range(-0.4, Math.PI + 0.6), sp = R.range(0.012, 0.04), len = R.range(260, 640);
      c.fillStyle = rad(c, SUN1[0], SUN1[1], len, [[0, rgba('#fff6d6', R.range(0.05, 0.11))], [1, rgba('#fff6d6', 0)]]);
      c.beginPath(); c.moveTo(SUN1[0], SUN1[1]); c.arc(SUN1[0], SUN1[1], len, a - sp, a + sp); c.closePath(); c.fill();
    }
    c.restore();
    blit(c, layer((k) => {
      for (let i = 0; i < 8; i++) {
        const cx = R.range(-40, 1000), cy = R.range(54, 116);
        k.fillStyle = rgba('#ffffff', R.range(0.16, 0.3));
        for (let j = 0; j < 6; j++) { ell(k, cx + R.range(-90, 90), cy + R.range(-5, 5), R.range(30, 110), R.range(1.5, 3.4), -0.04); k.fill(); }
      }
    }), { blur: 2 });
    sisterPlanet(c, 262, 122, 25);
    glow(c, SUN1[0], SUN1[1], 110, '#ffffff', 0.85);
    c.fillStyle = P.sun; circ(c, SUN1[0], SUN1[1], 29); c.fill();
    const CP = { lit: '#ffffff', mid: '#eef4f9', shade: '#b9cde2', base: '#9cb6d4' };
    blit(c, cloudLayer(R, [[684, 178, 262, 54], [244, 198, 150, 30], [478, 86, 150, 24], [936, 212, 160, 30], [330, 250, 130, 18]]
, CP, 0.8), { blur: 0.6 });
    glow(c, SUN1[0], SUN1[1], 230, '#fff4d0', 0.35, 'screen');

    // ---- far range, the ancient tree on the horizon, floating islets
    const m1 = ridgeLine(R, 244, 86, { levels: 7, rough: 0.5, shape: (x) => 0.32 + 0.68 * (0.5 + 0.5 * Math.cos((x / W) * TAU * 0.95 + 0.25)) });
    fillBelow(c, m1, lin(c, 0, 150, 0, 270, [[0, mix(P.mtnA, P.skyLow, 0.12)], [1, mix(P.mtnA, P.haze, 0.42)]]));
    c.save(); fillBelow(c, m1, 'rgba(0,0,0,0)'); c.clip();
    for (let i = 0; i < 70; i++) {
      const x = R.range(0, W), y = yAt(m1, x);
      c.strokeStyle = rgba(R() < 0.6 ? '#e6f4f2' : '#7aa4b4', R.range(0.12, 0.25)); c.lineWidth = R.range(1, 2.5);
      c.beginPath(); c.moveTo(x, y + 2); c.quadraticCurveTo(x + R.range(-4, 6), y + 14, x + R.range(-10, 14), y + R.range(22, 44)); c.stroke();
    }
    c.restore();
    farAncient(c, R, 640, 262, P);
    const m2 = ridgeLine(R, 268, 44, { levels: 6, rough: 0.55 });
    fillBelow(c, m2, lin(c, 0, 214, 0, 288, [[0, mix(P.mtnB, P.skyLow, 0.06)], [1, mix(P.mtnB, P.haze, 0.38)]]));
    blit(c, layer((k) => {
      for (const [x, y, w] of ISLES1) floatIsle(k, R, x, y, w, P);
      const fx = ISLES1[0][0] + ISLES1[0][2] * 0.33, fy = ISLES1[0][1] + 2;
      k.fillStyle = lin(k, 0, fy, 0, fy + 118, [[0, 'rgba(240,252,255,0.85)'], [0.7, 'rgba(240,252,255,0.35)'], [1, 'rgba(240,252,255,0)']]);
      k.beginPath(); k.moveTo(fx - 2.5, fy); k.lineTo(fx + 2.5, fy); k.lineTo(fx + 6, fy + 118); k.lineTo(fx - 5, fy + 118); k.closePath(); k.fill();
      softEll(k, fx, fy + 110, 22, 9, '#ffffff', 0.5);
      tint(k, P.haze, 0.26);
    }));
    c.fillStyle = lin(c, 0, 196, 0, HZ, [[0, rgba(P.haze, 0)], [1, rgba(P.haze, 0.32)]]); c.fillRect(0, 196, W, HZ - 196);

    // ---- rolling hills
    const fb = [];
    for (let x = -10; x <= W + 10; x += 6) fb.push([x, 281 - 7 * Math.sin(x / 61 + 1.3) - 4 * Math.sin(x / 19 + 0.4) - 10 * Math.exp(-(((x - 540) / 140) ** 2))]);
    fillBelow(c, fb, lin(c, 0, 262, 0, 300, [[0, mix(P.hillFar, P.haze, 0.42)], [1, mix(P.hillFar, P.haze, 0.18)]]));
    for (let i = 0; i < 90; i++) {
      const x = R.range(0, W), y = yAt(fb, x) + R.range(1, 7), r = R.range(2.4, 5.5);
      c.fillStyle = mix('#5a986a', P.haze, 0.42); circ(c, x, y - r * 0.6, r); c.fill();
      c.fillStyle = mix('#a8d48a', P.haze, 0.38); circ(c, x + r * 0.3, y - r * 0.95, r * 0.5); c.fill();
    }
    const hB = (x) => 298 - 52 * Math.exp(-(((x - 815) / 200) ** 2)) - 3 * Math.sin(x / 29 + 1);
    const hA = (x) => 298 - 50 * Math.exp(-(((x - 70) / 170) ** 2)) - 3 * Math.sin(x / 33);
    const hillFill = (fn, x0, x1, px) => {
      const pts = []; for (let x = x0; x <= x1; x += 5) pts.push([x, fn(x)]);
      fillBelow(c, pts, lin(c, 0, 240, 0, 300, [[0, P.hillAL], [1, P.hillA]]));
      c.save(); fillBelow(c, pts, 'rgba(0,0,0,0)'); c.clip();
      glow(c, px + 70, fn(px) + 6, 160, '#e8ffb0', 0.32);
    };
    hillFill(hB, 380, W + 20, 815);
    for (let j = 0; j < 10; j++) {
      c.strokeStyle = rgba(j % 2 ? '#c8e890' : '#5f9e4e', 0.3); c.lineWidth = 3.4;
      c.beginPath(); for (let x = 380; x <= W + 20; x += 8) { const y = hB(x) + 7 + j * 5 + 2 * Math.sin(x / 47 + j); x === 380 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
    }
    for (let x = 620; x < W; x += 7) { const y = hB(x) + 22 + 2 * Math.sin(x / 40); c.fillStyle = '#4f8a46'; circ(c, x, y, R.range(2.4, 3.6)); c.fill(); c.fillStyle = '#8fc66a'; circ(c, x + 1, y - 1.5, 1.3); c.fill(); }
    c.restore();
    hillFill(hA, -10, 470, 70);
    c.restore();
    const grove = { d: mix(P.leaf.d, P.haze, 0.12), m: mix(P.leaf.m, P.haze, 0.1), l: mix(P.leaf.l, P.haze, 0.08), h: P.leaf.h, trunk: P.leaf.trunk, trunkL: P.leaf.trunkL };

    for (const gx of [742, 772, 806, 842, 878, 918]) roundTree(c, R, gx + R.range(-4, 4), hB(gx) + 4, R.range(0.3, 0.44), grove);
    for (const gx of [470, 520]) roundTree(c, R, gx, hB(gx) + 2, 0.26, grove);
    roundTree(c, R, 18, hA(18) + 4, 0.42, grove);
    // a dark copse behind the beacon so the white tower reads against it
    const copse = { d: '#24583a', m: '#3a7a44', l: '#6fae52', h: '#c8ec90', trunk: '#5a3e2c', trunkL: '#84603e' };
    for (const [gx, s] of [[92, 0.5], [150, 0.58], [112, 0.66], [178, 0.44]]) roundTree(c, R, gx, hA(gx) + 6, s, copse, { lx: 0.7 });
    cottage(c, HUT1[0], HUT1[1]);

    // ---- the meadow
    const top = [];
    for (let x = -10; x <= W + 10; x += 10) top.push([x, HZ + 2 * Math.sin(x / 41) + 1.5 * Math.sin(x / 13)]);
    fillBelow(c, top, lin(c, 0, HZ - 4, 0, H, [[0, '#a6d573'], [0.18, P.g0], [0.6, P.g1], [1, P.g2]]));
    softPatches(c, R, 70, HZ + 6, H, ['#b6e27e', '#5d9f46', '#a2d86c', '#4f9040'], 0.1, 0.2, 7);
    for (let i = 0; i < 400; i++) {
      const x = R.range(0, W), y = R.range(HZ + 2, HZ + 30);
      c.fillStyle = rgba(R.pick(P.flowers), R.range(0.4, 0.85)); c.fillRect(x, y, 1.4, 1.1);
    }
    const path = softPath(c, R, [[18, 452, 40], [150, 458, 44], [300, 446, 46], [470, 436, 46], [640, 440, 46], [790, 452, 46], [940, 452, 40]], P.path, { n: 1500, cols: ['#f2e6b4', '#b8a674', '#cdbf88', '#ffffff'], worn: '#b09a64', alpha: 0.92 });
    const branch = softPath(c, R, [[176, 456, 38], [214, 404, 32], [246, 352, 26], [262, 322, 20]], P.path, { n: 500, cols: ['#f2e6b4', '#b8a674', '#cdbf88'], worn: '#b09a64', alpha: 0.85 });
    for (const [px, py] of [[70, 454], [890, 454]]) {
      for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; flagstone(c, R, px + Math.cos(a) * 42, py + Math.sin(a) * 13, R.range(6, 8.5), R.range(2.4, 3.4), '#b4ae9a', '#e8e2cc', '#7fb85a'); }
    }
    grassSheen(c, R, 5200, HZ + 2, H + 4, ['#5e9f45', '#4c8c3c', '#a8d874', '#8cc65e'], 0.45, 0.6, 2.4, (x, y) => y > 330 && y < 560 && R() < 0.4);
    pathEdges(c, R, path, ['#6fb252', '#88c460', '#5a9a44'], 1.1, 3);
    pathEdges(c, R, branch, ['#6fb252', '#88c460', '#5a9a44'], 0.9, 3);
    for (let i = 0; i < 26; i++) { const p = R.pick(path); flagstone(c, R, p[0] + R.range(-p[2] * 0.4, p[2] * 0.4), p[1] + R.range(-8, 8), R.range(1.5, 3.2), R.range(1, 1.8), '#a69a7a', '#e2d8b8'); }

    // ---- the landing pad and the beacon
    padProps(c);
    landingPad(c, R);
    beaconTower(c, R);

    // ---- horizon band details: bushes, fence, sign
    const bushP = { d: '#3f7f44', m: '#5e9f4e', l: '#9ed06a', h: '#d8f4a0' };
    for (const bx of [486, 520, 700, 742, 960]) foliage(c, R, bx, HZ - 2, R.range(12, 18), R.range(8, 11), bushP, { n: 6, lx: 0.7 });
    for (let x = 560; x <= 680; x += 20) {
      shadowEll(c, x - 3, 311, 6, 1.6, 0.3);
      c.fillStyle = '#8a6040'; c.fillRect(x - 1.6, 296, 3.2, 15); c.fillStyle = '#b88a5a'; c.fillRect(x - 1.6, 296, 1.4, 15);
    }
    c.strokeStyle = '#a27448'; c.lineWidth = 2; c.beginPath(); c.moveTo(558, 300); c.lineTo(682, 299); c.moveTo(558, 306); c.lineTo(682, 305.5); c.stroke();
    for (let x = 556; x < 690; x += 7) tuft(c, R, x, 312, 0.8, ['#5c9c44', '#7fbe58'], 2);
    signpost(c, 842, 318);
    for (let i = 0; i < 46; i++) { const x = R.range(380, W), y = R.range(HZ + 4, HZ + 26); tuft(c, R, x, y, 0.7, ['#5c9c44', '#7fbe58', '#9ad06a'], 3); }
    // ---- sparse walk-zone details (kept small and low contrast)
    for (let i = 0; i < 90; i++) {
      const x = R.range(20, W - 20), y = R.range(334, 560), s = 0.7 + (y - 300) / 400;
      if (Math.abs(y - yAt(path, x)) < 26) continue;
      const k = R();
      if (k < 0.5) blossom(c, x, y, 2.4 * s, R.pick(P.flowers), '#fff3a0', 5, R.range(0, 1));
      else if (k < 0.8) { c.fillStyle = rgba('#3f8a3c', 0.55); for (let j = 0; j < 3; j++) { const a = (j / 3) * TAU; ell(c, x + Math.cos(a) * 2.2 * s, y + Math.sin(a) * 1.3 * s, 2 * s, 1.3 * s); c.fill(); } }
      else tuft(c, R, x, y, s * 0.8, ['#5c9c44', '#86c460'], 3);
    }
    // fairy ring of tiny mushrooms
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + R.range(-0.1, 0.1), mx = 640 + Math.cos(a) * 30, my = 350 + Math.sin(a) * 9;
      c.fillStyle = '#f4ecd8'; c.fillRect(mx - 0.8, my - 4, 1.6, 4);
      c.fillStyle = i % 3 ? '#fff6ea' : '#ffb08a'; ell(c, mx, my - 4.5, 3, 2); c.fill();
    }
    // bottom band: richer flowers framing the lower edge
    for (let i = 0; i < 120; i++) {
      const x = R.range(0, W), y = R.range(566, 600);
      if (R() < 0.55) blossom(c, x, y, R.range(2.6, 4), R.pick(P.flowers), '#fff3a0', 5, R.range(0, 1));
      else tuft(c, R, x, y + 4, 1.6, ['#4c8c3c', '#6fae4e', '#8cc65e'], 4);
    }

    // ---- foreground framing (slightly out of focus)
    blit(c, layer((k) => {
      for (let i = 0; i < 6; i++) frond(k, R.range(-30, 20), 615, R.range(120, 175), R.range(-1.4, -0.55), R.range(0.5, 0.9), i % 2 ? P.fgM : P.fgD, { cols: [P.fgD, P.fgM, P.fgM] });
      bigLeaf(k, -6, 612, 118, -1.05, 26, '#2f7a42', '#235f36', 'rgba(160,220,120,0.5)');
      bigLeaf(k, 18, 612, 96, -0.62, 22, '#3a8a48', '#2a6a3a', 'rgba(170,230,130,0.5)');
      for (const [bx, top2] of [[26, 512], [44, 530], [12, 540]]) {
        k.strokeStyle = '#2f6a3c'; k.lineWidth = 2; k.beginPath(); k.moveTo(bx, 600); k.quadraticCurveTo(bx + 6, (600 + top2) / 2, bx + 10, top2); k.stroke();
        for (let j = 0; j < 4; j++) { const yy = top2 + j * 12, xx = bx + 10 - j * 1.5; k.fillStyle = j % 2 ? '#ff9ec0' : '#ffb8d2'; k.beginPath(); k.moveTo(xx, yy); k.quadraticCurveTo(xx + 8, yy + 2, xx + 6, yy + 10); k.quadraticCurveTo(xx + 2, yy + 8, xx - 1, yy + 11); k.quadraticCurveTo(xx - 3, yy + 3, xx, yy); k.fill(); }
      }
      for (let i = 0; i < 26; i++) blade(k, R.range(860, 975), 606, R.range(40, 92), R.range(-26, 6), R.range(2, 3.8), R.pick([P.fgD, P.fgM, '#3f8a46']));
      for (let i = 0; i < 4; i++) frond(k, R.range(950, 990), 615, R.range(110, 150), -Math.PI + R.range(0.6, 1.3), -R.range(0.5, 0.8), i % 2 ? P.fgM : P.fgD, { cols: [P.fgD, P.fgM] });
      for (const [fx, fy] of [[912, 548], [938, 560], [892, 570]]) {
        k.strokeStyle = '#2f6a3c'; k.lineWidth = 1.6; k.beginPath(); k.moveTo(fx, 600); k.quadraticCurveTo(fx - 4, (600 + fy) / 2, fx, fy); k.stroke();
        blossom(k, fx, fy, 7, '#ffffff', '#ffcf3a', 8, 0.2);
      }
      // a sunlit branch from the top-right corner
      const br = qpts([980, 30], [920, 56], [862, 118], 16);
      tube(k, br, 10, 3, '#6a4a32');
      for (let i = 2; i < br.length; i++) {
        const p = br[i];
        k.fillStyle = i % 3 ? 'rgba(170,224,104,0.92)' : 'rgba(120,190,80,0.95)';
        leaflet(k, p[0], p[1], R.range(14, 22), R.range(1.1, 2.6), R.range(4.5, 6.5));
        if (i % 2) { k.fillStyle = 'rgba(206,244,140,0.85)'; leaflet(k, p[0], p[1], R.range(12, 18), R.range(0.2, 1.0), R.range(4, 5.5)); }
      }
    }), { blur: 1.1 });

    // ---- light
    c.save(); c.globalCompositeOperation = 'screen';
    c.fillStyle = lin(c, W, 0, W * 0.3, H, [[0, rgba('#fff0c8', 0.12)], [1, rgba('#fff0c8', 0)]]); c.fillRect(0, 0, W, H);

    c.restore();
    vignette(c, '#1f4a36', 0.32, 0.5);
  }

  let L1 = null;
  function liveMeadow(ctx, t, rnd) {
    if (!L1) {
      const R = kit(rnd, 1177);
      L1 = { motes: [], flies: [], birds: [], shadows: [] };
      for (let i = 0; i < 34; i++) L1.motes.push({ x: R.range(0, W), y: R.range(140, 590), r: R.range(0.8, 1.9), sp: R.range(4, 12), ph: R.range(0, TAU), f: R.range(0.3, 0.9) });
      for (let i = 0; i < 4; i++) L1.flies.push({ cx: R.range(140, 820), cy: R.range(300, 345), rx: R.range(50, 120), ry: R.range(10, 24), w: R.range(0.15, 0.3), ph: R.range(0, TAU), col: R.pick(['#fff6b0', '#ffffff', '#bfe6ff', '#ffc6de']) });
      for (let i = 0; i < 3; i++) L1.birds.push({ x: R.range(0, W), y: R.range(108, 150), sp: R.range(10, 16), ph: R.range(0, TAU) });
      for (let i = 0; i < 2; i++) L1.shadows.push({ x: R.range(0, 1500), y: R.range(380, 520), r: R.range(150, 220), sp: R.range(5, 8) });
    }
    // cloud shadows drifting over the meadow
    for (const s of L1.shadows) softEll(ctx, wrap(s.x + t * s.sp, -300, 1260), s.y, s.r, s.r * 0.28, '#1d4a2a', 0.09);
    // the beacon: breathing lamp + slow sweeping beam
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = rgba('#fff2a0', 0.18 + 0.14 * pulse); circ(ctx, LAMP1[0], LAMP1[1], 22 + pulse * 6); ctx.fill();
    const cs = Math.cos(t * 0.7), len = 150 * Math.abs(cs), dir = cs > 0 ? 1 : -1;
    if (len > 8) {
      ctx.fillStyle = lin(ctx, LAMP1[0], 0, LAMP1[0] + dir * len, 0, [[0, rgba('#fff6c0', 0.22 * Math.abs(cs))], [1, rgba('#fff6c0', 0)]]);
      poly(ctx, [[LAMP1[0], LAMP1[1] - 3], [LAMP1[0] + dir * len, LAMP1[1] - 14], [LAMP1[0] + dir * len, LAMP1[1] + 12], [LAMP1[0], LAMP1[1] + 3]]); ctx.fill();
    }
    ctx.restore();
    // pad rim lights chase
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, k = Math.max(0, Math.cos(t * 2.6 - i * 0.52));
      mote(ctx, PAD1.x + Math.cos(a) * PAD1.rx * 0.93, PAD1.y + Math.sin(a) * PAD1.ry * 0.93 - 0.4, 1.6, '#fff4a8', 0.25 + 0.75 * k * k);
    }
    // islet waterfall
    const fx = ISLES1[0][0] + ISLES1[0][2] * 0.33, fy = ISLES1[0][1] + 4;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    for (let i = 0; i < 8; i++) { const k = (t * 0.9 + i / 8) % 1; ctx.fillRect(fx - 1.5 + Math.sin(i * 2.1) * 1.5, fy + k * 104, 1.6, 9); }
    // chimney smoke
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.12 + i / 4) % 1, sx = HUT1[0] + 9 + k * 14 + Math.sin(t + i) * 2, sy = HUT1[1] - 32 - k * 40;
      ctx.fillStyle = rgba('#ffffff', 0.35 * (1 - k)); circ(ctx, sx, sy, 2.5 + k * 6); ctx.fill();
    }
    // birds
    ctx.strokeStyle = 'rgba(60,80,110,0.55)'; ctx.lineWidth = 1.3;
    for (const b of L1.birds) {
      const x = wrap(b.x + t * b.sp, -30, W + 30), y = b.y + Math.sin(t * 0.5 + b.ph) * 6, f = Math.sin(t * 7 + b.ph) * 3;
      ctx.beginPath(); ctx.moveTo(x - 6, y - f); ctx.quadraticCurveTo(x - 2, y - 1, x, y + 1); ctx.quadraticCurveTo(x + 2, y - 1, x + 6, y - f); ctx.stroke();
    }
    // butterflies
    for (const f of L1.flies) {
      const x = f.cx + Math.sin(t * f.w * 2 + f.ph) * f.rx, y = f.cy + Math.sin(t * f.w * 3.1 + f.ph * 2) * f.ry - Math.abs(Math.sin(t * 3 + f.ph)) * 4;
      const flap = 0.25 + 0.75 * Math.abs(Math.sin(t * 13 + f.ph));
      ctx.fillStyle = rgba(f.col, 0.9);
      ell(ctx, x - 2.4 * flap, y, 2.6 * flap, 2, 0.4); ctx.fill();
      ell(ctx, x + 2.4 * flap, y, 2.6 * flap, 2, -0.4); ctx.fill();
    }
    // pollen motes
    for (const m of L1.motes) {
      const x = wrap(m.x + t * m.sp, -10, W + 10), y = m.y + Math.sin(t * m.f + m.ph) * 9;
      mote(ctx, x, y, m.r, '#fffbe0', 0.45 + 0.4 * Math.sin(t * 2 + m.ph));
    }
  }

  // =================================================================== AREA 2 · 苔毯林地
  const P2 = {
    top: '#0c2a26', upper: '#1b4a3f', lower: '#4f8f78', mist: '#a8dbc5', gap: '#f2ffd6',
    farT: '#5f9e8c', midT: '#3c6f62',
    bark: '#4b4234', barkD: '#272219', barkL: '#857257',
    g0: '#68ac66', g1: '#418a46', g2: '#225534', trail: '#86744e',
    capA: { cap: '#ec7752', capL: '#ffb48c', capD: '#97402e', spot: '#fff1d6' },
    capB: { cap: '#a47ad6', capL: '#d8b8ff', capD: '#56388a', spot: '#f4eaff' },
    capC: { cap: '#efae48', capL: '#ffe29a', capD: '#a46822', spot: '#fff6dc' },
    stem: { stem: '#ece0c6', stemL: '#fffaee', stemD: '#a2927a', gill: '#ffe4b0', glow: '#8ff6e2', moss: '#4f8f42' },
    leaf: { d: '#0d2a23', m: '#1a4636', l: '#3a7a4e', h: '#8fd07a' },
    moss: { base: '#5d6a5c', dark: '#323d34', lite: '#909c86', moss: '#548f44', mossL: '#9ad06a' },
    fgD: '#0b231c', fgM: '#16402d',
  };
  const HERO2 = { x: 754, y: 306, sh: 162, sw: 30, cw: 246, ch: 74, lean: 12 };

  const SHB2 = { x: 892, y: 300, sh: 112, sw: 18, cw: 134, ch: 46, lean: -10 };
  const SHC2 = { x: 636, y: 306, sh: 66, sw: 14, cw: 92, ch: 34, lean: -4 };
  const BEAMS2 = [[236, 40, 26, 410, 600, 110], [282, 40, 40, 530, 600, 160], [338, 40, 22, 610, 600, 90], [390, 40, 34, 740, 600, 130]];
  const POND2 = { x: 430, y: 307, rx: 128, ry: 13 };
  const FALLS2 = { x: 607, top: 214, bot: 300 };
  const JARS2 = [[900, 554], [918, 551], [936, 556]];

  function mossBridge(c, R, P) {
    const hz = (col, k) => mix(col, P.mist, k == null ? 0.32 : k);
    const M = { base: hz(P.moss.base), dark: hz(P.moss.dark), lite: hz(P.moss.lite), moss: hz(P.moss.moss, 0.25), mossL: hz(P.moss.mossL, 0.2) };
    blit(c, layer((k) => {
      boulder(k, R, 262, 302, 116, 64, M, { lx: 0.7 });
      boulder(k, R, 280, 252, 74, 40, M, { lx: 0.7, noShadow: true });
      boulder(k, R, 586, 302, 104, 78, M, { lx: -0.7 });
      boulder(k, R, 594, 236, 66, 40, M, { lx: -0.7, noShadow: true });
      // root plate at the fallen giant's left end
      for (let i = 0; i < 12; i++) {
        const a = R.range(-Math.PI, Math.PI), len = R.range(20, 46);
        tube(k, qpts([228, 226], [228 + Math.cos(a) * len * 0.5 + R.range(-6, 6), 226 + Math.sin(a) * len * 0.5], [228 + Math.cos(a) * len, 226 + Math.sin(a) * len * 0.8], 8), 7, 1.2, hz('#4a3c2c', 0.3));
      }
      softEll(k, 228, 226, 30, 30, hz('#2a2218', 0.3), 0.9);
      const pts = qpts([226, 226], [420, 194], [608, 206], 34);
      tube(k, pts, 52, 42, hz(P.bark, 0.28));
      tube(k, pts.map((p) => [p[0], p[1] + 10]), 30, 24, rgba(hz(P.barkD, 0.22), 0.75));
      tube(k, pts.map((p) => [p[0], p[1] - 12]), 14, 10, rgba(hz(P.barkL, 0.2), 0.55));
      for (let i = 0; i < 10; i++) {
        const off = R.range(-18, 16);
        k.strokeStyle = rgba(i % 2 ? hz(P.barkL) : hz(P.barkD), 0.5); k.lineWidth = R.range(1, 2.4);
        k.beginPath(); pts.forEach((p, j) => { const y = p[1] + off + Math.sin(j * 0.7 + i) * 1.4; j ? k.lineTo(p[0], y) : k.moveTo(p[0], y); }); k.stroke();
      }
      // broken end (rings) at the right
      k.fillStyle = hz('#c4a676', 0.25); ell(k, 609, 206, 10, 21, 0.06); k.fill();
      k.strokeStyle = rgba(hz('#7a6040', 0.2), 0.7); k.lineWidth = 1;
      for (let i = 1; i < 4; i++) { ell(k, 609, 206, 10 - i * 2.4, 21 - i * 5, 0.06); k.stroke(); }
      k.fillStyle = hz('#3a2e20', 0.25); ell(k, 609, 207, 3, 7, 0.06); k.fill();
      // moss blanket on top
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], w = lerp(52, 42, i / (pts.length - 1)) / 2;
        k.fillStyle = M.moss; ell(k, p[0] + R.range(-4, 4), p[1] - w + 4, R.range(8, 14), R.range(5, 8)); k.fill();
        k.fillStyle = M.mossL; ell(k, p[0] + R.range(-4, 4), p[1] - w + 1, R.range(5, 9), R.range(2.5, 4)); k.fill();
        if (R() < 0.6) { k.fillStyle = M.moss; ell(k, p[0], p[1] - w + 10, R.range(2, 3.5), R.range(5, 9)); k.fill(); }
      }
      const fernCols = [hz('#3f8a46', 0.25), hz('#5fae52', 0.22)];
      for (let i = 0; i < 6; i++) { const p = pts[R.int(3, pts.length - 4)]; frond(k, p[0], p[1] - 22, R.range(22, 36), -Math.PI / 2 + R.range(-0.9, 0.9), R.range(-0.5, 0.5), fernCols[0], { cols: fernCols }); }
      roundTree(k, R, 470, 186, 0.36, { d: hz('#2f6a40', 0.28), m: hz('#4f9a4c', 0.25), l: hz('#9ad06a', 0.2), trunk: hz('#5a4632', 0.3) }, { noShadow: true, lx: -0.6 });
      for (let i = 0; i < 30; i++) { const p = R.pick(pts); if (p[0] < 300 || p[0] > 560) continue; strand(k, R, p[0] + R.range(-4, 4), p[1] + 14, R.range(10, 44), rgba(hz('#9ac08a', 0.2), 0.8), R.range(1, 2)); }
      for (let i = 0; i < 9; i++) { const p = R.pick(pts); glow(k, p[0], p[1] + 10, 6, '#9ff7e8', 0.8); k.fillStyle = '#e8fff8'; circ(k, p[0], p[1] + 10, 1.2); k.fill(); }
    }));
    // a thin spring falling off the broken end
    c.fillStyle = lin(c, 0, FALLS2.top, 0, FALLS2.bot, [[0, 'rgba(230,255,248,0.85)'], [1, 'rgba(230,255,248,0.35)']]);
    c.beginPath(); c.moveTo(FALLS2.x - 3, FALLS2.top); c.quadraticCurveTo(FALLS2.x + 2, FALLS2.top + 6, FALLS2.x + 1, FALLS2.top + 20); c.lineTo(FALLS2.x + 4, FALLS2.bot); c.lineTo(FALLS2.x - 6, FALLS2.bot); c.lineTo(FALLS2.x - 4, FALLS2.top + 20); c.closePath(); c.fill();
    softEll(c, FALLS2.x - 1, FALLS2.bot, 26, 9, '#ffffff', 0.55);
  }

  function springPool(c, R) {
    const { x, y, rx, ry } = POND2;
    c.fillStyle = lin(c, 0, y - ry, 0, y + ry, [[0, '#3f8a80'], [0.5, '#b8eedc'], [1, '#5fa898']]);
    ell(c, x, y, rx, ry); c.fill();
    c.save(); ell(c, x, y, rx, ry); c.clip();
    softEll(c, x - 10, y - 2, rx * 0.6, ry * 0.8, '#f4ffe8', 0.7);
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1;
    for (let i = 0; i < 9; i++) { const yy = y - ry + 3 + i * 2.6, xx = x + R.range(-rx * 0.6, rx * 0.6); c.beginPath(); c.moveTo(xx - R.range(8, 22), yy); c.lineTo(xx + R.range(8, 22), yy); c.stroke(); }
    c.fillStyle = 'rgba(40,80,60,0.35)'; ell(c, x + 30, y - ry + 1, rx * 0.7, 3); c.fill();
    c.restore();
    c.strokeStyle = 'rgba(40,70,50,0.6)'; c.lineWidth = 2; ell(c, x, y + 0.5, rx, ry); c.stroke();
    for (let i = 0; i < 16; i++) { const a = R.range(0, TAU); flagstone(c, R, x + Math.cos(a) * rx * 1.02, y + Math.sin(a) * ry * 1.05, R.range(4, 8), R.range(2, 3), '#5f6c5e', '#97a48e', '#5f9a4c'); }
    for (const [lx, ly, r] of [[372, 309, 6], [392, 303, 4.5], [478, 311, 5.5], [500, 303, 4]]) {
      c.fillStyle = '#4f9a4c'; c.beginPath(); c.ellipse(lx, ly, r, r * 0.38, 0, 0.35, TAU - 0.15); c.lineTo(lx, ly); c.closePath(); c.fill();
      c.fillStyle = 'rgba(180,240,140,0.6)'; ell(c, lx - r * 0.25, ly - r * 0.08, r * 0.4, r * 0.12); c.fill();
    }
    blossom(c, 480, 309, 3.4, '#fff6fa', '#ffd84a', 6, 0.3);
    for (let i = 0; i < 14; i++) {
      const rxx = R() < 0.5 ? x - rx + R.range(-4, 14) : x + rx - R.range(-4, 14);
      blade(c, rxx, y + R.range(-4, 6), R.range(14, 26), R.range(-4, 4), 1.1, R.pick(['#3f7a40', '#5f9e4c', '#2f6a3a']));
    }
  }

  function healerPod(c, R) {
    const x = 196, y = 302;
    shadowEll(c, x - 4, y + 2, 40, 7, 0.35);
    c.fillStyle = '#8c8e82'; ell(c, x, y, 32, 7); c.fill();
    c.fillStyle = lin(c, 0, y - 40, 0, y, [[0, '#9ad06a'], [0.5, '#5f9e4c'], [1, '#3f7a3c']]);
    c.beginPath(); c.moveTo(x - 30, y - 1); c.bezierCurveTo(x - 30, y - 42, x + 30, y - 42, x + 30, y - 1); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(40,80,40,0.5)'; c.lineWidth = 1;
    for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(x, y - 1, 30 - i * 0.5, 31 - i * 7.5, 0, Math.PI, 0); c.stroke(); }
    for (let i = 0; i < 18; i++) { c.fillStyle = R.pick(['#a8dc78', '#6fae52', '#4f8f42']); const a = R.range(Math.PI * 1.05, Math.PI * 1.95); ell(c, x + Math.cos(a) * 29, y - 1 + Math.sin(a) * 31, R.range(2, 4), R.range(1.5, 3)); c.fill(); }
    c.fillStyle = '#2a4a3a'; c.beginPath(); c.moveTo(x - 9, y - 1); c.lineTo(x - 9, y - 14); c.arc(x, y - 14, 9, Math.PI, 0); c.lineTo(x + 9, y - 1); c.closePath(); c.fill();
    c.fillStyle = rad(c, x, y - 10, 14, [[0, '#e8fff0'], [1, '#7fe0b0']]); c.beginPath(); c.moveTo(x - 7, y - 1); c.lineTo(x - 7, y - 14); c.arc(x, y - 14, 7, Math.PI, 0); c.lineTo(x + 7, y - 1); c.closePath(); c.fill();
    glow(c, x, y - 12, 34, '#9ff7c8', 0.5, 'screen');
    // leaf-and-plus emblem
    c.fillStyle = '#f4fff0'; circ(c, x, y - 30, 5.2); c.fill();
    c.fillStyle = '#4fc08a'; c.fillRect(x - 3.2, y - 31, 6.4, 2); c.fillRect(x - 1, y - 33.2, 2, 6.4);
    c.strokeStyle = '#d8d8d0'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 16, y - 26); c.lineTo(x + 21, y - 40); c.stroke();
    glow(c, x + 21, y - 41, 6, '#7ff0d8', 0.8); c.fillStyle = '#e8fffa'; circ(c, x + 21, y - 41, 1.3); c.fill();
  }

  function heroDetails(c, R, cap) {
    const { x, y, sh, sw, ch } = HERO2;
    const stemAt = (yy) => { const k = (y - yy) / sh; return [lerp(x, cap.cx, k), (sw / 2) * (1 - 0.25 * k)]; };
    for (let i = 0; i < 6; i++) {
      const yy = y - 24 - i * 24, s = stemAt(yy), side = i % 2 ? 1 : -1;
      bracket(c, s[0] + side * (s[1] + 4), yy, 22 - i, 6.5, '#d89a48', '#ffe0a0');
    }
    // door with a lamp
    c.fillStyle = '#4a3020'; c.beginPath(); c.moveTo(x - 9, y - 1); c.lineTo(x - 9, y - 18); c.arc(x, y - 18, 9, Math.PI, 0); c.lineTo(x + 9, y - 1); c.closePath(); c.fill();
    c.fillStyle = '#7a5232'; c.beginPath(); c.moveTo(x - 7, y - 1); c.lineTo(x - 7, y - 18); c.arc(x, y - 18, 7, Math.PI, 0); c.lineTo(x + 7, y - 1); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(40,24,12,0.6)'; c.lineWidth = 1; for (const dx of [-3.5, 0, 3.5]) { c.beginPath(); c.moveTo(x + dx, y - 1); c.lineTo(x + dx, y - 22); c.stroke(); }
    c.fillStyle = '#ffe08a'; circ(c, x + 4, y - 11, 1.2); c.fill();
    c.strokeStyle = '#4a3020'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 14, y - 30); c.lineTo(x + 14, y - 24); c.stroke();
    glow(c, x + 14, y - 20, 16, '#ffd88a', 0.7); c.fillStyle = '#fff2c0'; ell(c, x + 14, y - 20, 3, 4); c.fill();
    // round window, warm light
    const wy = y - sh * 0.5, ws = stemAt(wy);
    c.fillStyle = '#5a3a22'; circ(c, ws[0] + 2, wy, 7); c.fill();
    c.fillStyle = rad(c, ws[0] + 2, wy, 6, [[0, '#fff6c8'], [1, '#ffc060']]); circ(c, ws[0] + 2, wy, 5.4); c.fill();
    c.strokeStyle = '#5a3a22'; c.lineWidth = 1; c.beginPath(); c.moveTo(ws[0] + 2, wy - 5.4); c.lineTo(ws[0] + 2, wy + 5.4); c.moveTo(ws[0] - 3.4, wy); c.lineTo(ws[0] + 7.4, wy); c.stroke();
    glow(c, ws[0] + 2, wy, 22, '#ffd88a', 0.45, 'screen');
    // moss and a sprout on top of the cap
    for (let i = 0; i < 16; i++) { c.fillStyle = R.pick(['#5f9e4c', '#86c45a', '#3f7a3c']); ell(c, cap.cx + R.range(-46, 46), cap.cy - ch * R.range(0.9, 1.0), R.range(4, 9), R.range(2, 3.5)); c.fill(); }
    c.strokeStyle = '#4f8f42'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(cap.cx - 14, cap.cy - ch + 1); c.quadraticCurveTo(cap.cx - 18, cap.cy - ch - 10, cap.cx - 12, cap.cy - ch - 16); c.stroke();
    c.fillStyle = '#8fd060'; leaflet(c, cap.cx - 12, cap.cy - ch - 16, 9, -0.4, 3.5); leaflet(c, cap.cx - 13, cap.cy - ch - 12, 8, -2.6, 3);
  }

  function shroomThreads(c, R, cap, cw, n) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = R.range(0.2, Math.PI - 0.2), x = cap.cx + Math.cos(a) * cw * 0.47, y = cap.cy + Math.sin(a) * cap.ry * 0.95, len = R.range(14, 46);
      c.strokeStyle = 'rgba(160,250,230,0.45)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + R.range(-3, 3), y + len * 0.5, x + R.range(-2, 2), y + len); c.stroke();
      pts.push([x, y + len]);
      glow(c, x, y + len, 7, '#9ff7e8', 0.8); c.fillStyle = '#f0fffb'; circ(c, x, y + len, 1.4); c.fill();
    }
    return pts;
  }

  let THREADS2 = null;
  function paintWood(c, rnd) {
    const R = kit(rnd, 2202), P = P2, HZ = 292;
    // ---- deep forest backdrop
    c.fillStyle = lin(c, 0, 0, 0, HZ + 10, [[0, P.top], [0.34, P.upper], [0.74, P.lower], [1, P.mist]]);
    c.fillRect(0, 0, W, HZ + 10);
    glow(c, 310, 120, 460, P.gap, 0.5);
    glow(c, 300, 70, 170, '#ffffff', 0.55);
    const hazeAt = (x) => Math.exp(-(((x - 320) / 260) ** 2));
    blit(c, layer((k) => {
      for (let i = 0; i < 20; i++) {
        const x = (i / 20) * W + R.range(-14, 14), w = R.range(6, 14);
        bgTrunk(k, x, 30, HZ + 4, w, mix(P.farT, P.mist, 0.38 + 0.4 * hazeAt(x)), null, 0);
      }
    }), { blur: 1.6 });
    c.fillStyle = lin(c, 0, 150, 0, HZ + 6, [[0, rgba(P.mist, 0)], [1, rgba(P.mist, 0.55)]]); c.fillRect(0, 150, W, HZ - 144);
    blit(c, layer((k) => {
      for (const bx of [100, 168, 236, 402, 548, 640, 712, 812, 868]) {
        const x = bx + R.range(-12, 12), w = R.range(16, 30), col = mix(P.midT, P.mist, 0.14 + 0.36 * hazeAt(x));
        bgTrunk(k, x, 24, HZ + 6, w, col, mix(col, P.gap, 0.55), x < 320 ? 1 : -1);
        for (let b = 0; b < 2; b++) {
          const by = R.range(70, 170), s = R.sign();
          tube(k, qpts([x, by], [x + s * 30, by - 20], [x + s * R.range(50, 80), by - R.range(30, 60)], 10), w * 0.35, 2, col);
        }
        for (let m = 0; m < 6; m++) strand(k, R, x + R.range(-w, w), R.range(60, 170), R.range(16, 50), rgba(mix('#a8c89a', P.mist, 0.4), 0.7), R.range(1, 2.2));
      }
    }), { blur: 0.7 });
    // static light shafts
    blit(c, layer((k) => {
      k.globalCompositeOperation = 'screen';
      for (const b of BEAMS2) lightShaft(k, b[0], b[2], b[3], b[5], b[1], b[4], '#f0ffcc', 0.16);
    }), { blur: 6 });
    c.fillStyle = lin(c, 0, 210, 0, HZ + 8, [[0, rgba(P.mist, 0)], [1, rgba(P.mist, 0.5)]]); c.fillRect(0, 210, W, HZ - 202);
    glow(c, 430, 262, 170, '#f4ffe0', 0.26);


    // ---- ground
    const top = [];
    for (let x = -10; x <= W + 10; x += 10) top.push([x, HZ + 2 * Math.sin(x / 37) + 1.5 * Math.sin(x / 11)]);
    fillBelow(c, top, lin(c, 0, HZ - 4, 0, H, [[0, '#8cc690'], [0.14, P.g0], [0.55, P.g1], [1, P.g2]]));

    softPatches(c, R, 70, HZ + 6, H, ['#9ad884', '#3f8444', '#72b866', '#2f6a3a'], 0.12, 0.24, 7);

    // ---- mid-ground landmarks
    mossBridge(c, R, P);
    springPool(c, R);
    healerPod(c, R);
    // left colossal trunk
    const tR = (y) => 56 + 6 * Math.sin(y / 37) + 96 * Math.pow(sstep(170, 340, y), 2);
    const trunkPath = () => { c.beginPath(); c.moveTo(-40, 20); for (let y = 20; y <= 344; y += 6) c.lineTo(tR(y), y); c.lineTo(-40, 344); c.closePath(); };
    trunkPath(); c.fillStyle = lin(c, -40, 0, 150, 0, [[0, '#1a1712'], [0.5, P.barkD], [0.8, P.bark], [1, P.barkL]]); c.fill();
    c.save(); trunkPath(); c.clip();
    for (let i = 0; i < 18; i++) {
      const k = R.range(0, 1);
      c.strokeStyle = rgba(i % 3 ? '#12100c' : '#6a5a44', R.range(0.3, 0.6)); c.lineWidth = R.range(1, 3.5);
      c.beginPath(); for (let y = 20; y <= 344; y += 8) { const x = lerp(-40, tR(y), k) + Math.sin(y / 30 + i) * 2; y === 20 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
    }
    c.strokeStyle = rgba('#d8f0b0', 0.5); c.lineWidth = 3; c.beginPath(); for (let y = 20; y <= 320; y += 6) { const x = tR(y) - 2; y === 20 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
    for (let y = 30; y < 330; y += 7) { c.fillStyle = R.pick(['#4f8f42', '#6fae52', '#3a7038']); ell(c, tR(y) - R.range(2, 10), y, R.range(3, 8), R.range(4, 9)); c.fill(); }
    c.restore();
    for (const [by, w] of [[150, 30], [184, 24], [214, 34]]) bracket(c, tR(by) + w * 0.32, by, w, 8, '#e0a656', '#ffe4a8');
    for (let i = 0; i < 4; i++) {
      const sy = R.range(300, 330), len = R.range(60, 120);
      const pts = cpts([tR(sy) - 30, sy], [tR(sy) + 10, sy + 6], [tR(sy) + len * 0.6, sy + 14 + R.range(0, 10)], [tR(sy) + len, sy + R.range(18, 30)], 14);
      tube(c, pts, R.range(14, 22), 2, P.bark);
      c.strokeStyle = rgba('#a8d070', 0.6); c.lineWidth = 2; strokePts(c, pts.slice(0, 10).map((p) => [p[0], p[1] - 5])); c.stroke();
    }
    // right trunk, behind the violet mushroom
    c.fillStyle = lin(c, 910, 0, 990, 0, [[0, mix(P.barkL, P.mist, 0.25)], [0.15, P.bark], [1, '#1a1712']]);
    c.beginPath(); c.moveTo(918, 20); c.quadraticCurveTo(912, 200, 900, 318); c.lineTo(980, 318); c.lineTo(980, 20); c.closePath(); c.fill();
    for (let y = 40; y < 300; y += 9) { c.fillStyle = R.pick(['#4f8f42', '#3a7038']); ell(c, 918 - y * 0.05 + R.range(0, 6), y, R.range(2, 5), R.range(4, 8)); c.fill(); }

    // ---- the glowcap grove (focal)
    glow(c, 770, 190, 230, '#8ff6e2', 0.22, 'screen');
    const capC = shroom(c, R, SHC2.x, SHC2.y, SHC2, P.capC, P.stem);
    const capA = shroom(c, R, HERO2.x, HERO2.y, HERO2, P.capA, P.stem);
    heroDetails(c, R, capA);
    const capB = shroom(c, R, SHB2.x, SHB2.y, SHB2, P.capB, P.stem);
    THREADS2 = { a: shroomThreads(c, R, capA, HERO2.cw, 10), b: shroomThreads(c, R, capB, SHB2.cw, 5), caps: [capA, capB, capC] };
    for (const cp of THREADS2.caps) glow(c, cp.cx, cp.cy + cp.ry, 90, '#8ff6e2', 0.28, 'screen');
    const smallCaps = [P.capA, P.capC, P.capB];
    for (const [mx, my, s] of [[700, 310, 1], [716, 314, 0.7], [800, 310, 0.9], [818, 314, 0.6], [604, 312, 0.7], [860, 306, 0.7], [158, 312, 0.8], [176, 318, 0.6]]) {
      shroom(c, R, mx, my, { sh: 16 * s, sw: 4.5 * s, cw: 20 * s, ch: 9 * s, lean: R.range(-2, 2), spots: 3, flare: 2 * s }, R.pick(smallCaps), P.stem);
    }

    // ---- ground detail
    const trail = softPath(c, R, [[14, 456, 34], [160, 470, 38], [300, 462, 40], [460, 444, 40], [620, 448, 40], [780, 458, 40], [946, 452, 34]], P.trail, { n: 1700, cols: ['#a8946a', '#5e5038', '#c09a5a', '#7a8a4a'], worn: '#5e5038', alpha: 0.85 });
    const onTrail = (x, y) => Math.abs(y - yAt(trail, x)) < 22;
    for (let i = 0; i < 1100; i++) {
      const y = lerp(HZ + 6, H + 6, Math.pow(R(), 0.8)), x = R.range(-10, W + 10);
      if (onTrail(x, y)) continue;
      const inWalk = x > 40 && x < 920 && y > 330 && y < 566;
      const s = 0.45 + ((y - HZ) / (H - HZ)) * 1.5, r = R.range(4, 11) * s;
      c.globalAlpha = inWalk ? 0.3 : 0.75;
      c.fillStyle = '#2f6a38'; ell(c, x, y + r * 0.12, r, r * 0.42); c.fill();
      c.fillStyle = '#5aa24e'; ell(c, x - r * 0.1, y - r * 0.06, r * 0.84, r * 0.34); c.fill();
      c.fillStyle = '#9ad06a'; ell(c, x - r * 0.25, y - r * 0.16, r * 0.42, r * 0.16); c.fill();
    }
    c.globalAlpha = 1;
    pathEdges(c, R, trail, ['#3f8444', '#5aa24e', '#2f6a38'], 1, 3);
    for (let i = 0; i < 160; i++) {
      const p = R.pick(trail), x = p[0] + R.range(-p[2] * 0.45, p[2] * 0.45), y = p[1] + R.range(-p[2] * 0.4, p[2] * 0.4);
      c.fillStyle = rgba(R.pick(['#c8803a', '#e0a048', '#9a6a34', '#b8c060']), R.range(0.5, 0.85));
      leaflet(c, x, y, R.range(3, 6), R.range(0, TAU), R.range(1.2, 2));
    }
    for (const [sx, sy] of [[258, 466], [344, 458], [560, 446], [700, 452]]) flagstone(c, R, sx, sy, R.range(11, 15), R.range(4, 5.5), '#6f7466', '#a8ae98', '#5f9a4c');
    // dappled light on the moss under the shafts
    for (const b of BEAMS2) for (let i = 0; i < 5; i++) {
      const k = R.range(0.5, 1), x = lerp(b[0], b[3], k) + R.range(-b[5] * 0.4, b[5] * 0.4), y = lerp(b[1], b[4], k);
      if (y < HZ + 10) continue;
      softEll(c, x, y, R.range(16, 40) * k, R.range(4, 9) * k, '#f0ffc0', 0.16, 'screen');
    }
    // ferns and clover near the edges and the horizon
    for (let i = 0; i < 26; i++) {
      const x = R() < 0.5 ? R.range(-10, 140) : R.range(820, 970), y = R.range(320, 600);
      frond(c, x, y, R.range(26, 46) * (0.6 + (y - 300) / 400), -Math.PI / 2 + R.range(-1, 1), R.range(-0.4, 0.4), R.pick(['#2f6a38', '#3f8444', '#4f9a4c']), { cols: ['#2f6a38', '#4f9a4c'] });
    }
    for (let i = 0; i < 70; i++) {
      const x = R.range(30, W - 30), y = R.range(334, 560);
      if (onTrail(x, y)) continue;
      const k = R();
      if (k < 0.45) { c.fillStyle = rgba('#7fc26a', 0.55); for (let j = 0; j < 3; j++) { const a = (j / 3) * TAU + 0.3; ell(c, x + Math.cos(a) * 2.4, y + Math.sin(a) * 1.4, 2.2, 1.4); c.fill(); } }
      else if (k < 0.7) blossom(c, x, y, 2.2, R.pick(['#ffffff', '#c8f0ff', '#fff2a8']), '#ffe27a', 5, R.range(0, 1));
      else if (k < 0.85) { c.fillStyle = 'rgba(160,250,232,0.85)'; ell(c, x, y - 2, 2.2, 1.4); c.fill(); c.fillStyle = 'rgba(240,230,200,0.8)'; c.fillRect(x - 0.5, y - 2, 1, 2.5); }
      else tuft(c, R, x, y, 0.9, ['#3f8444', '#5aa24e'], 3);
    }
    for (let i = 0; i < 80; i++) tuft(c, R, R.range(0, W), R.range(HZ + 2, HZ + 24), 0.75, ['#3f8444', '#5aa24e', '#7fc26a'], 3);

    // ---- canopy along the top + hanging vines and beard moss
    blit(c, layer((k) => {
      for (let i = 0; i < 26; i++) {
        const x = (i / 26) * (W + 80) - 40 + R.range(-10, 10);
        const nearGap = Math.exp(-(((x - 310) / 120) ** 2));
        const y = 20 + R.range(0, 30) - nearGap * 24 + (x > 600 ? 10 : 0);
        foliage(k, R, x, y, R.range(40, 70) * (1 - nearGap * 0.5), R.range(26, 40) * (1 - nearGap * 0.5), { d: P.leaf.d, m: P.leaf.m, l: mix(P.leaf.l, P.gap, nearGap * 0.4) }, { n: 9, lx: x < 310 ? 0.5 : -0.5, ly: 0.8, dabs: 50 });
      }
      for (const [vx, vlen] of [[120, 120], [168, 70], [212, 150], [258, 90], [398, 130], [452, 84], [520, 150], [574, 96], [936, 160], [610, 60]]) {
        vine(k, R, vx + R.range(-6, 6), 40, vlen, '#24502e', ['#3f8444', '#5aa24e', '#2f6a38']);
      }
      for (let i = 0; i < 26; i++) { const x = R.range(80, 620); strand(k, R, x, R.range(40, 70), R.range(18, 60), rgba('#b8d8a4', 0.55), R.range(1, 2.2)); }
    }));
    // ---- foreground (out of focus)
    blit(c, layer((k) => {
      for (const [mx, my, s, col] of [[34, 606, 1.25, '#7ff0e0'], [78, 600, 0.9, '#9ff7c8'], [10, 580, 0.8, '#7ff0e0']]) {
        shroom(k, R, mx, my, { sh: 46 * s, sw: 9 * s, cw: 48 * s, ch: 22 * s, lean: R.range(-6, 6), spots: 4, lx: 0.5 }, { cap: '#3fb8a8', capL: '#a8fff0', capD: '#1f6a68', spot: '#e8fffa' }, P.stem);
        glow(k, mx, my - 46 * s, 46 * s, col, 0.35, 'screen');
      }
      for (let i = 0; i < 5; i++) frond(k, R.range(-30, 40), 615, R.range(110, 160), R.range(-1.4, -0.6), R.range(0.5, 0.9), i % 2 ? P.fgM : P.fgD, { cols: [P.fgD, P.fgM] });
      // research stump with specimen jars (苏桐's)
      k.fillStyle = '#3a2e22'; k.beginPath(); k.moveTo(868, 604); k.quadraticCurveTo(872, 572, 878, 566); k.lineTo(958, 566); k.quadraticCurveTo(964, 580, 970, 604); k.closePath(); k.fill();
      k.fillStyle = '#c8a878'; ell(k, 918, 566, 41, 9); k.fill();
      k.strokeStyle = 'rgba(120,84,50,0.6)'; k.lineWidth = 1; for (let i = 1; i < 4; i++) { ell(k, 918, 566, 41 - i * 9, 9 - i * 2); k.stroke(); }
      for (let i = 0; i < 12; i++) { k.fillStyle = R.pick(['#4f8f42', '#6fae52']); ell(k, 874 + R.range(0, 92), 570 + R.range(0, 30), R.range(3, 7), R.range(2, 5)); k.fill(); }
      for (const [jx, jy] of JARS2) {
        k.fillStyle = 'rgba(200,250,240,0.35)'; k.fillRect(jx - 5, jy - 14, 10, 14);
        k.fillStyle = 'rgba(140,250,220,0.75)'; k.fillRect(jx - 4, jy - 8, 8, 7);
        k.fillStyle = '#8a6a44'; k.fillRect(jx - 5.5, jy - 17, 11, 3.5);
        k.strokeStyle = 'rgba(255,255,255,0.6)'; k.lineWidth = 1; k.strokeRect(jx - 5, jy - 14, 10, 14);
      }
      for (let i = 0; i < 4; i++) frond(k, R.range(950, 990), 615, R.range(100, 140), -Math.PI + R.range(0.7, 1.3), -R.range(0.5, 0.8), i % 2 ? P.fgM : P.fgD, { cols: [P.fgD, P.fgM] });
      for (let i = 0; i < 9; i++) bigLeaf(k, R.range(-10, 60), R.range(36, 60), R.range(50, 80), R.range(0.3, 1.2), R.range(12, 18), P.fgD, '#081a14', null);
      for (let i = 0; i < 7; i++) bigLeaf(k, R.range(910, 975), R.range(36, 56), R.range(50, 76), Math.PI - R.range(0.3, 1.1), R.range(12, 18), P.fgD, '#081a14', null);
    }), { blur: 1.4 });
    // ---- atmosphere
    glow(c, 300, 60, 260, '#f6ffd8', 0.25, 'screen');
    c.save(); c.globalCompositeOperation = 'screen';
    c.fillStyle = lin(c, 0, HZ - 50, 0, HZ + 40, [[0, rgba(P.mist, 0)], [0.6, rgba(P.mist, 0.12)], [1, rgba(P.mist, 0)]]); c.fillRect(0, HZ - 50, W, 90);
    c.restore();
    vignette(c, '#0d2a22', 0.5, 0.45);
  }

  let L2 = null;
  function liveWood(ctx, t, rnd) {
    if (!L2) {
      const R = kit(rnd, 2277);
      L2 = { dust: [], spores: [], flies: [] };
      for (let i = 0; i < 20; i++) L2.dust.push({ b: i % BEAMS2.length, k: R(), off: R.range(-0.4, 0.4), sp: R.range(0.006, 0.02), ph: R.range(0, TAU), r: R.range(0.7, 1.6) });
      for (let i = 0; i < 18; i++) L2.spores.push(
{ x: R.range(560, 940), y0: R.range(150, 330), span: R.range(90, 220), sp: R.range(5, 12), ph: R.range(0, TAU), r: R.range(1, 2.2) });
      for (let i = 0; i < 10; i++) L2.flies.push({ x: R() < 0.5 ? R.range(20, 170) : R.range(800, 940), y: R.range(330, 560), ph: R.range(0, TAU), f: R.range(0.3, 0.7) });
    }
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < BEAMS2.length; i++) {
      const b = BEAMS2[i], a = 0.05 + 0.04 * Math.sin(t * 0.45 + i * 1.7);
      lightShaft(ctx, b[0], b[2], b[3], b[5], b[1], b[4], '#f0ffcc', a);
    }
    ctx.restore();
    for (const d of L2.dust) {
      const b = BEAMS2[d.b], k = (d.k + t * d.sp) % 1, w = lerp(b[2], b[5], k);
      const x = lerp(b[0], b[3], k) + d.off * w + Math.sin(t * 0.7 + d.ph) * 4, y = lerp(b[1], b[4], k);
      mote(ctx, x, y, d.r, '#fbffe0', 0.35 + 0.35 * Math.sin(t * 1.5 + d.ph));
    }
    if (THREADS2) {
      for (let i = 0; i < THREADS2.caps.length; i++) {
        const cp = THREADS2.caps[i], a = 0.1 + 0.08 * Math.sin(t * 1.3 + i * 2);
        glow(ctx, cp.cx, cp.cy + cp.ry, 70 - i * 12, '#8ff6e2', a, 'screen');
      }
      const drops = THREADS2.a.concat(THREADS2.b);
      for (let i = 0; i < drops.length; i++) mote(ctx, drops[i][0], drops[i][1] + Math.sin(t * 1.6 + i) * 1.2, 1.3, '#d8fff6', 0.5 + 0.5 * Math.sin(t * 2.3 + i * 1.3));
    }
    for (const s of L2.spores) {
      const k = ((t * s.sp + s.ph * 40) % s.span) / s.span, y = s.y0 - k * s.span, x = s.x + Math.sin(t * 0.8 + s.ph) * 10;
      mote(ctx, x, y, s.r, '#b8fff0', Math.sin(k * Math.PI) * 0.8);
    }
    // spring: falling glints, pool ripples, shimmer
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 9; i++) { const k = (t * 1.1 + i / 9) % 1; ctx.fillRect(FALLS2.x - 3 + Math.sin(i * 1.7) * 2, FALLS2.top + 18 + k * (FALLS2.bot - FALLS2.top - 22), 1.4, 7); }
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.35 + i / 3) % 1;
      ctx.strokeStyle = rgba('#ffffff', 0.4 * (1 - k)); ctx.lineWidth = 1;
      ell(ctx, FALLS2.x - 8 - i * 30, POND2.y - 2 + i * 2, 6 + k * 22, 1.5 + k * 4); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 6; i++) { const x = POND2.x - 90 + ((t * 8 + i * 37) % 180), y = POND2.y - 8 + i * 3; ctx.fillRect(x, y, 10 + (i % 3) * 4, 1); }
    for (let i = 0; i < JARS2.length; i++) { const j = JARS2[i]; mote(ctx, j[0], j[1] - 5, 2.4, '#9ff7e0', 0.45 + 0.35 * Math.sin(t * 2 + i * 2.1)); }
    for (const f of L2.flies) {
      const x = f.x + Math.sin(t * f.f + f.ph) * 22, y = f.y + Math.sin(t * f.f * 1.4 + f.ph * 2) * 12, a = Math.max(0, Math.sin(t * 1.8 + f.ph));
      mote(ctx, x, y, 1.6, '#fff2a0', a);
    }
  }

  // =================================================================== AREA 3 · 古树深处
  const P3 = {
    sky0: '#121436', sky1: '#33296a', sky2: '#7c4f8e', dusk: '#e99a7c', moon: '#fff0dc',
    far1: '#5f5490', far2: '#3f3668', mist: '#8f7fb8',
    bark: '#3b2f42', barkD: '#1a1520', barkL: '#6c5768', rim: '#d6a6c0',
    heart: '#ffd27a', core: '#fff6dc', rune: '#8ff7e8', gold: '#ffcf6a',
    g0: '#4f8a6a', g1: '#356a50', g2: '#1d4434',
    leaf: { d: '#120e1f', m: '#221a36', l: '#3e3462', h: '#8a7ac0' },
    fgD: '#0c0a16', fgM: '#1c1830',
  };
  const HOLLOW3 = { x: 725, apex: 140, base: 330, hw: 82 };
  const SEED3 = [725, 196];
  const MOON3 = [318, 132, 40];
  const RING3 = { x: 720, y: 444, rx: 176, ry: 46 };
  const u3 = (y) => clamp((y - 40) / 290, 0, 1);
  const trunkL3 = (y) => { const u = u3(y); return 642 - 34 * u - 86 * Math.pow(u, 6) + 5 * Math.sin(y / 23); };
  const trunkR3 = (y) => { const u = u3(y); return 808 + 40 * u + 112 * Math.pow(u, 6) + 5 * Math.sin(y / 19 + 1); };
  const LIMB3 = cpts([700, 110], [560, 40], [380, 50], [60, 26], 40);
  const limbY3 = (x) => yAt(LIMB3.slice().reverse(), x);

  let GEO3 = null;
  function geo3(R) {
    if (GEO3) return GEO3;
    const veins = [], cx = HOLLOW3.x, cy = 236;
    const starts = [[648, 306], [642, 252], [652, 200], [676, 156], [725, 132], [774, 156], [798, 200], [808, 252], [802, 306]];
    for (const s of starts) {
      let x = s[0], y = s[1], a = Math.atan2(y - cy, x - cx);
      const pts = [[x, y]];
      for (let i = 0; i < 10; i++) {
        a += R.range(-0.35, 0.35); x += Math.cos(a) * 13; y += Math.sin(a) * 13;
        x = clamp(x, trunkL3(y) + 10, trunkR3(y) - 10);
        pts.push([x, y]);
        if (y < 20 || y > 334) break;
      }
      veins.push(pts);
    }
    const lanterns = [140, 196, 250, 396, 452, 510, 566].map((x, i) => { const ly = limbY3(x); return [x, ly + 8, ly + 34 + ((i * 37) % 30)]; });
    const stars = [];
    for (let i = 0; i < 170; i++) {
      const x = R.range(0, 640), y = R.range(36, 250);
      if (Math.hypot(x - MOON3[0], y - MOON3[1]) < MOON3[2] * 1.9) continue;
      stars.push([x, y, R() < 0.1 ? R.range(1.3, 2) : R.range(0.4, 1.1), R.range(0.3, 0.95)]);
    }
    const bells = qpts([600, 122], [520, 176], [430, 150], 9).slice(1);
    GEO3 = { veins, lanterns, stars, bells };
    return GEO3;
  }

  function hollowPath(c, d) {
    const { x, apex, base, hw } = HOLLOW3, w = hw - d, a = apex + d * 1.3;
    c.beginPath();
    c.moveTo(x - w, base);
    c.bezierCurveTo(x - w * 1.05, base - (base - a) * 0.55, x - w * 0.46, a + 24, x, a);
    c.bezierCurveTo(x + w * 0.46, a + 24, x + w * 1.05, base - (base - a) * 0.55, x + w, base);
    c.quadraticCurveTo(x, base + 12, x - w, base);
    c.closePath();
  }

  function farTreeSil(c, R, x, base, h, w, col) {
    c.fillStyle = col;
    c.beginPath(); c.moveTo(x - w * 1.2, base); c.quadraticCurveTo(x - w * 0.4, base - h * 0.1, x - w * 0.3, base - h * 0.64);
    c.lineTo(x + w * 0.3, base - h * 0.64); c.quadraticCurveTo(x + w * 0.4, base - h * 0.1, x + w * 1.2, base); c.closePath(); c.fill();
    const cy = base - h * 0.66, cw = w * R.range(5, 6.5);
    c.lineWidth = w * 0.3; c.strokeStyle = col;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, cy + h * 0.06); c.quadraticCurveTo(x + s * cw * 0.15, cy, x + s * cw * 0.32, cy - h * 0.05); c.stroke(); }
    for (let i = 0; i < 11; i++) { const t = i / 10; ell(c, x - cw / 2 + cw * t + R.range(-5, 5), cy - h * 0.04 - Math.sin(t * Math.PI) * h * 0.14 + R.range(-3, 3), R.range(0.13, 0.2) * cw, R.range(0.05, 0.09) * h); c.fill(); }
    for (let i = 0; i < 6; i++) { const sx = x + R.range(-cw * 0.42, cw * 0.42); c.fillRect(sx, cy, 1.2, R.range(8, 24)); }
  }

  // moonstone post: carved pillar holding a floating light in a stone ring
  function stoneLantern(c, x, y, s) {
    const st = '#6e6878', stL = '#b0a8c0', stD = '#36303f';
    shadowEll(c, x, y + 1, 18 * s, 4 * s, 0.45);
    c.fillStyle = stD; c.fillRect(x - 12 * s, y - 6 * s, 24 * s, 6 * s);
    c.fillStyle = st; c.fillRect(x - 10 * s, y - 9 * s, 20 * s, 3.5 * s);
    c.fillStyle = lin(c, x - 5 * s, 0, x + 5 * s, 0, [[0, stL], [0.45, st], [1, stD]]);
    c.beginPath(); c.moveTo(x - 5 * s, y - 9 * s); c.lineTo(x - 3.6 * s, y - 30 * s); c.lineTo(x + 3.6 * s, y - 30 * s); c.lineTo(x + 5 * s, y - 9 * s); c.closePath(); c.fill();
    c.strokeStyle = rgba(P3.rune, 0.75); c.lineWidth = 1 * s;
    c.beginPath(); c.moveTo(x, y - 12 * s); c.lineTo(x, y - 24 * s); c.moveTo(x - 2.4 * s, y - 20 * s); c.lineTo(x, y - 24 * s); c.lineTo(x + 2.4 * s, y - 20 * s); c.stroke();
    c.strokeStyle = stD; c.lineWidth = 4.2 * s; circ(c, x, y - 42 * s, 11 * s); c.stroke();
    c.strokeStyle = stL; c.lineWidth = 1.6 * s; c.beginPath(); c.arc(x, y - 42 * s, 11.6 * s, Math.PI * 1.05, Math.PI * 1.7); c.stroke();
    c.fillStyle = st; c.fillRect(x - 3 * s, y - 32 * s, 6 * s, 3 * s);
    glow(c, x, y - 42 * s, 34 * s, P3.gold, 0.55, 'screen');
    c.fillStyle = rad(c, x, y - 42 * s, 6 * s, [[0, '#fffbe8'], [0.6, '#ffe08a'], [1, '#ffb050']]); circ(c, x, y - 42 * s, 5.4 * s); c.fill();
    c.fillStyle = rgba('#6fa860', 0.85); ell(c, x - 7 * s, y - 52 * s, 5 * s, 1.8 * s); c.fill(); ell(c, x + 6 * s, y - 8 * s, 7 * s, 1.8 * s); c.fill();
  }

  function shrineStele(c, R, x, y) {
    shadowEll(c, x + 6, y + 2, 40, 7, 0.45);
    c.fillStyle = '#4a4456'; c.fillRect(x - 30, y - 8, 60, 9);
    c.fillStyle = '#6a6478'; c.fillRect(x - 27, y - 11, 54, 4);
    const body = () => { c.beginPath(); c.moveTo(x - 18, y - 10); c.lineTo(x - 18, y - 58); c.quadraticCurveTo(x - 18, y - 76, x, y - 78); c.quadraticCurveTo(x + 18, y - 76, x + 18, y - 58); c.lineTo(x + 18, y - 10); c.closePath(); };
    body(); c.fillStyle = lin(c, x - 18, 0, x + 18, 0, [[0, '#a69ab8'], [0.4, '#77708a'], [1, '#3e384a']]); c.fill();
    c.save(); body(); c.clip();
    c.fillStyle = rgba('#5f9a5a', 0.85); for (let i = 0; i < 9; i++) { ell(c, x + R.range(-18, 18), y - 76 + R.range(0, 10), R.range(4, 8), R.range(2, 4)); c.fill(); }
    c.fillStyle = rgba('#5f9a5a', 0.6); for (let i = 0; i < 6; i++) { ell(c, x + R.range(-18, 18), y - R.range(10, 22), R.range(3, 7), R.range(2, 3)); c.fill(); }
    c.restore();
    // carved leaf glyph, glowing
    glow(c, x, y - 44, 30, P3.rune, 0.5, 'screen');
    c.strokeStyle = '#e8fffa'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(x, y - 26); c.quadraticCurveTo(x - 11, y - 42, x, y - 62); c.quadraticCurveTo(x + 11, y - 42, x, y - 26); c.stroke();
    c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - 28); c.lineTo(x, y - 58); for (let i = 0; i < 3; i++) { const yy = y - 34 - i * 8; c.moveTo(x, yy); c.lineTo(x - 5, yy - 5); c.moveTo(x, yy); c.lineTo(x + 5, yy - 5); } c.stroke();
    // ribbon and offerings
    c.strokeStyle = '#f4e8d8'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x - 18, y - 64); c.quadraticCurveTo(x, y - 60, x + 18, y - 64); c.stroke();
    c.fillStyle = '#f4e8d8'; c.beginPath(); c.moveTo(x + 10, y - 62); c.lineTo(x + 14, y - 44); c.lineTo(x + 8, y - 46); c.closePath(); c.fill();
    for (const [bx, col] of [[x - 14, '#ffcf6a'], [x + 14, '#ff9ab0']]) { c.fillStyle = '#8a7a6a'; ell(c, bx, y - 12, 6, 2.4); c.fill(); c.fillStyle = col; circ(c, bx - 1.5, y - 14, 1.8); c.fill(); circ(c, bx + 1.6, y - 14.4, 1.6); c.fill(); }
    stoneLantern(c, x - 44, y + 4, 0.62);
    stoneLantern(c, x + 44, y + 4, 0.62);
  }

  function paintSanctum(c, rnd) {
    const R = kit(rnd, 3303), P = P3, HZ = 318, G3 = geo3(kit(rnd, 3399));
    // ---- twilight sky
    c.fillStyle = lin(c, 0, 0, 0, HZ + 6, [[0, P.sky0], [0.4, P.sky1], [0.76, P.sky2], [1, P.dusk]]);
    c.fillRect(0, 0, W, HZ + 6);
    glow(c, 250, HZ - 6, 380, '#ffb48a', 0.5);
    blit(c, layer((k) => {
      k.globalCompositeOperation = 'screen';
      for (const [x, y, rx, ry, col, a] of [[170, 96, 230, 36, '#b06ad0', 0.4], [430, 66, 210, 26, '#5fd0e0', 0.24], [300, 196, 270, 30, '#ff9ac0', 0.28], [80, 214, 170, 24, '#8a7ae0', 0.32], [520, 160, 170, 22, '#c08ae0', 0.28]]) softEll(k, x, y, rx, ry, col, a);
    }), { blur: 14 });
    for (const s of G3.stars) {
      c.fillStyle = rgba('#fff8ec', s[3]); circ(c, s[0], s[1], s[2]); c.fill();
      if (s[2] > 1.25) { c.strokeStyle = rgba('#fff8ec', s[3] * 0.5); c.lineWidth = 0.6; c.beginPath(); c.moveTo(s[0] - s[2] * 4, s[1]); c.lineTo(s[0] + s[2] * 4, s[1]); c.moveTo(s[0], s[1] - s[2] * 4); c.lineTo(s[0], s[1] + s[2] * 4); c.stroke(); }
    }
    // the moon and its small companion
    const [mx, my, mr] = MOON3;
    glow(c, mx, my, mr * 5.5, '#ffd8c8', 0.3, 'screen');
    glow(c, mx, my, mr * 2, '#fff0dc', 0.45, 'screen');
    c.fillStyle = rad(c, mx, my, mr, [[0, '#fffdf6'], [0.7, P.moon], [1, '#f2d2c4']], mx - mr * 0.35, my - mr * 0.35); circ(c, mx, my, mr); c.fill();
    c.save(); circ(c, mx, my, mr); c.clip();
    for (const [dx, dy, r] of [[-12, -8, 9], [10, 12, 6], [16, -16, 4], [-18, 16, 5], [2, -22, 3.4], [22, 4, 3]]) {
      c.fillStyle = rgba('#d8b4b0', 0.42); circ(c, mx + dx, my + dy, r); c.fill();
      c.fillStyle = rgba('#fffaf0', 0.5); circ(c, mx + dx - r * 0.25, my + dy - r * 0.25, r * 0.6); c.fill();
    }
    c.fillStyle = rad(c, mx + mr * 0.9, my + mr * 0.7, mr * 1.5, [[0, 'rgba(110,70,140,0.5)'], [1, 'rgba(110,70,140,0)']]); c.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    c.restore();
    blit(c, layer((k) => {
      k.fillStyle = '#fff2e2'; circ(k, 436, 80, 9); k.fill();
      k.globalCompositeOperation = 'destination-out'; circ(k, 440, 77, 8); k.fill();
    }));
    glow(c, 434, 82, 24, '#fff0dc', 0.25, 'screen');

    // ---- far giant trees on the horizon
    blit(c, layer((k) => {
      const ridge = ridgeLine(R, HZ - 6, 22, { levels: 6, rough: 0.55 });
      for (const [x, h, w] of [[30, 190, 11], [148, 128, 8], [236, 92, 6], [392, 200, 13], [520, 140, 9], [600, 100, 7], [912, 170, 10]]) farTreeSil(k, R, x, HZ - 4, h, w, mix(P.far1, P.mist, 0.22));
      fillBelow(k, ridge, mix(P.far2, P.mist, 0.3));
      tint(k, mix(P.mist, P.dusk, 0.3), 0.3);
    }), { blur: 1.2 });
    c.fillStyle = lin(c, 0, 200, 0, HZ + 6, [[0, rgba(P.mist, 0)], [1, rgba(mix(P.mist, P.dusk, 0.4), 0.6)]]); c.fillRect(0, 200, W, HZ - 194);

    // ---- background trunks (moon-rimmed)
    blit(c, layer((k) => {
      for (const [x, w] of [[44, 26], [182, 20], [470, 22], [566, 30], [930, 30]]) {

        bgTrunk(k, x, 30, HZ + 6, w, mix(P.bark, P.mist, 0.28), mix(P.rim, '#ffffff', 0.2), x < mx ? 1 : -1);
        for (let m = 0; m < 5; m++) strand(k, R, x + R.range(-w, w), R.range(50, 160), R.range(18, 54), rgba(mix('#9a9ac0', P.mist, 0.3), 0.7), R.range(1, 2));
      }
    }), { blur: 0.6 });

    // ---- ground
    const top = [];
    for (let x = -10; x <= W + 10; x += 10) top.push([x, HZ + 2 * Math.sin(x / 41) + 1.5 * Math.sin(x / 13)]);
    fillBelow(c, top, lin(c, 0, HZ - 4, 0, H, [[0, mix(P.g0, P.mist, 0.45)], [0.18, P.g0], [0.6, P.g1], [1, P.g2]]));
    softPatches(c, R, 60, HZ + 6, H, ['#5f9a7a', '#24503c', '#6a7aa0', '#1a3a2c'], 0.12, 0.26, 7);
    c.save(); c.globalCompositeOperation = 'screen';
    c.fillStyle = lin(c, 0, HZ - 20, 0, HZ + 50, [[0, rgba(P.mist, 0)], [0.5, rgba(P.mist, 0.3)], [1, rgba(P.mist, 0)]]); c.fillRect(0, HZ - 20, W, 70);
    c.restore();

    // ---- crown limb reaching across the sky
    const limbR = cpts([760, 100], [840, 40], [900, 30], [990, 10], 16);
    tube(c, limbR, 54, 30, P.barkD);
    const limb = tube(c, LIMB3, 58, 12, lin(c, 0, 0, 0, 120, [[0, P.barkD], [1, P.bark]]));
    c.strokeStyle = rgba(P.rim, 0.55); c.lineWidth = 2.4; strokePts(c, limb.R.slice(6)); c.stroke();
    c.strokeStyle = rgba('#000000', 0.25); c.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) { const off = R.range(-14, 10); strokePts(c, LIMB3.slice(0, 30).map((p, j) => [p[0], p[1] + off * (1 - j / 40)])); c.stroke(); }
    for (let i = 4; i < LIMB3.length - 2; i += 2) { const p = LIMB3[i]; c.fillStyle = R.pick(['#3f7a52', '#5a9a62', '#2e5e44']); ell(c, p[0] + R.range(-4, 4), p[1] - lerp(24, 6, i / 40), R.range(5, 10), R.range(2, 4)); c.fill(); }

    // ---- the colossal tree
    const trunk = () => { c.beginPath(); c.moveTo(trunkL3(-10), -10); for (let y = -10; y <= 340; y += 5) c.lineTo(trunkL3(y), y); for (let y = 340; y >= -10; y -= 5) c.lineTo(trunkR3(y), y); c.closePath(); };
    trunk(); c.fillStyle = lin(c, 520, 0, 960, 0, [[0, P.barkL], [0.12, P.bark], [0.5, '#2c2234'], [0.85, P.barkD], [1, '#0e0a12']]); c.fill();
    c.save(); trunk(); c.clip();
    for (let i = 0; i < 30; i++) {
      const k = R.range(0.02, 0.98);
      c.strokeStyle = rgba(i % 4 ? '#0e0a12' : '#8a7088', R.range(0.25, 0.55)); c.lineWidth = R.range(1.2, 4);
      c.beginPath(); for (let y = -10; y <= 340; y += 8) { const x = lerp(trunkL3(y), trunkR3(y), k) + Math.sin(y / 26 + i * 1.3) * 3; y === -10 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
    }
    for (const [kx, ky, kr] of [[0.18, 70, 12], [0.82, 120, 16], [0.12, 230, 10], [0.9, 260, 14]]) {
      const x = lerp(trunkL3(ky), trunkR3(ky), kx);
      c.fillStyle = '#120e16'; ell(c, x, ky, kr * 0.7, kr); c.fill();
      c.strokeStyle = rgba('#8a7088', 0.6); c.lineWidth = 2; ell(c, x, ky, kr * 0.9, kr * 1.25); c.stroke();
    }
    c.fillStyle = lin(c, 0, 250, 0, 340, [[0, 'rgba(60,110,80,0)'], [1, 'rgba(60,110,80,0.55)']]); c.fillRect(500, 250, 470, 90);
    c.restore();
    c.strokeStyle = rgba(P.rim, 0.75); c.lineWidth = 3; c.beginPath(); for (let y = 0; y <= 320; y += 5) { const x = trunkL3(y) + 2; y ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    c.strokeStyle = rgba('#fff0f4', 0.5); c.lineWidth = 1; c.beginPath(); for (let y = 0; y <= 300; y += 5) { const x = trunkL3(y) + 1; y ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    for (let y = 20; y < 330; y += 6) { if (R() < 0.4) continue; c.fillStyle = R.pick(['#3f7a52', '#5a9a62', '#2e5e44']); ell(c, trunkL3(y) + R.range(4, 16), y, R.range(3, 7), R.range(4, 9)); c.fill(); }
    glow(c, HOLLOW3.x, 250, 200, P.heart, 0.35, 'screen');
    // rune veins
    for (const v of G3.veins) {
      c.strokeStyle = rgba(P.rune, 0.18); c.lineWidth = 6; strokePts(c, v); c.stroke();
      c.strokeStyle = rgba(P.rune, 0.85); c.lineWidth = 1.4; strokePts(c, v); c.stroke();
      const e = v[v.length - 1]; c.fillStyle = '#e8fffa'; circ(c, e[0], e[1], 1.8); c.fill();
    }
    for (const [bx, by, w] of [[642, 214, 26], [636, 248, 20], [818, 190, 24], [826, 222, 18]]) bracket(c, bx, by, w, 7, '#c89a6a', '#ffe0b0');
    for (let i = 0; i < 16; i++) { const x = R.range(560, 900), y = limbY3(Math.min(x, 700)) + R.range(10, 30); strand(c, R, x, y, R.range(16, 50), rgba('#9aa0b8', 0.6), R.range(1, 2)); }

    // ---- the hollow (golden heart)
    hollowPath(c, -10); c.fillStyle = lin(c, 640, 0, 810, 0, [[0, '#8a7088'], [0.5, '#5a4660'], [1, '#2a2030']]); c.fill();
    hollowPath(c, 0); c.fillStyle = '#120a10'; c.fill();
    hollowPath(c, 5); c.fillStyle = rad(c, HOLLOW3.x, 300, 190, [[0, P.core], [0.25, P.heart], [0.6, '#d88a3a'], [1, '#5a2a1a']], HOLLOW3.x, 320); c.fill();
    c.save(); hollowPath(c, 5); c.clip();
    c.strokeStyle = rgba('#8a4a20', 0.45); c.lineWidth = 1.2;
    for (let i = 0; i < 9; i++) { const r = 40 + i * 17; c.beginPath(); c.ellipse(HOLLOW3.x, 340, r * 0.55, r, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
    glow(c, HOLLOW3.x, 330, 120, '#fffbe8', 0.8);
    c.restore();
    c.strokeStyle = P.gold; c.lineWidth = 2.4; hollowPath(c, 1); c.stroke();
    c.strokeStyle = rgba('#fff4c8', 0.8); c.lineWidth = 1; c.setLineDash([6, 5]); hollowPath(c, -3); c.stroke(); c.setLineDash([]);
    // floating seed with its orbit
    const [sx, sy] = SEED3;
    glow(c, sx, sy, 60, '#fffbe8', 0.6, 'screen');
    c.strokeStyle = rgba('#fff4c8', 0.55); c.lineWidth = 1; ell(c, sx, sy, 26, 7, -0.15); c.stroke();
    c.fillStyle = rad(c, sx, sy, 12, [[0, '#ffffff'], [0.5, '#fff2b0'], [1, '#e8b040']], sx - 3, sy - 4);
    c.beginPath(); c.moveTo(sx, sy - 13); c.bezierCurveTo(sx + 9, sy - 5, sx + 8, sy + 8, sx, sy + 10); c.bezierCurveTo(sx - 8, sy + 8, sx - 9, sy - 5, sx, sy - 13); c.fill();
    c.fillStyle = '#7fd07a'; leaflet(c, sx, sy - 12, 9, -1.2, 3); leaflet(c, sx, sy - 12, 8, -2.2, 2.6);

    // ---- light: moonbeams through the canopy gap, gold spill from the hollow
    blit(c, layer((k) => {
      k.globalCompositeOperation = 'screen';
      for (const [x0, w0, x1, w1, a] of [[300, 30, 470, 120, 0.12], [360, 20, 560, 90, 0.1], [250, 18, 380, 70, 0.08]]) lightShaft(k, x0, w0, x1, w1, 60, 560, '#d8d0ff', a);
      k.fillStyle = lin(k, 0, 300, 0, 520, [[0, rgba(P.heart, 0.32)], [1, rgba(P.heart, 0)]]);
      poly(k, [[650, 318], [800, 318], [930, 520], [520, 520]]); k.fill();
    }), { blur: 5 });

    // ---- roots
    const roots = [
      [cpts([600, 316], [560, 330], [520, 340], [462, 362], 16), 40, 4],
      [cpts([660, 326], [640, 352], [600, 370], [560, 392], 16), 30, 3],
      [cpts([800, 326], [826, 352], [860, 372], [900, 392], 16), 32, 3],
      [cpts([860, 316], [900, 334], [930, 350], [975, 370], 14), 46, 8],
      [cpts([560, 318], [520, 322], [490, 326], [440, 330], 12), 18, 3],
      [cpts([920, 312], [940, 316], [960, 320], [985, 330], 10), 40, 20],
    ];
    for (const [pts, w0, w1] of roots) {
      const tb = tube(c, pts, w0, w1, lin(c, 0, pts[0][1] - 20, 0, pts[pts.length - 1][1] + 10, [[0, P.bark], [1, P.barkD]]));
      c.strokeStyle = rgba(P.gold, 0.55); c.lineWidth = 1.6; strokePts(c, tb.R.slice(1, -2)); c.stroke();
      c.strokeStyle = rgba(P.rune, 0.6); c.lineWidth = 1; strokePts(c, pts.slice(2, -3).map((p) => [p[0], p[1] - 2])); c.stroke();
      for (let i = 2; i < pts.length - 2; i += 3) { c.fillStyle = R.pick(['#3f7a52', '#5a9a62']); ell(c, pts[i][0] + R.range(-3, 3), pts[i][1] - lerp(w0, w1, i / pts.length) * 0.4, R.range(3, 7), R.range(1.5, 3)); c.fill(); }
    }
    stoneLantern(c, 512, 318, 0.95);
    stoneLantern(c, 916, 318, 0.95);
    shrineStele(c, R, 212, 306);

    // moonlight landing on the moss where the beams reach the ground
    for (const [lx, ly, rx] of [[420, 500, 70], [520, 470, 60], [330, 520, 54], [250, 430, 90]]) softEll(c, lx, ly, rx, rx * 0.22, '#c8b8ff', 0.14, 'screen');
    // ---- the clearing: light pool, rune ring, path

    softEll(c, RING3.x, RING3.y - 20, 230, 70, P.heart, 0.22, 'screen');
    c.strokeStyle = rgba(P.rune, 0.22); c.lineWidth = 2; ell(c, RING3.x, RING3.y, RING3.rx, RING3.ry); c.stroke();
    c.strokeStyle = rgba(P.gold, 0.16); c.lineWidth = 1; ell(c, RING3.x, RING3.y, RING3.rx * 0.82, RING3.ry * 0.82); c.stroke();
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU + 0.08, x = RING3.x + Math.cos(a) * RING3.rx, y = RING3.y + Math.sin(a) * RING3.ry;
      const s = 0.7 + 0.3 * ((y - (RING3.y - RING3.ry)) / (RING3.ry * 2));
      flagstone(c, R, x, y, 9 * s, 3.6 * s, '#4e4a5c', '#8a84a0', '#4f8a5a');
      c.strokeStyle = rgba(P.rune, 0.8); c.lineWidth = 1;
      const g = i % 4; c.beginPath();
      if (g === 0) { c.moveTo(x - 3 * s, y); c.lineTo(x + 3 * s, y); }
      else if (g === 1) { c.moveTo(x, y - 1.6 * s); c.lineTo(x - 2.4 * s, y + 1.2 * s); c.lineTo(x + 2.4 * s, y + 1.2 * s); c.closePath(); }
      else if (g === 2) { c.ellipse(x, y, 2.6 * s, 1.2 * s, 0, 0, TAU); }
      else { c.moveTo(x - 2.4 * s, y - 1 * s); c.lineTo(x + 2.4 * s, y + 1 * s); c.moveTo(x + 2.4 * s, y - 1 * s); c.lineTo(x - 2.4 * s, y + 1 * s); }
      c.stroke();
    }
    for (let i = 0; i < 14; i++) {
      const t = i / 13, x = lerp(104, 548, t), y = 456 + Math.sin(t * 5.2) * 8 - t * 6 + R.range(-2, 2);
      flagstone(c, R, x, y, R.range(10, 14), R.range(4, 5.2), '#545066', '#9890aa', '#4f8a5a');
    }
    // ground detail (kept quiet in the walk zone)
    for (let i = 0; i < 900; i++) {
      const y = lerp(HZ + 6, H + 6, Math.pow(R(), 0.8)), x = R.range(-10, W + 10);
      const inWalk = x > 40 && x < 920 && y > 330 && y < 566;
      const s = 0.45 + ((y - HZ) / (H - HZ)) * 1.5, r = R.range(4, 10) * s;
      c.globalAlpha = inWalk ? 0.26 : 0.7;
      c.fillStyle = '#1e4434'; ell(c, x, y + r * 0.12, r, r * 0.42); c.fill();
      c.fillStyle = '#3f7a5a'; ell(c, x - r * 0.1, y - r * 0.06, r * 0.84, r * 0.34); c.fill();
      c.fillStyle = '#7ab08a'; ell(c, x - r * 0.25, y - r * 0.16, r * 0.42, r * 0.16); c.fill();
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 90; i++) {
      const x = R.range(20, W - 20), y = R.range(330, 580), k = R();
      if (k < 0.45) { c.fillStyle = rgba(R.pick(['#ffb8d0', '#e8c8ff', '#fff0f4']), 0.75); leaflet(c, x, y, R.range(2.5, 4.5), R.range(0, TAU), 1.4); }
      else if (k < 0.7) { c.fillStyle = 'rgba(160,250,232,0.85)'; ell(c, x, y - 2, 2.2, 1.3); c.fill(); c.fillStyle = 'rgba(230,220,240,0.8)'; c.fillRect(x - 0.5, y - 2, 1, 2.5); glow(c, x, y - 2, 6, P.rune, 0.4); }
      else tuft(c, R, x, y, 0.9, ['#2e6148', '#4b8566', '#3a6a5a'], 3);
    }
    for (let i = 0; i < 70; i++) tuft(c, R, R.range(0, W), R.range(HZ + 2, HZ + 22), 0.75, ['#3f6a5a', '#5a8a72', '#6a7aa0'], 3);

    // ---- left framing trunk
    c.fillStyle = lin(c, -20, 0, 70, 0, [[0, '#0c0a12'], [0.7, P.barkD], [1, P.bark]]);
    c.beginPath(); c.moveTo(-20, -10); c.lineTo(30, -10); c.quadraticCurveTo(22, 160, 34, 300); c.quadraticCurveTo(48, 326, 84, 336); c.lineTo(-20, 340); c.closePath(); c.fill();
    c.strokeStyle = rgba(P.rim, 0.6); c.lineWidth = 2; c.beginPath(); c.moveTo(30, 0); c.quadraticCurveTo(22, 160, 34, 300); c.stroke();
    for (let y = 30; y < 320; y += 8) { if (R() < 0.5) continue; c.fillStyle = R.pick(['#3f7a52', '#2e5e44']); ell(c, 26 + R.range(-6, 4), y, R.range(2, 5), R.range(4, 8)); c.fill(); }

    // ---- crown foliage, vines, lanterns, spore-bell garland
    blit(c, layer((k) => {
      for (let i = 0; i < 24; i++) {
        const x = (i / 24) * (W + 80) - 40 + R.range(-10, 10);
        const gap = Math.exp(-(((x - 330) / 150) ** 2));
        const y = 14 + R.range(0, 24) - gap * 26;
        foliage(k, R, x, y, R.range(44, 74) * (1 - gap * 0.55), R.range(26, 40) * (1 - gap * 0.55), P.leaf, { n: 9, lx: x < 330 ? 0.6 : -0.6, ly: 0.6, dabs: 44 });
      }
      for (const [vx, vlen] of [[92, 110], [124, 60], [600, 90], [640, 130], [860, 120], [900, 80], [938, 150]]) vine(k, R, vx + R.range(-5, 5), 30, vlen, '#1e2a28', ['#2e4a44', '#3e5e54', '#1e3a34']);
    }));
    for (const [lx, ly0, ly1] of G3.lanterns) {
      c.strokeStyle = 'rgba(30,24,40,0.9)'; c.lineWidth = 1; c.beginPath(); c.moveTo(lx, ly0); c.lineTo(lx, ly1 - 6); c.stroke();
      glow(c, lx, ly1, 26, '#ffcf8a', 0.55, 'screen');
      c.fillStyle = '#3a2a30'; c.fillRect(lx - 3.5, ly1 - 8, 7, 2.5);
      c.fillStyle = rad(c, lx, ly1, 6, [[0, '#fffbe8'], [0.6, '#ffd890'], [1, '#e8904a']]); ell(c, lx, ly1, 4.6, 6); c.fill();
      c.fillStyle = '#3a2a30'; c.fillRect(lx - 2.5, ly1 + 5.5, 5, 2);
    }
    c.strokeStyle = 'rgba(40,40,60,0.8)'; c.lineWidth = 1; strokePts(c, [[600, 122]].concat(G3.bells)); c.stroke();
    for (const b of G3.bells) {
      glow(c, b[0], b[1] + 6, 14, P.rune, 0.5, 'screen');
      c.fillStyle = '#a8fff0'; c.beginPath(); c.moveTo(b[0], b[1] + 1); c.quadraticCurveTo(b[0] + 5, b[1] + 3, b[0] + 4.5, b[1] + 9); c.lineTo(b[0] - 4.5, b[1] + 9); c.quadraticCurveTo(b[0] - 5, b[1] + 3, b[0], b[1] + 1); c.fill();
      c.fillStyle = '#ffffff'; circ(c, b[0], b[1] + 9.5, 1.2); c.fill();
    }

    // ---- foreground (out of focus)
    blit(c, layer((k) => {
      const big = cpts([1000, 508], [928, 532], [884, 600], [960, 640], 26);
      const tb = tube(k, big, 58, 24, lin(k, 0, 500, 0, 620, [[0, '#2a2030'], [1, '#0e0a12']]));
      k.strokeStyle = rgba(P.gold, 0.7); k.lineWidth = 3; strokePts(k, tb.L.slice(2, 20)); k.stroke();
      k.strokeStyle = rgba(P.rune, 0.7); k.lineWidth = 1.6; strokePts(k, big.slice(3, 20).map((p) => [p[0] - 6, p[1] - 4])); k.stroke();
      for (const [gx, gy, s] of [[912, 566, 1], [936, 548, 0.7], [948, 580, 0.8]]) {

        shroom(k, R, gx, gy, { sh: 24 * s, sw: 5 * s, cw: 26 * s, ch: 11 * s, spots: 3, lx: -0.5 }, { cap: '#3fb8a8', capL: '#a8fff0', capD: '#1f6a68', spot: '#e8fffa' }, { stem: '#d8d0e0', stemL: '#fffaff', stemD: '#8a809a', gill: '#c8fff4', glow: '#8ff7e8', moss: '#3f7a52' });
        glow(k, gx, gy - 24 * s, 30 * s, P.rune, 0.45, 'screen');
      }
      for (let i = 0; i < 6; i++) frond(k, R.range(-30, 50), 618, R.range(100, 150), R.range(-1.4, -0.6), R.range(0.5, 0.9), i % 2 ? P.fgM : P.fgD, { cols: [P.fgD, P.fgM] });
      for (const [gx, gy, s] of [[44, 590, 1.2], [92, 600, 0.8]]) {
        shroom(k, R, gx, gy, { sh: 40 * s, sw: 8 * s, cw: 44 * s, ch: 19 * s, spots: 4, lx: 0.5 }, { cap: '#8a5ad0', capL: '#e0c0ff', capD: '#3e2470', spot: '#f4eaff' }, { stem: '#d8d0e0', stemL: '#fffaff', stemD: '#8a809a', gill: '#e8d8ff', glow: '#c8a8ff', moss: '#3f7a52' });
        glow(k, gx, gy - 40 * s, 40 * s, '#c8a8ff', 0.35, 'screen');
      }
      for (let i = 0; i < 10; i++) bigLeaf(k, R.range(-10, 70), R.range(30, 56), R.range(50, 84), R.range(0.3, 1.2), R.range(12, 18), P.fgD, '#06050c', null);
    }), { blur: 1.4 });
    // ---- atmosphere
    c.save(); c.globalCompositeOperation = 'screen';
    c.fillStyle = lin(c, 0, HZ - 60, 0, HZ + 60, [[0, rgba(P.mist, 0)], [0.5, rgba(P.mist, 0.14)], [1, rgba(P.mist, 0)]]); c.fillRect(0, HZ - 60, W, 120);
    c.restore();
    vignette(c, '#0e0a1e', 0.5, 0.44, 300);
  }

  let L3 = null;
  function liveSanctum(ctx, t, rnd) {
    if (!L3) {
      const R = kit(rnd, 3377);
      L3 = { tw: [], spores: [], leaves: [] };
      const G3 = geo3(kit(rnd, 3399));
      for (let i = 0; i < 28; i++) L3.tw.push({ s: G3.stars[Math.floor(R() * G3.stars.length)], ph: R.range(0, TAU), f: R.range(1, 3) });
      for (let i = 0; i < 22; i++) L3.spores.push({ x: R.range(540, 920), y0: R.range(340, 520), span: R.range(120, 260), sp: R.range(6, 14), ph: R.range(0, TAU), gold: R() < 0.4, r: R.range(1, 2.2) });
      for (let i = 0; i < 7; i++) L3.leaves.push({ x: R.range(80, 900), sp: R.range(14, 26), ph: R.range(0, TAU), off: R.range(0, 600) });
    }
    const G3 = GEO3;
    for (const w of L3.tw) { const a = 0.5 + 0.5 * Math.sin(t * w.f + w.ph); if (a > 0.6) mote(ctx, w.s[0], w.s[1], w.s[2] * 0.9, '#fffaf0', (a - 0.6) * 2); }
    glow(ctx, HOLLOW3.x, 280, 150, P3.heart, 0.12 + 0.08 * Math.sin(t * 1.1), 'screen');
    glow(ctx, SEED3[0], SEED3[1], 34, '#fffbe8', 0.3 + 0.2 * Math.sin(t * 2.2), 'screen');
    for (let i = 0; i < 6; i++) {
      const a = t * 0.9 + (i / 6) * TAU, x = SEED3[0] + Math.cos(a) * 26, y = SEED3[1] + Math.sin(a) * 7 - Math.cos(a) * 3;
      mote(ctx, x, y, 1.2, '#fff4c8', 0.55 + 0.4 * Math.sin(a));
    }
    if (G3) {
      for (let i = 0; i < G3.veins.length; i++) {
        const v = G3.veins[i], k = (t * 0.25 + i * 0.37) % 1, f = k * (v.length - 1), j = Math.floor(f), q = f - j;
        const a = v[j], b = v[Math.min(v.length - 1, j + 1)];
        mote(ctx, lerp(a[0], b[0], q), lerp(a[1], b[1], q), 1.6, '#c8fff6', Math.sin(k * Math.PI));
      }
      for (let i = 0; i < G3.lanterns.length; i++) { const l = G3.lanterns[i]; glow(ctx, l[0], l[2], 18, '#ffd890', 0.18 + 0.12 * Math.sin(t * 3.1 + i * 1.9) + 0.05 * Math.sin(t * 7.3 + i), 'screen'); }
      for (let i = 0; i < G3.bells.length; i++) { const b = G3.bells[i]; mote(ctx, b[0], b[1] + 9.5, 1.4, '#c8fff6', 0.4 + 0.4 * Math.sin(t * 1.7 + i * 0.8)); }
    }
    for (const [x, y] of [[512, 278], [916, 278], [168, 284], [256, 284]]) glow(ctx, x, y, 22, P3.gold, 0.16 + 0.1 * Math.sin(t * 2.7 + x), 'screen');

    const rk = (t * 0.22) % 1;
    ctx.strokeStyle = rgba(P3.rune, 0.3 * (1 - rk)); ctx.lineWidth = 1.5;
    ell(ctx, RING3.x, RING3.y, RING3.rx * (0.6 + rk * 0.5), RING3.ry * (0.6 + rk * 0.5)); ctx.stroke();
    for (const s of L3.spores) {
      const k = ((t * s.sp + s.ph * 50) % s.span) / s.span, y = s.y0 - k * s.span, x = s.x + Math.sin(t * 0.7 + s.ph) * 12;
      mote(ctx, x, y, s.r, s.gold ? '#ffe6a0' : '#b8fff0', Math.sin(k * Math.PI) * 0.8);
    }
    for (const l of L3.leaves) {
      const y = ((t * l.sp + l.off) % 640) - 40, x = l.x + Math.sin(t * 0.8 + l.ph) * 30 + y * 0.12, a = t * 1.4 + l.ph;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.fillStyle = 'rgba(255,214,140,0.75)'; leaflet(ctx, -4, 0, 9, 0, 2.6);
      ctx.restore();
    }
  }

  // =================================================================== registration
  G.BACKDROP_ART.forest_0 = { paint: paintMeadow, live: liveMeadow };
  G.BACKDROP_ART.forest_1 = { paint: paintWood, live: liveWood };
  G.BACKDROP_ART.forest_2 = { paint: paintSanctum, live: liveSanctum };
})();
