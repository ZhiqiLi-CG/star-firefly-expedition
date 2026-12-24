// flame_1c 曜炎狐 — concept: an obsidian-glass fox whose howl lights the night sky. It stands braced and howls, head
// thrown back; its three tails fuse into one great blue-gold comet plume, a blue-gold mane runs down the neck, gold
// molten cracks glow in the glass fur. Signature: howl stance, comet plume, flame mane.
// Units: forward -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#463e64', DARK = '#2a2440', PALE = '#f2dfb4', GOLD = '#ffc43a', BLUE = '#3aa6ff', CORE = '#ffd84a', HOTW = '#effaff', IRIS = '#ffd23a', INK = '#0c0a18';
  const P = [];
  // idle: howling head and jaw, ears, comet plume whipping in lagging segments, mane tongues rippling down the neck
  const anim = { head: { piv: [-25, 80, 0], ax: 'z', amp: 0.06 }, jaw: { piv: [-32.3, 81.8, 0], ax: 'z', amp: 0.09, up: 'head' }, ear: { piv: [-23.8, 97, 6.7], ax: 'z', amp: 0.1, f: 2, ph: 0.8, up: 'head' },
    tail: { piv: [31, 53, 0], ax: 'z', amp: 0.06 }, eye: { piv: [-35.4, 92.8, 7.6], ax: 'z', amp: 0, up: 'head' } };
  // give each segment i of a tongue its own group <name><i>, turning about the segment's start, riding on the one before
  const seg = (name, i, x, y, z, amp, ph, up) => { const g = name + i; anim[g] = { piv: [x, y, z], ax: 'z', amp: amp * (1 + 0.5 * i), ph: ph - 0.7 * i, up: i ? name + (i - 1) : up }; return g; };
  // curved flame tongue made of n cone segments, bending by `bend` per segment
  const tongue = (x, y, z, a, len, r0, bend, n, name, amp, ph, up) => { let r = r0; for (let i = 0; i < n; i++) { const s = len / n, nx = x + Math.cos(a) * s, ny = y + Math.sin(a) * s, nr = i === n - 1 ? 0.3 : r0 * 0.58; P.push({ g: seg(name, i, x, y, z, amp, ph, up), a: [x, y, z], b: [nx, ny, z], ra: r, rb: nr, col: BLUE, k: i ? 0.8 : 1.4 }); x = nx; y = ny; r = nr; a += bend; } };
  P.push(
    // deep torso and chest (bulkier than the sprinter)
    { g: 'torso', c: [6, 48, 0], r: [27, 15, 13.5], rot: [0, 0, 0.14], col: MAIN, k: 4 },
    { g: 'torso', c: [-17, 55, 0], r: [16, 18, 14.2], col: MAIN, k: 8 },
    // neck and head thrown back in a howl: upper jaw raised, lower jaw open
    { g: 'neck', a: [-19, 62, 0], b: [-25, 80, 0], ra: 10, rb: 8.8, col: MAIN, k: 6 },
    { h: 1, g: 'head', c: [-28, 85, 0], r: [9.6, 8.8, 8.6], col: MAIN, k: 5 },
    { h: 1, g: 'head', a: [-34, 88, 0], b: [-50, 100, 0], ra: 5.6, rb: 2.3, col: MAIN, k: 4 },
    { h: 1, g: 'jaw', a: [-32, 81.5, 0], b: [-46, 86.5, 0], ra: 4, rb: 1.7, col: MAIN, k: 2 },
    { h: 1, g: 'head', c: [-50.5, 100.8, 0], r: [2.3, 1.8, 2], col: INK, k: 0.8 },
    // long swept ears
    { h: 1, g: 'ear', a: [-24, 94, 5.5], b: [-7, 111, 9], ra: 6.2, rb: 0.6, col: MAIN, k: 2, m: 1 },
    // fierce narrow eye under a brow ridge
    { h: 1, g: 'eye', c: [-33.5, 90.5, 6.2], r: [4.4, 2.1, 2.6], rot: [0, 0, 0.5], col: '#ffffff', k: 0.6 },
    // pale ruff on the chest
    { g: 'torso', c: [-28, 59, 0], r: [8, 12.5, 9.5], col: PALE, k: 3 },
    { g: 'torso', a: [-27, 53, 0], b: [-31, 40, 0], ra: 5, rb: 0.5, col: PALE, k: 2 },
    // fore legs, gold claws
    { g: 'armU', a: [-15, 46, 9], b: [-17, 24, 9.4], ra: 7.4, rb: 5, col: MAIN, k: 4, m: 1 },
    { g: 'armL', a: [-17, 24, 9.4], b: [-18, 4, 9.4], ra: 5, rb: 4.4, col: MAIN, k: 2, m: 1 },
    { g: 'paw', c: [-21, 3, 9.4], r: [6.6, 3, 4.6], col: DARK, k: 1.6, m: 1 },
    { g: 'paw', a: [-26, 2.4, 9.4], b: [-30.5, 0.8, 9.4], ra: 1.6, rb: 0.2, col: GOLD, k: 0.4, m: 1 },
    // hind legs
    { c: [25, 42, 8.8], r: [12.5, 17, 8], rot: [0, 0, 0.3], col: MAIN, k: 5, m: 1 },
    { a: [28, 31, 8.8], b: [35, 16, 8.8], ra: 6.6, rb: 4.6, col: MAIN, k: 3, m: 1 },
    { a: [35, 16, 8.8], b: [31, 4, 8.8], ra: 4.6, rb: 4.2, col: MAIN, k: 2, m: 1 },
    { c: [28.5, 3, 8.8], r: [6.6, 3, 4.6], col: DARK, k: 1.6, m: 1 },
    { a: [23.5, 2.4, 8.8], b: [19, 0.8, 8.8], ra: 1.6, rb: 0.2, col: GOLD, k: 0.4, m: 1 },
  );
  // three tails rising from the rump, fusing into one comet plume of blue-gold fire
  for (const z of [-4.5, 0, 4.5]) P.push({ g: 'tail', a: [31, 53, z * 0.4], b: [44, 67, z], ra: 4.4, rb: 6.4, col: MAIN, k: 2 });
  tongue(45, 69, 0, 1.12, 54, 11, -0.24, 3, 'plume', 0.1, -0.4, 'tail');
  tongue(47, 70, 4.5, 0.7, 38, 7.4, -0.3, 2, 'low', 0.13, -0.9, 'tail');
  tongue(43, 71, -4.5, 1.5, 34, 7, -0.42, 2, 'high', 0.13, 0.1, 'tail');
  // blue-gold mane along the back of the neck and shoulders
  let mi = 0;
  for (const [x, y, a, len, w] of [[-16, 90, 1.25, 20, 4.8], [-9, 80, 1.05, 19, 4.6], [-2, 70, 0.9, 16, 4.2], [6, 62, 0.75, 12, 3.6]]) { tongue(x, y, 0, a, len, w, -0.35, 2, 'mane' + mi + '_', 0.13, -0.6 * mi, mi ? undefined : 'head'); mi++; }
  P.push(
    // paint: plume core (gold then white-hot), mane cores, gold molten cracks, ear insides, open mouth glow, iris, pupil
    { g: 'plume0', paint: 1, a: [45, 70, 6], b: [52, 92, 5], ra: 6.4, rb: 3, col: CORE },
    { g: 'plume0', paint: 1, a: [46, 72, 8.4], b: [50, 84, 7.4], ra: 3.4, rb: 1.6, col: HOTW },
    { g: 'mane0_0', paint: 1, a: [-13, 88, 3.6], b: [-6, 98, 3], ra: 2.6, rb: 1, col: CORE },
    { g: 'mane1_0', paint: 1, a: [-6, 78, 3.6], b: [2, 87, 3], ra: 2.6, rb: 1, col: CORE },
    { g: 'mane2_0', paint: 1, a: [1, 69, 3.4], b: [8, 76, 3], ra: 2.2, rb: 1, col: CORE },
    { g: 'torso', paint: 1, a: [-14, 53, 14.4], b: [26, 52, 13], ra: 2.8, rb: 0.6, col: GOLD, m: 1 },
    { h: 1, g: 'ear', paint: 1, a: [-22, 96, 8.4], b: [-9, 108, 11.4], ra: 2.6, rb: 0.6, col: GOLD, m: 1 },
    { h: 1, g: 'head', paint: 1, a: [-35, 85.5, 0], b: [-46, 92, 0], ra: 2.8, rb: 1.6, col: '#ff7a2a' },
    { h: 1, g: 'eye', paint: 1, c: [-34.6, 90.4, 9.1], r: [2.6, 2.6, 2.2], col: IRIS },
    { h: 1, g: 'eye', paint: 1, c: [-35, 90.2, 9.8], r: [0.9, 2.2, 1.6], col: INK },
  );
  // the two fore legs move separately in the clips: write the mirrored copy out as its own part (far side: armUF / armLF)
  for (let i = P.length - 1; i >= 0; i--) if (/^(arm|paw)/.test(P[i].g || '')) { const p = P[i], q = JSON.parse(JSON.stringify(p)); delete p.m; delete q.m; q.g += 'F'; for (const key of ['c', 'a', 'b']) if (q[key]) q[key][2] *= -1; P.splice(i + 1, 0, q); }
  // atk: the howl snaps down into a bite — neck and head dive forward with jaws agape, the near paw rakes out, the plume lashes over the back
  const atk = { neck: { piv: [-15, 60, 0], ax: 'z', amp: 0.4 }, head: { ...anim.head, amp: 0.32, d: 0.05, up: 'neck' }, jaw: { ...anim.jaw, amp: 0.45, d: 0.06, wind: 0.0, rebound: 0.0 }, ear: { ...anim.ear, amp: -0.15, d: 0.13 }, eye: { ...anim.eye, amp: -0.7 },
    armU: { piv: [-14, 46, 9], ax: 'z', amp: -1, d: 0.02 }, armL: { piv: [-17, 24, 9.4], ax: 'z', amp: -0.25, d: 0.06, up: 'armU' }, paw: { piv: [-18, 5, 9.4], ax: 'z', amp: 0.8, d: 0.06, up: 'armL' }, tail: { ...anim.tail, amp: 0.35, d: 0.06 } };
  // cast: rears up on the hind legs, howling with the paws lifted, mane standing up and the plume fanned wide like a burning sail
  const cast = { torso: { piv: [26, 40, 0], ax: 'z', amp: -0.28 }, neck: { piv: [-15, 60, 0], ax: 'z', amp: 0.1, up: 'torso' }, head: { ...anim.head, amp: 0.05, up: 'neck', d: 0.06 }, jaw: { ...anim.jaw, amp: 0.4, d: 0.08, wind: 0.0, rebound: 0.0 }, ear: { ...anim.ear, amp: -0.3, d: 0.12 }, eye: { ...anim.eye },
    armU: { piv: [-14, 46, 9], ax: 'z', amp: -0.95, up: 'torso', d: 0.03 }, armL: { piv: [-17, 24, 9.4], ax: 'z', amp: 1.3, up: 'armU', d: 0.07 }, paw: { piv: [-18, 5, 9.4], ax: 'z', amp: 0.1, up: 'armL', d: 0.07 }, armUF: { piv: [-14, 46, -9], ax: 'z', amp: -0.7, up: 'torso', d: 0.08 }, armLF: { piv: [-17, 24, -9.4], ax: 'z', amp: 1.5, up: 'armUF', d: 0.12 }, pawF: { piv: [-18, 5, -9.4], ax: 'z', amp: 0.1, up: 'armLF', d: 0.12 }, tail: { ...anim.tail, amp: 0.45, up: 'torso', d: 0.05 } };
  const fire = (g, a, c) => { const q = anim[g], i = +g.slice(-1), up = q.up || (g === 'mane1_0' ? 'neck' : 'torso'); atk[g] = { piv: q.piv, ax: 'z', amp: a, d: 0.08 + 0.055 * i, up: up === 'torso' ? undefined : up }; cast[g] = { piv: q.piv, ax: 'z', amp: c, d: 0.07 + 0.06 * i, up }; };
  fire('plume0', 0.25, 0.1); fire('plume1', 0.3, 0.15); fire('plume2', 0.35, 0.2); fire('low0', 0.2, -0.35); fire('low1', 0.35, -0.2); fire('high0', 0.25, 0.4); fire('high1', 0.35, 0.3);
  for (let i = 0; i < 4; i++) { fire(`mane${i}_0`, -0.2, 0.35); fire(`mane${i}_1`, -0.2, 0.3); }
  // bigger head: scale the head parts about the top of the neck
  const HP = [-25, 80, 0], HS = 1.22;
  for (const p of P) if (p.h) { delete p.h; for (const key of ['c', 'a', 'b']) if (p[key]) p[key] = p[key].map((v, i) => HP[i] + (v - HP[i]) * HS); if (p.r) p.r = p.r.map((v) => v * HS); if (p.ra != null) { p.ra *= HS; p.rb *= HS; } p.k = (p.k == null ? 3 : p.k) * HS; }
  // stage size: scale the whole model (feet stay on y = 0)
  const SC = 1.05; for (const p of P) { for (const key of ['c', 'r', 'a', 'b']) if (p[key]) p[key] = p[key].map((v) => v * SC); if (p.ra != null) { p.ra *= SC; p.rb *= SC; } p.k = (p.k == null ? 3 : p.k) * SC; }
  // bias = -amp*sin(ph): phase lags without changing the still pose at phase 0
  for (const C of [atk, cast]) for (const q of Object.values(C)) q.piv = q.piv.map((v) => v * SC);
  for (const q of Object.values(anim)) { q.bias = -q.amp * Math.sin(q.ph || 0); q.piv = q.piv.map((v) => v * SC); }
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 80, cy: 62, cx: 16, anim, atk, cast, parts: P };  // same span/cy as flame_1a / flame_1b
})();
