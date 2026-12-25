// flame_2c 熔山巨蟹 — a crab that carries a live volcano: one clean cone with a glowing crater and three tongues of fire rising from
// a broad shell, two lava streams running down it, and two great pincers whose fingers are still red hot. Six arched legs.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const SHELL = '#5d5166', CONE = '#3a3145', BELLY = '#d8b9a0', LAVA = '#ff5a1f', HOT = '#ffc02e', LIGHT = '#fff0a8', INK = '#1a1128';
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
  E('body', [6, 33, 0], [37, 14, 33], SHELL, 1); D('body', [2, 20, 0], [36, 8.4, 40], BELLY);
  C('body', [13, 38, 0], [16, 82, 0], 27, 11.5, CONE, 5);
  // crater: rim, pool, fire
  const rim = (a) => [16.4 + 10.5 * Math.cos(a), 91, 10.5 * Math.sin(a)]; for (let i = 0; i < 10; i++) C('body', rim(i / 10 * 6.28319), rim((i + 1) / 10 * 6.28319), 3, 3, CONE, 0.4);
  E('body', [16.4, 91.5, 0], [9, 3.4, 9], HOT, 0.3);
  tube('f1', run([[17, 90, 0, 6], [15, 104, 0, 9], [21, 118, 0, 5.6], [16, 134, 0, 0.5]], 6), LAVA, { k0: 0.4 });
  tube('f1', run([[12, 99, 8, 1], [11, 106, 9, 4.4], [15, 119, 7, 0.6]], 4), HOT, { paint: 1 });
  tube('f2', run([[21, 91, 3, 5], [32, 101, 3, 5.6], [34, 116, 3, 0.5]], 4), LAVA, { k0: 0.4 }); tube('f3', run([[12, 91, 1, 4.6], [0, 100, 1, 5], [-3, 113, 1, 0.5]], 4), HOT, { k0: 0.4 });
  // lava streams on the side towards the viewer
  const on = (y, a, r) => { const R = 27 - 15.5 * (y - 38) / 44; return [13 + 3 * (y - 38) / 44 - Math.cos(a) * R, y, Math.sin(a) * R, r]; };
  tube('body', run([on(90, 0.75, 3), on(76, 0.6, 3), on(63, 0.8, 3.2), on(50, 0.62, 5)], 5), LAVA, { paint: 1 }); tube('body', run([on(90, 1.5, 2.4), on(78, 1.6, 2.6), on(66, 1.45, 4)], 3), LAVA, { paint: 1 });
  // face
  for (const s of [1, -1]) { tube('eye', run([[-26, 40, 8 * s, 4], [-31, 50, 9.5 * s, 3.4], [-32, 58, 10 * s, 3.4]], 2), SHELL, { k0: 2 }); const c = [-32.5, 63, 10 * s]; E('eye', c, 6.2, '#ffffff', 0.4); D('eye', [c[0] - 3.4, c[1], c[2] + (s > 0 ? 3.4 : 2.4)], 4, HOT); D('eye', [c[0] - 4.2, c[1], c[2] + (s > 0 ? 4.4 : 3)], [1.6, 3.6, 2.6], INK); C('eye', [-39.5, 67, c[2] - 4 * s], [-26.5, 71, c[2] + 5 * s], 2.4, 3.2, CONE, 0.5); }
  // legs
  for (const [x, dx, z] of [[-10, -9, 28], [12, 3, 31], [32, 16, 26]]) { C('body', [x, 32, z - 6], [x + dx * 0.7, 45, z + 13], 7, 6.4, SHELL, 0.8, { m: 1 }); C('body', [x + dx * 0.7, 45, z + 13], [x + dx * 1.7, 3, z + 24], 6.4, 1.4, SHELL, 0.5, { m: 1 }); C('body', [x + dx * 1.45, 13, z + 21.5], [x + dx * 1.75, 0, z + 25], 5, 3, LAVA, 0, { paint: 1, m: 1 }); }
  // pincers: arm, palm, two curved red-hot fingers
  const claw = (g, S0, W, up) => { tube(g, run([[...S0, 7], [(S0[0] + W[0]) / 2 - 2, (S0[1] + W[1]) / 2 - 5, (S0[2] + W[2]) / 2 + 3 * Math.sign(W[2]), 7], [...W, 7]], 3), SHELL, { k0: 1 }); const q = (x, y, r) => { const c = Math.cos(up), s = Math.sin(up); return [W[0] - x * c, W[1] + y * c + x * s, W[2], r]; };
    E(g, q(9, 2).slice(0, 3), [15, 12.6, 10.5], SHELL, 1, { rot: [0, 0, -up] });
    tube(g, run([q(14, 8, 7.4), q(26, 14, 7), q(38, 11, 4.6), q(45, 1, 0.5)], 5), LAVA, { k0: 0.5 }); tube(g + 'j', run([q(14, -4, 6), q(26, -8, 5.4), q(36, -7, 3.6), q(43, -1, 0.5)], 4), LAVA, { k0: 0.5 }); };
  claw('cn', [-18, 32, 24], [-30, 37, 45], 0.1); claw('cf', [-20, 34, -22], [-34, 52, -38], 0.45);
  const N0 = [-18, 32, 24], F0 = [-20, 34, -22], O = [6, 30, 0], EY = [-26, 40, 0], F = [16.6, 91, 0], NJ = [-44, 34, 45], FJ = [-47, 54, -38];
  const anim = { body: { piv: O, ax: 'z', amp: 0 }, eye: { piv: EY, ax: 'z', amp: 0.07, ph: 0.6 }, f1: { piv: F, ax: 'z', amp: 0.1 }, f2: { piv: F, ax: 'z', amp: 0.18, ph: 1.4 }, f3: { piv: F, ax: 'z', amp: 0.18, ph: 2.6 }, cn: { piv: N0, ax: 'z', amp: 0.06 }, cf: { piv: F0, ax: 'z', amp: 0.08, ph: 1.2 }, cnj: { piv: NJ, ax: 'z', amp: 0.1, bias: 0.05, ph: 0.8, up: 'cn' }, cfj: { piv: FJ, ax: 'z', amp: 0.12, bias: 0.05, ph: 2, up: 'cf' } };
  const atk = { eye: { piv: EY, ax: 'z', amp: 0.2 }, f1: { piv: F, ax: 'z', amp: -0.3, d: 0.05 }, f2: { piv: F, ax: 'z', amp: -0.4, d: 0.08 }, f3: { piv: F, ax: 'z', amp: -0.3, d: 0.03 }, cn: { piv: N0, ax: 'z', amp: 0.28, wind: 2.2 }, cnj: { piv: NJ, ax: 'z', amp: -0.12, wind: 4, d: 0.04, up: 'cn' }, cf: { piv: F0, ax: 'z', amp: 0.6, wind: 0.7, d: 0.05 }, cfj: { piv: FJ, ax: 'z', amp: -0.12, wind: 4, d: 0.08, up: 'cf' } };
  const cast = { eye: { piv: EY, ax: 'z', amp: -0.15 }, f1: { piv: F, ax: 'z', amp: 0.35 }, f2: { piv: F, ax: 'z', amp: -0.5, d: 0.04 }, f3: { piv: F, ax: 'z', amp: 0.7, d: 0.04 }, cn: { piv: N0, ax: 'z', amp: -0.55, d: 0.02 }, cnj: { piv: NJ, ax: 'z', amp: 0.35, up: 'cn' }, cf: { piv: F0, ax: 'z', amp: -0.4, d: 0.05 }, cfj: { piv: FJ, ax: 'z', amp: 0.35, up: 'cf' } };
  globalThis.MODEL = { pad: 20, yaw: 0.62, pitch: 0.14, span: 68, cx: -4, cy: 62, anim, atk, cast, parts: P };
})();
