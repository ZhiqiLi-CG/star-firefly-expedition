// gear_2c 钻首龙车 — concept: the crawler has become an engine-dragon: a boiler chest riding on two great caterpillar treads, a long
// plated neck reared in an S behind a spinning drill nose, a row of louvred exhaust fins down the back and a tail that ends in a
// heavy coupling hook. Final stage of the gear_2 line: steel and brass plates still alternate, pin feet still run under the treads,
// the orange hoods have become the brows over two narrow teal lenses, the trailing link has been forged into the hook.
// Units: forward -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const STEEL = '#8d9aa8', DARK = '#39434f', BRASS = '#d39a3a', ORANGE = '#ee6a2a', LENS = '#2fd8c6', INK = '#10202a';
  const P = [];
  let g;
  const E = (c, r, col, k, o) => P.push({ g, c, r, col, k, ...o });
  const C = (a, b, ra, rb, col, k, o) => P.push({ g, a, b, ra, rb, col, k, ...o });
  const dot = (o) => P.push({ g, paint: 1, ...o });

  // ---- treads with wheels and pin feet ----
  E([-4, 28, 0], [17, 10, 22], DARK, 2);
  C([-24, 16, 23], [18, 16, 23], 12.5, 12.5, DARK, 0.6, { m: 1 });
  for (const x of [-25, -3, 19]) { dot({ c: [x, 16, 35], r: [7.6, 7.6, 5], col: BRASS, m: 1 }); dot({ c: [x, 16, 35], r: [3.2, 3.2, 6], col: DARK, m: 1 }); }
  for (const x of [-28, -11, 6, 23]) C([x, 5, 25], [x, 0.8, 27], 3.6, 2, ORANGE, 0.5, { m: 1 });

  E([-6, 28, 24], [31, 4.4, 14], STEEL, 0.5, { m: 1, rot: [0.1, 0, 0.06] });
  C([-30, 26, 24], [-40, 17, 24], 4.6, 3, ORANGE, 0.5, { m: 1 });

  // plated body segment: dark core from A to B, plate on the back (upper / rear) side
  const plate = (A, B, r, col, core = 1) => {
    const l = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], n = d[0] > 0.6 ? [-d[1], d[0]] : [d[1], -d[0]], a = Math.atan2(d[1], d[0]);
    if (core) C(A, B, r * 0.86, r * 0.8, DARK, 1.5);
    E([(A[0] + B[0]) / 2 + n[0] * r * 0.34, (A[1] + B[1]) / 2 + n[1] * r * 0.34, 0], [l * 0.6 + 2, r * 0.92, r * 1.14], col, 0.5, { rot: [0, 0, a + (d[0] > 0.6 ? 0.16 : -0.16)] });
  };
  // exhaust fin: a dark collar and a broad flat blade with louvre slots and a hot orange tip
  const pipe = (key, x, y, a, l, w) => {
    g = key;
    const q = (t, v = 0) => [x + Math.cos(a) * l * t - Math.sin(a) * v, y + Math.sin(a) * l * t + Math.cos(a) * v, 0], rot = [0, 0, a];
    C(q(-0.1), q(0.3), w * 0.62, w * 0.5, DARK, 0.6);
    E(q(0.58), [l * 0.52, w, 2.6], STEEL, 0.4, { rot });
    dot({ c: q(1.0), r: [l * 0.28, w * 1.05, 4], rot, col: ORANGE });
    for (const t of [0.34, 0.52]) dot({ c: q(t), r: [1.3, w * 0.62, 6], rot: [0, 0, a - 0.35], col: INK });
    return { piv: q(0) };
  };

  // ---- tail: four plated segments, then the coupling hook ----
  const T = [[14, 40, 0], [32, 30, 0], [51, 20, 0], [70, 18, 0], [87, 28, 0]];
  g = 't1'; plate(T[0], T[1], 13.5, STEEL);
  g = 't2'; plate(T[1], T[2], 11.5, BRASS);
  g = 't3'; plate(T[2], T[3], 9.5, STEEL); 
  g = 't4'; plate(T[3], T[4], 7.8, BRASS);
  g = 'hook';
  const K = [[88, 29, 0], [95, 44, 0], [92, 60, 0], [80, 67, 0], [68, 60, 0], [68, 49, 0]], kr = [4.4, 4.8, 5.2, 4.8, 3.8, 0.8];
  for (let i = 0; i < 5; i++) C(K[i], K[i + 1], kr[i], kr[i + 1], i === 4 ? ORANGE : STEEL, i === 4 ? 0.2 : 0.9);
  E([93, 39, 0], [7, 3.4, 7], ORANGE, 0.5, { rot: [0, 0, 0.3] });

  // ---- boiler chest ----
  g = 'chest';
  E([-6, 44, 0], [23, 18, 18.5], STEEL, 1.5, { rot: [0, 0, -0.25] });
  E([4, 53, 0], [17, 11, 17], BRASS, 0.5, { rot: [0, 0, -0.5] });
  dot({ c: [-27, 41, 0], r: [9, 10.5, 12], rot: [0, 0, -0.25], col: DARK });
  for (const z of [-5.5, 0, 5.5]) dot({ c: [-28, 41, z], r: [10, 8.5, 1.3], rot: [0, 0, -0.25], col: ORANGE });

  // ---- neck ----
  const N = [[-10, 54, 0], [4, 74, 0], [2, 95, 0], [-14, 110, 0]];
  const fins = {};
  fins.p4 = ['chest', pipe('p4', 16, 56, 0.6, 33, 8)];
  fins.p3 = ['n1', pipe('p3', 9, 70, 0.6, 38, 8)];
  fins.p2 = ['n2', pipe('p2', 10, 86, 0.72, 34, 7.2)];
  fins.p1 = ['n3', pipe('p1', 2, 103, 0.86, 27, 6)];
  g = 'n1'; plate(N[0], N[1], 13, STEEL);
  g = 'n2'; plate(N[1], N[2], 11.5, BRASS);
  g = 'n3'; plate(N[2], N[3], 10.5, STEEL);

  // ---- head: low wedge, drill nose along -x, jaw, brows ----
  g = 'head';
  E([-22, 112, 0], [15, 10, 11.5], STEEL, 1.5);
  C([-26, 111, 0], [-37, 110, 0], 9.6, 9, STEEL, 2);
  g = 'jaw';
  C([-22, 103, 0], [-46, 97, 0], 6, 3, DARK, 1);
  C([-45, 97, 0], [-52, 101, 0], 2.8, 0.6, ORANGE, 0.5);
  g = 'drill';
  E([-40, 110, 0], [4, 12.4, 12.4], BRASS, 0.5);
  C([-41, 110, 0], [-78, 110, 0], 9.6, 0.6, STEEL, 0.4);
  for (const [x, r] of [[-48, 11], [-56, 8.8], [-64, 6.6], [-71, 4.6]]) E([x, 110, 0], [2.3, r, r], ORANGE, 0.4, { rot: [0, 0, 0.34] });
  g = 'head';
  E([-28.5, 114, 8.8], [7.6, 3.6, 3.6], LENS, 0.4, { m: 1, rot: [0, 0.25, 0.2] });
  dot({ c: [-29.5, 114.3, 11], r: [1.2, 4.2, 3.2], col: INK, m: 1 });
  C([-38, 115.5, 7], [-22, 121, 9.5], 2.6, 4.2, ORANGE, 0.5, { m: 1 });
  C([-22, 121, 9.5], [0, 130, 16], 4.2, 0.7, ORANGE, 0.8, { m: 1 });

  // ---- motion ----
  const Z = (piv, amp, ph, up, o) => ({ piv, ax: 'z', amp, ph: ph || 0, bias: -amp * Math.sin(ph || 0), up, ...o });
  const HD = [-14, 110, 0], JW = [-20, 104, 0], DR = [-40, 110, 0], CH = [0, 34, 0], TILT = 0.1;
  // idle: the neck breathes in an S, drill and exhausts tick over, the hook swings on its chain
  const anim = {
    chest: Z(CH, 0.012), n1: Z(N[0], 0.05, 0, 'chest'), n2: Z(N[1], 0.06, -0.6, 'n1'), n3: Z(N[2], 0.05, -1, 'n2'), head: { piv: HD, ax: 'z', amp: -0.12, ph: -1, bias: TILT - 0.1, up: 'n3' },
    jaw: Z(JW, 0.1, -1.4, 'head'), drill: { piv: DR, ax: 'x', amp: 1.5, up: 'head' },
    t1: Z(T[0], 0.03), t2: Z(T[1], 0.05, -0.6, 't1'), t3: Z(T[2], 0.07, -1.1, 't2'), t4: Z(T[3], 0.07, -1.6, 't3'), hook: Z(T[4], 0.13, -2.1, 't4'),
  };
  const c = (piv, amp, d, up, o) => ({ piv, ax: 'z', amp, d: d || 0, up, ...o });
  // atk: coils the neck back over the boiler, then rams the spinning drill down and forward; the tail kicks up behind
  const atk = {
    chest: c(CH, 0.08, 0), n1: c(N[0], 0.36, 0, 'chest', { wind: 0.7 }), n2: c(N[1], 0.34, 0.02, 'n1', { wind: 0.8 }), n3: c(N[2], 0.1, 0.03, 'n2'), head: c(HD, -0.5, 0.04, 'n3', { wind: 0.9, basis: TILT }),
    jaw: c(JW, 0.15, 0.04, 'head', { wind: 2 }), drill: { piv: DR, ax: 'x', amp: 8.6, d: 0.03, wind: 0.3, rebound: 0.4, up: 'head' },
    t1: c(T[0], 0.05, 0.02), t2: c(T[1], 0.14, 0.04, 't1'), t3: c(T[2], 0.2, 0.06, 't2', { wind: 0.2 }), t4: c(T[3], 0.2, 0.08, 't3'), hook: c(T[4], -0.4, 0.1, 't4'),
  };
  // cast: rears up, jaw thrown open under the raised drill, every exhaust flares wide, hook lifted high
  const cast = {
    chest: c(CH, -0.05, 0), n1: c(N[0], -0.22, 0, 'chest'), n2: c(N[1], 0.18, 0.02, 'n1'), n3: c(N[2], 0.1, 0.03, 'n2'), head: c(HD, -0.55, 0.05, 'n3', { basis: TILT, wind: 0.6 }),
    jaw: c(JW, 0.9, 0.06, 'head', { wind: 0 }), drill: { piv: DR, ax: 'x', amp: 5.2, d: 0.03, wind: 0, up: 'head' },
    t1: c(T[0], 0.06, 0), t2: c(T[1], 0.12, 0.02, 't1'), t3: c(T[2], 0.22, 0.04, 't2', { wind: 0.1 }), t4: c(T[3], 0.22, 0.06, 't3'), hook: c(T[4], -0.45, 0.08, 't4'),
  };
  ['p1', 'p2', 'p3', 'p4'].forEach((key, i) => {
    const [up, { piv }] = fins[key];
    anim[key] = Z(piv, 0.07, -1.2 * i, up, { f: 2 });
    atk[key] = c(piv, -0.3, 0.04 + 0.025 * i, up, { wind: 0.8 });
    cast[key] = c(piv, 0.62 - 0.1 * i, 0.03 + 0.025 * i, up);
  });
  globalThis.MODEL = { pad: 16, yaw: 0.62, pitch: 0.14, anim, atk, cast, span: 76, cx: 4, cy: 66, parts: P };
})();
