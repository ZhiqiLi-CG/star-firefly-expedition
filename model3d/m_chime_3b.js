// chime_3b 编钟羚王 — the grown antelope king: the two lyre horns have spread into one wide branching rack hung with six
// graded chimes, like a walking bell-frame; long ribbons of mane stream from its neck. One toss of the head plays a scale.
// Signature features kept from chime_3a: bronze horns with cream bands and bells, the ring-shaped "sound" mark, plum socks.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const SAND = '#e0a563', ROSE = '#d2607f', CREAM = '#fdf0d6', BRONZE = '#a8652a', BELL = '#f0b545', PLUM = '#54304a', INK = '#1c1430';
  const bell = (g, [x, y, z], s) => [ // ring, cup, flared rim, clapper
    { g, a: [x, y - 2 * s, z], b: [x, y - 7 * s, z], ra: 1.7 * s, rb: 3.4 * s, col: BELL, k: 0.4, m: 1 },
    { g, c: [x, y - 9.2 * s, z], r: [4.7 * s, 1.5 * s, 4.7 * s], col: BRONZE, k: 0.5, m: 1 },
    { g, c: [x, y - 11.3 * s, z], r: [1.5 * s, 1.7 * s, 1.5 * s], col: PLUM, k: 0.3, m: 1 },
  ];
  // the rack: beam knots from skull to outer tip, and where each chime hangs
  const B = [[-34, 117, 4], [-30, 127, 13], [-28, 133, 27], [-28, 136, 45], [-30, 141, 62], [-32, 150, 70]], R = [4.2, 3.7, 3.3, 3, 2.7, 0.8];
  const H = [[-28.5, 130, 22], [-28, 133.5, 41], [-30, 138.5, 62]], HS = [1.1, 1.5, 1.95];
  const horn = (a, b, ra, rb) => ({ g: 'head', a, b, ra, rb, col: BRONZE, k: 1.2, m: 1 });
  // mane ribbons: three per side, each three flat links that lag one behind the other
  const RB = [[[-22, 106, 3], 0.12, ROSE], [[-16, 95, 5], -0.12, CREAM], [[-9, 84, 7], -0.3, ROSE]], L = 17;
  const link = ([x, y, z], r, n) => { let p = [x, y, z]; for (let i = 0; i < n; i++) { const t = r + [0.1, -0.3, 0.22][i]; p = [p[0] + Math.cos(t) * L, p[1] + Math.sin(t) * L, p[2] + 3]; } return p; };
  const ribbons = RB.flatMap(([p, r, col], i) => [0, 1, 2].map((n) => {
    const a = link(p, r, n), b = link(p, r, n + 1), t = r + [0.1, -0.3, 0.22][n];
    return { g: 'r' + i + n, c: a.map((v, j) => (v + b[j]) / 2), r: [L * [0.72, 0.78, 0.85][n], [5.4, 4.6, 2.6][n], 1.4], rot: [0, -0.2, t], col, k: n ? 3.5 : 0.8, m: 1 };
  }));
  const ribAnim = (f) => Object.fromEntries(RB.flatMap(([p, r], i) => [0, 1, 2].map((n) => ['r' + i + n, { piv: link(p, r, n), ax: 'z', up: n ? 'r' + i + (n - 1) : 'neck', ...f(i, n) }])));
  const parts = [
    // torso with high withers, long neck, narrow head
    { g: 'body', c: [6, 63, 0], r: [23, 11, 10.5], rot: [0, 0, -0.1], col: SAND, k: 4 },
    { g: 'body', c: [-13, 68, 0], r: [13, 15.5, 12], col: SAND, k: 8 },
    { g: 'body', c: [23, 60, 0], r: [12.5, 12, 11.5], col: SAND, k: 8 },
    { g: 'neck', a: [-19, 76, 0], b: [-32, 105, 0], ra: 9.5, rb: 6.4, col: SAND, k: 7 },
    { g: 'head', c: [-36, 111, 0], r: [10, 8.4, 7.4], col: SAND, k: 4 },
    { g: 'head', a: [-42, 109, 0], b: [-57, 101.5, 0], ra: 5.8, rb: 3.6, col: SAND, k: 4 },
    { g: 'head', a: [-46, 112.5, 5], b: [-36, 116, 7.6], ra: 1.2, rb: 1.9, col: PLUM, k: 0.8, m: 1 },
    { g: 'ear', c: [-24, 110, 14], r: [10, 3.2, 2], rot: [0, -0.8, -0.1], col: PLUM, k: 0.8, m: 1 },
    ...ribbons,
    // rack
    ...B.slice(1).map((b, i) => horn(B[i], b, R[i], R[i + 1])),
    horn([-28, 134, 30], [-22, 152, 34], 2.7, 0.7),
    horn([-28, 136, 46], [-25, 154, 52], 2.6, 0.7),
    horn([-31, 124, 10], [-45, 134, 15], 2.8, 0.7),
    ...H.flatMap((p, i) => bell('b' + i, p, HS[i]).slice(0, i ? 3 : 2)),
    // near foreleg raised, the far one planted; long hind legs
    { g: 'fl', a: [-16, 62, 9], b: [-38, 53, 10], ra: 6.4, rb: 3.6, col: SAND, k: 4 },
    { g: 'fl2', a: [-38, 53, 10], b: [-34, 32, 10], ra: 3.5, rb: 2.4, col: PLUM, k: 1 },
    { g: 'fl2', a: [-34, 32, 10], b: [-37, 25.5, 10], ra: 3.3, rb: 3.6, col: INK, k: 0.6 },
    { g: 'fr', a: [-13, 60, -8], b: [-13, 34, -8.5], ra: 6.4, rb: 3.4, col: SAND, k: 4 },
    { g: 'fr', a: [-13, 34, -8.5], b: [-12, 8, -8.5], ra: 3.4, rb: 2.4, col: PLUM, k: 1 },
    { g: 'fr', a: [-12, 7, -8.5], b: [-14, 3.2, -8.5], ra: 3.3, rb: 3.4, col: INK, k: 0.6 },
    { a: [23, 58, 8], b: [18, 40, 10], ra: 9, rb: 4.6, col: SAND, k: 4, m: 1 },
    { a: [18, 40, 10], b: [29, 27, 10], ra: 4.4, rb: 3, col: SAND, k: 2, m: 1 },
    { a: [29, 27, 10], b: [26, 8, 10], ra: 3, rb: 2.4, col: PLUM, k: 1, m: 1 },
    { a: [26, 7, 10], b: [24, 3.2, 10], ra: 3.3, rb: 3.4, col: INK, k: 0.6, m: 1 },
    // tail: a plum switch ending in a ribbon
    { g: 'tail', a: [33, 66, 0], b: [46, 66, 0], ra: 3.2, rb: 2.2, col: SAND, k: 3 },
    { g: 'tail2', c: [54, 58, 0], r: [12, 4.6, 2.4], rot: [0, 0, -0.8], col: PLUM, k: 0.8 },
    // paint: underside, throat, muzzle, blaze, back stripe, sound rings on haunch and chest, horn bands, eye
    { g: 'body', paint: 1, c: [6, 51, 0], r: [20, 4.6, 11], rot: [0, 0, -0.1], col: CREAM },
    { g: 'neck', paint: 1, c: [-33, 86, 0], r: [6.5, 21, 9], rot: [0, 0, 0.42], col: CREAM },
    { g: 'head', paint: 1, c: [-51, 99, 0], r: [13, 4, 7], rot: [0, 0, 0.46], col: CREAM },
    { g: 'head', paint: 1, c: [-51, 110.4, 0], r: [14, 3, 2.8], rot: [0, 0, 0.45], col: ROSE },
    ...[[8.6, 7, ROSE], [5.9, 8, CREAM], [3, 9, ROSE]].map(([r, z, col]) => ({ paint: 1, c: [24, 59, 17], r: [r, r, z], col, m: 1 })),
    ...[[1, 0.3]].map(([i, u]) => ({ g: 'head', paint: 1, c: B[i].map((v, j) => v + (B[i + 1][j] - v) * u), r: [6, 1.6, 6], rot: [0.7, 0, -0.3], col: CREAM, m: 1 })),
    { g: 'head', paint: 1, c: [-41, 112, 6.6], r: [4.6, 2.5, 3.4], rot: [0, 0, 0.34], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-41.4, 111.6, 7], r: [3.2, 1.6, 3.2], rot: [0, 0, 0.34], col: BELL, m: 1 },
    { g: 'head', paint: 1, c: [-41.8, 111.6, 7.2], r: [1, 1.7, 3], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-59.6, 102.4, 2.4], r: [1.8, 1.3, 1.6], col: INK, m: 1 },
  ];
  const rest = (piv, ax, amp, ph = 0, f = 1, up, x) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph), ...x });
  const NECK = [-18, 74, 0], HEAD = [-32, 105, 0], EAR = [-32, 112, 7], RT = [33, 66, 0], T2 = [46, 66, 0], FL = [-15, 63, 9], KN = [-38, 53, 10], HIP = [24, 55, 0];
  globalThis.MODEL = { yaw: 0.85, pitch: 0.14, span: 88, cy: 78, cx: -20, pad: 12, parts,
    anim: {
      neck: rest(NECK, 'z', 0.035), head: rest(HEAD, 'z', 0.05, -0.5, 1, 'neck'), ear: rest(EAR, 'y', 0.25, 0.4, 2, 'head', { alt: 1 }),
      b0: rest(H[0], 'x', 0.3, -0.4, 2, 'head'), b1: rest(H[1], 'x', 0.24, -1.1, 1, 'head'), b2: rest(H[2], 'x', 0.18, -1.8, 1, 'head'),
      fl: rest(FL, 'z', 0.06, 0.3), fl2: rest(KN, 'z', -0.2, -0.3, 1, 'fl'),
      tail: rest(RT, 'z', 0.16, 0.3), tail2: rest(T2, 'z', 0.32, -0.6, 1, 'tail'),
      ...ribAnim((i, n) => ({ amp: [0.1, 0.2, 0.3][n], ph: -0.5 * i - 0.9 * n, bias: [0.1, 0.2, 0.3][n] * Math.sin(0.5 * i + 0.9 * n) })),
    },
    // rears a little, then brings the whole rack down like a hammer frame; the chimes swing through after it
    atk: {
      body: { piv: HIP, ax: 'z', amp: 0.06, wind: 3.6, rebound: 0.2 },
      fr: { piv: [-13, 60, -8], ax: 'z', amp: -0.06, wind: 2, rebound: 0.2, d: 0.01, up: 'body' },
      neck: { piv: NECK, ax: 'z', amp: 0.52, wind: 0.42, d: 0.03, up: 'body' }, head: { piv: HEAD, ax: 'z', amp: 0.4, wind: 0.5, d: 0.06, up: 'neck' },
      ear: { piv: EAR, ax: 'z', amp: -0.5, d: 0.12, up: 'head' },
      b0: { piv: H[0], ax: 'z', amp: -1.2, d: 0.09, up: 'head' }, b1: { piv: H[1], ax: 'z', amp: -1.2, d: 0.11, up: 'head' }, b2: { piv: H[2], ax: 'z', amp: -1.2, d: 0.13, up: 'head' },
      fl: { piv: FL, ax: 'z', amp: 0.45, wind: 1, d: 0.02, up: 'body' }, fl2: { piv: KN, ax: 'z', amp: -0.7, wind: 0.6, d: 0.05, up: 'fl' },
      tail: { piv: RT, ax: 'z', amp: 0.6, d: 0.1, up: 'body' }, tail2: { piv: T2, ax: 'z', amp: 0.7, d: 0.16, up: 'tail' },
      ...ribAnim((i, n) => ({ amp: [-0.5, -0.4, 0.5][n], d: 0.08 + 0.05 * n + 0.02 * i })),
    },
    // lifts the head high and rings every chime outward at once while the ribbons rise
    cast: {
      neck: { piv: NECK, ax: 'z', amp: -0.1 }, head: { piv: HEAD, ax: 'z', amp: -0.24, d: 0.03, up: 'neck' },
      ear: { piv: EAR, ax: 'y', amp: 0.6, d: 0.1, up: 'head' },
      b0: { piv: H[0], ax: 'x', amp: -1.05, wind: 0.6, d: 0.04, up: 'head' }, b1: { piv: H[1], ax: 'x', amp: -1.05, wind: 0.6, d: 0.08, up: 'head' }, b2: { piv: H[2], ax: 'x', amp: -1, wind: 0.6, d: 0.12, up: 'head' },
      fl: { piv: FL, ax: 'z', amp: -0.35, d: 0.02 }, fl2: { piv: KN, ax: 'z', amp: 0.4, d: 0.06, up: 'fl' },
      tail: { piv: RT, ax: 'z', amp: 0.6, d: 0.08 }, tail2: { piv: T2, ax: 'z', amp: 0.8, d: 0.14, up: 'tail' },
      ...ribAnim((i, n) => ({ amp: [0.45, 0.3, -0.35][n], d: 0.04 + 0.05 * n + 0.02 * i })),
    },
  };
})();
