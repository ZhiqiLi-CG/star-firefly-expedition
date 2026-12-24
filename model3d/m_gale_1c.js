// 穹云凰 — great sky moth: the cloud moth risen upright and grown huge. Long swept sky-blue forewings raised in a wide V, each with a
// scalloped white cloud margin and a gold sun eyespot; below them broad white cumulus hindwings ("cloud wings"); a heavy cloud mane,
// long dark feather antennae tipped white and a sharp, narrowed eye. Units: forward -x, y up (ground at 0), z to the viewer;
// m:1 mirrors in z. Built at natural size and scaled by S at the end.
(function () {
  const MAIN = '#3f9fe4', DARK = '#2a5fb5', PALE = '#e8f5ff', CLOUD = '#ffffff', GOLD = '#ffc93a', INK = '#10183a';
  const S = 1.12, DY = -12; // final size: y' = S * y + DY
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
  // wing as a fan of flat blades from root R in a plane tilted out by phi: blades [deg, len, width]; returns the point (deg, r)
  const fan = (R, phi, blades, col, k) => { const e1 = [Math.cos(phi), 0, Math.sin(phi)], n = [-Math.sin(phi), 0, Math.cos(phi)], d = (deg) => add(e1.map((x) => x * Math.cos((deg * Math.PI) / 180)), [0, 1, 0], Math.sin((deg * Math.PI) / 180)); blades.forEach(([deg, len, w]) => FE(R, d(deg), len, w, 1.6, col, k, { m: 1 }, n)); return (deg, r) => add(R, d(deg), r); };

  // upright body: deep thorax, one smooth tapering abdomen
  g = 'body';
  E([0, 66, 0], [12, 13, 11], MAIN, 3);
  g = 'abdomen';
  C([4, 57, 0], [18, 24, 0], 10, 2, MAIN, 4);
  // head + heavy cloud mane
  g = 'head';
  E([-9, 82, 0], [9.5, 9, 9], MAIN, 3);
  g = 'body';
  E([-1, 76, 0], [9, 10, 13.5], CLOUD, 1.5);
  E([-5, 69, 9], [7, 7, 5.5], CLOUD, 1.2, { m: 1 });
  E([3, 82, 9], [6.5, 6.5, 5.5], CLOUD, 1.2, { m: 1 });
  E([-10, 70, 0], [6.5, 7, 9], CLOUD, 1.2);
  // folded forelegs
  g = 'leg';
  C([-7, 62, 6], [-12, 58.5, 8], 2.2, 1.6, DARK, 1, { m: 1 });
  C([-12, 58.5, 8], [-12.5, 53.5, 8.5], 1.6, 0.7, DARK, 0.8, { m: 1 });
  // white cumulus hindwings
  g = 'hind';
  fan([7, 62, 7], 1.3, [[-5, 40, 20], [-28, 38, 20], [-50, 30, 16]], CLOUD, 1.2);
  // long swept forewings raised in a wide V
  g = 'wing';
  const F = fan([2, 72, 8], 1.3, [[52, 64, 11], [38, 56, 18], [24, 48, 18], [10, 36, 14]], MAIN, 1.2);
  paint({ c: F(52, 59.5), r: [6.5, 6.5, 5.5], col: CLOUD, m: 1 });
  paint({ c: F(38, 51), r: [7.5, 7.5, 5.5], col: CLOUD, m: 1 });
  paint({ c: F(24, 43.5), r: [7, 7, 5.5], col: CLOUD, m: 1 });
  paint({ c: F(10, 32), r: [6, 6, 5.5], col: CLOUD, m: 1 });
  paint({ c: F(34, 28), r: [8.5, 8.5, 5.5], col: DARK, m: 1 });
  paint({ c: F(34, 28), r: [6.6, 6.6, 5.7], col: GOLD, m: 1 });
  paint({ c: F(34, 28), r: [2.5, 2.5, 5.9], col: CLOUD, m: 1 });
  // long feather antennae: dark plumes curving back, tipped white
  g = 'ant';
  C([-10, 89, 2.6], [-7, 97, 4], 1.2, 0.9, DARK, 0.8, { m: 1 });
  const A1 = FE([-7, 96.5, 4], [0.72, 0.66, 0.14], 18, 5.5, 1.1, DARK, 0.8, { m: 1 }, [0.1, -0.3, 1]);
  g = 'ant2';
  const A2 = FE(add(A1, [-1.5, -1, 0]), [0.97, 0.12, 0.12], 20, 4.6, 1, DARK, 0.8, { m: 1 }, [0.1, -0.3, 1]);
  paint({ c: add(A2, [-2.5, 0, 0]), r: [4.5, 3.5, 3.5], col: CLOUD, m: 1 });
  // fierce eye with a brow ridge
  g = 'head';
  E([-14, 84, 5.8], [3.4, 3, 2.5], '#ffffff', 0.6);
  C([-18.5, 86.2, 6.2], [-10, 88.4, 6.8], 1, 1.5, DARK, 1);
  paint({ c: [-15.3, 84, 7.7], r: [2.2, 2.3, 1.9], col: GOLD });
  paint({ c: [-15.8, 84, 8.4], r: [0.6, 2, 1.4], col: INK });
  // paint: sun spot on the brow, pale chest
  paint({ c: [-16.5, 87, 0], r: [2.8, 2.4, 2.4], col: GOLD });
  g = 'body';
  paint({ c: [-9, 58, 0], r: [4, 9, 8], col: PALE });
  // scale to final size
  const sc = (p) => [p[0] * S, p[1] * S + DY, p[2] * S];
  P.forEach((p) => {
    ['c', 'a', 'b'].forEach((key) => { if (p[key]) p[key] = sc(p[key]); });
    if (p.r) p.r = p.r.map((x) => x * S);
    if (p.ra != null) { p.ra *= S; p.rb *= S; }
    if (p.k != null) p.k *= S;
  });
  globalThis.MODEL = { pad: 3, yaw: 0.62, pitch: 0.14, span: 72, cy: 62, cx: 6, parts: P,
    anim: { wing: wave(sc([2, 72, 8]), 'x', 0.32, -1.2), hind: wave(sc([7, 62, 7]), 'x', 0.22, -1.6),
      abdomen: wave(sc([4, 57, 0]), 'z', 0.1, 0.4), leg: wave(sc([-7, 62, 6]), 'z', 0.12, 0),
      head: wave(sc([-6, 78, 0]), 'z', 0.06, 0), ant: wave(sc([-10, 89, 2.6]), 'z', 0.1, -0.6, { up: 'head' }), ant2: wave(sc(add(A1, [-1.5, -1, 0])), 'z', 0.18, -1.1, { up: 'ant' }) },
    // strike: the whole moth pitches forward, all four wings beat down and forward (wingF / hindF add the forward sweep)
    // while the abdomen lashes through underneath and the antennae whip over the head
    atk: { body: { piv: sc([-18, 66, 0]), ax: 'z', amp: 0.3 }, wingF: { piv: sc([2, 72, 8]), ax: 'z', amp: 0.25, up: 'body' }, wing: { piv: sc([2, 72, 8]), ax: 'x', amp: 0.66, up: 'wingF', d: 0.03 },
      hindF: { piv: sc([7, 62, 7]), ax: 'z', amp: 0.2, d: 0.1, up: 'body' }, hind: { piv: sc([7, 62, 7]), ax: 'x', amp: 0.35, d: 0.1, up: 'hindF' },
      abdomen: { piv: sc([4, 57, 0]), ax: 'z', amp: -1.22, d: 0.05, up: 'body' }, leg: { piv: sc([-7, 62, 6]), ax: 'z', amp: -0.6, up: 'body', d: 0.07 },
      head: { piv: sc([-6, 78, 0]), ax: 'z', amp: 0.12, up: 'body', d: 0.04 }, ant: { piv: sc([-10, 89, 2.6]), ax: 'z', amp: 0.95, d: 0.1, up: 'head' }, ant2: { piv: sc(add(A1, [-1.5, -1, 0])), ax: 'z', amp: 0.6, d: 0.17, up: 'ant' } },
    // cast: leans back, brow to the sky, wings and hindwings opened into one wide disc, forelegs and antennae spread
    cast: { body: { piv: sc([45, 66, 0]), ax: 'z', amp: -0.2 }, wing: { piv: sc([2, 72, 8]), ax: 'x', amp: 0.24, up: 'body', d: 0.03 }, hind: { piv: sc([7, 62, 7]), ax: 'x', amp: 0.3, up: 'body', d: 0.1 },
      abdomen: { piv: sc([4, 57, 0]), ax: 'z', amp: 0.35, up: 'body', d: 0.09 }, leg: { piv: sc([-7, 62, 6]), ax: 'x', amp: -0.9, up: 'body', d: 0.06 },
      head: { piv: sc([-6, 78, 0]), ax: 'z', amp: -0.25, up: 'body', d: 0.04 }, antF: { piv: sc([-10, 89, 2.6]), ax: 'z', amp: 0.3, up: 'head', d: 0.05 }, ant: { piv: sc([-10, 89, 2.6]), ax: 'x', amp: 0.45, up: 'antF', d: 0.1 }, ant2: { piv: sc(add(A1, [-1.5, -1, 0])), ax: 'z', amp: 0.2, d: 0.17, up: 'ant' } } };
})();
