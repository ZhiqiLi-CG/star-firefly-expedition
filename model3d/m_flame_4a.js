// flame_4a 熔脉幼崽 — young of flame_4x (≈60 units): a big-headed basalt whelp on all fours. The guardian's signs are all there but unfinished:
// three small ember frill lobes instead of five, horn nubs instead of a crown, hair-thin magma veins, a short perky tail with a candle flame.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Same span/cx/cy as flame_4x.
(function () {
  const MAIN = '#5c2c36', DARK = '#2b1d24', ARMOR = '#3a3442', BELLY = '#e0b080', BAND = '#b8835a', MOLT = '#ff4e1a', FRILL = '#ff9a2e', GOLD = '#ffd24a', INK = '#10183a';
  const nz = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const orient = (d, n) => { const y = cross(n, d); return [Math.atan2(y[2], n[2]), -Math.asin(d[2]), Math.atan2(d[1], d[0])]; };
  // frill plane as on the adult: normal faces forward, directions d(th) = UP cos th + z sin th
  const FA = 2.7, FC = [4, 42, 0], NRM = [Math.cos(FA), Math.sin(FA), 0], UP = [Math.sin(FA), -Math.cos(FA), 0];
  const dir = (th) => [UP[0] * Math.cos(th), UP[1] * Math.cos(th), Math.sin(th)];
  const at = (d, r) => FC.map((x, i) => x + d[i] * r);
  const lobe = (g, th, r, m) => { const d = dir(th); return { g, c: at(d, r), r: [11.5, 10, 1.6], rot: orient(nz(d), NRM), col: FRILL, k: 1.4, m }; };
  const rib = (th, m) => { const d = dir(th); const f = (v) => v.map((x, i) => x + NRM[i] * 1.6); return { g: 'frillS', paint: 1, a: f(at(d, 13)), b: f(at(d, 21.5)), ra: 1.15, rb: 0.8, col: DARK, m }; };
  const claws = (g, x, y, z) => [-2.2, 1, 4.2].map((dz) => ({ g, a: [x, y, z + dz - 1], b: [x - 3.6, y - 1.3, z + dz * 1.1 - 1], ra: 1.5, rb: 0.5, col: GOLD, k: 0.4, m: 1 }));
  const sw = (piv, ax, amp, ph, o) => ({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), ...o });
  const both = (q) => [q, { ...q, a: [q.a[0], q.a[1], -q.a[2]], b: [q.b[0], q.b[1], -q.b[2]] }];
  const NECK = [6, 34, 0], TAIL = [41, 26, 0];
  // idle: head bobs, frill flutters, short tail wags fast with the flame flickering
  const anim = {
    head: sw(NECK, 'z', 0.08, 0), frill: sw(FC, 'z', 0.14, -0.4, { up: 'head' }), frillS: sw(FC, 'y', -0.2, -0.4, { up: 'head' }),
    tail: sw(TAIL, 'y', 0.35, -0.5), flame: sw([60, 37, 0], 'z', -0.22, 0.3, { f: 2, up: 'tail' }),
    jaw: { piv: [-7, 35, 0], ax: 'z', amp: 0, up: 'head' }, // moves in the clips only
  };
  const st = (g, amp, up, d, ax) => ({ piv: anim[g].piv, ax: ax || anim[g].ax, amp, up, d });
  const HIP = [34, 20, 0], SHO = [11, 22, 8];
  // atk: springs up on its hind legs and rakes with both front paws, jaws snapping
  const atk = {
    torso: { piv: HIP, ax: 'z', amp: -0.36 }, head: st('head', 0.16, 'torso', 0.04), jaw: st('jaw', 0.5, 'head', 0.05), frill: st('frill', -0.12, 'head', 0.09), frillS: st('frillS', -0.2, 'head', 0.13),
    paw: { piv: SHO, ax: 'z', amp: -0.7, up: 'torso' }, fore: { piv: [12, 11, 8.5], ax: 'z', amp: -0.55, up: 'paw', d: 0.05 },
    foot: { piv: [9.5, 4.2, 8.5], ax: 'z', amp: 1.55, up: 'fore', d: 0.05 }, // foot keeps the soles level
    tail: st('tail', -0.4, undefined, 0.05, 'z'), flame: st('flame', -0.4, 'tail', 0.14),
  };
  // cast: plants its feet, throws the head up and roars, frill flared, tail flame high
  const cast = {
    torso: { piv: HIP, ax: 'z', amp: -0.085 }, paw: { piv: SHO, ax: 'z', amp: 0.12, up: 'torso' },
    head: st('head', -0.23, 'torso', 0.04), jaw: st('jaw', 0.6, 'head', 0.07), frill: st('frill', -0.21, 'head', 0.09), frillS: st('frillS', 0.28, 'head', 0.14),
    tail: st('tail', 0.38, undefined, 0.06, 'z'), flame: st('flame', -0.25, 'tail', 0.15),
  };
  // the head and all it carries is modelled at size 1 and enlarged about the neck (a whelp's head is big)
  const S = 1.13, HEAD = { head: 1, jaw: 1, frill: 1, frillS: 1 }, grow = (v) => v && v.map((x, i) => NECK[i] + (x - NECK[i]) * S - (i === 1 ? 1 : 0));
  const big = (q) => !HEAD[q.g] ? q : q.c ? { ...q, c: grow(q.c), r: q.r.map((x) => x * S) } : { ...q, a: grow(q.a), b: grow(q.b), ra: q.ra * S, rb: q.rb * S };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 74, cx: 24, cy: 66, anim, atk, cast, parts: [
    // rump, barrel, chest, neck
    { c: [33, 23, 0], r: [11, 10.5, 9.8], col: MAIN, k: 5 },
    { g: 'torso', a: [27, 23, 0], b: [14, 24.5, 0], ra: 9.5, rb: 10, col: MAIN, k: 6 },
    { g: 'torso', a: [12, 27, 0], b: [3, 36, 0], ra: 8.5, rb: 8, col: MAIN, k: 5 },
    // head: round skull, short blunt snout, jaw
    { g: 'head', c: [-5, 43, 0], r: [14, 12, 13], col: MAIN, k: 3 },
    { g: 'head', a: [-13, 39.5, 0], b: [-21, 38, 0], ra: 7.6, rb: 5.6, col: MAIN, k: 4 },
    { g: 'jaw', c: [-13, 34.5, 0], r: [9.5, 3.6, 6.5], rot: [0, 0, -0.1], col: MAIN, k: 2.5 },
    // horn nubs
    { g: 'head', a: [-9, 53, 0], b: [-5, 59.5, 0], ra: 3.4, rb: 1.1, col: GOLD, k: 0.8 },
    { g: 'head', a: [-4, 52.3, 8], b: [-0.5, 57, 11.5], ra: 2.6, rb: 0.9, col: GOLD, k: 0.8, m: 1 },
    // eyes + short brows
    { g: 'head', c: [-12, 43.6, 8.8], r: [5.4, 5.8, 3.6], col: '#ffffff', k: 0.5, m: 1 },
    { g: 'head', a: [-18, 49, 7.6], b: [-8.5, 51, 9.8], ra: 1, rb: 1.7, col: DARK, k: 0.8, m: 1 },
    { g: 'head', a: [-19, 35.5, 5], b: [-19.4, 32.4, 5.4], ra: 1.3, rb: 0.4, col: '#ffffff', k: 0.3, m: 1 }, // milk fang
    // ember frill: three small lobes with a dark rib in each
    lobe('frill', 0, 11.5), lobe('frillS', 1.35, 15.5, 1),
    { g: 'head', c: at(NRM, 0.5), r: [2, 13, 14.5], rot: [0, 0, FA], col: MOLT, k: 1 },
    { ...rib(0), g: 'frill' }, rib(1.35, 1),
    // front legs
    { g: 'paw', a: [11, 22, 7.5], b: [12, 11, 8.5], ra: 5.6, rb: 4.4, col: MAIN, k: 3, m: 1 },
    { g: 'fore', a: [12, 11, 8.5], b: [9.5, 4.2, 8.5], ra: 4.3, rb: 4, col: ARMOR, k: 1.5, m: 1 },
    { g: 'foot', c: [6.5, 3.4, 8.5], r: [6.2, 3.5, 5], col: ARMOR, k: 2, m: 1 },
    ...claws('foot', 2, 2.4, 8.5),
    // hind legs
    { c: [34, 18, 8], r: [8.5, 10.5, 6], rot: [0, 0, 0.25], col: MAIN, k: 1.6, m: 1 },
    { a: [37, 12, 9.4], b: [40, 7.5, 9.4], ra: 4.6, rb: 3.4, col: ARMOR, k: 1.5, m: 1 },
    { c: [34, 3.4, 9], r: [6.8, 3.5, 5], col: ARMOR, k: 2, m: 1 },
    ...claws(undefined, 29, 2.4, 9),
    // short tail held up, candle flame at the tip
    { g: 'tail', a: [40, 26, 0], b: [51, 29, 0], ra: 7, rb: 4.6, col: MAIN, k: 5 },
    { g: 'tail', a: [51, 29, 0], b: [60, 36, 0], ra: 4.6, rb: 2.8, col: MAIN, k: 3 },
    { g: 'flame', a: [61, 38, 0], b: [63, 55, 0], ra: 5, rb: 0.6, col: FRILL, k: 1.5 },
    ...both({ g: 'flame', a: [61, 38, 1.5], b: [70, 46, 3], ra: 3, rb: 0.5, col: MOLT, k: 1.2 }),
    // paint
    { g: 'torso', paint: 1, c: [3, 24, 0], r: [8, 10, 7], rot: [0, 0, -0.5], col: BELLY },
    { g: 'torso', paint: 1, c: [2, 23, 0], r: [9, 1, 8], rot: [0, 0, 0.3], col: BAND },
    { g: 'jaw', paint: 1, c: [-13, 32, 0], r: [10, 2.4, 6], rot: [0, 0, -0.1], col: BELLY },
    { g: 'jaw', paint: 1, c: [-14, 36.6, 0], r: [8.5, 2.2, 4.6], col: MOLT }, // mouth, hidden until the jaws open
    { g: 'head', paint: 1, c: [-15, 34.6, 0], r: [7, 2, 4.2], col: MOLT },
    { g: 'head', paint: 1, c: [-25.5, 40.6, 2.4], r: [1.4, 0.9, 1], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-13.6, 43.2, 11.4], r: [3.9, 4.4, 2.8], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-14.3, 43.2, 12], r: [1.6, 3.4, 2.6], col: INK, m: 1 },
    { g: 'head', paint: 1, a: [-9, 36.5, 11], b: [-4, 37.5, 12.5], ra: 1, rb: 1, col: MOLT, m: 1 },
    { g: 'torso', paint: 1, a: [17, 31, 7.5], b: [23, 22, 9.8], ra: 1.1, rb: 0.8, col: MOLT, m: 1 },
    { paint: 1, a: [31, 24, 13], b: [35, 15, 14], ra: 1.1, rb: 0.8, col: MOLT, m: 1 },
    ...both({ g: 'tail', paint: 1, a: [43, 31, 4.8], b: [53, 33, 3.2], ra: 1.1, rb: 0.9, col: MOLT }),
  ].map(big) };
})();
