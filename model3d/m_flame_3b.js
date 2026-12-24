// flame_3b 烬羽凰 — the ash sparrow grown into a proud firebird on foot (≈115 units): tall gold legs in mid-stride, chest thrown
// out, head high under long swept flame plumes, the two wings held half-open and drooping from the shoulders like a flaring
// cloak of fire (deep red at the body → ember → gold at the edge), and a long flame train sweeping back along the ground to
// golden fire tassels. Same palette as 灰烬雀: ash grey, ember, gold, pale chest.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#5c5466', DARK = '#3a3344', BELLY = '#e6dcd8', EMB = '#ff6a2a', GOLD = '#ffc94a', DEEP = '#e2421c', INK = '#10183a';
  const nz = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (...v) => [0, 1, 2].map((i) => v.reduce((s, p) => s + p[i], 0)), mul = (v, s) => v.map((x) => x * s);
  const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  // rotation laying a flat ellipsoid's long axis (local x) along u and its thin axis (local y) along n
  const orient = (u, n) => { u = nz(u); n = nz(n.map((x, i) => x - dot(n, u) * u[i])); const w = cross(u, n); return [Math.atan2(n[2], w[2]), Math.asin(-u[2]), Math.atan2(u[1], u[0])]; };
  // a flat feather growing from base along u, lying in the plane with normal n
  const fea = (base, u, L, w, n, col) => ({ c: add(base, mul(nz(u), L / 2 - 1.5)), r: [L / 2, 1.4, w], rot: orient(u, n), col, k: 1, m: 1 });
  // a flat band through a list of points, thin in z (a flame plume seen from the side)
  const band = (pts, ws, col, m) => pts.slice(0, -1).map((p, i) => { const u = add(pts[i + 1], mul(p, -1)); return Object.assign({ c: lerp(p, pts[i + 1], 0.5), r: [Math.hypot(...u) / 2 + 4.5, 1.8, ws[i]], rot: orient(u, [0, 0, 1]), col, k: 2.5 }, m ? { m: 1 } : {}); });
  const tassel = (P, list, m) => list.map(([dx, dy, dz, ra, col]) => Object.assign({ a: P, b: add(P, [dx, dy, dz]), ra, rb: 0.4, col, k: 1.4 }, m ? { m: 1 } : {}));

  // cloak wing (near side, mirrored): arm lifted out from the shoulder, feathers hanging down and back like a cape
  const S = [-1, 80, 9], E = [6, 87, 18], W = [18, 84, 27], N0 = nz([-0.3, 0.12, 1]);
  const tag = (g, list) => list.map((p) => Object.assign({ g: typeof g === 'string' ? g : g(list.indexOf(p)) }, p));
  const wing = [
    { g: 'wing', a: S, b: E, ra: 5, rb: 4, col: DEEP, k: 3, m: 1 },
    { g: 'wing', a: E, b: W, ra: 4, rb: 2.8, col: DEEP, k: 2, m: 1 },
    { g: 'wing', c: add(lerp(S, W, 0.55), [0, -6, 2]), r: [14, 2.4, 9], rot: orient(add(W, mul(S, -1)), N0), col: DEEP, k: 1.5, m: 1 },
    ...tag('wing', [[0.3, 38], [0.55, 41], [0.8, 43]].map(([t, L]) => fea(lerp(S, W, t), [0.28, -1, 0.12], L, 5, N0, EMB))),
    // primaries fanned from straight down to down-back: the cloak's burning gold edge
    ...tag('prim', [[0, 49, GOLD], [0.25, 47, GOLD], [0.5, 43, GOLD], [0.75, 37, EMB], [1, 30, EMB]].map(([t, L, col]) => fea(W, add(mul(nz([0.15, -1, 0.15]), Math.cos(t * 1.3)), mul(nz([1, -0.3, 0.1]), Math.sin(t * 1.3))), L, 4.6, N0, col))),
  ];
  // near (forward) leg and far (pushing-off) leg: feathered thigh, long gold shank, scaled foot with three toes + hallux
  const leg = (hip, knee, ankle, foot, toes, hal, claws) => [
    { c: hip, r: [7.5, 9.5, 5.5], rot: [0, 0, 0.3], col: MAIN, k: 4 },
    { a: knee, b: ankle, ra: 3.1, rb: 2.4, col: GOLD, k: 0.8 },
    { a: ankle, b: foot, ra: 2.4, rb: 1.9, col: GOLD, k: 1.2 },
    ...toes.map((t) => ({ a: foot, b: t, ra: 1.4, rb: 0.8, col: GOLD, k: 0.7 })),
    { a: foot, b: hal, ra: 1.2, rb: 0.6, col: GOLD, k: 0.7 },
    ...(claws ? toes.map((t) => ({ a: t, b: add(t, [-2.6, -0.6, 0]), ra: 0.8, rb: 0.2, col: INK, k: 0.4 })) : []),
  ];
  // idle: head and crest, cloak wings swaying open and shut with the gold primaries trailing, flame train sweeping sideways
  // (alt on the mirrored side bands makes both sides sweep the same way as the middle band; they need ph 0; the middle band's lag keeps its tip inside the frame)
  const anim = { head: { piv: [-15, 95, 0], ax: 'z', amp: 0.07 }, crest: { piv: [-17, 108, 0], ax: 'z', amp: 0.14, ph: -0.6, up: 'head' },
    wing: { piv: S, ax: 'x', amp: -0.14 }, prim: { piv: W, ax: 'x', amp: -0.2, ph: -0.5, up: 'wing' },
    train: { piv: [24, 50, 0], ax: 'y', amp: 0.045, ph: -1 }, train2: { piv: [43, 17, 0], ax: 'y', amp: 0.055, ph: -1, up: 'train' }, train3: { piv: [70, 3.8, 0], ax: 'y', amp: 0.11, ph: -1.2, up: 'train2' },
    tuft: { piv: [86, 3.6, 0], ax: 'z', amp: 0.15, f: 2, ph: 0.8, up: 'train3' }, side: { piv: [24, 50, 3], ax: 'y', amp: 0.07, alt: 1 }, side2: { piv: [51, 11, 10.5], ax: 'y', amp: 0.1, alt: 1, up: 'side' },
    beak: { piv: [-26, 101.5, 0], ax: 'z', amp: 0, up: 'head' } };
  // atk: talon kick — leans back on the far leg and drives the near leg's claws out at chest height, cloak thrown open, beak screaming
  const atk = { train: { ...anim.train, ax: 'z', amp: 0.055, d: 0.05, wind: 0 }, train2: { ...anim.train2, ax: 'z', amp: 0.09, d: 0.11, wind: 0 },
    train3: { ...anim.train3, ax: 'z', amp: 0.18, d: 0.17, wind: 0 }, tuft: { ...anim.tuft, amp: 0.33, d: 0.21 },
    torso: { piv: [9, 50, 0], ax: 'z', amp: -0.12 }, head: { ...anim.head, amp: 0.2, up: 'torso', d: 0.05 }, crest: { ...anim.crest, amp: -0.25, d: 0.14 }, beak: { ...anim.beak, amp: 0.5, d: 0.06 },
    legU: { piv: [2, 49, 6.5], ax: 'z', amp: -1.35, d: 0.02 }, legL: { piv: [5, 25, 7], ax: 'z', amp: 0.75, up: 'legU', d: 0.06 }, talon: { piv: [-11, 2.8, 6.5], ax: 'z', amp: 0.05, up: 'legL', d: 0.06 },
    wing: { ...anim.wing, ax: 'z', amp: 0.3, up: 'shld', d: 0.04 }, prim: { ...anim.prim, ax: 'z', amp: 0.2, d: 0.12 }, shld: { piv: S, ax: 'x', amp: -0.55, up: 'torso' } };
  // cast: phoenix display — wings flung up and wide, head high and crying, the flame train lifted off the ground and fanned out behind
  const cast = { torso: { piv: [9, 50, 0], ax: 'z', amp: -0.08 }, head: { ...anim.head, amp: -0.25, up: 'torso', d: 0.05 }, crest: { ...anim.crest, amp: -0.2, d: 0.14 }, beak: { ...anim.beak, amp: 0.6, d: 0.08 },
    wing: { ...anim.wing, ax: 'z', amp: 1.88, up: 'shld', d: 0.04, wind: 0.19 }, prim: { ...anim.prim, ax: 'z', amp: 0.1, d: 0.12 }, shld: { piv: S, ax: 'x', amp: 0.42, up: 'torso' },
    train: { ...anim.train, ax: 'z', amp: 0.1, d: 0.06 }, train2: { ...anim.train2, ax: 'z', amp: 0.12, d: 0.1 }, train3: { ...anim.train3, ax: 'z', amp: 0.35, d: 0.15 }, tuft: { ...anim.tuft, amp: 0.4, d: 0.2 },
    side: { piv: [24, 50, 3], ax: 'y', amp: -0.12, d: 0.08 }, side2: { ...anim.side2, ax: 'z', amp: 0.2, up: 'side', d: 0.16 } };
  // bias = -amp*sin(ph): phase lags without changing the still pose at phase 0
  for (const q of Object.values(anim)) { q.bias = -q.amp * Math.sin(q.ph || 0); }
  globalThis.MODEL = { pad: 4, yaw: 0.62, pitch: 0.14, span: 66, cx: 24, cy: 62, anim, atk, cast, parts: [  // same span and ground line as flame_3a
    // upright torso, chest thrown out, long neck, head held high
    { g: 'torso', c: [8, 60, 0], r: [19, 12, 11.5], rot: [0, 0, -0.5], col: MAIN, k: 4 },
    { g: 'torso', c: [-6, 72, 0], r: [13.5, 15, 12.5], col: MAIN, k: 7 },
    { g: 'torso', a: [-9, 80, 0], b: [-15, 94, 0], ra: 8, rb: 5.6, col: MAIN, k: 5 },
    { g: 'torso', a: [-15, 94, 0], b: [-17, 99, 0], ra: 5.6, rb: 5.2, col: MAIN, k: 4 },
    { g: 'head', c: [-19, 103, 0], r: [10, 7.5, 7], rot: [0, 0, -0.1], col: MAIN, k: 4 },
    // hooked gold beak
    { g: 'head', a: [-28, 102, 0], b: [-37, 99, 0], ra: 3.2, rb: 0.8, col: GOLD, k: 1.2 },
    { g: 'head', a: [-36.5, 99.6, 0], b: [-38.5, 96.6, 0], ra: 1.1, rb: 0.35, col: GOLD, k: 0.6 },
    // lower beak, hidden inside the closed beak; it only shows when a clip opens it
    { g: 'beak', a: [-28, 101.4, 0], b: [-35, 99.2, 0], ra: 2.2, rb: 0.6, col: GOLD, k: 0.3 },
    // long swept flame crest
    { g: 'crest', a: [-17, 109, 0], b: [5, 122, 0], ra: 3.6, rb: 0.5, col: EMB, k: 2.2 },
    { g: 'crest', a: [-16, 108, 2.5], b: [3, 114, 6.5], ra: 2.9, rb: 0.45, col: GOLD, k: 2, m: 1 },
    // narrow confident eyes under a brow ridge
    { g: 'head', c: [-22, 104, 4.8], r: [3.8, 2.8, 2.4], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-27.5, 105.4, 5.4], b: [-17, 107.8, 6.2], ra: 1.2, rb: 1.7, col: DARK, k: 1, m: 1 },
    ...wing,
    // legs in mid-stride
    ...tag((i) => (i < 2 ? 'legU' : i < 3 ? 'legL' : 'talon'), leg([2, 49, 6.5], [0.5, 45, 7], [5, 25, 7], [-11, 2.8, 6.5], [[-20, 1, 3.8], [-21.5, 1, 6.8], [-19, 1, 9.5]], [-5, 1, 6.5], true)),
    ...leg([9, 48.5, -6.5], [11, 45, -6.5], [30, 28, -6.5], [27, 3.2, -6.5], [[19, 1, -9.5], [18, 1, -6.5], [20, 1, -3.5]], [31, 1, -6.5], false),
    // long flame train sweeping down to the ground and back along it, ending in golden fire tassels
    ...tag((i) => ['train', 'train', 'train2', 'train2', 'train3'][i], band([[24, 50, 0], [33, 33, 0], [43, 17, 0], [55, 7, 0], [70, 3.8, 0], [86, 3.6, 0]], [9, 8, 7, 5.8, 4.6], EMB)),
    ...tag('tuft', tassel([86, 3.6, 0], [[10, 9, 0.5, 4.4, GOLD], [13, 2.5, 1, 3.6, EMB], [9, -1.5, 1, 3, DEEP]])),
    ...tag((i) => (i < 3 ? 'side' : 'side2'), band([[24, 50, 3], [32, 35, 6], [41, 21, 8.5], [51, 11, 10.5], [63, 5.5, 12], [74, 4.2, 12.5]], [5.2, 5, 4.6, 4, 3.4], DEEP, 1)),
    ...tag('side2', tassel([74, 4.2, 12.5], [[9, 8, 0.5, 3.6, GOLD], [11, 1.5, 0.5, 3, EMB]], 1)),
    // paint: pale throat-and-chest stripe, nostril, iris, pupil, ember face streak
    { g: 'torso', paint: 1, a: [-20, 95, 0], b: [-21, 70, 0], ra: 3.8, rb: 7, col: BELLY },
    { g: 'head', paint: 1, c: [-30.5, 102.2, 2.4], r: [1, 0.7, 1], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-23.1, 103.8, 6.7], r: [2.4, 2.3, 1.7], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-23.5, 103.8, 7.4], r: [0.75, 1.8, 1.3], col: INK, m: 1 },
    { g: 'head', paint: 1, a: [-19, 106.2, 5.8], b: [-11, 108.6, 5], ra: 1.2, rb: 0.9, col: EMB, m: 1 },
  ] };
})();
