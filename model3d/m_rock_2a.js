// rock_2a 晶铃芽 — pebble-crab (stage a of the crystal scorpion line): a smooth river-pebble carapace banded with quartz,
// eyes on short stalks, small pincers whose fingers are amethyst, eight short legs, the tail still tucked under like a crab's,
// and a little amethyst cluster sprouting from its back. Units: forward is -x, y up (feet at 0), z towards the viewer.
(function () {
  const MAIN = '#8b7467', DARK = '#5d4a42', BELLY = '#f1e4da', QUARTZ = '#efe4d8', CRY = '#b77dff', CRY_D = '#8a4fe0', INK = '#10183a';
  const F = 1.4;
  const sc = (p) => { const q = { ...p }; ['c', 'a', 'b'].forEach((k) => { if (q[k]) q[k] = q[k].map((v) => v * F); }); if (q.r) q.r = q.r.map((v) => v * F); if (q.ra != null) { q.ra *= F; q.rb *= F; } return q; };
  const legs = [[[-7, 10, 10], [-13, 13.5, 16.5], [-20, 6.5, 21.5], [-22, 4.6, 22.5]], [[-1, 10, 11.5], [-3, 14, 18.5], [-7, 6.5, 23.5], [-8, 4.6, 24.5]], [[5, 10, 11.5], [8, 14, 18.5], [12.5, 6.5, 23.5], [13.5, 4.6, 24.5]], [[10, 10, 10], [16, 13.5, 16], [23, 6.5, 20.5], [25, 4.6, 21.5]]];
  const DY = -4; // the whole crab sits low; feet land at y 0.6
  const dn = (p) => { const q = { ...p }; ['c', 'a', 'b'].forEach((k) => { if (q[k]) q[k] = [q[k][0], q[k][1] + DY, q[k][2]]; }); return q; };
  const parts = [
    // pebble carapace + underbody
    { c: [0, 18, 0], r: [16, 10.5, 16.5], col: MAIN, k: 3 },
    { c: [0, 12, 0], r: [14, 6, 12.5], col: DARK, k: 2 },
    // eye stalks + eyes
    { g: 'eye', a: [-11, 23, 4.5], b: [-13, 31, 5.5], ra: 1.9, rb: 1.6, col: MAIN, k: 1.5, m: 1 },
    { g: 'eye', c: [-13.4, 33, 5.6], r: [3.2, 3.2, 3], col: CRY, k: 0.8, m: 1 },
    // pincers with amethyst fingers
    { g: 'claw', a: [-12, 14, 10], b: [-19, 17, 15], ra: 3, rb: 2.6, col: MAIN, k: 1.5, m: 1 },
    { g: 'claw', a: [-19, 17, 15], b: [-25, 21, 12], ra: 2.6, rb: 2.4, col: MAIN, k: 1.2, m: 1 },
    { g: 'claw', c: [-30, 22.5, 10], r: [6.5, 5, 4.4], rot: [0, 0, 0.3], col: MAIN, k: 1.2, m: 1 },
    { g: 'fingU', a: [-33.5, 26, 10], b: [-39.5, 28, 9.4], ra: 2, rb: 0.4, col: CRY, k: 0.6, m: 1 },
    { g: 'fingL', a: [-34.5, 21, 10], b: [-39, 22.8, 10], ra: 1.7, rb: 0.4, col: CRY, k: 0.6, m: 1 },
    // eight stout armoured legs: stone thigh, dark-stone shin, crystal tip
    ...legs.flatMap(([b, kn, an, f]) => [{ g: 'leg', a: b, b: kn, ra: 3.4, rb: 3.1, col: MAIN, k: 0.8, m: 1 }, { g: 'leg', a: kn, b: an, ra: 3, rb: 2.3, col: DARK, k: 0.6, m: 1 }, { g: 'leg', a: an, b: f, ra: 2.1, rb: 0.5, col: CRY, k: 0.4, m: 1 }]),
    // amethyst cluster on the back
    { g: 'bell', a: [0, 26, 0], b: [-2, 38, 0], ra: 3.6, rb: 0.4, col: CRY, k: 0.6 },
    { g: 'bell', a: [5, 25.5, 3.5], b: [8, 34, 6], ra: 2.6, rb: 0.3, col: CRY, k: 0.6 },
    { g: 'bell', a: [-5, 26, -3], b: [-9, 34, -5.5], ra: 2.4, rb: 0.3, col: CRY, k: 0.6 },
    // paint: quartz band, pale underside, iris, pupil, mouth, crystal facets
    { paint: 1, c: [5, 21, 0], r: [2.2, 13, 17], rot: [0, 0, 0.35], col: QUARTZ },
    { paint: 1, c: [-4, 8.5, 0], r: [12, 3.5, 11], col: BELLY },
        { g: 'eye', paint: 1, c: [-15.6, 33.4, 7.6], r: [1.4, 1.7, 1.5], col: INK, m: 1 },
    { paint: 1, a: [-17, 15, 2.5], b: [-14, 13.5, 7], ra: 0.5, rb: 0.5, col: INK, m: 1 },
    { g: 'bell', paint: 1, a: [0.6, 27, 1.6], b: [-1.6, 37, 0.6], ra: 1, rb: 0.4, col: CRY_D },
  ].map(dn).map(sc);
  // everything but the legs belongs to the body group, which only moves in the attack clips (no entry in anim)
  for (const p of parts) if (!p.g) p.g = 'body';
  // idle: the pincers lift in turn and pinch, the eye stalks sway against each other, the back crystals quiver like a bell
  const pv = (x, y, z) => [x * F, (y + DY) * F, z * F];
  const anim = {
    claw: { piv: pv(-12, 14, 10), ax: 'z', amp: -0.14, alt: 1 },
    fingU: { piv: pv(-33.5, 26, 10), ax: 'z', amp: -0.22, alt: 1, up: 'claw' }, fingL: { piv: pv(-34.5, 21, 10), ax: 'z', amp: 0.2, alt: 1, up: 'claw' },
    eye: { piv: pv(-11, 23, 4.5), ax: 'z', amp: 0.16, alt: 1 }, bell: { piv: pv(0, 24, 0), ax: 'z', amp: 0.09, f: 2 },
  };
  // clip helper: 'push' slides the body (a tiny turn about a pivot far below = a shift along -x), the feet stay planted
  // atk: darts forward with a one-two pinch, near pincer first, far one right behind; cast: rears up with both pincers
  // thrown high and open, the crystals on its back tipped at the enemy
  const atk = {
    push: { piv: [0, -500, 0], ax: 'z', amp: 0.018 }, body: { piv: pv(0, 12, 0), ax: 'z', amp: -0.14, up: 'push', d: 0.01 },
    arms: { piv: pv(-12, 14, 10), ax: 'z', amp: -0.36, alt: 1, up: 'body', d: 0.02, wind: 0.5 }, claw: { piv: pv(-12, 14, 10), ax: 'y', amp: -0.19, alt: 1, up: 'arms', d: 0.05 },
    fingU: { piv: pv(-33.5, 26, 10), ax: 'z', amp: 0.4, alt: 1, up: 'claw', d: 0.08 }, fingL: { piv: pv(-34.5, 21, 10), ax: 'z', amp: -0.3, alt: 1, up: 'claw', d: 0.08 },
    eye: { piv: pv(-11, 23, 4.5), ax: 'z', amp: 0.2, up: 'body', d: 0.1 }, bell: { piv: pv(0, 24, 0), ax: 'z', amp: -0.37, up: 'body', d: 0.15, rebound: 0.18 },
  };
  const cast = {
    body: { piv: pv(8, 11, 0), ax: 'z', amp: -0.28 },
    arms: { piv: pv(-12, 14, 10), ax: 'z', amp: -0.72, up: 'body', d: 0.04 }, claw: { piv: pv(-12, 14, 10), ax: 'y', amp: 0.8, up: 'arms', d: 0.09 },
    fingU: { piv: pv(-33.5, 26, 10), ax: 'z', amp: -0.4, up: 'claw', d: 0.13 }, fingL: { piv: pv(-34.5, 21, 10), ax: 'z', amp: 0.35, up: 'claw', d: 0.13 },
    eye: { piv: pv(-11, 23, 4.5), ax: 'z', amp: 0.35, up: 'body', d: 0.07 }, bell: { piv: pv(0, 24, 0), ax: 'z', amp: 0.72, d: 0.16, up: 'body', rebound: 0.16 },
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, anim, atk, cast, span: 72, cy: 62, cx: 6, parts };
})();
