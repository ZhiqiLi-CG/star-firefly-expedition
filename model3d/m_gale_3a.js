// 雾缕蛇 — young mint sky-serpent that hovers upright like a question mark: wedge head with big swept fin ears, clear amber eyes,
// a pale belly line, and a tail that thins into a long curl of white mist. Small (≈ 62 units); shares span/cy with gale_3b.
// Units: forward -x, y up (ground 0), z to the viewer; m:1 mirrors in z.
(function () {
  const MAIN = '#7ee6c4', DARK = '#3cb99a', BELLY = '#f4fffb', GLOW = '#ff8f7e', IRIS = '#ffc64f', MIST = '#f6fffc', INK = '#10183a';
  // idle motion: a*sin(2*pi*f*phase + ph), offset so that phase 0 is exactly the still pose
  const wave = (piv, ax, amp, ph, o) => Object.assign({ piv, ax, amp, ph, bias: -amp * Math.sin(ph) }, o || {});
  // spine from tail tip to neck: [x, y, z, radius], smoothed into a chain of short capsules
  const Q = [[22, 25, 0, 0.5], [25, 29.5, 0, 1], [31, 27, -1, 1.4], [31, 19, -2, 1.8], [24, 13, -3, 2.1], [16, 10.5, -3, 2.3], [9, 8, -1, 2.6], [2, 10, 1, 3.2], [1, 18, 2, 4], [8, 26, 1, 4.8], [13, 35, -1, 5.2], [10, 44, 0, 5], [3, 50, 0, 4.6], [-5, 53, 0, 4.4]];
  const P = [], cr = (a, b, c, d, t) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  const pts = [];
  for (let i = 0; i < Q.length - 1; i++) for (let k = 0; k < 3; k++) { const q = (j) => Q[Math.max(0, Math.min(Q.length - 1, j))]; pts.push([0, 1, 2, 3].map((e) => cr(q(i - 1)[e], q(i)[e], q(i + 1)[e], q(i + 2)[e], k / 3))); }
  pts.push(Q[Q.length - 1]);
  for (let i = 0; i < pts.length - 1; i++) P.push({ g: i < 6 ? 'tail3' : i < 12 ? 'tail2' : i < 18 ? 'tail1' : i < 27 ? undefined : i < 33 ? 'body' : 'neck', a: pts[i].slice(0, 3), b: pts[i + 1].slice(0, 3), ra: pts[i][3], rb: pts[i + 1][3], col: i < 11 ? MIST : MAIN, k: 2.5 });
  P.push(
    // head: skull, wedge snout, lower jaw (big relative to the body: stage a)
    { g: 'head', c: [-12, 57, 0], r: [9.5, 6.8, 7.2], rot: [0, 0, -0.12], col: MAIN, k: 4 },
    { g: 'head', c: [-5, 58, 0], r: [6, 5.6, 6], col: MAIN, k: 4 },
    { g: 'head', a: [-16, 56, 0], b: [-26, 53.8, 0], ra: 5, rb: 3.1, col: MAIN, k: 3 },
    { g: 'jaw', a: [-12, 52.6, 0], b: [-23, 51.4, 0], ra: 3.4, rb: 2.2, col: MAIN, k: 2 },
    // big swept fin ears
    { g: 'ear', c: [5, 63, 5], r: [14, 3.4, 1.1], rot: [0, -0.36, 0.2], col: GLOW, k: 1.4, m: 1 },
    { g: 'ear', c: [3, 58.6, 5.6], r: [9, 2.2, 1], rot: [0, -0.45, -0.06], col: GLOW, k: 1.2, m: 1 },
    // eyes: round-alert cyan eyeball, light brow
    { g: 'head', c: [-16.5, 58.6, 5.2], r: [3.9, 3.2, 2.4], col: IRIS, k: 0.6, m: 1 },
    { g: 'head', a: [-21, 61.2, 5.2], b: [-12, 62.2, 6], ra: 1.1, rb: 1.4, col: MAIN, k: 1.2, m: 1 },
    // one small back sail
    { g: 'body', c: [17, 36, -1], r: [7, 2.6, 1.1], rot: [0, 0, 0.9], col: GLOW, k: 1.2 },
    // paint: jaw + belly line, pupils, highlights, nostrils, a coral mark down the back of the head
    { g: 'jaw', paint: 1, a: [-12, 51, 0], b: [-24, 50.2, 0], ra: 4, rb: 2.8, col: BELLY },
    { g: 'jaw', paint: 1, a: [-13, 55, 0], b: [-21.5, 53.2, 0], ra: 1.8, rb: 1.2, col: '#c8443e' }, // mouth lining: hidden inside the closed jaws
    { g: 'neck', paint: 1, a: [-3, 50, 0], b: [5, 44, 0], ra: 4.2, rb: 4.6, col: BELLY },
    { g: 'body', paint: 1, a: [5, 44, 0], b: [8, 34, 0], ra: 4.6, rb: 4.6, col: BELLY },
    { g: 'body', paint: 1, a: [8, 34, 0], b: [3, 24, 0], ra: 4.6, rb: 4, col: BELLY },
    { g: 'head', paint: 1, c: [-17.1, 58.5, 7.4], r: [0.9, 2.4, 1.4], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-18.1, 59.8, 7.3], r: [0.7, 0.6, 1], col: '#ffffff', m: 1 },
    { g: 'head', paint: 1, c: [-25, 55.2, 2.3], r: [0.9, 0.7, 1], col: INK, m: 1 },
    { g: 'head', paint: 1, a: [-8, 64, 0], b: [3, 60, 0], ra: 1.6, rb: 1.2, col: GLOW },
  );
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 64, cy: 60, cx: 6, parts: P,
    // a wave runs through the body: neck and head sway against each other, the tail curls and uncurls towards the tip
    anim: { body: wave(pts[27], 'z', 0.08, 0), neck: wave(pts[33], 'z', 0.08, -0.8, { up: 'body' }), head: wave([-5, 53, 0], 'z', -0.1, -0.4, { up: 'neck' }), jaw: { piv: [-11, 54, 0], ax: 'z', amp: 0, up: 'head' },
      ear: wave([-6, 60, 4], 'z', 0.15, -0.9, { up: 'head' }),
      tail1: wave(pts[18], 'z', 0.1, 0), tail2: wave(pts[12], 'z', -0.24, -0.6, { up: 'tail1' }), tail3: wave(pts[6], 'z', -0.3, -1.2, { up: 'tail2' }) },
    // strike: coils back, then darts forward with open jaws; the tail straightens behind it
    atk: { body: { piv: pts[27], ax: 'z', amp: 0.45 }, neck: { piv: pts[33], ax: 'z', amp: 0.3, up: 'body', d: 0.03 }, head: { piv: [-5, 53, 0], ax: 'z', amp: -0.55, up: 'neck', d: 0.06 },
      jaw: { piv: [-11, 54, 0], ax: 'z', amp: 0.6, up: 'head', d: 0.05 }, ear: { piv: [-6, 60, 4], ax: 'z', amp: 0.3, d: 0.13, up: 'head' },
      tail1: { piv: pts[18], ax: 'z', amp: -0.2, d: 0.05 }, tail2: { piv: pts[12], ax: 'z', amp: -0.5, d: 0.11, up: 'tail1' }, tail3: { piv: pts[6], ax: 'z', amp: -0.7, d: 0.18, up: 'tail2' } },
    // cast: rises tall, head thrown up with jaws wide, fin ears flared out like a collar, mist tail lifted
    cast: { body: { piv: pts[27], ax: 'z', amp: -0.12 }, neck: { piv: pts[33], ax: 'z', amp: -0.35, up: 'body', d: 0.04 }, head: { piv: [-5, 53, 0], ax: 'z', amp: -0.35, up: 'neck', d: 0.07 },
      jaw: { piv: [-11, 54, 0], ax: 'z', amp: 0.65, up: 'head', d: 0.06 }, ear: { piv: [-6, 60, 4], ax: 'y', amp: -0.7, up: 'head', d: 0.15 },
      tail1: { piv: pts[18], ax: 'z', amp: 0.2, d: 0.05 }, tail2: { piv: pts[12], ax: 'z', amp: 0.35, d: 0.11, up: 'tail1' }, tail3: { piv: pts[6], ax: 'z', amp: 0.4, d: 0.18, up: 'tail2' } } };
})();
