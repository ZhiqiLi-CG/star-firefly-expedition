// 鸣筝雀 — the grey songbird grown into a long kite-tailed glider, steady as a kite: a banking glide with the wings spread
// flat and wide (one sweeping up behind the head, one down toward the viewer), short tail fanned, and two wire-thin streamers
// curling behind it like the arms of a lyre, each ending in a dark racket vane with a yellow tip; beak open in its whistle,
// golden whistle sac on the throat, legs tucked.
// Units: forward -x, y up, z to the viewer. The bird is built level (body frame) and then posed; m:1 parts are mirrored
// before posing because the banked bird is no longer symmetric in z.
(function () {
  const MAIN = '#c4bba9', DARK = '#5f5648', BELLY = '#faf6ec', SAC = '#ffc928', INK = '#10183a';
  const nz = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (...v) => [0, 1, 2].map((i) => v.reduce((s, p) => s + p[i], 0)), mul = (v, s) => v.map((x) => x * s);
  // rotation laying a flat ellipsoid's long axis (local x) along u and its thin axis (local y) along n
  const orient = (u, n) => { u = nz(u); n = nz(n.map((x, i) => x - dot(n, u) * u[i])); const w = cross(u, n); return [Math.atan2(n[2], w[2]), Math.asin(-u[2]), Math.atan2(u[1], u[0])]; };
  const flat = (base, u, L, w, n, col, k, m) => Object.assign({ c: add(base, mul(nz(u), L / 2 - 1.5)), r: [L / 2, 1.3, w], rot: orient(u, n), col, k: k || 1 }, m ? { m: 1 } : {});
  // rigid posing: rotation matrices, Euler (R = Rz*Ry*Rx) <-> matrix, mirror expansion, group transform
  const Rx = (a) => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, -s], [0, s, c]]; };
  const Ry = (a) => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; };
  const Rz = (a) => { const c = Math.cos(a), s = Math.sin(a); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; };
  const mm = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const mv = (A, v) => A.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
  const e2m = ([ax, ay, az]) => mm(Rz(az), mm(Ry(ay), Rx(ax)));
  const m2e = (R) => [Math.atan2(R[2][1], R[2][2]), Math.asin(Math.max(-1, Math.min(1, -R[2][0]))), Math.atan2(R[1][0], R[0][0])];
  const unmirror = (ps) => ps.flatMap(({ m, ...q }) => { if (!m) return [q]; const r = JSON.parse(JSON.stringify(q)); if (r.g && !/head|crest|body|jaw|puff/.test(r.g)) r.g += 'F'; if (r.c) r.c[2] = -r.c[2]; if (r.a) { r.a[2] = -r.a[2]; r.b[2] = -r.b[2]; } if (r.rot) r.rot = [-r.rot[0], -r.rot[1], r.rot[2]]; return [q, r]; });
  const pose = (ps, M, to) => unmirror(ps).map((p) => { const o = { ...p }; if (p.c) { o.c = add(mv(M, p.c), to); o.rot = m2e(mm(M, e2m(p.rot || [0, 0, 0]))); } else { o.a = add(mv(M, p.a), to); o.b = add(mv(M, p.b), to); } return o; });
  // camera basis (same as the renderer): scr(sx, sy, d) = the world point shown sx, sy units from the frame centre
  const YAW = 0.62, PIT = 0.14, CX = 13, CY = 62;
  const FW = [Math.sin(YAW) * Math.cos(PIT), -Math.sin(PIT), -Math.cos(YAW) * Math.cos(PIT)], RT = nz([-FW[2], 0, FW[0]]), UPV = cross(RT, FW);
  const scr = (sx, sy, d) => add([CX, CY, 0], mul(RT, sx), mul(UPV, sy), mul(FW, d));

  // ---- body frame (origin = body centre) ----
  // long, broad, flat wings: arm coverts, five secondaries, six fanned primaries
  const SH = [-5, 4, 7], SP = nz([0.06, 0.04, 1]), CH = [1, 0, 0], NW = nz(cross(SP, CH)), HAND = add(SH, mul(SP, 23));
  const T = (g, o) => ({ g, ...o });  // tag a part with an animation group
  const wing = [
    { g: 'wing', c: add(SH, mul(SP, 12), [5, 0, 0]), r: [14, 2, 10], rot: orient(SP, NW), col: MAIN, k: 2, m: 1 },
    ...[[2, 19], [7, 19.5], [12, 19], [17, 18], [21, 16.5]].map(([d, L]) => T('wing', flat(add(SH, mul(SP, d)), add(CH, mul(SP, 0.25)), L, 4.4, NW, MAIN, 1, 1))),
    ...[[0, 38], [0.2, 36], [0.4, 33], [0.6, 29], [0.8, 25], [1.0, 21]].map(([t, L]) => T('hand', flat(HAND, add(mul(SP, Math.cos(t)), mul(CH, Math.sin(t))), L, 4.6, NW, DARK, 1, 1))),
  ];
  // kite tail: two wire streamers curving out, in and out again like the arms of a lyre, racket vane + yellow tip at each end
  const cr = (P, n) => { const out = []; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n, p0 = P[Math.max(i - 1, 0)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(i + 2, P.length - 1)];
    out.push([0, 1, 2].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t))); } out.push(P[P.length - 1]); return out; };
  const lyre = cr([[16, 0, 1.5], [30, 0.8, 11], [44, 1.8, 13.5], [55, 2.6, 11], [62, 3.3, 13.5], [65.5, 3.8, 19]], 2).filter((_, i) => i !== 1);
  const streamer = lyre.slice(0, -1).map((p, i) => ({ g: i < 3 ? 'wire' : i < 6 ? 'wire2' : 'vane', a: p, b: lyre[i + 1], ra: i ? 1.05 : 1.4, rb: 1.05, col: DARK, k: i ? 0.8 : 1.5, m: 1 }));
  const L1 = lyre[lyre.length - 1], VD = nz([0.15, 0.05, 1]);
  streamer.push({ g: 'vane', c: add(L1, mul(VD, 6.5)), r: [8, 1.4, 4.4], rot: orient(VD, [0, 1, 0]), col: DARK, k: 1, m: 1 });
  streamer.push({ g: 'vane', c: add(L1, mul(VD, 12.5)), r: [4.6, 1.7, 4.1], rot: orient(VD, [0, 1, 0]), col: SAC, k: 1, m: 1 });
  const BODY = [
    { g: 'body', c: [0, 0, 0], r: [16, 9.5, 9], col: MAIN, k: 3 },
    { g: 'body', c: [-12, 1, 0], r: [10, 10, 9.5], col: MAIN, k: 5 },
    { g: 'body', c: [-20, 2.5, 0], r: [7.5, 7.5, 7.5], col: MAIN, k: 5 },
    ...wing,
    // short tail fanned wide between the streamers
    ...[[-0.42, 16], [-0.21, 18.5], [0, 20], [0.21, 18.5], [0.42, 16]].map(([s, L]) => T('fan', flat([14, -0.5, 0], [1, -0.03, s], L, 3.8, [0, 1, 0], DARK, 1.2))),
    ...streamer,
    // paint: pale belly
    { g: 'body', paint: 1, c: [-2, -7.5, 0], r: [16, 4.5, 9.5], col: BELLY },
  ];
  // ---- head frame (origin = head centre) ----
  const HEAD = [
    { g: 'head', c: [0, 0, 0], r: [8.4, 7.8, 7.6], col: MAIN, k: 5 },
    // beak open in a whistle
    { g: 'head', a: [-6.5, 0.8, 0], b: [-15.5, -1, 0], ra: 2.7, rb: 0.5, col: DARK, k: 1 },
    { g: 'jaw', a: [-6, -2, 0], b: [-11.5, -4, 0], ra: 1.7, rb: 0.4, col: DARK, k: 1 },
    // golden whistle sac on the throat
    { g: 'head', c: [3, -7.5, 0], r: [7.5, 7.2, 7.2], col: SAC, k: 2 },
    // hidden inside the sac at rest; comes out when the bird sings (cast)
    { g: 'puff', c: [3, -7.2, 0], r: [6.4, 6.1, 6.1], col: SAC, k: 0.4 },
    // swept taupe crest: a long central plume and two side plumes
    { g: 'crest', a: [-1, 7, 0], b: [11, 16, 0], ra: 2.6, rb: 1.5, col: DARK, k: 1.2 },
    { g: 'crest', a: [11, 16, 0], b: [24, 21, 0], ra: 1.5, rb: 0.3, col: DARK, k: 0.8 },
    { g: 'crest', a: [0, 6, 2.5], b: [17, 10, 6], ra: 1.8, rb: 0.3, col: DARK, k: 1, m: 1 },
    // paint: taupe cap, yellow eye-ring, bead eye, lid, shine
    { g: 'head', paint: 1, c: [3, 5.5, 0], r: [8.5, 3, 8.5], rot: [0, 0, -0.15], col: DARK },
    { g: 'head', paint: 1, c: [-3, 1, 7], r: [2.8, 2.8, 2], col: SAC, m: 1 },
    { g: 'head', paint: 1, c: [-3.5, 1, 6.8], r: [1.9, 1.9, 2], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-2.8, 3.2, 6.8], r: [3.4, 1.2, 2.2], rot: [0, 0, 0.2], col: MAIN, m: 1 },
    { g: 'head', paint: 1, c: [-4.2, 1.8, 6.6], r: [0.6, 0.6, 1.8], col: '#ffffff', m: 1 },
  ];

  // ---- pose: banking glide — rolled toward the viewer so the whole spread of the wings shows, nose a touch down ----
  const G = mm(Ry(0.1), mm(Rz(0.08), Rx(0.8)));
  const BW = scr(-13, -5, 0);
  const NECK = add(BW, mv(G, [-20, 2.5, 0])), HW = add(BW, mv(G, [-28, 5, 0]));
  const H = mm(Ry(0.12), Rz(0.04));        // the head stays level in the turn, looking ahead
  const parts = [...pose(BODY, G, BW), { g: 'body', a: NECK, b: HW, ra: 7.4, rb: 7.2, col: MAIN, k: 5 }, ...pose(HEAD, H, HW)];
  // Idle loop. Where a group lags (ph), bias = -amp*sin(ph) keeps PHASE=0 identical to the still pose.
  // The banked bird has no z symmetry, so each side has its own groups: near side plain, far (mirrored) side with suffix F.
  const bp = (p, far) => add(BW, mv(G, far ? [p[0], p[1], -p[2]] : p));
  const lag = (o) => ({ ...o, bias: -o.amp * Math.sin(o.ph) });
  const side = (F, s) => ({
    ['wing' + F]: { piv: bp(SH, F), ax: 'x', amp: -0.2 * s },
    ['hand' + F]: lag({ piv: bp(HAND, F), ax: 'x', amp: -0.16 * s, ph: -0.5, up: 'wing' + F }),
    ['wire' + F]: { piv: bp(lyre[0], F), ax: 'z', amp: -0.1 * s },
    ['wire2' + F]: lag({ piv: bp(lyre[3], F), ax: 'z', amp: -0.13 * s, ph: -0.5, up: 'wire' + F }),
    ['vane' + F]: lag({ piv: bp(lyre[6], F), ax: 'z', amp: -0.15 * s, ph: -0.9, up: 'wire2' + F }),
  });
  const anim = {
    ...side('', 1), ...side('F', -1),
    fan: { piv: bp([14, -0.5, 0]), ax: 'z', amp: 0.14 },
    head: { piv: NECK, ax: 'z', amp: 0.06 },
    jaw: { piv: NECK, ax: 'z', amp: 0, up: 'head' }, puff: { piv: NECK, ax: 'z', amp: 0, up: 'head' },
    crest: lag({ piv: add(HW, mv(H, [-1, 7, 0])), ax: 'z', amp: 0.12, ph: -0.5, up: 'head' }),
  };
  const JP = add(HW, mv(H, [-5, -1.5, 0])), CP = add(HW, mv(H, [-1, 7, 0])), FP = bp([14, -0.5, 0]);
  const wings = (ax, near, far, hn, hf) => ({
    wing: { piv: bp(SH), ax, amp: near, up: 'body' }, hand: { piv: bp(HAND), ax, amp: hn, d: 0.09, up: 'wing' },
    wingF: { piv: bp(SH, 1), ax, amp: far, up: 'body' }, handF: { piv: bp(HAND, 1), ax, amp: hf, d: 0.12, up: 'wingF' },
  });
  const wires = (n, f) => Object.assign({}, ...[['', n], ['F', f]].map(([F, a]) => ({
    ['wire' + F]: { piv: bp(lyre[0], F), ax: 'z', amp: a[0], d: 0.05, up: 'body' },
    ['wire2' + F]: { piv: bp(lyre[3], F), ax: 'z', amp: a[1], d: 0.11, up: 'wire' + F },
    ['vane' + F]: { piv: bp(lyre[6], F), ax: 'z', amp: a[2], d: 0.19, up: 'wire2' + F },
  })));
  // Attack: a wing scythe — the bird darts beak first and the near wing, drawn back in the wind-up, slashes
  // forward under the head; the far wing is thrown up and the streamers trail straight behind.
  const atk = {
    dart2: { piv: [0, 52, 0], ax: 'z', amp: -0.7 },
    dart: { piv: [0, 40, 0], ax: 'z', amp: 0.7, up: 'dart2' },
    body: { piv: BW, ax: 'z', amp: 0.25, up: 'dart' },
    head: { piv: NECK, ax: 'z', amp: -0.15, up: 'body', d: 0.04 },
    jaw: { piv: JP, ax: 'z', amp: 0.2, up: 'head' }, puff: { piv: NECK, ax: 'z', amp: 0, up: 'head' },
    crest: { piv: CP, ax: 'z', amp: -0.2, d: 0.13, up: 'head' },
    ...wings('y', -1.2, -0.6, -0.3, -0.2), ...wires([-0.35, 0.25, -0.3], [-0.2, -0.25, -0.3]),
    fan: { piv: FP, ax: 'z', amp: 0.2, up: 'body', d: 0.09 },
  };
  // Special: the great whistle — head thrown up, beak wide open, sac blown up, crest raised, wings opened out,
  // and the two racket streamers curl up over the back.
  const cast = {
    body: { piv: BW, ax: 'z', amp: -0.22 },
    head: { piv: NECK, ax: 'z', amp: -0.25, up: 'body', d: 0.05 },
    jaw: { piv: add(HW, mv(H, [0, -14, 0])), ax: 'z', amp: 0.32, up: 'head', d: 0.06 }, puff: { piv: add(HW, mv(H, [15, -15, 0])), ax: 'z', amp: 0.42, up: 'head', d: 0.09 },
    crest: { piv: CP, ax: 'z', amp: 0.55, up: 'head', d: 0.14 },
    ...wings('z', 0.35, -0.35, 0.15, -0.15), ...wires([0.7, 0.8, 0.5], [0.5, 0.8, 0.5]),
    fan: { piv: FP, ax: 'z', amp: -0.2, up: 'body', d: 0.11 },
  };
  globalThis.MODEL = { yaw: YAW, pitch: PIT, span: 64, cx: CX, cy: CY, anim, atk, cast, parts };  // same span/cy as plain_2a
})();
