// star_1a 星尘仔 — a night-sky gecko: its plum skin is a patch of night sky and the gold spots down its back are stars.
// Young and nimble: big broad head with round alert eyes, legs sprawled low, toes ending in little gold star pads,
// a bud of three crystal spikes behind the skull (it grows into the frill of 1b and the crown of 1c), a curled tail.
// Signature of the line: plum night skin, gold star spots along the spine, pale-gold crystal crest, gold toe pads.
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
  const MAIN = '#8a2f8c', DARK = '#561d66', BELLY = '#ffe6f4', GOLD = '#ffd24a', CRY = '#ffeeb0', INK = '#10183a';
  const geo = [
    // low body, shoulders, short neck, big broad head with a rounded snout
    { c: [4, 13, 0], r: [17, 7.5, 9.5], rot: [0, 0, -0.1], col: MAIN, k: 4 },
    { c: [-11, 19, 0], r: [9, 8.6, 9], col: MAIN, k: 6 },
    bone([-14, 22, 0], [-21, 30, 0], 6.5, 6, MAIN, { k: 5 }),
    { c: [-27, 33, 0], r: [11, 8, 9.5], rot: [0, 0, 0.16], col: MAIN, k: 5 },
    { c: [-36, 31, 0], r: [7.5, 5.6, 7.4], rot: [0, 0, 0.14], col: MAIN, k: 4 },
    // crest bud: three short crystal spikes along the back of the skull
    bone([-25, 40, 0], [-18, 47.5, 0], 2.4, 0.3, CRY),
    bone([-20, 38.5, 0], [-12, 44, 0], 2.2, 0.3, CRY),
    bone([-15, 35.5, 0], [-7, 39, 0], 1.9, 0.3, CRY),
    // front legs sprawled out: upper arm, forearm, three toes
    bone([-11, 17, 7], [-14, 10, 14.5], 3.8, 3, MAIN, { k: 3, m: 1 }),
    bone([-14, 10, 14.5], [-16, 2.6, 16], 3, 2.5, MAIN, { k: 2, m: 1 }),
    bone([-16, 2, 16], [-23, 1.6, 13.5], 1.4, 1.2, MAIN, { k: 1.2, m: 1 }),
    bone([-16, 2, 16], [-23, 1.6, 18.5], 1.4, 1.2, MAIN, { k: 1.2, m: 1 }),
    bone([-16, 2, 16], [-18.5, 1.6, 22], 1.4, 1.2, MAIN, { k: 1.2, m: 1 }),
    // hind legs
    bone([13, 12, 7], [18, 11, 15], 4.4, 3.2, MAIN, { k: 3, m: 1 }),
    bone([18, 11, 15], [14, 2.8, 17], 3, 2.5, MAIN, { k: 2, m: 1 }),
    bone([14, 2, 17], [7, 1.6, 15], 1.4, 1.2, MAIN, { k: 1.2, m: 1 }),
    bone([14, 2, 17], [8, 1.6, 20.5], 1.4, 1.2, MAIN, { k: 1.2, m: 1 }),
    bone([14, 2, 17], [13, 1.6, 23.5], 1.4, 1.2, MAIN, { k: 1.2, m: 1 }),
    // tail curling up at the tip
    bone([19, 12, 0], [32, 9, 0], 6, 4.6, MAIN, { k: 5 }),
    bone([32, 9, 0], [42, 10, 0], 4.6, 3.6, MAIN, { k: 3 }),
    bone([42, 10, 0], [48, 16, 0], 3.6, 3, MAIN, { k: 2.5 }),
    bone([48, 16, 0], [48, 23, 0], 3, 2.4, MAIN, { k: 2 }),
    bone([48, 23, 0], [43, 25.5, 0], 2.4, 1.4, MAIN, { k: 2 }),
  ];
  // toe pads: little gold stars
  const pads = [[-23, 1.6, 13.5], [-23, 1.6, 18.5], [-18.5, 1.6, 22], [7, 1.6, 15], [8, 1.6, 20.5], [13, 1.6, 23.5]].map((p) => ({ c: p, r: [2, 1.5, 2], col: GOLD, k: 0.8, m: 1 }));
  const all = [...geo, ...pads], hit = finder(all), S = (x, y) => hit([x, y, 200], [0, 0, -1]), T = (x, z) => hit([x, 200, z], [0, -1, 0]);
  // round alert eyes on the sides of the broad head
  const E = S(-31.5, 34.6), eye = { c: [E[0], E[1], E[2] - 2], r: [4.6, 4.3, 3.4], col: '#ffffff', k: 0.6, m: 1 };
  const paints = [
    { paint: 1, c: [-2, 5.5, 0], r: [24, 3.6, 8], col: BELLY },
    { paint: 1, c: [-31, 26.5, 0], r: [12, 3.8, 8.4], rot: [0, 0, 0.14], col: BELLY },
    { paint: 1, c: [-13, 13, 0], r: [8, 4.4, 7], col: BELLY },
  ];
  // wide gecko smile + nostrils
  const M = [S(-42.5, 29.6), S(-36, 28.4), S(-28, 28.8), S(-22, 30.4)];
  for (let i = 0; i < 3; i++) paints.push({ paint: 1, a: M[i], b: M[i + 1], ra: 0.6, rb: 0.6, col: INK, m: 1 });
  paints.push({ paint: 1, c: S(-42.2, 33.2), r: [0.9, 0.7, 1], col: INK, m: 1 });
  // gold star spots down the spine and on the tail
  [[12, 3, 2.8], [1, 3.5, 2.4], [-10, 3, 2.6], [31, 2, 2.2], [-22, 2, 1.8]].forEach(([x, z, r]) => paints.push({ paint: 1, c: T(x, z), r: [r, r, r], col: GOLD }));
  // far eye seen past the snout: iris on its forward face
  paints.push({ paint: 1, c: [E[0] - 3.6, E[1], -E[2] + 1.6], r: [2.2, 3.4, 2.6], col: GOLD }, { paint: 1, c: [E[0] - 4.4, E[1], -E[2] + 1.6], r: [1, 2.8, 2.2], col: INK });
  // iris + slit pupil
  paints.push({ paint: 1, c: [E[0] - 0.8, E[1], E[2] + 1.8], r: [3.4, 3.6, 2], col: GOLD, m: 1 }, { paint: 1, c: [E[0] - 1.1, E[1], E[2] + 2.4], r: [1, 3, 1.6], col: INK, m: 1 });
  // grow the whole animal to its stage size (stage a of a three-stage line)
  const SC = 1.3, sc = (v) => v.map((x) => x * SC), out = [...all, eye, ...paints].map((p) => { const q = Object.assign({}, p); if (q.c) q.c = sc(q.c); if (q.r) q.r = sc(q.r); if (q.a) { q.a = sc(q.a); q.b = sc(q.b); q.ra *= SC; q.rb *= SC; } if (q.k) q.k *= SC; return q; });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 58, cx: 2, parts: out };
})();
