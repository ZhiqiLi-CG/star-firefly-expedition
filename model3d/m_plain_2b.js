// 鸣筝雀 — the grey songbird grown into a long kite-tailed flier: big fanned wings spread in a V, a swept taupe crest,
// a golden whistle sac on the throat, and a kite tail — two long wire-thin streamers curving out in a lyre, each ending
// in a dark racket vane with a yellow tip. Legs tucked out of sight. Units: forward -x, y up, z to the viewer.
(function () {
  const MAIN = '#c4bba9', DARK = '#5f5648', BELLY = '#faf6ec', SAC = '#ffc928', INK = '#10183a';
  const nz = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (...v) => [0, 1, 2].map((i) => v.reduce((s, p) => s + p[i], 0)), mul = (v, s) => v.map((x) => x * s);
  const orient = (u, n) => { u = nz(u); n = nz(n.map((x, i) => x - dot(n, u) * u[i])); const w = cross(u, n); return [Math.atan2(n[2], w[2]), Math.asin(-u[2]), Math.atan2(u[1], u[0])]; };
  const flat = (base, u, L, w, n, col, k, m) => Object.assign({ c: add(base, mul(nz(u), L / 2 - 1.5)), r: [L / 2, 1.3, w], rot: orient(u, n), col, k: k || 1 }, m ? { m: 1 } : {});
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
  // big wing spread in a V: coverts, four secondaries, six long fanned primaries
  const SH = [-4, 63, 7], SP = nz([0.12, 0.68, 0.72]), CH = [1, 0, 0], NW = nz(cross(SP, CH)), HAND = add(SH, mul(SP, 22));
  const wing = [
    { c: add(SH, mul(SP, 12), [4.5, 0, 0]), r: [15, 2, 10], rot: orient(SP, NW), col: MAIN, k: 2, m: 1 },
    ...[[3, 16], [8, 16], [13, 15.5], [18, 15], [22, 14]].map(([d, L]) => flat(add(SH, mul(SP, d)), add(CH, mul(SP, 0.3)), L, 4, NW, MAIN, 1, 1)),
    ...[[0, 40], [0.2, 38], [0.4, 35], [0.6, 31], [0.8, 26], [1.0, 20]].map(([t, L]) => flat(HAND, add(mul(SP, Math.cos(t)), mul(CH, Math.sin(t))), L, 4.6, NW, DARK, 1, 1)),
  ];
  // kite tail: wire streamer in three segments curving out, back and up, ending in a racket vane with a yellow tip
  const TB = [15, 57, 0], UP = [0, 1, 0];
  const streamer = (() => {
    const out = []; let p = [TB[0], TB[1], 2];
    for (const [d, L] of [[[1, -0.14, 0.36], 18], [[1, 0, 0.1], 18], [[1, 0.32, -0.1], 14]]) {
      out.push({ ...flat(p, d, L, 1.3, UP, DARK, 1, 1), r: [L / 2, 0.9, 1.3] }); p = add(p, mul(nz(d), L - 3));
    }
    const dv = nz([1, 0.45, -0.1]);
    out.push(flat(add(p, [-1, 0, 0]), dv, 17, 5, UP, DARK, 1, 1));
    out.push({ c: add(p, mul(dv, 15)), r: [5, 1.6, 4.4], rot: orient(dv, UP), col: SAC, k: 1, m: 1 });
    return out;
  })();
  const P = [
    // sleek body, deep chest, smaller head
    { c: [0, 58, 0], r: [16, 9.5, 9], rot: [0, 0, 0.08], col: MAIN, k: 3 },
    { c: [-13, 59.5, 0], r: [9.5, 9.5, 9], col: MAIN, k: 5 },
    { c: [-25, 64, 0], r: [8.2, 7.6, 7.6], col: MAIN, k: 5 },
    { a: [-32, 64, 0], b: [-41, 62.5, 0], ra: 2.5, rb: 0.4, col: DARK, k: 1 },
    // golden whistle sac on the throat
    { c: [-21, 55, 0], r: [7.5, 7, 7.2], col: SAC, k: 2 },
    // swept taupe crest: a long central plume and two side plumes
    { a: [-26, 71, 0], b: [-14, 80, 0], ra: 2.6, rb: 1.5, col: DARK, k: 1.2 },
    { a: [-14, 80, 0], b: [-1, 85, 0], ra: 1.5, rb: 0.3, col: DARK, k: 0.8 },
    { a: [-25, 70, 2.5], b: [-8, 74, 6], ra: 1.8, rb: 0.3, col: DARK, k: 1, m: 1 },
    ...wing,
    ...streamer,
    // short fan between the streamers
    ...[-0.28, 0, 0.28].map((s) => flat(TB, [1, -0.1, s], 18, 3.8, UP, DARK, 1.2)),
    // paint: belly, taupe cap, yellow eye-ring, bead eye, lid, shine
    { paint: 1, c: [0, 50.5, 0], r: [15, 4.2, 9.5], col: BELLY },
    { paint: 1, c: [-22, 69.5, 0], r: [8.5, 3, 8.5], rot: [0, 0, -0.15], col: DARK },
    { paint: 1, c: [-28, 65, 7], r: [2.8, 2.8, 2], col: SAC, m: 1 },
    { paint: 1, c: [-28.5, 65, 6.8], r: [1.9, 1.9, 2], col: INK, m: 1 },
    { paint: 1, c: [-27.8, 67.2, 6.8], r: [3.4, 1.2, 2.2], rot: [0, 0, 0.2], col: MAIN, m: 1 },
    { paint: 1, c: [-29.2, 65.8, 6.6], r: [0.6, 0.6, 1.8], col: '#ffffff', m: 1 },
  ];
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 64, cy: 62, cx: 10, parts: xf(P, 1, [0, 58, 0], -0.08, [0, 0, 0]) };  // same span/cy as plain_2a
})();
