// flame_2c 熔甲巨兽 — final form of the lava-crab line (≈100 units tall, ≈145 long): a giant charcoal crab that carries a smouldering
// volcano as its shell. Signature features: the squat volcano (crater with a lava pool and a flame plume, lava spilling over the rim
// in tongues, a small side vent, craggy shoulders), two huge raised pincers with molten inner edges, and fierce eyes on stalks.
// Six stout two-segment crab legs set wide and low, so it sits heavy on the ground. Palette of the line: charcoal violet, coal dark, ash pale underside, ember / hot gold.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#5a4c5a', DARK = '#322a38', ASH = '#e8e0da', EMB = '#ff5a1e', HOT = '#ffb83a', IRIS = '#ffa02a', INK = '#10183a';
  // signed distance of the solid parts pushed so far (same formulas as client.js), used to lay lava paint onto the surface
  const sub = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const sdE = (q, r) => { const k0 = Math.hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2]), k1 = Math.hypot(q[0] / r[0] / r[0], q[1] / r[1] / r[1], q[2] / r[2] / r[2]); return k0 * (k0 - 1) / Math.max(k1, 1e-5); };
  const sdC = (p, a, b, r1, r2) => { const ba = sub(b, a), l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, pa = sub(p, a), y = dot(pa, ba), z = y - l2;
    const q = sub(pa.map((v) => v * l2), ba.map((v) => v * y)), x2 = dot(q, q), y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2; if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1; return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1; };
  const sdf = (p) => { let d = 1e5; for (const q of P) { if (q.paint || q.rot) continue; const d2 = q.a ? sdC(p, q.a, q.b, q.ra, q.rb) : sdE(sub(p, q.c), q.r), k = Math.max(q.k == null ? 3 : q.k, 1e-3);
    const h = Math.min(1, Math.max(0, 0.5 + 0.5 * (d - d2) / k)); d = d + (d2 - d) * h - k * h * (1 - h); } return d; };
  // surface point at height y on the horizontal ray from the volcano axis at angle ang (pi = straight ahead, pi/2 = towards the viewer)
  const surf = (y, ang) => { const o = [8 + 2 * (y - 38) / 26, y, 0], at = (t) => [o[0] + t * Math.cos(ang), y, t * Math.sin(ang)]; let lo = 0, hi = 45;
    for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (sdf(at(mid)) < 0) lo = mid; else hi = mid; } return at(lo - 0.3); };
  const flow = (pts, w0, w1, m = 0) => pts.slice(1).map(([y, ang], i) => ({ paint: 1, a: surf(...pts[i]), b: surf(y, ang), ra: w0 + (w1 - w0) * i / (pts.length - 1), rb: w0 + (w1 - w0) * (i + 1) / (pts.length - 1), col: EMB, m }));
  const P = [];
  P.push(
    // heavy, broad carapace (wide side to side, bulkier than 煨石兽's) with ash-tipped spikes on the front edge
    { c: [0, 24, 0], r: [31, 13, 36], col: MAIN, k: 4 },
    { a: [-26, 26, 16.4], b: [-33, 28, 20.2], ra: 3, rb: 0.4, col: MAIN, k: 0.8, m: 1 },
    { a: [-17, 26, 27.8], b: [-21.8, 28, 34.3], ra: 3, rb: 0.4, col: MAIN, k: 0.8, m: 1 },
    // volcano shell on top (narrower than the carapace, so its rim shows): flared base, broad cone, crater rim, lava pool, crags
    { c: [8, 36, 0], r: [24, 7, 24], col: DARK, k: 5 },
    { a: [8, 38, 0], b: [10, 64, 0], ra: 19, rb: 12, col: DARK, k: 6 },
    { c: [10.5, 66, 0], r: [13.5, 4, 13.5], col: DARK, k: 2 },
    { c: [10.5, 69.4, 0], r: [9.5, 1.6, 9.5], col: HOT, k: 0.8 },
    { c: [-6, 44, 11], r: [7.5, 6, 6.5], col: DARK, k: 3, m: 1 },
    // small side vent on the back flank, glowing
    { a: [24, 40, 11.5], b: [27, 55, 12.5], ra: 8, rb: 4.5, col: DARK, k: 3 },
    { c: [27.2, 56.6, 12.5], r: [3.4, 1, 3.4], col: HOT, k: 0.6 },
    // flame plume out of the crater
    { g: 'plume', c: [10.5, 75, 0], r: [10, 7, 10], col: EMB, k: 2 },
    { g: 'plume', a: [10.5, 78, 0], b: [8, 88, 0], ra: 8, rb: 5, col: EMB, k: 2 },
    { g: 'tip', a: [8, 88, 0], b: [12.5, 101, 0], ra: 5, rb: 0.5, col: EMB, k: 1.5 },
    { g: 'tongue', a: [12.5, 76, 5], b: [17, 84, 8], ra: 5, rb: 3.2, col: EMB, k: 1.5, m: 1 },
    { g: 'tongue', a: [17, 84, 8], b: [15, 93, 9.5], ra: 3.2, rb: 0.4, col: EMB, k: 1.2, m: 1 },
    // eyes on stalks, with a dark ridge over each
    { g: 'eye', a: [-22, 32, 6.5], b: [-27, 50.5, 9], ra: 2.7, rb: 2.2, col: MAIN, k: 1.5, m: 1 },
    { g: 'eye', c: [-27.5, 53, 9.4], r: [3.3, 3.7, 3.3], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'eye', a: [-31, 56, 9.6], b: [-24, 57.2, 10.4], ra: 1.2, rb: 1.9, col: DARK, k: 0.8, m: 1 },
    // huge raised pincers: merus, carpus, hammer palm, open fingers
    { g: 'claw', a: [-20, 26, 22], b: [-30, 38, 28], ra: 7, rb: 5.5, col: MAIN, k: 2.5, m: 1 },
    { g: 'claw', a: [-30, 38, 28], b: [-40, 40, 26], ra: 5.5, rb: 6.5, col: MAIN, k: 2, m: 1 },
    { g: 'claw', c: [-53, 42, 24], r: [15, 12, 9.5], rot: [0, 0, 0.25], col: MAIN, k: 2.5, m: 1 },
    { g: 'fingL', a: [-63, 35, 24], b: [-76.5, 35, 23], ra: 6, rb: 1.2, col: DARK, k: 1.6, m: 1 },
    { g: 'fingU', a: [-61, 49, 24], b: [-76.5, 43, 23], ra: 5.5, rb: 1, col: DARK, k: 1.6, m: 1 },
  );
  // six stout crab legs, two thick segments each, set wide and low; ember tips (the line's mark)
  for (const [x0, dx] of [[-10, -14], [3, 0], [16, 12]]) {
    const B = [x0, 18, 28], Kn = [x0 + dx * 0.6, 24, 41], T = [x0 + dx, 0.5, 48];
    P.push({ g: 'leg', a: B, b: Kn, ra: 7.5, rb: 6.5, col: MAIN, k: 2, m: 1 }, { g: 'leg', a: Kn, b: T, ra: 6.5, rb: 2.2, col: MAIN, k: 1.5, m: 1 });
    P.push({ g: 'leg', paint: 1, c: [T[0], 3.5, T[2]], r: [5, 4.5, 5], col: EMB, m: 1 });
  }
  // lava spilling over the crater lip in two meandering flows (one forks), laid onto the surface
  P.push(...flow([[68, 2.1], [62, 2.25], [56, 2.1], [50, 2.22], [44, 2.12], [39, 2.2]], 2.6, 1.5),
    ...flow([[56, 2.1], [50, 1.92], [44, 1.82]], 1.8, 1.1),
    ...flow([[68, 2.85], [61, 2.97], [53, 2.86], [46, 2.95]], 2.2, 1.3));
  P.push(
    // paint: ash underside, molten claw edges, ash claw tips, mouth, eyes
    { paint: 1, c: [0, 13.5, 0], r: [29, 2.8, 33], col: ASH },
    { g: 'plume', paint: 1, a: [10.5, 74, 9], b: [9.5, 90, 5], ra: 5, rb: 2.5, col: HOT },
    { g: 'tongue', paint: 1, a: [14, 80, 13], b: [15.5, 90, 10.5], ra: 2.6, rb: 1.2, col: HOT },
    { g: 'fingL', paint: 1, a: [-65, 38, 24], b: [-74.5, 36.5, 23], ra: 1.4, rb: 0.8, col: EMB, m: 1 },
    { g: 'fingU', paint: 1, a: [-64, 44.5, 24], b: [-74.5, 41.3, 23], ra: 1.4, rb: 0.8, col: EMB, m: 1 },
    { g: 'claw', paint: 1, a: [-45, 46, 32], b: [-61, 40, 31.5], ra: 1.7, rb: 1.3, col: EMB, m: 1 },
    { g: 'fingL', paint: 1, c: [-76, 35, 23], r: [2.6, 2.6, 2.6], col: ASH, m: 1 },
    { g: 'fingU', paint: 1, c: [-76, 43, 23], r: [2.6, 2.6, 2.6], col: ASH, m: 1 },
    { paint: 1, c: [-31, 20.5, 0], r: [2, 2, 5], col: DARK },
    { g: 'eyeM', paint: 1, c: [-29.6, 53, -6.9], r: [2, 2.6, 2], col: IRIS },
    { g: 'eyeM', paint: 1, c: [-30.1, 53, -6.3], r: [0.7, 2, 1.2], col: INK },
    { g: 'eye', paint: 1, c: [-29.6, 53, 11.2], r: [2.4, 2.8, 2.2], col: IRIS, m: 1 },
    { g: 'eye', paint: 1, c: [-30.3, 53, 11.8], r: [0.7, 2.2, 1.5], col: INK, m: 1 },
    { paint: 1, c: [-32.5, 27.8, 20], r: [2, 2, 2], col: ASH, m: 1 },
    { paint: 1, c: [-21.4, 27.8, 33.8], r: [2, 2, 2], col: ASH, m: 1 },
  );
  // everything but the legs belongs to the body group, which only moves in the attack clips (no entry in anim)
  for (const p of P) if (!p.g) p.g = 'body';
  // idle motion: sw(amp, lag) swings by amp with a phase lag, offset so that phase 0 is exactly the still pose
  const sw = (amp, ph = 0) => ({ amp, ph, bias: -amp * Math.sin(ph) });
  // idle: the flame plume leans and its tips flicker, the huge pincers heave in turn and snap, the eye stalks sway
  const anim = {
    plume: { piv: [10.5, 70, 0], ax: 'z', ...sw(0.12) }, tip: { piv: [8, 88, 0], ax: 'z', ...sw(0.32, -0.7), up: 'plume' },
    tongue: { piv: [12.5, 76, 5], ax: 'z', ...sw(-0.2), f: 2, up: 'plume' },
    claw: { piv: [-20, 26, 22], ax: 'z', amp: -0.07, alt: 1 },
    fingU: { piv: [-61, 49, 24], ax: 'z', amp: -0.15, alt: 1, up: 'claw' }, fingL: { piv: [-63, 35, 24], ax: 'z', amp: 0.12, alt: 1, up: 'claw' },
    eye: { piv: [-22, 32, 6.5], ax: 'z', amp: -0.1, alt: 1 }, eyeM: { piv: [-22, 32, -6.5], ax: 'z', amp: 0.1 },
  };
  // clip helper: 'push' slides the body (a tiny turn about a pivot far below = a shift along -x), the feet stay planted
  // atk: heaves both hammer pincers up, then the whole bulk lurches forward and they crash down together, the flame whipping along;
  // cast: tips the volcano at the enemy, the plume streaming forward out of the crater, both pincers flung up wide open
  const atk = {
    push: { piv: [0, -500, 0], ax: 'z', amp: 0.02 }, body: { piv: [0, 16, 0], ax: 'z', amp: 0.14, up: 'push' },
    ham: { piv: [-20, 26, 22], ax: 'z', amp: 0.33, up: 'body', d: 0.02 }, claw: { piv: [-20, 26, 22], ax: 'y', amp: -0.3, up: 'ham', d: 0.05 },
    fingU: { piv: [-61, 49, 24], ax: 'z', amp: 0.25, d: 0.07, up: 'claw' }, fingL: { piv: [-63, 35, 24], ax: 'z', amp: -0.2, d: 0.07, up: 'claw' },
    plume: { piv: [10.5, 70, 0], ax: 'z', amp: -0.35, up: 'body', d: 0.08 }, tip: { piv: [8, 88, 0], ax: 'z', amp: -0.5, d: 0.17, up: 'plume' },
    tongue: { piv: [12.5, 76, 5], ax: 'z', amp: -0.2, up: 'plume', d: 0.14 },
    eye: { piv: [-22, 32, 6.5], ax: 'z', amp: 0.2, up: 'body', d: 0.1 }, eyeM: { piv: [-22, 32, -6.5], ax: 'z', amp: 0.2, up: 'body', d: 0.1 },
  };
  const cast = {
    push: { piv: [0, -500, 0], ax: 'z', amp: -0.024 }, body: { piv: [2, 20, 0], ax: 'z', amp: 0.36, up: 'push' },
    lift: { piv: [-20, 26, 22], ax: 'z', amp: -0.64, up: 'body', d: 0.04 }, claw: { piv: [-20, 26, 22], ax: 'y', amp: 0.62, up: 'lift', d: 0.08 },
    fingU: { piv: [-61, 49, 24], ax: 'z', amp: -0.35, up: 'claw', d: 0.12 }, fingL: { piv: [-63, 35, 24], ax: 'z', amp: 0.2, up: 'claw', d: 0.12 },
    plume: { piv: [10.5, 70, 0], ax: 'z', amp: 0.5, d: 0.06, up: 'body' }, tip: { piv: [8, 88, 0], ax: 'z', amp: 0.4, d: 0.16, up: 'plume' },
    tongue: { piv: [12.5, 76, 5], ax: 'z', amp: 0.25, d: 0.11, up: 'plume' },
    eye: { piv: [-22, 32, 6.5], ax: 'z', amp: -0.2, up: 'body', d: 0.09 }, eyeM: { piv: [-22, 32, -6.5], ax: 'z', amp: -0.2, up: 'body', d: 0.09 },
  };
  globalThis.MODEL = { pad: 5, yaw: 0.62, pitch: 0.14, anim, atk, cast, span: 68, cx: -13, cy: 46, parts: P };
})();
