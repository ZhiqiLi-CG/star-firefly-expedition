// bolt_3b 磁岳巨像 — the grown steel lizard: a towering armoured brute with mountain-peak plates along its back and shoulders,
// a ring-lit chest plate (the humming coil), huge plated forearms with digging claws, lyre horns, heavy tail with a brass rattle.
// Forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#56699a', DARK = '#38466e', PLATE = '#8fa3c8', BELLY = '#e0e8f4', GLOW = '#ffe14a', GOLD = '#f2b632', INK = '#10183a', CLAW = '#eef2f8';
  const parts = [
    // torso: massive, hunched forward
    { c: [2, 62, 0], r: [20, 25, 17], rot: [0, 0, -0.3], col: MAIN, k: 3 },
    { c: [-11, 70, 0], r: [16, 17, 16], col: MAIN, k: 7 },
    { c: [6, 40, 0], r: [16, 14, 14], col: MAIN, k: 7 },
    { c: [-4, 82, 13], r: [12, 10, 9], col: MAIN, k: 6, m: 1 },
    // neck + low wedge head
    { a: [-12, 80, 0], b: [-25, 86, 0], ra: 10, rb: 8, col: MAIN, k: 6 },
    { c: [-31, 88, 0], r: [11, 8, 8.5], rot: [0, 0, 0.08], col: MAIN, k: 4 },
    { a: [-35, 87, 0], b: [-50, 83, 0], ra: 7, rb: 4.4, col: MAIN, k: 4 },
    { c: [-39, 81, 0], r: [10, 3.8, 6.5], rot: [0, 0, 0.08], col: MAIN, k: 2 },
    { a: [-46, 80.5, 3.6], b: [-46, 76.5, 4], ra: 1.3, rb: 0.2, col: CLAW, k: 0.4, m: 1, gloss: 1 },
    // eyes + heavy brow plates
    { c: [-35, 90.5, 6.2], r: [3.8, 3, 2.7], col: '#ffffff', k: 0.6, m: 1, gloss: 1 },
    { a: [-42, 93, 6.4], b: [-28, 95.5, 7.6], ra: 1.8, rb: 3, col: DARK, k: 1.2, m: 1 },
    // lyre horns: out and up, tips curving in
    { a: [-28, 94, 5], b: [-30, 110, 12], ra: 3.6, rb: 2.6, col: DARK, k: 1.5, m: 1, gloss: 0.7 },
    { a: [-30, 110, 12], b: [-37, 119, 7.5], ra: 2.6, rb: 0.6, col: DARK, k: 1, m: 1, gloss: 0.7 },
    // mountain plates along the back and over the shoulders
    { a: [-6, 88, 0], b: [-3, 113, 0], ra: 7, rb: 0.8, col: PLATE, k: 1.5 },
    { a: [7, 86, 0], b: [15, 117, 0], ra: 8, rb: 0.8, col: PLATE, k: 1.5 },
    { a: [18, 76, 0], b: [31, 100, 0], ra: 7, rb: 0.8, col: PLATE, k: 1.5 },
    { a: [23, 60, 0], b: [40, 74, 0], ra: 6, rb: 0.6, col: PLATE, k: 1.5 },
    { a: [-6, 86, 14], b: [-4, 104, 20], ra: 5, rb: 0.6, col: PLATE, k: 1.5, m: 1 },
    // arms: huge plated forearms reaching the ground, elbow spike, three digging claws
    { a: [-6, 80, 15], b: [-20, 58, 20], ra: 8.5, rb: 6.5, col: MAIN, k: 5, m: 1 },
    { a: [-20, 58, 20], b: [-27, 27, 20], ra: 6.5, rb: 9, col: MAIN, k: 3, m: 1 },
    { c: [-24.5, 42, 25.5], r: [7, 15, 3.4], rot: [0, 0, 0.22], col: PLATE, k: 1, m: 1 },
    { a: [-18, 60, 22], b: [-6, 52, 26], ra: 3.2, rb: 0.5, col: PLATE, k: 1, m: 1, gloss: 0.7 },
    { c: [-29, 20, 20], r: [8.5, 7, 8.5], col: MAIN, k: 3, m: 1 },
    { a: [-33, 16, 24], b: [-43, 5, 26], ra: 2.6, rb: 0.4, col: CLAW, k: 0.8, m: 1, gloss: 1 },
    { a: [-34, 16, 20], b: [-45, 5, 20], ra: 2.6, rb: 0.4, col: CLAW, k: 0.8, m: 1, gloss: 1 },
    { a: [-33, 16, 16], b: [-42, 5, 14], ra: 2.6, rb: 0.4, col: CLAW, k: 0.8, m: 1, gloss: 1 },
    // heavy tail, brass rattle
    { a: [18, 40, 0], b: [38, 32, 0], ra: 10, rb: 8, col: MAIN, k: 5 },
    { a: [38, 32, 0], b: [54, 36, 0], ra: 8, rb: 6, col: MAIN, k: 3 },
    { a: [54, 36, 0], b: [62, 48, 0], ra: 6, rb: 5, col: MAIN, k: 2.5 },
    { a: [61.5, 47, 0], b: [65, 55, 0], ra: 6, rb: 4.4, col: GOLD, k: 0.6, gloss: 0.8 },
    { a: [64.6, 54, 0], b: [68, 61.5, 0], ra: 5.2, rb: 3.6, col: GOLD, k: 0.6, gloss: 0.8 },
    { a: [67.6, 60.5, 0], b: [70.5, 68, 0], ra: 4.2, rb: 1, col: GOLD, k: 0.6, gloss: 0.8 },
    // paint: belly, jaw, chest rings (the coil), iris, pupil, nostril, horn + peak tips, arm stripe
    { paint: 1, c: [-20, 50, 0], r: [9, 28, 10], rot: [0, 0, -0.25], col: BELLY },
    { paint: 1, c: [-40, 79, 0], r: [11, 2.8, 6], col: BELLY },
    { paint: 1, c: [-20.5, 72, 13], r: [8.5, 8.5, 8.5], col: GLOW },
    { paint: 1, c: [-20.5, 72, 13], r: [6, 6, 6], col: DARK },
    { paint: 1, c: [-20.5, 72, 13], r: [3, 3, 3], col: GLOW },
    { paint: 1, c: [-37, 90.6, 8.4], r: [2.4, 2.6, 1.8], col: '#ffd23a', m: 1 },
    { paint: 1, c: [-37.6, 90.6, 8.9], r: [0.9, 2.1, 1.3], col: INK, m: 1 },
    { paint: 1, c: [-49, 85, 3], r: [1.2, 0.8, 1.1], col: INK, m: 1 },
    { paint: 1, c: [-36.5, 117.5, 7.6], r: [3, 3.6, 3], col: GLOW, m: 1 },
    { paint: 1, c: [-3, 110, 0], r: [4, 4, 4], col: GLOW },
    { paint: 1, c: [14, 113, 0], r: [4.4, 4.4, 4.4], col: GLOW },
    { paint: 1, c: [30, 97, 0], r: [4, 4, 4], col: GLOW },
    { paint: 1, a: [-20, 56, 29], b: [-24, 49, 29], ra: 1.6, rb: 1.6, col: GLOW, m: 1 },
    { paint: 1, a: [-24, 49, 29], b: [-21, 46, 29], ra: 1.6, rb: 1.6, col: GLOW, m: 1 },
    { paint: 1, a: [-21, 46, 29], b: [-27, 37, 28.6], ra: 1.6, rb: 1.3, col: GLOW, m: 1 },
  ];
  for (const q of parts) for (const key of ['c', 'a', 'b']) if (q[key]) q[key] = [q[key][0], q[key][1] + 9, q[key][2]];
  parts.push(
    // legs: thick thighs, long shins, broad clawed feet
    { c: [8, 36, 11], r: [11, 14, 9.5], col: MAIN, k: 6, m: 1 },
    { a: [4, 26, 12], b: [6, 6, 12], ra: 7.5, rb: 6, col: MAIN, k: 3, m: 1 },
    { c: [0, 3.4, 12], r: [11, 3.6, 7.5], col: DARK, k: 2, m: 1 },
    { a: [-8, 2.5, 15], b: [-13, 0.6, 16], ra: 1.8, rb: 0.3, col: CLAW, k: 0.5, m: 1, gloss: 1 },
    { a: [-8, 2.5, 9], b: [-13, 0.6, 8.5], ra: 1.8, rb: 0.3, col: CLAW, k: 0.5, m: 1, gloss: 1 },
    { paint: 1, a: [2, 24, 19.5], b: [5, 14, 18.5], ra: 1.7, rb: 1.7, col: GLOW, m: 1 },
  );
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 62, cx: 8, parts };
})();
