// bolt_3a — young magnet beast (stage a, ~60 units): a small, low, six-legged steel crawler with a big head. Its two horns
// form a horseshoe magnet with yellow poles and already hold one floating iron shard; three pale steel back plates, a short
// tail with a small gold bell-ball, yellow flank zigzag (the line's signature marking). Grows into bolt_3b.
// Forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Same span as bolt_3b so the growth shows.
(function () {
  const MAIN = '#6a7ea3', DARK = '#3f4c6c', PLATE = '#b9c6d6', BELLY = '#e6ecf5', GLOW = '#ffe14a', GOLD = '#f2b632', INK = '#10183a', CLAW = '#f4f6fb', SHARD = '#d3dcea';
  // idle motion: turn about piv by amp * sin(2*pi*f*phase + ph); the bias cancels the offset at phase 0, so frame 0 is the still pose
  const sw = (piv, ax, amp, ph, e) => Object.assign({ piv, ax, amp, ph, bias: -amp * Math.sin(ph) }, e || {});
  const parts = [
    // low body, chest, big head with a blunt snout
    { g: 'torso', c: [4, 20.5, 0], r: [18, 10.5, 12.5], col: MAIN, k: 3 },
    { g: 'torso', c: [-9, 22, 0], r: [10, 10.5, 11.5], col: MAIN, k: 5 },
    { g: 'head', c: [-24, 26.2, 0], r: [11.5, 11, 11.2], col: MAIN, k: 4 },
    { g: 'head', a: [-28, 25, 0], b: [-36.5, 23, 0], ra: 7.4, rb: 5.8, col: MAIN, k: 4 },
    { g: 'jaw', c: [-29.5, 19.3, 0], r: [8.2, 3.3, 7], rot: [0, 0, 0.06], col: MAIN, k: 2 },
    // round alert eyes, light brows
    { g: 'head', c: [-29, 28.8, 8.3], r: [4.2, 4.2, 3.1], col: '#ffffff', k: 0.6, m: 1 },
    { g: 'head', a: [-33.8, 33.5, 8], b: [-25.5, 34.7, 9.2], ra: 1.1, rb: 1.5, col: DARK, k: 1, m: 1 },
    // horseshoe horns: a dark bar across the crown, out and up, flared yellow poles; one shard held between them
    { g: 'maw', a: [-31.5, 19.8, 0], b: [-31.5, 19.8, 3.6], ra: 2, rb: 1.9, m: 1, col: '#7a1230', k: 0.3 }, // mouth lining, hidden inside the closed head
    { g: 'horns', a: [-20.5, 33.5, 0], b: [-20.5, 36.5, 8], ra: 3.6, rb: 4.2, col: DARK, k: 2.5, m: 1 },
    { g: 'horns', a: [-20.5, 36.5, 8], b: [-20, 42.5, 14], ra: 4.3, rb: 3.9, col: DARK, k: 1, m: 1 },
    { g: 'horns', a: [-20, 42.5, 14], b: [-18.5, 51.5, 14], ra: 3.9, rb: 3.4, col: DARK, k: 1, m: 1 },
    { g: 'horns', c: [-18.2, 54.5, 14], r: [4.3, 3.3, 4.3], col: GLOW, k: 0.3, m: 1 },
    { g: 'shard', a: [-18.5, 53, -1], b: [-18.5, 57.5, 0], ra: 0.3, rb: 2.3, col: SHARD, k: 0.3 },
    { g: 'shard', a: [-18.5, 57.5, 0], b: [-18.5, 62, 1], ra: 2.3, rb: 0.3, col: SHARD, k: 0.3 },
    // three pale steel back plates
    { g: 'torso', c: [-8, 27, 0], r: [7.5, 8.5, 12.6], rot: [0, 0, 0.05], col: PLATE, k: 0.6 },
    { g: 'torso', c: [4, 26, 0], r: [8, 8.5, 13.6], col: PLATE, k: 0.6 },
    { g: 'torso', c: [15.5, 24, 0], r: [7, 7.6, 12.4], rot: [0, 0, -0.15], col: PLATE, k: 0.6 },
    // short tail, small gold bell-ball
    { g: 'tail', a: [20, 20.5, 0], b: [30, 22, 0], ra: 6.4, rb: 4.4, col: MAIN, k: 4 },
    { g: 'tail2', a: [30, 22, 0], b: [36, 27, 0], ra: 4.4, rb: 3.2, col: MAIN, k: 2.5 },
    { g: 'tail2', c: [39, 30.5, 0], r: [5, 5, 5], col: GOLD, k: 0.8 },
    // six short sprawled legs: upper leg out to the side, lower leg down, dark foot, two claws
    { g: 'leg1', a: [-10, 15.5, 8], b: [-15, 11, 15.5], ra: 4.2, rb: 3.2, col: MAIN, k: 3, m: 1 },
    { g: 'leg1', a: [-15, 11, 15.5], b: [-17, 3, 16.5], ra: 3.2, rb: 2.8, col: MAIN, k: 1.5, m: 1 },
    { c: [-19, 1.8, 17], r: [4.4, 1.9, 3.4], col: DARK, k: 1.4, m: 1 },
    { g: 'leg2', a: [2, 14.5, 9.5], b: [1.5, 10.5, 16.5], ra: 3.8, rb: 3, col: MAIN, k: 3, m: 1 },
    { g: 'leg2', a: [1.5, 10.5, 16.5], b: [0, 3, 17.5], ra: 3, rb: 2.7, col: MAIN, k: 1.5, m: 1 },
    { c: [-2, 1.8, 18], r: [4.2, 1.9, 3.3], col: DARK, k: 1.4, m: 1 },
    { g: 'leg3', a: [14, 15.5, 8.5], b: [18, 11, 15], ra: 4.8, rb: 3.3, col: MAIN, k: 3, m: 1 },
    { g: 'leg3', a: [18, 11, 15], b: [16, 3, 16], ra: 3.3, rb: 2.8, col: MAIN, k: 1.5, m: 1 },
    { c: [14, 1.8, 16.5], r: [4.4, 1.9, 3.4], col: DARK, k: 1.4, m: 1 },
    { a: [-22.5, 1.8, 18.6], b: [-25, 0.5, 19.2], ra: 1.2, rb: 0.2, col: CLAW, k: 0.4, m: 1 },
    { a: [-22.5, 1.8, 15.6], b: [-25, 0.5, 15.4], ra: 1.2, rb: 0.2, col: CLAW, k: 0.4, m: 1 },
    { a: [-5.5, 1.8, 19.4], b: [-8, 0.5, 20], ra: 1.2, rb: 0.2, col: CLAW, k: 0.4, m: 1 },
    { a: [-5.5, 1.8, 16.6], b: [-8, 0.5, 16.4], ra: 1.2, rb: 0.2, col: CLAW, k: 0.4, m: 1 },
    { a: [10.5, 1.8, 18], b: [8, 0.5, 18.6], ra: 1.2, rb: 0.2, col: CLAW, k: 0.4, m: 1 },
    { a: [10.5, 1.8, 15], b: [8, 0.5, 14.8], ra: 1.2, rb: 0.2, col: CLAW, k: 0.4, m: 1 },
    // paint: belly, throat, jaw; iris, pupil, glint, nostrils; yellow flank zigzag
    { g: 'torso', paint: 1, c: [0, 11.5, 0], r: [19, 2.6, 8], col: BELLY },
    { g: 'torso', paint: 1, c: [-15.5, 16.5, 0], r: [6, 6, 7.5], rot: [0, 0, 0.3], col: BELLY },
    { g: 'jaw', paint: 1, c: [-30.5, 16.8, 0], r: [9, 2.3, 6], rot: [0, 0, 0.06], col: BELLY },
    { g: 'head', paint: 1, c: [-30.6, 28.8, 11], r: [2.9, 3.1, 2.1], col: '#ffd23a', m: 1 },
    { g: 'head', paint: 1, c: [-31.3, 28.8, 11.6], r: [1.5, 2.1, 1.3], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-32.1, 30.2, 11.6], r: [0.65, 0.65, 0.8], col: '#ffffff', m: 1 },
    { g: 'head', paint: 1, c: [-37.6, 25.3, 2.6], r: [0.9, 0.7, 0.9], col: INK, m: 1 },
    { g: 'torso', paint: 1, a: [-9, 22, 11.4], b: [-1, 17, 11.8], ra: 1.5, rb: 1.5, col: GLOW, m: 1 },
    { g: 'torso', paint: 1, a: [-1, 17, 11.8], b: [3, 21, 12.6], ra: 1.5, rb: 1.5, col: GLOW, m: 1 },
    { g: 'torso', paint: 1, a: [3, 21, 12.6], b: [11, 16.5, 11.4], ra: 1.5, rb: 1.3, col: GLOW, m: 1 },
  ];
  const Z = (piv, amp, up, d) => ({ piv: piv.slice(0, 3), ax: 'z', amp, up, d: d || 0 }); // clip group: turn in the side view (+ = head down / tail up)
  // clip group that carries a part from p to q (x, y) while turning it by t
  const fly = (p, q, t, d) => { const c = Math.cos(t), s = Math.sin(t), u = q[0] - c * p[0] + s * p[1], v = q[1] - s * p[0] - c * p[1], D = 2 - 2 * c; return { piv: [((1 - c) * u - s * v) / D, (s * u + (1 - c) * v) / D, 0], ax: 'z', amp: t, d: d || 0 }; };
  const HJ = [-22, 21.5, 0]; // jaw hinge
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 85, cy: 53, cx: 4,
    anim: {
      head: sw([-13, 24, 0], 'z', 0.07, 0), shard: sw([1.5, 57.5, 0], 'z', 0.2, 0, { up: 'head' }), // the shard hovers up and down between the poles
      tail: sw([21, 20.5, 0], 'y', 0.32, 0.3), tail2: sw([30, 22, 0], 'y', 0.4, -0.3, { up: 'tail' }),
      jaw: Z(HJ, 0, 'head'), maw: Z(HJ, 0, 'head'), horns: Z([-20.5, 33, 0], 0, 'head'), // still in the idle loop, ride on the head
    },
    // strike: head-butt - braces its six feet, shoves the body forward and slams the horseshoe horns down in front, bell tail bouncing up
    atk: {
      torso: Z([4, -150, 0], 0.035), leg1: Z([-17, 3, 0], 0.3), leg2: Z([0, 3, 0], 0.3), leg3: Z([16, 3, 0], 0.3),
      head: Z([-13, 24, 0], 0.35, 'torso', 0.04), horns: Z([-20.5, 33, 0], 0.66, 'head', 0.03), shard: Z([-20.5, 33, 0], 0.6, 'head', 0.11), jaw: Z(HJ, 0, 'head'), maw: Z(HJ, 0, 'head'),
      tail: Z([21, 20.5, 0], 0.4, 'torso', 0.06), tail2: Z([30, 22, 0], 0.5, 'tail', 0.14),
    },
    // cast: head up and mouth open, the iron shard shot off the poles and pointing at the enemy, bell tail raised high
    cast: {
      torso: Z([16, 14, 0], -0.1), head: Z([-13, 24, 0], -0.32, 'torso', 0.04), horns: Z([-20.5, 33, 0], 0.3, 'head', 0.07), jaw: Z(HJ, 0.65, 'head', 0.06), maw: Z(HJ, 0.35, 'head', 0.06),
      shard: fly([-18.5, 57.5], [-58, 56], 1.5, 0.12), tail: Z([21, 20.5, 0], 0.7, 'torso', 0.05), tail2: Z([30, 22, 0], 0.7, 'tail', 0.14),
    }, parts };
})();
