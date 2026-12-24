// chime_1a 鼓腹蝉 — first stage of the singing-cicada line: a cicada nymph fresh out of the dune, sitting back on its tail so the
// taut drum head of its belly faces the enemy, digging claws held over it like two drumsticks. Signature features of the line:
// the cream drum with a bronze rim, the wide hammer head with a dark mask and three rose brow stones, rosewood limbs. About 68 tall to the brow.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const SAND = '#dfa35c', WOOD = '#6a2a47', ROSE = '#e0607f', CREAM = '#fff0d2', BRONZE = '#b06a26', EYE = '#ffe27a', INK = '#1f1024';
  const T = -0.24, D = (d, y, z) => [-10 - d * Math.cos(T) + y * Math.sin(-T), 23 + d * Math.sin(-T) + y * Math.cos(T), z]; // point on the drum: d proud, y up the face
  const parts = [
    // round belly, tail tip on the ground, thorax
    { g: 'belly', c: [5, 21, 0], r: [17.5, 18, 17.5], col: SAND, k: 2 },
    { a: [16, 14, 0], b: [33, 4, 0], ra: 11, rb: 2.5, col: SAND, k: 5 },
    { g: 'body', c: [4, 41, 0], r: [13, 11, 13.5], col: SAND, k: 4 },
    // back shield with a point, wing buds
    { g: 'body', c: [9, 46, 0], r: [13, 7, 12.5], rot: [0, 0, -0.55], col: WOOD, k: 0.6 },
    { g: 'bud', c: [19, 35, 11], r: [13, 5.5, 2.4], rot: [0.35, -0.2, -0.75], col: ROSE, k: 0.5, m: 1 },
    // bands round the tail end
    { paint: 1, c: [21, 12, 0], r: [2, 16, 16], rot: [0, 0, -0.55], col: WOOD }, { paint: 1, c: [27.5, 8, 0], r: [1.6, 12, 12], rot: [0, 0, -0.55], col: WOOD },
    // the drum: bronze hoop, cream skin, struck mark
    { g: 'belly', c: D(0, 0, 0), r: [5, 16, 16], rot: [0, 0, T], col: BRONZE, k: 0.5 },
    { g: 'belly', c: D(2.6, 0, 0), r: [4, 13, 13], rot: [0, 0, T], col: CREAM, k: 0.4 },
    { g: 'belly', paint: 1, c: D(6, 0, 0), r: [4, 5.4, 5.4], rot: [0, 0, T], col: ROSE }, { g: 'belly', paint: 1, c: D(6, 0, 0), r: [5, 2.8, 2.8], rot: [0, 0, T], col: CREAM },
    // hind and middle legs
    { a: [6, 17, 14], b: [-3, 19, 28], ra: 5, rb: 4, col: WOOD, k: 1, m: 1 }, { a: [-3, 19, 28], b: [-10, 1.5, 27], ra: 3.8, rb: 1.2, col: WOOD, k: 0.6, m: 1 },
    { a: [14, 18, 13], b: [17, 20, 27], ra: 4.5, rb: 3.6, col: WOOD, k: 1, m: 1 }, { a: [17, 20, 27], b: [18, 1.5, 32], ra: 3.4, rb: 1.1, col: WOOD, k: 0.6, m: 1 },
    // head: a wide hammer with a dark snout
    { g: 'head', c: [-7, 56, 0], r: [12, 10.5, 16], col: SAND, k: 2 },
    { g: 'head', a: [-13, 52, 0], b: [-23, 45.5, 0], ra: 6.5, rb: 2, col: WOOD, k: 1 },
    // eyes low on the corners of the hammer under slanted brow plates
    { g: 'head', c: [-14, 55, 10.5], r: [6, 5.2, 5.4], col: EYE, k: 0.4, m: 1 },
    { g: 'head', a: [-20.5, 57.6, 6], b: [-8, 64.5, 17], ra: 1.6, rb: 3.8, col: WOOD, k: 0.4, m: 1 },
    { g: 'head', a: [-8, 64.5, 17], b: [2, 68, 23], ra: 3.8, rb: 0.6, col: WOOD, k: 1, m: 1 },
    { g: 'head', paint: 1, c: [-20, 54.4, 11.5], r: [3.5, 4, 1.7], col: INK, m: 1 },
    // three brow stones
    { g: 'head', c: [-16, 64, 0], r: [2.8, 3, 2.8], col: ROSE, k: 0.4 }, { g: 'head', c: [-12.5, 66.5, 5], r: [2.2, 2.4, 2.2], col: ROSE, k: 0.4, m: 1 },
    // short antennae
    { g: 'ant', a: [-6, 65, 6], b: [-11, 78, 10], ra: 1.5, rb: 1.2, col: WOOD, k: 0.6, m: 1 }, { g: 'ant', a: [-11, 78, 10], b: [-20, 83, 13], ra: 1.2, rb: 2, col: BRONZE, k: 0.5, m: 1 },
  ];
  // digging forelegs: thick thigh, hooked claw with a tooth
  const arm = (g, S, E, W, tip, tooth) => [
    { g, a: S, b: E, ra: 5, rb: 6, col: WOOD, k: 1 }, { g: g + '2', a: E, b: W, ra: 5.6, rb: 4.8, col: SAND, k: 0.6 },
    { g: g + '2', a: W, b: tip, ra: 4.4, rb: 0.6, col: BRONZE, k: 0.6 }, { g: g + '2', a: W, b: tooth, ra: 3, rb: 0.5, col: BRONZE, k: 0.6 }];
  const NS = [-2, 41, 12], NE = [-3, 33, 27], FS = [-2, 41, -12], FE = [-13, 41, -25];
  parts.push(...arm('armN', NS, NE, [-16, 36, 30], [-28, 29, 25], [-23, 37, 24]), ...arm('armF', FS, FE, [-24, 47, -24], [-37, 38, -18], [-37, 49, -22]));
  const sw = (amp, ph = 0, o) => ({ amp, ph, bias: -amp * Math.sin(ph), ...o });
  // idle: breathes, drums with the two claws in turn, antennae twitch
  const J = { body: [6, 28, 0], head: [2, 48, 0], ant: [-6, 65, 6], bud: [12, 42, 9] };
  const anim = {
    body: { piv: J.body, ax: 'z', amp: 0.035 }, head: { piv: J.head, ax: 'z', ...sw(0.07, -0.6), up: 'body' }, ant: { piv: J.ant, ax: 'z', ...sw(0.2, -1.2), up: 'head', alt: 1 },
    bud: { piv: J.bud, ax: 'x', ...sw(0.12, -0.5, { f: 2 }), up: 'body' },
    armN: { piv: NS, ax: 'z', ...sw(0.08), up: 'body' }, armN2: { piv: NE, ax: 'z', ...sw(0.32, 0, { f: 2 }), up: 'armN' },
    armF: { piv: FS, ax: 'z', ...sw(-0.08), up: 'body' }, armF2: { piv: FE, ax: 'z', ...sw(-0.28, 0, { f: 2 }), up: 'armF' },
  };
  // atk: rears back, then hacks down with both claws, the far one first
  const atk = {
    belly: { piv: [16, 4, 0], ax: 'z', amp: 0.12 }, body: { piv: J.body, ax: 'z', amp: 0.3, up: 'belly' }, head: { piv: J.head, ax: 'z', amp: 0.12, up: 'body', d: 0.05 },
    ant: { piv: J.ant, ax: 'z', amp: -0.6, up: 'head', d: 0.12 }, bud: { piv: J.bud, ax: 'x', amp: -0.5, up: 'body', d: 0.06 },
    armF: { piv: FS, ax: 'z', amp: 0.7, wind: 0.9, up: 'body' }, armF2: { piv: FE, ax: 'z', amp: 0.35, wind: 1.2, up: 'armF', d: 0.04 },
    armN: { piv: NS, ax: 'z', amp: -0.75, wind: 0.5, up: 'body', d: 0.05 }, armN2: { piv: NE, ax: 'z', amp: 0.5, wind: 1.2, up: 'armN', d: 0.09 },
  };
  // cast: thrusts the drum out, claws thrown wide, head back
  const cast = {
    belly: { piv: [16, 4, 0], ax: 'z', amp: -0.16 }, body: { piv: J.body, ax: 'z', amp: -0.12, up: 'belly' }, head: { piv: J.head, ax: 'z', amp: -0.3, up: 'body', d: 0.05 },
    ant: { piv: J.ant, ax: 'z', amp: -0.5, up: 'head', d: 0.1 }, bud: { piv: J.bud, ax: 'x', amp: -0.7, up: 'body', d: 0.05 },
    armN: { piv: NS, ax: 'z', amp: -0.9, up: 'body', d: 0.03 }, armN2: { piv: NE, ax: 'z', amp: -0.7, up: 'armN', d: 0.07 },
    armF: { piv: FS, ax: 'z', amp: -0.6, up: 'body', d: 0.05 }, armF2: { piv: FE, ax: 'z', amp: -0.5, up: 'armF', d: 0.09 },
  };
  globalThis.MODEL = { yaw: 0.76, pitch: 0.14, span: 76, cx: 0, cy: 63, anim, atk, cast, parts };
})();
