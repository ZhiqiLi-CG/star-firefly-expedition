// brawl_2b 刃尾鳞士 — 2a grown into a duellist: a lean bone-white fighter in a side-on fencing stance, its vermilion hoops now a
// fitted shell down the back, overlapping guard plates on both forearms, and a long tail whose rear scales have grown into ivory blades,
// the last one a sabre held up behind it. ≈ 90 units tall.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#e9dcc6', PLATE = '#d9503c', EDGE = '#a5323a', DARK = '#3b3148', BELLY = '#fff6e4', BLADE = '#fff6e4', GOLD = '#f2b441', INK = '#15142a', MOUTH = '#7c2338';
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  const sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nz = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  // flat lens from p0 to p1, half-width w, half-thickness th, facing n
  const panel = (p0, p1, w, th, n, col, e) => {
    const ex = nz(sub(p1, p0)); let ez = nz(n); ez = nz(add(ez, ex, -dot(ez, ex))); const ey = cross(ez, ex);
    return { c: mid(p0, p1), r: [Math.hypot(...sub(p1, p0)) / 2, w, th], rot: [Math.atan2(ey[2], ez[2]), Math.asin(-ex[2]), Math.atan2(ex[1], ex[0])], col, k: 0.4, ...e };
  };
  const P = [], put = (g, ...ps) => ps.forEach((p) => P.push(g ? { g, ...p } : p));

  // ---- trunk: narrow hips, slim waist, broad chest ----
  put(null, { c: [12, 36, 0], r: [10, 9.5, 9], col: MAIN, k: 4 });
  put('torso', { a: [10, 40, 0], b: [2, 53, 0], ra: 7.6, rb: 9, col: MAIN, k: 5 },
    { c: [-1, 58, 0], r: [10.5, 11, 11.5], rot: [0, 0, 0.45], col: MAIN, k: 5 },
    { a: [-4, 65, 0], b: [-10, 75, 0], ra: 6.4, rb: 5.6, col: MAIN, k: 4 });
  // banded shell over the back
  [[17, 40, 11, 0.15], [14, 49, 12.4, 0.35], [10, 58.5, 13, 0.6], [4.5, 67, 11.8, 0.85]].forEach(([x, y, r, t], i) =>
    put(i ? 'torso' : null, { c: [x, y, 0], r: [r * 0.88, 4.8, r], rot: [0, 0, t], col: i % 2 ? EDGE : PLATE, k: 0.4 }));

  // ---- head: low armoured wedge ----
  put('head', { c: [-13, 80, 0], r: [9.5, 7, 7.6], rot: [0, 0, 0.12], col: MAIN, k: 4 },
    { a: [-18, 79, 0], b: [-29, 75.5, 0], ra: 5, rb: 3, col: MAIN, k: 3 });
  put('jaw', { a: [-13, 74.5, 0], b: [-26.5, 72.2, 0], ra: 3.6, rb: 2, col: BELLY, k: 1.5 });
  put('head', { c: [-11, 85.4, 0], r: [12, 3.4, 7.4], rot: [0, 0, -0.1], col: PLATE, k: 0.6 },
    { a: [-3, 86, 0], b: [17, 92, 0], ra: 4.4, rb: 0.5, col: PLATE, k: 2 },
    { a: [-5, 83, 5], b: [9, 82.5, 9.5], ra: 3.2, rb: 0.4, col: EDGE, k: 0.6, m: 1 },
    { c: [-18.6, 80.6, 5.2], r: [3.5, 2.4, 2.2], rot: [0, 0, 0.2], col: GOLD, k: 0.6, m: 1 },
    { a: [-24, 81, 5], b: [-13, 84.4, 7], ra: 1.1, rb: 1.9, col: PLATE, k: 0.8, m: 1 });

  // ---- arms: far arm leads, near arm guards the chest; three overlapping plates on each forearm ----
  const arm = (n, s, S, E, H, out) => {
    const up = 'arm' + n, fo = 'fore' + n, d = nz(sub(H, E));
    put(up, { a: S, b: E, ra: 5, rb: 3.8, col: MAIN, k: 3 },
      { c: add(S, [1, 2.5, 3 * s], 1), r: [6.8, 5.6, 4.6], rot: [0.35 * s, 0, 0.3], col: PLATE, k: 0.5 });
    put(fo, { a: E, b: H, ra: 3.8, rb: 3.4, col: DARK, k: 0.8 }, { c: add(H, d, 2.5), r: [4.2, 4, 3.8], col: DARK, k: 1.5 });
    // three long pointed plates, rooted at the wrist and fanned out past the elbow
    const L = Math.hypot(...sub(H, E)), sv = nz(cross(d, out)), dn = sv[1] > 0 ? sv.map((v) => -v) : sv;
    [[1.02, -1.05, 5.2, -3], [0.98, -0.75, 5, 4], [0.9, -0.35, 4.6, 10]].forEach(([f, b, w, fan], i) => {
      const p0 = add(add(E, d, L * f), out, 3.2 - i * 0.5), p1 = add(add(add(E, d, L * b), out, 6.4 - i * 1.7), dn, fan);
      put(fo, panel(p0, p1, w, 1.9, out, i === 1 ? EDGE : PLATE));
    });
    const sd = nz(cross(d, out));
    [-1.7, 1.7].forEach((o) => { const q = add(add(H, d, 4.5), sd, o); put(fo, { a: q, b: add(add(q, d, 4.6), out, -2), ra: 1.5, rb: 0.3, col: BLADE, k: 0.4 }); });
  };
  arm('F', -1, [-4, 62, -11], [-15, 52, -16], [-27, 59, -14], nz([-0.35, -0.75, -0.55]));
  arm('N', 1, [-1, 62, 11], [1, 47, 18], [-14, 54, 20], nz([0.05, -0.35, 0.95]));

  // ---- legs: far leg forward, near leg back, both bent and digitigrade ----
  const leg = (s, hip, knee, hock, toe) => {
    const z = toe[2];
    put(null, { a: hip, b: knee, ra: 8.4, rb: 5, col: MAIN, k: 4 }, { a: knee, b: hock, ra: 4.8, rb: 3.4, col: DARK, k: 0.8 },
      { a: hock, b: [toe[0] + 3, 3, z], ra: 3.4, rb: 3.1, col: DARK, k: 1.8 }, { c: [toe[0], 2.6, z], r: [6.6, 2.6, 4.8], col: DARK, k: 1.2 },
      panel(add(hip, [-1, 5, 7 * s], 1), add(knee, [-1, -1, 5.4 * s], 1), 5.6, 1.9, [-0.3, 0.1, s], PLATE));
    [-2.6, 2.6].forEach((o) => put(null, { a: [toe[0] - 5, 2.4, z + o], b: [toe[0] - 10.5, 0.8, z + o * 1.3], ra: 1.7, rb: 0.3, col: BLADE, k: 0.4 }));
  };
  leg(-1, [8, 34, -7], [-7, 23, -11], [0, 11, -11], [-8, 0, -11]);
  leg(1, [14, 33, 7], [6, 20, 12], [20, 11, 13], [13, 0, 13]);

  // ---- blade tail: down, back and up again ----
  const T = [[19, 34, 0, 7.6], [33, 24, 0, 6.6], [48, 23, 0, 5.6], [60, 33, 0, 4.6], [64, 48, 0, 3.6], [61, 62, 0, 2.6]];
  const TG = ['t0', 't1', 't2', 't3', 't4'];
  T.slice(0, -1).forEach((p, i) => { const q = T[i + 1]; put(TG[i], { a: p.slice(0, 3), b: q.slice(0, 3), ra: p[3], rb: q[3], col: MAIN, k: 3 }); });
  const out = (i) => { const p = T[i], q = T[i + 1], d = nz([q[0] - p[0], q[1] - p[1], 0]); return { m: mid(p, q), d, n: [d[1], -d[0], 0], u: [-d[1], d[0], 0], r: (p[3] + q[3]) / 2 }; };
  // armour on the inner (upper) side
  [0, 1, 2, 3, 4].forEach((i) => { const o = out(i), L = Math.hypot(...sub(T[i + 1].slice(0, 3), T[i].slice(0, 3))), c0 = add(o.m, o.d, -L * 0.52), c1 = add(o.m, o.d, L * 0.24);
    put(TG[i], { a: c0, b: c1, ra: T[i][3] * 0.95, rb: T[i][3] * 1.22, col: i % 2 ? EDGE : PLATE, k: 0.4 }); });
  // blades on the outer edge, raked towards the tip, growing
  const anim = {}, BL = [[2, 17], [3, 21], [4, 23]];
  // a scimitar: broad root leaf, narrower leaf bent towards the tail tip, fine point
  const sabre = (g, root, dir, bend, L, w) => { const q = add(root, dir, L * 0.62), d2 = nz(add(dir, bend, 0.55)), d3 = nz(add(dir, bend, 1.1));
    put(g, panel(add(root, dir, -3), add(q, dir, L * 0.16), w, 1.7, [0, 0, 1], BLADE), { ...panel(add(q, dir, -L * 0.26), add(q, d2, L * 0.4), w * 0.78, 1.5, [0, 0, 1], BLADE), k: 1.2 },
      { a: add(q, d2, L * 0.2), b: add(add(q, d2, L * 0.36), d3, L * 0.26), ra: w * 0.42, rb: 0.25, col: BLADE, k: 1.6 }); };
  BL.forEach(([i, L]) => { const o = out(i), g = 'b' + i, root = add(o.m, o.n, o.r * 0.6), dir = nz(add(o.n, o.d, 0.35));
    sabre(g, root, dir, o.d, L, L * 0.21);
    anim[g] = { piv: root, ax: 'z', amp: 0.09, ph: -i, f: 2, up: TG[i] }; });
  // the end sabre, curving forward over the back
  sabre('sab', [61, 62, 0], nz([-0.12, 1, 0]), [-1, 0.2, 0], 36, 5.6);
  put('sab', { c: [61, 62, 0], r: [5, 2.6, 4.8], rot: [0, 0, 0.2], col: GOLD, k: 0.4 });

  // ---- paint ----
  put('torso', { paint: 1, c: [-6.5, 49.5, 0], r: [6.5, 14.5, 7.4], rot: [0, 0, 0.5], col: BELLY });
  put('torso', { c: [-12.5, 66.5, 0], r: [2.4, 3.4, 3.4], rot: [0, 0, 0.4], col: GOLD, k: 0.4 }, { c: [-9.6, 66, 5.6], r: [2.4, 2.9, 2.6], rot: [0, 0.6, 0.4], col: GOLD, k: 0.4, m: 1 });
  put('head', { paint: 1, c: [-15, 79.6, 7.6], r: [5.4, 1.6, 3], rot: [0, 0, 0.2], col: INK, m: 1 }, { paint: 1, c: [-18.8, 80.5, 7], r: [3, 1.9, 2.6], rot: [0, 0, 0.2], col: GOLD, m: 1 }, { paint: 1, c: [-20, 74.6, 0], r: [7, 1, 2.6], col: MOUTH }, { paint: 1, c: [-20.1, 80.4, 7.6], r: [0.8, 1.9, 1.3], col: INK, m: 1 },
    { paint: 1, c: [-31, 76.8, 1.8], r: [1.2, 0.8, 0.9], col: INK, m: 1 });

  // ---- idle: guard bobs, tail coils and uncoils like a drawn sword ----
  const J = { torso: [11, 38, 0], head: [-9, 73, 0], jaw: [-12, 75.5, 0], armN: [-1, 62, 11], foreN: [1, 47, 18], armF: [-4, 62, -11], foreF: [-15, 52, -16],
    t0: [13, 35, 0], t1: T[1].slice(0, 3), t2: T[2].slice(0, 3), t3: T[3].slice(0, 3), t4: T[4].slice(0, 3), sab: [61, 61, 0] };
  const UP = { head: 'torso', jaw: 'head', armN: 'torso', foreN: 'armN', armF: 'torso', foreF: 'armF', t1: 't0', t2: 't1', t3: 't2', t4: 't3', sab: 't4' };
  const i = (g, ax, amp, ph) => { anim[g] = { piv: J[g], ax, amp, ph: ph || 0, f: 1, bias: -amp * Math.sin(ph || 0), up: UP[g] }; };
  i('torso', 'z', 0.035); i('head', 'z', -0.06, -0.4); i('jaw', 'z', 0); i('armN', 'z', 0.06, 0.5); i('foreN', 'z', 0.12, 0); i('armF', 'z', 0.08, -0.6); i('foreF', 'z', -0.13, -0.9);
  i('t0', 'y', 0); i('t1', 'z', 0.07, 0.4); i('t2', 'z', 0.09, -0.2); i('t3', 'z', 0.09, -0.8); i('t4', 'z', 0.1, -1.4); i('sab', 'z', 0.1, -2);
  const clip = (o) => { const c = {}; for (const g in o) { const [ax, amp, d, e] = o[g]; c[g] = { piv: J[g] || anim[g].piv, ax, amp, d, up: UP[g] || (anim[g] && anim[g].up), ...e }; } return c; };
  // atk: spinning tail slash. The upper body whips round, the tail uncurls and swings past the near side to cut across the front
  const W = { wind: 0.12, rebound: 0.05 };
  const atk = clip({ torso: ['y', -0.55, 0], head: ['y', 0.5, 0.02], jaw: ['z', 0.3, 0.06, { wind: 0 }], armN: ['x', -0.9, 0], foreN: ['z', -0.7, 0.03], armF: ['z', -0.2, 0.02], foreF: ['z', 0.45, 0.05],
    t0: ['y', -2.75, 0, W], t1: ['z', 0.22, 0], t2: ['z', -0.42, 0.02], t3: ['z', -0.5, 0.04], t4: ['z', -0.5, 0.06], sab: ['z', -0.35, 0.08], b2: ['z', 0.3, 0.05], b3: ['z', 0.3, 0.07], b4: ['z', 0.3, 0.09] });
  // cast: draws up tall, guards thrown wide, the tail rises and every blade bristles
  const cast = clip({ torso: ['z', -0.3, 0], head: ['z', -0.1, 0.05], jaw: ['z', 0.4, 0.08, { wind: 0 }], armN: ['x', -0.85, 0.03], foreN: ['z', -0.8, 0.07], armF: ['x', 0.7, 0.03], foreF: ['z', 0.3, 0.08],
    t0: ['y', 0, 0], t1: ['z', 0.6, 0], t2: ['z', 0.05, 0.04], t3: ['z', -0.4, 0.08], t4: ['z', -0.45, 0.12], sab: ['z', 0.05, 0.16], b2: ['z', -0.45, 0.1], b3: ['z', -0.3, 0.14], b4: ['z', -0.15, 0.18] });
  // the trunk turns as a whole about y in the spin, so its mirrored parts are written out (m:1 copies would turn the other way)
  P.filter((p) => p.m).forEach((p) => { delete p.m; const q = JSON.parse(JSON.stringify(p));
    if (q.c) q.c[2] *= -1; else { q.a[2] *= -1; q.b[2] *= -1; }
    if (q.rot) q.rot = [-q.rot[0], -q.rot[1], q.rot[2]];
    P.splice(P.indexOf(p) + 1, 0, q); });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 60, cx: 9, anim, atk, cast, parts: P };
})();
