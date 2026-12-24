// star_2a 星蝌 — a floating star-tadpole: a big round head-body, a long finned tail that ends in a crystal tip,
// two little wing-fin buds (the whale's pectoral wings to be), a crystal bud on the brow (the lance horn to be)
// and three gold stars on the back (the constellation to be). Palette of the constellation whale star_2c.
// Units: forward is -x, y up, z towards the viewer. m:1 = mirrored in z.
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
  // tail spine: gentle S-wave behind the body
  const TP = [[-4, 51, 0], [12, 53, 0], [26, 57, 0], [40, 58, 0], [53, 54, 0]];
  const TR = [9, 5.5, 3.8, 2.6, 1.4];
  const geo = [
    // big round head-body, slightly pointed snout, chin
    { c: [-20, 50, 0], r: [19, 16.5, 16], col: MAIN, k: 4 },
    { c: [-34, 47, 0], r: [8, 9, 10], col: MAIN, k: 6 },
  ];
  for (let i = 0; i < TP.length - 1; i++) geo.push(bone(TP[i], TP[i + 1], TR[i], TR[i + 1], MAIN, { g: ['tail0', 'tail', 'tail2', 'tail3'][i], k: i ? 2.5 : 6 }));
  // tail fin membrane above and below the tail
  const fins = [
    plate([31, 56, 0], nrm([1, 0.02, 0]), [0, 0, 1], 26, 0.9, 10, CRY, { g: 'tail', k: 0.8 }),
  ];
  // crystal tail tip: a small two-pronged crescent
  const up = nrm([0.55, 1, 0]), dn = nrm([0.9, -0.5, 0]);
  const tip = [];
  // wing-fin buds
  const FR = [-12, 45, 14], FX = nrm([0.82, -0.4, 0.4]), FN = [-0.3, 0.5, 0.8], FL = 8;
  const fin = plate(add(FR, mul(FX, FL - 1)), FX, FN, FL, 1.6, 4.2, MAIN, { g: 'fin', k: 1.6, m: 1 });
  const FZ = nrm(crs(FX, nrm(sub(FN, mul(FX, dot(FN, FX))))));
  // crystal brow bud
  const bud = bone([-26, 62, 0], [-33, 73, 0], 3.6, 0.5, CRY, { g: 'bud', k: 1.2 });
  const body = [...geo, ...fins, fin], hit = finder(geo), S = (x, y) => hit([x, y, 200], [0, 0, -1]);
  const V = nrm([-0.58, 0.14, 0.8]), see = (p) => hit(add(p, mul(V, 120)), mul(V, -1));
  // big round alert eye
  const E = S(-29, 53), eye = { c: [E[0], E[1], E[2] - 1.6], r: [5.4, 5.4, 4], col: '#ffffff', k: 0.6, m: 1 };
  const paints = [
    // pale belly from chin to tail root
    { paint: 1, c: [-18, 36, 0], r: [24, 9, 22], col: BELLY },
    Object.assign({}, fin, { paint: 1, r: [fin.r[0] + 0.5, fin.r[1] + 0.5, fin.r[2] + 0.5], col: MAIN }),
    { g: 'fin', paint: 1, a: add(FR, mul(FZ, 3.6)), b: add(add(FR, mul(FX, FL * 2 - 2)), mul(FZ, 0.6)), ra: 1.4, rb: 0.9, col: GOLD, m: 1 },
  ];
  // three gold stars on the back
  [[-18, 64, 3.6], [-6, 63, 2.8], [5, 60, 2.2]].forEach(([x, y, r]) => { const q = see([x, y, 6]); if (q) paints.push({ g: x > 0 ? 'tail0' : undefined, paint: 1, c: q, r: [r, r, r], col: GOLD }); });
  // small smile
  const M = [S(-41, 45.5), S(-37, 44.2), S(-32, 44.6)];
  for (let i = 0; i < 2; i++) paints.push({ paint: 1, a: M[i], b: M[i + 1], ra: 0.6, rb: 0.6, col: INK, m: 1 });
  // iris + round pupil + catchlight-free
  paints.push({ paint: 1, c: [E[0] - 1, E[1] - 0.2, E[2] + 1.8], r: [3.4, 3.8, 2.2], col: GOLD, m: 1 }, { paint: 1, c: [E[0] - 1.4, E[1] - 0.2, E[2] + 2.4], r: [2, 2.5, 1.6], col: INK, m: 1 });
  // idle animation: bias cancels the phase offset, so PHASE=0 is exactly the still pose
  const mo = (piv, ax, amp, ph, o) => Object.assign({ piv, ax, amp, ph: ph || 0, bias: -amp * Math.sin(ph || 0) }, o);
  // the tail swims sideways with its fin while the spine inside ripples up and down; the fin buds paddle (lift + row)
  const anim = {
    tail: mo([10, 53, 0], 'y', 0.36, 0.3), tail2: mo(TP[2], 'z', 0.08, -0.3, { up: 'tail' }), tail3: mo(TP[3], 'z', 0.15, -0.6, { up: 'tail2' }),
    fin: mo(FR, 'x', -0.35, 0, { up: 'finRow' }), finRow: mo(FR, 'z', 0.32), bud: mo([-26, 62, 0], 'z', 0.13, 0.5),
  };
  // one-shot clips: st = turn about a joint, shift = small translation (a turn about a very distant pivot)
  const st = (piv, ax, amp, o) => Object.assign({ piv, ax, amp }, o);
  const shift = (c, dx, dy, o) => { const l = Math.hypot(dx, dy), R = 600; return Object.assign({ piv: [c[0] - (dy / l) * R, c[1] + (dx / l) * R, 0], ax: 'z', amp: l / R }, o); };
  // atk: a tumbling headbutt — rocks back, then dives forward brow-bud first, tail flicking up behind ('body' = every otherwise untagged part)
  const atk = {
    dash: shift([-10, 50, 0], -14, -3), body: st([-14, 50, 0], 'z', 0.7, { up: 'dash' }), bud: st([-26, 62, 0], 'z', 0.25, { up: 'body', d: 0.1 }),
    tail0: st(TP[0], 'z', -0.05, { up: 'body', d: 0.04 }), tail: st(TP[1], 'z', -0.15, { up: 'tail0', d: 0.08 }), tail2: st(TP[2], 'z', 0.1, { up: 'tail', d: 0.13 }), tail3: st(TP[3], 'z', 0.15, { up: 'tail2', d: 0.19 }),
    fin: st(FR, 'z', 0.62, { up: 'body', d: 0.04 }),
  };
  // cast: tips back with the face to the sky, little fins flung forward, the tail fin raised behind like a glowing sail
  const cast = {
    body: st([-14, 50, 0], 'z', -0.52), bud: st([-26, 62, 0], 'z', 0.45, { up: 'body', d: 0.11 }),
    tail0: st(TP[0], 'z', 0.65, { up: 'body', d: 0.03 }), tail: st(TP[1], 'z', 0.5, { up: 'tail0', d: 0.08 }), tail2: st(TP[2], 'z', 0.08, { up: 'tail', d: 0.13 }), tail3: st(TP[3], 'z', 0.1, { up: 'tail2', d: 0.18 }),
    fin: st(FR, 'z', -0.8, { up: 'body', d: 0.05 }),
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 88, cy: 52, cx: 10, anim, atk, cast, parts: [...body, ...tip, bud, eye, ...paints].map((p) => (p.g ? p : Object.assign({}, p, { g: 'body' }))) };
})();
