// chime_2a 哨壳螺 — a quick little dune snail whose shell is coiled like a small brass horn, ending in an open bell
// that whistles over its head. Line features (2a, 2b, 2c): bronze horn with a cream lip and a rose throat, sand body,
// plum mask, rose skirt along the foot, two bronze-tipped feelers.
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
  // the coil: a flat spiral in the side plane, rising towards the viewer at its heart
  const C = [12, 31], N = 17, pt = (i) => { const u = i / N, t = Math.PI / 2 - (1 - u) * 9, r = 1.5 + 16.5 * u; return [C[0] + r * Math.cos(t), C[1] + r * Math.sin(t), 9 * (1 - u)]; };
  const coil = []; for (let i = 0; i < N; i++) coil.push({ g: 'shell', a: pt(i), b: pt(i + 1), ra: 3 + 4 * i / N, rb: 3 + 4 * (i + 1) / N, col: BRONZE, k: 0.5 });
  const band = (i) => ({ g: 'shell', paint: 1, a: pt(i), b: pt(i + 0.2), ra: 7.4, rb: 7.4, col: CREAM });
  const sway = (piv, ax, amp, ph = 0, f = 1, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  const SH = [10, 13, 0], BL = [10, 46, 0], HD = [-10, 12, 0], FE = [-27, 27, 5], TL = [22, 6, 0];
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 84, cy: 62, cx: 0,
    anim: {
      shell: sway(SH, 'z', 0.05), bell: sway(BL, 'z', 0.08, -0.7, 1, 'shell'), head: sway(HD, 'z', 0.07, -0.4),
      feel: { ...sway(FE, 'z', 0.2, -1, 1, 'head'), alt: 1 }, tail: sway(TL, 'y', 0.22, -0.6),
    },
    // tucks its head, then whips the whole shell over like a hammer: the bell comes down on the foe
    atk: { shell: { piv: SH, ax: 'z', amp: 0.45, wind: 0.8 }, bell: { piv: BL, ax: 'z', amp: 0.16, wind: 1.2, d: 0.05, up: 'shell' }, head: { piv: HD, ax: 'z', amp: 0.4, wind: 0.5, d: 0.02 },
      feel: { piv: FE, ax: 'z', amp: -0.6, d: 0.08, up: 'head' }, tail: { piv: TL, ax: 'z', amp: 0.5, d: 0.08 } },
    // stretches up and whistles: bell thrown high, feelers spread
    cast: { shell: { piv: SH, ax: 'z', amp: -0.16 }, bell: { piv: BL, ax: 'z', amp: -0.34, wind: 0.8, d: 0.04, up: 'shell' }, head: { piv: HD, ax: 'z', amp: -0.26, d: 0.02 },
      feel: { piv: FE, ax: 'x', amp: 0.6, d: 0.06, up: 'head' }, tail: { piv: TL, ax: 'z', amp: 0.4, d: 0.06 } },
    parts: [
    // foot, tail, neck, head
    { a: [-14, 7, 0], b: [22, 7, 0], ra: 9, rb: 8, col: SAND, k: 4 },
    { g: 'tail', a: [22, 6, 0], b: [48, 3.5, 0], ra: 8, rb: 1.2, col: SAND, k: 4 },
    { g: 'head', a: [-10, 10, 0], b: [-24, 21, 0], ra: 9, rb: 8, col: SAND, k: 5 },
    { g: 'head', c: [-28, 23, 0], r: [12, 8.6, 9.4], rot: [0, 0, 0.12], col: SAND, k: 4 },
    { g: 'head', a: [-26, 29, 4.6], b: [-15, 33, 6.5], ra: 3.4, rb: 0.8, col: PLUM, k: 1.2, m: 1 },
    { g: 'feel', a: [-27, 28, 5], b: [-35, 37, 10], ra: 3, rb: 2.4, col: SAND, k: 2, m: 1 },
    { g: 'feel', a: [-35, 37, 10], b: [-34, 50, 13], ra: 2.9, rb: 0.7, col: BRONZE, k: 0.6, m: 1 },
    // rose skirt: scalloped flaps along the foot
    ...[-15, 0, 15].map((x, i) => ({ c: [x, 3.6, 7.6], r: [10, 3.6, 6.4 - i * 0.6], rot: [0.3, 0, 0], col: ROSE, k: 1.6, m: 1 })),
    { g: 'head', c: [-31.5, 23.6, 7.2], r: [4.4, 3.6, 3.2], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-37, 26.6, 5.5], b: [-23, 30.6, 8.4], ra: 1.5, rb: 2.6, col: PLUM, k: 0.8, m: 1 },
    { g: 'shell', c: [C[0], C[1], -1], r: [16, 16, 6], col: DARK, k: 0.6 },
    ...coil,
    { g: 'bell', a: pt(N), b: [0, 53, 1], ra: 7, rb: 6.4, col: BRONZE, k: 2 },
    ...bell('bell', [-15, 65, 6], [-0.72, 0.5, 0.45], 17),
    band(10.8), band(13.3), band(15.8),
    { g: 'head', paint: 1, c: [-40, 17, 0], r: [12, 4.6, 12], col: CREAM },
    { g: 'head', paint: 1, c: [-32.4, 23.2, 9], r: [2.4, 3.2, 2.6], col: ROSE, m: 1 },
    { g: 'head', paint: 1, c: [-32.8, 23.2, 9.6], r: [1.1, 2.3, 1.8], col: INK, m: 1 },
    { g: 'tail', paint: 1, c: [44, 4, 0], r: [8, 8, 8], col: ROSE },
  ] };
  // built at a comfortable size, then shrunk: the first stage stands about 62 units tall next to its later selves
  const S = 0.77, M = globalThis.MODEL, sc = (v) => v.map((x) => x * S);
  for (const q of M.parts) { for (const f of ['a', 'b', 'c', 'r']) if (q[f]) q[f] = sc(q[f]); if (q.ra) { q.ra *= S; q.rb *= S; } q.k = (q.k == null ? 3 : q.k) * S; }
  for (const clip of ['anim', 'atk', 'cast']) for (const g of Object.values(M[clip])) g.piv = sc(g.piv);
})();
