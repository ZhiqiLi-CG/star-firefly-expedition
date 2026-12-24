// brawl_3a 踏风鸵 — a young runner bird that stands like a kick fighter: balanced on one heavy leg, the near leg chambered at
// chest height, the small wings held out as counterweights. Bare brick-red neck and legs, umber plumage, bone-coloured shin
// plates, and wind feathers swept back from both heels. The low bone nub on the brow is what grows into the helmet of 3b.
// ≈ 84 units tall. Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#513c46', DARK = '#33262f', SKIN = '#d9624c', DEEP = '#a8402f', BONE = '#f2dfbe', INK = '#1a1420', GOLD = '#ffc94a';
  const nz = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (...v) => [0, 1, 2].map((i) => v.reduce((s, p) => s + p[i], 0)), mul = (v, s) => v.map((x) => x * s);
  const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  // rotation laying a flat ellipsoid's long axis along u and its thin axis along n
  const orient = (u, n) => { u = nz(u); n = nz(n.map((x, i) => x - dot(n, u) * u[i])); const w = cross(u, n); return [Math.atan2(n[2], w[2]), Math.asin(-u[2]), Math.atan2(u[1], u[0])]; };
  const fea = (g, base, u, L, w, n, col, m) => ({ g, c: add(base, mul(nz(u), L / 2 - 1.5)), r: [L / 2, 1.7, w], rot: orient(u, n), col, k: 1, m });

  // one leg: feathered drumstick, bare shank with a bone shin plate, heavy foot with three clawed toes, wind feathers at the heel.
  // dir = direction of the toes in the side view, n groups so that the near leg can move
  const leg = (z, hip, hock, ank, dir, gU, gL, gT) => {
    const P = (p) => [p[0], p[1], z], t = [Math.cos(dir), Math.sin(dir), 0], up = [Math.sin(dir), -Math.cos(dir), 0], s = nz(add(P(ank), mul(P(hock), -1)));
    const front = [s[1], -s[0], 0], F = P(ank), toe = (l, dz) => add(F, mul(t, l), [0, 0, dz], mul(up, -0.9));
    return [
      { g: gU, a: P(hip), b: lerp(P(hip), P(hock), 0.62), ra: 9.4, rb: 5.6, col: MAIN, k: 3 },
      { g: gU, a: lerp(P(hip), P(hock), 0.62), b: P(hock), ra: 5, rb: 3.6, col: SKIN, k: 0.8 },
      ...[[-0.35, 15, BONE], [0.12, 18, BONE], [0.6, 13, SKIN]].map(([a, L, col], i) => fea(gL, add(P(hock), [0.5, 0, 0]), add([Math.cos(a), Math.sin(a), 0], [0, 0, (i - 1) * 0.1]), L, 2.7, [0, 0, 1], col, 0)),
      { g: gL, a: P(hock), b: F, ra: 3.7, rb: 3.1, col: SKIN, k: 1 },
      { g: gL, a: add(lerp(P(hock), F, 0.2), mul(front, 2.7)), b: add(lerp(P(hock), F, 0.84), mul(front, 2.2)), ra: 2.8, rb: 2.3, col: BONE, k: 0.3 },
      ...[[10, -7], [13.5, 0], [10, 7]].flatMap(([l, dz]) => [
        { g: gT, a: F, b: toe(l, dz), ra: 3.1, rb: 2, col: SKIN, k: 0.5 },
        { g: gT, a: toe(l + 0.6, dz * 1.05), b: add(toe(l + 6.2, dz * 1.2), mul(up, -0.7)), ra: 1.9, rb: 0.4, col: INK, k: 0.4 }]),
      { g: gT, a: F, b: add(F, mul(t, -5.5), mul(up, -0.8)), ra: 2.4, rb: 1, col: SKIN, k: 0.8 },
    ];
  };
  const HIP = [0, 42], HOCK = [-8, 28], ANK = [-30, 24];
  const S = [1, 54, 8.5], NB = [-8, 54, 0], HD = [-14, 75, 0], TB = [19, 53, 0], CR = [-9.5, 80, 0];
  const N = nz([-0.3, 0.35, 1]);
  const parts = [
    // body: deep chest, high rump
    { g: 'torso', c: [7, 48.5, 0], r: [16.5, 10, 10], rot: [0, 0, 0.16], col: MAIN, k: 4 },
    { g: 'torso', c: [-4, 49.5, 0], r: [10, 11, 9.8], col: MAIN, k: 6 },
    // feather collar, then the bare neck in an S
    { g: 'torso', c: [-8.5, 56, 0], r: [7, 4.4, 7.4], rot: [0, 0, 0.7], col: BONE, k: 0.8 },
    { g: 'neck', a: [-7, 54, 0], b: [-15, 62.5, 0], ra: 4.8, rb: 3.8, col: SKIN, k: 1 },
    { g: 'neck', a: [-15, 62.5, 0], b: [-12, 75, 0], ra: 3.8, rb: 3.6, col: SKIN, k: 3 },
    { g: 'head', c: [-15, 78.5, 0], r: [8.4, 5.9, 6], rot: [0, 0, 0.08], col: SKIN, k: 2 },
    // beak: strong wedge, separate lower half
    { g: 'head', a: [-21, 78, 0], b: [-31.5, 75.4, 0], ra: 3.5, rb: 0.9, col: BONE, k: 0.8 },
    { g: 'jaw', a: [-20, 74.7, 0], b: [-28.5, 73.9, 0], ra: 2.1, rb: 0.8, col: BONE, k: 0.5 },
    // brow nub, nape plumes
    { g: 'head', a: [-20.5, 82, 0], b: [-10, 87.4, 0], ra: 2, rb: 2.9, col: BONE, k: 0.8 },
    fea('crest', CR, [1, 0.3, 0], 27, 2.3, [0, 0, 1], DARK, 0),
    fea('crest', add(CR, [0, -2, 2]), [1, -0.12, 0.18], 22, 2, [0, 0, 1], DEEP, 1),
    // eyes under a hard brow
    { g: 'head', c: [-18, 79.2, 4.3], r: [3.4, 2.7, 2.2], col: '#ffffff', k: 0.5, m: 1 },
    { g: 'head', a: [-23.4, 80.3, 4.2], b: [-12.5, 83, 5.4], ra: 1.2, rb: 1.7, col: DARK, k: 0.7, m: 1 },
    // small balance wings
    ...[[0.72, 27, DARK], [0.45, 32, MAIN], [0.18, 30, DARK], [-0.1, 24, MAIN]].map(([a, L, col]) => fea('wing', add(S, [4, 1, 2]), [Math.cos(a), Math.sin(a), 0.5], L, 3.7, N, col, 1)),
    { g: 'wing', c: add(S, [5, 2.5, 3]), r: [9, 3, 6.2], rot: orient([1, 0.4, 0.45], N), col: MAIN, k: 1, m: 1 },
    // tail: short swept fan
    fea('tail', TB, [1, 0.62, 0], 23, 4.4, [0, 0, 1], DARK, 0),
    fea('tail', TB, [1, 0.25, 0.22], 23, 4.4, [0, 0, 1], MAIN, 1),
    ...leg(-6.5, [6, 43], [16, 24], [5, 3.6], Math.PI),
    ...leg(9, HIP, HOCK, ANK, 3.55, 'legU', 'legL', 'talon'),
    // paint: dark eye band, iris, pupil, nostril, neck rings, pale wing and tail tips
    { g: 'head', paint: 1, a: [-21, 78.8, 5.2], b: [-8, 79.4, 5.2], ra: 2.6, rb: 1.5, col: DARK, m: 1 },
    { g: 'head', paint: 1, c: [-18.4, 79.1, 5.7], r: [3, 2.3, 1.7], col: '#ffffff', m: 1 },
    { g: 'head', paint: 1, c: [-19, 79, 6], r: [1.9, 2.2, 1.7], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-19.4, 79, 6.3], r: [0.8, 1.7, 1.5], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-25, 77.8, 2.5], r: [1.1, 0.7, 1.2], col: INK, m: 1 },
    { g: 'neck', paint: 1, c: [-14.8, 63, 0], r: [6, 1.3, 6], rot: [0, 0, 0.35], col: DEEP },
    { g: 'neck', paint: 1, c: [-13.6, 68.5, 0], r: [6, 1.2, 6], rot: [0, 0, 0.1], col: DEEP },
    ...[[0.72, 27], [0.45, 32], [0.18, 30], [-0.1, 24]].map(([a, L]) => ({ g: 'wing', paint: 1, c: add(S, [4, 1, 2], mul(nz([Math.cos(a), Math.sin(a), 0.5]), L - 1)), r: [6, 6, 6], col: BONE, m: 1 })),
  ];
  const X = { neck: { piv: NB, ax: 'z' }, head: { piv: HD, ax: 'z', up: 'neck' }, jaw: { piv: [-18, 75.6, 0], ax: 'z', up: 'head' }, crest: { piv: CR, ax: 'z', up: 'head' },
    torso: { piv: [5, 43, 0], ax: 'z' }, wing: { piv: S, ax: 'x' }, tail: { piv: TB, ax: 'z' },
    legU: { piv: [...HIP, 9], ax: 'z' }, legL: { piv: [...HOCK, 9], ax: 'z', up: 'legU' }, talon: { piv: [...ANK, 9], ax: 'z', up: 'legL' } };
  const set = (o) => Object.fromEntries(Object.entries(o).map(([g, v]) => [g, { ...X[g], ...v }]));
  // idle: the guard never drops — chambered leg bobbing, neck counter-swaying, wings trimming the balance
  const anim = set({ torso: { amp: 0.025 }, neck: { amp: 0.07, ph: -0.3, up: 'torso' }, head: { amp: -0.08, ph: -0.6 }, jaw: { amp: 0 }, crest: { amp: 0.16, ph: -1.2 },
    wing: { amp: -0.22, ph: -0.4, up: 'torso' }, tail: { amp: 0.12, ph: -0.9, up: 'torso' }, legU: { amp: -0.05, ph: -0.2 }, legL: { amp: -0.09, ph: -0.8 }, talon: { amp: -0.14, ph: -1.4 } });
  for (const q of Object.values(anim)) q.bias = -q.amp * Math.sin(q.ph || 0);   // keeps the still pose at phase 0
  // atk: front thrust kick — knee drawn in, then hip, shank and sole unload one after the other while the body leans back
  const atk = set({ torso: { amp: -0.2 }, neck: { amp: 0.22, d: 0.05, up: 'torso' }, head: { amp: 0.12, d: 0.08 }, jaw: { amp: 0.3, d: 0.08, wind: 0 }, crest: { amp: -0.35, d: 0.15 },
    wing: { amp: -0.75, d: 0.04, up: 'torso' }, tail: { amp: -0.35, d: 0.12, up: 'torso' }, legU: { amp: -1.12, wind: -0.35 }, legL: { amp: 0.8, d: 0.04, wind: -0.75 }, talon: { amp: -1, d: 0.07, wind: 0.1 } });
  // cast: gale stomp — leg hauled up, then the foot is driven into the ground, wings thrown wide, neck low and screaming
  const cast = set({ torso: { amp: 0.14 }, neck: { amp: 0.3, d: 0.05, up: 'torso' }, head: { amp: -0.3, d: 0.08 }, jaw: { amp: 0.55, d: 0.09, wind: 0 }, crest: { amp: 0.4, d: 0.14 },
    wing: { amp: -0.95, d: 0.06, up: 'torso' }, tail: { amp: 0.4, d: 0.12, up: 'torso' }, legU: { amp: 0.46, wind: 1.3 }, legL: { amp: 0.86, d: 0.02, wind: 0.1 }, talon: { amp: -1.73, d: 0.04, wind: 0 } });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 66, cx: 4, cy: 60, anim, atk, cast, parts };
})();
