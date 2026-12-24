// bolt_4x — guardian storm stag, rearing on its hind legs: a massive deep-chested body on thick, powerful legs, a heavy
// neck and big head carrying a huge rack of antlers that branch like forked lightning, a mane of crackling bolts down the
// back of the neck, a short tail that bursts into bolts. Violet coat, pale throat and belly, yellow lightning.
// Forward is -x, y up (hooves at 0), z to the viewer.
(function () {
  const MAIN = '#5032b8', DARK = '#33208a', BELLY = '#ece8ff', GLOW = '#ffe14a', HOOF = '#22164e', INK = '#10183a', MOUTH = '#8a2348';
  const add = (a, d, s) => [a[0] + d[0] * s, a[1] + d[1] * s, a[2] + d[2] * s];
  const P = [];
  // a chain of tapered cones through the points (lightning = sharp kinks); radius goes r0 -> r1 along the chain
  const chain = (pts, r0, r1, col, m, k, g) => {
    for (let i = 1; i < pts.length; i++) {
      const fa = (i - 1) / (pts.length - 1), fb = i / (pts.length - 1);
      P.push({ a: pts[i - 1], b: pts[i], ra: r0 + (r1 - r0) * fa, rb: r0 + (r1 - r0) * fb, col, k: i === 1 ? k : 0.5, m, g });
    }
  };
  // one jagged bolt: long - short kink - long, from root along angle deg (in the x-y plane)
  const bolt = (root, deg, L, w, m, g) => {
    const t = (deg * Math.PI) / 180, d = [Math.cos(t), Math.sin(t), 0], q = [-d[1], d[0], 0];
    chain([root, add(add(root, d, 0.56 * L), q, 0.2 * L), add(add(root, d, 0.5 * L), q, -0.1 * L), add(add(root, d, L), q, 0.1 * L)], w, 0.3, GLOW, m, 1.2, g);
  };
  // ---- body, rearing at ~50 degrees: heavy haunch low at the back, deep barrel, huge chest high at the front ----
  P.push(
    { c: [15, 48, 0], r: [15, 16, 14.5], col: MAIN, k: 4 },
    { g: 'torso', c: [3, 63, 0], r: [21, 16, 15], rot: [0, 0, -0.9], col: MAIN, k: 7 },
    { g: 'torso', c: [-9, 78, 0], r: [17, 18.5, 16], col: MAIN, k: 7 },
    { g: 'neck', a: [-11, 87, 0], b: [-19, 97, 0], ra: 13, rb: 8.4, col: MAIN, k: 6 },
  );
  // head: big long deer skull, raised; narrow fierce eye under a hard brow; swept ears
  P.push(
    { g: 'head', c: [-26, 105, 0], r: [10.5, 8.6, 7.8], rot: [0, 0, -0.3], col: MAIN, k: 3 },
    { g: 'head', a: [-31, 104, 0], b: [-49, 96, 0], ra: 6.6, rb: 4.2, col: MAIN, k: 3 },
    { g: 'jaw', a: [-28, 98.5, 0], b: [-45, 92.5, 0], ra: 4.7, rb: 3, col: MAIN, k: 2 },
    { g: 'head', c: [-34, 107, 5.6], r: [4.3, 2.6, 2.3], rot: [0, 0, -0.25], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-39.5, 108.6, 5.2], b: [-27, 111.6, 6.2], ra: 1.3, rb: 2.3, col: DARK, k: 1.4, m: 1 },
    { g: 'head', a: [-19, 110, 5.5], b: [-4, 115, 15], ra: 3.9, rb: 0.6, col: MAIN, k: 1.6, m: 1 },
  );
  // antlers: forked lightning — main beam zigzags up and out, two jagged tines fork forward
  chain([[-24, 112, 4.5], [-19.5, 120, 10.5], [-23.5, 124, 14], [-14, 132, 20.5], [-17, 135, 23], [-6.5, 143, 29]], 3.9, 0.7, GLOW, 1, 1.4, 'head');
  chain([[-19.5, 120, 10.5], [-29, 126, 13], [-26.5, 129, 14], [-36, 134.5, 16.5]], 2.7, 0.3, GLOW, 1, 0.6, 'head');
  chain([[-14, 132, 20.5], [-20, 139, 23], [-17.5, 141.5, 24], [-24, 148, 26.5]], 2.5, 0.3, GLOW, 1, 0.6, 'head');
  // mane of crackling bolts down the back of the heavy neck
  bolt([-8, 102, 0], 36, 23, 3.3, 0, 'mane');
  bolt([-1, 93, 0], 14, 27, 3.6, 0, 'mane');
  bolt([5, 83, 0], -8, 23, 3.2, 0, 'mane');
  // forelegs: thick, pawing the air — near one high, far one lower; dark hooves
  P.push(
    { g: 'foreN', a: [-9, 74, 10], b: [-20, 63, 11.5], ra: 8.6, rb: 6, col: MAIN, k: 3.5 },
    { g: 'foreN', a: [-20, 63, 11.5], b: [-36, 71, 12], ra: 6, rb: 4.4, col: MAIN, k: 2 },
    { g: 'hoofN', a: [-36, 71, 12], b: [-38, 58, 12], ra: 4.3, rb: 3.6, col: MAIN, k: 1.4 },
    { g: 'hoofN', c: [-38.4, 54.6, 12], r: [4.3, 4.2, 4], rot: [0, 0, -0.15], col: HOOF, k: 0.9 },
    { g: 'foreF', a: [-9, 71, -10], b: [-17, 59, -11.5], ra: 8.4, rb: 5.9, col: MAIN, k: 3.5 },
    { g: 'foreF', a: [-17, 59, -11.5], b: [-32, 62, -12], ra: 5.9, rb: 4.3, col: MAIN, k: 2 },
    { g: 'foreF', a: [-32, 62, -12], b: [-32, 49, -12], ra: 4.2, rb: 3.6, col: MAIN, k: 1.4 },
    { g: 'foreF', c: [-31.8, 45.6, -12], r: [4.3, 4.2, 4], col: HOOF, k: 0.9 },
  );
  // hind legs: massive haunch and thigh, thick hock, cannon, broad dark hoof
  P.push(
    { c: [11, 40, 9], r: [12, 16, 8.4], rot: [0, 0, -0.45], col: MAIN, k: 4, m: 1 },
    { a: [3, 29, 9.4], b: [21, 17, 9.4], ra: 7.6, rb: 4.8, col: MAIN, k: 2.6, m: 1 },
    { a: [21, 17, 9.4], b: [14, 5, 9.4], ra: 4.6, rb: 3.8, col: MAIN, k: 1.4, m: 1 },
    { c: [11.5, 3, 9.4], r: [5.8, 3, 4.6], col: HOOF, k: 0.9, m: 1 },
  );
  // short tail bursting into bolts
  P.push({ g: 'tail', a: [26, 54, 0], b: [34, 61, 0], ra: 5, rb: 3.4, col: MAIN, k: 3 });
  bolt([34, 61, 0], 52, 22, 2.9, 0, 'tail');
  bolt([34, 60, 0], 18, 18, 2.6, 0, 'tail');
  // paint: pale throat, chest and belly (front of the rearing body); muzzle tip; eye
  P.push(
    { g: 'torso', paint: 1, a: [-27, 93, 0], b: [-26, 76, 0], ra: 7.5, rb: 9.5, col: BELLY },
    { g: 'torso', paint: 1, a: [-26, 76, 0], b: [-9, 48, 0], ra: 9.5, rb: 8, col: BELLY },
    { g: 'jaw', paint: 1, c: [-39, 92, 0], r: [10, 3, 5.4], rot: [0, 0, 0.35], col: BELLY },
    { g: 'head', paint: 1, c: [-49.4, 96.8, 0], r: [2.3, 2.3, 4.4], col: INK },
    { g: 'head', paint: 1, c: [-35.8, 107, 7.6], r: [2.8, 2.5, 1.7], col: GLOW, m: 1 },
    { g: 'head', paint: 1, c: [-36.4, 107, 8], r: [1, 2.3, 1.2], col: INK, m: 1 },
    // inside of the mouth: hidden between the closed jaws
    { g: 'head', paint: 1, c: [-37, 96.6, 0], r: [8, 1.6, 2.4], rot: [0, 0, 0.35], col: MOUTH },
    { g: 'jaw', paint: 1, c: [-37, 99.6, 0], r: [8, 1.8, 2.6], rot: [0, 0, 0.35], col: MOUTH },
    // zigzag lightning mark across the near flank
    { g: 'torso', paint: 1, a: [-4, 76, 15], b: [7, 64, 15.4], ra: 2.8, rb: 2.8, col: GLOW },
    { g: 'torso', paint: 1, a: [7, 64, 15.4], b: [0, 60, 15.6], ra: 2.8, rb: 2.8, col: GLOW },
    { g: 'torso', paint: 1, a: [0, 60, 15.6], b: [12, 46, 15.4], ra: 2.8, rb: 2, col: GLOW },
    // legs repainted so the belly colour stays off them
    { g: 'foreN', paint: 1, a: [-9, 74, 10], b: [-20, 63, 11.5], ra: 9.1, rb: 6.5, col: MAIN },
    { g: 'foreN', paint: 1, a: [-20, 63, 11.5], b: [-36, 71, 12], ra: 6.5, rb: 4.9, col: MAIN },
    { g: 'foreF', paint: 1, a: [-9, 71, -10], b: [-17, 59, -11.5], ra: 8.9, rb: 6.4, col: MAIN },
    { g: 'foreF', paint: 1, a: [-17, 59, -11.5], b: [-32, 62, -12], ra: 6.4, rb: 4.8, col: MAIN },
    { paint: 1, c: [11, 40, 9], r: [12.5, 16.5, 8.9], rot: [0, 0, -0.45], col: MAIN, m: 1 },
  );
  // whole stag at 0.9 scale (antler tips ~132 units)
  const K = 0.9;
  for (const q of P) { for (const f of ['c', 'a', 'b']) if (q[f]) q[f] = q[f].map((v) => v * K); if (q.r) q.r = q.r.map((v) => v * K); if (q.ra != null) { q.ra *= K; q.rb *= K; } if (q.k) q.k *= K; }
  // idle: swing about a joint; the bias cancels the phase offset so PHASE=0 is exactly the still pose
  const sw = (piv, ax, amp, ph, f, up) => ({ piv: piv.map((v) => v * K), ax, amp, ph, f, bias: -amp * Math.sin(ph), up });
  const anim = {
    head: sw([-19, 97, 0], 'z', 0.06, 0, 1), mane: sw([-6, 90, 0], 'z', 0.1, 0.8, 2), tail: sw([26, 54, 0], 'z', 0.24, 0.4, 1),
    foreN: sw([-9, 74, 10], 'z', 0.1, 0.5, 1), hoofN: sw([-36, 71, 12], 'z', 0.3, -0.1, 1, 'foreN'), foreF: sw([-9, 71, -10], 'z', 0.12, 3.6, 1),
    jaw: sw([-27, 100, 0], 'z', 0, 0, 1, 'head'), // follows the head; opens only in the clips
  };
  // one-shot clips: 'torso' (barrel, chest, forelegs, mane) hinges at the haunch, 'neck' on it, 'jaw' rides on the head
  const at = (piv, ax, amp, d, up) => ({ piv: piv.map((v) => v * K), ax, amp, d, up });
  // atk: drops its weight forward and drives the lowered antlers at the foe; cast: rears to full height, bellows, hooves flailing, mane and tail bristling
  const atk = {
    torso: at([-3, 48, 0], 'z', 0.18, 0), neck: at([-10, 85, 0], 'z', 0.15, 0.03, 'torso'), head: at([-19, 97, 0], 'z', 0.63, 0.05, 'neck'), jaw: at([-27, 100, 0], 'z', 0, 0, 'head'), mane: at([-6, 90, 0], 'z', 0.35, 0.13, 'torso'),
    foreN: at([-9, 74, 10], 'z', 0.25, 0.03, 'torso'), hoofN: at([-36, 71, 12], 'z', 0.5, 0.07, 'foreN'), foreF: at([-9, 71, -10], 'z', 0.2, 0.1, 'torso'), tail: at([26, 54, 0], 'z', 0.5, 0.15),
  };
  const cast = {
    torso: at([15, 48, 0], 'z', -0.12, 0), neck: at([-10, 85, 0], 'z', -0.12, 0.04, 'torso'), head: at([-19, 97, 0], 'z', -0.45, 0.07, 'neck'), jaw: at([-27, 100, 0], 'z', 0.45, 0.08, 'head'),
    mane: at([-6, 90, 0], 'z', 0.35, 0.14, 'torso'), foreN: at([-9, 74, 10], 'z', -0.55, 0.03, 'torso'), hoofN: at([-36, 71, 12], 'z', -0.8, 0.08, 'foreN'),
    foreF: at([-9, 71, -10], 'z', -0.3, 0.1, 'torso'), tail: at([26, 54, 0], 'z', 0.35, 0.16),
  };
  globalThis.MODEL = { pad: 2, yaw: 0.62, pitch: 0.14, span: 70, cy: 67, cx: 0, anim, atk, cast, parts: P };
})();
