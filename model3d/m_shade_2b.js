// shade_2b 披墨乌贼 — the ink walker has left the ground (≈95 units, hovering). A cuttlefish is ringed by a ribbon fin; on this
// one the fin has grown into a heavy cloak of ink that falls from its flanks, drifts behind it and ends in a smoke-grey
// frill. It leans forward out of its collar: short bearded arms, narrow moon-pale eyes with W-shaped pupils, two long
// arms with paddle hands reaching out of the opening. The tip of the mantle still drips ink, as in the younger form.
// Units: forward is -x, y up (ground 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const INK = '#2e2749', CLOAK = '#3b3260', VIOLET = '#5b4f86', SMOKE = '#a5a0b4', BONE = '#ece5d3', MOON = '#fff0a8', NIGHT = '#17132a';
  const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, s) => a.map((v, i) => v + b[i] * (s == null ? 1 : s)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const nrm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // rotation whose local x is X and local y is N
  const orient = (X, N) => { X = nrm(X); N = nrm(add(N, X, -dot(X, N))); const Z = crs(X, N); return [Math.atan2(N[2], Z[2]), Math.asin(Math.max(-1, Math.min(1, -X[2]))), Math.atan2(X[1], X[0])]; };
  const cone = (a, b, ra, rb, col, o) => Object.assign({ a, b, ra, rb, col, k: 1.4 }, o);
  // idle swing that is exactly the still pose at phase 0
  const sw = (piv, ax, amp, ph, up, o) => Object.assign({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), up }, o);
  const parts = [], anim = {}, BP = [6, 74, 0], T = 0.56;
  anim.body = sw(BP, 'z', 0.035, 0);

  // ---- mantle: a long shield tilted up and back, its tip curling over ----
  parts.push({ c: [9, 83, 0], r: [32, 14, 16], rot: [0, 0, T], col: VIOLET, k: 3 });
  parts.push(cone([27, 94, 0], [41, 110, 0], 9.5, 4.4, VIOLET, { g: 'tip', k: 6 }), cone([41, 110, 0], [52, 109, 0], 4.4, 1.4, VIOLET, { g: 'tip', k: 3 }));
  anim.tip = sw([29, 95, 0], 'z', 0.12, -0.6, 'body');
  parts.push(cone([54.5, 102, 0], [54, 94, 0], 0.4, 3, INK, { g: 'drop', k: 0.4 }));
  anim.drop = sw([52, 109, 0], 'z', 0.2, -1.2, 'tip');
  // cuttle bands over the back
  [[-8, 3.6], [5, 3.2], [17, 2.6]].forEach(([d, w]) => parts.push({ paint: 1, c: [9 + d * 0.85 - 6, 83 + d * 0.53 + 10, 0], r: [w, 10, 12], rot: [0, 0, T - 0.15], col: SMOKE }));

  // ---- the dark inside the cloak ----
  parts.push(cone([0, 68, 0], [13, 36, 0], 14, 3, NIGHT, { g: 'core', k: 2 }));
  anim.core = sw([0, 66, 0], 'z', 0.05, -0.5, 'body');

  // ---- cloak: pleated panels falling from the flank, each ending in two frill lobes ----
  // [attachment, half length, half width, back drift, side flare]
  const PAN = [[[-9, 74, 15], 24, 8.5, 0.1, 0.28], [[1, 80, 16.5], 30, 9.5, 0.2, 0.28], [[12, 87, 15], 35, 10, 0.34, 0.26], [[23, 94, 11], 37, 10, 0.5, 0.2]];
  PAN.forEach(([p, L, w, dx, dz], i) => {
    const g = 'c' + i, D = nrm([dx, -1, dz]), N0 = nrm([-0.45 + i * 0.2, 0.2, 1]), S0 = nrm(crs(D, N0)), N = nrm(add(N0, S0, i % 2 ? 0.35 : -0.35)), S = nrm(crs(D, N));
    parts.push({ g, c: add(p, D, L * 0.9), r: [L, 3, w], rot: orient(D, N), col: i % 2 ? CLOAK : INK, k: 0.4, m: 1 });
    [-1, 1].forEach((s) => { const d = nrm(add(D, S, s * 0.35)); parts.push({ g, c: add(add(p, D, L * 1.78), S, s * w * 0.55), r: [7.5, 2.6, 5.8], rot: orient(d, nrm(add(N, S, s * 0.5))), col: SMOKE, k: 1, m: 1 }); });
    anim[g] = sw(p, 'x', 0.1 + i * 0.015, -0.8 * i, 'body');
  });
  // the train: one long panel down the middle of the back
  { const p = [33, 98, 0], D = nrm([0.62, -1, 0]), N = nrm([1, 0.62, 0]); parts.push({ g: 'train', c: add(p, D, 33), r: [35, 3, 10], rot: orient(D, N), col: CLOAK, k: 0.4 });
    parts.push({ g: 'train', c: add(p, D, 66), r: [7.5, 2.6, 8], rot: orient(D, N), col: SMOKE, k: 1 }); anim.train = sw(p, 'z', 0.12, -1.6, 'body'); }

  // ---- collar: a standing frill round the neck ----
  parts.push({ c: [-10, 71, 0], r: [4.2, 20, 22.5], rot: [0, 0, T], col: SMOKE, k: 0.3 });

  // ---- head ----
  parts.push({ g: 'head', c: [-22, 66, 0], r: [16, 12, 13], rot: [0, 0, 0.3], col: VIOLET, k: 0.4 });
  anim.head = sw([-10, 70, 0], 'z', 0.06, -0.5, 'body');
  parts.push({ g: 'head', paint: 1, c: [-31, 74, 0], r: [10, 9, 4.2], rot: [0, 0, 0.7], col: BONE });
  // brow points: what is left of the eye stalks
  parts.push(cone([-23, 74, 8.5], [-15, 88, 13], 3.6, 0.6, VIOLET, { g: 'head', k: 0.5, m: 1 }));
  // eyes
  const En = nrm([-0.62, 0.1, 0.78]), Ec = [-27, 67.5, 10.5], Ex = nrm(crs([0.12, 1, 0], En)), Ey = nrm(crs(En, Ex)), ep = (u, v, d) => add(add(add(Ec, Ex, u), Ey, v), En, d);
  parts.push({ g: 'head', c: Ec, r: [7.2, 3.6, 5.2], rot: orient(Ex, En), col: MOON, k: 0.5, m: 1 });
  parts.push(cone(ep(-8, 2, 1.2), ep(8.5, 6, 0.4), 1.5, 2.2, NIGHT, { g: 'head', k: 0.5, m: 1 }));
  const W = [[-5.2, 0], [-2.7, -3], [0, 0.4], [2.7, -2.6], [5.4, 2]];
  for (let i = 0; i < 4; i++) parts.push(cone(ep(...W[i], 2.8), ep(...W[i + 1], 2.8), 1, 1, NIGHT, { g: 'head', paint: 1, m: 1 }));
  // beard: short tapering arms, the front pair lifted and curling as a cuttlefish threatens
  [[[-34, 61, 4], [-46, 53, 6], [-51, 60, 7], [-49, 67, 8]], [[-31, 57, 7], [-39, 44, 11], [-46, 36, 13], [-53, 38, 14]], [[-23, 56, 8], [-26, 41, 13], [-31, 31, 16], [-38, 30, 18]]].forEach((q, i) => {
    const g = 'b' + i; [0, 1, 2].forEach((n) => parts.push(cone(q[n], q[n + 1], [4.8, 3.4, 2.1][n], [3.4, 2.1, 0.6][n], n < 2 ? VIOLET : SMOKE, { g, k: n ? 1.5 : 2.5, m: 1 }))); anim[g] = sw(q[0], 'z', 0.12, -0.7 * i, 'head');
  });

  // ---- two long arms out of the opening of the cloak: the near one low, the far one raised ----
  const ARM = { n: [[-8, 54, 8], [-12, 34, 18], [-28, 17, 22], [-50, 14, 18], [-68, 24, 12], [-76, 34, 9]], f: [[-10, 56, -8], [-20, 38, -20], [-42, 38, -30], [-58, 52, -32], [-62, 70, -28], [-58, 82, -25]] };
  const curve = (P, t) => { const n = P.length - 1, f = Math.min(n - 1e-6, t * n), i = Math.floor(f), u = f - i, p = (k) => P[Math.max(0, Math.min(n, k))]; // Catmull-Rom
    return [0, 1, 2].map((j) => { const a = p(i - 1)[j], b = p(i)[j], c = p(i + 1)[j], d = p(i + 2)[j]; return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); }); };
  for (const s in ARM) {
    const Q = ARM[s], A = Array.from({ length: 9 }, (_, i) => curve(Q, i / 8)), g = (i) => s + (i < 3 ? 1 : i < 6 ? 2 : 3), R = (i) => 4 - i * 0.25;
    for (let i = 0; i < 8; i++) parts.push(cone(A[i], A[i + 1], R(i), R(i + 1), VIOLET, { g: g(i), k: 1.5 }));
    const X = nrm(s === 'n' ? [-0.55, 0.85, 0] : [0.35, 0.95, 0]), N = nrm([-0.55, 0, 0.85]), c = add(A[8], X, 7), rot = orient(X, N);
    parts.push({ g: s + 3, c, r: [10.5, 3, 6.6], rot, col: VIOLET, k: 2 }, cone(add(c, X, 5), add(c, X, 18), 4.4, 0.4, VIOLET, { g: s + 3, k: 3 })); // leaf-shaped hand with three pale suckers
    [[-4, 2.4], [2.5, 2.9], [9, 2]].forEach(([d, q]) => parts.push({ g: s + 3, paint: 1, c: add(add(c, X, d), N, 3), r: [q, 3, q], rot, col: BONE }));
    anim[s + 1] = sw(A[0], 'z', 0.05, s === 'n' ? 0 : 2, 'body'); anim[s + 2] = sw(A[3], 'z', 0.12, s === 'n' ? -0.6 : 1.4, s + 1); anim[s + 3] = sw(A[6], 'z', 0.24, s === 'n' ? -1.2 : 0.8, s + 2);
  }
  parts.forEach((p) => { p.g = p.g || 'body'; });

  const J = (g, ax, amp, d, x) => Object.assign({ piv: anim[g].piv, ax, amp, d: d || 0, up: anim[g].up }, x);
  // atk: it coils back, then both long arms crack forward like whips, the cloak streaming after
  const atk = { body: J('body', 'z', 0.14), head: J('head', 'z', 0.12, 0.02), tip: J('tip', 'z', -0.3, 0.05), drop: J('drop', 'z', -0.5, 0.08), core: J('core', 'z', 0.2, 0.04),
    n1: J('n1', 'z', -0.3, 0.02, { wind: 0.9 }), n2: J('n2', 'z', -0.12, 0.05, { wind: 1.6 }), n3: J('n3', 'z', 0.95, 0.07, { wind: 0.6 }),
    f1: J('f1', 'z', 0.06, 0.06), f2: J('f2', 'z', 0.25, 0.09, { wind: 0.7 }), f3: J('f3', 'z', 0.65, 0.12, { wind: 0.6 }), train: J('train', 'z', 0.28, 0.08) };
  // cast: it rears up and throws the cloak wide open, arms spread, beard flared
  const cast = { body: J('body', 'z', -0.28), head: J('head', 'z', 0.22, 0.02), tip: J('tip', 'z', 0.3, 0.04), drop: J('drop', 'z', 0.4, 0.06), core: J('core', 'z', 0.5, 0.02),
    n1: J('n1', 'x', -0.3, 0.02), n2: J('n2', 'z', 0.12, 0.05), n3: J('n3', 'z', 0.35, 0.07), f1: J('f1', 'x', 0.3, 0.02), f2: J('f2', 'z', -0.12, 0.05), f3: J('f3', 'z', 0.35, 0.07), train: J('train', 'z', 0.35, 0.06) };
  PAN.forEach((p, i) => { atk['c' + i] = J('c' + i, 'z', 0.14 + i * 0.05, 0.03 + i * 0.02); cast['c' + i] = J('c' + i, 'x', -(0.75 - i * 0.1), 0.02 + i * 0.02); });
  [0, 1, 2].forEach((i) => { atk['b' + i] = J('b' + i, 'z', -0.35, 0.03 + i * 0.02); cast['b' + i] = J('b' + i, 'z', -0.6 + i * 0.12, 0.03 + i * 0.02); });
  globalThis.MODEL = { pad: 12, yaw: 0.78, pitch: 0.12, span: 72, cx: -8, cy: 60, anim, atk, cast, parts };
})();
