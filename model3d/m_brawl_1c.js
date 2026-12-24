// brawl_1c 破浪拳魁 — final form of the club-shrimp line: a mantis-shrimp prizefighter that has reared up for good. It stands
// on a tripod of tail fan and rear legs, the plated back curved like a drawn bow, one huge spring-loaded club held out as a
// lead guard and the other chambered at the hip. Signature features: the two clubs (amber striking cap, dark ridges, coiled
// spring wrist), the swept crest of antennae, the spread tail fan. About 130 units tall.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#c24a3c', DARK = '#6b2433', BONE = '#f4e2bd', GOLD = '#f0ac3f', INK = '#1f1420';
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), nor = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // rotation of an ellipsoid whose first axis runs along d and whose thin third axis is as close to n as possible
  const face = (d, n) => { const u = nor(d), v = nor(cross(n, u)), w = cross(u, v); return [Math.atan2(v[2], w[2]), -Math.asin(u[2]), Math.atan2(u[1], u[0])]; };
  // one arm: S shoulder, E elbow, W wrist, C club centre; u = upper-arm group, f = forearm group, s = side
  const arm = (S, E, W, C, u, f, s) => {
    const d = nor(C.map((v, i) => v - W[i])), at = (t) => C.map((v, i) => v + d[i] * t), R = face(d, [0, 0, 1]), Rf = face(W.map((v, i) => v - E[i]), [0, 0, 1]);
    return [
      { g: u, a: S, b: E, ra: 8.5, rb: 10.5, col: MAIN, k: 1.5 },
      // pauldron with a swept-back point
      { g: u, c: [S[0] + 1, S[1] + 5, S[2] + 3 * s], r: [14.5, 7.5, 11.5], rot: [0.5 * s, 0, 0.25], col: DARK, k: 0.6 },
      { g: u, a: [S[0] + 8, S[1] + 8, S[2] + 5 * s], b: [S[0] + 27, S[1] + 18, S[2] + 9 * s], ra: 5, rb: 0.5, col: DARK, k: 1.5 },
      { g: u, c: E, r: [9.6, 9.6, 9.6], col: DARK, k: 0.6 },
      // coiled spring wrist: a dark core with gold rings
      { g: f, a: E, b: W, ra: 6, rb: 6, col: DARK, k: 1 },
      ...[0.52, 0.8, 1.08].map((t) => ({ g: f, c: lerp(E, W, t), r: [2.1, 10, 10], rot: Rf, col: GOLD, k: 0.3 })),
      // the club: long hammer head with three proud ridges and an amber striking cap
      { g: f, c: C, r: [21, 15.5, 15], rot: R, col: BONE, k: 0.4 },
      ...[[-8, 15.6], [1, 17.2], [10, 15.4]].map(([t, r]) => ({ g: f, c: at(t), r: [2.6, r, r - 0.5], rot: R, col: DARK, k: 0.4 })),
      { g: f, c: at(17), r: [6.5, 9.5, 9.5], rot: R, col: GOLD, k: 0.5 },
    ];
  };
  const NS = [-3, 87, 25], NE = [18, 66, 42], NW = [4, 56, 50], NC = [-14, 51, 54];
  const FS = [-7, 87, -25], FE = [-24, 68, -40], FW = [-36, 76, -40], FC = [-50, 88, -38];
  const fan = (th, l, w, col) => { // a blade of the raised tail fan, spread sideways by th
    const T = [50, 11, 0], up = nor([0.6, 0.8, 0]), d = [up[0] * Math.cos(th), up[1] * Math.cos(th), Math.sin(th)];
    return { g: 'fan', c: T.map((v, i) => v + d[i] * l * 0.55), r: [l * 0.52, w, 2.2], rot: face(d, [-up[1], up[0], 0]), col, k: 0.6 };
  };
  const plate = (x, y, t, r, col, g) => ({ g, c: [x, y, 0], r, rot: [0, 0, t], col, k: 0.6 });
  const crest = (tip, z, w, col, mid) => [{ g: 'crest', a: [-12, 111, z * 0.3], b: [mid[0], mid[1], z * 0.7], ra: w * 0.75, rb: w, col, k: 0.8 },
    { g: 'crest', a: [mid[0], mid[1], z * 0.7], b: [tip[0], tip[1], z], ra: w, rb: 0.4, col, k: 1 }];
  const leg = (H, K, F) => [
    { a: H, b: K, ra: 10.5, rb: 8.5, col: MAIN, k: 2, m: 1 }, { a: K, b: F, ra: 7, rb: 1.4, col: DARK, k: 0.4, m: 1 }];
  const parts = [
    // core: abdomen bending back to the ground, upright trunk, cuirass
    { a: [10, 42, 0], b: [28, 22, 0], ra: 16, rb: 12.5, col: DARK, k: 3 },
    { a: [28, 22, 0], b: [47, 9, 0], ra: 12.5, rb: 7.5, col: DARK, k: 4 },
    { g: 'torso', a: [9, 44, 0], b: [-2, 82, 0], ra: 14.5, rb: 17, col: MAIN, k: 4 },
    { g: 'torso', paint: 1, a: [-6, 40, 0], b: [-19, 82, 0], ra: 10.5, rb: 12.5, col: BONE },
    // banded plates down the back and tail
    plate(38, 17, -0.95, [12.5, 5, 13], MAIN), plate(29, 25.5, -0.85, [15, 5.5, 16], MAIN), plate(20, 36, -0.6, [17, 6, 18.5], MAIN),
    plate(12, 48, 0.1, [17, 6.5, 19.5], MAIN, 'torso'), plate(8.5, 59, 0.25, [17.5, 6.5, 20.5], MAIN, 'torso'), plate(5, 70, 0.3, [18, 6.5, 21.5], MAIN, 'torso'),
    { g: 'torso', c: [2, 85, 0], r: [19, 13.5, 24], rot: [0, 0, 0.3], col: MAIN, k: 0.8 },
    // tail fan
    fan(0, 46, 8.5, MAIN), fan(0.5, 42, 8, GOLD), fan(-0.5, 42, 8, GOLD), fan(1, 34, 7, MAIN), fan(-1, 34, 7, MAIN),
    // rear legs
    ...leg([2, 42, 12], [-15, 31, 26], [-19, 1.5, 30]), ...leg([12, 38, 12], [20, 31, 33], [20, 1.5, 40]),
    // head: wedge skull, pointed rostrum, jaw, cheek paddles
    { g: 'head', a: [-4, 94, 0], b: [-12, 104, 0], ra: 10, rb: 10, col: DARK, k: 2 },
    { g: 'head', c: [-15, 107, 0], r: [13, 9, 11], rot: [0, 0, 0.2], col: MAIN, k: 1 },
    { g: 'head', a: [-20, 107, 0], b: [-37, 101, 0], ra: 7, rb: 1, col: MAIN, k: 2 },
    { g: 'jaw', a: [-14, 99, 0], b: [-28, 97.5, 0], ra: 6, rb: 1.6, col: BONE, k: 0.8 },
    { g: 'head', c: [-5, 104, 13], r: [11, 5.5, 2], rot: [0, 0.35, -0.35], col: GOLD, k: 0.5, m: 1 },
    // eyes: set low on the skull under swept-back brow plates
    { g: 'eye', c: [-21, 111, 9.5], r: [6.4, 4.8, 3.8], rot: [0, -0.35, 0.3], col: GOLD, k: 0.4, m: 1 },
    { g: 'eye', a: [-31, 111.8, 7.5], b: [-15, 117.6, 11.5], ra: 1.5, rb: 3.6, col: DARK, k: 0.4, m: 1 },
    { g: 'eye', a: [-15, 117.6, 11.5], b: [-3, 124, 15], ra: 3.6, rb: 0.5, col: DARK, k: 1, m: 1 },
    // crest of antennae
    ...crest([24, 138], 0, 5, MAIN, [2, 126]), ...crest([42, 130], 8, 4.6, GOLD, [12, 121]), ...crest([42, 130], -8, 4.6, GOLD, [12, 121]),
    ...crest([44, 111], 14, 4, MAIN, [14, 112]), ...crest([44, 111], -14, 4, MAIN, [14, 112]),
    ...arm(NS, NE, NW, NC, 'armN', 'foreN', 1), ...arm(FS, FE, FW, FC, 'armF', 'foreF', -1),
    // paint: belly bands, eye bars, leg tips
    ...[[52, 7], [62, 3.8], [72, 1]].map(([y, x]) => ({ g: 'torso', paint: 1, c: [x - 11, y, 0], r: [9, 1.1, 20], rot: [0, 0, 0.27], col: DARK })),
    { g: 'eye', paint: 1, c: [-23.6, 110.8, 13.2], r: [1.5, 4, 2], col: INK }, { g: 'eyeF', paint: 1, c: [-26.4, 110.6, -10], r: [1.3, 4, 3], col: INK },
    { paint: 1, c: [-19, 3, 30], r: [4, 5, 4], col: BONE, m: 1 }, { paint: 1, c: [20, 3, 40], r: [4, 5, 4], col: BONE, m: 1 },
  ];
  // idle offset so that phase 0 is the still pose
  const sw = (amp, ph = 0) => ({ amp, ph, bias: -amp * Math.sin(ph) });
  // idle: a boxer's sway — trunk breathes, lead club bobs, hip club pumps late, crest trails, fan opens
  const anim = {
    torso: { piv: [10, 44, 0], ax: 'z', amp: 0.04 }, head: { piv: [-4, 94, 0], ax: 'z', ...sw(-0.07, -0.5), up: 'torso' },
    jaw: { piv: [-14, 100, 0], ax: 'z', ...sw(0.08, -0.8), up: 'head' }, eye: { piv: [-18, 112, 9], ax: 'z', amp: 0.06, up: 'head' }, eyeF: { piv: [-18, 112, -9], ax: 'z', amp: 0.06, up: 'head' },
    crest: { piv: [-12, 111, 0], ax: 'z', ...sw(0.13, -1), up: 'head' },
    armN: { piv: NS, ax: 'z', ...sw(0.08, -0.6), up: 'torso' }, foreN: { piv: NE, ax: 'z', ...sw(-0.13, -1), up: 'armN' },
    armF: { piv: FS, ax: 'z', ...sw(-0.06, -0.3), up: 'torso' }, foreF: { piv: FE, ax: 'z', ...sw(0.17, -0.9), up: 'armF' },
    fan: { piv: [47, 9, 0], ax: 'z', ...sw(0.12, -0.8) },
  };
  // atk: the spring punch — the hip club winds back, the trunk uncoils and the club snaps straight out, the lead hand pulls home
  const atk = {
    torso: { piv: [10, 44, 0], ax: 'z', amp: 0.22 }, head: { piv: [-4, 94, 0], ax: 'z', amp: -0.12, up: 'torso', d: 0.05 },
    jaw: { piv: [-14, 100, 0], ax: 'z', amp: 0.35, up: 'head', d: 0.05, wind: 0 }, eye: { piv: [-18, 112, 9], ax: 'z', amp: 0.15, up: 'head', d: 0.1 }, eyeF: { piv: [-18, 112, -9], ax: 'z', amp: 0.15, up: 'head', d: 0.1 },
    crest: { piv: [-12, 111, 0], ax: 'z', amp: -0.35, wind: 0.1, up: 'head', d: 0.13 },
    crossN: { piv: NS, ax: 'y', amp: -0.5, up: 'torso', d: 0.02 }, armN: { piv: NS, ax: 'z', amp: -2.15, up: 'crossN', d: 0.03, wind: 0.25 },
    foreN: { piv: NE, ax: 'z', amp: 1.5, up: 'armN', d: 0.06, wind: 0.25 },
    armF: { piv: FS, ax: 'z', amp: 1.0, wind: 0.12, up: 'torso' }, foreF: { piv: FE, ax: 'z', amp: -1.6, wind: 0.12, up: 'armF', d: 0.04 },
    fan: { piv: [47, 9, 0], ax: 'z', amp: 0.3, d: 0.1 },
  };
  // cast: rears back, both clubs cocked high and open, crest raised in the wind-up and laid back
  const cast = {
    torso: { piv: [10, 44, 0], ax: 'z', amp: -0.1 }, head: { piv: [-4, 94, 0], ax: 'z', amp: -0.04, up: 'torso', d: 0.05 },
    jaw: { piv: [-14, 100, 0], ax: 'z', amp: 0.5, up: 'head', d: 0.05, wind: 0 }, eye: { piv: [-18, 112, 9], ax: 'z', amp: -0.15, up: 'head', d: 0.1 }, eyeF: { piv: [-18, 112, -9], ax: 'z', amp: -0.15, up: 'head', d: 0.1 },
    crest: { piv: [-12, 111, 0], ax: 'z', amp: -0.28, wind: 0.5, up: 'head', d: 0.1 },
    armN: { piv: NS, ax: 'z', amp: 0.15, up: 'torso', d: 0.03 }, foreN: { piv: NE, ax: 'z', amp: -1.95, up: 'armN', d: 0.07, wind: 0.15 },
    armF: { piv: FS, ax: 'z', amp: -0.2, up: 'torso', d: 0.05 }, foreF: { piv: FE, ax: 'z', amp: -0.3, up: 'armF', d: 0.09 },
    fan: { piv: [47, 9, 0], ax: 'z', amp: 0.4, d: 0.08 },
  };
  globalThis.MODEL = { pad: 11, yaw: 0.62, pitch: 0.14, span: 74, cx: -6, cy: 65, anim, atk, cast, parts };
})();
