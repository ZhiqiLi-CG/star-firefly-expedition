// rock_1c 引途磐王 — the ibex king (stage c, ~125 units): rearing on its hind legs, massive curled horns of amber crystal,
// a mane of slate shards from nape to rump, a slate gorget on the chest, stone bracers, long beard, amber way-marks.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#a45a26', DARK = '#62341a', BELLY = '#f6e6c6', STONE = '#4c5676', AMBER = '#ffb630', AMBER_D = '#e0841c', INK = '#10183a';
  // amber crystal horn: curls up, back, down past the ear and forward along the cheek
  const H = [], HR = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10, th = (144 - 285 * t) * Math.PI / 180, R = 17.5 - 7 * t; H.push([-17 + R * Math.cos(th), 106 + R * Math.sin(th), 5 + 7.5 * t]); HR.push(6.4 - 5.2 * t); }
  const leg = (g, z, up, kn, hf) => [
    { g, a: [-20, 72, z], b: up, ra: 7.6, rb: 4.8, col: MAIN, k: 4 },
    { g: g + 'Shin', a: up, b: kn, ra: 4.6, rb: 3.8, col: MAIN, k: 1.5 },
    { g: g + 'Shin', c: [(up[0] + kn[0]) / 2, (up[1] + kn[1]) / 2, z], r: [4.9, 8.2, 5], rot: [0, 0, Math.atan2(up[0] - kn[0], kn[1] - up[1]) + Math.PI], col: STONE, k: 0.3 },
    { g: g + 'Shin', c: hf, r: [4.6, 3.1, 4], rot: [0, 0, 0.4], col: STONE, k: 0.8 },
  ];
  const parts = [
    // rearing body: tilted torso, deep chest, heavy hips, thick neck, head, muzzle, beard, ears
    { g: 'body', c: [6, 56, 0], r: [27, 21, 16], rot: [0, 0, -0.65], col: MAIN, k: 4 },
    { g: 'body', c: [-16, 76, 0], r: [20, 21, 17], col: MAIN, k: 8 },
    { g: 'hl', c: [21, 40, 0], r: [15, 16, 13.5], col: MAIN, k: 6 },
    { g: 'neck', a: [-19, 86, 0], b: [-27, 102, 0], ra: 13, rb: 8.5, col: MAIN, k: 6 },
    { g: 'head', c: [-32, 108, 0], r: [11, 9.5, 8.8], col: MAIN, k: 4 },
    { g: 'head', a: [-38, 106, 0], b: [-50, 100, 0], ra: 7.4, rb: 4.8, col: MAIN, k: 4 },
    { g: 'beard', a: [-43, 98, 0], b: [-41, 84, 0], ra: 3.6, rb: 0.8, col: DARK, k: 1.5 },
    { g: 'ear', c: [-21, 111, 8], r: [6.5, 2.6, 1.8], rot: [0, -0.45, 0.35], col: DARK, k: 1.5, m: 1 },
    // massive curled amber-crystal horns
    ...H.slice(0, -1).map((a, i) => ({ g: 'head', a, b: H[i + 1], ra: HR[i], rb: HR[i + 1], col: AMBER, k: 0.9, m: 1 })),
    // mane of slate shards, nape → rump
    { g: 'neck', a: [-22, 102, 0], b: [-12, 117, 0], ra: 4.6, rb: 0.6, col: STONE, k: 0.8 },
    { g: 's1', a: [-14, 92, 0], b: [0, 107, 0], ra: 5.4, rb: 0.6, col: STONE, k: 0.8 },
    { g: 's2', a: [-6, 82, 0], b: [10, 95, 0], ra: 5.6, rb: 0.6, col: STONE, k: 0.8 },
    { g: 's3', a: [5, 73, 0], b: [21, 82, 0], ra: 5.2, rb: 0.6, col: STONE, k: 0.8 },
    { g: 's4', a: [15, 65, 0], b: [29, 70, 0], ra: 4.4, rb: 0.5, col: STONE, k: 0.8 },
    { g: 's5', a: [25, 56, 0], b: [36, 58, 0], ra: 3.4, rb: 0.4, col: STONE, k: 0.8 },
    // forelegs raised (near one higher), stone bracers
    ...leg('near', 12, [-38, 72, 13], [-41, 56, 13], [-40.6, 53, 13]),
    ...leg('far', -12, [-33, 62, -12], [-29, 47, -12], [-28.2, 44.4, -12]),
    // hind legs planted under the body
    { g: 'hl', c: [18, 32, 10], r: [13.5, 16, 9], rot: [0, 0, 0.3], col: MAIN, k: 6, m: 1 },
    { g: 'hl', a: [21, 22, 10], b: [28, 11, 10], ra: 6.4, rb: 4.2, col: MAIN, k: 2.5, m: 1 },
    { g: 'hl', a: [28, 11, 10], b: [18, 4.5, 10], ra: 4.2, rb: 3.7, col: MAIN, k: 1.5, m: 1 },
    { g: 'hl', c: [26, 11, 10], r: [5, 7, 5.2], rot: [0, 0, 0.6], col: STONE, k: 0.3, m: 1 },
    { c: [16.5, 3.2, 10], r: [5.8, 3.3, 5.2], col: STONE, k: 0.8, m: 1 },
    { g: 'tail', a: [32, 44, 0], b: [41, 53, 0], ra: 4.2, rb: 1.4, col: DARK, k: 2 },
    // fierce eyes + heavy brow
    { g: 'head', c: [-35, 110.4, 6.6], r: [4.4, 3.1, 3], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-41.5, 111.8, 7.2], b: [-28, 116.5, 7.8], ra: 1.8, rb: 2.7, col: DARK, k: 1.2, m: 1 },
    // paint: underside, throat, jaw, iris, bar pupil, nostril, mouth
        { g: 'neck', paint: 1, c: [-28, 84, 0], r: [7, 17, 10], rot: [0, 0, 0.45], col: BELLY },
    { g: 'body', paint: 1, c: [18, 71, 0], r: [27, 6, 18], rot: [0, 0, -0.65], col: DARK },
    { g: 'head', paint: 1, c: [-45, 98, 0], r: [10, 3.4, 7], rot: [0, 0, 0.35], col: BELLY },
    { g: 'head', paint: 1, c: [-36.4, 110.3, 9.4], r: [2.7, 2.6, 2], col: AMBER, m: 1 },
    { g: 'head', paint: 1, c: [-36.7, 110.3, 10], r: [2.3, 0.8, 1.5], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-50, 101.5, 3.4], r: [1, 0.8, 1.3], col: INK, m: 1 },
    { g: 'head', paint: 1, a: [-50.6, 97.8, 2.8], b: [-42, 98.8, 6], ra: 0.55, rb: 0.55, col: INK, m: 1 },
    // facet bands on the horns
    ...[2, 4, 6, 8].map((i) => ({ g: 'head', paint: 1, c: H[i], r: [1, HR[i] + 1.2, HR[i] + 1.2], rot: [0, 0, Math.atan2(H[i + 1][1] - H[i - 1][1], H[i + 1][0] - H[i - 1][0])], col: AMBER_D, m: 1 })),
    // amber way-marks on the flank
    { g: 'body', paint: 1, a: [9, 66, 15.6], b: [0, 64, 16.6], ra: 1.9, rb: 1.9, col: AMBER, m: 1 },
    { g: 'body', paint: 1, a: [0, 64, 16.6], b: [5, 55, 16.6], ra: 1.9, rb: 1.9, col: AMBER, m: 1 },
  ];
  // idle motion; rest(): with a phase offset, the bias keeps PHASE=0 at the still pose
  const rest = (a) => ({ ...a, bias: -a.amp * Math.sin(a.ph || 0) });
  const anim = {
    neck: { piv: [-17, 84, 0], ax: 'z', amp: 0.04 },
    head: rest({ piv: [-26, 101, 0], ax: 'z', amp: 0.08, ph: -0.5, up: 'neck' }),
    ear: { piv: [-26.5, 109, 6], ax: 'z', amp: 0.25, f: 2, up: 'head' },
    beard: rest({ piv: [-43, 99, 0], ax: 'z', amp: -0.16, ph: -0.8, up: 'head' }),
    // raised forelegs strike the air in turn
    near: { piv: [-20, 72, 12], ax: 'z', amp: 0.08 }, nearShin: { piv: [-38, 72, 13], ax: 'z', amp: 0.28, up: 'near' },
    far: { piv: [-20, 72, -12], ax: 'z', amp: -0.08 }, farShin: { piv: [-33, 62, -12], ax: 'z', amp: -0.28, up: 'far' },
    tail: rest({ piv: [32, 44, 0], ax: 'z', amp: -0.2, ph: -0.6 }),
  };
  // attack: the king comes crashing down from his rear — whole upper body falls forward off the hips, crystal horns first, forelegs punching out
  const spines = (amp, up) => Object.fromEntries([[-14, 92], [-6, 82], [5, 73], [15, 65], [25, 56]].map(([x, y], i) => ['s' + (i + 1), { piv: [x, y, 0], ax: 'z', amp, d: 0.02 + 0.04 * i, up }]));
  const atk = {
    hl: { piv: [18, 5, 0], ax: 'z', amp: 0.16 }, tail: { piv: [32, 44, 0], ax: 'z', amp: 0.5, d: 0.05, up: 'hl' },
    body: { piv: [20, 42, 0], ax: 'z', amp: 0.32, up: 'hl' }, ...spines(-0.2, 'body'),
    near: { piv: [-20, 72, 12], ax: 'z', amp: -0.2, up: 'body' }, nearShin: { piv: [-38, 72, 13], ax: 'z', amp: -0.95, d: 0.05, up: 'near' },
    far: { piv: [-20, 72, -12], ax: 'z', amp: -0.2, up: 'body' }, farShin: { piv: [-33, 62, -12], ax: 'z', amp: -0.3, d: 0.11, up: 'far' },
    neck: { piv: [-17, 84, 0], ax: 'z', amp: 0.3, up: 'body', d: 0.03 },
    head: { piv: [-26, 101, 0], ax: 'z', amp: 0.5, d: 0.06, up: 'neck' },
    ear: { piv: [-26.5, 109, 6], ax: 'z', amp: -0.3, d: 0.13, up: 'head' },
    beard: { piv: [-43, 99, 0], ax: 'z', amp: -0.8, d: 0.17, up: 'head' },
  };
  // cast: stands to full height, chest and forelegs flung open, head thrown back, the slate mane fanned out
  const cast = {
    body: { piv: [20, 42, 0], ax: 'z', amp: -0.28 }, ...spines(0.5, 'body'), tail: { piv: [32, 44, 0], ax: 'z', amp: 0.5, d: 0.12 },
    near: { piv: [-20, 72, 12], ax: 'z', amp: -0.4, up: 'body' }, nearShin: { piv: [-38, 72, 13], ax: 'z', amp: -0.6, d: 0.05, up: 'near' },
    far: { piv: [-20, 72, -12], ax: 'z', amp: -0.3, up: 'body' }, farShin: { piv: [-33, 62, -12], ax: 'z', amp: -0.9, d: 0.1, up: 'far' },
    neck: { piv: [-17, 84, 0], ax: 'z', amp: -0.05, up: 'body' },
    head: { piv: [-26, 101, 0], ax: 'z', amp: -0.4, d: 0.06, up: 'neck' },
    ear: { piv: [-26.5, 109, 6], ax: 'z', amp: -0.3, d: 0.05, up: 'head' },
    beard: { piv: [-43, 99, 0], ax: 'z', amp: 0.7, d: 0.14, up: 'head' },
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 66, cx: 0, anim, atk, cast, parts };
})();
