// plain_1c 云鬃跃王 — the leaping king at rest between two bounds: deep chest over a narrow waist, one coiled hind leg ahead of the
// other, two long swept horns, and a mane of cloud that rolls from the throat down to the shoulders. The tail carries its own cloud.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#d3a567', BROWN = '#7a4a2a', CLOUD = '#f7fbff', CREAM = '#fff1d8', PINK = '#f4bf98', GOLD = '#ff9d1e', INK = '#1a1a3c';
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
  const Q = [[-20, 108, 0, 7.4], [-10, 96, 0, 9.4], [-2, 80, 0, 14.6], [8, 63, 0, 13], [22, 47, 0, 15]];
  tube((t) => (t < 0.35 ? 'neck' : t < 0.8 ? 'torso' : 'hip'), run(Q, 10), MAIN);
  tube('torso', run(Q.map((p) => [p[0] - p[3] * 0.95, p[1] - p[3] * 0.35, 0, p[3] * 0.72]), 5, 0.3, 0.92), CREAM, { paint: 1 });
  // hind legs: thigh, shin, one long white foot; near leg forward, far leg back
  for (const [x, z, s] of [[7, 13, 1], [-9, -12, -1]]) {
    E('hip', [16 + x, 43, z], [18, 13.5, 8.6], MAIN, 2, { rot: [0, 0, 0.5] });
    tube(null, run([[4 + x, 33, z + s, 9], [10 + x, 23, z + s * 2, 6.4], [21 + x, 11, z + s * 2, 4.4]], 3), MAIN, { k0: 2 });
    tube(null, run([[21 + x, 8, z + s * 2, 4.8], [6 + x, 4.6, z + s * 2, 4.8], [-14 + x, 4, z + s * 2, 4.2]], 2), CLOUD, { k0: 0.8 }); }
  // tail and its cloud
  tube('tail', run([[32, 40, 0, 7.6], [48, 25, 0, 5.4], [66, 20, -2, 4], [80, 30, -4, 3.4]], 6), MAIN, { k0: 3 }); D('tail', [77, 27, -4], [3, 8, 8], BROWN, { rot: [0, 0, 0.7] });
  E('tail', [85, 41, -4], [11, 11, 10], CLOUD, 0.4); E('tail', [94, 52, -4], [8, 8, 8], CLOUD, 1.2); E('tail', [82, 55, -4], [8.5, 8.5, 8], CLOUD, 1.2);
  // head
  E('head', [-26, 113, 0], [12.4, 9, 9], MAIN, 3); C('head', [-32, 110.6, 0], [-46, 105.6, 0], 6, 3.6, MAIN, 4); D('head', [-41, 101, 0], [13, 4.4, 9], CREAM, { rot: [0, 0, 0.3] }); E('head', [-49, 107.4, 0], [2.6, 2.4, 3], INK, 0.4);
  eye('head', [-32, 115.4, 7], 4.4, GOLD, { a: 0.2 }); C('head', [-40, 117.6, 5.6], [-25, 121.4, 8], 0.9, 1.9, BROWN, 0.4, { m: 1 });
  tube('ear', run([[-18, 118, 6, 2.6], [-6, 123, 12, 5], [10, 125, 17, 0.6]], 4), MAIN, { m: 1, k0: 1 }); tube('ear', run([[-13, 119, 10.5, 1.4], [-5, 122, 15.6, 2.6], [5, 124, 19, 0.5]], 2), PINK, { m: 1, paint: 1 });
  tube('head', run([[-25, 120, 4, 3.4], [-20, 134, 5.6, 2.9], [-4, 143, 7.4, 2.2], [16, 142, 9, 0.4]], 5), BROWN, { m: 1, k0: 0.6 });
  // the mane: seven even puffs, big at the throat, smaller down the back
  for (const [x, y, z, r, m] of [[-15, 88, 0, 11.5], [-10, 95, 11, 10, 1], [2, 91, 13.5, 11, 1], [13, 84, 9, 10, 1], [4, 104, 0, 9], [15, 94, 0, 10], [22, 78, 0, 8]]) E('mane', [x, y, z], r, CLOUD, 0.35, m ? { m: 1 } : {});
  // arms
  tube('arm', run([[-10, 73, 13, 5.6], [-11, 60, 17, 4.6], [-22, 55, 18, 4], [-32, 60, 17, 3.8]], 4), MAIN, { m: 1, k0: 1 }); E('arm', [-35, 62, 17], [5.6, 4.6, 4.8], CLOUD, 0.6, { m: 1 });
  const HIP = [20, 46, 0], NK = [-4, 86, 0], HD = [-18, 106, 0], T = [32, 40, 0], A = [-10, 73, 13], ER = [-18, 118, 6];
  const anim = { torso: { piv: HIP, ax: 'z', amp: 0.02 }, neck: { piv: NK, ax: 'z', amp: 0.03, ph: -0.5, up: 'torso' }, mane: { piv: NK, ax: 'z', amp: 0.035, ph: -1.1, up: 'torso' }, head: { piv: HD, ax: 'z', amp: 0.05, ph: -0.8, up: 'neck' }, ear: { piv: ER, ax: 'z', amp: 0.14, ph: -1.4, up: 'head' }, arm: { piv: A, ax: 'z', amp: 0.08, ph: -0.4, up: 'torso' }, tail: { piv: T, ax: 'z', amp: 0.1, ph: -0.8 }, hip: { piv: HIP, ax: 'z', amp: 0 } };
  const atk = { torso: { piv: HIP, ax: 'z', amp: 0.3 }, neck: { piv: NK, ax: 'z', amp: 0.3, d: 0.02, up: 'torso' }, mane: { piv: NK, ax: 'z', amp: 0.15, d: 0.05, up: 'torso' }, head: { piv: HD, ax: 'z', amp: 0.35, d: 0.03, up: 'neck' }, ear: { piv: ER, ax: 'z', amp: -0.35, d: 0.06, up: 'head' }, arm: { piv: A, ax: 'z', amp: -0.9, wind: 0.6, d: 0.02, up: 'torso' }, tail: { piv: T, ax: 'z', amp: 0.45, d: 0.05 } };
  const cast = { torso: { piv: HIP, ax: 'z', amp: -0.14 }, neck: { piv: NK, ax: 'z', amp: -0.12, up: 'torso' }, mane: { piv: NK, ax: 'z', amp: -0.1, d: 0.04, up: 'torso' }, head: { piv: HD, ax: 'z', amp: -0.22, d: 0.04, up: 'neck' }, ear: { piv: ER, ax: 'x', amp: 0.4, d: 0.04, up: 'head' }, arm: { piv: A, ax: 'z', amp: -0.8, d: 0.02, up: 'torso' }, tail: { piv: T, ax: 'z', amp: 0.55, d: 0.05 } };
  globalThis.MODEL = { pad: 10, yaw: 0.62, pitch: 0.14, span: 72, cy: 66, cx: 18, anim, atk, cast, parts: P };
})();
