// bolt_2a 噼啪鳗 — a young storm eel swimming through the air in one lazy wave: one clean amber line, cream underside, a single
// violet sail-fin along the back, spark whiskers, three charge dots on the flank and a violet leaf tail with a yellow tip.
// Units: forward is -x, y up, z towards the viewer. m:1 = mirrored in z. Limbless; floats above the ground.
(function () {
  const MAIN = '#f0a01e', BELLY = '#fff0cc', FIN = '#5a37cc', VOLT = '#ffe03a', INK = '#10183a';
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
  const Q = [[-24, 46, 0, 8.8], [-10, 43, 0, 8.6], [4, 34, 1, 7.8], [18, 30, 1, 6.8], [31, 36, 0, 5.6], [43, 43, -1, 4.2], [54, 41, -2, 3], [62, 36, -2, 2.2]];
  const grp = (t) => (t < 0.36 ? 'body' : t < 0.66 ? 'mid' : 'tail');
  const along = (...a) => beside(Q, ...a);
  tube(grp, along(0.12, 0.98, 15, (u, r) => r + 1 + 1.6 * Math.sin(Math.PI * u), (u) => 0.5 + 3.4 * Math.pow(Math.sin(Math.PI * u), 0.7)), FIN, { k0: 0.3 });
  tube(grp, run(Q, 17), MAIN);
  // leaf tail
  tube('tip', run([[60, 37, -2, 2.4], [69, 40, -2, 4.6], [78, 49, -2, 0.4]], 5), FIN, { k0: 0.4 });
  tube('tip', run([[60, 36, -2, 2.2], [70, 32, -2, 3.8], [79, 24, -2, 0.4]], 5), FIN, { k0: 0.4 });
  // head
  E('head', [-28, 47.5, 0], [12.5, 10.4, 10.6], MAIN, 3); C('head', [-33, 45, 0], [-43, 42.5, 0], 6.8, 4.6, MAIN, 4);
  tube(grp, along(0.02, 0.9, 13, (u, r) => -r * 1.02, (u, r) => r * 0.86), BELLY, { paint: 1 });
  D('head', [-36, 36.4, 0], [15, 5.6, 12], BELLY, { rot: [0, 0, 0.12] });
  tube('head', run([[-48, 41.6, 4, 0.8], [-38, 41, 9, 0.8], [-31, 43.6, 10.6, 0.8]], 3), INK, { paint: 1, m: 1 });
  eye('head', [-32, 49.5, 8.4], 5, VOLT, { a: 0.1 });
  tube('whisk', run([[-44, 44.5, 3, 1.5], [-50, 49, 5, 1.2], [-54, 56, 6, 0.4]], 3), VOLT, { m: 1 });
  tube('fin', run([[-14, 40, 7, 2.4], [-6, 35, 15, 4.4], [6, 30, 20, 0.5]], 4), FIN, { m: 1, k0: 0.4 });
  for (const [t, r] of [[0.3, 2.1], [0.42, 1.8], [0.54, 1.5]]) { const p = at(Q, t); D(grp(t), [p[0], p[1] + 1.2, p[2] + p[3]], [r, r, 3], VOLT); }
  const p1 = at(Q, 0.36).slice(0, 3), p2 = at(Q, 0.66).slice(0, 3), H = [-16, 44, 0], T = [61, 36, -2], W = [-44, 44, 3], F = [-14, 40, 7];
  const anim = { head: { piv: H, ax: 'z', amp: 0.07, ph: -0.3, up: 'body' }, whisk: { piv: W, ax: 'z', amp: 0.16, ph: 0.6, up: 'head' }, fin: { piv: F, ax: 'x', amp: 0.35, up: 'body' }, mid: { piv: p1, ax: 'z', amp: 0.12, ph: -0.9, up: 'body' }, tail: { piv: p2, ax: 'z', amp: 0.2, ph: -1.8, up: 'mid' }, tip: { piv: T, ax: 'z', amp: 0.25, ph: -2.5, bias: 0.3, up: 'tail' }, body: { piv: p1, ax: 'z', amp: 0 } };
  // atk: coils back, then the tail whips over the head
  const atk = { body: { piv: p1, ax: 'z', amp: 0.35 }, head: { piv: H, ax: 'z', amp: -0.15, up: 'body' }, whisk: { piv: W, ax: 'z', amp: -0.5, d: 0.05, up: 'head' }, fin: { piv: F, ax: 'x', amp: 0.6, up: 'body' }, mid: { piv: p1, ax: 'z', amp: 0.42, d: 0.02, up: 'body' }, tail: { piv: p2, ax: 'z', amp: 0.5, d: 0.05, up: 'mid' }, tip: { piv: T, ax: 'z', amp: 0.6, d: 0.09, up: 'tail' } };
  // cast: head thrown up, whiskers spread, tail lifted like an aerial
  const cast = { body: { piv: p1, ax: 'z', amp: -0.42 }, head: { piv: H, ax: 'z', amp: -0.2, d: 0.04, up: 'body' }, whisk: { piv: W, ax: 'x', amp: 0.8, up: 'head' }, fin: { piv: F, ax: 'x', amp: -0.8, up: 'body' }, mid: { piv: p1, ax: 'z', amp: 0.2, up: 'body' }, tail: { piv: p2, ax: 'z', amp: 0.55, d: 0.04, up: 'mid' }, tip: { piv: T, ax: 'z', amp: 0.4, d: 0.08, up: 'tail' } };
  globalThis.MODEL = { pad: 2, yaw: 0.62, pitch: 0.14, span: 72, cy: 62, cx: 6, anim, atk, cast, parts: P };
})();
