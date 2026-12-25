// tide_2a 鳞闪鱼 — line concept: a shark whose fins are living breaking waves. Stage a: a small, big-headed young
// shark with a little curling wave for a dorsal fin, a water-crescent tail and the line's silver flank stripe.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Same span for the whole line.
(function () {
  const MAIN = '#14867f', DARK = '#0a5256', WATER = '#62e6f2', FOAM = '#ffffff', BELLY = '#e8fbf2', IRIS = '#ffd04a', INK = '#10183a';
  const orient = (d, roll) => { const L = Math.hypot(...d), u = d.map((v) => v / L); return [roll || 0, -Math.asin(u[2]), Math.atan2(u[1], u[0])]; };
  // flat leaf between a and b (half-width w, thickness th), optionally finished with a spike
  const leaf = (a, b, w, th, col, o) => {
    o = o || {}; const d = [0, 1, 2].map((i) => b[i] - a[i]), L = Math.hypot(...d), at = (f) => a.map((v, i) => v + d[i] * f);
    const out = [Object.assign({ c: at(0.45), r: [L * (o.spike ? 0.5 : 0.56), w, th], rot: orient(d, o.roll), col, k: o.k || 1.8 }, o.m ? { m: 1 } : {})];
    if (o.spike) out.push(Object.assign({ a: at(0.62), b, ra: th * 0.9, rb: 0.25, col, k: 1.4 }, o.m ? { m: 1 } : {}));
    return out;
  };
  const at = (Q, t) => { const f = Math.min(0.99999, Math.max(0, t)) * (Q.length - 1), i = Math.floor(f), u = f - i, q = (j) => Q[Math.max(0, Math.min(Q.length - 1, j))], a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); return b.map((_, n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u * u + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * u * u * u)); };
  // resample a curve so that steps are short where it bends or swells and long where it runs straight; keeps the curve parameter in [4]
  const fit = (f, n, t0 = 0, t1 = 1) => { const M = 160, R = Array.from({ length: M + 1 }, (_, i) => f(t0 + (t1 - t0) * i / M)), W = [0]; const dv = (i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(M, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L, (b[3] - a[3]) / L]; };
    let len = 0; for (let i = 1; i <= M; i++) len += Math.hypot(...[0, 1, 2].map((k) => R[i][k] - R[i - 1][k])); for (let i = 1; i <= M; i++) { const a = dv(i - 1), b = dv(i), l = Math.hypot(...[0, 1, 2].map((k) => R[i][k] - R[i - 1][k])); W.push(W[i - 1] + Math.sqrt((Math.hypot(...a.map((v, k) => v - b[k])) + 0.4 * l / len) * l / len)); }
    let j = 0; return Array.from({ length: n + 1 }, (_, i) => { const w = W[M] * i / n; while (j < M - 1 && W[j + 1] < w) j++; const u = Math.min(1, (w - W[j]) / (W[j + 1] - W[j] || 1)), t = t0 + (t1 - t0) * (j + u) / M; return [...f(t).slice(0, 4), t]; }); };
  const run = (Q, n, t0 = 0, t1 = 1) => fit((t) => at(Q, t), n, t0, t1);
  // the breaker: one smooth tapering hook of water with a foam tip (short even steps, so its outline is a true curve)
  const wv = run([[10, 33, 0, 3.2], [3, 37, 0, 5.2], [-2.5, 43.5, 0, 5], [-7, 50.5, 0, 3.8], [-13, 53, 0, 2.7], [-18, 50, 0, 1.8], [-19, 44, 0, 0.4]], 18), breaker = [];
  wv.slice(1).forEach((q, i) => { const p = wv[i]; breaker.push({ g: p[4] < 0.48 ? 'wave' : 'curl', a: p.slice(0, 3), b: q.slice(0, 3), ra: p[3], rb: Math.max(q[3], p[3] - 0.85 * Math.hypot(p[0] - q[0], p[1] - q[1])), col: WATER, k: i ? 2 : 1 }); });
  const root = breaker.filter((p) => p.g === 'wave').map((p) => ({ ...p, paint: 1, ra: p.ra + 0.8, rb: p.rb + 0.8 })); // keeps the back stripe off the water
  for (let i = 0; i + 1 < wv.length; i++) if (wv[i][4] > 0.7) breaker.push({ g: 'curl', paint: 1, a: wv[i].slice(0, 3), b: wv[i + 1].slice(0, 3), ra: wv[i][3] + 1.6, rb: wv[i + 1][3] + 1.6, col: FOAM });
  // idle: swimming — tail stalk and crescent sweep with a lag, pectorals flap, the wave on the back rocks and curls, slight head nod
  const G = (g, ps) => ps.map((p) => Object.assign(p, { g })); // tag generated parts with an animation group
  const ANIM = {
    head: { piv: [-12, 27, 0], ax: 'z', amp: 0.05 }, pec: { piv: [-14, 20, 7], ax: 'x', amp: 0.38, ph: 0.5 },
    wave: { piv: [0, 38, 0], ax: 'z', amp: 0.1 }, curl: { piv: [-5, 46, 0], ax: 'z', amp: 0.18, ph: -0.6, up: 'wave' },
    tail: { piv: [22, 29.5, 0], ax: 'y', amp: 0.35, ph: 0.4 }, fluke: { piv: [28, 32, 0], ax: 'y', amp: 0.4, ph: -0.2, up: 'tail' },
    jaw: { piv: [-20, 22, 0], ax: 'z', amp: 0, up: 'head' }, // still in the idle loop, opens in the clips
  };
  // atk: nip — the whole little body bucks: tail kicks up, nose dives at the enemy with the mouth open
  const ATK = {
    body: { piv: [0, 27, 0], ax: 'z', amp: 0.38 }, head: { piv: [-12, 27, 0], ax: 'z', amp: -0.3, d: 0.04, up: 'body' },
    jaw: { piv: [-20, 22, 0], ax: 'z', amp: 0.66, d: 0.06, up: 'head' }, pec: { piv: [-14, 20, 7], ax: 'z', amp: 0.5, up: 'body', d: 0.07 },
    wave: { piv: [0, 38, 0], ax: 'z', amp: -0.25, d: 0.09, up: 'body' }, curl: { piv: [-5, 46, 0], ax: 'z', amp: -0.35, d: 0.16, up: 'wave' },
    tail: { piv: [22, 29.5, 0], ax: 'z', amp: 0.35, d: 0.06, up: 'body' }, fluke: { piv: [28, 32, 0], ax: 'z', amp: 0.35, d: 0.14, up: 'tail' },
  };
  // cast: wave flick — sits up on its tail, the little wave on its back tips over the head, pectorals spread
  const CAST = {
    body: { piv: [0, 27, 0], ax: 'z', amp: -0.45 }, head: { piv: [-12, 27, 0], ax: 'z', amp: 0.1, up: 'body', d: 0.05 },
    jaw: { piv: [-20, 22, 0], ax: 'z', amp: 0.35, up: 'head', d: 0.07 }, pec: { piv: [-14, 20, 7], ax: 'x', amp: -0.35, up: 'body', d: 0.04 },
    wave: { piv: [0, 38, 0], ax: 'z', amp: 0.32, d: 0.07, up: 'body' }, curl: { piv: [-5, 46, 0], ax: 'z', amp: -0.12, d: 0.14, up: 'wave' },
    tail: { piv: [22, 29.5, 0], ax: 'z', amp: 0.4, up: 'body', d: 0.06 }, fluke: { piv: [28, 32, 0], ax: 'z', amp: 0.35, d: 0.16, up: 'tail' },
  };
  for (const a of Object.values(ANIM)) a.bias = -a.amp * Math.sin(a.ph || 0); // phase 0 = the still pose
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 66, cx: -6, anim: ANIM, atk: ATK, cast: CAST, parts: [
    // body: big head, short body
    { g: 'body', c: [-4, 26, 0], r: [16, 10.5, 9], col: MAIN, k: 4 },
    { g: 'body', c: [14, 28, 0], r: [11, 7, 6.5], rot: [0, 0, 0.15], col: MAIN, k: 7 },
    { g: 'tail', a: [20, 29, 0], b: [30, 33, 0], ra: 4.6, rb: 2.6, col: MAIN, k: 5 },
    { g: 'head', c: [-22, 27, 0], r: [13, 10.5, 9.5], rot: [0, 0, 0.08], col: MAIN, k: 6 },
    { g: 'head', a: [-26, 27, 0], b: [-37, 25, 0], ra: 7, rb: 3, col: MAIN, k: 4 },
    { g: 'jaw', a: [-20, 21.5, 0], b: [-32, 22, 0], ra: 5, rb: 2.5, col: MAIN, k: 3 },
    // the little wave dorsal: rises from the back and curls forward, white foam on the lip
    ...breaker,
    // water-crescent tail
    ...G('fluke', leaf([27, 33, 0], [43, 50, 0], 4.6, 1.7, WATER, { spike: 1 })),
    ...G('fluke', leaf([27, 31, 0], [40, 20, 0], 3.8, 1.6, WATER, { spike: 1 })),
    // small pectoral fins
    ...G('pec', leaf([-14, 20, 7], [-2, 8, 15], 3.6, 1.6, MAIN, { spike: 1, roll: 1.1, m: 1 })),
    // eyes: round and alert
    { g: 'head', c: [-24, 30, 7.6], r: [4.7, 4.2, 3], col: '#ffffff', k: 0.6, m: 1 },
    // paint: dark back, pale underside, iris, pupil, eye glint, nostril, mouth, gills, silver flank stripe
    { g: 'body', paint: 1, c: [6, 35, 5.6], r: [22, 3.4, 3.4], col: DARK, m: 1 },
    { g: 'body', paint: 1, c: [-12, 16.5, 0], r: [30, 4.6, 10], rot: [0, 0, 0.04], col: BELLY },
    { g: 'head', paint: 1, c: [-25, 29.6, 9.8], r: [3, 3.2, 2.2], col: IRIS, m: 1 },
    { g: 'head', paint: 1, c: [-25.6, 29.6, 10.7], r: [1.5, 2, 1.6], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-26.4, 31.4, 10.6], r: [0.8, 0.8, 1.4], col: '#ffffff', m: 1 },
    { g: 'head', paint: 1, c: [-35, 27.4, 3.2], r: [1, 0.7, 1], col: INK, m: 1 },
    { g: 'head', paint: 1, a: [-36.5, 23.6, 1.6], b: [-24, 23.2, 7.6], ra: 0.7, rb: 0.6, col: INK, m: 1 },
    { g: 'body', paint: 1, a: [-12, 33, 9], b: [-13, 25, 9.6], ra: 0.7, rb: 0.6, col: DARK, m: 1 },
    { g: 'body', paint: 1, a: [-9, 33, 9.2], b: [-10, 25, 9.8], ra: 0.7, rb: 0.6, col: DARK, m: 1 },
    { g: 'body', paint: 1, a: [-6, 27.5, 9.4], b: [24, 30.4, 5], ra: 1.9, rb: 1, col: FOAM, m: 1 },
    ...root,
  ] };
})();
