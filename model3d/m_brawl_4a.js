// brawl_4a 小擂犊 — young of brawl_4x: a stocky bull calf whose hump is a small laced drum. Its two horns are still too short to
// beat it, so it uses the hard knob at the end of its tail. Stands square to its opponent, one front hoof pawing the ground.
// About 62 units tall. Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#b04a3a', DARK = '#3a2530', SKIN = '#f0dcb2', GOLD = '#e9ab3c', INK = '#1a1220', HOOF = '#5d4a50';
  const rest = (a) => ({ ...a, bias: -a.amp * Math.sin(a.ph || 0) });
  const NECK = [-2, 31, 0], TAIL = [39, 30, 0], TIP = [50, 45, 0], DRUM = [15, 34, 0], HOOFS = [3, 3, 0], HIP = [34, 20, 0],
    KNEE = [-13, 18, 10], SHO = [3, 23, 9], EAR = [-9, 38, 10], JAW = [-15, 27, 0];
  const anim = {
    head: { piv: NECK, ax: 'z', amp: 0.075 }, jaw: { piv: JAW, ax: 'z', amp: 0, up: 'head' },
    ear: { piv: EAR, ax: 'x', amp: 0.24, ph: 0.4, f: 2, up: 'head' },
    drum: { piv: DRUM, ax: 'z', amp: 0.035, f: 2 },
    paw: rest({ piv: SHO, ax: 'z', amp: 0.09, ph: -0.4 }), shin: rest({ piv: KNEE, ax: 'z', amp: 0.26, ph: -0.9, up: 'paw' }),
    tail: rest({ piv: TAIL, ax: 'z', amp: 0.2, ph: -0.4 }), tip: rest({ piv: TIP, ax: 'z', amp: 0.34, ph: -1.1, up: 'tail' }),
  };
  // atk: horn drive — weight back, then the whole calf tips forward over its front hoof, horns first, hind legs flying up behind
  const atk = {
    body: { piv: HOOFS, ax: 'z', amp: 0.4, wind: 0.05 },
    head: { piv: NECK, ax: 'z', amp: 0.2, up: 'body', d: 0.03, wind: 1.3 }, jaw: { piv: JAW, ax: 'z', amp: 0, up: 'head' },
    ear: { piv: EAR, ax: 'x', amp: -0.5, up: 'head', d: 0.1 },
    drum: { piv: DRUM, ax: 'z', amp: 0.12, up: 'body', d: 0.08 },
    paw: { piv: SHO, ax: 'z', amp: 0.5, up: 'body', d: 0.02, wind: 0.6 }, shin: { piv: KNEE, ax: 'z', amp: 0.55, up: 'paw', d: 0.05 },
    fhoof: { piv: HOOFS, ax: 'z', amp: 0 },
    hind: { piv: HIP, ax: 'z', amp: 0.6, up: 'body', d: 0.05, wind: 0.02 }, hock: { piv: [38, 12, 9], ax: 'z', amp: 0.5, up: 'hind', d: 0.09, wind: 0 },
    tail: { piv: TAIL, ax: 'z', amp: -0.5, up: 'body', d: 0.07 }, tip: { piv: TIP, ax: 'z', amp: -0.7, up: 'tail', d: 0.13 },
  };
  // cast: drum call — chest up, bellowing, while the tail knob swings over and raps the drum
  const cast = {
    body: { piv: HIP, ax: 'z', amp: -0.2 }, fleg: { piv: [3, 23, -9], ax: 'z', amp: -0.2, up: 'body', d: 0.03 }, fhoof: { piv: [2, 6, -9], ax: 'z', amp: 0.4, up: 'fleg', d: 0.04 },
    head: { piv: NECK, ax: 'z', amp: -0.32, up: 'body', d: 0.04 }, jaw: { piv: JAW, ax: 'z', amp: 0.5, up: 'head', d: 0.06, wind: 0 },
    ear: { piv: EAR, ax: 'x', amp: 0.5, up: 'head', d: 0.12 },
    paw: { piv: SHO, ax: 'z', amp: -0.55, up: 'body', d: 0.05 }, shin: { piv: KNEE, ax: 'z', amp: 0.35, up: 'paw', d: 0.1 },
    drum: { piv: DRUM, ax: 'z', amp: -0.1, up: 'body', d: 0.14 },
    tail: { piv: TAIL, ax: 'z', amp: 0.35, up: 'body', d: 0.02 }, tip: { piv: TIP, ax: 'z', amp: 0.5, up: 'tail', d: 0.08 },
  };
  // drum lacing: a zigzag over the top of the shell, between the two rims
  const D = [15, 42, 0], R = 14.6, on = (t, z) => [D[0] + R * Math.cos(t), D[1] + R * Math.sin(t), z];
  const lace = []; for (let i = 0; i < 6; i++) { const t = 0.35 + i * 0.44; lace.push({ g: 'drum', paint: 1, a: on(t, i % 2 ? 9 : -9), b: on(t + 0.44, i % 2 ? -9 : 9), ra: 1.1, rb: 1.1, col: GOLD }); }
  // leg length: everything above the hooves is lifted, the legs stretch in between
  const up = (v) => v && [v[0], v[1] + 6 * Math.max(0, Math.min(1, (v[1] - 4) / 14)), v[2]];
  const tall = (q) => (q.c ? { ...q, c: up(q.c) } : { ...q, a: up(q.a), b: up(q.b) });
  for (const clip of [anim, atk, cast]) for (const g in clip) clip[g].piv = up(clip[g].piv);
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 74, cx: 11, cy: 62, anim, atk, cast, parts: [
    // deep chest sloping to a lean rump
    { g: 'body', c: [8, 27, 0], r: [14, 13, 12], col: MAIN, k: 4 },
    { g: 'body', a: [14, 26, 0], b: [32, 25, 0], ra: 10.5, rb: 9.2, col: MAIN, k: 5 },
    // neck and head: broad skull, blunt muzzle, separate jaw
    { g: 'head', a: [0, 31, 0], b: [-11, 34, 0], ra: 10, rb: 9.5, col: MAIN, k: 4 },
    { g: 'head', c: [-14, 34.5, 0], r: [11, 10.5, 11], col: MAIN, k: 3 },
    { g: 'jaw', a: [-15, 27.5, 0], b: [-25, 24.6, 0], ra: 4.4, rb: 3.8, col: SKIN, k: 1 },
    { g: 'head', a: [-19, 31, 0], b: [-27, 29, 0], ra: 7.4, rb: 6.4, col: SKIN, k: 1.6 },
    // forelock
    { g: 'head', a: [-13, 44, 0], b: [-23.5, 41, 0], ra: 4.6, rb: 0.8, col: DARK, k: 0.7 },
    { g: 'head', c: [-13, 42.5, 0], r: [9, 4.4, 8.6], rot: [0, 0, 0.15], col: DARK, k: 0.6 },
    // short thick horns, ears below them
    { g: 'head', a: [-12, 41, 8], b: [-15, 45, 16.5], ra: 4, rb: 3.5, col: SKIN, k: 0.6, m: 1 },
    { g: 'head', a: [-15, 45, 16.5], b: [-21, 55, 17.5], ra: 3.5, rb: 0.9, col: SKIN, k: 1, m: 1 },
    { g: 'ear', c: [-5, 36.5, 15.5], r: [2, 3.8, 7], rot: [0.25, 0.35, 0], col: MAIN, k: 0.8, m: 1 },
    // eyes and brow
    { g: 'head', c: [-20.6, 36, 7], r: [2.9, 2.5, 3.1], col: '#ffffff', k: 0.4, m: 1 },
    { g: 'head', a: [-24.4, 36.8, 3.8], b: [-17.8, 40, 9.8], ra: 1.4, rb: 2.1, col: DARK, k: 0.5, m: 1 },
    // chest shag
    { g: 'body', a: [-4, 24, 0], b: [-9, 9, 0], ra: 6.4, rb: 1, col: DARK, k: 1 },
    { g: 'body', a: [1, 23, 5], b: [-1.5, 12.5, 5.5], ra: 5, rb: 0.9, col: DARK, k: 0.8, m: 1 },
    // far front leg, planted
    { g: 'body', a: [3, 23, -8], b: [3, 14, -9], ra: 6.8, rb: 5.2, col: MAIN, k: 2.5 },
    { g: 'fleg', a: [3, 14, -9], b: [2, 6, -9], ra: 5, rb: 4.4, col: DARK, k: 1 },
    { g: 'fhoof', a: [1, 4.4, -9], b: [-0.5, 2.6, -9], ra: 4.8, rb: 5, col: HOOF, k: 0.5 },
    // near front leg, raised to paw the ground
    { g: 'paw', a: SHO, b: KNEE, ra: 6.8, rb: 5.2, col: MAIN, k: 2.5 },
    { g: 'shin', a: KNEE, b: [-11.5, 10.5, 11], ra: 5, rb: 4.3, col: DARK, k: 1 },
    { g: 'shin', a: [-11, 9.4, 11], b: [-8.8, 7.4, 11], ra: 4.6, rb: 4.7, col: HOOF, k: 0.5 },
    // hind legs
    { g: 'hind', c: [32, 20.5, 6.5], r: [8.2, 10, 6], rot: [0, 0, 0.2], col: MAIN, k: 2, m: 1 },
    { g: 'hind', a: [34, 16, 8.5], b: [38, 12, 9], ra: 5.4, rb: 4.3, col: MAIN, k: 1.6, m: 1 },
    { g: 'hock', a: [38, 12, 9], b: [35, 5.8, 9], ra: 4.4, rb: 4, col: DARK, k: 1, m: 1 },
    { g: 'hock', a: [34, 4.4, 9], b: [32.6, 2.6, 9], ra: 4.6, rb: 4.8, col: HOOF, k: 0.5, m: 1 },
    // hump drum: shell, rims, taut skins
    { g: 'drum', c: D, r: [R, R, 15], col: DARK, k: 1.5 },
    { g: 'drum', c: [15, 42, 10.5], r: [14.6, 14.6, 2.6], col: GOLD, k: 0.4, m: 1 },
    { g: 'drum', c: [15, 42, 12.2], r: [11.8, 11.8, 2.4], col: SKIN, k: 0.3, m: 1 },
    // tail with its beater knob
    { g: 'tail', a: TAIL, b: TIP, ra: 3.2, rb: 2.3, col: MAIN, k: 2 },
    { g: 'tip', a: TIP, b: [49, 59, 0], ra: 2.3, rb: 2, col: MAIN, k: 1 },
    { g: 'tip', c: [48.6, 63, 0], r: [5.6, 5.6, 5.6], col: DARK, k: 0.4 },
    // paint
    { g: 'tip', paint: 1, c: [48.8, 59.6, 0], r: [7, 1.3, 7], col: GOLD },
    ...lace,
    // cloven hoof print on the drum skins
    { g: 'drum', paint: 1, a: [11.6, 37.5, 14], b: [13.2, 48, 14], ra: 3, rb: 1.2, col: MAIN, m: 1 },
    { g: 'drum', paint: 1, a: [18.4, 37.5, 14], b: [16.8, 48, 14], ra: 3, rb: 1.2, col: MAIN, m: 1 },
    { g: 'head', paint: 1, c: [-22, 35.8, 8.6], r: [2.2, 2.4, 2.4], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-22.9, 35.7, 8.9], r: [1.2, 2, 1.3], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-32.5, 31, 3], r: [2, 1.3, 1.5], col: INK, m: 1 },
    { g: 'jaw', paint: 1, c: [-21, 29.6, 0], r: [9, 2.2, 3.4], col: DARK },
    { g: 'head', paint: 1, c: [-13.6, 43, 12.6], r: [5.5, 5.5, 1.5], rot: [-0.45, 0, 0], col: GOLD, m: 1 },
    { g: 'ear', paint: 1, c: [-7.5, 36.3, 16], r: [2, 2.3, 5], rot: [0.25, 0.35, 0], col: DARK, m: 1 },
  ].map(tall) };
})();
