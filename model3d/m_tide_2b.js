// tide_2b 裂浪鲨 — line concept: a shark whose fins are living breaking waves. Stage b: longer and leaner, the wave on
// its back has grown into a tall breaker that splits the sea, long sickle pectoral blades, fangs, a bigger water tail.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Same span for the whole line.
(function () {
  const MAIN = '#14867f', DARK = '#0a5256', WATER = '#62e6f2', FOAM = '#ffffff', BELLY = '#e8fbf2', IRIS = '#ffd04a', INK = '#10183a';
  const orient = (d, roll) => { const L = Math.hypot(...d), u = d.map((v) => v / L); return [roll || 0, -Math.asin(u[2]), Math.atan2(u[1], u[0])]; };
  const leaf = (a, b, w, th, col, o) => {
    o = o || {}; const d = [0, 1, 2].map((i) => b[i] - a[i]), L = Math.hypot(...d), at = (f) => a.map((v, i) => v + d[i] * f);
    const out = [Object.assign({ c: at(0.45), r: [L * (o.spike ? 0.5 : 0.56), w, th], rot: orient(d, o.roll), col, k: o.k || 1.8 }, o.m ? { m: 1 } : {})];
    if (o.spike) out.push(Object.assign({ a: at(0.62), b, ra: th * 0.9, rb: 0.25, col, k: 1.4 }, o.m ? { m: 1 } : {}));
    return out;
  };
  const crest = (pts, ws, th, col) => pts.slice(0, -1).map((p, i) => { const q = pts[i + 1], d = [q[0] - p[0], q[1] - p[1], 0], L = Math.hypot(...d);
    return { c: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], r: [L * 0.72, ws[i], th], rot: orient(d, 0), col, k: 2.2 }; });
  const fang = (x, y, z) => ({ a: [x, y, z], b: [x - 0.5, y - 3.8, z + 0.3], ra: 1.15, rb: 0.2, col: '#ffffff', k: 0.4, m: 1 });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 66, cx: -6, parts: [
    // body: lean, long, slight S
    { c: [-26, 40, 0], r: [18, 13.5, 12], rot: [0, 0, 0.05], col: MAIN, k: 4 },
    { c: [2, 39, 0], r: [22, 12, 11], rot: [0, 0, -0.02], col: MAIN, k: 8 },
    { c: [26, 42, 0], r: [16, 8.5, 7.6], rot: [0, 0, 0.18], col: MAIN, k: 7 },
    { a: [38, 45, 0], b: [54, 52, 0], ra: 6, rb: 3, col: MAIN, k: 5 },
    // head: pointed wedge, heavy jaw
    { c: [-46, 41, 0], r: [15, 10, 9.5], rot: [0, 0, 0.1], col: MAIN, k: 6 },
    { a: [-52, 41.5, 0], b: [-71, 39.5, 0], ra: 7, rb: 2.1, col: MAIN, k: 4 },
    { a: [-46, 35, 0], b: [-64, 36.2, 0], ra: 5, rb: 2, col: MAIN, k: 3 },
    fang(-64, 37.2, 3), fang(-58.5, 36.6, 5), fang(-53, 36.2, 6.4),
    // the breaker dorsal: a tall wave rising from the back, arching and curling forward, foam along the lip
    { c: [2, 54, 0], r: [15, 6.5, 2], rot: [0, 0, 0.12], col: WATER, k: 2 },
    { c: [-5, 64, 0], r: [6.5, 10, 2], rot: [0, 0, 0.42], col: WATER, k: 2.4 },
    ...crest([[-10, 72], [-15, 80], [-23, 82], [-30, 78], [-32, 71]], [5.2, 4.2, 3.2, 2.4], 2, WATER),
    { c: [-19, 81.6, 0], r: [6, 2.4, 2.5], rot: [0, 0, 0.05], col: FOAM, k: 1.6 },
    { c: [-31, 73, 0], r: [2.2, 2.2, 2.2], col: FOAM, k: 1.2 },
    // water-crescent tail, bigger
    ...leaf([51, 52, 0], [71, 78, 0], 5.6, 1.9, WATER, { spike: 1 }),
    ...leaf([51, 49, 0], [68, 30, 0], 4.6, 1.8, WATER, { spike: 1 }),
    // long sickle pectoral blades
    ...leaf([-28, 31, 9], [-4, 5, 23], 5, 1.9, MAIN, { spike: 1, roll: 1.1, m: 1 }),
    // eyes: narrower
    { c: [-52, 44, 7.2], r: [4.4, 3.2, 2.7], col: '#ffffff', k: 0.6, m: 1 },
    // paint: dark back, pale underside, iris, slit pupil, lid, nostril, mouth, gills, silver flank stripe
    { paint: 1, c: [-8, 50, 7.4], r: [54, 4.4, 4.2], rot: [0, 0, 0.02], col: DARK, m: 1 },
    { paint: 1, c: [-16, 27, 0], r: [54, 5.4, 12], rot: [0, 0, 0.04], col: BELLY },
    { paint: 1, c: [-53, 44, 9.4], r: [2.7, 2.8, 2], col: IRIS, m: 1 },
    { paint: 1, c: [-53.4, 44, 10.2], r: [0.9, 2.5, 1.6], col: INK, m: 1 },
    { paint: 1, c: [-51.5, 47.6, 8.4], r: [6, 2.5, 4], rot: [0, 0, -0.28], col: DARK, m: 1 },
    { paint: 1, c: [-67, 42.2, 2.8], r: [1.1, 0.7, 1], col: INK, m: 1 },
    { paint: 1, a: [-70, 38, 1.2], b: [-49, 36.2, 8.2], ra: 0.75, rb: 0.65, col: INK, m: 1 },
    { paint: 1, a: [-35, 47, 11.4], b: [-36.5, 36, 12], ra: 0.8, rb: 0.7, col: DARK, m: 1 },
    { paint: 1, a: [-31, 47.5, 11.8], b: [-32.5, 36, 12.3], ra: 0.8, rb: 0.7, col: DARK, m: 1 },
    { paint: 1, a: [-27, 48, 12], b: [-28.5, 36, 12.4], ra: 0.8, rb: 0.7, col: DARK, m: 1 },
    { paint: 1, a: [-22, 40.5, 12.2], b: [48, 49.6, 5], ra: 2.2, rb: 1.1, col: FOAM, m: 1 },
  ] };
})();
