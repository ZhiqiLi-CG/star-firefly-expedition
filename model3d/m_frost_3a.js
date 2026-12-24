// frost_3a 负冰蟹 — concept: a wide flat crab that lives under a small capsized iceberg. The berg leans back over its tail, and the
// old waterline still runs across it as a slanted border: snow white above, deep sea-ice blue below. One pincer is a huge
// ice-toothed wedge held out like a shield, the other a small quick nipper. Thin high-kneed legs, narrow amber eyes under a hood.
// Units: forward -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#435c8e', DARK = '#26365c', PALE = '#c3dcec', SNOW = '#f3fbff', ICE = '#5fb9e2', FACET = '#cfeaf7', AMB = '#ffb02e', INK = '#10183a';
  const P = [
    // carapace: wide and flat, pale underside, hood over the face, side horns
    { g: 'body', c: [0, 24, 0], r: [23, 9.5, 27], col: MAIN, k: 3 },
    { g: 'body', c: [-1, 17.5, 0], r: [18, 5, 21], col: PALE, k: 2 },
    { g: 'body', a: [-19, 29, 0], b: [-15, 28, 17], ra: 5.2, rb: 4.4, col: MAIN, k: 2, m: 1 },
    { g: 'body', a: [-11, 26, 21], b: [-17, 30, 34], ra: 5, rb: 0.6, col: MAIN, k: 1.4, m: 1 },
    { g: 'body', c: [-21.5, 18.5, 0], r: [3.6, 4.2, 7.5], col: DARK, k: 1 },
    { g: 'jaw', a: [-23, 18.5, 3.4], b: [-25, 12.5, 2.2], ra: 2.5, rb: 1, col: PALE, k: 0.7, m: 1 },
    // eyes: low, forward, lidded by a slanting brow
    { g: 'eye', c: [-24.5, 25.6, 8], r: [4.6, 4.4, 5], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'eye', a: [-28.6, 27.4, 2.8], b: [-22, 32.6, 14.5], ra: 2.5, rb: 2.4, col: DARK, k: 0.5, m: 1 },
  ];
  // the capsized berg, built along its own leaning axis: chunky shafts with short cut tips
  const berg = (a, b, ra, cut = 0.7, rb = 0.8) => { const m = a.map((v, i) => v + (b[i] - v) * cut);
    P.push({ g: 'berg', a, b: m, ra, rb: ra * 0.78, col: ICE, k: 0.8 }, { g: 'berg', a: m, b, ra: ra * 0.78, rb, col: ICE, k: 0.8 }); };
  P.push({ g: 'berg', c: [8, 35, 0], r: [21, 8.5, 22], rot: [0, 0, -0.3], col: ICE, k: 1 });
  berg([8, 38, -3], [30, 84, -6], 16, 0.62, 1.4);
  berg([17, 34, 11], [37, 60, 17], 11, 0.62, 1);
  berg([2, 37, -11], [0, 67, -16], 11, 0.62, 1);
  // tilted waterline: snow above it, old sea ice below (painted from above so that the body and legs stay clean)
  P.push({ g: 'berg', paint: 1, c: [27, 88.5, 0], r: [47, 42, 60], rot: [0, 0, -0.38], col: SNOW });
  // one flat cut facet down the main peak
  P.push({ g: 'berg', paint: 1, a: [26, 76, 4], b: [16, 56, 12], ra: 1.2, rb: 4, col: FACET });
  // big far pincer
  P.push(
    { g: 'armF', a: [-12, 24, -18], b: [-25, 25, -33], ra: 5, rb: 5, col: MAIN, k: 1.4 },
    { g: 'armF', a: [-25, 25, -33], b: [-35, 29, -34], ra: 5.2, rb: 6, col: DARK, k: 1 },
    { g: 'clawF', c: [-45, 36, -32], r: [17, 13, 8.5], rot: [0, 0, -0.62], col: MAIN, k: 1.2 },
    { g: 'clawF', a: [-55, 37, -31], b: [-70, 47, -29], ra: 7.5, rb: 4, col: MAIN, k: 1.6 },
    { g: 'clawF', a: [-70, 47, -29], b: [-73, 58, -28], ra: 5, rb: 0.7, col: SNOW, k: 0.8 },
    { g: 'fingF', a: [-46, 48, -31], b: [-49, 64, -30], ra: 6.5, rb: 5, col: MAIN, k: 1 },
    { g: 'fingF', a: [-49, 64, -30], b: [-62, 73, -28], ra: 6, rb: 0.7, col: SNOW, k: 0.8 },
    { g: 'clawF', a: [-60, 42, -28], b: [-60, 51, -27], ra: 3.4, rb: 0.6, col: SNOW, k: 0.5 },
    { g: 'clawF', a: [-35, 45, -31], b: [-31, 57, -30], ra: 4, rb: 0.6, col: ICE, k: 0.6 },
  );
  // small near nipper
  P.push(
    { g: 'armN', a: [-13, 20, 17], b: [-23, 13, 31], ra: 3.8, rb: 3.4, col: MAIN, k: 1.2 },
    { g: 'armN', a: [-23, 13, 31], b: [-30, 12.5, 32], ra: 3.2, rb: 3.6, col: DARK, k: 0.9 },
    { g: 'clawN', c: [-36, 13, 31], r: [8, 5.6, 4.6], rot: [0, 0.25, -0.1], col: MAIN, k: 1 },
    { g: 'clawN', a: [-41, 11.5, 29.5], b: [-52, 11, 26], ra: 3.3, rb: 0.5, col: SNOW, k: 0.8 },
    { g: 'fingN', a: [-40, 16.5, 30], b: [-50, 19, 26], ra: 3, rb: 0.5, col: SNOW, k: 0.8 },
  );
  // thin high-kneed walking legs, tips of ice
  for (const [x, dx] of [[-3, -7], [6, 4], [14, 15]]) {
    const hip = [x, 20, 20], knee = [x + dx * 0.7, 31, 39], shin = [x + dx * 1.25, 11, 47], tip = [x + dx * 1.45, 0.5, 49];
    P.push({ a: hip, b: knee, ra: 4.4, rb: 4, col: MAIN, k: 1.2, m: 1 }, { a: knee, b: shin, ra: 4, rb: 2.8, col: DARK, k: 0.8, m: 1 }, { a: shin, b: tip, ra: 3.7, rb: 0.5, col: SNOW, k: 0.4, m: 1 });
  }
  const V = [-0.62, 0, 0.78]; // eye decals look half-way to the viewer
  for (const s of [1, -1]) { const e = [-24.5, 25.2, 8 * s], v = s > 0 ? V : [-0.9, 0, 0.3], g = s > 0 ? 'eye' : 'eyeM';
    P.push({ g, paint: 1, c: e.map((q, i) => q + v[i] * 4), r: [2.8, 3, 2.8], col: AMB }, { g, paint: 1, c: e.map((q, i) => q + v[i] * 4.8), r: [1.1, 2.6, 1.1], col: INK }); }
  // idle: sw keeps phase 0 at the still pose
  const sw = (amp, ph = 0) => ({ amp, ph, bias: -amp * Math.sin(ph) });
  const pB = [0, 16, 0], pBerg = [6, 30, 0], pA = [-12, 24, -18], pC = [-35, 29, -34], pF = [-45, 46, -31], pN = [-13, 20, 17], pNC = [-30, 12.5, 32], pNF = [-39, 15.5, 30], pE = [-17, 26, 8], pJ = [-23, 19, 3];
  const anim = {
    body: { piv: pB, ax: 'z', ...sw(0.025) }, berg: { piv: pBerg, ax: 'z', ...sw(0.05, -0.7), up: 'body' },
    armF: { piv: pA, ax: 'z', ...sw(0.07, -0.3), up: 'body' }, clawF: { piv: pC, ax: 'z', ...sw(0.1, -0.8), up: 'armF' }, fingF: { piv: pF, ax: 'z', ...sw(0.2, -1.2), up: 'clawF' },
    armN: { piv: pN, ax: 'z', ...sw(-0.05), up: 'body' }, clawN: { piv: pNC, ax: 'z', ...sw(-0.09, -0.6), up: 'armN' }, fingN: { piv: pNF, ax: 'z', amp: -0.22, f: 2, up: 'clawN' },
    eye: { piv: pE, ax: 'z', amp: 0.05, up: 'body' }, eyeM: { piv: [-17, 26, -8], ax: 'z', amp: 0.05, up: 'body' }, jaw: { piv: pJ, ax: 'x', amp: 0.18, f: 2, up: 'body' },
  };
  // atk: rears the great pincer back, then hacks it down in front like an ice axe, snapping shut; the berg lags and tips after it
  const atk = {
    push: { piv: [0, -500, 0], ax: 'z', amp: 0.005 }, body: { piv: pB, ax: 'z', amp: 0.13, up: 'push' }, berg: { piv: pBerg, ax: 'z', amp: 0.16, d: 0.1, up: 'body' },
    armF: { piv: pA, ax: 'z', amp: 0.2, d: 0.02, up: 'body' }, clawF: { piv: pC, ax: 'z', amp: 0.52, d: 0.05, up: 'armF' }, fingF: { piv: pF, ax: 'z', amp: 0.5, d: 0.08, up: 'clawF' },
    armN: { piv: pN, ax: 'y', amp: 0.45, d: 0.08, up: 'body' }, clawN: { piv: pNC, ax: 'z', amp: -0.3, d: 0.11, up: 'armN' }, fingN: { piv: pNF, ax: 'z', amp: -0.3, d: 0.14, up: 'clawN' },
    eye: { piv: pE, ax: 'z', amp: 0.06, up: 'body' }, eyeM: { piv: [-17, 26, -8], ax: 'z', amp: 0.06, up: 'body' }, jaw: { piv: pJ, ax: 'x', amp: 0.4, d: 0.06, up: 'body' },
  };
  // cast: squats and heaves the berg forward over its face so the peak points at the enemy, both pincers thrown open
  const cast = {
    body: { piv: pB, ax: 'z', amp: 0.12 }, berg: { piv: pBerg, ax: 'z', amp: 0.62, d: 0.05, up: 'body' },
    armF: { piv: pA, ax: 'z', amp: -0.14, d: 0.03, up: 'body' }, clawF: { piv: pC, ax: 'z', amp: 0.12, d: 0.07, up: 'armF' }, fingF: { piv: pF, ax: 'z', amp: -0.65, d: 0.11, up: 'clawF' },
    armN: { piv: pN, ax: 'y', amp: 0.5, d: 0.05, up: 'body' }, clawN: { piv: pNC, ax: 'z', amp: -0.6, d: 0.09, up: 'armN' }, fingN: { piv: pNF, ax: 'z', amp: -0.45, d: 0.13, up: 'clawN' },
    eye: { piv: pE, ax: 'z', amp: 0.06, up: 'body' }, eyeM: { piv: [-17, 26, -8], ax: 'z', amp: 0.06, up: 'body' }, jaw: { piv: pJ, ax: 'x', amp: 0.45, d: 0.05, up: 'body' },
  };
  globalThis.MODEL = { pad: 6, yaw: 0.62, pitch: 0.14, span: 74, cx: -15, cy: 46, anim, atk, cast, parts: P };
})();
