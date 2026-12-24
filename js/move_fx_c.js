// move effects pack c (venom, chime) — rows are added with G.MoveFx.add
(() => {
  const { K, kit, ARCH } = window.G.MoveFx;
  const { TAU, cl, seg, mix, eo, ei, es, H, bell, rgba, glow, puff, ell, ribbon, poly, spiky, prop, sparks, at } = kit;
  const { sin, cos, min, max, abs, PI, atan2, hypot } = Math;
  const G = window.G;

  // ---------------- small drawing helpers ----------------
  const path = (c, P) => { c.beginPath(); P.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); };
  // a line with a dark edge, so that it reads on bright and dark scenery
  function cord(c, P, w, p, a, col) {
    if (P.length < 2 || a <= 0) return; c.lineCap = c.lineJoin = 'round';
    path(c, P); c.strokeStyle = rgba(p.c2, 0.85 * a); c.lineWidth = w + 4; c.stroke(); c.strokeStyle = rgba(col || p.c, a); c.lineWidth = w; c.stroke();
  }
  function rim(c, x, y, rx, ry, w, p, a, col, a0, a1, rot) {
    if (a <= 0) return; c.lineCap = 'round'; ell(c, x, y, rx, ry, rot, a0, a1);
    c.strokeStyle = rgba(p.c2, 0.8 * a); c.lineWidth = w + 4; c.stroke(); c.strokeStyle = rgba(col || p.c, a); c.lineWidth = w; c.stroke();
  }
  // soft-cornered irregular blot
  function blot(c, x, y, r, sd, fill, line, lw, sy) {
    const n = 9, P = []; for (let i = 0; i < n; i++) { const a = i * TAU / n, q = r * (0.72 + 0.5 * H(i, sd)); P.push([x + cos(a) * q, y + sin(a) * q * (sy || 1)]); }
    c.beginPath(); for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!i) { const z = P[n - 1]; c.moveTo((z[0] + a[0]) / 2, (z[1] + a[1]) / 2); } c.quadraticCurveTo(a[0], a[1], m[0], m[1]); }
    c.closePath(); if (line) { c.strokeStyle = line; c.lineWidth = (lw || 3) * 2; c.lineJoin = 'round'; c.stroke(); } c.fillStyle = fill; c.fill();
  }
  // needle with its tip at (x, y), pointing along ang
  function needle(c, x, y, L, w, ang, p, a) {
    if (a <= 0) return; c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha *= cl(a);
    poly(c, [[0, 0], [-L * 0.75, -w], [-L, 0], [-L * 0.75, w]], p.c3, p.c2, 2.2); poly(c, [[-L * 0.55, -w * 0.75], [-L * 0.75, -w], [-L, 0], [-L * 0.75, w], [-L * 0.55, w * 0.75]], p.c); c.restore();
  }
  // bell hanging from (x, y); r is the half width of the lip
  function bellPath(c, r) {
    c.beginPath(); c.moveTo(-r, r * 1.7); c.quadraticCurveTo(-r * 0.66, r * 1.4, -r * 0.6, r * 0.8); c.quadraticCurveTo(-r * 0.55, r * 0.12, 0, r * 0.12); c.quadraticCurveTo(r * 0.55, r * 0.12, r * 0.6, r * 0.8); c.quadraticCurveTo(r * 0.66, r * 1.4, r, r * 1.7); c.quadraticCurveTo(0, r * 1.95, -r, r * 1.7); c.closePath();
  }
  function bellAt(c, x, y, r, rot, p, a) {
    if (a <= 0) return; c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha *= cl(a); c.lineJoin = c.lineCap = 'round';
    c.fillStyle = p.c2; c.beginPath(); c.arc(-rot * r * 0.9, r * 1.92, r * 0.2, 0, TAU); c.fill();
    c.strokeStyle = p.c2; c.lineWidth = max(2.5, r * 0.09); c.beginPath(); c.arc(0, r * 0.06, r * 0.14, 0, TAU); c.stroke();
    bellPath(c, r); c.fillStyle = p.c; c.fill(); c.stroke();
    c.save(); bellPath(c, r); c.clip(); c.fillStyle = p.c4 || p.c3; c.fillRect(-r, r * 1.2, r * 2, r * 0.13); c.fillRect(-r, r * 0.55, r * 2, r * 0.09); c.restore();
    c.restore();
  }
  const ticks = (c, x, y, r0, r1, n, w, col, a, rot, sq) => { c.lineCap = 'round'; c.strokeStyle = rgba(col, a); c.lineWidth = w; for (let i = 0; i < n; i++) { const q = (rot || 0) + i * TAU / n; c.beginPath(); c.moveTo(x + cos(q) * r0, y + sin(q) * r0 * (sq || 1)); c.lineTo(x + cos(q) * r1, y + sin(q) * r1 * (sq || 1)); c.stroke(); } };

  // ---------------- venom ----------------
  // a sagging string of slobber is flung over in a high arc and splats
  ARCH.c_goo = (c, t, d, e, p) => {
    const n = p.n || 7, gap = 0.03, fly = p.fly || 0.27, f = 1 - seg(t, d - 0.2, d);
    const pos = (i, s) => [mix(e.M.x, e.B.x + (H(i, 4) - 0.5) * 60, s), mix(e.M.y, e.B.y + (H(i, 6) - 0.5) * 54, s) - sin(PI * s) * (p.arc || 105)], up = [];
    for (let i = 0; i < n; i++) { const k = (t - i * gap) / fly; if (k > 0 && k < 1) up.push([i, ...pos(i, k)]); }
    if (up.length > 1) { const P = []; for (let j = 0; j < up.length - 1; j++) for (let s = 0; s < 6; s++) { const v = s / 6; P.push([mix(up[j][1], up[j + 1][1], v), mix(up[j][2], up[j + 1][2], v) + sin(PI * v) * 11]); } P.push(up[up.length - 1].slice(1)); cord(c, P, 5, p, 1); }
    for (let i = 0; i < n; i++) {
      const tt = t - i * gap - fly, r = (9 + 9 * H(i, 2)) * e.S; if (tt < 0) continue;
      const [x, y] = pos(i, 1), u = eo(seg(tt, 0, 0.09)), run = (16 + 34 * H(i, 8)) * seg(tt, 0.06, 0.5); c.globalAlpha = f;
      ribbon(c, [[x, y], [x, y + r * 0.5 + run], [x, y + r + run]], r * 0.42 + 2.5, p.c2, (s) => 0.6 + 0.4 * s); blot(c, x, y, r * 1.35 * u, i, p.c, p.c2, 2.5); ribbon(c, [[x, y], [x, y + r * 0.5 + run], [x, y + r + run - 2]], r * 0.42, p.c, (s) => 0.6 + 0.4 * s); c.fillStyle = p.c; c.beginPath(); c.arc(x, y + r + run - 3, r * 0.42, 0, TAU); c.fill();
      c.globalAlpha = 1; sparks(c, x, y, tt, 0.28, 5, 48, p, i);
    }
    for (const [i, x, y] of up) { const r = (9 + 9 * H(i, 2)) * e.S; blot(c, x, y, r * (1 + 0.12 * sin(t * 40 + i)), i, p.c, p.c2, 2.5); }
  };
  // a ring of tiny teeth closes, and the ring of dents it leaves keeps fizzing
  ARCH.c_nibble = (c, t, d, e, p) => {
    const R = (p.r || 40) * e.S, sn = 0.12, k = ei(seg(t, 0, sn)), f = 1 - seg(t, d - 0.18, d), n = 16, x = e.B.x, y = e.B.y, off = seg(t, sn + 0.05, sn + 0.16);
    for (let i = 0; i < n; i++) { const a = i * TAU / n, q = R * mix(2.1, 1, k), px = x + cos(a) * q, py = y + sin(a) * q * 0.84; if (off < 1) { c.save(); c.translate(px, py); c.rotate(a + PI); c.globalAlpha = min(1, t / 0.05) * (1 - off); poly(c, [[14, 0], [-7, -7.5], [-7, 7.5]], p.t || '#fffbe6', p.c2, 2.4); c.restore(); } }
    if (t > sn) {
      const q = t - sn; glow(c, x, y, R * 1.6, p.c, 0.6 * f);
      for (let i = 0; i < n; i++) { const a = i * TAU / n; c.save(); c.translate(x + cos(a) * R, y + sin(a) * R * 0.84); c.rotate(a + PI / 2); c.globalAlpha = f; c.lineCap = 'round'; for (const [w, cc] of [[10, p.c2], [5, p.c]]) { c.strokeStyle = cc; c.lineWidth = w; c.beginPath(); c.arc(0, 0, 6, PI * 1.1, PI * 1.9); c.stroke(); } c.restore(); }
      for (let i = 0; i < 26; i++) { const s = (q * 1.9 + H(i, 1)) % 1, a = H(i, 3) * TAU, r = 3 + 6 * H(i, 5); if (q < H(i, 1) * 0.12) continue; const px = x + cos(a) * R + sin(t * 12 + i) * 4, py = y + sin(a) * R * 0.84 - s * 46; c.globalAlpha = f * bell(s, 0.15, 0.35); c.fillStyle = p.c3; c.strokeStyle = p.c2; c.lineWidth = 2; c.beginPath(); c.arc(px, py, r * (0.5 + 0.7 * s), 0, TAU); c.fill(); c.stroke(); }
    }
  };
  // a stain slides along the ground into the shadow of the foe and climbs up from there
  ARCH.c_seep = (c, t, d, e, p) => {
    const f = 1 - seg(t, d - 0.2, d), k = es(seg(t, 0, 0.3)), gx = mix(e.A.x, e.B.x, k), gy = mix(e.gA, e.gB, k) + 4, W = e.sB * 0.5;
    c.globalAlpha = f; const P = []; for (let j = 0; j <= 14; j++) { const s = max(0, k - 0.5 * (1 - j / 14)); P.push([mix(e.A.x, e.B.x, s), mix(e.gA, e.gB, s) + 4 + sin(s * 16) * 7]); }
    if (k < 1) { ribbon(c, P, 20, p.c2, (s) => s); ribbon(c, P, 12, p.c, (s) => s); } else { const z = 1 - seg(t, 0.3, 0.42); if (z > 0) ribbon(c, P, 20 * z, p.c2, (s) => s); }
    const pool = eo(seg(t, 0.2, 0.45)); c.fillStyle = p.c2; ell(c, gx, gy, W * (0.45 + 0.95 * pool), W * (0.14 + 0.2 * pool)); c.fill(); c.fillStyle = p.c; ell(c, gx, gy, W * (0.32 + 0.75 * pool), W * (0.09 + 0.13 * pool)); c.fill();
    const n = 9; for (let i = 0; i < n; i++) {
      const u = es(seg(t, 0.28 + H(i, 2) * 0.12, 0.62 + H(i, 2) * 0.12)); if (u <= 0) continue; const a = (i / (n - 1) - 0.5) * 2, h = e.sB * (0.98 - 0.4 * abs(a)) * u, Q = [];
      for (let j = 0; j <= 16; j++) { const s = j / 16; Q.push([e.B.x + a * W * (1.08 - 0.5 * s * s) + sin(s * 7 + i * 2 + t * 5) * 7 * s, e.gB + 6 - h * s]); }
      const pr = (s) => 1 - 0.75 * s; ribbon(c, Q, 11, p.c2, pr); ribbon(c, Q, 6.5, i % 2 ? p.c : p.cb || p.c, pr); const q = Q[16]; c.fillStyle = p.c2; c.beginPath(); c.arc(q[0], q[1], 6.5, 0, TAU); c.fill(); c.fillStyle = p.c3; c.beginPath(); c.arc(q[0], q[1], 3.4, 0, TAU); c.fill();
    }
    for (let i = 0; i < 9; i++) { const s = (t * 1.3 + H(i, 7)) % 1; if (t < 0.42) break; c.globalAlpha = f * bell(s, 0.2, 0.4); c.fillStyle = p.c3; c.strokeStyle = p.c2; c.lineWidth = 2; c.beginPath(); c.arc(e.B.x + (H(i, 9) - 0.5) * W * 2, e.gB - s * e.sB * 0.9, 3 + 3 * H(i, 4), 0, TAU); c.stroke(); c.fill(); }
  };
  // flowers standing round the foe lose their strength and hang their heads
  ARCH.c_wilt = (c, t, d, e, p) => {
    const f = 1 - seg(t, d - 0.18, d), n = 6;
    for (let i = 0; i < n; i++) {
      const sd = i < 3 ? -1 : 1, x0 = e.B.x + sd * (e.sB * 0.36 + (i % 3) * 27), y0 = e.gB + 6 + (i % 2) * 14, L = (92 - (i % 3) * 13) * eo(seg(t, i * 0.012, 0.16 + i * 0.012)), b = es(seg(t, 0.26 + H(i, 1) * 0.08, 0.62 + H(i, 1) * 0.08)), P = [[x0, y0]]; let x = x0, y = y0;
      for (let j = 1; j <= 14; j++) { const s = j / 14, a = -PI / 2 + sd * (0.12 + b * 3 * s * s) + sin(t * 4 + i) * 0.04; x += cos(a) * L / 14; y += sin(a) * L / 14 * (1 - b * 0.12); P.push([x, y]); }
      c.globalAlpha = f; const g = { c: b > 0.5 ? p.dry || '#a08a3c' : p.stem || '#7fae3a', c2: p.c2, c3: p.c3 }; ribbon(c, P, 6.5, p.c2, (s) => 1 - s * 0.4); ribbon(c, P, 3.6, g.c, (s) => 1 - s * 0.4);
      for (const [j, s] of [[4, 1], [7, -1]]) prop(c, 'leaf', P[j][0] + s * 11, P[j][1] - 5 + b * 14, 12, s > 0 ? mix(-0.6, 1.25, b) : mix(PI + 0.6, PI - 1.25, b), g);
      const q = P[14], z = P[12], a = atan2(q[1] - z[1], q[0] - z[0]); c.save(); c.translate(q[0], q[1]); c.rotate(a);
      for (let j = 0; j < 5; j++) { const v = mix((j - 2) * 0.62, (j - 2) * 0.26, b); c.save(); c.rotate(v); c.fillStyle = b > 0.5 ? p.dead || '#b98a6a' : p.fl || '#ff9f9a'; c.strokeStyle = p.c2; c.lineWidth = 2; ell(c, 12, 0, 12, mix(6.4, 4.4, b)); c.fill(); c.stroke(); c.restore(); } c.fillStyle = p.c3; c.strokeStyle = p.c2; c.beginPath(); c.arc(0, 0, 5.5, 0, TAU); c.fill(); c.stroke(); c.restore();
      if (b > 0.35) { const s = seg(t, 0.4 + i * 0.03, d); prop(c, 'petal', q[0] + sin(s * 9 + i) * 10, mix(q[1] + 6, y0 + 4, s), 6.5, s * 5 + i, { c4: p.dead || '#b98a6a', c5: p.c2 }, f); }
    }
  };
  // fine needles in dense gusts; they stay stuck for a moment
  ARCH.c_needles = (c, t, d, e, p) => {
    const w = p.waves || 5, m = p.per || 6, gap = p.gap || 0.085, fly = p.fly || 0.13;
    for (let i = 0; i < w * m; i++) {
      const wv = Math.floor(i / m), tt = t - wv * gap - H(i, 1) * 0.035; if (tt <= 0) continue; const k = tt / fly, y0 = e.M.y + (H(i, 2) - 0.5) * 110, x1 = e.B.x + (H(i, 3) - 0.5) * 66, y1 = e.B.y + (H(i, 4) - 0.5) * 82, x0 = e.M.x - e.dir * 10, a = atan2(y1 - y0, x1 - x0), L = 34 + 16 * H(i, 5);
      if (k < 1) { const x = mix(x0, x1, k), y = mix(y0, y1, k); c.lineCap = 'round'; c.strokeStyle = rgba(p.c3, 0.6); c.lineWidth = 2; c.beginPath(); c.moveTo(x - cos(a) * L * 2.4, y - sin(a) * L * 2.4); c.lineTo(x, y); c.stroke(); needle(c, x, y, L, 3.2, a, p, 1); }
      else { const q = tt - fly, z = 1 - seg(q, 0.16, 0.34); needle(c, x1 + cos(a) * 7, y1 + sin(a) * 7, L * 0.8, 3, a + sin(q * 70) * 0.12 * max(0, 1 - q * 7), p, z); if (i % m === 0 && q < 0.2) { spiky(c, x1, y1, 6, 6 + q * 40, 20 + q * 130, i, rgba(p.c3, 1 - q * 5), rgba(p.c2, 1 - q * 5), 2.5); } }
    }
  };
  // a flat coat of varnish runs down over the foe, then slides off and takes the shell with it
  ARCH.c_coat = (c, t, d, e, p) => {
    const x = e.B.x, top = e.gB - e.sB * 0.86, bot = e.gB + 4, W = e.sB * 0.44, u = es(seg(t, 0, 0.34)), v = ei(seg(t, 0.46, d)), f = 1 - seg(t, d - 0.16, d), n = 7, HH = bot - top;
    const shape = (grow, y0, y1) => { c.beginPath(); const w = W + grow; c.moveTo(x - w, y1); c.lineTo(x - w, y0 + W * 0.9); c.bezierCurveTo(x - w, y0 - grow, x + w, y0 - grow, x + w, y0 + W * 0.9); c.lineTo(x + w, y1); for (let i = 0; i < n; i++) { const a = x + w - i / n * 2 * w, b = x + w - (i + 1) / n * 2 * w, m = (a + b) / 2, l = (12 + 30 * H(i, 3)) * (0.35 + 0.65 * sin(PI * cl(u * 0.85 + 0.1))) + grow; c.bezierCurveTo(a, y1 + l * 1.35, b, y1 + l * 1.35, b, y1); if (i < n - 1) c.lineTo(b, y1 - 3); void m; } c.closePath(); };
    const y0 = top + v * HH * 0.8, y1 = min(bot - 6, top + W * 0.9 + (HH - W * 0.9) * u);
    c.globalAlpha = f; const pool = eo(seg(t, 0.26, d)); if (pool > 0) { c.fillStyle = p.c2; ell(c, x, bot + 4, W * (0.5 + 1.2 * pool) + 4, W * (0.12 + 0.24 * pool) + 4); c.fill(); c.fillStyle = p.c; ell(c, x, bot + 4, W * (0.5 + 1.2 * pool), W * (0.12 + 0.24 * pool)); c.fill(); }
    if (y0 < y1 - 4 - W * 0.4) { c.globalAlpha = f * 0.86; shape(4, y0, y1); c.fillStyle = p.c2; c.fill(); shape(0, y0, y1); c.fillStyle = p.c; c.fill(); c.save(); shape(0, y0, y1); c.clip(); for (let i = 0; i < 5; i++) { const xx = x + (i / 4 - 0.5) * W * 1.6; ribbon(c, [[xx, y0 - 20 + H(i, 1) * 40], [xx + 4, (y0 + y1) / 2], [xx, y0 + (y1 - y0) * (0.55 + 0.5 * H(i, 7))]], 7, rgba(p.cd || p.c2, 0.32)); } c.restore(); }
    if (t > 0.4) for (let i = 0; i < 8; i++) { const s = seg(t, 0.4 + i * 0.02, d), a = (i / 7 - 0.5) * 2; if (s <= 0) continue; prop(c, 'shard', x + a * (W + 40 * s), top + HH * (0.2 + 0.4 * H(i, 2)) + s * s * HH * 0.7, 12, i + s * 4, { c: p.sh || '#d8c9a8', c2: p.c2, c3: p.c3 }, f); }
  };
  // a barbed sting goes in, the line tightens, and it is torn back out
  ARCH.c_hook = (c, t, d, e, p) => {
    const hit = p.hit || 0.14, tug = p.tug || 0.34, S = e.S * 1.25, k = ei(seg(t, 0, hit)), pl = eo(seg(t, tug, tug + 0.13)), f = 1 - seg(t, tug + 0.12, d - 0.05);
    const sx = e.A.x, sy = e.A.y - e.sA * 0.25, tx = e.B.x + 10 * e.dir, ty = e.B.y, shake = t > hit && t < tug ? sin(t * 95) * 2.5 * seg(t, hit + 0.06, tug) : 0;
    const x = mix(mix(sx, tx, k), tx - 150 * e.dir, pl) - shake * e.dir, y = mix(mix(sy - 80 * sin(PI * k), ty, k), ty - 52, pl) + shake, slack = (1 - seg(t, hit, tug - 0.05)) * 60;
    c.globalAlpha = f; const P = []; for (let j = 0; j <= 20; j++) { const s = j / 20; P.push([mix(sx, x - 60 * e.dir, s), mix(sy, y - 4, s) + sin(PI * s) * slack]); }
    cord(c, P, 5, p, f, p.cl || p.c); for (let j = 2; j < 20; j += 3) { c.fillStyle = p.c2; c.beginPath(); c.arc(P[j][0], P[j][1], 6, 0, TAU); c.fill(); }
    c.save(); c.translate(x, y); c.scale(e.dir * S, S); c.rotate(mix(-0.5, 0.12, k) - pl * 0.5); c.lineJoin = 'round';
    c.beginPath(); c.moveTo(16, 4); c.quadraticCurveTo(-8, -26, -48, -14); c.lineTo(-54, 2); c.quadraticCurveTo(-30, -4, -20, 6); c.lineTo(-32, 26); c.quadraticCurveTo(-12, 22, -4, 10); c.closePath(); c.fillStyle = p.c; c.strokeStyle = p.c2; c.lineWidth = 4; c.stroke(); c.fill();
    poly(c, [[-22, -20], [-40, -40], [-38, -17]], p.c, p.c2, 3); c.fillStyle = p.c3; c.beginPath(); c.moveTo(12, 1); c.quadraticCurveTo(-8, -20, -34, -13); c.quadraticCurveTo(-10, -11, 12, 1); c.fill(); c.restore();
    if (t > tug) { const q = t - tug; for (let i = 0; i < 9; i++) { const s = seg(q, i * 0.006, 0.36), a = PI + (H(i, 2) - 0.5) * 1.5, r = 130 * eo(s) * (0.5 + 0.6 * H(i, 4)); if (s > 0) blot(c, tx + cos(a) * r * e.dir, ty + sin(a) * r + s * s * 70, (4 + 7 * H(i, 6)) * (1 - s * 0.6), i, rgba(p.cl || p.c, 1 - s), rgba(p.c2, 1 - s), 2); } if (q < 0.24) { c.globalAlpha = 1 - q / 0.24; ribbon(c, [[tx + 18 * e.dir, ty + 26], [tx - 6 * e.dir, ty - 6], [tx - 74 * e.dir * eo(q / 0.24), ty - 44]], 11, p.c2); ribbon(c, [[tx + 18 * e.dir, ty + 26], [tx - 6 * e.dir, ty - 6], [tx - 74 * e.dir * eo(q / 0.24), ty - 44]], 6, p.c3); } }
  };
  // the strength of the foe is wound off like thread into a jar beside the user, then warms the user
  ARCH.c_urn = (c, t, d, e, p) => {
    const x = e.A.x + e.dir * 118, g = mix(e.gA, e.gB, 0.1) + 8, R = 36, up = eo(seg(t, 0, 0.14)), f = 1 - seg(t, d - 0.15, d), my = g - R * 2.15, full = seg(t, 0.3, 0.72), shut = seg(t, 0.68, 0.76), sq = 1 + 0.07 * sin(t * 26) * full * (1 - shut);
    const end = 0.7; for (let i = 0; i < 16; i++) {
      const k = (t - 0.1 - i * 0.024) / 0.34; if (k <= 0 || t > end + 0.05) continue; if (k >= 1) continue;
      const pos = (s) => { const q = es(cl(s)), a = q * 9 + i * 2.1, r = mix(46, 10, q) * (1 - q * 0.3); return [mix(e.B.x, x, q) + cos(a) * r, mix(e.B.y, my - 4, q) - sin(PI * q) * 74 + sin(a) * r * 0.62]; };
      const P = []; for (let j = 0; j <= 9; j++) P.push(pos(k - 0.2 * (1 - j / 9))); ribbon(c, P, 7, rgba(p.c2, 0.75), (s) => s); ribbon(c, P, 4.4, i % 3 ? p.lt || p.c : p.c3, (s) => s); const q = P[9]; c.fillStyle = p.c3; c.beginPath(); c.arc(q[0], q[1], 4.5, 0, TAU); c.fill();
    }
    const w = seg(t, 0.12, 0.6); if (w > 0 && w < 1) for (let i = 0; i < 3; i++) { const s = (t * 2 + i / 3) % 1; c.strokeStyle = rgba(i % 2 ? p.c3 : p.c, 0.9 * sin(PI * s) * bell(w, 0.1, 0.2)); c.lineWidth = 4; ell(c, e.B.x, e.B.y, 64 * (1 - s) + 8, 50 * (1 - s) + 6, 0, t * 8 + i, t * 8 + i + 4.4); c.stroke(); }
    c.save(); c.globalAlpha = f * up; c.translate(x, g); c.scale(up * sq, up * (2 - sq)); glow(c, 0, -R, R * 2.3, p.c, 0.7 * full); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = p.jd || p.c2; c.lineWidth = 5;
    const jar = () => { c.beginPath(); c.moveTo(-R * 0.5, 0); c.bezierCurveTo(-R * 1.5, -R * 0.7, -R * 1.15, -R * 1.6, -R * 0.5, -R * 1.72); c.lineTo(-R * 0.56, -R * 2.05); c.lineTo(R * 0.56, -R * 2.05); c.lineTo(R * 0.5, -R * 1.72); c.bezierCurveTo(R * 1.15, -R * 1.6, R * 1.5, -R * 0.7, R * 0.5, 0); c.closePath(); };
    jar(); c.stroke(); c.fillStyle = p.jar || '#9a6a8c'; c.fill(); c.save(); jar(); c.clip(); c.fillStyle = rgba(p.lt || p.c, 0.95); c.beginPath(); c.moveTo(-R * 1.4, 4); for (let j = 0; j <= 12; j++) c.lineTo(-R * 1.4 + j / 12 * R * 2.8, -R * 1.45 * full + sin(j * 1.1 + t * 14) * 3); c.lineTo(R * 1.4, 4); c.fill(); c.fillStyle = p.jd || p.c2; c.fillRect(-R * 1.5, -R * 1.76, R * 3, 5); c.restore();
    c.fillStyle = p.jd || p.c2; ell(c, 0, -R * 2.05, R * 0.6, R * 0.16); c.fill(); if (shut > 0) { const ly = -R * 2.1 - 40 * (1 - shut); c.fillStyle = p.jar || '#9a6a8c'; ell(c, 0, ly, R * 0.7, R * 0.2); c.stroke(); c.fill(); c.beginPath(); c.arc(0, ly - R * 0.26, R * 0.16, 0, TAU); c.stroke(); c.fill(); } c.restore();
    if (t > 0.72) for (let i = 0; i < 9; i++) { const s = seg(t, 0.72 + i * 0.014, 0.98 + i * 0.014); if (s <= 0 || s >= 1) continue; prop(c, 'plus', mix(x, e.A.x, s) + sin(i * 2.4) * 30 * s, mix(g - R, e.A.y, s) - sin(PI * s) * 52 + cos(i * 2.4) * 26 * s, 9, 0, { c: p.c2, c3: p.lt || p.c }, f); }
  };
  // a warm mud pool swallows the lower half of the user; bubbles swell and burst
  ARCH.c_mud = (c, t, d, e, p) => {
    const x = e.A.x, g = e.gA + 6, W = e.sA * 0.82, u = eo(seg(t, 0, 0.25)), f = 1 - seg(t, d - 0.18, d), top = (s) => -(W * 0.3 * u) * sin(PI * s) * (1 + 0.16 * sin(s * 13 + t * 7)) - 5 * sin(s * 21 - t * 5);
    c.globalAlpha = f; c.fillStyle = p.c2; ell(c, x, g + 2, W * u + 5, W * 0.29 * u + 5); c.fill(); c.fillStyle = p.c; ell(c, x, g + 2, W * u, W * 0.29 * u); c.fill();
    const P = []; for (let j = 0; j <= 24; j++) { const s = j / 24; P.push([x + (s - 0.5) * 1.5 * W * u, g + top(s)]); } for (let j = 24; j >= 0; j--) { const s = j / 24; P.push([x + (s - 0.5) * 1.5 * W * u, g + W * 0.18 * sin(PI * s)]); } poly(c, P, p.c, null); cord(c, P.slice(0, 25), 3, p, f, p.c3);
    for (let i = 0; i < 3; i++) { c.strokeStyle = rgba(p.c2, 0.55 * f); c.lineWidth = 3; ell(c, x + (i - 1) * W * 0.36, g + 8 + (i % 2) * 8, W * 0.22, W * 0.05, 0, 0.2, 2.6); c.stroke(); }
    for (let i = 0; i < 9; i++) { const s = (t * 1.35 + H(i, 1)) % 1, bx = x + ((i * 0.618) % 1 - 0.5) * 1.75 * W, by = g + 4 + (H(i, 3) - 0.3) * W * 0.24, r = (8 + 12 * H(i, 5)) * u; if (s < 0.72) { const q = r * eo(s / 0.72); c.fillStyle = p.cb || p.c; c.strokeStyle = p.c2; c.lineWidth = 3; c.beginPath(); c.arc(bx, by, q, PI, TAU); c.quadraticCurveTo(bx, by + q * 0.5, bx - q, by); c.fill(); c.stroke(); } else { const q = (s - 0.72) / 0.28; c.globalAlpha = f * (1 - q); ticks(c, bx, by - r * 0.4, r * (0.7 + q * 0.4), r * (1 + q * 0.8), 8, 3.4, p.c3, 1, 0.2); c.globalAlpha = f; } }
    // the coat: gobs hop up and stick to the user
    for (let i = 0; i < 9; i++) { const s = seg(t, 0.16 + i * 0.03, 0.42 + i * 0.03); if (s <= 0) continue; const a = -PI * (i + 0.5) / 9, tx = x + cos(a) * e.sA * 0.33, ty = e.A.y + 12 + sin(a) * e.sA * 0.36, px = mix(x + cos(a) * W, tx, s), py = mix(g, ty, s) - sin(PI * s) * 42 + (s >= 1 ? seg(t, 0.6, d) * 20 : 0); blot(c, px, py, (8 + 5 * H(i, 2)) * (s < 1 ? 1 : 1.2), i, p.c, p.c2, 2.5); }
    for (let i = 0; i < 4; i++) { const Q = [], xx = x + (i - 1.5) * W * 0.42, s0 = seg(t, 0.2, 0.6); for (let j = 0; j <= 10; j++) { const s = j / 10; Q.push([xx + sin(s * 6 - t * 5 + i) * 9, g - W * 0.3 - s * 95 * s0]); } ribbon(c, Q, 5, rgba(p.c3, 0.5 * f)); }
    if (t > 0.35) for (let i = 0; i < 9; i++) { const s = ((t - 0.35) * 1.4 + H(i, 8)) % 1; prop(c, 'plus', x + (i / 8 - 0.5) * W * 1.5, g - 20 - s * e.sA * 0.95, 9, 0, { c: p.pd || '#4f7a1c', c3: p.pl || '#d8f07a' }, f * bell(s, 0.2, 0.3)); }
  };
  // glowing capped spores sink slowly over the whole field; those that touch the foe burst open
  ARCH.c_spores = (c, t, d, e, p) => {
    const n = p.n || 52, f = 1 - seg(t, d - 0.22, d);
    for (let i = 0; i < n; i++) {
      const onB = i % 3 === 0, x1 = onB ? e.B.x + (H(i, 2) - 0.5) * 120 : 40 + ((i * 0.618) % 1) * 880, y1 = onB ? e.B.y + (H(i, 4) - 0.6) * 70 : mix(e.gB, max(e.gA, e.gB), H(i, 4)) + 14, t0 = H(i, 6) * 0.34 - (onB ? 0.02 : 0.1), fall = 0.52, s = (t - t0) / fall, r = (7 + 6 * H(i, 8)) * (onB ? 1.15 : 0.95); if (s <= 0) continue;
      if (s < 1) { const x = x1 + sin(s * 7 + i) * 20 * (1 - s), y = mix(y1 - 400, y1, s * 0.45 + s * s * 0.55), a = sin(s * 7 + i + 1) * 0.35; glow(c, x, y, r * 3.4, p.c, 0.75 * f); c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = f * min(1, s * 6); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = p.c3; c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, r * 1.5); c.stroke(); c.fillStyle = p.c3; c.beginPath(); c.arc(0, r * 1.6, r * 0.38, 0, TAU); c.fill(); c.beginPath(); c.arc(0, 0, r, PI, TAU); c.quadraticCurveTo(0, r * 0.45, -r, 0); c.fillStyle = i % 2 ? p.c : p.c3; c.strokeStyle = p.c2; c.lineWidth = 2; c.fill(); c.stroke(); c.restore(); }
      else { const q = (s - 1) * fall / 0.34; if (q >= 1) continue; if (onB) { glow(c, x1, y1, 52, p.c, (1 - q) * f); for (let j = 0; j < 7; j++) { const a = j * TAU / 7 + i; puff(c, x1 + cos(a) * 36 * eo(q), y1 + sin(a) * 30 * eo(q), 11 * (1 - q * 0.4), j % 2 ? p.c : p.c3, (1 - q) * f); } } else { rim(c, x1, y1, 26 * eo(q), 8 * eo(q), 2.5, p, (1 - q) * f); glow(c, x1, y1, 22, p.c, 0.7 * (1 - q) * f); } }
    }
  };
  // two plates of armour, a narrow slit; one hair-thin line passes, nothing moves, then the slit bursts open
  ARCH.c_slit = (c, t, d, e, p) => {
    const x = e.B.x, y = e.B.y, R = 60 * e.S, on = eo(seg(t, 0, 0.12)), th = p.th || 0.2, h = p.hit || 0.46, q = t - h, op = eo(seg(q, 0, 0.3)), f = 1 - seg(t, d - 0.2, d), an = atan2(e.B.y - e.A.y, e.B.x - e.A.x);
    c.save(); c.translate(x, y); c.scale(e.dir, 1); c.rotate(-0.22); c.globalAlpha = f * on;
    for (const s of [-1, 1]) { c.save(); c.translate(0, s * (5 + (1 - on) * 40 + op * 34)); c.rotate(s * op * 0.3); c.scale(1, s); const P = [[-R, 4], [-R * 0.82, R * 0.55], [-R * 0.3, R * 0.86], [R * 0.3, R * 0.86], [R * 0.82, R * 0.55], [R, 4], [R, 0], [-R, 0]]; poly(c, P, rgba(p.pl || '#8a7aa4', 0.72), p.c2, 4); c.strokeStyle = rgba(p.c3, 0.8); c.lineWidth = 2.5; c.beginPath(); c.moveTo(-R * 0.72, R * 0.42); c.lineTo(R * 0.72, R * 0.42); c.stroke(); c.restore(); }
    c.restore();
    if (t > th) { const k = eo(seg(t, th, th + 0.05)), z = q < 0 ? 1 : 1 - seg(q, 0.05, 0.3), x0 = e.A.x - 20 * e.dir, L = hypot(e.B.x - x0, e.B.y - e.A.y) + 230, v = seg(t, th + 0.05, th + 0.2) * 0.35 + (q > 0 ? 0.4 * op : 0); c.lineCap = 'round'; const a0 = [x0 + cos(an) * L * v, e.A.y + sin(an) * L * v], a1 = [x0 + cos(an) * L * k, e.A.y + sin(an) * L * k]; for (const [w, cc, a] of [[9, p.c, 0.35], [5.5, p.c2, 0.9], [2.6, '#ffffff', 1]]) { c.strokeStyle = rgba(cc, a * z); c.lineWidth = w; c.beginPath(); c.moveTo(...a0); c.lineTo(...a1); c.stroke(); } if (k >= 1 && q < 0) needle(c, a1[0], a1[1], 54, 4.5, an, p, 1); }
    if (q > 0) { const a = 1 - ei(seg(q, 0, 0.36)), L = 190 * e.S * eo(seg(q, 0, 0.1)), w = 15 * a; if (a > 0) { glow(c, x, y, 120, p.c, a); for (const [m, cc] of [[1.7, p.c2], [1.15, p.c], [0.6, '#ffffff']]) { c.save(); c.translate(x, y); c.rotate(an); poly(c, [[-L * 0.7, 0], [0, -w * m], [L * 1.1, 0], [0, w * m]], rgba(cc, a)); poly(c, [[0, -L * 0.62], [w * m * 0.8, 0], [0, L * 0.62], [-w * m * 0.8, 0]], rgba(cc, a)); c.restore(); } for (let i = 0; i < 12; i++) { const s = eo(seg(q, 0, 0.42)), b = an + (H(i, 3) - 0.5) * 1.1, r = 190 * s * (0.4 + 0.7 * H(i, 5)); prop(c, 'shard', x + cos(b) * r, y + sin(b) * r + s * s * 30, 9, i + q * 9, { c: p.pl || '#8a7aa4', c2: p.c2, c3: p.c3 }, a); } } }
  };
  // needles gather in a wide circle, all aimed at one point, and go in together
  ARCH.c_converge = (c, t, d, e, p) => {
    const n = p.n || 34, h = p.hit || 0.52, x = e.B.x, y = e.B.y, R = 178, f = 1 - seg(t, d - 0.2, d), go = ei(seg(t, h - 0.1, h)), q = t - h;
    const dot = seg(t, 0.05, h); if (q < 0) { for (let i = 0; i < 3; i++) { const s = 1 - ((dot * 1.8 + i / 3) % 1); rim(c, x, y, 110 * s + 6, 92 * s + 5, 2.5, p, (1 - s) * 0.9); } c.fillStyle = p.c3; c.strokeStyle = p.c2; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 6 + 2 * sin(t * 40), 0, TAU); c.stroke(); c.fill(); }
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n + 0.05, ap = seg(t, (i * 0.618 % 1) * 0.26, (i * 0.618 % 1) * 0.26 + 0.09); if (ap <= 0) continue; const back = 18 * es(seg(t, h - 0.24, h - 0.1)), r = q < 0 ? mix(R + back + 40 * (1 - eo(ap)), 8, go) : 8 + 5 * (i % 3), L = i % 2 ? 78 : 58, ex = 1.12, rr = r, sh = q < 0 ? sin(t * 60 + i) * 1.6 * seg(t, 0.3, h - 0.1) : 0;
      const out = q > 0.2 ? eo(seg(q, 0.2, 0.5)) * 46 : 0, nx = x + cos(a) * (rr + sh + out) * ex, ny = y + sin(a) * (rr + sh + out) * 0.88, ang = atan2(y - ny, x - nx);
      if (go > 0 && q < 0) { c.strokeStyle = rgba(p.c3, 0.5); c.lineWidth = 3; c.beginPath(); c.moveTo(nx, ny); c.lineTo(nx + cos(a) * 130, ny + sin(a) * 110); c.stroke(); }
      needle(c, nx, ny, L * e.S, 4.6, ang, p, ap * (q > 0 ? 1 - seg(q, 0.24, 0.5) : 1));
    }
    if (q > 0) { const a = 1 - seg(q, 0, 0.3); if (a > 0) { glow(c, x, y, 190, p.c, a); spiky(c, x, y, 16, 22 + q * 70, 60 + q * 420, 0.1, rgba(p.c, a), rgba(p.c2, a), 5); spiky(c, x, y, 16, 12 + q * 40, 34 + q * 220, 0.1, rgba('#ffffff', a), null); } const g = seg(q, 0, 0.4); if (g < 1) rim(c, x, y, 230 * eo(g), 200 * eo(g), 9 * (1 - g) + 2, p, 1 - g); for (let i = 0; i < 12; i++) { const s = seg(q, 0.02, 0.55), b = i * TAU / 12 + 0.3; prop(c, 'shard', x + cos(b) * 170 * eo(s), y + sin(b) * 130 * eo(s) + s * s * 70, 14, i + s * 7, { c: p.pl || '#8a7aa4', c2: p.c2, c3: p.c3 }, 1 - s); } }
  };
  // the swamp stands up behind the foe, leans, and falls on it with its reeds and lily pads
  ARCH.c_deluge = (c, t, d, e, p) => {
    const h = p.hit || 0.6, bx = min(max(e.B.x + 158 * e.dir, 80), 880), by = e.gB + 26, q = t - h, f = 1 - seg(t, d - 0.24, d), up = eo(seg(t, 0, h * 0.62)), tip = ei(seg(t, h * 0.42, h)), sink = seg(q, 0.02, 0.34);
    c.globalAlpha = f; const pool = eo(seg(t, 0, 0.3)), wide = eo(seg(q, 0, 0.3)), cx = mix(bx, e.B.x, 0.35 + 0.5 * wide), pw = 120 * pool + 120 * wide; c.fillStyle = p.c2; ell(c, cx, by, pw + 6, pw * 0.2 + 6); c.fill(); c.fillStyle = p.c; ell(c, cx, by, pw, pw * 0.2); c.fill();
    if (sink < 1) {
      const L = 400 * up, bend = 0.25 + 2.75 * tip, N = 26, P = [[bx, by]]; let x = bx, y = by; for (let j = 1; j <= N; j++) { const s = j / N, a = -PI / 2 - bend * Math.pow(s, 1.25); x += cos(a) * L / N * e.dir; y += sin(a) * L / N; P.push([x, y + sink * 90 * s]); }
      c.globalAlpha = f * (1 - sink); const pr = (s) => (1.05 - 0.42 * s) * (1 - Math.pow(s, 7)) + 0.09 * sin(s * 17 - t * 14);
      ribbon(c, P, 82, p.c2, pr); ribbon(c, P, 73, p.c, pr); const sh = (o) => P.map((z, j) => { const b = P[min(N, j + 1)], a = P[max(0, j - 1)], m = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [z[0] - (b[1] - a[1]) / m * o * e.dir, z[1] + (b[0] - a[0]) / m * o * e.dir]; });
      for (const [o, w, cc, a] of [[-38, 13, p.c2, 0.4], [-8, 11, p.lt || p.c3, 0.5], [22, 9, p.c2, 0.35], [44, 8, p.lt || p.c3, 0.5]]) ribbon(c, sh(o).slice(0, N - 2), w, rgba(cc, a));
      for (let j = 0; j < 7; j++) { const i = 5 + j * 3, z = sh(((j * 0.618) % 1 - 0.5) * 96)[i], a = atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]); if (j % 2) { c.save(); c.translate(z[0], z[1]); c.rotate(a); c.fillStyle = p.pad || '#6f9a2c'; c.strokeStyle = p.c2; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 17, 0.35, TAU - 0.35); c.closePath(); c.stroke(); c.fill(); c.restore(); } else { cord(c, [[z[0], z[1]], [z[0] + cos(a - 0.5) * 34, z[1] + sin(a - 0.5) * 34]], 3.5, p, f, p.pad || '#6f9a2c'); } }
      const tipP = P[N - 1]; for (let i = 0; i < 16; i++) { const s = (t * 2.6 + H(i, 1)) % 1, z = P[N - 1 - (i % 9)]; blot(c, z[0] + (H(i, 2) - 0.5) * 90, z[1] + s * s * 90 - 10, (5 + 8 * H(i, 4)) * (1 - s * 0.5), i, p.c, p.c2, 2.5); } void tipP;
    }
    if (q > 0) { for (let i = 0; i < 26; i++) { const s = seg(q, H(i, 1) * 0.05, 0.5), a = -PI * (0.04 + 0.92 * H(i, 2)), r = 250 * eo(s) * (0.35 + 0.7 * H(i, 3)); if (s <= 0 || s >= 1) continue; c.globalAlpha = f * (1 - s * s); blot(c, e.B.x + cos(a) * r, e.gB - 10 + sin(a) * r * 0.95 + s * s * 150, (8 + 17 * H(i, 5)) * (1 - s * 0.45), i, i % 4 ? p.c : p.lt || p.c3, p.c2, 3); } c.globalAlpha = f; const s = seg(q, 0, 0.45); if (s < 1) for (const m of [1, 0.66]) rim(c, e.B.x, by - 6, 260 * eo(s) * m, 58 * eo(s) * m, 7 * (1 - s) + 2, p, 1 - s, p.lt || p.c3); for (let i = 0; i < 4; i++) { const z = eo(seg(q, 0.05, 0.4)); c.save(); c.translate(e.B.x + (i - 1.5) * 86 * z, by + (i % 2) * 16 - 4); c.scale(1, 0.36); c.fillStyle = p.pad || '#6f9a2c'; c.strokeStyle = p.c2; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 21, 0.4 + i, TAU - 0.3 + i); c.closePath(); c.stroke(); c.fill(); c.restore(); } }
  };

  // ---------------- chime ----------------
  // one tap on a hand bell, one thin ring, straight to the forehead
  ARCH.c_ting = (c, t, d, e, p) => {
    const hit = p.hit || 0.3, tap = 0.07, bx = e.M.x + 16 * e.dir, by = e.M.y - 56, k = seg(t, tap, hit), hx = e.B.x, hy = e.B.y - e.sB * 0.2, bf = min(seg(t, 0, 0.05), 1 - seg(t, hit, hit + 0.2));
    bellAt(c, bx, by, 21, t > tap ? 0.5 * e.dir * sin((t - tap) * 24) * Math.exp(-(t - tap) * 5) : -0.2 * e.dir, p, bf);
    if (k > 0 && k < 1) { const x = mix(bx, hx, k), y = mix(by + 22, hy, k), r = mix(14, 40, k), an = atan2(hy - by - 22, hx - bx); rim(c, x, y, r * 0.42, r, 3.5, p, 1, p.c3, 0, TAU, an); glow(c, x, y, r * 1.3, p.c, 0.4); }
    const q = t - hit; if (q > 0) { const s = seg(q, 0, 0.34), a = 1 - ei(s); rim(c, hx, hy, 12 + 66 * eo(s), 12 + 66 * eo(s), 3.5, p, a, p.c3); ticks(c, hx, hy, 26 + 60 * eo(s), 38 + 64 * eo(s), 8, 5.5, p.c2, a, 0.4); ticks(c, hx, hy, 26 + 60 * eo(s), 38 + 64 * eo(s), 8, 2.5, p.c, a, 0.4); if (s < 0.4) spiky(c, hx, hy, 4, 6, 26, 0, rgba('#ffffff', 1 - s * 2.5), rgba(p.c2, 1 - s * 2.5), 3); }
  };
  // four beats are marked on the ground; the runner leaves out the third and lands on the fourth too early
  ARCH.c_offbeat = (c, t, d, e, p) => {
    const f = 1 - seg(t, d - 0.18, d), run = p.run || 0.13, S = [0.14, 0.38, 0.62, 0.9], g = (s) => [mix(e.A.x, e.B.x, s), mix(e.gA, e.gB, s) + 6], k = seg(t, 0, run);
    const pos = (s) => { let h = 0; const N = [0, ...S.slice(0, 2), S[3]]; for (let i = 0; i < 3; i++) if (s >= N[i] && s <= N[i + 1]) h = sin(PI * (s - N[i]) / (N[i + 1] - N[i])) * (i === 2 ? 118 : 34); const q = g(s); return [q[0], q[1] - 34 - h]; };
    S.forEach((s, i) => { const [x, y] = g(s), skip = i === 2, on = skip ? 1 : seg(k, s - 0.05, s), late = i === 3; c.globalAlpha = f; c.lineCap = 'round'; if (skip) { c.setLineDash([7, 8]); c.strokeStyle = p.c2; c.lineWidth = 6; ell(c, x, y, 27, 9); c.stroke(); c.strokeStyle = p.c3; c.lineWidth = 2.6; c.stroke(); c.setLineDash([]); } else { c.fillStyle = p.c2; ell(c, x, y, 30, 11); c.fill(); c.fillStyle = on >= 1 ? p.c : p.c3; ell(c, x, y, 25, 8); c.fill(); if (on >= 1) { const s2 = seg(t, run * s, run * s + 0.3); rim(c, x, y, 30 + 46 * eo(s2) * (late ? 1.6 : 1), 11 + 16 * eo(s2) * (late ? 1.6 : 1), 3.5, p, (1 - s2) * f); } } });
    const v = seg(t, run + 0.06, run + 0.34), P = []; for (let j = 0; j <= 44; j++) { const s = mix(v * 0.9, max(v * 0.9, k * 0.9), j / 44); P.push(pos(s)); } c.globalAlpha = f; if (v < 1) { ribbon(c, P, 21, p.c2, (s) => 0.2 + 0.8 * s); ribbon(c, P, 15, p.c, (s) => 0.2 + 0.8 * s); ribbon(c, P, 5, p.c3, (s) => s); }
    // after-images: leaning crescents left along the leap
    for (let i = 0; i < 5; i++) { const s = 0.42 + i * 0.1; if (k * 0.9 < s) continue; const a = 1 - seg(t, run * s + 0.12 + i * 0.03, run * s + 0.36 + i * 0.03); if (a <= 0) continue; const [x, y] = pos(s); c.save(); c.translate(x, y); c.scale(e.dir, 1); c.rotate(-0.5 + i * 0.28); c.globalAlpha = 0.75 * a * f; for (const [w, cc] of [[15, p.c2], [9, i % 2 ? p.c3 : p.c]]) { c.strokeStyle = cc; c.lineWidth = w; ell(c, -26, 0, 30, 40, 0, -1.05, 1.05); c.stroke(); } c.restore(); }
  };
  // a small harp stands before the user; string after string snaps out a thin blade of sound
  ARCH.c_harp = (c, t, d, e, p) => {
    const n = p.n || 5, gap = p.gap || 0.095, fly = p.fly || 0.17, t0 = 0.08, x0 = e.M.x + 6 * e.dir, y0 = e.M.y + 56, h = 150, sx = (i) => x0 + (i - 1) * 15 * e.dir, st = (i) => y0 - h * (0.62 + 0.38 * sin(0.35 + i * 0.42)), f = min(seg(t, 0, 0.07), 1 - seg(t, t0 + n * gap + 0.08, t0 + n * gap + 0.26));
    if (f > 0) { c.save(); c.globalAlpha = f; const top = []; for (let i = -1.6; i <= n - 0.2; i += 0.4) top.push([sx(i), st(i) - 6]); cord(c, [[sx(-1.6), y0 + 8], ...top], 9, p, 1); cord(c, [[sx(-1.6), y0 + 8], [sx(n - 0.2), y0 - 4], top[top.length - 1]], 9, p, 1); for (let i = 0; i < n; i++) { const q = t - t0 - i * gap, am = q > 0 ? 10 * Math.exp(-q * 9) * sin(q * 120) : 0, a = st(i), b = y0, P = []; for (let j = 0; j <= 10; j++) P.push([sx(i) + am * sin(PI * j / 10), mix(a, b, j / 10)]); path(c, P); c.strokeStyle = p.c2; c.lineWidth = 4.5; c.stroke(); c.strokeStyle = q > 0 && q < 0.12 ? '#ffffff' : p.c3; c.lineWidth = 2.2; c.stroke(); } c.restore(); }
    for (let i = 0; i < n; i++) {
      const q = t - t0 - i * gap; if (q <= 0) continue; const k = q / fly, oy = [-30, 16, -8, 32, 0, -22][i % 6], x1 = e.B.x, y1 = e.B.y + oy, a = atan2(y1 - (y0 - h * 0.5), x1 - sx(i)), cc = i % 2 ? p.c4 || p.c : p.c;
      if (k < 1) { const x = mix(sx(i), x1, k), y = mix(y0 - h * 0.5, y1, k), r = mix(30, 44, k); c.save(); c.translate(x, y); c.rotate(a + (i % 2 ? 0.22 : -0.22)); for (let j = 2; j >= 0; j--) { const P = []; for (let m = 0; m <= 14; m++) { const b = mix(-1.15, 1.15, m / 14); P.push([cos(b) * r - r * 0.8 - j * 20, sin(b) * r * 1.15]); } const al = j ? 0.4 / j : 1; ribbon(c, P, j ? 4 : 9, rgba(p.c2, al)); ribbon(c, P, j ? 2 : 5.4, rgba(cc, al)); if (!j) ribbon(c, P, 2, '#ffffff'); } c.restore(); }
      else { const s = seg(q, fly, fly + 0.24), z = 1 - s; if (z > 0) { const b = i % 2 ? 1.05 : -1.05, L = 64 * eo(min(1, s * 3)), P = [[x1 - cos(b) * L * e.dir, y1 - sin(b) * L], [x1, y1], [x1 + cos(b) * L * e.dir, y1 + sin(b) * L]]; ribbon(c, P, 11 * z, rgba(p.c2, z)); ribbon(c, P, 7 * z, rgba(cc, z)); ribbon(c, P, 3 * z, rgba('#ffffff', z)); sparks(c, x1, y1, q - fly, 0.3, 6, 62, p, i); } }
    }
  };
  // quick hoof taps: a print, a flat ring and a spurt of sand for every beat, dancing round the foe
  ARCH.c_patter = (c, t, d, e, p) => {
    const n = p.n || 8, gap = p.gap || 0.066, t0 = p.t0 || 0.09, f = 1 - seg(t, d - 0.16, d);
    for (let i = 0; i < n; i++) {
      const q = t - t0 - i * gap; if (q <= 0) continue; const x = e.B.x + (i / (n - 1) - 0.5) * 210 * e.dir, y = e.gB + 14 + (i % 2 ? 17 : -5), u = eo(seg(q, 0, 0.05)), s = seg(q, 0, 0.26), big = i % 2 ? 1.2 : 0.95;
      c.globalAlpha = f * (1 - seg(q, 0.3, 0.5)); for (const m of [-1, 1]) { c.save(); c.translate(x + m * 7.5 * big, y); c.scale(big, 0.62 * big); c.rotate(m * 0.18); c.fillStyle = p.c2; c.beginPath(); c.moveTo(0, -15 * u); c.bezierCurveTo(m * 13, -12, m * 13, 11, m * 1, 14 * u); c.closePath(); c.fill(); c.restore(); }
      c.globalAlpha = 1; if (s < 1) { rim(c, x, y, 12 + 38 * eo(s), 4 + 11 * eo(s), 3, p, 1 - s, p.c3); for (let j = 0; j < 7; j++) { const a = -PI * (0.12 + 0.76 * j / 6), r0 = 14 + 42 * eo(s) * big, r1 = r0 + 20 * (1 - s); c.lineCap = 'round'; for (const [w, cc] of [[7.5, p.c2], [4, j % 2 ? p.c : p.c3]]) { c.strokeStyle = rgba(cc, 1 - s); c.lineWidth = w; c.beginPath(); c.moveTo(x + cos(a) * r0, y - 4 + sin(a) * r0 * 1.1); c.lineTo(x + cos(a) * r1, y - 4 + sin(a) * r1 * 1.1); c.stroke(); } } for (let j = 0; j < 3; j++) puff(c, x + (j - 1) * (12 + q * 90), y - 4 - q * 60, 10 + q * 46, p.sand || '#e9cf9c', 0.6 * (1 - s)); }
      if (i % 2) { const z = q < 0.18 ? 1 - q / 0.18 : 0; if (z > 0) spiky(c, e.B.x + (i - 4) * 11 * e.dir, e.B.y + (i % 4 === 1 ? -18 : 20), 7, 10 + q * 60, 26 + q * 150, i, rgba(p.c3, z), rgba(p.c2, z), 4); }
    }
  };
  // a drum head on edge is drawn back, bulges, and pushes one fat, dull pressure front into the chest of the foe
  ARCH.c_drum = (c, t, d, e, p) => {
    const bt = p.beat || 0.2, hit = p.hit || 0.4, x = e.M.x + 34 * e.dir, y = e.M.y - 6, R = 74, f = min(seg(t, 0, 0.08), 1 - seg(t, hit + 0.06, hit + 0.28)), q = t - bt, b = q < 0 ? -26 * es(seg(t, 0.05, bt)) : 62 * Math.exp(-q * 7) * cos(q * 26), dx = e.dir;
    if (f > 0) { c.save(); c.globalAlpha = f; c.translate(x, y); c.scale(dx, 1); c.lineJoin = 'round'; c.fillStyle = p.c2; c.beginPath(); c.ellipse(-34, 0, R * 0.26, R, 0, PI / 2, PI * 1.5); c.lineTo(0, -R); c.ellipse(0, 0, R * 0.26, R, 0, -PI / 2, PI / 2); c.closePath(); c.fill(); c.strokeStyle = p.c; c.lineWidth = 4; for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 2.5, z = (i + 0.5) / 4 - 0.5; c.beginPath(); c.moveTo(-32 - 14 * cos(a), sin(a) * R * 0.98); c.lineTo(-2 - 12 * cos(a), sin(a + z * 0.3) * R * 0.98); c.stroke(); }
      c.fillStyle = p.c3; c.strokeStyle = p.c2; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -R); c.bezierCurveTo(R * 0.24 + b * 1.35, -R * 0.62, R * 0.24 + b * 1.35, R * 0.62, 0, R); c.bezierCurveTo(-R * 0.34, R * 0.6, -R * 0.34, -R * 0.6, 0, -R); c.fill(); c.stroke(); c.strokeStyle = rgba(p.c, 0.9); c.lineWidth = 3.5; for (const m of [0.64, 0.32]) { ell(c, b * 0.62 * (1.2 - m), 0, R * 0.15 * m + abs(b) * 0.08, R * m); c.stroke(); } c.restore(); }
    if (q > 0 && t < hit + 0.02) { const k = seg(t, bt, hit), an = atan2(e.B.y - y, e.B.x - x); for (let i = 0; i < 3; i++) { const s = k - i * 0.13; if (s <= 0) continue; const xx = mix(x + 30 * dx, e.B.x, s), yy = mix(y, e.B.y, s), r = mix(62, 84, s); c.save(); c.translate(xx, yy); c.rotate(an); const P = []; for (let j = 0; j <= 16; j++) { const a = mix(-1, 1, j / 16); P.push([cos(a) * r - r, sin(a) * r]); } ribbon(c, P, 21 - i * 5, rgba(p.c2, 0.85 - i * 0.2)); ribbon(c, P, 14 - i * 4, rgba(p.c, 0.95 - i * 0.2)); c.restore(); } }
    const z = t - hit; if (z > 0) for (let i = 0; i < 3; i++) { const s = seg(z, i * 0.07, i * 0.07 + 0.32); if (s <= 0 || s >= 1) continue; rim(c, e.B.x, e.B.y, 20 + 84 * eo(s), 16 + 62 * eo(s), 15 * (1 - s) + 2, p, 1 - s, i ? p.c : p.c3); }
  };
  // a wobbling line and a wobbling pointer settle: the wave comes out even, the pointer stands in the middle
  ARCH.c_tune = (c, t, d, e, p) => {
    const x = e.A.x, y = e.A.y + 6, f = bell(t / d, 0.1, 0.2), st = p.set || 0.46, bad = 1 - es(seg(t, 0.08, st)), W = 178, P = []; const lift = seg(t, st, d);
    for (let j = 0; j <= 90; j++) { const s = j / 90, u = (s - 0.5) * 2, env = 1 - abs(u) ** 3, cln = sin(s * TAU * 3 - t * 10) * 24, no = (sin(s * 37 + t * 31) * 26 + sin(s * 71 - t * 47) * 15 + (H(j, Math.floor(t * 20)) - 0.5) * 34); P.push([x + u * W, y + env * mix(cln, no, bad)]); }
    if (lift > 0) { glow(c, x, y, 150, p.c, 0.6 * f); const g = eo(lift); rim(c, x, e.gA, 90 + 90 * g, 24 + 24 * g, 4, p, (1 - lift) * f); } cord(c, P, 6, p, f, bad > 0.35 ? p.c : p.c3);
    const dx = x, dy = e.A.y - e.sA * 0.42, R = 46, na = bad * sin(t * 26) * 1.05; c.save(); c.globalAlpha = f; c.lineCap = 'round'; c.beginPath(); c.moveTo(dx - R - 9, dy + 6); c.arc(dx, dy, R + 9, PI, TAU); c.closePath(); c.fillStyle = p.c2; c.fill(); c.beginPath(); c.moveTo(dx - R, dy); c.arc(dx, dy, R, PI, TAU); c.closePath(); c.fillStyle = p.c3; c.fill(); for (let i = -2; i <= 2; i++) { const a = -PI / 2 + i * 0.55; c.strokeStyle = i ? p.c2 : p.ok || '#d98a2c'; c.lineWidth = i ? 3 : 6; c.beginPath(); c.moveTo(dx + cos(a) * R * 0.76, dy + sin(a) * R * 0.76); c.lineTo(dx + cos(a) * R * 0.95, dy + sin(a) * R * 0.95); c.stroke(); } const a = -PI / 2 + na; c.strokeStyle = p.c2; c.lineWidth = 5; c.beginPath(); c.moveTo(dx, dy - 2); c.lineTo(dx + cos(a) * R * 0.82, dy + sin(a) * R * 0.82); c.stroke(); c.fillStyle = p.c2; c.beginPath(); c.arc(dx, dy - 1, 7, 0, TAU); c.fill(); if (lift > 0) ticks(c, dx, dy - R * 0.2, R + 18 + 14 * eo(lift), R + 30 + 20 * eo(lift), 12, 4.5, p.c, 1 - lift, 0.13); c.restore();
  };
  // a bent, kinked tune with broken notes
  ARCH.c_sour = (c, t, d, e, p) => {
    const f = bell(t / d, 0.08, 0.25), ext = eo(seg(t, 0, 0.34)), kink = (s, o) => { const j = s * 15, i = Math.floor(j), z = (v) => (H(v, 3) - 0.5) * 78 * min(1, v / 3) * (v % 2 ? 1 : -1) * 0.9; return mix(z(i), z(i + 1), j - i) + o * (9 + 9 * sin(s * 6 + o * 2)); }, pos = (s, o) => [mix(e.M.x, e.B.x, s), mix(e.M.y, e.B.y, s) + kink(s, o) + sin(t * 26 + s * 20) * 4];
    for (const o of [-1.4, 0, 1.4]) { const P = []; for (let j = 0; j <= 45; j++) P.push(pos(j / 45 * ext, o)); cord(c, P, o ? 2.6 : 4.5, p, f * (o ? 0.8 : 1), o ? p.c3 : p.c); }
    for (let i = 0; i < 8; i++) { const s = seg(t, i * 0.035, i * 0.035 + 0.36); if (s <= 0) continue; const m = s >= 1 ? t - i * 0.035 - 0.36 : 0, q = pos(s * (1 - (i % 4) * 0.12), 0), r = 14 + 7 * H(i, 2), x = q[0] + sin(i * 2.4) * 30 * min(1, m * 5), y = q[1] - 14 + m * m * 160; c.save(); c.translate(x, y); c.rotate(sin(t * 9 + i * 2) * 0.5 + (i % 2 ? 0.4 : -0.4)); c.globalAlpha = f; c.lineJoin = 'miter'; c.lineCap = 'butt';
      const st = () => { c.beginPath(); c.moveTo(r * 0.35, r * 0.6); c.lineTo(r * 0.5, -r * 0.3); c.lineTo(r * 0.1, -r * 0.55); c.lineTo(r * 0.4, -r * 1.5); c.lineTo(r * 1.15, -r * 0.95); c.lineTo(r * 0.8, -r * 0.6); }; c.strokeStyle = p.c2; c.lineWidth = 8; st(); c.stroke(); poly(c, [[-r * 0.75, r * 0.75], [-r * 0.35, r * 0.2], [r * 0.45, r * 0.3], [r * 0.6, r * 0.75], [r * 0.1, r * 1.2], [-r * 0.5, r * 1.1]], i % 2 ? p.c : p.c3, p.c2, 4.5); c.strokeStyle = i % 2 ? p.c : p.c3; c.lineWidth = 3.6; st(); c.stroke(); c.restore(); }
    if (t > 0.32) for (let i = 0; i < 2; i++) { const s = ((t - 0.32) * 1.9 + i * 0.5) % 1, P = [], R = 34 + 52 * s; for (let j = 0; j <= 22; j++) { const a = j / 22 * TAU, r = R * (1 + (j % 2 ? 0.17 : -0.1) * (0.6 + H(j % 22, i))); P.push([e.B.x + cos(a) * r, e.B.y + sin(a) * r * 0.86]); } cord(c, P, 3.5, p, f * (1 - s), i ? p.c3 : p.c); }
  };
  // everything that was moving stops in mid-air, and it is quiet
  ARCH.c_rest = (c, t, d, e, p) => {
    const st = p.stop || 0.24, x = e.A.x, y = e.A.y, f = 1 - seg(t, d - 0.22, d), tt = min(t, st), on = eo(seg(t, st, st + 0.22)), R = e.sA * 0.78, br = 1 + 0.03 * sin((t - st) * 5);
    if (on > 0) { puff(c, x, y, R * 1.5 * on * br, p.c3, 0.42 * f); glow(c, x, y, R * 1.5 * on, p.c3, 0.55 * f); rim(c, x, y, R * 1.12 * on, R * 1.12 * on, 3, p, 0.9 * f, p.c3); }
    for (let i = 0; i < 26; i++) { const a = i * 2.4 + tt * (i % 2 ? 15 : 11), r = R * (0.72 + 0.62 * H(i, 2)), px = x + cos(a) * r, py = y + sin(a) * r * 0.74, sink = t > st + 0.3 ? 9 * seg(t, st + 0.3, d) : 0; c.globalAlpha = f * min(1, t * 14); if (t < st) { c.strokeStyle = rgba(p.c, 0.8); c.lineWidth = 4; c.lineCap = 'round'; ell(c, x, y, r, r * 0.74, 0, a - 0.5, a); c.stroke(); } if (i % 4 === 0) prop(c, i % 8 ? 'note' : 'note2', px, py + sink, 13, 0, { c: p.c2 }); else { c.fillStyle = i % 3 ? p.c : p.c3; c.strokeStyle = p.c2; c.lineWidth = 2; c.beginPath(); c.arc(px, py + sink, 3.5 + 2.5 * H(i, 5), 0, TAU); c.stroke(); c.fill(); } }
    if (on > 0) { const s = 1.15 * (0.7 + 0.3 * on); c.save(); c.translate(x, y - e.sA * 0.66); c.scale(s, s); c.globalAlpha = on * f; c.lineJoin = c.lineCap = 'round'; const q = () => { c.beginPath(); c.moveTo(-8, -34); c.lineTo(11, -13); c.quadraticCurveTo(-6, -2, 10, 13); c.quadraticCurveTo(-18, 6, -4, 31); }; q(); c.strokeStyle = p.c2; c.lineWidth = 17; c.stroke(); c.strokeStyle = p.c3; c.lineWidth = 9; c.stroke(); c.restore(); }
    if (t > st + 0.12) for (let i = 0; i < 8; i++) { const s = seg(t, st + 0.12 + i * 0.03, d); prop(c, 'plus', x + (i / 7 - 0.5) * R * 1.5, e.gA - 8 - s * e.sA * 0.7, 9, 0, { c: p.c2, c3: p.c3 }, f * bell(s, 0.2, 0.3)); }
  };
  // the foe is rung like a bell: the bell shape swings and its outline spreads
  ARCH.c_toll = (c, t, d, e, p) => {
    const hit = p.hit || 0.13, r = 62 * e.S, x = e.B.x, y = e.B.y - r * 1.35, q = t - hit, f = min(seg(t, 0, 0.09), 1 - seg(t, d - 0.24, d)), sw = q > 0 ? 0.42 * e.dir * sin(q * 15) * Math.exp(-q * 3) : 0;
    if (q > 0) for (let i = 0; i < 3; i++) { const s = seg(q, i * 0.12, i * 0.12 + 0.44); if (s <= 0 || s >= 1) continue; const m = 1 + 1.15 * eo(s); c.save(); c.translate(x, e.B.y); c.scale(m, m); c.translate(0, -r * 1.05); bellPath(c, r); c.lineJoin = 'round'; for (const [w, cc] of [[13, p.c2], [7, i % 2 ? p.c3 : p.c]]) { c.strokeStyle = rgba(cc, 1 - s); c.lineWidth = w * (1 - s * 0.6) / m; c.stroke(); } c.restore(); }
    bellAt(c, x, y, r, -sw, p, f * (q > 0 ? 0.8 : 0.9));
    if (q > 0 && q < 0.2) { const z = 1 - q / 0.2, px = x - r * 0.75 * e.dir, py = e.B.y + 14; spiky(c, px, py, 9, 18 + q * 90, 44 + q * 210, 0.2, rgba(p.c3, z), rgba(p.c2, z), 5); }
  };
  // two waves run side by side out of step, fall into step, and the foe shakes with the doubled one
  ARCH.c_unison = (c, t, d, e, p) => {
    const lk = p.lock || 0.42, hit = p.hit || 0.5, f = 1 - seg(t, d - 0.2, d), u = es(seg(t, 0.12, lk)), ext = eo(seg(t, 0, 0.2)), q = t - hit, amp = mix(20, 34, u) * (q > 0 ? 1 + 0.5 * Math.exp(-q * 6) : 1), an = atan2(e.B.y - e.M.y, e.B.x - e.M.x), L = hypot(e.B.x - e.M.x, e.B.y - e.M.y);
    c.save(); c.translate(e.M.x, e.M.y); c.rotate(an); const wv = (k) => { const P = [], fr = mix(k ? 0.075 : 0.036, 0.05, u), ph = mix(k ? 2.4 : 0, 0, u), o = (k ? 1 : -1) * 36 * (1 - u); for (let j = 0; j <= 70; j++) { const s = j / 70 * ext, xx = (k ? 1 - s : s) * L; P.push([xx, o + sin(xx * fr - t * 24 + ph) * amp * min(1, s * 5 + (k ? 0.3 : 0))]); } return P; };
    if (u < 1) { cord(c, wv(1), 5, p, f, p.c4 || '#e8809c'); cord(c, wv(0), 5, p, f, p.c); } else { const P = wv(0); cord(c, P, 13, p, f, p.c); path(c, P); c.strokeStyle = rgba(p.c4 || '#e8809c', f); c.lineWidth = 7; c.stroke(); c.strokeStyle = rgba('#ffffff', f); c.lineWidth = 2.6; c.stroke(); } c.restore();
    const tone = seg(t, 0.05, 0.2) * f; if (q < 0) rim(c, e.B.x, e.B.y, 26 + 5 * sin(t * 40), 26 + 5 * sin(t * 40), 4, p, tone, p.c4 || '#e8809c');
    if (q > 0) { const z = 1 - seg(q, 0, d - hit), am = 24 * z; glow(c, e.B.x, e.B.y, 130, p.c, 0.8 * z); for (let i = 0; i < 6; i++) { const o = (i - 2.5) * 0.4, xx = e.B.x + sin(t * 90) * am * o + o * 74, h = e.sB * (0.56 - 0.09 * abs(i - 2.5)), P = []; for (let j = 0; j <= 16; j++) { const s = j / 16; P.push([xx + sin(s * 14 - t * 40) * 8 * z, e.B.y - h + s * 2 * h]); } cord(c, P, 4.5, p, z, i % 2 ? p.c3 : p.c4 || '#e8809c'); } const s = seg(q, 0, 0.38); if (s < 1) for (const m of [1, 0.72]) { const P = []; for (let j = 0; j <= 60; j++) { const a = j / 60 * TAU, r = 150 * eo(s) * m + sin(a * 12) * 9 * (1 - s); P.push([e.B.x + cos(a) * r, e.B.y + sin(a) * r * 0.9]); } cord(c, P, 6 * (1 - s) + 2, p, 1 - s, m < 1 ? p.c4 || '#e8809c' : p.c3); } }
  };
  // a rack of bells over the foe is struck from the smallest to the largest; every stroke lands
  ARCH.c_rack = (c, t, d, e, p) => {
    const n = 4, gap = p.gap || 0.155, t0 = p.t0 || 0.13, T = t0 + n * gap, f = min(seg(t, 0, 0.09), 1 - seg(t, d - 0.18, d)), top = max(34, e.B.y - 218), X = [-118, -64, 4, 98].map((v) => e.B.x + v * e.dir), R = [15, 21, 29, 41], dr = (1 - eo(seg(t, 0, 0.12))) * -60;
    c.save(); c.globalAlpha = f; c.translate(0, dr); for (const s of [-1, 1]) cord(c, [[e.B.x + s * 158, top - 4], [e.B.x + s * 168, e.gB + 8]], 8, p, 1, p.wood || '#c98a52'); cord(c, [[e.B.x - 176, top], [e.B.x + 176, top]], 11, p, 1, p.wood || '#c98a52');
    for (let i = 0; i < n; i++) { const q = t - t0 - i * gap, sw = q > 0 ? 0.5 * e.dir * sin(q * 17) * Math.exp(-q * 3.6) : 0; bellAt(c, X[i], top + 6, R[i], -sw, p, 1); } c.restore();
    for (let i = 0; i < n; i++) { const q = t - t0 - i * gap; if (q <= 0 || q > 0.36) continue; const s = q / 0.36, by = top + 6 + R[i] * 1.5, tx = e.B.x + [-20, 18, -10, 6][i] * e.dir, ty = e.B.y + [-14, 8, 20, 4][i], w = 1 + i * 0.42; rim(c, X[i], by, R[i] * (1 + 1.3 * eo(s)), R[i] * (1 + 1.3 * eo(s)), 4 + i, p, 1 - s, p.c3); const k = seg(q, 0, 0.07); for (const m of [-1, 0, 1]) { const x0 = mix(X[i], tx, 0.18) + m * 9 * w, a = [mix(x0, tx + m * 16 * w, seg(q, 0.03, 0.13)), mix(by, ty, seg(q, 0.03, 0.13))], b = [mix(x0, tx + m * 16 * w, k), mix(by, ty, k)]; if (q < 0.13) cord(c, [a, b], 3 + i, p, 1, m ? p.c : p.c3); } const z = q - 0.05; if (z > 0 && z < 0.24) { const g = 1 - z / 0.24; spiky(c, tx, ty, 8, (10 + z * 60) * w, (26 + z * 130) * w, i, rgba(p.c, g), rgba(p.c2, g), 4); spiky(c, tx, ty, 8, (6 + z * 30) * w, (14 + z * 70) * w, i, rgba('#ffffff', g), null); } }
    void T;
  };
  // a dune heaves up behind the foe with a growl, its crest breaks, and it buries everything
  ARCH.c_dune = (c, t, d, e, p) => {
    const h = p.hit || 0.5, g = e.gB + 40, up = eo(seg(t, 0, h * 0.6)), k = ei(seg(t, h * 0.55, h)), q = t - h, z = eo(seg(q, 0, 0.3)), f = 1 - seg(t, d - 0.24, d), dx = e.dir, cx = e.B.x + mix(96, -34, k) * dx, H0 = mix(mix(0, 236, up), 118, k) * (1 - 0.3 * z), WL = mix(150, 300, k) + 30 * z, WR = mix(220, 190, k), jit = t < h ? sin(t * 70) * 3 * up : 0;
    const body = (s, hh, fill, line) => { const N = 26, P = []; for (let j = 0; j <= N; j++) { const v = j / N; P.push([cx + jit - WL * s * (1 - v) * dx, g - hh * Math.pow(v, 1.9 - k * 1.1) + sin(v * 19 + t * 15) * 5 * k]); } for (let j = 1; j <= N; j++) { const v = j / N; P.push([cx + jit + WR * s * v * dx, g - hh * Math.pow(1 - v, 1.35)]); } poly(c, P, fill, line, 6); return P; };
    c.globalAlpha = f; if (up > 0.02) { body(1.1, H0 * 0.86, p.cd || '#b87a4a', p.c2); body(1, H0, p.c, p.c2); const P = []; for (let j = 0; j <= 20; j++) { const v = j / 20; P.push([cx + jit + (WR * v * 0.96) * dx, g - H0 * Math.pow(1 - v, 1.35)]); } P.push([cx + jit - WL * 0.12 * dx, g], [cx + jit + 18 * sin(5) * dx, g - H0 * 0.5]); poly(c, P, rgba(p.cd || '#b87a4a', 0.9)); for (let i = 0; i < 5; i++) { const Q = []; for (let j = 0; j <= 14; j++) { const v = j / 14, s = 0.25 + i * 0.13; Q.push([cx + jit - WL * (1 - s) * (0.95 - 0.75 * v) * dx, g - 6 - H0 * Math.pow(s, 1.5) * (0.25 + 0.75 * v) * 0.8 + sin(v * 8 + i - t * 12 * k) * 5]); } c.lineCap = 'round'; path(c, Q); c.strokeStyle = rgba(p.c2, 0.42); c.lineWidth = 4; c.stroke(); } }
    for (let i = 0; i < 34; i++) { const s = (t * 2.2 + H(i, 1)) % 1; if (t < h * 0.45 || q > 0.4) break; const x = cx + mix(20, -WL * 0.8, s * H(i, 2)) * dx, y = g - H0 * (1 - s * 0.9) - 30 * sin(PI * s) * H(i, 3); blot(c, x, y, (5 + 11 * H(i, 4)) * (1 - s * 0.4), i, i % 3 ? p.c : p.c3, p.c2, 2); }
    if (q > 0) { for (let i = 0; i < 16; i++) { const a = PI * i / 15, v = 260 * z, s = seg(q, 0, 0.55); puff(c, e.B.x + cos(a) * v, g - 14 - sin(a) * v * 0.3 - q * 40, 44 + 46 * z, i % 2 ? p.c3 : p.c, 0.75 * (1 - s) * f); } sparks(c, e.B.x, e.gB, q, 0.55, 26, 260, p, 3, true); }
    for (let i = 0; i < 3; i++) { const s = q > 0 ? seg(q, i * 0.1, i * 0.1 + 0.4) : -1; if (s > 0 && s < 1) rim(c, e.B.x, g - 16, 320 * eo(s), 78 * eo(s), 9 * (1 - s) + 2, p, (1 - s) * f, p.c3); }
  };
  // the sounds of the whole battle shrink to one point; a breath of silence; one ring as wide as the sky
  ARCH.c_finale = (c, t, d, e, p) => {
    const h = p.hit || 0.62, x = e.B.x, y = e.B.y, q = t - h, still = h - 0.16, rose = p.c4 || '#e8708c';
    if (q < 0) { const k = seg(t, 0, still); for (let i = 0; i < 5; i++) { const s = seg(k, i * 0.1, 0.6 + i * 0.1), r = 330 * (1 - es(s)); if (s < 1) rim(c, x, y, r + 4, r * 0.8 + 4, 3.5, p, min(1, s * 5) * 0.9, i % 2 ? rose : p.c3); } for (let i = 0; i < 20; i++) { const s = es(seg(k, H(i, 1) * 0.35, 0.6 + H(i, 1) * 0.4)), a = i * 2.4, r = 300 * (1 - s); if (s < 1) prop(c, i % 2 ? 'note' : 'note2', x + cos(a) * r, y + sin(a) * r * 0.75, 15 * (1 - s * 0.7), 0, { c: i % 3 ? p.c : rose }, min(1, k * 6)); } const z = seg(t, 0.12, still), b = t > still ? 1 : z; glow(c, x, y, 34 * b, p.c3, 1); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 7 * b, 0, TAU); c.fill(); return; }
    const s = seg(q, 0, d - h), a = 1 - ei(s), g = eo(s), R = 560 * g + 20; if (q < 0.14) { c.fillStyle = rgba(p.c3, 0.75 * (1 - q / 0.14)); c.fillRect(-30, -30, G.W + 60, G.H + 60); }
    glow(c, x, y, 300, p.c, 0.8 * a); c.lineCap = 'butt';
    for (const [m, w, cc] of [[1, 62, p.c2], [1, 50, p.c], [0.955, 20, p.c3], [0.86, 17, rose], [0.76, 6, p.c3]]) { c.strokeStyle = rgba(cc, a); c.lineWidth = w * (1 - 0.55 * s); ell(c, x, y, R * m, R * m * 0.86); c.stroke(); }
    // scallops along the inside of the ring, like an engraved rim
    for (let i = 0; i < 28; i++) { const b = i * TAU / 28 + s * 0.3, r = R * 0.62; c.save(); c.translate(x + cos(b) * r, y + sin(b) * r * 0.86); c.rotate(b); poly(c, [[R * 0.085, 0], [0, R * 0.03], [-R * 0.12, 0], [0, -R * 0.03]], rgba(i % 2 ? p.c3 : rose, a), rgba(p.c2, a * 0.8), 2.5); c.restore(); }
    const gr = 430 * g; rim(c, x, e.gB + 10, gr, gr * 0.2, 9 * (1 - s) + 2, p, a, p.c3); const z = seg(q, 0, 0.3); if (z < 1) { spiky(c, x, y, 12, 40 + 40 * z, 110 + 130 * z, 0.1, rgba(p.c, 1 - z), rgba(p.c2, 1 - z), 5); spiky(c, x, y, 12, 26 + 20 * z, 66 + 70 * z, 0.1, rgba('#ffffff', 1 - z), null); }
  };

  // ---------------- the table ----------------
  const SLIME = { c: '#a6d63a', c2: '#3f5f1a', c3: '#ecffae' }, PLUM = { c: '#8e4aa0', c2: '#3a1748', c3: '#e2b4ec', cb: '#6c2f82' }, HAZE = { c: '#e0b06a', c2: '#a8764a', c3: '#ffe9b8' };
  const MUD = { c: '#a8714e', c2: '#4a2a34', c3: '#e6bd8c', cb: '#bd8560' }, SWAMP = { c: '#75913a', c2: '#2f3c22', c3: '#d6ec84', lt: '#a9c94a', pad: '#4f7a3c' };
  const STING = { c: '#b4dc3c', c2: '#4a1e58', c3: '#f6ffd4' }, BRONZE = { c: '#dc9a4c', c2: '#6a2c40', c3: '#fff0cc' }, RING = { c: '#f2b45c', c2: '#7c3450', c3: '#fff6dc', c4: '#ee8ca4' };
  const SOUR = { c: '#b86aa4', c2: '#42204c', c3: '#dfe27a' }, DUNE = { c: '#e2ac68', c2: '#74384a', c3: '#ffe6b4', cd: '#c08250' };

  G.MoveFx.add({
    venom_drool: [0.8, 0.3, 0.1, 0, K.c_goo({ n: 7, ...SLIME })],
    venom_nibble: [0.7, 0.13, 0.15, 0, K.c_nibble({ ...STING })],
    venom_seep: [1.0, 0.62, 0, 0.12, K.c_seep({ ...PLUM })],
    venom_wilt: [1.0, 0.55, 0, 0.05, K.cloud({ n: 16, r: 46, a: 0.42, ns: 0, ...HAZE }), K.c_wilt({ c2: '#5a3a2a', c3: '#ffe9b8' })],
    venom_needles: [0.85, 0.16, 0.15, 0, K.c_needles({ ...STING })],
    venom_lacquer: [0.95, 0.45, 0.1, 0, K.volley({ d: 0.3, shape: 'none', n: 1, r: 1, fly: 0.16, arc: 60, spread: 0, trail: 0, c: '#d9a52e' }), K.c_coat({ at: 0.12, c: '#d9a52e', c2: '#5c2a3c', c3: '#ffe9a0' })],
    venom_barb: [0.8, 0.15, 0.4, 0, K.c_hook({ ...STING, cl: '#a45ab8' }), K.impact({ at: 0.13, r: 40, n: 7, life: 0.2, c2: '#4a1e58' }), K.ring({ at: 0.36, n: 1, r: 80, w: 6, life: 0.3, c: '#a45ab8', c2: '#4a1e58' })],
    venom_urn: [1.1, 0.4, 0.05, 0.18, K.c_urn({ lt: '#c8ea5a', c2: '#4a1e58', jar: '#a8688e', jd: '#4a2348' })],
    venom_mudbath: [1.0, 0.55, 0, 0, K.c_mud({ ...MUD })],
    venom_sporefall: [1.25, 0.62, 0.15, 0.42, K.c_spores({ c2: '#4f7a1c' })],
    venom_pierce: [1.0, 0.48, 0.65, 0.3, K.c_slit({ hit: 0.46, th: 0.2, ...STING })],
    venom_thousand: [1.2, 0.54, 0.95, 0.35, K.c_converge({ hit: 0.52, ...STING })],
    venom_deluge: [1.25, 0.62, 1, 0.25, K.c_deluge({ hit: 0.6, ...SWAMP })],

    chime_ting: [0.7, 0.3, 0.1, 0, K.c_ting({ hit: 0.3, ...RING })],
    chime_offbeat: [0.6, 0.13, 0.15, 0, K.c_offbeat({ run: 0.13, ...RING }), K.impact({ at: 0.12, r: 42, n: 6, life: 0.26, c2: '#7c3450' })],
    chime_pluck: [0.85, 0.25, 0.15, 0, K.c_harp({ ...RING })],
    chime_patter: [0.85, 0.16, 0.15, 0, K.c_patter({ ...RING })],
    chime_membrane: [0.85, 0.4, 0.35, 0, K.c_drum({ beat: 0.2, hit: 0.4, c: '#d06a5c', c2: '#5e2438', c3: '#f6dcb4' })],
    chime_tuneup: [0.95, 0.5, 0, 0.1, K.c_tune({ ...RING }), K.aura({ at: 0.46, d: 0.48, style: 'chevron', nc: 5, ...RING })],
    chime_sour: [0.95, 0.45, 0.08, 0.08, K.c_sour({ ...SOUR }), K.hex({ at: 0.4, d: 0.55, style: 'droop', ...SOUR })],
    chime_restmark: [1.05, 0.5, 0, 0.22, K.c_rest({ c: '#e8b070', c2: '#8a5868', c3: '#fff3da' })],
    chime_strike: [0.9, 0.14, 0.65, 0, K.c_toll({ hit: 0.13, ...BRONZE }), K.ring({ at: 0.14, mode: 'flat', n: 2, gap: 0.14, r: 150, w: 7, ...BRONZE })],
    chime_resonance: [1.0, 0.5, 0.55, 0.2, K.c_unison({ lock: 0.42, hit: 0.5, ...RING })],
    chime_carillon: [1.05, 0.18, 0.35, 0.1, K.c_rack({ ...BRONZE })],
    chime_dunefall: [1.2, 0.5, 1, 0.12, K.c_dune({ hit: 0.5, ...DUNE }), K.ring({ d: 0.45, on: 'B', n: 3, gap: 0.1, r: 170, w: 5, life: 0.26, ...DUNE })],
    chime_finale: [1.3, 0.62, 1, 0.6, K.c_finale({ hit: 0.62, ...RING })],
  });
})();
