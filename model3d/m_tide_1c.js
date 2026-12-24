// tide_1c — the sea-drake as a sea-dragon lord (stage c, ~125 units tall), REARING on its hind legs with the tail
// as a third support, forelegs raised and reaching, claws out. The back sail of 1b has grown into a pair of
// spread sail-fins (long swept cyan panels fanned out behind the shoulders); new major structure: a pearl wave-mane
// down the back of the neck. The gold blade became two swept horns, the fluke a great crescent, the two cyan
// shoulder stripes stay. Narrow eyes under a heavy brow.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Same span as tide_1a / tide_1b.
(function () {
  const MAIN = '#2264c6', BELLY = '#dff2ff', FIN = '#55e6f5', PEARL = '#f2fdff', GOLD = '#ffcf45', INK = '#0e1534', CLAW = '#ffffff';
  const SC = 0.9; // the pose is built at natural size and scaled to ~125 units
  const parts = [], add = (...p) => parts.push(...p);
  const T = 2.083; // torso axis: from the hips (20.7, 35.9) up to the chest (-8.7, 88.1)
  // spread sail-fins: long swept panels fanned out behind the shoulders, each led by a pointed spine.
  // Near fin: three panels; far fin: two panels showing between them.
  function panel(bx, by, th, L, w, z, arm, g) {
    const ux = -Math.sin(th), uy = Math.cos(th);
    add({ g, c: [bx + ux * L * 0.5, by + uy * L * 0.5, z], r: [w, L * 0.5, 1.2], rot: [0, 0, th], col: FIN, k: 1.8 });
    add({ g, a: [bx, by, z], b: [bx + ux * (L + 5), by + uy * (L + 5), z], ra: arm ? 3.4 : 2.2, rb: 0.35, col: arm ? MAIN : FIN, k: 1.4 });
  }
  panel(24, 88, -0.5, 48, 9, -11, 0, 'finF1'); panel(30, 80, -1.1, 42, 8, -11, 0, 'finF2'); // far fin
  add(
    // rearing body: torso along the hips→chest axis, chest, S-neck, head
    { g: 'torso', c: [6, 62, 0], r: [30, 15.5, 15], rot: [0, 0, T], col: MAIN, k: 4 },
    { g: 'torso', c: [-6, 84, 0], r: [15, 17, 14.5], col: MAIN, k: 7 },
    { g: 'torso', a: [-8, 94, 0], b: [-14, 110, 0], ra: 11, rb: 8.6, col: MAIN, k: 5 },
    { g: 'torso', a: [-14, 110, 0], b: [-22, 118, 0], ra: 8.6, rb: 8, col: MAIN, k: 4 },
    { g: 'head', c: [-28, 121, 0], r: [13, 9.5, 9.5], rot: [0, 0, -0.05], col: MAIN, k: 4 },
    { g: 'head', a: [-34, 120, 0], b: [-55, 117, 0], ra: 7, rb: 4, col: MAIN, k: 4 },
    { g: 'jaw', a: [-30, 114, 0], b: [-51, 112, 0], ra: 5.2, rb: 2.6, col: MAIN, k: 2.5 },
    // two swept gold horns, narrow eye, heavy brow
    { g: 'head', a: [-30, 128, 4.6], b: [-2, 140, 10], ra: 3.3, rb: 0.4, col: GOLD, k: 1, m: 1 },
    { g: 'head', c: [-34, 122, 6.8], r: [4.8, 2.9, 2.6], rot: [0, 0, 0.15], col: '#ffffff', k: 0.5 },
    { g: 'head', a: [-40.5, 122.5, 6.6], b: [-26, 128.5, 8.4], ra: 1.7, rb: 2.8, col: MAIN, k: 1.4, m: 1 },
    // new: pearl wave-mane — a crest along the back of the neck breaking into three swept points
    { g: 'torso', c: [-4, 110, 0], r: [18, 7.5, 6], rot: [0, 0, -1.03], col: PEARL, k: 2 },
    { g: 'mane1', a: [-12, 124, 1], b: [12, 132, 3], ra: 6.2, rb: 0.6, col: PEARL, k: 2 },
    { g: 'mane2', a: [-3, 112, 2], b: [20, 113, 4], ra: 5.8, rb: 0.6, col: PEARL, k: 2 },
    { g: 'mane3', a: [2, 99, 1], b: [22, 92, 3], ra: 5.2, rb: 0.6, col: PEARL, k: 2 },
    // raised forelegs reaching forward, claws out (near one higher)
    { g: 'armN', a: [-6, 84, 12], b: [-24, 90, 13], ra: 7.6, rb: 5, col: MAIN, k: 4 },
    { g: 'armN', a: [-24, 90, 13], b: [-38, 98, 13], ra: 5, rb: 4, col: MAIN, k: 2 },
    { g: 'armN', c: [-42.5, 99.5, 13], r: [6, 3.2, 5], rot: [0, 0, -0.35], col: FIN, k: 2 },
    { g: 'armN', a: [-46, 99, 11], b: [-52, 95.5, 11], ra: 1.6, rb: 0.3, col: CLAW, k: 0.4 },
    { g: 'armN', a: [-46, 99, 15], b: [-52, 95.5, 15], ra: 1.6, rb: 0.3, col: CLAW, k: 0.4 },
    { g: 'armF', a: [-6, 80, -12], b: [-22, 80, -13], ra: 7.6, rb: 5, col: MAIN, k: 4 },
    { g: 'armF', a: [-22, 80, -13], b: [-35, 87, -13], ra: 5, rb: 4, col: MAIN, k: 2 },
    { g: 'armF', c: [-39.5, 88, -13], r: [6, 3.2, 5], rot: [0, 0, -0.35], col: FIN, k: 2 },
    { g: 'armF', a: [-43, 87.5, -15], b: [-49, 84, -15], ra: 1.6, rb: 0.3, col: CLAW, k: 0.4 },
    // planted hind legs: big haunch, knee forward, hock back, webbed paw
    { c: [14, 32, 11], r: [11, 17, 9.5], rot: [0, 0, 0.6], col: MAIN, k: 6, m: 1 },
    { a: [6, 24, 11.5], b: [22, 11, 11.5], ra: 6.6, rb: 4.8, col: MAIN, k: 3, m: 1 },
    { a: [22, 11, 11.5], b: [16, 3, 11.5], ra: 4.8, rb: 4.4, col: MAIN, k: 2, m: 1 },
    { c: [10, 3.4, 11.5], r: [9, 3.6, 6.4], col: FIN, k: 2, m: 1 },
    { a: [3.5, 2.6, 8.6], b: [-2, 0.9, 8.6], ra: 1.8, rb: 0.3, col: CLAW, k: 0.4, m: 1 },
    { a: [3.5, 2.6, 14.4], b: [-2, 0.9, 14.4], ra: 1.8, rb: 0.3, col: CLAW, k: 0.4, m: 1 },
    // tail: down to the ground as a third support, then up into a great crescent fluke
    { a: [24, 36, 0], b: [40, 20, 0], ra: 11, rb: 8, col: MAIN, k: 5 },
    { a: [40, 20, 0], b: [56, 12, 0], ra: 8, rb: 6, col: MAIN, k: 4 },
    { g: 'tail', a: [56, 12, 0], b: [68, 18, 0], ra: 6, rb: 4.4, col: MAIN, k: 3 },
    { g: 'tail2', a: [68, 18, 0], b: [74, 30, 0], ra: 4.4, rb: 3.2, col: MAIN, k: 2 },
    { g: 'tail2', c: [83.6, 44, 0], r: [5.5, 17, 2.2], rot: [0, 0, -0.6], col: FIN, k: 2 },
    { g: 'tail2', c: [67.5, 43.5, 0], r: [5, 15, 2.1], rot: [0, 0, 0.45], col: FIN, k: 2 },
  );
  panel(10, 88, -0.18, 54, 10, 11, 0, 'finN1'); panel(15, 82, -0.8, 50, 9, 11, 0, 'finN2'); panel(20, 74, -1.4, 40, 7.5, 11, 0, 'finN3'); // near fin
  add(
    // paint: belly along the front of the rearing torso, chest, throat, jaw; legs repainted; eye, nostril, mouth, stripes
    { g: 'torso', paint: 1, c: [-3.7, 57, 0], r: [27, 6, 13], rot: [0, 0, T], col: BELLY },
    { g: 'torso', paint: 1, c: [-16, 86, 0], r: [6, 14, 11], col: BELLY },
    { g: 'torso', paint: 1, c: [-22, 101, 0], r: [6, 15, 7], rot: [0, 0, 0.42], col: BELLY },
    { g: 'jaw', paint: 1, c: [-43, 111.5, 0], r: [13, 3, 7], rot: [0, 0, 0.1], col: BELLY },
    { g: 'armN', paint: 1, a: [-6, 84, 12], b: [-24, 90, 13], ra: 8.1, rb: 5.5, col: MAIN },
    { paint: 1, c: [14, 32, 11], r: [11.5, 17.5, 10], rot: [0, 0, 0.6], col: MAIN, m: 1 },
    { g: 'head', paint: 1, c: [-35.8, 122, 9.1], r: [2.5, 2.5, 1.8], col: GOLD },
    { g: 'head', paint: 1, c: [-36.3, 122, 9.8], r: [0.7, 2.1, 1.4], col: INK },
    { g: 'head', paint: 1, c: [-54.5, 119.8, 2.6], r: [1.2, 0.8, 1], col: INK },
    { g: 'head', paint: 1, a: [-53.5, 115, 2.6], b: [-34, 116.4, 7.6], ra: 0.6, rb: 0.6, col: INK },
    { g: 'torso', paint: 1, a: [2, 94, 13.6], b: [3, 80, 14.8], ra: 2.6, rb: 1.9, col: FIN },
    { g: 'torso', paint: 1, a: [10, 92, 12.6], b: [10, 78, 13.8], ra: 2.6, rb: 1.9, col: FIN },
  );
  for (const p of parts) {
    if (p.c) { p.c = p.c.map((v) => v * SC); p.r = p.r.map((v) => v * SC); }
    else { p.a = p.a.map((v) => v * SC); p.b = p.b.map((v) => v * SC); p.ra *= SC; p.rb *= SC; }
    if (p.k != null) p.k *= SC;
  }
  // idle: head nod, mane points rippling downwards, forelegs pawing in turn, sail-fins beating (y) while their panels
  // fan open and shut (z), and the raised end of the tail wagging; hind legs and the ground part of the tail stay planted
  const ANIM = {
    head: { piv: [-18, 114, 0], ax: 'z', amp: 0.07 },
    mane1: { piv: [-10, 124, 1], ax: 'z', amp: 0.12, ph: 0.5 }, mane2: { piv: [-1, 112, 2], ax: 'z', amp: 0.14, ph: -0.2 }, mane3: { piv: [4, 99, 1], ax: 'z', amp: 0.14, ph: -0.9 },
    armN: { piv: [-8, 84, 12], ax: 'z', amp: 0.1, ph: 0.4 }, armF: { piv: [-8, 80, -12], ax: 'z', amp: -0.1, ph: 0.4 },
    wingN: { piv: [14, 82, 11], ax: 'y', amp: -0.2 }, wingF: { piv: [26, 84, -11], ax: 'y', amp: 0.2 },
    finN1: { piv: [10, 88, 11], ax: 'z', amp: 0.06, up: 'wingN' }, finN2: { piv: [15, 82, 11], ax: 'z', amp: -0.05, up: 'wingN' }, finN3: { piv: [20, 74, 11], ax: 'z', amp: -0.08, up: 'wingN' },
    finF1: { piv: [24, 88, -11], ax: 'z', amp: 0.12, up: 'wingF' }, finF2: { piv: [30, 80, -11], ax: 'z', amp: -0.06, up: 'wingF' },
    tail: { piv: [57, 12, 0], ax: 'y', amp: 0.28, ph: 0.6 }, tail2: { piv: [68, 18, 0], ax: 'y', amp: 0.36, up: 'tail' },
    jaw: { piv: [-30, 115, 0], ax: 'z', amp: 0, up: 'head' }, // still in the idle loop, opens in the clips
  };
  // atk: double claw rake — leans back with the claws up, then the whole upper body crashes forward, both forelegs raking down,
  // jaws open, sail-fins thrown up and back, tail lashing; hind legs planted
  const ATK = {
    torso: { piv: [19, 38, 0], ax: 'z', amp: 0.42 }, head: { piv: [-18, 114, 0], ax: 'z', amp: -0.12, d: 0.02, up: 'torso' },
    jaw: { piv: [-30, 115, 0], ax: 'z', amp: 0.4, d: 0.02, up: 'head' },
    mane1: { piv: [-10, 124, 1], ax: 'z', amp: -0.3, d: 0.04, up: 'torso' }, mane2: { piv: [-1, 112, 2], ax: 'z', amp: -0.3, d: 0.1, up: 'torso' }, mane3: { piv: [4, 99, 1], ax: 'z', amp: -0.3, d: 0.15, up: 'torso' },
    armN: { piv: [-8, 84, 12], ax: 'z', amp: 0.55, up: 'torso', d: 0.03 }, armF: { piv: [-8, 80, -12], ax: 'z', amp: 0.35, d: 0.1, up: 'torso' },
    wingN: { piv: [14, 82, 11], ax: 'z', amp: -0.25, up: 'torso', d: 0.05 }, wingF: { piv: [26, 84, -11], ax: 'z', amp: -0.25, up: 'torso', d: 0.05 },
    finN1: { piv: [10, 88, 11], ax: 'z', amp: -0.2, up: 'wingN', d: 0.08 }, finN2: { piv: [15, 82, 11], ax: 'z', amp: 0, up: 'wingN' }, finN3: { piv: [20, 74, 11], ax: 'z', amp: 0.2, up: 'wingN', d: 0.14 },
    finF1: { piv: [24, 88, -11], ax: 'z', amp: 0, up: 'wingF' }, finF2: { piv: [30, 80, -11], ax: 'z', amp: 0, up: 'wingF' },
    tail: { piv: [57, 12, 0], ax: 'z', amp: 0.25 }, tail2: { piv: [68, 18, 0], ax: 'z', amp: -0.6, d: 0.16, up: 'tail' },
  };
  // cast: tidal roar — chest out, head thrown up with open jaws, forelegs flung apart, sail-fins swung wide open, mane flared, tail raised
  const CAST = {
    torso: { piv: [19, 38, 0], ax: 'z', amp: -0.18 }, head: { piv: [-18, 114, 0], ax: 'z', amp: -0.4, up: 'torso', d: 0.06 },
    jaw: { piv: [-30, 115, 0], ax: 'z', amp: 0.6, up: 'head', d: 0.07 },
    mane1: { piv: [-10, 124, 1], ax: 'z', amp: 0.12, d: 0.02, up: 'torso' }, mane2: { piv: [-1, 112, 2], ax: 'z', amp: 0.15, d: 0.09, up: 'torso' }, mane3: { piv: [4, 99, 1], ax: 'z', amp: 0.15, d: 0.14, up: 'torso' },
    armN: { piv: [-8, 84, 12], ax: 'z', amp: 0.45, up: 'torso' }, armF: { piv: [-8, 80, -12], ax: 'z', amp: -0.1, up: 'torso' },
    wingN: { piv: [14, 82, 11], ax: 'y', amp: -0.65, up: 'torso', d: 0.04 }, wingF: { piv: [26, 84, -11], ax: 'y', amp: 0.1, up: 'torso', d: 0.04 },
    finN1: { piv: [10, 88, 11], ax: 'z', amp: -0.12, up: 'wingN', d: 0.07 }, finN2: { piv: [15, 82, 11], ax: 'z', amp: 0.1, d: 0.11, up: 'wingN' }, finN3: { piv: [20, 74, 11], ax: 'z', amp: -0.3, d: 0.16, up: 'wingN' },
    finF1: { piv: [24, 88, -11], ax: 'z', amp: 0.05, up: 'wingF', d: 0.07 }, finF2: { piv: [30, 80, -11], ax: 'z', amp: -0.15, up: 'wingF', d: 0.16 },
    tail: { piv: [57, 12, 0], ax: 'z', amp: 0.35 }, tail2: { piv: [68, 18, 0], ax: 'z', amp: 0.1, d: 0.14, up: 'tail' },
  };
  for (const A of [ATK, CAST]) for (const a of Object.values(A)) a.piv = a.piv.map((v) => v * SC);
  for (const a of Object.values(ANIM)) { a.piv = a.piv.map((v) => v * SC); a.bias = -a.amp * Math.sin(a.ph || 0); } // phase 0 = the still pose
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 80, cy: 76, cx: 8, anim: ANIM, atk: ATK, cast: CAST, parts };
})();
