// chime_2c 巨号螺皇 — a massive snail that carries a whole brass section: the great coil opens into one huge bell over its
// head, and two more horns grow out of the coil behind it, tall and small, graded like the pipes of an organ.
// Line features: bronze horns with cream lips and rose throats, sand body, plum mask, rose skirt, bronze-tipped feelers.
// New: three horns that move on their own, a crest of plum blades, a layered royal skirt, barbels at the chin.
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
  // the coil: a heavy spiral in the side plane, rising towards the viewer at its heart; its end is the great horn
  const C = [30, 47], N = 17, pt = (i) => { const u = i / N, t = Math.PI / 2 - (1 - u) * 9, r = 3 + 26 * u; return [C[0] + r * Math.cos(t), C[1] + r * Math.sin(t), 17 * (1 - u)]; };
  const rad = (i) => 5 + 7 * i / N, coil = []; for (let i = 0; i < N; i++) coil.push({ g: 'shell', a: pt(i), b: pt(i + 1), ra: rad(i), rb: rad(i + 1), col: BRONZE, k: 0.5 });
  const band = (i) => ({ g: 'shell', paint: 1, a: pt(i), b: pt(i + 0.2), ra: rad(i) + 0.6, rb: rad(i) + 0.6, col: CREAM });
  // a smaller horn: tube through the points q, with a cream ring round its neck
  const pipe = (g, q, ra, rb) => q.slice(1).map((p, i) => { const n = q.length - 1; return { g, a: q[i], b: p, ra: ra + (rb - ra) * i / n, rb: ra + (rb - ra) * (i + 1) / n, col: BRONZE, k: i ? 0.8 : 1.5 }; });
  const ring = (g, p, q, r) => ({ g, paint: 1, a: p, b: q, ra: r, rb: r, col: CREAM });
  const sway = (piv, ax, amp, ph = 0, f = 1, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  const SH = [28, 18, 0], B1 = [22, 77, 0], B2 = [46, 74, -4], B3 = [58, 58, 4], NK = [-22, 18, 0], HD = [-42, 42, 0], FE = [-52, 57, 7], BA = [-62, 38, 5], TL = [50, 9, 0];
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 84, cy: 62, cx: 3, pad: 6,
    anim: {
      shell: sway(SH, 'z', 0.018), b1: sway(B1, 'z', 0.05, -0.5, 1, 'shell'), b2: sway(B2, 'z', 0.07, -1.7, 1, 'shell'), b3: sway(B3, 'z', 0.1, -2.9, 1, 'shell'),
      neck: sway(NK, 'z', 0.03, -0.3), head: sway(HD, 'z', 0.06, -0.7, 1, 'neck'), feel: { ...sway(FE, 'z', 0.16, -1.2, 1, 'head'), alt: 1 }, barb: sway(BA, 'z', 0.2, -1.6, 1, 'head'), tail: sway(TL, 'y', 0.16, -0.6),
    },
    // heaves the whole brass section up, then ducks and rams the great bell over its head into the foe; the two small horns whip after it
    atk: {
      shell: { piv: SH, ax: 'z', amp: 0.34, wind: 0.4 }, b1: { piv: B1, ax: 'z', amp: 0.22, wind: 1.2, d: 0.03, up: 'shell' }, b2: { piv: B2, ax: 'z', amp: 0.5, wind: 0.4, d: 0.07, up: 'shell' }, b3: { piv: B3, ax: 'z', amp: 0.5, wind: 0.1, d: 0.11, up: 'shell' },
      neck: { piv: NK, ax: 'z', amp: 0.34, wind: 0.5, d: 0.01 }, head: { piv: HD, ax: 'z', amp: -0.12, wind: 0.8, d: 0.03, up: 'neck' }, feel: { piv: FE, ax: 'z', amp: -0.5, d: 0.08, up: 'head' }, barb: { piv: BA, ax: 'z', amp: -0.6, d: 0.1, up: 'head' }, tail: { piv: TL, ax: 'z', amp: 0.4, d: 0.08 },
    },
    // full chord: the three horns fan apart and sound together, head thrown up, feelers wide
    cast: {
      shell: { piv: SH, ax: 'z', amp: -0.04 }, b1: { piv: B1, ax: 'z', amp: 0.2, wind: 0.9, d: 0.02, up: 'shell' }, b2: { piv: B2, ax: 'z', amp: -0.1, wind: 1.5, d: 0.05, up: 'shell' }, b3: { piv: B3, ax: 'z', amp: -0.24, wind: 1, d: 0.08, up: 'shell' },
      neck: { piv: NK, ax: 'z', amp: -0.06 }, head: { piv: HD, ax: 'z', amp: -0.2, d: 0.03, up: 'neck' }, feel: { piv: FE, ax: 'x', amp: 0.6, d: 0.06, up: 'head' }, barb: { piv: BA, ax: 'z', amp: 0.5, d: 0.08, up: 'head' }, tail: { piv: TL, ax: 'z', amp: 0.35, d: 0.06 },
    },
    parts: [
    // broad foot, tail, thick neck, low heavy head
    { a: [-24, 15, 0], b: [48, 13, 0], ra: 20, rb: 15, col: SAND, k: 5 },
    { g: 'tail', a: [48, 9, 0], b: [88, 3.5, 0], ra: 12, rb: 1.4, col: SAND, k: 5 },
    { g: 'neck', a: [-22, 20, 0], b: [-42, 42, 0], ra: 19, rb: 14, col: SAND, k: 7 },
    { g: 'head', c: [-53, 47, 0], r: [18, 12, 13], rot: [0, 0, 0.12], col: SAND, k: 5 },
    // crown brow: two swept plum blades a side; the feelers
    { g: 'head', a: [-50, 56, 6], b: [-24, 67, 9], ra: 5, rb: 0.9, col: PLUM, k: 1.2, m: 1 },
    { g: 'head', a: [-46, 50, 11], b: [-24, 52, 19], ra: 4.4, rb: 0.8, col: PLUM, k: 1.2, m: 1 },
    { g: 'feel', a: [-52, 56, 7], b: [-67, 67, 15], ra: 3.8, rb: 3, col: SAND, k: 2, m: 1 },
    { g: 'feel', a: [-67, 67, 15], b: [-67, 90, 21], ra: 3.8, rb: 0.8, col: BRONZE, k: 0.6, m: 1 },
    { g: 'barb', a: [-63, 40, 6], b: [-70, 20, 9], ra: 3, rb: 0.7, col: BRONZE, k: 1, m: 1 },
    // royal skirt: an upper deep-rose layer over a lower rose one
    ...[-28, 0, 28].map((x, i) => ({ c: [x, 11, 15.5 - i], r: [21, 7, 7], rot: [0.4, 0, 0], col: DEEP, k: 0.5, m: 1 })),
    ...[-32, -8, 16, 40].map((x, i) => ({ c: [x, 5, 17.5 - i * 1.4], r: [15, 5, 10 - i], rot: [0.3, 0, 0], col: ROSE, k: 1.2, m: 1 })),
    { g: 'head', c: [-59, 48, 10], r: [5.2, 3.6, 3.6], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-68, 50.4, 7.5], b: [-46, 56.4, 12], ra: 2, rb: 3.8, col: PLUM, k: 0.8, m: 1 },
    // shell
    { g: 'shell', c: [C[0], C[1], -2], r: [26, 26, 10], col: DARK, k: 0.6 },
    ...coil,
    ...pipe('b2', [[42, 68, -4], [55, 86, -5], [56, 102, -4], [48, 113, -1]], 7, 6.6),
    ...bell('b2', [37, 124, 4], [-0.62, 0.55, 0.5], 18),
    ...pipe('b3', [[56, 56, 4], [72, 66, 5], [79, 78, 5]], 5.4, 4.8),
    ...bell('b3', [78, 93, 9], [-0.3, 0.72, 0.6], 12.5),
    { g: 'b1', a: [30, 76, 0], b: [12, 82, 2], ra: 12, rb: 12, col: BRONZE, k: 1 },
    ...bell('b1', [-14, 95, 11], [-0.76, 0.32, 0.5], 27),
    band(10.6), band(13), band(15.4), ring('b2', [55.5, 94, -4.5], [55.8, 97, -4.4], 7.6), ring('b3', [74, 69.5, 5], [75, 71, 5], 6),
    { g: 'neck', paint: 1, a: [-44, 16, 0], b: [-58, 34, 0], ra: 14, rb: 9, col: CREAM },
    { g: 'head', paint: 1, c: [-70, 38, 0], r: [18, 6.6, 15], col: CREAM },
    { g: 'head', paint: 1, c: [-60.4, 47.4, 12.4], r: [2.8, 3.6, 2.8], col: ROSE, m: 1 },
    { g: 'head', paint: 1, c: [-61, 47.4, 13], r: [1.2, 2.9, 2], col: INK, m: 1 },
    { g: 'tail', paint: 1, c: [82, 4, 0], r: [14, 12, 12], col: ROSE },
  ] };
})();
