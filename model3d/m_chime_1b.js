// chime_1b 琴翅蝉 — second stage: the nymph has shed its skin and stands up on long legs; its new wings are two open harps, a bronze
// frame with cream strings and a rose sounding board along the lower edge. Kept from the first stage: the bronze-rimmed belly drum,
// the wide hammer head with slanted brow plates and three rose brow stones, rosewood limbs. About 72 tall, 100 with the wings.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const SAND = '#dfa35c', WOOD = '#6a2a47', ROSE = '#e0607f', CREAM = '#fff0d2', BRONZE = '#b06a26', EYE = '#ffe27a', INK = '#1f1024';
  const nor = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // rotation of an ellipsoid whose first axis runs along d and whose thin third axis is as close to n as possible
  const face = (d, n) => { const u = nor(d), v = nor(cross(n, u)), w = cross(u, v); return [Math.atan2(v[2], w[2]), -Math.asin(u[2]), Math.atan2(u[1], u[0])]; };
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // a point of the wing plane: u back, v up; the plane leans outwards
  const R = [7, 58, 8], W = (u, v) => [R[0] + u, R[1] + v, R[2] + 0.62 * v + 0.12 * u], NW = nor([-0.12, -0.62, 1]);
  const bar = (p, q, ra, rb, col, k = 0.8) => ({ g: 'wing', a: W(...p), b: W(...q), ra, rb, col, k, m: 1 });
  const blade = (p, q, w, col) => { const a = W(...p), b = W(...q), d = b.map((v, i) => v - a[i]); return { g: 'wing', c: lerp(a, b, 0.5), r: [Math.hypot(...d) / 2, w, 1.8], rot: face(d, NW), col, k: 0.6, m: 1 }; };
  const T = -0.05, D = (d) => [-2 - d * Math.cos(T), 35 + d * Math.sin(-T), 0];
  const parts = [
    // abdomen: drum chest, tapering ringed tail
    { g: 'belly', c: [11, 36, 0], r: [15, 17, 15], col: SAND, k: 2 },
    { g: 'tail', a: [16, 30, 0], b: [33, 17, 0], ra: 13, rb: 8, col: SAND, k: 4 }, { g: 'tail2', a: [33, 17, 0], b: [54, 10, 0], ra: 8, rb: 0.8, col: WOOD, k: 0.8 },
    ...[[22, 25.5, 14], [28.5, 20.5, 12]].map(([x, y, r]) => ({ g: 'tail', paint: 1, c: [x, y, 0], r: [1.5, r, r], rot: [0, 0, -0.65], col: WOOD })),
    // the drum
    { g: 'belly', c: D(0), r: [4.5, 14, 14], rot: [0, 0, T], col: BRONZE, k: 0.5 }, { g: 'belly', c: D(2.4), r: [3.6, 11.3, 11.3], rot: [0, 0, T], col: CREAM, k: 0.4 },
    { g: 'belly', paint: 1, c: D(5.5), r: [4, 4.8, 4.8], rot: [0, 0, T], col: ROSE }, { g: 'belly', paint: 1, c: D(5.5), r: [5, 2.5, 2.5], rot: [0, 0, T], col: CREAM },
    // thorax and the pointed back shield
    { g: 'body', c: [3, 55, 0], r: [12.5, 11, 13], col: SAND, k: 4 },
    { g: 'body', c: [9, 60, 0], r: [15, 7.5, 12.5], rot: [0, 0, -0.6], col: WOOD, k: 0.6 },
    // walking legs with high knees
    { a: [3, 44, 11], b: [-5, 50, 30], ra: 4.4, rb: 3.4, col: WOOD, k: 1, m: 1 }, { a: [-5, 50, 30], b: [-13, 24, 34], ra: 3.5, rb: 2.6, col: WOOD, k: 0.6, m: 1 }, { a: [-13, 24, 34], b: [-15, 1.2, 33], ra: 2.8, rb: 0.8, col: BRONZE, k: 0.6, m: 1 },
    { a: [14, 40, 11], b: [21, 49, 30], ra: 4.6, rb: 3.6, col: WOOD, k: 1, m: 1 }, { a: [21, 49, 30], b: [29, 24, 36], ra: 3.6, rb: 2.6, col: WOOD, k: 0.6, m: 1 }, { a: [29, 24, 36], b: [33, 1.2, 36], ra: 2.8, rb: 0.8, col: BRONZE, k: 0.6, m: 1 },
    // head
    { g: 'head', c: [-9, 70, 0], r: [12, 9.5, 15], col: SAND, k: 2 },
    { g: 'head', a: [-15, 66, 0], b: [-28, 58, 0], ra: 6.2, rb: 1.2, col: WOOD, k: 1 },
    { g: 'head', c: [-16, 69.5, 9.5], r: [6, 4.6, 5.2], col: EYE, k: 0.4, m: 1 },
    { g: 'head', a: [-23, 71.4, 5], b: [-9, 78.5, 16], ra: 1.6, rb: 4, col: WOOD, k: 0.4, m: 1 }, { g: 'head', a: [-9, 78.5, 16], b: [9, 85, 25], ra: 4, rb: 0.6, col: WOOD, k: 1, m: 1 },
    { g: 'head', paint: 1, c: [-22, 69, 10.3], r: [3.5, 4, 1.5], col: INK, m: 1 },
    { g: 'head', c: [-18, 77, 0], r: [2.8, 3, 2.8], col: ROSE, k: 0.4 }, { g: 'head', c: [-14, 79.5, 4.6], r: [2.2, 2.4, 2.2], col: ROSE, k: 0.4, m: 1 },
    // antennae: long, arched forward
    { g: 'ant', a: [-10, 78, 5], b: [-20, 96, 9], ra: 1.7, rb: 1.3, col: WOOD, k: 0.6, m: 1 }, { g: 'ant', a: [-20, 96, 9], b: [-38, 101, 13], ra: 1.3, rb: 1.1, col: WOOD, k: 0.6, m: 1 }, { g: 'ant', a: [-38, 101, 13], b: [-47, 96, 15], ra: 1.1, rb: 2.2, col: BRONZE, k: 0.5, m: 1 },
    // harp wing: swept neck, sounding board, strings
    bar([0, 0], [-1, 26], 3.4, 2.8, BRONZE), bar([-1, 26], [12, 43], 2.8, 2.6, BRONZE), bar([12, 43], [44, 54], 2.6, 1, BRONZE),
    blade([-2, -3], [39, 13], 5.5, ROSE), blade([32, 7], [47, 54], 4.8, ROSE),
    ...[[[6, 3], [4, 32]], [[14, 6], [10, 40]], [[22, 9], [18, 44]], [[30, 13], [27, 47]]].map(([p, q]) => bar(p, q, 0.75, 0.75, CREAM, 0.2)),
  ];
  // forelegs: hooked plucking claws
  const arm = (g, S, E, Wr, tip, tooth) => [
    { g, a: S, b: E, ra: 4.6, rb: 4.6, col: WOOD, k: 1 }, { g: g + '2', a: E, b: Wr, ra: 4.6, rb: 3.6, col: SAND, k: 0.6 },
    { g: g + '2', a: Wr, b: tip, ra: 3.4, rb: 0.5, col: BRONZE, k: 0.6 }, { g: g + '2', a: Wr, b: tooth, ra: 2.6, rb: 0.5, col: BRONZE, k: 0.6 }];
  const NS = [-4, 55, 11], NE = [-12, 47, 25], FS = [-4, 55, -11], FE = [-18, 52, -24];
  parts.push(...arm('armN', NS, NE, [-26, 52, 28], [-41, 45, 24], [-37, 55, 24]), ...arm('armF', FS, FE, [-32, 60, -24], [-46, 53, -18], [-43, 65, -22]));
  const sw = (amp, ph = 0, o) => ({ amp, ph, bias: -amp * Math.sin(ph), ...o });
  const J = { belly: [14, 42, 0], tail: [16, 32, 0], tail2: [33, 17, 0], body: [8, 44, 0], head: [0, 63, 0], ant: [-10, 78, 5], wing: R };
  const anim = {
    body: { piv: J.body, ax: 'z', amp: 0.03 }, head: { piv: J.head, ax: 'z', ...sw(0.07, -0.6), up: 'body' }, ant: { piv: J.ant, ax: 'z', ...sw(0.16, -1.2), up: 'head', alt: 1 },
    wing: { piv: J.wing, ax: 'x', ...sw(0.16, -0.3), up: 'body' }, tail: { piv: J.tail, ax: 'z', ...sw(0.08, -0.6) }, tail2: { piv: J.tail2, ax: 'z', ...sw(0.16, -1.2), up: 'tail' },
    armN: { piv: NS, ax: 'z', ...sw(0.07, -0.4), up: 'body' }, armN2: { piv: NE, ax: 'z', ...sw(0.15, -1), up: 'armN' },
    armF: { piv: FS, ax: 'z', ...sw(-0.07, -0.4), up: 'body' }, armF2: { piv: FE, ax: 'z', ...sw(-0.2, -1), up: 'armF' },
  };
  // atk: the wings snap shut like shears while the hooks rake down
  const atk = {
    body: { piv: J.body, ax: 'z', amp: 0.26 }, head: { piv: J.head, ax: 'z', amp: 0.12, up: 'body', d: 0.05 }, ant: { piv: J.ant, ax: 'z', amp: -0.45, up: 'head', d: 0.12 },
    sweep: { piv: J.wing, ax: 'z', amp: 0.5, up: 'body', d: 0.02 }, wing: { piv: J.wing, ax: 'x', amp: -0.4, wind: 0.4, up: 'sweep', d: 0.05 },
    tail: { piv: J.tail, ax: 'z', amp: 0.25, d: 0.06 }, tail2: { piv: J.tail2, ax: 'z', amp: 0.5, up: 'tail', d: 0.12 },
    armF: { piv: FS, ax: 'z', amp: 0.6, wind: 0.8, up: 'body' }, armF2: { piv: FE, ax: 'z', amp: 0.4, wind: 1.1, up: 'armF', d: 0.04 },
    armN: { piv: NS, ax: 'z', amp: -0.5, wind: 0.5, up: 'body', d: 0.05 }, armN2: { piv: NE, ax: 'z', amp: 0.6, wind: 1, up: 'armN', d: 0.09 },
  };
  // cast: wings thrown wide open to ring, head up, hooks spread
  const cast = {
    body: { piv: J.body, ax: 'z', amp: -0.12 }, head: { piv: J.head, ax: 'z', amp: -0.22, up: 'body', d: 0.05 }, ant: { piv: J.ant, ax: 'z', amp: -0.5, up: 'head', d: 0.1 },
    wing: { piv: J.wing, ax: 'x', amp: 0.3, wind: 1, up: 'body', d: 0.04 }, tail: { piv: J.tail, ax: 'z', amp: 0.2, d: 0.05 }, tail2: { piv: J.tail2, ax: 'z', amp: 0.45, up: 'tail', d: 0.1 },
    armN: { piv: NS, ax: 'y', amp: 0.8, up: 'body', d: 0.03 }, armN2: { piv: NE, ax: 'z', amp: -0.35, up: 'armN', d: 0.07 },
    armF: { piv: FS, ax: 'z', amp: -0.4, up: 'body', d: 0.05 }, armF2: { piv: FE, ax: 'z', amp: -0.5, up: 'armF', d: 0.09 },
  };
  // built at a handy size, then brought down to the stage's real one
  const Z = 0.88, z3 = (v) => v.map((x) => x * Z);
  for (const p of parts) { for (const q of ['a', 'b', 'c', 'r']) if (p[q]) p[q] = z3(p[q]); if (p.a) { p.ra *= Z; p.rb *= Z; } }
  for (const M of [anim, atk, cast]) for (const q in M) M[q].piv = z3(M[q].piv);
  globalThis.MODEL = { yaw: 0.68, pitch: 0.14, span: 76, cx: 6, cy: 63, anim, atk, cast, parts };
})();
