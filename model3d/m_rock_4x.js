// rock_4x 擎星岩猿 — planet guardian, the star-bearing titan: a colossal stone-armoured ape-bear in a knuckle-down gorilla
// stance. Huge stone-capped shoulders and gauntleted forearms (arms far thicker than the short legs), a barrel chest, a broad
// head sunk low between the shoulders under a heavy stone brow. One fist is planted on the ground, the other is raised in a
// flex and clutches the great gold star it caught. Cyan crystals grow from the back, the far shoulder and the gauntlets.
// About 136 units tall to the star's top point, ~130 wide on screen.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#4f3529', FACE = '#2e2420', PALE = '#d9c09c', PLATE = '#aaa192', PLATED = '#7f776a', CRYS = '#5ff0ff', STAR = '#ffe27a',
    INK = '#10183a', GOLD = '#ffcf45';
  const add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  // a crystal = a near-prismatic shaft with a short pointed tip (reads as a gem, not a spike)
  const xtal = (a, b, ra) => { const p = add(a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], 0.72);
    return [{ a, b: p, ra, rb: ra * 0.9, col: CRYS, k: 0.5 }, { a: p, b, ra: ra * 0.9, rb: 0.5, col: CRYS, k: 0.4 }]; };
  // the star: five points in the screen plane (screen-right axis SX, up axis y)
  const S = [10, 118, 64], SX = [0.814, 0, 0.581];
  const star = [0, 1, 2, 3, 4].map((i) => { const a = Math.PI / 2 + (i * 2 * Math.PI) / 5, d = add([0, Math.sin(a), 0], SX, Math.cos(a));
    return { g: 'star', a: add(S, d, 3), b: add(S, d, 17.5), ra: 6.4, rb: 0.6, col: STAR, k: 1 }; });
  // idle motion; rest(): with a phase offset, the bias keeps PHASE=0 at the still pose
  const rest = (a) => ({ ...a, bias: -a.amp * Math.sin(a.ph || 0) });
  // the raised arm flexes and rocks the star, the head nods with a growling jaw; the planted arm and the legs stay put
  const anim = {
    head: { piv: [-15, 75, 0], ax: 'z', amp: 0.07 },
    jaw: rest({ piv: [-28, 64, 0], ax: 'z', amp: 0.1, ph: -0.5, up: 'head' }),
    ear: { piv: [-17, 82.5, 12], ax: 'x', amp: 0.25, f: 2, up: 'head' },
    arm: { piv: [-2, 77, 32], ax: 'x', amp: 0.05 },
    fore: rest({ piv: [16, 74, 60], ax: 'z', amp: 0.08, ph: -0.2, up: 'arm' }),
    star: rest({ piv: [11, 104, 63], ax: 'z', amp: 0.15, ph: -0.3, up: 'fore' }),
  };
  // attack: the overhead star hammer — the raised arm swings round and brings the caught star down in front, weight on the planted fist
  const atk = {
    torso: { piv: [4, 40, 0], ax: 'z', amp: 0.2 },
    head: { piv: [-15, 75, 0], ax: 'z', amp: -0.1, up: 'torso', d: 0.04 }, jaw: { piv: [-28, 64, 0], ax: 'z', amp: 0.35, up: 'head', d: 0.06 },
    ear: { piv: [-17, 82.5, 12], ax: 'x', amp: 0.4, up: 'head', d: 0.13 },
    arm: { piv: [-2, 77, 32], ax: 'y', amp: -1.64, up: 'torso', d: 0.02 },
    fore: { piv: [16, 74, 60], ax: 'x', amp: 1.75, up: 'arm', d: 0.05 },
    star: { piv: [11, 104, 63], ax: 'z', amp: 0.3, d: 0.08, up: 'fore' },
  };
  // cast: titan's roar — chest up, head thrown back with open jaws, the far fist torn off the ground and raised beside the star
  const cast = {
    torso: { piv: [4, 40, 0], ax: 'z', amp: -0.2 },
    head: { piv: [-15, 75, 0], ax: 'z', amp: -0.3, d: 0.06, up: 'torso' }, jaw: { piv: [-28, 64, 0], ax: 'z', amp: 0.45, d: 0.03, up: 'head' },
    ear: { piv: [-17, 82.5, 12], ax: 'x', amp: 0.4, up: 'head', d: 0.15 },
    farm: { piv: [-2, 76, -32], ax: 'z', amp: -0.69, d: 0.03, up: 'torso' }, ffore: { piv: [-12, 46, -44], ax: 'z', amp: -2.8, up: 'ftwist', d: 0.06, wind: 0.16 },
    ftwist: { piv: [-12, 46, -44], ax: 'y', amp: 1.35, d: 0.04, up: 'fturn' }, fturn: { piv: [-12, 46, -44], ax: 'z', amp: 0.87, d: 0.06, up: 'farm' }, // brings the fist up across the chest, not out past the frame
    arm: { piv: [-2, 77, 32], ax: 'x', amp: 0.1, up: 'torso', d: 0.05 },
    fore: { piv: [16, 74, 60], ax: 'z', amp: 0.5, up: 'arm', d: 0.11 }, star: { piv: [11, 104, 63], ax: 'z', amp: 0.6, up: 'fore', d: 0.14 },
  };
  globalThis.MODEL = { pad: 8, yaw: 0.62, pitch: 0.14, span: 74, cy: 62, cx: 11, anim, atk, cast, parts: [
    // body: pelvis, barrel chest, wide chest yoke, back hump, shoulder masses
    { c: [6, 38, 0], r: [17, 13, 19], col: MAIN, k: 3 },
    { g: 'torso', c: [-4, 56, 0], r: [22, 22, 25], col: MAIN, k: 7 },
    { g: 'torso', c: [-5, 72, 0], r: [19, 14, 31], col: MAIN, k: 7 },
    { g: 'torso', c: [8, 80, 0], r: [17, 12, 22], col: MAIN, k: 7 },
    { g: 'torso', c: [-2, 76, 31], r: [13, 13, 13], col: MAIN, k: 5, m: 1 },
    // big head sunk low and forward, pale bear-ape muzzle and jaw, dark nose, small round ears
    { g: 'head', c: [-27.5, 74.5, 0], r: [14.5, 13.5, 15], col: MAIN, k: 4 },
    { g: 'head', c: [-40, 67.5, 0], r: [8.5, 6.8, 9.5], col: PALE, k: 2 },
    { g: 'jaw', c: [-35, 62, 0], r: [8.5, 4, 8.5], col: PALE, k: 2 },
    { g: 'head', c: [-48, 70.5, 0], r: [2.6, 2.2, 4], col: FACE, k: 1 },
    { g: 'ear', c: [-17, 86, 12.5], r: [3.8, 4.2, 2.6], col: MAIN, k: 1.5, m: 1 },
    // eyes under one heavy stone brow bar, hanging fangs
    { g: 'head', c: [-37, 77, 7], r: [5, 3.8, 3.4], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-43, 81, 0], b: [-34, 83.6, 13], ra: 3.4, rb: 3.9, col: PLATED, k: 0.8, m: 1 },
    { g: 'head', a: [-45, 64, 4.4], b: [-46, 58.4, 4.6], ra: 1.5, rb: 0.2, col: '#ffffff', k: 0.4, m: 1 },
    // stone pauldrons (near one two-layered)
    { g: 'torso', c: [-1, 78, 42], r: [12, 5, 9], rot: [0.95, 0, 0], col: PLATED, k: 0.5 },
    { g: 'torso', c: [-2, 86, 33], r: [14, 6.5, 13], rot: [0.45, 0, 0], col: PLATE, k: 0.6 },
    { g: 'torso', c: [-3, 79, -37], r: [13, 6, 12], rot: [-0.75, 0, 0.25], col: PLATE, k: 0.6 },
    // back armour: stone slabs down the spine
    { g: 'torso', c: [16, 88, 0], r: [12, 4, 15], rot: [0, 0, -0.5], col: PLATE, k: 0.6 },
    { g: 'torso', c: [24, 72, 0], r: [10, 4, 14], rot: [0, 0, -1.05], col: PLATE, k: 0.6 },
    // crystal cluster on the back
    ...[...xtal([10, 88, 0], [16, 116, 0], 6), ...xtal([14, 86, 9], [28, 106, 14], 4.8), ...xtal([14, 86, -9], [26, 108, -14], 4.8)].map((p) => ({ ...p, g: 'torso' })),
    // near arm raised in a flex: upper arm out level, stone-gauntleted forearm up, fist clutching the star
    { g: 'arm', a: [-2, 77, 32], b: [16, 74, 60], ra: 12, rb: 10.5, col: MAIN, k: 5 },
    { g: 'fore', a: [16, 74, 60], b: [12, 98, 63], ra: 9.5, rb: 10.5, col: MAIN, k: 3 },
    { g: 'fore', a: [15.6, 78, 61], b: [12.6, 95, 63], ra: 10, rb: 13.8, col: PLATE, k: 0.8 },
    { g: 'fore', c: [11, 104, 63], r: [9.5, 8.5, 9.5], col: FACE, k: 1.2 },
    ...xtal([20, 84, 72], [32, 92, 84], 3.6).map((p) => ({ ...p, g: 'fore' })),
    { g: 'star', c: S, r: [9, 9, 9], col: STAR, k: 0.5 }, ...star,
    // far arm planted: upper arm, stone-gauntleted forearm, knuckles on the ground
    { g: 'farm', a: [-2, 76, -32], b: [-12, 46, -44], ra: 12.5, rb: 11.5, col: MAIN, k: 5 },
    { g: 'ffore', a: [-12, 46, -44], b: [-20, 18, -42], ra: 10, rb: 11, col: MAIN, k: 3 },
    { g: 'ffore', a: [-13, 42, -44], b: [-18.5, 25, -42.5], ra: 10.5, rb: 14.2, col: PLATE, k: 0.8 },
    { g: 'ffore', c: [-22, 10, -41], r: [12.5, 10, 12.5], col: FACE, k: 1.5 },
    ...xtal([-18, 36, -42], [-36, 48, -52], 3.8).map((p) => ({ ...p, g: 'ffore' })),
    ...xtal([-6, 80, -40], [-8, 100, -58], 4.4).map((p) => ({ ...p, g: 'farm' })),
    // short thick legs, dark feet
    { a: [8, 36, 14], b: [2, 18, 18], ra: 12, rb: 10.5, col: MAIN, k: 4, m: 1 },
    { a: [2, 18, 18], b: [0, 6, 19], ra: 10.5, rb: 9.5, col: MAIN, k: 3, m: 1 },
    { c: [-5, 4.2, 19], r: [13, 4.6, 10], col: FACE, k: 2, m: 1 },
    // paint: dark bare chest, iris, pupil, mouth, dark stone cuffs on the gauntlets, knuckle grooves, toes
    { g: 'torso', paint: 1, c: [-24, 58, 0], r: [8, 14, 19], col: FACE },
    { g: 'head', paint: 1, c: [-41.2, 77.2, 8.6], r: [2.7, 2.7, 2.6], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-41.9, 77.2, 9], r: [1.3, 1.7, 1.4], col: INK, m: 1 },
    { g: 'head', paint: 1, a: [-47, 63.4, 0], b: [-39, 62.6, 7.6], ra: 0.9, rb: 0.9, col: INK, m: 1 },
    { g: 'fore', paint: 1, c: [13, 93, 62.8], r: [15, 1.8, 15], col: PLATED },
    { g: 'ffore', paint: 1, c: [-17.8, 27, -42.7], r: [15.5, 1.8, 15.5], rot: [0, 0, -0.315], col: PLATED },
    { g: 'ffore', paint: 1, a: [-32.6, 5, -34.8], b: [-32.6, 14, -34.8], ra: 0.8, rb: 0.8, col: INK },
    { g: 'ffore', paint: 1, a: [-34.2, 5, -41.5], b: [-34.2, 14, -41.5], ra: 0.8, rb: 0.8, col: INK },
    { paint: 1, c: [-17, 3, 23], r: [2.6, 2.4, 2.6], col: PALE, m: 1 },
    { paint: 1, c: [-17, 3, 15], r: [2.6, 2.4, 2.6], col: PALE, m: 1 },
  ] };
})();
