// brawl_3b 盔冠鹤驼 — the treading runner grown into a stone-cracking duellist (≈138 units): planted in a wide duelling stride on two
// pillar legs plated with bone, a shaggy dark coat of hanging plume locks like a war cloak, a long bare brick-red neck, and a bone
// helm grown from its own skull: brow visor, cheek guard and a tall swept keel. The small balance wings have become bone quills.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const COAT = '#45323f', LOCK = '#6f4b52', SKIN = '#d9624c', RUST = '#9c3d35', BONE = '#eedcb4', HORN = '#c49a5c', INK = '#1b1420', GOLD = '#ffc94a';
  const P = []; let g = '';
  const C = (a, b, ra, rb, col, k, o) => P.push(Object.assign({ g, a, b, ra, rb, col, k }, o));
  const E = (c, r, col, k, o) => P.push(Object.assign({ g, c, r, col, k }, o));
  const paint = (o) => P.push(Object.assign({ g, paint: 1 }, o));
  const add = (a, b) => a.map((v, i) => v + b[i]), M = { m: 1 };

  // ---- joints ----
  const HIPB = [6, 62, -8], NB = [-11, 87, 0], N1 = [-23, 99, 0], N2 = [-19, 115, 0], HD = [-23, 122, 0];
  const HN = [17, 62, 11], KN = [8, 47, 14], HK = [27, 29, 14], FT = [18, 5, 14];             // near leg, loaded behind
  const KF = [-7, 48, -9], HF = [8, 29, -9], FF = [-11, 5, -9];                                // far leg, the pillar in front

  // ---- torso: a deep body carried high, chest forward ----
  g = 'torso';
  E([15, 74, 0], [25, 16, 14.5], COAT, 4, { rot: [0, 0, -0.28] });
  E([-4, 82, 0], [13.5, 15, 13], COAT, 7);

  // ---- legs: feathered thigh, thick bare shank, bone greave, three clawed toes ----
  const leg = (H, K, A, F, z, gs) => {
    g = gs[0]; C(H, K, 12, 8, COAT, 4);
    g = gs[1]; C(K, A, 7, 5.4, SKIN, 1);
    g = gs[2]; C(A, F, 5.6, 4.8, SKIN, 1.5);
    C(add(A, [-4.6, -1, 0]), add(F, [-2.6, 6, 0]), 5, 3.8, BONE, 0.3);
    C(add(A, [2, 1, 0]), add(A, [13, 7, 0]), 3.6, 0.5, BONE, 0.4);
    g = gs[3];
    [[-14, -2, -7], [-18, -1.8, 0], [-14, -2, 7]].forEach((d) => { const t = add(F, d); C(F, t, 4.2, 3.1, SKIN, 1); C(t, add(t, [-9, -1.6, 0]), 2.9, 0.4, BONE, 0.5); });
    C(F, add(F, [10, -2.6, 0]), 3.4, 1.7, SKIN, 1);
  };
  leg(HIPB, KF, HF, FF, -9, ['', '', '', '']);
  leg(HN, KN, HK, FT, 14, ['legU', 'legL', 'legT', 'foot']);
  g = 'legU';
  C([17, 55, 16], [23, 35, 20], 6, 0.4, COAT, 1.2);
  C([8, 50, 17], [9, 31, 21], 6, 0.4, COAT, 1.2);
  g = '';
  C([-8, 52, -7], [-9, 33, -2], 6, 0.4, COAT, 1.2);
  C([0, 54, -6], [5, 37, -1], 6, 0.4, COAT, 1.2);

  // ---- shaggy coat: hanging locks in two tiers, long rump drape ----
  const lock = (a, b, w, col, o) => C(a, b, w, 0.5, col, 0.6, o);
  g = 'coatL';
  [[16, 68, 47], [26, 66, 42], [35, 66, 40]].forEach(([x, y, t]) => lock([x, y, 11], [x + 9, t, 16], 6.8, LOCK, M));
  g = 'rump';
  lock([36, 71, 0], [60, 36, 0], 9, LOCK);
  lock([36, 75, 5], [63, 52, 8], 7.5, COAT, M);
  g = 'coatU';
  [[4, 84, 60], [15, 84, 58], [26, 81, 54]].forEach(([x, y, t]) => lock([x, y, 8.5], [x + 12, t, 18.5], 7.6, COAT, M));

  // ---- bone quills: what is left of the wings, carried like drawn blades ----
  g = 'wing';
  C([1, 90, 11], [13, 95, 18], 5, 3.8, COAT, 2, M);
  C([13, 95, 18], [42, 113, 25], 3, 0.4, BONE, 0.7, M);
  C([13, 94, 18], [47, 100, 26], 3, 0.4, BONE, 0.7, M);
  C([12, 92, 18], [43, 87, 25], 2.8, 0.4, BONE, 0.7, M);

  // ---- neck, with a ragged collar hanging over its root ----
  g = 'neck';
  C([-5, 82, 0], NB, 9.5, 8.2, SKIN, 0.8);
  C(NB, N1, 8.2, 6.6, SKIN, 3);
  C(N1, N2, 6.6, 5.6, SKIN, 3);
  g = 'torso';
  C([-1, 93, 0], [-10, 81, 0], 9.5, 10, COAT, 0.8);
  C([-17, 86, 0], [-27, 67, 0], 6, 0.5, COAT, 1.4);
  C([-14, 88, 6.5], [-21, 64, 9], 6, 0.5, COAT, 1.4, M);
  C([-6, 92, 8.5], [-10, 66, 15], 6.4, 0.5, COAT, 1.4, M);

  // ---- head and helm ----
  g = 'head';
  C(N2, HD, 5.8, 6.6, SKIN, 3);
  E([-26, 122, 0], [10, 7, 6.6], SKIN, 3);
  C([-33, 121.5, 0], [-45, 117.5, 0], 4.4, 1.8, HORN, 0.8);
  C([-44.5, 118, 0], [-47.5, 112.5, 0], 1.9, 0.4, HORN, 0.6);
  // keel: tall, swept, thin
  E([-20, 131, 0], [14, 9, 4.8], BONE, 0.6, { rot: [0, 0, 0.35] });
  C([-14, 134, 0], [11, 142, 0], 6, 0.8, BONE, 2.5);
  C([-13, 127, 3], [8, 127, 6], 4.2, 0.6, BONE, 1.5, M);
  // eye, visor, cheek guard
  E([-27.5, 122.4, 5], [4.2, 3.1, 2.4], '#ffffff', 0.5, M);
  C([-36, 123.6, 4], [-17, 128, 6], 1.9, 2.8, BONE, 0.6, M);
  E([-17.5, 119, 5.6], [3.8, 7, 2.2], BONE, 0.6, { rot: [0, 0, 0.35], m: 1 });
  g = 'jaw';
  C([-31, 118, 0], [-42.5, 114.6, 0], 2.7, 0.9, HORN, 0.5);

  // ---- paint ----
  g = 'head';
  paint({ c: [-28.6, 122, 6.8], r: [2.5, 2.6, 1.8], col: GOLD, m: 1 });
  paint({ c: [-29.1, 122, 7.6], r: [0.95, 2.1, 1.5], col: INK, m: 1 });
  paint({ a: [-29, 129.5, 4.6], b: [-1, 137.5, 5.5], ra: 1.8, rb: 1.2, col: RUST, m: 1 });
  g = 'neck';
  paint({ c: [-20.6, 107, 0], r: [10, 1.6, 10], col: RUST, rot: [0, 0, -0.1] });
  paint({ c: [-22, 100.5, 0], r: [11, 1.6, 11], col: RUST, rot: [0, 0, 0.25] });

  // ---- motion ----
  const w = (piv, ax, amp, ph, up, f) => ({ piv, ax, amp, ph: ph || 0, bias: -amp * Math.sin(ph || 0), up, f: f || 1 });
  const JR = [34, 74, 0], JU = [16, 86, 8], JL = [24, 70, 11], JW = [1, 90, 11], JJ = [-30, 118.5, 0], JN = [-6, 84, 0];
  const anim = {
    torso: w(HIPB, 'z', 0.025), neck: w(JN, 'z', 0.07, -0.5, 'torso'), head: w(N2, 'z', -0.1, -0.9, 'neck'), jaw: w(JJ, 'z', 0, 0, 'head'),
    coatU: w(JU, 'z', 0.05, -0.8, 'torso'), coatL: w(JL, 'z', 0.08, -1.3, 'torso'), rump: w(JR, 'z', 0.12, -1.1, 'torso'),
    wing: w(JW, 'z', 0.13, 0.5, 'torso'),
  };
  const c = (piv, amp, d, up, o) => Object.assign({ piv, ax: 'z', amp, d: d || 0, up }, o);
  // atk: the kick — the rear leg folds back, then swings through and drives straight out at chest height, body thrown back over the pillar leg
  const atk = {
    torso: c(HIPB, -0.24), neck: c(JN, -0.12, 0.03, 'torso'), head: c(N2, 0.36, 0.05, 'neck'), jaw: c(JJ, 0.4, 0.06, 'head', { wind: 0 }),
    legU: c(HN, -0.65, 0, 'torso'), legL: c(KN, -1.2, 0.02, 'legU'), legT: c(HK, 0.95, 0.03, 'legL'), foot: c(FT, 0.1, 0.05, 'legT'),
    coatU: c(JU, 0.22, 0.06, 'torso'), coatL: c(JL, 0.35, 0.09, 'torso'), rump: c(JR, 0.5, 0.1, 'torso'), wing: c(JW, 0.55, 0.04, 'torso'),
  };
  // cast: the stomp — the rear leg is hauled up and slammed down a stride further on, helm lowered at the foe and booming, quills and coat flared
  const cast = {
    torso: c(HIPB, 0.12), neck: c(JN, 0.42, 0.03, 'torso'), head: c(N2, -0.12, 0.05, 'neck'), jaw: c(JJ, 0.5, 0.08, 'head', { wind: 0 }),
    legU: c(HN, -0.2, 0, 'torso', { wind: -4.5 }), legL: c(KN, -0.3, 0, 'legU', { wind: 2.4 }), legT: c(HK, 0.08, 0, 'legL', { wind: 6 }), foot: c(FT, 0.3, 0, 'legT', { wind: 0 }),
    coatU: c(JU, 0.3, 0.05, 'torso'), coatL: c(JL, 0.2, 0.08, 'torso'), rump: c(JR, 0.75, 0.08, 'torso'), wing: c(JW, 0.8, 0.04, 'torso'),
  };
  globalThis.MODEL = { pad: 4, yaw: 0.62, pitch: 0.12, span: 79, cx: 6, cy: 71, anim, atk, cast, parts: P };
})();
