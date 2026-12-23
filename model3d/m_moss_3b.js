// moss_3b 荆棘狂狼 — the thorn lizard grown into an upright bramble warlord (~108 units), leaning into a charge on its
// hind legs with the heavy armoured tail as a third leg; its leaf ridge has grown into big flared armour plates
// with gold thorns down the spine and on the shoulders; three huge scythe claws on each hand held forward; a crest of leaf spikes.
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
  const SKIN = '#b8743e', SKIND = '#7c4a22', BELLY = '#f4dcb6', LEAF = '#45a843', LEAFD = '#2b7a35', GOLD = '#ffcf4a', CLAW = '#fff0d0', INK = '#10183a';
  const TC = [2, 56, 0], TR = [17, 27, 15], TQ = 0.25, SC = [-6, 76, 0], SR = [14, 13, 13];
  const TL1 = [[12, 40, 0], [30, 20, 0], 11, 8], TL2 = [[30, 20, 0], [48, 9, 0], 8, 5.6], TL3 = [[48, 9, 0], [64, 7, 0], 5.6, 3];
  const plates = [], thorns = [];
  // flared back armour: spine row with gold thorns, flank rows
  for (const [yl, s, th] of [[0.78, 8.4, 1], [0.42, 10, 1], [0.05, 10.4, 1], [-0.32, 10, 1], [-0.66, 9, 0]]) { const p = plate(...onEllY(TC, TR, TQ, yl, 0), s, 0.55, LEAF); plates.push(p); if (th) thorns.push(thornOf(p, 15, 3, GOLD, 1.2)); }
  for (const [yl, s] of [[0.5, 7.4], [0.12, 7.8], [-0.26, 7.4]]) plates.push(plate(...onEllY(TC, TR, TQ, yl, 0.95), s, 0.45, LEAFD, 1));
  // one shoulder plate with a thorn
  { const p = plate(...onEllX(SC, SR, 0, 0.15, 1.0), 7.6, 0.6, LEAF, 1); thorns.push(thornOf(p, 10, 2.4, GOLD, 0.8)); plates.push(p); }
  // tail armour
  for (const [T, s, z] of [[TL1, 0.3, 9.4], [TL1, 0.8, 8.6], [TL2, 0.35, 7.6], [TL2, 0.85, 6.4], [TL3, 0.5, 5]]) plates.push(plate(...onCone(...T, s, 0), z, 0.4, LEAF));
  for (const [T, s, z] of [[TL1, 0.55, 8], [TL2, 0.6, 6.4]]) plates.push(plate(...onCone(...T, s, 1.05), z, 0.4, LEAFD, 1));
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 64, cy: 56, cx: 12, parts: [
    // hind legs: big thighs, shins, long feet with claws
    { c: [10, 32, 9], r: [11, 15, 8], rot: [0, 0, 0.25], col: SKIN, k: 5, m: 1 },
    { a: [12, 22, 9.5], b: [6, 7, 10], ra: 6.4, rb: 4.6, col: SKIN, k: 3, m: 1 },
    { c: [0, 3.4, 10], r: [9.5, 3.4, 5.6], col: SKIND, k: 2, m: 1 },
    { a: [-8, 3, 8], b: [-14, 0.8, 8], ra: 1.6, rb: 0.3, col: CLAW, k: 0.4, m: 1 },
    { a: [-8, 3, 12], b: [-14, 0.8, 12], ra: 1.6, rb: 0.3, col: CLAW, k: 0.4, m: 1 },
    // upright torso, shoulders, head, snout
    { c: TC, r: TR, rot: [0, 0, TQ], col: SKIN, k: 6 },
    { c: SC, r: SR, col: SKIN, k: 6 },
    { c: [-17, 91, 0], r: [11.5, 8.6, 9.2], rot: [0, 0, -0.18], col: SKIN, k: 5 },
    { c: [-30, 87.5, 0], r: [10, 5.8, 7.6], rot: [0, 0, -0.18], col: SKIN, k: 3.5 },
    // narrow confident eyes under a brow ridge
    { c: [-21.5, 93.5, 5.8], r: [3.9, 2.8, 2.4], col: '#ffffff', k: 0.6, m: 1 },
    { a: [-27.5, 95.4, 6.2], b: [-15, 98, 7.2], ra: 1.1, rb: 1.8, col: SKIND, k: 0.5, m: 1 },
    // arms held forward, scythe claws
    { a: [-8, 74, 11], b: [-15, 60, 13], ra: 5.8, rb: 4.4, col: SKIN, k: 4, m: 1 },
    { a: [-15, 60, 13], b: [-26, 56, 12], ra: 5, rb: 4, col: SKIN, k: 2.5, m: 1 },
    { c: [-28, 55.5, 12], r: [3.8, 3.6, 3.2], col: SKIND, k: 2, m: 1 },
    { a: [-30, 58, 10.4], b: [-44, 45, 10], ra: 2.3, rb: 0.3, col: CLAW, k: 0.5, m: 1 },
    { a: [-31, 56, 12], b: [-46, 47, 12.4], ra: 2.3, rb: 0.3, col: CLAW, k: 0.5, m: 1 },
    { a: [-30, 55, 13.8], b: [-42, 42, 14.2], ra: 2.3, rb: 0.3, col: CLAW, k: 0.5, m: 1 },
    // heavy tail resting on the ground behind
    { a: TL1[0], b: TL1[1], ra: TL1[2], rb: TL1[3], col: SKIN, k: 5 },
    { a: TL2[0], b: TL2[1], ra: TL2[2], rb: TL2[3], col: SKIN, k: 3 },
    { a: TL3[0], b: TL3[1], ra: TL3[2], rb: TL3[3], col: SKIN, k: 2.5 },
    // flared leaf-scale armour, gold thorns, crest of leaf spikes on the head
    ...plates.map(strip), ...thorns,
    { a: [-18, 98, 0], b: [-3, 113, 0], ra: 2.8, rb: 0.4, col: LEAF, k: 0.8 },
    { a: [-14, 97, 4], b: [3, 106, 7.5], ra: 2.3, rb: 0.4, col: LEAFD, k: 0.8, m: 1 },
    // paint: pale belly and throat, iris, pupil, nose, mouth
    { paint: 1, c: [-10, 56, 0], r: [8, 24, 10], rot: [0, 0, 0.25], col: BELLY },
    { paint: 1, c: [-27, 83, 0], r: [13, 3.6, 7.4], rot: [0, 0, -0.18], col: BELLY },
    { paint: 1, c: [-22.6, 93.4, 7.6], r: [2.5, 2.6, 1.6], col: GOLD, m: 1 },
    { paint: 1, c: [-23, 93.4, 8.2], r: [0.8, 2.2, 1.4], col: INK, m: 1 },
    { paint: 1, c: [-39.6, 88.6, 2.4], r: [1.1, 0.8, 1], col: INK, m: 1 },
    { paint: 1, a: [-39.6, 85.4, 2.4], b: [-18, 86.6, 8.6], ra: 0.6, rb: 0.6, col: INK, m: 1 },
  ] };
  // lean the upper body forward into a charge (shear above the hips; legs and tail stay planted)
  const lean = (v) => v && (v[1] > 40 ? [v[0] - (v[1] - 40) * 0.26, v[1] - (v[1] - 40) * 0.05, v[2]] : v);
  globalThis.MODEL.parts = globalThis.MODEL.parts.map((q) => ({ ...q, c: lean(q.c), a: lean(q.a), b: lean(q.b) }));
})();
