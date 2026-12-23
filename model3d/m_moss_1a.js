// moss_1a 苗团 — line concept: a leaf-shelled beetle whose sprout horn grows into vine pincers and finally a forest.
// Stage a: a small round leaf-beetle. Its shell is a green leaf (pointed tip, lime midrib and veins), a sprout with
// two leaves grows from its head as its horn; six short legs, round alert eyes.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#3fae4a', DARK = '#1f5e33', BELLY = '#e4f5c0', LEAF = '#c6ff5c', LEAF2 = '#8fd84e', GOLD = '#ffd23a', INK = '#10183a';
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 68, cy: 60, cx: -10, parts: [
    // leaf shell (elytra) with a pointed leaf tip, thorax shield, head
    { c: [8, 24, 0], r: [21, 13.5, 15.5], rot: [0, 0, 0.05], col: MAIN, k: 2 },
    { a: [22, 24, 0], b: [35, 21, 0], ra: 9, rb: 0.8, col: MAIN, k: 4 },
    { c: [-12, 24.5, 0], r: [9.5, 9, 11.5], col: DARK, k: 2 },
    { c: [-24, 23, 0], r: [9, 8.4, 9.5], col: DARK, k: 3 },
    // small pale mandibles
    { a: [-31, 18, 3.8], b: [-36, 15.5, 1.2], ra: 1.6, rb: 0.5, col: BELLY, k: 0.8, m: 1 },
    // sprout horn: stem and two leaves
    { a: [-26, 29, 0], b: [-28, 42, 0], ra: 2.1, rb: 1.4, col: LEAF2, k: 1.2 },
    { c: [-20.5, 46, 2], r: [8, 3, 1.3], rot: [0.25, 0, 0.55], col: LEAF, k: 1 },
    { c: [-34.5, 45, -1], r: [6.5, 2.6, 1.2], rot: [-0.25, 0, -0.55], col: LEAF2, k: 1 },
    // eyes
    { c: [-29, 27.5, 5], r: [3.4, 3.4, 2.4], col: '#ffffff', k: 0.6, gloss: 1 },
    // legs (femur + tibia): front, middle, hind
    { a: [-14, 17, 8], b: [-20, 13, 15], ra: 2.5, rb: 1.9, col: DARK, k: 1.5, m: 1 },
    { a: [-20, 13, 15], b: [-25, 1.5, 16], ra: 1.9, rb: 1.1, col: DARK, k: 1, m: 1 },
    { a: [-2, 16, 11], b: [-1, 12, 19], ra: 2.5, rb: 1.9, col: DARK, k: 1.5, m: 1 },
    { a: [-1, 12, 19], b: [-3, 1.5, 21], ra: 1.9, rb: 1.1, col: DARK, k: 1, m: 1 },
    { a: [13, 16, 11], b: [19, 12, 18], ra: 2.5, rb: 1.9, col: DARK, k: 1.5, m: 1 },
    { a: [19, 12, 18], b: [24, 1.5, 19], ra: 1.9, rb: 1.1, col: DARK, k: 1, m: 1 },
    // paint: pale underside, lime midrib, three pairs of veins, iris, pupil
    { paint: 1, c: [8, 11.5, 0], r: [24, 3, 14], col: BELLY },
    { paint: 1, c: [10, 24, 0], r: [27, 14.5, 1.1], rot: [0, 0, 0.05], col: LEAF },
    { paint: 1, c: [1, 34, 0], r: [1.1, 12, 17], rot: [0, 0, -0.55], col: LEAF },
    { paint: 1, c: [11, 34, 0], r: [1.1, 12, 17], rot: [0, 0, -0.6], col: LEAF },
    { paint: 1, c: [21, 32, 0], r: [1.1, 11, 15], rot: [0, 0, -0.7], col: LEAF },
    { paint: 1, c: [-29, 27.5, -5.6], r: [3.4, 3.4, 2.4], col: '#ffffff' },
    { paint: 1, c: [-30, 27.3, 6.8], r: [2.4, 2.6, 1.6], col: GOLD, m: 1 },
    { paint: 1, c: [-30.5, 27.3, 7.4], r: [1.2, 1.5, 1.2], col: INK, m: 1 },
  ] };
})();
