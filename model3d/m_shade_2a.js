// shade_2a 墨囊仔 — line concept: an ink sac that got up and walked. Stage a (about 60 units): a round black-violet mantle that
// looks poured over a smoke-grey body, its hem running down in drips; four short tentacles dipped in ink at the ends, two tall
// eye stalks with hooded moon-pale eyes, a stubby siphon in front, and a mantle tip drawn out and hooked over like a wet brush.
// One drop always falls from the tip, lands on its own back rim and is soaked up again (it rises unseen inside the body).
// Units: forward is -x, y up (ground 0), z towards the viewer. m:1 = mirrored in z. Shares span with 2b and 2c.
(function () {
  const INK = '#40345f', DEEP = '#2b2246', SMOKE = '#9a95ae', BONE = '#efe9dc', MOON = '#fff2b0', SLIT = '#17122a';
  const bone = (a, b, ra, rb, col, o) => Object.assign({ a, b, ra, rb, col, k: 1.2 }, o);
  const ball = (c, r, col, o) => Object.assign({ c, r, col, k: 1.2 }, o);
  const H = [-1, 21, 0], HR = [18, 10.5, 15.5], M = [5, 35.5, 0], MR = [19.5, 16, 18.5];
  // point on the body at angle th (0 = face, 90 = viewer side) and height y
  const skin = (th, y, out) => { const t = th * Math.PI / 180, q = Math.sqrt(Math.max(0, 1 - ((y - H[1]) / HR[1]) ** 2)); return [H[0] - Math.cos(t) * (HR[0] * q + out), y, Math.sin(t) * (HR[2] * q + out)]; };
  const parts = [ball(H, HR, SMOKE, { k: 3 })];
  // tentacle legs: hip, knee, foot, curled tip; f = front pair, r = rear pair
  const leg = (n, p) => {
    parts.push(bone(p[0], p[1], 6, 4.8, SMOKE, { g: n + '1', m: 1, k: 3 }), bone(p[1], p[2], 4.8, 3.4, SMOKE, { g: n + '2', m: 1, k: 1.5 }),
      bone(p[2], p[3], 3.4, 2.6, INK, { g: n + '3', m: 1, k: 0.8 }), bone(p[3], p[4], 2.6, 1, INK, { g: n + '3', m: 1, k: 1 }));
  };
  const LF = [[-10, 17, 9], [-20, 14, 16], [-25, 4, 19], [-33, 3, 21], [-37, 8, 21.5]], LR = [[10, 16, 9], [20, 13, 13], [25, 4, 14.5], [31, 3, 17], [35, 8, 18]];
  leg('f', LF); leg('r', LR);
  // siphon
  parts.push(bone([-15, 18, 0], [-25, 16.5, 0], 3.6, 4.2, SMOKE, { g: 'siph', k: 1.6 }), { g: 'siph', paint: 1, c: [-29.3, 16.2, 0], r: [2.2, 2.9, 2.4], col: DEEP });
  // mantle, hem drips
  parts.push(ball(M, MR, INK, { g: 'mantle', k: 0.8 }), ball([0.5, 27, 0], [20.5, 5, 18.6], INK, { k: 3 }));
  for (const [th, y, r] of [[14, 21.5, 2.6], [40, 13.5, 3.3], [68, 19, 2.8], [94, 14, 3.4], [120, 18, 2.8], [150, 13, 3.2], [-22, 16, 3], [-60, 19, 2.8]]) { const q = skin(th, 20, 2.2); parts.push(bone(skin(th, 26, 1.6), [q[0], y, q[2]], r + 1.2, r, INK, { k: 1 })); }
  // mantle tip: a brush drawn out and hooked over backwards
  const T = [[9, 42, 0], [17, 53, 0], [26, 55, 0], [30.5, 48, 0]];
  parts.push(bone(T[0], T[1], 10, 5.6, INK, { g: 'tip1', k: 5 }), bone(T[1], T[2], 5.6, 4, INK, { g: 'tip2', k: 2.5 }), bone(T[2], T[3], 4, 1.8, DEEP, { g: 'tip3', k: 2 }));
  // the falling drop
  const D = [30, 43, 0];
  parts.push(ball(D, [3.4, 3.6, 3.4], DEEP, { g: 'drop', k: 0.8 }), bone(D, [D[0], D[1] + 6.6, 0], 2.8, 0.4, DEEP, { g: 'drop', k: 0.8 }));
  // two smoke bands over the mantle (they multiply on 2b)
  for (const [x, w] of [[2, 2.3], [11, 2]]) parts.push({ g: 'mantle', paint: 1, a: [x, 52, 6], b: [x + 2, 40, 21], ra: w * 0.6, rb: w * 1.2, col: SMOKE });
  // eye stalks; each side has its own groups so that they sway apart
  const G = [-0.78, 0, 0.62];
  const root = [], mid = [];
  for (const s of [1, -1]) {
    const n = s > 0 ? 'near' : 'far', a = [-12, 27, 8 * s], b = [-19, 42, 11.5 * s], e = [-20, 56, 14 * s]; root.push(a); mid.push(b);
    parts.push(bone(a, b, 3.8, 2.3, SMOKE, { g: n + '1', k: 2 }), bone(b, e, 2.3, 2.5, SMOKE, { g: n + '2', k: 1 }));
    parts.push(ball(e, [5.4, 5, 5.4], MOON, { g: n + '2', k: 0.5 }), { g: n + '2', c: [e[0] + 0.3, e[1] + 3.7, e[2]], r: [6.7, 3.3, 6.4], rot: [0, 0, 0.52], col: INK, k: 0.4 });
    parts.push({ g: n + '2', paint: 1, c: [e[0] + G[0] * 4.8, e[1] - 0.9, e[2] + G[2] * 4.8], r: [3.1, 1.5, 3.1], col: SLIT });
  }
  for (const p of parts) if (!p.g) p.g = 'body';   // body moves only in the clips
  // ---- motion ----
  const sw = (piv, ax, amp, ph, up, f) => ({ piv, ax, amp, ph, bias: -amp * Math.sin(ph), up, f: f || 1 });
  const FAR = 400, Mb = [5, 27, 0];
  const anim = {
    mantle: sw(Mb, 'z', 0.05, 0), tip1: sw(T[0], 'z', 0.08, -0.6, 'mantle'), tip2: sw(T[1], 'z', 0.14, -1.2, 'tip1'), tip3: sw(T[2], 'z', 0.12, -1.7, 'tip2'),
    near1: sw(root[0], 'z', 0.1, 0.4), near2: sw(mid[0], 'z', 0.16, -0.3, 'near1'), far1: sw(root[1], 'z', -0.1, 0), far2: sw(mid[1], 'z', -0.16, -0.7, 'far1'),
    siph: sw([-14, 18, 0], 'z', 0.12, 0.8, undefined, 2), f3: sw(LF[2], 'z', -0.2, 0, undefined), r3: sw(LR[2], 'z', 0.2, -1),
    // a far pivot turns a small angle into a slide: down behind the back, up again inside the body
    dropx: sw([D[0], -FAR, 0], 'z', -11 / FAR, Math.PI / 6), drop: sw([D[0] - FAR, D[1], 0], 'z', 13 / FAR, Math.PI / 2, 'dropx'),
  };
  const HIP = [13, 11, 0], body = (o) => Object.assign({ up: 'body' }, o);
  // atk: rears up on the hind pair and whips both front tentacles up and forward, ink tips last; stalks and brush tip lag behind
  const atk = { body: { piv: HIP, ax: 'z', amp: -0.42, wind: 0.25 }, f1: body({ piv: LF[0], ax: 'z', amp: -0.45, wind: 0.2 }), f2: { piv: LF[1], ax: 'z', amp: -0.55, wind: 0.2, d: 0.05, up: 'f1' }, f3: { piv: LF[2], ax: 'z', amp: 0.5, d: 0.1, up: 'f2' },
    siph: body({ piv: [-14, 18, 0], ax: 'z', amp: 0.3 }), mantle: body({ piv: Mb, ax: 'z', amp: 0.12 }), tip1: { piv: T[0], ax: 'z', amp: 0.3, d: 0.08, up: 'mantle' }, tip2: { piv: T[1], ax: 'z', amp: 0.5, d: 0.14, up: 'tip1' }, tip3: { piv: T[2], ax: 'z', amp: 0.3, d: 0.17, up: 'tip2' }, drop: { piv: T[3], ax: 'z', amp: 0.3, d: 0.19, up: 'tip3' },
    near1: body({ piv: root[0], ax: 'z', amp: 0.35, d: 0.04 }), near2: { piv: mid[0], ax: 'z', amp: 0.3, d: 0.09, up: 'near1' }, far1: body({ piv: root[1], ax: 'z', amp: 0.35, d: 0.06 }), far2: { piv: mid[1], ax: 'z', amp: 0.3, d: 0.11, up: 'far1' } };
  // cast: bows, and the hooked tip is thrown over the head like a loaded brush, flicking its drop at the enemy; the stalks duck forward under it
  const cast = { mantle: { piv: Mb, ax: 'z', amp: 0.3 }, tip1: { piv: T[0], ax: 'z', amp: 0.95, d: 0.03, up: 'mantle' }, tip2: { piv: T[1], ax: 'z', amp: 0.9, d: 0.07, up: 'tip1', wind: 0.15 }, tip3: { piv: T[2], ax: 'z', amp: 1.65, d: 0.1, up: 'tip2', wind: 0.1 }, drop: { piv: T[3], ax: 'z', amp: 0.5, d: 0.12, up: 'tip3' },
    near1: { piv: root[0], ax: 'z', amp: 0.75 }, near2: { piv: mid[0], ax: 'z', amp: -0.2, d: 0.05, up: 'near1' }, far1: { piv: root[1], ax: 'z', amp: 0.55 }, far2: { piv: mid[1], ax: 'z', amp: -0.2, d: 0.05, up: 'far1' },
    siph: { piv: [-14, 18, 0], ax: 'z', amp: -0.3 }, f3: { piv: LF[2], ax: 'z', amp: -0.6, d: 0.04 }, r3: { piv: LR[2], ax: 'z', amp: 0.6, d: 0.04 } };
  globalThis.MODEL = { pad: 3, anim, atk, cast, yaw: 0.66, pitch: 0.14, span: 70, cx: 2, cy: 60, parts };
})();
