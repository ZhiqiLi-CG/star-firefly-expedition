// star_2b 星角鲸 — the star-tadpole grown into a floating narwhal calf: a streamlined body, a long crystal tusk
// (the brow bud grown out, the lance horn to be), wing-fins with gold leading edges, a low crystal dorsal ridge,
// crescent flukes with crystal tips, and gold stars scattered along the back (the constellation to be).
// Units: forward is -x, y up, z towards the viewer. m:1 = mirrored in z.
(function () {
  // ---- vector kit, oriented plates, and an exact surface finder (same SDF as model3d/client.js) ----
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.sqrt(dot(a, a)), nrm = (a) => mul(a, 1 / len(a));
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp = (a, b, t) => add(a, mul(sub(b, a), t));
  // rotation [ax,ay,az] (R = Rz*Ry*Rx) whose local x is X and local y is N
  const orient = (X, N) => { X = nrm(X); N = nrm(sub(N, mul(X, dot(N, X)))); const Z = crs(X, N); return [Math.atan2(N[2], Z[2]), Math.asin(Math.max(-1, Math.min(1, -X[2]))), Math.atan2(X[1], X[0])]; };
  // flat plate: centre c, long axis X (radius l), face normal N (radius t), width w
  const plate = (c, X, N, l, t, w, col, o) => Object.assign({ c, r: [l, t, w], rot: orient(X, N), col, k: 1.5 }, o);
  // membrane plate spanning the triangle root A, free corners B, C
  const web = (A, B, C, col, o, f) => { f = f || {}; const M = lerp(B, C, 0.5), X = sub(M, A), N = crs(sub(B, A), sub(C, A)); return plate(lerp(A, M, f.c || 0.5), X, N, len(X) * (f.l || 0.52), f.t || 1.3, len(sub(B, C)) * (f.w || 0.42), col, o); };
  const bone = (a, b, ra, rb, col, o) => Object.assign({ a, b, ra, rb, col, k: 1.2 }, o);
  const rotM = ([ax, ay, az]) => { const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az); return [[cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx], [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx], [-sy, cy * sx, cy * cx]]; };
  const sdE = (p, r) => { const k0 = Math.hypot(p[0] / r[0], p[1] / r[1], p[2] / r[2]), k1 = Math.hypot(p[0] / (r[0] * r[0]), p[1] / (r[1] * r[1]), p[2] / (r[2] * r[2])); return (k0 * (k0 - 1)) / Math.max(k1, 1e-5); };
  const sdC = (p, a, b, r1, r2) => { const ba = sub(b, a), l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, pa = sub(p, a), y = dot(pa, ba), z = y - l2, q = sub(mul(pa, l2), mul(ba, y)), x2 = dot(q, q), y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2; if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2; if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1; return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1; };
  // finder(parts) → hit(origin, dir): first surface point of the blended geometry along the ray
  const finder = (parts) => {
    const geo = [];
    for (const p of parts) { if (p.paint) continue; geo.push(p); if (p.m) geo.push(p.a ? { ...p, a: [p.a[0], p.a[1], -p.a[2]], b: [p.b[0], p.b[1], -p.b[2]] } : { ...p, c: [p.c[0], p.c[1], -p.c[2]], rot: p.rot ? [-p.rot[0], -p.rot[1], p.rot[2]] : null }); }
    const G = geo.map((p) => (p.a ? { a: p.a, b: p.b, ra: p.ra, rb: p.rb, k: p.k == null ? 3 : p.k } : { c: p.c, r: p.r, R: rotM(p.rot || [0, 0, 0]), k: p.k == null ? 3 : p.k }));
    const sd = (P) => {
      let d = 1e5;
      for (const g of G) {
        let d2;
        if (g.a) d2 = sdC(P, g.a, g.b, g.ra, g.rb);
        else { const q = sub(P, g.c), R = g.R; d2 = sdE([R[0][0] * q[0] + R[1][0] * q[1] + R[2][0] * q[2], R[0][1] * q[0] + R[1][1] * q[1] + R[2][1] * q[2], R[0][2] * q[0] + R[1][2] * q[1] + R[2][2] * q[2]], g.r); }
        const k = Math.max(g.k, 1e-3), h = Math.min(1, Math.max(0, 0.5 + (0.5 * (d - d2)) / k)); d = d * (1 - h) + d2 * h - k * h * (1 - h);
      }
      return d;
    };
    return (o, dir) => { dir = nrm(dir); let t = 0; for (let i = 0; i < 400; i++) { const P = add(o, mul(dir, t)), d = sd(P); if (d < 0.01) return P; t += Math.max(d * 0.8, 0.02); if (t > 500) break; } return null; };
  };
  const MAIN = '#3438a6', DARK = '#23266e', BELLY = '#cdd3ff', GOLD = '#ffd24a', CRY = '#aee8ff', INK = '#10183a';
  const TT = [54, 60, 0];
  const FR = [-15, 44, 12.5], FX = nrm([0.72, -0.5, 0.48]), FN = [-0.35, 0.5, 0.8], FL = 13;
  const fin = plate(add(FR, mul(FX, FL - 1)), FX, FN, FL, 1.8, 5.5, MAIN, { g: 'fin', k: 2, m: 1 });
  const FZ = nrm(crs(FX, nrm(sub(FN, mul(FX, dot(FN, FX))))));
  const up = nrm([0.55, 1, 0]), dn = nrm([0.85, -0.55, 0]);
  const geo = [
    // body, rounded head, short beak, lower jaw
    { c: [0, 52, 0], r: [24, 15.5, 15], col: MAIN, k: 4 },
    { g: 'head', c: [-24, 54, 0], r: [17, 14.5, 13.5], col: MAIN, k: 9 },
    { g: 'head', c: [-39, 50, 0], r: [7, 7.5, 8.5], col: MAIN, k: 5 },
    { g: 'jaw', c: [-28, 44, 0], r: [15, 5, 10], rot: [0, 0, 0.05], col: MAIN, k: 2 },
    // tail stock and crescent flukes
    { g: 'tail', a: [18, 54, 0], b: [38, 57, 0], ra: 12, rb: 6, col: MAIN, k: 6 },
    { g: 'tail2', a: [38, 57, 0], b: TT, ra: 6, rb: 3.2, col: MAIN, k: 3.5 },
    plate(add(TT, mul(up, 10)), up, [0, 0, 1], 12, 2.2, 5, MAIN, { g: 'fluke', k: 2.2 }),
    plate(add(TT, mul(dn, 7)), dn, [0, 0, 1], 9, 2, 4.2, MAIN, { g: 'fluke', k: 2.2 }),
    fin,
  ];
  // crystal tusk: straight, slightly up, with spiral grooves painted later
  const TA = [-42, 56, 0], TB = [-80, 68, 0];
  const tusk = bone(TA, TB, 3, 0.4, CRY, { g: 'head', k: 1 });
  // low crystal dorsal ridge: three small nubs
  const ridge = [[-2, 67, 0.5, 5.5, 3.2], [8, 66, -0.1, 4.5, 2.8], [17, 63, -0.3, 3.6, 2.2]].map(([x, y, , l, w]) => plate([x, y + 1, 0], nrm([0.6, 0.8, 0]), [0, 0, 1], l, 1.4, w, CRY, { k: 1.2 }));
  const all = [...geo, tusk, ...ridge], hit = finder(geo), S = (x, y) => hit([x, y, 200], [0, 0, -1]);
  const V = nrm([-0.58, 0.14, 0.8]), see = (p) => hit(add(p, mul(V, 120)), mul(V, -1));
  const E = S(-32, 55), eye = { g: 'head', c: [E[0], E[1], E[2] - 1.4], r: [5, 4.4, 3.4], col: '#ffffff', k: 0.6, m: 1 };
  const paints = [
    // pale throat and belly; fin repainted over it; gold leading edge; crystal fluke tips; blowhole
    { paint: 1, c: [-10, 33, 0], r: [42, 11, 30], col: BELLY },
    Object.assign({}, fin, { paint: 1, r: [fin.r[0] + 0.6, fin.r[1] + 0.6, fin.r[2] + 0.6], col: MAIN }),
    { g: 'fin', paint: 1, a: add(FR, mul(FZ, 4.8)), b: add(add(FR, mul(FX, FL * 2 - 2)), mul(FZ, 0.6)), ra: 1.7, rb: 1, col: GOLD, m: 1 },
    { g: 'fluke', paint: 1, c: add(TT, mul(up, 20)), r: [6.5, 6.5, 4], col: CRY },
    { g: 'fluke', paint: 1, c: add(TT, mul(dn, 14.5)), r: [5, 5, 4], col: CRY },
    { g: 'head', paint: 1, c: [-20, 68.4, 2], r: [2, 2.4, 1], col: INK, m: 1 },
  ];
  // spiral grooves on the tusk
  for (let i = 1; i < 6; i++) { const t = i / 6, p = lerp(TA, TB, t), r = 3 - 2.6 * t; paints.push({ g: 'head', paint: 1, c: [p[0] + 0.8, p[1] + 0.3, r * 0.6], r: [0.9, r + 0.6, 0.9], rot: [0, 0, -0.9], col: '#ffffff' }); }
  // gold stars scattered along the back (not yet joined)
  [[-14, 61, 3], [-3, 65, 2.3], [8, 61, 3], [18, 63, 2.3], [27, 59, 2, 'tail']].forEach(([x, y, r, g]) => { const q = S(x, y); if (q) paints.push({ g, paint: 1, c: q, r: [r, r, 3], col: GOLD, m: 1 }); });
  paints.push({ g: 'head', paint: 1, c: [E[0] - 1, E[1] - 0.2, E[2] + 1.6], r: [3, 3.3, 2], col: GOLD, m: 1 }, { g: 'head', paint: 1, c: [E[0] - 1.4, E[1] - 0.2, E[2] + 2.2], r: [1.3, 2.7, 1.6], col: INK, m: 1 });
  // tilt nose-up a little: swimming upwards
  const lv = (v) => [v[0], v[1] - 0.1 * v[0], v[2]];
  const level = (p) => { const q = Object.assign({}, p); if (q.c) q.c = lv(q.c); if (q.a) { q.a = lv(q.a); q.b = lv(q.b); } return q; };
  // idle animation: bias cancels the phase offset, so PHASE=0 is exactly the still pose
  const mo = (piv, ax, amp, ph, o) => Object.assign({ piv, ax, amp, ph: ph || 0, bias: -amp * Math.sin(ph || 0) }, o);
  // swimming: tail stock and flukes beat up and down in a wave, the wing-fins row, the head and tusk nod against the tail
  const anim = {
    head: mo(lv([-14, 52, 0]), 'z', 0.06), jaw: mo(lv([-17, 45, 0]), 'z', 0, 0, { up: 'head' }), fin: mo(lv(FR), 'x', -0.42, -0.4),
    tail: mo(lv([20, 54, 0]), 'z', 0.1, 0.5), tail2: mo(lv([38, 57, 0]), 'z', 0.18, 0, { up: 'tail' }), fluke: mo(lv(TT), 'z', 0.3, -0.5, { up: 'tail2' }),
  };
  // one-shot clips: st = turn about a joint, shift = small translation (a turn about a very distant pivot)
  const st = (piv, ax, amp, o) => Object.assign({ piv, ax, amp }, o);
  const shift = (c, dx, dy, o) => { const l = Math.hypot(dx, dy), R = 600; return Object.assign({ piv: [c[0] - (dy / l) * R, c[1] + (dx / l) * R, 0], ax: 'z', amp: l / R }, o); };
  // atk: a tusk thrust — tusk raised in the wind-up, then levelled and driven straight forward by a tail kick, fins swept back
  const atk = {
    dash: shift([0, 52, 0], -6, -2), body: st([0, 52, 0], 'z', 0.32, { up: 'dash' }), head: st(lv([-14, 52, 0]), 'z', 0.16, { up: 'body', d: 0.04 }), jaw: st(lv([-17, 45, 0]), 'z', 0, { up: 'head' }),
    fin: st(lv(FR), 'z', 0.61, { up: 'body', d: 0.06 }),
    tail: st(lv([20, 54, 0]), 'z', 0.12, { up: 'body', d: 0.05 }), tail2: st(lv([38, 57, 0]), 'z', 0.25, { up: 'tail', d: 0.1 }), fluke: st(lv(TT), 'z', 0.45, { up: 'tail2', d: 0.17 }),
  };
  // cast: rears up singing with open jaw, tusk pointed at the stars, wing-fins flung forward, tail curled up behind
  const cast = {
    body: st([0, 52, 0], 'z', -0.36), head: st(lv([-14, 52, 0]), 'z', -0.16, { up: 'body', d: 0.05 }), jaw: st(lv([-17, 45, 0]), 'z', 0.33, { up: 'head', d: 0.08 }),
    fin: st(lv(FR), 'z', -0.85, { up: 'body', d: 0.06 }),
    tail: st(lv([20, 54, 0]), 'z', 0.28, { up: 'body', d: 0.05 }), tail2: st(lv([38, 57, 0]), 'z', 0.4, { up: 'tail', d: 0.12 }), fluke: st(lv(TT), 'z', 0.4, { up: 'tail2', d: 0.19 }),
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 88, cy: 52, cx: 10, anim, atk, cast, parts: [...all, eye, ...paints].map(level).map((p) => (p.g ? p : Object.assign({}, p, { g: 'body' }))) };
})();
