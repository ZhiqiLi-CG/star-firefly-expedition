// shade_2c 泼墨幻师 — the ink cephalopod grown into a stage conjurer (≈126 units): it stands on its arm tips inside a wide
// pleated ink cape, the mantle swept back like a tall folded hat with the family's ink drop hanging from its tip, a long
// cuttlebone plate for a face with W-shaped pupils. Two long arms end in brushes, each trailing the stroke it has just
// painted in the air. Units: forward is -x, y up (ground 0), z towards the viewer.
(function () {
  const INK = '#2b2442', CAPE = '#3b3160', SMOKE = '#8b84a8', LIN = '#a59dc0', BONE = '#efe9dc', MOON = '#f7e9a0', STROKE = '#6a5d9a', NIGHT = '#17132a';
  const YAW = 0.75, C = Math.cos(YAW), S = Math.sin(YAW);
  // a point given on the picture plane: sx to the right, y up, d towards the viewer
  const P = (sx, y, d) => [C * sx - S * d, y, S * sx + C * d];
  const bone = (a, b, ra, rb, col, o) => Object.assign({ a, b, ra, rb, col, k: 1 }, o);
  const chain = (pts, rs, col, o) => pts.slice(1).map((p, i) => bone(pts[i], p, rs[i], rs[i + 1], col, o));
  const parts = [], add = (...l) => parts.push(...l.flat());

  // ---- cape: pleats fanned round the back and sides, open at the front, the hem running out in drips ----
  const pleat = (deg, top, R, y, r, g, m) => {
    const t = deg * Math.PI / 180, cx = Math.cos(t), cz = Math.sin(t), o = Object.assign({ g, k: 5 }, m ? { m: 1 } : {});
    const mid = [2 + cx * R * 0.5, 48, cz * R * 0.56], hem = [2 + cx * R, y, cz * R];
    add(bone([2 + cx * 5, top, cz * 8], mid, 5, 7.5, CAPE, o), bone(mid, hem, 7.5, r, CAPE, o));
    add(bone(hem, [2 + cx * (R + 5), y - 13, cz * (R + 5)], r * 0.8, 1.2, SMOKE, Object.assign({}, o, { k: 3 })));
  };
  pleat(0, 80, 30, 18, 9, 'cb');
  pleat(38, 80, 32, 17, 9, 'cb', true);
  pleat(76, 79, 34, 18, 9, 'cs', true);
  pleat(112, 78, 36, 20, 8, 'cs', true);
  // lining: everything inside the bell
  add(bone([-6, 74, 0], [-10, 8, 0], 6, 27, LIN, { paint: 1, g: 'body' }));

  // ---- trunk and the arm tips it stands on ----
  add(bone([0, 80, 0], [-2, 46, 0], 9, 7, INK, { g: 'body', k: 0.6 }), bone([-2, 46, 0], [-1, 20, 0], 7, 9, INK, { k: 3 }));
  add(chain([[-4, 20, 5], [-11, 6, 11], [-20, 3, 15], [-25, 8, 17]], [6, 4.2, 2.8, 1], INK, { m: 1, k: 2 }));
  add(bone([3, 20, 6], [8, 3, 14], 6, 2.5, INK, { m: 1, k: 2 }));
  add(bone([0, 78, 0], [-2, 46, 0], 9.6, 10, INK, { paint: 1, g: 'body' }), bone([-2, 46, 0], [-1, 17, 0], 10, 10.5, INK, { paint: 1 }));
  add(bone([-17, 3, 14], [-27, 9, 18], 4.6, 3, INK, { paint: 1, m: 1 }));
  // a row of pale suckers down the front, worn like buttons
  [[-9, 68, 2.3], [-9, 55, 2]].forEach(([x, y, r]) => add({ paint: 1, c: [x, y, 0], r: [4, r, r], col: BONE, g: 'body' }));

  // ---- mantle: swept back and up from the head like a long folded hat, ringed by its own fin, tip hooked over ----
  add({ c: [0, 91, 0], r: [12, 12, 12.5], col: INK, k: 1, g: 'head' });
  add(bone([1, 95, 0], [16, 109, 0], 12, 10, INK, { g: 'head', k: 4 }));
  add(bone([16, 109, 0], [33, 121, 0], 10, 5, INK, { g: 'mt', k: 4 }), bone([33, 121, 0], [45, 119, 0], 5, 1.8, INK, { g: 'mt', k: 2 }));
  add(bone([45, 119, 0], [48, 112, 0], 1.5, 0.8, INK, { g: 'drop' }), bone([48, 112, 0], [48.5, 104, 0], 0.8, 3.2, STROKE, { g: 'drop', k: 0.6 }));
  // the fin, three scallops a side
  [[10, 100, 16, 10], [22, 109, 14.5, 9.5], [33, 117, 10, 8]].forEach(([x, y, z, r], i) => add({ m: 1, c: [x, y, z], r: [r, r * 0.8, 1.8], rot: [1.2, 0, 0.7], col: SMOKE, k: 1.5, g: i ? 'mt' : 'head' }));
  // pale bands over the mantle, as on the younger form
  [[12, 106, 'head'], [21, 113, 'mt']].forEach(([x, y, g], i) => add({ paint: 1, c: [x - 3, y + 6, 0], r: [2, 10, 8 - i * 1.6], rot: [0, 0, -0.85], col: SMOKE, g }));

  // ---- cuttlebone face: a long keeled lozenge, crest point above, chin point below ----
  add({ c: [-10, 91, 0], r: [5.5, 11, 11], rot: [0, 0, 0.12], col: BONE, k: 0.5, g: 'head' });
  add(bone([-10, 97, 0], [-9, 115, 0], 6, 0.8, BONE, { g: 'head', k: 3 }), bone([-11, 85, 0], [-13, 70, 0], 6, 0.8, BONE, { g: 'head', k: 3 }));
  add(bone([-15.5, 112, 0], [-18, 97, 0], 2.4, 0.8, STROKE, { paint: 1, g: 'head' }));
  // eyes: a slanted moon-pale almond in a dark rim, W pupil
  add({ paint: 1, m: 1, c: [-13, 92.6, 5.6], r: [7, 4.6, 6.4], rot: [-0.5, 0, 0], col: NIGHT, g: 'head' });
  add({ paint: 1, m: 1, c: [-13, 91.8, 5.6], r: [7, 3.5, 5.4], rot: [-0.5, 0, 0], col: MOON, g: 'head' });
  const w = [[91.6, 2.2], [88.4, 3.6], [92.2, 5], [90.4, 6.8], [95.2, 8]];
  const wx = (z) => -10 - 5.5 * Math.sqrt(1 - (z / 11) ** 2); // on the face surface
  w.slice(1).forEach((q, i) => add({ paint: 1, m: 1, a: [wx(w[i][1]), w[i][0], w[i][1]], b: [wx(q[1]), q[0], q[1]], ra: 0.95, rb: 0.95, col: NIGHT, g: 'head' }));
  // the short arms round the mouth, combed out to both sides like a waxed moustache
  add(chain([[-10, 81, 5], [-15, 75, 12], [-15, 77, 20], [-13, 83, 23]], [3.6, 3, 2, 0.6], STROKE, { m: 1, g: 'ms', k: 1.2 }));

  // ---- arms ----
  const arm = (pts, rs, tip, st, sr, n) => {
    const [a, b, c, d] = pts;
    add(bone(a, b, rs[0], rs[1], INK, { g: 'u' + n, k: 0.6 }), bone(b, c, rs[1], rs[2], INK, { g: 'f' + n, k: 2 }), bone(c, d, rs[2], rs[3], INK, { g: 'f' + n, k: 2 }));
    const l = (t) => d.map((v, i) => v + (tip[i] - v) * t), o = { g: 'b' + n };
    add(bone(l(-0.06), l(0.16), 3.9, 3.9, MOON, Object.assign({ k: 0.4 }, o)));
    add(bone(l(0.2), l(0.45), 3.4, 5.4, SMOKE, Object.assign({ k: 0.4 }, o)), bone(l(0.45), l(1), 5.4, 0.8, STROKE, Object.assign({ k: 1 }, o)));
    add(chain([tip, ...st], sr, STROKE, { g: 's' + n, k: 1.5 }));
  };
  const F = [P(-9, 78, -4), P(-28, 68, 2), P(-41, 76, 4), P(-43, 88, 4)], FT = P(-47, 113, 4);
  const Nn = [P(12, 77, 8), P(30, 78, 8), P(43, 68, 8), P(46, 57, 8)], NT = P(51, 33, 8);
  arm(F, [6, 4.4, 3.6, 3], FT, [P(-57, 111, 4), P(-65, 98, 4), P(-65, 79, 4), P(-57, 63, 4)], [1.2, 4.4, 5.4, 3.6, 0.8], 'F');
  arm(Nn, [6, 4.4, 3.6, 3], NT, [P(60, 34, 8), P(67, 47, 8), P(65, 67, 8), P(56, 83, 8)], [1.2, 4.4, 5.4, 3.6, 0.8], 'N');
  // the bead of ink running off the end of each stroke
  add({ c: P(-55.5, 60, 4), r: [2.6, 2.6, 2.6], col: STROKE, k: 3, g: 'sF' }, { c: P(54, 86, 8), r: [2.6, 2.6, 2.6], col: STROKE, k: 3, g: 'sN' });

  // ---- motion ----
  const j = (piv, ax, amp, ph, up, x) => Object.assign({ piv, ax, amp, ph, up }, x);
  const V = { body: [0, 46, 0], head: [0, 82, 0], mt: [15, 108, 0], drop: [45, 119, 0], ms: [-10, 81, 5], cb: [4, 78, 0], cs: [1, 77, 7], uF: F[0], fF: F[1], bF: F[3], sF: FT, uN: Nn[0], fN: Nn[1], bN: Nn[3], sN: NT };
  const anim = {
    body: j(V.body, 'z', 0.02, 0), head: j(V.head, 'z', 0.05, -0.4, 'body'), mt: j(V.mt, 'z', 0.14, -1, 'head'), drop: j(V.drop, 'z', 0.3, -1.8, 'mt'),
    ms: j(V.ms, 'x', 0.14, -0.8, 'head'), cb: j(V.cb, 'z', 0.06, -0.6), cs: j(V.cs, 'x', -0.07, -1),
    uF: j(V.uF, 'z', 0.08, 0, 'body'), fF: j(V.fF, 'z', 0.12, -0.7, 'uF'), bF: j(V.bF, 'z', 0.2, -1.4, 'fF'), sF: j(V.sF, 'z', 0.12, -2.1, 'bF'),
    uN: j(V.uN, 'z', 0.08, 2.4, 'body'), fN: j(V.fN, 'z', 0.12, 1.7, 'uN'), bN: j(V.bN, 'z', 0.2, 1, 'fN'), sN: j(V.sN, 'z', 0.12, 0.3, 'bN'),
  };
  const c = (g, ax, amp, d, up, x) => Object.assign({ piv: V[g], ax, amp, d, up }, x);
  // atk: a crossed slash — the raised brush chops down and forward, then the low one sweeps up across it
  const atk = {
    body: c('body', 'z', 0.16, 0), head: c('head', 'z', 0.12, 0.04, 'body'), mt: c('mt', 'z', -0.45, 0.1, 'head'), drop: c('drop', 'z', -0.8, 0.14, 'mt'),
    ms: c('ms', 'x', 0.35, 0.08, 'head'), cb: c('cb', 'z', 0.22, 0.08), cs: c('cs', 'x', -0.28, 0.06),
    uF: c('uF', 'z', 0.35, 0, 'body'), fF: c('fF', 'z', 0.6, 0.04, 'uF'), bF: c('bF', 'z', 0.7, 0.08, 'fF'), sF: c('sF', 'z', -0.5, 0.12, 'bF'),
    uN: c('uN', 'y', -2.3, 0.04, 'body', { wind: 0.12 }), fN: c('fN', 'y', -0.35, 0.07, 'uN', { wind: 0.3 }), bN: c('bN', 'z', -1.1, 0.12, 'fN'), sN: c('sN', 'z', 0.3, 0.15, 'bN'),
  };
  // cast: the flourish — cape thrown wide open, both brushes flung up, head back
  const cast = {
    body: c('body', 'z', -0.08, 0), head: c('head', 'z', -0.14, 0.04, 'body'), mt: c('mt', 'z', 0.3, 0.08, 'head'), drop: c('drop', 'z', 0.5, 0.12, 'mt'),
    ms: c('ms', 'x', -0.45, 0.05, 'head'), cb: c('cb', 'z', 0.12, 0.06), cs: c('cs', 'x', -0.42, 0.05),
    uF: c('uF', 'x', 0.3, 0.02, 'body'), fF: c('fF', 'x', 0.2, 0.05, 'uF'), bF: c('bF', 'x', -0.3, 0.09, 'fF'), sF: c('sF', 'x', -0.3, 0.12, 'bF'),
    uN: c('uN', 'x', -0.5, 0.02, 'body'), fN: c('fN', 'x', -0.9, 0.05, 'uN'), bN: c('bN', 'x', -0.7, 0.09, 'fN'), sN: c('sN', 'x', 0.3, 0.12, 'bN'),
  };
  globalThis.MODEL = { pad: 14, anim, atk, cast, yaw: YAW, pitch: 0.1, span: 72, cx: 0, cy: 62, parts };
})();
