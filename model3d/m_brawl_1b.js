// brawl_1b 重锤虾 — concept: a shrimp that has learned to box. Front half reared off the ground behind two ridged hammer clubs in a
// staggered guard (near one low, far one high), banded plates running down the back to a raised tail fan, sharp eyes on stalks.
// Units: forward -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#c24a3c', DARK = '#6b2433', PALE = '#f4e2bd', ACC = '#f0ac3f', INK = '#1f1420';
  const P = [];
  let g;
  const put = (p) => { if (g) p.g = g; P.push(p); };
  const E = (c, r, col, k, o) => put({ c, r, col, k, ...o });
  const C = (a, b, ra, rb, col, k, o) => put({ a, b, ra, rb, col, k, ...o });
  const dot = (o) => put({ paint: 1, ...o });
  const nor = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // rotation of an ellipsoid whose first axis runs along `d` and whose third (thin) axis is as close to `n` as possible
  const face = (d, n) => { const u = nor(d), v = nor(cross(n, u)), w = cross(u, v); return [Math.atan2(v[2], w[2]), -Math.asin(u[2]), Math.atan2(u[1], u[0])]; };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  // ---- six walking legs (planted) ----
  for (const [x, kx, fx] of [[-1, -9, -15], [9, 8, 5], [19, 25, 27]]) {
    C([x, 23, 8], [kx, 25, 23], 4, 3.4, DARK, 1.2, { m: 1 });
    C([kx, 25, 23], [fx, 1.2, 29], 3.4, 1, DARK, 0.8, { m: 1 });
  }
  // ---- abdomen: banded plates, stepping down in size towards the tail ----
  E([13, 32, 0], [13, 14, 14], MAIN, 3);
  g = 'abd';
  const seg = [[[25, 36, 0], [9.5, 14, 15], 0.05], [[36, 34, 0], [9, 12, 13], -0.25], [[46, 28.5, 0], [8.5, 10.5, 11.5], -0.45]];
  for (const [c, r, a] of seg) E(c, r, MAIN, 0.8, { rot: [0, 0, a] });
  for (const [c, r, a] of seg) dot({ c: [c[0] + 6.5 * Math.cos(a), c[1] + 6.5 * Math.sin(a), 0], r: [2.1, 17, 18], rot: [0, 0, a], col: DARK });
  for (const [c, r, a] of seg) { const q = (x, y) => [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a), 0]; C(q(0, r[1] - 4), q(12, r[1] + 5), 4.6, 0.6, DARK, 1); }
  // ---- tail: root plate and a raised five-blade fan ----
  g = 'fan';
  E([55, 23, 0], [7.5, 8, 9.5], MAIN, 1, { rot: [0, 0, -0.2] });
  const root = [57, 25, 0], up = nor([0.5, 0.86, 0]), nrm = [-0.86, 0.5, 0];
  const blade = (th, L, w, col, k, o) => { const d = [up[0] * Math.cos(th), up[1] * Math.cos(th), Math.sin(th)]; E(root.map((v, i) => v + d[i] * L * 0.55), [L * 0.52, w, 2], col, k, { rot: face(d, nrm), ...o }); return root.map((v, i) => v + d[i] * L); };
  const tips = [[blade(1.3, 31, 5.4, MAIN, 0.6, { m: 1 }), 1], [blade(0.68, 37, 6, DARK, 0.6, { m: 1 }), 1], [blade(0, 39, 6.4, MAIN, 0.6), 0]];
  for (const [t, m] of tips) dot({ c: mix(t, root, 0.08), r: [7, 7, 7], col: ACC, ...(m ? { m: 1 } : {}) });

  // ---- reared front half: carapace, pale chest ----
  g = 'tor';
  C([7, 33, 0], [-9, 53, 0], 14.5, 12.5, MAIN, 4);
  E([5, 47, 0], [9, 15, 13.5], MAIN, 1, { rot: [0, 0, 0.7] });
  dot({ a: [-12, 27, 0], b: [-22, 52, 0], ra: 9.5, rb: 7, col: PALE });
  E([-4, 56, 0], [6, 11, 13], DARK, 0.7, { rot: [0, 0, 0.75] });
  C([2, 60, 0], [15, 67, 0], 5, 0.6, DARK, 1);
  E([-5, 47, 13], [10, 7.5, 4.5], DARK, 0.7, { m: 1, rot: [0.25, 0, -0.75] });

  // ---- head: low wedge with a short rostrum, eyes on stalks, antennae ----
  g = 'head';
  E([-17, 65, 0], [12, 8, 9.5], MAIN, 2.5, { rot: [0, 0, 0.12] });
  C([-24, 63, 0], [-32, 59, 0], 5.6, 2.4, MAIN, 2.5);
  dot({ c: [-25, 57.5, 0], r: [10, 4, 8], rot: [0, 0, 0.35], col: PALE });
  E([-14, 70.5, 0], [15, 4, 10.5], DARK, 0.5, { rot: [0, 0, -0.08] });
  C([-24, 70.5, 0], [-40, 67, 0], 4, 0.8, DARK, 2);
  C([-5, 71, 6], [15, 81, 11], 4.4, 0.7, DARK, 1.2, { m: 1 });
  g = 'ant';
  C([-16, 73, 3], [-9, 92, 6], 1.9, 1.5, ACC, 0.8, { m: 1 });
  C([-9, 92, 6], [13, 103, 11], 1.5, 0.5, ACC, 0.8, { m: 1 });
  const look = nor([-0.78, 0.05, 0.62]);
  for (const s of [1, -1]) {
    g = s > 0 ? 'eyeN' : 'eyeF';
    const e = [-29, 80, 8.5 * s];
    C([-22, 71, 6 * s], [-28, 78, 8 * s], 2.8, 2.6, MAIN, 1);
    E(e, [5.2, 4, 4.4], '#fff6de', 0.5, { rot: [0, 0, 0.25] });
    E([e[0] + 1.2, e[1] + 2.6, e[2]], [7.8, 2.6, 5.6], DARK, 0.5, { rot: [0, 0, 0.42] });
    dot({ c: e.map((v, i) => v + look[i] * 4.2), r: [2.6, 3.4, 2.6], col: ACC });
    dot({ c: e.map((v, i) => v + look[i] * 4.8), r: [1.1, 2.6, 1.1], col: INK });
  }

  // ---- hammer arms: short thick upper arm, forearm, ridged club ----
  const arm = (key, S, W, H) => {
    g = key + 'Up';
    C(S, W, 5.6, 4.8, MAIN, 1.6);
    g = key + 'Fo';
    const d = nor(H.map((v, i) => v - W[i])), n = nor(cross(d, [0, 0, 1])), at = (t) => H.map((v, i) => v + d[i] * t);
    const rot = face(d, [0, 0, 1]);
    E(W, [6, 6, 6], DARK, 0.6);
    C(W, at(-8), 4.4, 6, MAIN, 0.6);
    E(at(-11), [3.4, 9, 8.6], DARK, 0.5, { rot });
    E(H, [13.5, 13.5, 12.5], PALE, 0.5, { rot });
    E(at(1), [3, 15.2, 14.2], DARK, 0.5, { rot });
    E(at(8.5), [2.6, 12.4, 11.4], DARK, 0.5, { rot });
    dot({ c: at(15), r: [5.5, 9, 9], rot, col: ACC });
    return { S, W };
  };
  const N = arm('n', [-8, 44, 13], [-21, 25, 25], [-33, 42, 27]);
  const F = arm('f', [-10, 47, -12], [-28, 38, -22], [-41, 59, -23]);

  // ---- motion ----
  const sw = (piv, ax, amp, ph, up, o) => ({ piv, ax, amp, ph: ph || 0, bias: -amp * Math.sin(ph || 0), up, ...o });
  const JT = [9, 28, 0], JH = [-10, 58, 0], JA = [18, 32, 0], JF = [53, 25, 0], JE = [-20, 70, 5], JE2 = [-20, 70, -5], JN = [-20, 72, 3];
  // idle: a boxer's bob — trunk rocks, the clubs pump in turn, tail lifts, antennae trail
  const anim = {
    tor: sw(JT, 'z', 0.045), head: sw(JH, 'z', -0.06, -0.4, 'tor'), ant: sw(JN, 'z', 0.13, -1, 'head'),
    eyeN: sw(JE, 'z', 0.1, -0.7, 'head'), eyeF: sw(JE2, 'z', -0.1, -0.7, 'head'),
    abd: sw(JA, 'z', 0.05, -0.5), fan: sw(JF, 'z', 0.16, -1, 'abd'),
    nUp: sw(N.S, 'z', 0.12, 0, 'tor'), nFo: sw(N.W, 'z', -0.17, -0.4, 'nUp'), fUp: sw(F.S, 'z', -0.12, 0, 'tor'), fFo: sw(F.W, 'z', 0.17, -0.4, 'fUp'),
  };
  const c = (piv, ax, amp, d, up, o) => ({ piv, ax, amp, d: d || 0, up, ...o });
  // atk: a straight cross — coil back, then the far hammer unfolds to full reach while the near one is pulled back to the hip
  const atk = {
    tor: c(JT, 'z', 0.16, 0, undefined, { wind: 1.2 }), head: c(JH, 'z', -0.1, 0.02, 'tor'), ant: c(JN, 'z', -0.5, 0.06, 'head'), eyeN: c(JE, 'z', 0.2, 0.05, 'head'), eyeF: c(JE2, 'z', 0.2, 0.05, 'head'),
    abd: c(JA, 'z', 0.12, 0.02), fan: c(JF, 'z', 0.4, 0.06, 'abd'),
    fUp: c(F.S, 'z', -0.6, 0, 'tor', { wind: 0.9 }), fFo: c(F.W, 'z', 1.4, 0.02, 'fUp', { wind: 0.35 }),
    nUp: c(N.S, 'z', 0.75, 0.03, 'tor', { wind: 0.5 }), nFo: c(N.W, 'z', -0.75, 0.05, 'nUp', { wind: 0.5 }),
  };
  // cast: rears back with the clubs spread wide, then crashes them together in front of the chest and holds, fan flared high
  const cast = {
    tor: c(JT, 'z', 0.1, 0, undefined, { wind: 2.4 }), head: c(JH, 'z', -0.14, 0.03, 'tor'), ant: c(JN, 'z', -0.35, 0.07, 'head'), eyeN: c(JE, 'z', 0.12, 0.05, 'head'), eyeF: c(JE2, 'z', 0.12, 0.05, 'head'),
    abd: c(JA, 'z', 0.12, 0.02), fan: c(JF, 'z', 0.5, 0.05, 'abd'),
    nHook: c(N.S, 'y', -0.42, 0.01, 'tor', { wind: 1.7 }), nUp: c(N.S, 'z', -0.5, 0.01, 'nHook'), nFo: c(N.W, 'z', 0.75, 0.03, 'nUp', { wind: 0.2 }),
    fHook: c(F.S, 'y', 0.3, 0.01, 'tor', { wind: 2 }), fUp: c(F.S, 'z', 0.12, 0.01, 'fHook'), fFo: c(F.W, 'z', 0.3, 0.03, 'fUp'),
  };
  globalThis.MODEL = { pad: 8, yaw: 0.62, pitch: 0.14, anim, atk, cast, span: 72, cx: 1, cy: 60, parts: P };
})();
