// flame_1a 绒焰仔 — concept: a fox kit whose tail tip holds a dandelion clock made of fire. It sits up alert, big ears,
// fluffy cream ruff; the flame puff on its curled tail sheds spark-seeds. Signature: ears, ruff, dandelion flame.
// Units: forward -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#e65424', BELLY = '#fff0dc', SOCK = '#3a1c26', FL = '#ff9a1e', FY = '#ffd84a', IRIS = '#f0a020', INK = '#10183a', MOUTH = '#a3203a';
  const P = [
    // haunches + upright torso + chest
    { c: [8, 13, 7], r: [11, 11, 6], rot: [0, 0, 0.2], col: MAIN, k: 5, m: 1 },
    { g: 'torso', c: [1, 27, 0], r: [11, 17, 10], rot: [0, 0, 0.3], col: MAIN, k: 6 },
    { g: 'torso', c: [-7, 39, 0], r: [10, 11, 9.5], col: MAIN, k: 6 },
    // neck + head
    { g: 'torso', a: [-8, 44, 0], b: [-12, 56, 0], ra: 7.4, rb: 6.6, col: MAIN, k: 5 },
    { g: 'head', c: [-15, 62, 0], r: [10.5, 9.4, 9.4], col: MAIN, k: 5 },
    { g: 'head', a: [-21, 59.5, 0], b: [-34, 56, 0], ra: 5.6, rb: 2.6, col: MAIN, k: 4 },
    { g: 'head', c: [-35, 56.4, 0], r: [2.2, 1.8, 2], col: INK, k: 0.8 },
    // lower jaw and mouth lining, hidden inside the closed muzzle; they only show when a clip opens the jaw
    { g: 'jaw', a: [-21, 57.6, 0], b: [-31, 55.4, 0], ra: 3, rb: 1.3, col: MAIN, k: 0.4 },
    { g: 'maw', a: [-21, 58.6, 0], b: [-28, 57, 0], ra: 3.2, rb: 1.6, col: MOUTH, k: 0.4 },
    // big ears
    { g: 'ear', a: [-12, 69, 5.5], b: [-5, 92, 9], ra: 7, rb: 1, col: MAIN, k: 2, m: 1 },
    // cheek tufts and fluffy ruff
    { g: 'head', a: [-9, 57, 7], b: [-2, 54.5, 8.2], ra: 2.6, rb: 0.3, col: BELLY, k: 1.6, m: 1 },
    { g: 'torso', c: [-12, 42, 0], r: [6.5, 9, 7.5], col: BELLY, k: 3 },
    { g: 'torso', a: [-13, 38, 0], b: [-17, 29, 0], ra: 4.6, rb: 0.5, col: BELLY, k: 2 },
    // front legs, socks, paws
    { g: 'fleg', a: [-8, 34, 6], b: [-9.5, 16, 6.2], ra: 4.2, rb: 3, col: MAIN, k: 3, m: 1 },
    { g: 'fleg', a: [-9.5, 16, 6.2], b: [-10.5, 4, 6.2], ra: 3, rb: 2.8, col: SOCK, k: 1.4, m: 1 },
    { g: 'fleg', c: [-13, 2.4, 6.2], r: [4.6, 2.4, 3.3], col: SOCK, k: 1.6, m: 1 },
    // hind feet
    { a: [9, 6, 10.4], b: [-2, 3, 10.4], ra: 3.6, rb: 3, col: SOCK, k: 2, m: 1 },
    { c: [-3.5, 2.3, 10.4], r: [4.6, 2.3, 3.3], col: SOCK, k: 1.6, m: 1 },
    // tail curling up behind
    { g: 'tail', a: [15, 9, -2], b: [29, 17, -3], ra: 5, rb: 7, col: MAIN, k: 4 },
    { g: 'tail2', a: [29, 17, -3], b: [34, 33, -2], ra: 7, rb: 6.2, col: MAIN, k: 3 },
    { g: 'tail3', a: [34, 33, -2], b: [31, 45, 0], ra: 6.2, rb: 4.8, col: MAIN, k: 2.5 },
    { g: 'tail3', c: [30.5, 48, 0], r: [5, 4.6, 5], col: BELLY, k: 2.2 },
    // the dandelion clock of fire on the tail tip
    { g: 'tail3', c: [30, 57, 0], r: [6.6, 6.4, 6.6], col: FY, k: 1.2 },
    // eyes: round and alert
    { g: 'head', c: [-20.5, 63.8, 6.6], r: [4.2, 4.3, 2.8], col: '#ffffff', k: 0.6 },
  ];
  // flame tongues fanning out of the puff and curling upwards (fire rises)
  for (const [a, L, z] of [[1.57, 21, 0], [2.25, 17, 2.5], [0.9, 17, -2.5], [2.85, 12, 4], [0.3, 12, -4], [1.95, 14, -4.5], [1.2, 14, 4.5]]) { const mx = 30 + Math.cos(a) * L * 0.55, my = 57 + Math.sin(a) * L * 0.55, a2 = a + (1.57 - a) * 0.6, g = z > 0 || L > 20 ? 'flA' : 'flB'; P.push({ g, a: [30 + Math.cos(a) * 2, 57 + Math.sin(a) * 2, z * 0.4], b: [mx, my, z], ra: 4, rb: 2, col: FL, k: 1 }, { g, a: [mx, my, z], b: [mx + Math.cos(a2) * L * 0.5, my + Math.sin(a2) * L * 0.5, z], ra: 2, rb: 0.3, col: FL, k: 0.6 }); }
  P.push(
    { g: 'jaw', paint: 1, a: [-21, 55.6, 0], b: [-31, 54, 0], ra: 2, rb: 1, col: BELLY },
    { g: 'maw', paint: 1, a: [-21, 58.6, 0], b: [-28, 57, 0], ra: 3.5, rb: 1.9, col: MOUTH },
    // paint: chest/belly, muzzle, ear insides, ear tips, tail band, iris, pupil, mouth
    { g: 'torso', paint: 1, c: [-9, 27, 0], r: [5, 13, 8], rot: [0, 0, 0.3], col: BELLY },
    { g: 'head', paint: 1, c: [-27, 54.5, 0], r: [10, 3.4, 6.6], rot: [0, 0, 0.2], col: BELLY },
    { g: 'ear', paint: 1, a: [-10.5, 71, 8.3], b: [-5.5, 88, 11.3], ra: 3.2, rb: 0.8, col: BELLY, m: 1 },
    { g: 'ear', paint: 1, c: [-5.5, 90, 9], r: [3.4, 4.6, 4], col: SOCK, m: 1 },
    { g: 'torso', paint: 1, a: [-2, 34, 9.4], b: [10, 22, 9.6], ra: 2.2, rb: 0.6, col: FY, m: 1 },
    { g: 'head', paint: 1, c: [-21.9, 63.6, 9], r: [3, 3.3, 2.2], col: IRIS },
    { g: 'head', paint: 1, c: [-22.5, 63.6, 9.7], r: [1.5, 1.9, 1.6], col: INK },
    { g: 'tail3', paint: 1, c: [30, 58, 4.5], r: [4.2, 4.4, 3.4], col: '#fff4c8' },
    { g: 'head', paint: 1, a: [-33, 54.4, 2.6], b: [-26, 54, 5.6], ra: 0.5, rb: 0.45, col: INK, m: 1 },
  );
  // stage size: scale the whole model (feet stay on y = 0)
  const SC = 0.66; for (const p of P) { for (const key of ['c', 'r', 'a', 'b']) if (p[key]) p[key] = p[key].map((v) => v * SC); if (p.ra != null) { p.ra *= SC; p.rb *= SC; } p.k = (p.k == null ? 3 : p.k) * SC; }
  // idle: head nod, ear flick, curled tail swaying in three segments, two sets of flame tongues flickering against each other
  const anim = { head: { piv: [-11, 54, 0], ax: 'z', amp: 0.08 }, ear: { piv: [-12, 69, 5.5], ax: 'z', amp: 0.13, f: 2, ph: 0.8, up: 'head' },
    tail: { piv: [15, 9, -2], ax: 'y', amp: 0.2 }, tail2: { piv: [29, 17, -3], ax: 'z', amp: 0.1, ph: -0.2, up: 'tail' }, tail3: { piv: [34, 33, -2], ax: 'z', amp: 0.15, ph: -0.4, up: 'tail2' },
    flA: { piv: [30, 57, 0], ax: 'z', amp: 0.16, f: 2, up: 'tail3' }, flB: { piv: [30, 57, 0], ax: 'z', amp: -0.16, f: 2, up: 'tail3' },
    jaw: { piv: [-19, 58, 0], ax: 'z', amp: 0, up: 'head' }, maw: { piv: [-19, 58, 0], ax: 'z', amp: 0, up: 'head' } };
  // atk: mousing pounce — rocks back on its haunches, then dives forward with both forepaws stretched out and jaws open, tail streaming behind
  const atk = { torso: { piv: [8, 10, 0], ax: 'z', amp: 0.42 }, head: { piv: [-11, 54, 0], ax: 'z', amp: -0.22, up: 'torso', d: 0.04 }, ear: { piv: [-12, 69, 5.5], ax: 'z', amp: -0.45, d: 0.12, up: 'head' },
    jaw: { piv: [-19, 58, 0], ax: 'z', amp: 0.65, up: 'head', d: 0.05, wind: 0.0, rebound: 0.0 }, maw: { piv: [-19, 58, 0], ax: 'z', amp: 0.42, up: 'head', d: 0.05, wind: 0.0, rebound: 0.0 }, fleg: { piv: [-8, 35, 6], ax: 'z', amp: -1.3, up: 'torso', d: 0.03 },
    tail: { piv: [15, 9, -2], ax: 'z', amp: -0.2, d: 0.04 }, tail2: { piv: [29, 17, -3], ax: 'z', amp: -0.35, d: 0.1, up: 'tail' }, tail3: { piv: [34, 33, -2], ax: 'z', amp: -0.35, d: 0.15, up: 'tail2' },
    flA: { piv: [30, 57, 0], ax: 'z', amp: 0.2, up: 'tail3', d: 0.2 }, flB: { piv: [30, 57, 0], ax: 'z', amp: -0.2, up: 'tail3', d: 0.2 } };
  // cast: sits up begging-tall, yips at the sky with the paws lifted, tail stretched high and the dandelion fire bursting open
  const cast = { torso: { piv: [8, 10, 0], ax: 'z', amp: -0.14 }, head: { piv: [-11, 54, 0], ax: 'z', amp: -0.45, up: 'torso', d: 0.05 }, ear: { piv: [-12, 69, 5.5], ax: 'z', amp: 0.35, d: 0.11, up: 'head' },
    jaw: { piv: [-19, 58, 0], ax: 'z', amp: 0.65, up: 'head', d: 0.07, wind: 0.0, rebound: 0.0 }, maw: { piv: [-19, 58, 0], ax: 'z', amp: 0.42, up: 'head', d: 0.07, wind: 0.0, rebound: 0.0 }, fleg: { piv: [-8, 35, 6], ax: 'z', amp: -0.6, up: 'torso', d: 0.06 },
    tail: { piv: [15, 9, -2], ax: 'z', amp: -0.12, d: 0.04 }, tail2: { piv: [29, 17, -3], ax: 'z', amp: -0.12, up: 'tail', d: 0.1 }, tail3: { piv: [34, 33, -2], ax: 'z', amp: 0.1, up: 'tail2', d: 0.14 },
    flA: { piv: [30, 57, 0], ax: 'z', amp: 0.5, up: 'tail3', d: 0.19 }, flB: { piv: [30, 57, 0], ax: 'z', amp: -0.5, up: 'tail3', d: 0.19 } };
  // bias = -amp*sin(ph): phase lags without changing the still pose at phase 0
  for (const C of [atk, cast]) for (const q of Object.values(C)) q.piv = q.piv.map((v) => v * SC);
  for (const q of Object.values(anim)) { q.bias = -q.amp * Math.sin(q.ph || 0); q.piv = q.piv.map((v) => v * SC); }
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 80, cy: 62, cx: 8, anim, atk, cast, parts: P };  // same span/cy as flame_1b / flame_1c
})();
