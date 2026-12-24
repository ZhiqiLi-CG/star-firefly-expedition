// bolt_2b 雷羽鹰 (to be renamed) — storm eel, stage b: the elver grown long and lean, forebody raised high for a strike,
// body thrown into a deep curve. New: a crown of long swept fin rays with yellow-lit points streaming back from the head
// (the seed of bolt_2c's lightning mane), and the elver's belly fin grown into a broad undulating frill;
// narrower, confident eyes and fangs over the lip. Same amber / violet palette and violet flank bolt as bolt_2a.
// Units: forward is -x, y up, z towards the viewer. m:1 = mirrored in z. Limbless; floats above the ground.
(function () {
  const MAIN = '#ee9e1a', DARK = '#b0600e', BELLY = '#fff0cc', FIN = '#5234c2', FIN_D = '#3a2492', VOLT = '#ffe03a', INK = '#10183a', FANG = '#fff8e8';
  const dir = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); return { L, az: Math.atan2(dy, dx), ay: -Math.asin(dz / L) }; };
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const X = (o, e) => Object.assign(o, e || {});
  const blade = (a, b, w, th, col, e) => { const d = dir(a, b); return X({ c: mid(a, b), r: [d.L / 2, w, th], rot: [0, d.ay, d.az], col, k: 0.8 }, e); };
  const stripe = (a, b, w, zc, zr, col, e) => { const dx = b[0] - a[0], dy = b[1] - a[1]; return X({ paint: 1, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, zc], r: [Math.hypot(dx, dy) / 2 + w * 0.5, w, zr], rot: [0, 0, Math.atan2(dy, dx)], col }, e); };
  // ---- spine: control points [x, y, z, radius] from neck to tail tip, Catmull-Rom smoothed ----
  const Q = [[-22, 80, 0, 6.8], [-15, 75, 0.5, 7.4], [-11, 66, 1, 7.8], [-11, 55, 2, 8], [-13, 44, 3, 7.8], [-9, 33, 3, 7.2], [0, 26, 2.5, 6.4], [11, 25, 1.5, 5.6], [22, 29, 0, 4.8], [31, 35, -1.5, 4], [40, 37, -2.5, 3.2], [49, 34, -3, 2.4], [57, 30, -2.5, 1.6], [63, 29, -2, 1]];
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  const S = [], q = (j) => Q[Math.max(0, Math.min(Q.length - 1, j))];
  for (let i = 0; i < Q.length - 1; i++) for (let k = 0, sub = i < 8 ? 2 : 1; k < sub; k++) S.push([0, 1, 2, 3].map((e) => cr(q(i - 1)[e], q(i)[e], q(i + 1)[e], q(i + 2)[e], k / (i < 8 ? 2 : 1))));
  S.push(Q[Q.length - 1].slice());
  const T = (i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  const N = (i) => { const t = T(i); return [-t[1], t[0]]; }; // dorsal side
  const P = [];
  // idle motion: turn about piv by amp * sin(2*pi*f*phase + ph); the bias cancels the offset at phase 0, so frame 0 is the still pose
  const sw = (piv, ax, amp, ph, e) => Object.assign({ piv, ax, amp, ph, bias: -amp * Math.sin(ph) }, e || {});
  const seg = (i) => (i >= 19 ? 'tail3' : i >= 17 ? 'tail2' : i >= 14 ? 'tail' : i < 2 ? 'head' : i < 6 ? 'b1' : i < 12 ? 'b2' : undefined); // moving group of spine sample i
  for (let i = 0; i < S.length - 1; i++) P.push({ g: seg(i), a: S[i].slice(0, 3), b: S[i + 1].slice(0, 3), ra: S[i][3], rb: S[i + 1][3], col: MAIN, k: 2.5 });
  // ---- frilled ribbon fins: flat ellipsoids along the edge, heights alternating for a frilled (wavy) rim ----
  const off = (i, o) => { const p = S[i], n = N(i); return [p[0] + n[0] * o, p[1] + n[1] * o]; };
  const frill = (i0, i1, hf, side, col, wave, st = 1) => {
    for (let i = i0; i <= i1; i += st) {
      const s = (i - i0) / Math.max(1, i1 - i0), h = hf(s) * (wave && ((i - i0) / st) % 2 ? 0.8 : 1), p = S[i], t = T(i), c = off(i, side * (p[3] * 0.6 + h * 0.5));
      P.push({ g: seg(i), c: [c[0], c[1], p[2]], r: [i > 14 ? 6.8 : 5.2, h * 0.5 + p[3] * 0.4, 0.9], rot: [0, 0, Math.atan2(t[1], t[0])], col, k: 0.5 });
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
  // broad frilled belly fin, undulating, from the bottom bend to the tail; low dorsal ribbon on the tail
  wave(11, 21, 2, (s) => (4 + 7.5 * Math.sin(Math.PI * Math.min(1, 0.1 + s * 1.0))) * (Math.round(s * 6) % 2 ? 0.78 : 1), -1, FIN);
  frill(15, 20, (s) => 2 + 3 * Math.sin(Math.PI * s), 1, FIN, false);
  // pointed tail fin with a yellow spark
  { const p = S[S.length - 1], t = T(S.length - 1); P.push({ g: 'tail3', c: [p[0] + t[0] * 6, p[1] + t[1] * 6, p[2]], r: [10, 5, 0.9], rot: [0, 0, Math.atan2(t[1], t[0])], col: FIN, k: 1 });
    P.push({ g: 'tail3', paint: 1, c: [p[0] + t[0] * 13, p[1] + t[1] * 13, p[2]], r: [5, 5.5, 3], rot: [0, 0, Math.atan2(t[1], t[0])], col: VOLT }); }
  // ---- head: long and narrow, swept crest, fangs over the lip ----
  P.push(
    { g: 'head', c: [-29, 82, 0], r: [10.5, 7.6, 7], rot: [0, 0, 0.1], col: MAIN, k: 4 },
    { g: 'head', a: [-36, 81.2, 0], b: [-49, 77.6, 0], ra: 5.6, rb: 2.7, col: MAIN, k: 3 },
    { g: 'maw', c: [-37, 78.3, 0], r: [6.5, 2.6, 3.4], rot: [0, 0, 0.2], col: '#7a1230', k: 0.3 }, // mouth lining, hidden inside the closed head
    { g: 'jaw', a: [-31, 76.8, 0], b: [-46, 74.4, 0], ra: 4, rb: 1.7, col: MAIN, k: 2 },
    // crown of long swept fin rays streaming back from the head, joined by a membrane at the base
    { g: 'crest', c: [-19, 88, 0], r: [9, 6, 0.9], rot: [0, 0, 0.5], col: FIN, k: 0.8 },
    { g: 'crest', a: [-28, 87, 0], b: [-6, 108, 0], ra: 2.2, rb: 0.3, col: FIN, k: 0.8 },
    { g: 'crest', a: [-24, 86, 0], b: [3, 100, 0], ra: 2.1, rb: 0.3, col: FIN, k: 0.8 },
    { g: 'crest', a: [-20, 84, 0], b: [8, 89, 0], ra: 2, rb: 0.3, col: FIN, k: 0.8 },
    { g: 'crest', paint: 1, c: [-7.5, 106.6, 0], r: [4.2, 4.2, 2.6], col: VOLT },
    { g: 'crest', paint: 1, c: [1.3, 99.1, 0], r: [4.2, 4.2, 2.6], col: VOLT },
    { g: 'crest', paint: 1, c: [6.1, 88.7, 0], r: [4.2, 4.2, 2.6], col: VOLT },
    { g: 'head', a: [-44.5, 76.6, 2.3], b: [-45, 73, 2.7], ra: 0.95, rb: 0.2, col: FANG, k: 0.4, m: 1 },
    // tube nostrils, longer now, sparking yellow
    { g: 'head', a: [-47.6, 79.4, 1.8], b: [-52.2, 84.4, 2.7], ra: 1.1, rb: 0.7, col: MAIN, k: 0.8, m: 1 },
    // narrow confident eyes with a heavy lid
    { g: 'head', c: [-33, 84, 5.2], r: [3.8, 2.8, 2.4], rot: [0, 0, -0.2], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', c: [-32.6, 86.4, 5.3], r: [4.8, 1.5, 2.6], rot: [0, 0, -0.2], col: MAIN, k: 0.5, m: 1 },
    // pectoral fins standing up behind the cheeks, swept back
    blade([-18, 72.5, 6.8], [0, 73.5, 11], 3.4, 0.9, FIN, { g: 'fin', m: 1, k: 0.6 }),
  );
  // ---- paint: cream belly, iris, pupil, mouth line, nostril, flank zigzag ----
  for (let i = 0; i < S.length - 2; i += 3) {
    const p = S[i], t = T(i), n = N(i);
    P.push({ g: seg(i), paint: 1, c: [p[0] - n[0] * p[3] * 0.82, p[1] - n[1] * p[3] * 0.82, p[2] + p[3] * 0.9], r: [p[3] * 2.4, p[3] * 0.4, p[3] * 0.62], rot: [0, 0, Math.atan2(t[1], t[0])], col: BELLY });
  }
  P.push(
    { g: 'jaw', paint: 1, c: [-40, 75, 0], r: [9, 2.6, 6], rot: [0, 0, 0.2], col: BELLY },
    { g: 'head', paint: 1, c: [-33.8, 83.8, 7.1], r: [2.2, 2.3, 1.6], col: VOLT, m: 1 },
    { g: 'head', paint: 1, c: [-34.3, 83.8, 7.8], r: [0.8, 1.8, 1.2], col: INK, m: 1 },
    stripe([-49.5, 76.4], [-33, 78.4], 0.45, 0, 9, INK, { g: 'head' }),
    { g: 'head', paint: 1, c: [-52.4, 84.6, 2.7], r: [1.3, 1.3, 1.2], col: VOLT, m: 1 },
  );
  // one bold lightning bolt on each flank of the raised body (the elver's mark, grown)
  { const o = (i, f) => { const p = S[i], n = N(i); return [p[0] + n[0] * f * p[3], p[1] + n[1] * f * p[3]]; };
    const B = [o(3, 0.55), o(7, -0.1), o(7, 0.35), o(11, -0.55)];
    for (let j = 0; j < 3; j++) P.push(stripe(B[j], B[j + 1], 1.9 - j * 0.25, 0, 11, FIN_D, { g: j ? 'b2' : 'b1' })); }
  const Z = (piv, amp, up, d) => ({ piv: piv.slice(0, 3), ax: 'z', amp, up, d: d || 0 }); // clip group: turn in the side view (+ = head down / tail up)
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 62, cx: 4,
    anim: {
      head: sw(S[2].slice(0, 3), 'z', 0.08, 0), crest: sw([-24, 84, 0], 'z', 0.16, -0.5, { up: 'head' }), fin: sw([-18, 72.5, 6.8], 'z', 0.3, 0, { f: 2 }),
      tail: sw(S[14].slice(0, 3), 'z', 0.17, 0.7), tail2: sw(S[17].slice(0, 3), 'z', 0.24, 0, { up: 'tail' }), tail3: sw(S[19].slice(0, 3), 'z', 0.3, -0.7, { up: 'tail2' }),
      jaw: Z([-30, 78.5, 0], 0, 'head'), maw: Z([-30, 78.5, 0], 0, 'head'), // closed in the idle loop, ride on the head
    },
    // strike: the raised neck whips down and forward, fanged jaws gaping, crest laid flat
    atk: {
      b2: Z(S[12], 0.53), b1: Z(S[6], 0.1, 'b2', 0.04), head: Z(S[2], -0.45, 'b1', 0.06), jaw: Z([-30, 78.5, 0], 0.65, 'head', 0.05), maw: Z([-30, 78.5, 0], 0.32, 'head', 0.05),
      crest: Z([-24, 84, 0], -0.4, 'head', 0.11), fin: Z([-18, 72.5, 6.8], -0.4, 'b1', 0.09),
      tail: Z(S[14], 0.35, undefined, 0.05), tail2: Z(S[17], 0.25, 'tail', 0.11), tail3: Z(S[19], 0.3, 'tail2', 0.18),
    },
    // cast: neck arched back, mouth open to the sky, crest fanned forward, frilled tail curled up overhead with its spark forward
    cast: {
      b2: Z(S[12], 0.12), b1: Z(S[6], -0.25, 'b2', 0.05), head: Z(S[2], -0.4, 'b1', 0.07), jaw: Z([-30, 78.5, 0], 0.7, 'head'), maw: Z([-30, 78.5, 0], 0.35, 'head'),
      crest: Z([-24, 84, 0], 0.82, 'head', 0.13), fin: Z([-18, 72.5, 6.8], 0.8, 'b1', 0.1),
      tail: Z(S[14], 0.65, undefined, 0.04), tail2: Z(S[17], 0.6, 'tail', 0.09), tail3: Z(S[19], 0.7, 'tail2', 0.15),
    }, parts: P };
})();
