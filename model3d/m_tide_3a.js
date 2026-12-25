// tide_3a 雾灯鳐 — a young violet ray banking through the air: one smooth kite of a body, wing tips swept back, two short brow lobes,
// a glowing lamp hanging on a stalk from the chin and a whip tail ending in a teal leaf.
// Units: forward is -x, y up, z towards the viewer. The whole ray is rolled about the x axis so that its back shows.
(function () {
  const MAIN = '#6a45dc', DARK = '#4a2aa8', TEAL = '#4df0cf', GLOW = '#eafff4', INK = '#120f36';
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
  const R0 = 0.88, cs = Math.cos(R0), sn = Math.sin(R0), CY = 58, L = (f, s, u, r) => { const p = [-f, CY - s * sn + u * cs, s * cs + u * sn]; if (r != null) p.push(r); return p; }, V = (f, s, u) => [-f, -s * sn + u * cs, s * cs + u * sn], N = V(0, 0, 1);
  E('body', L(0, 0, 0), [19, 6.4, 13.5], MAIN, 1, { rot: [R0, 0, 0] });
  for (const s of [1, -1]) { const g = s > 0 ? 'wn' : 'wf';
    B(g, L(13, 0, 0), L(-10, 30 * s, 0), 13.5, 2.8, N, MAIN, 7);
    B(g, L(4, 14 * s, 0), L(-19, 40 * s, 1), 9, 2.4, N, MAIN, 6); B(g, L(-6, 25 * s, 0), L(-32, 50 * s, 2), 4.8, 2, N, MAIN, 5);
    D(g, L(-3, 21 * s, 2.5), [4.6, 3.3, 3.3], TEAL); D(g, L(-10, 30.5 * s, 2.3), [2.8, 2.2, 2.6], TEAL);
    tube('body', run([L(15, 5.5 * s, 0, 4), L(22, 7 * s, 0, 3), L(27, 6 * s, -1, 1.8)], 3), MAIN, { k0: 3 });
    const c = L(11.5, 8.2 * s, 4.6); E('body', c, [4.7, 4.7, 4.7], GLOW, 0.4); D('body', [c[0] - 2.2, c[1] + 0.8, c[2] + 3.2], [3.4, 3.6, 3], TEAL); D('body', [c[0] - 2.7, c[1] + 0.9, c[2] + 4.2], [1.4, 2.6, 2.6], INK); C('body', L(17, 6.5 * s, 7), L(5.5, 10.5 * s, 8.4), 1, 2.5, DARK, 0.4); }
  // lamp under the chin
  tube('lamp', run([L(17, 0, -3, 2.2), [-27, 47, -6, 1.9], [-32, 36, -7, 1.7], [-31, 28, -7, 1.6]], 6), DARK, { k0: 0.5 }); E('lamp', [-31, 21, -7], 7, TEAL, 0.4); D('lamp', [-34, 22, -2.5], [4, 4.2, 4], GLOW);
  // tail
  tube((t) => (t < 0.5 ? 'tail' : 'tip'), run([L(-14, 0, 0, 4.6), [28, 60, 0, 2.8], [44, 68, 0, 2], [58, 80, -1, 1.6]], 9), MAIN, { k0: 3 });
  tube('tip', run([[57, 79, -1, 1.6], [66, 89, -1, 4.6], [70, 104, -1, 0.4]], 5), TEAL, { k0: 0.6 });
  const O = [0, CY, 0], Lp = [-17, 56, -2], T1 = [15, 58, 0], T2 = at([L(-14, 0, 0, 4.6), [28, 60, 0, 2.8], [44, 68, 0, 2], [58, 80, -1, 1.6]], 0.5).slice(0, 3);
  const anim = { body: { piv: O, ax: 'x', amp: 0.03 }, wn: { piv: O, ax: 'x', amp: 0.24, up: 'body' }, wf: { piv: O, ax: 'x', amp: -0.24, up: 'body' }, lamp: { piv: Lp, ax: 'z', amp: 0.16, ph: -0.8, up: 'body' }, tail: { piv: T1, ax: 'z', amp: 0.12, ph: -0.8, up: 'body' }, tip: { piv: T2, ax: 'z', amp: 0.2, ph: -1.7, up: 'tail' } };
  // atk: folds its wings and whips the tail over; cast: wings wide, lamp swung up in front
  const atk = { body: { piv: O, ax: 'z', amp: 0.3 }, wn: { piv: O, ax: 'x', amp: -0.6, up: 'body' }, wf: { piv: O, ax: 'x', amp: 0.6, up: 'body' }, lamp: { piv: Lp, ax: 'z', amp: 0.6, d: 0.05, up: 'body' }, tail: { piv: T1, ax: 'z', amp: 0.75, d: 0.02, up: 'body' }, tip: { piv: T2, ax: 'z', amp: 0.5, d: 0.06, up: 'tail' } };
  const cast = { body: { piv: O, ax: 'z', amp: -0.22 }, wn: { piv: O, ax: 'x', amp: 0.35, up: 'body' }, wf: { piv: O, ax: 'x', amp: -0.35, up: 'body' }, lamp: { piv: Lp, ax: 'z', amp: -0.95, d: 0.04, up: 'body' }, tail: { piv: T1, ax: 'z', amp: -0.2, up: 'body' }, tip: { piv: T2, ax: 'z', amp: -0.4, d: 0.05, up: 'tail' } };
  globalThis.MODEL = { pad: 14, yaw: 0.62, pitch: 0.14, span: 64, cx: 2, cy: 56, anim, atk, cast, parts: P };
})();
