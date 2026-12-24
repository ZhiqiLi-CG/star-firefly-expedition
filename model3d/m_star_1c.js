// star_1c 银汉龙 — the basilisk grown into a crowned gliding lizard-dragon, caught mid-glide on a clean diagonal:
// forelimbs spread wide, each carrying one swept night-sky membrane back to the hind foot, rimmed with pale crystal;
// a big head in profile with the frill of 1b grown into a large swept crown of crystal spikes; the Milky Way (银汉)
// runs down its spine as a dark band of gold stars; a long straight tail trails a crystal spear-tip.
// Built in a body frame (forward -X, back +Y, near flank +Z) and turned to face the camera; the head is in profile.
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
  const MAIN = '#8a2f8c', DARK = '#2e1b5c', SKY = '#5a50d2', BELLY = '#ffe6f4', GOLD = '#ffd24a', CRY = '#ffeeb0', INK = '#10183a';
  // camera basis (screen right, screen up, towards the viewer)
  const sr = nrm([0.81, 0, 0.587]), su = nrm([0.082, 0.988, -0.113]), V = nrm([-0.58, 0.14, 0.8]);
  const comb = (a, b, c) => nrm(add(add(mul(sr, a), mul(su, b)), mul(V, c)));
  // body frame: head towards the upper left, back towards the viewer, near flank down-left
  const Fw = comb(-0.62, 0.72, 0.25);
  let Zw = comb(-0.68, -0.5, 0.6); Zw = nrm(sub(Zw, mul(Fw, dot(Zw, Fw))));
  const Xw = mul(Fw, -1), Yw = crs(Zw, Xw);
  const O = [12, 64, 0], SC = 0.78;
  const W = (p) => add(O, mul(add(add(mul(Xw, p[0]), mul(Yw, p[1])), mul(Zw, p[2])), SC));
  const Wd = (d) => nrm(add(add(mul(Xw, d[0]), mul(Yw, d[1])), mul(Zw, d[2])));
  const ko = (o) => Object.assign({}, o, o && o.k != null ? { k: o.k * SC } : {});
  const El = (c, r, col, o) => plate(W(c), Xw, Yw, r[0] * SC, r[1] * SC, r[2] * SC, col, ko(o));
  const Pl = (c, X, N, l, t, w, col, o) => plate(W(c), Wd(X), Wd(N), l * SC, t * SC, w * SC, col, ko(o));
  const Bn = (a, b, ra, rb, col, o) => bone(W(a), W(b), ra * SC, rb * SC, col, ko(o));
  const L = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  const geo = [], gold = [], cry = [], paints = [], wings = [];
  // torso flattened like a glider, chest, pelvis, neck
  geo.push(El([0, 0, 0], [22, 8, 11], MAIN, { k: 6 }), El([-16, 1, 0], [12, 8.5, 10.5], MAIN, { k: 6 }), El([19, 0, 0], [10, 7.5, 9], MAIN, { k: 5 }));
  geo.push(Bn([-26, 2, 0], [-40, 5, 1], 7, 6.5, MAIN, { k: 4 }));
  // big head in exact profile: its near side faces the viewer
  const HS = 1.4, Vl = [dot(V, Xw), dot(V, Yw), dot(V, Zw)];
  const HD = nrm([-1, 0.12, 0.05]), HX = mul(HD, -1), HZ = nrm(sub(Vl, mul(HD, dot(Vl, HD)))), HN = crs(HZ, HX), HC = [-50, 7, 2];
  const H = (f, n, z) => L(L(L(HC, HD, f * HS), HN, n * HS), HZ, z * HS);
  geo.push(Pl(HC, HD, HN, 12 * HS, 8.6 * HS, 9.6 * HS, MAIN, { g: 'head', k: 4 * HS }));
  geo.push(Bn(H(5, 0, 0), H(23.5, -1.6, 0), 6.2 * HS, 2.6 * HS, MAIN, { g: 'head', k: 4 * HS }));
  geo.push(Bn(H(3, -5, 0), H(19.5, -7.6, 0), 4.4 * HS, 2.1 * HS, MAIN, { g: 'jaw', k: 2.2 * HS }));
  [1, -1].forEach((s) => geo.push(Bn(H(18.5, -4.4, 2 * s), H(18.7, -7.4, 2.2 * s), 1.2 * HS, 0.2, '#ffffff', { g: 'head', k: 0.4 })));
  // straight tail and its crystal spear-tip
  const TP = [[28, 0, 0], [44, -0.5, 0.5], [60, -1, 1.5], [74, -1, 2], [86, -1, 2]], TR = [7, 5, 3.6, 2.6, 1.8];
  for (let i = 0; i < TP.length - 1; i++) geo.push(Bn(TP[i], TP[i + 1], TR[i], TR[i + 1], MAIN, { g: i < 2 ? 'tail' : 'tail2', k: i ? 2.5 : 5 }));
  const TD = nrm(sub(TP[4], TP[3]));
  cry.push(Bn(L(TP[4], TD, -2), L(TP[4], TD, 19), 3.9, 0.3, CRY, { g: 'tail2', k: 0.8 }));
  // per side: one swept wing membrane (an oval plate whose rim carries the forelimb and meets the hind foot)
  const PHI = 0.35, WA = 37, WB = 15;
  [1, -1].forEach((s) => {
    const g = s > 0 ? 'wingN' : 'wingF', o = nrm([0, s > 0 ? -0.3 : 0.4, s]), fx = [-1, 0, 0];  // banked: near wing lowered, far wing raised
    const u = nrm(add(mul(fx, Math.cos(PHI)), mul(o, Math.sin(PHI)))), v = nrm(add(mul(fx, -Math.sin(PHI)), mul(o, Math.cos(PHI))));
    const N = nrm(crs(u, v)), C = L([0, 1, 0], o, 22), P = (th) => L(L(C, u, WA * Math.cos(th)), v, WB * Math.sin(th));
    geo.push(Pl(C, u, N, WA, 0.9, WB, CRY, { g, k: 1.8 }));
    wings.push({ C, u, v, N, g });
    const sh = [-17, 0.5, 7.5 * s], el = P(-0.9), wr = P(-0.12);
    geo.push(Bn(sh, el, 4.6, 3.6, MAIN, { g, k: 2.4 }), Bn(el, wr, 3.6, 2.6, MAIN, { g, k: 1.5 }));
    gold.push(Bn(wr, L(wr, nrm(add(u, mul(v, -0.3))), 8), 1.8, 0.3, GOLD, { g, k: 0.5 }), Bn(wr, L(wr, nrm(add(u, mul(v, 0.45))), 7), 1.7, 0.3, GOLD, { g, k: 0.5 }));
    const hip = [21, -1, 6.5 * s], kn = [26, 1, 15 * s], an = P(2.45), fd = nrm(sub(an, kn));
    geo.push(Bn(hip, kn, 5, 3.6, MAIN, { g, k: 3 }), Bn(kn, an, 3.6, 2.6, MAIN, { g, k: 2 }), Pl(L(an, fd, 3.5), fd, N, 5, 1.8, 3.6, MAIN, { g, k: 1.5 }));
  });
  // crown: the frill of 1b grown into a large swept crown of crystal spikes behind the skull
  const FC = H(-6, 4.5, 0), PH = [-0.5, -0.08, 0.34, 0.76, 1.18], CL = (i) => [32, 42, 46, 40, 31][i];
  const CD = (ph, i) => nrm(add(add(mul(HN, Math.cos(ph)), mul(HX, Math.sin(ph))), mul(HZ, (i % 2 ? 0.2 : -0.12))));
  const CG = (i) => (i < 2 ? 'crownA' : i > 2 ? 'crownB' : 'head');  // the crown fans open and closed around its middle spike
  PH.forEach((ph, i) => { cry.push(Bn(FC, L(FC, CD(ph, i), CL(i)), 4.4, 0.5, CRY, { g: CG(i), k: 0.7 })); paints.push(El(L(FC, CD(ph, i), CL(i) - 3.4), [3.8, 3.8, 3.8], GOLD, { g: CG(i), paint: 1 })); });
  const hit = finder(geo), top = (p) => hit(add(W(p), mul(Yw, 60)), mul(Yw, -1));
  // narrow fierce eye on the near side of the head, heavy brow
  const HDw = Wd(HD), HNw = Wd(HN), HZw = Wd(HZ), ES = SC * 1.45;
  const Ep = hit(add(W(H(1, 2.4, 0)), mul(HZw, 60)), mul(HZw, -1));
  const eye = plate(sub(Ep, mul(HZw, 1.4 * ES)), HDw, HZw, 4.8 * ES, 2.8 * ES, 3.2 * ES, '#ffffff', { g: 'head', k: 0.6 });
  const EW = (dx, dy, dz) => add(Ep, add(add(mul(HDw, dx * ES), mul(HNw, dy * ES)), mul(HZw, dz * ES)));
  const brow = bone(EW(5.5, 2.8, -0.4), EW(-5.5, 5, -0.9), 1.6 * ES, 2.4 * ES, DARK, { g: 'head', k: 1.2 * ES });
  // pale underside and jaw; night-sky fill inside each crystal-rimmed wing
  paints.unshift(El([-6, -6.5, 0], [28, 4, 9], BELLY, { paint: 1 }), Pl(H(9, -10.4, 0), HD, HN, 10 * HS, 2.2 * HS, 5.5 * HS, BELLY, { g: 'jaw', paint: 1 }));
  wings.forEach(({ C, u, v, N, g }) => paints.push(Pl(L(C, v, -3.2), u, N, WA - 3.6, 4, WB, SKY, { g, paint: 1 })));
  // the Milky Way down the spine: a dark band strewn with gold stars; a few stars out on the wings
  const MW = [[-34, 0], [-18, 0], [-2, 0], [12, 0], [26, 0], [TP[1][0], TP[1][2]], [TP[2][0], TP[2][2]], [TP[3][0], TP[3][2]]].map(([x, z]) => top([x, 0, z]));
  const MWr = [4, 5.4, 6, 5.6, 4.6, 3.6, 2.8, 2.2];
  for (let i = 0; i < MW.length - 1; i++) if (MW[i] && MW[i + 1]) paints.push({ g: i < 4 ? undefined : i < 6 ? 'tail' : 'tail2', paint: 1, a: MW[i], b: MW[i + 1], ra: MWr[i] * SC, rb: MWr[i + 1] * SC, col: DARK });
  [[0, 0.6, 2], [1, 0.4, 2.8], [2, 0.6, 2.2], [3, 0.5, 2.8], [5, 0.4, 1.8]].forEach(([i, t, r]) => { const p = lerp(MW[i], MW[i + 1], t); paints.push({ g: i < 4 ? undefined : 'tail', paint: 1, c: p, r: [r * SC, r * SC, r * SC], col: GOLD }); });
  wings.forEach(({ C, u, v, g }) => [[10, -3, 2.4], [-9, 5, 2]].forEach(([a, b, r]) => paints.push(El(L(L(C, u, a), v, b), [r, r, r], GOLD, { g, paint: 1 }))));
  paints.push(plate(add(Ep, mul(HZw, 1.5 * ES)), HDw, HZw, 2.9 * ES, 1.8 * ES, 2.7 * ES, GOLD, { g: 'head', paint: 1 }), plate(add(add(Ep, mul(HZw, 2.1 * ES)), mul(HDw, 0.3 * ES)), HDw, HZw, 0.8 * ES, 1.4 * ES, 2.5 * ES, INK, { g: 'head', paint: 1 }));
  // idle animation: bias cancels the phase offset, so PHASE=0 is exactly the still pose
  const mo = (piv, ax, amp, ph, o) => Object.assign({ piv, ax, amp, ph: ph || 0, bias: -amp * Math.sin(ph || 0) }, o);
  // the wings beat about the body axis Xw, which is not a world axis: three chained turns about x, y, z in proportion to Xw
  const flap = (g, piv, amp) => ({ [g]: mo(piv, 'x', amp * Xw[0], 0, { up: g + 'y' }), [g + 'y']: mo(piv, 'y', amp * Xw[1], 0, { up: g + 'z' }), [g + 'z']: mo(piv, 'z', amp * Xw[2]) });
  const anim = {
    ...flap('wingN', W([0, 0.5, 7]), 0.44), ...flap('wingF', W([0, 0.5, -7]), -0.3),
    head: mo(W([-40, 5, 1]), 'z', 0.07, 0.4), jaw: mo(W(H(3, -4, 0)), 'z', 0, 0, { up: 'head' }), crownA: mo(W(FC), 'z', 0.08, 0, { up: 'head' }), crownB: mo(W(FC), 'z', -0.08, 0, { up: 'head' }),
    tail: mo(W(TP[0]), 'z', 0.13, 0.3), tail2: mo(W(TP[2]), 'z', 0.26, -0.4, { up: 'tail' }),
  };
  // one-shot clips: st = turn about a joint, shift = small translation (a turn about a very distant pivot)
  const st = (piv, ax, amp, o) => Object.assign({ piv, ax, amp }, o);
  const shift = (c, dx, dy, o) => { const l = Math.hypot(dx, dy), R = 600; return Object.assign({ piv: [c[0] - (dy / l) * R, c[1] + (dx / l) * R, 0], ax: 'z', amp: l / R }, o); };
  // clips move the whole glider ('body' = every otherwise untagged part); a wing turns about the body axis, then with the body
  const beat = (g, piv, amp) => ({ [g]: st(piv, 'x', amp * Xw[0], { up: g + 'y' }), [g + 'y']: st(piv, 'y', amp * Xw[1], { up: g + 'z' }), [g + 'z']: st(piv, 'z', amp * Xw[2], { up: 'body' }) });
  // atk: a diving strike — rears up, then the whole dragon tips over into a level dive to the front, jaws wide, crown swept back, tail lashing up behind
  const atk = {
    body: st([12, 60, 0], 'z', 0.62, { up: 'dive' }), dive: shift([12, 60, 0], -4, -5),
    head: st(W([-34, 4, 0]), 'z', -0.02, { up: 'body', d: 0.04 }), jaw: st(W(H(3, -4, 0)), 'z', 0.5, { up: 'head', d: 0.05, wind: 0.0, rebound: 0.0 }),
    crownA: st(W(FC), 'z', -0.2, { up: 'head', d: 0.08 }), crownB: st(W(FC), 'z', -0.16, { up: 'head', d: 0.15 }),
    ...beat('wingN', W([0, 0.5, 7]), -0.5), ...beat('wingF', W([0, 0.5, -7]), 0.35),
    tail: st(W(TP[0]), 'z', 0.25, { up: 'body', d: 0.06 }), tail2: st(W(TP[2]), 'z', 0.5, { up: 'tail', d: 0.15 }),
  };
  // cast: hangs upright in the air, wings flung wide, crown fanned fully open, jaws roaring to the front, tail coiled under
  const cast = {
    body: st([12, 60, 0], 'z', -0.22), head: st(W([-34, 4, 0]), 'z', 0.4, { up: 'body', d: 0.05 }), jaw: st(W(H(3, -4, 0)), 'z', 0.6, { up: 'head', d: 0.07, wind: 0.0, rebound: 0.0 }),
    crownA: st(W(FC), 'z', 0.35, { up: 'head', d: 0.07 }), crownB: st(W(FC), 'z', -0.3, { up: 'head', d: 0.13 }),
    ...beat('wingN', W([0, 0.5, 7]), 0.6), ...beat('wingF', W([0, 0.5, -7]), -0.4),
    tail: st(W(TP[0]), 'z', -0.4, { up: 'body', d: 0.05 }), tail2: st(W(TP[2]), 'z', -0.78, { up: 'tail', d: 0.15 }),
  };
  globalThis.MODEL = { pad: 2, yaw: 0.62, pitch: 0.14, span: 72, cy: 58, cx: 14, anim, atk, cast, parts: [...geo, ...cry, ...gold, eye, brow, ...paints].map((p) => (p.g ? p : Object.assign({}, p, { g: 'body' }))) };
  globalThis.MODEL_DEBUG = { headSideToViewer: dot(HZw, V), eyeFound: !!Ep };
})();
