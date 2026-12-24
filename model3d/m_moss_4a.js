// moss_4a 苔芽小象 — the calf of moss_4x: a big-headed little stone mammoth with a stubby curled trunk, tusk nubs,
// a short moss saddle with its first few drips, and one sapling (three leaves, one pink bud) where the adult's tree stands.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Same span/cx/cy as moss_4x.
(function () {
  const STONE = '#a08f72', STONED = '#6e604a', PALE = '#d9cfb2', MOSS = '#3f8c3e', MOSSD = '#2a6430', LEAF = '#6cc248', BARK = '#74492a',
    GOLD = '#ffcf45', IVORY = '#fff1d2', PINK = '#ff98c6', INK = '#10183a';
  // first drips of the moss mantle
  const fringe = [];
  for (let i = 0; i < 4; i++) {
    const x = 3 + i * 7, y = 27 - i * 0.6, z = 14.6 - Math.max(0, i - 1) * 1.6;
    fringe.push({ g: 'body', a: [x, y + 4, z - 1.2], b: [x + 0.4, y - 3.5, z + 0.3], ra: 3.5, rb: 1.9, col: i % 2 ? MOSSD : MOSS, k: 0.6, m: 1 });
  }
  const sway = (piv, ax, amp, ph = 0, f = 1, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  const NECK = [-4, 30, 0], STEM = [16, 38, 0], TRUNK = [-28, 29, 0], TR2 = [-32.5, 21, 0], TAIL = [28, 28, 0], EAR = [-9, 38, 13];
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 82, cy: 64, cx: -6,
    anim: {
      head: sway(NECK, 'z', 0.06),
      ear: sway(EAR, 'y', 0.2, -0.5, 1, 'head'),
      trunk: sway(TRUNK, 'z', 0.14, -0.4, 1, 'head'),
      trunk2: sway(TR2, 'z', 0.3, -0.7, 1, 'trunk'),
      tree: sway(STEM, 'z', 0.1, -0.3),
      tail: sway(TAIL, 'x', 0.45, 0, 2),
    },
    // atk: head-butt with the tusk nubs, front feet pushing off
    atk: {
      body: { piv: [20, 4, 0], ax: 'z', amp: 0.08 },
      legF: { piv: [-2, 18, 8], ax: 'z', amp: -0.22, d: 0.05 },
      head: { piv: NECK, ax: 'z', amp: 0.46, d: 0.04, up: 'body' },
      ear: { piv: EAR, ax: 'y', amp: 0.4, d: 0.11, up: 'head' },
      trunk: { piv: TRUNK, ax: 'z', amp: -0.72, d: 0.07, up: 'head' },
      trunk2: { piv: TR2, ax: 'z', amp: -0.54, d: 0.15, up: 'trunk' },
      tree: { piv: STEM, ax: 'z', amp: 0.4, d: 0.19, up: 'body', rebound: 0.16 },
      tail: { piv: TAIL, ax: 'z', amp: 0.6, d: 0.14, up: 'body' },
    },
    // cast: rears a little, trunk trumpeting forward and up, sapling thrown back
    cast: {
      body: { piv: [20, 4, 0], ax: 'z', amp: -0.2 },
      legF: { piv: [-2, 18, 8], ax: 'z', amp: -0.42, d: 0.04, up: 'body' },
      head: { piv: NECK, ax: 'z', amp: -0.16, d: 0.02, up: 'body' },
      ear: { piv: EAR, ax: 'y', amp: 0.5, d: 0.08, up: 'head' },
      trunk: { piv: TRUNK, ax: 'z', amp: -0.98, d: 0.06, up: 'head' },
      trunk2: { piv: TR2, ax: 'z', amp: 0.5, d: 0.15, up: 'trunk' },
      tree: { piv: STEM, ax: 'z', amp: -0.3, d: 0.17, up: 'body' },
      tail: { piv: TAIL, ax: 'z', amp: 0.6, d: 0.12, up: 'body' },
    },
    parts: [
    // barrel body
    { g: 'body', c: [11, 24, 0], r: [18.5, 13.5, 14], rot: [0, 0, -0.06], col: STONE, k: 4 },
    // legs: short, stout, round feet
    { g: 'legF', a: [-2, 18, 8], b: [-3, 5, 8.6], ra: 7, rb: 6, col: STONE, k: 3, m: 1 },
    { g: 'legF', c: [-3.4, 3, 8.6], r: [6.8, 3.2, 6.4], col: STONED, k: 1.6, m: 1 },
    { g: 'legH', a: [21, 18, 8], b: [21.5, 5, 8.4], ra: 7.4, rb: 6, col: STONE, k: 3, m: 1 },
    { g: 'legH', c: [21, 3, 8.4], r: [6.8, 3.2, 6.4], col: STONED, k: 1.6, m: 1 },
    { g: 'legF', paint: 1, c: [-9.4, 2.2, 11.6], r: [2, 1.9, 2], col: IVORY, m: 1 },
    { g: 'legF', paint: 1, c: [-10, 2.2, 6.6], r: [2, 1.9, 2], col: IVORY, m: 1 },
    { g: 'legH', paint: 1, c: [15, 2.2, 11.6], r: [2, 1.9, 2], col: IVORY, m: 1 },
    // moss saddle, drips
    { g: 'body', c: [11, 31, 0], r: [19, 8.6, 15.4], rot: [0, 0, -0.08], col: MOSS, k: 0.6 },
    ...fringe,
    // tail with one leaf
    { g: 'tail', a: [28, 28, 0], b: [35, 22, 0], ra: 2.2, rb: 1.5, col: STONE, k: 1.5 },
    { g: 'tail', c: [37.5, 18.5, 0], r: [2.6, 5, 1.6], rot: [0, 0, 0.5], col: LEAF, k: 0.8 },
    // big head: skull, forehead dome, cheek
    { g: 'head', c: [-15, 33, 0], r: [15.5, 14, 15], col: STONE, k: 2 },
    { g: 'head', c: [-14, 41, 0], r: [12, 10, 12], col: STONE, k: 6 },
    // stubby trunk with a cocky upward curl
    { g: 'trunk', a: [-27, 30, 0], b: [-32.5, 21, 0], ra: 6.4, rb: 4.8, col: STONE, k: 4 },
    { g: 'trunk2', a: [-32.5, 21, 0], b: [-38.5, 18.5, 0], ra: 4.8, rb: 3.9, col: STONE, k: 2 },
    { g: 'trunk2', a: [-38.5, 18.5, 0], b: [-42.5, 23, 0], ra: 3.9, rb: 3.3, col: STONE, k: 1.6 },
    // tusk nubs
    { g: 'head', a: [-23.5, 25.5, 11.5], b: [-29.5, 21.5, 13.4], ra: 2.9, rb: 2.5, col: IVORY, k: 0.3, m: 1 },
    { g: 'head', a: [-29.5, 21.5, 13.4], b: [-35.5, 24.5, 14], ra: 2.5, rb: 1, col: IVORY, k: 1.5, m: 1 },
    // small round ears
    { g: 'ear', c: [-5, 36, 16], r: [6, 7, 2.2], rot: [0, -0.5, 0.15], col: STONE, k: 0.5, m: 1 },
    { g: 'ear', paint: 1, c: [-6.5, 35, 18.4], r: [3.4, 4.2, 2], rot: [0, -0.5, 0.15], col: STONED, m: 1 },
    // moss cap
    { g: 'head', c: [-12, 49.4, 0], r: [10.5, 4.2, 10], rot: [0, 0, 0.1], col: MOSS, k: 0.6 },
    { g: 'head', a: [-18, 51, 2], b: [-27.5, 48.6, 4], ra: 3.6, rb: 1.2, col: MOSS, k: 0.8 },
    { g: 'body', c: [-1, 36, 0], r: [5, 8, 13.5], rot: [0, 0, 0.45], col: MOSSD, k: 0.6 },
    // eyes, light brow
    { g: 'head', c: [-25, 35.6, 9.8], r: [4.9, 5.3, 3.4], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-29.5, 42.2, 9], b: [-22, 43.4, 11.6], ra: 1.1, rb: 1.6, col: STONED, k: 0.8, m: 1 },
    { g: 'head', paint: 1, c: [-28, 35.4, 11.8], r: [3.7, 4.3, 3.4], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-28.7, 35.4, 12.2], r: [2.2, 3.2, 3], col: INK, m: 1 },
    // the sapling: stem, three leaves, one bud
    { g: 'tree', a: [16, 37, 0], b: [15, 46, 0], ra: 3, rb: 2.1, col: BARK, k: 2 },
    { g: 'tree', a: [15, 46, 0], b: [16, 51, 0], ra: 2.1, rb: 1.6, col: BARK, k: 1.5 },
    { g: 'tree', c: [5.5, 54, 4], r: [10, 3.2, 5.6], rot: [0.35, 0, -0.4], col: LEAF, k: 0.6 },
    { g: 'tree', c: [26, 54, -2], r: [10, 3.2, 5.6], rot: [0.35, 0, 0.45], col: LEAF, k: 0.6 },
    { g: 'tree', a: [16, 42, 1], b: [22, 44.2, 4], ra: 1.2, rb: 0.9, col: BARK, k: 1 },
    { g: 'tree', c: [26, 45.6, 5.5], r: [5, 2, 3.4], rot: [0.35, 0, 0.3], col: LEAF, k: 0.6 },
    { g: 'tree', c: [16, 57.3, 0], r: [4, 5.2, 4], col: PINK, k: 0.5 },
    ],
  };
})();
