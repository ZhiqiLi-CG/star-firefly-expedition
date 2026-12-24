// gear_3a 伞齿鹭 — a stilt-legged heron that grew out of a shipyard's survey gear: riveted steel hull, a neck of three telescoping
// tubes, and for a crest a brass ring gear that ticks round behind its skull. It hunts on one leg, the other folded up.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Same span as gear_3b.
(function () {
  const STEEL = '#a9bccb', PALE = '#e3ebee', DARK = '#3f4d63', BRASS = '#d9a441', DEEP = '#9a6a2c', ORANGE = '#f26a2b', TEAL = '#38e2cf', INK = '#161c2e';
  const P = []; let g = '';
  const C = (a, b, ra, rb, col, k, o) => P.push(Object.assign({ g, a, b, ra, rb, col, k }, o));
  const E = (c, r, col, k, o) => P.push(Object.assign({ g, c, r, col, k }, o));
  const paint = (o) => P.push(Object.assign({ g, paint: 1 }, o));
  const M = { m: 1 };
  // a flat collar round a tube that runs from a to b, at fraction t
  const collar = (a, b, t, r, w, col) => E([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2]], [w, r, r], col, 0.4, { rot: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])] });

  const LIFT = 9; // the whole bird is drawn low and raised at the end, so the standing shank is a true stilt
  const HIPB = [5, 39, -4.5], HKB = [11, 21, -5], FTB = [4, 2.4 - LIFT, -5];      // standing leg (far)
  const HIP = [4, 39, 5], HK = [17, 28, 7], FT = [-4, 24, 8];                      // folded leg (near)
  const N0 = [-5, 49, 0], N1 = [-16, 59, 0], N2 = [-13, 73, 0], N3 = [-15, 82, 0], CR = [-7, 91, 0];

  // hull
  g = 'body';
  E([6, 45, 0], [18, 10, 9], STEEL, 2, { rot: [0, 0, -0.36] });
  C([-4, 49, 0], [16, 41, 0], 9.4, 6, STEEL, 5);
  // tail: two overlapping plates
  g = 'tail';
  C([19, 40, 0], [41, 29, 0], 4.6, 1, DARK, 0.8);
  C([18, 42, 3], [35, 37, 5], 3.6, 0.8, STEEL, 0.6, M);
  // folded wing shutters
  g = 'wing';
  E([9, 46, 8.6], [17, 7.4, 2.4], DARK, 0.5, { rot: [0.1, 0.1, -0.36], m: 1 });
  paint({ c: [0, 50, 10], r: [6.5, 14, 6], rot: [0, 0, -0.36], col: ORANGE, m: 1 });
  paint({ c: [8, 47, 10], r: [1.1, 14, 6], rot: [0, 0, -0.2], col: BRASS, m: 1 });

  // legs
  const toes = (F, up) => [[-9, -1.4, -5], [-12, -1.4, 0], [-9, -1.4, 5], [7, -1.4, 0]].forEach((d) => C(F, up ? [F[0] - 3 + d[0] * 0.35, F[1] - 9 + (d[0] > 0 ? 3 : 0), F[2] + d[2] * 0.7] : [F[0] + d[0], F[1] + d[1], F[2] + d[2]], 2, 0.9, DARK, 0.8));
  g = 'body'; C(HIPB, HKB, 3.6, 2, STEEL, 1.5);
  g = ''; E(HKB, [3.2, 3.2, 3.2], BRASS, 0.4); C(HKB, FTB, 1.7, 1.7, DARK, 0.6); toes(FTB);
  g = 'legU'; C(HIP, HK, 3.8, 2.2, STEEL, 1.5); E(HK, [3.4, 3.4, 3.4], BRASS, 0.4);
  g = 'legL'; C(HK, FT, 1.8, 1.8, DARK, 0.6); toes(FT, 1);

  // telescoping neck: each tube slides out of the wider one before it
  g = 'neck'; C([-2, 47, 0], N1, 5.4, 4.6, STEEL, 1.5); collar(N0, N1, 1.12, 5.8, 1.9, BRASS);
  g = 'tube'; C([-15, 59, 0], N2, 3.5, 3.5, DARK, 0.5); collar(N1, N2, 0.95, 4.7, 1.6, BRASS);
  g = 'tube2'; C([-12.4, 66, 0], N3, 2.5, 2.5, PALE, 0.5);

  // crest: ring gear behind the skull
  g = 'crest';
  E(CR, [13, 13, 2.4], BRASS, 0.4);
  for (let i = 0; i < 12; i++) { const t = i * Math.PI * 2 / 12 + 0.1, c = Math.cos(t), s = Math.sin(t); C([CR[0] + 11 * c, CR[1] + 11 * s, 0], [CR[0] + 15 * c, CR[1] + 15 * s, 0], 2.4, 2.2, BRASS, 0.4); }
  paint({ c: CR, r: [9, 9, 9], col: DARK }); paint({ c: CR, r: [3.8, 3.8, 9], col: BRASS });
  // head and dagger bill
  g = 'head';
  E([-19, 86, 0], [9.4, 6, 5.4], STEEL, 0.8, { rot: [0, 0, 0.1] });
  C([-25, 86, 0], [-50, 81, 0], 3.4, 0.5, DARK, 0.6);
  E([-20, 87.6, 4.4], [4, 3.6, 2.2], BRASS, 0.4, M);
  C([-27, 89, 4], [-13, 91.6, 5], 1.4, 2.2, DARK, 0.4, M);
  g = 'jaw'; C([-24, 83.4, 0], [-45, 79.6, 0], 2.4, 0.5, ORANGE, 0.5);

  // paint
  g = 'head';
  paint({ c: [-20.6, 87.2, 6.4], r: [2.9, 2.6, 2], col: TEAL, m: 1 });
  paint({ c: [-21.4, 87.2, 7.2], r: [1, 2.2, 2], col: INK, m: 1 });
  g = 'body';
  paint({ c: [-2, 37, 0], r: [16, 7, 12], rot: [0, 0, -0.45], col: PALE });
  g = 'tail'; paint({ c: [37, 31, 0], r: [5, 6, 9], col: ORANGE });

  // ---- motion ----
  const w = (piv, ax, amp, ph, up, f) => ({ piv, ax, amp, ph: ph || 0, bias: -amp * Math.sin(ph || 0), up, f: f || 1 });
  // a slide of dist along the line a→b, made from a small turn about a far pivot
  const slide = (a, b, dist, up, o) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, R = 500; return Object.assign({ piv: [a[0] - R * uy, a[1] + R * ux, 0], ax: 'z', amp: dist / R, up }, o); };
  const JT = [18, 41, 0], JW = [-2, 51, 9], JH = [-15, 83, 0], JJ = [-23, 84, 0];
  const anim = {
    body: w(HKB, 'z', 0.02), neck: w(N0, 'z', 0.06, -0.4, 'body'), tube: slide(N1, N2, 1.6, 'neck', { ph: 0, f: 1 }), tube2: slide(N2, N3, 1.8, 'tube', { ph: 0, f: 1 }),
    head: w(JH, 'z', -0.09, -0.7, 'tube2'), jaw: w(JJ, 'z', 0, 0, 'head'), crest: w(CR, 'z', 0.42, 0, 'head'),
    tail: w(JT, 'z', 0.1, -0.8, 'body'), wing: w(JW, 'z', 0.05, 0.6, 'body'), legU: w(HIP, 'z', 0.06, 0.3, 'body'), legL: w(HK, 'z', 0.12, -0.5, 'legU'),
  };
  const c = (piv, amp, d, up, o) => Object.assign({ piv, ax: 'z', amp, d: d || 0, up }, o);
  // atk: the neck draws in and back, then every tube shoots out along the line of the bill
  const atk = {
    body: c(HKB, 0.2), neck: c(N0, 0.55, 0.02, 'body', { wind: 0.8 }), tube: slide(N1, N2, 9, 'neck', { d: 0.04, wind: 0.5 }), tube2: slide(N2, N3, 9, 'tube', { d: 0.06, wind: 0.6 }),
    head: c(JH, -0.66, 0.05, 'tube2', { wind: 0.9 }), jaw: c(JJ, 0.12, 0.05, 'head', { wind: 0 }), crest: c(CR, 1.9, 0.02, 'head'),
    tail: c(JT, 0.45, 0.1, 'body'), wing: c(JW, 0.45, 0.06, 'body'), legU: c(HIP, 0.35, 0.03, 'body'), legL: c(HK, 0.6, 0.06, 'legU'),
  };
  // cast: stretched to full height, bill to the sky, shutters thrown open and the ring gear spinning
  const cast = {
    body: c(HKB, -0.1), neck: c(N0, -0.18, 0.02, 'body'), tube: slide(N1, N2, 9, 'neck', { d: 0.03 }), tube2: slide(N2, N3, 7, 'tube', { d: 0.06 }),
    head: c(JH, -0.55, 0.05, 'tube2'), jaw: c(JJ, 0.32, 0.08, 'head', { wind: 0 }), crest: c(CR, -2.6, 0, 'head'),
    tail: c(JT, -0.35, 0.08, 'body'), wing: c(JW, 1.0, 0.04, 'body'), legU: c(HIP, -0.4, 0.03, 'body'), legL: c(HK, 0.5, 0.06, 'legU'),
  };
  const Z = 0.84, fin = (v) => [v[0] * Z, (v[1] + LIFT) * Z, v[2] * Z];
  P.forEach((q) => { if (q.a) { q.a = fin(q.a); q.b = fin(q.b); q.ra *= Z; q.rb *= Z; } else { q.c = fin(q.c); q.r = q.r.map((x) => x * Z); } });
  [anim, atk, cast].forEach((A) => Object.values(A).forEach((v) => { v.piv = fin(v.piv); }));
  globalThis.MODEL = { yaw: 0.62, pitch: 0.12, span: 84, cx: 4, cy: 77, anim, atk, cast, parts: P };
})();
