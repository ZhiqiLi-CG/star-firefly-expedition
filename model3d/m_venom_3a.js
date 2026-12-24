// venom_3a 针尾蝎蝇 — a scorpionfly: a slim hovering insect with a long drooping bone beak, two pairs of glassy wings and a
// jointed tail that curls up behind it and ends in a lime venom bulb with a needle.
// Line signature (shared with venom_3b): wet teal body, plum tail plates, bone beak, lime venom, glass wings with a plum corner.
// Units: forward is -x, y up, z towards the viewer. m:1 = mirrored in z.
(function () {
  const TEAL = '#1f5560', DARK = '#142f40', PLUM = '#a03f8e', BONE = '#efe3c4', LIME = '#b9dc3c', GLASS = '#cfeee0', INK = '#10183a';
  const sway = (piv, ax, amp, ph = 0, f = 1, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  // flat wing blade: root, direction (az = angle in the side view, out = lean towards the viewer), length, width
  const dir = (az, out) => [Math.cos(az) * Math.cos(out), Math.sin(az) * Math.cos(out), Math.sin(out)];
  const on = (p, d, s) => p.map((v, i) => v + d[i] * s);
  const wing = (g, p, az, out, L, w) => { const d = dir(az, out), rot = [0, -out, az]; return [
    { g, c: on(p, d, L / 2), r: [L / 2, w, 1.3], rot, col: GLASS, k: 0.5, m: 1 },
    { g, a: on(p, d, 0), b: on(p, d, L * 0.8), ra: 1.7, rb: 0.6, col: TEAL, k: 0.12, m: 1 },
    { g, paint: 1, c: on(p, d, L * 0.97), r: [L * 0.2, w * 1.2, 4], rot, col: PLUM, m: 1 },
  ]; };
  const W1 = [-7, 55, 5], W2 = [2, 53, 5];
  const T = [[7, 46, 0], [18, 41, 0], [30, 41, 0], [40, 48, 0], [44, 59, 0], [40, 69, 0]], TR = [7, 6.6, 6, 5.2, 4.5, 3.8], TG = ['t1', 't1', 't2', 't2', 't3'];
  const legs = [[[-13, 42, 5], [-21, 31, 11], [-18, 14, 13]], [[-6, 40, 5], [-8, 27, 13], [0, 9, 15]], [[1, 41, 5], [9, 28, 12], [20, 14, 14]]];
  globalThis.MODEL = { pad: 4, yaw: 0.62, pitch: 0.14, span: 84, cx: -4, cy: 60,
    anim: {
      w1: sway(W1, 'x', 0.34, 0, 2), w2: sway(W2, 'x', 0.34, -0.8, 2),
      head: sway([-15, 51, 0], 'z', 0.07, -0.5),
      ant: sway([-22, 58, 3], 'z', 0.16, -1.2, 1, 'head'),
      t1: sway(T[0], 'z', 0.07, 0), t2: sway(T[2], 'z', 0.11, -0.7, 1, 't1'), t3: sway(T[4], 'z', 0.2, -1.4, 1, 't2'),
      l0: sway([-13, 42, 5], 'z', 0.08, -0.4), l1: sway([-6, 40, 5], 'z', 0.1, -1), l2: sway([1, 41, 5], 'z', 0.12, -1.6),
    },
    // the tail whips over the back and drives the needle forward; the body tips nose-down under it
    atk: {
      body: { piv: [-6, 47, 0], ax: 'z', amp: 0.3, wind: 0.5 },
      t1: { piv: T[0], ax: 'z', amp: 0.8, wind: 0.3, up: 'body' }, t2: { piv: T[2], ax: 'z', amp: 0.3, wind: 0.6, d: 0.05, up: 't1' }, t3: { piv: T[4], ax: 'z', amp: -1.15, wind: 0.35, d: 0.1, up: 't2' },
      w1: { piv: W1, ax: 'x', amp: 0.6, up: 'body' }, w2: { piv: W2, ax: 'x', amp: 0.7, d: 0.04, up: 'body' },
      head: { piv: [-15, 51, 0], ax: 'z', amp: -0.25, d: 0.05, up: 'body' }, ant: { piv: [-22, 58, 3], ax: 'z', amp: -1, d: 0.12, up: 'head' },
      l0: { piv: [-13, 42, 5], ax: 'z', amp: -0.7, d: 0.03, up: 'body' }, l1: { piv: [-6, 40, 5], ax: 'z', amp: -0.6, d: 0.06, up: 'body' }, l2: { piv: [1, 41, 5], ax: 'z', amp: -0.5, d: 0.09, up: 'body' },
    },
    // rears up, beak levelled at the foe like a pipette, wings thrown wide, tail coiled tight behind
    cast: {
      body: { piv: [-6, 47, 0], ax: 'z', amp: -0.38 },
      head: { piv: [-15, 51, 0], ax: 'z', amp: -0.3, d: 0.05, up: 'body' }, ant: { piv: [-22, 58, 3], ax: 'z', amp: -0.4, d: 0.12, up: 'head' },
      w1: { piv: W1, ax: 'x', amp: 0.75, up: 'body' }, w2: { piv: W2, ax: 'x', amp: 0.9, d: 0.05, up: 'body' },
      t1: { piv: T[0], ax: 'z', amp: 0.2, up: 'body' }, t2: { piv: T[2], ax: 'z', amp: 0.25, d: 0.06, up: 't1' }, t3: { piv: T[4], ax: 'z', amp: 0.5, d: 0.12, up: 't2' },
      l0: { piv: [-13, 42, 5], ax: 'z', amp: -0.5, d: 0.04, up: 'body' }, l1: { piv: [-6, 40, 5], ax: 'z', amp: 0.35, d: 0.06, up: 'body' }, l2: { piv: [1, 41, 5], ax: 'z', amp: 0.5, d: 0.08, up: 'body' },
    },
    parts: [
      // humped thorax with a plum saddle, waist
      { g: 'body', c: [-5, 48, 0], r: [12.5, 9.5, 9], rot: [0, 0, -0.2], col: TEAL, k: 2 },
      { g: 'body', c: [-4, 54, 0], r: [9, 5.5, 7.5], rot: [0, 0, -0.2], col: PLUM, k: 0.8 },
      // tail: tapering plates curling up, a dark ring at each joint, then bulb and needle
      ...T.slice(0, -1).map((a, i) => ({ g: TG[i], a, b: T[i + 1], ra: TR[i], rb: TR[i + 1] - 0.6, col: i ? PLUM : TEAL, k: 0.6 })),
      { g: 't3', c: [34, 76, 0], r: [9.5, 7.4, 7.4], rot: [0, 0, -0.5], col: LIME, k: 0.8 },
      { g: 't3', a: [28, 80, 0], b: [15, 83, 0], ra: 3.6, rb: 1.8, col: DARK, k: 1 },
      { g: 't3', a: [15, 83, 0], b: [1, 77, 0], ra: 2, rb: 0.3, col: BONE, k: 0.5 },
      // head: small wedge drawn out into the long beak
      { g: 'head', c: [-21, 52, 0], r: [9, 8, 8], col: TEAL, k: 1.5 },
      { g: 'head', a: [-26, 49, 0], b: [-40, 37, 0], ra: 4.6, rb: 2.2, col: BONE, k: 1.2 },
      { g: 'head', a: [-40, 37, 0], b: [-51, 16, 0], ra: 2.2, rb: 0.4, col: BONE, k: 2 },
      { g: 'head', c: [-24.5, 54, 6], r: [5.2, 3.3, 3], rot: [0, 0, 0.55], col: LIME, k: 0.5, m: 1 },
      { g: 'head', a: [-29.5, 55, 5.4], b: [-19.5, 59.5, 7], ra: 1.4, rb: 2.4, col: TEAL, k: 1, m: 1 },
      { g: 'ant', a: [-24, 59, 3], b: [-34, 72, 7], ra: 1.4, rb: 1, col: DARK, k: 0.6, m: 1 },
      { g: 'ant', a: [-34, 72, 7], b: [-48, 76, 10], ra: 1, rb: 0.4, col: DARK, k: 0.6, m: 1 },
      // trailing legs
      ...legs.flatMap(([h, kn, f], i) => [{ g: 'l' + i, a: h, b: kn, ra: 2.8, rb: 1.9, col: TEAL, k: 0.8, m: 1 }, { g: 'l' + i, a: kn, b: f, ra: 1.8, rb: 0.6, col: BONE, k: 0.5, m: 1 }]),
      ...wing('w1', W1, 1.72, 0.5, 56, 8.5), ...wing('w2', W2, 1.12, 0.55, 42, 7),
      // paint
      ...T.slice(1, -1).map((p, i) => ({ g: TG[i], paint: 1, c: p, r: [1.1, TR[i + 1] * 1.4, TR[i + 1] * 1.4], rot: [0, 0, Math.atan2(T[i + 2][1] - T[i][1], T[i + 2][0] - T[i][0])], col: DARK })),
      { g: 'body', paint: 1, c: [-7, 39, 0], r: [11, 4, 8], rot: [0, 0, -0.2], col: BONE },
      { g: 'head', paint: 1, c: [-25.8, 54, 8.5], r: [0.9, 3.4, 2.6], rot: [0, 0, 0.2], col: INK, m: 1 },
    ] };
})();
