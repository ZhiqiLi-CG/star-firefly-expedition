// 飘霭天龙 — the mist serpent grown into a sky dragon that swims through the air in one great loop: pearl antlers, the
// fin ears of its youth now joined by broad coral fin-wings, sunset cloud-bands streaming from its crown, and a rosy mist-curl tail. Limbless.
// ≈ 115 units; shares span/cy with gale_3a. Units: forward -x, y up (ground 0), z to the viewer.
(function () {
  const MAIN = '#7ee6c4', DARK = '#3cb99a', BELLY = '#f4fffb', GLOW = '#ff8f7e', IRIS = '#ffc64f', MIST = '#fff4f0', BAND = '#ffb3a3', CRYS = '#fff3e6', INK = '#10183a';
  const nz = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const orient = (u, n) => { u = nz(u); n = nz(n.map((x, i) => x - dot(n, u) * u[i])); const w = cross(u, n); return [Math.atan2(n[2], w[2]), Math.asin(-u[2]), Math.atan2(u[1], u[0])]; };
  // idle motion: a*sin(2*pi*f*phase + ph), offset so that phase 0 is exactly the still pose
  const wave = (piv, ax, amp, ph, o) => Object.assign({ piv, ax, amp, ph, bias: -amp * Math.sin(ph) }, o || {});
  const vane = (g, root, u, L, w, n, col) => ({ g, c: root.map((x, i) => x + nz(u)[i] * (L / 2 - 2)), r: [L / 2, w, 1.2], rot: orient(u, n), col, k: 1.4 });
  // spine from the back of the head to the tail tip: [x, y, z, radius]; the loop's front pass sits at z≈+10, the back pass at z≈-10
  const Q = [[-26, 90, 0, 5.9], [-22, 78, 2, 6.6], [-18, 64, 6, 7.5], [-10, 52, 10, 8.2], [4, 45, 11, 8.7], [20, 47, 9, 8.7], [32, 57, 4, 8.4], [34, 71, -3, 8.2],
    [26, 82, -8, 8], [12, 86, -11, 7.8], [0, 78, -12, 7.5], [-2, 64, -12, 7.3], [4, 50, -11, 7.1], [14, 38, -8, 6.6], [28, 30, -4, 5.9], [44, 28, -1, 5], [56, 32, 0, 3.6],
    [63, 40, 0, 2.8], [62, 49, 0, 2], [56, 52, 0, 1.3], [53, 47, 0, 0.6]];
  const P = [], cr = (a, b, c, d, t) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  const pts = [];
  for (let i = 0; i < Q.length - 1; i++) for (let k = 0; k < 2; k++) { const q = (j) => Q[Math.max(0, Math.min(Q.length - 1, j))]; pts.push([0, 1, 2, 3].map((e) => cr(q(i - 1)[e], q(i)[e], q(i + 1)[e], q(i + 2)[e], k / 2))); }
  pts.push(Q[Q.length - 1]);
  for (let i = 0; i < pts.length - 1; i++) P.push({ g: i < 4 ? 'neck' : i < 28 ? 'body' : i < 32 ? 'tail1' : i < 36 ? 'tail2' : 'tail3', a: pts[i].slice(0, 3), b: pts[i + 1].slice(0, 3), ra: pts[i][3], rb: pts[i + 1][3], col: i >= pts.length - 8 ? MIST : MAIN, k: 2.5 });
  P.push(
    // head: skull, long snout, jaw, back of the head
    { g: 'head', c: [-34, 92, 0], r: [11, 7.5, 8], rot: [0, 0, -0.1], col: MAIN, k: 4 },
    { g: 'head', c: [-26, 92, 0], r: [7, 6.5, 6.5], col: MAIN, k: 4 },
    { g: 'head', a: [-40, 91, 0], b: [-54, 87, 0], ra: 5.6, rb: 3.6, col: MAIN, k: 3 },
    { g: 'jaw', a: [-36, 86.5, 0], b: [-51, 84, 0], ra: 3.8, rb: 2.4, col: MAIN, k: 2 },
    // fin ears (kept from youth) and crystal antlers
    { g: 'ear', c: [-18, 98, 5.6], r: [12, 4, 1.2], rot: [0, -0.42, 0.42], col: GLOW, k: 1.4, m: 1 },
    { g: 'ear', c: [-17, 93, 6], r: [9, 2.8, 1], rot: [0, -0.5, 0.05], col: GLOW, k: 1.2, m: 1 },
    { g: 'head', a: [-32, 98, 3.5], b: [-23, 111, 6], ra: 2.3, rb: 1.1, col: CRYS, k: 1.2, m: 1 },
    { g: 'head', a: [-28, 104, 4.6], b: [-35, 113, 5.6], ra: 1.5, rb: 0.3, col: CRYS, k: 1, m: 1 },
    { g: 'head', a: [-23, 111, 6], b: [-14, 117, 6.6], ra: 1.1, rb: 0.2, col: CRYS, k: 1, m: 1 },
    // sunset cloud-bands streaming back from the crown over the loop
    ...[7, -7].flatMap((z) => { const pts = [[-22, 100, z * 0.7], [-6, 106, z], [10, 103, z], [25, 107, z], [39, 101, z * 0.9]]; return pts.slice(0, -1).map((p0, i) => { const p1 = pts[i + 1], u = p1.map((v, j) => v - p0[j]), L = Math.hypot(...u) + 4; return { g: 'band' + i, c: p0.map((v, j) => (v + p1[j]) / 2), r: [L / 2, 1.1, 3.8 - i * 0.6], rot: orient(u, [0, 0, 1]), col: BAND, k: 1.5 }; }); }),
    // eyes: narrower, confident; heavier brow
    { g: 'head', c: [-40, 93.5, 5.8], r: [3.7, 2.7, 2.4], col: IRIS, k: 0.6, m: 1 },
    { g: 'head', a: [-45, 96, 5.6], b: [-35, 97.2, 6.4], ra: 1.3, rb: 1.7, col: MAIN, k: 1.3, m: 1 },
    // broad fin-wings at the shoulders (near and far written out: the coil is not mirror-symmetric)
    vane('fin', [-16, 66, 12], [0.5, 0.8, 0.32], 32, 7.5, [-0.3, 0, 1], GLOW),
    vane('fin2', [-16, 62, 12.4], [0.92, 0.25, 0.3], 25, 6, [-0.3, 0, 1], GLOW),
    vane('fin', [-16, 66, 0], [0.5, 0.8, -0.32], 30, 7, [-0.3, 0, 1], GLOW),
    vane('fin2', [-16, 62, -0.4], [0.92, 0.25, -0.3], 23, 5.6, [-0.3, 0, 1], GLOW),
    // paint: jaw, throat line, belly under the loop's front pass and the tail, pupils, highlights, nostrils, head mark
    { g: 'jaw', paint: 1, a: [-36, 85, 0], b: [-52, 82.5, 0], ra: 4.2, rb: 3, col: BELLY },
    { g: 'jaw', paint: 1, a: [-38, 88.8, 0], b: [-49, 86.6, 0], ra: 2.3, rb: 1.6, col: '#c8443e' }, // mouth lining: hidden inside the closed jaws
    { g: 'neck', paint: 1, a: [-30, 84, 0], b: [-22, 64, 5], ra: 5, rb: 5.6, col: BELLY },
    { g: 'body', paint: 1, a: [-22, 64, 5], b: [-10, 47, 9], ra: 5.6, rb: 6, col: BELLY },
    { g: 'body', paint: 1, a: [-10, 47, 9], b: [20, 41, 9], ra: 6, rb: 6, col: BELLY },
    { g: 'body', paint: 1, a: [14, 33, -8], b: [44, 23.5, -1], ra: 5, rb: 4, col: BELLY },
    { g: 'head', paint: 1, c: [-40.6, 93.4, 8], r: [0.9, 2.3, 1.4], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-41.6, 94.6, 7.9], r: [0.7, 0.6, 1], col: '#ffffff', m: 1 },
    { g: 'head', paint: 1, c: [-53, 89, 2.6], r: [0.9, 0.7, 1], col: INK, m: 1 },
    { g: 'head', paint: 1, a: [-30, 99, 0], b: [-18, 95, 0], ra: 1.7, rb: 1.3, col: GLOW },
    { g: 'fin', paint: 1, a: [-15, 67, 12], b: [-2, 89, 18], ra: 1, rb: 0.6, col: '#e8604f' },
    { g: 'fin2', paint: 1, a: [-15, 63, 12.4], b: [5, 68.5, 17.6], ra: 1, rb: 0.6, col: '#e8604f' },
  );
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 64, cy: 60, cx: 6, parts: P,
    // the loop holds still; neck and head sway, the cloud-bands ripple back from the crown, fin-wings sweep, the tail whips
    anim: { neck: wave([-18, 64, 6], 'z', 0.05, 0), head: wave([-26, 88, 0], 'z', -0.08, -0.4, { up: 'neck' }), jaw: { piv: [-34, 88.5, 0], ax: 'z', amp: 0, up: 'head' }, ear: wave([-27, 95, 4], 'z', 0.13, -0.9, { up: 'head' }),
      band0: wave([-22, 100, 0], 'z', 0.05, 0.5, { up: 'head' }), band1: wave([-6, 106, 0], 'z', 0.12, -0.3, { up: 'band0' }), band2: wave([10, 103, 0], 'z', 0.16, -1.1, { up: 'band1' }), band3: wave([25, 107, 0], 'z', 0.22, -1.9, { up: 'band2' }),
      fin: wave([-16, 66, 6], 'z', 0.2, 0), fin2: wave([-16, 62, 6], 'z', 0.24, -0.5),
      tail1: wave(pts[28], 'z', 0.1, 0), tail2: wave(pts[32], 'z', 0.18, -0.6, { up: 'tail1' }), tail3: wave(pts[36], 'z', 0.32, -1.2, { up: 'tail2' }) },
    // strike: the whole loop rolls forward behind an antler thrust with open jaws, fin-wings chop down, the tail whips up over the back
    atk: { body: { piv: [14, 62, 0], ax: 'z', amp: 0.3 }, neck: { piv: [-18, 64, 6], ax: 'z', amp: 0.1, up: 'body', d: 0.03 }, head: { piv: [-26, 88, 0], ax: 'z', amp: 0.08, up: 'neck', d: 0.06 },
      jaw: { piv: [-34, 88.5, 0], ax: 'z', amp: 0.5, up: 'head', d: 0.05 }, ear: { piv: [-27, 95, 4], ax: 'z', amp: 0.25, d: 0.13, up: 'head' },
      band0: { piv: [-22, 100, 0], ax: 'z', amp: -0.2, d: 0.06, up: 'head' }, band1: { piv: [-6, 106, 0], ax: 'z', amp: -0.2, d: 0.1, up: 'band0' }, band2: { piv: [10, 103, 0], ax: 'z', amp: 0.3, d: 0.14, up: 'band1' }, band3: { piv: [25, 107, 0], ax: 'z', amp: 0.4, d: 0.19, up: 'band2' },
      fin: { piv: [-16, 66, 6], ax: 'z', amp: 0.7, up: 'body', d: 0.05 }, fin2: { piv: [-16, 62, 6], ax: 'z', amp: 0.8, d: 0.13, up: 'body' },
      tail1: { piv: pts[28], ax: 'z', amp: 0.15, up: 'body', d: 0.05 }, tail2: { piv: pts[32], ax: 'z', amp: 0.5, d: 0.11, up: 'tail1' }, tail3: { piv: pts[36], ax: 'z', amp: 0.7, d: 0.18, up: 'tail2' } },
    // cast: head thrown up in a roar with jaws wide, fin-wings spread, cloud-bands streaming high, tail swept low
    cast: { body: { piv: [14, 62, 0], ax: 'z', amp: -0.12 }, neck: { piv: [-18, 64, 6], ax: 'z', amp: -0.1, up: 'body', d: 0.04 }, head: { piv: [-26, 88, 0], ax: 'z', amp: -0.3, up: 'neck', d: 0.07 },
      jaw: { piv: [-34, 88.5, 0], ax: 'z', amp: 0.6, up: 'head', d: 0.06 }, ear: { piv: [-27, 95, 4], ax: 'y', amp: -0.6, up: 'head', d: 0.15 },
      band0: { piv: [-22, 100, 0], ax: 'z', amp: 0.5, d: 0.07, up: 'head' }, band1: { piv: [-6, 106, 0], ax: 'z', amp: 0.2, d: 0.11, up: 'band0' }, band2: { piv: [10, 103, 0], ax: 'z', amp: -0.3, d: 0.15, up: 'band1' }, band3: { piv: [25, 107, 0], ax: 'z', amp: 0.4, d: 0.2, up: 'band2' },
      fin: { piv: [-16, 66, 6], ax: 'z', amp: 0.15, up: 'body', d: 0.06 }, fin2: { piv: [-16, 62, 6], ax: 'z', amp: -0.4, up: 'body', d: 0.14 },
      tail1: { piv: pts[28], ax: 'z', amp: -0.15, up: 'body', d: 0.05 }, tail2: { piv: pts[32], ax: 'z', amp: -0.3, d: 0.11, up: 'tail1' }, tail3: { piv: pts[36], ax: 'z', amp: -0.5, d: 0.18, up: 'tail2' } } };
})();
