// rock_1c 琥角磐王 — the ibex grown into a mountain: enormous sloping shoulders under a mantle of three slate slabs, a low heavy
// head between two full spirals of banded amber, one forehoof raised to stamp. Slate hooves and beard, amber chevron on the flank.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#a85a26', DARK = '#6d3417', SLATE = '#5a648c', AMBER = '#ffb326', BAND = '#c9781a', CREAM = '#f6e6c6', INK = '#1a1530';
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
  const Q = [[-37, 90, 0, 10], [-26, 86, 0, 14.5], [-8, 78, 0, 21.5], [14, 68, 0, 19], [32, 61, 0, 15.5], [44, 58, 0, 13.5]];
  tube((t) => (t < 0.25 ? 'neck' : 'torso'), run(Q, 9), MAIN);
  D('torso', [-23, 66, 0], [10, 15, 13], CREAM, { rot: [0, 0, 0.35] });
  // head
  E('head', [-45, 91, 0], [12, 10.5, 10.5], MAIN, 3); C('head', [-51, 87, 0], [-66, 75, 0], 8, 5.6, MAIN, 4); D('head', [-68, 71, 0], [9, 6.4, 9], CREAM, { rot: [0, 0, 0.6] }); D('head', [-71, 77, 3.6], [1.6, 1.4, 2], INK, { m: 1 });
  tube('beard', run([[-57, 74, 0, 4.4], [-55, 62, 0, 4], [-50, 50, 0, 0.5]], 3), SLATE, { k0: 0.6 });
  eye('head', [-52.5, 91, 8.2], 4.2, AMBER, { a: 0.5 }); C('head', [-61, 90, 6], [-44, 98, 9.6], 1.2, 2.8, DARK, 0.4, { m: 1 });
  // horns: one even spiral each side, bands painted square to the line
  const H = [[-42, 100, 6, 9.4], [-30, 115, 13, 9.4], [-10, 119, 21, 8.8], [7, 106, 28, 8], [8, 87, 32, 7], [-6, 76, 35, 5.8], [-21, 80, 37, 4.4], [-25, 92, 38, 0.8]];
  tube('head', run(H, 22), AMBER, { k0: 0.4 }); tube('head', run(H.map(([x, y, z, r]) => [x, y, -z, r]), 11), AMBER, { k0: 0.4 });
  for (const t of [0.2, 0.38, 0.56]) { const p = at(H, t), a = at(H, t - 0.02), b = at(H, t + 0.02); D('head', p.slice(0, 3), [1.3, p[3] + 1.5, p[3] + 1.5], BAND, { rot: face(b.map((v, i) => v - a[i]).slice(0, 3), [0, 0, 1]), m: 1 }); }
  // slate mantle: three overlapping slabs, each a clean blade
  for (const [x, y, w, h, a] of [[-6, 100, 17, 9, 0.12], [13, 90, 15, 7.6, -0.42], [30, 78, 12.5, 6, -0.45]]) E('torso', [x, y, 0], [w, h, w * 0.86], SLATE, 0.5, { rot: [0, 0, a] });
  // legs
  const leg = (g, q, x, z, y0 = 0) => { const S = run(q, 4); tube(g, S.slice(0, 4), MAIN, { k0: 4 }); C(g, S[3].slice(0, 3), S[4].slice(0, 3), S[3][3] + 1, S[4][3] + 0.4, SLATE, 0.4); C(g, [x, y0 + 5, z], [x - 3, y0 + 2.6, z], 6.2, 5, SLATE, 0.8); };
  leg('fn', [[-14, 66, 13, 12], [-15, 42, 15, 8], [-14, 24, 15, 6], [-15, 7, 15, 5.4]], -16, 15);
  tube('ff', run([[-18, 66, -13, 11], [-34, 50, -14, 7.4], [-33, 36, -14, 5.8]], 3), MAIN, { k0: 4 }); C('ff', [-33, 36, -14], [-27, 22, -14], 6.8, 5.4, SLATE, 0.4); C('ff', [-27, 21, -14], [-30, 17, -14], 6.2, 5.2, SLATE, 0.8);
  for (const [x, z] of [[5, 11], [-9, -11]]) { E('hind', [38 + x * 0.6, 50, z], [13.5, 18, 9], MAIN, 3, { rot: [0, 0, -0.2] }); leg('hind', [[35 + x, 38, z + 1, 9.5], [40 + x, 28, z + 1, 6.6], [46 + x, 19, z + 1, 5.4], [43 + x, 7, z + 1, 5]], 42 + x, z + 1); }
  tube('tail', run([[56, 64, 0, 4.6], [65, 58, 0, 4.4], [70, 46, 0, 0.6]], 3), DARK, { k0: 1.5 });
  C('torso', [5, 63, 20.5], [13, 55, 16], 2.8, 2.8, AMBER, 0, { paint: 1 }); C('torso', [13, 55, 16], [22, 61, 16.5], 2.8, 2.8, AMBER, 0, { paint: 1 });
  const O = [36, 56, 0], NK = [-22, 84, 0], HD = [-37, 92, 0], FF = [-18, 66, -13], FN = [-14, 66, 13], T = [56, 64, 0], BR = [-57, 74, 0];
  const anim = { torso: { piv: O, ax: 'z', amp: 0 }, neck: { piv: NK, ax: 'z', amp: 0.03 }, head: { piv: HD, ax: 'z', amp: 0.05, ph: -0.6, up: 'neck' }, beard: { piv: BR, ax: 'z', amp: 0.18, ph: -1.4, up: 'head' }, ff: { piv: FF, ax: 'z', amp: 0.1, ph: 0.6 }, fn: { piv: FN, ax: 'z', amp: 0 }, hind: { piv: O, ax: 'z', amp: 0 }, tail: { piv: T, ax: 'x', amp: 0.3 } };
  // atk: rears and drives the horns down; cast: stands tall, stamps, horns thrown back
  const atk = { torso: { piv: O, ax: 'z', amp: 0.16, wind: 1.3 }, neck: { piv: NK, ax: 'z', amp: 0.18, d: 0.03, up: 'torso' }, head: { piv: HD, ax: 'z', amp: 0.26, d: 0.04, up: 'neck' }, beard: { piv: BR, ax: 'z', amp: -0.8, d: 0.07, up: 'head' }, ff: { piv: FF, ax: 'z', amp: -0.5, wind: 0.6, up: 'torso' }, fn: { piv: FN, ax: 'z', amp: -0.25, up: 'torso' }, tail: { piv: T, ax: 'z', amp: 0.6, d: 0.05 } };
  const cast = { torso: { piv: O, ax: 'z', amp: -0.3 }, neck: { piv: NK, ax: 'z', amp: -0.1, d: 0.02, up: 'torso' }, head: { piv: HD, ax: 'z', amp: -0.2, d: 0.04, up: 'neck' }, beard: { piv: BR, ax: 'z', amp: 0.4, d: 0.07, up: 'head' }, ff: { piv: FF, ax: 'z', amp: -0.35, up: 'torso' }, fn: { piv: FN, ax: 'z', amp: -0.7, up: 'torso' }, tail: { piv: T, ax: 'z', amp: 0.5, d: 0.05 } };
  globalThis.MODEL = { pad: 8, yaw: 0.62, pitch: 0.14, span: 72, cy: 62, cx: -2, anim, atk, cast, parts: P };
})();
