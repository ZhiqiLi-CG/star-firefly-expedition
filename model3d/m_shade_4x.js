// shade_4x 垂幕蝠王 — guardian of 幽幕星: a colossal bat hanging head-down from nothing, its wings drawn round it like a stage curtain.
// The curtain never quite closes: through the gap lies a starless void with one huge pale eye. The bone-masked head hangs at the bottom,
// ears grown into a pair of long upswept horns, so the whole silhouette is an anchor let down out of the dark. About 150 units tall.
// Units: forward is -x, y up (ear tips just above 0, talons at the top), z towards the viewer. m:1 = mirrored in z.
(function () {
  const INK = '#3a2f5e', FOLD = '#544680', SMOKE = '#8d88a6', BONE = '#ece6d8', VOID = '#0a0714', MOON = '#f6e9a0', FUR = '#262040';
  const sub = (a, b) => a.map((x, i) => x - b[i]), add = (a, b) => a.map((x, i) => x + b[i]), mul = (a, s) => a.map((x) => x * s), mix = (a, b, s) => a.map((x, i) => x + (b[i] - x) * s);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = (a) => mul(a, 1 / Math.sqrt(dot(a, a)));
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // rotation whose local x is X and local y is N
  const orient = (X, N) => { X = nrm(X); N = nrm(sub(N, mul(X, dot(N, X)))); const Z = crs(X, N); return [Math.atan2(N[2], Z[2]), Math.asin(Math.max(-1, Math.min(1, -X[2]))), Math.atan2(X[1], X[0])]; };

  // the curtain (near half): three membranes hung between four rib lines; each rib runs from the hem by the wrist (low) to a finger tip (high)
  const LOW = 48, HIGH = 128;
  const RIB = [[[16, LOW, 12], [10, HIGH - 4, 6]], [[11, LOW, 43], [11, HIGH + 1, 26]], [[-20, LOW - 3, 42], [-9, HIGH + 9, 27]], [[-41, LOW + 5, 17], [-26, HIGH - 1, 12]]];
  const web = (g, i, col, w) => {
    const [a, b] = RIB[i], [c, d] = RIB[i + 1], lo = mix(a, c, 0.5), hi = mix(b, d, 0.5), X = sub(hi, lo), across = sub(mix(c, d, 0.35), mix(a, b, 0.35)), N = nrm(crs(across, X));
    const out = mul(N, dot(N, [lo[0], 0, lo[2]]) > 0 ? 1 : -1), L = Math.sqrt(dot(X, X)), W = Math.sqrt(dot(across, across)), rot = orient(X, out), ctr = mix(lo, hi, 0.47);
    return [{ g, c: ctr, r: [L * 0.56, 2.4, W * w], rot, col, k: 1, m: 1 },
      { g, paint: 1, c: sub(ctr, mul(out, 2.6)), r: [L * 0.6, 2.9, W * w * 1.1], rot, col: VOID, m: 1 }];
  };
  const rib = (g, i) => { const [a, b] = RIB[i], p = mix(a, b, 0.86); return [{ g, a, b: p, ra: 3.2, rb: 2, col: SMOKE, k: 0.6, m: 1 }, { g, a: p, b: add(mix(a, b, 1.16), [b[0] * 0.3, 0, b[2] * 0.3]), ra: 2.1, rb: 0.4, col: BONE, k: 0.4, m: 1 }]; };
  const at = (i) => mix(RIB[i][0], RIB[i][1], 0.4);

  const FEET = [2, 146, 0], NECK = [-4, 52, 0], JAW = [-20, 44, 0], W0 = at(0), W1 = at(1), W2 = at(2), EAR = [-11, 29, 9], EAR2 = [-15, 6, 26], EAR3 = [-20, -7, 42], WR = RIB[2][0];
  const rest = (a) => ({ ...a, bias: -a.amp * Math.sin(a.ph || 0) });
  // idle: hangs and sways like a slow pendulum; the curtain breathes open and shut from the shoulder out to the hem
  const anim = {
    body: { piv: FEET, ax: 'z', amp: 0.035 },
    w1: rest({ piv: W0, ax: 'y', amp: 0.05, ph: -0.4, up: 'body' }), w2: rest({ piv: W1, ax: 'y', amp: 0.09, ph: -0.8, up: 'w1' }), w3: rest({ piv: W2, ax: 'y', amp: 0.18, ph: -1.2, up: 'w2' }),
    hook: rest({ piv: WR, ax: 'z', amp: 0.12, ph: -1.4, up: 'w2' }),
    head: rest({ piv: NECK, ax: 'z', amp: 0.07, ph: -0.8, up: 'body' }), jaw: rest({ piv: JAW, ax: 'z', amp: -0.07, ph: -1.2, up: 'head' }),
    ear: { piv: EAR, ax: 'x', amp: 0.07, f: 2, up: 'head' }, ear2: rest({ piv: EAR2, ax: 'x', amp: 0.12, f: 2, ph: -0.8, up: 'ear' }),
  };
  // atk: the pendulum falls — swings back on its talons, then the whole bulk drops through with the thumb hooks raking in from both sides
  const atk = {
    body: { piv: FEET, ax: 'z', amp: -0.3, wind: 0.8 },
    w1: { piv: W0, ax: 'y', amp: 0.35, wind: 0.3, up: 'body', d: 0.02 }, w2: { piv: W1, ax: 'y', amp: 0.32, wind: 0.4, up: 'w1', d: 0.04 }, w3: { piv: W2, ax: 'y', amp: 0.6, wind: 0.12, up: 'w2', d: 0.07 },
    hook: { piv: WR, ax: 'z', amp: -0.8, wind: 0.6, up: 'w2', d: 0.04 },
    head: { piv: NECK, ax: 'z', amp: -0.3, wind: 0.8, up: 'body', d: 0.04 }, jaw: { piv: JAW, ax: 'z', amp: -0.5, wind: 0, up: 'head', d: 0.03 },
    ear: { piv: EAR, ax: 'x', amp: -0.2, up: 'head', d: 0.08 }, ear2: { piv: EAR2, ax: 'x', amp: -0.35, up: 'ear', d: 0.12 },
  };
  // cast: the curtain rises — both wings unroll joint by joint until the void and its eye fill the stage
  const cast = {
    body: { piv: FEET, ax: 'z', amp: 0.06 },
    w1: { piv: W0, ax: 'y', amp: 0.2, wind: 0.3, up: 'body' }, w2: { piv: W1, ax: 'y', amp: 0.95, wind: 0.12, up: 'w1', d: 0.05 }, w3: { piv: W2, ax: 'y', amp: 0.8, wind: 0.25, up: 'w2', d: 0.1 },
    hook: { piv: WR, ax: 'z', amp: 0.5, up: 'w2', d: 0.1 },
    head: { piv: NECK, ax: 'z', amp: 0.22, up: 'body', d: 0.04 }, jaw: { piv: JAW, ax: 'z', amp: -0.55, wind: 0, up: 'head', d: 0.06 },
    ear: { piv: EAR, ax: 'x', amp: -0.22, up: 'head', d: 0.06 }, ear2: { piv: EAR2, ax: 'x', amp: -0.3, up: 'ear', d: 0.11 },
  };
  const B = (q) => ({ g: 'body', ...q }), H = (q) => ({ g: 'head', ...q });
  globalThis.MODEL = { pad: 12, yaw: 1.0, pitch: 0.08, span: 86, cx: -11, cy: 84, lineW: 2.6, anim, atk, cast, parts: [
    // the void: a long black body with no features but the eye
    B({ c: [0, 104, 0], r: [12, 26, 14], col: VOID, k: 3 }),
    B({ c: [-2, 76, 0], r: [18, 28, 21], col: VOID, k: 8 }),
    // legs and talons, hooked over nothing
    B({ a: [2, 118, 5], b: [4, 136, 9], ra: 6, rb: 3.4, col: FUR, k: 2, m: 1 }),
    B({ a: [4, 136, 9], b: [2, 145, 9], ra: 3.4, rb: 3.6, col: FUR, k: 1, m: 1 }),
    ...[-4.5, 0, 4.5].flatMap((dz) => [B({ a: [1, 146, 9 + dz], b: [-5, 153, 9 + dz * 1.5], ra: 2.3, rb: 1.9, col: BONE, k: 0.5, m: 1 }), B({ a: [-5, 153, 9 + dz * 1.5], b: [-13, 148, 9 + dz * 1.7], ra: 1.9, rb: 0.3, col: BONE, k: 0.5, m: 1 })]),
    // curtain
    ...web('w1', 0, INK, 0.6), ...web('w2', 1, FOLD, 0.6), ...web('w3', 2, INK, 0.58),
    ...rib('w1', 1), ...rib('w2', 2), ...rib('w3', 3),
    // arms along the hem, thumb hooks at the wrists
    { g: 'w1', a: RIB[0][0], b: RIB[1][0], ra: 6, rb: 5.4, col: FUR, k: 1.5, m: 1 }, { g: 'w2', a: RIB[1][0], b: WR, ra: 5.4, rb: 5, col: FUR, k: 1.5, m: 1 },
    { g: 'hook', a: WR, b: [-31, 36, 46], ra: 5.4, rb: 4, col: SMOKE, k: 0.8, m: 1 },
    { g: 'hook', a: [-31, 36, 46], b: [-42, 26, 41], ra: 4, rb: 2.6, col: BONE, k: 0.4, m: 1 },
    { g: 'hook', a: [-42, 26, 41], b: [-45, 12, 32], ra: 2.6, rb: 0.3, col: BONE, k: 0.6, m: 1 },
    // ruff
    B({ c: [-3, 53, 0], r: [21, 10, 25], col: SMOKE, k: 1 }),
    B({ a: [-16, 56, 0], b: [-31, 45, 0], ra: 7, rb: 0.5, col: SMOKE, k: 1 }),
    B({ a: [-13, 55, 14], b: [-25, 41, 21], ra: 7.5, rb: 0.5, col: SMOKE, k: 1, m: 1 }),
    B({ a: [0, 54, 18], b: [1, 37, 30], ra: 7.5, rb: 0.5, col: SMOKE, k: 1, m: 1 }),
    // head, upside down: crown below, chin above; a leaf-shaped blade on the nose
    H({ c: [-12, 34, 0], r: [16, 13.5, 16], col: FUR, k: 2 }),
    H({ c: [-25, 36, 0], r: [10, 7.5, 9.5], col: BONE, k: 1.5 }),
    H({ a: [-33, 35, 0], b: [-37, 19, 0], ra: 4, rb: 0.5, col: BONE, k: 0.8 }),
    { g: 'jaw', c: [-24, 44.5, 0], r: [9, 3.6, 7], rot: [0, 0, 0.1], col: FUR, k: 0.5 },
    H({ a: [-31, 40, 4.6], b: [-32.5, 49, 5], ra: 1.9, rb: 0.2, col: BONE, k: 0.3, m: 1 }),
    // ears: long tapering blades, pale inside, sweeping down and out like the flukes of an anchor
    { g: 'ear', a: EAR, b: EAR2, ra: 9.5, rb: 7, col: FUR, k: 1.5, m: 1 },
    { g: 'ear2', a: EAR2, b: EAR3, ra: 7, rb: 4, col: FUR, k: 1.5, m: 1 },
    { g: 'ear2', a: EAR3, b: [-27, -10, 62], ra: 4, rb: 0.4, col: FUR, k: 1.5, m: 1 },
    // paint: the eye in the void
    B({ paint: 1, c: [-17, 88, 0], r: [5.5, 16, 13], col: MOON }),
    B({ paint: 1, c: [-17, 88, 0], r: [6, 13, 2.8], col: VOID }),
    { g: 'ear', paint: 1, a: add(mix(EAR, EAR2, 0.55), [-8, 3, 1]), b: add(EAR2, [-6, 2.5, 1]), ra: 3, rb: 4.2, col: SMOKE, m: 1 },
    { g: 'ear2', paint: 1, a: add(EAR2, [-6, 2.5, 1]), b: add(EAR3, [-4, 2, 5]), ra: 4.2, rb: 0.8, col: SMOKE, m: 1 },
    // mask, eyes, nostril
    H({ paint: 1, c: [-24, 34, 8], r: [7, 9, 7.5], rot: [0.3, 0, 0], col: BONE, m: 1 }),
    H({ paint: 1, c: [-25, 35.4, 11], r: [7, 4, 6.2], rot: [0.75, 0, 0], col: VOID, m: 1 }),
    H({ paint: 1, c: [-25, 36.1, 11.2], r: [7, 2.1, 4.8], rot: [0.75, 0, 0], col: MOON, m: 1 }),
    H({ paint: 1, c: [-25, 36.1, 10.6], r: [7, 2.4, 0.8], col: VOID, m: 1 }),
    H({ paint: 1, c: [-35, 39, 0], r: [4, 1.6, 5], col: VOID }),
  ] };
  // the head is modelled small and grown about its nape
  const NAPE = [-8, 38, 0], BIG = 1.25, big = (v) => v && add(NAPE, mul(sub(v, NAPE), BIG));
  for (const p of globalThis.MODEL.parts) if (p.g === 'head' || p.g === 'jaw') { p.a = big(p.a); p.b = big(p.b); p.c = big(p.c); p.r = p.r && mul(p.r, BIG); p.ra *= BIG; p.rb *= BIG; }
  // everything above is measured from the head; lift it so the ear tips hang just clear of the ground
  const M = globalThis.MODEL, LIFT = 14;
  for (const p of M.parts) for (const n of ['a', 'b', 'c']) if (p[n]) p[n] = add(p[n], [0, LIFT, 0]);
  for (const s of [M.anim, M.atk, M.cast]) for (const q of Object.values(s)) q.piv = add(q.piv, [0, LIFT, 0]);
})();
