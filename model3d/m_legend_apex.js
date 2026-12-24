// legend_apex 周天蛟 — a very long ivory serpent threaded through three great brass rings that it carries around itself like
// an armillary sphere. The rings are graduated (light and dark degrees) and carry star-lamps; the brow bears a sextant arc.
// Limbless. In idle the ring axes travel round a cone, so the rings keep rolling; in the cast all three line up at the enemy.
// Units: forward is -x, y up (ground 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const IVORY = '#f3ead6', NIGHT = '#27305f', BRASS = '#f5bf45', DARK = '#7d4a2a', RED = '#e4513b', LAMP = '#8ff3ff', GLOW = '#ffffff', INK = '#141a38';
  const add = (a, b, s) => a.map((v, i) => v + b[i] * (s == null ? 1 : s)), sub = (a, b) => a.map((v, i) => v - b[i]);
  const nrm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const parts = [], anim = {}, C = [12, 66, 0];
  const cone = (a, b, ra, rb, col, o) => parts.push(Object.assign({ a, b, ra, rb, col, k: 1 }, o));
  const ball = (c, r, col, o) => parts.push(Object.assign({ c, r: Array.isArray(r) ? r : [r, r, r], col, k: 0.6 }, o));

  // ---- body: one long line that climbs through the middle of the rings ----
  const P = [[86, 62, -34], [84, 38, -22], [66, 16, -2], [40, 6, 18], [8, 10, 30], [-14, 26, 20], [-14, 46, 2], [4, 62, -12], [26, 76, -16], [40, 94, -4], [32, 114, 12], [10, 124, 16], [-14, 119, 9], [-34, 108, 2], [-46, 101, 0]];
  const cr = (t) => { const i = Math.min(P.length - 2, Math.floor(t)), u = t - i, g = (k) => P[Math.max(0, Math.min(P.length - 1, k))]; const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return [0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u * u * u)); };
  const N = 20, at = (i) => cr((i / N) * (P.length - 1)), rad = (i) => { const u = i / N; return u < 0.55 ? 2.2 + 6.4 * Math.pow(u / 0.55, 0.8) : 8.6 - 1.4 * (u - 0.55) / 0.45; };
  const seg = (i) => (i < 4 ? 't2' : i < 8 ? 't1' : i > 15 ? 'neck' : 'body');
  for (let i = 0; i < N; i++) cone(at(i), at(i + 1), rad(i), rad(i + 1), IVORY, { g: seg(i), k: 1 });
  // night-blue back: the dorsal direction is carried along the line from head to tail, so the stripe never jumps sides
  let U = [0, 1, 0];
  for (let i = N; i > 0; i -= 2) {
    const a = at(i), b = at(Math.max(0, i - 2)), T = nrm(sub(b, a)); if (i <= 10) U = [-0.55, -0.45, 0.75]; // the line twists inside the rings and shows its back again below
    const d = U[0] * T[0] + U[1] * T[1] + U[2] * T[2]; U = nrm(add(U, T, -d));
    const r = rad(i - 1), w = i <= 10 ? 1.16 : 0.72; cone(add(a, U, r), add(b, U, r), i === 10 ? 0.5 : r * w, i === 12 ? 0.5 : r * w, NIGHT, { g: seg(i - 1), paint: 1 });
  }
  anim.neck = { piv: at(16), ax: 'z', amp: 0.05, ph: 0.4 }; anim.t1 = { piv: at(8), ax: 'y', amp: 0.12, ph: 0 }; anim.t2 = { piv: at(4), ax: 'x', amp: 0.2, ph: -0.8, up: 't1' };
  // tail: a pair of dividers — two long points
  cone(at(0), [74, 86, -38], 2.4, 0.5, RED, { g: 't2', k: 1 }); cone(at(0), [98, 84, -40], 2.4, 0.5, RED, { g: 't2', k: 1 });

  const h0 = parts.length;
  // ---- head: long flat muzzle, sextant arc over the brow, two long whiskers ----
  const H = { g: 'head' }; anim.head = { piv: [-38, 101, 0], ax: 'z', amp: 0.07, ph: -0.3, up: 'neck' };
  parts.push({ g: 'head', c: [-43, 99, 0], r: [14, 9.5, 10], rot: [0, 0, 0.15], col: IVORY, k: 4 });
  cone([-50, 97, 0], [-73, 90, 0], 7, 4.4, IVORY, { ...H, k: 4 });
  cone([-46, 91.5, 0], [-67, 84.5, 0], 4.4, 2.8, IVORY, { g: 'jaw', k: 1.2 }); anim.jaw = { piv: [-44, 92, 0], ax: 'z', amp: 0.04, ph: 0, up: 'head' };
  cone([-40, 109, 0], [-74, 95.2, 0], 5, 2.4, NIGHT, { ...H, paint: 1 });
  ball([-49, 101.5, 7.4], [6.4, 5.4, 3.8], GLOW, { ...H, k: 0.5, rot: [0, 0.25, 0.25], m: 1 });
  ball([-50.4, 101.2, 9.8], [3.6, 4.6, 2.8], RED, { ...H, paint: 1, m: 1 });
  ball([-50.8, 101.2, 10.6], [1.6, 3.7, 2.4], INK, { ...H, paint: 1, m: 1 });
  cone([-57, 105, 6.4], [-41, 108.2, 8], 1.4, 2.4, NIGHT, { ...H, k: 0.5, m: 1 });
  cone([-70, 90.5, 3.6], [-82, 78, 15], 2, 1.5, RED, { g: 'wh', k: 0.6, m: 1 }); cone([-82, 78, 15], [-70, 58, 24], 1.5, 0.4, RED, { g: 'wh', k: 0.6, m: 1 });
  anim.wh = { piv: [-70, 90, 3.6], ax: 'z', amp: 0.16, ph: 0.8, up: 'head' };
  // sextant: arc from brow to nape, one index arm
  const S = [-36, 103, 0], sp = (a, r) => [S[0] + Math.cos(a) * r, S[1] + Math.sin(a) * r, 0];
  parts.push({ g: 'head', c: sp(1.12, 21), r: [17, 19, 1.8], rot: [0, 0, 1.12], col: RED, k: 0.4 });
  for (let i = 0; i < 4; i++) { const a0 = 0.42 + i * 0.35, a1 = a0 + 0.35; cone(sp(a0, 37), sp(a1, 37), 2.5, 2.5, i % 2 ? DARK : BRASS, { ...H, k: 0.3 }); }
  cone(S, sp(1.82, 37), 3, 1.8, BRASS, { ...H, k: 0.6 });
  cone(S, sp(1.12, 46), 2.2, 1.2, BRASS, { g: 'arm', k: 0.6 }); anim.arm = { piv: S, ax: 'z', amp: 0.3, ph: 0, up: 'head' };

  // the whole head rides at the end of the body line
  const HD = [-6, 0, 0], done = new Set(); parts.slice(h0).forEach((p) => { ['a', 'b', 'c'].forEach((k) => { if (p[k]) p[k] = add(p[k], HD); }); });
  ['head', 'jaw', 'wh', 'arm'].forEach((g) => { if (!done.has(anim[g].piv)) { done.add(anim[g].piv); anim[g].piv = add(anim[g].piv, HD); } });

  // ---- three rings: normal n, radius R, n segments, lamps at given angles ----
  const ring = (g, n, R, cnt, w, axes, amp, lamps) => {
    n = nrm(n); const u = nrm(crs(n, Math.abs(n[2]) > 0.8 ? [0, 1, 0] : [0, 0, 1])), v = crs(n, u), q = (a) => add(add(C, u, Math.cos(a) * R), v, Math.sin(a) * R);
    for (let i = 0; i < cnt; i++) cone(q((i / cnt) * 6.28319), q(((i + 1) / cnt) * 6.28319), w, w, i % 2 ? DARK : BRASS, { g, k: 0.25 });
    lamps.forEach((a) => { ball(q(a), w * 2, LAMP, { g, k: 0.4 }); });
    // the ring's axis travels round a cone: a sine about one axis, a cosine about the other
    anim[g] = { piv: C, ax: axes[0], amp, ph: 0, up: g + 'b' }; anim[g + 'b'] = { piv: C, ax: axes[1], amp, ph: 1.5708, bias: -amp };
  };
  ring('ra', [-0.35, 0.85, 0.4], 64, 14, 2.8, ['x', 'z'], 0.16, [0.6, 2.5, 4.6]);
  ring('rb', [0.35, 0, 0.94], 52, 11, 2.4, ['y', 'x'], 0.24, [2.4, 5.4]);
  ring('rc', [-0.75, 0.66, 0], 38, 10, 2.1, ['z', 'x'], 0.32, [5.2]);

  const J = (g, ax, amp, d, up) => ({ piv: anim[g].piv, ax, amp, d: d || 0, up: up === undefined ? anim[g].up : up }), BP = C;
  // atk: the long body snaps forward, tail points lash over, the rings whirl
  const atk = { body: { piv: BP, ax: 'z', amp: 0.2 }, neck: J('neck', 'z', 0.3, 0.02, 'body'), head: J('head', 'z', -0.2, 0.03), jaw: J('jaw', 'z', 0.35, 0.03), wh: J('wh', 'z', -0.5, 0.05), arm: J('arm', 'z', 0.5),
    t1: J('t1', 'z', -0.3, 0, 'body'), t2: J('t2', 'z', -0.5, 0.03), ra: J('ra', 'z', 0.9, 0, null), rb: J('rb', 'y', 1.1, 0.03, null), rc: J('rc', 'z', -1.2, 0.05, null) };
  // cast: the three rings turn until every axis points at the enemy, one sight in front of the lifted head
  const cast = { neck: J('neck', 'z', -0.22, 0, null), head: J('head', 'z', 0.12, 0.02), jaw: J('jaw', 'z', 0.5, 0.05), wh: J('wh', 'z', -0.6, 0.04), arm: J('arm', 'z', -0.6),
    t1: J('t1', 'z', 0.2, 0, null), t2: J('t2', 'z', 0.35, 0.03), ra: J('ra', 'z', 1.18, 0, null), rb: J('rb', 'y', 1.2, 0.02, null), rc: J('rc', 'z', 0.72, 0.04, null) };
  parts.forEach((p) => { p.g = p.g || 'body'; });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 104, cx: 6, cy: 72, anim, atk, cast, parts };
})();
