// 絮絮 — cloud-moth larva: a sky-blue caterpillar rearing up on its front segments, a row of white cumulus tufts along its back,
// dark feather antennae tipped white and a gold sun spot on the brow (the mark the grown moth carries on its wings).
// Units: forward -x, y up (feet at 0), z to the viewer; m:1 mirrors in z.
(function () {
  const MAIN = '#3f9fe4', DARK = '#2a5fb5', PALE = '#e8f5ff', CLOUD = '#ffffff', GOLD = '#ffc93a', INK = '#10183a';
  const P = [];
  let g; // current motion group: every part made while it is set carries the tag
  const put = (p) => P.push(g ? Object.assign(p, { g }) : p);
  // idle motion: a*sin(2*pi*f*phase + ph), offset so that phase 0 is exactly the still pose
  const wave = (piv, ax, amp, ph, o) => Object.assign({ piv, ax, amp, ph, bias: -amp * Math.sin(ph) }, o || {});
  const E = (c, r, col, k, o) => put(Object.assign({ c, r, col, k }, o || {}));
  const C = (a, b, ra, rb, col, k, o) => put(Object.assign({ a, b, ra, rb, col, k }, o || {}));
  const paint = (o) => put(Object.assign({ paint: 1 }, o));
  const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return v.map((x) => x / l); };
  const add = (a, b, s) => a.map((x, i) => x + b[i] * (s == null ? 1 : s));
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const rotOf = (ex, hz) => { ex = nrm(ex); const ez = nrm(add(hz, ex, -dot(hz, ex))), ey = cross(ez, ex); return [Math.atan2(ey[2], ez[2]), Math.asin(-ex[2]), Math.atan2(ex[1], ex[0])]; };
  const FE = (root, dir, len, w, th, col, k, o, n) => { dir = nrm(dir); E(add(root, dir, len / 2), [len / 2, w / 2, th], col, k, Object.assign({ rot: rotOf(dir, n || [0, 0, 1]) }, o || {})); return add(root, dir, len); };

  // body segments: lying along the ground at the back, rearing up at the front
  const seg = [[27, 6.5, 6], [19, 7.6, 7.6], [10, 8.6, 8.4], [1, 10, 8.8], [-7, 14.5, 8.6], [-12.5, 22, 8.2], [-15, 30.5, 7.8]];
  seg.forEach(([x, y, r], i) => { g = i === 0 ? 'tail' : i > 4 ? 'front' : undefined; E([x, y, 0], [r * 1.05, r, r * 0.95], MAIN, 2.4); });
  g = 'head';
  E([-17, 40, 0], [9.2, 8.6, 8.6], MAIN, 3);
  // cumulus tufts along the back + a puff at the tail
  [[17, 15.5, 6.2], [3, 19.2, 7.2], [-6.5, 27.5, 6.6]].forEach(([x, y, r], i) => { g = i === 2 ? 'front' : undefined; E([x, y, 0], [r, r * 0.9, r * 1.15], CLOUD, 1.1); });
  // cloud collar behind the head
  g = 'head';
  E([-10, 38, 0], [5.5, 5.5, 7.5], CLOUD, 1.2);
  g = 'front';
  E([-14, 34.5, 6], [4.6, 4.4, 4], CLOUD, 1.2, { m: 1 });
  g = 'tail';
  E([31.5, 9, 0], [4.2, 4, 4], CLOUD, 2);
  // stubby prolegs under the rear, small true legs held forward on the raised front
  g = undefined;
  [19, 10, 1].forEach((x) => C([x, 4, 4.6], [x - 1, 0.9, 5.6], 2.5, 2, DARK, 1.4, { m: 1 }));
  g = 'front';
  [[-11, 15, -16.5, 11.5], [-15, 22.5, -20.5, 19.5], [-17, 30, -22.5, 27.5]].forEach(([x0, y0, x1, y1]) => C([x0, y0, 5.2], [x1, y1, 6.4], 1.7, 0.6, DARK, 1, { m: 1 }));
  // feather antennae: dark plumes curving back, tipped white
  g = 'ant';
  C([-18, 47.5, 3.2], [-16, 56, 5], 1, 0.8, DARK, 0.8, { m: 1 });
  const A1 = FE([-16, 55.5, 5], [0.72, 0.66, 0.14], 10, 3.8, 0.9, DARK, 0.7, { m: 1 }, [0.1, -0.3, 1]);
  g = 'ant2';
  const A2 = FE(add(A1, [-1, -0.6, 0]), [0.97, 0.12, 0.12], 11, 3.2, 0.8, DARK, 0.7, { m: 1 }, [0.1, -0.3, 1]);
  paint({ c: add(A2, [-1.8, 0, 0]), r: [3, 2.6, 2.6], col: CLOUD, m: 1 });
  // round, alert eyes
  g = 'head';
  E([-21, 42.5, 6.2], [3.6, 4.2, 2.8], '#ffffff', 0.6);
  // paint: pale underside, gold iris + round pupil, sun spot on the brow
  g = undefined;
  paint({ c: [8, 1.5, 0], r: [26, 4.5, 10], col: PALE });
  g = 'front';
  paint({ c: [-19, 21, 0], r: [4.5, 13, 8], rot: [0, 0, 0.3], col: PALE });
  g = 'head';
  paint({ c: [-22.6, 42.3, 8.1], r: [2.4, 3, 2], col: GOLD });
  paint({ c: [-23.1, 42.5, 8.9], r: [1.3, 1.8, 1.4], col: INK });
  paint({ a: [-25.7, 37.4, 2.6], b: [-25.7, 37.4, -2.6], ra: 0.7, rb: 0.7, col: INK });
  paint({ c: [-24.5, 47, 0], r: [3, 2.6, 2.6], col: GOLD });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 62, cx: 6, parts: P,
    anim: { front: wave([-7, 15, 0], 'z', 0.08, 0), head: wave([-15.5, 34, 0], 'z', 0.1, -0.5, { up: 'front' }),
      ant: wave([-18, 47.5, 3.2], 'z', 0.15, -0.9, { up: 'head' }), ant2: wave(add(A1, [-1, -0.6, 0]), 'z', 0.24, -1.3, { up: 'ant' }),
      tail: wave([19, 7.6, 0], 'z', 0.16, 0.6) },
    // strike: rears back, then slams the raised front down and cracks both antennae forward like whips
    atk: { front: { piv: [-7, 15, 0], ax: 'z', amp: 0.42 }, head: { piv: [-15.5, 34, 0], ax: 'z', amp: 0.3, up: 'front', d: 0.05 },
      ant: { piv: [-18, 47.5, 3.2], ax: 'z', amp: 0.75, d: 0.1, up: 'head' }, ant2: { piv: add(A1, [-1, -0.6, 0]), ax: 'z', amp: 0.7, d: 0.18, up: 'ant' },
      tail: { piv: [19, 7.6, 0], ax: 'z', amp: 0.48, d: 0.12 } },
    // cast: sits up tall with the brow spot to the sky, antennae flared out to both sides, tail puff lifted
    cast: { front: { piv: [-7, 15, 0], ax: 'z', amp: -0.3 }, head: { piv: [-15.5, 34, 0], ax: 'z', amp: -0.35, up: 'front', d: 0.05 },
      antF: { piv: [-18, 47.5, 3.2], ax: 'z', amp: 0.75, up: 'head', d: 0.04 }, ant: { piv: [-18, 47.5, 3.2], ax: 'x', amp: 0.45, up: 'antF', d: 0.1 }, ant2: { piv: add(A1, [-1, -0.6, 0]), ax: 'z', amp: 0.6, d: 0.17, up: 'ant' },
      tail: { piv: [19, 7.6, 0], ax: 'z', amp: 0.7, d: 0.11 } } };
})();
