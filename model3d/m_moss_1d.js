// moss_1d 乘春巨甲 — the late-light form of moss_1c: the forest on its back has let go of the ground. The leaf-green wing cases stand
// open like two raised shields; under them unfold four winged seeds, each as long as the beetle itself. It hangs upright in
// the air, the bark horn in flower, the golden bird of the old nest riding on the highest twig.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#3fae4a', DARK = '#1f5e33', BELLY = '#e4f5c0', LEAF = '#c6ff5c', BARK = '#7c5434', SEED = '#ffdc8c', RIB = '#d98a35', BLOOM = '#ff9cc0', GOLD = '#ffd23a', INK = '#10183a';
  // --- modelling kit: smooth tubes (Catmull-Rom), flat blades, eyes, decals ---
  const P = [], nor = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, X3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const face = (d, n) => { const u = nor(d), v = nor(X3(n, u)), w = X3(u, v); return [Math.atan2(v[2], w[2]), -Math.asin(u[2]), Math.atan2(u[1], u[0])]; };
  const at = (Q, t) => { const f = Math.min(0.99999, Math.max(0, t)) * (Q.length - 1), i = Math.floor(f), u = f - i, q = (j) => Q[Math.max(0, Math.min(Q.length - 1, j))], a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); return b.map((_, n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u * u + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * u * u * u)); };
  // n round cones along the curve Q of [x, y, z, radius]; g may be a function of the place 0..1
  const tube = (g, Q, n, col, o = {}) => { const S = Array.from({ length: n + 1 }, (_, i) => at(Q, i / n)), { k0, ...r } = o; for (let i = 0; i < n; i++) { const a = S[i], b = S[i + 1], L = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), ra = Math.max(0.3, a[3]); let rb = Math.max(0.3, b[3]); if (Math.abs(ra - rb) > 0.9 * L) rb = ra + Math.sign(rb - ra) * 0.9 * L; P.push({ g: typeof g === 'function' ? g((i + 0.5) / n) : g, a: a.slice(0, 3), b: b.slice(0, 3), ra, rb, col: typeof col === 'function' ? col((i + 0.5) / n) : col, k: i ? 0.3 : (k0 == null ? 0.6 : k0), ...r }); } };
  const C = (g, a, b, ra, rb, col, k = 0.6, o) => P.push({ g, a, b, ra, rb, col, k, ...o }), E = (g, c, r, col, k = 0.6, o) => P.push({ g, c, r: typeof r === 'number' ? [r, r, r] : r, col, k, ...o }), D = (g, c, r, col, o) => E(g, c, r, col, 0, { paint: 1, ...o });
  // flat blade from a to b: half width w, half thickness th, facing n
  const B = (g, a, b, w, th, n, col, k = 0.4, o) => { const d = b.map((v, i) => v - a[i]); P.push({ g, c: a.map((v, i) => (v + b[i]) / 2), r: [Math.hypot(...d) / 2, w, th], rot: face(d, n), col, k, ...o }); };
  const eye = (g, c, r, iris, a = 0) => { E(g, c, [r, r * 0.8, r * 0.6], '#ffffff', 0.3, { m: 1, rot: [0, 0.2, a] }); D(g, [c[0] - r * 0.2, c[1], c[2] + r * 0.42], [r * 0.62, r * 0.76, r * 0.6], iris, { m: 1 }); D(g, [c[0] - r * 0.28, c[1], c[2] + r * 0.6], [r * 0.24, r * 0.62, r * 0.6], INK, { m: 1 }); };
  // idle swing that is exactly the still pose at phase 0
  const sw = (piv, ax, amp, ph = 0, up, f = 1) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  // winged seeds first (furthest back): a long blade, a dark leading rib, three fine veins
  const seed = (g, a, b, w, n, dn) => { B(g, a, b, w, 1.8, n, SEED, 0.5, { m: 1 }); const e = b.map((v, i) => v + (a[i] - v) * 0.04 + dn[i]), s = a.map((v, i) => v + dn[i] * 0.4); C(g, s, e, 4.4, 1.6, RIB, 1, { m: 1 }); const pt = (t, o) => a.map((v, i) => v + (b[i] - v) * t - dn[i] * o); for (const t of [0.36, 0.56, 0.75]) C(g, pt(t, -0.7), pt(t + 0.12, 0.75), 1.3, 0.7, RIB, 0, { m: 1, paint: 1 }); };
  seed('s1', [8, 84, 10], [44, 120, 92], 17, [-0.8, 0.1, 0.45], [-4, 13, -3]);
  seed('s2', [10, 72, 10], [48, 52, 80], 14, [-0.8, 0.1, 0.45], [-3, 11, 1]);
  // wing cases, raised: broad leaves with a lime midrib
  B('el', [4, 90, 8], [34, 166, 44], 17, 4, [-0.85, 0.2, 0.4], MAIN, 0.8, { m: 1 });
  C('el', [2, 96, 14], [28, 160, 44], 1.8, 1, LEAF, 0, { m: 1, paint: 1 });
  C('el', [30, 156, 42], [39, 176, 48], 4, 0.5, MAIN, 4, { m: 1 });
  // body: banded abdomen hanging down, thorax, head
  tube('abd', [[4, 78, 0, 15], [12, 60, 0, 19], [16, 38, 0, 16], [12, 16, 0, 7], [6, 4, 0, 0.8]], 6, MAIN, { k0: 3 });
  E('body', [-1, 86, 0], [17, 15, 19], DARK, 3);
  E('head', [-19, 97, 0], [12.4, 11, 13], DARK, 3);
  // bark horn, forked, in flower
  tube('horn', [[-20, 105, 0, 6], [-34, 122, 0, 5], [-40, 142, 0, 3.6], [-30, 162, 0, 1]], 5, BARK, { k0: 1.4 });
  tube('horn', [[-36, 126, 0, 4], [-54, 134, 0, 2.8], [-68, 150, 0, 0.7]], 3, BARK, { k0: 1 });
  tube('head', [[-28, 96, 0, 4.4], [-42, 98, 0, 3], [-50, 108, 0, 0.6]], 3, BARK, { k0: 1 });
  for (const [x, y, z, r] of [[-38, 145, 3, 7], [-31, 158, -2, 6], [-60, 143, 2, 6.6], [-49, 134, 4, 4.8]]) { E('horn', [x, y, z], [r * 1.1, r * 1.1, r * 0.62], BLOOM, 0.6, { rot: [0, -0.5, 0] }); D('horn', [x - r * 0.3, y, z + r * 0.62], [r * 0.4, r * 0.4, r * 0.5], GOLD); }
  E('bird', [-67, 154, 0], [4.4, 3.6, 3.4], GOLD, 0.6); E('bird', [-71, 157.6, 0], 2.7, GOLD, 0.6); C('bird', [-73, 157.6, 0], [-77.6, 156.8, 0], 1, 0.2, RIB, 0.3); C('bird', [-64, 155, 0], [-57, 158, 0], 2, 0.4, GOLD, 0.6); D('bird', [-72, 158.4, 2.4], [0.8, 0.8, 1], INK);
  // mossy ruff between head and thorax
  for (const [x, y, z, r] of [[-6, 99, 10, 8], [-12, 87, 15, 6.6]]) E('body', [x, y, z], [r, r * 0.86, r], LEAF, 1, { m: 1 });
  // eyes
  eye('head', [-26.5, 100, 9], 4.6, GOLD, 0.3); C('head', [-33, 102.6, 8], [-18, 108, 12], 1.4, 2.6, BARK, 0.8, { m: 1 });
  // arms: the front pair open like a mantle, the middle pair folded, the hind pair trailing
  const limb = (g, a, b, c, d) => { C(g, a, b, 5.2, 4, DARK, 1.5, { m: 1 }); C(g, b, c, 4, 2.8, DARK, 0.8, { m: 1 }); C(g, c, d, 2.8, 0.5, BARK, 0.8, { m: 1 }); };
  limb('a1', [-10, 82, 14], [-28, 72, 28], [-46, 82, 32], [-58, 78, 30]);
  limb('a2', [-6, 72, 15], [-20, 56, 26], [-36, 56, 24], [-46, 48, 22]);
  limb('a3', [4, 58, 16], [-4, 38, 26], [4, 18, 27], [-4, 7, 27]);
  // paint: pale front with bands
  D('abd', [-6, 50, 0], [11, 30, 12], BELLY, { rot: [0, 0, 0.06] });
  for (const y of [62, 48, 34]) D('abd', [-8, y, 0], [13, 1.7, 14], MAIN, { rot: [0, 0, 0.12] });
  D('abd', [20, 60, 0], [22, 1.8, 24], LEAF, { rot: [0, 0, 0.2] }); D('abd', [22, 42, 0], [22, 1.8, 24], LEAF, { rot: [0, 0, 0.2] });
  const A = [2, 80, 0], HD = [-10, 92, 0], HN = [-20, 106, 0], EL = [4, 90, 8], S1 = [8, 84, 10], S2 = [10, 72, 10], BD = [-64, 150, 0], L1 = [-10, 82, 14], L2 = [-6, 72, 15], L3 = [4, 58, 16];
  const anim = { body: sw(A, 'z', 0), abd: sw(A, 'z', 0.05, -0.8), head: sw(HD, 'z', 0.05), horn: sw(HN, 'z', 0.04, -0.5, 'head'), bird: sw(BD, 'z', 0.2, 0.6, 'horn', 2), el: sw(EL, 'x', 0.07), s1: sw(S1, 'x', 0.24, -0.4), s2: sw(S2, 'x', 0.26, -1.1), a1: sw(L1, 'z', 0.1, 0.3), a2: sw(L2, 'z', 0.1, -0.4), a3: sw(L3, 'z', 0.09, -1) };
  const cl = (piv, ax, amp, d = 0, up, o) => ({ piv, ax, amp, d, up, ...o });
  // atk: the whole beetle tips over and drives the flowering horn home, seeds snapping shut behind it; cast: chest out, every wing thrown wide
  const atk = { body: cl(A, 'z', 0.42), abd: cl(A, 'z', -0.2, 0.03, 'body'), head: cl(HD, 'z', 0.3, 0.02, 'body'), horn: cl(HN, 'z', 0.12, 0.04, 'head'), bird: cl(BD, 'z', -0.6, 0.06, 'horn'), el: cl(EL, 'x', 0.25, 0.02, 'body'), s1: cl(S1, 'x', 0.3, 0.01, 'body'), s2: cl(S2, 'x', 0.22, 0.04, 'body'), a1: cl(L1, 'z', 0.4, 0, 'body'), a2: cl(L2, 'z', 0.3, 0.03, 'body'), a3: cl(L3, 'z', 0.35, 0.05, 'body') };
  const cast = { body: cl(A, 'z', -0.16), abd: cl(A, 'z', 0.2, 0.03, 'body'), head: cl(HD, 'z', -0.2, 0.03, 'body'), horn: cl(HN, 'z', -0.08, 0.05, 'head'), bird: cl(BD, 'z', -0.4, 0.05, 'horn'), el: cl(EL, 'x', -0.16, 0.02, 'body'), s1: cl(S1, 'x', -0.42, 0, 'body', { wind: 0.9 }), s2: cl(S2, 'x', -0.5, 0.03, 'body', { wind: 0.9 }), a1: cl(L1, 'z', -0.5, 0, 'body'), a2: cl(L2, 'z', -0.4, 0.02, 'body'), a3: cl(L3, 'z', 0.3, 0.04, 'body') };
  globalThis.MODEL = { pad: 4, yaw: 0.78, pitch: 0.14, span: 101, cy: 91, cx: 11, anim, atk, cast, parts: P };
})();
