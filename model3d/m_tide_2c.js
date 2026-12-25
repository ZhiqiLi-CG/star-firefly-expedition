// tide_2c 碎渊巨鲨 — line concept: a shark whose fins are living breaking waves. Stage c: a giant breaching diagonally out
// of the whirlpool its wave-tail has spun, jaws gaping upward; the breaker on its back is now a towering crest curling
// towards its head, sickle pectorals spread like wings. Units: forward is -x, y up (feet at 0), z towards the viewer.
(function () {
  const MAIN = '#14867f', DARK = '#0a5256', WATER = '#62e6f2', FOAM = '#ffffff', BELLY = '#e8fbf2', IRIS = '#ffd04a', MOUTH = '#5a1830', INK = '#10183a';
  const orient = (d, roll) => { const L = Math.hypot(...d), u = d.map((v) => v / L); return [roll || 0, -Math.asin(u[2]), Math.atan2(u[1], u[0])]; };
  const leaf = (a, b, w, th, col, o) => {
    o = o || {}; const d = [0, 1, 2].map((i) => b[i] - a[i]), L = Math.hypot(...d), at = (f) => a.map((v, i) => v + d[i] * f);
    const out = [Object.assign({ c: at(0.45), r: [L * (o.spike ? 0.5 : 0.56), w, th], rot: orient(d, o.roll), col, k: o.k || 1.8 }, o.m ? { m: 1 } : {})];
    if (o.spike) out.push(Object.assign({ a: at(0.62), b, ra: th * 0.9, rb: 0.25, col, k: 1.4 }, o.m ? { m: 1 } : {}));
    return out;
  };
  // body axis: breaching up-left at ~42°; F = forward (towards the head), N = dorsal normal (up-right)
  const F = [-0.74, 0.67], N = [0.67, 0.74], R = -0.74;
  const P = (x, y, f, n) => [x + F[0] * f + N[0] * n, y + F[1] * f + N[1] * n];
  const fang = (p, dir, z, len) => ({ a: [p[0], p[1], z], b: [p[0] + dir[0] * len, p[1] + dir[1] * len, z + 0.2], ra: 1.5, rb: 0.2, col: '#ffffff', k: 0.4, m: 1 });
  // fangs rooted on the jaw rims: upper along the snout's underside, lower along the jaw's top edge
  const rim = (a, b, ra, rb, nrm, t) => { const r = ra + (rb - ra) * t, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, o = r * 0.8 - 0.8; return [[x + nrm[0] * o, y + nrm[1] * o], r * 0.6]; };
  const upper = [0.3, 0.55, 0.8].map((t, i) => { const [p, z] = rim([-51, 99], [-69, 114], 8.5, 2.4, [-0.64, -0.77], t); return fang(p, [-0.2, -0.98], z, [6.6, 5.8, 4.4][i]); });
  const lower = [0.55, 0.82].map((t, i) => { const [p, z] = rim([-42, 85], [-60, 82], 7, 2.6, [-0.164, 0.986], t); return fang(p, [0.12, 0.99], z, [5.4, 4.4][i]); });
  // whirlpool foam spiral painted on the floor disc
  const spiral = [];
  { let prev = null; for (let i = 0; i <= 7; i++) { const f = i / 7, a = 0.6 + f * 4.6, r = 34 - f * 24, p = [26 + Math.cos(a) * r, 4.2 + f * 0.8, Math.sin(a) * r * 0.9]; if (prev) spiral.push({ paint: 1, a: prev, b: p, ra: 2.2, rb: 2, col: FOAM }); prev = p; } }
  const eye = P(-46, 94, 5, 4.4);
  const at = (Q, t) => { const f = Math.min(0.99999, Math.max(0, t)) * (Q.length - 1), i = Math.floor(f), u = f - i, q = (j) => Q[Math.max(0, Math.min(Q.length - 1, j))], a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); return b.map((_, n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u * u + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * u * u * u)); };
  // resample a curve so that steps are short where it bends or swells and long where it runs straight; keeps the curve parameter in [4]
  const fit = (f, n, t0 = 0, t1 = 1) => { const M = 160, R = Array.from({ length: M + 1 }, (_, i) => f(t0 + (t1 - t0) * i / M)), W = [0]; const dv = (i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(M, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L, (b[3] - a[3]) / L]; };
    let len = 0; for (let i = 1; i <= M; i++) len += Math.hypot(...[0, 1, 2].map((k) => R[i][k] - R[i - 1][k])); for (let i = 1; i <= M; i++) { const a = dv(i - 1), b = dv(i), l = Math.hypot(...[0, 1, 2].map((k) => R[i][k] - R[i - 1][k])); W.push(W[i - 1] + Math.sqrt((Math.hypot(...a.map((v, k) => v - b[k])) + 0.4 * l / len) * l / len)); }
    let j = 0; return Array.from({ length: n + 1 }, (_, i) => { const w = W[M] * i / n; while (j < M - 1 && W[j + 1] < w) j++; const u = Math.min(1, (w - W[j]) / (W[j + 1] - W[j] || 1)), t = t0 + (t1 - t0) * (j + u) / M; return [...f(t).slice(0, 4), t]; }); };
  const run = (Q, n, t0 = 0, t1 = 1) => fit((t) => at(Q, t), n, t0, t1);
  // the breaker: one smooth tapering hook of water with a foam tip (short even steps, so its outline is a true curve)
  const wv = run([[-16, 9, 7], [-5, 24, 12.5], [5, 38, 11], [10, 51, 8.4], [20, 58, 6.2], [30, 53, 4], [33, 41, 0.6]].map(([f, n, r]) => [...P(-16, 66, f, n), 0, r]), 18), breaker = [];
  wv.slice(1).forEach((q, i) => { const p = wv[i]; breaker.push({ g: p[4] < 0.48 ? 'wave' : 'curl', a: p.slice(0, 3), b: q.slice(0, 3), ra: p[3], rb: Math.max(q[3], p[3] - 0.85 * Math.hypot(p[0] - q[0], p[1] - q[1])), col: WATER, k: i ? 2 : 1 }); });
  const root = breaker.filter((p) => p.g === 'wave').map((p) => ({ ...p, paint: 1, ra: p.ra + 0.8, rb: p.rb + 0.8 })); // keeps the back stripe off the water
  for (let i = 0; i + 1 < wv.length; i++) if (wv[i][4] > 0.7) breaker.push({ g: 'curl', paint: 1, a: wv[i].slice(0, 3), b: wv[i + 1].slice(0, 3), ra: wv[i][3] + 1.6, rb: wv[i + 1][3] + 1.6, col: FOAM });
  // idle: breaching — jaws open and close on a nodding head, the towering breaker rocks and its lip curls, the pectoral beats,
  // the tail fin thrashes, splash crown flickers and the foam spiral swirls back and forth; body and water disc stay put
  const G = (g, ps) => ps.map((p) => Object.assign(p, { g })); // tag generated parts with an animation group
  const ANIM = {
    head: { piv: [-35, 84, 0], ax: 'z', amp: 0.06 }, jaw: { piv: [-42, 86, 0], ax: 'z', amp: 0.1, ph: -1, up: 'head' },
    wave: { piv: [...P(-16, 66, 0, 20), 0], ax: 'z', amp: 0.08 }, curl: { piv: [...P(-16, 66, 7, 44), 0], ax: 'z', amp: 0.16, ph: -0.6, up: 'wave' },
    pec: { piv: [-22, 60, 13], ax: 'x', amp: 0.24, ph: 0.5 }, fluke: { piv: [38, 6, 0], ax: 'y', amp: 0.4 },
    splash: { piv: [34, 4, 0], ax: 'z', amp: 0.12, f: 2, ph: 0.8 }, swirl: { piv: [26, 4, 0], ax: 'y', amp: 0.35, ph: -0.4 },
    mouth: { piv: [-42, 86, 0], ax: 'z', amp: 0, up: 'head' }, // still in the idle loop, follows the jaw half-way in the clips
  };
  // atk: abyss bite — the giant falls forward out of the whirlpool, snout up and jaw dropped to a full gape, pectoral hooking in, water exploding
  const W = [...P(-16, 66, 0, 20), 0], C = [...P(-16, 66, 7, 44), 0];
  const ATK = {
    body: { piv: [34, 8, 0], ax: 'z', amp: 0.18 }, head: { piv: [-35, 84, 0], ax: 'z', amp: -0.06, d: 0.02, up: 'body' },
    jaw: { piv: [-42, 86, 0], ax: 'z', amp: 0.6, d: 0.05, up: 'head' }, mouth: { piv: [-42, 86, 0], ax: 'z', amp: 0.28, d: 0.05, up: 'head' }, pec: { piv: [-22, 60, 13], ax: 'z', amp: -0.35, up: 'body', d: 0.06 },
    wave: { piv: W, ax: 'z', amp: -0.2, d: 0.08, up: 'body' }, curl: { piv: C, ax: 'z', amp: -0.3, d: 0.15, up: 'wave' },
    fluke: { piv: [38, 6, 0], ax: 'z', amp: 0.4, d: 0.12 }, splash: { piv: [34, 4, 0], ax: 'z', amp: -0.25, d: 0.16 }, swirl: { piv: [26, 4, 0], ax: 'y', amp: 0.8, d: 0.18 },
  };
  // cast: towering breaker — the body heaves upright, head bowed, the giant crest topples right over it towards the enemy, pectoral thrust out at the foe, whirlpool spinning
  const CAST = {
    body: { piv: [34, 8, 0], ax: 'z', amp: -0.2 }, head: { piv: [-35, 84, 0], ax: 'z', amp: 0.35, up: 'body', d: 0.05 },
    jaw: { piv: [-42, 86, 0], ax: 'z', amp: -0.1, up: 'head' }, mouth: { piv: [-42, 86, 0], ax: 'z', amp: 0, up: 'head' }, pec: { piv: [-22, 60, 13], ax: 'z', amp: -1, up: 'body', d: 0.06 },
    wave: { piv: W, ax: 'z', amp: 0.55, d: 0.07, up: 'body' }, curl: { piv: C, ax: 'z', amp: 0.45, d: 0.16, up: 'wave' },
    fluke: { piv: [38, 6, 0], ax: 'y', amp: 0.7, d: 0.1 }, splash: { piv: [34, 4, 0], ax: 'z', amp: 0.3, d: 0.13 }, swirl: { piv: [26, 4, 0], ax: 'y', amp: -1, d: 0.16 },
  };
  for (const a of Object.values(ANIM)) a.bias = -a.amp * Math.sin(a.ph || 0); // phase 0 = the still pose
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 66, cx: -6, anim: ANIM, atk: ATK, cast: CAST, parts: [
    // whirlpool: a low water dome on the floor + a splash crown where the tail enters
    { c: [26, 2, 0], r: [42, 3.6, 36], col: WATER, k: 2 },
    ...G('splash', leaf([30, 4, 6], [24, 22, 16], 4, 1.8, WATER, { k: 2 })),
    ...G('splash', leaf([42, 4, -2], [54, 20, -8], 4, 1.8, WATER, { k: 2 })),
    ...G('splash', leaf([30, 4, -8], [22, 18, -20], 3.6, 1.8, WATER, { k: 2 })),
    // body breaching diagonally: tail stalk → rear → belly → deep chest → shoulders
    { g: 'body', a: [36, 6, 0], b: [22, 24, 0], ra: 5, rb: 9, col: MAIN, k: 5 },
    { g: 'body', c: [12, 37, 0], r: [18, 11, 10.5], rot: [0, 0, R], col: MAIN, k: 7 },
    { g: 'body', c: [-4, 53, 0], r: [24, 16, 14], rot: [0, 0, R], col: MAIN, k: 8 },
    { g: 'body', c: [-20, 68, 0], r: [22, 19, 17], rot: [0, 0, R], col: MAIN, k: 8 },
    { g: 'body', c: [-33, 81, 0], r: [15, 14, 13], rot: [0, 0, R], col: MAIN, k: 7 },
    // water tail fin thrashing in the swirl
    ...G('fluke', leaf([38, 6, 0], [60, 26, 0], 6, 2, WATER, { spike: 1 })),
    ...G('fluke', leaf([38, 5, 0], [58, 5, 0], 4, 1.8, WATER, { spike: 1 })),
    // shark head: snout raised, jaw dropped open beneath it
    { g: 'head', c: [-46, 94, 0], r: [17, 11.5, 11], rot: [0, 0, -0.6], col: MAIN, k: 6 },
    { g: 'head', a: [-51, 99, 0], b: [-69, 114, 0], ra: 8.5, rb: 2.4, col: MAIN, k: 4 },
    { g: 'jaw', a: [-42, 85, 0], b: [-60, 82, 0], ra: 7, rb: 2.6, col: MAIN, k: 3 },
    { g: 'mouth', c: [-54, 92, 0], r: [12, 6.5, 7.6], rot: [0, 0, 0.5], col: MOUTH, k: 1.2 },
    ...G('head', upper), ...G('jaw', lower),
    // heavy brow over the eye (near side only)
    { g: 'head', a: [eye[0] - 5.4, eye[1] + 6.2, 8.4], b: [eye[0] + 6, eye[1] + 1.4, 9.6], ra: 1.8, rb: 2.8, col: DARK, k: 2 },
    // the towering breaker on its back: a broad sail standing out of the spine, rising, then curling forward towards the head
    ...breaker,
    // sickle pectoral thrust forward (near side; the far one hides behind the chest)
    ...G('pec', leaf([-22, 60, 13], [-50, 28, 32], 8, 2.2, MAIN, { spike: 1, roll: 0.9 })),
    // eyes
    { g: 'head', c: [eye[0], eye[1], 8.8], r: [4.6, 3.3, 2.8], rot: [0, 0, -0.5], col: '#ffffff', k: 0.6, m: 1 },
    // paint: dark back (flanks), pale belly + throat, iris, slit pupil, lid, nostril, gills, silver flank stripe, floor spiral
    { g: 'body', paint: 1, c: [0, 72, 8], r: [36, 4.4, 5], rot: [0, 0, R], col: DARK, m: 1 },
    { g: 'body', paint: 1, c: [-18, 47, 0], r: [32, 5.6, 13], rot: [0, 0, R], col: BELLY },
    { g: 'jaw', paint: 1, c: [-52, 88, 0], r: [11, 3.4, 7.6], rot: [0, 0, 0.36], col: BELLY },
    { g: 'head', paint: 1, c: [eye[0] - 0.8, eye[1] - 0.2, 11], r: [2.8, 2.8, 2], col: IRIS, m: 1 },
    { g: 'head', paint: 1, c: [eye[0] - 1.2, eye[1] - 0.2, 11.8], r: [0.9, 2.5, 1.6], rot: [0, 0, -0.5], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [eye[0] + 1.2, eye[1] + 3.2, 10], r: [6.4, 2.6, 4], rot: [0, 0, -0.75], col: DARK, m: 1 },
    { g: 'head', paint: 1, c: [-66, 110, 3.4], r: [1.3, 0.8, 1.2], col: INK, m: 1 },
    ...[0, 4.4, 8.8].map((s) => { const c = P(-38, 79, -s, 0); return { g: 'body', paint: 1, a: [c[0] - N[0] * 5.5, c[1] - N[1] * 5.5, 13.4], b: [c[0] + N[0] * 5.5, c[1] + N[1] * 5.5, 12.6], ra: 1, rb: 0.9, col: DARK, m: 1 }; }),
    { g: 'body', paint: 1, a: [-24, 72, 15.4], b: [14, 34, 10], ra: 2.6, rb: 1.4, col: FOAM, m: 1 },
    ...G('swirl', spiral),
    ...root,
  ] };
})();
