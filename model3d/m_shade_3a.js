// shade_3a 蚀灯蛾 — a dark moth that drinks lamplight. It glides wide and low: the two hooked forewings make one long arch,
// like a crescent moon lying on its horns, and each carries an eclipse (ink disc over a thin pale corona, thicker on one side).
// Scalloped smoke-grey hindwings, a big bone-white fur collar, comb antennae spread like antlers, narrow pale eyes.
// Units: forward is -x, y up (ground 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#4b4070', DARK = '#2a2240', SMOKE = '#8f889f', BONE = '#ece5d8', MOON = '#f7eda6', INK = '#120e1e';
  const add = (a, b, s) => a.map((v, i) => v + b[i] * (s == null ? 1 : s)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const nrm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // rotation whose local x is X and local y is close to N
  const orient = (X, N) => { X = nrm(X); N = nrm(add(N, X, -dot(N, X))); const Z = crs(X, N); return [Math.atan2(N[2], Z[2]), Math.asin(Math.max(-1, Math.min(1, -X[2]))), Math.atan2(X[1], X[0])]; };
  const P = [];
  const E = (g, c, r, col, k, o) => P.push(Object.assign({ g, c, r, col, k }, o)), C = (g, a, b, ra, rb, col, k, o) => P.push(Object.assign({ g, a, b, ra, rb, col, k }, o));
  const M = { m: 1 };

  // ---- wings: a plane through the shoulder, facing forward and a little up; W(out, height, forward) ----
  const SH = [1, 50, 6], N = nrm([-1, 0.22, 0]), OUT = nrm([0.12, 0, 1]), UP = crs(OUT, N).map((v) => v * (crs(OUT, N)[1] > 0 ? 1 : -1));
  const W = (o, h, d) => add(add(add(SH, OUT, o), UP, h), N, d || 0), D = (o, h) => nrm(add(OUT.map((v) => v * o), UP, h));
  const wing = (g, o, h, d, ao, ah, l, w, col, t) => { const p = { c: W(o, h, d), r: [l, t || 1.6, w], rot: orient(D(ao, ah), N), col, k: 1.2, m: 1 }; P.push({ g, ...p }); return p; };
  const mark = (g, o, h, d, r, col) => P.push({ g, paint: 1, c: W(o, h, d), r: [r, 2.6, r], rot: orient(D(1, 0), N), col, m: 1 });
  // hindwings first (behind): two broad lobes run together, each drawn out to a short point
  wing('hind', 19, -8, -1.5, 1, -0.42, 21, 13, SMOKE); wing('hind', 14.5, -16, -1.5, 0.7, -1, 20, 11, SMOKE); P[P.length - 1].k = 4;
  C('hind', W(34, -14, -1.5), W(43, -24, -1.5), 5, 0.6, SMOKE, 3, M); C('hind', W(24, -29, -1.5), W(27, -44, -1.5), 5, 0.6, SMOKE, 3, M);
  // forewings: broad base, eclipse panel, then a tip that droops into a pale hook
  wing('fore', 17, 7, 2, 1, 0.42, 21, 11.5, MAIN); wing('fore', 34, 11, 2, 1, 0.02, 19, 13.5, MAIN); wing('tip', 50, 5, 2, 0.8, -1, 16, 7.6, MAIN);
  C('tip', W(57, -4, 2), W(56, -21, 2), 4, 0.4, BONE, 1, M);
  // dark leading edge
  C('fore', W(2, 6, 2.6), W(24, 21.5, 2.6), 2.4, 2.1, DARK, 1, M); C('fore', W(24, 21.5, 2.6), W(43, 20, 2.6), 2.1, 1.9, DARK, 1, M);
  C('tip', W(43, 20, 2.6), W(57, 7, 2.6), 1.9, 1.5, DARK, 1, M); C('tip', W(57, 7, 2.6), W(60, -4, 2.6), 1.5, 0.8, DARK, 1, M);

  // ---- body: thorax, plump banded abdomen trailing down and back, tuft ----
  E('body', [-3, 49, 0], [11, 10.5, 9.5], MAIN, 3);
  E('abd', [0, 37, 0], [8, 10, 7.6], MAIN, 4, { rot: [0, 0, 0.15] });
  E('abd2', [3, 25, 0], [6.4, 8.6, 6], MAIN, 3, { rot: [0, 0, 0.35] });
  C('abd2', [6, 19, 0], [14, 9, 0], 4.2, 0.5, BONE, 1.5);
  E('head', [-18, 52, 0], [7.8, 6.6, 7.2], DARK, 1.5);
  // legs
  C('leg', [-8, 42, 5], [-15, 34, 7.5], 1.8, 1.4, DARK, 1, M); C('leg', [-15, 34, 7.5], [-12, 26, 8], 1.4, 0.5, DARK, 0.8, M);
  // fur collar: a ring of pointed tufts round the neck, longest at the chest
  E('ruff', [-9.5, 49.5, 0], [6, 10.6, 11], BONE, 1.5);
  for (const [deg, L, r] of [[90, 7, 4], [38, 8, 4.4], [-10, 9.5, 4.8], [-52, 11, 4.8]]) { const q = (deg * Math.PI) / 180, d = [0, Math.sin(q), Math.cos(q)], a = add([-10.5, 49, 0], d, 7); C('ruff', a, add(add(a, d, L), [2.5, 0, 0]), r, 0.5, BONE, 1.2, deg === 90 ? {} : M); }
  C('ruff', [-12, 42, 0], [-14, 29.5, 0], 5, 0.5, BONE, 1.2);
  // comb antennae: two flat plumes a side with a toothed edge and a dark midrib
  const A0 = [-20, 57, 3], A1 = [-24, 64, 8], A2 = [-26, 75, 19], A3 = [-20, 80, 32];
  C('ant', A0, A1, 1.4, 1.2, DARK, 0.8, M);
  const plume = (A, B, w) => { const T = nrm(add(B, A, -1)), l = Math.hypot(...add(B, A, -1)), V = nrm(crs(T, N)), at = (t, v) => add(add(A, T, l * t), V, v);
    P.push({ g: 'ant2', c: at(0.5, 0), r: [l * 0.6, 1, w], rot: orient(T, N), col: SMOKE, k: 0.8, m: 1 });
    for (const t of [0.3, 0.62, 0.94]) for (const v of [-1, 1]) C('ant2', at(t, v * w * 0.55), at(t + 0.24, v * (w + 2.6)), 1.5, 0.3, SMOKE, 0.6, M);
    return [at(0, 0), at(0.95, 0)]; };
  const ribs = [plume(A1, A2, 4.2), plume(A2, A3, 3.4)];
  for (const [a, b] of ribs) C('ant2', a, b, 1.7, 1.2, DARK, 0, { paint: 1, m: 1 });

  // ---- eyes: narrow, pale, slit pupil, under a hard brow ----
  const eye = { g: 'head', c: [-23, 52.4, 4.6], r: [3.3, 2.2, 2.7], rot: [0, 0, -0.45], m: 1 };
  P.push({ ...eye, col: MOON, k: 0.5 });
  C('head', [-27, 52.6, 3.8], [-18, 57, 6.8], 1.2, 1.8, DARK, 0.6, M);
  P.push({ ...eye, paint: 1, r: [3.6, 2.5, 3], col: MOON }, { g: 'head', paint: 1, c: [-24.8, 52, 6.4], r: [0.8, 2.4, 1.4], col: INK, m: 1 });

  // ---- paint ----
  // the eclipses: smoke halo, pale corona, ink disc slid off centre
  mark('fore', 33, 9, 3, 10.2, DARK); mark('fore', 33, 9, 3, 8.4, MOON); mark('fore', 34.2, 10, 3.2, 6.7, INK);
  // dark inner band across the hindwing
  for (const [a, b] of [[[37, -9], [28, -21]], [[28, -21], [10, -27]]]) { const v = [b[0] - a[0], b[1] - a[1]]; P.push({ g: 'hind', paint: 1, c: W((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -1), r: [Math.hypot(...v) * 0.56, 5, 2.1], rot: orient(D(...v), N), col: DARK, m: 1 }); }
  E('abd', [1.5, 31.5, 0], [9, 1.5, 7.8], DARK, 0, { paint: 1, rot: [0, 0, 0.2] }); E('abd2', [4, 24, 0], [7.5, 1.4, 6.4], DARK, 0, { paint: 1, rot: [0, 0, 0.35] });

  // idle: a sine whose bias makes phase 0 the still pose
  const sw = (piv, ax, amp, ph, up, o) => ({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), up, ...o });
  const J = { wing: SH, tip: W(43, 14, 2), head: [-11, 50, 0], ruff: [-8, 49, 0], abd: [-1, 44, 0], abd2: [1, 31, 0], leg: [-8, 42, 5], ant: A0, ant2: A1, body: [-2, 48, 0] };
  const anim = {
    fore: sw(SH, 'x', 0.24, 0), tip: sw(J.tip, 'x', 0.2, -0.9, 'fore'), hind: sw(SH, 'x', 0.17, -0.6),
    abd: sw(J.abd, 'z', 0.1, -0.5), abd2: sw(J.abd2, 'z', 0.16, -1.1, 'abd'), head: sw(J.head, 'z', 0.07, 0.4), ruff: sw(J.ruff, 'z', 0.05, -0.4),
    ant: sw(J.ant, 'z', 0.12, -0.5, 'head'), ant2: sw(J.ant2, 'z', 0.18, -1.2, 'ant'), leg: { piv: J.leg, ax: 'z', amp: 0.12, alt: 1 },
  };
  const s = (n, ax, amp, up, d) => ({ piv: J[n] || SH, ax, amp, d: d || 0, up });
  // atk: rears, then dives with both forewings scything shut in front of it like shutters over a lamp; abdomen whips up behind
  const atk = {
    body: s('body', 'z', 0.3), sweep: s('wing', 'y', -0.75, 'body', 0.02), fore: s('wing', 'x', 0.25, 'sweep', 0.04), tip: s('tip', 'y', -0.4, 'fore', 0.1), hind: s('wing', 'y', 0.3, 'body', 0.1),
    head: s('head', 'z', 0.12, 'body', 0.04), ruff: s('ruff', 'z', 0.1, 'body', 0.08), abd: s('abd', 'z', 0.4, 'body', 0.07), abd2: s('abd2', 'z', 0.5, 'abd', 0.14),
    ant: s('ant', 'z', -0.4, 'head', 0.08), ant2: s('ant2', 'z', -0.4, 'ant', 0.16), leg: s('leg', 'z', -0.6, 'body', 0.05),
  };
  // cast: hangs upright with the wings thrown high, turning both eclipses on the enemy; antennae fan forward, tail curls under
  const cast = {
    body: s('body', 'z', -0.3), sweep: s('wing', 'y', -0.12, 'body', 0.02), fore: s('wing', 'x', -0.5, 'sweep', 0.03), tip: s('tip', 'x', -0.55, 'fore', 0.1), hind: s('wing', 'x', -0.3, 'body', 0.09),
    head: s('head', 'z', 0.25, 'body', 0.05), ruff: s('ruff', 'z', 0.08, 'body', 0.08), abd: s('abd', 'z', -0.35, 'body', 0.06), abd2: s('abd2', 'z', -0.5, 'abd', 0.13),
    ant: s('ant', 'z', 0.35, 'head', 0.06), ant2: s('ant2', 'z', 0.35, 'ant', 0.14), leg: s('leg', 'z', 0.5, 'body', 0.08),
  };
  globalThis.MODEL = { anim, atk, cast, yaw: 0.72, pitch: 0.14, span: 66, cx: 2, cy: 48, parts: P };
})();
