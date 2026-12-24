// rock_1b 指路垒 — grown cliff ibex (stage b, ~92 units): long legs and neck, long ridged sandstone scimitar horns, a crest of
// slate spines from nape to rump, stone bracers, amber way-mark chevrons on the flank, the pointing stance (near foreleg raised).
// Units: forward is -x, y up (feet at 0), z towards the viewer.
(function () {
  const MAIN = '#ab6029', DARK = '#6a381a', BELLY = '#f6e6c6', STONE = '#525c7c', HORN = '#ead6a6', RING = '#b08e58', AMBER = '#ffb630', INK = '#10183a';
  const F = 0.76;
  const sc = (p) => { const q = { ...p }; ['c', 'a', 'b'].forEach((k) => { if (q[k]) q[k] = q[k].map((v) => v * F); }); if (q.r) q.r = q.r.map((v) => v * F); if (q.ra != null) { q.ra *= F; q.rb *= F; } if (q.k != null && !q.paint) q.k *= Math.sqrt(F); return q; };
  const parts = [
    // torso, chest, long neck, head, muzzle, beard, ears
    { g: 'body', c: [8, 52, 0], r: [25, 12.5, 11.5], rot: [0, 0, -0.1], col: MAIN, k: 4 },
    { g: 'body', c: [-16, 55, 0], r: [14, 16, 12.5], col: MAIN, k: 8 },
    { g: 'neck', a: [-21, 64, 0], b: [-31, 86, 0], ra: 9, rb: 6, col: MAIN, k: 6 },
    { g: 'head', c: [-35, 91, 0], r: [10.5, 9, 8], col: MAIN, k: 4 },
    { g: 'head', a: [-40, 89, 0], b: [-51, 83, 0], ra: 6.8, rb: 4.2, col: MAIN, k: 4 },
    { g: 'beard', a: [-45, 81, 0], b: [-43.5, 71, 0], ra: 2.8, rb: 0.7, col: DARK, k: 1.5 },
    { g: 'ear', c: [-24, 94, 7], r: [6, 2.4, 1.6], rot: [0, -0.45, 0.35], col: DARK, k: 1.5, m: 1 },
    // long ridged scimitar horns
    { g: 'head', a: [-34, 98, 4.4], b: [-31, 109, 5], ra: 3.9, rb: 3.3, col: HORN, k: 1.2, m: 1 },
    { g: 'head', a: [-31, 109, 5], b: [-22, 119, 5.6], ra: 3.3, rb: 2.5, col: HORN, k: 1, m: 1 },
    { g: 'head', a: [-22, 119, 5.6], b: [-8, 124, 5.8], ra: 2.5, rb: 1.4, col: HORN, k: 0.9, m: 1 },
    { g: 'head', a: [-8, 124, 5.8], b: [5, 121.5, 5.6], ra: 1.4, rb: 0.4, col: HORN, k: 0.8, m: 1 },
    // far foreleg standing, with bracer
    { g: 'fl', a: [-17, 46, -8.5], b: [-16, 26, -8.5], ra: 6.4, rb: 3.6, col: MAIN, k: 4 },
    { g: 'fl', a: [-16, 26, -8.5], b: [-18, 6, -8.5], ra: 3.5, rb: 3, col: MAIN, k: 1.5 },
    { g: 'fl', c: [-17.5, 15, -8.5], r: [4.4, 9, 4.6], rot: [0, 0, -0.1], col: STONE, k: 0.3 },
    { g: 'fhoof', c: [-19, 2.9, -8.5], r: [4.3, 3, 3.7], col: STONE, k: 0.8 },
    // near foreleg raised and folded: the pointing stance
    { g: 'near', a: [-18, 47, 9], b: [-33, 38, 10.5], ra: 6.4, rb: 3.8, col: MAIN, k: 4 },
    { g: 'shin', a: [-33, 38, 10.5], b: [-30, 22, 10.5], ra: 3.5, rb: 3, col: MAIN, k: 1.5 },
    { g: 'shin', c: [-31.6, 29.5, 10.5], r: [4.4, 8.5, 4.6], rot: [0, 0, 0.2], col: STONE, k: 0.3 },
    { g: 'shin', c: [-29.4, 19.4, 10.5], r: [4.3, 3, 3.7], rot: [0, 0, 0.45], col: STONE, k: 0.8 },
    // hind legs with hock plates
    { g: 'hl', c: [22, 43, 8], r: [10.5, 13, 7], rot: [0, 0, 0.35], col: MAIN, k: 6, m: 1 },
    { g: 'hl', a: [26, 33, 8.5], b: [33, 17, 8.5], ra: 4.8, rb: 3.2, col: MAIN, k: 2.5, m: 1 },
    { g: 'hl', a: [33, 17, 8.5], b: [30, 6, 8.5], ra: 3.2, rb: 2.8, col: MAIN, k: 1.5, m: 1 },
    { g: 'hl', c: [32.6, 15, 8.5], r: [3.8, 6.5, 4.1], rot: [0, 0, 0.2], col: STONE, k: 0.3, m: 1 },
    { c: [29.5, 2.9, 8.5], r: [4.3, 3, 3.7], col: STONE, k: 0.8, m: 1 },
    { g: 'tail', a: [30, 55, 0], b: [38, 65, 0], ra: 3.8, rb: 1.3, col: DARK, k: 2 },
    // slate spines: nape → rump
    { g: 'neck', a: [-27, 81, 0], b: [-20, 95, 0], ra: 3.6, rb: 0.5, col: STONE, k: 0.8 },
    { g: 's1', a: [-18, 70, 0], b: [-8, 90, 0], ra: 5.6, rb: 0.6, col: STONE, k: 0.8 },
    { g: 's2', a: [-6, 66, 0], b: [5, 85, 0], ra: 5, rb: 0.6, col: STONE, k: 0.8 },
    { g: 's3', a: [7, 64, 0], b: [18, 78, 0], ra: 4.2, rb: 0.5, col: STONE, k: 0.8 },
    { g: 's4', a: [19, 61, 0], b: [29, 71, 0], ra: 3.3, rb: 0.4, col: STONE, k: 0.8 },
    // eyes + brow ridge (narrower, confident)
    { g: 'head', c: [-37.5, 93.4, 6.6], r: [4.4, 3.2, 3], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-43.5, 94.8, 7.2], b: [-31, 99, 7.8], ra: 1.5, rb: 2.2, col: DARK, k: 1.2, m: 1 },
    // paint
    { g: 'body', paint: 1, c: [2, 39.5, 0], r: [14, 5, 12], col: BELLY },
    { g: 'neck', paint: 1, c: [-28, 64, 0], r: [6.5, 18, 8.5], rot: [0, 0, 0.45], col: BELLY },
    { g: 'head', paint: 1, c: [-46, 81, 0], r: [10, 3.4, 6.5], rot: [0, 0, 0.35], col: BELLY },
    { g: 'head', paint: 1, c: [-38.8, 93.3, 9.4], r: [2.7, 2.8, 2], col: AMBER, m: 1 },
    { g: 'head', paint: 1, c: [-39.1, 93.3, 10], r: [2.3, 0.85, 1.5], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-51, 84.5, 3], r: [0.9, 0.7, 1.2], col: INK, m: 1 },
    { g: 'head', paint: 1, a: [-51.5, 80.8, 2.6], b: [-44, 81.8, 5.4], ra: 0.5, rb: 0.5, col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-33, 102, 4.6], r: [0.9, 4.6, 4.6], rot: [0, 0, 1.3], col: RING, m: 1 },
    { g: 'head', paint: 1, c: [-30.5, 110, 5], r: [0.9, 4.2, 4.2], rot: [0, 0, 0.9], col: RING, m: 1 },
    { g: 'head', paint: 1, c: [-24, 117.5, 5.5], r: [0.8, 3.6, 3.6], rot: [0, 0, 0.6], col: RING, m: 1 },
    { g: 'head', paint: 1, c: [-15, 122, 5.7], r: [0.8, 3, 3], rot: [0, 0, 0.3], col: RING, m: 1 },
    { g: 'head', paint: 1, c: [1, 122.6, 5.7], r: [6.5, 3, 3], rot: [0, 0, -0.15], col: AMBER, m: 1 },
    // amber way-mark chevrons along the flank
    { g: 'body', paint: 1, a: [-6, 63, 11.6], b: [-12, 57, 12.8], ra: 1.5, rb: 1.5, col: AMBER, m: 1 },
    { g: 'body', paint: 1, a: [-12, 57, 12.8], b: [-6, 51, 12.6], ra: 1.5, rb: 1.5, col: AMBER, m: 1 },
    { g: 'body', paint: 1, a: [4, 61, 11.2], b: [-2, 55, 12], ra: 1.4, rb: 1.4, col: AMBER, m: 1 },
    { g: 'body', paint: 1, a: [-2, 55, 12], b: [4, 49, 11.8], ra: 1.4, rb: 1.4, col: AMBER, m: 1 },
  ].map(sc);
  // idle motion; rest(): with a phase offset, the bias keeps PHASE=0 at the still pose
  const rest = (a) => ({ ...a, bias: -a.amp * Math.sin(a.ph || 0) });
  const pv = (x, y, z) => [x * F, y * F, z * F];
  const anim = {
    neck: { piv: pv(-20, 64, 0), ax: 'z', amp: 0.05 },
    head: rest({ piv: pv(-31, 87, 0), ax: 'z', amp: 0.09, ph: -0.5, up: 'neck' }),
    ear: { piv: pv(-29, 92.3, 5), ax: 'z', amp: 0.3, f: 2, up: 'head' },
    beard: rest({ piv: pv(-45, 82, 0), ax: 'z', amp: -0.16, ph: -0.8, up: 'head' }),
    shin: { piv: pv(-33, 38, 10.5), ax: 'z', amp: 0.28 }, // the raised foreleg paws the air
    tail: { piv: pv(30, 55, 0), ax: 'z', amp: 0.4 },
  };
  // attack: a full charge — body driven forward over the planted hooves, scimitar horns swung down to the front, raised foreleg kicking out
  const spines = (amp, up) => Object.fromEntries([[-18, 70], [-6, 66], [7, 64], [19, 61]].map(([x, y], i) => ['s' + (i + 1), { piv: pv(x, y, 0), ax: 'z', amp, d: 0.02 + 0.04 * i, up }]));
  const atk = {
    hl: { piv: pv(30, 6, 0), ax: 'z', amp: 0.36 }, fl: { piv: pv(-18, 6, 0), ax: 'z', amp: 0.32 },
    body: { piv: pv(24, 41, 0), ax: 'z', amp: -0.3, up: 'hl' }, ...spines(-0.15, 'body'),
    near: { piv: pv(-18, 47, 9), ax: 'z', amp: -0.2, up: 'body' }, shin: { piv: pv(-33, 38, 10.5), ax: 'z', amp: -0.8, up: 'near' },
    neck: { piv: pv(-20, 64, 0), ax: 'z', amp: 0.65, up: 'body' },
    head: { piv: pv(-31, 87, 0), ax: 'z', amp: 0.8, d: 0.05, up: 'neck' },
    ear: { piv: pv(-29, 92.3, 5), ax: 'z', amp: -0.4, d: 0.13, up: 'head' },
    beard: { piv: pv(-45, 82, 0), ax: 'z', amp: -0.7, d: 0.16, up: 'head' },
    tail: { piv: pv(30, 55, 0), ax: 'z', amp: 0.6, d: 0.14, up: 'body' },
  };
  // cast: rears high on the hind legs, both forelegs pawing, muzzle to the sky, slate spines bristling
  const cast = {
    body: { piv: pv(23, 40, 0), ax: 'z', amp: -0.6 }, ...spines(0.4, 'body'),
    fl: { piv: pv(-17, 46, -8.5), ax: 'z', amp: -0.5, d: 0.03, up: 'body' }, fhoof: { piv: pv(-17, 46, -8.5), ax: 'z', amp: -0.5, d: 0.08, up: 'body' },
    near: { piv: pv(-18, 47, 9), ax: 'z', amp: -0.1, up: 'body' }, shin: { piv: pv(-33, 38, 10.5), ax: 'z', amp: -0.5, up: 'near' },
    neck: { piv: pv(-20, 64, 0), ax: 'z', amp: 0.15, up: 'body', d: 0.04 },
    head: { piv: pv(-31, 87, 0), ax: 'z', amp: -0.3, d: 0.08, up: 'neck' },
    ear: { piv: pv(-29, 92.3, 5), ax: 'z', amp: -0.5, d: 0.05, up: 'head' },
    beard: { piv: pv(-45, 82, 0), ax: 'z', amp: 0.7, d: 0.16, up: 'head' },
    tail: { piv: pv(30, 55, 0), ax: 'z', amp: 0.4, up: 'body' },
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 66, cx: 0, anim, atk, cast, parts };
})();
