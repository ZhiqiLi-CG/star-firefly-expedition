// gear_1b 簧腿蛙 — the capsule has grown up into a leaping frog-machine. The tail spring has moved into the legs: each long piston
// shin is wrapped in a coil. It crouches on them with the knees above its back, and a small spoked flywheel, spun up before every
// jump, turns in a fork on its spine. The single lens has become two, each under its own orange shutter.
// Line features: brass hull with a steel seam, orange working parts, teal lenses under slanting shutters, coil spring.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const BRASS = '#dba63f', BRONZE = '#8d5a2c', STEEL = '#8395a8', DARK = '#3b475b', ORANGE = '#f2682c', TEAL = '#2fd3c4', INK = '#151b2e';
  const nor = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, add = (p, d, t) => p.map((v, i) => v + d[i] * t);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // rotation of an ellipsoid whose first axis runs along d and whose third axis is as close to n as possible
  const face = (d, n = [0, 0, 1]) => { const u = nor(d), v = nor(cross(n, u)), w = cross(u, v); return [Math.atan2(v[2], w[2]), -Math.asin(u[2]), Math.atan2(u[1], u[0])]; };
  const parts = [
    // hull, pitched nose-up; bronze belly pan, steel seam
    { g: 'body', c: [2, 33, 0], r: [25, 15.5, 17], rot: [0, 0, -0.42], col: BRASS, k: 3 },
    { g: 'body', c: [-3, 35.5, 0], r: [2.6, 18, 19], rot: [0, 0, -0.42], col: STEEL, k: 0.4 },
    { g: 'body', paint: 1, c: [-6, 22, 0], r: [32, 9, 13], rot: [0, 0, -0.42], col: BRONZE },
    // head: wide, flat, blunt-wedged, with a split jaw
    { g: 'head', c: [-22, 48, 0], r: [18.5, 10.5, 19], rot: [0, 0, -0.12], col: BRASS, k: 3 },
    { g: 'head', c: [-23.5, 42.5, 0], r: [18.5, 5, 17.5], rot: [0, 0, -0.08], col: STEEL, k: 0.6 },
    { g: 'head', c: [-20, 40, 0], r: [16, 4, 15], rot: [0, 0, -0.08], col: INK, k: 0.4 },
    { g: 'jaw', c: [-21, 37.5, 0], r: [16, 5.5, 15.5], rot: [0, 0, -0.05], col: BRONZE, k: 0.6 },
  ];
  // two lens turrets on the brow
  for (const s of [1, -1]) {
    const E = [-22, 56.5, 12.5 * s], V = nor(s > 0 ? [-0.8, 0.08, 0.6] : [-0.94, 0.08, 0.18]), at = (t) => add(E, V, t), g = s > 0 ? 'eye' : 'eyeF', R = face(V, [0, 1, 0]);
    parts.push(
      { g, c: E, r: [8.6, 8.6, 8.6], col: DARK, k: 0.8 }, { g, c: at(5.5), r: [2.6, 8.8, 8.8], rot: R, col: STEEL, k: 0.4 }, { g, c: at(6.4), r: [3.6, 6.8, 6.8], rot: R, col: TEAL, k: 0.3 },
      { g, paint: 1, c: at(10), r: [4, 1.5, 4.2], rot: R, col: INK },
      { g: s > 0 ? 'lid' : 'lidF', c: add(at(5.4), [0, 1, 0], 6.4), r: [6.6, 9.4, 4.2], rot: face(V, nor([-0.4 * (s > 0 ? 1 : -0.1), 1, -0.3 * s])), col: ORANGE, k: 0.4 },
    );
  }
  // flywheel in a fork on the spine
  const W = [21, 61, 0], RW = 16.5, NR = 12;
  const rim = (i, r) => [W[0] + r * Math.cos(i / NR * 2 * Math.PI), W[1] + r * Math.sin(i / NR * 2 * Math.PI), 0];
  for (let i = 0; i < NR; i++) parts.push({ g: 'wheel', a: rim(i, RW), b: rim(i + 1, RW), ra: 3, rb: 3, col: ORANGE, k: 0.4 });
  for (let i = 0; i < 2; i++) parts.push({ g: 'wheel', a: rim(i * 3 + 1, RW - 2), b: rim(i * 3 + 7, RW - 2), ra: 1.7, rb: 1.7, col: STEEL, k: 0.4 });
  parts.push({ g: 'body', c: W, r: [4.4, 4.4, 5.5], col: DARK, k: 0.4 }, { g: 'body', a: [14, 42, 5.5], b: [W[0], W[1], 6], ra: 3.4, rb: 2.4, col: DARK, k: 0.6, m: 1 });
  // hind legs: thigh cylinder up and back to a high knee, thin rod shin in a coil, long foot
  const HIP = [14, 29, 15], KN = [27, 53, 27], AN = [22, 7, 31];
  parts.push(
    { g: 'leg', a: HIP, b: KN, ra: 8.5, rb: 6.5, col: BRASS, k: 1.2, m: 1 }, { g: 'leg', c: KN, r: [8.6, 8.6, 8.6], col: DARK, k: 0.5, m: 1 },
    { g: 'shin', a: KN, b: AN, ra: 2.4, rb: 2.4, col: DARK, k: 0.4, m: 1 },
    { g: 'foot', a: AN, b: [-3, 3.2, 37], ra: 4.6, rb: 3, col: STEEL, k: 0.6, m: 1 }, { g: 'foot', a: [4, 3.2, 36], b: [-7, 2.2, 27], ra: 3, rb: 2.2, col: STEEL, k: 0.8, m: 1 },
  );
  const TURNS = 4, SEG = 6, d = nor(add(AN, KN, -1)), N = nor(cross([0, 0, 1], d)), B = cross(d, N);
  const wire = (j) => { const p = lerp(KN, AN, 0.16 + 0.72 * j / (TURNS * SEG)), a = j / SEG * 2 * Math.PI; return p.map((v, i) => v + 6 * (Math.cos(a) * N[i] + Math.sin(a) * B[i])); };
  const coil = (m) => { for (let j = 0; j < TURNS * SEG; j++) { const a = wire(j), b = wire(j + 1); if (m) { a[2] *= -1; b[2] *= -1; } parts.push({ g: 'shin', a, b, ra: 1.9, rb: 1.9, col: STEEL, k: 0.3 }); } };
  coil(false);
  // the far coil is mostly hidden: three rings are enough
  for (const t of [0.3, 0.55, 0.8]) { const c = lerp(KN, AN, t); c[2] *= -1; parts.push({ g: 'shin', c, r: [2.2, 7, 7], rot: face([d[0], d[1], -d[2]]), col: STEEL, k: 0.3 }); }
  // forelegs: short pistons, orange cuffs
  parts.push(
    { g: 'arm', a: [-11, 31, 14], b: [-15, 17, 22], ra: 5, rb: 4.4, col: BRASS, k: 1, m: 1 }, { g: 'fore', a: [-15, 17, 22], b: [-18, 4, 21], ra: 2.8, rb: 2.8, col: DARK, k: 0.4, m: 1 },
    { g: 'fore', c: [-22, 2.8, 21], r: [7.5, 2.8, 5], col: STEEL, k: 0.6, m: 1 },
  );
  const sw = (amp, ph = 0) => ({ amp, ph, bias: -amp * Math.sin(ph) }); // phase 0 = the still pose
  const pH = [-10, 42, 0], pB = [14, 29, 0], pE = [-20, 54, 12], pEF = [-20, 54, -12], pJ = [-6, 40, 0], pL = [-20, 61, 12], pLF = [-20, 61, -12];
  // a real spin: four harmonics whose sum is an even ramp over the eight idle frames, one spoke gap (90 degrees) per cycle
  const spin = (piv, ax, step, up) => { const o = {}, K = 8; for (let f = 1; f <= 4; f++) { let c = 0, s = 0; for (let k = 0; k < K; k++) { const x = step * k / K, q = 2 * Math.PI * f * k / K; c += x * Math.cos(q); s += x * Math.sin(q); }
    const n = f === 4 ? K : K / 2; c /= n; s /= n; o['wheel' + (f === 1 ? '' : f)] = { piv, ax, f, amp: Math.hypot(c, s), ph: Math.atan2(c, s), up: f === 4 ? up : 'wheel' + (f + 1) }; if (f === 1) o.wheel.bias = step * (K - 1) / (2 * K); } return o; };
  const anim = {
    body: { piv: pB, ax: 'z', ...sw(0.035) }, head: { piv: pH, ax: 'z', ...sw(-0.06, -0.5), up: 'body' }, jaw: { piv: pJ, ax: 'z', ...sw(0.07, -0.9), up: 'head' },
    eye: { piv: pE, ax: 'y', amp: 0.16, up: 'head' }, eyeF: { piv: pEF, ax: 'y', amp: 0.16, up: 'head' }, lid: { piv: pL, ax: 'z', ...sw(0.12, -1), up: 'eye' }, lidF: { piv: pLF, ax: 'z', ...sw(0.12, -1), up: 'eyeF' },
    ...spin(W, 'z', Math.PI / 2, 'body'),
  };
  // atk: squats on the coils, then leaps — hull thrown up and forward, hind legs shot out straight behind, forelegs reaching
  const atk = {
    leap: { piv: [-900, -1000, 0], ax: 'z', amp: 0.018 }, body: { piv: pB, ax: 'z', amp: -0.16, up: 'leap' }, head: { piv: pH, ax: 'z', amp: 0.1, d: 0.04, up: 'body' }, jaw: { piv: pJ, ax: 'z', amp: 0.42, wind: 0, d: 0.05, up: 'head' },
    lid: { piv: pL, ax: 'z', amp: 0.2, d: 0.04, up: 'head' }, lidF: { piv: pLF, ax: 'z', amp: 0.2, d: 0.04, up: 'head' }, wheel: { piv: W, ax: 'z', amp: 2.6, d: 0.05, up: 'body' },
    leg: { piv: HIP, ax: 'z', amp: -0.95, wind: 0.12, up: 'leap' }, shin: { piv: KN, ax: 'z', amp: 1.6, wind: 0.08, d: 0.02, up: 'leg' }, foot: { piv: AN, ax: 'z', amp: 0.35, wind: 0, d: 0.04, up: 'shin' },
    arm: { piv: [-11, 31, 14], ax: 'z', amp: -0.7, wind: 0.2, d: 0.03, up: 'leap' }, fore: { piv: [-15, 17, 22], ax: 'z', amp: -0.5, wind: 0.2, d: 0.06, up: 'arm' },
  };
  // cast: rears back, jaw drops, shutters fly open
  const cast = {
    body: { piv: pB, ax: 'z', amp: -0.26 }, head: { piv: pH, ax: 'z', amp: -0.12, d: 0.04, up: 'body' }, jaw: { piv: pJ, ax: 'z', amp: 0.6, wind: 0, d: 0.06, up: 'head' },
    lid: { piv: pL, ax: 'z', amp: -0.6, d: 0.05, up: 'head' }, lidF: { piv: pLF, ax: 'z', amp: -0.6, d: 0.05, up: 'head' }, wheel: { piv: W, ax: 'z', amp: -3.1, wind: 0.2, up: 'body' },
  };
  atk.eye = cast.eye = { piv: pE, ax: 'z', amp: 0, up: 'head' }; atk.eyeF = cast.eyeF = { piv: pEF, ax: 'z', amp: 0, up: 'head' };
  globalThis.MODEL = { pad: 8, yaw: 0.62, pitch: 0.14, span: 74, cx: 4, cy: 42, anim, atk, cast, parts };
})();
