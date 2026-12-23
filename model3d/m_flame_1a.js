// flame_1a 绒焰仔 — concept: a fox kit whose tail tip holds a dandelion clock made of fire. It sits up alert, big ears,
// fluffy cream ruff; the flame puff on its curled tail sheds spark-seeds. Signature: ears, ruff, dandelion flame.
// Units: forward -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#e65424', BELLY = '#fff0dc', SOCK = '#3a1c26', FL = '#ff9a1e', FY = '#ffd84a', IRIS = '#f0a020', INK = '#10183a';
  const P = [
    // haunches + upright torso + chest
    { c: [8, 13, 7], r: [11, 11, 6], rot: [0, 0, 0.2], col: MAIN, k: 5, m: 1 },
    { c: [1, 27, 0], r: [11, 17, 10], rot: [0, 0, 0.3], col: MAIN, k: 6 },
    { c: [-7, 39, 0], r: [10, 11, 9.5], col: MAIN, k: 6 },
    // neck + head
    { a: [-8, 44, 0], b: [-12, 56, 0], ra: 7.4, rb: 6.6, col: MAIN, k: 5 },
    { c: [-15, 62, 0], r: [10.5, 9.4, 9.4], col: MAIN, k: 5 },
    { a: [-21, 59.5, 0], b: [-34, 56, 0], ra: 5.6, rb: 2.6, col: MAIN, k: 4 },
    { c: [-35, 56.4, 0], r: [2.2, 1.8, 2], col: INK, k: 0.8 },
    // big ears
    { a: [-12, 69, 5.5], b: [-5, 92, 9], ra: 7, rb: 1, col: MAIN, k: 2, m: 1 },
    // cheek tufts and fluffy ruff
    { a: [-9, 57, 7], b: [-2, 54.5, 8.2], ra: 2.6, rb: 0.3, col: BELLY, k: 1.6, m: 1 },
    { c: [-12, 42, 0], r: [6.5, 9, 7.5], col: BELLY, k: 3 },
    { a: [-13, 38, 0], b: [-17, 29, 0], ra: 4.6, rb: 0.5, col: BELLY, k: 2 },
    // front legs, socks, paws
    { a: [-8, 34, 6], b: [-9.5, 16, 6.2], ra: 4.2, rb: 3, col: MAIN, k: 3, m: 1 },
    { a: [-9.5, 16, 6.2], b: [-10.5, 4, 6.2], ra: 3, rb: 2.8, col: SOCK, k: 1.4, m: 1 },
    { c: [-13, 2.4, 6.2], r: [4.6, 2.4, 3.3], col: SOCK, k: 1.6, m: 1 },
    // hind feet
    { a: [9, 6, 10.4], b: [-2, 3, 10.4], ra: 3.6, rb: 3, col: SOCK, k: 2, m: 1 },
    { c: [-3.5, 2.3, 10.4], r: [4.6, 2.3, 3.3], col: SOCK, k: 1.6, m: 1 },
    // tail curling up behind
    { a: [15, 9, -2], b: [29, 17, -3], ra: 5, rb: 7, col: MAIN, k: 4 },
    { a: [29, 17, -3], b: [34, 33, -2], ra: 7, rb: 6.2, col: MAIN, k: 3 },
    { a: [34, 33, -2], b: [31, 45, 0], ra: 6.2, rb: 4.8, col: MAIN, k: 2.5 },
    { c: [30.5, 48, 0], r: [5, 4.6, 5], col: BELLY, k: 2.2 },
    // the dandelion clock of fire on the tail tip
    { c: [30, 57, 0], r: [6.6, 6.4, 6.6], col: FY, k: 1.2 },
    // eyes: round and alert
    { c: [-20.5, 63.8, 6.6], r: [4.2, 4.3, 2.8], col: '#ffffff', k: 0.6 },
  ];
  // flame tongues fanning out of the puff and curling upwards (fire rises)
  for (const [a, L, z] of [[1.57, 21, 0], [2.25, 17, 2.5], [0.9, 17, -2.5], [2.85, 12, 4], [0.3, 12, -4], [1.95, 14, -4.5], [1.2, 14, 4.5]]) { const mx = 30 + Math.cos(a) * L * 0.55, my = 57 + Math.sin(a) * L * 0.55, a2 = a + (1.57 - a) * 0.6; P.push({ a: [30 + Math.cos(a) * 2, 57 + Math.sin(a) * 2, z * 0.4], b: [mx, my, z], ra: 4, rb: 2, col: FL, k: 1 }, { a: [mx, my, z], b: [mx + Math.cos(a2) * L * 0.5, my + Math.sin(a2) * L * 0.5, z], ra: 2, rb: 0.3, col: FL, k: 0.6 }); }
  P.push(
    // paint: chest/belly, muzzle, ear insides, ear tips, tail band, iris, pupil, mouth
    { paint: 1, c: [-9, 27, 0], r: [5, 13, 8], rot: [0, 0, 0.3], col: BELLY },
    { paint: 1, c: [-27, 54.5, 0], r: [10, 3.4, 6.6], rot: [0, 0, 0.2], col: BELLY },
    { paint: 1, a: [-10.5, 71, 8.3], b: [-5.5, 88, 11.3], ra: 3.2, rb: 0.8, col: BELLY, m: 1 },
    { paint: 1, c: [-5.5, 90, 9], r: [3.4, 4.6, 4], col: SOCK, m: 1 },
    { paint: 1, a: [-2, 34, 9.4], b: [10, 22, 9.6], ra: 2.2, rb: 0.6, col: FY, m: 1 },
    { paint: 1, c: [-21.9, 63.6, 9], r: [3, 3.3, 2.2], col: IRIS },
    { paint: 1, c: [-22.5, 63.6, 9.7], r: [1.5, 1.9, 1.6], col: INK },
    { paint: 1, c: [30, 58, 4.5], r: [4.2, 4.4, 3.4], col: '#fff4c8' },
    { paint: 1, a: [-33, 54.4, 2.6], b: [-26, 54, 5.6], ra: 0.5, rb: 0.45, col: INK, m: 1 },
  );
  // stage size: scale the whole model (feet stay on y = 0)
  const SC = 0.66; for (const p of P) { for (const key of ['c', 'r', 'a', 'b']) if (p[key]) p[key] = p[key].map((v) => v * SC); if (p.ra != null) { p.ra *= SC; p.rb *= SC; } p.k = (p.k == null ? 3 : p.k) * SC; }
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 80, cy: 62, cx: 8, parts: P };  // same span/cy as flame_1b / flame_1c
})();
