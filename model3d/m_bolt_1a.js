// bolt_1a 嘀电团 — lightning-rod stoat, stage a: a round young stoat sitting up on its haunches like a sentinel,
// forepaws tucked, a short zigzag tail whose tip glows yellow, a pale static ruff on the cheeks, yellow flank streak.
// Concept of the line: a stoat that stands up to catch lightning in its zigzag tail.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#2f3a8f', DARK = '#1c2360', BELLY = '#e6ebff', VOLT = '#ffe03a', VIO = '#8a5cf0', INK = '#10183a', MOUTH = '#8a2348', CLAW = '#fff6d0';
  // ---- helpers: flat blades (locks, feathers, fins), stripe decals ----
  const dir = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); return { L, az: Math.atan2(dy, dx), ay: -Math.asin(dz / L) }; };
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const X = (o, e) => Object.assign(o, e || {});
  const blade = (a, b, w, th, col, e) => { const d = dir(a, b); return X({ c: mid(a, b), r: [d.L / 2, w, th], rot: [0, d.ay, d.az], col, k: 0.8 }, e); };
  const stripe = (a, b, w, zc, zr, col, e) => { const dx = b[0] - a[0], dy = b[1] - a[1]; return X({ paint: 1, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, zc], r: [Math.hypot(dx, dy) / 2 + w * 0.5, w, zr], rot: [0, 0, Math.atan2(dy, dx)], col, m: 1 }, e); };
  const P = [
    // round body sitting upright, chest, head, muzzle, jaw
    { g: 'torso', c: [3, 21, 0], r: [12, 15, 11], rot: [0, 0, 0.1], col: MAIN, k: 4 },
    { g: 'torso', c: [-2, 32, 0], r: [9, 9, 8.5], col: MAIN, k: 6 },
    { g: 'head', c: [-5, 43, 0], r: [9.5, 8.5, 8.5], rot: [0, 0, -0.08], col: MAIN, k: 5 },
    { g: 'head', a: [-11, 42, 0], b: [-20, 40, 0], ra: 5, rb: 2.6, col: MAIN, k: 3.5 },
    { g: 'jaw', a: [-8, 38.5, 0], b: [-17, 37.6, 0], ra: 3.6, rb: 1.8, col: MAIN, k: 2.5 },
    // swept ears
    { g: 'ear', a: [-2, 49, 5], b: [10, 57, 8], ra: 3.6, rb: 0.5, col: MAIN, k: 1.8, m: 1 },
    // pale static ruff on the cheeks
    blade([-8, 40, 6], [3, 37, 10.5], 2.2, 1.2, BELLY, { g: 'head', m: 1 }),
    blade([-6, 36.5, 6], [3, 32, 9.5], 2, 1.1, BELLY, { g: 'head', m: 1 }),
    // eyes: round and alert
    { g: 'head', c: [-10, 44.5, 6], r: [3.6, 3.5, 2.6], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-14, 47.6, 6], b: [-6, 49, 7], ra: 1, rb: 1.4, col: MAIN, k: 1, m: 1 },
    // haunches folded under, long hind feet flat on the ground, claws
    { c: [7, 10, 7], r: [10, 9, 5.5], rot: [0, 0, 0.15], col: MAIN, k: 4, m: 1 },
    { c: [-3, 2.2, 8], r: [7.5, 2.4, 3.6], col: DARK, k: 2, m: 1 },
    { a: [-9, 1.8, 8], b: [-12.5, 0.8, 8], ra: 1.1, rb: 0.3, col: CLAW, k: 0.4, m: 1 },
    // forepaws tucked at the chest
    { g: 'paw', a: [-5, 30, 7], b: [-10, 24, 8], ra: 3, rb: 2.3, col: MAIN, k: 2.5, m: 1 },
    { g: 'paw', c: [-11.5, 22.6, 7.6], r: [2.8, 2.3, 2.4], col: DARK, k: 1.4, m: 1 },
    // short zigzag tail, yellow spark tip
    { g: 'tail', a: [12, 9, 0], b: [23, 14, 0], ra: 4.8, rb: 4.2, col: MAIN, k: 4 },
    { g: 'tail', a: [23, 14, 0], b: [28, 27, 0], ra: 4.2, rb: 3.5, col: MAIN, k: 2.5 },
    { g: 'tail2', a: [28, 27, 0], b: [30, 39, 0], ra: 3.5, rb: 3, col: MAIN, k: 2 },
    { g: 'tail3', a: [30, 39, 0], b: [32, 55, 0], ra: 2.9, rb: 0.4, col: VOLT, k: 0.5 },
    // paint: belly, throat, jaw, ear inner, iris, pupil, nostril, mouth, flank streak
    { g: 'torso', paint: 1, c: [-8, 20, 0], r: [5.5, 13, 8.5], rot: [0, 0, 0.1], col: BELLY },
    { g: 'torso', paint: 1, c: [-9, 33, 0], r: [5, 6, 6.5], col: BELLY },
    { g: 'jaw', paint: 1, c: [-14, 37.5, 0], r: [8, 2.6, 6], rot: [0, 0, 0.1], col: BELLY },
    { g: 'ear', paint: 1, a: [0, 50.5, 7], b: [9, 56, 9], ra: 1.3, rb: 0.4, col: VIO, m: 1 },
    { g: 'tail2', paint: 1, c: [28.9, 32.4, 0], r: [1.6, 5.5, 5.5], rot: [0, 0, 1.41], col: VOLT },
    { g: 'head', paint: 1, c: [-10.9, 44.4, 8.3], r: [2.3, 2.6, 1.8], col: VOLT, m: 1 },
    { g: 'head', paint: 1, c: [-11.4, 44.4, 9], r: [0.9, 1.8, 1.4], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-20.4, 41, 2], r: [1, 0.8, 0.9], col: INK, m: 1 },
    { g: 'jaw', paint: 1, a: [-19.2, 38.6, 2.2], b: [-11, 39, 5.6], ra: 0.45, rb: 0.45, col: INK, m: 1 },
    // inside of the mouth: hidden between the closed jaws
    { g: 'head', paint: 1, c: [-13, 37.6, 0], r: [4.6, 1.3, 2], col: MOUTH },
    { g: 'jaw', paint: 1, c: [-13, 40, 0], r: [4.6, 1.6, 2], col: MOUTH },
    stripe([3, 31], [8, 24], 1.7, 6, 6, VOLT, { g: 'torso' }),
    stripe([8, 24], [3.5, 21], 1.6, 6, 6, VOLT, { g: 'torso' }),
    stripe([3.5, 21], [9, 13], 1.5, 6, 6, VOLT, { g: 'torso' }),
  ];
  // idle: swing about a joint; the bias cancels the phase offset so PHASE=0 is exactly the still pose
  const sw = (piv, ax, amp, ph, f, up) => ({ piv, ax, amp, ph, f, bias: -amp * Math.sin(ph), up });
  const anim = {
    head: sw([-3, 36, 0], 'z', 0.08, 0, 1), ear: sw([-2, 49, 5], 'z', 0.17, 0.8, 2, 'head'), paw: sw([-5, 30, 7], 'z', 0.14, 0, 2),
    tail: sw([12, 9, 0], 'z', 0.12, 1, 1), tail2: sw([28, 27, 0], 'z', 0.18, 0.5, 1, 'tail'), tail3: sw([30, 39, 0], 'z', 0.26, -0.1, 1, 'tail2'),
    jaw: { piv: [-8, 39.5, 0], ax: 'z', amp: 0, up: 'head' }, // follows the head; opens only in the clips
  };
  // one-shot clips: the tag 'torso' (chest, neck, arms) hinges at the hips, 'jaw' rides on the head
  const at = (piv, ax, amp, d, up) => ({ piv, ax, amp, d, up });
  // atk: ducks forward and snaps the zigzag tail over its back; cast: sits bolt upright, paws up, squeaks at the sky, tail kinks into a bolt
  const atk = {
    torso: at([7, 16, 0], 'z', 0.72, 0), head: at([-3, 36, 0], 'z', -0.5, 0.04, 'torso'), jaw: at([-8, 39.5, 0], 'z', 0, 0, 'head'), ear: at([-2, 49, 5], 'z', -0.45, 0.12, 'head'),
    paw: at([-5, 30, 7], 'z', -0.5, 0.06, 'torso'), tail: at([12, 9, 0], 'z', 0.2, 0.02), tail2: at([28, 27, 0], 'z', 0.5, 0.07, 'tail'), tail3: at([30, 39, 0], 'z', 0.55, 0.13, 'tail2'),
  };
  const cast = {
    torso: at([7, 9, 0], 'z', -0.12, 0), head: at([-3, 36, 0], 'z', -0.5, 0.04, 'torso'), jaw: at([-8, 39.5, 0], 'z', 0.5, 0.06, 'head'), ear: at([-2, 49, 5], 'z', 0.5, 0.11, 'head'),
    paw: at([-5, 30, 7], 'z', -1.3, 0.07, 'torso'), tail: at([12, 9, 0], 'z', -0.2, 0.03), tail2: at([28, 27, 0], 'z', 0.7, 0.09, 'tail'), tail3: at([30, 39, 0], 'z', -0.9, 0.17, 'tail2'),
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 70, cy: 64, cx: 8, anim, atk, cast, parts: P };
})();
