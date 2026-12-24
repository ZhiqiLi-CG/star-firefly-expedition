// bolt_3b — the grown magnet beast: a massive, low-slung six-legged steel beast. Its signature horseshoe horns have grown
// into a huge U-shaped magnet crest rising from the shoulders, yellow poles at the tips, three iron shards held floating
// between them; pale steel saddle plates along the back, a long heavy tail ending in a gold bell-ball, yellow flank zigzag.
// Forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Same span as bolt_3a.
(function () {
  const MAIN = '#6a7ea3', DARK = '#3f4c6c', PLATE = '#b9c6d6', BELLY = '#e6ecf5', GLOW = '#ffe14a', GOLD = '#f2b632', INK = '#10183a', CLAW = '#f4f6fb', SHARD = '#d3dcea';
  // idle motion: turn about piv by amp * sin(2*pi*f*phase + ph); the bias cancels the offset at phase 0, so frame 0 is the still pose
  const sw = (piv, ax, amp, ph, e) => Object.assign({ piv, ax, amp, ph, bias: -amp * Math.sin(ph) }, e || {});
  const parts = [
    // torso: long, wide; high heavy shoulders, lower hips
    { g: 'torso', c: [0, 47, 0], r: [40, 21, 27], col: MAIN, k: 3 },
    { g: 'torso', c: [-24, 53, 0], r: [21, 23, 26], col: MAIN, k: 7 },
    { g: 'torso', c: [25, 45, 0], r: [18, 19, 23], col: MAIN, k: 7 },
    // short thick neck, small low head, blunt snout, heavy jaw, lower tusks
    { g: 'torso', a: [-38, 53, 0], b: [-55, 46, 0], ra: 14.5, rb: 11.5, col: MAIN, k: 6 },
    { g: 'head', c: [-62, 45, 0], r: [13, 10.5, 12], col: MAIN, k: 4 },
    { g: 'head', a: [-66, 44, 0], b: [-86, 40, 0], ra: 8.6, rb: 5.2, col: MAIN, k: 4 },
    { g: 'maw', c: [-70, 40, 0], r: [9, 3.6, 5.4], rot: [0, 0, 0.1], col: '#7a1230', k: 0.3 }, // mouth lining, hidden inside the closed head
    { g: 'jaw', c: [-72, 36.5, 0], r: [13, 4.4, 8.6], rot: [0, 0, 0.08], col: MAIN, k: 2 },
    { g: 'jaw', a: [-79, 37.5, 5.2], b: [-81, 43.5, 5.8], ra: 1.9, rb: 0.3, col: CLAW, k: 0.5, m: 1 },
    // eyes + heavy brows (fierce final form)
    { g: 'head', c: [-68, 48, 8.8], r: [4.8, 3.6, 3.2], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-75, 52, 8.2], b: [-61, 55, 10], ra: 2.1, rb: 3.3, col: DARK, k: 1.2, m: 1 },
    // U magnet crest: bottom arc over the shoulders, arms out then straight up, flared yellow poles
    { g: 'crest', a: [-38, 67, 0], b: [-38, 72, 16], ra: 8, rb: 8.2, col: DARK, k: 3, m: 1 },
    { g: 'crest', a: [-38, 72, 16], b: [-38, 87, 28], ra: 8.2, rb: 7.8, col: DARK, k: 1.5, m: 1 },
    { g: 'crest', a: [-38, 87, 28], b: [-34.5, 102, 28.5], ra: 7.8, rb: 7.4, col: DARK, k: 1.5, m: 1 },
    { g: 'crest', c: [-34, 106, 28.4], r: [8.4, 6.8, 8.4], col: GLOW, k: 0.3, m: 1 },
    // pale steel saddle plates along the back
    { g: 'torso', c: [-20, 60, 0], r: [12, 18, 28.5], rot: [0, 0, -0.04], col: PLATE, k: 0.6 },
    { g: 'torso', c: [-3, 57.5, 0], r: [12, 18, 29], rot: [0, 0, -0.1], col: PLATE, k: 0.6 },
    { g: 'torso', c: [14, 54, 0], r: [11.5, 17, 28], rot: [0, 0, -0.16], col: PLATE, k: 0.6 },
    { g: 'torso', c: [29, 50, 0], r: [10, 15, 24], rot: [0, 0, -0.28], col: PLATE, k: 0.6 },
    // heavy tail ending in a gold bell-ball
    { g: 'tail', a: [37, 45, 0], b: [56, 41, 0], ra: 13.5, rb: 10, col: MAIN, k: 5 },
    { g: 'tail2', a: [56, 41, 0], b: [72, 43, 0], ra: 10, rb: 7, col: MAIN, k: 3 },
    { g: 'tail2', a: [72, 43, 0], b: [82, 50, 0], ra: 7, rb: 5.5, col: MAIN, k: 2.5 },
    { g: 'tail2', c: [88, 55, 0], r: [10.5, 10.5, 10.5], col: GOLD, k: 1 },
    // three iron shards held between the poles
    { g: 'shard1', a: [-34.5, 108, -2], b: [-34.5, 114, 0], ra: 0.4, rb: 3, col: SHARD, k: 0.4 },
    { g: 'shard1', a: [-34.5, 114, 0], b: [-34.5, 120, 2], ra: 3, rb: 0.4, col: SHARD, k: 0.4 },
    { g: 'shard2', a: [-36, 92, 11], b: [-36, 96, 13], ra: 0.4, rb: 2.4, col: SHARD, k: 0.4 },
    { g: 'shard2', a: [-36, 96, 13], b: [-36, 101, 15.5], ra: 2.4, rb: 0.4, col: SHARD, k: 0.4 },
    { g: 'shard3', a: [-36, 94, -10], b: [-36, 99, -13], ra: 0.4, rb: 2.4, col: SHARD, k: 0.4 },
    { g: 'shard3', a: [-36, 99, -13], b: [-36, 104, -15.5], ra: 2.4, rb: 0.4, col: SHARD, k: 0.4 },
    // six erect legs: front pair reaching forward, small middle pair, hind pair with a hock; broad clawed feet
    { g: 'leg1', a: [-27, 50, 16], b: [-33, 27, 23], ra: 12, rb: 8.2, col: MAIN, k: 5, m: 1 },
    { g: 'leg1', a: [-33, 27, 23], b: [-38, 6, 23], ra: 8.2, rb: 8.6, col: MAIN, k: 2.5, m: 1 },
    { c: [-40, 3.8, 23], r: [10.5, 4.2, 9], col: DARK, k: 2, m: 1 },
    { g: 'leg2', a: [2, 40, 19], b: [6, 18, 24.5], ra: 10, rb: 7, col: MAIN, k: 5, m: 1 },
    { g: 'leg2', a: [6, 18, 24.5], b: [0, 5, 24.5], ra: 7, rb: 7.6, col: MAIN, k: 2.5, m: 1 },
    { c: [-3, 3.8, 24.5], r: [9.5, 4.2, 8.2], col: DARK, k: 2, m: 1 },
    { g: 'torso', c: [27, 37, 17], r: [14, 15, 10.5], col: MAIN, k: 6, m: 1 },
    { g: 'leg3', a: [23, 26, 21], b: [34, 13, 22], ra: 9, rb: 6.6, col: MAIN, k: 3, m: 1 },
    { g: 'leg3', a: [34, 13, 22], b: [29, 5, 22], ra: 6.6, rb: 7.6, col: MAIN, k: 2, m: 1 },
    { c: [26, 3.8, 22], r: [10, 4.2, 8.6], col: DARK, k: 2, m: 1 },
    { a: [-48, 4, 27], b: [-53, 0.8, 28.5], ra: 2.4, rb: 0.4, col: CLAW, k: 0.6, m: 1 },
    { a: [-49, 4, 23], b: [-54.5, 0.8, 23], ra: 2.4, rb: 0.4, col: CLAW, k: 0.6, m: 1 },
    { a: [-48, 4, 19], b: [-53, 0.8, 17.5], ra: 2.4, rb: 0.4, col: CLAW, k: 0.6, m: 1 },
    { a: [-11, 4, 27.5], b: [-16, 0.8, 28.5], ra: 2.3, rb: 0.4, col: CLAW, k: 0.6, m: 1 },
    { a: [-11, 4, 21.5], b: [-16, 0.8, 20.5], ra: 2.3, rb: 0.4, col: CLAW, k: 0.6, m: 1 },
    { a: [17, 4, 25], b: [12, 0.8, 26], ra: 2.3, rb: 0.4, col: CLAW, k: 0.6, m: 1 },
    { a: [17, 4, 19], b: [12, 0.8, 18], ra: 2.3, rb: 0.4, col: CLAW, k: 0.6, m: 1 },
    // paint: jaw, throat, belly; iris, pupil, nostrils; yellow flank zigzag
    { g: 'jaw', paint: 1, c: [-73, 34, 0], r: [14, 3, 7.5], rot: [0, 0, 0.08], col: BELLY },
    { g: 'torso', paint: 1, c: [-51, 36, 0], r: [10, 9, 9], rot: [0, 0, 0.4], col: BELLY },
    { g: 'torso', paint: 1, c: [-6, 25, 0], r: [38, 4.5, 13], col: BELLY },
    { g: 'head', paint: 1, c: [-70, 48, 11.4], r: [3, 3, 1.9], col: '#ffd23a', m: 1 },
    { g: 'head', paint: 1, c: [-70.9, 48, 12], r: [1.1, 2.4, 1.3], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-88, 42.5, 3], r: [1.4, 1, 1.2], col: INK, m: 1 },
    { g: 'torso', paint: 1, a: [-20, 48, 25], b: [-5, 40, 26], ra: 2.6, rb: 2.6, col: GLOW, m: 1 },
    { g: 'torso', paint: 1, a: [-5, 40, 26], b: [2, 47, 26.8], ra: 2.6, rb: 2.6, col: GLOW, m: 1 },
    { g: 'torso', paint: 1, a: [2, 47, 26.8], b: [17, 38, 24.5], ra: 2.6, rb: 2.2, col: GLOW, m: 1 },
  ];
  const Z = (piv, amp, up, d) => ({ piv: piv.slice(0, 3), ax: 'z', amp, up, d: d || 0 }); // clip group: turn in the side view (+ = head down / tail up)
  // clip group that carries a part from p to q (x, y) while turning it by t
  const fly = (p, q, t, d) => { const c = Math.cos(t), s = Math.sin(t), u = q[0] - c * p[0] + s * p[1], v = q[1] - s * p[0] - c * p[1], D = 2 - 2 * c; return { piv: [((1 - c) * u - s * v) / D, (s * u + (1 - c) * v) / D, 0], ax: 'z', amp: t, d: d || 0 }; };
  const HJ = [-61, 40, 0]; // jaw hinge
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 85, cy: 53, cx: 4,
    anim: {
      head: sw([-52, 47, 0], 'z', 0.08, 0),
      shard1: sw([-10, 114, 0], 'z', 0.2, 0), shard2: sw([-12, 96, 13], 'z', 0.18, 2.7), shard3: sw([-12, 99, -13], 'z', 0.18, -2.7), // shards hover out of step between the poles
      tail: sw([39, 45, 0], 'y', 0.16, -0.6), tail2: sw([56, 41, 0], 'y', 0.24, -1.0, { up: 'tail' }),
      jaw: Z(HJ, 0, 'head'), maw: Z(HJ, 0, 'head'), // closed in the idle loop, ride on the head
    },
    // strike: the whole front drops and the giant magnet crest tips over the head like a battering fork, wrecking-ball tail heaved up behind
    atk: {
      leg1: Z([-38, 6, 23], 0.11), leg2: Z([0, 5, 24.5], 0.07, undefined, 0.04),
      torso: Z([27, 34, 0], 0.07), head: Z([-52, 47, 0], 0.14, 'torso', 0.04), jaw: Z(HJ, 0.3, 'head'), maw: Z(HJ, 0.15, 'head'),
      crest: Z([-38, 62, 0], 0.69, 'torso', 0.03), shard1: Z([-38, 62, 0], 0.65, 'torso', 0.06), shard2: Z([-38, 62, 0], 0.65, 'torso', 0.11), shard3: Z([-38, 62, 0], 0.65, 'torso', 0.16),
      tail: Z([39, 45, 0], 0.45, 'torso', 0.07), tail2: Z([56, 41, 0], 0.55, 'tail', 0.16),
    },
    // cast: head thrown up roaring, the three iron shards fired forward in a spread, points first
    cast: {
      leg1: Z([-38, 6, 23], -0.07), leg3: Z([29, 5, 22], 0.09),
      torso: Z([27, 34, 0], -0.06), head: Z([-52, 47, 0], -0.39, 'torso', 0.05), jaw: Z(HJ, 0.5, 'head'), maw: Z(HJ, 0.25, 'head'), crest: Z([-38, 62, 0], -0.15, 'torso', 0.08),
      shard1: fly([-34.5, 114], [-62, 125], 1.1, 0.03), shard2: fly([-36, 96], [-92, 110], 1.25, 0.11), shard3: fly([-36, 99], [-68, 88], 1.4, 0.17),
      tail: Z([39, 45, 0], 0.2, 'torso', 0.06), tail2: Z([56, 41, 0], 0.35, 'tail', 0.14),
    }, parts };
})();
