// gear_3b 天线鹤 — the gear heron grown into a walking relay station (~145 units): a tall crane striding on two brass-jointed stilts,
// its shutters unfolded into two great antenna arrays (a boom, a fan of cell panels, cross-bar aerials at the tip), its ring crest
// opened into a dish with an orange feed lamp, and signal lamps for eyes.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Same span as gear_3a.
(function () {
  const STEEL = '#a9bccb', PALE = '#e3ebee', DARK = '#3f4d63', BRASS = '#d9a441', ORANGE = '#f26a2b', TEAL = '#38e2cf', INK = '#161c2e';
  const P = []; let g = '';
  const C = (a, b, ra, rb, col, k, o) => P.push(Object.assign({ g, a, b, ra, rb, col, k }, o));
  const E = (c, r, col, k, o) => P.push(Object.assign({ g, c, r, col, k }, o));
  const paint = (o) => P.push(Object.assign({ g, paint: 1 }, o));
  const M = { m: 1 };
  const add = (a, b, s = 1) => a.map((v, i) => v + b[i] * s), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = (a) => a.map((v) => v / Math.hypot(...a));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // Euler angles of a frame whose x axis is u and whose y axis lies in the plane of u and v (flat things: z = the thin side)
  const frame = (u, v) => { u = nrm(u); const n = nrm(cross(u, v)), w = cross(n, u); return [Math.atan2(w[2], n[2]), Math.asin(-u[2]), Math.atan2(u[1], u[0])]; };
  const collar = (a, b, t, r, w, col) => E(mix(a, b, t), [w, r, r], col, 0.4, { rot: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])] });

  const HF = [4, 70, -6], KF = [6, 39, -8], FF = [-13, 2.6, -8];                    // far leg, in front
  const HN = [12, 69, 6], KN = [29, 40, 10], FN = [23, 2.6, 11];                    // near leg, behind
  const N0 = [-6, 86, 0], N1 = [-21, 99, 0], N2 = [-19, 116, 0], N3 = [-25, 131, 0];
  const DC = [-12, 143, 0], DN = nrm([-0.78, 0.62, 0]);                             // dish: centre and facing
  const S = [2, 88, 9], EL = [12, 104, 22], T = [40, 133, 31];                      // wing boom

  // hull
  g = 'body';
  E([9, 78, 0], [21, 12, 11], STEEL, 2, { rot: [0, 0, -0.5] });
  C([-4, 86, 0], [18, 71, 0], 11, 7, STEEL, 5);
  g = 'tail';
  C([22, 70, 0], [54, 48, 0], 5, 1.4, DARK, 0.8);
  C([21, 73, 4], [49, 60, 8], 4.2, 1.2, STEEL, 0.6, M);

  // legs
  const leg = (H, K, F, up) => {
    g = up; C(H, K, 5.4, 2.8, STEEL, 1.5);
    g = ''; E(K, [4.4, 4.4, 4.4], BRASS, 0.4); C(K, F, 2.4, 2.2, DARK, 0.6);
    [[-12, -1.2, -7], [-16, -1.2, 0], [-12, -1.2, 7], [9, -1.2, 0]].forEach((d) => C(F, add(F, d), 2.6, 1.2, DARK, 0.8));
  };
  leg(HF, KF, FF, ''); leg(HN, KN, FN, '');

  // telescoping neck
  g = 'neck'; C([-2, 84, 0], N1, 6.6, 5.4, STEEL, 1.5); collar(N0, N1, 1.1, 6.8, 2.1, BRASS);
  g = 'tube'; C(add(N1, [0.4, 0, 0]), N2, 4.3, 4.3, DARK, 0.5); collar(N1, N2, 0.98, 5.6, 1.8, BRASS);
  g = 'tube2'; C(add(N2, [1, -5, 0]), N3, 3.2, 3.2, PALE, 0.5);

  // dish crest
  g = 'dish';
  const dr = Math.atan2(DN[1], DN[0]);
  E(DC, [3.4, 20, 20], BRASS, 0.4, { rot: [0, 0, dr] });
  E(add(DC, DN, 1.6), [3, 17.6, 17.6], PALE, 0.4, { rot: [0, 0, dr] });
  C(DC, add(DC, DN, 17), 1.5, 1.1, DARK, 0.4);
  E(add(DC, DN, 19), [3.6, 3.6, 3.6], ORANGE, 0.4);
  // head and bill
  g = 'head';
  E([-30, 135, 0], [11, 7, 6.2], STEEL, 0.8, { rot: [0, 0, 0.14] });
  C([-37, 135, 0], [-69, 126, 0], 4, 0.5, DARK, 0.6);
  C([-31, 136.6, 3], [-32, 136.6, 8], 4.2, 3.8, BRASS, 0.4, M);
  C([-40, 137.6, 7], [-22, 141, 8.5], 1.5, 3, DARK, 0.4, M);
  g = 'jaw'; C([-35, 131.6, 0], [-62, 124.4, 0], 2.8, 0.5, ORANGE, 0.5);

  // wings: boom, then a fan of four cell panels, then the aerial
  g = 'wing'; C(S, EL, 5, 3.6, STEEL, 1.5, M); E(EL, [4.8, 4.8, 4.8], BRASS, 0.4, M);
  g = 'wing2'; C(EL, T, 2.6, 2, BRASS, 0.5, M);
  const TT = add(T, nrm(add(T, EL, -1)), 17); C(T, TT, 1.6, 1.1, DARK, 0.4, M);
  const side = nrm(cross(nrm(add(T, EL, -1)), [0.58, 0, -0.81]));
  [[7, 9], [14, 6]].forEach(([s, h]) => { const c = add(T, nrm(add(T, EL, -1)), s); C(add(c, side, h), add(c, side, -h), 1.2, 1.2, DARK, 0.3, M); });
  const FAN = [[0.06, [0.62, -0.78, 0.2], 34], [0.36, [0.84, -0.46, 0.22], 38], [0.66, [0.95, -0.12, 0.24], 38], [0.94, [0.93, 0.24, 0.24], 33]];
  FAN.forEach(([t, d, L], i) => {
    g = 'pan' + (i + 1); d = nrm(d);
    const o = mix(EL, T, t), rot = frame(d, add(T, EL, -1));
    E(add(o, d, L * 0.42), [L * 0.48, 6.6, 1.6], i % 2 ? DARK : '#52637e', 0.4, { rot, m: 1 });
    E(add(o, d, L * 0.7), [L * 0.36, 7, 1.7], i % 2 ? DARK : '#52637e', 1.5, { rot, m: 1 });
    paint({ c: add(o, d, L * 0.98), r: [L * 0.12, 9, 5], rot, col: ORANGE, m: 1 });
    paint({ c: add(o, d, L * 0.55), r: [1.1, 9, 5], rot, col: STEEL, m: 1 });
  });

  // paint
  g = 'head';
  paint({ c: [-32.4, 136.6, 11], r: [3, 2.9, 3], col: TEAL, m: 1 });
  paint({ c: [-33.4, 136.6, 12], r: [1.1, 2.9, 3], col: INK, m: 1 });
  g = 'body';
  paint({ c: [-3, 68, 0], r: [15, 9, 26], rot: [0, 0, -0.75], col: PALE });
  paint({ c: [-6, 88, 0], r: [2.6, 16, 16], rot: [0, 0, -0.6], col: ORANGE });
  g = 'tail'; paint({ c: [50, 52, 0], r: [6, 12, 14], rot: [0, 0, -0.5], col: ORANGE });

  // ---- motion ----
  const w = (piv, ax, amp, ph, up, f) => ({ piv, ax, amp, ph: ph || 0, bias: -amp * Math.sin(ph || 0), up, f: f || 1 });
  const slide = (a, b, dist, up, o) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, R = 500; return Object.assign({ piv: [a[0] - R * uy, a[1] + R * ux, 0], ax: 'z', amp: dist / R, up }, o); };
  const HIP = [8, 68, 0], JT = [20, 72, 0], JH = [-25, 132, 0], JJ = [-34, 132.6, 0];
  const pans = (f) => Object.fromEntries(FAN.map(([t], i) => ['pan' + (i + 1), f(mix(EL, T, t), i)]));
  const anim = {
    body: w(HIP, 'z', 0.022), neck: w(N0, 'z', 0.05, -0.4, 'body'), tube: slide(N1, N2, 1.6, 'neck', { f: 1 }), tube2: slide(N2, N3, 1.6, 'tube', { f: 1 }),
    head: w(JH, 'z', -0.07, -0.7, 'tube2'), jaw: w(JJ, 'z', 0, 0, 'head'), dish: w(DC, 'z', 0.09, -1, 'head'),
    wing: w(S, 'x', 0.1, 0.2, 'body'), wing2: w(EL, 'x', 0.1, -0.5, 'wing'), ...pans((p, i) => w(p, 'z', 0.03 + 0.035 * i, -0.5 - 0.35 * i, 'wing2')),
    tail: w(JT, 'z', 0.08, -0.8, 'body'),
  };
  const c = (piv, amp, d, up, o) => Object.assign({ piv, ax: 'z', amp, d: d || 0, up }, o);
  // atk: arrays hauled back, then both swung over the head and down on the foe like two racks of blades
  const atk = {
    body: c(HIP, 0.26), neck: c(N0, 0.3, 0.03, 'body', { wind: 0.7 }), tube: slide(N1, N2, -4, 'neck', { d: 0.04 }), tube2: slide(N2, N3, -4, 'tube', { d: 0.05 }),
    head: c(JH, -0.4, 0.05, 'tube2'), jaw: c(JJ, 0.25, 0.06, 'head', { wind: 0 }), dish: c(DC, -0.3, 0.08, 'head'),
    wing: c(S, 1.05, 0.02, 'body', { wind: 0.3 }), wing2: c(EL, 0.5, 0.06, 'wing'), ...pans((p, i) => c(p, 0.5 - 0.06 * i, 0.08 + 0.02 * i, 'wing2', { wind: 0.5 })),
    tail: c(JT, 0.5, 0.1, 'body'),
  };
  // cast: neck run out to full height, arrays fanned wide open, the dish brought down to aim at the foe
  const cast = {
    body: c(HIP, -0.1), neck: c(N0, -0.12, 0.02, 'body'), tube: slide(N1, N2, 4, 'neck', { d: 0.03 }), tube2: slide(N2, N3, 3, 'tube', { d: 0.06 }),
    head: c(JH, 0.18, 0.05, 'tube2'), jaw: c(JJ, 0.4, 0.08, 'head', { wind: 0 }), dish: c(DC, 0.35, 0.06, 'head'),
    wing: c(S, 0.34, 0.03, 'body', { wind: 1.4 }), wing2: { piv: EL, ax: 'x', amp: 0.22, d: 0.07, up: 'wing' }, ...pans((p, i) => c(p, [-0.62, -0.42, -0.2, 0.06][i], 0.08 + 0.02 * i, 'wing2')),
    tail: c(JT, -0.4, 0.08, 'body'),
  };
  // drawn large, brought down to its true height
  const Z = 0.9, sc = (v) => v.map((x) => x * Z);
  P.forEach((q) => { for (const n of ['a', 'b', 'c', 'r']) if (q[n]) q[n] = sc(q[n]); if (q.a) { q.ra *= Z; q.rb *= Z; } });
  [anim, atk, cast].forEach((A) => Object.values(A).forEach((v) => { v.piv = sc(v.piv); }));
  globalThis.MODEL = { yaw: 0.62, pitch: 0.12, span: 84, cx: 4, cy: 77, anim, atk, cast, parts: P };
})();
