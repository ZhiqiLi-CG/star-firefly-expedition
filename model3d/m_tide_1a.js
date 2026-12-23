// tide_1a — young sea-drake (stage a, ~60 units tall): big head, short legs, swept fin ears, a gold brow blade,
// one small back fin, a heart fluke, cyan webbed paws, two cyan shoulder stripes (the line's signature marking).
// Line concept: a sea-drake whose back fin grows into a sail (1b) and then into fin-wings (1c).
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Same span as tide_1b / tide_1c.
(function () {
  const MAIN = '#2f7fd6', BELLY = '#e4f6ff', FIN = '#55e6f5', GOLD = '#ffd04a', INK = '#10183a';
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 80, cy: 76, cx: 8, parts: [
    // body, neck, big head
    { c: [4, 21, 0], r: [16, 8.6, 8.2], rot: [0, 0, -0.08], col: MAIN, k: 3 },
    { c: [-9, 23, 0], r: [9.5, 10.5, 8.8], col: MAIN, k: 5 },
    { a: [-12, 26, 0], b: [-16, 34, 0], ra: 6.4, rb: 5.6, col: MAIN, k: 4 },
    { c: [-19, 40, 0], r: [11, 9.6, 9.2], rot: [0, 0, -0.08], col: MAIN, k: 4 },
    { a: [-25, 38.5, 0], b: [-35, 36, 0], ra: 6, rb: 3.6, col: MAIN, k: 4 },
    // swept fin ears, gold brow blade, round alert eyes
    { a: [-15, 46, 5], b: [-4, 58, 9], ra: 3.7, rb: 0.6, col: FIN, k: 1.5, m: 1 },
    { a: [-24, 48, 0], b: [-21, 57, 0], ra: 2.2, rb: 0.35, col: GOLD, k: 0.8 },
    { c: [-25, 41.5, 6], r: [3.6, 3.6, 2.6], col: '#ffffff', k: 0.5 },
    // one small back fin
    { c: [4, 32, 0], r: [5, 6.5, 1.4], rot: [0, 0, -0.45], col: FIN, k: 1.5 },
    // short tail, heart fluke
    { a: [18, 23, 0], b: [28, 26, 0], ra: 6, rb: 4, col: MAIN, k: 4 },
    { a: [28, 26, 0], b: [34, 33, 0], ra: 4, rb: 2.6, col: MAIN, k: 3 },
    { c: [37.5, 39.5, 0], r: [3.6, 7, 1.5], rot: [0, 0, -0.5], col: FIN, k: 1.5 },
    { c: [31.8, 38.2, 0], r: [3, 5.6, 1.4], rot: [0, 0, 0.45], col: FIN, k: 1.5 },
    // short legs with a knee / hock bend, webbed cyan paws
    { a: [-10, 20, 6], b: [-8, 10, 6.4], ra: 4.4, rb: 2.9, col: MAIN, k: 3, m: 1 },
    { a: [-8, 10, 6.4], b: [-11, 3, 6.4], ra: 2.8, rb: 2.4, col: MAIN, k: 1.5, m: 1 },
    { c: [-13, 1.7, 6.4], r: [4.2, 1.9, 3], col: FIN, k: 1.5, m: 1 },
    { c: [13, 17, 6], r: [6.5, 8, 4.8], rot: [0, 0, 0.3], col: MAIN, k: 4, m: 1 },
    { a: [15, 12, 6], b: [18.5, 6.5, 6], ra: 3, rb: 2.2, col: MAIN, k: 1.8, m: 1 },
    { a: [18.5, 6.5, 6], b: [15, 2.5, 6], ra: 2.2, rb: 2, col: MAIN, k: 1.2, m: 1 },
    { c: [12.5, 1.7, 6], r: [4.2, 1.9, 3], col: FIN, k: 1.5, m: 1 },
    // paint: underside / throat / jaw, then the legs repainted so the belly colour stays off them
    { paint: 1, c: [2, 14, 0], r: [18, 4, 7], col: BELLY },
    { paint: 1, c: [-16, 28, 0], r: [5.5, 11, 6.5], rot: [0, 0, 0.35], col: BELLY },
    { paint: 1, c: [-29, 34, 0], r: [10, 2.8, 5.5], rot: [0, 0, 0.2], col: BELLY },
    { paint: 1, a: [-10, 20, 6], b: [-8, 10, 6.4], ra: 4.9, rb: 3.4, col: MAIN, m: 1 },
    { paint: 1, c: [13, 17, 6], r: [7, 8.5, 5.3], rot: [0, 0, 0.3], col: MAIN, m: 1 },
    // eye (seen side): gold iris, round pupil, one glint; nostril; shoulder stripes
    { paint: 1, c: [-26.6, 41.5, 8.2], r: [2.9, 3.1, 1.8], col: GOLD },
    { paint: 1, c: [-27.2, 41.4, 8.9], r: [1.4, 2, 1.2], col: INK },
    { paint: 1, c: [-27.9, 42.9, 8.9], r: [0.6, 0.6, 0.8], col: '#ffffff' },
    { paint: 1, c: [-35, 38, 2.4], r: [0.8, 0.6, 0.8], col: INK },
    { paint: 1, a: [-3, 28, 8.8], b: [-6, 20, 9.4], ra: 1.6, rb: 1.2, col: FIN },
    { paint: 1, a: [2, 28.5, 8.6], b: [-1, 20.5, 9], ra: 1.6, rb: 1.2, col: FIN },
  ] };
})();
