// star_3a 暗隙团 — line concept: a jellyfish cut out of the night sky. Stage a (≈60 units): a small drifting bell of
// starry violet, tilted forward as it swims, with a glowing cyan scalloped rim (the "crack" in the sky), a little gold
// star sprouting from its crown, glowing gold almond eyes in a dark mask band, and five trailing tentacles that end
// in glowing cyan points. Units: forward is -x, y up (ground 0), z towards the viewer. m:1 = mirrored in z. Shares span with 3b.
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
  const MAIN = '#5b3cc4', DARK = '#2e1d78', PALE = '#e6dcff', CYAN = '#7ff0ff', GOLD = '#ffd24a', STAR = '#fff6cf', INK = '#10183a', WHITE = '#ffffff';
  const BC = [-1, 45, 0], A = nrm([-0.36, 1, 0]), X = nrm([1, 0.36, 0]), Zv = [0, 0, 1];
  // point on the bell frame: angle th (0 = back/+x, 90 = viewer side), radius r, height h along the axis
  const R = (th, r, h) => { const t = (th * Math.PI) / 180; return add(add(BC, mul(A, h)), add(mul(X, r * Math.cos(t)), mul(Zv, r * Math.sin(t)))); };
  const bellRot = orient(X, A);
  // idle motion: a swing about piv that is exactly zero at PHASE 0 (bias cancels the phase lag), so the still pose is kept
  const sw = (piv, ax, amp, ph, up) => ({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), up });
  // a tentacle bends in three stretches, each later than the one above it: a travelling wave
  const anim = { bell: sw(BC, 'z', 0.07, 0) };
  const joints = {}; // the three bend points of each tentacle, reused by the attack clips
  const wave = (name, pts, amp, ph) => {
    joints[name] = [pts[0], pts[2], pts[4]];
    anim[name + 1] = sw(pts[0], 'z', amp, ph, 'bell'); anim[name + 2] = sw(pts[2], 'z', amp * 1.7, ph - 0.6, name + 1); anim[name + 3] = sw(pts[4], 'z', amp * 2.2, ph - 1.2, name + 2);
  };
  const stretch = (name, i) => name + (i < 2 ? 1 : i < 4 ? 2 : 3);
  // a trailing tentacle: a smooth S-curve of tapering cones, the tip glowing cyan like the rim
  const tentacle = (name, ph, th, C1, C2, E, r0, m) => {
    const S = R(th, 10, -8.5), o = m ? { m: 1 } : {}, N = 7, pts = [];
    for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t; pts.push(add(add(mul(S, u * u * u), mul(C1, 3 * u * u * t)), add(mul(C2, 3 * u * t * t), mul(E, t * t * t)))); }
    const rr = (i) => r0 - (r0 - 0.35) * (i / N);
    wave(name, pts, m ? 0.14 : 0.09, ph);
    return pts.slice(0, -1).map((q, i) => bone(q, pts[i + 1], rr(i), rr(i + 1), i >= N - 2 ? CYAN : MAIN, Object.assign({ g: stretch(name, i), k: i ? 1.1 : 2.4 }, o)));
  };
  const geo = [
    // the bell: dome + flared rim
    { c: BC, r: [15.5, 13.5, 15.5], rot: bellRot, col: MAIN, k: 3 },
    { c: add(BC, mul(A, -5.5)), r: [17.2, 4.6, 17.2], rot: bellRot, col: MAIN, k: 4 },
    { c: add(BC, mul(A, 7)), r: [10.5, 9.5, 10.5], rot: bellRot, col: MAIN, k: 6 },
    // glowing scalloped rim (the crack of light)
    ...[22.5, 67.5, 112.5, 157.5].map((th) => ({ c: R(th, 15.6, -8.2), r: [5.2, 2.8, 4.2], rot: orient(sub(R(th + 90, 1, 0), R(th, 0, 0)), A), col: CYAN, k: 0.9, m: 1 })),
    // core under the bell
    { c: add(BC, mul(A, -9)), r: [7, 4.2, 7], rot: bellRot, col: PALE, k: 2 },
    // four trailing tentacles
    ...tentacle('ta', 0, 60, [6, 22, 12], [24, 22, 15], [32, 9, 15], 2.2, true), ...tentacle('tb', -0.4, 125, [0, 20, 9], [16, 16, 9], [22, 4, 8], 2.1, true), ...tentacle('tc', -0.8, 0, [16, 26, 0], [28, 34, 0], [44, 24, 0], 2.3),
  ];
  // the gold star sprouting from the crown (a four-point sparkle facing the viewer)
  const SN = nrm([-0.75, 0, 0.66]), SR = nrm(crs(A, SN)), sc = add(BC, mul(A, 17.4));
  geo.push(bone(add(BC, mul(A, 11)), sc, 2.2, 1.6, GOLD, { g: 'star', k: 1.6 }));
  for (const [d, l] of [[A, 6.4], [SR, 4.6], [mul(SR, -1), 4.6]]) geo.push(bone(sc, add(sc, mul(d, l)), 1.9, 0.3, GOLD, { g: 'star', k: 0.8 }));
  anim.star = sw(add(BC, mul(A, 11)), 'z', 0.12, 0, 'bell');
  const hit = finder(geo);
  // eyes: glowing gold almond eyes with slit pupils, set in a dark mask band (the "crack" it hides in)
  const E = hit([-200, 46.5, 5.6], [1, 0, 0]), n = nrm(sub(E, add(BC, [2, 0, 0])));
  const eye = { c: add(E, mul(n, -0.5)), r: [2.1, 3.2, 3.9], rot: orient(n, nrm([0, 1, -0.32])), col: GOLD, k: 0.6, m: 1 };
  const F = hit([-200, 47, 0], [1, 0, 0]);
  const paints = [
    // pale underside of the rim, dark mask across the eyes
    { paint: 1, c: add(BC, mul(A, -10)), r: [15, 2.4, 15], rot: bellRot, col: PALE },
    { paint: 1, c: add(F, [3.5, 0.2, 0]), r: [6, 5.4, 12.5], rot: [0, 0, -0.3], col: DARK },
    eye,
    Object.assign({}, eye, { paint: 1, r: [2.4, 3.5, 4.2] }),
    { paint: 1, c: add(eye.c, mul(n, 1.9)), r: [1.6, 2.5, 0.9], rot: eye.rot, col: INK, m: 1 },
  ];
  // star specks: hit the bell from the viewer side
  const view = nrm([-0.75, 0.14, 0.66]);
  for (const [x, y, r] of [[2, 57, 1.5], [9, 51, 1.1], [-6, 60, 1], [8, 42, 0.9]]) { const P = hit(add([x, y, 0], mul(view, 200)), mul(view, -1)); if (P) paints.push({ paint: 1, c: P, r: [r, r, r], col: STAR }); }
  // everything not in a finer group rides on the bell
  const tagBell = (list) => list.map((p) => (p.g ? p : Object.assign({}, p, { g: 'bell' })));
  // attack clips: bend a tentacle at its three joints, the tip later than the root
  const bend = (clip, name, ax, amps, d) => joints[name].forEach((piv, i) => { clip[name + (i + 1)] = { piv, ax, amp: amps[i], d: d + i * 0.055, up: i ? name + i : 'bell' }; });
  // atk: the bell rocks back and all five tentacles crack forward under it like whips
  const atk = { bell: { piv: BC, ax: 'z', amp: -0.32 }, star: { piv: anim.star.piv, ax: 'z', amp: 0.3, d: 0.12, up: 'bell', rebound: 0.14 } };
  bend(atk, 'tb', 'z', [-1.15, -0.5, -0.3], 0); bend(atk, 'ta', 'z', [-1.2, -0.6, -0.4], 0.055); bend(atk, 'tc', 'z', [-0.9, -0.6, -0.4], 0.105);
  // cast: the bell bows so the crown star points at the enemy, the tentacles are thrown up and out behind it like a fan of rays
  const cast = { bell: { piv: BC, ax: 'z', amp: 0.42 }, star: { piv: anim.star.piv, ax: 'z', amp: 0.4, d: 0.08, up: 'bell' } };
  bend(cast, 'ta', 'z', [0.75, 0.4, 0.35], 0); bend(cast, 'tb', 'x', [-0.6, -0.4, -0.3], 0.05); bend(cast, 'tc', 'z', [0.85, 0.45, 0.35], 0.1);
  globalThis.MODEL = { pad: 4, anim, atk, cast, yaw: 0.85, pitch: 0.14, span: 64, cy: 60, cx: 2, parts: tagBell([...geo, ...paints]) };
})();
