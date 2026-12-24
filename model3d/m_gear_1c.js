// gear_1c 飞轮蛙将 — the frog-machine has stood up and become an engine. A barrel hull with riveted belly plates on two sprung
// piston legs, a wide jawed head with two pressure gauges for eyes (the needle is the pupil), long piston arms, and the little
// flywheel of the last stage grown into a great spoked wheel that turns behind its shoulders like a halo. About 130 units tall.
// Line features: brass hull with a steel seam, orange working parts, teal lenses under slanting shutters, coil spring.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const BRASS = '#dba63f', BRONZE = '#8d5a2c', STEEL = '#8395a8', DARK = '#3b475b', ORANGE = '#f2682c', TEAL = '#2fd3c4', INK = '#151b2e', PALE = '#cdd6dc';
  const nor = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, add = (p, d, t) => p.map((v, i) => v + d[i] * t);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // rotation of an ellipsoid whose first axis runs along d and whose third axis is as close to n as possible
  const face = (d, n = [0, 0, 1]) => { const u = nor(d), v = nor(cross(n, u)), w = cross(u, v); return [Math.atan2(v[2], w[2]), -Math.asin(u[2]), Math.atan2(u[1], u[0])]; };
  // spring turns round a rod from a to b, each ring a little askew so that they read as one coil
  const coil = (g, a, b, ts, r, m) => ts.map((t) => { const d = nor(add(b, a, -1)); return { g, c: lerp(a, b, t), r: [2.3, r, r], rot: face(add(d, [0.3, 0.1, 0.2], 1)), col: STEEL, k: 0.3, ...(m ? { m: 1 } : {}) }; });
  const parts = [
    // hull: barrel, chest yoke, collar, one raised belly shield
    { g: 'torso', c: [6, 56, 0], r: [21, 25, 23], col: BRASS, k: 3 },
    { g: 'torso', c: [5, 83, 0], r: [20, 14.5, 31], col: BRASS, k: 5 },
    { g: 'torso', c: [2, 93, 0], r: [17, 5, 20], rot: [0, 0, 0.12], col: DARK, k: 0.6 },
    { g: 'torso', c: [-3, 58, 0], r: [16.5, 24, 18.5], rot: [0, 0, -0.03], col: PALE, k: 0.5 },
    // head: wide and flat, steel lip, bronze jaw
    { g: 'head', c: [-9, 104, 0], r: [21, 10, 22.5], rot: [0, 0, -0.06], col: BRASS, k: 1 },
    { g: 'head', c: [-11, 99.5, 0], r: [21, 4.2, 21.5], rot: [0, 0, 0.02], col: STEEL, k: 0.5 },
    { g: 'head', c: [-8, 97, 0], r: [18, 4, 18.5], col: INK, k: 0.4 },
    { g: 'jaw', c: [-9, 94, 0], r: [19, 6.2, 19.5], rot: [0, 0, 0.04], col: BRONZE, k: 0.5 },
  ];
  // seams between the belly plates, and their rivets
  for (const y of [46, 57, 68]) parts.push({ g: 'torso', paint: 1, c: [-14, y, 0], r: [12, 1, 19.5], col: DARK });
  for (const y of [51.5, 62.5]) for (const z of [-12, 12]) parts.push({ g: 'torso', paint: 1, c: [-15.2, y, z], r: [3.4, 1.6, 1.6], col: DARK });
  // gauges
  for (const s of [1, -1]) {
    const E = [-13, 113, 12.5 * s], V = nor(s > 0 ? [-0.86, 0.08, 0.5] : [-0.97, 0.08, 0.1]), at = (t) => add(E, V, t), g = s > 0 ? 'eye' : 'eyeF', R = face(V, [0, 1, 0]);
    parts.push(
      { g, c: E, r: [8.6, 8.6, 8.6], col: DARK, k: 0.8 }, { g, c: at(5.6), r: [2.8, 9.2, 9.2], rot: R, col: PALE, k: 0.4 }, { g, c: at(6.9), r: [2.8, 7, 7], rot: R, col: TEAL, k: 0.3 },
      { g: s > 0 ? 'needle' : 'needleF', paint: 1, a: add(at(9.6), [0, 1, 0], -3.6), b: add(at(9.6), [0, 1, 0], 4.6), ra: 2, rb: 0.7, col: INK },
      { g: s > 0 ? 'lid' : 'lidF', c: add(at(5), [0, 1, 0], 7), r: [7.6, 10.4, 4.2], rot: face(V, nor([s > 0 ? -0.45 : -0.05, 1, -0.32 * s])), col: ORANGE, k: 0.4 },
    );
  }
  // the great flywheel: axle through the yoke, 24 rim blocks (every fourth a steel counterweight), six spokes; set a
  // little to the far side so that the ring clears the head in the game's three-quarter view
  const W = [26, 95, -13], RW = 40, NR = 24, rim = (i, r) => [W[0], W[1] + r * Math.cos(i / NR * 2 * Math.PI), W[2] + r * Math.sin(i / NR * 2 * Math.PI)];
  for (let i = 0; i < NR; i++) { const h = i % 4 === 2; parts.push({ g: 'wheel', a: rim(i, RW), b: rim(i + 1, RW), ra: h ? 6 : 4.4, rb: h ? 6 : 4.4, col: h ? STEEL : ORANGE, k: 0.4 }); }
  for (let i = 0; i < 3; i++) parts.push({ g: 'wheel', a: rim(i * 4, RW - 3), b: rim(i * 4 + 12, RW - 3), ra: 2.6, rb: 2.6, col: STEEL, k: 0.4 });
  parts.push({ g: 'torso', a: [10, 86, 0], b: [30, 95, -13], ra: 8, rb: 6.5, col: DARK, k: 0.6 });
  // arms: brass upper cylinder, sprung rod forearm, bronze cuff, three-fingered hand with orange pads
  const arm = (S, E, H, F, u, f) => {
    parts.push({ g: u, c: S, r: [12.6, 12.4, 11.4], col: DARK, k: 0.6 }, { g: u, a: lerp(S, E, 0.1), b: E, ra: 8, rb: 8.8, col: BRASS, k: 0.8 }, { g: f, a: E, b: H, ra: 4, rb: 4, col: DARK, k: 0.5 },
      ...coil(f, E, H, [0.38, 0.55, 0.72], 7.2), { g: f, c: H, r: [8, 7.4, 8], col: BRONZE, k: 0.5 });
    for (const q of F) parts.push({ g: f, a: H, b: add(H, q, 1), ra: 3.6, rb: 3.2, col: DARK, k: 0.6 }, { g: f, a: add(H, q, 0.95), b: add(H, q, 1.35), ra: 4.4, rb: 3.4, col: ORANGE, k: 0.5 });
  };
  const NS = [4, 84, 32], NE = [15, 60, 47], NH = [-8, 38, 56], FS = [4, 84, -32], FE = [-10, 63, -48], FH = [-36, 76, -50];
  arm(NS, NE, NH, [[-8, -9, 7], [-13, -8, -2], [-3, -14, 0]], 'armN', 'foreN');
  arm(FS, FE, FH, [[-7, 13, -6], [-13, 8, 2], [-9, 1, 12]], 'armF', 'foreF');
  // legs: squat brass thighs, sprung shins, long steel feet
  const HP = [9, 40, 14], KN = [-9, 39, 32], AN = [10, 9, 35];
  parts.push({ a: HP, b: KN, ra: 13.5, rb: 10, col: BRASS, k: 1.5, m: 1 }, { a: KN, b: AN, ra: 5.5, rb: 5.5, col: DARK, k: 0.5, m: 1 }, ...coil(undefined, KN, AN, [0.42, 0.6, 0.78], 8.6, true),
    { a: [12, 6, 35], b: [-14, 4, 42], ra: 6.2, rb: 4, col: STEEL, k: 0.6, m: 1 }, { a: [2, 5, 36], b: [-15, 3.6, 27], ra: 5, rb: 3.6, col: STEEL, k: 0.8, m: 1 });
  const sw = (amp, ph = 0) => ({ amp, ph, bias: -amp * Math.sin(ph) }); // phase 0 = the still pose
  const pT = [8, 42, 0], pH = [4, 95, 0], pJ = [8, 97, 0], pE = [-12, 112, 12], pEF = [-12, 112, -12], pL = [-11, 119, 12], pLF = [-11, 119, -12], pN = [-21, 113, 17], pNF = [-22, 113, -11];
  // a real spin: four harmonics whose sum is an even ramp over the eight idle frames, one spoke gap (60 degrees) per cycle
  const spin = (piv, ax, step, up) => { const o = {}, K = 8; for (let f = 1; f <= 4; f++) { let c = 0, s = 0; for (let k = 0; k < K; k++) { const x = step * k / K, q = 2 * Math.PI * f * k / K; c += x * Math.cos(q); s += x * Math.sin(q); }
    const n = f === 4 ? K : K / 2; c /= n; s /= n; o['wheel' + (f === 1 ? '' : f)] = { piv, ax, f, amp: Math.hypot(c, s), ph: Math.atan2(c, s), up: f === 4 ? up : 'wheel' + (f + 1) }; if (f === 1) o.wheel.bias = step * (K - 1) / (2 * K); } return o; };
  const anim = {
    torso: { piv: pT, ax: 'z', ...sw(0.03) }, head: { piv: pH, ax: 'z', ...sw(-0.05, -0.5), up: 'torso' }, jaw: { piv: pJ, ax: 'z', ...sw(0.05, -0.9), up: 'head' },
    eye: { piv: pE, ax: 'y', amp: 0.08, up: 'head' }, eyeF: { piv: pEF, ax: 'y', amp: 0.08, up: 'head' }, lid: { piv: pL, ax: 'z', ...sw(0.09, -1), up: 'eye' }, lidF: { piv: pLF, ax: 'z', ...sw(0.09, -1), up: 'eyeF' },
    needle: { piv: pN, ax: 'x', amp: 0.35, f: 2, up: 'eye' }, needleF: { piv: pNF, ax: 'x', amp: 0.35, f: 2, up: 'eyeF' },
    armN: { piv: NS, ax: 'z', ...sw(0.07, -0.5), up: 'torso' }, foreN: { piv: NE, ax: 'z', ...sw(-0.1, -0.9), up: 'armN' },
    armF: { piv: FS, ax: 'z', ...sw(-0.07, -0.3), up: 'torso' }, foreF: { piv: FE, ax: 'z', ...sw(0.14, -0.9), up: 'armF' },
    ...spin(W, 'x', Math.PI / 3, 'torso'),
  };
  const face0 = { eye: { piv: pE, ax: 'z', amp: 0, up: 'head' }, eyeF: { piv: pEF, ax: 'z', amp: 0, up: 'head' } };
  // atk: the wheel kicks over and drives a piston punch with the near arm while the far one pulls home
  const atk = { ...face0,
    torso: { piv: pT, ax: 'z', amp: 0.2 }, head: { piv: pH, ax: 'z', amp: -0.1, d: 0.04, up: 'torso' }, jaw: { piv: pJ, ax: 'z', amp: 0.3, wind: 0, d: 0.05, up: 'head' },
    lid: { piv: pL, ax: 'z', amp: 0.16, up: 'eye' }, lidF: { piv: pLF, ax: 'z', amp: 0.16, up: 'eyeF' }, needle: { piv: pN, ax: 'x', amp: 0.9, up: 'eye' }, needleF: { piv: pNF, ax: 'x', amp: 0.9, up: 'eyeF' },
    crossN: { piv: NS, ax: 'y', amp: -0.5, d: 0.02, up: 'torso' }, armN: { piv: NS, ax: 'z', amp: -2.1, wind: 0.3, d: 0.03, up: 'crossN' }, foreN: { piv: NE, ax: 'z', amp: 1.15, wind: 0.5, d: 0.06, up: 'armN' },
    armF: { piv: FS, ax: 'z', amp: 0.9, wind: 0.2, up: 'torso' }, foreF: { piv: FE, ax: 'z', amp: -0.3, wind: 0.2, d: 0.03, up: 'armF' },
    wheel: { piv: W, ax: 'x', amp: 3.2, wind: 0.2, up: 'torso' },
  };
  // cast: leans back, both arms thrown up and open round the spinning wheel, jaw wide, shutters up
  const cast = { ...face0,
    torso: { piv: pT, ax: 'z', amp: -0.12 }, head: { piv: pH, ax: 'z', amp: -0.12, d: 0.04, up: 'torso' }, jaw: { piv: pJ, ax: 'z', amp: 0.42, wind: 0, d: 0.05, up: 'head' },
    lid: { piv: pL, ax: 'z', amp: -0.45, d: 0.04, up: 'eye' }, lidF: { piv: pLF, ax: 'z', amp: -0.45, d: 0.04, up: 'eyeF' }, needle: { piv: pN, ax: 'x', amp: -1, up: 'eye' }, needleF: { piv: pNF, ax: 'x', amp: -1, up: 'eyeF' },
    armN: { piv: NS, ax: 'z', amp: 0.55, d: 0.02, up: 'torso' }, foreN: { piv: NE, ax: 'z', amp: -3.0, wind: 0.08, d: 0.06, up: 'armN' },
    armF: { piv: FS, ax: 'z', amp: -0.35, d: 0.04, up: 'torso' }, foreF: { piv: FE, ax: 'z', amp: -0.5, wind: 0.2, d: 0.08, up: 'armF' },
    wheel: { piv: W, ax: 'x', amp: -4.2, wind: 0.2, up: 'torso' },
  };
  globalThis.MODEL = { pad: 8, yaw: 0.85, pitch: 0.14, span: 74, cx: 0, cy: 66, anim, atk, cast, parts };
})();
