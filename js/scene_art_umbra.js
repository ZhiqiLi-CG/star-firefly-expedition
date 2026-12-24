// 幽幕星 umbra — hand-painted backdrops for its three areas, theme 'dusk' (contract: js/scene_art_core.js).
//   dusk_0  the lamp-lit town on the twilight line: hook-roofed houses climb a hill around the lamp tower,
//           strings of paper lights cross the square, and the sun lies half-set on the plain and never moves.
//   dusk_1  the black glass forest: obsidian trunks with blade leaves, pale light behind them, a polished floor.
//   dusk_2  the sinkhole amphitheatre: stone tiers under a round opening, the eclipse at its left. The opening is
//           empty from x 420 to 800, y 0..300: that is where the guardian hangs.
// The planet is dark, but the walkable ground (y 330..560) stays a middle violet, so that figures and labels read.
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
  const sstep = (a, b, v) => { const k = clamp01((v - a) / (b - a)); return k * k * (3 - 2 * k); };
  const rgb = (h) => RGB[h] || (RGB[h] = (() => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; })());
  const rgba = (h, a) => { const v = rgb(h); return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + clamp01(a).toFixed(3) + ')'; };
  function mix(a, b, k) {
    k = clamp01(k); const p = rgb(a), q = rgb(b);
    let s = '#'; for (let i = 0; i < 3; i++) s += Math.round(p[i] + (q[i] - p[i]) * k).toString(16).padStart(2, '0');
    return s;
  }
  function ramp(cols, k) { const n = cols.length - 1, f = clamp01(k) * n, i = Math.min(n - 1, Math.floor(f)); return mix(cols[i], cols[i + 1], f - i); }
  function lin(c, x0, y0, x1, y1, st) { const g = c.createLinearGradient(x0, y0, x1, y1); for (const s of st) g.addColorStop(s[0], s[1]); return g; }
  function rad(c, x, y, r0, r1, st) { const g = c.createRadialGradient(x, y, r0, x, y, r1); for (const s of st) g.addColorStop(s[0], s[1]); return g; }
  function poly(c, pts, open) { c.beginPath(); for (let i = 0; i < pts.length; i++) i ? c.lineTo(pts[i][0], pts[i][1]) : c.moveTo(pts[i][0], pts[i][1]); if (!open) c.closePath(); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU); }
  function seg(c, x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  function smooth(c, p) { // closed soft outline
    const n = p.length; c.beginPath(); c.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
    for (let i = 0; i < n; i++) { const q = p[(i + 1) % n]; c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + q[0]) / 2, (p[i][1] + q[1]) / 2); }
    c.closePath();
  }
  function glow(c, x, y, r, col, a) { c.fillStyle = rad(c, x, y, 0, r, [[0, rgba(col, a)], [0.35, rgba(col, a * 0.45)], [1, rgba(col, 0)]]); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function soft(c, x, y, rx, ry, col, a) { // soft flat patch: contact shadow, light pool, drift
    c.save(); c.translate(x, y); c.scale(1, ry / rx);
    c.fillStyle = rad(c, 0, 0, 0, rx, [[0, rgba(col, a)], [0.55, rgba(col, a * 0.6)], [1, rgba(col, 0)]]); c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore();
  }
  function lightPath(c, x0, y0, x1, y1, w0, w1, col, a) { // light lying on the ground, broken into soft bars
    for (let i = 0; i < 30; i++) { const u = Math.pow(i / 29, 1.3), k = 0.75 + 0.25 * Math.sin(i * 2.7); soft(c, lerp(x0, x1, u) + Math.sin(i * 4.1) * 6 * u, lerp(y0, y1, u), lerp(w0, w1, u) * k, lerp(7, 17, u), col, a * 0.62 * (1 - u * 0.85)); }
  }
  function star4(c, x, y, r) { c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); }
  function mkR(rnd, seed) {
    const f = rnd(seed), R = () => f();
    R.r = (a, b) => a + (b - a) * f(); R.i = (a, b) => Math.floor(a + f() * (b - a + 1)); R.pick = (l) => l[Math.floor(f() * l.length)];
    return R;
  }
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const persp = (y) => 0.3 + 0.9 * clamp01((y - 300) / 290);
  function vignette(c, a, col) { c.fillStyle = rad(c, W / 2, H * 0.46, 300, 640, [[0, rgba(col, 0)], [1, rgba(col, a)]]); c.fillRect(0, 0, W, H); }

  // ---------------------------------------------------------------------- live helpers (cached sprites)
  const SPR = {};
  function gspr(col) { // soft round glow
    if (!SPR[col]) { const s = SPR[col] = mk(64, 64), x = s.getContext('2d'); x.fillStyle = rad(x, 32, 32, 0, 32, [[0, rgba(col, 1)], [0.35, rgba(col, 0.45)], [1, rgba(col, 0)]]); x.fillRect(0, 0, 64, 64); }
    return SPR[col];
  }
  function lglow(c, x, y, rx, ry, col, a) { if (a <= 0.004) return; c.globalAlpha = clamp01(a); c.drawImage(gspr(col), x - rx, y - ry, rx * 2, ry * 2); }
  function glints(c, L, t, col) { // short star-shaped flashes, one after another
    c.fillStyle = col;
    for (const g of L) { const k = ((t + g.p) % g.T) / g.d; if (k > 1) continue; const s = Math.sin(k * Math.PI); c.globalAlpha = s * 0.95; c.beginPath(); star4(c, g.x, g.y, g.r * (0.5 + 0.5 * s)); c.fill(); }
  }
  const mkGlints = (R, pts, r0, r1) => pts.map((p) => ({ x: p[0], y: p[1], r: R.r(r0, r1), p: R.r(0, 9), T: R.r(4, 8), d: R.r(0.7, 1.3) }));

  // ====================================================================== dusk_0 · the town on the twilight line
  const A0 = { sun: [588, 300], tower: [330, 318], lampY: 112, win: [], smoke: [[92, 172], [214, 168], [868, 176]],
    strings: [[[20, 196], [190, 214], 26, 5], [[196, 206], [322, 168], 20, 4], [[340, 168], [482, 252], 30, 6], [[728, 250], [838, 196], 24, 4], [[842, 200], [972, 168], 24, 4]],
    posts: [[482, 330, 78], [728, 330, 80]] };
  const WALL = ['#4a3a72', '#3e3468', '#5a3f72', '#46406f'], ROOF = ['#2a2352', '#23305c', '#4a2656', '#2f2a60'], HAZE = '#a8607e';
  // A narrow house with a tall hooked roof. d = side on which the sun lies.
  function house(c, R, x, y, w, h, d, k, keep) {
    const wall = mix(R.pick(WALL), HAZE, k), roof = mix(R.pick(ROOF), HAZE, k * 0.9), ow = w * 0.66, rh = w * R.r(0.95, 1.5), top = y - h, tip = [x - d * w * R.r(0.1, 0.3), top - rh];
    c.fillStyle = lin(c, x - d * w / 2, 0, x + d * w / 2, 0, [[0, mix(wall, '#140e30', 0.42)], [0.6, wall], [0.86, mix(wall, '#e88a78', 0.35)], [1, mix(wall, '#ffb088', 0.62)]]);
    poly(c, [[x - w / 2, y], [x - w * 0.47, top], [x + w * 0.47, top], [x + w / 2, y]]); c.fill();
    c.strokeStyle = rgba('#1a1238', 0.35 * (1 - k)); c.lineWidth = Math.max(0.7, w * 0.035);
    for (let q = 1; q * w * 0.62 < h; q++) seg(c, x - w * 0.48, top + q * w * 0.62, x + w * 0.48, top + q * w * 0.62);
    // windows
    const cols = w > 34 ? 2 : 1, rows = Math.max(1, Math.floor(h / (w * 0.62))), ww = w * (cols > 1 ? 0.17 : 0.26), wh = ww * 1.5;
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const wx = x + (cols > 1 ? (q ? 0.21 : -0.21) * w : 0), wy = top + (r + 0.5) * w * 0.62 + wh * 0.3; if (wy > y - 4) continue;
      const on = R() < 0.78, col = R.pick(['#ffc765', '#ffb04e', '#ffdc92']);
      if (on) glow(c, wx, wy - wh * 0.3, ww * 2.7, '#ff9f45', 0.5);
      c.fillStyle = on ? col : mix(wall, '#140e30', 0.5); c.beginPath(); c.moveTo(wx - ww / 2, wy + wh * 0.45); c.lineTo(wx - ww / 2, wy - wh * 0.3); c.arc(wx, wy - wh * 0.3, ww / 2, Math.PI, 0); c.lineTo(wx + ww / 2, wy + wh * 0.45); c.closePath(); c.fill();
      if (ww > 4) { c.strokeStyle = rgba('#3a2148', 0.75); c.lineWidth = Math.max(0.7, ww * 0.1); seg(c, wx, wy - wh * 0.75, wx, wy + wh * 0.45); seg(c, wx - ww / 2, wy - wh * 0.1, wx + ww / 2, wy - wh * 0.1); }
      if (on && keep) A0.win.push([wx, wy - wh * 0.2, ww * 2.4, R.r(0, 9)]);
    }
    // roof
    const shape = () => { c.beginPath(); c.moveTo(x - ow, top + 4); c.bezierCurveTo(x - w * 0.3, top - rh * 0.12, x - w * 0.2, top - rh * 0.6, tip[0], tip[1]); c.quadraticCurveTo(tip[0] + w * 0.02, tip[1] - w * 0.1, tip[0] - d * w * 0.17, tip[1] - w * 0.03); c.quadraticCurveTo(tip[0] - d * w * 0.05, tip[1] - w * 0.2, tip[0] + d * w * 0.09, tip[1] - w * 0.02); c.bezierCurveTo(x + w * 0.2, top - rh * 0.6, x + w * 0.3, top - rh * 0.12, x + ow, top + 4); c.quadraticCurveTo(x, top + w * 0.13, x - ow, top + 4); c.closePath(); };
    c.save(); shape(); c.fillStyle = roof; c.fill(); c.clip();
    c.fillStyle = lin(c, x - d * ow, 0, x + d * ow, 0, [[0, rgba('#0e0928', 0.45 * (1 - k))], [0.52, 'rgba(0,0,0,0)'], [0.56, rgba('#e07f7c', 0.3)], [1, rgba('#ffb488', 0.7)]]); c.fillRect(x - ow - 4, top - rh * 1.3, ow * 2 + 8, rh * 1.3 + 20);
    c.strokeStyle = rgba('#120c2e', 0.32 * (1 - k)); c.lineWidth = Math.max(0.6, w * 0.03); for (let q = 1; q < 7; q++) { const yy = top + 6 - (q / 7) * rh; c.beginPath(); c.moveTo(x - ow, yy); c.quadraticCurveTo(x, yy + w * 0.14, x + ow, yy); c.stroke(); }
    c.restore();
  }
  function tower(c, x, y) { // the lamp tower: a slim stem that holds one great round lamp in three claws
    const ly = A0.lampY;
    soft(c, x, y, 60, 10, '#140e30', 0.6);
    c.fillStyle = lin(c, x - 26, 0, x + 26, 0, [[0, '#241b4a'], [0.55, '#4b3b76'], [0.85, '#a8627e'], [1, '#e89a80']]);
    c.beginPath(); c.moveTo(x - 30, y); c.bezierCurveTo(x - 14, y - 40, x - 12, y - 90, x - 10, ly + 50); c.lineTo(x + 10, ly + 50); c.bezierCurveTo(x + 12, y - 90, x + 14, y - 40, x + 30, y); c.closePath(); c.fill();
    for (const [yy, w] of [[y - 34, 21], [y - 84, 16], [y - 128, 14]]) { c.fillStyle = '#2a2050'; c.fillRect(x - w, yy, w * 2, 5); c.fillStyle = '#d98a7c'; c.fillRect(x + w - 7, yy, 7, 5); }
    for (const yy of [y - 56, y - 104]) { glow(c, x, yy, 13, '#ff9f45', 0.6); c.fillStyle = '#ffd07a'; c.beginPath(); c.arc(x, yy - 3, 3.4, Math.PI, 0); c.lineTo(x + 3.4, yy + 6); c.lineTo(x - 3.4, yy + 6); c.fill(); }
    c.fillStyle = '#2a2050'; c.beginPath(); c.moveTo(x - 10, ly + 54); c.quadraticCurveTo(x - 20, ly + 42, x - 34, ly + 40); c.lineTo(x + 34, ly + 40); c.quadraticCurveTo(x + 20, ly + 42, x + 10, ly + 54); c.fill();
    glow(c, x, ly, 150, '#ffb45a', 0.42); glow(c, x, ly, 70, '#ffd890', 0.7);
    c.fillStyle = rad(c, x - 6, ly - 8, 2, 32, [[0, '#fffbe6'], [0.5, '#ffe3a0'], [1, '#ffae52']]); ell(c, x, ly, 28, 28); c.fill();
    c.strokeStyle = rgba('#b8562e', 0.4); c.lineWidth = 1.2; for (const k of [0.35, 0.75]) { ell(c, x, ly, 28 * k, 28); c.stroke(); } seg(c, x - 28, ly, x + 28, ly);
    c.strokeStyle = '#2a2050'; c.lineWidth = 4; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x + d * 30, ly + 42); c.bezierCurveTo(x + d * 48, ly + 16, x + d * 44, ly - 22, x + d * 20, ly - 34); c.stroke(); } seg(c, x, ly + 42, x, ly + 27);
    c.fillStyle = '#2a2050'; c.beginPath(); c.moveTo(x - 22, ly - 26); c.quadraticCurveTo(x - 4, ly - 36, x - 3, ly - 62); c.quadraticCurveTo(x + 4, ly - 36, x + 22, ly - 26); c.quadraticCurveTo(x, ly - 32, x - 22, ly - 26); c.fill();
  }
  function paintTown(c, rnd) {
    const R = mkR(rnd, 7101), [sx, sy] = A0.sun; A0.win.length = 0;
    c.fillStyle = lin(c, 0, 0, 0, 306, [[0, '#1d1548'], [0.3, '#3d2872'], [0.58, '#7a4490'], [0.8, '#c9667e'], [0.93, '#f39a6c'], [1, '#ffcb84']]); c.fillRect(0, 0, W, 310);
    c.fillStyle = lin(c, 0, 0, W, 0, [[0, 'rgba(18,12,54,0.55)'], [0.5, 'rgba(18,12,54,0)'], [1, 'rgba(18,12,54,0.28)']]); c.fillRect(0, 0, W, 310);
    for (let i = 0; i < 170; i++) { const y = Math.pow(R(), 1.4) * 180, r = R() < 0.1 ? 1.9 : R.r(0.6, 1.3); c.fillStyle = rgba(R() < 0.3 ? '#ffe2c0' : '#e6dcff', R.r(0.3, 0.9) * (1 - y / 200)); c.fillRect(R.r(0, W), y, r, r); }
    // long cloud bands lying along the twilight line, lit from below
    for (let i = 0; i < 22; i++) { const x = R.r(-120, W - 60), y = R.r(110, 268), w = R.r(120, 380), h = R.r(3, 10), u = (y - 110) / 160; c.fillStyle = lin(c, 0, y - h, 0, y + h, [[0, rgba(mix('#4b2f7c', '#a8527e', u), 0.55)], [1, rgba(mix('#c0628e', '#ffc07c', u), 0.7)]]); c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + w * 0.3, y - h * 1.5, x + w * 0.7, y - h, x + w, y - h * 0.2); c.bezierCurveTo(x + w * 0.7, y + h * 0.8, x + w * 0.3, y + h * 0.7, x, y); c.fill(); }
    glow(c, sx, sy, 300, '#ffb066', 0.5); glow(c, sx, sy, 110, '#ffe0a0', 0.7);
    c.fillStyle = lin(c, 0, sy - 46, 0, sy, [[0, '#fff6d0'], [1, '#ffc466']]); ell(c, sx, sy, 46, 46); c.fill();
    // the plain: ridges behind one another
    const ridge = (y, amp, col, col2, f) => { c.fillStyle = lin(c, 0, y - amp, 0, 326, [[0, col], [1, col2]]); c.beginPath(); c.moveTo(-10, 330); for (let x = -10; x <= W + 10; x += 10) c.lineTo(x, y - amp * (0.5 + 0.5 * Math.sin(x * f + y)) * (0.6 + 0.4 * Math.sin(x * f * 2.7)) * (0.35 + Math.abs(x - sx) / 500)); c.lineTo(W + 10, 330); c.fill(); };
    ridge(292, 26, '#b7607c', '#d8806e', 0.013); ridge(302, 22, '#8c4a7c', '#a85f78', 0.021);
    for (let i = 0; i < 46; i++) { const x = R.r(420, 780), y = 303 + R.r(0, 10); c.fillStyle = rgba('#ffd27c', R.r(0.5, 1)); c.fillRect(x, y, 2, 2.2); } // farms with their lamps lit
    // the hill town, three rows deep, on both sides of the gap
    const hill = (pts, a, b) => { c.fillStyle = lin(c, 0, 170, 0, 326, [[0, a], [1, b]]); smooth(c, pts); c.fill(); };
    hill([[-60, 380], [-60, 190], [60, 178], [180, 196], [300, 240], [430, 296], [470, 380]], '#6a4480', '#3b2c62');
    hill([[1020, 380], [1020, 186], [930, 196], [840, 246], [760, 292], [730, 380]], '#6a4480', '#3b2c62');
    for (const [x, y, w, h] of [[14, 210, 24, 40], [44, 206, 22, 30], [76, 204, 26, 48], [112, 208, 22, 34], [146, 212, 26, 46], [182, 222, 22, 30], [214, 232, 24, 40], [250, 244, 22, 28], [280, 256, 22, 34], [366, 280, 20, 24], [398, 290, 20, 22]]) house(c, R, x, y, w, h, 1, 0.42);
    for (const [x, y, w, h] of [[950, 214, 26, 46], [918, 218, 22, 32], [886, 232, 26, 42], [854, 250, 22, 30], [824, 268, 22, 30], [792, 286, 20, 22]]) house(c, R, x, y, w, h, -1, 0.42);
    for (const [x, y, w, h] of [[-4, 262, 36, 56], [38, 258, 32, 40], [80, 262, 38, 62], [126, 262, 32, 44], [168, 268, 36, 54], [212, 276, 32, 40], [254, 284, 34, 46], [392, 312, 28, 30], [424, 318, 24, 22]]) house(c, R, x, y, w, h, 1, 0.2, true);
    for (const [x, y, w, h] of [[962, 266, 36, 52], [918, 272, 32, 42], [874, 282, 34, 50], [832, 298, 30, 36], [794, 312, 28, 28]]) house(c, R, x, y, w, h, -1, 0.2, true);
    tower(c, A0.tower[0], A0.tower[1]);
    for (const [x, y, w, h] of [[18, 326, 58, 76], [92, 328, 52, 96], [154, 326, 48, 62], [212, 328, 54, 86], [270, 326, 40, 46]]) house(c, R, x, y, w, h, 1, 0, true);
    for (const [x, y, w, h] of [[944, 326, 58, 90], [882, 328, 50, 66], [826, 326, 44, 52]]) house(c, R, x, y, w, h, -1, 0, true);
    // ---- the square (walkable): flagstones that run toward the sun
    c.fillStyle = lin(c, 0, 318, 0, H, [[0, '#a8688a'], [0.1, '#8a5c8e'], [0.4, '#6f528c'], [0.8, '#57457c'], [1, '#46386a']]); c.fillRect(0, 320, W, H - 320);
    const ys = []; for (let i = 0; i <= 10; i++) ys.push(320 + 290 * Math.pow(i / 10, 1.45));
    for (let i = 0; i < 10; i++) for (let j = -22; j < 22; j++) {
      const o = i % 2 ? 0.5 : 0, q = (u, y) => sx + (u + o) * (y - 270) * 0.78, a = ys[i], b = ys[i + 1], p = [[q(j, a), a], [q(j + 1, a), a], [q(j + 1, b), b], [q(j, b), b]];
      if (p[1][0] < -20 && p[2][0] < -20 || p[0][0] > W + 20 && p[3][0] > W + 20) continue;
      const v = R.r(-1, 1); c.fillStyle = rgba(v > 0 ? '#c890a8' : '#2c2154', Math.abs(v) * 0.15); poly(c, p); c.fill();
      c.strokeStyle = 'rgba(40,28,78,0.32)'; c.lineWidth = 0.7 + i * 0.12; c.stroke(); c.strokeStyle = 'rgba(255,200,170,0.16)'; seg(c, p[0][0], p[0][1] + 1.4, p[1][0], p[1][1] + 1.4);
    }
    lightPath(c, sx, 326, 560, 560, 40, 170, '#ffb27a', 0.5);
    for (const [x, y, rx] of [[100, 346, 130], [220, 344, 90], [330, 348, 120], [880, 346, 110], [482, 344, 60], [728, 344, 60]]) soft(c, x, y, rx, rx * 0.2, '#ffb45e', 0.42); // light from the doors
    for (let i = 0; i < 18; i++) { const y = 350 + R() * 230, s = persp(y); soft(c, R.r(0, W), y, R.r(70, 170) * s, R.r(6, 13) * s, i % 2 ? '#33265e' : '#b27aa0', 0.2); }
    // parapet in the gap, and the two posts that carry the strings of lights
    c.fillStyle = '#2f2456'; c.fillRect(450, 308, 340, 16); c.fillStyle = '#c87880'; c.fillRect(450, 305, 340, 4); soft(c, 620, 326, 190, 7, '#1c1440', 0.5);
    for (let x = 456; x < 790; x += 24) { c.fillStyle = Math.abs(x - sx) < 90 ? '#e2906f' : '#8a5480'; c.fillRect(x, 311, 13, 9); }
    for (const [x, y, h] of A0.posts) { soft(c, x, y, 16, 4, '#1c1440', 0.6); c.fillStyle = lin(c, x - 3, 0, x + 3, 0, [[0, '#241b4a'], [1, '#b06a80']]); c.fillRect(x - 3, y - h, 6, h); ell(c, x, y - 1, 9, 4); c.fill(); }
    // foreground: roof ridges below the square, in the corners only
    c.fillStyle = '#2a2050'; smooth(c, [[-40, 640], [-40, 562], [24, 566], [80, 586], [150, 604], [140, 640]]); c.fill(); smooth(c, [[1000, 640], [1000, 560], [936, 566], [880, 586], [810, 604], [820, 640]]); c.fill();
    c.strokeStyle = 'rgba(224,138,130,0.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-10, 564); c.quadraticCurveTo(60, 572, 136, 601); c.stroke(); c.beginPath(); c.moveTo(970, 563); c.quadraticCurveTo(900, 572, 824, 601); c.stroke();
    c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = rad(c, sx, sy, 10, 460, [[0, 'rgba(255,170,110,0.26)'], [1, 'rgba(255,170,110,0)']]); c.fillRect(0, 0, W, H); c.restore();
    vignette(c, 0.36, '#130c34');
  }
  let D0 = null;
  function liveTown(c, t, rnd) {
    if (!D0) { const R = mkR(rnd, 7102); D0 = { st: [], moth: [] }; for (let i = 0; i < 14; i++) D0.st.push([R.r(10, W), R.r(44, 140), R.r(2, 4), R.r(0, TAU)]); for (let i = 0; i < 16; i++) D0.moth.push([R.r(0, TAU), R.r(26, 78), R.r(0.3, 0.9), R.r(0.3, 0.8), R.r(1, 1.9)]); }
    c.fillStyle = '#fff0dc'; for (const s of D0.st) { c.globalAlpha = 0.1 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.4 + s[3]), 3); c.beginPath(); star4(c, s[0], s[1], s[2]); c.fill(); }
    A0.smoke.forEach((p, k) => { for (let i = 0; i < 6; i++) { const u = (t * 0.07 + i / 6 + k * 0.3) % 1; lglow(c, p[0] - u * 46 + Math.sin(u * 7 + k) * 6, p[1] - u * 74, 8 + u * 20, 6 + u * 14, '#b48ac0', 0.26 * Math.sin(u * Math.PI)); } });
    c.globalCompositeOperation = 'lighter';
    const [sx, sy] = A0.sun, x = A0.tower[0], y = A0.lampY, b = 0.5 + 0.5 * Math.sin(t * 0.8);
    lglow(c, sx, sy - 6, 120, 70, '#ffb066', 0.08 + 0.08 * b); lglow(c, x, y, 78, 78, '#ffcf80', 0.2 + 0.14 * b); lglow(c, x, 350, 150, 26, '#ffb45e', 0.12 + 0.08 * b);
    for (const w of A0.win) { const f = Math.sin(t * 1.3 + w[3]) + Math.sin(t * 3.7 + w[3] * 2.3) * 0.5; if (f > -0.2) lglow(c, w[0], w[1], w[2], w[2], '#ff9f45', 0.1 + 0.14 * f); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.strokeStyle = 'rgba(28,20,60,0.9)'; c.lineWidth = 1.3; const L = [];
    A0.strings.forEach(([a, z, sag, n], k) => { // strings of paper lights
      const sw = Math.sin(t * 0.9 + k * 1.4) * 4, mx = (a[0] + z[0]) / 2 + sw, my = (a[1] + z[1]) / 2 + sag * 2; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(mx, my, z[0], z[1]); c.stroke();
      for (let i = 1; i <= n; i++) { const u = i / (n + 1), v = 1 - u; L.push([v * v * a[0] + 2 * u * v * mx + u * u * z[0], v * v * a[1] + 2 * u * v * my + u * u * z[1] + 8, Math.sin(t * 1.7 + i + k) * 0.13, (i + k) % 3]); }
    });
    for (const q of L) lglow(c, q[0], q[1], 24, 24, '#ffae52', 0.6);
    c.globalAlpha = 1; for (const q of L) { c.save(); c.translate(q[0], q[1] - 8); c.rotate(q[2]); c.fillStyle = ['#ffd889', '#ffb765', '#ffc9a0'][q[3]]; ell(c, 0, 9, 6.4, 7.6); c.fill(); c.fillStyle = '#3a2350'; c.fillRect(-3.4, 0.4, 6.8, 2); c.fillRect(-3, 15.6, 6, 1.8); c.restore(); }
    c.fillStyle = '#fff2cc'; c.beginPath(); for (const m of D0.moth) { const a = m[0] + t * m[2], px = x + Math.cos(a) * m[1], py = y + Math.sin(a * 1.3) * m[1] * m[3]; c.moveTo(px + m[4], py); c.arc(px, py, m[4], 0, TAU); } c.globalAlpha = 0.8; c.fill(); // moths at the great lamp
  }

  // ====================================================================== dusk_1 · the black glass forest
  const A1 = { light: [500, 196], edge: [], ring: [[262, 318], [676, 316], [842, 322]] };
  function blade(c, x, y, a, l, w, dk, lt, edge) { // one glass leaf, two long faces
    const ca = Math.cos(a), sa = Math.sin(a), tip = [x + ca * l, y + sa * l], m = [x + ca * l * 0.36, y + sa * l * 0.36];
    poly(c, [[x, y], [m[0] - sa * w, m[1] + ca * w], tip]); c.fillStyle = dk; c.fill(); poly(c, [[x, y], [m[0] + sa * w, m[1] - ca * w], tip]); c.fillStyle = lt; c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = Math.max(0.6, w * 0.13); seg(c, x, y, tip[0], tip[1]); }
  }
  // P: dk, mid, lt, edge, shine. The trunk is a kinked prism; the leaves stand on it in fans.
  function gtree(c, R, x, y, h, P, keep) {
    const w = h * 0.036, pts = [[x, y]], n = 5; let px = x; for (let i = 1; i <= n; i++) { px += R.r(-0.07, 0.07) * h * 0.62; pts.push([px, y - h * 0.86 * (i / n)]); }
    const wd = (i) => w * (1.5 - 1.2 * i / n) * (i ? 1 : 1.5);
    const fan = (fx, fy, a, s, k) => { for (let i = 0; i < k; i++) { const u = k > 1 ? i / (k - 1) - 0.5 : 0, aa = a + u * 2.1 + R.r(-0.1, 0.1), l = s * (1 - Math.abs(u) * 0.55) * R.r(0.85, 1.15), sh = R() < 0.24; blade(c, fx, fy, aa, l, l * 0.13, P.dk, sh ? P.shine : R() < 0.5 ? P.lt : P.mid, P.edge); } };
    for (let i = n; i >= 2; i--) for (const d of [-1, 1]) { // boughs
      if (i < n && R() < 0.12) continue; const p = pts[i], l = h * R.r(0.13, 0.24) * (1.25 - i / n * 0.6), a = -Math.PI / 2 + d * R.r(0.75, 1.25), k = [p[0] + Math.cos(a) * l * 0.55, p[1] + Math.sin(a) * l * 0.55], e = [k[0] + Math.cos(a - d * 0.45) * l * 0.6, k[1] + Math.sin(a - d * 0.45) * l * 0.6], q = w * 0.36;
      poly(c, [[p[0], p[1] + q], [k[0], k[1] + q * 0.8], e, [k[0], k[1] - q * 0.8], [p[0], p[1] - q]]); c.fillStyle = P.mid; c.fill(); c.strokeStyle = P.edge; c.lineWidth = Math.max(0.5, w * 0.1); poly(c, [[p[0], p[1] - q], [k[0], k[1] - q * 0.8], e], true); c.stroke();
      fan(k[0], k[1], a - d * 0.1, h * 0.12, 4); fan(e[0], e[1], a - d * 0.4, h * 0.17, 6);
    }
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[i + 1], u = wd(i), v = wd(i + 1), d = A1.light[0] > x ? 1 : -1;
      poly(c, [[a[0] - u, a[1]], [b[0] - v, b[1]], [b[0] + v, b[1]], [a[0] + u, a[1]]]); c.fillStyle = P.dk; c.fill();
      poly(c, [[a[0] - d * u * 0.1, a[1]], [b[0] + d * v * 0.2, b[1]], [b[0] + d * v, b[1]], [a[0] + d * u, a[1]]]); c.fillStyle = i % 2 ? P.mid : P.lt; c.fill();
      poly(c, [[a[0] + d * u * 0.62, a[1]], [b[0] + d * v * 0.5, b[1]], [b[0] + d * v, b[1]], [a[0] + d * u, a[1]]]); c.fillStyle = P.shine; c.fill();
      if (keep) A1.edge.push([a[0] + d * u * 0.8, a[1], b[0] + d * v * 0.75, b[1]]);
    }
    fan(pts[n][0], pts[n][1], -Math.PI / 2, h * 0.2, 7);
    for (const d of [-1, 1]) blade(c, x + d * w * 1.4, y + 2, d > 0 ? -0.5 : -Math.PI + 0.5, h * 0.07, h * 0.012, P.dk, P.lt, P.edge); // splinters at the foot
  }
  function paintGlass(c, rnd) {
    const R = mkR(rnd, 7201), [lx, ly] = A1.light; A1.edge.length = 0;
    c.fillStyle = lin(c, 0, 0, 0, 320, [[0, '#161f46'], [0.35, '#3a4a7e'], [0.7, '#808cbc'], [1, '#c9c4da']]); c.fillRect(0, 0, W, 324);
    glow(c, lx, ly, 330, '#e4e9ff', 0.6); glow(c, lx, ly, 190, '#ffeebc', 0.55); c.fillStyle = 'rgba(255,252,236,0.75)'; ell(c, lx, ly, 44, 44); c.fill();
    c.strokeStyle = 'rgba(255,252,236,0.22)'; c.lineWidth = 2; for (const r of [70, 104]) { ell(c, lx, ly, r, r); c.stroke(); }
    const row = (list, P, keep) => { for (const q of list) gtree(c, R, q[0], q[1], q[2], P, keep); };
    const mist = (y, a) => { c.fillStyle = lin(c, 0, y - 90, 0, y, [[0, 'rgba(200,202,232,0)'], [1, rgba('#c8cae8', a)]]); c.fillRect(0, y - 90, W, 90); };
    const f1 = [], f2 = []; for (let i = 0; i < 15; i++) f1.push([i * 70 + R.r(-22, 22), 306, R.r(120, 190)]); for (let i = 0; i < 9; i++) { const x = i * 122 + R.r(-26, 26); if (Math.abs(x - lx) > 74) f2.push([x, 312, R.r(180, 246)]); }
    row(f1, { dk: '#848dbc', mid: '#8f97c4', lt: '#9ca3ce', edge: 'rgba(226,228,250,0.3)', shine: '#babee0' }); mist(318, 0.75);
    row(f2, { dk: '#485488', mid: '#566296', lt: '#6874a8', edge: 'rgba(220,227,255,0.4)', shine: '#a4b0da' }); mist(322, 0.6);
    // ---- the floor (walkable): black glass worn dull, it carries the light and the trunks upside down
    const near = [[52, 322, 330], [262, 318, 286], [676, 316, 262], [842, 322, 330]], NP = { dk: '#0b0a20', mid: '#16153a', lt: '#262654', edge: 'rgba(206,214,255,0.5)', shine: '#c6cdf6' };
    row(near, NP, true); row([[150, 316, 170], [398, 314, 120], [598, 313, 110], [762, 316, 160], [936, 318, 210]], NP, true);
    c.fillStyle = lin(c, 0, 312, 0, H, [[0, '#a2a8ca'], [0.08, '#7d89b4'], [0.35, '#6270a0'], [0.75, '#4b5988'], [1, '#384470']]); c.fillRect(0, 314, W, H - 314);
    const src = mk(W, 300); src.getContext('2d').drawImage(c.canvas, 0, 16, W, 300, 0, 0, W, 300);
    const ref = mk(W, 170), rx = ref.getContext('2d'); rx.translate(0, 170); rx.scale(1, -170 / 300); rx.drawImage(src, 0, 0); rx.setTransform(1, 0, 0, 1, 0, 0);
    rx.globalCompositeOperation = 'destination-in'; rx.fillStyle = lin(rx, 0, 0, 0, 170, [[0, 'rgba(0,0,0,0.42)'], [0.4, 'rgba(0,0,0,0.13)'], [1, 'rgba(0,0,0,0)']]); rx.fillRect(0, 0, W, 170); c.drawImage(ref, 0, 316);
    for (let i = 0; i < 16; i++) soft(c, i * 64, 316 + (i % 3) * 3, 120, 12, '#d6dcee', 0.5);
    lightPath(c, lx, 320, 480, 570, 60, 190, '#fff0c4', 0.34);
    for (let i = 0; i < 40; i++) { const y = 326 + Math.pow(R(), 0.85) * 266, s = persp(y); soft(c, R.r(-40, W + 40), y, R.r(70, 190) * s, R.r(5, 12) * s, i % 2 ? '#313d6c' : '#a4afd6', R.r(0.12, 0.26)); }
    // slabs of worn glass, each lying a little differently
    const rows = 9, col = 17, gp = []; for (let i = 0; i <= rows; i++) { const y = 319 + 300 * Math.pow(i / rows, 1.5), z = (y - 230) / 90, L = []; for (let j = 0; j <= col; j++) L.push([480 + (j - col / 2 + (i % 2) * 0.5 + R.r(-0.3, 0.3)) * 82 * z, y + (i ? R.r(-0.26, 0.26) * 19 * z * 0.6 : 0)]); gp.push(L); }
    for (let i = 0; i < rows; i++) for (let j = 0; j < col; j++) {
      const a = gp[i][j], b = gp[i][j + 1], d = gp[i + 1][j + 1], e = gp[i + 1][j]; if (b[0] < -10 && d[0] < -10 || a[0] > W + 10 && e[0] > W + 10) continue;
      for (const q of R() < 0.45 ? [[a, b, d], [a, d, e]] : [[a, b, d, e]]) { const v = R.r(-1, 1); c.fillStyle = v > 0 ? rgba('#b9c0ee', v * 0.2) : rgba('#1b1a48', -v * 0.26); poly(c, q); c.fill(); c.strokeStyle = 'rgba(24,24,66,0.42)'; c.lineWidth = 0.8 + i * 0.13; c.stroke(); }
      c.strokeStyle = 'rgba(226,230,255,0.4)'; c.lineWidth = 1; seg(c, e[0] + 1, e[1] - 1.6, d[0] - 1, d[1] - 1.6);
    }
    // later cracks across them
    for (let i = 0; i < 10; i++) { let x = R.r(-20, W), y = 330 + R() * 256, a = R.r(-0.5, 0.5) + (R() < 0.5 ? 0 : Math.PI); const p = [[x, y]]; for (let k = 0; k < R.i(2, 4); k++) { const l = R.r(30, 80) * persp(y); a += R.r(-0.8, 0.8); x += Math.cos(a) * l; y += Math.sin(a) * l * 0.4; if (y < 326) break; p.push([x, y]); } if (p.length < 2) continue; c.strokeStyle = 'rgba(34,43,84,0.4)'; c.lineWidth = 1.6; poly(c, p, true); c.stroke(); c.strokeStyle = 'rgba(224,233,255,0.34)'; c.lineWidth = 0.8; poly(c, p.map((q) => [q[0], q[1] + 1.4]), true); c.stroke(); }
    for (let i = 0; i < 30; i++) { const y = R() < 0.6 ? R.r(320, 334) : R.r(570, 594), x = R.r(0, W), s = R.r(5, 12); soft(c, x, y + 1, s * 1.4, s * 0.35, '#182148', 0.45); blade(c, x, y, R.r(-0.7, 0.1) - (R() < 0.5 ? Math.PI / 1.5 : 0), s * 1.5, s * 0.3, '#13193a', '#8fa1d0', 'rgba(230,239,255,0.6)'); }
    // corners: near blades
    for (const [x, d] of [[-6, 1], [966, -1]]) for (const [o, a, l] of [[0, 0.1, 96], [22, 0.42, 74], [46, 0.8, 58], [4, -0.2, 70]]) blade(c, x + d * o, 606, -Math.PI / 2 + d * a, l, 10, '#0c1128', '#2a345e', 'rgba(206,223,255,0.6)');
    vignette(c, 0.4, '#0b1130');
  }
  let D1 = null;
  function liveGlass(c, t, rnd) {
    if (!D1) { const R = mkR(rnd, 7202); D1 = { m: [], gl: mkGlints(R, [[52, 40], [262, 70], [300, 150], [676, 84], [842, 40], [900, 130], [640, 170], [180, 190], [150, 420], [410, 380], [560, 500], [770, 430], [300, 540], [880, 540]], 5, 10), mist: [] }; for (let i = 0; i < 44; i++) D1.m.push([R.r(0, W), R.r(60, 560), R.r(3, 9), R.r(4, 12), R.r(0, TAU), R.r(0.3, 0.9)]); for (let i = 0; i < 5; i++) D1.mist.push([R(), R.r(312, 350), R.r(0.008, 0.02), R.r(170, 280), R.r(12, 20)]); }
    for (const m of D1.mist) { const u = (m[0] + t * m[2]) % 1; lglow(c, lerp(-280, W + 280, u), m[1], m[3], m[4], '#d6d8f2', 0.32 * Math.sin(u * Math.PI)); }
    c.globalCompositeOperation = 'lighter'; const [lx, ly] = A1.light; lglow(c, lx, ly, 150, 150, '#e4e9ff', 0.07 + 0.06 * Math.sin(t * 0.5));
    c.strokeStyle = '#f4f7ff'; c.lineWidth = 2.2; // a gleam climbs the trunks, one trunk after another
    A1.edge.forEach((e, i) => { const k = (t * 0.55 - (i % 5) * 0.2 - Math.floor(i / 5) * 0.83) % 7.5, u = k < 0 ? k + 7.5 : k; if (u > 0.36) return; const v = u / 0.36, a = Math.max(0, v - 0.45); c.globalAlpha = 0.9 * Math.sin(v * Math.PI); seg(c, lerp(e[0], e[2], a), lerp(e[1], e[3], a), lerp(e[0], e[2], v), lerp(e[1], e[3], v)); });
    c.lineWidth = 1.4; A1.ring.forEach((p, i) => { const u = (t * 0.16 + i * 0.37) % 1; c.globalAlpha = 0.42 * (1 - u) * Math.min(1, u * 6); ell(c, p[0], p[1] + 5, 20 + u * 120, 5 + u * 26); c.stroke(); }); // the trees hum: rings in the floor
    for (const m of D1.m) { const y = (((m[1] - t * m[2]) % 520) + 520) % 520 + 50, a = 0.25 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * m[5] * 2 + m[4]), 2); lglow(c, m[0] + Math.sin(t * m[5] + m[4]) * 22, y, m[3], m[3], '#fff6d2', a * Math.min(1, (y - 50) / 60)); }
    c.globalCompositeOperation = 'source-over'; glints(c, D1.gl, t, '#ffffff');
  }

  // ====================================================================== dusk_2 · the sinkhole under the eclipse
  const A2 = { ecl: [304, 92], r: 40, cx: 500, lamps: [], fall: [[118, 90], [884, 70]] };
  const rimY = (x) => 176 - 190 * Math.pow(Math.abs(x - A2.cx) / 470, 2.3); // lower edge of the opening
  const tierY = (x, k) => { const rx = 660 + k * 34, u = clamp01(1 - Math.pow((x - A2.cx) / rx, 2)); return 452 - k * 13 - (138 + k * 9) * Math.sqrt(u); }; // k = 0 floor edge
  function paintSink(c, rnd) {
    const R = mkR(rnd, 7301), [ex, ey] = A2.ecl; A2.lamps.length = 0;
    c.fillStyle = lin(c, 0, 0, 0, 200, [[0, '#2a3a6c'], [0.6, '#575d9c'], [1, '#9588b7']]); c.fillRect(0, 0, W, 210);
    for (let i = 0; i < 120; i++) { c.fillStyle = rgba('#ebebfe', R.r(0.25, 0.85)); const r = R.r(0.6, 1.6); c.fillRect(R.r(0, W), R.r(0, 130), r, r); }
    // corona: long soft streamers, then a tight ring
    glow(c, ex, ey, 300, '#b9bcf1', 0.55); glow(c, ex, ey, 130, '#fff0dc', 0.6);
    for (let i = 0; i < 74; i++) { const a = R.r(0, TAU), l = A2.r + R.r(20, 70) + 74 * Math.pow(Math.abs(Math.cos(a - 0.35)), 3), w = R.r(0.03, 0.11); c.fillStyle = rad(c, ex, ey, A2.r, l, [[0, 'rgba(255,246,232,0.34)'], [1, 'rgba(201,203,254,0)']]); c.beginPath(); c.moveTo(ex + Math.cos(a - w) * A2.r, ey + Math.sin(a - w) * A2.r); c.quadraticCurveTo(ex + Math.cos(a - w * 0.2) * l * 0.7, ey + Math.sin(a - w * 0.2) * l * 0.7, ex + Math.cos(a + w * 0.7) * l, ey + Math.sin(a + w * 0.7) * l); c.quadraticCurveTo(ex + Math.cos(a + w * 0.5) * l * 0.7, ey + Math.sin(a + w * 0.5) * l * 0.7, ex + Math.cos(a + w) * A2.r, ey + Math.sin(a + w) * A2.r); c.fill(); }
    c.strokeStyle = 'rgba(255,248,232,0.95)'; c.lineWidth = 4; ell(c, ex, ey, A2.r, A2.r); c.stroke(); c.fillStyle = rad(c, ex, ey, 8, A2.r, [[0, '#131d3f'], [1, '#090f25']]); ell(c, ex, ey, A2.r, A2.r); c.fill();
    glow(c, ex + 33, ey - 33, 18, '#ffffff', 0.95);
    // the wall of the hole: strata bend from the hanging rim to the curved tiers
    const T = 5, wall = (k, x) => lerp(rimY(x) + Math.sin(x * 0.11) * 3 + Math.sin(x * 0.037 + 1) * 5, tierY(x, T), k), curve = (k) => { const p = []; for (let x = -10; x <= W + 10; x += 10) p.push([x, wall(k, x)]); return p; };
    const cols = ['#565690', '#44497c', '#4c4f86', '#394171', '#42497e', '#333c67', '#3b4273']; let prev = curve(0);
    c.fillStyle = '#333c67'; poly(c, prev.concat([[W + 10, H], [-10, H]])); c.fill();
    for (let i = 0; i < cols.length; i++) { const nx = curve((i + 1) / cols.length); c.fillStyle = cols[i]; poly(c, prev.concat(nx.slice().reverse())); c.fill(); c.strokeStyle = 'rgba(19,27,59,0.35)'; c.lineWidth = 1.6; poly(c, nx, true); c.stroke(); prev = nx; }
    for (let i = 0; i < 130; i++) { const x = R.r(-10, W), k = R.r(0.02, 0.9), y = wall(k, x), h = R.r(8, 30); c.fillStyle = rgba(R() < 0.5 ? '#8481b9' : '#162045', R.r(0.1, 0.3)); poly(c, [[x, y], [x + R.r(5, 16), y + 2], [x + R.r(3, 12), y + h], [x + R.r(-3, 2), y + h * 0.8]]); c.fill(); }
    const rim = curve(0); c.strokeStyle = 'rgba(226,215,239,0.85)'; c.lineWidth = 2.4; poly(c, rim, true); c.stroke();
    for (let i = 0; i < 46; i++) { // roots hang over the rim at both sides
      const x = R() < 0.5 ? R.r(0, 210) : R.r(790, W), y = wall(0, x), l = R.r(16, 74), s = R.r(-8, 8); c.strokeStyle = R() < 0.4 ? '#66649e' : '#212b55'; c.lineWidth = R.r(0.8, 2.6); c.beginPath(); c.moveTo(x, y - 2); c.bezierCurveTo(x + s, y + l * 0.3, x - s, y + l * 0.7, x + s * 0.6, y + l); c.stroke();
    }
    // tiers: step face in shade, step top catching the corona
    for (let k = T; k >= 1; k--) {
      const a = [], b = [], d = []; for (let x = -10; x <= W + 10; x += 10) { a.push([x, tierY(x, k)]); b.push([x, tierY(x, k - 0.45)]); d.push([x, tierY(x, k - 1) + 1]); }
      c.fillStyle = lin(c, 0, 0, W, 0, [[0, '#7473ab'], [0.3, '#918dbf'], [0.7, '#7170a7'], [1, '#585b8e']]); poly(c, a.concat(b.slice().reverse())); c.fill(); c.strokeStyle = 'rgba(231,227,247,0.5)'; c.lineWidth = 1; poly(c, a, true); c.stroke();
      c.fillStyle = lin(c, 0, 0, W, 0, [[0, '#313a67'], [0.35, '#3f4778'], [1, '#29335b']]); poly(c, b.concat(d.slice().reverse())); c.fill();
      c.strokeStyle = 'rgba(17,25,55,0.4)'; c.lineWidth = 1; for (let i = 0; i < 26; i++) { const u = (i + (k % 2) * 0.5) / 26, x = u * W; if (R() < 0.8) seg(c, x, tierY(x, k - 0.45), x + (x - A2.cx) * 0.006, tierY(x, k - 1)); }
      if (k % 2) for (let i = 0; i < 9; i++) { const x = 40 + i * 110 + (k === 3 ? 50 : 0); if (Math.abs(x - 640) < 60) continue; A2.lamps.push([x, tierY(x, k - 0.2) - 3, R.r(0, 9)]); }
    }
    for (const x of [410, 590]) { const w = 13; for (let k = T; k >= 1; k--) for (let j = 0; j < 2; j++) { const y = lerp(tierY(x, k), tierY(x, k - 1), j / 2), q = w + (T - k) * 2; c.fillStyle = '#a8a3cd'; c.fillRect(x - q, y, q * 2, 3); c.fillStyle = '#4a5084'; c.fillRect(x - q, y + 3, q * 2, 9); } } // two stairs
    for (const l of A2.lamps) { glow(c, l[0], l[1], 13, '#ffb45a', 0.5); c.fillStyle = '#ffe0a0'; ell(c, l[0], l[1], 2.2, 3); c.fill(); c.fillStyle = '#212b55'; c.fillRect(l[0] - 2.6, l[1] + 2.6, 5.2, 2.2); }
    // ---- the floor (walkable)
    const fl = []; for (let x = -10; x <= W + 10; x += 10) fl.push([x, tierY(x, 0)]);
    c.save(); poly(c, fl.concat([[W + 10, H + 10], [-10, H + 10]])); c.fillStyle = lin(c, 0, 312, 0, H, [[0, '#8887b9'], [0.14, '#7174a9'], [0.5, '#5b6094'], [0.85, '#454b7b'], [1, '#373d67']]); c.fill(); c.clip();
    // paving in rings around the middle of the pit
    const px = 600, py = 446; for (let i = 1; i < 11; i++) { const r = 46 + i * 58, k = 0.29; c.strokeStyle = 'rgba(37,47,91,0.4)'; c.lineWidth = 1.7; ell(c, px, py, r, r * k); c.stroke(); c.strokeStyle = 'rgba(212,209,243,0.22)'; c.lineWidth = 1.1; ell(c, px, py + 1.8, r, r * k); c.stroke(); const n = 8 + i * 4; for (let j = 0; j < n; j++) { const a = (j + (i % 2) * 0.5) / n * TAU, q = r - 58, u = R(); c.strokeStyle = 'rgba(37,47,91,0.3)'; seg(c, px + Math.cos(a) * q, py + Math.sin(a) * q * k, px + Math.cos(a) * r, py + Math.sin(a) * r * k); if (u < 0.35) { const a2 = a + TAU / n; c.fillStyle = rgba(u < 0.18 ? '#232c57' : '#bcb7e1', 0.12); c.beginPath(); c.ellipse(px, py, r, r * k, 0, a, a2); c.ellipse(px, py, q, q * k, 0, a2, a, true); c.fill(); } } }
    soft(c, 640, 430, 330, 96, '#dad7f5', 0.3); soft(c, 640, 452, 150, 34, '#212a55', 0.3); // light through the opening, and the shade of what hangs there
    for (let i = 0; i < 24; i++) { const y = 340 + R() * 240, s = persp(y); soft(c, R.r(0, W), y, R.r(70, 180) * s, R.r(6, 13) * s, i % 2 ? '#2d3766' : '#a6a1cf', 0.18); }
    c.lineCap = 'butt'; for (let i = 0; i < 40; i++) { const x = R.r(60, 900), y = R.r(344, 580), s = 7 * persp(y); c.fillStyle = rgba('#fff2dc', R.r(0.16, 0.4)); c.save(); c.translate(x, y); c.scale(1, 0.42); c.rotate(-0.7); c.beginPath(); c.arc(0, 0, s, -1.9, 1.9); c.quadraticCurveTo(s * 0.35, 0, Math.cos(1.9) * s, -Math.sin(1.9) * s); c.fill(); c.restore(); } // every gap overhead throws a small crescent of light
    c.restore(); c.lineCap = 'round';
    c.strokeStyle = 'rgba(21,30,63,0.5)'; c.lineWidth = 3; poly(c, fl, true); c.stroke();
    // corners: fallen blocks of the rim
    for (const [x, y, w, h, d] of [[10, 606, 62, 58, 1], [74, 612, 40, 36, 1], [950, 606, 64, 62, -1], [884, 612, 42, 34, -1]]) { poly(c, [[x - w, y], [x - w * 0.8, y - h * 0.8], [x + d * w * 0.1, y - h], [x + w * 0.7, y - h * 0.72], [x + w, y]]); c.fillStyle = '#28325d'; c.fill(); poly(c, [[x - w * 0.8, y - h * 0.8], [x + d * w * 0.1, y - h], [x + w * 0.7, y - h * 0.72], [x, y - h * 0.62]]); c.fillStyle = '#68699e'; c.fill(); }
    c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = rad(c, ex, ey, 20, 520, [[0, 'rgba(183,182,238,0.24)'], [1, 'rgba(183,182,238,0)']]); c.fillRect(0, 0, W, H); c.restore();
    vignette(c, 0.42, '#09122f');
  }
  let D2 = null;
  function ray() { const s = mk(256, 256), x = s.getContext('2d'), R = mkR(G.sceneRnd, 7303); x.translate(128, 128); for (let i = 0; i < 40; i++) { const a = R.r(0, TAU), l = R.r(70, 126), w = R.r(0.02, 0.07); x.fillStyle = rad(x, 0, 0, 34, l, [[0, 'rgba(255,240,226,0.4)'], [1, 'rgba(197,203,254,0)']]); x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a - w) * l, Math.sin(a - w) * l); x.lineTo(Math.cos(a + w) * l, Math.sin(a + w) * l); x.fill(); } x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.beginPath(); x.arc(0, 0, 37, 0, TAU); x.fill(); return s; }
  function liveSink(c, t, rnd) {
    if (!D2) { const R = mkR(rnd, 7302); D2 = { ray: ray(), d: [] }; for (let i = 0; i < 40; i++) D2.d.push([R.r(0, W), R.r(0, 420), R.r(5, 14), R.r(0.9, 2), R.r(0, TAU)]); }
    const [ex, ey] = A2.ecl; c.globalCompositeOperation = 'lighter';
    for (const [d, s, a] of [[1, 276, 0.5], [-1, 300, 0.32]]) { c.save(); c.beginPath(); c.moveTo(100, 0); for (let x = 100; x <= 520; x += 30) c.lineTo(x, rimY(x)); c.lineTo(520, 0); c.clip(); c.globalAlpha = a + 0.14 * Math.sin(t * 0.7 + d); c.translate(ex, ey); c.rotate(d * t * 0.035); c.drawImage(D2.ray, -s / 2, -s / 2, s, s); c.restore(); }
    lglow(c, ex + 33, ey - 33, 22, 22, '#ffffff', 0.4 + 0.3 * Math.sin(t * 1.3));
    for (const l of A2.lamps) lglow(c, l[0], l[1], 15, 15, '#ffae52', 0.24 + 0.16 * Math.sin(t * 4.1 + l[2] * 3) * Math.sin(t * 1.3 + l[2]));
    lglow(c, 640, 432, 300, 84, '#b9bcf1', 0.08 + 0.05 * Math.sin(t * 0.5));
    c.globalCompositeOperation = 'source-over'; c.fillStyle = '#e5e5fe'; // dust sinks through the opening
    for (const m of D2.d) { const y = (m[1] + t * m[2]) % 430; c.globalAlpha = 0.55 * Math.sin((y / 430) * Math.PI) * (0.6 + 0.4 * Math.sin(t * 1.4 + m[4])); c.beginPath(); c.arc(m[0] + Math.sin(t * 0.4 + m[4]) * 18, y, m[3], 0, TAU); c.fill(); }
    A2.fall.forEach((p, k) => { for (let i = 0; i < 7; i++) { const u = (t * 0.32 + i / 7 + k * 0.4) % 1; c.globalAlpha = 0.5 * (1 - u); c.fillStyle = '#bcb7e1'; c.fillRect(p[0] + Math.sin(i * 5) * 5, p[1] + u * u * 190, 1.6, 6 + u * 9); } }); // grit trickles from the rim
  }

  G.BACKDROP_ART.dusk_0 = { paint: paintTown, live: liveTown };
  G.BACKDROP_ART.dusk_1 = { paint: paintGlass, live: liveGlass };
  G.BACKDROP_ART.dusk_2 = { paint: paintSink, live: liveSink };
})();
