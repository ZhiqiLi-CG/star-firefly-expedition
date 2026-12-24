// move effects pack b — shade (13) and gear (13). Rows are added with G.MoveFx.add; archetypes carry the prefix b_.
(() => {
  const G = window.G, { K, kit, ARCH } = G.MoveFx;
  const { TAU, cl, seg, mix, eo, ei, es, H, bell, rgba, glow, puff, ell, ribbon, poly, spiky, prop, sparks, at } = kit;
  const { sin, cos, min, max, abs, PI, atan2, hypot, exp } = Math;

  // shade works with ink bodies, a violet rim and moon-yellow light, so it stays readable on a dusk backdrop
  const INK = '#150e2c', DUSK = '#2e2360', RIM = '#9a86ea', MIST = '#cdc2ff', MOON = '#f6ebaa';
  const SH = { c: RIM, c2: INK, c3: MOON };
  // gear works with brass, steel and a teal signal light
  const BRASS = '#e0a53c', BROWN = '#6e441c', STEEL = '#aab6ca', IRON = '#5d6982', DARK = '#262d42', TEAL = '#5fe0d8', HOT = '#ff8a34', RED = '#f04a2c', PALE = '#fff0c4';
  const FIRE = { c: HOT, c2: '#8a2c18', c3: '#ffe08a' };

  const line = (c, pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.stroke(); };
  const dot = (c, x, y, r, col) => { if (r <= 0) return; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const screen = (c, col) => { c.fillStyle = col; c.fillRect(-30, -30, G.W + 60, G.H + 60); };
  const curve = (n, f) => { const P = []; for (let i = 0; i <= n; i++) P.push(f(i / n)); return P; };
  const bez = (a, b, d, e, s) => { const u = 1 - s; return a * u * u * u + 3 * b * u * u * s + 3 * d * u * s * s + e * s * s * s; };

  function cog(c, x, y, r, rot, n, fill, dk, hole) {
    const P = [];
    for (let i = 0; i < n; i++) for (const [o, q] of [[-0.30, 0.76], [-0.17, 1], [0.17, 1], [0.30, 0.76]]) { const a = rot + (i + o) * TAU / n; P.push([x + cos(a) * r * q, y + sin(a) * r * q]); }
    poly(c, P, fill, dk, max(1.6, r * 0.12)); dot(c, x, y, r * 0.36, dk); dot(c, x, y, r * 0.2, hole || PALE);
  }
  // a hooded shape made of shadow, standing on (x, y); lean > 0 bends it to the right
  function wraith(c, x, y, h, flip, lean, eye, a, t) {
    if (h < 2 || a <= 0) return;
    c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(h * flip, h); c.transform(1, 0, -lean, 1, 0, 0);
    c.beginPath(); c.moveTo(-0.33, 0); c.bezierCurveTo(-0.3, -0.35, -0.34, -0.74, -0.04, -0.93); c.quadraticCurveTo(0.08, -1.08, 0.26, -1); c.quadraticCurveTo(0.14, -0.95, 0.2, -0.8);
    c.bezierCurveTo(0.36, -0.55, 0.26, -0.25, 0.36, 0);
    for (let i = 0; i < 4; i++) { const x0 = 0.36 - i * 0.1725; c.quadraticCurveTo(x0 - 0.05, 0.1 + 0.03 * sin(t * 16 + i * 2), x0 - 0.1725, 0); }
    c.closePath(); c.fillStyle = INK; c.fill(); c.strokeStyle = RIM; c.lineWidth = 0.03; c.lineJoin = 'round'; c.stroke();
    c.fillStyle = MOON; for (const s of [-0.13, 0.07]) { c.beginPath(); c.ellipse(s, -0.7, 0.062, max(0.004, 0.026 * eye), 0.3, 0, TAU); c.fill(); }
    c.restore();
  }

  // straight or bowed cut across the target; end points in units of the target's size, x mirrored with the attack direction
  ARCH.b_cut = (c, t, d, e, p) => {
    const o = at(e, p), u = eo(seg(t, 0, p.draw || 0.1)), v = ei(seg(t, 0.1, d)), f = 1 - seg(t, d * 0.65, d), w = (p.w || 9) * e.S;
    const P = curve(18, (j) => { const s = mix(v * 0.85, u, j); return [o.x + mix(p.x0, p.x1, s) * o.s * e.dir, o.y + (mix(p.y0, p.y1, s) - (p.bow || 0) * sin(PI * s)) * o.s]; });
    c.globalAlpha = f;
    if (p.ink) { ribbon(c, P, w * 2.1, rgba(p.c, 0.45)); ribbon(c, P, w * 1.55, p.c3); ribbon(c, P, w * 1.1, p.c2); } else { ribbon(c, P, w * 1.9, rgba(p.c2, 0.85)); ribbon(c, P, w * 1.3, p.c); ribbon(c, P, w * 0.6, p.c3); }
    c.globalAlpha = 1; const h = P[18]; if (u < 1) glow(c, h[0], h[1], 32, p.c3, 0.9);
    sparks(c, o.x + (p.x0 + p.x1) / 2 * o.s * e.dir, o.y + (p.y0 + p.y1) / 2 * o.s, t - 0.05, 0.3, 9, 85 * e.S, p, 3);
  };

  // ---------------- shade ----------------
  // graze: a flat shadow races over the ground, passes the feet and runs on
  ARCH.b_creep = (c, t, d, e) => {
    const f = 1 - seg(t, d * 0.6, d), k = 1.42 * es(seg(t, 0, 0.3)), pos = (s) => [mix(e.A.x, e.B.x, s), mix(e.gA, e.gB, min(1, s)) + 6 + sin(s * 15) * 4];
    const P = curve(22, (j) => pos(max(0, k - 0.62 * (1 - j)))); c.globalAlpha = f;
    ribbon(c, P, 23 * e.S, RIM, (s) => s * 0.9 + 0.02); ribbon(c, P, 18 * e.S, INK, (s) => s * 0.9);
    for (const o of [-1, 1]) line(c, P.slice(0, 15).map((q) => [q[0], q[1] + o * 20 * e.S]), 2.4, rgba(MIST, 0.6));
    const [x, y] = pos(k); c.save(); c.translate(x, y); c.scale(e.dir, 1);
    c.beginPath(); c.moveTo(-34, -20); c.quadraticCurveTo(6, -30, 58, -2); c.lineTo(28, 1); c.lineTo(50, 13); c.quadraticCurveTo(0, 24, -34, 17); c.closePath(); c.fillStyle = INK; c.fill(); c.strokeStyle = RIM; c.lineWidth = 3.5; c.stroke();
    c.fillStyle = MOON; ell(c, 14, -10, 8, 3.2, 0.25); c.fill(); ell(c, 10, 8, 8, 3.2, -0.15); c.fill(); c.restore();
  };

  // snuff: little flames float round the foe; one breath and the nearest goes out
  ARCH.b_snuff = (c, t, d, e, p) => {
    const f = bell(t / d, 0.1, 0.2), s = e.sB, B = e.B, out = p.out || 0.27, L = [[-0.62, -0.42, 1], [0.66, -0.5, 0.7], [0.08, -0.98, 0.75]].map((q) => [B.x + q[0] * s * e.dir, B.y + q[1] * s, q[2]]);
    const [x0, y0] = L[0], g = seg(t, 0.02, out), g2 = seg(t, out, out + 0.22);
    if (g > 0 && g2 < 1) for (let i = 0; i < 5; i++) { const o = (i - 2) * 11, P = curve(16, (j) => { const q = mix(g2, eo(g), j) * 1.06; return [mix(e.M.x, x0, q), mix(e.M.y, y0, q) + o * (0.3 + q) + sin(q * 7 + i - t * 14) * 7]; }); ribbon(c, P, 6.5, rgba(i % 2 ? MIST : RIM, 0.85)); }
    L.forEach(([x, y, z], i) => {
      const gone = i ? 0 : seg(t, out - 0.05, out + 0.02), lean = (i ? 0.25 : 1) * bell(cl(t / (out + 0.12)), 0.4, 0.2) * e.dir, fl = 1 + 0.08 * sin(t * 30 + i * 2), r = 21 * z * (1 - gone);
      c.globalAlpha = f; c.fillStyle = DUSK; c.strokeStyle = RIM; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y + 12 * z, 14 * z, 0, PI); c.closePath(); c.fill(); c.stroke();
      if (r > 1) { glow(c, x, y, 78 * z * (1 - gone), '#ffcf6a', 0.95 * f); for (const [m, col] of [[1, '#ffb347'], [0.55, '#fff4c4']]) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + r * 0.55); c.quadraticCurveTo(x - r * m, y, x + lean * r * 1.5 * m, y - r * 1.7 * m * fl); c.quadraticCurveTo(x + r * m, y, x, y + r * 0.55); c.fill(); } }
    });
    const q = t - out; if (q > 0) {
      const h = eo(seg(q, 0, 0.4)) * 92, P = curve(20, (j) => [x0 + sin(j * 7 - q * 6) * 15 * j, y0 - j * h]); c.globalAlpha = f; ribbon(c, P, 8, DUSK, (v) => 0.25 + v * (1 - v * 0.6)); ribbon(c, P, 5.5, MIST, (v) => 0.25 + v * (1 - v * 0.6));
      const a = 1 - seg(q, 0.12, 0.42), r = s * (0.25 + 0.5 * eo(seg(q, 0, 0.22))); c.globalAlpha = 1; puff(c, B.x, B.y, r * 1.2, INK, 0.85 * a); c.strokeStyle = rgba(RIM, a); c.lineWidth = 5; ell(c, B.x, B.y, r, r * 0.9); c.stroke(); sparks(c, x0, y0, q, 0.35, 8, 60, { c: '#ffb347', c3: '#fff4c4' }, 4);
    }
  };

  // disc with a scalloped mouthful missing at angle a0 (unit space, drawn at R with squash sq)
  function bitten(c, x, y, R, sq, a0, rb, n) {
    c.save(); c.translate(x, y); c.scale(R, R * sq); c.rotate(a0); c.beginPath();
    if (rb < 0.05) c.arc(0, 0, 1, 0, TAU);
    else {
      const m = 0.92, h = Math.acos(cl((1 + m * m - rb * rb) / (2 * m))); c.arc(0, 0, 1, h, TAU - h);
      const a1 = atan2(-sin(h), cos(h) - m), a2 = -a1; // sweep the inside of the mouthful
      const from = a1 < 0 ? a1 + TAU : a1, to = a2 < 0 ? a2 + TAU : a2;
      for (let i = 0; i < n; i++) { const u = mix(from, to, (i + 0.5) / n), v = mix(from, to, (i + 1) / n); c.quadraticCurveTo(m + cos(u) * rb * 1.28, sin(u) * rb * 1.28, m + cos(v) * rb, sin(v) * rb); }
    }
    c.closePath(); c.restore();
  }
  // gnaw: the foe's shadow lies on the ground as a pale-rimmed moon; two bites take a crescent out of it
  ARCH.b_gnaw = (c, t, d, e, p) => {
    const f = bell(t / d, 0.12, 0.25), R = e.sB * 0.86, x = e.B.x, y = e.gB + 4, hit = p.snap || 0.2, b = t < 0.1 ? 0 : t < hit ? 0.42 : 0.86, a0 = e.dir > 0 ? PI * 0.86 : PI * 0.14, q = t - hit;
    c.globalAlpha = f; bitten(c, x, y, R, 0.4, a0, b, b > 0.6 ? 5 : 3); c.fillStyle = rgba(INK, 0.92); c.fill(); c.strokeStyle = MOON; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke();
    const mx = x + cos(a0) * R * 0.9, my = y + sin(a0) * R * 0.36, o = t < hit ? abs(sin(t / hit * TAU)) : seg(q, 0, 0.18);
    c.save(); c.translate(mx, my - 8); c.scale(e.dir, 1); c.globalAlpha = f * (1 - seg(q, 0.12, 0.26)); // a small mouth: two crescents with teeth
    for (const s of [-1, 1]) { c.save(); c.scale(1, s); c.rotate(0.15 + o * 0.62); c.beginPath(); c.moveTo(-42, 2); c.quadraticCurveTo(0, 46, 56, 2); for (let i = 0; i < 5; i++) { c.lineTo(48 - i * 18, -9); c.lineTo(38 - i * 18, 5); } c.closePath(); c.fillStyle = RIM; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.restore(); }
    c.restore();
    for (const [T, n] of [[0.1, 5], [hit, 10]]) { const z = seg(t - T, 0, 0.42); if (z > 0 && z < 1) for (let i = 0; i < n; i++) { const a = -PI * (0.12 + 0.76 * H(i, T * 50)), v = 105 * eo(z); prop(c, 'shard', mx + cos(a) * v, my + sin(a) * v * 1.1 + 85 * z * z, 11, z * 7 + i, { c: DUSK, c2: MOON, c3: RIM }, 1.4 - z); } }
  };

  // blot: a palmful of ink arcs over and pours down the foe's head
  ARCH.b_blot = (c, t, d, e, p) => {
    const land = p.land || 0.25, s = e.sB, X = e.B.x, Y = e.B.y - s * 0.2, k = seg(t, 0, land), q = t - land, f = 1 - seg(t, d - 0.22, d), way = (v) => [bez(e.M.x, mix(e.M.x, X, 0.4), X, X, v), bez(e.M.y, e.M.y - 170, Y - 150, Y, v)];
    const z = seg(q, 0, 0.12); if (z < 1) { const P = curve(20, (j) => way(mix(max(0, k - 0.55, z), k, j))); ribbon(c, P, 27, RIM, (v) => 0.12 + v * (1 - 0.25 * v)); ribbon(c, P, 22, INK, (v) => 0.12 + v * (1 - 0.25 * v)); if (q < 0) { const [x, y] = way(k); dot(c, x, y, 25, RIM); dot(c, x, y, 21, INK); for (let i = 0; i < 6; i++) { const [a, b] = way(max(0, k - 0.1 * i)); dot(c, a + (H(i, 1) - 0.5) * 60, b + (H(i, 2) - 0.5) * 50, 7, RIM); dot(c, a + (H(i, 1) - 0.5) * 60, b + (H(i, 2) - 0.5) * 50, 4.5, INK); } } }
    if (q <= 0) return;
    const g = eo(seg(q, 0, 0.1)), R = s * 0.44 * g, n = 13; c.globalAlpha = f;
    const shape = (w, col) => {
      c.fillStyle = col; c.beginPath(); for (let i = 0; i <= n; i++) { const A = (i % n) * TAU / n, A1 = A + TAU / n / 2, r = R * (0.92 + 0.42 * H(i % n, 7)) + w, r1 = R * 0.72 + w; const a = [X + cos(A) * r * 1.15, Y + sin(A) * r * 0.8], b = [X + cos(A1) * r1 * 1.15, Y + sin(A1) * r1 * 0.8]; if (!i) c.moveTo(b[0], b[1]); else c.quadraticCurveTo(X + cos(A) * r * 1.5, Y + sin(A) * r * 1.08, b[0], b[1]); } c.fill();
      for (let i = 0; i < 7; i++) { const x = X + (i - 3) * s * 0.125, len = s * (0.35 + 0.5 * H(i, 3)) * eo(seg(q, 0.05 + 0.02 * i, 0.45)), wd = 5 + 6 * H(i, 5) + w; c.fillRect(x - wd, Y, wd * 2, len); dot(c, x, Y + len, wd * 1.18, col); }
      for (let i = 0; i < 11; i++) { const a = i * TAU / 11 + 0.3, v = s * (0.55 + 0.42 * H(i, 9)) * eo(seg(q, 0, 0.3)); dot(c, X + cos(a) * v * 1.2, Y + sin(a) * v * 0.85 + q * q * 160, (4 + 7 * H(i, 2)) + w, col); }
    };
    shape(4, RIM); shape(0, INK);
  };

  // trail: the user thins into smoke and rounds the whole field once
  ARCH.b_trail = (c, t, d, e) => {
    const X = (e.A.x + e.B.x) / 2, Y = (e.A.y + e.B.y) / 2 + 12, ax = (e.A.x - X) * 1.18, ay = e.A.y - Y, h = eo(seg(t, 0, d * 0.8)) * TAU * 1.02, f = 1 - seg(t, d * 0.78, d), pos = (a) => [X + ax * cos(a) - 20 * e.dir * sin(a), Y + ay * cos(a) + 108 * sin(a)], sz = (a) => 1 + 0.35 * sin(a);
    for (let i = 34; i >= 0; i--) { const a = h - i * 0.095; if (a < 0) continue; const [x, y] = pos(a), g = i / 34; puff(c, x + sin(i * 2.1 + t * 5) * 9 * g, y - g * 22, (19 + 26 * g) * sz(a), i % 3 ? DUSK : RIM, 0.8 * (1 - g) * f); }
    const P = curve(40, (j) => pos(max(0, h - 2.9 * (1 - j)))); c.globalAlpha = f; ribbon(c, P, 14, RIM, (s) => s * 0.9); ribbon(c, P, 6, MIST, (s) => s * 0.9);
    const P2 = curve(40, (j) => { const a = max(0, h - 2.3 * (1 - j)), q = pos(a); return [q[0], q[1] + sin(a * 7) * 20 * (1 - j)]; }); ribbon(c, P2, 5, MIST, (s) => s);
    const [x, y] = pos(h), [x2] = pos(h + 0.05), s = x2 > x ? 1 : -1, r = 23 * sz(h); dot(c, x, y, r + 4, RIM); dot(c, x, y, r, INK); c.fillStyle = MOON; for (const o of [0.05, 0.6]) { ell(c, x + s * r * o, y - 3, r * 0.17, r * 0.27); c.fill(); }
  };

  // scissor: the foe's long shadow is laid out and a pair of pale shears cuts it short
  ARCH.b_scissor = (c, t, d, e, p) => {
    const s = e.sB, snip = p.snip || 0.4, f = bell(t / d, 0.1, 0.2), L = s * 1.65 * eo(seg(t, 0, 0.2)), W = s * 0.27, k = L * 0.5, q = t - snip, fall = seg(q, 0.02, 0.4), back = 1 - 0.3 * eo(seg(q, 0.06, 0.3));
    c.save(); c.translate(e.B.x, e.gB + 2); c.scale(e.dir, 1); c.rotate(PI - 0.36); c.globalAlpha = f; // x runs along the shadow, towards the user
    const body = () => { c.beginPath(); c.moveTo(0, -W * 0.75); c.quadraticCurveTo(L * 0.4, -W * 1.15, L * 0.62, -W * 0.8); c.lineTo(L * 0.86, -W * 1.5); c.lineTo(L * 0.84, -W * 0.75); c.quadraticCurveTo(L * 1.04, 0, L * 0.84, W * 0.75); c.lineTo(L * 0.86, W * 1.5); c.lineTo(L * 0.62, W * 0.8); c.quadraticCurveTo(L * 0.4, W * 1.15, 0, W * 0.75); c.closePath(); c.fillStyle = INK; c.fill(); c.strokeStyle = RIM; c.lineWidth = 4; c.stroke(); };
    c.save(); if (q > 0) c.scale(back, 1); c.beginPath(); c.rect(-W, -W * 2, k + W, W * 4); c.clip(); body(); c.restore();
    if (fall < 1) { c.save(); c.translate(k + fall * s * 0.5, -fall * 12); c.rotate(-fall * 0.55); c.translate(-k, 0); c.globalAlpha = f * (1 - fall); c.beginPath(); c.rect(k, -W * 2, L, W * 4); c.clip(); body(); c.restore(); }
    if (q > 0 && q < 0.25) line(c, [[k * back, -W * 1.2], [k * back, W * 1.2]], 5 * (1 - q * 4) + 1, MOON);
    const o = q < 0 ? 0.12 + 0.62 * abs(cos(min(1, t / snip) * PI * 1.5)) : 0.03, Lb = s * 0.92; // one practice snip, then the cut
    c.translate(k + 4, W * 2.1); c.rotate(-0.06); c.globalAlpha = f * seg(t, 0.04, 0.14) * (1 - seg(q, 0.16, 0.34));
    for (const m of [-1, 1]) { c.save(); c.scale(m, 1); c.rotate(o * 0.62); c.beginPath(); c.moveTo(-5, 0); c.lineTo(-3, -Lb); c.quadraticCurveTo(s * 0.17, -Lb * 0.45, 13, 6); c.closePath(); c.fillStyle = m > 0 ? MOON : MIST; c.fill(); c.strokeStyle = DUSK; c.lineWidth = 3.5; c.lineJoin = 'round'; c.stroke(); c.strokeStyle = DUSK; c.lineWidth = 13; ell(c, -17, 33, 14, 20, 0.35); c.stroke(); c.strokeStyle = m > 0 ? MOON : MIST; c.lineWidth = 6.5; c.stroke(); c.restore(); }
    dot(c, 0, 0, 6, DUSK); c.restore();
  };

  // nightfall: two curtains of dusk are drawn together in front of the foe
  ARCH.b_curtain = (c, t, d, e, p) => {
    const s = e.sB, W = s * 1.3, shut = p.shut || 0.5, k = es(seg(t, 0, shut)), f = 1 - seg(t, d - 0.26, d), X = e.B.x, y0 = -24, y1 = e.gB + s * 0.22, n = 7;
    c.globalAlpha = f * 0.96;
    for (const m of [-1, 1]) {
      const inner = mix(W * 1.02, -3, k), w = (W * 1.06 - inner) / n; if (w < 0.6) continue;
      for (let i = 0; i < n; i++) { const a = inner + i * w, sw = sin(t * 7 + i * 1.7) * 5 * (1 - k * 0.6); c.fillStyle = i % 2 ? '#241b4e' : '#40327e'; c.beginPath(); c.moveTo(X + m * a, y0); c.lineTo(X + m * (a + w + 0.8), y0); c.lineTo(X + m * (a + w + 0.8 + sw * 0.5), y1 - 4); c.quadraticCurveTo(X + m * (a + w / 2 + sw), y1 + 15, X + m * (a + sw * 0.5), y1 - 4); c.closePath(); c.fill(); c.strokeStyle = rgba(RIM, 0.75); c.lineWidth = 2.5; c.beginPath(); c.moveTo(X + m * (a + w + sw * 0.5), y1 - 4); c.quadraticCurveTo(X + m * (a + w / 2 + sw), y1 + 15, X + m * (a + sw * 0.5), y1 - 4); c.stroke(); }
      line(c, [[X + m * inner, y0], [X + m * inner, y1 - 4]], 3.5, MIST);
    }
    const g = seg(t, shut - 0.06, shut + 0.16); if (g <= 0) return; // night embroidery comes up once the cloth is closed
    c.globalAlpha = f * g; glow(c, X, e.B.y - 8, s * 0.6, MOON, 0.5); prop(c, 'moon', X, e.B.y - 8 + sin(t * 4) * 4, s * 0.27, 0.35, { c: MOON, c2: DUSK, c3: MOON });
    for (let i = 0; i < 15; i++) { const x = X + (H(i, 2) - 0.5) * W * 1.75, y = mix(40, y1 - 30, H(i, 3)); if (hypot(x - X, y - e.B.y) < s * 0.38) continue; spiky(c, x, y, 4, 2, 6 + 5 * H(i, 4) * (0.6 + 0.4 * sin(t * 9 + i)), 0, MIST); }
  };

  // pilfer: a thin arm of shadow reaches over, plucks a light off the foe and tucks it away
  ARCH.b_pilfer = (c, t, d, e, p) => {
    const grab = p.grab || 0.32, home = grab + 0.36, k = t < grab ? eo(seg(t, 0, grab - 0.04)) : 1 - es(seg(t, grab + 0.05, home)), q = t - grab, BX = e.B.x - 6 * e.dir, BY = e.B.y - 8;
    const pos = (s) => [mix(e.A.x, BX, s), mix(e.A.y, BY, s) - sin(PI * s) * 62 + sin(s * 8 - t * 5) * 12 * sin(PI * s)], [x, y] = pos(k), sc = e.S * 1.15;
    if (q > 0) { const a = 1 - seg(q, 0.05, 0.4); puff(c, e.B.x, e.B.y, e.sB * 0.55, INK, 0.75 * a); c.strokeStyle = rgba(RIM, a); c.lineWidth = 5; const r = e.sB * (0.2 + 0.5 * eo(seg(q, 0, 0.3))); ell(c, e.B.x, e.B.y, r, r); c.stroke(); sparks(c, BX, BY, q, 0.34, 11, 85, { c: RIM, c3: MOON }, 2); }
    if (q > 0.05 && t < home + 0.15) for (let i = 0; i < 11; i++) { const s = k + i * 0.045; if (s > 1) break; const w = pos(s); dot(c, w[0], w[1] + sin(i * 2 + t * 9) * 7, 6 * (1 - i / 11), rgba(MOON, 0.9 * (1 - i / 11))); }
    if (k > 0.02) {
      const P = curve(26, (j) => pos(j * k)), a = atan2(P[26][1] - P[24][1], P[26][0] - P[24][0]), shut = seg(q, -0.05, 0.02);
      ribbon(c, P, 13 * sc, RIM, (s) => 1 - 0.55 * s); ribbon(c, P, 9 * sc, INK, (s) => 1 - 0.55 * s);
      const orb = () => { glow(c, x, y, 62 * sc, MOON, 1); dot(c, x + cos(a) * 14, y + sin(a) * 14, 13 * sc, MOON); dot(c, x + cos(a) * 14, y + sin(a) * 14, 8 * sc, '#ffffff'); };
      if (q > -0.05) orb();
      for (const o of [-1, 0, 1]) { const b = a + o * mix(1.05, 0.62, shut), F = [[x - cos(a) * 6, y - sin(a) * 6], [x + cos(b) * 20 * sc, y + sin(b) * 20 * sc], [x + cos(a + o * mix(0.75, 0.12, shut)) * 40 * sc, y + sin(a + o * mix(0.75, 0.12, shut)) * 40 * sc]]; if (!o && shut > 0.5) continue; const g = curve(8, (j) => { const u = 1 - j; return [F[0][0] * u * u + 2 * F[1][0] * u * j + F[2][0] * j * j, F[0][1] * u * u + 2 * F[1][1] * u * j + F[2][1] * j * j]; }); ribbon(c, g, 8.5 * sc, RIM, (s) => 1 - s * 0.85); ribbon(c, g, 5.5 * sc, INK, (s) => 1 - s * 0.85); }
    } else if (t < grab) glow(c, BX, BY, 40, MOON, 0.8);
    if (q < 0) { glow(c, BX, BY, 50, MOON, 0.9); dot(c, BX, BY, 12 * sc, MOON); dot(c, BX, BY, 7 * sc, '#ffffff'); }
    const h = t - home; if (h > -0.04) { const a = 1 - seg(h, 0.1, d - home), r = e.sA * (0.2 + 0.4 * eo(seg(h, 0, 0.25))); glow(c, e.A.x, e.A.y, e.sA * 0.6, MOON, 0.9 * a); c.strokeStyle = rgba(MOON, a); c.lineWidth = 4; ell(c, e.A.x, e.A.y, r, r); c.stroke(); for (let i = 0; i < 8; i++) { const v = cl(h * 2.4 + H(i, 1) * 0.3); prop(c, 'plus', e.A.x + (H(i, 4) - 0.5) * e.sA, e.A.y + e.sA * (0.3 - 0.8 * v), 9, 0, { c: RIM, c2: INK, c3: MOON }, a); } }
  };

  // behind: a hooded shadow stands up at the foe's back
  ARCH.b_behind = (c, t, d, e, p) => {
    const hit = p.hit || 0.36, k = eo(seg(t, 0, 0.2)), q = t - hit, down = ei(seg(q, 0.18, 0.4)), x = e.B.x + e.sB * mix(0.78, 0.5, es(seg(t, hit - 0.07, hit))) * e.dir, y = e.gB + 4, h = e.sB * 1.6 * k * (1 - down);
    c.globalAlpha = k * (1 - down); c.fillStyle = INK; ell(c, x, y, e.sB * 0.55, 15); c.fill(); c.strokeStyle = RIM; c.lineWidth = 3; c.stroke(); c.globalAlpha = 1;
    wraith(c, x, y, h, -e.dir, mix(0.02, 0.3, es(seg(t, 0.14, hit))), seg(t, 0.12, 0.2) * 1.25, 0.97, t);
    if (t > 0.1 && t < hit) { const a = seg(t, 0.1, 0.2); line(c, [[e.B.x, e.B.y - e.sB * 0.78], [e.B.x, e.B.y - e.sB * 0.98]], 9, rgba(INK, a)); line(c, [[e.B.x, e.B.y - e.sB * 0.78], [e.B.x, e.B.y - e.sB * 0.98]], 5, rgba(MOON, a)); dot(c, e.B.x, e.B.y - e.sB * 0.64, 5.5, rgba(INK, a)); dot(c, e.B.x, e.B.y - e.sB * 0.64, 3.8, rgba(MOON, a)); }
  };

  // twofold: the second blow, thrown by the shadow from the other side
  ARCH.b_shadowrush = (c, t, d, e, p) => {
    const fly = p.fly || 0.15, k = ei(seg(t, 0, fly)), q = t - fly, a = seg(t, 0, 0.05) * (1 - seg(q, 0.12, 0.3)), x = e.B.x + mix(1.9, 0.42, k) * e.sB * e.dir, y = e.gB + 4;
    for (let i = 0; i < 4; i++) { const yy = y - e.sB * (0.2 + i * 0.25), L = 120 * (1 - k * 0.5); ribbon(c, [[x + (L + 40) * e.dir, yy], [x + L * 0.5 * e.dir, yy], [x, yy]], 7, rgba(i % 2 ? RIM : INK, 0.8 * a), (s) => s); }
    wraith(c, x, y, e.sB * 1.15, -e.dir, 0.42, 1.2, a, t);
  };

  // ringdark: a black disc slides over a pale one round the foe; its rim burns
  ARCH.b_ringdark = (c, t, d, e, p) => {
    const full = p.full || 0.38, R = e.sB * 0.74 * e.S * eo(seg(t, 0, 0.16)), x = e.B.x, y = e.B.y, q = t - full, end = ei(seg(t, d - 0.24, d)), a = 1 - end, k = es(seg(t, 0.08, full)), r = R * (1 + end * 0.35);
    if (q < 0) { glow(c, x, y, R * 1.7, MOON, 0.55); c.save(); ell(c, x, y, R, R); c.fillStyle = rgba(MOON, 0.55); c.fill(); c.strokeStyle = '#fffbe0'; c.lineWidth = 5; c.stroke(); c.clip(); dot(c, x + (1 - k) * R * 2.05 * e.dir, y - (1 - k) * R * 0.5, R * 1.01, INK); c.restore(); return; }
    const u = eo(seg(q, 0, 0.14)); glow(c, x, y, R * (1.5 + 0.6 * u), '#ffb14a', 0.95 * a);
    for (const [m, col] of [[1, '#c4502e'], [0.72, '#ffb14a'], [0.42, '#fff6c8']]) { const P = [], n = 26; for (let i = 0; i < n * 2; i++) { const g = i * PI / n + t * 0.9, w = i % 2 ? 1.02 : 1.05 + (0.16 + 0.42 * H(i, 3) * (0.7 + 0.3 * sin(t * 19 + i * 1.7))) * m * u; P.push([x + cos(g) * r * w, y + sin(g) * r * w]); } c.globalAlpha = a; poly(c, P, col); }
    dot(c, x, y, r, rgba('#0a0618', 1)); c.strokeStyle = '#fffbe0'; c.lineWidth = 5; ell(c, x, y, r, r); c.stroke();
    const z = seg(q, 0, 0.32); if (z < 1) { c.strokeStyle = rgba(MOON, 1 - z); c.lineWidth = 8 * (1 - z) + 1; ell(c, x, y, R * (1 + 1.1 * eo(z)), R * (1 + 1.1 * eo(z))); c.stroke(); }
  };

  // moongulp: a moon hangs over the foe, a black maw closes over both and the light goes out
  ARCH.b_moongulp = (c, t, d, e, p) => {
    const snap = p.snap || 0.42, s = e.sB * e.S, x = e.B.x, y = e.B.y - s * 0.3, q = t - snap, k = ei(seg(t, snap - 0.16, snap)), come = eo(seg(t, 0.05, 0.28)), R = s * 1.5, f = 1 - seg(q, 0.2, 0.42), mr = s * 0.36, my = y - s * 0.42;
    if (q < 0.02) { const g = eo(seg(t, 0, 0.14)); glow(c, x, my, mr * 3.2 * g, MOON, 1); dot(c, x, my, mr * g, MOON); for (const [a, b, z] of [[-0.3, -0.2, 0.22], [0.32, 0.15, 0.28], [-0.1, 0.45, 0.16]]) dot(c, x + a * mr, my + b * mr, z * mr * g, '#d9c984'); }
    if (q > 0) screen(c, rgba('#06030f', 0.82 * min(1, q / 0.03) * (1 - seg(q, 0.16, d - snap)))); // sudden dark
    c.save(); c.translate(x - R * 0.98 * e.dir - (1 - come) * 150 * e.dir, y); c.scale(e.dir, 1); c.globalAlpha = come * f; // hinge lies on the user's side
    for (const m of [-1, 1]) {
      c.save(); c.scale(1, m); c.rotate(mix(0.62, 0.02, k)); c.beginPath(); c.moveTo(-R * 0.2, 0); c.quadraticCurveTo(R * 0.25, R * 0.72, R * 1.15, R * 0.5); c.quadraticCurveTo(R * 1.85, R * 0.34, R * 1.92, -R * 0.12);
      const n = 7; for (let i = 0; i < n; i++) { const xa = R * (1.76 - i * 0.24), tip = i === 0 ? 0.26 : 0.17 - 0.012 * i; c.lineTo(xa, R * 0.05); c.lineTo(xa - R * 0.12, -R * (i % 2 === (m > 0 ? 1 : 0) ? tip : tip * 0.6)); } c.lineTo(R * 0.12, R * 0.04); c.closePath();
      c.fillStyle = INK; c.fill(); c.strokeStyle = RIM; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke();
      if (m < 0) { c.fillStyle = MOON; c.beginPath(); c.moveTo(R * 0.72, R * 0.36); c.quadraticCurveTo(R * 0.95, R * 0.5, R * 1.16, R * 0.3); c.quadraticCurveTo(R * 0.92, R * 0.33, R * 0.72, R * 0.36); c.fill(); }
      c.restore();
    }
    c.restore();
    if (q > 0) { const a = 1 - seg(q, 0.05, 0.36), g = eo(seg(q, 0, 0.3)); ribbon(c, curve(14, (j) => [x + (j - 0.5) * s * 2.6, y + sin(j * PI) * 8]), 9 * a, MOON); for (let i = 0; i < 14; i++) { const v = i * TAU / 14, r = s * (0.5 + 0.95 * g * (0.6 + 0.5 * H(i, 1))); dot(c, x + cos(v) * r, y + sin(v) * r * 0.8, 6 * a, i % 3 ? MOON : RIM); } }
  };

  // starless: night spreads over everything, its stars go out in turn, then the empty sky comes down
  ARCH.b_starless = (c, t, d, e, p) => {
    const drop = p.drop || 0.66, land = drop + 0.12, q = t - land, f = 1 - seg(t, d - 0.3, d), n = 26, cover = eo(seg(t, 0, 0.2)), W = G.W, bot = (G.H + 40) * cover;
    c.globalAlpha = f; const g = c.createLinearGradient(0, 0, 0, bot); g.addColorStop(0, rgba('#0a0620', 0.94)); g.addColorStop(0.7, rgba('#1a1142', 0.8)); g.addColorStop(1, rgba('#2a1e60', 0.3)); c.fillStyle = g; c.fillRect(-30, -30, W + 60, bot + 30);
    for (let i = 0; i < n; i++) { const off = 0.2 + (i + 0.5) / n * (drop - 0.24), x = 40 + ((i * 0.618) % 1) * (W - 80), y = 30 + ((i * 0.381 + 0.13) % 1) * 330, z = t - off; if (y > bot) continue; if (z < 0) { const r = (9 + 9 * H(i, 4)) * (0.85 + 0.15 * sin(t * 20 + i)); glow(c, x, y, r * 2.6, MIST, 0.8); spiky(c, x, y, 4, r * 0.22, r, 0, i % 4 ? '#ffffff' : MOON); } else if (z < 0.16) { c.strokeStyle = rgba(RIM, 1 - z / 0.16); c.lineWidth = 2.5; ell(c, x, y, 5 + z * 90, 5 + z * 90); c.stroke(); } }
    const k = ei(seg(t, drop, land)), X = e.B.x, s = e.sB * e.S, top = mix(-150, e.gB - s * 0.95, k), w = s * 1.45, sq = eo(seg(q, 0, 0.2)), h = s * 0.95; // the slab of void
    if (t > drop) {
      const y0 = q > 0 ? mix(top, e.gB - 26, sq * 0.8) : top, y1 = q > 0 ? e.gB + 10 : top + h, ww = w * (1 + sq * 0.55); c.beginPath(); c.moveTo(X - ww * 0.92, y0); c.quadraticCurveTo(X, y0 - 26 * (1 - sq), X + ww * 0.92, y0); c.lineTo(X + ww, y1); c.quadraticCurveTo(X, y1 + 30, X - ww, y1); c.closePath(); c.fillStyle = '#04020c'; c.fill(); c.strokeStyle = MIST; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke();
      if (q < 0) for (let i = 0; i < 7; i++) { const x = X + (i / 6 - 0.5) * 1.8 * w; line(c, [[x, y0 - 30], [x, y0 - 120 - 60 * H(i, 1)]], 5, rgba(RIM, 0.9)); }
      if (q > 0) { for (let i = 0; i < 3; i++) { const z = seg(q, i * 0.07, 0.34 + i * 0.07); if (z > 0 && z < 1) { c.strokeStyle = rgba(i % 2 ? RIM : MIST, 1 - z); c.lineWidth = 11 * (1 - z) + 1; const r = w * (1 + 1.6 * eo(z)); ell(c, X, e.gB + 6, r, r * 0.26); c.stroke(); } } for (let i = 0; i < 16; i++) { const z = seg(q, 0, 0.42), a = -PI * (i + 0.5) / 16; prop(c, 'shard', X + cos(a) * (w + 150 * eo(z)), e.gB + sin(a) * 120 * eo(z) + 80 * z * z, 13, z * 6 + i, { c: DUSK, c2: MIST, c3: RIM }, f * (1.2 - z)); } }
    }
  };

  // ---------------- gear ----------------
  function rivet(c, x, y, r, rot) { c.save(); c.translate(x, y); c.rotate(rot); c.lineWidth = max(2.5, r * 0.18); c.strokeStyle = DARK; c.lineJoin = 'round'; c.fillStyle = STEEL; c.beginPath(); c.rect(-r * 1.35, -r * 0.38, r * 1.5, r * 0.76); c.fill(); c.stroke(); c.fillStyle = BRASS; c.beginPath(); c.moveTo(0, -r * 0.95); c.quadraticCurveTo(r * 1.25, -r * 0.9, r * 1.25, 0); c.quadraticCurveTo(r * 1.25, r * 0.9, 0, r * 0.95); c.closePath(); c.fill(); c.stroke(); c.restore(); }
  // rivet: one loose rivet pops, pings off the foe, hops on the ground and rolls home
  ARCH.b_rivet = (c, t, d, e, p) => {
    const fly = p.fly || 0.15, r = 17, M = e.M, B = e.B, q = t - fly, f = 1 - seg(t, d - 0.14, d);
    if (t < 0.16) { spiky(c, M.x, M.y, 7, 8, 38 * (1 - t / 0.2), 0.3, '#fff6d0', HOT, 3); }
    if (q < 0) { const s = t / fly, x = mix(M.x, B.x, s), y = mix(M.y, B.y, s) - sin(PI * s) * 16; ribbon(c, curve(8, (j) => { const v = max(0, s - 0.45 * (1 - j)); return [mix(M.x, B.x, v), mix(M.y, B.y, v) - sin(PI * v) * 16]; }), 12, rgba(PALE, 0.9), (v) => v); rivet(c, x, y, r, atan2(B.y - M.y, B.x - M.x)); return; }
    const z = seg(q, 0, 0.16); if (z < 1) { spiky(c, B.x, B.y, 8, 16 * (1 - z), 58 * (0.6 + z * 0.6), 0.2, rgba('#ffffff', 1 - z), rgba(BRASS, 1 - z), 4); } sparks(c, B.x, B.y, q, 0.34, 12, 90, { c: HOT, c3: PALE }, 3);
    const k = seg(q, 0, 0.24), x1 = B.x - 74 * e.dir, gy = e.gB + 10; let x, y, a; // up and back, two hops, then rolling
    if (k < 1) { x = mix(B.x, x1, k); y = mix(B.y, gy, k * k) - sin(PI * min(1, k * 1.1)) * 62; a = -t * 26 * e.dir; } else { const h = q - 0.24; x = x1 - h * 210 * e.dir; y = gy - abs(sin(min(1, h / 0.22) * PI * 2)) * 17 * (1 - min(1, h / 0.22)) + h * 40; a = -x / 14; }
    c.globalAlpha = f; if (k >= 0.6) { c.fillStyle = 'rgba(10,12,24,0.35)'; ell(c, x, gy + 13, 17, 5); c.fill(); } rivet(c, x, y, r, a);
  };

  // semaphore: a shuttered lens signals long, short, long; each flash crosses as a bar of light
  ARCH.b_semaphore = (c, t, d, e) => {
    const M = e.M, B = e.B, an = atan2(B.y - M.y, B.x - M.x), D = hypot(B.x - M.x, B.y - M.y), F = [[0.02, 0.15], [0.21, 0.05], [0.31, 0.15]], fly = 0.17, f = bell(t / d, 0.06, 0.2); let on = 0;
    c.save(); c.translate(M.x, M.y); c.rotate(an);
    for (const [s, len] of F) {
      const h = min(1, (t - s) / fly), tl = max(0, (t - s - len) / fly); if (t > s && t < s + len) on = 1; if (h <= 0 || tl >= 1) continue;
      const x0 = tl * D, x1 = h * D, w = (x) => 8 + 15 * x / D; poly(c, [[x0, -w(x0) * 1.9], [x1, -w(x1) * 1.9], [x1, w(x1) * 1.9], [x0, w(x0) * 1.9]], rgba(TEAL, 0.3)); poly(c, [[x0, -w(x0)], [x1, -w(x1)], [x1, w(x1)], [x0, w(x0)]], TEAL, '#1f7f86', 3.5); poly(c, [[x0, -w(x0) * 0.42], [x1, -w(x1) * 0.42], [x1, w(x1) * 0.42], [x0, w(x0) * 0.42]], '#f2fffd');
    }
    c.restore();
    for (const [s, len] of F) { const q = t - s - fly, L = len + 0.12; if (q > 0 && q < L) { const a = 1 - seg(q, len * 0.7, L); glow(c, B.x, B.y, 88, TEAL, a); spiky(c, B.x, B.y, 8, 13, (len > 0.1 ? 60 : 38) * (0.8 + 0.2 * sin(q * 60)), s * 9, rgba('#f2fffd', a), rgba('#1f9c9c', a), 3.5); sparks(c, B.x, B.y, q, L, 7, 80, { c: TEAL, c3: '#ffffff' }, s * 30); } }
    c.globalAlpha = f; if (on) glow(c, M.x, M.y, 80, TEAL, 1); dot(c, M.x, M.y, 25, DARK); dot(c, M.x, M.y, 21, BRASS); dot(c, M.x, M.y, 15.5, on ? '#eafffb' : '#1d4a58'); c.strokeStyle = DARK; c.lineWidth = 3; if (!on) for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(M.x - 14, M.y + i * 7); c.lineTo(M.x + 14, M.y + i * 7); c.stroke(); }
  };

  // uncoil: a spring is pressed flat, then lets go all the way to the foe
  ARCH.b_uncoil = (c, t, d, e, p) => {
    const rel = p.rel || 0.09, hit = rel + 0.07, q = t - hit, x0 = e.A.x + 10 * e.dir, y0 = e.A.y + 8, an = atan2(e.B.y - y0, e.B.x - x0), D = hypot(e.B.x - x0, e.B.y - y0), f = 1 - seg(q, 0.24, 0.42);
    const L = q < 0 ? (t < rel ? mix(100, 34, eo(t / rel)) : mix(34, D, ei(seg(t, rel, hit)))) : D * (1 - 0.6 * ei(seg(q, 0.1, 0.4))) * (1 - 0.1 * exp(-q * 9) * abs(sin(q * 34))), n = 9, R = mix(46, 28, cl(L / D));
    c.save(); c.translate(x0, y0); c.rotate(an); c.globalAlpha = f;
    for (const back of [1, 0]) for (let i = 0; i < n; i++) { const P = curve(12, (j) => { const a = PI * (back ? 1 + j : j) , s = (i + (back ? 0.5 : 0) + j * 0.5) / n; return [s * L, -cos(a) * R * (1 + 0.1 * sin(s * 12 - t * 50) * seg(t, rel, hit))]; }); line(c, P, back ? 10 : 13, DARK); line(c, P, back ? 5.5 : 8.5, back ? IRON : i % 3 === 1 ? PALE : BRASS); }
    c.fillStyle = STEEL; c.strokeStyle = DARK; c.lineWidth = 4; for (const x of [0, L]) { c.beginPath(); c.rect(x - 6, -R * 1.2, 12, R * 2.4); c.fill(); c.stroke(); }
    if (t > rel && q < 0.08) for (let i = 0; i < 5; i++) line(c, [[L * 0.1, (i - 2) * 30], [L * 0.72, (i - 2) * 24]], 4, rgba(PALE, 0.75));
    if (t < rel) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(c, [[L + 28 + i * 13, s * (12 + i * 8)], [L + 16 + i * 13, 0]], 4, rgba(PALE, 0.8));
    c.restore();
  };

  // teeth: a handful of small cogs, each lands with its own ping and bounces off
  ARCH.b_teeth = (c, t, d, e, p) => {
    const n = p.n || 4, gap = p.gap || 0.1, fly = p.fly || 0.17, cols = [BRASS, STEEL, TEAL, '#d9793c'];
    for (let i = 0; i < n * 2; i++) { // odd ones miss narrowly and only bounce past
      const real = i % 2 === 0, tt = t - (i >> 1) * gap - (real ? 0 : 0.035); if (tt < 0) continue; const s = e.sB, x1 = e.B.x + [-0.22, 0.2, -0.04, 0.26][(i >> 1) % 4] * s, y1 = real ? e.B.y + [-0.2, 0.05, 0.26, -0.34][(i >> 1) % 4] * s : e.gB + 8, r = (real ? 20 : 12) * (0.85 + 0.35 * H(i, 2)), k = tt / fly, col = cols[(i + (i >> 1)) % 4], nt = real ? 8 : 6, xx = real ? x1 : x1 - 50 * e.dir;
      if (k < 1) { const at2 = (v) => [mix(e.M.x, xx, v), mix(e.M.y, y1, v) - sin(PI * v) * (46 + 22 * H(i, 3))], [x, y] = at2(k); ribbon(c, curve(8, (j) => at2(max(0, k - 0.3 * (1 - j)))), r * 0.7, rgba(col, 0.55), (v) => v); cog(c, x, y, r, t * 22 + i, nt, col, DARK); } else {
        const q = tt - fly, z = q / 0.4; if (real && q < 0.17) { spiky(c, x1, y1, 7, 9, 40 * (0.6 + q * 4), i, rgba('#ffffff', 1 - q / 0.17), rgba(HOT, 1 - q / 0.17), 3); for (const a of [-2.3, -1.6, -0.9]) line(c, [[x1 + cos(a) * (30 + q * 170), y1 + sin(a) * (30 + q * 170)], [x1 + cos(a) * (46 + q * 200), y1 + sin(a) * (46 + q * 200)]], 4, rgba(PALE, 1 - q / 0.17)); }
        if (z < 1) { const g = e.gB + 14 - r * 0.6, sgn = i % 4 < 2 ? -1 : 1, h = real ? y1 : g, y = min(g, h - 190 * q + 1500 * q * q), hop = y >= g ? abs(sin(q * 17)) * 24 * (1 - z) : 0; cog(c, xx + sgn * q * 190, y - hop, r, t * 15 * sgn, nt, rgba(col, 1), DARK); }
      }
    }
  };

  // seam: plates slide in from both sides, lock, and the joint between them lights up
  ARCH.b_seam = (c, t, d, e, p) => {
    const s = e.sA, X = e.A.x, Y = e.A.y - s * 0.02, shut = p.shut || 0.34, h = s * 0.4, w = s * 0.62, f = 1 - seg(t, d - 0.22, d), q = t - shut, rows = 3, jag = 11;
    for (let r = 0; r < rows; r++) for (const m of [-1, 1]) {
      const tt = seg(t, r * 0.05, shut - 0.1 + r * 0.05), k = ei(tt), off = (1 - k) * 175 * m, y0 = Y - s * 0.62 + r * h, bow = [0.78, 1, 0.8][r], o = X + off, edge = (v) => (v % 2 ? jag : -jag); if (tt <= 0) continue;
      c.globalAlpha = min(1, tt * 3) * f * mix(0.96, 0.8, seg(q, 0, 0.2));
      const P = [[o + edge(0), y0 + 2], [o + edge(1), y0 + h * 0.5], [o + edge(2), y0 + h - 2], [o + m * w * bow * 0.9, y0 + h - 2], [o + m * w * bow, y0 + h * 0.5], [o + m * w * bow * 0.88, y0 + 2]]; poly(c, P, r % 2 ? IRON : '#7f8ca8', DARK, 5);
      poly(c, [[o + m * w * bow * 0.55, y0 + 4], [o + m * w * bow * 0.86, y0 + 4], [o + m * w * bow * 0.95, y0 + h * 0.5], [o + m * w * bow * 0.88, y0 + h - 4], [o + m * w * bow * 0.55, y0 + h - 4]], BRASS, DARK, 2.5);
      for (const v of [0.25, 0.75]) { dot(c, o + m * w * bow * 0.7, y0 + h * v, 5.5, DARK); dot(c, o + m * w * bow * 0.7, y0 + h * v, 3.2, PALE); }
      if (k < 1) for (const v of [0.3, 0.7]) line(c, [[o + m * w * 1.1, y0 + h * v], [o + m * (w * 1.1 + 46), y0 + h * v]], 4, rgba(PALE, 0.7));
    }
    if (q > 0) {
      const g = eo(seg(q, 0, 0.16)), a = f, y0 = Y - s * 0.62, Z = []; for (let i = 0; i <= 6; i++) Z.push([X + (i % 2 ? jag : -jag), y0 + i * h / 2]); const lit = Z.slice(0, max(2, Math.ceil(7 * g)));
      c.globalAlpha = a; glow(c, X, Y, s * 0.75 * g, TEAL, 0.9 * (1 - seg(q, 0.2, 0.5)) + 0.2); line(c, lit, 13, '#1b7f86'); line(c, lit, 8, TEAL); line(c, lit, 3.5, '#ffffff'); for (let r = 1; r < rows; r++) { const L = w * 0.8 * eo(seg(q, 0.05, 0.22)); line(c, [[X - L, y0 + r * h], [X + L, y0 + r * h]], 6, TEAL); line(c, [[X - L, y0 + r * h], [X + L, y0 + r * h]], 2.4, '#ffffff'); }
      sparks(c, X, Y - s * 0.3, q, 0.35, 10, 110, { c: TEAL, c3: PALE }, 5); sparks(c, X, Y + s * 0.3, q, 0.35, 10, 110, { c: HOT, c3: PALE }, 8);
    }
  };

  // spoked flywheel; blur 0..1 swaps spokes for streaks
  function wheel(c, x, y, r, rot, blur, a) {
    c.save(); c.translate(x, y); c.globalAlpha *= a; for (const [w, col] of [[r * 0.25, DARK], [r * 0.16, STEEL]]) { c.strokeStyle = col; c.lineWidth = w; ell(c, 0, 0, r * 0.88, r * 0.88); c.stroke(); }
    c.strokeStyle = DARK; c.lineWidth = r * 0.1; ell(c, 0, 0, r * 0.72, r * 0.72); c.stroke(); c.strokeStyle = BRASS; c.lineWidth = r * 0.055; c.stroke();
    for (let i = 0; i < 6; i++) { const g = rot + i * TAU / 6, P = [[cos(g) * r * 0.16, sin(g) * r * 0.16], [cos(g + 0.16) * r * 0.45, sin(g + 0.16) * r * 0.45], [cos(g) * r * 0.72, sin(g) * r * 0.72]]; if (blur > 0) { c.fillStyle = rgba(BRASS, 0.26 * blur); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r * 0.7, g - 0.5 * blur, g); c.closePath(); c.fill(); } line(c, P, r * 0.13, DARK); line(c, P, r * 0.07, BRASS); }
    for (let i = 0; i < 12; i++) { const g = rot + i * TAU / 12; dot(c, cos(g) * r * 0.88, sin(g) * r * 0.88, r * 0.035, DARK); } dot(c, 0, 0, r * 0.21, DARK); dot(c, 0, 0, r * 0.14, BRASS); dot(c, 0, 0, r * 0.06, DARK); c.restore();
  }
  // revup: a flywheel spins up round the user while the rev bars light one by one
  ARCH.b_revup = (c, t, d, e, p) => {
    const s = e.sA, X = e.A.x, Y = e.A.y, f = bell(t / d, 0.1, 0.2), full = p.full || 0.52, k = seg(t, 0.06, full), n = 9, on = Math.floor(k * n + 0.001), rot = t * 5 + t * t * 26, q = t - full;
    wheel(c, X, Y, s * 0.62, rot, k, 0.82 * f); c.globalAlpha = f;
    for (let i = 0; i < 5; i++) { const g = rot * 1.1 + i * TAU / 5; c.strokeStyle = rgba(i % 2 ? PALE : HOT, k); c.lineWidth = 5; c.lineCap = 'round'; ell(c, X, Y, s * (0.7 + 0.03 * (i % 3)), s * (0.7 + 0.03 * (i % 3)), 0, g, g + 0.25 + 0.8 * k); c.stroke(); }
    for (let i = 0; i < n; i++) { // tachometer
      const g = PI * (1.08 + 0.84 * i / (n - 1)), g0 = g - 0.115, g1 = g + 0.115, lit = i < on, r0 = s * 0.82, r1 = r0 + s * (0.13 + 0.018 * i), pop = lit ? 1 + 0.25 * max(0, 1 - (k * n - i - 1) * 2) : 1, col = !lit ? '#3a4460' : i < 4 ? TEAL : i < 7 ? BRASS : RED;
      if (lit) glow(c, X + cos(g) * (r0 + r1) / 2, Y + sin(g) * (r0 + r1) / 2, 28, col, 0.7 * f); poly(c, [[X + cos(g0) * r0, Y + sin(g0) * r0], [X + cos(g0) * r1 * pop, Y + sin(g0) * r1 * pop], [X + cos(g1) * r1 * pop, Y + sin(g1) * r1 * pop], [X + cos(g1) * r0, Y + sin(g1) * r0]], col, DARK, 3);
    }
    if (q > 0) { const z = seg(q, 0, 0.26); c.globalAlpha = 1 - z; for (let i = 0; i < 12; i++) { const g = i * TAU / 12, r = s * (0.75 + 0.45 * eo(z)); line(c, [[X + cos(g) * r, Y + sin(g) * r], [X + cos(g + 0.16) * (r + 24), Y + sin(g + 0.16) * (r + 24)]], 5, i % 2 ? HOT : PALE); } }
  };

  // calibrate: every needle swings, settles on zero, and the sight line snaps on to the foe
  ARCH.b_calibrate = (c, t, d, e, p) => {
    const s = e.sA, X = e.A.x, Y = e.A.y, f = bell(t / d, 0.08, 0.2), zero = p.zero || 0.46, sw = (o) => (t < zero ? 1.9 * exp(-5 * t) * cos(24 * t + o) * (1 - seg(t, zero - 0.1, zero)) : 0), q = t - zero, R = s * 0.66;
    c.globalAlpha = f; c.save(); c.translate(X, Y); c.rotate(sw(0.4) * 0.7); for (const [w, col] of [[8, DARK], [4, TEAL]]) { c.strokeStyle = col; c.lineWidth = w; ell(c, 0, 0, R, R); c.stroke(); for (let i = 0; i < 4; i++) { const g = i * PI / 2; line(c, [[cos(g) * R * 0.8, sin(g) * R * 0.8], [cos(g) * R * 1.18, sin(g) * R * 1.18]], w + 1, col); } } for (let i = 0; i < 32; i++) { if (i % 8 === 0) continue; const g = i * TAU / 32; line(c, [[cos(g) * R, sin(g) * R], [cos(g) * R * 0.92, sin(g) * R * 0.92]], 2.4, TEAL); } c.restore();
    for (const [i, x, y, r] of [[0, -0.66, -0.62, 0.21], [1, 0, -0.92, 0.25], [2, 0.66, -0.62, 0.21]]) {
      const cx = X + x * s, cy = Y + y * s, rr = r * s * eo(seg(t, i * 0.03, 0.14 + i * 0.03)), g = -PI / 2 + sw(i * 2.1) * 1.05; if (rr < 2) continue; dot(c, cx, cy, rr + 4, DARK); dot(c, cx, cy, rr, BRASS); dot(c, cx, cy, rr * 0.84, '#fdf3d6'); for (let j = -3; j <= 3; j++) { const b = -PI / 2 + j * 0.62; line(c, [[cx + cos(b) * rr * 0.76, cy + sin(b) * rr * 0.76], [cx + cos(b) * rr * 0.6, cy + sin(b) * rr * 0.6]], j ? 2.4 : 4.5, j ? DARK : RED); }
      line(c, [[cx - cos(g) * rr * 0.2, cy - sin(g) * rr * 0.2], [cx + cos(g) * rr * 0.64, cy + sin(g) * rr * 0.64]], 4, RED); dot(c, cx, cy, rr * 0.13, DARK); if (q > 0 && q < 0.25) { c.strokeStyle = rgba(TEAL, 1 - q * 4); c.lineWidth = 4; ell(c, cx, cy, rr + q * 110, rr + q * 110); c.stroke(); }
    }
    if (q > 0) { const k = eo(seg(q, 0, 0.12)), B = e.B, an = atan2(B.y - Y, B.x - X), x0 = X + cos(an) * R * 1.18, y0 = Y + sin(an) * R * 1.18, x1 = mix(x0, B.x, k), y1 = mix(y0, B.y, k); c.setLineDash([16, 10]); line(c, [[x0, y0], [x1, y1]], 6, DARK); line(c, [[x0, y0], [x1, y1]], 3.2, TEAL); c.setLineDash([]); const r = e.sB * mix(0.75, 0.42, eo(seg(q, 0.06, 0.2))); for (const [w, col] of [[8, DARK], [4.5, TEAL]]) for (let i = 0; i < 4; i++) { const a = i & 1 ? 1 : -1, b = i & 2 ? 1 : -1; line(c, [[B.x + a * r, B.y + b * (r - 22)], [B.x + a * r, B.y + b * r], [B.x + a * (r - 22), B.y + b * r]], w, rgba(col, seg(q, 0.04, 0.12))); } glow(c, X, Y, s * 0.8, TEAL, 0.6 * (1 - seg(q, 0, 0.25))); }
  };

  // vent: the valve wheel turns and steam shoots out as a hard jet that billows at the foe
  ARCH.b_vent = (c, t, d, e) => {
    const M = e.M, B = e.B, an = atan2(B.y - M.y, B.x - M.x), D = hypot(B.x - M.x, B.y - M.y), on = eo(seg(t, 0.07, 0.2)), off = seg(t, d * 0.62, d * 0.8), a = 1 - off, s = e.sB;
    for (let i = 0; i < 24; i++) { const z = (t - 0.18 - i * 0.017) / 0.42; if (z <= 0 || z >= 1) continue; const o = (H(i, 3) - 0.5) * 2, r = (22 + 34 * eo(z)) * e.S; puff(c, B.x + (o * 74 + 24 * e.dir) * (0.3 + z), B.y + (H(i, 5) - 0.4) * s * 0.7 - z * 74, r, i % 3 ? '#ffffff' : '#c3cede', 0.8 * (1 - z * z)); }
    if (on > 0 && off < 1) { c.save(); c.translate(M.x, M.y); c.rotate(an); const L = D * on, x0 = D * off * 0.8; for (const [w, col, al] of [[1, '#8fa0ba', 0.55], [0.74, '#dfe7f0', 0.95], [0.36, '#ffffff', 1]]) { const P = [], Q = []; for (let j = 0; j <= 16; j++) { const v = j / 16, x = mix(x0, L, v), h = (9 + 38 * x / D) * w * (1 + 0.16 * sin(v * 17 - t * 62)); P.push([x, -h]); Q.unshift([x, h]); } poly(c, P.concat(Q), rgba(col, al * a)); } for (let i = 0; i < 9; i++) { const v = (t * 4.5 + H(i, 1)) % 1; if (v < on) line(c, [[v * D, (H(i, 2) - 0.5) * 50 * v], [min(L, v * D + 44), (H(i, 2) - 0.5) * 58 * v]], 3, rgba('#8fa0ba', 0.9 * a)); } c.restore(); }
    if (t > 0.2) for (let i = 0; i < 9; i++) { const z = (t - 0.2 - i * 0.03) / 0.34; if (z > 0 && z < 1) prop(c, 'ember', B.x + (H(i, 8) - 0.5) * s * 1.1, B.y + s * 0.2 - z * 90, 8, -PI / 2, { c: HOT, c2: RED, c3: '#ffe08a' }, 1.3 - z); }
    const f = bell(t / d, 0.05, 0.2), g = eo(seg(t, 0, 0.2)) * 4.4; c.globalAlpha = f; c.save(); c.translate(M.x - 6 * e.dir, M.y); poly(c, [[-13, -15], [17 * e.dir, -11], [17 * e.dir, 11], [-13, 15]], IRON, DARK, 4); c.translate(0, -30); line(c, [[0, 0], [0, 16]], 8, DARK); c.scale(1, 0.62); for (const [w, col] of [[11, DARK], [6, RED]]) { c.strokeStyle = col; c.lineWidth = w; ell(c, 0, 0, 25, 25); c.stroke(); for (let i = 0; i < 3; i++) line(c, [[cos(g + i * PI / 3) * 24, sin(g + i * PI / 3) * 24], [-cos(g + i * PI / 3) * 24, -sin(g + i * PI / 3) * 24]], w * 0.75, col); } c.restore();
  };

  // auger: a drill leans into the foe and goes in turn by turn
  ARCH.b_auger = (c, t, d, e, p) => {
    const s = e.sB, touch = p.touch || 0.24, B = e.B, an = atan2(B.y - e.A.y, B.x - e.A.x), L = s * 1.1, h = s * 0.3, f = bell(t / d, 0.08, 0.2), k = es(seg(t, 0, touch)), q = t - touch, tip = mix(-s * 1.15, -s * 0.24, k) + s * 0.44 * seg(q, 0, d - touch - 0.2) + (q > 0 ? sin(t * 90) * 2.5 : 0);
    const X = (x) => B.x + cos(an) * x, Y = (x) => B.y + sin(an) * x;
    c.save(); c.translate(X(tip), Y(tip)); c.rotate(an); c.globalAlpha = f; const hw = (v) => h * Math.pow(v, 0.8); // v = 0 at the tip
    c.save(); c.beginPath(); c.moveTo(0, 0); for (let j = 1; j <= 10; j++) c.lineTo(-L * j / 10, -hw(j / 10)); for (let j = 10; j >= 1; j--) c.lineTo(-L * j / 10, hw(j / 10)); c.closePath(); c.fillStyle = STEEL; c.fill(); c.strokeStyle = DARK; c.lineWidth = 7; c.stroke(); c.clip();
    for (let i = -1; i < 7; i++) { const v = (i + (t * 4.5) % 1) / 5.5, P = curve(8, (j) => [-L * (v + 0.13 * j), mix(-h * 1.1, h * 1.1, j)]); line(c, P, 15, DARK); line(c, P.map((z) => [z[0] + 2, z[1]]), 8, BRASS); } c.restore();
    c.fillStyle = IRON; c.strokeStyle = DARK; c.lineWidth = 5; c.beginPath(); c.rect(-L - 24, -h * 1.12, 26, h * 2.24); c.fill(); c.stroke(); for (let i = 0; i < 4; i++) { const y = sin(t * 13 + i * PI / 2); if (cos(t * 13 + i * PI / 2) > 0) dot(c, -L - 11, y * h * 0.95, 5, PALE); } c.restore();
    if (q > 0 && t < d - 0.12) { // swarf thrown out along a spiral
      const x = X(max(tip, -s * 0.2) - s * 0.1), y = Y(max(tip, -s * 0.2) - s * 0.1); glow(c, x, y, 60, HOT, 0.9); for (let i = 0; i < 30; i++) { const z = (q * 2.6 + i / 30) % 1; if (q * 2.6 < z) continue; const a = i * TAU / 5 + z * 2.6 + t * 7, r = 14 + s * 0.85 * z; const b = a - 0.2, r2 = r - 15; line(c, [[x + cos(b) * r2, y + sin(b) * r2 * 0.85], [x + cos(a) * r, y + sin(a) * r * 0.85]], 5 * (1 - z) + 1, rgba(i % 3 ? HOT : PALE, 1 - z * z)); }
      spiky(c, x, y, 7, 10, 27 + 6 * sin(t * 50), t * 12, PALE, HOT, 3.5);
    }
  };

  // carrier: a modulated wave starts off the wrong way, bends round and finds its target
  ARCH.b_carrier = (c, t, d, e, p) => {
    const hit = p.hit || 0.4, M = e.M, B = e.B, k = es(seg(t, 0.04, hit)), q = t - hit, tail = seg(t, d - 0.3, d), f = 1 - seg(t, d - 0.15, d), way = (s) => [bez(M.x, M.x + 30 * e.dir, B.x + 105 * e.dir, B.x, s), bez(M.y, M.y - 285, B.y - 250, B.y, s)];
    const P0 = curve(80, (j) => mix(tail, k, j)), path = (amp, ph, fr) => P0.map((s) => { const a = way(s), b = way(min(1, s + 0.012)), z = way(max(0, s - 0.012)), dx = b[0] - z[0], dy = b[1] - z[1], l = hypot(dx, dy) || 1, env = 0.35 + 0.65 * abs(sin(s * 9 - t * 7)), o = amp * env * sin(s * fr - t * 34 + ph) * min(1, s * 9) * (1 - Math.pow(s, 8)); return [a[0] - dy / l * o, a[1] + dx / l * o]; });
    c.globalAlpha = f; const mid = P0.map(way); line(c, mid, 34, rgba(TEAL, 0.2)); const W = path(25, 0, 62), V = path(25, PI, 62); line(c, V, 6, rgba('#1b7f86', 0.9)); line(c, V, 3, BRASS); line(c, W, 12, '#14555f'); line(c, W, 7, TEAL); line(c, W, 2.8, '#ffffff');
    for (let i = 0; i < 3; i++) { const z = (t * 2.4 + i / 3) % 1; c.strokeStyle = rgba(TEAL, (1 - z) * f); c.lineWidth = 4; ell(c, M.x, M.y, 10 + z * 36, 10 + z * 36); c.stroke(); }
    if (q < 0) { const r = e.sB * mix(0.85, 0.5, k); for (const [w, col] of [[8, DARK], [4, TEAL]]) { c.strokeStyle = col; c.lineWidth = w; for (let i = 0; i < 4; i++) { ell(c, B.x, B.y, r, r, 0, t * 5 + i * PI / 2, t * 5 + i * PI / 2 + 0.8); c.stroke(); } } const [x, y] = way(k); glow(c, x, y, 50, TEAL, 1); dot(c, x, y, 12, '#ffffff'); } else if (t < d - 0.12) { glow(c, B.x, B.y, 110, TEAL, 0.9); spiky(c, B.x, B.y, 10, 22, 62 + 9 * sin(t * 60), t * 5, '#ffffff', TEAL, 5); for (let i = 0; i < 3; i++) { const z = (q * 3.4 + i / 3) % 1; c.strokeStyle = rgba(i % 2 ? BRASS : TEAL, 1 - z); c.lineWidth = 7 * (1 - z) + 1; ell(c, B.x, B.y, 30 + z * 95, 30 + z * 95); c.stroke(); } }
  };

  // press: a drop hammer in its guide rails comes down on the foe
  ARCH.b_press = (c, t, d, e, p) => {
    const s = e.sB * e.S, hit = p.hit || 0.24, X = e.B.x, g = e.gB + 6, W = s * 0.68, bh = s * 0.62, q = t - hit, k = t < 0.1 ? 0 : ei(seg(t, 0.1, hit)), rest = e.B.y - s * 0.02, lift = es(seg(q, 0.26, 0.5)), bot = q < 0 ? mix(66 - 14 * sin(seg(t, 0, 0.1) * PI), rest, k) : rest - (q < 0.1 ? 9 * sin(q / 0.1 * PI) : 0) - lift * 170, a = seg(t, 0, 0.07) * (1 - seg(q, 0.32, 0.5));
    c.globalAlpha = a; for (const m of [-1, 1]) { line(c, [[X + m * W * 1.1, -20], [X + m * W * 1.1, g]], 15, DARK); line(c, [[X + m * W * 1.1, -20], [X + m * W * 1.1, g]], 8, IRON); } 
    if (q > 0) { const z = 1 - seg(q, 0.1, 0.42); c.globalAlpha = 1; glow(c, X, rest + 12, s * 1.5, HOT, 1 * z); for (let i = 0; i < 18; i++) { const b = (i % 2 ? 0 : PI) + (H(i, 1) - 0.5) * 1.05, r0 = s * (0.5 + 0.8 * eo(seg(q, 0, 0.3))), r1 = r0 + s * (0.25 + 0.5 * H(i, 2)) * z; line(c, [[X + cos(b) * r0, rest + 14 + sin(b) * r0 * 0.9], [X + cos(b) * r1, rest + 14 + sin(b) * r1 * 0.9]], 7 * z + 0.5, i % 3 ? HOT : '#ffe9a0'); } poly(c, [[X - W * 1.7 * z - 8, rest + 14], [X, rest - 3], [X + W * 1.7 * z + 8, rest + 14], [X, rest + 32]], rgba('#fff2c0', z), rgba(HOT, z), 6); const v = seg(q, 0, 0.36); if (v < 1) { c.strokeStyle = rgba(HOT, 1 - v); c.lineWidth = 12 * (1 - v) + 1; ell(c, X, g, s * (0.6 + 1.5 * eo(v)), s * (0.6 + 1.5 * eo(v)) * 0.27); c.stroke(); } }
    c.globalAlpha = a; const top = bot - bh; c.fillStyle = STEEL; c.strokeStyle = DARK; c.lineWidth = 5; c.beginPath(); c.rect(X - s * 0.17, -30, s * 0.34, top + 34); c.fill(); c.stroke();
    if (q < 0 && k > 0) for (let i = -2; i <= 2; i++) line(c, [[X + i * W * 0.42, top - 16], [X + i * W * 0.42, top - 16 - 120 * k]], 6, rgba(PALE, 0.7));
    poly(c, [[X - W * 0.78, top], [X + W * 0.78, top], [X + W * 1.18, top + bh * 0.24], [X + W * 1.18, bot - bh * 0.28], [X + W * 0.9, bot], [X - W * 0.9, bot], [X - W * 1.18, bot - bh * 0.28], [X - W * 1.18, top + bh * 0.24]], IRON, DARK, 6); poly(c, [[X - W * 0.98, bot - bh * 0.3], [X + W * 0.98, bot - bh * 0.3], [X + W * 0.88, bot - 3], [X - W * 0.88, bot - 3]], q > 0 ? HOT : '#c9612c', DARK, 4); for (let i = -1; i <= 1; i++) poly(c, [[X + i * W * 0.62 - 15, top + bh * 0.6], [X + i * W * 0.62, top + bh * 0.24], [X + i * W * 0.62 + 15, top + bh * 0.6]], BRASS, DARK, 3);
    c.globalAlpha = 1; sparks(c, X, rest + 14, q, 0.5, 22, s * 1.5, { c: HOT, c3: '#ffe9a0' }, 4, true);
  };

  // runaway: the flywheel tears off its shaft, rolls over the foe and out of the field
  ARCH.b_runaway = (c, t, d, e, p) => {
    const hit = p.hit || 0.32, R = e.sB * 0.72 * e.S, D = e.B.x - e.A.x, go = 0.1, s = t < go ? 0 : Math.pow((t - go) / (hit - go), 1.25), x = e.A.x + D * s, gy = (v) => mix(e.gA, e.gB, min(1, v)) + 12, q = t - hit, hop = q > 0 ? abs(sin(min(1, q / 0.3) * PI)) * 74 : 0, y = gy(s) - R - hop, rot = (D * s) / R + t * 7 * e.dir;
    const b = seg(t, 0, go); if (t < go + 0.12) { const a = 1 - seg(t, go, go + 0.12); c.globalAlpha = a; spiky(c, e.A.x, gy(0) - R, 9, 20, R * (0.4 + 0.7 * b), 0.2, '#ffffff', HOT, 5); c.globalAlpha = 1; } // the shaft gives way
    if (s > 0) { const s0 = max(0, s - 0.95), P = curve(16, (j) => { const v = mix(s0, s, j); return [e.A.x + D * v, gy(v)]; }); ribbon(c, P, 13, DARK, (v) => v * 0.9 + 0.1); ribbon(c, P, 7, HOT, (v) => v); ribbon(c, P, 3, '#ffe9a0', (v) => v);
      for (let i = 0; i < 26; i++) { const z = ((t * 3.4 + H(i, 2)) % 1), v = s - z * 0.5; if (v < 0) continue; const xx = e.A.x + D * v, up = (50 + 85 * H(i, 4)) * sin(PI * z) ; line(c, [[xx, gy(v) - up], [xx - 17 * e.dir, gy(v) - up + 9 * cos(PI * z)]], 5 * (1 - z) + 1, rgba(i % 3 ? HOT : PALE, 1 - z)); }
      for (let i = 0; i < 9; i++) { const v = s - 0.1 - i * 0.1; if (v > 0) puff(c, e.A.x + D * v, gy(v) - 8 - i * 3, 15 + i * 3.5, '#b9a58e', 0.5 * (1 - i / 9)); }
      for (let i = 0; i < 5; i++) { const yy = y + (i - 2) * R * 0.42, w = Math.sqrt(1 - ((i - 2) * 0.42) ** 2) * R; line(c, [[x - (w + 14) * e.dir, yy], [x - (w + 70 + 70 * H(i, 1)) * e.dir, yy + 8]], 6, rgba(PALE, 0.75)); } }
    wheel(c, x, y, R * (0.55 + 0.45 * eo(b)), rot, 0.7, 1);
    if (q > 0) { const z = seg(q, 0, 0.3); if (z < 1) { spiky(c, e.B.x, e.B.y, 13, R * 0.5 * (1 - z), R * (1 + 0.7 * eo(z)), 0.1, rgba('#ffffff', 0.9 * (1 - z)), rgba(HOT, 1 - z), 7); } sparks(c, e.B.x, e.B.y, q, 0.5, 26, R * 2.2, { c: HOT, c3: PALE }, 6); for (let i = 0; i < 6; i++) { const v = seg(q, 0, 0.5), g = -PI * (0.15 + 0.14 * i); if (v < 1) { c.globalAlpha = 1 - v * v; cog(c, e.B.x + cos(g) * 170 * eo(v), e.B.y + sin(g) * 150 * eo(v) + 150 * v * v, 13 + 4 * (i % 3), t * 14 + i, 7, i % 2 ? STEEL : BRASS, DARK); } } c.globalAlpha = 1; }
  };

  // redline: the needle is driven into the red, then everything goes out in one blast
  ARCH.b_redline = (c, t, d, e, p) => {
    const fire = p.fire || 0.46, s = e.sA, X = e.A.x, Y = max(96, e.A.y - s * 0.84), q = t - fire, R = s * 0.38 * eo(seg(t, 0, 0.12)), M = e.M, B = e.B, f = 1 - seg(t, d - 0.16, d);
    if (q > 0) {
      const u = eo(seg(q, 0, 0.09)), v = seg(q, d - fire - 0.34, d - fire - 0.06), W = 74 * e.S * (0.35 + 0.65 * eo(seg(q, 0.02, 0.16))) * (1 - ei(v)) * (1 + 0.06 * sin(t * 80)), an = atan2(B.y - M.y, B.x - M.x), far = hypot(G.W, G.H);
      screen(c, rgba(HOT, 0.5 * (1 - seg(q, 0, 0.2)) + 0.1 * (1 - v)));
      if (W > 1) { c.save(); c.translate(M.x, M.y); c.rotate(an); const L = far * u; for (const [m, col] of [[1.18, '#7a1c14'], [1, RED], [0.76, HOT], [0.48, '#ffd45a'], [0.22, '#fffbe6']]) { const P = [], Q = []; for (let j = 0; j <= 30; j++) { const x = L * j / 30, w = W * m * (0.3 + 0.7 * min(1, x / 150)) * (1 + 0.13 * sin(j * 2.3 - t * 55) * m); P.push([x, -w]); Q.unshift([x, w]); } dot(c, 0, 0, W * m * 0.55, col); poly(c, P.concat(Q), col); }
        for (let i = 0; i < 16; i++) { const x = ((t * 3.2 + H(i, 1)) % 1) * L, y = (H(i, 2) - 0.5) * W * 2.7; line(c, [[x, y], [x + 80, y]], 5, i % 2 ? '#ffe9a0' : RED); } c.restore(); }
      if (u > 0.6 && v < 1) { glow(c, B.x, B.y, 190, '#ffd45a', 1 - v); spiky(c, B.x, B.y, 14, 50 * (1 - v), (118 + 14 * sin(t * 60)) * (1 - v * 0.6), t * 4, rgba('#fffbe6', 0.95), HOT, 7); for (let i = 0; i < 2; i++) { const z = (q * 2.6 + i / 2) % 1; c.strokeStyle = rgba('#ffd45a', (1 - z) * (1 - v)); c.lineWidth = 10 * (1 - z) + 1; ell(c, B.x, B.y, 80 + z * 170, 80 + z * 170); c.stroke(); } }
    }
    if (R < 3) return; const k = t < fire ? Math.floor(eo(seg(t, 0.06, fire - 0.1)) * 8) / 8 * 0.8 + 0.2 * eo(seg(t, 0.06, fire - 0.06)) : 1 - 0.95 * es(seg(q, 0.35, 0.65)), a0 = PI * 0.8, a1 = PI * 2.2, hot = seg(t, fire - 0.16, fire), j = hot * (1 - seg(q, 0.3, 0.5)), sx = sin(t * 97) * 4 * j, sy = cos(t * 83) * 4 * j;
    c.save(); c.globalAlpha = f; c.translate(X + sx, Y + sy); if (j > 0) glow(c, 0, 0, R * 2.1, RED, 0.9 * j); dot(c, 0, 0, R + 9, DARK); dot(c, 0, 0, R + 4, BRASS); dot(c, 0, 0, R * 0.92, '#fdf3d6'); c.lineCap = 'butt'; c.lineWidth = R * 0.2; for (const [u0, u1, col] of [[0, 0.5, '#58b9b4'], [0.5, 0.76, BRASS], [0.76, 1, RED]]) { c.strokeStyle = col; ell(c, 0, 0, R * 0.74, R * 0.74, 0, mix(a0, a1, u0), mix(a0, a1, u1)); c.stroke(); }
    for (let i = 0; i <= 8; i++) { const g = mix(a0, a1, i / 8); line(c, [[cos(g) * R * 0.86, sin(g) * R * 0.86], [cos(g) * R * 0.6, sin(g) * R * 0.6]], 3, DARK); } const g = mix(a0, a1, k) + 0.05 * sin(t * 120) * j; line(c, [[-cos(g) * R * 0.2, -sin(g) * R * 0.2], [cos(g) * R * 0.7, sin(g) * R * 0.7]], 9, DARK); line(c, [[0, 0], [cos(g) * R * 0.68, sin(g) * R * 0.68]], 4.5, RED); dot(c, 0, 0, R * 0.14, DARK);
    if (q > 0) for (const z of [[[-0.1, -0.9], [0.05, -0.45], [-0.2, -0.2], [0.02, 0.2]], [[0.05, -0.45], [0.45, -0.25], [0.6, 0.1]], [[-0.2, -0.2], [-0.6, 0.05]]]) line(c, z.map((v) => [v[0] * R, v[1] * R]), 3.5, DARK); c.restore();
    if (q > 0.25) for (let i = 0; i < 8; i++) { const z = seg(q, 0.25 + i * 0.03, 0.6 + i * 0.03); puff(c, X + (H(i, 1) - 0.5) * 90, Y - z * 85, 16 + 26 * z, '#8a8494', 0.6 * bell(z, 0.2, 0.5)); }
  };

  G.MoveFx.add({
    // 影 — ink bodies, violet rims, stolen light
    shade_graze: [0.62, 0.25, 0.18, 0.1, K.b_creep({ d: 0.55 }), K.b_cut({ at: 0.23, d: 0.32, x0: -0.75, y0: 0.42, x1: 0.8, y1: 0.24, bow: 0.05, w: 8, ...SH })],
    shade_snuff: [0.85, 0.3, 0.1, 0.32, K.b_snuff({ out: 0.27 })],
    shade_gnaw: [0.72, 0.21, 0.3, 0.12, K.b_gnaw({ snap: 0.2 }), K.b_cut({ at: 0.19, d: 0.34, x0: -0.5, y0: -0.5, x1: -0.35, y1: 0.5, bow: 0, w: 13, ...SH, c: MOON, c2: DUSK, c3: '#ffffff' })],
    shade_blot: [0.95, 0.27, 0.25, 0, K.b_blot({ land: 0.25 })],
    shade_trail: [1.05, 0.62, 0, 0.12, K.b_trail({}), K.cloud({ at: 0.66, d: 0.39, mode: 'self', n: 9, r: 30, a: 0.55, ns: 0, c: RIM, c2: DUSK, c3: MIST })],
    shade_scissor: [0.95, 0.42, 0.1, 0.15, K.b_scissor({ snip: 0.4 }), K.hex({ at: 0.46, d: 0.48, ...SH, c2: DUSK })],
    shade_nightfall: [1.1, 0.55, 0, 0.3, K.b_curtain({ shut: 0.48 })],
    shade_pilfer: [0.95, 0.34, 0.15, 0.22, K.b_pilfer({ grab: 0.32 })],
    shade_behind: [0.85, 0.38, 0.45, 0.25, K.b_behind({ hit: 0.36 }), K.b_cut({ at: 0.34, d: 0.4, x0: 0.85, y0: -0.85, x1: -0.8, y1: 0.62, bow: -0.28, w: 19, ...SH })],
    shade_twofold: [0.78, 0.14, 0.35, 0.12, K.dash({ d: 0.3, n: 4, h: 30, w: 7, fly: 0.12, ...SH }), K.b_cut({ at: 0.1, d: 0.3, x0: -0.75, y0: 0.5, x1: 0.75, y1: -0.55, bow: 0.26, w: 14, ...SH }), K.b_shadowrush({ at: 0.18, d: 0.5, fly: 0.15 }), K.b_cut({ at: 0.32, d: 0.36, ink: 1, x0: 0.8, y0: 0.5, x1: -0.8, y1: -0.55, bow: 0.26, w: 16, ...SH })],
    shade_ringdark: [1.05, 0.4, 0.6, 0.4, K.b_ringdark({ full: 0.38 })],
    shade_moongulp: [1.08, 0.44, 0.95, 0.3, K.b_moongulp({ snap: 0.42 })],
    shade_starless: [1.35, 0.8, 1, 0.2, K.b_starless({ drop: 0.66 })],

    // 械 — brass, steel and a teal signal light
    gear_rivet: [0.72, 0.16, 0.15, 0, K.b_rivet({ fly: 0.15 })],
    gear_semaphore: [0.78, 0.22, 0.1, 0.18, K.b_semaphore({})],
    gear_uncoil: [0.6, 0.17, 0.3, 0, K.b_uncoil({ rel: 0.09 }), K.impact({ at: 0.155, r: 52, n: 8, c: BRASS, c2: BROWN, c3: PALE })],
    gear_teeth: [0.9, 0.18, 0.15, 0, K.b_teeth({ n: 4, gap: 0.1 })],
    gear_seam: [0.88, 0.42, 0.12, 0, K.b_seam({ shut: 0.34 })],
    gear_revup: [0.9, 0.52, 0, 0.12, K.b_revup({ full: 0.5 })],
    gear_calibrate: [0.95, 0.48, 0, 0.18, K.b_calibrate({ zero: 0.46 })],
    gear_vent: [0.95, 0.26, 0.2, 0, K.b_vent({})],
    gear_auger: [1.0, 0.26, 0.35, 0, K.b_auger({ touch: 0.24 })],
    gear_carrier: [0.95, 0.42, 0.25, 0.25, K.b_carrier({ hit: 0.4 })],
    gear_press: [0.92, 0.26, 0.9, 0.12, K.b_press({ hit: 0.24 })],
    gear_runaway: [1.05, 0.33, 1, 0.12, K.b_runaway({ hit: 0.32 }), K.impact({ at: 0.46, on: 'A', r: 36, n: 7, ...FIRE })],
    gear_redline: [1.4, 0.52, 1, 0.35, K.b_redline({ fire: 0.46 })],
  });
})();
