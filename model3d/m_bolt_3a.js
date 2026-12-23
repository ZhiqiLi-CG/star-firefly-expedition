// bolt_3a 磁铛兽 — young steel-plated runner lizard on two long legs: swept-back pole horns with glowing tips, overlapping
// back plates, flank lightning stripes, a long tail ending in a brass rattle that clinks. Forward is -x, y up, z to the viewer.
(function () {
  const MAIN = '#6a7fa8', DARK = '#45557c', PLATE = '#a9bddc', BELLY = '#e6ecf6', GLOW = '#ffe14a', GOLD = '#f2b632', INK = '#10183a', CLAW = '#f4f6fb';
  const parts = [
    // body: leaning forward, chest up
    { c: [4, 44, 0], r: [18, 11.5, 10.5], rot: [0, 0, -0.4], col: MAIN, k: 3 },
    { c: [-10, 53, 0], r: [10.5, 11.5, 9.5], col: MAIN, k: 6 },
    { c: [14, 40, 0], r: [11, 10.5, 9.5], col: MAIN, k: 6 },
    // neck + wedge head
    { a: [-14, 58, 0], b: [-23, 74, 0], ra: 6.8, rb: 5.2, col: MAIN, k: 5 },
    { c: [-28, 80, 0], r: [10.5, 7.5, 7], rot: [0, 0, 0.1], col: MAIN, k: 4 },
    { a: [-33, 79.5, 0], b: [-46, 76, 0], ra: 5.8, rb: 3.4, col: MAIN, k: 4 },
    { c: [-35, 74.5, 0], r: [9, 3.2, 5.2], rot: [0, 0, 0.1], col: MAIN, k: 2 },
    // eyes + brow ridges
    { c: [-31, 82.5, 5.2], r: [4.1, 3.5, 2.8], col: '#ffffff', k: 0.6, m: 1, gloss: 1 },
    { a: [-36, 86, 5.4], b: [-26.5, 87.5, 6.2], ra: 1.1, rb: 1.6, col: DARK, k: 1, m: 1 },
    // swept-back pole horns
    { a: [-24, 85, 4], b: [-5, 97, 8.5], ra: 2.8, rb: 0.5, col: DARK, k: 1.5, m: 1, gloss: 0.7 },
    // overlapping back plates, shoulder → hip, rear edges lifted like shingles
    { c: [-14, 67, 0], r: [7, 2.8, 6.5], rot: [0, 0, -0.05], col: PLATE, k: 1 },
    { c: [-3, 63, 0], r: [8, 2.8, 7.5], rot: [0, 0, -0.1], col: PLATE, k: 1 },
    { c: [8.5, 58, 0], r: [8, 2.8, 7.5], rot: [0, 0, -0.15], col: PLATE, k: 1 },
    { c: [19.5, 53.5, 0], r: [7.5, 2.6, 7], rot: [0, 0, -0.05], col: PLATE, k: 1 },
    { c: [30, 51, 0], r: [6, 2.4, 5.5], rot: [0, 0, 0.1], col: PLATE, k: 1 },
    // digitigrade legs: thigh, shin, foot, two toes with claws
    { a: [12, 40, 8], b: [4, 24, 8.5], ra: 7, rb: 4.4, col: MAIN, k: 4, m: 1 },
    { a: [4, 24, 8.5], b: [13, 10, 8.5], ra: 4, rb: 2.6, col: MAIN, k: 2, m: 1 },
    { a: [13, 10, 8.5], b: [6, 3, 8.5], ra: 2.6, rb: 2.2, col: MAIN, k: 1.5, m: 1 },
    { a: [6, 2.5, 8.5], b: [-4, 1.8, 10.5], ra: 2, rb: 1.3, col: DARK, k: 1, m: 1 },
    { a: [6, 2.5, 8.5], b: [-3, 1.8, 6.5], ra: 2, rb: 1.3, col: DARK, k: 1, m: 1 },
    { a: [-4, 1.8, 10.5], b: [-7.5, 0.6, 11], ra: 1.3, rb: 0.2, col: CLAW, k: 0.4, m: 1, gloss: 1 },
    { a: [-3, 1.8, 6.5], b: [-6.5, 0.6, 6], ra: 1.3, rb: 0.2, col: CLAW, k: 0.4, m: 1, gloss: 1 },
    // small forearms with claws
    { a: [-12, 52, 7.5], b: [-16, 44, 9.5], ra: 2.8, rb: 2.2, col: MAIN, k: 2, m: 1 },
    { a: [-16, 44, 9.5], b: [-24, 42, 9], ra: 2.2, rb: 1.6, col: MAIN, k: 1.5, m: 1 },
    { a: [-24, 42, 9], b: [-28, 40, 9], ra: 1.2, rb: 0.2, col: CLAW, k: 0.4, m: 1, gloss: 1 },
    // long tail sweeping up, brass rattle at the tip
    { a: [20, 42, 0], b: [36, 46, 0], ra: 8, rb: 6, col: MAIN, k: 5 },
    { a: [36, 46, 0], b: [50, 56, 0], ra: 6, rb: 4.4, col: MAIN, k: 3 },
    { a: [50, 56, 0], b: [57, 70, 0], ra: 4.4, rb: 3.2, col: MAIN, k: 2.5 },
    { a: [56.5, 69, 0], b: [58.5, 76, 0], ra: 4.4, rb: 3.2, col: GOLD, k: 0.6, gloss: 0.8 },
    { a: [58.2, 75, 0], b: [60, 81, 0], ra: 3.8, rb: 2.6, col: GOLD, k: 0.6, gloss: 0.8 },
    { a: [59.8, 80, 0], b: [61.2, 86, 0], ra: 3.1, rb: 0.8, col: GOLD, k: 0.6, gloss: 0.8 },
    // paint: belly, throat, jaw, iris, pupil, nostril, horn tips, flank stripes
    { paint: 1, c: [-2, 35, 0], r: [22, 6, 10], rot: [0, 0, -0.4], col: BELLY },
    { paint: 1, c: [-22, 64, 0], r: [6, 11, 6], rot: [0, 0, -0.5], col: BELLY },
    { paint: 1, c: [-37, 72.5, 0], r: [10, 2.6, 5], col: BELLY },
    { paint: 1, c: [-33.2, 82.4, 7.5], r: [2.7, 2.9, 2], col: '#ffd23a', m: 1 },
    { paint: 1, c: [-33.9, 82.4, 8.1], r: [1.2, 2.1, 1.4], col: INK, m: 1 },
    { paint: 1, c: [-45, 78, 2.4], r: [1, 0.7, 1], col: INK, m: 1 },
    { paint: 1, c: [-7, 96, 8], r: [3.2, 3.2, 3.2], col: GLOW, m: 1 },
    { paint: 1, a: [-5, 54, 9.4], b: [0, 47, 9.8], ra: 2.1, rb: 2.1, col: GLOW, m: 1 },
    { paint: 1, a: [0, 47, 9.8], b: [-3, 45, 9.8], ra: 2.1, rb: 2.1, col: GLOW, m: 1 },
    { paint: 1, a: [-3, 45, 9.8], b: [3, 37, 9.4], ra: 2.1, rb: 1.7, col: GLOW, m: 1 },
  ];
  // two-stage line: the young one is built at ~60 units and shares the frame of bolt_3b so the growth shows
  const S = 0.64, sc = (v) => v.map((x) => x * S);
  for (const p of parts) { for (const key of ['c', 'a', 'b', 'r']) if (p[key]) p[key] = sc(p[key]); if (p.ra != null) { p.ra *= S; p.rb *= S; } if (p.k != null) p.k *= S; }
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 62, cx: 8, parts };
})();
