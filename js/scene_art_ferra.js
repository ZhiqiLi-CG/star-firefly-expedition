// 锈环站 ferra — hand-painted backdrops for its three areas, registered as
// G.BACKDROP_ART['wreck_0' | 'wreck_1' | 'wreck_2'] (contract: js/scene_art_core.js).
//   wreck_0  the docking-ring concourse: a panorama window onto space, the banded planet and the station's own
//            broken ring; dead boards, sealed berth 03, things that came loose and never landed.
//   wreck_1  the foundry hall: one conveyor is still running, one arm still serves it, the others hang where
//            the power left them; a crucible that has not gone cold.
//   wreck_2  the core vault: a round chamber walled with lockers and a colossal round door set with keyholes.
//            The guardian's turntable is inlaid in the floor at (720, 440).
// An interior everywhere: floor plates instead of soil. Everything above y 335 is scenery.
// paint() runs once into a cached canvas; live() adds the light per-frame life (glows and rings are cached sprites).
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
  // tapering limb along points [x, y, halfWidth]
  function limb(c, p, col) {
    const L = [], Q = [];
    for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d; L.push([p[i][0] + nx * p[i][2], p[i][1] + ny * p[i][2]]); Q.push([p[i][0] - nx * p[i][2], p[i][1] - ny * p[i][2]]); }
    const line = (s) => { for (let i = 1; i < s.length - 1; i++) c.quadraticCurveTo(s[i][0], s[i][1], (s[i][0] + s[i + 1][0]) / 2, (s[i][1] + s[i + 1][1]) / 2); c.lineTo(s[s.length - 1][0], s[s.length - 1][1]); };
    c.fillStyle = col; c.beginPath(); c.moveTo(L[0][0], L[0][1]); line(L); Q.reverse(); c.lineTo(Q[0][0], Q[0][1]); line(Q); c.closePath(); c.fill();
  }
  function bez(p, n) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t, k = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]; o.push([0, 1].map((d) => k[0] * p[0][d] + k[1] * p[1][d] + k[2] * p[2][d] + k[3] * p[3][d])); } return o; }

  // ---------------------------------------------------------------------- wreck pieces
  function rust(c, R, x0, y0, x1, y1, n, a) { // blooms with streaks running down from them
    for (let i = 0; i < n; i++) { const x = R.r(x0, x1), y = R.r(y0, y1), s = R.r(3, 11), l = R.r(8, 40), col = R.pick(['#a8552f', '#7c3c2a', '#c26e38']); c.fillStyle = lin(c, 0, y, 0, y + l, [[0, rgba(col, a)], [1, rgba(col, 0)]]); c.fillRect(x - s * 0.4, y, s * R.r(0.3, 0.9), l); c.fillStyle = rgba(col, a * 0.9); smooth(c, [[x - s, y], [x - s * 0.4, y - s * 0.6], [x + s * 0.5, y - s * 0.4], [x + s, y + s * 0.2], [x, y + s * 0.6]]); c.fill(); }
  }
  function panel(c, x, y, w, h, col, o) { // riveted sheet with a lit upper edge
    o = o || {}; c.fillStyle = lin(c, 0, y, 0, y + h, [[0, mix(col, '#c8d8e4', 0.12)], [0.2, col], [1, mix(col, '#0c1220', 0.3)]]); c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(206,226,240,0.26)'; c.fillRect(x, y, w, 1.4); c.fillStyle = 'rgba(8,12,24,0.5)'; c.fillRect(x, y + h - 1.6, w, 1.6); c.fillRect(x + w - 1.4, y, 1.4, h);
    if (o.riv) { c.fillStyle = 'rgba(12,16,30,0.55)'; const q = []; for (let i = 6; i < w - 3; i += o.riv) q.push([x + i, y + 5], [x + i, y + h - 6]); for (const p of q) { c.beginPath(); c.arc(p[0], p[1], 1.4, 0, TAU); c.fill(); } c.fillStyle = 'rgba(214,228,238,0.4)'; for (const p of q) c.fillRect(p[0] - 0.8, p[1] - 1.1, 1, 1); }
  }
  function hazard(c, x, y, w, h, a, s) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = rgba('#2a2830', a); c.fillRect(x, y, w, h); c.fillStyle = rgba('#e08a34', a); s = s || 14; for (let q = x - h; q < x + w + h; q += s * 2) { poly(c, [[q, y + h], [q + s, y + h], [q + s + h, y], [q + h, y]]); c.fill(); } c.restore(); }
  function pipe(c, pts, w, col) { const go = (d, k, q) => { c.strokeStyle = q; c.lineWidth = w * k; c.beginPath(); pts.forEach((p, i) => { if (!i) c.moveTo(p[0] + d, p[1] + d); else if (i < pts.length - 1) c.arcTo(p[0] + d, p[1] + d, pts[i + 1][0] + d, pts[i + 1][1] + d, w * 1.3); else c.lineTo(p[0] + d, p[1] + d); }); c.stroke(); }; c.save(); c.lineCap = 'butt'; go(0, 1.2, 'rgba(8,12,24,0.6)'); go(0, 1, col); go(-w * 0.22, 0.24, mix(col, '#f0e8d4', 0.42)); go(w * 0.28, 0.3, mix(col, '#0c1220', 0.45)); c.restore(); }
  function floorPlates(c, R, o) { // perspective plates: vanishing point (vx, vy), rows from y0 down
    const { vx, vy, y0, step, cols } = o; c.fillStyle = lin(c, 0, y0, 0, H, cols); c.fillRect(0, y0, W, H - y0);
    const rows = [y0]; let d = o.d0; while (rows[rows.length - 1] < H) { rows.push(rows[rows.length - 1] + d); d *= o.grow; }
    const at = (k, y) => vx + (k * step * (y - vy)) / (H - vy);
    for (let r = 0; r < rows.length - 1; r++) { const a = rows[r], b = rows[r + 1]; for (let k = -14; k < 14; k++) { const s = r % 2 ? 0.5 : 0, q = R(); if (at(k + s + 1, b) < 0 || at(k + s, b) > W) { if (at(k + s, a) > W || at(k + s + 1, a) < 0) continue; } poly(c, [[at(k + s, a), a], [at(k + s + 1, a), a], [at(k + s + 1, b), b], [at(k + s, b), b]]); c.fillStyle = q < 0.5 ? rgba(o.lit, q * 0.22) : rgba(o.dk, (q - 0.5) * 0.4); c.fill(); c.strokeStyle = rgba(o.dk, 0.5); c.lineWidth = 1.3; seg(c, at(k + s, a), a, at(k + s, b), b); if (b - a > 14) { const m = persp(a); c.fillStyle = rgba(o.dk, 0.45); for (const [u, v] of [[0.06, 0.16], [0.94, 0.16], [0.06, 0.84], [0.94, 0.84]]) { const y = lerp(a, b, v); ell(c, at(k + s + u, y), y, 1.7 * m, 0.9 * m); c.fill(); } } } c.strokeStyle = rgba(o.dk, 0.55); c.lineWidth = 1.4; seg(c, 0, b, W, b); c.strokeStyle = rgba(o.lit, 0.16); c.lineWidth = 1; seg(c, 0, b + 1.4, W, b + 1.4); }
    return at;
  }
  function scuffs(c, R, y0, n, lit, dk) { for (let i = 0; i < n; i++) { const y = lerp(y0, H, Math.pow(R(), 0.85)), s = persp(y); soft(c, R.r(-30, W + 30), y, R.r(40, 130) * s, R.r(5, 14) * s, R() < 0.5 ? lit : dk, R.r(0.08, 0.22)); } for (let i = 0; i < n; i++) { const y = lerp(y0 + 8, H, R()), x = R.r(0, W), l = R.r(10, 46) * persp(y); c.strokeStyle = rgba(R() < 0.5 ? lit : dk, R.r(0.1, 0.26)); c.lineWidth = R.r(0.6, 1.5); seg(c, x, y, x + l, y + R.r(-3, 3)); } }
  const SIGN = (c, s, x, y, px, col, al) => { c.font = '700 ' + px + 'px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif'; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); };

  // ---------------------------------------------------------------------- live helpers (cached sprites)
  const SPR = {};
  function gspr(col) {
    if (!SPR[col]) { const s = SPR[col] = mk(64, 64), x = s.getContext('2d'); x.fillStyle = rad(x, 32, 32, 0, 32, [[0, rgba(col, 1)], [0.35, rgba(col, 0.45)], [1, rgba(col, 0)]]); x.fillRect(0, 0, 64, 64); }
    return SPR[col];
  }
  function lglow(c, x, y, rx, ry, col, a) { if (a <= 0.004) return; c.globalAlpha = clamp01(a); c.drawImage(gspr(col), x - rx, y - ry, rx * 2, ry * 2); }
  const mkDust = (R, n) => Array.from({ length: n }, () => ({ x: R.r(0, W), y: R.r(50, 590), s: R.r(0.7, 2), vx: R.r(-5, 5), vy: R.r(-3, 2), p: R.r(0, TAU), f: R.r(0.2, 0.6) }));
  function dust(c, L, t, col, a) { c.fillStyle = col; for (const m of L) { const x = (((m.x + m.vx * t) % W) + W) % W, y = 50 + ((((m.y - 50 + m.vy * t) % 540) + 540) % 540); c.globalAlpha = a * (0.45 + 0.55 * Math.sin(t * m.f + m.p)); if (c.globalAlpha <= 0.01) continue; c.beginPath(); c.arc(x, y + Math.sin(t * m.f + m.p) * 6, m.s, 0, TAU); c.fill(); } }
  const flick = (t, p) => { const q = (t * 0.9 + p) % 5; return q < 0.09 || (q > 0.2 && q < 0.26) || (q > 2.4 && q < 2.46) ? 0.15 : 1; };
  function sparks(c, x, y, t, T, p, dir, n) { // a short burst every T seconds
    const k = (t + p) % T; if (k > 0.9) return; const seed = Math.floor((t + p) / T); c.strokeStyle = '#ffe2a0'; c.lineWidth = 1.5;
    for (let i = 0; i < n; i++) { const h = Math.sin(seed * 17.3 + i * 91.7) * 43758.5, r = h - Math.floor(h), h2 = Math.sin(seed * 7.1 + i * 37.3) * 9631.7, q = h2 - Math.floor(h2), vx = (dir + (r - 0.5) * 1.8) * 105, vy = -36 - q * 110, u = Math.max(0, k - q * 0.12), v = Math.max(0, u - 0.035); if (u <= 0 || u > 0.7) continue; c.globalAlpha = 1 - u / 0.7; seg(c, x + vx * u, y + vy * u + 200 * u * u, x + vx * v, y + vy * v + 200 * v * v); }
    if (k < 0.24) { c.globalCompositeOperation = 'lighter'; lglow(c, x, y, 50, 50, '#bfe0ff', (0.24 - k) * 4); c.globalCompositeOperation = 'source-over'; }
  }

  // ====================================================================== wreck_0 · the docking-ring concourse
  const L0 = { win: [236, 62, 806, 292], red: [], junk: [] };
  const winPath = (c, g) => { const [x0, y0, x1, y1] = L0.win, q = 34; poly(c, [[x0 + q - g, y0 - g], [x1 - q + g, y0 - g], [x1 + g, y0 + q - g], [x1 + g, y1 - q * 0.7 + g], [x1 - q * 0.7 + g, y1 + g], [x0 + q * 0.7 - g, y1 + g], [x0 - g, y1 - q * 0.7 + g], [x0 - g, y0 + q - g]]); };
  function paintConcourse(c, rnd) {
    const R = mkR(rnd, 9401), [x0, y0, x1, y1] = L0.win; L0.red.length = 0;
    // back wall
    c.fillStyle = lin(c, 0, 0, 0, 340, [[0, '#1a2338'], [0.5, '#2f3f58'], [1, '#3c4c62']]); c.fillRect(0, 0, W, 345);
    for (let i = 0; i < 4; i++) { panel(c, -8, 40 + i * 74, 122, 74, i % 2 ? '#33435a' : '#3a4b62', { riv: 19 }); panel(c, 114, 40 + i * 74, 104, 74, i % 2 ? '#394a61' : '#314056', { riv: 17 }); panel(c, 824, 40 + i * 74, 144, 74, i % 2 ? '#364760' : '#30405a', { riv: 20 }); }
    // ---- outside
    c.save(); winPath(c, 0); c.clip(); c.fillStyle = lin(c, x0, y0, x1, y1, [[0, '#070a1c'], [0.5, '#101a3c'], [1, '#1c2f58']]); c.fillRect(x0, y0, x1 - x0, y1 - y0);
    glow(c, 330, 120, 190, '#3e6c9c', 0.34); glow(c, 440, 84, 150, '#7a4c80', 0.25); for (let i = 0; i < 230; i++) { const s = R() < 0.08 ? R.r(1.5, 2.3) : R.r(0.5, 1.3); c.fillStyle = rgba(R() < 0.25 ? '#ffd9b0' : '#e4f0ff', R.r(0.3, 1)); c.fillRect(R.r(x0, x1), R.r(y0, y1), s, s); }
    const px = 604, py = 322, pr = 196; glow(c, px, py, pr * 1.28, '#9fd8c4', 0.4); // the planet: tilted bands, lit from the upper left
    c.save(); ell(c, px, py, pr, pr); c.clip(); c.fillStyle = '#5c8f8c'; c.fillRect(px - pr, py - pr, pr * 2, pr * 2); c.translate(px, py); c.rotate(-0.24);
    const bc = ['#8fc0ae', '#4f8c8c', '#d8e0b8', '#c9784e', '#e8b088', '#3f7480', '#79ac9e', '#b8624a', '#ead2a0', '#5a9690']; let by = -pr; for (let i = 0; by < 60; i++) { const h = R.r(9, 27); c.fillStyle = bc[i % bc.length]; c.beginPath(); c.moveTo(-pr, by); for (let q = -pr; q <= pr; q += 12) c.lineTo(q, by + Math.sin(q * 0.03 + i * 2) * 3 + (q * q) / 2600 - 8); for (let q = pr; q >= -pr; q -= 12) c.lineTo(q, by + h + 6 + (q * q) / 2600 - 8); c.fill(); by += h; }
    for (let i = 0; i < 24; i++) { c.strokeStyle = rgba(R() < 0.5 ? '#f4f0d0' : '#2f5c68', R.r(0.15, 0.4)); c.lineWidth = R.r(1, 3); const a = R.r(-pr, pr * 0.7), b = R.r(-pr, 30), l = R.r(30, 120); c.beginPath(); c.moveTo(a, b + (a * a) / 2600); c.quadraticCurveTo(a + l / 2, b + ((a + l / 2) * (a + l / 2)) / 2600 - 2, a + l, b + ((a + l) * (a + l)) / 2600); c.stroke(); } for (const q of [[-96, -62, 9], [-70, -70, 6], [-52, -73, 4], [34, -128, 7], [56, -124, 4]]) { c.fillStyle = 'rgba(244,238,206,0.75)'; ell(c, q[0], q[1], q[2] * 1.7, q[2] * 0.6, -0.05); c.fill(); } c.restore();
    c.save(); ell(c, px, py, pr + 0.5, pr + 0.5); c.clip(); c.fillStyle = rad(c, px - 96, py - 118, 60, 330, [[0, 'rgba(255,240,214,0.25)'], [0.35, 'rgba(60,30,50,0)'], [0.72, 'rgba(16,18,48,0.72)'], [1, 'rgba(8,10,32,0.95)']]); c.fillRect(px - pr, py - pr, pr * 2, pr * 2); c.restore(); c.strokeStyle = 'rgba(232,250,226,0.8)'; c.lineWidth = 2; c.beginPath(); c.arc(px, py, pr, -2.9, -1.05); c.stroke();
    // the station's own ring, sweeping away and broken off
    const ring = (a) => { const e = [418, 420], q = [430 - 60 * Math.sin(a) * 0.2, 236]; return [e[0] + Math.cos(a) * q[0], 306 - Math.sin(a) * 178 + Math.cos(a) * -46]; };
    const thick = (a) => 17 + 13 * Math.pow(Math.abs(Math.cos(a)), 1.6); const A0 = Math.PI * 1.02, A1 = Math.PI * 0.355;
    for (let i = 0; i < 46; i++) { const a = lerp(A0, A1, i / 46), b = lerp(A0, A1, (i + 1) / 46), p = ring(a), q = ring(b), u = thick(a) * (1 - i / 80), v = thick(b) * (1 - (i + 1) / 80), dk = i / 46; const torn = i > 41 ? R.r(0.2, 0.7) : 0;
      c.fillStyle = mix(i % 4 === 0 ? '#8d9cae' : '#6d7d94', '#22304e', dk * 0.55); poly(c, [[p[0], p[1] - u + torn * u], [q[0] + 0.7, q[1] - v + torn * v], [q[0] + 0.7, q[1] + v * 0.4], [p[0], p[1] + u * 0.4]]); c.fill(); c.fillStyle = mix('#3c4a64', '#141d38', dk * 0.6); poly(c, [[p[0], p[1] + u * 0.4], [q[0] + 0.7, q[1] + v * 0.4], [q[0] + 0.7, q[1] + v - torn * v], [p[0], p[1] + u]]); c.fill();
      if (i % 4 === 0) { c.strokeStyle = 'rgba(12,18,40,0.7)'; c.lineWidth = 1.6; seg(c, p[0], p[1] - u, p[0], p[1] + u); } else if (i % 2 && R() < 0.75) { c.fillStyle = R() < 0.3 ? '#ffc46a' : '#1a2440'; poly(c, [[p[0] + 2, p[1] - u * 0.3], [q[0] - 2, q[1] - v * 0.3], [q[0] - 2, q[1] + v * 0.02], [p[0] + 2, p[1] + u * 0.02]]); c.fill(); }
      c.strokeStyle = 'rgba(255,226,186,' + (0.75 - dk * 0.45) + ')'; c.lineWidth = 1.5; if (!torn) seg(c, p[0], p[1] - u, q[0], q[1] - v); if (i % 11 === 6) { c.strokeStyle = '#52617a'; c.lineWidth = 2; seg(c, p[0], p[1] - u, p[0] - 3, p[1] - u - 13); L0.red.push([p[0] - 3, p[1] - u - 14]); } }
    for (let i = 0; i < 34; i++) { const k = Math.pow(R(), 1.3), p = ring(lerp(A1, 0.55, k)), s = R.r(1.5, 6) * (1 - k * 0.5); c.save(); c.translate(p[0] + R.r(-10, 14), p[1] + R.r(-26, 22)); c.rotate(R.r(0, TAU)); c.fillStyle = R.pick(['#8796a8', '#55647c', '#a8785a']); poly(c, [[-s, -s * 0.4], [s * 0.6, -s * 0.6], [s, s * 0.3], [-s * 0.5, s * 0.6]]); c.fill(); c.restore(); }
    c.fillStyle = 'rgba(200,226,255,0.055)'; for (const q of [270, 470, 690]) { poly(c, [[q, y1], [q + 46, y1], [q + 150, y0], [q + 104, y0]]); c.fill(); poly(c, [[q + 58, y1], [q + 68, y1], [q + 172, y0], [q + 162, y0]]); c.fill(); } c.restore();
    // window frame, mullions, sill
    c.strokeStyle = '#121a2c'; c.lineWidth = 20; winPath(c, 9); c.stroke(); c.strokeStyle = '#5b6d84'; c.lineWidth = 12; winPath(c, 9); c.stroke(); c.strokeStyle = 'rgba(214,232,244,0.5)'; c.lineWidth = 1.4; winPath(c, 14); c.stroke(); c.strokeStyle = 'rgba(255,190,130,0.55)'; c.lineWidth = 1.4; winPath(c, 3); c.stroke();
    L0.mull = [[372, 344], [521, 521], [670, 698]]; for (const [a, b] of L0.mull) { c.fillStyle = '#18223a'; poly(c, [[a - 9, y0 - 2], [a + 9, y0 - 2], [b + 9, y1 + 2], [b - 9, y1 + 2]]); c.fill(); c.fillStyle = '#5d6f88'; poly(c, [[a - 6, y0 - 2], [a + 4, y0 - 2], [b + 4, y1 + 2], [b - 6, y1 + 2]]); c.fill(); c.fillStyle = 'rgba(230,240,248,0.4)'; poly(c, [[a - 6, y0], [a - 4.4, y0], [b - 4.4, y1], [b - 6, y1]]); c.fill(); }
    c.strokeStyle = 'rgba(230,244,255,0.6)'; c.lineWidth = 1; for (const p of [[[716, 128], [730, 140], [728, 156], [744, 170]], [[730, 140], [748, 138], [760, 146]], [[728, 156], [714, 166], [710, 182]], [[716, 128], [704, 118]]]) { poly(c, p, true); c.stroke(); } // a star of cracks, long since patched
    c.fillStyle = '#d88038'; c.save(); c.translate(728, 148); c.rotate(-0.3); c.fillRect(-25, -4, 50, 8); c.rotate(1.3); c.fillRect(-20, -4, 40, 8); c.restore();
    // ceiling: ribs with a strip lamp each, cable trays
    c.fillStyle = lin(c, 0, 0, 0, 50, [[0, '#0d1424'], [1, '#26344c']]); poly(c, [[0, 0], [W, 0], [W, 44], [836, 46], [806, 40], [236, 40], [206, 46], [0, 44]]); c.fill(); for (let i = 0; i < 9; i++) { const a = 20 + i * 118; c.fillStyle = '#3b4c66'; poly(c, [[a, 0], [a + 22, 0], [lerp(a, 480, 0.09) + 18, 48], [lerp(a, 480, 0.09), 48]]); c.fill(); c.fillStyle = 'rgba(200,222,238,0.28)'; poly(c, [[a, 0], [a + 2, 0], [lerp(a, 480, 0.09) + 2, 48], [lerp(a, 480, 0.09), 48]]); c.fill(); }
    // berth 03: a round sealed hatch on the left
    const hx = 108, hy = 226; c.fillStyle = '#151d30'; ell(c, hx, hy, 82, 82); c.fill(); c.strokeStyle = '#6b7d92'; c.lineWidth = 9; ell(c, hx, hy, 76, 76); c.stroke(); c.strokeStyle = 'rgba(224,238,246,0.45)'; c.lineWidth = 1.6; c.beginPath(); c.arc(hx, hy, 80, 3.3, 5.4); c.stroke(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.13; c.fillStyle = '#263450'; c.save(); c.translate(hx + Math.cos(a) * 76, hy + Math.sin(a) * 76); c.rotate(a); c.fillRect(-6, -5, 12, 10); c.fillStyle = '#93a6b8'; c.fillRect(-4, -3, 7, 2); c.restore(); }
    c.save(); ell(c, hx, hy, 70, 70); c.clip(); c.fillStyle = lin(c, hx - 70, hy - 70, hx + 60, hy + 70, [[0, '#7c8c9c'], [0.5, '#566880'], [1, '#33425c']]); c.fillRect(hx - 72, hy - 72, 144, 144); c.fillStyle = '#c2682e'; poly(c, [[hx - 72, hy + 10], [hx + 72, hy - 30], [hx + 72, hy - 4], [hx - 72, hy + 36]]); c.fill(); c.strokeStyle = '#1a2338'; c.lineWidth = 3; c.beginPath(); c.moveTo(hx - 72, hy - 14); c.lineTo(hx - 20, hy - 14); c.lineTo(hx + 14, hy + 16); c.lineTo(hx + 72, hy + 16); c.stroke(); c.strokeStyle = 'rgba(224,236,244,0.3)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(hx - 72, hy - 11.6); c.lineTo(hx - 21, hy - 11.6); c.lineTo(hx + 13, hy + 18.4); c.lineTo(hx + 72, hy + 18.4); c.stroke();
    SIGN(c, '03', hx + 12, hy - 36, 44, 'rgba(232,226,206,0.82)'); rust(c, R, hx - 60, hy - 50, hx + 60, hy + 40, 14, 0.5); c.restore(); c.fillStyle = '#26324a'; poly(c, [[hx - 66, 340], [hx - 54, 296], [hx + 54, 296], [hx + 66, 340]]); c.fill(); hazard(c, hx - 56, 296, 112, 9, 0.75, 9); for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(190,212,228,0.3)'; c.fillRect(hx - 60 - i * 2, 310 + i * 10, 120 + i * 4, 1.6); }
    L0.red.push([hx - 82, 132], [hx + 82, 132]); for (const s of [-1, 1]) { c.fillStyle = '#1a2338'; c.fillRect(hx + s * 82 - 5, 126, 10, 12); }
    // right side: shut ticket window under a dead split-flap board
    c.fillStyle = '#111a2c'; c.fillRect(838, 92, 116, 84); c.strokeStyle = '#6a7c92'; c.lineWidth = 3; c.strokeRect(838, 92, 116, 84); for (let r = 0; r < 5; r++) { let q = 845; const L = [6, 4, 2]; for (let g = 0; g < 3; g++) { for (let i = 0; i < L[g]; i++) { c.fillStyle = R() < 0.14 ? '#46556e' : '#222e46'; c.fillRect(q, 99 + r * 15, 7, 11); c.fillStyle = 'rgba(4,8,18,0.8)'; c.fillRect(q, 104 + r * 15, 7, 1); if (R() < 0.26) { c.fillStyle = 'rgba(224,210,170,0.7)'; c.fillRect(q + 2, 101 + r * 15 + R.r(0, 2), 3, 1.6); c.fillRect(q + 2, 106.5 + r * 15, R.r(2, 4), 1.4); } q += 8; } q += 4; } }
    c.fillStyle = '#26344e'; c.fillRect(846, 192, 104, 140); c.fillStyle = '#4b5d78'; c.fillRect(840, 186, 116, 8); c.fillStyle = 'rgba(220,236,246,0.35)'; c.fillRect(840, 186, 116, 1.6); for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#51637c' : '#445670'; c.fillRect(856, 204 + i * 6.6, 84, 6.6); c.fillStyle = 'rgba(10,16,30,0.5)'; c.fillRect(856, 209.6 + i * 6.6, 84, 1); } c.fillStyle = '#74624e'; c.fillRect(836, 276, 122, 9); c.fillStyle = 'rgba(255,224,170,0.5)'; c.fillRect(836, 276, 122, 1.6); panel(c, 850, 285, 100, 47, '#364662', { riv: 15 }); c.save(); c.translate(897, 236); c.rotate(-0.07); c.fillStyle = '#d8cdaa'; c.fillRect(-25, -11, 50, 22); SIGN(c, LL('停运', 'SHUT'), 0, 1, 15, '#7c3a2c'); c.restore();
    // hanging signs; the middle one still has a pulse (live)
    const sign = (x, y, w, h, s, on, tilt) => { c.save(); c.translate(x, y); c.strokeStyle = '#4a5c74'; c.lineWidth = 2.6; seg(c, -w * 0.36, -34, -w * 0.36, 0); if (!tilt) seg(c, w * 0.36, -34, w * 0.36, 0); c.translate(-w * 0.36, 0); c.rotate(tilt || 0); c.translate(w * 0.36, 0); c.fillStyle = '#121a2c'; c.fillRect(-w / 2, 0, w, h); c.strokeStyle = '#66788e'; c.lineWidth = 2; c.strokeRect(-w / 2, 0, w, h); SIGN(c, s, 0, h / 2 + 1, h * 0.56, on ? '#a85c2c' : '#4b5b72'); c.restore(); };
    sign(296, 74, 106, 27, LL('← 泊位 01-03', '← Bay 01-03'), 0, 0.13); sign(600, 74, 126, 28, LL('环廊 · 离港 →', 'Departures →'), 1); L0.sign = [600, 74, 126, 28]; rust(c, R, 0, 60, 214, 260, 16, 0.4); rust(c, R, 830, 60, W, 300, 16, 0.38);
    // skirting under the window: vents and benches nobody left
    panel(c, 206, 303, 632, 29, '#3a4a62', { riv: 40 }); for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(8,14,28,0.65)'; for (let k = 0; k < 4; k++) c.fillRect(250 + i * 82, 310 + k * 4.4, 46, 2); }
    // ---- floor
    const at = floorPlates(c, R, { vx: 480, vy: 214, y0: 332, step: 156, d0: 15, grow: 1.34, lit: '#c4d8ea', dk: '#141c30', cols: [[0, '#6c7d92'], [0.12, '#5a6a82'], [0.5, '#46546c'], [1, '#2e394f']] });
    scuffs(c, R, 336, 34, '#a8bccc', '#1a2236');
    // window light on the plates, cut by the mullions
    c.save(); c.globalCompositeOperation = 'screen'; const wx = [[242, 344], [350, 515], [527, 692], [704, 800]]; wx.forEach((p, i) => { const f = (x, k) => 480 + (x - 480) * (1 + k * 0.62) + k * 26; c.fillStyle = lin(c, 0, 336, 0, 520, i < 1 ? [[0, 'rgba(116,166,214,0.28)'], [1, 'rgba(116,166,214,0)']] : [[0, 'rgba(255,186,126,' + (0.38 - i * 0.03) + ')'], [1, 'rgba(255,170,110,0)']]); poly(c, [[f(p[0], 0), 334], [f(p[1], 0), 334], [f(p[1], 1), 520], [f(p[0], 1), 520]]); c.fill(); }); c.restore();
    // faded guide lane, worn through in places
    for (let i = 0; i < 60; i++) { if (R() < 0.17) continue; const a = i * 16.4 - 10, y = 474 + Math.sin(a * 0.004) * 8; c.fillStyle = rgba('#dc8a3c', R.r(0.22, 0.42)); poly(c, [[a, y], [a + 15.4, y + 0.06], [a + 14.4, y + 8], [a - 1, y + 8]]); c.fill(); } for (const x of [300, 640]) { const y = 505; c.fillStyle = rgba('#dfe6e4', 0.2); poly(c, [[x, y], [x + 34, y - 8], [x + 34, y - 3], [x + 74, y - 3], [x + 74, y + 3], [x + 34, y + 3], [x + 34, y + 8]]); c.fill(); }
    c.fillStyle = lin(c, 0, 332, 0, 348, [[0, 'rgba(10,16,32,0.6)'], [1, 'rgba(10,16,32,0)']]); c.fillRect(0, 332, W, 16);
    for (const x of [286, 416, 640]) { soft(c, x + 40, 338, 62, 6, '#0a1020', 0.6); for (let i = 0; i < 3; i++) { if (x === 416 && i === 1) continue; const q = x + i * 28; c.fillStyle = '#a4562c'; c.fillRect(q, 306, 24, 15); c.fillStyle = '#dc8a48'; c.fillRect(q, 306, 24, 2.4); c.fillStyle = '#7c3f28'; poly(c, [[q, 322], [q + 24, 322], [q + 26, 328], [q - 2, 328]]); c.fill(); } c.fillStyle = '#93a4b4'; c.fillRect(x - 3, 327.6, 87, 2.6); c.fillRect(x + 4, 330, 3, 8); c.fillRect(x + 74, 330, 3, 8); }
    // near corners: a toppled barrier, crates
    c.save(); c.translate(-6, 606); c.rotate(-0.1); c.fillStyle = '#1c263c'; c.fillRect(0, -44, 12, 48); c.fillRect(104, -44, 12, 48); hazard(c, -6, -42, 130, 17, 1, 13); c.fillStyle = 'rgba(255,230,190,0.4)'; c.fillRect(-6, -42, 130, 1.6); c.restore();
    for (const [x, y, s] of [[896, 612, 60], [838, 616, 34]]) { panel(c, x, y - s, s * 1.3, s, '#4e4a4c', { riv: 12 }); c.fillStyle = '#c06a34'; c.fillRect(x, y - s * 0.62, s * 1.3, s * 0.16); c.fillStyle = '#75706c'; poly(c, [[x, y - s], [x + s * 0.14, y - s * 1.14], [x + s * 1.44, y - s * 1.14], [x + s * 1.3, y - s]]); c.fill(); }
    c.save(); c.globalCompositeOperation = 'screen'; glow(c, 580, 230, 420, '#d07c4c', 0.15); c.restore(); vignette(c, 0.55, '#070b1a');
    L0.lit = mk(L0.sign[2], L0.sign[3]); { const x = L0.lit.getContext('2d'); x.fillStyle = 'rgba(255,140,50,0.16)'; x.fillRect(0, 0, 126, 28); SIGN(x, LL('环廊 · 离港 →', 'Departures →'), 63, 15, 15.7, '#ffb45e'); }
  }
  const JUNK = [(c) => { c.fillStyle = '#d8dce0'; poly(c, [[-6, -7], [6, -7], [4.6, 8], [-4.6, 8]]); c.fill(); c.fillStyle = '#c2682e'; c.fillRect(-5.6, -3, 11.2, 4); c.fillStyle = '#3a2c30'; ell(c, 0, -7, 6, 1.8); c.fill(); }, (c) => { c.fillStyle = '#e4d6ae'; c.fillRect(-11, -5, 22, 10); c.fillStyle = '#b05a34'; c.fillRect(-11, -5, 5, 10); c.fillStyle = '#7c7464'; c.fillRect(-3, -2, 11, 1.4); c.fillRect(-3, 1, 7, 1.4); }, (c) => { c.fillStyle = '#93a4b6'; poly(c, [[-6, -4], [0, -7], [6, -4], [6, 3], [0, 6], [-6, 3]]); c.fill(); c.fillStyle = '#22304a'; ell(c, 0, -0.5, 2.6, 2.6); c.fill(); }, (c) => { c.strokeStyle = '#a8b6c4'; c.lineWidth = 4; seg(c, -12, 0, 9, 0); c.lineWidth = 3; c.beginPath(); c.arc(13, 0, 5, 0.7, TAU - 0.7); c.stroke(); }];
  let D0 = null;
  function liveConcourse(c, t, rnd) {
    if (!D0) { const R = mkR(rnd, 9402); D0 = { d: mkDust(R, 60), j: [[292, 250, 0], [452, 168, 1], [590, 262, 2], [318, 176, 3], [212, 112, 2], [664, 250, 1]].map((q) => ({ x: q[0], y: q[1], k: q[2], r: R.r(-0.35, 0.35), p: R.r(0, TAU), s: R.r(0.9, 1.25) })), b: Array.from({ length: 5 }, () => ({ y: R.r(80, 180), v: R.r(3, 8), o: R.r(0, 600), s: R.r(2, 4.4), r: R.r(-0.6, 0.6) })) }; }
    const [x0, y0, x1, y1] = L0.win; // slow wreckage outside
    c.save(); c.beginPath(); c.rect(x0 + 30, y0 + 4, x1 - x0 - 60, y1 - y0 - 8); c.clip(); for (const b of D0.b) { const x = x0 + ((b.o + b.v * t) % 600) - 15; if (L0.mull.some((m) => Math.abs(lerp(m[0], m[1], (b.y - y0) / (y1 - y0)) - x) < 9 + b.s)) continue; c.save(); c.translate(x, b.y); c.rotate(b.r * t); c.fillStyle = '#8494a8'; poly(c, [[-b.s, -b.s * 0.5], [b.s * 0.7, -b.s * 0.7], [b.s, b.s * 0.4], [-b.s * 0.4, b.s * 0.7]]); c.fill(); c.restore(); } c.restore();
    c.globalCompositeOperation = 'lighter'; L0.red.forEach((q, i) => { const k = Math.pow(Math.max(0, Math.sin(t * 1.7 - i * 0.7)), 4); lglow(c, q[0], q[1], 17, 17, '#ff5a34', 0.12 + 0.8 * k); });
    for (let i = 0; i < 3; i++) { c.globalAlpha = 0.045 + 0.02 * Math.sin(t * 0.4 + i * 2); c.fillStyle = '#ffc08a'; const a = [386, 540, 706][i]; poly(c, [[a, 70], [a + 110, 70], [a + 190, 480], [a + 30, 480]]); c.fill(); }
    const f = flick(t, 0) * (0.86 + 0.14 * Math.sin(t * 19)), s = L0.sign; lglow(c, s[0], s[1] + 14, 100, 34, '#ff8c3a', 0.34 * f); c.globalCompositeOperation = 'source-over'; c.globalAlpha = f; c.drawImage(L0.lit, s[0] - s[2] / 2, s[1]);
    c.globalAlpha = 1; for (const j of D0.j) { c.save(); c.translate(j.x + Math.sin(t * 0.16 + j.p) * 22, j.y + Math.sin(t * 0.23 + j.p * 2) * 13); c.rotate(j.p + t * j.r); c.scale(j.s, j.s); JUNK[j.k](c); c.restore(); }
    dust(c, D0.d, t, '#ffe2c0', 0.75);
  }

  // ====================================================================== wreck_1 · the foundry hall
  const ARM = { body: '#b87432', lit: '#e8ac5c', sh: '#6c3d28', dk: '#2b2430', steel: '#8b8a8c' };
  // jointed arm: shoulder (x, y), angles in radians from the horizontal, lengths, scale; f tints for distance
  function arm(c, x, y, a1, l1, a2, l2, a3, s, f, claw) {
    f = f || ((q) => q); const ex = x + Math.cos(a1) * l1 * s, ey = y + Math.sin(a1) * l1 * s, hx = ex + Math.cos(a2) * l2 * s, hy = ey + Math.sin(a2) * l2 * s;
    const link = (x0, y0, x1, y1, w0, w1) => { const d = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / d, ny = (x1 - x0) / d, up = ny > 0 ? -1 : 1; const q = (k, o) => [[x0 + nx * w0 * k * o, y0 + ny * w0 * k * o], [x1 + nx * w1 * k * o, y1 + ny * w1 * k * o]]; const A = q(1, up), B = q(1, -up), C = q(0.45, up); c.fillStyle = f(ARM.body); poly(c, [A[0], A[1], B[1], B[0]]); c.fill(); c.fillStyle = f(ARM.lit); poly(c, [A[0], A[1], C[1], C[0]]); c.fill(); const E = q(0.35, -up); c.fillStyle = f(ARM.sh); poly(c, [E[0], E[1], B[1], B[0]]); c.fill(); };
    const joint = (a, b, r) => { c.fillStyle = f(ARM.dk); ell(c, a, b, r * 1.12, r * 1.12); c.fill(); c.fillStyle = f(ARM.steel); ell(c, a, b, r * 0.78, r * 0.78); c.fill(); c.fillStyle = f(ARM.dk); ell(c, a, b, r * 0.34, r * 0.34); c.fill(); };
    c.strokeStyle = f(ARM.dk); c.lineWidth = 3 * s; c.beginPath(); c.moveTo(x, y - 12 * s); c.quadraticCurveTo((x + ex) / 2, Math.min(y, ey) - 34 * s, ex, ey - 6 * s); c.stroke();
    link(x, y, ex, ey, 11 * s, 8 * s); link(ex, ey, hx, hy, 8 * s, 5 * s); joint(x, y, 15 * s); joint(ex, ey, 10.5 * s); joint(hx, hy, 6.5 * s);
    c.save(); c.translate(hx, hy); c.rotate(a3); c.fillStyle = f(ARM.steel); c.fillRect(2 * s, -4 * s, 12 * s, 8 * s); c.strokeStyle = f(ARM.dk); c.lineWidth = 3.6 * s; const g = claw == null ? 0.5 : claw; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(13 * s, 0); c.lineTo(19 * s, d * (4 + 9 * g) * s); c.lineTo(30 * s, d * (1 + 7 * g) * s); c.stroke(); } c.restore();
    return [hx + Math.cos(a3) * 28 * s, hy + Math.sin(a3) * 28 * s];
  }
  function pedestal(c, x, y0, y1, w, f) { c.fillStyle = f('#3b3440'); poly(c, [[x - w, y1], [x - w * 0.66, y0], [x + w * 0.66, y0], [x + w, y1]]); c.fill(); c.fillStyle = f('#6b5c58'); poly(c, [[x - w, y1], [x - w * 0.66, y0], [x - w * 0.36, y0], [x - w * 0.56, y1]]); c.fill(); c.fillStyle = f('#201c2a'); c.fillRect(x - w * 0.8, y0 - 4, w * 1.6, 6); }
  const L1 = { belt: [262, 306], pour: [806, 180, 250], mouths: [], work: [424, 190] };
  function paintFoundry(c, rnd) {
    const R = mkR(rnd, 9411); L1.mouths.length = 0;
    c.fillStyle = lin(c, 0, 0, 0, 330, [[0, '#17141f'], [0.4, '#33272d'], [0.8, '#6a4433'], [1, '#8a5638']]); c.fillRect(0, 0, W, 335);
    const VX = 520, VY = 232; // far end of the hall: a tall grey opening
    c.fillStyle = '#4a4650'; c.fillRect(424, 96, 192, 170); c.fillStyle = lin(c, 0, 96, 0, 260, [[0, '#b5c3bc'], [1, '#e2b888']]); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if (!((i === 1 && j === 2) || (i === 4 && j === 0))) c.fillRect(434 + i * 36, 104 + j * 34, 30, 28); glow(c, VX, 170, 210, '#ffd49a', 0.45);
    // frames stepping back towards it
    for (let k = 5; k >= 0; k--) { const z = Math.pow(0.66, k), hz = k / 6.4, f = (q) => mix(q, '#a87450', hz), L = lerp(VX, -70, z), Rr = lerp(VX, 1050, z), top = lerp(VY, -70, z), bot = lerp(VY, 344, z), w = 46 * z;
      c.fillStyle = f('#2c2630'); c.fillRect(L, top, w, bot - top); c.fillRect(Rr - w, top, w, bot - top); c.fillStyle = f('#75503e'); c.fillRect(L + w * 0.72, top, w * 0.28, bot - top); c.fillStyle = f('#94603f'); c.fillRect(Rr - w, top, w * 0.24, bot - top); const th = 34 * z; c.fillStyle = f('#2c2630'); c.fillRect(L, top + 34 * z, Rr - L, th); c.fillStyle = f('#80563e'); c.fillRect(L, top + 64 * z, Rr - L, 4 * z);
      c.strokeStyle = f('#3c3036'); c.lineWidth = 5 * z; const n = 9; for (let i = 0; i < n; i++) { const a = lerp(L, Rr, i / n), b = lerp(L, Rr, (i + 1) / n); seg(c, a, top + (i % 2 ? 66 : 110) * z, b, top + (i % 2 ? 110 : 66) * z); } seg(c, L, top + 112 * z, Rr, top + 112 * z);
      c.fillStyle = rgba('#d08a58', 0.05); c.fillRect(0, 0, W, 330); }
    // furnaces along the left wall, mouths still warm
    for (const [x, y, s] of [[318, 262, 0.5], [236, 276, 0.72], [112, 304, 1.08]]) { const f = (q) => mix(q, '#9a6a4a', (1.1 - s) * 0.5); c.fillStyle = f('#3a2f38'); c.beginPath(); c.moveTo(x - 66 * s, y); c.lineTo(x - 62 * s, y - 116 * s); c.quadraticCurveTo(x, y - 178 * s, x + 62 * s, y - 116 * s); c.lineTo(x + 66 * s, y); c.fill(); c.fillStyle = f('#6d4a40'); c.beginPath(); c.moveTo(x + 40 * s, y); c.lineTo(x + 38 * s, y - 130 * s); c.lineTo(x + 62 * s, y - 116 * s); c.lineTo(x + 66 * s, y); c.fill(); c.fillStyle = f('#2a222c'); c.fillRect(x - 15 * s, -10, 30 * s, y - 138 * s); c.fillStyle = f('#6d4a40'); c.fillRect(x + 7 * s, -10, 8 * s, y - 140 * s);
      for (const q of [22, 96]) { c.fillStyle = f('#8b7060'); c.fillRect(x - 65 * s, y - q * s, 130 * s, 7 * s); c.fillStyle = f('#241d28'); for (let i = -4; i <= 4; i++) { ell(c, x + i * 14 * s, y - (q - 3.5) * s, 1.9 * s, 1.9 * s); c.fill(); } } glow(c, x, y - 56 * s, 76 * s, '#ff7a2c', 0.5); c.fillStyle = f('#201820'); c.beginPath(); c.arc(x, y - 58 * s, 30 * s, Math.PI, 0); c.lineTo(x + 30 * s, y - 32 * s); c.lineTo(x - 30 * s, y - 32 * s); c.fill(); c.fillStyle = lin(c, 0, y - 86 * s, 0, y - 34 * s, [[0, '#a83c1c'], [0.6, '#ff8c34'], [1, '#ffe08c']]); c.beginPath(); c.arc(x, y - 58 * s, 24 * s, Math.PI, 0); c.lineTo(x + 24 * s, y - 36 * s); c.lineTo(x - 24 * s, y - 36 * s); c.fill(); c.strokeStyle = f('#201820'); c.lineWidth = 3.4 * s; for (let i = -2; i <= 2; i++) seg(c, x + i * 9 * s, y - 84 * s, x + i * 9 * s, y - 34 * s); L1.mouths.push([x, y - 54 * s, 46 * s]); }
    // the crucible on its yoke, still tilted over the mould
    const kx = 846, ky = 128; c.strokeStyle = '#2a2430'; c.lineWidth = 7; seg(c, kx - 60, -4, kx - 60, ky - 6); seg(c, kx + 62, -4, kx + 62, ky - 6); c.strokeStyle = '#8b6248'; c.lineWidth = 2; seg(c, kx - 62, 0, kx - 62, ky - 6); seg(c, kx + 60, 0, kx + 60, ky - 6); c.save(); c.translate(kx, ky); c.rotate(-0.34); c.fillStyle = lin(c, -56, 0, 56, 0, [[0, '#a86a44'], [0.35, '#5a4248'], [1, '#2a2430']]); c.beginPath(); c.moveTo(-58, -46); c.lineTo(58, -46); c.lineTo(46, 40); c.quadraticCurveTo(0, 66, -46, 40); c.closePath(); c.fill(); for (const q of [-28, 14]) { c.fillStyle = '#94705c'; c.fillRect(-57 + Math.abs(q) * 0.06, q, 114 - Math.abs(q) * 0.12, 8); } c.fillStyle = '#33283a'; ell(c, 0, -46, 60, 15); c.fill(); c.fillStyle = lin(c, -50, 0, 50, 0, [[0, '#fff0a8'], [0.5, '#ffac44'], [1, '#d4541f']]); ell(c, 0, -45, 50, 10); c.fill(); c.fillStyle = '#5a4248'; poly(c, [[-56, -50], [-78, -40], [-72, -30], [-52, -32]]); c.fill(); c.fillStyle = '#ffd070'; poly(c, [[-52, -46], [-76, -39], [-74, -35], [-50, -41]]); c.fill(); c.restore(); for (const s of [-1, 1]) { c.fillStyle = '#2a2430'; ell(c, kx + s * 61, ky - 4, 13, 13); c.fill(); c.fillStyle = '#a07e60'; ell(c, kx + s * 61, ky - 4, 7, 7); c.fill(); }
    glow(c, kx - 10, ky - 40, 150, '#ff9440', 0.42); const mx = kx - 86; L1.pour = [mx, ky + 0, 250]; c.fillStyle = '#2c2530'; poly(c, [[mx - 46, 262], [mx - 40, 238], [mx + 40, 238], [mx + 46, 262]]); c.fill(); c.fillStyle = '#7a5646'; c.fillRect(mx - 42, 236, 84, 5); c.fillStyle = '#ffb04c'; ell(c, mx, 239, 24, 3.4); c.fill();
    // ducts and a dead crane hook
    pipe(c, [[-10, 78], [196, 78], [196, 20], [420, 20]], 15, '#7a5442'); pipe(c, [[-10, 104], [60, 104], [60, 160], [-10, 160]], 11, '#5c5a62'); pipe(c, [[970, 52], [930, 52], [930, 232], [970, 232]], 12, '#6c4c42');
    c.strokeStyle = '#2a2430'; c.lineWidth = 3; seg(c, 655, 0, 655, 100); c.lineWidth = 7; c.beginPath(); c.arc(655, 118, 12, -1.3, 2.5); c.stroke(); c.fillStyle = '#b87432'; c.fillRect(643, 86, 24, 22); c.fillStyle = '#e8ac5c'; c.fillRect(643, 86, 24, 4);
    // idle arms behind the line
    const nf = (q) => q, ff = (q) => mix(q, '#7a4c3c', 0.4); pedestal(c, 604, 210, 268, 18, ff); arm(c, 604, 206, -2.0, 62, 0.75, 62, 1.5, 0.8, ff, 0.7); pedestal(c, 206, 208, 272, 26, nf); arm(c, 206, 200, -1.05, 84, 1.1, 66, 1.65, 1.05, nf, 0.9);
    pedestal(c, 678, 200, 272, 27, nf); arm(c, 678, 192, -1.9, 88, 2.5, 70, 1.5, 1.08, nf, 0.4); pedestal(c, L1.work[0], L1.work[1] + 6, 272, 27, nf); L1.spark = [678 + Math.cos(-1.9) * 95, 192 + Math.sin(-1.9) * 95];
    // the running line: frame and rollers (belt and cargo are live)
    const [b0, b1] = L1.belt; soft(c, 480, 338, 560, 10, '#120c14', 0.7); c.fillStyle = '#2a2430'; c.fillRect(0, b0 + 10, W, 28); for (let x = 30; x < W; x += 118) { c.fillStyle = '#3f3640'; poly(c, [[x, b1 - 8], [x + 20, b1 - 8], [x + 26, 338], [x - 6, 338]]); c.fill(); c.fillStyle = '#75594c'; c.fillRect(x, b1 - 8, 4, 38); } c.fillStyle = '#4c4048'; c.fillRect(0, b0 + 14, W, 20); c.fillStyle = '#a4714a'; c.fillRect(0, b0 + 14, W, 2.4); hazard(c, 0, b0 + 27, W, 6, 0.6, 10);
    // ---- floor
    const at = floorPlates(c, R, { vx: VX, vy: 196, y0: 334, step: 170, d0: 18, grow: 1.4, lit: '#f0c090', dk: '#1a1420', cols: [[0, '#94694f'], [0.14, '#7b5a4c'], [0.5, '#604c4e'], [1, '#3c3440']] });
    scuffs(c, R, 338, 40, '#c89468', '#1c1620');
    for (const [x, y, w, h] of [[210, 392, 78, 10], [556, 540, 116, 17], [836, 436, 90, 12]]) { soft(c, x, y, w, h, '#120e18', 0.5); soft(c, x - w * 0.15, y - 2, w * 0.5, h * 0.32, '#c8845c', 0.2); } // old oil
    soft(c, 770, 366, 240, 40, '#ff9a4c', 0.38); soft(c, 130, 366, 210, 40, '#ff7e34', 0.28); c.fillStyle = lin(c, 0, 334, 0, 350, [[0, 'rgba(16,10,18,0.62)'], [1, 'rgba(16,10,18,0)']]); c.fillRect(0, 334, W, 16);
    // two grates with heat below, flush with the plates
    L1.grate = [[330, 372, 92], [618, 368, 86]]; for (const [x, y, w] of L1.grate) { const h = 17, q = 9, sk = (x + w / 2 - VX) * 0.09; const P = [[x, y - h / 2], [x + w, y - h / 2], [x + w + q + sk, y + h / 2], [x - q + sk, y + h / 2]]; c.fillStyle = '#241a22'; poly(c, P); c.fill(); c.save(); poly(c, P); c.clip(); c.fillStyle = 'rgba(255,122,48,0.5)'; c.fillRect(x - 20, y - h, w + 40, h * 2); c.strokeStyle = '#2f252c'; c.lineWidth = 2.6; for (let i = -1; i < 16; i++) seg(c, x + i * (w / 14), y - h / 2, x - q + sk + i * ((w + q * 2) / 14), y + h / 2); c.lineWidth = 2; seg(c, x - 20, y, x + w + 30, y); c.restore(); c.strokeStyle = '#8f6a54'; c.lineWidth = 1.6; poly(c, P); c.stroke(); }
    // corners: scrap castings
    for (const d of [0, 1]) { c.save(); if (d) { c.translate(W, 0); c.scale(-1, 1); } soft(c, 40, 604, 130, 20, '#120c14', 0.7); wheel(c, 24, 588, 44, 11, '#54433f', '#8c6a50', -0.4); wheel(c, 92, 606, 27, 9, '#443a40', '#76584a', 0.2); c.fillStyle = '#6a4836'; c.save(); c.translate(56, 600); c.rotate(-0.9); c.fillRect(-4, -46, 10, 70); c.fillStyle = '#b07848'; c.fillRect(-4, -46, 3, 70); c.restore(); c.restore(); }
    c.save(); c.globalCompositeOperation = 'screen'; glow(c, 800, 170, 340, '#ff8a3c', 0.2); glow(c, 120, 260, 260, '#ff6a2c', 0.16); c.restore(); vignette(c, 0.45, '#0e0a14');
    const s = L1.item = mk(56, 44), x = s.getContext('2d'); wheel(x, 28, 22, 18, 9, '#6d6a70', '#b8b2aa', 0); const g = L1.hot = mk(56, 44), y = g.getContext('2d'); wheel(y, 28, 22, 18, 9, '#ff8a34', '#ffe08c', 0);
  }
  function wheel(c, x, y, r, n, col, lit, a0) { // spoked casting with square lugs
    c.save(); c.translate(x, y); c.rotate(a0); c.fillStyle = col; for (let i = 0; i < n; i++) { c.save(); c.rotate((i / n) * TAU); c.fillRect(r * 0.86, -r * 0.13, r * 0.3, r * 0.26); c.restore(); } c.beginPath(); c.arc(0, 0, r, 0, TAU); c.arc(0, 0, r * 0.62, 0, TAU, true); c.fill('evenodd'); c.lineWidth = r * 0.17; c.strokeStyle = col; for (let i = 0; i < 5; i++) seg(c, 0, 0, Math.cos((i / 5) * TAU) * r * 0.7, Math.sin((i / 5) * TAU) * r * 0.7); ell(c, 0, 0, r * 0.24, r * 0.24); c.fill(); c.strokeStyle = lit; c.lineWidth = r * 0.07; c.beginPath(); c.arc(0, 0, r * 0.94, 3.5, 5.6); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.62, 0.5, 2.4); c.stroke(); c.restore();
  }
  let D1 = null;
  function liveFoundry(c, t, rnd) {
    if (!D1) { const R = mkR(rnd, 9412); D1 = { e: Array.from({ length: 34 }, () => ({ s: R.i(0, 4), v: R.r(0.1, 0.26), o: R(), x: R.r(-34, 34), h: R.r(70, 190), p: R.r(0, TAU), f: R.r(1, 2.4) })), d: mkDust(R, 24) }; }
    const [b0] = L1.belt, V = 26, P = 124, off = (t * V) % P; // belt surface: cleats, then the castings that cool on their way left
    c.fillStyle = '#392f38'; c.fillRect(0, b0 + 4, W, 11); c.fillStyle = '#5f4c4a'; c.beginPath(); for (let x = -((t * V) % 15.5); x < W; x += 15.5) c.rect(x, b0 + 4, 3, 11); c.fill(); c.fillStyle = '#c08a5c'; c.fillRect(0, b0 + 3.4, W, 1.4);
    const wx = L1.work[0] - 62; let cyc = 9; // items travel right to left; wx is where the arm presses
    for (let i = 0; i < 9; i++) { const x = W + 60 - i * P - off, h = clamp01((x - 330) / 430); c.globalAlpha = 1; c.drawImage(L1.item, x - 28, b0 - 33); if (h > 0) { c.globalAlpha = h * (x > L1.pour[0] + 12 ? 0 : 1); c.drawImage(L1.hot, x - 28, b0 - 33); if (c.globalAlpha > 0) lglow(c, x, b0 - 12, 38, 32, '#ff8a34', h * 0.5); } if (Math.abs(x - wx) < P / 2 + 0.01) cyc = x - wx; }
    c.globalAlpha = 1; // the last working arm: dips as each casting passes, lifts and swings back
    const k = Math.max(0, 1 - Math.abs(cyc) / 34), dip = k * k * (3 - 2 * k), sw = Math.sin((cyc / P) * Math.PI) * 0.1;
    const tip = arm(c, L1.work[0], L1.work[1], -2.22 + dip * 0.13 + sw, 72, lerp(2.0, 1.86, dip), lerp(56, 70, dip), 1.57, 1.02, null, lerp(1, 0.4, dip));
    if (dip > 0.8) { const u = 1 - (t * 6) % 1; c.globalCompositeOperation = 'lighter'; lglow(c, tip[0], tip[1] + 3, 34, 30, '#d8ecff', 0.6 + 0.4 * u); c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#fff0c4'; c.lineWidth = 1.3; for (let i = 0; i < 9; i++) { const q = (t * 2.6 + i * 0.137) % 1, a = -2.9 + i * 0.32; c.globalAlpha = 1 - q; const r = 8 + q * 40; seg(c, tip[0] + Math.cos(a) * r, tip[1] + Math.sin(a) * r * 0.8 + q * q * 26, tip[0] + Math.cos(a) * (r + 7), tip[1] + Math.sin(a) * (r + 7) * 0.8 + q * q * 26); } }
    sparks(c, L1.spark[0], L1.spark[1], t, 4.7, 1.7, -0.5, 18);
    // metal still falling from the lip
    const [px, py, pe] = L1.pour, w = 2.2 + 0.7 * Math.sin(t * 5); c.globalAlpha = 1; c.fillStyle = '#ffc860'; poly(c, [[px - 1, py - 14], [px + 6, py - 12], [px + w, pe - 12], [px - w, pe - 12]]); c.fill(); c.fillStyle = '#fff4c0'; c.fillRect(px - 0.4, py - 8, 1.8, pe - py - 6);
    c.globalCompositeOperation = 'lighter'; lglow(c, px + 2, py + 60, 26, 90, '#ff8a34', 0.32); lglow(c, px, pe - 11, 58, 20, '#ffb050', 0.6 + 0.1 * Math.sin(t * 7)); lglow(c, 838, 84, 90, 48, '#ff9a40', 0.28 + 0.06 * Math.sin(t * 2.1));
    L1.mouths.forEach((m, i) => lglow(c, m[0], m[1], m[2] * 1.7, m[2] * 1.5, '#ff7a2c', 0.26 + 0.1 * Math.sin(t * 2.7 + i * 2) + 0.05 * Math.sin(t * 7.1 + i))); L1.grate.forEach((g, i) => lglow(c, g[0] + g[2] / 2, g[1] - 4, g[2] * 0.75, 24, '#ff7a30', 0.26 + 0.08 * Math.sin(t * 1.6 + i * 2)));
    c.globalCompositeOperation = 'source-over'; for (const e of D1.e) { const src = e.s < 3 ? L1.mouths[e.s] : [px, pe - 14], q = (t * e.v + e.o) % 1; c.globalAlpha = 0.9 * (1 - q); c.fillStyle = q < 0.4 ? '#ffe08a' : '#ff8a4a'; c.fillRect(src[0] + e.x * (0.3 + q) + Math.sin(t * e.f + e.p) * 9 * q, src[1] - q * e.h, 2, 2); }
    dust(c, D1.d, t, '#ffcf9c', 0.4);
  }

  // ====================================================================== wreck_2 · the core vault
  // One pinhole camera: horizon VH, focal VF, camera height CAM; the chamber is a cylinder of radius RC whose axis is AX away.
  const VH = 208, VF = 602, CAM = 1.6, RC = 6, AX = 2.2;
  const pj = (th, y, r) => { r = r || RC; const z = Math.max(0.4, AX + r * Math.cos(th)); return [480 + (VF * r * Math.sin(th)) / z, VH - (VF * (y - CAM)) / z]; };
  const arc = (y, a, b, n, r) => { const o = []; for (let i = 0; i <= n; i++) o.push(pj(lerp(a, b, i / n), y, r)); return o; };
  const L2 = { door: [480, 194, 138], keys: [], lamps: [], holes: [] };
  function keyhole(c, x, y, s, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y - s * 0.35, s * 0.5, 0, TAU); c.fill(); poly(c, [[x - s * 0.22, y - s * 0.2], [x + s * 0.22, y - s * 0.2], [x + s * 0.42, y + s * 0.85], [x - s * 0.42, y + s * 0.85]]); c.fill(); }
  const KEY = (c, k) => { // hangs from (0,0); three heads
    const g = lin(c, -9, 0, 9, 0, [[0, '#f0cc84'], [0.5, '#b98544'], [1, '#6a4630']]); c.strokeStyle = g; c.fillStyle = g; c.lineWidth = 4; if (k === 0) { ell(c, 0, 11, 9, 9); c.stroke(); } else if (k === 1) { for (const a of [-1.57, 0.52, 2.62]) { ell(c, Math.cos(a) * 6, 12 + Math.sin(a) * 6, 4.6, 4.6); c.lineWidth = 3; c.stroke(); } } else { poly(c, [[0, 1], [9, 11], [0, 21], [-9, 11]]); c.stroke(); }
    c.fillRect(-2.4, 20, 4.8, 44); c.fillRect(-5, 22, 10, 3.4); c.fillRect(2, 48, [9, 11, 8][k], 4); c.fillRect(2, 56, [11, 7, 10][k], 5); if (k === 1) c.fillRect(-9, 52, 8, 4); };
  function paintVault(c, rnd) {
    const R = mkR(rnd, 9421), T = 0.98; L2.lamps.length = L2.holes.length = 0; c.fillStyle = '#0b1422'; c.fillRect(0, 0, W, H);
    // ceiling: ribs closing on an oculus above the picture
    const top = arc(3.62, -T, T, 60); c.fillStyle = lin(c, 0, 0, 0, 70, [[0, '#0c1626'], [1, '#23404e']]); poly(c, top.concat([[W + 200, -20], [-200, -20]])); c.fill(); for (let i = -9; i <= 9; i++) { const a = (i / 9) * T, p = pj(a, 3.62), q = [480 + (p[0] - 480) * 0.42, -70]; c.strokeStyle = '#0a1220'; c.lineWidth = 9; seg(c, p[0], p[1], q[0], q[1]); c.strokeStyle = '#3f6a70'; c.lineWidth = 3; seg(c, p[0] - 1, p[1], q[0] - 1, q[1]); }
    // the wall: rows of lockers of three sizes, every one a different shade
    const rows = [[0.5, 1.02], [1.02, 1.34], [1.34, 1.66], [1.66, 2.16], [2.16, 2.48], [2.48, 2.8], [2.8, 3.3]], tone = (th) => Math.exp(-Math.pow(th / 0.62, 2));
    c.fillStyle = '#14222f'; poly(c, arc(3.62, -T, T, 60).concat(arc(0, T, -T, 60))); c.fill();
    rows.forEach(([a, b], r) => { const n = Math.round((T * 2) / ((b - a) > 0.4 ? 0.083 : 0.062)); for (let i = 0; i < n; i++) { const t0 = lerp(-T, T, i / n) + 0.003, t1 = lerp(-T, T, (i + 1) / n) - 0.003, m = (t0 + t1) / 2, k = tone(m), y0 = a + 0.02, y1 = b - 0.02, P = [pj(t0, y1), pj(t1, y1), pj(t1, y0), pj(t0, y0)]; if (P[1][0] < -5 || P[0][0] > W + 5) continue; if (Math.hypot((P[0][0] + P[1][0]) / 2 - 480, (P[0][1] + P[2][1]) / 2 - 194) < 150) continue;
      const open = R() < 0.07, col = mix(mix(R.pick(['#2f5560', '#2a4a58', '#38606a', '#335a5c', '#4c5a56']), '#101c2c', 0.42 * (1 - k)), '#c89a58', 0.1 * k + (R() < 0.08 ? 0.2 : 0)); c.fillStyle = open ? '#060c16' : lin(c, 0, P[0][1], 0, P[2][1], [[0, mix(col, '#e4dcb4', 0.13)], [0.25, col], [1, mix(col, '#0a1220', 0.3)]]); poly(c, P); c.fill(); if (open) { if (R() < 0.6) { c.fillStyle = 'rgba(255,190,96,0.5)'; poly(c, [P[3], P[2], [lerp(P[1][0], P[2][0], 0.6), lerp(P[1][1], P[2][1], 0.6)]]); c.fill(); } continue; }
      c.strokeStyle = rgba('#d8ecdc', 0.1 + 0.18 * k); c.lineWidth = 1; seg(c, P[0][0], P[0][1] + 0.8, P[1][0], P[1][1] + 0.8); const cx = (P[0][0] + P[1][0]) / 2, cy = (P[0][1] + P[2][1]) / 2, s = (P[2][1] - P[1][1]) * 0.13; keyhole(c, cx, cy, Math.max(2.4, s), 'rgba(4,10,20,0.8)'); if (R() < 0.05 + 0.05 * k) L2.holes.push([cx, cy, Math.max(2.4, s), R.r(0, 9)]); } });
    // brass bands, skirting, wall lamps between lockers
    for (const [y0, y1] of [[3.3, 3.4], [1.98 + 0.17, 2.17], [0.42, 0.5]]) { c.fillStyle = lin(c, 0, 0, W, 0, [[0, '#4c3a34'], [0.5, '#d8a45c'], [1, '#4c3a34']]); poly(c, arc(y1, -T, T, 60).concat(arc(y0, T, -T, 60))); c.fill(); } c.fillStyle = lin(c, 0, 0, W, 0, [[0, '#0e1826'], [0.5, '#2c4650'], [1, '#0e1826']]); poly(c, arc(0.42, -T, T, 60).concat(arc(0, T, -T, 60))); c.fill();
    for (const th of [-0.74, -0.5, 0.5, 0.74]) { const p = pj(th, 3.5), q = pj(th, 0), w = 11 / (AX + RC * Math.cos(th)) * 7; c.fillStyle = '#122030'; c.fillRect(p[0] - w, p[1], w * 2, q[1] - p[1]); c.fillStyle = '#4a6c72'; c.fillRect(p[0] - w, p[1], w * 0.5, q[1] - p[1]); c.fillStyle = '#1e3442'; c.fillRect(p[0] - w * 0.5, p[1], w, q[1] - p[1]); const l = pj(th, 1.9), h = 34; glow(c, l[0], l[1], 74, '#5fe0d0', 0.36); c.fillStyle = '#0c1624'; c.fillRect(l[0] - 5, l[1] - h - 4, 10, h * 2 + 8); c.fillStyle = '#b8fff0'; c.fillRect(l[0] - 2.4, l[1] - h, 4.8, h * 2); L2.lamps.push([l[0], l[1], h]); }
    // ---- floor: rings about the chamber's axis, laid with the same camera
    const base = arc(0, -T, T, 60); c.save(); poly(c, [[-10, H + 10]].concat(base.map((p) => [Math.max(-10, Math.min(W + 10, p[0])), p[1]]), [[W + 10, H + 10]])); c.clip(); c.fillStyle = lin(c, 0, 322, 0, H, [[0, '#5b7c7e'], [0.16, '#42626a'], [0.55, '#2f4a58'], [1, '#1b2c3e']]); c.fillRect(0, 300, W, 310);
    const fl = (r, a) => pj(a, 0, r); // points with r along the axis: z = AX + r cos
    for (let k = 0; k < 9; k++) { const r1 = 5.9 - k * 0.55, r0 = r1 - 0.55, n = Math.max(8, Math.round(r1 * 7)); for (let i = 0; i < n; i++) { const a = lerp(-Math.PI, Math.PI, (i + (k % 2) * 0.5) / n), b = a + TAU / n; const zs = [AX + r1 * Math.cos(a), AX + r1 * Math.cos(b), AX + r0 * Math.cos(b), AX + r0 * Math.cos(a)]; if (Math.min(...zs) < 0.9) continue; const q = R(), P = [fl(r1, a), fl(r1, b), fl(r0, b), fl(r0, a)]; c.fillStyle = q < 0.5 ? rgba('#b8e0d4', q * 0.17) : rgba('#0a1626', (q - 0.5) * 0.36); poly(c, P); c.fill(); c.strokeStyle = 'rgba(8,18,32,0.42)'; c.lineWidth = 1.2; seg(c, P[0][0], P[0][1], P[3][0], P[3][1]); } }
    for (let k = 0; k < 9; k++) { const r1 = 5.9 - k * 0.55; for (const [d, col, w] of [[0, 'rgba(8,18,32,0.5)', 2], [0.03, k % 3 === 0 ? 'rgba(218,168,96,0.5)' : 'rgba(190,226,214,0.14)', k % 3 === 0 ? 2.4 : 1]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); let on = 0; for (let i = 0; i <= 120; i++) { const a = lerp(-Math.PI, Math.PI, i / 120); if (AX + (r1 - d) * Math.cos(a) < 0.9) { on = 0; continue; } const p = fl(r1 - d, a); on ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); on = 1; } c.stroke(); } }
    scuffs(c, R, 330, 30, '#9cc8c0', '#0c1828'); soft(c, 480, 372, 330, 62, '#ffc878', 0.42); soft(c, 480, 352, 150, 24, '#ffe6b0', 0.4); for (const l of L2.lamps) soft(c, l[0], 388 + Math.abs(l[0] - 480) * 0.05, 78, 20, '#5fe0d0', 0.2);
    c.fillStyle = 'rgba(6,14,26,0.5)'; poly(c, base.concat(base.slice().reverse().map((p) => [p[0], p[1] + 9]))); c.fill();
    // the guardian's turntable: a dial of ticks and one worn key-shaped slot
    const ox = 720, oy = 446; soft(c, ox, oy, 190, 56, '#ffc878', 0.26); for (const [k, col] of [[1.04, '#0d1a2a'], [1, '#b98a50'], [0.965, '#4d6a70'], [0.8, '#122234'], [0.79, '#40606a']]) { c.fillStyle = col; ell(c, ox, oy + (k > 1 ? 3 : 0), 132 * k, 39 * k); c.fill(); } for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU, l = i % 4 ? 0.88 : 0.83; c.strokeStyle = i % 4 ? 'rgba(214,232,222,0.45)' : '#e0ae68'; c.lineWidth = i % 4 ? 1.1 : 2.2; seg(c, ox + Math.cos(a) * 132 * l, oy + Math.sin(a) * 39 * l, ox + Math.cos(a) * 125, oy + Math.sin(a) * 37); } c.fillStyle = lin(c, ox - 90, 0, ox + 90, 0, [[0, 'rgba(220,240,228,0.16)'], [0.5, 'rgba(220,240,228,0)'], [1, 'rgba(6,14,26,0.3)']]); ell(c, ox, oy, 104, 30.6); c.fill(); c.strokeStyle = 'rgba(8,18,32,0.4)'; c.lineWidth = 1.6; ell(c, ox, oy, 62, 18); c.stroke();
    c.restore();
    // ---- the door's housing
    const [dx, dy, dr] = L2.door; glow(c, dx, dy, dr * 2, '#ffb860', 0.2); soft(c, dx, 338, 210, 15, '#04080f', 0.75); c.fillStyle = '#101c2a'; poly(c, [[dx - 172, 338], [dx - 160, 246], [dx + 160, 246], [dx + 172, 338]]); c.fill(); c.fillStyle = '#3f5c64'; poly(c, [[dx - 172, 338], [dx - 160, 246], [dx - 150, 246], [dx - 156, 338]]); c.fill();
    c.fillStyle = '#0a121e'; ell(c, dx, dy, dr + 19, dr + 19); c.fill(); c.fillStyle = lin(c, dx - dr, dy - dr, dx + dr, dy + dr, [[0, '#8fb0ac'], [0.45, '#48686e'], [1, '#1c3040']]); ell(c, dx, dy, dr + 15, dr + 15); c.fill(); c.strokeStyle = 'rgba(8,16,28,0.7)'; c.lineWidth = 2; for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; seg(c, dx + Math.cos(a) * (dr + 2), dy + Math.sin(a) * (dr + 2), dx + Math.cos(a) * (dr + 15), dy + Math.sin(a) * (dr + 15)); } c.strokeStyle = 'rgba(232,250,236,0.6)'; c.lineWidth = 1.8; c.beginPath(); c.arc(dx, dy, dr + 14, 3.3, 5.3); c.stroke(); c.fillStyle = '#04080e'; ell(c, dx, dy, dr + 2, dr + 2); c.fill(); c.strokeStyle = 'rgba(255,206,122,0.85)'; c.lineWidth = 1.6; ell(c, dx, dy, dr + 0.5, dr + 0.5); c.stroke();
    // steps up to it
    for (let i = 0; i < 3; i++) { const w = 104 + i * 14, y = 326 + i * 7; c.fillStyle = ['#7d9a94', '#69868a', '#557278'][i]; poly(c, [[dx - w, y], [dx + w, y], [dx + w + 5, y + 7], [dx - w - 5, y + 7]]); c.fill(); c.fillStyle = 'rgba(255,226,170,0.55)'; c.fillRect(dx - w, y, w * 2, 1.4); c.fillStyle = 'rgba(8,16,28,0.4)'; c.fillRect(dx - w - 5, y + 5.6, w * 2 + 10, 1.6); }
    doorSprites(R);
    // chains and keys: painted anchors, the keys themselves swing in live
    L2.keys = [[58, 152, 1.2, 0], [152, 104, 0.9, 2], [194, 166, 1, 1], [218, 88, 0.7, 0], [290, 122, 0.7, 2], [672, 92, 0.72, 1], [744, 140, 0.85, 0], [786, 92, 0.95, 2], [812, 166, 0.9, 1], [904, 124, 1.1, 0]];
    // corners: broken lockers spilled on the floor, below the walkable band
    for (const d of [0, 1]) { c.save(); if (d) { c.translate(W, 0); c.scale(-1, 1); } soft(c, 60, 602, 130, 18, '#04080f', 0.8); c.save(); c.translate(-8, 610); c.rotate(-0.09); panel(c, 0, -52, 84, 56, '#345660', { riv: 14 }); keyhole(c, 42, -26, 9, '#081220'); c.restore(); c.save(); c.translate(86, 612); c.rotate(0.16); panel(c, 0, -30, 50, 34, '#2c4652', { riv: 12 }); keyhole(c, 25, -14, 6, '#081220'); c.restore(); c.restore(); }
    c.save(); c.globalCompositeOperation = 'screen'; glow(c, dx, dy, 360, '#f0a850', 0.16); c.restore(); vignette(c, 0.6, '#040a16');
  }
  function doorSprites(R) { // three turning discs, 2x for a clean edge; hub is still
    const S = 2, dr = L2.door[2]; const disc = (r1, r0, f) => { const n = Math.ceil(r1 * 2 + 4), s = mk(n * S, n * S), x = s.getContext('2d'); x.scale(S, S); x.translate(n / 2, n / 2); f(x, r1, r0); return { s, n }; };
    const ann = (x, a, b, col) => { x.fillStyle = col; x.beginPath(); x.arc(0, 0, a, 0, TAU); x.arc(0, 0, b, 0, TAU, true); x.fill('evenodd'); };
    const plate = (x, r1, r0, n, a, b, holeN, hs, brass) => { ann(x, r1, r0, a); for (let i = 0; i < n; i++) { const q = (i / n) * TAU; x.fillStyle = i % 2 ? rgba(b, 0.55) : 'rgba(255,255,255,0)'; x.beginPath(); x.arc(0, 0, r1, q, q + TAU / n); x.arc(0, 0, r0, q + TAU / n, q, true); x.fill(); x.strokeStyle = 'rgba(6,14,26,0.6)'; x.lineWidth = 1.4; seg(x, Math.cos(q) * r0, Math.sin(q) * r0, Math.cos(q) * r1, Math.sin(q) * r1); }
      x.strokeStyle = 'rgba(6,14,26,0.75)'; x.lineWidth = 2.4; ell(x, 0, 0, r1 - 1, r1 - 1); x.stroke(); x.strokeStyle = 'rgba(236,246,226,0.32)'; x.lineWidth = 1.2; ell(x, 0, 0, r1 - 3, r1 - 3); x.stroke(); x.strokeStyle = brass; x.lineWidth = 2; ell(x, 0, 0, r0 + 2, r0 + 2); x.stroke();
      const rm = (r1 + r0) / 2; for (let i = 0; i < holeN; i++) { const q = ((i + 0.5) / holeN) * TAU, s = hs * (i % 3 ? 0.78 : 1); x.save(); x.translate(Math.cos(q) * rm, Math.sin(q) * rm); x.rotate(q + Math.PI / 2); x.fillStyle = 'rgba(6,14,26,0.55)'; ell(x, 0.8, 1.2, s * 1.42, s * 1.5); x.fill(); x.fillStyle = i % 3 ? '#a87c4c' : '#dcae68'; ell(x, 0, 0, s * 1.35, s * 1.42); x.fill(); x.strokeStyle = 'rgba(255,240,200,0.6)'; x.lineWidth = 0.9; x.beginPath(); x.arc(0, 0, s * 1.24, 3.4, 5.2); x.stroke(); keyhole(x, 0, -s * 0.1, s, i % 5 === 1 ? '#fff0b4' : '#0a121e'); x.restore(); } };
    L2.disc = [disc(dr - 4, 92, (x, a, b) => plate(x, a, b, 18, '#4d6f76', '#2f4c58', 18, 9.5, '#c89654')), disc(90, 56, (x, a, b) => plate(x, a, b, 12, '#5f7f80', '#3b5a62', 12, 8, '#d8a45c')), disc(54, 27, (x, a, b) => plate(x, a, b, 8, '#7a938c', '#50706e', 8, 6, '#e4b46c'))];
    L2.hub = disc(27, 0, (x) => { x.fillStyle = rad(x, -8, -9, 2, 30, [[0, '#f6d694'], [0.6, '#b98544'], [1, '#6a4630']]); ell(x, 0, 0, 26, 26); x.fill(); x.strokeStyle = '#3c2a28'; x.lineWidth = 1.6; ell(x, 0, 0, 20, 20); x.stroke(); keyhole(x, 0, -2, 16, '#150f16'); });
    L2.key = [0, 1, 2].map((k) => { const s = mk(80, 140), x = s.getContext('2d'); x.scale(2, 2); x.translate(18, 2); KEY(x, k); return s; });
  }
  let D2 = null;
  const turn = (t, T, p) => { const u = t / T + p, i = Math.floor(u), f = clamp01((u - i) * 4); return i + f * f * (3 - 2 * f); }; // rests, then moves one notch
  function liveVault(c, t, rnd) {
    if (!D2) { const R = mkR(rnd, 9422); D2 = { d: mkDust(R, 38), p: L2.keys.map(() => R.r(0, TAU)) }; }
    const [dx, dy, dr] = L2.door, ang = [turn(t, 5.2, 0) * (TAU / 18), -turn(t, 6.8, 0.4) * (TAU / 12), turn(t, 4.1, 0.7) * (TAU / 8)];
    L2.disc.forEach((d, i) => { c.save(); c.translate(dx, dy); c.rotate(ang[i]); c.drawImage(d.s, -d.n / 2, -d.n / 2, d.n, d.n); c.restore(); }); c.drawImage(L2.hub.s, dx - L2.hub.n / 2, dy - L2.hub.n / 2, L2.hub.n, L2.hub.n);
    c.fillStyle = L2.sheen || (L2.sheen = lin(c, dx - dr, dy - dr, dx + dr, dy + dr, [[0, 'rgba(255,248,220,0.24)'], [0.4, 'rgba(255,248,220,0)'], [0.6, 'rgba(4,10,22,0)'], [1, 'rgba(4,10,22,0.5)']])); ell(c, dx, dy, dr - 4, dr - 4); c.fill();
    c.fillStyle = '#d8a45c'; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + Math.PI / 6, q = 5 * (0.5 + 0.5 * Math.sin(t * 0.5 + i * 0.4)); c.save(); c.translate(dx, dy); c.rotate(a); c.fillStyle = '#0c1624'; c.fillRect(dr - 14, -9, 26, 18); c.fillStyle = '#c4935a'; c.fillRect(dr - 12 + q, -6.5, 22 - q, 13); c.fillStyle = '#f2d492'; c.fillRect(dr - 12 + q, -6.5, 22 - q, 3); c.restore(); }
    c.globalCompositeOperation = 'lighter'; const b = 0.5 + 0.5 * Math.sin(t * 0.8); lglow(c, dx, dy, 60, 60, '#ffb850', 0.24 + 0.24 * b); lglow(c, dx, 350, 240, 34, '#ffb850', 0.12 + 0.1 * b);
    L2.lamps.forEach((l, i) => lglow(c, l[0], l[1], 34, 70, '#5fe0d0', (0.26 + 0.06 * Math.sin(t * 1.2 + i)) * flick(t, i * 1.3))); L2.holes.forEach((h) => lglow(c, h[0], h[1], h[2] * 4, h[2] * 4, '#ffc060', 0.9 * Math.pow(Math.max(0, Math.sin(t * 0.7 + h[3])), 2)));
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; L2.keys.forEach((k, i) => { const a = Math.sin(t * 0.7 + D2.p[i]) * 0.045, l = k[1] + 40; c.save(); c.translate(k[0], -40); c.rotate(a); c.strokeStyle = '#8a7050'; c.lineWidth = 2 * k[2]; c.setLineDash([5, 3]); seg(c, 0, 0, 0, l); c.setLineDash([]); c.translate(0, l); c.scale(k[2], k[2]); c.drawImage(L2.key[k[3]], -18, -2, 40, 70); c.restore(); });
    dust(c, D2.d, t, '#ffe6b4', 0.6);
  }

  G.BACKDROP_ART.wreck_0 = { paint: paintConcourse, live: liveConcourse };
  G.BACKDROP_ART.wreck_1 = { paint: paintFoundry, live: liveFoundry };
  G.BACKDROP_ART.wreck_2 = { paint: paintVault, live: liveVault };
})();
