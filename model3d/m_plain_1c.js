// 云糯奔王 — the cloud-jerboa king: stands tall on huge kangaroo legs and its tail, deep chest, small proud head
// with swept chocolate horns; the shoulder ruff has grown into a billowing cloud mane; a big cloud plume on the tail.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Line 1 shares span/cy.
(function () {
  const MAIN = '#cfa46a', DARK = '#6e4a2a', BELLY = '#fff4e2', CLOUD = '#f2f9ff', IRIS = '#e8a020', INK = '#10183a', EAR = '#f6c39a';
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 64, cx: 16, parts: [
    // huge kangaroo legs: long cloud-white feet, shin, massive thigh
    { a: [17, 6, 11], b: [-12, 3.8, 11], ra: 4.8, rb: 4, col: CLOUD, k: 2.5, m: 1 },
    { c: [-14, 3.8, 11], r: [7, 3.8, 5.4], col: CLOUD, k: 2, m: 1 },
    { a: [0, 30, 11], b: [16, 7, 11], ra: 7.6, rb: 4.8, col: MAIN, k: 3, m: 1 },
    { c: [3, 42, 10.5], r: [18, 20, 10.5], rot: [0, 0, -0.6], col: MAIN, k: 3, m: 1 },
    // upright body, deep chest
    { c: [-1, 68, 0], r: [16, 25, 14], rot: [0, 0, 0.22], col: MAIN, k: 5 },
    { c: [-13, 80, 0], r: [16, 17, 15], col: MAIN, k: 7 },
    { a: [-14, 90, 0], b: [-20, 102, 0], ra: 10, rb: 8, col: MAIN, k: 5 },
    // small proud head
    { c: [-24, 108, 0], r: [11, 9.5, 9.5], col: MAIN, k: 5 },
    { c: [-34, 105.5, 0], r: [6.5, 5, 5.8], col: MAIN, k: 3 },
    { c: [-40.4, 106.6, 0], r: [1.8, 1.5, 2], col: INK, k: 0.6 },
    // swept chocolate horns (new)
    { a: [-20, 115, 5], b: [-6, 124, 7], ra: 3, rb: 1.8, col: DARK, k: 1.2, m: 1 },
    { a: [-6, 124, 7], b: [8, 126, 8.5], ra: 1.8, rb: 0.3, col: DARK, k: 1, m: 1 },
    // long ears swept back through the mane
    { c: [-10, 112, 7], r: [2.6, 17, 7], rot: [0.35, 0, -1.1], col: MAIN, k: 2, m: 1 },
    // billowing cloud mane (the ruff grown up)
    { c: [-14, 113, 0], r: [8, 7, 8], col: CLOUD, k: 1 },
    { c: [-8, 104, 6], r: [9, 8, 6], col: CLOUD, k: 1, m: 1 },
    { c: [-4, 92, 8], r: [10, 9, 6.5], col: CLOUD, k: 1, m: 1 },
    { c: [2, 80, 8], r: [9, 8.5, 6], col: CLOUD, k: 1, m: 1 },
    { c: [-22, 94, 9], r: [7, 7.5, 5], col: CLOUD, k: 1, m: 1 },
    { c: [6, 100, 0], r: [10, 10, 8], col: CLOUD, k: 1 },
    { c: [10, 86, 0], r: [9, 9, 8], col: CLOUD, k: 1 },
    { c: [-28, 84, 7], r: [7, 6.5, 5], col: CLOUD, k: 1, m: 1 },
    // strong arms with cloud paws
    { a: [-18, 82, 12.5], b: [-28, 70, 13.5], ra: 6.2, rb: 4.8, col: MAIN, k: 3, m: 1 },
    { a: [-28, 70, 13.5], b: [-36, 64, 12.5], ra: 4.8, rb: 4, col: MAIN, k: 2, m: 1 },
    { c: [-38.5, 63, 12], r: [4.4, 3.6, 3.8], col: CLOUD, k: 1.5, m: 1 },
    // heavy tail resting on the ground, big cloud plume
    { a: [14, 46, 0], b: [36, 20, 0], ra: 9, rb: 6, col: MAIN, k: 5 },
    { a: [36, 20, 0], b: [56, 8, 0], ra: 6, rb: 4, col: MAIN, k: 3 },
    { c: [64, 12, 0], r: [10, 8, 7.5], col: CLOUD, k: 1.5 },
    { c: [71, 20, 0], r: [6.5, 6, 5.5], col: CLOUD, k: 1.5 },
    // paint: eyes (sclera, iris, pupil, lid), chest, muzzle, inner ear, ear tips, tail band, mouth
    { paint: 1, c: [-27, 110.4, 8.8], r: [3.6, 2.8, 2.2], col: '#ffffff', m: 1 },
    { paint: 1, c: [-28.2, 110.3, 8.5], r: [2.6, 2.5, 2], col: IRIS, m: 1 },
    { paint: 1, c: [-28.8, 110.3, 8.2], r: [1.1, 1.8, 1.8], col: INK, m: 1 },
    { paint: 1, c: [-27.4, 113.2, 8.6], r: [4.6, 1.6, 2.6], rot: [0, 0, 0.2], col: MAIN, m: 1 },
    { paint: 1, c: [-25, 72, 0], r: [7, 22, 10], rot: [0, 0, 0.22], col: BELLY },
    { paint: 1, c: [-34, 103, 0], r: [7.5, 3, 6.5], col: BELLY },
    { paint: 1, c: [-10.9, 113.4, 7], r: [1.4, 13, 5], rot: [0.35, 0, -1.1], col: EAR, m: 1 },
    { paint: 1, c: [3, 118.6, 12.2], r: [4.6, 3.4, 5], rot: [0.35, 0, -1.1], col: DARK, m: 1 },
    { paint: 1, c: [52, 10.4, 0], r: [2.6, 6, 6], rot: [0, 0, 0.5], col: DARK },
    { paint: 1, a: [-40, 104, 1.5], b: [-33.5, 103.6, 5.2], ra: 0.55, rb: 0.5, col: INK, m: 1 },
  ] };
})();
