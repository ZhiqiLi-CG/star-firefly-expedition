// star_1b 辉尘兽 — the night gecko grown into a basilisk sprinter: it runs upright on long hind legs with the tail held
// straight out behind, small hands tucked to the chest, and the crystal bud of 1a has opened into a wide fan-frill of
// pale-gold crystal blades around its neck. Plum night skin, gold star spots down the spine and tail, gold toe pads.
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
    // pelvis, rising torso, chest, neck, head with a long snout
    { c: [12, 44, 0], r: [11, 9.5, 9], col: MAIN, k: 4 },
    { g: 'torso', c: [-2, 51, 0], r: [17, 10, 9.5], rot: [0, 0, -0.45], col: MAIN, k: 6 },
    { g: 'torso', c: [-13, 58, 0], r: [9.5, 10.5, 9], col: MAIN, k: 6 },
    bone([-15, 62, 0], [-22, 73, 0], 6, 5, MAIN, { g: 'torso', k: 5 }),
    { g: 'head', c: [-28, 77, 0], r: [10, 7, 7.4], rot: [0, 0, -0.08], col: MAIN, k: 4 },
    bone([-32, 76, 0], [-46, 73, 0], 5.2, 2.6, MAIN, { g: 'head', k: 4 }),
    bone([-29, 72, 0], [-43, 70, 0], 3.8, 2, MAIN, { g: 'jaw', k: 3 }),
    // small hands tucked to the chest
    bone([-14, 56, 7], [-20, 50, 9.5], 3, 2.4, MAIN, { g: 'hand', k: 3, m: 1 }),
    bone([-20, 50, 9.5], [-25, 52.5, 9], 2.2, 1.8, MAIN, { g: 'hand', k: 2, m: 1 }),
    // near leg planted forward: thigh, shin, long foot, three toes
    { c: [9, 38, 8.5], r: [8.5, 11.5, 6.4], rot: [0, 0, -0.5], col: MAIN, k: 5 },
    bone([3.5, 28.5, 8.5], [10, 12, 8.5], 4, 2.8, MAIN, { k: 2.5 }),
    bone([10, 12, 8.5], [5, 2.6, 8.5], 2.8, 2.2, MAIN, { k: 2 }),
    bone([5, 2, 8.5], [-5, 1.6, 6], 1.4, 1.1, MAIN, { k: 1.2 }),
    bone([5, 2, 8.5], [-6, 1.6, 9.5], 1.4, 1.1, MAIN, { k: 1.2 }),
    bone([5, 2, 8.5], [-2, 1.6, 12.5], 1.4, 1.1, MAIN, { k: 1.2 }),
    // far leg pushing off behind
    { c: [16, 37, -8.5], r: [8, 11, 6], rot: [0, 0, 0.5], col: MAIN, k: 5 },
    bone([21, 28, -8.5], [30, 16, -8.5], 3.8, 2.7, MAIN, { k: 2.5 }),
    bone([30, 16, -8.5], [34, 6, -8.5], 2.7, 2.2, MAIN, { k: 2 }),
    bone([34, 6, -8.5], [33, 1.6, -6], 1.3, 1.1, MAIN, { k: 1.2 }),
    bone([34, 6, -8.5], [31, 1.6, -9.5], 1.3, 1.1, MAIN, { k: 1.2 }),
    // long counterbalance tail held straight back
    bone([22, 46, 0], [38, 48, 0], 6.5, 4.6, MAIN, { g: 'tail', k: 5 }),
    bone([38, 48, 0], [56, 48, 0], 4.6, 3, MAIN, { g: 'tail2', k: 3 }),
    bone([56, 48, 0], [72, 46, 0], 3, 1.4, MAIN, { g: 'tail3', k: 2 }),
  ];
  // gold toe pads
  const pads = [[-5, 1.6, 6], [-6, 1.6, 9.5], [-2, 1.6, 12.5], [33, 1.6, -6], [31, 1.6, -9.5]].map((p) => ({ c: p, r: [1.8, 1.4, 1.8], col: GOLD, k: 0.8 }));
  // the fan-frill: crystal blades radiating around the neck, facing forward
  const FC = [-18, 73, 0], FN = nrm([-1, 0.1, 0.3]), PH = [0, 0.6, -0.6, 1.2, -1.2, 1.75, -1.75], FL = (ph) => 13 - Math.abs(ph) * 1.6, frill = [];
  // blade groups: near / far half of the fan open and close, the outer blades swing further
  const FG = (ph) => (ph ? (ph > 0 ? 'fanN' : 'fanF') + (Math.abs(ph) > 1 ? '2' : '') : 'head');
  for (const ph of PH) {
    const D = nrm([0.45, Math.cos(ph), Math.sin(ph)]), L = FL(ph);
    frill.push(plate(add(FC, mul(D, L + 2)), D, FN, L, 1.2, 3.6, CRY, { g: FG(ph), k: 0.5 }));
  }
  frill.push(plate(add(FC, [1, 4, 0]), [0, 1, 0], FN, 8, 1, 8, CRY, { g: 'head', k: 1 }));
  const all = [...geo, ...pads, ...frill], hit = finder(geo), S = (x, y) => hit([x, y, 200], [0, 0, -1]), T = (x, z) => hit([x, 200, z], [0, -1, 0]);
  // narrower, confident eyes
  const E = S(-31.5, 78.5), eye = { g: 'head', c: [E[0], E[1], E[2] - 1.6], r: [4.4, 3.3, 3], col: '#ffffff', k: 0.6, m: 1 };
  const paints = [
    { g: 'torso', paint: 1, c: [-17, 54, 0], r: [15, 7, 5.4], rot: [0, 0, -0.95], col: BELLY },
    { g: 'jaw', paint: 1, c: [-37, 70, 0], r: [11, 2.8, 6.4], rot: [0, 0, 0.12], col: BELLY },
  ];
  // frill blade tips glow gold
  for (const ph of PH) { const D = nrm([0.45, Math.cos(ph), Math.sin(ph)]), L = FL(ph); paints.push({ g: FG(ph), paint: 1, c: add(FC, mul(D, 2 * L + 1)), r: [3.4, 3.4, 3.4], col: GOLD }); }
  // mouth line + nostril
  const M = [S(-46, 72.4), S(-38, 70.6), S(-30, 71.4)];
  for (let i = 0; i < 2; i++) paints.push({ g: 'head', paint: 1, a: M[i], b: M[i + 1], ra: 0.55, rb: 0.55, col: INK, m: 1 });
  paints.push({ g: 'head', paint: 1, c: S(-45, 75.4), r: [0.9, 0.7, 1], col: INK, m: 1 });
  // gold star spots down the spine and tail
  [[6, 2, 2.6, 'torso'], [-6, 2, 2.2, 'torso'], [22, 1.5, 2.4], [36, 1.5, 2.2, 'tail'], [50, 1, 1.9, 'tail2'], [63, 0.8, 1.5, 'tail3']].forEach(([x, z, r, g]) => paints.push({ g, paint: 1, c: T(x, z), r: [r, r, r], col: GOLD }));
  paints.push({ g: 'head', paint: 1, c: [E[0] - 0.7, E[1], E[2] + 1.7], r: [3, 2.8, 1.8], col: GOLD, m: 1 }, { g: 'head', paint: 1, c: [E[0] - 1, E[1], E[2] + 2.2], r: [0.9, 2.5, 1.4], col: INK, m: 1 });
  // idle animation: bias cancels the phase offset, so PHASE=0 is exactly the still pose
  const mo = (piv, ax, amp, ph, o) => Object.assign({ piv, ax, amp, ph: ph || 0, bias: -amp * Math.sin(ph || 0) }, o);
  const anim = {
    head: mo([-21, 71, 0], 'z', 0.08), jaw: mo([-29, 73, 0], 'z', 0, 0, { up: 'head' }), hand: mo([-14, 57, 7], 'z', 0.16, 0.6),
    fanN: mo(FC, 'x', -0.1, 0, { up: 'head' }), fanN2: mo(FC, 'x', -0.12, 0, { up: 'fanN' }),
    fanF: mo(FC, 'x', 0.1, 0, { up: 'head' }), fanF2: mo(FC, 'x', 0.12, 0, { up: 'fanF' }),
    tail: mo([22, 46, 0], 'y', 0.17, 0.5), tail2: mo([38, 48, 0], 'y', 0.24, 0, { up: 'tail' }), tail3: mo([56, 48, 0], 'y', 0.24, -0.4, { up: 'tail2' }),
  };
  // one-shot clips: st = turn about a joint, shift = small translation (a turn about a very distant pivot)
  const st = (piv, ax, amp, o) => Object.assign({ piv, ax, amp }, o);
  const shift = (c, dx, dy, o) => { const l = Math.hypot(dx, dy), R = 600; return Object.assign({ piv: [c[0] - (dy / l) * R, c[1] + (dx / l) * R, 0], ax: 'z', amp: l / R }, o); };
  // atk: a striding lunge bite — the upper body drives forward and down over the planted legs, jaws wide, hands clawing, frill folded back, tail up as counterweight
  const atk = {
    torso: st([10, 46, 0], 'z', 0.42), head: st([-19, 68, 0], 'z', -0.2, { up: 'torso', d: 0.05 }), jaw: st([-29, 73, 0], 'z', 0.48, { up: 'head', d: 0.05, wind: 0.0, rebound: 0.0 }),
    hand: st([-14, 57, 7], 'z', -0.8, { up: 'torso', d: 0.04 }),
    fanN: st(FC, 'x', -0.22, { up: 'head', d: 0.08 }), fanN2: st(FC, 'x', -0.25, { up: 'fanN', d: 0.15 }), fanF: st(FC, 'x', 0.22, { up: 'head', d: 0.08 }), fanF2: st(FC, 'x', 0.25, { up: 'fanF', d: 0.15 }),
    tail: st([20, 46, 0], 'z', 0.25, { d: 0.05 }), tail2: st([38, 48, 0], 'z', 0.15, { up: 'tail', d: 0.11 }), tail3: st([56, 48, 0], 'z', 0.2, { up: 'tail2', d: 0.18 }),
  };
  // cast: stands tall and screeches upward, the fan-frill thrown open into a full crystal disc, arms flung out, tail curled up
  const cast = {
    torso: st([10, 46, 0], 'z', -0.25), head: st([-21, 71, 0], 'z', -0.25, { up: 'torso', d: 0.05 }), jaw: st([-29, 73, 0], 'z', 0.55, { up: 'head', d: 0.07, wind: 0.0, rebound: 0.0 }),
    hand: st([-14, 57, 7], 'y', 0.6, { up: 'torso', d: 0.06 }),
    fanN: st(FC, 'x', 0.32, { up: 'head', d: 0.07 }), fanN2: st(FC, 'x', 0.28, { up: 'fanN', d: 0.14 }), fanF: st(FC, 'x', -0.32, { up: 'head', d: 0.07 }), fanF2: st(FC, 'x', -0.28, { up: 'fanF', d: 0.14 }),
    tail: st([20, 46, 0], 'z', 0.2, { d: 0.05 }), tail2: st([38, 48, 0], 'z', 0.5, { up: 'tail', d: 0.1 }), tail3: st([56, 48, 0], 'z', 0.6, { up: 'tail2', d: 0.17 }),
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 58, cx: 2, anim, atk, cast, parts: [...all, eye, ...paints] };
})();
