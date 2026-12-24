// chime_3a 铃角羚 — slim young antelope of the singing dunes: lyre-shaped bronze horns whose outward tips each carry a
// small bell, a third bell on the tail. It tells the dunes apart by the note its bells give back.
// Signature features (kept by chime_3b): lyre horns with bells, the ring-shaped "sound" mark on the haunch, plum socks.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const SAND = '#e8b271', ROSE = '#d2607f', CREAM = '#fdf0d6', BRONZE = '#b8752f', BELL = '#f0b545', PLUM = '#54304a', INK = '#1c1430';
  const TIP = [-17, 96, 30], TAIL = [36, 33, 0];
  const bell = (g, [x, y, z], s, m) => [ // hanger, cup, flared rim, clapper
    { g, a: [x, y - 2.6 * s, z], b: [x, y - 6.8 * s, z], ra: 1.5 * s, rb: 3.3 * s, col: BELL, k: 0.4, m },
    { g, c: [x, y - 8.8 * s, z], r: [4.8 * s, 1.5 * s, 4.8 * s], col: BRONZE, k: 0.4, m },
    { g, c: [x, y - 11 * s, z], r: [1.6 * s, 1.7 * s, 1.6 * s], col: PLUM, k: 0.3, m },
  ];
  const parts = [
    // torso, neck, head
    { g: 'body', c: [4, 36, 0], r: [17, 7.6, 7], rot: [0, 0, 0.05], col: SAND, k: 4 },
    { g: 'body', c: [-10, 37, 0], r: [8.5, 9.5, 7.4], col: SAND, k: 6 },
    { g: 'body', c: [17, 37, 0], r: [9, 8.8, 7.8], col: SAND, k: 6 },
    { g: 'neck', a: [-14, 42, 0], b: [-21, 58, 0], ra: 5.6, rb: 4.1, col: SAND, k: 5 },
    { g: 'head', c: [-24, 63, 0], r: [7.6, 6.4, 5.8], col: SAND, k: 3 },
    { g: 'head', a: [-29, 61, 0], b: [-38, 56.6, 0], ra: 4.4, rb: 2.7, col: SAND, k: 3 },
    { g: 'ear', c: [-14.5, 63.5, 11], r: [8.6, 2.9, 1.8], rot: [0, -0.8, -0.05], col: PLUM, k: 0.8, m: 1 },
    // lyre horns, bells on the outward tips
    { g: 'head', a: [-23, 67.5, 3], b: [-20, 75, 11.5], ra: 2.8, rb: 2.5, col: BRONZE, k: 0.8, m: 1 },
    { g: 'head', a: [-20, 75, 11.5], b: [-17, 84, 12.5], ra: 2.5, rb: 2.2, col: BRONZE, k: 1.5, m: 1 },
    { g: 'head', a: [-17, 84, 12.5], b: [-16, 92, 11], ra: 2.2, rb: 1.8, col: BRONZE, k: 1.5, m: 1 },
    { g: 'head', a: [-16, 92, 11], b: [-16, 98, 19], ra: 1.8, rb: 1.5, col: BRONZE, k: 1.5, m: 1 },
    { g: 'head', a: [-16, 98, 19], b: TIP, ra: 1.5, rb: 0.9, col: BRONZE, k: 0.8, m: 1 },
    ...bell('bell', TIP, 1, 1),
    // legs: near foreleg lifted, the others planted
    { g: 'fl', a: [-12, 33, 5.5], b: [-24, 23, 6], ra: 4, rb: 2.4, col: SAND, k: 3 },
    { g: 'fl2', a: [-24, 23, 6], b: [-20, 11, 6], ra: 2.3, rb: 1.7, col: PLUM, k: 0.8 },
    { g: 'fl2', a: [-20, 11, 6], b: [-22.5, 7, 6], ra: 2.3, rb: 2.5, col: INK, k: 0.5 },
    { a: [-9, 32, -5.5], b: [-8.5, 17, -5.5], ra: 4, rb: 2.3, col: SAND, k: 3 },
    { a: [-8.5, 17, -5.5], b: [-8, 5, -5.5], ra: 2.2, rb: 1.7, col: PLUM, k: 0.8 },
    { a: [-8, 4.4, -5.5], b: [-9.6, 2.2, -5.5], ra: 2.3, rb: 2.4, col: INK, k: 0.5 },
    { a: [17, 34, 5.5], b: [14, 22, 6.5], ra: 6, rb: 3, col: SAND, k: 3, m: 1 },
    { a: [14, 22, 6.5], b: [21, 14, 6.5], ra: 2.9, rb: 2.1, col: SAND, k: 1.5, m: 1 },
    { a: [21, 14, 6.5], b: [19, 5, 6.5], ra: 2, rb: 1.7, col: PLUM, k: 0.8, m: 1 },
    { a: [19, 4.4, 6.5], b: [17.6, 2.2, 6.5], ra: 2.3, rb: 2.4, col: INK, k: 0.5, m: 1 },
    // tail with its bell
    { g: 'tail', a: [24, 41, 0], b: [32, 42, 0], ra: 2.4, rb: 1.6, col: SAND, k: 2 },
    { g: 'tail', a: [32, 42, 0], b: [36, 36, 0], ra: 1.6, rb: 1.2, col: PLUM, k: 0.8 },
    ...bell('tbell', [36, 36.5, 0], 0.8),
    // paint: underside, throat, muzzle blaze, haunch ring, horn bands, eye
    { g: 'body', paint: 1, c: [3, 28.5, 0], r: [17, 3.6, 8], col: CREAM },
    { g: 'neck', paint: 1, c: [-21.5, 49, 0], r: [4.2, 12, 6], rot: [0, 0, 0.42], col: CREAM },
    { g: 'head', paint: 1, c: [-34, 54.6, 0], r: [9, 3, 5], rot: [0, 0, 0.45], col: CREAM },
    { g: 'head', paint: 1, c: [-34, 63.2, 0], r: [10, 2.4, 2.2], rot: [0, 0, 0.42], col: ROSE },
    { g: 'body', paint: 1, a: [-14, 45, 0], b: [22, 47, 0], ra: 3.2, rb: 3.2, col: ROSE },
    { paint: 1, c: [16.5, 36, 13], r: [6.6, 6.6, 6], col: ROSE, m: 1 },
    { paint: 1, c: [16.5, 36, 13], r: [4.3, 4.3, 7], col: CREAM, m: 1 },
    { paint: 1, c: [16.5, 36, 13], r: [2, 2, 8], col: ROSE, m: 1 },
    { g: 'head', paint: 1, c: [-17, 84, 12.5], r: [3.4, 1.4, 3.4], rot: [0, 0, -0.3], col: CREAM, m: 1 },
    { g: 'head', paint: 1, c: [-18.6, 79, 12], r: [3.6, 1.4, 3.6], rot: [0, 0, -0.3], col: CREAM, m: 1 },
    { g: 'head', paint: 1, c: [-27.6, 64.6, 5.4], r: [3.5, 2.3, 2.6], rot: [0, 0, 0.3], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-27.8, 64.3, 5.8], r: [2.3, 1.5, 2.4], rot: [0, 0, 0.3], col: BELL, m: 1 },
    { g: 'head', paint: 1, c: [-28.1, 64.3, 6], r: [0.8, 1.5, 2.2], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-40.2, 57, 1.8], r: [1.4, 1.1, 1.3], col: INK, m: 1 },
  ];
  const rest = (piv, ax, amp, ph = 0, f = 1, up, x) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph), ...x });
  const NECK = [-14, 42, 0], HEAD = [-21, 58, 0], EAR = [-20, 64, 5], RT = [24, 41, 0], BT = [36, 36.5, 0], FL = [-12, 33, 5.5], KN = [-24, 23, 6];
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 88, cy: 78, cx: 0, parts,
    anim: {
      neck: rest(NECK, 'z', 0.05), head: rest(HEAD, 'z', 0.08, -0.5, 1, 'neck'),
      ear: rest(EAR, 'y', 0.3, 0.4, 2, 'head', { alt: 1 }), bell: rest(TIP, 'x', 0.42, -0.9, 2, 'head', { alt: 1 }),
      tail: rest(RT, 'z', 0.2, 0.3), tbell: rest(BT, 'z', 0.45, -0.7, 1, 'tail'),
      fl: rest(FL, 'z', 0.1, 0.2), fl2: rest(KN, 'z', -0.22, -0.3, 1, 'fl'),
    },
    // tucks the chin and hooks both horns forward; the bells swing over the top a beat later
    atk: {
      body: { piv: [18, 30, 0], ax: 'z', amp: 0.13 },
      neck: { piv: NECK, ax: 'z', amp: 0.62, d: 0.02, up: 'body' }, head: { piv: HEAD, ax: 'z', amp: 0.62, d: 0.05, up: 'neck' },
      ear: { piv: EAR, ax: 'z', amp: -0.5, d: 0.12, up: 'head' }, bell: { piv: TIP, ax: 'z', amp: -1.5, d: 0.1, up: 'head' },
      fl: { piv: FL, ax: 'z', amp: -0.55, d: 0.02, up: 'body' }, fl2: { piv: KN, ax: 'z', amp: -0.5, wind: 0.8, d: 0.05, up: 'fl' },
      tail: { piv: RT, ax: 'z', amp: 0.6, d: 0.1, up: 'body' }, tbell: { piv: BT, ax: 'z', amp: -0.9, d: 0.16, up: 'tail' },
    },
    // stands tall with the head thrown up and shakes the bells outward
    cast: {
      neck: { piv: NECK, ax: 'z', amp: -0.2 }, head: { piv: HEAD, ax: 'z', amp: -0.4, d: 0.04, up: 'neck' },
      ear: { piv: EAR, ax: 'y', amp: 0.6, d: 0.1, up: 'head' }, bell: { piv: TIP, ax: 'x', amp: -1.1, wind: 0.6, d: 0.08, up: 'head' },
      fl: { piv: FL, ax: 'z', amp: -0.5, d: 0.02 }, fl2: { piv: KN, ax: 'z', amp: 0.5, d: 0.06, up: 'fl' },
      tail: { piv: RT, ax: 'z', amp: 0.8, d: 0.08 }, tbell: { piv: BT, ax: 'z', amp: 0.9, d: 0.14, up: 'tail' },
    },
  };
})();
