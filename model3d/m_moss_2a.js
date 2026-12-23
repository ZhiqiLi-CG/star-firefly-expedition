// moss_2a 孢孢 — line concept: a limbless spore-serpent whose mushroom grows with it (sprout-worm → coiled snake with
// a parasol cap → rearing serpent whose hood is a huge cap, moss_2c). Stage a: a plump violet sprout-worm gliding in an
// S-curve with its front raised, ringed body, round blunt head with round eyes, a button mushroom sprouting from its
// crown (teal spots), a row of glowing teal dots along each flank and a tiny spore bud on the tail tip.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#6a38b2', DARK = '#45207c', BELLY = '#ecdcff', CAP = '#5a2a9c', GILL = '#dcc6f7', GLOW = '#5ff0cc', GOLD = '#ffd04a', INK = '#10183a';
  const L = [[44, 15, -7], [40, 6.5, -12], [28, 5.6, -15], [16, 6.8, -10], [6, 7.6, 0], [-4, 8, 8], [-14, 8.2, 8], [-21, 10, 3], [-25, 17, 0], [-27, 25, 0]];
  const R = [1.7, 3.2, 4.8, 6.4, 7.6, 8.4, 8.8, 8.6, 8, 7.4];
  const body = [], rings = [], dots = [];
  for (let i = 0; i < L.length - 1; i++) body.push({ a: L[i], b: L[i + 1], ra: R[i], rb: R[i + 1], col: MAIN, k: 2.5 });
  // dark segment rings across the body (thin slabs perpendicular to the body) and teal dots on both upper flanks
  for (let i = 2; i < L.length - 2; i++) {
    const p = L[i], q = L[i + 1], tx = q[0] - p[0], ty = q[1] - p[1], tz = q[2] - p[2], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], r = (R[i] + R[i + 1]) / 2;
    rings.push({ paint: 1, c: m, r: [0.8, r + 1.5, r + 1.5], rot: [0, Math.atan2(-tz, tx), Math.atan2(ty, Math.hypot(tx, tz))], col: DARK });
    dots.push({ paint: 1, c: [p[0], p[1] + R[i] * 0.62, p[2] + R[i] * 0.78], r: [2.3, 2.3, 2.3], col: GLOW });
    dots.push({ paint: 1, c: [p[0], p[1] + R[i] * 0.62, p[2] - R[i] * 0.78], r: [2.3, 2.3, 2.3], col: GLOW });
  }
  globalThis.MODEL = { yaw: 0.62, pitch: 0.16, span: 66, cy: 58, cx: 2, parts: [
    ...body,
    // tail-tip spore bud
    { c: [44.6, 17.6, -7], r: [1.4, 2.2, 1.4], col: GLOW, k: 1 },
    { c: [44.8, 20, -7], r: [3.2, 1.6, 3.2], col: CAP, k: 0.8 },
    // round blunt head with a pale muzzle
    { c: [-32, 31, 0], r: [9, 8.4, 9], col: MAIN, k: 4 },
    { c: [-39.5, 28.5, 0], r: [4.6, 4.6, 6.4], col: MAIN, k: 3 },
    // round, alert near eye (far eye is a flush decal so it does not poke out of the round head)
    { c: [-36.5, 34, 5.8], r: [3.5, 3.6, 2.5], col: '#ffffff', k: 0.6, gloss: 1 },
    // button mushroom sprouting from the crown: short pale stalk, gills, violet cap
    { a: [-31, 37, 0], b: [-30, 42.5, 0], ra: 2.8, rb: 2.4, col: GILL, k: 1.2 },
    { c: [-30, 43.2, 0], r: [9.4, 1.4, 9], col: GILL, k: 0.8 },
    { c: [-30, 45.8, 0], r: [10.2, 6.4, 9.8], col: CAP, k: 1 },
    // paint: segment rings, flank dots, pale underside, chin, eyes, mouth, cap spots
    ...rings, ...dots,
    { paint: 1, c: [4, 0.8, 0], r: [46, 2.6, 24], col: BELLY },
    { paint: 1, a: [-27, 8, 0], b: [-37, 24, 0], ra: 4, rb: 4.4, col: BELLY },
    { paint: 1, c: [-36.5, 34, -6.6], r: [3.5, 3.6, 2.5], col: '#ffffff' },
    { paint: 1, c: [-37.6, 34, 7.8], r: [2.3, 2.6, 1.6], col: GOLD, m: 1 },
    { paint: 1, c: [-38, 34, 8.3], r: [1.2, 1.5, 1.1], col: INK, m: 1 },
    { paint: 1, a: [-43.5, 27, 2.4], b: [-37.5, 26.4, 6.2], ra: 0.5, rb: 0.5, col: INK, m: 1 },
    { paint: 1, c: [-37, 48, 6.5], r: [2.8, 2.4, 2.8], col: GLOW },
    { paint: 1, c: [-25, 49.5, 6], r: [2.6, 2.2, 2.6], col: GLOW },
    { paint: 1, c: [-31, 52, -2], r: [2.4, 2, 2.4], col: GLOW },
  ] };
})();
