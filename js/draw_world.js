// 星萤远征 draw_world.js — scenery backdrops (7 themes x 3 variants), ship interiors, starfield, the pilot,
// NPCs, ores, portals, planet icons, the 萤火号 and the particle / floating-text fx system.
// Pure Canvas 2D paths and gradients. Static layers are cached in offscreen canvases; only light
// overlays are animated per frame. Layout randomness comes from a seeded PRNG (mulberry32).
(function () {
  'use strict';
  const G = window.G;
  const W = G.W, H = G.H, TAU = Math.PI * 2;
  const FONT = '"Noto Sans SC", sans-serif';
  const INK = '#1f2747'; // cartoon outline colour

  // =====================================================================
  // helpers
  // =====================================================================
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeRng(seed) {
    const r = mulberry32((seed | 0) ^ 0x2f6b9e37);
    const R = () => r();
    R.range = (a, b) => a + r() * (b - a);
    R.int = (a, b) => Math.floor(a + r() * (b - a + 1));
    R.pick = (arr) => arr[Math.floor(r() * arr.length) % arr.length];
    R.chance = (p) => r() < p;
    return R;
  }
  function hashStr(s) {
    let h = 2166136261; s = String(s);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  // wrap x into [-m, W+m)
  function wrapX(x, m) { const span = W + 2 * m; return ((((x + m) % span) + span) % span) - m; }
  function clamp01(v) { return v > 0 ? (v < 1 ? v : 1) : 0; }

  // ---- colours ----
  let colorCache = {}, colorCount = 0;
  function rgbOf(c) {
    let v = colorCache[c];
    if (v) return v;
    v = [200, 200, 200];
    if (typeof c === 'string') {
      if (c[0] === '#') {
        let h = c.slice(1);
        if (h.length === 3 || h.length === 4) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
        const n = parseInt(h.slice(0, 6), 16);
        if (!isNaN(n)) v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      } else {
        const m = c.match(/[\d.]+/g);
        if (m && m.length >= 3) v = [+m[0], +m[1], +m[2]];
      }
    }
    if (++colorCount > 4000) { colorCache = {}; colorCount = 0; }
    colorCache[c] = v;
    return v;
  }
  function rgba(c, a) { const p = rgbOf(c); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + clamp01(a).toFixed(3) + ')'; }
  function mix(c1, c2, k) {
    const a = rgbOf(c1), b = rgbOf(c2);
    return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * k) + ',' + Math.round(a[1] + (b[1] - a[1]) * k) + ',' + Math.round(a[2] + (b[2] - a[2]) * k) + ')';
  }
  function shade(c, f) { return f >= 0 ? mix(c, '#ffffff', f) : mix(c, '#000000', -f); }
  function haze(P, toward, k) {
    const o = {};
    for (const key in P) o[key] = typeof P[key] === 'string' && P[key][0] === '#' ? mix(P[key], toward, k) : P[key];
    return o;
  }

  // ---- paths ----
  function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.01, r), 0, TAU); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU); }
  function rrectSub(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  function rrect(c, x, y, w, h, r) { c.beginPath(); rrectSub(c, x, y, w, h, r); }
  function starPath(c, x, y, r1, r2, n, rot) {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (rot || 0) - Math.PI / 2 + (i * Math.PI) / n, r = i % 2 ? r2 : r1;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i) c.lineTo(px, py); else c.moveTo(px, py);
    }
    c.closePath();
  }
  function poly(c, pts) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); }
  function lin(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    for (const s of stops) g.addColorStop(s[0], s[1]);
    return g;
  }
  function rad(c, x0, y0, r0, x1, y1, r1, stops) {
    const g = c.createRadialGradient(x0, y0, Math.max(0, r0), x1, y1, Math.max(0.01, r1));
    for (const s of stops) g.addColorStop(s[0], s[1]);
    return g;
  }
  function radC(c, x, y, r, stops) { return rad(c, x, y, 0, x, y, r, stops); }
  function glow(c, x, y, r, col, a) {
    if (r <= 0.5 || a <= 0) return;
    c.fillStyle = radC(c, x, y, r, [[0, rgba(col, a)], [0.4, rgba(col, a * 0.45)], [1, rgba(col, 0)]]);
    circle(c, x, y, r); c.fill();
  }
  function softShadow(c, x, y, rx, ry, a) { c.fillStyle = 'rgba(10,14,40,' + (a == null ? 0.22 : a) + ')'; ell(c, x, y, rx, ry); c.fill(); }
  function inked(c, col, lw) { c.fillStyle = col; c.fill(); c.lineWidth = lw || 1.6; c.strokeStyle = INK; c.stroke(); }
  function sparkle(c, x, y, r, col, a) {
    if (a <= 0.01 || r <= 0.2) return;
    starPath(c, x, y, r, r * 0.28, 4, 0); c.fillStyle = rgba(col, a); c.fill();
  }
  function line(c, x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  function pill(ctx, text, x, y, border) {
    ctx.save();
    ctx.font = 'bold 14px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 22, h = 24;
    rrect(ctx, x - w / 2, y - h / 2, w, h, 12);
    ctx.fillStyle = 'rgba(14,22,52,0.8)'; ctx.fill();
    ctx.strokeStyle = border || 'rgba(127,240,224,0.85)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.fillText(text, x, y + 1);
    ctx.restore();
  }

  // ---- scenery building blocks ----
  function skyGrad(c, cols, y1) {
    c.fillStyle = lin(c, 0, 0, 0, y1, [[0, cols[0]], [0.55, cols[1]], [1, cols[2]]]);
    c.fillRect(0, 0, W, H);
  }
  function ridgePts(R, baseY, amp, segs) {
    const pts = [];
    for (let i = 0; i <= segs; i++) pts.push([-40 + ((W + 80) * i) / segs, baseY - R() * amp]);
    return pts;
  }
  function ridgeTrace(c, pts) {
    c.lineTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1];
      c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
  }
  // smooth silhouette across the width, filled down to the bottom
  function ridge(c, R, baseY, amp, segs, style, edge) {
    const pts = ridgePts(R, baseY, amp, segs);
    c.beginPath(); c.moveTo(-40, H + 10); ridgeTrace(c, pts); c.lineTo(W + 40, H + 10); c.closePath();
    c.fillStyle = style; c.fill();
    if (edge) {
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); ridgeTrace(c, pts);
      c.strokeStyle = edge; c.lineWidth = 3; c.stroke();
    }
    return pts;
  }
  function bumps(c, R, y, jitter, rMin, rMax, col) {
    c.fillStyle = col; c.beginPath();
    for (let x = -20; x < W + 30;) {
      const r = R.range(rMin, rMax), yy = y - R() * jitter;
      c.moveTo(x + r, yy); c.arc(x, yy, r, 0, TAU);
      x += r * R.range(0.9, 1.5);
    }
    c.rect(-20, y - 2, W + 40, 60);
    c.fill();
  }
  const CLOUD_PARTS = [[-34, 6, 16], [-16, -6, 22], [8, -12, 26], [30, -4, 20], [48, 6, 13], [-50, 10, 10]];
  function cloud(c, x, y, s, col, a) {
    c.save();
    if (a != null) c.globalAlpha *= a;
    c.fillStyle = col; c.beginPath();
    for (const p of CLOUD_PARTS) {
      const cx = x + p[0] * s, cy = y + p[1] * s, r = p[2] * s;
      c.moveTo(cx + r, cy); c.arc(cx, cy, r, 0, TAU);
    }
    c.moveTo(x + 58 * s, y + 12 * s); c.ellipse(x, y + 12 * s, 58 * s, 10 * s, 0, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(110,130,190,0.13)'; ell(c, x + 2 * s, y + 15 * s, 50 * s, 6 * s); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)'; circle(c, x + 2 * s, y - 18 * s, 10 * s); c.fill();
    c.restore();
  }
  function staticStars(c, R, n, y0, y1, col) {
    for (let i = 0; i < n; i++) {
      const r = R.range(0.6, 1.7);
      c.fillStyle = rgba(col || '#ffffff', R.range(0.25, 0.9));
      c.fillRect(R.range(0, W), R.range(y0, y1), r, r);
    }
  }
  function makeStars(R, n, y0, y1) {
    const out = [];
    for (let i = 0; i < n; i++) out.push({ x: R.range(0, W), y: R.range(y0, y1), ph: R.range(0, TAU), r: R.range(0.8, 2.2) });
    return out;
  }
  function twinkle(ctx, t, stars, col) {
    if (!stars || !stars.length) return;
    col = col || '#ffffff';
    for (const s of stars) {
      const a = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 2.1 + s.ph));
      if (s.r > 1.7) sparkle(ctx, s.x, s.y, s.r * 2.4, col, a);
      else { ctx.fillStyle = rgba(col, a); ctx.fillRect(s.x - s.r / 2, s.y - s.r / 2, s.r, s.r); }
    }
  }
  function sunDisc(c, x, y, r, col, glowA) {
    glow(c, x, y, r * 4.2, col, glowA == null ? 0.55 : glowA);
    c.fillStyle = col; circle(c, x, y, r); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.45)'; circle(c, x - r * 0.25, y - r * 0.25, r * 0.55); c.fill();
  }
  function moonDisc(c, x, y, r, col) {
    glow(c, x, y, r * 3.2, col, 0.35);
    c.fillStyle = col; circle(c, x, y, r); c.fill();
    c.fillStyle = 'rgba(150,160,210,0.35)';
    circle(c, x - r * 0.3, y - r * 0.2, r * 0.22); c.fill();
    circle(c, x + r * 0.35, y + r * 0.25, r * 0.16); c.fill();
    circle(c, x + r * 0.05, y + r * 0.45, r * 0.1); c.fill();
  }
  function leafShape(c, x, y, len, ang, w, col, vein) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.45, -w, len, 0); c.quadraticCurveTo(len * 0.45, w, 0, 0);
    c.fillStyle = col; c.fill();
    if (vein) { c.strokeStyle = vein; c.lineWidth = Math.max(0.8, w * 0.18); line(c, 0, 0, len * 0.9, 0); }
    c.restore();
  }
  function fern(c, x, y, len, ang, col) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.strokeStyle = col; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -len * 0.12, len, 0); c.stroke();
    for (let i = 1; i < 10; i++) {
      const k = i / 10, px = len * k, py = -0.24 * len * k * (1 - k), l = len * 0.3 * (1 - k * 0.75);
      leafShape(c, px, py, l, -1.05, l * 0.25, col);
      leafShape(c, px, py, l, 1.05, l * 0.25, col);
    }
    c.restore();
  }
  function tuft(c, x, y, s, col) {
    c.strokeStyle = col; c.lineWidth = 1.6 * s; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - 3 * s, y); c.quadraticCurveTo(x - 4 * s, y - 5 * s, x - 7 * s, y - 8 * s);
    c.moveTo(x, y); c.quadraticCurveTo(x, y - 6 * s, x + 1 * s, y - 11 * s);
    c.moveTo(x + 3 * s, y); c.quadraticCurveTo(x + 5 * s, y - 5 * s, x + 8 * s, y - 7 * s);
    c.stroke();
  }
  function flower(c, x, y, s, col) {
    c.strokeStyle = 'rgba(40,90,50,0.6)'; c.lineWidth = 1.2 * s; line(c, x, y, x, y - 6 * s);
    c.fillStyle = col;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; circle(c, x + Math.cos(a) * 2.6 * s, y - 7 * s + Math.sin(a) * 2.6 * s, 2.1 * s); c.fill(); }
    c.fillStyle = '#fff3a0'; circle(c, x, y - 7 * s, 1.6 * s); c.fill();
  }
  function pebble(c, x, y, s, col) {
    c.fillStyle = col; ell(c, x, y, 5 * s, 3 * s); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.3)'; ell(c, x - 1.5 * s, y - 1 * s, 2 * s, 1 * s); c.fill();
  }
  function rock(c, x, y, w, h, col, col2) {
    c.fillStyle = col; c.beginPath();
    c.moveTo(x - w / 2, y); c.quadraticCurveTo(x - w * 0.55, y - h * 0.8, x - w * 0.12, y - h);
    c.quadraticCurveTo(x + w * 0.38, y - h * 1.04, x + w / 2, y - h * 0.3); c.quadraticCurveTo(x + w * 0.56, y, x + w * 0.4, y);
    c.closePath(); c.fill();
    c.fillStyle = col2; c.beginPath();
    c.moveTo(x - w * 0.32, y - h * 0.58); c.quadraticCurveTo(x - w * 0.12, y - h * 0.95, x + w * 0.22, y - h * 0.86);
    c.quadraticCurveTo(x, y - h * 0.72, x - w * 0.32, y - h * 0.58); c.fill();
    c.fillStyle = 'rgba(10,10,30,0.18)'; ell(c, x + w * 0.05, y, w * 0.52, Math.max(1, h * 0.08)); c.fill();
  }
  function mesa(c, x, baseY, w, h, col, topCol) {
    c.fillStyle = col;
    poly(c, [[x, baseY], [x + w * 0.1, baseY - h * 0.62], [x + w * 0.17, baseY - h], [x + w * 0.83, baseY - h], [x + w * 0.9, baseY - h * 0.6], [x + w, baseY]]);
    c.fill();
    if (topCol) { c.fillStyle = topCol; c.fillRect(x + w * 0.17, baseY - h, w * 0.66, Math.max(2, h * 0.06)); }
  }
  function crystal(c, x, y, h, w, ang, col, hi) {
    c.save(); c.translate(x, y); c.rotate(ang);
    poly(c, [[-w / 2, 0], [-w / 2, -h * 0.74], [0, -h], [w / 2, -h * 0.74], [w / 2, 0]]); c.fillStyle = col; c.fill();
    poly(c, [[0, 0], [0, -h], [w / 2, -h * 0.74], [w / 2, 0]]); c.fillStyle = 'rgba(20,10,50,0.22)'; c.fill();
    if (hi) { poly(c, [[-w * 0.36, -h * 0.1], [-w * 0.36, -h * 0.7], [-w * 0.18, -h * 0.82], [-w * 0.18, -h * 0.14]]); c.fillStyle = hi; c.fill(); }
    c.restore();
  }
  function crystalCluster(c, R, x, y, s, col, hi, glowCol) {
    if (glowCol) glow(c, x, y - 14 * s, 46 * s, glowCol, 0.35);
    const n = R.int(3, 5);
    for (let i = 0; i < n; i++) {
      const k = n === 1 ? 0 : i / (n - 1) - 0.5;
      crystal(c, x + k * 26 * s, y + Math.abs(k) * 4 * s, R.range(22, 52) * s * (1 - Math.abs(k) * 0.6), R.range(9, 14) * s, k * 1.1 + R.range(-0.15, 0.15), i % 2 ? shade(col, -0.12) : col, hi);
    }
  }
  function groundPath(c, R, y0, col, a) {
    const x0 = R.range(400, 560), x1 = R.range(330, 630), xm = R.range(280, 680);
    c.save(); c.globalAlpha *= a; c.fillStyle = col;
    c.beginPath();
    c.moveTo(x0 - 16, y0);
    c.quadraticCurveTo(xm - 80, (y0 + H) / 2, x1 - 170, H + 5);
    c.lineTo(x1 + 170, H + 5);
    c.quadraticCurveTo(xm + 80, (y0 + H) / 2, x0 + 16, y0);
    c.closePath(); c.fill();
    c.restore();
  }
  function cracks(c, R, n, y0, y1, col, lw, glowCol) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < n; i++) {
      let x = R.range(0, W), y = R.range(y0, y1), ang = R.range(0, TAU);
      const pts = [[x, y]];
      for (let j = 0; j < 5; j++) { ang += R.range(-0.9, 0.9); x += Math.cos(ang) * R.range(10, 26); y += Math.sin(ang) * R.range(3, 9); pts.push([x, y]); }
      const trace = () => { c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); };
      if (glowCol) { trace(); c.strokeStyle = rgba(glowCol, 0.25); c.lineWidth = lw * 4; c.stroke(); }
      trace(); c.strokeStyle = col; c.lineWidth = lw; c.stroke();
    }
    c.restore();
  }
  function edgeX(R) { return R() < 0.5 ? R.range(10, 230) : R.range(730, 950); }
  function motesAnim(ctx, t, motes, col, rise) {
    for (const m of motes) {
      let x, y;
      if (rise) { const span = m.y1 - m.y0; y = m.y1 - ((((t * m.sp * 18 + m.ph * 40) % span) + span) % span); x = m.x + Math.sin(t * m.sp + m.ph) * 16; }
      else { x = wrapX(m.x + t * m.sp * 14, 20); y = m.y + Math.sin(t * m.sp * 1.3 + m.ph) * 10; }
      const a = 0.35 + 0.35 * Math.sin(t * 2 + m.ph);
      ctx.fillStyle = rgba(col, a); circle(ctx, x, y, m.r); ctx.fill();
    }
  }
  function makeMotes(R, n, y0, y1) {
    const out = [];
    for (let i = 0; i < n; i++) out.push({ x: R.range(0, W), y: R.range(y0, y1), y0, y1, ph: R.range(0, TAU), sp: R.range(0.4, 1.1), r: R.range(1, 2.4) });
    return out;
  }
  function makeClouds(R, n, y0, y1, s0, s1) {
    const out = [];
    for (let i = 0; i < n; i++) out.push({ x: R.range(0, W + 300), y: R.range(y0, y1), s: R.range(s0, s1), sp: R.range(4, 11) });
    return out;
  }
  function cloudsAnim(ctx, t, clouds, col, a) { for (const cl of clouds) cloud(ctx, wrapX(cl.x + t * cl.sp, 140), cl.y, cl.s, col, a); }

  // =====================================================================
  // themes
  // =====================================================================
  const THEMES = {};

  // ---------------------------------------------------------------- forest
  const FOREST = [
    { sky: ['#78cdf5', '#b5e9fb', '#eefbe2'], sun: '#fff6c0', far: '#a3d6b4', far2: '#86c49c', mid: '#69b47a', g0: '#93d36c', g1: '#5ca94d', path: '#d4ea98', leaf: '#4aa24f', leaf2: '#86d562', trunk: '#8b5d3e', fruit: '#ffd65a', flower: ['#ffd65a', '#ff8fb1', '#ffffff', '#9ad8ff'], fg: '#3d8a45', cloud: '#ffffff' },
    { sky: ['#5ab5ae', '#9fdcc2', '#dcf3cf'], sun: '#f4ffd0', far: '#6aa98f', far2: '#55977c', mid: '#3f8a63', g0: '#74bd5d', g1: '#3c8a45', path: '#b2dc88', leaf: '#2f8a55', leaf2: '#5cb86e', trunk: '#6f4a35', fruit: '#9ff0ff', flower: ['#9ff0ff', '#ffe27a', '#f6a6ff'], fg: '#2a6e45', cap: ['#e8665a', '#f0a04a', '#c86ad8', '#5ab0e8'], cloud: '#effff4' },
    { sky: ['#2f3570', '#7d64ad', '#f4b49a'], sun: '#ffe9c8', far: '#56568f', far2: '#4a4f80', mid: '#3c5a6c', g0: '#4f8c62', g1: '#2c5a48', path: '#74a87a', leaf: '#2f6a5a', leaf2: '#4f9070', trunk: '#4a3a4a', fruit: '#ffe27a', flower: ['#ffe27a', '#ffb0d0', '#b0f0ff'], fg: '#1f4a40', cloud: '#c8b8e8' },
  ];
  function lanternTree(c, x, y, s, P, R) {
    c.fillStyle = P.trunk; c.beginPath();
    c.moveTo(x - 8 * s, y); c.quadraticCurveTo(x - 2 * s, y - 36 * s, x - 5 * s, y - 64 * s);
    c.lineTo(x + 5 * s, y - 64 * s); c.quadraticCurveTo(x + 3 * s, y - 36 * s, x + 9 * s, y); c.closePath(); c.fill();
    c.fillStyle = shade(P.trunk, -0.25); c.fillRect(x + 1 * s, y - 50 * s, 2.2 * s, 42 * s);
    c.fillStyle = P.trunk; ell(c, x - 9 * s, y - 1 * s, 6 * s, 2.5 * s); c.fill(); ell(c, x + 10 * s, y - 1 * s, 6 * s, 2.5 * s); c.fill();
    const cy = y - 84 * s, blobs = [];
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + R() * 0.5; blobs.push([x + Math.cos(a) * 27 * s, cy + Math.sin(a) * 17 * s, (17 + R() * 8) * s]); }
    blobs.push([x, cy - 6 * s, 28 * s]);
    c.fillStyle = shade(P.leaf, -0.2); for (const b of blobs) { circle(c, b[0] + 3 * s, b[1] + 5 * s, b[2]); c.fill(); }
    c.fillStyle = P.leaf; for (const b of blobs) { circle(c, b[0], b[1], b[2]); c.fill(); }
    c.fillStyle = P.leaf2; for (const b of blobs) if (b[1] < cy + 4 * s) { circle(c, b[0] - 5 * s, b[1] - 6 * s, b[2] * 0.5); c.fill(); }
    c.strokeStyle = rgba(shade(P.leaf, -0.35), 0.5); c.lineWidth = 1.5 * s;
    for (let i = 0; i < 3; i++) { const sx = x + R.range(-20, 20) * s, sy = cy + R.range(-14, 8) * s; c.beginPath(); c.arc(sx, sy, 5 * s, 0.2, 2.6); c.stroke(); }
    const fruits = [];
    for (let i = 0; i < 4; i++) {
      const fx = x + R.range(-30, 30) * s, fy = cy + R.range(10, 24) * s;
      c.strokeStyle = shade(P.leaf, -0.35); c.lineWidth = 1.2 * s; line(c, fx, fy - 8 * s, fx, fy);
      glow(c, fx, fy + 3 * s, 10 * s, P.fruit, 0.45);
      c.fillStyle = P.fruit; ell(c, fx, fy + 3 * s, 3.4 * s, 4.4 * s); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.6)'; circle(c, fx - 1 * s, fy + 1.5 * s, 1.1 * s); c.fill();
      fruits.push([fx, fy + 3 * s, s]);
    }
    return fruits;
  }
  function mushroom(c, x, y, s, cap, P) {
    c.fillStyle = '#f4ecd8'; c.beginPath();
    c.moveTo(x - 9 * s, y); c.quadraticCurveTo(x - 4 * s, y - 30 * s, x - 10 * s, y - 60 * s);
    c.lineTo(x + 10 * s, y - 60 * s); c.quadraticCurveTo(x + 4 * s, y - 30 * s, x + 10 * s, y); c.closePath(); c.fill();
    c.fillStyle = 'rgba(150,130,100,0.3)'; c.beginPath();
    c.moveTo(x + 3 * s, y); c.quadraticCurveTo(x + 7 * s, y - 30 * s, x + 3 * s, y - 60 * s); c.lineTo(x + 10 * s, y - 60 * s);
    c.quadraticCurveTo(x + 4 * s, y - 30 * s, x + 10 * s, y); c.closePath(); c.fill();
    glow(c, x, y - 56 * s, 40 * s, P.fruit, 0.3);
    c.fillStyle = shade(cap, -0.35); ell(c, x, y - 60 * s, 42 * s, 9 * s); c.fill();
    c.fillStyle = lin(c, 0, y - 104 * s, 0, y - 58 * s, [[0, shade(cap, 0.22)], [1, cap]]);
    c.beginPath(); c.moveTo(x - 46 * s, y - 60 * s);
    c.bezierCurveTo(x - 42 * s, y - 114 * s, x + 42 * s, y - 114 * s, x + 46 * s, y - 60 * s);
    c.quadraticCurveTo(x, y - 68 * s, x - 46 * s, y - 60 * s); c.fill();
    c.fillStyle = 'rgba(255,255,240,0.85)';
    for (const p of [[-24, -80, 6], [2, -94, 7], [24, -76, 5], [-6, -74, 4], [14, -88, 3.5]]) { circle(c, x + p[0] * s, y + p[1] * s, p[2] * s); c.fill(); }
  }
  THEMES.forest = {
    build(c, R, v) {
      const P = FOREST[v], hy = 262, D = { P };
      skyGrad(c, P.sky, hy + 10);
      if (v === 2) { staticStars(c, R, 70, 0, 170, '#ffffff'); moonDisc(c, 760, 92, 30, P.sun); }
      else sunDisc(c, v === 0 ? 800 : 170, 78, 32, P.sun, 0.55);
      ridge(c, R, 210, 58, 7, P.far);
      bumps(c, R, 232, 10, 9, 17, P.far2);
      ridge(c, R, 254, 24, 6, mix(P.far2, P.mid, 0.5));
      const hz = haze(P, P.far, 0.45);
      for (let i = 0; i < 6; i++) lanternTree(c, R.range(30, 930), R.range(258, 266), R.range(0.26, 0.38), hz, R);
      ridge(c, R, hy, 16, 6, P.mid);
      ridge(c, R, hy + 18, 8, 5, lin(c, 0, hy, 0, H, [[0, P.g0], [1, P.g1]]), rgba(shade(P.g0, 0.25), 0.6));
      groundPath(c, R, hy + 22, P.path, 0.45);
      for (let i = 0; i < 14; i++) { c.fillStyle = rgba(shade(P.g0, 0.2), 0.16); ell(c, R.range(0, W), R.range(hy + 40, H), R.range(30, 90), R.range(5, 14)); c.fill(); }
      const props = [];
      for (let side = 0; side < 2; side++) {
        const n = 2 + R.int(0, 1);
        for (let i = 0; i < n; i++) props.push({ x: side ? R.range(730, 950) : R.range(10, 230), y: R.range(hy + 22, hy + 74), s: R.range(0.85, 1.25), k: v === 1 && R() < 0.6 ? 'mush' : 'tree' });
      }
      props.sort((a, b) => a.y - b.y);
      D.fruits = [];
      for (const p of props) {
        softShadow(c, p.x, p.y, 36 * p.s, 8 * p.s, 0.18);
        if (p.k === 'mush') mushroom(c, p.x, p.y, p.s, R.pick(P.cap), P);
        else D.fruits.push(...lanternTree(c, p.x, p.y, p.s, P, R));
      }
      const det = [];
      for (let i = 0; i < 50; i++) det.push({ x: R.range(0, W), y: R.range(hy + 30, H - 6), k: R.int(0, 9) });
      det.sort((a, b) => a.y - b.y);
      for (const d of det) {
        const s = 0.7 + (d.y - hy) / 300;
        if (d.k < 6) tuft(c, d.x, d.y, s, d.k % 2 ? shade(P.g1, -0.15) : shade(P.g0, 0.15));
        else if (d.k < 9) flower(c, d.x, d.y, s, R.pick(P.flower));
        else pebble(c, d.x, d.y, s, mix(P.g1, '#a0a0a0', 0.5));
      }
      for (let i = 0; i < 4; i++) fern(c, R.range(-20, 40), H + 10, R.range(110, 160), R.range(-1.35, -0.75), P.fg);
      for (let i = 0; i < 4; i++) fern(c, W - R.range(-20, 40), H + 10, R.range(110, 160), -Math.PI + R.range(0.75, 1.35), P.fg);
      D.clouds = makeClouds(R, v === 2 ? 2 : 4, 40, 118, 0.6, 1.05);
      D.motes = makeMotes(R, v === 2 ? 26 : 18, v === 2 ? 200 : 140, 560);
      D.stars = v === 2 ? makeStars(R, 26, 0, 170) : [];
      D.rays = [];
      if (v === 1) for (let i = 0; i < 4; i++) D.rays.push({ x: R.range(120, 880), w: R.range(40, 90), ph: R.range(0, TAU) });
      return D;
    },
    anim(ctx, t, D, v) {
      const P = D.P;
      twinkle(ctx, t, D.stars);
      cloudsAnim(ctx, t, D.clouds, P.cloud, v === 2 ? 0.35 : 0.9);
      for (const r of D.rays) {
        const a = 0.06 + 0.045 * Math.sin(t * 0.6 + r.ph);
        ctx.fillStyle = lin(ctx, 0, 0, 0, 520, [[0, rgba(P.sun, a)], [1, rgba(P.sun, 0)]]);
        poly(ctx, [[r.x, 0], [r.x + r.w, 0], [r.x - 90 + r.w * 2, 520], [r.x - 140, 520]]); ctx.fill();
      }
      for (const f of D.fruits) { const a = 0.15 + 0.15 * Math.sin(t * 2.2 + f[0]); glow(ctx, f[0], f[1], 14 * f[2], P.fruit, a); }
      if (v === 2) {
        for (const m of D.motes) {
          const x = m.x + Math.sin(t * m.sp + m.ph) * 26, y = m.y + Math.cos(t * m.sp * 0.8 + m.ph * 1.3) * 14;
          const a = 0.5 + 0.5 * Math.sin(t * 3 * m.sp + m.ph);
          ctx.fillStyle = rgba(P.fruit, 0.16 * a); circle(ctx, x, y, m.r * 5); ctx.fill();
          ctx.fillStyle = rgba('#fffbd0', 0.35 + 0.65 * a); circle(ctx, x, y, m.r); ctx.fill();
        }
      } else motesAnim(ctx, t, D.motes, v === 1 ? '#c8fff4' : '#fff6c8', true);
    },
  };

  // ---------------------------------------------------------------- ocean
  const OCEAN = [
    { sky: ['#62c2f2', '#a8e3fa', '#eafcff'], sun: '#fff7cf', isle: '#86bccb', sea: ['#6ccfee', '#3098d2', '#2a88c4'], sand: ['#f7e5ad', '#e8c784'], wet: '#d6bd86', foam: '#ffffff', rock: '#8a9bb0', rock2: '#b4c4d6', palm: '#4fae6a', palm2: '#86d880', trunk: '#a8754a', fruit: '#ffcf5a', deco: ['#ff9a8a', '#ffd06a', '#ffffff'], cloud: '#ffffff' },
    { sky: ['#6fd2dc', '#bdeee6', '#ffe6d2'], sun: '#fff0d8', isle: '#8cbcbc', sea: ['#58d8d4', '#239bb5', '#1d86a8'], sand: ['#fbe0c4', '#eac09a'], wet: '#dab08a', foam: '#f4fffc', rock: '#a08aa0', rock2: '#c8b4c8', palm: '#3fae8a', palm2: '#74d6a6', trunk: '#b07a58', fruit: '#ff9a6a', coral: ['#ff7f8f', '#ffa65a', '#ff6fb8', '#ffd06a'], deco: ['#ff7f8f', '#ffd06a', '#ffffff'], cloud: '#fff6f0' },
    { sky: ['#141e48', '#2c4888', '#5a7fb6'], sun: '#eef4ff', isle: '#26396c', sea: ['#4272b0', '#1f437c', '#16346a'], sand: ['#aab8cc', '#7c90a8'], wet: '#8898b2', foam: '#cfe8ff', rock: '#4c5a80', rock2: '#6a7aa4', palm: '#2f5a70', palm2: '#3f7890', trunk: '#4a4a68', fruit: '#9ff0ff', glow: ['#7ff0ff', '#b6a0ff', '#8affc8'], deco: ['#9ad8ff', '#d8c8ff', '#ffffff'], cloud: '#5a6a9a' },
  ];
  function frondTree(c, x, y, s, lean, P) {
    const tx = x + lean * s, ty = y - 120 * s, cx = x + lean * 0.15 * s, cy = y - 60 * s;
    for (let i = 0; i <= 12; i++) {
      const k = i / 12, u = 1 - k;
      const px = u * u * x + 2 * u * k * cx + k * k * tx, py = u * u * y + 2 * u * k * cy + k * k * ty;
      c.fillStyle = i % 2 ? P.trunk : shade(P.trunk, -0.15);
      ell(c, px, py, 7.5 * s * (1 - k * 0.35), 6 * s);
      c.fill();
    }
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI + 0.25 + (i / 6) * (Math.PI - 0.5), L = (52 + (i % 2) * 10) * s;
      const tipX = tx + Math.cos(a) * L, tipY = ty + Math.sin(a) * L * 0.55 + 26 * s;
      const mx = tx + Math.cos(a) * L * 0.5, my = ty + Math.sin(a) * L * 0.9 - 8 * s;
      c.fillStyle = i % 2 ? P.palm : shade(P.palm, -0.12);
      c.beginPath(); c.moveTo(tx, ty);
      c.quadraticCurveTo(mx, my - 9 * s, tipX, tipY);
      c.quadraticCurveTo(mx, my + 6 * s, tx, ty + 3 * s); c.fill();
      c.strokeStyle = P.palm2; c.lineWidth = 1.5 * s;
      c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(mx, my - 2 * s, tipX, tipY); c.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const fx = tx + (i - 1) * 6 * s, fy = ty + 6 * s + (i % 2) * 3 * s;
      c.fillStyle = P.fruit; circle(c, fx, fy, 4 * s); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.5)'; circle(c, fx - 1.2 * s, fy - 1.2 * s, 1.3 * s); c.fill();
    }
  }
  function coral(c, R, x, y, s, col) {
    c.save(); c.lineCap = 'round'; c.strokeStyle = col;
    const branch = (bx, by, ang, len, w, depth) => {
      const ex = bx + Math.cos(ang) * len, ey = by + Math.sin(ang) * len;
      c.lineWidth = w; c.beginPath(); c.moveTo(bx, by);
      c.quadraticCurveTo(bx + Math.cos(ang + 0.3) * len * 0.5, by + Math.sin(ang + 0.3) * len * 0.5, ex, ey); c.stroke();
      if (depth > 0) { branch(ex, ey, ang - R.range(0.3, 0.7), len * 0.7, w * 0.75, depth - 1); branch(ex, ey, ang + R.range(0.3, 0.7), len * 0.7, w * 0.75, depth - 1); }
      else { c.fillStyle = shade(col, 0.35); circle(c, ex, ey, w * 0.7); c.fill(); }
    };
    for (let i = 0; i < 3; i++) branch(x + (i - 1) * 6 * s, y, -Math.PI / 2 + (i - 1) * 0.5, 22 * s, 7 * s, 2);
    c.restore();
  }
  function glowBulbs(c, R, x, y, s, col) {
    const out = [];
    for (let i = 0; i < 4; i++) {
      const ang = -Math.PI / 2 + R.range(-0.7, 0.7), len = R.range(26, 54) * s;
      const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
      c.strokeStyle = shade(col, -0.5); c.lineWidth = 2.5 * s; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(ang) * len * 0.3 + 8 * s, y + Math.sin(ang) * len * 0.6, ex, ey); c.stroke();
      glow(c, ex, ey, 16 * s, col, 0.5);
      c.fillStyle = shade(col, 0.4); circle(c, ex, ey, 5 * s); c.fill();
      out.push([ex, ey, s, col]);
    }
    return out;
  }
  function shell(c, x, y, s, col) {
    c.fillStyle = col; c.beginPath(); c.moveTo(x, y + 4 * s); c.arc(x, y + 4 * s, 7 * s, Math.PI * 1.1, Math.PI * 1.9); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(120,80,60,0.35)'; c.lineWidth = 0.9 * s;
    for (let i = 0; i < 4; i++) { const a = Math.PI * (1.15 + i * 0.22); line(c, x, y + 4 * s, x + Math.cos(a) * 6.5 * s, y + 4 * s + Math.sin(a) * 6.5 * s); }
  }
  function seaStar(c, x, y, s, col, rot) {
    starPath(c, x, y, 7 * s, 3.2 * s, 5, rot); c.fillStyle = col; c.fill();
    c.fillStyle = 'rgba(255,255,255,0.55)'; circle(c, x, y, 1.2 * s); c.fill();
  }
  THEMES.ocean = {
    build(c, R, v) {
      const P = OCEAN[v], hy = 214, D = { P, hy };
      skyGrad(c, P.sky, hy);
      const sunX = v === 1 ? 740 : v === 2 ? 700 : 190, sunY = v === 1 ? 168 : 80;
      if (v === 2) { staticStars(c, R, 80, 0, 180); moonDisc(c, sunX, sunY, 28, P.sun); }
      else sunDisc(c, sunX, sunY, v === 1 ? 40 : 30, P.sun, 0.6);
      D.sunX = sunX;
      for (let i = 0; i < 3; i++) {
        const ix = R.range(60, 900), iw = R.range(60, 150), ih = R.range(10, 26);
        c.fillStyle = P.isle; c.beginPath(); c.moveTo(ix - iw / 2, hy + 1);
        c.quadraticCurveTo(ix - iw * 0.25, hy - ih * 1.3, ix, hy - ih); c.quadraticCurveTo(ix + iw * 0.3, hy - ih * 1.2, ix + iw / 2, hy + 1); c.closePath(); c.fill();
        for (let k = 0; k < 3; k++) { circle(c, ix + R.range(-iw * 0.25, iw * 0.25), hy - ih - R.range(0, 6), R.range(4, 8)); c.fill(); }
      }
      const shoreY = 310 + R.range(-6, 10);
      D.shoreY = shoreY;
      c.fillStyle = lin(c, 0, hy, 0, shoreY + 20, [[0, P.sea[0]], [0.5, P.sea[1]], [1, P.sea[2]]]);
      c.fillRect(0, hy, W, H - hy);
      c.fillStyle = rgba('#ffffff', 0.35); c.fillRect(0, hy, W, 1.5);
      for (let i = 0; i < 40; i++) {
        const y = R.range(hy + 6, shoreY - 4), k = (y - hy) / (shoreY - hy);
        c.fillStyle = rgba('#ffffff', 0.06 + 0.1 * k); c.fillRect(R.range(0, W), y, R.range(10, 40) * (0.5 + k), 1.5);
      }
      // features standing in the water
      for (let i = 0; i < 3; i++) {
        const x = edgeX(R), y = R.range(hy + 30, shoreY - 12);
        if (v === 1) coral(c, R, x, y, R.range(0.6, 0.9), R.pick(P.coral));
        else rock(c, x, y, R.range(30, 60), R.range(18, 36), P.rock, P.rock2);
        c.fillStyle = rgba('#ffffff', 0.35); ell(c, x, y, 26, 3); c.fill();
      }
      const ph1 = R.range(0, TAU), ph2 = R.range(0, TAU);
      const shore = (x) => shoreY + Math.sin(x * 0.011 + ph1) * 9 + Math.sin(x * 0.027 + ph2) * 4;
      D.shore = shore;
      c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 16) c.lineTo(x, shore(x)); c.lineTo(W, shore(W)); c.lineTo(W, H); c.closePath();
      c.fillStyle = lin(c, 0, shoreY - 14, 0, H, [[0, P.wet], [0.09, P.sand[0]], [1, P.sand[1]]]); c.fill();
      c.strokeStyle = rgba(P.wet, 0.9); c.lineWidth = 7;
      c.beginPath(); for (let x = 0; x <= W; x += 16) { const yy = shore(x) + 4; if (x) c.lineTo(x, yy); else c.moveTo(x, yy); } c.stroke();
      for (let i = 0; i < 26; i++) {
        const x = R.range(0, W), y = R.range(shoreY + 34, H - 10);
        c.strokeStyle = rgba(shade(P.sand[1], -0.2), 0.22); c.lineWidth = 1.5;
        c.beginPath(); c.arc(x, y + 20, 22, -Math.PI * 0.75, -Math.PI * 0.25); c.stroke();
      }
      const props = [];
      for (let side = 0; side < 2; side++) for (let i = 0; i < 2; i++) props.push({ x: side ? R.range(760, 940) : R.range(20, 200), y: R.range(shoreY + 30, shoreY + 110), s: R.range(0.85, 1.2) });
      props.sort((a, b) => a.y - b.y);
      D.bulbs = [];
      for (const p of props) {
        softShadow(c, p.x, p.y, 30 * p.s, 7 * p.s, 0.18);
        if (v === 2 && R() < 0.5) D.bulbs.push(...glowBulbs(c, R, p.x, p.y, p.s, R.pick(P.glow)));
        else if (v === 1 && R() < 0.5) { coral(c, R, p.x, p.y, p.s, R.pick(P.coral)); coral(c, R, p.x + 18 * p.s, p.y + 4, p.s * 0.7, R.pick(P.coral)); }
        else frondTree(c, p.x, p.y, p.s, R.range(-30, 30) * (p.x < W / 2 ? -1 : 1), P);
      }
      const det = [];
      for (let i = 0; i < 26; i++) det.push({ x: R.range(0, W), y: R.range(shoreY + 26, H - 8), k: R.int(0, 5) });
      det.sort((a, b) => a.y - b.y);
      for (const d of det) {
        const s = 0.8 + (d.y - shoreY) / 300;
        if (d.k < 2) shell(c, d.x, d.y, s, R.pick(P.deco));
        else if (d.k < 3) seaStar(c, d.x, d.y, s, R.pick(P.deco), R.range(0, 1));
        else pebble(c, d.x, d.y, s, mix(P.sand[1], P.rock, 0.5));
      }
      rock(c, R.range(-10, 40), H + 6, R.range(120, 160), R.range(50, 80), shade(P.rock, -0.15), P.rock);
      rock(c, W - R.range(-10, 40), H + 6, R.range(110, 150), R.range(40, 70), shade(P.rock, -0.15), P.rock);
      D.clouds = v === 2 ? makeClouds(R, 2, 50, 120, 0.6, 0.9) : makeClouds(R, 4, 40, 130, 0.6, 1.05);
      D.stars = v === 2 ? makeStars(R, 24, 0, 170) : [];
      D.glints = [];
      for (let i = 0; i < 12; i++) D.glints.push({ x: R.range(0, W), y: R.range(hy + 8, shoreY - 8), ph: R.range(0, TAU) });
      D.bubbles = v === 1 ? makeMotes(R, 14, hy + 20, shoreY) : [];
      return D;
    },
    anim(ctx, t, D, v) {
      const P = D.P;
      twinkle(ctx, t, D.stars);
      cloudsAnim(ctx, t, D.clouds, P.cloud, v === 2 ? 0.4 : 0.92);
      const span = D.shoreY - D.hy - 14;
      for (let i = 0; i < 9; i++) {
        const y = D.hy + 5 + (i * span) / 9, w = (18 + i * 7) * (0.7 + 0.3 * Math.sin(t * 2 + i));
        ctx.fillStyle = rgba(P.sun, 0.42 - i * 0.03);
        ctx.fillRect(D.sunX - w / 2 + Math.sin(t * 1.3 + i * 1.7) * 4, y, w, 2);
      }
      ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (let r = 0; r < 6; r++) {
        const k = r / 5, y = D.hy + 10 + k * (span - 8), dir = r % 2 ? 1 : -1, sp = 10 + k * 14, w = 7 + 10 * k;
        ctx.strokeStyle = rgba('#ffffff', 0.22 + 0.25 * k);
        ctx.beginPath();
        for (let i = 0; i < 11; i++) {
          const x = wrapX(i * 97 + r * 41 + t * sp * dir, 40);
          ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y - 3 - 2 * k, x + w, y);
        }
        ctx.stroke();
      }
      for (const g of D.glints) { const a = Math.sin(t * 2.4 + g.ph); if (a > 0.6) sparkle(ctx, g.x, g.y, 5 * a, '#ffffff', (a - 0.6) * 2.4); }
      const off = Math.sin(t * 1.2) * 5;
      ctx.strokeStyle = rgba(P.foam, 0.85); ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 12) { const y = D.shore(x) - 2 + off + Math.sin(x * 0.05 + t * 2) * 1.5; if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke();
      ctx.strokeStyle = rgba(P.foam, 0.35); ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 12) { const y = D.shore(x) - 10 + off * 0.6 + Math.sin(x * 0.04 - t * 1.6) * 2; if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke();
      for (const b of D.bubbles) {
        const y = b.y1 - ((t * 12 * b.sp + b.ph * 30) % (b.y1 - b.y0)), x = b.x + Math.sin(t * 2 + b.ph) * 5;
        ctx.strokeStyle = rgba('#ffffff', 0.5); ctx.lineWidth = 1; circle(ctx, x, y, b.r + 1); ctx.stroke();
      }
      for (const bl of D.bulbs) glow(ctx, bl[0], bl[1], 22 * bl[2], bl[3], 0.18 + 0.16 * Math.sin(t * 2 + bl[0]));
    },
  };

  // ---------------------------------------------------------------- volcano
  const VOLCANO = [
    { sky: ['#f39a58', '#f8c487', '#ffe8bd'], sun: '#fff0c0', far: '#bc6e5c', far2: '#98544c', mid: '#6a3a3a', lava: '#ff8a2a', lava2: '#ffd25a', g0: '#8e5644', g1: '#4f2c28', rock: '#5a3430', rock2: '#86564a', smoke: '#c8a8a0', crystal: '#ff6a5a' },
    { sky: ['#4f2438', '#a6413a', '#f2904c'], sun: '#ffcf8a', far: '#5c2c3c', far2: '#45202e', mid: '#2f1824', lava: '#ff7a2a', lava2: '#ffe07a', g0: '#5c3636', g1: '#2a1a1e', rock: '#3a2228', rock2: '#64403e', smoke: '#7a5a5a', crystal: '#ff8a4a' },
    { sky: ['#1a1030', '#43193a', '#8c2e30'], sun: '#ffb08a', far: '#2c1632', far2: '#221028', mid: '#1a0e20', lava: '#ff6a1a', lava2: '#ffd04a', g0: '#3c2636', g1: '#1a1020', rock: '#2a1a2a', rock2: '#4a3450', smoke: '#5a3a4a', crystal: '#b06aff' },
  ];
  function volcanoCone(c, x, baseY, w, h, col, P) {
    const top = baseY - h, cw = w * 0.15;
    c.fillStyle = col; c.beginPath(); c.moveTo(x - w / 2, baseY);
    c.quadraticCurveTo(x - w * 0.2, baseY - h * 0.55, x - cw, top);
    c.quadraticCurveTo(x, top + h * 0.05, x + cw, top);
    c.quadraticCurveTo(x + w * 0.2, baseY - h * 0.55, x + w / 2, baseY); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.06)'; c.beginPath(); c.moveTo(x - cw, top);
    c.quadraticCurveTo(x - w * 0.2, baseY - h * 0.55, x - w / 2, baseY); c.lineTo(x - w * 0.3, baseY); c.quadraticCurveTo(x - w * 0.1, baseY - h * 0.5, x - cw * 0.3, top); c.fill();
    c.strokeStyle = rgba(P.lava, 0.8); c.lineWidth = 3; c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const dx = (i - 1) * cw * 0.6;
      c.beginPath(); c.moveTo(x + dx, top + 3);
      c.quadraticCurveTo(x + dx * 2.5 + (i - 1) * 10, top + h * 0.35, x + dx * 3.2 + (i - 1) * 18, top + h * (0.42 + 0.1 * i)); c.stroke();
    }
    glow(c, x, top, cw * 3, P.lava2, 0.55);
    c.fillStyle = P.lava2; ell(c, x, top + 1, cw * 0.9, 3); c.fill();
    return { x, y: top, r: cw };
  }
  function basalt(c, R, x, y, s, P) {
    const n = R.int(3, 5);
    for (let i = 0; i < n; i++) {
      const cx = x + (i - (n - 1) / 2) * 15 * s, h = R.range(40, 100) * s, top = y - h, w = 14 * s;
      c.fillStyle = P.rock; c.fillRect(cx - w / 2, top, w, h);
      c.fillStyle = shade(P.rock, -0.25); c.fillRect(cx + w * 0.12, top, w * 0.38, h);
      c.fillStyle = P.rock2; ell(c, cx, top, w / 2, 3.5 * s); c.fill();
      c.strokeStyle = rgba(P.lava, 0.6); c.lineWidth = 1.2;
      const ky = top + R.range(10, h - 8);
      c.beginPath(); c.moveTo(cx - w * 0.3, ky); c.lineTo(cx, ky + 5 * s); c.lineTo(cx - w * 0.1, ky + 11 * s); c.stroke();
    }
  }
  function lavaPool(c, x, y, rx, ry, P) {
    c.fillStyle = shade(P.rock, -0.2); ell(c, x, y + 2, rx + 9, ry + 5); c.fill();
    c.fillStyle = rad(c, x, y, 0, x, y, rx, [[0, P.lava2], [0.6, P.lava], [1, shade(P.lava, -0.3)]]);
    ell(c, x, y, rx, ry); c.fill();
    glow(c, x, y, rx * 1.4, P.lava, 0.25);
  }
  THEMES.volcano = {
    build(c, R, v) {
      const P = VOLCANO[v], hy = 262, D = { P };
      skyGrad(c, P.sky, hy);
      if (v === 2) staticStars(c, R, 50, 0, 150, '#ffd8c8');
      if (v === 0) sunDisc(c, R.range(620, 860), 70, 26, P.sun, 0.45);
      D.craters = [];
      const nv = 2 + R.int(0, 1);
      for (let i = 0; i < nv; i++) D.craters.push(volcanoCone(c, 120 + (i + R.range(0.1, 0.6)) * (700 / nv), 250, R.range(220, 320), R.range(110, 170), i % 2 ? P.far2 : P.far, P));
      for (const cr of D.craters) for (let k = 0; k < 5; k++) { c.fillStyle = rgba(P.smoke, 0.18 - k * 0.025); circle(c, cr.x + k * 12, cr.y - 18 - k * 20, 12 + k * 7); c.fill(); }
      ridge(c, R, 254, 26, 8, P.mid);
      ridge(c, R, hy + 14, 8, 6, lin(c, 0, hy, 0, H, [[0, P.g0], [1, P.g1]]), rgba(P.lava, 0.3));
      c.strokeStyle = rgba(P.lava, 0.5); c.lineWidth = 5; c.lineCap = 'round';
      const sy = hy + 26;
      c.beginPath(); c.moveTo(-10, sy + R.range(-4, 4));
      for (let x = 80; x <= W + 80; x += 120) c.quadraticCurveTo(x - 60, sy + R.range(-8, 8), x, sy + R.range(-5, 5));
      c.stroke();
      c.strokeStyle = rgba(P.lava2, 0.6); c.lineWidth = 1.5; c.stroke();
      cracks(c, R, 16, hy + 50, H - 20, P.lava2, 1.6, P.lava);
      for (let i = 0; i < 12; i++) { c.fillStyle = rgba(shade(P.g0, 0.12), 0.25); ell(c, R.range(0, W), R.range(hy + 40, H), R.range(30, 80), R.range(5, 12)); c.fill(); }
      D.pools = [];
      const poolX = R() < 0.5 ? R.range(60, 180) : R.range(780, 900), poolY = R.range(360, 430);
      lavaPool(c, poolX, poolY, R.range(46, 64), R.range(14, 18), P);
      D.pools.push({ x: poolX, y: poolY });
      const props = [];
      for (let i = 0; i < 4; i++) props.push({ x: edgeX(R), y: R.range(hy + 24, hy + 80), k: R.int(0, 2) });
      props.sort((a, b) => a.y - b.y);
      for (const p of props) {
        softShadow(c, p.x, p.y, 34, 7, 0.25);
        if (p.k === 0) basalt(c, R, p.x, p.y, R.range(0.8, 1.15), P);
        else if (p.k === 1) rock(c, p.x, p.y, R.range(40, 70), R.range(28, 46), P.rock, P.rock2);
        else crystalCluster(c, R, p.x, p.y, R.range(0.7, 1), P.crystal, 'rgba(255,255,255,0.3)', P.crystal);
      }
      for (let i = 0; i < 18; i++) pebble(c, R.range(0, W), R.range(hy + 40, H - 8), R.range(0.8, 1.5), P.rock2);
      rock(c, R.range(0, 50), H + 8, R.range(130, 170), R.range(60, 90), shade(P.rock, -0.3), P.rock);
      rock(c, W - R.range(0, 50), H + 8, R.range(120, 160), R.range(50, 80), shade(P.rock, -0.3), P.rock);
      D.embers = [];
      for (let i = 0; i < 32; i++) D.embers.push({ x: R.range(0, W), y0: R.range(330, 600), rise: R.range(120, 260), dx: R.range(-30, 30), sp: R.range(0.12, 0.3), ph: R.range(0, 1), r: R.range(1, 2.4) });
      return D;
    },
    anim(ctx, t, D) {
      const P = D.P;
      for (const cr of D.craters) {
        glow(ctx, cr.x, cr.y, cr.r * (3.2 + Math.sin(t * 1.7 + cr.x) * 0.6), P.lava2, 0.25 + 0.15 * Math.sin(t * 2.3 + cr.x));
        for (let k = 0; k < 3; k++) {
          const life = (t * 0.07 + k / 3 + cr.x * 0.001) % 1;
          ctx.fillStyle = rgba(P.smoke, 0.22 * (1 - life));
          circle(ctx, cr.x + life * 50 + Math.sin(t + k) * 6, cr.y - 10 - life * 120, 10 + life * 28); ctx.fill();
        }
      }
      for (const p of D.pools) {
        glow(ctx, p.x, p.y, 70, P.lava, 0.12 + 0.1 * Math.sin(t * 2));
        for (let k = 0; k < 4; k++) {
          const a = Math.max(0, Math.sin(t * 1.6 + k * 1.9));
          ctx.fillStyle = rgba('#fff4c0', 0.6 * a); circle(ctx, p.x + Math.sin(k * 2.3) * 30, p.y + Math.cos(k * 1.7) * 6, 1.5 + 3 * a); ctx.fill();
        }
      }
      for (const e of D.embers) {
        const life = (t * e.sp + e.ph) % 1;
        const x = e.x + Math.sin(t * 1.5 + e.ph * 6) * 14 + life * e.dx, y = e.y0 - life * e.rise;
        const a = Math.sin(life * Math.PI);
        ctx.fillStyle = rgba(P.lava2, 0.25 * a); circle(ctx, x, y, e.r * 3); ctx.fill();
        ctx.fillStyle = rgba('#fff2b0', 0.9 * a); circle(ctx, x, y, e.r); ctx.fill();
      }
    },
  };

  // ---------------------------------------------------------------- storm
  const STORM = [
    { sky: ['#4656a6', '#7886cf', '#c4c6ef'], cloud: '#8482c6', cloud2: '#b4b0e4', far: '#6a6aa8', far2: '#5a5a96', mid: '#4a4a80', g0: '#8a94b8', g1: '#545c84', vein: '#ffe25a', crystal: '#ffe25a', crystal2: '#fff6b0', metal: '#5f6a94', metal2: '#9aaad0', rock: '#5c6488', rock2: '#8a94b8' },
    { sky: ['#272149', '#4d3d88', '#8d7dbf'], cloud: '#3a3270', cloud2: '#5e5498', far: '#3a3470', far2: '#2f2a5e', mid: '#262250', g0: '#5c5c86', g1: '#33335a', vein: '#ffd84a', crystal: '#ffd84a', crystal2: '#fff2a0', metal: '#3f4470', metal2: '#7078a8', rock: '#3c3c62', rock2: '#5e5e8a' },
    { sky: ['#0f172e', '#222d56', '#3b4b7c'], cloud: '#1c2546', cloud2: '#2f3a66', far: '#1c2546', far2: '#18203c', mid: '#141a32', g0: '#3a4668', g1: '#1f2742', vein: '#7ff0ff', crystal: '#7ff0ff', crystal2: '#e0ffff', metal: '#2a3458', metal2: '#506090', rock: '#26304e', rock2: '#3e4a72' },
  ];
  function coilTree(c, R, x, y, s, P) {
    c.lineCap = 'round';
    const tx = x + R.range(-12, 12) * s, ty = y - R.range(80, 110) * s;
    c.strokeStyle = shade(P.metal, -0.25); c.lineWidth = 9 * s;
    c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - 16 * s, y - 30 * s, x + 18 * s, y - 60 * s, tx, ty); c.stroke();
    c.strokeStyle = P.metal; c.lineWidth = 6 * s; c.stroke();
    for (let i = 1; i < 6; i++) {
      const k = i / 6, u = 1 - k;
      const px = u * u * u * x + 3 * u * u * k * (x - 16 * s) + 3 * u * k * k * (x + 18 * s) + k * k * k * tx;
      const py = u * u * u * y + 3 * u * u * k * (y - 30 * s) + 3 * u * k * k * (y - 60 * s) + k * k * k * ty;
      c.strokeStyle = P.metal2; c.lineWidth = 2 * s; c.beginPath(); c.ellipse(px, py, 6 * s, 2.2 * s, 0, 0, TAU); c.stroke();
    }
    const tips = [];
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i - 1) * 0.8, L = R.range(18, 28) * s;
      const ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L;
      c.strokeStyle = P.metal; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + Math.cos(a) * L * 0.3, ey + 6 * s, ex, ey); c.stroke();
      glow(c, ex, ey, 16 * s, P.crystal, 0.55);
      c.fillStyle = P.crystal2; circle(c, ex, ey, 4.5 * s); c.fill();
      tips.push([ex, ey, s]);
    }
    return tips;
  }
  THEMES.storm = {
    build(c, R, v) {
      const P = STORM[v], hy = 266, D = { P, seed: R.int(1, 1e6), off: R.range(0, 5) };
      skyGrad(c, P.sky, hy);
      for (let i = 0; i < 5; i++) mesa(c, R.range(-60, W - 60), hy - 4, R.range(130, 240), R.range(36, 86), P.far, rgba('#ffffff', 0.08));
      D.tips = [];
      for (let i = 0; i < 7; i++) {
        const x = R.range(20, W - 20), h = R.range(50, 120);
        c.fillStyle = P.far2; poly(c, [[x - 5, hy], [x - 1.5, hy - h], [x + 1.5, hy - h], [x + 5, hy]]); c.fill();
        glow(c, x, hy - h - 2, 10, P.crystal, 0.5);
        c.fillStyle = P.crystal2; circle(c, x, hy - h - 2, 2.2); c.fill();
        D.tips.push([x, hy - h - 2, 0.5]);
      }
      for (let row = 0; row < 3; row++) {
        for (let x = -50; x < W + 60; x += R.range(46, 74)) {
          const y = -14 + row * 30 + R.range(-10, 10), r = R.range(34, 56) - row * 7;
          c.fillStyle = mix(P.cloud, P.cloud2, row / 2); circle(c, x, y, r); c.fill();
        }
      }
      c.fillStyle = lin(c, 0, 60, 0, 110, [[0, rgba(P.cloud2, 0)], [1, rgba(P.cloud2, 0.18)]]); c.fillRect(0, 60, W, 50);
      ridge(c, R, hy - 2, 14, 8, P.mid);
      ridge(c, R, hy + 12, 8, 6, lin(c, 0, hy, 0, H, [[0, P.g0], [1, P.g1]]), rgba(P.vein, 0.25));
      // charged veins in the plateau
      c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        let x = R.range(0, W), y = R.range(hy + 40, H - 20);
        c.beginPath(); c.moveTo(x, y);
        for (let j = 0; j < 4; j++) { x += R.range(-50, 50); y += R.range(-12, 12); c.lineTo(x, y); }
        c.strokeStyle = rgba(P.vein, 0.12); c.lineWidth = 5; c.stroke();
        c.strokeStyle = rgba(P.vein, 0.35); c.lineWidth = 1.5; c.stroke();
        c.fillStyle = rgba(P.vein, 0.6); circle(c, x, y, 2.5); c.fill();
      }
      c.restore();
      for (let i = 0; i < 10; i++) { c.strokeStyle = rgba('#ffffff', 0.06); c.lineWidth = 2; const x = R.range(0, W), y = R.range(hy + 40, H); line(c, x - 40, y, x + 40, y); }
      D.puddles = [];
      if (v > 0) {
        for (let i = 0; i < 4 + v; i++) {
          const x = R.range(80, 880), y = R.range(hy + 60, H - 30), rx = R.range(30, 60);
          c.fillStyle = lin(c, 0, y - 8, 0, y + 8, [[0, rgba(P.sky[2], 0.55)], [1, rgba(P.sky[1], 0.4)]]); ell(c, x, y, rx, rx * 0.22); c.fill();
          c.strokeStyle = rgba('#ffffff', 0.25); c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, rx, rx * 0.22, 0, Math.PI * 1.1, Math.PI * 1.6); c.stroke();
          D.puddles.push({ x, y, rx });
        }
      }
      const props = [];
      for (let i = 0; i < 5; i++) props.push({ x: edgeX(R), y: R.range(hy + 24, hy + 86), k: R.int(0, 2) });
      props.sort((a, b) => a.y - b.y);
      for (const p of props) {
        softShadow(c, p.x, p.y, 30, 7, 0.25);
        if (p.k === 0) D.tips.push(...coilTree(c, R, p.x, p.y, R.range(0.8, 1.15), P));
        else if (p.k === 1) { crystalCluster(c, R, p.x, p.y, R.range(0.9, 1.3), P.crystal, 'rgba(255,255,255,0.45)', P.crystal); D.tips.push([p.x, p.y - 40, 1]); }
        else rock(c, p.x, p.y, R.range(40, 70), R.range(24, 40), P.rock, P.rock2);
      }
      for (let i = 0; i < 14; i++) pebble(c, R.range(0, W), R.range(hy + 40, H - 8), R.range(0.8, 1.4), P.rock2);
      rock(c, R.range(0, 40), H + 8, R.range(120, 160), R.range(50, 80), shade(P.rock, -0.3), P.rock);
      rock(c, W - R.range(0, 40), H + 8, R.range(120, 160), R.range(50, 80), shade(P.rock, -0.3), P.rock);
      D.rain = [];
      const nRain = [0, 34, 80][v];
      for (let i = 0; i < nRain; i++) D.rain.push({ x: R.range(0, W + 100), y: R.range(0, H), l: R.range(10, 20), sp: R.range(500, 700) });
      D.clouds = makeClouds(R, 3, 70, 120, 0.7, 1.1);
      return D;
    },
    anim(ctx, t, D, v) {
      const P = D.P;
      cloudsAnim(ctx, t, D.clouds, P.cloud2, 0.5);
      for (const tp of D.tips) {
        const a = 0.5 + 0.5 * Math.sin(t * 3 + tp[0]);
        glow(ctx, tp[0], tp[1], 16 * tp[2] + 8, P.crystal, 0.15 + 0.2 * a);
        if (Math.sin(t * 7.3 + tp[0] * 3.1) > 0.93) {
          ctx.strokeStyle = rgba(P.crystal2, 0.9); ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(tp[0], tp[1]); ctx.lineTo(tp[0] + 5, tp[1] - 6); ctx.lineTo(tp[0] - 2, tp[1] - 10); ctx.lineTo(tp[0] + 4, tp[1] - 16); ctx.stroke();
        }
      }
      if (D.rain.length) {
        ctx.strokeStyle = rgba('#d8e8ff', 0.35); ctx.lineWidth = 1.2; ctx.beginPath();
        for (const r of D.rain) {
          const y = (r.y + t * r.sp) % (H + 40) - 20, x = wrapX(r.x - (t * r.sp) * 0.25, 30);
          ctx.moveTo(x, y); ctx.lineTo(x - r.l * 0.25, y + r.l);
        }
        ctx.stroke();
        for (const p of D.puddles) {
          const k = (t * 0.9 + p.x * 0.01) % 1;
          ctx.strokeStyle = rgba('#ffffff', 0.4 * (1 - k)); ctx.lineWidth = 1;
          ell(ctx, p.x + Math.sin(p.x) * p.rx * 0.4, p.y, 4 + k * 14, (4 + k * 14) * 0.3); ctx.stroke();
        }
      }
      // lightning
      const per = 5.2, tt = t + D.off, cyc = Math.floor(tt / per), loc = tt - cyc * per;
      if (loc < 0.45) {
        const R = makeRng(D.seed * 13 + cyc);
        const flick = loc < 0.08 || (loc > 0.16 && loc < 0.24) ? 1 : 0.35;
        const a = (1 - loc / 0.45) * flick;
        ctx.fillStyle = rgba('#e8ecff', 0.2 * a); ctx.fillRect(0, 0, W, H);
        let x = R.range(120, 840), y = 40;
        const ey = R.range(170, 240), pts = [[x, y]];
        while (y < ey) { x += R.range(-26, 26); y += R.range(14, 26); pts.push([x, y]); }
        const bi = R.int(1, Math.max(1, pts.length - 2)), br = [pts[bi]];
        let bx = pts[bi][0], by = pts[bi][1];
        for (let k = 0; k < 3; k++) { bx += R.range(10, 30) * (R() < 0.5 ? -1 : 1); by += R.range(12, 20); br.push([bx, by]); }
        const trace = (ps) => { ctx.beginPath(); ps.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); };
        ctx.lineJoin = 'round';
        trace(pts); ctx.strokeStyle = rgba(P.crystal, 0.3 * a); ctx.lineWidth = 10; ctx.stroke();
        ctx.strokeStyle = rgba(P.crystal2, a); ctx.lineWidth = 3; ctx.stroke();
        trace(br); ctx.lineWidth = 1.6; ctx.stroke();
      }
    },
  };

  // ---------------------------------------------------------------- canyon
  const CANYON = [
    { sky: ['#62b2e6', '#a6d6f0', '#f7e6c6'], sun: '#fff4c8', far: '#e2ac86', far2: '#d09070', cliff: ['#c8784a', '#e09a62', '#a85e3a', '#d88a56', '#eab07a'], g0: '#e6b67e', g1: '#c48c5a', rock: '#b06a44', rock2: '#d8956a', plant: '#7ab06a', bloom: '#ff8fa0', crystal: '#ffd06a', dust: '#fff0d0' },
    { sky: ['#e8865a', '#f4b689', '#fde2ba'], sun: '#fff0c8', far: '#d88a6a', far2: '#c4705a', cliff: ['#a84e38', '#c86848', '#8a3a2c', '#bc5e42', '#d88058'], g0: '#d49060', g1: '#a45e3e', rock: '#8a4030', rock2: '#b86448', plant: '#8aa060', bloom: '#ffe07a', crystal: '#ffb05a', dust: '#ffe0c0' },
    { sky: ['#352c5c', '#76588a', '#d6988a'], sun: '#ffd8c0', far: '#6a5070', far2: '#5a4262', cliff: ['#5f4458', '#7a5a6a', '#4a3448', '#6e4e60', '#8a6a78'], g0: '#987878', g1: '#644c58', rock: '#56404e', rock2: '#7e6070', plant: '#6a9a8a', bloom: '#b8f0ff', crystal: '#ffc06a', dust: '#f0d0e0' },
  ];
  function strataCliff(c, R, side, P, baseY) {
    const w = R.range(170, 240), top = R.range(50, 120), sx = side ? W + 20 : -20, d = side ? -1 : 1;
    const pts = [[sx, baseY], [sx, top], [sx + d * w * 0.5, top + R.range(-8, 8)], [sx + d * w * 0.62, top + R.range(26, 44)], [sx + d * w * 0.7, top + R.range(50, 70)],
      [sx + d * w * 0.84, top + R.range(90, 120)], [sx + d * w * 0.92, top + R.range(150, 180)], [sx + d * w, baseY]];
    c.save();
    poly(c, pts); c.clip();
    let y = top - 10, i = 0;
    while (y < baseY + 10) { const hh = R.range(12, 30); c.fillStyle = P.cliff[i % P.cliff.length]; c.fillRect(-30, y, W + 60, hh + 1); y += hh; i++; }
    c.fillStyle = lin(c, sx + d * w, 0, sx + d * w * 0.5, 0, [[0, 'rgba(50,20,30,0.38)'], [1, 'rgba(50,20,30,0)']]); c.fillRect(-30, 0, W + 60, H);
    c.fillStyle = lin(c, 0, top - 10, 0, top + 40, [[0, 'rgba(255,240,210,0.35)'], [1, 'rgba(255,240,210,0)']]); c.fillRect(-30, top - 10, W + 60, 50);
    c.strokeStyle = 'rgba(60,30,30,0.25)'; c.lineWidth = 2;
    for (let k = 0; k < 6; k++) {
      const x = sx + d * R.range(10, w * 0.8); let yy = top + R.range(20, 100);
      c.beginPath(); c.moveTo(x, yy);
      for (let j = 0; j < 4; j++) { yy += R.range(14, 30); c.lineTo(x + R.range(-5, 5), yy); }
      c.stroke();
    }
    c.restore();
    for (let k = 0; k < 4; k++) rock(c, sx + d * R.range(w * 0.6, w * 1.1), baseY + R.range(0, 10), R.range(20, 40), R.range(12, 24), P.rock, P.rock2);
  }
  function arch(c, x, y, w, h, col, col2) {
    c.beginPath();
    c.moveTo(x - w / 2, y); c.lineTo(x - w / 2 + 6, y - h * 0.7); c.quadraticCurveTo(x - w * 0.36, y - h, x, y - h);
    c.quadraticCurveTo(x + w * 0.36, y - h, x + w / 2 - 6, y - h * 0.7); c.lineTo(x + w / 2, y); c.closePath();
    c.moveTo(x - w * 0.3, y); c.quadraticCurveTo(x - w * 0.3, y - h * 0.72, x, y - h * 0.74); c.quadraticCurveTo(x + w * 0.3, y - h * 0.72, x + w * 0.3, y); c.closePath();
    c.fillStyle = col; c.fill('evenodd');
    c.fillStyle = col2; c.fillRect(x - w * 0.3, y - h * 0.98, w * 0.6, h * 0.05);
  }
  function hoodoo(c, x, y, s, P) {
    let yy = y;
    for (let i = 0; i < 4; i++) {
      const rx = (16 - i * 2.4) * s, ry = (11 - i) * s;
      c.fillStyle = i % 2 ? P.cliff[1] : P.cliff[0]; ell(c, x, yy - ry, rx, ry); c.fill();
      yy -= ry * 1.6;
    }
    c.fillStyle = P.cliff[2]; ell(c, x + 2 * s, yy - 4 * s, 18 * s, 7 * s); c.fill();
    c.fillStyle = 'rgba(255,240,220,0.25)'; ell(c, x - 2 * s, yy - 7 * s, 12 * s, 3 * s); c.fill();
  }
  function stoneBud(c, x, y, s, P) {
    c.fillStyle = P.plant; ell(c, x, y - 9 * s, 10 * s, 10 * s); c.fill();
    c.strokeStyle = shade(P.plant, -0.25); c.lineWidth = 1.2 * s;
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.ellipse(x + i * 4 * s, y - 9 * s, 3 * s, 9.5 * s, 0, -Math.PI / 2, Math.PI / 2, i < 0); c.stroke(); }
    c.fillStyle = P.bloom; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; circle(c, x + Math.cos(a) * 2.6 * s, y - 20 * s + Math.sin(a) * 2.6 * s, 2 * s); c.fill(); }
    c.fillStyle = '#fff6c0'; circle(c, x, y - 20 * s, 1.5 * s); c.fill();
  }
  THEMES.canyon = {
    build(c, R, v) {
      const P = CANYON[v], hy = 270, D = { P };
      skyGrad(c, P.sky, hy);
      if (v === 2) { staticStars(c, R, 40, 0, 120); moonDisc(c, R.range(380, 580), 70, 22, P.sun); }
      else sunDisc(c, R.range(360, 600), 72, 30, P.sun, 0.5);
      for (let i = 0; i < 6; i++) {
        const x = R.range(-80, W - 40), w = R.range(120, 260), h = R.range(40, 100);
        mesa(c, x, hy, w, h, i % 2 ? P.far : P.far2, rgba('#ffffff', 0.12));
        c.strokeStyle = rgba('#7a4030', 0.12); c.lineWidth = 2;
        for (let k = 1; k < 4; k++) line(c, x + w * 0.12, hy - h + (h * k) / 4, x + w * 0.88, hy - h + (h * k) / 4);
      }
      if (R() < 0.7) arch(c, R.range(380, 620), hy + 4, R.range(130, 170), R.range(90, 120), mix(P.cliff[0], P.far, 0.4), rgba('#ffffff', 0.15));
      ridge(c, R, hy + 2, 12, 7, mix(P.far2, P.g1, 0.4));
      ridge(c, R, hy + 18, 8, 6, lin(c, 0, hy, 0, H, [[0, P.g0], [1, P.g1]]), rgba('#ffffff', 0.15));
      for (let i = 0; i < 12; i++) { c.fillStyle = rgba(shade(P.g0, 0.18), 0.2); ell(c, R.range(0, W), R.range(hy + 40, H), R.range(30, 90), R.range(5, 12)); c.fill(); }
      cracks(c, R, 14, hy + 50, H - 20, rgba(shade(P.g1, -0.35), 0.45), 1.4, null);
      strataCliff(c, R, 0, P, R.range(318, 340));
      strataCliff(c, R, 1, P, R.range(318, 340));
      const props = [];
      for (let i = 0; i < 6; i++) props.push({ x: R.range(150, 810), y: R.range(hy + 20, hy + 60), k: R.int(0, 3) });
      props.sort((a, b) => a.y - b.y);
      D.glints = [];
      for (const p of props) {
        if (p.k === 0) hoodoo(c, p.x, p.y, R.range(0.6, 0.9), P);
        else if (p.k === 1) rock(c, p.x, p.y, R.range(24, 44), R.range(14, 26), P.rock, P.rock2);
        else if (p.k === 2) stoneBud(c, p.x, p.y, R.range(0.7, 1), P);
        else { crystalCluster(c, R, p.x, p.y, R.range(0.5, 0.75), P.crystal, 'rgba(255,255,255,0.45)', v === 2 ? P.crystal : null); D.glints.push([p.x, p.y - 20]); }
      }
      const det = [];
      for (let i = 0; i < 26; i++) det.push({ x: R.range(0, W), y: R.range(hy + 50, H - 8), k: R.int(0, 4) });
      det.sort((a, b) => a.y - b.y);
      for (const d of det) {
        const s = 0.8 + (d.y - hy) / 300;
        if (d.k < 3) pebble(c, d.x, d.y, s, d.k ? P.rock2 : P.rock);
        else if (d.k === 3) stoneBud(c, d.x, d.y, s * 0.6, P);
        else tuft(c, d.x, d.y, s, shade(P.plant, -0.1));
      }
      rock(c, R.range(0, 40), H + 8, R.range(130, 170), R.range(56, 86), shade(P.rock, -0.2), P.rock2);
      rock(c, W - R.range(0, 40), H + 8, R.range(120, 160), R.range(50, 80), shade(P.rock, -0.2), P.rock2);
      D.motes = makeMotes(R, 22, 200, 580);
      D.birds = [];
      for (let i = 0; i < 3; i++) D.birds.push({ x: R.range(0, W), y: R.range(60, 170), sp: R.range(8, 16), ph: R.range(0, TAU) });
      D.clouds = v === 2 ? [] : makeClouds(R, 3, 40, 110, 0.5, 0.9);
      return D;
    },
    anim(ctx, t, D, v) {
      const P = D.P;
      cloudsAnim(ctx, t, D.clouds, '#ffffff', 0.8);
      for (const b of D.birds) {
        const x = wrapX(b.x + t * b.sp, 60), y = b.y + Math.sin(t * 0.7 + b.ph) * 8, f = Math.sin(t * 5 + b.ph) * 3;
        ctx.strokeStyle = rgba(INK, 0.55); ctx.lineWidth = 1.8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - 8, y - f); ctx.quadraticCurveTo(x - 3, y - 3, x, y); ctx.quadraticCurveTo(x + 3, y - 3, x + 8, y - f); ctx.stroke();
      }
      for (const g of D.glints) {
        const a = Math.sin(t * 1.8 + g[0]);
        if (v === 2) glow(ctx, g[0], g[1], 30, P.crystal, 0.12 + 0.1 * a);
        if (a > 0.5) sparkle(ctx, g[0] + 6, g[1] - 8, 6 * a, '#ffffff', (a - 0.5) * 2);
      }
      motesAnim(ctx, t, D.motes, P.dust, false);
    },
  };

  // ---------------------------------------------------------------- sky
  const SKY = [
    { sky: ['#4fb0ee', '#9ad8f8', '#e6f7ff'], sun: '#fffbe0', isleTop: '#a8e0a8', edge: '#9a7a5a', edge2: '#6a5040', cloudSea: ['#ffffff', '#dbeefa'], g0: '#a6df78', g1: '#72b85c', stalk: '#e8f4ff', vane: ['#ffd65a', '#5fd0c0', '#ff9ab0'], cloud: '#ffffff', flower: ['#ffffff', '#ffd65a', '#9ad8ff'], petal: '#ffffff' },
    { sky: ['#ee9aa6', '#f8c6aa', '#fff0c8'], sun: '#fff2d0', isleTop: '#e0d09a', edge: '#a8786a', edge2: '#7a5048', cloudSea: ['#fff0e8', '#f8d0c8'], g0: '#cbd98a', g1: '#94ac64', stalk: '#fff4e8', vane: ['#ff8a7a', '#ffd65a', '#7ad0c0'], cloud: '#fff4ec', flower: ['#ffffff', '#ffb0a0', '#ffe07a'], petal: '#ffd0c8' },
    { sky: ['#162650', '#33568f', '#74abcd'], sun: '#e8f6ff', isleTop: '#3f7a80', edge: '#4a4a6a', edge2: '#383852', cloudSea: ['#a8c8e8', '#6a8ab8'], g0: '#76b496', g1: '#4a8574', stalk: '#c8e8ff', vane: ['#7ff0e0', '#b6a0ff', '#ffe27a'], cloud: '#8aa8d0', flower: ['#7ff0e0', '#ffffff', '#b6a0ff'], petal: '#bff7ff', aurora: true },
  ];
  function floatIsle(c, R, x, y, w, P, detail) {
    const h = w * R.range(0.5, 0.8);
    c.fillStyle = lin(c, 0, y, 0, y + h, [[0, P.edge], [1, P.edge2]]);
    c.beginPath(); c.moveTo(x - w / 2, y);
    c.quadraticCurveTo(x - w * 0.3, y + h * 0.5, x + R.range(-w * 0.1, w * 0.1), y + h);
    c.quadraticCurveTo(x + w * 0.3, y + h * 0.5, x + w / 2, y); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 1.5;
    line(c, x - w * 0.36, y + h * 0.2, x + w * 0.36, y + h * 0.2); line(c, x - w * 0.22, y + h * 0.45, x + w * 0.24, y + h * 0.45);
    c.fillStyle = P.isleTop; ell(c, x, y, w / 2 + 2, Math.max(3, w * 0.08)); c.fill();
    c.fillStyle = shade(P.isleTop, 0.22); ell(c, x - w * 0.08, y - w * 0.02, w * 0.34, Math.max(2, w * 0.045)); c.fill();
    if (detail) {
      for (let i = 0; i < 2; i++) {
        const tx = x + R.range(-w * 0.3, w * 0.3), th = w * R.range(0.18, 0.3);
        c.strokeStyle = P.edge2; c.lineWidth = Math.max(1, w * 0.03); line(c, tx, y, tx, y - th);
        c.fillStyle = shade(P.isleTop, -0.15); circle(c, tx, y - th, w * 0.1); c.fill();
      }
      if (R() < 0.6) { c.fillStyle = 'rgba(225,245,255,0.7)'; c.fillRect(x + w * 0.22, y + 2, Math.max(2, w * 0.03), h * 1.3); }
    }
  }
  THEMES.sky = {
    build(c, R, v) {
      const P = SKY[v], gy = 292, D = { P };
      skyGrad(c, P.sky, 300);
      D.stars = [];
      if (v === 2) {
        staticStars(c, R, 90, 0, 220);
        D.stars = makeStars(R, 22, 0, 200);
        moonDisc(c, R.range(620, 840), 74, 24, P.sun);
      } else sunDisc(c, R.range(140, 820), 78, 32, P.sun, 0.6);
      const hz = haze(P, P.sky[1], 0.55);
      const isles = [];
      for (let i = 0; i < 5; i++) isles.push({ x: R.range(40, 920), y: R.range(80, 220), w: R.range(40, 110) });
      isles.sort((a, b) => a.w - b.w);
      for (const it of isles) floatIsle(c, R, it.x, it.y, it.w, it.w < 70 ? hz : haze(P, P.sky[1], 0.3), true);
      for (let row = 0; row < 3; row++) {
        for (let x = -40; x < W + 60; x += R.range(40, 70)) {
          const y = 236 + row * 20 + R.range(-6, 6), r = R.range(22, 40);
          c.fillStyle = mix(P.cloudSea[1], P.cloudSea[0], row / 2); circle(c, x, y, r); c.fill();
        }
      }
      c.fillStyle = P.cloudSea[0]; c.fillRect(0, 280, W, 30);
      ridge(c, R, gy, 10, 8, lin(c, 0, gy - 10, 0, H, [[0, P.g0], [1, P.g1]]), rgba('#ffffff', 0.35));
      groundPath(c, R, gy + 8, shade(P.g0, 0.3), 0.4);
      for (let i = 0; i < 14; i++) { c.fillStyle = rgba(shade(P.g0, 0.25), 0.18); ell(c, R.range(0, W), R.range(gy + 30, H), R.range(30, 90), R.range(5, 12)); c.fill(); }
      D.vanes = [];
      const props = [];
      for (let i = 0; i < 4; i++) props.push({ x: edgeX(R), y: R.range(gy + 18, gy + 90), k: R.int(0, 2) });
      props.sort((a, b) => a.y - b.y);
      for (const p of props) {
        const s = R.range(0.8, 1.15);
        softShadow(c, p.x, p.y, 20 * s, 5 * s, 0.2);
        if (p.k < 2) {
          const h = R.range(70, 110) * s;
          c.strokeStyle = shade(P.stalk, -0.25); c.lineWidth = 5 * s; c.lineCap = 'round';
          c.beginPath(); c.moveTo(p.x, p.y); c.quadraticCurveTo(p.x + 8 * s, p.y - h * 0.5, p.x, p.y - h); c.stroke();
          c.strokeStyle = P.stalk; c.lineWidth = 2.5 * s; c.stroke();
          leafShape(c, p.x + 2 * s, p.y - h * 0.3, 20 * s, -0.5, 5 * s, P.g1);
          leafShape(c, p.x + 3 * s, p.y - h * 0.45, 18 * s, -2.7, 5 * s, P.g1);
          D.vanes.push({ x: p.x, y: p.y - h, r: 22 * s, cols: P.vane, sp: R.range(1.2, 2.4) * (R() < 0.5 ? -1 : 1), ph: R.range(0, TAU) });
        } else rock(c, p.x, p.y, R.range(30, 50), R.range(18, 30), P.edge, shade(P.edge, 0.25));
      }
      const det = [];
      for (let i = 0; i < 40; i++) det.push({ x: R.range(0, W), y: R.range(gy + 24, H - 6), k: R.int(0, 6) });
      det.sort((a, b) => a.y - b.y);
      for (const d of det) {
        const s = 0.7 + (d.y - gy) / 300;
        if (d.k < 4) tuft(c, d.x, d.y, s, d.k % 2 ? shade(P.g1, -0.12) : shade(P.g0, 0.2));
        else flower(c, d.x, d.y, s, R.pick(P.flower));
      }
      cloud(c, R.range(-10, 60), H - 10, 1.4, P.cloudSea[0], 0.9);
      cloud(c, W - R.range(-10, 60), H - 4, 1.3, P.cloudSea[0], 0.9);
      D.clouds = makeClouds(R, 4, 40, 200, 0.6, 1.2);
      D.streaks = [];
      for (let i = 0; i < 6; i++) D.streaks.push({ y: R.range(60, 520), sp: R.range(0.12, 0.25), ph: R.range(0, 1), len: R.range(120, 220), amp: R.range(6, 14) });
      D.petals = [];
      for (let i = 0; i < 14; i++) D.petals.push({ x: R.range(0, W), y: R.range(100, 560), sp: R.range(20, 50), ph: R.range(0, TAU) });
      return D;
    },
    anim(ctx, t, D, v) {
      const P = D.P;
      if (P.aurora) {
        for (let b = 0; b < 3; b++) {
          const col = ['#7ff0c8', '#8ab8ff', '#d8a0ff'][b], y0 = 40 + b * 34;
          ctx.fillStyle = lin(ctx, 0, y0 - 20, 0, y0 + 60, [[0, rgba(col, 0)], [0.5, rgba(col, 0.16 + 0.06 * Math.sin(t + b))], [1, rgba(col, 0)]]);
          ctx.beginPath(); ctx.moveTo(0, y0 + 60);
          for (let x = 0; x <= W; x += 40) ctx.lineTo(x, y0 + Math.sin(x * 0.008 + t * 0.4 + b * 2) * 22 - 10);
          for (let x = W; x >= 0; x -= 40) ctx.lineTo(x, y0 + 60 + Math.sin(x * 0.01 + t * 0.5 + b) * 14);
          ctx.closePath(); ctx.fill();
        }
      }
      twinkle(ctx, t, D.stars);
      cloudsAnim(ctx, t, D.clouds, P.cloud, v === 2 ? 0.35 : 0.85);
      ctx.lineCap = 'round';
      for (const s of D.streaks) {
        const k = (t * s.sp + s.ph) % 1, x0 = -260 + k * (W + 520), a = Math.sin(k * Math.PI) * 0.5;
        ctx.strokeStyle = rgba('#ffffff', a); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x0, s.y);
        ctx.bezierCurveTo(x0 + s.len * 0.3, s.y - s.amp, x0 + s.len * 0.6, s.y + s.amp, x0 + s.len, s.y);
        ctx.arc(x0 + s.len, s.y - 8, 8, Math.PI / 2, -Math.PI * 0.6, true);
        ctx.stroke();
      }
      for (const vn of D.vanes) {
        const a0 = t * vn.sp + vn.ph;
        for (let i = 0; i < 4; i++) {
          const a = a0 + (i * TAU) / 4;
          ctx.fillStyle = vn.cols[i % vn.cols.length];
          ctx.beginPath(); ctx.moveTo(vn.x, vn.y);
          ctx.quadraticCurveTo(vn.x + Math.cos(a - 0.5) * vn.r, vn.y + Math.sin(a - 0.5) * vn.r, vn.x + Math.cos(a) * vn.r, vn.y + Math.sin(a) * vn.r);
          ctx.lineTo(vn.x + Math.cos(a + 0.35) * vn.r * 0.45, vn.y + Math.sin(a + 0.35) * vn.r * 0.45);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = rgba(INK, 0.4); ctx.lineWidth = 1; ctx.stroke();
        }
        ctx.fillStyle = '#ffffff'; circle(ctx, vn.x, vn.y, 3.5); ctx.fill();
        ctx.strokeStyle = rgba(INK, 0.5); ctx.stroke();
      }
      for (const p of D.petals) {
        const x = wrapX(p.x + t * p.sp, 20), y = p.y + Math.sin(t * 1.4 + p.ph) * 14, r = t * 2 + p.ph;
        ctx.fillStyle = rgba(P.petal, 0.8); ell(ctx, x, y, 3.2, 1.6, r); ctx.fill();
      }
    },
  };

  // ---------------------------------------------------------------- nebula
  const NEBULA = [
    { sky: ['#140e36', '#33206a', '#5e3592'], neb: ['#ff7ad0', '#7a8aff', '#5fe0e0'], far: '#2a1d5a', far2: '#3b2a78', g0: '#4a3a84', g1: '#221a48', vein: '#c8a0ff', crystal: ['#c49cff', '#8ae8ff', '#ff9ad8'], planet: '#ffb86a', ring: '#ffe0b0', rock: '#3a2c6a', rock2: '#5a4a9e' },
    { sky: ['#06142a', '#0f3656', '#1c647a'], neb: ['#5fe0d0', '#4a8aff', '#a0ffb0'], far: '#0c2a44', far2: '#164060', g0: '#1f4a62', g1: '#0e2438', vein: '#8af0ff', crystal: ['#8af0ff', '#a0ffcf', '#9ab0ff'], planet: '#ff9a8a', ring: '#ffd0c0', rock: '#163a52', rock2: '#2a5a76' },
    { sky: ['#24102c', '#622756', '#ab5677'], neb: ['#ffb07a', '#ff7ab0', '#b08aff'], far: '#3a1838', far2: '#4e2448', g0: '#5a2e5e', g1: '#2c1632', vein: '#ffc0e0', crystal: ['#ffb0d8', '#ffd08a', '#c8a0ff'], planet: '#8ad8ff', ring: '#d8f4ff', rock: '#4a2448', rock2: '#6e3e6a' },
  ];
  function ringPlanet(c, x, y, r, col, ringCol) {
    const ringHalfStatic = (back) => {
      c.save(); c.translate(x, y); c.rotate(-0.35);
      c.beginPath(); c.ellipse(0, 0, r * 1.75, r * 0.45, 0, back ? Math.PI : 0, back ? TAU : Math.PI);
      c.strokeStyle = rgba(ringCol, back ? 0.45 : 0.8); c.lineWidth = r * 0.16; c.stroke();
      c.restore();
    };
    ringHalfStatic(true);
    c.fillStyle = rad(c, x - r * 0.4, y - r * 0.4, 0, x, y, r, [[0, shade(col, 0.35)], [0.7, col], [1, shade(col, -0.45)]]);
    circle(c, x, y, r); c.fill();
    c.save(); circle(c, x, y, r); c.clip();
    c.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = -2; i <= 2; i++) c.fillRect(x - r, y + i * r * 0.32, 2 * r, r * 0.1);
    c.restore();
    ringHalfStatic(false);
  }
  THEMES.nebula = {
    build(c, R, v) {
      const P = NEBULA[v], hy = 272, D = { P, seed: R.int(1, 1e6), off: R.range(0, 6) };
      skyGrad(c, P.sky, 300);
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) {
        const x = R.range(0, W), y = R.range(0, 260), r = R.range(90, 230), col = R.pick(P.neb);
        c.fillStyle = radC(c, x, y, r, [[0, rgba(col, 0.2)], [0.5, rgba(col, 0.08)], [1, rgba(col, 0)]]);
        c.fillRect(x - r, y - r, r * 2, r * 2);
      }
      c.restore();
      staticStars(c, R, 150, 0, 280);
      const px = R() < 0.5 ? R.range(130, 280) : R.range(680, 830), py = R.range(70, 120), pr = R.range(32, 48);
      ringPlanet(c, px, py, pr, P.planet, P.ring);
      const mx = px > W / 2 ? px - R.range(160, 240) : px + R.range(160, 240);
      c.fillStyle = rad(c, mx - 4, py + 24, 0, mx, py + 30, 11, [[0, '#ffffff'], [1, '#9aa0c8']]); circle(c, mx, py + 30, 11); c.fill();
      for (let i = 0; i < 18; i++) crystal(c, R.range(-20, W + 20), hy - 6 + R.range(0, 10), R.range(40, 140), R.range(14, 30), R.range(-0.3, 0.3), P.far2, 'rgba(255,255,255,0.1)');
      ridge(c, R, hy - 8, 16, 8, P.far);
      // floating rocks
      D.floaters = [];
      for (let i = 0; i < 4; i++) {
        const x = R.range(60, 900), y = R.range(140, 230), s = R.range(0.5, 0.9);
        c.fillStyle = P.rock; c.beginPath();
        c.moveTo(x - 26 * s, y); c.quadraticCurveTo(x - 20 * s, y + 22 * s, x, y + 28 * s); c.quadraticCurveTo(x + 22 * s, y + 18 * s, x + 26 * s, y); c.closePath(); c.fill();
        c.fillStyle = P.rock2; ell(c, x, y, 26 * s, 6 * s); c.fill();
        crystal(c, x - 6 * s, y, 26 * s, 9 * s, -0.2, R.pick(P.crystal), 'rgba(255,255,255,0.4)');
        crystal(c, x + 7 * s, y + 1, 16 * s, 7 * s, 0.35, R.pick(P.crystal), 'rgba(255,255,255,0.4)');
        D.floaters.push([x, y - 10 * s, s]);
      }
      ridge(c, R, hy + 8, 10, 7, lin(c, 0, hy, 0, H, [[0, P.g0], [1, P.g1]]), rgba(P.vein, 0.4));
      c.save(); c.lineCap = 'round';
      for (let i = 0; i < 10; i++) {
        const x = R.range(0, W), y = R.range(hy + 40, H - 20), L = R.range(60, 160);
        c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + L * 0.3, y - 14, x + L * 0.6, y + 14, x + L, y + R.range(-8, 8));
        c.strokeStyle = rgba(P.vein, 0.12); c.lineWidth = 6; c.stroke();
        c.strokeStyle = rgba(P.vein, 0.4); c.lineWidth = 1.5; c.stroke();
      }
      c.restore();
      for (let i = 0; i < 10; i++) { const x = R.range(0, W), y = R.range(hy + 50, H - 10); c.strokeStyle = rgba(P.vein, 0.18); c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y, 16, 5, 0, 0, TAU); c.stroke(); }
      D.glows = [];
      const props = [];
      for (let i = 0; i < 5; i++) props.push({ x: edgeX(R), y: R.range(hy + 22, hy + 90) });
      props.sort((a, b) => a.y - b.y);
      for (const p of props) {
        const col = R.pick(P.crystal), s = R.range(0.8, 1.3);
        softShadow(c, p.x, p.y, 30 * s, 7 * s, 0.3);
        crystalCluster(c, R, p.x, p.y, s, col, 'rgba(255,255,255,0.5)', col);
        D.glows.push([p.x, p.y - 20 * s, s, col]);
      }
      for (let i = 0; i < 20; i++) { const x = R.range(0, W), y = R.range(hy + 40, H - 8), col = R.pick(P.crystal); glow(c, x, y, 8, col, 0.4); c.fillStyle = col; circle(c, x, y, 1.8); c.fill(); }
      crystalCluster(c, R, R.range(10, 50), H + 6, 2.2, shade(P.far2, 0.1), 'rgba(255,255,255,0.18)', null);
      crystalCluster(c, R, W - R.range(10, 50), H + 6, 2, shade(P.far2, 0.1), 'rgba(255,255,255,0.18)', null);
      D.stars = makeStars(R, 40, 0, 250);
      D.motes = makeMotes(R, 22, 280, 590);
      return D;
    },
    anim(ctx, t, D) {
      const P = D.P;
      twinkle(ctx, t, D.stars);
      const per = 7, tt = t + D.off, cyc = Math.floor(tt / per), loc = tt - cyc * per;
      if (loc < 0.9) {
        const R = makeRng(D.seed + cyc), k = loc / 0.9;
        const sx = R.range(100, 760), sy = R.range(20, 110), x = sx + k * 240, y = sy + k * 90;
        ctx.strokeStyle = lin(ctx, x - 70, y - 26, x, y, [[0, 'rgba(255,255,255,0)'], [1, rgba('#ffffff', 0.9 * (1 - k))]]);
        ctx.lineWidth = 2; ctx.lineCap = 'round'; line(ctx, x - 70, y - 26, x, y);
        sparkle(ctx, x, y, 5, '#ffffff', 1 - k);
      }
      for (const f of D.floaters) glow(ctx, f[0], f[1], 30 * f[2] + 10, P.vein, 0.1 + 0.08 * Math.sin(t * 1.5 + f[0]));
      for (const g of D.glows) glow(ctx, g[0], g[1], 50 * g[2], g[3], 0.1 + 0.1 * Math.sin(t * 2 + g[0]));
      motesAnim(ctx, t, D.motes, P.vein, true);
    },
  };

  // ---------------------------------------------------------------- backdrop API
  const bgCache = new Map();
  function getBackdrop(theme, v, seed) {
    const key = theme + '|' + v + '|' + seed;
    let e = bgCache.get(key);
    if (e) return e;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const R = makeRng(seed * 7919 + v * 131 + hashStr(theme));
    c.save();
    const D = THEMES[theme].build(c, R, v) || {};
    c.restore();
    e = { cv, D };
    bgCache.set(key, e);
    if (bgCache.size > 16) bgCache.delete(bgCache.keys().next().value);
    return e;
  }
  G.drawBackdrop = function (ctx, backdrop, t) {
    const b = backdrop || {};
    const theme = THEMES[b.theme] ? b.theme : 'forest';
    const v = Math.max(0, Math.min(2, b.variant | 0));
    const seed = b.seed | 0;
    if (t == null) t = G.t;
    const e = getBackdrop(theme, v, seed);
    ctx.save();
    ctx.drawImage(e.cv, 0, 0);
    THEMES[theme].anim(ctx, t, e.D, v);
    ctx.restore();
  };

  // =====================================================================
  // ship interiors (萤火号)
  // =====================================================================
  const SC = { wall: '#283766', wall2: '#1c2750', panel: '#33467e', trim: '#4fe0cf', accent: '#ffd65a', floor: '#3b4b7e', floor2: '#263362', fline: 'rgba(130,160,230,0.2)', metal: '#8e9ec8', metal2: '#5a6a9a', metal3: '#43507e', glassTop: '#080e2a', glassBot: '#1a2458', screen: '#0f1c3c' };
  const FY = 318;
  function winSub(c, w, g) {
    g = g || 0;
    if (w.rad) { c.moveTo(w.cx + w.rad + g, w.cy); c.arc(w.cx, w.cy, w.rad + g, 0, TAU); }
    else rrectSub(c, w.x - g, w.y - g, w.w + 2 * g, w.h + 2 * g, (w.r || 12) + g);
  }
  function winBox(w) { return w.rad ? [w.cx - w.rad, w.cy - w.rad, w.rad * 2, w.rad * 2] : [w.x, w.y, w.w, w.h]; }
  function drawWindow(c, R, w) {
    c.beginPath(); winSub(c, w, 11); c.fillStyle = SC.metal3; c.fill();
    c.beginPath(); winSub(c, w, 7); c.fillStyle = lin(c, 0, winBox(w)[1] - 8, 0, winBox(w)[1] + winBox(w)[3] + 8, [[0, SC.metal], [1, SC.metal2]]); c.fill();
    const [bx, by, bw, bh] = winBox(w);
    c.beginPath(); winSub(c, w, 0);
    c.fillStyle = lin(c, 0, by, 0, by + bh, [[0, SC.glassTop], [1, SC.glassBot]]); c.fill();
    c.save(); c.beginPath(); winSub(c, w, 0); c.clip();
    glow(c, bx + bw * R.range(0.2, 0.8), by + bh * R.range(0.2, 0.8), Math.max(bw, bh) * 0.6, R.pick(['#7a5ad8', '#3fb0c8', '#d85a9a']), 0.28);
    const n = Math.floor((bw * bh) / 450);
    for (let i = 0; i < n; i++) { c.fillStyle = rgba('#ffffff', R.range(0.25, 0.9)); const s = R.range(0.8, 1.8); c.fillRect(bx + R() * bw, by + R() * bh, s, s); }
    if (w.planet) G.drawPlanetIcon(c, w.planet, w.px, w.py, w.pr, 0);
    c.fillStyle = 'rgba(255,255,255,0.06)';
    poly(c, [[bx + bw * 0.1, by], [bx + bw * 0.3, by], [bx + bw * 0.05, by + bh], [bx - bw * 0.15, by + bh]]); c.fill();
    c.restore();
    c.beginPath(); winSub(c, w, 0); c.strokeStyle = rgba(SC.trim, 0.55); c.lineWidth = 2; c.stroke();
    if (w.rad) {
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; c.fillStyle = SC.metal3; circle(c, w.cx + Math.cos(a) * (w.rad + 7), w.cy + Math.sin(a) * (w.rad + 7), 2); c.fill(); }
    }
  }
  function roomBase(c, R, E) {
    c.fillStyle = lin(c, 0, 0, 0, FY, [[0, SC.wall2], [0.5, SC.wall], [1, shade(SC.wall, 0.05)]]); c.fillRect(0, 0, W, FY);
    for (let x = 0; x < W; x += 120) {
      rrect(c, x + 6, 50, 108, FY - 112, 8); c.fillStyle = rgba(SC.panel, 0.5); c.fill();
      c.strokeStyle = 'rgba(10,18,44,0.5)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(x + 10, 54, 100, 3);
      c.fillStyle = SC.metal3; for (const p of [[x + 14, 58], [x + 106, 58], [x + 14, FY - 70], [x + 106, FY - 70]]) { circle(c, p[0], p[1], 2); c.fill(); }
    }
    c.fillStyle = shade(SC.wall, -0.28); c.fillRect(0, FY - 56, W, 56);
    c.fillStyle = rgba(SC.trim, 0.25); c.fillRect(0, FY - 58, W, 2);
    for (let x = 70; x < W; x += 240) for (let i = 0; i < 4; i++) { rrect(c, x, FY - 44 + i * 8, 56, 4, 2); c.fillStyle = 'rgba(8,14,40,0.6)'; c.fill(); }
    c.fillStyle = lin(c, 0, 0, 0, 42, [[0, '#10183a'], [1, '#1b264e']]); c.fillRect(0, 0, W, 42);
    c.fillStyle = rgba(SC.trim, 0.45); c.fillRect(0, 42, W, 2);
    for (let x = 90; x < W; x += 200) { glow(c, x + 40, 36, 70, '#fff2b0', 0.16); rrect(c, x, 26, 80, 10, 5); c.fillStyle = '#fff4c8'; c.fill(); }
    for (const w of E.wins) drawWindow(c, R, w);
    c.fillStyle = lin(c, 0, FY, 0, H, [[0, SC.floor], [1, SC.floor2]]); c.fillRect(0, FY, W, H - FY);
    c.save(); c.beginPath(); c.rect(0, FY, W, H - FY); c.clip();
    c.strokeStyle = SC.fline; c.lineWidth = 1.5;
    const vx = W / 2, vy = FY - 320;
    for (let i = -9; i <= 9; i++) { const bx = vx + i * 130; c.beginPath(); c.moveTo(vx + (bx - vx) * ((FY - vy) / (H - vy)), FY); c.lineTo(bx, H); c.stroke(); }
    for (let k = 0, y = FY + 10; y < H; k++) { line(c, 0, y, W, y); y += 14 + k * 9; }
    c.fillStyle = lin(c, 0, FY, 0, H, [[0, 'rgba(120,200,255,0.08)'], [1, 'rgba(0,0,0,0.12)']]); c.fillRect(0, FY, W, H - FY);
    c.restore();
    c.fillStyle = shade(SC.wall, -0.5); c.fillRect(0, FY - 6, W, 8);
    c.fillStyle = rgba(SC.trim, 0.85); c.fillRect(0, FY - 2, W, 2);
    c.fillStyle = lin(c, 0, FY, 0, FY + 34, [[0, rgba(SC.trim, 0.18)], [1, rgba(SC.trim, 0)]]); c.fillRect(0, FY, W, 34);
  }
  function wallSign(c, x, y, text) {
    c.save();
    c.font = 'bold 15px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(text).width + 26;
    rrect(c, x - w / 2, y - 14, w, 28, 8); c.fillStyle = '#122046'; c.fill();
    c.strokeStyle = rgba(SC.trim, 0.8); c.lineWidth = 2; c.stroke();
    c.fillStyle = SC.accent; c.fillText(text, x, y + 1);
    c.restore();
  }
  function screenBox(c, x, y, w, h) {
    rrect(c, x - 4, y - 4, w + 8, h + 8, 7); c.fillStyle = SC.metal2; c.fill();
    rrect(c, x, y, w, h, 5); c.fillStyle = SC.screen; c.fill();
    c.strokeStyle = rgba(SC.trim, 0.5); c.lineWidth = 1.5; c.stroke();
  }
  function deskConsole(c, x, y, w, E) {
    c.fillStyle = SC.metal3; poly(c, [[x - w / 2, y], [x + w / 2, y], [x + w / 2 - 6, y - 42], [x - w / 2 + 6, y - 42]]); c.fill();
    c.fillStyle = rgba(SC.trim, 0.5); c.fillRect(x - w / 2 + 10, y - 20, w - 20, 2);
    c.fillStyle = SC.metal; poly(c, [[x - w / 2 + 4, y - 42], [x + w / 2 - 4, y - 42], [x + w / 2 - 16, y - 60], [x - w / 2 + 16, y - 60]]); c.fill();
    screenBox(c, x - w * 0.34, y - 112, w * 0.68, 42);
    c.strokeStyle = rgba(SC.trim, 0.6); c.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) line(c, x - w * 0.28, y - 100 + i * 10, x - w * 0.28 + w * (0.2 + 0.12 * ((i * 7) % 3)), y - 100 + i * 10);
    E.screens.push([x - w * 0.34, y - 112, w * 0.68, 42]);
    const cols = ['#ff7a7a', '#ffd65a', '#4fe0cf', '#7ab8ff'];
    for (let i = 0; i < 6; i++) {
      const bx = x - w / 2 + 24 + i * ((w - 48) / 5), by = y - 51;
      c.fillStyle = shade(cols[i % 4], -0.3); ell(c, bx, by, 4, 2.4); c.fill();
      E.blinks.push({ x: bx, y: by, col: cols[i % 4], ph: i * 1.3 + x });
    }
  }
  function pod(c, x, E) {
    rrect(c, x - 54, 296, 108, 36, 10); c.fillStyle = SC.metal3; c.fill();
    c.fillStyle = rgba(SC.trim, 0.8); c.fillRect(x - 40, 312, 80, 3);
    rrect(c, x - 44, 92, 88, 210, 44); c.fillStyle = 'rgba(160,240,255,0.12)'; c.fill();
    c.save(); rrect(c, x - 44, 92, 88, 210, 44); c.clip();
    c.fillStyle = lin(c, 0, 140, 0, 300, [[0, 'rgba(90,230,200,0.35)'], [1, 'rgba(40,170,180,0.65)']]); c.fillRect(x - 44, 140, 88, 170);
    c.fillStyle = 'rgba(200,255,240,0.5)'; c.fillRect(x - 44, 140, 88, 2);
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(x - 30, 100, 8, 190);
    c.restore();
    rrect(c, x - 44, 92, 88, 210, 44); c.strokeStyle = SC.metal; c.lineWidth = 4; c.stroke();
    rrect(c, x - 50, 76, 100, 28, 12); c.fillStyle = SC.metal; c.fill();
    c.fillStyle = SC.metal2; c.fillRect(x - 44, 96, 88, 4);
    E.pods.push(x);
  }
  function tank(c, x, col, E) {
    rrect(c, x - 46, 284, 92, 40, 8); c.fillStyle = SC.metal3; c.fill();
    c.fillStyle = rgba(col, 0.8); c.fillRect(x - 34, 302, 68, 3);
    c.fillStyle = 'rgba(170,230,255,0.1)'; c.fillRect(x - 38, 96, 76, 190);
    c.fillStyle = lin(c, 0, 120, 0, 286, [[0, rgba(col, 0.28)], [1, rgba(col, 0.6)]]); c.fillRect(x - 38, 120, 76, 166);
    c.fillStyle = rgba('#ffffff', 0.45); c.fillRect(x - 38, 120, 76, 2);
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(x - 28, 98, 7, 186);
    c.strokeStyle = SC.metal; c.lineWidth = 3; c.strokeRect(x - 38, 96, 76, 190);
    rrect(c, x - 44, 82, 88, 18, 6); c.fillStyle = SC.metal; c.fill();
    c.fillStyle = SC.metal2; c.fillRect(x - 6, 44, 12, 38);
    E.tanks.push({ x, col });
  }
  function capsuleIcon(c, x, y, s, top) {
    // firefly lantern capsule: upright glass pill, glowing core, dark end caps, carry ring
    const w = 4.6 * s, h = 7.4 * s;
    c.strokeStyle = INK; c.lineWidth = 1.2; circle(c, x, y - h - 1.6 * s, 1.8 * s); c.stroke();
    rrect(c, x - w, y - h, w * 2, h * 2, w); c.fillStyle = '#172448'; c.fill();
    c.fillStyle = top; circle(c, x, y, 3.4 * s); c.fill(); c.fillStyle = '#fffbd0'; circle(c, x, y, 1.6 * s); c.fill();
    c.fillStyle = INK; c.fillRect(x - w, y - h + 1 * s, w * 2, 2 * s); c.fillRect(x - w, y + h - 3 * s, w * 2, 2 * s);
    rrect(c, x - w, y - h, w * 2, h * 2, w); c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke();
  }
  function crate(c, x, y, w, h, col) {
    rrect(c, x, y - h, w, h, 4); c.fillStyle = col; c.fill(); c.strokeStyle = 'rgba(10,16,40,0.6)'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 3; line(c, x + 4, y - h + 4, x + w - 4, y - 4); line(c, x + w - 4, y - h + 4, x + 4, y - 4);
    c.fillStyle = SC.accent; c.fillRect(x + w / 2 - 7, y - h / 2 - 4, 14, 8);
  }
  function hazard(c, x, y, w, h) {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.fillStyle = '#2a2a3a'; c.fillRect(x, y, w, h);
    c.fillStyle = SC.accent;
    for (let k = -h; k < w + h; k += 20) poly(c, [[x + k, y + h], [x + k + 10, y + h], [x + k + 10 + h, y], [x + k + h, y]]), c.fill();
    c.restore();
  }

  const ROOMS = {
    bridge(c, R, E) {
      E.wins = [{ x: 170, y: 58, w: 620, h: 196, r: 30, planet: 'verda', px: 690, py: 262, pr: 96 }];
      roomBase(c, R, E);
      c.fillStyle = SC.metal2; c.fillRect(372, 52, 10, 208); c.fillRect(578, 52, 10, 208);
      c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(372, 52, 3, 208); c.fillRect(578, 52, 3, 208);
      deskConsole(c, 120, 372, 150, E);
      deskConsole(c, 840, 372, 150, E);
      // star-chart table
      c.fillStyle = SC.metal3; ell(c, 480, 376, 74, 16); c.fill();
      c.fillStyle = SC.metal2; poly(c, [[440, 374], [520, 374], [506, 334], [454, 334]]); c.fill();
      c.fillStyle = rgba(SC.trim, 0.6); c.fillRect(468, 344, 24, 3); c.fillRect(468, 354, 24, 3);
      c.fillStyle = SC.metal; ell(c, 480, 332, 88, 19); c.fill();
      c.strokeStyle = rgba(SC.trim, 0.9); c.lineWidth = 3; ell(c, 480, 332, 84, 17); c.stroke();
      c.fillStyle = '#0f2a4a'; ell(c, 480, 330, 70, 13); c.fill();
      glow(c, 480, 330, 40, SC.trim, 0.5);
      E.holo = { x: 480, y: 330 };
    },
    medbay(c, R, E) {
      E.wins = [{ cx: 110, cy: 150, rad: 48 }, { cx: 850, cy: 150, rad: 48 }];
      roomBase(c, R, E);
      E.pods = [];
      for (const x of [320, 480, 640]) pod(c, x, E);
      glow(c, 218, 112, 34, '#7dffb0', 0.3);
      c.fillStyle = '#e8fff4'; circle(c, 218, 112, 22); c.fill();
      c.strokeStyle = '#4fd08a'; c.lineWidth = 3; c.stroke();
      c.fillStyle = '#4fd08a'; c.fillRect(213, 99, 10, 26); c.fillRect(205, 107, 26, 10);
      screenBox(c, 182, 176, 72, 46); E.screens.push([182, 176, 72, 46]);
      screenBox(c, 706, 176, 72, 46); E.screens.push([706, 176, 72, 46]);
      E.hearts = [[182, 176, 72, 46], [706, 176, 72, 46]];
      rrect(c, 712, 244, 66, 74, 6); c.fillStyle = SC.metal3; c.fill();
      c.fillStyle = SC.metal; c.fillRect(712, 278, 66, 3);
      c.fillStyle = '#ff8a8a'; c.fillRect(738, 254, 14, 4); c.fillRect(743, 249, 4, 14);
      wallSign(c, 742, 68, LL('医疗舱', 'Medbay'));
    },
    lab(c, R, E) {
      E.wins = [{ x: 750, y: 70, w: 160, h: 140, r: 18 }];
      roomBase(c, R, E);
      E.tanks = [];
      tank(c, 250, '#5fbf6b', E); tank(c, 360, '#4aa8e8', E); tank(c, 470, '#b48cf0', E);
      c.strokeStyle = SC.metal2; c.lineWidth = 6;
      line(c, 250, 60, 470, 60);
      screenBox(c, 548, 96, 144, 104); E.wheel = { x: 620, y: 148 };
      c.fillStyle = SC.metal3; poly(c, [[540, 324], [700, 324], [692, 270], [548, 270]]); c.fill();
      c.fillStyle = SC.metal; poly(c, [[544, 270], [696, 270], [684, 252], [556, 252]]); c.fill();
      for (let i = 0; i < 10; i++) { c.fillStyle = i % 3 ? '#a8b8e0' : SC.accent; rrect(c, 566 + i * 11, 257, 8, 4, 1.5); c.fill(); }
      c.fillStyle = SC.metal2; c.fillRect(616, 200, 8, 52);
      c.fillStyle = SC.metal; c.fillRect(740, 236, 180, 8);
      for (let i = 0; i < 7; i++) {
        const jx = 752 + i * 24, col = ['#5fbf6b', '#4aa8e8', '#f0703c', '#f2c832', '#b08a5a', '#8fd6c8', '#b48cf0'][i];
        rrect(c, jx - 7, 214, 14, 22, 4); c.fillStyle = rgba(col, 0.75); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1; c.stroke();
        c.fillStyle = SC.metal; c.fillRect(jx - 5, 210, 10, 4);
      }
      rrect(c, 748, 262, 164, 56, 6); c.fillStyle = SC.metal3; c.fill();
      c.fillStyle = rgba(SC.trim, 0.5); c.fillRect(760, 288, 140, 2);
      wallSign(c, 830, 40 + 6, LL('研究室', 'Lab'));
    },
    shop(c, R, E) {
      E.wins = [{ cx: 120, cy: 150, rad: 46 }, { cx: 840, cy: 150, rad: 46 }];
      roomBase(c, R, E);
      // back shelves
      rrect(c, 240, 120, 480, 180, 8); c.fillStyle = '#1a2650'; c.fill();
      const tops = ['#4fe0cf', '#ffd65a', '#ff8a8a', '#b48cf0'];
      for (let s = 0; s < 3; s++) {
        const sy = 172 + s * 52;
        c.fillStyle = SC.metal; c.fillRect(244, sy, 472, 6);
        for (let i = 0; i < 12; i++) {
          const ix = 268 + i * 38, k = (i + s * 5) % 4;
          if (s === 0) capsuleIcon(c, ix, sy - 9, 1, tops[k]);
          else if (s === 1) { rrect(c, ix - 6, sy - 24, 12, 24, 4); c.fillStyle = ['#7dffb0', '#7ab8ff', '#ffb07a'][k % 3]; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke(); c.fillStyle = '#f4f7fb'; c.fillRect(ix - 3, sy - 29, 6, 5); }
          else { rrect(c, ix - 8, sy - 16, 16, 16, 3); c.fillStyle = k % 2 ? '#ffd65a' : '#9ab0ff'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke(); c.fillStyle = INK; c.fillRect(ix - 2, sy - 20, 4, 4); }
        }
      }
      // awning
      for (let i = 0; i < 12; i++) {
        const ax = 230 + i * 41.7;
        c.fillStyle = i % 2 ? '#f4f7fb' : '#3fc8b8';
        c.beginPath(); c.moveTo(ax, 84); c.lineTo(ax + 41.7, 84); c.lineTo(ax + 41.7, 108);
        c.quadraticCurveTo(ax + 20.85, 124, ax, 108); c.closePath(); c.fill();
      }
      c.fillStyle = SC.metal; c.fillRect(226, 78, 508, 8);
      // sign with marquee bulbs
      rrect(c, 380, 46, 200, 30, 8); c.fillStyle = '#122046'; c.fill(); c.strokeStyle = SC.accent; c.lineWidth = 2; c.stroke();
      c.font = 'bold 17px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = SC.accent; c.fillText(LL('补给站', 'Supply Station'), 480, 62);
      E.bulbs = [];
      for (let i = 0; i < 10; i++) { E.bulbs.push([388 + i * 20.5, 46]); E.bulbs.push([388 + i * 20.5, 76]); }
      // counter
      rrect(c, 266, 290, 428, 18, 6); c.fillStyle = '#c8d4f0'; c.fill();
      c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(272, 292, 416, 3);
      rrect(c, 278, 306, 404, 70, 6); c.fillStyle = lin(c, 0, 306, 0, 376, [[0, '#2f4688'], [1, '#22336a']]); c.fill();
      c.fillStyle = rgba(SC.trim, 0.8); c.fillRect(290, 318, 380, 2); c.fillRect(290, 362, 380, 2);
      glow(c, 480, 340, 22, '#eaff6a', 0.5);
      c.fillStyle = '#f4ff8a'; ell(c, 480, 340, 7, 9); c.fill();
      c.fillStyle = 'rgba(200,240,255,0.55)'; ell(c, 470, 334, 9, 4, -0.5); c.fill(); ell(c, 490, 334, 9, 4, 0.5); c.fill();
      rrect(c, 600, 262, 52, 30, 5); c.fillStyle = SC.metal2; c.fill();
      rrect(c, 606, 266, 40, 14, 3); c.fillStyle = SC.screen; c.fill();
      c.fillStyle = '#ffd65a'; c.beginPath(); c.arc(340, 290, 9, Math.PI, TAU); c.fill(); c.fillRect(331, 289, 18, 3);
      crate(c, 90, 350, 60, 46, '#7a5a3a'); crate(c, 150, 350, 50, 40, '#6a8a5a'); crate(c, 112, 304, 52, 40, '#5a6aa0');
      rrect(c, 800, 252, 80, 96, 8); c.fillStyle = SC.metal3; c.fill();
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) capsuleIcon(c, 820 + i * 20, 276 + j * 30, 0.9, tops[(i + j) % 4]);
    },
    hangar(c, R, E) {
      E.wins = [{ x: 520, y: 94, w: 240, h: 26, r: 10 }];
      roomBase(c, R, E);
      // bay door around the hatch (x 640)
      rrect(c, 470, 46, 340, 276, 14); c.fillStyle = SC.metal3; c.fill();
      for (let i = 0; i < 4; i++) {
        const dy = 132 + i * 40;
        rrect(c, 484, dy, 312, 36, 4); c.fillStyle = lin(c, 0, dy, 0, dy + 36, [[0, '#6a7aa8'], [1, '#4a5888']]); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(488, dy + 3, 304, 2);
        c.fillStyle = 'rgba(10,16,40,0.35)'; for (let k = 0; k < 6; k++) c.fillRect(500 + k * 50, dy + 14, 30, 8);
      }
      hazard(c, 484, 290, 312, 24);
      hazard(c, 484, 60, 312, 16);
      c.fillStyle = SC.metal; c.fillRect(632, 132, 16, 158);
      E.beacons = [[480, 56], [800, 56]];
      // crates
      crate(c, 90, 352, 70, 56, '#5a6aa0'); crate(c, 164, 352, 56, 46, '#7a5a3a'); crate(c, 110, 296, 60, 46, '#6a8a5a');
      c.strokeStyle = SC.metal2; c.lineWidth = 8; line(c, 250, 44, 250, 312); line(c, 268, 44, 268, 312);
      c.fillStyle = SC.accent; c.fillRect(244, 120, 30, 8); c.fillRect(244, 220, 30, 8);
      // trial-tower holo terminal at x 330
      c.fillStyle = SC.metal3; ell(c, 330, 372, 50, 12); c.fill();
      c.fillStyle = SC.metal2; poly(c, [[304, 370], [356, 370], [346, 336], [314, 336]]); c.fill();
      c.fillStyle = SC.metal; ell(c, 330, 334, 40, 10); c.fill();
      c.strokeStyle = rgba('#b48cf0', 0.9); c.lineWidth = 2.5; ell(c, 330, 334, 36, 8); c.stroke();
      E.tower = { x: 330, y: 330 };
      // floor landing marks
      c.save();
      c.strokeStyle = rgba(SC.accent, 0.55); c.lineWidth = 4; c.setLineDash([18, 12]); ell(c, 560, 470, 230, 62); c.stroke();
      c.setLineDash([]); c.strokeStyle = rgba(SC.accent, 0.3); c.lineWidth = 2; ell(c, 560, 470, 150, 38); c.stroke();
      c.restore();
      hazard(c, 470, FY, 340, 10);
      wallSign(c, 160, 100, LL('机库', 'Hangar'));
    },
  };
  const roomCache = {};
  function getRoom(room) {
    if (roomCache[room]) return roomCache[room];
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const R = makeRng(hashStr('room_' + room));
    const E = { wins: [], screens: [], blinks: [] };
    c.save(); ROOMS[room](c, R, E); c.restore();
    E.wstars = [];
    for (const w of E.wins) {
      const [bx, by, bw, bh] = winBox(w), n = Math.max(6, Math.floor((bw * bh) / 1600));
      for (let i = 0; i < n; i++) E.wstars.push({ x: R.range(0, W), y: R.range(by, by + bh), r: R.range(1, 2.4), sp: R.range(6, 22), ph: R.range(0, TAU) });
    }
    E.bubbles = [];
    for (let i = 0; i < 30; i++) E.bubbles.push({ k: i % 3, dx: R.range(-30, 30), sp: R.range(18, 40), ph: R.range(0, 200), r: R.range(1.5, 3.5) });
    return (roomCache[room] = { cv, E });
  }
  function roomAnim(ctx, t, E) {
    if (E.wins.length && E.wstars.length) {
      ctx.save(); ctx.beginPath(); for (const w of E.wins) winSub(ctx, w, 0); ctx.clip();
      for (const s of E.wstars) {
        const x = wrapX(s.x - t * s.sp, 10), a = 0.5 + 0.5 * Math.sin(t * 2 + s.ph);
        ctx.fillStyle = rgba('#ffffff', 0.4 + 0.5 * a);
        if (s.r > 2) sparkle(ctx, x, s.y, s.r * 2, '#ffffff', 0.5 + 0.5 * a);
        else ctx.fillRect(x, s.y, s.r, s.r);
      }
      ctx.restore();
    }
    for (const b of E.blinks) {
      const on = Math.sin(t * 2.6 + b.ph) > 0.2;
      if (on) { glow(ctx, b.x, b.y, 9, b.col, 0.5); ctx.fillStyle = b.col; ell(ctx, b.x, b.y, 4, 2.4); ctx.fill(); }
    }
    for (const s of E.screens) {
      const y = s[1] + ((t * 30 + s[0]) % s[3]);
      ctx.fillStyle = rgba(SC.trim, 0.18); ctx.fillRect(s[0], y, s[2], 3);
    }
  }
  const ROOM_ANIM = {
    bridge(ctx, t, E) {
      const h = E.holo;
      ctx.fillStyle = lin(ctx, 0, h.y - 150, 0, h.y, [[0, rgba(SC.trim, 0)], [1, rgba(SC.trim, 0.16 + 0.04 * Math.sin(t * 3))]]);
      poly(ctx, [[h.x - 70, h.y], [h.x + 70, h.y], [h.x + 110, h.y - 150], [h.x - 110, h.y - 150]]); ctx.fill();
      const cy = h.y - 78;
      glow(ctx, h.x, cy, 22, '#ffe27a', 0.6 + 0.2 * Math.sin(t * 2));
      ctx.fillStyle = '#fff6c0'; circle(ctx, h.x, cy, 5); ctx.fill();
      const ids = ['verda', 'marea', 'pyra', 'volta', 'terron', 'aeris', 'nebula'];
      const cols = ['#5fbf6b', '#4aa8e8', '#f0703c', '#f2c832', '#b08a5a', '#8fd6c8', '#b48cf0'];
      ctx.lineWidth = 1;
      for (let i = 0; i < 7; i++) {
        const rx = 22 + i * 12, ry = rx * 0.26;
        ctx.strokeStyle = rgba(SC.trim, 0.35); ell(ctx, h.x, cy, rx, ry); ctx.stroke();
        const a = t * (0.9 - i * 0.09) + i * 1.7;
        const px = h.x + Math.cos(a) * rx, py = cy + Math.sin(a) * ry;
        glow(ctx, px, py, 7, cols[i], 0.6);
        ctx.fillStyle = cols[i]; circle(ctx, px, py, 2.6 + (ids[i] === 'nebula' ? 0.6 : 0)); ctx.fill();
      }
    },
    medbay(ctx, t, E) {
      for (let p = 0; p < E.pods.length; p++) {
        const x = E.pods[p];
        ctx.save(); rrect(ctx, x - 44, 140, 88, 162, 40); ctx.clip();
        for (const b of E.bubbles) {
          if (b.k !== p) continue;
          const y = 296 - ((t * b.sp + b.ph) % 156), bx = x + b.dx * 0.9 + Math.sin(t * 2 + b.ph) * 3;
          ctx.strokeStyle = 'rgba(230,255,250,0.7)'; ctx.lineWidth = 1; circle(ctx, bx, y, b.r); ctx.stroke();
        }
        ctx.restore();
        glow(ctx, x, 220, 60, '#7dffd8', 0.1 + 0.06 * Math.sin(t * 2 + p));
        ctx.fillStyle = Math.sin(t * 3 + p) > 0 ? '#7dffb0' : '#2f8a6a'; circle(ctx, x, 90, 4); ctx.fill();
      }
      for (const s of E.hearts) {
        ctx.save(); rrect(ctx, s[0], s[1], s[2], s[3], 5); ctx.clip();
        ctx.strokeStyle = '#7dffb0'; ctx.lineWidth = 1.8; ctx.beginPath();
        for (let i = 0; i <= s[2]; i += 2) {
          const ph = (i + t * 40) % 60, base = s[1] + s[3] / 2;
          const yy = ph > 24 && ph < 28 ? base - 14 : ph >= 28 && ph < 31 ? base + 8 : base;
          if (i) ctx.lineTo(s[0] + i, yy); else ctx.moveTo(s[0] + i, yy);
        }
        ctx.stroke(); ctx.restore();
      }
    },
    lab(ctx, t, E) {
      E.tanks.forEach((tk, i) => {
        const y = 196 + Math.sin(t * 1.4 + i) * 10;
        glow(ctx, tk.x, y, 30, tk.col, 0.45);
        ctx.fillStyle = shade(tk.col, 0.5); circle(ctx, tk.x, y, 9); ctx.fill();
        sparkle(ctx, tk.x - 3, y - 3, 4, '#ffffff', 0.8);
        ctx.save(); ctx.beginPath(); ctx.rect(tk.x - 38, 120, 76, 166); ctx.clip();
        for (const b of E.bubbles) {
          if (b.k !== i) continue;
          const by = 284 - ((t * b.sp + b.ph) % 164);
          ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1; circle(ctx, tk.x + b.dx, by, b.r); ctx.stroke();
        }
        ctx.restore();
      });
      const wh = E.wheel, cols = ['#5fbf6b', '#4aa8e8', '#f0703c', '#f2c832', '#b08a5a', '#8fd6c8', '#b48cf0'];
      ctx.strokeStyle = rgba(SC.trim, 0.4); ctx.lineWidth = 1; circle(ctx, wh.x, wh.y, 32); ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const a = t * 0.5 + (i / 7) * TAU, x = wh.x + Math.cos(a) * 32, y = wh.y + Math.sin(a) * 32;
        ctx.strokeStyle = rgba(cols[i], 0.35); line(ctx, wh.x, wh.y, x, y);
        ctx.fillStyle = cols[i]; circle(ctx, x, y, 5); ctx.fill();
      }
      glow(ctx, wh.x, wh.y, 16, SC.trim, 0.4 + 0.2 * Math.sin(t * 3));
    },
    shop(ctx, t, E) {
      E.bulbs.forEach((b, i) => {
        const on = Math.floor(t * 6 + i / 2) % 3 === 0;
        ctx.fillStyle = on ? '#fff6c0' : '#8a7a40'; circle(ctx, b[0], b[1], 2.6); ctx.fill();
        if (on) glow(ctx, b[0], b[1], 8, SC.accent, 0.5);
      });
      const k = (t * 0.25) % 1, sx = 240 + k * 560;
      ctx.save(); rrect(ctx, 240, 120, 480, 180, 8); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; poly(ctx, [[sx, 120], [sx + 40, 120], [sx - 20, 300], [sx - 60, 300]]); ctx.fill();
      ctx.restore();
      glow(ctx, 480, 340, 26, '#eaff6a', 0.2 + 0.15 * Math.sin(t * 3));
    },
    hangar(ctx, t, E) {
      E.beacons.forEach((b, i) => {
        const a = 0.5 + 0.5 * Math.sin(t * 5 + i * Math.PI);
        glow(ctx, b[0], b[1], 30, '#ff9a3a', 0.25 + 0.4 * a);
        ctx.fillStyle = a > 0.5 ? '#ffd08a' : '#a05a2a'; circle(ctx, b[0], b[1], 6); ctx.fill();
      });
      const k = (t * 0.6) % 1;
      ctx.fillStyle = rgba(SC.trim, 0.5 * Math.sin(k * Math.PI)); ctx.fillRect(632, 132 + k * 150, 16, 8);
      const tw = E.tower;
      ctx.fillStyle = lin(ctx, 0, tw.y - 130, 0, tw.y, [[0, 'rgba(180,140,240,0)'], [1, 'rgba(180,140,240,0.2)']]);
      poly(ctx, [[tw.x - 34, tw.y], [tw.x + 34, tw.y], [tw.x + 22, tw.y - 130], [tw.x - 22, tw.y - 130]]); ctx.fill();
      for (let i = 0; i < 5; i++) {
        const kk = (t * 0.35 + i / 5) % 1, y = tw.y - 10 - kk * 110, rx = 26 - kk * 10;
        ctx.strokeStyle = rgba('#d8b8ff', 0.8 * Math.sin(kk * Math.PI)); ctx.lineWidth = 2; ell(ctx, tw.x, y, rx, rx * 0.25); ctx.stroke();
      }
      ctx.fillStyle = rgba('#e8d8ff', 0.5 + 0.2 * Math.sin(t * 2));
      for (let i = 0; i < 4; i++) { const w = 18 - i * 3.5; ctx.fillRect(tw.x - w / 2, tw.y - 34 - i * 18, w, 14); }
    },
  };
  G.drawShipRoom = function (ctx, room, t) {
    if (!ROOMS[room]) room = 'bridge';
    if (t == null) t = G.t;
    const r = getRoom(room);
    ctx.save();
    ctx.drawImage(r.cv, 0, 0);
    roomAnim(ctx, t, r.E);
    ROOM_ANIM[room](ctx, t, r.E);
    ctx.restore();
  };

  // =====================================================================
  // starfield
  // =====================================================================
  let starCache = null;
  function getStarfield() {
    if (starCache) return starCache;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const R = makeRng(20261223);
    c.fillStyle = lin(c, 0, 0, 0, H, [[0, '#060a1e'], [0.6, '#0c1534'], [1, '#141d48']]); c.fillRect(0, 0, W, H);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {
      const x = R.range(0, W), y = R.range(0, H), r = R.range(120, 280), col = R.pick(['#3fb0c8', '#7a5ad8', '#d85a9a', '#3a6ad8']);
      c.fillStyle = radC(c, x, y, r, [[0, rgba(col, 0.14)], [1, rgba(col, 0)]]); c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    c.restore();
    staticStars(c, R, 260, 0, H);
    const stars = [];
    for (let i = 0; i < 140; i++) {
      const layer = R.int(0, 2);
      stars.push({ x: R.range(0, W), y: R.range(0, H), r: [0.9, 1.4, 2.2][layer], sp: [4, 10, 22][layer], ph: R.range(0, TAU), col: R.pick(['#ffffff', '#ffffff', '#cfe8ff', '#fff2c8', '#bff7ec']) });
    }
    return (starCache = { cv, stars });
  }
  G.drawStarfield = function (ctx, t) {
    if (t == null) t = G.t;
    const S = getStarfield();
    ctx.save();
    ctx.drawImage(S.cv, 0, 0);
    for (const s of S.stars) {
      const x = wrapX(s.x - t * s.sp, 4), a = 0.55 + 0.45 * Math.sin(t * 1.7 + s.ph);
      if (s.r >= 2) { ctx.fillStyle = rgba(s.col, 0.15 * a); circle(ctx, x, s.y, s.r * 3); ctx.fill(); sparkle(ctx, x, s.y, s.r * 2.2, s.col, a); }
      else { ctx.fillStyle = rgba(s.col, a); ctx.fillRect(x - s.r / 2, s.y - s.r / 2, s.r, s.r); }
    }
    ctx.restore();
  };

  // =====================================================================
  // the pilot
  // =====================================================================
  const PC = { suit: '#ffd34d', suit2: '#f0b02a', teal: '#2fc1b0', teal2: '#1f8f8a', helm: '#f6f9fd', helm2: '#c6d2e4', visor: '#1d5f80', visor2: '#5fe3e6', boot: '#2b3766', glove: '#ffffff', pack: '#e4ebf4' };
  G.drawPlayer = function (ctx, x, y, o) {
    o = o || {};
    const dir = o.dir === -1 ? -1 : 1, moving = !!o.moving, t = o.t == null ? G.t : o.t;
    const ph = t * 11, swing = moving ? Math.sin(ph) : 0;
    const bob = moving ? -Math.abs(Math.cos(ph)) * 2.4 : Math.sin(t * 2.2) * 0.7;
    ctx.save();
    ctx.translate(x, y);
    softShadow(ctx, 0, 0, 15, 4.5, 0.28);
    ctx.scale(dir, 1);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const leg = (lx, lift, col) => {
      rrect(ctx, lx - 3.5, -15 - lift, 7, 12, 3); inked(ctx, col, 1.5);
      rrect(ctx, lx - 4, -6 - lift, 10, 6, 3); inked(ctx, PC.boot, 1.5);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(lx - 3, -2 - lift, 8, 1.2);
    };
    leg(-3 - swing * 4, moving ? Math.max(0, swing) * 3 : 0, PC.teal2);
    leg(3 + swing * 4, moving ? Math.max(0, -swing) * 3 : 0, PC.teal);
    ctx.save(); ctx.translate(0, bob);
    // backpack + firefly lamp
    rrect(ctx, -16, -32, 10, 18, 4); inked(ctx, PC.pack, 1.5);
    ctx.fillStyle = PC.teal; ctx.fillRect(-15, -26, 8, 3);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12, -32); ctx.quadraticCurveTo(-13, -41, -18, -46); ctx.stroke();
    const pulse = 0.75 + 0.25 * Math.sin(t * 4);
    glow(ctx, -19, -49, 13 + 6 * pulse, '#eaff6a', 0.55);
    ell(ctx, -19, -49, 4.2, 5); ctx.fillStyle = lin(ctx, 0, -54, 0, -44, [[0, '#fbffd8'], [1, '#d8f45a']]); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#ffffff'; circle(ctx, -20.2, -50.5, 1.3); ctx.fill();
    const arm = (ang, col) => {
      const sx = 1, sy = -26, len = 11, ex = sx + Math.sin(ang) * len, ey = sy + Math.cos(ang) * len;
      ctx.strokeStyle = INK; ctx.lineWidth = 7.5; line(ctx, sx, sy, ex, ey);
      ctx.strokeStyle = col; ctx.lineWidth = 4.5; line(ctx, sx, sy, ex, ey);
      circle(ctx, ex, ey, 3.2); inked(ctx, PC.glove, 1.4);
    };
    arm(swing * 0.7, PC.suit2);
    // torso
    rrect(ctx, -8, -32, 17, 21, 7);
    inked(ctx, lin(ctx, 0, -32, 0, -11, [[0, PC.suit], [1, PC.suit2]]), 1.6);
    ctx.save(); rrect(ctx, -8, -32, 17, 21, 7); ctx.clip();
    ctx.fillStyle = PC.teal; poly(ctx, [[-8, -26], [-2, -32], [3, -32], [-8, -20]]); ctx.fill();
    ctx.fillRect(-8, -17, 17, 3.5);
    ctx.restore();
    ctx.fillStyle = '#fff3a0'; ctx.fillRect(4, -17.2, 3.5, 3.8);
    glow(ctx, 4.5, -25, 5, '#eaff6a', 0.6); ctx.fillStyle = '#f4ff8a'; circle(ctx, 4.5, -25, 2); ctx.fill();
    arm(-swing * 0.7, PC.suit);
    // helmet
    circle(ctx, 1, -43, 13);
    inked(ctx, rad(ctx, -3, -48, 1, 1, -43, 14, [[0, '#ffffff'], [0.7, PC.helm], [1, PC.helm2]]), 1.7);
    ctx.save(); circle(ctx, 1, -43, 13); ctx.clip();
    ctx.fillStyle = PC.suit; ctx.beginPath(); ctx.ellipse(-2, -43, 3.4, 14, -0.25, 0, TAU); ctx.fill();
    ctx.restore();
    circle(ctx, -6, -42, 3.6); inked(ctx, PC.teal, 1.3);
    ell(ctx, 6.5, -42, 7.5, 6.6); inked(ctx, lin(ctx, 0, -49, 0, -35, [[0, PC.visor2], [1, PC.visor]]), 1.5);
    const blink = (t % 4.1) < 0.12;
    ctx.fillStyle = '#e8fffb';
    if (blink) { ctx.fillRect(5, -42, 3, 1.2); ctx.fillRect(9.5, -42, 2.6, 1.2); }
    else { ell(ctx, 6.5, -42, 1.4, 2); ctx.fill(); ell(ctx, 10.8, -42, 1.2, 1.9); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(6.5, -42.5, 4.8, -2.5, -1.5); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; line(ctx, -3, -55, -5, -58.5);
    circle(ctx, -5.3, -59, 1.8); ctx.fillStyle = PC.teal; ctx.fill();
    ctx.restore();
    ctx.restore();
  };

  // =====================================================================
  // NPCs
  // =====================================================================
  function npcFace(ctx, x, y, t, ph, s) {
    s = s || 1;
    const blink = ((t + ph) % 3.8) < 0.13;
    ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
    if (blink) { line(ctx, x - 5 * s, y, x - 2.2 * s, y); line(ctx, x + 2.2 * s, y, x + 5 * s, y); }
    else {
      circle(ctx, x - 3.6 * s, y, 1.7 * s); ctx.fill(); circle(ctx, x + 3.6 * s, y, 1.7 * s); ctx.fill();
      ctx.fillStyle = '#ffffff'; circle(ctx, x - 3.1 * s, y - 0.6 * s, 0.6 * s); ctx.fill(); circle(ctx, x + 4.1 * s, y - 0.6 * s, 0.6 * s); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(x, y + 3 * s, 2.6 * s, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,120,0.35)'; ell(ctx, x - 6.5 * s, y + 3 * s, 2.2 * s, 1.3 * s); ctx.fill(); ell(ctx, x + 6.5 * s, y + 3 * s, 2.2 * s, 1.3 * s); ctx.fill();
  }
  function capsuleArm(ctx, x0, y0, x1, y1, col, hand) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = 7.5; line(ctx, x0, y0, x1, y1);
    ctx.strokeStyle = col; ctx.lineWidth = 4.5; line(ctx, x0, y0, x1, y1);
    circle(ctx, x1, y1, 3.1); inked(ctx, hand, 1.3);
  }
  function npcLegs(ctx, col, shoe, gap, h) {
    for (const lx of [-gap, gap]) {
      rrect(ctx, lx - 3.2, -h, 6.4, h - 2, 3); inked(ctx, col, 1.4);
      rrect(ctx, lx - 4, -5, 8.5, 5, 2.5); inked(ctx, shoe, 1.4);
    }
  }
  const NPC = {
    pilot(ctx, t) {
      const b = Math.sin(t * 2) * 0.8;
      npcLegs(ctx, '#34407a', '#7a4a2a', 3.5, 15);
      ctx.translate(0, b);
      capsuleArm(ctx, -9, -28, -12, -16 + Math.sin(t * 2) * 1, '#f08a3a', '#8a5a3a');
      rrect(ctx, -10, -33, 20, 21, 7); inked(ctx, '#ff9b4a', 1.6);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; line(ctx, 0, -31, 0, -14);
      ctx.fillStyle = PC.teal; rrect(ctx, 3, -27, 5, 4, 1); ctx.fill();
      ctx.fillStyle = '#34407a'; ctx.fillRect(-9.5, -17, 19, 3);
      capsuleArm(ctx, 9, -28, 13, -17, '#ff9b4a', '#8a5a3a');
      const wv = Math.sin(t * 4) * 3;
      ctx.fillStyle = '#3fd0c0'; ctx.beginPath(); ctx.moveTo(-7, -34); ctx.lineTo(7, -34); ctx.quadraticCurveTo(16, -33, 20 + wv * 0.5, -27 + wv);
      ctx.quadraticCurveTo(13, -29, 6, -30); ctx.lineTo(-7, -30); ctx.closePath(); inked(ctx, '#3fd0c0', 1.3);
      circle(ctx, 0, -43, 10.5); inked(ctx, '#f2c39b', 1.6);
      ctx.fillStyle = '#5a3a26'; ctx.beginPath(); ctx.arc(0, -45, 10.5, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -46, 11.5, Math.PI, TAU); ctx.closePath(); inked(ctx, '#7a5a3a', 1.5);
      rrect(ctx, -12.5, -46, 4, 9, 2); inked(ctx, '#7a5a3a', 1.2); rrect(ctx, 8.5, -46, 4, 9, 2); inked(ctx, '#7a5a3a', 1.2);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; line(ctx, -11, -51, 11, -51);
      for (const gx of [-4.6, 4.6]) { circle(ctx, gx, -51, 3.6); inked(ctx, '#8ad8ff', 1.4); ctx.fillStyle = 'rgba(255,255,255,0.7)'; circle(ctx, gx - 1, -52, 1); ctx.fill(); }
      npcFace(ctx, 0, -41, t, 0.7);
    },
    scientist(ctx, t) {
      const b = Math.sin(t * 1.8) * 0.7;
      npcLegs(ctx, '#5a6078', '#2a2a3a', 3.5, 12);
      ctx.translate(0, b);
      ctx.beginPath(); ctx.moveTo(-10, -35); ctx.lineTo(10, -35); ctx.lineTo(14, -7); ctx.quadraticCurveTo(0, -4, -14, -7); ctx.closePath(); inked(ctx, '#f4f7fb', 1.6);
      ctx.fillStyle = '#3fb8c8'; poly(ctx, [[-4, -35], [4, -35], [0, -26]]); ctx.fill();
      ctx.strokeStyle = 'rgba(30,40,70,0.35)'; ctx.lineWidth = 1.2; line(ctx, 0, -26, 0, -7); line(ctx, -4, -35, 0, -26); line(ctx, 4, -35, 0, -26);
      ctx.fillStyle = '#ff7a7a'; ctx.fillRect(6, -31, 1.6, 6);
      capsuleArm(ctx, -9, -31, -6, -20, '#f4f7fb', '#f6d2b0');
      capsuleArm(ctx, 9, -31, 6, -20, '#f4f7fb', '#f6d2b0');
      rrect(ctx, -9, -26, 18, 12, 2.5); inked(ctx, '#2a3458', 1.4);
      ctx.fillStyle = rgba('#5fe3e6', 0.6 + 0.3 * Math.sin(t * 4)); ctx.fillRect(-7, -24, 14, 8);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-6, -22 + ((t * 6) % 5), 9, 1);
      circle(ctx, 0, -46, 10.5); inked(ctx, '#f6d2b0', 1.6);
      ctx.fillStyle = '#5a5ad8';
      ctx.beginPath(); ctx.arc(0, -48, 11, Math.PI * 0.95, Math.PI * 2.05); ctx.quadraticCurveTo(4, -50, 0, -47); ctx.quadraticCurveTo(-5, -50, -11, -46); ctx.closePath(); inked(ctx, '#5a5ad8', 1.4);
      circle(ctx, 0, -60, 5); inked(ctx, '#5a5ad8', 1.4);
      ctx.fillStyle = '#ffd65a'; ctx.fillRect(-2.5, -56.5, 5, 2);
      npcFace(ctx, 0, -44, t, 1.9);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2; circle(ctx, -3.8, -44, 3.6); ctx.stroke(); circle(ctx, 3.8, -44, 3.6); ctx.stroke(); line(ctx, -0.6, -44.5, 0.6, -44.5);
    },
    robot(ctx, t) {
      const hov = Math.sin(t * 3) * 3;
      glow(ctx, 0, -4 + hov, 12 + Math.sin(t * 20) * 1.5, '#5fe3e6', 0.6);
      ctx.translate(0, hov - 6);
      const wave = Math.sin(t * 2.5) * 0.5;
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-12, -20); ctx.quadraticCurveTo(-20, -16, -18, -8); ctx.stroke();
      circle(ctx, -18, -7, 3.5); inked(ctx, PC.teal, 1.3);
      ctx.beginPath(); ctx.moveTo(12, -20); ctx.quadraticCurveTo(20, -24 - wave * 8, 20 + wave * 4, -32 - wave * 6); ctx.stroke();
      circle(ctx, 20 + wave * 4, -33 - wave * 6, 3.5); inked(ctx, PC.teal, 1.3);
      ell(ctx, 0, -16, 13, 13); inked(ctx, lin(ctx, 0, -29, 0, -3, [[0, '#f0f5fb'], [1, '#c4d2e4']]), 1.6);
      circle(ctx, 0, -15, 6.5); inked(ctx, '#2a3a66', 1.2);
      for (let i = 0; i < 3; i++) { ctx.fillStyle = Math.sin(t * 4 + i * 2) > 0 ? ['#ff8a8a', '#ffd65a', '#7dffb0'][i] : '#46507a'; circle(ctx, -3 + i * 3, -15, 1.3); ctx.fill(); }
      ctx.fillStyle = '#8a9ac0'; ctx.fillRect(-3, -31, 6, 3);
      rrect(ctx, -14, -50, 28, 21, 8); inked(ctx, '#e9eff7', 1.6);
      rrect(ctx, -10, -47, 20, 14, 5); ctx.fillStyle = '#14223f'; ctx.fill();
      const blink = (t % 3.3) < 0.14, happy = (t % 7) > 5.6;
      ctx.strokeStyle = '#5fe3e6'; ctx.fillStyle = '#5fe3e6'; ctx.lineWidth = 2;
      if (blink) { line(ctx, -6, -40, -2, -40); line(ctx, 2, -40, 6, -40); }
      else if (happy) { ctx.beginPath(); ctx.moveTo(-6.5, -39); ctx.lineTo(-4, -42); ctx.lineTo(-1.5, -39); ctx.moveTo(1.5, -39); ctx.lineTo(4, -42); ctx.lineTo(6.5, -39); ctx.stroke(); }
      else { rrect(ctx, -6, -43, 3.2, 5, 1.5); ctx.fill(); rrect(ctx, 2.8, -43, 3.2, 5, 1.5); ctx.fill(); }
      circle(ctx, -15, -40, 3); inked(ctx, PC.teal, 1.2); circle(ctx, 15, -40, 3); inked(ctx, PC.teal, 1.2);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; line(ctx, 0, -50, 0, -56);
      const on = Math.sin(t * 3) > 0;
      if (on) glow(ctx, 0, -58, 7, '#ffd65a', 0.6);
      circle(ctx, 0, -58, 2.4); inked(ctx, on ? '#ffe27a' : '#a08a3a', 1.2);
    },
    elder(ctx, t) {
      const b = Math.sin(t * 1.5) * 0.6;
      ctx.translate(0, b);
      ctx.strokeStyle = INK; ctx.lineWidth = 5; line(ctx, 16, 0, 16, -58);
      ctx.strokeStyle = '#9a6a42'; ctx.lineWidth = 3; line(ctx, 16, 0, 16, -58);
      const p = 0.5 + 0.5 * Math.sin(t * 2.4);
      glow(ctx, 16, -63, 14 + p * 5, '#7ff0e0', 0.5);
      poly(ctx, [[16, -71], [20.5, -63], [16, -56], [11.5, -63]]); inked(ctx, '#9ff8ec', 1.3);
      ctx.beginPath(); ctx.moveTo(-9, -34); ctx.lineTo(9, -34); ctx.quadraticCurveTo(13, -16, 15, 0); ctx.lineTo(-15, 0); ctx.quadraticCurveTo(-13, -16, -9, -34); ctx.closePath();
      inked(ctx, lin(ctx, 0, -34, 0, 0, [[0, '#3f6a9a'], [1, '#2c4a78']]), 1.6);
      ctx.fillStyle = '#ffd65a'; ctx.fillRect(-14.5, -4, 29, 2.5);
      for (const sp of [[-6, -18], [5, -10], [-3, -7]]) sparkle(ctx, sp[0], sp[1], 2.6, '#ffe9a0', 0.9);
      circle(ctx, 0, -42, 13); inked(ctx, '#355d8c', 1.6);
      circle(ctx, 0, -41, 9.5); inked(ctx, '#e8c4a0', 1.4);
      ctx.beginPath(); ctx.moveTo(-8, -40); ctx.quadraticCurveTo(-7, -26, 0, -21); ctx.quadraticCurveTo(7, -26, 8, -40); ctx.quadraticCurveTo(0, -35, -8, -40); ctx.closePath(); inked(ctx, '#f8f8f8', 1.3);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(-3.6, -43, 2, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(3.6, -43, 2, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ell(ctx, -4, -46.5, 3, 1.4, -0.2); ctx.fill(); ell(ctx, 4, -46.5, 3, 1.4, 0.2); ctx.fill();
      circle(ctx, 14, -28, 3.3); inked(ctx, '#e8c4a0', 1.3);
    },
    kid(ctx, t) {
      const hop = Math.abs(Math.sin(t * 3)) * 1.6;
      npcLegs(ctx, '#f2c39b', '#ff6a5a', 3, 10);
      ctx.translate(0, -hop);
      rrect(ctx, -7, -13, 14, 5, 2); inked(ctx, '#4a7ad8', 1.3);
      capsuleArm(ctx, -7, -21, -10, -13, '#ffd34d', '#f2c39b');
      rrect(ctx, -7.5, -24, 15, 12, 5); inked(ctx, '#ffd34d', 1.5);
      ctx.fillStyle = '#ff7a5a'; ctx.fillRect(-7, -20, 14, 2); ctx.fillRect(-7, -16, 14, 2);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; line(ctx, 10, -16, 13, -38);
      capsuleArm(ctx, 7, -21, 10, -16, '#ffd34d', '#f2c39b');
      const a0 = t * 5;
      for (let i = 0; i < 4; i++) {
        const a = a0 + (i * TAU) / 4;
        ctx.fillStyle = ['#ff8a8a', '#5fe3e6', '#ffd65a', '#9ad86a'][i];
        ctx.beginPath(); ctx.moveTo(13, -38); ctx.lineTo(13 + Math.cos(a) * 7, -38 + Math.sin(a) * 7); ctx.lineTo(13 + Math.cos(a + 0.9) * 4, -38 + Math.sin(a + 0.9) * 4); ctx.closePath(); ctx.fill();
      }
      circle(ctx, 13, -38, 1.4); ctx.fillStyle = INK; ctx.fill();
      circle(ctx, 0, -33, 11); inked(ctx, '#f2c39b', 1.6);
      ctx.beginPath(); ctx.arc(0, -35, 11.6, Math.PI, TAU); ctx.closePath(); inked(ctx, '#3fae6a', 1.5);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-11, -37, 22, 2.5);
      leafShape(ctx, 0, -46, 7, -2.3, 2.6, '#7ad86a'); leafShape(ctx, 0, -46, 7, -0.8, 2.6, '#9ae87a');
      ctx.strokeStyle = '#3f8a4a'; ctx.lineWidth = 1.3; line(ctx, 0, -46.5, 0, -50);
      npcFace(ctx, 0, -31, t, 2.6, 1.1);
    },
    merchant(ctx, t) {
      const b = Math.sin(t * 1.7) * 0.8;
      npcLegs(ctx, '#6a4a3a', '#3a2a22', 4.5, 10);
      ctx.translate(0, b);
      rrect(ctx, -17, -58, 34, 42, 7); inked(ctx, '#9a6a42', 1.6);
      ctx.fillStyle = '#7a5032'; ctx.fillRect(-17, -40, 34, 4);
      rrect(ctx, -15, -72, 15, 14, 2); inked(ctx, '#c89a5a', 1.4);
      ctx.strokeStyle = INK; ctx.lineWidth = 1; line(ctx, -15, -65, 0, -65);
      circle(ctx, 8, -66, 8); inked(ctx, '#5fae8a', 1.4);
      ctx.fillStyle = '#ffd65a'; ctx.fillRect(6.5, -74, 3, 4);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2; line(ctx, 15, -56, 19, -50);
      glow(ctx, 19, -46, 9, '#ffe27a', 0.5 + 0.2 * Math.sin(t * 3));
      rrect(ctx, 16.5, -50, 5, 7, 2); inked(ctx, '#ffe27a', 1.1);
      ell(ctx, 0, -22, 14, 15); inked(ctx, '#c86a4a', 1.6);
      ctx.beginPath(); ctx.moveTo(-8, -28); ctx.lineTo(8, -28); ctx.lineTo(10, -10); ctx.quadraticCurveTo(0, -7, -10, -10); ctx.closePath(); inked(ctx, '#efe0b8', 1.3);
      circle(ctx, 0, -18, 3.2); inked(ctx, '#ffd65a', 1.1);
      ctx.fillStyle = '#b08a2a'; ctx.fillRect(-0.6, -20, 1.2, 4);
      const wave = Math.sin(t * 3) * 0.35;
      capsuleArm(ctx, -12, -28, -6, -18, '#c86a4a', '#f0c090');
      capsuleArm(ctx, 12, -28, 18 + wave * 4, -38 - wave * 4, '#c86a4a', '#f0c090');
      circle(ctx, 0, -42, 10); inked(ctx, '#f0c090', 1.6);
      ctx.fillStyle = '#6a4a3a';
      ctx.beginPath(); ctx.moveTo(0, -38); ctx.quadraticCurveTo(-5, -40, -8, -36); ctx.quadraticCurveTo(-4, -37, 0, -36.5); ctx.quadraticCurveTo(4, -37, 8, -36); ctx.quadraticCurveTo(5, -40, 0, -38); ctx.fill();
      const blink = ((t + 0.4) % 3.6) < 0.13;
      ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
      if (blink) { line(ctx, -5, -43, -2, -43); line(ctx, 2, -43, 5, -43); } else { circle(ctx, -3.6, -43, 1.6); ctx.fill(); circle(ctx, 3.6, -43, 1.6); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,120,120,0.35)'; ell(ctx, -6.5, -39.5, 2, 1.2); ctx.fill(); ell(ctx, 6.5, -39.5, 2, 1.2); ctx.fill();
      rrect(ctx, -9, -60, 18, 11, 4); inked(ctx, '#5a7a4a', 1.5);
      ctx.fillStyle = '#ffd65a'; ctx.fillRect(-9, -53, 18, 2.5);
      ell(ctx, 0, -50, 18, 4); inked(ctx, '#5a7a4a', 1.5);
    },
  };
  G.drawNPC = function (ctx, kind, x, y, t) {
    if (t == null) t = G.t;
    const fn = NPC[kind] || NPC.pilot;
    ctx.save();
    ctx.translate(x, y);
    softShadow(ctx, 0, 0, kind === 'kid' ? 11 : 15, 4.5, 0.26);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    fn(ctx, t);
    ctx.restore();
  };

  // =====================================================================
  // ores
  // =====================================================================
  const ORE = {
    ore_moss: { col: '#5fd06b', dark: '#2f8a45', light: '#c8ffb0', glow: '#9cff8a' },
    ore_tide: { col: '#4ab0f0', dark: '#1f5aa8', light: '#d8f4ff', glow: '#8ad8ff' },
    ore_flame: { col: '#ff7a3a', dark: '#5a2a26', light: '#ffe07a', glow: '#ffa050' },
    ore_bolt: { col: '#ffd53a', dark: '#b08a10', light: '#fff8c0', glow: '#fff07a' },
    ore_rock: { col: '#c8955a', dark: '#6a4a30', light: '#ffd890', glow: '#ffc070' },
    ore_gale: { col: '#7fe0cf', dark: '#2f9a8f', light: '#e8fffa', glow: '#b0fff0' },
    ore_star: { col: '#b48cf0', dark: '#5a3aa8', light: '#f4e8ff', glow: '#d8b8ff' },
    ore_frost: { col: '#7fcdf2', dark: '#2f6fb0', light: '#f2fcff', glow: '#bfefff' },
    ore_brawl: { col: '#d9624c', dark: '#5c2228', light: '#ffd9a0', glow: '#ff9a6a' },
    ore_venom: { col: '#a8d83a', dark: '#5a2a5c', light: '#f2ffc0', glow: '#c8f05a' },
    ore_gear: { col: '#d8a050', dark: '#4a525e', light: '#fff0c8', glow: '#6fe8d8' },
    ore_shade: { col: '#5a4c88', dark: '#120e20', light: '#f6ecc4', glow: '#cbbcf0' },
    ore_chime: { col: '#f0a0b0', dark: '#a85a5c', light: '#fff4dc', glow: '#ffc8c0' },
  };
  function gem(ctx, x, y, h, w, ang, d) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    poly(ctx, [[-w / 2, 0], [-w / 2, -h * 0.72], [0, -h], [w / 2, -h * 0.72], [w / 2, 0]]);
    inked(ctx, lin(ctx, -w / 2, 0, w / 2, 0, [[0, d.light], [0.45, d.col], [1, d.dark]]), 1.3);
    ctx.strokeStyle = rgba('#ffffff', 0.6); ctx.lineWidth = 1; line(ctx, 0, -h, 0, -h * 0.1);
    ctx.restore();
  }
  G.drawOre = function (ctx, item, x, y, t) {
    if (t == null) t = G.t;
    const d = ORE[item] || { col: '#b8c0d0', dark: '#6a7088', light: '#ffffff', glow: '#e0e8ff' };
    const ph = x * 0.037 + y * 0.011, pulse = 0.5 + 0.5 * Math.sin(t * 3 + ph);
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    softShadow(ctx, 0, 0, 13, 4, 0.25);
    glow(ctx, 0, -12, 24, d.glow, 0.2 + 0.18 * pulse);
    switch (item) {
      case 'ore_moss':
        leafShape(ctx, -3, -1, 13, -2.8, 4, '#4aa24f', '#86d562');
        gem(ctx, -6, 0, 17, 8, -0.4, d); gem(ctx, 7, 0, 15, 7, 0.45, d); gem(ctx, 0, 1, 26, 10, 0, d);
        break;
      case 'ore_tide': {
        ctx.beginPath(); ctx.moveTo(-12, -2); ctx.quadraticCurveTo(0, 6, 12, -2); ctx.quadraticCurveTo(0, -10, -12, -2); ctx.closePath(); inked(ctx, '#ffd8e0', 1.3);
        ctx.strokeStyle = 'rgba(200,120,140,0.5)'; ctx.lineWidth = 1; for (let i = -2; i <= 2; i++) line(ctx, i * 4, 2, i * 5, -5);
        const by = -11 + Math.sin(t * 2 + ph) * 1.5;
        circle(ctx, 0, by, 8); inked(ctx, rad(ctx, -3, by - 3, 0.5, 0, by, 8, [[0, '#ffffff'], [0.4, d.light], [1, d.col]]), 1.3);
        ctx.fillStyle = '#ffffff'; circle(ctx, -2.6, by - 2.8, 1.8); ctx.fill();
        break;
      }
      case 'ore_flame': {
        ctx.beginPath(); ctx.moveTo(-13, 0); ctx.quadraticCurveTo(-15, -14, -4, -19); ctx.quadraticCurveTo(8, -22, 13, -10); ctx.quadraticCurveTo(15, -1, 10, 0); ctx.closePath();
        inked(ctx, lin(ctx, 0, -20, 0, 0, [[0, '#6a3430'], [1, '#3a1e1e']]), 1.4);
        glow(ctx, 0, -9, 10 + pulse * 3, d.light, 0.6);
        ctx.strokeStyle = rgba(d.light, 0.7 + 0.3 * pulse); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-9, -6); ctx.lineTo(-3, -10); ctx.lineTo(-5, -15); ctx.moveTo(-3, -10); ctx.lineTo(4, -8); ctx.lineTo(8, -13); ctx.moveTo(4, -8); ctx.lineTo(6, -3); ctx.stroke();
        break;
      }
      case 'ore_bolt': {
        gem(ctx, -5, 0, 20, 9, -0.3, d); gem(ctx, 5, 1, 24, 10, 0.2, d);
        if (Math.sin(t * 9 + ph) > 0.3) {
          ctx.strokeStyle = '#fffbe0'; ctx.lineWidth = 1.6;
          const ox = Math.sin(t * 13) * 3;
          ctx.beginPath(); ctx.moveTo(-12 + ox, -20); ctx.lineTo(-8 + ox, -16); ctx.lineTo(-11 + ox, -13); ctx.lineTo(-6 + ox, -9); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(12, -26); ctx.lineTo(9, -22); ctx.lineTo(12, -19); ctx.stroke();
        }
        break;
      }
      case 'ore_rock': {
        ctx.beginPath(); ctx.moveTo(-13, 0); ctx.quadraticCurveTo(-15, -12, -8, -17); ctx.lineTo(9, -17); ctx.quadraticCurveTo(15, -12, 13, 0); ctx.closePath();
        inked(ctx, d.dark, 1.4);
        ctx.save(); ctx.clip();
        const bands = ['#8a6440', '#a87a4e', '#6a4a30', '#c8955a'];
        for (let i = 0; i < 5; i++) { ctx.fillStyle = bands[i % 4]; ctx.fillRect(-16, -14 + i * 3.4, 32, 3.4); }
        ctx.restore();
        ell(ctx, 0, -17, 9, 3.5); inked(ctx, '#ffcf7a', 1.2);
        for (let i = -1; i <= 1; i++) { poly(ctx, [[i * 4 - 1.6, -17], [i * 4, -21 - (i === 0 ? 2 : 0)], [i * 4 + 1.6, -17]]); ctx.fillStyle = d.light; ctx.fill(); }
        break;
      }
      case 'ore_gale': {
        const fy = -6 + Math.sin(t * 2.2 + ph) * 3;
        ctx.save(); ctx.translate(0, fy); ctx.rotate(-0.5 + Math.sin(t * 1.6 + ph) * 0.12);
        ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(-9, -6, 0, -24); ctx.quadraticCurveTo(9, -6, 0, 8); ctx.closePath();
        inked(ctx, lin(ctx, -8, 0, 8, 0, [[0, d.light], [0.5, d.col], [1, d.dark]]), 1.3);
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1; line(ctx, 0, 10, 0, -20);
        for (let i = 0; i < 4; i++) { const yy = 2 - i * 5; line(ctx, 0, yy, -5, yy - 3); line(ctx, 0, yy, 5, yy - 3); }
        ctx.restore();
        ctx.strokeStyle = rgba('#ffffff', 0.5); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(10, -14, 4, Math.PI * 0.6 + t * 2, Math.PI * 1.8 + t * 2); ctx.stroke();
        break;
      }
      case 'ore_star': {
        const fy = -14 + Math.sin(t * 2 + ph) * 3, rot = t * 0.6;
        starPath(ctx, 0, fy, 12, 5.5, 5, rot);
        inked(ctx, rad(ctx, -3, fy - 3, 0.5, 0, fy, 12, [[0, '#ffffff'], [0.4, d.light], [1, d.col]]), 1.4);
        starPath(ctx, 0, fy, 5, 2.4, 5, rot); ctx.fillStyle = '#ffffff'; ctx.fill();
        for (let i = 0; i < 3; i++) { const a = t * 1.8 + (i * TAU) / 3; ctx.fillStyle = rgba(d.light, 0.9); circle(ctx, Math.cos(a) * 15, fy + Math.sin(a) * 5, 1.4); ctx.fill(); }
        break;
      }
      case 'ore_frost': { // a six-armed frost crystal standing on a rime crust, cold mist creeping off it
        ell(ctx, 0, -1, 14, 4.5); inked(ctx, lin(ctx, 0, -6, 0, 4, [[0, '#ffffff'], [1, '#9fcfe6']]), 1.2);
        const cy = -15;
        ctx.save(); ctx.translate(0, cy); ctx.rotate(Math.sin(t * 0.8 + ph) * 0.08);
        for (let i = 0; i < 6; i++) {
          ctx.save(); ctx.rotate((i * TAU) / 6);
          poly(ctx, [[-2.1, 0], [-2.6, -8], [0, -13.5], [2.6, -8], [2.1, 0]]); inked(ctx, i % 2 ? d.col : d.light, 1.1);
          ctx.strokeStyle = d.dark; ctx.lineWidth = 1.2; line(ctx, 0, -6, -4, -9.5); line(ctx, 0, -6, 4, -9.5);
          ctx.restore();
        }
        poly(ctx, [[-4, -2.3], [0, -4.6], [4, -2.3], [4, 2.3], [0, 4.6], [-4, 2.3]]); inked(ctx, '#ffffff', 1.1);
        ctx.restore();
        for (let i = 0; i < 3; i++) { const k = (t * 0.25 + i / 3 + ph) % 1; ctx.fillStyle = rgba('#e8faff', 0.35 * Math.sin(k * Math.PI)); ell(ctx, (i - 1) * 9 + k * 6, -1 - k * 3, 7 + k * 5, 2.4); ctx.fill(); }
        break;
      }
      case 'ore_brawl': { // a whetstone slab split by one glowing edge; the edge throws sparks
        ctx.save(); ctx.rotate(-0.1);
        poly(ctx, [[-13, 0], [-15, -9], [-7, -16], [-1, -14], [-3, 0]]); inked(ctx, lin(ctx, -14, -16, 0, 0, [[0, '#a8646a'], [1, d.dark]]), 1.4);
        poly(ctx, [[1, 0], [3, -17], [9, -24], [14, -11], [12, 0]]); inked(ctx, lin(ctx, 2, -24, 13, 0, [[0, '#c9807a'], [1, '#6e2a30']]), 1.4);
        ctx.strokeStyle = 'rgba(40,12,20,0.55)'; ctx.lineWidth = 1; for (let i = 0; i < 3; i++) { line(ctx, -12 + i * 1.5, -5 - i * 3, -4, -4 - i * 3); line(ctx, 4 + i, -5 - i * 5, 12 - i * 0.6, -4 - i * 5); }
        ctx.restore();
        glow(ctx, 0, -9, 9 + pulse * 3, d.glow, 0.7);
        poly(ctx, [[-2.4, 1], [-0.8, -14], [2.6, -19], [1.4, -6], [2, 1]]); inked(ctx, lin(ctx, 0, -19, 0, 1, [[0, '#fffbe0'], [1, '#ff8a3c']]), 1);
        for (let i = 0; i < 4; i++) { const k = (t * 1.1 + i / 4 + ph) % 1; ctx.fillStyle = rgba('#ffe08a', 1 - k); circle(ctx, 1 + Math.sin(i * 2.4 + ph * 5) * 15 * k, -16 - k * 14 + k * k * 12, 1.5 * (1 - k) + 0.4); ctx.fill(); }
        break;
      }
      case 'ore_venom': { // a bead of swamp resin on a dark husk; the bubble inside drifts about like a pupil
        ctx.beginPath(); ctx.moveTo(-14, 0); ctx.quadraticCurveTo(-12, -9, -5, -7); ctx.quadraticCurveTo(4, -11, 13, -3); ctx.lineTo(12, 1); ctx.quadraticCurveTo(0, 5, -14, 0); ctx.closePath(); inked(ctx, d.dark, 1.3);
        const w = 1 + Math.sin(t * 2 + ph) * 0.04; ctx.beginPath(); ctx.moveTo(-10, -5); ctx.bezierCurveTo(-13, -18 * w, -3, -20 * w, 1, -25 * w); ctx.bezierCurveTo(4, -19 * w, 13, -16 * w, 10, -5); ctx.quadraticCurveTo(0, 0, -10, -5); ctx.closePath();
        inked(ctx, lin(ctx, -8, -24, 8, 0, [[0, d.light], [0.5, d.col], [1, '#5f8a24']]), 1.3);
        const bx = Math.sin(t * 0.9 + ph) * 3.5; circle(ctx, bx, -11, 4.2); ctx.fillStyle = 'rgba(70,24,70,0.7)'; ctx.fill(); circle(ctx, bx + 1.2, -12.4, 1.4); ctx.fillStyle = '#ffffff'; ctx.fill();
        break;
      }
      case 'ore_gear': { // a bent toothed ingot that keeps springing back into shape
        const q = Math.max(0, Math.sin(t * 1.4 + ph)), k = 1 - 0.22 * q * q;
        poly(ctx, [[-14, 1], [-10, -5], [10, -5], [14, 1]]); inked(ctx, d.dark, 1.3);
        ctx.save(); ctx.translate(0, -5 - 9 * k); ctx.scale(1 / Math.sqrt(k), k); ctx.rotate(t * 0.25);
        ctx.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 4 < 2 ? 11.5 : 8.5, a = (i / 16) * TAU; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); inked(ctx, lin(ctx, -9, -9, 9, 9, [[0, d.light], [0.45, d.col], [1, '#7a4a24']]), 1.4);
        circle(ctx, 0, 0, 4); inked(ctx, '#2a3038', 1.1); circle(ctx, 0, 0, 2.2); ctx.fillStyle = rgba('#6fe8d8', 0.6 + 0.4 * pulse); ctx.fill(); ctx.restore();
        break;
      }
      case 'ore_shade': { // a dark disc with a bite out of it, a hairline of pale light around the wound
        ell(ctx, 0, -1, 12, 3.6); inked(ctx, d.dark, 1.2); const cy = -14 + Math.sin(t * 1.5 + ph) * 1.6;
        ctx.save(); ctx.translate(0, cy); ctx.rotate(-0.3); ctx.beginPath(); ctx.arc(0, 0, 11.5, 0.62, TAU - 0.62); ctx.arc(10.5, 0, 6.8, -1.9, 1.9, true); ctx.closePath(); inked(ctx, lin(ctx, -10, -10, 8, 10, [[0, '#8f80c0'], [0.5, d.col], [1, d.dark]]), 1.4);
        ctx.strokeStyle = rgba(d.light, 0.65 + 0.35 * pulse); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(10.5, 0, 6.8, -1.9, 1.9, true); ctx.stroke(); ctx.restore();
        for (let i = 0; i < 4; i++) { const q = (t * 0.5 + i / 4) % 1; ctx.fillStyle = rgba('#1a142c', 0.7 * (1 - q)); circle(ctx, 9 + q * 7, cy - 4 + i * 2.4 - q * 6, 1.8 * (1 - q) + 0.4); ctx.fill(); }
        break;
      }
      case 'ore_chime': { // a rose of fused sand, petals humming, a ring of sound around it now and then
        ell(ctx, 0, -1, 14, 4); inked(ctx, '#e8b890', 1.2); const sh = Math.sin(t * 26 + ph) * 0.5 * pulse;
        [[-8, -6, 7, -0.7], [8, -6, 7, 0.7], [-4, -11, 8, -0.28], [5, -11, 8, 0.32], [0, -13, 9, 0]].forEach(([x, y, w, a], i) => { ctx.save(); ctx.translate(x + sh, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(-w, 0, 0, -11); ctx.quadraticCurveTo(w, 0, 0, 8); ctx.closePath(); inked(ctx, lin(ctx, -5, -8, 5, 8, [[0, d.light], [0.5, i % 2 ? '#f4c090' : d.col], [1, d.dark]]), 1.2); ctx.restore(); });
        const q = (t * 0.45 + ph) % 1; ctx.strokeStyle = rgba('#fff0d8', 0.8 * (1 - q)); ctx.lineWidth = 1.5; ell(ctx, 0, -12, 9 + q * 13, 5 + q * 8); ctx.stroke();
        break;
      }
      default:
        gem(ctx, -4, 0, 16, 8, -0.3, d); gem(ctx, 4, 0, 20, 9, 0.25, d);
    }
    for (let i = 0; i < 3; i++) {
      const raw = t * 0.9 + i / 3 + ph, k = raw % 1, a = Math.sin(k * Math.PI);
      const ang = i * 2.1 + Math.floor(raw) * 1.7, sx = Math.cos(ang) * 13, sy = -14 + Math.sin(ang) * 11;
      sparkle(ctx, sx, sy, 1.5 + 4 * a, '#ffffff', a);
    }
    ctx.restore();
  };

  G.drawOreBase = G.drawOre; // js/scene_art_space.js routes the outer-ring ores here (js/scene_art_props.js repaints the other seven)

  // =====================================================================
  // portal
  // =====================================================================
  G.drawPortal = function (ctx, x, y, t, label) {
    if (t == null) t = G.t;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.5), cy = y - 42, rx = 26, ry = 38;
    ctx.save();
    ctx.fillStyle = radC(ctx, x, y, 52, [[0, 'rgba(127,240,224,0.5)'], [1, 'rgba(127,240,224,0)']]);
    ell(ctx, x, y, 52, 15); ctx.fill();
    ell(ctx, x, y, 30, 9); ctx.fillStyle = '#2b3a66'; ctx.fill(); ctx.strokeStyle = '#7ff0e0'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = rgba('#ffe27a', 0.6 + 0.4 * pulse);
    for (let i = 0; i < 6; i++) { const a = t * 1.2 + (i * TAU) / 6; circle(ctx, x + Math.cos(a) * 24, y + Math.sin(a) * 7, 1.8); ctx.fill(); }
    ctx.fillStyle = rad(ctx, x, cy, 2, x, cy, ry, [[0, 'rgba(255,255,240,0.9)'], [0.35, rgba('#7ff0e0', 0.55 + 0.2 * pulse)], [1, 'rgba(60,120,220,0.15)']]);
    ell(ctx, x, cy, rx, ry); ctx.fill();
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const k = 0.35 + i * 0.22, a0 = t * (2 + i * 0.6) + i * 2.1;
      ctx.strokeStyle = rgba('#ffffff', 0.55 - i * 0.12); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, cy, rx * k, ry * k, 0, a0, a0 + 1.7); ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, 0, 0, TAU);
    ctx.strokeStyle = rgba('#7ff0e0', 0.25 + 0.15 * pulse); ctx.lineWidth = 12; ctx.stroke();
    ctx.strokeStyle = lin(ctx, x, cy - ry, x, cy + ry, [[0, '#ffe27a'], [0.5, '#7ff0e0'], [1, '#4ab0f0']]); ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const k = (t * 0.6 + i / 8) % 1, px = x + Math.sin(i * 2.3 + t) * 20, py = y - k * 86;
      ctx.fillStyle = rgba(i % 2 ? '#ffe27a' : '#bffff4', Math.sin(k * Math.PI) * 0.9); circle(ctx, px, py, 1.8); ctx.fill();
    }
    ctx.restore();
    if (label) pill(ctx, String(label), x, y - 98);
  };

  // =====================================================================
  // planet icons
  // =====================================================================
  const PLANETS = {
    verda: { base: '#5fbf68', dark: '#1f5a3a', atmo: '#bfffb0', spin: 0.12, kind: 'land', c1: '#3c9650', c2: '#9ad870' },
    marea: { base: '#3c96e0', dark: '#173f80', atmo: '#a8e6ff', spin: 0.1, kind: 'isles', c1: '#f4dfa4', c2: '#6cc47a' },
    pyra: { base: '#d6582c', dark: '#4a1818', atmo: '#ffa062', spin: 0.08, kind: 'lava', c1: '#5a2626', c2: '#ffc24a' },
    volta: { base: '#6656c4', dark: '#201a58', atmo: '#f6e47a', spin: 0.22, kind: 'bands', bands: ['#5848b6', '#8a7ee6', '#f2d45a', '#4a3ca2', '#b0a4f4', '#6a5ad0', '#f6e48a'] },
    terron: { base: '#b38a5a', dark: '#4a3020', atmo: '#f0d2a2', spin: 0.07, kind: 'craters', c1: '#8a6440', c2: '#dcb47c' },
    aeris: { base: '#8ed8ca', dark: '#2f6a70', atmo: '#dafff8', spin: 0.28, kind: 'clouds', ring: '#e8fff8' },
    nebula: { base: '#5a3aa6', dark: '#160c40', atmo: '#e0c8ff', spin: 0.16, kind: 'stars', c1: '#8a5ad8', c2: '#ff9ad8', ring: '#d8b8ff' },
  };
  const planetFeat = {};
  function featuresOf(id) {
    if (planetFeat[id]) return planetFeat[id];
    const R = makeRng(hashStr('planet_' + id));
    const f = [], clouds = [];
    for (let i = 0; i < 12; i++) f.push({ lam: R.range(0, TAU), phi: R.range(-1.05, 1.05), s: R.range(0.14, 0.34), k: R() });
    for (let i = 0; i < 7; i++) clouds.push({ lam: R.range(0, TAU), phi: R.range(-1.1, 1.1), s: R.range(0.2, 0.42) });
    return (planetFeat[id] = { f, clouds });
  }
  function proj(lam, phi, rot) {
    const l = lam - rot, cp = Math.cos(phi);
    return { x: Math.sin(l) * cp, y: -Math.sin(phi), z: Math.cos(l) * cp, fx: Math.max(0.15, Math.cos(l)), fy: Math.max(0.2, cp) };
  }
  function ringHalf(ctx, x, y, r, col, back) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.3);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.7, r * 0.42, 0, back ? Math.PI : 0, back ? TAU : Math.PI);
    ctx.strokeStyle = rgba(col, back ? 0.45 : 0.85); ctx.lineWidth = Math.max(1.5, r * 0.14); ctx.stroke();
    ctx.strokeStyle = rgba('#ffffff', back ? 0.15 : 0.4); ctx.lineWidth = Math.max(0.8, r * 0.04); ctx.stroke();
    ctx.restore();
  }
  G.drawPlanetIcon = function (ctx, planetId, x, y, r, t) {
    if (t == null) t = G.t;
    r = Math.max(2, r || 30);
    const P = PLANETS[planetId] || { base: '#8a90a8', dark: '#3a3f56', atmo: '#d0d8f0', spin: 0.1, kind: 'craters', c1: '#6a7088', c2: '#b0b8d0' };
    const F = featuresOf(PLANETS[planetId] ? planetId : 'unknown');
    const rot = t * P.spin;
    ctx.save();
    ctx.fillStyle = rad(ctx, x, y, r * 0.9, x, y, r * 1.5, [[0, rgba(P.atmo, 0.45)], [1, rgba(P.atmo, 0)]]);
    circle(ctx, x, y, r * 1.5); ctx.fill();
    if (P.ring) ringHalf(ctx, x, y, r, P.ring, true);
    circle(ctx, x, y, r); ctx.fillStyle = P.base; ctx.fill();
    ctx.save(); circle(ctx, x, y, r); ctx.clip();
    const each = (list, fn) => { for (const f of list) { const p = proj(f.lam, f.phi, rot); if (p.z > -0.05) fn(f, p, x + p.x * r, y + p.y * r); } };
    switch (P.kind) {
      case 'land':
        each(F.f, (f, p, px, py) => { ctx.fillStyle = f.k < 0.55 ? P.c1 : P.c2; ell(ctx, px, py, f.s * r * p.fx, f.s * r * 0.7 * p.fy, f.k); ctx.fill(); });
        each(F.clouds, (f, p, px, py) => { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ell(ctx, px, py, f.s * r * p.fx * 1.2, f.s * r * 0.22 * p.fy); ctx.fill(); });
        break;
      case 'isles':
        each(F.f, (f, p, px, py) => {
          const s = f.s * 0.6;
          ctx.fillStyle = P.c1; ell(ctx, px, py, s * r * p.fx, s * r * 0.7 * p.fy, f.k); ctx.fill();
          ctx.fillStyle = P.c2; ell(ctx, px, py, s * r * 0.55 * p.fx, s * r * 0.4 * p.fy, f.k); ctx.fill();
        });
        each(F.clouds, (f, p, px, py) => { ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = Math.max(1, r * 0.04); ctx.beginPath(); ctx.ellipse(px, py, f.s * r * p.fx, f.s * r * 0.4 * p.fy, 0, 0.3, 2.6); ctx.stroke(); });
        break;
      case 'lava': {
        const vis = [];
        each(F.f, (f, p, px, py) => { ctx.fillStyle = P.c1; ell(ctx, px, py, f.s * r * 1.2 * p.fx, f.s * r * 0.9 * p.fy, f.k * 3); ctx.fill(); vis.push([px, py]); });
        ctx.strokeStyle = rgba(P.c2, 0.75 + 0.25 * Math.sin(t * 2)); ctx.lineWidth = Math.max(1, r * 0.045); ctx.lineCap = 'round';
        for (let i = 0; i + 1 < vis.length; i += 2) { ctx.beginPath(); ctx.moveTo(vis[i][0], vis[i][1]); ctx.quadraticCurveTo((vis[i][0] + vis[i + 1][0]) / 2 + r * 0.1, (vis[i][1] + vis[i + 1][1]) / 2, vis[i + 1][0], vis[i + 1][1]); ctx.stroke(); }
        for (const v of vis) glow(ctx, v[0], v[1], r * 0.14, P.c2, 0.6);
        break;
      }
      case 'bands': {
        const n = P.bands.length, bh = (2 * r) / n;
        for (let i = 0; i < n; i++) {
          const y0 = y - r + i * bh;
          ctx.fillStyle = P.bands[i]; ctx.beginPath(); ctx.moveTo(x - r, y0 + bh + 1);
          for (let k = 0; k <= 8; k++) ctx.lineTo(x - r + (k / 8) * 2 * r, y0 + Math.sin(k * 0.9 + rot * 4 + i) * bh * 0.18);
          ctx.lineTo(x + r, y0 + bh + 1); ctx.closePath(); ctx.fill();
        }
        const p = proj(F.f[0].lam, 0.35, rot);
        if (p.z > 0) { ctx.fillStyle = '#fff2b0'; ell(ctx, x + p.x * r, y + p.y * r, r * 0.22 * p.fx, r * 0.12); ctx.fill(); ctx.strokeStyle = '#e0b040'; ctx.lineWidth = Math.max(1, r * 0.03); ctx.stroke(); }
        if (Math.sin(t * 6.3) > 0.9) {
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, r * 0.04);
          ctx.beginPath(); ctx.moveTo(x - r * 0.2, y - r * 0.3); ctx.lineTo(x, y - r * 0.1); ctx.lineTo(x - r * 0.1, y); ctx.lineTo(x + r * 0.12, y + r * 0.22); ctx.stroke();
        }
        break;
      }
      case 'craters':
        for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? rgba(P.c2, 0.25) : rgba(P.c1, 0.25); ctx.fillRect(x - r, y - r * 0.8 + i * r * 0.45, 2 * r, r * 0.18); }
        each(F.f, (f, p, px, py) => {
          const rx = f.s * r * 0.6 * p.fx, ry = f.s * r * 0.6 * p.fy;
          ctx.fillStyle = P.c2; ell(ctx, px - rx * 0.15, py - ry * 0.15, rx * 1.1, ry * 1.1); ctx.fill();
          ctx.fillStyle = P.c1; ell(ctx, px, py, rx, ry); ctx.fill();
        });
        break;
      case 'clouds':
        for (let i = 0; i < 6; i++) {
          const yy = y - r + (i + 0.5) * (r / 3), wv = Math.sin(rot * 3 + i) * r * 0.1;
          ctx.fillStyle = ['rgba(255,255,255,0.55)', 'rgba(120,200,190,0.45)'][i % 2];
          ell(ctx, x + wv, yy, r * 1.1, r * 0.08); ctx.fill();
        }
        each(F.clouds, (f, p, px, py) => { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ell(ctx, px, py, f.s * r * 1.3 * p.fx, f.s * r * 0.18 * p.fy); ctx.fill(); });
        break;
      case 'stars':
        ctx.fillStyle = rad(ctx, x + r * 0.2, y + r * 0.1, 0, x, y, r, [[0, rgba(P.c2, 0.45)], [0.6, rgba(P.c1, 0.35)], [1, rgba(P.c1, 0)]]);
        ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
        ctx.strokeStyle = rgba(P.c2, 0.45); ctx.lineWidth = Math.max(1, r * 0.05);
        ctx.beginPath(); ctx.arc(x, y, r * 0.55, rot * 2, rot * 2 + 2.2); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, r * 0.8, rot * 2 + 3, rot * 2 + 4.6); ctx.stroke();
        each(F.f, (f, p, px, py) => sparkle(ctx, px, py, r * 0.1 * (0.6 + 0.4 * Math.sin(t * 3 + f.lam * 5)), '#ffffff', 0.5 + 0.5 * p.z));
        break;
    }
    ctx.fillStyle = rad(ctx, x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.02, [[0, 'rgba(255,255,255,0.3)'], [0.45, 'rgba(255,255,255,0)'], [0.78, rgba(P.dark, 0.3)], [1, rgba(P.dark, 0.78)]]);
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.restore();
    circle(ctx, x, y, r); ctx.strokeStyle = rgba(P.atmo, 0.75); ctx.lineWidth = Math.max(1, r * 0.05); ctx.stroke();
    if (P.ring) ringHalf(ctx, x, y, r, P.ring, false);
    ctx.restore();
  };

  // =====================================================================
  // the 萤火号 (firefly-shaped research ship), facing right
  // =====================================================================
  G.drawShip = function (ctx, x, y, scale, t) {
    if (t == null) t = G.t;
    const s = scale || 1, pulse = 0.75 + 0.25 * Math.sin(t * 3);
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 2) * 2 * s);
    ctx.scale(s, s);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    glow(ctx, -50, 6, 52 + 14 * pulse, '#e9ff7a', 0.45);
    for (const dy of [-6, 10]) {
      const fl = 14 + Math.sin(t * 30 + dy) * 4;
      ctx.fillStyle = rgba('#7ff0e0', 0.7); poly(ctx, [[-74, dy - 4], [-74 - fl, dy], [-74, dy + 4]]); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; poly(ctx, [[-74, dy - 2], [-74 - fl * 0.5, dy], [-74, dy + 2]]); ctx.fill();
    }
    const flap = Math.sin(t * 9) * 0.16;
    const wing = (ax, ay, ang, len, wd, a) => {
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
      ell(ctx, -len / 2, 0, len / 2, wd); ctx.fillStyle = 'rgba(170,240,255,' + a + ')'; ctx.fill();
      ctx.strokeStyle = 'rgba(225,255,255,0.85)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.strokeStyle = 'rgba(225,255,255,0.45)'; ctx.lineWidth = 1;
      line(ctx, -4, 0, -len + 6, 0); line(ctx, -len * 0.3, 0, -len * 0.6, -wd * 0.7); line(ctx, -len * 0.5, 0, -len * 0.8, wd * 0.6);
      ctx.restore();
    };
    wing(8, -16, -0.55 - flap, 64, 13, 0.25);
    // tail lamp
    ell(ctx, -48, 6, 32, 21);
    ctx.fillStyle = rad(ctx, -52, 2, 2, -48, 6, 32, [[0, '#fdffe0'], [0.5, '#e8ff7a'], [1, '#a8d040']]); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(90,120,30,0.45)'; ctx.lineWidth = 1.6;
    for (const k of [-60, -48, -36]) { ctx.beginPath(); ctx.ellipse(k, 6, 5, 19 - Math.abs(k + 48) * 0.3, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ell(ctx, -54, -6, 10, 4, -0.2); ctx.fill();
    // hull
    ell(ctx, 12, 0, 38, 22);
    ctx.fillStyle = lin(ctx, 0, -22, 0, 22, [[0, '#4a86c0'], [0.55, '#2c5890'], [1, '#1e3a6a']]); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); ell(ctx, 12, 0, 38, 22); ctx.clip();
    ctx.fillStyle = '#3fd0c0'; ctx.fillRect(-30, 4, 90, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ell(ctx, 8, -12, 28, 6); ctx.fill();
    ctx.restore();
    for (let i = 0; i < 3; i++) { circle(ctx, -6 + i * 13, -3, 3.2); ctx.fillStyle = '#ffe9a0'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    for (const lx of [-2, 14, 30]) { line(ctx, lx, 20, lx - 4, 28); line(ctx, lx - 8, 28, lx, 28); }
    // head + canopy
    circle(ctx, 50, -1, 17);
    ctx.fillStyle = lin(ctx, 0, -18, 0, 16, [[0, '#3c72aa'], [1, '#1e3a6a']]); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    ell(ctx, 55, -7, 12, 9);
    ctx.fillStyle = lin(ctx, 45, -16, 65, 2, [[0, '#d8fffb'], [0.4, '#6fe8e8'], [1, '#2a8ab0']]); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(54, -8, 6.5, -2.6, -1.6); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    for (const [ex, ey] of [[84, -36], [74, -42]]) {
      ctx.beginPath(); ctx.moveTo(58, -15); ctx.quadraticCurveTo(66, -36, ex, ey); ctx.stroke();
      glow(ctx, ex, ey, 9, '#ffe27a', 0.6 + 0.3 * Math.sin(t * 4 + ex));
      ctx.fillStyle = '#fff3a0'; circle(ctx, ex, ey, 2.6); ctx.fill();
    }
    wing(6, -14, -0.3 + flap, 70, 14, 0.35);
    ctx.restore();
  };

  // =====================================================================
  // fx: particles + floating text
  // =====================================================================
  const fxParts = [], fxTexts = [];
  G.fx = {
    burst(x, y, color, n) {
      color = color || '#ffe27a'; n = n == null ? 12 : n;
      for (let i = 0; i < n && fxParts.length < 700; i++) {
        const a = Math.random() * TAU, sp = 60 + Math.random() * 170;
        fxParts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0, max: 0.45 + Math.random() * 0.5, r: 2 + Math.random() * 3, color, star: Math.random() < 0.35, rot: Math.random() * TAU });
      }
    },
    text(x, y, str, color) {
      fxTexts.push({ x, y, str: String(str), color: color || '#ffffff', life: 0, max: 1.2 });
      if (fxTexts.length > 40) fxTexts.shift();
    },
    update(dt) {
      dt = Math.min(0.1, dt || 0);
      for (let i = fxParts.length - 1; i >= 0; i--) {
        const p = fxParts[i];
        p.life += dt;
        if (p.life >= p.max) { fxParts.splice(i, 1); continue; }
        const drag = Math.max(0, 1 - 2.4 * dt);
        p.vx *= drag; p.vy = p.vy * drag + 230 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 6;
      }
      for (let i = fxTexts.length - 1; i >= 0; i--) { const q = fxTexts[i]; q.life += dt; if (q.life >= q.max) fxTexts.splice(i, 1); }
    },
    draw(ctx) {
      if (!fxParts.length && !fxTexts.length) return;
      ctx.save();
      for (const p of fxParts) {
        const k = p.life / p.max, a = 1 - k * k, r = p.r * (1 - k * 0.5);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = a * 0.25; circle(ctx, p.x, p.y, r * 2.6); ctx.fill();
        ctx.globalAlpha = a;
        if (p.star) starPath(ctx, p.x, p.y, r * 1.9, r * 0.7, 4, p.rot); else circle(ctx, p.x, p.y, r);
        ctx.fill();
        ctx.globalAlpha = a * 0.8; ctx.fillStyle = '#ffffff'; circle(ctx, p.x, p.y, r * 0.4); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.font = 'bold 24px ' + FONT;
      for (const q of fxTexts) {
        const k = q.life / q.max, pop = k < 0.12 ? 1 + (1 - k / 0.12) * 0.5 : 1;
        const a = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1, yy = q.y - 46 * (1 - (1 - k) * (1 - k));
        ctx.save();
        ctx.globalAlpha = Math.max(0, a); ctx.translate(q.x, yy); ctx.scale(pop, pop);
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(16,20,44,0.9)'; ctx.strokeText(q.str, 0, 0);
        ctx.fillStyle = q.color; ctx.fillText(q.str, 0, 0);
        ctx.restore();
      }
      ctx.restore();
    },
    clear() { fxParts.length = 0; fxTexts.length = 0; },
  };
})();
