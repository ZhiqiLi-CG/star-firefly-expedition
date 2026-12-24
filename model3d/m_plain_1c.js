// 云糯奔王 — the cloud-jerboa king: stands tall on huge kangaroo legs and its tail, deep chest, small proud head
// with swept chocolate horns; the shoulder ruff has grown into a billowing cloud mane; a big cloud plume on the tail.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Line 1 shares span/cy.
(function () {
  const MAIN = '#cfa46a', DARK = '#6e4a2a', BELLY = '#fff4e2', CLOUD = '#f2f9ff', IRIS = '#e8a020', INK = '#10183a', EAR = '#f6c39a';
  // Idle loop. Where a group lags (ph), bias = -amp*sin(ph) keeps PHASE=0 identical to the still pose.
  const lag = (amp, ph) => ({ amp, ph, bias: -amp * Math.sin(ph) });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 64, cx: 16,
    anim: {
      head: { piv: [-19, 101, 0], ax: 'z', amp: 0.07 },
      ear: { piv: [-23, 106, 2], ax: 'z', ...lag(-0.09, -0.5), up: 'head' },
      mane: { piv: [-6, 88, 0], ax: 'z', ...lag(0.07, -0.5) },
      ruff: { piv: [-18, 92, 0], ax: 'z', ...lag(0.08, -0.8) },
      arm: { piv: [-18, 82, 12.5], ax: 'z', amp: 0.08, alt: 1 },
      fore: { piv: [-28, 70, 13.5], ax: 'z', amp: 0.16, alt: 1, up: 'arm' },
      tail: { piv: [14, 46, 0], ax: 'y', amp: -0.16 },
      tail2: { piv: [36, 20, 0], ax: 'y', ...lag(-0.28, -0.4), up: 'tail' },
      plume: { piv: [56, 8, 0], ax: 'y', ...lag(-0.26, -0.8), up: 'tail2' },
    },
    // Attack: the king's thrust kick — braced on the far leg and the tail, it rears back with the arms thrown up
    // and the mane flaring, and stamps the huge near foot straight forward at chest height.
    atk: {
      torso: { piv: [8, 50, 0], ax: 'z', amp: -0.42 },
      thigh: { piv: [12, 50, 10.5], ax: 'z', amp: -0.85 },
      shin: { piv: [0, 30, 11], ax: 'z', amp: -1.3, d: 0.05, up: 'thigh' },
      foot: { piv: [17, 6, 11], ax: 'z', amp: 0.6, d: 0.05, up: 'shin' },
      head: { piv: [-19, 101, 0], ax: 'z', amp: 0.4, up: 'torso' },
      ear: { piv: [-23, 106, 2], ax: 'z', amp: -0.22, d: 0.15, up: 'head' },
      mane: { piv: [-6, 88, 0], ax: 'z', amp: -0.12, d: 0.12, up: 'torso' },
      ruff: { piv: [-18, 92, 0], ax: 'z', amp: -0.1, d: 0.09, up: 'torso' },
      arm: { piv: [-18, 82, 12.5], ax: 'z', amp: -0.6, up: 'torso', d: 0.03 },
      fore: { piv: [-28, 70, 13.5], ax: 'z', amp: -0.6, d: 0.08, up: 'arm' },
      tail: { piv: [14, 46, 0], ax: 'y', amp: -0.25 },
      tail2: { piv: [36, 20, 0], ax: 'y', amp: -0.4, d: 0.11, up: 'tail' },
      plume: { piv: [56, 8, 0], ax: 'z', amp: 0.4, d: 0.18, up: 'tail2' },
    },
    // Special: arms thrown up beside the head, horns tipped forward, and the great tail swings round and up so the cloud plume
    // towers over the back. Lift at the base first, then unfurl the tip.
    cast: {
      torso: { piv: [8, 50, 0], ax: 'z', amp: 0.16 },
      head: { piv: [-19, 101, 0], ax: 'z', amp: 0.28, up: 'torso', d: 0.06 },
      ear: { piv: [-23, 106, 2], ax: 'x', amp: 0.4, up: 'head', d: 0.14 },
      mane: { piv: [-6, 88, 0], ax: 'z', amp: 0.12, up: 'torso', d: 0.11 },
      ruff: { piv: [-18, 92, 0], ax: 'z', amp: 0.1, up: 'torso' },
      arm: { piv: [-18, 82, 12.5], ax: 'x', amp: -2.45, up: 'torso', d: 0.04, wind: 0.13 },
      fore: { piv: [-28, 70, 13.5], ax: 'z', amp: 0.3, up: 'arm', d: 0.09 },
      tail: { piv: [14, 46, 0], ax: 'z', amp: 1.74, d: 0.03, wind: 0.02, rebound: 0.0 },
      tail2: { piv: [36, 20, 0], ax: 'z', amp: 0.26, up: 'tail', d: 0.1, wind: 0.03, rebound: 0.0 },
      plume: { piv: [56, 8, 0], ax: 'z', amp: 0.18, up: 'tail2', d: 0.17, wind: 0.07, rebound: 0.0 },
    },
    parts: [
    // huge kangaroo legs: long cloud-white feet, shin, massive thigh
    // (near and far leg written out separately: only the near one kicks)
    { g: 'foot', a: [17, 6, 11], b: [-12, 3.8, 11], ra: 4.8, rb: 4, col: CLOUD, k: 2.5 },
    { a: [17, 6, -11], b: [-12, 3.8, -11], ra: 4.8, rb: 4, col: CLOUD, k: 2.5 },
    { g: 'foot', c: [-14, 3.8, 11], r: [7, 3.8, 5.4], col: CLOUD, k: 2 },
    { c: [-14, 3.8, -11], r: [7, 3.8, 5.4], col: CLOUD, k: 2 },
    { g: 'shin', a: [0, 30, 11], b: [16, 7, 11], ra: 7.6, rb: 4.8, col: MAIN, k: 3 },
    { a: [0, 30, -11], b: [16, 7, -11], ra: 7.6, rb: 4.8, col: MAIN, k: 3 },
    { g: 'thigh', c: [3, 42, 10.5], r: [18, 20, 10.5], rot: [0, 0, -0.6], col: MAIN, k: 3 },
    { c: [3, 42, -10.5], r: [18, 20, 10.5], rot: [0, 0, -0.6], col: MAIN, k: 3 },
    // upright body, deep chest
    { g: 'torso', c: [-1, 68, 0], r: [16, 25, 14], rot: [0, 0, 0.22], col: MAIN, k: 5 },
    { g: 'torso', c: [-13, 80, 0], r: [16, 17, 15], col: MAIN, k: 7 },
    { g: 'torso', a: [-14, 90, 0], b: [-20, 102, 0], ra: 10, rb: 8, col: MAIN, k: 5 },
    // small proud head
    { g: 'head', c: [-24, 108, 0], r: [11, 9.5, 9.5], col: MAIN, k: 5 },
    { g: 'head', c: [-34, 105.5, 0], r: [6.5, 5, 5.8], col: MAIN, k: 3 },
    { g: 'head', c: [-40.4, 106.6, 0], r: [1.8, 1.5, 2], col: INK, k: 0.6 },
    // swept chocolate horns (new)
    { g: 'head', a: [-20, 115, 5], b: [-6, 124, 7], ra: 3, rb: 1.8, col: DARK, k: 1.2, m: 1 },
    { g: 'head', a: [-6, 124, 7], b: [8, 126, 8.5], ra: 1.8, rb: 0.3, col: DARK, k: 1, m: 1 },
    // long ears swept back through the mane
    { g: 'ear', c: [-10, 112, 7], r: [2.6, 17, 7], rot: [0.35, 0, -1.1], col: MAIN, k: 2, m: 1 },
    // billowing cloud mane (the ruff grown up)
    { g: 'head', c: [-14, 113, 0], r: [8, 7, 8], col: CLOUD, k: 1 },
    { g: 'mane', c: [-8, 104, 6], r: [9, 8, 6], col: CLOUD, k: 1, m: 1 },
    { g: 'mane', c: [-4, 92, 8], r: [10, 9, 6.5], col: CLOUD, k: 1, m: 1 },
    { g: 'mane', c: [2, 80, 8], r: [9, 8.5, 6], col: CLOUD, k: 1, m: 1 },
    { g: 'ruff', c: [-22, 94, 9], r: [7, 7.5, 5], col: CLOUD, k: 1, m: 1 },
    { g: 'mane', c: [6, 100, 0], r: [10, 10, 8], col: CLOUD, k: 1 },
    { g: 'mane', c: [10, 86, 0], r: [9, 9, 8], col: CLOUD, k: 1 },
    { g: 'ruff', c: [-28, 84, 7], r: [7, 6.5, 5], col: CLOUD, k: 1, m: 1 },
    // strong arms with cloud paws
    { g: 'arm', a: [-18, 82, 12.5], b: [-28, 70, 13.5], ra: 6.2, rb: 4.8, col: MAIN, k: 3, m: 1 },
    { g: 'fore', a: [-28, 70, 13.5], b: [-36, 64, 12.5], ra: 4.8, rb: 4, col: MAIN, k: 2, m: 1 },
    { g: 'fore', c: [-38.5, 63, 12], r: [4.4, 3.6, 3.8], col: CLOUD, k: 1.5, m: 1 },
    // heavy tail resting on the ground, big cloud plume
    { g: 'tail', a: [14, 46, 0], b: [36, 20, 0], ra: 9, rb: 6, col: MAIN, k: 5 },
    { g: 'tail2', a: [36, 20, 0], b: [56, 8, 0], ra: 6, rb: 4, col: MAIN, k: 3 },
    { g: 'plume', c: [64, 12, 0], r: [10, 8, 7.5], col: CLOUD, k: 1.5 },
    { g: 'plume', c: [71, 20, 0], r: [6.5, 6, 5.5], col: CLOUD, k: 1.5 },
    // paint: eyes (sclera, iris, pupil, lid), chest, muzzle, inner ear, ear tips, tail band, mouth
    { g: 'head', paint: 1, c: [-27, 110.4, 8.8], r: [3.6, 2.8, 2.2], col: '#ffffff', m: 1 },
    { g: 'head', paint: 1, c: [-28.2, 110.3, 8.5], r: [2.6, 2.5, 2], col: IRIS, m: 1 },
    { g: 'head', paint: 1, c: [-28.8, 110.3, 8.2], r: [1.1, 1.8, 1.8], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-27.4, 113.2, 8.6], r: [4.6, 1.6, 2.6], rot: [0, 0, 0.2], col: MAIN, m: 1 },
    { g: 'torso', paint: 1, c: [-25, 72, 0], r: [7, 22, 10], rot: [0, 0, 0.22], col: BELLY },
    { g: 'head', paint: 1, c: [-34, 103, 0], r: [7.5, 3, 6.5], col: BELLY },
    { g: 'ear', paint: 1, c: [-10.9, 113.4, 7], r: [1.4, 13, 5], rot: [0.35, 0, -1.1], col: EAR, m: 1 },
    { g: 'ear', paint: 1, c: [3, 118.6, 12.2], r: [4.6, 3.4, 5], rot: [0.35, 0, -1.1], col: DARK, m: 1 },
    { g: 'tail2', paint: 1, c: [52, 10.4, 0], r: [2.6, 6, 6], rot: [0, 0, 0.5], col: DARK },
    { g: 'head', paint: 1, a: [-40, 104, 1.5], b: [-33.5, 103.6, 5.2], ra: 0.55, rb: 0.5, col: INK, m: 1 },
  ] };
})();
