// moss_4x 翠原古树灵 — guardian of 翠原星: an ancient stone mammoth under a shaggy moss mantle, with a flowering tree
// growing from its hump. Three signature features: the tree, the moss mantle with its even drip-fringe, and long
// ivory tusks that sweep forward and up. Small gold eyes under a heavy stone brow.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const STONE = '#a08f72', STONED = '#6e604a', PALE = '#d9cfb2', MOSS = '#3f8c3e', MOSSD = '#2a6430', LEAF = '#6cc248', BARK = '#74492a',
    GOLD = '#ffcf45', IVORY = '#fff1d2', PINK = '#ff98c6', INK = '#10183a';
  // drip-fringe along the hem of the mantle: evenly spaced hanging tongues on the near flank (mirrored)
  const fringe = [];
  for (let i = 0; i < 6; i++) {
    const x = -22 + i * 11, y = 60 - i * 0.9, z = 22.5 - Math.max(0, i - 3) * 2.2;
    fringe.push({ g: 'body', a: [x, y + 6, z - 1.5], b: [x + 0.8, y - 7, z + 0.6], ra: 4.6, rb: 2.2, col: i % 2 ? MOSSD : MOSS, k: 0.6, m: 1 });
  }
  // idle motion: turn about piv; bias cancels the phase lag so that PHASE=0 is exactly the still pose
  const sway = (piv, ax, amp, ph = 0, f = 1, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 82, cy: 64, cx: -6,
    anim: {
      trunk: sway([-46, 70, 0], 'z', 0.08),
      trunk2: sway([-55, 50, 0], 'z', 0.14, -0.2, 1, 'trunk'),
      trunk3: sway([-61, 16, 0], 'z', 0.26, -0.2, 1, 'trunk2'),
      tail: sway([44, 60, 0], 'x', 0.35),
      tree: sway([12, 78, 0], 'z', 0.07),
      beard: sway([-36, 60, 7], 'z', 0.18, -0.5),
    },
    // one-shot clips: atk = physical strike, cast = ranged / special pose (forward/down is +z turn)
    atk: {
      body: { piv: [10, -110, 0], ax: 'z', amp: 0.05 },
      legF: { piv: [-22, 8, 15], ax: 'z', amp: 0.17 },
      legH: { piv: [31, 8, 14], ax: 'z', amp: 0.17 },
      head: { piv: [-20, 70, 0], ax: 'z', amp: 0.36, d: 0.04, up: 'body' },
      trunk: { piv: [-46, 70, 0], ax: 'z', amp: -0.52, d: 0.06, up: 'head' },
      trunk2: { piv: [-55, 50, 0], ax: 'z', amp: -0.25, d: 0.11, up: 'trunk' },
      trunk3: { piv: [-61, 16, 0], ax: 'z', amp: -0.4, d: 0.16, up: 'trunk2' },
      beard: { piv: [-36, 60, 7], ax: 'z', amp: -0.4, d: 0.19, up: 'head' },
      tree: { piv: [12, 78, 0], ax: 'z', amp: 0.22, d: 0.17, up: 'body' },
      tail: { piv: [44, 60, 0], ax: 'x', amp: 0.8, d: 0.13, up: 'body' },
    },
    cast: {
      body: { piv: [31, 8, 0], ax: 'z', amp: -0.16 },
      legH: { piv: [31, 8, 14], ax: 'z', amp: -0.16 },
      legF: { piv: [-20, 50, 14], ax: 'z', amp: -0.35, d: 0.02, up: 'body' },
      footF: { piv: [-22, 8, 15], ax: 'z', amp: 0.25, d: 0.08, up: 'legF' },
      head: { piv: [-20, 70, 0], ax: 'z', amp: -0.18, d: 0.02, up: 'body' },
      trunk: { piv: [-46, 70, 0], ax: 'z', amp: -0.9, d: 0.05, up: 'head' },
      trunk2: { piv: [-55, 50, 0], ax: 'z', amp: -0.7, d: 0.11, up: 'trunk' },
      trunk3: { piv: [-61, 16, 0], ax: 'z', amp: -0.5, d: 0.18, up: 'trunk2' },
      beard: { piv: [-36, 60, 7], ax: 'z', amp: 0.3, d: 0.14, up: 'head' },
      tree: { piv: [12, 78, 0], ax: 'z', amp: 0.14, d: 0.16, up: 'body' },
      tail: { piv: [44, 60, 0], ax: 'z', amp: 0.6, d: 0.12, up: 'body' },
    },
    parts: [
    // torso, shoulder hump, head, forehead dome
    { g: 'body', c: [10, 56, 0], r: [36, 24, 23], rot: [0, 0, -0.1], col: STONE, k: 4 },
    { g: 'body', c: [-12, 70, 0], r: [22, 20, 21], col: STONE, k: 8 },
    { g: 'head', c: [-36, 74, 0], r: [15, 16, 14], col: STONE, k: 6 },
    { g: 'head', c: [-34, 86, 0], r: [12, 10, 11.5], col: STONE, k: 6 },
    // trunk, curling forward at the tip
    { g: 'trunk', a: [-47, 70, 0], b: [-55, 50, 0], ra: 9, rb: 7, col: STONE, k: 4 },
    { g: 'trunk2', a: [-55, 50, 0], b: [-57, 30, 0], ra: 7, rb: 5.6, col: STONE, k: 3 },
    { g: 'trunk2', a: [-57, 30, 0], b: [-61, 16, 0], ra: 5.6, rb: 4.4, col: STONE, k: 2.5 },
    { g: 'trunk3', a: [-61, 16, 0], b: [-69, 11, 0], ra: 4.4, rb: 3.6, col: STONE, k: 2 },
    { g: 'trunk3', a: [-69, 11, 0], b: [-74, 17, 0], ra: 3.6, rb: 2.8, col: STONE, k: 1.6 },
    // legs: thick thigh tapering to a pillar, broad round foot
    { g: 'legF', a: [-20, 50, 14], b: [-21, 26, 15], ra: 11.5, rb: 9, col: STONE, k: 5, m: 1 },
    { g: 'legF', a: [-21, 26, 15], b: [-22, 8, 15], ra: 9, rb: 8.6, col: STONE, k: 3, m: 1 },
    { g: 'footF', c: [-22.5, 4.5, 15], r: [10, 4.8, 9.4], col: STONED, k: 2.5, m: 1 },
    { g: 'legH', a: [30, 50, 13], b: [32, 26, 14], ra: 12, rb: 9, col: STONE, k: 5, m: 1 },
    { g: 'legH', a: [32, 26, 14], b: [31, 8, 14], ra: 9, rb: 8.6, col: STONE, k: 3, m: 1 },
    { c: [31, 4.5, 14], r: [10, 4.8, 9.4], col: STONED, k: 2.5, m: 1 },
    // tusks: long, sweeping out and up
    { g: 'head', a: [-46, 62, 8], b: [-56, 50, 12], ra: 4.8, rb: 4.4, col: IVORY, k: 1.2, m: 1 },
    { g: 'head', a: [-56, 50, 12], b: [-67, 43, 15], ra: 4.4, rb: 3.8, col: IVORY, k: 2.5, m: 1 },
    { g: 'head', a: [-67, 43, 15], b: [-79, 43, 16], ra: 3.8, rb: 3, col: IVORY, k: 2.5, m: 1 },
    { g: 'head', a: [-79, 43, 16], b: [-87, 51, 15], ra: 3, rb: 2, col: IVORY, k: 2.5, m: 1 },
    { g: 'head', a: [-87, 51, 15], b: [-89, 60, 13], ra: 2, rb: 0.5, col: IVORY, k: 2, m: 1 },
    // eyes, heavy brow
    { g: 'head', c: [-44, 81, 10], r: [4.4, 3.1, 2.7], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-51, 83.4, 10.2], b: [-36, 88, 12.4], ra: 2.4, rb: 3.6, col: STONED, k: 1.4, m: 1 },
    // moss mantle over the back and head, drip-fringe, beard
    { g: 'body', c: [6, 72, 0], r: [40, 14.5, 25.5], rot: [0, 0, -0.1], col: MOSS, k: 0.6 },
    { g: 'head', c: [-32, 96.5, 0], r: [11, 4.5, 10.5], rot: [0, 0, 0.2], col: MOSS, k: 0.6 },
    { g: 'body', c: [-21, 84, 0], r: [8, 11, 20], rot: [0, 0, 0.55], col: MOSSD, k: 0.6 },
    ...fringe,
    { g: 'beard', a: [-36, 60, 7], b: [-37, 44, 6], ra: 4.4, rb: 2, col: MOSSD, k: 1, m: 1 },
    // tail with a leaf tuft
    { g: 'tail', a: [44, 60, 0], b: [52, 44, 0], ra: 3.4, rb: 2.2, col: STONE, k: 2 },
    { g: 'tail', c: [53, 38, 0], r: [4, 8, 2], rot: [0, 0, 0.2], col: LEAF, k: 1.5 },
    // the tree: trunk, branches, canopy
    { g: 'tree', a: [12, 80, 0], b: [16, 98, 0], ra: 7.5, rb: 5.6, col: BARK, k: 3 },
    { g: 'tree', a: [16, 98, 0], b: [10, 110, 0], ra: 5.6, rb: 4.4, col: BARK, k: 2.5 },
    { g: 'tree', a: [12, 106, 0], b: [-10, 113, 4], ra: 3.2, rb: 2, col: BARK, k: 2 },
    { g: 'tree', a: [14, 104, 0], b: [34, 110, -4], ra: 3.2, rb: 2, col: BARK, k: 2 },
    { g: 'tree', c: [8, 119, 0], r: [23, 9.5, 21], col: LEAF, k: 4 },
    { g: 'tree', c: [-14, 115, 4], r: [13, 7, 12], col: LEAF, k: 4 },
    { g: 'tree', c: [32, 114, -2], r: [14, 7, 13], col: LEAF, k: 4 },
    { g: 'tree', c: [10, 126, -2], r: [12, 6, 11], col: LEAF, k: 4 },
    // paint: pale underside, crisp front edge of the mantle, iris, pupil, toenails, gold tusk bands, blossoms on the canopy
    { g: 'body', paint: 1, c: [6, 32, 0], r: [34, 6, 22], col: PALE },
    { g: 'body', paint: 1, c: [-12, 80, 0], r: [16, 18, 30], col: MOSS },
    { g: 'head', paint: 1, c: [-45.2, 80.9, 12.4], r: [2.6, 2.6, 1.8], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-45.6, 80.9, 13.1], r: [0.8, 2.2, 1.4], col: INK, m: 1 },
    { g: 'footF', paint: 1, c: [-31.5, 3, 20], r: [2.6, 2.4, 2.6], col: IVORY, m: 1 },
    { g: 'footF', paint: 1, c: [-33, 3, 13], r: [2.6, 2.4, 2.6], col: IVORY, m: 1 },
    { paint: 1, c: [22, 3, 20], r: [2.6, 2.4, 2.6], col: IVORY, m: 1 },
    { g: 'head', paint: 1, c: [-67, 43, 15], r: [1.8, 5, 5], rot: [0, 0, 0.05], col: GOLD, m: 1 },
    { g: 'tree', paint: 1, c: [-6, 121, 14], r: [3, 3, 3], col: PINK },
    { g: 'tree', paint: 1, c: [14, 126, 9], r: [3, 3, 3], col: PINK },
    { g: 'tree', paint: 1, c: [26, 118, 13], r: [3, 3, 3], col: '#ffffff' },
    { g: 'tree', paint: 1, c: [-20, 116, 12], r: [3, 3, 3], col: '#ffffff' },
    { g: 'tree', paint: 1, c: [40, 114, 9], r: [3, 3, 3], col: PINK },
    { g: 'tree', paint: 1, c: [2, 117, 18], r: [3, 3, 3], col: PINK },
  ] };
})();
