// bolt_1c 霆闪皇 — lightning-rod stoat, stage c: the thunder emperor rears upright on powerful legs, deep chest, clawed
// forearms held forward; a gold-and-violet lightning mane pours down its neck, a gold lightning horn crowns the brow,
// and the rod-tail has grown into a huge zigzag blade.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#2f3a8f', DARK = '#1c2360', BELLY = '#e6ebff', VOLT = '#ffe03a', VIO = '#8a5cf0', GOLD = '#ffc22e', INK = '#10183a', MOUTH = '#8a2348';
  // ---- helpers: flat blades (locks, feathers, fins), stripe decals ----
  const dir = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); return { L, az: Math.atan2(dy, dx), ay: -Math.asin(dz / L) }; };
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const X = (o, e) => Object.assign(o, e || {});
  const blade = (a, b, w, th, col, e) => { const d = dir(a, b); return X({ c: mid(a, b), r: [d.L / 2, w, th], rot: [0, d.ay, d.az], col, k: 0.8 }, e); };
  const stripe = (a, b, w, zc, zr, col, e) => { const dx = b[0] - a[0], dy = b[1] - a[1]; return X({ paint: 1, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, zc], r: [Math.hypot(dx, dy) / 2 + w * 0.5, w, zr], rot: [0, 0, Math.atan2(dy, dx)], col, m: 1 }, e); };
  const P = [
    // torso, deep chest, neck, head, muzzle, jaw
    { g: 'torso', c: [5, 60, 0], r: [15, 24, 13], rot: [0, 0, 0.12], col: MAIN, k: 4 },
    { g: 'torso', c: [-3, 77, 0], r: [14, 14, 13], col: MAIN, k: 8 },
    { g: 'torso', a: [-4, 86, 0], b: [-10, 98, 0], ra: 8.6, rb: 7.4, col: MAIN, k: 6 },
    { g: 'head', c: [-14, 103, 0], r: [11, 9, 9], rot: [0, 0, -0.1], col: MAIN, k: 5 },
    { g: 'head', a: [-21, 102, 0], b: [-37, 98, 0], ra: 6.6, rb: 3.6, col: MAIN, k: 4 },
    { g: 'jaw', a: [-17, 97, 0], b: [-33, 95, 0], ra: 4.8, rb: 2.4, col: MAIN, k: 3 },
    // gold lightning horn
    { g: 'head', a: [-20, 109, 0], b: [-21, 118, 0], ra: 3.4, rb: 2.6, col: GOLD, k: 0.8 },
    { g: 'head', a: [-21, 118, 0], b: [-15, 118, 0], ra: 2.6, rb: 2, col: GOLD, k: 0.5 },
    { g: 'head', a: [-15, 118, 0], b: [-14, 132, 0], ra: 2, rb: 0.3, col: GOLD, k: 0.5 },
    // swept ears (violet inner painted below)
    { g: 'head', a: [-10, 108, 5], b: [4, 121, 8.5], ra: 3.8, rb: 0.5, col: MAIN, k: 1.8, m: 1 },
    // mane: a gold cowl framing the head, jagged lightning points along its rear edge, violet points beneath
    { g: 'mane', a: [6, 104, 4], b: [24, 108, 8], ra: 3.6, rb: 0.3, col: VIO, k: 0.6, m: 1 },
    { g: 'mane', a: [8, 90, 6], b: [24, 82, 12], ra: 3.6, rb: 0.3, col: VIO, k: 0.6, m: 1 },
    { g: 'torso', c: [-5, 96, 0], r: [12.5, 16, 13.5], rot: [0, 0, -0.35], col: GOLD, k: 1 },
    { g: 'mane', a: [2, 108, 0], b: [16, 118, 0], ra: 5, rb: 0.4, col: GOLD, k: 1 },
    { g: 'mane', a: [6, 99, 0], b: [24, 100, 0], ra: 5.4, rb: 0.4, col: GOLD, k: 1 },
    { g: 'mane', a: [6, 89, 0], b: [22, 80, 0], ra: 5, rb: 0.4, col: GOLD, k: 1 },
    { g: 'mane', a: [2, 102, 8], b: [16, 102, 16], ra: 4.4, rb: 0.4, col: GOLD, k: 1, m: 1 },
    { g: 'mane', a: [2, 90, 9], b: [14, 80, 17], ra: 4.4, rb: 0.4, col: GOLD, k: 1, m: 1 },
    { g: 'bib', a: [-12, 86, 8], b: [-18, 74, 12], ra: 4, rb: 0.4, col: GOLD, k: 1, m: 1 },
    // eyes: narrow, heavy brow; fangs
    { g: 'head', c: [-19, 104, 6.6], r: [4.1, 2.8, 2.8], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-25.5, 105.2, 6.8], b: [-12, 109.5, 8.4], ra: 1.6, rb: 2.8, col: DARK, k: 1.2, m: 1 },
    { g: 'head', a: [-31, 95, 3], b: [-31.3, 91.4, 3.2], ra: 1.2, rb: 0.2, col: '#ffffff', k: 0.4, m: 1 },
    // powerful legs: thigh, shin, metatarsus, foot, gold claws
    { c: [9, 40, 10], r: [11, 15, 8], rot: [0, 0, -0.35], col: MAIN, k: 5, m: 1 },
    { a: [13, 30, 10], b: [8, 12, 10], ra: 6, rb: 4, col: MAIN, k: 3, m: 1 },
    { a: [8, 12, 10], b: [3, 4.5, 10], ra: 4, rb: 3.6, col: MAIN, k: 2, m: 1 },
    { c: [-5, 3.3, 10.5], r: [9.5, 3.3, 5], col: DARK, k: 2.2, m: 1 },
    { a: [-13, 2.6, 8.4], b: [-17.5, 1, 8.4], ra: 1.5, rb: 0.3, col: GOLD, k: 0.4, m: 1 },
    { a: [-13, 2.6, 12.6], b: [-17.5, 1, 12.6], ra: 1.5, rb: 0.3, col: GOLD, k: 0.4, m: 1 },
    // forelegs held forward, dark paws, gold claws
    { g: 'shoulder', a: [-5, 76, 10.5], b: [-12, 62, 12], ra: 5.4, rb: 4, col: MAIN, k: 4, m: 1 },
    { g: 'arm', a: [-12, 62, 12], b: [-23, 59, 12], ra: 4, rb: 3.2, col: MAIN, k: 2, m: 1 },
    { g: 'arm', c: [-26, 59, 12], r: [4.2, 3.2, 3.6], col: DARK, k: 1.6, m: 1 },
    { g: 'arm', a: [-29, 60.5, 10.6], b: [-32.5, 62.5, 10.6], ra: 1.1, rb: 0.2, col: GOLD, k: 0.3, m: 1 },
    { g: 'arm', a: [-29.5, 58, 13.2], b: [-33, 59, 13.2], ra: 1.1, rb: 0.2, col: GOLD, k: 0.3, m: 1 },
    // tail: thick base sweeping back, then a huge zigzag blade
    { g: 'tail', a: [15, 38, 0], b: [31, 40, 0], ra: 8, rb: 6.6, col: MAIN, k: 5 },
    { g: 'tail', a: [31, 40, 0], b: [43, 50, 0], ra: 6.6, rb: 5.2, col: MAIN, k: 3 },
    { g: 'tail2', a: [43, 50, 0], b: [51, 76, 0], ra: 5.4, rb: 4.6, col: MAIN, k: 3 },
    { g: 'tail3', a: [51, 76, 0], b: [55, 99, 0], ra: 4.6, rb: 3.8, col: MAIN, k: 2.5 },
    { g: 'tail3', a: [55, 99, 0], b: [59, 129, 0], ra: 4.4, rb: 0.4, col: VOLT, k: 0.5 },
    // paint: belly, throat, jaw, ear inner, iris, pupil, nostril, mouth, flank zigzag
    { g: 'torso', paint: 1, c: [-9, 58, 0], r: [6, 22, 10], rot: [0, 0, 0.12], col: BELLY },
    { g: 'torso', paint: 1, c: [-13, 80, 0], r: [6, 10, 8], col: BELLY },
    { g: 'jaw', paint: 1, c: [-29, 95, 0], r: [11, 3.2, 7], rot: [0, 0, 0.12], col: BELLY },
    { g: 'head', paint: 1, a: [-7, 110, 7], b: [2, 119, 9.5], ra: 1.6, rb: 0.4, col: VIO, m: 1 },
    { g: 'tail2', paint: 1, c: [45.8, 59.1, 0], r: [1.6, 8.0, 8.0], rot: [0, 0, 1.27], col: VOLT },
    { g: 'tail2', paint: 1, c: [49.4, 70.8, 0], r: [1.6, 7.5, 7.5], rot: [0, 0, 1.27], col: VOLT },
    { g: 'tail3', paint: 1, c: [52.8, 86.3, 0], r: [1.6, 7.0, 7.0], rot: [0, 0, 1.40], col: VOLT },
    { g: 'head', paint: 1, c: [-20, 103.8, 9], r: [2.4, 2.4, 1.8], col: VOLT, m: 1 },
    { g: 'head', paint: 1, c: [-20.5, 103.8, 9.7], r: [0.8, 2, 1.4], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-37.4, 99.5, 2.4], r: [1.2, 0.9, 1], col: INK, m: 1 },
    { g: 'jaw', paint: 1, a: [-35.5, 95.8, 2.6], b: [-20, 96.6, 7], ra: 0.5, rb: 0.5, col: INK, m: 1 },
    // inside of the mouth: hidden between the closed jaws
    { g: 'head', paint: 1, c: [-26, 95.8, 0], r: [8.6, 1.6, 2.6], col: MOUTH },
    { g: 'jaw', paint: 1, c: [-26, 99, 0], r: [8.6, 2, 2.8], col: MOUTH },
    stripe([4, 74], [11, 63], 2.3, 8, 7, VOLT, { g: 'torso' }),
    stripe([11, 63], [5, 58], 2.2, 8, 7, VOLT, { g: 'torso' }),
    stripe([5, 58], [13, 44], 2.1, 8, 7, VOLT),
  ];
  // idle: swing about a joint; the bias cancels the phase offset so PHASE=0 is exactly the still pose
  const sw = (piv, ax, amp, ph, f, up) => ({ piv, ax, amp, ph, f, bias: -amp * Math.sin(ph), up });
  const anim = {
    head: sw([-10, 97, 0], 'z', 0.07, 0, 1), mane: sw([-5, 96, 0], 'z', 0.1, 0.8, 2), arm: sw([-12, 62, 12], 'z', 0.2, 0.4, 1),
    tail: sw([15, 38, 0], 'z', 0.07, 1, 1), tail2: sw([43, 50, 0], 'z', 0.12, 0.5, 1, 'tail'), tail3: sw([51, 76, 0], 'z', 0.2, -0.1, 1, 'tail2'),
    jaw: { piv: [-16, 98.5, 0], ax: 'z', amp: 0, up: 'head' }, // follows the head; opens only in the clips
  };
  // one-shot clips: the tag 'torso' (chest, neck, arms) hinges at the hips, 'bib' = front mane locks, 'jaw' rides on the head
  const at = (piv, ax, amp, d, up) => ({ piv, ax, amp, d, up });
  // atk: lunges from the hips with open jaws, claws slash one after the other, the great tail blade comes down over its back;
  // cast: rears back roaring with both arms thrown high, mane bristling, tail snapped into a giant lightning bolt
  const atk = {
    torso: at([-4, 42, 0], 'z', 0.52, 0), head: at([-10, 97, 0], 'z', -0.4, 0.04, 'torso'), jaw: at([-16, 98.5, 0], 'z', 0.4, 0.05, 'head'), mane: at([-5, 96, 0], 'z', 0.3, 0.1, 'torso'), bib: at([-11, 87, 8], 'z', -0.3, 0.13, 'torso'),
    shoulder: Object.assign(at([-5, 76, 10.5], 'z', -0.65, 0, 'torso'), { alt: 1 }), arm: at([-12, 62, 12], 'z', 0.2, 0.06, 'shoulder'),
    tail: at([15, 38, 0], 'z', -0.25, 0.03), tail2: at([43, 50, 0], 'z', 0.78, 0.08, 'tail'), tail3: at([51, 76, 0], 'z', 0.5, 0.14, 'tail2'),
  };
  const cast = {
    torso: at([9, 42, 0], 'z', -0.14, 0), head: at([-10, 97, 0], 'z', -0.4, 0.05, 'torso'), jaw: at([-16, 98.5, 0], 'z', 0.55, 0.07, 'head'), mane: at([-5, 96, 0], 'z', 0.35, 0.12, 'torso'), bib: at([-11, 87, 8], 'z', -0.8, 0.15, 'torso'),
    shoulder: at([-5, 76, 10.5], 'z', -0.85, 0, 'torso'), arm: at([-12, 62, 12], 'z', 0.3, 0.09, 'shoulder'),
    tail: at([15, 38, 0], 'z', -0.12, 0.04), tail2: at([43, 50, 0], 'z', 0.75, 0.1, 'tail'), tail3: at([51, 76, 0], 'z', -0.95, 0.17, 'tail2'),
  };
  globalThis.MODEL = { pad: 2, yaw: 0.62, pitch: 0.14, span: 70, cy: 64, cx: 8, anim, atk, cast, parts: P };
})();
