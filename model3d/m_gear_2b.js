// gear_2b 履带蚰 — concept: the loose chain has armoured itself into a crawler: a long centipede of six plated segments, each running
// on a pair of little caterpillar treads full of pin feet, its front third reared off the ground behind twin hooded searchlights.
// Second stage of the gear_2 line: steel and brass still alternate, the one lantern has become two, a chain link trails as the tail.
// Units: forward -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const STEEL = '#8d9aa8', DARK = '#39434f', BRASS = '#d39a3a', ORANGE = '#ee6a2a', LENS = '#2fd8c6', GLOW = '#c9fff2', INK = '#10202a';
  const P = [];
  let g;
  const E = (c, r, col, k, o) => P.push({ g, c, r, col, k, ...o });
  const C = (a, b, ra, rb, col, k, o) => P.push({ g, a, b, ra, rb, col, k, ...o });
  const dot = (o) => P.push({ g, paint: 1, ...o });

  // ---- six tread segments, tail to neck: [x, y, heading tilt up from level, size] ----
  const seg = [[60, 18, 0, 0.84], [43, 20, 0, 0.94], [24, 21, 0, 1], [4, 23, 0.32, 1], [-12, 36, 0.98, 1], [-19, 54, 1.32, 0.94]];
  const feet = [];
  seg.forEach(([x, y, t, q], i) => {
    const d = [-Math.cos(t), Math.sin(t)], n = [d[1], -d[0]], body = ['s0', 's1', 's2', 's3', 's4', 's5'][i];
    const at = (u, v, z) => [x + (d[0] * u + n[0] * v) * q, y + (d[1] * u + n[1] * v) * q, z * q];
    const rot = [0, 0, -t];
    g = body;
    E(at(0, 0, 0), [11 * q, 11 * q, 12 * q], DARK, 1, { rot });
    E(at(-1, 5.5, 0), [12.4 * q, 9.5 * q, 14 * q], i % 2 ? STEEL : BRASS, 0.5, { rot: [0, 0, -t - 0.22] });
    C(at(6.5, -8, 12), at(-6.5, -8, 12), 5.6 * q, 5.6 * q, DARK, 0.5, { m: 1 });
    dot({ c: at(6, -8, 18), r: [3.2 * q, 3.2 * q, 3], col: STEEL, m: 1 });
    dot({ c: at(-6, -8, 18), r: [3.2 * q, 3.2 * q, 3], col: STEEL, m: 1 });
    g = 'f' + i;
    const fl = i < 3 ? y / q : 19;
    for (const u of [6.5, -5]) C(at(u, -11, 14), at(u + 1.5, -fl + 0.8, 19), 2.5 * q, 1.1 * q, ORANGE, 0.5, { m: 1 });
    feet.push([at(0, -8, 14), body]);
  });
  // ---- tail: one trailing chain link ----
  g = 'tail';
  const T = [[68, 23, 0], [77, 36, 0], [92, 40, 0], [85, 26, 0]];
  T.forEach((p, i) => C(p, T[(i + 1) % 4], 3, 3, STEEL, 0.8));

  // ---- head: a dark yoke with two searchlights ----
  g = 'head';
  const H = [-28, 74, 0];
  C([-20, 62, 0], [-25, 71, 0], 6.5, 6, DARK, 1.5);
  E(H, [7, 7, 14], DARK, 1);
  const ry = 0.42, L = [-Math.cos(ry), 0, Math.sin(ry)], lamp = {};
  for (const [key, z] of [['lampN', 13], ['lampF', -13]]) {
    g = key;
    const o = [-29, 80, z], at = (u, v = 0) => [o[0] + L[0] * u, o[1] + v, o[2] + L[2] * u], rot = [0, ry, 0];
    lamp[key] = o;
    C(at(-13), at(7), 5.4, 8.8, STEEL, 0.6);
    E(at(12), [3.2, 10.4, 10.4], BRASS, 0.5, { rot });
    dot({ c: at(15), r: [3.4, 8.2, 8.2], rot, col: LENS });
    dot({ c: at(15, -1.6), r: [3.6, 3.8, 3.8], rot, col: GLOW });
    dot({ c: at(15, -1.6), r: [3.8, 5.4, 1.3], rot, col: INK });
    g = key === 'lampN' ? 'hoodN' : 'hoodF';
    const hr = [z > 0 ? -0.27 : 0.27, ry, 0.3];
    E(at(9, 7.6), [13.6, 4, 12.4], ORANGE, 0.5, { rot: hr });
    dot({ c: at(9, 7.6), r: [14.4, 5.4, 12.8], rot: hr, col: ORANGE });
  }

  // ---- motion ----
  const Z = (piv, amp, ph, up, o) => ({ piv, ax: 'z', amp, ph: ph || 0, bias: -amp * Math.sin(ph || 0), up, ...o });
  const J3 = [14, 20, 0], J4 = [-5, 28, 0], J5 = [-16, 45, 0], JH = [-20, 63, 0], JT = [67, 22, 0], LN = lamp.lampN, LF = lamp.lampF, HN = [-31, 88, 13], HF = [-31, 88, -12];
  // idle: the reared front sways, the pin feet ripple from tail to head, the searchlights sweep in turn, the tail link swings
  const anim = {
    s3: Z(J3, 0.02), s4: Z(J4, 0.05, -0.3, 's3'), s5: Z(J5, 0.07, -0.7, 's4'), head: Z(JH, -0.1, -0.9, 's5'), tail: Z(JT, 0.22, -0.6),
    lampN: { piv: LN, ax: 'y', amp: 0.2, up: 'head' }, lampF: { piv: LF, ax: 'y', amp: 0.2, ph: 0, up: 'head' }, hoodN: Z(HN, 0.1, -1, 'lampN'), hoodF: Z(HF, 0.1, -1, 'lampF'),
  };
  feet.forEach(([p, up], i) => { anim['f' + i] = Z(p, i < 3 ? 0.13 : 0.26, -1.1 * i, up, { alt: 1 }); });
  const c = (piv, amp, d, up, o) => ({ piv, ax: 'z', amp, d: d || 0, up, ...o });
  // atk: rears up to its full height, then drops the front half on the target and runs its feet over it
  const atk = {
    s3: c(J3, 0.16, 0, undefined, { wind: 1.5 }), s4: c(J4, 0.36, 0.02, 's3', { wind: 0.8 }), s5: c(J5, 0.5, 0.04, 's4', { wind: 0.4 }), head: c(JH, -0.6, 0.05, 's5', { wind: 0.7 }),
    tail: c(JT, -0.6, 0.06), hoodN: c(HN, 0.22, 0.06, 'head'), hoodF: c(HF, 0.22, 0.06, 'head'),
    lampN: c(LN, 0, 0, 'head'), lampF: c(LF, 0, 0, 'head'),
  };
  // cast: stands tall, throws the hoods open and swings both lamps onto the target
  const cast = {
    s3: c(J3, -0.14, 0), s4: c(J4, -0.22, 0.02, 's3'), s5: c(J5, -0.12, 0.04, 's4'), head: c(JH, 0.5, 0.06, 's5', { wind: 0.8 }), tail: c(JT, 0.5, 0.05),
    lampN: { piv: LN, ax: 'y', amp: -0.15, wind: 3, d: 0.05, up: 'head' }, lampF: { piv: LF, ax: 'y', amp: -0.1, wind: -3, d: 0.05, up: 'head' },
    hoodN: c(HN, -0.75, 0.07, 'lampN', { wind: 0 }), hoodF: c(HF, -0.75, 0.07, 'lampF', { wind: 0 }),
  };
  feet.forEach(([p, up], i) => { atk['f' + i] = c(p, i < 3 ? 0.2 : -0.6, 0.02 * i, up, { alt: 1 }); cast['f' + i] = c(p, i < 3 ? 0 : 0.6, 0.02 * i, up, { alt: 1 }); });
  globalThis.MODEL = { pad: 8, yaw: 0.62, pitch: 0.14, anim, atk, cast, span: 76, cx: 10, cy: 58, parts: P };
})();
