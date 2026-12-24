// tide_4a — hatchling of the moon serpent (tide_4x): a short body curled once round a pearl it will not share, chin propped on
// top of it, two mitten fins holding it. Horn buds, one violet and one aqua mane tuft, the adult's tide marks. Limbless. ~60 units.
// Units: forward is -x, y up (ground at 0), z towards the viewer. Same frame (span, cx, cy) as the adult.
(function () {
  const MAIN = '#17506a', DARK = '#0b2b40', BELLY = '#eef4f2', FIN = '#eef4f2', HORN = '#e2eaf4', VIOLET = '#ab98ff', AQUA = '#5eefd6', MOON = '#fff0c0', CRATER = '#e6cb86', INK = '#0c1828', MOUTH = '#a8405c';
  const D = Math.PI / 180, C = [-1, 17, 2], RC = 17;
  const nz = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (a, b, s) => a.map((v, i) => v + b[i] * (s == null ? 1 : s));
  const eul = (R) => [Math.atan2(R[2][1], R[2][2]), -Math.asin(Math.max(-1, Math.min(1, R[2][0]))), Math.atan2(R[1][0], R[0][0])];
  const axes = (X, Z) => { X = nz(X); Z = nz(add(Z, X, -dot(Z, X))); const Y = cross(Z, X); return eul([[X[0], Y[0], Z[0]], [X[1], Y[1], Z[1]], [X[2], Y[2], Z[2]]]); };
  const sw = (piv, ax, amp, ph, o) => ({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), ...o });
  const CAM = nz([-0.58, 0.14, 0.8]);
  // a flat fin from p along dir, broad face turned to the viewer
  const plume = (g, p, dir, len, wid, col) => ({ g, c: add(p, nz(dir), len * 0.85), r: [len, wid, 1.6], rot: axes(dir, CAM), col: col || FIN, k: 1 });
  // one turn round the pearl: angle th in the xz plane (0 = +x, 90 = towards the viewer), rising with th
  const T0 = 50, T1 = 390, N = 17, S = (T1 - T0) / N;
  const u = (th) => (th - T0) / (T1 - T0), rad = (th) => 4.4 + 3.2 * u(th);
  const hp = (th) => [C[0] + RC * Math.cos(th * D), 5 + 15 * u(th) ** 1.6, C[2] + RC * Math.sin(th * D)];
  const off = (th, o, y) => nz([Math.cos(th * D) * o, y, Math.sin(th * D) * o]).map((v) => v * rad(th));
  const ths = Array.from({ length: N }, (_, i) => T0 + i * S), top = hp(T1), nk = [16, 33, 5], hd = [0, 43, 0];
  const tl = [25, 5, 17], tip = [33, 11, 18];
  const parts = [
    // tail and fluke
    { g: 'tail', a: hp(T0), b: tl, ra: rad(T0), rb: 3.6, col: MAIN, k: 2 },
    { g: 'tail', a: tl, b: tip, ra: 3.6, rb: 2.2, col: MAIN, k: 2 },
    plume('fluke', tip, [0.35, 1, 0.1], 6.5, 3.2), plume('fluke', tip, [1, 0.35, 0.3], 5.5, 2.8),
    ...ths.map((th) => ({ a: hp(th), b: hp(th + S), ra: rad(th), rb: rad(th + S), col: MAIN, k: 3 })),
    // neck
    { g: 'neck', a: top, b: nk, ra: 7.6, rb: 7.6, col: MAIN, k: 4 },
    { g: 'neck', a: nk, b: hd, ra: 7.6, rb: 8.5, col: MAIN, k: 4 },
    // head
    { g: 'head', c: [-6, 45, 0], r: [15, 12.5, 13], col: MAIN, k: 3 },
    { g: 'head', a: [-13, 42, 0], b: [-24, 39.6, 0], ra: 8, rb: 5.4, col: MAIN, k: 4 },
    { g: 'jaw', a: [-9, 36, 0], b: [-21.5, 34.6, 0], ra: 5.6, rb: 3.6, col: MAIN, k: 1.6 },
    { g: 'head', a: [-21, 36.5, 4.4], b: [-21.6, 32.6, 4.6], ra: 1.3, rb: 0.3, col: '#ffffff', k: 0.4, m: 1 },
    // horn buds, ear frills, mane tufts
    { g: 'head', a: [-4, 55, 6], b: [3.2, 60.5, 8], ra: 3.3, rb: 1.3, col: HORN, k: 0.8, m: 1 },
    { g: 'ear', c: [7, 45, 13], r: [8.5, 4, 1.6], rot: [0.35, -0.4, 0.35], col: FIN, k: 0.8, m: 1 },
    plume('mane1', [4, 53, 1], [1, 0.55, 0.1], 9, 3.8, VIOLET), plume('mane2', [9, 46, 1], [1, 0.1, 0.2], 9, 3.8, AQUA),
    // eyes
    { g: 'head', c: [-13.5, 46.5, 9.6], r: [5.6, 5.8, 3.4], col: '#ffffff', k: 0.3, m: 1 },
    { g: 'head', a: [-18.5, 51.2, 8.6], b: [-9, 53, 9.4], ra: 1, rb: 1.7, col: DARK, k: 0.8, m: 1 },
    // the pearl (after the coil, so its edge stays crisp) and the mitten fins holding it
    { g: 'pearl', c: C, r: [14, 14, 14], col: MOON, k: 0.3 },
    ...[[[-1, -0.3, 0.26], 9, 3.4], [[-0.8, -0.95, 0.3], 7, 3]].map(([d, l, w]) => ({ ...plume('fin', [10.5, 27.5, 14], d, l, w), k: 0.3 })),
    // paint
    { g: 'jaw', paint: 1, c: [-15, 32.6, 0], r: [12, 3.4, 8], col: BELLY },
    // mouth lining, hidden until the jaws open
    { g: 'jaw', paint: 1, a: [-11, 40.5, 0], b: [-20.5, 38, 0], ra: 3.6, rb: 2.4, col: MOUTH },
    { g: 'head', paint: 1, a: [-13, 35, 0], b: [-21.5, 34.8, 0], ra: 3, rb: 2.4, col: MOUTH },
    { g: 'head', paint: 1, c: [-14.6, 46.2, 12.5], r: [3.9, 4.4, 2.6], col: AQUA, m: 1 },
    { g: 'head', paint: 1, c: [-15, 46.2, 13], r: [1.6, 3.6, 2.6], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-28.4, 42, 2.6], r: [1.2, 1, 1.1], col: INK, m: 1 },
    { g: 'pearl', paint: 1, c: [-9, 21, 10], r: [3.4, 3, 3], col: CRATER },
    { g: 'pearl', paint: 1, c: [-2, 17, 16], r: [2, 1.8, 3], col: CRATER },
    { g: 'neck', paint: 1, a: [17.5, 38, 11.5], b: [21, 33.5, 11.5], ra: 2.7, rb: 2.3, col: AQUA },
    ...[75, 115, 155].map((th) => ({ paint: 1, a: add(hp(th), off(th, 0.75, 0.75)), b: add(hp(th + 13), off(th + 13, 0.75, 0.75)), ra: 2.1, rb: 1.7, col: AQUA })),
    ...ths.filter((th, i) => i % 2 === 0 && th < 280).map((th) => ({ paint: 1, a: add(hp(th), off(th, 0.7, -0.75)), b: add(hp(th + 2 * S), off(th + 2 * S, 0.7, -0.75)), ra: rad(th) * 0.55, rb: rad(th + 2 * S) * 0.55, col: BELLY })),
  ];
  const HP = [8, 38, 2];
  const anim = {
    head: sw(HP, 'z', 0.07, 0), tail: sw(hp(T0), 'y', 0.18, 0.3), fluke: sw(tip, 'z', 0.35, -0.4, { up: 'tail' }),
    mane1: sw([4, 53, 1], 'z', 0.25, -0.3, { up: 'head' }), mane2: sw([9, 46, 1], 'z', 0.25, -0.9, { up: 'head' }),
    ear: sw([1, 43, 12], 'z', 0.2, -0.5, { up: 'head' }), fin: sw([12, 25, 13], 'z', 0.12, 0.6),
    jaw: { piv: [-8, 38, 0], ax: 'z', amp: 0, up: 'head' },
  };
  const st = (g, amp, up, d) => ({ piv: anim[g].piv, ax: 'z', amp, up, d }), neck = (amp) => ({ piv: top, ax: 'z', amp });
  // atk: rears back, then snaps forward over the pearl with open jaws
  const atk = {
    neck: neck(0.42), head: st('head', -0.62, 'neck', 0.05), jaw: st('jaw', 0.55, 'head', 0.06), mane1: st('mane1', 0.5, 'head', 0.09), mane2: st('mane2', 0.4, 'head', 0.14),
    ear: st('ear', 0.4, 'head', 0.11), tail: { ...st('tail', 0.3), ax: 'z', d: 0.06 }, fluke: st('fluke', 0.5, 'tail', 0.16),
  };
  // cast: head thrown up, frills flared, the pearl rolling in the coil
  const cast = {
    neck: neck(-0.1), head: st('head', -0.42, 'neck', 0.06), jaw: st('jaw', 0.6, 'head', 0.08), mane1: st('mane1', 0.6, 'head', 0.1), mane2: st('mane2', 0.3, 'head', 0.16),
    ear: st('ear', 0.5, 'head', 0.12), tail: st('tail', 0.35), fluke: st('fluke', 0.5, 'tail', 0.16), fin: st('fin', -0.5, undefined, 0.08), pearl: { piv: C, ax: 'z', amp: 0.8, d: 0.14 },
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 78, cx: 6, cy: 74, anim, atk, cast, parts };
})();
