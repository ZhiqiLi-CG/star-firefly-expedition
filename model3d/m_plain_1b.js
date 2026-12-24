// 跃糯兽 — the cloud-jerboa grown into a two-legged sprinter: body leaning forward on long kangaroo legs,
// balanced by a long tail with a cloud tuft; a cloud ruff now grows round its shoulders; ears swept back.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Line 1 shares span/cy.
(function () {
  const MAIN = '#cfa46a', DARK = '#6e4a2a', BELLY = '#fff4e2', CLOUD = '#f2f9ff', IRIS = '#e8a020', INK = '#10183a', EAR = '#f6c39a';
  // Idle loop. Where a group lags (ph), bias = -amp*sin(ph) keeps PHASE=0 identical to the still pose.
  const lag = (amp, ph) => ({ amp, ph, bias: -amp * Math.sin(ph) });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 64, cx: 6,
    anim: {
      head: { piv: [-30, 60, 0], ax: 'z', amp: 0.07 },
      ear: { piv: [-36, 71, 2], ax: 'z', ...lag(0.13, -0.5), up: 'head' },
      ruff: { piv: [-17, 57, 0], ax: 'z', ...lag(0.06, -0.5) },
      paw: { piv: [-22, 42, 7], ax: 'z', amp: 0.2, f: 2, alt: 1 },
      tail: { piv: [16, 50, 0], ax: 'y', amp: -0.24 },
      tail2: { piv: [40, 50, 0], ax: 'y', ...lag(-0.34, -0.5), up: 'tail' },
    },
    // Attack: a kangaroo snap kick — it stands on the far leg, leans back and drives the near foot forward.
    atk: {
      torso: { piv: [12, 42, 0], ax: 'z', amp: -0.72 },
      thigh: { piv: [14, 44, 7.5], ax: 'z', amp: -0.9, d: 0.02 },
      shin: { piv: [5, 28, 8], ax: 'z', amp: -1.35, d: 0.06, up: 'thigh' },
      foot: { piv: [20, 8.5, 8.5], ax: 'z', amp: 0.7, d: 0.06, up: 'shin' },
      head: { piv: [-30, 60, 0], ax: 'z', amp: 0.5, up: 'torso' },
      ear: { piv: [-36, 71, 2], ax: 'z', amp: -0.35, d: 0.12, up: 'head' },
      ruff: { piv: [-17, 57, 0], ax: 'z', amp: 0.1, d: 0.1, up: 'torso' },
      paw: { piv: [-22, 42, 7], ax: 'z', amp: -0.7, up: 'torso', d: 0.04 },
      tail: { piv: [16, 50, 0], ax: 'z', amp: -0.45 },
      tail2: { piv: [40, 50, 0], ax: 'z', amp: 0.6, d: 0.16, up: 'tail' },
    },
    // Special: body dips and the head thrusts forward, ears spread, while the tail arcs over the back and flings its cloud tuft.
    cast: {
      torso: { piv: [12, 42, 0], ax: 'z', amp: 0.22 },
      head: { piv: [-30, 60, 0], ax: 'z', amp: -0.3, up: 'torso', d: 0.05 },
      ear: { piv: [-36, 71, 2], ax: 'x', amp: 0.5, up: 'head', d: 0.12 },
      ruff: { piv: [-17, 57, 0], ax: 'z', amp: 0.12, up: 'torso', d: 0.15 },
      paw: { piv: [-22, 42, 7], ax: 'z', amp: 0.9, up: 'torso', d: 0.06 },
      tail: { piv: [16, 50, 0], ax: 'z', amp: 1.09, d: 0.04, wind: 0.12 },
      tail2: { piv: [40, 50, 0], ax: 'z', amp: 0.89, d: 0.14, up: 'tail', wind: 0.1 },
    },
    parts: [
    // long kangaroo legs: thigh, shin back to the hock, long cloud-white foot
    // (near and far leg written out separately: only the near one kicks)
    { g: 'thigh', c: [12, 40, 7.5], r: [11, 15, 7], rot: [0, 0, -0.55], col: MAIN, k: 5 },
    { c: [12, 40, -7.5], r: [11, 15, 7], rot: [0, 0, -0.55], col: MAIN, k: 5 },
    { g: 'shin', a: [5, 28, 8], b: [20, 9, 8.5], ra: 5, rb: 3, col: MAIN, k: 3 },
    { a: [5, 28, -8], b: [20, 9, -8.5], ra: 5, rb: 3, col: MAIN, k: 3 },
    { g: 'foot', a: [20, 8.5, 8.5], b: [-3, 3.4, 8.5], ra: 3.6, rb: 3.2, col: CLOUD, k: 2.5 },
    { a: [20, 8.5, -8.5], b: [-3, 3.4, -8.5], ra: 3.6, rb: 3.2, col: CLOUD, k: 2.5 },
    { g: 'foot', c: [-5, 3.2, 8.5], r: [5.5, 3.2, 4.4], col: CLOUD, k: 2 },
    { c: [-5, 3.2, -8.5], r: [5.5, 3.2, 4.4], col: CLOUD, k: 2 },
    // body leaning forward
    { g: 'torso', c: [-4, 52, 0], r: [20, 12.5, 11.5], rot: [0, 0, 0.25], col: MAIN, k: 5 },
    { g: 'torso', c: [-20, 48, 0], r: [11, 12, 10], col: MAIN, k: 6 },
    { g: 'torso', a: [-24, 52, 0], b: [-32, 62, 0], ra: 8, rb: 6.5, col: MAIN, k: 5 },
    // head
    { g: 'head', c: [-38, 66, 0], r: [11, 9.5, 9.5], col: MAIN, k: 5 },
    { g: 'head', c: [-47, 63.5, 0], r: [6, 4.6, 5.4], col: MAIN, k: 3 },
    { g: 'head', c: [-52.6, 64.6, 0], r: [1.6, 1.3, 1.8], col: INK, k: 0.6 },
    // ears swept back
    { g: 'ear', c: [-24, 78, 6], r: [2.6, 17, 7], rot: [0.35, 0, -1.0], col: MAIN, k: 2, m: 1 },
    // small arms with cloud paws
    { g: 'paw', a: [-22, 42, 7], b: [-28, 32, 8], ra: 3.6, rb: 2.6, col: MAIN, k: 2, m: 1 },
    { g: 'paw', c: [-29.5, 30.5, 8], r: [3, 2.4, 2.6], col: CLOUD, k: 1.5, m: 1 },
    // long balancing tail, cloud tuft
    { g: 'tail', a: [16, 50, 0], b: [40, 50, 0], ra: 7, rb: 4.4, col: MAIN, k: 5 },
    { g: 'tail2', a: [40, 50, 0], b: [56, 54, 0], ra: 4.4, rb: 2.8, col: MAIN, k: 3 },
    { g: 'tail2', c: [62, 56, 0], r: [8, 6.5, 6], col: CLOUD, k: 2.5 },
    { g: 'tail2', c: [67, 61, 0], r: [5, 4.6, 4.4], col: CLOUD, k: 2 },
    // cloud ruff round the shoulders (new): separate lobes
    { g: 'ruff', c: [-21, 63, 6], r: [6.5, 6.5, 5], col: CLOUD, k: 0.8, m: 1 },
    { g: 'ruff', c: [-10, 65, 5], r: [7, 6.5, 5], col: CLOUD, k: 0.8, m: 1 },
    { g: 'ruff', c: [-29, 54, 7], r: [6, 5.5, 4.5], col: CLOUD, k: 0.8, m: 1 },
    { g: 'ruff', c: [-31, 45, 5], r: [5, 5, 4.4], col: CLOUD, k: 0.8, m: 1 },
    { g: 'ruff', c: [-15, 71, 0], r: [7.5, 6, 6.5], col: CLOUD, k: 0.8 },
    { g: 'ruff', c: [0, 64, 0], r: [6.5, 5.5, 6.5], col: CLOUD, k: 0.8 },
    // paint: eyes (sclera, iris, pupil, lid), belly, muzzle, inner ear, ear tips, tail band, mouth
    { g: 'head', paint: 1, c: [-41, 68.4, 8.8], r: [3.6, 3, 2.2], col: '#ffffff', m: 1 },
    { g: 'head', paint: 1, c: [-42.2, 68.4, 8.5], r: [2.6, 2.6, 2], col: IRIS, m: 1 },
    { g: 'head', paint: 1, c: [-42.8, 68.4, 8.2], r: [1.2, 1.9, 1.8], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-41.4, 71.4, 8.6], r: [4.6, 1.6, 2.6], rot: [0, 0, 0.15], col: MAIN, m: 1 },
    { g: 'torso', paint: 1, c: [-14, 44, 0], r: [16, 6, 10], rot: [0, 0, 0.3], col: BELLY },
    { g: 'head', paint: 1, c: [-47, 61, 0], r: [7, 2.8, 6], col: BELLY },
    { g: 'ear', paint: 1, c: [-24.9, 79.3, 6], r: [1.4, 13, 5], rot: [0.35, 0, -1.0], col: EAR, m: 1 },
    { g: 'ear', paint: 1, c: [-11.8, 86, 11.2], r: [4.6, 3.4, 5], rot: [0.35, 0, -1.0], col: DARK, m: 1 },
    { g: 'tail2', paint: 1, c: [50, 52.6, 0], r: [2.4, 5, 5], col: DARK },
    { g: 'head', paint: 1, a: [-52, 62, 1.5], b: [-46.5, 61.8, 4.8], ra: 0.5, rb: 0.45, col: INK, m: 1 },
  ] };
})();
