// shade_3b 无光蛾后 — final form of the eclipse-moth line (≈125 units, hovering): a gaunt moth queen wearing her wings like a gown.
// One idea: her head is the dark moon of an eclipse. A ring of pale light stands behind it as a crown, the only bright thing on her;
// every eyespot on the wings has gone out to a thin grey crescent. Long scythe forewings arch up, out and down past the body,
// narrow hindwings hang and end in trailing wing tails; heavy smoke-grey fur ruff, drooping plume antennae.
// Units: forward is -x, y up, z towards the viewer. Wings are built per side (groups ...N near, ...F far) so the clips can use them separately.
(function () {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.sqrt(dot(a, a)), nrm = (a) => mul(a, 1 / len(a));
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // rotation whose local x is X and local y (the thin axis) is N
  const orient = (X, N) => { X = nrm(X); N = nrm(sub(N, mul(X, dot(N, X)))); const Z = crs(X, N); return [Math.atan2(N[2], Z[2]), Math.asin(Math.max(-1, Math.min(1, -X[2]))), Math.atan2(X[1], X[0])]; };
  const INK = '#1b1530', DARK = '#2c2447', MAIN = '#51467a', SMOKE = '#8d87a8', HEM = '#6f6890', ASH = '#b9b4cb', BONE = '#d3cdd6', PALE = '#ddd6bd', MOON = '#fff4c2';
  const P = [];

  // ---- wings: flat plates strung along a curve in a plane that leans back a little; [o outward, h up from the shoulder]
  const SY = 82, X0 = 6, LEAN = 0.16;
  const at = (s, o, h, d = 0) => [X0 + o * LEAN - d, SY + h, s * (4 + o)];
  // [group, centre o,h, direction o,h, half length, half width]; long overlapping plates keep each wing one smooth blade
  const HIND = [['hind', 17, -20, 0.55, -1, 27, 17], ['hind', 31, -33, 0.8, -1, 25, 11.5]];
  const FORE = [['fore', 23, 12, 1, 0.5, 30, 15.5], ['fore', 50, 16, 1, -0.45, 26, 14.5], ['tip', 68, -4, 0.42, -1, 28, 8.6]];
  const EDGE = [[2, 5], [22, 29], [47, 34], [71, 14], [80, -36]];
  for (const s of [1, -1]) {
    const S = s > 0 ? 'N' : 'F', N = nrm([-1, 0, s * LEAN]);
    const put = (list, d, rim, col) => {
      const q = list.map(([g, o, h, a, b, L, w]) => ({ g: g + S, c: at(s, o, h, d), rot: orient(sub(at(s, o + a, h + b), at(s, o, h)), N), L, w }));
      for (const { g, c, rot, L, w } of q) P.push({ g, c, r: [L, 1.5, w], rot, col: rim, k: 1.2 });
      for (const { g, c, rot, L, w } of q) P.push({ g, paint: 1, c, r: [L * 0.9, 2.6, w * 0.66], rot, col });
    };
    put(HIND, -3, SMOKE, HEM); put(FORE, 1, DARK, MAIN);
    // trailing wing tails: a long outer streamer and a short inner one
    for (const [p, q, e, w] of [[[41, -46], [43, -72], [57, -97], 4.2], [[21, -40], [19, -62], [25, -80], 3.6]]) P.push({ g: 'tail' + S, a: at(s, ...p, -3), b: at(s, ...q, -3), ra: w, rb: 1.7, col: SMOKE, k: 3 }, { g: 'tail' + S, a: at(s, ...q, -3), b: at(s, ...e, -3), ra: 1.7, rb: 0.6, col: SMOKE, k: 1 });
    EDGE.slice(1).forEach((q, i) => P.push({ g: (i < 3 ? 'fore' : 'tip') + S, a: at(s, ...EDGE[i], 1.5), b: at(s, ...q, 1.5), ra: [3.2, 2.8, 2.6, 2.5][i], rb: [2.8, 2.6, 2.5, 0.4][i], col: INK, k: 1 }));
    // burnt-out eyespot: ash disc bitten by a dark one, leaving a crescent
    const spot = (g, o, h, d, r) => { const rot = orient([0, 1, 0], N); P.push({ g: g + S, paint: 1, c: at(s, o, h, d), r: [r, 3, r], rot, col: ASH }, { g: g + S, paint: 1, c: at(s, o - r * 0.22, h + r * 0.26, d), r: [r * 0.86, 3.2, r * 0.86], rot, col: INK }); };
    spot('fore', 45, 17, 1, 9.6);
  }

  // ---- body: narrow thorax, long tapering abdomen that curves back
  const cone = (g, a, b, ra, rb, col, k = 1, o = {}) => P.push({ g, a, b, ra, rb, col, k, ...o });
  P.push({ g: 'torso', c: [-2, 78, 0], r: [10.5, 13, 10], col: MAIN, k: 3 });
  cone('abd', [0, 68, 0], [5, 48, 0], 8.4, 8.2, MAIN, 4);
  cone('abd2', [5, 48, 0], [13, 28, 0], 7.8, 4.6, MAIN, 3); cone('abd2', [13, 28, 0], [23, 13, 0], 4.6, 0.6, DARK, 2);
  P.push({ g: 'abd', paint: 1, c: [2.5, 57, 0], r: [12, 1.8, 12], rot: [0, 0, 0.25], col: INK }, { g: 'abd2', paint: 1, c: [7, 43, 0], r: [12, 1.8, 12], rot: [0, 0, 0.3], col: INK });
  // long folded forelegs
  cone('leg', [-8, 71, 6], [-19, 60, 11], 2.3, 1.7, INK, 1, { m: 1 }); cone('leg', [-19, 60, 11], [-13, 42, 10], 1.7, 0.5, INK, 0.8, { m: 1 });

  // ---- crown: the eclipse ring, facing between front and viewer, seated in the ruff behind the head
  const HC = [-13, 98, 0], F = nrm([-Math.cos(0.75), 0, Math.sin(0.75)]), RT = [Math.sin(0.75), 0, Math.cos(0.75)], RC = add(add(HC, mul(F, -9)), [0, 4, 0]), n = 14, R = 20.5;
  const rp = (i) => { const t = (i / n) * 2 * Math.PI; return add(RC, add(mul(RT, R * Math.cos(t)), [0, R * Math.sin(t), 0])); }, rr = (i) => 1.9 + 0.8 * Math.cos((i / n) * 2 * Math.PI - 0.7);
  for (let i = 0; i < n; i++) cone('ring', rp(i), rp(i + 1), rr(i), rr(i + 1), MOON, 0.6);

  // ---- ruff: pointed tufts around the neck, over a full collar
  P.push({ g: 'torso', c: [-6, 86, 0], r: [12, 8.5, 14.5], rot: [0, 0, 0.35], col: ASH, k: 2 });
  cone('torso', [-13, 84, 0], [-17, 65, 0], 6, 0.6, BONE, 1.2);
  for (const [a, b, r, c] of [[[-11, 84, 6], [-13, 67, 10], 5.6, ASH], [[-6, 85, 10], [-4, 70, 18], 5.4, ASH], [[0, 88, 9], [8, 78, 20], 5, ASH]]) cone('torso', a, b, r, 0.6, c, 1.2, { m: 1 });

  // ---- head: small, dark, wedge-shaped; slit eyes; plume antennae drooping outward
  P.push({ g: 'head', c: HC, r: [8.6, 8.4, 8], col: DARK, k: 1.2 });
  cone('head', [-17, 95, 0], [-23, 90, 0], 5, 1.8, DARK, 3);
  const eye = { g: 'head', c: [-19.2, 98.4, 5.2], r: [4.2, 2.1, 3], rot: [0, 0, -0.38], m: 1 };
  P.push({ ...eye, col: PALE, k: 0.5 });
  cone('head', [-24.6, 98.6, 4.4], [-13, 103.8, 7.6], 1.6, 2.3, DARK, 0.6, { m: 1 });
  P.push({ ...eye, paint: 1, r: [4.5, 2.4, 3.3], col: PALE }, { g: 'head', paint: 1, c: [-21.2, 98, 7], r: [1, 2.6, 1.8], col: INK, m: 1 });
  // comb antennae: up out of the brow, then hanging in a long arc like a veil
  const A = [[-16, 104, 4], [-24, 117, 14], [-31, 113, 27], [-33, 98, 36]];
  A.slice(1).forEach((q, i) => cone(i ? 'ant2' : 'ant', A[i], q, 1.5 - i * 0.2, i === 2 ? 0.4 : 1.3 - i * 0.2, SMOKE, 0.8, { m: 1 }));
  for (const [i, t, l] of [[1, 0.1, 8], [1, 0.75, 8], [2, 0.45, 6.5]]) { const c = add(A[i], mul(sub(A[i + 1], A[i]), t)); cone('ant2', c, add(c, [l * 0.25, -l, l * 0.35]), 1.1, 0.35, SMOKE, 0.5, { m: 1 }); }

  // ---- motion
  const sw = (piv, ax, amp, ph, up) => ({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), up });
  const TP = [0, 76, 0], piv = {}, anim = {}, atk = { torso: { piv: TP, ax: 'z', amp: 0.3 } }, cast = { torso: { piv: TP, ax: 'z', amp: -0.2 } };
  Object.assign(anim, {
    torso: sw(TP, 'z', 0.03, 0), head: sw([-8, 90, 0], 'z', 0.07, -0.5, 'torso'), ant: sw([-16, 104, 4], 'x', 0.1, -0.6, 'head'), ant2: sw([-24, 117, 14], 'x', 0.16, -1.3, 'ant'), ring: sw(RC, 'x', 0.1, 0.8, 'torso'),
    abd: sw([0, 68, 0], 'z', 0.08, -0.4, 'torso'), abd2: sw([5, 48, 0], 'z', 0.16, -1.1, 'abd'), leg: { piv: [-8, 71, 6], ax: 'z', amp: 0.1, alt: 1, up: 'torso' },
  });
  for (const s of [1, -1]) {
    const S = s > 0 ? 'N' : 'F', q = { sweep: at(s, 0, 0), fore: at(s, 2, 0), tip: at(s, 64, 14), hind: at(s, 3, -6), tail: at(s, 33, -42) };
    const I = (ax, amp, ph, k, up) => { anim[k + S] = sw(q[k], ax, s * amp, ph, up + (up === 'torso' ? '' : S)); };
    I('y', 0.2, 0, 'sweep', 'torso'); I('x', -0.13, 0, 'fore', 'sweep'); I('x', -0.16, -0.8, 'tip', 'fore'); I('x', -0.09, -0.5, 'hind', 'sweep'); I('x', -0.2, -1.4, 'tail', 'hind');
    const C = (T, k, ax, amp, d, up) => { T[k + S] = { piv: q[k], ax, amp: s * amp, d, up: up + (up === 'torso' ? '' : S) }; };
    // atk: the far wing is a scythe swung round in front and down on the enemy; the near wing counterbalances, thrown up and back
    if (s < 0) { C(atk, 'sweep', 'y', -0.85, 0.03, 'torso'); C(atk, 'fore', 'x', 0.3, 0.05, 'sweep'); C(atk, 'tip', 'x', 0.35, 0.1, 'fore'); C(atk, 'hind', 'x', -0.1, 0.09, 'sweep'); C(atk, 'tail', 'x', -0.35, 0.15, 'hind'); }
    else { C(atk, 'sweep', 'y', 0.2, 0.05, 'torso'); C(atk, 'fore', 'x', -0.3, 0.07, 'sweep'); C(atk, 'tip', 'x', -0.12, 0.12, 'fore'); C(atk, 'hind', 'x', -0.15, 0.1, 'sweep'); C(atk, 'tail', 'x', -0.35, 0.16, 'hind'); }
    // cast: the gown is thrown open — forewings up, as two high arches, tails fanned
    C(cast, 'sweep', 'y', 0.15, 0.02, 'torso'); C(cast, 'fore', 'x', -0.5, 0.05, 'sweep'); C(cast, 'tip', 'x', 0.2, 0.11, 'fore'); C(cast, 'hind', 'x', -0.35, 0.08, 'sweep'); C(cast, 'tail', 'x', -0.4, 0.16, 'hind');
  }
  const J = (T, k, ax, amp, d, up = 'torso') => { T[k] = { piv: anim[k].piv, ax, amp, d, up }; };
  J(atk, 'head', 'z', 0.2, 0.05); J(atk, 'ant', 'x', 0.2, 0.08, 'head'); J(atk, 'ant2', 'x', -0.4, 0.16, 'ant'); J(atk, 'ring', 'z', 0.2, 0.08); J(atk, 'abd', 'z', -0.35, 0.05); J(atk, 'abd2', 'z', -0.5, 0.12, 'abd'); J(atk, 'leg', 'z', -0.7, 0.04);
  J(cast, 'head', 'z', 0.35, 0.08); J(cast, 'ant', 'x', -0.2, 0.08, 'head'); J(cast, 'ant2', 'x', -0.6, 0.15, 'ant'); J(cast, 'ring', 'z', 0.35, 0.06); J(cast, 'abd', 'z', 0.25, 0.05); J(cast, 'abd2', 'z', 0.4, 0.12, 'abd'); J(cast, 'leg', 'z', -0.5, 0.08);
  globalThis.MODEL = { anim, atk, cast, yaw: 0.8, pitch: 0.12, span: 90, cy: 58, cx: 11, parts: P };
})();
