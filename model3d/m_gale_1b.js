// 云羽兽 — young cloud moth: the larva has grown wings. It glides low with its legs tucked: sky-blue forewings raised in a V with
// white cloud margins and a gold sun eyespot, white hindwings trailing long streamer tails that end in puffs of white smoke,
// a cloud ruff at the neck and big dark feather antennae. Units: forward -x, y up (ground at 0), z to the viewer; m:1 mirrors in z.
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

  // head, cloud ruff, thorax, tapering abdomen with a smoke-puff tip
  g = 'head';
  E([-22, 48, 0], [8.5, 8, 8], MAIN, 3);
  g = 'body';
  E([-14, 48, 0], [6.5, 9, 10], CLOUD, 1.5);
  E([-15, 41.5, 6.5], [5, 5, 4.5], CLOUD, 1.2, { m: 1 });
  E([-12, 54.5, 5], [5, 5, 4.5], CLOUD, 1.2, { m: 1 });
  E([-4, 44, 0], [10, 9.5, 9], MAIN, 3);
  E([12, 40, 0], [12, 8, 7.5], MAIN, 3, { rot: [0, 0, -0.15] });
  E([26, 36, 0], [8, 6, 5.5], MAIN, 2.5, { rot: [0, 0, -0.25] });
  // six legs tucked under while gliding
  [[-8, 37.5, -11, 32.5, 6.5], [2, 36, 5, 31.5, 7]].forEach(([x0, y0, x1, y1, z1]) => C([x0, y0, 5], [x1, y1, z1], 1.8, 0.9, DARK, 1, { m: 1 }));
  // hindwings (white) with streamer tails and smoke puffs
  // wing as a fan of flat blades from root R in a plane tilted out by phi: blades [deg, len, width]; returns the point (deg, r)
  const fan = (R, phi, blades, col, k) => { const e1 = [Math.cos(phi), 0, Math.sin(phi)], n = [-Math.sin(phi), 0, Math.cos(phi)], d = (deg) => add(e1.map((x) => x * Math.cos((deg * Math.PI) / 180)), [0, 1, 0], Math.sin((deg * Math.PI) / 180)); blades.forEach(([deg, len, w]) => FE(R, d(deg), len, w, 1.5, col, k, { m: 1 }, n)); return (deg, r) => add(R, d(deg), r); };
  g = 'hind';
  const H = fan([6, 44, 6], 0.35, [[-8, 25, 12], [-30, 22, 12]], CLOUD, 1.2);
  g = 'stream';
  fan([7, 44, 6], 0.35, [[-24, 46, 5.2]], MAIN, 1);
  paint({ c: H(-24, 42), r: [6, 5, 5], col: CLOUD, m: 1 });
  // forewings raised in a V: sky-blue, white cloud margin, gold sun eyespot
  g = 'wing';
  const F = fan([-2, 50, 7], 0.3, [[80, 37, 10], [62, 38, 13], [43, 31, 13], [24, 23, 10]], MAIN, 1.2);
  paint({ c: F(80, 33), r: [5, 5, 4], col: CLOUD, m: 1 });
  paint({ c: F(62, 35), r: [5.5, 5.5, 4], col: CLOUD, m: 1 });
  paint({ c: F(43, 28.5), r: [5, 5, 4], col: CLOUD, m: 1 });
  paint({ c: F(58, 20), r: [5.4, 5.4, 4], col: DARK, m: 1 });
  paint({ c: F(58, 20), r: [4.1, 4.1, 4.2], col: GOLD, m: 1 });
  // feather antennae: dark plumes curving back, tipped white
  g = 'ant';
  C([-21, 55, 2.6], [-18.5, 62, 3.6], 1, 0.8, DARK, 0.8, { m: 1 });
  const A1 = FE([-18.5, 61.5, 3.6], [0.72, 0.66, 0.14], 14, 4.6, 1, DARK, 0.8, { m: 1 }, [0.1, -0.3, 1]);
  g = 'ant2';
  const A2 = FE(add(A1, [-1.2, -0.8, 0]), [0.97, 0.12, 0.12], 15, 3.8, 0.9, DARK, 0.8, { m: 1 }, [0.1, -0.3, 1]);
  paint({ c: add(A2, [-2.2, 0, 0]), r: [3.8, 3, 3], col: CLOUD, m: 1 });
  // eye (near side), narrower and more confident than the larva's
  g = 'head';
  E([-26, 50, 6], [3.4, 3.6, 2.6], '#ffffff', 0.6);
  paint({ c: [-27.4, 50, 8], r: [2.2, 2.6, 2], col: GOLD });
  paint({ c: [-27.9, 50, 8.7], r: [0.7, 2.2, 1.5], col: INK });
  // paint: sun spot on the brow, abdomen bands, pale underside
  paint({ c: [-28.5, 54, 0], r: [2.8, 2.4, 2.4], col: GOLD });
  g = 'body';
  paint({ c: [9, 40.5, 0], r: [1.3, 9, 8.5], col: DARK });
  paint({ c: [19, 38, 0], r: [1.2, 7.5, 7], rot: [0, 0, -0.2], col: DARK });
  paint({ c: [4, 33.5, 0], r: [24, 3, 7.5], col: PALE });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 62, cx: 6, parts: P,
    anim: { wing: wave([-2, 50, 7], 'x', 0.36, -0.9), hind: wave([6, 44, 6], 'z', 0.11, -0.4), stream: wave([7, 44, 6], 'z', 0.12, -1, { up: 'hind' }),
      head: wave([-15, 47, 0], 'z', 0.07, 0), ant: wave([-21, 55, 2.6], 'z', 0.13, -0.6, { up: 'head' }), ant2: wave(add(A1, [-1.2, -0.8, 0]), 'z', 0.2, -1.1, { up: 'ant' }) },
    // strike: wing buffet - the glider tips into a dive and both forewings scythe forward over the head, antennae pressed back, streamers kicked up
    atk: { body: { piv: [0, 44, 0], ax: 'z', amp: 0.3 }, wingF: { piv: [-2, 50, 7], ax: 'z', amp: 1.15, up: 'body' }, wing: { piv: [-2, 50, 7], ax: 'x', amp: 0.35, up: 'wingF', d: 0.03 }, hind: { piv: [6, 44, 6], ax: 'z', amp: 0.35, d: 0.09, up: 'body' },
      stream: { piv: [7, 44, 6], ax: 'z', amp: 0.4, d: 0.16, up: 'hind' }, head: { piv: [-15, 47, 0], ax: 'z', amp: 0.15, up: 'body', d: 0.05 },
      ant: { piv: [-21, 55, 2.6], ax: 'z', amp: -0.4, d: 0.1, up: 'head' }, ant2: { piv: add(A1, [-1.2, -0.8, 0]), ax: 'z', amp: -0.2, d: 0.17, up: 'ant' } },
    // cast: rears up with the wings flung wide to both sides, streamers spread, brow spot raised
    cast: { body: { piv: [0, 44, 0], ax: 'z', amp: -0.42 }, wingX: { piv: [-2, 50, 7], ax: 'x', amp: 0.4, up: 'body' }, wing: { piv: [-2, 50, 7], ax: 'y', amp: -0.95, up: 'wingX', d: 0.04 }, hindZ: { piv: [6, 44, 6], ax: 'z', amp: 0.6, up: 'body' }, hind: { piv: [6, 44, 6], ax: 'y', amp: -0.5, up: 'hindZ', d: 0.1 },
      stream: { piv: [7, 44, 6], ax: 'y', amp: -0.3, d: 0.18, up: 'hind' }, head: { piv: [-15, 47, 0], ax: 'z', amp: -0.15, up: 'body', d: 0.05 },
      antF: { piv: [-21, 55, 2.6], ax: 'z', amp: 0.6, up: 'head', d: 0.04 }, ant: { piv: [-21, 55, 2.6], ax: 'x', amp: 0.4, up: 'antF', d: 0.09 }, ant2: { piv: add(A1, [-1.2, -0.8, 0]), ax: 'z', amp: 0.5, d: 0.16, up: 'ant' } } };
})();
