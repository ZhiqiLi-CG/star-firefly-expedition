// moss_1a 苗团 — line concept: a leaf-shelled beetle whose sprout horn grows into vine pincers and finally a forest.
// Stage a: a small round leaf-beetle. Its shell is a green leaf (pointed tip, lime midrib and veins), a sprout with
// two leaves grows from its head as its horn; six short legs, round alert eyes.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#3fae4a', DARK = '#1f5e33', BELLY = '#e4f5c0', LEAF = '#c6ff5c', LEAF2 = '#8fd84e', GOLD = '#ffd23a', INK = '#10183a';
  // idle motion: turn about piv; bias cancels the phase lag so that PHASE=0 is exactly the still pose
  const sway = (piv, ax, amp, ph = 0, f = 1, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 68, cy: 60, cx: -10,
    anim: {
      head: sway([-15, 24, 0], 'z', 0.09),
      jaw: sway([-31, 18, 3.8], 'y', 0.25, 0, 2, 'head'),
      sprout: sway([-26, 29, 0], 'z', 0.2, -0.4, 1, 'head'),
      leafA: sway([-28, 42, 0], 'z', 0.28, -0.8, 1, 'sprout'),
      leafB: sway([-28, 42, 0], 'z', -0.28, -0.8, 1, 'sprout'),
    },
    // one-shot clips: atk = physical strike, cast = ranged / special pose (forward/down is +z turn)
    atk: {
      body: { piv: [8, -38, 0], ax: 'z', amp: 0.12 },
      head: { piv: [-15, 24, 0], ax: 'z', amp: 0.3, d: 0.02, up: 'body' },
      jaw: { piv: [-31, 18, 3.8], ax: 'y', amp: 0.4, d: 0.05, up: 'head' },
      sprout: { piv: [-26, 29, 0], ax: 'z', amp: 0.91, d: 0.08, up: 'head' },
      leafA: { piv: [-28, 42, 0], ax: 'z', amp: 0.5, d: 0.14, up: 'sprout' },
      leafB: { piv: [-28, 42, 0], ax: 'z', amp: 0.25, d: 0.19, up: 'sprout' },
      legF: { piv: [-14, 17, 8], ax: 'z', amp: -0.689, up: 'body' },
      shinF: { piv: [-20, 13, 15], ax: 'z', amp: 1.194, up: 'legF' },
      legM: { piv: [-2, 16, 11], ax: 'z', amp: 0.578, up: 'body' },
      shinM: { piv: [-1, 12, 19], ax: 'z', amp: -0.323, up: 'legM' },
      legH: { piv: [13, 16, 11], ax: 'z', amp: -0.263, up: 'body', d: 0.03 },
      shinH: { piv: [19, 12, 18], ax: 'z', amp: 0.597, up: 'legH', d: 0.03 },
    },
    cast: {
      body: { piv: [6, 8, 0], ax: 'z', amp: -0.24 },
      head: { piv: [-15, 24, 0], ax: 'z', amp: -0.3, d: 0.05, up: 'body' },
      jaw: { piv: [-31, 18, 3.8], ax: 'y', amp: 0.75, d: 0.08, up: 'head' },
      sprout: { piv: [-26, 29, 0], ax: 'z', amp: 0.35, d: 0.1, up: 'head' },
      leafA: { piv: [-28, 42, 0], ax: 'z', amp: -0.65, d: 0.15, up: 'sprout' },
      leafB: { piv: [-28, 42, 0], ax: 'z', amp: 0.65, d: 0.19, up: 'sprout' },
      legF: { piv: [-14, 17, 8], ax: 'z', amp: 0.64, up: 'body', d: 0.04 },
      shinF: { piv: [-20, 13, 15], ax: 'z', amp: -0.96, up: 'legF', d: 0.04 },
      legM: { piv: [-2, 16, 11], ax: 'z', amp: -0.223, up: 'body' },
      shinM: { piv: [-1, 12, 19], ax: 'z', amp: 0.47, up: 'legM' },
      legH: { piv: [13, 16, 11], ax: 'z', amp: 0.659, up: 'body' },
      shinH: { piv: [19, 12, 18], ax: 'z', amp: -0.681, up: 'legH' },
    },
    parts: [
    // leaf shell (elytra) with a pointed leaf tip, thorax shield, head
    { g: 'body', c: [8, 24, 0], r: [21, 13.5, 15.5], rot: [0, 0, 0.05], col: MAIN, k: 2 },
    { g: 'body', a: [22, 24, 0], b: [35, 21, 0], ra: 9, rb: 0.8, col: MAIN, k: 4 },
    { g: 'body', c: [-12, 24.5, 0], r: [9.5, 9, 11.5], col: DARK, k: 2 },
    { g: 'head', c: [-24, 23, 0], r: [9, 8.4, 9.5], col: DARK, k: 3 },
    // small pale mandibles
    { g: 'jaw', a: [-31, 18, 3.8], b: [-36, 15.5, 1.2], ra: 1.6, rb: 0.5, col: BELLY, k: 0.8, m: 1 },
    // sprout horn: stem and two leaves
    { g: 'sprout', a: [-26, 29, 0], b: [-28, 42, 0], ra: 2.1, rb: 1.4, col: LEAF2, k: 1.2 },
    { g: 'leafA', c: [-20.5, 46, 2], r: [8, 3, 1.3], rot: [0.25, 0, 0.55], col: LEAF, k: 1 },
    { g: 'leafB', c: [-34.5, 45, -1], r: [6.5, 2.6, 1.2], rot: [-0.25, 0, -0.55], col: LEAF2, k: 1 },
    // eyes
    { g: 'head', c: [-29, 27.5, 5], r: [3.4, 3.4, 2.4], col: '#ffffff', k: 0.6, gloss: 1 },
    // legs (femur + tibia): front, middle, hind
    { g: 'legF', a: [-14, 17, 8], b: [-20, 13, 15], ra: 2.5, rb: 1.9, col: DARK, k: 1.5, m: 1 },
    { g: 'shinF', a: [-20, 13, 15], b: [-25, 1.5, 16], ra: 1.9, rb: 1.1, col: DARK, k: 1, m: 1 },
    { g: 'legM', a: [-2, 16, 11], b: [-1, 12, 19], ra: 2.5, rb: 1.9, col: DARK, k: 1.5, m: 1 },
    { g: 'shinM', a: [-1, 12, 19], b: [-3, 1.5, 21], ra: 1.9, rb: 1.1, col: DARK, k: 1, m: 1 },
    { g: 'legH', a: [13, 16, 11], b: [19, 12, 18], ra: 2.5, rb: 1.9, col: DARK, k: 1.5, m: 1 },
    { g: 'shinH', a: [19, 12, 18], b: [24, 1.5, 19], ra: 1.9, rb: 1.1, col: DARK, k: 1, m: 1 },
    // paint: pale underside, lime midrib, three pairs of veins, iris, pupil
    { g: 'body', paint: 1, c: [8, 11.5, 0], r: [24, 3, 14], col: BELLY },
    { g: 'body', paint: 1, c: [10, 24, 0], r: [27, 14.5, 1.1], rot: [0, 0, 0.05], col: LEAF },
    { g: 'body', paint: 1, c: [1, 34, 0], r: [1.1, 12, 17], rot: [0, 0, -0.55], col: LEAF },
    { g: 'body', paint: 1, c: [11, 34, 0], r: [1.1, 12, 17], rot: [0, 0, -0.6], col: LEAF },
    { g: 'body', paint: 1, c: [21, 32, 0], r: [1.1, 11, 15], rot: [0, 0, -0.7], col: LEAF },
    { g: 'head', paint: 1, c: [-29, 27.5, -5.6], r: [3.4, 3.4, 2.4], col: '#ffffff' },
    { g: 'head', paint: 1, c: [-30, 27.3, 6.8], r: [2.4, 2.6, 1.6], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-30.5, 27.3, 7.4], r: [1.2, 1.5, 1.2], col: INK, m: 1 },
  ] };
})();
