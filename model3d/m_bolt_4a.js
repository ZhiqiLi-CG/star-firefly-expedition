// bolt_4a — storm fawn, the young of the guardian stag bolt_4x: small body on long thin legs, big head with big ears, two
// tiny kinked spark nubs where the antlers will grow, one little bolt of mane, a bolt tail tuft, pale spots on the back.
// It already paws the air with one foreleg like the adult. Forward is -x, y up (hooves at 0), z to the viewer.
(function () {
  const MAIN = '#5032b8', DARK = '#33208a', BELLY = '#ece8ff', GLOW = '#ffe14a', HOOF = '#22164e', INK = '#10183a', MOUTH = '#8a2348';
  const add = (a, d, s) => [a[0] + d[0] * s, a[1] + d[1] * s, a[2] + d[2] * s];
  const P = [];
  const chain = (pts, r0, r1, col, m, k, g) => {
    for (let i = 1; i < pts.length; i++) {
      const fa = (i - 1) / (pts.length - 1), fb = i / (pts.length - 1);
      P.push({ a: pts[i - 1], b: pts[i], ra: r0 + (r1 - r0) * fa, rb: r0 + (r1 - r0) * fb, col, k: i === 1 ? k : 0.4, m, g });
    }
  };
  // one jagged bolt, the adult's shape in small
  const bolt = (root, deg, L, w, g) => {
    const t = (deg * Math.PI) / 180, d = [Math.cos(t), Math.sin(t), 0], q = [-d[1], d[0], 0];
    chain([root, add(add(root, d, 0.56 * L), q, 0.2 * L), add(add(root, d, 0.5 * L), q, -0.1 * L), add(add(root, d, L), q, 0.1 * L)], w, 0.3, GLOW, 0, 0.8, g);
  };
  // body: small rounded rump, slim barrel, little chest
  P.push(
    { c: [11, 31, 0], r: [8, 7.4, 6.6], col: MAIN, k: 3 },
    { g: 'torso', c: [3, 31, 0], r: [11, 6, 6], col: MAIN, k: 5 },
    { g: 'torso', c: [-6, 32, 0], r: [7.2, 7.4, 6.2], col: MAIN, k: 5 },
    { g: 'neck', a: [-8, 34, 0], b: [-14, 44, 0], ra: 5.4, rb: 4.4, col: MAIN, k: 4 },
  );
  // head: big round skull, short muzzle, big alert eye, big ears
  P.push(
    { g: 'head', c: [-16, 48, 0], r: [9.4, 8.4, 8], rot: [0, 0, -0.15], col: MAIN, k: 2.5 },
    { g: 'head', a: [-21, 46.5, 0], b: [-30, 43.6, 0], ra: 5, rb: 3.1, col: MAIN, k: 3 },
    { g: 'jaw', a: [-19, 42.8, 0], b: [-27.6, 41, 0], ra: 3.2, rb: 2, col: MAIN, k: 1.5 },
    { g: 'head', c: [-20.4, 49.4, 5.6], r: [4.2, 4.4, 2.8], rot: [0, 0, -0.15], col: '#ffffff', k: 0.5, m: 1 },
    { g: 'head', a: [-24.6, 53, 5.4], b: [-16.6, 54.4, 7], ra: 0.6, rb: 1.2, col: DARK, k: 0.8, m: 1 },
    { g: 'ear', c: [-6.6, 55, 14.6], r: [11.4, 4.8, 2.2], rot: [0, -0.95, 0.36], col: MAIN, k: 1.4 },
    { g: 'ear', paint: 1, c: [-8, 55, 16], r: [8.4, 2.8, 1.6], rot: [0, -0.95, 0.36], col: BELLY },
    // far ear cocked up and out, listening
    { g: 'earF', c: [-14.5, 58, -14], r: [2.2, 4.6, 10.6], rot: [0.62, 0, 0], col: MAIN, k: 1.4 },
    { g: 'earF', paint: 1, c: [-16.2, 58.4, -14.8], r: [1.7, 2.7, 7.8], rot: [0.62, 0, 0], col: BELLY },
  );
  // spark nubs: one kink each, the first zigzag of the antlers
  chain([[-17.2, 54.8, 3.2], [-14.8, 58.8, 4.4], [-17.4, 59.8, 5], [-15.4, 63.8, 6]], 1.9, 0.4, GLOW, 1, 0.7, 'head');
  bolt([-5, 38.6, 0], 24, 12, 1.9, 'mane');
  // forelegs: near one lifted, far one planted; long and thin with a clear knee
  P.push(
    { g: 'foreN', a: [-8, 29, 4.6], b: [-20, 25.5, 5.4], ra: 3.6, rb: 2, col: MAIN, k: 2 },
    { g: 'hoofN', a: [-20, 25.5, 5.4], b: [-18.6, 15, 5.4], ra: 2, rb: 1.4, col: MAIN, k: 1 },
    { g: 'hoofN', c: [-18.8, 13, 5.4], r: [2.4, 2.5, 2.2], rot: [0, 0, 0.3], col: HOOF, k: 0.6 },
    { g: 'foreF', a: [-6, 29, -4], b: [-4.4, 15.5, -4.4], ra: 3.5, rb: 1.9, col: MAIN, k: 2 },
    { g: 'foreF', a: [-4.4, 15.5, -4.4], b: [-3.2, 3.6, -4.4], ra: 1.9, rb: 1.35, col: MAIN, k: 1 },
    { g: 'foreF', c: [-3.8, 2, -4.4], r: [2.7, 2, 2.3], col: HOOF, k: 0.6 },
  );
  for (const [z, dx] of [[4.8, 0], [-4.8, -4]]) P.push(
    { c: [11 + dx * 0.4, 27.5, z], r: [5.6, 7.4, 3.8], rot: [0, 0, -0.3], col: MAIN, k: 2.4 },
    { a: [9 + dx * 0.6, 22.5, z], b: [17 + dx, 14, z], ra: 3.2, rb: 1.9, col: MAIN, k: 1.6 },
    { a: [17 + dx, 14, z], b: [14 + dx, 3.6, z], ra: 1.9, rb: 1.4, col: MAIN, k: 1 },
    { c: [13.4 + dx, 2, z], r: [2.7, 2, 2.3], col: HOOF, k: 0.6 },
  );
  // tail: stub and one bolt
  P.push({ g: 'tail', a: [17.4, 34, 0], b: [22, 38.6, 0], ra: 2.8, rb: 2, col: MAIN, k: 2 });
  bolt([22, 38.6, 0], 52, 15, 2.2, 'tail');
  // paint
  P.push(
    { g: 'neck', paint: 1, a: [-19.6, 41, 0], b: [-15.4, 33, 0], ra: 3.6, rb: 4.6, col: BELLY },
    { g: 'torso', paint: 1, a: [-15.4, 33, 0], b: [-11, 25, 0], ra: 4.6, rb: 4, col: BELLY },
    { g: 'jaw', paint: 1, c: [-24, 40.4, 0], r: [7, 2.4, 4], rot: [0, 0, 0.2], col: BELLY },
    { g: 'head', paint: 1, c: [-32.4, 44.6, 0], r: [2, 1.9, 2.4], col: INK },
    { g: 'head', paint: 1, c: [-21.4, 49.2, 8], r: [3, 3.5, 2], col: GLOW, m: 1 },
    { g: 'head', paint: 1, c: [-21.8, 49.2, 8.4], r: [1.8, 2.8, 1.8], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-26, 43, 0], r: [4, 0.9, 1.6], rot: [0, 0, 0.3], col: MOUTH },
    { g: 'jaw', paint: 1, c: [-24, 44, 0], r: [5, 1.2, 1.8], rot: [0, 0, 0.2], col: MOUTH },
    { g: 'foreN', paint: 1, a: [-8, 29, 4.6], b: [-20, 25.5, 5.4], ra: 4.1, rb: 2.6, col: MAIN },
    { g: 'foreF', paint: 1, a: [-6, 29, -4], b: [-4.4, 15.5, -4.4], ra: 4, rb: 2.5, col: MAIN },
  );
  // pale fawn spots along the back
  for (const [x, y, z, r] of [[-1.6, 36, 4.4, 1.5], [4.4, 35.8, 4, 1.8], [10.4, 36.4, 4.2, 1.8]])
    P.push({ g: x < 6 ? 'torso' : undefined, paint: 1, c: [x, y, z], r: [r, r, 2.4], col: BELLY, m: 1 });

  P.push(
    { g: 'torso', paint: 1, a: [0, 33.4, 6], b: [4.6, 30.2, 6], ra: 1, rb: 1, col: GLOW, m: 1 },
    { g: 'torso', paint: 1, a: [4.6, 30.2, 6], b: [0.6, 29.2, 6], ra: 1, rb: 1, col: GLOW, m: 1 },
    { g: 'torso', paint: 1, a: [0.6, 29.2, 6], b: [5.4, 25.6, 6], ra: 1, rb: 0.6, col: GLOW, m: 1 },
  );

  const sw = (piv, ax, amp, ph, f, up) => ({ piv, ax, amp, ph, f, bias: -amp * Math.sin(ph), up });
  const at = (piv, ax, amp, d, up) => ({ piv, ax, amp, d, up });
  const NECK = [-9, 35, 0], HEAD = [-13, 43, 0], JAW = [-18, 43.6, 0], EAR = [-12, 53, 6], EARF = [-14.5, 53, -6], MANE = [-6, 38, 0], TAIL = [17.4, 34, 0], SH = [-8, 29, 4.6], KN = [-20, 25.5, 5.4], SF = [-6, 29, -4], HIP = [12, 27, 0];
  const anim = {
    head: sw(HEAD, 'z', 0.07, 0, 1), jaw: sw(JAW, 'z', 0, 0, 1, 'head'), ear: sw(EAR, 'x', 0.2, 0.5, 2, 'head'), earF: sw(EARF, 'x', 0.14, 2.2, 1, 'head'),
    tail: sw(TAIL, 'z', 0.35, 0.4, 2), foreN: sw(SH, 'z', 0.1, 0.5, 1), hoofN: sw(KN, 'z', 0.2, -0.1, 1, 'foreN'),
  };
  // atk: stamps the lifted hoof and butts with the spark nubs
  const atk = {
    torso: at(HIP, 'z', 0.065, 0), neck: at(NECK, 'z', 0.43, 0.02, 'torso'), head: at(HEAD, 'z', 0.36, 0.04, 'neck'), jaw: at(JAW, 'z', 0, 0, 'head'), ear: at(EAR, 'x', 0.3, 0.11, 'head'), earF: at(EARF, 'x', -0.3, 0.11, 'head'),
    mane: at(MANE, 'z', 0.2, 0.14, 'neck'), foreN: at(SH, 'z', 0.7, 0.03, 'torso'), hoofN: at(KN, 'z', -0.7, 0.08, 'foreN'), tail: at(TAIL, 'z', 0.5, 0.14),
  };
  // cast: rears up on the hind legs like the adult, head thrown up, bleating, tail bolt raised
  const cast = {
    torso: at(HIP, 'z', -0.42, 0), neck: at(NECK, 'z', -0.05, 0, 'torso'), head: at(HEAD, 'z', -0.12, 0.06, 'neck'), jaw: at(JAW, 'z', 0.5, 0, 'head'), ear: at(EAR, 'x', -0.35, 0.14, 'head'), earF: at(EARF, 'x', 0.3, 0.14, 'head'),
    mane: at(MANE, 'z', 0.2, 0.11, 'neck'), foreN: at(SH, 'z', -0.5, 0, 'torso'), hoofN: at(KN, 'z', -0.5, 0.09, 'foreN'), foreF: at(SF, 'z', -0.4, 0.08, 'torso'), tail: at(TAIL, 'z', 0.4, 0.15),
  };
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 70, cy: 67, cx: 0, anim, atk, cast, parts: P };
})();
