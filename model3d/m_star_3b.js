// star_3b 虚渊使 — the night-sky jellyfish grown up (≈112 units): it no longer swims but stands upright in the air.
// The bell has become a tall hood with the same glowing cyan scalloped rim, the gold crown-star has grown into a
// three-pointed star crest, and a starry mantle flares from the rim like a cape with a cyan hem. The dark eye mask has
// spread into a face hidden in the shadow under the hood: only two narrow gold eyes show. Six long tentacles sweep
// back behind it like a comet's tail, their tips glowing cyan. Units: forward is -x, y up (ground 0), z towards the viewer.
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
  const MAIN = '#5b3cc4', DARK = '#2e1d78', PALE = '#e6dcff', CYAN = '#7ff0ff', GOLD = '#ffd24a', STAR = '#fff6cf', INK = '#10183a';
  const BC = [0, 88, 0], A = nrm([-0.1, 1, 0]), X = nrm([1, 0.1, 0]), Zv = [0, 0, 1];
  const R = (th, r, h) => { const t = (th * Math.PI) / 180; return add(add(BC, mul(A, h)), add(mul(X, r * Math.cos(t)), mul(Zv, r * Math.sin(t)))); };
  const radial = (th) => { const t = (th * Math.PI) / 180; return add(mul(X, Math.cos(t)), mul(Zv, Math.sin(t))); };
  const bellRot = orient(X, A);
  // idle motion: a swing about piv that is exactly zero at PHASE 0 (bias cancels the phase lag), so the still pose is kept
  const sw = (piv, ax, amp, ph, up) => ({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), up });
  // a tentacle bends in three stretches, each later than the one above it: a travelling wave
  const anim = { bell: sw(BC, 'z', 0.045, 0) };
  const joints = {}; // the three bend points of each tentacle, reused by the attack clips
  const wave = (name, pts, amp, ph) => {
    joints[name] = [pts[0], pts[2], pts[4]];
    anim[name + 1] = sw(pts[0], 'z', amp, ph, 'bell'); anim[name + 2] = sw(pts[2], 'z', amp * 1.7, ph - 0.6, name + 1); anim[name + 3] = sw(pts[4], 'z', amp * 2.2, ph - 1.2, name + 2);
  };
  const stretch = (name, i) => name + (i < 2 ? 1 : i < 4 ? 2 : 3);
  // a mantle panel billows outward along its own radius (a z swing plus an x swing), each panel a little later than the one before
  const billow = (name, th, piv, amp, ph) => { const t = (th * Math.PI) / 180; anim[name + 'x'] = sw(piv, 'x', -amp * Math.sin(t), ph, name + 'z'); anim[name + 'z'] = sw(piv, 'z', amp * Math.cos(t), ph, 'bell'); };
  // one mantle panel: hangs from inside the rim and flares outward to a soft point
  const panels = [], hems = [];
  const panel = (th, sway, drop, m) => {
    const T = R(th, 13, -11), B = add(R(th, 27, -11), [sway, -drop, 0]), name = 'mantle' + th, o = Object.assign({ g: name + 'x' }, m ? { m: 1 } : {});
    billow(name, th, T, 0.13, -th / 110);
    const p = plate(lerp(T, B, 0.5), sub(B, T), radial(th), len(sub(B, T)) * 0.56, 1.5, 10.5, DARK, Object.assign({ k: 2 }, o));
    panels.push(p);
    hems.push(Object.assign({}, p, { paint: 1, c: lerp(T, B, 0.95), r: [6.5, 2.6, 10.5], col: CYAN }));
  };
  panel(0, 6, 38); panel(42, 4.5, 38.5, true); panel(84, 2.5, 38, true); panel(124, 0.5, 35, true);
  // a long tentacle flowing down and back in a smooth S-curve, the tip curling up: a glowing gold point
  const tent = (name, ph, S, C1, C2, E, r0) => {
    const N = 7, pts = [];
    for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t; pts.push(add(add(mul(S, u * u * u), mul(C1, 3 * u * u * t)), add(mul(C2, 3 * u * t * t), mul(E, t * t * t)))); }
    const rr = (i) => r0 - (r0 - 0.35) * (i / N);
    wave(name, pts, 0.1, ph);
    return pts.slice(0, -1).map((q, i) => bone(q, pts[i + 1], rr(i), rr(i + 1), i >= N - 2 ? CYAN : MAIN, { g: stretch(name, i), k: i ? 1.1 : 2, m: 1 }));
  };
  const geo = [
    ...panels,
    // the hood bell and its flared rim
    { c: BC, r: [16.5, 18, 16.5], rot: bellRot, col: MAIN, k: 3 },
    { c: add(BC, mul(A, 7)), r: [11.5, 11, 11.5], rot: bellRot, col: MAIN, k: 6 },
    { c: add(BC, mul(A, -9)), r: [19.2, 5, 19.2], rot: bellRot, col: MAIN, k: 4 },
    // shadowed face under the hood
    { c: [-10.5, 69.5, 0], r: [8.2, 8, 9.4], col: DARK, k: 3 },
    // glowing scalloped rim, with a peak over the face
    ...[22.5, 67.5, 112.5, 157.5].map((th) => ({ c: R(th, 18, -12), r: [6, 3.2, 4.8], rot: orient(radial(th + 90), A), col: CYAN, k: 0.9, m: 1 })),
    { c: R(180, 18.4, -13), r: [3.4, 4.4, 4.4], rot: orient(radial(270), A), col: CYAN, k: 0.9 },
    // six long tentacles
    ...tent('ta', 0, [-6, 58, 7], [-9, 30, 10], [14, 30, 12], [26, 8, 14], 2), ...tent('tb', -0.4, [4, 58, 11], [4, 32, 16], [30, 40, 19], [44, 20, 21], 1.9), ...tent('tc', -0.8, [12, 58, 4], [16, 40, 6], [38, 54, 8], [54, 40, 9], 1.8),
  ];
  // the three-pointed gold star crest
  const SN = nrm([-0.75, 0, 0.66]), SR = nrm(crs(A, SN)), sc = add(BC, mul(A, 22));
  geo.push(bone(add(BC, mul(A, 15)), sc, 3.2, 2.4, GOLD, { g: 'star', k: 2 }));
  for (const [d, l, r] of [[A, 11, 2.8], [nrm(add(A, mul(SR, 1.25))), 7, 2.4], [nrm(add(A, mul(SR, -1.25))), 7, 2.4], [SR, 4.2, 2], [mul(SR, -1), 4.2, 2]]) geo.push(bone(sc, add(sc, mul(d, l)), r, 0.35, GOLD, { g: 'star', k: 0.8 }));
  anim.star = sw(add(BC, mul(A, 15)), 'z', 0.13, -0.8, 'bell');
  const hit = finder(geo);
  // narrow glowing gold eyes in the shadow
  const E = hit([-200, 69.5, 4.3], [1, 0, 0]), n = nrm(sub(E, [-4, 69.5, 0]));
  const eye = { c: add(E, mul(n, -0.4)), r: [1.8, 2.6, 4.6], rot: orient(n, nrm([0, 1, -0.4])), col: GOLD, k: 0.6, m: 1 };
  const view = nrm([-0.75, 0.14, 0.66]);
  const paints = [
    eye,
    { paint: 1, c: add(eye.c, mul(n, 1.8)), r: [1.6, 2.1, 0.75], rot: eye.rot, col: INK, m: 1 },
    // cyan hem on the mantle
    ...hems,
  ];
  // stars on the bell and the mantle
  // a star belongs to the mantle panel whose surface it lies on, otherwise to the hood
  const owner = (P) => { let best = 1.2, g; for (const p of panels) { const M = rotM(p.rot), q = sub(P, p.c), l = [0, 1, 2].map((j) => M[0][j] * q[0] + M[1][j] * q[1] + M[2][j] * q[2]), d = Math.abs(sdE(l, p.r)); if (d < best) { best = d; g = p.g; } } return g || 'bell'; };
  for (const [x, y, r] of [[2, 99, 1.8], [10, 93, 1.3], [-6, 103, 1.1], [14, 60, 1.6], [6, 50, 1.2], [20, 70, 1.1], [-4, 58, 1.2]]) {
    const P = hit(add([x, y, 0], mul(view, 200)), mul(view, -1)); if (P) paints.push({ g: owner(P), paint: 1, c: P, r: [r, r, r], col: STAR });
  }
  // everything not in a finer group rides on the bell
  const tagBell = (list) => list.map((p) => (p.g ? p : Object.assign({}, p, { g: 'bell' })));
  // attack clips: bend a tentacle at its three joints, the tip later than the root; swing a mantle panel out along its radius
  const bend = (clip, name, ax, amps, d) => joints[name].forEach((piv, i) => { clip[name + (i + 1)] = { piv, ax, amp: amps[i], d: d + i * 0.055, up: i ? name + i : 'bell' }; });
  const flare = (clip, th, amp, d) => { const t = (th * Math.PI) / 180, n = 'mantle' + th, piv = anim[n + 'z'].piv; clip[n + 'x'] = { piv, ax: 'x', amp: -amp * Math.sin(t), d, up: n + 'z' }; clip[n + 'z'] = { piv, ax: 'z', amp: amp * Math.cos(t), d, up: 'bell' }; };
  // atk: the hood rears back, the mantle parts in front and six long tentacles lash forward one pair after the other
  const atk = { bell: { piv: BC, ax: 'z', amp: -0.26 }, star: { piv: anim.star.piv, ax: 'z', amp: 0.25, d: 0.12, up: 'bell', rebound: 0.14 } };
  bend(atk, 'ta', 'z', [-0.85, -0.5, -0.4], 0); bend(atk, 'tb', 'z', [-1.05, -0.45, -0.35], 0.055); bend(atk, 'tc', 'z', [-0.8, -0.55, -0.4], 0.105);
  flare(atk, 124, 0.55, 0); flare(atk, 84, 0.4, 0.04); flare(atk, 42, 0.15, 0.08); flare(atk, 0, 0.1, 0.12);
  // cast: the star crest is levelled at the enemy while the whole mantle is flung open like a cape, two tentacles reach forward and the others trail behind
  const cast = { bell: { piv: BC, ax: 'z', amp: 0.34 }, star: { piv: anim.star.piv, ax: 'z', amp: 0.6, d: 0.08, up: 'bell' } };
  bend(cast, 'ta', 'z', [-0.8, -0.7, -0.6], 0.01); bend(cast, 'tb', 'z', [-0.3, -0.1, 0.2], 0); bend(cast, 'tc', 'z', [-0.35, 0.1, 0.3], 0.105);
  for (const [th, amp] of [[0, 0.75], [42, 0.75], [84, 0.7], [124, 0.45]]) flare(cast, th, amp, 0.035 + th / 1050);
  globalThis.MODEL = { pad: 3, anim, atk, cast, yaw: 0.85, pitch: 0.14, span: 64, cy: 60, cx: 2, parts: tagBell([...geo, ...paints]) };
})();
