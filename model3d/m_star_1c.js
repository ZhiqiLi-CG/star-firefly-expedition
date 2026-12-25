// star_1c 银汉龙 — the crested runner has become a star drake that wears the night sky: it stands tall on two running legs and opens a
// cape of eight sky-blue wing vanes sown with gold stars, under a crown of five cream plumes; the tail ends in a cream spear.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#8c2f97', DARK = '#5e1f70', CREAM = '#ffeeb8', GOLD = '#ffc53a', SKY = '#4a55d6', NIGHT = '#2c2f94', PALE = '#ecd9f4', INK = '#170f33';
  // --- modelling kit: smooth tubes (Catmull-Rom, fine steps, almost no blend between steps so joints never swell), blades, decals ---
  const P = [], nor = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, X3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const face = (d, n) => { const u = nor(d), v = nor(X3(n, u)), w = X3(u, v); return [Math.atan2(v[2], w[2]), -Math.asin(u[2]), Math.atan2(u[1], u[0])]; };
  const at = (Q, t) => { const f = Math.min(0.99999, Math.max(0, t)) * (Q.length - 1), i = Math.floor(f), u = f - i, q = (j) => Q[Math.max(0, Math.min(Q.length - 1, j))], a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); return b.map((_, n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u * u + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * u * u * u)); };
  // resample a curve so that steps are short where it bends or swells and long where it runs straight; keeps the curve parameter in [4]
  const fit = (f, n, t0 = 0, t1 = 1) => { const M = 160, R = Array.from({ length: M + 1 }, (_, i) => f(t0 + (t1 - t0) * i / M)), W = [0]; const dv = (i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(M, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L, (b[3] - a[3]) / L]; };
    let len = 0; for (let i = 1; i <= M; i++) len += Math.hypot(...[0, 1, 2].map((k) => R[i][k] - R[i - 1][k])); for (let i = 1; i <= M; i++) { const a = dv(i - 1), b = dv(i), l = Math.hypot(...[0, 1, 2].map((k) => R[i][k] - R[i - 1][k])); W.push(W[i - 1] + Math.sqrt((Math.hypot(...a.map((v, k) => v - b[k])) + 0.4 * l / len) * l / len)); }
    let j = 0; return Array.from({ length: n + 1 }, (_, i) => { const w = W[M] * i / n; while (j < M - 1 && W[j + 1] < w) j++; const u = Math.min(1, (w - W[j]) / (W[j + 1] - W[j] || 1)), t = t0 + (t1 - t0) * (j + u) / M; return [...f(t).slice(0, 4), t]; }); };
  const run = (Q, n, t0 = 0, t1 = 1) => fit((t) => at(Q, t), n, t0, t1);
  // a line that runs beside a spine Q: off(u, r) sideways in the picture plane, rad(u, r) its thickness
  const beside = (Q, t0, t1, n, off, rad) => fit((t) => { const u = Math.min(0.99999, Math.max(0, (t - t0) / (t1 - t0))), p = at(Q, t), a = at(Q, t - 0.02), b = at(Q, t + 0.02), L = Math.hypot(b[0] - a[0], b[1] - a[1]), s = off(u, p[3]); return [p[0] - (b[1] - a[1]) / L * s, p[1] + (b[0] - a[0]) / L * s, p[2], rad(u, p[3])]; }, n, t0, t1);
  const tube = (g, S, col, o = {}) => { for (let i = 0; i + 1 < S.length; i++) { const a = S[i], b = S[i + 1], L = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), ra = Math.max(0.25, a[3]); let rb = Math.max(0.25, b[3]); if (Math.abs(ra - rb) > 0.9 * L) rb = ra + Math.sign(rb - ra) * 0.9 * L; const { k0, ...r } = o; P.push({ g: typeof g === 'function' ? g(a.length > 4 ? (a[4] + b[4]) / 2 : (i + 0.5) / (S.length - 1)) : g, a: a.slice(0, 3), b: b.slice(0, 3), ra, rb, col, k: i ? 0.25 : (k0 == null ? 0.6 : k0), ...r }); } };
  const C = (g, a, b, ra, rb, col, k = 0.6, o) => P.push({ g, a, b, ra, rb, col, k, ...o }), E = (g, c, r, col, k = 0.6, o) => P.push({ g, c, r: typeof r === 'number' ? [r, r, r] : r, col, k, ...o }), D = (g, c, r, col, o) => E(g, c, r, col, 0, { paint: 1, ...o });
  const B = (g, a, b, w, th, n, col, k = 0.4, o) => { const d = b.map((v, i) => v - a[i]); P.push({ g, c: a.map((v, i) => (v + b[i]) / 2), r: [Math.hypot(...d) / 2, w, th], rot: face(d, n), col, k, ...o }); };
  const eye = (g, c, r, iris, o = {}) => { const m = o.m == null ? 1 : o.m, W = o.white || '#ffffff', a = o.a || 0; E(g, c, [r, r * 0.86, r * 0.6], W, 0.3, { m, rot: [0, 0.2, a] }); D(g, [c[0] - r * 0.2, c[1], c[2] + r * 0.42], [r * 0.62, r * 0.76, r * 0.6], iris, { m }); D(g, [c[0] - r * 0.28, c[1], c[2] + r * 0.6], [r * 0.24, r * 0.62, r * 0.6], INK, { m }); };
  const Q = [[-27, 108, 0, 6], [-15, 99, 0, 6.6], [-9, 85, 0, 9], [-2, 69, 0, 12], [8, 53, 0, 12.4], [24, 38, 0, 8.8], [44, 25, -3, 5.6], [64, 22, -8, 3.6], [80, 32, -14, 2.2]];
  const grp = (t) => (t < 0.24 ? 'neck' : t < 0.47 ? 'torso' : t < 0.7 ? 'body' : 'tail');
  tube(grp, run(Q, 16), MAIN);
  tube(grp, run(Q.map((p, i) => [p[0] - p[3] * (i < 4 ? 0.95 : 0.5), p[1] - p[3] * (i < 4 ? 0.35 : 0.8), 0, p[3] * 0.72]), 6, 0.03, 0.5), PALE, { paint: 1 });
  tube('tail', run([[78, 31, -13.6, 2.4], [84, 38, -15, 4.6], [92, 54, -18, 0.4]], 3), CREAM, { k0: 0.4 });
  // head: long, level, calm
  E('head', [-33, 111, 0], [11.5, 8, 8.4], MAIN, 3); C('head', [-39, 109.5, 0], [-57, 104, 0], 5.6, 3.2, MAIN, 4); C('jaw', [-38, 105, 0], [-53, 99.6, 0], 3.6, 2, PALE, 0.8);
  eye('head', [-39.5, 113, 6.4], 4, GOLD, { a: 0.25 }); C('head', [-47, 113.6, 5], [-32, 118.6, 7.4], 1, 2.2, DARK, 0.4, { m: 1 });
  // crown of five plumes, gold tips
  [[1.75, 24], [1.3, 31], [0.85, 33], [0.4, 29], [-0.02, 21]].forEach(([a, l], i) => { const o = [-28, 114, 0], p = (r, w) => [o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r, 0, w], S = [p(0, 2), p(l * 0.62, 3.8), p(l + 3, 0.4)]; tube('crest', S, CREAM, { k0: 0.4 }); D('crest', [o[0] + Math.cos(a) * (l + 3), o[1] + Math.sin(a) * (l + 3), 0], 7, GOLD); });
  // cape: four vanes a side, all lying in the picture plane so that they open like a fan
  const Rt = [0.814, 0, 0.581], F = nor([-0.575, 0.14, 0.806]);
  for (const s of [1, -1]) { const g = s > 0 ? 'wn' : 'wf', o = s > 0 ? [0, 80, 9] : [-6, 80, -10], A = s > 0 ? [[1.2, 50], [0.78, 58], [0.36, 54], [-0.06, 44]] : [[1.25, 46], [0.85, 52], [0.42, 48], [0, 38]];
    A.map(([a, l], i) => [a, l, i]).reverse().forEach(([a, l, i]) => { const d = [Rt[0] * Math.cos(a) * s, Math.sin(a), Rt[2] * Math.cos(a) * s], q = (r) => o.map((v, j) => v + d[j] * r - F[j] * (3 + i * 1.2)); B(g, q(2), q(l), 10.5, 1.8, F, i % 2 ? SKY : NIGHT, 0.2); const e = q(l); D(g, e, 6.5, GOLD); if (s > 0) D(g, q(l * 0.62), [2.4, 2.4, 6], GOLD); });
    const d = [Rt[0] * Math.cos(1.45) * s, Math.sin(1.45), Rt[2] * Math.cos(1.45) * s], e = (r, u) => o.map((v, j) => v + d[j] * r + Rt[j] * s * u).concat(); tube(g, run([[...e(0, 0), 5.6], [...e(16, 5), 4], [...e(32, 10), 3], [...e(47, 11), 0.6]], 2), MAIN, { k0: 2 }); }
  // running legs: near one forward, far one back
  for (const [x, z, s] of [[7, 10, 1], [-8, -10, -1]]) {
    E(null, [9 + x * 0.6, 44, z], [10.5, 14.5, 7.5], MAIN, 3, { rot: [0, 0, -0.45] });
    tube(null, run([[4 + x, 36, z + s, 7], [6 + x, 27, z + s * 2, 5], [14 + x, 18, z + s * 3, 3.6]], 3), MAIN, { k0: 2 }); C(null, [14 + x, 18, z + s * 3], [5 + x, 4.4, z + s * 3], 3.6, 3, DARK, 1);
    for (const q of [-4, 0, 4]) C(null, [4 + x, 3.4, z + s * 3 + q * 0.5], [-6 + x, 2, z + s * 3 + q], 3, 1.7, GOLD, 0.5); }
  // stars along the spine
  for (const t of [0.42, 0.52, 0.62, 0.72]) { const p = at(Q, t); D(grp(t), [p[0] + p[3] * 0.1, p[1] + p[3] * 0.35, p[2] + p[3] * 0.9], 2.2 - t, GOLD); }
  const HIP = [10, 48, 0], NK = [-9, 86, 0], HD = [-26, 107, 0], T = at(Q, 0.7).slice(0, 3), W = [0, 80, 9], WF = [-6, 80, -10], K = [-28, 114, 0], J = [-37, 106, 0];
  const anim = { body: { piv: HIP, ax: 'z', amp: 0 }, torso: { piv: HIP, ax: 'z', amp: 0.02 }, neck: { piv: NK, ax: 'z', amp: 0.05, ph: -0.5, up: 'torso' }, head: { piv: HD, ax: 'z', amp: 0.05, ph: -1, up: 'neck' }, jaw: { piv: J, ax: 'z', amp: 0.03, up: 'head' }, crest: { piv: K, ax: 'z', amp: 0.07, ph: -1.6, up: 'head' }, wn: { piv: W, ax: 'z', amp: 0.09, ph: 0.3, up: 'torso' }, wf: { piv: WF, ax: 'z', amp: -0.09, ph: 0.3, up: 'torso' }, tail: { piv: T, ax: 'z', amp: 0.14, ph: -0.8 } };
  const atk = { torso: { piv: HIP, ax: 'z', amp: 0.3 }, neck: { piv: NK, ax: 'z', amp: 0.3, d: 0.03, up: 'torso' }, head: { piv: HD, ax: 'z', amp: -0.35, d: 0.05, up: 'neck' }, jaw: { piv: J, ax: 'z', amp: 0.4, wind: 0, up: 'head' }, crest: { piv: K, ax: 'z', amp: -0.35, d: 0.06, up: 'head' }, wn: { piv: W, ax: 'z', amp: 0.55, d: 0.04, up: 'torso' }, wf: { piv: WF, ax: 'z', amp: 0.45, d: 0.02, up: 'torso' }, tail: { piv: T, ax: 'z', amp: 0.5, d: 0.05 } };
  const cast = { torso: { piv: HIP, ax: 'z', amp: -0.1 }, neck: { piv: NK, ax: 'z', amp: -0.15, up: 'torso' }, head: { piv: HD, ax: 'z', amp: -0.25, d: 0.04, up: 'neck' }, jaw: { piv: J, ax: 'z', amp: 0.5, wind: 0, up: 'head' }, crest: { piv: K, ax: 'z', amp: 0.3, d: 0.05, up: 'head' }, wn: { piv: W, ax: 'z', amp: 0.35, d: 0.03, up: 'torso' }, wf: { piv: WF, ax: 'z', amp: -0.35, d: 0.03, up: 'torso' }, tail: { piv: T, ax: 'z', amp: 0.4, d: 0.05 } };
  globalThis.MODEL = { pad: 11, yaw: 0.62, pitch: 0.14, span: 72, cy: 67, cx: 12, anim, atk, cast, parts: P };
})();
