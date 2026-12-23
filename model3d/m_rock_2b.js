// rock_2b 晶洞铃 — crystal scorpion (stage b): pebble shell grown into segmented stone plates, heavy pincers with amethyst
// fingers, eight legs, the tail now raised over the back and ending in an amethyst bulb and crystal sting, two shards on the back.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#8b7467', DARK = '#5d4a42', BELLY = '#f1e4da', QUARTZ = '#efe4d8', CRY = '#b77dff', CRY_D = '#8a4fe0', INK = '#10183a';
  const T = [[33, 28, 0], [40, 37, 0], [44, 49, 0], [43, 61, 0], [38, 72, 0], [30, 79, 0]], TR = [5.6, 5.3, 5, 4.7, 4.4, 4.1];
  const legs = [[[-8, 19, 11], [-17, 24.5, 19.5], [-26, 8, 25.5], [-29, 4.6, 26.5]], [[1, 19, 12.5], [-2, 25, 21.5], [-8, 8, 28.5], [-9.5, 4.6, 29.5]], [[10, 19, 12.5], [13, 25, 21.5], [19, 8, 28.5], [20.5, 4.6, 29.5]], [[19, 19, 11], [27, 24.5, 19.5], [36, 8, 25.5], [39, 4.6, 26.5]]];
  const DY = -4; // the scorpion sits low; feet land at y 0.6
  const dn = (p) => { const q = { ...p }; ['c', 'a', 'b'].forEach((k) => { if (q[k]) q[k] = [q[k][0], q[k][1] + DY, q[k][2]]; }); return q; };
  const parts = [
    // head carapace, segmented back plates, dark underbody
    { c: [8, 18, 0], r: [24, 6, 10], col: DARK, k: 2 },
    { c: [-11, 22.5, 0], r: [16, 10.5, 14], col: MAIN, k: 2 },
    { c: [4.5, 23.5, 0], r: [9, 9.3, 14], col: MAIN, k: 0.8 },
    { c: [14.5, 24.5, 0], r: [8, 9, 13.5], col: MAIN, k: 0.8 },
    { c: [23.5, 25.5, 0], r: [7.4, 8.6, 12.4], col: MAIN, k: 0.8 },
    { c: [31, 26.5, 0], r: [6, 7.4, 10], col: MAIN, k: 0.8 },
    // tail raised over the back, amethyst bulb + sting + small cluster
    ...T.slice(0, -1).map((a, i) => ({ a, b: T[i + 1], ra: TR[i], rb: TR[i + 1], col: MAIN, k: 0.6 })),
    { c: [24, 81, 0], r: [6.5, 5.5, 5.5], rot: [0, 0, 0.3], col: CRY, k: 0.8 },
    { a: [20, 80, 0], b: [10, 73, 0], ra: 3.2, rb: 0.3, col: CRY, k: 0.6 },
    { a: [25, 85, 0], b: [27, 95, 0], ra: 2.4, rb: 0.3, col: CRY, k: 0.5 },
    { a: [28, 83, 3], b: [34, 90, 5], ra: 2, rb: 0.3, col: CRY, k: 0.5 },
    // heavy pincers, amethyst fingers
    { a: [-17, 20, 10], b: [-27, 23, 17], ra: 4, rb: 3.4, col: MAIN, k: 1.5, m: 1 },
    { a: [-27, 23, 17], b: [-37, 28, 15], ra: 3.4, rb: 3.2, col: MAIN, k: 1.2, m: 1 },
    { c: [-45, 30, 14], r: [9, 6, 5], rot: [0, 0, 0.15], col: MAIN, k: 1.2, m: 1 },
    { a: [-51, 33.5, 14], b: [-61, 34.5, 13], ra: 3, rb: 0.5, col: CRY, k: 0.6, m: 1 },
    { a: [-50, 26.5, 14], b: [-58.5, 28, 14], ra: 2.6, rb: 0.5, col: CRY, k: 0.6, m: 1 },
    // eight stout armoured legs: stone thigh, dark-stone shin, crystal tip
    ...legs.flatMap(([b, kn, an, f]) => [{ a: b, b: kn, ra: 4.4, rb: 3.9, col: MAIN, k: 0.8, m: 1 }, { a: kn, b: an, ra: 3.8, rb: 2.9, col: DARK, k: 0.6, m: 1 }, { a: an, b: f, ra: 2.7, rb: 0.5, col: CRY, k: 0.4, m: 1 }]),
    // amethyst shards on the back
    { a: [6, 30, 0], b: [5, 41, 0], ra: 3, rb: 0.4, col: CRY, k: 0.5 },
    { a: [16, 31, 0], b: [17, 40, 0], ra: 2.6, rb: 0.4, col: CRY, k: 0.5 },
    // eyes + brow
    { c: [-17, 31.2, 4.2], r: [3.7, 2.9, 2.9], col: '#ffffff', k: 0.6, m: 1 },
    { a: [-21.5, 33.1, 4.6], b: [-13, 34.8, 5], ra: 1, rb: 1.5, col: DARK, k: 0.8, m: 1 },
    // paint: quartz band on the head plate, pale underside, iris, slit pupil, mouth, crystal facets
    { paint: 1, c: [-6, 24, 0], r: [2, 10, 14], rot: [0, 0, 0.3], col: QUARTZ },
    { paint: 1, c: [-8, 14.5, 0], r: [14, 3.2, 11], col: BELLY },
    { paint: 1, c: [-18.8, 31.2, 6.2], r: [2.4, 2.4, 1.9], col: CRY_D, m: 1 },
    { paint: 1, c: [-19.3, 31.2, 6.9], r: [0.75, 2.1, 1.4], col: INK, m: 1 },
    { paint: 1, a: [-25.5, 19, 2.4], b: [-22, 17.5, 8], ra: 0.5, rb: 0.5, col: INK, m: 1 },
    { paint: 1, c: [22, 83, 2.6], r: [3, 2.2, 3], rot: [0, 0, 0.3], col: CRY_D },
  ].map(dn);
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 62, cx: 6, parts };
})();
