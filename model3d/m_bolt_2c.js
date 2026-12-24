// bolt_2c — storm eel, final form: a limbless eel-dragon rearing in the air — tail coiled once beneath it, body rising in
// an S, head lunging forward with jaws open. Stage b's head crest has flared into a mane of jagged violet lightning bolts
// with yellow-lit tips; its frills have joined into one long violet ribbon fin down the back, ending in a spear tail fin;
// the pectoral ribbons stream far behind the head. Same amber / violet palette,
// cream belly and violet flank zigzag as bolt_2a / bolt_2b.
// Units: forward is -x, y up (lowest point at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#ee9e1a', DARK = '#b0600e', BELLY = '#fff0cc', GLOW = '#ffe03a', FIN = '#5234c2', FIN_D = '#3a2492', INK = '#10183a', FANG = '#fff8e8';
  const nz = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (a, d, s) => [a[0] + d[0] * s, a[1] + d[1] * s, a[2] + d[2] * s];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  // flattened ellipsoid from root to tip, lying in the plane with normal n
  const flat = (root, tip, w, th, n, col, e) => {
    const u = nz(sub(tip, root)), v = nz(cross(n, u)), ww = cross(u, v);
    const L = Math.hypot(...sub(tip, root)) / 2;
    return Object.assign({ c: [(root[0] + tip[0]) / 2, (root[1] + tip[1]) / 2, (root[2] + tip[2]) / 2], r: [L, w, th], rot: [Math.atan2(v[2], ww[2]), Math.asin(-u[2]), Math.atan2(u[1], u[0])], col, k: 0.8 }, e || {});
  };
  // spine, head end first: neck -> S rising from the coil -> one coil below -> tail. [x, y, z, r]
  const S = [
    [-24, 110, 2, 9.5], [-8, 106, 3, 11], [4, 94, 4, 12], [2, 78, 5, 12.5], [-14, 64, 5, 12.8], [-18, 48, 4, 12.8],
    [-8, 32, 1, 12.4], [10, 22, -3, 11.8], [27, 17, -13, 11], [22, 16, -30, 10.2], [1, 16, -34, 9.4], [-18, 14, -23, 8.6],
    [-23, 10.5, -4, 7.6], [-9, 8.5, 12, 6.6], [11, 10, 14, 5.4], [25, 20, 7, 4.2], [32, 32, 0, 3.1],
  ];
  const N = S.length, P = [];
  // idle motion: turn about piv by amp * sin(2*pi*f*phase + ph); the bias cancels the offset at phase 0, so frame 0 is the still pose
  const sw = (piv, ax, amp, ph, e) => Object.assign({ piv, ax, amp, ph, bias: -amp * Math.sin(ph) }, e || {});
  const seg = (i) => (i <= 1 ? 'head' : i >= 16 ? 'tail2' : i >= 15 ? 'tail' : i <= 3 ? 'b1' : i <= 6 ? 'b2' : undefined); // moving group of the spine piece S[i-1]..S[i]
  for (let i = 1; i < N; i++) P.push({ g: seg(i), a: S[i - 1].slice(0, 3), b: S[i].slice(0, 3), ra: S[i - 1][3], rb: S[i][3], col: MAIN, k: 1.4 });
  const at = (f) => { const i = Math.max(0, Math.min(N - 2, Math.floor(f))), w = f - i, A = S[i], B = S[i + 1]; return [0, 1, 2, 3].map((k) => A[k] * (1 - w) + B[k] * w); };
  const tanf = (f) => nz(sub(at(Math.min(N - 1, f + 0.3)), at(Math.max(0, f - 0.3))).slice(0, 3));
  // back direction: up along the neck, backwards (+x) along the rising S, up on the coil
  const backf = (f) => {
    const R = f < 2 ? [0.25, 1, 0] : f < 6.5 ? [1, 0.12, 0] : f < 8 ? [0.6, 0.8, 0] : f < 14 ? [0, 1, 0] : [-0.7, 0.7, 0], t = tanf(f), d = R[0] * t[0] + R[1] * t[1] + R[2] * t[2];
    return nz([R[0] - d * t[0], R[1] - d * t[1], R[2] - d * t[2]]);
  };
  const V = nz([-0.58, 0.14, 0.81]); // towards the camera
  // head: long eel skull, slightly open jaws with an underbite, tubular nostrils
  const H0 = S[0];
  P.push(
    { g: 'head', c: [H0[0] - 13, H0[1] + 2, H0[2]], r: [13, 9, 9.4], rot: [0, 0, 0.05], col: MAIN, k: 4 },
    { g: 'head', a: [H0[0] - 18, H0[1] + 2.5, H0[2]], b: [H0[0] - 40, H0[1] - 1, H0[2]], ra: 7.2, rb: 4.4, col: MAIN, k: 4 },
    { g: 'maw', a: [H0[0] - 12, H0[1] - 3, H0[2]], b: [H0[0] - 23, H0[1] - 4, H0[2]], ra: 3.4, rb: 2.6, col: '#7a1230', k: 0.3 }, // mouth lining, deep between the jaws
    { g: 'jaw', a: [H0[0] - 14, H0[1] - 6, H0[2]], b: [H0[0] - 40, H0[1] - 13.5, H0[2]], ra: 5.2, rb: 3.2, col: MAIN, k: 2 },
    { g: 'jaw', a: [H0[0] - 39.5, H0[1] - 12.5, H0[2] + 2.4], b: [H0[0] - 39.5, H0[1] - 6.5, H0[2] + 2.6], ra: 1.4, rb: 0.2, col: FANG, k: 0.4, m: 1 },
    { g: 'head', a: [H0[0] - 34, H0[1] - 2.5, H0[2] + 3.6], b: [H0[0] - 34.4, H0[1] - 7.4, H0[2] + 3.8], ra: 1.1, rb: 0.2, col: FANG, k: 0.4, m: 1 },
    { g: 'head', a: [H0[0] - 37, H0[1] + 3.6, H0[2] + 2.4], b: [H0[0] - 39.5, H0[1] + 6.4, H0[2] + 2.8], ra: 1.1, rb: 0.8, col: MAIN, k: 0.8, m: 1 },
    // narrow, confident eye under a hard brow
    { g: 'head', c: [H0[0] - 22, H0[1] + 5, H0[2] + 6.6], r: [4.3, 2.7, 2.6], rot: [0, 0, -0.14], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [H0[0] - 28, H0[1] + 6.6, H0[2] + 6.2], b: [H0[0] - 15, H0[1] + 8.4, H0[2] + 6.4], ra: 1.4, rb: 2.2, col: DARK, k: 1.4, m: 1 },
  );
  // lightning mane: jagged violet bolts flared in a fan from the skull (long - short kink - long, yellow-lit tips)
  const bolt = (root, deg, L, w, m) => {
    const t = (deg * Math.PI) / 180, d = [Math.cos(t), Math.sin(t), 0], q = [-d[1], d[0], 0];
    const k1 = add(add(root, d, 0.56 * L), q, 0.2 * L), k2 = add(add(root, d, 0.5 * L), q, -0.1 * L), tp = add(add(root, d, L), q, 0.1 * L);
    P.push({ g: 'mane', a: root, b: k1, ra: w, rb: w * 0.82, col: FIN, k: 1.2, m }, { g: 'mane', a: k1, b: k2, ra: w * 0.82, rb: w * 0.75, col: FIN, k: 0.5, m }, { g: 'mane', a: k2, b: tp, ra: w * 0.75, rb: 0.3, col: FIN, k: 0.5, m },
      { g: 'mane', paint: 1, c: add(tp, nz(sub(k2, tp)), 3.5), r: [4.5, 4.5, 4.5], col: GLOW, m });
  };
  bolt([H0[0] - 15, H0[1] + 9, 0], 104, 24, 3, 0);
  bolt([H0[0] - 6, H0[1] + 10, 0], 76, 31, 3.3, 0);
  bolt([H0[0] + 5, H0[1] + 9.5, 0], 48, 31, 3.2, 0);
  bolt([H0[0] + 15, H0[1] + 7, 0], 20, 24, 2.8, 0);
  // long ribbon fins streaming back from the sides of the head, out into the air behind the neck
  {
    const R = [[H0[0] + 1, H0[1] + 2, 10.5], [H0[0] + 17, H0[1] + 1, 15], [H0[0] + 32, H0[1] + 7, 15], [H0[0] + 50, H0[1] - 1, 14], [H0[0] + 66, H0[1] + 5, 12]];
    for (let j = 1; j < R.length; j++) { const u = nz(sub(R[j], R[j - 1])); P.push(flat(add(R[j - 1], u, j > 1 ? -4 : 0), add(R[j], u, j < R.length - 1 ? 3 : 0), [4.4, 5, 4.2, 3][j - 1], 0.9, nz([-0.3, j % 2 ? 0.6 : 0.3, 0.8]), FIN, { g: j > 2 ? 'ribbon2' : 'ribbon', m: 1, k: j > 1 ? 1.4 : 0.5 })); }
  }
  // one continuous ribbon fin down the back, over the coil and into the tail
  const finH = (f) => 6 + 5.5 * Math.min(1, (f - 1.8) / 2) - 6.5 * Math.min(1, Math.max(0, (f - 6.5) / 2.5));
  for (let f = 1.8; f <= 15.6; f += 0.8) {
    const q = at(f), p = q.slice(0, 3), o = backf(f), t = tanf(f), h = finH(f), c = add(p, o, q[3] * 0.7 + h * 0.3);
    P.push(flat(add(c, t, -10), add(c, t, 10), h, 1.1, nz(cross(t, o)), FIN, { g: f > 1.9 ? seg(Math.ceil(f)) : 'b1', k: 0.6 }));
  }
  for (const f of [3.2, 4.8, 6.4]) { const q = at(f), o = backf(f); P.push({ g: seg(Math.ceil(f)), paint: 1, c: add(q.slice(0, 3), o, q[3] * 0.7 + finH(f) * 1.35), r: [4.6, 4.6, 3.4], col: GLOW }); }
  // spear-shaped tail fin
  {
    const p = S[N - 1].slice(0, 3), t = tanf(N - 1), o = backf(N - 1), n = nz(cross(t, o));
    P.push(
      flat(add(p, t, -2), add(add(p, t, 30), o, 1), 4.6, 1.2, n, FIN, { g: 'tail2', k: 0.5 }),
      { g: 'tail2', paint: 1, c: add(add(p, t, 30), o, 1), r: [9, 9, 4], col: GLOW },
    );
  }
  // cream belly on the front of the rising body (the coil keeps it underneath)
  for (let i = 1; i <= 8; i++) {
    const fa = i - 1, fb = i, A = at(fa), B = at(fb), da = backf(fa), db = backf(fb);
    P.push({ g: seg(i), paint: 1, a: add(A.slice(0, 3), da, -A[3] * 0.45), b: add(B.slice(0, 3), db, -B[3] * 0.45), ra: A[3] * 0.78, rb: B[3] * 0.78, col: BELLY });
  }
  P.push({ g: 'jaw', paint: 1, c: [H0[0] - 26, H0[1] - 11, H0[2]], r: [15, 3.5, 7], col: BELLY });
  // eye colour, slit pupil, nostril
  P.push(
    { g: 'head', paint: 1, c: [H0[0] - 24, H0[1] + 5, H0[2] + 9], r: [2.4, 2.2, 1.8], col: GLOW, m: 1 },
    { g: 'head', paint: 1, c: [H0[0] - 24.4, H0[1] + 5, H0[2] + 9.3], r: [0.8, 2, 1.4], col: INK, m: 1 },
  );
  // violet zigzag electric-organ line down the near flank of the rising S
  {
    const zz = [];
    for (let j = 0; j <= 5; j++) {
      const f = 2.4 + j * 0.95, q = at(f), p = q.slice(0, 3), t = tanf(f), o = backf(f);
      let sd = nz(cross(o, t)); if (sd[0] * V[0] + sd[1] * V[1] + sd[2] * V[2] < 0) sd = sd.map((v) => -v);
      const vv = nz([sd[0] + V[0] * 0.6, sd[1] + V[1] * 0.6, sd[2] + V[2] * 0.6]);
      zz.push(add(add(p, vv, q[3] * 0.9), o, (j % 2 ? 0.5 : -0.5) * q[3]));
    }
    for (let i = 1; i < zz.length; i++) P.push({ g: seg(Math.ceil(2.4 + (i - 0.5) * 0.95)), paint: 1, a: zz[i - 1], b: zz[i], ra: 2.1, rb: 2.1, col: FIN });
  }
  // lift so the lowest point sits at y = 0, then size it to ~130 units at the mane tips
  let lo = 1e9, hi = -1e9;
  for (const q of P) if (!q.paint) { if (q.c) { lo = Math.min(lo, q.c[1] - q.r[1]); hi = Math.max(hi, q.c[1] + q.r[1]); } else { lo = Math.min(lo, q.a[1] - q.ra, q.b[1] - q.rb); hi = Math.max(hi, q.a[1] + q.ra, q.b[1] + q.rb); } }
  const K = 130 / (hi - lo);
  for (const q of P) { if (q.c) q.c[1] -= lo; if (q.a) { q.a[1] -= lo; q.b[1] -= lo; } }
  for (const q of P) { for (const f of ['c', 'a', 'b']) if (q[f]) q[f] = q[f].map((v) => v * K); if (q.r) q.r = q.r.map((v) => v * K); if (q.ra != null) { q.ra *= K; q.rb *= K; } if (q.k) q.k *= K; }
  const Z = (piv, amp, up, d) => ({ piv: piv.slice(0, 3), ax: 'z', amp, up, d: d || 0 }); // clip group: turn in the side view (+ = head down / tail up)
  const HJ = [H0[0] - 13, H0[1] - 4, 0]; // jaw hinge
  const anim = {
    head: sw(S[1].slice(0, 3), 'z', 0.08, 0), mane: sw([H0[0], H0[1] + 4, 0], 'z', 0.13, -0.5, { up: 'head' }),
    ribbon: sw([H0[0] + 1, H0[1] + 2, 10.5], 'z', 0.16, 0.4, { up: 'head' }), ribbon2: sw([H0[0] + 32, H0[1] + 7, 15], 'z', 0.32, -0.6, { up: 'ribbon' }),
    tail: sw(S[14].slice(0, 3), 'z', 0.14, 0.9), tail2: sw(S[15].slice(0, 3), 'z', 0.24, 0.5, { up: 'tail' }),
    jaw: Z(HJ, 0, 'head'), maw: Z(HJ, 0, 'head'), // still in the idle loop, ride on the head
  };
  // strike: the whole towering neck crashes down and forward from the coil, jaws gaping, mane and ribbons swept back, spear tail flicked
  const atk = {
    b2: Z(S[6], 0.13), b1: Z(S[3], 0.8, 'b2', 0.04), head: Z(S[1], -0.5, 'b1', 0.06), jaw: Z(HJ, 0.4, 'head', 0.04), maw: Z(HJ, 0.2, 'head', 0.04),
    mane: Z([H0[0], H0[1] + 4, 0], -0.5, 'head', 0.11), ribbon: Z([H0[0] + 1, H0[1] + 2, 10.5], -0.21, 'head', 0.09), ribbon2: Z([H0[0] + 32, H0[1] + 7, 15], 0.3, 'ribbon', 0.17),
    tail: Z(S[14], -0.1, undefined, 0.06), tail2: Z(S[15], 0.3, 'tail', 0.16),
  };
  // cast: rears back over the coil and roars upward, lightning mane thrown forward, side ribbons raised like wings, tail spear shaken out behind
  const cast = {
    b2: Z(S[6], -0.14), b1: Z(S[3], -0.12, 'b2', 0.04), head: Z(S[1], -0.35, 'b1', 0.07), jaw: Z(HJ, 0.5, 'head', 0.06), maw: Z(HJ, 0.25, 'head', 0.06),
    mane: Z([H0[0], H0[1] + 4, 0], 0.8, 'head', 0.12), ribbon: Z([H0[0] + 1, H0[1] + 2, 10.5], 0.35, 'head', 0.07), ribbon2: Z([H0[0] + 32, H0[1] + 7, 15], 0.5, 'ribbon', 0.15),
    tail: Z(S[14], -0.25, undefined, 0.06), tail2: Z(S[15], -0.5, 'tail', 0.16),
  };
  for (const a of [anim, atk, cast].flatMap((q) => Object.values(q))) a.piv = [a.piv[0] * K, (a.piv[1] - lo) * K, a.piv[2] * K]; // same lift and scale as the parts
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 67, cx: 4, anim, atk, cast, parts: P };
})();
