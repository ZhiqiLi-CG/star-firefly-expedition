// flame_3b 凤羽焰灵 — the ash sparrow reborn (≈110 units): an ash-grey bird of prey in full flight on two wings of fire raised
// like burning banners (ember → gold feathers), its crest grown into long flame plumes, its ember tail grown into two streamers
// that end in golden flame tassels. Same palette as 灰烬雀: ash grey, ember, gold, pale belly.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#5c5466', DARK = '#3a3344', BELLY = '#e6dcd8', EMB = '#ff6a2a', GOLD = '#ffc94a', DEEP = '#e2421c', INK = '#10183a';
  const nz = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (a, b, s) => a.map((x, i) => x + b[i] * s);
  const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  // rot (Rz*Ry*Rx) turning local x into d and local z into n
  const orient = (d, n) => { const y = cross(n, d); return [Math.atan2(y[2], n[2]), -Math.asin(d[2]), Math.atan2(d[1], d[0])]; };
  // a flat feather from base along d, lying in the plane with normal n0
  const feather = (base, d0, L, w, n0, col) => { const d = nz(d0), n = nz(cross(d, cross(n0, d))); return { c: add(base, d, L / 2), r: [L / 2, w, 1.3], rot: orient(d, n), col, k: 1, m: 1 }; };
  // near wing (mirrored to the far side): shoulder, elbow, wrist; raised high so the feather fan faces the viewer
  const S = [-2, 54, 7], E = [3, 66, 15], W = [9, 81, 22], s = nz([W[0] - E[0], W[1] - E[1], W[2] - E[2]]), C = [1, 0, 0], N0 = cross(s, C);
  const wing = [
    { a: S, b: E, ra: 5, rb: 4, col: DEEP, k: 3, m: 1 },
    { a: E, b: W, ra: 4, rb: 2.8, col: DEEP, k: 2, m: 1 },
    { c: add(lerp(E, W, 0.45), C, 4), r: [14, 9, 2.4], rot: orient(s, nz(N0)), col: DEEP, k: 1.5, m: 1 },
  ];
  [[0, 32, GOLD], [16, 34, GOLD], [32, 33, GOLD], [48, 30, EMB], [64, 27, EMB], [80, 24, EMB]].forEach(([deg, L, col]) => {
    const f = (deg * Math.PI) / 180; wing.push(feather(W, add(s.map((x) => x * Math.cos(f)), C, Math.sin(f)), L, 4.5, N0, col));
  });
  [[lerp(E, W, 0.75), 30, EMB], [lerp(E, W, 0.4), 28, EMB], [E, 25, DEEP], [lerp(S, E, 0.5), 20, DEEP]].forEach(([b, L, col]) => wing.push(feather(b, [1, -0.35, 0.05], L, 4.6, N0, col)));
  // golden flame tassel at the end of a tail streamer
  const tassel = (P) => [[10, 9, 0.5, 4.4, GOLD], [13, 2, 1, 3.6, EMB], [8, -5, 1, 3, DEEP]].map(([dx, dy, dz, ra, col]) => ({ a: P, b: [P[0] + dx, P[1] + dy, P[2] + dz], ra, rb: 0.4, col, k: 1.4, m: 1 }));
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 66, cx: 14, cy: 66, parts: [
    // sleek body, chest, neck, head
    { c: [4, 44, 0], r: [20, 10.5, 10.5], rot: [0, 0, -0.2], col: MAIN, k: 4 },
    { c: [-10, 48, 0], r: [12, 12, 11], col: MAIN, k: 7 },
    { a: [-14, 52, 0], b: [-24, 64, 0], ra: 7, rb: 5.2, col: MAIN, k: 5 },
    { a: [-24, 64, 0], b: [-28, 70, 0], ra: 5.2, rb: 5, col: MAIN, k: 4 },
    { c: [-32, 73, 0], r: [10, 7.5, 7], rot: [0, 0, -0.1], col: MAIN, k: 4 },
    // hooked gold beak
    { a: [-41, 72, 0], b: [-50, 69, 0], ra: 3.2, rb: 0.8, col: GOLD, k: 1.2 },
    { a: [-49.5, 69.6, 0], b: [-51.5, 66.6, 0], ra: 1.1, rb: 0.35, col: GOLD, k: 0.6 },
    // long swept flame crest
    { a: [-30, 79, 0], b: [-10, 91, 0], ra: 3.4, rb: 0.5, col: EMB, k: 2.2 },
    { a: [-29, 78, 2.5], b: [-12, 84, 6.5], ra: 2.8, rb: 0.45, col: GOLD, k: 2, m: 1 },
    // narrow confident eyes under a brow ridge
    { c: [-35, 74, 4.8], r: [3.8, 2.8, 2.4], col: '#ffffff', k: 0.6, m: 1 },
    { a: [-40.5, 75.4, 5.4], b: [-30, 77.8, 6.2], ra: 1.2, rb: 1.7, col: DARK, k: 1, m: 1 },
    ...wing,
    // tail: three long ember tail feathers + two streamers with golden flame tassels
    { a: [20, 42, 0], b: [54, 37, 0], ra: 4, rb: 1, col: EMB, k: 2 },
    { a: [20, 42, 2], b: [50, 39, 9], ra: 3.6, rb: 0.8, col: DEEP, k: 2, m: 1 },
    { a: [22, 43, 2], b: [46, 39, 5], ra: 2.6, rb: 1.8, col: MAIN, k: 2, m: 1 },
    { a: [46, 39, 5], b: [70, 30, 7], ra: 1.8, rb: 1.1, col: EMB, k: 1.5, m: 1 },
    ...tassel([70, 30, 7]),
    // legs tucked under the body in flight
    { c: [8, 37, 5], r: [6, 6, 4], col: MAIN, k: 4, m: 1 },
    { a: [9, 34, 5], b: [20, 31, 5], ra: 1.8, rb: 1.4, col: GOLD, k: 1.5, m: 1 },
    { a: [20, 31, 5], b: [24, 28, 4], ra: 1, rb: 0.3, col: GOLD, k: 0.6, m: 1 },
    { a: [20, 31, 5], b: [24, 28.5, 6.5], ra: 1, rb: 0.3, col: GOLD, k: 0.6, m: 1 },
    // paint: pale underside and throat, iris, pupil, ember face streak (the sparrow's ember tip, now behind the eye)
    { paint: 1, c: [-6, 37, 0], r: [18, 6.5, 10], rot: [0, 0, -0.1], col: BELLY },
    { paint: 1, c: [-22, 58, 0], r: [8, 6, 6], rot: [0, 0, 0.6], col: BELLY },
    { paint: 1, c: [-36.1, 73.8, 6.7], r: [2.4, 2.3, 1.7], col: GOLD, m: 1 },
    { paint: 1, c: [-36.5, 73.8, 7.4], r: [0.75, 1.8, 1.3], col: INK, m: 1 },
    { paint: 1, a: [-32, 76.2, 5.8], b: [-24, 78.6, 5], ra: 1.2, rb: 0.9, col: EMB, m: 1 },
  ] };
})();
