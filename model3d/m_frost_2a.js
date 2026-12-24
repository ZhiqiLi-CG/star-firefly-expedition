// frost_2a 雪灯籽 — line concept: a seed of ice with a lamp shut inside it. Stage a (about 60 units, hovering, no limbs): a long
// hexagonal crystal whose husk has cracked level all the way round; the warm light in the crack is its one eye. A snow-white
// faceted cap above the crack, a blue tapering root spike below it, three dark sepals still folded under the lamp, two sprout
// blades swept back from the crown, one loose splinter hanging under the root. The cap is hinged: it lifts when it casts.
// Units: forward is -x, y up (ground 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.sqrt(dot(a, a)), nrm = (a) => mul(a, 1 / len(a));
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp = (a, b, t) => add(a, mul(sub(b, a), t));
  // rotation [ax,ay,az] (R = Rz*Ry*Rx) whose local x is X and local y is N
  const orient = (X, N) => { X = nrm(X); N = nrm(sub(N, mul(X, dot(N, X)))); const Z = crs(X, N); return [Math.atan2(N[2], Z[2]), Math.asin(Math.max(-1, Math.min(1, -X[2]))), Math.atan2(X[1], X[0])]; };
  const bone = (a, b, ra, rb, col, o) => Object.assign({ a, b, ra, rb, col, k: 0.5 }, o);
  const RIME = '#f3faff', ICE = '#a9e0f7', MID = '#74bdea', DEEP = '#4a8fd0', HUSK = '#2f4a86', CORE = '#1a2450', LAMP = '#ffd27a', HOT = '#fff4cf';
  // seed frame: centre C, axis A leaning a little forward; th = angle from the face (0) towards the viewer side (+z), r = radius, h = height
  const LEAN = 0.1, C = [0, 50, 0], A = [-Math.sin(LEAN), Math.cos(LEAN), 0], F = [-Math.cos(LEAN), -Math.sin(LEAN), 0], Z = [0, 0, 1];
  const P = (th, r, h) => { const t = (th * Math.PI) / 180; return add(add(C, mul(A, h)), add(mul(F, r * Math.cos(t)), mul(Z, r * Math.sin(t)))); };
  const level = orient(mul(F, -1), A);
  // flat facet over the triangle or quad given by its corners
  const facet = (T, B, D, col, g) => { const M = lerp(B, D, 0.5), X = sub(M, T), N = crs(sub(B, T), sub(D, T)); return { g, c: lerp(T, M, 0.62), r: [len(X) * 0.47, 1.5, len(sub(B, D)) * 0.41], rot: orient(X, N), col, k: 0.3 }; };
  const parts = [];
  // a hexagonal pyramid: rim radius r at height h, apex at height top; ridges stand proud of the facets
  const pyramid = (g, r, h, top, cols, edge, body) => {
    const apex = P(0, 0, top), s = Math.sign(top - h);
    parts.push({ g, c: P(0, 0, h + s * 2.4), r: [r * 0.9, 3.4, r * 0.9], rot: level, col: body, k: 0.5 });
    const H = Math.abs(top - h), q = r * 0.866, cs = H / Math.hypot(H, q); // core cone inscribed in the pyramid
    parts.push(bone(P(0, 0, h + s * H * 0.22), P(0, 0, h + s * H * 0.93), q * 0.78 * cs, q * 0.07 * cs, body, { g }));
    for (let i = 0; i < 6; i++) parts.push(facet(apex, P(i * 60 - 30, r, h), P(i * 60 + 30, r, h), cols[i], g));
    for (let i = 0; i < 6; i++) { const v = P(i * 60 + 30, r, h); parts.push(bone(v, apex, 1.5, 0.7, edge, { g })); parts.push(bone(v, P(i * 60 + 90, r, h), 1.5, 1.5, edge, { g })); }
  };
  // the lamp inside
  parts.push({ g: 'seed', c: P(0, 0, 0.5), r: [14.6, 9.5, 14.6], rot: level, col: CORE, k: 0.5 });
  // root spike (cup) and cap; facet tones run light at the face, deeper to the back
  pyramid('seed', 18, -3.2, -34, [ICE, MID, DEEP, DEEP, DEEP, MID], RIME, MID);
  pyramid('cap', 17.5, 4.8, 32, [RIME, ICE, MID, MID, MID, ICE], RIME, ICE);
  // sprout: two blades swept back from the crown
  const blade = (g, a, b, c, w, col, tip) => { parts.push(bone(a, b, w * 0.55, w, col, { g })); parts.push(bone(b, c, w, 0.3, tip, { g })); };
  const S = P(0, 0, 30);
  blade('sp1', S, add(S, [5, 8, 1]), add(S, [19, 17, 2]), 2.7, MID, ICE);
  blade('sp2', S, add(S, [7, 0, 1]), add(S, [19, -1, 3]), 2.3, HUSK, MID);
  // sepals: dark husk leaves opened under the lamp
  const sepal = (g, th, m) => {
    const o = m ? { g, m: 1 } : { g }, a = P(th, 8, -21), b = P(th, 18, -16), c = P(th, 26, -3), side = [-Math.sin(th * Math.PI / 180) * F[0], 0, Math.cos(th * Math.PI / 180)];
    const pl = (p, q, w) => { const X = sub(q, p); parts.push(Object.assign({ c: lerp(p, q, 0.5), r: [len(X) * 0.62, 1.7, w], rot: orient(X, crs(X, side)), col: HUSK, k: 0.4 }, o)); };
    pl(a, b, 6.5); pl(b, c, 6); parts.push(bone(lerp(b, c, 0.6), add(c, mul(sub(c, b), 0.28)), 2.4, 0.3, MID, o));
  };
  sepal('sep', 98, true); sepal('sepb', 180, false);
  // loose splinter under the root
  const D = P(0, 0, -41); parts.push(bone(D, add(D, [0, 4.5, 0]), 2.5, 0.3, ICE, { g: 'drop' }), bone(D, add(D, [0.6, -7.5, 0]), 2.5, 0.3, ICE, { g: 'drop' }));
  // the eye: warm slit across the face, brighter heart, narrow dark pupil
  const paint = (th, r, h, rr, col) => { const c = P(th, r, h); parts.push({ g: 'seed', paint: 1, c, r: rr, rot: level, col }); };
  paint(0, 13, 0.5, [7, 2.8, 13], LAMP); paint(0, 14, 0.5, [4, 1.8, 6.5], HOT); paint(0, 14.4, 0.5, [3, 4, 1.3], CORE);
  // the lamp showing faintly through the root, under the eye
  paint(0, 11, -12, [6, 9, 4.6], '#d8f1f6'); paint(0, 11, -12, [6, 6.8, 2.3], '#ffeec2');
  // motion
  const hinge = P(180, 14, 4), sw = (piv, ax, amp, ph, up, f) => ({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), up, f: f || 1 });
  const sepPiv = P(98, 9, -20), sepB = P(180, 9, -20);
  const anim = { seed: sw(C, 'y', 0.2, 0), cap: sw(hinge, 'z', -0.055, -1.2, 'seed'), sp1: sw(S, 'z', 0.16, -0.6, 'cap'), sp2: sw(S, 'z', 0.2, -1.3, 'cap'),
    sep: sw(sepPiv, 'x', 0.16, -0.5, 'seed'), sepb: sw(sepB, 'z', -0.16, -0.5, 'seed'), drop: sw(P(0, 0, -22), 'z', 0.24, -0.9) };
  // atk: tips back and drives the root spike forward, turning side-on; the sepals flare, then fold flat along the body; sprout and splinter whip after it
  const atk = { aim: { piv: C, ax: 'y', amp: -0.6 }, seed: { piv: C, ax: 'z', amp: -1.15, up: 'aim' }, cap: { piv: hinge, ax: 'z', amp: 0.05, up: 'seed' }, sp1: { piv: S, ax: 'z', amp: -0.5, d: 0.1, up: 'cap', rebound: 0.2 }, sp2: { piv: S, ax: 'z', amp: -0.55, d: 0.14, up: 'cap', rebound: 0.2 },
    sep: { piv: sepPiv, ax: 'x', amp: -0.12, wind: 2.5, d: 0.06, up: 'seed' }, sepb: { piv: sepB, ax: 'z', amp: -0.2, d: 0.06, up: 'seed' }, drop: { piv: P(0, 0, -22), ax: 'z', amp: -0.25, d: 0.07, up: 'seed' } };
  // cast: bows to the enemy, the cap lifts on its hinge and the lamp stares out; sepals fan wide
  const cast = { seed: { piv: C, ax: 'z', amp: 0.2 }, cap: { piv: hinge, ax: 'z', amp: -0.5, d: 0.05, up: 'seed', wind: 0 }, sp1: { piv: S, ax: 'z', amp: 0.5, d: 0.1, up: 'cap' }, sp2: { piv: S, ax: 'z', amp: -0.4, d: 0.12, up: 'cap' },
    sep: { piv: sepPiv, ax: 'x', amp: 0.5, d: 0.03, up: 'seed' }, sepb: { piv: sepB, ax: 'z', amp: -0.5, d: 0.03, up: 'seed' }, drop: { piv: P(0, 0, -22), ax: 'z', amp: -0.8, d: 0.08, up: 'seed' } };
  globalThis.MODEL = { pad: 4, anim, atk, cast, yaw: 0.95, pitch: 0.1, span: 66, cx: 2, cy: 60, parts };
})();
