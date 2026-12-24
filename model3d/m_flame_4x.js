// flame_4x 赤脉熔王 — guardian of 炽岩星 (≈130 units): a towering frilled drake-king of dark basalt. Signature features: a molten
// frill of five lobes ribbed with black rock fanned behind its head, a crown of three gold-tipped horns, and red magma veins that run
// over chest, thighs and tail to the flame at its tip. Stone belly in strata bands.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#5c2c36', DARK = '#2b1d24', ARMOR = '#3a3442', BELLY = '#e0b080', BAND = '#b8835a', MOLT = '#ff4e1a', FRILL = '#ff9a2e', GOLD = '#ffd24a', INK = '#10183a';
  const nz = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const orient = (d, n) => { const y = cross(n, d); return [Math.atan2(y[2], n[2]), -Math.asin(d[2]), Math.atan2(d[1], d[0])]; };
  // frill plane: normal (cos FA, sin FA, 0) faces forward; directions in it d(th) = UP cos th + z sin th
  const FA = 2.6, FC = [-20, 103, 0], NRM = [Math.cos(FA), Math.sin(FA), 0], UP = [Math.sin(FA), -Math.cos(FA), 0];
  const dir = (th) => [UP[0] * Math.cos(th), UP[1] * Math.cos(th), Math.sin(th)];
  const at = (d, r) => FC.map((x, i) => x + d[i] * r);
  const lobe = (th, m) => { const d = dir(th); return { c: at(d, 16), r: [17, 11.5, 1.6], rot: orient(nz(d), NRM), col: FRILL, k: 1.6, m }; };
  const rib = (th, m) => { const d = dir(th); return { a: at(d, 7), b: at(d, 29), ra: 1.8, rb: 0.6, col: DARK, k: 0.8, m }; };
  const claws = (x, y, z, dx, dy) => [-2.6, 0, 2.6].map((dz) => ({ a: [x, y, z + dz], b: [x + dx, y + dy, z + dz * 1.2], ra: 1.9, rb: 0.4, col: GOLD, k: 0.5, m: 1 }));
  // idle motion: a group turning about piv; the bias cancels the phase offset, so phase 0 is exactly the still pose
  const sw = (piv, ax, amp, ph, o) => ({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), ...o });
  const tag = (g, q) => ({ g, ...q });
  // explicit z-mirrored pair for parts that ride on a central group (renderer copies would turn the other way)
  const both = (q) => [q, { ...q, a: [q.a[0], q.a[1], -q.a[2]], b: [q.b[0], q.b[1], -q.b[2]] }];
  // idle: head nods, the frill flares open and shut, forearms flex in turn, the tail swings with its flame flickering twice as fast
  const anim = {
    head: sw([-24, 104, 0], 'z', 0.07, 0), frill: sw(FC, 'z', 0.16, -0.4, { up: 'head' }), frillS: sw(FC, 'y', -0.2, -0.4, { up: 'head' }),
    arm: sw([-18, 64, 15], 'z', 0.12, 0, { alt: 1 }),
    tail: sw([30, 56, 0], 'y', 0.16, -0.7), tail2: sw([72, 34, 0], 'y', 0.26, -1.2, { up: 'tail' }), flame: sw([94, 20, 0], 'z', -0.2, 0.3, { f: 2, up: 'tail2' }),
    jaw: { piv: [-31, 102, 0], ax: 'z', amp: 0, up: 'head' }, // moves in the clips only
  };
  // clips: 'torso' (chest, neck, shoulders) turns on the hips, head and arms ride on it; legs stay planted
  const st = (g, amp, up, d, ax) => ({ piv: anim[g].piv, ax: ax || anim[g].ax, amp, up, d });
  const HIP = [10, 60, 0], SHO = [-12, 78, 11];
  // atk: rears back, then drops its crowned head and rakes both gold claws out in front, one after the other, the tail whipping round behind
  const atk = {
    torso: { piv: HIP, ax: 'z', amp: 0.12 }, head: st('head', 0.32, 'torso', 0.04), jaw: st('jaw', 0.55, 'head', 0.06), frill: st('frill', -0.15, 'head', 0.1), frillS: st('frillS', -0.45, 'head', 0.14),
    upper: { piv: SHO, ax: 'z', amp: -1.0, up: 'torso', alt: 1, d: 0.02 }, arm: { ...st('arm', 1.25, 'upper', 0.02), alt: 1, d: 0.07 },
    tail: st('tail', 0.25, undefined, 0.05), tail2: st('tail2', 0.25, 'tail', 0.12), flame: st('flame', -0.5, 'tail2', 0.19),
  };
  // cast: leans back and roars upward with jaws wide, frill flared, arms flung open, burning tail raised
  const cast = {
    torso: { piv: HIP, ax: 'z', amp: -0.2 }, head: st('head', -0.22, 'torso', 0.05), jaw: st('jaw', 0.6, 'head', 0.07), frill: st('frill', 0.12, 'head', 0.08), frillS: st('frillS', 0.35, 'head', 0.13),
    upper: { piv: SHO, ax: 'x', amp: -1.0, up: 'torso', d: 0.03 }, arm: st('arm', -0.6, 'upper', 0.08),
    tail: st('tail', 0.4, undefined, 0.05, 'z'), tail2: st('tail2', 0.5, 'tail', 0.11, 'z'), flame: st('flame', 0.3, 'tail2', 0.17),
  };
  globalThis.MODEL = { pad: 2, yaw: 0.62, pitch: 0.14, span: 74, cx: 24, cy: 66, anim, atk, cast, parts: [
    // hips, torso rising forward, chest, neck, head (skull, long snout, jaw)
    { c: [16, 56, 0], r: [16, 15, 14], col: MAIN, k: 5 },
    { g: 'torso', c: [0, 68, 0], r: [24, 15.5, 14.5], rot: [0, 0, -0.6], col: MAIN, k: 6 },
    { g: 'torso', c: [-12, 80, 0], r: [14, 16, 14], col: MAIN, k: 8 },
    { g: 'torso', a: [-16, 88, 0], b: [-24, 104, 0], ra: 10, rb: 7.5, col: MAIN, k: 6 },
    { g: 'head', c: [-30, 110, 0], r: [12, 9, 9.5], col: MAIN, k: 4 },
    { g: 'head', a: [-36, 108, 0], b: [-57, 103, 0], ra: 7.5, rb: 4.6, col: MAIN, k: 4 },
    { g: 'jaw', c: [-43, 100.5, 0], r: [13, 4, 6.5], rot: [0, 0, -0.12], col: MAIN, k: 3 },
    // crown of three horns
    { g: 'head', a: [-27, 117, 0], b: [-17, 133, 0], ra: 4.4, rb: 0.6, col: GOLD, k: 1.4 },
    { g: 'head', a: [-31, 116, 5], b: [-19, 128, 12.5], ra: 3.6, rb: 0.5, col: GOLD, k: 1.4, m: 1 },
    // eyes + heavy brow ridges
    { g: 'head', c: [-39, 111, 6.2], r: [4.3, 3.1, 2.7], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-46, 112.2, 6.8], b: [-31, 116.6, 8.4], ra: 2.1, rb: 3, col: DARK, k: 1.2, m: 1 },
    // molten frill: five lobes, molten core, dark ribs
    tag('frill', lobe(0, 0)), tag('frillS', lobe(0.95, 1)), tag('frillS', lobe(1.95, 1)),
    { g: 'head', c: at(NRM, 1), r: [2.4, 15, 15], rot: [0, 0, FA], col: MOLT, k: 1.2 },
    tag('frillS', rib(0.66, 1)), tag('frillS', rib(1.32, 1)), tag('frillS', rib(1.98, 1)),
    // basalt shoulder plates
    { g: 'torso', c: [-12, 82, 11], r: [10, 7, 4], rot: [0.35, 0, -0.3], col: ARMOR, k: 1.2, m: 1 },
    // arms: upper, forearm, hand, gold claws
    { g: 'upper', a: [-12, 78, 11], b: [-18, 64, 15], ra: 6.2, rb: 4.6, col: MAIN, k: 4, m: 1 },
    { g: 'arm', a: [-18, 64, 15], b: [-33, 62, 14], ra: 4.6, rb: 3.6, col: MAIN, k: 2.5, m: 1 },
    { g: 'arm', c: [-36, 61.5, 14], r: [4.6, 3.6, 4.2], col: MAIN, k: 2, m: 1 },
    ...claws(-39.5, 61.5, 14, -6, -5).map((q) => tag('arm', q)),
    // legs: thigh, shin back to the hock, basalt metatarsus and foot, gold claws
    { c: [18, 46, 12], r: [13, 17, 8.5], rot: [0, 0, 0.25], col: MAIN, k: 6, m: 1 },
    { a: [20, 34, 12.5], b: [29, 17, 13], ra: 7.5, rb: 5.2, col: MAIN, k: 3, m: 1 },
    { a: [29, 17, 13], b: [23, 4.5, 13], ra: 5.2, rb: 4.6, col: ARMOR, k: 2.5, m: 1 },
    { c: [17, 3.8, 13], r: [9.5, 4, 6.5], col: ARMOR, k: 2.5, m: 1 },
    ...claws(10, 3.2, 13, -6.5, -2.4),
    // tail + flame at the tip
    { g: 'tail', a: [30, 56, 0], b: [52, 48, 0], ra: 12, rb: 8, col: MAIN, k: 6 },
    { g: 'tail', a: [52, 48, 0], b: [72, 34, 0], ra: 8, rb: 5.4, col: MAIN, k: 4 },
    { g: 'tail2', a: [72, 34, 0], b: [86, 23, 0], ra: 5.4, rb: 3.4, col: MAIN, k: 3 },
    { g: 'tail2', a: [86, 23, 0], b: [95, 20, 0], ra: 3.4, rb: 2.2, col: MAIN, k: 2.5 },
    { g: 'flame', a: [94, 20, 0], b: [100, 42, 0], ra: 6, rb: 0.6, col: FRILL, k: 2.5 },
    ...both({ g: 'flame', a: [94, 20, 2], b: [107, 32, 4], ra: 4, rb: 0.5, col: MOLT, k: 1.6 }),
    // paint: stone belly with strata bands, under-jaw, molten mouth, nostrils, eyes, magma veins, crown tips, flame base
    { g: 'torso', paint: 1, c: [-11, 62, 0], r: [26, 8, 15], rot: [0, 0, -0.87], col: BELLY },
    { g: 'torso', paint: 1, c: [-20, 75, 0], r: [1.3, 10, 15], rot: [0, 0, -0.87], col: BAND },
    { g: 'torso', paint: 1, c: [-14, 67.5, 0], r: [1.3, 10, 15], rot: [0, 0, -0.87], col: BAND },
    { g: 'torso', paint: 1, c: [-8, 60.5, 0], r: [1.3, 10, 15], rot: [0, 0, -0.87], col: BAND },
    { g: 'jaw', paint: 1, c: [-42, 98, 0], r: [13, 2.5, 6], rot: [0, 0, -0.12], col: BELLY },
    { g: 'head', paint: 1, a: [-55, 102.6, 3], b: [-37, 104.4, 6.6], ra: 0.9, rb: 1.2, col: MOLT, m: 1 },
    { g: 'jaw', paint: 1, c: [-43, 102, 0], r: [11, 2.5, 4.5], col: MOLT }, // molten mouth, hidden until the jaws open
    { g: 'head', paint: 1, c: [-46, 100.5, 0], r: [9, 2.5, 4], col: MOLT },
    { g: 'head', paint: 1, c: [-56, 106.4, 2.4], r: [1.2, 0.9, 1], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-40.3, 111, 8.4], r: [2.7, 2.6, 1.8], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-40.7, 111, 9.1], r: [0.8, 2.1, 1.4], col: INK, m: 1 },
    { g: 'torso', paint: 1, a: [-2, 84, 12.5], b: [10, 64, 13.5], ra: 1.6, rb: 1.2, col: MOLT, m: 1 },
    { paint: 1, a: [14, 56, 17], b: [22, 38, 19.5], ra: 1.6, rb: 1.2, col: MOLT, m: 1 },
    ...both({ g: 'tail', paint: 1, a: [40, 59.5, 7.2], b: [70, 39.4, 4], ra: 1.9, rb: 1.4, col: MOLT }),
    { g: 'flame', paint: 1, c: [95, 22, 0], r: [5, 5, 5], col: GOLD },
  ] };
})();
