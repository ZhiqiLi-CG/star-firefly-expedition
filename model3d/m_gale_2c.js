// 碧霄刃鹰 — the blade falcon grown into a soaring sky-hunter: airborne, wings spread wide in a shallow V like two long jade
// sabres whose primaries end in glowing mint blade edges, talons thrown forward to strike; keeps the line's dark hood, malar
// stripe, slate beak with a glowing tip, swept crest and forked tail. Units: forward -x, y up (ground 0), z to the viewer.
(function () {
  const MAIN = '#1fb589', DARK = '#13836a', DEEP = '#0d5f4e', BELLY = '#e8fff4', GLOW = '#7dffd4', GOLD = '#ffc93a', SLATE = '#2f4f5c', INK = '#10183a';
  const nz = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (...v) => [0, 1, 2].map((i) => v.reduce((s, p) => s + p[i], 0)), mul = (v, s) => v.map((x) => x * s);
  // rotation that lays a flat feather's long axis along u with its thin axis along n
  const orient = (u, n) => { u = nz(u); n = nz(n.map((x, i) => x - dot(n, u) * u[i])); const w = cross(u, n); return [Math.atan2(n[2], w[2]), Math.asin(-u[2]), Math.atan2(u[1], u[0])]; };
  const SH = [-2, 52, 8], SP = nz([0.22, 0.72, 0.66]), CH0 = [1, -0.35, 0], CH = nz(CH0.map((x, i) => x - dot(CH0, SP) * SP[i])), NW = nz(cross(SP, CH)), HAND = add(SH, mul(SP, 24), mul(CH, 2));
  const fea = (g, base, u, L, w, col, k) => ({ g, c: add(base, mul(nz(u), L / 2 - 2)), r: [L / 2, 1.3, w * 0.95], rot: orient(u, NW), col, k: k || 1, m: 1 });
  const prim = [[0.0, 56], [0.13, 51], [0.26, 45], [0.4, 39], [0.55, 32]].map(([t, L]) => [nz(add(mul(SP, Math.cos(t)), mul(CH, Math.sin(t)))), L]);
  const P = [
    // body: horizontal torso, deep chest, short neck, head
    { g: 'body', c: [6, 48, 0], r: [21, 10, 9.5], rot: [0, 0, 0.08], col: MAIN, k: 3 },
    { g: 'body', c: [-9, 48.5, 0], r: [11, 10, 9.5], col: MAIN, k: 7 },
    { g: 'body', a: [-14, 50, 0], b: [-22, 55, 0], ra: 7.5, rb: 6.5, col: MAIN, k: 5 },
    { g: 'head', c: [-26, 57, 0], r: [10, 8.4, 8], col: MAIN, k: 5 },
    // slate beak with a glowing hook
    { g: 'head', a: [-34, 57.5, 0], b: [-43, 54, 0], ra: 3.7, rb: 2.2, col: SLATE, k: 1.2 },
    { g: 'head', a: [-43, 54, 0], b: [-44.5, 49, 0], ra: 2.2, rb: 0.5, col: GLOW, k: 1 },
    { g: 'jaw', a: [-34, 53.6, 0], b: [-40, 52.6, 0], ra: 2.1, rb: 1, col: SLATE, k: 1 },
    // eyes + heavy brow (fierce final form)
    { g: 'head', c: [-29.5, 57.8, 5.2], r: [3.6, 3.1, 2.4], col: GOLD, k: 0.6, m: 1 },
    { g: 'head', a: [-34, 60.4, 5], b: [-25, 62, 6.2], ra: 1.3, rb: 1.9, col: DEEP, k: 1.2, m: 1 },
    // swept crest
    { g: 'crest', a: [-22, 64, 0], b: [0, 75, 0], ra: 4, rb: 0.4, col: DARK, k: 1.5 },
    { g: 'crest', a: [-20, 63, 3], b: [1, 69, 7], ra: 2.8, rb: 0.3, col: GLOW, k: 1.2, m: 1 },
    // forked blade tail
    { g: 'tail', c: [25, 47.5, 0], r: [10, 1.6, 6], col: DARK, k: 2 },
    { g: 'tail', c: [34, 46.5, 3.5], r: [15, 1.5, 3.6], rot: orient([1, -0.06, 0.22], [0, 1, 0]), col: DARK, k: 1.2, m: 1 },
    // two long tail streamers trailing on the wind
    ...[[[45, 46, 5], [56, 43, 7], [67, 44.5, 8.5], [77, 41, 9.5]], [[45, 46.5, -5], [56, 45, -7], [66, 47, -8.5], [75, 44.5, -9.5]]].flatMap((q) => q.slice(0, -1).map((p0, i) => { const p1 = q[i + 1], u = p1.map((v, j) => v - p0[j]); return { g: ['tail', 'str1', 'str2'][i], c: p0.map((v, j) => (v + p1[j]) / 2), r: [Math.hypot(...u) / 2 + 3, 1.1, [2.6, 3.2, 2.6][i]], rot: orient(u, [-0.575, 0.139, 0.806]), col: DARK, k: 1.5 }; })),
    // legs thrown forward, talons open
    { g: 'body', c: [-3, 41, 5], r: [6, 6, 4.5], col: MAIN, k: 5, m: 1 },
    { g: 'leg', a: [-5, 37, 5.5], b: [-11, 27, 6], ra: 2.2, rb: 1.9, col: GOLD, k: 1.2, m: 1 },
    { g: 'leg', a: [-11, 27, 6], b: [-17, 23.5, 8.5], ra: 1.6, rb: 1.1, col: GOLD, k: 1, m: 1 },
    { g: 'leg', a: [-11, 27, 6], b: [-18, 25, 4.5], ra: 1.6, rb: 1.1, col: GOLD, k: 1, m: 1 },
    { g: 'leg', a: [-11, 27, 6], b: [-7, 21.5, 6], ra: 1.5, rb: 1.1, col: GOLD, k: 1, m: 1 },
    { g: 'leg', a: [-17, 23.5, 8.5], b: [-19, 20.5, 9], ra: 1, rb: 0.2, col: INK, k: 0.4, m: 1 },
    { g: 'leg', a: [-18, 25, 4.5], b: [-20.5, 22, 4.2], ra: 1, rb: 0.2, col: INK, k: 0.4, m: 1 },
    { g: 'leg', a: [-7, 21.5, 6], b: [-8.5, 18.5, 6], ra: 0.9, rb: 0.2, col: INK, k: 0.4, m: 1 },
    // wings: two covert rows, four secondaries, five primaries fanned from the hand (leading one longest)
    ...[4, 10, 16, 22].map((s, i) => fea('wing', add(SH, mul(SP, s), mul(CH, 5)), add(CH, mul(SP, 0.1 + i * 0.12)), 26 - i * 0.5, 4.4, DARK, 1)),
    ...prim.map(([u, L], i) => fea('hand', HAND, u, L, 4, i === 0 ? MAIN : DARK, 1)),
    { g: 'wing', c: add(SH, mul(SP, 12), mul(CH, 2)), r: [14, 2.2, 8], rot: orient(SP, NW), col: MAIN, k: 0.8, m: 1 },
    { g: 'wing', c: add(SH, mul(SP, 20), mul(CH, 4)), r: [9, 1.9, 6], rot: orient(SP, NW), col: MAIN, k: 0.8, m: 1 },
    // paint: chest + throat, hood, malar stripe, pupils, nostrils, glowing blade tips on every primary, tail tips
    { g: 'body', paint: 1, c: [-14, 44, 0], r: [9, 6, 7], col: BELLY },
    { g: 'head', paint: 1, c: [-24, 50, 0], r: [7, 5, 6], col: BELLY },
    { g: 'head', paint: 1, c: [-22, 65, 0], r: [8, 3.2, 8.5], col: DEEP },
    { g: 'head', paint: 1, a: [-29, 54.6, 6.6], b: [-26.5, 49.5, 5.4], ra: 1.8, rb: 1.4, col: DEEP, m: 1 },
    { g: 'head', paint: 1, c: [-30.3, 57.8, 7.4], r: [0.9, 2.4, 1.5], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-37, 56.4, 2.5], r: [0.9, 0.7, 1], col: INK, m: 1 },
    ...prim.map(([u, L]) => ({ g: 'hand', paint: 1, c: add(HAND, mul(u, L - 4)), r: [6, 4, 6], col: GLOW, m: 1 })),
    { g: 'str2', paint: 1, c: [77, 41, 9.5], r: [5, 4, 4], col: GLOW },
    { g: 'str2', paint: 1, c: [75, 44.5, -9.5], r: [5, 4, 4], col: GLOW },
  ];
  // the grown hunter: the whole bird at 1.25× the size it was built at
  const S = 1.2, O = [-14, -16, 0];
  for (const p of P) { for (const key of ['c', 'a', 'b']) if (p[key]) p[key] = p[key].map((v, i) => v * S + O[i]); if (p.r) p.r = p.r.map((v) => v * S); if (p.ra != null) { p.ra *= S; p.rb *= S; } p.k = (p.k == null ? 3 : p.k) * S; }
  // idle motion: every group is offset so that phase 0 is exactly the still pose
  const mo = (piv, ax, amp, ph, up, f) => ({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), f: f || 1, up });
  const at = (p) => p.map((v, i) => v * S + O[i]); // pivots in the final size
  const anim = {
    wing: mo(at(SH), 'x', 0.23, -0.7), hand: mo(at(HAND), 'x', 0.14, -1, 'wing'),
    head: mo(at([-19, 53, 0]), 'z', 0.06, 0), crest: mo(at([-21, 63.5, 0]), 'z', 0.12, 0.7, 'head'),
    tail: mo(at([20, 47.5, 0]), 'z', 0.12, 0), str1: mo(at([56, 44, 0]), 'z', 0.17, -0.6, 'tail'), str2: mo(at([66.5, 45.7, 0]), 'z', 0.25, -1.1, 'str1'),
    leg: mo(at([-4, 39, 5.5]), 'z', 0.09, 0.5),
  };
  anim.jaw = { piv: at([-31, 55, 0]), ax: 'z', amp: 0, up: 'head' }; // the lower beak only opens in the clips
  // stoop: the wings rise, then slam down like two sabres while the body rears and both talons shoot out forward
  const atk = { // root: a small turn about a far point = the whole bird shifts, which keeps the wings in the frame
    root: { piv: [250, 42, 0], ax: 'z', amp: -0.03 }, body: { piv: at([4, 48, 0]), ax: 'z', amp: -0.4, up: 'root' }, leg: { piv: at([-4, 39, 5.5]), ax: 'z', amp: -0.68, d: 0.03, up: 'body' },
    head: { piv: at([-19, 53, 0]), ax: 'z', amp: 0.45, d: 0.02, up: 'body' }, crest: { piv: at([-21, 63.5, 0]), ax: 'z', amp: 0.35, d: 0.12, up: 'head' }, jaw: { piv: at([-31, 55, 0]), ax: 'z', amp: 0.4, up: 'head' },
    wing: { piv: at(SH), ax: 'x', amp: 0.82, up: 'body', d: 0.03 }, hand: { piv: at(HAND), ax: 'x', amp: 0.36, d: 0.11, up: 'wing' },
    tail: { piv: at([20, 47.5, 0]), ax: 'z', amp: 0.35, d: 0.06, up: 'body' }, str1: { piv: at([56, 44, 0]), ax: 'z', amp: 0.4, d: 0.12, up: 'tail' }, str2: { piv: at([66.5, 45.7, 0]), ax: 'z', amp: 0.5, d: 0.19, up: 'str1' },
  };
  // blade gale: bows forward screaming, raised wings tipped back, legs trailing, both streamers whipping up high
  const cast = {
    root: { piv: [0, -200, 0], ax: 'z', amp: -0.035 }, body: { piv: at([4, 48, 0]), ax: 'z', amp: 0.34, up: 'root' }, leg: { piv: at([-4, 39, 5.5]), ax: 'z', amp: 0.6, d: 0.03, up: 'body' },
    head: { piv: at([-19, 53, 0]), ax: 'z', amp: -0.48, d: 0.02, up: 'body' }, crest: { piv: at([-21, 63.5, 0]), ax: 'z', amp: 0.6, d: 0.1, up: 'head' }, jaw: { piv: at([-31, 55, 0]), ax: 'z', amp: 0.7, up: 'head', d: 0.06 },
    wing: { piv: at(SH), ax: 'z', amp: 0.13, up: 'body', d: 0.05 }, hand: { piv: at(HAND), ax: 'z', amp: 0.14, d: 0.12, up: 'wing' },
    tail: { piv: at([20, 47.5, 0]), ax: 'z', amp: 0.3, d: 0.04, up: 'body' }, str1: { piv: at([56, 44, 0]), ax: 'z', amp: 0.45, d: 0.1, up: 'tail' }, str2: { piv: at([66.5, 45.7, 0]), ax: 'z', amp: 0.5, d: 0.17, up: 'str1' },
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 70, cy: 64, cx: 10, anim, atk, cast, parts: P };
})();
