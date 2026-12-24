// 星萤远征 battle_stage.js — the set a battle is played on (G.BattleStage), drawn by battle_ui.js.
//   far   the place's painting (G.drawBackdrop), reframed so that both creatures stand below the horizon, its distance softened
//   air   a mist belt that drifts along the horizon, light shafts, motes of the place (embers, snow, spores ...)
//   mid   a calm glow behind each creature, a light pool on the ground, two solid platforms in the place's own material
//   near  dark shapes at the two edges and a few large motes, in front of the creatures
// Everything that does not move is painted once per battle into three canvases; a frame is a few drawImage calls.
(function () {
  const G = window.G, W = 960, H = 600, TAU = Math.PI * 2, INK = [10, 14, 34];
  const CV = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const css = (c, a) => `rgba(${c.map((v) => Math.round(G.clamp(v, 0, 255))).join(',')},${a == null ? 1 : a})`;
  const WHITE = [255, 255, 255], lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, sat = (c, k) => { const m = lum(c); return c.map((v) => G.clamp(m + (v - m) * k, 0, 255)); };

  // mat: platform material; top / side: its colours before the light of the place is mixed in; accent: inlays and glows
  // air: kind of motes; near: shapes at the edges; shaft: strength of the light shafts per variant
  const SET = {
    forest: { mat: 'turf', top: '#79c257', side: '#7a5638', accent: '#fff0a0', air: 'spore', near: 'leaf', shaft: [0.5, 0.8, 0] },
    ocean: { mat: 'shoal', top: '#e8d6a8', side: '#a98f78', accent: '#dffaff', air: 'bubble', near: 'coral', shaft: [0, 0, 0] },
    volcano: { mat: 'basalt', top: '#6b5560', side: '#3a2a36', accent: '#ff9a3c', air: 'ember', near: 'rock', shaft: [0, 0, 0] },
    storm: { mat: 'coil', top: '#9a98c4', side: '#4b4a78', accent: '#ffe27a', air: 'spark', near: 'rail', shaft: [0, 0, 0] },
    canyon: { mat: 'strata', top: '#e3ab72', side: '#a8623c', accent: '#ffe0a8', air: 'dust', near: 'rock', shaft: [0.4, 0, 0] },
    sky: { mat: 'turf', top: '#8ecb86', side: '#a08a74', accent: '#ffffff', air: 'petal', near: 'cloud', shaft: [0.45, 0.4, 0], puff: 1 },
    nebula: { mat: 'glass', top: '#5b4fa6', side: '#2b2468', accent: '#ffe6a0', air: 'star', near: 'crystal', shaft: [0, 0, 0] },
    swamp: { mat: 'pad', top: '#6fae62', side: '#3f6b4a', accent: '#e4ff9a', air: 'spore', near: 'reed', shaft: [0.6, 0, 0.3] },
    wreck: { mat: 'deck', top: '#8b93a6', side: '#474e63', accent: '#ffb648', air: 'dust', near: 'rail', shaft: [0.35, 0.3, 0] },
    ice: { mat: 'ice', top: '#e6f6ff', side: '#7fbfe6', accent: '#ffffff', air: 'snow', near: 'crystal', shaft: [0, 0, 0] },
    dusk: { mat: 'slate', top: '#7d72a8', side: '#40386a', accent: '#ffe3a0', air: 'spore', near: 'leaf', shaft: [0, 0.35, 0] },
    arena: { mat: 'ring', top: '#d9a77c', side: '#8f5a44', accent: '#c8453c', air: 'dust', near: 'rock', shaft: [0.35, 0, 0] },
    dune: { mat: 'ripple', top: '#f0cda0', side: '#bf8a78', accent: '#fff4dc', air: 'dust', near: 'rock', shaft: [0, 0, 0] },
    rift: { mat: 'basalt', top: '#54688c', side: '#22304f', accent: '#8fe8ff', air: 'spark', near: 'crystal', shaft: [0, 0, 0] },
  };
  // where the light of a painting stands: -1 left, 1 right (default)
  const LEFT = new Set(['sky_0', 'sky_1', 'sky_2', 'ocean_1', 'ocean_2', 'ice_0', 'canyon_2', 'dusk_2', 'dune_0', 'dune_2', 'volcano_0', 'volcano_1', 'arena_2', 'storm_0', 'storm_1']);
  // paintings whose ground starts lower than usual are lifted further [extra pixels]
  const LIFT = { wreck_0: 12, wreck_1: 12, canyon_1: 14, arena_1: 18 };
  const Z = 1.04, keyOf = (bd) => bd.theme + '_' + (bd.variant || 0);

  // ---------------------------------------------------------------- which place
  let from = null; // the last place the player stood in before the battle
  if (G.on) G.on('scene', (d) => { if (d.name !== 'battle') from = { name: d.name, p: d.params || {} }; });
  function areaHere() { const p = from && from.name === 'world' && G.PLANETS[from.p.planet]; return p ? p.areas.find((a) => a.id === from.p.area) || p.areas[0] : null; }
  function pick(opts) { // the caller's backdrop, else the current place, else the home of the first foe
    if (opts.backdrop) return opts.backdrop;
    const a = areaHere(); if (a && a.backdrop) return a.backdrop;
    const f = opts.foes && opts.foes[0], sp = f && G.SPECIES[f.sp], els = (sp && sp.el) || [];
    for (const el of els) for (const id in G.PLANETS) if (G.PLANETS[id].el === el) return G.PLANETS[id].areas[0].backdrop;
    return G.PLANETS.verda.areas[0].backdrop;
  }
  const skyOn = () => { try { return !!(from && from.name === 'world' && G.sky && G.sky.now(from.p.planet)); } catch (e) { return false; } };

  // ---------------------------------------------------------------- painting helpers
  const poly = (c, p) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); };
  const oval = (c, x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); };
  function glow(c, x, y, rx, ry, col, a) { // soft oval of light (or shade)
    c.save(); c.translate(x, y); c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, css(col, a)); g.addColorStop(0.55, css(col, a * 0.55)); g.addColorStop(1, css(col, 0));
    c.fillStyle = g; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore();
  }
  function average(c, x, y, w, h) { const d = c.getImageData(x, y, w, h).data, s = [0, 0, 0]; let n = 0; for (let i = 0; i < d.length; i += 28) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; } return s.map((v) => v / n); }

  // ---------------------------------------------------------------- far: the painting itself
  function paintFar(bd, art, lift) {
    const raw = CV(W, H), x = raw.getContext('2d', { willReadFrequently: true });
    const live = art && art.live; if (art) art.live = null;
    try { G.drawBackdrop(x, bd, 0); } finally { if (art) art.live = live; }
    const far = CV(W, H), c = far.getContext('2d', { willReadFrequently: true }), dx = -(Z - 1) * W / 2;
    c.drawImage(raw, 0, H - 60, W, 60, 0, H - 90, W, 90); // the lifted picture ends above the lower edge: stretch its ground
    c.drawImage(raw, dx, -lift, W * Z, H * Z);
    if ('filter' in c) { // the distance: a little softer and paler than what stands in front, strongest behind the foe
      const s = CV(W, H), q = s.getContext('2d');
      q.filter = 'blur(1.2px) saturate(0.96)'; q.drawImage(far, 0, 0); q.filter = 'none';
      q.globalCompositeOperation = 'destination-in';
      const g = q.createLinearGradient(0, 0, 0, 330); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(0.75, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      q.fillStyle = g; q.fillRect(0, 0, W, H); c.drawImage(s, 0, 0);
    }
    return far;
  }

  // ---------------------------------------------------------------- platforms
  // outline of a platform: points around an oval, w = how uneven the edge is
  function outline(x, y, rx, ry, n, w, r) { const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = 1 + (r() - 0.5) * w; p.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); } return p; }
  function platform(c, S, L, pos, near, r) {
    const f = near ? 1.18 : 1, x = pos.x, y = pos.y + (near ? 2 : 3), rx = pos.rx * 1.24, ry = pos.ry * 1.3, th = (near ? 19 : 15), m = S.mat, lx = L.lx;
    const rough = { basalt: [15, 0.12], strata: [17, 0.1], slate: [11, 0.1], ice: [13, 0.13], turf: [40, 0.05], shoal: [30, 0.07], ripple: [48, 0.012], glass: [8, 0] }[m] || [64, 0];
    const P = m === 'glass' ? Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * TAU; return [x + Math.cos(a) * rx * 1.04, y + Math.sin(a) * ry * 1.06]; }) : outline(x, y, rx, ry, rough[0], rough[1], r);
    const top = L.top, side = L.side, line = css(mix(side, INK, 0.62)), lw = near ? 2.4 : 1.9;
    const lower = (d, k) => P.map(([a, b]) => [x + (a - x) * k, b + d]);
    glow(c, x - lx * 14, y + th + 6, rx * 1.3, ry * 1.55, INK, 0.62);
    if (S.puff) for (let i = 0; i < 9; i++) { const u = (i / 8) * 2 - 1, q = (0.75 + r() * 0.5) * 15 * f; oval(c, x + u * rx * 0.94, y + th + Math.sqrt(1 - u * u * 0.9) * ry * 0.9 + 4, q * 1.7, q * 0.72); c.fillStyle = css(mix(L.haze, WHITE, 0.55), 0.92); c.fill(); }
    // body: every edge of the front half is one flat facet, shaded by the way it looks
    const B = lower(th, 0.94), n = P.length;
    c.lineJoin = 'round';
    poly(c, B); c.fillStyle = css(mix(side, INK, 0.3)); c.fill(); c.strokeStyle = line; c.lineWidth = lw * 2; c.stroke();
    poly(c, P); c.stroke();
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], u = B[(i + 1) % n], v = B[i]; if ((a[1] + b[1]) / 2 < y - 2) continue; const e = ((a[0] + b[0]) / 2 - x) / rx; poly(c, [a, b, u, v]); const col = mix(side, e * lx > 0 ? mix(L.light, WHITE, 0.2) : INK, Math.abs(e) * (e * lx > 0 ? 0.3 : 0.4)); c.fillStyle = c.strokeStyle = css(col); c.lineWidth = 0.8; c.fill(); c.stroke(); }
    const onSide = (fn) => { c.save(); poly(c, B.concat()); c.beginPath(); P.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.moveTo(B[0][0], B[0][1]); B.forEach((q) => c.lineTo(q[0], q[1])); c.closePath(); c.rect(x - rx * 0.96, y, rx * 1.92, th * 0.9); c.clip(); fn(); c.restore(); };
    const arc = (d, k, a0, a1) => { c.beginPath(); c.ellipse(x, y + d, rx * k, ry * k, 0, a0, a1); };
    if (m === 'strata') onSide(() => { for (let i = 1; i < 3; i++) { arc((th / 3) * i, 0.985, 0.05, Math.PI - 0.05); c.strokeStyle = css(mix(side, i % 2 ? INK : L.light, 0.35), 0.8); c.lineWidth = i % 2 ? 2 : 3; c.stroke(); } });
    if (m === 'deck' || m === 'ring') onSide(() => { const k = m === 'deck' ? 26 : 14; for (let i = 0; i < k; i++) { const a = (i / k) * Math.PI, b = ((i + 0.5) / k) * Math.PI; if (m === 'ring') { c.beginPath(); c.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry); c.lineTo(x + Math.cos(a) * rx * 0.95, y + Math.sin(a) * ry + th); c.strokeStyle = css(mix(side, INK, 0.45), 0.8); c.lineWidth = 1.6; c.stroke(); continue; } poly(c, [[x + Math.cos(a) * rx, y + Math.sin(a) * ry + 4], [x + Math.cos(b) * rx, y + Math.sin(b) * ry + 4], [x + Math.cos(b) * rx - 5, y + Math.sin(b) * ry + 11], [x + Math.cos(a) * rx - 5, y + Math.sin(a) * ry + 11]]); c.fillStyle = css(mix(S.acc, L.ground, 0.15), 0.9); c.fill(); } });
    if (m === 'coil' || m === 'glass') { arc(th * 0.55, 0.985, 0.08, Math.PI - 0.08); c.strokeStyle = css(S.acc, 0.25); c.lineWidth = 7; c.stroke(); c.strokeStyle = css(S.acc, 0.95); c.lineWidth = 2; c.stroke(); }
    // top: flat, one lighter plane towards the light and a bright lip along the front edge
    poly(c, P); c.fillStyle = css(top); c.fill();
    c.save(); poly(c, P); c.clip();
    oval(c, x + lx * rx * 0.34, y - ry * 0.12, rx * 0.86, ry * 0.86); c.fillStyle = css(L.lit); c.fill();
    const inkT = mix(top, INK, 0.42), acc = S.acc;
    if (m === 'turf') { for (let i = 0; i < 30; i++) { const a = r() * TAU, k = 0.45 + r() * 0.5, u = x + Math.cos(a) * rx * k, v = y + Math.sin(a) * ry * k, q = (3 + r() * 3) * f; c.beginPath(); c.moveTo(u - q, v); c.lineTo(u - q * 0.6, v - q * 1.2); c.lineTo(u, v); c.lineTo(u + q * 0.5, v - q * 1.5); c.lineTo(u + q, v); c.closePath(); c.fillStyle = css(i % 3 ? mix(top, INK, 0.2) : mix(L.lit, WHITE, 0.3)); c.fill(); } }
    if (m === 'shoal' || m === 'ripple') { const k = m === 'ripple' ? 4 : 2; for (let i = 0; i < k; i++) { arc(0, 0.9 - i * 0.17, 0, TAU); c.strokeStyle = css(i % 2 ? mix(top, INK, 0.2) : mix(top, L.light, 0.6), 0.75); c.lineWidth = m === 'ripple' ? 3 : 2.4; c.stroke(); } }
    if (m === 'basalt' || m === 'slate' || m === 'strata' || m === 'ice') { // cracks run in from the edge; they glow where the place has fire or crystal in the stone
      const hot = m === 'basalt'; for (let i = 0; i < (hot ? 7 : 6); i++) { const q = P[Math.floor((i / 7) * n + r() * 1.5) % n]; let u = q[0], v = q[1]; c.beginPath(); c.moveTo(u, v); for (let k = 0; k < 3; k++) { u += (x - u) * (0.16 + r() * 0.12) + (r() - 0.5) * 16; v += (y - v) * 0.2 + (r() - 0.5) * 5; c.lineTo(u, v); } if (hot) { c.strokeStyle = css(acc, 0.3); c.lineWidth = 6; c.stroke(); } c.strokeStyle = hot ? css(acc, 0.95) : m === 'ice' ? css(mix(L.side, WHITE, 0.15), 0.8) : css(inkT, 0.6); c.lineWidth = hot ? 2 : 1.6; c.stroke(); } }
    if (m === 'slate') { oval(c, x, y, rx * 0.74, ry * 0.74); c.strokeStyle = css(acc, 0.75); c.lineWidth = 2; c.stroke(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; oval(c, x + Math.cos(a) * rx * 0.86, y + Math.sin(a) * ry * 0.86, 4 * f, 1.8 * f); c.fillStyle = css(acc, i % 2 ? 0.45 : 0.9); c.fill(); } }
    if (m === 'ring') { arc(0, 0.86, 0, TAU); c.strokeStyle = css(mix(acc, L.ground, 0.2)); c.lineWidth = 6 * f; c.stroke(); arc(0, 0.76, 0, TAU); c.strokeStyle = css(inkT, 0.55); c.lineWidth = 1.5; c.stroke(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * rx * 0.76, y + Math.sin(a) * ry * 0.76); c.lineTo(x + Math.cos(a) * rx * 0.5, y + Math.sin(a) * ry * 0.5); c.stroke(); } }
    if (m === 'coil' || m === 'deck') { for (const k of [0.88, 0.62]) { arc(0, k, 0, TAU); c.strokeStyle = css(inkT, 0.7); c.lineWidth = 1.8; c.stroke(); } for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * TAU; if (m === 'coil') { arc(0, 0.75, a - 0.1, a + 0.1); c.strokeStyle = css(acc, i % 2 ? 0.85 : 0.35); c.lineWidth = 3.4 * f; c.stroke(); } else { oval(c, x + Math.cos(a) * rx * 0.75, y + Math.sin(a) * ry * 0.75, 3.4 * f, 1.7 * f); c.fillStyle = css(inkT, 0.85); c.fill(); } } }
    if (m === 'glass') { arc(0, 0.8, 0, TAU); c.strokeStyle = css(acc, 0.85); c.lineWidth = 1.8; c.stroke(); let q = null; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + r() * 0.4, k = 0.86 + r() * 0.08, u = x + Math.cos(a) * rx * k, v = y + Math.sin(a) * ry * k; if (q) { c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(u, v); c.strokeStyle = css(WHITE, 0.35); c.lineWidth = 1; c.stroke(); } oval(c, u, v, 3 * f, 1.8 * f); c.fillStyle = css(WHITE, 0.95); c.fill(); q = [u, v]; } }
    if (m === 'pad') { for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + 0.12; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a + 0.12) * rx * 0.5, y + Math.sin(a + 0.12) * ry * 0.5, x + Math.cos(a) * rx * 0.95, y + Math.sin(a) * ry * 0.95); c.strokeStyle = css(mix(top, L.light, 0.55), 0.8); c.lineWidth = 2; c.stroke(); } arc(0, 0.95, 0, TAU); c.strokeStyle = css(mix(top, acc, 0.55)); c.lineWidth = 5 * f; c.stroke(); }
    c.restore();
    if (m === 'turf') { // the grass hangs over the edge
      c.beginPath(); const N = near ? 30 : 24; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI, u = x + Math.cos(a) * rx, v = y + Math.sin(a) * ry; if (!i) c.moveTo(u + 2, v - 3); else { const b = ((i - 0.5) / N) * Math.PI, d = 5 + r() * 6; c.quadraticCurveTo(x + Math.cos(b) * rx * 1.01, y + Math.sin(b) * ry + d * 1.7, u, v); } } for (let i = N; i >= 0; i--) { const a = (i / N) * Math.PI; c.lineTo(x + Math.cos(a) * rx * 0.97, y + Math.sin(a) * ry * 0.93 - 2); } c.closePath(); c.fillStyle = css(mix(top, INK, 0.1)); c.fill();
      for (let i = 0; i < 6; i++) { const a = (i < 3 ? 0.12 + i * 0.12 : 2.6 + (i - 3) * 0.14) + r() * 0.05, u = x + Math.cos(a) * rx * 0.9, v = y + Math.sin(a) * ry * 0.86, col = [acc, hex('#ffffff'), hex('#ffb7cf')][i % 3]; for (let k = 0; k < 5; k++) { const e = (k / 5) * TAU; oval(c, u + Math.cos(e) * 3 * f, v - 4 + Math.sin(e) * 2.2 * f, 2.1 * f, 1.7 * f); c.fillStyle = css(mix(col, L.ground, 0.12)); c.fill(); } oval(c, u, v - 4, 1.6 * f, 1.4 * f); c.fillStyle = '#f2b73c'; c.fill(); }
    } else { // lit lip
      c.save(); poly(c, P); c.clip(); c.beginPath(); P.forEach(([a, b], i) => { const u = a, v = b - 1.4; if (i) c.lineTo(u, v); else c.moveTo(u, v); }); c.closePath(); c.strokeStyle = css(mix(top, L.light, 0.7), 0.95); c.lineWidth = 2.4; c.stroke(); c.restore();
    }
    // stones, shells or shards beside the platform tie it to the ground
    if (!/pad|deck|coil|glass/.test(m)) for (let i = 0; i < 6; i++) { const a = (i < 3 ? -0.05 + i * 0.28 : 2.6 + (i - 3) * 0.28), u = x + Math.cos(a) * rx * (1.04 + r() * 0.07), v = y + Math.sin(a) * ry * 1.05 + th + 1, q = (5 + r() * 7) * f, tall = m === 'ice' ? 1.7 : 0.9; const A = [[u - q, v], [u - q * 0.6, v - q * tall * 0.8], [u + q * 0.15, v - q * tall], [u + q * 0.8, v - q * 0.5], [u + q, v]]; poly(c, A); c.fillStyle = css(side); c.strokeStyle = line; c.lineWidth = 1.6; c.fill(); c.stroke(); poly(c, lx > 0 ? [A[2], A[3], A[4], [u + q * 0.2, v]] : [A[0], A[1], A[2], [u - q * 0.1, v]]); c.fillStyle = css(mix(side, L.light, 0.35)); c.fill(); }
    // where the creature touches the ground, the shadow falls away from the light
    glow(c, x - lx * 10, y + 3, rx * 0.7, ry * 0.66, mix(top, INK, 0.85), 0.62);
  }

  // ---------------------------------------------------------------- mid: haze, light pool, platforms, vignette
  function paintMid(S, L, POS, r) {
    const cv = CV(W, H), c = cv.getContext('2d');
    let g = c.createLinearGradient(0, 120, 0, 330); g.addColorStop(0, css(L.haze, 0)); g.addColorStop(0.7, css(L.haze, 0.26)); g.addColorStop(1, css(L.haze, 0));
    c.fillStyle = g; c.fillRect(0, 120, W, 210);
    glow(c, POS.f.x, POS.f.y - 74, 200, 140, L.haze, 0.52); glow(c, POS.p.x, POS.p.y - 80, 210, 150, L.haze, 0.3);
    glow(c, 470, 392, 520, 110, L.light, 0.14);  // light pool across the fighting ground
    g = c.createRadialGradient(W / 2, 270, 300, W / 2, 290, 660); g.addColorStop(0, css(INK, 0)); g.addColorStop(1, css(INK, 0.46)); c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createLinearGradient(0, 430, 0, H); g.addColorStop(0, css(INK, 0)); g.addColorStop(1, css(INK, 0.6)); c.fillStyle = g; c.fillRect(0, 430, W, 170);
    platform(c, S, L, POS.f, false, r); platform(c, S, L, POS.p, true, r);
    return cv;
  }

  // ---------------------------------------------------------------- near: dark shapes at the lower left and the right edge
  function clump(c, kind, L, x, y, s, d, r) { // rooted at (x, y), leans towards d
    const col = (k) => css(mix(L.near, L.haze, k));
    const blade = (u, h, bend, w, k) => { c.beginPath(); c.moveTo(u - w, y); c.quadraticCurveTo(u - w * 0.4 + bend * 0.2, y - h * 0.6, u + bend, y - h); c.quadraticCurveTo(u + w + bend * 0.4, y - h * 0.5, u + w, y); c.closePath(); c.fillStyle = col(k); c.fill(); };
    if (kind === 'leaf') for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + d * (i - 3) * 0.19, l = (75 + r() * 50) * s, u = x + Math.cos(a) * l, v = y + Math.sin(a) * l, n = 16 * s, k = i % 3 ? 0 : 0.14; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + u) / 2 - Math.sin(a) * n, (y + v) / 2 + Math.cos(a) * n, u, v); c.quadraticCurveTo((x + u) / 2 + Math.sin(a) * n, (y + v) / 2 - Math.cos(a) * n, x, y); c.fillStyle = col(k); c.fill(); c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.strokeStyle = col(k + 0.12); c.lineWidth = 1.6; c.stroke(); }
    else if (kind === 'reed') for (let i = 0; i < 10; i++) { const u = x + d * i * 9 * s - 10 * d, h = (70 + r() * 70) * s * (1 - i * 0.05), b = d * (6 + r() * 18); blade(u, h, b, 3.6 * s, i % 3 ? 0 : 0.14); if (i % 3 === 1) { c.save(); c.translate(u + b, y - h); c.rotate(d * 0.12); c.beginPath(); c.ellipse(0, 0, 5 * s, 15 * s, 0, 0, TAU); c.fillStyle = col(0.08); c.fill(); c.restore(); } }
    else if (kind === 'coral') for (let i = 0; i < 4; i++) { const u = x + d * i * 24 * s; const br = (a, b, an, l, w) => { if (l < 11 * s) return; const e = a + Math.cos(an) * l, f = b + Math.sin(an) * l; c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.strokeStyle = col(i % 2 ? 0.12 : 0); c.lineWidth = w; c.lineCap = 'round'; c.stroke(); br(e, f, an - 0.42, l * 0.7, w * 0.76); br(e, f, an + 0.42, l * 0.72, w * 0.76); }; br(u, y, -Math.PI / 2 + d * i * 0.12, (42 - i * 7) * s, 10 * s); }
    else if (kind === 'crystal') for (const [o, h0, w0, an] of [[46, 58, 13, 0.5], [6, 122, 19, 0.06], [28, 84, 15, 0.3]]) { // three prisms fanned out from one root, lit on one face
      c.save(); c.translate(x + d * o * s, y + 6); c.rotate(d * an); const w = w0 * s, h = h0 * s; poly(c, [[-w, 0], [-w, -h * 0.8], [0, -h], [w, -h * 0.72], [w, 0]]); c.fillStyle = col(0.06); c.fill(); poly(c, [[-w, 0], [-w, -h * 0.8], [0, -h], [-w * 0.15, -h * 0.7], [-w * 0.15, 0]]); c.fillStyle = col(0.3); c.fill(); poly(c, [[-w, -h * 0.8], [0, -h], [w, -h * 0.72], [-w * 0.15, -h * 0.68]]); c.fillStyle = col(0.48); c.fill(); c.restore(); }
    else if (kind === 'rail') { for (let i = 0; i < 2; i++) { const u = x + d * (14 + i * 52) * s, h = (92 - i * 22) * s; c.fillStyle = col(0); c.fillRect(u - 6 * s, y - h, 12 * s, h); oval(c, u, y - h, 10 * s, 10 * s); c.fill(); oval(c, u, y - h, 4.5 * s, 4.5 * s); c.fillStyle = css(mix(L.near, L.acc, 0.7)); c.fill(); } c.strokeStyle = col(0.08); c.lineWidth = 6 * s; for (const k of [0.78, 0.4]) { c.beginPath(); c.moveTo(x - d * 20, y - 100 * s * k); c.quadraticCurveTo(x + d * 40 * s, y - 80 * s * k, x + d * 66 * s, y - 70 * s * k); c.stroke(); } }
    else if (kind === 'cloud') for (let i = 0; i < 7; i++) { oval(c, x + d * i * 15 * s, y - (54 - i * 7) * s * (0.7 + r() * 0.3), (34 - i * 2.4) * s, (27 - i * 2) * s); c.fillStyle = css(mix(L.haze, WHITE, 0.55), 0.8); c.fill(); }
    else for (const [o, h0, w0] of [[4, 88, 44], [62, 34, 26], [40, 54, 32]]) { // boulders: broad, a lighter cap and one lighter flank
      const u = x + d * o * s, h = h0 * s, w = w0 * s, q = (k) => u + d * k * w; poly(c, [[q(-1), y], [q(-0.92), y - h * 0.6], [q(-0.45), y - h * 0.97], [q(0.25), y - h], [q(0.78), y - h * 0.66], [q(1), y - h * 0.2], [q(1.04), y]]); c.fillStyle = col(0.02); c.fill();
      poly(c, [[q(-0.92), y - h * 0.6], [q(-0.45), y - h * 0.97], [q(0.25), y - h], [q(0.78), y - h * 0.66], [q(0.1), y - h * 0.74]]); c.fillStyle = col(0.26); c.fill(); poly(c, [[q(0.1), y - h * 0.74], [q(0.78), y - h * 0.66], [q(1), y - h * 0.2], [q(1.04), y], [q(0.3), y]]); c.fillStyle = col(0.12); c.fill(); }
  }
  function paintNear(S, L, r) {
    const cv = CV(300, 170), c = cv.getContext('2d');
    clump(c, S.near, L, 4, 168, 0.92, 1, r); clump(c, S.near, L, 296, 168, 0.8, -1, r);
    return cv;
  }

  // ---------------------------------------------------------------- air: mist belt, shafts, motes
  function paintMist(L, r) { // tiles along x
    const cv = CV(W, 90), c = cv.getContext('2d');
    for (let i = 0; i < 12; i++) { const x = (i + r() * 0.7) * 80, w = 90 + r() * 90, h = 14 + r() * 16, y = 40 + r() * 16; for (const o of [-W, 0, W]) glow(c, x + o, y, w, h, mix(L.haze, WHITE, 0.2), 0.42); }
    return cv;
  }
  function paintShaft(L) {
    const cv = CV(520, 330), c = cv.getContext('2d');
    for (const [a, w, k] of [[60, 46, 0.5], [170, 84, 0.8], [330, 38, 0.45]]) { const g = c.createLinearGradient(0, 0, 0, 330); g.addColorStop(0, css(L.light, 0.42 * k)); g.addColorStop(1, css(L.light, 0)); poly(c, [[a, 0], [a + w * 0.7, 0], [a + w * 1.5 + 90, 330], [a + 90, 330]]); c.fillStyle = g; c.fill(); }
    return cv;
  }
  // vx, vy: drift per second; sw: sway; n: how many; size range; tw: how much it blinks
  const AIR = {
    spore: { vx: 7, vy: -9, sw: 16, n: 20, s: [0.35, 0.9], tw: 0.7 }, ember: { vx: 10, vy: -34, sw: 14, n: 24, s: [0.3, 0.9], tw: 0.6 }, snow: { vx: -12, vy: 26, sw: 18, n: 30, s: [0.3, 0.9], tw: 0 },
    bubble: { vx: 9, vy: -13, sw: 12, n: 14, s: [0.4, 1], tw: 0.3 }, spark: { vx: 5, vy: -18, sw: 7, n: 18, s: [0.35, 0.8], tw: 0.9 }, dust: { vx: 24, vy: -3, sw: 9, n: 20, s: [0.25, 0.75], tw: 0.4 },
    petal: { vx: 30, vy: 15, sw: 20, n: 13, s: [0.6, 1.1], tw: 0, spin: 1 }, star: { vx: 4, vy: -6, sw: 8, n: 18, s: [0.35, 0.9], tw: 1 },
  };
  function paintMote(kind, S, L) {
    const cv = CV(24, 24), c = cv.getContext('2d'), a = kind === 'dust' ? mix(L.light, WHITE, 0.3) : kind === 'snow' ? WHITE : S.acc; c.translate(12, 12);
    if (kind === 'petal') { c.beginPath(); c.moveTo(-9, 0); c.quadraticCurveTo(0, -8, 9, 0); c.quadraticCurveTo(0, 5, -9, 0); c.fillStyle = css(mix(L.haze, hex('#ffffff'), 0.7)); c.fill(); return cv; }
    if (kind === 'bubble') { oval(c, 0, 0, 7, 7); c.fillStyle = css(a, 0.2); c.fill(); c.strokeStyle = css(a, 0.9); c.lineWidth = 1.6; c.stroke(); oval(c, -2.6, -2.6, 1.6, 1.6); c.fillStyle = '#fff'; c.fill(); return cv; }
    if (kind === 'star' || kind === 'spark') { glow(c, 0, 0, 9, 9, a, 0.35); c.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? 2 : 8, e = (i / 8) * TAU; c[i ? 'lineTo' : 'moveTo'](Math.cos(e) * q, Math.sin(e) * q); } c.closePath(); c.fillStyle = css(mix(a, WHITE, 0.4)); c.fill(); return cv; }
    if (kind !== 'snow' && kind !== 'dust') glow(c, 0, 0, 12, 12, a, 0.5);
    oval(c, 0, 0, 4.6, 4.6); c.fillStyle = css(mix(a, WHITE, kind === 'ember' ? 0.15 : 0.45)); c.fill(); return cv;
  }
  function motes(c, st, t, front) {
    const A = AIR[st.S.air], n = front ? 5 : A.n, wrap = (v, m) => ((v % m) + m) % m;
    for (let i = 0; i < n; i++) {
      const j = i + (front ? 40 : 0), h = (k) => { const v = Math.sin(j * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, d = front ? 1.7 : 0.6 + h(3) * 0.6;
      const x = wrap(h(1) * 1000 + t * A.vx * d + Math.sin(t * 0.7 + j) * A.sw, 1000) - 20, y = wrap(h(2) * 500 + t * A.vy * d, 500) - 14, s = 24 * (A.s[0] + (A.s[1] - A.s[0]) * h(4)) * (front ? 1.5 : 0.8);
      const edge = Math.min(1, (y + 14) / 60, (486 - y) / 60), a = edge * (1 - A.tw * (0.5 + 0.5 * Math.sin(t * (1.2 + h(5) * 1.6) + j * 2))) * (front ? 0.5 : 0.85);
      if (a < 0.03) continue; c.globalAlpha = a;
      if (A.spin) { const e = t * (0.6 + h(6)) + j; c.save(); c.translate(x, y); c.rotate(e); c.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(e * 1.3))); c.drawImage(st.mote, -s / 2, -s / 2, s, s); c.restore(); } else c.drawImage(st.mote, x - s / 2, y - s / 2, s, s);
    }
    c.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- one battle's stage
  let st = null;
  function build(opts, POS) {
    const bd = pick(opts), key = keyOf(bd), art = (G.BACKDROP_ART || {})[key], S = Object.assign({}, SET[bd.theme] || SET.forest), r = G.sceneRnd((bd.seed || 7) * 31 + (bd.variant || 0) + 5), lift = 56 + (LIFT[key] || 0);
    S.acc = hex(S.accent);
    const far = paintFar(bd, art, lift), x = far.getContext('2d'); let ground = hex(S.top), hz = hex(S.top);
    try { ground = average(x, 60, 330, 840, 110); hz = average(x, 380, 130, 560, 130); } catch (e) { /* a canvas that may not be read keeps the theme's own colours */ }
    // the material takes on the light of the place; it always stays a step brighter than the ground around it
    const L = { ground, acc: S.acc, lx: LEFT.has(key) ? -1 : 1 };
    if (bd.theme === 'rift') S.acc = L.acc = mix(hz, WHITE, 0.55);
    L.haze = mix(sat(hz, 1.5), WHITE, lum(hz) < 90 ? 0.14 : 0.24); L.light = mix(mix(hz, ground, 0.4), hex('#fff3d6'), 0.62);
    L.top = mix(hex(S.top), sat(ground, 1.4), 0.4); const want = lum(ground) + (S.mat === 'basalt' ? -6 : 10), k0 = lum(L.top); if (k0 < want) { const q = Math.min(1.7, want / k0); L.top = L.top.map((v) => Math.min(246, v * q)); }
    L.lit = mix(sat(mix(L.top, WHITE, 0.2), 1.25), L.light, 0.14);
    L.side = mix(hex(S.side), ground, 0.35); L.near = mix(sat(mix(ground, hex(S.side), 0.3), 1.5), INK, 0.62);
    const shaft = (S.shaft || [])[bd.variant || 0] || 0;
    st = { opts, bd, key, art, S, L, lift, far, sky: skyOn(), mid: paintMid(S, L, POS, r), near: paintNear(S, L, r), mist: paintMist(L, r), shaft: shaft && paintShaft(L), shaftA: shaft, mote: paintMote(S.air, S, L) };
  }
  function back(c, t) {
    const s = st, view = () => { c.translate(-(Z - 1) * W / 2, -s.lift); c.scale(Z, Z); };
    c.save();
    if (s.sky || !s.art) { c.drawImage(s.far, 0, 0); view(); G.drawBackdrop(c, s.bd, t); } // a phenomenon in the sky is painted behind the scenery: leave that to x_sky.js
    else { c.drawImage(s.far, 0, 0); if (s.art.live) { view(); try { s.art.live(c, t, G.sceneRnd); } catch (e) { console.error('stage live', s.key, e); } } }
    c.restore(); c.save();
    const m = (t * 7) % W; c.globalAlpha = 0.6; c.drawImage(s.mist, m, 226); c.drawImage(s.mist, m - W, 226);
    if (s.shaft) { c.globalAlpha = s.shaftA * (0.75 + 0.25 * Math.sin(t * 0.5)); const o = Math.sin(t * 0.17) * 14; if (s.L.lx > 0) { c.translate(W, 0); c.scale(-1, 1); } c.drawImage(s.shaft, 120 + o, 0); }
    c.restore(); c.drawImage(s.mid, 0, 0); c.save(); motes(c, s, t); c.restore();
  }
  G.BattleStage = {
    pick,
    draw(c, opts, POS, t) { if (!st || st.opts !== opts) build(opts, POS); back(c, t); },
    front(c, t) { if (!st) return; const s = st, o = Math.sin(t * 0.6) * 2.5; c.save(); c.drawImage(s.near, 0, 0, 150, 170, -8 + o, 310, 150, 170); c.drawImage(s.near, 150, 0, 150, 170, 818 - o, 178, 150, 170); motes(c, s, t, true); c.restore(); },
    bench(c, run) { const s = st, live = s.art && s.art.live; const o = { stage: run((t) => { back(c, t); this.front(c, t); }) }; if (live) { s.art.live = null; o.stageNoLive = run((t) => { back(c, t); this.front(c, t); }); s.art.live = live; } const a = performance.now(); build(s.opts, { p: { x: 250, y: 430, rx: 125, ry: 30 }, f: { x: 700, y: 300, rx: 105, ry: 24 } }); o.build = +(performance.now() - a).toFixed(1); return o; },
  };
  if (G.on) G.on('scene', (d) => { if (d.name !== 'battle') st = null; });
})();
