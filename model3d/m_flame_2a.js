// flame_2a 炭团球 — concept: a little lava crab whose shell is a round ball of charcoal; the fire seed hidden inside glows through
// the cracks of the dome. Big round eyes on short stalks, two stubby pincers with hot inner edges, six short tucked legs with
// ember tips. Line: 炭团球 → 煨石兽 (big-clawed crab, cinder hump) → 熔甲巨兽 (giant volcano-shell crab, other agent).
// Units: forward -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#5a4c5a', DARK = '#322a38', ASH = '#e8e0da', EMB = '#ff5a1e', HOT = '#ffb83a', IRIS = '#ffa02a', INK = '#10183a';
  const C = [0, 26, 0], R = [18, 16, 20];                          // the charcoal dome
  const surf = (dx, dy, dz) => { const s = 1 / Math.hypot(dx / R[0], dy / R[1], dz / R[2]); return [C[0] + dx * s, C[1] + dy * s, C[2] + dz * s]; };
  const V = [-0.6, 0.12, 0.79];                                    // towards the camera
  const P = [
    { c: C, r: R, col: MAIN, k: 3 },
    { c: [0, 14, 0], r: [15, 5.5, 17], col: ASH, k: 2.5 },        // pale underside
    { c: [-17, 19, 0], r: [2.6, 3.4, 6.5], col: DARK, k: 1.2 },   // mouthparts
    // eyes on short stalks, big and round (alert)
    { g: 'eye', a: [-11, 37, 5.5], b: [-14, 45, 7], ra: 2.6, rb: 2.2, col: MAIN, k: 1, m: 1 },
    { g: 'eye', c: [-14.5, 48.5, 7.4], r: [4.6, 4.6, 4.6], col: '#ffffff', k: 0.6, m: 1 },
  ];
  for (const s of [1, -1]) {
    const e = [-14.5, 48.5, 7.4 * s];
    P.push({ g: s > 0 ? 'eye' : 'eyeM', paint: 1, c: e.map((v, i) => v + V[i] * 3.6), r: [2.9, 2.9, 2.9], col: IRIS });
    P.push({ g: s > 0 ? 'eye' : 'eyeM', paint: 1, c: e.map((v, i) => v + V[i] * 4.4), r: [1.2, 2.1, 1.2], col: INK });
  }
  // stubby pincers held in front (mirrored)
  P.push(
    { g: 'claw', a: [-11, 17, 14], b: [-21, 16, 20], ra: 3.4, rb: 3, col: MAIN, k: 1.2, m: 1 },
    { g: 'claw', c: [-27.5, 17.5, 20], r: [8, 6.4, 5.6], rot: [0, 0.45, 0.1], col: MAIN, k: 1.2, m: 1 },
    { g: 'fingU', a: [-32, 20.5, 19], b: [-40, 21.5, 16], ra: 3.2, rb: 0.9, col: MAIN, k: 0.8, m: 1 },
    { g: 'fingL', a: [-32, 14.5, 19], b: [-39, 13.5, 16.5], ra: 2.8, rb: 0.8, col: MAIN, k: 0.8, m: 1 },
    { g: 'claw', paint: 1, a: [-32, 17.5, 19.5], b: [-39, 17.5, 16.5], ra: 1.9, rb: 1.2, col: EMB, m: 1 },
    { g: 'fingU', paint: 1, a: [-36, 21, 17.5], b: [-40, 21.5, 16], ra: 3, rb: 1.8, col: EMB, m: 1 }, { g: 'fingL', paint: 1, a: [-35.5, 14, 18], b: [-39, 13.5, 16.5], ra: 2.8, rb: 1.8, col: EMB, m: 1 },
    { g: 'fingU', paint: 1, c: [-40, 21.5, 16], r: [1.9, 1.9, 1.9], col: HOT, m: 1 }, { g: 'fingL', paint: 1, c: [-39, 13.5, 16.5], r: [1.8, 1.8, 1.8], col: HOT, m: 1 },
  );
  // six stout crab legs set wide and low: two thick segments, the second tapering to a pointed ember tip (added after the body drop)
  const L = [];
  for (const [x, dx] of [[-8, -6], [1, 0], [10, 6]]) {
    const hip = [x, 11, 13], knee = [x + dx * 0.6, 15, 25], tip = [x + dx * 1.4, 0.4, 32];
    L.push({ a: hip, b: knee, ra: 5.2, rb: 4.6, col: MAIN, k: 1.4, m: 1 }, { a: knee, b: tip, ra: 4.6, rb: 0.8, col: MAIN, k: 1, m: 1 });
    L.push({ paint: 1, c: [tip[0], tip[1] + 3, tip[2]], r: [3.6, 5, 3.6], col: EMB, m: 1 });
  }
  // the fire seed glowing through the dome, jagged tapering cracks radiating from it (all ends on the surface)
  const seed = [-0.25, 0.8, 0.55];
  P.push({ paint: 1, c: surf(...seed), r: [4.2, 3.6, 4.2], col: HOT }, { paint: 1, c: surf(...seed), r: [6.2, 5.4, 6.2], col: EMB });
  const zig = (pts, r0) => { for (let i = 0; i + 1 < pts.length; i++) P.push({ paint: 1, a: surf(...pts[i]), b: surf(...pts[i + 1]), ra: r0 * (1 - i * 0.3), rb: r0 * (1 - (i + 1) * 0.3), col: EMB }); };
  zig([seed, [0.05, 0.95, 0.25], [0.2, 0.95, -0.15], [0.55, 0.85, -0.35]], 1.5);
  zig([seed, [0.15, 0.55, 0.75], [0.1, 0.3, 0.95], [0.4, 0.15, 0.9]], 1.5);
  zig([seed, [-0.55, 0.55, 0.6], [-0.6, 0.3, 0.75], [-0.85, 0.15, 0.5]], 1.4);
  zig([[0.15, 0.55, 0.75], [0.5, 0.55, 0.6], [0.65, 0.3, 0.7]], 1.1);
  // body sits low: drop everything but the legs by 5
  for (const p of P) for (const key of ['c', 'a', 'b']) if (p[key]) p[key] = [p[key][0], p[key][1] - 5, p[key][2]];
  // everything but the legs belongs to the body group, which only moves in the attack clips (no entry in anim)
  for (const p of P) if (!p.g) p.g = 'body';
  P.push(...L);
  // idle: the pincers lift in turn and snap open and shut, the eye stalks sway against each other
  const anim = {
    claw: { piv: [-11, 12, 14], ax: 'z', amp: -0.14, alt: 1 },
    fingU: { piv: [-32, 15.5, 19], ax: 'z', amp: -0.26, alt: 1, up: 'claw' }, fingL: { piv: [-32, 9.5, 19], ax: 'z', amp: 0.22, alt: 1, up: 'claw' },
    eye: { piv: [-11, 32, 5.5], ax: 'z', amp: 0.16, alt: 1 }, eyeM: { piv: [-11, 32, -5.5], ax: 'z', amp: -0.16 },
  };
  // clip helper: 'push' slides the body (a tiny turn about a pivot far below = a shift along -x), the feet stay planted
  // atk: shoves forward with a double uppercut of both pincers, snapping shut; cast: bows so the fire seed in its dome glares at the enemy, pincers spread
  const atk = {
    push: { piv: [0, -500, 0], ax: 'z', amp: 0.02 }, body: { piv: [0, 9, 0], ax: 'z', amp: 0.06, up: 'push' },
    arms: { piv: [-11, 12, 14], ax: 'z', amp: -0.83, up: 'body', d: 0.03 }, claw: { piv: [-11, 12, 14], ax: 'y', amp: -0.1, up: 'arms', d: 0.05 },
    fingU: { piv: [-32, 15.5, 19], ax: 'z', amp: 0.22, up: 'claw', d: 0.08 }, fingL: { piv: [-32, 9.5, 19], ax: 'z', amp: -0.2, up: 'claw', d: 0.08 },
    eye: { piv: [-11, 32, 5.5], ax: 'z', amp: -0.35, up: 'body', d: 0.14 }, eyeM: { piv: [-11, 32, -5.5], ax: 'z', amp: -0.35, up: 'body', d: 0.14 },
  };
  const cast = {
    body: { piv: [2, 13, 0], ax: 'z', amp: 0.45 },
    arms: { piv: [-11, 12, 14], ax: 'z', amp: -0.65, up: 'body', d: 0.03 }, claw: { piv: [-11, 12, 14], ax: 'y', amp: 0.7, up: 'arms', d: 0.08 },
    fingU: { piv: [-32, 15.5, 19], ax: 'z', amp: -0.5, d: 0.14, up: 'claw' }, fingL: { piv: [-32, 9.5, 19], ax: 'z', amp: 0.45, d: 0.14, up: 'claw' },
    eye: { piv: [-11, 32, 5.5], ax: 'z', amp: -0.25, up: 'body', d: 0.1 }, eyeM: { piv: [-11, 32, -5.5], ax: 'z', amp: -0.25, up: 'body', d: 0.1 },
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, anim, atk, cast, span: 68, cx: -7, cy: 46, parts: P };  // same span/cy as flame_2b and flame_2c
})();
