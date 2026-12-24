// 翠风隼 — the jade falcon grown into a young hunter caught mid-hop: body thrown forward, both feet just off the ground with the
// talons hanging, wings HALF OPEN, held out at shoulder height for balance with the primaries fanned and tipped in glowing mint blade edges.
// Keeps the line's dark hood, malar stripe, slate hook beak with a glowing tip, swept crest and forked tail (now longer).
// Units: forward -x, y up (ground 0), z to the viewer; m:1 mirrors in z.
(function () {
  const MAIN = '#1fb589', DARK = '#13836a', DEEP = '#0d5f4e', BELLY = '#e8fff4', GLOW = '#7dffd4', GOLD = '#ffc93a', SLATE = '#2f4f5c', INK = '#10183a';
  const LIFT = -4; // feet just above the ground: the bird is in the air between two hops
  const P = [];
  let G; // current motion group, stamped on every part pushed
  const E = (c, r, col, k, o) => P.push(Object.assign({ g: G, c, r, col, k }, o || {}));
  const C = (a, b, ra, rb, col, k, o) => P.push(Object.assign({ g: G, a, b, ra, rb, col, k }, o || {}));
  const paint = (o) => P.push(Object.assign({ g: G, paint: 1 }, o));
  const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return v.map((x) => x / l); };
  const add = (a, b, s) => a.map((x, i) => x + b[i] * (s == null ? 1 : s));
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const rotOf = (ex, hz) => { ex = nrm(ex); const ez = nrm(add(hz, ex, -dot(hz, ex))), ey = cross(ez, ex); return [Math.atan2(ey[2], ez[2]), Math.asin(-ex[2]), Math.atan2(ex[1], ex[0])]; };
  const FE = (root, dir, len, w, th, col, k, o, n) => { dir = nrm(dir); E(add(root, dir, len / 2), [len / 2, w / 2, th], col, k, Object.assign({ rot: rotOf(dir, n || [0, 0, 1]) }, o || {})); return add(root, dir, len); };

  // legs hanging below the body: feathered thighs, gold shanks, curled toes with dark talons
  G = 'leg'; E([1, 34.5, 5.5], [6.2, 8.5, 4.8], MAIN, 4, { m: 1, rot: [0, 0, -0.2] });
  C([2, 31, 5.5], [5.5, 17.5, 5.5], 2.3, 1.9, GOLD, 1.3, { m: 1 });
  C([5.5, 17, 5.5], [1.5, 11.5, 7.3], 1.6, 1, GOLD, 0.9, { m: 1 });
  C([5.5, 17, 5.5], [2.5, 11, 3.7], 1.6, 1, GOLD, 0.9, { m: 1 });
  C([5.5, 17, 5.5], [9, 13, 5.5], 1.5, 0.9, GOLD, 0.9, { m: 1 });
  C([1.5, 11.5, 7.3], [0.5, 9, 7.7], 1, 0.25, INK, 0.4, { m: 1 });
  C([2.5, 11, 3.7], [1.5, 8.6, 3.4], 1, 0.25, INK, 0.4, { m: 1 });
  C([9, 13, 5.5], [10, 10.8, 5.5], 0.9, 0.25, INK, 0.4, { m: 1 });
  // longer forked tail, lifted for balance
  G = 'tail'; FE([18, 40, 0], [1, -0.25, 0], 20, 7.5, 1.5, DARK, 1.5);
  G = 'fork'; const TT = FE([18, 40, 1.6], [1, -0.2, 0.22], 32, 4.8, 1.3, DEEP, 1.2, { m: 1 });
  // body thrown forward, deep chest, short neck, head
  G = 'body'; E([4, 45, 0], [18, 11, 10], MAIN, 4, { rot: [0, 0, -0.5] });
  E([-8, 50, 0], [11, 11.5, 10], MAIN, 6);
  C([-12, 57, 0], [-17, 63, 0], 7.5, 7, MAIN, 5);
  G = 'head'; E([-20, 67, 0], [9.6, 8.6, 8.6], MAIN, 5);
  // slate hook beak with a glowing tip
  C([-28.5, 67.5, 0], [-35.5, 64, 0], 3.4, 1.9, SLATE, 0.6);
  C([-35.5, 64, 0], [-36.3, 59.5, 0], 1.9, 0.45, GLOW, 0.5);
  G = 'jaw'; C([-28.5, 63.6, 0], [-33, 62.6, 0], 2, 0.9, SLATE, 0.5); G = 'head';
  // narrower, confident eyes with a light brow
  E([-22.5, 68.5, 6.6], [3.6, 2.9, 2.4], GOLD, 0.35, { m: 1 });
  C([-26.8, 71.4, 6.4], [-19.5, 72.6, 7.4], 0.9, 1.3, DEEP, 0.8, { m: 1 });
  // swept crest, now with glowing side blades
  G = 'crest'; C([-17, 75, 0], [2, 85, 0], 3.4, 0.4, DARK, 1.4);
  C([-15, 74, 3], [3, 79, 6], 2.4, 0.3, GLOW, 1.1, { m: 1 });
  // half-open wings: a plane tilted out by phi from the shoulder; lesser coverts, greater coverts, secondaries, fanned primaries
  const phi = 0.72, SH = [-5, 55, 8.5], u = [Math.cos(phi), 0, Math.sin(phi)], n = [-Math.sin(phi), 0, Math.cos(phi)];
  const W = (a, b) => add(add(SH, u, a), [0, 1, 0], b), D = (deg) => add(u.map((x) => x * Math.cos((deg * Math.PI) / 180)), [0, 1, 0], Math.sin((deg * Math.PI) / 180));
  const wing = (root, deg, len, w, col, k) => FE(root, D(deg), len, w, 1.5, col, k, { m: 1 }, n);
  const WR = W(11, 10);
  G = 'wing'; wing(W(3, 3), -18, 22, 9, DARK, 1.1);
  wing(W(7, 7), -6, 24, 8, DARK, 1.1);
  G = 'hand'; const tips = [[20, 26, MAIN], [6, 28, DARK], [-8, 27, DARK], [-22, 23, DARK]].map(([deg, len, col]) => wing(WR, deg, len, 6.5, col, 1));
  G = 'wing'; wing(SH, 42, 16, 13, DARK, 1.4);
  wing(add(SH, n, 0.8), 35, 12, 12, MAIN, 1.2);
  // paint: chest + throat, hood, malar stripe, pupils, cere, nostrils, crest tip, glowing blade tips on the primaries and tail
  G = 'body'; paint({ c: [-12, 47, 0], r: [8, 9, 9], rot: [0, 0, 0.3], col: BELLY });
  G = 'head'; paint({ c: [-20, 60, 0], r: [6, 5, 6.5], col: BELLY });
  paint({ c: [-18, 75, 0], r: [9, 3.4, 9.4], col: DEEP });
  paint({ a: [-22.5, 65, 7.4], b: [-20.5, 60.5, 6.4], ra: 1.4, rb: 1.1, col: DEEP, m: 1 });
  paint({ c: [-23.3, 68.5, 8.8], r: [0.9, 2.3, 1.5], col: INK, m: 1 });
  paint({ c: [-28.4, 66.6, 0], r: [2.2, 3.4, 4.4], col: GOLD });
  paint({ c: [-31, 66.6, 2.6], r: [0.9, 0.7, 1], col: INK, m: 1 });
  G = 'crest'; paint({ c: [2, 85, 0], r: [3.4, 3, 3], col: GLOW });
  G = 'hand'; tips.forEach((t) => paint({ c: add(t, [0, 0, 0]), r: [5, 4.5, 5], col: GLOW, m: 1 }));
  G = 'fork'; paint({ c: add(TT, [-2.5, 0.5, -0.5]), r: [3.5, 3, 3.5], col: GLOW, m: 1 });
  const S = 1.08; // final size: stage b ≈ 82 units tall
  P.forEach((p) => {
    ['c', 'a', 'b'].forEach((key) => { if (p[key]) p[key] = [p[key][0] * S, (p[key][1] + LIFT) * S, p[key][2] * S]; });
    if (p.r) p.r = p.r.map((x) => x * S);
    if (p.ra != null) { p.ra *= S; p.rb *= S; }
    if (p.k != null) p.k *= S;
  });
  // idle motion: every group is offset so that phase 0 is exactly the still pose
  const mo = (piv, ax, amp, ph, up, f) => ({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), f: f || 1, up });
  const at = (p) => [p[0] * S, (p[1] + LIFT) * S, p[2] * S]; // pivots in the final size
  const anim = {
    head: mo(at([-15, 60, 0]), 'z', 0.08, 0), crest: mo(at([-16, 74, 0]), 'z', 0.14, 0.7, 'head'),
    // the half-open wing points back and out, so it beats about z and x together; the primaries follow late
    wing: mo(at(SH), 'z', 0.24, 0, 'wingX'), wingX: mo(at(SH), 'x', -0.2, 0), hand: mo(at(WR), 'z', 0.2, -0.6, 'wing'),
    tail: mo(at([17, 40, 0]), 'z', 0.16, -0.5), fork: mo(at([18, 40, 1.6]), 'y', 0.1, 0.4, 'tail'),
  };
  anim.jaw = { piv: at([-26, 65, 0]), ax: 'z', amp: 0, up: 'head' }; // the lower beak only opens in the clips
  // talon rake: the body rears back in the air and both legs kick out forward, wings thrown up behind
  const atk = {
    body: { piv: at([4, 45, 0]), ax: 'z', amp: -0.5 }, leg: { piv: at([1, 38, 5.5]), ax: 'z', amp: -0.88, d: 0.03, up: 'body' },
    head: { piv: at([-15, 60, 0]), ax: 'z', amp: 0.5, d: 0.05, up: 'body' }, crest: { piv: at([-16, 74, 0]), ax: 'z', amp: 0.35, d: 0.13, up: 'head' }, jaw: { piv: at([-26, 65, 0]), ax: 'z', amp: 0.4, up: 'head', d: 0.06 },
    wing: { piv: at(SH), ax: 'z', amp: 0.75, up: 'wingX', d: 0.03 }, wingX: { piv: at(SH), ax: 'x', amp: -0.7, up: 'body' }, hand: { piv: at(WR), ax: 'z', amp: 0.3, d: 0.1, up: 'wing' },
    tail: { piv: at([17, 40, 0]), ax: 'z', amp: 0.35, d: 0.08, up: 'body' }, fork: { piv: at([18, 40, 1.6]), ax: 'y', amp: -0.25, d: 0.16, up: 'tail' },
  };
  // gale cry: bows forward with neck stretched and beak open, wings flung wide, legs trailing, tail fork spread
  const cast = {
    body: { piv: at([4, 45, 0]), ax: 'z', amp: 0.32 }, leg: { piv: at([1, 38, 5.5]), ax: 'z', amp: 0.35, d: 0.07, up: 'body' },
    head: { piv: at([-15, 60, 0]), ax: 'z', amp: -0.4, d: 0.04, up: 'body' }, crest: { piv: at([-16, 74, 0]), ax: 'z', amp: 0.6, d: 0.14, up: 'head' }, jaw: { piv: at([-26, 65, 0]), ax: 'z', amp: 0.6, up: 'head', d: 0.07 },
    wing: { piv: at(SH), ax: 'y', amp: -0.45, up: 'wingX', d: 0.04 }, wingX: { piv: at(SH), ax: 'x', amp: -0.75, up: 'body' }, hand: { piv: at(WR), ax: 'y', amp: -0.2, d: 0.12, up: 'wing' },
    tail: { piv: at([17, 40, 0]), ax: 'z', amp: 0.25, d: 0.08, up: 'body' }, fork: { piv: at([18, 40, 1.6]), ax: 'y', amp: -0.4, d: 0.16, up: 'tail' },
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 70, cy: 64, cx: 10, anim, atk, cast, parts: P };
})();
