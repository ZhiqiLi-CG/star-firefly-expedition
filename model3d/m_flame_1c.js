// flame_1c 曜炎狐 — an obsidian fox standing on long fine legs, one forepaw lifted, with a comet of blue fire for a tail that sweeps
// up over its back, and three tongues of the same fire for a mane. Tall blade ears lined with gold, gold claws, one gold flank streak.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#3f3768', DARK = '#231d44', BLUE = '#2f9dff', CORE = '#a5ecff', GOLD = '#ffc53a', CREAM = '#f3e2c0', INK = '#0f0c24';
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
  const Q = [[-34, 100, 0, 7], [-26, 90, 0, 8.4], [-14, 76, 0, 12.6], [4, 69, 0, 12.8], [22, 66, 0, 10.4], [38, 64, 0, 11.4]];
  tube((t) => (t < 0.32 ? 'neck' : 'torso'), run(Q, 9), MAIN);
  tube((t) => (t < 0.6 ? 'neck' : 'torso'), run([[-41, 95, 0, 5], [-34, 84, 0, 6.6], [-27, 72, 0, 6], [-24, 64, 0, 2.4]], 4), CREAM, { paint: 1 });
  // head
  E('head', [-39, 104, 0], [11, 8.4, 8.8], MAIN, 3); C('head', [-45, 102, 0], [-65, 94.5, 0], 5.6, 2.2, MAIN, 4); C('jaw', [-44, 97.4, 0], [-60, 90.6, 0], 3.2, 1.5, DARK, 0.8); E('head', [-67, 95, 0], [2.4, 2.1, 2.4], INK, 0.4);
  eye('head', [-46, 105.4, 6.2], 4.2, GOLD, { a: 0.45 }); C('head', [-54, 104.4, 4.6], [-37, 112, 7.8], 0.8, 2.2, DARK, 0.4, { m: 1 });
  tube('ear', run([[-34, 109, 5, 3.6], [-26, 122, 9, 5.4], [-16, 143, 13, 0.4]], 3), MAIN, { m: 1, k0: 1 }); tube('ear', run([[-32, 112, 9, 1.6], [-26, 122, 13.4, 2.7], [-20, 134, 14, 0.5]], 2), GOLD, { m: 1, paint: 1 });
  // legs: long, two clean curves each, dark stockings
  const leg = (g, q, x, z) => { const S = run(q, 4); tube(g, S.slice(0, 3), MAIN, { k0: 3 }); tube(g, S.slice(2), DARK, { k0: 0.6 }); E(g, [x - 3, 3.2, z], [7, 3.2, 4], DARK, 1); };
  leg('leg', [[-12, 66, 9, 8], [-8, 42, 10, 4.8], [-12, 22, 10, 3.6], [-13, 5, 10, 3.2]], -13, 10);
  tube('paw', run([[-16, 66, -9, 7.6], [-30, 50, -10, 4.8], [-28, 36, -10, 3.8]], 3), MAIN, { k0: 3 }); tube('paw', [[-28, 36, -10, 3.8], [-22, 25, -10, 3.2], [-26, 19, -10, 3.4]], DARK, { k0: 0.6 });
  for (const [x, z] of [[7, 10], [-7, -9]]) { E(null, [36 + x * 0.6, 54, z], [10.5, 16, 6.6], MAIN, 3, { rot: [0, 0, -0.25] }); leg(null, [[31 + x, 42, z, 7], [36 + x, 30, z, 4.6], [47 + x, 20, z, 3.4], [41 + x, 5, z, 3.2]], 40 + x, z); }
  for (const z of [7.6, 10, 12.4]) C('leg', [-20, 2.6, z], [-26, 0.8, z], 1.5, 0.3, GOLD, 0.3);
  for (const z of [7.6, 10, 12.4]) C(null, [40, 2.6, z], [34, 0.8, z], 1.5, 0.3, GOLD, 0.3);
  // comet tail
  tube('tail', run([[46, 66, 0, 5.6], [62, 70, 0, 6]], 1), MAIN, { k0: 3 });
  tube('t1', run([[60, 68, 0, 7.6], [80, 78, 0, 11.5], [90, 103, 0, 13], [80, 130, 0, 8], [58, 146, 0, 0.5]], 14), BLUE, { k0: 0.6 });
  tube('t1', run([[68, 72, 9, 3], [82, 86, 11, 6], [86, 106, 12, 6.4], [77, 128, 8, 0.6]], 5), CORE, { paint: 1 });
  tube('t2', run([[64, 66, 0, 5.6], [84, 66, 0, 7.6], [102, 80, 0, 5.4], [108, 100, 0, 0.5]], 5), BLUE, { k0: 0.6 });
  // mane
  tube('m1', run([[-28, 104, 0, 5.4], [-12, 112, 0, 6], [6, 128, 0, 0.5]], 3), BLUE, { k0: 0.6 });
  tube('m2', run([[-20, 94, 0, 6.6], [0, 98, 0, 6.6], [22, 112, 0, 0.5]], 3), BLUE, { k0: 0.6 });
  tube('torso', run([[8, 74, 12, 1.2], [20, 71, 12, 2.4], [34, 73, 11, 0.8]], 2), GOLD, { paint: 1 });
  const O = [30, 60, 0], NK = [-16, 80, 0], HD = [-32, 98, 0], T = [48, 66, 0], T1 = [64, 69, 0], A = [-14, 66, -9], N1 = [-28, 104, 0], N2 = [-18, 92, 0], ER = [-34, 109, 5], J = [-44, 98, 0];
  const anim = { torso: { piv: O, ax: 'z', amp: 0 }, neck: { piv: NK, ax: 'z', amp: 0.04 }, head: { piv: HD, ax: 'z', amp: 0.05, ph: -0.6, up: 'neck' }, jaw: { piv: J, ax: 'z', amp: 0.02, up: 'head' }, ear: { piv: ER, ax: 'z', amp: 0.08, ph: -1.2, up: 'head' }, m1: { piv: N1, ax: 'z', amp: 0.16, ph: -1, up: 'neck' }, m2: { piv: N2, ax: 'z', amp: 0.14, ph: -2, up: 'neck' }, tail: { piv: T, ax: 'z', amp: 0.05 }, t1: { piv: T1, ax: 'z', amp: 0.1, ph: -0.8, up: 'tail' }, t2: { piv: T1, ax: 'z', amp: 0.16, ph: -2, up: 'tail' }, paw: { piv: A, ax: 'z', amp: 0.06, ph: 0.8 }, leg: { piv: O, ax: 'z', amp: 0 } };
  const atk = { torso: { piv: O, ax: 'z', amp: 0.16 }, leg: { piv: [-12, 66, 9], ax: 'z', amp: -0.3, up: 'torso' }, paw: { piv: A, ax: 'z', amp: -0.9, wind: 0.5, up: 'torso' }, neck: { piv: NK, ax: 'z', amp: 0.4, d: 0.03, up: 'torso' }, head: { piv: HD, ax: 'z', amp: -0.2, d: 0.05, up: 'neck' }, jaw: { piv: J, ax: 'z', amp: 0.45, wind: 0, up: 'head' }, ear: { piv: ER, ax: 'z', amp: -0.5, d: 0.04, up: 'head' }, m1: { piv: N1, ax: 'z', amp: -0.3, d: 0.06, up: 'neck' }, m2: { piv: N2, ax: 'z', amp: -0.3, d: 0.08, up: 'neck' }, tail: { piv: T, ax: 'z', amp: 0.3, d: 0.02 }, t1: { piv: T1, ax: 'z', amp: 0.35, d: 0.05, up: 'tail' }, t2: { piv: T1, ax: 'z', amp: 0.5, d: 0.08, up: 'tail' } };
  const cast = { torso: { piv: O, ax: 'z', amp: -0.08 }, leg: { piv: [-12, 66, 9], ax: 'z', amp: 0.08, up: 'torso' }, paw: { piv: A, ax: 'z', amp: -0.35, up: 'torso' }, neck: { piv: NK, ax: 'z', amp: -0.12, d: 0.02, up: 'torso' }, head: { piv: HD, ax: 'z', amp: -0.5, d: 0.04, up: 'neck' }, jaw: { piv: J, ax: 'z', amp: 0.5, wind: 0, d: 0.05, up: 'head' }, ear: { piv: ER, ax: 'z', amp: -0.25, up: 'head' }, m1: { piv: N1, ax: 'z', amp: 0.3, d: 0.04, up: 'neck' }, m2: { piv: N2, ax: 'z', amp: 0.3, d: 0.06, up: 'neck' }, tail: { piv: T, ax: 'z', amp: 0.1 }, t1: { piv: T1, ax: 'z', amp: 0.3, d: 0.04, up: 'tail' }, t2: { piv: T1, ax: 'z', amp: -0.35, d: 0.04, up: 'tail' } };
  globalThis.MODEL = { pad: 6, yaw: 0.62, pitch: 0.14, span: 80, cy: 66, cx: 17, anim, atk, cast, parts: P };
})();
