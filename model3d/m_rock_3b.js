// rock_3b 千丘行城 — the pangolin grown up and standing: an upright armoured pangolin covered in overlapping sandstone plates,
// huge cream digging claws, a plated crest on its head, a long plated tail braced on the ground; the turquoise stratum of 3a now
// runs as a glowing seam down its back plates. ≈ 110 units tall.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#6e4029', PLATE = '#e0b272', PLATE_D = '#9a6a3c', PLATE_M = '#c69257', BELLY = '#f3e3c8', GLOW = '#3ff0dc', CLAW = '#fff1d6', INK = '#10183a';
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nz = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const panel = (p0, p1, w, th, n, col, extra) => {
    const ex = nz(sub(p1, p0)); let ez = nz(n); ez = nz(sub(ez, ex.map((v) => v * dot(ez, ex)))); const ey = cross(ez, ex);
    const ax = Math.atan2(ey[2], ez[2]), ay = Math.asin(-ex[2]), az = Math.atan2(ex[1], ex[0]);
    return Object.assign({ c: mid(p0, p1), r: [Math.hypot(...sub(p1, p0)) / 2, w, th], rot: [ax, ay, az], col, k: 0.3 }, extra || {});
  };
  const chain = (pts, col, k) => pts.slice(0, -1).map((p, i) => ({ a: p.slice(0, 3), b: pts[i + 1].slice(0, 3), ra: p[3], rb: pts[i + 1][3], col, k: k == null ? 4 : k }));
  // plates on an ellipsoid (centre c, radii r, leaning rz): rows at heights v (deg), columns at azimuth u (deg, 0 = straight back)
  const onEll = (c, r, rz, u, v) => {
    const U = (u * Math.PI) / 180, V = (v * Math.PI) / 180, l = [r[0] * Math.cos(V) * Math.cos(U), r[1] * Math.sin(V), r[2] * Math.cos(V) * Math.sin(U)];
    const n = [l[0] / (r[0] * r[0]), l[1] / (r[1] * r[1]), l[2] / (r[2] * r[2])], cz = Math.cos(rz), sz = Math.sin(rz);
    const rot = (q) => [q[0] * cz - q[1] * sz, q[0] * sz + q[1] * cz, q[2]];
    return { p: add(c, rot(l), 1), n: nz(rot(n)) };
  };
  const shingle = (c, r, rz, u, v, dv, w) => {
    const A = onEll(c, r, rz, u, v + dv * 0.72), B = onEll(c, r, rz, u, v - dv * 0.72);
    return panel(add(A.p, A.n, 0.3), add(B.p, B.n, 3.2), w, 2.8, nz(add(A.n, B.n, 1)), PLATE, u ? { m: 1 } : {});
  };
  const TC = [4, 52, 0], TR = [15, 22, 13.5], TZ = 0.28, back = [];
  const tear = (A, T, R, col) => ({ paint: 1, a: A, b: T, ra: R, rb: 0.6, col: col || PLATE });
  // pointed scales over the near flank: brick-offset rows of long sandstone plates, root sunk, trailing end lifted and drawn out
  // into a short point aimed down the body
  const scale = (u, v, dv, w) => { const A = onEll(TC, TR, TZ, u, v + dv), B = onEll(TC, TR, TZ, u, v - dv), p0 = add(A.p, A.n, 0.4), p1 = add(B.p, B.n, 2.6);
    const d = nz(sub(p1, p0)), L = Math.hypot(...sub(p1, p0));
    return [panel(p0, p1, w, 1.5, nz(add(A.n, B.n, 1)), PLATE, { g: 'torso' }), { g: 'torso', a: add(p0, d, L * 0.7), b: add(add(p1, d, L * 0.22), B.n, -0.6), ra: 1.5, rb: 0.35, col: PLATE, k: 0.3 }]; };
  [-24, 2, 28, 54].forEach((v, row) => (row % 2 ? [15, 45, 75, 105, 135] : [0, 30, 60, 90, 120, 150]).filter((u) => v < 50 || u < 100).forEach((u) =>
    back.push(...scale(u, v, 16, 3.6))));
  // tail plates on top of the tail chain
  const TG = [undefined, 'tail1', 'tail2', 'tail3']; // the root segment stays with the hips
  const tail = [[24, 28, 0, 10.5], [38, 18, 2, 8.6], [50, 10, 6, 6.6], [60, 6.5, 11, 4.6], [67, 7, 17, 2.6]];
  const tailPlates = tail.slice(0, -1).flatMap((p, i) => { const q = tail[i + 1], up = nz([-(q[1] - p[1]), q[0] - p[0], 0]), sd = nz([up[0] * 0.5, up[1] * 0.5, 1]);
    return [panel(add(p.slice(0, 3), up, p[3] * 0.8), add(q.slice(0, 3), up, q[3] * 0.8 + 1.5), p[3] * 0.8, 2.2, up, PLATE, { g: TG[i] }),
      panel(add(p.slice(0, 3), sd, p[3] * 0.8), add(q.slice(0, 3), sd, q[3] * 0.8 + 1.8), p[3] * 0.5, 1.5, sd, PLATE, { g: TG[i] })]; });
  // idle motion; rest(): with a phase offset, the bias keeps PHASE=0 at the still pose
  const rest = (a) => ({ ...a, bias: -a.amp * Math.sin(a.ph || 0) });
  // it sniffs, digs the air with alternating claws, and sweeps the plated tail along the ground
  const anim = {
    head: { piv: [-9, 77, 0], ax: 'z', amp: 0.08 },
    arm: { piv: [-3, 66, 10.5], ax: 'z', amp: 0.07, alt: 1 },
    fore: { piv: [-10, 52, 14], ax: 'z', amp: 0.2, alt: 1, up: 'arm' },
    claw: rest({ piv: [-23.5, 48.5, 15], ax: 'z', amp: 0.2, up: 'fore' }),
    tail1: { piv: [38, 18, 2], ax: 'y', amp: 0.2 },
    tail2: rest({ piv: [50, 10, 6], ax: 'y', amp: 0.25, ph: -0.6, up: 'tail1' }),
    tail3: rest({ piv: [60, 6.5, 11], ax: 'y', amp: 0.3, ph: -1, up: 'tail2' }),
  };
  // attack: one-two rake — leans in off the hips and rips both digging claws up and out to the front, near arm first
  const atk = {
    torso: { piv: [8, 36, 0], ax: 'z', amp: 0.42 },
    head: { piv: [-9, 77, 0], ax: 'z', amp: -0.42, d: 0.05, up: 'torso' },
    arm: { piv: [-3, 66, 10.5], ax: 'z', amp: -0.9, alt: 1, up: 'torso', d: 0.02 },
    fore: { piv: [-10, 52, 14], ax: 'z', amp: 0.12, alt: 1, up: 'arm', d: 0.05 },
    claw: { piv: [-23.5, 48.5, 15], ax: 'z', amp: -0.72, alt: 1, up: 'fore', d: 0.08 },
    tail1: { piv: [38, 18, 2], ax: 'y', amp: -0.35, d: 0.05 },
    tail2: { piv: [50, 10, 6], ax: 'y', amp: -0.35, d: 0.12, up: 'tail1' },
    tail3: { piv: [60, 6.5, 11], ax: 'y', amp: -0.4, d: 0.19, up: 'tail2' },
  };
  // cast: draws itself up, snout to the sky, arms flung wide, the plated tail arched up behind
  const cast = {
    torso: { piv: [8, 36, 0], ax: 'z', amp: -0.2 },
    head: { piv: [-9, 77, 0], ax: 'z', amp: -0.5, d: 0.06, up: 'torso' },
    arm: { piv: [-3, 66, 10.5], ax: 'x', amp: -1, up: 'torso', d: 0.03 },
    fore: { piv: [-10, 52, 14], ax: 'z', amp: -0.7, d: 0.08, up: 'arm' },
    claw: { piv: [-23.5, 48.5, 15], ax: 'z', amp: -0.5, d: 0.13, up: 'fore' },
    tail1: { piv: [38, 18, 2], ax: 'z', amp: 0.4, d: 0.04 },
    tail2: { piv: [50, 10, 6], ax: 'z', amp: 0.5, d: 0.1, up: 'tail1' },
    tail3: { piv: [60, 6.5, 11], ax: 'z', amp: 0.6, d: 0.17, up: 'tail2' },
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 70, cy: 56, cx: 2, anim, atk, cast, parts: [
    // hips, torso (upright, leaning forward), chest, head, long snout
    { c: [10, 30, 0], r: [14, 13, 12.5], col: MAIN, k: 4 },
    { g: 'torso', c: TC, r: TR, rot: [0, 0, TZ], col: MAIN, k: 4 },
    { g: 'torso', c: [-5, 68, 0], r: [11.5, 11.5, 11], col: MAIN, k: 4 },
    { g: 'head', c: [-14, 82, 0], r: [8.5, 7.6, 7.6], col: MAIN, k: 6 },
    { g: 'head', a: [-19, 81, 0], b: [-40, 73.5, 0], ra: 4.8, rb: 1.6, col: MAIN, k: 3 },
    // plated head crest, sweeping back
    panel([-21, 88, 0], [-7, 90.6, 0], 4.6, 2.2, [-0.15, 1, 0], PLATE, { g: 'head' }),
    // eyes + brow
    { g: 'head', c: [-19, 84, 5.4], r: [3.4, 2.6, 2.4], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-23.5, 85.6, 5.8], b: [-14, 88.4, 7], ra: 1.3, rb: 2.1, col: PLATE, k: 1, m: 1 },
    // arms raised, huge digging claws
    { g: 'arm', a: [-3, 66, 10.5], b: [-10, 52, 14], ra: 5.6, rb: 4.2, col: MAIN, k: 4, m: 1 },
    { g: 'fore', a: [-10, 52, 14], b: [-21, 49, 15], ra: 4.2, rb: 3.6, col: MAIN, k: 2.5, m: 1 },
    { g: 'fore', c: [-23.5, 48.5, 15], r: [3.8, 3.8, 3.8], col: MAIN, k: 2, m: 1 },
    { g: 'claw', a: [-25, 49, 12.8], b: [-32, 38, 12.4], ra: 2.1, rb: 0.3, col: CLAW, k: 0.6, m: 1 },
    { g: 'claw', a: [-26, 48, 15.4], b: [-34, 37, 15.4], ra: 2.3, rb: 0.3, col: CLAW, k: 0.6, m: 1 },
    { g: 'claw', a: [-25, 49, 18], b: [-31, 39.5, 18.6], ra: 2, rb: 0.3, col: CLAW, k: 0.6, m: 1 },
    // hind legs
    { c: [12, 26, 10], r: [9, 11.5, 7], rot: [0, 0, 0.2], col: MAIN, k: 6, m: 1 },
    { a: [12, 19, 11], b: [9, 6, 11.5], ra: 6.2, rb: 4.8, col: MAIN, k: 3, m: 1 },
    { c: [5, 3, 11.5], r: [9, 3, 5.6], col: MAIN, k: 2, m: 1 },
    { a: [-2, 2.4, 9.4], b: [-7, 0.9, 9], ra: 1.7, rb: 0.3, col: CLAW, k: 0.4 },
    { a: [-2, 2.4, 13.6], b: [-7, 0.9, 14], ra: 1.7, rb: 0.3, col: CLAW, k: 0.4 },
    // tail braced on the ground
    ...chain(tail, MAIN, 4).map((p, i) => ({ ...p, g: TG[i] })),
    ...back, ...tailPlates,
    // paint: soft belly, snout, iris, pupil, nose, glowing seam down the back
    { g: 'torso', paint: 1, c: [-9, 54, 0], r: [8, 23, 6.2], rot: [0, 0, 0.28], col: BELLY },
    { g: 'head', paint: 1, c: [-20.2, 84, 7.6], r: [2.2, 2.3, 1.6], col: GLOW, m: 1 },
    { g: 'head', paint: 1, c: [-20.6, 84, 8.4], r: [0.8, 2, 1.2], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-40.6, 73.6, 0], r: [1.6, 1.6, 2], col: INK },
    { g: 'tail3', paint: 1, c: [66, 7.5, 16], r: [4, 4, 4], col: GLOW },
    // paint: scales on the outer thigh and upper arm
    panel([8, 38, 15.6], [11, 27, 18], 3.6, 1.5, [0.1, 0.25, 1], PLATE),
    panel([13, 27, 16.4], [15, 15, 17.6], 3.3, 1.5, [0.15, 0, 1], PLATE),
    panel([-2, 67, 15.6], [-7, 57, 19], 3, 1.4, [0.2, 0.2, 1], PLATE, { g: 'arm' }),
  ] };
})();
