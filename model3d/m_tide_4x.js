// tide_4x — guardian sea-serpent wound round the moon: its body spirals once round a great pale moon, the tail dives into a
// whirlpool, the neck rears up over the moon into a horned head with a flowing fin mane and great swept fins.
// Signature features: the moon held in the coil, silver crescent horns, the aqua fin mane. Limbless. ~130 units tall.
// Units: forward is -x, y up (base at 0), z towards the viewer.
(function () {
  const MAIN = '#17506a', DARK = '#0b2b40', BELLY = '#eef4f2', FIN = '#eef4f2', HORN = '#e2eaf4', VIOLET = '#ab98ff', AQUA = '#5eefd6', MOON = '#fff0c0', CRATER = '#e6cb86', SEA = '#2f86a8', FOAM = '#effcff', INK = '#0c1828';
  const D = Math.PI / 180, C = [12, 62, -4], RC = 36;
  const nz = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (a, b, s) => a.map((v, i) => v + b[i] * (s == null ? 1 : s));
  const eul = (R) => [Math.atan2(R[2][1], R[2][2]), -Math.asin(Math.max(-1, Math.min(1, R[2][0]))), Math.atan2(R[1][0], R[0][0])];
  // rotation whose local x is X and local z is (roughly) Z
  const axes = (X, Z) => { X = nz(X); Z = nz(add(Z, X, -dot(Z, X))); const Y = cross(Z, X); return eul([[X[0], Y[0], Z[0]], [X[1], Y[1], Z[1]], [X[2], Y[2], Z[2]]]); };
  const CAM = nz([-0.58, 0.14, 0.8]);
  // a flat fin/plume from p along dir, broad face turned to the viewer
  const plume = (p, dir, len, wid, col) => ({ c: add(p, nz(dir), len), r: [len, wid, 1.8], rot: axes(dir, CAM), col: col || FIN, k: 1.4 });
  // helix round the moon: angle th in the xz plane (0 = +x, 90 = towards the viewer), height rising with th
  const T0 = 30, T1 = 450, hy = (th) => 30 + (th - T0) * (58 / (T1 - T0));
  const hp = (th) => [C[0] + RC * Math.cos(th * D), hy(th), C[2] + RC * Math.sin(th * D)];
  const rad = (th) => 7 + (th - T0) * (4.5 / (T1 - T0));
  // grow the head 1.3x about the back of the skull (z = 0 keeps mirrored parts symmetric)
  const P = [-30, 117, 0], HS = 1.3, sp = (v) => P.map((q, i) => q + (v[i] - q) * HS);
  const big = (o) => { const q = { ...o }; if (q.c) { q.c = sp(q.c); q.r = q.r.map((v) => v * HS); } if (q.a) { q.a = sp(q.a); q.b = sp(q.b); q.ra *= HS; q.rb *= HS; } if (q.k) q.k *= HS; return q; };
  // belly line: below and outward of the coil axis
  const bel = (th) => nz([Math.cos(th * D) * 0.75, -0.66, Math.sin(th * D) * 0.75]).map((v) => v * rad(th));
  // tide-mark line: above and outward of the coil axis
  const sid = (th) => nz([Math.cos(th * D) * 0.6, 0.8, Math.sin(th * D) * 0.6]).map((v) => v * rad(th));
  const coil = [];
  for (let th = T0; th < T1; th += 15) coil.push({ a: hp(th), b: hp(th + 15), ra: rad(th), rb: rad(th + 15), col: MAIN, k: 5 });
  const top = hp(T1);
  const sail = (th, h) => { const p = hp(th); return plume(add(p, [0, rad(th) * 0.6, 0]), [Math.sin(th * D) * 0.9, 1, -Math.cos(th * D) * 0.9], h, 4.5); };
  const parts = [
    // whirlpool sea
    { c: [18, 2.5, 8], r: [42, 2.5, 28], col: SEA, k: 1.5 },
    // the moon
    { c: C, r: [24, 24, 24], col: MOON, k: 0.5 },
    // tail rising out of the sea into the coil, fluke breaking the surface
    { a: [40, 3, 22], b: hp(T0), ra: 4, rb: rad(T0), col: MAIN, k: 3 },
    { a: [40, 3, 22], b: [46, 8, 30], ra: 4, rb: 2.6, col: MAIN, k: 2 },
    plume([46, 8, 30], [0.25, 1, 0.1], 7, 3.2), plume([46, 8, 30], [-0.6, 0.8, 0.2], 5.5, 2.6),
    ...coil,
    // neck rearing up over the moon
    { a: top, b: [-10, 102, 22], ra: rad(T1), rb: 10.8, col: MAIN, k: 4 },
    { a: [-10, 102, 22], b: [-24, 114, 11], ra: 10.8, rb: 10.4, col: MAIN, k: 4 },
    { a: [-24, 114, 11], b: [-32, 117, 3], ra: 10.4, rb: 10.4, col: MAIN, k: 4 },
    ...[
    // head (centred at z = 0 so it can be mirrored)
    { c: [-38, 118, 0], r: [14, 9.6, 9.8], rot: [0, 0, -0.08], col: MAIN, k: 4 },
    { a: [-45, 117, 0], b: [-63, 110.5, 0], ra: 7.2, rb: 4.4, col: MAIN, k: 4 },
    { a: [-37, 110, 0], b: [-58, 104.6, 0], ra: 5.2, rb: 3, col: MAIN, k: 2 },
    { a: [-55, 107.4, 3.5], b: [-55.8, 103, 3.6], ra: 1.3, rb: 0.2, col: '#ffffff', k: 0.4, m: 1 },
    // silver crescent horns, swept back
    { a: [-36, 126, 5.5], b: [-21, 136, 9], ra: 3.2, rb: 2.2, col: HORN, k: 1, m: 1 },
    { a: [-21, 136, 9], b: [-2, 137, 10], ra: 2.2, rb: 0.3, col: HORN, k: 0.8, m: 1 },
    // ear fins
    { c: [-25, 118, 9.5], r: [10, 3.6, 1.6], rot: [0.35, 0, 0.3], col: FIN, k: 1, m: 1 },
    // fin mane streaming back from the crown
    plume([-30, 126, 2], [1, 0.32, 0.18], 14, 4.6, VIOLET), plume([-24, 120, 8], [1, 0.08, 0.45], 15, 4.6, AQUA), plume([-14, 110, 16], [1, -0.1, 0.55], 13, 4.2, VIOLET),
    ].map(big),
    // great pectoral fins at the base of the neck
    plume([4, 96, 30], [0.9, 0.5, 0.35], 17, 6), plume([8, 92, 26], [1, 0.05, 0.2], 14, 4.6),
    // dorsal sails along the coil
    sail(150, 7), sail(240, 7.5), sail(330, 8),
    ...[
    // eyes: narrow, heavy brow
    { c: [-44.5, 120, 7.6], r: [5, 3.4, 3], col: '#ffffff', k: 0.6, m: 1 },
    { a: [-52, 121, 8.4], b: [-37, 125.4, 9.4], ra: 2, rb: 3, col: DARK, k: 1.2, m: 1 },
    // paint: throat and jaw, iris, pupil, nostrils, moon craters, tide marks along the back, foam
    { paint: 1, c: [-47, 105, 0], r: [13, 3.6, 8.5], rot: [0, 0, 0.22], col: BELLY },
    { paint: 1, c: [-46.4, 120, 10.5], r: [3, 3, 2], col: AQUA, m: 1 },
    { paint: 1, c: [-46.8, 120, 11.3], r: [0.9, 2.8, 2], col: INK, m: 1 },
    { paint: 1, c: [-62.2, 113, 3.4], r: [1.2, 1, 1.2], col: INK, m: 1 },
    ].map(big),
    // belly line continuing up the throat to the jaw
    ...[[top, [-10, 102, 22], rad(T1), 10.8], [[-10, 102, 22], [-24, 114, 11], 10.8, 10.4], [[-24, 114, 11], [-32, 117, 3], 10.4, 10.4]].map(([a, b, ra, rb]) => {
      const o = nz([-0.25, -0.72, 0.65]);
      return { paint: 1, a: add(a, o, ra), b: add(b, o, rb), ra: ra * 0.6, rb: rb * 0.6, col: BELLY };
    }),
    { paint: 1, c: [0, 68, 15], r: [5, 4, 4], col: CRATER },
    { paint: 1, c: [10, 54, 19], r: [3.4, 3, 4], col: CRATER },
    { paint: 1, c: [-6, 54, 10], r: [2.6, 2.4, 4], col: CRATER },
    ...[60, 90, 120, 400, 430].map((th) => ({ paint: 1, a: add(hp(th), sid(th)), b: add(hp(th + 10), sid(th + 10)), ra: 3.4, rb: 2.4, col: AQUA })),
    // pale belly stripe along the underside of the coil
    ...Array.from({ length: 14 }, (_, i) => T0 + i * 30).map((th) => ({ paint: 1, a: add(hp(th), bel(th)), b: add(hp(th + 30), bel(th + 30)), ra: rad(th) * 0.6, rb: rad(th + 30) * 0.6, col: BELLY })),
    { paint: 1, c: [40, 4.5, 20], r: [11, 2.5, 8], col: FOAM },
    { paint: 1, c: [-12, 4.5, 18], r: [13, 2.5, 7], col: FOAM },
  ];
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 78, cx: 6, cy: 74, parts };
})();
