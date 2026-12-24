// gear_2a 链节虫 — concept: a runaway length of ship's chain that crawls like an inchworm. Five interlocked links (steel, brass,
// steel, brass, steel) hunched in an arch between two clamp feet; the head is a hooded signal lantern whose glass is its single eye.
// First stage of the gear_2 line. Signature kept to the end: chain links, orange hood, teal lens with a slit.
// Units: forward -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const STEEL = '#8d9aa8', DARK = '#39434f', BRASS = '#d39a3a', ORANGE = '#ee6a2a', LENS = '#2fd8c6', GLOW = '#c9fff2', INK = '#10202a';
  const P = [];
  let g;
  const E = (c, r, col, k, o) => P.push({ g, c, r, col, k, ...o });
  const C = (a, b, ra, rb, col, k, o) => P.push({ g, a, b, ra, rb, col, k, ...o });
  const dot = (o) => P.push({ g, paint: 1, ...o });
  const add = (p, d, t, n, w) => [p[0] + d[0] * t + n[0] * w, p[1] + d[1] * t + n[1] * w, p[2] + d[2] * t + n[2] * w];
  // chain link from joint A to joint B; flat = lying in the side plane (hole faces the viewer), otherwise turned a quarter
  const link = (key, A, B, flat, col, w = 7.6, r = 3.7) => {
    g = key;
    const l = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / l, (B[1] - A[1]) / l, 0], n = flat ? [-d[1], d[0], 0] : [0, 0, 1], e = 3.4, c = 5.4;
    const a0 = add(A, d, -e, n, 0), b0 = add(B, d, e, n, 0);
    for (const s of [1, -1]) {
      const a1 = add(A, d, -e + c, n, w * s), b1 = add(B, d, e - c, n, w * s);
      C(a1, b1, r, r, col, 0.6); C(a0, a1, r, r, col, 0.9); C(b0, b1, r, r, col, 0.9);
    }
  };
  const J = [[39, 11, 0], [35, 32, 0], [16, 47, 0], [-8, 43, 0], [-18, 19, 0], [-37, 27, 0]];

  // ---- clamp feet ----
  const foot = (key, x, dir) => {
    g = key;
    C([x, 10, 0], [x, 5, 0], 4.6, 6, DARK, 1);
    C([x, 5, 3], [x + 5 * dir, 2.8, 13], 4.2, 2.8, DARK, 1.5, { m: 1 });
    C([x + 5 * dir, 2.8, 13], [x + 14 * dir, 2, 14], 2.8, 1.6, ORANGE, 0.2, { m: 1 });
  };
  foot('footR', 39, 1); foot('footF', -18, -1);
  // ---- the five links ----
  link('l1', J[0], J[1], 1, STEEL); link('l2', J[1], J[2], 0, BRASS); link('l3', J[2], J[3], 1, STEEL); link('l4', J[3], J[4], 0, BRASS); link('l5', J[4], J[5], 1, STEEL, 6.6, 3.4);

  // ---- lantern head ----
  g = 'head';
  const H = [-45, 43, 0], at = (x, y, z) => [H[0] + x, H[1] + y, z];
  C(at(6, -14, 0), at(1, -10, 0), 4, 5, DARK, 1);
  E(at(0, -9, 0), [12, 3.6, 12], DARK, 0.6);
  E(at(0, 1, 0), [11.4, 12, 11.4], LENS, 0.4);
  for (const a of [1.25, 2.55]) C(at(-12.2 * Math.cos(a), -8, 12.2 * Math.sin(a)), at(-12.2 * Math.cos(a), 7, 12.2 * Math.sin(a)), 1.7, 1.7, BRASS, 0.4, { m: 1 });
  // look direction, half-way between forward and the viewer
  const L = [-0.86, 0.51];
  dot({ c: at(11 * L[0], -0.5, 11 * L[1]), r: [5, 5.4, 5], col: GLOW });
  dot({ c: at(11.4 * L[0], 0, 11.4 * L[1]), r: [1.7, 6, 1.7], col: INK });
  g = 'hood';
  E(at(-1.5, 9.5, 0), [17, 4.6, 15.5], ORANGE, 0.5, { rot: [0, 0, 0.26] });
  C(at(0, 12, 0), at(1.5, 18, 0), 9, 4, ORANGE, 1.5);
  g = 'ring';
  const R = [[1.5, 19, 0], [-5, 25, 0], [0, 32, 0], [8, 31, 0], [9, 23.5, 0]];
  R.forEach((p, i) => C(at(...p), at(...R[(i + 1) % 5]), 1.8, 1.8, BRASS, 0.6));

  // ---- motion ----
  const HD = [-41, 30, 0], HO = at(9, 9, 0), RG = at(1.5, 19, 0);
  // idle: the arch hunches and relaxes between two planted feet. l4 and l1 swing, l3 and l2 follow so that the chain stays closed.
  const a4 = 0.15, a1 = -0.13, Z = J[0], v = (j) => [Z[0] - j[0], Z[1] - j[1]], v4 = v(J[4]), v3 = v(J[3]), v2 = v(J[2]), v1 = v(J[1]);
  const rx = -(a4 * v4[0] + a1 * v1[0]), ry = -(a4 * v4[1] + a1 * v1[1]), det = v3[0] * v2[1] - v3[1] * v2[0];
  const a3 = (rx * v2[1] - ry * v2[0]) / det, a2 = (v3[0] * ry - v3[1] * rx) / det;
  const s = (piv, amp, ph, up) => ({ piv, ax: 'z', amp, ph: ph || 0, bias: -amp * Math.sin(ph || 0), up });
  const anim = {
    l4: s(J[4], a4), l3: s(J[3], a3, 0, 'l4'), l2: s(J[2], a2, 0, 'l3'), l1: s(J[1], a1, 0, 'l2'),
    l5: s(J[4], -0.13, -0.5), head: s(HD, 0.2, -1, 'l5'), hood: s(HO, 0.09, -1.6, 'head'), ring: s(RG, 0.35, -1.8, 'hood'),
  };
  const c = (piv, amp, d, up, o) => ({ piv, ax: 'z', amp, d: d || 0, up, ...o });
  // atk: hunches tight over the rear clamp, then whips the whole chain out straight and lands the lantern like a flail
  const atk = {
    l1: c(J[0], 0.49, 0, undefined, { wind: 0.4 }), l2: c(J[1], -0.26, 0.01, 'l1', { wind: 0.25 }), l3: c(J[2], -0.49, 0.02, 'l2', { wind: 0.2 }), l4: c(J[3], -0.73, 0.03, 'l3', { wind: 0.12 }),
    l5: c(J[4], 1.75, 0.03, 'l4', { wind: 0.25 }), head: c(HD, -0.3, 0.05, 'l5', { wind: 0.9 }), hood: c(HO, 0.16, 0.08, 'head', { wind: 0 }), ring: c(RG, 0.9, 0.1, 'hood'), footF: c(J[4], 0.45, 0.05, 'l4'),
  };
  // cast: stands up on the rear clamp like a lamp post, bows over like a street light and throws the hood open
  const cast = {
    l1: c(J[0], -0.47, 0), l2: c(J[1], -0.52, 0.01, 'l1'), l3: c(J[2], -0.31, 0.02, 'l2'), l4: c(J[3], -0.56, 0.03, 'l3'),
    l5: c(J[4], 2.27, 0.03, 'l4', { wind: 0.1 }), head: c(HD, -0.2, 0.05, 'l5'), hood: c(HO, -0.7, 0.08, 'head', { wind: 0 }), ring: c(RG, -0.9, 0.1, 'hood'), footF: c(J[4], 0.8, 0.05, 'l4'),
  };
  globalThis.MODEL = { pad: 8, yaw: 0.62, pitch: 0.14, anim, atk, cast, span: 76, cx: -5, cy: 58, parts: P };
})();
