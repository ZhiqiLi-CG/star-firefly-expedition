// moss_3b 荆棘狂狼 — the thorn lizard grown into an upright bramble warlord (~108 units), leaning into a charge on its
// hind legs with the heavy armoured tail as a third leg; its leaf ridge has grown into big flared armour plates
// with gold thorns down the spine and on the shoulders; three huge scythe claws on each hand held forward; a crest of leaf spikes.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  // --- surface-placed plates (scales/armour): position from a surface point, orientation from its normal ---
  const N = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const euler = (X, Y, Z) => [Math.atan2(Y[2], Z[2]), -Math.asin(Math.max(-1, Math.min(1, X[2]))), Math.atan2(X[1], X[0])];
  // plate on surface point P, outward normal n, overlap direction t (the free edge points along t and lifts by `lift`)
  const plate = (P, n, t, size, lift, col, m, thick) => {
    n = N(n); const d = dot(t, n); t = N([t[0] - d * n[0], t[1] - d * n[1], t[2] - d * n[2]]);
    const cl = Math.cos(lift), sl = Math.sin(lift);
    const X = N([t[0] * cl + n[0] * sl, t[1] * cl + n[1] * sl, t[2] * cl + n[2] * sl]), Y = N([n[0] * cl - t[0] * sl, n[1] * cl - t[1] * sl, n[2] * cl - t[2] * sl]), Z = cross(X, Y);
    const th = size * (thick || 0.26), c = [0, 1, 2].map((i) => P[i] + n[i] * th * 0.8 + X[i] * size * 0.35);
    return { c, r: [size, th, size * 0.8], rot: euler(X, Y, Z), col, k: 0.5, m: m ? 1 : 0, _X: X, _Y: Y };
  };
  const rotZ = (v, q) => [v[0] * Math.cos(q) - v[1] * Math.sin(q), v[0] * Math.sin(q) + v[1] * Math.cos(q), v[2]];
  // point on an ellipsoid lying along x: xl in [-1,1] along the body, phi round it (0 = top, + towards the viewer); t = rearward
  const onEllX = (C, R, q, xl, phi) => { const s = Math.sqrt(Math.max(0, 1 - xl * xl)), lp = [R[0] * xl, R[1] * s * Math.cos(phi), R[2] * s * Math.sin(phi)], ln = [xl / R[0], (s * Math.cos(phi)) / R[1], (s * Math.sin(phi)) / R[2]]; const P = rotZ(lp, q); return [[P[0] + C[0], P[1] + C[1], P[2] + C[2]], rotZ(ln, q), rotZ([1, 0, 0], q)]; };
  // point on an upright ellipsoid: yl in [-1,1] up the body, phi round it (0 = back/+x, + towards the viewer); t = downward
  const onEllY = (C, R, q, yl, phi) => { const s = Math.sqrt(Math.max(0, 1 - yl * yl)), lp = [R[0] * s * Math.cos(phi), R[1] * yl, R[2] * s * Math.sin(phi)], ln = [(s * Math.cos(phi)) / R[0], yl / R[1], (s * Math.sin(phi)) / R[2]]; const P = rotZ(lp, q); return [[P[0] + C[0], P[1] + C[1], P[2] + C[2]], rotZ(ln, q), rotZ([0, -1, 0], q)]; };
  // point on a round cone a→b at fraction s, phi round it (0 = top, + towards the viewer); t = along the cone
  const onCone = (a, b, ra, rb, s, phi) => { const dv = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = N(dv), u = N([-t[1] * t[0], 1 - t[1] * t[1], -t[1] * t[2]]), w = cross(t, u), n = [0, 1, 2].map((i) => u[i] * Math.cos(phi) + w[i] * Math.sin(phi)), r = ra + (rb - ra) * s; return [[0, 1, 2].map((i) => a[i] + dv[i] * s + n[i] * r), n, t]; };
  const strip = (p) => { const q = { ...p }; delete q._X; delete q._Y; return q; };
  // thorn growing from a plate's free edge
  const thornOf = (p, len, ra, col, up) => { const X = p._X, Y = p._Y, a = [0, 1, 2].map((i) => p.c[i] + X[i] * p.r[0] * 0.75), dir = N([0, 1, 2].map((i) => X[i] * 0.55 + Y[i] * (up == null ? 0.85 : up))); return { a, b: [0, 1, 2].map((i) => a[i] + dir[i] * len), ra, rb: 0.3, col, k: 0.5, m: p.m }; };
  const SKIN = '#b8743e', SKIND = '#7c4a22', BELLY = '#f4dcb6', LEAF = '#45a843', LEAFD = '#2b7a35', GOLD = '#ffcf4a', CLAW = '#fff0d0', INK = '#10183a', MOUTH = '#c8325e';
  const TC = [2, 56, 0], TR = [17, 27, 15], TQ = 0.25, SC = [-6, 76, 0], SR = [14, 13, 13];
  const TL1 = [[12, 40, 0], [30, 20, 0], 11, 8], TL2 = [[30, 20, 0], [48, 9, 0], 8, 5.6], TL3 = [[48, 9, 0], [64, 7, 0], 5.6, 3];
  const plates = [], thorns = []; // everything above the hips is tagged 'torso' (moves only in the clips); spine thorns 'spike0..3'
  // flared back armour: spine row with gold thorns, flank rows
  for (const [yl, s, th] of [[0.78, 8.4, 1], [0.42, 10, 1], [0.05, 10.4, 1], [-0.32, 10, 1], [-0.66, 9, 0]]) { const p = plate(...onEllY(TC, TR, TQ, yl, 0), s, 0.55, LEAF); plates.push({ g: 'torso', ...p }); if (th) thorns.push({ g: 'spike' + thorns.length, ...thornOf(p, 15, 3, GOLD, 1.2) }); }
  for (const [yl, s] of [[0.5, 7.4], [0.12, 7.8], [-0.26, 7.4]]) plates.push({ g: 'torso', ...plate(...onEllY(TC, TR, TQ, yl, 0.95), s, 0.45, LEAFD, 1) });
  // one shoulder plate with a thorn
  { const p = plate(...onEllX(SC, SR, 0, 0.15, 1.0), 7.6, 0.6, LEAF, 1); thorns.push({ g: 'torso', ...thornOf(p, 10, 2.4, GOLD, 0.8) }); plates.push({ g: 'torso', ...p }); }
  // tail armour
  for (const [T, s, z, g] of [[TL1, 0.3, 9.4, 'tail'], [TL1, 0.8, 8.6, 'tail'], [TL2, 0.35, 7.6, 'tail2'], [TL2, 0.85, 6.4, 'tail2'], [TL3, 0.5, 5, 'tail3']]) plates.push({ g, ...plate(...onCone(...T, s, 0), z, 0.4, LEAF) });
  // (the flank pair is written out as two plates instead of m: 1, so both sides swing the same way as the tail)
  for (const [T, s, z, g] of [[TL1, 0.55, 8, 'tail'], [TL2, 0.6, 6.4, 'tail2']]) { const p = plate(...onCone(...T, s, 1.05), z, 0.4, LEAFD); plates.push({ g, ...p }, { g, ...p, c: [p.c[0], p.c[1], -p.c[2]], rot: [-p.rot[0], -p.rot[1], p.rot[2]] }); }
  // idle motion: turn about piv; bias cancels the phase offset, so phase 0 is exactly the still pose
  const sway = (piv, ax, amp, ph, f, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  // one-shot clips: every group follows the strike curve (wind back -0.4, snap to +1, ease back); d = delay
  const hit = (piv, ax, amp, up, d) => ({ piv, ax, amp, d: d || 0, up });
  const spikes = (amp) => Object.fromEntries(thorns.slice(0, 4).map((t, i) => ['spike' + i, hit(t.a, 'z', amp, 'torso', 0.04 + 0.045 * i)]));
  globalThis.MODEL = { pad: 6, yaw: 0.62, pitch: 0.14, span: 64, cy: 56, cx: 12,
    // pivots are given before the forward lean and get it with the parts (see the end of the file)
    anim: { head: sway([-10, 84, 0], 'z', 0.09, 0), crest: sway([-15, 97, 0], 'z', 0.16, 0.7, 1, 'head'),
      arm: { piv: [-8, 74, 11], ax: 'z', amp: 0.1, alt: 1 }, fore: { piv: [-15, 60, 13], ax: 'z', amp: 0.16, alt: 1, up: 'arm' }, claw: { piv: [-28, 55.5, 12], ax: 'z', amp: 0.22, alt: 1, up: 'fore' },
      tail: sway(TL1[0], 'y', 0.12, 0), tail2: sway(TL2[0], 'y', 0.16, -0.5, 1, 'tail'), tail3: sway(TL3[0], 'y', 0.26, -0.9, 1, 'tail2'),
      jaw: { piv: [-19, 86, 0], ax: 'z', amp: 0, up: 'head' } },
    // atk: the hatchling's rake grown up — the whole torso drives forward and both scythe hands, cocked back, thrust out
    atk: { torso: hit([10, 38, 0], 'z', 0.11), armIn: hit([-8, 74, 11], 'y', -0.2, 'torso', 0.01), arm: hit([-8, 74, 11], 'z', -1.05, 'armIn', 0.01), fore: hit([-15, 60, 13], 'z', 0.55, 'arm', 0.05), claw: hit([-28, 55.5, 12], 'z', 0.35, 'fore', 0.08),
      head: hit([-10, 84, 0], 'z', -0.2, 'torso', 0.02), crest: hit([-15, 97, 0], 'z', -0.25, 'head', 0.13), jaw: hit([-19, 86, 0], 'z', 0.45, 'head'), ...spikes(-0.18),
      tail: hit(TL1[0], 'y', -0.2), tail2: hit(TL2[0], 'y', -0.3, 'tail', 0.1), tail3: hit(TL3[0], 'y', -0.4, 'tail2', 0.17) },
    // cast: rears back and roars at the sky, arms flung wide, spine thorns bristling and the armoured tail heaved up
    cast: { torso: hit([10, 38, 0], 'z', -0.2), armOut: hit([-8, 74, 11], 'y', 0.75, 'torso'), arm: hit([-8, 74, 11], 'z', -1.2, 'armOut', 0.03), fore: hit([-15, 60, 13], 'y', 0.6, 'arm', 0.07), claw: hit([-28, 55.5, 12], 'z', 0.18, 'fore', 0.13),
      head: hit([-10, 84, 0], 'z', -0.25, 'torso', 0.05), crest: hit([-15, 97, 0], 'z', 0.5, 'head', 0.11), jaw: hit([-19, 86, 0], 'z', 0.6, 'head'), ...spikes(0.6),
      tail: hit(TL1[0], 'z', 0), tail2: hit(TL2[0], 'z', 0.25, 'tail', 0.09), tail3: hit(TL3[0], 'z', 0.7, 'tail2', 0.16) }, parts: [
    // hind legs: big thighs, shins, long feet with claws
    { c: [10, 32, 9], r: [11, 15, 8], rot: [0, 0, 0.25], col: SKIN, k: 5, m: 1 },
    { a: [12, 22, 9.5], b: [6, 7, 10], ra: 6.4, rb: 4.6, col: SKIN, k: 3, m: 1 },
    { c: [0, 3.4, 10], r: [9.5, 3.4, 5.6], col: SKIND, k: 2, m: 1 },
    { a: [-8, 3, 8], b: [-14, 0.8, 8], ra: 1.6, rb: 0.3, col: CLAW, k: 0.4, m: 1 },
    { a: [-8, 3, 12], b: [-14, 0.8, 12], ra: 1.6, rb: 0.3, col: CLAW, k: 0.4, m: 1 },
    // upright torso, shoulders, head, snout
    { g: 'torso', c: TC, r: TR, rot: [0, 0, TQ], col: SKIN, k: 6 },
    { g: 'torso', c: SC, r: SR, col: SKIN, k: 6 },
    { g: 'head', c: [-17, 91, 0], r: [11.5, 8.6, 9.2], rot: [0, 0, -0.18], col: SKIN, k: 5 },
    { g: 'head', c: [-30, 87.5, 0], r: [10, 5.8, 7.6], rot: [0, 0, -0.18], col: SKIN, k: 3.5 },
    // lower jaw, hidden inside the snout until a clip opens it
    { g: 'jaw', c: [-29, 85.2, 0], r: [9, 2.2, 5.4], rot: [0, 0, -0.18], col: SKIN, k: 0.5 },
    // narrow confident eyes under a brow ridge
    { g: 'head', c: [-21.5, 93.5, 5.8], r: [3.9, 2.8, 2.4], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-27.5, 95.4, 6.2], b: [-15, 98, 7.2], ra: 1.1, rb: 1.8, col: SKIND, k: 0.5, m: 1 },
    // arms held forward, scythe claws
    { g: 'arm', a: [-8, 74, 11], b: [-15, 60, 13], ra: 5.8, rb: 4.4, col: SKIN, k: 4, m: 1 },
    { g: 'fore', a: [-15, 60, 13], b: [-26, 56, 12], ra: 5, rb: 4, col: SKIN, k: 2.5, m: 1 },
    { g: 'fore', c: [-28, 55.5, 12], r: [3.8, 3.6, 3.2], col: SKIND, k: 2, m: 1 },
    { g: 'claw', a: [-30, 58, 10.4], b: [-44, 45, 10], ra: 2.3, rb: 0.3, col: CLAW, k: 0.5, m: 1 },
    { g: 'claw', a: [-31, 56, 12], b: [-46, 47, 12.4], ra: 2.3, rb: 0.3, col: CLAW, k: 0.5, m: 1 },
    { g: 'claw', a: [-30, 55, 13.8], b: [-42, 42, 14.2], ra: 2.3, rb: 0.3, col: CLAW, k: 0.5, m: 1 },
    // heavy tail resting on the ground behind
    { g: 'tail', a: TL1[0], b: TL1[1], ra: TL1[2], rb: TL1[3], col: SKIN, k: 5 },
    { g: 'tail2', a: TL2[0], b: TL2[1], ra: TL2[2], rb: TL2[3], col: SKIN, k: 3 },
    { g: 'tail3', a: TL3[0], b: TL3[1], ra: TL3[2], rb: TL3[3], col: SKIN, k: 2.5 },
    // flared leaf-scale armour, gold thorns, crest of leaf spikes on the head
    ...plates.map(strip), ...thorns,
    { g: 'crest', a: [-18, 98, 0], b: [-3, 113, 0], ra: 2.8, rb: 0.4, col: LEAF, k: 0.8 },
    { g: 'crest', a: [-14, 97, 4], b: [3, 106, 7.5], ra: 2.3, rb: 0.4, col: LEAFD, k: 0.8, m: 1 },
    // paint: pale belly and throat, iris, pupil, nose, mouth
    { g: 'torso', paint: 1, c: [-10, 56, 0], r: [8, 24, 10], rot: [0, 0, 0.25], col: BELLY },
    { g: 'head', paint: 1, c: [-28, 82.9, 0], r: [9.5, 2.4, 4], rot: [0, 0, -0.18], col: MOUTH }, // palate, covered by the closed jaw
    { g: 'jaw', paint: 1, c: [-27, 83, 0], r: [13, 3.6, 7.4], rot: [0, 0, -0.18], col: BELLY },
    { g: 'jaw', paint: 1, c: [-28, 87, 0], r: [7.4, 1.5, 5], rot: [0, 0, -0.18], col: MOUTH },
    { g: 'head', paint: 1, c: [-22.6, 93.4, 7.6], r: [2.5, 2.6, 1.6], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-23, 93.4, 8.2], r: [0.8, 2.2, 1.4], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-39.6, 88.6, 2.4], r: [1.1, 0.8, 1], col: INK, m: 1 },
    { g: 'head', paint: 1, a: [-39.6, 85.4, 2.4], b: [-18, 86.6, 8.6], ra: 0.6, rb: 0.6, col: INK, m: 1 },
  ] };
  // lean the upper body forward into a charge (shear above the hips; legs and tail stay planted)
  const lean = (v) => v && (v[1] > 40 ? [v[0] - (v[1] - 40) * 0.26, v[1] - (v[1] - 40) * 0.05, v[2]] : v);
  for (const clip of ['anim', 'atk', 'cast']) for (const g of Object.values(globalThis.MODEL[clip])) g.piv = lean(g.piv);
  globalThis.MODEL.parts = globalThis.MODEL.parts.map((q) => ({ ...q, c: lean(q.c), a: lean(q.a), b: lean(q.b) }));
})();
