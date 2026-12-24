// venom_4a 独瓶芽 — the guardian's young: one pitcher-plant head, far too big for its short vine neck, on two flat leaf feet.
// Its eyes glow from inside the dark pitcher and the lid hangs over them like a brow.
// Line signature (shared with venom_4x): plum pitcher with dark ribs, bone lip, eyes in the mouth, brow lid, lime drool, teal vines.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const TEAL = '#1f5560', PLUM = '#a03f8e', DEEP = '#6f2a6c', BONE = '#efe3c4', LIME = '#b9dc3c', PAD = '#3d8f74', MAW = '#1d1230';
  const sway = (piv, ax, amp, ph = 0, f = 1, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const RY = (t) => [[Math.cos(t), 0, Math.sin(t)], [0, 1, 0], [-Math.sin(t), 0, Math.cos(t)]], RX = (t) => [[1, 0, 0], [0, Math.cos(t), -Math.sin(t)], [0, Math.sin(t), Math.cos(t)]], RZ = (t) => [[Math.cos(t), -Math.sin(t), 0], [Math.sin(t), Math.cos(t), 0], [0, 0, 1]];
  // a head is written in its own frame (mouth centre at 0, facing -x), then scaled, tilted, turned to the viewer and placed at H
  const place = (H, s, tilt, turn, list) => { const M = mul(RY(turn), RZ(tilt)), at = (v) => M.map((r, i) => H[i] + s * (r[0] * v[0] + r[1] * v[1] + r[2] * v[2])); return list.map((p) => {
    const q = Object.assign({}, p);
    if (p.a) { q.a = at(p.a); q.b = at(p.b); q.ra = p.ra * s; q.rb = p.rb * s; } else { const R = mul(M, mul(RZ(p.t || 0), RX(p.tx || 0))); q.c = at(p.c); q.r = p.r.map((v) => v * s); q.rot = [Math.atan2(R[2][1], R[2][2]), Math.asin(-R[2][0]), Math.atan2(R[1][0], R[0][0])]; delete q.t; delete q.tx; }
    return q; }); };
  const H = [-17, 60, 6], TURN = 0.42;
  const head = place(H, 1, -0.12, TURN, [
    { g: 'head', a: [27, -25, 0], b: [22, -11, 0], ra: 4.5, rb: 14, col: DEEP, k: 1.5 },
    { g: 'head', a: [22, -9, 0], b: [11.5, 0, 0], ra: 15.5, rb: 13.6, col: PLUM, k: 3 },
    { g: 'head', c: [0, 0, 0], r: [4.4, 17, 17], col: BONE, k: 0.6 },
    { g: 'head', paint: 1, c: [-4, 0, 0], r: [6, 12.6, 12.6], col: MAW },
    ...[1, -1].flatMap((e) => [{ g: 'head', paint: 1, c: [-4, -1, 6 * e], r: [7, 2.7, 5], tx: -0.45 * e, col: LIME }, { g: 'head', paint: 1, c: [-4, -1.2, 5.4 * e], r: [8, 3, 1], col: MAW }]),
    { g: 'head', a: [10, 13, 0], b: [4, 17, 0], ra: 4, rb: 3.4, col: TEAL, k: 1 },
    { g: 'lid', c: [-7, 15.5, 0], r: [14.5, 3.2, 16.5], t: 0.4, col: PLUM, k: 0.6 },
    { g: 'lid', a: [-16, 12.5, 0], b: [-30, 15, 0], ra: 4.4, rb: 0.4, col: PLUM, k: 2 },
    { g: 'drip', a: [-3, -14, 4], b: [-3.4, -23, 4], ra: 1.8, rb: 2.9, col: LIME, k: 0.6 },
    ...[-0.2, 0.55, 1.2].map((u) => ({ g: 'head', paint: 1, a: [25, -20, 4 + Math.sin(u) * 6], b: [10, 14 * Math.cos(u + 0.4), 14 * Math.sin(u + 0.4)], ra: 1.4, rb: 1.6, col: DEEP })),
  ]);
  const nk = [9, 10, 0], lid = place(H, 1, -0.1, TURN, [{ a: [4, 17, 0], b: [0, 0, 0], ra: 1, rb: 1 }])[0].a;
    globalThis.MODEL = { pad: 4, yaw: 0.62, pitch: 0.14, span: 78, cx: 2, cy: 54,
    anim: {
      neck: sway(nk, 'z', 0.06), neck2: sway([17, 23, 0], 'z', 0.05, -0.6, 1, 'neck'), head: sway([9, 35, -4], 'z', 0.08, -1.1, 1, 'neck2'),
      lid: sway(lid, 'z', 0.16, -1.8, 1, 'head'), drip: sway([-19, 46, 10], 'z', 0.25, -2, 1, 'head'), leaf: sway([18, 16, 0], 'z', 0.16, -1.4, 1, 'neck'),
    },
    // coils back, then snaps forward with the lid thrown open and claps it shut
    atk: {
      neck: { piv: nk, ax: 'z', amp: 0.42, wind: 0.75 }, neck2: { piv: [17, 23, 0], ax: 'z', amp: 0.25, d: 0.03, up: 'neck' }, head: { piv: [9, 35, -4], ax: 'z', amp: -0.35, wind: 0.8, d: 0.05, up: 'neck2' },
      lid: { piv: lid, ax: 'z', amp: 0.22, wind: 4, d: 0.09, up: 'head' }, drip: { piv: [-19, 46, 10], ax: 'z', amp: -0.8, d: 0.12, up: 'head' }, leaf: { piv: [18, 16, 0], ax: 'z', amp: -0.6, d: 0.1, up: 'neck' },
    },
    // tips the pitcher up, lid wide open, ready to spit
    cast: {
      neck: { piv: nk, ax: 'z', amp: -0.14 }, neck2: { piv: [17, 23, 0], ax: 'z', amp: -0.1, d: 0.03, up: 'neck' }, head: { piv: [9, 35, -4], ax: 'z', amp: -0.3, wind: 0.6, d: 0.05, up: 'neck2' },
      lid: { piv: lid, ax: 'z', amp: -0.95, d: 0.08, up: 'head' }, drip: { piv: [-19, 46, 10], ax: 'z', amp: 0.4, d: 0.12, up: 'head' }, leaf: { piv: [18, 16, 0], ax: 'z', amp: 0.6, d: 0.1, up: 'neck' },
    },
    parts: [
      // two leaf feet and the root knot
      { c: [-7, 3, 15], r: [17, 3, 10], rot: [0, 0.35, 0], col: PAD, k: 0.6, m: 1 },
      { a: [-18, 3, 19], b: [-32, 5, 24], ra: 5, rb: 0.5, col: PAD, k: 2.5, m: 1 },
      { a: [4, 5, 3], b: [2, 4, 9], ra: 4, rb: 2.6, col: TEAL, k: 2, m: 1 },
      { c: [7, 11, 0], r: [12.5, 10.5, 12], col: TEAL, k: 2 },
      // short S-shaped neck with one side leaf
      { g: 'neck', a: [11, 15, 0], b: [18, 24, 0], ra: 6, rb: 4.8, col: TEAL, k: 4 },
      { g: 'neck2', a: [18, 24, 0], b: [9, 35, -4], ra: 4.8, rb: 4.6, col: TEAL, k: 2 },
      { g: 'leaf', c: [33, 26, 2], r: [16, 2, 7], rot: [0.7, 0, 0.55], col: PAD, k: 0.6 },
      ...head,
      ...[-0.5, 0.35, 1.2].map((u) => ({ paint: 1, a: [7 - 5 * Math.cos(u), 21, 5 * Math.sin(u)], b: [7 - 12 * Math.cos(u), 7, 12 * Math.sin(u)], ra: 0.9, rb: 1.7, col: LIME })),
      { paint: 1, a: [6, 3, 9], b: [-20, 3, 18], ra: 1.1, rb: 0.8, col: TEAL, m: 1 },
    ] };
})();
