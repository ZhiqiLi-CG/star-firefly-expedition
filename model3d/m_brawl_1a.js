// brawl_1a 拳虾 — a little mantis-shrimp boxer: the front of the body is reared up in a ready stance, two heavy round club claws are
// folded into a guard under a visor-like head plate, and the plated abdomen runs back to a raised, spread tail fan.
// Surprising idea: the arms are springs. Folded, the clubs sit at the chin; released (atk) each one snaps out straight, one-two.
// The guard is asymmetric (near club low, far club high), so the arms are built one by one instead of mirrored.
// Units: forward -x, y up (ground at 0), z to the viewer; m:1 mirrors in z.
(function () {
  const RED = '#c24a3c', DEEP = '#6b2433', IVORY = '#f4e2bd', AMBER = '#f0ac3f', INK = '#1f1420';
  const P = [];
  const put = (g, p) => P.push(g ? Object.assign(p, { g }) : p);
  const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // euler angles of a blade whose long axis is u and whose thin axis is n
  const frame = (u, n) => { u = norm(u); const v = norm(cross(n, u)), w = cross(u, v); return [Math.atan2(v[2], w[2]), Math.asin(-u[2]), Math.atan2(u[1], u[0])]; };

  // ---- abdomen: plates getting smaller towards the tail, each with a dark rear hem
  const seg = [[3, 17.5, 11, 10.5, 0.75, ''], [12.5, 13, 9.5, 10, 0.3, ''], [22, 12, 8.6, 9, 0, 'tail'], [30.5, 14.5, 7.4, 7.8, -0.5, 'tail']];
  for (const [x, y, r, rz, tilt, g] of seg) {
    put(g, { c: [x, y, 0], r: [r * 0.86, r, rz], rot: [0, 0, -tilt], col: RED, k: 0.9 });
  }
  for (const [x, y, r, rz, tilt, g] of seg) {
    const bx = Math.cos(tilt), by = -Math.sin(tilt);
    put(g, { paint: 1, c: [x + bx * r * 0.66, y + by * r * 0.66, 0], r: [r * 0.3, r * 1.05, rz * 1.1], rot: [0, 0, -tilt], col: DEEP, k: 0.3 });
  }
  // ---- walking legs: three pairs, bent, pointed
  for (const [x, y, dx] of [[-2, 13, -7], [6, 11, -1], [14, 9, 6]]) {
    const hip = [x, y, 7], knee = [x + dx * 0.6, y + 1.5, 15.5], tip = [x + dx * 1.3, 0.8, 19];
    put('', { a: hip, b: knee, ra: 2.8, rb: 2.4, col: DEEP, k: 0.8, m: 1 });
    put('', { a: knee, b: tip, ra: 2.4, rb: 0.8, col: DEEP, k: 0.6, m: 1 });
  }
  // ---- reared chest
  put('front', { c: [-5, 27, 0], r: [9.4, 11, 10], rot: [0, 0, 0.45], col: RED, k: 0.9 });
  put('front', { c: [-9.5, 34, 0], r: [8.4, 8.4, 8.6], rot: [0, 0, 0.45], col: RED, k: 2 });
  put('front', { paint: 1, c: [-14, 24, 0], r: [8, 12, 6.6], rot: [0, 0, 0.45], col: IVORY, k: 0.4 });
  // ---- head: a low wedge under a visor plate that ends in a short beak
  put('head', { c: [-15.5, 43, 0], r: [11.5, 8.4, 9.6], rot: [0, 0, 0.12], col: RED, k: 1.5 });
  put('head', { a: [-22, 42, 0], b: [-28.5, 39.5, 0], ra: 5.6, rb: 2.4, col: RED, k: 3 });
  put('head', { paint: 1, c: [-22, 36.5, 0], r: [10, 4.2, 8], rot: [0, 0, 0.3], col: IVORY, k: 0.3 });
  put('head', { c: [-11.5, 48, 0], r: [15, 4.2, 10.2], rot: [0, 0, -0.1], col: DEEP, k: 0.5 });
  put('head', { a: [-20, 48, 0], b: [-32, 45.5, 0], ra: 4, rb: 0.9, col: DEEP, k: 2 });
  put('head', { a: [-3, 50, 5], b: [8, 55, 7.5], ra: 3, rb: 0.7, col: DEEP, k: 1.2, m: 1 });
  // eyes: small, tucked under the visor
  put('head', { c: [-22, 42.8, 7], r: [3.9, 2.9, 2.6], rot: [0, -0.5, -0.25], col: '#fff6de', k: 0.4, m: 1 });
  put('head', { paint: 1, c: [-23.6, 42.8, 8.8], r: [2.1, 2.6, 2.4], col: AMBER, m: 1 });
  put('head', { paint: 1, c: [-24.2, 42.8, 9.4], r: [0.9, 2.1, 1.9], col: INK, m: 1 });
  put('head', { a: [-28, 44.2, 6.2], b: [-13, 48.5, 9.6], ra: 1.9, rb: 2.6, col: DEEP, k: 0.8, m: 1 });
  // antennae: two whips swept back
  put('ant', { a: [-24, 49, 3], b: [-15, 61, 7], ra: 1.5, rb: 1.2, col: AMBER, k: 0.4, m: 1 });
  put('ant', { a: [-15, 61, 7], b: [2, 67, 12], ra: 1.2, rb: 0.5, col: AMBER, k: 0.4, m: 1 });

  // ---- arms: shoulder S → elbow E → club C
  const arm = (n, S, E, C, R) => {
    const u = norm([C[0] - E[0], C[1] - E[1], C[2] - E[2]]);
    const at = (s) => C.map((c, i) => c + u[i] * s);
    put('arm' + n, { a: S, b: E, ra: 4.4, rb: 3.8, col: RED, k: 0.8 });
    put('arm' + n, { c: E, r: [4.4, 4.4, 4.4], col: DEEP, k: 0.5 });
    put('club' + n, { a: E, b: at(-R * 0.7), ra: 3.4, rb: 4.4, col: RED, k: 0.5 });
    put('club' + n, { c: C, r: [R * 1.06, R, R * 0.96], rot: [0, 0, Math.atan2(u[1], u[0])], col: IVORY, k: 0.5 });
    put('club' + n, { a: at(-R * 0.95), b: at(-R * 0.66), ra: 5.4, rb: 6.2, col: DEEP, k: 0.4 });
    // two dark growth rings run round the club, so it reads as shell and not as a ball
    const rot = frame(u, [-u[1], u[0], 0]);
    put('club' + n, { paint: 1, c: at(R * 0.42), r: [R * 0.13, R * 1.2, R * 1.2], rot, col: DEEP, k: 0.2 });
    put('club' + n, { paint: 1, c: at(-R * 0.12), r: [R * 0.13, R * 1.2, R * 1.2], rot, col: DEEP, k: 0.2 });
  };
  const N = { S: [-11, 31, 9], E: [-8, 17, 18], C: [-27, 27, 19.5] }, F = { S: [-11, 31, -9], E: [-12, 20, -17], C: [-33, 35, -13] };
  arm('N', N.S, N.E, N.C, 9); arm('F', F.S, F.E, F.C, 9);

  // ---- tail fan: a raised centre blade and two pairs of side blades
  const T = [35, 17, 0], d = norm([0.55, 0.85, 0]), nrm = [-d[1], d[0], 0];
  put('fan', { c: [35, 18, 0], r: [5, 5.4, 6], col: DEEP, k: 1 });
  const blade = (ang, len, w, col, m) => {
    const u = [d[0] * Math.cos(ang), d[1] * Math.cos(ang), Math.sin(ang)], c = T.map((t, i) => t + u[i] * (len + 1)), rot = frame(u, nrm);
    put('fan', Object.assign({ c, r: [len, w, 1.7], rot, col, k: 0.2 }, m ? { m: 1 } : {}));
    put('fan', Object.assign({ paint: 1, c: T.map((t, i) => t + u[i] * (len * 2.05)), r: [len * 0.42, w * 1.3, 4], rot, col: AMBER }, m ? { m: 1 } : {}));
  };
  blade(0, 15, 4.6, RED); blade(0.62, 14, 4.6, DEEP, 1); blade(1.2, 12, 4.4, RED, 1);

  const pS = [2, 18, 0], pH = [-8, 40, 0], pT = [16, 12, 0], pF = [34, 16, 0], pA = [-24, 49, 3];
  // idle: a boxer's bob — the chest sways, the clubs circle out of step, the fan and the whips follow
  const anim = {
    front: { piv: pS, ax: 'z', amp: 0.045 }, head: { piv: pH, ax: 'z', amp: 0.05, ph: -0.7, up: 'front' },
    armN: { piv: N.S, ax: 'z', amp: 0.09, ph: 0.9, up: 'front' }, clubN: { piv: N.E, ax: 'z', amp: 0.15, ph: 0.2, up: 'armN' },
    armF: { piv: F.S, ax: 'z', amp: 0.09, ph: 3.6, up: 'front' }, clubF: { piv: F.E, ax: 'z', amp: 0.15, ph: 2.9, up: 'armF' },
    ant: { piv: pA, ax: 'z', amp: 0.14, ph: -1.3, up: 'head' },
    tail: { piv: pT, ax: 'z', amp: 0.05, ph: 1.2 }, fan: { piv: pF, ax: 'z', amp: 0.16, ph: 0.5, up: 'tail' },
  };
  // atk: one-two. The body coils back, the near club springs out straight, the far club follows; the tail kicks up as counterweight
  const atk = {
    front: { piv: pS, ax: 'z', amp: 0.2, wind: 0.9 }, head: { piv: pH, ax: 'z', amp: -0.1, up: 'front', d: 0.04 },
    armN: { piv: N.S, ax: 'z', amp: -1.95, wind: 0.12, up: 'front', d: 0.02 }, clubN: { piv: N.E, ax: 'z', amp: 2.2, wind: 0.08, up: 'armN', d: 0.03 },
    armF: { piv: F.S, ax: 'z', amp: -1.65, wind: 0.12, up: 'front', d: 0.2 }, clubF: { piv: F.E, ax: 'z', amp: 2.1, wind: 0.08, up: 'armF', d: 0.21 },
    ant: { piv: pA, ax: 'z', amp: -0.5, up: 'head', d: 0.1 },
    tail: { piv: pT, ax: 'z', amp: 0.16, d: 0.04 }, fan: { piv: pF, ax: 'z', amp: 0.4, up: 'tail', d: 0.12 },
  };
  // (a negative wind lifts the arms to the far side of the strike pose, so they come down from overhead)
  // cast: rears up with both clubs overhead, then hammers them into the ground in front (a shock wave) and holds
  const cast = {
    front: { piv: pS, ax: 'z', amp: 0.42, wind: 0.75 }, head: { piv: pH, ax: 'z', amp: -0.3, up: 'front', d: 0.05 },
    armN: { piv: N.S, ax: 'z', amp: -1.17, wind: -1.6, up: 'front', d: 0.02 }, clubN: { piv: N.E, ax: 'z', amp: 1.38, wind: -0.7, up: 'armN', d: 0.05 },
    armF: { piv: F.S, ax: 'z', amp: -0.81, wind: -2.3, up: 'front', d: 0.04 }, clubF: { piv: F.E, ax: 'z', amp: 1.24, wind: -0.9, up: 'armF', d: 0.07 },
    ant: { piv: pA, ax: 'z', amp: 0.45, up: 'head', d: 0.1 },
    tail: { piv: pT, ax: 'z', amp: 0.2, d: 0.04 }, fan: { piv: pF, ax: 'z', amp: -0.45, up: 'tail', d: 0.1 },
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, anim, atk, cast, span: 72, cx: 0, cy: 56, parts: P };
})();
