// bolt_1b 嘀电鼬 — lightning-rod stoat, stage b: stands fully upright like a sentinel, long and lean, forepaws raised,
// and its tail has become a tall zigzag lightning rod that rises above its head; swept cheek blades, long ears.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#2f3a8f', DARK = '#1c2360', BELLY = '#e6ebff', VOLT = '#ffe03a', VIO = '#8a5cf0', INK = '#10183a', CLAW = '#fff6d0';
  // ---- helpers: flat blades (locks, feathers, fins), stripe decals ----
  const dir = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); return { L, az: Math.atan2(dy, dx), ay: -Math.asin(dz / L) }; };
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const X = (o, e) => Object.assign(o, e || {});
  const blade = (a, b, w, th, col, e) => { const d = dir(a, b); return X({ c: mid(a, b), r: [d.L / 2, w, th], rot: [0, d.ay, d.az], col, k: 0.8 }, e); };
  const stripe = (a, b, w, zc, zr, col, e) => { const dx = b[0] - a[0], dy = b[1] - a[1]; return X({ paint: 1, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, zc], r: [Math.hypot(dx, dy) / 2 + w * 0.5, w, zr], rot: [0, 0, Math.atan2(dy, dx)], col, m: 1 }, e); };
  const P = [
    // tall lean torso, chest, neck, head, snout, jaw
    { c: [4, 42, 0], r: [10, 19, 9], rot: [0, 0, 0.14], col: MAIN, k: 4 },
    { c: [-1, 56, 0], r: [9, 10, 8.5], col: MAIN, k: 6 },
    { a: [-2, 61, 0], b: [-6, 71, 0], ra: 6.4, rb: 5.6, col: MAIN, k: 5 },
    { c: [-9, 75, 0], r: [9.5, 7.6, 7.6], rot: [0, 0, -0.1], col: MAIN, k: 4.5 },
    { a: [-15, 74, 0], b: [-27, 71, 0], ra: 5.2, rb: 2.4, col: MAIN, k: 3.5 },
    { a: [-12, 70.5, 0], b: [-24, 69, 0], ra: 3.6, rb: 1.6, col: MAIN, k: 2.5 },
    // long swept ears
    { a: [-5, 81, 4.5], b: [14, 90, 8], ra: 3.6, rb: 0.4, col: MAIN, k: 1.8, m: 1 },
    // swept cheek blades
    { a: [-10, 70, 6], b: [1, 69, 10], ra: 2.6, rb: 0.3, col: BELLY, k: 0.8, m: 1 },
    { a: [-8, 66.5, 6], b: [1, 63.5, 9.5], ra: 2.2, rb: 0.3, col: BELLY, k: 0.8, m: 1 },
    // eyes + brow
    { c: [-14, 76, 5.8], r: [3.8, 2.9, 2.6], col: '#ffffff', k: 0.6, m: 1 },
    { a: [-19, 77.5, 5.8], b: [-8, 80.5, 7], ra: 1.2, rb: 2, col: DARK, k: 1, m: 1 },
    // hind legs: thigh, shin, long flat foot, claws
    { c: [7, 22, 7.5], r: [8, 11, 6], rot: [0, 0, -0.3], col: MAIN, k: 4, m: 1 },
    { a: [9, 15, 7.5], b: [4, 5, 7.5], ra: 3.8, rb: 2.8, col: MAIN, k: 2.5, m: 1 },
    { c: [-4, 2.4, 8], r: [9, 2.4, 3.6], col: DARK, k: 2, m: 1 },
    { a: [-11.5, 1.8, 8], b: [-15.5, 0.8, 8], ra: 1.2, rb: 0.3, col: CLAW, k: 0.4, m: 1 },
    // forelegs raised in front of the chest, dark paws, yellow claws
    { a: [-4, 55, 7.5], b: [-10, 47, 9], ra: 3.4, rb: 2.6, col: MAIN, k: 2.5, m: 1 },
    { a: [-10, 47, 9], b: [-16, 51, 8.6], ra: 2.6, rb: 2.2, col: MAIN, k: 1.5, m: 1 },
    { c: [-17.5, 51.6, 8.4], r: [2.8, 2.3, 2.4], col: DARK, k: 1.2, m: 1 },
    { a: [-19.5, 52.6, 8.4], b: [-21.5, 55, 8.4], ra: 0.8, rb: 0.2, col: VOLT, k: 0.3, m: 1 },
    // the lightning-rod tail: rises in a zigzag past the head
    { a: [12, 22, 0], b: [22, 28, 0], ra: 5.4, rb: 4.6, col: MAIN, k: 4 },
    { a: [22, 28, 0], b: [30, 50, 0], ra: 4.6, rb: 4, col: MAIN, k: 3 },
    { a: [30, 50, 0], b: [33, 74, 0], ra: 4, rb: 3.3, col: MAIN, k: 2.5 },
    { a: [33, 74, 0], b: [36, 101, 0], ra: 3.2, rb: 0.4, col: VOLT, k: 0.5 },
    // paint: belly, throat, jaw, ear inner, iris, pupil, nostril, mouth, flank zigzag
    { paint: 1, c: [-5, 40, 0], r: [5.5, 18, 8], rot: [0, 0, 0.14], col: BELLY },
    { paint: 1, c: [-7, 59, 0], r: [5, 8, 6.5], col: BELLY },
    { paint: 1, c: [-20, 69.5, 0], r: [9, 2.6, 6], rot: [0, 0, 0.12], col: BELLY },
    { paint: 1, a: [-2, 82.5, 6.5], b: [12, 89, 8.5], ra: 1.4, rb: 0.4, col: VIO, m: 1 },
    { paint: 1, c: [27.0, 41.6, 0], r: [1.6, 6.5, 6.5], rot: [0, 0, 1.22], col: VOLT },
    { paint: 1, c: [30.8, 56.0, 0], r: [1.6, 6.0, 6.0], rot: [0, 0, 1.45], col: VOLT },
    { paint: 1, c: [32.2, 67.3, 0], r: [1.6, 5.5, 5.5], rot: [0, 0, 1.45], col: VOLT },
    { paint: 1, c: [-14.9, 75.8, 8.1], r: [2.3, 2.4, 1.8], col: VOLT, m: 1 },
    { paint: 1, c: [-15.4, 75.8, 8.8], r: [0.8, 1.9, 1.4], col: INK, m: 1 },
    { paint: 1, c: [-27.4, 72, 2], r: [1.1, 0.8, 0.9], col: INK, m: 1 },
    { paint: 1, a: [-26, 69.6, 2.2], b: [-16, 70.2, 5.6], ra: 0.45, rb: 0.45, col: INK, m: 1 },
    stripe([2, 56], [8, 47], 1.9, 6, 6, VOLT),
    stripe([8, 47], [3, 43], 1.8, 6, 6, VOLT),
    stripe([3, 43], [10, 31], 1.7, 6, 6, VOLT),
    stripe([10, 31], [6, 27], 1.5, 6, 6, VOLT),
  ];
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 70, cy: 64, cx: 8, parts: P };
})();
