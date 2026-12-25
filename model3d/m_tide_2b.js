// tide_2b 裂浪鲨 — line concept: a shark whose fins are living breaking waves. Stage b: longer and leaner, the wave on
// its back has grown into a tall breaker that splits the sea, long sickle pectoral blades, fangs, a bigger water tail.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Same span for the whole line.
(function () {
  const MAIN = '#14867f', DARK = '#0a5256', WATER = '#62e6f2', FOAM = '#ffffff', BELLY = '#e8fbf2', MOUTH = '#5a1830', IRIS = '#ffd04a', INK = '#10183a';
  const orient = (d, roll) => { const L = Math.hypot(...d), u = d.map((v) => v / L); return [roll || 0, -Math.asin(u[2]), Math.atan2(u[1], u[0])]; };
  const leaf = (a, b, w, th, col, o) => {
    o = o || {}; const d = [0, 1, 2].map((i) => b[i] - a[i]), L = Math.hypot(...d), at = (f) => a.map((v, i) => v + d[i] * f);
    const out = [Object.assign({ c: at(0.45), r: [L * (o.spike ? 0.5 : 0.56), w, th], rot: orient(d, o.roll), col, k: o.k || 1.8 }, o.m ? { m: 1 } : {})];
    if (o.spike) out.push(Object.assign({ a: at(0.62), b, ra: th * 0.9, rb: 0.25, col, k: 1.4 }, o.m ? { m: 1 } : {}));
    return out;
  };
  const fang = (x, y, z) => ({ g: 'head', a: [x, y, z], b: [x - 0.5, y - 3.8, z + 0.3], ra: 1.15, rb: 0.2, col: '#ffffff', k: 0.4, m: 1 });
  const at = (Q, t) => { const f = Math.min(0.99999, Math.max(0, t)) * (Q.length - 1), i = Math.floor(f), u = f - i, q = (j) => Q[Math.max(0, Math.min(Q.length - 1, j))], a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); return b.map((_, n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u * u + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * u * u * u)); };
  // resample a curve so that steps are short where it bends or swells and long where it runs straight; keeps the curve parameter in [4]
  const fit = (f, n, t0 = 0, t1 = 1) => { const M = 160, R = Array.from({ length: M + 1 }, (_, i) => f(t0 + (t1 - t0) * i / M)), W = [0]; const dv = (i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(M, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L, (b[3] - a[3]) / L]; };
    let len = 0; for (let i = 1; i <= M; i++) len += Math.hypot(...[0, 1, 2].map((k) => R[i][k] - R[i - 1][k])); for (let i = 1; i <= M; i++) { const a = dv(i - 1), b = dv(i), l = Math.hypot(...[0, 1, 2].map((k) => R[i][k] - R[i - 1][k])); W.push(W[i - 1] + Math.sqrt((Math.hypot(...a.map((v, k) => v - b[k])) + 0.4 * l / len) * l / len)); }
    let j = 0; return Array.from({ length: n + 1 }, (_, i) => { const w = W[M] * i / n; while (j < M - 1 && W[j + 1] < w) j++; const u = Math.min(1, (w - W[j]) / (W[j + 1] - W[j] || 1)), t = t0 + (t1 - t0) * (j + u) / M; return [...f(t).slice(0, 4), t]; }); };
  const run = (Q, n, t0 = 0, t1 = 1) => fit((t) => at(Q, t), n, t0, t1);
  // the breaker: one smooth tapering hook of water with a foam tip (short even steps, so its outline is a true curve)
  const wv = run([[14, 45, 0, 5], [3, 51, 0, 8], [-5, 63, 0, 7.8], [-11, 76, 0, 6.2], [-20, 83, 0, 4.6], [-29, 79, 0, 3], [-32, 69, 0, 0.5]], 18), breaker = [];
  wv.slice(1).forEach((q, i) => { const p = wv[i]; breaker.push({ g: p[4] < 0.48 ? 'wave' : 'curl', a: p.slice(0, 3), b: q.slice(0, 3), ra: p[3], rb: Math.max(q[3], p[3] - 0.85 * Math.hypot(p[0] - q[0], p[1] - q[1])), col: WATER, k: i ? 2 : 1 }); });
  const root = breaker.filter((p) => p.g === 'wave').map((p) => ({ ...p, paint: 1, ra: p.ra + 0.8, rb: p.rb + 0.8 })); // keeps the back stripe off the water
  for (let i = 0; i + 1 < wv.length; i++) if (wv[i][4] > 0.7) breaker.push({ g: 'curl', paint: 1, a: wv[i].slice(0, 3), b: wv[i + 1].slice(0, 3), ra: wv[i][3] + 1.6, rb: wv[i + 1][3] + 1.6, col: FOAM });
  // idle: swimming — tail stalk and crescent sweep with a lag, long pectoral blades flap, the breaker rocks and its lip curls, head nods
  const G = (g, ps) => ps.map((p) => Object.assign(p, { g })); // tag generated parts with an animation group
  const ANIM = {
    head: { piv: [-34, 41, 0], ax: 'z', amp: 0.055 }, pec: { piv: [-28, 31, 9], ax: 'x', amp: 0.32, ph: 0.5 },
    wave: { piv: [0, 55, 0], ax: 'z', amp: 0.09 }, curl: { piv: [-9, 71, 0], ax: 'z', amp: 0.17, ph: -0.6, up: 'wave' },
    tail: { piv: [43, 47, 0], ax: 'y', amp: 0.32, ph: 0.4 }, fluke: { piv: [52, 51, 0], ax: 'y', amp: 0.38, ph: -0.2, up: 'tail' },
    jaw: { piv: [-46, 36, 0], ax: 'z', amp: 0, up: 'head' }, // still in the idle loop, opens in the clips
  };
  // atk: fang snap — body arches and drives forward, snout up and jaw dropped wide, both pectoral blades swept back like a diving hawk, tail kicked up
  const ATK = {
    body: { piv: [0, 40, 0], ax: 'z', amp: 0.2 }, head: { piv: [-34, 41, 0], ax: 'z', amp: -0.42, d: 0.04, up: 'body' },
    jaw: { piv: [-46, 36, 0], ax: 'z', amp: 0.75, d: 0.05, up: 'head' }, pec: { piv: [-28, 31, 9], ax: 'z', amp: 0.5, up: 'body', d: 0.07 },
    wave: { piv: [0, 55, 0], ax: 'z', amp: -0.2, d: 0.08, up: 'body' }, curl: { piv: [-9, 71, 0], ax: 'z', amp: -0.35, d: 0.15, up: 'wave' },
    tail: { piv: [43, 47, 0], ax: 'z', amp: 0.35, d: 0.05, up: 'body' }, fluke: { piv: [52, 51, 0], ax: 'z', amp: 0.46, d: 0.14, up: 'tail' },
  };
  // cast: breaker drop — rears up, the tall wave on its back topples forward over the head, blades flung wide like wings, tail curled under
  const CAST = {
    body: { piv: [0, 40, 0], ax: 'z', amp: -0.42 }, head: { piv: [-34, 41, 0], ax: 'z', amp: 0.2, up: 'body', d: 0.06 },
    jaw: { piv: [-46, 36, 0], ax: 'z', amp: 0.44, up: 'head', d: 0.08 }, pec: { piv: [-28, 31, 9], ax: 'x', amp: -0.55, up: 'body', d: 0.04 },
    wave: { piv: [0, 55, 0], ax: 'z', amp: 0.45, d: 0.07, up: 'body' }, curl: { piv: [-9, 71, 0], ax: 'z', amp: 0.12, d: 0.16, up: 'wave' },
    tail: { piv: [43, 47, 0], ax: 'z', amp: 0.4, up: 'body', d: 0.06 }, fluke: { piv: [52, 51, 0], ax: 'z', amp: 0.4, d: 0.17, up: 'tail' },
  };
  for (const a of Object.values(ANIM)) a.bias = -a.amp * Math.sin(a.ph || 0); // phase 0 = the still pose
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 66, cx: -6, anim: ANIM, atk: ATK, cast: CAST, parts: [
    // body: lean, long, slight S
    { g: 'body', c: [-26, 40, 0], r: [18, 13.5, 12], rot: [0, 0, 0.05], col: MAIN, k: 4 },
    { g: 'body', c: [2, 39, 0], r: [22, 12, 11], rot: [0, 0, -0.02], col: MAIN, k: 8 },
    { g: 'body', c: [26, 42, 0], r: [16, 8.5, 7.6], rot: [0, 0, 0.18], col: MAIN, k: 7 },
    { g: 'tail', a: [38, 45, 0], b: [54, 52, 0], ra: 6, rb: 3, col: MAIN, k: 5 },
    // head: pointed wedge, heavy jaw
    { g: 'head', c: [-46, 41, 0], r: [15, 10, 9.5], rot: [0, 0, 0.1], col: MAIN, k: 6 },
    { g: 'head', a: [-52, 41.5, 0], b: [-71, 39.5, 0], ra: 7, rb: 2.1, col: MAIN, k: 4 },
    { g: 'jaw', a: [-46, 35, 0], b: [-64, 36.2, 0], ra: 5, rb: 2, col: MAIN, k: 3 },
    fang(-64, 37.2, 3), fang(-58.5, 36.6, 5), fang(-53, 36.2, 6.4),
    // the breaker dorsal: a tall wave rising from the back, arching and curling forward, foam along the lip
    ...breaker,
    // water-crescent tail, bigger
    ...G('fluke', leaf([51, 52, 0], [71, 78, 0], 5.6, 1.9, WATER, { spike: 1 })),
    ...G('fluke', leaf([51, 49, 0], [68, 30, 0], 4.6, 1.8, WATER, { spike: 1 })),
    // long sickle pectoral blades
    ...G('pec', leaf([-28, 31, 9], [-4, 5, 23], 5, 1.9, MAIN, { spike: 1, roll: 1.1, m: 1 })),
    // eyes: narrower
    { g: 'head', c: [-52, 44, 7.2], r: [4.4, 3.2, 2.7], col: '#ffffff', k: 0.6, m: 1 },
    // paint: dark back, pale underside, iris, slit pupil, lid, nostril, mouth, gills, silver flank stripe
    { g: 'body', paint: 1, c: [-8, 50, 7.4], r: [54, 4.4, 4.2], rot: [0, 0, 0.02], col: DARK, m: 1 },
    { g: 'body', paint: 1, c: [-16, 27, 0], r: [54, 5.4, 12], rot: [0, 0, 0.04], col: BELLY },
    { g: 'head', paint: 1, c: [-53, 44, 9.4], r: [2.7, 2.8, 2], col: IRIS, m: 1 },
    { g: 'head', paint: 1, c: [-53.4, 44, 10.2], r: [0.9, 2.5, 1.6], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-51.5, 47.6, 8.4], r: [6, 2.5, 4], rot: [0, 0, -0.28], col: DARK, m: 1 },
    { g: 'head', paint: 1, c: [-67, 42.2, 2.8], r: [1.1, 0.7, 1], col: INK, m: 1 },
    { g: 'head', paint: 1, a: [-70, 38, 1.2], b: [-49, 36.2, 8.2], ra: 0.75, rb: 0.65, col: INK, m: 1 },
    { g: 'body', paint: 1, a: [-35, 47, 11.4], b: [-36.5, 36, 12], ra: 0.8, rb: 0.7, col: DARK, m: 1 },
    { g: 'body', paint: 1, a: [-31, 47.5, 11.8], b: [-32.5, 36, 12.3], ra: 0.8, rb: 0.7, col: DARK, m: 1 },
    { g: 'body', paint: 1, a: [-27, 48, 12], b: [-28.5, 36, 12.4], ra: 0.8, rb: 0.7, col: DARK, m: 1 },
    { g: 'body', paint: 1, a: [-22, 40.5, 12.2], b: [48, 49.6, 5], ra: 2.2, rb: 1.1, col: FOAM, m: 1 },
    { g: 'jaw', paint: 1, c: [-55, 38, 0], r: [8, 2, 3.5], col: MOUTH }, // inside of the mouth, buried until the jaw opens
    ...root,
  ] };
})();
