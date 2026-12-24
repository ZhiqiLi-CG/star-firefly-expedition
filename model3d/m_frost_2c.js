// frost_2c 寒枝灯灵 — the ice lamp grown up (≈122 units): a tall cowled spirit assembled from ice shards. The six shards that
// circled the younger form have locked into a hood round a dark hollow face, where the slit-turned-cross eye burns with the
// same warm lamp light. Two frozen boughs reach out from the shoulders, each hung with long icicles like a dead chandelier;
// the body is one great icicle that never touches the ground. Units: forward is -x, y up (ground 0), z towards the viewer.
(function () {
  const ICE = '#8fd3f2', PALE = '#e9f8ff', MID = '#5aa3dc', DEEP = '#2f5fa8', NIGHT = '#16264f', LAMP = '#ffc65a', CORE = '#fff3c8';
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const bone = (a, b, ra, rb, col, o) => Object.assign({ a, b, ra, rb, col, k: 0.4 }, o);
  // a crystal shard: two cones meeting at the widest point (fraction f of the length)
  const shard = (a, b, r, f, col, o, r0) => { const m = lerp(a, b, f); return [bone(a, m, r0 == null ? r * 0.35 : r0, r, col, o), bone(m, b, r, 0.3, col, Object.assign({}, o, { k: 0.3 }))]; };
  // the pale frozen tip of a shard, as paint
  const tip = (a, b, r, t, o) => bone(lerp(a, b, t), lerp(a, b, 1.02), r * 0.62, 0.9, PALE, Object.assign({}, o, { paint: 1 }));

  const parts = [], add = (...l) => parts.push(...l.flat());
  // ---- body: one long icicle under a shoulder yoke, wrapped by a skirt of hanging shards ----
  add(bone([0, 66, 0], [1, 44, 0], 9, 7, DEEP, { g: 'body' }), bone([1, 44, 0], [7, 5, 0], 7, 0.4, DEEP, { g: 'low', k: 2 }));
  add({ c: [1, 69, 0], r: [11, 6.5, 15], col: DEEP, k: 3, g: 'body' });
  const skirt = (a, b, r, g, m) => { const o = Object.assign({ g }, m ? { m: 1 } : {}); add(shard(a, b, r, 0.35, ICE, o)); add(tip(a, b, r + 0.5, 0.72, o)); };
  skirt([-8, 67, 0], [-12, 26, 0], 5.6, 'sk0');
  skirt([-3, 67, 9], [-4, 18, 14], 5.8, 'sk1', true);
  skirt([8, 66, 7], [15, 22, 10], 5.4, 'sk2', true);
  // ---- the hollow face ----
  add({ c: [4, 90, 0], r: [12, 19, 12], col: MID, k: 1, g: 'head' }, { c: [-3, 88, 0], r: [10, 16, 9.5], col: NIGHT, k: 0.6, g: 'head' });
  // ---- hood: six shards round the face, tallest at the back ----
  const hood = (a, b, r, f, g, m, r0, col) => { const o = Object.assign({ g }, m ? { m: 1 } : {}); add(shard(a, b, r, f, col || ICE, o, r0)); add(tip(a, b, r + 0.6, 0.74, o)); };
  hood([7, 68, 0], [18, 126, 0], 11, 0.45, 'hb', false, 7, MID);
  hood([4, 67, 9], [10, 114, 17], 7.5, 0.45, 'hs', true, 5);
  // the front pair leans together over the face as a pointed arch, closed by a keystone crystal
  add(bone([-6, 66, 8], [-8, 88, 13], 1.4, 4.2, ICE, { g: 'hf', m: 1, k: 0.4 }), bone([-8, 88, 13], [-11.5, 113, 1], 4.2, 0.5, ICE, { g: 'hf', m: 1, k: 0.4 }));
  add(shard([-12, 101, 0], [-9, 124, 0], 4, 0.4, PALE, { g: 'head' }, 0.4));
  // ---- cross eye: the lamp ----
  const eye = (ry, rz, col, dx) => ({ paint: 1, c: [-13, 87, 0], r: [dx, ry, rz], col, g: 'head' });
  add(eye(9.5, 1.5, LAMP, 6), eye(1.6, 7, LAMP, 7), eye(5, 0.8, CORE, 6), eye(0.8, 3.6, CORE, 6));
  // ---- boughs ----
  const S = [2, 70, 12], E = [4, 83, 29], H = [0, 80, 50];
  add(bone(S, E, 5, 3.6, DEEP, { g: 'arm', m: 1, k: 2 }), bone(E, H, 3.6, 2.4, DEEP, { g: 'arm', m: 1, k: 1 }));
  add(shard([3, 81, 28], [9, 105, 37], 3.6, 0.35, ICE, { g: 'arm', m: 1 }), shard([0, 79, 47], [-1, 91, 62], 2.8, 0.35, ICE, { g: 'arm', m: 1 }));
  const drops = { d1: [[4, 80, 27], [4, 53, 28], 3.6], d2: [[2, 82, 38], [2, 42, 39.5], 4], d3: [[0, 80, 50], [-2, 25, 52], 5] };
  for (const g in drops) { const [a, b, r] = drops[g], o = { g, m: 1 }; add(shard(a, b, r, 0.3, ICE, o, 1.4), tip(a, b, r + 0.5, 0.7, o)); }

  // ---- motion ----
  const j = (piv, ax, amp, ph, up, x) => Object.assign({ piv, ax, amp, ph, up }, x);
  const piv = { d1: drops.d1[0], d2: drops.d2[0], d3: drops.d3[0], sk0: [-7, 66, 0], sk1: [-2, 66, 8], sk2: [7, 65, 6], hb: [7, 70, 0], hs: [4, 69, 9], hf: [-7, 68, 8], low: [1, 46, 0], head: [2, 72, 0], body: [0, 66, 0] };
  const anim = {
    body: j(piv.body, 'z', 0.03, 0), low: j(piv.low, 'z', 0.12, -0.7, 'body'), head: j(piv.head, 'z', 0.04, -0.4, 'body'),
    hb: j(piv.hb, 'z', -0.05, -0.8, 'head'), hs: j(piv.hs, 'x', 0.05, -0.8, 'head'), hf: j(piv.hf, 'x', 0.05, -1.2, 'head'),
    arm: j(S, 'x', 0.07, 0, 'body'),
    d1: j(piv.d1, 'z', 0.13, -0.6, 'arm'), d2: j(piv.d2, 'z', 0.17, -1.1, 'arm'), d3: j(piv.d3, 'z', 0.21, -1.6, 'arm'),
    sk0: j(piv.sk0, 'z', 0.07, -0.5, 'body'), sk1: j(piv.sk1, 'x', 0.07, -0.9, 'body'), sk2: j(piv.sk2, 'z', 0.08, -1.3, 'body'),
  };
  const c = (g, ax, amp, d, up, x) => Object.assign({ piv: piv[g] || S, ax, amp, d, up }, x);
  // atk: the boughs draw back, then scythe across the front, near side first; every icicle whips through after its bough
  const atk = {
    body: c('body', 'z', 0.22, 0, undefined, { wind: 0.6 }), low: c('low', 'z', 0.5, 0.1, 'body'), head: c('head', 'z', 0.12, 0.04, 'body'),
    arm: c('arm', 'y', -0.95, 0.03, 'body', { alt: 1, wind: 0.62 }),
    d1: c('d1', 'z', -0.7, 0.07, 'arm', { alt: 1, wind: 0.55 }), d2: c('d2', 'z', -0.95, 0.1, 'arm', { alt: 1, wind: 0.55 }), d3: c('d3', 'z', -1.15, 0.13, 'arm', { alt: 1, wind: 0.55, rebound: 0.14 }),
    sk0: c('sk0', 'z', 0.2, 0.08, 'body'), sk1: c('sk1', 'x', -0.2, 0.1, 'body'), sk2: c('sk2', 'z', 0.35, 0.12, 'body'), hb: c('hb', 'z', 0.12, 0.08, 'head'),
  };
  // cast: the hood opens like a bud, the boughs rise and the icicles spread into a fan of rays round the lamp
  const cast = {
    body: c('body', 'z', -0.08, 0), low: c('low', 'z', -0.15, 0.06, 'body'), head: c('head', 'z', -0.05, 0.03, 'body'),
    hb: c('hb', 'z', -0.2, 0.06, 'head'), hs: c('hs', 'x', 0.38, 0.05, 'head'), hf: c('hf', 'x', 0.5, 0.03, 'head'),
    arm: c('arm', 'x', -0.35, 0.02, 'body'),
    d1: c('d1', 'x', -0.2, 0.05, 'arm'), d2: c('d2', 'x', -0.36, 0.08, 'arm'), d3: c('d3', 'x', -0.55, 0.11, 'arm'),
    sk0: c('sk0', 'z', -0.3, 0.06, 'body'), sk1: c('sk1', 'x', -0.4, 0.08, 'body'), sk2: c('sk2', 'z', 0.35, 0.1, 'body'),
  };
  globalThis.MODEL = { pad: 6, anim, atk, cast, yaw: 0.9, pitch: 0.12, span: 66, cx: 1, cy: 62, parts };
})();
