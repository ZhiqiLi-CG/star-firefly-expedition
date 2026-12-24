// shade_4a 裹翼蝠崽 — the young of the hanging bat king shade_4x: a pup that hangs head-down from nothing, shut inside its own
// wings like a flower bud. Finger bones run up the petals to the clawed feet; two long ear tips and ONE moon-coloured eye show
// below the collar (the far wrist covers the other). Opened, the wings are a flat void inside with a first pale crescent.
// About 90 units from toes (top) to ear tips (bottom). Forward is -x, y up, z towards the viewer.
(function () {
  const WING = '#51457a', WING2 = '#43386a', RIB = '#8a80a8', FUR = '#9a93ad', DARK = '#2b2347', VOID = '#120d22', BONE = '#efe8d8', MOON = '#fff0a6', INK = '#0f0b1e';
  const sub = (a, b) => a.map((x, i) => x - b[i]), add = (a, b, s = 1) => a.map((x, i) => x + b[i] * s), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const orient = (X, N) => { X = unit(X); N = unit(add(N, X, -dot(N, X))); const Z = crs(X, N); return [Math.atan2(N[2], Z[2]), Math.asin(-X[2]), Math.atan2(X[1], X[0])]; };
  // point at azimuth th around the hanging axis (0 = straight ahead, + = towards the viewer), distance r, height y
  const P = (th, r, y) => [-r * Math.cos(th), y, r * Math.sin(th)];
  // a wing petal: flat plate leaning in towards the feet, its inside painted as void, finger bones laid on the outside
  const petal = (g, th, r0, w, col, ribs) => {
    const lo = P(th, r0, 27), hi = P(th, r0 * 0.3, 70), c = add(lo, sub(hi, lo), 0.46), U = unit(sub(hi, lo)), rad = P(th, 1, 0), N = unit(add(rad, U, -dot(rad, U))), S = crs(U, N), rot = orient(U, N);
    const at = (u, s, n) => add(add(add(c, U, u), S, s), N, n);
    return [
      { g, c: at(-6, 0, 0), r: [17.5, 3.4, w], rot, col, k: 0.4 },
      { g, c: at(7, 0, 0), r: [21, 2.8, w * 0.66], rot, col, k: 5 },
      { g, a: at(12, 0, 0), b: at(29, 0, 6), ra: 3.2, rb: 0.6, col, k: 2 }, // finger tip flaring off the bud like a sepal
      { g, paint: 1, c: at(-5, 0, -4), r: [16, 3.9, w * 0.93], rot, col: VOID }, { g, paint: 1, c: at(7, 0, -4), r: [20, 3.7, w * 0.64], rot, col: VOID },
      // first pale crescent inside the two front petals
      ...(ribs.length && g[1] === 'f' ? [{ g, paint: 1, c: at(-7, 0, -5), r: [6.5, 5, 6.5], rot, col: MOON }, { g, paint: 1, c: at(-4, g[0] === 'n' ? 2.4 : -2.4, -5), r: [6, 5.4, 6], rot, col: VOID }] : []),
      ...ribs.map((s) => ({ g, a: at(-19, s * w * 0.42, 2.6), b: at(23, s * w * 0.1, 3), ra: 1.7, rb: 0.9, col: RIB, k: 0.3 })),
    ]; };
  const FACE = 0.62, h = (d, r, y) => P(FACE + d, r, y);           // the face is turned a little to the viewer
  const HC = h(0, 2.5, 24), TOP = [0, 80, 0], NK = [0, 34, 0];
  const NB = P(2.9, 13, 40), NF = P(1.9, 17, 40), FB = P(-2.5, 13, 40), FF = P(-0.95, 16, 40);
  const hang = 'sway';
  const Y = (piv, amp, up, e) => ({ piv, ax: 'y', amp, up, ...e }), Z = (piv, amp, up, e) => ({ piv, ax: 'z', amp, up, ...e }), X = (piv, amp, up, e) => ({ piv, ax: 'x', amp, up, ...e });
  const EN = h(0.75, 6.5, 17), EF = h(-0.75, 6.5, 17);

  const anim = {
    sway: Z(TOP, 0.075), head: Y(NK, 0.08, hang, { ph: -0.8, bias: -0.03 }),
    earN: X(EN, 0.16, 'head', { f: 2 }), earF: X(EF, -0.16, 'head', { f: 2, ph: -0.7 }),
    nb: Y(NB, 0.03, hang, { ph: -1.2 }), nf: Y(NF, 0.05, 'nb', { ph: -1.5, bias: 0.01 }),
    fb: Y(FB, -0.015, hang, { ph: -1.2, bias: 0.015 }), ff: Y(FF, -0.02, 'fb', { ph: -1.5, bias: 0.03 }),
  };
  // strike: swings back on its feet like a pendulum, then whips forward and rakes with the thumb hook of the near wing
  const atk = {
    sway: Z(TOP, -0.62, null, { wind: 0.7, rebound: 0.25 }), head: Z(NK, -0.25, hang, { d: 0.06 }),
    earN: Z(EN, 0.5, 'head', { d: 0.1 }), earF: Z(EF, 0.5, 'head', { d: 0.12 }),
    nb: Z([0, 66, 14], -1.15, hang, { d: 0.05, wind: 0.5 }), nf: Y(NF, 0.6, 'nb', { d: 0.02, wind: 0 }),
    fb: Y(FB, -0.12, hang, { d: 0.04, wind: 0 }), ff: Y(FF, -0.15, 'fb', { d: 0.08, wind: 0 }),
  };
  // cast: the bud bursts open; both wings spread flat, void side out, and the bare face stares
  const cast = {
    sway: Z(TOP, 0.14, null, { wind: 0.4 }), head: X(NK, 0.05, hang),
    earN: X(EN, -0.45, 'head', { d: 0.06 }), earF: X(EF, 0.45, 'head', { d: 0.06 }),
    nb: Y(NB, 1.15, hang, { wind: 0.06 }), nf: Y(NF, 1.1, 'nb', { d: 0.05, wind: 0.06 }),
    fb: Y(FB, -0.95, hang, { wind: 0.06 }), ff: Y(FF, -1.0, 'fb', { d: 0.05, wind: 0.06 }),
  };
  const foot = (z) => [
    { g: 'sway', a: [0, 60, z], b: [0.5, 75, z * 1.2], ra: 2.6, rb: 1.9, col: DARK, k: 1 },
    ...[-1, 1].flatMap((s) => [{ g: 'sway', a: [0.5, 75, z * 1.2], b: [s * 4, 79.5, z * 1.3], ra: 1.6, rb: 1.3, col: DARK, k: 0.6 }, { g: 'sway', a: [s * 4, 79.5, z * 1.3], b: [s * 1.2, 84, z * 1.3], ra: 1.4, rb: 0.4, col: BONE, k: 0.4 }]),
  ];
  const ear = (g, d) => { const a = h(d * 1.2, 8.5, 16), b = h(d * 1.45, 15, 4), c = h(d * 1.3, 15, -7); return [
    { g, a, b, ra: 5.8, rb: 4, col: WING2, k: 1.2 }, { g, a: b, b: c, ra: 4, rb: 0.6, col: WING2, k: 1 },
    { g, paint: 1, a: add(a, h(d * 0.4, 5, 0)), b: add(c, h(d * 0.4, 1.5, 2)), ra: 3.2, rb: 0.5, col: BONE },
  ]; };
  const hook = (g, th, r, y) => [{ g, c: P(th, r, y), r: [3.6, 3.4, 3.6], col: RIB, k: 0.8 }, { g, a: P(th, r + 1, y), b: P(th - 0.12, r + 4.5, y - 5), ra: 1.9, rb: 1.3, col: BONE, k: 0.4 }, { g, a: P(th - 0.12, r + 4.5, y - 5), b: P(th - 0.3, r + 2.5, y - 9.5), ra: 1.3, rb: 0.3, col: BONE, k: 0.4 }];
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 39, cx: 0, line: '#0f0b22', anim, atk, cast, parts: [
    // the small body inside
    { g: 'sway', a: [0, 60, 0], b: [0, 38, 0], ra: 5, rb: 8.5, col: FUR, k: 2 },
    ...foot(4), ...foot(-4),
    // head, upside down: brow at the bottom, muzzle tucked up under the collar
    { g: 'head', c: HC, r: [14, 12, 14], col: FUR, k: 3 },
    { g: 'head', c: h(0, 14, 29), r: [5, 3.6, 5], col: BONE, k: 1.5 },
    { g: 'head', c: h(0, 17.6, 28), r: [1.6, 1.4, 2], col: DARK, k: 0.4 },
    ...[0.2, -0.2].map((d) => ({ g: 'head', a: h(d, 16.5, 31), b: h(d, 17, 35), ra: 1.2, rb: 0.3, col: '#ffffff', k: 0.2 })),
    ...ear('earN', 0.8), ...ear('earF', -0.8),
    // wings: back petals first, then the far front petal, the near one lapped over it
    ...petal('nb', 2.3, 15, 15, WING2, [0]), ...petal('fb', -1.7, 14, 15, WING2, [0]),
    ...petal('ff', -0.1, 15, 15, WING2, [0.3]), ...petal('nf', 1.3, 19, 17, WING, [-1.3, 0, 1.3]),
    // far wrist flap: hangs lower than the collar and hides the far eye
    { g: 'ff', c: h(-0.47, 18.6, 28), r: [3.4, 16, 10.5], rot: [0.35, FACE - 0.52, 0], col: WING2, k: 5 },
    ...hook('nf', 1.75, 21, 28), ...hook('ff', -0.25, 20, 25),
    // eyes
    ...[0.42, -0.42].flatMap((d) => [
      { g: 'head', c: h(d, 14.2, 20), r: [3.4, 3.7, 5.2], rot: [d > 0 ? 0.45 : -0.45, FACE + d, 0], col: MOON, k: 0.4 },
      { g: 'head', a: h(d * 0.6, 15.8, 17.6), b: h(d * 1.85, 14, 14.2), ra: 1.8, rb: 2.5, col: DARK, k: 0.5 },
      { g: 'head', paint: 1, c: h(d * 0.95, 17.4, 20.6), r: [2.4, 3.6, 1.5], rot: [0, FACE + d, 0], col: INK },
    ]),
  ] };
})();
