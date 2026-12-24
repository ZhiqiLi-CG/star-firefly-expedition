// 凛霜星 glacia — hand-painted backdrops for its three areas, registered as
// G.BACKDROP_ART['ice_0' | 'ice_1' | 'ice_2'] (contract: js/scene_art_core.js).
//   ice_0  the frozen landing lake: a low sun with its ring and mock suns, far ice cliffs, and the 凝浪,
//          a wave that froze while it was breaking.
//   ice_1  the crevasse field at dusk: a slope torn open by blue crevasses, and a great ice arch that
//          holds the rising moon; orange marker lamps show the safe way. The aurora moves above it.
//   ice_2  the ice cathedral: ribbed vaults receding to a wall of clear ice in which one giant frost
//          crystal has grown; shafts of light fall on the guardian's bed at (720, 440).
// Painted crevasses stay above y 335 or below y 565, so that the walkable ground only carries hairlines.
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
  function cubics(list) { // chain of cubic segments [p0,p1,p2,p3,(p4,p5,p6)...] → point at u in 0..1
    const n = (list.length - 1) / 3;
    return (u) => {
      const f = clamp01(u) * n, i = Math.min(n - 1, Math.floor(f)), t = f - i, s = 1 - t, a = i * 3;
      const k = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
      return [0, 1].map((d) => k[0] * list[a][d] + k[1] * list[a + 1][d] + k[2] * list[a + 2][d] + k[3] * list[a + 3][d]);
    };
  }

  // ---------------------------------------------------------------------- ice pieces
  // A ribbon of ice between two curves: strips follow the flow, so waves and arches read as layered ice.
  function flowIce(c, R, A, B, cols, o) {
    const n = o.n || 14, m = 60, edge = [], u0 = o.u0 || 0, u1 = o.u1 == null ? 1 : o.u1;
    const ph = R.r(0, 9), wob = o.wob == null ? 0.02 : o.wob;
    const at = (k, u) => { const q = clamp01(k + (k > 0 && k < 1 ? Math.sin(u * 9 + ph + k * 5) * wob : 0)), a = A(u), b = B(u); return [lerp(a[0], b[0], q), lerp(a[1], b[1], q)]; };
    let k0 = 0;
    for (let i = 0; i < n; i++) {
      const k1 = i === n - 1 ? 1 : (i + 1 + R.r(-0.3, 0.3)) / n, p = [];
      for (let j = 0; j <= m; j++) p.push(at(k0, lerp(u0, u1, j / m)));
      for (let j = m; j >= 0; j--) p.push(at(Math.min(1, k1 + 0.012), lerp(u0, u1, j / m)));
      poly(c, p); const base = ramp(cols, (k0 + k1) / 2 + R.r(-0.05, 0.05));
      c.fillStyle = o.shade ? o.shade(c, base) : base; c.fill();
      if (i && R() < 0.75) { c.strokeStyle = rgba(R() < 0.6 ? o.line || '#ffffff' : o.dark || '#1c5a8c', R.r(0.18, 0.5)); c.lineWidth = R.r(0.6, 1.8); poly(c, p.slice(Math.floor(m * R.r(0, 0.3)), Math.floor(m * R.r(0.6, 1))), true); c.stroke(); }
      k0 = k1;
    }
    for (let j = 0; j <= m; j++) edge.push(at(0, lerp(u0, u1, j / m)));
    return edge;
  }
  function icicle(c, x, y, w, len, hi, lo) {
    c.fillStyle = lin(c, 0, y, 0, y + len, [[0, lo], [1, hi]]);
    c.beginPath(); c.moveTo(x - w, y - 2); c.quadraticCurveTo(x - w * 0.35, y + len * 0.4, x, y + len); c.quadraticCurveTo(x + w * 0.35, y + len * 0.4, x + w, y - 2); c.closePath(); c.fill();
    c.strokeStyle = rgba('#ffffff', 0.55); c.lineWidth = Math.max(0.5, w * 0.22); c.beginPath(); c.moveTo(x - w * 0.5, y); c.quadraticCurveTo(x - w * 0.15, y + len * 0.4, x - w * 0.02, y + len * 0.86); c.stroke();
  }
  // Ice cliff: a row of facets under a snow cap. top(x) → y.
  function cliff(c, R, x0, x1, top, base, P, o) {
    o = o || {};
    const snow = []; let x = x0, prev = 0;
    while (x < x1) {
      const w = R.r(o.w0 || 12, o.w1 || 38), xe = Math.min(x1, x + w), ya = top(x) + R.r(-1, 1) * (o.j || 5), yb = ya + R.r(-3, 5);
      let f = R.r(-1, 1); if (Math.abs(f - prev) < 0.4) f = -f; prev = f;
      const col = f > 0 ? mix(P.mid, P.lit, f) : mix(P.mid, P.sh, -f), sk = R.r(-7, 7);
      poly(c, [[x, ya], [xe + 0.8, yb], [xe + 0.8 + sk * 0.2, base], [x, base]]);
      c.fillStyle = lin(c, 0, ya, 0, base, [[0, mix(col, P.lit, 0.25)], [0.45, col], [1, mix(col, P.deep, 0.55)]]); c.fill();
      if (R() < 0.7) { // a narrower facet inside
        const a = lerp(x, xe, R.r(0.15, 0.5)), b = lerp(a, xe, R.r(0.3, 0.8)), y0 = lerp(ya, base, R.r(0.05, 0.45));
        poly(c, [[a, y0 + R.r(0, 14)], [b, y0], [b + sk * 0.3, base], [a + sk * 0.3, base]]); c.fillStyle = rgba(R() < 0.5 ? P.lit : P.deep, 0.28); c.fill();
      }
      if (R() < 0.35) { c.strokeStyle = rgba(P.deep, 0.45); c.lineWidth = R.r(0.7, 1.8); c.beginPath(); let cx = lerp(x, xe, 0.5), cy = ya + 6; c.moveTo(cx, cy); while (cy < base - 12 && R() < 0.85) { cx += R.r(-5, 5); cy += R.r(7, 18); c.lineTo(cx, cy); } c.stroke(); }
      snow.push([x, ya], [xe, yb]); x = xe;
    }
    c.save(); poly(c, snow.concat([[x1, base], [x0, base]])); c.clip();
    for (let i = 1; i < (o.strata || 5); i++) { // old snow layers
      c.strokeStyle = rgba(i % 2 ? P.deep : P.lit, 0.2); c.lineWidth = R.r(1, 3); c.beginPath();
      for (let q = x0; q <= x1; q += 14) { const y = lerp(top(q), base, i / (o.strata || 5)) + Math.sin(q * 0.03 + i * 2) * 3; q === x0 ? c.moveTo(q, y) : c.lineTo(q, y); } c.stroke();
    }
    c.restore();
    const th = o.snow == null ? 7 : o.snow;
    if (th) {
      c.fillStyle = P.snow; c.beginPath(); c.moveTo(snow[0][0], snow[0][1] + th * 0.4);
      for (const p of snow) c.lineTo(p[0], p[1] - th * 0.55);
      for (let i = snow.length - 1; i > 0; i--) { const a = snow[i], b = snow[i - 1]; c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + th * R.r(0.6, 2.1), b[0], b[1] + th * 0.35); }
      c.closePath(); c.fill();
    }
  }
  function blocks(c, R, n, x0, x1, y, s0, s1, P) { // fallen ice at the foot of something
    for (let i = 0; i < n; i++) {
      const x = R.r(x0, x1), s = R.r(s0, s1), yy = y + R.r(-2, 4), a = R.r(0.5, 0.8), k = R.r(-0.3, 0.3);
      soft(c, x + s * 0.3, yy + 1, s * 1.7, s * 0.4, P.deep, 0.35);
      poly(c, [[x - s, yy], [x - s * 0.8, yy - s * a], [x + s * k, yy - s * 1.25], [x + s * 0.1, yy]]); c.fillStyle = P.lit; c.fill();
      poly(c, [[x + s * 0.1, yy], [x + s * k, yy - s * 1.25], [x + s * 0.85, yy - s * a * 0.8], [x + s, yy]]); c.fillStyle = P.sh; c.fill();
      poly(c, [[x - s * 0.8, yy - s * a], [x + s * k, yy - s * 1.25], [x + s * 0.85, yy - s * a * 0.8], [x, yy - s * a * 0.75]]); c.fillStyle = P.snow; c.fill();
    }
  }
  function shard(c, x, y, w, h, lean, P) { // a standing crystal blade with two faces
    const tx = x + lean * h, ty = y - h, m = x + w * 0.12, sh = h * 0.16;
    poly(c, [[x - w, y], [x - w * 0.86 + lean * h * 0.8, ty + sh * 1.6], [tx, ty], [m, y + w * 0.14]]); c.fillStyle = lin(c, 0, ty, 0, y, [[0, P.lit], [1, P.mid]]); c.fill();
    poly(c, [[m, y + w * 0.14], [tx, ty], [x + w * 0.8 + lean * h * 0.8, ty + sh], [x + w, y]]); c.fillStyle = lin(c, 0, ty, 0, y, [[0, P.mid], [1, P.sh]]); c.fill();
    c.strokeStyle = rgba('#ffffff', 0.7); c.lineWidth = Math.max(0.7, w * 0.07); seg(c, m, y + w * 0.1, tx, ty + 1);
  }
  function crevasse(c, R, x, y, w, h, tilt, P) { // an open gash seen from above the slope
    const up = [], lo = [], n = 12;
    for (let i = 0; i <= n; i++) {
      const u = i / n, b = Math.pow(Math.sin(u * Math.PI), 0.65), xx = x + (u - 0.5) * w, yy = y + (u - 0.5) * tilt * w + Math.sin(u * 5 + x) * h * 0.22;
      up.push([xx, yy - h * 0.5 * b + R.r(-0.08, 0.08) * h]); lo.push([xx + R.r(-2, 2), yy + h * 0.5 * b + R.r(-0.1, 0.1) * h]);
    }
    const out = up.concat(lo.slice().reverse());
    c.save(); poly(c, out); c.clip();
    c.fillStyle = lin(c, 0, y - h * 0.6, 0, y + h * 0.6, [[0, P.glow], [0.3, P.blue], [0.75, P.dark], [1, P.dark]]); c.fillRect(x - w, y - h * 2 - Math.abs(tilt * w), w * 2, h * 4 + Math.abs(tilt * w) * 2);
    for (let i = 0; i < w / 6; i++) { const u = R(), p = up[Math.min(n, Math.floor(u * n))]; c.fillStyle = rgba(R() < 0.5 ? '#ffffff' : P.dark, 0.13); poly(c, [[p[0], p[1] - 2], [p[0] + R.r(3, 9), p[1] - 2], [p[0] + R.r(0, 6), p[1] + h * R.r(0.3, 0.8)]]); c.fill(); }
    c.restore();
    c.lineWidth = Math.max(1, h * 0.09); c.strokeStyle = rgba(P.lip, 0.95); poly(c, lo, true); c.stroke();
    c.lineWidth = Math.max(0.7, h * 0.05); c.strokeStyle = rgba('#ffffff', 0.5); poly(c, up, true); c.stroke();
  }
  // Hairline crack in ice with the faint sheet going down under it. Flattened for the ground's perspective.
  function crack(c, R, x, y, ang, len, w, col, deep, depth) {
    const pts = [[x, y]]; let a = ang, l = 0;
    while (l < len) { const s = R.r(8, 26) * persp(y) * 1.4; a += R.r(-0.42, 0.42); x += Math.cos(a) * s; y += Math.sin(a) * s * 0.4; if (y < 306 || y > 640) break; pts.push([x, y]); l += s; }
    if (pts.length < 2) return;
    const d = 9 * persp(pts[0][1]) * (w + 0.4);
    c.fillStyle = rgba(deep, 0.07); poly(c, pts.concat(pts.slice().reverse().map((p) => [p[0] + d * 0.5, p[1] + d]))); c.fill();
    c.strokeStyle = rgba(col, 0.12); c.lineWidth = w * 4; poly(c, pts, true); c.stroke();
    c.strokeStyle = rgba(col, 0.5); c.lineWidth = w; c.stroke();
    if (depth > 0) for (const p of pts) if (R() < 0.3) crack(c, R, p[0], p[1], a + (R() < 0.5 ? 1 : -1) * R.r(0.5, 1.3), len * R.r(0.2, 0.5), w * 0.6, col, deep, depth - 1);
  }
  function drift(c, R, x, y, w, h, P) { // low snow bank
    soft(c, x + w * 0.08, y + h * 0.5, w * 0.62, h * 0.55, P.deep, 0.25);
    c.fillStyle = lin(c, 0, y - h, 0, y + h * 0.5, [[0, P.snow], [0.6, mix(P.snow, P.mid, 0.4)], [1, rgba(P.mid, 0)]]);
    c.beginPath(); c.moveTo(x - w * 0.5, y + h * 0.3); c.bezierCurveTo(x - w * 0.3, y - h * 0.2, x - w * 0.18, y - h, x + w * 0.05, y - h * 0.8); c.bezierCurveTo(x + w * 0.2, y - h * 0.6, x + w * 0.35, y, x + w * 0.5, y + h * 0.3); c.quadraticCurveTo(x, y + h * 0.75, x - w * 0.5, y + h * 0.3); c.fill();
  }
  function peak(c, R, x, base, w, h, P) { // snow mountain: lit side + jagged shadow side
    const L = [], S = [], n = 7, top = [x, base - h];
    for (let i = 1; i <= n; i++) L.push([x - w * Math.pow(i / n, 1.12) + R.r(-3, 3), base - h * (1 - i / n) + R.r(-2, 2)]);
    for (let i = 1; i <= n; i++) S.push([x + w * Math.pow(i / n, 1.12) + R.r(-3, 3), base - h * (1 - i / n) + R.r(-2, 2)]);
    const mid = []; for (let i = 1; i <= n; i++) mid.push([x + w * 0.16 * (i / n) * (1 + (i % 2 ? 1.3 : -0.9)), base - h * (1 - i / n)]);
    c.fillStyle = lin(c, 0, base - h, 0, base, [[0, P.lit], [1, P.mist]]); poly(c, [top].concat(L, mid.slice().reverse())); c.fill();
    c.fillStyle = lin(c, 0, base - h, 0, base, [[0, P.sh], [1, P.mist]]); poly(c, [top].concat(S, mid.slice().reverse())); c.fill();
    for (let i = 0; i < 5; i++) { const u = R.r(0.25, 0.8), px = x - w * u * R.r(0.2, 0.75), py = base - h * (1 - u); c.fillStyle = rgba(P.sh, 0.4); poly(c, [[px, py], [px + w * 0.07, py + h * 0.05], [px - w * 0.05, py + h * 0.22]]); c.fill(); }
  }
  // Two little pieces of the expedition, for scale and a warm accent.
  function lamp(c, x, y, s, flag) {
    soft(c, x, y, 9 * s, 3 * s, '#12305a', 0.45);
    c.strokeStyle = '#2b3350'; c.lineWidth = 2.2 * s; seg(c, x, y, x, y - 34 * s);
    c.strokeStyle = '#8d97b8'; c.lineWidth = 0.8 * s; seg(c, x - 0.6 * s, y - 2, x - 0.6 * s, y - 33 * s);
    if (flag) { c.fillStyle = '#ef7a3c'; poly(c, [[x, y - 34 * s], [x + 15 * s, y - 29 * s], [x, y - 24 * s]]); c.fill(); c.fillStyle = '#c9582a'; poly(c, [[x, y - 29 * s], [x + 15 * s, y - 29 * s], [x, y - 24 * s]]); c.fill(); }
    const ly = y - (flag ? 18 : 34) * s;
    glow(c, x, ly, 15 * s, '#ffc46a', 0.45); c.fillStyle = '#2b3350'; c.fillRect(x - 3.4 * s, ly - 5 * s, 6.8 * s, 10 * s); c.fillStyle = '#ffe6a8'; c.fillRect(x - 2.2 * s, ly - 3.4 * s, 4.4 * s, 6.8 * s);
  }
  function dome(c, x, y, s, P) { // half-buried round shelter with a lit porthole
    soft(c, x + 8 * s, y + 2, 66 * s, 9 * s, P.deep, 0.5);
    c.fillStyle = lin(c, x - 46 * s, 0, x + 46 * s, 0, [[0, '#f4efe6'], [0.5, '#c4cddc'], [1, '#7f93b4']]); c.beginPath(); c.arc(x, y, 44 * s, Math.PI, 0); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(60,84,124,0.45)'; c.lineWidth = 1.1 * s;
    for (const k of [0.35, 0.72]) { c.beginPath(); c.ellipse(x, y, 44 * s * k, 44 * s, 0, Math.PI, TAU); c.stroke(); }
    c.beginPath(); c.arc(x, y, 44 * s, Math.PI * 1.17, Math.PI * 1.83); c.closePath(); c.stroke();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 45.5 * s, Math.PI * 1.2, Math.PI * 1.72); c.quadraticCurveTo(x + 8 * s, y - 28 * s, x - 6 * s, y - 32 * s); c.quadraticCurveTo(x - 20 * s, y - 20 * s, x - 37 * s, y - 27 * s); c.fill();
    c.fillStyle = '#d3672f'; c.fillRect(x + 4 * s, y - 21 * s, 22 * s, 21 * s); c.fillStyle = '#ef8a4a'; c.fillRect(x + 4 * s, y - 21 * s, 22 * s, 4 * s); c.fillStyle = '#3a3048'; c.fillRect(x + 8 * s, y - 15 * s, 14 * s, 15 * s);
    glow(c, x - 17 * s, y - 13 * s, 22 * s, '#ffc46a', 0.7); c.fillStyle = '#3a4668'; ell(c, x - 17 * s, y - 13 * s, 7.4 * s, 7.4 * s); c.fill(); c.fillStyle = '#ffe2a0'; ell(c, x - 17 * s, y - 13 * s, 5.4 * s, 5.4 * s); c.fill();
    c.strokeStyle = '#3a4668'; c.lineWidth = 1.3 * s; seg(c, x - 22 * s, y - 13 * s, x - 12 * s, y - 13 * s); seg(c, x + 16 * s, y - 40 * s, x + 16 * s, y - 72 * s); seg(c, x + 10 * s, y - 62 * s, x + 22 * s, y - 62 * s); seg(c, x + 12 * s, y - 68 * s, x + 20 * s, y - 68 * s);
    c.fillStyle = P.snow; smooth(c, [[x - 66 * s, y + 5 * s], [x - 44 * s, y - 7 * s], [x - 30 * s, y - 3 * s], [x - 4 * s, y - 2 * s], [x + 3 * s, y + 5 * s], [x - 30 * s, y + 9 * s]]); c.fill();
    smooth(c, [[x + 26 * s, y + 5 * s], [x + 32 * s, y - 6 * s], [x + 48 * s, y - 9 * s], [x + 70 * s, y + 4 * s], [x + 48 * s, y + 8 * s]]); c.fill();
  }

  // ---------------------------------------------------------------------- live helpers (cached sprites)
  const SPR = {};
  function gspr(col) { // soft round glow
    if (!SPR[col]) { const s = SPR[col] = mk(64, 64), x = s.getContext('2d'); x.fillStyle = rad(x, 32, 32, 0, 32, [[0, rgba(col, 1)], [0.35, rgba(col, 0.45)], [1, rgba(col, 0)]]); x.fillRect(0, 0, 64, 64); }
    return SPR[col];
  }
  function lglow(c, x, y, rx, ry, col, a) { if (a <= 0.004) return; c.globalAlpha = clamp01(a); c.drawImage(gspr(col), x - rx, y - ry, rx * 2, ry * 2); }
  function flakes(R, n) { const L = []; for (let i = 0; i < n; i++) L.push({ x: R.r(0, W), y: R.r(0, H), s: R.r(0.8, 2.4), v: R.r(14, 34), w: R.r(5, 16), p: R.r(0, TAU), f: R.r(0.4, 1.1) }); return L; }
  function snow(c, L, t, wind, col, a) {
    c.globalAlpha = a; c.fillStyle = col; c.beginPath();
    for (const f of L) {
      const m = f.s / 1.6, x = ((((f.x + wind * m * t + Math.sin(t * f.f + f.p) * f.w) % (W + 20)) + W + 20) % (W + 20)) - 10, y = ((f.y + f.v * m * t) % (H + 20)) - 10;
      c.moveTo(x + f.s, y); c.arc(x, y, f.s, 0, TAU);
    }
    c.fill();
  }
  function glints(c, L, t, col) { // short star-shaped flashes, one after another
    c.fillStyle = col;
    for (const g of L) { const k = ((t + g.p) % g.T) / g.d; if (k > 1) continue; const s = Math.sin(k * Math.PI); c.globalAlpha = s * 0.95; c.beginPath(); star4(c, g.x, g.y, g.r * (0.5 + 0.5 * s)); c.fill(); }
  }
  const mkGlints = (R, pts, r0, r1) => pts.map((p) => ({ x: p[0], y: p[1], r: R.r(r0, r1), p: R.r(0, 9), T: R.r(4, 8), d: R.r(0.7, 1.3) }));
  function spindrift(c, L, t, col, a) { // snow smoke sliding over the ground
    for (const s of L) { const k = ((t * s.v + s.p) % 1 + 1) % 1; lglow(c, lerp(-160, W + 160, k), s.y + Math.sin(k * 9 + s.p * 6) * 5, s.w, s.h, col, a * Math.sin(k * Math.PI)); }
  }
  const mkDrift = (R, n) => { const L = []; for (let i = 0; i < n; i++) L.push({ y: R.r(312, 585), v: R.r(0.03, 0.065), p: R(), w: R.r(90, 170), h: R.r(5, 11) }); return L; };

  // ====================================================================== ice_0 · the frozen landing lake
  const L0 = { sun: [292, 196], ice: { lit: '#e6f8fb', mid: '#9ed3e6', sh: '#6aa6cb', deep: '#3a78aa', snow: '#fbfdff' }, far: { lit: '#dcedf4', mid: '#b4d5e6', sh: '#94bdd8', deep: '#86b2d0', snow: '#f6fbfd' } };
  function paintLake(c, rnd) {
    const R = mkR(rnd, 8101), P = L0.ice, F = L0.far, [sx, sy] = L0.sun;
    c.fillStyle = lin(c, 0, 0, 0, 306, [[0, '#5b97cc'], [0.35, '#8fc0e0'], [0.7, '#cfe4ea'], [1, '#f7e6d2']]); c.fillRect(0, 0, W, 310);
    // high thin ice cloud
    for (let i = 0; i < 26; i++) { const x = R.r(-60, W), y = R.r(48, 210), w = R.r(90, 260); c.strokeStyle = rgba('#ffffff', R.r(0.08, 0.3)); c.lineWidth = R.r(1, 7); c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + w * 0.3, y - R.r(4, 14), x + w * 0.6, y - R.r(0, 10), x + w, y - R.r(8, 24)); c.stroke(); }
    // the low sun, its ring and its two mock suns
    glow(c, sx, sy, 290, '#ffeccb', 0.42);
    for (const [r, w, a] of [[122, 13, 0.16], [118, 4, 0.34]]) { c.strokeStyle = rgba('#fffaf0', a); c.lineWidth = w; c.beginPath(); c.arc(sx, sy, r, 0, TAU); c.stroke(); }
    c.strokeStyle = rgba('#ffb98a', 0.28); c.lineWidth = 3; c.beginPath(); c.arc(sx, sy, 113, 0, TAU); c.stroke();
    c.strokeStyle = rgba('#ffffff', 0.3); c.lineWidth = 3; c.beginPath(); c.arc(sx, sy - 190, 74, Math.PI * 0.26, Math.PI * 0.74); c.stroke();
    c.fillStyle = lin(c, sx - 210, 0, sx + 210, 0, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,0.5)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(sx - 210, sy - 2, 420, 4);
    c.fillStyle = lin(c, 0, sy - 130, 0, sy + 110, [[0, 'rgba(255,248,226,0)'], [0.55, 'rgba(255,248,226,0.6)'], [1, 'rgba(255,248,226,0)']]); c.fillRect(sx - 6, sy - 130, 12, 240);
    for (const d of [-1, 1]) { glow(c, sx + d * 119, sy, 22, '#fff4dc', 0.7); glow(c, sx + d * 112, sy, 11, '#ff9f66', 0.6); glow(c, sx + d * 127, sy, 10, '#9fdcff', 0.7); }
    glow(c, sx, sy, 50, '#fffbe8', 0.75); c.fillStyle = '#fffdf4'; ell(c, sx, sy, 19, 19); c.fill();
    // far ranges
    const M1 = { lit: '#f1f3f2', sh: '#a9cade', mist: '#d5e5ea' }, M2 = { lit: '#f7fbfb', sh: '#8dbad6', mist: '#c3dde8' };
    for (const [x, w, h] of [[40, 130, 78], [180, 110, 52], [410, 120, 66], [500, 90, 92], [905, 140, 118], [800, 120, 80]]) peak(c, R, x, 304, w, h, M1);
    for (const [x, w, h] of [[-10, 120, 104], [120, 96, 62], [450, 92, 50], [955, 110, 90]]) peak(c, R, x, 304, w, h, M2);
    c.fillStyle = lin(c, 0, 250, 0, 304, [[0, 'rgba(244,240,228,0)'], [1, 'rgba(244,240,228,0.65)']]); c.fillRect(0, 250, W, 55);
    // ice cliffs along the far shore
    cliff(c, R, 330, 640, (x) => 268 + Math.sin(x * 0.021) * 8 - sstep(520, 640, x) * 20, 304, F, { w0: 7, w1: 20, j: 4, snow: 4, strata: 3 });
    cliff(c, R, 770, 975, (x) => 214 - sstep(770, 900, x) * 42 + Math.sin(x * 0.045) * 10, 304, { lit: '#e2f4f8', mid: '#a6d3e6', sh: '#79b0d0', deep: '#558fbb', snow: '#fbfdff' }, { j: 8, snow: 8 });
    // 凝浪: a swell behind, then the breaking wave itself
    wave(c, R, (x, y) => [760 + (x - 512) * 0.55, 306 + (y - 306) * 0.62], ['#eef9fb', '#c0e3ee', '#95cade', '#7fbdd6'], 9);
    wave(c, R, (x, y) => [x, y], ['#ffffff', '#d6f3f8', '#9fdeea', '#5cbbd8', '#2f8fc0', '#2474ae'], 17, true);
    blocks(c, R, 20, 520, 900, 308, 4, 11, P);
    // left shore: low cliff, shelter
    cliff(c, R, -10, 236, (x) => 236 + sstep(30, 236, x) * 58 + Math.sin(x * 0.06) * 4, 306, P, { j: 6, snow: 8 });
    // ---- the lake (walkable)
    c.fillStyle = lin(c, 0, 303, 0, H, [[0, '#d9ecef'], [0.09, '#a9d0de'], [0.35, '#7fb3ce'], [0.75, '#6299bd'], [1, '#4d82aa']]); c.fillRect(0, 303, W, H - 303);
    const src = mk(W, 200); src.getContext('2d').drawImage(c.canvas, 0, 100, W, 204, 0, 0, W, 200);
    const ref = mk(W, 110), rx = ref.getContext('2d'); rx.translate(0, 110); rx.scale(1, -0.55); rx.drawImage(src, 0, 0); rx.setTransform(1, 0, 0, 1, 0, 0);
    rx.globalCompositeOperation = 'destination-in'; rx.fillStyle = lin(rx, 0, 0, 0, 104, [[0, 'rgba(0,0,0,0.5)'], [0.6, 'rgba(0,0,0,0.22)'], [1, 'rgba(0,0,0,0)']]); rx.fillRect(0, 0, W, 110);
    c.drawImage(ref, 0, 305);
    lightPath(c, sx, 307, sx + 20, 520, 30, 70, '#fff0cc', 0.62); // sun path
    for (let i = 0; i < 46; i++) { const y = 312 + Math.pow(R(), 0.8) * 280, s = persp(y); soft(c, R.r(-40, W + 40), y, R.r(60, 190) * s, R.r(5, 13) * s, i % 2 ? '#4a86ae' : '#b8dfe8', R.r(0.14, 0.32)); } // clear and cloudy ice
    for (let i = 0; i < 70; i++) { const y = 310 + Math.pow(R(), 0.9) * 286, s = persp(y), x = R.r(-40, W), w = R.r(30, 130) * s; c.strokeStyle = rgba('#ffffff', R.r(0.06, 0.2)); c.lineWidth = R.r(0.6, 1.8) * s; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 2, x + w, y + R.r(-2, 2)); c.stroke(); } // wind polish
    for (const [x, y, a, l, w] of [[-10, 398, 0.1, 460, 1.5], [970, 352, 3.05, 380, 1.1], [560, 604, -1.5, 260, 1.7], [300, 330, 0.3, 240, 0.8], [980, 520, 3.3, 420, 1.7], [180, 610, -1.1, 230, 1.7], [620, 380, 0.6, 210, 1.1]]) crack(c, R, x, y, a, l, w, '#f4fdff', '#cdf2f8', 2);
    // breath of the lake: gas bubbles frozen in stacks
    for (const [x, y] of [[398, 532], [424, 548], [372, 552], [640, 574], [664, 566], [252, 578], [812, 562], [548, 336], [574, 330]]) for (let k = 5; k >= 0; k--) { const s = persp(y) * (4 + ((k * 7 + x) % 5) * 1.7); c.fillStyle = rgba('#e8fbff', 0.1 + 0.055 * (5 - k)); ell(c, x + k * 1.2, y + k * 5 * persp(y), s, s * 0.42); c.fill(); }
    // snow lying on the ice, thicker along the shores
    for (let i = 0; i < 15; i++) drift(c, R, R.r(-20, W + 20), R.r(309, 322), R.r(70, 170), R.r(4, 8), P);
    for (const [x, y, w, h] of [[232, 402, 90, 6], [468, 440, 110, 8], [610, 508, 130, 9], [330, 478, 80, 6], [792, 372, 100, 6], [850, 498, 120, 9], [160, 556, 120, 10]]) drift(c, R, x, y, w, h, Object.assign({}, P, { snow: '#d6ebf2', mid: '#92c0d6' }));
    dome(c, 142, 304, 0.95, P);
    // cleared landing pad and the lamp way to the far gate
    soft(c, 122, 462, 136, 40, '#2c5f8c', 0.35); c.fillStyle = lin(c, 0, 428, 0, 496, [[0, '#6d9fbf'], [1, '#547fa6']]); ell(c, 122, 460, 116, 33); c.fill();
    c.strokeStyle = 'rgba(240,252,255,0.75)'; c.lineWidth = 3; ell(c, 122, 460, 112, 31.5); c.stroke(); c.strokeStyle = 'rgba(239,122,60,0.75)'; c.lineWidth = 2; c.setLineDash([16, 11]); ell(c, 122, 460, 94, 26); c.stroke(); c.setLineDash([]);
    for (const p of L0.pad) { c.fillStyle = '#2b3350'; ell(c, p[0], p[1] + 1.4, 4.6, 2.2); c.fill(); c.fillStyle = '#ffe2a0'; ell(c, p[0], p[1], 3, 1.6); c.fill(); }
    for (const p of L0.lamps) lamp(c, p[0], p[1], 0.62 * p[2], p[3]);
    // foreground: rafted ice in the corners
    c.fillStyle = lin(c, 0, 540, 0, 600, [[0, '#f2fafc'], [1, '#a4cbdf']]); smooth(c, [[-40, 640], [-40, 548], [22, 548], [70, 574], [130, 588], [190, 612], [120, 640]]); c.fill();
    shard(c, 26, 566, 17, 62, 0.22, P); shard(c, 62, 580, 12, 40, 0.42, P); shard(c, -2, 574, 16, 46, -0.1, P);
    c.fillStyle = lin(c, 0, 545, 0, 600, [[0, '#f2fafc'], [1, '#9cc4dc']]); smooth(c, [[1000, 640], [1000, 540], [930, 550], [876, 576], [800, 592], [760, 616], [860, 640]]); c.fill();
    shard(c, 936, 562, 18, 70, -0.2, P); shard(c, 896, 580, 12, 44, -0.45, P); shard(c, 964, 574, 18, 50, 0.08, P);
    c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = rad(c, sx, sy, 10, 520, [[0, 'rgba(255,236,196,0.24)'], [1, 'rgba(255,236,196,0)']]); c.fillRect(0, 0, W, H); c.restore();
    vignette(c, 0.3, '#143a68');
  }
  L0.pad = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const a = (k / 8) * TAU + 0.2; return [122 + Math.cos(a) * 112, 460 + Math.sin(a) * 31.5]; });
  L0.lamps = [[290, 402, 1.05, 1], [512, 394, 1.05, 0], [776, 398, 1.05, 1]];
  function wave(c, R, f, cols, n, detail) {
    const q = (l) => cubics(l.map((p) => f(p[0], p[1])));
    const back = q([[930, 306], [790, 296], [768, 116], [640, 106], [566, 100], [522, 136], [506, 204]]);
    const inner = q([[566, 306], [668, 286], [716, 214], [660, 168], [618, 136], [552, 148], [510, 206]]);
    const edge = flowIce(c, R, back, inner, cols, { n, wob: 0.015, line: '#ffffff', dark: '#1f6ea6' });
    if (!detail) return;
    // light coming through the thin crest
    c.save(); poly(c, edge.concat(Array.from({ length: 41 }, (_, i) => inner(1 - i / 40)))); c.clip();
    c.globalCompositeOperation = 'screen'; glow(c, 600, 140, 130, '#8ff4ee', 0.55); c.globalCompositeOperation = 'multiply'; soft(c, 640, 300, 130, 60, '#6fb0d4', 0.6); c.restore();
    // snow on the back of the wave, torn into fingers
    c.fillStyle = '#ffffff'; const s = []; for (let i = 0; i <= 46; i++) s.push(back(0.02 + (i / 46) * 0.8));
    c.beginPath(); s.forEach((p, i) => (i ? c.lineTo(p[0] + 1, p[1] - 2) : c.moveTo(p[0], p[1])));
    for (let i = 45; i > 0; i -= 1) { const u = 0.02 + (i / 46) * 0.8, a = back(u), b = inner(u), k = (i % 3 === 0 ? 0.2 : 0.07) * (0.6 + R() * 0.7); c.lineTo(lerp(a[0], b[0], k), lerp(a[1], b[1], k)); }
    c.closePath(); c.fill();
    for (let i = 0; i < 26; i++) { const u = 0.6 + 0.4 * (i / 25), p = inner(u); icicle(c, p[0], p[1], R.r(1.8, 4.2), R.r(8, 34) * (0.6 + 0.6 * Math.sin((i / 25) * Math.PI)), '#e6fcff', '#7fcfe4'); }
  }
  let D0 = null;
  function liveLake(c, t, rnd) {
    if (!D0) { const R = mkR(rnd, 8102); D0 = { fl: flakes(R, 64), dr: mkDrift(R, 6), gl: mkGlints(R, [[566, 112], [624, 108], [700, 152], [760, 240], [520, 176], [850, 214], [905, 180], [60, 232], [420, 268], [330, 372], [560, 452], [742, 542], [250, 520], [880, 440], [30, 510], [930, 498]], 5, 10) }; }
    const [sx, sy] = L0.sun, b = 0.5 + 0.5 * Math.sin(t * 0.7);
    c.globalCompositeOperation = 'lighter';
    lglow(c, sx, sy, 110, 110, '#ffe9bc', 0.05 + 0.07 * b);
    lglow(c, sx - 119, sy, 24, 24, '#ffeccc', 0.3 * (1 - b)); lglow(c, sx + 119, sy, 24, 24, '#ffeccc', 0.3 * b);
    lglow(c, 610, 142, 70, 42, '#8ff4ee', 0.12 + 0.1 * Math.sin(t * 0.9));
    lglow(c, 126, 292, 26, 26, '#ffc46a', 0.25 + 0.08 * Math.sin(t * 5.3));
    L0.pad.forEach((p, i) => lglow(c, p[0], p[1], 13, 8, '#ffcf7a', 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.2 - i * 0.785), 3)));
    L0.lamps.forEach((p, i) => { const s = 0.62 * p[2]; lglow(c, p[0], p[1] - (p[3] ? 18 : 34) * s, 17, 17, '#ffb45a', 0.26 + 0.1 * Math.sin(t * 4 + i * 2)); });
    c.globalCompositeOperation = 'source-over';
    spindrift(c, D0.dr, t, '#ffffff', 0.3);
    glints(c, D0.gl, t, '#ffffff');
    snow(c, D0.fl, t, 16, '#ffffff', 0.85);
  }

  // ====================================================================== ice_1 · the crevasse field
  const L1 = { ice: { lit: '#c4e6f4', mid: '#7fb2d8', sh: '#5580b8', deep: '#2c4a8a', snow: '#e2ecfb' }, rift: { glow: '#7feaf4', blue: '#2286c8', dark: '#0c2358', lip: '#d8eefb' }, moon: [664, 226], lamps: [[172, 424, 1.12, 1], [272, 418, 1.1, 0], [598, 440, 1.12, 1], [694, 440, 1, 0], [826, 546, 1.3, 1]],
    way: [[128, 452], [200, 440], [284, 446], null, [418, 446], [500, 432], [610, 438], [700, 430], [782, 420], null, [800, 516], [838, 544]], mask: null };
  function paintRift(c, rnd) {
    const R = mkR(rnd, 8201), P = L1.ice, V = L1.rift, [mx, my] = L1.moon;
    c.fillStyle = lin(c, 0, 0, 0, 312, [[0, '#0d1a44'], [0.4, '#1f3a72'], [0.72, '#4a6aa4'], [0.9, '#a493bc'], [1, '#e0aeb4']]); c.fillRect(0, 0, W, 320);
    for (let i = 0; i < 260; i++) { const y = 40 + Math.pow(R(), 1.5) * 190, r = R() < 0.1 ? R.r(1.4, 2) : R.r(0.5, 1.2); c.fillStyle = rgba(R() < 0.25 ? '#bfe6ff' : '#ffffff', R.r(0.3, 0.95) * (1 - (y - 40) / 210)); c.fillRect(R.r(0, W), y, r, r); }
    glow(c, mx, my, 170, '#ffe8dc', 0.42); c.fillStyle = lin(c, mx - 34, my - 34, mx + 34, my + 34, [[0, '#fffaf0'], [0.6, '#f6e4dc'], [1, '#d0b8cc']]); ell(c, mx, my, 36, 36); c.fill();
    c.fillStyle = 'rgba(180,150,180,0.32)'; for (const m of [[-12, -10, 8], [10, 4, 11], [-6, 16, 5], [16, -16, 4], [-20, 6, 4]]) { ell(c, mx + m[0], my + m[1], m[2], m[2] * 0.9); c.fill(); }
    // everything in front of the sky goes on its own layer, so that the aurora can pass behind it
    const land = mk(W, H), l = land.getContext('2d'); l.lineJoin = l.lineCap = 'round';
    const M = { lit: '#8ea6d2', sh: '#4a649e', mist: '#8f94c0' };
    for (const [x, w, h] of [[300, 120, 78], [400, 130, 110], [470, 100, 64], [230, 100, 60], [860, 130, 84]]) peak(l, R, x, 306, w, h, M);
    // the broken slope: snow shoulders with open crevasses between them
    const slope = (pts, a, b) => { l.fillStyle = lin(l, 0, 214, 0, 326, [[0, a], [1, b]]); smooth(l, pts); l.fill(); };
    slope([[-60, 360], [-60, 186], [30, 178], [120, 192], [220, 226], [330, 262], [460, 284], [620, 300], [620, 360]], '#b4ccee', '#6a8fc9');
    slope([[1020, 360], [1020, 184], [950, 190], [860, 232], [760, 270], [620, 292], [520, 302], [520, 360]], '#a6bfe6', '#6385c1');
    for (const [x, y, w, h, t] of [[-6, 206, 120, 15, 0.1], [96, 218, 130, 17, 0.2], [20, 238, 190, 24, 0.09], [190, 252, 170, 21, 0.17], [66, 274, 230, 27, 0.05], [322, 284, 150, 15, 0.09], [962, 212, 110, 16, -0.2], [880, 246, 140, 18, -0.2], [956, 262, 170, 24, -0.08], [800, 278, 130, 13, -0.12], [900, 296, 190, 17, -0.04]]) crevasse(l, R, x, y, w, h, t, V);
    for (let i = 0; i < 26; i++) { const x = R() < 0.5 ? R.r(0, 420) : R.r(760, 960), y = 250 + R.r(0, 52); l.strokeStyle = rgba('#f0f6ff', R.r(0.15, 0.4)); l.lineWidth = R.r(0.8, 2); l.beginPath(); l.moveTo(x, y); l.quadraticCurveTo(x + 30, y - R.r(2, 6), x + R.r(50, 90), y + R.r(0, 5)); l.stroke(); }
    // seracs: leaning towers of the icefall
    for (const [x, y, w, h, k] of [[150, 208, 12, 40, 0.1], [172, 214, 9, 26, 0.24], [904, 222, 12, 40, -0.12], [928, 212, 15, 58, 0.04]]) shard(l, x, y, w, h, k, P);
    // the great arch, with a smaller one behind it on each side
    // the great arch, and the stumps of one that fell
    horn(l, R, [[96, 314], [70, 250], [92, 150], [196, 118]], [[186, 314], [150, 250], [146, 186], [196, 118]]);
    horn(l, R, [[392, 314], [396, 262], [376, 216], [326, 190]], [[326, 314], [350, 270], [350, 232], [326, 190]]);
    blocks(l, R, 9, 196, 326, 316, 6, 15, P);
    arch(l, R, [[436, 322], [486, 236], [470, 116], [604, 84], [752, 50], [846, 128], [908, 322]], [[552, 322], [566, 250], [572, 172], [650, 154], [730, 138], [774, 214], [778, 322]], ['#f4f9ff', '#c8e2f6', '#98c4e8', '#6fa6da', '#4f9fd6', '#63cfe6'], 13, 1);
    // ---- the snowfield (walkable)
    const top = []; for (let x = -20; x <= W + 20; x += 20) top.push([x, 312 + Math.sin(x * 0.013) * 4 + Math.sin(x * 0.05) * 1.2]);
    poly(l, [[-20, 620]].concat(top, [[W + 20, 620]])); l.fillStyle = lin(l, 0, 306, 0, H, [[0, '#a6bfe6'], [0.12, '#86a4d6'], [0.45, '#6b8ac4'], [0.8, '#5570ae'], [1, '#435a98']]); l.fill();
    l.strokeStyle = rgba('#f4f8ff', 0.7); l.lineWidth = 2; poly(l, top, true); l.stroke();
    lightPath(l, 668, 318, 640, 500, 105, 190, '#ffe4e2', 0.3); // moonlight through the arch
    for (let i = 0; i < 40; i++) { const y = 322 + Math.pow(R(), 0.85) * 270, s = persp(y); soft(l, R.r(-40, W + 40), y, R.r(70, 190) * s, R.r(6, 14) * s, i % 2 ? '#40609e' : '#b0caee', R.r(0.14, 0.3)); }
    for (let i = 0; i < 120; i++) { // wind ripples in the snow
      const y = 324 + Math.pow(R(), 0.9) * 270, s = persp(y), x = R.r(-40, W), w = R.r(26, 90) * s;
      l.fillStyle = rgba('#e6f0ff', R.r(0.08, 0.24)); l.beginPath(); l.moveTo(x, y); l.quadraticCurveTo(x + w * 0.4, y - 5 * s, x + w, y); l.quadraticCurveTo(x + w * 0.45, y - 1.5 * s, x, y); l.fill();
    }
    for (const [x, y, a, len, w] of [[-10, 470, 0.05, 330, 1.2], [970, 440, 3.2, 300, 1.1], [420, 604, -1.2, 200, 1.4], [700, 604, -1.8, 200, 1.4], [240, 336, 0.5, 170, 0.8]]) crack(l, R, x, y, a, len, w, '#bdf2fa', '#5fc8ea', 1);
    crevasse(l, R, 250, 323, 330, 9, 0.004, V); crevasse(l, R, 872, 322, 180, 8, -0.01, V); // the gash at the foot of the slope
    blocks(l, R, 9, 448, 560, 326, 4, 10, P); blocks(l, R, 9, 780, 892, 326, 4, 10, P);
    for (const [x, y, w, h] of [[250, 446, 110, 7], [560, 470, 140, 9], [850, 500, 120, 9], [400, 540, 130, 9], [120, 520, 110, 8]]) drift(l, R, x, y, w, h, { snow: '#a4bfe8', mid: '#7896d0', deep: '#34508e' });
    L1.way.forEach((q, i) => { const o = L1.way[i - 1]; if (!q || !o) return; const n = Math.round(Math.hypot(q[0] - o[0], q[1] - o[1]) / 20); for (let k = 0; k < n; k++) { const x = lerp(o[0], q[0], k / n), y = lerp(o[1], q[1], k / n) + (k % 2 ? 3 : -3), s = persp(y); l.fillStyle = 'rgba(50,76,136,0.4)'; ell(l, x, y, 5.4 * s, 2.2 * s, -0.1); l.fill(); l.fillStyle = 'rgba(230,240,255,0.3)'; ell(l, x + 1, y + 2.2 * s, 5 * s, 1 * s); l.fill(); } }); // the trodden way, over the two bridges of js/terrain.js (glacia_2)
    for (const p of L1.lamps) lamp(l, p[0], p[1], 0.66 * p[2], p[3]);
    // foreground: the edge of an open crevasse, and blades in the corners
    crevasse(l, R, 500, 612, 640, 74, 0.006, V);
    l.fillStyle = lin(l, 0, 540, 0, 600, [[0, '#b8d0f2'], [1, '#5f7fc0']]); smooth(l, [[-40, 640], [-40, 534], [26, 540], [84, 566], [150, 590], [180, 620], [90, 640]]); l.fill();
    shard(l, 30, 562, 19, 78, 0.2, P); shard(l, 70, 580, 13, 46, 0.44, P); shard(l, -2, 572, 18, 56, -0.06, P);
    l.fillStyle = lin(l, 0, 540, 0, 600, [[0, '#b0c8ee'], [1, '#5876b8']]); smooth(l, [[1000, 640], [1000, 530], [936, 542], [880, 572], [830, 600], [850, 640]]); l.fill();
    shard(l, 930, 564, 20, 84, -0.18, P); shard(l, 890, 584, 12, 44, -0.44, P); shard(l, 962, 576, 18, 54, 0.1, P);
    c.drawImage(land, 0, 0);
    c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = rad(c, mx, my, 10, 420, [[0, 'rgba(255,214,206,0.2)'], [1, 'rgba(255,214,206,0)']]); c.fillRect(0, 0, W, H); c.restore();
    vignette(c, 0.4, '#070f30');
    // keep the finished picture of the land (above the snowfield) for the live layer
    const top0 = L1.mask = mk(W, 326), m = top0.getContext('2d'); m.drawImage(c.canvas, 0, 0); m.globalCompositeOperation = 'destination-in'; m.drawImage(land, 0, 0);
  }
  // ice does not break along a clean curve: push the outline in and out in steps, but keep the feet
  function rough(f, amp, ph) { return (u) => { const p = f(u), q = f(Math.min(1, u + 0.01)), o = f(Math.max(0, u - 0.01)), dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, v = u * 15 + ph, i = Math.floor(v), h = (n) => { const s = Math.sin(n * 91.7 + ph * 13.1) * 437.5; return (s - Math.floor(s)) * 2 - 1; }, k = amp * lerp(h(i), h(i + 1), v - i) * Math.min(1, u * 12, (1 - u) * 12); return [p[0] - (dy / l) * k, p[1] + (dx / l) * k]; }; }
  function facets(c, R, A, B, n, foot) { // broken faces: light on top, shade below
    for (let i = 0; i < n; i++) {
      const u = R.r(0.02, 0.96), du = R.r(0.02, 0.055), k = R.r(0.02, 0.7), dk = R.r(0.12, 0.34), at = (uu, kk) => { const p = A(clamp01(uu)), q = B(clamp01(uu)); return [lerp(p[0], q[0], kk), lerp(p[1], q[1], kk)]; };
      const lit = R() < 0.55; c.fillStyle = rgba(lit ? '#ffffff' : '#2f64ac', lit ? R.r(0.14, 0.34) : R.r(0.1, 0.24)); poly(c, [at(u, k), at(u + du, k + dk * 0.15), at(u + du * R.r(0.7, 1.2), k + dk), at(u - du * 0.3, k + dk * 0.8)]); c.fill();
    }
  }
  function horn(c, R, a, b) { // what is left standing of a fallen arch
    const A = rough(cubics(a), 4, 2.2), B = rough(cubics(b), 3, 5.7), P = L1.ice;
    soft(c, (a[0][0] + b[0][0]) / 2, a[0][1], Math.abs(a[0][0] - b[0][0]) * 0.9, 9, P.deep, 0.5);
    flowIce(c, R, A, B, ['#eef6ff', '#b4d4f0', '#7fafdc', '#5a9ad0', '#6fd0e6'], { n: 8, wob: 0.03, dark: '#2c5aa0', shade: (x, col) => lin(x, 0, a[3][1], 0, a[0][1], [[0, col], [0.5, col], [1, mix(col, '#5474b0', 0.5)]]) });
    facets(c, R, A, B, 14);
    c.fillStyle = '#f6faff'; c.beginPath(); for (let i = 0; i <= 14; i++) { const p = A(0.42 + 0.58 * i / 14); i ? c.lineTo(p[0], p[1] - 3) : c.moveTo(p[0], p[1]); } for (let i = 14; i >= 0; i--) { const u = 0.42 + 0.58 * i / 14, p = A(u), q = B(u), k = i % 3 ? 0.12 : 0.3; c.lineTo(lerp(p[0], q[0], k), lerp(p[1], q[1], k)); } c.closePath(); c.fill();
    for (let i = 0; i < 6; i++) { const p = B(R.r(0.6, 0.95)); icicle(c, p[0], p[1], 1.8, R.r(6, 18), '#e4fbff', '#74b8e0'); }
  }
  function arch(c, R, a, b, cols, n, big) {
    const A = rough(cubics(a), 5, 1.3), B = rough(cubics(b), 4, 4.1), foot = a[0][1], P = L1.ice;
    if (big) for (const x of [(a[0][0] + b[0][0]) / 2, (a[6][0] + b[6][0]) / 2]) soft(c, x, foot, 90, 12, P.deep, 0.5);
    flowIce(c, R, A, B, cols, { n, wob: 0.03, line: '#ffffff', dark: '#2c5aa0', shade: (x, col) => lin(x, 0, a[2][1], 0, foot, [[0, col], [0.6, col], [1, mix(col, '#5474b0', 0.5)]]) });
    facets(c, R, A, B, 46);
    // shade the right leg, away from the last light
    c.save(); const out = []; for (let i = 0; i <= 50; i++) out.push(A(i / 50)); for (let i = 50; i >= 0; i--) out.push(B(i / 50)); poly(c, out); c.clip();
    const xr = a[6][0]; c.fillStyle = lin(c, lerp(a[0][0], xr, 0.45), 0, xr, 0, [[0, 'rgba(30,52,116,0)'], [1, 'rgba(30,52,116,0.42)']]); c.fillRect(a[0][0], 0, xr - a[0][0] + 20, foot);
    if (big) for (let i = 0; i < 16; i++) { const u = R.r(0.04, 0.96), k = R.r(0.1, 0.8), p = A(u), q = B(u), x = lerp(p[0], q[0], k), y = lerp(p[1], q[1], k); c.strokeStyle = rgba('#234e94', 0.35); c.lineWidth = R.r(0.8, 1.8); c.beginPath(); c.moveTo(x, y); c.lineTo(x + R.r(-9, 9), y + R.r(8, 16)); c.lineTo(x + R.r(-12, 12), y + R.r(20, 34)); c.stroke(); }
    c.restore();
    // cyan rim under the arch, snow on top, icicles
    c.strokeStyle = rgba('#a8f6fb', big ? 0.8 : 0.5); c.lineWidth = big ? 2.4 : 1.4; c.beginPath(); for (let i = 0; i <= 50; i++) { const p = B(i / 50); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke();
    const N = big ? 30 : 14; c.fillStyle = '#f6faff'; c.beginPath();
    for (let i = 0; i <= N; i++) { const u = lerp(0.2, 0.82, i / N), p = A(u), k = Math.sin((i / N) * Math.PI); i ? c.lineTo(p[0], p[1] - 5 * k) : c.moveTo(p[0], p[1]); }
    for (let i = N; i >= 0; i--) { const u = lerp(0.2, 0.82, i / N), p = A(u), q = B(u), k = Math.sin((i / N) * Math.PI) * (i % 3 ? 0.1 : 0.24) * R.r(0.7, 1.2); c.lineTo(lerp(p[0], q[0], k), lerp(p[1], q[1], k)); }
    c.closePath(); c.fill();
    for (let i = 0; i < (big ? 26 : 9); i++) { const u = lerp(0.3, 0.72, R()), p = B(u); icicle(c, p[0], p[1], big ? R.r(1.8, 4.4) : 1.6, (big ? R.r(8, 34) : R.r(4, 12)), '#e4fbff', '#74b8e0'); }
  }
  let D1 = null, AUR = null;
  function auroraStrip(cols) { // one soft vertical ray; neighbours overlap by half, so a curtain has no seams
    const s = mk(32, 128), x = s.getContext('2d'); x.fillStyle = lin(x, 0, 0, 0, 128, cols); x.fillRect(0, 0, 32, 128);
    x.globalCompositeOperation = 'destination-in'; x.fillStyle = lin(x, 0, 0, 32, 0, [[0, 'rgba(0,0,0,0)'], [0.5, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']]); x.fillRect(0, 0, 32, 128); return s;
  }
  function liveRift(c, t, rnd) {
    if (!D1) { const R = mkR(rnd, 8202); D1 = { fl: flakes(R, 60), dr: mkDrift(R, 6), gl: mkGlints(R, [[560, 108], [640, 88], [720, 94], [800, 140], [500, 190], [848, 214], [120, 186], [200, 186], [940, 176], [30, 494], [928, 488], [300, 470], [620, 440], [780, 520], [470, 560]], 4, 9), st: [] }; for (let i = 0; i < 14; i++) D1.st.push([R.r(10, W), R.r(46, 150), R.r(2, 4), R.r(0, TAU)]); }
    if (!AUR) AUR = [auroraStrip([[0, 'rgba(150,90,230,0)'], [0.35, 'rgba(130,110,240,0.35)'], [0.7, 'rgba(70,230,190,0.75)'], [0.92, 'rgba(170,255,210,0.95)'], [1, 'rgba(120,255,210,0)']]), auroraStrip([[0, 'rgba(230,100,190,0)'], [0.4, 'rgba(190,100,220,0.4)'], [0.75, 'rgba(90,190,240,0.6)'], [0.94, 'rgba(150,240,250,0.8)'], [1, 'rgba(120,220,255,0)']])];
    if (!AUR.cv) { AUR.cv = mk(240, 70); AUR.x = AUR.cv.getContext('2d'); }
    c.fillStyle = '#ffffff';
    for (const s of D1.st) { c.globalAlpha = 0.15 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.6 + s[3]), 3); c.beginPath(); star4(c, s[0], s[1], s[2]); c.fill(); }
    const o = AUR.x; o.clearRect(0, 0, 240, 70); o.globalCompositeOperation = 'lighter'; // drawn at a quarter size: it is soft anyway
    for (let k = 1; k >= 0; k--) for (let x = -16; x < W + 16; x += 16) {
      const u = x / W, ph = k * 2.4, y = (k ? 118 : 172) + Math.sin(u * 5.2 + t * 0.16 + ph) * 26 + Math.sin(u * 12 - t * 0.23 + ph) * 9;
      const h = 92 + 36 * Math.sin(u * 8 + t * 0.31 + ph) + 20 * Math.sin(u * 33 - t * 0.7), a = (0.44 + 0.3 * Math.sin(u * 6.5 - t * 0.27 + ph * 2) + 0.17 * Math.sin(u * 47 + t * 0.9)) * (k ? 0.55 : 0.85);
      if (a <= 0.02) continue; o.globalAlpha = Math.min(1, a); o.drawImage(AUR[k], (x - 16) / 4, (y - h) / 4, 8, h / 4);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'lighter'; c.drawImage(AUR.cv, 0, 0, 960, 280);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    if (L1.mask) c.drawImage(L1.mask, 0, 0);
    c.globalCompositeOperation = 'lighter';
    lglow(c, 420, 450, 300, 60, '#4fd8b0', 0.07 + 0.04 * Math.sin(t * 0.3)); // aurora light on the snow
    [[196, 266, 80], [40, 278, 90], [250, 323, 150], [930, 290, 80], [520, 596, 300]].forEach((p, i) => lglow(c, p[0], p[1], p[2], p[2] * 0.16, '#5fe6f4', 0.24 + 0.12 * Math.sin(t * 0.8 + i * 1.7))); // the ice breathes blue
    L1.lamps.forEach((p, i) => { const s = 0.66 * p[2]; lglow(c, p[0], p[1] - (p[3] ? 18 : 34) * s, 19, 19, '#ffb45a', 0.28 + 0.1 * Math.sin(t * 4.4 + i * 2)); lglow(c, p[0], p[1] + 1, 34, 9, '#ffb45a', 0.22); });
    c.globalCompositeOperation = 'source-over';
    spindrift(c, D1.dr, t, '#dce8ff', 0.26);
    glints(c, D1.gl, t, '#ffffff');
    snow(c, D1.fl, t, -20, '#eef4ff', 0.8);
  }

  // ====================================================================== ice_2 · the ice cathedral
  const L2 = { x: 720, y: 440, ice: { lit: '#a8e4f4', mid: '#4f9ccc', sh: '#2c6aa6', deep: '#0f2c62', snow: '#d4f0fa' }, win: [720, 164], shafts: [[196, -10, 320, 470, 16, 104], [408, -10, 500, 430, 11, 74], [560, -10, 566, 520, 9, 66], [874, -10, 850, 430, 12, 74]] };
  // pointed vault opening around the axis: half width w, foot y, springing line, apex y
  function vault(R, w, foot, spring, apex, rough) {
    const L = [], cx = L2.x, side = (d) => {
      const p = [], ph = R.r(0, 9), wv = (y) => (Math.sin(y * 0.045 + ph) + Math.sin(y * 0.11 + ph * 2) * 0.5) * rough; for (let y = foot; y > spring; y -= 12) p.push([cx + d * (w + wv(y)), y]);
      for (let i = 0; i <= 26; i++) { const u = i / 26, a = u * Math.PI * 0.5, y = spring - (spring - apex) * (0.55 * Math.sin(a) + 0.45 * u); p.push([cx + d * (w * Math.pow(Math.cos(a), 0.8) + wv(y) * (1 - u)), y]); }
      return p;
    };
    const a = side(-1), b = side(1).reverse(); b.shift(); return L.concat(a, b);
  }
  function paintNave(c, rnd) {
    const R = mkR(rnd, 8301), P = L2.ice, [wx, wy] = L2.win;
    c.fillStyle = '#0c2150'; c.fillRect(0, 0, W, H);
    // the end wall: clear ice with daylight behind it, and the giant frost crystal in it
    c.fillStyle = rad(c, wx, wy, 6, 260, [[0, '#d8f8fc'], [0.3, '#9fe2f2'], [0.6, '#5cb4da'], [1, '#2a70ae']]); c.fillRect(wx - 260, 0, 520, 320);
    for (let i = 0; i < 60; i++) { const a = R.r(0, TAU), r0 = R.r(20, 80), r1 = r0 + R.r(40, 150), w = R.r(0.015, 0.07); c.fillStyle = rgba(R() < 0.6 ? '#ffffff' : '#2f86c2', R.r(0.06, 0.18)); poly(c, [[wx + Math.cos(a) * r0, wy + Math.sin(a) * r0], [wx + Math.cos(a - w) * r1, wy + Math.sin(a - w) * r1], [wx + Math.cos(a + w) * r1, wy + Math.sin(a + w) * r1]]); c.fill(); }
    frostRose(c, wx, wy, 92);
    // vaults from far to near
    const V = [[124, 300, 196, 54, '#4b9ccc', '#a4ecf8'], [172, 306, 190, 24, '#3a86bc', '#86dcf0'], [244, 313, 184, -20, '#2c6ca6', '#6cc8e6'], [350, 322, 176, -80, '#21558e', '#56b2da'], [500, 334, 168, -160, '#173f74', '#479ccc']];
    V.forEach((v, i) => {
      const pts = vault(R, v[0], v[1], v[2], v[3], 1 + i * 0.6);
      c.beginPath(); c.rect(-10, -400, W + 20, 400 + v[1] + 4); c.moveTo(pts[0][0], pts[0][1] + 6); for (const p of pts) c.lineTo(p[0], p[1]); c.lineTo(pts[pts.length - 1][0], pts[0][1] + 6); c.closePath();
      c.fillStyle = rad(c, wx, wy + 20, v[0] * 0.8, v[0] * 2.2, [[0, mix(v[4], '#8fe0f2', 0.35)], [0.35, v[4]], [1, mix(v[4], '#0a1c48', 0.6)]]); c.fill('evenodd');
      const curve = pts.filter((p) => p[1] <= v[2] + 14), th = 9 + i * 6, out = curve.map((p, j) => { const q = curve[Math.min(curve.length - 1, j + 1)], o = curve[Math.max(0, j - 1)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, k = th * (0.9 + 0.16 * Math.sin(j * 0.9 + i)); return [p[0] + (dy / l) * k, p[1] - (dx / l) * k]; });
      // flutes run out from the edge like the ribs of a vault
      const next = V[i + 1], sc = next ? next[0] / v[0] : 1.5, n = pts.length;
      for (let j = 0; j < n; j += 2) {
        const p = pts[j]; if (p[1] > v[2]) { const k = R.r(0.05, 1), x = lerp(p[0], wx + (p[0] - wx) * sc, k); c.strokeStyle = rgba(R() < 0.5 ? v[5] : '#0a1c48', R.r(0.12, 0.3)); c.lineWidth = R.r(1, 3 + i); seg(c, x, v[2] - 20, x + R.r(-3, 3), v[1]); continue; }
        const ox = wx + (p[0] - wx) * sc * 1.04, oy = 200 + (p[1] - 200) * sc, q = pts[Math.min(n - 1, j + 1)], qx = wx + (q[0] - wx) * sc * 1.04, qy = 200 + (q[1] - 200) * sc, k = R.r(0.3, 1);
        c.fillStyle = rad(c, wx, wy + 20, v[0] * 0.8, v[0] * sc * 1.15, [[0, rgba(v[5], 0.26)], [1, rgba(v[5], 0)]]); poly(c, [p, q, [lerp(q[0], qx, k), lerp(q[1], qy, k)], [lerp(p[0], ox, k), lerp(p[1], oy, k)]]); c.fill();
        c.strokeStyle = rgba('#0a1c48', 0.2); c.lineWidth = 1 + i * 0.4; seg(c, q[0], q[1], lerp(q[0], qx, k), lerp(q[1], qy, k));
      }
      for (let j = 0; j < 16 + i * 8; j++) { // broken faces catch the window
        const p = pts[R.i(1, n - 2)], k = R.r(1.03, sc), x = wx + (p[0] - wx) * k, y = p[1] > v[2] ? p[1] : 200 + (p[1] - 200) * k, z = (5 + i * 5) * R.r(0.6, 1.5);
        if (y > v[1] - 12) continue; c.fillStyle = rgba(R() < 0.6 ? v[5] : '#081a44', R.r(0.08, 0.2)); poly(c, [[x, y], [x + z, y - z * R.r(0.2, 0.7)], [x + z * 1.3, y + z * 0.6], [x + z * 0.3, y + z * R.r(0.7, 1.3)]]); c.fill();
      }
      // the rib itself: a thick band of clearer ice with a lit inner edge
      poly(c, curve.concat(out.slice().reverse())); c.fillStyle = lin(c, 0, v[3], 0, v[2] + 14, [[0, mix(v[4], v[5], 0.62)], [1, mix(v[4], v[5], 0.3)]]); c.fill();
      c.strokeStyle = rgba('#081a44', 0.2); c.lineWidth = 2 + i * 0.6; poly(c, out, true); c.stroke();
      for (let j = 1; j < curve.length - 1; j++) if (R() < 0.5) { c.fillStyle = rgba(R() < 0.6 ? '#ffffff' : '#0a2a60', 0.13); poly(c, [curve[j], curve[j + 1], out[j + 1], [lerp(curve[j][0], out[j][0], 0.6), lerp(curve[j][1], out[j][1], 0.6)]]); c.fill(); }
      c.strokeStyle = rgba('#e4fcff', 0.75); c.lineWidth = 1.6 + i * 0.35; poly(c, curve, true); c.stroke();
      for (let j = 0; j < 7 + i * 3; j++) { const p = pts[Math.floor(lerp(n * 0.36, n * 0.64, R()))]; if (p[1] > -10) icicle(c, p[0] + R.r(-6, 6), p[1] - 1, 1.6 + i * 0.6, R.r(8, 22) * (1 + i * 0.35), '#d6f8fd', mix(v[4], '#a0e8f6', 0.3)); }
      for (const d of [-1, 1]) { // clustered ice piers
        const px = wx + d * v[0]; if (px < -60 || px > W + 60) continue;
        for (let j = 2; j >= 0; j--) { // three grown-together columns, waisted, flaring into the rib
          const w = 5 + i * 3 - j, x = px + d * (w * 0.6 + j * w * 1.25), y0 = v[2] - 4 - j * 5, y1 = v[1] + 3, m = lerp(y0, y1, 0.5), L = mix(v[4], v[5], 0.5), D = mix(v[4], '#0a1c48', 0.45);
          c.fillStyle = lin(c, x - w, 0, x + w, 0, d < 0 ? [[0, D], [0.6, v[4]], [1, L]] : [[0, L], [0.4, v[4]], [1, D]]);
          c.beginPath(); c.moveTo(x - w * 1.15, y0); c.quadraticCurveTo(x - w * 0.6, lerp(y0, m, 0.6), x - w * 0.62, m); c.quadraticCurveTo(x - w * 0.6, lerp(m, y1, 0.6), x - w * 1.3, y1); c.lineTo(x + w * 1.3, y1); c.quadraticCurveTo(x + w * 0.6, lerp(m, y1, 0.6), x + w * 0.62, m); c.quadraticCurveTo(x + w * 0.6, lerp(y0, m, 0.6), x + w * 1.15, y0); c.quadraticCurveTo(x + w * 0.7, y0 - w * 1.5, x, y0 - w * 1.7); c.quadraticCurveTo(x - w * 0.7, y0 - w * 1.5, x - w * 1.15, y0); c.closePath(); c.fill();
          c.strokeStyle = rgba('#e4fcff', 0.4); c.lineWidth = 1 + i * 0.2; c.beginPath(); c.moveTo(x - d * w * 0.95, y0 + 2); c.quadraticCurveTo(x - d * w * 0.42, lerp(y0, m, 0.6), x - d * w * 0.45, m); c.quadraticCurveTo(x - d * w * 0.42, lerp(m, y1, 0.6), x - d * w * 0.95, y1 - 3); c.stroke();
        }
        blocks(c, R, 3 + i, px - 14 - i * 6, px + 14 + i * 6, v[1] + 3, 3 + i, 5 + i * 1.8, { lit: v[5], sh: mix(v[4], '#0a1c48', 0.3), snow: '#c4eefa', deep: '#0a1c48' });
      }
    });
    // near left wall: a frozen fall like a bank of organ pipes
    let x = -8, prev = 0;
    while (x < 214) {
      const w = R.r(9, 21), b = 318 + R.r(0, 16) + (1 - x / 214) * 12, h0 = 60 + x * 0.72 + R.r(-22, 22); let f = R(); if (Math.abs(f - prev) < 0.3) f = 1 - f; prev = f;
      const m = mix('#1d4c88', '#3f8cc0', f * 0.8 + x / 900);
      c.fillStyle = lin(c, x, 0, x + w, 0, [[0, mix(m, '#0a1c48', 0.45)], [0.62, m], [0.86, mix(m, '#a4ecf8', 0.55)], [1, mix(m, '#0a1c48', 0.2)]]);
      c.beginPath(); c.moveTo(x, h0); c.quadraticCurveTo(x + w / 2, h0 - w * 1.2, x + w, h0); c.lineTo(x + w * 1.04, b); c.quadraticCurveTo(x + w / 2, b + 7, x - w * 0.04, b); c.closePath(); c.fill();
      if (R() < 0.5) icicle(c, x + w / 2, lerp(h0, b, R.r(0.2, 0.5)), w * 0.3, R.r(26, 70), '#bdf0fa', m);
      x += w * 0.94;
    }
    // ---- floor (walkable): dark polished ice that holds the light of the window
    c.beginPath(); c.moveTo(-10, H + 10); c.lineTo(-10, 334); c.quadraticCurveTo(180, 330, 330, 316); c.quadraticCurveTo(560, 302, 720, 301); c.quadraticCurveTo(860, 302, 970, 318); c.lineTo(970, H + 10); c.closePath();
    c.fillStyle = lin(c, 0, 300, 0, H, [[0, '#6fb6d6'], [0.12, '#4c90bc'], [0.45, '#386fa2'], [0.8, '#2a5688'], [1, '#1f4270']]); c.fill();
    c.save(); c.clip();
    lightPath(c, 720, 304, 660, 570, 110, 250, '#c8f8ff', 0.36);
    for (let i = 0; i < 44; i++) { const y = 312 + Math.pow(R(), 0.85) * 280, s = persp(y); soft(c, R.r(-40, W + 40), y, R.r(70, 190) * s, R.r(6, 14) * s, i % 2 ? '#1f4c80' : '#6cb6d6', R.r(0.14, 0.3)); }
    for (const [x0, y, a, l, w] of [[-10, 380, 0.15, 380, 1.1], [970, 380, 3, 240, 1], [380, 606, -1.3, 240, 1.5], [980, 560, 3.4, 300, 1.4], [120, 606, -0.9, 220, 1.4], [470, 330, 0.8, 180, 0.8]]) crack(c, R, x0, y, a, l, w, '#c4f4fb', '#7fd4ea', 2);
    c.restore();
    for (const s of L2.shafts) soft(c, s[2], s[3], s[5] * 0.9, s[5] * 0.24, '#d4fbff', 0.32); // pools of light
    for (const [x0, y, w, h] of [[190, 346, 150, 9], [930, 344, 120, 8], [420, 332, 130, 5], [330, 474, 100, 7], [120, 540, 130, 9], [500, 552, 110, 8]]) drift(c, R, x0, y, w, h, { snow: '#8cc6e0', mid: '#4a8cb8', deep: '#143a6c' });
    // old claw marks, long and slow, leading to the bed
    for (const [x0, y, r, s] of [[452, 442, -0.05, 1], [540, 502, -0.35, 1.1], [300, 412, 0.08, 0.8]]) for (let k = 0; k < 4; k++) { c.save(); c.translate(x0 + k * 5 * s, y + k * 6 * s); c.rotate(r); c.fillStyle = 'rgba(14,40,84,0.5)'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(24 * s, -4 * s, 52 * s, 0); c.quadraticCurveTo(24 * s, -0.6 * s, 0, 0); c.fill(); c.strokeStyle = 'rgba(200,244,252,0.45)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(2, 1.4); c.quadraticCurveTo(24 * s, 0.6 * s, 50 * s, 1); c.stroke(); c.restore(); }
    bed(c, R, P);
    // near vault teeth across the top, and blades in the corners
    c.fillStyle = '#0e2a5c'; c.beginPath(); c.moveTo(-10, -10); c.lineTo(-10, 40); for (let i = 0; i <= 24; i++) { const xx = i * 40, k = Math.abs(xx - 600) / 600; c.quadraticCurveTo(xx - 20, 6 + 30 * k * k, xx, 14 + 34 * k * k + R.r(-4, 4)); } c.lineTo(W + 10, -10); c.fill();
    for (let i = 0; i < 40; i++) { const xx = i * 25 + R.r(-10, 10), k = Math.abs(xx - 600) / 600; icicle(c, xx, 10 + 30 * k * k, R.r(5, 11), 30 + R.r(6, 34) + 74 * k * k * R(), '#7fd0ea', '#0e2a5c'); }
    c.fillStyle = lin(c, 0, 530, 0, 600, [[0, '#5fa8cc'], [1, '#1f4a80']]); smooth(c, [[-40, 640], [-40, 530], [30, 536], [90, 566], [150, 592], [170, 620], [80, 640]]); c.fill();
    shard(c, 28, 562, 20, 92, 0.16, P); shard(c, 68, 582, 13, 52, 0.4, P); shard(c, -4, 572, 18, 62, -0.06, P);
    c.fillStyle = lin(c, 0, 530, 0, 600, [[0, '#5fa8cc'], [1, '#1f4a80']]); smooth(c, [[1000, 640], [1000, 526], [940, 540], [884, 572], [820, 598], [850, 640]]); c.fill();
    shard(c, 932, 564, 21, 98, -0.15, P); shard(c, 892, 584, 13, 50, -0.42, P); shard(c, 964, 578, 18, 60, 0.1, P);
    c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = rad(c, wx, wy, 10, 520, [[0, 'rgba(150,236,250,0.3)'], [0.5, 'rgba(110,200,236,0.1)'], [1, 'rgba(110,200,236,0)']]); c.fillRect(0, 0, W, H); c.restore();
    vignette(c, 0.45, '#04102e');
  }
  function frostRose(c, x, y, r) { // six-armed crystal: drawn as blades of clear ice, white lines on top
    // Rings of clear panes around a six-sided heart, each ring pointed outward: grown, not built.
    const at = (k, q) => { const a = (k * TAU) / 24 + Math.PI / 6; return [x + Math.cos(a) * r * q, y + Math.sin(a) * r * q]; };
    const tone = ['#ffffff', '#d2f8fb', '#8fe0f0', '#5cc0e2', '#3a9ad0', '#a8ecf4', '#7a9ff0'], ring = [[0, 0.2, 0.3, 4], [0.24, 0.44, 0.6, 4], [0.5, 0.7, 0.88, 2], [0.78, 0.96, 1.18, 4]];
    c.lineJoin = 'round';
    ring.forEach(([a, b, d, st], i) => { for (let k = 0; k < 24; k += st) for (const s of [0, 1]) {
      const h = st / 2, o = i % 2 ? h : 0, k0 = k + o + (s ? h : 0), k1 = k0 + h;
      poly(c, [at(k0, a), at(k0, s ? d : b), at(k1, s ? b : d), at(k1, a)]); c.fillStyle = rgba(tone[(i * 3 + k / st + s * 2) % tone.length], 0.62); c.fill(); c.strokeStyle = 'rgba(240,255,255,0.85)'; c.lineWidth = 2.4 - i * 0.35; c.stroke();
    } });
    for (let k = 0; k < 6; k++) { const p = at(k * 4, 1.42), q = at(k * 4 - 0.35, 0.6), z = at(k * 4 + 0.35, 0.6); poly(c, [q, p, z]); c.fillStyle = 'rgba(244,255,255,0.8)'; c.fill(); }
    glow(c, x, y, r * 0.55, '#ffffff', 0.85);
  }
  function bed(c, R, P) { // the guardian's bed: a round hollow worn into the ice, ringed with crystal
    const x = L2.x, y = L2.y;
    for (const [a, w, h, k] of [[3.55, 13, 58, -0.3], [3.85, 16, 92, -0.2], [4.15, 13, 66, -0.1], [5.25, 13, 62, 0.1], [5.55, 17, 98, 0.18], [5.85, 13, 56, 0.32]]) { const px = x + Math.cos(a) * 172, py = y + Math.sin(a) * 47; soft(c, px, py + 2, w * 2, 6, P.deep, 0.5); shard(c, px, py + 3, w, h, k, P); }
    soft(c, x, y + 14, 214, 62, '#081c48', 0.45);
    c.fillStyle = lin(c, x - 184, 0, x + 184, 0, [[0, '#7cc6e0'], [0.5, '#3f7fb0'], [1, '#295e94']]); ell(c, x, y + 7, 182, 53); c.fill();
    c.fillStyle = lin(c, 0, y - 52, 0, y + 52, [[0, '#b0e6f2'], [1, '#5fa6cc']]); ell(c, x, y, 182, 51); c.fill();
    c.fillStyle = lin(c, 0, y - 42, 0, y + 42, [[0, '#255a90'], [0.6, '#3f82b2'], [1, '#64acd0']]); ell(c, x, y + 1, 156, 42); c.fill();
    c.strokeStyle = 'rgba(236,254,255,0.75)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y, 182, 51, 0, Math.PI * 0.95, Math.PI * 1.9); c.stroke();
    for (const r of [132, 112, 84]) { c.strokeStyle = rgba('#a4e8f6', 0.28); c.lineWidth = 1.4; ell(c, x, y + 3, r, r * 0.27); c.stroke(); } // growth rings
    drift(c, R, x - 60, y + 20, 130, 9, { snow: '#a8dcee', mid: '#4a8cb8', deep: '#143a6c' }); drift(c, R, x + 66, y - 14, 110, 7, { snow: '#a8dcee', mid: '#4a8cb8', deep: '#143a6c' });
    for (let i = 0; i < 15; i++) { const a = R.r(0.1, Math.PI - 0.1), px = x + Math.cos(a) * 176, py = y + 5 + Math.sin(a) * 49; blocks(c, R, 1, px, px, py, 4, 10, { lit: '#a4e0f0', sh: '#4f9ccc', snow: '#e6fbff', deep: '#0f2c62' }); }
    for (let i = 0; i < 24; i++) { const a = R.r(0, TAU), px = x + Math.cos(a) * 170, py = y + Math.sin(a) * 47; c.fillStyle = R() < 0.5 ? '#d4f4fb' : '#8acce4'; ell(c, px, py, R.r(2.5, 7), R.r(1.4, 3)); c.fill(); }
  }
  let D2 = null;
  function liveNave(c, t, rnd) {
    if (!D2) {
      const R = mkR(rnd, 8302); D2 = { fl: flakes(R, 34), gl: mkGlints(R, [[720, 80], [640, 120], [800, 122], [642, 208], [798, 210], [560, 384], [880, 360], [90, 150], [150, 230], [470, 300], [300, 420], [420, 520], [30, 474], [930, 470], [610, 520]], 5, 11), m: [], sh: L2.shafts.map(shaftSprite) };
      for (let i = 0; i < 46; i++) D2.m.push([i % L2.shafts.length, R(), R.r(-0.8, 0.8), R.r(0.012, 0.03), R.r(0.8, 1.9), R.r(0, TAU)]);
    }
    const b = 0.5 + 0.5 * Math.sin(t * 0.6), [wx, wy] = L2.win;
    c.globalCompositeOperation = 'lighter';
    lglow(c, wx, wy, 120, 110, '#a8f2fa', 0.04 + 0.1 * b);
    D2.sh.forEach((s, i) => { c.globalAlpha = 0.62 + 0.26 * Math.sin(t * 0.42 + i * 1.9); c.drawImage(s.c, s.x, s.y); });
    lglow(c, L2.x, L2.y, 170, 46, '#7fe8f6', 0.14 + 0.1 * (1 - b)); // the bed breathes with whoever sleeps in it
    c.fillStyle = '#f0feff';
    for (const m of D2.m) { // ice dust turning in the light
      const s = L2.shafts[m[0]], k = (m[1] + t * m[3]) % 1, w = lerp(s[4], s[5], k) * 0.8;
      c.globalAlpha = (0.35 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.1 + m[5]), 2)) * Math.sin(k * Math.PI); c.beginPath(); c.arc(lerp(s[0], s[2], k) + m[2] * w + Math.sin(t * 0.7 + m[5]) * 6, lerp(s[1], s[3], k), m[4], 0, TAU); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 3; i++) { const k = (t * 0.05 + i / 3) % 1; lglow(c, 620 - k * 240 + i * 60, 470 + i * 26, 130, 13, '#c8f0fa', 0.2 * Math.sin(k * Math.PI)); } // cold air rolling off the bed
    glints(c, D2.gl, t, '#ffffff');
    snow(c, D2.fl, t, 3, '#dff8ff', 0.6);
  }
  function shaftSprite(s) {
    const [x0, y0, x1, y1, w0, w1] = s, l = Math.floor(Math.min(x0 - w0, x1 - w1)) - 4, r = Math.max(x0 + w0, x1 + w1) + 4, cv = mk(Math.ceil(r - l), Math.ceil(y1 - y0)), c = cv.getContext('2d'), h = cv.height;
    c.translate(-l, -y0); c.globalCompositeOperation = 'lighter';
    for (const [k, a] of [[1, 0.13], [0.72, 0.11], [0.4, 0.12]]) { c.fillStyle = lin(c, 0, y0, 0, y1, [[0, rgba('#e4fdff', a * 1.7)], [0.6, rgba('#a4ecfa', a * 0.8)], [1, rgba('#8fe0f4', 0)]]); poly(c, [[x0 - w0 * k, y0], [x0 + w0 * k, y0], [x1 + w1 * k, y1], [x1 - w1 * k, y1]]); c.fill(); }
    return { c: cv, x: l, y: y0, h };
  }

  G.BACKDROP_ART.ice_0 = { paint: paintLake, live: liveLake };
  G.BACKDROP_ART.ice_1 = { paint: paintRift, live: liveRift };
  G.BACKDROP_ART.ice_2 = { paint: paintNave, live: liveNave };
})();
