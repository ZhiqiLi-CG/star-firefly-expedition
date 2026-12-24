// rock_2b 晶洞铃 — crystal scorpion (stage b): pebble shell grown into segmented stone plates, heavy pincers with amethyst
// fingers, eight legs, the tail now raised over the back and ending in an amethyst bulb and crystal sting, two shards on the back.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#8b7467', DARK = '#5d4a42', BELLY = '#f1e4da', QUARTZ = '#efe4d8', CRY = '#b77dff', CRY_D = '#8a4fe0', INK = '#10183a';
  const T = [[33, 28, 0], [40, 37, 0], [44, 49, 0], [43, 61, 0], [38, 72, 0], [30, 79, 0]], TR = [5.6, 5.3, 5, 4.7, 4.4, 4.1];
  const legs = [[[-8, 19, 11], [-17, 24.5, 19.5], [-26, 8, 25.5], [-29, 4.6, 26.5]], [[1, 19, 12.5], [-2, 25, 21.5], [-8, 8, 28.5], [-9.5, 4.6, 29.5]], [[10, 19, 12.5], [13, 25, 21.5], [19, 8, 28.5], [20.5, 4.6, 29.5]], [[19, 19, 11], [27, 24.5, 19.5], [36, 8, 25.5], [39, 4.6, 26.5]]];
  const DY = -4; // the scorpion sits low; feet land at y 0.6
  const dn = (p) => { const q = { ...p }; ['c', 'a', 'b'].forEach((k) => { if (q[k]) q[k] = [q[k][0], q[k][1] + DY, q[k][2]]; }); return q; };
  const parts = [
    // head carapace, segmented back plates, dark underbody
    { c: [8, 18, 0], r: [24, 6, 10], col: DARK, k: 2 },
    { c: [-11, 22.5, 0], r: [16, 10.5, 14], col: MAIN, k: 2 },
    { c: [4.5, 23.5, 0], r: [9, 9.3, 14], col: MAIN, k: 0.8 },
    { c: [14.5, 24.5, 0], r: [8, 9, 13.5], col: MAIN, k: 0.8 },
    { c: [23.5, 25.5, 0], r: [7.4, 8.6, 12.4], col: MAIN, k: 0.8 },
    { c: [31, 26.5, 0], r: [6, 7.4, 10], col: MAIN, k: 0.8 },
    // tail raised over the back, amethyst bulb + sting + small cluster
    ...T.slice(0, -1).map((a, i) => ({ g: ['t1', 't1', 't2', 't2', 't3'][i], a, b: T[i + 1], ra: TR[i], rb: TR[i + 1], col: MAIN, k: 0.6 })),
    { g: 't3', c: [24, 81, 0], r: [6.5, 5.5, 5.5], rot: [0, 0, 0.3], col: CRY, k: 0.8 },
    { g: 't3', a: [20, 80, 0], b: [10, 73, 0], ra: 3.2, rb: 0.3, col: CRY, k: 0.6 },
    { g: 't3', a: [25, 85, 0], b: [27, 95, 0], ra: 2.4, rb: 0.3, col: CRY, k: 0.5 },
    { g: 't3', a: [28, 83, 3], b: [34, 90, 5], ra: 2, rb: 0.3, col: CRY, k: 0.5 },
    // heavy pincers, amethyst fingers
    { g: 'claw', a: [-17, 20, 10], b: [-27, 23, 17], ra: 4, rb: 3.4, col: MAIN, k: 1.5, m: 1 },
    { g: 'claw', a: [-27, 23, 17], b: [-37, 28, 15], ra: 3.4, rb: 3.2, col: MAIN, k: 1.2, m: 1 },
    { g: 'claw', c: [-45, 30, 14], r: [9, 6, 5], rot: [0, 0, 0.15], col: MAIN, k: 1.2, m: 1 },
    { g: 'fingU', a: [-51, 33.5, 14], b: [-61, 34.5, 13], ra: 3, rb: 0.5, col: CRY, k: 0.6, m: 1 },
    { g: 'fingL', a: [-50, 26.5, 14], b: [-58.5, 28, 14], ra: 2.6, rb: 0.5, col: CRY, k: 0.6, m: 1 },
    // eight stout armoured legs: stone thigh, dark-stone shin, crystal tip
    ...legs.flatMap(([b, kn, an, f]) => [{ g: 'leg', a: b, b: kn, ra: 4.4, rb: 3.9, col: MAIN, k: 0.8, m: 1 }, { g: 'leg', a: kn, b: an, ra: 3.8, rb: 2.9, col: DARK, k: 0.6, m: 1 }, { g: 'leg', a: an, b: f, ra: 2.7, rb: 0.5, col: CRY, k: 0.4, m: 1 }]),
    // amethyst shards on the back
    { g: 'bell1', a: [6, 30, 0], b: [5, 41, 0], ra: 3, rb: 0.4, col: CRY, k: 0.5 },
    { g: 'bell2', a: [16, 31, 0], b: [17, 40, 0], ra: 2.6, rb: 0.4, col: CRY, k: 0.5 },
    // eyes + brow
    { c: [-17, 31.2, 4.2], r: [3.7, 2.9, 2.9], col: '#ffffff', k: 0.6, m: 1 },
    { a: [-21.5, 33.1, 4.6], b: [-13, 34.8, 5], ra: 1, rb: 1.5, col: DARK, k: 0.8, m: 1 },
    // paint: quartz band on the head plate, pale underside, iris, slit pupil, mouth, crystal facets
    { paint: 1, c: [-6, 24, 0], r: [2, 10, 14], rot: [0, 0, 0.3], col: QUARTZ },
    { paint: 1, c: [-8, 14.5, 0], r: [14, 3.2, 11], col: BELLY },
    { paint: 1, c: [-18.8, 31.2, 6.2], r: [2.4, 2.4, 1.9], col: CRY_D, m: 1 },
    { paint: 1, c: [-19.3, 31.2, 6.9], r: [0.75, 2.1, 1.4], col: INK, m: 1 },
    { paint: 1, a: [-25.5, 19, 2.4], b: [-22, 17.5, 8], ra: 0.5, rb: 0.5, col: INK, m: 1 },
    { g: 't3', paint: 1, c: [22, 83, 2.6], r: [3, 2.2, 3], rot: [0, 0, 0.3], col: CRY_D },
  ].map(dn);
  // everything but the legs belongs to the body group, which only moves in the attack clips (no entry in anim)
  for (const p of parts) if (!p.g) p.g = 'body';
  // idle motion: sw(amp, lag) swings by amp with a phase lag, offset so that phase 0 is exactly the still pose
  const sw = (amp, ph = 0) => ({ amp, ph, bias: -amp * Math.sin(ph) });
  // idle: the raised tail sways in three segments with a whip lag, the pincers lift in turn and pinch, the back crystals quiver
  const pv = ([x, y, z]) => [x, y + DY, z];
  const anim = {
    t1: { piv: pv(T[0]), ax: 'z', ...sw(0.07) }, t2: { piv: pv(T[2]), ax: 'z', ...sw(0.12, -0.5), up: 't1' }, t3: { piv: pv(T[4]), ax: 'z', ...sw(0.24, -1), up: 't2' },
    claw: { piv: pv([-17, 20, 10]), ax: 'z', amp: -0.11, alt: 1 },
    fingU: { piv: pv([-51, 33.5, 14]), ax: 'z', amp: -0.2, alt: 1, up: 'claw' }, fingL: { piv: pv([-50, 26.5, 14]), ax: 'z', amp: 0.17, alt: 1, up: 'claw' },
    bell1: { piv: pv([6, 30, 0]), ax: 'z', ...sw(0.12), f: 2 }, bell2: { piv: pv([16, 31, 0]), ax: 'z', ...sw(0.12, -1), f: 2 },
  };
  // clip helper: 'push' slides the body (a tiny turn about a pivot far below = a shift along -x), the feet stay planted
  // atk: the arched tail whips over the head and uncurls, driving the crystal sting forward; cast: rears its front, pincers thrown
  // up and open, the tail drawn up straight behind with its crystals fanned
  const atk = {
    push: { piv: [0, -500, 0], ax: 'z', amp: 0.016 }, body: { piv: [8, 14, 0], ax: 'z', amp: 0.08, up: 'push' },
    t1: { piv: pv(T[0]), ax: 'z', amp: 0.93, up: 'body', d: 0.01 }, t2: { piv: pv(T[2]), ax: 'z', amp: 0.3, up: 't1', d: 0.05 }, t3: { piv: pv(T[4]), ax: 'z', amp: -1.2, up: 't2', d: 0.09 },
    arms: { piv: pv([-17, 20, 10]), ax: 'z', amp: -0.18, up: 'body', d: 0.05 }, claw: { piv: pv([-17, 20, 10]), ax: 'y', amp: 0.03, up: 'arms', d: 0.09 },
    fingU: { piv: pv([-51, 33.5, 14]), ax: 'z', amp: -0.2, up: 'claw' }, fingL: { piv: pv([-50, 26.5, 14]), ax: 'z', amp: 0.2, up: 'claw' },
    bell1: { piv: pv([6, 30, 0]), ax: 'z', amp: -0.25, up: 'body', d: 0.1 }, bell2: { piv: pv([16, 31, 0]), ax: 'z', amp: -0.25, up: 'body', d: 0.16 },
  };
  const cast = {
    body: { piv: [20, 14, 0], ax: 'z', amp: -0.2 },
    t1: { piv: pv(T[0]), ax: 'z', amp: 0.1, up: 'body' }, t2: { piv: pv(T[2]), ax: 'z', amp: -0.2, up: 't1', d: 0.05 }, t3: { piv: pv(T[4]), ax: 'z', amp: -0.7, d: 0.12, up: 't2' },
    arms: { piv: pv([-17, 20, 10]), ax: 'z', amp: -0.7, up: 'body', d: 0.03 }, claw: { piv: pv([-17, 20, 10]), ax: 'y', amp: 0.35, up: 'arms', d: 0.08 },
    fingU: { piv: pv([-51, 33.5, 14]), ax: 'z', amp: -0.4, up: 'claw', d: 0.12 }, fingL: { piv: pv([-50, 26.5, 14]), ax: 'z', amp: 0.35, up: 'claw', d: 0.12 },
    bell1: { piv: pv([6, 30, 0]), ax: 'z', amp: 0.45, up: 'body', d: 0.09 }, bell2: { piv: pv([16, 31, 0]), ax: 'z', amp: 0.45, d: 0.16, up: 'body' },
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, anim, atk, cast, span: 72, cy: 62, cx: 6, parts };
})();
