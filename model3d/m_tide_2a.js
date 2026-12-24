// tide_2a 鳞闪鱼 — line concept: a shark whose fins are living breaking waves. Stage a: a small, big-headed young
// shark with a little curling wave for a dorsal fin, a water-crescent tail and the line's silver flank stripe.
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Same span for the whole line.
(function () {
  const MAIN = '#14867f', DARK = '#0a5256', WATER = '#62e6f2', FOAM = '#ffffff', BELLY = '#e8fbf2', IRIS = '#ffd04a', INK = '#10183a';
  const orient = (d, roll) => { const L = Math.hypot(...d), u = d.map((v) => v / L); return [roll || 0, -Math.asin(u[2]), Math.atan2(u[1], u[0])]; };
  // flat leaf between a and b (half-width w, thickness th), optionally finished with a spike
  const leaf = (a, b, w, th, col, o) => {
    o = o || {}; const d = [0, 1, 2].map((i) => b[i] - a[i]), L = Math.hypot(...d), at = (f) => a.map((v, i) => v + d[i] * f);
    const out = [Object.assign({ c: at(0.45), r: [L * (o.spike ? 0.5 : 0.56), w, th], rot: orient(d, o.roll), col, k: o.k || 1.8 }, o.m ? { m: 1 } : {})];
    if (o.spike) out.push(Object.assign({ a: at(0.62), b, ra: th * 0.9, rb: 0.25, col, k: 1.4 }, o.m ? { m: 1 } : {}));
    return out;
  };
  // a curling wave crest: flat segments through pts with half-widths ws
  const crest = (pts, ws, th, col) => pts.slice(0, -1).map((p, i) => { const q = pts[i + 1], d = [q[0] - p[0], q[1] - p[1], 0], L = Math.hypot(...d);
    return { c: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], r: [L * 0.72, ws[i], th], rot: orient(d, 0), col, k: 2.2 }; });
  // idle: swimming — tail stalk and crescent sweep with a lag, pectorals flap, the wave on the back rocks and curls, slight head nod
  const G = (g, ps) => ps.map((p) => Object.assign(p, { g })); // tag generated parts with an animation group
  const ANIM = {
    head: { piv: [-12, 27, 0], ax: 'z', amp: 0.05 }, pec: { piv: [-14, 20, 7], ax: 'x', amp: 0.38, ph: 0.5 },
    wave: { piv: [0, 38, 0], ax: 'z', amp: 0.1 }, curl: { piv: [-5, 46, 0], ax: 'z', amp: 0.18, ph: -0.6, up: 'wave' },
    tail: { piv: [22, 29.5, 0], ax: 'y', amp: 0.35, ph: 0.4 }, fluke: { piv: [28, 32, 0], ax: 'y', amp: 0.4, ph: -0.2, up: 'tail' },
    jaw: { piv: [-20, 22, 0], ax: 'z', amp: 0, up: 'head' }, // still in the idle loop, opens in the clips
  };
  // atk: nip — the whole little body bucks: tail kicks up, nose dives at the enemy with the mouth open
  const ATK = {
    body: { piv: [0, 27, 0], ax: 'z', amp: 0.38 }, head: { piv: [-12, 27, 0], ax: 'z', amp: -0.3, d: 0.04, up: 'body' },
    jaw: { piv: [-20, 22, 0], ax: 'z', amp: 0.66, d: 0.06, up: 'head' }, pec: { piv: [-14, 20, 7], ax: 'z', amp: 0.5, up: 'body', d: 0.07 },
    wave: { piv: [0, 38, 0], ax: 'z', amp: -0.25, d: 0.09, up: 'body' }, curl: { piv: [-5, 46, 0], ax: 'z', amp: -0.35, d: 0.16, up: 'wave' },
    tail: { piv: [22, 29.5, 0], ax: 'z', amp: 0.35, d: 0.06, up: 'body' }, fluke: { piv: [28, 32, 0], ax: 'z', amp: 0.35, d: 0.14, up: 'tail' },
  };
  // cast: wave flick — sits up on its tail, the little wave on its back tips over the head, pectorals spread
  const CAST = {
    body: { piv: [0, 27, 0], ax: 'z', amp: -0.45 }, head: { piv: [-12, 27, 0], ax: 'z', amp: 0.1, up: 'body', d: 0.05 },
    jaw: { piv: [-20, 22, 0], ax: 'z', amp: 0.35, up: 'head', d: 0.07 }, pec: { piv: [-14, 20, 7], ax: 'x', amp: -0.35, up: 'body', d: 0.04 },
    wave: { piv: [0, 38, 0], ax: 'z', amp: 0.32, d: 0.07, up: 'body' }, curl: { piv: [-5, 46, 0], ax: 'z', amp: -0.12, d: 0.14, up: 'wave' },
    tail: { piv: [22, 29.5, 0], ax: 'z', amp: 0.4, up: 'body', d: 0.06 }, fluke: { piv: [28, 32, 0], ax: 'z', amp: 0.35, d: 0.16, up: 'tail' },
  };
  for (const a of Object.values(ANIM)) a.bias = -a.amp * Math.sin(a.ph || 0); // phase 0 = the still pose
  globalThis.MODEL = { yaw: 0.62, pitch: 0.14, span: 72, cy: 66, cx: -6, anim: ANIM, atk: ATK, cast: CAST, parts: [
    // body: big head, short body
    { g: 'body', c: [-4, 26, 0], r: [16, 10.5, 9], col: MAIN, k: 4 },
    { g: 'body', c: [14, 28, 0], r: [11, 7, 6.5], rot: [0, 0, 0.15], col: MAIN, k: 7 },
    { g: 'tail', a: [20, 29, 0], b: [30, 33, 0], ra: 4.6, rb: 2.6, col: MAIN, k: 5 },
    { g: 'head', c: [-22, 27, 0], r: [13, 10.5, 9.5], rot: [0, 0, 0.08], col: MAIN, k: 6 },
    { g: 'head', a: [-26, 27, 0], b: [-37, 25, 0], ra: 7, rb: 3, col: MAIN, k: 4 },
    { g: 'jaw', a: [-20, 21.5, 0], b: [-32, 22, 0], ra: 5, rb: 2.5, col: MAIN, k: 3 },
    // the little wave dorsal: rises from the back and curls forward, white foam on the lip
    { g: 'body', c: [0, 37.5, 0], r: [10, 4.6, 1.8], rot: [0, 0, 0.1], col: WATER, k: 2 },
    { g: 'wave', c: [-3, 42, 0], r: [4.6, 6.4, 1.8], rot: [0, 0, 0.42], col: WATER, k: 2.2 },
    ...G('curl', crest([[-5, 46], [-9, 51], [-14, 51.5], [-18, 48]], [3.6, 3, 2.3], 1.7, WATER)),
    { g: 'curl', c: [-10, 51.6, 0], r: [3.6, 1.9, 2.1], rot: [0, 0, 0.1], col: FOAM, k: 1.4 },
    // water-crescent tail
    ...G('fluke', leaf([27, 33, 0], [43, 50, 0], 4.6, 1.7, WATER, { spike: 1 })),
    ...G('fluke', leaf([27, 31, 0], [40, 20, 0], 3.8, 1.6, WATER, { spike: 1 })),
    // small pectoral fins
    ...G('pec', leaf([-14, 20, 7], [-2, 8, 15], 3.6, 1.6, MAIN, { spike: 1, roll: 1.1, m: 1 })),
    // eyes: round and alert
    { g: 'head', c: [-24, 30, 7.6], r: [4.7, 4.2, 3], col: '#ffffff', k: 0.6, m: 1 },
    // paint: dark back, pale underside, iris, pupil, eye glint, nostril, mouth, gills, silver flank stripe
    { g: 'body', paint: 1, c: [6, 35, 5.6], r: [22, 3.4, 3.4], col: DARK, m: 1 },
    { g: 'body', paint: 1, c: [-12, 16.5, 0], r: [30, 4.6, 10], rot: [0, 0, 0.04], col: BELLY },
    { g: 'head', paint: 1, c: [-25, 29.6, 9.8], r: [3, 3.2, 2.2], col: IRIS, m: 1 },
    { g: 'head', paint: 1, c: [-25.6, 29.6, 10.7], r: [1.5, 2, 1.6], col: INK, m: 1 },
    { g: 'head', paint: 1, c: [-26.4, 31.4, 10.6], r: [0.8, 0.8, 1.4], col: '#ffffff', m: 1 },
    { g: 'head', paint: 1, c: [-35, 27.4, 3.2], r: [1, 0.7, 1], col: INK, m: 1 },
    { g: 'head', paint: 1, a: [-36.5, 23.6, 1.6], b: [-24, 23.2, 7.6], ra: 0.7, rb: 0.6, col: INK, m: 1 },
    { g: 'body', paint: 1, a: [-12, 33, 9], b: [-13, 25, 9.6], ra: 0.7, rb: 0.6, col: DARK, m: 1 },
    { g: 'body', paint: 1, a: [-9, 33, 9.2], b: [-10, 25, 9.8], ra: 0.7, rb: 0.6, col: DARK, m: 1 },
    { g: 'body', paint: 1, a: [-6, 27.5, 9.4], b: [24, 30.4, 5], ra: 1.9, rb: 1, col: FOAM, m: 1 },
  ] };
})();
