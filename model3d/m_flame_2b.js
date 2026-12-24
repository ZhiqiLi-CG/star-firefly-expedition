// flame_2b 煨石兽 — concept: the coal-ball crab grown into a broad, big-clawed crab in a threat display — the far pincer raised
// high and open, the near one low and ready. Wide carapace with ash-tipped rim spikes; on its back a low cinder hump crusted
// with ash, its cracks and vent glowing like coal under ash (the start of 熔甲巨兽's volcano). Eyes on longer stalks, half-lidded.
// Units: forward -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#5a4c5a', DARK = '#322a38', ASH = '#e8e0da', EMB = '#ff5a1e', HOT = '#ffb83a', IRIS = '#ffa02a', INK = '#10183a';
  const C = [0, 31, 0], R = [24, 15, 28];
  const surf = (dx, dy, dz) => { const s = 1 / Math.hypot(dx / R[0], dy / R[1], dz / R[2]); return [C[0] + dx * s, C[1] + dy * s, C[2] + dz * s]; };
  const V = [-0.58, 0.14, 0.8];
  const P = [
    { c: C, r: R, col: MAIN, k: 3 },
    { c: [0, 19, 0], r: [20, 5, 24], col: ASH, k: 2.5 },          // pale underside
    { c: [-21, 34, 0], r: [5, 5, 14], col: MAIN, k: 2.5 },         // front brow of the shell
    { c: [-22, 26, 0], r: [2.6, 4, 8], col: DARK, k: 1.2 },        // mouthparts
    // crusted plates on the back (coal under ash)
    { c: [-6, 43, 9], r: [9, 4.5, 9], col: MAIN, k: 2 },
    { c: [8, 44, 6], r: [10, 4.5, 10], col: MAIN, k: 2 },
    { c: [2, 44, -9], r: [10, 4.5, 9], col: MAIN, k: 2 },
    // eyes on longer stalks, half-lidded
    { g: 'eye', a: [-17, 40, 7], b: [-21, 55, 8.5], ra: 2.5, rb: 2.1, col: MAIN, k: 1, m: 1 },
    { g: 'eye', c: [-21.5, 58, 8.8], r: [4.2, 4.2, 4.2], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'eye', c: [-21.5, 61, 8.8], r: [5, 2.8, 5], col: MAIN, k: 0.6, m: 1 },
  ];
  for (const s of [1, -1]) {
    const e = [-21.5, 57.2, 8.8 * s];
    P.push({ g: s > 0 ? 'eye' : 'eyeM', paint: 1, c: e.map((v, i) => v + V[i] * 3.4), r: [2.6, 2.6, 2.6], col: IRIS });
    P.push({ g: s > 0 ? 'eye' : 'eyeM', paint: 1, c: e.map((v, i) => v + V[i] * 4.1), r: [1, 1.9, 1], col: INK });
  }
  // ash-tipped spikes on the front-side rim of the carapace
  for (const th of [1.3, 1.75, 2.2]) {
    const d = [-Math.cos(th), 0.2, Math.sin(th)], b = surf(...d), tip = [b[0] + d[0] * 9, b[1] + 4, b[2] + d[2] * 9];
    P.push({ a: b, b: tip, ra: 4, rb: 0.5, col: MAIN, k: 1.2, m: 1 });
  }
  // far pincer raised high and open
  P.push(
    { g: 'armF', a: [-12, 36, -18], b: [-24, 43, -29], ra: 5, rb: 4.6, col: MAIN, k: 1.4 },
    { g: 'armF', a: [-24, 43, -29], b: [-32, 57, -29], ra: 4.6, rb: 4.4, col: MAIN, k: 1.2 },
    { g: 'clawF', c: [-38, 65, -28], r: [13, 9.5, 7.5], rot: [0, 0, -0.98], col: MAIN, k: 1.2 },
    { g: 'fingFU', a: [-40, 75, -27], b: [-46, 92, -25], ra: 5, rb: 1.2, col: MAIN, k: 0.9 },
    { g: 'fingFL', a: [-46, 70, -27], b: [-62, 77, -25], ra: 4.8, rb: 1.2, col: MAIN, k: 0.9 },
    { g: 'clawF', paint: 1, a: [-43.5, 75, -26.5], b: [-51, 83, -25], ra: 3.4, rb: 1.6, col: EMB },
    { g: 'fingFU', paint: 1, a: [-43.5, 84, -26], b: [-46, 92, -25], ra: 4.6, rb: 2.6, col: EMB }, { g: 'fingFL', paint: 1, a: [-54, 74, -26], b: [-62, 77, -25], ra: 4.6, rb: 2.6, col: EMB },
    { g: 'fingFU', paint: 1, c: [-46, 92, -25], r: [2.8, 2.8, 2.8], col: HOT }, { g: 'fingFL', paint: 1, c: [-62, 77, -25], r: [2.8, 2.8, 2.8], col: HOT },
  );
  // near pincer held low and forward
  P.push(
    { g: 'armN', a: [-12, 31, 18], b: [-24, 26, 28], ra: 4.6, rb: 4.2, col: MAIN, k: 1.4 },
    { g: 'armN', a: [-24, 26, 28], b: [-34, 31, 30], ra: 4.4, rb: 4.4, col: MAIN, k: 1.2 },
    { g: 'armN', c: [-45, 33, 30], r: [13.5, 9.5, 7.5], rot: [0, 0.3, 0.08], col: MAIN, k: 1.2 },
    { g: 'fingNU', a: [-55, 37.5, 28], b: [-71, 38, 24.5], ra: 5, rb: 1.2, col: MAIN, k: 0.9 },
    { g: 'fingNL', a: [-55, 28, 28], b: [-69, 26, 24.5], ra: 4.6, rb: 1.1, col: MAIN, k: 0.9 },
    { g: 'armN', paint: 1, a: [-54, 33, 29], b: [-68, 32.5, 25.5], ra: 2.6, rb: 1.4, col: EMB },
    { g: 'fingNU', paint: 1, a: [-63, 38, 26.5], b: [-71, 38, 24.5], ra: 4.6, rb: 2.6, col: EMB }, { g: 'fingNL', paint: 1, a: [-62, 27, 26.5], b: [-69, 26, 24.5], ra: 4.4, rb: 2.6, col: EMB },
    { g: 'fingNU', paint: 1, c: [-71, 38, 24.5], r: [2.8, 2.8, 2.8], col: HOT }, { g: 'fingNL', paint: 1, c: [-69, 26, 24.5], r: [2.8, 2.8, 2.8], col: HOT },
  );
  // six stout crab legs set wide and low: two thick segments, the second tapering to a pointed ember tip (added after the body drop)
  const L = [];
  for (const [x, dx] of [[-5, -8], [5, 0], [15, 8]]) {
    const hip = [x, 15, 21], knee = [x + dx * 0.6, 21, 37], tip = [x + dx * 1.4, 0.4, 46];
    L.push({ a: hip, b: knee, ra: 6.6, rb: 5.8, col: MAIN, k: 1.6, m: 1 }, { a: knee, b: tip, ra: 5.8, rb: 1, col: MAIN, k: 1.1, m: 1 });
    L.push({ paint: 1, c: [tip[0], tip[1] + 3.4, tip[2]], r: [4, 5.2, 4], col: EMB, m: 1 });
  }

  // ash crust on the hump, glowing vent and cracks; cracks on the near flank of the carapace
  P.push(
    { paint: 1, c: [-6, 48, 9], r: [8, 2.4, 8], col: ASH }, { paint: 1, c: [8, 49, 6], r: [9, 2.4, 9], col: ASH }, { paint: 1, c: [2, 49, -9], r: [9, 2.4, 8], col: ASH },
    // glowing seams between the plates
    { paint: 1, a: [-14, 44, 2], b: [1, 46, 1], ra: 2.6, rb: 2.8, col: EMB }, { paint: 1, a: [1, 46, 1], b: [16, 44, -2], ra: 2.8, rb: 2, col: EMB },
    { paint: 1, a: [1, 46, 1], b: [2, 43, 16], ra: 2.6, rb: 2.2, col: EMB }, { paint: 1, a: [2, 43, 16], b: [0, 38, 24], ra: 2.2, rb: 1.4, col: EMB },
    { paint: 1, c: [1, 46.5, 1], r: [3.2, 2.2, 3.2], col: HOT },
  );
  const zig = (pts, r0) => { for (let i = 0; i + 1 < pts.length; i++) P.push({ paint: 1, a: surf(...pts[i]), b: surf(...pts[i + 1]), ra: r0 * (1 - i * 0.3), rb: r0 * (1 - (i + 1) * 0.3), col: EMB }); };
  zig([[-0.1, 0.75, 0.6], [-0.3, 0.45, 0.8], [-0.25, 0.15, 0.95]], 1.5);
  zig([[0.25, 0.7, 0.6], [0.35, 0.4, 0.8], [0.6, 0.2, 0.75]], 1.4);
  // body sits low: drop everything but the legs by 7
  for (const p of P) for (const key of ['c', 'a', 'b']) if (p[key]) p[key] = [p[key][0], p[key][1] - 7, p[key][2]];
  // everything but the legs belongs to the body group, which only moves in the attack clips (no entry in anim)
  for (const p of P) if (!p.g) p.g = 'body';
  P.push(...L);
  // idle motion: sw(amp, lag) swings by amp with a phase lag, offset so that phase 0 is exactly the still pose
  const sw = (amp, ph = 0) => ({ amp, ph, bias: -amp * Math.sin(ph) });
  // idle: the raised far pincer waves its threat (arm, then wrist) and snaps, the low one lifts and snaps in turn, eye stalks sway
  const anim = {
    armF: { piv: [-12, 29, -18], ax: 'z', ...sw(0.1) }, clawF: { piv: [-32, 50, -29], ax: 'z', ...sw(0.2, -0.6), up: 'armF' },
    fingFU: { piv: [-40, 68, -27], ax: 'z', ...sw(-0.24), up: 'clawF' }, fingFL: { piv: [-46, 63, -27], ax: 'z', ...sw(0.24), up: 'clawF' },
    armN: { piv: [-12, 24, 18], ax: 'z', ...sw(0.09) },
    fingNU: { piv: [-55, 30.5, 28], ax: 'z', ...sw(0.24), up: 'armN' }, fingNL: { piv: [-55, 21, 28], ax: 'z', ...sw(-0.2), up: 'armN' },
    eye: { piv: [-17, 33, 7], ax: 'z', amp: 0.13, alt: 1 }, eyeM: { piv: [-17, 33, -7], ax: 'z', amp: -0.13 },
  };
  // clip helper: 'push' slides the body (a tiny turn about a pivot far below = a shift along -x), the feet stay planted
  // atk: the raised far pincer comes down like a hammer in front of the face while the near one is drawn back;
  // cast: bows the glowing cinder hump at the enemy with both pincers flung wide open
  const atk = {
    push: { piv: [0, -500, 0], ax: 'z', amp: 0.018 }, body: { piv: [0, 14, 0], ax: 'z', amp: 0.12, up: 'push' },
    hamF: { piv: [-12, 29, -18], ax: 'z', amp: 0.62, up: 'body', d: 0.02 }, armF: { piv: [-12, 29, -18], ax: 'y', amp: 0.55, up: 'hamF', d: 0.04 },
    clawF: { piv: [-32, 50, -29], ax: 'z', amp: 0.5, d: 0.06, up: 'armF' },
    fingFU: { piv: [-40, 68, -27], ax: 'z', amp: 0.3, d: 0.09, up: 'clawF' }, fingFL: { piv: [-46, 63, -27], ax: 'z', amp: -0.3, d: 0.09, up: 'clawF' },
    armN: { piv: [-12, 24, 18], ax: 'y', amp: 0.5, up: 'body', d: 0.1 },
    fingNU: { piv: [-55, 30.5, 28], ax: 'z', amp: -0.2, up: 'armN', d: 0.15 }, fingNL: { piv: [-55, 21, 28], ax: 'z', amp: 0.2, up: 'armN', d: 0.15 },
    eye: { piv: [-17, 33, 7], ax: 'z', amp: 0.25, up: 'body', d: 0.13 }, eyeM: { piv: [-17, 33, -7], ax: 'z', amp: 0.25, up: 'body', d: 0.13 },
  };
  const cast = {
    body: { piv: [4, 20, 0], ax: 'z', amp: 0.38 },
    liftF: { piv: [-12, 29, -18], ax: 'z', amp: -0.5, up: 'body', d: 0.03 }, armF: { piv: [-12, 29, -18], ax: 'y', amp: -0.5, up: 'liftF', d: 0.06 },
    clawF: { piv: [-32, 50, -29], ax: 'z', amp: 0.2, up: 'armF', d: 0.09 },
    fingFU: { piv: [-40, 68, -27], ax: 'z', amp: -0.4, up: 'clawF', d: 0.14 }, fingFL: { piv: [-46, 63, -27], ax: 'z', amp: 0.4, up: 'clawF', d: 0.14 },
    liftN: { piv: [-12, 24, 18], ax: 'z', amp: -0.5, up: 'body', d: 0.06 }, armN: { piv: [-12, 24, 18], ax: 'y', amp: 0.75, up: 'liftN', d: 0.09 },
    fingNU: { piv: [-55, 30.5, 28], ax: 'z', amp: -0.4, up: 'armN', d: 0.16 }, fingNL: { piv: [-55, 21, 28], ax: 'z', amp: 0.4, up: 'armN', d: 0.16 },
    eye: { piv: [-17, 33, 7], ax: 'z', amp: -0.2, up: 'body', d: 0.12 }, eyeM: { piv: [-17, 33, -7], ax: 'z', amp: -0.2, up: 'body', d: 0.12 },
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, anim, atk, cast, span: 68, cx: -11, cy: 46, parts: P };  // same span/cy as flame_2a and flame_2c
})();
