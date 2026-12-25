// rock_4x 擎星岩猿 — a stone-shouldered titan that leans on one great fist and lifts a caught star in the other. V-shaped body: small
// scowling head low between two boulders of shoulders, stone gauntlets, short legs; a crest of five cyan crystals along the spine.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const FUR = '#7b4b33', DARK = '#4a2c22', STONE = '#aaa39b', FACE = '#e8c79d', CYAN = '#4fe3f7', PALE = '#c9f8ff', STAR = '#ffd84a', INK = '#1d1420';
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
  // body
  E('torso', [16, 46, 0], [18, 19, 20], FUR, 1); E('torso', [7, 74, 0], [22, 22, 27], FUR, 9); D('torso', [-15, 66, 0], [12, 19, 17], FACE, { rot: [0, 0, -0.25] });
  // shoulders: two boulders
  E('torso', [6, 90, 27], [16.5, 13.5, 14], STONE, 0.5, { m: 1, rot: [0.25, 0, 0.15] });
  // head, low and forward
  E('head', [-19, 92, 0], [14, 13, 13], DARK, 1); E('head', [-27, 88, 0], [9, 10, 10.6], FACE, 0.6); E('head', [-32, 82, 0], [9, 7, 9.4], FACE, 2); tube('head', [[-40.5, 80, -5, 0.9], [-41.4, 81.4, 0, 0.9], [-39.5, 80, 6, 0.9], [-34, 78.4, 9.4, 0.9]], INK, { paint: 1 });
  E('head', [-29, 98, 0], [7.4, 4.6, 14], STONE, 0.5, { rot: [0, 0, 0.35] }); E('head', [-34, 92.6, 7], [3.6, 3.2, 3.8], '#ffffff', 0.3, { m: 1 }); D('head', [-37, 92.4, 7.8], [2.6, 2.6, 2.6], STAR, { m: 1 }); D('head', [-37.8, 92.4, 8.2], [2.4, 2.1, 1.2], INK, { m: 1 });
  C('head', [-38.6, 79, 5.6], [-39.4, 84, 6.2], 1.7, 0.4, '#ffffff', 0.3, { m: 1 });
  // crystal crest
  const cry = (o, d, l, r, c) => { const u = nor(d), q = (t) => o.map((v, i) => v + u[i] * t); C('torso', q(0), q(l * 0.68), r * 0.82, r, c, 0.4); C('torso', q(l * 0.68), q(l + r * 0.7), r, 0.4, c, 0.1); };
  cry([0, 104, 0], [-0.32, 1, 0], 24, 5, PALE); cry([12, 100, 0], [0.12, 1, 0], 32, 6.4, CYAN); cry([22, 90, 0], [0.62, 1, 0], 26, 5.6, PALE); cry([28, 76, 0], [1, 0.72, 0], 21, 5, CYAN); cry([31, 62, 0], [1, 0.25, 0], 15, 4.2, PALE);
  // near arm lifts the star
  tube('an', run([[6, 84, 34, 10.5], [20, 76, 44, 10], [30, 82, 50, 10]], 4), FUR, { k0: 0.4 }); C('fn', [30, 82, 50], [27, 104, 50], 12.4, 13.6, STONE, 0.3); E('fn', [26.5, 117, 50], [11.5, 8.6, 11.5], DARK, 0.6);
  for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i * 1.25664, R = [0.814, 0, 0.581], c = [26, 136, 50]; C('fn', c, [c[0] + R[0] * Math.cos(a) * 15.5, c[1] + Math.sin(a) * 15.5, c[2] + R[2] * Math.cos(a) * 15.5], 7.6, 1.6, STAR, 1.2); }
  // far arm planted on its fist
  tube('af', run([[4, 84, -33, 10.5], [-8, 68, -43, 9.5], [-14, 54, -45, 9.5]], 4), FUR, { k0: 0.4 }); C('ff', [-14, 54, -45], [-22, 24, -45], 12, 14, STONE, 0.3); E('ff', [-25, 10, -45], [14, 10.4, 12], DARK, 0.8);
  // legs
  for (const [x, z, s] of [[5, 16, 1], [-4, -16, -1]]) { tube(null, run([[15 + x, 40, z, 14.5], [8 + x, 26, z + s * 3, 13], [10 + x, 12, z + s * 4, 10.5]], 4), FUR, { k0: 4 }); E(null, [3 + x, 6, z + s * 5], [15, 6.2, 10], DARK, 1); for (const q of [-6, 0, 6]) E(null, [-10 + x, 4.4, z + s * 5 + q], [3.6, 3.4, 3], FACE, 0.5); }
  const O = [15, 44, 0], HD = [-10, 94, 0], AN = [6, 86, 30], FN = [30, 82, 50], AF = [4, 86, -30], FF = [-14, 54, -45];
  const anim = { torso: { piv: O, ax: 'z', amp: 0.018 }, head: { piv: HD, ax: 'z', amp: 0.06, ph: -0.8, up: 'torso' }, an: { piv: AN, ax: 'z', amp: 0.04, ph: 0.4, up: 'torso' }, fn: { piv: FN, ax: 'z', amp: 0.09, ph: -0.4, up: 'an' }, af: { piv: AF, ax: 'z', amp: 0 }, ff: { piv: FF, ax: 'z', amp: 0, up: 'af' } };
  // atk: hammers the ground with the free fist; cast: throws the star arm forward overhead
  const atk = { torso: { piv: O, ax: 'z', amp: 0.24 }, head: { piv: HD, ax: 'z', amp: -0.1, d: 0.04, up: 'torso' }, af: { piv: AF, ax: 'z', amp: -0.6, wind: 1, up: 'torso' }, ff: { piv: FF, ax: 'z', amp: -0.3, wind: 2, d: 0.04, up: 'af' }, an: { piv: AN, ax: 'z', amp: -0.2, up: 'torso' }, fn: { piv: FN, ax: 'z', amp: -0.2, d: 0.05, up: 'an' } };
  const cast = { torso: { piv: O, ax: 'z', amp: -0.1 }, head: { piv: HD, ax: 'z', amp: -0.2, d: 0.03, up: 'torso' }, af: { piv: AF, ax: 'z', amp: -0.5, up: 'torso' }, ff: { piv: FF, ax: 'z', amp: -0.6, d: 0.03, up: 'af' }, an: { piv: AN, ax: 'z', amp: 0.25, d: 0.02, up: 'torso' }, fn: { piv: FN, ax: 'z', amp: 0.5, wind: 0.6, d: 0.05, up: 'an' } };
  globalThis.MODEL = { pad: 21, yaw: 0.62, pitch: 0.14, span: 76, cy: 68, cx: -1, anim, atk, cast, parts: P };
})();
