// 腐沼星 mire — hand-painted backdrops for its three areas, registered as
// G.BACKDROP_ART['swamp_0' | 'swamp_1' | 'swamp_2'] (contract: js/scene_art_core.js).
//   swamp_0  the stilt village: reed-roofed houses over green water in a sulphur-yellow haze, strings of hanging
//            lamps, a hollow lantern tree on the right; the walkable ground is a peat bank with a log road.
//   swamp_1  the cap forest: mushrooms as tall as towers, light under their gills, spores coming down like slow snow.
//   swamp_2  the drowned crater garden: arches standing in black water, lily pads the size of rooms. The walkable
//            ground is itself one pad; its veins run together at the guardian's bed at (720, 440).
// Everything above y 335 is scenery; the ground below only carries flat, low-contrast marks.
// paint() runs once into a cached canvas; live() adds the light per-frame life (glows are cached sprites).
(function () {
  'use strict';
  const G = window.G;
  if (!G || !G.BACKDROP_ART) return;
  const W = 960, H = 600, TAU = Math.PI * 2;

  // ====================================================================== kit
  const RGB = {};
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const rgb = (h) => RGB[h] || (RGB[h] = (() => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; })());
  const rgba = (h, a) => { const v = rgb(h); return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + clamp01(a).toFixed(3) + ')'; };
  function mix(a, b, k) {
    k = clamp01(k); const p = rgb(a), q = rgb(b);
    let s = '#'; for (let i = 0; i < 3; i++) s += Math.round(p[i] + (q[i] - p[i]) * k).toString(16).padStart(2, '0');
    return s;
  }
  function lin(c, x0, y0, x1, y1, st) { const g = c.createLinearGradient(x0, y0, x1, y1); for (const s of st) g.addColorStop(s[0], s[1]); return g; }
  function rad(c, x, y, r0, r1, st) { const g = c.createRadialGradient(x, y, r0, x, y, r1); for (const s of st) g.addColorStop(s[0], s[1]); return g; }
  function poly(c, pts, open) { c.beginPath(); for (let i = 0; i < pts.length; i++) i ? c.lineTo(pts[i][0], pts[i][1]) : c.moveTo(pts[i][0], pts[i][1]); if (!open) c.closePath(); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU); }
  function seg(c, x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  function smooth(c, p) {
    const n = p.length; c.beginPath(); c.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
    for (let i = 0; i < n; i++) { const q = p[(i + 1) % n]; c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + q[0]) / 2, (p[i][1] + q[1]) / 2); }
    c.closePath();
  }
  function glow(c, x, y, r, col, a) { c.fillStyle = rad(c, x, y, 0, r, [[0, rgba(col, a)], [0.35, rgba(col, a * 0.45)], [1, rgba(col, 0)]]); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function soft(c, x, y, rx, ry, col, a) {
    c.save(); c.translate(x, y); c.scale(1, ry / rx);
    c.fillStyle = rad(c, 0, 0, 0, rx, [[0, rgba(col, a)], [0.55, rgba(col, a * 0.6)], [1, rgba(col, 0)]]); c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore();
  }
  function mkR(rnd, seed) {
    const f = rnd(seed), R = () => f();
    R.r = (a, b) => a + (b - a) * f(); R.i = (a, b) => Math.floor(a + f() * (b - a + 1)); R.pick = (l) => l[Math.floor(f() * l.length)];
    return R;
  }
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.lineJoin = x.lineCap = 'round'; return c; };
  const persp = (y) => 0.3 + 0.9 * clamp01((y - 300) / 290);
  function vignette(c, a, col) { c.fillStyle = rad(c, W / 2, H * 0.46, 300, 640, [[0, rgba(col, 0)], [1, rgba(col, a)]]); c.fillRect(0, 0, W, H); }
  function mirror(c, y0, h, squash, a, fade) { // everything above y0, upside down on the water
    const s = mk(W, h), x = s.getContext('2d'); x.translate(0, 0); x.scale(1, -squash); x.drawImage(c.canvas, 0, y0 - h / squash, W, h / squash, 0, -h / squash, W, h / squash); x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'destination-in'; x.fillStyle = lin(x, 0, 0, 0, h, [[0, 'rgba(0,0,0,' + a + ')'], [1, 'rgba(0,0,0,' + a * fade + ')']]); x.fillRect(0, 0, W, h);
    for (let y = 0; y < h; y += 2) c.drawImage(s, 0, y, W, 2, Math.sin(y * 0.55) * (0.6 + y * 0.03), y0 + y, W, 2);
  }
  // tapering limb along points [x, y, halfWidth]
  function limb(c, p, col) {
    const L = [], Q = [];
    for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d; L.push([p[i][0] + nx * p[i][2], p[i][1] + ny * p[i][2]]); Q.push([p[i][0] - nx * p[i][2], p[i][1] - ny * p[i][2]]); }
    const line = (s) => { for (let i = 1; i < s.length - 1; i++) c.quadraticCurveTo(s[i][0], s[i][1], (s[i][0] + s[i + 1][0]) / 2, (s[i][1] + s[i + 1][1]) / 2); c.lineTo(s[s.length - 1][0], s[s.length - 1][1]); };
    c.fillStyle = col; c.beginPath(); c.moveTo(L[0][0], L[0][1]); line(L); Q.reverse(); c.lineTo(Q[0][0], Q[0][1]); line(Q); c.closePath(); c.fill();
  }
  function bez(p, n) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t, k = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]; o.push([0, 1].map((d) => k[0] * p[0][d] + k[1] * p[1][d] + k[2] * p[2][d] + k[3] * p[3][d])); } return o; }

  // ---------------------------------------------------------------------- swamp pieces
  function reeds(c, R, x, y, n, h, cols, spread) {
    for (let i = 0; i < n; i++) { const a = x + R.r(-1, 1) * spread, l = h * R.r(0.5, 1), b = R.r(-0.35, 0.35) * l; c.strokeStyle = R.pick(cols); c.lineWidth = Math.max(0.8, h * 0.035); c.beginPath(); c.moveTo(a, y + R.r(-2, 2)); c.quadraticCurveTo(a + b * 0.2, y - l * 0.6, a + b, y - l); c.stroke(); if (R() < 0.3) { c.strokeStyle = '#6a3f3c'; c.lineWidth = Math.max(1.4, h * 0.075); seg(c, a + b * 0.72, y - l * 0.84, a + b, y - l); } }
  }
  // far swamp tree: buttressed trunk, flat torn canopy, hanging moss. One tone plus a lit side.
  function tree(c, R, x, base, h, col, lit) {
    const w = h * 0.045, lean = R.r(-0.08, 0.08) * h, tx = x + lean, ty = base - h * 0.78;
    for (let i = -3; i <= 3; i++) if (i) limb(c, [[x + i * w * 0.2, base - h * 0.24, w * 0.5], [x + i * w * 0.8, base - h * 0.1, w * 0.36], [x + i * w * 1.5, base + 2, w * 0.2]], col);
    limb(c, [[x, base - h * 0.08, w * 1.1], [x + lean * 0.3, base - h * 0.4, w * 0.8], [tx, ty, w * 0.45], [tx + lean * 0.2, ty - h * 0.12, w * 0.2]], col);
    const cl = [];
    for (let i = 0; i < 5; i++) { const d = i % 2 ? 1 : -1, l = h * R.r(0.14, 0.32), y = ty + h * (0.18 - i * 0.07); limb(c, [[lerp(x, tx, 0.8), y + h * 0.1, w * 0.3], [tx + d * l * 0.5, y + h * 0.01, w * 0.22], [tx + d * l, y - h * 0.02, w * 0.1]], col); cl.push([tx + d * l * 0.85, y - h * 0.03, h * R.r(0.12, 0.2)]); }
    cl.push([tx, ty - h * 0.12, h * 0.2]);
    for (const q of cl) {
      const p = [], n = 11; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, r = q[2] * R.r(0.78, 1.15); p.push([q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r * 0.36]); } c.fillStyle = col; smooth(c, p); c.fill();
      c.fillStyle = rgba(lit, 0.5); smooth(c, p.map((v) => [q[0] + (v[0] - q[0]) * 0.8 - q[2] * 0.06, q[1] - q[2] * 0.11 + (v[1] - q[1]) * 0.5])); c.fill();
      c.strokeStyle = col; for (let i = 0; i < 6; i++) { const a = q[0] + R.r(-0.8, 0.8) * q[2]; c.lineWidth = R.r(0.6, 1.6); seg(c, a, q[1], a + R.r(-1, 1), q[1] + q[2] * R.r(0.4, 1.2)); }
    }
  }
  const V = { roof: '#5b3550', roofLit: '#93536a', roofSh: '#38243f', wall: '#a58d62', wallSh: '#6d6148', post: '#4a3b3c', postLit: '#8f7a5a', deck: '#7e6a4c', lampC: '#ffc45e' };
  // stilt house. x = centre, y = deck, wy = water line, s = scale; hz = haze amount
  function house(c, R, x, y, wy, s, o) {
    const f = (q) => mix(q, '#c9c684', o.hz || 0), w = 58 * s * (o.w || 1), hw = 46 * s, flip = o.flip ? -1 : 1;
    // stilts: back pair, braces, front row
    for (const k of [-0.6, -0.1, 0.5]) { c.strokeStyle = f('#38343c'); c.lineWidth = 3.6 * s; seg(c, x + k * w, y, x + k * w * 1.02, wy - 5 * s); }
    c.strokeStyle = f(V.post); c.lineWidth = 2 * s; for (let k = -1; k < 1; k += 0.5) seg(c, x + k * w * 1.1, y + 6 * s, x + (k + 0.5) * w * 1.1, wy - (wy - y) * 0.25);
    for (let k = -1; k <= 1.01; k += 0.5) { const a = x + k * w * 1.1; c.strokeStyle = f(V.post); c.lineWidth = 5.4 * s; seg(c, a, y, a + k * 3 * s, wy + 1); c.strokeStyle = f(V.postLit); c.lineWidth = 1.3 * s; seg(c, a + 1.4 * s, y + 2, a + k * 3 * s + 1.4 * s, wy - 2); c.strokeStyle = rgba('#e8eeb0', 0.5); c.lineWidth = 1; ell(c, a + k * 3 * s, wy + 1, 7 * s, 1.8 * s); c.stroke(); }
    // walls: woven panels
    c.fillStyle = lin(c, x - w, 0, x + w, 0, [[0, f(o.flip ? '#c2a873' : V.wallSh)], [1, f(o.flip ? V.wallSh : '#c2a873')]]); poly(c, [[x - w * 0.84, y], [x - w * 0.92, y - hw], [x + w * 0.92, y - hw], [x + w * 0.84, y]]); c.fill();
    c.strokeStyle = rgba('#4c3c34', 0.32); c.lineWidth = 0.9 * s; for (let i = 1; i < 9; i++) seg(c, x - w * 0.88, y - (hw * i) / 9, x + w * 0.88, y - (hw * i) / 9); for (let i = 1; i < 15; i++) { const a = x - w * 0.86 + (w * 1.72 * i) / 15; seg(c, a, y - 2, a, y - hw); }
    c.fillStyle = f(V.post); for (const k of [-0.88, -0.3, 0.3, 0.88]) c.fillRect(x + k * w - 1.8 * s, y - hw, 3.6 * s, hw);
    // door with a bead curtain, round window
    const dx = x - flip * w * 0.56, wx = x + flip * w * 0.12, wx2 = x + flip * w * 0.6;
    c.fillStyle = f('#2c2030'); c.beginPath(); c.moveTo(dx - 9 * s, y); c.lineTo(dx - 9 * s, y - 24 * s); c.arc(dx, y - 24 * s, 9 * s, Math.PI, 0); c.lineTo(dx + 9 * s, y); c.fill(); c.fillStyle = rgba('#ffb84e', 0.55); c.fillRect(dx - 7 * s, y - 22 * s, 14 * s, 22 * s); c.strokeStyle = rgba('#5b2a3c', 0.8); c.lineWidth = 1.3 * s; for (let i = -3; i <= 3; i++) seg(c, dx + i * 2.3 * s, y - 28 * s, dx + i * 2.3 * s, y - (6 + (i & 1) * 4) * s);
    for (const [a, r] of [[wx, 9.5], [wx2, 7]]) { glow(c, a, y - hw * 0.52, r * 2.6 * s, V.lampC, 0.55); c.fillStyle = f(V.post); ell(c, a, y - hw * 0.52, (r + 2.4) * s, (r + 2.4) * s); c.fill(); c.fillStyle = '#ffd98a'; ell(c, a, y - hw * 0.52, r * s, r * s); c.fill(); c.strokeStyle = f(V.post); c.lineWidth = 1.5 * s; for (let i = 0; i < 3; i++) { const q = i * 1.047 + 0.3; seg(c, a - Math.cos(q) * r * s, y - hw * 0.52 - Math.sin(q) * r * s, a + Math.cos(q) * r * s, y - hw * 0.52 + Math.sin(q) * r * s); } }
    c.fillStyle = 'rgba(30,20,40,0.38)'; c.fillRect(x - w * 0.92, y - hw, w * 1.84, 8 * s);
    // reed roof: concave slopes sweeping down past the walls, courses of cut reed
    const rh = 68 * s * (o.rh || 1), ey = y - hw + 5 * s, ry = ey - rh, r0 = 0.34, e = w * 1.34;
    const side = (u, d) => [x + d * lerp(w * r0, e, Math.pow(u, 1.25)), ry + (ey - ry) * (1 - Math.pow(1 - u, 1.4)) + (u > 0.9 ? 2 * s : 0)];
    const out = []; for (let i = 0; i <= 14; i++) out.push(side(i / 14, -1)); const rt = []; for (let i = 0; i <= 14; i++) rt.push(side(i / 14, 1));
    const roof = [[x - w * r0 * 0.7, ry - 1 * s]].concat(out, [[x, ey + 5 * s]], rt.slice().reverse());
    c.fillStyle = lin(c, x - e, 0, x + e, 0, o.flip ? [[0, f(V.roofLit)], [0.45, f(V.roof)], [1, f(V.roofSh)]] : [[0, f(V.roofSh)], [0.55, f(V.roof)], [1, f(V.roofLit)]]); poly(c, roof); c.fill();
    c.save(); poly(c, roof); c.clip();
    for (let k = 1; k <= 6; k++) { const u = k / 6.2, a = side(u, -1), b = side(u, 1); c.strokeStyle = rgba('#241630', 0.4); c.lineWidth = 2.2 * s; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(x, a[1] + 9 * s, b[0], b[1]); c.stroke(); c.strokeStyle = rgba('#e0a890', 0.28); c.lineWidth = 1 * s; c.beginPath(); c.moveTo(a[0], a[1] + 2 * s); c.quadraticCurveTo(x, a[1] + 11 * s, b[0], b[1] + 2 * s); c.stroke(); }
    for (let i = 0; i < 70; i++) { const u = R(), k = R.r(-1, 1), a = side(u, 1); const px = x + (a[0] - x) * k, py = a[1] + 6 * s * (1 - k * k); c.strokeStyle = rgba(R() < 0.5 ? '#241630' : '#d49a8c', R.r(0.12, 0.34)); c.lineWidth = 0.9 * s; seg(c, px, py, px + k * 6 * s, py + R.r(5, 11) * s); }
    c.fillStyle = rgba('#7d9450', 0.6); for (let i = 0; i < 4; i++) { const u = R.r(0.3, 0.9), k = R.r(-0.9, 0.9), a = side(u, 1); ell(c, x + (a[0] - x) * k, a[1] + 5 * s, R.r(6, 14) * s, R.r(2, 4) * s); c.fill(); }
    c.restore();
    c.strokeStyle = f('#caa06a'); c.lineWidth = 1.6 * s; for (let k = -11; k <= 11; k++) { const a = x + (k / 11.4) * e; seg(c, a, ey + (1 + 4 * (1 - Math.abs(k) / 11)) * s, a + R.r(-1, 1), ey + (6 + 4 * (1 - Math.abs(k) / 11) + R.r(0, 3)) * s); }
    // ridge roll, its bent end poles
    c.strokeStyle = f('#d9bd86'); c.lineWidth = 5 * s; c.beginPath(); c.moveTo(x - w * 0.5, ry - 7 * s); c.quadraticCurveTo(x, ry + 4 * s, x + w * 0.5, ry - 7 * s); c.stroke(); c.lineWidth = 2.2 * s; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x + d * w * 0.3, ry + 6 * s); c.quadraticCurveTo(x + d * w * 0.56, ry - 12 * s, x + d * w * 0.5, ry - 26 * s); c.stroke(); }
    // deck and rail
    c.fillStyle = f(V.deck); c.fillRect(x - w * 1.24, y - 1 * s, w * 2.48, 7 * s); c.fillStyle = f('#c4ab74'); c.fillRect(x - w * 1.24, y - 1 * s, w * 2.48, 2 * s); c.fillStyle = rgba('#2a2030', 0.5); for (let a = x - w * 1.2; a < x + w * 1.22; a += 8 * s) c.fillRect(a, y + 1.5 * s, 1.2 * s, 4.5 * s);
    c.strokeStyle = f('#6a5844'); c.lineWidth = 1.8 * s; seg(c, x + flip * w * 0.05, y - 12 * s, x + flip * w * 1.2, y - 12 * s); for (let k = 0.05; k <= 1.21; k += 0.23) seg(c, x + flip * w * k, y, x + flip * w * k, y - 12 * s);
    if (o.lamps) for (const d of o.lamps) L0.lamps.push([x + d * e * 0.93, ey + 4 * s, 13 * s, s * 0.95]);
  }
  function walkway(c, x0, y0, x1, y1, w0, wy, s) { // plank bridge on posts, seen from the side and a little above
    const np = Math.max(2, Math.round(Math.abs(x1 - x0) / (42 * s))); for (let i = 0; i <= np; i++) { const k = i / np, x = lerp(x0, x1, k), y = lerp(y0, y1, k); c.strokeStyle = V.post; c.lineWidth = 3.4 * s; seg(c, x, y - 11 * s, x, wy); }
    c.fillStyle = '#94805a'; poly(c, [[x0, y0], [x1, y1], [x1, y1 + w0], [x0, y0 + w0]]); c.fill(); c.fillStyle = '#5a4a42'; poly(c, [[x0, y0 + w0], [x1, y1 + w0], [x1, y1 + w0 + 4 * s], [x0, y0 + w0 + 4 * s]]); c.fill();
    c.strokeStyle = rgba('#3a2c34', 0.5); c.lineWidth = 1; const nb = Math.round(Math.abs(x1 - x0) / 6.5); for (let i = 0; i <= nb; i++) { const k = i / nb; seg(c, lerp(x0, x1, k), lerp(y0, y1, k), lerp(x0, x1, k) - 1, lerp(y0, y1, k) + w0); }
    c.strokeStyle = '#b89c68'; c.lineWidth = 1.6 * s; seg(c, x0, y0 - 10 * s, x1, y1 - 10 * s);
  }

  // ---------------------------------------------------------------------- live helpers (cached sprites)
  const SPR = {};
  function gspr(col) {
    if (!SPR[col]) { const s = SPR[col] = mk(64, 64), x = s.getContext('2d'); x.fillStyle = rad(x, 32, 32, 0, 32, [[0, rgba(col, 1)], [0.35, rgba(col, 0.45)], [1, rgba(col, 0)]]); x.fillRect(0, 0, 64, 64); }
    return SPR[col];
  }
  function lglow(c, x, y, rx, ry, col, a) { if (a <= 0.004) return; c.globalAlpha = clamp01(a); c.drawImage(gspr(col), x - rx, y - ry, rx * 2, ry * 2); }
  const mkMist = (R, n, y0, y1) => { const L = []; for (let i = 0; i < n; i++) L.push({ y: R.r(y0, y1), v: R.r(0.012, 0.028) * (i % 2 ? 1 : -1), p: R(), w: R.r(150, 280), h: R.r(10, 22) }); return L; };
  function mist(c, L, t, col, a) { for (const s of L) { const k = ((t * s.v + s.p) % 1 + 1) % 1; lglow(c, lerp(-240, W + 240, k), s.y + Math.sin(k * 7 + s.p * 6) * 6, s.w, s.h, col, a * Math.sin(k * Math.PI)); } }
  function wander(c, L, t, col, r, a) { // fireflies
    for (const f of L) { const x = f.x + Math.sin(t * f.f + f.p) * f.w, y = f.y + Math.cos(t * f.f * 1.3 + f.p * 2) * f.w * 0.4, k = 0.5 + 0.5 * Math.sin(t * f.b + f.p * 5); lglow(c, x, y, r, r, col, a * k); c.globalAlpha = k; c.fillStyle = '#fbffd8'; c.fillRect(x - 1, y - 1, 2, 2); }
  }
  const mkFlies = (R, n, y0, y1) => { const L = []; for (let i = 0; i < n; i++) L.push({ x: R.r(20, W - 20), y: R.r(y0, y1), f: R.r(0.2, 0.5), w: R.r(14, 40), p: R.r(0, TAU), b: R.r(0.9, 1.8) }); return L; };
  function ripples(c, L, t, col, a) { // flat rings opening on the water
    c.strokeStyle = col; c.lineWidth = 1.1;
    for (const q of L) { const k = ((t + q.p) % q.T) / q.T; if (k > 0.6) continue; const u = k / 0.6; c.globalAlpha = a * (1 - u); ell(c, q.x, q.y, q.r * u, q.r * u * 0.2); c.stroke(); }
  }

  // ====================================================================== swamp_0 · the stilt village
  const L0 = { sun: [520, 142], lamps: [], line: [], boat: [474, 300] };
  function paintVillage(c, rnd) {
    const R = mkR(rnd, 9301), [sx, sy] = L0.sun, WL = 258, HZ = '#d6cf8c'; L0.lamps.length = 0; L0.line.length = 0;
    c.fillStyle = lin(c, 0, 0, 0, 262, [[0, '#4d6a5c'], [0.3, '#859a66'], [0.65, '#cdc67c'], [1, '#f3dfa0']]); c.fillRect(0, 0, W, 265);
    glow(c, sx, sy, 330, '#fff0b8', 0.6); c.fillStyle = 'rgba(255,246,206,0.9)'; ell(c, sx, sy, 37, 37); c.fill();
    for (let i = 0; i < 30; i++) { const y = R.r(56, 232), w = R.r(120, 380), x = R.r(-100, W); c.fillStyle = rgba(i % 3 ? '#f6e6a8' : '#8f9c66', R.r(0.08, 0.2)); smooth(c, [[x, y], [x + w * 0.3, y - R.r(2, 9)], [x + w * 0.7, y - R.r(0, 6)], [x + w, y + 2], [x + w * 0.6, y + R.r(2, 6)], [x + w * 0.2, y + R.r(1, 5)]]); c.fill(); }
    // three depths of drowned forest
    for (const [n, h0, h1, k, y] of [[17, 70, 130, 0.72, WL - 4], [11, 110, 190, 0.5, WL]]) {
      for (let i = 0; i < n; i++) { const x = ((i + R.r(0.1, 0.9)) / n) * (W + 60) - 30; if (Math.abs(x - sx) < (k > 0.6 ? 46 : 120)) continue; tree(c, R, x, y, R.r(h0, h1), mix('#2f4f48', HZ, k), mix('#7f9a58', HZ, k * 0.8)); }
      c.fillStyle = lin(c, 0, 170, 0, WL, [[0, rgba('#f0dea0', 0)], [1, rgba('#f0dea0', 0.55)]]); c.fillRect(0, 170, W, WL - 170);
    }
    for (const [x, h] of [[20, 236], [352, 176], [690, 200]]) tree(c, R, x, WL + 6, h, mix('#2b4a46', HZ, 0.26), mix('#7f9a58', HZ, 0.24));
    // ---- water
    c.fillStyle = lin(c, 0, WL, 0, 345, [[0, '#e6df90'], [0.18, '#a3c25c'], [0.55, '#559c52'], [1, '#22705a']]); c.fillRect(0, WL, W, 90);
    // far little houses, then the two near groups
    house(c, R, 408, 224, 266, 0.42, { hz: 0.42 }); house(c, R, 624, 220, 266, 0.46, { hz: 0.38, flip: 1 });
    walkway(c, 250, 250, 640, 250, 4, 272, 0.62);
    mirror(c, WL + 8, 74, 0.7, 0.5, 0.25);
    house(c, R, 112, 238, 302, 1.18, { lamps: [1, -0.72], w: 1.1 });
    house(c, R, 268, 254, 296, 0.8, { lamps: [1, -1], rh: 1.12, flip: 1 });
    lanternTree(c, R, 806, 322);
    house(c, R, 676, 252, 298, 0.8, { lamps: [-1], flip: 1, rh: 1.05 });
    walkway(c, 330, 268, 388, 276, 7, 300, 0.9); walkway(c, 560, 276, 612, 268, 7, 300, 0.9);
    // landing stages reach the bank left and right of the open water
    // short reflections of the near posts
    for (const [x, w] of [[112, 150], [268, 104], [676, 104]]) for (let i = 0; i < 14; i++) { c.fillStyle = rgba('#24403c', 0.2); c.fillRect(x + R.r(-1, 0.6) * w * 0.5, R.r(298, 322), R.r(12, 44), R.r(1, 2.4)); }
    for (let i = 0; i < 44; i++) { const y = WL + 6 + Math.pow(R(), 1.3) * 62, k = (y - WL) / 66; c.fillStyle = rgba('#fff4bc', R.r(0.14, 0.5)); c.fillRect(sx + R.r(-1, 1) * (14 + 46 * k) - 10, y, R.r(8, 34) * (0.4 + k), 1 + k * 1.2); }
    for (let i = 0; i < 34; i++) { const y = WL + 10 + Math.pow(R(), 0.8) * 60, x = R.r(0, W), k = (y - WL) / 66, w = R.r(12, 60) * (0.3 + k); if (Math.abs(x - sx) < 70) continue; c.fillStyle = rgba(i % 3 ? '#a9c060' : '#c8d27c', 0.62); ell(c, x, y, w, w * 0.1 + 0.8); c.fill(); }
    // lamp line slung across the open water, tree to house
    // (positions for live; the rope itself is painted)
    for (const [x0, y0, x1, y1, sag, n, s] of [[338, 196, 610, 206, 34, 6, 0.8]]) { c.strokeStyle = '#4c4038'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i <= 30; i++) { const k = i / 30, y = lerp(y0, y1, k) + sag * 4 * k * (1 - k); i ? c.lineTo(lerp(x0, x1, k), y) : c.moveTo(x0, y0); } c.stroke(); for (let i = 1; i < n; i++) { const k = i / n; L0.line.push([lerp(x0, x1, k), lerp(y0, y1, k) + sag * 4 * k * (1 - k), 7, s * (0.75 + 0.25 * Math.sin(k * Math.PI))]); } }
    // ---- the peat bank
    const edge = (x) => 326 + Math.sin(x * 0.011 + 0.6) * 5 + Math.sin(x * 0.047) * 1.6, top = []; for (let x = -10; x <= W + 10; x += 10) top.push([x, edge(x)]);
    c.fillStyle = 'rgba(20,48,42,0.55)'; poly(c, top.map((p) => [p[0], p[1] - 5]).concat([[W + 10, H], [-10, H]])); c.fill();
    c.fillStyle = lin(c, 0, 320, 0, H, [[0, '#bcac66'], [0.1, '#9c9456'], [0.45, '#7b7c4e'], [1, '#4c5a45']]); poly(c, top.concat([[W + 10, H + 10], [-10, H + 10]])); c.fill();
    c.save(); poly(c, top.concat([[W + 10, H + 10], [-10, H + 10]])); c.clip();
    for (let i = 0; i < 90; i++) { const y = 332 + Math.pow(R(), 0.85) * 270, s = persp(y); soft(c, R.r(-40, W + 40), y, R.r(50, 170) * s, R.r(6, 16) * s, R.pick(['#3f5140', '#9a8f58', '#5b4a4a', '#7f8a50']), R.r(0.12, 0.3)); }
    for (const [x, y, w] of [[214, 370, 60], [404, 358, 46], [664, 500, 74], [300, 552, 84], [890, 536, 60]]) { // shallow wet hollows
      const q = persp(y), n = 13, p = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = R.r(0.72, 1.18); p.push([x + Math.cos(a) * w * q * 1.25 * k, y + Math.sin(a) * w * q * 0.17 * k]); }
      c.fillStyle = 'rgba(58,66,50,0.45)'; smooth(c, p.map((v) => [x + (v[0] - x) * 1.12, y - 1.5 + (v[1] - y) * 1.3])); c.fill(); c.fillStyle = lin(c, 0, y - 12, 0, y + 12, [[0, 'rgba(214,206,136,0.6)'], [1, 'rgba(120,146,92,0.5)']]); smooth(c, p); c.fill();
    }
    // board road: long planks sunk in the peat, from edge to edge; rows widen towards us
    const mid = (x) => 430 + Math.sin(x * 0.0058 + 0.5) * 22, rows = [-34, -24, -12.5, 1, 16.5, 34];
    c.lineCap = 'butt'; c.strokeStyle = 'rgba(46,44,38,0.2)'; c.lineWidth = 88; c.beginPath(); for (let x = -20; x <= W + 20; x += 20) x < -10 ? c.moveTo(x, mid(x) + 3) : c.lineTo(x, mid(x) + 3); c.stroke(); c.lineCap = 'round';
    for (let k = 0; k < 5; k++) for (let x = -20 - R.r(0, 90); x < W + 10;) {
      const w = R.r(90, 190), x1 = x + w - 3, d0 = rows[k] + R.r(-1, 1), d1 = rows[k + 1] - 1.8, up = [], lo = [], col = R.pick(['#9a8a5e', '#8f8058', '#a49466', '#877a56']), e0 = (k < 1 || k > 3) ? R.r(-5, 5) : 0;
      for (let i = 0; i <= 8; i++) { const q = lerp(x, x1, i / 8); up.push([q, mid(q) + d0]); lo.push([q + (i === 0 || i === 8 ? e0 * 0.3 : 0), mid(q) + d1]); }
      c.fillStyle = 'rgba(44,40,36,0.42)'; poly(c, up.concat(lo.slice().reverse()).map((v) => [v[0] + 1, v[1] + 2])); c.fill(); c.fillStyle = col; poly(c, up.concat(lo.slice().reverse())); c.fill();
      c.strokeStyle = 'rgba(222,206,150,0.4)'; c.lineWidth = 1.1; poly(c, up, true); c.stroke(); c.strokeStyle = 'rgba(66,56,46,0.25)'; c.lineWidth = 0.9; for (let g = 0; g < 2; g++) { const q = R.r(0.25, 0.75), i0 = R.i(0, 3), i1 = i0 + R.i(2, 5); poly(c, up.slice(i0, i1).map((v, i) => [v[0], lerp(v[1], lo[i0 + i][1], q)]), true); c.stroke(); }
      c.fillStyle = 'rgba(52,44,40,0.6)'; for (const q of [x + 6, x1 - 6]) { ell(c, q, mid(q) + (d0 + d1) / 2, 1.5, 1); c.fill(); }
      if (R() < 0.3) { const q = R.r(x, x1); c.fillStyle = 'rgba(122,142,78,0.5)'; ell(c, q, mid(q) + d0 + 3, R.r(12, 26), 3); c.fill(); } x += w;
    }
    for (let i = 0; i < 26; i++) { const x = R.r(0, W), d = i % 2 ? 36 : -35; c.fillStyle = i % 2 ? 'rgba(104,104,68,0.85)' : 'rgba(126,120,74,0.85)'; ell(c, x, mid(x) + d, R.r(16, 46), R.r(2, 5)); c.fill(); } // peat creeping over the edges
    for (let i = 0; i < 130; i++) { const y = 340 + Math.pow(R(), 0.9) * 250, x = R.r(0, W), s = persp(y); if (Math.abs(y - mid(x)) < 38) continue; c.strokeStyle = rgba(R() < 0.6 ? '#a8a860' : '#384838', R.r(0.3, 0.6)); c.lineWidth = 1.2 * s; for (let k = -1; k <= 1; k++) seg(c, x + k * 2 * s, y, x + k * 5 * s, y - R.r(4, 8) * s); }
    c.restore();
    // pilings and reeds along the water's edge
    for (let x = 6; x < W; x += R.r(13, 21)) { if (R() < 0.25) continue; const y = edge(x) + 2, h = R.r(6, 14); c.strokeStyle = '#4b3f3c'; c.lineWidth = 6; seg(c, x, y, x, y - h); c.strokeStyle = '#a08a60'; c.lineWidth = 1.6; seg(c, x + 1.6, y - 1, x + 1.6, y - h + 1); c.fillStyle = '#c4ac74'; ell(c, x, y - h - 1, 3.4, 1.7); c.fill(); }
    for (const [x, n, h] of [[30, 16, 46], [196, 12, 34], [368, 14, 36], [590, 12, 32], [944, 16, 48], [742, 10, 30]]) reeds(c, R, x, edge(x) + 4, n, h, ['#7e9a50', '#58784a', '#b0a85c', '#3e5f48'], 24);
    // near corners: broad leaves and a tangle of roots, below the walkable band
    for (const d of [0, 1]) { c.save(); if (d) { c.translate(W, 0); c.scale(-1, 1); } for (const [x, y, l, a, col] of [[-8, 612, 120, -0.5, '#2c4a40'], [-14, 604, 108, -0.98, '#355a44'], [20, 616, 96, -0.2, '#24403a'], [6, 618, 86, -0.75, '#4a7148']]) leaf(c, x, y, l, a, col); reeds(c, R, 34, 608, 12, 62, ['#2c4a40', '#3f6246'], 40); c.restore(); }
    c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = rad(c, sx, sy, 10, 560, [[0, 'rgba(255,232,160,0.26)'], [1, 'rgba(255,232,160,0)']]); c.fillRect(0, 0, W, H); c.restore();
    vignette(c, 0.32, '#1c3440');
  }
  function leaf(c, x, y, l, a, col) {
    c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.45, -l * 0.3, l, 0); c.quadraticCurveTo(l * 0.45, l * 0.2, 0, 0); c.fill();
    c.fillStyle = 'rgba(200,220,130,0.16)'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.45, -l * 0.3, l, 0); c.lineTo(0, 0); c.fill(); c.strokeStyle = 'rgba(210,220,140,0.35)'; c.lineWidth = 1.4; seg(c, 4, 0, l * 0.94, 0); c.restore();
  }
  function lanternTree(c, R, x, y) { // the hollow tree: lamps burn inside its trunk
    const D = '#33333c', M = '#544a48', Lt = '#a08a5c';
    for (const [a, h, w] of [[-104, 46, 9], [-70, 70, 12], [72, 74, 13], [112, 50, 10], [-30, 64, 12], [36, 60, 12]]) limb(c, [[x + a * 0.2, y - h - 40, w * 1.4], [x + a * 0.5, y - h * 0.55, w], [x + a * 1.02, y + 2, w * 0.34]], a < 0 ? mix(M, Lt, 0.2) : D);
    limb(c, [[x, y - 34, 40], [x + 6, y - 110, 33], [x - 4, y - 190, 32], [x + 8, y - 262, 40], [x + 14, y - 330, 50]], M);
    limb(c, [[x + 24, y - 40, 18], [x + 26, y - 120, 13], [x + 18, y - 200, 13], [x + 30, y - 330, 26]], D);
    limb(c, [[x - 28, y - 50, 5], [x - 22, y - 120, 4], [x - 30, y - 190, 4], [x - 24, y - 320, 6]], Lt);
    for (let i = 0; i < 30; i++) { const a = R.r(-28, 34), b = R.r(50, 300); c.strokeStyle = rgba(R() < 0.6 ? '#26242e' : '#b8a070', 0.4); c.lineWidth = R.r(0.8, 2); c.beginPath(); c.moveTo(x + a, y - b); c.quadraticCurveTo(x + a + R.r(-4, 4), y - b + 16, x + a + R.r(-4, 4), y - b + R.r(24, 46)); c.stroke(); }
    // the hollow
    const hx = x + 2, hy = y - 112; glow(c, hx, hy, 74, '#ffb84a', 0.5); c.fillStyle = '#1f1a26'; smooth(c, [[hx - 17, hy + 26], [hx - 18, hy - 8], [hx - 6, hy - 40], [hx + 6, hy - 42], [hx + 17, hy - 12], [hx + 15, hy + 26], [hx, hy + 34]]); c.fill();
    c.fillStyle = lin(c, 0, hy - 40, 0, hy + 30, [[0, '#a8562c'], [0.6, '#ffb84a'], [1, '#ffe6a0']]); smooth(c, [[hx - 12, hy + 24], [hx - 13, hy - 6], [hx - 3, hy - 32], [hx + 5, hy - 33], [hx + 12, hy - 10], [hx + 11, hy + 24], [hx, hy + 29]]); c.fill();
    c.fillStyle = '#5a2f2c'; for (const q of [[-6, 8], [5, -4], [0, 20]]) { c.fillRect(hx + q[0] - 3, hy + q[1] - 5, 6, 9); } L0.hollow = [hx, hy];
    // shelves of fungus
    for (const [a, b, w] of [[-34, 62, 24], [-32, 82, 17], [40, 148, 24], [38, 168, 17], [-34, 170, 20]]) { c.fillStyle = '#6d3552'; c.beginPath(); c.ellipse(x + a, y - b, w, 7, 0, Math.PI, TAU); c.fill(); c.fillStyle = '#e2cf9a'; c.beginPath(); c.ellipse(x + a, y - b, w, 3.4, 0, 0, Math.PI); c.fill(); }
    // branches and canopy
    for (const p of [[[x - 6, y - 250, 17], [x - 74, y - 292, 11], [x - 160, y - 284, 6], [x - 210, y - 262, 2.5]], [[x + 16, y - 240, 16], [x + 72, y - 286, 11], [x + 160, y - 284, 6]], [[x - 16, y - 214, 8], [x - 58, y - 236, 5], [x - 98, y - 226, 2]]]) limb(c, p, M);
    for (const [a, b, w, h, k] of [[60, 14, 170, 46, 0], [-60, 8, 190, 44, 0], [-150, 34, 96, 26, 1], [20, 44, 120, 30, 1], [118, 48, 110, 32, 1], [-60, 38, 104, 26, 2], [80, 26, 120, 24, 2]]) {
      const p = []; for (let i = 0; i < 16; i++) { const q = (i / 16) * TAU, r = R.r(0.84, 1.12); p.push([x + a + Math.cos(q) * w * r, b + Math.sin(q) * h * r]); } c.fillStyle = ['#2c4640', '#3f5f45', '#628049'][k]; smooth(c, p); c.fill();
      for (let i = 0; i < w / 5; i++) { const q = x + a + R.r(-0.95, 0.95) * w; c.strokeStyle = rgba(['#2c4640', '#3f5f45', '#7c9450'][k], 0.85); c.lineWidth = R.r(1, 2.6); const l = R.r(12, 54); c.beginPath(); c.moveTo(q, b + h * 0.4); c.quadraticCurveTo(q + 2, b + h * 0.4 + l * 0.6, q + R.r(-3, 3), b + h * 0.4 + l); c.stroke(); }
      for (let i = 0; i < 26; i++) { const u = R.r(0, TAU), r = Math.sqrt(R()); c.fillStyle = rgba(k ? '#a2ae5c' : '#58764c', 0.5); ell(c, x + a + Math.cos(u) * w * r * 0.9, b + Math.sin(u) * h * r * 0.8, R.r(5, 12), R.r(2, 4)); c.fill(); }
    }
    for (const [a, b, l] of [[-196, y - 264, 40], [-150, y - 284, 54], [-96, y - 288, 66], [-62, y - 234, 26], [86, y - 288, 60], [130, y - 284, 82]]) L0.lamps.push([x + a, b, l, 1.05]);
  }
  function lampSprite() { // hanging gourd lamp, 40x56, hook at (20, 4)
    if (L0.spr) return L0.spr; const s = L0.spr = mk(40, 56), x = s.getContext('2d');
    x.strokeStyle = '#4a3a36'; x.lineWidth = 2; x.beginPath(); x.arc(20, 8, 4, Math.PI, 0); x.stroke(); x.fillStyle = '#5b3550'; poly(x, [[11, 17], [16, 9], [24, 9], [29, 17]]); x.fill();
    x.fillStyle = rad(x, 19, 28, 1, 14, [[0, '#fff8d4'], [0.5, '#ffd470'], [1, '#ec9436']]); smooth(x, [[10, 18], [30, 18], [34, 30], [26, 42], [14, 42], [6, 30]]); x.fill(); x.strokeStyle = 'rgba(120,52,40,0.55)'; x.lineWidth = 1.2; for (const k of [-5.5, 0, 5.5]) { x.beginPath(); x.moveTo(20 + k * 0.7, 17); x.quadraticCurveTo(20 + k * 1.9, 30, 20 + k * 0.6, 42); x.stroke(); }
    x.fillStyle = '#5b3550'; x.fillRect(14, 40.5, 12, 3); x.strokeStyle = '#c9a866'; x.lineWidth = 1.6; for (const k of [-3, 0, 3]) seg(x, 20 + k, 44, 20 + k, 51); return s;
  }
  function hang(c, q, t, i) {
    const a = Math.sin(t * 0.9 + i * 1.7) * 0.07 + Math.sin(t * 0.37 + i) * 0.03, s = q[3] * 0.62, x = q[0] + Math.sin(a) * q[2], y = q[1] + Math.cos(a) * q[2];
    c.globalAlpha = 1; c.strokeStyle = '#4a3c38'; c.lineWidth = 1.2; seg(c, q[0], q[1], x, y); c.save(); c.translate(x, y); c.rotate(-a); c.scale(s, s); c.drawImage(L0.spr, -20, -4); c.restore();
    return [x, y + 26 * s, 34 * q[3]];
  }
  let D0 = null;
  function liveVillage(c, t, rnd) {
    if (!D0) { const R = mkR(rnd, 9302); D0 = { m: mkMist(R, 6, 246, 330), g: mkMist(R, 3, 360, 540), f: mkFlies(R, 14, 270, 560), r: Array.from({ length: 9 }, () => ({ x: R.r(330, 620), y: R.r(276, 314), r: R.r(16, 34), T: R.r(5, 9), p: R.r(0, 9) })) }; lampSprite(); }
    // slow glitter of the sun path
    c.fillStyle = '#fffad2'; for (let i = 0; i < 16; i++) { const k = i / 16, y = 268 + k * 48; c.globalAlpha = 0.34 * Math.max(0, Math.sin(t * 1.3 + i * 2.4)); const w = 8 + 22 * k; c.fillRect(L0.sun[0] + Math.sin(i * 5.3) * (12 + 34 * k) - w / 2, y, w, 1.5); }
    ripples(c, D0.r, t, '#f4f6be', 0.5);
    mist(c, D0.m, t, '#f2e8ae', 0.4);
    // a flat boat on its line, bobbing
    const b = L0.boat, by = b[1] + Math.sin(t * 0.8) * 1.4; c.globalAlpha = 1; c.save(); c.translate(b[0] + Math.sin(t * 0.21) * 9, by); c.rotate(Math.sin(t * 0.8 + 1) * 0.018);
    c.fillStyle = 'rgba(24,52,46,0.4)'; ell(c, 0, 5, 44, 4.4); c.fill(); c.fillStyle = '#4e3340'; c.beginPath(); c.moveTo(-42, -5); c.quadraticCurveTo(-26, 7, 0, 7); c.quadraticCurveTo(28, 7, 46, -8); c.quadraticCurveTo(20, -1, -42, -5); c.fill(); c.strokeStyle = '#c79a68'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-42, -5); c.quadraticCurveTo(12, 0, 46, -8); c.stroke(); c.strokeStyle = '#4a3c38'; c.lineWidth = 2; c.beginPath(); c.moveTo(-28, -2); c.lineTo(-28, -30); c.quadraticCurveTo(-28, -36, -20, -36); c.stroke();
    c.fillStyle = '#93804e'; ell(c, 10, -4, 13, 5); c.fill(); c.scale(0.5, 0.5); c.drawImage(L0.spr, -60, -74); c.restore();
    const gl = [[b[0] - 19 + Math.sin(t * 0.21) * 9, by - 22, 30]]; L0.line.forEach((q, i) => gl.push(hang(c, q, t, i))); L0.lamps.forEach((q, i) => gl.push(hang(c, q, t, i + 7)));
    c.globalCompositeOperation = 'lighter';
    gl.forEach((q, i) => { lglow(c, q[0], q[1], q[2], q[2], '#ffa63c', 0.34 + 0.07 * Math.sin(t * 2.3 + i * 1.9)); }); L0.line.forEach((q, i) => lglow(c, q[0], 300 + (i % 2) * 5, 13, 6, '#ffc460', 0.34 + 0.1 * Math.sin(t * 1.9 + i)));
    lglow(c, L0.hollow[0], L0.hollow[1], 58, 66, '#ffa63c', 0.2 + 0.07 * Math.sin(t * 1.7)); wander(c, D0.f, t, '#d8ff70', 9, 0.6);
    c.globalCompositeOperation = 'source-over'; mist(c, D0.g, t, '#e4e0a4', 0.13);
  }

  // ====================================================================== swamp_1 · the cap forest
  // One giant mushroom. (x, y) = foot, cy = rim height, rx/ry = rim ellipse (we stand below it), dh = dome height.
  const L1 = { gills: [], pools: [] };
  function cap(c, R, o) {
    const f = (q) => mix(q, o.haze || '#5f8f92', o.hz || 0), { x, y, cx, cy, rx, ry, dh, sw } = o, P = o.P, lw = Math.max(0.5, rx / 150);
    // stalk: bone, fluted, lit from the gills above
    const mid = [lerp(x, cx, 0.5) + (o.bow || 0), lerp(y, cy, 0.5)], st = [[x, y + 4, sw * 1.5], [x + (mid[0] - x) * 0.3, lerp(y, cy, 0.16), sw * 1.02], [mid[0], mid[1], sw * 0.8], [cx, cy + ry * 0.2, sw * 0.95]];
    const shp = (d, k) => st.map((q) => [q[0] + d * q[2], q[1], q[2] * k]);
    limb(c, st, lin(c, 0, cy, 0, y, [[0, f(P.stLit)], [0.35, f(P.st)], [1, f(P.stSh)]]));
    limb(c, shp(0.62, 0.38), rgba(f(P.stSh), 0.75)); limb(c, shp(-0.74, 0.14), rgba(f(P.stLit), 0.7));
    c.lineWidth = lw; for (let i = 0; i < 9; i++) { const d = R.r(-0.8, 0.8), q = shp(d, 0); c.strokeStyle = rgba(f(R() < 0.6 ? P.stSh : P.stLit), 0.5); c.beginPath(); c.moveTo(q[0][0], q[0][1]); c.quadraticCurveTo(q[1][0], q[1][1], (q[1][0] + q[2][0]) / 2, (q[1][1] + q[2][1]) / 2); c.quadraticCurveTo(q[2][0], q[2][1], lerp(q[2][0], q[3][0], R.r(0.3, 1)), lerp(q[2][1], q[3][1], R.r(0.3, 1))); c.stroke(); }
    // dome behind the rim
    const dome = () => { c.beginPath(); c.moveTo(cx - rx, cy); c.bezierCurveTo(cx - rx * 1.02, cy - dh * 0.62, cx - rx * 0.56, cy - dh, cx + rx * 0.02, cy - dh); c.bezierCurveTo(cx + rx * 0.58, cy - dh, cx + rx * 1.02, cy - dh * 0.6, cx + rx, cy); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); c.closePath(); };
    c.fillStyle = lin(c, cx - rx * 0.5, cy - dh, cx + rx * 0.5, cy + ry, [[0, f(P.capLit)], [0.4, f(P.cap)], [1, f(P.capSh)]]); dome(); c.fill();
    c.save(); dome(); c.clip();
    for (let k = 1; k < 4; k++) { c.strokeStyle = rgba(f(P.capSh), 0.4); c.lineWidth = lw * 2; c.beginPath(); c.ellipse(cx, cy - dh * 0.06 * k, rx * (1 - k * 0.03), dh * (1 - k * 0.2), 0, Math.PI, TAU); c.stroke(); }
    if (o.warts) for (let k = 0; k < 3; k++) { // torn scales in three rings, finer towards the crown
      const m = Math.round(o.warts * [0.42, 0.6, 0.74][k]), v = [0.16, 0.44, 0.76][k];
      for (let i = 0; i < m; i++) {
        const u = ((i + R.r(0.25, 0.75)) / m) * 2 - 1, uu = u * [0.7, 0.84, 0.93][k], yT = cy - dh * Math.pow(1 - Math.pow(Math.abs(uu), 2.3), 0.62), yB = cy - ry * Math.sqrt(1 - uu * uu), wx = cx + uu * rx, wy = lerp(yT, yB, v + R.r(-0.05, 0.05)), s = rx * [0.026, 0.034, 0.04][k] * R.r(0.75, 1.2) * (1 - 0.3 * Math.abs(uu));
        c.save(); c.translate(wx, wy); c.rotate(-uu * 1.1); for (const [d, col] of [[s * 0.22, rgba(f(P.capSh), 0.6)], [0, rgba(f(P.wart), 0.88)]]) { c.fillStyle = col; c.beginPath(); c.moveTo(-s, d - s * 0.3); c.quadraticCurveTo(0, d - s * 0.75, s, d - s * 0.3); c.quadraticCurveTo(s * 0.7, d + s * 0.45, 0, d + s * 0.8); c.quadraticCurveTo(-s * 0.7, d + s * 0.45, -s, d - s * 0.3); c.fill(); } c.restore();
      }
    }
    c.restore();
    // the underside
    c.save(); ell(c, cx, cy, rx * 0.985, ry); c.clip(); c.fillStyle = f(P.gillSh); c.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    c.save(); c.translate(cx, cy + ry * 0.12); c.scale(1, ry / rx); c.fillStyle = rad(c, 0, 0, sw * 0.4, rx, [[0, f(P.glow)], [0.3, rgba(f(P.gill), 0.95)], [0.75, rgba(f(P.gill), 0.35)], [1, rgba(f(P.gill), 0.1)]]); c.fillRect(-rx, -rx * 1.4, rx * 2, rx * 2.8); c.restore();
    const n = o.n || 60; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.02, r0 = i % 2 ? 0.42 : 0.16, px = Math.cos(a), py = Math.sin(a); c.fillStyle = rgba(f(P.gillSh), 0.62); const d = 0.022; poly(c, [[cx + px * rx * r0, cy + ry * 0.12 + py * ry * r0], [cx + Math.cos(a - d) * rx, cy + Math.sin(a - d) * ry], [cx + Math.cos(a + d) * rx, cy + Math.sin(a + d) * ry]]); c.fill(); }
    c.restore();
    // collar where the stalk meets the cap, rim light
    c.fillStyle = f(P.stLit); ell(c, cx, cy + ry * 0.14, sw * 1.05, Math.max(1.5, ry * 0.2)); c.fill();
    limb(c, [[cx, cy + ry * 0.12, sw * 0.93], [lerp(cx, mid[0], 0.35), lerp(cy, mid[1], 0.35), sw * 0.86], [lerp(cx, mid[0], 0.7), lerp(cy, mid[1], 0.7), sw * 0.8]], lin(c, 0, cy, 0, mid[1], [[0, rgba(f(P.glow), 0.9)], [1, rgba(f(P.glow), 0)]]));
    c.strokeStyle = f(P.capSh); c.lineWidth = lw * 3.4; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0.03, Math.PI - 0.03); c.stroke(); c.strokeStyle = rgba(f(P.glow), 0.75); c.lineWidth = lw * 1.2; c.beginPath(); c.ellipse(cx, cy - lw * 1.4, rx * 0.985, ry, 0, 0.1, Math.PI - 0.1); c.stroke();
    c.strokeStyle = rgba(f('#f2c8d8'), 0.45); c.lineWidth = lw * 1.6; c.beginPath(); c.moveTo(cx - rx * 0.93, cy - dh * 0.4); c.bezierCurveTo(cx - rx * 0.75, cy - dh * 0.86, cx - rx * 0.4, cy - dh * 0.985, cx, cy - dh * 0.985); c.stroke();
    if (o.skirt) { const a = lerp(cy, y, 0.3), q = lerp(cx, mid[0], 0.62); c.fillStyle = f(P.stSh); const p = [[q - sw * 0.8, a - sw * 0.4]]; for (let i = 0; i <= 14; i++) p.push([q + (i / 7 - 1) * sw * 1.7, a + sw * (0.35 + (i % 2) * 0.32) - Math.pow(i / 7 - 1, 2) * sw * 0.1]); p.push([q + sw * 0.8, a - sw * 0.4]); smooth(c, p); c.fill(); c.fillStyle = f(P.stLit); smooth(c, p.map((v) => [q + (v[0] - q) * 0.94 - sw * 0.05, v[1] - sw * 0.12])); c.fill(); c.strokeStyle = rgba(f(P.stSh), 0.5); c.lineWidth = lw; for (let i = 1; i < 14; i++) seg(c, q + (i / 7 - 1) * sw * 0.8, a - sw * 0.35, q + (i / 7 - 1) * sw * 1.5, a + sw * 0.2); }
  }
  const PLUM = { capLit: '#b0587e', cap: '#7a3566', capSh: '#3a1d48', wart: '#e6cfa8', gill: '#a6d84e', gillSh: '#27434c', glow: '#ecff9c', st: '#b9a894', stLit: '#eee2bc', stSh: '#5d4c68' };
  const TEAL = { capLit: '#4d9c94', cap: '#286470', capSh: '#173348', wart: '#c8dfb0', gill: '#5fdcb4', gillSh: '#1e3a52', glow: '#d2ffe0', st: '#a3a49c', stLit: '#dfe8cc', stSh: '#48506a' };
  const BONE = { capLit: '#e8d2a4', cap: '#b48a78', capSh: '#69465e', wart: '#7a3a5e', gill: '#ff9ec0', gillSh: '#5a2c52', glow: '#ffe6dc', st: '#b7a48f', stLit: '#efe0c0', stSh: '#5d4c68' };
  function sprout(c, R, x, y, s, P) { // knee-high mushrooms, flat and quick
    soft(c, x, y, 13 * s, 3.6 * s, '#160e2c', 0.5); limb(c, [[x, y, 3.4 * s], [x + R.r(-2, 2) * s, y - 9 * s, 2.3 * s], [x, y - 18 * s, 2.6 * s]], P.stLit);
    c.fillStyle = P.gillSh; ell(c, x, y - 17 * s, 11 * s, 3 * s); c.fill(); c.fillStyle = P.gill; ell(c, x, y - 16.6 * s, 7 * s, 1.8 * s); c.fill();
    c.fillStyle = lin(c, x - 10 * s, 0, x + 11 * s, 0, [[0, P.capLit], [0.6, P.cap], [1, P.capSh]]); c.beginPath(); c.moveTo(x - 11.6 * s, y - 17 * s); c.bezierCurveTo(x - 11 * s, y - 28 * s, x - 4 * s, y - 32 * s, x, y - 32 * s); c.bezierCurveTo(x + 5 * s, y - 32 * s, x + 11 * s, y - 27 * s, x + 11.6 * s, y - 17 * s); c.quadraticCurveTo(x, y - 20 * s, x - 11.6 * s, y - 17 * s); c.fill();
    c.strokeStyle = rgba(P.wart, 0.55); c.lineWidth = 1.1 * s; c.beginPath(); c.moveTo(x - 10.4 * s, y - 21 * s); c.quadraticCurveTo(x, y - 24.5 * s, x + 10.4 * s, y - 21 * s); c.stroke(); c.strokeStyle = rgba(P.wart, 0.3); c.beginPath(); c.moveTo(x - 7.6 * s, y - 26.5 * s); c.quadraticCurveTo(x, y - 29 * s, x + 7.6 * s, y - 26.5 * s); c.stroke();
  }
  function paintCaps(c, rnd) {
    const R = mkR(rnd, 9311), HZ = '#6fa395'; L1.gills.length = 0;
    c.fillStyle = lin(c, 0, 0, 0, 322, [[0, '#1b1838'], [0.35, '#38305e'], [0.7, '#4f6d84'], [1, '#a4cb9c']]); c.fillRect(0, 0, W, 330);
    glow(c, 400, 262, 330, '#cfeaa4', 0.55); glow(c, 400, 230, 130, '#f4ffd0', 0.35);
    const P = [PLUM, TEAL, BONE];
    const row = (list, hz) => { for (const q of list) cap(c, R, { x: q[0], y: 318, cx: q[0] + (q[6] || 0), cy: q[1], rx: q[2], ry: q[2] * (0.05 + (312 - q[1]) / 1100), dh: q[2] * q[3], sw: q[4], P: P[q[5]], hz, haze: HZ, n: hz > 0.5 ? 26 : 40, warts: hz > 0.5 ? 0 : 7 }); c.fillStyle = lin(c, 0, 150, 0, 320, [[0, rgba('#a8cc9e', 0)], [1, rgba('#a8cc9e', hz * 0.72)]]); c.fillRect(0, 100, W, 224); };
    row([[52, 196, 44, 0.7, 5, 1], [246, 172, 52, 0.62, 6, 0, 6], [330, 226, 34, 0.8, 4, 1], [420, 190, 42, 0.9, 5, 2, -4], [486, 236, 26, 0.7, 3, 0], [560, 214, 34, 0.6, 4, 1], [756, 176, 56, 0.6, 7, 0, 8], [842, 214, 40, 0.8, 5, 2], [930, 190, 44, 0.7, 5, 1]], 0.76);
    row([[300, 128, 78, 0.56, 9, 1, 10], [402, 246, 42, 0.8, 6, 0, 4], [474, 156, 58, 0.72, 8, 0, -8], [838, 126, 84, 0.52, 10, 1, -14], [742, 236, 46, 0.7, 7, 2, 6]], 0.5);
    // ---- ground: a mat of threads over dark soil
    const top = []; for (let x = -10; x <= W + 10; x += 12) top.push([x, 318 + Math.sin(x * 0.013 + 1) * 6 + Math.sin(x * 0.05) * 1.6]);
    c.fillStyle = lin(c, 0, 310, 0, H, [[0, '#7d8f8c'], [0.1, '#5f6480'], [0.45, '#4a456a'], [1, '#2e2a4c']]); poly(c, top.concat([[W + 10, H + 10], [-10, H + 10]])); c.fill();
    c.save(); poly(c, top.concat([[W + 10, H + 10], [-10, H + 10]])); c.clip();
    for (let i = 0; i < 80; i++) { const y = 322 + Math.pow(R(), 0.85) * 280, s = persp(y); soft(c, R.r(-40, W + 40), y, R.r(60, 180) * s, R.r(7, 17) * s, R.pick(['#2c2848', '#6e5f84', '#3c5264', '#54406a']), R.r(0.14, 0.32)); }
    soft(c, 566, 402, 330, 74, '#b4dc78', 0.3); soft(c, 150, 372, 190, 40, '#6fdcb8', 0.26); soft(c, 900, 400, 150, 44, '#ff9ec0', 0.18); soft(c, 566, 380, 170, 34, '#e4ffa4', 0.22);
    const thread = (x, y, a, len, w, d) => { // soft branching cords running out from the giants' feet
      const p = [[x, y]]; let l = 0, bend = R.r(-0.09, 0.09); while (l < len) { const q = 22 * persp(y) + 5; a += bend + R.r(-0.07, 0.07); if (R() < 0.2) bend = -bend; x += Math.cos(a) * q; y += Math.sin(a) * q * 0.42; if (y < 330) break; p.push([x, y]); l += q; if (d && R() < 0.2) thread(x, y, a + (R() < 0.5 ? 1 : -1) * R.r(0.3, 0.6), (len - l) * R.r(0.4, 0.8), w * 0.62, d - 1); }
      if (p.length < 3) return; const go = (dy) => { c.beginPath(); c.moveTo(p[0][0], p[0][1] + dy); for (let k = 1; k < p.length - 1; k++) c.quadraticCurveTo(p[k][0], p[k][1] + dy, (p[k][0] + p[k + 1][0]) / 2, (p[k][1] + p[k + 1][1]) / 2 + dy); c.stroke(); };
      c.strokeStyle = 'rgba(26,20,48,0.17)'; c.lineWidth = w * 1.6; go(w * 0.8); c.strokeStyle = 'rgba(206,190,196,0.2)'; c.lineWidth = w; go(0); for (let k = 3; k < p.length; k += 4) { soft(c, p[k][0], p[k][1], 11, 5, '#c8f07a', 0.34); c.fillStyle = 'rgba(232,250,170,0.6)'; ell(c, p[k][0], p[k][1], 2, 1.1); c.fill(); }
    };
    for (const [x, y, n, l, a0, a1] of [[566, 350, 5, 520, 0.16, 2.98], [142, 344, 4, 380, 0.1, 2.7], [908, 346, 4, 340, 0.8, 3.0]]) for (let i = 0; i < n; i++) { const a = lerp(a0, a1, (i + R.r(0.3, 0.7)) / n); thread(x + Math.cos(a) * 60, y + Math.sin(a) * 8, a, l * R.r(0.6, 1), R.r(2.4, 4), 1); }
    for (let i = 0; i < 320; i++) { const y = 326 + Math.pow(R(), 0.9) * 270; c.fillStyle = rgba(R() < 0.4 ? '#d8f09c' : '#e8dcd8', R.r(0.12, 0.4)); const s = R.r(0.5, 1.5) * persp(y) * 1.3; ell(c, R.r(0, W), y, s, s * 0.6); c.fill(); }
    c.restore();
    // near giants. The hero stands behind the ground's centre
    const near = [{ x: 142, y: 338, cx: 128, cy: 176, rx: 168, ry: 34, dh: 92, sw: 21, bow: 16, P: TEAL, n: 74, warts: 16, hz: 0.1, haze: HZ, skirt: 1 }, { x: 566, y: 344, cx: 590, cy: 118, rx: 262, ry: 58, dh: 112, sw: 36, bow: -20, P: PLUM, n: 104, warts: 26, skirt: 1 }, { x: 908, y: 340, cx: 918, cy: 214, rx: 118, ry: 22, dh: 70, sw: 17, bow: -10, P: BONE, n: 60, warts: 12, skirt: 1 }];
    for (const o of near) { soft(c, o.x, o.y + 3, o.sw * 5, 9, '#17102e', 0.6); cap(c, R, o); L1.gills.push([o.cx, o.cy, o.rx, o.ry, o.P.gill, o.y]); for (let i = 0; i < 9; i++) { const a = R.r(-1, 1); limb(c, [[o.x + a * o.sw, o.y - o.sw * 0.7, o.sw * 0.22], [o.x + a * o.sw * 1.8, o.y - 3, o.sw * 0.13], [o.x + a * o.sw * 2.9, o.y + 5 - Math.abs(a) * 4, 0.6]], mix(o.P.st, o.P.stSh, 0.35 + a * 0.35)); } }
    // shelf steps winding up the hero's stalk, one lamp-like bracket at each turn
    L1.steps = [[-46, 300, 24], [42, 274, 22], [-40, 246, 21], [38, 218, 18]]; for (const [a, y, w] of L1.steps) { c.fillStyle = '#51264e'; c.beginPath(); c.ellipse(560 + a, y, w, 9, 0, Math.PI, TAU); c.fill(); c.fillStyle = '#a65a78'; c.beginPath(); c.ellipse(560 + a - 2, y - 1, w * 0.8, 6.4, 0, Math.PI, TAU); c.fill(); c.fillStyle = '#d9ff94'; c.beginPath(); c.ellipse(560 + a, y, w, 4, 0, 0, Math.PI); c.fill(); }
    // small ones along the back edge, and corners in front of the band
    for (const [x, y, s, k] of [[30, 338, 0.9, 0], [58, 342, 0.6, 0], [232, 334, 0.8, 2], [252, 338, 1.1, 2], [276, 336, 0.6, 2], [396, 330, 0.7, 1], [418, 334, 0.9, 1], [676, 338, 1, 1], [700, 342, 0.7, 1], [724, 338, 0.55, 1], [820, 338, 0.9, 0], [844, 342, 0.6, 0], [476, 338, 0.8, 0]]) sprout(c, R, x, y, s, P[k]);
    for (const [x, y, s, k] of [[8, 606, 2.6, 0], [64, 612, 1.7, 2], [104, 612, 1.1, 0], [950, 610, 2.7, 1], [892, 614, 1.7, 0], [848, 612, 1.1, 1]]) sprout(c, R, x, y, s, P[k]);
    vignette(c, 0.5, '#120c2a');
  }
  let D1 = null;
  function liveCaps(c, t, rnd) {
    if (!D1) { const R = mkR(rnd, 9312), sp = []; for (let i = 0; i < 74; i++) { const n = i / 74; sp.push({ x: R.r(0, W), s: R.r(1, 1.6 + n * 2), v: R.r(9, 20) * (0.6 + n * 0.8), w: R.r(8, 26), f: R.r(0.25, 0.6), p: R.r(0, TAU), o: R.r(0, 600) }); } D1 = { sp, m: mkMist(R, 6, 270, 350), g: mkMist(R, 3, 380, 560) }; }
    c.globalCompositeOperation = 'lighter';
    L1.gills.forEach((g, i) => { const k = 0.5 + 0.5 * Math.sin(t * 0.6 + i * 2.1); lglow(c, g[0], g[1] + g[3] * 0.3, g[2] * 0.95, g[3] * 1.25, g[4], 0.14 + 0.26 * k); lglow(c, g[0], g[5] + 46, g[2] * 0.9, 34, g[4], 0.05 + 0.08 * k); });
    L1.steps.forEach((s, i) => lglow(c, 560 + s[0], s[1] + 2, 26, 12, '#c8ff70', 0.24 + 0.24 * Math.max(0, Math.sin(t * 1.1 - i * 0.9))));
    // veils of spore light under the hero cap
    for (let i = 0; i < 5; i++) lglow(c, 420 + i * 88 + Math.sin(t * 0.2 + i) * 12, 246, 30, 130, '#b8e878', 0.08 + 0.05 * Math.sin(t * 0.5 + i * 1.7));
    c.globalCompositeOperation = 'source-over'; mist(c, D1.m, t, '#bcd8b0', 0.32); mist(c, D1.g, t, '#a59cc4', 0.13);
    for (let i = 0; i < D1.sp.length; i++) { const s = D1.sp[i], y = (s.o + s.v * t) % 620 - 10, x = s.x + Math.sin(t * s.f + s.p) * s.w, k = 0.55 + 0.35 * Math.sin(t * 0.9 + s.p); if (s.s > 1.9) lglow(c, x, y, s.s * 4.4, s.s * 4.4, '#d6f58c', k * 0.6); c.globalAlpha = k; c.fillStyle = '#f6ffd2'; c.beginPath(); c.arc(x, y, s.s, 0, TAU); c.fill(); }
  }

  // ====================================================================== swamp_2 · the drowned crater garden
  const L2 = { falls: [[204, 134, 286, 15], [880, 136, 288, 19]], bud: [] };
  function pad(c, x, y, rx, ry, P, rim, a0) { // a floating pad with its turned-up edge
    c.fillStyle = 'rgba(4,22,30,0.5)'; ell(c, x, y + rim * 0.9, rx * 1.03, ry * 1.12); c.fill();
    c.fillStyle = P.under; ell(c, x, y, rx, ry); c.fill(); c.beginPath(); c.moveTo(x - rx, y); c.lineTo(x - rx * 1.02, y - rim); c.ellipse(x, y - rim, rx * 1.02, ry * 1.02, 0, Math.PI, 0, true); c.lineTo(x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, Math.PI); c.fillStyle = lin(c, 0, y, 0, y + ry, [[0, P.under], [1, mix(P.under, '#f0a0b8', 0.18)]]); c.fill();
    c.fillStyle = P.rim; ell(c, x, y - rim, rx * 1.02, ry * 1.02); c.fill(); c.fillStyle = lin(c, 0, y - ry, 0, y + ry, [[0, P.lo], [1, P.hi]]); ell(c, x, y - rim * 0.72, rx * 0.95, ry * 0.9); c.fill();
    c.save(); ell(c, x, y - rim * 0.72, rx * 0.95, ry * 0.9); c.clip(); c.strokeStyle = rgba(P.vein, 0.5); c.lineWidth = Math.max(0.6, rx * 0.012); for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + (a0 || 0); seg(c, x, y - rim * 0.72, x + Math.cos(a) * rx, y - rim * 0.72 + Math.sin(a) * ry); } c.restore();
  }
  function lily(c, x, y, s, k) { // k: 0 closed bud .. 1 open flower
    const pet = (a, l, w, col0, col1) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = lin(c, 0, 0, 0, -l, [[0, col0], [1, col1]]); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-w, -l * 0.35, -w * 0.8, -l * 0.8, 0, -l); c.bezierCurveTo(w * 0.8, -l * 0.8, w, -l * 0.35, 0, 0); c.fill(); c.strokeStyle = 'rgba(255,235,235,0.35)'; c.lineWidth = Math.max(0.6, s * 0.02); seg(c, 0, -l * 0.15, 0, -l * 0.86); c.restore(); };
    for (const q of [-1.35, 1.35, -1.02, 1.02, -0.66, 0.66, -0.3, 0.3, 0]) pet(q * k, s * (1 - Math.abs(q) * 0.12), s * 0.24, '#8d2f66', '#f2a6bd');
    for (const q of [-0.85, 0.85, -0.45, 0.45, 0]) pet(q * k, s * 0.72, s * 0.19, '#c85a86', '#ffe0d8');
    if (k > 0.6) glow(c, x, y - s * 0.32, s * 0.5, '#ffe68a', 0.75); c.fillStyle = '#2c5c4c'; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x, y + s * 0.05); c.quadraticCurveTo(x + d * s * 0.5, y + s * 0.02, x + d * s * 0.62, y - s * 0.2); c.quadraticCurveTo(x + d * s * 0.2, y - s * 0.16, x, y + s * 0.05); c.fill(); }
  }
  const rimPt = (x, y) => { // the walkable pad's far edge: a flattened, very wide ellipse
    const u = Math.abs((x - 540) / 720); return 500 - 162 * Math.pow(Math.max(0, 1 - Math.pow(u, 3)), 1 / 3) + (y || 0);
  };
  function vine(c, R, p, w, P) { // great curling stem with leaflets
    const n = bez(p, 26); limb(c, n.map((q, i) => [q[0], q[1], w * (1 - i / 30)]), P.sh); limb(c, n.map((q, i) => [q[0] - w * 0.3 * (1 - i / 30), q[1], w * 0.55 * (1 - i / 30)]), P.mid); limb(c, n.map((q, i) => [q[0] - w * 0.55 * (1 - i / 30), q[1], w * 0.12]), P.lit);
    for (let i = 4; i < 26; i += 2) { const q = n[i], d = i % 4 ? 1 : -1; c.save(); c.translate(q[0], q[1]); c.rotate(d * 0.9 + (i / 26) * 0.9 * (p[3][0] > p[0][0] ? 1 : -1)); const l = w * R.r(1.8, 3); c.fillStyle = d > 0 ? P.sh : P.mid; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-l * 0.4, -l * 0.6, 0, -l); c.quadraticCurveTo(l * 0.4, -l * 0.5, 0, 0); c.fill(); c.restore(); }
  }
  function paintCrater(c, rnd) {
    const R = mkR(rnd, 9321), WL = 288; L2.bud.length = 0;
    c.fillStyle = lin(c, 0, 0, 0, 200, [[0, '#8fc4a2'], [0.5, '#d6e8a8'], [1, '#f8f2c0']]); c.fillRect(0, 0, W, 240);
    glow(c, 560, 70, 300, '#fffbd8', 0.75);
    for (let i = 0; i < 16; i++) { const y = R.r(44, 130), w = R.r(120, 300), x = R.r(180, 780); c.fillStyle = rgba('#ffffff', R.r(0.1, 0.28)); smooth(c, [[x, y], [x + w * 0.4, y - 6], [x + w, y + 1], [x + w * 0.5, y + 5]]); c.fill(); }
    // crater wall: three rings of rock, far one low and pale
    const wall = (f, col, lit, dk, base, cw) => {
      const pts = []; let x = -10; while (x < W + 10) { const w = R.r(cw * 0.6, cw * 1.5), t0 = f(x) + R.r(-6, 6), t1 = f(Math.min(W + 10, x + w)) + R.r(-6, 6), v = clamp01(0.5 + 0.5 * Math.sin(x * 0.02 + cw) + R.r(-0.3, 0.3)); poly(c, [[x, t0], [x + w + 1, t1], [x + w + 1, base], [x, base]]); c.fillStyle = lin(c, 0, Math.min(t0, t1), 0, base, [[0, mix(col, lit, v * 0.75)], [0.5, mix(col, dk, 0.25 + 0.3 * (1 - v))], [1, dk]]); c.fill(); if (R() < 0.6) { const a = x + w * R.r(0.2, 0.7); poly(c, [[a, t0 + 8], [a + w * 0.3, t0 + 4], [a + w * 0.25, base], [a - 3, base]]); c.fillStyle = rgba(R() < 0.5 ? lit : dk, 0.22); c.fill(); } pts.push([x, t0], [x + w, t1]); x += w; }
      for (let k = 1; k < 5; k++) { c.strokeStyle = rgba(k % 2 ? dk : lit, 0.25); c.lineWidth = R.r(1.5, 4); c.beginPath(); for (let q = -10; q <= W + 10; q += 16) { const y = lerp(f(q), base, k / 5) + Math.sin(q * 0.03 + k * 2) * 4; q < 0 ? c.moveTo(q, y) : c.lineTo(q, y); } c.stroke(); }
      for (let i = 0; i < pts.length - 1; i += 1) { const p = pts[i]; c.fillStyle = mix('#8fae58', col, 0.25); smooth(c, [[p[0] - cw * 0.5, p[1] + 5], [p[0] - cw * 0.2, p[1] - R.r(3, 8)], [p[0] + cw * 0.3, p[1] - R.r(2, 7)], [p[0] + cw * 0.6, p[1] + 5], [p[0] + cw * 0.25, p[1] + R.r(8, 18)], [p[0] - cw * 0.1, p[1] + R.r(6, 12)]]); c.fill(); if (R() < 0.8) { const n = R.i(2, 5); for (let k = 0; k < n; k++) { c.strokeStyle = rgba(R() < 0.5 ? '#7c9c50' : '#2f5c4c', 0.8); c.lineWidth = R.r(1, 2.4); const a = p[0] + R.r(-cw, cw) * 0.6, l = R.r(20, 90); c.beginPath(); c.moveTo(a, p[1]); c.quadraticCurveTo(a + R.r(-5, 5), p[1] + l * 0.6, a + R.r(-3, 3), p[1] + l); c.stroke(); } } }
    };
    const bowl = (d0, d1) => (x) => { const u = Math.abs((x - 560) / 560); return lerp(d0, d1, Math.pow(clamp01(u), 1.7)); };
    wall(bowl(172, 96), '#7fae94', '#d4e6a4', '#5a948c', WL, 30); c.fillStyle = 'rgba(214,232,176,0.3)'; c.fillRect(0, 90, W, 200);
    wall(bowl(236, 6), '#3f7a6c', '#a8c878', '#1f4f58', WL, 40);
    for (const [x, y0, , w] of L2.falls) { c.fillStyle = '#2b5f5c'; ell(c, x, y0 - 1, w * 1.7, 8); c.fill(); c.fillStyle = '#6f9c5c'; ell(c, x, y0 - 4, w * 1.8, 5); c.fill(); }
    // falling water
    for (const [x, y0, y1, w] of L2.falls) { c.fillStyle = lin(c, 0, y0, 0, y1, [[0, 'rgba(236,250,214,0.85)'], [0.7, 'rgba(176,222,196,0.6)'], [1, 'rgba(200,236,210,0.8)']]); poly(c, [[x - w * 0.6, y0], [x + w * 0.6, y0], [x + w, y1], [x - w, y1]]); c.fill(); c.strokeStyle = 'rgba(255,255,240,0.6)'; for (let i = 0; i < 7; i++) { c.lineWidth = R.r(0.8, 2); const a = R.r(-0.6, 0.6); seg(c, x + a * w, y0 + 2, x + a * w * 1.5, y1); } glow(c, x, y1, w * 3, '#e4f8dc', 0.5); }
    // the old garden: a ring of arches, water up to their waists
    const far = []; for (let i = 0; i < 13; i++) far.push([330 + i * 38, 0.55]);
    const arch = (x, y, s, hz, broke) => { const f = (q) => mix(q, '#9cc4a0', hz), w = 26 * s, h = 62 * s, t = 7 * s; for (const d of [-1, 1]) { if (broke && d > 0) { c.fillStyle = f('#87957e'); poly(c, [[x + w - t / 2, y], [x + w - t / 2, y - h * 0.42], [x + w + t * 0.2, y - h * 0.5], [x + w + t / 2, y - h * 0.36], [x + w + t / 2, y]]); c.fill(); continue; } c.fillStyle = lin(c, x + d * w - t / 2, 0, x + d * w + t / 2, 0, [[0, f('#dcd9b0')], [0.4, f('#a3ab8c')], [1, f('#56706c')]]); c.fillRect(x + d * w - t / 2, y - h, t, h); c.fillStyle = f('#c9cba4'); c.fillRect(x + d * w - t * 0.8, y - h - 2 * s, t * 1.6, 4 * s); }
      c.strokeStyle = f('#8b9a80'); c.lineWidth = t; c.lineCap = 'butt'; c.beginPath(); c.arc(x, y - h, w, Math.PI, broke ? Math.PI * 1.62 : 0); c.stroke(); c.strokeStyle = f('#e0deb4'); c.lineWidth = t * 0.3; c.beginPath(); c.arc(x, y - h, w + t * 0.35, Math.PI, broke ? Math.PI * 1.6 : 0); c.stroke(); c.lineCap = 'round';
      for (let i = 0; i < 7 * s + 2; i++) { const a = R.r(Math.PI, broke ? Math.PI * 1.5 : TAU), px = x + Math.cos(a) * w, py = y - h + Math.sin(a) * w; c.fillStyle = f(R.pick(['#5d8a50', '#83a858', '#3f6f50'])); ell(c, px, py - 1, R.r(4, 9) * s, R.r(2.5, 4) * s); c.fill(); c.strokeStyle = f('#4a7850'); c.lineWidth = 1.2 * s; seg(c, px, py, px + R.r(-2, 2), py + R.r(8, 30) * s); if (R() < 0.35) { c.fillStyle = f('#e58aa8'); ell(c, px + 1, py + 6 * s, 2.4 * s, 2.4 * s); c.fill(); } } };
    for (const [i, q] of far.entries()) if (i !== 4 && i !== 9) arch(q[0], WL - 2 + Math.sin(i) * 0.5, 0.62, 0.42, i === 5 || i === 10);
    c.fillStyle = lin(c, 0, 240, 0, WL, [[0, 'rgba(206,232,178,0)'], [1, 'rgba(206,232,178,0.4)']]); c.fillRect(0, 230, W, WL - 230);
    c.fillStyle = lin(c, 0, WL, 0, 380, [[0, '#a9cfa0'], [0.2, '#4c8f84'], [0.6, '#1d5560'], [1, '#0f3646']]); c.fillRect(0, WL, W, 180); mirror(c, WL, 74, 0.62, 0.55, 0.2);
    arch(74, 312, 1.35, 0.06, 0); arch(150, 306, 1.12, 0.14, 1); arch(940, 314, 1.4, 0.06, 0);
    for (let i = 0; i < 40; i++) { const y = WL + 3 + R() * 50; c.fillStyle = rgba(R() < 0.6 ? '#e8f6c0' : '#0f3646', R.r(0.12, 0.4)); c.fillRect(R.r(0, W), y, R.r(10, 50), R.r(0.8, 1.8)); }
    // pads like rooms, flowers like lamps
    const G1 = { under: '#7c2c54', rim: '#b9cf6c', lo: '#4f8c58', hi: '#7fb060', vein: '#d2dc84' }, G2 = { under: '#6b2850', rim: '#9cc070', lo: '#3f7a5c', hi: '#649c5c', vein: '#bcd080' };
    pad(c, 372, 304, 52, 6, G2, 3); pad(c, 500, 300, 40, 4.6, G2, 2.6); pad(c, 610, 306, 60, 6.4, G2, 3); pad(c, 838, 304, 48, 5.4, G2, 3); pad(c, 262, 320, 92, 10.5, G1, 6); pad(c, 470, 322, 84, 9, G1, 5, 0.2); pad(c, 22, 330, 70, 10, G2, 6);
    lily(c, 300, 316, 42, 1); lily(c, 502, 318, 26, 0.75); lily(c, 612, 302, 17, 0.9); lily(c, 214, 314, 24, 0.3); lily(c, 844, 300, 15, 0.8); L2.bud.push([300, 303, 40], [502, 310, 24], [612, 297, 15], [844, 296, 14]);
    // the guardian's stems: two great curls rising behind its bed
    const VP = { sh: '#1c4a48', mid: '#3f7f58', lit: '#b4d070' };
    vine(c, R, [[588, 352], [516, 262], [560, 128], [668, 146]], 14, VP); vine(c, R, [[868, 356], [946, 262], [894, 104], [786, 134]], 15, VP); vine(c, R, [[630, 350], [612, 290], [628, 238], [672, 246]], 8, VP); vine(c, R, [[822, 352], [846, 296], [826, 238], [782, 240]], 8, VP);
    for (const [x, y, s] of [[664, 150, 20], [790, 138, 22], [671, 249, 13], [783, 243, 13]]) { c.save(); c.translate(x, y); c.rotate(Math.PI); c.translate(-x, -y); lily(c, x, y, s, 0.42); c.restore(); L2.bud.push([x, y + s * 0.5, s * 1.1]); }
    // ---- the walkable pad
    const e = []; for (let x = -10; x <= W + 10; x += 10) e.push([x, rimPt(x)]);
    c.fillStyle = 'rgba(6,28,38,0.6)'; poly(c, e.map((p) => [p[0], p[1] - 17]).concat([[W + 10, H], [-10, H]])); c.fill();
    c.fillStyle = lin(c, 0, 320, 0, 362, [[0, '#c9da7a'], [0.25, '#8db45c'], [1, '#4c8a56']]); poly(c, e.map((p) => [p[0], p[1] - 14]).concat([[W + 10, H], [-10, H]])); c.fill(); // inner face of the turned-up edge
    c.strokeStyle = '#a23c62'; c.lineWidth = 3; poly(c, e.map((p) => [p[0], p[1] - 14.5]), true); c.stroke(); c.strokeStyle = 'rgba(255,214,206,0.6)'; c.lineWidth = 1; poly(c, e.map((p) => [p[0], p[1] - 16]), true); c.stroke();
    c.strokeStyle = 'rgba(28,78,66,0.35)'; c.lineWidth = 1.4; for (let x = 6; x < W; x += 23) seg(c, x, rimPt(x) - 12, x + (720 - x) * 0.012, rimPt(x) + 1);
    const body = e.concat([[W + 10, H + 10], [-10, H + 10]]); c.fillStyle = lin(c, 0, 336, 0, H, [[0, '#4d8d5c'], [0.3, '#4a8860'], [0.7, '#387258'], [1, '#235048']]); poly(c, body); c.fill();
    c.save(); poly(c, body); c.clip();
    c.strokeStyle = 'rgba(16,58,58,0.4)'; c.lineWidth = 9; poly(c, e, true); c.stroke();
    const ox = 720, oy = 446, ray = []; for (let i = 0; i < 34; i++) { const a = (i / 34) * TAU + 0.05; ray.push(a); }
    const at = (a, r) => [ox + Math.cos(a) * r, oy + Math.sin(a) * r * 0.36];
    for (let i = 0; i < ray.length; i++) for (let r = 96, k = 0; r < 860; k++) { const r1 = r * R.r(1.24, 1.36), a = ray[i], b = ray[(i + 1) % ray.length] + (i === ray.length - 1 ? TAU : 0), p = [at(a, r), at(b, r), at(b, r1), at(a, r1)]; const v = R(); c.fillStyle = v < 0.5 ? rgba('#a8cc6c', v * 0.24) : rgba('#123f48', (v - 0.5) * 0.32); poly(c, p); c.fill(); r = r1; }
    for (const [i, a] of ray.entries()) { const p0 = at(a, 86), m = at(a + 0.03, 360), p1 = at(a + 0.02, 960); c.strokeStyle = 'rgba(18,64,60,0.32)'; c.lineWidth = i % 2 ? 2.6 : 4.4; c.beginPath(); c.moveTo(p0[0], p0[1] + 2); c.quadraticCurveTo(m[0], m[1] + 2, p1[0], p1[1] + 2); c.stroke(); c.strokeStyle = 'rgba(196,220,132,0.3)'; c.lineWidth = i % 2 ? 1.2 : 2.2; c.beginPath(); c.moveTo(p0[0], p0[1]); c.quadraticCurveTo(m[0], m[1], p1[0], p1[1]); c.stroke(); }
    c.strokeStyle = 'rgba(196,220,132,0.17)'; c.lineWidth = 1.1; for (let k = 0; k < 7; k++) { const r = 130 * Math.pow(1.36, k); c.beginPath(); for (let i = 0; i <= 272; i++) { const p = at((i / 272) * TAU + 0.05, r * (1 + 0.05 * Math.abs(Math.sin((i / 272) * TAU * 17)))); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke(); }
    // standing drops
    for (let i = 0; i < 46; i++) { const y = 356 + Math.pow(R(), 0.9) * 236, x = R.r(0, W), s = R.r(2, 6) * persp(y); c.fillStyle = 'rgba(14,54,58,0.4)'; ell(c, x, y + s * 0.3, s * 1.1, s * 0.5); c.fill(); c.fillStyle = 'rgba(214,244,206,0.55)'; ell(c, x, y, s, s * 0.45); c.fill(); c.fillStyle = 'rgba(255,255,240,0.9)'; ell(c, x - s * 0.35, y - s * 0.12, s * 0.22, s * 0.12); c.fill(); }
    soft(c, 700, 440, 330, 84, '#eaf4a8', 0.34);
    // the bed: a pool in the heart of the pad, ringed by a low lip
    c.fillStyle = 'rgba(16,58,56,0.45)'; ell(c, ox, oy + 4, 128, 39); c.fill(); c.fillStyle = '#7fae5e'; ell(c, ox, oy, 124, 36); c.fill(); c.fillStyle = '#b4cf78'; ell(c, ox, oy - 2, 122, 34.5); c.fill(); c.fillStyle = lin(c, 0, oy - 30, 0, oy + 30, [[0, '#1d5358'], [1, '#3f8b7c']]); ell(c, ox, oy, 112, 30); c.fill(); c.strokeStyle = 'rgba(210,240,190,0.4)'; c.lineWidth = 1.2; for (const k of [0.4, 0.66, 0.86]) { ell(c, ox, oy + 1, 112 * k, 30 * k); c.stroke(); }
    c.restore();
    for (const d of [0, 1]) { c.save(); if (d) { c.translate(W, 0); c.scale(-1, 1); } for (const [x, y, l, a, col] of [[-10, 616, 130, -0.42, '#123c42'], [-14, 606, 112, -0.95, '#1c5250'], [14, 620, 96, -0.7, '#2c6c54']]) leaf(c, x, y, l, a, col); lily(c, 40, 606, 34, 0.5); c.restore(); }
    c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = rad(c, 600, 60, 10, 520, [[0, 'rgba(240,250,190,0.3)'], [1, 'rgba(240,250,190,0)']]); c.fillRect(0, 0, W, H); c.restore();
    vignette(c, 0.5, '#06202c');
  }
  let D2 = null;
  function liveCrater(c, t, rnd) {
    if (!D2) { const R = mkR(rnd, 9322); D2 = { m: mkMist(R, 6, 262, 330), r: Array.from({ length: 12 }, (_, i) => ({ x: i < 4 ? 720 + R.r(-70, 70) : R.r(330, 940), y: i < 4 ? 446 + R.r(-12, 14) : R.r(296, 326), r: R.r(16, 32), T: R.r(4, 8), p: R.r(0, 9) })), f: mkFlies(R, 12, 250, 560), p: Array.from({ length: 16 }, () => ({ x: R.r(0, W), v: R.r(9, 17), w: R.r(20, 46), f: R.r(0.3, 0.6), p: R.r(0, TAU), o: R.r(0, 640), s: R.r(3, 5) })) }; }
    c.fillStyle = '#fbfff0'; for (const [x, y0, y1, w] of L2.falls) for (let i = 0; i < 12; i++) { const k = (t * 0.55 + i / 12) % 1, kk = k * k * 0.6 + k * 0.4; c.globalAlpha = 0.6 * Math.sin(k * Math.PI); c.fillRect(x + Math.sin(i * 7.3) * w * 0.6 * (1 + kk * 0.5), lerp(y0, y1 - 18, kk), 1.8, 18); }
    // light shafts from the crater's mouth
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { c.globalAlpha = 0.05 + 0.03 * Math.sin(t * 0.45 + i * 1.9); c.fillStyle = D2.sh || (D2.sh = lin(c, 0, 20, 0, 480, [[0, 'rgba(232,246,168,0)'], [0.4, 'rgba(232,246,168,1)'], [1, 'rgba(232,246,168,0.25)']])); const a = 500 + i * 56, b = 560 + i * 84; poly(c, [[a, 20], [a + 30, 20], [b + 74, 480], [b, 480]]); c.fill(); }
    L2.bud.forEach((q, i) => lglow(c, q[0], q[1], q[2], q[2] * 0.8, i ? '#ff9ab8' : '#ffd890', 0.2 + 0.13 * Math.sin(t * 0.9 + i * 1.4)));
    wander(c, D2.f, t, '#e2ff80', 9, 0.6); c.globalCompositeOperation = 'source-over';
    for (const [x, , y1, w] of L2.falls) lglow(c, x, y1, w * 3.4, 13, '#f0ffe8', 0.45 + 0.08 * Math.sin(t * 3));
    ripples(c, D2.r, t, '#e4f8d0', 0.55); mist(c, D2.m, t, '#d8eec8', 0.32);
    c.fillStyle = '#f6b4c6'; for (const p of D2.p) { const y = (p.o + p.v * t) % 640 - 20, a = t * p.f + p.p, x = p.x + Math.sin(a) * p.w; c.globalAlpha = 0.8; ell(c, x, y, p.s, p.s * (0.3 + 0.25 * Math.abs(Math.sin(a * 1.7))), Math.cos(a) * 0.8); c.fill(); }
  }

  G.BACKDROP_ART.swamp_0 = { paint: paintVillage, live: liveVillage };
  G.BACKDROP_ART.swamp_1 = { paint: paintCaps, live: liveCaps };
  G.BACKDROP_ART.swamp_2 = { paint: paintCrater, live: liveCrater };
})();
