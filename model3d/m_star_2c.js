// star_2c 寰宇鲸 — a great sky-whale (final stage of the cloud-whale line). Three signatures: a crystal lance horn
// (with a matching crystal dorsal blade), a gold constellation along the flank (the 2b back spots grown into a star
// chart), and long wing-like pectoral fins with gold leading edges + a tall crescent tail with crystal tips.
// Pale throat and belly. It floats: the fin tips hang above the ground.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  // ---- vector kit, oriented plates, and an exact surface finder (same SDF as model3d/client.js) ----
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.sqrt(dot(a, a)), nrm = (a) => mul(a, 1 / len(a));
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp = (a, b, t) => add(a, mul(sub(b, a), t));
  // rotation [ax,ay,az] (R = Rz*Ry*Rx) whose local x is X and local y is N
  const orient = (X, N) => { X = nrm(X); N = nrm(sub(N, mul(X, dot(N, X)))); const Z = crs(X, N); return [Math.atan2(N[2], Z[2]), Math.asin(Math.max(-1, Math.min(1, -X[2]))), Math.atan2(X[1], X[0])]; };
  // flat plate: centre c, long axis X (radius l), face normal N (radius t), width w
  const plate = (c, X, N, l, t, w, col, o) => Object.assign({ c, r: [l, t, w], rot: orient(X, N), col, k: 1.5 }, o);
  // membrane plate spanning the triangle root A, free corners B, C
  const web = (A, B, C, col, o, f) => { f = f || {}; const M = lerp(B, C, 0.5), X = sub(M, A), N = crs(sub(B, A), sub(C, A)); return plate(lerp(A, M, f.c || 0.5), X, N, len(X) * (f.l || 0.52), f.t || 1.3, len(sub(B, C)) * (f.w || 0.42), col, o); };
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
  const MAIN = '#3438a6', DARK = '#23266e', BELLY = '#cdd3ff', GOLD = '#ffd24a', CRY = '#aee8ff', INK = '#10183a';
  const TT = [84, 70, 0];
  const FR = [-22, 40, 13], FX = nrm([0.62, -0.55, 0.56]), FN = [-0.4, 0.45, 0.8], FL = 25;
  const fin = plate(add(FR, mul(FX, FL - 1)), FX, FN, FL, 2.2, 7.5, MAIN, { g: 'finN', k: 2.5 });
  const FZ = nrm(crs(FX, nrm(sub(FN, mul(FX, dot(FN, FX))))));
  // the far fin sweeps back along the belly, so only its tip shows below the body
  const FR2 = [-22, 40, -13], FX2 = nrm([0.8, -0.5, -0.3]), FN2 = [-0.3, 0.45, -0.85];
  const fin2 = plate(add(FR2, mul(FX2, 21)), FX2, FN2, 22, 2.2, 6.5, MAIN, { g: 'finF', k: 2.5 });
  const FZ2 = nrm(crs(FX2, nrm(sub(FN2, mul(FX2, dot(FN2, FX2))))));
  const up = nrm([0.5, 1, 0]), dn = nrm([0.8, -0.6, 0]);
  const geo = [
    // body: torso, head, tapered rostrum, lower jaw (crisp seam = mouth line)
    { c: [2, 52, 0], r: [40, 20, 19.5], col: MAIN, k: 4 },
    { g: 'head', c: [-36, 52, 0], r: [28, 16.5, 16], col: MAIN, k: 10 },
    { g: 'head', c: [-62, 48, 0], r: [12, 9.5, 11], col: MAIN, k: 7 },
    { g: 'jaw', c: [-46, 40, 0], r: [29, 6.5, 12.5], rot: [0, 0, 0.04], col: MAIN, k: 2 },
    // tail stock and the tall crescent tail
    { g: 'tail', a: [30, 53, 0], b: [58, 59, 0], ra: 16.5, rb: 9.5, col: MAIN, k: 7 },
    { g: 'tail2', a: [58, 59, 0], b: [76, 66, 0], ra: 9.5, rb: 5.5, col: MAIN, k: 4 },
    { g: 'fluke', a: [76, 66, 0], b: TT, ra: 5.5, rb: 3.8, col: MAIN, k: 3 },
    plate(add(TT, mul(up, 15)), up, [0, 0, 1], 18, 2.6, 7, MAIN, { g: 'fluke', k: 2.5 }),
    plate(add(TT, mul(dn, 9.5)), dn, [0, 0, 1], 12.5, 2.4, 5.5, MAIN, { g: 'fluke', k: 2.5 }),
    // pectoral wing-fins
    fin, fin2,
    // crystal dorsal blade and crystal lance horn
    plate([10, 82, 0], [0.55, 0.84, 0], [0, 0, 1], 15, 2.2, 6, CRY, { g: 'dorsal', k: 1.6 }),
    bone([-54, 60, 0], [-84, 92, 0], 4.6, 0.4, CRY, { g: 'head', k: 1.2 }),
  ];
  const hit = finder(geo), S = (x, y) => hit([x, y, 200], [0, 0, -1]);
  const E = S(-45, 53.5), eye = { g: 'head', c: [E[0], E[1], E[2] - 1.4], r: [5, 3.8, 3.2], col: '#ffffff', k: 0.6, m: 1 };
  const brow = { g: 'head', a: [E[0] - 6, E[1] + 3.6, E[2] - 0.6], b: [E[0] + 6.5, E[1] + 5.6, E[2] - 1.2], ra: 1.4, rb: 2.2, col: DARK, k: 1.2, m: 1 };
  const paints = [
    // pale throat + belly band; the fin repainted over it; gold leading edge; crystal tail tips; blowhole
    { paint: 1, c: [-12, 32, 0], r: [68, 13.5, 40], col: BELLY },
    Object.assign({}, fin, { paint: 1, r: [fin.r[0] + 0.6, fin.r[1] + 0.6, fin.r[2] + 0.6], col: MAIN }),
    Object.assign({}, fin2, { paint: 1, r: [fin2.r[0] + 0.6, fin2.r[1] + 0.6, fin2.r[2] + 0.6], col: MAIN }),
    // gold leading edges: a band of the fin's own shape shifted to the front edge
    Object.assign({}, fin, { paint: 1, c: add(fin.c, mul(FZ, 6.2)), r: [FL * 0.96, 3.2, 2.6], col: GOLD }),
    Object.assign({}, fin2, { paint: 1, c: add(fin2.c, mul(FZ2, 5.3)), r: [22 * 0.96, 3.2, 2.4], col: GOLD }),
    { g: 'fluke', paint: 1, c: add(TT, mul(up, 31)), r: [6.5, 6.5, 5], col: CRY },
    { g: 'fluke', paint: 1, c: add(TT, mul(dn, 20)), r: [4.6, 4.6, 5], col: CRY },
    { g: 'head', paint: 1, c: [-30, 68.6, 2.6], r: [2.6, 3, 1.2], col: INK, m: 1 },
  ];
  // the constellation along the flank
  const ST = [[-22, 61], [-7, 66], [8, 61], [23, 65], [38, 59]].map(([x, y]) => S(x, y));
  ST.forEach((p, i) => paints.push({ paint: 1, c: p, r: [i % 2 ? 2.4 : 3.2, i % 2 ? 2.4 : 3.2, 3], col: GOLD, m: 1 }));
  for (let i = 0; i < ST.length - 1; i++) { const m = S((ST[i][0] + ST[i + 1][0]) / 2, (ST[i][1] + ST[i + 1][1]) / 2); paints.push({ paint: 1, a: ST[i], b: m, ra: 0.95, rb: 0.95, col: GOLD, m: 1 }, { paint: 1, a: m, b: ST[i + 1], ra: 0.95, rb: 0.95, col: GOLD, m: 1 }); }
  // iris + slit pupil on the outer face of the eyeball
  paints.push({ g: 'head', paint: 1, c: [E[0] - 1, E[1] - 0.2, E[2] + 1.6], r: [2.8, 3.1, 2], col: GOLD, m: 1 }, { g: 'head', paint: 1, c: [E[0] - 1.4, E[1] - 0.2, E[2] + 2.2], r: [0.9, 2.8, 1.6], col: INK, m: 1 });
  // level the long body for the 3/4 camera (it tilts up towards the tail otherwise)
  const lv = (v) => [v[0], v[1] - 0.06 * v[0], v[2]];
  const level = (p) => { const q = Object.assign({}, p); if (q.c) q.c = lv(q.c); if (q.a) { q.a = lv(q.a); q.b = lv(q.b); } return q; };
  // idle animation: bias cancels the phase offset, so PHASE=0 is exactly the still pose
  const mo = (piv, ax, amp, ph, o) => Object.assign({ piv, ax, amp, ph: ph || 0, bias: -amp * Math.sin(ph || 0) }, o);
  // slow majestic swimming: a wave runs down the tail to the flukes, the long wing-fins beat, the head and lance rise against the tail
  const anim = {
    head: mo(lv([-22, 54, 0]), 'z', 0.05), jaw: mo(lv([-24, 42, 0]), 'z', 0, 0, { up: 'head' }), dorsal: mo(lv([3, 71, 0]), 'z', 0.08, -0.4),
    finN: mo(lv(FR), 'x', -0.32, -0.4), finF: mo(lv(FR2), 'x', 0.32, -0.4),
    tail: mo(lv([38, 55, 0]), 'z', 0.08, 0.5), tail2: mo(lv([58, 59, 0]), 'z', 0.15, 0, { up: 'tail' }), fluke: mo(lv([76, 66, 0]), 'z', 0.24, -0.5, { up: 'tail2' }),
  };
  // one-shot clips: st = turn about a joint, shift = small translation (a turn about a very distant pivot)
  const st = (piv, ax, amp, o) => Object.assign({ piv, ax, amp }, o);
  const shift = (c, dx, dy, o) => { const l = Math.hypot(dx, dy), R = 600; return Object.assign({ piv: [c[0] - (dy / l) * R, c[1] + (dx / l) * R, 0], ax: 'z', amp: l / R }, o); };
  // atk: a breaching lance charge — the whale heaves up, then crashes forward with the horn levelled, jaws open, dorsal blade tipped forward, flukes kicking high
  const atk = {
    dash: shift([0, 52, 0], 4, -5), body: st([6, 52, 0], 'z', 0.32, { up: 'dash' }), head: st(lv([-22, 54, 0]), 'z', 0.24, { up: 'body', d: 0.04 }), jaw: st(lv([-24, 42, 0]), 'z', 0.22, { up: 'head', d: 0.06 }),
    dorsal: st(lv([3, 71, 0]), 'z', 0.4, { up: 'body', d: 0.11 }), finN: st(lv(FR), 'z', 0.5, { up: 'body', d: 0.03 }), finF: st(lv(FR2), 'z', 0.3, { up: 'body', d: 0.09 }),
    tail: st(lv([38, 55, 0]), 'z', 0.08, { up: 'body', d: 0.06 }), tail2: st(lv([58, 59, 0]), 'z', 0.15, { up: 'tail', d: 0.12 }), fluke: st(lv([76, 66, 0]), 'z', 0.4, { up: 'tail2', d: 0.19 }),
  };
  // cast: the whole whale rises and calls, jaws gaping, great fins spread like wings, horn to the sky, tail arched up
  const cast = {
    body: st([6, 52, 0], 'z', -0.3), head: st(lv([-22, 54, 0]), 'z', -0.14, { up: 'body', d: 0.06 }), jaw: st(lv([-24, 42, 0]), 'z', 0.4, { up: 'head', d: 0.08 }),
    dorsal: st(lv([3, 71, 0]), 'z', -0.3, { up: 'body', d: 0.13 }), finN: st(lv(FR), 'z', -0.55, { up: 'body', d: 0.04 }), finF: st(lv(FR2), 'z', -1.25, { up: 'body', d: 0.1 }),
    tail: st(lv([38, 55, 0]), 'z', 0.22, { up: 'body', d: 0.06 }), tail2: st(lv([58, 59, 0]), 'z', 0.35, { up: 'tail', d: 0.11 }), fluke: st(lv([76, 66, 0]), 'z', 0.45, { up: 'tail2', d: 0.18 }),
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 88, cy: 52, cx: 10, anim, atk, cast, parts: [...geo, eye, brow, ...paints].map(level).map((p) => (p.g ? p : Object.assign({}, p, { g: 'body' }))) };
})();
