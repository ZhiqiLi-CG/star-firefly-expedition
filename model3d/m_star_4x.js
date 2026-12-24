// star_4x 星渊之冠 — the final guardian: a vast crowned star-moth (≈125 units) hovering upright, all wings spread.
// Layered wings: sickle-shaped night-violet forewings with dark borders over a pale under-layer that shows as a
// glowing fringe, broad hindwings, and long luna-moth tails tipped in gold; each forewing carries a gold star
// eye-spot and a cyan lightning vein (star + bolt). The crown is a ring of gold horn-points grown around the top of
// the head with a cyan star-gem on the brow. Thick furred thorax with a pale chest, heavy gold-banded abdomen, fierce eyes.
// Units: forward is -x, y up (ground 0), z towards the viewer. m:1 = mirrored in z.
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
  const MAIN = '#4a3bb8', DARK = '#241a6e', PALE = '#ece6ff', GOLD = '#ffcf4a', CYAN = '#7ff0ff', INK = '#10183a', WHITE = '#ffffff';
  // wing plane through the shoulder, facing forward: W2(o outward, h up, d forward offset)
  const SH = [2, 74, 8], NW = [-1, 0, 0], OUT = [0, 0, 1];
  const W2 = (o, h, d) => add(add(SH, mul(OUT, o)), add([0, h, 0], mul(NW, d || 0)));
  const dir2 = (o, h) => nrm(add(mul(OUT, o), [0, h, 0]));
  // idle motion: a swing about piv that is exactly zero at PHASE 0 (bias cancels the phase lag), so the still pose is kept
  const sw = (piv, ax, amp, ph, up) => ({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), up });
  const anim = {
    // wings: the sweep (y) opens and closes them fore-and-aft, the beat (x) lifts and lowers them; one sweep for all, so the layers stay together; the long tails trail later
    fore: sw(SH, 'x', 0.12, 0, 'sweep'), sweep: sw(SH, 'y', 0.26, 0),
    hind: sw(SH, 'x', 0.1, -0.25, 'sweep'),
    tail: sw(W2(35, -26, 2.8), 'x', 0.2, -1.4, 'hind'),
    head: sw([-7, 82, 0], 'z', 0.07, 0), abd: sw([6, 52, 0], 'z', 0.11, -0.4), abd2: sw([10.5, 34, 0], 'z', 0.2, -1.1, 'abd'),
    leg: { piv: [-9, 64, 7], ax: 'z', amp: 0.14, alt: 1 },
  };
  const wp = (g, o, h, d, ao, ah, l, w, col, t) => plate(W2(o, h, d), dir2(ao, ah), NW, l, t || 1.6, w, col, { g, k: 1.2, m: 1 });
  // layered wings: pale under-layer, sickle forewing (base + tip), hindwing, tail
  const underF = wp('fore', 39, 21, -1.5, 1, 0.8, 37, 20, PALE, 1.4);
  const underH = wp('hind', 33, -19, -1.2, 1, -0.55, 30, 19.5, PALE, 1.4);
  const foreB = wp('fore', 27, 17, 2.2, 1, 0.62, 30, 17, DARK);
  const foreT = wp('fore', 56, 39, 2.2, 1, 1.05, 24, 11.6, DARK);
  const hind = wp('hind', 27, -18, 2.6, 1, -0.5, 29, 17.4, DARK);
  const tailw = wp('tail', 41, -46, 2.8, 0.32, -1, 27, 5.6, DARK, 1.5);
  const inner = (p, s) => Object.assign({}, p, { paint: 1, r: [p.r[0] * s, 2.6, p.r[2] * s], col: MAIN });
  const disc = (g, c, r, col) => plate(c, [0, 1, 0], NW, r, 2.8, r, col, { g, paint: 1, m: 1 });
  const geo = [
    underH, underF, hind, tailw, foreB, foreT,
    // thick thorax, head, heavy abdomen
    { c: [0, 72, 0], r: [14.5, 15.5, 13], col: MAIN, k: 4 },
    { g: 'head', c: [-13, 89, 0], r: [9.6, 9, 9], col: MAIN, k: 4 },
    { c: [5, 54, 0], r: [11.5, 12, 10.4], col: MAIN, k: 5 },
    { g: 'abd', c: [9, 40, 0], r: [9.4, 10, 8.4], col: MAIN, k: 4 },
    { g: 'abd2', c: [12, 28, 0], r: [6.8, 7.6, 6.2], col: MAIN, k: 3 },
    bone([12.5, 23, 0], [13, 12, 0], 4.6, 1.2, MAIN, { g: 'abd2', k: 2 }),
    // folded forelegs
    bone([-9, 64, 7], [-16, 56, 10], 2.4, 1.8, DARK, { g: 'leg', k: 1.5, m: 1 }), bone([-16, 56, 10], [-12, 47, 10.5], 1.8, 0.7, DARK, { g: 'leg', k: 1, m: 1 }),
  ];
  // the crown: a ring of gold horn-points grown around the top of the head, a cyan star-gem on the brow
  const CC = [-11, 97.5, 0], up = [0, 1, 0];
  geo.push({ g: 'head', c: CC, r: [9.4, 2.9, 9.8], rot: [0, 0, -0.12], col: GOLD, k: 1.6 });
  for (const [deg, L, r] of [[180, 11, 3.2], [125, 16, 3.4], [70, 19, 3.4], [0, 15, 3.2]]) {
    const t = (deg * Math.PI) / 180, rad = [Math.cos(t), 0, Math.sin(t)], base = add(CC, mul(rad, 8.2)), dr = nrm(add(add(up, mul(rad, 0.32)), [0.12, 0, 0]));
    geo.push(bone(base, add(base, mul(dr, L)), r, 0.4, GOLD, Object.assign({ g: 'head', k: 0.9 }, deg % 180 ? { m: 1 } : {})));
  }
  geo.push({ g: 'head', c: [-20.4, 95.4, 0], r: [2.2, 3.2, 2.8], col: CYAN, k: 0.8 });
  const hit = finder(geo);
  const E = hit([-19, 89.5, 200], [0, 0, -1]), eye = { g: 'head', c: [E[0], E[1], E[2] - 1.4], r: [4.6, 3.6, 3.2], rot: [0, 0, -0.18], col: WHITE, k: 0.6, m: 1 };
  const brow = { g: 'head', a: [E[0] - 5.4, E[1] + 3.2, E[2] - 0.6], b: [E[0] + 5.6, E[1] + 5.8, E[2] - 1.8], ra: 1.5, rb: 2.2, col: DARK, k: 1, m: 1 };
  const Z = [[8, 7], [16.5, 15.5], [22, 11], [32, 22], [36.5, 18.5], [48, 29]].map(([o, h]) => W2(o, h, 2.2));
  const paints = [
    inner(foreB, 0.8), inner(foreT, 0.74), inner(hind, 0.78), inner(tailw, 0.78),
    // pale furred chest, gold abdomen bands
    { paint: 1, c: [-12, 78, 0], r: [4.6, 6.5, 7], col: PALE },
    { g: 'abd', paint: 1, c: [7.5, 46.6, 0], r: [12, 1.9, 12], rot: [0, 0, 0.2], col: GOLD },
    { g: 'abd', paint: 1, c: [11, 33.6, 0], r: [10, 1.7, 10], rot: [0, 0, 0.15], col: GOLD },
    { g: 'abd2', paint: 1, c: [13, 15, 0], r: [5, 4, 5], col: GOLD },
    // eye-spots: gold star rings with cyan cores; gold tail tips
    disc('fore', W2(49, 34, 2.2), 7.8, GOLD), disc('fore', W2(49, 34, 2.2), 3.9, CYAN),
    disc('hind', W2(32, -20, 2.6), 5.4, GOLD), disc('hind', W2(32, -20, 2.6), 2.6, CYAN),
    disc('tail', W2(49, -70, 2.8), 5, GOLD),
    // eyes: white, cyan iris, slit pupil
    Object.assign({}, eye, { paint: 1, r: [4.9, 3.9, 3.5] }),
    { g: 'head', paint: 1, c: [eye.c[0] - 0.9, eye.c[1] - 0.2, eye.c[2] + 1.9], r: [2.6, 2.8, 1.8], col: CYAN, m: 1 },
    { g: 'head', paint: 1, c: [eye.c[0] - 1.2, eye.c[1] - 0.2, eye.c[2] + 2.5], r: [0.8, 2.4, 1.3], col: INK, m: 1 },
  ];
  for (let i = 0; i < Z.length - 1; i++) paints.push({ g: 'fore', paint: 1, a: Z[i], b: Z[i + 1], ra: 1.8, rb: 1.8, col: CYAN, m: 1 });
  // attack clips: everything rides on a 'torso' group that exists only in the clips
  const TP = [0, 72, 0];
  const J = { sweep: anim.sweep.piv, fore: anim.fore.piv, hind: anim.hind.piv, tail: anim.tail.piv, head: anim.head.piv, abd: anim.abd.piv, abd2: anim.abd2.piv, leg: anim.leg.piv };
  const g1 = (n, ax, amp, d, up) => ({ piv: J[n], ax, amp, d: d || 0, up: up || 'torso' });
  // atk: the body swings up and the heavy abdomen curls under it, stabbing its gold tip at the enemy; the wings beat forward
  const atk = {
    torso: { piv: TP, ax: 'z', amp: -0.35 }, head: g1('head', 'z', 0.3, 0.05), abd: g1('abd', 'z', -0.8, 0.03), abd2: g1('abd2', 'z', -0.5, 0.07, 'abd'), leg: g1('leg', 'z', -0.5, 0.05),
    sweep: g1('sweep', 'y', -0.25, 0.02), fore: g1('fore', 'x', 0.19, 0.05, 'sweep'), hind: g1('hind', 'x', 0.13, 0.11, 'sweep'), tail: g1('tail', 'x', -0.35, 0.19, 'hind'),
  };
  // cast: the crown is levelled at the enemy, all four wings are flung wide and the long tails fan out
  const cast = {
    torso: { piv: TP, ax: 'z', amp: 0.2 }, head: g1('head', 'z', 0.4, 0.06), abd: g1('abd', 'z', 0.25, 0.04), abd2: g1('abd2', 'z', 0.4, 0.1, 'abd'), leg: g1('leg', 'z', -0.6, 0.08),
    sweep: g1('sweep', 'y', 0.2, 0.03), fore: g1('fore', 'x', 0.11, 0.06, 'sweep'), hind: g1('hind', 'x', -0.17, 0.12, 'sweep'), tail: g1('tail', 'x', -0.4, 0.2, 'hind'),
  };
  const onTorso = (list) => list.map((p) => (p.g ? p : Object.assign({}, p, { g: 'torso' })));
  globalThis.MODEL = { anim, atk, cast, yaw: 0.8, pitch: 0.14, span: 80, cy: 66, cx: 2, parts: onTorso([...geo, eye, brow, ...paints]) };
})();
