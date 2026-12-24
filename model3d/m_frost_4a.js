// frost_4a 冰柱熊崽 — the young of the glacier bear frost_4x: a stocky slate-blue cub on four heavy legs, head slung low, with
// stubby blunt ice columns already pushing out of its shoulders. They creep up and sink back with every breath, and shoot
// up when it calls the cold. Pale blaze and muzzle, dark paws, a first ice cuff on each foreleg.
// About 62 units tall to the column tops. Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#4c6a96', DARK = '#293a5e', PALE = '#e3eff8', ICE = '#a4e2fa', FACET = '#62b3e4', CAP = '#f1fcff', IRIS = '#ffab3d', INK = '#10183a';
  const add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  // a column: straight shaft (rooted 10 units deep, so it can slide out), short bevel to a blunt top; one side painted as a darker facet, the bevel nearly white
  const column = (g, root, dir, len, r) => { const u = unit(dir), p = add(root, u, len), t = add(p, u, r * 0.95), side = [0.62, -0.1, 0.72];
    return [
      { g, a: add(root, u, -10), b: p, ra: r, rb: r, col: ICE, k: 0.4, m: 1 },
      { g, a: p, b: t, ra: r * 0.98, rb: r * 0.42, col: ICE, k: 0.3, m: 1 },
      { g, paint: 1, a: add(add(p, u, -Math.min(len * 0.45, 9)), side, r), b: add(p, side, r), ra: r * 0.62, rb: r * 0.62, col: FACET, m: 1 },
      { g, paint: 1, c: add(t, u, r * 0.3), r: [r * 1.15, r * 0.75, r * 1.15], rot: [0, 0, Math.atan2(-u[0], u[1])], col: CAP, m: 1 },
    ]; };
  const C1 = [[-3, 32, 10], [0.2, 1, 0.3]], C2 = [[8, 30, 10], [0.62, 1, 0.34]], C3 = [[-10, 32, 13], [-0.3, 1, 0.75]];
  // turning about a pivot far off to the side slides a column along its own axis (+ = out of the shoulder)
  const slide = ([o, d], amp, e) => { const u = unit([d[0], d[1], 0]), R = 200; return { piv: [o[0] - u[1] * R, o[1] + u[0] * R, 0], ax: 'z', amp: amp / R, up: 'torso', ...e }; };
  const Z = (piv, amp, up, d, e) => ({ piv, ax: 'z', amp, up, d: d || 0, ...e });
  const rest = (a) => ({ ...a, bias: -a.amp * Math.sin(a.ph || 0) });
  const HIP = [19, 16, 0], NECK = [-13, 31, 0], JAW = [-30, 27, 0], SH = [-9, 26, 12], WR = [-13, 6, 13], TAIL = [31, 25, 0], EAR = [-22, 46, 10];

  const anim = {
    torso: Z(HIP, 0.022), head: rest(Z(NECK, 0.075, 'torso', 0, { ph: -0.6 })), jaw: Z(JAW, 0, 'head'), maw: Z(JAW, 0, 'head'),
    ear: { piv: EAR, ax: 'x', amp: 0.2, f: 2, up: 'head' }, tail: { piv: TAIL, ax: 'y', amp: 0.4, f: 2, up: 'torso' },
    c1: slide(C1, 2.6), c2: rest(slide(C2, 2.6, { ph: -0.9 })), c3: rest(slide(C3, 2, { ph: -1.7 })),
  };
  // attack: glacier drop — rears off its forefeet, then crashes down and forward with both paws, shoulder columns tipping at the foe
  const atk = {
    torso: Z(HIP, 0.1, null, 0, { wind: 5.2, rebound: 0.3 }), head: Z(NECK, 0.2, 'torso', 0.04, { wind: -1.6 }), jaw: Z(JAW, 0.5, 'head', 0.05, { wind: 0 }), maw: Z(JAW, 0.25, 'head', 0.05, { wind: 0 }),
    ear: { piv: EAR, ax: 'x', amp: 0.45, up: 'head', d: 0.1 }, tail: Z(TAIL, 0.6, 'torso', 0.1),
    leg: Z(SH, -0.6, 'torso', 0.02, { wind: 0.7 }), paw: Z(WR, 0.5, 'leg', 0.05, { wind: 0.7 }),
    c1: Z([-3, 30, 10], 0.5, 'torso', 0.05), c2: Z([8, 28, 10], 0.52, 'torso', 0.09), c3: Z([-10, 30, 13], 0.4, 'torso', 0.03),
  };
  // cast: sits up tall and bellows, forelegs braced wide, while the columns shoot out of its shoulders one after another
  const cast = {
    torso: Z(HIP, -0.62, null, 0, { wind: 0.12 }), head: Z(NECK, 0.46, 'torso', 0.04, { wind: 0.3 }), crown: Z([-2, 28, 0], 0.42, 'torso', 0.03), jaw: Z(JAW, 0.62, 'head', 0.05, { wind: 0 }), maw: Z(JAW, 0.31, 'head', 0.05, { wind: 0 }),
    ear: { piv: EAR, ax: 'x', amp: 0.45, up: 'head', d: 0.12 }, tail: Z(TAIL, 0.4, 'torso', 0.08),
    leg: { piv: SH, ax: 'x', amp: -0.5, up: 'torso', d: 0.03 }, paw: Z(WR, -0.4, 'leg', 0.08),
    c1: slide(C1, 13, { d: 0.02, wind: 0.2, up: 'crown' }), c2: slide(C2, 10, { d: 0.07, wind: 0.2, up: 'crown' }), c3: slide(C3, 9, { d: 0.12, wind: 0.2, up: 'crown' }),
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 76, cy: 62, cx: 2, anim, atk, cast, parts: [
    // barrel body: rump, belly, high shoulder hump
    { g: 'torso', c: [18, 23, 0], r: [15, 13.5, 14], col: MAIN, k: 3 },
    { g: 'torso', c: [4, 24, 0], r: [16, 12.5, 14], col: MAIN, k: 5 },
    { g: 'torso', c: [-6, 29, 0], r: [13.5, 13.5, 16], col: MAIN, k: 5 },
    { g: 'tail', c: [33, 26.5, 0], r: [4.2, 4, 4], col: MAIN, k: 1.5 },
    // hind legs, planted
    { a: [21, 18, 10], b: [22, 6, 12.5], ra: 9, rb: 6.4, col: MAIN, k: 3, m: 1 },
    { c: [18.5, 3.6, 13], r: [8.6, 3.8, 6.4], col: DARK, k: 0.8, m: 1 },
    // heavy forelegs, wider at the wrist, with an ice cuff and broad dark paws
    { g: 'leg', a: [-9, 26, 12], b: [-13, 9, 14], ra: 8.6, rb: 7.2, col: MAIN, k: 3, m: 1 },
    { g: 'leg', c: [-13.6, 11, 14.6], r: [8.6, 4, 8.6], rot: [0, 0, 0.12], col: ICE, k: 0.4, m: 1 },
    { g: 'paw', c: [-16.5, 4.2, 14.5], r: [10, 4.4, 7.8], col: DARK, k: 0.8, m: 1 },
    ...[19, 14.5, 10].map((z) => ({ g: 'paw', a: [-24, 3.6, z], b: [-28.4, 1.2, z + 0.3], ra: 1.9, rb: 0.5, col: CAP, k: 0.3, m: 1 })),
    // head slung low and forward: broad skull, cheeks, square muzzle, jaw
    { g: 'head', c: [-25, 36, 0], r: [13.5, 12, 14], col: MAIN, k: 3 },
    { g: 'head', a: [-33, 32.5, 0], b: [-41, 31.5, 0], ra: 7.4, rb: 5.8, col: PALE, k: 0.7 },
    { g: 'head', c: [-46, 34, 0], r: [2.6, 2.3, 3.8], col: DARK, k: 0.6 },
    { g: 'jaw', a: [-31, 27.4, 0], b: [-39.5, 26.4, 0], ra: 4.8, rb: 3.8, col: PALE, k: 0.6 },
    { g: 'maw', a: [-31, 29.4, 0], b: [-38.5, 28.8, 0], ra: 3.4, rb: 2.8, col: '#6b1f3d', k: 0.3 }, // mouth lining, hidden while the jaw is shut
    { g: 'ear', c: [-20, 47.5, 11], r: [3, 5, 5], col: DARK, k: 0.8, m: 1 },
    // narrow eyes under slanted brows, ice fangs
    { g: 'head', c: [-34.6, 38.4, 8], r: [3.4, 3.2, 3.6], rot: [0, 0, 0.2], col: '#ffffff', k: 0.4, m: 1 },
    { g: 'head', a: [-39, 39.8, 4], b: [-32, 43.4, 11.4], ra: 1.7, rb: 2.4, col: DARK, k: 0.6, m: 1 },
    { g: 'head', a: [-41.5, 28.5, 4.2], b: [-42, 23.6, 4.5], ra: 1.5, rb: 0.3, col: CAP, k: 0.2, m: 1 },
    // shoulder columns
    ...column('c1', ...C1, 21, 6.6), ...column('c2', ...C2, 15, 5.6), ...column('c3', ...C3, 12, 4.6),
    // paint: blaze, chest, iris, pupil
    { g: 'head', paint: 1, a: [-36, 43.5, 0], b: [-24, 49.5, 0], ra: 2.4, rb: 4.6, col: PALE },
    { g: 'torso', paint: 1, c: [-17.5, 21, 0], r: [6, 9, 8], col: PALE },
    { g: 'head', paint: 1, c: [-37, 38, 9.6], r: [2.5, 2.8, 2.6], col: IRIS, m: 1 },
    { g: 'head', paint: 1, c: [-38, 38, 10], r: [1.8, 2, 1.5], col: INK, m: 1 },
  ] };
})();
