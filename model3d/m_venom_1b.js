// venom_1b 双囊蝾 — a long-necked swamp salamander (~88 units): the throat sac of the newt has split into two great fluid
// globes carried on the shoulders, each with its own level line, and the gill buds have opened into three frilled plumes a
// side. Chest held high on straight forelegs, low haunches, a finned tail.
// Line features (1a → 1b → 1c): wet dark-teal skin, plum warts and gills, bone belly, lime sacs with a visible fluid level.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const TEAL = '#2b6a70', DEEP = '#1b464f', PLUM = '#a2408c', ROSE = '#cf6fb4', BONE = '#eadfc0', GLASS = '#e2f09a', LIME = '#a6cf2e', AMBER = '#ffb52e', INK = '#14162c';
  const N = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // flat blade from P to Q, half-width w, thickness th, widened along `side`
  const blade = (P, Q, w, th, side, o) => {
    const X = N(Q.map((v, i) => v - P[i])), Z = N(cross(X, side)), Y = cross(Z, X), L = Math.hypot(...Q.map((v, i) => v - P[i])) / 2;
    return { c: P.map((v, i) => (v + Q[i]) / 2), r: [L, w, th], rot: [Math.atan2(Y[2], Z[2]), -Math.asin(Math.max(-1, Math.min(1, X[2]))), Math.atan2(X[1], X[0])], k: 0.6, ...o };
  };
  const sway = (piv, ax, amp, ph, f, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  const hit = (piv, ax, amp, up, d, o) => ({ piv, ax, amp, d: d || 0, up, ...o });
  const RUMP = [26, 24, 0], NK = [-18, 52, 0], HD = [-26, 70, 0], SC = [-3, 47, 9], T1 = [31, 25, 0], T2 = [50, 17, 0], T3 = [65, 24, 0], SH = [-12, 42, 9], EL = [-8, 25, 20];
  const wart = (g, x, y, z, r, m) => ({ g, c: [x, y, z], r: [r, r * 0.9, r], col: PLUM, k: 0.5, m });
  const gills = [], gA = {}, gK = {}, gC = {};
  [[[-21, 78, 7], [-5, 101, 17]], [[-19, 74, 9], [6, 88, 26]], [[-19, 69, 9], [5, 72, 30]]].forEach(([P, Q], i) => {
    const g = 'gill' + i, at = (t) => P.map((v, j) => v + (Q[j] - v) * t);
    gills.push({ g, ...blade(at(0.18), Q, 5.4, 1.6, [0.4, 1, 0], { col: ROSE, m: 1 }) }, { g, a: P, b: at(0.86), ra: 2.8, rb: 1.2, col: PLUM, k: 0.6, m: 1 });
    gA[g] = sway(P, 'z', 0.13, 0.5 - i * 0.7, 1, 'head'); gK[g] = hit(P, 'z', -0.4, 'head', 0.08 + i * 0.03); gC[g] = hit(P, 'z', 0.42 - i * 0.12, 'head', 0.06 + i * 0.03);
  });
  globalThis.MODEL = { pad: 4, yaw: 0.62, pitch: 0.14, span: 88, cx: 10, cy: 69,
    anim: {
      head: sway(HD, 'z', 0.07, 0, 1, 'neck'), neck: sway(NK, 'z', 0.03, -0.4), sac: sway(SC, 'x', 0.09, -0.8), ...gA,
      tail: sway(T1, 'y', 0.18, -0.3), tail2: sway(T2, 'y', 0.24, -0.9, 1, 'tail'), tail3: sway(T3, 'y', 0.34, -1.5, 1, 'tail2'),
    },
    // atk: rears back on its haunches, then lunges: one forehand after the other rakes down, jaws snap, both globes slosh forward
    atk: {
      body: hit(RUMP, 'z', -0.2, undefined, 0, { wind: 0.12 }), arm: { ...hit(SH, 'z', -0.95, 'body', 0.02, { wind: 0 }), alt: 1 }, hand: { ...hit(EL, 'z', -0.4, 'arm', 0.06, { wind: 0 }), alt: 1 },
      neck: hit(NK, 'z', 0.42, 'body', 0.02), head: hit(HD, 'z', 0.12, 'neck', 0.05), jaw: hit([-31, 66, 0], 'z', 0.55, 'head', 0.03, { wind: 0 }), sac: hit(SC, 'z', 0.3, 'body', 0.1), ...gK,
      tail: hit(T1, 'z', 0.2, undefined, 0.04), tail2: hit(T2, 'z', 0.35, 'tail', 0.1), tail3: hit(T3, 'z', 0.5, 'tail2', 0.16),
    },
    // cast: chest low, globes pressed forward, throat straight and jaws wide, gill plumes fanned
    cast: {
      body: hit(RUMP, 'z', 0.02), arm: hit(SH, 'z', -0.02, 'body'), hand: hit(EL, 'z', 0, 'arm'),
      neck: hit(NK, 'z', -0.3, 'body', 0.01), head: hit(HD, 'z', 0.1, 'neck', 0.05), jaw: hit([-31, 66, 0], 'z', 0.7, 'head', 0.06, { wind: 0 }), sac: hit(SC, 'x', 0.5, 'body', 0.04), ...gC,
      tail: hit(T1, 'z', 0.35, undefined, 0.02), tail2: hit(T2, 'z', 0.4, 'tail', 0.08), tail3: hit(T3, 'z', 0.45, 'tail2', 0.14),
    },
    parts: [
    // torso: low haunches rising to a high chest
    { g: 'body', a: [27, 25, 0], b: [8, 31, 0], ra: 11, rb: 10, col: TEAL, k: 4 },
    { g: 'body', a: [8, 31, 0], b: [-11, 44, 0], ra: 10, rb: 13, col: TEAL, k: 5 },
    { g: 'body', paint: 1, c: [-12, 31, 0], r: [21, 9, 9.5], rot: [0, 0, -0.65], col: BONE },
    // tail with a fin along the top and a leaf paddle
    { g: 'tail', a: T1, b: T2, ra: 9, rb: 6, col: TEAL, k: 4 },
    { g: 'tail2', a: T2, b: T3, ra: 6, rb: 4.4, col: TEAL, k: 2 },
    { g: 'tail3', a: T3, b: [75, 42, 0], ra: 4.4, rb: 2, col: TEAL, k: 2 },
    { g: 'tail3', ...blade([65, 27, 0], [76, 63, 0], 8.5, 1.6, [1, 0, 0], { col: ROSE }) },
    { g: 'tail3', a: [66, 28, 0], b: [74, 54, 0], ra: 2.8, rb: 1, col: PLUM, k: 0.6 },
    { g: 'tail2', ...blade([47, 20, 0], [66, 31, 0], 5.5, 1.5, [0, 1, 0], { col: ROSE }) },
    { g: 'tail', ...blade([31, 33, 0], [51, 24, 0], 5, 1.5, [0, 1, 0], { col: ROSE }) },
    // legs
    { g: 'arm', a: SH, b: EL, ra: 6, rb: 4.4, col: TEAL, k: 3, m: 1 },
    { g: 'hand', a: EL, b: [-14, 4, 20], ra: 4.4, rb: 3.4, col: DEEP, k: 1.6, m: 1 },
    { a: [26, 24, 9], b: [19, 20, 21], ra: 7.4, rb: 5, col: TEAL, k: 3, m: 1 },
    { a: [19, 20, 21], b: [28, 4, 20], ra: 5, rb: 3.4, col: DEEP, k: 1.6, m: 1 },
    ...[[-25, 14.5], [-27, 20], [-23, 26]].map(([x, z]) => ({ g: 'hand', a: [-14, 3.2, 20], b: [x, 1.8, z], ra: 2.6, rb: 1.9, col: DEEP, k: 0.8, m: 1 })),
    ...[[17, 14.5], [15, 20], [19, 26]].map(([x, z]) => ({ a: [28, 3.2, 20], b: [x, 1.8, z], ra: 2.6, rb: 1.9, col: DEEP, k: 0.8, m: 1 })),
    // neck, head, jaw
    { g: 'neck', a: [-13, 50, 0], b: [-24, 68, 0], ra: 10, rb: 7.6, col: TEAL, k: 5 },
    { g: 'jaw', c: [-36.5, 67.4, 0], r: [8.6, 1.3, 6.4], col: PLUM, k: 0.4 },
    { g: 'jaw', c: [-37, 65, 0], r: [12, 3.2, 10], col: DEEP, k: 0.6 },
    { g: 'head', c: [-28, 72, 0], r: [12, 9, 11.5], col: TEAL, k: 3 },
    { g: 'head', c: [-39, 70, 0], r: [11, 5.4, 10.6], rot: [0, 0, 0.08], col: TEAL, k: 4 },
    { g: 'head', c: [-32.5, 76.4, 7.6], r: [4.6, 3.8, 3.2], rot: [0, 0, 0.2], col: AMBER, k: 0.6, m: 1 },
    { g: 'head', a: [-39.5, 77, 6.4], b: [-25, 81.6, 8.4], ra: 1.5, rb: 2.6, col: DEEP, k: 0.8, m: 1 },
    { g: 'head', paint: 1, c: [-34.6, 76, 9.6], r: [1.1, 3, 2], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-49, 72.8, 3.4], r: [1.6, 0.9, 1], col: INK, m: 1 },
    ...gills,
    // shoulder globes in dark collars
    { g: 'sac', c: [-3, 48, 12], r: [10, 9, 7], col: DEEP, k: 1, m: 1 },
    { g: 'sac', c: [-3, 56, 18], r: [13.5, 13.5, 12.5], col: GLASS, k: 0.7, m: 1 },
    { g: 'sac', paint: 1, c: [-2.4, 49.4, 20], r: [14.4, 8.4, 13], col: LIME, m: 1 },
    ...[[-10, 61, 28, 1.7], [-3, 65, 28, 1.3], [-8, 52.5, 30, 2], [2, 50, 30, 1.4]].map(([x, y, z, r]) => ({ g: 'sac', paint: 1, c: [x, y, z], r: [r, r, 3.4], col: y > 58 ? LIME : GLASS, m: 1 })),
    // warts down the back
    wart('body', 9, 41, 2, 3), wart('body', 19, 36.5, -1, 2.8), wart('body', 16, 31, 9, 2.2), wart('tail', 38, 25, 7, 2.2), wart('tail2', 53, 20, 5, 2),
  ] };
})();
