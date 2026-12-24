// venom_4x 万涎沼母 — guardian of 腐沼星: a swamp hydra that is one plant. Three pitcher heads on long thorned vines rise from a
// swollen bulb whose glowing venom sac shows through its side; a skirt of lily pads carries it over the water.
// Line signature (shared with venom_4a): plum pitcher with dark ribs, bone lip, eyes in the mouth, brow lid, lime drool, teal vines.
// Units: forward is -x, y up (feet at 0), z towards the viewer.
(function () {
  const TEAL = '#1f5560', DARK = '#142f40', PLUM = '#a03f8e', DEEP = '#6f2a6c', BONE = '#efe3c4', LIME = '#b9dc3c', PAD = '#3d8f74', MAW = '#1d1230';
  const sway = (piv, ax, amp, ph = 0, f = 1, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const RY = (t) => [[Math.cos(t), 0, Math.sin(t)], [0, 1, 0], [-Math.sin(t), 0, Math.cos(t)]], RX = (t) => [[1, 0, 0], [0, Math.cos(t), -Math.sin(t)], [0, Math.sin(t), Math.cos(t)]], RZ = (t) => [[Math.cos(t), -Math.sin(t), 0], [Math.sin(t), Math.cos(t), 0], [0, 0, 1]];
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // One neck + head. The head is written in its own frame (mouth centre at 0, facing -x), then scaled, tilted, turned to the viewer
  // and placed at H; the vine is a Bezier curve from the bulb (from) through two controls to the pitcher's foot.
  const parts = [], J = [];
  const hydra = (n, { H, s, tilt, turn, from, c1, c2, w, brow, thorns }, extra = []) => {
    const M = mul(RY(turn), RZ(tilt)), at = (v) => M.map((r, i) => H[i] + s * (r[0] * v[0] + r[1] * v[1] + r[2] * v[2]));
    const foot = at([27, -25, 0]), bez = (t) => lerp(lerp(lerp(from, c1, t), lerp(c1, c2, t), t), lerp(lerp(c1, c2, t), lerp(c2, foot, t), t), t);
    const N = 6, V = Array.from({ length: N + 1 }, (_, i) => bez(i / N)), W = (i) => w * (1 - 0.42 * i / N);
    for (let i = 0; i < N; i++) parts.push({ g: (i < 3 ? 'a' : 'b') + n, a: V[i], b: V[i + 1], ra: W(i), rb: W(i + 1), col: TEAL, k: 2 });
    for (const [i, dx, dy, dz] of thorns) parts.push({ g: (i < 3 ? 'a' : 'b') + n, a: V[i], b: [V[i][0] + dx, V[i][1] + dy, V[i][2] + dz], ra: 3.4, rb: 0.3, col: BONE, k: 0.5 });
    const g = 'h' + n, l = 'l' + n, d = 'd' + n;
    for (const p of [
      { g, a: [27, -25, 0], b: [22, -11, 0], ra: 4.8, rb: 14, col: DEEP, k: 1.5 },
      { g, a: [22, -9, 0], b: [11.5, 0, 0], ra: 15.5, rb: 13.6, col: PLUM, k: 3 },
      { g, c: [0, 0, 0], r: [4.4, 17, 17], col: BONE, k: 0.6 },
      { g, a: [10, 13, 0], b: [4, 17, 0], ra: 4, rb: 3.4, col: TEAL, k: 1 },
      { g: l, c: [-7, 15.5, 0], r: [15, 3.2, 17], t: brow, col: PLUM, k: 0.6 },
      { g: l, a: [-17, 15.5 - 9 * brow, 0], b: [-33, 19 - 9 * brow, 0], ra: 4.6, rb: 0.4, col: PLUM, k: 2 },
      { g: d, a: [-3, -14, 4], b: [-3.4, -25, 4], ra: 1.8, rb: 2.9, col: LIME, k: 0.6 },
      ...extra.map((p) => Object.assign({ g: p.lid ? l : p.drip ? d : g }, p)),
      { g, paint: 1, c: [-4, 0, 0], r: [6, 12.6, 12.6], col: MAW },
      ...[1, -1].flatMap((e) => [{ g, paint: 1, c: [-4, -1.4, 6 * e], r: [7, 2.5, 5.2], tx: -0.5 * e, col: LIME }, { g, paint: 1, c: [-4, -1.6, 5.2 * e], r: [8, 2.6, 0.9], col: MAW }]),
      ...[0.1, 0.8].map((u) => ({ g, paint: 1, a: [25, -20, 4 + Math.sin(u) * 6], b: [10, 14 * Math.cos(u + 0.4), 14 * Math.sin(u + 0.4)], ra: 1.4, rb: 1.6, col: DEEP })),
    ]) {
      const q = Object.assign({}, p);
      if (p.a) { q.a = at(p.a); q.b = at(p.b); q.ra = p.ra * s; q.rb = p.rb * s; } else { const R = mul(M, mul(RZ(p.t || 0), RX(p.tx || 0))); q.c = at(p.c); q.r = p.r.map((v) => v * s); q.rot = [Math.atan2(R[2][1], R[2][2]), Math.asin(-R[2][0]), Math.atan2(R[1][0], R[0][0])]; }
      parts.push(q);
    }
    J[n] = { a: from, b: V[3], h: foot, l: at([4, 17, 0]), d: at([-3, -14, 4]) };
  };
  // bulb body, spines on its shoulder, lily-pad skirt
  parts.push({ c: [8, 27, 0], r: [35, 25, 33], col: TEAL, k: 2 }, { c: [6, 46, 0], r: [18, 10, 17], col: TEAL, k: 7 });
  const pads = [0.1, 0.95, 1.75, 2.55, 3.35, 4.2, 5.0, 5.7];
  pads.forEach((t, i) => parts.push({ g: 'p' + (i % 2), c: [6 + 46 * Math.cos(t), 6 + (i % 2) * 5, 44 * Math.sin(t)], r: [22, 3, 18], rot: [0.12 * Math.sin(t), -t, -0.12 * Math.cos(t)], col: i % 2 ? '#2f7566' : PAD, k: 0.6 }));
  hydra(1, { H: [-50, 104, -34], s: 1.0, tilt: -0.02, turn: 0.4, from: [-3, 44, -12], c1: [-36, 60, -20], c2: [2, 74, -48], w: 8.2, brow: 0.55, thorns: [[2, -9, 10, 2], [4, 9, 8, 0]] });
  hydra(2, { H: [-14, 132, 4], s: 1.42, tilt: -0.1, turn: 0.42, from: [6, 46, 0], c1: [-16, 80, 2], c2: [56, 72, -10], w: 11.5, brow: 0.36, thorns: [[1, -14, 5, 3], [3, 13, -3, 5], [4, 15, 2, 3]] }, [
    ...[-1, 0, 1].map((e) => ({ lid: 1, a: [-7 + 2 * e * e, 17.5, 9.5 * e], b: [-6 + 5 * e * e, 36 - 5 * e * e, 17 * e], ra: 2.8, rb: 0.3, col: BONE, k: 0.5 })),
    { drip: 1, a: [-3, -13, -5], b: [-3, -19, -5], ra: 1.6, rb: 2.3, col: LIME, k: 0.6 },
  ]);
  hydra(3, { H: [16, 93, 52], s: 1.08, tilt: 0.02, turn: 0.5, from: [20, 40, 12], c1: [44, 58, 20], c2: [72, 46, 40], w: 8.6, brow: 0.26, thorns: [[2, 6, 12, 2], [4, 12, -2, 3]] });
  // paint on the bulb: the venom sac glowing through its side, and dark ribs running from crown to root across it
  const skin = (az, el) => [8 - 35 * Math.sin(az) * Math.cos(el), 27 + 25 * Math.sin(el), 33 * Math.cos(az) * Math.cos(el)];
  parts.push({ paint: 1, c: skin(0.62, 0.08), r: [21, 14, 21], col: LIME });
  for (const az of [-0.35, 0.36, 0.88, 1.5]) for (const [e1, e2] of [[0.85, 0.15], [0.15, -0.6]]) parts.push({ paint: 1, a: skin(az, e1), b: skin(az, e2), ra: 2.4, rb: 2.4, col: DARK });
  const G = { a: '', b: 'a', h: 'b', l: 'h', d: 'h' };
  const rig = (n, vals) => Object.fromEntries(Object.entries(vals).map(([k, o]) => [k + n, Object.assign({ piv: J[n][k], ax: 'z', up: G[k] ? G[k] + n : undefined }, o)]));
  const idle = (n, ph, amp) => Object.fromEntries([['a', 0.045], ['b', 0.06], ['h', 0.08], ['l', 0.14], ['d', 0.2]].map(([k, v], i) => [k + n, sway(J[n][k], 'z', v * amp, ph - 0.6 * i, 1, G[k] ? G[k] + n : undefined)]));
  globalThis.MODEL = { pad: 10, yaw: 0.62, pitch: 0.14, span: 100, cx: -3, cy: 85,
    anim: Object.assign({ p0: sway([6, 0, 0], 'x', 0.015, 0), p1: sway([6, 0, 0], 'z', 0.02, -1) }, idle(1, 0, 1), idle(2, -2, 0.8), idle(3, -4, 1)),
    // the three heads strike one after the other: far, centre, near; every lid is thrown open on the wind-up and claps shut
    atk: Object.assign({ p0: { piv: [6, 0, 0], ax: 'z', amp: 0.05 }, p1: { piv: [6, 0, 0], ax: 'z', amp: 0.07, d: 0.05 } },
      rig(1, { a: { amp: 0.12, wind: 2 }, b: { amp: 0.25, wind: 1, d: 0.02 }, h: { amp: -0.1, wind: 1.5, d: 0.04 }, l: { amp: 0.12, wind: 7, d: 0.06 }, d: { amp: -0.7, d: 0.1 } }),
      rig(2, { a: { amp: 0.3, wind: 0.6, d: 0.04 }, b: { amp: 0.34, wind: 0.5, d: 0.06 }, h: { amp: -0.3, wind: 0.8, d: 0.08 }, l: { amp: 0.12, wind: 4, d: 0.1 }, d: { amp: -0.7, d: 0.14 } }),
      rig(3, { a: { amp: 0.34, wind: 0.5, d: 0.09 }, b: { amp: 0.36, wind: 0.5, d: 0.11 }, h: { amp: -0.35, wind: 0.7, d: 0.13 }, l: { amp: 0.12, wind: 7, d: 0.15 }, d: { amp: -0.7, d: 0.18 } })),
    // every pitcher tips up and opens wide: a triple fountain of venom
    cast: Object.assign({ p0: { piv: [6, 0, 0], ax: 'z', amp: -0.04 }, p1: { piv: [6, 0, 0], ax: 'z', amp: -0.06, d: 0.05 } },
      rig(1, { a: { amp: 0.1 }, b: { amp: -0.12, d: 0.03 }, h: { amp: -0.26, d: 0.05 }, l: { amp: -0.9, d: 0.08 }, d: { amp: 0.4, d: 0.12 } }),
      rig(2, { a: { amp: 0.16 }, b: { amp: 0.02, d: 0.03 }, h: { amp: -0.36, d: 0.05 }, l: { amp: -0.55, d: 0.08 }, d: { amp: 0.4, d: 0.12 } }),
      rig(3, { a: { amp: -0.1 }, b: { amp: -0.12, d: 0.04 }, h: { amp: -0.24, d: 0.06 }, l: { amp: -0.9, d: 0.1 }, d: { amp: 0.4, d: 0.14 } })),
    parts };
})();
