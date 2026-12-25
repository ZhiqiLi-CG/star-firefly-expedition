// star_2c 寰宇鲸 — a whale grown to the size of a small world, and like one it has a ring: a thin hoop of ice light with a gold moon
// runs round its girth. High domed brow with the crystal lance of the calf, wing-long flippers, broad flukes, its constellation on the flank.
// Units: forward is -x, y up, z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#2f36b0', DARK = '#1f2280', PALE = '#c9c8ff', ICE = '#a8ecff', GOLD = '#ffc53a', INK = '#10123a';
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
  const Q = [[-54, 56, 0, 15], [-42, 57, 0, 22], [-20, 57, 0, 27.5], [6, 58, 0, 26], [30, 64, 0, 19], [52, 76, 0, 11], [70, 92, 0, 6], [80, 104, 0, 4]];
  const grp = (t) => (t < 0.6 ? 'body' : t < 0.82 ? 'tail' : 'fl');
  tube(grp, run(Q, 14), MAIN); C('body', [-50, 50, 0], [-62, 46, 0], 13, 9.5, MAIN, 6);
  tube(grp, run(Q.map((p) => [p[0], p[1] - p[3] * 0.98, 0, p[3] * 0.86]), 6, 0, 0.86), PALE, { paint: 1 }); D('body', [-60, 34.5, 0], [22, 9.5, 24], PALE, { rot: [0, 0, 0.12] });
  // mouth: one long line; three throat folds
  tube('body', run([[-72, 46.5, 0, 0.9], [-66, 44.5, 9, 0.9], [-54, 42.5, 15.4, 0.9], [-42, 45, 21, 0.9]], 3), INK, { paint: 1 });
  for (const [y, z] of [[36, 20], [32, 13]]) tube('body', run([[-46, y, z, 0.8], [-26, y - 2.5, z + 3, 0.8], [-6, y - 1, z + 3, 0.8]], 2), DARK, { paint: 1 });
  eye('body', [-47, 55.5, 19.4], 5.4, GOLD, { a: 0.1 }); C('body', [-54, 58, 17], [-39, 63.5, 20.6], 1.2, 2.8, DARK, 0.5, { m: 1 });
  // lance
  C('horn', [-56, 70, 0], [-84, 112, 0], 5.6, 0.5, ICE, 0.6); for (const t of [0.2, 0.42]) D('horn', [-56 - 28 * t, 70 + 42 * t, 0], [1.5, 9, 9], '#ffffff', { rot: [0, 0, 2.16] });
  // flippers: long and swept like wings
  tube('fn', run([[-20, 42, 22, 8.4], [-12, 26, 40, 9], [6, 10, 54, 6.6], [28, 0, 62, 0.6]], 5), MAIN, { k0: 3 }); tube('fn', run([[-26, 34, 32, 3], [-14, 16, 51, 3.4], [8, 2, 62, 3], [30, -2, 65, 1]], 3), GOLD, { paint: 1 });
  tube('ff', run([[-24, 42, -20, 7.4], [-24, 24, -36, 7.6], [-14, 10, -50, 5], [2, 2, -58, 0.6]], 3), DARK, { k0: 3 });
  // flukes and a low back fin
  tube('fl', run([[78, 101, 0, 4.6], [80, 116, -12, 6.4], [90, 134, -20, 0.5]], 5), MAIN, { k0: 2.5 }); tube('fl', run([[78, 101, 0, 4.6], [94, 104, 12, 6.8], [106, 98, 28, 0.5]], 5), MAIN, { k0: 2.5 });
  tube('body', run([[14, 80, 0, 5], [24, 90, 0, 4.4], [36, 96, 0, 0.5]], 2), DARK, { k0: 2 });
  // the ring and its moon
  const RC = [2, 57, 0], n = nor([-0.8, 0.3, 0.5]), u = nor(X3(n, [0, 1, 0])), w = X3(n, u), rp = (a, r = 40) => RC.map((v, i) => v + (u[i] * Math.cos(a) + w[i] * Math.sin(a)) * r);
  for (let i = 0; i < 23; i++) C('ring', rp(i / 23 * 6.28319), rp((i + 1) / 23 * 6.28319), 1.9, 1.9, ICE, 0.15); E('ring', rp(5.5), 6, GOLD, 0.3);
  // constellation on the flank
  const skin = (t, h) => { const p = at(Q, t); return [p[0], p[1] + p[3] * h, p[3] * Math.sqrt(1 - h * h)]; }, st = [skin(0.26, 0.45), skin(0.36, 0.72), skin(0.45, 0.4), skin(0.545, 0.66), skin(0.64, 0.3)]; st.forEach((p, i) => { D('body', p, i % 2 ? 3 : 3.8, GOLD); if (i) C('body', st[i - 1], p, 1.7, 1.7, GOLD, 0, { paint: 1 }); });
  const O = [0, 58, 0], T = [34, 66, 0], FL = [70, 92, 0], F = [-20, 42, 22], FF = [-24, 42, -20], Hn = [-56, 70, 0];
  const anim = { body: { piv: O, ax: 'z', amp: 0.025 }, horn: { piv: Hn, ax: 'z', amp: 0, up: 'body' }, tail: { piv: T, ax: 'z', amp: 0.09, ph: -0.8, up: 'body' }, fl: { piv: FL, ax: 'z', amp: 0.2, ph: -1.7, up: 'tail' }, fn: { piv: F, ax: 'x', amp: 0.2, ph: 0.3, up: 'body' }, ff: { piv: FF, ax: 'x', amp: -0.2, ph: 0.3, up: 'body' }, ring: { piv: RC, ax: 'y', amp: 0.12, ph: 0.8 } };
  const atk = { body: { piv: O, ax: 'z', amp: 0.34 }, horn: { piv: Hn, ax: 'z', amp: 0.45, d: 0.02, up: 'body' }, tail: { piv: T, ax: 'z', amp: 0.35, d: 0.04, up: 'body' }, fl: { piv: FL, ax: 'z', amp: 0.6, d: 0.07, up: 'tail' }, fn: { piv: F, ax: 'x', amp: 0.7, up: 'body' }, ff: { piv: FF, ax: 'x', amp: -0.7, up: 'body' }, ring: { piv: RC, ax: 'y', amp: 0.4 } };
  const cast = { body: { piv: O, ax: 'z', amp: -0.26 }, horn: { piv: Hn, ax: 'z', amp: 0.2, up: 'body' }, tail: { piv: T, ax: 'z', amp: -0.25, d: 0.03, up: 'body' }, fl: { piv: FL, ax: 'z', amp: -0.4, d: 0.06, up: 'tail' }, fn: { piv: F, ax: 'x', amp: -0.9, d: 0.03, up: 'body' }, ff: { piv: FF, ax: 'x', amp: 0.9, d: 0.03, up: 'body' }, ring: { piv: RC, ax: 'y', amp: -0.45 } };
  globalThis.MODEL = { pad: 14, yaw: 0.62, pitch: 0.14, span: 88, cy: 58, cx: 15, anim, atk, cast, parts: P };
})();
