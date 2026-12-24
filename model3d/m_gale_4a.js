// 苍穹雏鹏 — the young of the four-winged roc (gale_4x): a round, downy white chick that already has all four wings, but only as
// stubs. The adult's marks in small: teal hood with a gold-tipped crest, gold hooked beak, dark teal lower wings, the gold
// four-point star on the chest and teal-tipped tail feathers. Big gold feet flat on the ground, chin up, unimpressed look.
// ≈ 58 units tall. Built symmetric in z, facing -x; the yaw equals the adult's view (0.62 + its 0.5 turn), so no turning is needed.
(function () {
  const MAIN = '#22a8c8', DARK = '#147a99', WING = '#f3fbff', GOLD = '#ffc63d', IRIS = '#ffd75e', INK = '#10183a', AMBER = '#e89a1c';
  const nz = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (...v) => [0, 1, 2].map((i) => v.reduce((s, p) => s + p[i], 0)), mul = (v, s) => v.map((x) => x * s);
  const orient = (u, n) => { u = nz(u); n = nz(n.map((x, i) => x - dot(n, u) * u[i])); const w = cross(u, n); return [Math.atan2(n[2], w[2]), Math.asin(-u[2]), Math.atan2(u[1], u[0])]; };
  const L = [], HC = [-4, 38, 0], HR = [14, 13, 14.5], CB = [0, 49, 0];
  // point on the head surface: az = angle from straight ahead towards the viewer side, el = up; s = scale of the radius
  const on = (az, el, s = 1) => [HC[0] - HR[0] * s * Math.cos(az) * Math.cos(el), HC[1] + HR[1] * s * Math.sin(el), HC[2] + HR[2] * s * Math.sin(az) * Math.cos(el)];
  const disc = (az, el, w, h, col, roll = 0) => ({ g: 'head', paint: 1, c: on(az, el), r: [w, h, 4], rot: [0, Math.atan2(-Math.cos(az), Math.sin(az)), roll], col, m: 1 });
  // stub wing: a round teal arm with a few short white feathers
  function wing(g, sh, sp, ch, arm, col, fe) {
    sp = nz(sp); ch = nz(ch.map((x, i) => x - dot(ch, sp) * sp[i])); const n = nz(cross(sp, ch)), H = add(sh, mul(sp, arm * 0.75));
    for (const [t, len, w] of fe) { const u = add(mul(sp, Math.cos(t)), mul(ch, Math.sin(t))); L.push({ g, c: add(H, mul(u, len / 2 - 1)), r: [len / 2, 1.8, w], rot: orient(u, n), col: WING, k: 0.8, m: 1 }); }
    L.push({ g, c: add(sh, mul(sp, arm * 0.45)), r: [arm * 0.75, 3, 5.4], rot: orient(sp, n), col, k: 0.8, m: 1 });
  }
  L.push(
    // round downy body, feathered thighs, a tuft on each cheek
    { g: 'bd', c: [0, 21, 0], r: [17.5, 14.5, 18.8], col: WING, k: 5 },
    { g: 'head', c: HC, r: HR, col: WING, k: 3 },
    { g: 'head', a: on(0.95, -0.35, 0.8), b: on(1.15, -0.45, 1.28), ra: 4.5, rb: 0.8, col: WING, k: 2.5, m: 1 },
    { g: 'bd', a: [-1, 12, 8.5], b: [-1.5, 7, 8.6], ra: 5.4, rb: 4.2, col: WING, k: 1.2, m: 1 },
    // short hooked beak, dark mouth behind it (only seen when the jaw opens)
    { g: 'head', c: [-15.6, 33.2, 0], r: [3.4, 3.2, 2.7], col: INK, k: 0.4 },
    { g: 'head', a: [-16, 36.5, 0], b: [-23, 35.2, 0], ra: 4, rb: 2.3, col: GOLD, k: 1 },
    { g: 'head', a: [-23, 35.2, 0], b: [-24.6, 31, 0], ra: 2.2, rb: 0.6, col: GOLD, k: 0.8 },
    { g: 'jaw', a: [-15.5, 32.8, 0], b: [-20.5, 31.8, 0], ra: 2.5, rb: 1.2, col: AMBER, k: 0.8 },
    // crest tuft: three little plumes
    ...[[[0.3, 1, 0], 16, 3, 0], [[0.6, 0.8, 0.75], 13, 2.7, 1]].map(([u, len, w, m]) => ({ g: 'crest', c: add(CB, mul(nz(u), len / 2 - 1)), r: [len / 2, 1.6, w], rot: orient(u, [-1, 0, 0]), col: MAIN, k: 1.2, m })),
    // legs and big feet: three toes in front, one behind
    { a: [-1.5, 8, 8.5], b: [-2, 3.5, 8.5], ra: 2.8, rb: 2.4, col: GOLD, k: 0.5, m: 1 },
    { a: [-2, 2.8, 8.5], b: [-13, 1.9, 4], ra: 2.6, rb: 1.9, col: GOLD, k: 0.5, m: 1 },
    { a: [-2, 2.8, 8.5], b: [-13.5, 1.9, 11], ra: 2.6, rb: 1.9, col: GOLD, k: 0.5, m: 1 },
    { a: [-2, 2.8, 8.5], b: [-7, 1.9, 18], ra: 2.6, rb: 1.9, col: GOLD, k: 0.5, m: 1 },
  );
  wing('uw', [4, 28, 13], [0.1, 0.75, 1], [0.2, -1, 0.3], 12, MAIN, [[-0.05, 18, 3.8], [0.42, 16, 3.8], [0.9, 13, 3.8]]);
  wing('lw', [6, 17, 14], [0.2, -0.3, 1], [0.2, -1, 0], 9, DARK, [[0, 13, 3.3], [0.55, 11, 3.3]]);
  // short tail fluff with teal tips
  for (const [dz, len] of [[0, 17], [1.5, 23]]) {
    const u = nz(dz ? [1, -0.72, dz] : [1, 0.5, 0]), base = [12, 14, 0], m = dz ? 1 : 0;
    L.push({ g: 'tail', c: add(base, mul(u, len / 2)), r: [len / 2, 2.2, 4], rot: orient(u, dz ? [-1, 0.5, 0] : [-0.5, 1, 0]), col: WING, k: 1.5, m }, { g: 'tail', paint: 1, c: add(base, mul(u, len)), r: [5.5, 5.5, 5.5], col: MAIN, m });
  }
  L.push(
    // teal hood with a peak between the eyes, gold spot over the beak, crest tips
    { g: 'head', paint: 1, c: [3, 46, 0], r: [20, 10, 20], rot: [0, 0, -0.15], col: MAIN },
    { g: 'head', paint: 1, a: [-14, 46, 0], b: [-18, 40.5, 0], ra: 5, rb: 1.5, col: MAIN },
    { g: 'crest', paint: 1, c: add(CB, mul(nz([0.3, 1, 0]), 15)), r: [4.5, 4.5, 4.5], col: GOLD },
    { g: 'crest', paint: 1, c: add(CB, mul(nz([0.6, 0.8, 0.75]), 12)), r: [3.8, 3.8, 3.8], col: GOLD, m: 1 },
    // eyes: dark rim, gold iris, big pupil, glint; a slanted brow
    disc(0.66, 0.06, 4.6, 5.2, INK), disc(0.66, 0.04, 3.7, 4.3, IRIS), disc(0.62, 0.05, 2.4, 3.2, INK),
    { ...disc(0.62, 0.05, 0, 0, '#ffffff'), c: add(on(0.62, 0.05), [0, 1.6, 0]), r: [1.1, 1.1, 4] },
    { g: 'head', a: on(0.36, 0.33, 1.0), b: on(1.0, 0.52, 1.0), ra: 1.3, rb: 1.9, col: DARK, k: 0.8, m: 1 }, { g: 'head', paint: 1, a: on(0.36, 0.33, 1.0), b: on(1.0, 0.52, 1.0), ra: 1.5, rb: 2.1, col: DARK, m: 1 },
    { g: 'head', paint: 1, c: [-20, 37.6, 2.6], r: [1, 0.7, 1], col: INK, m: 1 },
    // the guardian's gold star, still small
    { g: 'bd', paint: 1, c: [-16, 20, 0], r: [6, 5.5, 1.4], col: GOLD }, { g: 'bd', paint: 1, c: [-16, 20, 0], r: [6, 1.4, 5], col: GOLD },
  );
  const NECK = [1, 29, 0], SU = [4, 28, 12], SL = [6, 17, 13], TB = [12, 17, 0], HIP = [0, 9, 0], JW = [-13, 34, 0];
  const anim = {
    head: { piv: NECK, ax: 'z', amp: 0.06, ph: 0 }, crest: { piv: CB, ax: 'z', amp: 0.16, ph: -0.5, up: 'head' }, jaw: { piv: JW, ax: 'z', amp: 0, up: 'head' },
    uw: { piv: SU, ax: 'x', amp: 0.3, ph: 0 }, lw: { piv: SL, ax: 'x', amp: 0.25, ph: -0.9 }, tail: { piv: TB, ax: 'y', amp: 0.25, ph: 0, f: 2 },
  };
  // peck: the whole ball of down tips onto its planted feet and drives the beak down, wings thrown back
  const atk = {
    bd: { piv: HIP, ax: 'z', amp: 0.32, d: 0 }, head: { piv: NECK, ax: 'z', amp: 0.3, d: 0.04, up: 'bd' }, jaw: { piv: JW, ax: 'z', amp: 0.35, d: 0.06, up: 'head' }, crest: { piv: CB, ax: 'z', amp: -0.4, d: 0.14, up: 'head' },
    uw: { piv: SU, ax: 'x', amp: -0.69, d: 0.03, up: 'bd' }, lw: { piv: SL, ax: 'x', amp: -0.5, d: 0.1, up: 'bd' }, tail: { piv: TB, ax: 'z', amp: 0.3, d: 0.16, up: 'bd' },
  };
  // first gust: chest out, beak wide open, all four stubs spread as far as they go, crest tipped forward
  const cast = {
    bd: { piv: HIP, ax: 'z', amp: -0.16, d: 0 }, head: { piv: NECK, ax: 'z', amp: -0.12, d: 0.05, up: 'bd' }, jaw: { piv: JW, ax: 'z', amp: 0.75, d: 0.07, up: 'head' }, crest: { piv: CB, ax: 'z', amp: 0.5, d: 0.14, up: 'head' },
    uw: { piv: SU, ax: 'x', amp: -0.3, d: 0.04, up: 'bd' }, lw: { piv: SL, ax: 'x', amp: -0.7, d: 0.11, up: 'bd' }, tail: { piv: TB, ax: 'z', amp: 0.3, d: 0.16, up: 'bd' },
  };
  globalThis.MODEL = { yaw: 1.12, pitch: 0.14, span: 80, cy: 63, cx: 10, anim, atk, cast, parts: L };
})();
