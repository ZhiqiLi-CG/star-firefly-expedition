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
  function wing(arm_, hand_, sh, sp, ch, arm, prims, secs, cov) {
    sp = nz(sp); ch = nz(ch.map((x, i) => x - dot(ch, sp) * sp[i]));
    const n = nz(cross(sp, ch)), H = add(sh, mul(sp, arm));
    const fea = (g, base, u, len, w) => ({ g, c: add(base, mul(nz(u), len / 2 - 2)), r: [len / 2, 1.4, w], rot: orient(u, n), col: WING, k: 1, m: 1 });
    for (const [d, a, len] of secs) L.push(fea(arm_, add(sh, mul(sp, d), mul(ch, 3)), add(ch, mul(sp, a)), len, 5.2));
    for (const [t, len] of prims) L.push(fea(hand_, H, add(mul(sp, Math.cos(t)), mul(ch, Math.sin(t))), len, 4.8));
    L.push({ g: arm_, c: add(sh, mul(sp, arm * 0.5), mul(ch, 3)), r: [arm * 0.62, 2.6, 8.5], rot: orient(sp, n), col: WING, k: 0.9, m: 1 });
    L.push({ g: arm_, paint: 1, c: add(sh, mul(sp, arm * 0.45), mul(ch, 1)), r: [arm * 0.62, 5, 7.5], rot: orient(sp, n), col: cov, m: 1 });
    return { H, sp, ch, n };
  }
  L.push(
    // torso upright, chest forward; neck; head
    { g: 'bd', c: [0, 77, 0], r: [13, 14, 16], col: MAIN, k: 6 },
    { g: 'bd', a: [4, 68, 0], b: [12, 44, 0], ra: 12.5, rb: 7, col: MAIN, k: 6 },
    { g: 'bd', a: [4, 80, 0], b: [-6, 96, 0], ra: 10, rb: 7.5, col: MAIN, k: 6 },
    { g: 'head', c: [-8, 102, 0], r: [10, 7.4, 7.8], rot: [0, 0, -0.06], col: MAIN, k: 5 },
    // gold hooked beak
    { g: 'head', a: [-16, 102, 0], b: [-30, 97.5, 0], ra: 4.2, rb: 2.2, col: GOLD, k: 1.2 },
    { g: 'head', a: [-30, 97.5, 0], b: [-31.5, 90.5, 0], ra: 2.2, rb: 0.5, col: GOLD, k: 1 },
    { g: 'jaw', a: [-16, 97, 0], b: [-25, 95.2, 0], ra: 2.6, rb: 1.1, col: GOLD, k: 1 },
    // tall swept crest: three long plumes
    ...[[[0.5, 1, 0], 27, 3.4, 0], [[0.85, 0.85, 0.4], 23, 3, 1], [[1, 0.4, 0.65], 19, 2.6, 1]].map(([u, len, w, m]) => ({ g: 'crest', c: add(CB, mul(nz(u), len / 2 - 2)), r: [len / 2, 1.3, w], rot: orient(u, [-1, 0, 0]), col: MAIN, k: 1.5, m })),
    // eyes + brow
    { g: 'head', c: [-14, 103, 6.2], r: [3.6, 2.2, 2.2], col: IRIS, k: 0.6, m: 1 },
    { g: 'head', a: [-20, 105.6, 5.6], b: [-8, 107.2, 7.2], ra: 1.6, rb: 2.2, col: DARK, k: 1.2, m: 1 },
    // tucked talons: feathered thigh, gold foot, curled claws
    { g: 'lg', a: [6, 46, 7], b: [-2, 38, 8], ra: 6, rb: 4.2, col: MAIN, k: 3, m: 1 },
    { g: 'lg', a: [-2, 38, 8], b: [-8, 35, 8.5], ra: 2.6, rb: 2.2, col: GOLD, k: 1.5, m: 1 },
    { g: 'lg', a: [-8, 35, 8.5], b: [-11, 31, 10], ra: 1.4, rb: 0.5, col: GOLD, k: 0.8, m: 1 },
    { g: 'lg', a: [-8, 35, 8.5], b: [-12, 32, 6.5], ra: 1.4, rb: 0.5, col: GOLD, k: 0.8, m: 1 },
  );
  // four wings: huge upper pair spread wide and high, smaller lower pair swept out and down
  const UW = wing('uw', 'uh', [6, 84, 10], [0.15, 0.55, 1], [0.3, -1, 0], 32, [[0, 54], [0.17, 51], [0.34, 47], [0.51, 42], [0.68, 37]], [[7, 0.08, 34], [15, 0.14, 34], [23, 0.2, 33]], MAIN);
  const LW = wing('lw', 'lh', [8, 62, 10], [0.2, -0.45, 1], [0.35, -1, 0], 18, [[0, 38], [0.2, 35], [0.4, 31], [0.6, 27]], [[7, 0.12, 25]], DARK);
  // a gold four-point star sparkle on each upper wing
  { const c0 = add(UW.H, mul(UW.ch, 9), mul(UW.sp, -6)), rot = orient(UW.sp, UW.n); L.push({ g: 'uw', paint: 1, c: c0, r: [5, 3, 1.3], rot, col: GOLD, m: 1 }, { g: 'uw', paint: 1, c: c0, r: [1.3, 3, 5], rot, col: GOLD, m: 1 }); }
  // fan of long streamer tail-feathers, each ending in a teal vane
  for (const [dz, len] of [[0, 52], [0.6, 56], [1.25, 54]]) {
    const u = nz([0.3, -0.85, dz]), base = [12, 42, 0], n = [0.94, 0.33, 0], m = dz ? 1 : 0, g = dz ? (dz < 1 ? 't1' : 't2') : 't0';
    L.push({ g, c: add(base, mul(u, len / 2)), r: [len / 2, 1.2, 2.2], rot: orient(u, n), col: WING, k: 1.5, m });
    L.push({ g, c: add(base, mul(u, len - 13)), r: [14, 1.25, 4.6], rot: orient(u, n), col: WING, k: 2, m });
    L.push({ g, paint: 1, c: add(base, mul(u, len - 3)), r: [7, 7, 7], col: MAIN, m });
  }
  L.push(
    // paint: pale chest and face, pupils, nostril, gold brow, crest tips, star sparkles on chest and wings
    { g: 'bd', paint: 1, a: [-13, 82, 0], b: [-1, 52, 0], ra: 6.5, rb: 4.5, col: BELLY },
    { g: 'head', paint: 1, c: [-14.6, 102.9, 8.2], r: [1, 1.9, 1.4], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-23, 99.6, 2.7], r: [1, 0.8, 1], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-16, 109, 0], r: [2.6, 2.4, 3.2], col: GOLD },
    { g: 'crest', paint: 1, c: add(CB, mul(nz([0.5, 1, 0]), 24)), r: [5, 5, 5], col: GOLD },
    { g: 'crest', paint: 1, c: add(CB, mul(nz([0.85, 0.85, 0.4]), 20)), r: [4.5, 4.5, 4.5], col: GOLD, m: 1 },
    { g: 'bd', paint: 1, c: [-12.5, 72, 0], r: [2, 6.5, 1.6], col: GOLD },
    { g: 'bd', paint: 1, c: [-12.5, 72, 0], r: [2, 1.6, 6], col: GOLD },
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
  // idle motion, given in the local frame: each group is turned back by TH, moved about the local axis, then turned out again.
  // Offsets make phase 0 exactly the still pose. Sided groups get a far copy (name + 'F') that beats in mirror image.
  const anim = {}, FAR = /^(uw|uh|lw|lh|t1|t2)$/;
  const mo = (name, piv, ax, amp, ph, up) => {
    const q = T(piv), M = { piv: q, ax, amp, ph, bias: -amp * Math.sin(ph) };
    anim[name] = { piv: q, ax: 'y', amp: 0, bias: -TH, up: name + '_m' }; anim[name + '_m'] = Object.assign(M, { up: name + '_o' }); anim[name + '_o'] = { piv: q, ax: 'y', amp: 0, bias: TH, up };
  };
  const pair = (name, piv, ax, amp, ph, up, same) => { mo(name, piv, ax, amp, ph, up); mo(name + 'F', [piv[0], piv[1], -piv[2]], ax, same ? amp : -amp, ph, up && up + 'F'); };
  // upper wings: beat down with the hand following late, turning slightly towards the
  // picture centre on both sides so the tips stay in the frame; lower wings beat after them
  pair('uw', [6, 84, 10], 'x', 0.17, -0.9, 'us'); pair('us', [6, 84, 10], 'y', -0.08, -0.9, undefined, 1);
  pair('uh', UW.H, 'x', 0.22, -1.2, 'uv'); pair('uv', UW.H, 'y', -0.12, -1.2, 'uw', 1);
  pair('lw', [8, 62, 10], 'x', 0.22, 0.6); pair('lh', LW.H, 'x', 0.16, 0, 'lw');
  mo('head', [-3, 94, 0], 'z', 0.06, 0); mo('crest', CB, 'z', 0.16, 0.7, 'head');
  // tail fan sways sideways, the outer feathers later than the middle one
  mo('t0', [12, 43, 0], 'x', 0.15, 0); pair('t1', [12, 43, 0], 'x', 0.15, -0.4, undefined, 1); pair('t2', [12, 43, 0], 'x', 0.15, -0.8, undefined, 1);
  anim.jaw = { piv: T([-13, 99, 0]), ax: 'y', amp: 0, up: 'head' }; // the lower beak only opens in the clips
  // one-shot clips in the local frame, same turn-back / move / turn-out chain as the idle; '2' groups add a second axis
  const clip = (f) => {
    const o = {};
    const one = (name, piv, ax, amp, d, up) => { const q = T(piv); o[name] = { piv: q, ax: 'y', amp: 0, basis: -TH, up: name + '_m' }; o[name + '_m'] = { piv: q, ax, amp, d, up: name + '_o' }; o[name + '_o'] = { piv: q, ax: 'y', amp: 0, basis: TH, up }; };
    f(one, (name, piv, ax, amp, d, up) => { one(name, piv, ax, amp, d, up); one(name + 'F', [piv[0], piv[1], -piv[2]], ax, ax === 'z' ? amp : -amp, d, up === 'bd' ? up : up + 'F'); }); return o;
  };
  const SU = [6, 84, 10], SL = [8, 62, 10], HIP = [6, 48, 7], TB = [12, 43, 0], BP = [4, 66, 0];
  // storm dive: pitches forward onto the hooked beak and thrown-out talons while all four wings slam down
  const atk = clip((one, two) => {
    one('root', [250, 380, 0], 'z', -0.055, 0); one('bd', BP, 'z', 0.27, 0, 'root'); // root: far pivot = the whole bird shifts, which keeps the wings in the frame
    one('head', [-3, 94, 0], 'z', -0.1, 0.04, 'bd'); one('jaw', [-13, 99, 0], 'z', 0.4, 0, 'head'); one('crest', CB, 'z', 0.4, 0.13, 'head');
    one('lg', HIP, 'z', -1.2, 0.02, 'bd');
    two('uw', SU, 'x', 0.32, 0, 'us'); two('us', SU, 'y', 0.18, 0, 'bd'); two('uh', UW.H, 'x', 0.5, 0.09, 'uv'); two('uv', UW.H, 'y', 0.5, 0.09, 'uw');
    two('lw', SL, 'x', 0.4, 0.07, 'ls'); two('ls', SL, 'y', -0.3, 0.07, 'bd'); two('lh', LW.H, 'x', 0.25, 0.15, 'lw');
    one('t0', TB, 'z', 0.1, 0.07, 'bd'); two('t1', TB, 'x', 0.15, 0.13, 'bd'); two('t2', TB, 'x', 0.3, 0.19, 'bd');
  });
  // sky decree: rears back with the beak wide open, upper wings arch over into a canopy with their hands bent to the front,
  // lower wings lift level and the whole streamer fan is thrown forward under the body
  const cast = clip((one, two) => {
    one('root', [4, 266, 0], 'z', -0.05, 0); one('bd', BP, 'z', -0.3, 0, 'root'); one('head', [-3, 94, 0], 'z', 0.12, 0.04, 'bd'); one('jaw', [-13, 99, 0], 'z', 0.65, 0, 'head'); one('crest', CB, 'z', 0.4, 0.13, 'head');
    one('lg', HIP, 'z', 0.25, 0.02, 'bd');
    two('uw', SU, 'x', -0.49, 0, 'bd'); two('uh', UW.H, 'x', 0.58, 0.09, 'uw');
    two('lw', SL, 'x', -0.5, 0.07, 'bd'); two('lh', LW.H, 'x', -0.2, 0.15, 'lw');
    one('t0', TB, 'z', -0.8, 0.07, 'bd'); two('t1', TB, 'z', -0.8, 0.13, 'bd'); two('t2', TB, 'z', -0.8, 0.19, 'bd');
  });
  const P = [];
  for (const q of L) { P.push(turn(q)); if (q.m) { const r = Object.assign({}, q); if (FAR.test(q.g)) r.g += 'F'; if (r.c) r.c = [r.c[0], r.c[1], -r.c[2]]; if (r.a) { r.a = [r.a[0], r.a[1], -r.a[2]]; r.b = [r.b[0], r.b[1], -r.b[2]]; } if (r.rot) r.rot = [-r.rot[0], -r.rot[1], r.rot[2]]; P.push(turn(r)); } }
  globalThis.MODEL = { pad: 5, yaw: 0.62, pitch: 0.14, span: 80, cy: 63, cx: 10, anim, atk, cast, parts: P };
})();
