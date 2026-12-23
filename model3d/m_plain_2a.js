// 啾哨 — small grey songbird in flight, wings spread in a V: taupe cap, black bead eye in a yellow ring,
// a puffed yellow whistle sac under the throat, short fan tail, legs tucked out of sight. Line concept: a songbird that whistles
// through its throat sac and grows a long racket-streamered kite tail. Units: forward -x, y up, z to the viewer.
(function () {
  const MAIN = '#c4bba9', DARK = '#5f5648', BELLY = '#faf6ec', SAC = '#ffc928', INK = '#10183a';
  const nz = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (...v) => [0, 1, 2].map((i) => v.reduce((s, p) => s + p[i], 0)), mul = (v, s) => v.map((x) => x * s);
  // rotation laying a flat ellipsoid's long axis (local x) along u and its thin axis (local y) along n
  const orient = (u, n) => { u = nz(u); n = nz(n.map((x, i) => x - dot(n, u) * u[i])); const w = cross(u, n); return [Math.atan2(n[2], w[2]), Math.asin(-u[2]), Math.atan2(u[1], u[0])]; };
  const flat = (base, u, L, w, n, col, k, m) => Object.assign({ c: add(base, mul(nz(u), L / 2 - 1.5)), r: [L / 2, 1.3, w], rot: orient(u, n), col, k: k || 1 }, m ? { m: 1 } : {});
  // whole-model scale / nose-up tilt about a pivot (a z-rotation composes by adding to rot z)
  const xf = (parts, S, piv, th, off) => {
    const c = Math.cos(th), s = Math.sin(th);
    const P = (p) => { const x = (p[0] - piv[0]) * S, y = (p[1] - piv[1]) * S; return [piv[0] + x * c - y * s + off[0], piv[1] + x * s + y * c + off[1], p[2] * S]; };
    return parts.map((q) => {
      const o = { ...q };
      if (q.c) { o.c = P(q.c); o.r = q.r.map((v) => v * S); o.rot = q.rot ? [q.rot[0], q.rot[1], q.rot[2] + th] : [0, 0, th]; }
      else { o.a = P(q.a); o.b = P(q.b); o.ra = q.ra * S; o.rb = q.rb * S; }
      if (q.k) o.k = q.k * S;
      return o;
    });
  };
  // wing: spread up and out in a V; arm coverts, three secondaries, five fanned primaries
  const SH = [1, 38, 6], SP = nz([0.12, 0.66, 0.74]), CH = [1, 0, 0], NW = nz(cross(SP, CH)), HAND = add(SH, mul(SP, 14));
  const wing = [
    { c: add(SH, mul(SP, 8), [3, 0, 0]), r: [10, 1.8, 7], rot: orient(SP, NW), col: MAIN, k: 2, m: 1 },
    ...[[3, 11], [7, 11], [11, 10.5], [14, 10]].map(([d, L]) => flat(add(SH, mul(SP, d)), add(CH, mul(SP, 0.3)), L, 3.2, NW, MAIN, 1, 1)),
    ...[[0, 24], [0.25, 22.5], [0.5, 20], [0.75, 17], [1.0, 14]].map(([t, L]) => flat(HAND, add(mul(SP, Math.cos(t)), mul(CH, Math.sin(t))), L, 3.4, NW, DARK, 1, 1)),
  ];
  const TB = [10, 33, 0];
  const P = [
    // plump body, big round head
    { c: [0, 33, 0], r: [11.5, 9, 8.5], rot: [0, 0, 0.1], col: MAIN, k: 3 },
    { c: [-11, 38, 0], r: [8.5, 8, 8], col: MAIN, k: 5 },
    // short taupe beak
    { a: [-18.5, 38, 0], b: [-24.5, 37, 0], ra: 2.5, rb: 0.5, col: DARK, k: 1 },
    // puffed yellow whistle sac under the throat
    { c: [-10.5, 29.5, 0], r: [6.5, 6, 6.5], col: SAC, k: 2 },
    // small swept crest
    { a: [-12, 45, 0], b: [-2, 50, 0], ra: 2.6, rb: 0.4, col: DARK, k: 1.2 },
    ...wing,
    // short fan tail, centre feather longest
    ...[[-0.36, 12], [0, 15], [0.36, 12]].map(([s, L]) => flat(TB, [1, -0.18, s], L, 3.4, [0, 1, 0], DARK, 1.2)),
    // paint: belly, taupe cap, yellow eye-ring, bead eye, shine
    { paint: 1, c: [3, 26, 0], r: [12, 4.5, 9.5], col: BELLY },
    { paint: 1, c: [-10, 45, 0], r: [9.5, 4.2, 9.5], rot: [0, 0, -0.15], col: DARK },
    { paint: 1, c: [-15, 39.5, 7.2], r: [3, 3.2, 2], col: SAC, m: 1 },
    { paint: 1, c: [-15.5, 39.6, 7], r: [2.1, 2.4, 2], col: INK, m: 1 },
    { paint: 1, c: [-16.4, 40.8, 6.8], r: [0.7, 0.7, 1.8], col: '#ffffff', m: 1 },
  ];
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 64, cy: 62, cx: 10, parts: xf(P, 1.2, [0, 33, 0], -0.1, [0, 9, 0]) };  // same span/cy as plain_2b
})();
