// 穹风星 aeris — bespoke hand-painted backdrops for the three sky areas (theme 'sky', variants 0/1/2).
//   sky_0 云阶码头  morning landing dock. Landmarks: the 云阶 (floating stair-stones climbing to a domed
//                  sky pavilion), the 引风塔 chime lighthouse on the right knoll, the 萤火号 berth on the left.
//   sky_1 浮岛长廊  golden hour. Landmark: 衔日环, a wind-carved stone ring that holds the setting sun, with
//                  an airflow bridge (气流桥) threading through it from the colonnade island on the right.
//   sky_2 苍穹之巅  night summit. Landmark: 羽冠石阵, feather-shaped monoliths crowning the guardian's dais
//                  under a slow cloud vortex; the cloud-watcher's pavilion stands on the left.
// The prevailing east wind blows right → left on this planet (trees, streamers, kites, motes follow it).
(function () {
  'use strict';
  const G = window.G;
  if (!G || !G.BACKDROP_ART) return;
  const W = 960, H = 600, TAU = Math.PI * 2;

  // =====================================================================
  // kit
  // =====================================================================
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const cc = {};
  function rgbOf(c) {
    let v = cc[c];
    if (v) return v;
    if (c[0] === '#') {
      let h = c.slice(1);
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      const n = parseInt(h.slice(0, 6), 16);
      v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    } else {
      const m = c.match(/[\d.]+/g);
      v = [+m[0], +m[1], +m[2]];
    }
    cc[c] = v;
    return v;
  }
  function mix(a, b, k) {
    const p = rgbOf(a), q = rgbOf(b);
    return 'rgb(' + Math.round(p[0] + (q[0] - p[0]) * k) + ',' + Math.round(p[1] + (q[1] - p[1]) * k) + ',' + Math.round(p[2] + (q[2] - p[2]) * k) + ')';
  }
  function rgba(c, a) { const p = rgbOf(c); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + clamp01(a).toFixed(3) + ')'; }
  function shade(c, f) { return f >= 0 ? mix(c, '#ffffff', f) : mix(c, '#000000', -f); }
  const hazer = (to, k) => (col) => mix(col, to, k);
  const ident = (col) => col;

  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); for (const s of stops) g.addColorStop(s[0], s[1]); return g; }
  function rad(c, x0, y0, r0, x1, y1, r1, stops) { const g = c.createRadialGradient(x0, y0, Math.max(0, r0), x1, y1, Math.max(0.01, r1)); for (const s of stops) g.addColorStop(s[0], s[1]); return g; }
  const radC = (c, x, y, r, stops) => rad(c, x, y, 0, x, y, r, stops);
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.01, r), 0, TAU); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU); }
  function poly(c, pts) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); }
  function seg(c, x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  function smooth(c, pts, closed) {
    const n = pts.length, md = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    c.beginPath();
    if (closed) {
      const m0 = md(pts[n - 1], pts[0]); c.moveTo(m0[0], m0[1]);
      for (let i = 0; i < n; i++) { const m = md(pts[i], pts[(i + 1) % n]); c.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
      c.closePath();
    } else {
      c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < n - 1; i++) { const m = md(pts[i], pts[i + 1]); c.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
      c.lineTo(pts[n - 1][0], pts[n - 1][1]);
    }
  }
  function glow(c, x, y, r, col, a) {
    if (r <= 0.5 || a <= 0) return;
    c.fillStyle = radC(c, x, y, r, [[0, rgba(col, a)], [0.35, rgba(col, a * 0.5)], [1, rgba(col, 0)]]);
    circ(c, x, y, r); c.fill();
  }
  function shadow(c, x, y, rx, ry, a, col) {
    c.save(); c.translate(x, y); c.scale(1, ry / rx);
    col = col || '#1c1a3c';
    c.fillStyle = radC(c, 0, 0, rx, [[0, rgba(col, a)], [0.55, rgba(col, a * 0.6)], [1, rgba(col, 0)]]);
    circ(c, 0, 0, rx); c.fill(); c.restore();
  }
  function mkR(rnd, seed) {
    const r = rnd(seed), R = () => r();
    R.r = (a, b) => a + r() * (b - a);
    R.i = (a, b) => Math.floor(a + r() * (b - a + 1));
    R.pick = (arr) => arr[Math.floor(r() * arr.length) % arr.length];
    return R;
  }
  const quadPt = (p0, p1, p2, t) => [(1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]];
  const cubPt = (p0, p1, p2, p3, t) => {
    const u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
    return [a * p0[0] + b * p1[0] + d * p2[0] + e * p3[0], a * p0[1] + b * p1[1] + d * p2[1] + e * p3[1]];
  };
  const wrap = (x, m) => { const s = W + 2 * m; return ((((x + m) % s) + s) % s) - m; };

  // ---- sky pieces ----
  function skyFill(c, stops, y1) { c.fillStyle = lin(c, 0, 0, 0, y1, stops); c.fillRect(0, 0, W, y1 + 2); }
  function sunDisc(c, x, y, r, col, halo) {
    glow(c, x, y, r * 9, halo, 0.22);
    glow(c, x, y, r * 3.6, halo, 0.5);
    glow(c, x, y, r * 1.7, '#ffffff', 0.55);
    c.fillStyle = radC(c, x, y, r, [[0, '#ffffff'], [0.65, col], [1, rgba(col, 0.92)]]); circ(c, x, y, r); c.fill();
  }
  function cirrus(c, R, n, y0, y1, col, a, x0, x1) {
    c.save(); c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = R.r(x0 == null ? -80 : x0, x1 == null ? W : x1), y = R.r(y0, y1), len = R.r(70, 230), amp = R.r(2, 9);
      const wide = R() < 0.45;
      c.strokeStyle = rgba(col, a * (wide ? 0.35 : R.r(0.45, 1))); c.lineWidth = wide ? R.r(7, 16) : R.r(0.8, 2.6);
      c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + len * 0.3, y - amp, x + len * 0.65, y + amp, x + len, y - amp * 0.4); c.stroke();
    }
    c.restore();
  }
  function shafts(c, R, sx, sy, n, a0, a1, len, col, alpha, w0, w1) {
    c.save(); c.globalCompositeOperation = 'screen';
    for (let i = 0; i < n; i++) {
      const ang = R.r(a0, a1), wd = R.r(w0 || 0.012, w1 || 0.045), L = len * R.r(0.55, 1.05), al = alpha * R.r(0.5, 1);
      c.fillStyle = lin(c, sx, sy, sx + Math.cos(ang) * L, sy + Math.sin(ang) * L, [[0, rgba(col, al)], [0.45, rgba(col, al * 0.55)], [1, rgba(col, 0)]]);
      c.beginPath(); c.moveTo(sx, sy);
      c.lineTo(sx + Math.cos(ang - wd) * L, sy + Math.sin(ang - wd) * L);
      c.lineTo(sx + Math.cos(ang + wd) * L, sy + Math.sin(ang + wd) * L);
      c.closePath(); c.fill();
    }
    c.restore();
  }
  function stars(c, R, n, y0, y1, fadeTo) {
    for (let i = 0; i < n; i++) {
      const y = y0 + (y1 - y0) * Math.pow(R(), 1.6), x = R.r(0, W), k = 1 - (y - y0) / (fadeTo - y0);
      const r = R() < 0.08 ? R.r(1.4, 2.1) : R.r(0.5, 1.2);
      c.fillStyle = rgba(R() < 0.2 ? '#cfe8ff' : R() < 0.1 ? '#ffe9c8' : '#ffffff', R.r(0.3, 0.95) * clamp01(k * 1.3));
      c.fillRect(x, y, r, r);
    }
  }
  function sparkle(c, x, y, r, col, a) {
    c.fillStyle = rgba(col, a);
    c.beginPath();
    for (let i = 0; i < 8; i++) { const ang = (i * Math.PI) / 4 - Math.PI / 2, rr = i % 2 ? r * 0.22 : r; const px = x + Math.cos(ang) * rr, py = y + Math.sin(ang) * rr; i ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.closePath(); c.fill();
  }

  // ---- clouds ----
  // One cloud lobe: lit on the side facing the light, falling to shadow on the far side (no outline ring).
  function puff(c, px, py, r, lx, ly, lit, mid, sh) {
    c.fillStyle = lin(c, px + lx * r, py + ly * r, px - lx * r, py - ly * r, [[0, lit], [0.36, lit], [0.66, mid], [1, mix(mid, sh, 0.8)]]);
    circ(c, px, py, r); c.fill();
  }
  // Cumulus heap: opaque self-shaded puffs from back (upper) to front (lower), base shading, optional rim.
  // o: {lit, mid, sh, rim, lx, ly (unit-ish vector toward the light), n, a, base, rimW}
  function cumulus(c, R, x, y, w, h, o) {
    const n = o.n || Math.round(9 + w / 11), puffs = [];
    for (let i = 0; i < n; i++) {
      const u = R.r(-1, 1), prof = Math.pow(1 - u * u, 0.55);
      const r = h * R.r(0.2, 0.36) * (0.62 + 0.38 * prof);
      const top = y - h * prof + r, bot = y - r * 0.35;
      puffs.push([x + u * (w / 2 - r * 0.6), top + R() * Math.max(0, bot - top), r]);
    }
    for (let i = 0; i < Math.round(w / (h * 0.32)); i++) { // flat skirt
      const r = h * R.r(0.16, 0.24);
      puffs.push([x - w / 2 + r + R() * (w - 2 * r), y - r * 0.55, r]);
    }
    puffs.sort((a, b) => a[1] - b[1]);
    const lx = o.lx == null ? -0.6 : o.lx, ly = o.ly == null ? -0.8 : o.ly;
    c.save();
    if (o.a != null) c.globalAlpha *= o.a;
    c.beginPath(); c.rect(x - w, y - h * 3, w * 2, h * 3); c.clip();
    if (o.rim) { // backlit halo: the silhouette shifted toward the light
      c.fillStyle = o.rim; c.beginPath();
      for (const p of puffs) { const k = p[2] * (o.rimW || 0.1); c.moveTo(p[0] + lx * k + p[2], p[1] + ly * k); c.arc(p[0] + lx * k, p[1] + ly * k, p[2], 0, TAU); }
      c.fill();
    }
    for (const p of puffs) puff(c, p[0], p[1], p[2], lx, ly, o.lit, o.mid, o.sh);
    c.beginPath(); for (const p of puffs) { c.moveTo(p[0] + p[2], p[1]); c.arc(p[0], p[1], p[2], 0, TAU); }
    c.clip();
    c.fillStyle = lin(c, 0, y - h * 0.6, 0, y, [[0, rgba(o.sh, 0)], [1, rgba(o.sh, o.base == null ? 0.55 : o.base)]]);
    c.fillRect(x - w, y - h * 1.2, w * 2, h * 1.2 + 2);
    c.restore();
  }
  // Rolling cloud sea from y0 (back) to y1 (front): rows of self-shaded mounds over a body fill.
  // o: {back:[lit,mid,sh], front:[lit,mid,sh], lx, ly, rMin, rMax, rim}
  function cloudSea(c, R, y0, y1, rows, o) {
    const lx = o.lx == null ? -0.6 : o.lx, ly = o.ly == null ? -0.8 : o.ly;
    for (let j = 0; j < rows; j++) {
      const k = rows === 1 ? 1 : j / (rows - 1), y = y0 + (y1 - y0) * Math.pow(k, 1.15);
      const lit = mix(o.back[0], o.front[0], k), mid = mix(o.back[1], o.front[1], k), sh = mix(o.back[2], o.front[2], k);
      const rb = lerp(o.rMin, o.rMax, k);
      c.fillStyle = lin(c, 0, y - 2, 0, y + rb * 2.2, [[0, mix(mid, sh, 0.3)], [1, sh]]);
      c.fillRect(-10, y - 2, W + 20, (o.bodyTo || H) - y + 2);
      const row = [];
      for (let x = -rb * R.r(0, 1.2); x < W + rb;) {
        const big = R() < 0.3, r = rb * (big ? R.r(1.1, 1.7) : R.r(0.45, 1.05)), py = y - r * R.r(0.15, 0.55);
        row.push([x, py, r]);
        if (big) row.push([x + r * R.r(-0.5, 0.5), py - r * R.r(0.4, 0.7), r * R.r(0.4, 0.6)]); // a cauliflower bump on top
        x += r * R.r(0.55, 1.05);
      }
      row.sort((a, b) => a[1] - b[1]);
      for (const p of row) puff(c, p[0], p[1], p[2], lx, ly, lit, mid, sh);
      c.fillStyle = lin(c, 0, y - rb * 0.6, 0, y + 2, [[0, rgba(sh, 0)], [1, rgba(sh, 0.45)]]);
      c.fillRect(-10, y - rb * 0.6, W + 20, rb * 0.6 + 2);
    }
  }
  function wisp(c, x, y, w, h, col, a) {
    c.save(); c.translate(x, y); c.scale(1, h / w);
    c.fillStyle = radC(c, 0, 0, w, [[0, rgba(col, a)], [0.6, rgba(col, a * 0.45)], [1, rgba(col, 0)]]);
    circ(c, 0, 0, w); c.fill(); c.restore();
  }

  // ---- floating islands ----
  // (x, y) = centre of the top surface, w = width. o.f(col) applies haze.
  // o: {d, grass:[lit,mid,dark], rock:[lit,mid,dark], soil, lx (-1 light from the left), fall (-1..1 or null),
  //     fallLen, roots, trees, tree:{trunk, leaf:[...]}, huts, hut:{wall, roof}}
  function island(c, R, x, y, w, o) {
    const f = o.f || ident, d = w * (o.d || 0.62), th = Math.max(2, w * 0.085), lx = o.lx || -1;
    const pts = [], N = 26, ph = R.r(0, TAU), skew = R.r(-0.2, 0.2), freq = R.r(6, 10);
    for (let i = 0; i <= N; i++) {
      const u = -1 + (2 * i) / N, us = u - skew * (1 - u * u);
      const main = Math.pow(Math.sin((1 - Math.min(1, Math.abs(us))) * Math.PI / 2), 1.25);
      const sp = 0.72 + 0.3 * Math.pow(Math.abs(Math.sin(u * freq + ph)), 2.4) + R.r(-0.05, 0.05);
      pts.push([x + u * (w / 2) * (1 - 0.06 * (1 - Math.abs(u))), y + th * 0.55 + d * main * sp]);
    }
    const body = () => { c.beginPath(); c.moveTo(x - w / 2, y); for (const p of pts) c.lineTo(p[0], p[1]); c.lineTo(x + w / 2, y); c.closePath(); };
    body();
    c.fillStyle = lin(c, 0, y, 0, y + d, [[0, f(o.rock[0])], [0.4, f(o.rock[1])], [1, f(o.rock[2])]]); c.fill();
    c.save(); body(); c.clip();
    const sideStops = [[0, rgba(f(o.rock[0]), 0.5)], [0.45, rgba(f(o.rock[0]), 0)], [0.7, rgba(f(o.rock[2]), 0)], [1, rgba(f(o.rock[2]), 0.45)]];
    c.fillStyle = lin(c, lx < 0 ? x - w / 2 : x + w / 2, 0, lx < 0 ? x + w / 2 : x - w / 2, 0, sideStops);
    c.fillRect(x - w / 2 - 2, y - 2, w + 4, d + th + 6);
    const lw = Math.max(0.5, w * 0.01);
    for (let k = 1; k < 8; k++) { // strata
      const yy = y + th * 0.6 + d * (k / 8) * 0.95;
      c.beginPath();
      for (let xx = x - w / 2; xx <= x + w / 2 + 1; xx += Math.max(3, w / 24)) {
        const yv = yy + Math.sin(xx * (6 / w) + k * 1.7 + ph) * w * 0.014;
        xx === x - w / 2 ? c.moveTo(xx, yv) : c.lineTo(xx, yv);
      }
      c.strokeStyle = rgba(k % 2 ? f(o.rock[2]) : f(o.rock[0]), k % 2 ? 0.3 : 0.25); c.lineWidth = lw * (k % 2 ? 1.4 : 1); c.stroke();
    }
    for (let k = 0; k < Math.round(w / 14); k++) { // wind grooves
      const cx = x + R.r(-0.42, 0.42) * w, y0 = y + th * R.r(0.6, 2), y1 = y0 + d * R.r(0.15, 0.6);
      c.strokeStyle = rgba(f(o.rock[2]), 0.28); c.lineWidth = lw * R.r(0.8, 1.8);
      c.beginPath(); c.moveTo(cx, y0); c.quadraticCurveTo(cx + R.r(-4, 4) * w / 100, (y0 + y1) / 2, cx + R.r(-3, 3) * w / 100, y1); c.stroke();
    }
    c.restore();
    // roots / vines from the underside
    for (let i = 0; i < (o.roots || 0); i++) {
      const p = pts[R.i(3, N - 3)], len = R.r(0.25, 0.75) * d * (o.rootLen || 1);
      const sx = p[0], sy = p[1] - 2, ex = sx + R.r(-0.08, 0.08) * w, ey = sy + len;
      c.strokeStyle = f(o.root || o.rock[2]); c.lineWidth = Math.max(0.5, R.r(0.5, 1.2) * w / 90);
      c.beginPath(); c.moveTo(sx, sy); c.bezierCurveTo(sx + R.r(-6, 6), sy + len * 0.35, ex + R.r(-6, 6), sy + len * 0.7, ex, ey); c.stroke();
      if (o.vine) {
        c.fillStyle = f(o.vine);
        for (let k = 0.2; k < 1; k += 0.18) { const vy = lerp(sy, ey, k), vx = lerp(sx, ex, k) + Math.sin(k * 9) * 2; ell(c, vx + 1.5, vy, Math.max(0.8, w / 70), Math.max(0.5, w / 140), 0.6); c.fill(); }
      }
    }
    // top: soil lip, grass cap, fringe, highlight
    c.fillStyle = f(o.soil); ell(c, x, y + th * 0.5, w / 2, th * 0.95); c.fill();
    c.fillStyle = lin(c, 0, y - th, 0, y + th, [[0, f(o.grass[0])], [1, f(o.grass[1])]]); ell(c, x, y, w / 2 + 0.5, th); c.fill();
    c.fillStyle = f(o.grass[2]);
    for (let i = 0; i < w / 3; i++) {
      const a = R.r(0.12, Math.PI - 0.12), ex = x + Math.cos(a) * w / 2, ey = y + Math.sin(a) * th, hl = R.r(1.5, 4.5) * Math.max(0.5, w / 120);
      poly(c, [[ex - hl * 0.4, ey - 0.5], [ex + hl * 0.4, ey - 0.5], [ex + R.r(-1, 1), ey + hl]]); c.fill();
    }
    c.fillStyle = rgba(f(o.grass[0]), 0.7); ell(c, x + lx * w * 0.12, y - th * 0.35, w * 0.28, th * 0.42); c.fill();
    // waterfall into the clouds
    if (o.fall != null) {
      const fx = x + o.fall * w * 0.42, fy = y + th * 0.6, fw = Math.max(1.2, w * 0.03), L = o.fallLen || d * 1.6;
      c.fillStyle = lin(c, 0, fy, 0, fy + L, [[0, rgba(f('#ffffff'), 0.9)], [0.55, rgba(f('#eaf6ff'), 0.5)], [1, rgba('#ffffff', 0)]]);
      c.beginPath(); c.moveTo(fx - fw, fy); c.lineTo(fx + fw, fy); c.quadraticCurveTo(fx + fw * 1.3, fy + L * 0.5, fx + fw * 2.4, fy + L); c.lineTo(fx - fw * 2.4, fy + L); c.quadraticCurveTo(fx - fw * 1.3, fy + L * 0.5, fx - fw, fy); c.fill();
      c.strokeStyle = rgba('#ffffff', 0.55); c.lineWidth = Math.max(0.4, fw * 0.25);
      for (let k = -1; k <= 1; k++) seg(c, fx + k * fw * 0.5, fy + 1, fx + k * fw * 1.4, fy + L * 0.75);
      wisp(c, fx, fy + L * 0.92, fw * 7, fw * 2.5, '#ffffff', 0.35);
    }
    for (let i = 0; i < (o.huts || 0); i++) hut(c, x + (i ? 0.22 : -0.12) * w + R.r(-0.04, 0.04) * w, y - th * 0.15, Math.max(0.25, w / 150) * R.r(0.85, 1.1), f, o.hut);
    for (let i = 0; i < (o.trees || 0); i++) {
      const tx = x + R.r(-0.38, 0.38) * w;
      windTree(c, R, tx, y - th * 0.1 + R.r(-0.3, 0.3) * th, Math.max(0.18, w / 160) * R.r(0.7, 1.15), Object.assign({ f, lx }, o.tree));
    }
    return { pts, th, d };
  }
  // Wind-bent tree, canopy streaming downwind (wind −1 = to the left).
  function windTree(c, R, x, y, s, o) {
    const f = o.f || ident, wd = o.wind || -1, lx = o.lx || -1;
    const hgt = s * R.r(26, 40), lean = wd * s * R.r(8, 16);
    c.strokeStyle = f(o.trunk); c.lineCap = 'round';
    c.lineWidth = Math.max(0.8, s * 3.4);
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - wd * s * 5, y - hgt * 0.55, x + lean, y - hgt); c.stroke();
    c.lineWidth = Math.max(0.5, s * 1.6);
    c.beginPath(); c.moveTo(x + lean * 0.25, y - hgt * 0.6); c.quadraticCurveTo(x + lean * 0.9, y - hgt * 0.72, x + lean * 1.7, y - hgt * 0.74); c.stroke();
    const cx = x + lean, cy = y - hgt, blobs = [];
    for (let i = 0; i < 10; i++) blobs.push([cx + wd * s * R.r(-8, 22), cy + s * R.r(-9, 6), s * R.r(5.5, 10)]);
    blobs.push([x + lean * 1.8, y - hgt * 0.76, s * 6]);
    c.fillStyle = f(o.leaf[2]); for (const b of blobs) { circ(c, b[0] - lx * s * 1.5, b[1] + s * 2.6, b[2]); c.fill(); }
    c.fillStyle = f(o.leaf[1]); for (const b of blobs) { circ(c, b[0], b[1], b[2] * 0.92); c.fill(); }
    c.fillStyle = f(o.leaf[0]); for (const b of blobs) { circ(c, b[0] + lx * b[2] * 0.3, b[1] - b[2] * 0.38, b[2] * 0.52); c.fill(); }
  }
  // Small plaster hut with a dome roof and a pennant mast.
  function hut(c, x, y, s, f, o) {
    o = o || { wall: '#f6efe2', roof: '#3fa9a0', trim: '#c98a5e' };
    const w = 22 * s, h = 14 * s;
    c.fillStyle = f(shade(o.wall, -0.12)); c.fillRect(x - w / 2, y - h, w, h);
    c.fillStyle = f(o.wall); c.fillRect(x - w / 2, y - h, w * 0.6, h);
    c.fillStyle = f(o.roof); c.beginPath(); c.arc(x, y - h, w * 0.56, Math.PI, 0); c.closePath(); c.fill();
    c.fillStyle = f(shade(o.roof, 0.3)); c.beginPath(); c.arc(x - w * 0.12, y - h, w * 0.36, Math.PI, Math.PI * 1.5); c.lineTo(x - w * 0.12, y - h); c.closePath(); c.fill();
    c.fillStyle = f('#4a3a48'); c.beginPath(); c.arc(x + w * 0.12, y - h * 0.4, w * 0.12, Math.PI, 0); c.lineTo(x + w * 0.24, y); c.lineTo(x, y); c.closePath(); c.fill();
    c.fillStyle = f('#ffd77a'); circ(c, x - w * 0.25, y - h * 0.55, w * 0.06); c.fill();
    c.strokeStyle = f('#5a4a4a'); c.lineWidth = Math.max(0.5, s * 0.8); seg(c, x, y - h - w * 0.56, x, y - h - w * 1.3);
    c.fillStyle = f(o.trim); poly(c, [[x, y - h - w * 1.3], [x - w * 0.5, y - h - w * 1.18], [x, y - h - w * 1.06]]); c.fill();
  }
  // Pennant cord (static), quadratic sag, triangle flags in sequence.
  function bunting(c, x0, y0, x1, y1, sag, n, cols, size, f, cord) {
    f = f || ident;
    const p0 = [x0, y0], p2 = [x1, y1], p1 = [(x0 + x1) / 2, (y0 + y1) / 2 + sag * 2];
    c.strokeStyle = f(cord || '#5a4a50'); c.lineWidth = Math.max(0.5, size * 0.08);
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(p1[0], p1[1], x1, y1); c.stroke();
    for (let i = 1; i <= n; i++) {
      const p = quadPt(p0, p1, p2, i / (n + 1));
      c.fillStyle = f(cols[i % cols.length]);
      poly(c, [[p[0] - size * 0.42, p[1]], [p[0] + size * 0.42, p[1]], [p[0] - size * 0.12, p[1] + size]]); c.fill();
    }
  }
  // Static chime cluster: a cap disc and hanging tubes.
  function chimeCluster(c, x, y, s, f, metal, n) {
    f = f || ident;
    c.strokeStyle = f('#4a3c44'); c.lineWidth = Math.max(0.5, 0.7 * s);
    for (let i = 0; i < n; i++) {
      const dx = (i - (n - 1) / 2) * 3.2 * s, L = (10 + ((i * 7) % 5) * 3) * s;
      seg(c, x + dx, y, x + dx, y + 3 * s);
      c.fillStyle = f(i % 2 ? metal : shade(metal, 0.25)); c.fillRect(x + dx - 0.9 * s, y + 3 * s, 1.8 * s, L);
    }
    c.fillStyle = f(shade(metal, -0.25)); ell(c, x, y, ((n - 1) / 2) * 3.2 * s + 3 * s, 1.6 * s); c.fill();
  }
  function feather(c, x, y, len, ang, col, a, w) {
    c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha *= a;
    const v = len * (w || 0.24);
    c.fillStyle = col;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.3, -v, len, -v * 0.15); c.quadraticCurveTo(len * 0.55, v * 0.8, 0, 0); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = Math.max(0.5, len * 0.035);
    c.beginPath(); c.moveTo(-len * 0.18, v * 0.05); c.quadraticCurveTo(len * 0.4, -v * 0.1, len * 0.98, -v * 0.15); c.stroke();
    c.restore();
  }

  // ---- ground pieces ----
  // Band along a spine [[x,y,halfWidth],...]; vertical offsets squashed for perspective.
  function bandSides(spine) {
    const L = [], Rr = [], N = [];
    for (let i = 0; i < spine.length; i++) {
      const p = spine[i], a = spine[Math.max(0, i - 1)], b = spine[Math.min(spine.length - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const nx = -dy, ny = dx * 0.4;
      N.push([nx, ny]);
      L.push([p[0] + nx * p[2], p[1] + ny * p[2]]); Rr.push([p[0] - nx * p[2], p[1] - ny * p[2]]);
    }
    return { L, R: Rr, N };
  }
  function bandPath(c, spine) { const s = bandSides(spine); smooth(c, s.L.concat(s.R.slice().reverse()), true); return s; }
  function cobbles(c, R, spine, cols, density) {
    const sd = bandSides(spine), stones = [];
    for (let i = 0; i < spine.length - 1; i++) {
      const a = spine[i], b = spine[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round((len / Math.max(6, (a[2] + b[2]) / 2)) * (density || 7));
      for (let k = 0; k < n; k++) {
        const t = R(), v = R.r(-0.88, 0.88), hw = lerp(a[2], b[2], t);
        const nx = lerp(sd.N[i][0], sd.N[i + 1][0], t), ny = lerp(sd.N[i][1], sd.N[i + 1][1], t);
        stones.push([lerp(a[0], b[0], t) + nx * v * hw, lerp(a[1], b[1], t) + ny * v * hw, hw]);
      }
    }
    stones.sort((p, q) => p[1] - q[1]);
    for (const s of stones) {
      const rx = s[2] * R.r(0.13, 0.22), ry = rx * R.r(0.42, 0.56), col = R.pick(cols), rot = R.r(-0.3, 0.3);
      c.fillStyle = col; ell(c, s[0], s[1], rx, ry, rot); c.fill();
      c.fillStyle = rgba('#ffffff', 0.08); ell(c, s[0] - rx * 0.15, s[1] - ry * 0.3, rx * 0.6, ry * 0.45, rot); c.fill();
    }
  }
  // Short grass strokes leaning with the wind, larger toward the viewer.
  function grass(c, R, n, x0, y0, x1, y1, cols, wind, alpha, region) {
    c.save(); c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = R.r(x0, x1), y = y0 + (y1 - y0) * Math.pow(R(), 0.75);
      if (region && !region(x, y)) continue;
      const s = 0.45 + 1.0 * clamp01((y - 290) / 310), hgt = s * R.r(3, 8), lean = wind * s * R.r(1.5, 4.5);
      c.strokeStyle = rgba(R.pick(cols), (alpha || 0.5) * R.r(0.5, 1)); c.lineWidth = Math.max(0.6, s * R.r(0.8, 1.5));
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * 0.2, y - hgt * 0.6, x + lean, y - hgt); c.stroke();
    }
    c.restore();
  }
  function tuft(c, x, y, s, col, wind) {
    c.strokeStyle = col; c.lineWidth = Math.max(0.7, 1.4 * s); c.lineCap = 'round';
    c.beginPath();
    for (let k = -2; k <= 2; k++) { c.moveTo(x + k * 1.6 * s, y); c.quadraticCurveTo(x + k * 2 * s + wind * 2 * s, y - 5 * s, x + k * 2.6 * s + wind * 5 * s, y - (8 - Math.abs(k) * 1.6) * s); }
    c.stroke();
  }
  function blossom(c, x, y, s, col, center) {
    c.fillStyle = col;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ell(c, x + Math.cos(a) * 1.8 * s, y + Math.sin(a) * 1.0 * s, 1.5 * s, 1.0 * s); c.fill(); }
    c.fillStyle = center || '#fff2a8'; circ(c, x, y, 0.9 * s); c.fill();
  }
  // Organic shrub: leaf dabs inside a dome, darker low, blossoms on the upper side.
  function shrub(c, R, x, base, w, h, leaves, blooms) {
    const dabs = [];
    for (let i = 0; i < 260; i++) { const u = R.r(-1, 1), v = R(); const top = base - h * Math.sqrt(Math.max(0, 1 - u * u)) * (0.8 + 0.2 * R()); dabs.push([x + u * w / 2, lerp(base, top, Math.sqrt(v)), v]); }
    dabs.sort((a, b) => a[2] - b[2]);
    for (const d of dabs) { c.fillStyle = leaves[Math.min(leaves.length - 1, Math.floor(d[2] * leaves.length))]; ell(c, d[0], d[1], R.r(3, 6), R.r(1.8, 3.2), R.r(0, TAU)); c.fill(); }
    for (let i = 0; i < 46; i++) { const d = dabs[R.i(120, dabs.length - 1)]; blossom(c, d[0], d[1], R.r(1.1, 1.6), R.pick(blooms), '#ffe08a'); }
  }
  function vignette(c, a, col) {
    c.fillStyle = rad(c, W / 2, H * 0.46, H * 0.45, W / 2, H * 0.5, W * 0.72, [[0, rgba(col || '#101030', 0)], [1, rgba(col || '#101030', a)]]);
    c.fillRect(0, 0, W, H);
  }
  // Swallowtail streamer hanging from (x, y) flying with the wind (used in live, so cheap: one fill).
  function streamer(c, x, y, len, wid, ang, wave, col) {
    const ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa, ny = ca;
    const p = (k, off) => [x + ca * len * k + nx * (off + Math.sin(wave + k * 4.2) * len * 0.09 * k), y + sa * len * k + ny * (off + Math.sin(wave + k * 4.2) * len * 0.09 * k)];
    const a0 = p(0, -wid / 2), a1 = p(0.5, -wid * 0.45), a2 = p(1, -wid * 0.42), tip = p(0.86, 0), b2 = p(1, wid * 0.42), b1 = p(0.5, wid * 0.45), b0 = p(0, wid / 2);
    c.fillStyle = col;
    c.beginPath(); c.moveTo(a0[0], a0[1]); c.quadraticCurveTo(a1[0], a1[1], a2[0], a2[1]); c.lineTo(tip[0], tip[1]); c.lineTo(b2[0], b2[1]); c.quadraticCurveTo(b1[0], b1[1], b0[0], b0[1]); c.closePath(); c.fill();
  }

  // =====================================================================
  // sky_0 · 云阶码头 — the landing dock, bright morning
  // =====================================================================
  const P0 = {
    sky: [[0, '#2a6fc4'], [0.3, '#4f9ade'], [0.66, '#9fd3f2'], [0.9, '#e2f1ef'], [1, '#f7f0da']],
    hz: '#eaf1ea', sun: [232, 122],
    cl: { lit: '#fffdf6', mid: '#e3ecf6', sh: '#a9b9dc' },
    rock: ['#e0caa8', '#a8907e', '#6c5a72'], grass: ['#c4e898', '#86c27c', '#4f8f64'], soil: '#80645c',
    tree: { trunk: '#7a5a50', leaf: ['#b8e690', '#6fb276', '#3f7a62'] },
    ground: ['#a8cf94', '#8dbd84', '#689c70', '#4c7e62'],
    stone: ['#c4b596', '#bcad8e', '#cabd9f', '#b2a385'], grout: '#a2937b',
    wood: ['#c69a6c', '#9a6c4a', '#5e4034'],
    teal: '#3dbdaa', coral: '#ff8c74', gold: '#ffc84a', cream: '#fff3da', plaster: '#f6f0e4', roof: '#38a59c',
  };
  function skiff(c, x, y, s, f, P, flip) {
    f = f || ident;
    c.save(); c.translate(x, y); c.scale(flip ? -s : s, s);
    c.strokeStyle = f('#6a5658'); c.lineWidth = 0.9;
    seg(c, -26, -6, -9, -56); seg(c, 26, -8, 9, -56); seg(c, 0, -10, 0, -54);
    c.fillStyle = rad(c, -6, -74, 2, 0, -66, 18, [[0, f('#fff6e4')], [0.55, f(P.coral)], [1, f(shade(P.coral, -0.32))]]);
    ell(c, 0, -67, 16, 13); c.fill();
    c.strokeStyle = f(shade(P.coral, -0.4)); c.lineWidth = 1.2;
    c.beginPath(); c.ellipse(0, -67, 16, 4, 0, 0, Math.PI); c.stroke();
    c.beginPath(); c.ellipse(0, -67, 6, 13, 0, -Math.PI / 2, Math.PI / 2); c.stroke();
    c.fillStyle = f('#5a4a4a'); c.fillRect(-3, -55, 6, 3);
    // fin sail: a ribbed fan
    c.fillStyle = f(P.cream);
    c.beginPath(); c.moveTo(4, -48); c.quadraticCurveTo(30, -46, 38, -24); c.quadraticCurveTo(26, -14, 6, -12); c.closePath(); c.fill();
    c.fillStyle = f(rgba(P.teal, 0.5)); c.beginPath(); c.moveTo(4, -48); c.quadraticCurveTo(18, -46, 24, -38); c.lineTo(5, -30); c.closePath(); c.fill();
    c.strokeStyle = f(P.teal); c.lineWidth = 1;
    for (let k = 0; k < 4; k++) seg(c, 5, -12 - k * 2, 38 - k * 6, -24 - k * 7);
    c.strokeStyle = f('#6a4a3c'); c.lineWidth = 1.8; seg(c, 4, -6, 4, -50);
    // hull
    c.beginPath(); c.moveTo(-38, -10); c.quadraticCurveTo(-32, 10, -8, 12); c.lineTo(18, 12); c.quadraticCurveTo(38, 8, 42, -12); c.quadraticCurveTo(20, -5, -38, -10); c.closePath();
    c.fillStyle = lin(c, 0, -10, 0, 12, [[0, f(P.wood[0])], [0.6, f(P.wood[1])], [1, f(P.wood[2])]]); c.fill();
    c.strokeStyle = f(P.teal); c.lineWidth = 2.2; c.beginPath(); c.moveTo(-35, -4); c.quadraticCurveTo(4, 3, 39, -6); c.stroke();
    c.strokeStyle = f(rgba(P.wood[2], 0.6)); c.lineWidth = 0.7; c.beginPath(); c.moveTo(-30, 4); c.quadraticCurveTo(4, 10, 32, 2); c.stroke();
    c.fillStyle = f(P.wood[2]); poly(c, [[-4, 11], [10, 11], [3, 22]]); c.fill();
    c.fillStyle = f('#ffd77a'); circ(c, -20, -3, 1.6); c.fill(); circ(c, -10, -1, 1.6); c.fill();
    c.restore();
  }
  function lantern(c, x, y, h, f, P, lit) {
    f = f || ident;
    c.strokeStyle = f(P.wood[2]); c.lineWidth = 2.4; seg(c, x, y, x, y - h);
    c.lineWidth = 1.4; seg(c, x, y - h, x - 7, y - h);
    c.strokeStyle = f('#4a3c44'); c.lineWidth = 0.7; seg(c, x - 7, y - h, x - 7, y - h + 4);
    if (lit) glow(c, x - 7, y - h + 9, 12, '#ffe6a0', 0.5);
    c.fillStyle = f('#fff0c0'); ell(c, x - 7, y - h + 9, 3.6, 5); c.fill();
    c.fillStyle = f(P.coral); c.fillRect(x - 10, y - h + 3, 6, 2); c.fillRect(x - 10, y - h + 13.5, 6, 2);
  }
  function crate(c, x, y, w, h, P) {
    c.fillStyle = P.wood[1]; c.fillRect(x, y - h, w, h);
    c.fillStyle = P.wood[0]; c.fillRect(x, y - h, w, 2.5);
    c.strokeStyle = rgba(P.wood[2], 0.8); c.lineWidth = 1.2; c.strokeRect(x + 0.6, y - h + 0.6, w - 1.2, h - 1.2);
    c.beginPath(); c.moveTo(x + 2, y - 2); c.lineTo(x + w - 2, y - h + 3); c.stroke();
  }
  function paintDock(c, rnd) {
    const R = mkR(rnd, 6061), P = P0, f30 = hazer(P.hz, 0.3), f55 = hazer(P.hz, 0.55), f70 = hazer(P.hz, 0.7);
    const [sx, sy] = P.sun;
    // ---- sky
    skyFill(c, P.sky, 312);
    glow(c, sx, sy, 520, '#fff1c8', 0.3);
    cirrus(c, R, 26, 48, 175, '#ffffff', 0.3);
    // ringed day moon
    c.save(); c.globalAlpha = 0.55;
    c.fillStyle = radC(c, 604, 84, 13, [[0, '#ffffff'], [1, '#dbe8fb']]); circ(c, 604, 84, 13); c.fill();
    c.fillStyle = 'rgba(150,170,215,0.35)'; circ(c, 600, 80, 3); c.fill(); circ(c, 608, 89, 2.2); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.2; ell(c, 604, 84, 26, 5, -0.25); c.stroke();
    c.restore();
    sunDisc(c, sx, sy, 28, '#fff6d2', '#ffe9a8');
    // ---- distant cloud towers on the horizon
    const far = (k) => ({ lit: mix('#fffaf0', P.hz, k * 0.6), mid: mix(P.cl.mid, P.hz, k), sh: mix(P.cl.sh, P.hz, k), lx: -0.65, ly: -0.75, base: 0.4 });
    cumulus(c, R, 470, 262, 300, 150, far(0.45));
    cumulus(c, R, 300, 266, 190, 80, far(0.5));
    cumulus(c, R, 700, 262, 240, 118, far(0.42));
    cumulus(c, R, 60, 266, 180, 70, far(0.5));
    cumulus(c, R, 900, 266, 200, 92, far(0.45));
    // ---- far floating islands (hazed)
    const isl = (fz, extra) => Object.assign({ f: fz, grass: P.grass, rock: P.rock, soil: P.soil, tree: P.tree, lx: -1 }, extra);
    island(c, R, 556, 104, 30, isl(f70, { trees: 1 }));
    island(c, R, 420, 150, 46, isl(f70, { trees: 1, fall: 0.5, fallLen: 70 }));
    island(c, R, 512, 196, 58, isl(f55, { trees: 2, roots: 4, huts: 1 }));
    island(c, R, 330, 206, 66, isl(f55, { trees: 2, roots: 5, fall: -0.3, fallLen: 80 }));
    // tiny distant flock
    c.strokeStyle = rgba('#5a6e9a', 0.5); c.lineWidth = 1.1;
    for (const b of [[468, 92], [478, 86], [486, 95], [494, 90], [460, 99]]) { c.beginPath(); c.moveTo(b[0] - 3, b[1] - 1.5); c.quadraticCurveTo(b[0] - 1, b[1] - 2.5, b[0], b[1]); c.quadraticCurveTo(b[0] + 1, b[1] - 2.5, b[0] + 3, b[1] - 1.5); c.stroke(); }
    // ---- gate isle at the top of the cloud stairs (with a domed sky pavilion)
    island(c, R, 688, 122, 150, isl(f30, { d: 0.55, roots: 9, vine: '#7fbf7a', fall: 0.72, fallLen: 120, trees: 0 }));
    windTree(c, R, 636, 122, 0.85, Object.assign({ f: f30 }, P.tree));
    windTree(c, R, 744, 124, 0.62, Object.assign({ f: f30 }, P.tree));
    skyPavilion(c, 690, 118, f30, P);
    // ---- light shafts from the sun, fanning across the sky
    shafts(c, R, sx, sy, 11, 0.1, 1.2, 800, '#fff2c0', 0.22, 0.012, 0.045);
    // ---- cloud sea
    cloudSea(c, R, 232, 300, 6, {
      back: [mix('#fffaf0', P.hz, 0.3), mix('#e4ecf4', P.hz, 0.4), mix('#c0cde4', P.hz, 0.4)],
      front: ['#ffffff', '#e6eef8', '#b3c3e0'], rMin: 12, rMax: 30, lx: -0.6, ly: -0.8,
    });
    // a skiff sailing far away
    skiff(c, 410, 224, 0.34, f55, P, true);
    // ---- the cloud stairs (云阶): tethered stair-stones curving from the dock up to the gate isle
    const SP = [[652, 298], [552, 246], [596, 162], [662, 140]], steps = [];
    for (let i = 0; i < 9; i++) { const t = i / 8, p = cubPt(SP[0], SP[1], SP[2], SP[3], Math.pow(t, 0.92)); steps.push([p[0], p[1], 54 - 26 * t, t]); }
    for (let i = steps.length - 1; i >= 0; i--) {
      const [x, y, w, t] = steps[i], fz = hazer(P.hz, 0.3 * t);
      wisp(c, x, y + w * 0.3, w * 0.9, w * 0.12, '#ffffff', 0.5);
      island(c, R, x, y, w, { f: fz, d: 0.36, grass: P.grass, rock: P.rock, soil: P.soil, roots: 2, lx: -1 });
      c.fillStyle = rgba(fz('#fff6dc'), 0.6); ell(c, x - w * 0.04, y - w * 0.015, w * 0.32, w * 0.03); c.fill();
      if (i % 2 === 0) { glow(c, x + w * 0.3, y - 2, 9, '#ffe6a0', 0.55); c.fillStyle = fz('#fff0c0'); circ(c, x + w * 0.3, y - 2, 1.8); c.fill(); }
      if (i < steps.length - 1) { // rope rail to the next stone
        const n = steps[i + 1];
        c.strokeStyle = rgba(fz('#7a5a48'), 0.9); c.lineWidth = 0.9;
        c.beginPath(); c.moveTo(x - w * 0.42, y - w * 0.2); c.quadraticCurveTo((x + n[0]) / 2 - w * 0.4, (y + n[1]) / 2 + 6, n[0] - n[2] * 0.42, n[1] - n[2] * 0.2); c.stroke();
        c.strokeStyle = fz(P.wood[2]); c.lineWidth = Math.max(1, w / 32); seg(c, x - w * 0.42, y, x - w * 0.42, y - w * 0.22);
      }
    }
    // ---- jetty just below the dock edge, skiffs moored beyond it
    skiff(c, 330, 268, 0.6, ident, P, false);
    skiff(c, 500, 262, 0.5, hazer(P.hz, 0.12), P, true);
    const jx0 = 282, jx1 = 610, jy = 284;
    for (let x = jx0 + 8; x < jx1; x += 30) { c.fillStyle = P.wood[2]; c.fillRect(x - 2, jy, 4, 18); }
    c.fillStyle = lin(c, 0, jy - 5, 0, jy + 4, [[0, P.wood[0]], [1, P.wood[1]]]);
    poly(c, [[jx0, jy + 4], [jx0 + 8, jy - 5], [jx1 - 8, jy - 5], [jx1, jy + 4]]); c.fill();
    c.strokeStyle = rgba(P.wood[2], 0.5); c.lineWidth = 0.7;
    for (let x = jx0 + 10; x < jx1 - 6; x += 7) seg(c, x, jy - 5, x - 1.2, jy + 4);
    c.fillStyle = P.wood[2]; c.fillRect(jx0, jy + 4, jx1 - jx0, 3);
    wisp(c, 440, jy + 12, 200, 10, '#ffffff', 0.9);
    c.strokeStyle = rgba('#7a5a48', 0.9); c.lineWidth = 1;
    c.beginPath(); c.moveTo(318, jy - 3); c.quadraticCurveTo(322, 280, 330, 266); c.stroke();
    c.beginPath(); c.moveTo(512, jy - 3); c.quadraticCurveTo(508, 278, 500, 262); c.stroke();
    for (const bx of [318, 512]) { c.fillStyle = P.wood[2]; c.fillRect(bx - 2.5, jy - 9, 5, 7); c.fillStyle = P.wood[0]; c.fillRect(bx - 3, jy - 10, 6, 2); }
    lantern(c, 300, jy - 2, 34, ident, P, true); lantern(c, 600, jy - 2, 34, ident, P, true);
    // ramp from the dock edge down onto the jetty
    c.fillStyle = P.wood[1]; poly(c, [[436, 302], [458, 302], [454, jy + 2], [440, jy + 2]]); c.fill();
    c.strokeStyle = rgba(P.wood[2], 0.7); c.lineWidth = 0.8; for (let y = jy + 5; y < 302; y += 3.5) seg(c, 438, y, 456, y);
    // ---- right knoll with the 引风塔 chime lighthouse
    c.fillStyle = lin(c, 0, 250, 0, 304, [[0, P.rock[0]], [1, P.rock[1]]]);
    smooth(c, [[780, 306], [812, 286], [846, 268], [900, 256], [968, 250], [968, 306]], true); c.fill();
    c.fillStyle = lin(c, 0, 246, 0, 276, [[0, P.grass[0]], [1, P.grass[1]]]);
    smooth(c, [[804, 290], [830, 272], [880, 258], [968, 248], [968, 266], [900, 270], [850, 282]], true); c.fill();
    c.strokeStyle = rgba(P.rock[2], 0.35); c.lineWidth = 1;
    for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(818 + k * 6, 300); c.quadraticCurveTo(880, 282 + k * 5, 968, 272 + k * 7); c.stroke(); }
    windTree(c, R, 946, 254, 0.9, Object.assign({}, P.tree));
    windTower(c, 896, 262, P);
    // ---- left: the 萤火号 berth on a raised stone pad, gantry mast
    c.fillStyle = lin(c, 0, 240, 0, 304, [[0, P.grass[0]], [1, P.grass[1]]]);
    smooth(c, [[-10, 304], [-10, 262], [60, 258], [150, 262], [236, 276], [262, 304]], true); c.fill();
    c.fillStyle = P.stone[3]; ell(c, 120, 286, 104, 19); c.fill();
    c.fillStyle = lin(c, 0, 262, 0, 286, [[0, '#e4d8c0'], [1, P.stone[0]]]); ell(c, 120, 280, 104, 18); c.fill();
    c.strokeStyle = rgba('#8a7a68', 0.55); c.lineWidth = 1.4; ell(c, 120, 280, 80, 13); c.stroke();
    c.strokeStyle = rgba(P.gold, 0.8); c.lineWidth = 2; ell(c, 120, 280, 56, 9); c.stroke();
    c.strokeStyle = rgba(P.teal, 0.7); c.lineWidth = 1.2;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; seg(c, 120 + Math.cos(a) * 60, 280 + Math.sin(a) * 9.6, 120 + Math.cos(a) * 76, 280 + Math.sin(a) * 12.2); }
    shadow(c, 124, 282, 56, 8, 0.35);
    c.strokeStyle = '#6a5a62'; c.lineWidth = 4; seg(c, 30, 286, 30, 112);
    c.strokeStyle = '#9a8a90'; c.lineWidth = 1.6; seg(c, 28.5, 286, 28.5, 112);
    c.strokeStyle = '#6a5a62'; c.lineWidth = 3; seg(c, 30, 118, 132, 118); c.lineWidth = 1.2; seg(c, 30, 150, 82, 118);
    c.lineWidth = 1; seg(c, 120, 118, 120, 196);
    c.fillStyle = P.gold; circ(c, 30, 110, 3.5); c.fill(); glow(c, 30, 110, 12, '#fff0a0', 0.6);
    bunting(c, 32, 124, 128, 122, 10, 9, [P.teal, P.cream, P.coral, P.gold], 7, ident);
    if (G.drawShip) { try { G.drawShip(c, 128, 232, 0.6, 0.35); } catch (e) { /* ship art optional */ } }
    // ---- the walkable dock island
    const edge = [];
    for (let x = -20; x <= W + 20; x += 16) edge.push([x, 300 + Math.sin(x * 0.011 + 1) * 2 + Math.sin(x * 0.041) * 1]);
    c.beginPath(); c.moveTo(-20, H + 10); for (const p of edge) c.lineTo(p[0], p[1]); c.lineTo(W + 20, H + 10); c.closePath();
    c.fillStyle = lin(c, 0, 298, 0, H, [[0, P.ground[0]], [0.25, P.ground[1]], [0.7, P.ground[2]], [1, P.ground[3]]]); c.fill();
    c.strokeStyle = rgba('#f2ffd8', 0.7); c.lineWidth = 2; c.beginPath(); edge.forEach((p, i) => (i ? c.lineTo(p[0], p[1] + 0.5) : c.moveTo(p[0], p[1] + 0.5))); c.stroke();
    for (let i = 0; i < 160; i++) { const x = R.r(0, W); tuft(c, x, 301 + R.r(-1, 2), R.r(0.5, 0.8), rgba(R.pick(['#5f9a6a', '#9ccc88', '#78b07a']), 0.9), -1); }
    // large value patches: soft cloud shadows and sunny glades
    for (let i = 0; i < 7; i++) { const y = R.r(340, 580); shadow(c, R.r(0, W), y, R.r(120, 240), R.r(18, 40), 0.07, i % 2 ? '#2a4a50' : '#3a5a48'); }
    for (let i = 0; i < 5; i++) { c.save(); c.globalCompositeOperation = 'screen'; shadow(c, R.r(100, 860), R.r(330, 560), R.r(90, 180), R.r(16, 30), 0.12, '#fff4c8'); c.restore(); }
    // wind combing the lawn: long soft diagonal bands of lighter and darker grass
    for (let i = 0; i < 9; i++) {
      const y0 = 318 + i * 34 + R.r(-8, 8), lightBand = i % 2 === 0;
      c.save(); c.globalAlpha = lightBand ? 0.1 : 0.07; c.fillStyle = lightBand ? '#f4ffd0' : '#2e5a48';
      c.beginPath(); c.moveTo(-40, y0 + 30);
      for (let x = -40; x <= W + 40; x += 40) c.lineTo(x, y0 - x * 0.05 + Math.sin(x * 0.012 + i) * 8);
      for (let x = W + 40; x >= -40; x -= 40) c.lineTo(x, y0 - x * 0.05 + 12 + i * 1.5 + Math.sin(x * 0.015 + i * 2) * 6);
      c.closePath(); c.fill(); c.restore();
    }
    // ---- paths: left portal ↔ plaza ↔ right portal, branches to the berth and the stair head
    const main = [[70, 452, 34], [170, 446, 32], [300, 432, 30], [400, 446, 32], [470, 460, 34], [560, 446, 32], [650, 432, 30], [780, 442, 32], [890, 452, 34]];
    const toStair = [[640, 436, 26], [652, 392, 22], [654, 346, 18], [652, 312, 14], [652, 300, 12]];
    const toBerth = [[74, 448, 26], [92, 392, 22], [112, 338, 16], [120, 304, 12]];
    const paths = [main, toStair, toBerth];
    for (const sp of paths) { c.fillStyle = P.grout; bandPath(c, sp); c.fill(); }
    for (const sp of paths) { c.save(); bandPath(c, sp); c.clip(); cobbles(c, R, sp, P.stone, 9); c.restore(); }
    for (const sp of paths) { // grass creeping over the path edges
      const sd = bandSides(sp);
      for (const side of [sd.L, sd.R]) for (let i = 0; i < side.length - 1; i++) for (let k = 0; k < 6; k++) {
        const t = R(), x = lerp(side[i][0], side[i + 1][0], t), y = lerp(side[i][1], side[i + 1][1], t);
        tuft(c, x + R.r(-3, 3), y + R.r(-2, 2), 0.5 + (y - 300) / 400, rgba(R.pick(['#6aa874', '#8cc282']), 0.85), -1);
      }
    }
    // wind-rose plaza inlay
    const qx = 470, qy = 462;
    c.fillStyle = P.grout; ell(c, qx, qy, 108, 34); c.fill();
    c.fillStyle = lin(c, 0, qy - 34, 0, qy + 34, [[0, '#d8cab0'], [1, '#c2b192']]); ell(c, qx, qy, 104, 32); c.fill();
    c.strokeStyle = rgba('#8f7f68', 0.6); c.lineWidth = 1.2; ell(c, qx, qy, 92, 28); c.stroke(); ell(c, qx, qy, 40, 12); c.stroke();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU, r = k % 2 ? 58 : 86, a1 = a + 0.22, a2 = a - 0.22;
      c.fillStyle = k % 2 ? rgba(P.teal, 0.42) : rgba('#f2e8d2', 0.9);
      poly(c, [[qx + Math.cos(a) * r, qy + Math.sin(a) * r * 0.31], [qx + Math.cos(a1) * 16, qy + Math.sin(a1) * 5], [qx, qy], [qx + Math.cos(a2) * 16, qy + Math.sin(a2) * 5]]); c.fill();
    }
    c.fillStyle = rgba(P.gold, 0.7); ell(c, qx, qy, 9, 3); c.fill();
    // portal pads
    for (const px of [70, 890]) {
      c.fillStyle = P.grout; ell(c, px, 452, 50, 15); c.fill();
      c.fillStyle = '#d6c8ac'; ell(c, px, 451, 46, 13); c.fill();
      c.strokeStyle = rgba(P.teal, 0.5); c.lineWidth = 1.5; ell(c, px, 451, 38, 10.5); c.stroke();
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.3; c.fillStyle = rgba('#8f7f68', 0.6); ell(c, px + Math.cos(a) * 42, 451 + Math.sin(a) * 11.5, 2.4, 1); c.fill(); }
    }
    // ---- back edge: low rope parapet with gaps at the ramp and the stair head, cargo
    const gap = (x) => Math.abs(x - 447) < 24 || Math.abs(x - 652) < 26 || x < 250 || x > 780;
    for (let x = 248; x < 790; x += 34) { if (gap(x)) continue; c.fillStyle = P.wood[2]; c.fillRect(x - 2, 297, 4, 13); c.fillStyle = P.wood[0]; c.fillRect(x - 2, 297, 4, 2); }
    c.strokeStyle = rgba('#7a5a48', 0.85); c.lineWidth = 1.1;
    for (let x = 248; x < 760; x += 34) { if (gap(x) || gap(x + 34)) continue; c.beginPath(); c.moveTo(x, 300); c.quadraticCurveTo(x + 17, 305, x + 34, 300); c.stroke(); }
    // stair-head gate: two posts, a curved lintel, chimes and a pennant cord
    for (const gx of [628, 676]) { shadow(c, gx + 3, 310, 8, 2.5, 0.3); c.fillStyle = lin(c, gx - 3, 0, gx + 3, 0, [[0, P.wood[0]], [1, P.wood[2]]]); c.fillRect(gx - 3, 262, 6, 48); c.fillStyle = P.gold; circ(c, gx, 260, 3.2); c.fill(); }
    c.strokeStyle = P.roof; c.lineWidth = 4; c.beginPath(); c.moveTo(622, 266); c.quadraticCurveTo(652, 254, 682, 266); c.stroke();
    c.strokeStyle = rgba('#ffffff', 0.4); c.lineWidth = 1; c.beginPath(); c.moveTo(624, 264.5); c.quadraticCurveTo(652, 253, 680, 264.5); c.stroke();
    chimeCluster(c, 652, 262, 0.9, ident, '#d8c27a', 4);
    bunting(c, 629, 276, 675, 276, 5, 5, [P.coral, P.cream, P.teal, P.gold], 5.5);
    shadow(c, 226, 316, 30, 5, 0.3); crate(c, 208, 316, 22, 17, P); crate(c, 226, 316, 20, 15, P); crate(c, 214, 300, 16, 12, P);
    c.strokeStyle = '#a88a60'; c.lineWidth = 2;
    for (let k = 0; k < 3; k++) { ell(c, 264, 312 - k * 1.6, 9 - k, 3); c.stroke(); }
    shadow(c, 590, 316, 22, 4, 0.3);
    for (const bx of [582, 598]) { c.fillStyle = lin(c, bx - 7, 0, bx + 7, 0, [[0, P.wood[0]], [1, P.wood[2]]]); c.fillRect(bx - 7, 298, 14, 17); c.fillStyle = '#6a6070'; c.fillRect(bx - 7, 301, 14, 1.6); c.fillRect(bx - 7, 310, 14, 1.6); }
    // ---- grass texture & flowers
    const offPath = (x, y) => !(Math.abs(y - 450) < 26 && x > 40 && x < 920);
    grass(c, R, 2600, 0, 306, W, H, ['#5d9468', '#7fb87c', '#a5d38e', '#4f8462'], -1, 0.45, offPath);
    // flower beds hug the margins (back edge and bottom corners), not the open lawn
    const flowerCols = [P.gold, '#9ad8ff', P.coral, '#ffe0f0', '#ffffff'];
    const beds = [[175, 326], [290, 330], [560, 326], [760, 330], [150, 578], [250, 586], [700, 584], [820, 576]];
    for (const [bx, by] of beds) {
      const s = 0.65 + (by - 300) / 320;
      for (let k = 0; k < 16; k++) { const x = bx + R.r(-26, 26), y = by + R.r(-5, 5); c.fillStyle = rgba(R.pick(['#5a9468', '#4a8260']), 0.9); ell(c, x, y, 3.4 * s, 1.6 * s, R.r(-0.6, 0.6)); c.fill(); }
      for (let k = 0; k < 7; k++) blossom(c, bx + R.r(-22, 22), by + R.r(-4, 3), s * 0.8, R.pick(flowerCols));
    }
    for (let i = 0; i < 6; i++) { const x = R.r(60, 900), y = R.r(340, 590); feather(c, x, y, 7 + (y - 300) / 40, R.r(-0.4, 0.4), 'rgba(255,255,255,0.7)', 1, 0.28); }
    for (let i = 0; i < 14; i++) { const x = R.r(20, 940), y = R.r(320, 590), s = 0.6 + (y - 300) / 400; c.fillStyle = rgba('#6a7a70', 0.5); ell(c, x, y, 3 * s, 1.6 * s); c.fill(); c.fillStyle = rgba('#e8efe0', 0.35); ell(c, x - 0.6 * s, y - 0.6 * s, 1.6 * s, 0.7 * s); c.fill(); }
    // ---- foreground framing
    // bottom-left: mooring bollard, rope coil, crate
    shadow(c, 40, 596, 70, 12, 0.35);
    c.fillStyle = lin(c, 6, 0, 34, 0, [[0, '#8a6448'], [0.5, '#5e4234'], [1, '#3e2c28']]); c.fillRect(6, 520, 28, 84);
    c.fillStyle = '#4a4a5a'; ell(c, 20, 520, 16, 5); c.fill(); c.fillStyle = '#7a7a8a'; ell(c, 18, 518, 10, 3); c.fill();
    c.strokeStyle = '#c8a46a'; c.lineWidth = 3;
    for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(20, 548 + k * 5, 17, 5, 0, 0.1, Math.PI - 0.1); c.stroke(); }
    c.beginPath(); c.moveTo(36, 552); c.quadraticCurveTo(70, 590, 110, 604); c.stroke();
    crate(c, -6, 604, 44, 28, P);
    for (let i = 0; i < 14; i++) tuft(c, R.r(30, 120), R.r(588, 602), 1.6, rgba('#3f7a5c', 0.9), -1);
    // bottom-right: plume grass and a cloud spilling over the island edge
    cumulus(c, R, 948, 612, 160, 60, { lit: '#ffffff', mid: '#eef4fb', sh: '#bccbe4', lx: -0.6, ly: -0.8, base: 0.2 });
    c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const bx = 916 + i * 6, h = R.r(60, 120), tx = bx - R.r(16, 30);
      c.strokeStyle = rgba(i % 2 ? '#4f8a62' : '#6aa874', 0.95); c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(bx, 600); c.quadraticCurveTo(bx - 4, 600 - h * 0.6, tx, 600 - h); c.stroke();
      feather(c, tx, 600 - h, 16, -2.2 + R.r(-0.3, 0.3), rgba('#fff8e8', 0.95), 1, 0.3);
    }
    // ---- atmosphere: warm morning light from the sun, gentle vignette
    c.save(); c.globalCompositeOperation = 'screen';
    c.fillStyle = rad(c, sx, sy, 10, sx, sy, 900, [[0, 'rgba(255,240,200,0.28)'], [0.5, 'rgba(255,236,190,0.08)'], [1, 'rgba(255,236,190,0)']]); c.fillRect(0, 0, W, H);
    c.restore();
    vignette(c, 0.22, '#1a2a48');
  }
  function skyPavilion(c, x, y, f, P) {
    // stepped plinth, eight slender columns, onion-free shallow dome with a vane finial
    c.fillStyle = f('#cdbd9e'); c.fillRect(x - 30, y - 6, 60, 6);
    c.fillStyle = f('#e2d6bc'); c.fillRect(x - 24, y - 10, 48, 5);
    glow(c, x, y - 26, 26, '#fff0b8', 0.5);
    for (let k = 0; k < 6; k++) {
      const cx = x - 20 + k * 8;
      c.fillStyle = f(k < 3 ? '#fbf6ea' : '#d8d0c4'); c.fillRect(cx - 1.4, y - 34, 2.8, 24);
    }
    c.fillStyle = f('#e8dcc4'); c.fillRect(x - 25, y - 38, 50, 5);
    c.fillStyle = lin(c, x - 24, 0, x + 24, 0, [[0, f(shade(P.roof, 0.35))], [0.5, f(P.roof)], [1, f(shade(P.roof, -0.3))]]);
    c.beginPath(); c.moveTo(x - 25, y - 38); c.quadraticCurveTo(x - 22, y - 62, x, y - 64); c.quadraticCurveTo(x + 22, y - 62, x + 25, y - 38); c.closePath(); c.fill();
    c.strokeStyle = f(rgba('#ffffff', 0.5)); c.lineWidth = 0.8;
    for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(x + k * 9, y - 38); c.quadraticCurveTo(x + k * 6, y - 56, x, y - 63); c.stroke(); }
    c.strokeStyle = f('#6a5a50'); c.lineWidth = 1.2; seg(c, x, y - 64, x, y - 80);
    c.fillStyle = f(P.gold); circ(c, x, y - 66, 2.2); c.fill();
    poly(c, [[x, y - 80], [x - 12, y - 77], [x, y - 74]]); c.fillStyle = f(P.coral); c.fill();
  }
  function windTower(c, x, base, P) {
    const top = 150;
    shadow(c, x + 6, base + 2, 40, 7, 0.35);
    // body
    c.fillStyle = lin(c, x - 24, 0, x + 24, 0, [[0, '#fffaf0'], [0.45, '#efe6d8'], [1, '#b7aeb6']]);
    poly(c, [[x - 24, base], [x - 15, top], [x + 15, top], [x + 24, base]]); c.fill();
    c.strokeStyle = 'rgba(150,130,130,0.25)'; c.lineWidth = 0.8;
    for (let y = base - 10; y > top + 4; y -= 11) { const k = (base - y) / (base - top), hw = lerp(24, 15, k); seg(c, x - hw, y, x + hw, y); }
    for (const by of [base - 36, top + 40]) {
      const k = (base - by) / (base - top), hw = lerp(24, 15, k);
      c.fillStyle = P.roof; c.fillRect(x - hw - 1, by - 3, hw * 2 + 2, 6);
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x - hw - 1, by - 3, hw * 2 + 2, 1.5);
    }
    for (const wy of [base - 70, top + 20]) {
      c.fillStyle = '#4a3c50'; c.beginPath(); c.arc(x - 2, wy - 6, 4, Math.PI, 0); c.lineTo(x + 2, wy + 4); c.lineTo(x - 6, wy + 4); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,220,140,0.85)'; c.fillRect(x - 5, wy - 4, 6, 6);
    }
    c.fillStyle = '#5a4a58'; c.beginPath(); c.arc(x - 3, base - 12, 6, Math.PI, 0); c.lineTo(x + 3, base); c.lineTo(x - 9, base); c.closePath(); c.fill();
    // rotor arm (the rotor itself turns in live)
    c.strokeStyle = '#6a5a62'; c.lineWidth = 3; seg(c, x - 14, top + 22, x - 48, top + 22);
    c.lineWidth = 1.2; seg(c, x - 14, top + 6, x - 44, top + 22);
    // gallery
    c.fillStyle = '#c9bfb4'; ell(c, x, top, 32, 6.5); c.fill();
    c.fillStyle = '#efe7da'; ell(c, x, top - 1.5, 32, 6); c.fill();
    c.strokeStyle = '#7a6a70'; c.lineWidth = 1;
    for (let k = -4; k <= 4; k++) seg(c, x + k * 7.4, top - 1 + Math.abs(k) * 0.2, x + k * 7.4, top - 10 + Math.abs(k) * 0.2);
    c.lineWidth = 1.4; c.beginPath(); c.ellipse(x, top - 10, 31, 5, 0, 0, Math.PI); c.stroke();
    // lantern room
    glow(c, x, top - 22, 40, '#ffe7a0', 0.55);
    c.fillStyle = lin(c, 0, top - 36, 0, top - 4, [[0, '#fff6d0'], [1, '#ffd27a']]); c.fillRect(x - 12, top - 36, 24, 30);
    c.strokeStyle = '#5a4a58'; c.lineWidth = 1.4;
    for (const mx of [-12, -4, 4, 12]) seg(c, x + mx, top - 36, x + mx, top - 6);
    // cap
    c.fillStyle = lin(c, x - 20, 0, x + 20, 0, [[0, shade(P.roof, 0.35)], [0.5, P.roof], [1, shade(P.roof, -0.3)]]);
    c.beginPath(); c.moveTo(x - 20, top - 35); c.quadraticCurveTo(x - 6, top - 44, x, top - 62); c.quadraticCurveTo(x + 6, top - 44, x + 20, top - 35); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 0.8;
    for (let k = -2; k <= 2; k++) seg(c, x + k * 7, top - 36, x + k * 1.2, top - 58);
    c.strokeStyle = '#6a5a50'; c.lineWidth = 1.4; seg(c, x, top - 62, x, top - 76);
    c.strokeStyle = P.gold; c.lineWidth = 1.6; ell(c, x, top - 72, 5, 2); c.stroke();
    c.fillStyle = P.gold; circ(c, x, top - 77, 2.4); c.fill();
  }
  function liveDockData(rnd) {
    const R = mkR(rnd, 6062), D = { motes: [], wisps: [], beacons: [] };
    for (let i = 0; i < 16; i++) D.motes.push({ x: R.r(0, W), y: R.r(120, 580), sp: R.r(18, 40), ph: R.r(0, TAU), s: R.r(5, 9), feather: R() < 0.5 });
    for (let i = 0; i < 7; i++) D.wisps.push({ x: R.r(0, W + 300), y: i < 4 ? R.r(236, 296) : R.r(70, 200), w: R.r(50, 120), sp: R.r(5, 12), a: R.r(0.25, 0.45) });
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; D.beacons.push([120 + Math.cos(a) * 98, 281 + Math.sin(a) * 16.5, k]); }
    return D;
  }
  let dockD = null;
  function liveDock(c, t, rnd) {
    const D = dockD || (dockD = liveDockData(rnd)), P = P0;
    for (const w of D.wisps) wisp(c, wrap(w.x - t * w.sp, 140), w.y, w.w, w.w * 0.16, '#ffffff', w.a);
    // berth beacons chase around the pad
    for (const b of D.beacons) {
      const on = 0.5 + 0.5 * Math.sin(t * 3 - b[2] * 0.8);
      c.fillStyle = rgba(b[2] % 2 ? '#ffe27a' : '#7ff0e0', 0.35 + 0.65 * on); circ(c, b[0], b[1], 2.2); c.fill();
      if (on > 0.8) glow(c, b[0], b[1], 9, '#fff6c8', 0.5 * on);
    }
    // tower rotor: six fin-sails
    const hx = 848, hy = 172, a0 = -t * 1.3;
    for (let i = 0; i < 6; i++) {
      const a = a0 + (i * TAU) / 6, ca = Math.cos(a), sa = Math.sin(a), r = 25;
      c.fillStyle = i % 2 ? P.cream : P.coral;
      c.beginPath(); c.moveTo(hx + ca * 3, hy + sa * 3);
      c.quadraticCurveTo(hx + Math.cos(a - 0.35) * r * 0.8, hy + Math.sin(a - 0.35) * r * 0.8, hx + ca * r, hy + sa * r);
      c.lineTo(hx + Math.cos(a + 0.22) * r * 0.55, hy + Math.sin(a + 0.22) * r * 0.55); c.closePath(); c.fill();
    }
    c.strokeStyle = 'rgba(90,70,80,0.6)'; c.lineWidth = 1; circ(c, hx, hy, 3.4); c.fillStyle = P.gold; c.fill(); c.stroke();
    // long streamers from the tower finial flying west
    for (let i = 0; i < 3; i++) streamer(c, 894, 80 + i * 2, 40 + i * 16, 4.5 - i, Math.PI - 0.22 - i * 0.12, t * 3 + i * 1.3, [P.teal, P.coral, P.gold][i]);
    // chimes under the gallery
    c.strokeStyle = 'rgba(80,60,70,0.7)'; c.lineWidth = 0.7;
    for (let i = 0; i < 5; i++) {
      const cx = 878 + i * 9, sw = Math.sin(t * 2.2 + i * 1.1) * 0.12, L = 12 + (i % 3) * 5;
      const ex = cx + Math.sin(sw) * L, ey = 156 + Math.cos(sw) * L;
      seg(c, cx, 152, ex, ey);
      c.strokeStyle = i % 2 ? '#d9c27a' : '#a8d8d0'; c.lineWidth = 2.2; seg(c, lerp(cx, ex, 0.45), lerp(152, ey, 0.45), ex, ey);
      c.strokeStyle = 'rgba(80,60,70,0.7)'; c.lineWidth = 0.7;
    }
    // pennants on the stair-head gate flutter
    for (let i = 1; i <= 5; i++) {
      const p = quadPt([629, 276], [652, 286], [675, 276], i / 6), fl = Math.sin(t * 4.5 + i * 0.9) * 2;
      c.fillStyle = [P.coral, P.gold, P.teal, P.cream][i % 4];
      poly(c, [[p[0] - 2.6, p[1]], [p[0] + 2.6, p[1]], [p[0] - 3 + fl, p[1] + 6]]); c.fill();
    }
    // drifting feathers and petals on the east wind
    for (const m of D.motes) {
      const x = wrap(m.x - t * m.sp, 30), y = m.y + Math.sin(t * 1.1 + m.ph) * 12, ang = Math.sin(t * 1.7 + m.ph) * 0.6;
      if (m.feather) feather(c, x, y, m.s, ang + Math.PI, 'rgba(255,255,255,0.85)', 1, 0.3);
      else { c.fillStyle = 'rgba(255,214,226,0.85)'; ell(c, x, y, m.s * 0.35, m.s * 0.18, ang); c.fill(); }
    }
    // the lighthouse lamp breathes
    glow(c, 896, 128, 26, '#fff2b0', 0.18 + 0.12 * Math.sin(t * 1.6));
  }

  // =====================================================================
  // sky_1 · 浮岛长廊 — corridor of islands at golden hour
  // =====================================================================
  const P1 = {
    sky: [[0, '#4656a2'], [0.28, '#8a82bc'], [0.55, '#dca2ac'], [0.78, '#f6c29a'], [1, '#ffe2ae']],
    hz: '#f8d2b0', sun: [330, 160],
    rock: ['#e8b896', '#b08088', '#6e5684'], grass: ['#e4d58a', '#b4ad6a', '#7c8460'], soil: '#8a6070',
    tree: { trunk: '#5e4250', leaf: ['#ecd88a', '#98a86c', '#5c6a60'] },
    teal: '#6fe0cc', coral: '#ff8f78', gold: '#ffcf6a', cream: '#fff0da', rose: '#f6a4b4', plum: '#6e4a78',
    stone: '#c49a84', stone2: '#b48a7a', grout: '#8f6a6c',
  };
  function ringPath(c, x, y, R0, r0) { c.beginPath(); c.arc(x, y, R0, 0, TAU); c.moveTo(x + r0, y); c.arc(x, y, r0, 0, TAU, true); }
  function paintCorridor(c, rnd) {
    const R = mkR(rnd, 6161), P = P1, [sx, sy] = P.sun, f25 = hazer(P.hz, 0.25), f45 = hazer(P.hz, 0.45), f65 = hazer(P.hz, 0.65);
    skyFill(c, P.sky, 312);
    cirrus(c, R, 22, 46, 150, '#ffd8c8', 0.35);
    cirrus(c, R, 10, 60, 130, '#fff0c8', 0.25, 380, 900);
    glow(c, sx, sy, 330, '#ffb070', 0.24);
    sunDisc(c, sx, sy, 25, '#fff0b8', '#ffc66a');
    // backlit cloud towers on the horizon
    const warm = (k) => ({ lit: mix('#fff0d6', P.hz, k * 0.5), mid: mix('#e8aaa6', P.hz, k), sh: mix('#9a7ea8', P.hz, k * 0.7), rim: rgba('#ffe7b0', 0.9), rimW: 0.08, lx: -0.85, ly: -0.5, base: 0.5 });
    cumulus(c, R, 140, 262, 260, 110, warm(0.35));
    cumulus(c, R, 560, 260, 280, 140, warm(0.3));
    cumulus(c, R, 830, 262, 260, 100, warm(0.4));
    cumulus(c, R, 420, 268, 160, 60, warm(0.45));
    // far islands, backlit, some seen through the ring
    const isl = (fz, extra) => Object.assign({ f: fz, grass: P.grass, rock: P.rock, soil: P.soil, tree: P.tree, lx: -1, vine: '#a89a6a' }, extra);
    island(c, R, 352, 196, 26, isl(f65, { trees: 1 }));
    island(c, R, 300, 210, 18, isl(f65, {}));
    island(c, R, 520, 118, 42, isl(f65, { trees: 1, roots: 3 }));
    island(c, R, 600, 196, 64, isl(f45, { trees: 2, roots: 5, fall: 0.2, fallLen: 70 }));
    island(c, R, 150, 222, 78, isl(f45, { trees: 2, roots: 6, huts: 1 }));
    island(c, R, 470, 228, 40, isl(f45, { trees: 1 }));
    // god rays streaming from the ring
    shafts(c, R, sx, sy, 16, -0.4, Math.PI + 0.4, 820, '#ffe0a0', 0.14, 0.012, 0.035);
    // cloud sea in warm light
    cloudSea(c, R, 236, 300, 6, {
      back: [mix('#ffe6c8', P.hz, 0.2), mix('#f0b6aa', P.hz, 0.3), mix('#b898b4', P.hz, 0.2)],
      front: ['#fff2de', '#f4c6b4', '#a68ab2'], rMin: 12, rMax: 30, lx: -0.8, ly: -0.6,
    });
    // ---- airflow bridge, far half (behind the ring)
    const far0 = [330, 162], far1 = [286, 150], far2 = [238, 138], far3 = [186, 126];
    airflow(c, [far0, far1, far2, far3], 12, 5, 0.55, P);
    // ---- 衔日环 the sun-holding ring on its pedestal isle
    const rx = 330, ry = 160, RO = 88, RI = 60;
    island(c, R, rx, 244, 180, isl(f25, { d: 0.42, roots: 14, vine: '#b0a060', fall: 0.66, fallLen: 64, trees: 0 }));
    for (let i = 0; i < 9; i++) puff(c, rx - 110 + i * 27 + R.r(-6, 6), 292 + R.r(-4, 4), R.r(14, 22), -0.8, -0.6, '#fff0dc', '#f2c2b2', '#a68ab2'); // cloud cradling the pedestal
    shadow(c, rx, 244, 72, 8, 0.25);
    for (const [bx, s] of [[262, 0.9], [404, 0.75]]) windTree(c, R, bx, 244, s, Object.assign({}, P.tree));
    c.fillStyle = rgba('#fff0c8', 0.8); ringPath(c, rx - 1.5, ry - 1, RO + 2.5, RI - 2.5); c.fill('evenodd'); // backlit rim
    c.fillStyle = lin(c, rx - RO, ry - RO, rx + RO, ry + RO, [[0, '#9a6a7c'], [0.5, '#6e4c6e'], [1, '#432f5c']]);
    ringPath(c, rx, ry, RO, RI); c.fill('evenodd');
    c.save(); ringPath(c, rx, ry, RO, RI); c.clip('evenodd');
    for (let k = 0; k < 9; k++) { // wind-carved grooves following the ring
      const rr = lerp(RI + 3, RO - 3, k / 8), a0 = R.r(-0.4, 0.6), a1 = a0 + R.r(1.4, 3.6);
      c.strokeStyle = k % 2 ? 'rgba(70,46,80,0.35)' : 'rgba(255,214,190,0.28)'; c.lineWidth = R.r(1, 2.4);
      c.beginPath(); c.arc(rx, ry, rr, a0 + Math.PI, a1 + Math.PI); c.stroke();
      c.beginPath(); c.arc(rx, ry, rr, a0 + 0.3, a1 * 0.6 + 0.3); c.stroke();
    }
    c.fillStyle = rad(c, rx, ry, RI, rx, ry, RO, [[0, 'rgba(255,210,150,0.55)'], [0.1, 'rgba(255,180,140,0.16)'], [0.32, 'rgba(255,180,140,0)']]);
    c.fillRect(rx - RO, ry - RO, RO * 2, RO * 2); // light wrapping the inner edge
    for (let k = 0; k < 14; k++) { // wind pockets
      const a = R.r(0, TAU), rr = R.r(RI + 6, RO - 6), px = rx + Math.cos(a) * rr, py = ry + Math.sin(a) * rr, s = R.r(1.5, 4);
      c.fillStyle = 'rgba(60,40,70,0.45)'; ell(c, px, py, s, s * 0.7, a); c.fill();
      c.fillStyle = 'rgba(255,220,190,0.35)'; ell(c, px - s * 0.3, py - s * 0.4, s * 0.5, s * 0.3, a); c.fill();
    }
    c.restore();
    c.strokeStyle = rgba('#ffe6b8', 0.95); c.lineWidth = 2; circ(c, rx, ry, RI); c.stroke();
    c.strokeStyle = rgba('#ffe0b0', 0.55); c.lineWidth = 1.5; c.beginPath(); c.arc(rx, ry, RO, Math.PI * 0.95, Math.PI * 1.75); c.stroke();
    // moss cap and a tiny tree on top of the ring
    c.fillStyle = '#b8a860'; c.beginPath(); c.arc(rx, ry, RO + 1.5, Math.PI * 1.25, Math.PI * 1.75); c.arc(rx, ry, RO - 7, Math.PI * 1.72, Math.PI * 1.28, true); c.closePath(); c.fill();
    c.fillStyle = '#e0cf80'; c.beginPath(); c.arc(rx, ry, RO + 1.5, Math.PI * 1.3, Math.PI * 1.55); c.arc(rx, ry, RO - 2, Math.PI * 1.55, Math.PI * 1.3, true); c.closePath(); c.fill();
    for (let k = 0; k < 7; k++) { const a = Math.PI * (1.3 + k * 0.06), px = rx + Math.cos(a) * (RO - 1), py = ry + Math.sin(a) * (RO - 1); tuft(c, px, py, 0.9, '#c8b86a', -1); }
    // chimes hanging inside the ring on long cords (silhouetted against the sun)
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.34, ax = rx + Math.cos(a) * RI, ay = ry + Math.sin(a) * RI, L = 22 + (i % 3) * 9;
      c.strokeStyle = 'rgba(80,50,70,0.8)'; c.lineWidth = 0.7; seg(c, ax, ay, ax, ay + L);
      chimeCluster(c, ax, ay + L, 0.8, ident, '#5a4058', 3);
    }
    // ---- right: the colonnade island (长廊)
    island(c, R, 800, 236, 400, isl(ident, { d: 0.34, roots: 18, vine: '#b0a060', fall: -0.88, fallLen: 64, rootLen: 0.8 }));
    colonnade(c, R, P);
    // ---- airflow bridge, near half (in front of the ring), from the colonnade island
    airflow(c, [[652, 226], [560, 140], [420, 190], [330, 162]], 24, 12, 1.15, P);
    // ---- the walkable terrace (the corridor floor)
    const edge = [];
    for (let x = -20; x <= W + 20; x += 16) edge.push([x, 301 + Math.sin(x * 0.009 + 2) * 2]);
    c.beginPath(); c.moveTo(-20, H + 10); for (const p of edge) c.lineTo(p[0], p[1]); c.lineTo(W + 20, H + 10); c.closePath();
    c.fillStyle = lin(c, 0, 298, 0, H, [[0, '#d6ae92'], [0.3, '#c29a84'], [1, '#9a7478']]); c.fill();
    flagFloor(c, R, P);
    c.strokeStyle = rgba('#ffe8c8', 0.7); c.lineWidth = 2; c.beginPath(); edge.forEach((p, i) => (i ? c.lineTo(p[0], p[1] + 0.5) : c.moveTo(p[0], p[1] + 0.5))); c.stroke();
    // the corridor runner: an inlaid band of darker stone with wind-diamonds, portal to portal
    const run = [[60, 452, 30], [240, 448, 28], [480, 454, 30], [720, 448, 28], [900, 452, 30]];
    c.fillStyle = rgba('#8a5e6a', 0.32); bandPath(c, run); c.fill();
    c.strokeStyle = rgba('#f6d8b8', 0.35); c.lineWidth = 1.2;
    { const sd = bandSides(run); for (const side of [sd.L, sd.R]) { smooth(c, side, false); c.stroke(); } }
    for (let x = 110; x < 860; x += 46) {
      const y = 452 + Math.sin(x * 0.012) * 2;
      c.fillStyle = rgba(P.teal, 0.28); poly(c, [[x, y - 5], [x + 9, y], [x, y + 5], [x - 9, y]]); c.fill();
      c.fillStyle = rgba('#ffe8c8', 0.25); poly(c, [[x, y - 5], [x + 9, y], [x, y]]); c.fill();
    }
    // sun-warmed worn path along the corridor and toward each portal
    c.save(); c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 14; i++) { const k = i / 13; shadow(c, lerp(80, 880, k), 452 + Math.sin(k * 6) * 12, 90, 22, 0.1, '#ffe0b8'); }
    c.restore();
    // golden grass at the margins and in seams
    const margin = (x, y) => y > 566 || x < 96 || x > 864 || y < 318;
    grass(c, R, 1800, 0, 304, W, H, ['#d8c878', '#b8a862', '#e8dc98', '#9a8a5a'], -1, 0.55, margin);
    for (let i = 0; i < 40; i++) { // tufts only where the slabs have worn away (margins and back edge)
      const x = R() < 0.5 ? R.r(0, 110) : R.r(850, W), y = R.r(320, 596);
      tuft(c, x, y, 0.5 + (y - 300) / 260, rgba(R.pick(['#c8b86a', '#a89858']), 0.85), -1);
    }
    for (let i = 0; i < 26; i++) { const x = R.r(140, 820), y = R.r(306, 318); tuft(c, x, y, 0.55, rgba(R.pick(['#c8b86a', '#a89858']), 0.85), -1); }
    for (let i = 0; i < 8; i++) {
      const cx = R() < 0.5 ? R.r(130, 300) : R.r(620, 820), cy = R.r(310, 320), col = R.pick(['#fff0da', P.rose, P.gold]);
      for (let k = 0; k < 4; k++) blossom(c, cx + R.r(-10, 10), cy + R.r(-2, 2), 0.7, col);
    }
    // back edge balustrade: short columns, a rail, gaps where it has crumbled
    for (let x = 140; x < 820; x += 30) {
      const broken = (x > 300 && x < 380) || (x > 560 && x < 610);
      if (broken) { c.fillStyle = '#b8907e'; ell(c, x, 304, 8, 2.6); c.fill(); continue; }
      shadow(c, x + 4, 306, 10, 3, 0.25);
      c.fillStyle = lin(c, x - 4, 0, x + 4, 0, [[0, '#a87e7c'], [0.6, '#e4c0a2'], [1, '#f6dcbc']]); c.fillRect(x - 3.5, 286, 7, 18);
      c.fillStyle = '#f0d4b4'; c.fillRect(x - 5, 284, 10, 3); c.fillRect(x - 5, 302, 10, 3);
    }
    c.fillStyle = '#e8c8aa';
    for (const s of [[136, 300], [384, 556], [614, 822]]) { c.fillRect(s[0], 281, s[1] - s[0], 4); c.fillStyle = 'rgba(120,80,90,0.35)'; c.fillRect(s[0], 284.5, s[1] - s[0], 1.2); c.fillStyle = '#e8c8aa'; }
    // a wind harp: strings stretched in a curved frame, singing in the east wind
    c.strokeStyle = '#6e4c5a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(452, 306); c.quadraticCurveTo(446, 280, 470, 276); c.lineTo(520, 276); c.quadraticCurveTo(536, 284, 532, 306); c.stroke();
    c.strokeStyle = 'rgba(255,240,210,0.75)'; c.lineWidth = 0.6; for (let k = 0; k < 9; k++) seg(c, 462 + k * 7.5, 278, 458 + k * 8.4, 305);
    c.fillStyle = P.gold; circ(c, 470, 276, 2); c.fill(); circ(c, 520, 276, 2); c.fill();
    // fallen drum, low urns, dropped feathers
    shadow(c, 340, 318, 26, 5, 0.3);
    c.fillStyle = '#d8b294'; ell(c, 330, 312, 9, 6); c.fill(); c.fillStyle = lin(c, 0, 306, 0, 318, [[0, '#e6c4a6'], [1, '#a88078']]); c.fillRect(330, 306, 22, 12); c.fillStyle = '#c8a28a'; ell(c, 352, 312, 4, 6); c.fill();
    for (const ux of [592, 606]) { shadow(c, ux + 2, 314, 8, 2.5, 0.3); c.fillStyle = lin(c, ux - 6, 0, ux + 6, 0, [[0, '#e8a07a'], [1, '#9a5a60']]); ell(c, ux, 306, 6, 8); c.fill(); c.fillStyle = '#7a4a58'; ell(c, ux, 298.5, 3.5, 1.4); c.fill(); }
    for (let i = 0; i < 8; i++) { const x = R.r(80, 880), y = R.r(330, 590); feather(c, x, y, 7 + (y - 300) / 36, R.r(-0.5, 0.5), 'rgba(255,244,230,0.85)', 1, 0.28); }
    // portal pads: round worn mosaics
    for (const px of [70, 890]) {
      c.fillStyle = P.grout; ell(c, px, 452, 50, 15); c.fill();
      c.fillStyle = '#dcb898'; ell(c, px, 451, 46, 13); c.fill();
      c.strokeStyle = rgba('#7fe0cc', 0.55); c.lineWidth = 1.5; ell(c, px, 451, 36, 10); c.stroke();
      c.strokeStyle = rgba('#a07878', 0.5); c.lineWidth = 1; ell(c, px, 451, 24, 6.6); c.stroke();
    }
    // long low-sun shadows cast toward the viewer by the balustrade
    c.save(); c.globalAlpha = 0.08; c.fillStyle = '#4a2c50';
    for (let x = 140; x < 820; x += 30) { if ((x > 300 && x < 380) || (x > 560 && x < 610)) continue; poly(c, [[x - 3, 305], [x + 4, 305], [x + 4 + (x - sx) * 0.07, 340], [x - 6 + (x - sx) * 0.07, 340]]); c.fill(); }
    c.restore();
    // ---- foreground: column at the left edge, fallen drum, blossom shrub on the right
    c.fillStyle = lin(c, -4, 0, 34, 0, [[0, '#6e4c62'], [0.55, '#b88a86'], [1, '#e2b898']]); c.fillRect(-4, 330, 36, 280);
    c.strokeStyle = 'rgba(80,50,70,0.35)'; c.lineWidth = 1.2; for (const fx of [4, 12, 20]) seg(c, fx, 336, fx, 600);
    c.fillStyle = '#e8c4a4'; c.fillRect(-8, 318, 46, 12); c.fillStyle = '#c49a8a'; c.fillRect(-8, 328, 46, 4);
    c.fillStyle = '#d8b090'; poly(c, [[-8, 318], [40, 318], [34, 308], [22, 312], [10, 304], [-2, 310]]); c.fill();
    for (let i = 0; i < 10; i++) { c.strokeStyle = rgba('#8a9a5a', 0.9); c.lineWidth = 1.4; const y = R.r(340, 520); c.beginPath(); c.moveTo(32, y); c.quadraticCurveTo(40, y + 8, 36, y + R.r(14, 26)); c.stroke(); c.fillStyle = '#a8b46a'; ell(c, 37, y + 12, 3, 1.6, 0.8); c.fill(); }
    // fallen column drum lying at the bottom-left
    shadow(c, 60, 600, 96, 12, 0.4);
    c.fillStyle = lin(c, 0, 552, 0, 604, [[0, '#f0caa8'], [0.35, '#d4a88e'], [1, '#7a5468']]); c.fillRect(-10, 554, 100, 50);
    c.strokeStyle = 'rgba(110,70,90,0.35)'; c.lineWidth = 1.2; for (const fy of [564, 574, 586, 596]) seg(c, -10, fy, 90, fy);
    c.strokeStyle = 'rgba(255,236,214,0.45)'; c.lineWidth = 1; seg(c, -10, 558, 90, 558);
    c.fillStyle = lin(c, 78, 0, 104, 0, [[0, '#e8c0a0'], [1, '#c4987e']]); ell(c, 90, 579, 13, 25); c.fill();
    c.strokeStyle = 'rgba(110,70,90,0.45)'; c.lineWidth = 1; ell(c, 90, 579, 8.5, 16.5); c.stroke(); ell(c, 90, 579, 3.5, 7); c.stroke();
    c.strokeStyle = 'rgba(90,60,70,0.4)'; c.beginPath(); c.moveTo(40, 554); c.lineTo(46, 566); c.lineTo(42, 578); c.stroke();
    for (let i = 0; i < 18; i++) { const x = R.r(-6, 86); c.fillStyle = rgba(R.pick(['#a8a85a', '#c8be6a', '#8a8a52']), 0.95); ell(c, x, 555 + R.r(-2, 1), R.r(3, 7), R.r(1.5, 2.6)); c.fill(); }
    for (let i = 0; i < 10; i++) tuft(c, R.r(0, 110), R.r(594, 604), 1.7, rgba('#c8b46a', 0.95), -1);
    // bottom-right: cloud spilling over the edge and a flowering wind-shrub
    cumulus(c, R, 950, 618, 170, 62, { lit: '#fff2de', mid: '#f6cabc', sh: '#b090b8', lx: -0.8, ly: -0.6, base: 0.2 });
    shrub(c, R, 940, 602, 96, 100, ['#5a4a62', '#7a6a6a', '#9a8a6c', '#c0ae74'], [P.rose, '#ffd6e0', P.cream, '#ffb0c4']);
    // ---- atmosphere: warm wash from the sun, lavender shade at the bottom, vignette
    c.save(); c.globalCompositeOperation = 'screen';
    c.fillStyle = rad(c, sx, sy, 10, sx, sy, 900, [[0, 'rgba(255,214,150,0.16)'], [0.45, 'rgba(255,200,140,0.07)'], [1, 'rgba(255,200,140,0)']]); c.fillRect(0, 0, W, H);
    c.restore();
    c.fillStyle = lin(c, 0, 480, 0, H, [[0, 'rgba(90,60,120,0)'], [1, 'rgba(90,60,120,0.18)']]); c.fillRect(0, 480, W, 120);
    vignette(c, 0.24, '#3a2040');
  }
  // Glowing airflow ribbon along a cubic, tapering from w0 to w1.
  function airflow(c, P4, w0, w1, a, P) {
    const N = 40, pts = [];
    for (let i = 0; i <= N; i++) pts.push(cubPt(P4[0], P4[1], P4[2], P4[3], i / N));
    const side = (sgn, scale) => pts.map((p, i) => {
      const q = pts[Math.min(N, i + 1)], o = pts[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1;
      const w = lerp(w0, w1, i / N) * scale * (0.85 + 0.15 * Math.sin(i * 0.7));
      return [p[0] - (dy / l) * w * sgn * 0.5, p[1] + (dx / l) * w * sgn * 0.5];
    });
    c.save();
    c.globalCompositeOperation = 'screen';
    for (const [sc, al] of [[2.2, 0.12], [1, 0.32]]) {
      const L = side(1, sc), Rr = side(-1, sc);
      c.fillStyle = lin(c, P4[0][0], P4[0][1], P4[3][0], P4[3][1], [[0, rgba(P.teal, al * a)], [0.6, rgba('#e8fff6', al * a)], [1, rgba(P.teal, al * a * 0.7)]]);
      c.beginPath(); L.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); for (let i = Rr.length - 1; i >= 0; i--) c.lineTo(Rr[i][0], Rr[i][1]); c.closePath(); c.fill();
    }
    c.lineCap = 'round';
    for (const k of [-0.3, 0, 0.3]) {
      const L = side(1, k * 2 || 0.001);
      c.strokeStyle = rgba('#ffffff', (k ? 0.3 : 0.55) * a); c.lineWidth = k ? 0.8 : 1.4;
      c.beginPath(); L.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
    }
    c.restore();
  }
  function colonnade(c, R, P) {
    // arcade running along the island top from x 616 to 980, slight rise to the right
    const y0 = 234, x0 = 622, n = 9, step = 40;
    c.fillStyle = '#c8a07a'; poly(c, [[x0 - 10, y0 + 2], [x0 + n * step + 40, y0 - 4], [x0 + n * step + 40, y0 + 6], [x0 - 10, y0 + 8]]); c.fill();
    for (let i = 0; i <= n; i++) {
      const x = x0 + i * step, base = y0 - i * 0.6, hgt = 46 + i * 0.6;
      c.fillStyle = lin(c, x - 4, 0, x + 4, 0, [[0, '#fff0d8'], [0.5, '#e6c0a0'], [1, '#a07a80']]); c.fillRect(x - 3.5, base - hgt, 7, hgt);
      c.fillStyle = '#f6dcbc'; c.fillRect(x - 5, base - hgt - 2, 10, 3);
      if (i < n) {
        c.strokeStyle = '#ecd0b0'; c.lineWidth = 5;
        c.beginPath(); c.arc(x + step / 2, base - hgt + 2, step / 2 - 3, Math.PI, 0); c.stroke();
        c.strokeStyle = 'rgba(120,80,90,0.5)'; c.lineWidth = 1; c.beginPath(); c.arc(x + step / 2, base - hgt + 2, step / 2 - 5.5, Math.PI, 0); c.stroke();
        // the shaded inner wall seen through the arch, a hanging lantern or banner
        c.fillStyle = 'rgba(110,70,100,0.25)'; c.fillRect(x + 4, base - hgt + 2, step - 8, hgt - 2);
        if (i % 3 === 1) { c.fillStyle = [P.teal, P.coral, P.gold][i % 3 === 1 ? (i / 3) % 3 | 0 : 0]; poly(c, [[x + 14, base - hgt + 6], [x + 26, base - hgt + 6], [x + 26, base - 16], [x + 20, base - 20], [x + 14, base - 16]]); c.fill(); }
        else { c.strokeStyle = 'rgba(80,50,60,0.7)'; c.lineWidth = 0.6; seg(c, x + 20, base - hgt + 4, x + 20, base - hgt + 14); glow(c, x + 20, base - hgt + 18, 9, '#ffe0a0', 0.6); c.fillStyle = '#ffe8b0'; ell(c, x + 20, base - hgt + 18, 2.6, 3.4); c.fill(); }
      }
    }
    // tiled roof
    const rTop = y0 - 46 - 10;
    c.fillStyle = lin(c, 0, rTop - 12, 0, rTop + 6, [[0, '#4fb8a8'], [1, '#2f7a7a']]);
    poly(c, [[x0 - 16, rTop + 6], [x0 + n * step + 50, rTop + 2 - n * 1.2], [x0 + n * step + 50, rTop - 14 - n * 1.2], [x0 - 4, rTop - 10]]); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 0.8;
    for (let k = 0; k < 28; k++) { const x = x0 - 8 + k * 14; seg(c, x, rTop + 5 - k * 0.4, x + 4, rTop - 9 - k * 0.4); }
    c.fillStyle = '#ffe2a8'; poly(c, [[x0 - 16, rTop + 6], [x0 + n * step + 50, rTop + 2 - n * 1.2], [x0 + n * step + 50, rTop + 4 - n * 1.2], [x0 - 16, rTop + 8]]); c.fill();
    // kite anchors on the roof ridge (kites fly in live)
    c.strokeStyle = '#5a4050'; c.lineWidth = 1.4; seg(c, 700, rTop - 9, 700, rTop - 24); seg(c, 820, rTop - 12, 820, rTop - 27);
    // wind-bent trees behind the arcade
    for (const tx of [660, 742, 868, 930]) windTree(c, R, tx, y0 - 50, 0.75, Object.assign({}, P.tree));
  }
  function flagFloor(c, R, P) {
    const vpx = 500, hy = 236, F = H - hy, ZS = 0.5;
    const yOf = (z) => hy + F / z, xOf = (xg, z) => vpx + xg * (F / z) * 0.36;
    const rows = [];
    for (let z = 1; yOf(z) > 302; z += ZS * Math.min(1.6, z * 0.5)) rows.push(z);
    rows.push(F / (302 - hy));
    c.save(); c.lineJoin = 'round';
    for (let r = 0; r < rows.length - 1; r++) {
      const zn = rows[r], zf = rows[r + 1], off = (r % 2) * 0.5, slabW = 1.05;
      const span = (W / 2 + 80) / ((F / zf) * 0.36);
      for (let j = Math.floor(-span / slabW) - 1; j <= Math.ceil(span / slabW); j++) {
        const a = (j + off) * slabW, b = a + slabW, g = 0.035;
        const pts = [[xOf(a + g, zn), yOf(zn) - 0.8], [xOf(b - g, zn), yOf(zn) - 0.8], [xOf(b - g, zf), yOf(zf) + 0.6], [xOf(a + g, zf), yOf(zf) + 0.6]];
        if (pts[1][0] < -40 || pts[0][0] > W + 40) continue;
        const jit = R.r(-0.06, 0.06), col = mix(R() < 0.5 ? P.stone : P.stone2, jit > 0 ? '#ffe6cc' : '#6a4a60', Math.abs(jit));
        c.fillStyle = col; poly(c, pts); c.fill();
        c.fillStyle = 'rgba(255,236,214,0.12)'; poly(c, [pts[3], pts[2], [lerp(pts[2][0], pts[1][0], 0.25), lerp(pts[2][1], pts[1][1], 0.25)], [lerp(pts[3][0], pts[0][0], 0.25), lerp(pts[3][1], pts[0][1], 0.25)]]); c.fill();
        if (R() < 0.12) { // a crack
          c.strokeStyle = 'rgba(100,66,80,0.35)'; c.lineWidth = 0.8;
          const p = [lerp(pts[0][0], pts[2][0], R.r(0.2, 0.8)), lerp(pts[0][1], pts[2][1], 0.5)];
          c.beginPath(); c.moveTo(p[0] - 6, p[1] - 1); c.lineTo(p[0], p[1] + 1); c.lineTo(p[0] + 7, p[1] - 0.5); c.stroke();
        }
      }
    }
    // wind-ripple erosion marks on the slabs
    c.strokeStyle = 'rgba(255,230,200,0.18)'; c.lineWidth = 1;
    for (let i = 0; i < 60; i++) {
      const x = R.r(0, W), y = R.r(320, 590), s = 0.5 + (y - 300) / 300, l = R.r(10, 26) * s;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - l * 0.5, y - 2.5 * s, x - l, y); c.stroke();
    }
    c.restore();
  }
  function liveCorridorData(rnd) {
    const R = mkR(rnd, 6162), D = { motes: [], wisps: [], flow: [] };
    for (let i = 0; i < 20; i++) D.motes.push({ x: R.r(0, W), y: R.r(120, 590), sp: R.r(16, 36), ph: R.r(0, TAU), s: R.r(4, 8), k: R.i(0, 2) });
    for (let i = 0; i < 6; i++) D.wisps.push({ x: R.r(0, W + 300), y: i < 4 ? R.r(240, 298) : R.r(60, 160), w: R.r(50, 120), sp: R.r(5, 11), a: R.r(0.2, 0.4) });
    for (let i = 0; i < 22; i++) D.flow.push({ ph: R(), sp: R.r(0.05, 0.09), off: R.r(-0.35, 0.35), len: R.r(0.02, 0.05) });
    return D;
  }
  let corrD = null;
  function liveCorridor(c, t, rnd) {
    const D = corrD || (corrD = liveCorridorData(rnd)), P = P1;
    for (const w of D.wisps) wisp(c, wrap(w.x - t * w.sp, 140), w.y, w.w, w.w * 0.15, '#fff0e0', w.a);
    // the sun shimmers inside the ring
    glow(c, 330, 160, 46, '#fff2c8', 0.22 + 0.08 * Math.sin(t * 1.3));
    // streamers tied to the ring's upper-left shoulder, flying west
    for (let i = 0; i < 3; i++) { const a = Math.PI * (1.08 + i * 0.07), px = 330 + Math.cos(a) * 88, py = 160 + Math.sin(a) * 88; streamer(c, px, py, 30 + i * 8, 4, Math.PI - 0.5 + i * 0.25, t * 3 + i * 1.7, [P.teal, P.gold, P.rose][i]); }
    // airflow streaks running along the bridge from the colonnade into the ring
    const B = [[652, 226], [560, 140], [420, 190], [330, 162]];
    c.lineCap = 'round';
    for (const s of D.flow) {
      const k = (s.ph + t * s.sp) % 1, k2 = Math.min(1, k + s.len), p = cubPt(B[0], B[1], B[2], B[3], k), q = cubPt(B[0], B[1], B[2], B[3], k2);
      const w = lerp(24, 12, k), dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, ox = (-dy / l) * w * s.off, oy = (dx / l) * w * s.off;
      c.strokeStyle = rgba('#ffffff', 0.7 * Math.sin(k * Math.PI)); c.lineWidth = 1.6;
      seg(c, p[0] + ox, p[1] + oy, q[0] + ox, q[1] + oy);
    }
    // kites tethered to the colonnade roof, flying west
    const kites = [[700, 154, 548, 96, P.coral, 0], [820, 151, 640, 70, P.teal, 1.7], [700, 154, 600, 128, P.gold, 3.1]];
    for (const k of kites) {
      const kx = k[2] + Math.sin(t * 0.7 + k[5]) * 10, ky = k[3] + Math.sin(t * 1.1 + k[5]) * 6, rot = Math.sin(t * 0.9 + k[5]) * 0.15 - 0.3;
      c.strokeStyle = 'rgba(90,60,70,0.55)'; c.lineWidth = 0.6;
      c.beginPath(); c.moveTo(k[0], k[1]); c.quadraticCurveTo((k[0] + kx) / 2, (k[1] + ky) / 2 + 26, kx, ky + 8); c.stroke();
      c.save(); c.translate(kx, ky); c.rotate(rot);
      c.fillStyle = k[4]; poly(c, [[0, -10], [7, 0], [0, 12], [-7, 0]]); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.45)'; poly(c, [[0, -10], [7, 0], [0, 0]]); c.fill();
      c.restore();
      c.strokeStyle = rgba(k[4], 0.85); c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(kx, ky + 11);
      for (let s = 1; s <= 4; s++) c.lineTo(kx + s * 7, ky + 11 + s * 4 + Math.sin(t * 4 + s + k[5]) * 3);
      c.stroke();
    }
    // chimes in the ring sway a little (glints)
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.34, ax = 330 + Math.cos(a) * 60, ay = 160 + Math.sin(a) * 60 + 22 + (i % 3) * 9;
      const g = Math.max(0, Math.sin(t * 2.3 + i * 1.9)); if (g > 0.6) sparkle(c, ax + Math.sin(t * 2 + i) * 1.5, ay + 6, 4 * g, '#fff6d0', g);
    }
    // the arcade banners and petals on the wind
    for (const m of D.motes) {
      const x = wrap(m.x - t * m.sp, 30), y = m.y + Math.sin(t * 1.2 + m.ph) * 12, ang = t * 2 + m.ph;
      if (m.k === 0) feather(c, x, y, m.s, Math.PI + Math.sin(ang) * 0.5, 'rgba(255,246,232,0.85)', 1, 0.3);
      else { c.fillStyle = m.k === 1 ? 'rgba(255,190,205,0.9)' : 'rgba(255,226,150,0.9)'; ell(c, x, y, m.s * 0.4, m.s * 0.2, ang); c.fill(); }
    }
    // streamers on the left column flutter
    for (let i = 0; i < 2; i++) streamer(c, 30, 340 + i * 8, 34 + i * 10, 4, Math.PI * 0.06 + 0.2, t * 3.4 + i, [P.teal, P.rose][i]);
  }

  // =====================================================================
  // sky_2 · 苍穹之巅 — the guardian's summit at night
  // =====================================================================
  const P2 = {
    sky: [[0, '#060a24'], [0.32, '#111b4c'], [0.62, '#253e80'], [0.86, '#3f78a4'], [1, '#78c6c2']],
    hz: '#5e9ab8', eye: [720, 168],
    rock: ['#7a8ac0', '#4a5688', '#262c58'], grass: ['#6aa8a0', '#3f7a80', '#2a5464'], soil: '#30365e',
    tree: { trunk: '#2a2c50', leaf: ['#7ab8b0', '#3f7a80', '#244a5c'] },
    teal: '#7ff0e0', mint: '#a8ffe8', gold: '#ffe08a', lilac: '#b8a0ff', cream: '#eaf2ff',
  };
  function paintSummit(c, rnd) {
    const R = mkR(rnd, 6261), P = P2, [ex, ey] = P.eye, f40 = hazer(P.hz, 0.4), f60 = hazer(P.hz, 0.6);
    skyFill(c, P.sky, 312);
    stars(c, R, 520, 40, 280, 300);
    // a faint river of stars crossing the sky
    c.save(); c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 90; i++) { const k = R(), x = lerp(-40, 560, k), y = lerp(250, 40, k) + R.r(-30, 30); wisp(c, x, y, R.r(20, 50), R.r(6, 14), i % 3 ? '#4a5aa8' : '#7a6ac0', 0.08); }
    c.restore();
    stars(c, R, 160, 60, 220, 300);
    // moons
    glow(c, 246, 126, 140, '#aac8ff', 0.18);
    c.fillStyle = radC(c, 238, 118, 34, [[0, '#ffffff'], [0.7, '#e4ecff'], [1, '#bccbf0']]); circ(c, 246, 126, 32); c.fill();
    c.fillStyle = 'rgba(140,150,200,0.32)';
    for (const m of [[236, 116, 6], [258, 132, 4.5], [244, 142, 3], [254, 110, 2.5], [232, 134, 2]]) { circ(c, m[0], m[1], m[2]); c.fill(); }
    c.fillStyle = rad(c, 262, 138, 4, 246, 126, 32, [[0, 'rgba(20,30,80,0)'], [0.7, 'rgba(20,30,80,0)'], [1, 'rgba(20,30,80,0.25)']]); circ(c, 246, 126, 32); c.fill();
    c.strokeStyle = 'rgba(160,240,230,0.55)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(246, 126, 56, 9, -0.28, 0.05 * Math.PI, 0.95 * Math.PI, true); c.stroke();
    glow(c, 402, 74, 22, P.lilac, 0.3); c.fillStyle = radC(c, 400, 72, 9, [[0, '#f0e8ff'], [1, '#a890e8']]); circ(c, 402, 74, 8); c.fill();
    // the cloud vortex (苍穹之眼) — three spiral arms of moonlit cloud in a tilted disc, bright leading edges
    const tilt = 0.4, arms = 3, rOf = (k) => 34 + Math.pow(k, 1.15) * 320;
    const vpuffs = [];
    for (let a = 0; a < arms; a++) for (let s = 0; s < 150; s++) {
      const k = s / 149, th = (a * TAU) / arms + k * 4.8, r = rOf(k) + R.r(-6, 6) * (0.4 + k);
      vpuffs.push([ex + Math.cos(th) * r, ey + Math.sin(th) * r * tilt + R.r(-3, 3), r, th, (7 + 24 * k) * R.r(0.75, 1.2)]);
    }
    vpuffs.sort((p, q) => q[2] - p[2]);
    for (const p of vpuffs) {
      if (p[1] > 300 || p[1] < 20) continue;
      const k = clamp01(p[2] / 360), col = mix('#cfeefa', '#36447e', Math.pow(k, 0.75)), lit = mix('#ffffff', '#7686c0', k);
      c.save(); c.translate(p[0], p[1]); c.rotate(Math.atan2(Math.cos(p[3]) * tilt, -Math.sin(p[3])));
      c.fillStyle = rad(c, 0, -p[4] * 0.3, 1, 0, 0, p[4] * 1.1, [[0, rgba(lit, 0.6 * (1 - k * 0.45))], [0.55, rgba(col, 0.42 * (1 - k * 0.35))], [1, rgba(col, 0)]]);
      ell(c, 0, 0, p[4] * 2.1, p[4] * 0.6); c.fill();
      c.restore();
    }
    c.lineCap = 'round';
    for (let a = 0; a < arms; a++) { // moonlit leading edge of each arm
      c.beginPath();
      for (let s = 0; s <= 80; s++) { const k = s / 80, th = (a * TAU) / arms + k * 4.8 - 0.06, r = rOf(k) - (7 + 24 * k) * 0.35, px = ex + Math.cos(th) * r, py = ey + Math.sin(th) * r * tilt; s ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.strokeStyle = 'rgba(225,245,255,0.28)'; c.lineWidth = 2; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 5; c.stroke();
    }
    glow(c, ex, ey, 120, '#7ff0e0', 0.28);
    glow(c, ex, ey, 48, '#e8fffa', 0.7);
    c.fillStyle = rgba('#ffffff', 0.85); ell(c, ex, ey, 18, 7); c.fill();
    // light column from the eye down to the dais
    c.save(); c.globalCompositeOperation = 'screen';
    c.fillStyle = lin(c, 0, ey, 0, 470, [[0, 'rgba(160,255,240,0.24)'], [0.7, 'rgba(160,255,240,0.1)'], [1, 'rgba(160,255,240,0)']]);
    poly(c, [[ex - 14, ey], [ex + 14, ey], [ex + 120, 470], [ex - 120, 470]]); c.fill();
    c.restore();
    // far cloud sea far below, with distant islands and their lights
    cloudSea(c, R, 262, 304, 5, {
      back: [mix('#a8c4e8', P.hz, 0.4), mix('#5a70a8', P.hz, 0.4), mix('#36437a', P.hz, 0.3)],
      front: ['#b8d0f0', '#6878b4', '#323a72'], rMin: 9, rMax: 22, lx: -0.7, ly: -0.7,
    });
    const isl = (fz, extra) => Object.assign({ f: fz, grass: P.grass, rock: P.rock, soil: P.soil, tree: P.tree, lx: -1 }, extra);
    island(c, R, 452, 262, 44, isl(f60, { trees: 1 }));
    island(c, R, 526, 252, 26, isl(f60, {}));
    island(c, R, 352, 270, 60, isl(f40, { trees: 1, huts: 1, hut: { wall: '#9aa8d0', roof: '#3f7a80', trim: '#ffe08a' } }));
    glow(c, 346, 262, 10, '#ffe6a0', 0.6); glow(c, 452, 258, 6, '#ffe6a0', 0.5);
    // the summit's back silhouette: crown rocks rising behind the dais
    c.fillStyle = lin(c, 0, 240, 0, 310, [[0, '#3a4680'], [1, '#2a3264']]);
    smooth(c, [[470, 312], [520, 292], [580, 282], [650, 290], [720, 296], [800, 286], [870, 276], [940, 270], [990, 280], [990, 312]], true); c.fill();
    // 羽冠石阵: feather-shaped monoliths framing the guardian
    const stones = [[548, 306, 74, -0.2], [600, 300, 120, -0.12], [652, 296, 158, -0.05], [790, 296, 150, 0.06], [842, 300, 172, 0.1], [898, 304, 112, 0.17], [940, 308, 70, 0.24]];
    for (const s of stones) featherStone(c, R, s[0], s[1], s[2], s[3], P);
    // left: the cloud-watcher's pavilion on its outcrop
    c.fillStyle = lin(c, 0, 230, 0, 310, [[0, '#4e5a92'], [1, '#2c3462']]);
    smooth(c, [[-20, 312], [-20, 250], [40, 236], [120, 240], [200, 258], [262, 300], [270, 312]], true); c.fill();
    c.fillStyle = lin(c, 0, 230, 0, 256, [[0, '#6aa8a0'], [1, '#3f7a80']]);
    smooth(c, [[-20, 252], [30, 236], [110, 238], [190, 254], [140, 250], [60, 246], [-20, 260]], true); c.fill();
    cloudPavilion(c, 104, 246, P);
    // ---- the summit plateau (walkable)
    const edge = [];
    for (let x = -20; x <= W + 20; x += 16) edge.push([x, 304 + Math.sin(x * 0.012) * 2]);
    c.beginPath(); c.moveTo(-20, H + 10); for (const p of edge) c.lineTo(p[0], p[1]); c.lineTo(W + 20, H + 10); c.closePath();
    c.fillStyle = lin(c, 0, 300, 0, H, [[0, '#62729e'], [0.3, '#506090'], [0.75, '#3c4878'], [1, '#2e3864']]); c.fill();
    c.strokeStyle = rgba('#bfe8ff', 0.5); c.lineWidth = 1.6; c.beginPath(); edge.forEach((p, i) => (i ? c.lineTo(p[0], p[1] + 0.5) : c.moveTo(p[0], p[1] + 0.5))); c.stroke();
    // irregular flagstones, wind-scoured
    for (let i = 0; i < 170; i++) {
      const y = 312 + Math.pow(R(), 0.8) * 290, x = R.r(-20, W + 20), s = 0.35 + (y - 300) / 300;
      const w = R.r(16, 34) * s * 1.5, h = w * R.r(0.3, 0.42);
      const pts = []; for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + R.r(-0.25, 0.25); pts.push([x + Math.cos(a) * w * R.r(0.8, 1.1), y + Math.sin(a) * h * R.r(0.8, 1.1)]); }
      c.fillStyle = rgba(R() < 0.5 ? '#66769f' : '#4a5682', R.r(0.2, 0.35)); smooth(c, pts, true); c.fill();
    }
    // moss drifts
    for (let i = 0; i < 26; i++) { const y = R.r(316, 590), x = R.r(0, W); shadow(c, x, y, R.r(30, 80) * (0.5 + (y - 300) / 300), R.r(6, 14), 0.3, i % 2 ? '#3f7a80' : '#4f8a88'); }
    // wind lines converging on the dais
    c.strokeStyle = 'rgba(190,230,255,0.13)'; c.lineWidth = 1.2;
    for (let i = 0; i < 26; i++) {
      const a = R.r(0, TAU), r0 = R.r(220, 420), r1 = r0 * 0.6;
      c.beginPath();
      for (let k = 0; k <= 12; k++) { const kk = k / 12, aa = a + kk * 0.7, rr = lerp(r0, r1, kk), px = 720 + Math.cos(aa) * rr, py = 432 + Math.sin(aa) * rr * 0.3; k ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.stroke();
    }
    // stepping-stone trail: left portal → elder → dais
    const trail = [];
    for (let k = 0; k <= 18; k++) { const t = k / 18; trail.push(cubPt([90, 452], [240, 470], [380, 410], [540, 440], t)); }
    for (let k = 0; k < trail.length; k++) {
      const [x, y] = trail[k], s = 0.6 + (y - 300) / 300;
      shadow(c, x + 1, y + 2, 14 * s, 4 * s, 0.3);
      c.fillStyle = '#7a8ab8'; ell(c, x, y, 13 * s, 5 * s, R.r(-0.2, 0.2)); c.fill();
      c.fillStyle = 'rgba(200,225,255,0.28)'; ell(c, x - 2 * s, y - 1.5 * s, 8 * s, 2.4 * s); c.fill();
    }
    for (let k = 3; k < trail.length - 1; k += 4) { // little lamp-stones lighting the way
      const [x, y] = trail[k], s = 0.6 + (y - 300) / 300, ly = y - 14 * s;
      c.fillStyle = '#56628f'; ell(c, x, ly + 10 * s, 4 * s, 1.8 * s); c.fill();
      c.fillStyle = '#8a9ac8'; c.fillRect(x - 2.4 * s, ly, 4.8 * s, 10 * s);
      glow(c, x, ly - 1, 14 * s, '#ffd98a', 0.55); c.fillStyle = '#ffe9b0'; circ(c, x, ly - 1, 2.2 * s); c.fill();
    }
    // the guardian's dais
    const dx = 720, dy = 434;
    shadow(c, dx, dy + 14, 200, 56, 0.35);
    c.fillStyle = '#3a4474'; ell(c, dx, dy + 6, 178, 52); c.fill();
    c.fillStyle = lin(c, 0, dy - 52, 0, dy + 52, [[0, '#7c8cbc'], [1, '#56628f']]); ell(c, dx, dy, 178, 50); c.fill();
    c.strokeStyle = 'rgba(210,235,255,0.45)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(dx, dy, 178, 50, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    for (const [rr, a] of [[150, 0.45], [104, 0.6], [56, 0.75]]) { c.strokeStyle = rgba('#2e3866', a * 0.6); c.lineWidth = 2; ell(c, dx, dy, rr, rr * 0.28); c.stroke(); c.strokeStyle = rgba('#a8c8f0', a * 0.3); c.lineWidth = 1; ell(c, dx, dy - 1, rr, rr * 0.28); c.stroke(); }
    for (let k = 0; k < 16; k++) { // ring of wind-glyph inlays
      const a = (k / 16) * TAU, px = dx + Math.cos(a) * 128, py = dy + Math.sin(a) * 36;
      c.strokeStyle = rgba(P.teal, 0.55); c.lineWidth = 1.3;
      c.beginPath(); c.ellipse(px, py, 5, 1.8, 0, 0, Math.PI * 1.5); c.stroke();
      c.beginPath(); c.moveTo(px + 5, py); c.quadraticCurveTo(px + 8, py + 2, px + 10, py - 1); c.stroke();
    }
    c.strokeStyle = rgba(P.teal, 0.6); c.lineWidth = 2; // central spiral
    c.beginPath(); for (let k = 0; k <= 60; k++) { const aa = k * 0.21, rr = 4 + k * 0.75, px = dx + Math.cos(aa) * rr, py = dy + Math.sin(aa) * rr * 0.28; k ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
    glow(c, dx, dy, 90, '#7ff0e0', 0.18);
    // offerings at the dais rim: small lamp stones
    for (const a of [2.6, 2.9, 3.3, 0.2, 0.5, 0.85]) { const px = dx + Math.cos(a) * 172, py = dy + Math.sin(a) * 48; c.fillStyle = '#8a9ac8'; ell(c, px, py, 5, 2.4); c.fill(); c.fillStyle = '#ffe6a0'; circ(c, px, py - 2.5, 1.8); c.fill(); glow(c, px, py - 3, 8, '#ffe6a0', 0.5); }
    // the elder's cairn and a few shed giant feathers on the plateau
    shadow(c, 350, 318, 16, 4, 0.4);
    for (const [cy, w] of [[316, 14], [309, 11], [303, 8], [298.5, 5]]) { c.fillStyle = '#8292c0'; ell(c, 350, cy, w, w * 0.42); c.fill(); c.fillStyle = 'rgba(220,235,255,0.25)'; ell(c, 348, cy - 1.5, w * 0.6, w * 0.16); c.fill(); }
    feather(c, 412, 566, 46, -0.18, 'rgba(220,240,255,0.55)', 1, 0.22);
    feather(c, 600, 330, 26, 0.3, 'rgba(220,240,255,0.45)', 1, 0.22);
    // grass, cool and sparse
    grass(c, R, 1400, 0, 308, W, H, ['#6aa8a0', '#4f8a88', '#8ac0c0', '#3a6a74'], -1, 0.45, (x, y) => Math.hypot((x - dx) / 180, (y - dy) / 54) > 1.05);
    for (const [cx, cy] of [[150, 330], [250, 322], [460, 326], [140, 586], [300, 590], [520, 588]]) for (let k = 0; k < 5; k++) blossom(c, cx + R.r(-12, 12), cy + R.r(-3, 3), 0.7 + (cy - 300) / 320, R.pick(['#bff7ff', '#d8c8ff']), '#a8fff0');
    // portal pad
    c.fillStyle = '#3a4474'; ell(c, 70, 452, 50, 15); c.fill(); c.fillStyle = '#7484b4'; ell(c, 70, 451, 46, 13); c.fill();
    c.strokeStyle = rgba(P.teal, 0.5); c.lineWidth = 1.5; ell(c, 70, 451, 36, 10); c.stroke();
    // ---- foreground: shed guardian feather at bottom-right, leaning cairn-pole at bottom-left
    c.save(); c.translate(986, 606); c.rotate(-2.9);
    const FL = 230, FV = 40;
    c.fillStyle = lin(c, 0, -FV, 0, FV, [[0, '#e8f4ff'], [0.5, '#b8d0f0'], [1, '#7c90c8']]);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(FL * 0.3, -FV, FL, -FV * 0.2); c.quadraticCurveTo(FL * 0.55, FV * 0.75, 0, 0); c.fill();
    c.strokeStyle = 'rgba(80,100,160,0.35)'; c.lineWidth = 1;
    for (let k = 1; k < 18; k++) { const u = k / 18; c.beginPath(); c.moveTo(FL * u, -FV * 0.1 * u); c.lineTo(FL * u + 16, -FV * (0.75 - u * 0.4)); c.stroke(); c.beginPath(); c.moveTo(FL * u, -FV * 0.1 * u); c.lineTo(FL * u + 12, FV * (0.55 - u * 0.3)); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-20, 2); c.quadraticCurveTo(FL * 0.45, -FV * 0.12, FL, -FV * 0.2); c.stroke();
    c.strokeStyle = rgba(P.teal, 0.6); c.lineWidth = 1.2; c.beginPath(); c.moveTo(FL * 0.4, -FV * 0.75); c.quadraticCurveTo(FL * 0.7, -FV * 0.6, FL * 0.98, -FV * 0.22); c.stroke();
    c.restore();
    c.fillStyle = lin(c, 0, 500, 0, 600, [[0, '#3a4474'], [1, '#1e2448']]);
    smooth(c, [[-20, 610], [-20, 520], [20, 506], [58, 530], [92, 572], [110, 610]], true); c.fill();
    c.strokeStyle = rgba('#a8c8f0', 0.35); c.lineWidth = 1.5; c.beginPath(); c.moveTo(-10, 518); c.quadraticCurveTo(24, 504, 56, 530); c.stroke();
    c.strokeStyle = '#1c2040'; c.lineWidth = 3; seg(c, 16, 560, 28, 486);
    c.fillStyle = P.gold; circ(c, 28.4, 484, 2.6); c.fill();
    for (let i = 0; i < 12; i++) tuft(c, R.r(0, 110), R.r(560, 602), 1.5, rgba('#3f7a80', 0.95), -1);
    // ---- atmosphere: moonlight from the left, eye-light on the dais, deep vignette
    c.save(); c.globalCompositeOperation = 'screen';
    c.fillStyle = rad(c, ex, ey, 10, ex, ey + 140, 520, [[0, 'rgba(120,240,220,0.14)'], [1, 'rgba(120,240,220,0)']]); c.fillRect(0, 0, W, H);
    c.fillStyle = rad(c, 246, 126, 10, 246, 126, 700, [[0, 'rgba(170,200,255,0.16)'], [1, 'rgba(170,200,255,0)']]); c.fillRect(0, 0, W, H);
    c.restore();
    vignette(c, 0.38, '#060a24');
  }
  function featherStone(c, R, x, base, h, lean, P) {
    const w = h * 0.2, tipX = x + Math.sin(lean) * h + lean * 30, tipY = base - h;
    const L = [], Rr = [];
    for (let k = 0; k <= 14; k++) {
      const u = k / 14, cx = lerp(x, tipX, u) + Math.sin(u * Math.PI) * lean * 20, cy = lerp(base, tipY, u);
      const ww = w * Math.pow(Math.sin(Math.min(1, u * 1.15 + 0.08) * Math.PI), 0.7) * (u < 0.1 ? 0.8 : 1);
      L.push([cx - ww, cy]); Rr.push([cx + ww * 0.85, cy]);
    }
    shadow(c, x + 8, base + 3, w * 1.9, 5, 0.45);
    c.fillStyle = '#2c3462'; ell(c, x, base + 1, w * 1.45, 4.5); c.fill();
    c.fillStyle = '#5a6898'; ell(c, x, base - 1, w * 1.3, 3.6); c.fill();
    const path = () => { c.beginPath(); c.moveTo(L[0][0], L[0][1]); for (const p of L) c.lineTo(p[0], p[1]); for (let i = Rr.length - 1; i >= 0; i--) c.lineTo(Rr[i][0], Rr[i][1]); c.closePath(); };
    path(); c.fillStyle = lin(c, x - w, 0, x + w, 0, [[0, '#56649a'], [0.45, '#353f72'], [1, '#232a54']]); c.fill();
    c.save(); path(); c.clip();
    c.strokeStyle = 'rgba(14,18,44,0.4)'; c.lineWidth = 1;
    for (let k = 1; k < 13; k++) { // barb grooves
      const u = k / 14, cx = lerp(x, tipX, u) + Math.sin(u * Math.PI) * lean * 20, cy = lerp(base, tipY, u);
      seg(c, cx, cy, cx - w * 1.1, cy + w * 0.55); seg(c, cx, cy, cx + w, cy + w * 0.5);
    }
    c.fillStyle = lin(c, 0, base - h, 0, base, [[0, 'rgba(160,200,255,0.15)'], [1, 'rgba(20,24,60,0.3)']]); c.fillRect(x - w * 3, base - h - 4, w * 6, h + 8);
    c.restore();
    // moonlit left rim and the raised central rib with glyph dots
    c.strokeStyle = 'rgba(190,220,255,0.6)'; c.lineWidth = 1.4; c.beginPath(); L.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
    c.strokeStyle = 'rgba(150,180,230,0.5)'; c.lineWidth = 1.6;
    c.beginPath(); for (let k = 0; k <= 13; k++) { const u = k / 14, cx = lerp(x, tipX, u) + Math.sin(u * Math.PI) * lean * 20, cy = lerp(base, tipY, u); k ? c.lineTo(cx, cy) : c.moveTo(cx, cy); } c.stroke();
    for (let k = 2; k < 12; k += 2) { const u = k / 14, cx = lerp(x, tipX, u) + Math.sin(u * Math.PI) * lean * 20, cy = lerp(base, tipY, u); glow(c, cx, cy, 6, P.teal, 0.5); c.fillStyle = rgba(P.mint, 0.85); circ(c, cx, cy, 1.3); c.fill(); }
    // rubble and moss at the foot
    for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#3a4678' : '#5a6898'; ell(c, x + R.r(-w * 1.4, w * 1.4), base + R.r(-1, 2), R.r(2, 5), R.r(1.2, 2.4)); c.fill(); }
    c.fillStyle = 'rgba(80,150,150,0.75)'; ell(c, x - w * 0.2, base - 2, w * 1.1, 3); c.fill();
  }
  function cloudPavilion(c, x, base, P) {
    // the cloud-watcher's round pavilion: plinth, six columns, a shallow dome, telescope and lanterns
    shadow(c, x + 6, base + 2, 64, 8, 0.45);
    c.fillStyle = '#4a5688'; ell(c, x, base, 58, 10); c.fill();
    c.fillStyle = '#7a8abc'; ell(c, x, base - 4, 58, 10); c.fill();
    c.fillStyle = '#5a6898'; c.fillRect(x - 58, base - 4, 116, 4);
    glow(c, x, base - 40, 64, '#ffd98a', 0.42);
    c.fillStyle = 'rgba(255,214,140,0.22)'; ell(c, x, base - 5, 46, 7); c.fill();
    for (let k = 0; k < 6; k++) {
      const a = Math.PI + (k / 5) * Math.PI, px = x + Math.cos(a) * 46;
      c.fillStyle = lin(c, px - 3, 0, px + 3, 0, [[0, '#c8d8ff'], [1, '#6a78a8']]); c.fillRect(px - 3, base - 78, 6, 74);
    }
    c.fillStyle = '#8a9acc'; c.fillRect(x - 54, base - 84, 108, 7);
    c.fillStyle = lin(c, x - 56, 0, x + 56, 0, [[0, '#5fb8b0'], [0.5, '#3a8a8c'], [1, '#22506a']]);
    c.beginPath(); c.moveTo(x - 58, base - 83); c.quadraticCurveTo(x - 50, base - 124, x, base - 128); c.quadraticCurveTo(x + 50, base - 124, x + 58, base - 83); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(200,255,250,0.35)'; c.lineWidth = 1;
    for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(x + k * 16, base - 84); c.quadraticCurveTo(x + k * 11, base - 116, x, base - 127); c.stroke(); }
    c.strokeStyle = '#2a3058'; c.lineWidth = 1.6; seg(c, x, base - 128, x, base - 146);
    c.fillStyle = P.gold; circ(c, x, base - 132, 3); c.fill(); circ(c, x, base - 148, 2); c.fill();
    c.strokeStyle = P.gold; c.lineWidth = 1; ell(c, x, base - 140, 8, 2.4); c.stroke();
    // lanterns between the columns
    for (const lx of [x - 30, x + 30]) { c.strokeStyle = '#2a3058'; c.lineWidth = 0.7; seg(c, lx, base - 77, lx, base - 64); glow(c, lx, base - 58, 14, '#ffd98a', 0.7); c.fillStyle = '#ffe9b0'; ell(c, lx, base - 58, 4, 5.5); c.fill(); c.fillStyle = '#c86a5a'; c.fillRect(lx - 4, base - 64, 8, 1.6); }
    // brass telescope aimed at the moon
    c.strokeStyle = '#3a3a58'; c.lineWidth = 1.4; seg(c, x + 8, base - 6, x + 14, base - 30); seg(c, x + 20, base - 6, x + 14, base - 30); seg(c, x + 14, base - 6, x + 14, base - 30);
    c.strokeStyle = '#d8b060'; c.lineWidth = 4.5; seg(c, x + 4, base - 26, x + 34, base - 46);
    c.strokeStyle = '#f0d088'; c.lineWidth = 1.4; seg(c, x + 4, base - 27.5, x + 34, base - 47.5);
    c.fillStyle = '#b08a48'; circ(c, x + 35, base - 47, 3.2); c.fill();
    chimeCluster(c, x - 46, base - 76, 1, ident, '#c8b070', 4);
    chimeCluster(c, x + 46, base - 76, 1, ident, '#c8b070', 4);
  }
  function liveSummitData(rnd) {
    const R = mkR(rnd, 6262), D = { tw: [], motes: [], arcs: [] };
    for (let i = 0; i < 26; i++) D.tw.push({ x: R.r(10, W - 10), y: 40 + Math.pow(R(), 1.5) * 200, ph: R.r(0, TAU), r: R.r(2, 4.5) });
    for (let i = 0; i < 16; i++) D.motes.push({ a: R.r(0, TAU), r: R.r(80, 420), sp: R.r(0.08, 0.18), s: R.r(5, 9), ph: R.r(0, TAU) });
    for (let i = 0; i < 10; i++) D.arcs.push({ r: R.r(60, 300), a: R.r(0, TAU), len: R.r(0.5, 1.2), sp: R.r(0.05, 0.12) });
    return D;
  }
  let sumD = null;
  function liveSummit(c, t, rnd) {
    const D = sumD || (sumD = liveSummitData(rnd)), P = P2, [ex, ey] = P.eye;
    for (const s of D.tw) { const a = 0.2 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.8 + s.ph), 3); sparkle(c, s.x, s.y, s.r, '#e8f4ff', a); }
    // shooting star every ~9 s
    const sk = (t % 9) / 9; if (sk < 0.08) { const k = sk / 0.08, x0 = 520 - k * 260, y0 = 60 + k * 70; c.strokeStyle = rgba('#ffffff', Math.sin(k * Math.PI) * 0.9); c.lineWidth = 1.6; seg(c, x0, y0, x0 + 46, y0 - 12); }
    // the vortex turns: bright arcs sweep around the eye
    c.lineCap = 'round';
    for (const a of D.arcs) {
      const a0 = a.a + t * a.sp * (300 / a.r), al = 0.22 * (1 - a.r / 340);
      c.strokeStyle = rgba('#dff8ff', al); c.lineWidth = 2.4 - a.r / 200;
      c.beginPath(); c.ellipse(ex, ey, a.r, a.r * 0.4, 0, a0, a0 + a.len); c.stroke();
    }
    glow(c, ex, ey, 54, '#eafffa', 0.25 + 0.12 * Math.sin(t * 1.4));
    // feather-stone glyphs breathe
    const stones = [[600, 300, 120, -0.12], [652, 296, 158, -0.05], [790, 296, 150, 0.06], [842, 300, 172, 0.1]];
    stones.forEach((s, i) => { const k = 0.5 + 0.5 * Math.sin(t * 1.2 + i * 1.3); glow(c, s[0] + Math.sin(s[3]) * s[2] * 0.5 + s[3] * 15, s[1] - s[2] * 0.5, 16, P.teal, 0.18 * k); });
    // dais ring pulse
    const pk = (t * 0.35) % 1;
    c.strokeStyle = rgba(P.teal, 0.4 * (1 - pk)); c.lineWidth = 1.6; ell(c, 720, 434, 60 + pk * 120, (60 + pk * 120) * 0.28); c.stroke();
    // feathers caught in the spiral wind
    for (const m of D.motes) {
      const a = m.a + t * m.sp, r = m.r * (0.85 + 0.15 * Math.sin(t * 0.5 + m.ph)), x = ex + Math.cos(a) * r, y = ey + 120 + Math.sin(a) * r * 0.42;
      if (y > 590 || y < 44) continue;
      feather(c, x, y, m.s, a + Math.PI / 2, 'rgba(225,245,255,0.8)', 1, 0.3);
    }
    // pavilion lanterns flicker, chimes glint
    for (const lx of [74, 134]) glow(c, lx, 188, 12, '#ffd98a', 0.2 + 0.15 * Math.sin(t * 7 + lx));
    // a streamer on the leaning pole
    streamer(c, 28, 488, 40, 5, Math.PI - 0.35 + Math.sin(t * 0.8) * 0.1, t * 3.2, P.teal);
    streamer(c, 27, 495, 30, 4, Math.PI - 0.15 + Math.sin(t * 0.8) * 0.1, t * 3.2 + 1.3, P.lilac);
  }

  G.BACKDROP_ART.sky_0 = { paint: paintDock, live: liveDock };
  G.BACKDROP_ART.sky_1 = { paint: paintCorridor, live: liveCorridor };
  G.BACKDROP_ART.sky_2 = { paint: paintSummit, live: liveSummit };
})();
