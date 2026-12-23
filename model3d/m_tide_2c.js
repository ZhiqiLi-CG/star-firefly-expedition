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
  const crest = (pts, ws, th, col) => pts.slice(0, -1).map((p, i) => { const q = pts[i + 1], d = [q[0] - p[0], q[1] - p[1], 0], L = Math.hypot(...d);
    return { c: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], r: [L * 0.72, ws[i], th], rot: orient(d, 0), col, k: 2.2 }; });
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
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 66, cx: -6, parts: [
    // whirlpool: a low water dome on the floor + a splash crown where the tail enters
    { c: [26, 2, 0], r: [42, 3.6, 36], col: WATER, k: 2 },
    ...leaf([30, 4, 6], [24, 22, 16], 4, 1.8, WATER, { k: 2 }),
    ...leaf([42, 4, -2], [54, 20, -8], 4, 1.8, WATER, { k: 2 }),
    ...leaf([30, 4, -8], [22, 18, -20], 3.6, 1.8, WATER, { k: 2 }),
    // body breaching diagonally: tail stalk → rear → belly → deep chest → shoulders
    { a: [36, 6, 0], b: [22, 24, 0], ra: 5, rb: 9, col: MAIN, k: 5 },
    { c: [12, 37, 0], r: [18, 11, 10.5], rot: [0, 0, R], col: MAIN, k: 7 },
    { c: [-4, 53, 0], r: [24, 16, 14], rot: [0, 0, R], col: MAIN, k: 8 },
    { c: [-20, 68, 0], r: [22, 19, 17], rot: [0, 0, R], col: MAIN, k: 8 },
    { c: [-33, 81, 0], r: [15, 14, 13], rot: [0, 0, R], col: MAIN, k: 7 },
    // water tail fin thrashing in the swirl
    ...leaf([38, 6, 0], [60, 26, 0], 6, 2, WATER, { spike: 1 }),
    ...leaf([38, 5, 0], [58, 5, 0], 4, 1.8, WATER, { spike: 1 }),
    // shark head: snout raised, jaw dropped open beneath it
    { c: [-46, 94, 0], r: [17, 11.5, 11], rot: [0, 0, -0.6], col: MAIN, k: 6 },
    { a: [-51, 99, 0], b: [-69, 114, 0], ra: 8.5, rb: 2.4, col: MAIN, k: 4 },
    { a: [-42, 85, 0], b: [-60, 82, 0], ra: 7, rb: 2.6, col: MAIN, k: 3 },
    { c: [-54, 92, 0], r: [12, 6.5, 7.6], rot: [0, 0, 0.5], col: MOUTH, k: 1.2 },
    ...upper, ...lower,
    // heavy brow over the eye (near side only)
    { a: [eye[0] - 5.4, eye[1] + 6.2, 8.4], b: [eye[0] + 6, eye[1] + 1.4, 9.6], ra: 1.8, rb: 2.8, col: DARK, k: 2 },
    // the towering breaker on its back: a broad sail standing out of the spine, rising, then curling forward towards the head
    { c: [...P(-16, 66, -2, 21), 0], r: [26, 10, 2.4], rot: [0, 0, R], col: WATER, k: 2.4 },
    { c: [...P(-16, 66, 4, 34), 0], r: [11, 15, 2.4], rot: [0, 0, R + 0.3], col: WATER, k: 2.6 },
    ...crest([P(-16, 66, 7, 45), P(-16, 66, 13, 52), P(-16, 66, 22, 53), P(-16, 66, 29, 48), P(-16, 66, 31, 41)], [7, 5.6, 4.2, 3], 2.4, WATER),
    { c: [...P(-16, 66, 17, 54.5), 0], r: [8, 3, 3], rot: [0, 0, R], col: FOAM, k: 1.6 },
    { c: [...P(-16, 66, 31, 43), 0], r: [2.8, 2.8, 2.8], col: FOAM, k: 1.2 },
    // sickle pectoral thrust forward (near side; the far one hides behind the chest)
    ...leaf([-22, 60, 13], [-50, 28, 32], 8, 2.2, MAIN, { spike: 1, roll: 0.9 }),
    // eyes
    { c: [eye[0], eye[1], 8.8], r: [4.6, 3.3, 2.8], rot: [0, 0, -0.5], col: '#ffffff', k: 0.6, m: 1 },
    // paint: dark back (flanks), pale belly + throat, iris, slit pupil, lid, nostril, gills, silver flank stripe, floor spiral
    { paint: 1, c: [0, 72, 8], r: [36, 4.4, 5], rot: [0, 0, R], col: DARK, m: 1 },
    { paint: 1, c: [-18, 47, 0], r: [32, 5.6, 13], rot: [0, 0, R], col: BELLY },
    { paint: 1, c: [-52, 88, 0], r: [11, 3.4, 7.6], rot: [0, 0, 0.36], col: BELLY },
    { paint: 1, c: [eye[0] - 0.8, eye[1] - 0.2, 11], r: [2.8, 2.8, 2], col: IRIS, m: 1 },
    { paint: 1, c: [eye[0] - 1.2, eye[1] - 0.2, 11.8], r: [0.9, 2.5, 1.6], rot: [0, 0, -0.5], col: INK, m: 1 },
    { paint: 1, c: [eye[0] + 1.2, eye[1] + 3.2, 10], r: [6.4, 2.6, 4], rot: [0, 0, -0.75], col: DARK, m: 1 },
    { paint: 1, c: [-66, 110, 3.4], r: [1.3, 0.8, 1.2], col: INK, m: 1 },
    ...[0, 4.4, 8.8].map((s) => { const c = P(-38, 79, -s, 0); return { paint: 1, a: [c[0] - N[0] * 5.5, c[1] - N[1] * 5.5, 13.4], b: [c[0] + N[0] * 5.5, c[1] + N[1] * 5.5, 12.6], ra: 1, rb: 0.9, col: DARK, m: 1 }; }),
    { paint: 1, a: [-24, 72, 15.4], b: [14, 34, 10], ra: 2.6, rb: 1.4, col: FOAM, m: 1 },
    ...spiral,
  ] };
})();
