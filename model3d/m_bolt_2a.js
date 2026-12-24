// bolt_2a 雷羽雏 (to be renamed) — storm eel, stage a: a young amber elver swimming through the air in one lazy wave,
// big head with a round alert yellow eye, a long undulating violet ribbon fin under the belly (like an electric eel's),
// small pectoral fins, a leaf tail fin with a yellow spark, and one violet lightning bolt on each flank. Grows into the frilled storm eel bolt_2b
// and the eel-dragon bolt_2c (same amber / violet palette, same flank bolt).
// Units: forward is -x, y up, z towards the viewer. m:1 = mirrored in z. Limbless; floats above the ground.
(function () {
  const MAIN = '#ee9e1a', DARK = '#b0600e', BELLY = '#fff0cc', FIN = '#5234c2', FIN_D = '#3a2492', TIP = '#d6c8ff', VOLT = '#ffe03a', INK = '#10183a';
  const dir = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); return { L, az: Math.atan2(dy, dx), ay: -Math.asin(dz / L) }; };
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const X = (o, e) => Object.assign(o, e || {});
  const blade = (a, b, w, th, col, e) => { const d = dir(a, b); return X({ c: mid(a, b), r: [d.L / 2, w, th], rot: [0, d.ay, d.az], col, k: 0.8 }, e); };
  const stripe = (a, b, w, zc, zr, col, e) => { const dx = b[0] - a[0], dy = b[1] - a[1]; return X({ paint: 1, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, zc], r: [Math.hypot(dx, dy) / 2 + w * 0.5, w, zr], rot: [0, 0, Math.atan2(dy, dx)], col }, e); };
  // ---- spine: control points [x, y, z, radius] from neck to tail tip, Catmull-Rom smoothed ----
  const Q = [[-14, 42, 0, 7], [-7, 37, 1, 6.5], [0, 31, 2, 6], [8, 27, 2.5, 5.4], [16, 28, 2, 4.8], [23, 33, 1, 4.1], [29, 39, 0, 3.5], [36, 41, -1, 2.9], [43, 38, -2, 2.3], [49, 33, -2, 1.7], [55, 31, -1.5, 1.2]];
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  const S = [], q = (j) => Q[Math.max(0, Math.min(Q.length - 1, j))];
  for (let i = 0; i < Q.length - 1; i++) for (let k = 0; k < 2; k++) S.push([0, 1, 2, 3].map((e) => cr(q(i - 1)[e], q(i)[e], q(i + 1)[e], q(i + 2)[e], k / 2)));
  S.push(Q[Q.length - 1].slice());
  const T = (i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  const N = (i) => { const t = T(i); return [-t[1], t[0]]; }; // dorsal side
  const P = [];
  // idle motion: turn about piv by amp * sin(2*pi*f*phase + ph); the bias cancels the offset at phase 0, so frame 0 is the still pose
  const sw = (piv, ax, amp, ph, e) => Object.assign({ piv, ax, amp, ph, bias: -amp * Math.sin(ph) }, e || {});
  const seg = (i) => (i >= 17 ? 'tail3' : i >= 14 ? 'tail2' : i >= 10 ? 'tail' : i < 2 ? 'head' : i < 6 ? 'b1' : 'b2'); // moving group of spine sample i
  for (let i = 0; i < S.length - 1; i++) P.push({ g: seg(i), a: S[i].slice(0, 3), b: S[i + 1].slice(0, 3), ra: S[i][3], rb: S[i + 1][3], col: MAIN, k: 2.5 });
  // ---- smooth ribbon fins: long flat ellipsoids laid along the dorsal (+1) / ventral (-1) edge ----
  const ribbon = (i0, i1, hf, side, col) => {
    for (let i = i0; i <= i1; i++) {
      const s = (i - i0) / Math.max(1, i1 - i0), h = hf(s), p = S[i], t = T(i), n = N(i), o = side * (p[3] * 0.6 + h * 0.5);
      P.push({ g: seg(i), c: [p[0] + n[0] * o, p[1] + n[1] * o, p[2]], r: [4.8, h * 0.5 + p[3] * 0.4, 0.9], rot: [0, 0, Math.atan2(t[1], t[0])], col, k: 0.5 });
    }
  };
  // long flat ellipsoids, each spanning several samples, so the fin edge runs in a few broad smooth waves
  const wave = (i0, i1, st, hf, side, col) => {
    for (let i = i0; i <= i1; i += st) {
      const s = (i - i0) / Math.max(1, i1 - i0), h = hf(s), p = S[i], t = T(i), n = N(i), o = side * (p[3] * 0.6 + h * 0.5);
      const A = S[Math.max(0, i - st)], B = S[Math.min(S.length - 1, i + st)], L = Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.42;
      P.push({ g: seg(i), c: [p[0] + n[0] * o, p[1] + n[1] * o, p[2]], r: [L, h * 0.5 + p[3] * 0.4, 0.9], rot: [0, 0, Math.atan2(t[1], t[0])], col, k: 0.5 });
    }
  };
  // the elver's long undulating belly fin (its signature; it swims and sparks with it), a small dorsal fin near the tail
  wave(4, 19, 3, (s) => (2.4 + 4.4 * Math.sin(Math.PI * Math.min(1, 0.12 + s * 1.05))) * (s * 5 % 2 < 1 ? 1 : 0.82), -1, FIN);
  ribbon(13, 19, (s) => 1.2 + 2.4 * Math.sin(Math.PI * Math.min(1, 0.2 + s * 0.9)), 1, FIN);
  // leaf-shaped tail fin with a yellow spark
  { const p = S[S.length - 1], t = T(S.length - 1); P.push({ g: 'tail3', c: [p[0] + t[0] * 5, p[1] + t[1] * 5, p[2]], r: [9.5, 5, 0.9], rot: [0, 0, Math.atan2(t[1], t[0])], col: FIN, k: 0.6 });
    P.push({ g: 'tail3', paint: 1, c: [p[0] + t[0] * 10.5, p[1] + t[1] * 10.5, p[2]], r: [4.5, 6.5, 3], rot: [0, 0, Math.atan2(t[1], t[0])], col: VOLT }); }
  // ---- head: big for the body, tilted up a little, wedge snout, lower jaw ----
  P.push(
    { g: 'head', c: [-22, 44, 0], r: [11.5, 9.8, 9.2], rot: [0, 0, -0.1], col: MAIN, k: 4 },
    { g: 'head', c: [-13, 41.5, 0], r: [7, 7.4, 7.4], col: MAIN, k: 4 },
    { g: 'head', a: [-29, 44.6, 0], b: [-38, 46.2, 0], ra: 6, rb: 3.4, col: MAIN, k: 3 },
    { g: 'maw', c: [-29.5, 42.5, 0], r: [6, 3.2, 3.8], col: '#7a1230', k: 0.3 }, // mouth lining, hidden inside the closed head
    { g: 'jaw', a: [-25, 39.6, 0], b: [-36.5, 41.4, 0], ra: 4.2, rb: 2.2, col: MAIN, k: 2 },
    // tube nostrils on the snout tip (sparking yellow)
    { g: 'head', a: [-37.4, 47.4, 1.9], b: [-40.4, 50.2, 2.6], ra: 1, rb: 0.75, col: MAIN, k: 0.8, m: 1 },
    // round alert eyes
    { g: 'head', c: [-26.5, 47, 7], r: [4, 4.3, 2.7], rot: [0, 0, -0.1], col: '#ffffff', k: 0.6, m: 1 },
    // small pectoral fins standing up behind the cheeks, swept back
    blade([-11, 42, 7], [4, 42.5, 10.5], 3.6, 0.9, FIN, { g: 'fin', m: 1, k: 0.6 }),
  );
  // ---- paint: cream belly (near side), iris, pupil, mouth line, nostril, lightning bolt on the flank ----
  for (let i = 0; i < S.length - 2; i += 2) {
    const p = S[i], t = T(i), n = N(i);
    P.push({ g: seg(i), paint: 1, c: [p[0] - n[0] * p[3] * 0.82, p[1] - n[1] * p[3] * 0.82, p[2] + p[3] * 0.9], r: [p[3] * 2, p[3] * 0.4, p[3] * 0.62], rot: [0, 0, Math.atan2(t[1], t[0])], col: BELLY });
  }
  P.push(
    { g: 'jaw', paint: 1, c: [-30, 39.6, 0], r: [8.5, 2.6, 6.5], rot: [0, 0, 0.17], col: BELLY },
    { g: 'head', paint: 1, c: [-27.5, 47, 9.4], r: [2.7, 3.1, 1.6], col: VOLT, m: 1 },
    { g: 'head', paint: 1, c: [-28, 47, 9.9], r: [1, 2.3, 1.2], col: INK, m: 1 },
    stripe([-38.8, 44.4], [-25, 42.8], 0.45, 0, 9, INK, { g: 'head' }),
    { g: 'head', paint: 1, c: [-40.6, 50.4, 2.7], r: [1.1, 1.1, 1.1], col: VOLT, m: 1 },
  );
  // one bold lightning bolt on each flank: three strokes, Z-shaped, along the body behind the head
  { const o = (i, f) => { const p = S[i], n = N(i); return [p[0] + n[0] * f * p[3], p[1] + n[1] * f * p[3]]; };
    const B = [o(2, 0.75), o(5, 0.05), o(5, 0.5), o(9, -0.35)];
    for (let j = 0; j < 3; j++) P.push(stripe(B[j], B[j + 1], 2.1 - j * 0.3, 0, 10, FIN_D, { g: j > 1 ? 'b2' : 'b1' })); }
  const Z = (piv, amp, up, d) => ({ piv: piv.slice(0, 3), ax: 'z', amp, up, d: d || 0 }); // clip group: turn in the side view (+ = head down / tail up)
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 62, cx: 6,
    anim: {
      head: sw(S[2].slice(0, 3), 'z', 0.09, 0), fin: sw([-11, 42, 7], 'z', 0.3, 0, { f: 2 }),
      tail: sw(S[10].slice(0, 3), 'z', 0.16, 0.7), tail2: sw(S[14].slice(0, 3), 'z', 0.19, 0, { up: 'tail' }), tail3: sw(S[17].slice(0, 3), 'z', 0.25, -0.7, { up: 'tail2' }),
      jaw: Z([-23, 41.5, 0], 0, 'head'), maw: Z([-23, 41.5, 0], 0, 'head'), // closed in the idle loop, ride on the head
    },
    // strike: the wave snaps straight and the elver darts forward like a thrown spear, biting
    atk: {
      dart: Z([10, -150, 0], 0.12), b2: Z(S[10], -0.45, 'dart'), b1: Z(S[6], 0.9, 'b2', 0.04), head: Z(S[2], -0.4, 'b1', 0.07), jaw: Z([-23, 41.5, 0], 0.8, 'head', 0.05), maw: Z([-23, 41.5, 0], 0.4, 'head', 0.05), fin: Z([-11, 42, 7], -0.5, 'b1', 0.1),
      tail: Z(S[10], -0.55, 'dart', 0.04), tail2: Z(S[14], 0.7, 'tail', 0.11), tail3: Z(S[17], 0.3, 'tail2', 0.19),
    },
    // cast: curls up into a C, head thrown up squeaking, the yellow tail spark raised overhead and aimed forward
    cast: {
      b2: Z(S[10], -0.1), b1: Z(S[6], -0.3, 'b2', 0.04), head: Z(S[2], -0.3, 'b1', 0.07), jaw: Z([-23, 41.5, 0], 0.65, 'head'), maw: Z([-23, 41.5, 0], 0.32, 'head'), fin: Z([-11, 42, 7], 0.8, 'b1', 0.09),
      tail: Z(S[10], 0.8, undefined, 0.03), tail2: Z(S[14], 1.0, 'tail', 0.09), tail3: Z(S[17], 0.73, 'tail2', 0.16),
    }, parts: P };
})();
