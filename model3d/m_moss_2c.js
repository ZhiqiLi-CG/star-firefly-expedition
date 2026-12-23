// moss_2c 幻伞王 — final form of the limbless mushroom-serpent line: a rearing serpent king (~120 units) whose hood
// is a huge mushroom cap. The cap spreads from its neck like a cobra's hood, rising behind the head, its pale gill
// face turned forward with a ring of glowing spore spots. Violet scales, pale belly scales up the throat, gold slit
// eyes under heavy brows, forked tongue, a row of glowing spore spots along the coils and a glowing
// spore bud on the tail tip. No limbs.
// Units: forward is -x, y up (ground at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#6a38b2', DARK = '#45207c', BELLY = '#ecdcff', CAP = '#55279a', GILL = '#dcc6f7', GLOW = '#5ff0cc', GOLD = '#ffd04a', INK = '#10183a';
  // body centreline: tail tip → lower ground coil → upper coil → slender rising neck → head
  const L = [[60, 24, 12], [54, 10, -12], [12, 9.5, -27], [-18, 9.5, -21], [-34, 9.5, -2], [-24, 9.5, 18], [6, 9.5, 24], [32, 9.5, 16], [42, 12, 0],
    [30, 26, -12], [4, 28, -14], [-12, 28, -4], [-16, 36, 6], [-14, 54, 4], [-18, 70, 2], [-26, 84, 0], [-34, 91, 0]];
  const R = [2.6, 5.4, 8, 9, 9.6, 10, 10.4, 10.4, 10, 9.6, 9.4, 9.2, 8.6, 7.6, 7, 6.8, 6.6];
  const body = [], belly = [];
  for (let i = 0; i < L.length - 1; i++) body.push({ a: L[i], b: L[i + 1], ra: R[i], rb: R[i + 1], col: MAIN, k: i > 11 ? 4 : 2 });
  // pale belly scales up the front of the neck (paint strips shifted forward of the centreline)
  for (let i = 12; i < L.length - 1; i++) belly.push({ paint: 1, a: [L[i][0] - R[i] * 0.85, L[i][1], L[i][2]], b: [L[i + 1][0] - R[i + 1] * 0.85, L[i + 1][1], L[i + 1][2]], ra: R[i] * 0.55, rb: R[i + 1] * 0.55, col: BELLY });
  // the hood-cap sits on the neck just below the head: thin axis along n (back and slightly up), gill face forward
  // (turned a little about y so the gill face opens towards the viewer)
  const H = [-12, 78, -2], ang = 0.3, ay = 0.42, ca = Math.cos(ang), sa = Math.sin(ang), cy = Math.cos(ay), sy = Math.sin(ay);
  const n = [cy * ca, cy * sa, -sy], up = [-sa, ca, 0], side = [sy * ca, sy * sa, cy];
  const on = (d, u, w) => [0, 1, 2].map((i) => H[i] + n[i] * d + up[i] * u + side[i] * w);
  // radial gill lines on the face
  const gills = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.3; gills.push({ paint: 1, a: on(-3.4, 0, 0), b: on(-3.4, 27 * Math.cos(a), 27 * Math.sin(a)), ra: 0.6, rb: 0.9, col: '#ad8fdc' }); }
  globalThis.MODEL = { yaw: 0.62, pitch: 0.16, span: 66, cy: 58, cx: 2, parts: [
    ...body,
    // hood: domed violet cap behind, pale gill face in front
    { c: on(3.5, 0, 0), r: [6.5, 33, 32], rot: [0, ay, ang], col: CAP, k: 1.2 },
    { c: on(-1.4, 0, 0), r: [2.6, 29.5, 28.5], rot: [0, ay, ang], col: GILL, k: 0.8 },
    // head: flat wide wedge, snout, eyes, low heavy brows, forked tongue
    { c: [-40, 94, 0], r: [12.5, 7, 9.2], rot: [0, 0, -0.12], col: MAIN, k: 4 },
    { c: [-52, 91.6, 0], r: [10.5, 4.8, 6.8], rot: [0, 0, -0.12], col: MAIN, k: 3 },
    { c: [-46.5, 96.4, 6.4], r: [4.2, 2.9, 2.6], col: '#ffffff', k: 0.6, m: 1 },
    { a: [-53, 97.8, 6.8], b: [-39, 100, 7.6], ra: 1, rb: 1.7, col: DARK, k: 0.6, m: 1 },
    { c: [61, 26, 12.4], r: [3.2, 3.2, 3.2], col: GLOW, k: 1 },
    { a: [-62, 89, 0], b: [-70, 88.4, 0], ra: 0.7, rb: 0.5, col: '#ff5f8a', k: 0.4 },
    { a: [-70, 88.4, 0], b: [-74.5, 89.4, 1.7], ra: 0.5, rb: 0.25, col: '#ff5f8a', k: 0.3, m: 1 },
    // paint: gill lines, a ring of glowing spore spots on the hood face, belly scales, jaw, iris, pupil, nostrils, mouth, coil spots
    ...gills,
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const a = (i / 9) * Math.PI * 2 + 0.5; return { paint: 1, c: on(-3.2, 22 * Math.cos(a), 21 * Math.sin(a)), r: [3.4, 3, 3], col: GLOW }; }),
    ...belly,
    { paint: 1, c: [4, 2.4, 0], r: [50, 4, 36], col: BELLY },
    { paint: 1, c: [-51, 88.6, 0], r: [12, 2.4, 6.4], rot: [0, 0, -0.12], col: BELLY },
    { paint: 1, c: [-47.6, 96.4, 8.6], r: [2.5, 2.5, 1.8], col: GOLD, m: 1 },
    { paint: 1, c: [-47.9, 96.4, 9.3], r: [0.75, 2.1, 1.4], col: INK, m: 1 },
    { paint: 1, c: [-62.6, 92.4, 2.2], r: [1, 0.8, 1], col: INK, m: 1 },
    { paint: 1, a: [-61, 89.3, 3.2], b: [-43, 90.6, 8.2], ra: 0.5, rb: 0.5, col: INK, m: 1 },
    ...[[-30, 13, 26], [-11, 13, 30.5], [8, 13, 33], [24, 13, 29.4], [43, 14, 14]].map((c) => ({ paint: 1, c, r: [2.6, 2.6, 2.6], col: GLOW })),
  ] };
})();
