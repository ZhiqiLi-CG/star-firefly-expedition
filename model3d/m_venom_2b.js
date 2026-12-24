// venom_2b 链孢菇灯 — the ink-cap grown lanky (≈90 units): three caps on one crooked bone stalk. The middle one has rotted open into a
// cage of plum ribs round a glowing lime spore-lantern; the outer two are shaggy bells that nod on arched branches like street
// lamps, each letting down a chain of spores. It now stands up on three long roots and reaches out with two clawed root arms.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const PLUM = '#9c2f6e', LIME = '#bfdc3a', GLOW = '#eef79a', BONE = '#eadfc4', TEAL = '#1f5552', NIGHT = '#132a30';
  const bone = (a, b, ra, rb, col, o) => Object.assign({ a, b, ra, rb, col, k: 1 }, o);
  const pol = (c, deg, r, y) => { const t = deg * Math.PI / 180; return [c[0] - r * Math.cos(t), y, c[2] + r * Math.sin(t)]; };
  const parts = [], add = (...l) => parts.push(...l), B = { g: 'body' }, L = { g: 'lamp' };
  // ---- stalk: narrow waist, long neck, torn collar at the shoulders ----
  add(bone([3, 23, 0], [1, 36, 0], 9, 7, BONE, { ...B, k: 3 }), bone([1, 36, 0], [-1, 55, 0], 7, 8.6, BONE, { ...B, k: 4 }),
    { ...B, c: [1, 39, 0], r: [12.5, 2.4, 12.5], rot: [0, 0, 0.1], col: BONE, k: 0.5 });
  for (const d of [18, 65, 112, 160]) add(bone(pol([1, 0, 0], d, 10.6, 38.5), pol([1, 0, 0], d, 15, 29), 3, 0.6, BONE, { ...B, m: 1 }));
  // ---- three stilt roots ----
  const root = (deg, g, m) => { const o = m ? { g, m: 1 } : { g }, c = [3, 0, 0];
    add(bone(pol(c, deg, 4, 21), pol(c, deg, 17, 26), 5, 3, TEAL, { ...o, k: 0.6 }), bone(pol(c, deg, 17, 26), pol(c, deg, 26, 3), 3, 1.9, TEAL, { ...o, k: 1.5 }), bone(pol(c, deg, 26, 2.2), pol(c, deg + 14, 36, 1), 2.1, 0.5, TEAL, o), bone(pol(c, deg, 25, 2.4), pol(c, deg - 26, 32, 1), 1.9, 0.5, TEAL, o)); };
  root(52, 'legF', true); root(180, 'legB');
  // ---- root arms ----
  const S = [-3, 35, 7], E = [-12, 25, 18], H = [-27, 32, 15];
  add(bone(S, E, 3, 2.3, TEAL, { g: 'arm', m: 1, k: 0.6 }), bone(E, H, 2.3, 2, TEAL, { g: 'fore', m: 1, k: 1.5 }));
  for (const [y, z] of [[7, 3], [0, -4], [-6, 3]]) add(bone(H, [H[0] - 10, H[1] + y, H[2] + z], 1.8, 0.5, TEAL, { g: 'fore', m: 1, k: 0.8 }));
  // ---- outer caps: arched branch, bell, shaggy scales, spore chain ----
  const A = [2, 41, 6], K = [5, 70, 26], Q = [3, 66, 38], c = [3, 0, 39];
  add(bone(A, K, 3.6, 2.8, BONE, { g: 'br', m: 1, k: 2 }), bone(K, Q, 2.8, 2.4, BONE, { g: 'br', m: 1, k: 2 }));
  const G = { g: 'bell', m: 1 };
  add({ ...G, c: [3, 52, 39], r: [9, 2, 9], col: NIGHT, k: 0.4 }, { ...G, c: [3, 55, 39], r: [11.5, 3.6, 11.5], col: PLUM, k: 0.5 }, { ...G, c: [3, 59.5, 39], r: [9, 8.5, 9], col: PLUM, k: 3 },
    { ...G, c: [3, 67, 39], r: [4.6, 3, 4.6], col: BONE, k: 0.5 });
  for (const d of [-20, 45, 110]) add(bone(pol(c, d, 5, 65), pol(c, d, 11.6, 57), 2.6, 0.6, BONE, { ...G, k: 0.4 }));
  add({ ...G, paint: 1, c: [3, 53.4, 39], r: [14, 1.7, 14], col: LIME });
  [[46, 3.4], [39, 2.9], [33, 2.3], [28.2, 1.7]].forEach(([y, r], i) => add({ g: i < 2 ? 'ch1' : 'ch2', m: 1, c: [3, y, 39], r: [r, r, r], col: i % 2 ? BONE : LIME, k: 0.3 }));
  add(bone([3, 53, 39], [3, 29, 39], 0.9, 0.7, LIME, { g: 'ch1', m: 1, k: 0.2 }));
  // ---- lantern cap ----
  add({ ...L, c: [-1, 59, 0], r: [12.5, 3, 12.5], col: NIGHT, k: 0.4 }, { ...L, c: [-1, 62, 0], r: [16, 3.6, 16], col: PLUM, k: 0.5 },
    { ...L, c: [0, 73, 0], r: [10.5, 13, 10.5], col: LIME, k: 0.4 }, { ...L, c: [1, 87.5, 0], r: [8.5, 4.4, 8.5], col: PLUM, k: 0.5 }, { ...L, c: [1.5, 91, 0], r: [5.4, 3, 5.4], col: BONE, k: 0.5 });
  for (const d of [8, 68, 128]) add(bone(pol([-1, 0, 0], d, 13, 63), pol([0, 0, 0], d, 13.6, 76), 2, 1.4, PLUM, { ...L, m: 1, k: 0.6 }), bone(pol([0, 0, 0], d, 13.6, 76), pol([1, 0, 0], d, 6, 87), 1.4, 1.8, PLUM, { ...L, m: 1, k: 0.6 }));
  add({ ...L, paint: 1, c: [-7, 72, 5], r: [6, 8, 7], col: GLOW }, { ...L, paint: 1, c: [-1, 60, 0], r: [20, 1.8, 20], col: LIME });
  for (const [d, l, r] of [[-80, 8, 2.2], [62, 9, 2.6]]) { const a = pol([-1, 0, 0], d, 14.6, 60.5), b = pol([-1, 0, 0], d, 15, 60.5 - l);
    add(bone(a, b, r, r * 0.6, LIME, { ...L, k: 0.6 }), { ...L, c: b, r: [r * 0.85, r, r * 0.85], col: LIME, k: 0.8 }); }
  // ---- face: the same dark band and slit eyes, now narrower ----
  add({ ...B, paint: 1, c: [-3, 54, 0], r: [12, 7.5, 13], col: NIGHT },
    { ...B, paint: 1, c: [-9.4, 52, 4], r: [4, 2.3, 3.3], rot: [0.5, 0, 0], col: LIME, m: 1 }, { ...B, paint: 1, c: [-10.4, 52, 3.8], r: [4, 2.3, 0.7], col: NIGHT, m: 1 },
    bone([-13, 52.6, 1.4], [-9, 57, 9], 1.4, 2.6, NIGHT, { ...B, paint: 1, m: 1 }));
  // ---- motion ----
  const j = (piv, ax, amp, ph, up, x) => Object.assign({ piv, ax, amp, ph, up }, x), a = (piv, ax, amp, d, up, x) => Object.assign({ piv, ax, amp, d, up }, x);
  const W = [3, 24, 0], N = [-1, 57, 0], C1 = [3, 53, 39], C2 = [3, 36, 39], BL = [3, 67, 38], F = [0, 22, 4];
  globalThis.MODEL = { yaw: 0.9, pitch: 0.12, span: 72, cx: 4, cy: 58, pad: 5, parts,
    anim: { body: j(W, 'z', 0.04, 0), lamp: j(N, 'z', 0.07, -0.8, 'body'), br: j(A, 'x', 0.06, -0.4, 'body'), bell: j(BL, 'z', 0.12, -1, 'br'), ch1: j(C1, 'z', 0.16, -1.6, 'bell'), ch2: j(C2, 'z', 0.3, -2.2, 'ch1'),
      arm: j(S, 'z', 0.07, 0.3, 'body', { alt: 1 }), fore: j(E, 'z', 0.12, -0.5, 'arm', { alt: 1 }) },
    // atk: leans far back, then flings the whole top forward; the spore chains crack over like two flails, arms rake after
    atk: { body: a(W, 'z', 0.5, 0, undefined, { wind: 0.6 }), lamp: a(N, 'z', 0.2, 0.05, 'body'), br: a(A, 'z', 0.3, 0.03, 'body'), bell: a(BL, 'z', -1, 0.07, 'br'), ch1: a(C1, 'z', -1, 0.1, 'bell'), ch2: a(C2, 'z', -0.7, 0.14, 'ch1'),
      arm: a(S, 'z', -0.5, 0.05, 'body'), fore: a(E, 'z', -0.4, 0.09, 'arm'), legF: a(F, 'z', 0.12, 0.02) },
    // cast: draws itself up with arms wide, branches lift, chains fan out and the lantern is thrown back to shine
    cast: { body: a(W, 'z', -0.12, 0), lamp: a(N, 'z', -0.22, 0.05, 'body'), br: a(A, 'x', -0.3, 0.03, 'body'), bell: a(BL, 'x', -0.35, 0.06, 'br'), ch1: a(C1, 'x', -0.35, 0.09, 'bell'), ch2: a(C2, 'x', -0.4, 0.12, 'ch1'),
      arm: a(S, 'y', 0.95, 0.02, 'body'), fore: a(E, 'z', -0.7, 0.06, 'arm') },
  };
})();
