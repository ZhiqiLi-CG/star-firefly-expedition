// star_4a 星冠幼虫 — the young of star_4x: a plump star caterpillar (≈58 units) that rears its front half off the ground.
// The adult's marks in unfinished form: a gold crown of three stubby nubs with a cyan brow gem, the gold/cyan eye-spot on
// the flank, pale chest, gold bands and a gold tail tip. Forward is -x, y up (ground 0), z to the viewer; m:1 = mirrored in z.
(function () {
  // ---- vector kit, oriented plates, and an exact surface finder (same SDF as model3d/client.js) ----
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.sqrt(dot(a, a)), nrm = (a) => mul(a, 1 / len(a));
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp = (a, b, t) => add(a, mul(sub(b, a), t));
  // rotation [ax,ay,az] (R = Rz*Ry*Rx) whose local x is X and local y is N
  const orient = (X, N) => { X = nrm(X); N = nrm(sub(N, mul(X, dot(N, X)))); const Z = crs(X, N); return [Math.atan2(N[2], Z[2]), Math.asin(Math.max(-1, Math.min(1, -X[2]))), Math.atan2(X[1], X[0])]; };
  // flat plate: centre c, long axis X (radius l), face normal N (radius t), width w
  const plate = (c, X, N, l, t, w, col, o) => Object.assign({ c, r: [l, t, w], rot: orient(X, N), col, k: 1.5 }, o);
  const bone = (a, b, ra, rb, col, o) => Object.assign({ a, b, ra, rb, col, k: 1.2 }, o);
  const rotM = ([ax, ay, az]) => { const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az); return [[cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx], [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx], [-sy, cy * sx, cy * cx]]; };
  const sdE = (p, r) => { const k0 = Math.hypot(p[0] / r[0], p[1] / r[1], p[2] / r[2]), k1 = Math.hypot(p[0] / (r[0] * r[0]), p[1] / (r[1] * r[1]), p[2] / (r[2] * r[2])); return (k0 * (k0 - 1)) / Math.max(k1, 1e-5); };
  const sdC = (p, a, b, r1, r2) => { const ba = sub(b, a), l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, pa = sub(p, a), y = dot(pa, ba), z = y - l2, q = sub(mul(pa, l2), mul(ba, y)), x2 = dot(q, q), y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2; if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2; if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1; return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1; };
  // finder(parts) → hit(origin, dir): first surface point of the blended geometry along the ray
  const finder = (parts) => {
    const geo = [];
    for (const p of parts) { if (p.paint) continue; geo.push(p); if (p.m) geo.push(p.a ? { ...p, a: [p.a[0], p.a[1], -p.a[2]], b: [p.b[0], p.b[1], -p.b[2]] } : { ...p, c: [p.c[0], p.c[1], -p.c[2]], rot: p.rot ? [-p.rot[0], -p.rot[1], p.rot[2]] : null }); }
    const G = geo.map((p) => (p.a ? { a: p.a, b: p.b, ra: p.ra, rb: p.rb, k: p.k == null ? 3 : p.k } : { c: p.c, r: p.r, R: rotM(p.rot || [0, 0, 0]), k: p.k == null ? 3 : p.k }));
    const sd = (P) => {
      let d = 1e5;
      for (const g of G) {
        let d2;
        if (g.a) d2 = sdC(P, g.a, g.b, g.ra, g.rb);
        else { const q = sub(P, g.c), R = g.R; d2 = sdE([R[0][0] * q[0] + R[1][0] * q[1] + R[2][0] * q[2], R[0][1] * q[0] + R[1][1] * q[1] + R[2][1] * q[2], R[0][2] * q[0] + R[1][2] * q[1] + R[2][2] * q[2]], g.r); }
        const k = Math.max(g.k, 1e-3), h = Math.min(1, Math.max(0, 0.5 + (0.5 * (d - d2)) / k)); d = d * (1 - h) + d2 * h - k * h * (1 - h);
      }
      return d;
    };
    return (o, dir) => { dir = nrm(dir); let t = 0; for (let i = 0; i < 400; i++) { const P = add(o, mul(dir, t)), d = sd(P); if (d < 0.01) return P; t += Math.max(d * 0.8, 0.02); if (t > 500) break; } return null; };
  };
  const MAIN = '#4a3bb8', DARK = '#241a6e', PALE = '#ece6ff', GOLD = '#ffcf4a', CYAN = '#7ff0ff', INK = '#10183a', WHITE = '#ffffff';
  const sw = (piv, ax, amp, ph, up) => ({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), up });
  const H = [-13, 39, 0];                                    // head centre
  const P = { neck: [-3, 14, 0], head: [-9, 30, 0], ant: [-12.5, 46.5, 8.5], tail: [13, 9, 0], tail2: [24, 9, 0], arm: [-13, 23, 7], bud: [0, 25.5, 8] };
  const AX = [0.12, 0.8, 0.72], AN = [-0.7, 0, 0.6];
  const WB = [6.5, 31, 11], WX = [0.72, 0.62, 0.3], WN = [-0.45, 0.05, 0.9];
  const geo = [
    // resting rear half: fat segments shrinking to the tail
    { c: [2, 11, 0], r: [11, 11, 11.5], col: MAIN, k: 2 },
    { g: 'tail', c: [14, 9.6, 0], r: [9.5, 9.6, 10.3], col: MAIN, k: 1.6 },
    { g: 'tail2', c: [25, 8.2, 0], r: [7.8, 8, 8.4], col: MAIN, k: 1.4 },
    bone([30, 9.5, 0], [38, 18, 0], 4.6, 1.2, GOLD, { g: 'tail2', k: 1.2 }),
    // reared front half
    { g: 'neck', c: [-5, 20, 0], r: [10.4, 9.4, 10.6], col: MAIN, k: 2 },
    { g: 'neck', c: [-8.5, 28, 0], r: [9.2, 7.8, 9.4], col: MAIN, k: 2 },
    { g: 'head', c: H, r: [13.4, 12.4, 13.4], col: MAIN, k: 1.2 },
    // stub prolegs on the ground, small folded forelegs
    bone([1, 5, 8], [0, 2.4, 10], 3.6, 2.4, DARK, { m: 1, k: 1 }),
    bone([13, 5, 7], [12.5, 2.3, 9], 3.3, 2.2, DARK, { m: 1, k: 1 }),
    bone([-12, 24, 6.5], [-19, 21.5, 8], 2.6, 1.5, DARK, { g: 'arm', m: 1, k: 1 }),
    // crown: gold band with three stubby nubs, cyan brow gem
    { g: 'head', c: [-14, 50.4, 0], r: [6.6, 2.6, 6.6], rot: [0, 0, 0.1], col: GOLD, k: 0.8 },
    bone([-16, 51, 0], [-17.5, 58, 0], 2.9, 1, GOLD, { g: 'head', k: 0.8 }),
    bone([-13, 51, 4.6], [-12.4, 56, 6.4], 2.6, 0.9, GOLD, { g: 'head', k: 0.8, m: 1 }),
    // short feather-shaped antennae
    plate([-11.5, 52, 13.5], AX, AN, 8, 1.4, 2.7, DARK, { g: 'ant', k: 0.8, m: 1 }),
    // tiny unopened wing buds behind the neck
    plate(WB, WX, WN, 10, 1.7, 5.4, DARK, { g: 'bud', k: 0.8, m: 1 }),
  ];
  const hit = finder(geo);
  const UP = [0, 1, 0];
  // decal / plate on the surface seen from centre c along dir
  const on = (c, dir, X, l, w, col, o, t) => { const d = nrm(dir), E = hit(add(c, mul(d, 60)), mul(d, -1)); return plate(E, X, d, l, t || 2.2, w, col, Object.assign({ paint: 1, m: 1 }, o)); };
  const eD = [-0.87, 0.0, 0.5], eye = on(H, eD, UP, 5.4, 4.4, WHITE, { g: 'head', paint: undefined, k: 0.5 }, 1.7);
  const eN = nrm(eD), eS = crs(UP, eN);                      // eS: sideways on the face
  const at = (s, h, n) => add(eye.c, add(mul(eS, s), add([0, h, 0], mul(eN, n))));
  const S = Math.sign(eS[0]) || 1;                           // +S side = away from the nose
  const brow = bone(at(-3.8 * S, 3.7, 0), at(4.6 * S, 5.8, -1), 1, 1.5, DARK, { g: 'head', k: 0.4, m: 1 });
  const star = (c, dir, s, col, g) => [on(c, dir, UP, s, s * 0.34, col, { g }), on(c, dir, crs(UP, nrm(dir)), s, s * 0.34, col, { g })];
  const paints = [
    plate(WB, WX, WN, 7.6, 2.8, 3.5, MAIN, { g: 'bud', paint: 1, m: 1 }),
    plate(add(WB, mul(nrm(WX), 9.5)), WX, WN, 4.2, 3, 6, GOLD, { g: 'bud', paint: 1, m: 1 }),
    plate(add([-11.5, 52, 13.5], mul(nrm(AX), 6.4)), AX, AN, 3.4, 3, 4, CYAN, { g: 'ant', paint: 1, m: 1 }),
    { g: 'neck', paint: 1, c: [-16, 23.5, 0], r: [6.5, 9, 7.4], col: PALE },
    // dark back stripe
    { g: 'tail', paint: 1, c: [14, 19.5, 0], r: [8, 3.6, 5], col: DARK },
    { g: 'tail2', paint: 1, c: [25, 16.5, 0], r: [6, 3, 4], col: DARK },
    // eye-spot of the adult on the flank, star speckles
    on([2, 11, 0], [0, 0.15, 1], UP, 5, 5, GOLD), on([2, 11, 0], [0, 0.15, 1], UP, 2.4, 2.4, CYAN, {}, 2.6),
    ...star([14, 9.6, 0], [0.05, 0.35, 1], 4, PALE, 'tail'),
    ...star([25, 8.2, 0], [0.1, 0.35, 1], 3, PALE, 'tail2'),
    ...star([-6, 24, 0], [0.35, 0.05, 1], 3.6, PALE, 'neck'),
    ...star(H, [0.35, 0.35, 1], 3.6, PALE, 'head'),
    on([-14, 49.6, 0], [-1, 0, 0], UP, 3.4, 2.6, CYAN, { g: 'head', m: 0 }),
    Object.assign({}, eye, { paint: 1, r: [5.7, 2.1, 4.7] }),
    plate(at(-0.8 * S, -0.2, 1), UP, eN, 4.2, 2.6, 3, CYAN, { g: 'head', paint: 1, m: 1 }),
    plate(at(-1 * S, -0.2, 1.2), UP, eN, 3, 2.8, 1.6, INK, { g: 'head', paint: 1, m: 1 }),
    plate(at(-0.2 * S, 1.6, 1.4), UP, eN, 1.1, 2.8, 1, WHITE, { g: 'head', paint: 1, m: 1 }),
    Object.assign({}, brow, { paint: 1, ra: 1.5, rb: 1.9 }),
    // smirk
    bone([-24.4, 32.4, 0], [-23.2, 33.4, 6], 0.9, 0.8, INK, { g: 'head', paint: 1, m: 1 }),
  ];
  const anim = {
    bud: sw(P.bud, 'x', 0.22, -0.8, 'neck'),
    neck: sw(P.neck, 'z', 0.05, 0), head: sw(P.head, 'z', 0.08, -0.5, 'neck'), ant: { ...sw(P.ant, 'z', 0.2, -1, 'head') },
    arm: { piv: P.arm, ax: 'z', amp: 0.2, alt: 1, up: 'neck' }, tail: sw(P.tail, 'y', 0.12, 0), tail2: sw(P.tail2, 'y', 0.26, -0.6, 'tail'),
  };
  // atk: rears back, then drives the crown nubs into the enemy; the tail kicks up behind
  const atk = {
    bud: { piv: P.bud, ax: 'x', amp: -0.35, up: 'neck', d: 0.1 },
    neck: { piv: P.neck, ax: 'z', amp: 0.45 }, head: { piv: P.head, ax: 'z', amp: 0.3, d: 0.05, up: 'neck' }, ant: { piv: P.ant, ax: 'z', amp: -0.4, d: 0.14, up: 'head' },
    arm: { piv: P.arm, ax: 'z', amp: 0.5, up: 'neck', d: 0.06 }, tail: { piv: P.tail, ax: 'z', amp: 0.12, d: 0.07 }, tail2: { piv: P.tail2, ax: 'z', amp: 0.4, d: 0.17, up: 'tail' },
  };
  // cast: stands tall with the head thrown up, forelegs spread, antennae and tail tip raised
  const cast = {
    bud: { piv: P.bud, ax: 'x', amp: 0.35, up: 'neck', d: 0.09 },
    neck: { piv: P.neck, ax: 'z', amp: -0.27 }, head: { piv: P.head, ax: 'z', amp: -0.3, d: 0.05, up: 'neck' }, ant: { piv: P.ant, ax: 'z', amp: 0.5, d: 0.14, up: 'head' },
    arm: { piv: P.arm, ax: 'z', amp: -0.8, up: 'neck', d: 0.06 }, tail: { piv: P.tail, ax: 'z', amp: 0.12, d: 0.06 }, tail2: { piv: P.tail2, ax: 'z', amp: 0.5, d: 0.16, up: 'tail' },
  };
  globalThis.MODEL = { anim, atk, cast, yaw: 0.8, pitch: 0.14, span: 80, cy: 66, cx: 2, parts: [...geo, eye, brow, ...paints] };
})();
