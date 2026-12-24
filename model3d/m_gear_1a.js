// gear_1a 簧尾蝌 — a tadpole that a shipyard forgot: a riveted brass capsule for a body, one hooded teal lens set off-centre in a
// steel barrel, and a live coil spring for a tail with an orange rudder at its end. Two stubby steel pegs are the legs to come.
// Line features: brass hull with a steel seam, orange working parts, teal lens under a slanting shutter, coil spring.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const BRASS = '#dba63f', BRONZE = '#8d5a2c', STEEL = '#8395a8', DARK = '#3b475b', ORANGE = '#f2682c', TEAL = '#2fd3c4', INK = '#151b2e';
  const nor = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, add = (p, d, t) => p.map((v, i) => v + d[i] * t);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // rotation of an ellipsoid whose first axis runs along d and whose third axis is as close to n as possible
  const face = (d, n = [0, 0, 1]) => { const u = nor(d), v = nor(cross(n, u)), w = cross(u, v); return [Math.atan2(v[2], w[2]), -Math.asin(u[2]), Math.atan2(u[1], u[0])]; };
  const H = [-15, 22, 0], V = nor([-0.84, 0.16, 0.52]), R = face(V, [0, 1, 0]), at = (t) => add(H, V, t);
  const parts = [
    // hull: a fat head end tapering fast to the tail socket
    { c: [-13, 22, 0], r: [23.5, 21, 21], rot: [0, 0, -0.08], col: BRASS, k: 3 }, { c: [6, 19, 0], r: [15, 11.5, 11.5], rot: [0, 0, -0.12], col: BRASS, k: 9 },
    { c: [-1, 20.6, 0], r: [2.6, 19.6, 19.6], rot: [0, 0, -0.12], col: STEEL, k: 0.4 },
    { a: [18, 18, 0], b: [25, 18, 0], ra: 8, rb: 6.5, col: DARK, k: 0.6 },
    { c: [19, 18, 0], r: [2.4, 10.6, 10.6], col: STEEL, k: 0.4 },
    { paint: 1, c: [-20, 1.5, 0], r: [27, 9, 34], rot: [0, 0, 0.12], col: BRONZE },
    // leg buds: two short pistons at the back, folded under
    { a: [7, 11, 10], b: [13, 5, 19], ra: 5, rb: 4, col: DARK, k: 0.6, m: 1 }, { c: [10, 2.9, 20.5], r: [7.5, 2.9, 4.6], rot: [0, 0.3, 0], col: STEEL, k: 0.5, m: 1 },
    // lens barrel, lens, shutter
    { g: 'eye', a: at(11), b: at(13), ra: 13, rb: 12.4, col: DARK, k: 0.6 },
    { g: 'eye', c: at(23), r: [3, 12.8, 12.8], rot: R, col: STEEL, k: 0.4 },
    { g: 'eye', c: at(24.6), r: [4.4, 9.4, 9.4], rot: R, col: TEAL, k: 0.3 },
    { g: 'eye', paint: 1, c: at(28.5), r: [4, 2, 5], rot: face(V, nor([0.35, 1, 0])), col: INK },
    { g: 'lid', c: add(at(24), [0, 1, 0], 9), r: [7.4, 12.6, 5.4], rot: face(V, nor([-0.33, 1, -0.25])), col: ORANGE, k: 0.4 },
  ];
  // rivets on the seam
  for (const t of [-0.45, 0, 0.45, 0.9, 1.35]) parts.push({ paint: 1, c: [-1 + 2 * Math.sin(t), 20.6 + 19.4 * Math.sin(t), 19.4 * Math.cos(t)], r: [1.7, 1.7, 1.7], col: DARK });
  // coil spring tail wound round a rising curve
  const Q = [[25, 18, 0], [50, 12, 0], [36, 38, 0], [52, 52, 0]], TURNS = 5, SEG = 8, n = TURNS * SEG;
  const cur = (t) => [0, 1, 2].map((i) => { const u = 1 - t; return u * u * u * Q[0][i] + 3 * u * u * t * Q[1][i] + 3 * u * t * t * Q[2][i] + t * t * t * Q[3][i]; });
  const wire = (j) => { const t = j / n, p = cur(t), d = nor(add(cur(t + 0.01), p, -1)), N = nor(cross([0, 0, 1], d)), r = 8.4 - 3.6 * t, a = j / SEG * 2 * Math.PI; return p.map((v, i) => v + r * (Math.cos(a) * N[i] + (i === 2 ? Math.sin(a) : 0))); };
  for (let j = 0; j < n; j++) parts.push({ g: j < n * 0.45 ? 't1' : 't2', a: wire(j), b: wire(j + 1), ra: 2.1, rb: 2.1, col: STEEL, k: 0.3 });
  const E = Q[3];
  parts.push(
    { g: 'rud', c: [53, 53, 0], r: [5, 5, 5], col: DARK, k: 0.5 },
    { g: 'rud', a: [54, 55, 0], b: [60, 63, 0], ra: 4, rb: 7.5, col: ORANGE, k: 0.6 },
    { g: 'rud', a: [60, 63, 0], b: [57, 85, 0], ra: 7.5, rb: 0.6, col: ORANGE, k: 1 },
  );
  const sw = (amp, ph = 0) => ({ amp, ph, bias: -amp * Math.sin(ph) }); // phase 0 = the still pose
  const pT = [22, 18, 0], pM = [42, 27, 0], pL = add(at(20), [0, 1, 0], 10);
  const anim = {
    eye: { piv: H, ax: 'y', amp: 0.13 }, lid: { piv: pL, ax: 'z', ...sw(0.14, -1.1), up: 'eye' },
    t1: { piv: pT, ax: 'y', ...sw(0.22, -0.2) }, t2: { piv: pM, ax: 'z', ...sw(0.16, -0.8), up: 't1' }, rud: { piv: E, ax: 'z', ...sw(0.3, -1.4), up: 't2' },
  };
  // atk: the spring is drawn back and whips over the hull, rudder first
  const atk = {
    t1: { piv: pT, ax: 'z', amp: 1.12, wind: 0.3, d: 0.02 }, t2: { piv: pM, ax: 'z', amp: 0.22, wind: 1, d: 0.06, up: 't1' }, rud: { piv: E, ax: 'z', amp: 0.75, d: 0.1, up: 't2' },
    eye: { piv: H, ax: 'z', amp: 0.12, d: 0.04 }, lid: { piv: pL, ax: 'z', amp: 0.25, d: 0.04, up: 'eye' },
  };
  // cast: the lens lifts, the shutter snaps wide open, the tail streams out behind
  const cast = {
    eye: { piv: H, ax: 'z', amp: -0.24 }, lid: { piv: pL, ax: 'z', amp: -0.75, d: 0.05, wind: 0.5, up: 'eye' },
    t1: { piv: pT, ax: 'z', amp: 0.3, d: 0.02 }, t2: { piv: pM, ax: 'z', amp: -0.55, d: 0.06, up: 't1' }, rud: { piv: E, ax: 'z', amp: -0.7, d: 0.1, up: 't2' },
  };
  globalThis.MODEL = { pad: 6, yaw: 0.62, pitch: 0.14, span: 74, cx: 4, cy: 36, anim, atk, cast, parts };
})();
