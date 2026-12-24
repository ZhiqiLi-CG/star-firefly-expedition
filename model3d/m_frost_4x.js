// frost_4x 擎冰熊主 — guardian of 凛霜星: a glacier bear that sleeps standing until the ice has grown into a colonnade on its back.
// Upright, long polar neck and narrow muzzle carried low in front, an icicle beard, and a stepped fan of tall faceted ice columns
// rising from spine and shoulders like the pipes of a frozen organ. Overlapping ice plates on the long forearms, sabre claws.
// Slate-blue fur, pale chest and muzzle, cyan ice with white tips. About 145 units tall to the top of the middle column.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const FUR = '#4a6d9c', DARK = '#263a63', PALE = '#e3eff6', ICE = '#7fd4f3', DEEP = '#3f9fd6', TIP = '#f2fcff', GOLD = '#ffd24a', INK = '#10183a';
  const mix = (a, b, s) => a.map((x, i) => x + (b[i] - x) * s);
  const off = (a, d) => a.map((x, i) => x + d[i]);
  // an ice column: straight shaft, short white chisel tip, one deep-blue facet down its right side (screen right = [0.81, 0, 0.58])
  const col = (g, a, b, r) => {
    const p = mix(a, b, 0.84), e = [0.76 * r, 0, 0.86 * r];
    return [{ g, a, b: p, ra: r, rb: r * 0.92, col: ICE, k: 0.5 }, { g, a: p, b, ra: r * 0.94, rb: 0.6, col: TIP, k: 0.3 },
      { g, paint: 1, a: off(a, e), b: off(mix(a, b, 0.82), e), ra: r * 0.62, rb: r * 0.58, col: DEEP }];
  };
  const claws = (g, x, y, z, dx, dy, r) => [-6, -2, 2, 6].map((dz) => ({ g, a: [x, y, z + dz], b: [x + dx, y + dy, z + dz * 1.25], ra: r, rb: 0.4, col: TIP, k: 0.5, m: 1 }));
  const rest = (a) => ({ ...a, bias: -a.amp * Math.sin(a.ph || 0) });

  const HIP = [8, 38, 0], NECK = [-10, 88, 0], JAW = [-36, 91, 0], SHO = [-2, 80, 28], ELB = [-3, 56, 38], BACK = [14, 84, 0];
  // idle: slow heavy breath through the chest, head sways after it, the columns grind apart and together, forearms flex in turn
  const anim = {
    torso: { piv: HIP, ax: 'z', amp: 0.025 },
    head: rest({ piv: NECK, ax: 'z', amp: 0.07, ph: -0.7, up: 'torso' }), jaw: rest({ piv: JAW, ax: 'z', amp: 0.09, ph: -1.2, up: 'head' }),
    beard: rest({ piv: [-44, 86, 0], ax: 'z', amp: 0.14, ph: -1.8, up: 'jaw' }), ear: { piv: [-24, 106, 9], ax: 'x', amp: 0.2, f: 2, up: 'head' },
    arm: { piv: SHO, ax: 'z', amp: 0.05, up: 'torso', alt: 1 }, fore: { piv: ELB, ax: 'z', amp: 0.09, up: 'arm', alt: 1 },
    mid: { piv: BACK, ax: 'z', amp: 0.02, up: 'torso' }, near: rest({ piv: [10, 84, 14], ax: 'x', amp: 0.05, ph: -0.5, up: 'torso' }),
    far: rest({ piv: [10, 84, -14], ax: 'x', amp: -0.05, ph: -0.5, up: 'torso' }), low: rest({ piv: [22, 72, 4], ax: 'z', amp: -0.045, ph: -0.8, up: 'torso' }),
  };
  // atk: glacier fall — rears up with both paws high over its head, then drops its whole weight; the far paw lands just after the near one
  const atk = {
    torso: { piv: HIP, ax: 'z', amp: 0.26, wind: 0.7 },
    head: { piv: NECK, ax: 'z', amp: 0.12, wind: 1.4, up: 'torso', d: 0.03 }, jaw: { piv: JAW, ax: 'z', amp: 0.5, wind: 0, up: 'head', d: 0.02 },
    beard: { piv: [-44, 86, 0], ax: 'z', amp: -0.4, up: 'jaw', d: 0.1 }, ear: { piv: [-24, 106, 9], ax: 'x', amp: 0.4, up: 'head', d: 0.1 },
    arm: { piv: SHO, ax: 'z', amp: -0.55, wind: -3, up: 'torso', d: 0.02, alt: 1 }, fore: { piv: ELB, ax: 'z', amp: 0.3, wind: 2.4, up: 'arm', d: 0.06, alt: 1 },
    mid: { piv: BACK, ax: 'z', amp: 0.1, up: 'torso', d: 0.08 }, near: { piv: [10, 84, 14], ax: 'x', amp: 0.12, up: 'torso', d: 0.11 },
    far: { piv: [10, 84, -14], ax: 'x', amp: -0.12, up: 'torso', d: 0.11 }, low: { piv: [22, 72, 4], ax: 'z', amp: 0.14, up: 'torso', d: 0.13 },
  };
  // cast: the colonnade opens — head thrown back in a roar, arms flung wide and low, the columns fan out one row after the other
  const cast = {
    torso: { piv: HIP, ax: 'z', amp: -0.12 },
    head: { piv: NECK, ax: 'z', amp: -0.52, up: 'torso', d: 0.05 }, jaw: { piv: JAW, ax: 'z', amp: 0.55, wind: 0, up: 'head', d: 0.07 },
    beard: { piv: [-44, 86, 0], ax: 'z', amp: 0.35, up: 'jaw', d: 0.12 }, ear: { piv: [-24, 106, 9], ax: 'x', amp: 0.5, up: 'head', d: 0.12 },
    arm: { piv: SHO, ax: 'x', amp: -0.55, up: 'torso', d: 0.03 }, fore: { piv: ELB, ax: 'z', amp: -0.45, up: 'arm', d: 0.08 },
    mid: { piv: BACK, ax: 'z', amp: 0.12, up: 'torso', d: 0.06 }, near: { piv: [10, 84, 14], ax: 'x', amp: 0.26, up: 'torso', d: 0.09 },
    far: { piv: [10, 84, -14], ax: 'x', amp: -0.26, up: 'torso', d: 0.09 }, low: { piv: [22, 72, 4], ax: 'z', amp: -0.28, up: 'torso', d: 0.12 },
  };
  const T = (q) => ({ g: 'torso', ...q }), H = (q) => ({ g: 'head', ...q });
  globalThis.MODEL = { pad: 8, yaw: 0.62, pitch: 0.14, span: 78, cx: -9, cy: 70, anim, atk, cast, parts: [
    // pelvis, belly, deep chest, shoulder hump, shoulders
    { c: [9, 36, 0], r: [17, 15, 20], col: FUR, k: 3 },
    T({ c: [4, 54, 0], r: [19, 20, 21], col: FUR, k: 7 }),
    T({ c: [-1, 72, 0], r: [20, 18, 25], col: FUR, k: 7 }),
    T({ c: [6, 85, 0], r: [17, 12, 21], col: FUR, k: 7 }),
    T({ c: [-1, 80, 27], r: [13, 13, 12], col: FUR, k: 5, m: 1 }),
    // long neck, low narrow head, muzzle, jaw, nose, ears
    H({ a: [-8, 86, 0], b: [-25, 95, 0], ra: 14.5, rb: 11.5, col: FUR, k: 6 }),
    H({ c: [-33, 98, 0], r: [12.5, 10.5, 11.5], col: FUR, k: 4 }),
    H({ a: [-39, 96, 0], b: [-55, 91.5, 0], ra: 7.4, rb: 5, col: PALE, k: 2 }),
    { g: 'jaw', a: [-37, 89.5, 0], b: [-51, 85.5, 0], ra: 5.2, rb: 3.6, col: PALE, k: 1.5 },
    H({ c: [-59.5, 93.4, 0], r: [2.6, 2.3, 3.6], col: INK, k: 0.8 }),
    { g: 'ear', c: [-23, 108, 9.5], r: [3.4, 4.4, 3.6], col: FUR, k: 1.5, m: 1 },
    H({ c: [-41.5, 100, 6.6], r: [4, 2.5, 2.8], col: '#ffffff', k: 0.6, m: 1 }),
    H({ a: [-49, 99.8, 5], b: [-31, 106, 9.8], ra: 2.2, rb: 3.2, col: DARK, k: 0.9, m: 1 }),
    H({ a: [-52, 88.5, 4], b: [-53, 82.5, 4.2], ra: 1.5, rb: 0.2, col: '#ffffff', k: 0.4, m: 1 }),
    // icicle beard
    { g: 'beard', a: [-47, 84, 0], b: [-45, 66, 0], ra: 3.4, rb: 0.5, col: ICE, k: 0.8 },
    { g: 'beard', a: [-41, 85, 4], b: [-38, 71, 5], ra: 3, rb: 0.5, col: ICE, k: 0.8, m: 1 },
    // the colonnade
    ...col('far', [10, 82, -14], [13, 136, -26], 7.2), ...col('mid', [14, 82, 0], [21, 147, 0], 8.6), ...col('near', [10, 82, 14], [16, 129, 24], 7.2),
    ...col('far', [0, 82, -28], [-4, 116, -42], 6.4), ...col('near', [2, 82, 29], [6, 112, 40], 6.4),
    ...col('low', [20, 76, 8], [42, 112, 10], 6.6), ...col('low', [22, 62, 4], [50, 86, 5], 5.8),
    // arms: upper arm, forearm, two overlapping ice plates, elbow spur, paw, sabre claws
    { g: 'arm', a: SHO, b: ELB, ra: 12, rb: 9.5, col: FUR, k: 4, m: 1 },
    { g: 'fore', a: ELB, b: [-24, 42, 37], ra: 9.5, rb: 9, col: FUR, k: 3, m: 1 },
    { g: 'fore', a: [-7, 54, 39], b: [-13, 50, 38.5], ra: 10, rb: 14.2, col: DEEP, k: 0.3, m: 1 },
    { g: 'fore', a: [-15, 48.5, 38.5], b: [-24, 42.5, 37.4], ra: 9.6, rb: 12.6, col: ICE, k: 0.3, m: 1 },
    { g: 'fore', a: [-5, 55, 42], b: [14, 60, 47], ra: 5, rb: 0.5, col: TIP, k: 0.5, m: 1 },
    { g: 'fore', c: [-32, 37, 36.5], r: [10, 8, 10], col: DARK, k: 0.5, m: 1 },
    ...claws('fore', -38, 34, 36.5, -9, -9, 2.3),
    // short pillar legs and broad feet
    { a: [9, 34, 15], b: [3, 17, 18], ra: 14, rb: 11, col: FUR, k: 4, m: 1 },
    { a: [3, 17, 18], b: [2, 6, 18], ra: 11, rb: 10, col: FUR, k: 3, m: 1 },
    { c: [-4, 4.4, 18.5], r: [14, 5.2, 11.5], col: DARK, k: 0.6, m: 1 },
    // snow mantle over hump and shoulders, hanging in points: the columns grow out of it
    T({ c: [9, 89, 0], r: [19, 13, 25], rot: [0, 0, -0.3], col: PALE, k: 0.3 }),
    T({ c: [1, 85, 30], r: [15.5, 11.5, 14.5], rot: [0.35, 0, 0], col: PALE, k: 0.4, m: 1 }),
    T({ a: [-5, 84, 38], b: [-9, 63, 47], ra: 6.5, rb: 0.6, col: PALE, k: 0.5, m: 1 }), T({ a: [6, 84, 39], b: [9, 57, 49], ra: 7, rb: 0.6, col: PALE, k: 0.5, m: 1 }),
    { c: [-7.5, 22, 19.5], r: [7, 12, 9.5], rot: [0, 0, -0.25], col: ICE, k: 0.3, m: 1 }, // ice greaves
    // paint: pale chest, eyes, mouth, toes
    T({ paint: 1, c: [-20, 66, 0], r: [9, 20, 15], col: PALE }),
    H({ paint: 1, c: [-43.6, 99.8, 8.4], r: [2.1, 2.2, 2.2], col: GOLD, m: 1 }),
    H({ paint: 1, c: [-44.4, 99.8, 8.9], r: [0.8, 1.7, 1.3], col: INK, m: 1 }),
    { g: 'jaw', paint: 1, c: [-46, 91, 0], r: [12, 3, 4.4], col: DARK },
    { paint: 1, c: [-17.5, 3.4, 23], r: [3, 2.4, 2.4], col: TIP, m: 1 }, { paint: 1, c: [-18.5, 3.4, 16], r: [3, 2.4, 2.4], col: TIP, m: 1 },
  ] };
})();
