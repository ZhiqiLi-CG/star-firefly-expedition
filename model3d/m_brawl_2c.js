// brawl_2c 鳞铠武僧 — a scaled fighting monk: the hoops of 2a and guards of 2b grown into a robe of
// big lapped vermilion plates on a tall bone-white biped with ink-dark limbs, standing
// on a tripod of two legs and a heavy club tail. One open palm is held upright before the chest, the other fist waits at the hip;
// round gold scales (2a's single throat scale, multiplied) ring the neck like a string of beads. Calm, half-lidded eyes. About 122 units tall.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const SKIN = '#e9dcc6', DARK = '#3b3148', PLATE = '#d9503c', PLATE_D = '#a5323a', PALE = '#fff6e4', GOLD = '#f2b441', INK = '#15142a';
  const T = { g: 'torso' }, H = { g: 'head' };
  // robe plate: thick lens-shaped scale; rot z tips it back down the spine
  const plate = (c, r, rot, col, extra) => ({ c, r, rot, col: col || PLATE, k: 0.5, ...extra });
  // leg of one side: thigh, shin, broad foot, three blunt toes, hip plate and knee plate (s = z sign, G/S = group names)
  const leg = (s, G, S) => [
    { g: G, c: [3, 36, 14 * s], r: [13, 15, 11], col: SKIN, k: 4 },
    { g: S, a: [1, 25, 17 * s], b: [4, 9, 18 * s], ra: 8.6, rb: 7, col: DARK, k: 1.5 },
    { g: S, c: [-3, 4.2, 18 * s], r: [13, 4.4, 8.8], col: DARK, k: 2.5 },
    ...[-5.4, 0, 5.4].map((d) => ({ g: S, a: [-12, 3.6, 18 * s + d], b: [-18, 1.8, 18 * s + d * 1.15], ra: 2.7, rb: 1.3, col: PALE, k: 0.5 })),
    plate([5, 36, 25 * s], [12, 13, 3], [-0.2 * s, 0, 0.12], PLATE_D, { g: G }), { g: G, a: [7, 30, 26 * s], b: [13, 11, 30 * s], ra: 7, rb: 0.8, col: PLATE_D, k: 2 },
    plate([2, 46, 22 * s], [14, 11, 3.6], [-0.3 * s, 0, 0.12], PLATE, { g: G }),
  ];
  // a chain of forearm guards: overlapping cuffs widening towards the elbow
  const cuffs = (e, w, g) => [[0.36, 0.76, 8.8, 6.6], [0.04, 0.44, 9.8, 7.8]].map(([u, v, ra, rb], i) => {
    const at = (t) => e.map((x, j) => x + (w[j] - x) * t); return { g, a: at(u), b: at(v), ra, rb, col: i ? PLATE : PLATE_D, k: 0.5 }; });
  const beads = [33, 66, 99, 130].map((d) => { const a = (d * Math.PI) / 180, x = -Math.cos(a);
    return { g: 'beads', c: [-3 + 18.5 * x, 89 + 7 * x, 20 * Math.sin(a)], r: [4.5, 4.5, 4.5], col: GOLD, k: 0.1, m: 1 }; });
  const rest = (a) => ({ ...a, bias: -a.amp * Math.sin(a.ph || 0) });
  const P = { torso: [8, 44, 0], head: [-4, 94, 0], beads: [2, 90, 0], armF: [-1, 81, -23], foreF: [-13, 63, -27], armN: [0, 81, 23], foreN: [9, 61, 34],
    legN: [5, 42, 14], shinN: [1, 25, 17], tail1: [16, 34, 0], tail2: [36, 17, 3], club: [51, 11, 8] };
  // idle: slow, deep breaths; the string of beads lags behind the chest, the tail tip sweeps the floor
  const anim = {
    torso: { piv: P.torso, ax: 'z', amp: 0.025 },
    head: rest({ piv: P.head, ax: 'z', amp: 0.05, ph: -0.7, up: 'torso' }),
    beads: rest({ piv: P.beads, ax: 'z', amp: 0.07, ph: -1.1, up: 'torso' }),
    armF: { piv: P.armF, ax: 'z', amp: 0.05, up: 'torso' }, foreF: rest({ piv: P.foreF, ax: 'z', amp: 0.09, ph: -0.6, up: 'armF' }),
    armN: { piv: P.armN, ax: 'z', amp: -0.07, up: 'torso' }, foreN: rest({ piv: P.foreN, ax: 'z', amp: 0.1, ph: -0.6, up: 'armN' }),
    tail2: { piv: P.tail2, ax: 'y', amp: 0.13 }, club: rest({ piv: P.club, ax: 'y', amp: 0.28, ph: -0.7, up: 'tail2' }),
  };
  // attack: he sits back on the tail and stamps the near foot straight out; arms counter-swing, beads fly after
  const atk = {
    torso: { piv: P.torso, ax: 'z', amp: -0.42 },
    head: { piv: P.head, ax: 'z', amp: 0.3, up: 'torso', d: 0.04 }, beads: { piv: P.beads, ax: 'z', amp: -0.3, up: 'torso', d: 0.1 },
    legN: { piv: P.legN, ax: 'z', amp: -1.42, d: 0.02, wind: -0.45, up: 'turnN' }, turnN: { piv: P.legN, ax: 'y', amp: -0.65, d: 0.02, wind: 0, up: 'pushN' },
    pushN: { piv: [5, 342, 14], ax: 'z', amp: -0.04, d: 0.02, wind: 0 }, // far pivot: the hip drives forward about 12 units
    shinN: { piv: P.shinN, ax: 'z', amp: 0.12, up: 'legN', d: 0.03, wind: -9 }, // knee drawn up and folded first, then the foot shoots out
    armF: { piv: P.armF, ax: 'z', amp: 0.2, up: 'torso', d: 0.03 }, foreF: { piv: P.foreF, ax: 'z', amp: 0.12, up: 'armF', d: 0.07 },
    armN: { piv: P.armN, ax: 'z', amp: 0.75, up: 'torso', d: 0.03 }, foreN: { piv: P.foreN, ax: 'z', amp: 0.5, up: 'armN', d: 0.08 },
    tail2: { piv: P.tail2, ax: 'y', amp: -0.2, d: 0.06 }, club: { piv: P.club, ax: 'y', amp: -0.4, d: 0.13, up: 'tail2' },
  };
  // cast: palm and fist are pushed forward together at chest height, head bowed, the club tail lifted high behind
  const cast = {
    torso: { piv: P.torso, ax: 'z', amp: 0.16 },
    head: { piv: P.head, ax: 'z', amp: 0.16, up: 'torso', d: 0.05 }, beads: { piv: P.beads, ax: 'z', amp: -0.35, up: 'torso', d: 0.08 },
    armF: { piv: P.armF, ax: 'z', amp: -0.75, up: 'torso', d: 0.03 }, foreF: { piv: P.foreF, ax: 'z', amp: 0.75, up: 'armF', d: 0.07 },
    armN: { piv: P.armN, ax: 'z', amp: -1.75, up: 'torso', d: 0.03 }, foreN: { piv: P.foreN, ax: 'z', amp: 0.75, up: 'armN', d: 0.08 },
    tail1: { piv: P.tail1, ax: 'z', amp: 0.35, d: 0.03 }, tail2: { piv: P.tail2, ax: 'z', amp: 0.6, d: 0.08, up: 'tail1' }, club: { piv: P.club, ax: 'z', amp: 0.6, d: 0.14, up: 'tail2' },
  };
  globalThis.MODEL = { pad: 5, yaw: 0.62, pitch: 0.14, span: 74, cy: 60, cx: 10, anim, atk, cast, parts: [
    // trunk: hips, deep chest, shoulder yoke, thick neck
    { c: [7, 42, 0], r: [15, 13, 16], col: SKIN, k: 4 },
    { ...T, c: [1, 64, 0], r: [17, 22, 19], rot: [0, 0, 0.08], col: SKIN, k: 6 },
    { ...T, c: [0, 81, 0], r: [13, 10, 23], col: SKIN, k: 6 },
    { ...T, a: [-1, 86, 0], b: [-7, 99, 0], ra: 10.5, rb: 8.5, col: SKIN, k: 5 },
    // head: smooth skull, short blunt muzzle
    { ...H, c: [-11, 106, 0], r: [10.5, 9.5, 9.6], col: SKIN, k: 4 },
    { ...H, a: [-17, 103, 0], b: [-26, 100, 0], ra: 6.6, rb: 4.8, col: SKIN, k: 3 },
    // eyes and the heavy, level lids that half close them
    { ...H, c: [-18.6, 106.4, 6.6], r: [4.4, 2.8, 2.8], col: '#ffffff', k: 0.6, m: 1 },
    { ...H, a: [-24, 109, 5], b: [-9, 111.4, 9.2], ra: 2, rb: 2.4, col: PLATE, k: 0.6, m: 1 },
    // cowl of three plates over skull and nape
    plate([-11, 114.5, 0], [12, 4.4, 9.5], [0, 0, 0.12], PLATE, H),
    plate([1, 111, 0], [11, 4.2, 11], [0, 0, -0.55], PLATE_D, H),
    plate([9, 101, 0], [10, 4.2, 12.5], [0, 0, -0.95], PLATE, H),
    { ...H, a: [-8, 113, 6.5], b: [17, 117, 12], ra: 4.6, rb: 1.2, col: PLATE, k: 0.8, m: 1 },
    // back plates, like layers of a robe
    plate([15, 88, 0], [15, 5, 19], [0, 0, -0.85], PLATE, T),
    plate([21, 73, 0], [15, 5, 20], [0, 0, -1.05], PLATE_D, T),
    plate([24, 56, 0], [15, 5, 19], [0, 0, -1.05], PLATE, T),
    // far arm: open palm upright before the chest
    { g: 'armF', a: [-1, 81, -23], b: [-13, 63, -27], ra: 8.5, rb: 7, col: SKIN, k: 4 },
    { g: 'foreF', a: [-13, 63, -27], b: [-32, 73, -13], ra: 6.8, rb: 5, col: DARK, k: 1.5 },
    ...cuffs([-13, 63, -27], [-32, 73, -13], 'foreF'),
    { g: 'foreF', c: [-34, 78, -11], r: [6.4, 7.4, 3.8], col: DARK, k: 2 },
    ...[-4, 0, 4].map((d) => ({ g: 'foreF', a: [-34 + d, 82, -11], b: [-34.5 + d * 1.1, 93 - Math.abs(d) * 0.5, -11], ra: 2.7, rb: 1.9, col: DARK, k: 0.6 })),
    // near arm: fist held at the hip
    { g: 'armN', a: [0, 81, 23], b: [9, 61, 34], ra: 8.5, rb: 7.4, col: SKIN, k: 4 },
    { g: 'foreN', a: [9, 61, 34], b: [-12, 53, 38], ra: 7, rb: 5.6, col: DARK, k: 1.5 },
    ...cuffs([9, 61, 34], [-12, 53, 38], 'foreN'),
    { g: 'foreN', c: [-16, 52, 38.5], r: [8.4, 8, 8], col: DARK, k: 1 },
    // two-layer shoulder plates
    plate([1, 78, 33], [12.5, 4, 11], [1.0, 0, 0], PLATE_D, { ...T, m: 1 }),
    plate([0, 88, 26], [15, 4.8, 14], [0.4, 0, 0], PLATE, { ...T, m: 1 }),
    { ...T, a: [3, 89, 29], b: [13, 99, 47], ra: 6.4, rb: 0.8, col: PLATE, k: 1.5, m: 1 },
    // guards end in a swept point behind the elbow
    { g: 'foreF', a: [-13, 62, -28], b: [3, 53, -40], ra: 7.4, rb: 0.8, col: PLATE, k: 0.8 },
    { g: 'foreN', a: [9, 61, 35], b: [29, 69, 36], ra: 7.8, rb: 0.8, col: PLATE, k: 0.8 },
    ...leg(1, 'legN', 'shinN'), ...leg(-1, 'legF', 'shinF'),
    // the third limb: thick tail, lapped plates, banded club resting on the floor
    { g: 'tail1', a: [16, 34, 0], b: [36, 17, 3], ra: 12.5, rb: 11, col: SKIN, k: 5 },
    { g: 'tail2', a: [36, 17, 3], b: [51, 11, 8], ra: 11, rb: 9.5, col: SKIN, k: 4 },
    { g: 'club', c: [59, 14.5, 12], r: [14, 14.5, 14.5], col: PLATE, k: 1 },
    ...[[0.2, 0], [0.95, 0], [1.7, 0]].map(([t]) => ({ g: 'club', a: [60 + 9 * Math.cos(t), 15 + 9 * Math.sin(t), 13], b: [61 + 24 * Math.cos(t), 16 + 24 * Math.sin(t), 15], ra: 5.4, rb: 1.4, col: PALE, k: 0.6 })),
    plate([28, 34, 1], [12, 4.4, 13], [0, 0, -0.75], PLATE_D, { g: 'tail1' }),
    plate([43, 24, 5], [11, 4.2, 12], [0, 0, -0.45], PLATE, { g: 'tail2' }),
    // string of round scales, the largest in front
    ...beads, { g: 'beads', c: [-22.5, 80.5, 0], r: [4, 6, 6], col: GOLD, k: 0.1 },
    // paint: pale belly with plate seams, eyes, nostril, mouth, club bands, knuckles
    { ...T, paint: 1, c: [-15, 58, 0], r: [9, 22, 12.5], col: PALE },
    ...[66, 56, 46].map((y) => ({ ...T, paint: 1, c: [-15, y, 0], r: [9, 0.7, 13], col: PLATE_D })),
    { ...H, paint: 1, c: [-20.4, 105.8, 8.4], r: [2.3, 2.6, 2.2], col: GOLD, m: 1 },
    { ...H, paint: 1, c: [-21, 105.8, 8.8], r: [1.1, 2.2, 1.6], col: INK, m: 1 },
    { ...H, paint: 1, c: [-30, 102, 2.2], r: [1.3, 0.9, 0.9], col: INK, m: 1 },
    { ...H, paint: 1, a: [-31, 98.6, 0], b: [-19, 99.4, 6.8], ra: 0.7, rb: 0.6, col: INK, m: 1 },
    ...['shinN', 'shinF'].map((g, i) => ({ g, paint: 1, c: [2, 14, i ? -18 : 18], r: [14, 14, 12], col: DARK })),
    { g: 'club', paint: 1, c: [59, 13, 12], r: [2.2, 17, 17], rot: [0, -0.4, 0], col: PLATE_D },
    { g: 'club', paint: 1, c: [68, 13, 16], r: [2.2, 17, 17], rot: [0, -0.4, 0], col: PLATE_D },
  ] };
})();
