// tide_1d 回澜龙王 — the late-light form of tide_1c: the sea-dragon has come down on all fours, low and long as a hull, and the
// wave it called forty years ago has arrived: one broad wall of water stands up out of its back and curls over its head,
// foam on the lip. The pearl mane went into the foam; the horns have grown into one long gold crescent each.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#1c3f97', DEEP = '#122a68', WAVE = '#2f8fe6', FIN = '#5ce6f4', FOAM = '#f4fdff', BELLY = '#cfeaff', GOLD = '#ffcf45', INK = '#0b1230';
  // --- modelling kit: smooth tubes (Catmull-Rom), flat blades, eyes, decals ---
  const P = [], nor = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, X3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const face = (d, n) => { const u = nor(d), v = nor(X3(n, u)), w = X3(u, v); return [Math.atan2(v[2], w[2]), -Math.asin(u[2]), Math.atan2(u[1], u[0])]; };
  const at = (Q, t) => { const f = Math.min(0.99999, Math.max(0, t)) * (Q.length - 1), i = Math.floor(f), u = f - i, q = (j) => Q[Math.max(0, Math.min(Q.length - 1, j))], a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); return b.map((_, n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u * u + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * u * u * u)); };
  // n round cones along the curve Q of [x, y, z, radius]; g may be a function of the place 0..1
  const tube = (g, Q, n, col, o = {}) => { const S = Array.from({ length: n + 1 }, (_, i) => at(Q, i / n)), { k0, ...r } = o; for (let i = 0; i < n; i++) { const a = S[i], b = S[i + 1], L = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), ra = Math.max(0.3, a[3]); let rb = Math.max(0.3, b[3]); if (Math.abs(ra - rb) > 0.9 * L) rb = ra + Math.sign(rb - ra) * 0.9 * L; P.push({ g: typeof g === 'function' ? g((i + 0.5) / n) : g, a: a.slice(0, 3), b: b.slice(0, 3), ra, rb, col: typeof col === 'function' ? col((i + 0.5) / n) : col, k: i ? 0.3 : (k0 == null ? 0.6 : k0), ...r }); } };
  const C = (g, a, b, ra, rb, col, k = 0.6, o) => P.push({ g, a, b, ra, rb, col, k, ...o }), E = (g, c, r, col, k = 0.6, o) => P.push({ g, c, r: typeof r === 'number' ? [r, r, r] : r, col, k, ...o }), D = (g, c, r, col, o) => E(g, c, r, col, 0, { paint: 1, ...o });
  // flat blade from a to b: half width w, half thickness th, facing n
  const B = (g, a, b, w, th, n, col, k = 0.4, o) => { const d = b.map((v, i) => v - a[i]); P.push({ g, c: a.map((v, i) => (v + b[i]) / 2), r: [Math.hypot(...d) / 2, w, th], rot: face(d, n), col, k, ...o }); };
  const eye = (g, c, r, iris, a = 0) => { E(g, c, [r, r * 0.8, r * 0.6], '#ffffff', 0.3, { m: 1, rot: [0, 0.2, a] }); D(g, [c[0] - r * 0.2, c[1], c[2] + r * 0.42], [r * 0.62, r * 0.76, r * 0.6], iris, { m: 1 }); D(g, [c[0] - r * 0.28, c[1], c[2] + r * 0.6], [r * 0.24, r * 0.62, r * 0.6], INK, { m: 1 }); };
  // idle swing that is exactly the still pose at phase 0
  const sw = (piv, ax, amp, ph = 0, up, f = 1) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  // the wave: one broad sheet of water, root to lip, wide across z; we look into its hollow side
  const Q = [[46, 44, 0, 21], [61, 72, 0, 29], [60, 102, 0, 35], [42, 128, 0, 37], [12, 140, 0, 38], [-18, 134, 0, 35], [-36, 118, 0, 29]], WC = ['#2a62cf', WAVE, FIN], NW = 8;
  for (let i = 0; i < NW; i++) { const a = at(Q, i / NW), b = at(Q, (i + 1) / NW), d = [b[0] - a[0], b[1] - a[1], 0], A = a.map((v, n) => v - (d[n] || 0) * 0.42), Z = b.map((v, n) => v + (d[n] || 0) * 0.42); B(i < 5 ? 'w1' : 'w2', A.slice(0, 3), Z.slice(0, 3), (a[3] + b[3]) / 2, 6.2 - i * 0.25, [-d[1], d[0], 0], i < 2 ? WC[0] : i < 4 ? WC[1] : WC[2], i ? 5 : 1.2); }
  // foam: a row of heads along the lip, two more running back along the near edge
  for (const [x, y, z, r] of [[-40, 113, 0, 9.4], [-39, 114, 13, 8.4], [-39, 114, -13, 8.4], [-34, 120, 25, 8.6], [-34, 120, -25, 8], [-20, 130, 34, 7], [-2, 138, 38, 5.4]]) E('w2', [x, y, z], [r, r * 0.86, r], FOAM, 2.6);
  for (const [x, y, z, r] of [[36, 57, 17, 6.4], [47, 60, 21, 7.6], [58, 57, 15, 6], [40, 60, -17, 6.6]]) E(null, [x, y, z], [r, r * 0.86, r], FOAM, 2); // spray where it leaves the back
  // streaks of the water climbing inside the hollow
  for (const z of [-17, 3, 22]) { const S = [0.2, 0.42, 0.64, 0.82].map((t, n) => { const p = at(Q, t), e = at(Q, t + 0.02), L = Math.hypot(e[0] - p[0], e[1] - p[1]); return [p[0] - (e[1] - p[1]) / L * 5.4, p[1] + (e[0] - p[0]) / L * 5.4, z * (0.62 + n * 0.14), [1, 3, 2.6, 0.7][n]]; }); tube('w1', S, 3, FOAM, { paint: 1 }); }
  // body: hull-low, chest forward
  tube((t) => (t > 0.62 ? 'neck' : 'torso'), [[42, 45, 0, 12], [22, 47, 0, 14.6], [0, 45, 0, 15.6], [-18, 46, 0, 15], [-34, 56, 0, 11], [-46, 69, 0, 8.6]], 6, MAIN, { k0: 3 });
  // head
  E('head', [-55, 76, 0], [13, 9.6, 9.8], MAIN, 4); C('head', [-62, 75, 0], [-85, 69, 0], 7.2, 3.8, MAIN, 4); C('jaw', [-57, 68, 0], [-79, 60, 0], 5, 2.4, DEEP, 1.6);
  tube('head', [[-56, 83, 5, 3.8], [-38, 99, 12, 3.6], [-14, 105, 18, 2.6], [6, 98, 21, 0.4]], 5, GOLD, { m: 1, k0: 1, k: 1.6 });
  C('head', [-84, 73, 0], [-90, 84, 0], 2.6, 0.4, GOLD, 0.8);
  eye('head', [-63, 78.4, 7.2], 4.8, GOLD, 0.35); C('head', [-71, 78.6, 6], [-53, 85, 9], 1.4, 2.8, DEEP, 0.8, { m: 1 });
  tube('fin', [[-48, 74, 8, 4], [-34, 76, 17, 5], [-18, 84, 24, 0.5]], 2, FIN, { m: 1, k0: 1 });
  // forelegs braced wide, hind legs driving; finned wrists
  const leg = (g, q, col, fin) => { tube(g, q, fin ? 3 : 2, MAIN, { k0: 4, m: 1 }); const e = q[q.length - 1]; E(g, [e[0] - 6, 3.6, e[2]], [9.4, 3.8, 6.6], FIN, 1.6, { m: 1 }); if (fin) for (const z of [-3.4, 3]) C(g, [e[0] - 13, 3, e[2] + z], [e[0] - 20, 0.9, e[2] + z], 1.9, 0.3, FOAM, 0.4, { m: 1 }); if (fin) B(g, fin[0], fin[1], 5.6, 1.6, [0, 0, 1], FIN, 1, { m: 1 }); };
  leg('fore', [[-14, 44, 13, 10], [-8, 27, 19, 6.8], [-26, 14, 22, 5], [-28, 5, 22, 4.4]], MAIN, [[-13, 23, 21], [8, 34, 24]]);
  E(null, [40, 40, 11], [12, 16.5, 9.6], MAIN, 5, { m: 1, rot: [0, 0, 0.35] });
  leg('hind', [[36, 34, 13, 8.6], [34, 22, 14, 7], [52, 13, 14, 5], [48, 5, 14, 4.4]], MAIN);
  // tail and crescent fluke
  tube((t) => (t < 0.5 ? 't1' : 't2'), [[50, 46, 0, 10], [70, 40, 0, 7.6], [88, 32, 0, 5.4], [104, 36, 0, 3.6]], 5, MAIN, { k0: 5 });
  B('t2', [101, 34, 0], [128, 62, 0], 7, 2, [0, 0, 1], FIN, 1); B('t2', [102, 36, 0], [132, 26, 0], 5.6, 2, [0, 0, 1], FIN, 1);
  // paint: pale keel, two cyan shoulder stripes, nostril
  tube((t) => (t > 0.55 ? 'neck' : 'torso'), [[34, 32, 0, 5], [4, 29, 0, 7], [-22, 34, 0, 8], [-40, 53, 0, 7], [-52, 66, 0, 4]], 4, BELLY, { paint: 1 });
  C('torso', [-2, 56, 13.6], [2, 42, 16], 2.4, 1.8, FIN, 0, { paint: 1 }); C('torso', [8, 56, 13], [12, 43, 15], 2.4, 1.8, FIN, 0, { paint: 1 });
  D('head', [-84, 72, 3], [1.4, 1, 1.2], INK);
  const NK = [-22, 48, 0], HD = [-46, 70, 0], J = [-57, 70, 0], W1 = [48, 48, 0], W2 = [30, 134, 0], T = [52, 46, 0], T2 = [80, 36, 0], FL = [-14, 44, 13], HL = [38, 38, 13], O = [40, 40, 0];
  const anim = { torso: sw(O, 'z', 0), neck: sw(NK, 'z', 0.04), head: sw(HD, 'z', 0.05, -0.6, 'neck'), jaw: sw(J, 'z', 0.03, 0, 'head'), fin: sw([-48, 74, 8], 'y', 0.16, -0.8, 'head'), w1: sw(W1, 'z', 0.055, 0), w2: sw(W2, 'z', 0.07, -0.9, 'w1'), t1: sw(T, 'y', 0.16, 0.5), t2: sw(T2, 'y', 0.3, 0, 't1') };
  const cl = (piv, ax, amp, d = 0, up, o) => ({ piv, ax, amp, d, up, ...o });
  // atk: it rears back a little and rams, and the wall of water comes down over its head; cast: head up, the wave rises to its full height
  const atk = { torso: cl(O, 'z', 0.09), neck: cl(NK, 'z', 0.24, 0.02, 'torso'), head: cl(HD, 'z', -0.24, 0.03, 'neck'), jaw: cl(J, 'z', 0.42, 0.04, 'head', { wind: 0 }), fin: cl([-48, 74, 8], 'y', 0.4, 0.05, 'head'), w1: cl(W1, 'z', 0.3, 0.03, 'torso'), w2: cl(W2, 'z', 0.3, 0.06, 'w1'), fore: cl(FL, 'z', -0.09, 0, 'torso'), t1: cl(T, 'z', 0.2), t2: cl(T2, 'z', 0.4, 0.06, 't1') };
  const cast = { torso: cl(O, 'z', -0.06), neck: cl(NK, 'z', -0.2, 0.02, 'torso'), head: cl(HD, 'z', -0.32, 0.04, 'neck'), jaw: cl(J, 'z', 0.55, 0.05, 'head', { wind: 0 }), fin: cl([-48, 74, 8], 'y', -0.4, 0.05, 'head'), w1: cl(W1, 'z', -0.2, 0.02, 'torso', { wind: 0.7 }), w2: cl(W2, 'z', -0.3, 0.05, 'w1', { wind: 0.6 }), fore: cl(FL, 'z', 0.06, 0, 'torso'), t1: cl(T, 'z', 0.3), t2: cl(T2, 'z', 0.35, 0.05, 't1') };
  globalThis.MODEL = { pad: 6, yaw: 0.62, pitch: 0.14, span: 99, cy: 78, cx: 20, anim, atk, cast, parts: P };
})();
