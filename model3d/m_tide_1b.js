// tide_1b — the sea-drake as a lean wave-runner (stage b, ~90 units tall to the ear tips): longer legs, neck and tail, a smaller
// head with narrower confident eyes, and its new structure: one big swept back sail. Fin ears and the gold blade
// grow longer, the heart fluke becomes a crescent, the two shoulder stripes stay.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Same span as tide_1a / tide_1c.
(function () {
  const MAIN = '#2a74d0', BELLY = '#e2f5ff', FIN = '#55e6f5', GOLD = '#ffd04a', INK = '#10183a', CLAW = '#ffffff';
  // idle: head nod, fin-ear flick, the two sail crests fanning one after the other, whip-like tail wag in three segments
  const ANIM = {
    head: { piv: [-30, 68, 0], ax: 'z', amp: 0.08 }, ear: { piv: [-30, 80, 0], ax: 'z', amp: 0.14, f: 2, ph: 1, up: 'head' },
    sail: { piv: [-4, 50, 0], ax: 'z', amp: 0.09, ph: 0.4 }, sail2: { piv: [10, 49, 0], ax: 'z', amp: 0.13, ph: -0.4 },
    tail: { piv: [36, 40, 0], ax: 'y', amp: 0.24, ph: 0.6 }, tail2: { piv: [52, 44, 0], ax: 'y', amp: 0.28, up: 'tail' },
    tail3: { piv: [63, 56, 0], ax: 'y', amp: 0.32, ph: -0.6, up: 'tail2' },
    jaw: { piv: [-38, 70, 0], ax: 'z', amp: 0, up: 'head' }, // still in the idle loop, opens in the clips
  };
  // atk: rearing claw slash — springs up on the hind legs, near then far foreleg rake forward, jaws open, sail folded back, tail lashing
  const ATK = {
    torso: { piv: [24, 32, 0], ax: 'z', amp: -0.29 }, neck: { piv: [-18, 47, 0], ax: 'z', amp: 0.12, up: 'torso' }, head: { piv: [-30, 68, 0], ax: 'z', amp: 0.35, d: 0.02, up: 'neck' },
    jaw: { piv: [-38, 70, 0], ax: 'z', amp: 0.35, d: 0.02, up: 'head' }, ear: { piv: [-30, 80, 0], ax: 'z', amp: -0.25, d: 0.11, up: 'head' },
    fore: { piv: [-15, 38, 9], ax: 'z', amp: -0.75, alt: 1, up: 'torso' }, fore2: { piv: [-12, 20, 9.4], ax: 'z', amp: -0.85, alt: 1, up: 'fore', d: 0.05 },
    paw: { piv: [-17, 5, 9.4], ax: 'z', amp: 1.6, alt: 1, up: 'fore2', d: 0.05 },
    sail: { piv: [-4, 50, 0], ax: 'z', amp: -0.08, d: 0.07, up: 'torso' }, sail2: { piv: [10, 49, 0], ax: 'z', amp: -0.06, d: 0.14, up: 'torso' },
    tail: { piv: [36, 40, 0], ax: 'z', amp: 0.2, up: 'torso', d: 0.06 }, tail2: { piv: [52, 44, 0], ax: 'z', amp: -0.15, d: 0.11, up: 'tail' },
    tail3: { piv: [63, 56, 0], ax: 'z', amp: -0.2, d: 0.18, up: 'tail2' },
  };
  // cast: wave call — paws planted, roaring with the head thrown up, the sail fans open and the long tail arches over the back
  const CAST = {
    torso: { piv: [24, 32, 0], ax: 'z', amp: -0.065 },
    neck: { piv: [-18, 47, 0], ax: 'z', amp: -0.27, d: 0.03, up: 'torso' }, head: { piv: [-30, 68, 0], ax: 'z', amp: -0.3, d: 0.06, up: 'neck' }, jaw: { piv: [-38, 70, 0], ax: 'z', amp: 0.6, up: 'head', d: 0.07 },
    ear: { piv: [-30, 80, 0], ax: 'z', amp: 0.4, d: 0.12, up: 'head' },
    sail: { piv: [-4, 50, 0], ax: 'z', amp: 0.33, d: 0.07, up: 'torso' }, sail2: { piv: [10, 49, 0], ax: 'z', amp: 0.18, d: 0.15, up: 'torso' },
    tail: { piv: [36, 40, 0], ax: 'z', amp: 0.3, d: 0.05 }, tail2: { piv: [52, 44, 0], ax: 'z', amp: 0.25, d: 0.1, up: 'tail' },
    tail3: { piv: [63, 56, 0], ax: 'z', amp: 0.45, d: 0.17, up: 'tail2' },
  };
  for (const a of Object.values(ANIM)) a.bias = -a.amp * Math.sin(a.ph || 0); // phase 0 = the still pose
  globalThis.MODEL = { pad: 3, yaw: 0.62, pitch: 0.14, span: 80, cy: 76, cx: 8, anim: ANIM, atk: ATK, cast: CAST, parts: [
    // body, neck, head
    { g: 'torso', c: [10, 40, 0], r: [27, 11, 10.5], rot: [0, 0, -0.06], col: MAIN, k: 4 },
    { g: 'torso', c: [-15, 43, 0], r: [12.5, 14.5, 11.5], col: MAIN, k: 7 },
    { g: 'neck', a: [-19, 48, 0], b: [-29, 65, 0], ra: 8.6, rb: 6.6, col: MAIN, k: 5 },
    { g: 'neck', a: [-29, 65, 0], b: [-33, 72, 0], ra: 6.6, rb: 6.2, col: MAIN, k: 4 },
    { g: 'head', c: [-36, 75.5, 0], r: [12, 8.8, 8.6], rot: [0, 0, -0.1], col: MAIN, k: 4 },
    { g: 'head', a: [-42, 74, 0], b: [-60, 69.5, 0], ra: 6.4, rb: 3.6, col: MAIN, k: 4 },
    { g: 'jaw', a: [-38, 69.5, 0], b: [-56, 67, 0], ra: 4.6, rb: 2.4, col: MAIN, k: 2.5 },
    // longer fin ears and blade, narrower eyes with a light brow
    { g: 'ear', a: [-30, 80, 5], b: [-10, 98, 10.5], ra: 4, rb: 0.5, col: FIN, k: 1.6, m: 1 },
    { g: 'head', a: [-40, 82, 0], b: [-30, 100, 0], ra: 3, rb: 0.35, col: GOLD, k: 1 },
    { g: 'head', c: [-42, 76.5, 6.6], r: [4.8, 3.2, 2.8], rot: [0, 0, 0.12], col: '#ffffff', k: 0.5 },
    { g: 'head', a: [-48, 77.4, 6.6], b: [-36, 81.5, 8], ra: 1.4, rb: 2, col: MAIN, k: 1.2, m: 1 },
    // the new structure: a big swept double-crest sail (two membranes, each led by a pointed spine)
    { g: 'sail', c: [2.7, 67.7, 0], r: [9, 19, 1.5], rot: [0, 0, -0.6], col: FIN, k: 2 },
    { g: 'sail2', c: [19.3, 59.9, 0], r: [8, 15, 1.5], rot: [0, 0, -0.85], col: FIN, k: 2 },
    { g: 'sail', a: [-9, 50, 0], b: [14.7, 86.7, 0], ra: 2.8, rb: 0.4, col: FIN, k: 1.6 },
    { g: 'sail2', a: [7, 49, 0], b: [32.8, 71.8, 0], ra: 2.5, rb: 0.4, col: FIN, k: 1.6 },
    // long tail, crescent fluke
    { g: 'tail', a: [34, 40, 0], b: [52, 44, 0], ra: 8.6, rb: 6, col: MAIN, k: 5 },
    { g: 'tail2', a: [52, 44, 0], b: [63, 56, 0], ra: 6, rb: 4, col: MAIN, k: 4 },
    { g: 'tail3', a: [63, 56, 0], b: [67, 71, 0], ra: 4, rb: 2.8, col: MAIN, k: 3 },
    { g: 'tail3', a: [67, 71, 0], b: [66, 79, 0], ra: 2.8, rb: 2.2, col: MAIN, k: 2 },
    { g: 'tail3', c: [73.5, 89.5, 0], r: [4.4, 13, 1.8], rot: [0, 0, -0.62], col: FIN, k: 1.8 },
    { g: 'tail3', c: [61, 89.4, 0], r: [4, 11.5, 1.7], rot: [0, 0, 0.45], col: FIN, k: 1.8 },
    // long legs: shoulder/forearm, thigh/shin/hock, webbed paws with two claws
    { g: 'fore', a: [-15, 38, 9], b: [-12, 20, 9.4], ra: 7.8, rb: 4.8, col: MAIN, k: 4, m: 1 },
    { g: 'fore2', a: [-12, 20, 9.4], b: [-17, 5, 9.4], ra: 4.6, rb: 3.6, col: MAIN, k: 1.8, m: 1 },
    { g: 'paw', c: [-21, 2.8, 9.4], r: [6.6, 2.8, 4.6], col: FIN, k: 2, m: 1 },
    { g: 'paw', a: [-25, 2, 7.2], b: [-29, 0.8, 7.2], ra: 1.3, rb: 0.25, col: CLAW, k: 0.4, m: 1 },
    { g: 'paw', a: [-25, 2, 11.6], b: [-29, 0.8, 11.6], ra: 1.3, rb: 0.25, col: CLAW, k: 0.4, m: 1 },
    { c: [24, 32, 9], r: [10.5, 13, 7.4], rot: [0, 0, 0.3], col: MAIN, k: 5, m: 1 },
    { a: [27, 24, 9], b: [32, 13, 9], ra: 5.4, rb: 3.8, col: MAIN, k: 2.5, m: 1 },
    { a: [32, 13, 9], b: [27, 4, 9], ra: 3.8, rb: 3.5, col: MAIN, k: 1.6, m: 1 },
    { c: [23, 2.8, 9], r: [6.6, 2.8, 4.6], col: FIN, k: 2, m: 1 },
    { a: [19, 2, 7], b: [15, 0.8, 7], ra: 1.3, rb: 0.25, col: CLAW, k: 0.4, m: 1 },
    { a: [19, 2, 11.2], b: [15, 0.8, 11.2], ra: 1.3, rb: 0.25, col: CLAW, k: 0.4, m: 1 },
    // paint: underside / throat / jaw, legs repainted, eye, nostril, mouth, shoulder stripes
    { g: 'torso', paint: 1, c: [8, 30, 0], r: [30, 4.5, 9], col: BELLY },
    { g: 'neck', paint: 1, c: [-24, 54, 0], r: [8, 19, 8], rot: [0, 0, 0.4], col: BELLY },
    { g: 'jaw', paint: 1, c: [-48, 67, 0], r: [15, 3.4, 7.5], rot: [0, 0, 0.17], col: BELLY },
    { g: 'fore', paint: 1, a: [-15, 38, 9], b: [-12, 20, 9.4], ra: 8.3, rb: 5.3, col: MAIN, m: 1 },
    { paint: 1, c: [24, 32, 9], r: [11, 13.5, 7.9], rot: [0, 0, 0.3], col: MAIN, m: 1 },
    { g: 'head', paint: 1, c: [-43.6, 76.5, 9.2], r: [2.6, 2.9, 1.8], col: GOLD },
    { g: 'head', paint: 1, c: [-44.1, 76.5, 9.9], r: [0.8, 2.4, 1.4], col: INK },
    { g: 'head', paint: 1, c: [-44.8, 77.6, 9.8], r: [0.5, 0.5, 0.8], col: '#ffffff' },
    { g: 'head', paint: 1, c: [-59.5, 72, 2.4], r: [1, 0.7, 0.9], col: INK },
    { g: 'head', paint: 1, a: [-59, 68.3, 2.4], b: [-43, 70, 6.2], ra: 0.5, rb: 0.5, col: INK },
    { g: 'torso', paint: 1, a: [-3, 49, 11.6], b: [-7, 38, 12.4], ra: 2.3, rb: 1.6, col: FIN },
    { g: 'torso', paint: 1, a: [5, 50, 11.2], b: [1, 39, 11.8], ra: 2.3, rb: 1.6, col: FIN },
  ] };
  // built at natural size, scaled so the stage stands ~90 units (body ~60, ear tips / fluke ~92)
  const SC = 0.9;
  for (const p of globalThis.MODEL.parts) {
    if (p.c) { p.c = p.c.map((v) => v * SC); p.r = p.r.map((v) => v * SC); }
    else { p.a = p.a.map((v) => v * SC); p.b = p.b.map((v) => v * SC); p.ra *= SC; p.rb *= SC; }
    if (p.k != null) p.k *= SC;
  }
  for (const A of [ANIM, ATK, CAST]) for (const a of Object.values(A)) a.piv = a.piv.map((v) => v * SC);
})();
