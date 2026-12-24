// moss_1c 森冠巨灵 — the leaf-beetle as a titan: a vast domed leaf shell whose top has become a mossy forest floor
// with three trees (a golden bird nests in the big one); the vine horns have hardened into a branching bark horn
// and a hooked head horn; thick legs ending in root-like feet with fresh grass where they stand.
// Lime veins kept on the shell flanks from stages a and b.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#3fae4a', DARK = '#1f5e33', BELLY = '#e4f5c0', LEAF = '#c6ff5c', MOSS = '#86cf52', CAN = '#2f9a46', BARK = '#7c5434', GOLD = '#ffd23a', ORANGE = '#ff9a3a', INK = '#10183a';
  const chain = (g, pts, r0, r1, col) => pts.slice(0, -1).map((p, i) => ({ g, a: p, b: pts[i + 1], ra: r0 + (r1 - r0) * i / (pts.length - 1), rb: r0 + (r1 - r0) * (i + 1) / (pts.length - 1), col, k: 1.2 }));
  // idle motion: turn about piv; bias cancels the phase lag so that PHASE=0 is exactly the still pose
  const sway = (piv, ax, amp, ph = 0, f = 1, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  globalThis.MODEL = { pad: 2, yaw: 0.62, pitch: 0.14, span: 68, cy: 60, cx: -4,
    anim: {
      head: sway([-30, 49, 0], 'z', 0.08),
      horn: sway([-22, 64, 0], 'z', 0.06, -0.3),
      tree: sway([10, 70, 0], 'z', 0.09),
      sapA: sway([-12, 70, 8], 'z', 0.14, -0.5),
      sapB: sway([34, 66, -8], 'z', 0.16, 0.5),
      bird: sway([-3, 96.5, 12], 'z', 0.25, 0.8, 2, 'tree'),
    },
    // one-shot clips: atk = physical strike, cast = ranged / special pose (forward/down is +z turn)
    atk: {
      body: { piv: [14, -50, 0], ax: 'z', amp: 0.1 },
      head: { piv: [-30, 49, 0], ax: 'z', amp: 0.38, d: 0.02, up: 'body' },
      horn: { piv: [-22, 64, 0], ax: 'z', amp: 0.42, d: 0.05, up: 'body' },
      tree: { piv: [10, 70, 0], ax: 'z', amp: 0.24, d: 0.12, up: 'body' },
      sapA: { piv: [-12, 70, 8], ax: 'z', amp: 0.4, d: 0.16, up: 'body' },
      sapB: { piv: [34, 66, -8], ax: 'z', amp: 0.4, d: 0.22, up: 'body' },
      bird: { piv: [-3, 96.5, 12], ax: 'z', amp: -0.4, d: 0.24, up: 'tree' },
      legF: { piv: [-28, 40, 14], ax: 'z', amp: -0.492, up: 'body' },
      shinF: { piv: [-40, 34, 24], ax: 'z', amp: 0.719, up: 'legF' },
      footF: { piv: [-46, 3, 27], ax: 'z', amp: -0.327, up: 'shinF' },
      legM: { piv: [0, 34, 18], ax: 'z', amp: 0.416, up: 'body' },
      shinM: { piv: [2, 30, 30], ax: 'z', amp: -0.272, up: 'legM' },
      footM: { piv: [0, 3, 33], ax: 'z', amp: -0.244, up: 'shinM' },
      legH: { piv: [26, 34, 18], ax: 'z', amp: -0.555, up: 'body' },
      shinH: { piv: [36, 30, 29], ax: 'z', amp: 0.852, up: 'legH' },
      footH: { piv: [43, 3, 31], ax: 'z', amp: -0.397, up: 'shinH' },
    },
    cast: {
      body: { piv: [8, 26, 0], ax: 'z', amp: -0.2 },
      head: { piv: [-30, 49, 0], ax: 'z', amp: -0.25, d: 0.04, up: 'body' },
      horn: { piv: [-22, 64, 0], ax: 'z', amp: -0.15, d: 0.06, up: 'body' },
      tree: { piv: [10, 70, 0], ax: 'z', amp: 0.28, d: 0.09, up: 'body' },
      sapA: { piv: [-12, 70, 8], ax: 'z', amp: 0.42, d: 0.14, up: 'body' },
      sapB: { piv: [34, 66, -8], ax: 'z', amp: 0.45, d: 0.18, up: 'body' },
      bird: { piv: [-3, 96.5, 12], ax: 'z', amp: -0.3, d: 0.22, up: 'tree' },
      legF: { piv: [-28, 40, 14], ax: 'z', amp: 0.7, up: 'body' },
      shinF: { piv: [-40, 34, 24], ax: 'z', amp: -0.98, up: 'legF' },
      footF: { piv: [-46, 3, 27], ax: 'z', amp: 0.288, up: 'shinF' },
      legM: { piv: [0, 34, 18], ax: 'z', amp: -0.305, up: 'body' },
      shinM: { piv: [2, 30, 30], ax: 'z', amp: 0.522, up: 'legM' },
      footM: { piv: [0, 3, 33], ax: 'z', amp: -0.017, up: 'shinM' },
      legH: { piv: [26, 34, 18], ax: 'z', amp: 0.594, up: 'body' },
      shinH: { piv: [36, 30, 29], ax: 'z', amp: -0.472, up: 'legH' },
      footH: { piv: [43, 3, 31], ax: 'z', amp: 0.078, up: 'shinH' },
    },
    parts: [
    // shell, leaf tip, thorax, head
    { g: 'body', c: [12, 50, 0], r: [38, 25, 30], rot: [0, 0, -0.05], col: MAIN, k: 2 },
    { g: 'body', a: [42, 44, 0], b: [63, 36, 0], ra: 14, rb: 1.2, col: MAIN, k: 5 },
    { g: 'body', c: [-26, 52, 0], r: [16, 15, 20], rot: [0, 0, -0.2], col: DARK, k: 2 },
    { g: 'head', c: [-44, 46, 0], r: [12, 11, 13], col: DARK, k: 3 },
    // moss cap: the forest floor on top of the shell
    { g: 'body', c: [12, 57.5, 0], r: [35, 18.5, 27.5], rot: [0, 0, -0.05], col: MOSS, k: 1.2 },
    // branching bark horn from the thorax (curling down at the tip), hooked head horn
    ...chain('horn', [[-22, 64, 0], [-38, 80, 0], [-56, 88, 0], [-68, 84, 0], [-72, 74, 0]], 6, 0.6, BARK),
    { g: 'horn', a: [-38, 80, 0], b: [-35, 97, 0], ra: 3, rb: 0.6, col: BARK, k: 1 },
    { g: 'horn', c: [-31, 100, 3], r: [6.5, 2.4, 1.2], rot: [0.3, 0, 0.55], col: LEAF, k: 0.9 },
    { g: 'horn', c: [-41, 99, -2], r: [5.5, 2.2, 1.2], rot: [-0.3, 0, -0.5], col: LEAF, k: 0.9 },
    ...chain('head', [[-52, 47, 0], [-64, 51, 0], [-70, 60, 0]], 4.2, 0.8, BARK),
    // forest on the shell: big tree with nest and golden bird, a sapling in front, one behind
    { g: 'tree', a: [10, 72, 0], b: [12, 92, 0], ra: 3.6, rb: 2.6, col: BARK, k: 1.5 },
    { g: 'tree', c: [4, 98, 2], r: [13, 9.5, 12], col: CAN, k: 2 },
    { g: 'tree', c: [20, 100, -2], r: [12, 9, 11], col: CAN, k: 2 },
    { g: 'tree', c: [11, 108, 0], r: [9.5, 7.5, 9], col: CAN, k: 2 },
    { g: 'sapA', a: [-12, 70, 8], b: [-12, 84, 8], ra: 2.4, rb: 1.8, col: BARK, k: 1.5 },
    { g: 'sapA', c: [-12, 89, 8], r: [8.5, 7, 8.5], col: CAN, k: 2 },
    { g: 'sapB', a: [34, 66, -8], b: [35, 76, -8], ra: 2.4, rb: 1.8, col: BARK, k: 1.5 },
    { g: 'sapB', c: [36, 81, -8], r: [8, 6.5, 8], col: CAN, k: 2 },
    { g: 'tree', c: [-4, 95, 12], r: [5, 2.2, 4.5], col: BARK, k: 1 },
    { g: 'bird', c: [-4, 98.5, 12], r: [3.6, 3, 3], col: GOLD, k: 1 },
    { g: 'bird', c: [-7, 101.5, 12], r: [2.2, 2, 2], col: GOLD, k: 1 },
    { g: 'bird', a: [-9, 101.5, 12], b: [-12.5, 101, 12], ra: 0.9, rb: 0.2, col: ORANGE, k: 0.5 },
    // eye with a bark brow plate
    { g: 'head', c: [-50, 50, 8.6], r: [3.8, 2.6, 2.4], col: '#ffffff', k: 0.6, gloss: 1 },
    { g: 'head', a: [-55, 53, 9.6], b: [-43, 56, 10.6], ra: 1.7, rb: 2.7, col: BARK, k: 1.2, m: 1 },
    // legs: femur, tibia, root-like foot
    { g: 'legF', a: [-28, 40, 14], b: [-40, 34, 24], ra: 5.6, rb: 4.4, col: DARK, k: 1.5, m: 1 },
    { g: 'shinF', a: [-40, 34, 24], b: [-46, 3, 27], ra: 4.4, rb: 3, col: DARK, k: 1, m: 1 },
    { g: 'footF', a: [-46, 3, 27], b: [-53, 1.2, 29], ra: 2.8, rb: 1, col: BARK, k: 1, m: 1 },
    { g: 'legM', a: [0, 34, 18], b: [2, 30, 30], ra: 5.6, rb: 4.4, col: DARK, k: 1.5, m: 1 },
    { g: 'shinM', a: [2, 30, 30], b: [0, 3, 33], ra: 4.4, rb: 3, col: DARK, k: 1, m: 1 },
    { g: 'footM', a: [0, 3, 33], b: [-6, 1.2, 36], ra: 2.8, rb: 1, col: BARK, k: 1, m: 1 },
    { g: 'legH', a: [26, 34, 18], b: [36, 30, 29], ra: 5.6, rb: 4.4, col: DARK, k: 1.5, m: 1 },
    { g: 'shinH', a: [36, 30, 29], b: [43, 3, 31], ra: 4.4, rb: 3, col: DARK, k: 1, m: 1 },
    { g: 'footH', a: [43, 3, 31], b: [37, 1.2, 34], ra: 2.8, rb: 1, col: BARK, k: 1, m: 1 },
    // fresh grass at the near feet
    { a: [-44, 0, 32], b: [-42, 8, 36], ra: 1.5, rb: 0.2, col: CAN, k: 0.5 },
    { a: [-2, 0, 37], b: [-5, 7, 40], ra: 1.5, rb: 0.2, col: MOSS, k: 0.5 },
    { a: [4, 0, 36], b: [7, 7.5, 39], ra: 1.5, rb: 0.2, col: CAN, k: 0.5 },
    // paint: pale underside, mossy shell top, lime veins on the flanks, eye decals, bird eye
    { g: 'body', paint: 1, c: [10, 25.5, 0], r: [40, 4, 28], col: BELLY },
    { g: 'body', paint: 1, c: [0, 60, 0], r: [1.4, 18, 34], rot: [0, 0, -0.6], col: LEAF },
    { g: 'body', paint: 1, c: [16, 58, 0], r: [1.4, 18, 34], rot: [0, 0, -0.65], col: LEAF },
    { g: 'body', paint: 1, c: [32, 54, 0], r: [1.4, 16, 30], rot: [0, 0, -0.7], col: LEAF },
    { g: 'head', paint: 1, c: [-50, 50, -9.2], r: [3.8, 2.6, 2.4], col: '#ffffff' },
    { g: 'head', paint: 1, c: [-51.2, 49.8, 10.4], r: [2.4, 2.2, 1.5], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-51.6, 49.8, 11], r: [0.8, 1.9, 1.2], col: INK, m: 1 },
    { g: 'bird', paint: 1, c: [-8, 101.8, 13.6], r: [0.6, 0.6, 0.8], col: INK },
  ] };
})();
