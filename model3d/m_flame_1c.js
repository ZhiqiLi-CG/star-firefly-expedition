// flame_1c 曜炎狐 — concept: an obsidian-glass fox whose howl lights the night sky. It stands braced and howls, head
// thrown back; its three tails fuse into one great blue-gold comet plume, a blue-gold mane runs down the neck, gold
// molten cracks glow in the glass fur. Signature: howl stance, comet plume, flame mane.
// Units: forward -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#463e64', DARK = '#2a2440', PALE = '#f2dfb4', GOLD = '#ffc43a', BLUE = '#3aa6ff', CORE = '#ffd84a', HOTW = '#effaff', IRIS = '#ffd23a', INK = '#0c0a18';
  const P = [];
  // curved flame tongue made of n cone segments, bending by `bend` per segment
  const tongue = (x, y, z, a, len, r0, bend, n) => { let r = r0; for (let i = 0; i < n; i++) { const s = len / n, nx = x + Math.cos(a) * s, ny = y + Math.sin(a) * s, nr = i === n - 1 ? 0.3 : r0 * 0.58; P.push({ a: [x, y, z], b: [nx, ny, z], ra: r, rb: nr, col: BLUE, k: i ? 0.8 : 1.4 }); x = nx; y = ny; r = nr; a += bend; } };
  P.push(
    // deep torso and chest (bulkier than the sprinter)
    { c: [6, 48, 0], r: [27, 15, 13.5], rot: [0, 0, 0.14], col: MAIN, k: 4 },
    { c: [-17, 55, 0], r: [16, 18, 14.2], col: MAIN, k: 8 },
    // neck and head thrown back in a howl: upper jaw raised, lower jaw open
    { a: [-19, 62, 0], b: [-25, 80, 0], ra: 10, rb: 8.8, col: MAIN, k: 6 },
    { h: 1, c: [-28, 85, 0], r: [9.6, 8.8, 8.6], col: MAIN, k: 5 },
    { h: 1, a: [-34, 88, 0], b: [-50, 100, 0], ra: 5.6, rb: 2.3, col: MAIN, k: 4 },
    { h: 1, a: [-32, 81.5, 0], b: [-46, 86.5, 0], ra: 4, rb: 1.7, col: MAIN, k: 2 },
    { h: 1, c: [-50.5, 100.8, 0], r: [2.3, 1.8, 2], col: INK, k: 0.8 },
    // long swept ears
    { h: 1, a: [-24, 94, 5.5], b: [-7, 111, 9], ra: 6.2, rb: 0.6, col: MAIN, k: 2, m: 1 },
    // fierce narrow eye under a brow ridge
    { h: 1, c: [-33.5, 90.5, 6.2], r: [4.4, 2.1, 2.6], rot: [0, 0, 0.5], col: '#ffffff', k: 0.6 },
    // pale ruff on the chest
    { c: [-28, 59, 0], r: [8, 12.5, 9.5], col: PALE, k: 3 },
    { a: [-27, 53, 0], b: [-31, 40, 0], ra: 5, rb: 0.5, col: PALE, k: 2 },
    // fore legs, gold claws
    { a: [-15, 46, 9], b: [-17, 24, 9.4], ra: 7.4, rb: 5, col: MAIN, k: 4, m: 1 },
    { a: [-17, 24, 9.4], b: [-18, 4, 9.4], ra: 5, rb: 4.4, col: MAIN, k: 2, m: 1 },
    { c: [-21, 3, 9.4], r: [6.6, 3, 4.6], col: DARK, k: 1.6, m: 1 },
    { a: [-26, 2.4, 9.4], b: [-30.5, 0.8, 9.4], ra: 1.6, rb: 0.2, col: GOLD, k: 0.4, m: 1 },
    // hind legs
    { c: [25, 42, 8.8], r: [12.5, 17, 8], rot: [0, 0, 0.3], col: MAIN, k: 5, m: 1 },
    { a: [28, 31, 8.8], b: [35, 16, 8.8], ra: 6.6, rb: 4.6, col: MAIN, k: 3, m: 1 },
    { a: [35, 16, 8.8], b: [31, 4, 8.8], ra: 4.6, rb: 4.2, col: MAIN, k: 2, m: 1 },
    { c: [28.5, 3, 8.8], r: [6.6, 3, 4.6], col: DARK, k: 1.6, m: 1 },
    { a: [23.5, 2.4, 8.8], b: [19, 0.8, 8.8], ra: 1.6, rb: 0.2, col: GOLD, k: 0.4, m: 1 },
  );
  // three tails rising from the rump, fusing into one comet plume of blue-gold fire
  for (const z of [-4.5, 0, 4.5]) P.push({ a: [31, 53, z * 0.4], b: [44, 67, z], ra: 4.4, rb: 6.4, col: MAIN, k: 2 });
  tongue(45, 69, 0, 1.12, 54, 11, -0.24, 3);
  tongue(47, 70, 4.5, 0.7, 38, 7.4, -0.3, 2);
  tongue(43, 71, -4.5, 1.5, 34, 7, -0.42, 2);
  // blue-gold mane along the back of the neck and shoulders
  for (const [x, y, a, len, w] of [[-16, 90, 1.25, 20, 4.8], [-9, 80, 1.05, 19, 4.6], [-2, 70, 0.9, 16, 4.2], [6, 62, 0.75, 12, 3.6]]) tongue(x, y, 0, a, len, w, -0.35, 2);
  P.push(
    // paint: plume core (gold then white-hot), mane cores, gold molten cracks, ear insides, open mouth glow, iris, pupil
    { paint: 1, a: [45, 70, 6], b: [52, 92, 5], ra: 6.4, rb: 3, col: CORE },
    { paint: 1, a: [46, 72, 8.4], b: [50, 84, 7.4], ra: 3.4, rb: 1.6, col: HOTW },
    { paint: 1, a: [-13, 88, 3.6], b: [-6, 98, 3], ra: 2.6, rb: 1, col: CORE },
    { paint: 1, a: [-6, 78, 3.6], b: [2, 87, 3], ra: 2.6, rb: 1, col: CORE },
    { paint: 1, a: [1, 69, 3.4], b: [8, 76, 3], ra: 2.2, rb: 1, col: CORE },
    { paint: 1, a: [-14, 53, 14.4], b: [26, 52, 13], ra: 2.8, rb: 0.6, col: GOLD, m: 1 },
    { h: 1, paint: 1, a: [-22, 96, 8.4], b: [-9, 108, 11.4], ra: 2.6, rb: 0.6, col: GOLD, m: 1 },
    { h: 1, paint: 1, a: [-35, 85.5, 0], b: [-46, 92, 0], ra: 2.8, rb: 1.6, col: '#ff7a2a' },
    { h: 1, paint: 1, c: [-34.6, 90.4, 9.1], r: [2.6, 2.6, 2.2], col: IRIS },
    { h: 1, paint: 1, c: [-35, 90.2, 9.8], r: [0.9, 2.2, 1.6], col: INK },
  );
  // bigger head: scale the head parts about the top of the neck
  const HP = [-25, 80, 0], HS = 1.22;
  for (const p of P) if (p.h) { delete p.h; for (const key of ['c', 'a', 'b']) if (p[key]) p[key] = p[key].map((v, i) => HP[i] + (v - HP[i]) * HS); if (p.r) p.r = p.r.map((v) => v * HS); if (p.ra != null) { p.ra *= HS; p.rb *= HS; } p.k = (p.k == null ? 3 : p.k) * HS; }
  // stage size: scale the whole model (feet stay on y = 0)
  const SC = 1.05; for (const p of P) { for (const key of ['c', 'r', 'a', 'b']) if (p[key]) p[key] = p[key].map((v) => v * SC); if (p.ra != null) { p.ra *= SC; p.rb *= SC; } p.k = (p.k == null ? 3 : p.k) * SC; }
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 80, cy: 62, cx: 16, parts: P };  // same span/cy as flame_1a / flame_1b
})();
