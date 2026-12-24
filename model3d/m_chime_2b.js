// chime_2b 号角螺 — the coil has sprung open: one long curved war horn sweeps up from the snail's back and over its head,
// and the body has reared up to carry it. Line features: bronze horn with a cream lip and rose throat, sand body, plum
// mask, rose skirt, bronze-tipped feelers. New: the reared neck with a cream banded front, a rose mantle frill, the great horn.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const SAND = '#eabf8c', CREAM = '#fff0d2', ROSE = '#e0708c', DEEP = '#b0466c', BRONZE = '#b8743a', DARK = '#7d452f', PLUM = '#4b2742', INK = '#1c1433';
  // a horn bell: p = centre of the mouth, dir = where it points, R = lip radius
  const bell = (g, p, dir, R) => {
    const l = Math.hypot(...dir), d = dir.map((v) => v / l), at = (s) => p.map((v, i) => v + d[i] * s), rot = [0, Math.asin(-d[2]), Math.atan2(d[1], d[0])];
    // the throat rings slide towards the camera side of the mouth, which makes the flat face read as a hollow
    const V = [-0.575, 0.14, 0.806], dv = V.reduce((s, v, i) => s + v * d[i], 0), deep = (f) => at(R * 0.16).map((v, i) => v + (V[i] - dv * d[i]) * f * R);
    return [
      { g, a: at(-R * 1.5), b: at(-R * 0.62), ra: R * 0.36, rb: R * 0.52, col: BRONZE, k: 2 },
      { g, c: at(-R * 0.3), r: [R * 0.3, R * 0.8, R * 0.8], rot, col: BRONZE, k: R * 0.3 },
      { g, c: at(0), r: [R * 0.14, R, R], rot, col: CREAM, k: 1 },
      { g, paint: 1, c: at(R * 0.16), r: [R * 0.22, R * 0.84, R * 0.84], rot, col: ROSE },
      { g, paint: 1, c: deep(0.3), r: [R * 0.24, R * 0.58, R * 0.58], rot, col: DEEP },
      { g, paint: 1, c: deep(0.5), r: [R * 0.26, R * 0.36, R * 0.36], rot, col: PLUM },
    ];
  };
  // the horn: a smooth curve from a tight curl low on the back, out behind, up and over the head
  const K = [[17, 27, 9], [24, 31, 10], [27, 24, 9], [20, 17, 6], [9, 21, 3], [10, 36, 1], [27, 43, 0], [44, 47, 0], [53, 62, 0], [49, 80, 1], [34, 93, 2], [15, 98, 4]];
  const N = 22, tube = [], rad = (u) => 2.4 + 6.6 * u, pt = (i) => {
    const f = (i / N) * (K.length - 1), j = Math.min(K.length - 2, Math.floor(f)), t = f - j, q = (n) => K[Math.max(0, Math.min(K.length - 1, n))];
    return [0, 1, 2].map((c) => { const [a, b, d, e] = [q(j - 1)[c], q(j)[c], q(j + 1)[c], q(j + 2)[c]]; return b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))); });
  };
  const grp = (i) => (i < 13 ? 'horn' : 'over');
  for (let i = 0; i < N; i++) tube.push({ g: grp(i), a: pt(i), b: pt(i + 1), ra: rad(i / N), rb: rad((i + 1) / N), col: BRONZE, k: 0.5 });
  const band = (i) => ({ g: grp(i), paint: 1, a: pt(i), b: pt(i + 0.3), ra: rad(i / N) + 0.6, rb: rad(i / N) + 0.6, col: CREAM });
  const sway = (piv, ax, amp, ph = 0, f = 1, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  const HO = [14, 24, 0], OV = pt(13), BL = [15, 98, 4], NK = [-6, 14, 0], HD = [-20, 52, 0], FE = [-29, 64, 5], TL = [28, 7, 0];
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 84, cy: 62, cx: 0,
    anim: {
      horn: sway(HO, 'z', 0.03), over: sway(OV, 'z', 0.04, -0.5, 1, 'horn'), bell: sway(BL, 'z', 0.07, -1, 1, 'over'),
      neck: sway(NK, 'z', 0.035, -0.3), head: sway(HD, 'z', 0.07, -0.8, 1, 'neck'), feel: { ...sway(FE, 'z', 0.2, -1.2, 1, 'head'), alt: 1 }, tail: sway(TL, 'y', 0.2, -0.6),
    },
    // swings the long horn overhead and down on the foe, leaning its neck back out of the way
    atk: {
      horn: { piv: HO, ax: 'z', amp: 0.76, wind: 0.3 }, over: { piv: OV, ax: 'z', amp: 0.14, wind: 1, d: 0.03, up: 'horn' }, bell: { piv: BL, ax: 'z', amp: 0.1, wind: 3, d: 0.06, up: 'over' },
      neck: { piv: NK, ax: 'z', amp: -0.22, wind: 0.6, d: 0.01 }, head: { piv: HD, ax: 'z', amp: 0.24, wind: 0.6, d: 0.03, up: 'neck' }, feel: { piv: FE, ax: 'z', amp: -0.6, d: 0.08, up: 'head' }, tail: { piv: TL, ax: 'z', amp: 0.5, d: 0.08 },
    },
    // leans back and sounds a call: the bell lifts to the sky, feelers spread wide
    cast: {
      horn: { piv: HO, ax: 'z', amp: -0.08 }, over: { piv: OV, ax: 'z', amp: -0.12, d: 0.02, up: 'horn' }, bell: { piv: BL, ax: 'z', amp: -0.4, wind: 0.6, d: 0.04, up: 'over' },
      neck: { piv: NK, ax: 'z', amp: -0.1 }, head: { piv: HD, ax: 'z', amp: -0.28, d: 0.03, up: 'neck' }, feel: { piv: FE, ax: 'x', amp: 0.7, d: 0.06, up: 'head' }, tail: { piv: TL, ax: 'z', amp: 0.4, d: 0.06 },
    },
    parts: [
    // foot, tail, reared neck, head
    { a: [-12, 8, 0], b: [28, 8, 0], ra: 12, rb: 9.5, col: SAND, k: 4 },
    { g: 'tail', a: [28, 7, 0], b: [64, 3.5, 0], ra: 9, rb: 1.2, col: SAND, k: 4 },
    { g: 'neck', a: [-6, 14, 0], b: [-14, 36, 0], ra: 12.5, rb: 10.5, col: SAND, k: 6 },
    { g: 'neck', a: [-14, 36, 0], b: [-22, 54, 0], ra: 10.5, rb: 8.5, col: SAND, k: 4 },
    { g: 'head', c: [-29, 58, 0], r: [14, 9, 9.6], rot: [0, 0, 0.1], col: SAND, k: 4 },
    { g: 'head', a: [-26, 65, 5], b: [-8, 71, 8], ra: 3.8, rb: 0.8, col: PLUM, k: 1.2, m: 1 },
    { g: 'feel', a: [-29, 64, 5], b: [-39, 75, 11], ra: 3, rb: 2.4, col: SAND, k: 2, m: 1 },
    { g: 'feel', a: [-39, 75, 11], b: [-37, 93, 15], ra: 3, rb: 0.7, col: BRONZE, k: 0.6, m: 1 },
    ...[-15, 4, 23].map((x, i) => ({ c: [x, 4, 10], r: [12.5, 4, 8.4 - i], rot: [0.3, 0, 0], col: ROSE, k: 1.6, m: 1 })),
    // mantle collar: two rose lobes where the horn is rooted
    { g: 'neck', c: [0, 30, 9], r: [9, 14, 3.4], rot: [0.2, 0.3, 0.3], col: ROSE, k: 1, m: 1 },
    { g: 'head', c: [-33, 58.6, 7.4], r: [4.6, 3.3, 3.2], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-40, 60.6, 5.4], b: [-23, 66, 8.8], ra: 1.7, rb: 3, col: PLUM, k: 0.8, m: 1 },
    ...tube,
    ...bell('bell', [-8, 103, 9], [-0.78, 0.2, 0.5], 21),
    band(8), band(11.6), band(15), band(18.4),
    { g: 'neck', paint: 1, a: [-24, 18, 0], b: [-30, 44, 0], ra: 9, rb: 7, col: CREAM },
    { g: 'head', paint: 1, c: [-43, 51.6, 0], r: [14, 5, 12], col: CREAM },
    { g: 'head', paint: 1, c: [-34, 58.2, 9.4], r: [2.5, 3.2, 2.6], col: ROSE, m: 1 },
    { g: 'head', paint: 1, c: [-34.5, 58.2, 10], r: [1.1, 2.6, 1.8], col: INK, m: 1 },
    { g: 'tail', paint: 1, c: [60, 4, 0], r: [11, 9, 9], col: ROSE },
  ] };
  // built at a comfortable size, then shrunk: the middle stage stands about 100 units tall
  const S = 0.82, M = globalThis.MODEL, sc = (v) => v.map((x) => x * S);
  for (const q of M.parts) { for (const f of ['a', 'b', 'c', 'r']) if (q[f]) q[f] = sc(q[f]); if (q.ra) { q.ra *= S; q.rb *= S; } q.k = (q.k == null ? 3 : q.k) * S; }
  for (const clip of ['anim', 'atk', 'cast']) for (const g of Object.values(M[clip])) g.piv = sc(g.piv);
})();
