// rock_4a 捧星岩崽 — the young of rock_4x: a small ape-bear cub standing upright on stubby legs, possessively hugging the
// little star stone it dug up. Same earth fur, pale muzzle, gold eyes and cyan
// crystal as the adult; the stone armour has only begun: a brow pebble, one shoulder plate, wrist cuffs, one tiny crystal.
// About 62 units tall to the ear tips. Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#4f3529', FACE = '#2e2420', PALE = '#d9c09c', PLATE = '#aaa192', PLATED = '#7f776a', CRYS = '#5ff0ff', STAR = '#ffe27a',
    INK = '#10183a', GOLD = '#ffcf45';
  const add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  // the star stone lies in the screen plane (screen-right axis SX, up axis y), tilted a little
  const S = [-19, 23.6, 13], SX = [0.814, 0, 0.581], TILT = 0.12;
  const dir = (i) => { const a = Math.PI / 2 + TILT + (i * 2 * Math.PI) / 5; return add([0, Math.sin(a), 0], SX, Math.cos(a)); };
  const star = [0, 1, 2, 3, 4].map((i) => ({ g: 'star', a: add(S, dir(i), 2), b: add(S, dir(i), 14.5), ra: 5.4, rb: 1, col: STAR, k: 0.4 }));
  const rest = (a) => ({ ...a, bias: -a.amp * Math.sin(a.ph || 0) });
  // joints: near shoulder, near elbow, far shoulder, and the spot where the star rests in the near paw
  const SH = [0, 31, 12], EL = [-1, 21.5, 20], FS = [0, 31, -12], Q = [-16, 12.6, 16];
  const anim = {
    head: { piv: [0, 34, 0], ax: 'z', amp: 0.07 },
    ear: { piv: [0, 55, 12], ax: 'x', amp: 0.22, f: 2, up: 'head' },
    arm: rest({ piv: SH, ax: 'z', amp: 0.06, ph: -0.5 }), fore: { piv: EL, ax: 'z', amp: 0, up: 'arm' },
    farm: rest({ piv: FS, ax: 'z', amp: 0.06, ph: -0.5 }),
    star: rest({ piv: S, ax: 'z', amp: 0.1, ph: -0.8, up: 'arm' }),
  };
  // attack: star ram — the hugged stone is pulled in, then shoved out at arm's length with the whole little body behind it
  const atk = {
    torso: { piv: [3, 15, 0], ax: 'z', amp: 0.42 },
    head: { piv: [0, 34, 0], ax: 'z', amp: -0.24, d: 0.05, up: 'torso' },
    ear: { piv: [0, 55, 12], ax: 'x', amp: 0.4, up: 'head', d: 0.12 },
    reach: { piv: SH, ax: 'y', amp: -0.64, d: 0.04, up: 'torso', wind: 0.13 },
    arm: { piv: SH, ax: 'z', amp: -1.63, up: 'reach', d: 0.02 }, fore: { piv: EL, ax: 'z', amp: 0.95, up: 'arm', d: 0.06 },
    farm: { piv: FS, ax: 'z', amp: -0.45, up: 'torso', d: 0.09 },
    wrist: { piv: S, ax: 'y', amp: 0.64, d: 0.04, up: 'fore', wind: 0.13 },
    star: { piv: S, ax: 'z', amp: 0.3, d: 0.08, up: 'wrist' },
  };
  // cast: the adult's pose in miniature — the near paw hoists the star stone up beside the head, the far fist swings out
  const cast = {
    torso: { piv: [3, 15, 0], ax: 'z', amp: -0.14 },
    head: { piv: [0, 34, 0], ax: 'z', amp: -0.14, d: 0.06, up: 'torso' },
    ear: { piv: [0, 55, 12], ax: 'x', amp: 0.4, up: 'head', d: 0.14 },
    arm: { piv: SH, ax: 'x', amp: -1.3, up: 'torso', d: 0.03 }, fore: { piv: EL, ax: 'y', amp: 1.5, up: 'arm', d: 0.08 },
    level: { piv: Q, ax: 'y', amp: -1.5, up: 'fore', d: 0.08 }, star: { piv: Q, ax: 'x', amp: 1.3, up: 'level', d: 0.12 }, // keeps the star upright, facing us
    farm: { piv: FS, ax: 'y', amp: -0.5, up: 'torso', d: 0.09 },
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 74, cy: 62, cx: 11, anim, atk, cast, parts: [
    // stubby planted legs, big dark feet
    { a: [4, 15, 8.5], b: [2, 5.5, 11], ra: 7.5, rb: 6.6, col: MAIN, k: 3, m: 1 },
    { c: [-2.5, 3.2, 11.5], r: [9.6, 3.8, 6.8], col: FACE, k: 1.5, m: 1 },
    // pear body, tail stub
    { g: 'torso', c: [3, 22, 0], r: [13, 12, 13.5], col: MAIN, k: 4 },
    { g: 'torso', c: [1, 31, 0], r: [10.5, 8, 13], col: MAIN, k: 5 },
    // big head: round skull, pale muzzle, dark nose, round ears
    { g: 'head', c: [-3, 45.5, 0], r: [15, 13.5, 16], col: MAIN, k: 2 },
    { g: 'head', c: [-16, 40, 0], r: [6.8, 5.4, 7.8], col: PALE, k: 1.5 },
    { g: 'head', c: [-22.4, 42.6, 0], r: [2.2, 1.9, 3.2], col: FACE, k: 0.8 },
    { g: 'ear', c: [1, 57.5, 12.5], r: [3.4, 5.4, 5.4], col: MAIN, k: 1, m: 1 },
    // big alert eyes, brow pebble, one milk fang
    { g: 'head', c: [-13, 47.8, 8], r: [4.2, 4.7, 4.4], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-17.4, 50.8, 2.6], b: [-12.4, 53.2, 11], ra: 1.7, rb: 2.2, col: PLATED, k: 0.7, m: 1 },
    { g: 'head', a: [-20.6, 38, 3.4], b: [-21.4, 34.8, 3.6], ra: 1.4, rb: 0.3, col: '#ffffff', k: 0.2 },
    // first armour: shoulder plate, back slab, one tiny crystal
    { g: 'torso', c: [2, 34, 14.5], r: [8.4, 4.6, 7.2], rot: [0.7, 0, 0], col: PLATE, k: 0.3 },
    { g: 'torso', c: [14, 27, 0], r: [7, 3, 8.5], rot: [0, 0, -1.1], col: PLATE, k: 0.3 },
    { g: 'torso', a: [12, 31, 3], b: [19, 39, 5], ra: 3.4, rb: 3.1, col: CRYS, k: 0.5 },
    { g: 'torso', a: [19, 39, 5], b: [22, 42.6, 5.8], ra: 2.9, rb: 0.4, col: CRYS, k: 0.4 },
    // the star stone
    { g: 'star', c: S, r: [7, 7, 7], col: STAR, k: 0.5 }, ...star,
    // arms wrapped round it: near arm in front, far arm reaching round the other side; stone cuffs, dark paws
    { g: 'arm', a: [0, 31, 12], b: [-1, 21.5, 20], ra: 5.8, rb: 5.6, col: MAIN, k: 3 },
    { g: 'fore', a: [-1, 21.5, 20], b: [-9, 14.5, 21.5], ra: 5.4, rb: 5.2, col: MAIN, k: 0.8 },
    { g: 'fore', a: [-3.4, 19.3, 20.5], b: [-7.4, 15.9, 21.2], ra: 6, rb: 6.5, col: PLATE, k: 0.3 },
    { g: 'fore', c: [-15, 14, 22], r: [5.6, 5, 4.8], col: FACE, k: 0.5 },
    { g: 'farm', a: [0, 31, -12], b: [-13, 24, -13], ra: 5.8, rb: 5.6, col: MAIN, k: 3 },
    { g: 'farm', a: [-13, 24, -13], b: [-23, 22, -5], ra: 5.6, rb: 6.2, col: PLATE, k: 0.3 },
    { g: 'farm', c: [-27, 21.5, 2], r: [5, 5, 5], col: FACE, k: 0.5 },
    // paint: dark bare chest, inner ears, iris, pupil, mouth, cuff groove, toes
    { g: 'torso', paint: 1, c: [-10, 26, 0], r: [5, 8.5, 9.5], col: FACE },
    { g: 'ear', paint: 1, c: [-2.6, 57.6, 13], r: [2.4, 3.4, 3.4], col: PALE, m: 1 },
    { g: 'head', paint: 1, c: [-16.2, 47.6, 9.6], r: [2.8, 3.7, 3.6], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-17, 47.6, 10], r: [2, 2.7, 2.6], col: INK, m: 1 },
    { g: 'head', paint: 1, a: [-23, 37.8, 0], b: [-17, 37.6, 7], ra: 0.7, rb: 0.7, col: INK, m: 1 },
    { paint: 1, c: [-11.2, 2.8, 14.4], r: [2, 1.8, 1.9], col: PALE, m: 1 },
    { paint: 1, c: [-11.8, 2.8, 9], r: [2, 1.8, 1.9], col: PALE, m: 1 },
  ] };
})();
