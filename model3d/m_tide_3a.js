// tide_3a — fog-lantern ray (young): a small round ray that drifts like a parasol, banking towards the viewer;
// a glowing lure lamp dangles under its chin, glowing spots on its wings. ~60 units tall; shares span with tide_3b.
// Built in a local frame (nose -x, back +y, wings ±z), then posed by one rotation + offset (no renderer mirroring).
(function () {
  const MAIN = '#5b36cc', DARK = '#2e1c80', PALE = '#e6defe', GLOW = '#58f2da', INK = '#10183a';
  const D = Math.PI / 180;
  // ---- tiny pose kit: Euler (Rz*Ry*Rx) <-> matrix, transform parts ----
  const mat = ([ax, ay, az]) => { const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
    return [[cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx], [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx], [-sy, cy * sx, cy * cx]]; };
  const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const eul = (R) => [Math.atan2(R[2][1], R[2][2]), -Math.asin(Math.max(-1, Math.min(1, R[2][0]))), Math.atan2(R[1][0], R[0][0])];
  const pose = (parts, rot, off, sc) => { const P = mat(rot), T = (p) => [0, 1, 2].map((i) => (P[i][0] * p[0] + P[i][1] * p[1] + P[i][2] * p[2]) * sc + off[i]);
    return parts.map((q) => { const o = { ...q }; if (q.c) { o.c = T(q.c); o.r = q.r.map((v) => v * sc); o.rot = eul(mul(P, mat(q.rot || [0, 0, 0]))); }
      if (q.a) { o.a = T(q.a); o.b = T(q.b); o.ra = q.ra * sc; o.rb = q.rb * sc; } if (q.k) o.k = q.k * sc; return o; }); };
  // both sides of a part (local z mirror)
  const both = (q) => { const m = JSON.parse(JSON.stringify(q)); if (m.c) m.c[2] = -m.c[2]; if (m.a) { m.a[2] = -m.a[2]; m.b[2] = -m.b[2]; } if (m.rot) m.rot = [-m.rot[0], -m.rot[1], m.rot[2]]; if (m.g) m.g += 'R'; return [q, m]; };
  // idle motion: a group turning about piv; the bias cancels the phase offset, so phase 0 is exactly the still pose
  const sw = (piv, ax, amp, ph, o) => ({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), ...o });
  const local = [
    // body disc and head
    { c: [0, 0, 0], r: [14, 5.4, 10], col: MAIN, k: 3 },
    { c: [-10, 0.6, 0], r: [7.5, 4.6, 7.2], col: MAIN, k: 4 },
    // round wings, swept slightly back
    ...both({ g: 'wing', c: [1, 0.3, 12], r: [11, 2.4, 9], rot: [0, 0.35, 0], col: MAIN, k: 3 }),
    ...both({ g: 'wing2', c: [5, 0.6, 21], r: [8, 1.8, 7], rot: [0, 0.6, 0], col: MAIN, k: 3 }),
    // cephalic horn-lobes curling forward
    ...both({ a: [-15, 0.4, 4.6], b: [-20, -0.6, 5.6], ra: 2.2, rb: 1.3, col: MAIN, k: 1.5 }),
    // whip tail lifted behind, ending in a glowing barb
    { g: 'tail', a: [12, 0, 0], b: [26, 3, -3], ra: 2.6, rb: 1.6, col: MAIN, k: 2 },
    { g: 'tail2', a: [26, 3, -3], b: [37, 9, -8], ra: 1.6, rb: 1, col: MAIN, k: 1.4 },
    { g: 'tail3', a: [37, 9, -8], b: [44, 17, -12], ra: 1, rb: 0.7, col: MAIN, k: 1 },
    { g: 'tail3', a: [44, 17, -12], b: [49, 26, -15], ra: 2.3, rb: 0.2, col: GLOW, k: 0.6 },
    // eyes on the top-front of the head
    ...both({ c: [-13.8, 2.2, 4.4], r: [3, 2.7, 2.3], col: '#ffffff', k: 0.6 }),
    // paint: pale underside, iris, pupil, glowing wing spots
    { paint: 1, c: [0, -5.2, 0], r: [18, 2.2, 30], col: PALE },
    ...both({ paint: 1, c: [-16, 2.7, 5.1], r: [2.8, 2.6, 2.6], col: GLOW }),
    ...both({ paint: 1, c: [-16.8, 2.9, 5.4], r: [1.3, 1.5, 2], col: INK }),
    ...both({ g: 'wing', paint: 1, c: [0, 2.6, 13], r: [3, 2, 3], col: GLOW }),
    ...both({ g: 'wing2', paint: 1, c: [6, 2.2, 21], r: [2.4, 2, 2.4], col: GLOW }),
  ];
  // pose: bank the near wing down so the back faces the viewer, nose slightly up
  const ROT = [40 * D, 24 * D, -6 * D], OFF = [0, 32, 0], SC = 1.15;
  const parts = pose(local, ROT, OFF, SC);
  // the lure lamp hangs straight down from under the chin (built in world space)
  const at = (p) => pose([{ a: p, b: p, ra: 1, rb: 1 }], ROT, OFF, SC)[0].a;
  const chin = at([-12, -3, 0]);
  parts.push({ g: 'lure', a: chin, b: [chin[0] - 3, chin[1] - 9, chin[2] + 1], ra: 1.4, rb: 1.05, col: MAIN, k: 1.2 },
    { g: 'lamp', a: [chin[0] - 3, chin[1] - 9, chin[2] + 1], b: [chin[0] - 3.4, chin[1] - 13, chin[2] + 1], ra: 1.05, rb: 0.9, col: MAIN, k: 1 },
    { g: 'lamp', c: [chin[0] - 3.5, chin[1] - 16, chin[2] + 1], r: [3.2, 3.8, 3.2], col: GLOW, k: 0.8 });
  // glide: wings beat in two segments (tips late), whip tail rolls up and down in three, the lure lamp swings
  const anim = {
    wing: sw(at([1, 0, 7]), 'x', -0.24, -0.6), wing2: sw(at([4, 0.4, 16.5]), 'x', -0.2, -1.2, { up: 'wing' }),
    wingR: sw(at([1, 0, -7]), 'x', 0.24, -0.6), wing2R: sw(at([4, 0.4, -16.5]), 'x', 0.2, -1.2, { up: 'wingR' }),
    tail: sw(at([12, 0, 0]), 'z', 0.13, 0.4), tail2: sw(at([26, 3, -3]), 'z', 0.17, -0.2, { up: 'tail' }), tail3: sw(at([37, 9, -8]), 'z', 0.25, -0.8, { up: 'tail2' }),
    lure: sw(chin, 'z', 0.26, 0.3), lamp: sw([chin[0] - 3, chin[1] - 9, chin[2] + 1], 'z', 0.24, -0.4, { up: 'lure' }),
  };
  // clips: everything not tagged above rides on 'body' (the whole ray), which only turns in a clip
  parts.forEach((p) => { p.g = p.g || 'body'; });
  const st = (piv, ax, amp, up, d) => ({ piv, ax, amp, up, d });
  const J = { body: at([0, 0, 0]), wing: at([1, 0, 7]), wing2: at([4, 0.4, 16.5]), wingR: at([1, 0, -7]), wing2R: at([4, 0.4, -16.5]), tail: at([12, 0, 0]), tail2: at([26, 3, -3]), tail3: at([37, 9, -8]), lure: chin, lamp: [chin[0] - 3, chin[1] - 9, chin[2] + 1] };
  // atk: nose dips and the whip tail snaps over the back, barb first
  const atk = {
    body: st(J.body, 'z', 0.4), wing: st(J.wing, 'x', 0.22, 'body', 0.03), wing2: st(J.wing2, 'x', 0.1, 'wing', 0.11), wingR: st(J.wingR, 'x', -0.22, 'body', 0.03), wing2R: st(J.wing2R, 'x', -0.1, 'wingR', 0.11),
    tail: st(J.tail, 'z', 0.75, 'body', 0.04), tail2: st(J.tail2, 'z', 0.75, 'tail', 0.09), tail3: st(J.tail3, 'z', 0.7, 'tail2', 0.16),
    lure: st(J.lure, 'z', -0.3, 'body'), lamp: st(J.lamp, 'z', -0.3, 'lure', 0.14),
  };
  // cast: nose lifts, wings cup upward, the tail rises and the lamp is swung out in front of the face
  const cast = {
    body: st(J.body, 'z', -0.35), wing: st(J.wing, 'x', -0.14, 'body', 0.03), wing2: st(J.wing2, 'x', -0.35, 'wing', 0.12), wingR: st(J.wingR, 'x', 0.14, 'body', 0.03), wing2R: st(J.wing2R, 'x', 0.35, 'wingR', 0.12),
    tail: st(J.tail, 'z', 0.4, 'body'), tail2: st(J.tail2, 'z', 0.35, 'tail', 0.1), tail3: st(J.tail3, 'z', -0.6, 'tail2', 0.17),
    lure: st(J.lure, 'z', -1.25, 'body', 0.04), lamp: st(J.lamp, 'z', -0.5, 'lure', 0.14),
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 64, cx: 2, cy: 56, anim, atk, cast, parts };
})();
