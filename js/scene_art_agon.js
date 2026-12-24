// 砺锋星 agon — bespoke hand-painted backdrops for the martial planet, theme 'arena' (see js/scene_art_core.js).
//   arena_0 : cliff-side training terrace at dawn. A row of standing posts crosses the mist to a lone crag that
//             carries the great banner; a practice hall is cut into the cliff on the left.
//   arena_1 : a canyon of giant standing stone rings, one behind the other, laced with hanging rope bridges.
//   arena_2 : the great open-air ring carved into a mesa: tiered stone seats (a real perspective bowl), braziers,
//             and the stone court with the drum medallion where the guardian stands.
// The planet's globe on the star map lives in js/scene_art_space.js, the props on the ground in js/terrain.js
// (which also lays the guardian's ring at 690,452 in arena_2, so the floor here stays plain paving).
// Palette: red-ochre jointed stone, deep teal shadow, crimson and cream cloth. paint() runs once into a cached
// canvas; live() only adds cloth, flames, dust and petals.
(function () {
  'use strict';
  const G = window.G;
  if (!G || !G.BACKDROP_ART) return;
  const W = 960, H = 600, TAU = Math.PI * 2;

  // ------------------------------------------------------------------ colour + random
  const CC = {};
  function rgb(h) { if (CC[h]) return CC[h]; const v = parseInt(h.slice(1), 16); return (CC[h] = [(v >> 16) & 255, (v >> 8) & 255, v & 255]); }
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + [0, 1, 2].map((i) => cl(Math.round(A[i] + (B[i] - A[i]) * t), 0, 255).toString(16).padStart(2, '0')).join(''); };
  const shade = (c, k) => (k >= 0 ? mix(c, '#fff0d8', k) : mix(c, '#06202a', -k));
  const rgba = (c, a) => { const A = rgb(c); return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + cl(a, 0, 1).toFixed(3) + ')'; };
  const lerp = (a, b, t) => a + (b - a) * t;
  function mk(seed) {
    const r = G.sceneRnd(seed);
    r.range = (a, b) => a + (b - a) * r(); r.int = (a, b) => Math.floor(a + (b - a + 1) * r()); r.pick = (l) => l[Math.floor(r() * l.length) % l.length];
    return r;
  }
  const CRIM = '#b8283a', CRIMD = '#701a30', CREAM = '#f6e8c8', TEAL = '#0e3a44', INK = '#1a2630', GOLD = '#f0b45a';

  // ------------------------------------------------------------------ primitives
  function poly(c, p) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.closePath(); }
  function pline(c, p) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); }
  function seg(c, x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  function blob(c, p) {
    const n = p.length, m = (i) => [(p[i][0] + p[(i + 1) % n][0]) / 2, (p[i][1] + p[(i + 1) % n][1]) / 2], s = m(n - 1);
    c.beginPath(); c.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) { const e = m(i); c.quadraticCurveTo(p[i][0], p[i][1], e[0], e[1]); }
    c.closePath();
  }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
  function lin(c, x0, y0, x1, y1, st) { const g = c.createLinearGradient(x0, y0, x1, y1); for (const s of st) g.addColorStop(s[0], s[1]); return g; }
  function rad(c, x, y, r0, r1, st) { const g = c.createRadialGradient(x, y, r0, x, y, r1); for (const s of st) g.addColorStop(s[0], s[1]); return g; }
  function glow(c, x, y, r, col, a) { c.fillStyle = rad(c, x, y, 0, r, [[0, rgba(col, a)], [0.4, rgba(col, a * 0.38)], [1, rgba(col, 0)]]); c.fillRect(x - r, y - r, r * 2, r * 2); }
  function shadowE(c, x, y, rx, ry, a) {
    c.save(); c.translate(x, y); c.scale(1, ry / rx);
    c.fillStyle = rad(c, 0, 0, 0, rx, [[0, rgba('#0a2630', a)], [0.6, rgba('#0a2630', a * 0.5)], [1, rgba('#0a2630', 0)]]);
    c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore();
  }
  // pre-rendered soft glow, so live() never builds gradients
  const SPR = {};
  function sprite(col) {
    if (SPR[col]) return SPR[col];
    const s = document.createElement('canvas'); s.width = s.height = 64;
    const x = s.getContext('2d'); glow(x, 32, 32, 32, col, 1);
    return (SPR[col] = s);
  }
  function lit(c, x, y, r, col, a) { c.globalAlpha = cl(a, 0, 1); c.drawImage(sprite(col), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }

  // ------------------------------------------------------------------ stone kit: vertically jointed cliffs
  // Fills polygon P with prismatic columns: a lit face and a teal-shadowed face per column, broken into blocks.
  function cliff(c, R, P, o) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    const hz = o.hz || 0, H0 = o.haze || '#e8c0a0', f = (k) => mix(k, H0, hz), wMin = o.wMin || 16, wMax = o.wMax || 42, hMin = o.hMin || 34, hMax = o.hMax || 110, lx = o.lx || 1;
    const sh = f(o.shadow || '#2c5058');
    c.save(); poly(c, P); c.clip();
    c.fillStyle = f(o.cols[0]); c.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
    let x = x0 - R.range(0, wMin);
    while (x < x1) {
      const w = R.range(wMin, wMax), base = f(R.pick(o.cols));
      let y = y0 - R.range(0, hMax * 0.8);
      while (y < y1) {
        const h = R.range(hMin, hMax), col = mix(base, f(R.pick(o.cols)), 0.55), j = R.range(-3, 3), sl = R.range(-4, 4) * (w / 40), k = R.range(0.5, 0.97);
        const xs = lx > 0 ? x + w * (1 - k) : x + w * k; // the edge between the shadowed and the lit face
        const litF = [[xs, y + j], [lx > 0 ? x + w : x, y + j + sl], [lx > 0 ? x + w : x, y + h + 2], [xs, y + h + 2]], dkF = [[xs, y + j], [lx > 0 ? x : x + w, y + j - sl], [lx > 0 ? x : x + w, y + h + 2], [xs, y + h + 2]];
        c.fillStyle = col; poly(c, litF); c.fill();
        c.fillStyle = mix(col, sh, o.sk == null ? 0.42 : o.sk); poly(c, dkF); c.fill();
        // ledge light on top of the block, contact shadow under it
        c.strokeStyle = rgba(f('#ffe2b8'), 0.42 * (1 - hz * 0.6)); c.lineWidth = o.lw || 1.3; seg(c, xs, y + j, litF[1][0], litF[1][1]);
        c.strokeStyle = rgba(sh, 0.5); seg(c, x, y + h - 1.5, x + w, y + h - 1.5);
        if (o.fine) for (let q = 0; q < o.fine; q++) { const yy = y + R.range(6, h - 4), a = R.range(0.1, 0.5) * w; c.strokeStyle = rgba(sh, 0.16); c.lineWidth = 0.9; seg(c, x + a, yy, x + a + w * R.range(0.2, 0.5), yy + R.range(-1, 1)); }
        c.strokeStyle = rgba(sh, R.range(0.15, 0.7)); c.lineWidth = (o.lw || 1.3) * 0.9; seg(c, x, y + j, x, y + h);
        y += h;
      }
      x += w;
    }
    // long ledges running across the columns: a lit shelf with a cast shadow below
    const ht = y1 - y0, nl = o.ledges == null ? Math.round(ht / 60) : o.ledges;
    for (let i = 0; i < nl; i++) {
      const yy = y0 + ht * (i + R.range(0.45, 0.85)) / (nl + 0.4), th = Math.max(1.6, Math.min(5.5, ht * 0.02)) * R.range(0.8, 1.3), top = [], n = 8, lw_ = (x1 - x0) * R.range(0.28, 0.62), xa = R.range(x0 - lw_ * 0.4, x1 - lw_ * 0.6), tp = (q) => Math.min(1, q * 0.7, (n - q) * 0.7);
      for (let q = 0; q <= n; q++) top.push([xa + lw_ * q / n, yy + R.range(-1, 1) * th * 0.45]);
      const under = (d) => top.map((q, m) => [q[0], q[1] + d * tp(m)]).reverse();
      c.fillStyle = rgba(sh, 0.42); poly(c, top.concat(under(th * 4))); c.fill();
      c.fillStyle = mix(f(R.pick(o.cols)), f('#f0b078'), 0.35); poly(c, top.concat(under(th))); c.fill();
      c.strokeStyle = rgba(f('#ffe8c0'), 0.6 * (1 - hz * 0.5)); c.lineWidth = o.lw || 1.3; pline(c, top); c.stroke();
    }
    if (o.after) o.after(c);
    c.restore();
    if (o.rim) { c.strokeStyle = o.rim; c.lineWidth = o.rimW || 1.8; pline(c, o.rimPts || P); c.stroke(); }
  }
  // A free-standing crag rising out of mist (tall, narrow, flat-shouldered).
  function crag(c, R, x, by, w, h, o) {
    const L = [], Q = [], n = 6;
    for (let i = 0; i <= n; i++) {
      const f = i / n, y = by - h * f, ww = (w / 2) * (1 - 0.42 * f) * R.range(0.88, 1.08);
      L.push([x - ww, y + R.range(-3, 3)]); if (i < n && R() < 0.7) L.push([x - ww * 0.93, y - h / n * 0.9]);
      Q.push([x + ww, y + R.range(-3, 3)]); if (i < n && R() < 0.7) Q.push([x + ww * 0.93, y - h / n * 0.9]);
    }
    const P = L.concat([[x - w * 0.12, by - h - w * 0.06]], Q.reverse());
    cliff(c, R, P, Object.assign({ wMin: w * 0.1, wMax: w * 0.26, hMin: h * 0.12, hMax: h * 0.34 }, o));
    if (o.scrub) for (let i = 0; i < 9; i++) { c.fillStyle = o.scrub; ell(c, x + R.range(-0.27, 0.27) * w, by - h + R.range(-2, 3), w * R.range(0.05, 0.1), w * R.range(0.03, 0.05)); c.fill(); }
  }
  function rock(c, R, x, y, rx, ry, col) {
    shadowE(c, x - rx * 0.2, y, rx * 1.4, Math.max(2, ry * 0.4), 0.4);
    const p = [[x - rx, y], [x - rx * 0.86, y - ry * R.range(0.5, 0.8)], [x - rx * 0.3, y - ry * R.range(0.9, 1.1)], [x + rx * 0.35, y - ry], [x + rx * 0.9, y - ry * R.range(0.4, 0.7)], [x + rx, y]];
    c.fillStyle = mix(col, '#1f4a54', 0.45); poly(c, p); c.fill();
    c.fillStyle = col; poly(c, [p[2], p[3], p[4], p[5], [x + rx * 0.1, y], [x - rx * 0.1, y - ry * 0.55]]); c.fill();
    c.fillStyle = shade(col, 0.28); poly(c, [p[2], p[3], [x + rx * 0.5, y - ry * 0.68], [x - rx * 0.12, y - ry * 0.6]]); c.fill();
  }
  function rubble(c, R, x0, y0, x1, y1, n, cols) { for (let i = 0; i < n; i++) { const y = R.range(y0, y1), s = 0.45 + (y - 320) / 280; rock(c, R, R.range(x0, x1), y, R.range(2, 5.5) * s, R.range(1.6, 3.8) * s, R.pick(cols)); } }
  function cloud(c, R, x, y, len, th, top, under, a) {
    for (let i = 0; i < 30; i++) {
      const f = R(), e = 1 - Math.pow(Math.abs(f - 0.5) * 2, 2), px = x + (f - 0.5) * len, py = y + R.range(-0.4, 0.4) * th * e, rx = R.range(0.07, 0.17) * len * (0.4 + e), ry = R.range(0.25, 0.5) * th * (0.4 + e * 0.6);
      c.fillStyle = rgba(under, a * 0.5); ell(c, px, py + ry * 0.6, rx, ry * 0.8); c.fill();
      c.fillStyle = rgba(top, a * (0.45 + e * 0.5)); ell(c, px, py, rx, ry * 0.7); c.fill();
    }
  }
  // a flat-bottomed bank of mist with scalloped top
  function mist(c, R, y, amp, col, a, step) {
    c.fillStyle = lin(c, 0, y - amp, 0, y + 70, [[0, rgba(col, a)], [1, rgba(col, a * 0.75)]]);
    c.beginPath(); c.moveTo(-20, y + 90); c.lineTo(-20, y);
    for (let x = -20; x < W + 40;) { const w = R.range(0.6, 1.4) * step, h = R.range(0.3, 1) * amp; c.quadraticCurveTo(x + w / 2, y - h * 2, x + w, y + R.range(-3, 3)); x += w; }
    c.lineTo(W + 40, y + 90); c.closePath(); c.fill();
  }

  // ------------------------------------------------------------------ paved ground in perspective
  // Slab rows between y0 and the bottom edge; horizon hz, k = depth constant.
  function paving(c, R, o) {
    const hz = o.hz, Z = (y) => 1000 / (y - hz), rows = [];
    c.fillStyle = lin(c, 0, o.y0, 0, H, o.grad); c.fillRect(0, o.y0, W, H - o.y0 + 2);
    let z = Z(o.y0); while (z > Z(H + 40)) { rows.push(z); z -= o.dz * R.range(0.8, 1.2); } rows.push(z);
    const Y = (zz) => hz + 1000 / zz, X = (u, zz) => W / 2 + u / zz;
    for (let i = 0; i < rows.length - 1; i++) {
      const a = rows[i], b = rows[i + 1], lim = (W / 2 + 60) * a, near = cl(i / rows.length, 0, 1);
      for (let u = -lim - R.range(0, o.du); u < lim;) {
        const w = o.du * R.range(0.7, 1.5), q = [[X(u, a), Y(a)], [X(u + w, a), Y(a)], [X(u + w, b), Y(b)], [X(u, b), Y(b)]];
        const k = R();
        c.fillStyle = k < 0.5 ? rgba(o.tones[0], R.range(0, 0.16)) : rgba(o.tones[1], R.range(0, 0.13)); poly(c, q); c.fill();
        c.strokeStyle = rgba(o.seam, 0.2 + near * 0.12); c.lineWidth = 0.7 + near * 0.9; seg(c, q[1][0], q[1][1], q[2][0], q[2][1]);
        u += w;
      }
      c.strokeStyle = rgba(o.seam, 0.24 + near * 0.12); c.lineWidth = 0.7 + near; seg(c, 0, Y(a), W, Y(a));
      c.strokeStyle = rgba(o.lip, 0.2); c.lineWidth = 0.8; seg(c, 0, Y(a) + 1.2 + near, W, Y(a) + 1.2 + near);
    }
  }
  function grain(c, R, y0, n, a) { for (let i = 0; i < n; i++) { const y = R.range(y0, H), s = 0.5 + (y - y0) / 280; c.fillStyle = R() < 0.5 ? 'rgba(255,232,200,' + a + ')' : 'rgba(20,50,60,' + a + ')'; c.fillRect(R.range(0, W), y, s * R.range(1, 2.6), s * 0.9); } }
  // inlaid ring on the floor with the planet's mark (a wedge standing in an open ring)
  function floorRing(c, x, y, rx, k, a, col) {
    const ry = rx * k, ring = (f, w, q) => { c.strokeStyle = rgba('#14343c', a * q * 0.8); c.lineWidth = w; ell(c, x, y + 1.4, rx * f, ry * f); c.stroke(); c.strokeStyle = rgba(col, a * q); c.lineWidth = w * 0.6; ell(c, x, y, rx * f, ry * f); c.stroke(); };
    ring(1, 3, 1); ring(0.9, 1.2, 0.8); ring(0.52, 1.8, 0.8);
    c.strokeStyle = rgba(col, a * 0.75); c.lineWidth = 1.6;
    for (let i = 0; i < 36; i++) { const t = (i / 36) * TAU, m = i % 3 ? 0.93 : 0.8; seg(c, x + Math.cos(t) * rx * m, y + Math.sin(t) * ry * m, x + Math.cos(t) * rx * 0.98, y + Math.sin(t) * ry * 0.98); }
    c.save(); c.translate(x, y); c.scale(1, k); mark(c, 0, 0, rx * 0.42, rgba(col, a * 0.7), rx * 0.035); c.restore();
  }
  function mark(c, x, y, r, col, lw) {
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw;
    c.beginPath(); c.arc(x, y, r, -Math.PI * 0.32, Math.PI * 1.32); c.stroke();
    c.beginPath(); c.moveTo(x, y - r * 1.15); c.lineTo(x + r * 0.3, y + r * 0.2); c.lineTo(x, y + r * 0.62); c.lineTo(x - r * 0.3, y + r * 0.2); c.closePath(); c.fill();
  }

  // ------------------------------------------------------------------ props
  function log(c, x, y, w, h, o) { // standing post; o.wrap cloth/straw wrap, o.pegs striking arms
    o = o || {};
    const b = o.col || '#8a5a3c';
    if (o.sh !== 0) shadowE(c, x, y, w * 1.5, w * 0.45, 0.45);
    c.fillStyle = b; c.fillRect(x - w / 2, y - h, w, h); ell(c, x, y, w / 2, w * 0.17); c.fill();
    c.fillStyle = mix(b, '#17414b', 0.5); c.fillRect(x - w / 2, y - h, w * 0.38, h + w * 0.08);
    c.fillStyle = rgba('#ffdba8', 0.35); c.fillRect(x + w * 0.32, y - h, w * 0.12, h);
    if (o.pegs) for (let i = 0; i < o.pegs; i++) { const yy = y - h * (0.82 - i * 0.24), d = i % 2 ? -1 : 1; c.strokeStyle = '#4c3230'; c.lineWidth = w * 0.24; seg(c, x + d * w * 0.4, yy, x + d * w * 1.35, yy - w * 0.12); c.strokeStyle = '#a8734a'; c.lineWidth = w * 0.1; seg(c, x + d * w * 0.4, yy - w * 0.05, x + d * w * 1.3, yy - w * 0.17); }
    if (o.wrap) { const y0 = y - h * o.wrap[0], y1 = y - h * o.wrap[1]; c.fillStyle = o.wrap[2]; c.fillRect(x - w * 0.56, y0, w * 1.12, y1 - y0); c.fillStyle = rgba(TEAL, 0.35); c.fillRect(x - w * 0.56, y0, w * 0.4, y1 - y0); c.strokeStyle = 'rgba(40,20,20,0.35)'; c.lineWidth = 0.9; for (let q = y0 + 3; q < y1; q += 3.4) seg(c, x - w * 0.56, q, x + w * 0.56, q - 1); }
    c.fillStyle = shade(b, 0.38); ell(c, x, y - h, w / 2, w * 0.19); c.fill(); c.strokeStyle = 'rgba(60,30,24,0.6)'; c.lineWidth = 0.8; ell(c, x, y - h, w * 0.27, w * 0.1); c.stroke();
  }
  function mast(c, x, y, h, w, arm) { // banner mast with cross arm; the cloth itself is live
    shadowE(c, x, y, w * 4, w * 1.1, 0.45);
    c.fillStyle = '#7c4232'; poly(c, [[x - w * 2, y], [x - w * 1.4, y - w * 2.2], [x + w * 1.4, y - w * 2.2], [x + w * 2, y]]); c.fill();
    c.fillStyle = rgba(TEAL, 0.4); poly(c, [[x - w * 2, y], [x - w * 1.4, y - w * 2.2], [x - w * 0.3, y - w * 2.2], [x - w * 0.6, y]]); c.fill();
    c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [[0, '#2a3438'], [0.6, '#5c3c34'], [1, '#a06a48']]); c.fillRect(x - w / 2, y - h, w, h - w);
    c.fillStyle = GOLD; ell(c, x, y - h - 2, w * 0.8, w * 0.8); c.fill(); c.fillStyle = '#fff0c0'; ell(c, x + w * 0.2, y - h - 2.6, w * 0.3, w * 0.3); c.fill();
    if (arm) { c.strokeStyle = '#4a3030'; c.lineWidth = w * 0.7; seg(c, x - 2, y - h + 10, x + arm, y - h + 8); }
  }
  function lantern(c, x, y, s) { c.strokeStyle = INK; c.lineWidth = 1; seg(c, x, y - 12 * s, x, y - 5 * s); c.fillStyle = CRIM; ell(c, x, y, 4.6 * s, 5.6 * s); c.fill(); c.fillStyle = '#ffd890'; ell(c, x, y + 0.4, 2.8 * s, 4 * s); c.fill(); c.fillStyle = INK; c.fillRect(x - 2.4 * s, y - 6.4 * s, 4.8 * s, 1.6 * s); c.fillRect(x - 2.4 * s, y + 4.8 * s, 4.8 * s, 1.4 * s); }
  function brazier(c, x, y, s) { // stone foot, bronze bowl
    shadowE(c, x, y, 18 * s, 5 * s, 0.5);
    c.fillStyle = '#5a332e'; poly(c, [[x - 10 * s, y], [x - 6 * s, y - 18 * s], [x + 6 * s, y - 18 * s], [x + 10 * s, y]]); c.fill();
    c.fillStyle = '#a45a3c'; poly(c, [[x + 1 * s, y], [x + 1 * s, y - 18 * s], [x + 6 * s, y - 18 * s], [x + 10 * s, y]]); c.fill();
    c.fillStyle = '#33484a'; poly(c, [[x - 15 * s, y - 28 * s], [x + 15 * s, y - 28 * s], [x + 9 * s, y - 17 * s], [x - 9 * s, y - 17 * s]]); c.fill();
    c.fillStyle = '#c98a4a'; c.fillRect(x - 16 * s, y - 30 * s, 32 * s, 3 * s);
  }
  function weight(c, x, y, s, col) { // stone lifting ring-weight
    shadowE(c, x, y, 17 * s, 5 * s, 0.45);
    c.fillStyle = mix(col, '#17414b', 0.4); c.fillRect(x - 12 * s, y - 15 * s, 24 * s, 15 * s); c.fillStyle = col; c.fillRect(x - 3 * s, y - 15 * s, 15 * s, 15 * s);
    c.fillStyle = shade(col, 0.28); poly(c, [[x - 12 * s, y - 15 * s], [x - 8 * s, y - 19 * s], [x + 15 * s, y - 19 * s], [x + 12 * s, y - 15 * s]]); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.6 * s; c.beginPath(); c.arc(x + 1 * s, y - 19 * s, 6 * s, Math.PI, 0); c.stroke();
  }
  function vignette(c, col, a) { c.fillStyle = rad(c, W / 2, H * 0.44, 360, 700, [[0, rgba(col, 0)], [1, rgba(col, a)]]); c.fillRect(0, 0, W, H); }

  // ------------------------------------------------------------------ live cloth
  // Hanging banner: x is the middle of the rod, cloth w × h, swaying more towards the hem.
  function banner(c, x, y, w, h, t, o) {
    const n = 7, L = [], amp = o.amp || w * 0.22, ph = o.ph || 0, D = [];
    for (let i = 0; i <= n; i++) { const v = i / n; D.push((Math.sin(t * 1.25 + ph - v * 2.4) * 0.7 + Math.sin(t * 2.1 + ph * 1.7 - v * 4) * 0.3 + (o.wind || 0.35)) * amp * v); }
    const px = (u, v) => { const f = v * n, i = Math.min(n - 1, f | 0), d = D[i] + (D[i + 1] - D[i]) * (f - i); return x + (u - 0.5) * w * (1 - 0.06 * v) + d; }, py = (v) => y + v * h;
    const band = (u0, u1, v0, v1, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 5; i++) { const v = lerp(v0, v1, i / 5); c.lineTo(px(u0, v), py(v)); } for (let i = 5; i >= 0; i--) { const v = lerp(v0, v1, i / 5); c.lineTo(px(u1, v), py(v)); } c.closePath(); c.fill(); };
    c.fillStyle = o.col; c.beginPath();
    for (let i = 0; i <= n; i++) c.lineTo(px(0, i / n), py(i / n));
    if (o.tail === 'v') c.lineTo(px(0.5, 1), py(1) - w * 0.42); else if (o.tail === 'p') c.lineTo(px(0.5, 1), py(1) + w * 0.4);
    for (let i = n; i >= 0; i--) c.lineTo(px(1, i / n), py(i / n));
    c.closePath(); c.fill();
    band(0.09, 0.16, 0.02, 0.97, o.trim); band(0.84, 0.91, 0.02, 0.97, o.trim);
    const s = 0.5 + 0.5 * Math.sin(t * 1.25 + ph - 1.6), a = 0.12 + 0.05 * s; // travelling fold
    band(0, 0.3 + 0.12 * s, 0, 0.98, 'rgba(8,34,46,' + a.toFixed(3) + ')'); band(0.62 + 0.1 * s, 0.76 + 0.1 * s, 0, 0.98, 'rgba(255,226,190,0.13)');
    if (o.mark) mark(c, px(0.5, 0.34), py(0.34), w * 0.22, o.trim, w * 0.055);
    if (o.bars) for (let i = 0; i < 3; i++) band(0.3, 0.7, 0.56 + i * 0.09, 0.59 + i * 0.09, o.trim);
    c.fillStyle = '#3e2a2c'; c.fillRect(x - w * 0.58, y - 3, w * 1.16, 3.6);
  }
  // Streaming pennon from a pole, waving sideways.
  function pennon(c, x, y, len, h, t, col, ph, dir) {
    dir = dir || 1; c.fillStyle = col; c.beginPath(); const n = 8, f = (k) => Math.sin(k * 5 - t * 4 + ph) * h * 0.45 * k + k * k * h * 0.5;
    for (let i = 0; i <= n; i++) { const k = i / n; c.lineTo(x + dir * k * len, y + f(k)); }
    for (let i = n; i >= 0; i--) { const k = i / n; c.lineTo(x + dir * k * len * 0.97, y + f(k) + h * (1 - k * 0.75)); }
    c.closePath(); c.fill();
  }
  function flame(c, x, y, s, t, ph) {
    const a = Math.sin(t * 9 + ph), b = Math.sin(t * 13.3 + ph * 2.1), g = Math.sin(t * 6.1 + ph * 0.7);
    lit(c, x, y - 12 * s, 48 * s, '#ff8a3a', 0.42 + 0.08 * a);
    const tongue = (k, w, h, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - w * s, y); c.quadraticCurveTo(x - w * 1.15 * s, y - h * 0.45 * s, x - w * 0.35 * s + b * 1.4 * s, y - h * (0.72 + 0.06 * a) * s); c.quadraticCurveTo(x - w * 0.1 * s, y - h * 0.55 * s, x + g * 3 * s * k, y - h * (1 + 0.1 * b) * s); c.quadraticCurveTo(x + w * 0.35 * s, y - h * 0.62 * s, x + w * 0.55 * s + a * s, y - h * (0.66 - 0.05 * g) * s); c.quadraticCurveTo(x + w * 1.2 * s, y - h * 0.35 * s, x + w * s, y); c.closePath(); c.fill(); };
    tongue(1, 12, 34, '#d8432a'); tongue(0.8, 9, 25, '#ff8f36'); tongue(0.5, 5, 15, '#ffe39a');
  }
  function petals(c, D, t, cols, wind) { // cloth-red leaves tumbling on the wind
    for (const p of D) {
      const x = ((p.x + t * p.v * wind) % 1040 + 1040) % 1040 - 40, y = ((p.y + t * p.f + Math.sin(t * 0.8 + p.p) * 10) % 620 + 620) % 620, r = t * p.r + p.p, q = Math.abs(Math.cos(r * 1.3)) * 0.8 + 0.2;
      const cs = Math.cos(r) * p.s, sn = Math.sin(r) * p.s;
      c.globalAlpha = 0.75; c.fillStyle = cols[p.c % cols.length]; c.beginPath(); c.moveTo(x - cs, y - sn); c.quadraticCurveTo(x - sn * q, y + cs * q, x + cs, y + sn); c.quadraticCurveTo(x + sn * q * 0.6, y - cs * q * 0.6, x - cs, y - sn); c.fill();
    }
    c.globalAlpha = 1;
  }
  function dust(c, D, t, col, a) { c.fillStyle = col; for (const m of D) { const x = ((m.x + t * m.v) % 1000 + 1000) % 1000 - 20, y = m.y + Math.sin(t * m.f * 0.05 + m.p) * 8; c.globalAlpha = a * (0.6 + 0.4 * Math.sin(t * 1.1 + m.p)); c.fillRect(x, y, m.s, m.s); } c.globalAlpha = 1; }
  function motes(seed, n, y0, y1, s0, s1) { const R = mk(seed), D = []; for (let i = 0; i < n; i++) D.push({ x: R() * 1040, y: R.range(y0, y1), v: R.range(9, 26), f: R.range(5, 15), p: R() * TAU, r: R.range(0.6, 1.7), s: R.range(s0, s1), c: i }); return D; }

  // ==================================================================== arena_0 · the terrace at dawn
  const T0 = { big: [716, 118, 46, 128], masts: [[826, 338, 232], [908, 346, 262]], pole: [716, 84], hall: [[96, 196], [150, 196]] };
  function paintTerrace(c) {
    const R = mk(80811), SX = 520, SY = 214;
    c.fillStyle = lin(c, 0, 0, 0, 320, [[0, '#1c5866'], [0.26, '#3f8c8e'], [0.5, '#98bfa6'], [0.68, '#f0d6a2'], [0.84, '#f3a883'], [1, '#e88a78']]); c.fillRect(0, 0, W, 330);
    glow(c, SX, SY, 380, '#ffe2a0', 0.6); glow(c, SX, SY, 110, '#fff4cc', 0.8);
    c.fillStyle = '#fffbe6'; ell(c, SX, SY, 27, 27); c.fill();
    // two pale moons still up
    c.fillStyle = 'rgba(236,246,232,0.6)'; ell(c, 384, 82, 13, 13); c.fill(); c.fillStyle = 'rgba(80,150,150,0.75)'; ell(c, 390, 79, 12, 12); c.fill();
    c.fillStyle = 'rgba(236,246,232,0.5)'; ell(c, 432, 62, 4, 4); c.fill();
    cloud(c, R, 300, 128, 330, 14, '#fff0cc', '#e89a82', 0.26); cloud(c, R, 640, 64, 420, 12, '#ffe8c4', '#78aaa0', 0.2); cloud(c, R, 880, 150, 300, 14, '#ffe2b4', '#e8907a', 0.26); cloud(c, R, 470, 168, 360, 8, '#fff4d4', '#f0a888', 0.28);
    // crags in the mist, far to near
    const HZC = '#f0c8a0', cols = ['#c25a3c', '#b04c36', '#d07048', '#a8442f'];
    for (const q of [[286, 60, 96], [340, 44, 132], [402, 58, 84], [452, 36, 62], [590, 46, 78], [634, 60, 112], [800, 70, 120], [870, 56, 88], [944, 66, 140]]) crag(c, R, q[0], 300, q[1], q[2], { cols, hz: 0.74, haze: HZC, shadow: '#3c8088', lx: q[0] > SX ? -1 : 1, lw: 0.8 });
    mist(c, R, 268, 12, '#fbdcb0', 0.6, 70);
    for (const q of [[318, 62, 118], [436, 50, 64], [606, 52, 96], [868, 92, 168]]) crag(c, R, q[0], 316, q[1], q[2], { cols, hz: 0.42, haze: HZC, shadow: '#2a6a74', lx: q[0] > SX ? -1 : 1, lw: 1, scrub: '#4d8a78' });
    mist(c, R, 290, 11, '#fde4bc', 0.62, 60);
    // the lone crag of the great banner
    crag(c, R, 716, 326, 128, 232, { cols: ['#b84a34', '#a23e2e', '#cc6242', '#d67a4e'], hz: 0.1, haze: HZC, shadow: '#1d5560', lx: -1, sk: 0.62, fine: 1, scrub: '#3f7c68' });
    c.strokeStyle = '#4a3030'; c.lineWidth = 4; seg(c, T0.pole[0], 96, T0.pole[0], 48);
    c.lineWidth = 5; seg(c, 686, 114, 746, 114); c.lineWidth = 1.4; seg(c, 716, 96, 688, 114); seg(c, 716, 96, 744, 114);
    // standing posts crossing the mist from the terrace to the crag
    const posts = [[668, 250, 8], [650, 259, 9.5], [630, 269, 11], [607, 279, 13], [580, 290, 15.5], [552, 302, 18]];
    for (const p of posts) log(c, p[0], 330, p[2], 330 - p[1], { sh: 0, col: '#935a3c', wrap: [0.8, 0.62, CRIM] });
    mist(c, R, 318, 7, '#fff0d0', 0.5, 46);
    // ---- ground
    const y0 = 322;
    paving(c, R, { y0, hz: 248, dz: 0.95, du: 720, grad: [[0, '#dca27c'], [0.25, '#c78a6c'], [0.65, '#ad7059'], [1, '#8c5548']], tones: ['#ffdcae', '#4a5a5c'], seam: '#5a3234', lip: '#ffe0b4' });
    c.fillStyle = lin(c, 0, y0, 0, y0 + 60, [[0, 'rgba(255,226,170,0.5)'], [1, 'rgba(255,226,170,0)']]); c.fillRect(0, y0, W, 60);
    // dawn light spilling through the gap, cool shade of the cliff on the left
    c.fillStyle = 'rgba(255,222,160,0.15)'; poly(c, [[500, y0], [622, y0], [860, H], [400, H]]); c.fill();
    c.fillStyle = lin(c, 0, 0, 330, 0, [[0, 'rgba(18,66,78,0.5)'], [0.7, 'rgba(18,66,78,0.28)'], [1, 'rgba(18,66,78,0.2)']]); poly(c, [[0, y0], [262, y0], [330, 356], [250, 420], [150, H], [0, H]]); c.fill();
    floorRing(c, 436, 434, 112, 0.27, 0.3, '#ffe6be');
    floorRing(c, 300, 372, 66, 0.24, 0.24, '#ffe6be'); floorRing(c, 770, 384, 74, 0.24, 0.24, '#ffe6be');
    grain(c, R, y0, 2200, 0.13);
    // parapet with rope posts; open in the middle where the posts begin
    const wall = (x0, x1) => {
      shadowE(c, (x0 + x1) / 2, y0 + 5, (x1 - x0) * 0.55, 8, 0.4);
      for (let x = x0; x < x1;) { const w = Math.min(x1 - x, R.range(26, 48)), col = R.pick(['#b45c40', '#a6503a', '#c06c4a']); c.fillStyle = mix(col, '#1d5560', 0.36); c.fillRect(x, y0 - 14, w - 1.5, 18); c.fillStyle = shade(col, 0.34); c.fillRect(x, y0 - 18, w - 1.5, 5); c.fillStyle = 'rgba(255,236,190,0.7)'; c.fillRect(x, y0 - 18, w - 1.5, 1.2); x += w; }
    };
    wall(250, 512); wall(636, 966);
    for (const x of [512, 638]) { log(c, x, y0 + 5, 15, 52, { col: '#8c4c36', wrap: [0.78, 0.5, CRIM] }); lantern(c, x + (x < 560 ? 13 : -13), y0 - 34, 0.9); }
    // ---- left: cliff with the practice hall cut into it
    const P = [[-10, 330], [-10, -10], [196, -10], [186, 34], [206, 62], [212, 118], [236, 140], [240, 206], [262, 232], [266, 290], [286, 330]];
    cliff(c, R, P, { cols: ['#b04a34', '#9c3e2e', '#c25c40', '#a84634'], shadow: '#17505c', sk: 0.6, lx: 1, wMin: 20, wMax: 46, fine: 2, rim: 'rgba(255,214,150,0.85)', rimPts: P.slice(2, 10), rimW: 2.4,
      after: (k) => { k.fillStyle = lin(k, 0, 0, 280, 0, [[0, 'rgba(14,58,70,0.62)'], [0.6, 'rgba(14,58,70,0.36)'], [1, 'rgba(14,58,70,0)']]); k.fillRect(-10, -10, 300, 350); } });
    hall(c, R, 24, 326, 176, 108);
    // carved stair up the cliff behind the hall
    for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#c87450' : '#d6845a'; c.fillRect(206 + i * 3.4, 326 - i * 9 - 9, 40 - i * 2.6, 9); c.fillStyle = 'rgba(16,60,70,0.55)'; c.fillRect(206 + i * 3.4, 326 - i * 9 - 4, 40 - i * 2.6, 4); }
    // ---- right: striking posts and masts
    log(c, 684, 343, 15, 66, { pegs: 3, wrap: [0.52, 0.3, '#dcc08a'] }); log(c, 728, 338, 13, 56, { pegs: 2, wrap: [0.55, 0.32, '#dcc08a'] }); log(c, 772, 345, 16, 70, { pegs: 3, wrap: [0.5, 0.28, CRIM] });
    for (const m of T0.masts) mast(c, m[0], m[1], m[2], 7, 38);
    // stepping stumps, weights, staff rack
    for (const q of [[392, 338, 12, 22], [416, 334, 11, 32], [440, 338, 12, 14]]) log(c, q[0], q[1], q[2], q[3], { col: '#a0684a' });
    weight(c, 876, 350, 0.8, '#b8745a'); weight(c, 338, 340, 0.72, '#b8745a');
    // foreground corners: rolled mats and a boulder
    rock(c, R, 28, 604, 74, 46, '#a04a38'); rock(c, R, 100, 606, 34, 20, '#b2583e'); rock(c, R, 936, 606, 70, 44, '#a04a38');
    for (const q of [[868, 588, CRIM], [884, 571, CREAM]]) { shadowE(c, q[0], q[1] + 6, 30, 7, 0.4); c.fillStyle = q[2]; c.fillRect(q[0] - 24, q[1] - 9, 46, 15); c.fillStyle = 'rgba(14,58,70,0.3)'; c.fillRect(q[0] - 24, q[1] - 1, 46, 7); c.fillStyle = shade(q[2], 0.3); ell(c, q[0] - 24, q[1] - 1.5, 4.5, 7.5); c.fill(); c.strokeStyle = 'rgba(60,20,30,0.6)'; c.lineWidth = 1; ell(c, q[0] - 24, q[1] - 1.5, 2.2, 4); c.stroke(); c.fillStyle = GOLD; c.fillRect(q[0] - 6, q[1] - 9, 3, 15); c.fillRect(q[0] + 10, q[1] - 9, 3, 15); }
    rubble(c, R, 0, 350, W, H, 46, ['#b2664c', '#9c5442', '#c47c5a']);
    vignette(c, '#0c3440', 0.42);
  }
  function hall(c, R, x, by, w, h) { // open-fronted practice hall
    const ty = by - h;
    c.fillStyle = '#0d2c36'; c.fillRect(x, ty, w, h);
    c.fillStyle = lin(c, 0, ty, 0, by, [[0, 'rgba(255,170,90,0.05)'], [1, 'rgba(255,160,84,0.42)']]); c.fillRect(x, ty, w, h);
    // back wall: staffs, round target, hanging sand bags
    c.fillStyle = '#743028'; ell(c, x + w * 0.5, by - 62, 23, 23); c.fill(); c.fillStyle = CREAM; ell(c, x + w * 0.5, by - 62, 18.5, 18.5); c.fill(); mark(c, x + w * 0.5, by - 62, 10, CRIM, 2.6);
    c.lineWidth = 2.2; for (let i = 0; i < 6; i++) { c.strokeStyle = i % 2 ? '#b07a4c' : '#7a4c38'; seg(c, x + 18 + i * 7, by - 16, x + 21 + i * 7, by - 76 + (i % 3) * 5); }
    c.strokeStyle = '#4a2e2c'; c.lineWidth = 3; seg(c, x + 13, by - 54, x + 62, by - 54); seg(c, x + 13, by - 26, x + 62, by - 26);
    for (const q of [[x + w - 46, 40], [x + w - 24, 34]]) { c.strokeStyle = '#c0a078'; c.lineWidth = 1.2; seg(c, q[0], ty, q[0], by - 80); c.fillStyle = '#8c4a38'; c.fillRect(q[0] - 7, by - 80, 14, q[1]); c.fillStyle = 'rgba(12,44,54,0.45)'; c.fillRect(q[0] - 7, by - 80, 5, q[1]); c.fillStyle = CREAM; c.fillRect(q[0] - 7, by - 80 + q[1] * 0.4, 14, 3); }
    // floor deck
    c.fillStyle = '#a4603f'; c.fillRect(x - 6, by - 12, w + 12, 8); c.fillStyle = '#5b3230'; c.fillRect(x - 6, by - 4, w + 12, 8);
    c.fillStyle = 'rgba(255,214,150,0.55)'; c.fillRect(x - 6, by - 12, w + 12, 1.4);
    for (const q of [x + 2, x + w * 0.33, x + w * 0.67, x + w - 6]) { c.fillStyle = '#6d3a30'; c.fillRect(q - 5, ty, 10, h - 12); c.fillStyle = '#b86a46'; c.fillRect(q + 1, ty, 4, h - 12); c.fillStyle = CRIM; c.fillRect(q - 5.5, ty + 22, 11, 10); }
    // heavy slab roof, two stepped courses with teal copper edge
    c.fillStyle = '#7d3a2e'; poly(c, [[x - 20, ty + 2], [x - 4, ty - 16], [x + w + 6, ty - 16], [x + w + 24, ty + 2]]); c.fill();
    c.fillStyle = '#2c6a6c'; c.fillRect(x - 22, ty, w + 48, 5); c.fillStyle = '#63a89a'; c.fillRect(x - 22, ty, w + 48, 1.6);
    c.fillStyle = '#9a4a36'; poly(c, [[x + 14, ty - 16], [x + 26, ty - 30], [x + w - 26, ty - 30], [x + w - 12, ty - 16]]); c.fill(); c.fillStyle = 'rgba(255,214,150,0.4)'; c.fillRect(x + 26, ty - 30, w - 52, 1.8); c.fillRect(x - 4, ty - 16, w + 10, 1.4);
    lantern(c, x + w * 0.165, ty + 18, 1.05); lantern(c, x + w * 0.835, ty + 18, 1.05);
  }
  let L0;
  function liveTerrace(c, t) {
    const D = L0 || (L0 = { p: motes(80821, 16, 40, 560, 2.2, 4.2), d: motes(80822, 26, 200, 580, 1, 2.2) });
    pennon(c, T0.pole[0], 49, 58, 11, t, CRIM, 0.6, -1);
    banner(c, T0.big[0], T0.big[1], T0.big[2], T0.big[3], t, { col: CRIM, trim: CREAM, mark: 1, bars: 1, amp: 5, tail: 'v', ph: 0.4 });
    T0.masts.forEach((m, i) => { banner(c, m[0] + 22, m[1] - m[2] + 11, 30, 150 + i * 14, t, { col: i ? CREAM : CRIM, trim: i ? CRIM : CREAM, mark: 1, bars: 1, amp: 11, tail: 'v', ph: 1.4 + i * 1.3 }); });
    for (const q of [[53, 238], [171, 238]]) lit(c, q[0], q[1], 26, '#ffb060', 0.4 + 0.08 * Math.sin(t * 3 + q[0]));
    for (const q of [[525, 293], [625, 293]]) lit(c, q[0], q[1], 22, '#ffb060', 0.38 + 0.08 * Math.sin(t * 2.6 + q[0]));
    dust(c, D.d, t, '#fff0c8', 0.5); petals(c, D.p, t, [CRIM, '#d85a4a', CREAM], 1.2);
  }

  // ==================================================================== arena_1 · canyon of rings
  // standing stone ring: x,y centre, r outer radius, k inner/outer, dx = visible thickness to the left
  function stoneRing(c, R, x, y, r, k, dx, o) {
    const hz = o.hz, f = (q) => mix(q, o.haze, hz), ri = r * k, sh = f('#1c5460'), base = f('#bc5a3e');
    const ann = (ox, a, b) => { c.beginPath(); c.arc(x + ox, y, a, 0, TAU); c.arc(x + ox, y, b, 0, TAU, true); c.closePath(); };
    c.fillStyle = sh; ann(-dx, r, ri); c.fill('evenodd');
    c.save(); c.beginPath(); c.arc(x, y, ri, 0, TAU); c.clip(); // inner thickness, seen on the right side of the hole
    c.fillStyle = f('#8a4238'); c.beginPath(); c.arc(x, y, ri + 2, 0, TAU); c.arc(x - dx, y, ri, 0, TAU, true); c.fill('evenodd');
    c.strokeStyle = rgba(sh, 0.6); c.lineWidth = 1; for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; seg(c, x + Math.cos(a) * ri, y + Math.sin(a) * ri, x - dx + Math.cos(a) * ri, y + Math.sin(a) * ri); }
    c.restore();
    c.fillStyle = base; ann(0, r, ri); c.fill('evenodd');
    c.save(); ann(0, r, ri); c.clip('evenodd');
    const n = o.n || 22; let a = R() * 0.3;
    for (let i = 0; i < n; i++) { // wedge blocks
      const da = (TAU / n) * R.range(0.8, 1.2), l = Math.cos(a + da / 2 + 0.75), col = f(R.pick(['#bc5a3e', '#ae4e38', '#cb6b48', '#c4644a']));
      c.fillStyle = l > 0 ? mix(col, f('#ffcf96'), l * 0.32) : mix(col, sh, -l * 0.62);
      c.beginPath(); c.arc(x, y, r + 2, a, a + da + 0.02); c.arc(x, y, ri - 2, a + da + 0.02, a, true); c.closePath(); c.fill();
      c.strokeStyle = rgba(sh, 0.7); c.lineWidth = Math.max(0.8, r * 0.011); seg(c, x + Math.cos(a) * ri, y + Math.sin(a) * ri, x + Math.cos(a) * r, y + Math.sin(a) * r);
      a += da;
    }
    // carved channel with cream inlay ticks
    const rm = (r + ri) / 2, lw = (r - ri) * 0.3;
    c.strokeStyle = rgba(sh, 0.42); c.lineWidth = lw; c.beginPath(); c.arc(x, y, rm, 0, TAU); c.stroke();
    c.strokeStyle = rgba(f(CREAM), 0.62); c.lineWidth = lw * 0.22; for (let i = 0; i < 44; i++) { const q = (i / 44) * TAU, d = i % 4 ? 0.22 : 0.42; seg(c, x + Math.cos(q) * (rm - lw * d), y + Math.sin(q) * (rm - lw * d), x + Math.cos(q) * (rm + lw * d), y + Math.sin(q) * (rm + lw * d)); }
    for (let i = 0; i < 5; i++) { let q = R() * TAU, rr = r; c.strokeStyle = rgba(sh, 0.65); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr); for (let j = 0; j < 4; j++) { rr -= (r - ri) * R.range(0.12, 0.24); q += R.range(-0.05, 0.05); c.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr); } c.stroke(); }
    c.restore();
    c.strokeStyle = rgba(f('#ffe4b4'), 0.85); c.lineWidth = Math.max(1, r * 0.013); c.beginPath(); c.arc(x, y, r - 0.6, -2.3, 0.75); c.stroke();
    c.strokeStyle = rgba(f('#ffe4b4'), 0.5); c.beginPath(); c.arc(x, y, ri, 1.0, 3.4); c.stroke();
  }
  // rope bridge between two anchors; returns y(x) of the deck
  function bridge(c, x0, y0, x1, y1, sag, s, hz, haze) {
    const f = (q) => mix(q, haze, hz), Y = (x) => { const k = (x - x0) / (x1 - x0); return lerp(y0, y1, k) + sag * 4 * k * (1 - k); }, st = 7 * s;
    const line = (dy, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 24; i++) { const x = lerp(x0, x1, i / 24), k = i / 24; c.lineTo(x, Y(x) + dy * (1 - 0.5 * k * (1 - k))); } c.stroke(); };
    for (let x = x0; x < x1 - st * 0.5; x += st) { const y = Y(x), y2 = Y(x + st * 0.74); c.fillStyle = f((x / st | 0) % 2 ? '#9c6242' : '#84503a'); poly(c, [[x, y], [x + st * 0.74, y2], [x + st * 0.74, y2 + 5 * s], [x, y + 5 * s]]); c.fill(); c.fillStyle = rgba(f('#ffdca8'), 0.6); c.fillRect(x, y - 0.6, st * 0.74, 1.4 * s); }
    line(5 * s, f('#2c3c40'), 1.4 * s); line(-22 * s, f('#c8a878'), 1.8 * s); line(-12 * s, f('#a88a64'), 1.1 * s);
    c.strokeStyle = f('#a88a64'); c.lineWidth = 0.9 * s; for (let x = x0 + st; x < x1; x += st * 2) seg(c, x, Y(x), x, Y(x) - 21 * s);
    for (const q of [[x0, y0], [x1, y1]]) { c.fillStyle = f('#5a3430'); c.fillRect(q[0] - 3.5 * s, q[1] - 30 * s, 7 * s, 36 * s); c.fillStyle = f(CRIM); c.fillRect(q[0] - 4 * s, q[1] - 24 * s, 8 * s, 5 * s); }
    return Y;
  }
  const T1 = { rib: [] };
  function paintRings(c) {
    const R = mk(80911), HZ = '#cfe0c4'; T1.rib = [];
    c.fillStyle = lin(c, 0, 0, 0, 330, [[0, '#2f8f96'], [0.45, '#86c8b8'], [0.8, '#e6ecca'], [1, '#f6e2b4']]); c.fillRect(0, 0, W, 340);
    glow(c, 500, 190, 300, '#fff6d0', 0.7); cloud(c, R, 520, 84, 260, 16, '#fffbe8', '#a8d4c4', 0.34); cloud(c, R, 430, 140, 200, 9, '#fffbe8', '#b8dcc8', 0.3);
    const cols = ['#c05a3e', '#b04c36', '#cf6e4a', '#a84632'];
    crag(c, R, 512, 330, 46, 178, { cols, hz: 0.62, haze: HZ, shadow: '#3a8488', scrub: '#8abca0', lw: 0.8 });
    // canyon walls stepping back
    const wallL = (pts, hz, seed) => cliff(c, mk(seed), pts, { cols, hz, haze: HZ, shadow: '#1c5c68', sk: 0.6, lx: 1, wMin: 16, wMax: 38, fine: 1, lw: 1, rim: rgba('#fff0c8', 0.35), rimPts: pts.slice(1, -1) });
    const wallR = (pts, hz, seed) => cliff(c, mk(seed), pts, { cols: cols.concat(['#dc8456']), hz, haze: HZ, shadow: '#2c6c74', sk: 0.46, lx: -1, wMin: 16, wMax: 38, fine: 1, lw: 1, rim: rgba('#fff0c8', 0.6), rimPts: pts.slice(1, -1) });
    wallL([[300, 334], [300, 90], [372, 84], [380, 130], [404, 140], [410, 230], [430, 250], [436, 334]], 0.55, 11); wallR([[720, 334], [720, 70], [640, 80], [630, 142], [606, 150], [600, 238], [584, 252], [578, 334]], 0.55, 12);
    stoneRing(c, R, 506, 236, 74, 0.7, 8, { hz: 0.42, haze: HZ, n: 18 });
    wallL([[200, 338], [200, 20], [290, 16], [300, 84], [322, 96], [330, 190], [350, 210], [362, 338]], 0.32, 13); wallR([[820, 338], [820, 0], [716, 4], [708, 70], [690, 84], [684, 196], [664, 214], [652, 338]], 0.3, 14);
    let Y = bridge(c, 318, 104, 700, 92, 40, 0.62, 0.3, HZ); for (const x of [388, 452, 520, 588, 648]) T1.rib.push([x, Y(x) + 3, 7, 30, x]);
    stoneRing(c, R, 494, 214, 124, 0.71, 13, { hz: 0.2, haze: HZ, n: 22 });
    // near walls: left in shade, right in the sun
    const PL = [[-10, 356], [-10, -10], [214, -10], [206, 60], [224, 78], [230, 150], [254, 168], [258, 250], [280, 270], [286, 344], [170, 352]];
    cliff(c, R, PL, { cols: ['#8c4038', '#7c3834', '#9c4a3c'], shadow: '#0f4450', sk: 0.66, lx: 1, wMin: 22, wMax: 52, fine: 2, rim: 'rgba(190,232,214,0.5)', rimPts: PL.slice(2, 10), rimW: 2, after: (k) => { k.fillStyle = lin(k, 0, 0, 290, 0, [[0, 'rgba(10,52,66,0.68)'], [0.7, 'rgba(10,52,66,0.44)'], [1, 'rgba(10,52,66,0.2)']]); k.fillRect(-10, -10, 300, 370); } });
    const PR = [[970, 356], [970, -10], [796, -10], [806, 52], [782, 72], [778, 156], [752, 176], [748, 262], [724, 282], [716, 344], [840, 352]];
    cliff(c, R, PR, { cols: ['#c85e40', '#b85038', '#d87850', '#e08c5c', '#c05a40'], shadow: '#2a5c66', sk: 0.5, lx: -1, wMin: 22, wMax: 52, fine: 2, rim: 'rgba(255,238,190,0.9)', rimPts: PR.slice(2, 10), rimW: 2.4 });
    // a ring half-carved out of each wall
    c.save(); c.globalAlpha = 0.95; stoneRing(c, R, 884, 196, 56, 0.66, 5, { hz: 0, haze: HZ, n: 16 }); c.restore();
    c.fillStyle = '#123e4a'; ell(c, 882, 196, 33, 34); c.fill(); lantern(c, 882, 190, 1.2);
    c.strokeStyle = 'rgba(200,232,214,0.3)'; c.lineWidth = 3; ell(c, 92, 226, 46, 46); c.stroke(); c.lineWidth = 1.4; ell(c, 92, 226, 36, 36); c.stroke(); mark(c, 92, 226, 20, 'rgba(200,232,214,0.34)', 3);
    // ---- ground
    const y0 = 336;
    c.fillStyle = lin(c, 0, y0 - 14, 0, H, [[0, '#ecc494'], [0.12, '#d8a47c'], [0.5, '#b8806a'], [1, '#8a5c54']]);
    c.beginPath(); c.moveTo(-10, H + 5); c.lineTo(-10, 350); c.quadraticCurveTo(200, 346, 330, 336); c.quadraticCurveTo(480, 318, 650, 334); c.quadraticCurveTo(800, 348, 970, 350); c.lineTo(970, H + 5); c.fill();
    c.save(); c.beginPath(); c.moveTo(-10, H + 5); c.lineTo(-10, 350); c.quadraticCurveTo(200, 346, 330, 336); c.quadraticCurveTo(480, 318, 650, 334); c.quadraticCurveTo(800, 348, 970, 350); c.lineTo(970, H + 5); c.clip();
    for (let i = 0; i < 70; i++) { const y = R.range(330, H), s = 0.4 + (y - 330) / 230; c.fillStyle = R() < 0.5 ? 'rgba(255,230,184,0.09)' : 'rgba(36,84,92,0.08)'; ell(c, R.range(-30, W + 30), y, R.range(40, 130) * s, R.range(4, 13) * s); c.fill(); }
    // light falling through the rings: a bright ring-shaped pool
    c.fillStyle = 'rgba(255,236,186,0.2)'; ell(c, 540, 446, 236, 66); c.fill(); c.strokeStyle = 'rgba(60,70,76,0.13)'; c.lineWidth = 22; ell(c, 540, 446, 250, 72); c.stroke();
    // shade of the left wall
    c.fillStyle = 'rgba(14,64,78,0.36)'; poly(c, [[-10, 330], [300, 330], [322, 344], [262, 380], [286, 410], [196, 470], [150, 540], [96, 610], [-10, 610]]); c.fill();
    c.restore();
    // round stepping slabs leading to the rings
    for (let i = 0; i < 11; i++) { const k = i / 10, y = lerp(588, 344, Math.pow(k, 0.72)), s = (y - 296) / 250, x = 500 + Math.sin(k * 5.2 + 0.4) * 46 * (0.4 + s), rx = 38 * s, ry = 10.5 * s; c.fillStyle = 'rgba(16,52,62,0.28)'; ell(c, x, y + 3 * s, rx * 1.04, ry * 1.1); c.fill(); c.fillStyle = i % 2 ? '#cf9474' : '#c4886c'; ell(c, x, y, rx, ry); c.fill(); c.strokeStyle = 'rgba(255,234,196,0.4)'; c.lineWidth = 1.2; ell(c, x, y, rx * 0.72, ry * 0.7); c.stroke(); }
    grain(c, R, 344, 2400, 0.13);
    // the near ring, foot buried in the canyon floor
    shadowE(c, 480, 344, 170, 13, 0.4);
    c.save(); c.beginPath(); c.rect(0, 0, W, 345); c.clip(); stoneRing(c, R, 484, 176, 196, 0.76, 20, { hz: 0, haze: HZ, n: 26 }); c.restore();
    rubble(c, R, 380, 338, 600, 350, 26, ['#b85c42', '#a4503c', '#c87450']);
    // near bridges
    Y = bridge(c, 246, 164, 768, 172, 52, 1, 0, HZ); for (const x of [300, 352, 412, 470, 534, 600, 662, 716]) T1.rib.push([x, Y(x) + 5, 11, x % 3 ? 44 : 34, x]);
    Y = bridge(c, -14, 118, 212, 74, 26, 0.95, 0, HZ); for (const x of [150, 184]) T1.rib.push([x, Y(x) + 5, 10, 36, x]);
    // fallen ring pieces and rocks at the walls' feet
    for (const q of [[206, 354, 58], [806, 354, 66]]) { shadowE(c, q[0], q[1], q[2] * 1.15, 7, 0.45); c.save(); c.beginPath(); c.rect(0, 0, W, q[1]); c.clip(); stoneRing(c, R, q[0], q[1] + q[2] * 0.42, q[2], 0.68, 7, { hz: 0, haze: HZ, n: 12 }); c.restore(); }
    rubble(c, R, 0, 350, 210, 362, 22, ['#74423e', '#844a40']); rubble(c, R, 720, 348, 960, 362, 24, ['#c06a4a', '#ae583e']);
    rubble(c, R, 0, 372, W, H, 44, ['#ac6a54', '#98584a', '#c08262']);
    // corners
    rock(c, R, 20, 606, 82, 52, '#7c3e38'); rock(c, R, 108, 608, 36, 20, '#8c4840'); rock(c, R, 940, 606, 74, 46, '#b05440');
    vignette(c, '#0a3440', 0.4);
  }
  let L1;
  function liveRings(c, t) {
    const D = L1 || (L1 = { p: motes(80921, 12, 60, 560, 2.2, 4), d: motes(80922, 40, 120, 580, 1, 2.4) });
    T1.rib.forEach((r, i) => { const s = Math.sin(t * 1.5 + r[4] * 0.03), s2 = Math.sin(t * 1.5 + r[4] * 0.03 - 1.1), w = r[2], h = r[3]; c.fillStyle = i % 3 === 1 ? CREAM : i % 3 ? '#d0503c' : CRIM; c.beginPath(); c.moveTo(r[0] - w / 2, r[1]); c.quadraticCurveTo(r[0] - w / 2 + s * 3, r[1] + h * 0.5, r[0] - w / 2 + 3 + s2 * 6, r[1] + h); c.lineTo(r[0] + 3 + s2 * 6, r[1] + h - w * 0.6); c.lineTo(r[0] + w / 2 + 3 + s2 * 6, r[1] + h); c.quadraticCurveTo(r[0] + w / 2 + s * 3, r[1] + h * 0.5, r[0] + w / 2, r[1]); c.fill(); c.fillStyle = 'rgba(10,50,62,0.2)'; c.fillRect(r[0] - w / 2, r[1], w, 4); });
    // slow light shafts through the rings
    for (let i = 0; i < 3; i++) { c.globalAlpha = 0.055 + 0.03 * Math.sin(t * 0.5 + i * 2); c.fillStyle = '#fff2c4'; poly(c, [[470 + i * 44, 60], [500 + i * 44, 60], [420 + i * 110, 470], [330 + i * 110, 470]]); c.fill(); } c.globalAlpha = 1;
    lit(c, 882, 190, 34, '#ffb060', 0.45 + 0.08 * Math.sin(t * 2.8));
    dust(c, D.d, t, '#fff4d0', 0.55); petals(c, D.p, t, [CREAM, '#d85a4a'], 0.8);
  }

  // ==================================================================== arena_2 · the great ring
  // One pinhole camera for everything: height CAM, horizon BH, focal BF; the ring's centre lies behind the camera.
  const BH = 236, BF = 330, CAM = 1.094, RC = -1.8, R0 = 6;
  const pj = (r, th, y) => { const z = Math.max(0.35, RC + r * Math.cos(th)), x = r * Math.sin(th); return [W / 2 + (BF * x) / z, BH - (BF * (y - CAM)) / z]; };
  const arc = (r, y, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) o.push(pj(r, lerp(a0, a1, i / n), y)); return o; };
  const TH = 0.86, TIER = [[6, 0.56]]; for (let i = 1; i <= 5; i++) TIER.push([6 + i * 0.3, 0.56 + i * 0.38]);
  const T2 = { rim: [], low: [[598, 350], [838, 356]], court: 716 };
  function paintGreat(c) {
    const R = mk(81011), LIGHT = 0.42; // the court's bearing, brightest part of the stands
    T2.rim = [];
    c.fillStyle = lin(c, 0, 0, 0, 200, [[0, '#0b2c3c'], [0.35, '#185462'], [0.62, '#5c8c80'], [0.8, '#e0a070'], [1, '#d85a48']]); c.fillRect(0, 0, W, 240);
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(236,250,236,' + R.range(0.2, 0.8).toFixed(2) + ')'; const s = R.range(0.7, 1.9); c.fillRect(R.range(0, W), R.range(0, 84), s, s); }
    // a big low moon with a broken arc of stones, over the left stands
    glow(c, 318, 104, 130, '#ffe6b8', 0.4); c.fillStyle = '#f8e4bc'; ell(c, 318, 104, 44, 44); c.fill(); c.fillStyle = 'rgba(210,140,104,0.3)'; for (const q of [[300, 88, 12, 8], [330, 100, 9, 6], [312, 118, 16, 8], [340, 80, 6, 4]]) { ell(c, q[0], q[1], q[2], q[3]); c.fill(); }
    cloud(c, R, 560, 108, 420, 12, '#f8c090', '#a04c50', 0.3); cloud(c, R, 180, 128, 300, 10, '#f0a880', '#8c4450', 0.3); cloud(c, R, 830, 72, 300, 10, '#c8b090', '#2c6470', 0.25);
    for (const q of [[430, 70, 54], [505, 46, 78], [575, 60, 48], [880, 70, 90], [130, 90, 70], [40, 60, 96]]) crag(c, R, q[0], 190, q[1], q[2], { cols: ['#8c3c38', '#9c4840', '#7c3436'], hz: 0.34, haze: '#c87860', shadow: '#17505e', lw: 0.8, lx: -1 });
    // ---- stands, highest tier first
    const tone = (th) => 1 - Math.min(1, Math.abs(th - LIGHT) / 1.15);
    for (let i = TIER.length - 1; i >= 0; i--) {
      const [r, y] = TIER[i], yb = i ? TIER[i - 1][1] : 0, rn = i < TIER.length - 1 ? TIER[i + 1][0] : r + 0.34, N = 46;
      if (i === TIER.length - 1) { // outer rim wall with merlons
        for (let j = 0; j < N; j++) { const a = lerp(-TH, TH, j / N), b = lerp(-TH, TH, (j + 0.62) / N), k = tone(a); c.fillStyle = mix('#3c3a42', '#b05c40', k * 0.9); poly(c, [pj(rn, a, y), pj(rn, a, y + 0.34), pj(rn, b, y + 0.34), pj(rn, b, y)]); c.fill(); }
        c.fillStyle = '#5c343a'; poly(c, arc(rn, y + 0.18, -TH, TH, 50).concat(arc(rn, y - 0.02, TH, -TH, 50))); c.fill();
      }
      for (let j = 0; j < N; j++) { // seat blocks: tread + riser
        const a = lerp(-TH, TH, j / N), b = lerp(-TH, TH, (j + 1) / N), k = tone(a), v = R.range(-0.05, 0.05), col = mix(mix('#1a4652', '#8a3c3a', 0.34), '#d4784e', cl(k * 0.95 + v, 0, 1));
        if (y < CAM) { c.fillStyle = shade(col, 0.22); poly(c, [pj(r, a, y), pj(r, b, y), pj(rn, b, y), pj(rn, a, y)]); c.fill(); }
        c.fillStyle = col; poly(c, [pj(r, a, y), pj(r, b, y), pj(r, b, yb), pj(r, a, yb)]); c.fill();
        const p = pj(r, a, y), q = pj(r, a, yb); c.strokeStyle = 'rgba(12,42,54,0.42)'; c.lineWidth = 1; seg(c, p[0], p[1], q[0], q[1]);
      }
      // shadow under the lip and light on the edge
      c.fillStyle = 'rgba(10,38,50,0.34)'; poly(c, arc(r, y - 0.07, -TH, TH, 50).concat(arc(r, y - 0.17, TH, -TH, 50))); c.fill();
      c.strokeStyle = lin(c, 0, 0, W, 0, [[0, 'rgba(170,220,206,0.3)'], [0.45, 'rgba(255,214,150,0.5)'], [0.75, 'rgba(255,226,166,0.85)'], [1, 'rgba(255,200,140,0.45)']]); c.lineWidth = 1.7; pline(c, arc(r, y, -TH, TH, 60)); c.stroke();
    }
    // stairs cutting through the tiers
    for (const th of [-0.56, -0.29, -0.04, 0.72]) for (let s = 11; s >= 0; s--) { const i = 1 + s / 12 * 5, r = 6 + (i - 1) * 0.3 + 0.02, y1 = 0.56 + (i - 1) * 0.38 + 0.16, y0 = y1 - 0.16, k = tone(th); c.fillStyle = mix('#4c4a4e', '#e09464', k); poly(c, [pj(r - 0.03, th - 0.02, y1), pj(r - 0.03, th + 0.02, y1), pj(r - 0.03, th + 0.02, y0), pj(r - 0.03, th - 0.02, y0)]); c.fill(); c.strokeStyle = 'rgba(12,42,54,0.5)'; c.lineWidth = 0.9; const p = pj(r - 0.03, th - 0.02, y0), q = pj(r - 0.03, th + 0.02, y0); seg(c, p[0], p[1], q[0], q[1]); }
    // cloths laid over the seats, and small lamps
    for (const q of [[-0.66, 2, 0.05, 1], [-0.46, 3, 0.045, 0], [-0.4, 1, 0.05, 1], [-0.17, 2, 0.05, 1], [-0.14, 4, 0.04, 0], [0.08, 3, 0.045, 1], [0.12, 1, 0.045, 0], [0.62, 3, 0.04, 1], [0.79, 2, 0.04, 0], [0.63, 1, 0.045, 0]]) {
      const [r, y] = TIER[q[1]], a = q[0], b = a + q[2], d = 0.3, P = [pj(r - 0.01, a, y + 0.01), pj(r - 0.01, b, y + 0.01), pj(r - 0.01, b, y - d), pj(r - 0.01, (a + b) / 2, y - d - 0.07), pj(r - 0.01, a, y - d)];
      c.fillStyle = mix(q[3] ? CRIM : CREAM, '#17414b', 0.38 - 0.36 * tone(a)); poly(c, P); c.fill(); c.strokeStyle = q[3] ? 'rgba(246,232,200,0.7)' : 'rgba(184,40,58,0.7)'; c.lineWidth = 1.4; const u = pj(r - 0.01, a, y - d * 0.78), v = pj(r - 0.01, b, y - d * 0.78); seg(c, u[0], u[1], v[0], v[1]);
    }
    for (let i = 0; i < 26; i++) { const q = TIER[R.int(1, 4)], th = R.range(-0.8, 0.8); if (Math.abs(th - 0.42) < 0.14) continue; const p = pj(q[0] + 0.1, th, q[1]); lit(c, p[0], p[1] - 3, 9, '#ffb860', 0.55); c.fillStyle = '#ffe6a8'; c.fillRect(p[0] - 1.2, p[1] - 5, 2.4, 4); }
    // podium wall frieze: alternating rings and wedges
    for (let j = 0; j < 44; j++) { const th = lerp(-TH, TH, (j + 0.5) / 44), p = pj(5.99, th, 0.28), s = 330 / (RC + 6 * Math.cos(th)) * 0.07; c.strokeStyle = 'rgba(246,220,170,' + (0.22 + 0.4 * tone(th)).toFixed(2) + ')'; c.lineWidth = 1.5; if (j % 2) { ell(c, p[0], p[1], s, s * 1.2); c.stroke(); } else { poly(c, [[p[0], p[1] - s * 1.4], [p[0] + s * 0.7, p[1] + s * 0.5], [p[0], p[1] + s * 1.3], [p[0] - s * 0.7, p[1] + s * 0.5]]); c.stroke(); } }
    // rim masts + braziers (anchors kept for live)
    for (const th of [-0.6, -0.4, -0.2, 0.0, 0.66]) { const p = pj(7.84, th, 2.8), s = 330 / (RC + 7.84 * Math.cos(th)); c.fillStyle = '#5a3432'; c.fillRect(p[0] - 2.6, p[1] - s * 0.95, 5.2, s * 1.1); c.fillStyle = GOLD; ell(c, p[0], p[1] - s * 0.97, 4, 4); c.fill(); T2.rim.push([p[0], p[1] - s * 0.86, s]); }
    for (const th of [-0.5, -0.3, -0.1, 0.12, 0.76]) { const p = pj(7.84, th, 2.8); brazier(c, p[0], p[1] + 2, 0.62); T2.rim.push([p[0], p[1] - 16, 0]); }
    // ---- floor
    const fl = [[-10, H + 10]].concat(arc(6, 0, -TH, TH, 60).map((p) => [cl(p[0], -10, W + 10), p[1]]), [[W + 10, H + 10]]);
    c.save(); poly(c, fl); c.clip();
    c.fillStyle = lin(c, 0, 318, 0, H, [[0, '#d48c64'], [0.2, '#c07a5a'], [0.6, '#a5624e'], [1, '#7e4a46']]); c.fillRect(0, 300, W, 310);
    let rr = 5.86, row = 0; // concentric paving, laid with the same camera
    while (rr > 2.6) {
      const d = 0.34, n = Math.round(rr * 11);
      for (let j = 0; j < n; j++) { const a = lerp(-1.25, 1.25, (j + (row % 2) * 0.5) / n), b = a + 2.5 / n; if (RC + rr * Math.cos(a) < 0.5) continue; const v = R(); c.fillStyle = v < 0.5 ? 'rgba(255,214,164,' + (v * 0.22).toFixed(3) + ')' : 'rgba(20,60,72,' + ((v - 0.5) * 0.26).toFixed(3) + ')'; poly(c, [pj(rr, a, 0), pj(rr, b, 0), pj(rr - d, b, 0), pj(rr - d, a, 0)]); c.fill(); const p = pj(rr, a, 0), q = pj(rr - d, a, 0); c.strokeStyle = 'rgba(48,30,42,0.24)'; c.lineWidth = 1; seg(c, p[0], p[1], q[0], q[1]); }
      c.strokeStyle = 'rgba(48,30,42,0.3)'; c.lineWidth = 1.2; pline(c, arc(rr, 0, -1.25, 1.25, 70)); c.stroke(); c.strokeStyle = 'rgba(255,220,170,0.16)'; c.lineWidth = 1; pline(c, arc(rr - 0.02, 0, -1.25, 1.25, 70)); c.stroke();
      rr -= d; row++;
    }
    c.fillStyle = 'rgba(10,38,50,0.4)'; poly(c, arc(6, 0, -TH, TH, 60).concat(arc(5.8, 0, TH, -TH, 60))); c.fill();
    c.fillStyle = lin(c, 0, 0, 420, 0, [[0, 'rgba(12,56,70,0.42)'], [1, 'rgba(12,56,70,0)']]); c.fillRect(0, 300, 420, 310);
    c.save(); c.translate(720, 446); c.scale(1, 0.34); c.fillStyle = rad(c, 0, 0, 20, 330, [[0, 'rgba(255,196,120,0.4)'], [1, 'rgba(255,196,120,0)']]); c.fillRect(-340, -340, 680, 680); c.restore();
    grain(c, R, 330, 1800, 0.12);
    c.restore();
    court(c, R, T2.court, 344);
    for (const b of T2.low) brazier(c, b[0], b[1], 1.15);
    rubble(c, R, 0, 380, W, H, 30, ['#a05c4a', '#8a4c42', '#b87256']);
    // near corners: broken balustrade with a crimson cloth
    for (const s of [0, 1]) {
      c.save(); if (s) { c.translate(W, 0); c.scale(-1, 1); }
      shadowE(c, 50, 602, 110, 14, 0.5); c.fillStyle = '#59323a'; poly(c, [[-5, 605], [-5, 552], [92, 560], [118, 605]]); c.fill(); c.fillStyle = s ? '#c0694c' : '#8c4a42'; poly(c, [[-5, 552], [-5, 541], [84, 549], [96, 560]]); c.fill();
      c.fillStyle = 'rgba(255,220,164,0.6)'; poly(c, [[-5, 541], [84, 549], [84, 551], [-5, 543]]); c.fill();
      c.fillStyle = s ? CRIM : '#8c2436'; poly(c, [[16, 542], [58, 546], [62, 596], [40, 588], [18, 594]]); c.fill(); c.fillStyle = rgba(CREAM, 0.8); poly(c, [[17, 578], [61, 581], [61.5, 585], [17, 582]]); c.fill(); c.restore();
    }
    c.save(); c.globalCompositeOperation = 'screen'; glow(c, 716, 260, 330, '#ff9c54', 0.17); c.restore();
    vignette(c, '#08242e', 0.5);
  }
  function court(c, R, x, by) { // the stone court: stepped pylons, deep niche, drum medallion
    shadowE(c, x, by + 2, 150, 14, 0.55);
    // side wings
    for (const s of [-1, 1]) {
      const P = [[x + s * 118, by], [x + s * 112, by - 104], [x + s * 100, by - 112], [x + s * 60, by - 112], [x + s * 60, by]];
      cliff(c, R, P, { cols: ['#c25c40', '#b04e38', '#d07048'], shadow: '#1d5560', sk: s < 0 ? 0.62 : 0.4, lx: -s, wMin: 15, wMax: 26, hMin: 16, hMax: 30, lw: 1, ledges: 0 });
      c.fillStyle = '#d98a5c'; c.fillRect(s < 0 ? x - 120 : x + 56, by - 118, 64, 9); c.fillStyle = 'rgba(255,232,180,0.8)'; c.fillRect(s < 0 ? x - 120 : x + 56, by - 118, 64, 1.8); c.fillStyle = 'rgba(14,50,62,0.5)'; c.fillRect(s < 0 ? x - 118 : x + 58, by - 109, 60, 4);
      // main pylons
      const Q = [[x + s * 80, by], [x + s * 72, by - 186], [x + s * 34, by - 186], [x + s * 38, by]];
      cliff(c, R, Q, { cols: ['#cc6646', '#bc563c', '#d87c50'], shadow: '#1d5560', sk: s < 0 ? 0.55 : 0.34, lx: -s, wMin: 14, wMax: 24, hMin: 18, hMax: 34, lw: 1.1, ledges: 0 });
    }
    // niche
    c.fillStyle = '#0c2832'; c.beginPath(); c.moveTo(x - 42, by); c.lineTo(x - 40, by - 96); c.arc(x, by - 96, 40, Math.PI, 0); c.lineTo(x + 42, by); c.closePath(); c.fill();
    c.fillStyle = rad(c, x, by - 14, 4, 84, [[0, 'rgba(255,140,70,0.55)'], [1, 'rgba(255,140,70,0)']]); c.fill();
    c.strokeStyle = '#e8a468'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 42, by); c.lineTo(x - 40, by - 96); c.arc(x, by - 96, 40, Math.PI, 0); c.lineTo(x + 42, by); c.stroke(); c.strokeStyle = 'rgba(70,30,32,0.6)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, by - 96, 46, Math.PI, 0); c.stroke();
    // lintel in two courses
    c.fillStyle = '#b8583e'; poly(c, [[x - 88, by - 186], [x - 96, by - 204], [x + 96, by - 204], [x + 88, by - 186]]); c.fill(); c.fillStyle = 'rgba(14,50,62,0.4)'; c.fillRect(x - 84, by - 186, 168, 5);
    c.fillStyle = '#da8a5a'; c.fillRect(x - 100, by - 211, 200, 8); c.fillStyle = 'rgba(255,236,190,0.9)'; c.fillRect(x - 100, by - 211, 200, 1.8);
    for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? CREAM : CRIM; const q = x - 78 + i * 13; poly(c, [[q - 4.5, by - 199], [q + 4.5, by - 199], [q, by - 190]]); c.fill(); }
    // drum medallion over the niche: hide face, lashings, studs
    const my = by - 214; c.fillStyle = '#4c2a2e'; ell(c, x, my, 42, 42); c.fill(); c.fillStyle = CRIM; ell(c, x, my, 38, 38); c.fill();
    c.strokeStyle = CREAM; c.lineWidth = 1.6; for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, b = a + 0.16; seg(c, x + Math.cos(a) * 38, my + Math.sin(a) * 38, x + Math.cos(b) * 29, my + Math.sin(b) * 29); seg(c, x + Math.cos(b + 0.16) * 38, my + Math.sin(b + 0.16) * 38, x + Math.cos(b) * 29, my + Math.sin(b) * 29); }
    c.fillStyle = '#efd8ac'; ell(c, x, my, 28, 28); c.fill(); c.fillStyle = 'rgba(180,96,64,0.24)'; c.beginPath(); c.arc(x, my, 28, 0.7, Math.PI + 0.7); c.fill(); mark(c, x, my, 15, '#8c2232', 3.6);
    c.strokeStyle = GOLD; c.lineWidth = 2.6; ell(c, x, my, 41, 41); c.stroke();
    // steps
    for (let i = 0; i < 3; i++) { const w = 58 + i * 12, y = by - 9 + i * 5; c.fillStyle = ['#b86446', '#c87450', '#d8885c'][i]; c.fillRect(x - w, y, w * 2, 5); c.fillStyle = 'rgba(255,230,180,0.55)'; c.fillRect(x - w, y, w * 2, 1.2); }
  }
  let L2;
  function liveGreat(c, t) {
    const D = L2 || (L2 = (() => { const R = mk(81021), e = []; for (let i = 0; i < 34; i++) e.push({ s: i % 2, v: R.range(0.16, 0.36), o: R(), f: R.range(1, 3), p: R() * TAU, dx: R.range(-26, 34), h: R.range(80, 190) }); return { e, p: motes(81022, 9, 60, 560, 2.2, 3.8), d: motes(81023, 20, 200, 580, 1, 2) }; })());
    T2.rim.forEach((r, i) => { if (r[2]) pennon(c, r[0], r[1], r[2] * 0.72, r[2] * 0.2, t, i % 2 ? CREAM : CRIM, i * 1.7, 1); else flame(c, r[0], r[1], 0.6, t, i * 2.3); });
    for (const s of [-1, 1]) banner(c, T2.court + s * 56, 166, 24, 126, t, { col: CRIM, trim: CREAM, mark: 1, bars: 1, amp: 2.6, wind: 0, tail: 'p', ph: s });
    for (const s of [-1, 1]) banner(c, T2.court + s * 90, 242, 20, 66, t, { col: CREAM, trim: CRIM, amp: 2, wind: 0, tail: 'v', ph: s * 2 });
    T2.low.forEach((b, i) => { flame(c, b[0], b[1] - 33, 1.05, t, i * 3.1 + 1); c.globalAlpha = 1; });
    for (const e of D.e) { const k = (t * e.v + e.o) % 1, b = T2.low[e.s]; c.globalAlpha = 0.9 * (1 - k); c.fillStyle = k < 0.4 ? '#ffe08a' : '#ff8a4a'; c.fillRect(b[0] + Math.sin(t * e.f + e.p) * 7 * k + e.dx * k, b[1] - 48 - k * e.h, 2, 2); }
    c.globalAlpha = 1;
    dust(c, D.d, t, '#ffdcae', 0.4); petals(c, D.p, t, [CRIM, CREAM], 0.7);
  }

  G.BACKDROP_ART.arena_0 = { paint: paintTerrace, live: liveTerrace };
  G.BACKDROP_ART.arena_1 = { paint: paintRings, live: liveRings };
  G.BACKDROP_ART.arena_2 = { paint: paintGreat, live: liveGreat };
})();
