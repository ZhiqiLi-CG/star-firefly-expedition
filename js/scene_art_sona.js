// 鸣砂星 sona — hand-painted backdrops for its three areas, theme 'dune' (contract: js/scene_art_core.js).
//   dune_0  the singing dunes at golden hour: tall bronze wind harps, and the rings their sound draws in the sand.
//   dune_1  the organ canyon: walls grown out of round stone pipes, banded in rose, cream, plum and sage.
//   dune_2  the glass crater: sand fused into green-gold glass, a splash that froze as a crown around the rim,
//           ripples running out from (720, 446), where the guardian rises.
// Landmarks stand above y 330; the ground below carries only flat marks. paint() runs once into a cached canvas,
// live() adds the light per-frame life (glows are cached sprites).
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

  // ====================================================================== dune_0 · the singing dunes
  // harp: foot x, y, height, direction of the lean
  const B0 = { sun: [250, 236], harps: [[640, 322, 244, 1], [404, 318, 150, -1], [806, 300, 118, 1]], src: [[640, 338], [404, 332]], str: null };
  const S0 = { lit: '#ffd9a2', mid: '#eeb088', sh: '#b56f86', deep: '#7d4a78' };
  // A dune: windward side in the light, a slip face in shade behind the S-shaped crest.
  function dune(c, R, x0, x1, base, px, py, P, k) {
    const f = (h) => mix(h, '#f6c8a0', k), w = x1 - x0, L = [x0 + (px - x0) * 0.55, base - (base - py) * 0.18], Q = [px + (x1 - px) * 0.4, base - (base - py) * 0.3];
    c.fillStyle = lin(c, x0, py, px, base, [[0, f(P.lit)], [0.7, f(P.mid)], [1, f(mix(P.mid, P.sh, 0.25))]]);
    c.beginPath(); c.moveTo(x0, base); c.bezierCurveTo(L[0], L[1], px - w * 0.09, py + 2, px, py); c.bezierCurveTo(px + w * 0.07, py + 6, Q[0], Q[1], x1, base); c.closePath(); c.fill();
    const slip = () => { c.beginPath(); c.moveTo(px, py); c.bezierCurveTo(px + w * 0.07, py + 6, Q[0], Q[1], x1, base); c.lineTo(px - w * 0.06, base); c.bezierCurveTo(px - w * 0.13, base - (base - py) * 0.3, px + w * 0.1, base - (base - py) * 0.55, px, py); c.closePath(); };
    slip(); c.fillStyle = lin(c, 0, py, 0, base, [[0, f(P.sh)], [0.75, f(mix(P.sh, P.mid, 0.35))], [1, f(mix(P.sh, P.mid, 0.6))]]); c.fill();
    c.strokeStyle = rgba('#fff2cc', 0.85 * (1 - k * 0.6)); c.lineWidth = 1.8 * (1 - k * 0.5); c.beginPath(); c.moveTo(px - w * 0.2, py + (base - py) * 0.2); c.quadraticCurveTo(px - w * 0.06, py + 1, px, py); c.bezierCurveTo(px + w * 0.1, base - (base - py) * 0.55, px - w * 0.13, base - (base - py) * 0.3, px - w * 0.06, base); c.stroke();
    c.save(); c.beginPath(); c.moveTo(x0, base); c.bezierCurveTo(L[0], L[1], px - w * 0.09, py + 2, px, py); c.bezierCurveTo(px + w * 0.1, base - (base - py) * 0.55, px - w * 0.13, base - (base - py) * 0.3, px - w * 0.06, base); c.closePath(); c.clip();
    c.strokeStyle = rgba('#b0647a', 0.24 * (1 - k)); c.lineWidth = 1.1; for (let y = py + 10; y < base; y += 6 + (y - py) * 0.05) { c.beginPath(); for (let x = x0; x <= px + w * 0.05; x += 8) { const yy = y + Math.sin(x * 0.05 + y * 0.3) * 1.8 - (x - x0) * 0.03; x === x0 ? c.moveTo(x, yy) : c.lineTo(x, yy); } c.stroke(); } c.restore();
  }
  // The harp's frame: a swept mast like the edge of a sail, and a sounding beam that runs out over the sand.
  function harpGeo(q) {
    const [x, y, h, d] = q, P = [[x, y], [x - d * h * 0.3, y - h * 0.42], [x - d * h * 0.1, y - h * 0.98], [x + d * h * 0.44, y - h]], M = (u) => { const s = 1 - u; return [0, 1].map((i) => s * s * s * P[0][i] + 3 * s * s * u * P[1][i] + 3 * s * u * u * P[2][i] + u * u * u * P[3][i]); };
    const B = (u) => [x + d * h * 0.52 * u, y - h * 0.05 - h * 0.12 * u * u], n = Math.round(6 + h / 28), S = []; for (let i = 1; i <= n; i++) { const a = M(0.3 + 0.68 * i / n), b = B(0.1 + 0.86 * i / n); S.push([a[0], a[1], b[0], b[1]]); } return { M, B, S };
  }
  function harp(c, q) {
    const [x, y, h, d] = q, g = harpGeo(q), w = h * 0.036, L = [], N = [];
    soft(c, x + d * h * 0.25, y + 2, h * 0.42, h * 0.045, '#5e3560', 0.5);
    for (let i = 0; i <= 30; i++) { const u = i / 30, p = g.M(u), z = g.M(Math.min(1, u + 0.02)), o = g.M(Math.max(0, u - 0.02)), l = Math.hypot(z[0] - o[0], z[1] - o[1]) || 1, k = w * (1.25 - 0.85 * u) * (1 + 0.16 * Math.sin(u * 40)); L.push([p[0] - (z[1] - o[1]) / l * k, p[1] + (z[0] - o[0]) / l * k]); N.push([p[0] + (z[1] - o[1]) / l * k, p[1] - (z[0] - o[0]) / l * k]); }
    const beam = [g.B(0), g.B(0.5), g.B(1)]; c.strokeStyle = '#6b3b4c'; c.lineWidth = w * 1.5; poly(c, beam, true); c.stroke(); c.strokeStyle = '#e2a05c'; c.lineWidth = w * 0.5; poly(c, beam.map((p) => [p[0], p[1] - w * 0.4]), true); c.stroke();
    poly(c, L.concat(N.slice().reverse())); c.fillStyle = lin(c, x - h * 0.3, 0, x + h * 0.45, 0, [[0, '#ffdf9a'], [0.35, '#cf8650'], [1, '#7a4454']]); c.fill(); c.strokeStyle = 'rgba(82,40,66,0.6)'; c.lineWidth = 1; c.stroke();
    c.strokeStyle = 'rgba(255,244,206,0.9)'; c.lineWidth = Math.max(1, w * 0.28); poly(c, d > 0 ? L.slice(1, 26) : N.slice(1, 26), true); c.stroke();
    const e = g.M(1); c.fillStyle = '#ffd88c'; ell(c, e[0] + d * w * 0.4, e[1], w * 1.15, w * 1.15); c.fill(); c.strokeStyle = '#8a4c50'; c.stroke();
    c.fillStyle = '#7a4454'; poly(c, [[x - w * 3, y + 2], [x - w * 1.4, y - w * 3], [x + w * 1.4, y - w * 3], [x + w * 3, y + 2]]); c.fill(); c.fillStyle = '#e8ab6c'; poly(c, [[x - w * 3, y + 2], [x - w * 1.4, y - w * 3], [x - w * 0.5, y - w * 3], [x - w * 1.2, y + 2]]); c.fill();
  }
  function ring(c, R, x, y, r, a, lw) { // one ripple in the sand: lit edge and shaded edge, broken where it fades
    const k = 0.27, n = 26; for (let i = 0; i < n; i++) { if (R() < 0.16) continue; const p = (i / n) * TAU, q = p + TAU / n * 1.02, m = a * R.r(0.55, 1); c.lineWidth = lw; c.strokeStyle = rgba('#a35a72', m * 0.75); c.beginPath(); c.ellipse(x, y, r, r * k, 0, p, q); c.stroke(); c.strokeStyle = rgba('#fff0c4', m); c.beginPath(); c.ellipse(x, y + lw * 0.95, r, r * k, 0, p, q); c.stroke(); }
  }
  function paintDunes(c, rnd) {
    const R = mkR(rnd, 6101), [sx, sy] = B0.sun;
    c.fillStyle = lin(c, 0, 0, 0, 310, [[0, '#4f8fa6'], [0.3, '#8bbcb6'], [0.62, '#f0d6a4'], [0.86, '#ffc288'], [1, '#ffb184']]); c.fillRect(0, 0, W, 330);
    // high cloud combed into parallel lines, like staves
    for (let g = 0; g < 4; g++) { const x = [430, -80, 620, 130][g], y = [84, 128, 176, 62][g], w = [420, 360, 380, 300][g]; for (let i = 0; i < 5; i++) { c.strokeStyle = rgba('#fff6e0', 0.34 - i * 0.03); c.lineWidth = R.r(1.6, 4); c.beginPath(); c.moveTo(x + i * 14, y + i * 8); c.bezierCurveTo(x + w * 0.3, y + i * 8 - 16, x + w * 0.6, y + i * 8 + 12, x + w - i * 22, y + i * 8 - 6); c.stroke(); } }
    glow(c, sx, sy, 330, '#ffe2a0', 0.6); glow(c, sx, sy, 100, '#fffbe0', 0.8); c.fillStyle = '#fffbe6'; ell(c, sx, sy, 30, 30); c.fill();
    c.fillStyle = 'rgba(255,246,226,0.5)'; ell(c, 742, 96, 23, 23); c.fill(); c.save(); ell(c, 742, 96, 23, 23); c.clip(); c.fillStyle = 'rgba(124,176,178,0.65)'; ell(c, 751, 90, 23, 23); c.fill(); c.restore();
    for (const q of [[-80, 260, 296, 90, 214, 0.72], [180, 560, 298, 400, 236, 0.75], [470, 830, 298, 640, 206, 0.7], [740, 1060, 298, 930, 222, 0.7]]) dune(c, R, q[0], q[1], q[2], q[3], q[4], S0, q[5]);
    for (const q of [[-160, 330, 312, 84, 222, 0.34], [640, 1090, 312, 884, 190, 0.32], [270, 700, 312, 520, 254, 0.42]]) dune(c, R, q[0], q[1], q[2], q[3], q[4], S0, q[5]);
    harp(c, B0.harps[2]); dune(c, R, 690, 1120, 326, 960, 246, S0, 0.08); dune(c, R, -240, 300, 328, 60, 258, S0, 0.08);
    // ---- the sand (walkable)
    const top = []; for (let x = -10; x <= W + 10; x += 14) top.push([x, 318 + Math.sin(x * 0.012 + 0.6) * 5]);
    poly(c, top.concat([[W + 10, H + 10], [-10, H + 10]])); c.fillStyle = lin(c, 0, 314, 0, H, [[0, '#f8cd98'], [0.2, '#eebb8c'], [0.6, '#dda07e'], [1, '#c0807a']]); c.fill(); c.save(); c.clip();
    for (let i = 0; i < 46; i++) { const y = 324 + Math.pow(R(), 0.85) * 270, s = persp(y); soft(c, R.r(-40, W + 40), y, R.r(80, 210) * s, R.r(6, 15) * s, i % 2 ? '#b0687c' : '#ffe6b0', R.r(0.14, 0.3)); }
    for (let i = 0; i < 90; i++) { const y = 330 + Math.pow(R(), 0.85) * 266, s = persp(y), x = R.r(-40, W), w = R.r(40, 120) * s; c.strokeStyle = rgba(i % 2 ? '#a45e74' : '#fff0c8', 0.2); c.lineWidth = 1.3 * s; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + w * 0.3, y - 4 * s, x + w * 0.6, y + 4 * s, x + w, y); c.stroke(); }
    for (let i = 0; i < 17; i++) { const r = 56 + i * 24 + i * i * 1.1; ring(c, R, B0.src[0][0], B0.src[0][1], r, 0.62 * (1 - i / 19), 1.2 + i * 0.11); }
    for (let i = 0; i < 9; i++) ring(c, R, B0.src[1][0], B0.src[1][1], 34 + i * 19 + i * i, 0.5 * (1 - i / 10), 1.1 + i * 0.1);
    lightPath(c, sx, 326, 330, 560, 60, 180, '#fff0b8', 0.36);
    for (const [x, y, h, d] of B0.harps.slice(0, 2)) { const g = harpGeo([x, y, h, d]); c.strokeStyle = 'rgba(128,70,104,0.3)'; c.lineWidth = h * 0.05; c.beginPath(); for (let i = 0; i <= 20; i++) { const p = g.M(i / 20), a = (y - p[1]); const X = p[0] + a * 0.7, Y = y + 4 + a * 0.34; i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke(); } // long shadows of the harps
    c.restore(); harp(c, B0.harps[1]); harp(c, B0.harps[0]);
    for (const [x0, x1, px, py] of [[-160, 210, 10, 562], [760, 1130, 950, 560]]) dune(c, R, x0, x1, 622, px, py, { lit: '#ffdca4', mid: '#e8a884', sh: '#a4627e' }, 0);
    c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = rad(c, sx, sy, 10, 560, [[0, 'rgba(255,220,150,0.3)'], [1, 'rgba(255,220,150,0)']]); c.fillRect(0, 0, W, H); c.restore(); vignette(c, 0.3, '#5a2c54');
  }
  const mkVeil = (R, n, y0, y1) => { const L = []; for (let i = 0; i < n; i++) L.push([R(), R.r(y0, y1), R.r(0.03, 0.07), R.r(80, 170), R.r(5, 12)]); return L; };
  function veil(c, L, t, col, a) { for (const s of L) { const k = (s[0] + t * s[2]) % 1; lglow(c, lerp(-170, W + 170, k), s[1] + Math.sin(k * 9 + s[0] * 6) * 5, s[3], s[4], col, a * Math.sin(k * Math.PI)); } }
  function pulse(c, x, y, t, r1, col, a, n) { // a note travelling outward over the ground
    c.strokeStyle = col; for (let i = 0; i < n; i++) { const u = (t * 0.11 + i / n) % 1, r = 24 + u * r1; c.globalAlpha = a * Math.min(1, u * 8) * (1 - u); c.lineWidth = 2 + u * 3; ell(c, x, y, r, r * 0.27); c.stroke(); }
  }
  function sparks(c, L, t, col, a) { c.fillStyle = col; for (const m of L) { const y = ((m[1] - t * m[2]) % 560 + 560) % 560 + 30; c.globalAlpha = a * Math.pow(0.5 + 0.5 * Math.sin(t * 1.6 + m[4]), 2); c.beginPath(); c.arc((m[0] + t * 9) % W, y + Math.sin(t * 0.8 + m[4]) * 8, m[3], 0, TAU); c.fill(); } }
  const mkSparks = (R, n) => { const L = []; for (let i = 0; i < n; i++) L.push([R.r(0, W), R.r(0, 560), R.r(3, 11), R.r(0.8, 2), R.r(0, TAU)]); return L; };
  let D0 = null;
  function liveDunes(c, t, rnd) {
    if (!D0) { const R = mkR(rnd, 6102); D0 = { v: mkVeil(R, 7, 330, 580), cr: mkVeil(R, 4, 226, 262), s: mkSparks(R, 34), h: B0.harps.map(harpGeo), gl: mkGlints(R, [[747, 80], [340, 170], [856, 184], [560, 210], [420, 300], [500, 470], [760, 520], [250, 540]], 5, 10) }; }
    const [sx, sy] = B0.sun; c.globalCompositeOperation = 'lighter'; lglow(c, sx, sy, 130, 130, '#ffe2a0', 0.1 + 0.08 * Math.sin(t * 0.7)); c.globalCompositeOperation = 'source-over';
    veil(c, D0.cr, t, '#fff0cc', 0.4); veil(c, D0.v, t, '#ffe9c0', 0.26);
    save2(c, () => { c.beginPath(); c.rect(0, 326, W, H); c.clip(); pulse(c, B0.src[0][0], B0.src[0][1], t, 520, '#fff6d6', 0.6, 4); pulse(c, B0.src[1][0], B0.src[1][1], t + 2.3, 260, '#fff6d6', 0.45, 3); });
    D0.h.forEach((g, k) => { // strings: at rest thin, sounding they blur
      const lw = B0.harps[k][2] / 170; g.S.forEach((s, i) => { const e = Math.pow(0.5 + 0.5 * Math.sin(t * 1.1 - i * 0.55 + k * 2), 6), b = Math.sin(t * 34 + i) * 4.6 * e * lw; c.globalAlpha = 0.72; c.strokeStyle = e > 0.35 ? '#fffbe2' : '#fbe3b0'; c.lineWidth = lw * (0.9 + e * 0.8); c.beginPath(); c.moveTo(s[0], s[1]); c.quadraticCurveTo((s[0] + s[2]) / 2 + b * 2, (s[1] + s[3]) / 2, s[2], s[3]); c.stroke(); });
      const e = g.M(1), d = B0.harps[k][3], h = B0.harps[k][2]; c.globalAlpha = 1; c.fillStyle = k === 1 ? '#3f9a98' : '#d2566a'; c.beginPath(); c.moveTo(e[0], e[1] - 3); // ribbon at the tip
      const wv = (u) => Math.sin(t * 2.6 - u * 5 + k) * h * 0.03 * (0.3 + u); for (let i = 1; i <= 8; i++) c.lineTo(e[0] + i / 8 * h * 0.32, e[1] - 3 + wv(i / 8) + i); for (let i = 7; i >= 0; i--) c.lineTo(e[0] + i / 8 * h * 0.32, e[1] + 4 + wv(i / 8) + i * 0.6); c.fill();
    });
    sparks(c, D0.s, t, '#fff4c8', 0.8); glints(c, D0.gl, t, '#fffdf0');
  }
  function save2(c, f) { c.save(); f(); c.restore(); }

  // ====================================================================== dune_1 · the organ canyon
  const BAND = ['#f7e2c4', '#e8a596', '#c96f7e', '#f3c9a6', '#8fb8a4', '#f6dfc6', '#9c5a80', '#e39a86', '#fbe9cf', '#b8657c', '#a9c4ac', '#f0b89a', '#7e4c78'];
  const B1 = { hor: 300, vent: [], beam: null };
  // One stone pipe. s = scale of its place in the canyon, so that the bands of all pipes line up in perspective.
  function pipe(c, R, x, w, top, s, dark, haze, mouth) {
    const base = B1.hor + s * 38, q = w * 0.17, half = w / 2; c.save();
    c.beginPath(); c.moveTo(x - half, top); c.lineTo(x - half * 1.03, base); c.quadraticCurveTo(x, base + q * 1.7, x + half * 1.03, base); c.lineTo(x + half, top); c.ellipse(x, top, half, q, 0, 0, Math.PI, true); c.closePath(); c.clip();
    let lv = -0.4, i = 0; const H1 = [0.16, 0.1, 0.22, 0.07, 0.13, 0.2, 0.09, 0.15, 0.1, 0.24, 0.08, 0.14, 0.18]; c.fillStyle = BAND[0]; c.fillRect(x - w, top - q * 2, w * 2, base - top + q * 6);
    while (lv < 6) { const h = H1[i % 13], y1 = B1.hor - lv * s * 100, y0 = B1.hor - (lv + h) * s * 100; if (y1 < top - 20) break; c.fillStyle = mix(BAND[i % 13], '#f8d9c0', haze); c.beginPath(); c.moveTo(x - w, y0 - 1); c.quadraticCurveTo(x, y0 + q * 2, x + w, y0 - 1); c.lineTo(x + w, y1); c.quadraticCurveTo(x, y1 + q * 2, x - w, y1); c.fill(); lv += h; i++; }
    const d = '#4a2450', a = 1 - haze; c.fillStyle = lin(c, x - half, 0, x + half, 0, dark ? [[0, rgba(d, 0.62 * a)], [0.3, rgba(d, 0.4 * a)], [0.7, rgba(d, 0.5 * a)], [1, rgba(d, 0.78 * a)]] : [[0, rgba(d, 0.5 * a)], [0.3, rgba(d, 0.1 * a)], [0.55, 'rgba(255,248,222,0.28)'], [0.78, rgba(d, 0.06)], [1, rgba(d, 0.46 * a)]]); c.fillRect(x - w, top - q * 2, w * 2, base - top + q * 6);
    c.fillStyle = lin(c, 0, base - 60 * s, 0, base + q, [[0, rgba(d, 0)], [1, rgba(d, 0.35 * a)]]); c.fillRect(x - w, base - 60 * s, w * 2, 60 * s + q * 2); c.restore();
    c.fillStyle = mix('#fbe6cc', d, dark ? 0.32 : haze * 0.1); ell(c, x, top, half, q); c.fill(); c.fillStyle = mix('#45214a', '#f0c4b4', haze); ell(c, x, top + q * 0.12, half * 0.74, q * 0.7); c.fill();
    if (mouth) { const y = lerp(top, base, mouth), h = w * 0.62, m = w * 0.3; c.fillStyle = mix('#3c1c44', '#f0c4b4', haze); c.beginPath(); c.moveTo(x - m, y); c.quadraticCurveTo(x, y + q, x + m, y); c.lineTo(x + m * 0.8, y - h * 0.7); c.quadraticCurveTo(x, y - h * 1.1, x - m * 0.8, y - h * 0.7); c.fill(); c.strokeStyle = rgba('#fff0d4', 0.75 * a + 0.1); c.lineWidth = Math.max(1, w * 0.05); c.beginPath(); c.moveTo(x - m * 1.15, y + 1); c.quadraticCurveTo(x, y + q * 1.2, x + m * 1.15, y + 1); c.stroke(); }
  }
  function paintCanyon(c, rnd) {
    const R = mkR(rnd, 6201); B1.vent.length = 0;
    c.fillStyle = lin(c, 0, 0, 0, 310, [[0, '#5fb0b4'], [0.5, '#a9d6c4'], [1, '#fdeac8']]); c.fillRect(0, 0, W, 330); glow(c, 560, 150, 260, '#fffbe2', 0.7);
    for (let i = 0; i < 9; i++) { const x = R.r(300, 640), y = R.r(50, 200), w = R.r(70, 190); c.fillStyle = 'rgba(255,252,238,0.42)'; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + w * 0.3, y - 12, x + w * 0.7, y - 9, x + w, y); c.bezierCurveTo(x + w * 0.7, y + 5, x + w * 0.3, y + 5, x, y); c.fill(); }
    // far organs in the haze, then the great one that closes the canyon
    for (let i = 0; i < 26; i++) { const x = 350 + i * 13 + R.r(-3, 3), u = Math.abs(x - 520) / 170; pipe(c, R, x, 14, 236 - 40 * u - R.r(0, 34), 0.28, false, 0.62); }
    const G1 = []; for (let i = -5; i <= 5; i++) G1.push([524 + i * 17, 21, 128 + Math.abs(i) * 21 + (i % 2 ? 9 : 0)]); G1.sort((a, b) => b[2] - a[2]); G1.forEach((p, i) => { pipe(c, R, p[0], p[1], p[2], 0.42, false, 0.3, i > 3 ? 0.74 : 0); if (i > 7) B1.vent.push([p[0], p[2], 0.7]); });
    // the two walls, from far to near: left in the light, right in shade
    for (const d of [-1, 1]) { let u = 0; while (u < 1) {
      const s = lerp(0.42, 1.5, Math.pow(u, 1.25)), x = d < 0 ? lerp(392, -30, Math.pow(u, 1.1)) : lerp(664, 990, Math.pow(u, 1.1)), w = 30 * s * R.r(0.85, 1.25), top = B1.hor - s * R.r(118, 215) - (d > 0 ? 10 : 0);
      pipe(c, R, x + d * w * 0.6, w * 1.05, top - s * R.r(16, 50), s * 0.94, d > 0, 0.26 * (1 - u)); // a second rank behind
      pipe(c, R, x, w, top, s, d > 0, 0.24 * (1 - u), R() < 0.55 ? R.r(0.5, 0.76) : 0); if (top > 60 && R() < 0.4) B1.vent.push([x, top, s]); u += 0.056 * R.r(0.85, 1.15);
    } }
    // ---- the canyon floor (walkable): banded sand that flows out between the walls
    const edge = []; for (let x = -10; x <= W + 10; x += 12) { const u = x < 528 ? (528 - x) / 528 : (x - 528) / 432; edge.push([x, 312 + 34 * Math.pow(clamp01(u), 1.5) + Math.sin(x * 0.07) * 1.6]); }
    c.save(); poly(c, edge.concat([[W + 10, H + 10], [-10, H + 10]])); c.clip(); c.fillStyle = lin(c, 0, 312, 0, H, [[0, '#fbe0bc'], [0.25, '#f0c6a6'], [0.65, '#dfa794'], [1, '#c4868a']]); c.fillRect(0, 300, W, H);
    const FL = ['#fbe6c8', '#e2a08e', '#f4cfae', '#c98090', '#f8dcc0', '#b4c4a8', '#eab49c']; for (let i = 0; i < 15; i++) { const a = -2.5 + i * 0.36, w = R.r(0.09, 0.2), f = (k, y) => { const z = Math.pow((y - 306) / 294, 0.9); return 524 + k * 470 * z + Math.sin(y * 0.024 + k * 1.3) * 60 * z; }, p = [], q = []; for (let y = 310; y <= 610; y += 12) { p.push([f(a, y), y]); q.push([f(a + w, y), y]); } c.fillStyle = rgba(FL[i % 7], 0.5); poly(c, p.concat(q.reverse())); c.fill(); }
    c.fillStyle = 'rgba(96,46,92,0.2)'; poly(c, [[660, 310], [1000, 310], [1000, 620], [900, 620], [770, 470], [690, 372]]); c.fill(); // shade of the right wall
    for (let i = 0; i < 34; i++) { const y = 322 + Math.pow(R(), 0.85) * 270, s = persp(y); soft(c, R.r(-40, W + 40), y, R.r(70, 190) * s, R.r(6, 14) * s, i % 2 ? '#a8627c' : '#fff2d2', R.r(0.14, 0.28)); }
    for (let i = 0; i < 80; i++) { const y = 336 + R() * 256, s = persp(y), x = R.r(0, W); c.fillStyle = R() < 0.5 ? '#a9647a' : '#f9e4c6'; ell(c, x, y, R.r(1.4, 4) * s, R.r(0.9, 2) * s); c.fill(); }
    c.restore(); for (let i = 0; i < 34; i++) { const u = R(), x = R() < 0.5 ? lerp(-10, 400, u) : lerp(650, 970, u), k = x < 528 ? (528 - x) / 528 : (x - 528) / 432, y = 316 + 34 * Math.pow(k, 1.5), s = 3 + k * 9 * R(); soft(c, x, y + 1, s * 1.6, s * 0.4, '#5a2c58', 0.4); ell(c, x, y - s * 0.3, s, s * 0.62); c.fillStyle = R.pick(BAND); c.fill(); c.fillStyle = 'rgba(80,36,80,0.28)'; ell(c, x + s * 0.2, y - s * 0.1, s * 0.8, s * 0.42); c.fill(); }
    for (const [x, y, w, a] of [[16, 612, 46, -0.12], [74, 616, 30, 0.3], [944, 612, 48, 0.1], [884, 618, 30, -0.35]]) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.rect(-w / 2, -60, w, 90); c.fillStyle = lin(c, -w / 2, 0, w / 2, 0, [[0, '#a05a78'], [0.45, '#f0c0a4'], [1, '#8a4a70']]); c.fill(); c.fillStyle = 'rgba(247,226,196,0.6)'; c.fillRect(-w / 2, -38, w, 9); c.fillRect(-w / 2, -16, w, 5); c.fillStyle = '#fbe6cc'; ell(c, 0, -60, w / 2, w * 0.17); c.fill(); c.fillStyle = '#45214a'; ell(c, 0, -59, w * 0.37, w * 0.12); c.fill(); c.restore(); } // broken pipes in the corners
    c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = rad(c, 540, 180, 10, 430, [[0, 'rgba(255,240,206,0.3)'], [1, 'rgba(255,240,206,0)']]); c.fillRect(0, 0, W, H); c.restore(); vignette(c, 0.32, '#4c2450');
  }
  function beamSprite() { const s = mk(520, 470), x = s.getContext('2d'); x.globalCompositeOperation = 'lighter'; for (const [a, w] of [[0, 60], [120, 34], [210, 78]]) { x.fillStyle = lin(x, 0, 0, 0, 470, [[0, 'rgba(255,240,200,0)'], [0.3, 'rgba(255,240,200,0.2)'], [1, 'rgba(255,240,200,0)']]); poly(x, [[300 + a * 0.6, 0], [300 + a * 0.6 + w * 0.6, 0], [a + w * 1.3, 470], [a, 470]]); x.fill(); } return s; }
  let D1 = null;
  function liveCanyon(c, t, rnd) {
    if (!D1) { const R = mkR(rnd, 6202); D1 = { v: mkVeil(R, 6, 330, 570), s: mkSparks(R, 36), b: beamSprite() }; }
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.72 + 0.24 * Math.sin(t * 0.4); c.drawImage(D1.b, 190, 20); c.globalCompositeOperation = 'source-over';
    B1.vent.forEach((p, k) => { // the pipes play one after another: a breath of dust and a ring of sound
      const u = ((t * 0.42 + k * 0.618) % 3) / 1.15; if (u > 1) return; const z = 22 * p[2]; for (let i = 0; i < 4; i++) { const v = clamp01(u * 1.3 - i * 0.1); if (v > 0) lglow(c, p[0] + Math.sin(i * 2 + u * 4) * z * 0.3 * v, p[1] - v * z * 3, z * (0.3 + v * 0.7), z * (0.25 + v * 0.5), '#fff4dc', 0.6 * Math.sin(v * Math.PI)); }
      c.globalAlpha = 0.65 * (1 - u); c.strokeStyle = '#fffbea'; c.lineWidth = 1.6; for (const o of [0, 0.25]) if (u > o) { const r = z * (0.5 + (u - o) * 2.4); ell(c, p[0], p[1] - (u - o) * z * 1.6, r, r * 0.3); c.stroke(); }
    });
    veil(c, D1.v, t, '#fff0d4', 0.28); sparks(c, D1.s, t, '#fffbe4', 0.85);
  }

  // ====================================================================== dune_2 · the glass crater
  const B2 = { x: 720, y: 446, sun: [250, 206], tips: [] };
  const crY = (x) => 226 - 96 * Math.pow(Math.abs(x - 500) / 500, 2.2); // the crown's lip: lowest straight ahead
  function paintCrater(c, rnd) {
    const R = mkR(rnd, 6301), [sx, sy] = B2.sun; B2.tips.length = 0;
    c.fillStyle = lin(c, 0, 0, 0, 280, [[0, '#0f3550'], [0.35, '#2a7480'], [0.68, '#a9c078'], [1, '#ffd67a']]); c.fillRect(0, 0, W, 300);
    for (let i = 0; i < 110; i++) { const y = Math.pow(R(), 1.5) * 150, r = R.r(0.6, 1.6); c.fillStyle = rgba('#f4ffe8', R.r(0.3, 0.9) * (1 - y / 170)); c.fillRect(R.r(0, W), y, r, r); }
    for (const [x, y, r] of [[560, 84, 17], [604, 112, 8]]) { glow(c, x, y, r * 3, '#fff0c0', 0.3); c.fillStyle = lin(c, x - r, y - r, x + r, y + r, [[0, '#fffbe4'], [1, '#c9c08c']]); ell(c, x, y, r, r); c.fill(); }
    glow(c, sx, sy, 320, '#ffd884', 0.75); glow(c, sx, sy, 80, '#fffbe0', 0.85); c.fillStyle = '#fffbe6'; ell(c, sx, sy, 28, 28); c.fill();
    // the splash that froze: fingers of glass on the lip, each ending in a drop
    const finger = (x, h, w, back) => {
      const y = crY(x) + 6, k = (x - 500) / 500, tx = x + k * h * 0.42, ty = y - h, near = Math.exp(-Math.pow((tx - sx) / 190, 2)), A = back ? '#8fb07a' : mix('#46b07c', '#ffdc66', 0.42 + near * 0.55), B = back ? '#5b9078' : '#1c8a72';
      c.fillStyle = lin(c, 0, ty, 0, y + 10, [[0, mix(A, '#fff8cc', 0.45)], [0.4, A], [1, B]]); c.globalAlpha = back ? 0.65 : 0.94;
      c.beginPath(); c.moveTo(x - w * 2.3, y + 12); c.bezierCurveTo(x - w * 0.8, y - h * 0.12, x - w * 0.5 + k * h * 0.1, y - h * 0.5, tx - w * 0.42, ty + w * 0.3); c.lineTo(tx + w * 0.42, ty + w * 0.3); c.bezierCurveTo(x + w * 0.5 + k * h * 0.1, y - h * 0.5, x + w * 0.8, y - h * 0.12, x + w * 2.3, y + 12); c.closePath(); c.fill(); c.globalAlpha = 1;
      const r = w * (back ? 0.46 : 0.54); glow(c, tx, ty, r * 3, '#ffeaa0', 0.35 + near * 0.3); c.fillStyle = rad(c, tx - r * 0.3, ty - r * 0.4, 0.5, r * 1.3, [[0, '#fffde6'], [0.5, mix(A, '#ffe89c', 0.5)], [1, B]]); c.beginPath(); c.moveTo(tx + k * r, ty - r * 2.1); c.bezierCurveTo(tx + r * 0.5, ty - r, tx + r, ty - r * 0.3, tx + r, ty + r * 0.3); c.bezierCurveTo(tx + r, ty + r * 1.5, tx - r, ty + r * 1.5, tx - r, ty + r * 0.3); c.bezierCurveTo(tx - r, ty - r * 0.3, tx - r * 0.5, ty - r, tx + k * r, ty - r * 2.1); c.fill();
      if (!back) { c.strokeStyle = 'rgba(255,253,224,0.85)'; c.lineWidth = Math.max(1, w * 0.13); c.beginPath(); c.moveTo(x - w * 1.3, y + 4); c.bezierCurveTo(x - w * 0.55, y - h * 0.12, x - w * 0.28 + k * h * 0.1, y - h * 0.5, tx - w * 0.14, ty + w * 1.2); c.stroke(); B2.tips.push([tx, ty, r]); }
    };
    for (let i = 0; i < 21; i++) finger(i * 48 + R.r(-10, 10), R.r(26, 58), R.r(6, 9), true);
    const line = (f) => { const p = []; for (let x = -10; x <= W + 10; x += 10) p.push([x, f(x)]); return p; }, flY = (x) => 452 - 140 * Math.sqrt(clamp01(1 - Math.pow((x - 500) / 660, 2)));
    const lip = line((x) => crY(x) + 8 + Math.sin(x * 0.05) * 3); poly(c, lip.concat([[W + 10, H], [-10, H]])); c.fillStyle = '#2a7a6c'; c.fill();
    for (let i = 0; i < 14; i++) { const x = 12 + i * 72 + R.r(-12, 12); finger(x, R.r(50, 96) * (0.75 + 0.6 * Math.abs(x - 500) / 500), R.r(10, 15), false); }
    // the bowl: glass that ran down in sheets and set in shallow steps
    const N = 7, row = (k) => line((x) => lerp(crY(x) + 8 + Math.sin(x * 0.05) * 3 * (1 - k), flY(x), Math.pow(k, 0.85)) + Math.sin(x * 0.022 + k * 9) * 3 * (1 - k)), CB = ['#ecd868', '#a8d068', '#5cc07c', '#34a67c', '#229078', '#1b7c70', '#176a68']; let prev = row(0);
    for (let i = 0; i < N; i++) { const nx = row((i + 1) / N), y0 = prev[50][1], y1 = nx[50][1]; c.fillStyle = lin(c, 0, 0, W, 0, [[0, mix(CB[i], '#ffe492', 0.12)], [0.26, mix(CB[i], '#ffe492', 0.5)], [0.6, CB[i]], [1, mix(CB[i], '#0e3a48', 0.35)]]); poly(c, prev.concat(nx.slice().reverse())); c.fill(); c.strokeStyle = 'rgba(8,48,54,0.34)'; c.lineWidth = 3; poly(c, nx.map((p) => [p[0], p[1] - 2.4]), true); c.stroke(); c.strokeStyle = rgba('#fff4b8', 0.75 - i * 0.05); c.lineWidth = 1.5; poly(c, nx, true); c.stroke(); prev = nx; }
    c.strokeStyle = 'rgba(255,253,220,0.9)'; c.lineWidth = 2.6; poly(c, lip, true); c.stroke();
    for (let i = 0; i < 70; i++) { const x = R.r(-10, W), k = R.r(0.02, 0.7), y = lerp(crY(x) + 8, flY(x), k), l = R.r(14, 46), w = R.r(2, 7); c.fillStyle = lin(c, 0, y, 0, y + l, [[0, rgba(R() < 0.65 ? '#fff6be' : '#0d4650', 0.34)], [1, rgba('#fff6be', 0)]]); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w, y + l * 0.5, x + w * 0.4 + (500 - x) * 0.03, y + l); c.quadraticCurveTo(x - w * 0.6, y + l * 0.5, x, y); c.fill(); } // runs in the glass
    // ---- the floor (walkable)
    const fl = line(flY); c.save(); poly(c, fl.concat([[W + 10, H + 10], [-10, H + 10]])); c.clip(); c.fillStyle = lin(c, 0, 312, 0, H, [[0, '#a6cc74'], [0.14, '#68b87c'], [0.45, '#3a9a7a'], [0.8, '#28806f'], [1, '#1f6a66']]); c.fillRect(0, 300, W, H);
    for (let i = 0; i < 40; i++) { const y = 322 + Math.pow(R(), 0.85) * 270, s = persp(y); soft(c, R.r(-40, W + 40), y, R.r(80, 200) * s, R.r(6, 14) * s, i % 2 ? '#24605e' : '#e6da94', R.r(0.12, 0.26)); }
    const { x: bx, y: by } = B2; for (let i = 24; i >= 0; i--) { // ripples of the great blow, set in the glass
      const r = 40 + i * 30 + i * i * 0.5, k = 0.29, a = 0.8 * (1 - i / 30), w = 3 + i * 0.32; c.lineWidth = w; c.strokeStyle = rgba('#1d5757', a * 0.5); ell(c, bx, by, r, r * k); c.stroke(); c.lineWidth = w * 0.45; c.strokeStyle = lin(c, bx - r, by - r * k, bx + r, by + r * k, [[0, rgba('#fff3b4', a)], [0.5, rgba('#e8dc94', a * 0.45)], [1, rgba('#b8d49c', a * 0.6)]]); ell(c, bx, by + w * 0.7, r, r * k); c.stroke();
    }
    for (let i = 0; i < 26; i++) { // the blow also cracked it: straight fractures running outward, with a clear flake beside each
      let a = (i + R.r(-0.3, 0.3)) / 26 * TAU, q = R.r(60, 190), x = bx + Math.cos(a) * q, y = by + Math.sin(a) * q * 0.29; const p = [[x, y]]; for (let j = 0; j < R.i(2, 4); j++) { const l = R.r(40, 120); a += R.r(-0.22, 0.22); x += Math.cos(a) * l; y += Math.sin(a) * l * 0.29; p.push([x, y]); }
      const e = p[p.length - 1], m = p[1]; c.fillStyle = rgba(i % 2 ? '#fff6b8' : '#0f4c56', 0.16); poly(c, [p[0], m, e, [m[0] + R.r(-30, 30), m[1] + R.r(6, 16)]]); c.fill(); c.strokeStyle = 'rgba(14,70,74,0.45)'; c.lineWidth = 1.5; poly(c, p, true); c.stroke(); c.strokeStyle = 'rgba(255,252,214,0.6)'; c.lineWidth = 0.8; poly(c, p.map((z) => [z[0], z[1] + 1.3]), true); c.stroke();
    }
    c.fillStyle = rad(c, bx, by, 2, 60, [[0, 'rgba(255,246,190,0.5)'], [1, 'rgba(255,246,190,0)']]); ell(c, bx, by, 60, 17); c.fill(); lightPath(c, 262, 334, 350, 560, 60, 170, '#fff0ae', 0.42);
    for (let i = 0; i < 34; i++) { const x = R.r(0, W), y = R.r(350, 590), s = persp(y); c.fillStyle = 'rgba(255,250,214,0.4)'; ell(c, x, y, 2.6 * s, 1.5 * s); c.fill(); c.strokeStyle = 'rgba(20,70,72,0.35)'; c.lineWidth = 0.8; ell(c, x + 0.6, y + 0.6, 3 * s, 1.8 * s); c.stroke(); } // bubbles
    c.restore(); c.strokeStyle = 'rgba(12,56,60,0.45)'; c.lineWidth = 3; poly(c, fl, true); c.stroke();
    for (const [x, d] of [[-4, 1], [964, -1]]) for (const [o, h, w] of [[2, 74, 24], [44, 44, 17], [82, 24, 12]]) { const X = x + d * o; c.fillStyle = lin(c, 0, 604 - h, 0, 606, [[0, '#e6e08e'], [0.4, '#62a882'], [1, '#1f5f5e']]); c.beginPath(); c.moveTo(X - w, 610); c.bezierCurveTo(X - w * 0.5, 600 - h * 0.3, X + d * h * 0.12 - w * 0.4, 606 - h, X + d * h * 0.2, 604 - h); c.bezierCurveTo(X + d * h * 0.12 + w * 0.5, 606 - h, X + w * 0.6, 600 - h * 0.3, X + w, 610); c.fill(); c.strokeStyle = 'rgba(255,253,220,0.7)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(X - w * 0.5, 604); c.quadraticCurveTo(X - w * 0.1, 600 - h * 0.4, X + d * h * 0.16, 610 - h); c.stroke(); }
    c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = rad(c, sx, sy, 10, 520, [[0, 'rgba(255,206,96,0.2)'], [1, 'rgba(255,206,96,0)']]); c.fillRect(0, 0, W, H); c.restore(); vignette(c, 0.36, '#04283a');
  }
  let D2 = null;
  function liveCrater(c, t, rnd) {
    if (!D2) { const R = mkR(rnd, 6302); D2 = { s: mkSparks(R, 34), gl: mkGlints(R, B2.tips.filter((p, i) => i % 2).map((p) => [p[0] - 3, p[1] - 3]).concat([[120, 300], [420, 296], [860, 300], [330, 420], [560, 520], [880, 500], [180, 500], [470, 380]]), 5, 11) }; }
    c.globalCompositeOperation = 'lighter'; const [sx, sy] = B2.sun; lglow(c, sx, sy, 130, 130, '#ffe09a', 0.1 + 0.08 * Math.sin(t * 0.6));
    B2.tips.forEach((p, i) => lglow(c, p[0], p[1], p[2] * 3.4, p[2] * 3.4, '#ffeaa0', 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.2 - i * 0.6), 4))); // the crown rings from left to right
    pulse(c, B2.x, B2.y, t, 440, '#fff6be', 0.55, 3);
    lglow(c, B2.x, B2.y, 130, 36, '#fff0a8', 0.16 + 0.1 * Math.sin(t * 1.4)); lglow(c, 320 + Math.sin(t * 0.3) * 40, 450, 220, 60, '#ffe9a0', 0.09);
    c.globalCompositeOperation = 'source-over'; sparks(c, D2.s, t, '#fffbd0', 0.85); glints(c, D2.gl, t, '#ffffff');
  }

  G.BACKDROP_ART.dune_0 = { paint: paintDunes, live: liveDunes };
  G.BACKDROP_ART.dune_1 = { paint: paintCanyon, live: liveCanyon };
  G.BACKDROP_ART.dune_2 = { paint: paintCrater, live: liveCrater };
})();
