// rock_3a 小行丘 — young pangolin curled into a rolling ball of sandstone plates: its plated tail wraps over its brow like a visor,
// its snout, one bright eye and little claws peek out at the front; a turquoise stratum glows across the near side. ≈ 56 units tall.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#6e4029', PLATE = '#e0b272', PLATE_M = '#c69257', PLATE_D = '#9a6a3c', BELLY = '#f3e3c8', GLOW = '#3ff0dc', CLAW = '#fff1d6', INK = '#10183a';
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nz = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const panel = (p0, p1, w, th, n, col, extra) => {
    const ex = nz(sub(p1, p0)); let ez = nz(n); ez = nz(sub(ez, ex.map((v) => v * dot(ez, ex)))); const ey = cross(ez, ex);
    const ax = Math.atan2(ey[2], ez[2]), ay = Math.asin(-ex[2]), az = Math.atan2(ex[1], ex[0]);
    return Object.assign({ c: mid(p0, p1), r: [Math.hypot(...sub(p1, p0)) / 2, w, th], rot: [ax, ay, az], col, k: 0.3 }, extra || {});
  };
  // pointed scales: brick-offset rows of pale teardrop plates round the curl axis z on the dark sandstone ball, every point aimed
  // round the curl towards the tail (paint decals: a round cone lying in the surface paints a clean teardrop)
  const C = [2, 26, 0], E = [23.5, 23.5, 21.5], plates = [];
  const lerp3 = (a, b, t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t);
  const onBall = (t, f) => { const T = (t * Math.PI) / 180, F = (f * Math.PI) / 180;
    return { p: [C[0] + E[0] * Math.cos(T) * Math.cos(F), C[1] + E[1] * Math.cos(T) * Math.sin(F), C[2] + E[2] * Math.sin(T)],
      n: nz([Math.cos(T) * Math.cos(F) / E[0], Math.cos(T) * Math.sin(F) / E[1], Math.sin(T) / E[2]]) }; };
  const scale = (A, Tp, R, lift, col) => ({ a: A.p, b: add(Tp.p, Tp.n, lift || 0), ra: R, rb: 0.6, col: col || PLATE, k: 0.4 });
  [[0, 11, 5.1], [20, 10, 4.9], [40, 8, 4.6], [58, 6, 4.2], [74, 3, 3.8]].forEach(([t, n, R], ring) => {
    const step = 360 / n, half = step * 0.31;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) * step + ring * step * 0.5, ff = ((f % 360) + 360) % 360; if (t < 45 && ff > 160 && ff < 262) continue; // leave the face open
      const A = onBall(t, f - half), T = onBall(t, f + half);
      plates.push(Object.assign(scale(A, T, R, 0.6), { g: 'ball', paint: 1 }));
    }
  });
  plates.push({ g: 'ball', paint: 1, c: onBall(90, 0).p, r: [3.4, 3.4, 2], col: PLATE });
  // plated tail lying over the top of the ball and down over the brow
  const tail = [[14, 51, 3, 6.4], [-5, 54, 6, 5.8], [-20, 46, 8, 4.6], [-27, 35, 9, 2.8]];
  const tailParts = tail.slice(0, -1).flatMap((p, i) => {
    const q = tail[i + 1], o = nz(sub(mid(p, q), C)), g = 'tail' + (i + 1);
    return [{ g, a: p.slice(0, 3), b: q.slice(0, 3), ra: p[3], rb: q[3], col: PLATE_D, k: 2 },
      panel(add(p.slice(0, 3), o, p[3] * 0.6), add(q.slice(0, 3), o, q[3] * 0.6 + 2.4), p[3] * 1.1, 2.2, o, PLATE, { g }),
      { g, a: add(lerp3(p, q, 0.7), o, q[3] * 0.6 + 2), b: add(lerp3(p, q, 1.3), o, q[3] * 0.6 + 2.6), ra: 2.2, rb: 0.5, col: PLATE, k: 0.3 }];
  });
  // idle motion; rest(): with a phase offset, the bias keeps PHASE=0 at the still pose
  const rest = (a) => ({ ...a, bias: -a.amp * Math.sin(a.ph || 0) });
  // it sniffs, and the plated tail lifts off the brow in a curl (mostly outward, so it never sinks into the ball)
  const anim = {
    head: rest({ piv: [-13, 22, 7], ax: 'z', amp: 0.11, ph: 0.5 }),
    ear: { piv: [-12, 23.5, 14], ax: 'z', amp: 0.3, f: 2, up: 'head' },
    tail1: rest({ piv: [14, 51, 3], ax: 'z', amp: 0.04, ph: 1.2 }),
    tail2: rest({ piv: [-5, 54, 6], ax: 'z', amp: 0.1, ph: 1, up: 'tail1' }),
    tail3: rest({ piv: [-20, 46, 8], ax: 'z', amp: 0.25, ph: 0.8, up: 'tail2' }),
  };
  // attack: rocks back, then rolls forward and the curled tail snaps open over its head like a flail
  const atk = {
    lean: { piv: [2, -60, 0], ax: 'z', amp: 0.14 },
    ball: { piv: C, ax: 'z', amp: 0.43, up: 'lean', d: 0.02 }, claw: { piv: [2, -60, 0], ax: 'z', amp: 0.14, d: 0.08 }, foot: { piv: [2, -60, 0], ax: 'z', amp: 0.08 },
    head: { piv: [-13, 22, 7], ax: 'z', amp: -0.65, up: 'ball', d: 0.06 }, ear: { piv: [-12, 23.5, 14], ax: 'z', amp: -0.5, d: 0.13, up: 'head' },
    tail1: { piv: [14, 51, 3], ax: 'z', amp: -0.1, up: 'ball', d: 0.04 },
    tail2: { piv: [-5, 54, 6], ax: 'z', amp: -0.55, up: 'tail1', d: 0.1 },
    tail3: { piv: [-20, 46, 8], ax: 'z', amp: -0.4, d: 0.17, up: 'tail2' },
  };
  // cast: sits back on its haunches, snout and claws up, the plated tail standing straight up like a banner
  const cast = {
    ball: { piv: C, ax: 'z', amp: -0.45 }, claw: { piv: [-12, 9, 12], ax: 'z', amp: -0.5, up: 'ball', d: 0.09 },
    head: { piv: [-13, 22, 7], ax: 'z', amp: -0.2, d: 0.06, up: 'ball' }, ear: { piv: [-12, 23.5, 14], ax: 'z', amp: -0.5, d: 0.13, up: 'head' },
    tail1: { piv: [14, 51, 3], ax: 'z', amp: -0.6, up: 'ball', d: 0.03 },
    tail2: { piv: [-5, 54, 6], ax: 'z', amp: -0.5, d: 0.1, up: 'tail1' },
    tail3: { piv: [-20, 46, 8], ax: 'z', amp: -0.6, d: 0.18, up: 'tail2' },
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 70, cy: 56, cx: 2, anim, atk, cast, parts: [
    // curled body (crevices between plates show the darker sandstone)
    { g: 'ball', c: C, r: E, col: PLATE_D, k: 3 },
    ...plates,
    // head peeking out at the front, snout down, small ear
    { g: 'head', c: [-20, 19, 7], r: [10.5, 9.5, 9.5], col: MAIN, k: 3 },
    { g: 'head', a: [-26, 17, 7], b: [-37, 9, 7], ra: 5.6, rb: 2.4, col: MAIN, k: 3 },
    { g: 'ear', c: [-12, 26, 14.5], r: [2.6, 3.2, 1.6], col: MAIN, k: 1 },
    { g: 'head', c: [-25, 22.5, 13.4], r: [3.4, 2.9, 2.4], col: '#ffffff', k: 0.6 },
    { g: 'head', a: [-29.5, 24.6, 13.6], b: [-21, 26.6, 14.6], ra: 1, rb: 1.5, col: MAIN, k: 1 },
    ...tailParts,
    // little front claws under the chin, hind feet
    { g: 'claw', a: [-12, 9, 12], b: [-19, 5.5, 13.5], ra: 2.8, rb: 2.2, col: MAIN, k: 1.5, m: 1 },
    { g: 'claw', a: [-20, 6, 12], b: [-24.5, 3, 12.5], ra: 1.4, rb: 0.3, col: CLAW, k: 0.4, m: 1 },
    { g: 'claw', a: [-20, 6, 15], b: [-24.5, 3, 16], ra: 1.4, rb: 0.3, col: CLAW, k: 0.4, m: 1 },
    { g: 'foot', c: [6, 3.4, 9.5], r: [6, 3.2, 4], col: MAIN, k: 1.5, m: 1 },
    // paint: snout, iris, pupil, nose, glowing stratum
    { g: 'head', paint: 1, c: [-31, 12, 7], r: [7, 4, 8], rot: [0, 0, 0.6], col: BELLY },
    { g: 'head', paint: 1, c: [-26.1, 22.4, 15.4], r: [2.2, 2.4, 1.6], col: GLOW },
    { g: 'head', paint: 1, c: [-26.5, 22.4, 16.1], r: [1, 2, 1.2], col: INK },
    { g: 'head', paint: 1, c: [-37.2, 8.6, 7], r: [1.8, 1.6, 2], col: INK },
    { g: 'tail3', paint: 1, c: [-26, 37, 9], r: [3.4, 3.4, 4], col: GLOW },
  ] };
})();
