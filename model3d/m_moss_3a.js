// moss_3a 荆鬃兽 — a young thorn lizard (~55 units): a row of leaf plates down its back, each sprouting a gold bramble
// thorn, a little crest of leaf spikes, sprawled legs, a long tail ending in a leaf. When it runs through the morning
// grass its thorny back looks like a rolling shrub. Same span/cy as moss_3b so the growth shows.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  // --- surface-placed plates (scales/armour): position from a surface point, orientation from its normal ---
  const N = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const euler = (X, Y, Z) => [Math.atan2(Y[2], Z[2]), -Math.asin(Math.max(-1, Math.min(1, X[2]))), Math.atan2(X[1], X[0])];
  // plate on surface point P, outward normal n, overlap direction t (the free edge points along t and lifts by `lift`)
  const plate = (P, n, t, size, lift, col, m, thick) => {
    n = N(n); const d = dot(t, n); t = N([t[0] - d * n[0], t[1] - d * n[1], t[2] - d * n[2]]);
    const cl = Math.cos(lift), sl = Math.sin(lift);
    const X = N([t[0] * cl + n[0] * sl, t[1] * cl + n[1] * sl, t[2] * cl + n[2] * sl]), Y = N([n[0] * cl - t[0] * sl, n[1] * cl - t[1] * sl, n[2] * cl - t[2] * sl]), Z = cross(X, Y);
    const th = size * (thick || 0.26), c = [0, 1, 2].map((i) => P[i] + n[i] * th * 0.8 + X[i] * size * 0.35);
    return { c, r: [size, th, size * 0.8], rot: euler(X, Y, Z), col, k: 0.5, m: m ? 1 : 0, _X: X, _Y: Y };
  };
  const rotZ = (v, q) => [v[0] * Math.cos(q) - v[1] * Math.sin(q), v[0] * Math.sin(q) + v[1] * Math.cos(q), v[2]];
  // point on an ellipsoid lying along x: xl in [-1,1] along the body, phi round it (0 = top, + towards the viewer); t = rearward
  const onEllX = (C, R, q, xl, phi) => { const s = Math.sqrt(Math.max(0, 1 - xl * xl)), lp = [R[0] * xl, R[1] * s * Math.cos(phi), R[2] * s * Math.sin(phi)], ln = [xl / R[0], (s * Math.cos(phi)) / R[1], (s * Math.sin(phi)) / R[2]]; const P = rotZ(lp, q); return [[P[0] + C[0], P[1] + C[1], P[2] + C[2]], rotZ(ln, q), rotZ([1, 0, 0], q)]; };
  // point on an upright ellipsoid: yl in [-1,1] up the body, phi round it (0 = back/+x, + towards the viewer); t = downward
  const onEllY = (C, R, q, yl, phi) => { const s = Math.sqrt(Math.max(0, 1 - yl * yl)), lp = [R[0] * s * Math.cos(phi), R[1] * yl, R[2] * s * Math.sin(phi)], ln = [(s * Math.cos(phi)) / R[0], yl / R[1], (s * Math.sin(phi)) / R[2]]; const P = rotZ(lp, q); return [[P[0] + C[0], P[1] + C[1], P[2] + C[2]], rotZ(ln, q), rotZ([0, -1, 0], q)]; };
  // point on a round cone a→b at fraction s, phi round it (0 = top, + towards the viewer); t = along the cone
  const onCone = (a, b, ra, rb, s, phi) => { const dv = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = N(dv), u = N([-t[1] * t[0], 1 - t[1] * t[1], -t[1] * t[2]]), w = cross(t, u), n = [0, 1, 2].map((i) => u[i] * Math.cos(phi) + w[i] * Math.sin(phi)), r = ra + (rb - ra) * s; return [[0, 1, 2].map((i) => a[i] + dv[i] * s + n[i] * r), n, t]; };
  const strip = (p) => { const q = { ...p }; delete q._X; delete q._Y; return q; };
  // thorn growing from a plate's free edge
  const thornOf = (p, len, ra, col, up) => { const X = p._X, Y = p._Y, a = [0, 1, 2].map((i) => p.c[i] + X[i] * p.r[0] * 0.75), dir = N([0, 1, 2].map((i) => X[i] * 0.55 + Y[i] * (up == null ? 0.85 : up))); return { a, b: [0, 1, 2].map((i) => a[i] + dir[i] * len), ra, rb: 0.3, col, k: 0.5, m: p.m }; };
  const SKIN = '#c07a40', SKIND = '#8a5428', BELLY = '#f6e3c4', LEAF = '#4caf45', LEAFD = '#2f8038', GOLD = '#ffcf4a', CLAW = '#fff0d0', INK = '#10183a';
  const BC = [2, 18, 0], BR = [20, 9, 10], BQ = -0.08;
  const T1 = [[20, 18, 0], [36, 14, 0], 7, 5], T2 = [[36, 14, 0], [50, 16, 0], 5, 3.4], T3 = [[50, 16, 0], [60, 24, 0], 3.4, 1.8];
  const ridge = [], thorns = [];
  for (const [xl, s, th] of [[-0.7, 5.6, 0], [-0.3, 6.6, 1], [0.1, 6.8, 1], [0.5, 6.2, 1]]) { const p = plate(...onEllX(BC, BR, BQ, xl, 0), s, 0.35, LEAF); ridge.push(p); if (th) thorns.push(thornOf(p, 7, 1.7, GOLD, 1.1)); }
  for (const [T, s, z] of [[T1, 0.4, 5.2], [T2, 0.4, 4.2]]) { const p = plate(...onCone(...T, s, 0), z, 0.35, LEAF); ridge.push(p); thorns.push(thornOf(p, 5, 1.3, GOLD, 1.1)); }
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 64, cy: 56, cx: 12, parts: [
    // body, chest, raised head with a blunt snout
    { c: BC, r: BR, rot: [0, 0, BQ], col: SKIN, k: 4 },
    { c: [-16, 22, 0], r: [9, 9, 8], col: SKIN, k: 5 },
    { c: [-26, 29, 0], r: [9.5, 7, 8], rot: [0, 0, -0.15], col: SKIN, k: 4 },
    { c: [-34, 26.5, 0], r: [7, 4.6, 6], rot: [0, 0, -0.15], col: SKIN, k: 3 },
    // big round eyes
    { c: [-28.5, 31, 6], r: [3.5, 3.4, 2.5], col: '#ffffff', k: 0.6, m: 1 },
    // sprawled legs with claws
    { a: [-14, 18, 6], b: [-14, 12, 13], ra: 3.8, rb: 3, col: SKIN, k: 3, m: 1 },
    { a: [-14, 12, 13], b: [-17, 3, 13.5], ra: 3, rb: 2.6, col: SKIN, k: 2, m: 1 },
    { c: [-19.5, 2, 13.5], r: [4.6, 2, 3.8], col: SKIND, k: 1.6, m: 1 },
    { a: [-23, 2, 12], b: [-27, 0.7, 12], ra: 1.1, rb: 0.3, col: CLAW, k: 0.4, m: 1 },
    { a: [-23, 2, 15], b: [-27, 0.7, 15], ra: 1.1, rb: 0.3, col: CLAW, k: 0.4, m: 1 },
    { a: [16, 18, 6], b: [18, 12, 13], ra: 4.4, rb: 3.4, col: SKIN, k: 3, m: 1 },
    { a: [18, 12, 13], b: [15, 3, 13.5], ra: 3.2, rb: 2.6, col: SKIN, k: 2, m: 1 },
    { c: [12.5, 2, 13.5], r: [4.6, 2, 3.8], col: SKIND, k: 1.6, m: 1 },
    // long tail with a leaf tip
    { a: T1[0], b: T1[1], ra: T1[2], rb: T1[3], col: SKIN, k: 4 },
    { a: T2[0], b: T2[1], ra: T2[2], rb: T2[3], col: SKIN, k: 3 },
    { a: T3[0], b: T3[1], ra: T3[2], rb: T3[3], col: SKIN, k: 2.5 },
    { c: [64, 30, 0], r: [3.6, 8.5, 1.7], rot: [0, 0, -0.7], col: LEAF, k: 1 },
    // leaf-plate ridge with gold thorns, leaf crest on the head
    ...ridge.map(strip), ...thorns,
    { a: [-24, 35, 0], b: [-13, 45, 0], ra: 2.3, rb: 0.4, col: LEAF, k: 0.8 },
    { a: [-22, 34, 3], b: [-12, 40.5, 5.5], ra: 1.9, rb: 0.4, col: LEAFD, k: 0.8, m: 1 },
    // paint: pale underside and throat, iris, pupil, eye shine, nostril, long mouth line
    { paint: 1, c: [0, 9.6, 0], r: [20, 3, 8], col: BELLY },
    { paint: 1, c: [-26, 21.5, 0], r: [11, 4, 6.4], rot: [0, 0, -0.15], col: BELLY },
    { paint: 1, c: [-29.2, 30.8, 7.9], r: [2.9, 3, 1.5], col: '#a8781a', m: 1 },
    { paint: 1, c: [-29.5, 30.7, 8.5], r: [1.4, 1.6, 1.2], col: INK, m: 1 },
    { paint: 1, c: [-30.3, 32, 8.5], r: [0.7, 0.7, 0.8], col: '#ffffff', m: 1 },
    { paint: 1, c: [-40.6, 27.4, 2], r: [0.9, 0.7, 0.9], col: INK, m: 1 },
    { paint: 1, a: [-40.6, 24, 2.2], b: [-24, 23.6, 7.4], ra: 0.5, rb: 0.5, col: INK, m: 1 },
  ] };
  // grow the whole hatchling to ~55 units (same span/cy as moss_3b)
  const F = 1.2, sv = (v) => v && v.map((x) => x * F);
  globalThis.MODEL.parts = globalThis.MODEL.parts.map((q) => ({ ...q, c: sv(q.c), a: sv(q.a), b: sv(q.b), r: sv(q.r), ra: q.ra && q.ra * F, rb: q.rb && q.rb * F, k: (q.k == null ? 3 : q.k) * F }));
})();
