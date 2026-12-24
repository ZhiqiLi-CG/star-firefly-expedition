// legend_bell 钟潮水母 — a tide-and-thunder medusa (≈135 units) that hangs upright in the air like a ringing bell.
// One idea: the animal IS the bell. A bubble of living glass with a trapped bolt of lightning is its head; a dark
// collar holds the eyes; below it flares a ribbed, patina-green mantle with a petalled gold lip, and out of the mantle hangs
// one heavy glowing clapper-tongue, its weapon. Two current-carrying streamers rise from the shoulders like a lyre
// and fall in long curves, thinner ones trail behind. Units: forward is -x, y up (ground 0), z towards the viewer.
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
  const MAIN = '#23836c', DARK = '#0f3540', LIGHT = '#8ce8cc', GLASS = '#c9f7f5', DEEP = '#5cc3d8', GOLD = '#d3953a', AMP = '#ffe14d', WHITE = '#ffffff';
  const Y = [0, 1, 0], radial = (th) => { const t = (th * Math.PI) / 180; return [Math.cos(t), 0, Math.sin(t)]; };
  const at = (th, r, y) => { const d = radial(th); return [d[0] * r, y, d[2] * r]; };
  // a swing about piv that is exactly zero at PHASE 0 (bias cancels the phase lag)
  const sw = (piv, ax, amp, ph, up) => ({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), up });
  const SWAY = [0, 118, 0], anim = { bell: sw(SWAY, 'z', 0.05, 0) }, joints = {};
  const parts = [];

  // ---- streamers: a smooth curve through the given points, cut into three groups that swing one after the other ----
  const curve = (P, t) => { // Catmull-Rom
    const n = P.length - 1, f = Math.min(n - 1e-6, t * n), i = Math.floor(f), u = f - i, p = (k) => P[Math.max(0, Math.min(n, k))];
    return [0, 1, 2].map((j) => { const a = p(i - 1)[j], b = p(i)[j], c = p(i + 1)[j], d = p(i + 2)[j]; return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); });
  };
  // N + 1 points along the curve, closer together where it bends
  const resample = (P, N) => {
    const D = []; for (let i = 0; i <= 240; i++) D.push(curve(P, i / 240));
    const W = [0]; for (let i = 1; i <= 240; i++) { const a = sub(D[i], D[i - 1]), b = i < 240 ? sub(D[i + 1], D[i]) : a; W.push(W[i - 1] + len(a) + 15 * Math.acos(Math.max(-1, Math.min(1, dot(nrm(a), nrm(b)))))); }
    const out = []; for (let k = 0, i = 0; k <= N; k++) { while (i < 240 && W[i] < (W[240] * k) / N) i++; out.push(D[i]); } return out;
  };
  const streamer = (name, P, N, r0, r1, amp, ph, ax, col, tip) => {
    const pts = resample(P, N);
    const cut = [0, Math.round(N / 3), Math.round((2 * N) / 3)], rr = (i) => r0 + (r1 - r0) * (i / N);
    joints[name] = cut.map((i) => pts[i]);
    cut.forEach((c, i) => { anim[name + (i + 1)] = sw(pts[c], ax, amp * [1, 1.5, 2][i], ph - 0.7 * i, i ? name + i : 'bell'); });
    for (let i = 0; i < N; i++) {
      const g = name + (i < cut[1] ? 1 : i < cut[2] ? 2 : 3);
      parts.push(bone(pts[i], pts[i + 1], rr(i), rr(i + 1), i >= N - tip ? AMP : col, { g, k: 2, m: 1 }));
    }
    return pts;
  };
  // the lyre: two great streamers rising from the collar, bending over and falling in a long S, live ends glowing
  const L = streamer('lyre', [[6, 86, 14], [10, 105, 33], [13, 126, 48], [16, 137, 66], [17, 126, 82], [16, 102, 85], [13, 74, 78], [11, 50, 74], [10, 33, 79], [9, 25, 91]], 12, 4.4, 1.5, 0.045, 0, 'x', MAIN, 1);
  parts.push({ g: 'lyre3', c: L[L.length - 1], r: [4.6, 4.6, 4.6], col: AMP, k: 1, m: 1 });
  // frilled mouth-arms hanging inside the lip and drifting back
  streamer('armf', [[-6, 42, 13], [-8, 24, 17], [-2, 8, 18], [4, -8, 24]], 3, 4.6, 1, 0.12, -0.3, 'z', LIGHT, 0);
  streamer('armb', [[14, 42, 12], [18, 22, 17], [30, 6, 18], [46, -2, 24]], 3, 4.6, 1, 0.12, -0.8, 'z', LIGHT, 0);

  // ---- the clapper-tongue ----
  const CT = [0, 44, 0], CM = [-3, 22, 0], CB = [-5, 0, 0];
  parts.push(bone(CT, CM, 5, 3, DARK, { g: 'clap1', k: 2 }), bone(CM, CB, 3, 9.5, AMP, { g: 'clap2', k: 0.8 }));
  parts.push({ g: 'clap2', c: add(CB, [0, 0.5, 0]), r: [11.2, 2.8, 11.2], col: GOLD, k: 0.6 });
  anim.clap1 = sw([0, 46, 0], 'z', 0.2, 0, 'bell'); anim.clap2 = sw(CM, 'z', 0.24, -0.7, 'clap1');

  // ---- mantle: narrow shoulders, long flaring wall, pointed lappets ----
  const body = [
    { c: [0, 77, 0], r: [19, 14, 19], col: MAIN, k: 3 },
    bone([0, 74, 0], [0, 56, 0], 18.5, 23.5, MAIN, { k: 7 }),
    { c: [0, 47, 0], r: [33, 8, 33], col: MAIN, k: 13 },
    { c: [0, 40, 0], r: [27, 4.5, 27], col: DARK, k: 1 },
  ];
  // lappets: long pointed leaves of the lip, bending outward; every one tipped with gold
  const laps = [];
  for (let th = 0; th <= 180; th += 36) {
    const d = nrm(add(mul(radial(th), 1), [0, -0.62, 0])), c = add(at(th, 34, 42.5), [0, 0, 0]), rot = orient(d, nrm(add(Y, mul(radial(th), 0.62)))), m = th % 180 ? 1 : 0;
    body.push({ c, r: [14, 3, 10], rot, col: MAIN, k: 1.6, m });
    laps.push({ g: 'bell', paint: 1, c: add(c, mul(d, 10.5)), r: [7, 5, 10.5], rot, col: GOLD, m });
  }
  // collar with the eyes, the gold calyx, the glass head: a drop, drawn up to a point
  body.push({ c: [0, 91, 0], r: [18, 11, 18], col: DARK, k: 1.5 });
  body.push({ c: [0, 113, 0], r: [18.5, 17.5, 18.5], col: GLASS, k: 0.8 });
  body.push(bone([0, 120, 0], [5, 146, 0], 14, 1.2, GLASS, { k: 6 }));
  for (const th of [180, 108, 36]) { const d = radial(th), a = add(mul(d, 15), [0, 98, 0]), b = add(mul(d, 21.5), [0, 110, 0]), c = add(mul(d, 20.5), [0, 124, 0]); body.push(bone(a, b, 5, 3.4, GOLD, { k: 1, m: th % 180 ? 1 : 0 }), bone(b, c, 3.4, 0.5, GOLD, { k: 1, m: th % 180 ? 1 : 0 })); }
  body.forEach((p) => { p.g = 'bell'; });
  const hit = finder(body), YAW = 0.95, view = nrm([-Math.sin(YAW), 0.14, Math.cos(YAW)]), side = nrm(crs(Y, view));
  const onView = (u, v) => hit(add(add(mul(side, u), [0, v, 0]), mul(view, 200)), mul(view, -1));
  const paint = [...laps];
  // tide line: a pale ring where the wall meets the lappets
  paint.push({ g: 'bell', paint: 1, c: [0, 53, 0], r: [33, 2.2, 33], col: LIGHT });
  // tide marks: tall pale drops on the wall, like the fluting of a bell
  for (const th of [146, 98]) paint.push({ g: 'bell', paint: 1, c: hit(add(mul(radial(th), 200), [0, 68, 0]), mul(radial(th), -1)), r: [3.4, 9.5, 3.4], col: LIGHT, m: 1 });
  // ---- eyes: narrow, slanted, lit from inside ----
  const E = hit([-200, 90, 7.6], [1, 0, 0]), n = nrm(sub(E, [0, 87, 0]));
  const eye = { g: 'bell', c: add(E, mul(n, -0.5)), r: [1.8, 3, 6.4], rot: orient(n, nrm([0, 1, -0.62])), col: AMP, k: 0.6, m: 1 };
  paint.push(eye, { g: 'bell', paint: 1, c: add(eye.c, mul(n, 1.6)), r: [1.8, 3.2, 1.3], rot: eye.rot, col: DARK, m: 1 });
  // ---- the lightning organ seen through the glass: a glowing heart with forked nerves, and one clean reflection ----
  const deco = (u, v, r, col) => { const P = onView(u, v); if (P) paint.push({ g: 'bell', paint: 1, c: P, r, rot: orient(side, view), col }); };
  const nerve = (list) => { const Q = list.map(([u, v]) => onView(u, v)); for (let i = 0; i + 1 < Q.length; i++) if (Q[i] && Q[i + 1]) paint.push(bone(Q[i], Q[i + 1], 1.3, 1, AMP, { g: 'bell', paint: 1 })); };
  nerve([[1, 113], [-1.5, 122], [2.5, 127], [2, 136]]); nerve([[0, 112], [-7, 116], [-8, 122]]); nerve([[1, 112], [8, 117], [8, 123]]);
  deco(0.5, 110, [6, 5, 5], DEEP); deco(0.5, 110, [3.6, 5, 3], AMP);

  // ---- one-shot clips ----
  const bend = (clip, name, ax, amps, d) => joints[name].forEach((piv, i) => { clip[name + (i + 1)] = { piv, ax, amp: amps[i], d: d + i * 0.02, up: i ? name + i : 'bell' }; });
  // atk: the whole bell tips back, then swings its clapper forward like a flail
  const atk = { bell: { piv: SWAY, ax: 'z', amp: -0.46 }, clap1: { piv: anim.clap1.piv, ax: 'z', amp: -0.52, d: 0.02, up: 'bell' }, clap2: { piv: CM, ax: 'z', amp: -0.25, d: 0.05, up: 'clap1' } };
  bend(atk, 'lyre', 'z', [0.16, 0.12, 0.12], 0.02); bend(atk, 'armf', 'z', [-0.5, -0.3, -0.3], 0.03); bend(atk, 'armb', 'z', [0.3, 0.2, 0.2], 0.02);
  // cast: the glass head is levelled at the enemy, both streamers point their live ends forward, the clapper swings back
  const cast = { bell: { piv: [0, 80, 0], ax: 'z', amp: 0.3 }, clap1: { piv: anim.clap1.piv, ax: 'z', amp: 0.4, d: 0.03, up: 'bell' }, clap2: { piv: CM, ax: 'z', amp: 0.3, d: 0.05, up: 'clap1' } };
  bend(cast, 'lyre', 'z', [-0.05, -0.18, -0.3], 0); bend(cast, 'armf', 'z', [0.3, 0.2, 0.3], 0.02); bend(cast, 'armb', 'z', [0.45, 0.3, 0.3], 0.02);
  globalThis.MODEL = { anim, atk, cast, yaw: YAW, pitch: 0.14, span: 90, cy: 66, cx: 1, parts: [...parts, ...body, ...paint] };
})();
