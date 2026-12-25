// rock_3a 滚鳞团 — a young pangolin rolled into a wheel: nine broad sandstone plates overlap round the rim like the teeth of a wheel,
// the pointed face looks out at the front between two digging claws, and the tail with its turquoise tip is tucked round the side.
// Units: forward is -x, y up (feet at 0), z towards the viewer.
(function () {
  const HIDE = '#7a432b', SAND = '#e2b06c', SAND2 = '#c98f4e', TEAL = '#3fe0d0', CREAM = '#fff0d6', INK = '#1b1326';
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
  const O = [4, 33, 0], PI = Math.PI;
  E('ball', O, [25, 25, 21], HIDE, 0.5);
  // plates, back to front, so that each front plate lies over the next one behind it
  for (let i = 8; i >= 0; i--) { const a = (134 - i * 25) * PI / 180, r = 21.5, w = [14, 18.5, 22][i] || 23.5, t = [Math.sin(a), -Math.cos(a), 0]; E('ball', [O[0] + r * Math.cos(a) + t[0] * 1, O[1] + r * Math.sin(a) + t[1] * 1, 0], [i ? 13.5 : 12, i ? 7.4 : 6.4, w], i % 2 ? SAND2 : SAND, 0.1, { rot: [0, 0, a - PI / 2 + 0.3] }); }
  // side of the wheel: the soft flank, one spiral line
  E('ball', [4, 32, 15], [15.5, 15.5, 8], HIDE, 0.4);
  // head
  E('head', [-18, 24, 3], [13, 10, 10.5], HIDE, 2); C('head', [-24, 21, 3], [-46, 9.5, 5], 6.6, 2.2, HIDE, 4); E('head', [-17, 31.5, 3], [11.5, 6, 10.4], SAND2, 0.15, { rot: [0, 0, 0.62] }); E('head', [-47.5, 9.4, 5], [2.3, 2, 2.3], INK, 0.4); C('head', [-30, 13.5, 4], [-46, 5.6, 5], 4, 1.6, CREAM, 0, { paint: 1 });
  E('head', [-25, 24.4, 11.4], [4.6, 4.2, 3], '#ffffff', 0.3); D('head', [-26, 24.4, 13.6], [3, 3.4, 2.6], TEAL); D('head', [-26.4, 24.4, 14.4], [1.2, 2.8, 2.4], INK); E('head', [-27, 24, -5.6], [4.2, 4, 3], '#ffffff', 0.3); D('head', [-30, 24, -6.6], [2.6, 3, 2.6], TEAL);
  // arms and claws
  for (const [z, x] of [[17, -9], [-13, -12]]) { tube('arm', run([[x + 5, 19, z - 2, 6.6], [x - 1, 10, z + 2, 5.4], [x - 9, 5, z + 3, 4.6]], 3), HIDE, { k0: 1 }); for (const q of [-3.4, 0, 3.4]) C('arm', [x - 10, 4, z + 3 + q], [x - 21, 1.4, z + 3 + q * 1.5], 2.2, 0.4, CREAM, 0.4); }
  E('ball', [14, 5, 15], [10, 4.6, 6], HIDE, 1); E('ball', [10, 5, -14], [10, 4.6, 6], HIDE, 1);
  // tail, tucked round the near side
  tube('tail', run([[30, 26, 8, 8.6], [27, 13, 19, 7.6], [15, 10, 26, 6.4], [2, 14, 28, 4.8], [-6, 23, 27, 3]], 18), SAND, { k0: 0.4, k: 1.6 }); tube('tail', run([[-6, 23, 27, 3.8], [-9, 29, 26, 3.6], [-8, 37, 25, 0.5]], 7), TEAL, { k0: 0.4 });
  const H = [-10, 26, 0], T = [28, 20, 12], A = [-6, 18, 0];
  const anim = { ball: { piv: [4, 8, 0], ax: 'z', amp: 0.025 }, head: { piv: H, ax: 'z', amp: 0.08, ph: -0.8, up: 'ball' }, tail: { piv: T, ax: 'z', amp: 0.09, ph: -1.6, up: 'ball' }, arm: { piv: A, ax: 'z', amp: 0 } };
  // atk: rocks back on its shell, then the whole wheel tips forward behind the claws; cast: opens up, face and tail lifted
  const atk = { ball: { piv: [-8, 6, 0], ax: 'z', amp: 0.42, wind: 1 }, head: { piv: H, ax: 'z', amp: -0.42, wind: 1.2, d: 0.03, up: 'ball' }, tail: { piv: T, ax: 'z', amp: -0.7, d: 0.05, up: 'ball' }, arm: { piv: A, ax: 'z', amp: -0.5, wind: 0.8, d: 0.02 } };
  const cast = { ball: { piv: [4, 8, 0], ax: 'z', amp: -0.2 }, head: { piv: H, ax: 'z', amp: -0.45, d: 0.03, up: 'ball' }, tail: { piv: T, ax: 'z', amp: -0.6, d: 0.05, up: 'ball' }, arm: { piv: A, ax: 'z', amp: -0.6, d: 0.03, up: 'ball' } };
  globalThis.MODEL = { pad: 2, yaw: 0.62, pitch: 0.14, span: 70, cy: 56, cx: 2, lineDepth: 2.6, anim, atk, cast, parts: P };
})();
