// legend_ray 巡天光鳐 — a pearl-white sky ray, the night-watchman of the upper air. Its arched wings are bare slate ribs
// from which sheets of aurora hang like curtains (green above, rose hem); the long tail is carried high over the back
// and bears seven amber lamps, one for every world on its round. No legs. ~128 units tall, hovering.
// Units: forward is -x, y up (ground 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const PEARL = '#f4f0e2', SLATE = '#2c5684', GREEN = '#4fe3ae', CYAN = '#38bfd8', ROSE = '#ff86b8', AMBER = '#ffb324', GLOW = '#fff0b0', INK = '#10183a', DEEP = '#1a3358', WHITE = '#ffffff';
  const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, s) => a.map((v, i) => v + b[i] * (s == null ? 1 : s)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const nrm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // rotation whose local x is X and local y is N
  const orient = (X, N) => { X = nrm(X); N = nrm(add(N, X, -dot(X, N))); const Z = crs(X, N); return [Math.atan2(N[2], Z[2]), Math.asin(Math.max(-1, Math.min(1, -X[2]))), Math.atan2(X[1], X[0])]; };
  const cone = (a, b, ra, rb, col, o) => Object.assign({ a, b, ra, rb, col, k: 1.4 }, o);
  // idle swing that is exactly the still pose at phase 0
  const sw = (piv, ax, amp, ph, up, o) => Object.assign({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), up }, o);
  const parts = [], anim = {};

  // ---- body: a broad pearl disc running out into the wing roots ----
  parts.push({ c: [4, 60, 0], r: [25, 10, 16], rot: [0, 0, -0.1], col: SLATE, k: 4 });
  parts.push({ g: 'w1', c: [2, 65, 17], r: [17, 5, 15], rot: [-0.42, 0, 0], col: SLATE, k: 7, m: 1 });
  parts.push({ g: 'head', c: [-17, 58, 0], r: [15, 9.5, 16], col: SLATE, k: 7 });
  parts.push({ g: 'head', c: [-28, 54, 0], r: [7, 5.5, 13], col: SLATE, k: 6 }); // broad blunt muzzle
  parts.push({ g: 'head', paint: 1, c: [-22, 67.5, 0], r: [8, 4.5, 3.6], rot: [0, 0, 0.35], col: GREEN }); // aurora mark on the brow
  // head lobes: two broad paddles curling forward and inward, slate tips
  parts.push(cone([-24, 56, 10.5], [-34, 50, 14], 5.4, 4.6, SLATE, { g: 'head', k: 4, m: 1 }));
  parts.push(cone([-34, 50, 14], [-41, 45, 9], 4.6, 1.8, SLATE, { g: 'lobe', k: 1.5, m: 1 }));
  parts.push({ g: 'lobe', paint: 1, c: [-43, 44, 8.5], r: [5.5, 7, 7], rot: [0, 0, 0.6], col: GREEN, m: 1 });
  anim.head = sw([-8, 60, 0], 'z', 0.06, 0.4, 'body'); anim.lobe = sw([-34, 50, 14], 'z', 0.22, -0.3, 'head');
  // countershading: pearl throat and belly
  parts.push({ g: 'head', paint: 1, c: [-24, 45.5, 0], r: [21, 9.5, 22], rot: [0, 0, -0.05], col: PEARL });
  parts.push({ paint: 1, c: [6, 50, 0], r: [22, 6, 11], col: PEARL });
  // eyes: calm, narrow, amber, set wide on the sides of the head
  parts.push({ g: 'head', c: [-21.5, 60.5, 12], r: [5.6, 4.6, 3.6], rot: [0, 0.3, 0.1], col: WHITE, k: 0.5, m: 1 });
  parts.push(cone([-27.5, 64.6, 10.5], [-15.5, 65.6, 12.5], 1.3, 2, DEEP, { g: 'head', k: 0.6, m: 1 }));
  parts.push({ g: 'head', paint: 1, c: [-22.8, 60.4, 14.6], r: [3.4, 4, 2.8], col: AMBER, m: 1 });
  parts.push({ g: 'head', paint: 1, c: [-23.2, 60.4, 15.4], r: [1.5, 3.2, 2.2], col: INK, m: 1 });

  // ---- wings: an arched rib, five aurora curtains hanging from it ----
  const RIB = [[-1, 67, 17], [-6, 77, 31], [-3, 80, 47], [7, 74, 67], [21, 59, 83]];
  const SH = [0, 63, 9], EL = RIB[2];
  anim.w1 = sw(SH, 'x', -0.17, 0, 'body'); anim.w2 = sw(EL, 'x', -0.2, -0.7, 'w1');
  RIB.slice(0, 4).forEach((p, i) => parts.push(cone(p, RIB[i + 1], [4.4, 4, 3.4, 2.6][i], [4, 3.4, 2.6, 0.7][i], DEEP, { g: i < 2 ? 'w1' : 'w2', k: 1, m: 1 })));
  // [point on the rib, length, half width, colour, hem colour]
  const SHEET = [[[-3, 70, 16], 25, 9.5, GREEN], [[-5, 77, 30], 33, 9.5, CYAN], [[-3, 80, 44], 30, 9.5, GREEN], [[4, 76, 58], 32, 8.5, CYAN], [[13, 67, 71], 23, 7.5, GREEN]];
  SHEET.forEach(([p, L, w, col], i) => {
    const g = 'd' + i, D = nrm([0.42 + i * 0.05, -1, 0.05 + i * 0.09]), span = nrm(sub(RIB[Math.min(4, i + 1)], RIB[Math.max(0, Math.min(3, i))])), N0 = nrm(crs(D, span)), pl = i % 2 ? 0.42 : -0.42, N = nrm(add(N0, crs(D, N0), pl)); // pleats: neighbours fold opposite ways
    const c = add(p, D, L * 0.98), rot = orient(D, N);
    parts.push({ g, c, r: [L, 1.7, w], rot, col, k: 0.7, m: 1 });
    parts.push({ g, paint: 1, c: add(p, D, L * 1.98), r: [L * 0.62, 5, w * 1.5], rot, col: ROSE, m: 1 });
    anim[g] = sw(p, 'z', 0.17, -0.7 * i, i < 2 ? 'w1' : 'w2');
  });

  // ---- tail carried high, seven lamps ----
  const T = [[18, 62, 0], [38, 66, -3], [58, 77, -6], [72, 94, -8], [72, 114, -8], [58, 129, -6]];
  const tg = ['t1', 't1', 't2', 't2', 't3'];
  T.slice(0, 5).forEach((p, i) => parts.push(cone(p, T[i + 1], [7, 4.6, 3.5, 2.8, 2.2][i], [4.6, 3.5, 2.8, 2.2, 1][i], SLATE, { g: tg[i], k: i < 1 ? 4 : 3 })));
  anim.t1 = sw(T[0], 'x', 0.1, 0, 'body'); anim.t2 = sw(T[2], 'x', 0.16, -0.6, 't1'); anim.t3 = sw(T[4], 'x', 0.26, -1.2, 't2');
  const LAMP = [[[4, 72.5, 0], 3.6, 'body'], [[22, 72, -1], 3.9, 't1'], [[41, 73.5, -3], 4.2, 't1'], [[56, 84, -5], 4.4, 't2'], [[65, 97, -7], 4.7, 't2'], [[65, 112, -7], 5, 't3'], [[53, 128, -5], 6.6, 't3']];
  LAMP.forEach(([c, r, g]) => { parts.push({ g, c, r: [r, r, r], col: AMBER, k: 0.5 }); parts.push({ g, paint: 1, c: add(c, [-r * 0.55, r * 0.3, r * 0.75]), r: [r * 0.5, r * 0.5, r * 0.5], col: GLOW }); });
  parts.forEach((p) => { p.g = p.g || 'body'; });

  const J = (g, ax, amp, d, up) => ({ piv: anim[g].piv, ax, amp, d: d || 0, up: up === undefined ? anim[g].up : up });
  const BP = [2, 60, 0];
  // atk: the lamp tail is hurled over the head like a flail while the wings clap down
  const atk = { body: { piv: BP, ax: 'z', amp: 0.3 }, head: J('head', 'z', -0.15), w1: J('w1', 'x', 0.24), w2: J('w2', 'x', 0.3, 0.03),
    t1: J('t1', 'z', 0.55, 0.01), t2: J('t2', 'z', 0.6, 0.03), t3: J('t3', 'z', 0.7, 0.05) };
  // cast: it rears, both wings thrown up and wide, the curtains blown open towards the enemy
  const cast = { body: { piv: BP, ax: 'z', amp: -0.32 }, head: J('head', 'z', 0.2), lobe: J('lobe', 'z', -0.5), w1: J('w1', 'x', -0.3), w2: J('w2', 'x', -0.35, 0.03),
    t1: J('t1', 'z', 0.25), t2: J('t2', 'z', 0.2, 0.02), t3: J('t3', 'z', -0.5, 0.04) };
  SHEET.forEach((s, i) => { atk['d' + i] = J('d' + i, 'z', -0.3, 0.01 * i); cast['d' + i] = J('d' + i, 'z', -0.45, 0.015 * i); });
  globalThis.MODEL = { yaw: 0.92, pitch: 0.14, span: 90, cx: 22, cy: 76, anim, atk, cast, parts };
})();
