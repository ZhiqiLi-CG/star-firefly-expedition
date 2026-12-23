// rock_1a 叠石仔 — young cliff ibex (stage a, ~60 units): big head, short sandstone horns, two slate stubs on the withers,
// stone hooves, amber eyes with the goat's bar pupil. Line: an ibex whose horns turn to amber crystal and whose back grows slate.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#b0662c', DARK = '#6e3c1c', BELLY = '#f6e6c6', STONE = '#525c7c', HORN = '#ead6a6', RING = '#b08e58', AMBER = '#ffb630', INK = '#10183a';
  const F = 0.64;
  const sc = (p) => { const q = { ...p }; ['c', 'a', 'b'].forEach((k) => { if (q[k]) q[k] = q[k].map((v) => v * F); }); if (q.r) q.r = q.r.map((v) => v * F); if (q.ra != null) { q.ra *= F; q.rb *= F; } if (q.k != null && !q.paint) q.k *= Math.sqrt(F); return q; };
  const parts = [
    // torso, chest, neck, big head, muzzle
    { c: [6, 37, 0], r: [20, 11.5, 10.5], rot: [0, 0, -0.08], col: MAIN, k: 4 },
    { c: [-12, 39, 0], r: [12, 13.5, 11], col: MAIN, k: 7 },
    { a: [-16, 45, 0], b: [-23, 59, 0], ra: 7.5, rb: 6, col: MAIN, k: 5 },
    { c: [-28, 65, 0], r: [12, 10.5, 9.5], col: MAIN, k: 4 },
    { a: [-35, 62, 0], b: [-46, 57, 0], ra: 7, rb: 4.6, col: MAIN, k: 4 },
    // ears, short swept horns
    { c: [-16, 70, 8.5], r: [6.5, 2.6, 1.8], rot: [0, -0.5, 0.3], col: DARK, k: 1.5, m: 1 },
    { a: [-27, 74, 4.2], b: [-23, 83, 4.8], ra: 3.4, rb: 2.5, col: HORN, k: 1, m: 1 },
    { a: [-23, 83, 4.8], b: [-15, 87, 5], ra: 2.5, rb: 0.6, col: HORN, k: 0.8, m: 1 },
    // two slate stubs on the withers
    { a: [-12, 51, 0], b: [-7, 60, 0], ra: 4, rb: 0.8, col: STONE, k: 0.8 },
    { a: [-2, 49, 0], b: [3, 56, 0], ra: 3.4, rb: 0.7, col: STONE, k: 0.8 },
    // legs: front, hind; stone hooves
    { a: [-13, 31, 7], b: [-12, 17, 7], ra: 5, rb: 3.3, col: MAIN, k: 3, m: 1 },
    { a: [-12, 17, 7], b: [-14, 5, 7], ra: 3.2, rb: 2.8, col: MAIN, k: 1.5, m: 1 },
    { c: [-14.5, 2.7, 7], r: [4, 2.9, 3.6], col: STONE, k: 0.6, m: 1 },
    { c: [19, 29.5, 7], r: [8.5, 9.5, 6], rot: [0, 0, 0.35], col: MAIN, k: 5, m: 1 },
    { a: [22, 22, 7], b: [26.5, 12.5, 7], ra: 4.2, rb: 2.9, col: MAIN, k: 2.5, m: 1 },
    { a: [26.5, 12.5, 7], b: [24, 5, 7], ra: 3, rb: 2.7, col: MAIN, k: 1.5, m: 1 },
    { c: [23.5, 2.7, 7], r: [4, 2.9, 3.6], col: STONE, k: 0.6, m: 1 },
    { a: [25, 41, 0], b: [31, 48, 0], ra: 3.2, rb: 1.2, col: DARK, k: 2 },
    // eyes: big, round-alert for stage a
    { c: [-31, 67, 7.2], r: [4.4, 4.2, 3], col: '#ffffff', k: 0.6, m: 1 },
    // paint: underside, chest + throat, jaw, iris, bar pupil, nostril, mouth, horn ring
    { paint: 1, c: [3, 26.5, 0], r: [13, 4.5, 10], col: BELLY },
    { paint: 1, c: [-22, 46, 0], r: [6, 15, 8], rot: [0, 0, 0.45], col: BELLY },
    { paint: 1, c: [-41, 55, 0], r: [10, 3.4, 6.5], rot: [0, 0, 0.35], col: BELLY },
    { paint: 1, c: [-32.4, 66.8, 9.4], r: [3.4, 3.6, 2.2], col: AMBER, m: 1 },
    { paint: 1, c: [-32.8, 66.8, 10.1], r: [2.4, 1, 1.5], col: INK, m: 1 },
    { paint: 1, c: [-46, 58, 3], r: [1, 0.8, 1.2], col: INK, m: 1 },
    { paint: 1, a: [-46.5, 54.6, 2.6], b: [-39, 55.6, 5.6], ra: 0.5, rb: 0.5, col: INK, m: 1 },
    { paint: 1, c: [-25.6, 78.5, 4.5], r: [0.9, 3.6, 3.6], rot: [0, 0, 1.15], col: RING, m: 1 },
    { paint: 1, c: [-15.5, 86.8, 5], r: [3.6, 3, 3], rot: [0, 0, 0.45], col: AMBER, m: 1 },
  ].map(sc);
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 66, cx: 0, parts };
})();
