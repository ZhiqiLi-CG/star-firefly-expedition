// 啾翎 — fledgling jade falcon, perched upright with its wings folded: a big alert head under a dark hood, a short slate hook beak
// with a glowing mint tip, a dark malar stripe, a two-feather swept crest and a short forked tail hanging below the folded wings.
// The line's signature (hood, malar stripe, glowing beak tip, crest, forked tail) grows into 翠风隼 and 碧霄刃鹰.
// Units: forward -x, y up (feet at 0), z to the viewer; m:1 mirrors in z.
(function () {
  const MAIN = '#1fb589', DARK = '#13836a', DEEP = '#0d5f4e', BELLY = '#e8fff4', GLOW = '#7dffd4', GOLD = '#ffc93a', SLATE = '#2f4f5c', INK = '#10183a';
  const P = [];
  const E = (c, r, col, k, o) => P.push(Object.assign({ c, r, col, k }, o || {}));
  const C = (a, b, ra, rb, col, k, o) => P.push(Object.assign({ a, b, ra, rb, col, k }, o || {}));
  const paint = (o) => P.push(Object.assign({ paint: 1 }, o));
  const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return v.map((x) => x / l); };
  const add = (a, b, s) => a.map((x, i) => x + b[i] * (s == null ? 1 : s));
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const rotOf = (ex, hz) => { ex = nrm(ex); const ez = nrm(add(hz, ex, -dot(hz, ex))), ey = cross(ez, ex); return [Math.atan2(ey[2], ez[2]), Math.asin(-ex[2]), Math.atan2(ex[1], ex[0])]; };
  const FE = (root, dir, len, w, th, col, k, o, n) => { dir = nrm(dir); E(add(root, dir, len / 2), [len / 2, w / 2, th], col, k, Object.assign({ rot: rotOf(dir, n || [0, 0, 1]) }, o || {})); return add(root, dir, len); };

  // legs: feathered thighs, short gold shanks, three forward toes and a hind toe with dark talons
  E([1, 11.5, 4.2], [4.6, 5, 3.6], MAIN, 3, { m: 1 });
  C([0, 8.5, 4.4], [-1, 2.2, 4.4], 1.9, 1.6, GOLD, 1.2, { m: 1 });
  C([-1, 2, 4.4], [-6.5, 1.2, 6], 1.2, 0.7, GOLD, 0.8, { m: 1 });
  C([-1, 2, 4.4], [-6.5, 1.2, 2.8], 1.2, 0.7, GOLD, 0.8, { m: 1 });
  C([-1, 2, 4.4], [3.5, 1.2, 4.4], 1.1, 0.7, GOLD, 0.8, { m: 1 });
  C([-6.5, 1.2, 6], [-8, 0.6, 6.4], 0.7, 0.2, INK, 0.4, { m: 1 });
  C([-6.5, 1.2, 2.8], [-8, 0.6, 2.4], 0.7, 0.2, INK, 0.4, { m: 1 });
  // short forked tail hanging down behind
  FE([10, 14, 1.2], [0.62, -0.78, 0.16], 17, 5, 1.3, DEEP, 1.2, { m: 1 });
  FE([10, 14, 0], [0.6, -0.8, 0], 12, 6, 1.4, DARK, 1.4);
  // upright egg body + chest
  E([3, 23, 0], [11, 14.5, 10], MAIN, 4, { rot: [0, 0, 0.32] });
  E([-4, 30, 0], [9, 9.5, 9], MAIN, 5);
  // big head
  E([-6, 43, 0], [10, 9.4, 9.4], MAIN, 5);
  // short slate hook beak with a glowing tip
  C([-15, 44, 0], [-21, 41.8, 0], 2.9, 1.6, SLATE, 0.6);
  C([-21, 41.8, 0], [-21.9, 37.8, 0], 1.6, 0.4, GLOW, 0.5);
  C([-15, 40.8, 0], [-19, 40.2, 0], 1.6, 0.8, SLATE, 0.5);
  // two-feather swept crest
  C([-5, 51.5, 0], [8, 57, 0], 2.6, 0.3, DARK, 1.2);
  C([-3, 50, 0], [7, 52, 0], 2, 0.3, DEEP, 1);
  // folded wings: covert block + primaries crossing over the tail
  FE([-3, 33, 8.2], [0.5, -0.86, 0.02], 25, 12, 2, DARK, 1.6, { m: 1 });
  FE([4, 19, 8.6], [0.55, -0.84, -0.04], 15, 6, 1.5, DEEP, 1.2, { m: 1 });
  FE([2, 21, 9.4], [0.5, -0.86, 0], 12, 5, 1.4, DARK, 1.1, { m: 1 });
  // round, alert eyes (no brow ridge on the young stage)
  E([-7.5, 45.5, 7.4], [3.6, 4, 2.6], '#ffffff', 0.35, { m: 1 });
  // paint: chest + throat, hood, malar stripe, iris, pupil, nostril, crest tip, glowing wing tips
  paint({ c: [-7, 25, 0], r: [8, 11, 9.5], rot: [0, 0, 0.32], col: BELLY });
  paint({ c: [-12, 38, 0], r: [6, 4.5, 6.5], col: BELLY });
  paint({ c: [-3, 51, 0], r: [8.5, 3.4, 9.6], col: DEEP });
  paint({ a: [-8.5, 41, 8.2], b: [-7.5, 37, 7.8], ra: 1.4, rb: 1.1, col: DEEP, m: 1 });
  paint({ c: [-8.3, 45.5, 9.8], r: [2.4, 2.6, 2], col: GOLD, m: 1 });
  paint({ c: [-8.7, 45.5, 10.4], r: [1.3, 1.5, 1.4], col: INK, m: 1 });
  paint({ c: [-15.6, 43, 0], r: [1.8, 3, 3.6], col: GOLD });
  paint({ c: [-17.5, 44.2, 2.3], r: [0.8, 0.6, 1], col: INK, m: 1 });
  paint({ c: [8, 57, 0], r: [2.8, 2.4, 3], col: GLOW });
  paint({ c: [11, 8, 8.6], r: [3.5, 3.5, 3], col: GLOW, m: 1 });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 70, cy: 64, cx: 10, parts: P };
})();
