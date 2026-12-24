// gear_4a 小匣灵 — young of the vault guardian: a brass-strapped strongbox that walks on three stubby legs. Its little round door
// is its face: one dial eye with a keyhole for a pupil under a slanted shutter; two bolt stubs at its sides, and its own key for a tail.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Same span and view as gear_4x.
(function () {
  const STEEL = '#a9bccb', DARK = '#3f4d63', DEEP = '#2b3449', BRASS = '#d9a441', PALE = '#e3ebee', ORANGE = '#f26a2b', TEAL = '#38e2cf', INK = '#161c2e';
  const P = []; let g = '';
  const C = (a, b, ra, rb, col, k, o) => P.push(Object.assign({ g, a, b, ra, rb, col, k }, o));
  const E = (c, r, col, k, o) => P.push(Object.assign({ g, c, r, col, k }, o));
  const paint = (o) => P.push(Object.assign({ g, paint: 1 }, o));
  const M = { m: 1 };
  const X = 2, Y = 38, hx = 17, hy = 17, hz = 19;

  // three stubby legs
  g = 'legF'; C([-8, 24, 12], [-11, 9, 14], 7, 5.6, DARK, 1, M); E([-13, 4.6, 14], [8.4, 4.8, 7], STEEL, 0.6, M);
  g = 'legB'; C([16, 24, 0], [23, 9, 0], 7, 5.6, DARK, 1); E([23, 4.6, 0], [8.4, 4.8, 7], STEEL, 0.6);

  // the box: four fat bars melted together, then brass strapping along every edge
  g = 'box';
  E([X, Y, 0], [17, 17, 19], DARK, 3);
  C([X - 10.5, Y, 12.5], [X + 10.5, Y, 12.5], 7.4, 7.4, DARK, 3, M);
  [1, -1].forEach((s) => C([X - 10.5, Y + s * 10.5, 12.5], [X + 10.5, Y + s * 10.5, 12.5], 7.4, 7.4, DARK, 6, M));
  const R = 3.1;
  [-1, 1].forEach((sx) => { [-1, 1].forEach((sy) => C([X + sx * hx, Y + sy * hy, -hz], [X + sx * hx, Y + sy * hy, hz], R, R, BRASS, 0.5)); C([X + sx * hx, Y - hy, hz], [X + sx * hx, Y + hy, hz], R, R, BRASS, 0.5, M); });
  [-1, 1].forEach((sy) => C([X - hx, Y + sy * hy, hz], [X + hx, Y + sy * hy, hz], R, R, BRASS, 0.5, M));
  // carrying handle
  C([X, Y + hy, 9], [X, Y + hy + 9, 7], 2.2, 2.2, STEEL, 0.6, M); C([X, Y + hy + 9, -7], [X, Y + hy + 9, 7], 2.8, 2.8, ORANGE, 0.5);
  // round door
  E([-15, Y, 0], [5.4, 17.4, 17.4], BRASS, 0.5);
  E([-18.4, Y, 0], [4, 14.6, 14.6], STEEL, 0.4);
  g = 'eye'; E([-20.6, Y - 1, 0], [4.2, 9.4, 9.4], BRASS, 0.4);
  g = 'lid'; C([-23.6, Y + 5.8, -8.5], [-23.6, Y + 9.4, 11], 3.6, 4.4, DARK, 0.4);
  // bolt stubs
  g = 'bolt'; C([X, Y - 3, 18], [X, Y - 3, 27], 5, 5, STEEL, 0.5, M); E([X, Y - 3, 28], [6.2, 6.2, 2.6], ORANGE, 0.4, M);

  // the key: teeth by the lock, ring at the tip
  g = 'tail';
  const T0 = [18, 48, 0], T1 = [40, 74, 0], n = [Math.sin(0.868), -Math.cos(0.868)], at = (t) => T0.map((v, i) => v + (T1[i] - v) * t);
  C(T0, T1, 2.8, 2.8, BRASS, 0.6);
  [[0.5, -10], [0.76, -13]].forEach(([t, h]) => { const p = at(t); C(p, [p[0] + n[0] * h, p[1] + n[1] * h, 0], 2.8, 2.8, BRASS, 0.5); });
  g = 'ring'; E([46, 81, 0], [11, 11, 3.4], BRASS, 0.5);

  // paint
  paint({ c: [46, 81, 0], r: [6.4, 6.4, 9], col: DEEP });
  g = 'dial';
  for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3 + 0.5; paint({ a: [-22, Y - 1 + 10.8 * Math.cos(t), 10.8 * Math.sin(t)], b: [-22, Y - 1 + 13 * Math.cos(t), 13 * Math.sin(t)], ra: 1.5, rb: 1.5, col: i ? DEEP : ORANGE }); }
  g = 'eye';
  paint({ c: [-24, Y - 1, 0], r: [6, 7, 7], col: TEAL });
  paint({ c: [-25, Y + 0.4, 0], r: [6, 2.4, 2.4], col: INK });
  paint({ a: [-25, Y, 0], b: [-25, Y - 5, 0], ra: 1, rb: 1.9, col: INK });
  g = 'legF'; paint({ c: [-10.4, 12.4, 13.6], r: [12, 2, 12], col: BRASS, m: 1 });
  g = 'legB'; paint({ c: [21.4, 12.4, 0], r: [12, 2, 12], col: BRASS });

  // ---- motion ----
  const w = (piv, ax, amp, ph, up, f) => ({ piv, ax, amp, ph: ph || 0, bias: -amp * Math.sin(ph || 0), up, f: f || 1 });
  const O = [6, 20, 0], DI = [-20, Y - 1, 0], TL = [18, 48, 0], RG = [40, 74, 0], LD = [-23, Y + 8, 0], HF = [-8, 24, 12], HB = [16, 24, 0];
  const out = { ax: 'y', piv: [X + 400, Y, 18] }; // far pivot: the stubs slide in and out of the box
  const anim = {
    box: w(O, 'x', 0.05), dial: w(DI, 'x', 0.55, 0, 'box'), eye: w(DI, 'x', 0, 0, 'box'), lid: w(LD, 'x', 0.09, -0.8, 'box', 2),
    tail: w(TL, 'z', 0.12, -0.5, 'box'), ring: w(RG, 'z', 0.12, -1.1, 'tail'), bolt: Object.assign({ amp: 0.006, ph: 0, f: 1, up: 'box' }, out),
  };
  const c = (piv, amp, d, up, o) => Object.assign({ piv, ax: 'z', amp, d: d || 0, up }, o);
  // atk: rocks back on the hind leg, then headbutts door first
  const atk = {
    box: c([20, 14, 0], 0.34, 0, undefined, { wind: 0.95 }), legF: c(HF, -0.3, 0.02, 'box', { wind: 1.2 }), dial: { piv: DI, ax: 'x', amp: 1.4, up: 'box' }, eye: c(DI, 0, 0, 'box'),
    lid: { piv: LD, ax: 'x', amp: -0.2, d: 0.03, up: 'box' }, tail: c(TL, 0.6, 0.08, 'box'), ring: c(RG, 0.35, 0.14, 'tail'), bolt: Object.assign({ amp: 0.012, d: 0.05, up: 'box' }, out),
  };
  // cast: sits back, shutter flung up, dial spinning, bolts shot out and the key turning over
  const cast = {
    box: c([20, 14, 0], -0.24), legF: c(HF, 0.35, 0.03, 'box'), dial: { piv: DI, ax: 'x', amp: 3.1, up: 'box' }, eye: c(DI, 0, 0, 'box'),
    lid: { piv: [-23, Y + 8, 10], ax: 'x', amp: 0.55, d: 0.05, up: 'box' }, tail: c(TL, -0.5, 0.05, 'box'), ring: c(RG, -0.3, 0.1, 'tail'), bolt: Object.assign({ amp: 0.022, d: 0.06, up: 'box' }, out),
  };
  globalThis.MODEL = { yaw: 0.85, pitch: 0.14, span: 90, cx: 0, cy: 74, anim, atk, cast, parts: P };
})();
