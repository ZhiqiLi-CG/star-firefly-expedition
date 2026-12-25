// bolt_2c 环霆鳗龙 — the storm eel grown into a dragon that hangs in the air as one great open ring of thunder: the head thrusts out
// at the top, the forked tail comes round below it, and the spark jumps the gap. Violet sail-fin on the outside of the ring, three
// forked lightning horns, long whiskers. Amber, cream underside and violet as in bolt_2a/2b.
// Units: forward is -x, y up, z towards the viewer. m:1 = mirrored in z. Limbless; floats above the ground.
(function () {
  const MAIN = '#f0a01e', BELLY = '#fff0cc', FIN = '#5a37cc', VOLT = '#ffe03a', INK = '#10183a', MOUTH = '#8a1f3a';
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
  const Q = [[-30, 104, 0, 10.5], [-10, 109, 0, 12], [16, 106, 0, 13.4], [40, 90, 0, 13.8], [50, 64, 0, 13], [40, 38, 1, 11.4], [16, 22, 2, 9.4], [-12, 20, 3, 7], [-34, 32, 4, 4.4]];
  const grp = (t) => (t < 0.26 ? 'neck' : t < 0.56 ? 'body' : t < 0.8 ? 'mid' : 'tail');
  const along = (...a) => beside(Q, ...a);
  tube(grp, along(0.1, 0.98, 25, (u, r) => r + 1.5 + 4 * Math.sin(Math.PI * u), (u) => 0.6 + 6.4 * Math.pow(Math.sin(Math.PI * u), 0.6)), FIN, { k0: 0.3 });
  tube(grp, run(Q, 15), MAIN);
  // forked tail
  tube('tip', run([[-33, 31, 4, 5.4], [-47, 42, 4, 6.6], [-52, 60, 4, 0.4]], 4), FIN, { k0: 0.4 });
  tube('tip', run([[-33, 32, 4, 5.2], [-50, 30, 4, 5], [-68, 38, 4, 0.4]], 4), FIN, { k0: 0.4 });
  // head
  E('head', [-36, 104, 0], [14.5, 11, 11.5], MAIN, 3.5); C('head', [-43, 103, 0], [-65, 96, 0], 7.6, 4.4, MAIN, 4.5);
  C('jaw', [-39, 96, 0], [-59, 86, 0], 5.4, 2.8, BELLY, 1);
  tube(grp, along(0.06, 0.92, 11, (u, r) => -r * 1.02, (u, r) => r * 0.86), BELLY, { paint: 1 });
  C('jaw', [-41, 100, 0], [-59, 91, 0], 4.4, 2.4, MOUTH, 0, { paint: 1 });
  C('head', [-62, 93.6, 3.4], [-63, 87, 3.8], 1.6, 0.3, '#ffffff', 0.3, { m: 1 });
  eye('head', [-44, 107, 9], 5, VOLT, { a: 0.35 }); C('head', [-53, 107.6, 7], [-36, 115, 10], 1.2, 3, FIN, 0.4, { m: 1 });
  // horns: lightning strokes, each three straight clean pieces
  const horn = (g, p, m) => p.slice(1).forEach((b, i) => C(g, p[i].slice(0, 3), b.slice(0, 3), p[i][3], b[3], i < 2 ? FIN : VOLT, i ? 0.2 : 0.8, m ? { m: 1 } : {}));
  horn('horn', [[-32, 113, 6, 4], [-22, 130, 12, 3.6], [-14, 126, 15, 3], [4, 148, 22, 0.4]], 1);
  for (const s of [1, -1]) tube('whisk', run([[-63, 97, 4 * s, 1.9], [-76, 104, 9 * s, 1.7], [-80, 120, 12 * s, 1.3], [-70, 134, 14 * s, 0.4]], s > 0 ? 7 : 5), VOLT);
  B('fin', [-10, 105, 9], [6, 74, 31], 7.4, 2.6, [-0.5, 0.2, 0.85], FIN, 0.4, { m: 1 });
  for (const [t, r] of [[0.34, 3.2], [0.44, 3], [0.54, 2.7]]) { const p = at(Q, t); D(grp(t), [p[0], p[1], p[2] + p[3]], [r, r, 4], VOLT); }
  const v = (t) => at(Q, t).slice(0, 3), O = v(0.42), pn = v(0.26), pm = v(0.56), pt = v(0.8), H = [-22, 106, 0], T = [-33, 32, 4], K = [-32, 112, 6], W = [-63, 97, 4], F = [-8, 104, 10], J = [-38, 98, 0];
  const anim = { body: { piv: O, ax: 'z', amp: 0.02 }, neck: { piv: pn, ax: 'z', amp: 0.05, ph: -0.4, up: 'body' }, head: { piv: H, ax: 'z', amp: 0.06, ph: -0.9, up: 'neck' }, jaw: { piv: J, ax: 'z', amp: 0.05, ph: -0.4, up: 'head' }, horn: { piv: K, ax: 'x', amp: 0.05, up: 'head' }, whisk: { piv: W, ax: 'z', amp: 0.18, ph: 0.6, up: 'head' }, fin: { piv: F, ax: 'x', amp: 0.3, up: 'neck' }, mid: { piv: pm, ax: 'z', amp: 0.06, ph: 0.6, up: 'body' }, tail: { piv: pt, ax: 'z', amp: 0.12, ph: -0.4, up: 'mid' }, tip: { piv: T, ax: 'z', amp: 0.18, ph: -1.2, up: 'tail' } };
  // atk: the ring snaps shut — head and tail strike together
  const atk = { body: { piv: O, ax: 'z', amp: 0.12 }, neck: { piv: pn, ax: 'z', amp: 0.2, wind: 0.9, up: 'body' }, head: { piv: H, ax: 'z', amp: 0.1, d: 0.04, up: 'neck' }, jaw: { piv: J, ax: 'z', amp: 0.35, wind: 0, up: 'head' }, horn: { piv: K, ax: 'z', amp: 0.25, d: 0.05, up: 'head' }, whisk: { piv: W, ax: 'z', amp: -0.9, d: 0.05, up: 'head' }, fin: { piv: F, ax: 'x', amp: 0.7, up: 'neck' }, mid: { piv: pm, ax: 'z', amp: -0.1, up: 'body' }, tail: { piv: pt, ax: 'z', amp: -0.2, wind: 1.6, d: 0.04, up: 'mid' }, tip: { piv: T, ax: 'z', amp: -0.15, wind: 1, d: 0.07, up: 'tail' } };
  // cast: the ring opens wide, jaws apart
  const cast = { body: { piv: O, ax: 'z', amp: -0.06 }, neck: { piv: pn, ax: 'z', amp: -0.26, up: 'body' }, head: { piv: H, ax: 'z', amp: -0.1, d: 0.04, up: 'neck' }, jaw: { piv: J, ax: 'z', amp: 0.45, wind: 0, d: 0.05, up: 'head' }, horn: { piv: K, ax: 'x', amp: 0.4, up: 'head' }, whisk: { piv: W, ax: 'x', amp: 0.7, up: 'head' }, fin: { piv: F, ax: 'x', amp: -0.9, up: 'neck' }, mid: { piv: pm, ax: 'z', amp: 0.08, up: 'body' }, tail: { piv: pt, ax: 'z', amp: 0.12, d: 0.04, up: 'mid' }, tip: { piv: T, ax: 'z', amp: 0.2, d: 0.08, up: 'tail' } };
  globalThis.MODEL = { pad: 12, yaw: 0.62, pitch: 0.14, span: 72, cy: 72, cx: 2, anim, atk, cast, parts: P };
})();
