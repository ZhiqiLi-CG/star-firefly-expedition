// rock_2c 虹棱华灯 — great crystal scorpion (stage c of rock_2a/2b, same palette): it rears its front half with both massive pincers
// raised and open, a ridge of amethyst shards has grown down its back plates, crystal-tipped legs, and its arched tail ends in a
// blooming cluster of amethyst crystals around the sting. ≈ 124 units tall.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#8b7467', DARK = '#5d4a42', BELLY = '#f1e4da', QUARTZ = '#efe4d8', CRY = '#b77dff', CRY_D = '#8a4fe0', CRY_L = '#e6ccff', INK = '#10183a';
  const legs = [[[-20, 26, 10], [-33, 35, 23], [-44, 0.6, 29]], [[-10, 24, 11], [-16, 35, 26], [-22, 0.6, 33]], [[2, 23, 11], [8, 34, 26], [14, 0.6, 33]], [[14, 22, 10], [26, 33, 23], [36, 0.6, 29]]];
  const T = [[38, 27, 0], [49, 37, 0], [56, 51, 0], [57, 66, 0], [52, 80, 0], [43, 90, 0], [33, 95, 0]], TR = [7.6, 7.2, 6.8, 6.3, 5.8, 5.3, 4.8];
  const C = [29, 98, 0];
  const cluster = [[78, 30, 6, 0], [112, 26, 5.2, 4], [46, 24, 5, -4], [146, 19, 4.2, -2], [16, 18, 4, 3], [95, 18, 3.4, -6]];
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), add3 = (a, b) => a.map((v, i) => v + b[i]);
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 62, cx: -8, parts: [
    // dark underbody, raised head carapace, segmented back plates sloping down to the tail
    { c: [6, 23, 0], r: [28, 7.5, 12], rot: [0, 0, -0.12], col: DARK, k: 2 },
    { c: [-22, 34, 0], r: [17.5, 9.5, 15], rot: [0, 0, -0.35], col: MAIN, k: 2 },
    { c: [-6, 29.5, 0], r: [8.8, 9.4, 16], rot: [0, 0, -0.2], col: MAIN, k: 0.8 },
    { c: [7, 27.5, 0], r: [8.6, 9.2, 15.5], rot: [0, 0, -0.15], col: MAIN, k: 0.8 },
    { c: [20, 26, 0], r: [8.2, 8.8, 14.5], rot: [0, 0, -0.1], col: MAIN, k: 0.8 },
    { c: [31, 25.5, 0], r: [7, 7.8, 11.5], col: MAIN, k: 0.8 },
    // ridge of amethyst shards on the back
    { a: [-6, 36, 0], b: [-9, 54, 0], ra: 3.8, rb: 0.4, col: CRY, k: 0.5 },
    { a: [7, 34.5, 0], b: [7, 50, 0], ra: 3.4, rb: 0.4, col: CRY, k: 0.5 },
    { a: [20, 32.5, 0], b: [22, 45, 0], ra: 3, rb: 0.4, col: CRY, k: 0.5 },
    // eyes + brow on the raised carapace, jaws
    { c: [-32, 42.5, 5], r: [3.6, 2.8, 2.6], col: '#ffffff', k: 0.6, m: 1 },
    { a: [-36.5, 44.6, 5.4], b: [-27, 47, 6.4], ra: 1.3, rb: 2, col: DARK, k: 0.8, m: 1 },
    { a: [-36, 33, 3], b: [-42, 30, 3.4], ra: 2.2, rb: 0.8, col: DARK, k: 1, m: 1 },
    // eight stout crab legs, two segments each, crystal-tipped
    ...legs.flatMap(([b, kn, f]) => [{ a: b, b: kn, ra: 6, rb: 5, col: DARK, k: 0.8, m: 1 },
      { a: kn, b: f, ra: 5, rb: 1.4, col: DARK, k: 0.6, m: 1 },
      { paint: 1, a: lerp(kn, f, 0.68), b: add3(f, [0, -1, 0]), ra: 4.6, rb: 2.4, col: CRY, m: 1 }]),
    // pincers raised and open
    { a: [-32, 33, 9], b: [-40, 47, 18], ra: 5, rb: 4.4, col: MAIN, k: 1.5, m: 1 },
    { a: [-40, 47, 18], b: [-49, 57, 20], ra: 4.4, rb: 5, col: MAIN, k: 1.2, m: 1 },
    { c: [-56, 64, 20], r: [12, 10, 9], rot: [0, 0, 0.75], col: MAIN, k: 1.2, m: 1 },
    { a: [-61, 72, 20], b: [-63, 84, 19.5], ra: 4.8, rb: 3.4, col: CRY, k: 0.6, m: 1 },
    { a: [-63, 84, 19.5], b: [-72, 92, 19], ra: 3.4, rb: 0.6, col: CRY, k: 0.6, m: 1 },
    { a: [-65, 62, 20], b: [-77, 64, 19.5], ra: 4.4, rb: 3, col: CRY, k: 0.6, m: 1 },
    { a: [-77, 64, 19.5], b: [-86, 72, 19], ra: 3, rb: 0.6, col: CRY, k: 0.6, m: 1 },
    { a: [-51, 70, 23], b: [-44, 80, 26], ra: 3.2, rb: 0.3, col: CRY_L, k: 0.5, m: 1 },
    // tail arched over the back, cluster of amethyst around the sting
    ...T.slice(0, -1).map((a, i) => ({ a, b: T[i + 1], ra: TR[i], rb: TR[i + 1], col: MAIN, k: 0.6 })),
    { c: C, r: [7, 6.2, 6.2], rot: [0, 0, 0.3], col: CRY_D, k: 0.8 },
    ...cluster.map(([deg, L, ra, z], i) => { const a = (deg * Math.PI) / 180; return { a: C, b: [C[0] + Math.cos(a) * L, C[1] + Math.sin(a) * L, z], ra, rb: 0.4, col: i % 3 === 1 ? CRY_L : CRY, k: 0.5 }; }),
    { a: [24, 96, 0], b: [12, 87, 0], ra: 3.4, rb: 0.3, col: CRY, k: 0.6 },
    // paint: tail joint rings
    ...T.slice(1, -1).map((p, i) => { const q = T[i + 2], o = T[i]; return { paint: 1, c: p, r: [0.8, TR[i + 1] * 1.3, TR[i + 1] * 1.3], rot: [0, 0, Math.atan2(q[1] - o[1], q[0] - o[0])], col: DARK }; }),
    // paint: quartz bands, pale underside, iris, slit pupil, mouth
    { paint: 1, c: [-14, 36, 0], r: [2, 11, 16], rot: [0, 0, 0.1], col: QUARTZ },
    { paint: 1, c: [13, 32, 0], r: [1.8, 10, 16], rot: [0, 0, 0.1], col: QUARTZ },
    { paint: 1, c: [-14, 21, 0], r: [26, 3.4, 13], rot: [0, 0, -0.25], col: BELLY },
    { paint: 1, c: [-33.4, 42.5, 7.2], r: [2.3, 2.3, 1.8], col: CRY_D, m: 1 },
    { paint: 1, c: [-33.9, 42.5, 7.9], r: [0.75, 2, 1.3], col: INK, m: 1 },
  ] };
})();
