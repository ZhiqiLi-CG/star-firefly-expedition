// brawl_4x 镇场擂牛 — guardian of 砺锋星: a massive bison whose shoulder hump has grown into a great war drum. Its two
// horns end in padded beater heads: it slams them down on a foe, or throws its head back and beats its own drum.
// Signature features: the drum hump with laced bindings, the beater horns, the banner mane of long red pennants.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const HIDE = '#7a3b34', DARK = '#3a2233', RED = '#dd5140', DEEP = '#a52f38', GOLD = '#f4b942', CREAM = '#fbebc8', BONE = '#e6cfa2',
    HOOF = '#2a2136', INK = '#10183a';
  const DX = 4, DY = 90; // drum centre
  // gold studs round the near rim, and laces crossing the drum shell between the two rims (paint, so the shell stays clean)
  const studs = [], laces = [];
  for (let i = 0; i < 10; i++) { const t = -0.35 + i * 0.44; studs.push({ g: 'drum', c: [DX + 28 * Math.cos(t), DY + 28 * Math.sin(t), 21.5], r: [2.3, 2.3, 2.6], col: GOLD, k: 0.5 }); }
  for (let i = 0; i < 6; i++) {
    const t = 1.25 + i * 0.36, u = t + (i % 2 ? -0.18 : 0.18), v = t - (i % 2 ? -0.18 : 0.18), R = 27.5;
    laces.push({ g: 'drum', paint: 1, a: [DX + R * Math.cos(u), DY + R * Math.sin(u), 13], b: [DX + R * Math.cos(v), DY + R * Math.sin(v), -12], ra: 2.3, rb: 2.3, col: CREAM });
  }
  const sway = (piv, ax, amp, ph = 0, f = 1, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  // the mane: broad war pennants laid over the near flank, each a red cloth with a gold band and a forked tail that lags
  const ROOT = [[-29, 74, 24], [-11, 68, 27.5], [8, 62, 27.5]], LEAN = [0.22, 0.34, 0.46], LEN = [1, 1.12, 1];
  const mane = ROOT.flatMap(([x, y, z], i) => {
    const n = i + 1, r = LEAN[i], L = LEN[i], col = i === 1 ? DEEP : RED, at = (s, w) => [x + Math.sin(r) * s * L + Math.cos(r) * w, y - Math.cos(r) * s * L + Math.sin(r) * w];
    return [
      { g: 'mane' + n, a: [...at(2, 0), z - 2], b: [...at(20, 0), z], ra: 6, rb: 8, col, k: 0.6 },
      { g: 'tip' + n, a: [...at(23, -3.6), z], b: [...at(41, -7), z + 1], ra: 4.8, rb: 0.6, col, k: 1.2 },
      { g: 'tip' + n, a: [...at(23, 3.6), z], b: [...at(41, 7), z + 1], ra: 4.8, rb: 0.6, col, k: 1.2 },
      { g: 'mane' + n, paint: 1, c: [...at(18, 0), z + 6], r: [9, 2.3, 9], rot: [0, 0, r], col: GOLD },
    ];
  });
  const maneAnim = (amp, tip, clip) => Object.fromEntries(ROOT.flatMap((piv, i) => {
    const n = i + 1, q = [piv[0] + Math.sin(LEAN[i]) * 21, piv[1] - Math.cos(LEAN[i]) * 21, piv[2]];
    return clip ? [['mane' + n, { piv, ax: 'z', amp, d: 0.06 + i * 0.04, up: 'body' }], ['tip' + n, { piv: q, ax: 'z', amp: tip, d: 0.14 + i * 0.04, up: 'mane' + n }]]
      : [['mane' + n, sway(piv, 'z', amp, -0.6 * i, 1, 'body')], ['tip' + n, sway(q, 'z', tip, -0.6 * i - 0.9, 1, 'mane' + n)]];
  }));
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 90, cy: 64, cx: -6.5,
    anim: {
      body: sway([32, 20, 0], 'z', 0.014),
      head: sway([-24, 66, 0], 'z', 0.06, -0.4, 1, 'body'),
      horn: sway([-42, 73, 11], 'x', 0.06, -0.9, 1, 'head'),
      beard: sway([-50, 44, 0], 'z', 0.16, -1.1, 1, 'head'),
      drum: sway([4, 62, 0], 'z', 0.022, -0.3, 1, 'body'),
      skin: sway([4, -310, 22], 'x', 0.003, 0, 2, 'drum'), // far pivot: the drum skins beat in and out like a heart
      flag: sway([22, 108, 6], 'z', 0.12, -0.5, 1, 'drum'),
      flag2: sway([43, 114, 8], 'z', 0.24, -1.5, 1, 'flag'),
      tail: sway([51, 62, 0], 'x', 0.24, -0.4, 1, 'body'),
      ...maneAnim(0.07, 0.16),
    },
    // rears back on its hind legs, then slams hooves and beater horns down on the foe
    atk: {
      body: { piv: [34, 14, 0], ax: 'z', amp: 0.05, wind: 4.8, rebound: 0.3 },
      legF: { piv: [-20, 48, 16], ax: 'z', amp: -0.07, wind: 6, rebound: 0.3, d: 0.01, up: 'body' },
      footF: { piv: [-23, 27, 17], ax: 'z', amp: 0.03, wind: -22, rebound: 0.2, d: 0.03, up: 'legF' },
      head: { piv: [-24, 66, 0], ax: 'z', amp: 0.36, d: 0.04, up: 'body' },
      horn: { piv: [-42, 73, 11], ax: 'z', amp: 1.22, wind: 0.3, d: 0.07, up: 'head' },
      beard: { piv: [-50, 44, 0], ax: 'z', amp: -0.5, d: 0.12, up: 'head' },
      drum: { piv: [4, 62, 0], ax: 'z', amp: 0.09, d: 0.09, up: 'body' },
      skin: { piv: [4, -310, 22], ax: 'x', amp: 0.006, d: 0.1, up: 'drum' },
      flag: { piv: [22, 108, 6], ax: 'z', amp: 0.16, wind: -0.8, d: 0.1, up: 'drum' },
      flag2: { piv: [43, 114, 8], ax: 'z', amp: 0.3, d: 0.16, up: 'flag' },
      tail: { piv: [51, 62, 0], ax: 'z', amp: 0.8, d: 0.12, up: 'body' },
      ...maneAnim(0.34, 0.45, 1),
    },
    // throws its head back and beats its own drum with both horns; skins bulge, every pennant flares
    cast: {
      body: { piv: [34, 14, 0], ax: 'z', amp: -0.05 },
      legF: { piv: [-20, 48, 16], ax: 'z', amp: 0.05, up: 'body' },
      head: { piv: [-24, 66, 0], ax: 'z', amp: -0.34, d: 0.02, up: 'body' },
      horn: { piv: [-42, 73, 11], ax: 'z', amp: -0.68, wind: 0.6, d: 0.04, up: 'head' },
      beard: { piv: [-50, 44, 0], ax: 'z', amp: 0.45, d: 0.12, up: 'head' },
      drum: { piv: [4, 62, 0], ax: 'z', amp: -0.05, d: 0.08, up: 'body' },
      skin: { piv: [4, -310, 22], ax: 'x', amp: 0.008, wind: 0.1, d: 0.08, up: 'drum' },
      flag: { piv: [22, 108, 6], ax: 'z', amp: 0.2, d: 0.1, up: 'drum' },
      flag2: { piv: [43, 114, 8], ax: 'z', amp: 0.3, d: 0.16, up: 'flag' },
      tail: { piv: [51, 62, 0], ax: 'z', amp: 1.0, d: 0.1, up: 'body' },
      ...maneAnim(0.4, 0.4, 1),
    },
    parts: [
    // torso: huge chest, lean loins, compact rump
    { g: 'body', c: [-12, 54, 0], r: [27, 29, 25], col: HIDE, k: 4 },
    { g: 'body', c: [14, 56, 0], r: [32, 20, 20], rot: [0, 0, -0.08], col: HIDE, k: 8 },
    { g: 'body', c: [36, 53, 0], r: [17, 18, 17], col: HIDE, k: 7 },
    // legs
    { g: 'legF', a: [-19, 48, 15], b: [-23, 27, 17], ra: 12, rb: 8, col: DARK, k: 1.5, m: 1 },
    { g: 'footF', a: [-23, 27, 17], b: [-23, 10, 17], ra: 8, rb: 7, col: DARK, k: 2.5, m: 1 },
    { g: 'footF', c: [-25, 5, 17], r: [10, 5.4, 8.8], col: HOOF, k: 1, m: 1 },
    { a: [38, 48, 12], b: [44, 27, 14], ra: 13, rb: 7, col: HIDE, k: 5, m: 1 },
    { a: [44, 27, 14], b: [38, 10, 14], ra: 7, rb: 6, col: DARK, k: 3, m: 1 },
    { c: [36, 5, 14], r: [9, 5.2, 7.8], col: HOOF, k: 1, m: 1 },
    // head: carried low, broad muzzle, dark mop, heavy brow
    { g: 'head', a: [-24, 62, 0], b: [-42, 63, 0], ra: 20, rb: 15, col: DARK, k: 1.5 },
    { g: 'head', c: [-46, 62, 0], r: [14, 16, 14], col: HIDE, k: 3 },
    { g: 'head', a: [-54, 55, 0], b: [-63, 44, 0], ra: 11, rb: 8.6, col: HIDE, k: 4 },
    { g: 'head', c: [-43, 76, 0], r: [13, 8.5, 14], rot: [0, 0, 0.25], col: DARK, k: 1 },
    { g: 'head', a: [-37, 66, 15], b: [-26, 60, 24], ra: 4, rb: 1.4, col: DARK, k: 1, m: 1 },
    { g: 'head', c: [-56, 63, 9.5], r: [3.8, 3, 3], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-62, 64.5, 6], b: [-50, 70, 13], ra: 2.4, rb: 3.6, col: DARK, k: 1, m: 1 },
    { g: 'beard', a: [-49, 45, 0], b: [-43, 22, 0], ra: 9, rb: 1.5, col: DARK, k: 1.5 },
    // beater horns: out, up, padded heads
    { g: 'horn', a: [-42, 73, 11], b: [-46, 80, 27], ra: 7, rb: 5.6, col: BONE, k: 1, m: 1 },
    { g: 'horn', a: [-46, 80, 27], b: [-55, 98, 32], ra: 5.6, rb: 3.6, col: BONE, k: 2, m: 1 },
    { g: 'horn', c: [-58, 107, 32], r: [9, 8, 9], rot: [0, 0, 0.35], col: RED, k: 0.6, m: 1 },
    // the drum hump
    { g: 'drum', c: [DX, DY, 0], r: [28, 28, 20], col: DEEP, k: 1.5 },
    { g: 'drum', c: [DX, DY, 10], r: [28, 28, 13], col: DEEP, k: 2, m: 1 },
    { g: 'drum', c: [DX, DY, 19], r: [31, 31, 4.6], col: HOOF, k: 0.6, m: 1 },
    { g: 'skin', c: [DX, DY, 22], r: [25, 25, 4.8], col: CREAM, k: 0.5, m: 1 },
    ...studs,
    // pennants flying from the drum
    { g: 'flag', a: [20, 106, 6], b: [42, 114, 8], ra: 4, rb: 6.6, col: RED, k: 0.8, m: 1 },
    { g: 'flag2', a: [44, 117, 8], b: [70, 119, 10], ra: 4.4, rb: 0.6, col: RED, k: 1.2, m: 1 },
    { g: 'flag2', a: [45, 111, 8], b: [66, 102, 10], ra: 4.4, rb: 0.6, col: RED, k: 1.2, m: 1 },
    { g: 'flag', paint: 1, c: [40, 113, 0], r: [2.6, 14, 24], rot: [0, 0, 0.3], col: GOLD },
    ...mane,
    // tail
    { g: 'tail', a: [51, 62, 0], b: [60, 42, 0], ra: 3, rb: 2.2, col: HIDE, k: 2 },
    { g: 'tail', a: [60, 40, 0], b: [62, 22, 0], ra: 5, rb: 0.8, col: RED, k: 1 },
    // paint: laces, cloven-hoof crest on the skin, horn bands, muzzle, eyes, anklets
    ...laces,
    { g: 'skin', paint: 1, c: [DX - 6.5, DY - 1, 27], r: [5, 14, 6], rot: [0, 0, -0.22], col: RED },
    { g: 'skin', paint: 1, c: [DX + 6.5, DY - 1, 27], r: [5, 14, 6], rot: [0, 0, 0.22], col: RED },
    { g: 'horn', paint: 1, c: [-54, 96, 32], r: [7, 2.4, 7], rot: [0, 0, 0.4], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-68, 42, 0], r: [9, 11, 12], col: DARK },
    { g: 'head', paint: 1, c: [-70, 47, 4.5], r: [2.4, 1.6, 2], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-57, 62.6, 11.5], r: [2.2, 2.6, 2.4], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-57.6, 62.6, 12], r: [0.9, 2.2, 1.6], col: INK, m: 1 },
    { g: 'footF', paint: 1, c: [-23, 15, 17], r: [12, 2.2, 12], col: GOLD, m: 1 },
    { paint: 1, c: [40, 15, 14], r: [12, 2.2, 12], col: GOLD, m: 1 },
  ] };
})();
