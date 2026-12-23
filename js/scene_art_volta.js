// 星萤远征 — bespoke hand-painted scenes for 霆云星 volta (theme 'storm', variants 0/1/2).
//   storm_0 避雷港   : dusk harbour on a charged plateau; the copper 引雷塔 against a sunset-lit thunderhead,
//                      a moored cargo dirigible, landing ring and inlaid grounding strips leading to the tower.
//   storm_1 积云回廊 : rain-swept basalt ridge between two walls of thunderheads; the levitating 悬磁石
//                      with its orbiting stones and glowing field lines; coil-rock spires and weather instruments.
//   storm_2 雷鸣塔顶 : night summit above the cloud sea under the storm's eye; aurora, the floating broken
//                      ring 雷冠 above the guardian's carved circle, insulator-stack pillars, lightning far below.
// paint() runs once into a cached 960x600 canvas; live() adds light per-frame life (flashes, rain, sparks).
(function () {
  'use strict';
  const G = window.G;
  if (!G || !G.BACKDROP_ART) return;
  const W = 960, H = 600, TAU = Math.PI * 2;

  // =====================================================================
  // toolkit
  // =====================================================================
  const RGB = {};
  function rgb(c) {
    let v = RGB[c];
    if (v) return v;
    let h = c.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    RGB[c] = v;
    return v;
  }
  const cl01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  function rgba(c, a) { const p = rgb(c); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + cl01(a).toFixed(3) + ')'; }
  function mix(a, b, k) {
    const p = rgb(a), q = rgb(b), f = (i) => Math.round(p[i] + (q[i] - p[i]) * cl01(k)).toString(16).padStart(2, '0');
    return '#' + f(0) + f(1) + f(2);
  }
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); for (const s of stops) g.addColorStop(s[0], s[1]); return g; }
  function rad(c, x0, y0, r0, x1, y1, r1, stops) { const g = c.createRadialGradient(x0, y0, r0, x1, y1, r1); for (const s of stops) g.addColorStop(s[0], s[1]); return g; }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
  function poly(c, pts, open) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); if (!open) c.closePath(); }
  function smooth(c, pts, closed) { // quadratic curve through midpoints
    const n = pts.length;
    c.beginPath();
    if (closed) {
      const m0 = [(pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2];
      c.moveTo(m0[0], m0[1]);
      for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
      c.closePath();
    } else {
      c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < n - 1; i++) { const p = pts[i], q = pts[i + 1]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
      c.lineTo(pts[n - 1][0], pts[n - 1][1]);
    }
  }
  function line(c, x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); }
  function glow(c, x, y, r, col, a, mode) {
    if (r <= 0 || a <= 0) return;
    c.save();
    c.globalCompositeOperation = mode || 'lighter';
    c.fillStyle = rad(c, x, y, 0, x, y, r, [[0, rgba(col, a)], [0.3, rgba(col, a * 0.5)], [0.65, rgba(col, a * 0.15)], [1, rgba(col, 0)]]);
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore();
  }
  function eglow(c, x, y, rx, ry, col, a, mode) { c.save(); c.translate(x, y); c.scale(1, ry / rx); glow(c, 0, 0, rx, col, a, mode); c.restore(); }
  function shadowE(c, x, y, rx, ry, a, col) {
    c.save();
    c.translate(x, y); c.scale(1, ry / rx);
    c.fillStyle = rad(c, 0, 0, 0, 0, 0, rx, [[0, rgba(col || '#0c0a22', a)], [0.55, rgba(col || '#0c0a22', a * 0.55)], [1, rgba(col || '#0c0a22', 0)]]);
    c.fillRect(-rx, -rx, 2 * rx, 2 * rx);
    c.restore();
  }
  function mk(rnd, seed) {
    const r = rnd(seed), R = () => r();
    R.r = (a, b) => a + r() * (b - a);
    R.i = (a, b) => Math.floor(a + r() * (b - a + 1));
    R.pick = (arr) => arr[Math.floor(r() * arr.length) % arr.length];
    R.ch = (p) => r() < p;
    R.n = () => (r() + r() + r() - 1.5) / 1.5;
    return R;
  }
  function inPoly(pts, x, y) {
    let ins = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) ins = !ins;
    }
    return ins;
  }

  // ---- scratch layers (paint only; identity transform) ----
  const pool = [];
  function take() {
    let L = pool.pop();
    if (!L) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; L = { cv, x: cv.getContext('2d') }; }
    const x = L.x;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    x.shadowBlur = 0; x.shadowColor = 'rgba(0,0,0,0)'; x.shadowOffsetX = 0; x.shadowOffsetY = 0;
    x.lineJoin = 'round'; x.lineCap = 'round'; x.setLineDash([]);
    x.clearRect(0, 0, W, H);
    return L;
  }
  function give(L) { pool.push(L); }
  // rim light: the band of the silhouette in `cv` that is not covered when it is shifted by (dx,dy)
  // (shift AWAY from the light) — gives a lit edge on the side facing the light.
  function rimFrom(c, cv, dx, dy, col, a, mask, mode) {
    const L = take(), x = L.x;
    x.drawImage(cv, 0, 0);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'destination-out'; x.drawImage(cv, dx, dy);
    if (mask) { x.globalCompositeOperation = 'destination-in'; mask(x); }
    c.save(); c.globalAlpha = a; if (mode) c.globalCompositeOperation = mode; c.drawImage(L.cv, 0, 0); c.restore();
    give(L);
  }
  // shape: silhouette drawn by o.fill, shaded inside by o.shade (source-atop), stamped onto c, then rims.
  function shape(c, o) {
    const L = take(), x = L.x;
    o.fill(x);
    if (o.shade) { x.globalCompositeOperation = 'source-atop'; o.shade(x); x.globalCompositeOperation = 'source-over'; }
    c.save(); if (o.alpha != null) c.globalAlpha = o.alpha; c.drawImage(L.cv, 0, 0); c.restore();
    if (o.rim) for (const r of o.rim) rimFrom(c, L.cv, r.dx, r.dy, r.col, r.a, r.mask, r.mode);
    if (o.after) o.after(L.cv);
    give(L);
  }
  // soft blurred fill using the off-canvas shadow trick (works where ctx.filter does not)
  function soft(c, blur, col, path) {
    c.save();
    c.shadowColor = col; c.shadowBlur = blur; c.shadowOffsetX = 3000; c.translate(-3000, 0);
    path(c); c.fillStyle = '#000'; c.fill();
    c.restore();
  }

  // ---- clouds ----
  // Fill a hand-drawn outline polygon with billowing puffs: edge puffs bulge out of the outline, interior puffs fill it.
  function outlinePuffs(R, pts, rEdge, rIn, opt) {
    opt = opt || {};
    const edge = [], inner = [];
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (const p of pts) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if (opt.skipEdge && opt.skipEdge(a, b)) continue;
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
      const nx = dy / L, ny = -dx / L; // outward normal for a clockwise outline (screen coords)
      let s = 0;
      while (s < L) {
        const r = rEdge * R.r(0.65, 1.3) * (opt.rf ? opt.rf(a[0] + dx * s / L, a[1] + dy * s / L) : 1);
        const px = a[0] + (dx * s) / L, py = a[1] + (dy * s) / L;
        edge.push({ x: px - nx * r * 0.55, y: py - ny * r * 0.55, r, e: 1 });
        s += r * R.r(0.55, 0.85);
      }
    }
    const nIn = Math.round(((maxX - minX) * (maxY - minY)) / (rIn * rIn * 1.6));
    for (let i = 0; i < nIn * 3 && inner.length < nIn; i++) {
      const x = R.r(minX, maxX), y = R.r(minY, maxY);
      if (inPoly(pts, x, y)) inner.push({ x, y, r: rIn * R.r(0.7, 1.25), e: 0 });
    }
    inner.sort((p, q) => p.y - q.y);
    edge.sort((p, q) => p.y - q.y);
    return inner.concat(edge);
  }
  // P: {sh, body, lit, L:[lx,ly] toward the light, litf(p)→colour, kf(p)→0..1 highlight, base:[y0,y1,a], glows:[[x,y,r,col,a]],
  //     rims:[{d,col,a,mask}], clip(x) optional extra erase, haze:[col,a]}
  function puffCloud(c, puffs, P) {
    shape(c, {
      fill(x) {
        x.fillStyle = P.sh;
        for (const p of puffs) { circ(x, p.x, p.y, p.r); x.fill(); }
        if (P.erase) { x.globalCompositeOperation = 'destination-out'; P.erase(x); x.globalCompositeOperation = 'source-over'; }
      },
      shade(x) {
        // each puff is lit across its body by a linear ramp toward the light: lit edge → body → shadow side.
        // Later (nearer) puffs overlap earlier ones, so their lit edges sit against shadowed flanks: billows.
        const lx = P.L[0], ly = P.L[1], sh2 = P.sh2 || P.sh, dk = P.dark == null ? 0.55 : P.dark;
        for (const p of puffs) {
          const k = cl01(P.kf ? P.kf(p) : 1);
          const lit = P.litf ? P.litf(p) : P.lit;
          const body = P.bodyf ? P.bodyf(p) : P.body;
          const g = x.createLinearGradient(p.x + lx * p.r, p.y + ly * p.r, p.x - lx * p.r * 0.9, p.y - ly * p.r * 0.9);
          g.addColorStop(0, rgba(mix(body, lit, 0.2 + 0.8 * k), 1));
          g.addColorStop(0.22, rgba(mix(body, lit, 0.5 * k), 1));
          g.addColorStop(0.6, rgba(body, 1));
          g.addColorStop(1, rgba(mix(body, sh2, dk * (p.e ? 1 : 0.5)), 1));
          x.fillStyle = g; circ(x, p.x, p.y, p.r); x.fill();
        }
        if (P.base) { x.fillStyle = lin(x, 0, P.base[0], 0, P.base[1], [[0, rgba(P.sh, 0)], [1, rgba(P.sh, P.base[2] || 0.8)]]); x.fillRect(0, P.base[0], W, H); }
        if (P.top) { x.fillStyle = lin(x, 0, P.top[0], 0, P.top[1], [[0, rgba(P.top[3], P.top[2])], [1, rgba(P.top[3], 0)]]); x.fillRect(0, 0, W, P.top[1]); }
        if (P.side) { x.fillStyle = lin(x, P.side[0], 0, P.side[1], 0, [[0, rgba(P.side[3], 0)], [1, rgba(P.side[3], P.side[2])]]); x.fillRect(0, 0, W, H); }
        if (P.glows) for (const g of P.glows) { x.fillStyle = rad(x, g[0], g[1], 0, g[0], g[1], g[2], [[0, rgba(g[3], g[4])], [0.4, rgba(g[3], g[4] * 0.45)], [1, rgba(g[3], 0)]]); x.fillRect(g[0] - g[2], g[1] - g[2], g[2] * 2, g[2] * 2); }
        if (P.shade) P.shade(x);
      },
      rim: (P.rims || []).map((r) => ({ dx: -P.L[0] * r.d, dy: -P.L[1] * r.d, col: r.col, a: r.a, mask: r.mask, mode: r.mode })),
      alpha: P.alpha,
    });
  }
  // a horizontal band of puffs (stratus / cloud-sea rows) between x0..x1 around y
  function bandPuffs(R, x0, x1, y, r, jitterY, opt) {
    opt = opt || {};
    const out = [];
    for (let x = x0; x < x1;) {
      const rr = r * R.r(0.6, 1.35) * (opt.rf ? opt.rf(x) : 1);
      out.push({ x, y: y + R.r(-jitterY, jitterY) - rr * (opt.lift || 0), r: rr });
      x += rr * R.r(0.7, 1.15);
    }
    return out;
  }

  // ---- lightning ----
  function boltPts(R, x0, y0, x1, y1, rough, iters) {
    let pts = [[x0, y0], [x1, y1]], d = rough;
    for (let it = 0; it < iters; it++) {
      const np = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, off = R.r(-1, 1) * d;
        np.push([(a[0] + b[0]) / 2 - (dy / L) * off, (a[1] + b[1]) / 2 + (dx / L) * off], b);
      }
      pts = np; d *= 0.52;
    }
    return pts;
  }
  function boltTree(R, x0, y0, x1, y1, rough, nBr, brLen) {
    const main = boltPts(R, x0, y0, x1, y1, rough, 6), out = [{ pts: main, w: 1 }];
    for (let i = 0; i < nBr; i++) {
      const k = R.i(Math.floor(main.length * 0.15), Math.floor(main.length * 0.8)), s = main[k];
      const ang = Math.atan2(y1 - y0, x1 - x0) + R.pick([-1, 1]) * R.r(0.4, 1.0), len = brLen * R.r(0.5, 1.1);
      out.push({ pts: boltPts(R, s[0], s[1], s[0] + Math.cos(ang) * len, s[1] + Math.sin(ang) * len, len * 0.25, 4), w: 0.45 });
    }
    return out;
  }
  function pathPts(c, pts) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); }
  function drawBolt(c, tree, w, col, core, a) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.lineCap = 'round';
    for (const b of tree) {
      pathPts(c, b.pts);
      c.strokeStyle = rgba(col, 0.1 * a); c.lineWidth = w * b.w * 7; c.stroke();
      c.strokeStyle = rgba(col, 0.32 * a); c.lineWidth = w * b.w * 2.6; c.stroke();
      c.strokeStyle = rgba(core, 0.95 * a); c.lineWidth = Math.max(0.6, w * b.w * 0.9); c.stroke();
    }
    c.restore();
  }
  // branching Lichtenberg figure (ground scorches / glowing veins); sy squashes vertically for perspective
  function lichten(R, x, y, ang, len, w, depth, sy, out) {
    let px = x, py = y, a = ang;
    const n = Math.max(3, Math.round(len / 6)), s = len / n, pts = [[px, py]];
    for (let i = 0; i < n; i++) {
      a += R.r(-0.55, 0.55);
      px += Math.cos(a) * s; py += Math.sin(a) * s * sy;
      pts.push([px, py]);
      if (depth > 0 && R() < 0.32) lichten(R, px, py, a + R.pick([-1, 1]) * R.r(0.35, 0.95), len * R.r(0.3, 0.55), w * 0.62, depth - 1, sy, out);
    }
    out.push({ pts, w });
    return out;
  }
  function drawVeins(c, segs, col, a, glowA, mode) {
    c.save(); if (mode) c.globalCompositeOperation = mode;
    for (const s of segs) { pathPts(c, s.pts); c.strokeStyle = rgba(col, glowA); c.lineWidth = s.w * 3.2; c.stroke(); }
    for (const s of segs) { pathPts(c, s.pts); c.strokeStyle = rgba(col, a); c.lineWidth = Math.max(0.5, s.w); c.stroke(); }
    c.restore();
  }

  // ---- props ----
  // fulgurite: glassy branching tubes fused by lightning, lying on the ground
  function fulgurite(c, R, x, y, len, ang, P) {
    const segs = lichten(R, x, y, ang, len, 3.2, 2, 0.38, []);
    c.save();
    for (const s of segs) { pathPts(c, s.pts); c.strokeStyle = rgba('#120f26', 0.35); c.lineWidth = s.w * 2.4 + 1.5; c.stroke(); }
    for (const s of segs) { pathPts(c, s.pts); c.strokeStyle = P.glassD; c.lineWidth = s.w * 1.6 + 0.6; c.stroke(); }
    for (const s of segs) { pathPts(c, s.pts); c.strokeStyle = rgba(P.glass, 0.85); c.lineWidth = s.w * 0.9; c.stroke(); }
    c.translate(-0.6, -0.8);
    for (const s of segs) { pathPts(c, s.pts); c.strokeStyle = rgba(P.glassHi, 0.75); c.lineWidth = Math.max(0.5, s.w * 0.35); c.stroke(); }
    c.restore();
    for (let i = 0; i < 4; i++) { const s = R.pick(segs), p = R.pick(s.pts); glow(c, p[0], p[1], 6, P.glassHi, 0.35); }
  }
  // standing fulgurite spikes (small glassy cluster)
  function glassSpikes(c, R, x, y, s, P, n) {
    n = n || R.i(4, 7);
    shadowE(c, x, y + 1, 16 * s, 4 * s, 0.4);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + R.r(-0.7, 0.7), L = R.r(10, 26) * s, w = R.r(2, 4) * s;
      const bx = x + R.r(-9, 9) * s, ex = bx + Math.cos(a) * L, ey = y + Math.sin(a) * L;
      const nx = Math.cos(a + Math.PI / 2) * w, ny = Math.sin(a + Math.PI / 2) * w;
      c.fillStyle = lin(c, bx - nx, y, bx + nx, y, [[0, P.glassHi], [0.45, P.glass], [1, P.glassD]]);
      poly(c, [[bx - nx, y - ny], [ex + R.r(-1, 1) * s, ey], [bx + nx, y + ny]]); c.fill();
      c.strokeStyle = rgba(P.glassHi, 0.6); c.lineWidth = 0.7; line(c, bx - nx * 0.5, y - ny * 0.5, ex, ey); c.stroke();
    }
  }
  // tuft of 静电草: hair-fine filaments standing on end with glowing tips
  function staticGrass(c, R, x, y, s, col, tip, n) {
    n = n || R.i(7, 13);
    c.save();
    c.lineCap = 'round';
    const tips = [];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + R.r(-0.75, 0.75), L = R.r(12, 30) * s;
      const ex = x + Math.cos(a) * L + R.r(-3, 3) * s, ey = y + Math.sin(a) * L;
      c.strokeStyle = col; c.lineWidth = R.r(0.8, 1.5) * s;
      c.beginPath(); c.moveTo(x + R.r(-4, 4) * s, y); c.quadraticCurveTo(x + Math.cos(a) * L * 0.3, y - L * 0.6, ex, ey); c.stroke();
      tips.push([ex, ey]);
    }
    c.restore();
    for (const t of tips) { glow(c, t[0], t[1], 4.5 * s, tip, 0.55); c.fillStyle = rgba('#fffbe0', 0.9); circ(c, t[0], t[1], 0.9 * s); c.fill(); }
    return tips;
  }
  // irregular boulder with facets and a rim light toward (lx,ly)
  function boulder(c, R, x, y, w, h, P, lx, ly, rimA) {
    const n = 9, pts = [];
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i / (n - 1)) * Math.PI; // from left (π) over the top to right (2π)
      const rr = R.r(0.78, 1.08);
      pts.push([x + Math.cos(a) * w * rr, y + Math.sin(a) * h * rr]);
    }
    pts.push([x + w * 0.95, y + h * 0.12], [x - w * 0.95, y + h * 0.12]);
    shadowE(c, x + lx * -w * 0.25, y + h * 0.1, w * 1.25, h * 0.3, 0.45);
    shape(c, {
      fill(k) { k.fillStyle = P.rock; smooth(k, pts, true); k.fill(); },
      shade(k) {
        k.fillStyle = lin(k, x + lx * w, y - h, x - lx * w, y + h * 0.2, [[0, P.rock2], [0.55, P.rock], [1, P.rockD]]); k.fillRect(x - w * 1.3, y - h * 1.3, w * 2.6, h * 1.6);
        k.strokeStyle = rgba(P.rockD, 0.6); k.lineWidth = 1.2;
        for (let i = 0; i < 3; i++) { const fx = x + R.r(-0.6, 0.6) * w; k.beginPath(); k.moveTo(fx, y - h * R.r(0.5, 0.9)); k.lineTo(fx + R.r(-10, 10), y + h * 0.1); k.stroke(); }
        k.fillStyle = lin(k, 0, y - h * 0.2, 0, y + h * 0.15, [[0, rgba(P.rockD, 0)], [1, rgba(P.rockD, 0.7)]]); k.fillRect(x - w * 1.3, y - h * 0.2, w * 2.6, h);
      },
      rim: [{ dx: -lx * 2.2, dy: -ly * 2.2, col: P.rim, a: rimA == null ? 0.8 : rimA }],
    });
  }

  // lx: -1 = light from the left, +1 = from the right (same convention as boulder)
  // a natural lightning rod: a tapering spire of banded "coil" rock with a crystal knob that holds charge
  function coilSpire(c, R, x, by, h, w, P, lx, tipOut) {
    const lean = R.r(-0.1, 0.1) * h, ph = R.r(0, TAU), turns = Math.max(3, Math.round(h / 26));
    const cx = (k) => x + lean * k * k, hw = (k) => w * (1 - 0.82 * k) * (0.78 + 0.3 * Math.abs(Math.sin(k * turns * Math.PI + ph)));
    const L = [], Rr = [];
    for (let i = 0; i <= 40; i++) { const k = i / 40, y = by - k * h; L.push([cx(k) - hw(k), y]); Rr.push([cx(k) + hw(k), y]); }
    const outline = L.concat(Rr.reverse());
    const tx = cx(1), ty = by - h;
    shadowE(c, x, by + 2, w * 2.2, w * 0.45, 0.45);
    shape(c, {
      fill(k) { k.fillStyle = P.rock; poly(k, outline); k.fill(); },
      shade(k) {
        k.fillStyle = lin(k, x + w * lx, 0, x - w * lx, 0, [[0, P.rock2], [0.45, P.rock], [1, P.rockD]]); k.fillRect(x - w * 2 + Math.min(0, lean), ty - 10, w * 4 + Math.abs(lean), h + 20);
        // coil bands: a dark groove at each waist, a lit crest on each bulge (on the side facing the light)
        const a0 = lx < 0 ? Math.PI * 0.5 : Math.PI * 0.05, a1 = lx < 0 ? Math.PI * 0.95 : Math.PI * 0.5;
        for (let i = -1; i <= turns; i++) {
          const kc = (i + 0.5 - ph / Math.PI) / turns, kg = kc + 0.5 / turns;
          if (kg > 0 && kg < 0.97) {
            const y = by - kg * h, ww = hw(kg) * 1.15, c0 = cx(kg);
            k.strokeStyle = rgba(P.rockD, 0.85); k.lineWidth = Math.max(1, w * 0.2 * (1 - kg * 0.7));
            k.beginPath(); k.ellipse(c0, y, ww, ww * 0.34, -0.2 * lx, 0, Math.PI); k.stroke();
          }
          if (kc > 0 && kc < 0.95) {
            const y = by - kc * h, ww = hw(kc) * 0.95, c0 = cx(kc);
            k.strokeStyle = rgba(P.rock2, 0.75); k.lineWidth = Math.max(0.8, w * 0.13 * (1 - kc * 0.7));
            k.beginPath(); k.ellipse(c0, y + ww * 0.1, ww, ww * 0.34, -0.2 * lx, a0, a1); k.stroke();
          }
        }
        k.fillStyle = lin(k, 0, by - h * 0.25, 0, by, [[0, rgba(P.rockD, 0)], [1, rgba(P.rockD, 0.55)]]); k.fillRect(x - w * 3, by - h * 0.25, w * 6, h * 0.3);
      },
      rim: [{ dx: -lx * 2, dy: 0, col: P.rim, a: 0.75 }, { dx: -lx * 4, dy: 0, col: P.rim, a: 0.22 }],
    });
    // crystal knob
    glow(c, tx, ty - 3, w * 2.6 + 10, P.spark, 0.4);
    c.fillStyle = lin(c, tx - 4, ty - 10, tx + 4, ty, [[0, '#fffbe0'], [1, P.spark]]);
    poly(c, [[tx, ty - w * 0.9 - 6], [tx + w * 0.45 + 2, ty - 2], [tx, ty + 2], [tx - w * 0.45 - 2, ty - 2]]); c.fill();
    if (tipOut) tipOut.push([tx, ty - 4, w]);
  }

  // puddle with reflected sky gradient, wet halo and optional vertical reflection streaks
  function puddle(c, R, x, y, rx, ry, P, streaks) {
    const pts = [], f1 = R.r(0, TAU), f2 = R.r(0, TAU), lobe = R.r(0.12, 0.25);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU, k = 1 + lobe * Math.sin(a * 2 + f1) + 0.1 * Math.sin(a * 5 + f2) + R.r(-0.05, 0.05);
      pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]);
    }
    // wet halo
    c.save(); c.translate(x, y); c.scale(1, (ry * 1.6) / (rx * 1.3));
    c.fillStyle = rad(c, 0, 0, rx * 0.7, 0, 0, rx * 1.3, [[0, rgba(P.wet, 0.45)], [1, rgba(P.wet, 0)]]); c.fillRect(-rx * 1.4, -rx * 1.4, rx * 2.8, rx * 2.8);
    c.restore();
    c.save();
    smooth(c, pts, true); c.clip();
    // reflected sky: horizon colours at the far edge, the high sky toward the viewer (a flat mirror, no relief shading)
    c.fillStyle = lin(c, 0, y - ry * 1.1, 0, y + ry * 1.1, [[0, P.refl[0]], [0.5, P.refl[1]], [1, P.refl[2]]]); c.fillRect(x - rx * 1.4, y - ry * 1.4, rx * 2.8, ry * 2.8);
    if (streaks) for (const st of streaks) {
      if (st[0] < x - rx * 1.2 || st[0] > x + rx * 1.2) continue;
      c.fillStyle = lin(c, 0, y - ry, 0, y + ry, [[0, rgba(st[1], st[2])], [0.7, rgba(st[1], st[2] * 0.3)], [1, rgba(st[1], 0)]]);
      c.beginPath(); c.moveTo(st[0] - st[3], y - ry * 1.2); c.lineTo(st[0] + st[3], y - ry * 1.2); c.lineTo(st[0] + st[3] * 1.6, y + ry * 1.2); c.lineTo(st[0] - st[3] * 1.6, y + ry * 1.2); c.fill();
    }
    c.strokeStyle = rgba(P.shine, 0.28); c.lineWidth = 0.8;
    for (let i = 0; i < 4; i++) { const yy = y - ry * 0.35 + i * ry * 0.32, w = rx * R.r(0.15, 0.45), ox = R.r(-0.35, 0.35) * rx; line(c, x + ox - w, yy, x + ox + w, yy); c.stroke(); }
    c.restore();
    c.strokeStyle = rgba(P.lip, 0.55); c.lineWidth = 1; smooth(c, pts, true); c.stroke();
  }
  // ground grain: short perspective dashes and speckles
  function grain(c, R, y0, y1, n, light, dark, a) {
    for (let i = 0; i < n; i++) {
      const y = y0 + Math.pow(R(), 0.8) * (y1 - y0), k = (y - y0) / (y1 - y0), x = R.r(-10, W + 10), l = 2 + k * 14 * R();
      c.strokeStyle = rgba(R() < 0.5 ? light : dark, a * R.r(0.4, 1)); c.lineWidth = 0.6 + k * 1.4;
      line(c, x, y, x + l, y + R.r(-0.4, 0.4) * k); c.stroke();
    }
  }
  function speckle(c, R, y0, y1, n, cols, a) {
    for (let i = 0; i < n; i++) {
      const y = y0 + R() * (y1 - y0), k = (y - y0) / (y1 - y0);
      c.fillStyle = rgba(R.pick(cols), a * R.r(0.3, 1));
      c.fillRect(R.r(0, W), y, 0.8 + k * 1.6, 0.6 + k);
    }
  }
  function pebbles(c, R, n, area, P, lx) {
    for (let i = 0; i < n; i++) {
      const y = R.r(area[1], area[3]), k = (y - 300) / 300, x = R.r(area[0], area[2]), s = (1.2 + k * 4) * R.r(0.6, 1.4);
      shadowE(c, x + 1, y + s * 0.3, s * 1.6, s * 0.55, 0.35);
      c.fillStyle = lin(c, x - s, y - s, x + s, y + s, [[0, P.rock2], [1, P.rockD]]);
      ell(c, x, y, s * 1.2, s * 0.7, R.r(-0.3, 0.3)); c.fill();
      c.fillStyle = rgba(P.rim, 0.5); ell(c, x - lx * s * 0.4, y - s * 0.35, s * 0.5, s * 0.22); c.fill();
    }
  }
  function vignette(c, a, col) {
    c.fillStyle = rad(c, W / 2, H * 0.48, H * 0.45, W / 2, H * 0.5, W * 0.68, [[0, rgba(col, 0)], [0.7, rgba(col, a * 0.5)], [1, rgba(col, a)]]);
    c.fillRect(0, 0, W, H);
  }
  function stars(c, R, n, y0, y1, col, mask) {
    for (let i = 0; i < n; i++) {
      const x = R.r(0, W), y = y0 + Math.pow(R(), 1.4) * (y1 - y0);
      if (mask && !mask(x, y)) continue;
      const b = R(), s = b > 0.96 ? 1.6 : b > 0.8 ? 1.1 : 0.7;
      c.fillStyle = rgba(col, R.r(0.35, 0.95) * (1 - (y - y0) / (y1 - y0) * 0.6));
      c.fillRect(x, y, s, s);
      if (b > 0.97) { glow(c, x + 0.5, y + 0.5, 6, col, 0.5); c.strokeStyle = rgba(col, 0.4); c.lineWidth = 0.6; line(c, x - 5, y + 0.5, x + 6, y + 0.5); c.stroke(); line(c, x + 0.5, y - 5, x + 0.5, y + 6); c.stroke(); }
    }
  }
  // lazily built per-scene data for live() (deterministic from rnd)
  function once(key, rnd, build) { const D = once.m || (once.m = {}); return D[key] || (D[key] = build(rnd)); }

  // =====================================================================
  // storm_0 — 避雷港 (dusk harbour on the landing plateau)
  // =====================================================================
  const HB = {
    hy: 300, sunX: 400, sunY: 290,
    towerX: 700, towerTop: 100,
    rock: '#5a4f80', rock2: '#9a86b4', rockD: '#2a2346', rim: '#ffd59a',
    glass: '#8fa7c9', glassD: '#3b4466', glassHi: '#eaf4ff',
    cu: '#b86a3e', cuL: '#f3b07a', cuD: '#4a2626', verd: '#69b8a4',
  };
  // the worn trail from the landing ring (left) to the corridor gate (right): dips toward the viewer mid-way
  const HB_KNOTS = [[120, 466], [260, 486], [420, 494], [580, 474], [740, 456], [900, 452]];
  function hbPathY(x) {
    const K = HB_KNOTS;
    if (x <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) if (x <= K[i][0]) { const u = (x - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), s = (1 - Math.cos(u * Math.PI)) / 2; return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * s; }
    return K[K.length - 1][1];
  }

  function paintHarbor(c, rnd) {
    const R = mk(rnd, 40401), hy = HB.hy, sx = HB.sunX, sy = HB.sunY;

    // ---- 1. sky ----
    c.fillStyle = lin(c, 0, 0, 0, hy, [[0, '#15123a'], [0.25, '#2b2566'], [0.52, '#5a4892'], [0.74, '#9c6ea6'], [0.88, '#e09a86'], [1, '#ffd49a']]);
    c.fillRect(0, 0, W, hy + 20);
    eglow(c, sx, sy, 520, 150, '#ffbe7a', 0.5);
    glow(c, sx, sy, 170, '#fff1c4', 0.75);
    glow(c, sx, sy, 60, '#ffffff', 0.6);
    // god rays fanning up from the gap
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI / 2 + R.r(-1.25, 1.25), a2 = a + R.r(0.025, 0.07), L = R.r(260, 420);
      c.fillStyle = lin(c, sx, sy, sx + Math.cos(a) * L, sy + Math.sin(a) * L, [[0, rgba('#ffe2a8', R.r(0.05, 0.11))], [1, rgba('#ffe2a8', 0)]]);
      poly(c, [[sx, sy], [sx + Math.cos(a) * L, sy + Math.sin(a) * L], [sx + Math.cos(a2) * L, sy + Math.sin(a2) * L]]); c.fill();
    }
    c.restore();
    stars(c, R, 60, 40, 120, '#e8e4ff', (x) => x < 470);

    // ---- 2. high broken cloud deck (left), lit from beneath by the low sun ----
    for (let row = 0; row < 3; row++) {
      const y = 70 + row * 34, x1 = 520 - row * 40;
      const puffs = bandPuffs(R, -40, x1, y, 40 - row * 7, 9, { rf: (x) => 0.65 + 0.55 * Math.abs(Math.sin(x / 110 + row)) });
      puffCloud(c, puffs, {
        sh: mix('#241e56', '#4a3c86', row * 0.3), body: mix('#3a3274', '#6a5296', row * 0.3), lit: mix('#f6b48c', '#ffd8a0', row * 0.4), L: [0.3, 0.95],
        kf: (p) => cl01(1 - Math.abs(p.x - sx) / 650) * 0.85 + 0.1,
        rims: [{ d: 1.5, col: '#ffd9a6', a: 0.45 }],
        erase(x) { if (row === 0) { x.fillStyle = 'rgba(0,0,0,1)'; for (let i = 0; i < 6; i++) { circ(x, R.r(0, 480), y - 30 + R.r(-10, 10), R.r(20, 40)); x.fill(); } } },
      });
    }
    // glowing horizon stratus strips near the gap
    for (let i = 0; i < 6; i++) {
      const y = R.r(232, 278), x0 = R.r(-50, 600), len = R.r(160, 380), th = R.r(3, 7);
      const d = Math.abs(x0 + len / 2 - sx) / 500;
      c.fillStyle = lin(c, x0, 0, x0 + len, 0, [[0, rgba('#ffe6b8', 0)], [0.3, rgba(mix('#ffe9c0', '#c48aa8', d), 0.6)], [0.7, rgba(mix('#ffe9c0', '#c48aa8', d), 0.5)], [1, rgba('#ffe6b8', 0)]]);
      ell(c, x0 + len / 2, y, len / 2, th); c.fill();
      c.fillStyle = rgba('#6a4c88', 0.35); ell(c, x0 + len / 2, y + th * 0.7, len / 2.2, th * 0.5); c.fill();
    }

    // ---- 3. the thunderhead behind the tower ----
    const th = [[468, 262], [478, 238], [496, 214], [490, 188], [506, 160], [530, 132], [520, 110], [480, 98], [430, 86], [396, 70], [410, 52], [470, 42], [560, 34], [680, 28], [800, 26], [920, 30], [1000, 36], [1000, 262]];
    const thP = outlinePuffs(R, th, 24, 92, { skipEdge: (a, b) => (a[0] >= 1000 && b[0] >= 1000) || (a[1] >= 262 && b[1] >= 262), rf: (x, y) => 0.7 + 0.7 * cl01((y - 30) / 220) });
    // a second ring of mid-size billows just inside the outline gives the cauliflower its depth
    const inner2 = outlinePuffs(R, th.map((p) => [p[0] + (p[0] < 900 ? 26 : 0), p[1] + (p[1] < 250 ? 24 : 0)]), 40, 1e4, { skipEdge: (a, b) => (a[0] >= 900 && b[0] >= 900) || (a[1] >= 250 && b[1] >= 250) }).filter((p) => p.e);
    for (const p of inner2) p.e = 0.6;
    const thAll = thP.filter((p) => !p.e).concat(inner2, thP.filter((p) => p.e));
    puffCloud(c, thAll, {
      sh: '#2a225a', sh2: '#1e1848', body: '#4a3e80', lit: '#ffc49a', L: [-0.72, 0.6], dark: 0.45,
      litf: (p) => mix('#ffd6a4', '#cfa0cc', cl01((250 - p.y) / 190)),
      bodyf: (p) => mix('#5a4a8c', '#33296a', cl01((p.x - 520) / 420 + (120 - p.y) / 400)),
      kf: (p) => (p.e === 1 ? 0.95 : p.e ? 0.6 : 0.2) * cl01(1.3 - (p.x - 470) / 380) * (0.5 + 0.5 * cl01((p.y - 40) / 200)),
      base: [214, 262, 0.55],
      side: [600, 1000, 0.35, '#1c1644'],
      glows: [[650, 160, 130, '#ffe2b8', 0.14], [840, 120, 90, '#f0dcff', 0.1], [530, 236, 90, '#ffcf8a', 0.34]],
      rims: [{ d: 1.5, col: '#fff2d0', a: 0.45 }, { d: 4, col: '#ffcf9a', a: 0.14 }],
      erase(x) { x.fillStyle = lin(x, 0, 250, 0, 268, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]); x.fillRect(0, 250, W, 60); },
    });
    // a nearer, lower cloud tower on the right gives the storm mass a second plane
    const th2 = [[786, 262], [796, 236], [786, 212], [800, 186], [826, 164], [858, 150], [900, 140], [940, 128], [1000, 122], [1000, 262]];
    const th2P = outlinePuffs(R, th2, 20, 60, { skipEdge: (a, b) => (a[0] >= 1000 && b[0] >= 1000) || (a[1] >= 262 && b[1] >= 262) });
    puffCloud(c, th2P, {
      sh: '#221a4c', sh2: '#1a143e', body: '#3a3070', lit: '#f6b896', L: [-0.8, 0.45], dark: 0.5,
      kf: (p) => (p.e ? 0.75 : 0.15) * cl01(1.2 - (p.x - 790) / 200),
      base: [222, 262, 0.6],
      glows: [[880, 200, 70, '#e8d8ff', 0.12]],
      rims: [{ d: 1.5, col: '#ffe6c4', a: 0.5 }],
      erase(x) { x.fillStyle = lin(x, 0, 250, 0, 268, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]); x.fillRect(0, 250, W, 60); },
    });
    // rain curtain under the cell (far right)
    c.save(); c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 70; i++) {
      const x = R.r(760, 980), y = R.r(250, 262);
      c.strokeStyle = rgba('#8a78b8', R.r(0.08, 0.2)); c.lineWidth = R.r(0.6, 1.6);
      line(c, x, y, x - 12, 300); c.stroke();
    }
    c.restore();

    // ---- 4. distant mesas and the cloud sea below the plateau edge ----
    const mesas = [[250, 380, 262, 2], [480, 590, 258, 2], [-40, 120, 244, 1], [90, 250, 256, 1], [560, 720, 250, 1], [650, 880, 236, 0], [840, 1000, 252, 0]];
    for (const m of mesas) {
      const [x0, x1, top, far] = m, haze = 0.3 + far * 0.2, base = 302;
      const col = mix('#2c2258', '#c08ab0', haze + 0.25 * cl01(1 - Math.abs((x0 + x1) / 2 - sx) / 300)), pts = [[x0, base]];
      let x = x0 + R.r(8, 18), y = top + R.r(4, 10);
      pts.push([x0 + 4, base - 10], [x, y]);
      for (let xx = x + 10; xx < x1 - 18; xx += R.r(8, 18)) pts.push([xx, top + R.r(-2, 3)]);
      pts.push([x1 - R.r(8, 18), top + R.r(4, 10)], [x1 - 4, base - 12], [x1, base]);
      shape(c, {
        fill(k) { k.fillStyle = col; poly(k, pts); k.fill(); },
        shade(k) {
          k.strokeStyle = rgba(mix(col, '#ffe0b0', 0.3), 0.12); k.lineWidth = 1;
          for (let yy = top + 5; yy < base; yy += R.r(5, 9)) { line(k, x0, yy, x1, yy + R.r(-1, 1)); k.stroke(); }
          k.strokeStyle = rgba('#1e1640', 0.18); k.lineWidth = 1.4;
          for (let gx = x0 + 8; gx < x1; gx += R.r(7, 16)) { k.beginPath(); k.moveTo(gx, top + R.r(2, 6)); k.lineTo(gx + R.r(-3, 3), base); k.stroke(); }
          k.fillStyle = lin(k, 0, top, 0, base, [[0, rgba('#ffd8a8', 0)], [1, rgba('#e8a890', 0.55)]]); k.fillRect(x0 - 5, top - 5, x1 - x0 + 10, base - top + 10);
        },
        rim: [{ dx: 0, dy: 1.5, col: mix('#ffe9bd', '#e0a7b8', Math.abs((x0 + x1) / 2 - sx) / 500), a: 0.8 }],
      });
    }
    // far rod network on the mesas
    const farTips = [];
    for (const xx of [30, 168, 210, 560, 606, 690, 742, 868, 930]) {
      const base = 262 + R.r(0, 10), h = R.r(26, 54);
      c.strokeStyle = rgba('#3c3168', 0.85); c.lineWidth = 1.4; line(c, xx, base, xx, base - h); c.stroke();
      c.lineWidth = 0.8; line(c, xx - 4, base - h * 0.7, xx + 4, base - h * 0.7); c.stroke();
      farTips.push([xx, base - h - 1]);
      glow(c, xx, base - h - 1, 7, '#ffe48a', 0.6);
    }
    // cloud sea glowing just beyond the plateau edge
    const sea = bandPuffs(R, -30, 990, 296, 20, 3, { rf: (x) => 0.75 + 0.35 * Math.sin(x / 70) });
    puffCloud(c, sea, {
      sh: '#6c5290', sh2: '#5a4680', body: '#9a76a6', lit: '#ffe0b4', L: [0, -1],
      kf: (p) => cl01(1.1 - Math.abs(p.x - sx) / 480),
      rims: [{ d: 1.2, col: '#fff2d0', a: 0.45 }],
    });
    eglow(c, sx, 298, 300, 18, '#fff0c8', 0.35);

    // ---- 5. harbour hangar (left edge) ----
    shape(c, {
      fill(k) {
        k.fillStyle = '#4a3f72';
        k.beginPath(); k.moveTo(-20, 304); k.lineTo(-20, 252); k.bezierCurveTo(10, 222, 90, 220, 124, 252); k.lineTo(130, 304); k.closePath(); k.fill();
      },
      shade(k) {
        k.fillStyle = lin(k, 130, 230, -20, 300, [[0, '#9b7fae'], [0.4, '#5d4f86'], [1, '#2e2650']]); k.fillRect(-20, 210, 160, 100);
        k.strokeStyle = rgba('#2a2248', 0.7); k.lineWidth = 1.4;
        for (let i = 0; i < 7; i++) { const xx = -10 + i * 20; k.beginPath(); k.moveTo(xx, 304); k.quadraticCurveTo(xx + 6, 240, xx + 12, 228 + Math.abs(i - 3) * 4); k.stroke(); }
        // lit arched windows
        for (let i = 0; i < 5; i++) {
          const wx = 8 + i * 22, wy = 268;
          k.fillStyle = rgba('#ffd27a', 0.95); k.beginPath(); k.moveTo(wx, wy + 14); k.lineTo(wx, wy + 4); k.arc(wx + 5, wy + 4, 5, Math.PI, 0); k.lineTo(wx + 10, wy + 14); k.closePath(); k.fill();
          k.fillStyle = rgba('#7a4a3a', 0.8); k.fillRect(wx + 4.4, wy, 1.2, 14);
        }
        k.fillStyle = rgba('#1e1838', 0.9); k.fillRect(44, 286, 26, 18);
        k.fillStyle = rgba('#ffcf7a', 0.5); k.fillRect(46, 288, 22, 2);
      },
      rim: [{ dx: -1.6, dy: 1.2, col: '#ffd9a0', a: 0.9 }],
    });
    for (let i = 0; i < 5; i++) glow(c, 13 + i * 22, 276, 16, '#ffc46a', 0.35);

    // ---- 6. mooring masts + the moored dirigible ----
    const mast = (x, base, h, lamp) => {
      const top = base - h;
      c.save();
      c.strokeStyle = '#3a2e58'; c.lineWidth = 2.2;
      line(c, x - 8, base, x - 2.5, top); c.stroke(); line(c, x + 8, base, x + 2.5, top); c.stroke();
      c.lineWidth = 0.9;
      for (let k = 0; k < 8; k++) {
        const y0 = base - (h * k) / 8, y1 = base - (h * (k + 1)) / 8, w0 = 8 - (5.5 * k) / 8, w1 = 8 - (5.5 * (k + 1)) / 8;
        line(c, x - w0, y0, x + w1, y1); c.stroke(); line(c, x + w0, y0, x - w1, y1); c.stroke();
      }
      c.strokeStyle = rgba('#ffd59a', 0.7); c.lineWidth = 1; line(c, x - 8.5, base, x - 3, top); c.stroke();
      c.fillStyle = '#4a3a62'; poly(c, [[x - 7, top + 2], [x + 7, top + 2], [x + 3, top - 8], [x - 3, top - 8]]); c.fill();
      c.fillStyle = HB.cu; c.fillRect(x - 8, top + 1, 16, 3);
      c.restore();
      if (lamp) { glow(c, x, top - 10, 22, '#ffd27a', 0.6); c.fillStyle = '#fff3c8'; circ(c, x, top - 10, 2.2); c.fill(); }
      return [x, top - 10];
    };
    const m1 = mast(150, 302, 108, true), m2 = mast(338, 304, 124, true);
    // dirigible (backlit), nose moored to mast 2
    const ax = 236, ay = 160, arx = 92, ary = 27;
    shape(c, {
      fill(k) {
        k.fillStyle = '#3b3266';
        ell(k, ax, ay, arx, ary, -0.02); k.fill();
        // tail fins
        poly(k, [[ax - arx + 18, ay - 6], [ax - arx - 18, ay - 30], [ax - arx - 8, ay - 4]]); k.fill();
        poly(k, [[ax - arx + 18, ay + 6], [ax - arx - 18, ay + 28], [ax - arx - 8, ay + 4]]); k.fill();
        // gondola
        k.beginPath(); k.moveTo(ax - 34, ay + ary - 2); k.lineTo(ax + 26, ay + ary - 2); k.lineTo(ax + 20, ay + ary + 14); k.lineTo(ax - 28, ay + ary + 14); k.closePath(); k.fill();
      },
      shade(k) {
        k.fillStyle = lin(k, 0, ay - ary, 0, ay + ary + 16, [[0, '#2a2252'], [0.55, '#4f417e'], [1, '#c0809a']]); k.fillRect(ax - arx - 30, ay - ary - 40, arx * 2 + 60, ary * 2 + 80);
        k.strokeStyle = rgba('#251d46', 0.6); k.lineWidth = 1.2;
        for (let i = -4; i <= 4; i++) { const xx = ax + i * 19; k.beginPath(); k.ellipse(xx, ay, 3 + Math.abs(i) * 1.2, ary * Math.sqrt(Math.max(0.05, 1 - (i * 19 / arx) ** 2)), 0, 0, TAU); k.stroke(); }
        k.strokeStyle = rgba(HB.cu, 0.8); k.lineWidth = 2.2; k.beginPath(); k.ellipse(ax, ay, arx - 1, ary - 1, -0.02, 0.15, Math.PI - 0.15); k.stroke();
        for (let i = 0; i < 6; i++) { k.fillStyle = rgba('#ffd27a', 0.95); k.fillRect(ax - 28 + i * 9, ay + ary + 3, 5, 5); }
      },
      rim: [{ dx: -1.5, dy: -2, col: '#ffe2b0', a: 0.9 }, { dx: 1.6, dy: -1.2, col: '#ffcf9a', a: 0.55 }],
    });
    for (let i = 0; i < 6; i++) glow(c, ax - 25 + i * 9, ay + ary + 5, 9, '#ffc46a', 0.35);
    glow(c, ax + arx - 2, ay, 14, '#ffe27a', 0.6);
    // tethers
    c.strokeStyle = rgba('#2e2550', 0.9); c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(ax + arx - 2, ay + 2); c.quadraticCurveTo(m2[0] - 4, m2[1] - 2, m2[0], m2[1] + 8); c.stroke();
    for (const [dx, gx] of [[-40, 112], [10, 198], [-70, 62]]) { c.beginPath(); c.moveTo(ax + dx, ay + ary - 4); c.quadraticCurveTo(ax + dx - 10, ay + 90, gx, 300); c.stroke(); }
    c.beginPath(); c.moveTo(m1[0], m1[1] + 6); c.quadraticCurveTo(245, 230, m2[0], m2[1] + 10); c.stroke();
    // pennant lamps on the line between masts
    for (let i = 1; i < 9; i++) {
      const k = i / 9, px = m1[0] + (m2[0] - m1[0]) * k, py = (1 - k) * (1 - k) * (m1[1] + 6) + 2 * (1 - k) * k * 230 + k * k * (m2[1] + 10);
      glow(c, px, py + 2, 7, i % 2 ? '#ffe07a' : '#8ff0e0', 0.55); c.fillStyle = i % 2 ? '#fff0b0' : '#c8fff4'; circ(c, px, py + 2, 1.5); c.fill();
    }

    // ---- 7. the copper lightning tower 引雷塔 ----
    paintTower(c, R);

    // ---- 8. ground: the harbour plateau ----
    c.fillStyle = lin(c, 0, hy, 0, H, [[0, '#9c88aa'], [0.08, '#7a6c9a'], [0.35, '#5f5784'], [0.75, '#4a4470'], [1, '#353054']]);
    c.fillRect(0, hy, W, H - hy);
    eglow(c, sx, hy + 6, 460, 34, '#ffd7a0', 0.42);
    eglow(c, sx, hy + 2, 220, 10, '#fff0d0', 0.4);
    // big tonal patches (natural rock)
    for (let i = 0; i < 26; i++) {
      const y = R.r(320, 600), x = R.r(0, W), rx = R.r(40, 130) * (0.5 + (y - 300) / 300);
      c.fillStyle = rgba(R() < 0.5 ? '#2c2648' : '#9a8cc0', R.r(0.04, 0.09)); ell(c, x, y, rx, rx * 0.22); c.fill();
    }
    c.save(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = lin(c, 0, hy, 0, H, [[0, rgba('#ffcf9a', 0.16)], [0.5, rgba('#ffcf9a', 0.05)], [1, rgba('#ffcf9a', 0)]]);
    poly(c, [[sx - 30, hy], [sx + 30, hy], [sx + 160, H], [sx - 160, H]]); c.fill();
    c.restore();
    grain(c, R, hy + 4, H, 2600, '#b9aee0', '#231e3e', 0.12);
    speckle(c, R, hy + 4, H, 1800, ['#c8bfe8', '#2a2446', '#e8c89a'], 0.25);
    // strata cracks
    c.save();
    for (let i = 0; i < 16; i++) {
      let x = R.r(0, W), y = R.r(340, 590);
      const pts = [[x, y]];
      for (let j = 0; j < 5; j++) { x += R.r(14, 40); y += R.r(-4, 4); pts.push([x, y]); }
      pathPts(c, pts); c.strokeStyle = rgba('#241e3c', 0.35); c.lineWidth = 1.2; c.stroke();
      c.translate(0, 1.2); pathPts(c, pts); c.strokeStyle = rgba('#b8a8d8', 0.12); c.lineWidth = 1; c.stroke(); c.translate(0, -1.2);
    }
    c.restore();

    // quay pavement along the edge
    c.save();
    let y = hy + 1;
    for (let row = 0; y < 344; row++) {
      const rh = 3 + (y - hy) * 0.16, tw = rh * 3.4, off = (row % 2) * tw * 0.5;
      for (let x = -off; x < W; x += tw) {
        const tone = R.r(-0.06, 0.06), base = mix('#8a7eae', '#6a5f90', cl01((y - hy) / 44 + tone));
        c.fillStyle = base; c.fillRect(x + 0.6, y + 0.6, tw - 1.2, rh - 1);
        c.fillStyle = rgba('#ffe2b8', 0.12 * (1 - Math.abs(x - sx) / 600)); c.fillRect(x + 0.6, y + 0.6, tw - 1.2, 1);
      }
      y += rh;
    }
    c.fillStyle = lin(c, 0, 330, 0, 346, [[0, 'rgba(0,0,0,0)'], [1, rgba('#3a3460', 0.0)]]);
    c.restore();
    // soften pavement into the rock
    c.fillStyle = lin(c, 0, 326, 0, 350, [[0, rgba('#5f5784', 0)], [1, rgba('#5f5784', 0.9)]]); c.fillRect(0, 326, W, 30);
    eglow(c, sx, hy + 10, 400, 24, '#ffd7a0', 0.22);
    // kerb + rail along the very edge
    c.fillStyle = '#bba8c8'; c.fillRect(0, hy - 1, W, 2.2);
    c.fillStyle = rgba('#2c2448', 0.6); c.fillRect(0, hy + 1.2, W, 1.2);
    c.strokeStyle = rgba('#3a3058', 0.9); c.lineWidth = 1;
    const posts = [];
    for (let x = 6; x < W; x += 34) posts.push(x);
    for (const x of posts) { c.fillStyle = '#3a3058'; c.fillRect(x - 1.2, hy - 9, 2.4, 9); c.fillStyle = rgba('#ffd59a', 0.7); c.fillRect(x - 1.2, hy - 9, 1, 9); }
    c.beginPath();
    for (let i = 0; i < posts.length - 1; i++) { c.moveTo(posts[i], hy - 7); c.quadraticCurveTo((posts[i] + posts[i + 1]) / 2, hy - 4, posts[i + 1], hy - 7); }
    c.stroke();
    // quay lamps
    const lamps = [];
    for (const x of [220, 470, 560, 860]) {
      c.fillStyle = '#2e2550'; c.fillRect(x - 1.5, hy - 26, 3, 27);
      c.fillStyle = '#3e3262'; c.fillRect(x - 4, hy - 30, 8, 5);
      glow(c, x, hy - 29, 26, '#ffd27a', 0.55); c.fillStyle = '#fff4cc'; circ(c, x, hy - 29, 2.2); c.fill();
      eglow(c, x, hy + 3, 30, 5, '#ffd27a', 0.3);
      lamps.push([x, hy - 29]);
    }

    // landing ring (the 萤火号 touch-down pad) around the ship portal
    const px = 132, py = 470;
    shadowE(c, px, py + 4, 128, 40, 0.3);
    c.fillStyle = rgba('#7c72a2', 0.9); ell(c, px, py, 118, 34); c.fill();
    c.fillStyle = lin(c, 0, py - 34, 0, py + 34, [[0, '#8e84b4'], [1, '#5e5686']]); ell(c, px, py, 112, 31); c.fill();
    c.strokeStyle = rgba('#3c3562', 0.8); c.lineWidth = 2; ell(c, px, py, 104, 28); c.stroke();
    c.strokeStyle = rgba('#ffd86a', 0.55); c.lineWidth = 2.2; ell(c, px, py, 92, 24.5); c.stroke();
    c.strokeStyle = rgba('#3c3562', 0.5); c.lineWidth = 1; ell(c, px, py, 70, 18.5); c.stroke(); ell(c, px, py, 38, 10); c.stroke();
    for (let i = 0; i < 12; i++) { // chevrons pointing in
      const a = (i / 12) * TAU, cx = px + Math.cos(a) * 82, cy = py + Math.sin(a) * 21.5;
      c.save(); c.translate(cx, cy); c.scale(1, 0.27); c.rotate(a + Math.PI);
      c.fillStyle = rgba('#e8dcff', 0.35); poly(c, [[-6, -6], [4, 0], [-6, 6], [-3, 0]]); c.fill();
      c.restore();
    }
    const padLights = [];
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, lx = px + Math.cos(a) * 98, ly = py + Math.sin(a) * 26; padLights.push([lx, ly]); c.fillStyle = '#ffe48a'; circ(c, lx, ly, 1.4); c.fill(); glow(c, lx, ly, 6, '#ffd86a', 0.45); }

    // worn trail from the landing ring to the corridor gate: feathered light ground, flagstones, guide studs
    const trail = [];
    for (let x = 170; x <= 900; x += 6) trail.push([x, hbPathY(x)]);
    c.save();
    for (let i = 0; i < trail.length; i += 2) {
      const p = trail[i];
      c.save(); c.translate(p[0], p[1]); c.scale(1, 0.32);
      c.fillStyle = rad(c, 0, 0, 0, 0, 0, 46, [[0, rgba('#b4a8d4', 0.07)], [0.6, rgba('#b4a8d4', 0.035)], [1, rgba('#b4a8d4', 0)]]);
      c.fillRect(-46, -46, 92, 92); c.restore();
    }
    c.restore();
    for (let i = 0; i < 46; i++) {
      const x = R.r(180, 880), w = R.r(8, 15), h = w * R.r(0.28, 0.36), y = hbPathY(x) + R.n() * 11;
      const pts = [];
      for (let j = 0; j < 7; j++) { const a = (j / 7) * TAU + R.r(-0.2, 0.2), k = R.r(0.75, 1.05); pts.push([x + Math.cos(a) * w * k, y + Math.sin(a) * h * k]); }
      c.fillStyle = rgba('#241e3e', 0.3); c.save(); c.translate(0.6, 1.1); poly(c, pts); c.fill(); c.restore();
      c.fillStyle = mix('#6e6596', '#857ab0', R()); poly(c, pts); c.fill();
      c.fillStyle = rgba('#ffe2c0', 0.12); c.save(); poly(c, pts); c.clip(); c.fillRect(x - w, y - h, w * 2, h * 0.5); c.restore();
    }
    // copper guide studs (pulse toward the gate in live)
    const studs = [];
    for (let x = 214; x < 860; x += 30) {
      const y = hbPathY(x), s = 0.8 + (y - 300) / 400;
      c.fillStyle = HB.cuD; ell(c, x, y + 0.6, 4.2 * s, 1.8 * s); c.fill();
      c.fillStyle = HB.cu; ell(c, x, y, 3.4 * s, 1.4 * s); c.fill();
      c.fillStyle = '#ffe9a0'; ell(c, x - 0.6, y - 0.4, 1.6 * s, 0.6 * s); c.fill();
      glow(c, x, y, 8, '#ffd86a', 0.3);
      studs.push([x, y]);
    }
    // a matching touch-down ring at the corridor gate
    c.strokeStyle = rgba('#d4c8ec', 0.3); c.lineWidth = 1.6; ell(c, 890, 452, 62, 17); c.stroke();
    c.strokeStyle = rgba('#ffd86a', 0.4); c.lineWidth = 1.4; ell(c, 890, 452, 52, 14); c.stroke();
    for (let i = 0; i < 3; i++) { const ax = 806 + i * 13, ay = hbPathY(ax); c.fillStyle = rgba('#ffe7a8', 0.32); poly(c, [[ax, ay - 6], [ax + 8, ay], [ax, ay + 6], [ax + 3, ay]]); c.fill(); }

    // grounding strips fanning from the tower base toward the viewer (leading lines)
    const tb = [HB.towerX, hy + 6];
    for (const ex of [600, 840]) {
      const pts = [];
      for (let k = 0; k <= 30; k++) { const u = k / 30, yy = tb[1] + (H + 10 - tb[1]) * u; pts.push([tb[0] + (ex - tb[0]) * u * u * 0.6 + (ex - tb[0]) * u * 0.4, yy]); }
      for (let k = 0; k < 30; k++) {
        const a = pts[k], b = pts[k + 1], s = 0.4 + (a[1] - hy) / 300;
        c.strokeStyle = rgba(HB.cuD, 0.45); c.lineWidth = 2.6 * s; line(c, a[0], a[1], b[0], b[1]); c.stroke();
        c.strokeStyle = rgba(HB.cu, 0.55); c.lineWidth = 1.4 * s; line(c, a[0], a[1], b[0], b[1]); c.stroke();
        c.strokeStyle = rgba(HB.cuL, 0.35); c.lineWidth = 0.6 * s; line(c, a[0] - 0.4, a[1], b[0] - 0.4, b[1]); c.stroke();
      }
      for (let k = 6; k < 30; k += 7) { const p = pts[k], s = 0.6 + (p[1] - hy) / 260; c.fillStyle = HB.cuD; ell(c, p[0], p[1], 5 * s, 2 * s); c.fill(); c.fillStyle = rgba(HB.verd, 0.6); ell(c, p[0], p[1] - 0.4, 3.4 * s, 1.2 * s); c.fill(); }
    }
    // strike scorch around the tower base (Lichtenberg figure burnt into the pavement)
    {
      const segs = [];
      for (let i = 0; i < 7; i++) lichten(R, tb[0] + R.r(-8, 8), tb[1] + 1, Math.PI * R.r(-0.08, 1.08), R.r(50, 110), 1.1, 3, 0.2, segs);
      drawVeins(c, segs, '#2a2040', 0.3, 0.07);
      c.save(); c.translate(0, -0.5); drawVeins(c, segs, '#ffcf7a', 0.16, 0.04, 'lighter'); c.restore();
    }
    // long low-sun shadows cast toward the viewer (away from the sun gap)
    const castShadow = (bx, by, len, w, a) => {
      const ang = Math.atan2(by - sy + 40, bx - sx), ex = bx + Math.cos(ang) * len, ey = by + Math.sin(ang) * len * 0.35;
      c.fillStyle = lin(c, bx, by, ex, ey, [[0, rgba('#1c1636', a)], [1, rgba('#1c1636', 0)]]);
      poly(c, [[bx - w, by], [ex - w * 2.2, ey], [ex + w * 2.2, ey], [bx + w, by]]); c.fill();
    };
    castShadow(HB.towerX, hy + 4, 260, 12, 0.22);
    castShadow(150, hy + 2, 120, 4, 0.16); castShadow(338, hy + 2, 120, 4, 0.16);

    // puddles mirroring the gold sky and the tower
    const PP = { wet: '#1e1838', refl: ['#ffdcaa', '#b07c9c', '#2e2858'], lip: '#1a1434', shine: '#fff2d8' };
    puddle(c, R, 690, 510, 50, 13, PP, [[HB.towerX, '#ffd27a', 0.7, 2.5], [HB.towerX, '#ffe6b0', 0.22, 9], [HB.towerX - 48, '#ffe27a', 0.4, 2], [HB.towerX + 48, '#ffe27a', 0.4, 2]]);
    puddle(c, R, 392, 526, 40, 11, PP, [[sx, '#fff0c8', 0.55, 7]]);
    puddle(c, R, 226, 394, 28, 6.5, PP, [[220, '#ffd27a', 0.5, 2]]);
    puddle(c, R, 842, 548, 36, 10, PP, [[860, '#ffd27a', 0.35, 2]]);
    // fulgurite glass fused into the rock
    const FP = { glass: '#5e6894', glassD: '#29254a', glassHi: '#b8c8ec' };
    fulgurite(c, R, 470, 580, 52, -0.2, FP);
    fulgurite(c, R, 300, 560, 34, 3.3, FP);
    fulgurite(c, R, 800, 372, 28, 0.3, FP);
    fulgurite(c, R, 566, 354, 24, 3.0, FP);
    // pebbles away from the road
    pebbles(c, R, 26, [40, 486, 920, 590], HB, -1);
    pebbles(c, R, 16, [240, 340, 920, 404], HB, -1);
    // small story props on the quay edge (kept low)
    insulatorStack(c, 610, hy + 1, 0.8); insulatorStack(c, 790, hy + 2, 0.9); insulatorStack(c, 404, hy + 1, 0.7);
    cableSpool(c, 520, hy + 6, 0.7);

    // ---- 9. foreground framing ----
    fgCrates(c, R);
    fgRockRight(c, R);
    // warm/cool grade + vignette
    c.fillStyle = lin(c, 0, 0, W, 0, [[0, rgba('#ff9a6a', 0.05)], [0.5, rgba('#ffd0a0', 0.0)], [1, rgba('#4a3a9a', 0.12)]]); c.fillRect(0, 0, W, H);
    vignette(c, 0.42, '#0e0b22');
    c.fillStyle = lin(c, 0, H - 70, 0, H, [[0, rgba('#120e28', 0)], [1, rgba('#120e28', 0.35)]]); c.fillRect(0, H - 70, W, 70);

    return { farTips, lamps, padLights, studs };
  }

  function insulatorStack(c, x, y, s) {
    shadowE(c, x + 4, y + 1, 12 * s, 3 * s, 0.4);
    for (let i = 0; i < 4; i++) {
      const yy = y - 4 * s - i * 6 * s;
      c.fillStyle = lin(c, x - 8 * s, 0, x + 8 * s, 0, [[0, '#f0dcc8'], [0.5, '#a894b8'], [1, '#4c4068']]);
      ell(c, x, yy, 8 * s, 2.6 * s); c.fill();
      c.fillStyle = '#5a4c78'; c.fillRect(x - 2.5 * s, yy, 5 * s, 6 * s);
    }
    c.fillStyle = HB.cu; c.fillRect(x - 1.2 * s, y - 32 * s, 2.4 * s, 9 * s);
  }
  function cableSpool(c, x, y, s) {
    shadowE(c, x + 3, y + 1, 18 * s, 4 * s, 0.4);
    c.fillStyle = '#3a2e58'; ell(c, x, y - 12 * s, 6 * s, 13 * s); c.fill();
    c.fillStyle = lin(c, 0, y - 22 * s, 0, y, [[0, HB.cuL], [0.5, HB.cu], [1, HB.cuD]]); c.fillRect(x - 12 * s, y - 21 * s, 12 * s, 18 * s);
    c.strokeStyle = rgba('#4a2626', 0.6); c.lineWidth = 0.8;
    for (let i = 0; i < 6; i++) { line(c, x - 12 * s + i * 2 * s, y - 21 * s, x - 12 * s + i * 2 * s, y - 3 * s); c.stroke(); }
    c.fillStyle = '#4a3c6c'; ell(c, x - 12 * s, y - 12 * s, 6 * s, 13 * s); c.fill();
    c.fillStyle = '#2a2244'; ell(c, x - 12 * s, y - 12 * s, 2 * s, 4 * s); c.fill();
    c.strokeStyle = rgba('#ffd59a', 0.6); c.lineWidth = 1; c.beginPath(); c.ellipse(x - 12 * s, y - 12 * s, 6 * s, 13 * s, 0, Math.PI * 0.9, Math.PI * 1.5); c.stroke();
  }

  function paintTower(c, R) {
    const x = HB.towerX, by = HB.hy + 6, top = HB.towerTop;
    const railL = (y) => { const k = (by - 26 - y) / (by - 26 - top); return x - 24 + 16 * k; };
    const railR = (y) => 2 * x - railL(y);
    const coils = [[252, 46], [206, 38], [162, 30]];
    // halo of the charged air around the crown
    glow(c, x, top - 26, 150, '#ffe2a0', 0.22);
    glow(c, x, top - 26, 50, '#fff6d0', 0.4);
    // back halves of the coils
    const coilArc = (cy, rx, back) => {
      c.save();
      c.lineCap = 'butt';
      c.strokeStyle = back ? '#3e2230' : HB.cuD; c.lineWidth = 6;
      c.beginPath(); c.ellipse(x, cy, rx, rx * 0.22, 0, back ? Math.PI : 0, back ? TAU : Math.PI); c.stroke();
      c.strokeStyle = back ? mix(HB.cu, '#3a2440', 0.5) : HB.cu; c.lineWidth = 4;
      c.beginPath(); c.ellipse(x, cy - 0.5, rx, rx * 0.22, 0, back ? Math.PI : 0, back ? TAU : Math.PI); c.stroke();
      if (!back) {
        c.strokeStyle = rgba(HB.cuL, 0.9); c.lineWidth = 1.4;
        c.beginPath(); c.ellipse(x, cy - 1.5, rx, rx * 0.22, 0, Math.PI * 0.45, Math.PI * 0.98); c.stroke();
        c.strokeStyle = rgba('#3a1c20', 0.6); c.lineWidth = 1;
        for (let i = 1; i < 12; i++) { const a = (i / 12) * Math.PI, px = x + Math.cos(a) * rx, py = cy + Math.sin(a) * rx * 0.22; line(c, px, py - 3, px, py + 3); c.stroke(); }
      }
      c.restore();
    };
    for (const [cy, rx] of coils) coilArc(cy, rx, true);
    // stepped ceramic plinth (insulating stone, copper-trimmed)
    shadowE(c, x + 20, by + 2, 90, 9, 0.4);
    shape(c, {
      fill(k) { k.fillStyle = '#6a5c8c'; k.fillRect(x - 64, by - 8, 128, 10); k.fillRect(x - 52, by - 17, 104, 10); k.fillRect(x - 40, by - 27, 80, 11); },
      shade(k) {
        k.fillStyle = lin(k, x - 64, 0, x + 64, 0, [[0, '#c6b0c8'], [0.4, '#8a7aa6'], [1, '#3a3058']]); k.fillRect(x - 70, by - 30, 140, 40);
        for (const [yy, ww] of [[by - 8, 64], [by - 17, 52], [by - 27, 40]]) {
          k.fillStyle = rgba('#ffe4c0', 0.55); k.fillRect(x - ww, yy, ww * 2, 1.4);
          k.fillStyle = rgba('#241c3c', 0.35); k.fillRect(x - ww, yy + 8, ww * 2, 2);
          k.fillStyle = rgba(HB.cu, 0.9); k.fillRect(x - ww, yy + 2.5, ww * 2, 1.6);
          for (let rx = x - ww + 6; rx < x + ww - 3; rx += 12) { k.fillStyle = rgba('#2a2040', 0.45); k.fillRect(rx, yy + 5, 1.5, 1.5); }
        }
        k.fillStyle = rgba(HB.verd, 0.5);
        for (let i = 0; i < 5; i++) { const vx = x - 50 + i * 24 + R.r(-4, 4); k.fillRect(vx, by - 14, 1.6, R.r(4, 9)); }
      },
      rim: [{ dx: 1.4, dy: 0.6, col: '#ffe2b0', a: 0.6 }],
    });
    shape(c, {
      fill(k) {
        k.fillStyle = HB.cuD;
        // rails + lattice
        k.lineCap = 'round'; k.strokeStyle = HB.cuD; k.lineWidth = 5;
        k.beginPath(); k.moveTo(railL(by - 26), by - 26); k.lineTo(railL(top), top); k.moveTo(railR(by - 26), by - 26); k.lineTo(railR(top), top); k.stroke();
        k.lineWidth = 1.6;
        const n = 11;
        for (let i = 0; i < n; i++) {
          const y0 = by - 26 - ((by - 26 - top) * i) / n, y1 = by - 26 - ((by - 26 - top) * (i + 1)) / n;
          k.beginPath(); k.moveTo(railL(y0), y0); k.lineTo(railR(y1), y1); k.moveTo(railR(y0), y0); k.lineTo(railL(y1), y1); k.moveTo(railL(y1), y1); k.lineTo(railR(y1), y1); k.stroke();
        }
        // capacitor arms
        k.lineWidth = 3; k.beginPath(); k.moveTo(railL(228), 228); k.lineTo(x - 48, 224); k.moveTo(railR(228), 228); k.lineTo(x + 48, 224); k.stroke();
        k.lineWidth = 1.5; k.beginPath(); k.moveTo(x - 48, 224); k.lineTo(x - 48, 232); k.moveTo(x + 48, 224); k.lineTo(x + 48, 232); k.stroke();
        // crown: ring + spike + prongs
        k.lineWidth = 3; k.beginPath(); k.ellipse(x, top + 2, 13, 3.5, 0, 0, TAU); k.stroke();
        k.beginPath(); k.moveTo(x, top); k.lineTo(x, top - 34); k.stroke();
        for (const s of [-1, 1]) { k.beginPath(); k.moveTo(x + s * 6, top); k.quadraticCurveTo(x + s * 14, top - 8, x + s * 13, top - 22); k.stroke(); k.beginPath(); k.moveTo(x + s * 11, top + 2); k.quadraticCurveTo(x + s * 24, top - 2, x + s * 24, top - 14); k.stroke(); }
        // ladder
        k.lineWidth = 0.8; for (let yy = by - 30; yy > top + 20; yy -= 5) { k.beginPath(); k.moveTo(x - 3, yy); k.lineTo(x + 3, yy); k.stroke(); }
      },
      shade(k) {
        k.fillStyle = lin(k, x - 30, 0, x + 30, 0, [[0, HB.cuL], [0.35, HB.cu], [0.7, '#7a3c2e'], [1, '#3a1c22']]); k.fillRect(x - 70, top - 40, 140, by - top + 50);
        k.fillStyle = lin(k, 0, top, 0, by, [[0, rgba('#ffe6b0', 0.35)], [0.4, rgba('#ffe6b0', 0)], [1, rgba('#2a1420', 0.4)]]); k.fillRect(x - 70, top - 40, 140, by - top + 50);
        // verdigris bloom low on the rails
        k.fillStyle = lin(k, 0, by - 70, 0, by - 26, [[0, rgba(HB.verd, 0)], [1, rgba(HB.verd, 0.45)]]); k.fillRect(x - 40, by - 70, 80, 44);
      },
      rim: [{ dx: 1.6, dy: 0.4, col: '#ffe2b0', a: 0.85 }],
    });
    for (const [cy, rx] of coils) coilArc(cy, rx, false);
    // glass capacitor globes holding caught lightning
    for (const s of [-1, 1]) {
      const gx = x + s * 48, gy = 244;
      glow(c, gx, gy, 34, '#ffe27a', 0.45);
      c.fillStyle = rad(c, gx - 4, gy - 5, 1, gx, gy, 12, [[0, 'rgba(255,250,220,0.95)'], [0.5, 'rgba(255,214,110,0.7)'], [1, 'rgba(120,90,160,0.55)']]);
      circ(c, gx, gy, 12); c.fill();
      c.strokeStyle = rgba('#fff6d8', 0.8); c.lineWidth = 1; c.beginPath(); c.arc(gx, gy, 11.5, Math.PI * 1.1, Math.PI * 1.6); c.stroke();
      c.strokeStyle = rgba('#ffffff', 0.9); c.lineWidth = 0.9; c.beginPath(); c.moveTo(gx - 4, gy + 4); c.lineTo(gx - 1, gy - 2); c.lineTo(gx + 2, gy + 1); c.lineTo(gx + 4, gy - 5); c.stroke();
      c.fillStyle = HB.cuD; c.fillRect(gx - 4, gy - 15, 8, 4);
    }
    // crown tips
    for (const [tx, ty, r] of [[x, top - 34, 1], [x - 13, top - 22, 0.6], [x + 13, top - 22, 0.6], [x - 24, top - 14, 0.5], [x + 24, top - 14, 0.5]]) {
      glow(c, tx, ty, 18 * r + 4, '#ffe27a', 0.7); c.fillStyle = '#fffbe0'; circ(c, tx, ty, 2.2 * r + 0.6); c.fill();
    }
    // guy wires
    c.strokeStyle = rgba('#2a1e3c', 0.7); c.lineWidth = 0.9;
    for (const [gx, gy] of [[x - 150, HB.hy], [x + 150, HB.hy + 2], [x - 92, HB.hy + 1], [x + 98, HB.hy]]) { c.beginPath(); c.moveTo(x + (gx < x ? -9 : 9), 150); c.quadraticCurveTo((x + gx) / 2, 240, gx, gy); c.stroke(); }
  }

  // bottom-left: harbour cargo — crates of stored lightning and a capacitor cell, lit by a work lamp
  function fgCrates(c, R) {
    const crate = (x, y, w, h, d) => {
      shape(c, {
        fill(k) {
          k.fillStyle = '#3a2e52'; k.fillRect(x, y - h, w, h);
          poly(k, [[x, y - h], [x + d, y - h - d * 0.6], [x + w + d, y - h - d * 0.6], [x + w, y - h]]); k.fill();
          poly(k, [[x + w, y - h], [x + w + d, y - h - d * 0.6], [x + w + d, y - d * 0.6], [x + w, y]]); k.fill();
        },
        shade(k) {
          k.fillStyle = lin(k, x, y - h, x + w, y, [[0, '#6a5476'], [0.6, '#4a3a5e'], [1, '#2c2240']]); k.fillRect(x, y - h, w, h);
          k.fillStyle = lin(k, 0, y - h - d, 0, y - h, [[0, '#a88aa0'], [1, '#7a6488']]); poly(k, [[x, y - h], [x + d, y - h - d * 0.6], [x + w + d, y - h - d * 0.6], [x + w, y - h]]); k.fill();
          k.fillStyle = '#251c36'; poly(k, [[x + w, y - h], [x + w + d, y - h - d * 0.6], [x + w + d, y - d * 0.6], [x + w, y]]); k.fill();
          // planks + copper corner bands
          k.strokeStyle = rgba('#1e1630', 0.55); k.lineWidth = 1;
          for (let yy = y - h + 8; yy < y; yy += 8) { line(k, x, yy, x + w, yy); k.stroke(); }
          k.fillStyle = HB.cu; k.fillRect(x, y - h, 4, h); k.fillRect(x + w - 4, y - h, 4, h);
          k.fillStyle = rgba(HB.cuL, 0.8); k.fillRect(x, y - h, 1.4, h);
          // stencilled bolt mark
          const mx = x + w / 2, my = y - h / 2;
          k.fillStyle = rgba('#ffd86a', 0.8);
          poly(k, [[mx + 1, my - 9], [mx - 6, my + 1], [mx - 1, my + 1], [mx - 3, my + 9], [mx + 6, my - 2], [mx + 1, my - 2]]); k.fill();
        },
        rim: [{ dx: -1.4, dy: 1.4, col: '#ffcf9a', a: 0.6 }],
      });
    };
    shadowE(c, 70, 602, 150, 24, 0.6);
    crate(-14, 606, 66, 48, 12);
    crate(52, 608, 54, 38, 10);
    crate(-6, 558, 46, 32, 10);
    // capacitor cell: copper-capped glass drum with a live filament
    const cx = 132, cy = 602;
    shape(c, {
      fill(k) { k.fillStyle = '#3a3058'; k.fillRect(cx - 15, cy - 44, 30, 44); ell(k, cx, cy - 44, 15, 5); k.fill(); },
      shade(k) {
        k.fillStyle = lin(k, cx - 15, 0, cx + 15, 0, [[0, '#ffe7a0'], [0.35, '#ffc64a'], [1, '#7a5a2a']]); k.fillRect(cx - 12, cy - 38, 24, 30);
        k.fillStyle = lin(k, cx - 15, 0, cx + 15, 0, [[0, HB.cuL], [0.4, HB.cu], [1, HB.cuD]]); k.fillRect(cx - 15, cy - 48, 30, 11); k.fillRect(cx - 15, cy - 9, 30, 9);
        k.strokeStyle = '#fffbe8'; k.lineWidth = 1.2; k.beginPath(); k.moveTo(cx - 4, cy - 36); k.lineTo(cx + 2, cy - 28); k.lineTo(cx - 3, cy - 22); k.lineTo(cx + 4, cy - 12); k.stroke();
      },
      rim: [{ dx: 1.2, dy: 0, col: '#ffe2b0', a: 0.5 }],
    });
    glow(c, cx, cy - 24, 46, '#ffd86a', 0.4);
    staticGrass(c, R, 164, 606, 1.1, '#2a2248', '#ffe27a', 9);
  }
  // bottom-right: dark charged boulders, a stub of coil rock and glassy fulgurite spikes
  function fgRockRight(c, R) {
    const P = { rock: '#3a3260', rock2: '#7a6aa4', rockD: '#1a1430', rim: '#ffcf9a', spark: '#ffe27a' };
    boulder(c, R, 934, 610, 84, 60, P, -1, -0.5, 0.7);
    coilSpire(c, R, 944, 572, 58, 10, P, -1);
    boulder(c, R, 866, 612, 46, 26, P, -1, -0.5, 0.6);
    glassSpikes(c, R, 950, 556, 1.1, { glass: '#9fb4d6', glassD: '#3a4468', glassHi: '#f4f8ff' }, 6);
    staticGrass(c, R, 880, 590, 1.1, '#2a2248', '#ffe27a', 9);
    staticGrass(c, R, 838, 604, 0.9, '#2a2248', '#ffe27a', 7);
  }

  function liveHarbor(ctx, t, rnd) {
    const D = once('hb', rnd, (rr) => {
      const R = mk(rr, 40477), bolts = [];
      for (let i = 0; i < 4; i++) bolts.push(boltTree(R, HB.towerX + R.r(90, 180), 34, HB.towerX, HB.towerTop - 36, 40, 3, 50));
      const rain = [];
      for (let i = 0; i < 46; i++) rain.push([R.r(0, W + 80), R.r(0, H), R.r(8, 16), R.r(380, 560)]);
      const flick = [];
      for (let i = 0; i < 8; i++) flick.push([R.r(520, 940), R.r(60, 220), R.r(50, 110)]);
      return { bolts, rain, flick };
    });
    // strike on the tower every ~6.5s
    const P = 6.5, cyc = Math.floor(t / P), ph = t - cyc * P;
    if (ph < 0.32) {
      const b = D.bolts[cyc % D.bolts.length], a = ph < 0.08 ? 1 : ph < 0.14 ? 0.35 : ph < 0.22 ? 0.9 : Math.max(0, 1 - (ph - 0.22) / 0.1);
      eglow(ctx, HB.towerX + 60, 120, 300, 140, '#ffe6c0', 0.12 * a);
      drawBolt(ctx, b, 1.6, '#ffe48a', '#ffffff', a);
      glow(ctx, HB.towerX, HB.towerTop - 34, 60, '#fff3c0', 0.6 * a);
    }
    // afterglow on the crown
    const after = ph < 2 ? Math.max(0, 1 - ph / 2) : 0;
    glow(ctx, HB.towerX, HB.towerTop - 34, 26, '#ffe27a', 0.2 + 0.3 * after + 0.08 * Math.sin(t * 5));
    // soft flicker deep inside the thunderhead
    const f = D.flick[Math.floor(t / 2.3) % D.flick.length], fp = (t % 2.3) / 2.3;
    if (fp < 0.12) eglow(ctx, f[0], f[1], f[2], f[2] * 0.7, '#f4e6ff', 0.16 * Math.sin((fp / 0.12) * Math.PI));
    // capacitor globes breathing
    for (const s of [-1, 1]) glow(ctx, HB.towerX + s * 48, 244, 22, '#ffe27a', 0.18 + 0.14 * Math.sin(t * 2.2 + s) + 0.3 * after);
    // sparks climbing the rails
    ctx.fillStyle = 'rgba(255,248,210,0.9)';
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.35 + i * 0.25) % 1, y = HB.hy - 20 - k * (HB.hy - 20 - HB.towerTop), side = i % 2 ? 1 : -1;
      const xx = HB.towerX + side * (24 - 16 * k) * 0.95;
      circ(ctx, xx, y, 1.3); ctx.fill();
    }
    // drizzle drifting in from the storm side
    ctx.strokeStyle = 'rgba(214,206,255,0.22)'; ctx.lineWidth = 1; ctx.beginPath();
    for (const r of D.rain) {
      const y = ((r[1] + t * r[3]) % (H + 40)) - 20, x = (((r[0] - t * r[3] * 0.18) % (W + 80)) + W + 80) % (W + 80) - 40;
      ctx.moveTo(x, y); ctx.lineTo(x - r[2] * 0.18, y + r[2]);
    }
    ctx.stroke();
  }

  // =====================================================================
  // storm_1 — 积云回廊 (rain-swept basalt ridge between two walls of thunderheads)
  // =====================================================================
  const CR = {
    hy: 296, lx: 480, ly: 150, // the levitating lodestone 悬磁石
    rock: '#3a3c66', rock2: '#8a94c8', rockD: '#16162e', rim: '#cfe0ff', spark: '#fff0a0',
    teal: '#7ff0e0', gold: '#ffe27a',
  };
  const CR_KNOTS = [[70, 452], [220, 472], [400, 466], [560, 444], [730, 454], [900, 452]];
  function crPathY(x) {
    const K = CR_KNOTS;
    if (x <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) if (x <= K[i][0]) { const u = (x - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), s = (1 - Math.cos(u * Math.PI)) / 2; return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * s; }
    return K[K.length - 1][1];
  }
  const CR_POOLS = [[450, 516, 56, 14], [772, 384, 40, 9], [168, 392, 36, 8], [842, 556, 46, 12], [600, 350, 26, 5]];
  const CR_ORBIT = { cx: 480, cy: 184, rx: 176, ry: 30, rot: -0.07 };
  function crOrbitPt(a) {
    const o = CR_ORBIT, x = Math.cos(a) * o.rx, y = Math.sin(a) * o.ry, cs = Math.cos(o.rot), sn = Math.sin(o.rot);
    return [o.cx + x * cs - y * sn, o.cy + x * sn + y * cs];
  }

  function paintCorridor(c, rnd) {
    const R = mk(rnd, 40442), hy = CR.hy, out = { tips: [], stones: [] };

    // ---- 1. sky: dark storm overhead, a cold bright opening at the far end of the corridor ----
    c.fillStyle = lin(c, 0, 0, 0, hy, [[0, '#0e0d26'], [0.3, '#1c1a44'], [0.6, '#33356c'], [0.84, '#5a6aa0'], [1, '#93a8d2']]);
    c.fillRect(0, 0, W, hy + 20);
    eglow(c, 480, 250, 360, 160, '#c8d8ff', 0.4);
    glow(c, 480, 262, 120, '#eef4ff', 0.45);
    // far receding thunderheads in the gap (hazy, pale)
    const farCells = [[300, 276, 200, 120, 0.75], [600, 276, 120, 150, 0.7], [470, 280, 160, 70, 0.85], [380, 282, 120, 50, 0.9]];
    for (const [fx, fb, fh, fw, haze] of farCells) {
      const pts = [[fx - fw / 2, fb], [fx - fw * 0.42, fb - fh * 0.5], [fx - fw * 0.3, fb - fh * 0.85], [fx - fw * 0.05, fb - fh], [fx + fw * 0.25, fb - fh * 0.92], [fx + fw * 0.45, fb - fh * 0.55], [fx + fw / 2, fb]];
      const P = outlinePuffs(R, pts, 12 + fw * 0.05, 30, { skipEdge: (a, b) => a[1] >= fb && b[1] >= fb });
      puffCloud(c, P, {
        sh: mix('#3a4278', '#93a8d2', haze - 0.2), body: mix('#4a5488', '#a8b8e0', haze - 0.1), lit: '#eef2ff', L: [0, -1], dark: 0.3,
        kf: (p) => (p.e ? 0.7 : 0.2),
        base: [fb - fh * 0.3, fb, 0.35],
        rims: [{ d: 1.2, col: '#ffffff', a: 0.35 }],
        alpha: 0.9,
      });
    }
    // painted rain veils (static, faint)
    c.save();
    for (let i = 0; i < 160; i++) {
      const x = R.r(-40, W + 40), y = R.r(40, hy - 20), l = R.r(30, 90);
      c.strokeStyle = rgba('#c8d4ff', R.r(0.03, 0.07)); c.lineWidth = R.r(0.6, 1.2);
      line(c, x, y, x - l * 0.22, y + l); c.stroke();
    }
    c.restore();

    // ---- 2. the levitating lodestone with field lines and orbiting stones ----
    paintLodestone(c, R, out, true);

    // ---- 3. the two cloud walls of the corridor ----
    const wallL = [[-20, 40], [330, 40], [300, 70], [318, 98], [290, 126], [304, 156], [276, 188], [286, 220], [254, 250], [238, 278], [196, 300], [-20, 300]];
    const wallR = [[630, 40], [1000, 40], [1000, 300], [790, 300], [748, 282], [722, 254], [732, 222], [706, 190], [716, 156], [690, 128], [702, 96], [664, 68]];
    const wallStyle = (side) => ({
      sh: '#16143a', sh2: '#100e2c', body: '#2c2a5e', lit: '#aab8ec', L: side < 0 ? [0.85, 0.35] : [-0.85, 0.35], dark: 0.55,
      bodyf: (p) => mix('#34336a', '#1e1c48', cl01(side < 0 ? (240 - p.x) / 260 : (p.x - 720) / 260)),
      kf: (p) => (p.e ? 0.9 : 0.12) * cl01(side < 0 ? (p.x - 60) / 240 : (900 - p.x) / 240) * (0.6 + 0.4 * cl01((p.y - 40) / 220)),
      base: [240, 300, 0.5],
      glows: side < 0 ? [[150, 170, 110, '#fff2c0', 0.16], [240, 250, 60, '#fff6d8', 0.2]] : [[830, 130, 100, '#f2e8ff', 0.14], [760, 230, 60, '#fff2c0', 0.18]],
      rims: [{ d: 1.5, col: '#e8f0ff', a: 0.6 }, { d: 4, col: '#b8c8ff', a: 0.18 }],
    });
    const skipFrame = (a, b) => (a[1] <= 40 && b[1] <= 40) || (a[1] >= 300 && b[1] >= 300) || (a[0] <= -20 && b[0] <= -20) || (a[0] >= 1000 && b[0] >= 1000);
    puffCloud(c, outlinePuffs(R, wallL, 26, 80, { skipEdge: skipFrame }), wallStyle(-1));
    puffCloud(c, outlinePuffs(R, wallR, 26, 80, { skipEdge: skipFrame }), wallStyle(1));
    // spider lightning crawling under the wall bases (faint, frozen in paint; live adds flashes)
    for (const [x0, y0, x1, y1] of [[20, 236, 230, 262], [960, 230, 760, 268]]) {
      const tree = boltTree(R, x0, y0, x1, y1, 30, 4, 50);
      drawBolt(c, tree, 0.8, '#fff0b0', '#fffbe8', 0.35);
    }
    // rain shafts below the walls
    for (const [x0, x1] of [[0, 230], [770, 960]]) {
      c.fillStyle = lin(c, 0, 250, 0, hy, [[0, rgba('#2a2a58', 0.0)], [0.5, rgba('#3a3c70', 0.35)], [1, rgba('#4a5080', 0.15)]]);
      c.fillRect(x0, 250, x1 - x0, hy - 250);
    }

    // ---- 4. horizon: the ridge's far end, cloud sea glimpsed beyond, mist ----
    const sea = bandPuffs(R, 180, 800, 292, 13, 3, { rf: (x) => 0.7 + 0.4 * Math.sin(x / 50) });
    puffCloud(c, sea, { sh: '#5a6aa0', body: '#7a8cc0', lit: '#e8f0ff', L: [0, -1], kf: (p) => cl01(1.1 - Math.abs(p.x - 480) / 320), rims: [{ d: 1.2, col: '#ffffff', a: 0.4 }] });
    // ridge silhouette: low basalt shelves on the horizon
    c.fillStyle = '#3c426e';
    c.beginPath(); c.moveTo(0, hy + 2);
    for (let x = 0; x <= W; x += 12) c.lineTo(x, hy - 3 - Math.max(0, Math.sin(x / 37) * 3) - (x < 240 || x > 740 ? 6 + R.r(0, 4) : R.r(0, 2)));
    c.lineTo(W, hy + 2); c.closePath(); c.fill();
    c.strokeStyle = rgba('#d8e4ff', 0.4); c.lineWidth = 1; c.stroke();

    // ---- 5. coil-rock spires (natural lightning rods) at both edges ----
    const SP = { rock: '#666ca4', rock2: '#c8d4ff', rockD: '#34366a', rim: '#f0f4ff', spark: CR.gold };
    // pale rain-haze behind the spires so their silhouettes separate from the dark cloud walls
    for (const [mx0, mw] of [[120, 150], [860, 150]]) { c.fillStyle = lin(c, 0, 90, 0, hy, [[0, rgba('#8c9ad0', 0)], [0.6, rgba('#8c9ad0', 0.16)], [1, rgba('#a8b8e8', 0.3)]]); c.save(); c.translate(mx0, 0); c.scale(mw / 100, 1); c.beginPath(); c.ellipse(0, hy, 100, hy - 90, 0, Math.PI, TAU); c.restore(); c.fill(); }
    coilSpire(c, R, 74, hy + 6, 206, 19, SP, 1, out.tips);
    coilSpire(c, R, 150, hy + 4, 132, 13, SP, 1, out.tips);
    coilSpire(c, R, 206, hy + 2, 76, 9, SP, 1, out.tips);
    coilSpire(c, R, 922, hy + 6, 232, 21, SP, -1, out.tips);
    coilSpire(c, R, 856, hy + 4, 160, 15, SP, -1, out.tips);
    coilSpire(c, R, 796, hy + 2, 70, 8, SP, -1, out.tips);
    // mist curling around the spire bases
    for (let i = 0; i < 18; i++) {
      const x = R.pick([R.r(0, 240), R.r(740, 960)]), y = hy + R.r(-14, 6);
      eglow(c, x, y, R.r(50, 90), R.r(8, 14), '#b8c8f0', 0.22, 'source-over');
    }
    eglow(c, 480, hy, 420, 16, '#dfe8ff', 0.35);

    // ---- 6. instruments of the weather station + the healer's charging pylon ----
    // anemometer mast + vane
    const mx = 700, mb = hy + 1;
    c.strokeStyle = '#26284a'; c.lineWidth = 2; line(c, mx, mb, mx, mb - 66); c.stroke();
    c.lineWidth = 1; line(c, mx - 8, mb, mx, mb - 20); c.stroke(); line(c, mx + 8, mb, mx, mb - 20); c.stroke();
    c.strokeStyle = rgba('#d8e4ff', 0.6); line(c, mx + 1, mb, mx + 1, mb - 66); c.stroke();
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4, ex = mx + Math.cos(a) * 9, ey = mb - 66 + Math.sin(a) * 2.5; c.strokeStyle = '#26284a'; c.lineWidth = 1; line(c, mx, mb - 66, ex, ey); c.stroke(); c.fillStyle = '#3a3e6a'; circ(c, ex, ey, 2.2); c.fill(); }
    c.fillStyle = '#26284a'; poly(c, [[mx - 12, mb - 50], [mx + 10, mb - 50], [mx + 14, mb - 52], [mx + 10, mb - 54], [mx - 12, mb - 52]]); c.fill();
    c.fillStyle = '#3a3e6a'; c.fillRect(mx - 6, mb - 34, 12, 9); c.fillStyle = rgba(CR.teal, 0.9); c.fillRect(mx - 4, mb - 32, 3, 2); c.fillStyle = rgba(CR.gold, 0.9); c.fillRect(mx + 1, mb - 32, 3, 2);
    glow(c, mx - 2.5, mb - 31, 8, CR.teal, 0.4);
    // tethered weather balloon
    const bx = 748, by = 108;
    c.strokeStyle = rgba('#1e2040', 0.8); c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(bx, by + 22); c.bezierCurveTo(bx - 30, by + 90, mx + 30, mb - 120, mx + 2, mb - 54); c.stroke();
    shape(c, {
      fill(k) { k.fillStyle = '#4a4878'; circ(k, bx, by, 14); k.fill(); poly(k, [[bx - 6, by + 11], [bx + 6, by + 11], [bx + 1.5, by + 16], [bx - 1.5, by + 16]]); k.fill(); },
      shade(k) { k.fillStyle = rad(k, bx - 6, by - 6, 1, bx, by, 15, [[0, '#f0f0ff'], [0.5, '#a8acd8'], [1, '#4a4878']]); k.fillRect(bx - 16, by - 16, 32, 34); k.strokeStyle = rgba('#3a3868', 0.5); k.lineWidth = 0.8; k.beginPath(); k.ellipse(bx, by, 5, 14, 0, 0, TAU); k.stroke(); },
      rim: [{ dx: 1.2, dy: 0.6, col: '#ffffff', a: 0.6 }],
    });
    c.strokeStyle = '#1e2040'; c.lineWidth = 0.7; line(c, bx, by + 16, bx, by + 21); c.stroke();
    c.fillStyle = '#2a2c50'; c.fillRect(bx - 3, by + 21, 6, 5); c.fillStyle = CR.gold; c.fillRect(bx - 1, by + 22.5, 2, 2); glow(c, bx, by + 23, 8, CR.gold, 0.5);
    out.vane = [610, hy - 34];
    c.strokeStyle = '#26284a'; c.lineWidth = 1.6; line(c, 610, hy + 1, 610, hy - 36); c.stroke();
    c.strokeStyle = rgba('#d8e4ff', 0.5); c.lineWidth = 0.7; line(c, 611, hy + 1, 611, hy - 36); c.stroke();
    // charging pylon behind the healer robot
    const px = 268, pb = hy + 1;
    shadowE(c, px, pb + 1, 22, 4, 0.5);
    shape(c, {
      fill(k) {
        k.fillStyle = '#2e3058'; k.fillRect(px - 9, pb - 54, 18, 54);
        for (let i = 0; i < 4; i++) { k.beginPath(); k.ellipse(px, pb - 10 - i * 11, 15, 3.6, 0, 0, TAU); k.fill(); }
        k.beginPath(); k.ellipse(px, pb - 58, 10, 10, 0, 0, TAU); k.fill();
      },
      shade(k) {
        k.fillStyle = lin(k, px - 15, 0, px + 15, 0, [[0, '#2a2c52'], [0.6, '#5a6094'], [1, '#c8d4f4']]); k.fillRect(px - 16, pb - 70, 32, 72);
        k.fillStyle = rad(k, px + 2, pb - 60, 1, px, pb - 58, 10, [[0, '#f4fffc'], [0.5, '#7ff0e0'], [1, '#2a6a78']]); circ(k, px, pb - 58, 10); k.fill();
        k.fillStyle = '#f4fffc'; k.fillRect(px - 1.2, pb - 63, 2.4, 10); k.fillRect(px - 5, pb - 59.2, 10, 2.4);
      },
      rim: [{ dx: -1.4, dy: 0, col: '#e8f0ff', a: 0.6 }],
    });
    glow(c, px, pb - 58, 34, CR.teal, 0.5);
    out.pylon = [px, pb - 58];

    // ---- 7. the basalt ridge: hexagonal column tops, wet, with a worn trail ----
    basaltField(c, R, hy, out);

    // ---- 8. ground details ----
    // magnetite nodules with iron-dust field patterns
    for (const [nx, ny, s] of [[560, 368, 1], [300, 548, 1.3], [880, 470, 0.9]]) {
      c.fillStyle = rgba('#14142c', 0.6); ell(c, nx, ny, 7 * s, 2.6 * s); c.fill();
      c.fillStyle = '#2a2c4c'; ell(c, nx, ny - 0.6, 5.5 * s, 2 * s); c.fill();
      c.fillStyle = rgba(CR.teal, 0.7); ell(c, nx - 1.5 * s, ny - 1.2, 2 * s, 0.6 * s); c.fill();
      for (let l = 1; l <= 4; l++) {
        const w = 10 * s * l, h = 2.4 * s * l;
        for (let a = 0; a < TAU; a += 0.22 / l) {
          const xx = nx + Math.cos(a) * w * (1 - 0.3 * Math.sin(a) ** 2), yy = ny + Math.sin(a) * h;
          c.fillStyle = rgba('#1a1a34', 0.4 - l * 0.06); c.fillRect(xx, yy, 1.1, 0.8);
        }
      }
    }
    const FP = { glass: '#6c78a8', glassD: '#262848', glassHi: '#d0e0ff' };
    fulgurite(c, R, 520, 584, 40, -0.1, FP); fulgurite(c, R, 160, 520, 30, 3.4, FP); fulgurite(c, R, 690, 344, 24, 0.2, FP);
    pebbles(c, R, 22, [40, 330, 920, 590], CR, 0.4);

    // ---- 9. foreground framing ----
    const FB = { rock: '#262848', rock2: '#5e6898', rockD: '#0e0e22', rim: '#c8d8ff', spark: CR.teal };
    boulder(c, R, 40, 612, 100, 66, FB, 0.6, -0.6, 0.75);
    boulder(c, R, 140, 618, 50, 30, FB, 0.6, -0.6, 0.6);
    glassSpikes(c, R, 96, 560, 1.3, { glass: '#9fb4e0', glassD: '#2a3058', glassHi: '#f4f8ff' }, 7);
    out.grass = [];
    out.grass.push(...staticGrass(c, R, 20, 552, 1.3, '#1c1e3c', CR.teal, 12));
    out.grass.push(...staticGrass(c, R, 168, 602, 1.1, '#1c1e3c', CR.teal, 9));
    basaltStumps(c, R, out);
    out.grass.push(...staticGrass(c, R, 830, 600, 1.1, '#1c1e3c', CR.teal, 9));

    // ---- 10. grade ----
    c.fillStyle = lin(c, 0, 0, 0, H, [[0, rgba('#0a0a24', 0.0)], [0.6, rgba('#0a0a24', 0)], [1, rgba('#0a0a24', 0.35)]]); c.fillRect(0, 0, W, H);
    vignette(c, 0.5, '#07081c');
    return out;
  }

  function paintLodestone(c, R, out) {
    const x = CR.lx, y = CR.ly, o = CR_ORBIT;
    // field lines: nested dipole loops from the top pole to the bottom pole
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [w, a] of [[70, 0.3], [120, 0.22], [180, 0.16], [250, 0.11], [330, 0.07]]) {
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(x, y - 26);
        c.bezierCurveTo(x + s * w * 1.25, y - 80 - w * 0.25, x + s * w * 1.25, y + 140 + w * 0.25, x - 2, y + 90);
        c.strokeStyle = rgba(CR.teal, a * 0.5); c.lineWidth = 4; c.stroke();
        c.setLineDash([1.5, 5]); c.strokeStyle = rgba('#d8fff8', a * 1.6); c.lineWidth = 1.3; c.stroke(); c.setLineDash([]);
      }
    }
    c.restore();
    glow(c, x, y + 20, 170, '#9fe8ff', 0.18);
    // orbit stones behind
    const stones = [];
    for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + R.r(-0.2, 0.2); stones.push({ a, r: R.r(6, 14), s: R.r(0, TAU) }); }
    const drawStone = (st, dim) => {
      const [sx, sy] = crOrbitPt(st.a), r = st.r * (0.85 + 0.15 * Math.sin(st.a));
      const pts = []; for (let j = 0; j < 7; j++) { const a = (j / 7) * TAU + st.s, k = 0.75 + 0.3 * Math.sin(j * 2.7 + st.s); pts.push([sx + Math.cos(a) * r * k, sy + Math.sin(a) * r * 0.8 * k]); }
      c.fillStyle = dim ? '#2a2a50' : '#262644'; poly(c, pts); c.fill();
      c.fillStyle = rgba('#8a94c8', dim ? 0.3 : 0.6); poly(c, pts.slice(0, 4)); c.fill();
      c.strokeStyle = rgba(dim ? '#b8fff0' : '#d8fff8', dim ? 0.35 : 0.8); c.lineWidth = 1.1; c.beginPath(); c.moveTo(pts[4][0], pts[4][1]); for (let j = 5; j < 7; j++) c.lineTo(pts[j][0], pts[j][1]); c.lineTo(pts[0][0], pts[0][1]); c.stroke();
      glow(c, sx, sy, r * 1.8, CR.teal, dim ? 0.12 : 0.22);
      out.stones.push([sx, sy, r]);
    };
    c.strokeStyle = rgba(CR.teal, 0.12); c.lineWidth = 1; c.beginPath(); c.ellipse(o.cx, o.cy, o.rx, o.ry, o.rot, Math.PI, TAU); c.stroke();
    for (const st of stones) if (Math.sin(st.a) < 0) drawStone(st, true);
    // the stone itself: flat top, jagged inverted-cone underside
    const top = [], bot = [];
    for (let i = 0; i <= 12; i++) { const u = i / 12, xx = x - 88 + u * 176; top.push([xx, y - 16 - Math.sin(u * Math.PI) * 10 + R.r(-3, 3)]); }
    const keel = [[x + 88, y - 8], [x + 74, y + 8], [x + 62, y + 30], [x + 44, y + 44], [x + 30, y + 66], [x + 14, y + 74], [x + 4, y + 96], [x - 6, y + 82], [x - 22, y + 70], [x - 34, y + 50], [x - 52, y + 38], [x - 66, y + 20], [x - 84, y + 4], [x - 88, y - 10]];
    const outline = top.concat(keel);
    shape(c, {
      fill(k) { k.fillStyle = '#24223e'; poly(k, outline); k.fill(); },
      shade(k) {
        k.fillStyle = lin(k, 0, y - 30, 0, y + 100, [[0, '#4a4a78'], [0.3, '#2c2a4c'], [1, '#141224']]); k.fillRect(x - 100, y - 40, 200, 150);
        // magnetite striations
        for (let i = 0; i < 22; i++) {
          const sx = x + R.r(-80, 70), sy = y + R.r(-6, 70);
          k.strokeStyle = rgba(R() < 0.5 ? '#8a96d0' : '#0c0a1c', R.r(0.15, 0.4)); k.lineWidth = R.r(0.6, 1.6);
          line(k, sx, sy, sx + R.r(10, 30), sy + R.r(6, 18)); k.stroke();
        }
        // glowing veins
        const segs = [];
        for (let i = 0; i < 4; i++) lichten(R, x + R.r(-50, 50), y + R.r(-4, 10), Math.PI / 2 + R.r(-0.8, 0.8), R.r(30, 60), 1.4, 2, 1, segs);
        k.globalCompositeOperation = 'source-atop';
        for (const s of segs) { pathPts(k, s.pts); k.strokeStyle = rgba(CR.teal, 0.25); k.lineWidth = s.w * 4; k.stroke(); k.strokeStyle = rgba('#e8fff8', 0.85); k.lineWidth = s.w * 0.8; k.stroke(); }
        // top surface
        k.fillStyle = lin(k, 0, y - 30, 0, y - 6, [[0, '#9aa4d8'], [1, '#3e3e6c']]);
        poly(k, top.concat([[x + 88, y - 6], [x - 88, y - 8]])); k.fill();
      },
      rim: [{ dx: 0, dy: 2, col: '#e8f0ff', a: 0.7 }, { dx: 1.6, dy: -0.4, col: '#c8d8ff', a: 0.5 }, { dx: -1.6, dy: -0.4, col: '#c8d8ff', a: 0.5 }],
    });
    // crystals on the top, ruin of a tiny observatory
    for (let i = 0; i < 7; i++) {
      const cx = x + R.r(-70, 70), cy = y - 20 - Math.sin(((cx - x + 88) / 176) * Math.PI) * 9, h = R.r(6, 16), col = R() < 0.6 ? CR.teal : CR.gold;
      glow(c, cx, cy - h / 2, h + 6, col, 0.4);
      c.fillStyle = lin(c, cx - 3, 0, cx + 3, 0, [[0, '#ffffff'], [1, col]]); poly(c, [[cx - 2.4, cy], [cx, cy - h], [cx + 2.4, cy]]); c.fill();
    }
    c.fillStyle = '#2c2c50'; c.beginPath(); c.moveTo(x + 20, y - 26); c.arc(x + 32, y - 26, 12, Math.PI, Math.PI * 1.7); c.lineTo(x + 38, y - 26); c.closePath(); c.fill();
    c.strokeStyle = rgba('#d8e4ff', 0.6); c.lineWidth = 0.8; c.beginPath(); c.arc(x + 32, y - 26, 12, Math.PI, Math.PI * 1.7); c.stroke();
    c.fillStyle = '#2c2c50'; c.fillRect(x + 42, y - 34, 3, 9);
    // iron-sand streamers hanging from the keel, bending with the field
    c.save();
    for (let i = 0; i < 14; i++) {
      const sx = x + R.r(-30, 20), sy = y + 60 + R.r(-10, 30), L = R.r(20, 60), bend = R.r(-14, 14);
      c.strokeStyle = rgba('#2a2a4c', 0.6); c.lineWidth = R.r(0.6, 1.4);
      c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + bend, sy + L * 0.6, sx + bend * 1.6, sy + L); c.stroke();
      c.fillStyle = rgba(CR.teal, 0.5); circ(c, sx + bend * 1.6, sy + L, 0.9); c.fill();
    }
    c.restore();
    glow(c, x + 2, y + 96, 26, CR.teal, 0.6);
    // orbit stones in front
    c.strokeStyle = rgba(CR.teal, 0.2); c.lineWidth = 1; c.beginPath(); c.ellipse(o.cx, o.cy, o.rx, o.ry, o.rot, 0, Math.PI); c.stroke();
    for (const st of stones) if (Math.sin(st.a) >= 0) drawStone(st, false);
  }

  // hexagonal basalt column tops in perspective; pools of rain sit in some, the trail wears others smooth
  function basaltField(c, R, hy, out) {
    const cellCol = (k) => mix('#7480b0', '#3e4672', Math.pow(k, 0.7)), gapCol = (k) => mix('#626ca2', '#343c6a', Math.pow(k, 0.7));
    c.fillStyle = lin(c, 0, hy, 0, H, [0, 0.15, 0.35, 0.6, 1].map((k) => [k, gapCol(k)]));
    c.fillRect(0, hy, W, H - hy);
    const inPool = (x, y) => { for (const p of CR_POOLS) { const dx = (x - p[0]) / p[2], dy = (y - p[1]) / p[3]; if (dx * dx + dy * dy < 1) return p; } return null; };
    let y = hy + 2, row = 0;
    while (y < H + 20) {
      const k = cl01((y - hy) / (H - hy)), hh = 2.2 + (y - hy) * 0.07, hw = hh * 1.9, gap = 0.5 + k * 1.3, off = (row % 2) * hw;
      for (let x = -hw * 2 + off; x < W + hw * 2; x += hw * 2) {
        const cx = x + R.r(-0.12, 0.12) * hw, cy = y + R.r(-0.1, 0.1) * hh;
        const pd = Math.abs(cy - crPathY(cx)) / (14 + (cy - hy) * 0.08);
        const pool = inPool(cx, cy);
        const pts = [[cx, cy - hh], [cx + hw, cy - hh / 2], [cx + hw, cy + hh / 2], [cx, cy + hh], [cx - hw, cy + hh / 2], [cx - hw, cy - hh / 2]]
          .map((p) => [p[0] + R.r(-0.18, 0.18) * hw + (p[0] > cx ? -gap : p[0] < cx ? gap : 0), p[1] + R.r(-0.15, 0.15) * hh + (p[1] > cy ? -gap * 0.5 : p[1] < cy ? gap * 0.5 : 0)]);
        // a few columns stand a little proud: show a sliver of their side
        const raise = !pool && pd > 1.4 && R() < 0.12 ? (0.6 + k * 2.6) * R.r(0.5, 1) : 0;
        if (raise) { c.fillStyle = mix(gapCol(k), '#1c2040', 0.5); c.save(); c.translate(0, raise); poly(c, pts); c.restore(); c.fill(); }
        let col = cellCol(k);
        col = mix(col, R() < 0.5 ? '#9aa6d4' : '#262c50', R.r(0, 0.05));
        col = mix(col, mix('#8e9ac8', '#5e6898', k), cl01(1.2 - pd) * 0.6);
        c.save(); c.translate(0, -raise);
        if (pool) {
          c.fillStyle = lin(c, 0, cy - hh, 0, cy + hh, [[0, '#d4e0ff'], [0.5, '#7a88c0'], [1, '#3a4270']]);
          poly(c, pts); c.fill();
          if (Math.abs(cx - pool[0]) < pool[2] * 0.3) { c.fillStyle = rgba(CR.teal, 0.25); poly(c, pts); c.fill(); }
        } else {
          c.fillStyle = col; poly(c, pts); c.fill();
          // lit upper edges, shaded lower edges
          c.strokeStyle = rgba('#d8e4ff', 0.07 + 0.06 * (1 - k)); c.lineWidth = 0.7;
          c.beginPath(); c.moveTo(pts[5][0], pts[5][1]); c.lineTo(pts[0][0], pts[0][1]); c.lineTo(pts[1][0], pts[1][1]); c.stroke();
          if (R() < 0.25) { c.fillStyle = rgba('#c8d4ff', 0.06); poly(c, pts); c.fill(); }
        }
        c.restore();
      }
      y += hh * 1.5; row++;
    }
    // wet sheen of the bright corridor end on the near-horizon stones
    c.save(); c.globalCompositeOperation = 'lighter';
    eglow(c, 480, hy + 10, 420, 46, '#a8b8ff', 0.22);
    c.fillStyle = lin(c, 0, hy, 0, H, [[0, rgba('#9fb0ff', 0.12)], [0.5, rgba('#9fb0ff', 0.03)], [1, rgba('#9fb0ff', 0)]]);
    poly(c, [[440, hy], [520, hy], [640, H], [320, H]]); c.fill();
    c.restore();
    // pools: rims and reflections of the lodestone's glow
    for (const p of CR_POOLS) {
      c.strokeStyle = rgba('#e8f0ff', 0.35); c.lineWidth = 1; c.beginPath(); c.ellipse(p[0], p[1], p[2] * 0.95, p[3] * 0.9, 0, Math.PI * 1.1, Math.PI * 1.85); c.stroke();
      if (Math.abs(p[0] - CR.lx) < p[2]) { c.save(); c.globalCompositeOperation = 'lighter'; eglow(c, CR.lx, p[1], 10, p[3] * 1.2, CR.teal, 0.4); c.restore(); }
    }
    // trail: worn, lighter, a line of flat stepping slabs
    c.save(); c.globalCompositeOperation = 'source-over';
    for (let x = 100; x < 880; x += 5) {
      const yy = crPathY(x);
      c.save(); c.translate(x, yy); c.scale(1, 0.3);
      c.fillStyle = rad(c, 0, 0, 0, 0, 0, 44, [[0, rgba('#b8c4ee', 0.06)], [0.6, rgba('#b8c4ee', 0.03)], [1, rgba('#b8c4ee', 0)]]); c.fillRect(-44, -44, 88, 88);
      c.restore();
    }
    c.restore();
    out.ripples = CR_POOLS.map((p) => [p[0], p[1], p[2], p[3]]);
    return true;
  }

  function basaltStumps(c, R, out) {
    // short hexagonal column stumps in the bottom-right corner, wet tops catching the light
    const cols = [[900, 600, 30, 46], [952, 592, 26, 70], [858, 612, 22, 26], [940, 640, 40, 40]];
    for (const [x, by, w, h] of cols) {
      const hh = w * 0.32;
      shadowE(c, x - 10, by + 2, w * 1.4, w * 0.3, 0.5);
      shape(c, {
        fill(k) {
          k.fillStyle = '#20223e';
          poly(k, [[x - w, by - h], [x - w * 0.5, by - h - hh], [x + w * 0.5, by - h - hh], [x + w, by - h], [x + w, by], [x + w * 0.5, by + hh], [x - w * 0.5, by + hh], [x - w, by]]); k.fill();
        },
        shade(k) {
          k.fillStyle = lin(k, x - w, 0, x + w, 0, [[0, '#4a5284'], [0.5, '#2a2e52'], [0.52, '#20223e'], [1, '#14142a']]); k.fillRect(x - w - 2, by - h - hh - 2, w * 2 + 4, h + hh * 2 + 4);
          k.fillStyle = lin(k, 0, by - h - hh, 0, by - h + hh, [[0, '#a8b8e8'], [1, '#5a64a0']]);
          poly(k, [[x - w, by - h], [x - w * 0.5, by - h - hh], [x + w * 0.5, by - h - hh], [x + w, by - h], [x + w * 0.5, by - h + hh], [x - w * 0.5, by - h + hh]]); k.fill();
          k.strokeStyle = rgba('#0e0e20', 0.5); k.lineWidth = 1; line(k, x - w * 0.5, by - h + hh, x - w * 0.5, by + hh); k.stroke(); line(k, x + w * 0.5, by - h + hh, x + w * 0.5, by + hh); k.stroke();
          for (let i = 0; i < 4; i++) { k.strokeStyle = rgba('#0e0e20', 0.35); k.lineWidth = 0.8; const yy = by - h + hh + R.r(4, h); line(k, x - w, yy, x - w * 0.5, yy + R.r(-2, 2)); k.stroke(); }
        },
        rim: [{ dx: 1.6, dy: 1.2, col: '#c8d8ff', a: 0.5 }],
      });
    }
    glassSpikes(c, R, 878, 566, 1.1, { glass: '#9fb4e0', glassD: '#2a3058', glassHi: '#f4f8ff' }, 6);
    out.grass.push(...staticGrass(c, R, 930, 524, 1.2, '#1c1e3c', CR.teal, 10));
  }

  function liveCorridor(ctx, t, rnd, D0) {
    const D = once('cr', rnd, (rr) => {
      const R = mk(rr, 40488), rainF = [], rainN = [], flashes = [], arcs = [];
      for (let i = 0; i < 60; i++) rainF.push([R.r(0, W + 200), R.r(0, H), R.r(10, 18), R.r(520, 700)]);
      for (let i = 0; i < 26; i++) rainN.push([R.r(0, W + 200), R.r(0, H), R.r(20, 34), R.r(800, 1000)]);
      for (let i = 0; i < 6; i++) {
        const left = i % 2 === 0, x0 = left ? R.r(20, 220) : R.r(750, 940), y0 = R.r(70, 200);
        flashes.push({ x: x0, y: y0, tree: boltTree(R, x0, y0, x0 + (left ? 1 : -1) * R.r(40, 90), y0 + R.r(40, 90), 22, 2, 30) });
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.3, s = crOrbitPt(a), ex = CR.lx + Math.cos(a) * 70, ey = CR.ly + 20 + Math.sin(a) * 30;
        arcs.push(boltTree(R, ex, ey, s[0], s[1], 10, 1, 14));
      }
      return { rainF, rainN, flashes, arcs };
    });
    // the wind turns every minute or so: rain slant and the sock follow it
    const wind = Math.sin(t * 0.105) * 0.45 + Math.sin(t * 0.037 + 1) * 0.3;
    // lightning inside the cloud walls (soft, no full-screen strobe)
    const P = 3.1, cyc = Math.floor(t / P), ph = t - cyc * P;
    if (ph < 0.4) {
      const f = D.flashes[cyc % D.flashes.length], a = ph < 0.06 ? 1 : ph < 0.12 ? 0.3 : ph < 0.2 ? 0.8 : Math.max(0, 1 - (ph - 0.2) / 0.2);
      eglow(ctx, f.x, f.y + 30, 160, 120, '#e8e0ff', 0.2 * a);
      drawBolt(ctx, f.tree, 1.1, '#fff0b8', '#ffffff', a * 0.85);
    }
    // field lines shimmering (iron-filing dashes drifting pole to pole)
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.setLineDash([1.5, 7]); ctx.lineDashOffset = -t * 14;
    ctx.strokeStyle = 'rgba(200,255,246,0.35)'; ctx.lineWidth = 1.4;
    for (const w of [70, 180]) for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(CR.lx, CR.ly - 26);
      ctx.bezierCurveTo(CR.lx + s * w * 1.25, CR.ly - 80 - w * 0.25, CR.lx + s * w * 1.25, CR.ly + 140 + w * 0.25, CR.lx - 2, CR.ly + 90); ctx.stroke();
    }
    ctx.restore();
    // motes riding the orbit
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(190,255,240,0.85)';
    for (let i = 0; i < 7; i++) { const a = t * 0.35 + (i / 7) * TAU, p = crOrbitPt(a), s = Math.sin(a) >= 0 ? 1.6 : 1; circ(ctx, p[0], p[1], s); ctx.fill(); }
    ctx.restore();
    glow(ctx, CR.lx, CR.ly + 20, 60, CR.teal, 0.08 + 0.06 * Math.sin(t * 1.7));
    // crackle between the lodestone and an orbiting stone
    const ac = Math.floor(t / 1.3), ap = t - ac * 1.3;
    if (ap < 0.16) drawBolt(ctx, D.arcs[ac % D.arcs.length], 0.7, CR.teal, '#ffffff', 1 - ap / 0.16);
    // spire tips hold charge
    if (D0) {
      for (let i = 0; i < D0.tips.length; i++) {
        const p = D0.tips[i], a = 0.5 + 0.5 * Math.sin(t * 2.3 + i * 1.9);
        glow(ctx, p[0], p[1], 10 + p[2], CR.gold, 0.12 + 0.2 * a);
        if (Math.sin(t * 6.1 + i * 2.7) > 0.96) { ctx.strokeStyle = 'rgba(255,248,210,0.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + 4, p[1] - 6); ctx.lineTo(p[0] - 2, p[1] - 10); ctx.lineTo(p[0] + 3, p[1] - 17); ctx.stroke(); }
      }
      glow(ctx, D0.pylon[0], D0.pylon[1], 22, CR.teal, 0.2 + 0.15 * Math.sin(t * 3));
      // wind sock on the station pole
      const [vx, vy] = D0.vane, ang = wind * 1.6 + Math.sin(t * 5) * 0.06, dir = Math.cos(ang) >= 0 ? 1 : -1;
      ctx.save(); ctx.translate(vx, vy); ctx.scale(dir, 1); ctx.rotate(Math.abs(Math.sin(ang)) * 0.25 + 0.12 - Math.abs(wind) * 0.2);
      ctx.fillStyle = '#e8a050'; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(18, -1.6 + Math.sin(t * 9) * 0.8); ctx.lineTo(18, 1.6 + Math.sin(t * 9) * 0.8); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f4f0ff'; ctx.fillRect(6, -2.6, 3, 5.2); ctx.fillRect(12, -2, 2.5, 4);
      ctx.restore();
      // ripples in the rain pools
      ctx.strokeStyle = 'rgba(230,240,255,0.35)'; ctx.lineWidth = 0.8;
      for (let i = 0; i < 9; i++) {
        const p = D0.ripples[i % D0.ripples.length], k = (t * 0.9 + i * 0.37) % 1, ox = Math.sin(i * 12.9) * p[2] * 0.5, oy = Math.cos(i * 7.3) * p[3] * 0.3;
        ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(p[0] + ox, p[1] + oy, 1 + k * 9, 0.4 + k * 2.6, 0, 0, TAU); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // static grass tips flicker
      ctx.fillStyle = 'rgba(200,255,246,0.9)';
      for (let i = 0; i < D0.grass.length; i += 2) { const g = D0.grass[i]; if (Math.sin(t * 4 + i * 1.3) > 0.7) { circ(ctx, g[0], g[1], 1.4); ctx.fill(); } }
    }
    // rain, slanted by the wind
    const slant = wind * 0.55;
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(200,214,255,0.24)'; ctx.beginPath();
    for (const r of D.rainF) { const y = ((r[1] + t * r[3]) % (H + 40)) - 20, x = ((((r[0] + t * r[3] * slant) % (W + 200)) + W + 200) % (W + 200)) - 100; ctx.moveTo(x, y); ctx.lineTo(x + r[2] * slant, y + r[2]); }
    ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(220,230,255,0.3)'; ctx.beginPath();
    for (const r of D.rainN) { const y = ((r[1] + t * r[3]) % (H + 40)) - 20, x = ((((r[0] + t * r[3] * slant) % (W + 200)) + W + 200) % (W + 200)) - 100; ctx.moveTo(x, y); ctx.lineTo(x + r[2] * slant, y + r[2]); }
    ctx.stroke();
  }

  // =====================================================================
  // storm_2 — 雷鸣塔顶 (night summit above the cloud sea, under the storm's eye)
  // =====================================================================
  const SM = {
    hy: 300, seaY: 232, cx: 720, cy: 436, // arena centre (the guardian stands at 720,430)
    halo: { x: 720, y: 164, rx: 150, ry: 36, rot: -0.06, n: 9 },
    gold: '#ffd45a', teal: '#5ff0c8', ice: '#9fd8ff', vio: '#b48cff',
  };
  function smHaloPt(a, rx, ry, dy) {
    const h = SM.halo, x = Math.cos(a) * rx, y = Math.sin(a) * ry, cs = Math.cos(h.rot), sn = Math.sin(h.rot);
    return [h.x + x * cs - y * sn, h.y + x * sn + y * cs + (dy || 0)];
  }
  const smRibbons = [
    { x0: 330, x1: 940, y: (x) => 156 + 26 * Math.sin(x / 118 + 0.5) - (x - 330) * 0.06, len: [70, 130], c0: '#5ff0c8', c1: '#8a9cff', a: 0.2 },
    { x0: 420, x1: 900, y: (x) => 104 + 18 * Math.sin(x / 86 + 2), len: [44, 86], c0: '#c08cff', c1: '#ff9ad8', a: 0.15 },
    { x0: 360, x1: 660, y: (x) => 196 + 12 * Math.sin(x / 64), len: [26, 52], c0: '#d8ff9a', c1: '#5ff0c8', a: 0.12 },
  ];

  function paintSummit(c, rnd) {
    const R = mk(rnd, 40475), hy = SM.hy, sea = SM.seaY, out = { gaps: [], tips: [] };

    // ---- 1. night sky through the storm's eye ----
    c.fillStyle = lin(c, 0, 0, 0, sea, [[0, '#05061a'], [0.3, '#0b0d2e'], [0.66, '#18194c'], [1, '#2e2c68']]);
    c.fillRect(0, 0, W, sea + 10);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) { const u = i / 13; eglow(c, 320 + u * 640, 50 + u * 140 + R.r(-10, 10), R.r(60, 110), R.r(26, 44), R.pick(['#6a4ab8', '#3a5ab0', '#8a4aa0']), 0.07); }
    c.restore();
    stars(c, R, 320, 40, sea - 10, '#f0f0ff', (x, y) => x > 300 || y < 90 || R() < 0.2);
    // aurora curtains
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const rb of smRibbons) {
      for (let x = rb.x0; x < rb.x1; x += 2.2) {
        const y = rb.y(x), L = R.r(rb.len[0], rb.len[1]) * (0.6 + 0.4 * Math.sin(x / 40 + rb.len[0])), fade = Math.min(1, (x - rb.x0) / 80, (rb.x1 - x) / 80);
        c.strokeStyle = lin(c, 0, y, 0, y - L, [[0, rgba(rb.c0, rb.a * 2.2 * fade)], [0.25, rgba(rb.c0, rb.a * fade)], [1, rgba(rb.c1, 0)]]);
        c.lineWidth = R.r(1.5, 3); line(c, x, y + 2, x + R.r(-3, 3), y - L); c.stroke();
      }
      c.beginPath(); for (let x = rb.x0 + 30; x < rb.x1 - 30; x += 6) { const y = rb.y(x) + 2; x === rb.x0 + 30 ? c.moveTo(x, y) : c.lineTo(x, y); }
      c.strokeStyle = rgba(rb.c0, rb.a * 2.4); c.lineWidth = 2; c.stroke();
      c.strokeStyle = rgba(rb.c0, rb.a * 0.8); c.lineWidth = 8; c.stroke();
    }
    c.restore();

    // ---- 2. the storm's eye wall: spiral cloud masses lit by the aurora ----
    const eyeL = [[-20, 40], [390, 40], [360, 62], [382, 86], [340, 110], [350, 138], [306, 158], [300, 188], [252, 206], [190, 216], [120, 226], [40, 232], [-20, 234]];
    const eyeR = [[858, 40], [1000, 40], [1000, 236], [962, 228], [924, 204], [936, 172], [906, 142], [918, 110], [886, 86], [892, 60]];
    const skip = (a, b) => (a[1] <= 40 && b[1] <= 40) || (a[0] <= -20 && b[0] <= -20) || (a[0] >= 1000 && b[0] >= 1000) || (a[0] < 0 && b[0] < 0 && a[1] > 220);
    const eyeStyle = (side) => ({
      sh: '#0c0b26', sh2: '#08071c', body: '#1c1a46', lit: '#7fb8e8', L: side < 0 ? [0.75, -0.55] : [-0.8, -0.5], dark: 0.5,
      litf: (p) => mix('#7fd8d0', '#a88ae8', cl01((p.y - 40) / 190)),
      kf: (p) => (p.e ? 0.75 : 0.1) * cl01(side < 0 ? (p.x - 40) / 300 : (980 - p.x) / 110),
      base: [170, 236, 0.5],
      glows: side < 0 ? [[160, 150, 90, '#ffe7a0', 0.14], [290, 80, 60, '#f0e0ff', 0.1]] : [[950, 150, 60, '#ffe7a0', 0.12]],
      rims: [{ d: 1.5, col: '#b8fff0', a: 0.5 }, { d: 4, col: '#7fb8ff', a: 0.16 }],
    });
    puffCloud(c, outlinePuffs(R, eyeL, 22, 70, { skipEdge: skip }), eyeStyle(-1));
    puffCloud(c, outlinePuffs(R, eyeR, 20, 60, { skipEdge: skip }), eyeStyle(1));
    // a thin spiral arm sweeping over the top of the eye
    const arm = [];
    for (let i = 0; i <= 26; i++) { const u = i / 26, x = 380 + u * 500, y = 50 + Math.sin(u * Math.PI) * -8 + u * 6; arm.push({ x: x + R.r(-6, 6), y: y + R.r(-4, 4), r: R.r(10, 18) * (1 - Math.abs(u - 0.5) * 0.8) }); }
    puffCloud(c, arm, { sh: '#0e0d2a', body: '#1e1c4a', lit: '#8ab0e8', L: [0, 1], kf: () => 0.5, rims: [{ d: 1.2, col: '#b8e8ff', a: 0.35 }], alpha: 0.85 });

    // ---- 3. the cloud sea far below, lit from inside by lightning ----
    const rows = [[236, 7, 0.75], [243, 9, 0.62], [251, 12, 0.5], [262, 15, 0.36], [276, 19, 0.2], [293, 24, 0.05]];
    for (const [ry, rr, haze] of rows) {
      const P = bandPuffs(R, -30, 990, ry, rr, 2.5, { rf: (x) => 0.8 + 0.35 * Math.sin(x / (rr * 5) + ry) });
      puffCloud(c, P, {
        sh: mix('#16163c', '#2e2c68', haze), sh2: mix('#121234', '#2a2860', haze), body: mix('#28285c', '#3a3a78', haze), lit: mix('#8fb0e8', '#7a8ac8', haze), L: [0.25, -1], dark: 0.5,
        kf: (p) => 0.5 + 0.3 * Math.sin(p.x / 90),
        rims: [{ d: 1.2, col: '#c8e8ff', a: 0.35 - haze * 0.2 }],
      });
    }
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) { const x = R.r(40, 920), y = R.r(250, 290); eglow(c, x, y, R.r(40, 80), R.r(12, 20), '#ffd890', R.r(0.1, 0.2)); }
    c.restore();
    c.fillStyle = lin(c, 0, sea - 8, 0, sea + 20, [[0, rgba('#5a6ab8', 0.4)], [1, rgba('#5a6ab8', 0)]]); c.fillRect(0, sea - 8, W, 28);
    // other tower-tops piercing the cloud sea
    for (const [x, base, h, w] of [[120, 256, 64, 7], [300, 248, 34, 4], [560, 244, 22, 3], [872, 254, 54, 6]]) {
      c.fillStyle = '#141438'; poly(c, [[x - w, base], [x - w * 0.5, base - h], [x + w * 0.5, base - h], [x + w, base]]); c.fill();
      c.strokeStyle = rgba('#9fd8ff', 0.4); c.lineWidth = 0.8; line(c, x + w * 0.5, base - h, x + w, base); c.stroke();
      for (let k = 1; k < 4; k++) { c.fillStyle = '#1c1c48'; ell(c, x, base - (h * k) / 4, w * 1.4 * (1 - k * 0.15), 1.2); c.fill(); }
      glow(c, x, base - h - 2, 10, SM.gold, 0.6); out.tips.push([x, base - h - 2]);
    }

    // ---- 4a. the summit edge (behind the crown): insulator-stack pillars, the keeper's lantern ----
    c.fillStyle = '#3a3a6a'; c.fillRect(0, hy - 3, W, 5);
    c.fillStyle = rgba('#b8e8ff', 0.35); c.fillRect(0, hy - 3, W, 1);
    for (const [x, by, ph, w, kind] of [[60, hy + 2, 150, 13, 'broken'], [150, hy + 4, 172, 15, 'cap'], [226, hy + 2, 82, 11, 'broken'], [420, hy + 1, 36, 10, 'stump'], [520, hy + 1, 22, 9, 'stump'], [876, hy + 4, 212, 16, 'cap'], [946, hy + 2, 124, 13, 'broken']]) {
      insulatorPillar(c, R, x, by, ph, w, kind, out);
    }
    // keeper's stone lantern behind the elder
    stoneLantern(c, 330, hy + 2);

    // ---- 4. the floating Thunder Crown 雷冠, back half ----
    const h = SM.halo, segs = [];
    const span = TAU / h.n;
    for (let i = 0; i < h.n; i++) { const a0 = i * span + 0.09 + R.r(-0.03, 0.03), a1 = (i + 1) * span - 0.09 + R.r(-0.03, 0.03); segs.push([a0, a1]); }
    for (let i = 0; i < h.n; i++) out.gaps.push([segs[i][1], segs[(i + 1) % h.n][0] + (i === h.n - 1 ? TAU : 0)]);
    glow(c, h.x, h.y, 210, '#ffe7a0', 0.12);
    eglow(c, h.x, h.y, 170, 50, SM.gold, 0.14);
    for (const sg of segs) if (Math.sin((sg[0] + sg[1]) / 2) < 0) haloSeg(c, R, sg, true);
    // light column descending to the guardian's seat
    c.save(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = lin(c, h.x - 46, 0, h.x + 46, 0, [[0, 'rgba(255,220,140,0)'], [0.5, 'rgba(255,236,190,0.13)'], [1, 'rgba(255,220,140,0)']]);
    poly(c, [[h.x - 30, h.y], [h.x + 30, h.y], [h.x + 50, hy], [h.x - 50, hy]]); c.fill();
    c.restore();
    for (const sg of segs) if (Math.sin((sg[0] + sg[1]) / 2) >= 0) haloSeg(c, R, sg, false);
    // faint standing arcs across a few gaps
    for (let i = 0; i < out.gaps.length; i += 3) {
      const g = out.gaps[i], p0 = smHaloPt(g[0], h.rx - 7, h.ry - 2), p1 = smHaloPt(g[1], h.rx - 7, h.ry - 2);
      drawBolt(c, [{ pts: boltPts(R, p0[0], p0[1], p1[0], p1[1], 6, 4), w: 1 }], 0.7, SM.gold, '#fffbe8', 0.5);
    }

    // ---- 6. the summit plaza: concentric flagstone rings around the guardian's seat ----
    summitPlaza(c, R, out);

    // ---- 7. foreground framing ----
    fallenFlanges(c, R, out);
    fallenPillar(c, R, out);

    // ---- 8. grade ----
    c.fillStyle = lin(c, 0, 0, W, 0, [[0, rgba('#2a5ab0', 0.06)], [0.6, rgba('#000000', 0)], [1, rgba('#6a3ab0', 0.08)]]); c.fillRect(0, 0, W, H);
    vignette(c, 0.55, '#04041a');
    return out;
  }

  function haloSeg(c, R, sg, back) {
    const h = SM.halo, n = 14, th = 9, wid = 15;
    const outer = [], inner = [], face = [];
    for (let i = 0; i <= n; i++) { const a = sg[0] + ((sg[1] - sg[0]) * i) / n; outer.push(smHaloPt(a, h.rx, h.ry)); inner.push(smHaloPt(a, h.rx - wid, h.ry - wid * 0.25)); face.push(smHaloPt(a, h.rx, h.ry, th)); }
    const top = outer.concat(inner.slice().reverse());
    const side = outer.concat(face.slice().reverse());
    const dim = back ? 0.55 : 1;
    shape(c, {
      fill(k) { k.fillStyle = '#3a3460'; poly(k, side); k.fill(); poly(k, top); k.fill(); },
      shade(k) {
        // underside / outer face (we look up at the crown): carved, darker
        k.fillStyle = mix('#2a2650', '#4a4278', back ? 0 : 0.5); poly(k, side); k.fill();
        for (let i = 1; i < n; i += 2) { const p = outer[i], q = face[i]; k.strokeStyle = rgba('#120e28', 0.6); k.lineWidth = 1; line(k, p[0], p[1] + 1, q[0], q[1]); k.stroke(); }
        k.fillStyle = lin(k, 0, h.y - h.ry, 0, h.y + h.ry, [[0, mix('#5a5288', '#8a80b8', dim)], [1, mix('#3a3462', '#6a60a0', dim)]]); poly(k, top); k.fill();
        // gold inlaid seam with glyph notches
        const mid = outer.map((p, i) => [(p[0] + inner[i][0]) / 2, (p[1] + inner[i][1]) / 2]);
        pathPts(k, mid); k.strokeStyle = rgba(SM.gold, 0.85 * dim); k.lineWidth = 1.4; k.stroke();
        for (let i = 1; i < n; i++) { if (R() < 0.5) continue; const p = mid[i], o = outer[i], q = inner[i]; k.strokeStyle = rgba('#fff2c0', 0.7 * dim); k.lineWidth = 0.9; line(k, p[0] + (o[0] - p[0]) * 0.6, p[1] + (o[1] - p[1]) * 0.6, p[0] + (q[0] - p[0]) * 0.6, p[1] + (q[1] - p[1]) * 0.6); k.stroke(); }
      },
      rim: [{ dx: 0, dy: 1.5, col: '#b8fff0', a: 0.5 * dim }, { dx: 1, dy: -1, col: '#ffe7a0', a: 0.45 * dim }],
    });
    // glowing end caps where the lightning jumps the gap
    for (const a of [sg[0], sg[1]]) { const p = smHaloPt(a, h.rx - wid / 2, h.ry - 2); glow(c, p[0], p[1] + 2, 14, SM.gold, 0.6 * dim); c.fillStyle = rgba('#fffbe8', dim); circ(c, p[0], p[1] + 2, 1.6); c.fill(); }
  }

  // pillar built like a giant insulator: a core column ringed with stacked disc flanges
  function insulatorPillar(c, R, x, by, h, w, kind, out) {
    const step = Math.max(10, w * 0.95), nf = Math.max(1, Math.floor((h - 8) / step));
    shadowE(c, x + 6, by + 1, w * 2.6, w * 0.5, 0.5);
    const topY = by - h;
    shape(c, {
      fill(k) {
        k.fillStyle = '#2c2a54';
        // core (broken tops are jagged)
        const jag = kind === 'cap' ? [[x - w * 0.55, topY], [x + w * 0.55, topY]] : [[x - w * 0.55, topY + 6], [x - w * 0.2, topY - 4], [x + w * 0.1, topY + 3], [x + w * 0.35, topY - 7], [x + w * 0.55, topY + 2]];
        poly(k, [[x - w * 0.6, by]].concat(jag, [[x + w * 0.6, by]])); k.fill();
        for (let i = 0; i < nf; i++) { const fy = by - 8 - i * step; if (kind !== 'cap' && fy < topY + 8) break; k.beginPath(); k.ellipse(x, fy, w * 1.55, w * 0.42, 0, 0, TAU); k.fill(); k.fillRect(x - w * 1.55, fy, w * 3.1, 3); k.beginPath(); k.ellipse(x, fy + 3, w * 1.55, w * 0.42, 0, 0, TAU); k.fill(); }
        k.fillRect(x - w * 1.2, by - 6, w * 2.4, 6);
      },
      shade(k) {
        k.fillStyle = lin(k, x - w * 1.6, 0, x + w * 1.6, 0, [[0, '#1c1a3e'], [0.55, '#3e3a6c'], [0.8, '#6a6aa0'], [1, '#9fd8e8']]); k.fillRect(x - w * 2, topY - 12, w * 4, h + 14);
        // disc tops catch the sky light
        for (let i = 0; i < nf; i++) {
          const fy = by - 8 - i * step; if (kind !== 'cap' && fy < topY + 8) break;
          k.fillStyle = lin(k, x - w * 1.5, 0, x + w * 1.5, 0, [[0, rgba('#7a78b0', 0.5)], [1, rgba('#d8f4ff', 0.75)]]);
          k.beginPath(); k.ellipse(x, fy, w * 1.5, w * 0.38, 0, Math.PI, TAU); k.fill();
          k.strokeStyle = rgba('#0e0c22', 0.55); k.lineWidth = 1; k.beginPath(); k.ellipse(x, fy + 3, w * 1.55, w * 0.42, 0, 0.1, Math.PI - 0.1); k.stroke();
        }
        // weathering streaks and a gold rune band
        for (let i = 0; i < 5; i++) { k.strokeStyle = rgba('#0e0c22', 0.25); k.lineWidth = 1; const sx = x + R.r(-w * 0.5, w * 0.5); line(k, sx, topY + R.r(0, h * 0.5), sx + R.r(-2, 2), by); k.stroke(); }
        const rb = by - h * 0.35; k.fillStyle = rgba(SM.gold, 0.7); k.fillRect(x - w * 0.6, rb, w * 1.2, 1.6);
      },
      rim: [{ dx: -1.6, dy: 0.8, col: '#b8fff0', a: 0.6 }],
    });
    if (kind === 'cap') {
      const oy = topY - 16;
      glow(c, x, oy, 46, SM.gold, 0.5);
      c.strokeStyle = rgba('#fff2c0', 0.7); c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, oy + 2, w * 1.1, w * 0.3, 0, 0, TAU); c.stroke();
      c.fillStyle = rad(c, x - 3, oy - 3, 1, x, oy, 8, [[0, '#ffffff'], [0.5, '#ffe7a0'], [1, '#d89a30']]); circ(c, x, oy, 7); c.fill();
      out.tips.push([x, oy]);
    } else {
      // fragments lying at the foot of broken pillars
      for (let i = 0; i < 4; i++) { const fx = x + R.r(-w * 2.2, w * 2.4), fy = by + R.r(-2, 3); c.fillStyle = '#2c2a54'; ell(c, fx, fy, R.r(2, 5), R.r(1, 2)); c.fill(); c.fillStyle = rgba('#b8e8ff', 0.4); ell(c, fx + 0.6, fy - 0.8, 1.6, 0.6); c.fill(); }
    }
  }

  function stoneLantern(c, x, by) {
    shadowE(c, x + 6, by + 1, 22, 4, 0.5);
    shape(c, {
      fill(k) {
        k.fillStyle = '#2c2a54';
        k.fillRect(x - 12, by - 6, 24, 6); k.fillRect(x - 4, by - 26, 8, 20); k.fillRect(x - 10, by - 42, 20, 16);
        poly(k, [[x - 16, by - 42], [x, by - 52], [x + 16, by - 42]]); k.fill(); k.fillRect(x - 2, by - 56, 4, 5);
      },
      shade(k) {
        k.fillStyle = lin(k, x - 16, 0, x + 16, 0, [[0, '#1c1a3e'], [0.6, '#4a4678'], [1, '#9fd8e8']]); k.fillRect(x - 18, by - 60, 36, 62);
        k.fillStyle = '#ffd88a'; k.fillRect(x - 6, by - 38, 12, 9);
        k.fillStyle = '#7a4a2a'; k.fillRect(x - 0.6, by - 38, 1.2, 9);
      },
      rim: [{ dx: -1.4, dy: 0.6, col: '#b8fff0', a: 0.5 }],
    });
    glow(c, x, by - 34, 40, '#ffc870', 0.5);
    eglow(c, x, by + 6, 46, 8, '#ffc870', 0.25);
  }

  function summitPlaza(c, R, out) {
    const hy = SM.hy, cx = SM.cx, cy = SM.cy, AR = 0.3;
    c.fillStyle = lin(c, 0, hy, 0, H, [[0, '#7e76b2'], [0.12, '#68609e'], [0.5, '#58528e'], [1, '#383262']]);
    c.fillRect(0, hy, W, H - hy);
    c.save(); c.beginPath(); c.rect(0, hy + 1, W, H - hy); c.clip();
    // flagstone rings (outside the carved circle): each cell gets its own tone; seams are soft
    const rings = [250, 290, 334, 384, 440, 504, 576, 658, 750, 850];
    for (let r = 0; r < rings.length - 1; r++) {
      const r0 = rings[r], r1 = rings[r + 1], n = Math.round(r1 / 16);
      const off = R.r(0, TAU);
      for (let i = 0; i < n; i++) {
        const a0 = off + (i / n) * TAU, a1 = off + ((i + 1) / n) * TAU, pts = [];
        for (let j = 0; j <= 4; j++) { const a = a0 + ((a1 - a0) * j) / 4; pts.push([cx + Math.cos(a) * (r1 - 1.2), cy + Math.sin(a) * (r1 - 1.2) * AR]); }
        for (let j = 4; j >= 0; j--) { const a = a0 + ((a1 - a0) * j) / 4; pts.push([cx + Math.cos(a) * (r0 + 1.2), cy + Math.sin(a) * (r0 + 1.2) * AR]); }
        const my = cy + Math.sin((a0 + a1) / 2) * ((r0 + r1) / 2) * AR;
        if (my < hy - 40) continue;
        const tone = R.r(-1, 1);
        c.fillStyle = tone > 0 ? rgba('#c8d4ff', tone * 0.06) : rgba('#141434', -tone * 0.1);
        poly(c, pts); c.fill();
        c.strokeStyle = rgba('#1a1a3c', 0.2); c.lineWidth = 0.9; poly(c, pts); c.stroke();
      }
    }
    // processional way from the stair-gate (portal) to the circle
    for (let x = 90; x < 480; x += 5) { const y = 452 - (x - 90) * 0.04; c.save(); c.translate(x, y); c.scale(1, 0.28); c.fillStyle = rad(c, 0, 0, 0, 0, 0, 46, [[0, rgba('#c0c8f0', 0.05)], [1, rgba('#c0c8f0', 0)]]); c.fillRect(-46, -46, 92, 92); c.restore(); }
    out.studs = [];
    for (let x = 120; x < 470; x += 34) for (const s of [-1, 1]) { const y = 452 - (x - 90) * 0.04 + s * (16 + (x - 90) * 0.02); c.fillStyle = '#2a2448'; ell(c, x, y + 0.6, 4, 1.6); c.fill(); c.fillStyle = SM.gold; ell(c, x, y, 2.8, 1.1); c.fill(); glow(c, x, y, 7, SM.gold, 0.35); out.studs.push([x, y]); }
    // the carved circle
    const ringE = (r, col, w, a) => { c.strokeStyle = rgba(col, a); c.lineWidth = w; ell(c, cx, cy, r, r * AR); c.stroke(); };
    c.fillStyle = rgba('#1c1c40', 0.32); ell(c, cx, cy, 250, 250 * AR); c.fill();
    c.fillStyle = rgba('#5a5a92', 0.5); ell(c, cx, cy, 214, 214 * AR); c.fill();
    // glyph band 214-250
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU, gx = cx + Math.cos(a) * 232, gy = cy + Math.sin(a) * 232 * AR;
      if (gy < hy + 4) continue;
      c.save(); c.translate(gx, gy); c.scale(1, AR * 1.6); c.rotate(a + Math.PI / 2);
      c.strokeStyle = rgba(SM.gold, 0.45); c.lineWidth = 1.3;
      const g = i % 5;
      c.beginPath();
      if (g === 0) { c.moveTo(-6, -5); c.lineTo(-2, 0); c.lineTo(-5, 1); c.lineTo(0, 6); }
      else if (g === 1) { c.moveTo(-6, -4); c.lineTo(6, -4); c.moveTo(-4, 0); c.lineTo(4, 0); c.moveTo(-2, 4); c.lineTo(2, 4); }
      else if (g === 2) { c.arc(0, 0, 4.5, 0, TAU); c.moveTo(0, -7); c.lineTo(0, 7); }
      else if (g === 3) { c.moveTo(-6, 4); c.lineTo(-3, -4); c.lineTo(0, 4); c.lineTo(3, -4); c.lineTo(6, 4); }
      else { c.moveTo(-5, -5); c.lineTo(5, 5); c.moveTo(5, -5); c.lineTo(-5, 5); c.moveTo(-6, 0); c.lineTo(6, 0); }
      c.stroke(); c.restore();
    }
    ringE(250, '#141434', 3, 0.5); ringE(250, SM.gold, 1.4, 0.55); ringE(214, SM.gold, 1.2, 0.5); ringE(214, '#141434', 1, 0.4);
    // radial spokes and an inner ring
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + 0.13;
      c.strokeStyle = rgba('#1a1a3c', 0.35); c.lineWidth = 1.2;
      line(c, cx + Math.cos(a) * 74, cy + Math.sin(a) * 74 * AR, cx + Math.cos(a) * 212, cy + Math.sin(a) * 212 * AR); c.stroke();
      c.strokeStyle = rgba(SM.gold, 0.22); c.lineWidth = 0.8;
      line(c, cx + Math.cos(a) * 74, cy + Math.sin(a) * 74 * AR - 0.6, cx + Math.cos(a) * 212, cy + Math.sin(a) * 212 * AR - 0.6); c.stroke();
    }
    ringE(142, '#1a1a3c', 1.4, 0.35); ringE(142, SM.gold, 0.8, 0.25);
    // Lichtenberg scorches radiating from the seat (where the crown's lightning lands)
    const segs = [];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + R.r(-0.2, 0.2); lichten(R, cx + Math.cos(a) * 64, cy + Math.sin(a) * 19, a, R.r(60, 130), 1.3, 3, AR, segs); }
    drawVeins(c, segs, '#141230', 0.28, 0.06);
    c.save(); c.translate(0, -0.6); drawVeins(c, segs, SM.gold, 0.2, 0.05, 'lighter'); c.restore();
    // the seat: a low raised dais
    c.fillStyle = '#2a2a52'; ell(c, cx, cy + 4, 66, 20); c.fill();
    c.fillStyle = '#2a2a52'; c.fillRect(cx - 66, cy - 1, 132, 5);
    c.fillStyle = lin(c, 0, cy - 20, 0, cy + 20, [[0, '#8a8ac0'], [1, '#56568a']]); ell(c, cx, cy - 1, 66, 20); c.fill();
    c.strokeStyle = rgba(SM.gold, 0.7); c.lineWidth = 1.4; ell(c, cx, cy - 1, 58, 17); c.stroke();
    c.save(); c.translate(cx, cy - 1); c.scale(1, AR);
    c.fillStyle = rgba(SM.gold, 0.55);
    for (let i = 0; i < 8; i++) { c.save(); c.rotate((i / 8) * TAU); poly(c, [[0, -8], [4, -40], [0, -48], [-4, -40]]); c.fill(); c.restore(); }
    c.restore();
    c.save(); c.globalCompositeOperation = 'lighter'; eglow(c, cx, cy, 120, 36, '#ffe7a0', 0.18); c.restore();
    // weathering: cracks, rain pools, chips
    for (let i = 0; i < 20; i++) {
      let x = R.r(0, W), y = R.r(hy + 20, H - 10); const pts = [[x, y]];
      for (let j = 0; j < 4; j++) { x += R.r(-30, 30); y += R.r(-6, 6); pts.push([x, y]); }
      pathPts(c, pts); c.strokeStyle = rgba('#12122c', 0.35); c.lineWidth = 1; c.stroke();
    }
    grain(c, R, hy + 4, H, 1100, '#c8d0ff', '#10102a', 0.07);
    speckle(c, R, hy + 4, H, 600, ['#d8e0ff', '#14142c', '#ffe7a0'], 0.16);
    const PP = { wet: '#141434', refl: ['#7fd8d0', '#4a3a8a', '#141438'], lip: '#10102a', shine: '#d8fff8' };
    puddle(c, R, 404, 524, 40, 10, PP, [[410, SM.teal, 0.3, 5]]);
    puddle(c, R, 168, 384, 30, 6, PP);
    puddle(c, R, 898, 548, 34, 9, PP, [[880, SM.gold, 0.3, 2]]);
    pebbles(c, R, 18, [40, 330, 920, 590], { rock: '#3a3a6a', rock2: '#8a8ac0', rockD: '#1a1a3a', rim: '#b8e8ff' }, 0.5);
    // crystal sprouts and static grass in the cracks at the edges
    for (const [gx, gy] of [[24, 340], [940, 352], [16, 520], [600, 590], [250, 590]]) { glassSpikes(c, R, gx, gy, 0.7, { glass: '#a8f0e0', glassD: '#2a5a6a', glassHi: '#ffffff' }, 4); }
    c.restore();
    // horizon sheen from the aurora on the polished stones near the edge
    c.save(); c.globalCompositeOperation = 'lighter'; eglow(c, 620, hy + 8, 420, 22, '#7fd8d0', 0.16); c.restore();
  }

  function fallenFlanges(c, R, out) {
    // a toppled insulator stack: big disc flanges lying tilted in the bottom-left corner
    const discs = [[30, 590, 70, 22, -0.25], [96, 602, 54, 17, 0.15], [-10, 548, 50, 18, -0.4]];
    shadowE(c, 60, 604, 130, 24, 0.6);
    for (const [x, y, rx, ry, rot] of discs) {
      shape(c, {
        fill(k) { k.fillStyle = '#22204a'; k.beginPath(); k.ellipse(x, y + 6, rx, ry, rot, 0, TAU); k.fill(); k.beginPath(); k.ellipse(x, y, rx, ry, rot, 0, TAU); k.fill(); },
        shade(k) {
          k.fillStyle = lin(k, x - rx, y - ry, x + rx, y + ry, [[0, '#2a284e'], [0.6, '#4a4880'], [1, '#8ab8d8']]); k.beginPath(); k.ellipse(x, y, rx, ry, rot, 0, TAU); k.fill();
          k.strokeStyle = rgba('#141230', 0.6); k.lineWidth = 1.2; k.beginPath(); k.ellipse(x, y, rx * 0.4, ry * 0.4, rot, 0, TAU); k.stroke();
          k.strokeStyle = rgba(SM.gold, 0.6); k.lineWidth = 1; k.beginPath(); k.ellipse(x, y, rx * 0.72, ry * 0.72, rot, 0.4, 2.6); k.stroke();
        },
        rim: [{ dx: -1.4, dy: 1.4, col: '#b8fff0', a: 0.55 }],
      });
    }
    glassSpikes(c, R, 128, 566, 1.2, { glass: '#a8f0e0', glassD: '#2a5a6a', glassHi: '#ffffff' }, 6);
    out.grass = staticGrass(c, R, 150, 600, 1.1, '#1a1a3c', SM.teal, 9);
  }
  function fallenPillar(c, R, out) {
    // a broken pillar section lying across the bottom-right corner
    const x0 = 856, x1 = 1000, y = 594, r = 22;
    shadowE(c, 924, 608, 110, 14, 0.6);
    shape(c, {
      fill(k) { k.fillStyle = '#22204a'; k.fillRect(x0, y - r, x1 - x0, r * 2); k.beginPath(); k.ellipse(x0, y, r * 0.42, r, 0, 0, TAU); k.fill(); for (let x = x0 + 24; x < x1; x += 26) { k.beginPath(); k.ellipse(x, y, 7, r * 1.45, 0, 0, TAU); k.fill(); } },
      shade(k) {
        k.fillStyle = lin(k, 0, y - r * 1.5, 0, y + r * 1.5, [[0, '#8ab8d8'], [0.3, '#4a4880'], [1, '#141230']]); k.fillRect(x0 - 12, y - r * 1.6, x1 - x0 + 24, r * 3.2);
        k.fillStyle = '#3a3868'; k.beginPath(); k.ellipse(x0, y, r * 0.42, r, 0, 0, TAU); k.fill();
        k.fillStyle = '#1a183a'; k.beginPath(); k.ellipse(x0, y, r * 0.2, r * 0.5, 0, 0, TAU); k.fill();
        k.fillStyle = rgba(SM.gold, 0.6); k.fillRect(x0 + 40, y - 2, x1 - x0 - 40, 1.5);
      },
      rim: [{ dx: 0, dy: 1.6, col: '#b8fff0', a: 0.55 }],
    });
    out.grass.push(...staticGrass(c, R, 846, 590, 1.1, '#1a1a3c', SM.teal, 8));
    glassSpikes(c, R, 944, 560, 1.1, { glass: '#ffe7a0', glassD: '#7a5a2a', glassHi: '#ffffff' }, 5);
  }

  function liveSummit(ctx, t, rnd, D0) {
    const D = once('sm', rnd, (rr) => {
      const R = mk(rr, 40499), seaBolts = [], gapBolts = [], motes = [];
      for (let i = 0; i < 6; i++) { const x = R.r(60, 900), y = R.r(248, 282); seaBolts.push({ x, y, tree: boltTree(R, x, y, x + R.r(-60, 60), y + R.r(6, 16), 14, 2, 20) }); }
      if (D0) for (const g of D0.gaps) { const p0 = smHaloPt(g[0], SM.halo.rx - 7, SM.halo.ry - 2), p1 = smHaloPt(g[1], SM.halo.rx - 7, SM.halo.ry - 2); gapBolts.push(boltTree(R, p0[0], p0[1] + 2, p1[0], p1[1] + 2, 7, 1, 8)); }
      for (let i = 0; i < 24; i++) motes.push([R.r(0, TAU), R.r(40, 260), R.r(0, 1), R.r(0.08, 0.16)]);
      return { seaBolts, gapBolts, motes };
    });
    // aurora curtains breathing
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < smRibbons.length; i++) {
      const rb = smRibbons[i];
      for (let x = rb.x0 + 40; x < rb.x1 - 40; x += 34) {
        const a = 0.5 + 0.5 * Math.sin(t * 0.9 + x * 0.021 + i * 2);
        if (a < 0.35) continue;
        const y = rb.y(x) + Math.sin(t * 0.6 + x * 0.01) * 3, L = rb.len[1] * 0.8;
        ctx.strokeStyle = lin(ctx, 0, y, 0, y - L, [[0, rgba(rb.c0, rb.a * 1.6 * a)], [1, rgba(rb.c1, 0)]]);
        ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 4, y - L); ctx.stroke();
      }
    }
    ctx.restore();
    // lightning flickering inside the cloud sea far below
    const P = 2.4, cyc = Math.floor(t / P), ph = t - cyc * P;
    if (ph < 0.35) {
      const b = D.seaBolts[cyc % D.seaBolts.length], a = ph < 0.07 ? 1 : ph < 0.13 ? 0.3 : ph < 0.2 ? 0.8 : Math.max(0, 1 - (ph - 0.2) / 0.15);
      eglow(ctx, b.x, b.y, 110, 28, '#ffe7a0', 0.3 * a);
      drawBolt(ctx, b.tree, 0.8, '#fff0b8', '#ffffff', a * 0.8);
    }
    // the crown: arcs jumping the gaps, the light column breathing
    const h = SM.halo;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = lin(ctx, h.x - 40, 0, h.x + 40, 0, [[0, 'rgba(255,220,140,0)'], [0.5, rgba('#ffe7b0', 0.05 + 0.04 * Math.sin(t * 1.4))], [1, 'rgba(255,220,140,0)']]);
    ctx.beginPath(); ctx.moveTo(h.x - 26, h.y); ctx.lineTo(h.x + 26, h.y); ctx.lineTo(h.x + 46, SM.hy); ctx.lineTo(h.x - 46, SM.hy); ctx.fill();
    ctx.restore();
    if (D.gapBolts.length) {
      const k = Math.floor(t / 0.7), kp = t - k * 0.7;
      if (kp < 0.18) drawBolt(ctx, D.gapBolts[(k * 4) % D.gapBolts.length], 0.9, SM.gold, '#ffffff', 1 - kp / 0.18);
      for (let i = 0; i < 3; i++) { const g = D0.gaps[(i * 3 + Math.floor(t / 3)) % D0.gaps.length], p = smHaloPt(g[0], h.rx - 7, h.ry - 2); glow(ctx, p[0], p[1] + 2, 16, SM.gold, 0.15 + 0.15 * Math.sin(t * 3 + i)); }
    }
    // a bright pulse sweeping round the carved ring
    const sa = (t * 0.45) % TAU;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(SM.gold, 0.55); ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(SM.cx, SM.cy, 232, 232 * 0.3, 0, sa, sa + 0.5); ctx.stroke();
    ctx.strokeStyle = rgba(SM.gold, 0.18); ctx.lineWidth = 7; ctx.stroke();
    ctx.restore();
    eglow(ctx, SM.cx, SM.cy, 90, 27, '#ffe7a0', 0.08 + 0.06 * Math.sin(t * 2));
    // sparks rising around the arena
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,236,170,0.9)';
    ctx.beginPath();
    for (const m of D.motes) {
      const k = (m[2] + t * m[3]) % 1, x = SM.cx + Math.cos(m[0] + t * 0.05) * m[1], y = SM.cy + Math.sin(m[0]) * m[1] * 0.3 - k * 180;
      if (y < 60) continue;
      const s = 1.4 * (1 - k);
      ctx.moveTo(x + s, y); ctx.arc(x, y, s, 0, TAU);
    }
    ctx.fill(); ctx.restore();
    if (D0) {
      for (let i = 0; i < D0.tips.length; i++) { const p = D0.tips[i]; glow(ctx, p[0], p[1], 12, SM.gold, 0.12 + 0.12 * Math.sin(t * 2.2 + i * 1.7)); }
      const k = Math.floor(t * 3) % D0.studs.length; for (let j = 0; j < 2; j++) { const p = D0.studs[(k + j) % D0.studs.length]; glow(ctx, p[0], p[1], 9, SM.gold, 0.5); }
      ctx.fillStyle = 'rgba(190,255,240,0.9)';
      for (let i = 0; i < D0.grass.length; i += 2) { const g = D0.grass[i]; if (Math.sin(t * 3.6 + i * 1.1) > 0.75) { circ(ctx, g[0], g[1], 1.3); ctx.fill(); } }
    }
  }

  // =====================================================================
  // registry
  // =====================================================================
  let smData = null;
  G.BACKDROP_ART['storm_2'] = {
    paint(ctx, rnd) { smData = paintSummit(ctx, rnd); },
    live(ctx, t, rnd) { liveSummit(ctx, t, rnd, smData); },
  };
  let crData = null;
  G.BACKDROP_ART['storm_1'] = {
    paint(ctx, rnd) { crData = paintCorridor(ctx, rnd); },
    live(ctx, t, rnd) { liveCorridor(ctx, t, rnd, crData); },
  };
  let hbData = null;
  G.BACKDROP_ART['storm_0'] = {
    paint(ctx, rnd) { hbData = paintHarbor(ctx, rnd); },
    live(ctx, t, rnd) {
      liveHarbor(ctx, t, rnd);
      if (hbData) {
        for (let i = 0; i < hbData.farTips.length; i++) { const p = hbData.farTips[i], a = 0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.7); if (a > 0.6) glow(ctx, p[0], p[1], 8, '#fff0a0', (a - 0.6) * 1.4); }
        const k = Math.floor(t * 6) % hbData.padLights.length;
        for (let j = 0; j < 3; j++) { const p = hbData.padLights[(k + j * 7) % hbData.padLights.length]; glow(ctx, p[0], p[1], 9, '#fff1a8', 0.6); }
      }
    },
  };
})();
