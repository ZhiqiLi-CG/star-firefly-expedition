// chime_4a 小笛蚯 — the guardian's young: a small burrowing worm whose side is pierced with a row of flute holes, and whose
// brow carries one bronze tuning fork. It hums by drawing air through the holes and listens for the answer with the fork.
// Signature features (kept by chime_4x): rose-clay ringed body, bronze-lipped flute holes, tuning-fork prongs, cream saddle.
// Units: forward is -x, y up (ground at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const CLAY = '#c8657a', CREAM = '#fbe9c8', SAND = '#e6b06c', BRONZE = '#b8752f', GOLD = '#f0b545', PLUM = '#4a2340', INK = '#1c1430';
  // body axis from the tail tip to the head, with radii and the group each knot belongs to
  const P = [[53, 12, 0], [42, 6, 0], [28, 8, 0], [14, 9.5, 0], [2, 11, 0], [-6, 20, 0], [-7, 32, 0], [-11, 43, 0]], R = [1.6, 5, 7.6, 9, 9.6, 9.4, 8.8, 8.6], G = ['tail', 'tail', 0, 0, 0, 'neck', 'neck'];
  const at = (i, u) => P[i].map((v, j) => v + (P[i + 1][j] - v) * u), rad = (i, u) => R[i] + (R[i + 1] - R[i]) * u;
  const dir = (i) => Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]);
  const g = (n) => (n ? { g: n } : {});
  // a groove between two segments; a flute hole on the side facing the viewer
  const ring = (i, u, col = PLUM, w = 0.55) => ({ ...g(G[i]), paint: 1, c: at(i, u), r: [w, rad(i, u) + 3, rad(i, u) + 3], rot: [0, 0, dir(i)], col });
  const hole = (i, u, s) => { const c = at(i, u), q = rad(i, u) * 1.02, n = [-0.42 * q, 0.2 * q, 0.885 * q], p = c.map((v, j) => v + n[j]);
    return [{ ...g(G[i]), c: p, r: [s, s, 1.9], rot: [-0.2, -0.45, 0], col: SAND, k: 0.4 }, { ...g(G[i]), paint: 1, c: p, r: [s * 0.6, s * 0.6, 4], rot: [-0.2, -0.45, 0], col: INK }]; };
  const parts = [
    ...P.slice(1).map((b, i) => ({ ...g(G[i]), a: P[i], b, ra: R[i], rb: R[i + 1], col: CLAY, k: 4 })),
    // head: a smooth burrowing wedge with a small lip
    { g: 'head', c: [-14, 48, 0], r: [11, 9.8, 9.4], rot: [0, 0, 0.35], col: CLAY, k: 4 },
    { g: 'head', a: [-18, 47, 0], b: [-28, 43, 0], ra: 7.4, rb: 5.6, col: CLAY, k: 4 },
    { g: 'head', c: [-31.6, 41.6, 0], r: [2.4, 6, 6], rot: [0, 0, 0.4], col: SAND, k: 0.6 }, // flute-mouth lip
    { g: 'head', a: [-26, 49.3, 4.6], b: [-16, 53.4, 7.8], ra: 0.7, rb: 1.5, col: PLUM, k: 0.8, m: 1 },
    // the tuning fork: stem, shoulder, two parallel prongs
    { g: 'fork', a: [-13, 55, 0], b: [-10.5, 64, 0], ra: 2.9, rb: 2.4, col: BRONZE, k: 1 },
    { g: 'fork', a: [-10.5, 64, 0], b: [-9.5, 68, 7.5], ra: 2.5, rb: 2.3, col: BRONZE, k: 1, m: 1 },
    { g: 'fork', a: [-9.5, 68, 7.5], b: [-3.5, 86, 8.5], ra: 2.3, rb: 1.9, col: GOLD, k: 0.6, m: 1 },
    ...hole(1, 0.8, 3.3), ...hole(2, 0.7, 4), ...hole(3, 0.68, 4.5), ...hole(5, 0.05, 4.6), ...hole(5, 1, 4),
    // paint: cream underside, grooves, sand saddle, face
    { paint: 1, a: [44, -1, 0], b: [4, 1, 0], ra: 4, rb: 5, col: CREAM },
    { g: 'neck', paint: 1, a: [-14, 14, 0], b: [-19, 40, 0], ra: 7, rb: 6, col: CREAM },
    { g: 'head', paint: 1, c: [-26, 39.5, 0], r: [12, 4.6, 8], rot: [0, 0, 0.4], col: CREAM },
    ring(1, 0.3), ring(2, 0.2), ring(3, 0.2), ring(5, 0.5), ring(6, 0.55), ring(0, 0.55),
    { ...ring(4, 0.35, SAND, 3.4), g: 'neck' },
    { g: 'head', paint: 1, c: [-20.4, 49.4, 7], r: [4.2, 2.3, 3.6], rot: [0, 0, 0.36], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-20.7, 49, 7.4], r: [2.9, 1.5, 3.4], rot: [0, 0, 0.36], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-21.1, 49, 7.6], r: [0.9, 1.6, 3.2], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-33.6, 40.8, 0], r: [3, 3.7, 3.7], rot: [0, 0, 0.4], col: INK },
  ];
  const rest = (piv, ax, amp, ph = 0, f = 1, up, x) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph), ...x });
  const N = [1, 12, 0], H = [-10, 41, 0], T = [28, 8, 0], F = [-13, 55, 0];
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 74, cy: 60, cx: 6, pad: 2, parts,
    anim: { neck: rest(N, 'z', 0.07), head: rest(H, 'z', 0.12, -0.7, 1, 'neck'), fork: rest(F, 'x', 0.07, 0, 2, 'head'), tail: rest(T, 'z', 0.16, -1.2) },
    // coils back, then jabs down with the fork
    atk: {
      neck: { piv: N, ax: 'z', amp: 0.62, wind: 0.5 }, head: { piv: H, ax: 'z', amp: 0.5, wind: 0.6, d: 0.05, up: 'neck' },
      fork: { piv: F, ax: 'z', amp: 0.35, d: 0.08, up: 'head' }, tail: { piv: T, ax: 'z', amp: 0.6, d: 0.08 },
    },
    // stretches tall, fork ringing, tail beating the ground
    cast: {
      neck: { piv: N, ax: 'z', amp: -0.22, wind: 0.9 }, head: { piv: H, ax: 'z', amp: -0.42, wind: 0.6, d: 0.04, up: 'neck' },
      fork: { piv: F, ax: 'z', amp: 0.35, wind: 0.8, d: 0.08, up: 'head' }, tail: { piv: T, ax: 'z', amp: 0.85, d: 0.06 },
    },
  };
})();
