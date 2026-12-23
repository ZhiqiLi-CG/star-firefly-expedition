// flame_1b 焰尾狐 — concept: the fox grown into a sprinter whose three tails burn into long comet trails. Caught mid-gallop,
// low and stretched, ears swept flat; dark socks, a pale flame streak along each flank. Signature: three comet tails,
// galloping stance, flank streak. Units: forward -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#e04c1e', BELLY = '#fff0d8', SOCK = '#3a1c26', FL = '#ff9a1e', FY = '#ffd84a', FW = '#fff4c8', IRIS = '#ffcc2a', INK = '#10183a';
  const P = [
    // stretched torso + deep chest
    { c: [6, 41, 0], r: [26, 9.8, 9.4], rot: [0, 0, 0.06], col: MAIN, k: 4 },
    { c: [-18, 41, 0], r: [12.5, 12, 10.5], col: MAIN, k: 7 },
    // neck stretched forward, head low
    { a: [-22, 45, 0], b: [-34, 53, 0], ra: 8.2, rb: 6.2, col: MAIN, k: 6 },
    { c: [-38, 56, 0], r: [10, 8, 8.4], col: MAIN, k: 5 },
    { a: [-44, 54, 0], b: [-61, 49.5, 0], ra: 5.6, rb: 2.4, col: MAIN, k: 4 },
    { c: [-62, 50, 0], r: [2.3, 1.8, 2], col: INK, k: 0.8 },
    { a: [-36, 50, 6.8], b: [-25, 47, 8.4], ra: 3, rb: 0.3, col: BELLY, k: 1.4, m: 1 },
    // ears swept flat back
    { a: [-34, 61, 5], b: [-14, 74, 8.5], ra: 5.8, rb: 0.7, col: MAIN, k: 2, m: 1 },
    // near fore leg reaching forward
    { a: [-20, 35, 7], b: [-32, 23, 7.4], ra: 5, rb: 3.4, col: MAIN, k: 4 },
    { a: [-32, 23, 7.4], b: [-43, 12, 7.4], ra: 3.2, rb: 2.8, col: SOCK, k: 1.4 },
    { c: [-46, 10.4, 7.4], r: [4.8, 2.5, 3.4], rot: [0, 0, -0.5], col: SOCK, k: 1.6 },
    // far fore leg planted
    { a: [-16, 35, -7], b: [-21, 18, -7.2], ra: 5, rb: 3.4, col: MAIN, k: 4 },
    { a: [-21, 18, -7.2], b: [-25, 4, -7.2], ra: 3.2, rb: 2.8, col: SOCK, k: 1.4 },
    { c: [-28, 2.5, -7.2], r: [4.8, 2.5, 3.4], col: SOCK, k: 1.6 },
    // near hind leg kicked back
    { c: [24, 37, 6.8], r: [9, 12.5, 6], rot: [0, 0, 0.95], col: MAIN, k: 5 },
    { a: [31, 31, 6.8], b: [44, 22, 6.8], ra: 4.6, rb: 3.2, col: MAIN, k: 3 },
    { a: [44, 22, 6.8], b: [53, 12, 6.8], ra: 3, rb: 2.7, col: SOCK, k: 1.4 },
    { c: [55.5, 10.5, 6.8], r: [4.8, 2.5, 3.4], rot: [0, 0, 0.6], col: SOCK, k: 1.6 },
    // far hind leg planted under the body
    { c: [21, 37, -6.8], r: [9, 12.5, 6], rot: [0, 0, 0.3], col: MAIN, k: 5 },
    { a: [23, 29, -6.8], b: [29, 15, -6.8], ra: 4.6, rb: 3.2, col: MAIN, k: 3 },
    { a: [29, 15, -6.8], b: [25, 4, -6.8], ra: 3, rb: 2.7, col: SOCK, k: 1.4 },
    { c: [22.5, 2.5, -6.8], r: [4.8, 2.5, 3.4], col: SOCK, k: 1.6 },
    // eye: narrower, confident
    { c: [-43.5, 57, 6.3], r: [4.2, 3.2, 2.8], col: '#ffffff', k: 0.6 },
    { a: [-49, 58.6, 7], b: [-38, 61.4, 8], ra: 1.2, rb: 1.8, col: MAIN, k: 1.2 },
  ];
  // three tails streaming back, each burning into a long comet trail
  for (const [a, z, by] of [[0.95, -5, 47], [0.42, 0, 44.5], [-0.02, 5, 42]]) {
    const b = [29, by, z * 0.5], ux = Math.cos(a), uy = Math.sin(a), m = [b[0] + ux * 13, b[1] + uy * 13, z], t = [m[0] + ux * 9, m[1] + uy * 9, z];
    P.push({ a: b, b: m, ra: 3.2, rb: 5, col: MAIN, k: 1.6 }, { a: m, b: t, ra: 5, rb: 4.2, col: MAIN, k: 1.2 }, { c: t, r: [4.2, 4.2, 4.2], col: BELLY, k: 1.4 });
    const a2 = a - 0.3, f1 = [t[0] + ux * 15, t[1] + uy * 15, z], f2 = [f1[0] + Math.cos(a2) * 17, f1[1] + Math.sin(a2) * 17, z];
    P.push({ a: t, b: f1, ra: 4.8, rb: 3, col: FL, k: 1.1 }, { a: f1, b: f2, ra: 3, rb: 0.3, col: FL, k: 0.7 });
    P.push({ paint: 1, a: [t[0] + ux * 3, t[1] + uy * 3, z + 3], b: [f1[0], f1[1], z + 2], ra: 3.2, rb: 1.4, col: FY });
  }
  P.push(
    // paint: belly, throat, muzzle, ear insides, ear tips, flank streak, iris, pupil, mouth
    { paint: 1, c: [2, 32, 0], r: [20, 3.6, 10.5], col: BELLY },
    { paint: 1, c: [-26, 42, 0], r: [9, 9, 9], rot: [0, 0, 0.6], col: BELLY },
    { paint: 1, c: [-52, 47.5, 0], r: [12, 3.4, 6.6], rot: [0, 0, 0.25], col: BELLY },
    { paint: 1, a: [-31, 62.5, 8], b: [-17, 71.5, 11], ra: 2.6, rb: 0.6, col: BELLY, m: 1 },
    { paint: 1, c: [-16, 73, 8.5], r: [4, 3, 4], col: SOCK, m: 1 },
    { paint: 1, a: [-14, 44, 10.4], b: [24, 46.5, 9.4], ra: 2.6, rb: 0.6, col: FY, m: 1 },
    { paint: 1, c: [-44.8, 56.8, 9], r: [2.6, 2.8, 2.2], col: IRIS },
    { paint: 1, c: [-45.3, 56.8, 9.7], r: [0.9, 2.4, 1.6], col: INK },
    { paint: 1, a: [-59, 48, 2.8], b: [-49, 47.6, 6], ra: 0.5, rb: 0.45, col: INK, m: 1 },
  );
  // stage size: scale the whole model (feet stay on y = 0)
  const SC = 1.05; for (const p of P) { for (const key of ['c', 'r', 'a', 'b']) if (p[key]) p[key] = p[key].map((v) => v * SC); if (p.ra != null) { p.ra *= SC; p.rb *= SC; } p.k = (p.k == null ? 3 : p.k) * SC; }
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 80, cy: 62, cx: 13, parts: P };  // same span/cy as flame_1a / flame_1c
})();
