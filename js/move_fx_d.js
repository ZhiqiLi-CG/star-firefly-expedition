// move effects pack d — the taught moves (sc_*) and the three moves of the ring serpent (apex_*).
// Every archetype takes h = time of the hit, in its own seconds, so the drawing and the damage stay together.
(() => {
  const { K, kit, ARCH } = window.G.MoveFx;
  const { TAU, cl, seg, mix, eo, ei, es, H, bell, rgba, glow, puff, ell, ribbon, poly, spiky, prop, sparks, zigzag, arcLine, at } = kit;
  const { sin, cos, min, max, abs, PI } = Math, W = '#ffffff';
  const user = (e) => at(e, { on: 'A' }), foe = (e) => at(e, {});
  const trace = (c, P) => { c.beginPath(); P.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); };
  // one path stroked three times: dark edge, body colour, light core
  function ink(c, path, w, p, a, core) {
    c.lineCap = c.lineJoin = 'round';
    for (const [m, col] of [[1.9, p.c2], [1, p.c], [0.36, core || p.c3]]) { c.strokeStyle = rgba(col, a); c.lineWidth = w * m; path(); c.stroke(); }
  }
  const curve = (n, f) => { const P = []; for (let i = 0; i <= n; i++) P.push(f(i / n)); return P; };
  const shape = (c, fill, line, lw) => { c.fillStyle = fill; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); } };
  const veil = (c, col, a) => { if (a > 0.01) { c.fillStyle = rgba(col, a); c.fillRect(-30, -30, G.W + 60, G.H + 60); } };
  const G = window.G, BRASS = { c: '#e8b24e', c2: '#6a431c', c3: '#fff0b8' };
  // a brass ring with small star lamps on its rim; q = how far it is turned away from the viewer (1 = face on)
  function lampRing(c, x, y, r, q, rot, p, a, lit, spin) {
    c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha *= a;
    ink(c, () => ell(c, 0, 0, r * q, r), max(4, r * 0.11), BRASS, 1);
    for (let i = 0; i < 6; i++) { const b = i * TAU / 6 + (spin || 0), u = cos(b) * r * q, v = sin(b) * r; if (lit) glow(c, u, v, r * 0.34, p.c, lit); spiky(c, u, v, 4, r * 0.055, r * (0.13 + 0.07 * (lit || 0)), 0, lit ? W : BRASS.c3, BRASS.c2, 1.6); }
    c.restore();
  }

  // ---------------- self ----------------
  // 换气: a pale ring is drawn in with the air, held, then let go
  ARCH.d_breath = (c, t, d, e, p) => {
    const o = user(e), f = bell(t / d, 0.08, 0.2), h = p.h, inn = es(seg(t, 0, h)), out = eo(seg(t, h + 0.06, d)), R = o.s;
    const r = t < h + 0.06 ? mix(1.12, 0.4, inn) * R : mix(0.4, 1.3, out) * R, a = t < h ? 0.35 + 0.65 * inn : 1 - ei(out);
    ink(c, () => ell(c, o.x, o.y, r, r * 0.86), 5 + 5 * (t < h ? inn : 1 - out), p, f * a, W);
    for (let i = 0; i < 12; i++) { // strokes of air: inwards while breathing in, outwards afterwards
      const b = i * TAU / 12 + 0.2, k = t < h ? 1 - seg(t, H(i, 2) * 0.12, h) : seg(t, h + 0.04, d - 0.08 * H(i, 4)); if (k <= 0.02 || k >= 0.98) continue;
      const q = t < h ? 1 : -1, P = curve(10, (s) => { const z = (0.32 + 0.95 * k + q * 0.32 * s * k) * R, g = b + q * 0.5 * s * (t < h ? 1 : 0.35); return [o.x + cos(g) * z, o.y + sin(g) * z * 0.82]; });
      ribbon(c, P, 7, rgba(p.c2, 0.45 * f * sin(PI * k))); ribbon(c, P, 4.5, rgba(i % 2 ? W : p.c3, f * sin(PI * k)));
    }
    glow(c, o.x, o.y, R * (t < h ? 0.3 + 0.35 * inn : 0.65 * (1 - out)), p.c3, 0.8 * f);
    if (t > h) for (let i = 0; i < 6; i++) { const s = seg(t, h + i * 0.03, d); prop(c, 'plus', o.x + (H(i, 3) - 0.5) * R * 1.1, o.g - R * (0.15 + 0.95 * s + 0.2 * H(i, 7)), 8 + 5 * H(i, 5), 0, { c: '#4fae7c', c2: '#2a6a48', c3: '#eafff0' }, bell(s, 0.15, 0.35)); }
  };
  // 一觉到天明: night comes down over the field, then the sunrise line climbs through it
  ARCH.d_daybreak = (c, t, d, e, p) => {
    const o = user(e), n = es(seg(t, 0, p.h * 0.5)), up = es(seg(t, p.h * 0.72, p.h + 0.3)), f = 1 - seg(t, d - 0.3, d), Y = mix(-40, G.H + 60, n), L = mix(o.g + 26, -60, up);
    const g = c.createLinearGradient(0, 0, 0, Y); g.addColorStop(0, rgba('#0b1038', 0.88 * f)); g.addColorStop(0.75, rgba('#26307a', 0.74 * f)); g.addColorStop(1, rgba('#4a4a9a', 0));
    c.save(); c.beginPath(); c.rect(-30, -30, G.W + 60, max(0, (up > 0 ? L : G.H + 30) + 30)); c.clip(); c.fillStyle = g; c.fillRect(-30, -30, G.W + 60, Y + 30);
    for (let i = 0; i < 26; i++) { const x = H(i, 1) * G.W, y = H(i, 2) * 330; if (y < Y - 60) spiky(c, x, y, 4, 1.6, 5 + 4 * H(i, 3), 0, rgba('#fff6d0', f * (0.55 + 0.45 * sin(t * 9 + i)))); }
    const mx = o.x + 150 * e.dir, my = mix(-60, o.y - o.s * 1.1, n); prop(c, 'moon', mx, my, 27, -0.5, { c: '#ffefb0', c2: '#8d7fc0', c3: W }, f * n); c.restore();
    if (n > 0.5 && up < 0.5) for (let i = 0; i < 3; i++) { const s = ((t * 1.1 + i / 3) % 1), x = o.x + (24 + s * 46) * e.dir, y = o.y - o.s * 0.42 - s * 58, z = 7 + 8 * s; for (const [w, q] of [[7, '#26307a'], [3.4, W]]) { c.strokeStyle = rgba(q, bell(s, 0.2, 0.3) * (1 - up * 2)); c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; trace(c, [[x - z, y - z], [x + z, y - z], [x - z, y + z], [x + z, y + z]]); c.stroke(); } }
    if (up > 0) {
      const a = f * min(1, up * 4), h = 120 * (1 - up * 0.4), q = c.createLinearGradient(0, L - 20, 0, L + h); q.addColorStop(0, rgba('#ff9a5a', 0)); q.addColorStop(0.14, rgba('#ffb35e', 0.85 * a * (1 - up * 0.7))); q.addColorStop(1, rgba('#ffe6a0', 0)); c.fillStyle = q; c.fillRect(-30, L - 20, G.W + 60, h + 20);
      c.strokeStyle = rgba('#fff4c8', a * (1 - up * 0.6)); c.lineWidth = 4; trace(c, [[-30, L], [G.W + 30, L]]); c.stroke();
      for (let i = 0; i < 11; i++) { const b = PI + PI * (i + 0.5) / 11, r0 = o.s * 0.66, r1 = r0 + o.s * (i % 2 ? 0.34 : 0.56) * eo(up), z = 0.055; poly(c, [[o.x + cos(b - z) * r0, o.g + sin(b - z) * r0], [o.x + cos(b) * r1, o.g + sin(b) * r1], [o.x + cos(b + z) * r0, o.g + sin(b + z) * r0]], rgba(i % 2 ? '#ffd86a' : '#ff9d4a', a), rgba('#8a4420', a), 2); }
      ink(c, () => { c.beginPath(); c.arc(o.x, o.g, o.s * 0.6, PI, TAU); }, 7, { c: '#ffc35a', c2: '#a8542a', c3: '#fff3c0' }, a);
    }
  };
  // 卸甲: the plates come loose one by one, drop and bounce; what stays is light and quick
  ARCH.d_unarmor = (c, t, d, e, p) => {
    const o = user(e), R = o.s, S = [[-0.38, -0.34, -0.5], [0.36, -0.38, 0.5], [0, -0.08, 0], [-0.32, 0.18, -0.25], [0.34, 0.2, 0.3]];
    const f = 1 - seg(t, d - 0.22, d), li = seg(t, 0.28, 0.6);
    if (li > 0) {
      for (let i = 0; i < 3; i++) { const z = (i + 1) * 17 * li * (1 + 0.3 * sin(t * 40 + i)); c.strokeStyle = rgba(i % 2 ? '#9fe6ff' : W, f * (0.75 - i * 0.18)); c.lineWidth = 4.5 - i; c.lineCap = 'round'; for (const s of [-1, 1]) { ell(c, o.x + s * z, o.y, R * 0.42, R * 0.52, 0, s > 0 ? -1.1 : PI - 1.1, s > 0 ? 1.1 : PI + 1.1); c.stroke(); } }
      for (let i = 0; i < 10; i++) { const q = (t * 2.4 + H(i, 2)) % 1, x = o.x + (i / 9 - 0.5) * R * 1.35, y = o.g - q * R * 1.35; ribbon(c, [[x, y + 46], [x, y]], 4, rgba('#2f6fa0', 0.5 * f * li * sin(PI * q)), (s) => s); ribbon(c, [[x, y + 42], [x, y]], 2.4, rgba(W, f * li * sin(PI * q)), (s) => s); }
    }
    S.forEach(([x, y, r], i) => {
      const t0 = 0.1 + i * 0.055, q = t - t0, u = max(0, q), x0 = o.x + x * R, y0 = o.y + y * R, side = x < 0 ? -1 : x > 0 ? 1 : (i % 2 ? 1 : -1) * 0.5, gy = o.g + 6 + i * 3, T = Math.sqrt(max(1, gy - y0 + 30) / 900) + 0.09;
      let px = x0 + side * u * 160, py = y0 - 170 * u + 1500 * u * u, rot = r + side * u * 7;
      if (u > T) { const b = u - T; px = x0 + side * (T * 160 + b * 60); py = gy - abs(sin(min(1, b / 0.2) * PI)) * 22 * (b < 0.2 ? 1 : 0); rot = side * 1.35; }
      py = min(py, gy); if (q > 0 && u > T && u - T < 0.25) for (const s of [-1, 1]) puff(c, px + s * (20 + (u - T) * 120), gy, 16, '#e6d3ae', 0.7 * (1 - (u - T) / 0.25));
      c.save(); c.translate(px, py); c.rotate(rot); c.globalAlpha = f * min(1, t / 0.07); const z = R * (i === 2 ? 0.25 : 0.2); // a riveted shoulder or breast plate
      c.beginPath(); c.moveTo(-z, -z * 0.7); c.quadraticCurveTo(0, -z * 1.15, z, -z * 0.7); c.lineTo(z * 0.82, z * 0.35); c.quadraticCurveTo(0, z * 1.25, -z * 0.82, z * 0.35); c.closePath(); shape(c, '#8fa0b8', '#2f3850', 4);
      c.beginPath(); c.moveTo(-z * 0.72, -z * 0.5); c.quadraticCurveTo(-z * 0.3, -z * 0.75, 0, -z * 0.76); c.lineTo(0, z * 0.7); c.quadraticCurveTo(-z * 0.4, z * 0.55, -z * 0.62, z * 0.24); c.closePath(); shape(c, '#c9d4e2');
      c.fillStyle = '#e6b45a'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * z * 0.68, -z * 0.42, z * 0.12, 0, TAU); c.fill(); } c.restore();
      if (q > 0 && q < 0.12) spiky(c, x0, y0, 5, 4, 20 * (1 - q / 0.12) + 4, i, W, p.c, 2);
    });
  };
  // 以身为薪: firewood at the feet, and the outline takes fire from there upwards
  ARCH.d_kindle = (c, t, d, e, p) => {
    const o = user(e), f = 1 - seg(t, d - 0.2, d), up = es(seg(t, 0.08, p.h)), rx = o.s * 0.5, ry = o.s * 0.6, cy = o.g - ry * 0.92;
    c.globalAlpha = f * min(1, t / 0.08); for (const [x, r] of [[-26, 0.35], [26, -0.35], [0, 0.08]]) { c.save(); c.translate(o.x + x, o.g + 8); c.rotate(r); c.beginPath(); c.rect(-46, -7, 92, 14); shape(c, '#8a5230', '#3c1c12', 3.5); ell(c, 46, 0, 5, 7); shape(c, '#eab47a', '#3c1c12', 2.5); c.restore(); } c.globalAlpha = 1;
    glow(c, o.x, o.g - 10, o.s * (0.4 + 0.6 * up), p.c, 0.55 * f);
    const N = 13; for (const pass of [0, 1, 2]) for (const s of [-1, 1]) for (let i = 0; i <= N; i++) { // tongues along the silhouette, lit from the ground up
      const v = i / N, k = seg(up * 1.25, v, v + 0.22); if (k <= 0) continue; const b = PI / 2 - s * v * PI, x = o.x + cos(b) * rx, y = cy + sin(b) * ry, fl = 0.78 + 0.3 * sin(t * 24 + i * 2.3 + s), L = (30 + 20 * v) * fl * eo(k), m = [1, 0.7, 0.36][pass], dx = cos(b) * 0.42, w = 11 * m;
      c.fillStyle = rgba([p.c2, p.c, p.c3][pass], f * [0.95, 0.95, 1][pass]); c.beginPath(); c.moveTo(x - w, y + 5 * m); c.quadraticCurveTo(x - w * 1.25 + dx * L * 0.4, y - L * 0.5 * m, x + dx * L + sin(t * 17 + i) * 5, y - L * m); c.quadraticCurveTo(x + w * 1.25 + dx * L * 0.4, y - L * 0.4 * m, x + w, y + 5 * m); c.quadraticCurveTo(x, y + 12 * m, x - w, y + 5 * m); c.fill();
    }
    for (let i = 0; i < 12; i++) { const s = (t * 1.2 + H(i, 2)) % 1; if (s < up) prop(c, 'ember', o.x + (H(i, 4) - 0.5) * rx * 2.6, o.g - s * o.s * 1.45, 5 + 3 * H(i, 1), -PI / 2, p, f * (1 - s)); }
    if (t > p.h) { const k = eo(seg(t, p.h, d)); ink(c, () => ell(c, o.x, o.g, o.s * (0.5 + 0.7 * k), o.s * 0.26 * (0.5 + 0.7 * k)), 6 * (1 - k) + 1, p, f * (1 - k)); }
  };
  // 静水: rough rings settle into a flat mirror that holds a sky of stars
  ARCH.d_mirror = (c, t, d, e, p) => {
    const o = user(e), f = bell(t / d, 0.1, 0.18), still = es(seg(t, 0.1, p.h)), RX = o.s * 1.08, RY = o.s * 0.31, y = o.g + 2;
    ell(c, o.x, y, RX, RY); const g = c.createRadialGradient(o.x, y, 10, o.x, y, RX); g.addColorStop(0, rgba('#3a2f8c', 0.92 * f)); g.addColorStop(1, rgba('#141245', 0.92 * f)); c.fillStyle = g; c.fill();
    ink(c, () => ell(c, o.x, y, RX, RY), 4, p, f);
    for (let i = 0; i < 4; i++) { const r = ((i + 1) / 5 + t * 0.35 * (1 - still)) % 1, am = (1 - still) * 11, P = curve(48, (s) => { const b = s * TAU; return [o.x + cos(b) * RX * r, y + sin(b) * RY * r + sin(b * 7 + t * 22 + i) * am * r]; }); c.strokeStyle = rgba(i % 2 ? p.c3 : p.c, f * (1 - still) * 0.95); c.lineWidth = 4; trace(c, P); c.stroke(); }
    c.save(); ell(c, o.x, y, RX - 3, RY - 2); c.clip(); for (let i = 0; i < 24; i++) { const b = i * 2.4, r = Math.sqrt((i + 0.5) / 24); spiky(c, o.x + cos(b) * RX * r * 0.93, y + sin(b) * RY * r * 0.88, 4, 1.5, (4 + 5 * H(i, 2)) * still, 0, rgba(i % 3 ? W : '#ffe9a8', f * still * (0.7 + 0.3 * sin(t * 7 + i)))); } c.restore();
    for (let i = 0; i < 3; i++) { const k = seg(t, p.h - 0.08 + i * 0.09, d - 0.05), x = o.x + (i - 1) * o.s * 0.62, yy = y - eo(k) * o.s * (i === 1 ? 1.24 : 0.92); if (k <= 0) continue; const a = bell(k, 0.12, 0.25); c.strokeStyle = rgba(p.c3, 0.7 * a); c.lineWidth = 2.5; trace(c, [[x, y], [x, yy + 14]]); c.stroke(); prop(c, 'star', x, yy, 15, 0, p, a); } // three stars rise: three stats
  };
  // 以毒养身: a purple drop goes down, a green pulse comes back
  ARCH.d_dose = (c, t, d, e, p) => {
    const o = user(e), h = p.h, f = 1 - seg(t, d - 0.2, d), fl = h * 0.62, k = t / fl, V = { c: '#a44fd0', c2: '#3f1a5a', c3: '#e6b2ff' }, mx = o.x + o.s * 0.14 * e.dir, my = o.y - o.s * 0.24;
    if (k < 1) { const y0 = my - o.s * 0.95, y = mix(y0, my, ei(k)); ell(c, mx, y0 - 16, 15 * (1 - k * 0.3), 7); shape(c, V.c, V.c2, 4); prop(c, 'drop', mx, y, 23 * min(1, 0.4 + k * 3) * (1 - 0.35 * seg(k, 0.8, 1)), PI / 2, V); }
    else {
      const g = seg(t, fl, h); if (g < 1) for (let i = 0; i < 3; i++) { const q = cl(g * 1.5 - i * 0.2); if (q > 0) { const y = mix(my, o.g - 14, q); ink(c, () => ell(c, o.x, y, o.s * (0.16 + 0.2 * sin(PI * q)), 9), 5, V, 1 - ei(q)); } } // the swallow travels down
      const w = t - h; if (w > 0) {
        for (let i = 0; i < 3; i++) { const q = seg(w, i * 0.1, i * 0.1 + 0.42); if (q > 0 && q < 1) ink(c, () => ell(c, o.x, o.y, o.s * (0.2 + 0.75 * eo(q)), o.s * (0.2 + 0.62 * eo(q))), 11 * (1 - q) + 2, { c: '#7fdc4a', c2: '#2c6a24', c3: '#f0ffc0' }, (1 - ei(q)) * f); }
        glow(c, o.x, o.y, o.s * 0.75, '#8fe04e', 0.75 * f * bell(seg(w, 0, 0.6), 0.15, 0.6));
        for (let i = 0; i < 9; i++) { const s = seg(w, i * 0.02, 0.5 + 0.2 * H(i, 1)); prop(c, 'plus', o.x + (i / 8 - 0.5) * o.s * 1.15, o.g - o.s * (0.1 + 1.05 * s * (0.7 + 0.4 * H(i, 2))), 9 + 5 * H(i, 3), 0, { c: '#3f9a3a', c2: '#2c6a24', c3: '#f0ffc0' }, bell(s, 0.15, 0.3)); }
        for (let i = 0; i < 4; i++) { const s = seg(w, 0.12 + i * 0.06, d - h); if (s > 0 && s < 1) prop(c, 'bubble', o.x + (i - 1.5) * 34 + sin(t * 9 + i) * 4, o.y - o.s * 0.35 - s * 44, 7 + 3 * H(i, 6), 0, V, f * (1 - s * 0.4)); } // and the poison that stays
      }
    }
  };
  // 周行不息: three lamp rings roll once round the user and end where they began
  ARCH.d_round = (c, t, d, e, p) => {
    const o = user(e), f = bell(t / d, 0.08, 0.16), go = es(seg(t, 0.04, p.h + 0.12)), RX = o.s * 0.86, RY = o.s * 0.27, y = o.g - 16, pos = (b) => [o.x + cos(b) * RX * e.dir, y + sin(b) * RY];
    c.strokeStyle = rgba(BRASS.c2, 0.6 * f); c.lineWidth = 9; ell(c, o.x, o.g + 4, RX, RY); c.stroke(); c.strokeStyle = rgba(BRASS.c3, 0.75 * f); c.lineWidth = 3; c.setLineDash([12, 9]); c.stroke(); c.setLineDash([]);
    for (let i = 0; i < 12; i++) { const b = i * TAU / 12, [x, yy] = pos(b), on = go * 12 > i; c.fillStyle = on ? BRASS.c3 : BRASS.c2; c.globalAlpha = f; c.beginPath(); c.arc(x, yy + 20, on ? 5 : 3, 0, TAU); c.fill(); if (on) glow(c, x, yy + 20, 16, BRASS.c, 0.7 * f); c.globalAlpha = 1; } // the lap is counted on the ground
    const hoops = [0, 1, 2].map((i) => { const b = i * TAU / 3 + go * TAU + 0.5; return { b, z: sin(b), i }; }).sort((a, b) => a.z - b.z);
    for (const q of hoops) {
      const tr = curve(16, (s) => { const z = pos(q.b - 1.25 * (1 - s) * sin(PI * cl(go))); return [z[0], z[1] - 14]; }); ribbon(c, tr, 12, rgba(BRASS.c2, 0.45 * f), (s) => s); ribbon(c, tr, 7, rgba(p.c3, 0.8 * f), (s) => s);
      const [x, yy] = pos(q.b); lampRing(c, x, yy - 14, o.s * (0.2 + 0.035 * q.z), 0.38 + 0.6 * abs(sin(q.b)), 0, p, f * (q.z < -0.55 ? 0.6 : 1), 0.8, q.b * 3);
    }
    const w = seg(t, p.h, d); if (w > 0) { glow(c, o.x, o.y, o.s * 0.8, p.c, 0.6 * f * sin(PI * w)); for (let i = 0; i < 8; i++) { const s = seg(t, p.h - 0.05 + i * 0.02, d); prop(c, 'plus', o.x + (H(i, 4) - 0.5) * o.s * 1.1, o.g - o.s * (0.2 + 0.95 * s), 8 + 5 * H(i, 2), 0, { c: '#4fae7c', c2: '#2a6a48', c3: '#eafff0' }, bell(s, 0.15, 0.3)); } }
  };

  // ---------------- from the user to the foe ----------------
  // 六拍: six places in the bar, four are struck, two stay empty
  ARCH.d_beat = (c, t, d, e, p) => {
    const o = foe(e), f = bell(t / d, 0.06, 0.18), y0 = o.y - o.s * 0.86, X = (i) => o.x + (i - 2.5) * 36 * e.dir, Y = (i) => y0 - sin(PI * (i + 0.5) / 6) * 17;
    ink(c, () => trace(c, curve(12, (s) => [X(s * 6 - 0.5), y0 + 20 - sin(PI * s) * 17])), 3, p, 0.9 * f);
    for (let i = 0; i < 6; i++) {
      const q = t - i * p.gap, on = q > 0, rest = i >= 4, pop = on ? 1 - eo(seg(q, 0, 0.16)) : 0; c.globalAlpha = f;
      if (rest) { c.setLineDash([5, 5]); ell(c, X(i), Y(i), 11 + 4 * pop, 11 + 4 * pop); c.fillStyle = rgba(p.c2, 0.45); c.fill(); c.strokeStyle = p.c3; c.lineWidth = 3; c.stroke(); c.setLineDash([]); }
      else { ell(c, X(i), Y(i) + 12 * pop, 12 + 9 * pop, 12 + 5 * pop); shape(c, on ? '#ff9a4a' : p.c3, p.c2, 3.5); if (on && q < 0.2) { c.strokeStyle = rgba(W, 1 - q / 0.2); c.lineWidth = 4; ell(c, X(i), Y(i), 14 + q * 130, 14 + q * 130); c.stroke(); } }
      c.globalAlpha = 1;
      if (on && !rest) { // the tap itself: a flat palm-wide mark that jumps round the body
        const [dx, dy] = [[-34, -26], [30, -6], [-26, 26], [20, 6]][i], x = o.x + dx * e.dir, y = o.y + dy, k = seg(q, 0, 0.24), R = (i === 3 ? 60 : 44) * (0.5 + 0.6 * eo(k)), a = 1 - ei(k);
        if (a > 0) { glow(c, x, y, R * 1.6, p.c, 0.6 * a); spiky(c, x, y, 7, R * 0.52, R, i, rgba(p.c2, a)); spiky(c, x, y, 7, R * 0.42, R * 0.82, i, rgba('#ffb35e', a)); spiky(c, x, y, 7, R * 0.24, R * 0.5, i, rgba(W, a)); }
      }
    }
  };
  // 后发: everything holds still while a thin circle closes; then one white blow
  ARCH.d_still = (c, t, d, e, p) => {
    const o = user(e), h = p.h, b = foe(e);
    if (t < h) {
      const k = t / h, a = min(1, k * 6), ax = o.x + e.offset.dx, ay = o.y + e.offset.dy; veil(c, '#05060f', 0.5 * a);
      for (let i = 0; i < 3; i++) { const r = o.s * mix(1.05 - i * 0.14, 0.36, ei(k)), z = TAU * (1 - k) + 0.02; c.strokeStyle = rgba(i ? '#aeb8d8' : W, a * (1 - i * 0.28)); c.lineWidth = 4.5 - i * 1.3; c.lineCap = 'round'; ell(c, ax, ay, r, r, -PI / 2 + i * 2.1, 0, z); c.stroke(); }
      for (let i = 0; i < 16; i++) { const x = mix(o.x - 120, b.x + 90, H(i, 1)), y = mix(120, 430, H(i, 2)); c.fillStyle = rgba(W, 0.75 * a); c.beginPath(); c.arc(x, y, 1.8 + 1.6 * H(i, 3), 0, TAU); c.fill(); } // dust that has stopped in the air
      return;
    }
    const q = t - h, k = seg(q, 0, d - h), a = 1 - ei(k), R = 95 * e.S; veil(c, W, 0.75 * (1 - seg(q, 0, 0.1))); veil(c, '#05060f', 0.5 * (1 - seg(q, 0.04, 0.3)));
    const L = 420 * eo(seg(q, 0, 0.14)), w = 34 * (1 - eo(seg(q, 0.05, 0.4))); for (const [m, col] of [[1.5, '#1d2036'], [1, W]]) poly(c, [[b.x - L * m, b.y], [b.x, b.y - w * m], [b.x + L * m, b.y], [b.x, b.y + w * m]], rgba(col, a));
    spiky(c, b.x, b.y, 6, R * 0.5, R * (0.9 + 0.5 * eo(k)), 0.26, rgba('#1d2036', a)); spiky(c, b.x, b.y, 6, R * 0.4, R * (0.72 + 0.45 * eo(k)), 0.26, rgba(p.c, a)); spiky(c, b.x, b.y, 6, R * 0.32, R * (0.56 + 0.4 * eo(k)), 0.26, rgba(W, a));
    for (let i = 0; i < 2; i++) { const z = eo(seg(q, i * 0.05, 0.42 + i * 0.05)); c.strokeStyle = rgba(i ? p.c : W, 1 - z); c.lineWidth = 13 * (1 - z) + 1; ell(c, b.x, b.y, R * 2 * z, R * 1.7 * z); c.stroke(); }
    sparks(c, b.x, b.y, q, 0.5, 20, R * 2.3, { c: '#ffe9b8', c3: W }, 8);
  };
  // 孤注: every light on the field runs into one point, and the point is thrown
  ARCH.d_allin = (c, t, d, e, p) => {
    const g0 = p.h - 0.17, M = [e.M.x, e.M.y - 6], B = e.B;
    if (t < g0) {
      const k = t / g0; for (let i = 0; i < 46; i++) { const s = seg(k, H(i, 1) * 0.55, H(i, 1) * 0.55 + 0.45); if (s <= 0 || s >= 1) continue; const b = i * 2.4, r = 320 + 330 * H(i, 2), q = 1 - ei(s), P = curve(6, (v) => { const z = min(1, q + 0.16 * (1 - v) * s), an = b + (1 - z) * 0.9; return [M[0] + cos(an) * r * z, M[1] + sin(an) * r * z * 0.75]; }); ribbon(c, P, 5 + 4 * H(i, 3), rgba(i % 3 ? p.c : p.c3, min(1, s * 3)), (v) => v); c.fillStyle = W; c.beginPath(); c.arc(P[6][0], P[6][1], 3, 0, TAU); c.fill(); }
      const r = 9 + 30 * es(k) - 17 * seg(k, 0.86, 1); glow(c, M[0], M[1], r * 3.6, p.c, 0.95); c.beginPath(); c.arc(M[0], M[1], r * 1.18, 0, TAU); shape(c, '#e08a2a'); c.beginPath(); c.arc(M[0], M[1], r, 0, TAU); shape(c, p.c); c.beginPath(); c.arc(M[0], M[1], r * 0.62, 0, TAU); shape(c, W);
      if (k > 0.86) { const z = seg(k, 0.86, 1); c.strokeStyle = rgba(W, 1 - z); c.lineWidth = 5; ell(c, M[0], M[1], 90 * (1 - z) + 14, 90 * (1 - z) + 14); c.stroke(); }
    } else if (t < p.h) {
      const s = ei(seg(t, g0, p.h)) * 0.8 + seg(t, g0, p.h) * 0.2, X = (v) => [mix(M[0], B.x, v), mix(M[1], B.y, v)], P = curve(10, (v) => X(max(0, s - 0.6 * (1 - v)))), [x, y] = X(s); ribbon(c, P, 38, '#c8641e', (v) => v); ribbon(c, P, 27, p.c, (v) => v); ribbon(c, P, 14, W, (v) => v); glow(c, x, y, 110, p.c3, 1); c.beginPath(); c.arc(x, y, 27, 0, TAU); shape(c, W, p.c, 6);
    }
    if (t > g0) { const a = e.A, z = seg(t, p.h + 0.05, p.h + 0.4) * (1 - seg(t, d - 0.18, d)); puff(c, a.x, a.y, e.sA * 0.6, '#3a3350', 0.42 * z); } // the user is left dim
  };
  // 借枝: a branch bends under the weight and lets go
  ARCH.d_twig = (c, t, d, e, p) => {
    const o = user(e), h = p.h, rel = h * 0.5, bend = t < rel ? es(t / rel) : -0.55 * cos((t - rel) * 26) * Math.exp(-(t - rel) * 6), f = bell(t / d, 0.05, 0.25), D = e.dir, x0 = o.x - o.s * 0.62 * D, y0 = o.g + 10, L = o.s * 1.02;
    const P = curve(20, (s) => { const an = 0.62 - s * (0.35 + bend * 0.95); return [x0 + D * L * s * cos(an * 0.9), y0 - L * s * sin(an) * (1 - 0.25 * s) - 6 * s]; });
    const pr = (s) => 1 - 0.62 * s; c.globalAlpha = f; ribbon(c, P, 13, '#4a2c18', pr); ribbon(c, P, 8.5, '#a8743e', pr); ribbon(c, P.map((q) => [q[0], q[1] - 3]), 2.5, '#e6bd80', pr);
    for (const [j, s, r] of [[6, -1, 15], [9, 1, 17], [12, -1, 19], [15, 1, 19], [18, -1, 21], [20, 1, 24]]) { const q = P[j], b = Math.atan2(P[min(20, j)][1] - P[j - 2][1], P[min(20, j)][0] - P[j - 2][0]); prop(c, 'leaf', q[0] + cos(b + s * 0.8) * r, q[1] + sin(b + s * 0.8) * r, r * 0.95, b + s * 0.8, p, f); }
    c.globalAlpha = 1; const q = t - rel; if (q > 0) {
      const T = P[20], a = 1 - seg(q, 0, 0.3); for (let i = 0; i < 3; i++) { c.strokeStyle = rgba(i ? p.c : p.c3, a); c.lineWidth = 6 - i; ell(c, T[0], T[1], 24 + i * 15 + q * 120, 24 + i * 15 + q * 120, 0, D > 0 ? -1.3 : PI - 0.4, D > 0 ? 0.4 : PI + 1.3); c.stroke(); } // the twang
      const k = eo(seg(q, 0, h - rel)), v = seg(t, h - 0.02, h + 0.28), J = curve(18, (s) => { const z = mix(ei(v), k, s); return [mix(o.x, e.B.x, z), mix(o.y, e.B.y, z) - sin(PI * z) * 74]; });
      if (v < 1) { ribbon(c, J, 24, rgba(p.c2, 0.85), (s) => s * (1 - s ** 9)); ribbon(c, J, 17, p.c, (s) => s * (1 - s ** 9)); ribbon(c, J, 7, p.c3, (s) => s * (1 - s ** 9)); }
      for (let i = 0; i < 8; i++) { const s = H(i, 2) * k, w = seg(q, s * 0.2, s * 0.2 + 0.45); if (w > 0 && w < 1) prop(c, 'leaf', mix(o.x, e.B.x, s) + sin(t * 8 + i) * 10, mix(o.y, e.B.y, s) - sin(PI * s) * 74 + 70 * w * w + (H(i, 5) - 0.5) * 30, 11, t * 7 + i, p, 1 - w); }
    }
  };
  // 根音: one low wave goes through the ground, and roots shake up round the foe
  ARCH.d_rootnote = (c, t, d, e, p) => {
    const f = 1 - seg(t, d - 0.25, d), h = p.h, k = es(seg(t, 0, h)), o = foe(e), x0 = e.A.x, y0 = e.gA + 8, x1 = e.B.x + 46 * e.dir, y1 = e.gB + 12, v = seg(t, h * 0.8, d - 0.15);
    for (let j = 0; j < 3; j++) { const P = curve(60, (s) => { const z = mix(v * 0.92, max(v * 0.92, k), s), am = (26 - j * 7) * bell(s, 0.18, 0.22); return [mix(x0, x1, z), mix(y0, y1, z) + (j - 1) * 13 - abs(sin(z * 15 - t * 9)) * am]; }); ribbon(c, P, 8 - j, rgba(p.c2, 0.95 * f), (s) => bell(s, 0.1, 0.1)); ribbon(c, P, 4.6 - j * 0.7, rgba([p.c3, p.c, p.c][j], f), (s) => bell(s, 0.1, 0.1)); }
    for (let i = 0; i < 9; i++) { const s = (i + 0.5) / 9; if (s < k && s > v * 0.92 - 0.1) { const q = k - s, x = mix(x0, x1, s), y = mix(y0, y1, s); puff(c, x, y - 8 - q * 26, 15, '#a98a58', 0.7 * f * (1 - min(1, q * 1.8))); } }
    const z = t - h * 0.86; if (z > 0) for (let i = 0; i < 7; i++) { // roots, thick at the ground, curling in at the top
      const s = (i / 6 - 0.5) * 2, u = eo(seg(z, abs(s) * 0.04, 0.17 + abs(s) * 0.04)), L = o.s * (1.02 - 0.3 * (1 - abs(s))) * u, sh = sin(t * 62 + i * 2) * 5 * (1 - seg(z, 0.1, 0.55)), x = o.x + s * o.s * 0.6;
      const P = curve(14, (q) => [x + s * 16 * sin(q * PI) - s * 32 * q * q * q + sh * q, o.g + 14 - (1 - abs(s)) * -6 - L * q + (q > 0.8 ? (q - 0.8) * 46 : 0)]), pr = (q) => 1 - 0.86 * q; c.globalAlpha = f; ribbon(c, P, 12, '#2c1d12', pr); ribbon(c, P, 8, '#7d5a34', pr); ribbon(c, P, 3, p.c, pr); c.globalAlpha = 1;
      if (i % 2) prop(c, 'leaf', P[9][0], P[9][1], 9, s, p, f * u);
    }
    if (z > 0) for (let i = 0; i < 3; i++) { const q = seg(z, i * 0.09, 0.4 + i * 0.09); if (q > 0 && q < 1) ink(c, () => ell(c, o.x, o.g + 6, o.s * 1.15 * eo(q), o.s * 0.32 * eo(q)), 7 * (1 - q) + 1, p, 1 - q); }
  };
  // 一瓢: a ladle tips, one body of water crosses in one arc
  ARCH.d_ladle = (c, t, d, e, p) => {
    const D = e.dir, h = p.h, th = h * 0.36, k = seg(t, th, h), x0 = e.M.x + 14 * D, y0 = e.M.y - 26, sw = t < th ? mix(0.35, -0.5, es(seg(t, 0, th * 0.75))) : mix(-0.5, 1.25, eo(seg(t, th - 0.02, th + 0.12))), f = bell(t / (h + 0.22), 0.1, 0.22);
    if (f > 0) { c.save(); c.translate(x0, y0); c.scale(D, 1); c.rotate(sw); c.globalAlpha = f; c.lineCap = 'round'; for (const [w, q] of [[15, '#4a2c18'], [8.5, '#c08a4e']]) { c.strokeStyle = q; c.lineWidth = w; trace(c, [[-84, -46], [-14, -4]]); c.stroke(); } c.beginPath(); c.arc(8, 0, 29, 0, PI); c.closePath(); shape(c, '#a8703a', '#4a2c18', 5); if (t < th) { ell(c, 8, 0, 25, 7); shape(c, p.c3, p.c2, 2.5); } c.restore(); }
    const X = (s) => [mix(x0 + 14 * D, e.B.x, s), mix(y0, e.B.y, s) - sin(PI * s) * 118];
    if (k > 0 && k < 1) { const P = curve(20, (s) => X(max(0, k - (0.34 * sin(PI * min(1, k + 0.12)) + 0.06) * (1 - s)))), w = 31 * e.S, pr = (s) => Math.pow(s, 0.8) * (s > 0.86 ? Math.sqrt(max(0, 1 - ((s - 0.86) / 0.14) ** 2)) : 1); ribbon(c, P, w + 5, p.c2, pr); ribbon(c, P, w, p.c, pr); ribbon(c, P.map((q) => [q[0], q[1] - w * 0.3]), w * 0.34, p.c3, pr); for (let i = 0; i < 6; i++) { const s = max(0, k - 0.08 - 0.07 * i), q = X(s); prop(c, 'drop', q[0], q[1] + 26 + 8 * H(i, 2), 6 + 3 * H(i, 4), 1.2, p, 0.95); } }
    const q = t - h; if (q > 0) { // it lands as one flower of water
      const o = foe(e), u = eo(seg(q, 0, 0.2)), a = 1 - ei(seg(q, 0.12, d - h)); for (let i = 0; i < 9; i++) { const s = (i / 8 - 0.5) * 2, L = o.s * (0.86 - 0.36 * abs(s)) * u, P = curve(8, (v) => [o.x + s * o.s * (0.12 + 0.72 * v * u), o.y + o.s * 0.14 - L * sin(v * PI * (0.52 + 0.3 * abs(s))) + q * q * 260 * v]); ribbon(c, P, 15, rgba(p.c2, a), (v) => 1 - v * 0.75); ribbon(c, P, 11, rgba(p.c, a), (v) => 1 - v * 0.75); ribbon(c, P, 4, rgba(p.c3, a), (v) => 1 - v * 0.75); prop(c, 'drop', P[8][0], P[8][1], 8, s > 0 ? 0.9 : 2.2, p, a); }
      ink(c, () => ell(c, o.x, o.g + 4, o.s * 0.95 * eo(seg(q, 0.03, 0.4)), o.s * 0.26 * eo(seg(q, 0.03, 0.4))), 6, p, 1 - seg(q, 0.05, 0.42)); sparks(c, o.x, o.y, q, 0.42, 14, o.s, p, 5, true);
    }
  };
  // 退潮时: a sheet of water lies behind the foe and is pulled back past it
  ARCH.d_ebb = (c, t, d, e, p) => {
    const D = e.dir, h = p.h, f = bell(t / d, 0.1, 0.2), pull = es(seg(t, h * 0.35, d - 0.06)), X = (s) => mix(e.B.x + 150 * D, e.A.x - 20 * D, s), Y = (s) => mix(e.gB - 4, e.gA + 14, cl((s - 0.2) / 0.8));
    for (let j = 0; j < 4; j++) { // four fronts, each a long curl of water open towards the user
      const s = pull * 1.16 - j * 0.115; if (s < 0 || s > 1.02) continue; const x = X(s), y = Y(s), z = (1 - j * 0.16) * (0.75 + 0.45 * s) * e.S, a = f * (1 - seg(s, 0.8, 1.02)) * min(1, s * 9 + 0.2);
      c.save(); c.translate(x, y); c.scale(-D * z, z); c.globalAlpha = a; const hh = 92 - j * 10;
      const body = (m, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(-190, 10); c.bezierCurveTo(-110, 4, -64, -hh * 0.5 * m, -26, -hh * 0.94 * m); c.bezierCurveTo(2, -hh * 1.16 * m, 42, -hh * 0.98 * m, 38, -hh * 0.62 * m); c.bezierCurveTo(24, -hh * 0.8 * m, 6, -hh * 0.66 * m, 8, -hh * 0.36 * m); c.quadraticCurveTo(14, 0, 50, 12); c.closePath(); c.fill(); };
      body(1.1, p.c2); body(0.96, j % 2 ? '#6cc4f6' : p.c); c.strokeStyle = p.c3; c.lineWidth = 4; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-150 + i * 26, 2 - i * 3); c.quadraticCurveTo(-60 + i * 8, -hh * (0.18 + 0.14 * i), -24 + i * 6, -hh * (0.52 + 0.13 * i)); c.stroke(); }
      for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? W : p.c3; c.beginPath(); c.arc(38 - i * 11, -hh * (0.66 + 0.34 * sin(PI * (i + 1) / 8)) + sin(t * 20 + i) * 3, 7 + 4 * H(i, 2), 0, TAU); c.fill(); } c.restore();
    }
    for (let i = 0; i < 14; i++) { const s = seg(t, 0.05 + H(i, 1) * 0.3, 0.42 + H(i, 1) * 0.36); if (s <= 0 || s >= 1) continue; const q = H(i, 2) * 0.4 + s * 0.5, x = X(q), y = Y(q) + (H(i, 3) - 0.5) * 34 + 8, L = 70 * sin(PI * s); ribbon(c, [[x + L * D, y], [x, y]], 5, rgba(p.c2, 0.7 * f), (v) => v); ribbon(c, [[x + L * D, y], [x, y]], 3, rgba(i % 2 ? W : p.c3, f), (v) => v); }
    const q = t - h; sparks(c, e.B.x - 20 * D, e.B.y, q, 0.42, 14, 100, p, 4);
  };
  // 剪烛: scissors take the wick, the flame leaps, smoke hangs before the eyes
  ARCH.d_wick = (c, t, d, e, p) => {
    const o = foe(e), D = e.dir, h = p.h, x = o.x - o.s * 0.52 * D, gy = o.g + 14, top = gy - o.s * 0.6, cut = h * 0.72, f = bell(t / d, 0.08, 0.2), a = f;
    c.globalAlpha = a; c.beginPath(); c.rect(x - 13, top, 26, gy - top); shape(c, '#fff0d8', '#8a4a34', 4); c.beginPath(); c.moveTo(x - 13, top + 2); c.quadraticCurveTo(x - 17, top + 24, x - 7, top + 26); c.quadraticCurveTo(x - 3, top + 12, x + 4, top + 4); c.closePath(); shape(c, W, '#8a4a34', 2.5); ell(c, x, gy, 30, 9); shape(c, BRASS.c, BRASS.c2, 4); c.globalAlpha = 1;
    const flick = t < cut ? 0.7 + 0.25 * sin(t * 40) : mix(0.3, 2.5, eo(seg(t, cut, h + 0.03))) * (1 - 0.72 * seg(t, h + 0.08, d)), L = 34 * flick, lean = t < cut ? 0 : 46 * D * seg(t, cut, h) * (1 - seg(t, h + 0.1, h + 0.3));
    for (const [m, col] of [[1.25, p.c2], [1, p.c], [0.6, p.c3], [0.26, W]]) { const w = 15 * m * (0.75 + 0.35 * flick); c.fillStyle = rgba(col, f); c.beginPath(); c.moveTo(x, top - 2); c.bezierCurveTo(x - w * 1.5, top - L * 0.35 * m, x - w * 0.4 + lean * 0.4, top - L * 1.0 * m, x + lean * m + sin(t * 23) * 4, top - 6 - L * 1.75 * m); c.bezierCurveTo(x + w * 0.7 + lean * 0.5, top - L * 0.9 * m, x + w * 1.5, top - L * 0.35 * m, x, top - 2); c.fill(); }
    glow(c, x + lean * 0.5, top - L, 50 + 60 * flick, p.c, 0.6 * f);
    const sa = min(1, t / 0.1) * (1 - seg(t, cut + 0.12, cut + 0.3)); if (sa > 0) { // the scissors, coming from the user's side
      const op = 0.5 * (1 - es(seg(t, cut * 0.45, cut))) + 0.05, sx = x - 8 * D - 26 * D * (1 - es(seg(t, 0, cut * 0.5))), sy = top - 12; c.save(); c.translate(sx, sy); c.scale(D, 1); c.globalAlpha = sa;
      for (const s of [-1, 1]) { c.save(); c.translate(-34, 0); c.rotate(s * op); poly(c, [[-10, -4 * s], [54, -1.5 * s], [58, 0], [-10, 6 * s]], '#dfe7f2', '#2f3850', 3); c.beginPath(); c.arc(-28, 11 * s, 13, 0, TAU); c.strokeStyle = '#2f3850'; c.lineWidth = 10; c.stroke(); c.strokeStyle = '#d6493a'; c.lineWidth = 5; c.stroke(); c.restore(); } c.beginPath(); c.arc(-34, 0, 4, 0, TAU); shape(c, BRASS.c, '#2f3850', 2); c.restore();
      const g = 1 - abs(t - cut) / 0.09; if (g > 0) { spiky(c, x, top - 14, 4, 5, 62 * g, 0.4, W, '#8fb0d8', 2); }
    }
    if (t > h) for (let i = 0; i < 4; i++) { const k = seg(t, h + i * 0.04, d), y = o.y - o.s * (0.36 - 0.13 * i), P = curve(18, (s) => [o.x + D * (s - 0.5) * o.s * 1.25 * eo(k), y + sin(s * 8 + t * 5 + i) * 9 - k * 14]); ribbon(c, P, 14, rgba('#3a3040', 0.72 * f)); ribbon(c, P, 9, rgba('#9a8c98', 0.9 * f)); }
  };
  // 引雷针: the rod plants itself, then the bolt finds it
  ARCH.d_rod = (c, t, d, e, p) => {
    const o = foe(e), h = p.h, pl = h * 0.5, k = ei(seg(t, 0, pl)), f = 1 - seg(t, d - 0.2, d), L = o.s * 1.25, x = o.x, base = mix(o.g - 420, o.g + 10, k), top = base - L, q = t - pl, sw = q > 0 ? sin(q * 70) * 4 * Math.exp(-q * 14) : 0;
    c.globalAlpha = f; if (k < 1) for (const s of [-1, 0, 1]) { c.strokeStyle = rgba(p.c3, 0.7); c.lineWidth = 3; trace(c, [[x + s * 13, top - 20], [x + s * 13, top - 120]]); c.stroke(); }
    c.save(); c.translate(x, base); c.rotate(sw * 0.02); poly(c, [[-5, -L], [5, -L], [6, -14], [0, 4], [-6, -14]], '#8b97b4', '#262c48', 4); poly(c, [[-9, -L + 2], [0, -L - 34], [9, -L + 2]], BRASS.c, '#262c48', 3.5); for (const s of [0.24, 0.42]) { ell(c, 0, -L * (1 - s), 15, 6); shape(c, BRASS.c, '#262c48', 3.5); } c.restore(); c.globalAlpha = 1;
    if (q > 0 && q < 0.3) for (const s of [-1, 1]) puff(c, x + s * (12 + q * 150), o.g + 6, 18, '#d6c49a', 0.75 * (1 - q / 0.3));
    if (q > 0 && t < h) { const z = seg(t, pl, h); for (let i = 0; i < 3; i++) arcLine(c, zigzag(x, top - 30, x + (i - 1) * 46, top - 62 - 20 * H(i, 2), 9, Math.floor(t * 24) + i, 4), 1.8, p, z); glow(c, x, top - 32, 46 * z, p.c, 0.9); }
    const b = t - h; if (b > 0 && b < 0.42) {
      const a = 1 - ei(b / 0.42), sd = Math.floor(b / 0.055), y0 = top - 32; arcLine(c, zigzag(x + 60 * -e.dir, -14, x, y0, 30, sd, 5), 11 * e.S, p, a); arcLine(c, zigzag(x, y0, x, o.g, 13, sd + 3, 9), 8 * e.S, p, a); // sky to tip, tip to ground
      for (let i = 0; i < 6; i++) { const an = PI * (i + 0.5) / 6; arcLine(c, zigzag(x, o.g + 4, x + cos(an) * o.s * 1.05, o.g + 4 + sin(an) * 34, 9, sd + i, 6), 3, p, a); }
      glow(c, x, o.y, o.s * 0.95, p.c, 0.8 * a); veil(c, p.c3, 0.32 * (1 - seg(b, 0, 0.1))); spiky(c, x, y0, 6, 8, 40, sd, rgba(W, a), rgba(p.c, a), 3); sparks(c, x, o.g - 8, b, 0.42, 14, 120, p, 6, true);
    }
  };
  // 踩静电: feet scuffing on the spot, charge crawling along the ground, one snap
  ARCH.d_carpet = (c, t, d, e, p) => {
    const D = e.dir, h = p.h, run = seg(t, 0, h), o = user(e);
    for (let i = 0; i < 7; i++) { const s = i / 7, q = t - s * h * 0.9; if (q < 0 || q > 0.3) continue; const a = 1 - q / 0.3, z = i < 3 ? 0.03 * i : (i - 2) / 5 * 0.78, x = mix(o.x, e.B.x, z) + (i % 2 ? 26 : -12) * D, y = mix(e.gA, e.gB, z) + (i % 2 ? 12 : -2); // each step leaves a skid and two hairs of light
      ribbon(c, [[x - 66 * D, y + 2], [x, y]], 9, rgba(p.c2, a), (v) => v); ribbon(c, [[x - 58 * D, y + 2], [x, y]], 5.5, rgba(p.c3, a), (v) => v); for (const j of [0, 1, 2]) { const sd = i * 5 + j + Math.floor(t * 26), an = -PI / 2 - D * (0.3 + 0.55 * j); arcLine(c, zigzag(x, y, x + cos(an) * 44, y + sin(an) * 40, 8, sd, 4), 2.1, p, a); } }
    if (run < 1) for (let i = 0; i < 6; i++) { const x = o.x + e.offset.dx, y = o.y + e.offset.dy, b = H(i, Math.floor(t * 22)) * TAU; prop(c, 'zap', x + cos(b) * o.s * 0.45, y + sin(b) * o.s * 0.4, 9, b, p, 1); }
    const q = t - h; if (q > 0) { const x = e.B.x - 30 * D, y = e.B.y, a = 1 - ei(seg(q, 0, 0.24)), sd = Math.floor(q / 0.05); if (a > 0) { arcLine(c, zigzag(x - 74 * D, y + 16, x + 26 * D, y - 6, 20, sd, 5), 6.5, p, a); spiky(c, x + 24 * D, y - 6, 8, 12, 62 * (0.7 + q * 2), 0.2, rgba(p.c2, a)); spiky(c, x + 24 * D, y - 6, 8, 10, 50 * (0.7 + q * 2), 0.2, rgba(p.c, a)); spiky(c, x + 24 * D, y - 6, 8, 7, 28, 0.2, rgba(W, a)); } for (let i = 0; i < 7; i++) { const b = i * TAU / 7, r = 40 + 190 * q; if (q < 0.34) prop(c, 'zap', x + 24 * D + cos(b) * r, y - 6 + sin(b) * r * 0.8, 10, b, p, 1 - q / 0.34); } }
  };
  // 压舱石: a squared stone on a rope comes down and stays down
  ARCH.d_block = (c, t, d, e, p) => {
    const o = foe(e), h = p.h, k = seg(t, 0, h), q = t - h, f = 1 - seg(t, d - 0.2, d), w = o.s * 0.5, hh = o.s * 0.62, sink = q > 0 ? 12 * eo(seg(q, 0, 0.3)) : 0, y = mix(-80, o.y + o.s * 0.14, ei(k)) + sink, sq = q > 0 ? 0.08 * sin(min(1, q / 0.14) * PI) : 0;
    if (q > 0) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const v = eo(seg(q, 0, 0.4)); puff(c, o.x + s * (w * 0.9 + (30 + i * 26) * v), o.g + 4 - i * 5 * v, 20 + 14 * v, '#e6cfa4', 0.8 * (1 - seg(q, 0.08, 0.5))); }
    c.save(); c.translate(o.x, y); c.scale(1 + sq, 1 - sq); c.rotate(k < 1 ? sin(t * 18) * 0.05 : 0); c.globalAlpha = f;
    const slack = q > 0 ? eo(seg(q, 0, 0.25)) : 0, R = curve(14, (s) => [sin(s * 9) * 26 * slack * s, -hh * 0.5 - 14 - s * (330 - 235 * slack)]); for (const [z, col] of [[11, '#4a3422'], [6, '#d8b27a']]) { c.strokeStyle = col; c.lineWidth = z; c.lineCap = c.lineJoin = 'round'; trace(c, R); c.stroke(); }
    c.beginPath(); c.arc(0, -hh * 0.5 - 8, 11, 0, TAU); c.strokeStyle = '#3a2c22'; c.lineWidth = 9; c.stroke(); c.strokeStyle = '#9aa2b0'; c.lineWidth = 4.5; c.stroke();
    poly(c, [[-w, -hh * 0.36], [-w * 0.84, -hh * 0.5], [w * 0.84, -hh * 0.5], [w, -hh * 0.36], [w, hh * 0.42], [w * 0.88, hh * 0.5], [-w * 0.88, hh * 0.5], [-w, hh * 0.42]], p.c, '#46301f', 6); poly(c, [[-w * 0.94, -hh * 0.34], [-w * 0.82, -hh * 0.45], [w * 0.82, -hh * 0.45], [w * 0.94, -hh * 0.34]], p.c3); poly(c, [[w * 0.62, -hh * 0.3], [w * 0.94, -hh * 0.3], [w * 0.94, hh * 0.4], [w * 0.84, hh * 0.45], [w * 0.62, hh * 0.45]], '#96693f');
    c.strokeStyle = p.c2; c.lineWidth = 4; for (const s of [-1, 1]) { trace(c, [[-w * 0.42, s * 11 - 4], [-w * 0.1, s * 11 + 4], [w * 0.22, s * 11 - 4], [w * 0.46, s * 11 + 3]]); c.stroke(); } c.restore();
    if (q > 0) { for (let i = 0; i < 2; i++) { const z = eo(seg(q, i * 0.07, 0.42 + i * 0.07)); ink(c, () => ell(c, o.x, o.g + 6, o.s * 1.35 * z, o.s * 0.34 * z), 8 * (1 - z) + 1, p, 1 - z); } const u = user(e), a = bell(seg(q, 0.05, d - h), 0.2, 0.3); for (const s of [-1, 1]) poly(c, [[u.x + s * u.s * 0.5, u.g + 10], [u.x + s * u.s * 0.72, u.g + 10], [u.x + s * u.s * 0.66, u.g - 16], [u.x + s * u.s * 0.55, u.g - 16]], rgba(p.c, a), rgba('#46301f', a), 4); }
  };
  // 翻页风: wind in sheets, turning over the foe one after another
  ARCH.d_page = (c, t, d, e, p) => {
    const o = foe(e), D = e.dir, f = bell(t / d, 0.08, 0.2), w = o.s * 0.98, hh = o.s * 1.12, hx = o.x, by = o.g + 2, N = p.n || 5;
    for (let i = 0; i < 9; i++) { const s = seg(t, i * 0.035, 0.34 + i * 0.035); if (s <= 0 || s >= 1) continue; const P = curve(12, (v) => { const z = max(0, s * 1.15 - 0.3 * (1 - v)); return [mix(e.M.x, o.x + 60 * D, z), mix(e.M.y, o.y, z) + (i - 4) * 15 * (0.5 + z) - sin(PI * z) * 34]; }); ribbon(c, P, 6, rgba(p.c2, 0.6 * f)); ribbon(c, P, 3.6, rgba(i % 2 ? p.c : p.c3, f)); }
    const sheets = []; for (let i = 0; i < N; i++) { const s = seg(t, p.t0 + i * p.gap, p.t0 + i * p.gap + 0.3); if (s > 0) sheets.push([i, es(s)]); }
    sheets.sort((a, b) => (a[1] < 0.5 && b[1] < 0.5 ? b[0] - a[0] : a[0] - b[0]));
    for (const [i, s] of sheets) {
      const th = PI * (1 - s), X = (u) => hx - D * cos(PI - th) * w * u * (1 - 0.1 * sin(PI * u)), lift = sin(th) * 46, a = f * min(1, s * 5) * (s > 0.985 && i < N - 1 ? 0.75 : 0.93); // hinge at the foe, free edge goes from the user's side to the far side
      const top = curve(10, (u) => [X(u), by - hh - lift * sin(u * PI * 0.62) * 0.9]), bot = curve(10, (u) => [X(u), by - lift * sin(u * PI * 0.62) * 0.7]); c.globalAlpha = a;
      poly(c, top.concat(bot.slice().reverse()), s < 0.5 ? '#f4fffb' : '#c4efe4', p.c2, 3.5); c.strokeStyle = s < 0.5 ? '#6fb8b4' : '#8fd0c4'; c.lineWidth = 3.2; c.lineCap = 'round';
      for (let j = 1; j < 7; j++) { if (i === N - 1 && j === 3) continue; const v = j / 7, L = []; for (let u = 1; u <= 8 - (j % 3); u++) L.push([X(u / 10 + 0.05), mix(top[u][1], bot[u][1], v)]); trace(c, L); c.stroke(); } c.globalAlpha = 1; // the last page has lost a line
    }
  };
  // 提灯过河: dark water between the two, one lantern going over
  ARCH.d_ferry = (c, t, d, e, p) => {
    const h = p.h, f = min(1, t / 0.15) * (1 - seg(t, h + 0.12, d - 0.1)), s = es(seg(t, 0.06, h)) * 0.55 + seg(t, 0.06, h) * 0.45, y0 = e.gA + 6, y1 = e.gB + 6, X = (v) => mix(e.A.x + 40 * e.dir, e.B.x, v), Y = (v) => mix(y0, y1, v);
    if (f > 0) {
      const T = curve(24, (v) => [X(v * 1.16 - 0.1), Y(v * 1.16 - 0.1)]); ribbon(c, T, 48, rgba('#4a3aa0', 0.85 * f), (v) => Math.pow(sin(PI * v), 0.45)); ribbon(c, T, 43, rgba('#0e0d34', 0.95 * f), (v) => Math.pow(sin(PI * v), 0.45));
      c.lineCap = 'round'; for (let i = 0; i < 22; i++) { const v = H(i, 1), z = sin(PI * (v * 0.86 + 0.09)), x = X(v), y = Y(v) + (H(i, 2) - 0.5) * 62 * z, L = 13 + 18 * H(i, 3), n = cl(1 - abs(v - s) * 4); c.strokeStyle = rgba(n > 0.3 ? '#ffd28a' : '#7f74d8', f * (0.45 + 0.55 * n)); c.lineWidth = 3; trace(c, [[x - L + sin(t * 4 + i) * 5, y], [x + L + sin(t * 4 + i) * 5, y]]); c.stroke(); }
    }
    if (t < h + 0.02) {
      const x = X(s), y = Y(s) - 6 + sin(t * 8) * 3, a = min(1, t / 0.12), ly = y - 50; c.save(); c.globalAlpha = a; glow(c, x, ly, 105, '#ffb84a', 0.9); for (let i = 0; i < 5; i++) { c.strokeStyle = rgba('#ffd98a', 0.85 - i * 0.14); c.lineWidth = 5 - i * 0.6; trace(c, [[x - 16 + i * 2 + sin(t * 9 + i) * 4, y + 14 + i * 7], [x + 16 - i * 2 + sin(t * 9 + i) * 4, y + 14 + i * 7]]); c.stroke(); }
      c.beginPath(); c.moveTo(x - 46, y - 8); c.quadraticCurveTo(x, y + 26, x + 46, y - 8); c.quadraticCurveTo(x, y + 4, x - 46, y - 8); shape(c, '#6a4a7a', '#1a1034', 4); c.strokeStyle = '#1a1034'; c.lineWidth = 5; trace(c, [[x - 24 * e.dir, y], [x - 24 * e.dir, ly - 34], [x, ly - 34], [x, ly - 22]]); c.stroke(); c.save(); c.translate(x, ly); c.rotate(sin(t * 7) * 0.13);
      c.beginPath(); c.moveTo(-10, -20); c.bezierCurveTo(-27, -10, -27, 12, -10, 21); c.lineTo(10, 21); c.bezierCurveTo(27, 12, 27, -10, 10, -20); c.closePath(); shape(c, '#ffb648', '#5a2a24', 4); ell(c, 0, 1, 9, 16); shape(c, '#fff3c0'); c.fillStyle = '#5a2a24'; c.fillRect(-12, -24, 24, 6); c.fillRect(-12, 19, 24, 5); c.restore(); c.restore();
    }
  };
  // 薄冰: the sheet cracks along the run and gives way under the foe
  ARCH.d_thinice = (c, t, d, e, p) => {
    const h = p.h, f = min(1, t / 0.08) * (1 - seg(t, d - 0.25, d)), k = eo(seg(t, 0.04, h)), br = seg(t, h, d), X = (v) => mix(e.A.x - 40 * e.dir, e.B.x + 50 * e.dir, v), Y = (v) => mix(e.gA + 8, e.gB + 10, v), T = curve(24, (v) => [X(v), Y(v)]), pr = (v) => Math.pow(sin(PI * mix(0.06, 0.94, v)), 0.4);
    ribbon(c, T, 41, rgba(p.c2, 0.95 * f), pr); ribbon(c, T, 36, rgba('#c6efff', 0.92 * f), pr); c.lineCap = 'round'; for (let i = 0; i < 10; i++) { const v = 0.08 + 0.84 * H(i, 7), y = Y(v) + (H(i, 8) - 0.5) * 40; c.strokeStyle = rgba(W, 0.9 * f); c.lineWidth = 3; trace(c, [[X(v) - 18, y], [X(v) + 18, y - 4]]); c.stroke(); }
    const M = zigzag(X(0.1), Y(0.1), X(0.9), Y(0.9), 11, 3, 18), n = max(1, Math.floor(k * 18)), go = (P, w) => { c.strokeStyle = rgba('#1d4a86', f); c.lineWidth = w; c.lineJoin = 'miter'; trace(c, P); c.stroke(); };
    go(M.slice(0, n + 1), 5.5); for (let i = 1; i < n; i++) { const q = M[i], s = i % 2 ? 1 : -1, L = 24 + 24 * H(i, 4); go(zigzag(q[0], q[1], q[0] + (H(i, 5) - 0.2) * 46 * e.dir, q[1] + s * L * 0.72, 6, i, 3), 3.2); }
    for (let i = 0; i < 9; i++) { const v = H(i, 1), q = k - v; if (q > 0 && t < h + 0.2) { const u = q * h / 0.9 / 0.3; if (u < 1) prop(c, 'shard', X(v) - 40 * u * e.dir, Y(v) - 60 * sin(PI * u), 11, i + u * 6, p, 1 - u); } }
    if (br > 0) for (let i = 0; i < 13; i++) { const s = (i / 12 - 0.5) * 2, u = eo(min(1, br * 1.5)), x = e.B.x + s * e.sB * (0.5 + 0.32 * u), y = e.gB + 10 - sin(PI * min(1, br * 1.25)) * e.sB * (1.02 - 0.55 * abs(s)) * (0.7 + 0.4 * H(i, 2)), r = (17 + 15 * H(i, 3)) * e.S, b = s * 0.9 + br * 2 * s; c.save(); c.translate(x, y); c.rotate(b); c.globalAlpha = f; poly(c, [[-r, r * 0.4], [-r * 0.6, -r * 0.7], [r * 0.3, -r], [r, -r * 0.1], [r * 0.4, r * 0.7]], '#bdeaff', p.c2, 3.5); poly(c, [[-r * 0.7, r * 0.2], [-r * 0.45, -r * 0.5], [r * 0.25, -r * 0.75], [0, r * 0.1]], W); c.restore(); } // slabs tilt up where it broke
    if (br > 0) { const a = f * min(1, br * 6); ell(c, e.B.x, e.gB + 12, e.sB * 0.72, e.sB * 0.17); c.strokeStyle = rgba(p.c2, a); c.lineWidth = 5; c.stroke(); }
  };
  // 推手: two slow circles in front of the foe, then a short push
  ARCH.d_push = (c, t, d, e, p) => {
    const D = e.dir, h = p.h, x0 = e.B.x - 66 * D, y0 = e.B.y + 4, R = 56 * e.S, b0 = es(seg(t, 0, h * 0.94)) * TAU * 2;
    const f = 1 - seg(t, h - 0.02, h + 0.14); if (f > 0) for (const s of [0, PI]) { const P = curve(30, (v) => { const b = b0 - 2.7 * (1 - v) * min(1, b0) + s; return [x0 + cos(b) * R * D, y0 + sin(b) * R * 0.94]; }), q = s ? p : { c: '#ffe2b8', c2: '#8a3524', c3: W }; ribbon(c, P, 16, rgba(q.c2, f * min(1, t * 9)), (v) => v * (1 - v ** 14)); ribbon(c, P, 11.5, rgba(q.c, f * min(1, t * 9)), (v) => v * (1 - v ** 14)); ribbon(c, P, 4, rgba(q.c3, f), (v) => v * (1 - v ** 14)); const z = P[30]; c.beginPath(); c.arc(z[0], z[1], 11, 0, TAU); shape(c, rgba(q.c, f), rgba(q.c2, f), 4); }
    const q = t - h + 0.07; if (q > 0) { const k = eo(seg(q, 0, 0.14)), a = 1 - seg(q, 0.24, 0.42), x = x0 - 34 * D + 62 * k * D; c.save(); c.translate(x, y0); c.scale(D * e.S * 1.15, e.S * 1.15); c.globalAlpha = a; // an open palm, seen from behind
      const cap = (x1, y1, x2, y2, w) => { for (const [m, col] of [[w + 8, p.c2], [w, '#ffcf98']]) { c.strokeStyle = col; c.lineWidth = m; c.lineCap = 'round'; trace(c, [[x1, y1], [x2, y2]]); c.stroke(); } };
      cap(-10, -16, 2, -50, 13); cap(0, -14, 20, -48, 13); cap(8, -8, 34, -36, 13); cap(-20, 4, -40, -16, 13); cap(10, 2, 40, -18, 11); c.beginPath(); c.arc(-4, 4, 26, 0, TAU); shape(c, '#ffcf98', p.c2, 4); c.beginPath(); c.arc(-4, 4, 15, 0, TAU); c.strokeStyle = p.c; c.lineWidth = 4; c.stroke(); c.restore();
      for (let i = 0; i < 4; i++) { const z = seg(q, 0.07 + i * 0.05, 0.36 + i * 0.05); if (z > 0 && z < 1) ink(c, () => ell(c, x0 + (40 + 105 * eo(z)) * D, y0, 20 + 26 * z, 44 + 40 * z, 0, D > 0 ? -1.15 : PI - 1.15, D > 0 ? 1.15 : PI + 1.15), 8 * (1 - z) + 2, p, 1 - ei(z)); } }
  };
  // 踩影: the foe's shadow lies out on the ground; a foot comes down on it and it cannot leave
  ARCH.d_shadow = (c, t, d, e, p) => {
    const D = e.dir, h = p.h, f = min(1, t / 0.08) * (1 - seg(t, d - 0.2, d)), u = eo(seg(t, 0, h * 0.7)), q = t - h, L = 210 * u * (1 + (q > 0 ? 0.05 * sin(q * 44) * Math.exp(-q * 5) : 0.04 * sin(t * 30))), bx = e.B.x, by = e.gB + 6, tx = bx - L * D, ty = mix(by, (e.gA + e.gB) / 2 + 6, u), w = e.sB * 0.42;
    const S = curve(20, (v) => [mix(bx, tx, v), mix(by, ty, v) + (q > 0 ? sin(v * 12 + t * 26) * 5 * sin(PI * v) * (1 - seg(q, 0.1, 0.5)) : 0)]); ribbon(c, S, w + 5, rgba('#a78bea', 0.85 * f), (v) => 0.62 + 0.38 * sin(v * 5.6 + 0.7) * (1 - v * 0.2)); ribbon(c, S, w, rgba('#120c2a', 0.94 * f), (v) => 0.62 + 0.38 * sin(v * 5.6 + 0.7) * (1 - v * 0.2));
    const E = S[16]; for (const s of [-1, 1]) { ell(c, E[0] - 6 * D, E[1] + s * 11, 8, 5); c.fillStyle = rgba('#f2e9a8', f); c.fill(); } // the shadow has eyes of its own
    const kx = mix(bx, tx, 0.52), ky = mix(by, ty, 0.52), k = seg(t, h - 0.13, h), y = mix(ky - 230, ky, ei(k)); if (k > 0) {
      c.save(); c.translate(kx, y); c.scale(1.2, k < 1 ? 1.2 : 0.95); c.globalAlpha = f; const pad = () => { c.beginPath(); c.moveTo(-34 * D, 4); c.quadraticCurveTo(-38 * D, -30, -18 * D, -34); c.lineTo(-14 * D, -100); c.lineTo(18 * D, -100); c.lineTo(20 * D, -36); c.quadraticCurveTo(50 * D, -30, 52 * D, 4); c.closePath(); }; pad(); shape(c, p.c, '#1a1236', 6); c.beginPath(); c.moveTo(-24 * D, -4); c.quadraticCurveTo(-26 * D, -24, -8 * D, -28); c.lineTo(-6 * D, -94); c.lineTo(2 * D, -94); c.lineTo(4 * D, -20); c.closePath(); shape(c, '#9c8be0'); c.fillStyle = p.c3; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo((22 + i * 11) * D, 4); c.lineTo((30 + i * 11) * D, -12); c.lineTo((35 + i * 11) * D, 4); c.fill(); } c.restore();
      if (q > 0) { for (let i = 0; i < 2; i++) { const z = eo(seg(q, i * 0.07, 0.36 + i * 0.07)); ink(c, () => ell(c, kx, ky, 125 * z, 36 * z), 7 * (1 - z) + 1, { c: '#a78bea', c2: '#1a1236', c3: p.c3 }, 1 - z); } for (let i = 0; i < 6; i++) { const b = PI * (1.05 + i * 0.18), r = 70 + 60 * eo(seg(q, 0, 0.25)); c.strokeStyle = rgba(p.c3, 1 - seg(q, 0.05, 0.3)); c.lineWidth = 4; trace(c, [[kx + cos(b) * r * 0.8, ky + sin(b) * r * 0.4], [kx + cos(b) * r * 1.1, ky + sin(b) * r * 0.56]]); c.stroke(); }
        const a = bell(seg(q, 0.02, d - h), 0.1, 0.3); for (const s of [-1, 1]) ink(c, () => trace(c, curve(8, (v) => [mix(bx + s * 24, kx, v), mix(e.B.y + 16, ky - 4, v) + sin(PI * v) * 14])), 3.4, { c: '#a78bea', c2: '#1a1236', c3: p.c3 }, a); }
    }
  };
  // 耳语: very small notes find the ear; the foe is left thinking
  ARCH.d_hush = (c, t, d, e, p) => {
    const o = foe(e), D = e.dir, f = bell(t / d, 0.1, 0.18), h = p.h, ex = o.x - o.s * 0.2 * D, ey = o.y - o.s * 0.38, L = { c: '#cfc4ff', c2: '#2a2150', c3: W };
    for (let i = 0; i < 3; i++) { const q = (t * 1.5 + i / 3) % 1; c.strokeStyle = rgba(L.c, f * (1 - q) * (1 - seg(t, h, h + 0.1))); c.lineWidth = 3; ell(c, e.M.x, e.M.y, 12 + 30 * q, 12 + 30 * q, 0, D > 0 ? -0.6 : PI - 0.6, D > 0 ? 0.6 : PI + 0.6); c.stroke(); }
    for (let i = 0; i < 9; i++) { const k = seg(t, i * 0.045, h * 0.62 + i * 0.045); if (k <= 0 || k >= 1) continue; const s = es(k), Q = (v) => [mix(e.M.x, ex, v), mix(e.M.y, ey, v) - sin(PI * v) * 46 + sin(v * 9 + i) * 11 * (1 - v)], [x, y] = Q(s), P = curve(7, (v) => Q(max(0, s - 0.17 * (1 - v)))), a = f * bell(k, 0.15, 0.1); ribbon(c, P, 3, rgba(L.c, 0.7 * a), (v) => v); glow(c, x, y, 22, '#a78bea', 0.7 * a); prop(c, i % 3 ? 'note' : 'dot', x + 1.5, y + 1.5, 10 - 3 * s, sin(t * 5 + i) * 0.3, { c: L.c2, c3: L.c2 }, a); prop(c, i % 3 ? 'note' : 'dot', x, y, 10 - 3 * s, sin(t * 5 + i) * 0.3, { c: i % 2 ? p.c3 : L.c, c3: W }, a); }
    const w = t - h * 0.8; if (w > 0) {
      for (let i = 0; i < 2; i++) { const q = seg(w, i * 0.12, 0.34 + i * 0.12); if (q > 0 && q < 1) { c.strokeStyle = rgba(p.c3, f * (1 - q)); c.lineWidth = 3.5; ell(c, ex, ey, 34 * (1 - q) + 5, 34 * (1 - q) + 5); c.stroke(); } }
      const s = eo(seg(w, 0.1, 0.28)), x = o.x + 34 * D, y = o.y - o.s * 0.92; c.save(); c.globalAlpha = f * s; c.translate(x, y); c.scale(s, s); for (const [m, col] of [[4.5, L.c2], [0, '#f4f0ff']]) { c.fillStyle = col; for (const [u, v, r] of [[-26, 2, 18], [0, -7, 23], [27, 1, 18], [0, 8, 20], [-24, 33, 7], [-34, 48, 4.5]]) { c.beginPath(); c.arc(u * D, v, r + m, 0, TAU); c.fill(); } } c.restore(); // three dots, one after another
      for (let i = 0; i < 3; i++) { const z = eo(seg(w, 0.24 + i * 0.1, 0.34 + i * 0.1)); c.fillStyle = rgba('#4a3a88', f * z); c.beginPath(); c.arc(x + (i - 1) * 18, y, 5.5 * z, 0, TAU); c.fill(); }
      for (let i = 0; i < 5; i++) { const q = (w * 1.3 + H(i, 4)) % 1; puff(c, o.x + (i / 4 - 0.5) * o.s * 0.9, o.y - 10 + q * o.s * 0.5, 17, '#3a2c78', 0.55 * f * bell(q, 0.25, 0.35)); }
    }
  };
  // 棘轮: three teeth, three clicks, and no way back
  ARCH.d_ratchet = (c, t, d, e, p) => {
    const D = e.dir, h = p.h, cl3 = h * 0.24, n = min(3, Math.floor(t / cl3)), z = n < 3 ? eo(seg(t - n * cl3, 0, 0.055)) : 0, step = TAU / 10, rot = (t < 0.02 ? 0 : (n + z)) * step + (t > h - 0.05 ? eo(seg(t, h - 0.05, h + 0.06)) * step * 2.5 : 0), f = min(1, t / 0.07) * (1 - seg(t, d - 0.2, d)), q = t - h;
    const x = e.B.x - (q > -0.05 ? mix(34, 4, eo(seg(t, h - 0.05, h + 0.03))) : 34) * D, y = e.B.y - 4, R = e.sB * 0.55; c.save(); c.globalAlpha = f; c.translate(x, y); c.save(); c.scale(D, 1); c.rotate(rot);
    const P = []; for (let i = 0; i < 10; i++) { const b = i * step; P.push([cos(b) * R * 0.78, sin(b) * R * 0.78], [cos(b + step * 0.82) * R * 1.12, sin(b + step * 0.82) * R * 1.12], [cos(b + step * 0.86) * R * 0.8, sin(b + step * 0.86) * R * 0.8]); } // slanted teeth: they only let it turn one way
    c.beginPath(); P.forEach((s, i) => (i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]))); c.closePath(); c.moveTo(R * 0.5, 0); c.arc(0, 0, R * 0.5, 0, TAU, true); c.fillStyle = p.c; c.fill('evenodd'); c.strokeStyle = '#2a3040'; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(); c.strokeStyle = '#ffdc8a'; c.lineWidth = 4; ell(c, 0, 0, R * 0.64, R * 0.64); c.stroke();
    c.fillStyle = '#2a3040'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(cos(i * TAU / 5) * R * 0.64, sin(i * TAU / 5) * R * 0.64, 4.5, 0, TAU); c.fill(); } c.restore();
    const up = n < 3 ? sin(PI * seg(t - n * cl3, 0, 0.1)) : 0, px = -R * 0.72 * D, py = -R * 1.42; c.save(); c.translate(px, py); c.scale(D, 1); c.rotate(0.62 - up * 0.42); poly(c, [[-9, -9], [R * 0.52, -7], [R * 0.72, 7], [R * 0.4, 9], [-9, 9]], '#8b97b4', '#2a3040', 4.5); c.beginPath(); c.arc(0, 0, 11, 0, TAU); shape(c, p.c3, '#2a3040', 4.5); c.restore(); c.restore();
    for (let i = 0; i < 3; i++) { const u = t - i * cl3, bx = x + (i - 1) * 30, by = y - R * 1.72; const on = u > 0.02; poly(c, [[bx - 9 * D, by - 11], [bx + 9 * D, by], [bx - 9 * D, by + 11]], rgba(on ? '#ff9a3c' : '#56607a', f), rgba('#2a3040', f), 3.5); if (on && u < 0.14) { const tx = x - R * 0.28 * D, ty = y - R * 1.02; spiky(c, tx, ty, 5, 5, 30 * (1 - u / 0.14) + 6, i, W, p.c3, 2.5); } } // the count: three marks light up
    if (q > 0) { sparks(c, x + R * D, y, q, 0.42, 16, 130, { c: p.c, c3: W }, 9); for (let i = 0; i < 3; i++) { const v = seg(q, i * 0.04, 0.28 + i * 0.04); if (v > 0 && v < 1) ink(c, () => ell(c, x, y, R * (1.2 + 0.6 * v), R * (1.2 + 0.6 * v), 0, (D > 0 ? -0.9 : PI - 0.9) + i * 0.2, (D > 0 ? 0.5 : PI + 0.5) + i * 0.2), 9 * (1 - v) + 1, p, 1 - v); } }
  };
  // 二重唱: a high voice and a low voice, two lines that meet on the foe
  ARCH.d_duet = (c, t, d, e, p) => {
    const f = 1 - seg(t, d - 0.2, d), M = e.M, B = e.B, V = [{ c: '#ffc64a', c2: '#8a4a14', c3: '#fffbe0', w: 25, am: 24, off: -1, h: p.h }, { c: '#e0609a', c2: '#5c1c4e', c3: '#ffd8ec', w: 9, am: 40, off: 1, h: p.h + p.gap }];
    V.forEach((v, i) => {
      const k = eo(seg(t, i * p.gap, v.h)), tail = seg(t, v.h + 0.04, v.h + 0.34); if (k > 0 && tail < 1) { const P = curve(70, (s) => { const z = mix(tail, k, s), an = z * z * (3 - 2 * z); return [mix(M.x, B.x, z), mix(M.y, B.y, z) + v.off * sin(PI * z) * 74 + sin(z * v.w - t * 16) * v.am * sin(PI * min(1, z * 1.08)) * (0.4 + 0.6 * an)]; }); const w = i ? 13 : 8.5; ribbon(c, P, w * 1.5, rgba(v.c2, 0.95 * f), (s) => bell(s, 0.12, 0.05)); ribbon(c, P, w, rgba(v.c, f), (s) => bell(s, 0.12, 0.05)); ribbon(c, P, w * 0.35, rgba(v.c3, f), (s) => bell(s, 0.12, 0.05)); const q = P[70]; if (k < 1) prop(c, i ? 'note2' : 'note', q[0], q[1] - 6, 21, 0.1, { c: v.c2 }, 1); if (k < 1) prop(c, i ? 'note2' : 'note', q[0] - 2, q[1] - 8, 21, 0.1, v, 1); }
      const q = t - v.h; if (q > 0 && q < 0.42) { const a = 1 - ei(q / 0.42), r = (i ? 105 : 74) * eo(q / 0.42); for (const s of [0, PI]) ink(c, () => ell(c, B.x, B.y, r, r, 0, s + (i ? 0.25 : PI / 2 + 0.25), s + (i ? PI - 0.25 : PI * 1.5 - 0.25)), 11 * (1 - q / 0.42) + 2, v, a); spiky(c, B.x, B.y, i ? 6 : 8, 12, 46 * (1 - q), i * 0.3, rgba(W, a), rgba(v.c, a), 4); for (let j = 0; j < 5; j++) { const b = j * TAU / 5 + i; prop(c, j % 2 ? 'note' : 'note2', B.x + cos(b) * (34 + q * 190), B.y + sin(b) * (30 + q * 160), 12, 0.2, v, a); } }
    });
  };

  // ---------------- the ring serpent ----------------
  // 三环合度: three rings turning each its own way agree on one line, and one exact ray goes through
  ARCH.d_align = (c, t, d, e, p) => {
    const h = p.h, f = min(1, t / 0.12) * (1 - seg(t, d - 0.2, d)), M = [e.M.x, e.M.y], B = e.B, an = Math.atan2(B.y - M[1], B.x - M[0]), lk = h * 0.78, R3 = [[0.24, 0.27], [0.58, 0.38], [1, 0.62]];
    const rings = R3.map(([s, r], i) => { const k = es(seg(t, i * 0.06, lk - (2 - i) * 0.05)), wob = (1 - k), q = mix(0.95, 0.34, k) * (wob > 0 ? mix(1, 0.35 + 0.65 * abs(cos(t * (9 + i * 2) + i)), wob) : 1); return { x: mix(M[0], B.x, s), y: mix(M[1], B.y, s) - wob * (i % 2 ? -34 : 34), r: r * e.sB, q: i === 2 ? mix(q, 0.92, k) : q, rot: an + wob * (i % 2 ? 2.6 : -2.2) + (i === 2 ? 0 : 0), k }; });
    const q = t - h, lit = seg(t, lk - 0.04, lk + 0.05);
    if (lit > 0 && q < 0) { c.strokeStyle = rgba(p.c3, 0.85 * lit); c.lineWidth = 2; c.setLineDash([10, 8]); trace(c, [M, [B.x, B.y]]); c.stroke(); c.setLineDash([]); glow(c, M[0], M[1], 60 * lit, p.c, 0.9); }
    if (q > 0) { const u = eo(seg(q, 0, 0.05)), a = 1 - seg(q, 0.2, 0.36), ex = B.x + cos(an) * 120, ey = B.y + sin(an) * 120, P = [M, [mix(M[0], ex, u), mix(M[1], ey, u)]]; for (const [w, col, m] of [[30, p.c, 0.25], [15, p.c2, 1], [9.5, p.c, 1], [4.5, W, 1]]) { c.strokeStyle = rgba(col, a * m); c.lineWidth = w; c.lineCap = 'round'; trace(c, P); c.stroke(); } }
    rings.forEach((g, i) => { lampRing(c, g.x, g.y, g.r * (q > 0 ? 1 + 0.12 * sin(PI * seg(q, 0, 0.16)) : 1), g.q, g.rot, p, f, lit, (1 - g.k) * 3); if (i === 2 && lit > 0) for (let j = 0; j < 4; j++) { const b = j * PI / 2, r0 = g.r * 0.5, r1 = g.r * 0.86; ink(c, () => trace(c, [[g.x + cos(b) * r0, g.y + sin(b) * r0], [g.x + cos(b) * r1, g.y + sin(b) * r1]]), 4, BRASS, lit * f); } }); // sight marks
    if (q > 0) { const a = 1 - ei(seg(q, 0, 0.4)); glow(c, B.x, B.y, 110, p.c, 0.9 * a); spiky(c, B.x, B.y, 4, 11, 118 * eo(seg(q, 0, 0.1)), 0, rgba(W, a), rgba(p.c, a), 3.5); spiky(c, B.x, B.y, 4, 8, 58, PI / 4, rgba(p.c3, a), rgba(p.c, a), 2.5); for (let i = 0; i < 10; i++) { const b = i * TAU / 10, r = 50 + 150 * eo(seg(q, 0, 0.4)); prop(c, 'star', B.x + cos(b) * r, B.y + sin(b) * r * 0.85, 9, 0, p, a); } }
  };
  // 四分一度: a ring in four quarters; each quarter strikes once, then the ring is whole
  ARCH.d_quarter = (c, t, d, e, p) => {
    const o = foe(e), R = o.s * 0.68, f = 1 - seg(t, d - 0.2, d), all = seg(t, p.t0 + p.gap * 3 + 0.05, p.t0 + p.gap * 3 + 0.2);
    c.strokeStyle = rgba(BRASS.c2, 0.75 * f * min(1, t / 0.1)); c.lineWidth = 4; c.setLineDash([7, 9]); ell(c, o.x, o.y, R, R); c.stroke(); c.setLineDash([]);
    for (let i = 0; i < 4; i++) {
      const th = p.t0 + i * p.gap, k = ei(seg(t, th - 0.13, th)), q = t - th; if (t < th - 0.13) continue; const m = e.dir > 0 ? -PI * 0.75 + i * PI / 2 : -PI * 0.25 - i * PI / 2, out = (1 - k) * 130 - (q > 0 ? 9 * sin(PI * seg(q, 0, 0.12)) : 0), sp = (1 - k) * -1.1, x = o.x + cos(m) * out, y = o.y + sin(m) * out, a0 = m - PI / 4 + 0.07 + sp, a1 = m + PI / 4 - 0.07 + sp;
      ink(c, () => { c.beginPath(); c.arc(x, y, R, a0, a1); }, 15 + 8 * (q > 0 ? 1 - seg(q, 0, 0.16) : 1), { ...BRASS, c: all > 0 ? '#ffd27a' : BRASS.c }, f * min(1, 0.3 + k));
      for (let j = 0; j < 3; j++) { const b = mix(a0, a1, (j + 0.5) / 3); c.strokeStyle = rgba(BRASS.c2, f); c.lineWidth = 3; trace(c, [[x + cos(b) * (R - 8), y + sin(b) * (R - 8)], [x + cos(b) * (R + 8), y + sin(b) * (R + 8)]]); c.stroke(); } // graduation marks
      if (q > 0 && q < 0.24) { const hx = o.x + cos(m) * R * 0.55, hy = o.y + sin(m) * R * 0.55, a = 1 - ei(q / 0.24), r = 56 * (0.6 + 0.6 * eo(q / 0.24)); glow(c, hx, hy, r * 1.5, p.c, 0.7 * a); spiky(c, hx, hy, 6, r * 0.42, r, m, rgba(BRASS.c2, a)); spiky(c, hx, hy, 6, r * 0.34, r * 0.8, m, rgba(p.c, a)); spiky(c, hx, hy, 6, r * 0.2, r * 0.48, m, rgba(W, a)); sparks(c, hx, hy, q, 0.3, 7, 80, p, i); }
    }
    if (all > 0) { const k = seg(t, p.t0 + p.gap * 3 + 0.05, d); for (let i = 0; i < 4; i++) { const b = i * PI / 2 - PI / 2; glow(c, o.x + cos(b) * R, o.y + sin(b) * R, 34, BRASS.c, f * all); spiky(c, o.x + cos(b) * R, o.y + sin(b) * R, 4, 5, 20 * all, 0, rgba(W, f), rgba(BRASS.c2, f), 2.5); } ink(c, () => ell(c, o.x, o.y, R * (1 + 0.55 * eo(k)), R * (1 + 0.55 * eo(k))), 6 * (1 - k) + 1, BRASS, 1 - k); }
  };

  const { ring, impact, burst } = K;
  G.MoveFx.add({
    sc_breath: [1.08, 0.5, 0, 0.12, K.d_breath({ h: 0.5, c: '#bfe6f2', c2: '#4a7c96', c3: '#f6feff' })],
    sc_sixbeat: [1.06, 0.12, 0.3, 0, K.d_beat({ at: 0.12, gap: 0.12 })],
    sc_late: [1.36, 0.82, 0.95, 0, K.d_still({ h: 0.82 })],
    sc_daybreak: [1.45, 0.75, 0, 0, K.d_daybreak({ h: 0.75 })],
    sc_allin: [1.48, 0.86, 1, 0.55, K.d_allin({ h: 0.86 }), burst({ at: 0.85, style: 'nova', r: 138, shape: 'star', flash: 0.75, c: '#ffb84a', c2: '#a8481e', c3: '#fff3c4' }), ring({ at: 0.87, mode: 'flat', n: 3, r: 215, w: 11, life: 0.5, c: '#ffb84a', c2: '#a8481e' })],
    sc_unarmor: [1.08, 0.5, 0, 0.1, K.d_unarmor({})],
    sc_twig: [0.96, 0.42, 0.35, 0, K.d_twig({ h: 0.42 }), impact({ at: 0.41, r: 56, n: 8 })],
    sc_rootnote: [1.05, 0.46, 0.45, 0.14, K.d_rootnote({ h: 0.46 })],
    sc_ladle: [1.05, 0.56, 0.2, 0, K.d_ladle({ h: 0.56 })],
    sc_ebb: [1.0, 0.36, 0.4, 0, K.d_ebb({ h: 0.36 }), impact({ at: 0.35, r: 44, n: 7 })],
    sc_wick: [1.08, 0.5, 0.2, 0.28, K.d_wick({ h: 0.5 })],
    sc_kindling: [1.05, 0.52, 0, 0.22, K.d_kindle({ h: 0.52 })],
    sc_rod: [0.96, 0.4, 0.6, 0.25, K.d_rod({ h: 0.4 })],
    sc_carpet: [0.72, 0.28, 0.12, 0, K.d_carpet({ h: 0.28 })],
    sc_ballast: [0.98, 0.3, 0.75, 0, K.d_block({ h: 0.3 })],
    sc_page: [1.1, 0.46, 0.15, 0, K.d_page({ t0: 0.2, gap: 0.12, n: 5 })],
    sc_ferry: [1.5, 0.98, 0.35, 0.4, K.d_ferry({ h: 0.98 }), burst({ at: 0.97, style: 'flare', r: 78, shape: 'ember', c: '#ffb648', c2: '#a8482a', c3: '#fff3c0' })],
    sc_stillwater: [1.1, 0.55, 0, 0.3, K.d_mirror({ h: 0.55 })],
    sc_thinice: [1.0, 0.4, 0.55, 0, K.d_thinice({ h: 0.4 })],
    sc_pushhand: [1.06, 0.56, 0.25, 0, K.d_push({ h: 0.56 })],
    sc_tread: [0.98, 0.36, 0.5, 0.12, K.d_shadow({ h: 0.36 })],
    sc_hush: [1.15, 0.62, 0, 0.5, K.d_hush({ h: 0.62 })],
    sc_ratchet: [1.0, 0.46, 0.5, 0, K.d_ratchet({ h: 0.46 }), impact({ at: 0.45, r: 60, n: 8 })],
    sc_dose: [1.15, 0.55, 0, 0.12, K.d_dose({ h: 0.55 })],
    sc_duet: [1.05, 0.4, 0.25, 0.1, K.d_duet({ h: 0.4, gap: 0.16 })],
    apex_align: [1.25, 0.76, 0.6, 0.45, K.d_align({ h: 0.76 })],
    apex_quarter: [1.02, 0.18, 0.5, 0.1, K.d_quarter({ t0: 0.18, gap: 0.14 })],
    apex_round: [1.35, 0.76, 0, 0.2, K.d_round({ h: 0.76, c: '#ffd27a' })],
  });
})();
