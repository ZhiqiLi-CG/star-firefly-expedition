// frost_1a 霜棘鼬 — a low slinking weasel whose spine has frozen through: a row of short glassy quills runs from nape to rump
// and ripples as it breathes. Long arched body on short legs, neck raised like a periscope, slim tail ending in one ice point.
// Signature of the line (1b sail, 1c blade crests grow from it): pale blue-grey coat, slate socks / tail / eye streak
// (the streak becomes 1b's mask), white underside, ice quills along the spine, cold turquoise eyes, ice tail point.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const COAT = '#a9c6db', SLATE = '#3d5272', BELLY = '#f4f8fc', ICE = '#6fd3f2', ICEP = '#dff8ff', IRIS = '#17c3e0', INK = '#10183a', MOUTH = '#8a3558';
  const bone = (g, a, b, ra, rb, col, k, o) => Object.assign({ g, a, b, ra, rb, col, k }, o);
  const ball = (g, c, r, col, k, o) => Object.assign({ g, c, r, col, k }, o);
  const P = [
    // long arched trunk: rump, back, shoulders
    ball('rump', [31, 24, 0], [12.5, 9.4, 8.6], COAT, 4, { rot: [0, 0, -0.5] }),
    bone('torso', [27, 28, 0], [10, 33, 0], 8.4, 7.6, COAT, 6),
    bone('torso', [10, 33, 0], [-14, 23, 0], 7.6, 8.8, COAT, 6),
    // raised neck, wedge head, short muzzle
    bone('neck', [-16, 25, 0], [-24, 38, 0], 8.2, 6.6, COAT, 6),
    bone('neck', [-24, 38, 0], [-27, 50, 0], 6.6, 6.4, COAT, 5),
    ball('head', [-31, 54, 0], [11.5, 6.6, 9], COAT, 4, { rot: [0, 0, 0.12] }),
    bone('head', [-36, 53.4, 0], [-45.5, 50.8, 0], 5.6, 3.6, COAT, 3.5),
    ball('head', [-48.6, 52, 0], [2, 1.6, 2.2], INK, 0.6),
    // jaw and mouth lining, hidden while the mouth is closed
    bone('jaw', [-36, 50.4, 0], [-45, 48.8, 0], 3.2, 1.6, BELLY, 0.5),
    bone('maw', [-36, 51.4, 0], [-43.5, 50, 0], 3.4, 1.8, MOUTH, 0.4),
    // small swept ears
    ball('ear', [-23.5, 59.5, 7.4], [3.4, 4.8, 2], COAT, 1.2, { m: 1, rot: [0.35, 0.5, -0.5] }),
    // short legs: near and far fore legs, bent hind legs
    bone('fore', [-13, 19, 6], [-8, 11, 7.6], 4.8, 3.4, COAT, 4),
    bone('fore', [-8, 11, 7.6], [-10, 3.4, 7.6], 3.2, 2.7, SLATE, 1.2),
    ball('fore', [-13.2, 2.5, 7.6], [5.4, 2.5, 3.5], SLATE, 1.4),
    bone('foreF', [-17, 19, -6], [-23, 12, -7.6], 4.8, 3.4, COAT, 4),
    bone('foreF', [-23, 12, -7.6], [-27, 3.6, -7.6], 3.2, 2.7, SLATE, 1.2),
    ball('foreF', [-30.2, 2.5, -7.6], [5.4, 2.5, 3.5], SLATE, 1.4),
    ball('hind', [32, 18.5, 6.6], [8.4, 9.2, 4.6], COAT, 3.5, { rot: [0, 0, 0.35] }),
    bone('hind', [34, 12, 8], [39.5, 7.4, 8.4], 4.2, 3, COAT, 2.5),
    bone('hind', [39.5, 7.4, 8.4], [36, 2.9, 8.4], 2.9, 2.6, SLATE, 1.2),
    ball('hind', [32, 2.5, 8.4], [6, 2.5, 3.6], SLATE, 1.4),
    ball('hindF', [25, 18.5, -6.6], [7.6, 9, 4.6], COAT, 3.5, { rot: [0, 0, 0.35] }),
    bone('hindF', [23, 12, -8], [25, 7.4, -8.4], 4.2, 3, COAT, 2.5),
    bone('hindF', [25, 7.4, -8.4], [19, 2.9, -8.4], 2.9, 2.6, SLATE, 1.2),
    ball('hindF', [15, 2.5, -8.4], [6, 2.5, 3.6], SLATE, 1.4),
    // slim tail in three joints, ice point at the end
    bone('tail', [40, 21, 0], [54, 14.5, 0], 5, 3.4, COAT, 4),
    bone('tail2', [54, 14.5, 0], [68, 15.5, 0], 3.5, 3.8, COAT, 4),
    bone('tail3', [68, 15.5, 0], [78, 24, 0], 4, 3.8, SLATE, 1.2),
    bone('tail3', [78, 24, 0], [83, 41, 0], 3.1, 0.3, ICE, 0.6),
    // near eye only (the far one is hidden by the skull): small and narrow, under a straight brow
    ball('head', [-37, 55.6, 6.2], [3.9, 2.7, 2.5], '#ffffff', 0.5, { rot: [0, 0.35, 0.2] }),
    bone('head', [-41.6, 56.4, 6.4], [-31, 59.4, 8], 1, 1.5, SLATE, 0.6),
  ];
  const anim = {}, atk = {}, cast = {};
  const still = (q) => Object.assign(q, { bias: -q.amp * Math.sin(q.ph || 0) }); // phase 0 = the still pose
  // spine quills: root, lean from vertical, length, parent group — tallest over the shoulders
  [[-20, 47, 0.95, 10, 'neck'], [-15, 37.5, 0.7, 14, 'neck'], [-6, 34.6, 0.5, 18, 'torso'], [4, 39, 0.5, 19.5, 'torso'], [14, 40, 0.65, 18, 'torso'], [24, 37, 0.85, 15, 'torso'], [33, 32.5, 1.05, 12, 'rump']].forEach(([x, y, lean, l, up], i) => {
    const g = 'q' + i, d = [Math.sin(lean), Math.cos(lean)], at = (s) => [x + d[0] * s, y + d[1] * s, 0], w = 1.5 + l * 0.075;
    P.push(bone(g, at(-3), at(l * 0.35), w * 0.8, w, ICE, 0.6), bone(g, at(l * 0.35), at(l), w, 0.25, ICE, 0.5));
    P.push(bone(g, at(l * 0.62), at(l + 1), w, w, ICEP, 0, { paint: 1 }));
    anim[g] = still({ piv: at(-2), ax: 'z', amp: 0.13, ph: -0.75 * i, up });
    atk[g] = { piv: at(-2), ax: 'z', amp: -0.32, up, d: 0.05 + 0.02 * i };
    cast[g] = { piv: at(-2), ax: 'z', amp: lean + 0.42, up, d: 0.03 + 0.03 * i, wind: 0.25 };
  });
  P.push(
    ball('torso', [7, 23, 0], [22, 5, 8.6], BELLY, 0, { paint: 1 }),
    bone('neck', [-21, 23, 0], [-31, 45, 0], 6, 5, BELLY, 0, { paint: 1 }),
    ball('head', [-41, 47.4, 0], [10, 3.6, 6.4], BELLY, 0, { paint: 1, rot: [0, 0, 0.2] }),
    bone('maw', [-36, 51.4, 0], [-43.5, 50, 0], 3.7, 2.1, MOUTH, 0, { paint: 1 }),
    ball('ear', [-24.4, 60, 9.4], [1.9, 3.2, 1.6], SLATE, 0, { paint: 1, m: 1, rot: [0.35, 0.5, -0.5] }),
    // slate streak from the eye back along the cheek
    bone('head', [-33, 55.4, 8.6], [-23, 54, 8], 2.4, 0.6, SLATE, 0, { paint: 1, m: 1 }),
    ball('head', [-38, 55.4, 8.6], [2, 2.6, 2.2], IRIS, 0, { paint: 1 }),
    ball('head', [-38.4, 55.4, 9.2], [0.8, 2.3, 1.8], INK, 0, { paint: 1 }),
  );
  const z = (piv, amp, o) => Object.assign({ piv, ax: 'z', amp }, o), y = (piv, amp, o) => Object.assign({ piv, ax: 'y', amp }, o);
  const N = [-13, 25, 0], H = [-27, 50, 0], J = [-35, 51.4, 0], T1 = [40, 21, 0], T2 = [54, 14.5, 0], T3 = [68, 15.5, 0], F = [-13, 20, 6], FF = [-17, 20, -6], B = [32, 21, 6.6], BF = [26, 21, -6.6];
  // idle: neck sways like a periscope, head stays level, quills ripple from nape to rump, tail whips slowly
  Object.assign(anim, {
    neck: still(z(N, 0.07)), head: still(z(H, -0.1, { up: 'neck', ph: -0.4 })), ear: still(z([-24.5, 56, 6.5], 0.14, { f: 2, ph: 0.9, up: 'head' })),
    jaw: z(J, 0, { up: 'head' }), maw: z(J, 0, { up: 'head' }),
    tail: still(y(T1, 0.24, { ph: 0.4 })), tail2: still(y(T2, 0.32, { ph: -0.3, up: 'tail' })), tail3: still(z(T3, 0.26, { ph: -0.9, up: 'tail2' })),
  });
  // atk: coils back over its hind legs, then uncoils into a flat spear — neck shoots forward, jaws open, fore claws reach
  const shift = (c, dx, dy, o) => { const l = Math.hypot(dx, dy), R = 600; return z([c[0] - (dy / l) * R, c[1] + (dx / l) * R, 0], l / R, o); };
  Object.assign(atk, {
    leap: shift([0, 20, 0], -14, 4, { wind: 0.3 }), rump: z(B, 0, { up: 'torso' }), torso: z([27, 20, 0], -0.2, { up: 'leap', wind: -0.05 }), neck: z(N, 0.62, { up: 'torso', d: 0.03, wind: 0.6 }), head: z(H, -0.42, { up: 'neck', d: 0.05, wind: 0.85 }),
    ear: z([-24.5, 56, 6.5], -0.35, { up: 'head', d: 0.12 }), jaw: z(J, 0.6, { up: 'head', d: 0.06, wind: 0, rebound: 0 }), maw: z(J, 0.38, { up: 'head', d: 0.06, wind: 0, rebound: 0 }),
    fore: z(F, -1.15, { up: 'torso', d: 0.04, wind: 0.12 }), foreF: z(FF, -0.8, { up: 'torso', d: 0.08, wind: 0.12 }), hind: z(B, 0.75, { up: 'leap', d: 0.02, wind: 0.12 }), hindF: z(BF, 0.5, { up: 'leap', d: 0.05, wind: 0.12 }),
    tail: z(T1, 0.25, { up: 'torso', d: 0.05 }), tail2: z(T2, -0.25, { up: 'tail', d: 0.11 }), tail3: z(T3, -0.5, { up: 'tail2', d: 0.17 }),
  });
  // cast: feet planted, chin tucked, quills snap upright one after another from nape to rump, tail arcs up behind them
  Object.assign(cast, {
    torso: z([32, 22, 0], 0.13), rump: z(B, 0), neck: z(N, 0.3, { up: 'torso', d: 0.02 }), head: z(H, -0.3, { up: 'neck', d: 0.05 }), ear: z([-24.5, 56, 6.5], -0.4, { up: 'head', d: 0.1 }), jaw: z(J, 0.5, { up: 'head', d: 0.08, wind: 0, rebound: 0 }), maw: z(J, 0.32, { up: 'head', d: 0.08, wind: 0, rebound: 0 }),
    tail: z(T1, 0.75, { d: 0.05 }), tail2: z(T2, 0.42, { up: 'tail', d: 0.11 }), tail3: z(T3, 0.3, { up: 'tail2', d: 0.17 }),
  });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 80, cy: 60, cx: 15, anim, atk, cast, parts: P };
})();
