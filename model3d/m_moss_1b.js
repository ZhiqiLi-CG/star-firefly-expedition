// moss_1b 蔓团兽 — the leaf-beetle grown up: longer leaf shell held high at the front, the sprout has become two
// vine horns (a long one arching from the thorax, a short one rising from the head) that close like pincers to
// hold on to companions; longer, sturdier legs. Lime midrib and veins kept from stage a.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#3fae4a', DARK = '#1f5e33', BELLY = '#e4f5c0', LEAF = '#c6ff5c', LEAF2 = '#8fd84e', GOLD = '#ffd23a', INK = '#10183a';
  const vine = (gs, pts, r0, r1) => pts.slice(0, -1).map((p, i) => ({ g: gs[i], a: p, b: pts[i + 1], ra: r0 + (r1 - r0) * i / (pts.length - 1), rb: r0 + (r1 - r0) * (i + 1) / (pts.length - 1), col: LEAF2, k: 1.2 }));
  // idle motion: turn about piv; bias cancels the phase lag so that PHASE=0 is exactly the still pose
  const sway = (piv, ax, amp, ph = 0, f = 1, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 68, cy: 60, cx: -10,
    anim: {
      head: sway([-13, 41, 0], 'z', 0.08),
      pincer: sway([-31, 45, 0], 'z', -0.13, 0, 1, 'head'),
      horn: sway([-8, 48, 0], 'z', 0.06),
      hornTip: sway([-33, 74, 0], 'z', 0.14, -0.3, 1, 'horn'),
      leafA: sway([-17.5, 68, 1], 'z', 0.2, -0.5, 1, 'horn'),
      leafB: sway([-37, 76, 0], 'z', -0.24, -0.5, 1, 'hornTip'),
    },
    // one-shot clips: atk = physical strike, cast = ranged / special pose (forward/down is +z turn)
    atk: {
      body: { piv: [10, -60, 0], ax: 'z', amp: 0.1 },
      head: { piv: [-13, 41, 0], ax: 'z', amp: 0.36, d: 0.02, up: 'body' },
      pincer: { piv: [-31, 45, 0], ax: 'z', amp: -0.25, d: 0.03, up: 'head' },
      horn: { piv: [-8, 48, 0], ax: 'z', amp: 0.42, d: 0.02, up: 'body' },
      hornTip: { piv: [-33, 74, 0], ax: 'z', amp: 0.22, d: 0.04, up: 'horn' },
      leafA: { piv: [-17.5, 68, 1], ax: 'z', amp: -0.5, d: 0.06, up: 'horn' },
      leafB: { piv: [-37, 76, 0], ax: 'z', amp: -0.4, d: 0.06, up: 'hornTip' },
      legF: { piv: [-14, 30, 9], ax: 'z', amp: -0.47, up: 'body' },
      shinF: { piv: [-22, 27, 17], ax: 'z', amp: 0.775, up: 'legF' },
      footF: { piv: [-27, 4, 19], ax: 'z', amp: -0.405, up: 'shinF' },
      legM: { piv: [4, 22, 12], ax: 'z', amp: -0.152, up: 'body' },
      shinM: { piv: [6, 23, 19], ax: 'z', amp: 0.481, up: 'legM' },
      footM: { piv: [5, 4, 21], ax: 'z', amp: -0.43, up: 'shinM' },
      legH: { piv: [25, 20, 12], ax: 'z', amp: -0.808, up: 'body' },
      shinH: { piv: [32, 21, 18], ax: 'z', amp: 1.208, up: 'legH' },
      footH: { piv: [38, 4, 20], ax: 'z', amp: -0.5, up: 'shinH' },
    },
    cast: {
      body: { piv: [10, 12, 0], ax: 'z', amp: -0.24 },
      head: { piv: [-13, 41, 0], ax: 'z', amp: -0.1, d: 0.02, up: 'body' },
      pincer: { piv: [-31, 45, 0], ax: 'z', amp: 0.45, d: 0.03, up: 'head' },
      horn: { piv: [-8, 48, 0], ax: 'z', amp: -0.35, d: 0.02, up: 'body' },
      hornTip: { piv: [-33, 74, 0], ax: 'z', amp: -0.45, d: 0.04, up: 'horn' },
      leafA: { piv: [-17.5, 68, 1], ax: 'z', amp: -0.5, d: 0.05, up: 'horn' },
      leafB: { piv: [-37, 76, 0], ax: 'z', amp: 0.5, d: 0.05, up: 'hornTip' },
      legF: { piv: [-14, 30, 9], ax: 'z', amp: 0.66, up: 'body' },
      shinF: { piv: [-22, 27, 17], ax: 'z', amp: -1.16, up: 'legF' },
      footF: { piv: [-27, 4, 19], ax: 'z', amp: 0.444, up: 'shinF' },
      legM: { piv: [4, 22, 12], ax: 'z', amp: -0.413, up: 'body' },
      shinM: { piv: [6, 23, 19], ax: 'z', amp: 0.505, up: 'legM' },
      footM: { piv: [5, 4, 21], ax: 'z', amp: 0.148, up: 'shinM' },
      legH: { piv: [25, 20, 12], ax: 'z', amp: 0.802, up: 'body' },
      shinH: { piv: [32, 21, 18], ax: 'z', amp: -0.562, up: 'legH' },
      footH: { piv: [38, 4, 20], ax: 'z', amp: 0.001, up: 'shinH' },
    },
    parts: [
    // leaf shell, pointed leaf tip, thorax shield, head
    { g: 'body', c: [16, 28, 0], r: [29, 16, 20], rot: [0, 0, -0.2], col: MAIN, k: 2 },
    { g: 'body', a: [36, 21, 0], b: [53, 13, 0], ra: 10, rb: 0.8, col: MAIN, k: 4 },
    { g: 'body', c: [-10, 38, 0], r: [12, 11.5, 14], rot: [0, 0, -0.3], col: DARK, k: 2 },
    { g: 'head', c: [-24, 44, 0], r: [9.5, 9, 10.5], col: DARK, k: 3 },
    // vine horns: long arch from the thorax curling down, short one from the head curling up
    ...vine(['horn', 'horn', 'hornTip', 'hornTip'], [[-8, 48, 0], [-18, 65, 0], [-33, 74, 0], [-48, 72, 0], [-55, 61, 0]], 4.2, 0.7),
    ...vine(['pincer', 'pincer'], [[-31, 45, 0], [-41, 47.5, 0], [-49, 54, 0]], 3, 0.8),
    { g: 'leafA', c: [-22, 73, 3], r: [7, 2.6, 1.2], rot: [0.3, 0, 0.6], col: LEAF, k: 1 },
    { g: 'leafB', c: [-41, 78.5, -2], r: [6, 2.4, 1.2], rot: [-0.3, 0, -0.35], col: LEAF, k: 1 },
    // eye (near eyeball; far eye is a flush decal)
    { g: 'head', c: [-28.5, 48.5, 6], r: [3.4, 2.9, 2.3], col: '#ffffff', k: 0.6, gloss: 1 },
    // legs (short femur to a knee under the shell rim, thin tibia down, short tarsus foot): front, middle, hind
    { g: 'legF', a: [-14, 30, 9], b: [-22, 27, 17], ra: 3.2, rb: 2.5, col: DARK, k: 1.5, m: 1 },
    { g: 'shinF', a: [-22, 27, 17], b: [-27, 4, 19], ra: 2.4, rb: 1.5, col: DARK, k: 1, m: 1 },
    { g: 'footF', a: [-27, 4, 19], b: [-32, 1.4, 19], ra: 1.5, rb: 1, col: DARK, k: 0.8, m: 1 },
    { g: 'legM', a: [4, 22, 12], b: [6, 23, 19], ra: 3.2, rb: 2.5, col: DARK, k: 1.5, m: 1 },
    { g: 'shinM', a: [6, 23, 19], b: [5, 4, 21], ra: 2.4, rb: 1.5, col: DARK, k: 1, m: 1 },
    { g: 'footM', a: [5, 4, 21], b: [1, 1.4, 21], ra: 1.5, rb: 1, col: DARK, k: 0.8, m: 1 },
    { g: 'legH', a: [25, 20, 12], b: [32, 21, 18], ra: 3.2, rb: 2.5, col: DARK, k: 1.5, m: 1 },
    { g: 'shinH', a: [32, 21, 18], b: [38, 4, 20], ra: 2.4, rb: 1.5, col: DARK, k: 1, m: 1 },
    { g: 'footH', a: [38, 4, 20], b: [43, 1.4, 20], ra: 1.5, rb: 1, col: DARK, k: 0.8, m: 1 },
    // paint: pale underside, lime midrib and veins, eye decals
    { g: 'body', paint: 1, c: [14, 12.5, 0], r: [32, 3.6, 18], rot: [0, 0, -0.2], col: BELLY },
    { g: 'body', paint: 1, c: [18, 28, 0], r: [34, 16, 1.2], rot: [0, 0, -0.2], col: LEAF },
    { g: 'body', paint: 1, c: [6, 42, 0], r: [1.2, 13, 20], rot: [0, 0, -0.75], col: LEAF },
    { g: 'body', paint: 1, c: [17, 38, 0], r: [1.2, 13, 19], rot: [0, 0, -0.8], col: LEAF },
    { g: 'body', paint: 1, c: [28, 33, 0], r: [1.2, 12, 17], rot: [0, 0, -0.85], col: LEAF },
    { g: 'head', paint: 1, c: [-28.5, 48.5, -6.6], r: [3.4, 2.9, 2.3], col: '#ffffff' },
    { g: 'head', paint: 1, c: [-29.5, 48.3, 7.8], r: [2.3, 2.3, 1.5], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-30, 48.3, 8.4], r: [0.9, 1.9, 1.2], col: INK, m: 1 },
  ] };
})();
