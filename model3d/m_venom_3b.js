// venom_3b 千针蝎后 — the scorpionfly has landed and become a queen: an upright torso rises from a low six-legged body, two
// jointed tails arch over her from both flanks, a fan of bone needles crowns the head, and slim pincers wait under the long beak.
// Line signature (shared with venom_3a): wet teal body, plum tail plates, bone beak, lime venom, glass wings with a plum corner.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const TEAL = '#1f5560', DARK = '#142f40', PLUM = '#a03f8e', BONE = '#efe3c4', LIME = '#b9dc3c', GLASS = '#cfeee0', INK = '#10183a';
  const sway = (piv, ax, amp, ph = 0, f = 1, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  const dir = (az, out) => [Math.cos(az) * Math.cos(out), Math.sin(az) * Math.cos(out), Math.sin(out)];
  const on = (p, d, s) => p.map((v, i) => v + d[i] * s);
  const wing = (g, p, az, out, L, w) => { const d = dir(az, out), rot = [0, -out, az]; return [
    { g, c: on(p, d, L / 2), r: [L / 2, w, 1.4], rot, col: GLASS, k: 0.5, m: 1 },
    { g, a: on(p, d, 0), b: on(p, d, L * 0.8), ra: 2, rb: 0.7, col: TEAL, k: 0.12, m: 1 },
    { g, paint: 1, c: on(p, d, L * 0.97), r: [L * 0.2, w * 1.2, 4], rot, col: PLUM, m: 1 },
  ]; };
  const W1 = [-8, 70, 6], W2 = [-3, 63, 6];
  const T = [[30, 34, 8], [45, 31, 16], [59, 40, 23], [67, 57, 28], [67, 76, 31], [59, 94, 33], [45, 106, 33]], TR = [9, 8.6, 7.8, 7, 6.2, 5.4, 4.6], TG = ['t1', 't1', 't2', 't2', 't3', 't3'];
  const TT = 'z', sh = [-15, 66, 10], el = [-22, 48, 25], ha = [-42, 53, 27];
  const legs = [[[-8, 32, 10], [-20, 45, 30], [-30, 1, 36]], [[6, 30, 12], [8, 44, 36], [4, 1, 46]], [[20, 31, 11], [34, 44, 32], [40, 1, 40]]];
  const HB = [-21, 95, 0];
  const crown = [[2.5, 26], [2.05, 34], [1.6, 40], [1.15, 38], [0.7, 30]].map(([a, L], i) => ({ g: 'crown', a: [HB[0] + Math.cos(a) * 4, HB[1] + Math.sin(a) * 4, 0], b: [HB[0] + Math.cos(a) * L, HB[1] + Math.sin(a) * L, 0], ra: 2.6, rb: 0.3, col: BONE, k: 0.5 }));
  globalThis.MODEL = { pad: 6, yaw: 0.62, pitch: 0.14, span: 84, cx: 3, cy: 63,
    anim: {
      torso: sway([-4, 40, 0], 'z', 0.03),
      head: sway([-20, 84, 0], 'z', 0.07, -0.5, 1, 'torso'),
      crown: sway(HB, 'z', 0.05, -1.2, 1, 'head'),
      w1: sway(W1, 'x', 0.1, -0.4, 1, 'torso'), w2: sway(W2, 'x', 0.16, -1.1, 1, 'torso'),
      arm: sway(sh, 'z', 0.08, -0.8, 1, 'torso'), fing: sway(ha, 'z', 0.18, 0, 1, 'arm'),
      t1: sway(T[0], 'x', 0.025, 0), t2: sway(T[2], 'z', 0.05, -0.7, 1, 't1'), t3: sway(T[4], 'z', 0.18, -1.4, 1, 't2'),
    },
    // both tails whip over her shoulders one after the other, needles first, as she leans in with open pincers
    atk: {
      torso: { piv: [-4, 40, 0], ax: 'z', amp: 0.2, wind: 0.8 },
      head: { piv: [-20, 84, 0], ax: 'z', amp: -0.12, d: 0.04, up: 'torso' }, crown: { piv: HB, ax: 'z', amp: -0.2, d: 0.1, up: 'head' },
      w1: { piv: W1, ax: 'x', amp: 0.22, up: 'torso' }, w2: { piv: W2, ax: 'x', amp: 0.4, d: 0.05, up: 'torso' },
      arm: { piv: sh, ax: 'z', amp: -0.35, wind: 0.6, d: 0.03, up: 'torso' }, fing: { piv: ha, ax: 'z', amp: 0.4, d: 0.08, up: 'arm' },
      t1: { piv: T[0], ax: 'z', amp: 0.48, wind: 0.3, alt: 1 }, t2: { piv: T[2], ax: 'z', amp: 0.42, wind: 0.4, d: 0.04, alt: 1, up: 't1' }, t3: { piv: T[4], ax: 'z', amp: -0.6, wind: 0.6, d: 0.08, alt: 1, up: 't2' },
    },
    // draws herself up: wings and tails flare wide, crown fans forward, a volley of needles leaves from every point
    cast: {
      torso: { piv: [-4, 40, 0], ax: 'z', amp: -0.14 },
      head: { piv: [-20, 84, 0], ax: 'z', amp: -0.3, d: 0.03, up: 'torso' }, crown: { piv: HB, ax: 'z', amp: 0.65, d: 0.08, up: 'head' },
      w1: { piv: W1, ax: 'x', amp: 0.3, up: 'torso' }, w2: { piv: W2, ax: 'x', amp: 0.5, d: 0.05, up: 'torso' },
      arm: { piv: sh, ax: 'z', amp: -0.7, d: 0.05, up: 'torso' }, fing: { piv: ha, ax: 'z', amp: 0.4, d: 0.1, up: 'arm' },
      t1: { piv: T[0], ax: 'z', amp: 0.14 }, t2: { piv: T[2], ax: 'z', amp: -0.08, d: 0.05, up: 't1' }, t3: { piv: T[4], ax: 'z', amp: -0.45, d: 0.1, up: 't2' },
    },
    parts: [
      // low body: three teal/plum plates; upright torso with a plum mantle
      { c: [2, 34, 0], r: [16, 12, 14], col: TEAL, k: 3 },
      { c: [16, 34, 0], r: [13, 12.5, 14.5], col: PLUM, k: 0.8 },
      { c: [29, 33, 0], r: [10, 10, 13], col: PLUM, k: 0.8 },
      { g: 'torso', a: [-4, 40, 0], b: [-13, 64, 0], ra: 11, rb: 9, col: TEAL, k: 5 },
      { g: 'torso', c: [-12, 68, 0], r: [10, 9, 11.5], rot: [0, 0, 0.3], col: PLUM, k: 1 },
      { g: 'torso', a: [-14, 72, 0], b: [-20, 85, 0], ra: 5.5, rb: 5, col: TEAL, k: 1.5 },
      // legs
      ...legs.flatMap(([h, kn, f]) => [{ a: h, b: kn, ra: 5, rb: 3.8, col: TEAL, k: 1, m: 1 }, { a: kn, b: f, ra: 3.8, rb: 0.8, col: BONE, k: 0.5, m: 1 }]),
      // twin tails, bulbs, needles
      ...T.slice(0, -1).map((a, i) => ({ g: TG[i], a, b: T[i + 1], ra: TR[i], rb: TR[i + 1] - 0.6, col: PLUM, k: 0.6, m: 1 })),
      { g: 't3', c: [35, 111, 33], r: [12, 9.4, 9.4], rot: [0, 0, -0.35], col: LIME, k: 0.8, m: 1 },
      { g: 't3', a: [26, 114, 33], b: [13, 115, 32], ra: 4.8, rb: 2.6, col: DARK, k: 1, m: 1 },
      { g: 't3', a: [13, 115, 32], b: [-7, 106, 31], ra: 2.7, rb: 0.3, col: BONE, k: 0.5, m: 1 },
      // head, beak, eyes, crown of needles
      ...crown,
      { g: 'head', c: [-23, 91, 0], r: [10.5, 9, 9.5], col: TEAL, k: 1.5 },
      { g: 'head', a: [-29, 88, 0], b: [-45, 75, 0], ra: 5.4, rb: 2.8, col: BONE, k: 1.2 },
      { g: 'head', a: [-45, 75, 0], b: [-57, 50, 0], ra: 2.8, rb: 0.4, col: BONE, k: 2 },
      { g: 'head', c: [-27.5, 93, 7], r: [5.6, 3, 3], rot: [0, 0, 0.6], col: LIME, k: 0.5, m: 1 },
      { g: 'head', a: [-33.5, 93.6, 5.6], b: [-20, 101, 8.6], ra: 1.5, rb: 2.8, col: DARK, k: 0.8, m: 1 },
      // arms with slim pincers
      { g: 'arm', a: sh, b: el, ra: 4.6, rb: 3.4, col: TEAL, k: 1, m: 1 },
      { g: 'arm', a: el, b: ha, ra: 3.6, rb: 5.6, col: PLUM, k: 0.8, m: 1 },
      { g: 'arm', a: [-44, 56, 27], b: [-66, 63, 24], ra: 4, rb: 0.5, col: BONE, k: 0.6, m: 1 },
      { g: 'fing', a: [-44, 50, 27], b: [-64, 46, 24], ra: 3.4, rb: 0.4, col: BONE, k: 0.6, m: 1 },
      ...wing('w1', W1, 1.42, 0.88, 68, 10.5), ...wing('w2', W2, 0.35, 0.8, 50, 8.5),
      // paint
      ...T.slice(1, -1).map((p, i) => { const u = T[i + 2], o = T[i], d = [0, 1, 2].map((j) => u[j] - o[j]); return { g: TG[i], paint: 1, c: p, r: [1.2, TR[i + 1] * 1.4, TR[i + 1] * 1.4], rot: [0, -Math.atan2(d[2], Math.hypot(d[0], d[1])), Math.atan2(d[1], d[0])], col: DARK, m: 1 }; }),
      { g: 'torso', paint: 1, c: [-19, 52, 0], r: [8, 15, 8], rot: [0, 0, 0.35], col: BONE },
      { g: 'head', paint: 1, c: [-29, 92.4, 9.6], r: [0.9, 3.2, 2.6], rot: [0, 0, 0.2], col: INK, m: 1 },
    ] };
})();
