// bolt_2b 冠霆鳗 — the storm eel has reared up: a tall S with a crown of three long violet rays tipped in yellow, a full sail-fin
// down the back and a forked leaf tail. Same amber, cream underside, whiskers and charge dots as bolt_2a.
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
  const Q = [[-24, 88, 0, 8.6], [-8, 87, 0, 9.2], [3, 74, 0, 9.8], [1, 56, 0, 10.4], [-3, 39, 1, 10.2], [8, 24, 2, 9.2], [27, 21, 1, 7.4], [44, 32, 0, 5.6], [58, 41, -2, 4], [70, 38, -3, 2.6]];
  const grp = (t) => (t < 0.3 ? 'top' : t < 0.52 ? 'body' : t < 0.76 ? 'mid' : 'tail');
  const along = (...a) => beside(Q, ...a);
  tube(grp, along(0.16, 0.98, 12, (u, r) => r + 1 + 3 * Math.sin(Math.PI * u), (u) => 0.5 + 5 * Math.pow(Math.sin(Math.PI * u), 0.7)), FIN, { k0: 0.3 });
  tube(grp, run(Q, 16), MAIN);
  tube('tip', run([[68, 39, -3, 2.8], [79, 44, -3, 5.4], [88, 58, -3, 0.4]], 5), FIN, { k0: 0.4 });
  tube('tip', run([[68, 38, -3, 2.6], [80, 32, -3, 4.6], [90, 21, -3, 0.4]], 5), FIN, { k0: 0.4 });
  // head: longer, leaner than the elver's
  E('head', [-28, 89, 0], [12.5, 9.4, 9.8], MAIN, 3); C('head', [-34, 87, 0], [-49, 82, 0], 6.8, 4, MAIN, 4);
  tube(grp, along(0.05, 0.9, 11, (u, r) => -r * 1.02, (u, r) => r * 0.86), BELLY, { paint: 1 });
  D('head', [-39, 77.6, 0], [17, 5.2, 12], BELLY, { rot: [0, 0, 0.26] });
  tube('head', run([[-53, 80.5, 4, 0.8], [-42, 81.6, 8.4, 0.8], [-32, 85, 10, 0.8]], 2), INK, { paint: 1, m: 1 });
  eye('head', [-33.5, 91.6, 7.6], 4.8, VOLT, { a: 0.3 }); C('head', [-41, 93, 6.4], [-28, 98.4, 8.6], 1, 2.4, FIN, 0.4, { m: 1 });
  tube('whisk', run([[-50, 84, 3, 1.6], [-57, 90, 5, 1.3], [-60, 99, 6, 0.4]], 3), VOLT, { m: 1 });
  // crown of three rays
  for (const [g, q] of [['cr', [[-26, 96, 0, 3], [-24, 112, 0, 4], [-14, 131, 0, 0.4]]], ['cr', [[-20, 95, 0, 3], [-10, 108, 0, 4], [8, 120, 0, 0.4]]], ['cr', [[-14, 93, 0, 3], [2, 99, 0, 3.8], [20, 104, 0, 0.4]]]]) { const S = run(q, 4); tube(g, S, FIN, { k0: 0.4 }); C(g, S[3].slice(0, 3), S[4].slice(0, 3), S[3][3] + 0.5, 0.8, VOLT, 0, { paint: 1 }); }
  tube('fin', run([[-2, 70, 8, 2.6], [8, 62, 18, 5], [22, 52, 23, 0.5]], 4), FIN, { m: 1, k0: 0.4 });
  for (const [t, r] of [[0.32, 2.4], [0.42, 2.2], [0.52, 2]]) { const p = at(Q, t); D(grp(t), [p[0] + 2, p[1], p[2] + p[3]], [r, r, 3], VOLT); }
  const v = (t) => at(Q, t).slice(0, 3), B0 = v(0.52), H = [-14, 88, 0], T = [68, 38, -3], W = [-50, 84, 3], F = [-2, 70, 8], K = [-18, 93, 0], pm = v(0.52), pt = v(0.76), pT = v(0.3);
  const anim = { body: { piv: B0, ax: 'z', amp: 0.04 }, top: { piv: pT, ax: 'z', amp: 0.07, ph: -0.5, up: 'body' }, head: { piv: H, ax: 'z', amp: 0.07, ph: -1, up: 'top' }, whisk: { piv: W, ax: 'z', amp: 0.16, ph: 0.4, up: 'head' }, cr: { piv: K, ax: 'z', amp: 0.09, ph: -1.6, up: 'head' }, fin: { piv: F, ax: 'x', amp: 0.35, up: 'top' }, mid: { piv: pm, ax: 'z', amp: 0.1, ph: -0.8 }, tail: { piv: pt, ax: 'z', amp: 0.18, ph: -1.6, up: 'mid' }, tip: { piv: T, ax: 'z', amp: 0.25, ph: -2.4, bias: 0.25, up: 'tail' } };
  // atk: the raised neck falls on the target like a whip
  const atk = { body: { piv: B0, ax: 'z', amp: 0.42 }, top: { piv: pT, ax: 'z', amp: 0.4, d: 0.03, up: 'body' }, head: { piv: H, ax: 'z', amp: -0.35, d: 0.05, up: 'top' }, whisk: { piv: W, ax: 'z', amp: -0.6, d: 0.05, up: 'head' }, cr: { piv: K, ax: 'z', amp: -0.5, d: 0.08, up: 'head' }, fin: { piv: F, ax: 'x', amp: 0.7, up: 'top' }, mid: { piv: pm, ax: 'z', amp: 0.2 }, tail: { piv: pt, ax: 'z', amp: 0.45, d: 0.05, up: 'mid' }, tip: { piv: T, ax: 'z', amp: 0.5, d: 0.09, up: 'tail' } };
  // cast: straightens up, crown swung forward over the brow
  const cast = { body: { piv: B0, ax: 'z', amp: -0.12 }, top: { piv: pT, ax: 'z', amp: -0.16, d: 0.02, up: 'body' }, head: { piv: H, ax: 'z', amp: 0.1, d: 0.04, up: 'top' }, whisk: { piv: W, ax: 'x', amp: 0.8, up: 'head' }, cr: { piv: K, ax: 'z', amp: 0.6, d: 0.05, up: 'head' }, fin: { piv: F, ax: 'x', amp: -1, up: 'top' }, mid: { piv: pm, ax: 'z', amp: 0.2 }, tail: { piv: pt, ax: 'z', amp: 0.5, d: 0.04, up: 'mid' }, tip: { piv: T, ax: 'z', amp: 0.4, d: 0.08, up: 'tail' } };
  globalThis.MODEL = { pad: 6, yaw: 0.62, pitch: 0.14, span: 72, cy: 62, cx: 6, anim, atk, cast, parts: P };
})();
