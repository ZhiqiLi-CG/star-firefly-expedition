// tide_3b — frost-veil ray (grown 3a): a huge ray hovering with long pointed wings raised high in a V; long glowing tentacles
// trail back and down from the trailing edges of its wings, its horn-lobes have grown into swept frost horns and the lantern lure
// has grown with it. No legs. ~112 units tall; same span as tide_3a.
// Built in a local frame (nose -x, back +y, wings ±z), then posed by one rotation + offset.
(function () {
  const MAIN = '#5b36cc', DARK = '#2e1c80', PALE = '#e6defe', GLOW = '#58f2da', INK = '#10183a';
  const D = Math.PI / 180;
  const mat = ([ax, ay, az]) => { const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
    return [[cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx], [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx], [-sy, cy * sx, cy * cx]]; };
  const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const eul = (R) => [Math.atan2(R[2][1], R[2][2]), -Math.asin(Math.max(-1, Math.min(1, R[2][0]))), Math.atan2(R[1][0], R[0][0])];
  const nz = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (a, b, s) => a.map((v, i) => v + b[i] * (s == null ? 1 : s));
  // rotation whose local x is (roughly) X and local z is Z
  const axes = (X, Z) => { Z = nz(Z); X = nz(add(X, Z, -dot(X, Z))); const Y = cross(Z, X); return eul([[X[0], Y[0], Z[0]], [X[1], Y[1], Z[1]], [X[2], Y[2], Z[2]]]); };
  const pose = (parts, rot, off, sc) => { const P = mat(rot), T = (p) => [0, 1, 2].map((i) => (P[i][0] * p[0] + P[i][1] * p[1] + P[i][2] * p[2]) * sc + off[i]);
    return { T, parts: parts.map((q) => { const o = { ...q }; if (q.c) { o.c = T(q.c); o.r = q.r.map((v) => v * sc); o.rot = eul(mul(P, mat(q.rot || [0, 0, 0]))); }
      if (q.a) { o.a = T(q.a); o.b = T(q.b); o.ra = q.ra * sc; o.rb = q.rb * sc; } if (q.k) o.k = q.k * sc; return o; }) }; };
  const both = (q) => { const m = JSON.parse(JSON.stringify(q)); if (m.c) m.c[2] = -m.c[2]; if (m.a) { m.a[2] = -m.a[2]; m.b[2] = -m.b[2]; } if (m.rot) m.rot = [-m.rot[0], -m.rot[1], m.rot[2]]; if (m.g) m.g += 'R'; return [q, m]; };
  // idle motion: a group turning about piv; the bias cancels the phase offset, so phase 0 is exactly the still pose
  const sw = (piv, ax, amp, ph, o) => ({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), ...o });
  // wing geometry (+z side): root, span direction raised by the dihedral and swept back
  const ROOT = [3, 2, 10], S = nz([0.28, Math.sin(36 * D), Math.cos(36 * D)]);
  const wp = (d, back) => add(add(ROOT, S, d), [1, 0, 0], back || 0);
  const wseg = (d, back, chord, len, thick) => ({ c: wp(d, back), r: [chord, thick, len], rot: axes([1, 0, 0], S), col: MAIN, k: 7 });
  const local = [
    // body and head
    { c: [0, 0, 0], r: [23, 8, 15], col: MAIN, k: 3 },
    { c: [-17, 1.5, 0], r: [10.5, 7, 10.5], col: MAIN, k: 5 },
    // long pointed wings raised in a V
    ...both({ g: 'wing', ...wseg(11, 1.6, 24, 12, 3) }), ...both({ g: 'wing2', ...wseg(26, 0.4, 15, 11, 2.3) }), ...both({ g: 'wing2', ...wseg(40, 0, 7, 9, 1.7) }),
    // frost horns swept back from the horn-lobes
    ...both({ a: [-25, 2.5, 6.5], b: [-21, 12, 9], ra: 2.6, rb: 2, col: PALE, k: 1.5 }),
    ...both({ a: [-21, 12, 9], b: [-9, 20, 10], ra: 2, rb: 0.3, col: PALE, k: 1 }),
    // whip tail lifted behind, glowing barb
    { g: 'tail', a: [20, 1, 0], b: [38, 6, -2], ra: 3.4, rb: 2.2, col: MAIN, k: 2.5 },
    { g: 'tail2', a: [38, 6, -2], b: [54, 14, -5], ra: 2.2, rb: 1.2, col: MAIN, k: 1.6 },
    { g: 'tail2', a: [54, 14, -5], b: [62, 23, -7], ra: 3, rb: 0.3, col: GLOW, k: 0.8 },
    // eyes: narrower, with a brow
    ...both({ c: [-24.5, 3, 5.4], r: [3.4, 2.5, 2.4], col: '#ffffff', k: 0.6 }),
    ...both({ a: [-28.5, 5, 5.6], b: [-21, 6.6, 7.6], ra: 1.2, rb: 1.9, col: DARK, k: 1 }),
    // paint: underside, iris, pupil, glowing spots on wings and back
    { paint: 1, c: [0, -7.6, 0], r: [26, 2.6, 18], col: PALE },
    ...both({ paint: 1, c: [-26.6, 3.2, 6.2], r: [2.6, 2.2, 2.4], col: GLOW }),
    ...both({ paint: 1, c: [-27.4, 3.3, 6.5], r: [0.9, 1.9, 2], col: INK }),
    ...both({ g: 'wing', paint: 1, c: wp(13, 4), r: [4, 4, 4], col: GLOW }),
    ...both({ g: 'wing2', paint: 1, c: wp(29, 2), r: [3.2, 3.2, 3.2], col: GLOW }),
    { paint: 1, c: [4, 8, 0], r: [4, 3, 3.5], col: GLOW },
  ];
  const { T, parts } = pose(local, [0, 24 * D, 0], [-2, 56, 0], 1.1);
  // glide: wings beat in two segments (tips late), tail rolls up and down, tentacles ripple one after another, the lure lamp swings
  const anim = {
    wing: sw(T(ROOT), 'x', -0.26, 0), wing2: sw(T(wp(18)), 'x', -0.18, -0.6, { up: 'wing' }),
    wingR: sw(T([ROOT[0], ROOT[1], -ROOT[2]]), 'x', 0.26, 0), wing2R: sw(T([wp(18)[0], wp(18)[1], -wp(18)[2]]), 'x', 0.18, -0.6, { up: 'wingR' }),
    tail: sw(T([20, 1, 0]), 'z', 0.18, 0.4), tail2: sw(T([38, 6, -2]), 'z', 0.28, -0.3, { up: 'tail' }),
  };
  // a bundle of long tentacles streaming back from under the tail root, gently waving
  for (const [z, L, ph] of [[-7, 1, 0.4], [-3.5, 1.15, 1.6], [0, 1.25, 2.6], [3.5, 1.12, 3.7], [7, 0.95, 5]]) {
    let q = T([16, -5, z]); const pts = [q];
    for (let i = 1; i <= 4; i++) { q = add(q, [12 * L, -10 * L + Math.sin(i * 1.7 + ph) * 3, z * 0.4]); pts.push(q); }
    const n = 'tent' + z, lag = 1.2 - (z + 7) * 0.04;
    anim[n] = sw(pts[0], 'z', 0.065, lag); anim[n + 't'] = sw(pts[2], 'z', 0.14, lag - 0.8, { up: n });
    for (let i = 0; i < 4; i++) parts.push({ g: i < 2 ? n : n + 't', a: pts[i], b: pts[i + 1], ra: 2.5 - i * 0.55, rb: 2.5 - (i + 1) * 0.55 + (i === 3 ? -0.1 : 0), col: GLOW, k: 1.4 });
  }
  // the grown lure: hangs from under the chin, a bigger lamp
  const chin = T([-21, -4, 0]);
  parts.push({ g: 'lure', a: chin, b: [chin[0] - 4, chin[1] - 12, chin[2] + 1], ra: 2, rb: 1.5, col: MAIN, k: 1.5 },
    { g: 'lamp', a: [chin[0] - 4, chin[1] - 12, chin[2] + 1], b: [chin[0] - 4.6, chin[1] - 18, chin[2] + 1], ra: 1.5, rb: 1.3, col: MAIN, k: 1 },
    { g: 'lamp', c: [chin[0] - 4.8, chin[1] - 22, chin[2] + 1], r: [4.4, 5.2, 4.4], col: GLOW, k: 1 });
  anim.lure = sw(chin, 'z', 0.24, 0.3); anim.lamp = sw([chin[0] - 4, chin[1] - 12, chin[2] + 1], 'z', 0.24, -0.4, { up: 'lure' });
  // clips: everything not tagged above rides on 'body' (the whole ray), which only turns in a clip
  parts.forEach((p) => { p.g = p.g || 'body'; });
  // a strike that keeps each group's idle pivot and axis
  const st = (g, amp, up, d, ax) => ({ piv: anim[g].piv, ax: ax || anim[g].ax, amp, up, d });
  const body = (amp) => ({ piv: T([0, 0, 0]), ax: 'z', amp });
  // atk: the tail barb snaps over the back while all five tentacles sweep round under the belly to the front, wings beating down
  const atk = {
    body: body(0.22), wing: st('wing', 0.24, 'body', 0.03), wing2: st('wing2', 0.08, 'wing', 0.12), wingR: st('wingR', -0.24, 'body', 0.03), wing2R: st('wing2R', -0.08, 'wingR', 0.12),
    tail: st('tail', 1.17, 'body', 0.03), tail2: st('tail2', 1.07, 'tail', 0.1), lure: st('lure', -1.35, 'body', 0.04), lamp: st('lamp', -0.5, 'lure', 0.14),
  };
  // cast: nose up, wings flung high, tentacles flared with upturned tips, the big lamp swung out in front
  const cast = {
    body: body(-0.3), wing: st('wing', -0.3, 'body', 0.04), wing2: st('wing2', -0.4, 'wing', 0.13), wingR: st('wingR', 0.3, 'body', 0.04), wing2R: st('wing2R', 0.4, 'wingR', 0.13),
    tail: st('tail', 0.4, 'body', 0.08), tail2: st('tail2', 0.4, 'tail', 0.16), lure: st('lure', -1.05, 'body', 0.03), lamp: st('lamp', -0.5, 'lure', 0.12),
  };
  [-7, -3.5, 0, 3.5, 7].forEach((z, i) => {
    const n = 'tent' + z, e = i - 2;
    atk[n] = st(n, 2.15 - e * 0.13, 'body', 0.024 * i + 0.03, 'y'); atk[n + 't'] = st(n + 't', 0.25 + e * 0.38, n, 0.024 * i + 0.095);
    cast[n] = st(n, 0.2 - e * 0.28, 'body', 0.023 * i + 0.025); cast[n + 't'] = st(n + 't', 0.9 - e * 0.1, n, 0.023 * i + 0.09);
  });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 64, cx: 2, cy: 56, anim, atk, cast, parts };
})();
