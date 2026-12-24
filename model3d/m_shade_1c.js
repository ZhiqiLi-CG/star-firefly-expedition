// shade_1c 噬月豺王 — concept: a gaunt stilt-legged jackal king whose own shadow has stood up: a flat second self rises
// from its withers like a torn banner. Signature: ears grown into two crescent blades, a mantle of smoke, a bitten moon
// disc on the chest. Final stage of the shade_1 line (jackal -> smoke mane -> standing shadow).
// Units: forward -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#5d5480', DARK = '#322a50', SMOKE = '#9a94b0', BONE = '#ebe5d8', MOON = '#fbf0b0', SHADOW = '#241c40', INK = '#120d22';
  const P = [], HIP = [32, 58, 0], NECK = [-18, 76, 0], HEAD = [-42, 94, 0], ROOT = [8, 80, 0], WAIST = [33, 109, 0], JAW = [-50, 87.5, 0];
  const NSH = [-12, 66, 8], FSH = [-14, 65, -8];
  // chain of round cones through pts [x, y, z, radius]
  const chain = (g, pts, col, k, extra) => pts.slice(1).forEach((q, i) => { const p = pts[i]; P.push({ g: Array.isArray(g) ? g[i] : g, a: p.slice(0, 3), b: q.slice(0, 3), ra: p[3], rb: q[3], col, k: i ? 1.2 : k, ...extra }); });
  const dot = (g, c, r, col, rot, extra) => P.push({ g, paint: 1, c, r: typeof r === 'number' ? [r, r, r] : r, rot: rot || [0, 0, 0], col, ...extra });

  const foot = (g, x, z) => P.push({ g, c: [x, 2.8, z], r: [5.6, 2.8, 3.6], col: DARK, k: 1.2 }, { g, a: [x - 3.5, 2.6, z - 1.9], b: [x - 10.5, 0.6, z - 2.6], ra: 1.7, rb: 0.3, col: BONE, k: 0.4 }, { g, a: [x - 3.5, 2.6, z + 1.9], b: [x - 10.5, 0.6, z + 2.6], ra: 1.7, rb: 0.3, col: BONE, k: 0.4 });

  const anim = {
    torso: { piv: HIP, ax: 'z', amp: 0.014 }, neck: { piv: NECK, ax: 'z', amp: 0.05, ph: -0.6, up: 'torso' }, head: { piv: HEAD, ax: 'z', amp: 0.05, ph: -1.2, up: 'neck' },
    jaw: { piv: JAW, ax: 'z', amp: 0.04, bias: 0.05, up: 'head' }, ear: { piv: [-38, 98, 5], ax: 'x', amp: 0.09, ph: 0.8, up: 'head' },
    m1: { piv: [-10, 82, 0], ax: 'z', amp: 0.1, ph: -0.4, up: 'torso' }, m2: { piv: [-4, 76, 0], ax: 'z', amp: 0.12, ph: -1.5, up: 'torso' }, m3: { piv: [-6, 68, 0], ax: 'z', amp: 0.13, ph: -2.6, up: 'torso' },
    sh: { piv: ROOT, ax: 'z', amp: 0.07, ph: 1.2, up: 'torso' }, sh2: { piv: WAIST, ax: 'z', amp: 0.11, ph: 0.3, up: 'sh' }, rag: { piv: [38, 114, 0], ax: 'z', amp: 0.16, ph: -0.9, up: 'sh' },
    tail: { piv: [44, 60, 0], ax: 'y', amp: 0.14 }, tail1: { piv: [60, 48, 0], ax: 'z', amp: 0.2, ph: -0.8, up: 'tail' }, tail2: { piv: [60, 48, 0], ax: 'z', amp: 0.2, ph: -2.2, up: 'tail' },
  };
  // strike: the king snaps low while its shadow sweeps over its head and bites first
  const atk = {
    torso: { piv: HIP, ax: 'z', amp: 0.07, wind: 1.3 }, leg1: { piv: NSH, ax: 'z', amp: -0.2, up: 'torso' }, leg2: { piv: FSH, ax: 'z', amp: -0.34, wind: 0.5, up: 'torso' },
    neck: { piv: NECK, ax: 'z', amp: 0.62, wind: 0.4, d: 0.05, up: 'torso' }, head: { piv: HEAD, ax: 'z', amp: -0.3, d: 0.08, up: 'neck' }, jaw: { piv: JAW, ax: 'z', amp: 0.42, wind: 0, d: 0.04, up: 'head' },
    ear: { piv: [-38, 98, 5], ax: 'z', amp: -0.95, wind: 0.1, d: 0.03, up: 'head' },
    m1: { piv: [-10, 82, 0], ax: 'z', amp: 0.35, d: 0.08, up: 'torso' }, m2: { piv: [-4, 76, 0], ax: 'z', amp: 0.35, d: 0.12, up: 'torso' }, m3: { piv: [-6, 68, 0], ax: 'z', amp: 0.35, d: 0.16, up: 'torso' },
    sh: { piv: ROOT, ax: 'z', amp: 0.98, wind: 0.3, up: 'torso' }, sh2: { piv: WAIST, ax: 'z', amp: -0.42, wind: -0.5, d: 0.05, up: 'sh' }, rag: { piv: [38, 114, 0], ax: 'z', amp: -0.5, wind: 0.3, d: 0.1, up: 'sh' },
    sjaw: { piv: [15, 129, 0], ax: 'z', amp: 0.45, wind: 0, d: 0.04, up: 'sh2' },
    tail: { piv: [44, 60, 0], ax: 'z', amp: 0.3, wind: 0.8 }, tail1: { piv: [60, 48, 0], ax: 'z', amp: 0.3, d: 0.07, up: 'tail' }, tail2: { piv: [60, 48, 0], ax: 'z', amp: 0.4, d: 0.12, up: 'tail' },
  };
  // cast: head thrown back in a howl, crescents opened wide, smoke flares, the shadow stretches up and back over it
  const cast = {
    torso: { piv: HIP, ax: 'z', amp: -0.1 }, leg1: { piv: NSH, ax: 'z', amp: 0.1, up: 'torso' }, leg2: { piv: FSH, ax: 'z', amp: -0.4, up: 'torso' },
    neck: { piv: NECK, ax: 'z', amp: -0.2, d: 0.03, up: 'torso' }, head: { piv: HEAD, ax: 'z', amp: -0.55, d: 0.06, up: 'neck' }, jaw: { piv: JAW, ax: 'z', amp: 0.5, wind: 0, d: 0.1, up: 'head' },
    ear: { piv: [-38, 98, 5], ax: 'z', amp: 0.55, d: 0.06, up: 'head' },
    m1: { piv: [-10, 82, 0], ax: 'z', amp: 0.3, d: 0.05, up: 'torso' }, m2: { piv: [-4, 76, 0], ax: 'z', amp: 0.3, d: 0.08, up: 'torso' }, m3: { piv: [-6, 68, 0], ax: 'z', amp: 0.25, d: 0.11, up: 'torso' },
    sh: { piv: ROOT, ax: 'z', amp: -0.22, up: 'torso' }, sh2: { piv: WAIST, ax: 'z', amp: -0.2, d: 0.06, up: 'sh' }, rag: { piv: [38, 114, 0], ax: 'z', amp: 0.35, d: 0.1, up: 'sh' },
    sjaw: { piv: [15, 129, 0], ax: 'z', amp: 0.5, wind: 0, d: 0.1, up: 'sh2' },
    tail: { piv: [44, 60, 0], ax: 'z', amp: 0.35 }, tail1: { piv: [60, 48, 0], ax: 'z', amp: 0.35, d: 0.06, up: 'tail' }, tail2: { piv: [60, 48, 0], ax: 'z', amp: -0.2, d: 0.1, up: 'tail' },
  };

  // standing shadow: thin in z, so it reads as a cut-out banner
  const flat = (g, c, r, a, k) => P.push({ g, c, r: [r[0], r[1], 2.6], rot: [0, 0, a], col: SHADOW, k });
  flat('sh', [14.6, 90.2, 0], [16, 7, 0], 1.0, 3);
  flat('sh', [30.7, 108.9, 0], [17, 11, 0], 1.35, 5);
  chain('sh2', [[34.8, 116.6, 0, 8], [26, 132, 0, 6.5]], SHADOW, 4);
  chain('sh2', [[23, 134, 0, 7.4], [0, 129.5, 0, 2.2]], SHADOW, 3);
  chain('sjaw', [[17, 129, 0, 3.6], [3, 123, 0, 1]], SHADOW, 1);
  chain('sh2', [[26, 137, 3, 2.8], [37, 145, 5, 4], [38, 156, 7, 3], [29, 166, 8, 0.3]], SHADOW, 1.5);
  chain('sh2', [[21, 138, -3, 2.6], [27, 148, -5, 3.4], [24, 157, -7, 2.4], [14, 163, -8, 0.3]], SHADOW, 1.5);
  chain('rag', [[35.8, 116.6, 0, 8], [57, 123, 0, 5], [77, 137, 0, 0.4]], SHADOW, 4);
  chain('rag', [[34.8, 105.6, 0, 7], [55.1, 106.7, 0, 4.6], [80.1, 117.7, 0, 0.4]], SHADOW, 4);
  chain('rag', [[25.8, 94.6, 0, 6], [43.2, 92.4, 0, 4], [63, 99, 0, 0.4]], SHADOW, 4);

  // tail: one root, two wisps
  chain('tail', [[42, 61, 0, 5], [61, 48, 0, 5.4]], MAIN, 4);
  chain('tail1', [[60, 48, 0, 5.4], [75, 45, 3, 5], [87, 54, 5, 3], [86, 66, 5, 0.3]], SMOKE, 1);
  chain('tail2', [[60, 47, 0, 5], [68, 33, -2, 4.4], [80, 27, -3, 2.6], [90, 32, -3, 0.3]], SMOKE, 1);
  // hind legs, long and thin
  for (const [z, dx] of [[-8.5, -2], [8.5, 13]]) {
    P.push({ c: [30 + dx * 0.5, 50, z], r: [9, 14, 6], rot: [0, 0, -0.35 + dx * 0.04], col: MAIN, k: 3.5 });
    chain(null, [[25 + dx, 41, z, 4.8], [40 + dx, 24, z, 2.7]], MAIN, 2.5);
    chain(null, [[40 + dx, 24, z, 2.7], [33 + dx, 5, z, 2.3]], DARK, 1.2);
    foot(null, 30 + dx, z);
  }
  // sloping body: narrow hips, hollow waist, deep keel chest
  P.push(
    { c: [32, 58, 0], r: [12, 9.5, 8.5], rot: [0, 0, -0.3], col: MAIN, k: 4 },
    { g: 'torso', a: [28, 62, 0], b: [4, 70, 0], ra: 7, rb: 9.5, col: MAIN, k: 5 },
    { g: 'torso', c: [-10, 69, 0], r: [14.5, 18, 11], rot: [0, 0, -0.25], col: MAIN, k: 6 },
  );
  // forelegs: far one a step ahead
  chain('leg2', [[-14, 62, -8, 5.8], [-19, 43, -9.5, 3.2]], MAIN, 3);
  chain('leg2', [[-19, 43, -9.5, 3.2], [-33, 22, -9.5, 2.4], [-36, 5, -9.5, 2.2]], DARK, 1.2);
  foot('leg2', -39, -9.5);
  chain('leg1', [[-10, 62, 8.5, 6], [-3, 43, 10, 3.3]], MAIN, 3);
  chain('leg1', [[-3, 43, 10, 3.3], [-9, 22, 10, 2.5], [-11, 5, 10, 2.3]], DARK, 1.2);
  foot('leg1', -14, 10);
  // neck, long narrow head
  P.push(
    { g: 'neck', a: [-16, 77, 0], b: [-39, 93, 0], ra: 9, rb: 6, col: MAIN, k: 5 },
    { g: 'head', c: [-46, 94, 0], r: [10.5, 7.2, 7], rot: [0, 0, 0.2], col: MAIN, k: 2.5 },
    { g: 'head', a: [-51, 92.6, 0], b: [-71, 86, 0], ra: 5, rb: 2.4, col: MAIN, k: 3 },
    { g: 'jaw', a: [-50, 87.5, 0], b: [-67, 82.2, 0], ra: 2.8, rb: 1.3, col: DARK, k: 0.8 },
    { g: 'head', c: [-73, 86.8, 0], r: [2.2, 1.8, 2.2], col: INK, k: 0.5 },
  );
  P.push({ g: 'head', a: [-57, 95.6, 4.6], b: [-43, 101, 6.6], ra: 1.2, rb: 1.9, col: DARK, k: 0.6, m: 1 }); // brow
  // crescent-blade ears
  chain('ear', [[-42, 98, 4.5, 1.8], [-31, 103, 7, 3.6], [-23.5, 112, 9.5, 4.6], [-22.5, 123, 11.5, 4], [-28, 133, 13, 2.4], [-39, 141, 14, 0.2]], DARK, 1, { m: 1 });
  // mantle of smoke: a collar and wisps streaming back
  P.push({ g: 'torso', c: [-19, 81, 0], r: [7, 13, 12], rot: [0, 0, 0.8], col: SMOKE, k: 1 });
  chain('m1', [[-22, 87, 3, 5.5], [-6, 95, 6, 7.4], [9, 97, 8, 4.6], [22, 107, 8, 0.3]], SMOKE, 3);
  chain('m2', [[-12, 83, 8, 7], [6, 83, 12, 8.4], [22, 78, 14, 5.4], [32, 80, 14, 3], [42, 90, 14, 0.3]], SMOKE, 3);
  chain('m3', [[-9, 75, 10, 5.6], [5, 71, 13, 6], [17, 65, 14, 3], [29, 67, 14, 0.3]], SMOKE, 3);

  // paint: bone mask, sharp eye
  dot('head', [-60, 91, 0], [15, 5.6, 9], BONE, [0, 0, 0.3]);
  dot('head', [-52, 95.8, 6], [7.6, 2.5, 4], INK, [0, 0, 0.5], { m: 1 });
  dot('head', [-53.6, 94.6, 6.4], [4.2, 1.05, 4], MOON, [0, 0, 0.5], { m: 1 });
  dot('sh2', [15.5, 135, 2], [4.6, 1.3, 4], MOON, [0, 0, 0.5]);
  // ear tips
  dot('ear', [-35, 138, 13.4], [9.5, 5.5, 5], MOON, [0, 0, -0.63], { m: 1 });
  // bitten moon on the chest
  dot('torso', [-20.5, 61, 7.5], 7.8, MOON);
  dot('torso', [-16, 66, 10.5], 5, MAIN);
  globalThis.MODEL = { pad: 9, yaw: 0.62, pitch: 0.12, span: 86, cy: 82, cx: 9, anim, atk, cast, parts: P };
})();
