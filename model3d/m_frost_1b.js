// frost_1b 冰帆鼬 — concept: a long, arch-backed weasel whose spine quills have grown into one ice sail. It runs with
// the sail swept back and raises it like a fan to call the cold. Dark mask, dark socks, ice blade on the tail.
// Units: forward -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const COAT = '#94abc4', BELLY = '#f4f8fc', DARK = '#2f3d5c', ICE = '#8ed8f4', ICEP = '#dff8ff', QUILL = '#3c93cf', EYE = '#eafcff', IRIS = '#25c4dc', INK = '#10183a', MOUTH = '#8c2f52';
  const P = [
    // long tubular body: rump, arched loin, chest
    { g: 'rump', c: [32, 29, 0], r: [14, 11.5, 9.6], rot: [0, 0, -0.35], col: COAT, k: 4 },
    { g: 'torso', a: [29, 32, 0], b: [6, 41, 0], ra: 10, rb: 9, col: COAT, k: 6 },
    { g: 'torso', a: [6, 41, 0], b: [-20, 34, 0], ra: 9, rb: 9.4, col: COAT, k: 6 },
    { g: 'torso', c: [-24, 32, 0], r: [11.5, 11.5, 9.8], col: COAT, k: 6 },
    // neck and narrow wedge head
    { g: 'neck', a: [-27, 37, 0], b: [-45, 54, 0], ra: 8.6, rb: 6.6, col: COAT, k: 6 },
    { g: 'head', c: [-50, 58, 0], r: [10.5, 7.4, 8], rot: [0, 0, 0.12], col: COAT, k: 4 },
    { g: 'head', a: [-56, 56.5, 0], b: [-65.5, 53.4, 0], ra: 5.2, rb: 3, col: COAT, k: 4 },
    { g: 'head', c: [-67.8, 54.6, 0], r: [2.1, 1.7, 1.9], col: INK, k: 0.8 },
    { g: 'jaw', a: [-54, 54, 0], b: [-65, 51, 0], ra: 3.2, rb: 1.4, col: BELLY, k: 0.5 },
    { g: 'maw', a: [-54, 55, 0], b: [-62, 53, 0], ra: 3.2, rb: 1.6, col: MOUTH, k: 0.4 },
    // short swept ears, one long cheek quill each side
    { g: 'ear', a: [-44, 62.5, 5.4], b: [-38, 67.5, 8.8], ra: 4.2, rb: 2.4, col: DARK, k: 1.6, m: 1 },
    { g: 'head', a: [-46, 54.5, 6.4], b: [-29, 53, 12], ra: 2.7, rb: 0.3, col: ICEP, k: 1, m: 1 },
    // eyes: small, narrow, bright inside the mask
    { g: 'head', c: [-55.5, 59.3, 5.7], r: [3.8, 2.4, 2.4], rot: [0, 0, -0.2], col: EYE, k: 0.5, m: 1 },
    { g: 'head', a: [-61, 59.8, 5.4], b: [-49, 63.6, 7.4], ra: 1.3, rb: 1.9, col: DARK, k: 1, m: 1 },
  ];
  const leg = (g, g2, hind, z, x, reach) => {
    const s = Math.sign(z);
    if (hind) P.push(
      { g, c: [x, 25, z], r: [9, 11, 5.6], rot: [0, 0, 0.35], col: COAT, k: 4 },
      { g, a: [x + 3, 17, z], b: [x + 9 + reach, 10, z], ra: 4.4, rb: 3, col: COAT, k: 2 },
      { g, a: [x + 9 + reach, 10, z], b: [x + 3 + reach, 3.4, z], ra: 3, rb: 2.8, col: DARK, k: 1.2 },
      { g, c: [x - 1 + reach, 2.6, z], r: [6, 2.6, 3.8], col: DARK, k: 1.4 });
    else P.push(
      { g, a: [x, 29, z], b: [x + 4 + reach * 0.5, 16, z + s * 0.6], ra: 6, rb: 3.7, col: COAT, k: 3.5 },
      { g: g2, a: [x + 4 + reach * 0.5, 16, z + s * 0.6], b: [x - 1 + reach, 4, z + s * 0.6], ra: 3.5, rb: 2.9, col: DARK, k: 1.2 },
      { g: g2, c: [x - 4 + reach, 2.6, z + s * 0.6], r: [5.6, 2.6, 3.9], col: DARK, k: 1.4 });
    const px = hind ? x - 6 + reach : x - 8.5 + reach, pz = hind ? z : z + s * 0.6;
    for (const dz of [-2, 2]) P.push({ g: hind ? g : g2, a: [px, 2, pz + dz], b: [px - 5, 0.8, pz + dz], ra: 1.4, rb: 0.25, col: ICE, k: 0.4 });
  };
  leg('foreN', 'pawN', false, 7.6, -25, -7); leg('foreF', 'pawF', false, -7.6, -25, 5);
  leg('hindN', '', true, 7, 32, 5); leg('hindF', '', true, -7, 32, -6);
  // long tail: coat, dark last third, ice blade
  P.push(
    { g: 'tail', a: [41, 31, 0], b: [58, 31, 0], ra: 6.4, rb: 4.8, col: COAT, k: 5 },
    { g: 'tail2', a: [58, 31, 0], b: [73, 38, 0], ra: 4.8, rb: 4, col: COAT, k: 2 },
    { g: 'tail3', a: [73, 38, 0], b: [82, 50, 0], ra: 4, rb: 3, col: DARK, k: 1.4 },
    { g: 'tail3', a: [81, 49, 0], b: [84, 58, 0], ra: 2.4, rb: 4.4, col: ICE, k: 0.8 },
    { g: 'tail3', a: [84, 58, 0], b: [82, 81, 0], ra: 4.4, rb: 0.3, col: ICE, k: 0.5 },
  );
  const anim = {
    neck: { piv: [-28, 38, 0], ax: 'z', amp: 0.05 }, head: { piv: [-45, 55, 0], ax: 'z', amp: -0.07, ph: -0.5, up: 'neck' },
    ear: { piv: [-45, 63, 5], ax: 'z', amp: 0.12, f: 2, ph: 0.8, up: 'head' },
    jaw: { piv: [-53, 55, 0], ax: 'z', amp: 0, up: 'head' }, maw: { piv: [-53, 55, 0], ax: 'z', amp: 0, up: 'head' },
    tail: { piv: [42, 31, 0], ax: 'z', amp: 0.13 }, tail2: { piv: [58, 31, 0], ax: 'z', amp: 0.16, ph: -0.6, up: 'tail' }, tail3: { piv: [73, 38, 0], ax: 'z', amp: 0.2, ph: -1.2, up: 'tail2' },
  };
  // atk: springs off the hind legs, sail folded flat, both forepaws raking forward and a bite at the end
  const T = { up: 'torso' };
  const atk = {
    torso: { piv: [32, 27, 0], ax: 'z', amp: -0.42, wind: -0.04 }, neck: { piv: [-28, 38, 0], ax: 'z', amp: 0.42, d: 0.04, wind: 0.6, ...T }, head: { piv: [-45, 55, 0], ax: 'z', amp: 0.1, d: 0.07, up: 'neck' },
    ear: { piv: [-45, 63, 5], ax: 'z', amp: -0.3, d: 0.12, up: 'head' },
    jaw: { piv: [-53, 55, 0], ax: 'z', amp: 0.6, d: 0.08, wind: 0, rebound: 0, up: 'head' }, maw: { piv: [-53, 55, 0], ax: 'z', amp: 0.4, d: 0.08, wind: 0, rebound: 0, up: 'head' },
    foreN: { piv: [-25, 31, 7.6], ax: 'z', amp: -0.75, d: 0.03, wind: 0.2, ...T }, pawN: { piv: [-24.5, 16, 8.2], ax: 'z', amp: 0.3, d: 0.08, up: 'foreN' },
    foreF: { piv: [-25, 31, -7.6], ax: 'z', amp: -0.95, d: 0.08, wind: 0.2, ...T }, pawF: { piv: [-18.5, 16, -8.2], ax: 'z', amp: 0.35, d: 0.13, up: 'foreF' },
    tail: { piv: [42, 31, 0], ax: 'z', amp: 0.12, d: 0.04 }, tail2: { piv: [58, 31, 0], ax: 'z', amp: 0.25, d: 0.1, up: 'tail' }, tail3: { piv: [73, 38, 0], ax: 'z', amp: -0.25, d: 0.17, up: 'tail2' },
  };
  // cast: paws planted, head up and mouth open, the sail snaps upright quill by quill, tail blade arches over
  const cast = {
    neck: { piv: [-28, 38, 0], ax: 'z', amp: -0.08, d: 0.02 }, head: { piv: [-45, 55, 0], ax: 'z', amp: -0.2, d: 0.06, up: 'neck' },
    ear: { piv: [-45, 63, 5], ax: 'z', amp: 0.35, d: 0.12, up: 'head' },
    jaw: { piv: [-53, 55, 0], ax: 'z', amp: 0.6, d: 0.08, wind: 0, rebound: 0, up: 'head' }, maw: { piv: [-53, 55, 0], ax: 'z', amp: 0.4, d: 0.08, wind: 0, rebound: 0, up: 'head' },
    tail: { piv: [42, 31, 0], ax: 'z', amp: 0.22, d: 0.04 }, tail2: { piv: [58, 31, 0], ax: 'z', amp: 0.3, d: 0.1, up: 'tail' }, tail3: { piv: [73, 38, 0], ax: 'z', amp: -0.35, d: 0.17, up: 'tail2' },
  };
  // sail: five quills along the arch with one membrane panel behind each; angle = lean back from vertical
  const Q = [[-19, 41, 33, 0.52], [-7, 45.5, 48, 0.66], [5, 48, 55, 0.8], [17, 44.5, 48, 0.95], [28, 39.5, 33, 1.12]];
  Q.forEach(([x, y, L, a], i) => {
    const g = 'q' + i, tip = [x + Math.sin(a) * L, y + Math.cos(a) * L, 0], n = Q[i + 1];
    anim[g] = { piv: [x, y, 0], ax: 'z', amp: 0.07, ph: -0.45 * i };
    atk[g] = { piv: [x, y, 0], ax: 'z', amp: -0.32 + 0.05 * i, d: 0.02 + 0.03 * i, wind: 0.8, ...T };
    cast[g] = { piv: [x, y, 0], ax: 'z', amp: [0.44, 0.56, 0.66, 0.72, 0.74][i], d: 0.02 + 0.035 * i, wind: 0.2 };
    if (n) {
      const am = (a + n[3]) / 2, Lm = Math.min(L, n[2]) * 0.5, mx = (x + n[0]) / 2, my = (y + n[1]) / 2 - 1;
      P.push({ g, c: [mx + Math.sin(am) * Lm * 0.76, my + Math.cos(am) * Lm * 0.76, 0], r: [11.5, Lm * 0.93, 1.3], rot: [0, 0, -am], col: ICE, k: 1.6 });
      P.push({ g, paint: 1, c: [mx + Math.sin(am) * Lm * 1.66, my + Math.cos(am) * Lm * 1.66, 0], r: [13, Lm * 0.5, 6], rot: [0, 0, -am], col: ICEP });
    }
    P.push({ g, a: [x, y - 2, 0], b: tip, ra: 2.7, rb: 0.5, col: QUILL, k: 0.5 });
    P.push({ g, paint: 1, a: [x + (tip[0] - x) * 0.12, y + (tip[1] - y) * 0.12, 0], b: tip, ra: 3, rb: 1.2, col: QUILL });
  });
  P.push(
    // paint: underside, throat, muzzle, mask, eye, blade tip
    { g: 'torso', paint: 1, a: [22, 24, 0], b: [4, 32, 0], ra: 4, rb: 4, col: BELLY },
    { g: 'torso', paint: 1, a: [4, 32, 0], b: [-22, 22, 0], ra: 4, rb: 5, col: BELLY },
    { g: 'neck', paint: 1, a: [-35, 32, 0], b: [-51, 50, 0], ra: 6.4, rb: 4.6, col: BELLY },
    { g: 'head', paint: 1, c: [-64, 52, 0], r: [9, 3.4, 6], rot: [0, 0, 0.28], col: BELLY },
    { g: 'head', paint: 1, a: [-57, 59.6, 5], b: [-43, 61, 8], ra: 4.1, rb: 2.6, col: DARK, m: 1 },
    { g: 'head', paint: 1, c: [-55.5, 59.3, 6.6], r: [3.8, 1.9, 2.4], rot: [0, 0, -0.25], col: EYE, m: 1 },
    { g: 'head', paint: 1, c: [-56.3, 59.2, 7.6], r: [1.9, 2.4, 2], col: IRIS, m: 1 },
    { g: 'head', paint: 1, c: [-56.6, 59.2, 8], r: [0.8, 2, 1.8], col: INK, m: 1 },
    { g: 'tail3', paint: 1, a: [82, 72, 0], b: [82, 84, 0], ra: 5, rb: 5, col: ICEP },
    { g: 'maw', paint: 1, a: [-54, 55, 0], b: [-62, 53, 0], ra: 3.4, rb: 1.8, col: MOUTH },
  );
  // weasel proportions: stretch the length, drop the trunk and shorten the legs (paws stay on y = 0)
  const LEG = /^(fore|paw|hind)/, fit = (v, g) => [v[0] * 1.07, LEG.test(g) ? v[1] * (v[1] > 6 ? 0.84 : 1) : v[1] - 4.5, v[2]];
  for (const p of P) for (const key of ['c', 'a', 'b']) if (p[key]) p[key] = fit(p[key], p.g);
  for (const C of [anim, atk, cast]) for (const g in C) C[g].piv = fit(C[g].piv, g);
  // bias = -amp*sin(ph): phase lags without changing the still pose at phase 0
  for (const q of Object.values(anim)) q.bias = -q.amp * Math.sin(q.ph || 0);
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 80, cy: 62, cx: 11, anim, atk, cast, parts: P };
})();
