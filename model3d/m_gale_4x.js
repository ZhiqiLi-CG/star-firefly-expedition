// 苍穹风灵王 — the guardian: a colossal four-winged roc hovering in a display pose. Two huge white wings spread wide and high,
// two smaller lower wings swept out below them, a fan of long streamer tail-feathers, a tall swept crest, gold hooked beak and
// talons tucked under a pale chest. Sky-teal / white / gold, a few gold star sparkles on chest and wings (the star element).
// ≈ 130 units tall and ≈ 150 wide. Built in a local frame (facing -x, symmetric in z), then turned 0.5 rad towards the viewer
// so the spread wings show; mirrored parts are expanded before the turn.
(function () {
  const MAIN = '#22a8c8', DARK = '#147a99', WING = '#f3fbff', GOLD = '#ffc63d', BELLY = '#e6fbff', IRIS = '#ffd75e', INK = '#10183a';
  const nz = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (...v) => [0, 1, 2].map((i) => v.reduce((s, p) => s + p[i], 0)), mul = (v, s) => v.map((x) => x * s);
  const orient = (u, n) => { u = nz(u); n = nz(n.map((x, i) => x - dot(n, u) * u[i])); const w = cross(u, n); return [Math.atan2(n[2], w[2]), Math.asin(-u[2]), Math.atan2(u[1], u[0])]; };
  const L = [], CB = [-4, 107, 0];
  // a wing in the local frame (near side, +z): shoulder, span dir, chord dir, arm length, primaries [angle, length], secondaries [d, angle, length]
  function wing(sh, sp, ch, arm, prims, secs, cov) {
    sp = nz(sp); ch = nz(ch.map((x, i) => x - dot(ch, sp) * sp[i]));
    const n = nz(cross(sp, ch)), H = add(sh, mul(sp, arm));
    const fea = (base, u, len, w) => ({ c: add(base, mul(nz(u), len / 2 - 2)), r: [len / 2, 1.4, w], rot: orient(u, n), col: WING, k: 1, m: 1 });
    for (const [d, a, len] of secs) L.push(fea(add(sh, mul(sp, d), mul(ch, 3)), add(ch, mul(sp, a)), len, 5.2));
    for (const [t, len] of prims) L.push(fea(H, add(mul(sp, Math.cos(t)), mul(ch, Math.sin(t))), len, 4.8));
    L.push({ c: add(sh, mul(sp, arm * 0.5), mul(ch, 3)), r: [arm * 0.62, 2.6, 8.5], rot: orient(sp, n), col: WING, k: 0.9, m: 1 });
    L.push({ paint: 1, c: add(sh, mul(sp, arm * 0.45), mul(ch, 1)), r: [arm * 0.62, 5, 7.5], rot: orient(sp, n), col: cov, m: 1 });
    return { H, sp, ch, n };
  }
  L.push(
    // torso upright, chest forward; neck; head
    { c: [0, 77, 0], r: [13, 14, 16], col: MAIN, k: 6 },
    { a: [4, 68, 0], b: [12, 44, 0], ra: 12.5, rb: 7, col: MAIN, k: 6 },
    { a: [4, 80, 0], b: [-6, 96, 0], ra: 10, rb: 7.5, col: MAIN, k: 6 },
    { c: [-8, 102, 0], r: [10, 7.4, 7.8], rot: [0, 0, -0.06], col: MAIN, k: 5 },
    // gold hooked beak
    { a: [-16, 102, 0], b: [-30, 97.5, 0], ra: 4.2, rb: 2.2, col: GOLD, k: 1.2 },
    { a: [-30, 97.5, 0], b: [-31.5, 90.5, 0], ra: 2.2, rb: 0.5, col: GOLD, k: 1 },
    { a: [-16, 97, 0], b: [-25, 95.2, 0], ra: 2.6, rb: 1.1, col: GOLD, k: 1 },
    // tall swept crest: three long plumes
    ...[[[0.5, 1, 0], 27, 3.4, 0], [[0.85, 0.85, 0.4], 23, 3, 1], [[1, 0.4, 0.65], 19, 2.6, 1]].map(([u, len, w, m]) => ({ c: add(CB, mul(nz(u), len / 2 - 2)), r: [len / 2, 1.3, w], rot: orient(u, [-1, 0, 0]), col: MAIN, k: 1.5, m })),
    // eyes + brow
    { c: [-14, 103, 6.2], r: [3.6, 2.2, 2.2], col: IRIS, k: 0.6, m: 1 },
    { a: [-20, 105.6, 5.6], b: [-8, 107.2, 7.2], ra: 1.6, rb: 2.2, col: DARK, k: 1.2, m: 1 },
    // tucked talons: feathered thigh, gold foot, curled claws
    { a: [6, 46, 7], b: [-2, 38, 8], ra: 6, rb: 4.2, col: MAIN, k: 3, m: 1 },
    { a: [-2, 38, 8], b: [-8, 35, 8.5], ra: 2.6, rb: 2.2, col: GOLD, k: 1.5, m: 1 },
    { a: [-8, 35, 8.5], b: [-11, 31, 10], ra: 1.4, rb: 0.5, col: GOLD, k: 0.8, m: 1 },
    { a: [-8, 35, 8.5], b: [-12, 32, 6.5], ra: 1.4, rb: 0.5, col: GOLD, k: 0.8, m: 1 },
  );
  // four wings: huge upper pair spread wide and high, smaller lower pair swept out and down
  const UW = wing([6, 84, 10], [0.15, 0.55, 1], [0.3, -1, 0], 32, [[0, 54], [0.17, 51], [0.34, 47], [0.51, 42], [0.68, 37]], [[7, 0.08, 34], [15, 0.14, 34], [23, 0.2, 33]], MAIN);
  wing([8, 62, 10], [0.2, -0.45, 1], [0.35, -1, 0], 18, [[0, 38], [0.2, 35], [0.4, 31], [0.6, 27]], [[7, 0.12, 25]], DARK);
  // a gold four-point star sparkle on each upper wing
  { const c0 = add(UW.H, mul(UW.ch, 9), mul(UW.sp, -6)), rot = orient(UW.sp, UW.n); L.push({ paint: 1, c: c0, r: [5, 3, 1.3], rot, col: GOLD, m: 1 }, { paint: 1, c: c0, r: [1.3, 3, 5], rot, col: GOLD, m: 1 }); }
  // fan of long streamer tail-feathers, each ending in a teal vane
  for (const [dz, len] of [[0, 52], [0.6, 56], [1.25, 54]]) {
    const u = nz([0.3, -0.85, dz]), base = [12, 42, 0], n = [0.94, 0.33, 0], m = dz ? 1 : 0;
    L.push({ c: add(base, mul(u, len / 2)), r: [len / 2, 1.2, 2.2], rot: orient(u, n), col: WING, k: 1.5, m });
    L.push({ c: add(base, mul(u, len - 13)), r: [14, 1.25, 4.6], rot: orient(u, n), col: WING, k: 2, m });
    L.push({ paint: 1, c: add(base, mul(u, len - 3)), r: [7, 7, 7], col: MAIN, m });
  }
  L.push(
    // paint: pale chest and face, pupils, nostril, gold brow, crest tips, star sparkles on chest and wings
    { paint: 1, a: [-13, 82, 0], b: [-1, 52, 0], ra: 6.5, rb: 4.5, col: BELLY },
    { paint: 1, c: [-14.6, 102.9, 8.2], r: [1, 1.9, 1.4], col: INK, m: 1 },
    { paint: 1, c: [-23, 99.6, 2.7], r: [1, 0.8, 1], col: INK, m: 1 },
    { paint: 1, c: [-16, 109, 0], r: [2.6, 2.4, 3.2], col: GOLD },
    { paint: 1, c: add(CB, mul(nz([0.5, 1, 0]), 24)), r: [5, 5, 5], col: GOLD },
    { paint: 1, c: add(CB, mul(nz([0.85, 0.85, 0.4]), 20)), r: [4.5, 4.5, 4.5], col: GOLD, m: 1 },
    { paint: 1, c: [-12.5, 72, 0], r: [2, 6.5, 1.6], col: GOLD },
    { paint: 1, c: [-12.5, 72, 0], r: [2, 1.6, 6], col: GOLD },
  );
  // expand mirrors, then turn the whole bird about y towards the viewer
  const TH = 0.5, c = Math.cos(TH), s = Math.sin(TH);
  const T = (p) => [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
  const eul = (r) => { const [ax, ay, az] = r || [0, 0, 0], cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az); return [[cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx], [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx], [-sy, cy * sx, cy * cx]]; };
  const turn = (q) => {
    const o = Object.assign({}, q); delete o.m;
    if (o.c) o.c = T(o.c); if (o.a) { o.a = T(o.a); o.b = T(o.b); }
    if (o.r) { const R = eul(q.rot), Ty = [[c, 0, s], [0, 1, 0], [-s, 0, c]], M = [0, 1, 2].map((i) => [0, 1, 2].map((j) => Ty[i][0] * R[0][j] + Ty[i][1] * R[1][j] + Ty[i][2] * R[2][j])); o.rot = [Math.atan2(M[2][1], M[2][2]), Math.asin(-M[2][0]), Math.atan2(M[1][0], M[0][0])]; }
    return o;
  };
  const P = [];
  for (const q of L) { P.push(turn(q)); if (q.m) { const r = Object.assign({}, q); if (r.c) r.c = [r.c[0], r.c[1], -r.c[2]]; if (r.a) { r.a = [r.a[0], r.a[1], -r.a[2]]; r.b = [r.b[0], r.b[1], -r.b[2]]; } if (r.rot) r.rot = [-r.rot[0], -r.rot[1], r.rot[2]]; P.push(turn(r)); } }
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 80, cy: 63, cx: 10, parts: P };
})();
