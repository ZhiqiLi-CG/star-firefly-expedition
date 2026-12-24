// legend_mantis 蚀轮螳 — an eclipse duelist: a tall, thin, upright insect on four stilt legs, bone-pale with a wine-red tailcoat of
// long wing cases. Its two forearms are dark crescent blades with a burning rim: apart they are two sickles, together they close into one
// black disc with a corona (the `cast` clip). Narrow wedge head, one swept-back crest plume, a long abdomen held out as counterweight.
// Units: forward -x, y up (ground at 0), z to the viewer; m:1 mirrors in z.
(function () {
  const BONE = '#f1e3cb', WINE = '#8a1f45', DARK = '#1d1638', EMBER = '#ff7a24', GOLD = '#ffc94a', INK = '#10122a';
  const YAW = 0.5, RAD = Math.PI / 180;
  const P = [];
  let g;
  const put = (p) => P.push(g ? Object.assign(p, { g }) : p);
  const E = (c, r, col, k, o) => put(Object.assign({ c, r, col, k }, o || {}));
  const C = (a, b, ra, rb, col, k, o) => put(Object.assign({ a, b, ra, rb, col, k }, o || {}));
  const paint = (o) => put(Object.assign({ paint: 1 }, o));
  const rz = (v, piv, a) => { const c = Math.cos(a), s = Math.sin(a), x = v[0] - piv[0], y = v[1] - piv[1]; return [piv[0] + c * x - s * y, piv[1] + s * x + c * y, v[2]]; };
  // flat blade from root to tip in the x-y plane, tilted out by `lean` about its own long axis
  const leaf = (a, b, w, th, col, k, o) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]); E([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [L / 2, w / 2, th], col, k, Object.assign({ rot: [0, -Math.asin(d[2] / L), Math.atan2(d[1], d[0])] }, o || {})); };

  // ---- four stilt legs (never move) ----
  g = undefined;
  [[[6, 52, 5], [-11, 61, 17], [-20, 2.2, 19], [-28, 1.2, 19]], [[14, 51, 5], [33, 66, 15], [45, 2.2, 19], [37, 1.2, 19]]].forEach(([hip, knee, foot, toe]) => {
    C(hip, knee, 4.2, 2.6, BONE, 1.6, { m: 1 });
    C(knee, foot, 2.9, 1.1, DARK, 0.4, { m: 1 });
    C(foot, toe, 1.5, 0.5, DARK, 0.6, { m: 1 });
  });
  E([9, 53, 0], [11, 8.5, 8], BONE, 4);

  // ---- abdomen: long counterweight, wine bands, ember tip ----
  g = 'abd';
  C([14, 52, 0], [38, 45, 0], 7, 6.6, BONE, 3);
  g = 'abd2';
  C([38, 45, 0], [62, 47, 0], 6.4, 4, BONE, 2);
  C([62, 47, 0], [80, 57, 0], 4, 1, DARK, 1.5);
  g = 'abd';
  paint({ c: [30, 47, 0], r: [2.4, 12, 12], rot: [0, 0, -0.28], col: WINE });
  g = 'abd2';
  paint({ c: [46, 45.5, 0], r: [2.2, 11, 11], col: WINE });
  paint({ c: [81, 58, 0], r: [8, 7, 6], col: EMBER });

  // ---- slender upright thorax ----
  g = 'torso';
  C([9, 55, 0], [0, 88, 0], 6.8, 5.6, BONE, 4);
  C([10, 66, 0], [4, 88, 0], 4.6, 6.4, WINE, 1);
  E([0.5, 91.5, 0], [6.2, 3, 7.6], GOLD, 0.8, { rot: [0, 0, 0.25] });
  // ---- tailcoat: two long wing cases ----
  g = 'coat';
  leaf([3, 86, 8], [60, 20, 17], 14, 2, WINE, 1, { m: 1 });
  leaf([5, 80, 7], [43, 26, 13], 10, 1.6, GOLD, 0.6, { m: 1 });

  // ---- head: narrow wedge, slanted eyes, one crest plume ----
  g = 'head';
  C([0, 91, 0], [-5, 102, 0], 3.2, 3.2, BONE, 2);
  E([-6, 107, 0], [9.4, 6.2, 8.6], BONE, 2, { rot: [0, 0, 0.35] });
  C([-10, 104, 0], [-18, 92, 0], 5, 1.2, BONE, 3);
  E([-10.5, 107.5, 6.2], [6.6, 3.5, 3.6], GOLD, 0.5, { m: 1, rot: [0, 0, 0.6] });
  paint({ c: [-12.4, 106.4, 9.2], r: [1.1, 2.9, 2.4], col: INK, m: 1, rot: [0, 0, -0.2] });
  g = 'crest';
  C([-13, 111, 0], [-1, 119.5, 0], 1.6, 3, WINE, 1);
  C([-1, 119.5, 0], [14, 124.5, 0], 3, 3.2, WINE, 2);
  C([14, 124.5, 0], [30, 123.5, 0], 3.2, 2.4, WINE, 2);
  C([30, 123.5, 0], [46, 115, 0], 2.4, 0.4, EMBER, 0.5);

  // ---- forearm blades, designed closed (one disc) and stored opened by the rest angles ----
  const R = 25, r = 21, d = 18.6, ZN = 6, ZF = -6, D0 = [-51, 78];
  const REST = { nArm: 0.35, nBlade: 0.75, fArm: -0.22, fBlade: -0.75 };
  const piv = {};
  const arm = (key, z, mid, handleDeg, shoulder, elbow, a1, a2) => {
    const D = [D0[0] - z * Math.tan(YAW), D0[1], z];
    const at = (deg, q) => [D[0] + q * Math.cos(deg * RAD), D[1] + q * Math.sin(deg * RAD), z];
    const H = at(handleDeg, R - 3);
    piv[key + 'Arm'] = shoulder; piv[key + 'Blade'] = rz(H, shoulder, a1);
    const fix = (v, blade) => rz(blade ? rz(v, H, a2) : v, shoulder, a1);
    g = key + 'Arm';
    C(shoulder, fix(elbow), 4.2, 3, BONE, 1.4);
    C(fix(elbow), fix(H), 3, 3.6, BONE, 1);
    g = key + 'Blade';
    E(fix(H), [5, 5, 4], GOLD, 0.8);
    for (let i = 0; i < 9; i++) {
      const ph = -112 + 28 * i, c = Math.cos(ph * RAD), s = Math.sin(ph * RAD), inn = -d * c + Math.sqrt(r * r - d * d * s * s), t = Math.max(1.6, R - inn);
      E(fix(at(mid + ph, R - t / 2), 1), [t / 2, 10.4, 2.4], EMBER, i ? 2.6 : 0.8, { rot: [0, 0, (mid + ph) * RAD + a1 + a2] });
    }
    // corona tongues, all swept the same way round
    [[-60, 5], [-26, 9], [10, 6], [46, 9]].forEach(([ph, L]) => C(fix(at(mid + ph, R - 2.5), 1), fix(at(mid + ph + 21, R + L), 1), 3.4, 0.3, EMBER, 2));
    paint({ c: fix(D, 1), r: [R - 1.6, R - 1.6, 16], col: DARK });
  };
  arm('n', ZN, 270, -38, [-3, 83, 8], [-17, 63, 11], REST.nArm, REST.nBlade);
  arm('f', ZF, 90, 38, [-3, 84, -8], [-17, 96, -10], REST.fArm, REST.fBlade);

  // ---- motion ----
  const T = [9, 55, 0], w = (p, ax, amp, ph, up, f) => ({ piv: p, ax, amp, ph: ph || 0, bias: -amp * Math.sin(ph || 0), up, f: f || 1 });
  const JH = [-4, 98, 0], JC = [-8, 109, 0], JA = [14, 52, 0], JB = [38, 45, 0], JT = [3, 86, 0];
  const anim = {
    torso: w(T, 'z', 0.03), head: w(JH, 'z', 0.07, -0.4, 'torso'), crest: w(JC, 'z', 0.12, -1.1, 'head'),
    coat: w(JT, 'z', 0.07, -0.8, 'torso'), abd: w(JA, 'z', 0.08, -0.3), abd2: w(JB, 'z', 0.16, -1, 'abd'),
    nArm: w(piv.nArm, 'z', 0.07, 0.4, 'torso'), nBlade: w(piv.nBlade, 'z', 0.08, 0, 'nArm'),
    fArm: w(piv.fArm, 'z', -0.07, 0.4, 'torso'), fBlade: w(piv.fBlade, 'z', -0.08, 0, 'fArm'),
  };
  const c = (p, amp, dl, up) => ({ piv: p, ax: 'z', amp, d: dl || 0, up });
  // atk: a crossing cut — the high blade comes down past the low one coming up, the whole body thrown behind it
  const atk = {
    torso: c(T, 0.3), head: c(JH, -0.15, 0, 'torso'), crest: c(JC, -0.35, 0.05, 'head'), coat: c(JT, 0.15, 0.06, 'torso'), abd: c(JA, 0.25, 0.03), abd2: c(JB, 0.35, 0.07, 'abd'),
    fArm: c(piv.fArm, 0.85, 0, 'torso'), fBlade: c(piv.fBlade, 1.15, 0.02, 'fArm'), nArm: c(piv.nArm, -0.45, 0.04, 'torso'), nBlade: c(piv.nBlade, -0.95, 0.06, 'nArm'),
  };
  // cast: the two crescents meet edge to edge — the eclipse
  const cast = {
    head: c(JH, 0.12), crest: c(JC, -0.25, 0.04, 'head'), coat: c(JT, 0.2, 0.03), abd: c(JA, 0.22), abd2: c(JB, 0.4, 0.04, 'abd'),
    nArm: c(piv.nArm, -REST.nArm), nBlade: c(piv.nBlade, -REST.nBlade - 0.12, 0, 'nArm'), fArm: c(piv.fArm, -REST.fArm), fBlade: c(piv.fBlade, -REST.fBlade + 0.12, 0, 'fArm'),
  };
  globalThis.MODEL = { yaw: YAW, pitch: 0.1, span: 90, cx: -1, cy: 74, anim, atk, cast, parts: P };
})();
