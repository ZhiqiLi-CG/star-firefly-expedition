// shade_1b 烟鬃豺 — concept: a high-shouldered, stilt-legged jackal whose mane never settles: it streams back from the
// nape as ropes of smoke, and its tail has split into two wisps. Bone mask, cold moon eyes, plain ink-dark legs.
// Middle stage of shade_1 (wisp tail -> smoke mane + twin tail -> smoke mantle and shadow-self).
// Units: forward -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#50476e', DARK = '#231d38', SMOKE = '#8f8aa3', HAZE = '#c9c5d3', BONE = '#efe9db', MOON = '#ffe98f', INK = '#120e20', MOUTH = '#5d3f78';
  const HIP = [26, 46, 0], NECK = [-22, 58, 0], HEAD = [-40, 73, 0];
  const P = [], anim = {}, atk = {}, cast = {};
  // far limbs, then near limbs: long thin bones with a clear hock / wrist, two bone cuffs each
  const cuff = (g, a, b, t, z, r) => P.push({ g, paint: 1, a: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z], b: [a[0] + (b[0] - a[0]) * (t + 0.05), a[1] + (b[1] - a[1]) * (t + 0.05), z], ra: r, rb: r, col: BONE });
  const cuffs = [];
  const hind = (z, x) => {
    const K = [x - 4, 29, z], H = [x + 11, 19, z], F = [x + 5, 4, z];
    P.push({ c: [x + 1, 41, z], r: [9, 13, 6], rot: [0, 0, -0.25], col: MAIN, k: 4 }, { a: K, b: H, ra: 5, rb: 2.9, col: MAIN, k: 2.5 },
      { a: H, b: F, ra: 2.9, rb: 2.5, col: DARK, k: 1.2 }, { a: [x + 5, 2.7, z], b: [x - 3, 2.2, z], ra: 2.8, rb: 2.2, col: DARK, k: 1.2 });
    cuffs.push(['', H, F, 0.3, z], ['', H, F, 0.62, z]);
  };
  const fore = (g, g2, z, S, W, F) => {
    P.push({ g, a: S, b: W, ra: 6, rb: 3.1, col: MAIN, k: 3 }, { g: g2, a: W, b: F, ra: 3.1, rb: 2.5, col: DARK, k: 1.2 },
      { g: g2, a: [F[0] - 0.5, F[1] - 1.6, z], b: [F[0] - 8, F[1] - (g === 'foreN' ? 4.5 : 2.1), z], ra: 2.8, rb: 2.1, col: DARK, k: 1.2 });
    cuffs.push([g2, W, F, 0.3, z], [g2, W, F, 0.62, z]);
  };
  const SN = [-18, 47, 8], WN = [-37, 35, 9], FN = [-35, 17, 9], SF = [-18, 47, -8], WF = [-12, 25, -9], FF = [-15, 4.3, -9];
  hind(-7.5, 19); hind(7.5, 29);
  P.push(
    // body: narrow loin, deep keel chest, high withers
    { c: HIP, r: [12, 10.5, 9], rot: [0, 0, -0.2], col: MAIN, k: 5 },
    { g: 'torso', a: [22, 47, 0], b: [-2, 51, 0], ra: 8.2, rb: 9, col: MAIN, k: 6 },
    { g: 'torso', c: [-13, 51, 0], r: [13.5, 14, 9.6], rot: [0, 0, -0.35], col: MAIN, k: 6 },
  );
  fore('foreF', 'shinF', -9, SF, WF, FF); fore('foreN', 'shinN', 9, SN, WN, FN);
  P.push(
    { g: 'neck', a: [-20, 58, 0], b: [-39, 73, 0], ra: 9, rb: 6.6, col: MAIN, k: 6 },
    // head: flat skull, long fine muzzle
    { g: 'head', c: [-44, 75, 0], r: [9.5, 7.2, 7.8], rot: [0, 0, 0.2], col: MAIN, k: 3 },
    { g: 'head', a: [-49, 73.5, 0], b: [-64, 68, 0], ra: 5, rb: 2.6, col: MAIN, k: 3.5 },
    { g: 'head', c: [-66, 68.8, 0], r: [2.2, 1.8, 2.1], col: INK, k: 0.6 },
    { g: 'maw', a: [-50, 70.5, 0], b: [-61, 66.8, 0], ra: 2.9, rb: 1.5, col: MOUTH, k: 0.4 },
    { g: 'jaw', a: [-49, 69, 0], b: [-61, 65, 0], ra: 3, rb: 1.5, col: DARK, k: 0.6 },
    // tall ears, laid slightly back
    { g: 'ear', c: [-38, 90, 7], r: [5.4, 13.5, 2.2], rot: [0.2, 0.5, -0.12], col: MAIN, k: 1.6, m: 1 },
    { g: 'ear', a: [-37.6, 95, 8.4], b: [-30, 113, 11.5], ra: 3.9, rb: 0.3, col: MAIN, k: 2.5, m: 1 },
  );
  // smoke ropes: a curve of 4 points; the first span moves with the root group, the rest with the lagging tip group
  const T = { up: 'torso' };
  const rope = (id, up, pts, rad, cols, o) => {
    const g = id, g2 = id + 't', piv = pts[0], piv2 = pts[1];
    for (let i = 0; i < 3; i++) P.push({ g: i ? g2 : g, a: pts[i], b: pts[i + 1], ra: rad[i], rb: rad[i + 1], col: cols[i], k: i ? 2.4 : 2 });
    const link = up ? { up } : {};
    anim[g] = { piv, ax: 'z', amp: o.i, ph: o.ph, ...link }; anim[g2] = { piv: piv2, ax: 'z', amp: o.i * 1.9, ph: o.ph - 1.1, up: g };
    atk[g] = { piv, ax: 'z', amp: o.a, d: o.d, wind: 0.6, ...link }; atk[g2] = { piv: piv2, ax: 'z', amp: o.a * 0.8, d: o.d + 0.09, wind: 0.6, up: g };
    cast[g] = { piv, ax: 'z', amp: o.c, d: o.d, wind: 0.25, ...link }; cast[g2] = { piv: piv2, ax: 'z', amp: o.ct, d: o.d + 0.08, wind: 0.25, up: g };
  };
  const C = [DARK, SMOKE, HAZE];
  rope('m3', 'neck', [[-24, 63, -7], [-4, 74, -11], [18, 65, -12], [44, 74, -11]], [6, 5.4, 4, 0.3], C, { i: 0.07, ph: -2, a: 0.2, d: 0.12, c: 0.3, ct: 0.3 });
  rope('m0', 'neck', [[-34, 77, 0], [-16, 94, 0], [7, 93, 0], [24, 110, 0]], [6, 6, 4.4, 0.3], C, { i: 0.07, ph: 0, a: -0.35, d: 0.04, c: 0.55, ct: 0.35 });
  rope('m1', 'neck', [[-28, 69, 2], [-4, 80, 3], [20, 75, 4], [42, 90, 4]], [7, 6.2, 4.6, 0.3], C, { i: 0.07, ph: -0.8, a: -0.25, d: 0.07, c: 0.6, ct: 0.3 });
  rope('m2', 'neck', [[-28, 65, 7], [-8, 67, 12], [10, 57, 13], [29, 64, 13]], [6.4, 5.4, 3.8, 0.3], C, { i: 0.06, ph: -1.6, a: -0.18, d: 0.1, c: 0.5, ct: 0.35 });
  // small curls peeling off the top rope and the upper tail
  P.push({ g: 'm0t', a: [-3, 95, 0], b: [2, 106, 0], ra: 3.6, rb: 0.3, col: SMOKE, k: 3 }, { g: 'tat', a: [66, 76, 5], b: [54, 90, 5], ra: 4, rb: 0.3, col: SMOKE, k: 3 });
  // twin tail: one dark stem, two wisps parting from it
  P.push({ g: 'tail', a: [34, 49, 0], b: [47, 47, 0], ra: 5.2, rb: 5, col: MAIN, k: 4 });
  anim.tail = { piv: [35, 49, 0], ax: 'z', amp: 0.08 }; atk.tail = { piv: [35, 49, 0], ax: 'z', amp: 0.2 }; cast.tail = { piv: [35, 49, 0], ax: 'z', amp: 0.25 };
  rope('ta', 'tail', [[46, 48, 1], [66, 58, 4], [66, 80, 5], [82, 98, 5]], [5, 7.4, 5.6, 0.3], C, { i: 0.09, ph: -0.6, a: -0.12, d: 0.06, c: -0.2, ct: -0.15 });
  rope('tb', 'tail', [[46, 46, -1], [64, 34, -3], [82, 42, -4], [98, 33, -4]], [5, 6.6, 5, 0.3], C, { i: 0.09, ph: -1.7, a: 0.3, d: 0.1, c: -0.15, ct: -0.2 });
  P.push(
    // paint: chest, bone mask with a dark cheek line, eyes, ear linings
    { g: 'torso', paint: 1, c: [-24, 45, 0], r: [6, 11, 7], rot: [0, 0, 0.3], col: SMOKE },
    { g: 'head', paint: 1, a: [-48, 80, 0], b: [-63, 71, 0], ra: 5, rb: 3.6, col: BONE },
    { g: 'head', paint: 1, c: [-50.5, 75, 0], r: [7, 6.2, 10], rot: [0, 0, 0.3], col: BONE },
    { g: 'head', paint: 1, a: [-47, 78, 6], b: [-38, 83, 6.5], ra: 2.6, rb: 0.4, col: BONE, m: 1 },
    { g: 'head', paint: 1, a: [-47, 72, 7.5], b: [-35, 70.5, 8], ra: 2.6, rb: 0.3, col: BONE, m: 1 },
    { g: 'head', paint: 1, c: [-48.6, 76, 6.6], r: [5.2, 2.3, 3.4], rot: [0, 0.4, -0.42], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-49, 75.8, 6.8], r: [3.7, 1.3, 3.4], rot: [0, 0.4, -0.42], col: MOON, m: 1 },
    { g: 'head', paint: 1, c: [-49.4, 75.7, 7], r: [0.7, 1.7, 3.4], col: INK, m: 1 },
    { g: 'maw', paint: 1, a: [-50, 70.5, 0], b: [-61, 66.8, 0], ra: 3.1, rb: 1.7, col: MOUTH },
    { g: 'ear', paint: 1, c: [-39.4, 90, 9.4], r: [2.9, 10.5, 2.2], rot: [0.2, 0.5, -0.12], col: DARK, m: 1 },
    { g: 'ear', paint: 1, c: [-31, 110, 11.2], r: [5.5, 8, 5], col: DARK, m: 1 },
    // ink saddle running from the withers into the tail
    { g: 'torso', paint: 1, c: [2, 60, 0], r: [26, 6, 10], rot: [0, 0, -0.12], col: DARK },
  );
  const head = { piv: HEAD, ax: 'z', up: 'neck' }, neck = { piv: NECK, ax: 'z', up: 'torso' }, ear = { piv: [-41, 79, 5], ax: 'z', up: 'head' }, jaw = { piv: [-49, 70, 0], ax: 'z', up: 'head' };
  const tor = { piv: HIP, ax: 'z' };
  Object.assign(anim, { torso: { ...tor, amp: 0.012 }, neck: { ...neck, amp: 0.05, ph: -0.4 }, head: { ...head, amp: -0.05, ph: -0.9 }, ear: { ...ear, amp: 0.1, f: 2, ph: 0.6 },
    jaw: { ...jaw, amp: 0 }, maw: { ...jaw, amp: 0 }, foreN: { piv: SN, ax: 'z', amp: -0.04, ph: -0.8, ...T }, shinN: { piv: WN, ax: 'z', amp: -0.09, ph: -1.4, up: 'foreN' } });
  // atk: springs off the hind legs, neck shoots out for the bite, the raised forepaw rakes; mane and tails whip after it
  Object.assign(atk, { torso: { ...tor, amp: -0.3, wind: -0.1 }, neck: { ...neck, amp: 0.55, d: 0.04, wind: 0.6 }, head: { ...head, amp: -0.12, d: 0.07 }, ear: { ...ear, amp: -0.4, d: 0.1 },
    jaw: { ...jaw, amp: 0.55, d: 0.07, wind: 0, rebound: 0 }, maw: { ...jaw, amp: 0.3, d: 0.07, wind: 0, rebound: 0 },
    foreN: { piv: SN, ax: 'z', amp: -0.12, d: 0.02, wind: -1, ...T }, shinN: { piv: WN, ax: 'z', amp: -0.55, d: 0.07, wind: 0.7, up: 'foreN' },
    foreF: { piv: SF, ax: 'z', amp: -0.6, d: 0.07, wind: 0.2, ...T }, shinF: { piv: WF, ax: 'z', amp: 0.4, d: 0.12, wind: 0.2, up: 'foreF' } });
  // cast: lowers the raised paw, throws the head back in a soundless howl; the mane stands up like a plume, tails part
  Object.assign(cast, { neck: { ...neck, amp: -0.3, d: 0.02 }, head: { ...head, amp: -0.45, d: 0.06 }, ear: { ...ear, amp: 0.38, d: 0.1 },
    jaw: { ...jaw, amp: 0.55, d: 0.09, wind: 0, rebound: 0 }, maw: { ...jaw, amp: 0.3, d: 0.09, wind: 0, rebound: 0 },
    foreN: { piv: SN, ax: 'z', amp: 0.12, wind: 0.6 }, shinN: { piv: WN, ax: 'z', amp: -0.12, d: 0.04, up: 'foreN' } });
  for (const q of Object.values(anim)) q.bias = -q.amp * Math.sin(q.ph || 0);
  globalThis.MODEL = { pad: 9, yaw: 0.62, pitch: 0.14, span: 80, cy: 62, cx: 10, anim, atk, cast, parts: P };
})();
