// venom_2c 腐冠菌主 — the lord of the rot (≈128 units): a gaunt robed fungus figure under a crooked tower of shelf-fungus tiers. The
// torn collar of the younger forms has grown into a floor-length robe of bone-pale rags, parted in front over the spore-lantern,
// which now burns inside its ribs; from the back of the hat a veil of mycelium threads trails to the ground. Long root arms
// with thin fingers, the same dark face band and two lime slits. Units: forward is -x, y up (ground 0), z towards the viewer.
(function () {
  const PLUM = '#9c2f6e', PLUM_D = '#5f1d4c', LIME = '#bfdc3a', GLOW = '#eef79a', BONE = '#eadfc4', VEIL = '#b9c4a6', TEAL = '#1f5552', NIGHT = '#132a30';
  const bone = (a, b, ra, rb, col, o) => Object.assign({ a, b, ra, rb, col, k: 1 }, o);
  const pol = (c, deg, r, y) => { const t = deg * Math.PI / 180; return [c[0] - r * Math.cos(t), y, c[2] + r * Math.sin(t)]; };
  const parts = [], add = (...l) => parts.push(...l), B = { g: 'body' }, H = { g: 'head' };
  // ---- dark core under the robe ----
  add(bone([3, 13, 0], [1, 50, 0], 10, 9.5, NIGHT, { g: 'low', k: 2 }), bone([1, 50, 0], [0, 74, 0], 9.5, 8, NIGHT, { ...B, k: 3 }), bone([0, 74, 0], [-4, 90, 0], 5, 4.5, BONE, { ...B, k: 1 }));
  // it stands on a splay of roots, not feet
  for (const [d, R] of [[12, 27], [62, 33], [128, 31]]) add(bone(pol([3, 0, 0], d, 5, 9), pol([3, 0, 0], d + 6, R, 1), 5, 0.6, TEAL, { m: 1, k: 1 }));
  // ---- lantern behind its ribs ----
  add({ ...B, c: [-8.5, 56, 0], r: [7, 12, 8], col: LIME, k: 0.4 }, { ...B, paint: 1, c: [-14.5, 56, 2], r: [4, 7.5, 5], col: GLOW });
  for (const y of [49, 56, 63]) add(bone([-16.4, y - 1.5, 0], [-10, y + 1.5, 8.2], 1.2, 1.7, PLUM, { ...B, m: 1, k: 0.1 }));
  // ---- robe: three falls of torn rags, open at the front ----
  const c = [1, 0, 0], rag = (d, r0, y0, r1, y1, w, g, k) => add(bone(pol(c, d, r0, y0), pol(c, d, r1, y1), w, 0.9, BONE, { g, m: 1, k: k || 0.7 }));
  for (const [d, y] of [[50, 9], [80, 3], [114, 7], [150, 3]]) rag(d, 12, 42, 25, y + 1.5, 7.2, 'low');
  for (const [d, y] of [[60, 27], [98, 22], [136, 26], [172, 21]]) rag(d, 9, 58, 18, y, 6.4, 'low2');
  for (const [d, y] of [[60, 52], [92, 44], [130, 48]]) rag(d, 7, 75, 14.5, y, 6, 'body');
  // ---- head ----
  add({ ...H, c: [-6, 92, 0], r: [9, 10, 8.6], col: NIGHT, k: 0.8 });
  // ---- hat: five shelves, each slid off the one below ----
  // shelf = offset along the picture plane (s < 0 to the left), height, radius, thickness, how far it sags outwards
  const tiers = [[-1, 101, 26, 4.6, 0.06], [7, 109.5, 19.5, 4.8, -0.2], [-7, 117, 15.5, 4.4, 0.22], [5, 123.5, 11, 3.8, -0.24], [-2, 128.5, 6, 3.2, 0.1]]
    .map(([s, y, R, h, t]) => [-1 + 0.66 * s, y, 0.75 * s, R, h, t * 0.66 * -1, t * 0.75]);
  add(bone([-3, 98, 0], [0, 126, 0], 9, 4, BONE, { ...H, k: 0.6 }));
  tiers.forEach(([x, y, z, R, h, rz, rx], i) => { const g = i < 2 ? 'head' : 'top';
    add({ g, c: [x, y, z], r: [R, h, R], rot: [rx, 0, rz], col: i === 4 ? BONE : PLUM, k: 0.5 });
    if (i < 4) add({ g, paint: 1, c: [x, y - h * 0.62, z], r: [R * 1.1, h * 0.55, R * 1.1], rot: [rx, 0, rz], col: LIME }); });
  // growth bands on the two widest shelves
  tiers.slice(0, 2).forEach(([x, y, z, R, h, rz, rx]) => add({ ...H, paint: 1, c: [x, y + h, z], r: [R * 0.86, h * 0.75, R * 0.86], rot: [rx, 0, rz], col: PLUM_D }));
  for (const [d, l, r] of [[-55, 10, 2.5], [96, 15, 2.8]]) { const a = pol([-4, 0, 0], d, 25, 99), b = pol([-4, 0, 0], d, 25.4, 99 - l);
    add(bone(a, b, r, r * 0.55, LIME, { ...H, k: 0.6 }), { ...H, c: b, r: [r * 0.85, r, r * 0.85], col: LIME, k: 0.8 }); }
  // ---- face ----
  add({ ...H, paint: 1, c: [-13.4, 90.5, 3.9], r: [4, 2.3, 3.5], rot: [0.55, 0, 0], col: LIME, m: 1 }, { ...H, paint: 1, c: [-14, 90.5, 3.7], r: [4, 2.3, 0.65], col: NIGHT, m: 1 },
    bone([-16, 91, 1.4], [-12, 96, 9], 1.4, 2.8, NIGHT, { ...H, paint: 1, m: 1 }));
  // ---- mycelium veil: threads from the back of the hat to the ground ----
  // a joined sheet at the top that frays into threads, each knotted with a spore and ending on the ground
  const v = [-3, 0, 0], thread = (d, m) => { const J = pol(v, d, 31, 66), K = pol(v, d, 36, 32), o = m ? { m: 1 } : {};
    add(bone(pol(v, d, 19, 96), J, 5, 5.6, VEIL, { ...o, g: 'v1', k: 3 }), bone(J, K, 5.6, 2.6, VEIL, { ...o, g: 'v2', k: 3 }), bone(K, pol(v, d, 56, 3), 2.6, 0.6, VEIL, { ...o, g: 'v3', k: 2 }), { ...o, g: 'v3', c: K, r: [3.3, 3.3, 3.3], col: LIME, k: 0.3 }); };
  thread(116, 1); thread(147, 1); thread(180);
  // ---- arms: ragged sleeve, root forearm, four long fingers ----
  const S = [0, 73, 9], E = [-4, 57, 28], W = [-23, 64, 32];
  add({ g: 'body', c: [0, 77, 13], r: [11, 3.4, 10], rot: [0.45, 0, 0], col: PLUM, k: 0.5, m: 1 });
  add(bone(S, E, 5, 6.2, BONE, { g: 'arm', m: 1, k: 0.8 }), bone(E, [2, 40, 33], 5.8, 0.8, BONE, { g: 'arm', m: 1, k: 1 }), bone(E, W, 3.2, 2.2, TEAL, { g: 'fore', m: 1, k: 0.5 }));
  for (const [x, y, z] of [[-9, 13, 3], [-15, 6, 0], [-14, -3, 2]]) add(bone(W, [W[0] + x, W[1] + y, W[2] + z], 1.9, 0.5, TEAL, { g: 'fore', m: 1, k: 0.8 }));
  // ---- motion ----
  const j = (piv, ax, amp, ph, up, x) => Object.assign({ piv, ax, amp, ph, up }, x), a = (piv, ax, amp, d, up, x) => Object.assign({ piv, ax, amp, d, up }, x);
  const P = { body: [1, 48, 0], low: [1, 46, 0], low2: [1, 56, 0], head: [-3, 84, 0], top: [0, 110, 0], v1: [16, 96, 0], v2: [28, 66, 0], v3: [33, 32, 0] };
  globalThis.MODEL = { yaw: 0.86, pitch: 0.12, span: 72, cx: 6, cy: 65, pad: 12, parts,
    anim: { body: j(P.body, 'z', 0.03, 0), low: j(P.low, 'z', 0.025, -0.9), low2: j(P.low2, 'z', 0.05, -0.6, 'body'), head: j(P.head, 'z', 0.045, -0.6, 'body'), top: j(P.top, 'z', 0.05, -1.1, 'head'),
      v1: j(P.v1, 'z', 0.06, -1.3, 'head'), v2: j(P.v2, 'z', 0.09, -1.9, 'v1'), v3: j(P.v3, 'z', 0.2, -2.6, 'v2'), arm: j(S, 'x', 0.06, -0.2, 'body'), fore: j(E, 'z', 0.12, -0.8, 'arm', { alt: 1 }) },
    // atk: sways back with both hands lifted, then bows and rakes down; hat tiers and veil whip through after
    atk: { body: a(P.body, 'z', 0.36, 0, undefined, { wind: 0.5 }), low2: a(P.low2, 'z', 0.12, 0.08, 'body'), head: a(P.head, 'z', -0.06, 0.04, 'body'), top: a(P.top, 'z', 0.14, 0.09, 'head'),
      v1: a(P.v1, 'z', 0.18, 0.08, 'head'), v2: a(P.v2, 'z', 0.22, 0.12, 'v1'), v3: a(P.v3, 'z', 0.25, 0.16, 'v2'), arm: a(S, 'z', 0.35, 0.02, 'body', { wind: 1.6 }), fore: a(E, 'z', 0.35, 0.06, 'arm', { wind: 1.8 }) },
    // cast: the arms open wide, the head goes back, the veil billows out and the lantern lies bare
    cast: { body: a(P.body, 'z', -0.1, 0), head: a(P.head, 'z', -0.14, 0.04, 'body'), top: a(P.top, 'z', -0.1, 0.08, 'head'), v1: a(P.v1, 'z', 0.3, 0.05, 'head'), v2: a(P.v2, 'z', 0.25, 0.08, 'v1'), v3: a(P.v3, 'z', 0.25, 0.12, 'v2'),
      arm: a(S, 'y', 0.75, 0.02, 'body'), fore: a(E, 'z', -0.7, 0.06, 'arm'), low2: a(P.low2, 'z', 0.1, 0.05, 'body') },
  };
})();
