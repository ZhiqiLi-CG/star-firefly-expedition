// venom_2a 鬼伞菇 — a swamp ink-cap that got up and walked (≈58 units): a tall plum bell shedding bone-pale shaggy scales,
// pulled low over two narrow lime eyes; its rim is melting into sickly lime drips. Bone stalk with a torn ring for a collar,
// and it creeps on five wet-teal roots. Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z.
(function () {
  const PLUM = '#9c2f6e', LIME = '#bfdc3a', BONE = '#eadfc4', TEAL = '#1f5552', NIGHT = '#132a30';
  const bone = (a, b, ra, rb, col, o) => Object.assign({ a, b, ra, rb, col, k: 1 }, o);
  // the cap is built level and tipped forward over the face by T about P
  const T = 0.12, P = [0, 30, 0], C = Math.cos(T), S = Math.sin(T);
  const tp = ([x, y, z]) => [P[0] + (x - P[0]) * C - (y - P[1]) * S, P[1] + (x - P[0]) * S + (y - P[1]) * C, z];
  const rim = (deg, R, y) => { const t = deg * Math.PI / 180; return tp([-R * Math.cos(t), y, R * Math.sin(t)]); };
  const cap = { g: 'cap' }, parts = [];
  // ---- stalk, collar ----
  parts.push(bone([1, 13, 0], [0, 31, 0], 10, 9, BONE, { g: 'body' }),
    { g: 'body', c: [1, 14.5, 0], r: [13.4, 2.4, 13.4], rot: [0, 0, 0.1], col: BONE, k: 0.5 });
  for (const d of [20, 75, 130]) { const t = d * Math.PI / 180, x = -Math.cos(t), z = Math.sin(t);
    parts.push(bone([1 + 11.5 * x, 14, 11.5 * z], [1 + 15.5 * x, 7.5, 15.5 * z], 3, 0.6, BONE, { g: 'body', m: 1 })); }
  // ---- roots: knee up, toe out ----
  const root = (deg, L, g, m) => { const t = deg * Math.PI / 180, x = -Math.cos(t), z = Math.sin(t), at = (r, y) => [2 + r * x, y, r * z];
    const o = { g }; if (m) o.m = 1;
    parts.push(bone(at(4, 8), at(L * 0.62, 11), 5, 3.4, TEAL, { ...o, k: 0.6 }), bone(at(L * 0.62, 11), at(L, 2), 3.4, 2, TEAL, { ...o, k: 1.5 }), bone(at(L, 2), at(L + 8, 1.2), 2, 0.6, TEAL, { ...o, k: 1 })); };
  root(38, 22, 'legF', true); root(112, 22, 'legM', true); root(180, 24, 'legB');
  // ---- cap ----
  const E = (y, r, col, k) => parts.push({ ...cap, c: tp([0, y, 0]), r, rot: [0, 0, T], col, k });
  E(31, [18.5, 3.6, 18.5], NIGHT, 0.4);
  E(34.5, [21.5, 4.8, 21.5], PLUM, 0.6); E(41, [18.5, 13, 18.5], PLUM, 5); E(50, [13.5, 11.5, 13.5], PLUM, 5);
  parts.push({ g: 'tip', c: tp([1.5, 59, 0]), r: [8, 5.5, 8], rot: [0, 0, T - 0.25], col: BONE, k: 0.6 });
  // shaggy scales: broad at the root, hanging down the bell with their torn points lifted off it, two staggered rings
  const scale = (d, R0, y0, R1, y1, r) => parts.push(bone(rim(d, R0, y0), rim(d, R1, y1), r, 0.8, BONE, { ...cap, k: 0.4 }));
  for (const d of [-15, 40, 95, 150, 205, 285]) scale(d, 9.5, 55, 18.5, 46, 4);
  for (const d of [10, 66, 122, 178, 245, 315]) scale(d, 14.6, 46.5, 23, 38.5, 3.6);
  // ---- melting rim: uneven drips, longest at the sides so the face stays clear ----
  const drip = (d, l, r, g) => { const a = rim(d, 20.5, 33), b = rim(d, 21, 33 - l); parts.push(bone(a, b, r, r * 0.55, LIME, { g, k: 0.8 }), { g, c: [b[0], b[1] - 0.6, b[2]], r: [r * 0.85, r * 1.05, r * 0.85], col: LIME, k: 1 }); };
  for (const [d, l, r] of [[-75, 9, 2.6], [-38, 4, 2.3], [46, 6, 2.5], [84, 13, 3], [118, 6, 2.5], [152, 10, 2.8], [205, 7, 2.6]]) drip(d, l, r, 'drip');
  // paint: lime hem
  parts.push({ ...cap, paint: 1, c: tp([0, 32.8, 0]), r: [25, 2.6, 25], rot: [0, 0, T], col: LIME });
  // ---- face in the shade of the cap ----
  parts.push({ g: 'body', paint: 1, c: [-4, 27, 0], r: [12, 9, 13], col: NIGHT },
    { g: 'body', paint: 1, c: [-9, 23.2, 4.3], r: [4, 2.7, 3.2], rot: [0.45, 0, 0], col: LIME, m: 1 },
    { g: 'body', paint: 1, c: [-10, 23.2, 4], r: [4, 2.7, 0.8], col: NIGHT, m: 1 });
  // heavy slanted lids narrow the eyes
  parts.push(bone([-13, 24, 1.6], [-9, 28.4, 9], 1.5, 2.6, NIGHT, { g: 'body', paint: 1, m: 1 }));
  // ---- motion ----
  const j = (piv, ax, amp, ph, up) => ({ piv, ax, amp, ph, up }), c = (piv, ax, amp, d, up, x) => Object.assign({ piv, ax, amp, d, up }, x);
  const B = [1, 9, 0], K = [0, 30, 0], N = tp([1, 55, 0]), D = tp([0, 33, 0]), F = [-2, 9, 3], M = [2, 9, 5], R = [7, 9, 0];
  globalThis.MODEL = { yaw: 0.95, pitch: 0.12, span: 72, cx: 4, cy: 58, pad: 5, parts,
    anim: { body: j(B, 'z', 0.05, 0), cap: j(K, 'z', 0.07, -0.7, 'body'), tip: j(N, 'z', 0.08, -1.4, 'cap'), drip: j(D, 'x', 0.05, -1.2, 'cap'), legF: { piv: F, ax: 'z', amp: 0.04, alt: 1 } },
    // atk: rears back on the hind root and brings the whole cap down like a hammer
    atk: { body: c(B, 'z', 0.5, 0, undefined, { wind: 0.7 }), cap: c(K, 'z', 0.42, 0.05, 'body', { wind: 0.7 }), tip: c(N, 'z', 0.2, 0.12, 'cap'), drip: c(D, 'z', -0.14, 0.1, 'cap'),
      legF: c(F, 'z', 0.35, 0.02, undefined, { wind: 1.4, rebound: 0 }), legB: c(R, 'z', 0.15, 0.02) },
    // cast: the bell tips back and opens, showing the dark gills and the whole face; spores go out from under it
    cast: { body: c(B, 'z', -0.12, 0), cap: c(K, 'z', -0.5, 0.04, 'body'), tip: c(N, 'z', -0.2, 0.1, 'cap'), drip: c(D, 'z', 0.12, 0.08, 'cap'), legF: c(F, 'z', -0.3, 0.03), legM: c(M, 'x', -0.12, 0.05) },
  };
})();
