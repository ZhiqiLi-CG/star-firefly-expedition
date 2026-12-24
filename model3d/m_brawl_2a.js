// brawl_2a — a young martial roller: a small bone-white biped whose back is a stack of broad vermilion hoops (curled up they close into
// a wheel). Ink-dark forearms and shins like wrapped limbs, a stubby tail ending in a blunt mallet, a brow shield swept back over the
// head and one round gold scale at the throat (the first bead of 2c's collar). Stands on its hind legs, lead palm out, rear fist cocked.
// ≈ 58 units tall; same span as the later stages. Units: forward -x, y up (feet at 0), z to the viewer.
(function () {
  const BONE = '#e9dcc6', PALE = '#fff6e4', RED = '#d9503c', DEEP = '#a5323a', DARK = '#3b3148', GOLD = '#f2b441', INK = '#15142a', MOUTH = '#7c2338';
  const P = [];
  let g;
  // pairs are written out as two plain parts: the client turns an m:1 copy the opposite way about y, which would tear the face in the spin
  const flip = (v) => [v[0], v[1], -v[2]];
  const put = (p) => { const m = p.m, q = Object.assign({ g }, p); delete q.m; P.push(q);
    if (m) P.push(Object.assign({}, q, q.a ? { a: flip(q.a), b: flip(q.b) } : { c: flip(q.c) }, q.rot ? { rot: [-q.rot[0], -q.rot[1], q.rot[2]] } : {})); };
  const E = (c, r, col, k, o) => put(Object.assign({ c, r, col, k }, o || {}));
  const C = (a, b, ra, rb, col, k, o) => put(Object.assign({ a, b, ra, rb, col, k }, o || {}));
  const paint = (o) => put(Object.assign({ paint: 1 }, o));

  // ---- trunk ----
  g = 'all';
  E([3, 19, 0], [10, 8.5, 9.5], BONE, 4);
  g = 'torso';
  E([0, 28, 0], [10, 12, 9.5], BONE, 5, { rot: [0, 0, 0.2] });
  C([-3, 36, 0], [-7, 43, 0], 8, 6, BONE, 5);

  // ---- head: short wedge muzzle, brow shield swept back ----
  g = 'head';
  E([-11, 49, 0], [9, 7.8, 7.8], BONE, 3, { rot: [0, 0, 0.1] });
  C([-16, 47.6, 0], [-23, 46.2, 0], 5.4, 3.8, BONE, 3);
  E([-1.5, 52, 0], [9, 5.2, 9.4], DEEP, 0.3, { rot: [0, 0, -0.5] });
  E([-7, 54.2, 0], [11, 4.4, 8.8], RED, 0.3, { rot: [0, 0, 0.06] });
  C([-18, 52, 4.4], [-8, 53.6, 7.6], 1.1, 1.9, RED, 0.3, { m: 1 });
  C([-13, 54.4, 0], [-24, 49.4, 0], 4.6, 2, RED, 0.8);
  g = 'jaw';
  C([-12, 43.6, 0], [-21, 42.6, 0], 3.8, 2.6, PALE, 1.5);

  // ---- legs: far leg forward, near leg back, knees bent ----
  g = 'legF';
  C([-1, 18, -6], [-12, 14, -10], 6.4, 4.6, BONE, 3);
  C([-12, 14, -10], [-9, 5, -11], 4.2, 3.2, DARK, 0.3);
  E([-13.5, 2.8, -11], [7, 2.8, 4.2], DARK, 1.5);
  g = 'all';
  C([4, 18, 6], [1, 13, 13], 7, 5, BONE, 3);
  C([1, 13, 13], [9, 5.5, 14], 4.4, 3.3, DARK, 0.3);
  E([5, 2.8, 14.5], [7, 2.8, 4.2], DARK, 1.5);
  [[-13.5, -11, 'legF'], [5, 14.5, 'all']].forEach(([x, z, q]) => { g = q; [-2.4, 0.2, 2.8].forEach((d) => C([x - 5.2, 2.2, z + d], [x - 9, 1, z + d * 1.15], 1.3, 0.5, PALE, 0.4)); });

  // ---- arms ----
  const arm = (n, s, e, h, dir, up) => {
    g = n; C(s, e, 4.4, 3.5, BONE, 1.6);
    g = n + '2'; C(e, h, 3.5, 3.9, DARK, 0.3);
    const m = [(e[0] + h[0]) / 2 + 0.5, (e[1] + h[1]) / 2 - 1.2, (e[2] + h[2]) / 2 + 1.2], a = Math.atan2(h[1] - e[1], h[0] - e[0]);
    E(m, [6.2, 4.6, 4.2], RED, 0.3, { rot: [0, 0, a] });
    E(h, [4.4, 4.2, 4.2], DARK, 1);
    [-2.3, 0, 2.3].forEach((d) => C([h[0] + dir[0] * 3, h[1] + dir[1] * 3, h[2] + d], [h[0] + dir[0] * 7, h[1] + dir[1] * 7, h[2] + d * 1.1], 1.3, 0.5, PALE, 0.4));
  };
  arm('armF', [-6, 36, -8], [-17, 30, -13], [-28, 37, -12], [-0.55, 0.83]);
  arm('armN', [-3, 36, 9], [-1, 25.5, 17], [-13, 28, 18], [-1, 0.1]);

  // ---- tail: short, thick, mallet end ----
  g = 'tail';
  C([10, 17, 0], [23, 11, 0], 7.4, 5.6, BONE, 4);
  g = 'tail2';
  C([23, 11, 0], [33, 13, 0], 5.4, 5, BONE, 2.5);
  E([28, 12.2, 0], [4.4, 7, 7], DEEP, 0.3, { rot: [0, 0, 0.1] });
  E([39.5, 15.5, 0], [8, 9.6, 9.6], RED, 0.3, { rot: [0, 0, 0.3] });
  E([39.5, 15.5, 0], [2.6, 10.8, 10.8], DEEP, 0.3, { rot: [0, 0, 0.3] });

  g = 'tail';
  E([19.5, 13.2, 0], [5, 8.6, 8.6], RED, 0.3, { rot: [0, 0, -0.4] });

  // ---- hoops: discs across the body axis, tilted so the trailing edge stands off the back (built after the limbs: crisp rims) ----
  [['b1', [3, 41.5, 0], 11, 12.4, 0.1], ['b2', [6, 35, 0], 12.8, 14.8, -0.14], ['b3', [6.2, 27.4, 0], 15.6, 15, -0.4], ['b4', [7, 19.6, 0], 13.8, 13.4, -0.68]]
    .forEach(([n, c, r, w, t], i) => { g = n; E(c, [r, 4.9, w], i % 2 ? DEEP : RED, 0.3, { rot: [0, 0, t] }); });

  // ---- paint ----
  g = 'torso';
  paint({ c: [-10, 27, 0], r: [7, 13, 6.6], rot: [0, 0, 0.16], col: PALE });
  E([-13.2, 37.6, 0], [2.2, 3, 3], GOLD, 0.4, { rot: [0, 0, 0.3] });
  g = 'head';
  paint({ c: [-14.6, 49.6, 7.6], r: [3.9, 2.5, 2.8], rot: [0, 0, -0.22], col: INK, m: 1 });
  paint({ c: [-14.8, 49.6, 8], r: [3, 1.8, 2.8], rot: [0, 0, -0.22], col: GOLD, m: 1 });
  paint({ c: [-15.4, 49.6, 8], r: [0.95, 1.9, 2.8], col: INK, m: 1 });
  paint({ c: [-26.2, 48, 2], r: [1.1, 0.8, 0.9], col: INK, m: 1 });
  paint({ c: [-16, 43.8, 0], r: [6, 1.2, 2.6], col: MOUTH });
  g = 'jaw';
  paint({ c: [-16, 46.2, 0], r: [6, 1.6, 2.6], col: MOUTH });

  const J = { torso: [3, 19, 0], head: [-5, 44, 0], jaw: [-11, 45, 0], armF: [-6, 36, -8], armF2: [-17, 30, -13], armN: [-3, 36, 9], armN2: [-1, 25.5, 17],
    tail: [10, 17, 0], tail2: [23, 11, 0], legF: [-1, 18, -6], all: [3, 0, 0], b1: [-4, 42, 0], b2: [-2, 35, 0], b3: [0, 28, 0], b4: [3, 20, 0] };
  const UP = { head: 'torso', jaw: 'head', armF: 'torso', armF2: 'armF', armN: 'torso', armN2: 'armN', tail: 'all', tail2: 'tail', legF: 'all', torso: 'all', b1: 'torso', b2: 'torso', b3: 'torso', b4: 'all' };
  const sw = (n, ax, amp, ph, f) => ({ piv: J[n], ax, amp, ph, f: f || 1, bias: -amp * Math.sin(ph), up: UP[n] });
  const at = (n, ax, amp, d, o) => Object.assign({ piv: J[n], ax, amp, d, up: UP[n] }, o || {});
  const idle0 = (n) => ({ piv: J[n], ax: 'z', amp: 0, up: UP[n] });
  // idle: weight rocks over the hips, the guard circles, hoops open and close with the breath, mallet tail sways
  const anim = {
    torso: sw('torso', 'z', 0.05, 0), head: sw('head', 'z', 0.07, 2.6), jaw: idle0('jaw'),
    armF: sw('armF', 'z', 0.12, 0.8), armF2: sw('armF2', 'z', 0.2, 0.1), armN: sw('armN', 'z', 0.12, 3.6), armN2: sw('armN2', 'z', 0.2, 2.9),
    b1: sw('b1', 'z', 0.05, 0.4), b2: sw('b2', 'z', 0.06, 0), b3: sw('b3', 'z', 0.06, -0.4), b4: sw('b4', 'z', 0.05, -0.8),
    tail: sw('tail', 'y', 0.22, 0), tail2: sw('tail2', 'y', 0.32, -0.7),
  };
  // atk: spinning tail hammer — coils, whips right round on the spot and lands the mallet in front, looking back over the shoulder
  const atk = {
    all: at('all', 'y', -2.95, 0, { wind: 0.12, rebound: 0.04 }), torso: at('torso', 'z', 0.42, 0.02), head: at('head', 'y', -1.25, 0.05), jaw: at('jaw', 'z', 0.35, 0.05, { wind: 0, rebound: 0 }),
    armF: at('armF', 'z', 0.7, 0.04), armF2: at('armF2', 'z', 0.4, 0.07), armN: at('armN', 'z', -0.7, 0.04), armN2: at('armN2', 'z', -0.4, 0.07),
    b1: at('b1', 'z', 0.1, 0.05), b2: at('b2', 'z', 0.12, 0.06), b3: at('b3', 'z', 0.12, 0.07), b4: at('b4', 'z', 0, 0),
    tail: at('tail', 'z', 0.24, 0.04), tail2: at('tail2', 'z', 0.12, 0.09),
  };
  // cast: crane stance — front knee up, lead palm thrust out, rear hand swept low behind, every hoop flared, tail planted
  const cast = {
    torso: at('torso', 'z', -0.2, 0), head: at('head', 'z', -0.16, 0.04), jaw: at('jaw', 'z', 0.5, 0.06, { wind: 0, rebound: 0 }),
    legF: at('legF', 'z', -0.75, 0.02, { wind: 0.1 }), armF: at('armF', 'z', -0.12, 0.05, { wind: 4 }), armF2: at('armF2', 'z', 0.5, 0.09), armN: at('armN', 'z', 0.95, 0.05), armN2: at('armN2', 'z', 0.3, 0.1),
    b1: at('b1', 'z', 0.42, 0.05), b2: at('b2', 'z', 0.3, 0.07), b3: at('b3', 'z', 0.1, 0.09), b4: at('b4', 'z', -0.15, 0.11),
    tail: at('tail', 'z', -0.05, 0.03), tail2: at('tail2', 'z', 0.5, 0.08),
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 64, cx: 8, anim, atk, cast, parts: P };
})();
