// moss_2b 菇影 — the spore-serpent grown into a true snake: coiled on the ground in a stacked spiral, a short S-neck
// lifting the flat wedge head just above the coil, narrow gold eyes and a forked tongue, and the crown sprout grown
// into a wide parasol cap that shades it (glowing teal spots). Teal chevrons on the coils, two spore-mushrooms
// on the tail tip that pokes out of the coil at the back.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const MAIN = '#6a38b2', DARK = '#45207c', BELLY = '#ecdcff', CAP = '#5a2a9c', GILL = '#dcc6f7', GLOW = '#5ff0cc', GOLD = '#ffd04a', INK = '#10183a', MOUTH = '#c8325e';
  const OX = 6, TH0 = -0.5;
  const at = (th, rc, y) => [OX + rc * Math.cos(th), y, rc * Math.sin(th)];
  // centreline: raised tail tip behind → lower turn on the ground → upper turn stacked on it → S-neck → head
  const L = [[48, 15, 2], [38, 8, -7]], R = [1.8, 4.6];
  for (let i = 0; i <= 10; i++) { const u = i / 10; L.push(at(TH0 + u * 2 * Math.PI, 19, 7.6)); R.push(5.6 + 2 * Math.min(1, u * 3)); }
  for (let i = 1; i <= 6; i++) { const u = i / 6; L.push(at(TH0 + 2 * Math.PI + u * (3 * Math.PI - TH0 - 2 * Math.PI), 18 - 6 * u, 7.6 + 13 * Math.min(1, u * 1.6))); R.push(7.4 - 0.6 * u); }
  const NECK0 = L.length - 1;
  L.push([-1, 32, 0], [-3, 42, 0], [-9, 50, 0], [-18, 54, 0]); R.push(7.2, 7, 6.6, 6.2);
  // moving segments: tail tip (two steps) and the S-neck (two steps)
  const G = { 0: 'tail2', 1: 'tail', [NECK0]: 'neck', [NECK0 + 1]: 'neck', [NECK0 + 2]: 'neck2', [NECK0 + 3]: 'neck2' };
  const JAW = [-29, 53, 0]; // jaw hinge
  const body = [];
  for (let i = 0; i < L.length - 1; i++) body.push({ g: G[i], a: L[i], b: L[i + 1], ra: R[i], rb: R[i + 1], col: i < 1 ? DARK : MAIN, k: i >= NECK0 ? 3 : 1.4 });
  // teal chevrons on the near, outer side of the coils (V pointing along the direction of travel)
  const chev = [];
  for (const [th, rc, y, r] of [[0.7, 19, 7.6, 7.6], [1.5, 19, 7.6, 7.6], [2.3, 19, 7.6, 7.6], [2 * Math.PI + 1.0, 15.4, 19.5, 7.1], [2 * Math.PI + 1.8, 14, 20.6, 7]]) {
    const n = [Math.cos(th), 0, Math.sin(th)], t = [-Math.sin(th), 0, Math.cos(th)], c = at(th, rc + r, y);
    const v = [c[0] + t[0] * 1.6, c[1], c[2] + t[2] * 1.6];
    for (const s of [1, -1]) chev.push({ paint: 1, a: [c[0] - t[0] * 1.6 - n[0] * 0.4, y + s * 2.6, c[2] - t[2] * 1.6 - n[2] * 0.4], b: v, ra: 1.2, rb: 1.2, col: GLOW });
  }
  // idle motion: turn about piv; bias cancels the phase offset, so phase 0 is exactly the still pose
  const sway = (piv, ax, amp, ph, f, up) => ({ piv, ax, amp, ph, f, up, bias: -amp * Math.sin(ph) });
  // one-shot clips: every group follows the strike curve (wind back -0.4, snap to +1, ease back); d = delay
  const hit = (piv, ax, amp, up, d) => ({ piv, ax, amp, d: d || 0, up });
  globalThis.MODEL = { yaw: 0.62, pitch: 0.16, span: 66, cy: 58, cx: 2,
    anim: { neck: sway(L[NECK0], 'z', 0.08, 0), neck2: sway([-3, 42, 0], 'z', 0.08, -0.4, 1, 'neck'), head: sway([-18, 54, 0], 'z', 0.08, -0.8, 1, 'neck2'),
      cap: sway([-22, 62, 0], 'z', -0.1, -0.8, 1, 'head'), tongue: sway([-45, 51.6, 0], 'z', 0.3, 0.8, 2, 'head'),
      tail: sway(L[2], 'y', 0.2, 0), tail2: sway(L[1], 'y', 0.45, -0.6, 1, 'tail'),
      jaw: { piv: JAW, ax: 'z', amp: 0, up: 'head' } },
    // atk: coil-and-lunge bite — the S-neck draws back, then shoots out low with the jaws open
    atk: { neck: hit(L[NECK0], 'z', 0.68), neck2: hit([-3, 42, 0], 'z', 0.3, 'neck', 0.04), head: hit([-18, 54, 0], 'z', -0.65, 'neck2', 0.07), jaw: hit(JAW, 'z', 0.5, 'head', 0.03),
      cap: hit([-22, 62, 0], 'z', -0.25, 'head', 0.14), tongue: hit([-45, 51.6, 0], 'z', -0.2, 'jaw', 0.11),
      tail: hit(L[2], 'y', -0.3, undefined, 0.07), tail2: hit(L[1], 'y', -0.5, 'tail', 0.17) },
    // cast: rears up tall and hisses, parasol tipped back so the gills face the enemy, rattling tail raised
    cast: { neck: hit(L[NECK0], 'z', -0.2), neck2: hit([-3, 42, 0], 'z', -0.3, 'neck', 0.05), head: hit([-18, 54, 0], 'z', 0.15, 'neck2', 0.08), jaw: hit(JAW, 'z', 0.65, 'head'),
      cap: hit([-22, 62, 0], 'z', -0.55, 'head', 0.14), tongue: hit([-45, 51.6, 0], 'z', -0.3, 'jaw', 0.12),
      tail: hit(L[2], 'z', 0.5, undefined, 0.06), tail2: hit(L[1], 'z', 0.6, 'tail', 0.15) }, parts: [
    ...body,
    // tail-tip spore mushrooms
    { g: 'tail2', c: [48.4, 18, 2], r: [1.8, 3, 1.8], col: GLOW, k: 1 },
    { g: 'tail2', c: [48.4, 21.2, 2], r: [4.4, 2, 4.4], col: CAP, k: 0.8 },
    { g: 'tail2', a: [45, 11, 2], b: [43, 17, 5], ra: 1.1, rb: 0.9, col: GLOW, k: 0.8 },
    { g: 'tail2', c: [43, 18, 5], r: [2.8, 1.4, 2.8], col: CAP, k: 0.6 },
    // head: flat wedge and snout
    { g: 'head', c: [-27, 56, 0], r: [11, 6.6, 8.6], rot: [0, 0, -0.12], col: MAIN, k: 4 },
    { g: 'head', c: [-38, 54, 0], r: [8.6, 4.4, 6], rot: [0, 0, -0.12], col: MAIN, k: 3 },
    // lower jaw, hidden inside the snout until a clip opens it
    { g: 'jaw', c: [-36.6, 52.6, 0], r: [8.6, 2, 4.8], rot: [0, 0, -0.12], col: MAIN, k: 0.5 },
    // narrow gold near eye with a brow ridge; far eye is a flush decal
    { g: 'head', c: [-32.5, 58.2, 6], r: [3.9, 2.7, 2.5], col: '#ffffff', k: 0.6, gloss: 1 },
    { g: 'head', a: [-38.5, 60, 6.4], b: [-25.5, 62.4, 7.4], ra: 1.2, rb: 1.9, col: DARK, k: 1.2 },
    // forked tongue
    { g: 'tongue', a: [-46, 51.5, 0], b: [-52, 50.8, 0], ra: 0.6, rb: 0.45, col: '#ff5f8a', k: 0.4 },
    { g: 'tongue', a: [-52, 50.8, 0], b: [-55.5, 51.6, 1.4], ra: 0.45, rb: 0.22, col: '#ff5f8a', k: 0.3, m: 1 },
    // parasol cap on the head: stalk, gills, wide dome tilted back a little
    { g: 'cap', a: [-23, 60, 0], b: [-22, 66, 0], ra: 3.2, rb: 3.4, col: GILL, k: 1.2 },
    { g: 'cap', c: [-22, 66.5, 0], r: [20, 2.2, 18], rot: [0, 0, 0.15], col: GILL, k: 0.8 },
    { g: 'cap', c: [-22, 70.2, 0], r: [20.5, 9.4, 18.5], rot: [0, 0, 0.15], col: CAP, k: 1.2 },
    // paint: pale underside, neck front and jaw, eyes, nostrils, mouth, cap spots, chevrons
    { paint: 1, c: [4, 1, 0], r: [40, 2.8, 34], col: BELLY },
    { g: 'neck', paint: 1, a: [-8, 24, 0], b: [-8, 38, 0], ra: 4, rb: 4, col: BELLY },
    { g: 'neck2', paint: 1, a: [-8, 38, 0], b: [-15, 48, 0], ra: 4, rb: 3.8, col: BELLY },
    { g: 'neck2', paint: 1, a: [-15, 48, 0], b: [-24, 51, 0], ra: 3.8, rb: 3.6, col: BELLY },
    { g: 'head', paint: 1, c: [-37, 51.2, 0], r: [8.6, 1.4, 3], rot: [0, 0, -0.12], col: MOUTH }, // palate, covered by the closed jaw
    { g: 'jaw', paint: 1, c: [-37, 51.2, 0], r: [10, 2, 5.4], rot: [0, 0, -0.12], col: BELLY },
    { g: 'jaw', paint: 1, c: [-35.4, 53.9, 0], r: [7, 1.2, 4.2], rot: [0, 0, -0.12], col: MOUTH },
    { g: 'head', paint: 1, c: [-32.5, 58.2, -6.6], r: [3.9, 2.7, 2.5], col: '#ffffff' },
    { g: 'head', paint: 1, c: [-33.6, 58.1, 8.2], r: [2.4, 2.3, 1.6], col: GOLD, m: 1 },
    { g: 'head', paint: 1, c: [-33.9, 58.1, 8.8], r: [0.7, 1.9, 1.3], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-46.5, 54.8, 2], r: [0.9, 0.7, 0.9], col: INK, m: 1 },
    { g: 'head', paint: 1, a: [-45, 52, 2.8], b: [-29, 53.2, 7.2], ra: 0.5, rb: 0.5, col: INK, m: 1 },
    { g: 'cap', paint: 1, c: [-36, 73, 11], r: [4.2, 3.6, 4.2], col: GLOW },
    { g: 'cap', paint: 1, c: [-15, 76.5, 7], r: [3.8, 3.2, 3.8], col: GLOW },
    { g: 'cap', paint: 1, c: [-7, 72, 13], r: [4, 3.4, 4], col: GLOW },
    { g: 'cap', paint: 1, c: [-37, 72, -6], r: [3.2, 2.8, 3.2], col: GLOW },
    ...chev,
  ] };
})();
