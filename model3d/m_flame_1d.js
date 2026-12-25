// flame_1d 衔昼狐 — the late-light form of flame_1c: the night-coloured fox has turned the colour of early morning. It bounds through the
// air and never touches the ground, a small sun held between its teeth, an open ring of light standing behind its shoulders and a
// long comet tail whose last stretch still burns in the old blue. Only the dark stockings are left of the night.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#fff0cf', DARK = '#2c2350', FIRE = '#ff7429', GOLD = '#ffc53a', BLUE = '#2f9dff', PALE = '#fff8e2', INK = '#0f0c24';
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
  const R0 = [8, 96, -15], RR = 46; // the ring behind the shoulders
  const ring = (a, r, z = 0) => [R0[0] + Math.cos(a) * r, R0[1] + Math.sin(a) * r, R0[2] + z];
  // an open ring, thickest behind the back and running out towards the jaws: the little sun is what closes it
  const RN = 14, RA = (i) => -2.35 + (i / RN) * 4.95, RT = (i) => 1 + 4.6 * Math.sin(Math.PI * Math.min(1, Math.max(0, i / RN))) ** 0.7;
  for (let i = 0; i < RN; i++) C('ring', ring(RA(i), RR), ring(RA(i + 1), RR), RT(i), RT(i + 1), GOLD, 1.2);
  for (let i = 0; i < 7; i++) { const a = -1.55 + i * 0.52, L = i % 2 ? 25 : 16; C('rays', ring(a, RR + 1.5, -1), ring(a + 0.24, RR + L, -1), 5.6, 0.4, FIRE, 0.4); }
  // body: a long bow from the chest up into the neck, hips thrown behind
  tube((t) => (t < 0.36 ? 'neck' : 'torso'), [[-38, 113, 0, 6.6], [-31, 101, 0, 8.4], [-18, 88, 0, 13], [2, 80, 0, 12.4], [22, 73, 0, 10], [38, 68, 0, 11.6]], 7, MAIN);
  // head, the sun in its jaws
  E('head', [-43, 119, 0], [13, 10.4, 11], MAIN, 3); C('head', [-49, 118, 0], [-70, 113, 0], 7.4, 2.7, MAIN, 4); C('jaw', [-47, 112.4, 0], [-63, 101.5, 0], 3.4, 1.6, DARK, 0.8); E('head', [-71.6, 113.8, 0], [2.5, 2.2, 2.5], INK, 0.4);
  E('jaw', [-72.5, 104, 0], 7.4, GOLD, 0.3); D('jaw', [-74.5, 106, 5], [4.2, 4.2, 5], PALE);
  eye('head', [-51, 120.4, 8], 5, FIRE, 0.45); C('head', [-60, 121, 6], [-40, 129, 9.6], 0.7, 2.2, DARK, 0.4, { m: 1 });
  tube('ear', [[-38, 124, 5, 3.8], [-31, 138, 10, 5.8], [-20, 157, 14, 0.4]], 3, MAIN, { m: 1, k0: 1 }); tube('ear', [[-31, 137, 14, 2.4], [-25, 149, 16, 3.2], [-19, 159, 15, 1.2]], 2, DARK, { m: 1, paint: 1 });
  // chest flame: three tongues thrown back along the neck
  tube('m1', [[-32, 108, 7, 5], [-16, 112, 11, 6.4], [6, 124, 12, 0.5]], 3, FIRE, { k0: 0.6 });
  tube('m2', [[-26, 96, 9, 6], [-6, 98, 14, 7], [20, 106, 14, 0.5]], 3, FIRE, { k0: 0.6 });
  tube('m2', [[-18, 97, 17, 2.8], [4, 100, 20, 0.6]], 1, GOLD, { paint: 1 });
  // legs: full stretch in front and behind, dark stockings with gold claws
  const leg = (g, q, tip) => { tube(g, q.slice(0, 3), 2, MAIN, { k0: 3 }); tube(g, q.slice(2), 1, DARK, { k0: 0.6 }); const e = q[q.length - 1]; C(g, e.slice(0, 3), [e[0] + tip[0], e[1] + tip[1], e[2]], 3.8, 2.6, DARK, 1); for (const z of g[1] === 'N' ? [-2.2, 2.2] : [1]) C(g, [e[0] + tip[0], e[1] + tip[1], e[2] + z], [e[0] + tip[0] * 1.9, e[1] + tip[1] * 1.9 - 1, e[2] + z], 1.5, 0.3, GOLD, 0.3); };
  leg('fN', [[-16, 82, 9, 8.4], [-36, 72, 11, 5.2], [-54, 71, 11, 4], [-70, 61, 11, 3.4]], [-7, -2]);
  leg('fF', [[-14, 80, -9, 8], [-26, 60, -11, 5], [-40, 50, -11, 3.8], [-42, 34, -11, 3.3]], [-7, -2]);
  E('torso', [39, 63, 8], [12, 14, 8], MAIN, 4, { m: 1, rot: [0, 0, 0.3] });
  leg('hN', [[42, 58, 11, 8.6], [54, 42, 12, 5.4], [70, 42, 12, 4], [84, 28, 12, 3.4]], [5, -6]);
  leg('hF', [[38, 56, -9, 8], [42, 36, -11, 5], [58, 28, -11, 3.8], [58, 12, -11, 3.3]], [-4, -6]);
  // comet tail streaming behind: fire, a gold heart, the old blue at the end
  tube((t) => (t < 0.45 ? 't1' : 't2'), [[46, 72, 0, 5.4], [62, 82, 0, 10], [84, 86, 0, 12.4], [108, 78, 0, 9], [128, 86, 0, 0.5]], 8, (t) => (t < 0.62 ? FIRE : BLUE), { k0: 2 });
  tube('t1', [[58, 82, 9, 3], [78, 87, 11, 6], [92, 84, 11, 0.8]], 1, GOLD, { paint: 1 });
  tube('t3', [[54, 74, 3, 5], [78, 68, 3, 6.4], [102, 56, 3, 0.5]], 2, FIRE, { k0: 0.8 });
  // markings: pale throat and belly
  tube((t) => (t < 0.5 ? 'neck' : 'torso'), [[-41, 107, 0, 5], [-34, 94, 0, 6.6], [-26, 80, 0, 6], [-6, 68, 0, 4]], 2, PALE, { paint: 1 });
  const O = [12, 78, 0], NK = [-18, 90, 0], HD = [-36, 112, 0], J = [-47, 113, 0], ER = [-38, 124, 5], T = [48, 72, 0], T2 = [82, 86, 0];
  const anim = { torso: sw(O, 'z', 0), neck: sw(NK, 'z', 0.04), head: sw(HD, 'z', 0.05, -0.6, 'neck'), jaw: sw(J, 'z', 0.02, 0, 'head'), ear: sw(ER, 'z', 0.08, -1.2, 'head'), m1: sw([-30, 107, 7], 'z', 0.14, -1, 'neck'), m2: sw([-24, 96, 9], 'z', 0.12, -2, 'neck'),
    ring: sw(R0, 'z', 0), rays: sw(R0, 'z', 0.1), t1: sw(T, 'z', 0.09), t2: sw(T2, 'z', 0.16, -0.9, 't1'), t3: sw(T, 'z', 0.12, -1.6), fN: sw([-16, 82, 9], 'z', 0.07, 0.6), fF: sw([-14, 80, -9], 'z', -0.07, 0.6), hN: sw([42, 60, 11], 'z', -0.05, 0.4), hF: sw([38, 58, -9], 'z', 0.06, 0.4) };
  const cl = (piv, ax, amp, d = 0, up, o) => ({ piv, ax, amp, d, up, ...o });
  // atk: the forelegs gather, then the whole fox stabs forward and down behind the sun; cast: head thrown up, the ring flares and turns
  const atk = { torso: cl(O, 'z', 0.24), neck: cl(NK, 'z', 0.3, 0.02, 'torso'), head: cl(HD, 'z', -0.1, 0.04, 'neck'), jaw: cl(J, 'z', 0.12, 0.05, 'head', { wind: 0 }), ear: cl(ER, 'z', -0.45, 0.05, 'head'), m1: cl([-30, 107, 7], 'z', -0.3, 0.06, 'neck'), m2: cl([-24, 96, 9], 'z', -0.3, 0.08, 'neck'), ring: cl(R0, 'z', 0, 0, 'torso'), rays: cl(R0, 'z', 0.24, 0.02, 'torso'), t1: cl(T, 'z', 0.25, 0.03), t2: cl(T2, 'z', 0.4, 0.07, 't1'), t3: cl(T, 'z', 0.35, 0.05), fN: cl([-16, 82, 9], 'z', 0.75, 0, 'torso', { wind: 0.6 }), fF: cl([-14, 80, -9], 'z', -0.5, 0.03, 'torso'), hN: cl([42, 60, 11], 'z', 0.2), hF: cl([38, 58, -9], 'z', 0.25) };
  const cast = { torso: cl(O, 'z', -0.12), neck: cl(NK, 'z', -0.14, 0.02, 'torso'), head: cl(HD, 'z', -0.42, 0.04, 'neck'), jaw: cl(J, 'z', 0.3, 0.05, 'head', { wind: 0 }), ear: cl(ER, 'z', -0.25, 0.04, 'head'), m1: cl([-30, 107, 7], 'z', 0.3, 0.04, 'neck'), m2: cl([-24, 96, 9], 'z', 0.25, 0.06, 'neck'), ring: cl(R0, 'z', 0, 0, 'torso'), rays: cl(R0, 'z', -0.3, 0, 'torso', { wind: 0.1 }), t1: cl(T, 'z', 0.2), t2: cl(T2, 'z', 0.3, 0.05, 't1'), t3: cl(T, 'z', -0.3, 0.04), fN: cl([-16, 82, 9], 'z', -0.3, 0, 'torso'), fF: cl([-14, 80, -9], 'z', 0.35, 0.02, 'torso'), hN: cl([42, 60, 11], 'z', 0.2), hF: cl([38, 58, -9], 'z', -0.12) };
  globalThis.MODEL = { pad: 6, yaw: 0.62, pitch: 0.14, span: 99, cy: 85, cx: 19, anim, atk, cast, parts: P };
})();
