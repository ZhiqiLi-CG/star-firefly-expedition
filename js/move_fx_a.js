// move effects pack a (frost, brawl) — rows are added with G.MoveFx.add
(() => {
  const { K, kit, ARCH } = window.G.MoveFx;
  const { TAU, cl, seg, mix, eo, ei, es, H, bell, rgba, glow, puff, ell, ribbon, poly, spiky, prop, sparks, zigzag, at } = kit;
  const { sin, cos, min, max, abs, PI, floor } = Math;

  // ---------------- small helpers ----------------
  const trace = (c, P) => { c.beginPath(); P.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); };
  // a line with a dark casing, so it stays readable on bright and dark scenes alike
  function cased(c, P, w, p, a, col) {
    c.lineCap = c.lineJoin = 'round'; trace(c, P);
    c.strokeStyle = rgba(p.c2, a); c.lineWidth = w + 5; c.stroke(); c.strokeStyle = rgba(col || p.c3, a); c.lineWidth = w; c.stroke();
  }
  // where a lunging attacker is at time t (contact moves: the body leaves its place and meets the foe at `hit`)
  function body(e, t, hit) {
    const u = (t + 0.18) / (hit + 0.18), v = (t - hit) / 0.38, k = 0.66 * es(cl((u - 0.42) / 0.58)) * (1 - es(cl((v - 0.1) / 0.67)));
    return [mix(e.A.x, e.B.x, k), mix(e.A.y, e.B.y, k) - 26 * sin(PI * k)];
  }
  function snowball(c, x, y, r, p, a) {
    c.save(); c.globalAlpha *= cl(a); c.fillStyle = p.c2; c.beginPath(); c.arc(x, y, r + 2.4, 0, TAU); c.fill();
    c.fillStyle = p.c; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = p.c3; c.beginPath(); c.arc(x - r * 0.18, y - r * 0.2, r * 0.76, 0, TAU); c.fill(); c.restore();
  }
  // frost fern: a stem with paired side twigs, grown to fraction g
  function fern(c, x, y, ang, len, g, p, a, w) {
    if (g <= 0.02) return; c.save(); c.translate(x, y); c.rotate(ang); c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(len * g, 0);
    for (let i = 1; i < 6; i++) { const s = i / 6.4, q = cl((g - s) * 3); if (q <= 0) continue; const l = len * 0.42 * (1 - s * 0.75) * q; for (const m of [-1, 1]) { c.moveTo(len * s, 0); c.lineTo(len * s + l * 0.62, m * l * 0.78); } }
    c.strokeStyle = rgba(p.c2, a); c.lineWidth = (w || 3) + 4; c.stroke(); c.strokeStyle = rgba(p.c3, a); c.lineWidth = w || 3; c.stroke(); c.restore();
  }
  function snowflake(c, x, y, r, rot, g, p, a, w) { for (let i = 0; i < 6; i++) fern(c, x, y, rot + i * PI / 3, r, g, p, a, w); }
  // low heap with a lumpy top, base centre at (x, y)
  function heap(c, x, y, w, h, p, a) {
    if (h < 1) return; const go = (g, col) => { c.fillStyle = rgba(col, a); c.beginPath(); c.moveTo(x - w - g, y + g); for (let i = 0; i <= 12; i++) { const s = i / 12, b = sin(PI * s); c.lineTo(x - w - g + (2 * w + 2 * g) * s, y - (h + g) * Math.pow(b, 0.7) * (0.9 + 0.12 * sin(i * 2.3))); } c.lineTo(x + w + g, y + g); c.closePath(); c.fill(); };
    go(3, p.c2); go(0, p.c); const o = x; x = o - w * 0.12; w *= 0.8; h *= 0.92; go(0, p.c3);
  }

  // ---------------- archetypes: frost ----------------
  // hard grains shaken off the body, thrown broadside, bouncing off the target
  ARCH.a_pelt = (c, t, d, e, p) => {
    const n = p.n || 26;
    for (let i = 0; i < n; i++) {
      const t0 = i / n * 0.2, tt = t - t0; if (tt <= 0) continue;
      const fly = 0.17 + 0.09 * H(i, 2), [bx, by] = body(e, t0, p.hit), x0 = bx + (H(i, 3) - 0.5) * e.sA * 0.5, y0 = by - H(i, 4) * e.sA * 0.35;
      const x1 = e.B.x + (H(i, 5) - 0.5) * 130, y1 = e.B.y - 36 + H(i, 6) * 72, r = (5 + 7.5 * H(i, 7)) * e.S, k = tt / fly;
      if (k < 1) { const y = mix(y0, y1, k) - sin(PI * k) * (40 + 70 * H(i, 8)); snowball(c, mix(x0, x1, k), y, r, p, 1); }
      else { const q = tt - fly, f = 1 - seg(q, 0.2, 0.4); if (f <= 0) continue; const vy = 120 + 160 * H(i, 9); snowball(c, x1 + (H(i, 10) - 0.62) * 330 * q * e.dir, min(e.gB + 14, y1 - vy * q + 900 * q * q), r * (0.75 + 0.25 * f), p, f); }
    }
  };
  // frost ferns creep out over the target's joints
  ARCH.a_rime = (c, t, d, e, p) => {
    const n = p.n || 8, o = at(e, p), f = 1 - seg(t, d - 0.18, d);
    for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.35, R = o.s * 0.2, g = eo(seg(t, i * 0.018, 0.2 + i * 0.018)); fern(c, o.x + cos(a) * R, o.y + sin(a) * R * 0.8, a + (i % 2 ? 0.35 : -0.35), o.s * (0.4 + 0.16 * H(i, 2)), g, p, f, 3); }
    snowflake(c, o.x, o.y, o.s * 0.24, 0.2, eo(seg(t, 0.08, 0.3)), p, f, 3);
  };
  // a thin track of ice is laid along the ground and a shadow glides down it
  ARCH.a_skate = (c, t, d, e, p) => {
    const x0 = e.A.x - 20 * e.dir, y0 = e.gA + 6, x1 = e.B.x + 95 * e.dir, y1 = e.gB + 8, u = eo(seg(t, 0, 0.1)), v = ei(seg(t, 0.22, d)), f = 1 - seg(t, d - 0.18, d);
    const pt = (s) => [mix(x0, x1, s), mix(y0, y1, s) + sin(s * PI) * 20], P = []; for (let j = 0; j <= 18; j++) P.push(pt(mix(v * 0.6, u, j / 18)));
    const pr = (s) => 0.35 + 0.65 * sin(PI * min(1, s * 1.1)); ribbon(c, P, 15, rgba(p.c2, f), pr); ribbon(c, P, 11, rgba(p.c3, f), pr);
    ribbon(c, P.map((q) => [q[0], q[1] + 4]), 2, rgba(p.c, f), pr); ribbon(c, P.map((q) => [q[0], q[1] - 4]), 1.6, rgba(p.c, f), pr);
    const s = eo(seg(t, 0.03, 0.16)); // the shadow, with after-images
    for (let i = 4; i >= 0; i--) { const q = pt(max(0, s - i * 0.09)), a = (1 - seg(t, 0.16, 0.3)) * (i ? 0.34 - i * 0.06 : 0.85); c.fillStyle = rgba('#17305f', a); ell(c, q[0], q[1] - 2, 46 - i * 4, 11 - i, 0); c.fill(); if (!i) { c.strokeStyle = rgba(p.c, a); c.lineWidth = 3; ell(c, q[0], q[1] - 26, 34, 30, 0, e.dir > 0 ? -1 : PI - 1, e.dir > 0 ? 1 : PI + 1); c.stroke(); } }
    for (let i = 0; i < 12; i++) { const q = seg(t, 0.08 + i * 0.006, 0.4 + i * 0.006); if (q > 0 && q < 1) prop(c, 'shard', e.B.x + e.dir * (20 + 120 * q * (0.4 + H(i, 1))), e.gB - 80 * H(i, 2) * eo(q) + 70 * q * q, 7 + 5 * H(i, 3), i + q * 5, p, 1.3 - q); }
  };
  // long ice quills sprung off the back one at a time; each stays stuck where it lands
  ARCH.a_quills = (c, t, d, e, p) => {
    const n = p.n || 5, gap = p.gap || 0.085, fly = 0.17, f = 1 - seg(t, d - 0.14, d), L = 27 * e.S;
    const quill = (x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); poly(c, [[L, 0], [-L * 0.7, -6.5], [-L, 0], [-L * 0.7, 6.5]], p.c, p.c2, 3); poly(c, [[L * 0.9, 0], [-L * 0.7, -5], [-L * 0.8, 0]], p.c3); c.restore(); };
    for (let i = 0; i < n; i++) {
      const t0 = i * gap, tt = t - t0; if (tt <= 0) continue; const k = tt / fly, [bx, by] = body(e, t0, p.hit), x0 = bx - 18 * e.dir, y0 = by - e.sA * 0.32;
      const x1 = e.B.x + ((i * 0.618 % 1) - 0.5) * 78, y1 = e.B.y + ((i * 0.382 % 1) - 0.4) * 62, up = 120 - i * 12, pos = (s) => [mix(x0, x1, s), mix(y0, y1, s) - sin(PI * s) * up], a = pos(min(k, 1)), b = pos(min(k, 1) - 0.06), an = Math.atan2(a[1] - b[1], a[0] - b[0]);
      if (k < 1) { const P = []; for (let j = 0; j <= 8; j++) P.push(pos(max(0, k - 0.4 * (1 - j / 8)))); ribbon(c, P, 7, rgba(p.c2, 0.4), (s) => s); ribbon(c, P, 4, rgba(p.c3, 0.95), (s) => s); quill(a[0], a[1], an); }
      else { const q = tt - fly; c.globalAlpha = f; quill(x1 - cos(an) * L * 0.55, y1 - sin(an) * L * 0.55, an + sin(q * 60) * 0.12 * (1 - seg(q, 0, 0.2))); c.globalAlpha = 1; if (q < 0.16) spiky(c, x1, y1, 7, 9 + q * 60, 22 + q * 190, i, rgba('#ffffff', 1 - q * 6), rgba(p.c2, 1 - q * 6), 3); sparks(c, x1, y1, q, 0.3, 6, 56, p, i); }
    }
  };
  // a paper lantern of cold light drifts out, then flares until nothing can be seen
  ARCH.a_lantern = (c, t, d, e, p) => {
    const on = p.on2 || 0.28, u = eo(seg(t, 0, 0.2)), f = 1 - seg(t, d - 0.2, d), x = mix(e.M.x, mix(e.A.x, e.B.x, 0.6), u), y = mix(e.M.y, e.B.y - 78, u) + sin(t * 5) * 4, g = seg(t, on, on + 0.1), s = 0.4 + 0.6 * u;
    if (g > 0) { // light: spokes everywhere, a broad cone on the target
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * 0.25, l = (i % 2 ? 190 : 300) * eo(g), w = 0.085; poly(c, [[x, y], [x + cos(a - w) * l, y + sin(a - w) * l], [x + cos(a + w) * l, y + sin(a + w) * l]], rgba(p.c3, 0.3 * f)); }
      const dx = e.B.x - x, dy = e.B.y - y, q = Math.hypot(dx, dy), nx = -dy / q, ny = dx / q, hw = e.sB * 0.62; poly(c, [[x + nx * 14, y + ny * 14], [e.B.x + nx * hw, e.B.y + ny * hw], [e.B.x - nx * hw, e.B.y - ny * hw], [x - nx * 14, y - ny * 14]], rgba(p.c3, 0.55 * f * g));
      puff(c, e.B.x, e.B.y, e.sB * 0.72 * eo(g), '#ffffff', 0.92 * f); glow(c, x, y, 130 * g, p.c, f);
      for (let i = 0; i < 5; i++) { const a = i * 1.3 + t, r = e.sB * 0.55; c.strokeStyle = rgba(p.c2, 0.75 * f * g); c.lineWidth = 3; ell(c, e.B.x + cos(a) * r, e.B.y + sin(a) * r * 0.7, 7 + 4 * sin(t * 9 + i), 7 + 4 * sin(t * 9 + i)); c.stroke(); }
    }
    c.save(); c.translate(x, y); c.rotate(sin(t * 7) * 0.09); c.scale(s, s); c.globalAlpha = f; c.lineJoin = 'round';
    cased(c, [[0, -34], [0, -50]], 3, p, 1); poly(c, [[-18, -34], [18, -34], [30, -4], [18, 28], [-18, 28], [-30, -4]], g > 0 ? '#ffffff' : p.c, p.c2, 4.5);
    c.strokeStyle = p.c2; c.lineWidth = 2.6; for (const k of [-1, 1]) { trace(c, [[k * 7, -34], [k * 11, -4], [k * 7, 28]]); c.stroke(); } poly(c, [[-21, -40], [21, -40], [21, -32], [-21, -32]], p.c2); poly(c, [[-21, 27], [21, 27], [21, 34], [-21, 34]], p.c2);
    snowflake(c, 0, -3, 15, 0.5, 1, { c2: p.c3, c3: p.c2 }, 1, 1.8); for (const k of [-8, 0, 8]) { trace(c, [[k, 34], [k + sin(t * 9 + k) * 3, 52]]); c.strokeStyle = p.c3; c.lineWidth = 3; c.stroke(); } c.restore();
  };
  // a tall sail of thin ice skims slantwise through the target and leaves a hairline cut
  ARCH.a_sail = (c, t, d, e, p) => {
    const k = seg(t, 0, 0.3), s = mix(0.12, 1, k), x = mix(e.B.x - 250 * e.dir, e.B.x + 210 * e.dir, s), y = mix(e.B.y - 60, e.B.y + 40, s), f = 1 - seg(t, 0.22, 0.32);
    if (f > 0) for (let g = 3; g >= 0; g--) { c.save(); c.translate(x - g * 26 * e.dir, y - g * 6); c.scale(e.dir * e.S, e.S); c.rotate(0.24); c.globalAlpha = f * (g ? 0.26 - g * 0.05 : 1);
      c.beginPath(); c.moveTo(34, -128); c.quadraticCurveTo(66, -20, 74, 62); c.quadraticCurveTo(10, 40, -82, 56); c.quadraticCurveTo(-8, -20, 34, -128); c.closePath(); c.fillStyle = rgba(g ? p.c : p.c3, g ? 1 : 0.86); c.fill(); if (!g) { c.strokeStyle = p.c2; c.lineWidth = 4.5; c.lineJoin = 'round'; c.stroke(); c.strokeStyle = p.c; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(34, -122); c.quadraticCurveTo(10 + i * 16, -20, -52 + i * 34, 52 - i * 2); c.stroke(); } } c.restore(); }
    const q = t - 0.13; if (q > 0) { const a = 1 - seg(q, 0.24, 0.42), L = 165 * e.S * eo(seg(q, 0, 0.09)), an = 0.32, P = []; for (let j = 0; j <= 10; j++) { const z = (j / 5 - 1) * L; P.push([e.B.x + cos(an) * z * e.dir, e.B.y + sin(an) * z]); }
      ribbon(c, P, 10, rgba(p.c2, a)); ribbon(c, P, 6, rgba('#ffffff', a)); const r = 46 * sin(PI * seg(q, 0.05, 0.3)); if (r > 1) { spiky(c, e.B.x, e.B.y, 4, r * 0.2, r * 1.5, 0, p.c3, p.c2, 3.5); } sparks(c, e.B.x, e.B.y, q, 0.4, 14, 125, p, 7); }
  };
  // blocks of packed snow slide together into a curved rampart before the user
  ARCH.a_rampart = (c, t, d, e, p) => {
    const R = e.sA * 0.74, cols = 8, rows = 3, f = 1 - seg(t, d - 0.2, d), bw = R * 0.36, bh = e.sA * 0.17;
    for (let i = 0; i < 14; i++) { const q = seg(t, i * 0.012, 0.3 + i * 0.012); if (q >= 1) continue; const a = i / 14 * TAU, r = R * mix(2.2, 0.95, eo(q)); puff(c, e.A.x + cos(a) * r, e.gA + 6 + sin(a) * r * 0.3, 24, p.c3, 0.9 * sin(PI * q)); }
    const B = []; for (let i = 0; i < cols; i++) B.push(PI * (0.02 + 0.96 * i / (cols - 1))); B.sort((a, b) => sin(a) - sin(b)); const press = 1 - 0.13 * sin(PI * seg(t, 0.4, 0.54));
    for (const a of B) for (let r = 0; r < rows; r++) {
      const id = Math.round(a * 10) + r * 7, u = eo(seg(t, 0.03 + r * 0.08 + 0.05 * H(id, 1), 0.2 + r * 0.08 + 0.05 * H(id, 1))); if (u <= 0) continue;
      const rr = R * mix(1.9, 1, u), x = e.A.x + cos(a) * rr + (r % 2 ? bw * 0.18 : -bw * 0.1), y = e.gA + 10 + sin(a) * rr * 0.3 - r * bh * 0.92 * press - (1 - u) * 46, w = bw * (0.42 + 0.14 * sin(a)), h = bh * press;
      c.globalAlpha = f * u; c.beginPath(); c.roundRect(x - w, y - h, w * 2, h, 7); c.fillStyle = p.c; c.fill(); c.strokeStyle = p.c2; c.lineWidth = 4; c.stroke(); c.beginPath(); c.roundRect(x - w + 2, y - h + 2, w * 2 - 4, h * 0.56, 6); c.fillStyle = p.c3; c.fill();
    }
    c.globalAlpha = 1; const q = seg(t, 0.44, 0.72); if (q > 0 && q < 1) { c.strokeStyle = rgba(p.c3, 1 - q); c.lineWidth = 7 * (1 - q) + 1; ell(c, e.A.x, e.gA + 10, R * (1.05 + 0.7 * q), R * 0.32 * (1 + 0.7 * q)); c.stroke(); }
  };
  // big slow flakes; the waveform of every sound sinks to a flat line; snow covers the target
  ARCH.a_hush = (c, t, d, e, p) => {
    const f = bell(t / d, 0.08, 0.2), k = t / d;
    heap(c, e.B.x, e.gB + 12, e.sB * 0.62, e.sB * 0.42 * eo(seg(t, 0.25, 0.75)), p, 0.93 * f);
    for (let i = 0; i < 3; i++) { const y = e.B.y - e.sB * 0.62 - i * 21, am = (15 - i * 2) * (1 - es(seg(t, 0.05, 0.5))), w = 88 * (1 - 0.85 * es(seg(t, 0.5, d))), P = []; for (let j = 0; j <= 34; j++) { const s = j / 17 - 1; P.push([e.B.x + s * w, y + sin(j * 1.15 + i * 2 + t * 26) * am * (1 - s * s)]); } cased(c, P, 3.4, p, f); }
    for (let i = 0; i < 15; i++) { const s = H(i, 1) * 0.55 + k * (0.55 + 0.25 * H(i, 4)), x = e.B.x + ((i * 0.618 % 1) - 0.5) * 300 + sin(t * 2.4 + i) * 14, y = mix(e.B.y - 215, e.gB + 12, min(1, s)), r = 10 + 9 * H(i, 3); snowflake(c, x, y, r, t * 0.7 + i, 1, p, f * min(1, (1.02 - s) * 7) * min(1, s * 9), 2.2); }
  };
  // a double handful of snow above the user melts into it, drop by drop
  ARCH.a_melt = (c, t, d, e, p) => {
    const k = t / d, f = bell(k, 0.12, 0.18), y = e.A.y - e.sA * 0.62, m = 1 - 0.75 * es(seg(t, 0.15, d * 0.9));
    for (let i = 0; i < 12; i++) { const q = (t * 2 + H(i, 1)) % 1; prop(c, 'drop', e.A.x + (H(i, 2) - 0.5) * 86 * m, mix(y + 8, e.A.y + 34, q * q), 8 + 4 * H(i, 3), PI / 2, p, f * seg(t, 0.12, 0.25) * min(1, (1 - q) * 4)); }
    glow(c, e.A.x, y, 74, '#ffb070', 0.75 * f); heap(c, e.A.x, y + 12, 60 * (0.55 + 0.45 * m), 48 * m, p, f);
  };
  // six ice plates bounce one ray between them, then fire it inward together
  ARCH.a_facet = (c, t, d, e, p) => {
    const R = 122 * e.S, go = p.fire || 0.46, f = 1 - seg(t, d - 0.18, d), v = (i) => { const a = -PI / 2 + i * PI / 3 + 0.26; return [e.B.x + cos(a) * R, e.B.y + sin(a) * R * 0.82]; }, ord = [0, 3, 1, 4, 2, 5, 0, 2, 4, 1, 3, 5];
    const ray = (a, b, s0, s1, w, al) => cased(c, [[mix(a[0], b[0], s0), mix(a[1], b[1], s0)], [mix(a[0], b[0], s1), mix(a[1], b[1], s1)]], w, p, al, '#ffffff');
    if (t > 0.08 && t < 0.17) ray([e.M.x, e.M.y], v(5), 0, seg(t, 0.08, 0.13), 4, 1);
    const hop = 0.026; if (t < go + 0.05) for (let i = 0; i < ord.length - 1; i++) { const q = t - 0.13 - i * hop; if (q > 0) ray(v(ord[i]), v(ord[i + 1]), 0, seg(q, 0, hop), 3, 1 - seg(t, go, go + 0.05)); }
    const q = seg(t, go, go + 0.06); if (q > 0) { const a = 1 - seg(t, go + 0.16, go + 0.36); if (a > 0) { for (let i = 0; i < 6; i++) ray(v(i), [e.B.x, e.B.y], 0, q, 15 * a, a); if (q >= 1) { glow(c, e.B.x, e.B.y, 130, p.c, a); spiky(c, e.B.x, e.B.y, 6, 34, 86 * e.S * (0.7 + 0.5 * seg(t, go, go + 0.3)), PI / 6, rgba('#ffffff', a), rgba(p.c2, a), 5); } } }
    for (let i = 0; i < 6; i++) { const [x, y] = v(i), s = eo(seg(t, i * 0.015, 0.13 + i * 0.015)), out = seg(t, go + 0.1, d) * 46, r = 25 * e.S * s, a = Math.atan2(y - e.B.y, x - e.B.x), X = x + cos(a) * out, Y = y + sin(a) * out, P = []; for (let j = 0; j < 6; j++) P.push([X + cos(j * PI / 3 + t * 0.8) * r, Y + sin(j * PI / 3 + t * 0.8) * r]); c.globalAlpha = f * s; poly(c, P, p.c, p.c2, 4); poly(c, [P[3], P[4], P[5], [X, Y]], p.c3); poly(c, [P[0], P[1], [X, Y]], rgba(p.c2, 0.5)); c.globalAlpha = 1; }
  };
  // the ground splits open from the user to the target's feet, slabs heave up along it
  ARCH.a_rift = (c, t, d, e, p) => {
    const N = 16, u = seg(t, 0, p.run || 0.26), f = 1 - seg(t, d - 0.2, d), X = (s) => mix(e.A.x + 55 * e.dir, e.B.x + 85 * e.dir, s), Y = (s) => mix(e.gA + 10, e.gB + 16, s), up = [], dn = [], ui = [], di = [];
    c.globalAlpha = f; const slab = (s, side, h, w, id) => { const g = eo(seg(t, s * (p.run || 0.26), s * (p.run || 0.26) + 0.13)); if (g <= 0) return; const x = X(s), y = Y(s) + side * 15 * s, l = (H(id, 4) - 0.35) * 0.8 * h * e.dir; poly(c, [[x - w, y], [x - w * 0.5 + l, y - h * g], [x + w * 0.7 + l, y - h * 0.72 * g], [x + w, y]], p.c, p.c2, 4); poly(c, [[x - w * 0.86, y - 2], [x - w * 0.45 + l, y - h * 0.94 * g], [x + w * 0.05 + l, y - h * 0.8 * g], [x, y - 2]], p.c3); };
    for (let i = 0; i < 10; i++) { const s = 0.08 + i * 0.1; slab(s, -1, (24 + 78 * s * s + 16 * H(i, 2)) * e.S, 14 + 12 * s, i); }
    for (let j = 0; j <= N; j++) { const s = j / N * u, w = (6 + 25 * s) * min(1, (u - s) * 6 + 0.02) * (0.75 + 0.5 * H(j, 3)), z = (j % 2 ? 9 : -9) * (0.4 + s); up.push([X(s) + z, Y(s) - w * 0.7 + z * 0.3]); dn.unshift([X(s) + z, Y(s) + w + z * 0.3]); ui.push([X(s) + z, Y(s) + w * 0.1 + z * 0.3]); di.unshift([X(s) + z, Y(s) + w * 0.72 + z * 0.3]); }
    if (u > 0.03) { poly(c, up.concat(dn), '#0c2350', p.c3, 5); poly(c, ui.concat(di), '#2a78c0'); }
    for (let i = 0; i < 7; i++) { const s = 0.2 + i * 0.13; slab(s, 1.7, (12 + 34 * s) * e.S, 11 + 8 * s, i + 20); }
    c.globalAlpha = 1;
  };
  // a whole winter: sheets of driven snow, the target drifted under, one vast crystal at the end
  ARCH.a_blizzard = (c, t, d, e, p) => {
    const G = window.G, f = bell(t / d, 0.1, 0.18), hit = p.hit;
    for (let i = 0; i < 70; i++) { const z = 0.4 + 0.9 * H(i, 1), s = (H(i, 2) + t * (1.5 + z)) % 1.25 - 0.12, x = e.dir > 0 ? s * G.W : G.W - s * G.W, y = H(i, 3) * G.H * 0.86 - 60 + s * 110, L = (70 + 110 * z); ribbon(c, [[x - L * e.dir, y - L * 0.17], [x - L * 0.4 * e.dir, y - L * 0.08], [x, y]], 2.4 + 4.5 * z, rgba(i % 3 ? p.c3 : p.c, (0.4 + 0.4 * z) * f), (q) => q); }
    for (let i = 0; i < 30; i++) { const s = (H(i, 12) + t * 1.9) % 1.2 - 0.1, x = e.dir > 0 ? s * G.W : G.W - s * G.W, y = H(i, 13) * G.H * 0.85 - 40 + s * 100; if (i % 4) snowball(c, x, y, 4 + 7 * H(i, 14), p, f); else snowflake(c, x, y, 17, t * 5 + i, 1, p, f, 2.4); }
    for (let i = 0; i < 9; i++) { const q = seg(t, 0.1 + i * 0.03, hit + i * 0.02), s = es(q); if (q > 0) puff(c, mix(-80, e.B.x + (i - 4) * 28, s) * (e.dir > 0 ? 1 : 0) + (e.dir > 0 ? 0 : mix(G.W + 80, e.B.x + (i - 4) * 28, s)), mix(e.gA, e.gB - 24 - 30 * H(i, 5), s), 40 + 40 * s, i % 2 ? p.c3 : p.c, 0.85 * f); }
    heap(c, e.B.x, e.gB + 20, 150 * e.S, 86 * eo(seg(t, hit - 0.16, hit + 0.14)), p, 0.95 * f);
    const g = seg(t, hit - 0.06, hit + 0.12); if (g > 0) { const a = 1 - seg(t, hit + 0.34, d), r = 168 * eo(g) + 40 * seg(t, hit, d); glow(c, e.B.x, e.B.y, 190, p.c, a); snowflake(c, e.B.x, e.B.y, r, 0.26, 1, p, a, 8); spiky(c, e.B.x, e.B.y, 6, 26, 52, 0.26, rgba('#ffffff', a), rgba(p.c2, a), 4); }
  };
  // a sky-high ice column is raised, tips, and falls its whole length across the target
  ARCH.a_topple = (c, t, d, e, p) => {
    const hit = p.hit, Hh = 318, W = 36, px = e.B.x - 200 * e.dir, py = e.gB + 30, r = eo(seg(t, 0, 0.17)), an = Math.pow(seg(t, 0.15, hit), 2.3) * 1.49, q = t - hit, f = 1 - seg(q, 0.3, d - hit), n = 5;
    c.save(); c.translate(px, py); c.scale(e.dir, 1); c.fillStyle = rgba('#17305f', 0.4 * f); ell(c, 20 + sin(an) * 140, 6, 60 + sin(an) * 150, 15); c.fill(); c.rotate(an); c.globalAlpha = f;
    for (let i = 0; i < n; i++) { // stacked drums of the column; they jump apart on landing
      const h = Hh / n, y0 = -h * i * r, g = q > 0 ? eo(seg(q, 0, 0.3)) : 0, w = W * (1 - i * 0.035) * (0.5 + 0.5 * r), j = (k) => (k % 2 ? 9 : -5); c.save(); c.translate(-abs(sin(min(1, q > 0 ? q / 0.26 : 0) * PI)) * (12 + 16 * H(i, 3)), y0 - g * (i - 1) * 9); c.rotate(g * (H(i, 5) - 0.5) * 0.34);
      const T = i === n - 1 ? [[w * 0.7, -h * r], [w * 0.2, -h * r - 26 * r], [-w * 0.3, -h * r - 8], [-w, -h * r - 18 * r]] : [[w, -h * r + j(i)], [w * 0.3, -h * r - j(i)], [-w * 0.3, -h * r + j(i)], [-w, -h * r - j(i)]], Bm = i ? [[-w, j(i - 1) * -1], [-w * 0.3, j(i - 1)], [w * 0.3, -j(i - 1)], [w, j(i - 1)]] : [[-w * 1.25, 4], [w * 1.25, 4]];
      poly(c, T.concat(Bm), p.c, p.c2, 5); poly(c, [[-w + 3, -4], [-w * 0.42, -4], [-w * 0.42, -h * r + 3], [-w + 3, -h * r]], p.c3); poly(c, [[w - 3, -4], [w * 0.5, -4], [w * 0.5, -h * r + 3], [w - 3, -h * r]], rgba(p.c2, 0.45)); c.restore(); }
    c.restore(); c.globalAlpha = 1;
    for (let i = 0; i < 8; i++) { const z = seg(t, 0, 0.3); if (z < 1) puff(c, px + (i - 3.5) * 22, py - 6 - z * 12, 26, p.c3, 0.8 * (1 - z)); }
    if (q > 0) { for (let i = 0; i < 13; i++) { const z = seg(q, 0, 0.5), x = px + e.dir * (30 + i * 27); puff(c, x, py - 8 - eo(z) * (30 + 50 * H(i, 1)), 30 + 34 * z, i % 3 ? p.c3 : p.c, 0.85 * (1 - z)); }
      for (let i = 0; i < 16; i++) { const z = seg(q, 0, 0.55); if (z < 1) prop(c, 'shard', px + e.dir * (60 + 290 * H(i, 2)) + (H(i, 3) - 0.5) * 160 * z, py - 20 - 190 * H(i, 4) * eo(z) + 170 * z * z, 11 + 11 * H(i, 6), i + z * 7, p, 1.5 - z * 1.3); }
      if (q < 0.2) spiky(c, e.B.x, e.B.y + 14, 12, 46, 130 * (0.7 + q * 2.4), 0.2, rgba('#ffffff', 1 - q * 5), rgba(p.c2, 1 - q * 5), 5, 0.25); }
  };

  // ---------------- archetypes: brawl ----------------
  // a light touch: one straight feeler line, a tap, and measuring marks closing round the foe
  ARCH.a_probe = (c, t, d, e, p) => {
    const f = 1 - seg(t, d - 0.16, d), hx = e.B.x - 20 * e.dir, u = eo(seg(t, 0.02, p.hit)), v = ei(seg(t, p.hit, p.hit + 0.16));
    if (v < 1) { const x0 = e.A.x + 40 * e.dir, P = []; for (let j = 0; j <= 8; j++) { const s = mix(v, u, j / 8); P.push([mix(x0, hx, s), mix(e.A.y, e.B.y, s)]); } ribbon(c, P, 9, p.c2, (s) => s); ribbon(c, P, 5, p.c3, (s) => s); }
    const g = eo(seg(t, p.hit, p.hit + 0.16)); if (g <= 0) return;
    for (let i = 0; i < 2; i++) { const k = seg(t, p.hit + i * 0.09, p.hit + 0.3 + i * 0.09); if (k > 0 && k < 1) { const r = 14 + 46 * eo(k), D = [[hx, e.B.y - r], [hx + r * 0.7, e.B.y], [hx, e.B.y + r], [hx - r * 0.7, e.B.y], [hx, e.B.y - r]]; cased(c, D, 4 * (1 - k) + 1, p, 1 - k); } }
    const R = mix(120, 62, g) * e.S; for (const sx of [-1, 1]) for (const sy of [-1, 1]) cased(c, [[e.B.x + sx * R, e.B.y + sy * (R - 22)], [e.B.x + sx * R, e.B.y + sy * R], [e.B.x + sx * (R - 22), e.B.y + sy * R]], 4, p, f * g);
  };
  // a wound-up coil lets go: turns stretch from the user's stance to its flying arm
  ARCH.a_coil = (c, t, d, e, p) => {
    const f = 1 - seg(t, p.hit + 0.1, d), b = body(e, t, p.hit), L = max(34, (b[0] - e.A.x) * e.dir - 10), x0 = e.A.x - 34 * e.dir, y0 = e.A.y + 14, tn = 7, P = [], sl = (b[1] - e.A.y) / max(60, abs(b[0] - e.A.x)), am = mix(34, 20, cl(L / 260));
    if (f <= 0) return; for (let j = 0; j <= tn * 14; j++) { const s = j / (tn * 14), a = s * tn * TAU, x = s * L + cos(a) * 11; P.push([x0 + x * e.dir, y0 + s * L * sl + sin(a) * am * (0.75 + 0.25 * s)]); }
    c.globalAlpha = f; cased(c, P, 6.5, p, 1, p.c); c.globalAlpha = f * 0.9; trace(c, P); c.strokeStyle = p.c3; c.lineWidth = 2; c.stroke(); c.globalAlpha = 1;
    const q = t - p.hit + 0.02; if (q > 0 && q < 0.24) { const a = 1 - q / 0.24; for (let i = 0; i < 5; i++) { const an = (i - 2) * 0.34, r0 = 24 + q * 260, r1 = r0 + 74 * a; const w = [[e.B.x + cos(an) * r0 * e.dir, e.B.y + sin(an) * r0], [e.B.x + cos(an) * r1 * e.dir, e.B.y + sin(an) * r1]]; cased(c, w, 7 * a + 1, p, a); } }
  };
  // toothed slabs of voice leave the mouth, sand leaps off the ground as each passes
  ARCH.a_shout = (c, t, d, e, p) => {
    const n = p.n || 3, an = Math.atan2(e.B.y - e.M.y, e.B.x - e.M.x), D = Math.hypot(e.B.x - e.M.x, e.B.y - e.M.y);
    for (let i = 0; i < 15; i++) { const s = i / 14, q = seg(t, s * 0.3, s * 0.3 + 0.34); if (q <= 0 || q >= 1) continue; const x = mix(e.A.x + 60 * e.dir, e.B.x + 40 * e.dir, s), y = mix(e.gA, e.gB, s) + 8, h = (34 + 34 * H(i, 2)) * sin(PI * q); puff(c, x, y - 2, 20, '#e0b878', 0.8 * (1 - q)); for (let j = 0; j < 4; j++) { const X = x + (j - 1.5) * 9 + (H(i * 5 + j, 1) - 0.5) * 16 * q, Y = y - h * (0.6 + 0.6 * H(j, i)), r = 4 + 4 * H(j, i + 3); c.fillStyle = p.c2; c.beginPath(); c.arc(X, Y, r + 2, 0, TAU); c.fill(); c.fillStyle = j % 2 ? '#e0b878' : '#fbe6b8'; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill(); } }
    c.save(); c.translate(e.M.x, e.M.y); c.rotate(an);
    for (let i = 0; i < n; i++) { const k = seg(t, i * 0.09, i * 0.09 + 0.34); if (k <= 0 || k >= 1) continue; const r = 26 + D * 0.98 * k, a = 1 - ei(k) * 0.9, sp = 0.62 - 0.36 * k, th = (30 - 12 * k) * e.S, O = [], I = []; for (let j = 0; j <= 12; j++) { const z = (j / 6 - 1) * sp; const R = r + (j % 2 ? 13 : -3); O.push([cos(z) * R, sin(z) * R]); const m = r - th * (1 - (j / 6 - 1) ** 2); I.unshift([cos(z) * m, sin(z) * m]); } poly(c, O.concat(I), rgba(i % 2 ? p.c : p.c3, a), rgba(p.c2, a), 5); }
    c.restore();
  };
  // the target stands in for a training post: pegs, and blow after blow from alternate sides
  ARCH.a_posts = (c, t, d, e, p) => {
    const f = bell(t / d, 0.08, 0.2), n = p.n || 5, gap = p.gap || 0.09, w = 21, h = e.sB * 1.02, k = (t - p.hit) / gap, near = k > -0.3 ? max(0, 1 - (k - floor(max(0, k))) * 2.2) * (k < n ? 1 : 0) : 0, x = e.B.x + (floor(max(0, k)) % 2 ? -1 : 1) * near * 7, y = e.gB + 12;
    c.save(); c.globalAlpha = f * 0.9; c.lineJoin = 'round'; c.fillStyle = '#a9683a'; c.strokeStyle = p.c2; c.lineWidth = 4.5; c.beginPath(); c.roundRect(x - w, y - h, w * 2, h, 9); c.fill(); c.stroke(); c.fillStyle = '#d9995c'; c.fillRect(x - w + 4, y - h + 7, 11, h - 14); c.strokeStyle = '#7a4424'; c.lineWidth = 3; for (const s of [0.24, 0.62]) { trace(c, [[x - w, y - h * s], [x + w, y - h * s]]); c.stroke(); }
    for (const [s, m] of [[0.82, -1], [0.7, 1], [0.44, -1]]) { c.fillStyle = '#d9995c'; c.strokeStyle = p.c2; c.lineWidth = 4; c.beginPath(); c.roundRect(m > 0 ? x + w - 4 : x - w - 34, y - h * s, 38, 12, 5); c.fill(); c.stroke(); } c.restore();
    for (let i = 0; i < n; i++) { const q = t - p.hit - i * gap; if (q <= -0.05 || q > 0.26) continue; const sd = i % 2 ? 1 : -1, hx = e.B.x + sd * 24, hy = e.B.y - 42 + ((i * 2) % 5) * 21, a = 1 - seg(q, 0.08, 0.26), big = i === n - 1 ? 1.35 : 1;
      if (q < 0.06) { const s = seg(q, -0.05, 0.01); ribbon(c, [[hx + sd * 96 * (1 - s) + sd * 70, hy - 30], [hx + sd * 40 * (1 - s), hy]], 13, p.c2, (z) => z); ribbon(c, [[hx + sd * 96 * (1 - s) + sd * 70, hy - 30], [hx + sd * 40 * (1 - s), hy]], 8, p.c, (z) => z); }
      if (q > 0) { const r = 33 * big * (0.6 + 0.6 * eo(seg(q, 0, 0.1))); spiky(c, hx, hy, 8, r * 0.5, r * 1.15, i, rgba(p.c3, a), rgba(p.c2, a), 4); for (let j = 0; j < 4; j++) { const z = seg(q, 0, 0.26), g = (sd > 0 ? 0 : PI) + (H(j, i) - 0.5) * 1.8; c.save(); c.translate(hx + cos(g) * 84 * eo(z), hy + sin(g) * 60 * z + 80 * z * z - 16 * z); c.rotate(j + z * 9); c.globalAlpha = a; poly(c, [[-9, -2.5], [9, -4], [7, 3.5], [-8, 3]], '#d9995c', p.c2, 2.4); c.restore(); } } }
  };
  // incoming force is caught, led once round in a circle, and sent on
  ARCH.a_turnover = (c, t, d, e, p) => {
    const f = 1 - seg(t, p.hit + 0.12, p.hit + 0.34), R = 84 * e.S, cx = e.B.x - 62 * e.dir, cy = e.B.y - 4, a1 = eo(seg(t, 0, p.hit)) * TAU * 1.12; if (f <= 0) return;
    for (const [ph, col, r0] of [[0, p.c, 1], [PI, p.c3, 0.72]]) { const P = [], pos = (a) => [cx + cos(a + ph) * R * r0 * e.dir, cy + sin(a + ph) * R * r0 * 0.86]; for (let j = 0; j <= 26; j++) P.push(pos(a1 - min(a1, 3.4) * (1 - j / 26)));
      ribbon(c, P, 17, rgba(p.c2, f), (s) => Math.pow(s, 0.8)); ribbon(c, P, 11.5, rgba(col, f), (s) => Math.pow(s, 0.8)); const h = P[26], b = P[24], g = Math.atan2(h[1] - b[1], h[0] - b[0]); c.save(); c.translate(h[0], h[1]); c.rotate(g); poly(c, [[34, 0], [-6, -25], [2, 0], [-6, 25]], rgba(col, f), rgba(p.c2, f), 4.5); c.restore(); }
    const q = eo(seg(t, p.hit - 0.03, p.hit + 0.12)); if (q > 0) { const x = mix(cx, e.B.x + 70 * e.dir, q); poly(c, [[x + 56 * e.dir, e.B.y], [x - 8 * e.dir, e.B.y - 42], [x - 2 * e.dir, e.B.y - 17], [x - 92 * e.dir, e.B.y - 11], [x - 92 * e.dir, e.B.y + 11], [x - 2 * e.dir, e.B.y + 17], [x - 8 * e.dir, e.B.y + 42]], rgba(p.c3, f), rgba(p.c2, f), 5); }
  };
  // a leg sweep that hugs the ground: horsetail strands whip round the target's feet
  ARCH.a_sweep = (c, t, d, e, p) => {
    const f = 1 - seg(t, 0.3, 0.52), y = e.gB - 2, a1 = -PI * 0.95 + eo(seg(t, 0, 0.27)) * TAU * 0.98, n = 7; if (f <= 0) return;
    for (let i = 0; i < 12; i++) { const a = -PI + i / 12 * TAU, q = t - 0.02 - i * 0.02; if (q > 0) puff(c, e.B.x + cos(-a) * (140 + 90 * q) * -e.dir, y + 8 + sin(-a) * 42, 20 + 60 * q, '#e2bd86', 0.8 * (1 - seg(q, 0.05, 0.36))); }
    for (let i = 0; i < n; i++) { const o = i / (n - 1) - 0.5, rx = (128 + o * 46) * e.S, ry = (36 + o * 24) * e.S, P = [], len = 2.7 - abs(o) * 1.1, wv = (s) => sin(s * 8 + i * 1.7 - t * 22) * 5 * (1 - s); for (let j = 0; j <= 24; j++) { const s = j / 24, a = a1 - len * (1 - s); if (a < -PI * 1.1) continue; const sq = 1 - (1 - 0.25 * (1 - s)) * 0; P.push([e.B.x - cos(a) * -rx * e.dir * sq, y + sin(a) * -ry + wv(s) - o * 6 * (1 - s)]); } if (P.length > 2) { ribbon(c, P, 9, rgba(p.c2, f), (s) => Math.pow(s, 0.7) * (1 - Math.pow(s, 10) * 0.6)); ribbon(c, P, 5.5, rgba(i % 2 ? p.c3 : p.c, f), (s) => Math.pow(s, 0.7) * (1 - Math.pow(s, 10) * 0.6)); } }
    const q = seg(t, p.hit, p.hit + 0.3); if (q > 0 && q < 1) for (const s of [-1, 1]) cased(c, [[e.B.x + s * 16, y - 6 - 30 * eo(q)], [e.B.x + s * 16 + 34 * e.dir * eo(q), y - 12 - 40 * eo(q)]], 6, p, 1 - q);
  };
  // breath sinks through the body; roots run out from the soles and grip the ground
  ARCH.a_roots = (c, t, d, e, p) => {
    const f = 1 - seg(t, d - 0.2, d), y = e.gA + 4, n = 11;
    c.globalAlpha = f; for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.15, L = e.sA * (0.85 + 0.35 * H(i, 2)), g = eo(seg(t, 0.12 + 0.03 * H(i, 3), 0.48)), P = [], br = []; if (g <= 0) continue; for (let j = 0; j <= 14; j++) { const s = j / 14 * g, b = a + sin(s * 7 + i * 2) * 0.17; P.push([e.A.x + cos(b) * (18 + L * s), y + sin(b) * (18 + L * s) * 0.4]); } for (let j = 0; j <= 7; j++) { const s = j / 7 * cl(g * 1.6 - 0.6), b = a + 0.12 + s * (i % 2 ? 0.5 : -0.5); br.push([e.A.x + cos(b) * (18 + L * (0.42 + s * 0.42)), y + sin(b) * (18 + L * (0.42 + s * 0.42)) * 0.4]); }
      const pr = (s) => 1 - s * 0.85; ribbon(c, P, 14, p.c2, pr); ribbon(c, br, 7, p.c2, pr); ribbon(c, P, 9, p.c, pr); ribbon(c, br, 4, p.c, pr); ribbon(c, P, 3, p.c3, pr); }
    for (let i = 0; i < 4; i++) { const q = seg(t, i * 0.09, i * 0.09 + 0.3); if (q <= 0 || q >= 1) continue; const Y = mix(e.A.y - e.sA * 0.55, y, ei(q)), w = e.sA * mix(0.36, 0.56, q); c.globalAlpha = f * sin(PI * min(1, q + 0.15)); c.strokeStyle = p.c2; c.lineWidth = 11; ell(c, e.A.x, Y, w, w * 0.26); c.stroke(); c.strokeStyle = p.c3; c.lineWidth = 5.5; c.stroke(); }
    const s = eo(seg(t, 0.38, 0.52)); if (s > 0) { c.globalAlpha = f * (1 - seg(t, 0.5, d) * 0.7); c.strokeStyle = p.c3; c.lineWidth = 6; ell(c, e.A.x, y, e.sA * (0.5 + 0.55 * s), e.sA * (0.5 + 0.55 * s) * 0.4); c.stroke(); } c.globalAlpha = 1;
  };
  // three drums, three beats, each larger than the last
  ARCH.a_drums = (c, t, d, e, p) => {
    const f = bell(t / d, 0.07, 0.16), T = [0.1, 0.3, 0.52], S = e.sA, pos = [[-0.82, -0.02, 0.17], [0.82, -0.02, 0.2], [0, -0.98, 0.29]];
    pos.forEach(([x, y, r], i) => {
      const X = e.A.x + x * S, Y = e.gA - S * 0.2 + y * S, R = r * S, q = t - T[i], in_ = eo(seg(t, i * 0.05, i * 0.05 + 0.12)), hit = q > 0 ? sin(PI * min(1, q / 0.16)) * (1 - seg(q, 0, 0.3)) : 0;
      if (q > 0) for (let j = 0; j < i + 1; j++) { const k = seg(q, j * 0.06, 0.34 + j * 0.06); if (k <= 0 || k >= 1) continue; const z = R * (1.1 + (0.9 + i * 0.5) * eo(k)); c.strokeStyle = rgba(p.c2, 1 - k); c.lineWidth = 11 * (1 - k) + 2; ell(c, X, Y, z, z); c.stroke(); c.strokeStyle = rgba(p.c3, 1 - k); c.lineWidth = 6 * (1 - k) + 1; c.stroke(); }
      c.save(); c.translate(X, Y); c.scale(in_ * (1 + hit * 0.16), in_ * (1 - hit * 0.12)); c.globalAlpha = f; c.lineJoin = 'round'; c.fillStyle = '#b8402c'; c.strokeStyle = p.c2; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#ffeccb'; c.beginPath(); c.arc(0, 0, R * 0.74, 0, TAU); c.fill(); c.lineWidth = 3; c.stroke(); c.fillStyle = p.c; for (let j = 0; j < 10; j++) { const a = j / 10 * TAU; c.beginPath(); c.arc(cos(a) * R * 0.87, sin(a) * R * 0.87, R * 0.055 + 1, 0, TAU); c.fill(); }
      c.fillStyle = q > 0 && q < 0.2 ? p.c : '#f0c890'; c.beginPath(); c.arc(0, 0, R * 0.3, 0, TAU); c.fill(); c.restore();
      const s = t < T[i] ? mix(1.1, 0, ei(seg(t, T[i] - 0.12, T[i]))) : 0.55 * eo(seg(q, 0, 0.14)); for (const m of [-1, 1]) { c.save(); c.globalAlpha = f * in_; c.translate(X + m * R * 0.16, Y - R * 0.05); c.rotate(m * (0.55 + s)); cased(c, [[0, 0], [0, -R * 1.2]], R * 0.1, p, 1, '#d9995c'); c.fillStyle = p.c3; c.strokeStyle = p.c2; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, R * 0.13, 0, TAU); c.fill(); c.stroke(); c.restore(); }
    });
  };
  // an open palm halts short; a little mountain stands untouched between; the force shows beyond it
  ARCH.a_palmgap = (c, t, d, e, p) => {
    const f = 1 - seg(t, d - 0.18, d), stop = 0.18, u = eo(seg(t, 0, stop)), S = e.S * 1.12, gx = e.B.x - 172 * e.dir, x = mix(e.M.x, gx, u) + (t > stop ? 5 * sin((t - stop) * 40) * (1 - seg(t, stop, stop + 0.2)) * e.dir : 0), y = mix(e.M.y, e.B.y + 6, u), hit = p.hit;
    const mx = e.B.x - 92 * e.dir, my = e.gB + 8, mu = eo(seg(t, 0.03, 0.17)), mp = [[-44, 0], [-20, -52], [-9, -40], [8, -82], [24, -44], [32, -50], [48, 0]].map((q) => [mx + q[0], my + q[1] * mu]);
    c.globalAlpha = f; poly(c, mp, '#9a6a52', p.c2, 4.5); poly(c, [mp[3], mp[4], mp[5], mp[6], [mx + 14, my]], '#7a4a3c'); poly(c, [[mx, my - 60 * mu], mp[3], [mx + 16, my - 62 * mu], [mx + 9, my - 54 * mu]], p.c3); c.globalAlpha = 1;
    c.save(); c.translate(x, y); c.scale(e.dir * S * 0.82, S); c.globalAlpha = f * (0.4 + 0.6 * u); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = p.c2; c.fillStyle = p.c; c.lineWidth = 4.5;
    [[-21, -52, 11], [-7, -62, 11.5], [8, -58, 11.5], [22, -46, 10.5]].forEach(([fx, fy, w]) => { c.beginPath(); c.roundRect(fx - w / 2 - 1, fy, w + 2, 52, 7); c.fill(); c.stroke(); }); c.save(); c.translate(-25, 8); c.rotate(-0.85); c.beginPath(); c.roundRect(-7, -34, 14, 42, 7); c.fill(); c.stroke(); c.restore(); c.beginPath(); c.roundRect(-29, -12, 58, 46, 15); c.fill(); c.stroke(); c.fillStyle = p.c3; ell(c, 0, 12, 17, 14); c.fill(); c.restore();
    const q = t - hit; if (q <= 0) return; const a = 1 - seg(q, 0.16, 0.42);
    for (let i = 0; i < 3; i++) { const k = seg(q, i * 0.06, 0.3 + i * 0.06); if (k > 0 && k < 1) { const r = 74 * eo(k) * S; c.strokeStyle = rgba(p.c2, 1 - k); c.lineWidth = 14 * (1 - k) + 2; ell(c, e.B.x, e.B.y, r * 0.55, r); c.stroke(); c.strokeStyle = rgba(p.c3, 1 - k); c.lineWidth = 8 * (1 - k) + 1; c.stroke(); } }
    if (a > 0) for (let i = 0; i < 9; i++) { const an = (i / 8 - 0.5) * 1.15, r0 = 26 + 90 * ei(seg(q, 0.04, 0.4)), r1 = r0 + (150 - abs(i - 4) * 14) * eo(seg(q, 0, 0.12)) * a, P = [[e.B.x + cos(an) * r0 * e.dir, e.B.y + sin(an) * r0], [e.B.x + cos(an) * (r0 + r1) / 2 * e.dir, e.B.y + sin(an) * (r0 + r1) / 2], [e.B.x + cos(an) * r1 * e.dir, e.B.y + sin(an) * r1]]; ribbon(c, P, 13, rgba(p.c2, a), (s) => 1 - s); ribbon(c, P, 8, rgba(i % 2 ? p.c : p.c3, a), (s) => 1 - s); }
  };
  // a stone tablet stands behind the blow and splits in two under it
  ARCH.a_stele = (c, t, d, e, p) => {
    const hit = p.hit, u = eo(seg(t, 0, 0.12)), w = 54 * e.S, h = 158 * e.S * u, q = max(0, t - hit), br = eo(seg(q, 0, 0.36)), f = 1 - seg(q, 0.3, d - hit), y = e.gB + 12, J = [[0, -1.02], [9, -0.8], [-10, -0.62], [8, -0.42], [-8, -0.2], [5, 0]];
    for (const s of [-1, 1]) { c.save(); c.translate(e.B.x + s * br * 34, y + br * 4); c.rotate(s * br * 0.62); c.globalAlpha = f; const jag = J.map((z) => [z[0] * (q > 0 ? 1 : 0), z[1] * h]); poly(c, [[s * w, 0], [s * w, -h * 0.9], [s * w * 0.72, -h * 1.02]].concat(jag), '#a89a90', null); c.beginPath(); c.moveTo(q > 0 ? 5 : 0, 0); c.lineTo(s * w, 0); c.lineTo(s * w, -h * 0.9); c.lineTo(s * w * 0.72, -h * 1.02); c.lineTo(0, -h * 1.02); if (q > 0) jag.forEach((z) => c.lineTo(z[0], z[1])); c.strokeStyle = '#3e2c30'; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke();
      c.strokeStyle = '#6b5a58'; c.lineWidth = 4; for (let i = 0; i < 5; i++) { trace(c, [[s * w * 0.3, -h * (0.84 - i * 0.15)], [s * w * (0.52 + 0.2 * H(i, s + 2)), -h * (0.84 - i * 0.15)]]); c.stroke(); } if (s < 0) poly(c, [[-w + 4, -4], [-w + 4, -h * 0.88], [-w + 13, -h * 0.9], [-w + 13, -4]], '#d6cabd'); c.restore(); }
    if (q > 0) for (let i = 0; i < 12; i++) { const z = seg(q, 0, 0.5), a = -PI * (0.08 + 0.84 * H(i, 1)); if (z < 1) prop(c, 'rock', e.B.x + cos(a) * 170 * eo(z), y - 40 + sin(a) * 140 * eo(z) + 190 * z * z, 9 + 8 * H(i, 2), i + z * 8, { c: '#a89a90', c2: '#3e2c30', c3: '#d6cabd' }, 1.5 - z * 1.3); }
  };
  // two round mallets, one behind the other, the second larger
  ARCH.a_mallets = (c, t, d, e, p) => {
    [[0, p.t1, 0.8, -26], [p.t1 - 0.02, p.t2, 1.18, 12]].forEach(([t0, t1, z, oy], i) => {
      if (t <= t0) return; const k = seg(t, t0, t1), s = Math.pow(k, 1.8), R = 47 * z * e.S, q = t - t1, f = 1 - seg(q, 0.07, 0.24); if (f <= 0) return;
      const pos = (v) => { const a = mix(-2.5, 0.05, v); return [e.B.x + e.dir * (-128 + cos(a) * 118), e.B.y + oy + 10 + sin(a) * 170]; }, [x, y] = pos(s), P = []; for (let j = 0; j <= 14; j++) P.push(pos(max(0, s - 0.5 * (1 - j / 14))));
      if (k < 1) { ribbon(c, P, R * 0.8, rgba(p.c2, 0.5), (v) => v); ribbon(c, P, R * 0.55, rgba(p.c, 0.8), (v) => v); }
      const bx = e.B.x - 175 * e.dir, by = e.B.y + oy + 6, an = Math.atan2(y - by, x - bx); c.save(); c.globalAlpha = f; c.translate(x, y); c.rotate(an); cased(c, [[-R * 2.1, 0], [0, 0]], R * 0.24, p, 1, '#b9764a'); c.fillStyle = i ? p.c : p.c3; c.strokeStyle = p.c2; c.lineWidth = 5; ell(c, 0, 0, R * 0.82, R); c.fill(); c.stroke(); c.strokeStyle = rgba(p.c2, 0.7); c.lineWidth = 3.5; for (const m of [-0.42, 0, 0.42]) { ell(c, 0, 0, R * 0.82 * abs(m) + 0.5, R, 0, m < 0 ? PI / 2 : -PI / 2, m < 0 ? PI * 1.5 : PI / 2); c.stroke(); } c.fillStyle = '#ffd98a'; c.strokeStyle = p.c2; ell(c, -R * 0.82, 0, R * 0.18, R * 0.34); c.fill(); c.stroke(); c.restore();
      if (q > 0) { const a = 1 - seg(q, 0, 0.26), r = R * (1.1 + 1.6 * eo(seg(q, 0, 0.2))); spiky(c, e.B.x, e.B.y + oy, 11, r * 0.55, r * 1.1, i, rgba(p.c3, a * 0.95), rgba(p.c2, a), 5, 0.25); sparks(c, e.B.x, e.B.y, q, 0.4, 14, 150 * z, p, i + 3); }
    });
  };
  // one deep note from the chest; the far hills jump and send it back from every side
  ARCH.a_hills = (c, t, d, e, p) => {
    const G = window.G, f = bell(t / d, 0.08, 0.18), base = e.gB + 4, hills = [[0.06, 74, 96], [0.27, 92, 122], [0.5, 78, 104], [0.93, 96, 150]];
    hills.forEach(([hx, w, h], i) => { const X = hx * G.W, t0 = 0.05 + abs(X - e.A.x) / G.W * 0.26, q = t - t0, u = eo(seg(q, -0.05, 0.1)), j = q > 0 ? sin(q * 42) * 11 * (1 - seg(q, 0, 0.4)) : 0; if (u <= 0) return; c.globalAlpha = f * u; poly(c, [[X - w, base], [X - w * 0.42, base - h * 0.55 * u - j], [X - w * 0.24, base - h * 0.48 * u - j], [X + w * 0.05, base - h * u - j * 1.6], [X + w * 0.36, base - h * 0.5 * u - j], [X + w * 0.55, base - h * 0.56 * u - j], [X + w, base]], '#8a4a3c', p.c2, 5); poly(c, [[X - w * 0.12, base - h * 0.76 * u - j * 1.4], [X + w * 0.05, base - h * u - j * 1.6], [X + w * 0.19, base - h * 0.77 * u - j * 1.4], [X + w * 0.05, base - h * 0.7 * u - j]], p.c3); c.globalAlpha = 1;
      for (let m = 0; m < 2; m++) { const k = seg(q, 0.08 + m * 0.09, 0.36 + m * 0.09); if (k <= 0 || k >= 1) continue; const s = es(k), x = mix(X, e.B.x, s), y = mix(base - h * 0.7, e.B.y, s), an = Math.atan2(e.B.y - base + h * 0.7, e.B.x - X), r = 46 + 24 * s, P = []; for (let v = 0; v <= 12; v++) { const b = an + (v / 6 - 1) * 0.85; P.push([x - cos(an) * r + cos(b) * r, y - sin(an) * r + sin(b) * r]); } cased(c, P, 6, p, (1 - k * 0.4) * f, m ? p.c : p.c3); } });
    for (let i = 0; i < 3; i++) { const k = seg(t, i * 0.09, i * 0.09 + 0.46); if (k <= 0 || k >= 1) continue; const r = 30 + 330 * eo(k), a = 1 - k; c.strokeStyle = rgba(p.c2, a * 0.8); c.lineWidth = 24 * a + 3; ell(c, e.A.x, e.A.y, r, r * 0.8); c.stroke(); c.strokeStyle = rgba(i % 2 ? p.c3 : p.c, a); c.lineWidth = 14 * a + 2; c.stroke(); }
    const q = t - p.hit; if (q > 0 && q < 0.36) { const a = 1 - q / 0.36, r = 70 + 90 * eo(q / 0.36); glow(c, e.B.x, e.B.y, r * 1.5, p.c, a); for (let i = 0; i < 2; i++) { c.strokeStyle = rgba(p.c2, a); c.lineWidth = 17 * a + 2; ell(c, e.B.x, e.B.y, r * (1 - i * 0.4), r * (0.85 - i * 0.34)); c.stroke(); c.strokeStyle = rgba(p.c3, a); c.lineWidth = 10 * a + 1; c.stroke(); } }
  };
  // two lines close from both edges of the field and settle everything in one stroke
  ARCH.a_verdict = (c, t, d, e, p) => {
    const G = window.G, hit = p.hit, an = -0.2 * e.dir, k = seg(t, 0, hit), x = e.B.x, y = e.B.y, far = 900;
    c.save(); c.translate(x, y); c.rotate(an);
    if (k < 1) for (const s of [-1, 1]) { const r1 = mix(far, 36, ei(k)), r0 = r1 + 360; ribbon(c, [[s * r0, 0], [s * (r1 + 90), 0], [s * r1, 0]], 26, rgba(p.c2, 0.95), (v) => v * (1 - Math.pow(v, 6))); ribbon(c, [[s * r0, 0], [s * (r1 + 90), 0], [s * r1, 0]], 16, s * e.dir < 0 ? p.c3 : p.c, (v) => v * (1 - Math.pow(v, 6))); }
    const q = t - hit; if (q > 0) { const a = 1 - seg(q, 0.3, d - hit), g = eo(seg(q, 0, 0.09)), w = 38 * (1 - seg(q, 0.06, 0.6)) + 5, P = []; for (let j = 0; j <= 12; j++) P.push([(j / 6 - 1) * far * g, 0]); ribbon(c, P, w * 1.6, rgba(p.c2, a)); ribbon(c, P, w * 1.1, rgba(p.c, a)); ribbon(c, P, w * 0.55, rgba('#ffffff', a)); }
    c.restore(); if (q <= 0) return;
    const a = 1 - seg(q, 0.2, 0.52), g = eo(seg(q, 0, 0.24)); if (a > 0) { glow(c, x, y, 300 * g, p.c, a); spiky(c, x, y, 13, 74 * g, 215 * g, 0.24, rgba(p.c2, a), null, 0, 0.35); spiky(c, x, y, 13, 60 * g, 176 * g, 0.24, rgba(p.c, a), null, 0, 0.35); spiky(c, x, y, 13, 38 * g, 112 * g, 0.24, rgba('#ffffff', a), null, 0, 0.35); }
    const r = 270 * eo(seg(q, 0.02, 0.5)); c.strokeStyle = rgba(p.c3, 1 - seg(q, 0.1, 0.5)); c.lineWidth = 12 * (1 - seg(q, 0, 0.5)) + 1; ell(c, x, e.gB, r, r * 0.3); c.stroke();
    if (q < 0.1) { c.fillStyle = rgba(p.c3, 0.75 * (1 - q / 0.1)); c.fillRect(-20, -20, G.W + 40, G.H + 40); }
    for (let i = 0; i < 18; i++) { const z = seg(q, 0, 0.55), b = -PI * (0.05 + 0.9 * H(i, 1)); if (z < 1) prop(c, 'rock', x + cos(b) * 300 * eo(z) * (0.4 + H(i, 3)), e.gB - 10 + sin(b) * 190 * eo(z) + 230 * z * z, 9 + 10 * H(i, 2), i + z * 8, { c: '#b5764a', c2: p.c2, c3: '#f0c08a' }, 1.5 - z * 1.3); }
  };

  // ---------------- rows ----------------
  const I = { c: '#7fd0f7', c2: '#1d4c8f', c3: '#f4fdff' }, W = { c: '#f7a04e', c2: '#6e2418', c3: '#fff0cf' };
  const SAND = { c: '#e0b070', c2: '#8a4a28', c3: '#fbe6b8' }, WARM = { c: '#ff9d5c', c2: '#a8442a', c3: '#ffe6b0' };
  window.G.MoveFx.add({
    frost_graupel: [0.72, 0.24, 0.2, 0, K.a_pelt({ n: 28, hit: 0.24, ...I })],
    frost_breath: [0.88, 0.36, 0.05, 0, K.breath({ d: 0.55, n: 22, cone: 0.12, lift: 4, c: '#cfeefc', c2: '#7fb4de', c3: '#ffffff' }), K.a_rime({ at: 0.24, ...I })],
    frost_skate: [0.55, 0.12, 0.15, 0, K.a_skate({ ...I }), K.slash({ at: 0.09, len: 88, w: 8, bow: 0.12, ang: 0.12, ...I })],
    frost_quills: [0.82, 0.18, 0.2, 0, K.a_quills({ n: 5, hit: 0.18, ...I })],
    frost_lantern: [0.95, 0.36, 0.1, 0.5, K.a_lantern({ on2: 0.28, ...I })],
    frost_sail: [0.66, 0.15, 0.35, 0.1, K.a_sail({ ...I })],
    frost_drift: [0.85, 0.48, 0.12, 0, K.a_rampart({ ...I })],
    frost_hush: [1.1, 0.68, 0, 0.35, K.a_hush({ ...I }), K.cloud({ at: 0.55, d: 0.55, n: 0, ns: 5, speck: 'moon', sr: 14, c: '#d5dcff', c2: '#4a56a0', c3: '#ffffff' })],
    frost_leech: [0.95, 0.36, 0.08, 0.15, K.drain({ d: 0.72, n: 22, shape: 'ember', r: 8, ...WARM }), K.a_melt({ at: 0.18, ...I })],
    frost_facet: [1.02, 0.5, 0.5, 0.35, K.a_facet({ fire: 0.45, ...I })],
    frost_rift: [0.92, 0.26, 0.7, 0.08, K.a_rift({ run: 0.24, ...I }), K.ring({ at: 0.24, mode: 'flat', n: 2, r: 130, ...I })],
    frost_longnight: [1.24, 0.6, 0.9, 0.5, K.cloud({ mode: 'over', n: 16, r: 46, a: 0.9, c: '#7f97c4', c2: '#3f5488', c3: '#c3d3ee', ns: 0 }), K.a_blizzard({ hit: 0.58, ...I })],
    frost_pillar: [1.15, 0.42, 1, 0.2, K.a_topple({ hit: 0.42, ...I }), K.ring({ at: 0.42, mode: 'flat', n: 2, r: 215, w: 10, ...I }), K.ring({ at: 0.56, on: 'A', n: 2, r: 70, w: 6, life: 0.36, ...I })],

    brawl_probe: [0.6, 0.13, 0.1, 0, K.a_probe({ hit: 0.13, ...W })],
    brawl_snap: [0.55, 0.12, 0.25, 0, K.a_coil({ hit: 0.12, ...W }), K.impact({ at: 0.1, r: 44, n: 6, ...W })],
    brawl_shout: [0.78, 0.36, 0.3, 0, K.a_shout({ n: 3, ...W }), K.hex({ at: 0.4, d: 0.36, style: 'droop', ...W })],
    brawl_posts: [0.86, 0.13, 0.25, 0, K.a_posts({ n: 5, gap: 0.1, hit: 0.13, ...W })],
    brawl_borrow: [0.95, 0.3, 0.3, 0, K.a_turnover({ hit: 0.3, ...W }), K.drain({ at: 0.36, d: 0.58, n: 12, r: 10, c: '#ffc34a', c2: '#8a4a18', c3: '#fff6cf' })],
    brawl_hook: [0.68, 0.16, 0.35, 0, K.a_sweep({ hit: 0.15, ...W })],
    brawl_root: [0.95, 0.5, 0.25, 0, K.a_roots({ c: '#c8843e', c2: '#54281a', c3: '#ffe2a4' }), K.aura({ at: 0.46, d: 0.46, style: 'chevron', nc: 5, ...W })],
    brawl_drumroll: [1.12, 0.56, 0.3, 0.2, K.a_drums({ ...W }), K.aura({ at: 0.52, d: 0.6, style: 'chevron', nc: 7, big: 1.8, c: '#ff8a3c', c2: '#8a1f14', c3: '#ffe9a0' })],
    brawl_gap: [0.92, 0.34, 0.4, 0.15, K.a_palmgap({ hit: 0.32, ...W })],
    brawl_stomp: [0.92, 0.24, 0.8, 0.08, K.a_stele({ hit: 0.22, ...W }), K.smash({ at: 0.03, shape: 'foot', r: 54, fly: 0.19, dust: '#e0b878', c: '#d9683a', c2: '#5a2018', c3: '#ffe2b8' })],
    brawl_breaker: [0.98, 0.34, 0.85, 0.12, K.wave({ at: 0.05, d: 0.38, h: 72, w: 58, ...SAND }), K.wave({ at: 0.2, d: 0.6, h: 128, w: 88, ...SAND }), K.a_mallets({ t1: 0.17, t2: 0.36, ...W })],
    brawl_thunderhide: [1.12, 0.48, 0.9, 0.3, K.a_hills({ hit: 0.46, ...W })],
    brawl_verdict: [1.25, 0.32, 1, 0.65, K.a_verdict({ hit: 0.32, ...W }), K.hex({ at: 0.72, d: 0.5, on: 'A', style: 'droop', c: '#c8743e', c2: '#5a2018', c3: '#ffd9a8' })],
  });
})();
