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
  const fea = (base, u, L, w, col, k) => ({ c: add(base, mul(nz(u), L / 2 - 2)), r: [L / 2, 1.3, w * 0.95], rot: orient(u, NW), col, k: k || 1, m: 1 });
  const prim = [[0.0, 56], [0.13, 51], [0.26, 45], [0.4, 39], [0.55, 32]].map(([t, L]) => [nz(add(mul(SP, Math.cos(t)), mul(CH, Math.sin(t)))), L]);
  const P = [
    // body: horizontal torso, deep chest, short neck, head
    { c: [6, 48, 0], r: [21, 10, 9.5], rot: [0, 0, 0.08], col: MAIN, k: 3 },
    { c: [-9, 48.5, 0], r: [11, 10, 9.5], col: MAIN, k: 7 },
    { a: [-14, 50, 0], b: [-22, 55, 0], ra: 7.5, rb: 6.5, col: MAIN, k: 5 },
    { c: [-26, 57, 0], r: [10, 8.4, 8], col: MAIN, k: 5 },
    // slate beak with a glowing hook
    { a: [-34, 57.5, 0], b: [-43, 54, 0], ra: 3.7, rb: 2.2, col: SLATE, k: 1.2 },
    { a: [-43, 54, 0], b: [-44.5, 49, 0], ra: 2.2, rb: 0.5, col: GLOW, k: 1 },
    { a: [-34, 53.6, 0], b: [-40, 52.6, 0], ra: 2.1, rb: 1, col: SLATE, k: 1 },
    // eyes + heavy brow (fierce final form)
    { c: [-29.5, 57.8, 5.2], r: [3.6, 3.1, 2.4], col: GOLD, k: 0.6, m: 1 },
    { a: [-34, 60.4, 5], b: [-25, 62, 6.2], ra: 1.3, rb: 1.9, col: DEEP, k: 1.2, m: 1 },
    // swept crest
    { a: [-22, 64, 0], b: [0, 75, 0], ra: 4, rb: 0.4, col: DARK, k: 1.5 },
    { a: [-20, 63, 3], b: [1, 69, 7], ra: 2.8, rb: 0.3, col: GLOW, k: 1.2, m: 1 },
    // forked blade tail
    { c: [25, 47.5, 0], r: [10, 1.6, 6], col: DARK, k: 2 },
    { c: [34, 46.5, 3.5], r: [15, 1.5, 3.6], rot: orient([1, -0.06, 0.22], [0, 1, 0]), col: DARK, k: 1.2, m: 1 },
    // two long tail streamers trailing on the wind
    ...[[[45, 46, 5], [56, 43, 7], [67, 44.5, 8.5], [77, 41, 9.5]], [[45, 46.5, -5], [56, 45, -7], [66, 47, -8.5], [75, 44.5, -9.5]]].flatMap((q) => q.slice(0, -1).map((p0, i) => { const p1 = q[i + 1], u = p1.map((v, j) => v - p0[j]); return { c: p0.map((v, j) => (v + p1[j]) / 2), r: [Math.hypot(...u) / 2 + 3, 1.1, [2.6, 3.2, 2.6][i]], rot: orient(u, [-0.575, 0.139, 0.806]), col: DARK, k: 1.5 }; })),
    // legs thrown forward, talons open
    { c: [-3, 41, 5], r: [6, 6, 4.5], col: MAIN, k: 5, m: 1 },
    { a: [-5, 37, 5.5], b: [-11, 27, 6], ra: 2.2, rb: 1.9, col: GOLD, k: 1.2, m: 1 },
    { a: [-11, 27, 6], b: [-17, 23.5, 8.5], ra: 1.6, rb: 1.1, col: GOLD, k: 1, m: 1 },
    { a: [-11, 27, 6], b: [-18, 25, 4.5], ra: 1.6, rb: 1.1, col: GOLD, k: 1, m: 1 },
    { a: [-11, 27, 6], b: [-7, 21.5, 6], ra: 1.5, rb: 1.1, col: GOLD, k: 1, m: 1 },
    { a: [-17, 23.5, 8.5], b: [-19, 20.5, 9], ra: 1, rb: 0.2, col: INK, k: 0.4, m: 1 },
    { a: [-18, 25, 4.5], b: [-20.5, 22, 4.2], ra: 1, rb: 0.2, col: INK, k: 0.4, m: 1 },
    { a: [-7, 21.5, 6], b: [-8.5, 18.5, 6], ra: 0.9, rb: 0.2, col: INK, k: 0.4, m: 1 },
    // wings: two covert rows, four secondaries, five primaries fanned from the hand (leading one longest)
    ...[4, 10, 16, 22].map((s, i) => fea(add(SH, mul(SP, s), mul(CH, 5)), add(CH, mul(SP, 0.1 + i * 0.12)), 26 - i * 0.5, 4.4, DARK, 1)),
    ...prim.map(([u, L], i) => fea(HAND, u, L, 4, i === 0 ? MAIN : DARK, 1)),
    { c: add(SH, mul(SP, 12), mul(CH, 2)), r: [14, 2.2, 8], rot: orient(SP, NW), col: MAIN, k: 0.8, m: 1 },
    { c: add(SH, mul(SP, 20), mul(CH, 4)), r: [9, 1.9, 6], rot: orient(SP, NW), col: MAIN, k: 0.8, m: 1 },
    // paint: chest + throat, hood, malar stripe, pupils, nostrils, glowing blade tips on every primary, tail tips
    { paint: 1, c: [-14, 44, 0], r: [9, 6, 7], col: BELLY },
    { paint: 1, c: [-24, 50, 0], r: [7, 5, 6], col: BELLY },
    { paint: 1, c: [-22, 65, 0], r: [8, 3.2, 8.5], col: DEEP },
    { paint: 1, a: [-29, 54.6, 6.6], b: [-26.5, 49.5, 5.4], ra: 1.8, rb: 1.4, col: DEEP, m: 1 },
    { paint: 1, c: [-30.3, 57.8, 7.4], r: [0.9, 2.4, 1.5], col: INK, m: 1 },
    { paint: 1, c: [-37, 56.4, 2.5], r: [0.9, 0.7, 1], col: INK, m: 1 },
    ...prim.map(([u, L]) => ({ paint: 1, c: add(HAND, mul(u, L - 4)), r: [6, 4, 6], col: GLOW, m: 1 })),
    { paint: 1, c: [77, 41, 9.5], r: [5, 4, 4], col: GLOW },
    { paint: 1, c: [75, 44.5, -9.5], r: [5, 4, 4], col: GLOW },
  ];
  // the grown hunter: the whole bird at 1.25× the size it was built at
  const S = 1.2, O = [-14, -16, 0];
  for (const p of P) { for (const key of ['c', 'a', 'b']) if (p[key]) p[key] = p[key].map((v, i) => v * S + O[i]); if (p.r) p.r = p.r.map((v) => v * S); if (p.ra != null) { p.ra *= S; p.rb *= S; } p.k = (p.k == null ? 3 : p.k) * S; }
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 70, cy: 64, cx: 10, parts: P };
})();
