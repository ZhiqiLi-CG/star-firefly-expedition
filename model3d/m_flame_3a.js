// flame_3a 灰烬雀 — young ash sparrow (≈60 units): a quick ash-grey songbird whose cocked tail is a fan of smouldering ember
// feathers; a three-feather ember crest and ember wing tips. Signature features kept by 凤羽焰灵: crest, ember wing edges, tail.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#6a6172', DARK = '#433b4c', BELLY = '#e6dcd8', EMB = '#ff6a2a', GOLD = '#ffc24a', INK = '#10183a';
  // tail fan: flat feathers rising up and back from the rump, thin in z
  const tail = [[0.62, 17, 0, 0], [0.98, 20, 0, 0], [1.34, 17, 0, 0], [0.8, 18, 2.6, 1], [1.16, 18.5, 2.6, 1]].map(([a, L, z, m]) => ({
    c: [17 + Math.cos(a) * L * 0.5, 26 + Math.sin(a) * L * 0.5, z], r: [L * 0.5, 3.6, 1.4], rot: [0, 0, a], col: EMB, k: 1.2, m }));
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 66, cx: 12, cy: 62, parts: [
    // compact body, chest, big round head
    { c: [3, 24, 0], r: [15, 11, 10.5], rot: [0, 0, -0.15], col: MAIN, k: 4 },
    { c: [-7, 27, 0], r: [9.5, 10, 9.5], col: MAIN, k: 6 },
    { c: [-13, 40, 0], r: [10.5, 9.5, 9], col: MAIN, k: 5 },
    // short gold beak
    { a: [-22.5, 39.5, 0], b: [-29, 37.8, 0], ra: 3, rb: 0.7, col: GOLD, k: 1.1 },
    // ember crest swept back
    { a: [-12, 47.5, 0], b: [1, 58, 0], ra: 2.8, rb: 0.5, col: EMB, k: 2 },
    { a: [-11, 47, 2.4], b: [3, 53, 5.5], ra: 2.3, rb: 0.45, col: EMB, k: 2, m: 1 },
    // folded wings with ember tips
    { c: [6, 27, 9], r: [13, 7, 2.6], rot: [0.15, 0, -0.25], col: DARK, k: 1.6, m: 1 },
    { a: [10, 24, 9.2], b: [27, 19.5, 6.4], ra: 4, rb: 1, col: DARK, k: 1.2, m: 1 },
    // cocked ember fan tail
    ...tail,
    // short gold legs and toes
    { c: [1, 15.5, 4.5], r: [5, 5.5, 4], col: MAIN, k: 3.5, m: 1 },
    { a: [0.5, 13, 4.6], b: [-0.5, 2.6, 4.8], ra: 1.6, rb: 1.4, col: GOLD, k: 1.2, m: 1 },
    { a: [-0.5, 2.2, 4.8], b: [-7, 1, 3], ra: 1.15, rb: 0.45, col: GOLD, k: 0.7, m: 1 },
    { a: [-0.5, 2.2, 4.8], b: [-7.8, 1, 5.2], ra: 1.15, rb: 0.45, col: GOLD, k: 0.7, m: 1 },
    { a: [-0.5, 2.2, 4.8], b: [4, 1, 5], ra: 1.1, rb: 0.45, col: GOLD, k: 0.7, m: 1 },
    // round alert eyes
    { c: [-16, 42, 6.2], r: [3.4, 3.5, 2.4], col: '#ffffff', k: 0.6, m: 1 },
    // paint: belly, throat, tail roots, wing tips, iris, pupil
    { paint: 1, c: [-5, 18.5, 0], r: [12, 5.5, 9], col: BELLY },
    { paint: 1, c: [-17, 33.5, 0], r: [6.5, 4, 6.5], col: BELLY },
    { paint: 1, c: [17, 26, 0], r: [7, 7, 6], col: DARK },
    { paint: 1, c: [24, 20.5, 7.5], r: [7, 4.6, 4.5], rot: [0, 0, -0.25], col: EMB, m: 1 },
    { paint: 1, c: [-17, 42, 7.9], r: [2.7, 3, 1.8], col: '#ff9a2a', m: 1 },
    { paint: 1, c: [-17.5, 42.1, 8.6], r: [1.1, 1.5, 1.2], col: INK, m: 1 },
  ] };
})();
