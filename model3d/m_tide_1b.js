// tide_1b — the sea-drake as a lean wave-runner (stage b, ~90 units tall to the ear tips): longer legs, neck and tail, a smaller
// head with narrower confident eyes, and its new structure: one big swept back sail. Fin ears and the gold blade
// grow longer, the heart fluke becomes a crescent, the two shoulder stripes stay.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Same span as tide_1a / tide_1c.
(function () {
  const MAIN = '#2a74d0', BELLY = '#e2f5ff', FIN = '#55e6f5', GOLD = '#ffd04a', INK = '#10183a', CLAW = '#ffffff';
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 80, cy: 76, cx: 8, parts: [
    // body, neck, head
    { c: [10, 40, 0], r: [27, 11, 10.5], rot: [0, 0, -0.06], col: MAIN, k: 4 },
    { c: [-15, 43, 0], r: [12.5, 14.5, 11.5], col: MAIN, k: 7 },
    { a: [-19, 48, 0], b: [-29, 65, 0], ra: 8.6, rb: 6.6, col: MAIN, k: 5 },
    { a: [-29, 65, 0], b: [-33, 72, 0], ra: 6.6, rb: 6.2, col: MAIN, k: 4 },
    { c: [-36, 75.5, 0], r: [12, 8.8, 8.6], rot: [0, 0, -0.1], col: MAIN, k: 4 },
    { a: [-42, 74, 0], b: [-60, 69.5, 0], ra: 6.4, rb: 3.6, col: MAIN, k: 4 },
    { a: [-38, 69.5, 0], b: [-56, 67, 0], ra: 4.6, rb: 2.4, col: MAIN, k: 2.5 },
    // longer fin ears and blade, narrower eyes with a light brow
    { a: [-30, 80, 5], b: [-10, 98, 10.5], ra: 4, rb: 0.5, col: FIN, k: 1.6, m: 1 },
    { a: [-40, 82, 0], b: [-30, 100, 0], ra: 3, rb: 0.35, col: GOLD, k: 1 },
    { c: [-42, 76.5, 6.6], r: [4.8, 3.2, 2.8], rot: [0, 0, 0.12], col: '#ffffff', k: 0.5 },
    { a: [-48, 77.4, 6.6], b: [-36, 81.5, 8], ra: 1.4, rb: 2, col: MAIN, k: 1.2, m: 1 },
    // the new structure: a big swept double-crest sail (two membranes, each led by a pointed spine)
    { c: [2.7, 67.7, 0], r: [9, 19, 1.5], rot: [0, 0, -0.6], col: FIN, k: 2 },
    { c: [19.3, 59.9, 0], r: [8, 15, 1.5], rot: [0, 0, -0.85], col: FIN, k: 2 },
    { a: [-9, 50, 0], b: [14.7, 86.7, 0], ra: 2.8, rb: 0.4, col: FIN, k: 1.6 },
    { a: [7, 49, 0], b: [32.8, 71.8, 0], ra: 2.5, rb: 0.4, col: FIN, k: 1.6 },
    // long tail, crescent fluke
    { a: [34, 40, 0], b: [52, 44, 0], ra: 8.6, rb: 6, col: MAIN, k: 5 },
    { a: [52, 44, 0], b: [63, 56, 0], ra: 6, rb: 4, col: MAIN, k: 4 },
    { a: [63, 56, 0], b: [67, 71, 0], ra: 4, rb: 2.8, col: MAIN, k: 3 },
    { a: [67, 71, 0], b: [66, 79, 0], ra: 2.8, rb: 2.2, col: MAIN, k: 2 },
    { c: [73.5, 89.5, 0], r: [4.4, 13, 1.8], rot: [0, 0, -0.62], col: FIN, k: 1.8 },
    { c: [61, 89.4, 0], r: [4, 11.5, 1.7], rot: [0, 0, 0.45], col: FIN, k: 1.8 },
    // long legs: shoulder/forearm, thigh/shin/hock, webbed paws with two claws
    { a: [-15, 38, 9], b: [-12, 20, 9.4], ra: 7.8, rb: 4.8, col: MAIN, k: 4, m: 1 },
    { a: [-12, 20, 9.4], b: [-17, 5, 9.4], ra: 4.6, rb: 3.6, col: MAIN, k: 1.8, m: 1 },
    { c: [-21, 2.8, 9.4], r: [6.6, 2.8, 4.6], col: FIN, k: 2, m: 1 },
    { a: [-25, 2, 7.2], b: [-29, 0.8, 7.2], ra: 1.3, rb: 0.25, col: CLAW, k: 0.4, m: 1 },
    { a: [-25, 2, 11.6], b: [-29, 0.8, 11.6], ra: 1.3, rb: 0.25, col: CLAW, k: 0.4, m: 1 },
    { c: [24, 32, 9], r: [10.5, 13, 7.4], rot: [0, 0, 0.3], col: MAIN, k: 5, m: 1 },
    { a: [27, 24, 9], b: [32, 13, 9], ra: 5.4, rb: 3.8, col: MAIN, k: 2.5, m: 1 },
    { a: [32, 13, 9], b: [27, 4, 9], ra: 3.8, rb: 3.5, col: MAIN, k: 1.6, m: 1 },
    { c: [23, 2.8, 9], r: [6.6, 2.8, 4.6], col: FIN, k: 2, m: 1 },
    { a: [19, 2, 7], b: [15, 0.8, 7], ra: 1.3, rb: 0.25, col: CLAW, k: 0.4, m: 1 },
    { a: [19, 2, 11.2], b: [15, 0.8, 11.2], ra: 1.3, rb: 0.25, col: CLAW, k: 0.4, m: 1 },
    // paint: underside / throat / jaw, legs repainted, eye, nostril, mouth, shoulder stripes
    { paint: 1, c: [8, 30, 0], r: [30, 4.5, 9], col: BELLY },
    { paint: 1, c: [-24, 54, 0], r: [8, 19, 8], rot: [0, 0, 0.4], col: BELLY },
    { paint: 1, c: [-48, 67, 0], r: [15, 3.4, 7.5], rot: [0, 0, 0.17], col: BELLY },
    { paint: 1, a: [-15, 38, 9], b: [-12, 20, 9.4], ra: 8.3, rb: 5.3, col: MAIN, m: 1 },
    { paint: 1, c: [24, 32, 9], r: [11, 13.5, 7.9], rot: [0, 0, 0.3], col: MAIN, m: 1 },
    { paint: 1, c: [-43.6, 76.5, 9.2], r: [2.6, 2.9, 1.8], col: GOLD },
    { paint: 1, c: [-44.1, 76.5, 9.9], r: [0.8, 2.4, 1.4], col: INK },
    { paint: 1, c: [-44.8, 77.6, 9.8], r: [0.5, 0.5, 0.8], col: '#ffffff' },
    { paint: 1, c: [-59.5, 72, 2.4], r: [1, 0.7, 0.9], col: INK },
    { paint: 1, a: [-59, 68.3, 2.4], b: [-43, 70, 6.2], ra: 0.5, rb: 0.5, col: INK },
    { paint: 1, a: [-3, 49, 11.6], b: [-7, 38, 12.4], ra: 2.3, rb: 1.6, col: FIN },
    { paint: 1, a: [5, 50, 11.2], b: [1, 39, 11.8], ra: 2.3, rb: 1.6, col: FIN },
  ] };
  // built at natural size, scaled so the stage stands ~90 units (body ~60, ear tips / fluke ~92)
  const SC = 0.9;
  for (const p of globalThis.MODEL.parts) {
    if (p.c) { p.c = p.c.map((v) => v * SC); p.r = p.r.map((v) => v * SC); }
    else { p.a = p.a.map((v) => v * SC); p.b = p.b.map((v) => v * SC); p.ra *= SC; p.rb *= SC; }
    if (p.k != null) p.k *= SC;
  }
})();
