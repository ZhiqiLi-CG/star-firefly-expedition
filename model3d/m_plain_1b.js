// 跃糯兽 — the cloud-jerboa grown into a two-legged sprinter: body leaning forward on long kangaroo legs,
// balanced by a long tail with a cloud tuft; a cloud ruff now grows round its shoulders; ears swept back.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Line 1 shares span/cy.
(function () {
  const MAIN = '#cfa46a', DARK = '#6e4a2a', BELLY = '#fff4e2', CLOUD = '#f2f9ff', IRIS = '#e8a020', INK = '#10183a', EAR = '#f6c39a';
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 64, cx: 6, parts: [
    // long kangaroo legs: thigh, shin back to the hock, long cloud-white foot
    { c: [12, 40, 7.5], r: [11, 15, 7], rot: [0, 0, -0.55], col: MAIN, k: 5, m: 1 },
    { a: [5, 28, 8], b: [20, 9, 8.5], ra: 5, rb: 3, col: MAIN, k: 3, m: 1 },
    { a: [20, 8.5, 8.5], b: [-3, 3.4, 8.5], ra: 3.6, rb: 3.2, col: CLOUD, k: 2.5, m: 1 },
    { c: [-5, 3.2, 8.5], r: [5.5, 3.2, 4.4], col: CLOUD, k: 2, m: 1 },
    // body leaning forward
    { c: [-4, 52, 0], r: [20, 12.5, 11.5], rot: [0, 0, 0.25], col: MAIN, k: 5 },
    { c: [-20, 48, 0], r: [11, 12, 10], col: MAIN, k: 6 },
    { a: [-24, 52, 0], b: [-32, 62, 0], ra: 8, rb: 6.5, col: MAIN, k: 5 },
    // head
    { c: [-38, 66, 0], r: [11, 9.5, 9.5], col: MAIN, k: 5 },
    { c: [-47, 63.5, 0], r: [6, 4.6, 5.4], col: MAIN, k: 3 },
    { c: [-52.6, 64.6, 0], r: [1.6, 1.3, 1.8], col: INK, k: 0.6 },
    // ears swept back
    { c: [-24, 78, 6], r: [2.6, 17, 7], rot: [0.35, 0, -1.0], col: MAIN, k: 2, m: 1 },
    // small arms with cloud paws
    { a: [-22, 42, 7], b: [-28, 32, 8], ra: 3.6, rb: 2.6, col: MAIN, k: 2, m: 1 },
    { c: [-29.5, 30.5, 8], r: [3, 2.4, 2.6], col: CLOUD, k: 1.5, m: 1 },
    // long balancing tail, cloud tuft
    { a: [16, 50, 0], b: [40, 50, 0], ra: 7, rb: 4.4, col: MAIN, k: 5 },
    { a: [40, 50, 0], b: [56, 54, 0], ra: 4.4, rb: 2.8, col: MAIN, k: 3 },
    { c: [62, 56, 0], r: [8, 6.5, 6], col: CLOUD, k: 2.5 },
    { c: [67, 61, 0], r: [5, 4.6, 4.4], col: CLOUD, k: 2 },
    // cloud ruff round the shoulders (new): separate lobes
    { c: [-21, 63, 6], r: [6.5, 6.5, 5], col: CLOUD, k: 0.8, m: 1 },
    { c: [-10, 65, 5], r: [7, 6.5, 5], col: CLOUD, k: 0.8, m: 1 },
    { c: [-29, 54, 7], r: [6, 5.5, 4.5], col: CLOUD, k: 0.8, m: 1 },
    { c: [-31, 45, 5], r: [5, 5, 4.4], col: CLOUD, k: 0.8, m: 1 },
    { c: [-15, 71, 0], r: [7.5, 6, 6.5], col: CLOUD, k: 0.8 },
    { c: [0, 64, 0], r: [6.5, 5.5, 6.5], col: CLOUD, k: 0.8 },
    // paint: eyes (sclera, iris, pupil, lid), belly, muzzle, inner ear, ear tips, tail band, mouth
    { paint: 1, c: [-41, 68.4, 8.8], r: [3.6, 3, 2.2], col: '#ffffff', m: 1 },
    { paint: 1, c: [-42.2, 68.4, 8.5], r: [2.6, 2.6, 2], col: IRIS, m: 1 },
    { paint: 1, c: [-42.8, 68.4, 8.2], r: [1.2, 1.9, 1.8], col: INK, m: 1 },
    { paint: 1, c: [-41.4, 71.4, 8.6], r: [4.6, 1.6, 2.6], rot: [0, 0, 0.15], col: MAIN, m: 1 },
    { paint: 1, c: [-14, 44, 0], r: [16, 6, 10], rot: [0, 0, 0.3], col: BELLY },
    { paint: 1, c: [-47, 61, 0], r: [7, 2.8, 6], col: BELLY },
    { paint: 1, c: [-24.9, 79.3, 6], r: [1.4, 13, 5], rot: [0.35, 0, -1.0], col: EAR, m: 1 },
    { paint: 1, c: [-11.8, 86, 11.2], r: [4.6, 3.4, 5], rot: [0.35, 0, -1.0], col: DARK, m: 1 },
    { paint: 1, c: [50, 52.6, 0], r: [2.4, 5, 5], col: DARK },
    { paint: 1, a: [-52, 62, 1.5], b: [-46.5, 61.8, 4.8], ra: 0.5, rb: 0.45, col: INK, m: 1 },
  ] };
})();
