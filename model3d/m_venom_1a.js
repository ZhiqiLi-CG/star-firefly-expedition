// venom_1a 涎囊蜥 — a small swamp newt (~50 units) that carries its venom in the open: a see-through throat sac as big as
// its head, half full of green fluid with bubbles rising in it. Blunt wide head, sprawled legs, a thick warty tail held up.
// Line features (1a → 1b → 1c): wet dark-teal skin, plum warts and gills, bone belly, lime sacs with a visible fluid level.
// Same span/cx/cy on all three stages so the growth shows.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const TEAL = '#2b6a70', DEEP = '#1b464f', PLUM = '#a2408c', BONE = '#eadfc0', GLASS = '#e2f09a', LIME = '#a6cf2e', AMBER = '#ffb52e', INK = '#14162c';
  const sway = (piv, ax, amp, ph, f, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  const hit = (piv, ax, amp, up, d, o) => ({ piv, ax, amp, d: d || 0, up, ...o });
  const H = [-17, 30, 0], S = [-20, 28, 0], T1 = [15, 17, 0], T2 = [31, 15, 0], T3 = [44, 22, 0];
  const wart = (g, x, y, z, r, m) => ({ g, c: [x, y, z], r: [r, r * 0.9, r], col: PLUM, k: 0.5, m });
  globalThis.MODEL = { pad: 4, yaw: 0.62, pitch: 0.14, span: 88, cx: 10, cy: 69,
    anim: {
      head: sway(H, 'z', 0.06, 0), sac: sway(S, 'z', 0.1, -0.9, 1, 'head'), gill: sway([-16, 36, 10], 'y', 0.25, 0.6, 2, 'head'),
      tail: sway(T1, 'y', 0.2, -0.3), tail2: sway(T2, 'y', 0.24, -0.9, 1, 'tail'), tail3: sway(T3, 'y', 0.3, -1.5, 1, 'tail2'),
    },
    // atk: rears off its front feet, slaps down with both hands and butts forward, the full sac swinging under the chin
    atk: {
      body: hit([15, 14, 0], 'z', -0.5, undefined, 0, { wind: 0.06 }), arm: hit([-10, 21, 8], 'z', -1.0, 'body', 0.03, { wind: 0 }), hand: hit([-10, 12, 17], 'z', -0.35, 'arm', 0.08, { wind: 0 }),
      head: hit(H, 'z', 0.24, 'body', 0.04), sac: hit(S, 'z', 0.3, 'head', 0.1), jaw: hit([-22, 31, 0], 'z', 0.34, 'head', 0.03, { wind: 0 }), gill: hit([-16, 36, 10], 'y', 0.5, 'head', 0.08),
      tail: hit(T1, 'z', -0.12, undefined, 0.05), tail2: hit(T2, 'z', -0.3, 'tail', 0.11), tail3: hit(T3, 'z', -0.5, 'tail2', 0.17),
    },
    // cast: head thrown up, jaws wide, the sac pushed forward; the tail curls over the back
    cast: {
      body: hit([15, 14, 0], 'z', -0.1), arm: hit([-10, 21, 8], 'z', 0.1, 'body'), hand: hit([-10, 12, 17], 'z', 0, 'arm'),
      head: hit(H, 'z', -0.55, 'body', 0.03), sac: hit(S, 'z', 0.55, 'head', 0.08), jaw: hit([-22, 31, 0], 'z', 0.6, 'head', 0.05, { wind: 0 }), gill: hit([-16, 36, 10], 'y', 0.6, 'head', 0.1),
      tail: hit(T1, 'z', 0.4, undefined, 0.02), tail2: hit(T2, 'z', 0.55, 'tail', 0.08), tail3: hit(T3, 'z', 0.7, 'tail2', 0.14),
    },
    parts: [
    // body
    { g: 'body', a: [-10, 23, 0], b: [15, 17, 0], ra: 10.5, rb: 9, col: TEAL, k: 4 },
    { g: 'body', paint: 1, c: [2, 8, 0], r: [19, 7.5, 9], rot: [0, 0, -0.2], col: BONE },
    // tail, thick to the end
    { g: 'tail', a: T1, b: T2, ra: 8.4, rb: 6.4, col: TEAL, k: 4 },
    { g: 'tail2', a: T2, b: T3, ra: 6.4, rb: 5, col: TEAL, k: 2 },
    { g: 'tail3', a: T3, b: [50, 34, 0], ra: 5, rb: 5.4, col: TEAL, k: 2 },
    // legs, sprawled
    { g: 'arm', a: [-10, 21, 8], b: [-10, 12, 17], ra: 4.4, rb: 3.4, col: TEAL, k: 2.5, m: 1 },
    { g: 'hand', a: [-10, 12, 17], b: [-14, 3.4, 18], ra: 3.4, rb: 2.8, col: DEEP, k: 1.6, m: 1 },
    { a: [14, 15, 7], b: [18, 12, 16], ra: 5, rb: 3.8, col: TEAL, k: 2.5, m: 1 },
    { a: [18, 12, 16], b: [14, 3.4, 17], ra: 3.8, rb: 2.8, col: DEEP, k: 1.6, m: 1 },
    ...[[-23, 13], [-24.5, 18], [-21, 23]].map(([x, z]) => ({ g: 'hand', a: [-14, 2.8, 18], b: [x, 1.6, z], ra: 2.2, rb: 1.7, col: DEEP, k: 0.8, m: 1 })),
    ...[[5, 13], [4, 18], [8, 23]].map(([x, z]) => ({ a: [14, 2.8, 17], b: [x, 1.6, z], ra: 2.2, rb: 1.7, col: DEEP, k: 0.8, m: 1 })),
    // the throat sac
    { g: 'sac', c: [-29, 20, 0], r: [12.5, 12, 13], col: GLASS, k: 0.8 },
    { g: 'sac', paint: 1, c: [-30, 13.6, 0], r: [16, 8.4, 15.6], col: LIME },
    ...[[-38.5, 25, 7, 1.7], [-34.5, 28, 9, 1.2], [-41, 16, 3, 1.5], [-34, 17.5, 12, 2]].map(([x, y, z, r]) => ({ g: 'sac', paint: 1, c: [x, y, z], r: [r, r, 2.6], col: y > 20 ? LIME : GLASS })),
    // jaw and head
    { g: 'jaw', c: [-30.5, 34.4, 0], r: [8, 1.5, 7.4], col: PLUM, k: 0.4 },
    { g: 'jaw', c: [-31, 32, 0], r: [11.5, 3.2, 10.5], col: DEEP, k: 0.6 },
    { g: 'head', a: [-10, 27, 0], b: [-22, 36, 0], ra: 8.5, rb: 9, col: TEAL, k: 4 },
    { g: 'head', c: [-26, 38, 0], r: [12.5, 8, 12.5], col: TEAL, k: 3 },
    { g: 'head', c: [-35, 36, 0], r: [9.5, 5.4, 10], col: TEAL, k: 3 },
    // eyes set high, under a slanted lid
    { g: 'head', c: [-29, 44, 8], r: [4.6, 4.4, 4], col: AMBER, k: 0.6, m: 1 },
    { g: 'head', a: [-33.6, 45.6, 7.4], b: [-25, 48.6, 9], ra: 1.5, rb: 2.2, col: DEEP, k: 0.8, m: 1 },
    { g: 'head', paint: 1, c: [-32, 43.6, 10.6], r: [1.2, 3.2, 2.2], col: INK, m: 1 },
    // gill buds
    { g: 'gill', a: [-17, 37, 10], b: [-10, 41.5, 17], ra: 2.6, rb: 1.5, col: PLUM, k: 0.8, m: 1 },
    { g: 'gill', a: [-17, 34, 10], b: [-8.5, 34, 17], ra: 2.6, rb: 1.5, col: PLUM, k: 0.8, m: 1 },
    { g: 'head', paint: 1, c: [-43.4, 38.6, 3.2], r: [1.6, 0.9, 1], col: INK, m: 1 },
    // warts
    wart('body', -4, 32, 4, 2.6), wart('body', 6, 28, 0, 3), wart('tail', 19, 24, 3, 2.7), wart('tail', 28, 21, -1, 2.5), wart('tail2', 36, 22.5, 2.5, 2.6), wart('tail3', 41, 27, 1, 2.2),
    wart('tail3', 46, 36, 3, 2.4), wart('tail3', 53, 38, 2, 2.4), wart('tail3', 55, 31, 2, 2.2), wart('body', 6, 22, 9, 2.2),
  ] };
})();
