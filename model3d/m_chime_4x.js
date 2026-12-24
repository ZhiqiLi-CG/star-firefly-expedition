// chime_4x 鸣砂蠕龙 — guardian of 鸣砂星: a colossal sand worm that rises out of the dune in a great arch. Its ringed body is
// bored with bronze-lipped resonant holes like a flute, and a crown of five tuning forks stands round its maw; when wind runs
// through the holes the forks answer and the dunes begin to sing. Loops of its body break the sand behind it.
// Signature features grown from chime_4a: rose-clay ringed body, lipped flute holes, golden forks, sand saddle bands.
// Units: forward is -x, y up (ground at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const CLAY = '#b8536c', CREAM = '#fbe9c8', SAND = '#e6b06c', DUNE = '#eec583', BRONZE = '#a8652a', GOLD = '#f0b545', PLUM = '#4a2340', INK = '#1c1430', GLOW = '#f0708f';
  const deg = Math.PI / 180, add = (a, b, s = 1) => a.map((v, i) => v + b[i] * s), mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
  const g = (n) => (n ? { g: n } : {});
  // a worm body along knots P with radii R; G names the group of each segment
  const tube = (P, R, G, col) => P.slice(1).map((b, i) => ({ ...g(G[i]), a: P[i], b, ra: R[i], rb: R[i + 1], col, k: i ? 5 : 1.2 }));
  const on = (P, R, G) => ({
    collar: (i, u, w = 3.4, col = SAND, over = 2.4) => { const r = R[i] + (R[i + 1] - R[i]) * u + over; return { ...g(G[i]), c: mix(P[i], P[i + 1], u), r: [w, r, r], rot: [0, 0, Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0])], col, k: 1 }; },
    hole: (i, u, s) => { const q = (R[i] + (R[i + 1] - R[i]) * u) * 1.0, c = add(mix(P[i], P[i + 1], u), [-0.42 * q, 0.1 * q, 0.9 * q]), rot = [-0.1, -0.44, 0];
      return [{ ...g(G[i]), c, r: [s, s, 3], rot, col: BRONZE, k: 0.6 }, { ...g(G[i]), paint: 1, c, r: [s * 0.68, s * 0.68, 7], rot, col: INK }]; },
  });
  // main arch, the loop behind it, the tail
  const A = [[30, 18, 0], [39, 32, 0], [42, 50, 0], [33, 80, 0], [12, 102, 0], [-14, 110, 0], [-40, 105, 0]], AR = [24.5, 24, 23, 21.5, 20.5, 19.5, 19.5], AG = [0, 0, 'b1', 'b1', 'b2', 'b2'];
  const L = [[74, 10, -26], [82, 38, -28], [104, 46, -30], [122, 24, -32], [126, 6, -32]], LR = [15.5, 15, 14, 12.5, 12], LG = ['loop', 'loop', 'loop', 'loop'];
  const T = [[8, 4, -36], [-3, 19, -38], [-4, 36, -38]], TR = [11, 9, 4.5], TG = ['tail', 'tail'];
  const a = on(A, AR, AG), l = on(L, LR, LG), t = on(T, TR, TG);
  // the maw: axis D, "up" U across it; forks stand round the rim at angle f from the top
  const D = [-0.99, -0.14, 0], U = [-0.14, 0.99, 0], M = [-62, 101, 0], TILT = 0.14;
  const fork = (n, f, len, m = 1) => {
    const s = Math.sin(f * deg), c = Math.cos(f * deg), E = [U[0] * c, U[1] * c, s], X = [-U[0] * s, -U[1] * s, c]; // outward, and along the rim
    const base = add(M, E, 19), aim = add(E.map((v) => v * 0.72), D, 0.7), neck = add(base, aim, 9), q = add(neck, X, 5.4), w = add(neck, X, -5.4), tip = add(E.map((v) => v * 0.82), D, 0.57);
    return [{ g: n, a: base, b: neck, ra: 4.6, rb: 3, col: BRONZE, k: 1, m }, { g: n, a: q, b: w, ra: 3.4, rb: 3.4, col: BRONZE, k: 1, m },
      { g: n, a: q, b: add(q, tip, len), ra: 3.3, rb: 2.2, col: GOLD, k: 0.5, m }, { g: n, a: w, b: add(w, tip, len), ra: 3.3, rb: 2.2, col: GOLD, k: 0.5, m }];
  };
  const disc = (d, r, col, rx = 9) => ({ g: 'head', paint: 1, c: add(M, D, d), r: [rx, r, r], rot: [0, 0, TILT], col });
  const spike = (i, u, len) => { // back plates on the outer curve, raked towards the tail
    const t = Math.atan2(A[i + 1][1] - A[i][1], A[i + 1][0] - A[i][0]), o = [Math.sin(t), -Math.cos(t), 0], b = [-Math.cos(t), -Math.sin(t), 0], c = mix(A[i], A[i + 1], u), q = AR[i];
    return { ...g(AG[i]), a: add(c, o, q - 3), b: add(add(c, o, q + len * 0.75), b, len * 0.8), ra: 7, rb: 0.9, col: BRONZE, k: 1 };
  };
  const parts = [
    // the dune, thrown up round every place where the worm breaks the surface
    { c: [26, -3, 2], r: [52, 12, 36], col: DUNE, k: 1 },
    { c: [34, 4, 6], r: [34, 10, 30], col: DUNE, k: 10 },
    { c: [98, -3, -28], r: [44, 13, 22], col: DUNE, k: 10 },
    { c: [-18, -4, -32], r: [36, 12, 20], col: DUNE, k: 10 },
    { c: [-14, -8, 14], r: [34, 7, 18], col: DUNE, k: 10 },
    ...tube(A, AR, AG, CLAY),
    { g: 'head', c: [-46, 104, 0], r: [23, 22.5, 22], rot: [0, 0, TILT], col: CLAY, k: 5 },
    { g: 'head', c: M, r: [6, 22, 22], rot: [0, 0, TILT], col: SAND, k: 1 },
    a.collar(1, 0.1), a.collar(2, 0.12), a.collar(3, 0.15), a.collar(4, 0.15), a.collar(5, 0.2),
    spike(1, 0.15, 17), spike(2, 0.15, 19), spike(3, 0.2, 19), spike(4, 0.2, 17), spike(5, 0.25, 15),
    ...a.hole(1, 0.62, 9), ...a.hole(2, 0.62, 8.4), ...a.hole(3, 0.65, 7.8), ...a.hole(4, 0.7, 7.2),
    ...tube(L, LR, LG, CLAY), l.collar(1, 0.02, 2.8), l.collar(2, 0.05, 2.8), l.collar(3, 0.05, 2.8), ...l.hole(1, 0.5, 6), ...l.hole(2, 0.5, 5.4),
    ...tube(T, TR, TG, CLAY), t.collar(1, 0.1, 2.4),
    { g: 'tail', a: [-4, 39, -43], b: [-4, 39, -33], ra: 2.4, rb: 2.4, col: BRONZE, k: 1 },
    { g: 'tail', a: [-4, 39, -43], b: [2, 57, -43], ra: 2.3, rb: 1.6, col: GOLD, k: 0.5 },
    { g: 'tail', a: [-4, 39, -33], b: [2, 57, -33], ra: 2.3, rb: 1.6, col: GOLD, k: 0.5 },
    ...fork('f1', 27, 34), ...fork('f2', -84, 30, 0), ...fork('f3', 143, 23),
    { g: 'head', a: [-59, 111.4, 17.5], b: [-40, 119, 18.5], ra: 1, rb: 2.4, col: PLUM, k: 1, m: 1 },
    // paint: belly along the inside of the arch, maw rings, eyes
    { paint: 1, a: [8, 0, 0], b: [22, 50, 0], ra: 13, rb: 12, col: CREAM },
    { g: 'b1', paint: 1, a: [22, 50, 0], b: [16, 72, 0], ra: 12, rb: 11, col: CREAM },
    { g: 'b1', paint: 1, a: [16, 72, 0], b: [4, 86, 0], ra: 11, rb: 11, col: CREAM },
    { g: 'b2', paint: 1, a: [4, 86, 0], b: [-14, 93, 0], ra: 11, rb: 10, col: CREAM },
    { g: 'head', paint: 1, a: [-14, 93, 0], b: [-46, 85, 0], ra: 10, rb: 10, col: CREAM },
    disc(3, 17.5, PLUM), disc(3, 13, GLOW), disc(3, 10.4, INK),
    { g: 'head', paint: 1, c: [-49, 112.5, 19], r: [7.4, 3.8, 7], rot: [0, 0, 0.36], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-49.4, 111.8, 19.5], r: [5.4, 2.4, 7], rot: [0, 0, 0.36], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-50, 111.8, 20], r: [1.4, 2.8, 7], col: INK, m: 1 },
  ];
  const rest = (piv, ax, amp, ph = 0, f = 1, up, x) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph), ...x });
  const B1 = A[2], B2 = A[4], H = [-16, 109, 0], LP = [100, 0, -29], TP = T[0], F = (f) => { const s = Math.sin(f * deg), c = Math.cos(f * deg); return add(M, [U[0] * c, U[1] * c, s], 19); };
  const F1 = F(27), F2 = F(-84), F3 = F(143);
  globalThis.MODEL = { yaw: 0.68, pitch: 0.14, span: 104, cy: 76, cx: 1, pad: 9, parts,
    anim: {
      b1: rest(B1, 'z', 0.03), b2: rest(B2, 'z', 0.05, -0.6, 1, 'b1'), head: rest(H, 'z', 0.08, -1.1, 1, 'b2'),
      f1: rest(F1, 'z', 0.07, 0, 2, 'head'), f2: rest(F2, 'y', -0.09, -0.6, 2, 'head'), f3: rest(F3, 'z', -0.07, -1.2, 2, 'head'),
      loop: rest(LP, 'z', 0.04, -1.8), tail: rest(TP, 'z', 0.16, -2.2),
    },
    // the arch draws up, then the whole crowned maw crashes down on the foe, forks closing like a trap
    atk: {
      b1: { piv: B1, ax: 'z', amp: 0.27, wind: 0.4 }, b2: { piv: B2, ax: 'z', amp: 0.06, wind: 1, d: 0.03, up: 'b1' }, head: { piv: H, ax: 'z', amp: 0.1, wind: 1.6, d: 0.06, up: 'b2' },
      f1: { piv: F1, ax: 'z', amp: 0.45, wind: 0.8, d: 0.08, up: 'head' }, f2: { piv: F2, ax: 'y', amp: 0.5, wind: 0.8, d: 0.08, up: 'head' }, f3: { piv: F3, ax: 'z', amp: -0.45, wind: 0.8, d: 0.08, up: 'head' },
      loop: { piv: LP, ax: 'z', amp: -0.14, d: 0.06 }, tail: { piv: TP, ax: 'z', amp: -0.4, d: 0.04 },
    },
    // rears back and sings: the maw lifts, the crown of forks opens wide, the tail stands up
    cast: {
      b1: { piv: B1, ax: 'z', amp: -0.05, wind: 0.8 }, b2: { piv: B2, ax: 'z', amp: -0.1, wind: 0.8, d: 0.03, up: 'b1' }, head: { piv: H, ax: 'z', amp: -0.26, wind: 0.8, d: 0.05, up: 'b2' },
      f1: { piv: F1, ax: 'z', amp: -0.34, wind: 0.6, d: 0.08, up: 'head' }, f2: { piv: F2, ax: 'y', amp: -0.6, wind: 0.6, d: 0.08, up: 'head' }, f3: { piv: F3, ax: 'z', amp: 0.5, wind: 0.6, d: 0.08, up: 'head' },
      loop: { piv: LP, ax: 'z', amp: 0.12, d: 0.08 }, tail: { piv: TP, ax: 'z', amp: -0.4, d: 0.1 },
    },
  };
})();
