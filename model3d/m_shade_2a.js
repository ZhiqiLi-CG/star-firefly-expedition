// shade_2a 墨囊仔 — a baby cuttlefish shaped like a falling drop of ink: a full round mantle whose tip curls over with one drop
// about to fall, a pale mask with two large W-pupilled eyes, a smooth lavender fin down each side and six curled arms; two longer ones are held up ready.
// Units: forward is -x, y up, z towards the viewer. m:1 = mirrored in z. It stands on its curled arm tips.
(function () {
  const MAIN = '#5d4a96', DARK = '#332757', LAV = '#a79fc4', MASK = '#d9d3ea', MOON = '#ffe98f', INK = '#150f2a';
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
  const O = [0, 30, 0], S1 = [17, 73, 0];
  tube((t) => (t < 0.62 ? 'body' : 'tip'), run([[-3, 26, 0, 19], [-1, 40, 0, 22], [6, 57, 0, 19], [16, 72, 0, 11.5], [27, 81, 0, 5.4], [37, 81, 0, 2.6], [43, 74, 0, 1.4]], 14), MAIN, { k0: 1 });
  tube('drop', [[44, 71, 0, 0.6], [44.4, 66, 0, 3], [44.4, 62.5, 0, 4]], DARK, { k0: 0.2 });
  // swimming fins: one long smooth wing of a fin down each side
  for (const s of [1, -1]) tube('fin', run([[20, 66, 9 * s, 2], [17, 53, 25 * s, 5.4], [13, 38, 31 * s, 6], [7, 26, 27 * s, 0.6]], 9), LAV, { k0: 0.6 });
  // mask, eyes
  D('body', [-19, 40, 0], [15, 10.5, 17.5], MASK, { rot: [0, 0, 0.1] });
  E('body', [-15.5, 41.5, 11.5], [6.6, 7.6, 6.4], MOON, 0.4, { m: 1 });
  const wv = (g, c, m) => { const q = [[2.6, 2.4], [1.3, -2], [0, 1.6], [-1.3, -2], [-2.6, 2.4]], T = m > 0 ? [0.75, 0, 0.66] : [0.45, 0, 0.89], p = ([x, y]) => [c[0] + T[0] * x * 1.35, c[1] + y * 1.15, c[2] + T[2] * x * 1.35]; for (let i = 0; i < 4; i++) C(g, p(q[i]), p(q[i + 1]), 1.15, 1.15, INK, 0, { paint: 1 }); };
  wv('body', [-19.4, 42, 16], 1); wv('body', [-21.4, 42, -9], -1);
  C('lid', [-22.4, 47.6, 7], [-11, 51, 17], 2.2, 3.2, DARK, 0.5, { m: 1 });
  // three spots on the brow
  for (const [x, y, z, r] of [[-2, 57, 19, 3.2], [7, 67, 13.5, 2.5], [6, 53, 21.5, 2]]) D('body', [x, y, z], r, LAV);
  // arms: four that carry, two raised in front
  tube('leg', run([[-11, 24, 11, 5.4], [-20, 12, 19, 4.6], [-31, 5, 24, 3.4], [-39, 10, 26, 0.6]], 6), MAIN, { m: 1, k0: 1 });
  tube('leg', run([[9, 24, 12, 5.4], [16, 12, 22, 4.6], [27, 5, 29, 3.4], [35, 11, 31, 0.6]], 6), MAIN, { m: 1, k0: 1 });
  tube('arm', run([[-16, 22, 8, 4.2], [-31, 14, 16, 3.4], [-46, 17, 21, 2.9], [-52, 29, 22, 3.2], [-45, 36, 22, 0.6]], 9), LAV, { m: 1, k0: 0.4 });
  const A = [-17, 26, 6];
  const anim = { fin: { piv: [14, 46, 18], ax: 'y', amp: 0.16, ph: 0.4, up: 'body' }, body: { piv: O, ax: 'z', amp: 0.03 }, tip: { piv: S1, ax: 'z', amp: 0.12, ph: -0.9, up: 'body' }, drop: { piv: [46, 78, 0], ax: 'z', amp: 0.2, ph: -2, up: 'tip' }, lid: { piv: [-12, 50, 14], ax: 'z', amp: 0, up: 'body' }, arm: { piv: A, ax: 'z', amp: 0.16, ph: 0.6, up: 'body', alt: 1 }, leg: { piv: O, ax: 'z', amp: 0 } };
  const atk = { fin: { piv: [14, 46, 18], ax: 'y', amp: 0.35, up: 'body' }, body: { piv: O, ax: 'z', amp: 0.26 }, tip: { piv: S1, ax: 'z', amp: 0.3, d: 0.05, up: 'body' }, drop: { piv: [46, 78, 0], ax: 'z', amp: 0.5, d: 0.08, up: 'tip' }, lid: { piv: [-12, 50, 14], ax: 'z', amp: 0.1, up: 'body' }, arm: { piv: A, ax: 'z', amp: -0.7, wind: 0.6, d: 0.03, up: 'body' } };
  const cast = { fin: { piv: [14, 46, 18], ax: 'y', amp: -0.4, up: 'body' }, body: { piv: O, ax: 'z', amp: -0.16 }, tip: { piv: S1, ax: 'z', amp: 0.35, d: 0.04, up: 'body' }, drop: { piv: [46, 78, 0], ax: 'z', amp: 0.4, d: 0.06, up: 'tip' }, lid: { piv: [-12, 50, 14], ax: 'z', amp: -0.25, up: 'body' }, arm: { piv: A, ax: 'x', amp: -0.7, d: 0.03, up: 'body' } };
  globalThis.MODEL = { pad: 3, yaw: 0.66, pitch: 0.14, span: 70, cx: 2, cy: 60, anim, atk, cast, parts: P };
})();
