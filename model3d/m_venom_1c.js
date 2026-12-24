// venom_1c 沼冠蝾王 — king of the fungal swamp (~128 units): a hulking, wide-mouthed salamander planted on two splayed
// pillar arms, all three fluid sacs at once (the great throat sac of the newt plus the shoulder globes), the gill plumes
// grown into a crown of branching coral, and a tail that stands up behind it as a tall sail, dripping venom from its points.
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
  const RUMP = [34, 26, 0], NK = [-18, 70, 0], HD = [-26, 84, 0], TS = [-27, 72, 0], SC = [8, 70, 16], SH = [-6, 58, 20], EL = [0, 33, 38];
  const TL = [[42, 28, 0], [60, 21, 0], [73, 36, 0], [75, 64, 0], [62, 92, 0]], TR = [13, 10, 8, 6, 2.6];
  const wart = (g, x, y, z, r, m) => ({ g, c: [x, y, z], r: [r, r * 0.9, r], col: PLUM, k: 0.5, m });
  // crown: three coral branches a side, each a bent stem with forked, rose-tipped tines
  const crown = [], cA = {}, cK = {}, cC = {};
  [
    { P: [-31, 93, 8], M: [-29, 109, 13], Q: [-37, 127, 17], F: [-20, 124, 17], T: [-43, 115, 19] },
    { P: [-23, 91, 13], M: [-10, 104, 25], Q: [-9, 123, 32], F: [5, 113, 31], T: [-18, 113, 33] },
    { P: [-19, 84, 16], M: [-1, 89, 32], Q: [8, 101, 41], F: [13, 87, 40], T: [0, 101, 41] },
  ].forEach(({ P, M, Q, F, T }, i) => {
    const g = 'crown' + i;
    crown.push({ g, a: P, b: M, ra: 4.6, rb: 3.4, col: PLUM, k: 0.8, m: 1 }, { g, a: M, b: Q, ra: 3.4, rb: 2.4, col: ROSE, k: 1.6, m: 1 }, { g, a: M, b: F, ra: 3, rb: 2.2, col: ROSE, k: 1.6, m: 1 });
    crown.push({ g, a: M.map((v, j) => v + (Q[j] - v) * 0.4), b: T, ra: 2.5, rb: 1.8, col: ROSE, k: 1.4, m: 1 });
    cA[g] = sway(P, 'z', 0.07, 0.4 - i * 0.7, 1, 'head'); cK[g] = hit(P, 'z', 0.22, 'head', 0.06 + i * 0.03); cC[g] = hit(P, 'z', 0.36 - i * 0.1, 'head', 0.06 + i * 0.03);
  });
  // tail sail: overlapping membranes fanned off the outer edge of the tail, each on a rib, venom gathering at the points
  const sail = [];
  [['tail', [54, 22, 0], [79, 6, 0], 10], ['tail2', [64, 28, 0], [98, 22, 0], 14], ['tail2', [71, 42, 0], [105, 47, 0], 15], ['tail3', [73, 58, 0], [104, 77, 0], 15], ['tail3', [70, 74, 0], [92, 105, 0], 14], ['tail3', [64, 86, 0], [68, 124, 0], 11]].forEach(([g, P, Q, w], i) => {
    const X = N(Q.map((v, j) => v - P[j])), at = (t) => P.map((v, j) => v + (Q[j] - v) * t);
    sail.push({ g, ...blade(at(-0.1), Q, w, 1.7, [-X[1], X[0], 0], { col: ROSE }) }, { g, a: P, b: at(0.88), ra: 2.8, rb: 1.1, col: PLUM, k: 0.6 });
    if (i > 0 && i < 4) sail.push({ g, a: [Q[0] - 2, Q[1] - 10, 0], b: [Q[0] - 2, Q[1] - 1, 0], ra: 3.4, rb: 0.9, col: LIME, k: 0.5 });
  });
  globalThis.MODEL = { pad: 6, yaw: 0.62, pitch: 0.14, span: 88, cx: 10, cy: 69,
    anim: {
      neck: sway(NK, 'z', 0.03, -0.3), head: sway(HD, 'z', 0.05, 0, 1, 'neck'), sac: sway(TS, 'z', 0.07, -0.9, 1, 'neck'), globe: sway(SC, 'x', 0.07, -0.8), ...cA,
      tail: sway(TL[0], 'y', 0.12, -0.3), tail2: sway(TL[1], 'y', 0.1, -0.9, 1, 'tail'), tail3: sway(TL[3], 'y', 0.2, -1.5, 1, 'tail2'),
    },
    // atk: heaves its whole forebody up, then drops it on the enemy: arms thrown wide, crown levelled, jaws open, sail whipped over
    atk: {
      body: hit(RUMP, 'z', 0.1, undefined, 0, { wind: 2.6 }), arm: hit(SH, 'z', -0.75, 'body', 0.02, { wind: 0.5 }), hand: hit(EL, 'z', 0.15, 'arm', 0.05),
      neck: hit(NK, 'z', 0.12, 'body', 0.03), head: hit(HD, 'z', 0.1, 'neck', 0.05), jaw: hit([-33, 80, 0], 'z', 0.4, 'head', 0.02, { wind: 0 }), sac: hit(TS, 'z', 0.35, 'neck', 0.09), globe: hit(SC, 'z', 0.35, 'body', 0.09), ...cK,
      tail: hit(TL[0], 'z', 0.22, undefined, 0.04), tail2: hit(TL[1], 'z', 0.24, 'tail', 0.1), tail3: hit(TL[3], 'z', 0.42, 'tail2', 0.16),
    },
    // cast: stays planted, throws its head up with the jaws wide, sacs pressed out, crown spread, sail raised
    cast: {
      body: hit(RUMP, 'z', -0.05), arm: hit(SH, 'z', 0.05, 'body'), hand: hit(EL, 'z', 0, 'arm'),
      neck: hit(NK, 'z', -0.12, 'body', 0.02), head: hit(HD, 'z', -0.3, 'neck', 0.05), jaw: hit([-33, 80, 0], 'z', 0.6, 'head', 0.06, { wind: 0 }), sac: hit(TS, 'z', 0.3, 'neck', 0.06), globe: hit(SC, 'x', 0.45, 'body', 0.05), ...cC,
      tail: hit(TL[0], 'z', 0.06, undefined, 0.02), tail2: hit(TL[1], 'z', 0.1, 'tail', 0.08), tail3: hit(TL[3], 'z', 0.25, 'tail2', 0.14),
    },
    parts: [
    // body: broad haunches, huge chest
    { g: 'body', c: [34, 28, 0], r: [22, 19, 20], col: TEAL, k: 4 },
    { g: 'body', a: [26, 36, 0], b: [-4, 56, 0], ra: 20, rb: 24, col: TEAL, k: 6 },
    { g: 'body', paint: 1, c: [-15, 38, 0], r: [26, 15, 17], rot: [0, 0, -0.6], col: BONE },
    // tail
    ...[0, 1, 2, 3].map((i) => ({ g: ['tail', 'tail2', 'tail2', 'tail3'][i], a: TL[i], b: TL[i + 1], ra: TR[i], rb: TR[i + 1], col: TEAL, k: i ? 2 : 5 })),
    ...sail,
    // pillar arms with broad webbed hands
    { g: 'arm', a: SH, b: EL, ra: 12, rb: 8, col: TEAL, k: 3, m: 1 },
    { g: 'hand', a: EL, b: [-11, 7, 37], ra: 8, rb: 6, col: DEEP, k: 2, m: 1 },
    { g: 'hand', c: [-20, 2.6, 37], r: [11, 1.6, 12], col: PLUM, k: 0.8, m: 1 },
    ...[[-29, 26], [-34, 36], [-29, 47]].map(([x, z]) => ({ g: 'hand', a: [-11, 5, 37], b: [x, 2.4, z], ra: 4.4, rb: 2.8, col: DEEP, k: 0.8, m: 1 })),
    // squat hind legs
    { a: [34, 28, 14], b: [22, 22, 32], ra: 13, rb: 8, col: TEAL, k: 4, m: 1 },
    { a: [22, 22, 32], b: [34, 5, 30], ra: 8, rb: 5, col: DEEP, k: 2, m: 1 },
    ...[[19, 25], [18, 37]].map(([x, z]) => ({ a: [34, 4.4, 30], b: [x, 2.6, z], ra: 4.6, rb: 2.9, col: DEEP, k: 0.8, m: 1 })),
    // neck and throat sac
    { g: 'neck', a: [-10, 66, 0], b: [-24, 83, 0], ra: 19, rb: 13, col: TEAL, k: 6 },
    { g: 'sac', c: [-37, 63, 0], r: [17, 16, 18], col: GLASS, k: 0.8 },
    { g: 'sac', paint: 1, c: [-39.5, 54.5, 0], r: [16, 10, 17.4], col: LIME },
    ...[[-51, 70, 7, 2.2], [-46, 73.5, 12, 1.6], [-50, 58, 9, 2.4]].map(([x, y, z, r]) => ({ g: 'sac', paint: 1, c: [x, y, z], r: [r, r, 3.6], col: y > 62 ? LIME : GLASS })),
    // wide flat head
    { g: 'jaw', c: [-38.5, 82.2, 0], r: [9.5, 1.6, 11.5], col: PLUM, k: 0.4 },
    { g: 'jaw', c: [-41, 79.4, 0], r: [16, 4, 17], col: DEEP, k: 0.6 },
    { g: 'head', c: [-29, 88, 0], r: [16, 11, 18], col: TEAL, k: 3 },
    { g: 'head', c: [-43, 85.4, 0], r: [14, 6.4, 16.5], rot: [0, 0, 0.08], col: TEAL, k: 4 },
    { g: 'head', c: [-37, 93, 12], r: [5, 3.8, 3.8], rot: [0, 0, 0.25], col: AMBER, k: 0.6, m: 1 },
    { g: 'head', a: [-46, 93, 9.5], b: [-28, 99.6, 13], ra: 1.9, rb: 3.6, col: DEEP, k: 0.8, m: 1 },
    { g: 'head', paint: 1, c: [-39.4, 92.6, 14.6], r: [1.1, 3.2, 2.2], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-56.6, 88.4, 4.6], r: [2, 1.1, 1.3], col: INK, m: 1 },
    ...crown,
    // shoulder globes
    { g: 'globe', c: [9, 78, 23], r: [13, 13, 12], col: GLASS, k: 0.8, m: 1 },
    { g: 'globe', paint: 1, c: [9.4, 72, 26.5], r: [12.6, 7.6, 11.4], col: LIME, m: 1 },
    { g: 'globe', paint: 1, c: [4, 83, 33], r: [2, 2, 3.4], col: LIME, m: 1 },
    // warts
    wart('body', 22, 61, 4, 4.4), wart('body', 33, 51, 3, 4.2), wart('body', 30, 45, 16, 3.6),
  ] };
})();
