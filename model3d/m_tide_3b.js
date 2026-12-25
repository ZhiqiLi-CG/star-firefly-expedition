// tide_3b 霜角灯鳐 — the ray full grown: scythe wings twice as wide, a pair of long frost horns, a big lamp under the chin and four
// glowing streamers instead of the whip tail. Same violet, teal spots and lamp as tide_3a.
// Units: forward is -x, y up, z towards the viewer. The whole ray is rolled about the x axis so that its back shows.
(function () {
  const MAIN = '#5b36cc', DARK = '#3c2196', TEAL = '#4df0cf', GLOW = '#eafff4', ICE = '#e2ecff', INK = '#120f36';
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
  const R0 = 0.8, cs = Math.cos(R0), sn = Math.sin(R0), CY = 64, L = (f, s, u, r) => { const p = [-f, CY - s * sn + u * cs, s * cs + u * sn]; if (r != null) p.push(r); return p; }, V = (f, s, u) => [-f, -s * sn + u * cs, s * cs + u * sn], N = V(0, 0, 1);
  E('body', L(0, 0, 0), [25, 9, 16], MAIN, 1, { rot: [R0, 0, 0] });
  for (const s of [1, -1]) { const g = s > 0 ? 'wn' : 'wf', h = s > 0 ? 'on' : 'of';
    B(g, L(16, 0, 0), L(-7, 39 * s, 0), 17.5, 3.4, N, MAIN, 8);
    tube(h, run([L(7, 26 * s, 0, 2.6), L(2, 42 * s, 0.5, 4.2), L(-9, 56 * s, 1.5, 3.8), L(-26, 65 * s, 4, 2.4), L(-46, 67 * s, 7, 0.4)], 8), MAIN, { k0: 6 }); B(g, L(2, 24 * s, 0), L(-15, 59 * s, 1.6), 7.5, 2.6, N, MAIN, 7);
    D(g, L(-3, 24 * s, 3.2), [6, 4.4, 4], TEAL); D(g, L(-7, 36 * s, 2.8), [4, 3.2, 3.4], TEAL);
    // frost horns
    tube('horn', run([L(8, 8 * s, 6, 4.8), L(5, 13 * s, 20, 4), L(-7, 16 * s, 34, 2.7), L(-26, 15 * s, 44, 0.4)], 6), ICE, { k0: 0.8 });
    const c = L(18, 10 * s, 4.6); E('body', c, [5.2, 5.2, 5.2], GLOW, 0.4); D('body', [c[0] - 2.4, c[1] + 0.4, c[2] + 3.2], [3.6, 3.8, 3], TEAL); D('body', [c[0] - 3, c[1] + 0.4, c[2] + 4.2], [1.4, 3, 2.6], INK);
    C('body', L(24, 6.6 * s, 7.6), L(12.5, 12.5 * s, 9), 1.2, 2.8, DARK, 0.4); }
  tube('lamp', run([L(20, 0, -5, 2.8), [-32, 48, -8, 2.4], [-37, 34, -9, 2.1], [-34, 23, -9, 2]], 6), DARK, { k0: 0.5 }); E('lamp', [-34, 14, -9], 9.5, TEAL, 0.4); D('lamp', [-38, 15.5, -3], [5.4, 5.6, 5], GLOW);
  // streamers
  [[-9, 78, 's1'], [-3, 65, 's2'], [4, 50, 's1'], [10, 35, 's2']].forEach(([s, y, g]) => { const p = L(-17, s, 0), q = (u, w, r) => [p[0] + (88 - p[0]) * u, p[1] + (y - p[1]) * u + w, p[2] * (1 - u), r]; tube(g, run([q(0, 0, 3), q(0.28, -3.5, 3), q(0.55, 0, 2.5), q(0.8, 4, 1.9), q(1, 1, 0.4)], 8), TEAL, { k0: 0.4 }); });
  const O = [0, CY, 0], Lp = [-20, 58, -4], S0 = [17, CY, 0], ON = L(8, 30, 0), OF = L(8, -30, 0), K = L(17, 0, 4);
  const anim = { body: { piv: O, ax: 'x', amp: 0.03 }, horn: { piv: K, ax: 'z', amp: 0 , up: 'body' }, wn: { piv: O, ax: 'x', amp: 0.2, up: 'body' }, wf: { piv: O, ax: 'x', amp: -0.2, up: 'body' }, on: { piv: ON, ax: 'x', amp: 0.16, ph: -0.8, up: 'wn' }, of: { piv: OF, ax: 'x', amp: -0.16, ph: -0.8, up: 'wf' }, lamp: { piv: Lp, ax: 'z', amp: 0.14, ph: -0.8, up: 'body' }, s1: { piv: S0, ax: 'z', amp: 0.1, ph: -0.6, up: 'body' }, s2: { piv: S0, ax: 'z', amp: 0.1, ph: -1.8, up: 'body' } };
  // atk: horns down, wings clap; cast: rears, wings wide, lamp swings up, streamers fan out
  const atk = { body: { piv: O, ax: 'z', amp: 0.42 }, horn: { piv: K, ax: 'z', amp: 0.35, d: 0.03, up: 'body' }, wn: { piv: O, ax: 'x', amp: -0.5, up: 'body' }, wf: { piv: O, ax: 'x', amp: 0.5, up: 'body' }, on: { piv: ON, ax: 'x', amp: -0.4, d: 0.05, up: 'wn' }, of: { piv: OF, ax: 'x', amp: 0.4, d: 0.05, up: 'wf' }, lamp: { piv: Lp, ax: 'z', amp: 0.5, d: 0.05, up: 'body' }, s1: { piv: S0, ax: 'z', amp: 0.3, d: 0.04, up: 'body' }, s2: { piv: S0, ax: 'z', amp: 0.1, d: 0.08, up: 'body' } };
  const cast = { body: { piv: O, ax: 'z', amp: -0.28 }, horn: { piv: K, ax: 'z', amp: -0.12, d: 0.03, up: 'body' }, wn: { piv: O, ax: 'x', amp: 0.3, up: 'body' }, wf: { piv: O, ax: 'x', amp: -0.3, up: 'body' }, on: { piv: ON, ax: 'x', amp: 0.3, d: 0.04, up: 'wn' }, of: { piv: OF, ax: 'x', amp: -0.3, d: 0.04, up: 'wf' }, lamp: { piv: Lp, ax: 'z', amp: -0.95, d: 0.04, up: 'body' }, s1: { piv: S0, ax: 'z', amp: 0.4, d: 0.03, up: 'body' }, s2: { piv: S0, ax: 'z', amp: -0.2, d: 0.03, up: 'body' } };
  globalThis.MODEL = { pad: 18, yaw: 0.62, pitch: 0.14, span: 64, cx: 4, cy: 62, anim, atk, cast, parts: P };
})();
