// rock_4x 星垣巨灵 — planet guardian, the star-bearing titan: a colossal ape-bear standing tall and open, head raised on a thick
// neck under a stone crown, broad stone-capped shoulders split by cyan crystal clusters, narrow belted waist, wide stance on
// stone greaves; one stone fist braced out to the side, the other arm lifts high the great gold star it caught. ≈ 165 units tall.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#4f3529', FACE = '#2e2420', PALE = '#d9c09c', PLATE = '#aaa192', CRYS = '#5ff0ff', STAR = '#ffe27a', INK = '#10183a';
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nz = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const panel = (p0, p1, w, th, n, col, extra) => {
    const ex = nz(sub(p1, p0)); let ez = nz(n); ez = nz(sub(ez, ex.map((v) => v * dot(ez, ex)))); const ey = cross(ez, ex);
    const ax = Math.atan2(ey[2], ez[2]), ay = Math.asin(-ex[2]), az = Math.atan2(ex[1], ex[0]);
    return Object.assign({ c: mid(p0, p1), r: [Math.hypot(...sub(p1, p0)) / 2, w, th], rot: [ax, ay, az], col, k: 0.3 }, extra || {});
  };
  const xtal = (a, b, ra, m) => ({ a, b, ra, rb: 0.4, col: CRYS, k: 0.5, m: m ? 1 : 0 });
  // the star: a five-point star facing the camera (screen-right axis SX, up axis)
  const S = [-18, 141, -33], SX = nz([0.81, 0, 0.59]);
  const star = [0, 1, 2, 3, 4].map((i) => { const a = Math.PI / 2 + (i * 2 * Math.PI) / 5, d = add([0, Math.sin(a), 0], SX, Math.cos(a));
    return { a: add(S, d, 4), b: add(S, d, 25), ra: 6, rb: 0.4, col: STAR, k: 1.2 }; });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 90, cy: 82, cx: -4, parts: [
    // pelvis, narrow waist, broad chest, shoulder masses, neck, raised head, dark muzzle
    { c: [4, 42, 0], r: [13, 10, 14], col: MAIN, k: 3 },
    { c: [2, 54, 0], r: [11, 8, 12], col: MAIN, k: 4 },
    { c: [-2, 76, 0], r: [17, 17, 21], col: MAIN, k: 5 },
    { c: [-2, 90, 22], r: [12, 11, 11], col: MAIN, k: 4, m: 1 },
    { a: [-6, 90, 0], b: [-14, 104, 0], ra: 9.5, rb: 8.4, col: MAIN, k: 4 },
    { c: [-18, 110, 0], r: [10.8, 10.2, 10.8], col: MAIN, k: 4 },
    { c: [-27, 105.5, 0], r: [6.4, 5.2, 6.6], col: FACE, k: 3 },
    // stone crown with a crystal at its brow, heavy brow, glowing eyes, tusks
    { a: [-22, 118, 0], b: [-27, 134, 0], ra: 3.6, rb: 0.4, col: CRYS, k: 0.5 },
    { a: [-16, 118, 6.5], b: [-15, 129, 10], ra: 3, rb: 0.5, col: PLATE, k: 0.5, m: 1 },
    { a: [-28.8, 114.6, 5.4], b: [-16.8, 117.4, 9.6], ra: 2.6, rb: 3.2, col: PLATE, k: 0.5, m: 1 },
    { c: [-25.2, 111.8, 6], r: [2.8, 1.7, 2.1], rot: [0, 0, -0.15], col: CRYS, k: 0.5, m: 1 },
    { a: [-32, 101.4, 3.4], b: [-32.8, 106.4, 3.6], ra: 1.4, rb: 0.2, col: '#ffffff', k: 0.4, m: 1 },
    // stone pauldrons split by crystal clusters
    { c: [-2, 96, 25], r: [13, 7.5, 11], rot: [-0.45, 0, 0.08], col: PLATE, k: 0.6, m: 1 },
    xtal([-2, 99, 25], [4, 128, 30], 4.8, 1), xtal([4, 98, 21], [18, 120, 20], 3.8, 1), xtal([-8, 98, 28], [-12, 117, 37], 3.6, 1), xtal([8, 96, 28], [22, 107, 37], 3, 1),
    // stone pectorals, stone belt
    { c: [-8, 93, 0], r: [11, 4.2, 17], rot: [0, 0, -0.35], col: PLATE, k: 0.6 },
    // near arm braced out to the side, stone forearm and fist, crystal at the elbow
    { a: [-2, 90, 26], b: [-4, 74, 50], ra: 9.5, rb: 8, col: MAIN, k: 4 },
    { a: [-4, 74, 50], b: [-6, 60, 70], ra: 8.8, rb: 8, col: PLATE, k: 0.8 },
    { c: [-7, 55, 75], r: [9.5, 9, 9], col: PLATE, k: 1.2 },
    xtal([0, 76, 52], [10, 76, 66], 3.2),
    // far arm raised high, stone forearm and hand holding the star
    { a: [-2, 92, -26], b: [-10, 110, -36], ra: 9.5, rb: 8, col: MAIN, k: 4 },
    { a: [-10, 110, -36], b: [-16, 125, -34], ra: 8.6, rb: 7.4, col: PLATE, k: 0.8 },
    { c: [-17, 128, -33], r: [7, 6, 7], col: PLATE, k: 1 },
    // the great star
    { c: S, r: [11, 11, 11], col: STAR, k: 0.5 }, ...star,
    // wide stance: fur thighs, stone greaves and feet
    { a: [4, 40, 12], b: [0, 22, 20], ra: 10, rb: 8.6, col: MAIN, k: 3, m: 1 },
    { a: [0, 22, 20], b: [-2, 6, 23], ra: 8.6, rb: 7.8, col: PLATE, k: 0.8, m: 1 },
    { c: [-6, 3.6, 23], r: [11, 3.6, 8], col: PLATE, k: 1, m: 1 },
    // paint: belt, dark face, pupil, nose, mouth
    { paint: 1, c: [2, 52, 0], r: [14, 3.2, 15], col: PLATE },
    { paint: 1, c: [-18, 116.5, 0], r: [12, 2, 12], rot: [0, 0, -0.12], col: PLATE },
    { paint: 1, c: [-29, 108, 0], r: [7.5, 8.5, 9.5], col: FACE },
    { paint: 1, c: [-26.2, 111.8, 8.2], r: [0.9, 1.5, 1], col: INK, m: 1 },
    { paint: 1, c: [-33.4, 107.4, 0], r: [2.2, 1.8, 3.4], col: INK },
    { paint: 1, a: [-33, 102.4, 1.2], b: [-27, 101.8, 6], ra: 0.5, rb: 0.5, col: PALE, m: 1 },
  ] };
})();
