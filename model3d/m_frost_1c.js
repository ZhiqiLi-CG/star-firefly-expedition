// frost_1c 裂川猎手 — concept: a big lean weasel-stalker frozen in mid-step, whose whole back is a fan of long ice blades
// swept from the shoulders to the rump, and whose forepaws carry sabre claws of ice. Signature: low masked head, blade
// fan, sabre claws, the split-river crack along the flank. Final stage of the frost_1 line (quills -> sail -> blade fan).
// Units: forward -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#93b0d0', DARK = '#2c3a5e', PALE = '#eef5fa', ICE = '#a4e8fb', DEEP = '#4a9fd8', IRIS = '#1fc9e6', TIP = '#e6faff', INK = '#0d1430';
  const P = [], HIP = [34, 48, 0], NECK = [-22, 60, 0], SH = [-14, 50, 11], EL = [-19, 31, 14], WR = [-40, 30, 15];
  const go = (p, a, l) => [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l, p[2]];
  // crest blades: [x, y, z, angle, length, half width], front to back
  const blades = [[-21, 67, 4, 1.34, 46, 6.8], [-10, 69, -4, 1.12, 57, 8], [2, 67, 4, 0.9, 58, 8.2], [14, 64, -4, 0.69, 50, 7.2], [25, 60, 4, 0.48, 40, 6], [36, 56, -3, 0.27, 28, 4.8]];
  const anim = {
    torso: { piv: HIP, ax: 'z', amp: 0.018 }, neck: { piv: NECK, ax: 'z', amp: 0.07, ph: -0.6, up: 'torso' },
    jaw: { piv: [-54, 62, 0], ax: 'z', amp: 0.05, bias: 0.05, up: 'neck' }, ear: { piv: [-44, 72, 6], ax: 'z', amp: 0.12, f: 2, up: 'neck' },
    arm: { piv: SH, ax: 'z', amp: 0.07, ph: -0.9, up: 'torso' }, fore: { piv: EL, ax: 'z', amp: 0.09, ph: -1.5, up: 'arm' }, claw: { piv: WR, ax: 'z', amp: 0.14, ph: -2.1, up: 'fore' },
    tail: { piv: [44, 50, 0], ax: 'y', amp: 0.18 }, tail1: { piv: [60, 37, 0], ax: 'y', amp: 0.26, ph: -0.7, up: 'tail' }, tail2: { piv: [73, 33, 0], ax: 'y', amp: 0.34, ph: -1.4, up: 'tail1' },
  };
  // strike: rises and cocks the raised paw, then hacks the sabre claws out and down; the blade fan slams flat and springs open
  const atk = {
    torso: { piv: HIP, ax: 'z', amp: 0.1, wind: 1.6 }, neck: { piv: NECK, ax: 'z', amp: 0.16, wind: 0.9, d: 0.04, up: 'torso' },
    jaw: { piv: [-54, 62, 0], ax: 'z', amp: 0.4, wind: 0, up: 'neck', d: 0.04 }, ear: { piv: [-44, 72, 6], ax: 'z', amp: -0.3, up: 'neck', d: 0.08 },
    arm: { piv: SH, ax: 'z', amp: -0.92, wind: 0.45, up: 'torso' }, fore: { piv: EL, ax: 'z', amp: 0.8, wind: 1.1, up: 'arm', d: 0.05 }, claw: { piv: WR, ax: 'z', amp: 0.16, wind: 2.6, up: 'fore', d: 0.09 },
    tail: { piv: [44, 50, 0], ax: 'z', amp: 0.16, wind: 1.2 }, tail1: { piv: [60, 37, 0], ax: 'z', amp: -0.22, wind: 0.2, up: 'tail', d: 0.07 }, tail2: { piv: [73, 33, 0], ax: 'z', amp: -0.3, wind: 0.2, up: 'tail1', d: 0.14 },
  };
  // cast: rears up on the hind legs, both sabre paws spread, jaws open, the fan opened to a full wheel of blades
  const cast = {
    torso: { piv: HIP, ax: 'z', amp: -0.38 }, neck: { piv: NECK, ax: 'z', amp: 0.22, d: 0.05, up: 'torso' },
    jaw: { piv: [-54, 62, 0], ax: 'z', amp: 0.5, wind: 0, up: 'neck', d: 0.08 }, ear: { piv: [-44, 72, 6], ax: 'z', amp: -0.3, up: 'neck', d: 0.08 },
    arm: { piv: SH, ax: 'z', amp: -0.15, up: 'torso', d: 0.03 }, fore: { piv: EL, ax: 'z', amp: 0.35, up: 'arm', d: 0.07 }, claw: { piv: WR, ax: 'z', amp: 0.2, up: 'fore', d: 0.1 },
    leg2: { piv: [-14, 46, -10], ax: 'z', amp: -0.95, up: 'torso', d: 0.03 },
    tail: { piv: [44, 50, 0], ax: 'z', amp: -0.12 }, tail1: { piv: [60, 37, 0], ax: 'z', amp: 0.12, up: 'tail', d: 0.06 }, tail2: { piv: [73, 33, 0], ax: 'z', amp: -0.2, up: 'tail1', d: 0.12 },
  };
  // curved ice claw: two cone segments bending down
  const claw = (g, p, a, l, r, bend) => { const q = go(p, a, l * 0.5), e = go(q, a + bend, l * 0.55); P.push({ g, a: p, b: q, ra: r, rb: r * 0.85, col: ICE, k: 0.5 }, { g, a: q, b: e, ra: r * 0.85, rb: 0.25, col: ICE, k: 0.5 }); };

  // tail and far limbs first
  P.push(
    { g: 'tail', a: [42, 51, 0], b: [60, 37, 0], ra: 7.5, rb: 5.2, col: MAIN, k: 5 },
    { g: 'tail1', a: [60, 37, 0], b: [73, 33, 0], ra: 5.2, rb: 4.2, col: MAIN, k: 2 },
    { g: 'tail2', a: [73, 33, 0], b: [81, 37, 0], ra: 4.2, rb: 3.2, col: DARK, k: 1.5 },
    { g: 'tail2', c: [84, 54, 0], r: [20, 4.6, 2], rot: [0, 0, 1.4], col: ICE, k: 0.5 },
    // hind legs in mid-step: near one under the body, far one pushing off behind
    { c: [31, 41, 9], r: [11, 17, 7.5], rot: [0, 0, -0.25], col: MAIN, k: 4 },
    { a: [26, 30, 10], b: [37, 17, 10], ra: 6, rb: 4, col: MAIN, k: 2.5 },
    { a: [37, 17, 10], b: [30, 5, 10], ra: 4, rb: 3.6, col: DARK, k: 1.5 },
    { c: [26, 3.2, 10], r: [7, 3.2, 4.8], col: DARK, k: 1.5 },
    { c: [40, 41, -9], r: [11, 16, 7], rot: [0, 0, 0.25], col: MAIN, k: 4 },
    { a: [40, 30, -10], b: [54, 18, -10], ra: 5.8, rb: 3.8, col: MAIN, k: 2.5 },
    { a: [54, 18, -10], b: [49, 5, -10], ra: 3.8, rb: 3.4, col: DARK, k: 1.5 },
    { c: [45, 3.2, -10], r: [7, 3.2, 4.6], col: DARK, k: 1.5 },
    // long arched body: hips, loin, deep chest
    { c: [35, 49, 0], r: [14, 12, 10.5], col: MAIN, k: 5 },
    { g: 'torso', a: [30, 51, 0], b: [4, 57, 0], ra: 10.5, rb: 11.5, col: MAIN, k: 6 },
    { g: 'torso', c: [-13, 55, 0], r: [16, 16, 12.5], rot: [0, 0, -0.2], col: MAIN, k: 7 },
    // far foreleg planted ahead
    { g: 'leg2', a: [-14, 48, -9], b: [-9, 28, -11], ra: 7.5, rb: 5, col: MAIN, k: 3 },
    { g: 'leg2', a: [-9, 28, -11], b: [-17, 6, -11], ra: 5, rb: 4, col: DARK, k: 2 },
    { g: 'leg2', c: [-21, 4, -11], r: [6.5, 3.8, 5.4], col: DARK, k: 1.5 },
    // neck carried low and forward, flat wedge head, small swept ears
    { g: 'neck', a: [-20, 60, 0], b: [-43, 65.5, 0], ra: 12, rb: 8.6, col: MAIN, k: 6 },
    { g: 'neck', c: [-51, 66.5, 0], r: [11, 7.4, 8.6], rot: [0, 0, 0.12], col: MAIN, k: 3 },
    { g: 'neck', a: [-56, 65, 0], b: [-67, 61.8, 0], ra: 6, rb: 3.8, col: MAIN, k: 3 },
    { g: 'jaw', a: [-54, 60.5, 0], b: [-66, 57.2, 0], ra: 3.4, rb: 1.8, col: PALE, k: 1 },
    { g: 'neck', c: [-70, 63.2, 0], r: [2, 1.6, 2.2], col: INK, k: 0.6 },
    { g: 'ear', c: [-42, 72.5, 7], r: [5.4, 3.8, 2.6], rot: [0, 0.3, 0.55], col: DARK, k: 1, m: 1 },
    { g: 'neck', a: [-65, 60, 2.6], b: [-66, 54.6, 2.9], ra: 1.3, rb: 0.2, col: '#ffffff', k: 0.2, m: 1 },
    // ice cheek blades sweeping back from the jaw
    { g: 'neck', a: [-49, 60.5, 7], b: [-27, 57, 16], ra: 2.8, rb: 0.3, col: ICE, k: 0.5, m: 1 },
    { g: 'neck', c: [-56.5, 68.6, 6], r: [4.2, 1.9, 2.4], rot: [0, 0, 0.3], col: '#ffffff', k: 0.5, m: 1 },
  );
  for (const [i, a] of [3.25, 3.4, 3.55].entries()) claw('leg2', [-24, 4.6, -14.5 + i * 3.6], a, 16, 1.9, 0.12);
  // near foreleg raised, dark forearm, three sabre claws
  P.push(
    { g: 'arm', a: SH, b: EL, ra: 8, rb: 5.4, col: MAIN, k: 3 },
    { g: 'fore', a: EL, b: WR, ra: 5.4, rb: 4.4, col: DARK, k: 1.5 },
    { g: 'claw', c: [-43, 29.6, 15], r: [6, 4.8, 5.8], col: DARK, k: 1.5 },
  );
  for (const [i, a] of [3.2, 3.58, 3.96].entries()) claw('claw', [-45.5 + i * 1.6, 30.5 - i * 1.8, 11.5 + i * 3.6], a, 35 - i * 2, 3.1, 0.45);
  // the blade fan
  blades.forEach(([x, y, z, a, l, w], i) => {
    const g = 'cr' + i, piv = [x, y - 3, 0];
    anim[g] = { piv, ax: 'z', amp: 0.055, ph: -0.75 * i, up: 'torso' };
    atk[g] = { piv, ax: 'z', amp: 0.3 - 0.03 * i, wind: 0.9, d: 0.03 + 0.03 * i, up: 'torso' };
    cast[g] = { piv, ax: 'z', amp: 1.15 - 0.17 * i, d: 0.02 + 0.025 * i, up: 'torso' };
    const p = [x, y, z], q = go(p, a, l * 0.68);
    P.push({ g, c: go(p, a, l * 0.38), r: [l * 0.48, w, 2.2], rot: [0, 0, a], col: ICE, k: 0.6 }, { g, c: go(q, a - 0.2, l * 0.1), r: [l * 0.42, w * 0.6, 1.8], rot: [0, 0, a - 0.2], col: ICE, k: 4 },
      { g, paint: 1, c: go(p, a, l * 0.12), r: [l * 0.26, w * 1.7, 5], rot: [0, 0, a], col: DEEP },
      { g, paint: 1, c: go(q, a - 0.2, l * 0.5), r: [l * 0.26, w * 1.5, 5], rot: [0, 0, a - 0.2], col: TIP });
  });
  P.push(
    { g: 'tail2', paint: 1, c: [87, 74, 0], r: [10, 7, 5], rot: [0, 0, 1.4], col: TIP },
    // paint: dark mask, pale muzzle and throat, iris, slit pupil
    { g: 'neck', paint: 1, c: [-55, 68.5, 7], r: [11, 3.9, 6], rot: [0, 0, 0.3], col: DARK, m: 1 },
    { g: 'neck', paint: 1, c: [-56.8, 68.6, 7.4], r: [4.4, 1.6, 3], rot: [0, 0, 0.36], col: '#ffffff', m: 1 },
    { g: 'neck', paint: 1, c: [-57.8, 68.3, 7.6], r: [2, 1.6, 3.2], col: IRIS, m: 1 },
    { g: 'neck', paint: 1, c: [-58.2, 68.3, 7.8], r: [0.7, 1.6, 3.4], col: INK, m: 1 },
    { g: 'neck', paint: 1, a: [-48, 56, 0], b: [-28, 50, 0], ra: 5, rb: 7, col: PALE },
    { g: 'torso', paint: 1, c: [-26, 46, 0], r: [9, 12, 8.5], rot: [0, 0, 0.3], col: PALE },
    // the split-river crack: one jagged ice line along the flank
    ...[[[-19, 62], [-10, 55]], [[-10, 55], [-4, 61]], [[-4, 61], [7, 53]], [[7, 53], [12, 59]], [[12, 59], [25, 51]]].map(([a, b], i) => ({ g: 'torso', paint: 1, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 10],
      r: [Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.6, 1.9 - 0.15 * i, 6], rot: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])], col: PALE })),
  );
  globalThis.MODEL = { pad: 9, yaw: 0.62, pitch: 0.14, span: 76, cy: 68, cx: 9, anim, atk, cast, parts: P };
})();
