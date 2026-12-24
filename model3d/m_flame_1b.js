// flame_1b 焰尾狐 — concept: the fox grown into a sprinter whose three tails burn into long comet trails. Caught mid-gallop,
// low and stretched, ears swept flat; dark socks, a pale flame streak along each flank. Signature: three comet tails,
// galloping stance, flank streak. Units: forward -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#e04c1e', BELLY = '#fff0d8', SOCK = '#3a1c26', FL = '#ff9a1e', FY = '#ffd84a', FW = '#fff4c8', IRIS = '#ffcc2a', INK = '#10183a', MOUTH = '#a3203a';
  const P = [
    // stretched torso + deep chest
    { g: 'body', c: [6, 41, 0], r: [26, 9.8, 9.4], rot: [0, 0, 0.06], col: MAIN, k: 4 },
    { g: 'body', c: [-18, 41, 0], r: [12.5, 12, 10.5], col: MAIN, k: 7 },
    // neck stretched forward, head low
    { g: 'body', a: [-22, 45, 0], b: [-34, 53, 0], ra: 8.2, rb: 6.2, col: MAIN, k: 6 },
    { g: 'head', c: [-38, 56, 0], r: [10, 8, 8.4], col: MAIN, k: 5 },
    { g: 'head', a: [-44, 54, 0], b: [-61, 49.5, 0], ra: 5.6, rb: 2.4, col: MAIN, k: 4 },
    { g: 'head', c: [-62, 50, 0], r: [2.3, 1.8, 2], col: INK, k: 0.8 },
    { g: 'head', a: [-36, 50, 6.8], b: [-25, 47, 8.4], ra: 3, rb: 0.3, col: BELLY, k: 1.4, m: 1 },
    // lower jaw and mouth lining, hidden inside the closed muzzle; they only show when a clip opens the jaw
    { g: 'jaw', a: [-44, 52.4, 0], b: [-56, 49.6, 0], ra: 3.3, rb: 1.3, col: MAIN, k: 0.4 },
    { g: 'maw', a: [-44, 53.4, 0], b: [-53, 51.2, 0], ra: 3.4, rb: 1.7, col: MOUTH, k: 0.4 },
    // ears swept flat back
    { g: 'ear', a: [-34, 61, 5], b: [-14, 74, 8.5], ra: 5.8, rb: 0.7, col: MAIN, k: 2, m: 1 },
    // near fore leg reaching forward
    { g: 'fore', a: [-20, 35, 7], b: [-32, 23, 7.4], ra: 5, rb: 3.4, col: MAIN, k: 4 },
    { g: 'fore', a: [-32, 23, 7.4], b: [-43, 12, 7.4], ra: 3.2, rb: 2.8, col: SOCK, k: 1.4 },
    { g: 'fore', c: [-46, 10.4, 7.4], r: [4.8, 2.5, 3.4], rot: [0, 0, -0.5], col: SOCK, k: 1.6 },
    // far fore leg planted
    { g: 'foreF', a: [-16, 35, -7], b: [-21, 18, -7.2], ra: 5, rb: 3.4, col: MAIN, k: 4 },
    { g: 'foreF', a: [-21, 18, -7.2], b: [-25, 4, -7.2], ra: 3.2, rb: 2.8, col: SOCK, k: 1.4 },
    { g: 'foreF', c: [-28, 2.5, -7.2], r: [4.8, 2.5, 3.4], col: SOCK, k: 1.6 },
    // near hind leg kicked back
    { g: 'hind', c: [24, 37, 6.8], r: [9, 12.5, 6], rot: [0, 0, 0.95], col: MAIN, k: 5 },
    { g: 'hind', a: [31, 31, 6.8], b: [44, 22, 6.8], ra: 4.6, rb: 3.2, col: MAIN, k: 3 },
    { g: 'hind', a: [44, 22, 6.8], b: [53, 12, 6.8], ra: 3, rb: 2.7, col: SOCK, k: 1.4 },
    { g: 'hind', c: [55.5, 10.5, 6.8], r: [4.8, 2.5, 3.4], rot: [0, 0, 0.6], col: SOCK, k: 1.6 },
    // far hind leg planted under the body
    { g: 'hindF', c: [21, 37, -6.8], r: [9, 12.5, 6], rot: [0, 0, 0.3], col: MAIN, k: 5 },
    { g: 'hindF', a: [23, 29, -6.8], b: [29, 15, -6.8], ra: 4.6, rb: 3.2, col: MAIN, k: 3 },
    { g: 'hindF', a: [29, 15, -6.8], b: [25, 4, -6.8], ra: 3, rb: 2.7, col: SOCK, k: 1.4 },
    { g: 'hindF', c: [22.5, 2.5, -6.8], r: [4.8, 2.5, 3.4], col: SOCK, k: 1.6 },
    // eye: narrower, confident
    { g: 'head', c: [-43.5, 57, 6.3], r: [4.2, 3.2, 2.8], col: '#ffffff', k: 0.6 },
    { g: 'head', a: [-49, 58.6, 7], b: [-38, 61.4, 8], ra: 1.2, rb: 1.8, col: MAIN, k: 1.2 },
  ];
  // idle: gallop held in the air — head nod, ear flick, lifted near legs reaching, each comet tail waving in two segments
  const anim = { head: { piv: [-31, 51, 0], ax: 'z', amp: 0.07 }, ear: { piv: [-34, 61, 5], ax: 'z', amp: 0.12, f: 2, ph: 0.8, up: 'head' },
    fore: { piv: [-19, 37, 7], ax: 'z', amp: 0.08 }, hind: { piv: [21, 41, 6.8], ax: 'z', amp: -0.07 },
    jaw: { piv: [-42, 53, 0], ax: 'z', amp: 0, up: 'head' }, maw: { piv: [-42, 53, 0], ax: 'z', amp: 0, up: 'head' } };
  // atk: flying bite — gathers its legs, then leaps off the ground at full stretch, jaws wide, tails streaming together behind
  const atk = { body: { piv: [60, 150, 0], ax: 'z', amp: -0.09 }, head: { piv: [-31, 51, 0], ax: 'z', amp: -0.1, up: 'body', d: 0.04 }, ear: { piv: [-34, 61, 5], ax: 'z', amp: -0.3, up: 'head', d: 0.12 },
    jaw: { piv: [-42, 53, 0], ax: 'z', amp: 0.62, up: 'head', d: 0.06, wind: 0.0, rebound: 0.0 }, maw: { piv: [-42, 53, 0], ax: 'z', amp: 0.42, up: 'head', d: 0.06, wind: 0.0, rebound: 0.0 },
    fore: { piv: [-19, 37, 7], ax: 'z', amp: -0.6, up: 'body', d: 0.03 }, foreF: { piv: [-15, 37, -7], ax: 'z', amp: -0.95, up: 'body', d: 0.07 }, hind: { piv: [21, 41, 6.8], ax: 'z', amp: 0.35, up: 'body', d: 0.02 }, hindF: { piv: [20, 41, -6.8], ax: 'z', amp: 0.8, up: 'body', d: 0.06 } };
  // cast: braced low, all three comet tails whip over the back and aim forward, chin raised and mouth open
  const cast = { head: { piv: [-31, 51, 0], ax: 'z', amp: -0.28, d: 0.05 }, ear: { piv: [-34, 61, 5], ax: 'z', amp: -0.25, up: 'head', d: 0.13 },
    jaw: { piv: [-42, 53, 0], ax: 'z', amp: 0.6, up: 'head', d: 0.07, wind: 0.0, rebound: 0.0 }, maw: { piv: [-42, 53, 0], ax: 'z', amp: 0.4, up: 'head', d: 0.07, wind: 0.0, rebound: 0.0 }, fore: { piv: [-19, 37, 7], ax: 'z', amp: 0.2, d: 0.09 } };
  // three tails streaming back, each burning into a long comet trail
  let ti = 0;
  for (const [a, z, by] of [[0.95, -5, 47], [0.42, 0, 44.5], [-0.02, 5, 42]]) {
    const b = [29, by, z * 0.5], ux = Math.cos(a), uy = Math.sin(a), m = [b[0] + ux * 13, b[1] + uy * 13, z], t = [m[0] + ux * 9, m[1] + uy * 9, z];
    const g = 'tail' + ti, gf = 'fire' + ti, lag = -0.5 * ti++;
    anim[g] = { piv: b, ax: 'z', amp: 0.13, ph: lag }; anim[gf] = { piv: t, ax: 'z', amp: 0.24, ph: lag - 0.7, up: g };
    const j = ti - 1; atk[g] = { piv: b, ax: 'z', amp: [-0.5, -0.15, 0.12][j], d: 0.04 + 0.04 * j, up: 'body' }; atk[gf] = { piv: t, ax: 'z', amp: [-0.2, -0.05, 0.2][j], d: 0.11 + 0.04 * j, up: g };
    cast[g] = { piv: b, ax: 'z', amp: [1.3, 1.45, 1.6][j], d: 0.03 + 0.045 * j, wind: 0.16 }; cast[gf] = { piv: t, ax: 'z', amp: 0.6, d: 0.11 + 0.045 * j, up: g };
    P.push({ g, a: b, b: m, ra: 3.2, rb: 5, col: MAIN, k: 1.6 }, { g, a: m, b: t, ra: 5, rb: 4.2, col: MAIN, k: 1.2 }, { g, c: t, r: [4.2, 4.2, 4.2], col: BELLY, k: 1.4 });
    const a2 = a - 0.3, f1 = [t[0] + ux * 15, t[1] + uy * 15, z], f2 = [f1[0] + Math.cos(a2) * 17, f1[1] + Math.sin(a2) * 17, z];
    P.push({ g: gf, a: t, b: f1, ra: 4.8, rb: 3, col: FL, k: 1.1 }, { g: gf, a: f1, b: f2, ra: 3, rb: 0.3, col: FL, k: 0.7 });
    P.push({ g: gf, paint: 1, a: [t[0] + ux * 3, t[1] + uy * 3, z + 3], b: [f1[0], f1[1], z + 2], ra: 3.2, rb: 1.4, col: FY });
  }
  P.push(
    // paint: belly, throat, muzzle, ear insides, ear tips, flank streak, iris, pupil, mouth
    { g: 'body', paint: 1, c: [2, 32, 0], r: [20, 3.6, 10.5], col: BELLY },
    { g: 'body', paint: 1, c: [-26, 42, 0], r: [9, 9, 9], rot: [0, 0, 0.6], col: BELLY },
    { g: 'head', paint: 1, c: [-52, 47.5, 0], r: [12, 3.4, 6.6], rot: [0, 0, 0.25], col: BELLY },
    { g: 'jaw', paint: 1, a: [-44, 50, 0], b: [-56, 48, 0], ra: 2, rb: 1, col: BELLY },
    { g: 'maw', paint: 1, a: [-44, 53.4, 0], b: [-53, 51.2, 0], ra: 3.7, rb: 2, col: MOUTH },
    { g: 'ear', paint: 1, a: [-31, 62.5, 8], b: [-17, 71.5, 11], ra: 2.6, rb: 0.6, col: BELLY, m: 1 },
    { g: 'ear', paint: 1, c: [-16, 73, 8.5], r: [4, 3, 4], col: SOCK, m: 1 },
    { g: 'body', paint: 1, a: [-14, 44, 10.4], b: [24, 46.5, 9.4], ra: 2.6, rb: 0.6, col: FY, m: 1 },
    { g: 'head', paint: 1, c: [-44.8, 56.8, 9], r: [2.6, 2.8, 2.2], col: IRIS },
    { g: 'head', paint: 1, c: [-45.3, 56.8, 9.7], r: [0.9, 2.4, 1.6], col: INK },
    { g: 'head', paint: 1, a: [-59, 48, 2.8], b: [-49, 47.6, 6], ra: 0.5, rb: 0.45, col: INK, m: 1 },
  );
  // stage size: scale the whole model (feet stay on y = 0)
  const SC = 1.05; for (const p of P) { for (const key of ['c', 'r', 'a', 'b']) if (p[key]) p[key] = p[key].map((v) => v * SC); if (p.ra != null) { p.ra *= SC; p.rb *= SC; } p.k = (p.k == null ? 3 : p.k) * SC; }
  // bias = -amp*sin(ph): phase lags without changing the still pose at phase 0
  for (const C of [atk, cast]) for (const q of Object.values(C)) q.piv = q.piv.map((v) => v * SC);
  for (const q of Object.values(anim)) { q.bias = -q.amp * Math.sin(q.ph || 0); q.piv = q.piv.map((v) => v * SC); }
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 80, cy: 62, cx: 13, anim, atk, cast, parts: P };  // same span/cy as flame_1a / flame_1c
})();
