// gear_4x 千钥守库者 — guardian of 锈环站: a colossal walking vault. Its body is one round vault door on three pillar legs; in the
// middle of the door sits a single great dial eye with a keyhole for a pupil, under two slanted shutter plates. A mane of giant keys
// fans out round the door, and the door's own bolt-bars slide out of sleeves as its arms.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Same span and view as gear_4a.
(function () {
  const STEEL = '#a9bccb', MID = '#7288a0', DARK = '#3f4d63', DEEP = '#2b3449', BRASS = '#d9a441', PALE = '#e3ebee', ORANGE = '#f26a2b', TEAL = '#38e2cf', INK = '#161c2e';
  const P = []; let g = '';
  const C = (a, b, ra, rb, col, k, o) => P.push(Object.assign({ g, a, b, ra, rb, col, k }, o));
  const E = (c, r, col, k, o) => P.push(Object.assign({ g, c, r, col, k }, o));
  const paint = (o) => P.push(Object.assign({ g, paint: 1 }, o));
  const M = { m: 1 };
  const Y = 80, add = (a, b, s = 1) => a.map((v, i) => v + b[i] * s);

  // three pillar legs
  const HF = [-2, 50, 25], KF = [-10, 27, 31];
  g = 'legF'; C(HF, KF, 15, 11, DARK, 1, M);
  g = ''; C(KF, [-9, 14, 31], 11.5, 12, STEEL, 0.8, M); E([-13, 6, 31], [17, 6.6, 14.5], DEEP, 0.6, M);
  C([30, 52, 0], [46, 28, 0], 16, 11, DARK, 1); C([46, 28, 0], [47, 14, 0], 11.5, 12, STEEL, 0.8); E([45, 6, 0], [17, 6.6, 14.5], DEEP, 0.6);

  // vault: deep drum behind, then the door in steps
  g = 'body';
  E([18, Y, 0], [32, 39, 39], DARK, 1);
  E([0, Y, 0], [17, 44, 44], MID, 1);
  E([-9, Y, 0], [8, 46, 46], BRASS, 0.5);
  E([-14, Y, 0], [7, 40, 40], STEEL, 0.5);
  g = 'dial'; E([-19, Y, 0], [5, 28, 28], DARK, 0.5);
  g = 'eye'; E([-22.5, Y, 0], [5.5, 18.5, 18.5], BRASS, 0.5);
  g = 'lid'; C([-28, Y + 9, 1.5], [-26, Y + 21, 25], 6.2, 7.2, DEEP, 0.5, M);

  // mane of keys: ring at the rim, teeth outward, each a little further down and back than the last
  const KEYS = [0, 0.41, 0.82, 1.23, 1.64], keyPiv = [];
  KEYS.forEach((t, i) => {
    g = 'key' + i;
    const o = i ? M : {}, lean = t * 1.08, d = [0.2, Math.cos(lean) * 0.98, Math.sin(lean) * 0.98], s = [0, -Math.sin(lean), Math.cos(lean)];
    const b = [2, Y + 46 * Math.cos(t), 46 * Math.sin(t)], L = i % 2 ? 27 : 32, col = i % 2 ? STEEL : BRASS; keyPiv.push(b);
    E(add(b, d, 4), [3.2, 9.4, 9.4], col, 0.5, o);
    C(add(b, d, 11), add(b, d, 11 + L), 3, 3, col, 0.6, o);
    [[L + 9, 10], [L + 1, 8]].forEach(([h, w]) => C(add(b, d, h), add(add(b, d, h), s, w), 2.7, 2.7, col, 0.5, o));
    paint(Object.assign({ c: add(b, d, 5), r: [9, 4.8, 4.8], col: DEEP }, o));
  });

  // arms: shoulder housing, upper strut, sleeve, and the bolt that slides out of it
  const S = [2, 78, 47], EL = [-2, 56, 66], F1 = [-26, 47, 64], F2 = [-46, 41, 62];
  g = 'arm'; E(S, [14, 15, 11], DARK, 0.6, M); C(S, EL, 8.5, 8.5, MID, 0.6, M);
  g = 'fore'; C(add(EL, [6, 2, 0]), F1, 12.5, 12.5, DARK, 0.6, M);
  g = 'bolt'; C(add(EL, [-4, -2, 0]), F2, 8.8, 8.8, STEEL, 0.5, M);
  [[7, 4], [-1, -9], [-8, 4]].forEach(([z, y]) => C(add(F2, [-3, y * 0.8, z]), add(F2, [-17, y * 0.9 - 4, z * 0.8]), 4.4, 2.2, BRASS, 0.5, M));

  // paint
  g = 'dial';
  for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4 + 0.39; paint({ a: [-22, Y + 21.4 * Math.cos(t), 21.4 * Math.sin(t)], b: [-22, Y + 25 * Math.cos(t), 25 * Math.sin(t)], ra: 1.7, rb: 1.7, col: i ? PALE : ORANGE }); }
  g = 'eye';
  paint({ c: [-27, Y, 0], r: [8, 13.6, 13.6], col: TEAL });
  paint({ c: [-28, Y + 2, 0], r: [8, 4.4, 4.4], col: INK });
  paint({ a: [-28, Y + 1, 0], b: [-28, Y - 9, 0], ra: 1.7, rb: 3.4, col: INK });
  g = 'bolt'; paint({ c: add(F2, [9, 3, 0]), r: [2.4, 16, 16], rot: [0, 0, 0.29], col: ORANGE, m: 1 });
  g = 'fore'; paint({ c: add(F1, [-4, -1.6, 0]), r: [3, 18, 18], rot: [0, 0, 0.36], col: BRASS, m: 1 });
  g = ''; paint({ c: [-10, 21, 31], r: [20, 2.6, 18], col: BRASS, m: 1 }); paint({ c: [47, 21, 0], r: [20, 2.6, 18], col: BRASS });

  // ---- motion ----
  const w = (piv, ax, amp, ph, up, f) => ({ piv, ax, amp, ph: ph || 0, bias: -amp * Math.sin(ph || 0), up, f: f || 1 });
  const O = [14, 40, 0], DI = [-20, Y, 0], LD = [-26, Y + 21, 25];
  // the bolt slides along its sleeve: a small turn about a far pivot
  const bl = Math.hypot(F2[0] - EL[0], F2[1] - EL[1]), ux = (F2[0] - EL[0]) / bl, uy = (F2[1] - EL[1]) / bl, FAR = 600, BP = [EL[0] - FAR * uy, EL[1] + FAR * ux, EL[2]];
  const keys = (f) => Object.fromEntries(keyPiv.map((p, i) => ['key' + i, f(p, i)]));
  const anim = {
    body: w(O, 'z', 0.014), dial: w(DI, 'x', 0.5, 0, 'body'), eye: w(DI, 'x', 0, 0, 'body'), lid: w(LD, 'x', 0.06, -0.8, 'body', 2),
    arm: w(S, 'z', 0.05, -0.4, 'body'), fore: w(EL, 'z', 0.06, -0.9, 'arm'), bolt: w(BP, 'z', 2.4 / FAR, 0, 'fore'),
    ...keys((p, i) => w(p, 'x', 0.05 + 0.02 * i, -0.7 * i, 'body')),
  };
  const c = (piv, amp, d, up, o) => Object.assign({ piv, ax: 'z', amp, d: d || 0, up }, o);
  // atk: both sleeves cocked back, then the vault tips forward and rams its bolts home, one after the other
  const atk = {
    body: c(O, 0.13, 0, undefined, { wind: 0.9 }), legF: c(HF, 0, 0), dial: { piv: DI, ax: 'x', amp: 1.6, up: 'body' }, eye: c(DI, 0, 0, 'body'), lid: { piv: LD, ax: 'x', amp: 0.1, d: 0.02, up: 'body' },
    arm: c(S, -0.75, 0.02, 'body', { wind: 0.9, alt: 1 }), fore: c(EL, 0.32, 0.04, 'arm', { wind: 1.2, alt: 1 }), bolt: c(BP, 24 / FAR, 0.06, 'fore', { wind: 0.5, alt: 1 }),
    ...keys((p, i) => ({ piv: p, ax: 'z', amp: 0.42, wind: 0.6, d: 0.05 + 0.03 * i, up: 'body' })),
  };
  // cast: draws itself up, shutters slid up, dial spinning, arms hauled up wide with the claws on the foe, and every key flung outward
  const cast = {
    body: c(O, -0.1), dial: { piv: DI, ax: 'x', amp: 3.1, up: 'body' }, eye: c(DI, 0, 0, 'body'), lid: c([LD[0] - FAR, LD[1], LD[2]], 9 / FAR, 0.04, 'body'),
    arm: { piv: S, ax: 'x', amp: -1.12, wind: 0.12, d: 0.03, up: 'body' }, fore: { piv: EL, ax: 'z', amp: -0.35, d: 0.06, up: 'arm' }, bolt: c(BP, -4 / FAR, 0.1, 'fore'),
    ...keys((p, i) => ({ piv: p, ax: 'x', amp: -0.16 * i, d: 0.04 + 0.03 * i, up: 'body' })),
  };
  // drawn large, brought down to its true height so the raised arms and the mane stay in the frame
  const Z = 0.87, sc = (v) => v.map((x) => x * Z);
  P.forEach((q) => { for (const n of ['a', 'b', 'c', 'r']) if (q[n]) q[n] = sc(q[n]); if (q.a) { q.ra *= Z; q.rb *= Z; } });
  [anim, atk, cast].forEach((A) => Object.values(A).forEach((v) => { v.piv = sc(v.piv); }));
  globalThis.MODEL = { pad: 8, yaw: 0.85, pitch: 0.14, span: 90, cx: -10, cy: 74, anim, atk, cast, parts: P };
})();
