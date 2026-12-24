// frost_3b 冰堡巨蟹 — final form of the ice-crab line (≈120 units tall): a long-legged slate-blue crab that carries a frozen citadel.
// Signature features: a berg with a tall keep and two side towers joined by open arches (sky shows through), a frozen waterfall that
// pours out of the keep's gate and hangs over the shell edge in icicles, and two ice-pick claws: the big one raised, the small one low.
// Slit eyes sit under a visor-like shell brow (no stalks). Snow blows off the top of the spire.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#435c8e', DARK = '#26365c', ICE = '#a9def2', DEEP = '#5fa6d2', SNOW = '#f6fcff', EYE = '#ffb02e', INK = '#10183a';
  // citadel coordinates: s = sideways as the camera sees it, d = towards the camera, so the arches open to the viewer
  const YAW = 0.62, C = Math.cos(YAW), S = Math.sin(YAW), W = (s, y, d = 0) => [8 + s * C - d * S, y, s * S + d * C];
  const P = [], add = (...q) => P.push(...q);
  const cone = (g, a, b, ra, rb, col, k = 1, more = {}) => add({ g, a, b, ra, rb, col, k, ...more });

  // ---- shell: broad low carapace, brow plate, face
  add({ c: [2, 38, 0], r: [31, 11, 34], col: MAIN, k: 4 }, { c: [-23, 37, 0], r: [13, 9.5, 17], col: MAIN, k: 4 });
  cone('body', [-37, 42.5, 0], [-33, 46.5, 17], 3.4, 3.2, DARK, 1, { m: 1 });
  cone('body', [-33, 46.5, 17], [-24, 50, 27], 3.2, 0.6, DARK, 1, { m: 1 });
  // slit eyes under the brow
  add({ c: [-34.5, 39.5, 8], r: [3.2, 3.6, 5], col: INK, k: 0.6, m: 1 });
  // mouth plates
  cone('jaw', [-32, 31, 5], [-35, 23, 2.5], 3.6, 1.2, DARK, 1, { m: 1 });

  // ---- six long, high-kneed legs ending in ice points
  for (const [x0, xk, xt] of [[-8, -8, -12], [6, 9, 10], [18, 25, 29]]) {
    const H = [x0, 35, 25], K = [xk, 46, 45], T = [xt, 1, 55], M = [K[0] + (T[0] - K[0]) * 0.55, K[1] + (T[1] - K[1]) * 0.55, K[2] + (T[2] - K[2]) * 0.55];
    cone('leg', H, K, 5.6, 4.6, MAIN, 2, { m: 1 }); cone('leg', K, M, 4.8, 3.4, MAIN, 1, { m: 1 }); cone('leg', M, T, 3.6, 0.7, ICE, 0.6, { m: 1 });
  }

  // ---- berg and citadel
  add({ g: 'fort', c: [8, 50, 0], r: [31, 9, 30], col: DEEP, k: 1 }, { g: 'fort', c: W(2, 57), r: [22, 7, 22], col: DEEP, k: 3 });
  cone('fort', W(1, 56), W(1, 87), 14, 9.5, ICE, 1.5); cone('fort', W(1, 87), W(8, 122), 9.5, 0.6, ICE, 1.5);
  cone('fort', W(-8, 78, 4), W(-14, 101, 4), 5.5, 0.5, DEEP, 0.6); cone('fort', W(10, 76, 3), W(17, 95, 3), 5.5, 0.5, DEEP, 0.6);
  add({ g: 'fort', c: W(1, 79, 1), r: [13, 2.6, 13], rot: [0, 0, 0.1], col: SNOW, k: 1 });
  // side pinnacles, leaning outwards, with snow ledges
  cone('fort', W(-28, 50), W(-30, 74), 7, 5.4, ICE, 1); cone('fort', W(-30, 74), W(-36, 95), 5.4, 0.5, ICE, 1); add({ g: 'fort', c: W(-30, 74), r: [7.4, 2, 7.4], rot: [0, 0, -0.12], col: SNOW, k: 1 });
  cone('fort', W(28, 48), W(31, 65), 7, 5.4, ICE, 1); cone('fort', W(31, 65), W(38, 83), 5.4, 0.5, ICE, 1); add({ g: 'fort', c: W(31, 65), r: [7.4, 2, 7.4], rot: [0, 0, 0.16], col: SNOW, k: 1 });
  // open arches between the keep and the towers
  const arch = (pts, r) => pts.slice(1).forEach((q, i) => cone('fort', W(...pts[i]), W(...q), r, r, ICE, 1));
  arch([[-28, 70], [-22, 79], [-14, 80], [-7, 75]], 2.8); arch([[31, 63], [26, 73], [18, 76], [9, 73]], 2.8);
  // frozen waterfall: from the gate, over the berg, hanging off the shell edge
  for (const [s0, s1, yb, r, col] of [[-3.5, -10, 24, 3.8, SNOW], [-1, -4, 14, 3.8, ICE], [1.5, 2, 20, 4.4, SNOW], [4, 8, 11, 3.8, ICE], [6, 13, 26, 3.2, SNOW]]) {
    cone('fort', W(s0, 65, 12), W(s1, 49, 36), r * 0.8, r, col, 1); cone('fort', W(s1, 49, 36), W(s1, yb, 41), r, 0.5, col, 0.8);
  }
  // ice lances hidden inside the berg; they only shoot out in the cast clip
  for (const [s, d, l] of [[-17, 12, -7], [-9, 20, -5], [20, 12, 6], [13, 20, 3]]) cone('lance', W(s, 34, d * 0.7), W(s + l, 52, d), 4.6, 0.6, SNOW, 0.6);

  // ---- big ice-pick claw (far side), raised: arm, palm, long curved pick, back spike, thumb
  const A0 = [-17, 40, -22], A1 = [-31, 55, -34], A2 = [-39, 75, -35];
  cone('armA', A0, A1, 6.5, 5.6, MAIN, 2); cone('foreA', A1, A2, 5.8, 6.4, MAIN, 1.5);
  add({ g: 'foreA', c: [-43, 82, -35], r: [11, 9, 8], rot: [0, 0, 0.35], col: MAIN, k: 2 });
  cone('pickA', [-49, 87, -35], [-65, 87, -35], 6, 4.4, ICE, 0.8); cone('pickA', [-65, 87, -35], [-77, 67, -35], 4.4, 0.5, ICE, 0.8);
  cone('foreA', [-38, 89, -35], [-25, 100, -35], 5, 0.6, DEEP, 0.8);
  cone('thumbA', [-50, 76, -35], [-63, 69, -35], 4, 0.5, DEEP, 0.8);
  // small claw (near side), held low under the face
  const B0 = [-22, 34, 20], B1 = [-34, 24, 35];
  cone('armB', B0, B1, 5.4, 4.6, MAIN, 2); add({ g: 'foreB', c: [-42, 23, 35], r: [10, 6.5, 6], col: MAIN, k: 1.5 });
  cone('pickB', [-48, 26, 34], [-60, 25, 32], 4.2, 3, ICE, 0.8); cone('pickB', [-60, 25, 32], [-69, 12, 30], 3, 0.4, ICE, 0.8);
  cone('thumbB', [-49, 18, 34], [-59, 11, 32], 2.8, 0.4, DEEP, 0.8);

  // ---- snow blowing off the spire
  cone('wisp', W(8, 119), W(17, 121), 1.4, 2.8, SNOW, 1); cone('wisp2', W(17, 121), W(30, 117), 2.8, 0.4, SNOW, 1);

  // ---- paint
  add(
    { paint: 1, c: [0, 28, 0], r: [30, 4, 33], col: ICE },
    { paint: 1, c: [-37, 39, 8.4], r: [3, 1.9, 3.6], rot: [0.35, 0, 0], col: EYE, m: 1 },
    // gate and windows
    { g: 'fort', paint: 1, a: W(1, 62, 13), b: W(1, 71, 12), ra: 5, rb: 5, col: DARK },
    // shaded facets down one side of each pinnacle
    { g: 'fort', paint: 1, a: W(11, 60, 9), b: W(9, 116, 3), ra: 4.5, rb: 1.5, col: DEEP },
    { g: 'fort', paint: 1, a: W(-24, 56, 6), b: W(-34, 92, 2), ra: 3, rb: 1.2, col: DEEP }, { g: 'fort', paint: 1, a: W(34, 50, 6), b: W(37, 81, 2), ra: 3, rb: 1.2, col: DEEP },
  );
  for (const p of P) if (!p.g) p.g = 'body';

  const sw = (amp, ph = 0) => ({ amp, ph, bias: -amp * Math.sin(ph) });
  // idle: the shell breathes and carries the citadel with it, the raised pick weighs up and down, claws work, snow streams off the spire
  const anim = {
    body: { piv: [10, 30, 0], ax: 'z', amp: 0.018 }, fort: { piv: [10, 30, 0], ax: 'z', amp: 0.018 }, lance: { piv: [10, 30, 0], ax: 'z', amp: 0.018 },
    jaw: { piv: [-31, 33, 0], ax: 'z', amp: 0.16, f: 2, up: 'body' },
    armA: { piv: A0, ax: 'z', ...sw(0.05, -0.4), up: 'body' }, foreA: { piv: A1, ax: 'z', ...sw(0.09, -0.9), up: 'armA' },
    pickA: { piv: [-49, 87, -35], ax: 'z', ...sw(-0.12, -1.3), up: 'foreA' }, thumbA: { piv: [-50, 76, -35], ax: 'z', ...sw(0.14, -1.3), up: 'foreA' },
    armB: { piv: B0, ax: 'z', ...sw(-0.05, 0.5), up: 'body' }, foreB: { piv: B1, ax: 'z', ...sw(-0.09), up: 'armB' },
    pickB: { piv: [-48, 26, 34], ax: 'z', ...sw(-0.16, 0.6), up: 'foreB' }, thumbB: { piv: [-49, 18, 34], ax: 'z', ...sw(0.12, 0.6), up: 'foreB' },
    wisp: { piv: W(8, 119), ax: 'z', ...sw(0.22), up: 'fort' }, wisp2: { piv: W(17, 121), ax: 'z', ...sw(0.45, -0.9), up: 'wisp' },
  };
  // atk: heaves the big pick back, then drops its whole weight forward and drives the pick down; the small claw swings out of the way
  const atk = {
    push: { piv: [0, -500, 0], ax: 'z', amp: 0.01 }, body: { piv: [8, 28, 0], ax: 'z', amp: 0.1, up: 'push' },
    fort: { piv: [8, 44, 0], ax: 'z', amp: 0.04, d: 0.07, up: 'body' }, lance: { piv: [8, 44, 0], ax: 'z', amp: 0.04, d: 0.07, up: 'body' },
    jaw: { piv: [-31, 33, 0], ax: 'z', amp: -0.3, d: 0.05, up: 'body' },
    armA: { piv: A0, ax: 'z', amp: 0.03, d: 0.02, up: 'body' }, foreA: { piv: A1, ax: 'z', amp: 1.0, d: 0.06, up: 'armA' },
    pickA: { piv: [-49, 87, -35], ax: 'z', amp: 0.2, d: 0.09, up: 'foreA' }, thumbA: { piv: [-50, 76, -35], ax: 'z', amp: 0.3, d: 0.09, up: 'foreA' },
    armB: { piv: B0, ax: 'y', amp: 0.45, d: 0.12, up: 'body' }, foreB: { piv: B1, ax: 'z', amp: -0.15, d: 0.15, up: 'armB' },
    pickB: { piv: [-48, 26, 34], ax: 'z', amp: -0.3, d: 0.17, up: 'foreB' }, thumbB: { piv: [-49, 18, 34], ax: 'z', amp: 0.2, d: 0.17, up: 'foreB' },
    wisp: { piv: W(8, 119), ax: 'z', amp: -0.5, d: 0.12, up: 'fort' }, wisp2: { piv: W(17, 121), ax: 'z', amp: -0.6, d: 0.18, up: 'wisp' },
  };
  // cast: rears up with both picks thrown wide while ice lances shoot out of the berg
  const cast = {
    body: { piv: [20, 30, 0], ax: 'z', amp: -0.17 }, fort: { piv: [8, 44, 0], ax: 'z', amp: 0.05, d: 0.06, up: 'body' },
    lance: { piv: [508, 50, 0], ax: 'z', amp: -0.052, wind: 0, d: 0.1, up: 'body' },
    jaw: { piv: [-31, 33, 0], ax: 'z', amp: -0.45, d: 0.05, up: 'body' },
    armA: { piv: A0, ax: 'z', amp: -0.2, d: 0.03, up: 'body' }, foreA: { piv: A1, ax: 'z', amp: -0.35, d: 0.07, up: 'armA' },
    pickA: { piv: [-49, 87, -35], ax: 'z', amp: -0.35, d: 0.1, up: 'foreA' }, thumbA: { piv: [-50, 76, -35], ax: 'z', amp: 0.35, d: 0.1, up: 'foreA' },
    armB: { piv: B0, ax: 'y', amp: 0.5, d: 0.05, up: 'body' }, foreB: { piv: B1, ax: 'z', amp: -0.22, d: 0.09, up: 'armB' },
    pickB: { piv: [-48, 26, 34], ax: 'z', amp: -0.4, d: 0.12, up: 'foreB' }, thumbB: { piv: [-49, 18, 34], ax: 'z', amp: 0.35, d: 0.12, up: 'foreB' },
    wisp: { piv: W(8, 119), ax: 'z', amp: 0.3, d: 0.1, up: 'fort' }, wisp2: { piv: W(17, 121), ax: 'z', amp: 0.4, d: 0.16, up: 'wisp' },
  };
  globalThis.MODEL = { pad: 5, yaw: YAW, pitch: 0.14, anim, atk, cast, span: 75, cx: -18, cy: 59, parts: P };
})();
