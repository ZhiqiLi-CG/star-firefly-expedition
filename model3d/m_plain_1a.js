// 糯团 — young cloud-jerboa: sits up on its haunches, huge chocolate-tipped ears, big cloud-white hind feet,
// a long thin tail ending in a cloud tuft. Line concept: a jerboa-kangaroo hopper whose fur tufts are clouds.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Line 1 shares span/cy.
(function () {
  const MAIN = '#cfa46a', DARK = '#6e4a2a', BELLY = '#fff4e2', CLOUD = '#f2f9ff', IRIS = '#e8a020', INK = '#10183a', EAR = '#f6c39a';
  // Idle loop. Where a group lags (ph), bias = -amp*sin(ph) keeps PHASE=0 identical to the still pose.
  const lag = (amp, ph) => ({ amp, ph, bias: -amp * Math.sin(ph) });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 64, cx: 12,
    anim: {
      head: { piv: [-4, 32, 0], ax: 'z', amp: 0.08 },
      ear: { piv: [-4, 46, 5], ax: 'z', ...lag(0.16, -0.5), up: 'head' },
      paw: { piv: [-8, 26, 6], ax: 'z', amp: 0.22, f: 2, alt: 1 },
      tail: { piv: [12, 10, 0], ax: 'y', amp: 0.3 },
      tail2: { piv: [30, 4, 0], ax: 'y', ...lag(0.42, -0.5), up: 'tail' },
    },
    // Attack: a hop and a double kick — it leans back in the air and shoots both big feet forward.
    // hop + hop2 turn by opposite angles about two pivots, which moves the whole animal without turning it.
    atk: {
      hop2: { piv: [2, 25, 0], ax: 'z', amp: -1 },
      hop: { piv: [0, 0, 0], ax: 'z', amp: 1, up: 'hop2' },
      torso: { piv: [12, 10, 0], ax: 'z', amp: -0.7, up: 'hop' },
      foot: { piv: [3, 17, 7], ax: 'z', amp: -0.63, up: 'torso', d: 0.04, wind: 0.2 },
      head: { piv: [-4, 32, 0], ax: 'z', amp: 0.4, up: 'torso', d: 0.04 },
      ear: { piv: [-4, 46, 5], ax: 'z', amp: -0.67, d: 0.14, up: 'head', rebound: 0.14 },
      paw: { piv: [-8, 26, 6], ax: 'z', amp: -0.7, up: 'torso', d: 0.08 },
      tail: { piv: [12, 10, 0], ax: 'z', amp: -0.25, up: 'hop' },
      tail2: { piv: [30, 4, 0], ax: 'z', amp: 0.5, d: 0.15, up: 'tail' },
    },
    // Special: head up, ears spread wide, paws lifted, the cloud tuft flicked up behind. The tail lifts from the root and the tuft curls last.
    cast: {
      torso: { piv: [5, 10, 0], ax: 'z', amp: -0.12 },
      head: { piv: [-4, 32, 0], ax: 'z', amp: -0.29, d: 0.04, up: 'torso' },
      ear: { piv: [-4, 46, 5], ax: 'x', amp: 0.63, up: 'head', d: 0.12, rebound: 0.14 },
      paw: { piv: [-8, 26, 6], ax: 'z', amp: -1.07, d: 0.07, up: 'torso' },
      tail: { piv: [12, 10, 0], ax: 'z', amp: 0.95, d: 0.04, wind: 0.03, rebound: 0.0 },
      tail2: { piv: [30, 4, 0], ax: 'z', amp: 0.52, up: 'tail', d: 0.17, wind: 0.08, rebound: 0.0 },
    },
    parts: [
    // body sitting upright, leaning forward; haunches
    { g: 'torso', c: [2, 20, 0], r: [11, 14, 10], rot: [0, 0, 0.25], col: MAIN, k: 4 },
    { g: 'torso', c: [5, 12, 6], r: [9, 10, 5.5], rot: [0, 0, 0.3], col: MAIN, k: 5, m: 1 },
    // big cloud-white hind feet
    { g: 'foot', c: [-3, 2.8, 7], r: [10, 2.8, 4], col: CLOUD, k: 2.5, m: 1 },
    // tiny forepaws held at the chest
    { g: 'paw', a: [-8, 26, 6], b: [-13, 20, 6.5], ra: 2.6, rb: 2, col: MAIN, k: 2, m: 1 },
    { g: 'paw', c: [-14, 19, 6.5], r: [2.6, 2, 2.2], col: CLOUD, k: 1.5, m: 1 },
    // long thin tail along the ground, cloud tuft
    { g: 'tail', a: [12, 10, 0], b: [30, 4, 0], ra: 2.8, rb: 1.8, col: MAIN, k: 3 },
    { g: 'tail2', a: [30, 4, 0], b: [42, 10, 0], ra: 1.8, rb: 1.4, col: MAIN, k: 2 },
    { g: 'tail2', c: [46, 15, 0], r: [5.5, 4.6, 4.2], rot: [0, 0, -0.5], col: CLOUD, k: 2.5 },
    { g: 'tail2', c: [49.5, 19.5, 0], r: [3.8, 3.4, 3.2], col: CLOUD, k: 2 },
    // big head, short muzzle
    { g: 'head', c: [-6, 40, 0], r: [11, 10, 10], col: MAIN, k: 5 },
    { g: 'head', c: [-15, 37.5, 0], r: [5.5, 4.6, 5.5], col: MAIN, k: 3 },
    { g: 'head', c: [-20.2, 38.4, 0], r: [1.4, 1.2, 1.6], col: INK, k: 0.6 },
    // huge ears
    { g: 'ear', c: [0, 57, 6.5], r: [2.6, 14, 7.5], rot: [0.4, 0, -0.35], col: MAIN, k: 2, m: 1 },
    // eyes: round and alert
    // paint: belly, muzzle, iris, pupil, inner ear, ear tips, tail band, mouth
    { g: 'torso', paint: 1, c: [-5, 18, 0], r: [6.5, 12, 8.5], rot: [0, 0, 0.25], col: BELLY },
    { g: 'head', paint: 1, c: [-15, 34.6, 0], r: [6.5, 2.8, 6], col: BELLY },
    { g: 'head', paint: 1, c: [-11.6, 42.6, 8.4], r: [3.5, 4, 2.2], col: '#ffffff', m: 1 },
    { g: 'head', paint: 1, c: [-12.8, 42.4, 8.6], r: [2.5, 2.9, 2], col: IRIS, m: 1 },
    { g: 'head', paint: 1, c: [-13.2, 42.6, 7.8], r: [1.4, 1.9, 1.8], col: INK, m: 1 },
    { g: 'ear', paint: 1, c: [-1.5, 57.5, 6.5], r: [1.4, 11, 5.4], rot: [0.4, 0, -0.35], col: EAR, m: 1 },
    { g: 'ear', paint: 1, c: [3.8, 67.6, 11.2], r: [4.6, 3.4, 5], rot: [0.4, 0, -0.35], col: DARK, m: 1 },
    { g: 'tail2', paint: 1, c: [38.5, 8, 0], r: [2, 3, 3], rot: [0, 0, 0.5], col: DARK },
    { g: 'head', paint: 1, a: [-19.5, 36, 1.5], b: [-15, 35.8, 4.6], ra: 0.5, rb: 0.45, col: INK, m: 1 },
  ] };
})();
