// legend_tort 负城玄龟: a slate giant that walks on four fluted-pillar legs, with a tall swan-curved neck and no shell:
// where a shell would be it carries the ruin of a round three-terrace tower with a hanging garden on every ledge.
// Three signature features: the leaning terrace tower with its broken arch, the pillar legs with pale stone bands,
// the long neck with a swept slab crest and a moss beard. Slate / limestone / fresh moss, coral blossoms as the accent.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const SLATE = '#4f6b78', SLATED = '#38505e', PALE = '#aebcb4', LIME = '#e6dcc0', LIMED = '#b9a988', MOSS = '#7db648', MOSSD = '#3f7f45',
    CORAL = '#ff7f62', AMBER = '#ffc93c', DOOR = '#2c3450', INK = '#10183a';
  const parts = [], add = (...p) => parts.push(...p);

  // ---- body: deep chest, and a low domed carapace of slate with a pale rim that the tower stands on ----
  add(
    { g: 'body', c: [10, 50, 0], r: [36, 18, 22], col: SLATE, k: 3 },
    { g: 'body', c: [-17, 53, 0], r: [18, 18, 18], col: SLATE, k: 8 },
    // neck: low out of the chest, then a tall swan curve, slab plates down the nape
    { g: 'neck', a: [-22, 55, 0], b: [-46, 60, 0], ra: 14, rb: 10, col: SLATE, k: 7 },
    { g: 'neck', a: [-46, 60, 0], b: [-60, 78, 0], ra: 10, rb: 7.8, col: SLATE, k: 5 },
    { g: 'neck2', a: [-60, 78, 0], b: [-60, 101, 0], ra: 7.8, rb: 6.8, col: SLATE, k: 5 },
    { g: 'neck', a: [-38, 70, 0], b: [-31, 81, 0], ra: 5, rb: 0.8, col: LIME, k: 0.6 },
    { g: 'neck2', a: [-50, 81, 0], b: [-42, 92, 0], ra: 4.8, rb: 0.8, col: LIME, k: 0.6 },
    { g: 'neck2', a: [-52, 97, 0], b: [-43, 108, 0], ra: 4.4, rb: 0.8, col: LIME, k: 0.6 },
    // head: a long low wedge with a hooked beak
    { g: 'head', c: [-64, 110, 0], r: [13, 8.4, 9.4], rot: [0, 0, 0.16], col: SLATE, k: 4 },
    { g: 'head', a: [-70, 109, 0], b: [-86, 103, 0], ra: 6.8, rb: 3.6, col: SLATE, k: 4 },
    { g: 'jaw', a: [-64, 102, 0], b: [-82, 97.5, 0], ra: 4.4, rb: 2.4, col: SLATED, k: 1 },
    { g: 'head', a: [-86, 103.5, 0], b: [-91, 95.5, 0], ra: 3.4, rb: 0.6, col: LIME, k: 1 },
    // two pairs of swept-back stone horns
    { g: 'head', a: [-62, 117, 5], b: [-46, 126, 10], ra: 4.2, rb: 3, col: LIME, k: 0.8, m: 1 },
    { g: 'head', a: [-46, 126, 10], b: [-30, 127, 13], ra: 3, rb: 0.5, col: LIME, k: 1.5, m: 1 },
    { g: 'head', a: [-56, 109, 8.5], b: [-41, 112, 15], ra: 3.4, rb: 0.5, col: LIMED, k: 0.8, m: 1 },
    // eyes under a heavy straight brow
    { g: 'head', c: [-72, 110.6, 6.6], r: [4.4, 2.8, 2.6], rot: [0, 0, 0.18], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-81, 109.6, 5.2], b: [-62, 116.6, 8.6], ra: 1.8, rb: 3, col: SLATED, k: 1, m: 1 },
    // moss beard
    { g: 'beard', a: [-68, 99, 0], b: [-65, 80, 0], ra: 4, rb: 0.8, col: MOSS, k: 0.8 },
    { g: 'beard', a: [-74, 97, 0], b: [-74, 85, 0], ra: 3.2, rb: 0.7, col: MOSSD, k: 0.8 },
    // tail
    { g: 'tail', a: [42, 50, 0], b: [62, 40, 0], ra: 10, rb: 6, col: SLATE, k: 6 },
    { g: 'tail2', a: [62, 40, 0], b: [78, 39, 0], ra: 6, rb: 3.2, col: SLATE, k: 3 },
    { g: 'tail2', a: [78, 39, 0], b: [89, 47, 0], ra: 3.2, rb: 0.6, col: LIME, k: 1 },
  );
  // ---- pillar legs: shoulder, pale band, fluted shaft, plinth foot with stone nails ----
  const leg = (g, x, z, top) => add(
    { g, a: [x, top, z], b: [x, 32, z + 1], ra: 13.5, rb: 10, col: SLATE, k: 5, m: 1 },
    { g, a: [x, 29, z + 1], b: [x, 9, z + 1], ra: 7.6, rb: 8.8, col: SLATE, k: 1, m: 1 },
    { g, c: [x, 27, z + 1], r: [10.6, 3.2, 10.6], col: LIMED, k: 0.6, m: 1 },
    { g, c: [x - 1, 5, z + 1], r: [12.4, 5.2, 11.6], col: SLATED, k: 1, m: 1 },
    { g, paint: 1, c: [x - 10, 3.4, z + 9], r: [3, 2.6, 3], col: LIME },
    { g, paint: 1, c: [x - 2.5, 3.4, z + 13], r: [3, 2.6, 3], col: LIME },
  );
  leg('legF', -20, 14, 48); leg('legH', 34, 13, 46);
  // carapace last, so its pale rim stays crisp over chest and thighs
  add(
    { g: 'body', c: [11, 60, 0], r: [42, 4.6, 32], rot: [0, 0, -0.06], col: LIMED, k: 0.4 },
    { g: 'body', c: [11, 62, 0], r: [40, 14, 30], rot: [0, 0, -0.06], col: SLATED, k: 0.5 },
  );

  // ---- the tower, leaning back: an open colonnade, a walled storey, and a top floor with a broken arch ----
  const TX = 12, lean = 0.13, at = (h) => TX + (h - 70) * lean, T = (o) => Object.assign({ g: 'tower' }, o);
  const pol = (y, R, an) => { const c = Math.cos(an * Math.PI / 180), s = Math.sin(an * Math.PI / 180); return [at(y) - c * R, y, s * R]; };
  // floors: thick pale slab, thinner lawn set a little off centre so that bare stone shows at one side
  const slab = (y, R, off) => add(
    T({ c: [at(y), y, 0], r: [R, 4.6, R], rot: [0, 0, -lean], col: LIME, k: 0.5 }),
    T({ c: [at(y + 3) + off, y + 2.8, 0], r: [R * 0.86, 3.6, R * 0.9], rot: [0, 0, -lean], col: MOSS, k: 0.4 }));
  add(T({ c: [at(80), 80, 0], r: [15, 17, 15], col: DOOR, k: 0.5 }));
  [12, 42, 72, 102, 132].forEach((an) => add(T({ a: pol(72, 21, an), b: pol(91, 19.5, an), ra: 3.5, rb: 2.9, col: an === 72 ? LIME : LIMED, k: 0.5 })));
  slab(95, 25, 3);
  add(T({ c: [at(103), 103, 0], r: [15, 18, 15], col: LIME, k: 0.5 }));
  slab(115, 18.5, 2);
  add(
    T({ a: [at(118) - 10, 117, 3], b: [at(118) - 10.5, 131, 3], ra: 3.4, rb: 3.2, col: LIME, k: 0.5 }),
    T({ a: [at(118) - 10.5, 131, 3], b: [at(118) - 5, 139.5, 3], ra: 3.2, rb: 2.8, col: LIME, k: 1 }),
    T({ a: [at(118) - 5, 139.5, 3], b: [at(118) + 1.5, 141.5, 3], ra: 2.8, rb: 1.6, col: LIME, k: 1 }),
    T({ a: [at(118) + 10, 117, -1], b: [at(118) + 11, 130, -1], ra: 3.4, rb: 3, col: LIMED, k: 0.5 }),
    T({ a: [at(118) + 11, 130, -1], b: [at(118) + 9, 135, -1], ra: 3, rb: 1.6, col: LIMED, k: 0.8 }),
  );
  // hanging garden: bushes on the ledges, thin vines over the edges, a few blossoms
  const vine = (g, y, R, an, len, r, col, bloom) => {
    const p = pol(y, R, an), q = pol(y - len, R + 1.5, an);
    add({ g, a: [p[0], y + 2, p[2]], b: [q[0] + 1.2, q[1], q[2]], ra: r, rb: 0.7, col, k: 0.5 });
    if (bloom) { const b = pol(y - len * 0.62, R + 3, an); add({ g, c: b, r: [2.7, 2.2, 2.7], col: CORAL, k: 0.4 }); }
  };
  vine('vineA', 95, 23.5, 28, 17, 3.2, MOSSD, 1); vine('vineB', 95, 24, 58, 25, 3, MOSS, 0); vine('vineA', 95, 24, 88, 15, 3.4, MOSSD, 0);
  vine('vineB', 95, 24, 116, 27, 3, MOSS, 1); vine('vineC', 115, 17.5, 50, 12, 2.8, MOSSD, 0); vine('vineC', 115, 17.5, 112, 14, 2.8, MOSSD, 1);
  const bush = (p, r, col) => add(T({ c: p, r: [r, r * 0.8, r], col, k: 0.6 }));
  bush(pol(100, 18, 150), 7, MOSSD); bush(pol(101, 17, 18), 5.4, MOSSD); bush([at(120) + 9, 121, 8], 5.4, MOSSD);
  // moss creeping over the carapace, and four strands hanging from its rim down the flank
  const hang = (g, x, z, len, col) => add({ g, a: [x, 63, z], b: [x + 1, 62 - len, z + 0.8], ra: 3.6, rb: 0.8, col, k: 0.5 });
  hang('vineD', -7, 27.5, 19, MOSSD); hang('vineE', 6, 30.5, 27, MOSS); hang('vineD', 19, 30.5, 17, MOSSD); hang('vineE', 33, 26.5, 25, MOSS);
  add({ g: 'body', c: [-14, 71, 8], r: [13, 5, 13], rot: [0.1, 0, 0.25], col: MOSS, k: 0.6 }, { g: 'body', c: [38, 69, 6], r: [12, 5, 15], rot: [0.1, 0, -0.35], col: MOSS, k: 0.6 });

  // ---- paint ----
  const door = (y, R, an, w, h, col) => add(T({ paint: 1, c: pol(y, R, an), r: [w, h, w], col: col || DOOR }));
  door(105, 15, 34, 3, 5); door(105, 15, 74, 3.2, 5.4, AMBER); door(105, 15, 112, 3, 5);
  add(
    { g: 'body', paint: 1, c: [6, 31, 0], r: [30, 6, 14], col: PALE },
    { g: 'neck', paint: 1, c: [-58, 63, 0], r: [8, 15, 8], rot: [0, 0, 0.6], col: PALE },
    { g: 'neck2', paint: 1, c: [-67.5, 90, 0], r: [3.6, 13, 6.5], col: PALE },
    { g: 'head', paint: 1, c: [-73.4, 110.2, 8.6], r: [2.5, 2.5, 1.9], col: AMBER, m: 1 },
    { g: 'head', paint: 1, c: [-73.8, 110.2, 9.4], r: [0.9, 2.1, 1.5], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-85, 105.6, 3], r: [1.4, 0.8, 1.4], col: INK, m: 1 },
  );

  // idle motion: turn about piv; bias cancels the phase lag so that PHASE=0 is exactly the still pose
  const sway = (piv, ax, amp, ph = 0, f = 1, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  const NECK = [-28, 57, 0], NECK2 = [-60, 78, 0], HEAD = [-60, 101, 0], JAW = [-64, 102, 0], TAIL = [44, 50, 0], TAIL2 = [62, 40, 0], TOWER = [12, 64, 0];
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 88, cy: 70, cx: -8,
    anim: {
      neck: sway(NECK, 'z', 0.05), neck2: sway(NECK2, 'z', 0.06, -0.6, 1, 'neck'), head: sway(HEAD, 'z', -0.12, -0.6, 1, 'neck2'),
      jaw: sway(JAW, 'z', 0.05, 0, 2, 'head'), beard: sway([-70, 99, 0], 'z', 0.2, -0.9, 1, 'head'),
      tail: sway(TAIL, 'y', 0.16), tail2: sway(TAIL2, 'y', 0.24, -0.6, 1, 'tail'),
      vineA: sway([15, 97, 23], 'z', 0.035, 0), vineB: sway([15, 97, 23], 'z', 0.045, -1.2), vineC: sway([18, 117, 17], 'z', 0.05, -0.6),
      vineD: sway([12, 64, 30], 'z', 0.03, 0), vineE: sway([12, 64, 30], 'z', 0.04, -1.1),
    },
    // atk: rears the front half up a little and brings neck, head and front pillars down on the target
    atk: {
      body: { piv: [33, 30, 0], ax: 'z', amp: 0.1 }, legF: { piv: [-20, 46, 15], ax: 'z', amp: -0.42, d: 0.02, up: 'body' },
      neck: { piv: NECK, ax: 'z', amp: 0.27, d: 0.03, up: 'body' }, neck2: { piv: NECK2, ax: 'z', amp: 0.38, d: 0.05, up: 'neck' },
      head: { piv: HEAD, ax: 'z', amp: -0.45, d: 0.06, up: 'neck2' }, jaw: { piv: JAW, ax: 'z', amp: 0.35, d: 0.05, up: 'head' },
      beard: { piv: [-70, 99, 0], ax: 'z', amp: -0.6, d: 0.09, up: 'jaw' },
      tower: { piv: TOWER, ax: 'z', amp: 0.1, d: 0.06, up: 'body' }, vineA: { piv: TOWER, ax: 'z', amp: 0.13, d: 0.09, up: 'body' }, vineB: { piv: TOWER, ax: 'z', amp: 0.14, d: 0.1, up: 'body' }, vineC: { piv: TOWER, ax: 'z', amp: 0.12, d: 0.08, up: 'body' },
      vineD: { piv: [12, 64, 30], ax: 'z', amp: -0.12, d: 0.08, up: 'body' }, vineE: { piv: [12, 64, 30], ax: 'z', amp: -0.14, d: 0.1, up: 'body' },
      tail: { piv: TAIL, ax: 'z', amp: 0.35, d: 0.04, up: 'body' }, tail2: { piv: TAIL2, ax: 'z', amp: 0.5, d: 0.08, up: 'tail' },
    },
    // cast: plants its feet, stretches the neck to the sky and calls with an open beak; the garden shakes loose
    cast: {
      neck: { piv: NECK, ax: 'z', amp: -0.2 }, neck2: { piv: NECK2, ax: 'z', amp: -0.18, d: 0.03, up: 'neck' },
      head: { piv: HEAD, ax: 'z', amp: -0.42, d: 0.05, up: 'neck2' }, jaw: { piv: JAW, ax: 'z', amp: 0.38, d: 0.06, up: 'head' },
      beard: { piv: [-70, 99, 0], ax: 'z', amp: 0.35, d: 0.08, up: 'jaw' },
      vineA: { piv: [15, 97, 23], ax: 'x', amp: -0.12, d: 0.06 }, vineB: { piv: [15, 97, 23], ax: 'x', amp: -0.16, d: 0.09 }, vineC: { piv: [18, 117, 17], ax: 'x', amp: -0.16, d: 0.08 },
      vineD: { piv: [12, 64, 30], ax: 'x', amp: -0.2, d: 0.07 }, vineE: { piv: [12, 64, 30], ax: 'x', amp: -0.24, d: 0.1 },
      tail: { piv: TAIL, ax: 'z', amp: 0.45, d: 0.03 }, tail2: { piv: TAIL2, ax: 'z', amp: 0.5, d: 0.06, up: 'tail' },
    },
    parts };
})();
