// chime_1c 万弦蝉师 — final form: a towering cicada maestro on two legs and a tail. Its forewings have grown together over its back
// into one great lyre (bronze horns, yoke, cream strings, rose wing blades), the hindwings hang as coat-tails, and each antenna is
// a strung bow. Kept from the earlier stages: the bronze-rimmed belly drum, the wide hammer head with slanted brow plates and
// three rose brow stones, rosewood limbs with bronze claws. About 100 tall to the brow, 138 with the lyre.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const SAND = '#dfa35c', WOOD = '#6a2a47', ROSE = '#e0607f', CREAM = '#fff0d2', BRONZE = '#b06a26', EYE = '#ffe27a', INK = '#1f1024';
  const nor = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // rotation of an ellipsoid whose first axis runs along d and whose thin third axis is as close to n as possible
  const face = (d, n) => { const u = nor(d), v = nor(cross(n, u)), w = cross(u, v); return [Math.atan2(v[2], w[2]), -Math.asin(u[2]), Math.atan2(u[1], u[0])]; };
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const blade = (g, a, b, w, n, col) => { const d = b.map((v, i) => v - a[i]); return { g, c: lerp(a, b, 0.5), r: [Math.hypot(...d) / 2, w, 2], rot: face(d, n), col, k: 0.6, m: 1 }; };
  // lyre plane: v up from the back, w sideways; it leans back a little
  const L = (w, v) => [15 + 0.27 * v, 68 + v, w], NL = nor([-1, 0.27, 0]);
  const horn = (p, q, ra, rb) => ({ g: 'lyre', a: L(...p), b: L(...q), ra, rb, col: BRONZE, k: 1, m: 1 });
  const T = -0.12, D = (d) => [-9 - d * Math.cos(T), 45 + d * Math.sin(-T), 0];
  const parts = [
    // abdomen, tail
    { c: [7, 44, 0], r: [18, 21, 18], col: SAND, k: 2 },
    { g: 'tail', a: [14, 34, 0], b: [36, 15, 0], ra: 15, rb: 9, col: SAND, k: 4 }, { g: 'tail2', a: [36, 15, 0], b: [62, 6, 0], ra: 9, rb: 0.8, col: WOOD, k: 0.8 },
    ...[[24, 25, 16], [31, 19, 14]].map(([x, y, r]) => ({ g: 'tail', paint: 1, c: [x, y, 0], r: [1.6, r, r], rot: [0, 0, -0.72], col: WOOD })),
    // the drum
    { c: D(0), r: [5, 18.5, 18.5], rot: [0, 0, T], col: BRONZE, k: 0.5 }, { c: D(2.6), r: [4, 15.2, 15.2], rot: [0, 0, T], col: CREAM, k: 0.4 },
    { paint: 1, c: D(6), r: [4, 7.4, 7.4], rot: [0, 0, T], col: ROSE }, { paint: 1, c: D(6), r: [5, 4.6, 4.6], rot: [0, 0, T], col: CREAM },
    // chest, back shield, shoulder plates
    { g: 'body', c: [2, 72, 0], r: [15, 14, 18], col: SAND, k: 3 }, { g: 'body', c: [9, 78, 0], r: [16, 8.5, 17], rot: [0, 0, -0.5], col: WOOD, k: 0.6 },
    { g: 'body', c: [1, 80, 18], r: [10, 5.5, 9], rot: [0.45, 0, 0.1], col: WOOD, k: 0.6, m: 1 }, { g: 'body', a: [2, 80, 23], b: [8, 85, 41], ra: 5, rb: 0.6, col: WOOD, k: 1.5, m: 1 },
    // legs: thigh, shin, long foot
    { a: [8, 36, 15], b: [-9, 29, 29], ra: 9, rb: 6.5, col: WOOD, k: 1.5, m: 1 }, { a: [-9, 29, 29], b: [7, 13, 32], ra: 6, rb: 4.4, col: WOOD, k: 0.8, m: 1 },
    { a: [7, 13, 32], b: [0, 3, 33], ra: 4.4, rb: 3, col: BRONZE, k: 0.6, m: 1 }, { a: [0, 3, 33], b: [-17, 1.4, 34], ra: 3.4, rb: 0.8, col: BRONZE, k: 0.8, m: 1 },
    // head
    { g: 'head', c: [-9, 92, 0], r: [12, 9.5, 15], col: SAND, k: 2 }, { g: 'head', a: [-15, 88, 0], b: [-30, 77, 0], ra: 6.4, rb: 0.9, col: WOOD, k: 1 },
    { g: 'head', c: [-16, 91.5, 9.5], r: [6, 4.3, 5.2], col: EYE, k: 0.4, m: 1 }, { g: 'head', paint: 1, c: [-22, 91, 10.3], r: [3.5, 4, 1.4], col: INK, m: 1 },
    { g: 'head', a: [-23.5, 92.8, 4.5], b: [-9, 100.5, 16], ra: 1.7, rb: 4.4, col: WOOD, k: 0.4, m: 1 }, { g: 'head', a: [-9, 100.5, 16], b: [10, 110, 31], ra: 4.4, rb: 0.6, col: WOOD, k: 1, m: 1 },
    { g: 'head', c: [-18, 99.5, 0], r: [3, 3.6, 3], col: ROSE, k: 0.4 }, { g: 'head', c: [-14, 102, 4.8], r: [2.4, 2.8, 2.4], col: ROSE, k: 0.4, m: 1 },
    // antennae: strung bows
    ...[[[-11, 100, 6], [-22, 118, 10], 2, 1.7, WOOD], [[-22, 118, 10], [-42, 124, 15], 1.7, 1.5, WOOD], [[-42, 124, 15], [-60, 116, 19], 1.5, 2.2, BRONZE], [[-14, 105, 7], [-59, 115, 19], 0.8, 0.8, CREAM]]
      .map(([a, b, ra, rb, col]) => ({ g: 'bow', a, b, ra, rb, col, k: 0.4, m: 1 })),
    // the lyre
    horn([11, 0], [32, 18], 4.6, 4.4), horn([32, 18], [34, 38], 4.4, 3.8), horn([34, 38], [26, 55], 3.8, 3.2), horn([26, 55], [35, 70], 3.2, 0.8),
    { g: 'lyre', a: L(-32, 53), b: L(32, 53), ra: 2.6, rb: 2.6, col: WOOD, k: 0.5 },
    ...[-20, -12, -4, 4, 12, 20].map((w) => ({ g: 'lyre', a: L(w * 0.6, 8), b: L(w, 53), ra: 0.85, rb: 0.85, col: CREAM, k: 0.2 })),
    blade('lyre', L(32, 12), L(54, 58), 7.5, NL, ROSE), blade('lyre', L(28, 8), L(58, 34), 6.5, NL, ROSE),
    // hindwings as coat-tails
    blade('coat', [15, 72, 12], [40, 16, 30], 9, [0.5, 0.2, 1], ROSE), blade('coat', [18, 72, 8], [54, 26, 22], 8, [0.5, 0.2, 1], WOOD),
  ];
  // arms: upper arm, forearm, three long plectrum claws
  const arm = (g, S, E, Wr, tips) => [
    { g, a: S, b: E, ra: 6, rb: 5.4, col: WOOD, k: 1 }, { g: g + '2', a: E, b: Wr, ra: 6.2, rb: 4.4, col: SAND, k: 0.6 },
    ...tips.map((t) => ({ g: g + '2', a: Wr, b: t, ra: 3, rb: 0.5, col: BRONZE, k: 0.6 }))];
  const NS = [-3, 74, 18], NE = [0, 58, 38], FS = [-3, 74, -18], FE = [-17, 66, -36];
  parts.push(...arm('armN', NS, NE, [-20, 62, 42], [[-37, 54, 39], [-38, 62, 42], [-34, 70, 43]]), ...arm('armF', FS, FE, [-30, 82, -36], [[-47, 80, -31], [-43, 91, -34], [-33, 100, -38]]));
  const sw = (amp, ph = 0, o) => ({ amp, ph, bias: -amp * Math.sin(ph), ...o });
  const J = { tail: [16, 36, 0], tail2: [36, 15, 0], body: [7, 58, 0], head: [-1, 84, 0], bow: [-11, 100, 6], lyre: [15, 70, 0], coat: [15, 72, 10] };
  // idle: a slow conductor's sway, the bows draw, coat-tails and tail follow
  const anim = {
    body: { piv: J.body, ax: 'z', amp: 0.03 }, head: { piv: J.head, ax: 'z', ...sw(0.06, -0.6), up: 'body' }, bow: { piv: J.bow, ax: 'z', ...sw(0.13, -1.1), up: 'head', alt: 1 },
    lyre: { piv: J.lyre, ax: 'z', ...sw(0.05, -0.8), up: 'body' }, coat: { piv: J.coat, ax: 'x', ...sw(-0.09, -0.8), up: 'body' },
    tail: { piv: J.tail, ax: 'z', ...sw(0.05, -0.6) }, tail2: { piv: J.tail2, ax: 'z', ...sw(0.14, -1.2), up: 'tail' },
    armN: { piv: NS, ax: 'z', ...sw(0.08, -0.4), up: 'body' }, armN2: { piv: NE, ax: 'z', ...sw(0.2, -1), up: 'armN' },
    armF: { piv: FS, ax: 'z', ...sw(-0.08, -0.4), up: 'body' }, armF2: { piv: FE, ax: 'z', ...sw(-0.2, -1), up: 'armF' },
  };
  // atk: rears up, then both bows slash down while the claws rake across
  const atk = {
    body: { piv: J.body, ax: 'z', amp: 0.24 }, head: { piv: J.head, ax: 'z', amp: 0.16, up: 'body', d: 0.04 }, bow: { piv: J.bow, ax: 'z', amp: 0.6, wind: 0.9, up: 'head', d: 0.08 },
    lyre: { piv: J.lyre, ax: 'z', amp: 0.14, up: 'body', d: 0.08 }, coat: { piv: J.coat, ax: 'z', amp: 0.35, up: 'body', d: 0.1 },
    tail: { piv: J.tail, ax: 'z', amp: 0.12, d: 0.06 }, tail2: { piv: J.tail2, ax: 'z', amp: 0.45, wind: 0.1, up: 'tail', d: 0.12 },
    armF: { piv: FS, ax: 'z', amp: 0.7, wind: 0.8, up: 'body' }, armF2: { piv: FE, ax: 'z', amp: 0.5, wind: 0.9, up: 'armF', d: 0.04 },
    armN: { piv: NS, ax: 'z', amp: -0.55, wind: 0.6, up: 'body', d: 0.05 }, armN2: { piv: NE, ax: 'z', amp: 0.55, wind: 1.2, up: 'armN', d: 0.09 },
  };
  // cast: the grand chord — chest out, arms thrown high, bows lifted, coat-tails flared, the lyre tips forward over the head
  const cast = {
    body: { piv: J.body, ax: 'z', amp: -0.12 }, head: { piv: J.head, ax: 'z', amp: -0.14, up: 'body', d: 0.04 }, bow: { piv: J.bow, ax: 'z', amp: -0.4, up: 'head', d: 0.09 },
    lyre: { piv: J.lyre, ax: 'z', amp: 0.3, wind: 0.5, up: 'body', d: 0.06 }, coat: { piv: J.coat, ax: 'x', amp: -0.5, up: 'body', d: 0.08 },
    tail: { piv: J.tail, ax: 'z', amp: 0.08, d: 0.05 }, tail2: { piv: J.tail2, ax: 'z', amp: 0.5, wind: 0.1, up: 'tail', d: 0.1 },
    armN: { piv: NS, ax: 'y', amp: 0.8, up: 'body', d: 0.03 }, armN2: { piv: NE, ax: 'z', amp: -0.4, up: 'armN', d: 0.07 },
    armF: { piv: FS, ax: 'z', amp: -0.5, up: 'body', d: 0.05 }, armF2: { piv: FE, ax: 'z', amp: -0.4, up: 'armF', d: 0.09 },
  };
  globalThis.MODEL = { pad: 6, yaw: 0.72, pitch: 0.14, span: 76, cx: 4, cy: 69, anim, atk, cast, parts };
})();
