// moss_2a 孢孢 — line concept: a limbless spore-serpent whose mushroom grows with it (sprout-worm → coiled snake with
// a parasol cap → rearing serpent whose hood is a huge cap, moss_2c). Stage a: a plump violet sprout-worm gliding in an
// S-curve with its front raised, ringed body, round blunt head with round eyes, a button mushroom sprouting from its
// crown (teal spots), a row of glowing teal dots along each flank and a tiny spore bud on the tail tip.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#6a38b2', DARK = '#45207c', BELLY = '#ecdcff', CAP = '#5a2a9c', GILL = '#dcc6f7', GLOW = '#5ff0cc', GOLD = '#ffd04a', INK = '#10183a', MOUTH = '#c8325e';
  const L = [[44, 15, -7], [40, 6.5, -12], [28, 5.6, -15], [16, 6.8, -10], [6, 7.6, 0], [-4, 8, 8], [-14, 8.2, 8], [-21, 10, 3], [-25, 17, 0], [-27, 25, 0]];
  const R = [1.7, 3.2, 4.8, 6.4, 7.6, 8.4, 8.8, 8.6, 8, 7.4];
  // moving segments: raised neck, and a three-step tail whip lying on the ground
  const G = { 0: 'tail3', 1: 'tail2', 2: 'tail', 7: 'neck', 8: 'neck' };
  const body = [], rings = [], dots = [];
  for (let i = 0; i < L.length - 1; i++) body.push({ g: G[i], a: L[i], b: L[i + 1], ra: R[i], rb: R[i + 1], col: MAIN, k: 2.5 });
  // dark segment rings across the body (thin slabs perpendicular to the body) and teal dots on both upper flanks
  for (let i = 2; i < L.length - 2; i++) {
    const p = L[i], q = L[i + 1], tx = q[0] - p[0], ty = q[1] - p[1], tz = q[2] - p[2], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], r = (R[i] + R[i + 1]) / 2;
    rings.push({ g: G[i], paint: 1, c: m, r: [0.8, r + 1.5, r + 1.5], rot: [0, Math.atan2(-tz, tx), Math.atan2(ty, Math.hypot(tx, tz))], col: DARK });
    dots.push({ g: i === 2 ? 'tail' : G[i], paint: 1, c: [p[0], p[1] + R[i] * 0.62, p[2] + R[i] * 0.78], r: [2.3, 2.3, 2.3], col: GLOW });
    dots.push({ g: i === 2 ? 'tail' : G[i], paint: 1, c: [p[0], p[1] + R[i] * 0.62, p[2] - R[i] * 0.78], r: [2.3, 2.3, 2.3], col: GLOW });
  }
  // idle motion: turn about piv; bias cancels the phase offset, so phase 0 is exactly the still pose
  const sway = (piv, ax, amp, ph, f, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  // one-shot clips: every group follows the strike curve (wind back -0.4, snap to +1, ease back); d = delay
  const hit = (piv, ax, amp, up, d) => ({ piv, ax, amp, d: d || 0, up });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.16, span: 66, cy: 58, cx: 2,
    anim: { neck: sway([-21, 10, 3], 'z', 0.09, 0), head: sway([-27, 25, 0], 'z', 0.1, -0.5, 1, 'neck'), cap: sway([-31, 36, 0], 'x', 0.12, -0.4, 1, 'head'),
      tail: sway(L[3], 'y', 0.16, 0), tail2: sway(L[2], 'y', 0.26, -0.4, 1, 'tail'), tail3: sway(L[1], 'y', 0.4, -0.8, 1, 'tail2'),
      jaw: { piv: [-34, 27.5, 0], ax: 'z', amp: 0, up: 'head' } },
    // atk: button-cap headbutt — neck rocks back, then slams the mushroom forward; the tail kicks up a little
    atk: { neck: hit(L[7], 'z', 0.55), head: hit(L[9], 'z', 0.12, 'neck', 0.05), cap: hit([-31, 36, 0], 'z', 0.55, 'head', 0.12), jaw: hit([-34, 27.5, 0], 'z', 0, 'head'),
      tail: hit(L[3], 'y', -0.3, undefined, 0.06), tail2: hit(L[2], 'y', -0.4, 'tail', 0.12), tail3: hit(L[1], 'y', -0.4, 'tail2', 0.19) },
    // cast: looks up with an open mouth, cap tipped back, tail bud curled up over the back
    cast: { neck: hit(L[7], 'z', -0.22), head: hit(L[9], 'z', -0.4, 'neck', 0.04), cap: hit([-31, 36, 0], 'z', -0.3, 'head', 0.11), jaw: hit([-34, 27.5, 0], 'z', 0.88, 'head', 0.06),
      tail: hit(L[3], 'z', 0.6, undefined, 0.05), tail2: hit(L[2], 'z', 0.65, 'tail', 0.12), tail3: hit(L[1], 'z', 0.65, 'tail2', 0.17) }, parts: [
    ...body,
    // tail-tip spore bud
    { g: 'tail3', c: [44.6, 17.6, -7], r: [1.4, 2.2, 1.4], col: GLOW, k: 1 },
    { g: 'tail3', c: [44.8, 20, -7], r: [3.2, 1.6, 3.2], col: CAP, k: 0.8 },
    // round blunt head with a pale muzzle
    { g: 'head', c: [-32, 31, 0], r: [9, 8.4, 9], col: MAIN, k: 4 },
    { g: 'head', c: [-39.5, 28.5, 0], r: [4.6, 4.6, 6.4], col: MAIN, k: 3 },
    // lower jaw, hidden inside the muzzle until a clip opens it
    { g: 'jaw', c: [-38.4, 27.2, 0], r: [4.2, 2, 4.6], col: MAIN, k: 0.5 },
    // round, alert near eye (far eye is a flush decal so it does not poke out of the round head)
    { g: 'head', c: [-36.5, 34, 5.8], r: [3.5, 3.6, 2.5], col: '#ffffff', k: 0.6, gloss: 1 },
    // button mushroom sprouting from the crown: short pale stalk, gills, violet cap
    { g: 'cap', a: [-31, 37, 0], b: [-30, 42.5, 0], ra: 2.8, rb: 2.4, col: GILL, k: 1.2 },
    { g: 'cap', c: [-30, 43.2, 0], r: [9.4, 1.4, 9], col: GILL, k: 0.8 },
    { g: 'cap', c: [-30, 45.8, 0], r: [10.2, 6.4, 9.8], col: CAP, k: 1 },
    // paint: segment rings, flank dots, pale underside, chin, eyes, mouth, cap spots
    ...rings, ...dots,
    { paint: 1, c: [4, 0.8, 0], r: [46, 2.6, 24], col: BELLY },
    { g: 'neck', paint: 1, a: [-27, 8, 0], b: [-37, 24, 0], ra: 4, rb: 4.4, col: BELLY },
    { g: 'head', paint: 1, c: [-36.5, 34, -6.6], r: [3.5, 3.6, 2.5], col: '#ffffff' },
    { g: 'head', paint: 1, c: [-37.6, 34, 7.8], r: [2.3, 2.6, 1.6], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-38, 34, 8.3], r: [1.2, 1.5, 1.1], col: INK, m: 1 },
    { g: 'head', paint: 1, a: [-43.5, 27, 2.4], b: [-37.5, 26.4, 6.2], ra: 0.5, rb: 0.5, col: INK, m: 1 },
    { g: 'jaw', paint: 1, c: [-38.2, 29, 0], r: [3.4, 1.4, 3.8], col: MOUTH },
    { g: 'cap', paint: 1, c: [-37, 48, 6.5], r: [2.8, 2.4, 2.8], col: GLOW },
    { g: 'cap', paint: 1, c: [-25, 49.5, 6], r: [2.6, 2.2, 2.6], col: GLOW },
    { g: 'cap', paint: 1, c: [-31, 52, -2], r: [2.4, 2, 2.4], col: GLOW },
  ] };
})();
