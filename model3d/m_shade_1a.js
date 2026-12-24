// shade_1a 瘦影豺 — a half-grown jackal so lean that its own shadow seems to have stood up: huge upright ears, a bone-pale
// mask over a narrow muzzle, stilt-thin legs, and a tail that never finishes — it leaves the body as a cord and loosens into
// smoke. Signature of the line (1b smoke mane and split tail, 1c crescent ears grow from it): ink saddle, bone mask with
// slit moon-yellow eyes, oversized ears, smoke tail paling from ink to grey.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const COAT = '#50476e', INK = '#231d38', SMOKE = '#8f8aa3', PALE = '#c9c5d3', BONE = '#efe9db', MOON = '#ffe98f', NOSE = '#120e20', MOUTH = '#5d3f78';
  const bone = (g, a, b, ra, rb, col, k, o) => Object.assign({ g, a, b, ra, rb, col, k }, o);
  const ball = (g, c, r, col, k, o) => Object.assign({ g, c, r, col, k }, o);
  const P = [
    // trunk: small hips, tucked waist, narrow deep chest
    ball('torso', [17, 32, 0], [8.4, 7.4, 6.2], COAT, 4, { rot: [0, 0, -0.25] }),
    bone('torso', [15, 34, 0], [-2, 34, 0], 5.6, 6.2, COAT, 5),
    ball('torso', [-9, 32.5, 0], [9, 9.4, 6.8], COAT, 5, { rot: [0, 0, -0.35] }),
    // neck, skull, narrow muzzle
    bone('neck', [-13, 37, 0], [-21, 49, 0], 5.6, 4.6, COAT, 5),
    ball('head', [-24.5, 53, 0], [8.4, 6.6, 7.2], COAT, 3, { rot: [0, 0, 0.2] }),
    bone('head', [-28, 51.4, 0], [-41, 47, 0], 4.4, 2, BONE, 2.5),
    ball('head', [-42.6, 47.8, 0], [1.8, 1.5, 1.7], NOSE, 0.5),
    bone('jaw', [-28, 48.6, 0], [-38.5, 45, 0], 2.4, 1.1, SMOKE, 0.4),
    bone('maw', [-28, 49.4, 0], [-36.5, 46.6, 0], 2.7, 1.2, MOUTH, 0.3),
    // oversized upright ears: broad blade with a drawn-out tip
    ball('ear', [-18.4, 67, 7.2], [6, 13.5, 2.4], COAT, 1.6, { m: 1, rot: [0.2, -1.05, -0.14] }),
    bone('ear', [-17.6, 72, 8.2], [-14.4, 87, 11], 3.6, 0.3, COAT, 2.5, { m: 1 }),
    // near foreleg planted, far foreleg lifted mid-step
    bone('fore', [-9, 29, 5], [-6.5, 17, 6], 4, 2.2, COAT, 3),
    bone('fore', [-6.5, 17, 6], [-9, 3.4, 6], 2.1, 1.8, INK, 1.2),
    ball('fore', [-11.6, 2, 6], [4.4, 2, 2.6], INK, 1.2),
    bone('foreF', [-12, 29, -5], [-22, 21, -6], 4, 2.2, COAT, 3),
    bone('foreF2', [-22, 21, -6], [-20.5, 9.5, -6], 2.1, 1.7, INK, 1.2),
    ball('foreF2', [-22, 7.4, -6], [3.4, 2, 2.5], INK, 1.2, { rot: [0, 0, 0.7] }),
    // hind legs: thigh, hock, thin shank
    ball('hind', [17, 26, 5], [6, 8.4, 3.6], COAT, 3, { rot: [0, 0, 0.3] }),
    bone('hind', [16, 20, 6.4], [24.5, 12.5, 6.8], 3, 2, COAT, 2),
    bone('hind', [24.5, 12.5, 6.8], [21, 3.2, 6.8], 2, 1.8, INK, 1.2),
    ball('hind', [18, 2, 6.8], [4.6, 2, 2.7], INK, 1.2),
    ball('hindF', [13, 26, -5], [5.6, 8, 3.6], COAT, 3, { rot: [0, 0, 0.3] }),
    bone('hindF', [10, 20, -6.4], [14.5, 12.5, -6.8], 3, 2, COAT, 2),
    bone('hindF', [14.5, 12.5, -6.8], [8, 3.2, -6.8], 2, 1.8, INK, 1.2),
    ball('hindF', [5, 2, -6.8], [4.6, 2, 2.7], INK, 1.2),
    // tail: a cord that swells, pales and curls off into smoke
    bone('t1', [23, 35, 0], [35, 31, 0], 2.4, 2.8, INK, 3),
    bone('t2', [35, 31, 0], [46, 34, 0], 3, 5, INK, 3),
    bone('t2', [46, 34, 0], [53, 43, 0], 5.2, 6.2, SMOKE, 5),
    bone('t3', [53, 43, 0], [51, 55, 0], 6.2, 5, SMOKE, 5),
    bone('t3', [51, 55, 0], [56, 66, 0], 5, 3, PALE, 5),
    bone('t4', [56, 66, 0], [66, 71, 0], 3, 1.8, PALE, 2),
    bone('t4', [66, 71, 0], [71, 78, 0], 1.8, 0.2, PALE, 2),
    // two curls peeling away from the plume
    bone('c1', [55, 42, 0], [66, 45, 0], 4, 2.2, SMOKE, 3),
    bone('c1', [66, 45, 0], [71, 53, 0], 2.2, 0.2, SMOKE, 2),
    bone('c2', [49, 54, 0], [41, 60, 0], 3.4, 1.9, SMOKE, 3),
    bone('c2', [41, 60, 0], [40, 69, 0], 1.9, 0.2, SMOKE, 2),
    // paint: ink saddle and nape, smoke throat and belly
    ball('torso', [4, 42, 0], [20, 6.4, 9], INK, 0, { paint: 1 }),
    bone('neck', [-7, 43, 0], [-16, 53, 0], 4.6, 3, INK, 0, { paint: 1 }),
    bone('neck', [-19, 35, 0], [-27, 46, 0], 4, 3.4, SMOKE, 0, { paint: 1 }),
    ball('torso', [-14, 26, 0], [6, 7, 5], SMOKE, 0, { paint: 1, rot: [0, 0, 0.5] }),
    // paint: bone mask running up between the eyes into two points under the ears
    ball('head', [-30, 53, 0], [6.4, 6.6, 9], BONE, 0, { paint: 1, rot: [0, 0, 0.3] }),
    bone('head', [-27, 55, 5], [-20, 59.5, 6.2], 2.6, 0.4, BONE, 0, { paint: 1, m: 1 }),
    bone('head', [-27, 50.5, 7], [-19, 49, 7], 2.4, 0.3, BONE, 0, { paint: 1, m: 1 }),
    bone('jaw', [-28, 48.6, 0], [-38.5, 45, 0], 2.6, 1.3, SMOKE, 0, { paint: 1 }),
    bone('maw', [-28, 49.4, 0], [-36.5, 46.6, 0], 2.9, 1.4, MOUTH, 0, { paint: 1 }),
    // paint: slit eyes — ink almond, moon iris, thin pupil
    ball('head', [-28.4, 53.4, 6.2], [4.6, 2.3, 3], INK, 0, { paint: 1, m: 1, rot: [0, 0.4, 0.34] }),
    ball('head', [-28.7, 53.1, 6.4], [3.2, 1.3, 3], MOON, 0, { paint: 1, m: 1, rot: [0, 0.4, 0.34] }),
    ball('head', [-29, 53.2, 6.6], [0.6, 1.6, 3], NOSE, 0, { paint: 1, m: 1 }),
    // paint: ear hollows and ink tips
    ball('ear', [-20.4, 66.5, 8.5], [3.5, 11, 2.2], INK, 0, { paint: 1, m: 1, rot: [0.2, -1.05, -0.14] }),
    ball('ear', [-14.6, 85, 10.6], [5, 6, 5], INK, 0, { paint: 1, m: 1 }),
  ];
  const z = (piv, amp, o) => Object.assign({ piv, ax: 'z', amp }, o), y = (piv, amp, o) => Object.assign({ piv, ax: 'y', amp }, o);
  const still = (q) => Object.assign(q, { bias: -q.amp * Math.sin(q.ph || 0) }); // phase 0 = the still pose
  const N = [-11, 35, 0], H = [-21, 49, 0], J = [-27, 49.6, 0], E = [-20, 57, 5.5], F = [-9, 30, 5], FF = [-12, 30, -5], FK = [-22, 21, -6], HIP = [17, 31, 0], TOE = [17, 2, 0];
  const T1 = [22, 35, 0], T2 = [35, 31, 0], T3 = [53, 43, 0], T4 = [56, 66, 0], C1 = [56, 42, 0], C2 = [49, 54, 0];
  // idle: head low-scanning, ears twitch, lifted paw hangs and sways, the smoke tail rolls from root to tip
  const anim = {
    neck: still(z(N, 0.06)), head: still(z(H, -0.09, { up: 'neck', ph: -0.5 })), ear: still(z(E, 0.12, { up: 'head', f: 2, ph: 0.9 })),
    jaw: z(J, 0, { up: 'head' }), maw: z(J, 0, { up: 'head' }),
    foreF: still(z(FF, 0.08, { ph: -0.4 })), foreF2: still(z(FK, 0.14, { ph: -1.1, up: 'foreF' })),
    t1: still(z(T1, 0.09, { ph: 0.3 })), t2: still(z(T2, 0.13, { ph: -0.4, up: 't1' })), t3: still(z(T3, 0.18, { ph: -1.2, up: 't2' })), t4: still(z(T4, 0.35, { ph: -2, up: 't3' })),
    c1: still(z(C1, 0.28, { ph: -1.6, up: 't2' })), c2: still(z(C2, -0.28, { ph: -2.2, up: 't3' })),
  };
  // atk: rocks back and rears off its forepaws, then drives off the hind toes into a long flat snap, both forepaws thrown out, smoke streaming behind
  const atk = {
    push: z(TOE, 0.36, { wind: 0.45 }), hind: z(TOE, 0.1, { up: 'push' }), hindF: z([13, 30, -5], 0.4, { up: 'push', wind: 0 }),
    torso: z(HIP, -0.3, { up: 'push', wind: -0.75 }), neck: z(N, 0.5, { up: 'torso', d: 0.03, wind: 0.7 }), head: z(H, -0.34, { up: 'neck', d: 0.05, wind: 0.6 }),
    ear: z(E, -0.95, { up: 'head', d: 0.05, wind: 0.1 }), jaw: z(J, 0.62, { up: 'head', d: 0.06, wind: 0, rebound: 0 }), maw: z(J, 0.36, { up: 'head', d: 0.06, wind: 0, rebound: 0 }),
    fore: z(F, -1.15, { up: 'torso', d: 0.03, wind: -0.4 }), foreF: z(FF, -0.55, { up: 'torso', d: 0.06, wind: -0.3 }), foreF2: z(FK, -0.75, { up: 'foreF', d: 0.09, wind: 0.5 }),
    t1: z(T1, 0.2, { up: 'torso', d: 0.04 }), t2: z(T2, -0.3, { up: 't1', d: 0.09 }), t3: z(T3, -0.75, { up: 't2', d: 0.14 }), t4: z(T4, -0.5, { up: 't3', d: 0.2 }),
    c1: z(C1, -0.5, { up: 't2', d: 0.16 }), c2: z(C2, -0.6, { up: 't3', d: 0.2 }),
  };
  // cast: chin to the sky in a thin howl, ears folded back, the tail rises over the back and its curls spread open
  const cast = {
    torso: z(HIP, -0.12), hind: z(TOE, 0), hindF: z(TOE, 0), neck: z(N, -0.22, { up: 'torso', d: 0.03 }), head: z(H, -0.62, { up: 'neck', d: 0.05 }),
    ear: z(E, -0.35, { up: 'head', d: 0.1 }), jaw: z(J, 0.5, { up: 'head', d: 0.08, wind: 0, rebound: 0 }), maw: z(J, 0.3, { up: 'head', d: 0.08, wind: 0, rebound: 0 }),
    fore: z(F, 0.12, { up: 'torso' }), foreF: z(FF, -0.35, { up: 'torso', d: 0.05 }), foreF2: z(FK, 0.4, { up: 'foreF', d: 0.08 }),
    t1: z(T1, 0.4, { up: 'torso', d: 0.03 }), t2: z(T2, 0.18, { up: 't1', d: 0.07 }), t3: z(T3, 0.2, { up: 't2', d: 0.11 }), t4: z(T4, -0.6, { up: 't3', d: 0.16 }),
    c1: z(C1, -0.55, { up: 't2', d: 0.14 }), c2: z(C2, 0.15, { up: 't3', d: 0.17 }),
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 80, cy: 62, cx: 10, anim, atk, cast, parts: P };
})();
