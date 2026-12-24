// 星萤远征 — ground, light and ambient life shared by the painted places. Loaded after every js/scene_art_*.js file.
//   G.SCENE_GROUND.<name>(c, rnd)  flat ground planes; the ground painters of the scene files call these while painting (once)
//   FINISH['<theme>_<variant>'] = { paint(c, R), live(c, t) }   colour script, extra depth and light painted ON TOP of a finished
//       scene (once, into its cached canvas), and a light layer of moving life on top of its own live()
// Rules: flat planes and clean edges, no noise; everything below y 320 stays low in contrast so creatures and labels read.
(function () {
  'use strict';
  const G = window.G; if (!G || !G.BACKDROP_ART) return;
  const W = 960, H = 600, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  const hx = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgba = (h, a) => { const v = hx(h); return `rgba(${v[0]},${v[1]},${v[2]},${a})`; };
  const mix = (a, b, k) => { const p = hx(a), q = hx(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const ramp = (cols, k) => { const f = Math.max(0, Math.min(1, k)) * (cols.length - 1), i = Math.min(cols.length - 2, Math.floor(f)); return mix(cols[i], cols[i + 1], f - i); };
  const lin = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach((s) => g.addColorStop(s[0], s[1])); return g; };
  const poly = (c, p) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); };
  const oval = (c, x, y, rx, ry, a) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a || 0, 0, TAU); };
  const kit = (rnd, seed) => { const f = rnd(seed), R = () => f(); R.r = (a, b) => a + (b - a) * f(); R.p = (l) => l[Math.floor(f() * l.length)]; return R; };
  function pool(c, x, y, rx, ry, col, a, op) { // soft oval of light or shade lying on the ground
    c.save(); if (op) c.globalCompositeOperation = op; c.translate(x, y); c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, rgba(col, a)); g.addColorStop(0.5, rgba(col, a * 0.5)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore();
  }
  const wash = (c, op, st, y0, y1) => { c.save(); c.globalCompositeOperation = op; c.fillStyle = lin(c, 0, y0 || 0, 0, y1 || H, st); c.fillRect(0, y0 || 0, W, (y1 || H) - (y0 || 0)); c.restore(); };
  // rolling planes, each a flat step nearer than the last, with a thin lit crest
  function planes(c, o) {
    const n = o.cols.length, a = o.amp || 7;
    for (let i = o.from || 0; i < n; i++) {
      const k = i / n, y = o.y0 + (H - o.y0) * Math.pow(k, o.pow || 1.25), s = (o.seed || 1) * 1.7 + i * 2.31, w = i ? a * (0.35 + k * 1.5) : 0;
      const f = (x) => y + w * (sin(x * 0.0062 + s) + 0.45 * sin(x * 0.0149 + s * 2.3));
      c.beginPath(); c.moveTo(-10, H + 10); for (let x = -10; x <= W + 10; x += 10) c.lineTo(x, f(x)); c.lineTo(W + 10, H + 10); c.closePath(); c.fillStyle = o.cols[i]; c.fill();
      if (i && o.rim) { // the crest: a sliver that thins out to both ends
        for (let q = 0; q < 3; q++) { const x0 = ((s * 317 + q * 353) % 1100) - 120, l = 190 + ((s * 131 + q * 71) % 170), th = 1.2 + k * 2.4; c.beginPath(); for (let j = 0; j <= 16; j++) { const x = x0 + (l * j) / 16; j ? c.lineTo(x, f(x)) : c.moveTo(x, f(x)); } for (let j = 16; j >= 0; j--) { const x = x0 + (l * j) / 16; c.lineTo(x, f(x) + th * sin((j / 16) * Math.PI)); } c.fillStyle = rgba(o.rim, o.rimA || 0.35); c.fill(); }
      }
    }
  }
  // big flat slabs in one-point perspective; vx, vy = vanishing point
  function slabs(c, R, o) {
    let y = o.y0, h = o.h || 12, row = 0; const X = (b, yy) => o.vx + ((b - o.vx) * (yy - o.vy)) / (H - o.vy);
    while (y < H + 6) {
      const y1 = y + h, w = o.w || 190, off = (row % 2) * w * 0.5, base = ramp(o.cols, (y - o.y0) / (H - o.y0));
      for (let b = -2600 + off; b < 3600; b += w) {
        const q = [[X(b, y), y], [X(b + w, y), y], [X(b + w, y1), y1], [X(b, y1), y1]]; if (q[1][0] < -40 && q[2][0] < -40) continue; if (q[0][0] > W + 40 && q[3][0] > W + 40) continue;
        const v = R.r(-1, 1); c.fillStyle = mix(base, v > 0 ? o.lit : o.shade, Math.abs(v) * (o.vary || 0.09)); poly(c, q); c.fill(); c.strokeStyle = c.fillStyle; c.lineWidth = 0.6; c.stroke();
        c.strokeStyle = rgba(o.shade, o.seam || 0.3); c.lineWidth = 0.8 + (h / 60) * 1.4; c.beginPath(); c.moveTo(q[1][0], q[1][1]); c.lineTo(q[2][0], q[2][1]); c.stroke();
      }
      c.fillStyle = rgba(o.shade, o.seam || 0.3); c.fillRect(0, y1 - 0.6, W, 0.9 + h / 50); c.fillStyle = rgba(o.lit, 0.12); c.fillRect(0, y1 + 0.6 + h / 50, W, 1);
      y = y1; h *= o.grow || 1.24; row++;
    }
  }
  // curved vanes of alternating tone turning around (x, y): the ground answers a whirl, a dais or a ring
  function whirl(c, o) {
    const sq = o.sq || 0.3;
    for (let i = 0; i < o.n; i++) {
      const a0 = (i / o.n) * TAU, L = [], Q = []; for (let k = 0; k <= 26; k++) { const u = k / 26, r = o.r0 + (o.r1 - o.r0) * u * u, a = a0 + o.turn * Math.pow(u, 0.6), wd = (TAU / o.n) * 0.5; L.push([o.x + cos(a) * r, o.y + sin(a) * r * sq]); Q.push([o.x + cos(a + wd) * r, o.y + sin(a + wd) * r * sq]); }
      poly(c, L.concat(Q.reverse())); c.fillStyle = rgba(o.cols[i % o.cols.length], o.a); c.fill();
    }
  }
  const rings = (c, x, y, l, sq, col, a, w) => { c.strokeStyle = col; for (const r of l) { c.globalAlpha = a; c.lineWidth = w || 2; oval(c, x, y, r, r * sq); c.stroke(); } c.globalAlpha = 1; };
  const below = (c, y, fn) => { c.save(); c.beginPath(); c.rect(0, y, W, H - y); c.clip(); fn(); c.restore(); };
  // broken strokes of reflected light, widening towards the viewer
  function streaks(c, R, o) { for (let i = 0; i < o.n; i++) { const k = Math.pow(R(), 1.2), y = o.y0 + (o.y1 - o.y0) * k, w = (o.w0 + (o.w1 - o.w0) * k) * R.r(0.25, 1), x = o.x + (o.dx || 0) * k + R.r(-1, 1) * (o.w0 + (o.w1 - o.w0) * k) * 0.6, h = 1 + k * 2.6; c.fillStyle = rgba(o.col, o.a * R.r(0.4, 1) * (1 - k * 0.65)); c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - h, x + w, y); c.quadraticCurveTo(x, y + h, x - w, y); c.fill(); } }
  // low cloud welling up behind an edge at y: three rows of round heads cut off flat by the edge; skip = [x0, x1] left open
  function cloudRim(c, R, y, n, cols, skip) {
    c.save(); c.beginPath(); c.rect(0, 0, W, y); c.clip();
    cols.forEach((col, j) => { for (let i = 0; i < n; i++) { const x = ((i + R.r(-0.4, 0.4)) / n) * (W + 60) - 30, r = R.r(9, 22) * (1.25 - j * 0.28) * (0.6 + 0.4 * sin(x * 0.013 + j * 2)); if (r < 4 || (skip || []).some((q) => x > q[0] && x < q[1])) continue; oval(c, x, y + 3, r * 1.5, r); c.fillStyle = col; c.fill(); oval(c, x - r * 0.3, y + 1, r * 0.9, r * 0.72); c.fillStyle = mix(col, '#ffffff', 0.14); c.fill(); } });
    c.restore();
  }
  // stones as three flat facets, in loose groups
  function rock(c, x, y, s, C) { poly(c, [[x - s, y], [x - s * 0.7, y - s * 0.62], [x + s * 0.1, y - s * 0.95], [x + s * 0.8, y - s * 0.5], [x + s, y]]); c.fillStyle = C[0]; c.fill(); poly(c, [[x - s * 0.7, y - s * 0.62], [x + s * 0.1, y - s * 0.95], [x + s * 0.24, y - s * 0.4], [x - s * 0.5, y - s * 0.26]]); c.fillStyle = C[1]; c.fill(); }

  // ================================================================ ground planes, called by the scene files
  const GR = (G.SCENE_GROUND = {
    harbor(c, rnd) { // sun-warmed landing field: broad slabs that run to the sunset, a painted taxi arc
      const R = kit(rnd, 9101);
      below(c, 344, () => {
        slabs(c, R, { y0: 344, vx: 410, vy: 236, w: 210, h: 17, grow: 1.26, cols: ['#a47f9e', '#7b6290', '#574a7c', '#443b68'], lit: '#ffd2a8', shade: '#241c42', vary: 0.1, seam: 0.26 });
        streaks(c, R, { n: 46, x: 410, dx: 0, y0: 348, y1: 590, w0: 26, w1: 92, col: '#ffd9a0', a: 0.24 });
        c.lineCap = 'butt'; for (const [r, a] of [[430, 0.3], [452, 0.16]]) { c.strokeStyle = rgba('#ffdf9a', a); c.lineWidth = r > 440 ? 3 : 7; c.beginPath(); c.ellipse(700, 320, r, r * 0.52, 0, 0.12, Math.PI - 0.12); c.stroke(); } c.lineCap = 'round';
      });
      c.fillStyle = rgba('#ffe0b8', 0.6); c.fillRect(0, 343, W, 2); c.fillStyle = rgba('#2a2148', 0.45); c.fillRect(0, 345, W, 4);
    },
    ash(c, rnd, y0) { planes(c, { y0, cols: ['#c39084', '#a97a78', '#8f676f', '#765766', '#5c475b', '#473a50', '#383046'], seed: 3, amp: 8, rim: '#ffc79a', rimA: 0.32 }); },
    wash(c, rnd) { // the dry river of the echo gorge: pale mud plates in a winding bed between purple gravel banks
      const R = kit(rnd, 9104);
      planes(c, { y0: 286, cols: ['#f0cda0', '#dcb294', '#cb9f8b', '#b98e84', '#a47c7c', '#8d6a74', '#785b6b'], seed: 5, amp: 8, rim: '#ffe6c0', rimA: 0.3 });
      const mid = (k) => 478 + sin(k * 5.2 + 0.4) * (16 + 92 * k), wd = (k) => 16 + 128 * k * k + 44 * k, Y = (k) => 300 + 310 * k, L = [], Q = [];
      for (let i = 0; i <= 40; i++) { const k = i / 40; L.push([mid(k) - wd(k), Y(k)]); Q.push([mid(k) + wd(k), Y(k)]); }
      poly(c, L.concat(Q.slice().reverse())); c.fillStyle = lin(c, 0, 300, 0, H, [[0, '#ffe9c4'], [0.35, '#e2bda0'], [1, '#b28c88']]); c.fill(); c.save(); c.clip();
      let k = 0.05, st = 0.03, n = 0; while (k < 1.05) { const w = wd(k), x0 = mid(k) + sin(n * 2.4) * w * 0.35, l = w * (0.45 + 0.3 * sin(n * 1.7)), y = Y(k), h = 2 + k * 7; c.beginPath(); c.moveTo(x0 - l, y); c.quadraticCurveTo(x0, y + h * 1.6, x0 + l, y - h * 0.4); c.quadraticCurveTo(x0, y + h * 0.5, x0 - l, y); c.fillStyle = rgba(n % 2 ? '#fff4d8' : '#8f6470', n % 2 ? 0.4 : 0.26); c.fill(); k += st; st *= 1.12; n++; }
      c.restore(); c.strokeStyle = rgba('#fff0d0', 0.5); c.lineWidth = 2; c.beginPath(); Q.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.strokeStyle = rgba('#5a3a52', 0.3); c.lineWidth = 3; c.beginPath(); L.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
    },
    crown(c, rnd) { // the summit lawn combed by the great whirl overhead
      planes(c, { y0: 304, cols: ['#7f9cc4', '#6a89b6', '#5877a6', '#4a6795', '#3e5784', '#334872'], seed: 8, amp: 6, rim: '#d4f4ff', rimA: 0.32 });
      below(c, 306, () => { whirl(c, { x: 720, y: 434, r0: 120, r1: 1050, n: 14, turn: 2.1, sq: 0.3, cols: ['#8fd8cf'], a: 0.15 }); whirl(c, { x: 720, y: 434, r0: 150, r1: 1050, n: 14, turn: 2.35, sq: 0.3, cols: ['#1e2f62'], a: 0.12 }); });
    },
    trench(c, rnd) { // wet black shelf of the deep: tide steps that hold a line of light, rings sent out by the singing floor
      planes(c, { y0: 296, cols: ['#4d70a4', '#3f5d94', '#364f86', '#2f4378', '#28386a', '#212e5a'], seed: 11, amp: 7, rim: '#6feaff', rimA: 0.34 });
      below(c, 312, () => { rings(c, 720, 444, [214, 268, 330, 402, 486, 584, 700], 0.3, '#7fe4ff', 0.13, 5); pool(c, 720, 330, 300, 60, '#46d8f4', 0.42, 'screen'); pool(c, 250, 330, 170, 40, '#dfeaff', 0.3, 'screen'); });
    },
    shore(c, rnd, top) { // warm sand in broad steps, the last tide still drying in the low places
      const cols = ['#f6dfae', '#efd29b', '#e6c48b', '#dcb67d', '#cfa671', '#c09566']; planes(c, { y0: 296, cols, seed: 2, amp: 8, rim: '#fff6da', rimA: 0.5 });
    },
  });

  // ================================================================ finishing: colour script, depth, light
  const FIN = {
    forest_0: { paint(c, R) { below(c, 316, () => { for (const [x, y, w, a] of [[190, 338, 150, 0.2], [560, 350, 190, 0.16], [860, 340, 130, 0.18], [330, 540, 230, 0.14], [760, 560, 240, 0.14]]) pool(c, x, y, w, w * 0.2, '#fff6b0', a, 'soft-light'); }); } },
    forest_1: { paint(c, R) { below(c, 318, () => { c.save(); c.globalCompositeOperation = 'soft-light'; for (const [x, y, w] of [[250, 350, 62], [366, 372, 84], [530, 344, 70], [690, 380, 92], [150, 424, 74], [448, 520, 120], [800, 540, 130], [220, 560, 110]]) { oval(c, x, y, w, w * 0.2, -0.06); c.fillStyle = rgba('#eaffb0', 0.42); c.fill(); oval(c, x + 6, y + 1, w * 0.66, w * 0.12, -0.06); c.fillStyle = rgba('#fffbd0', 0.45); c.fill(); } c.restore(); }); } },
    forest_2: { paint(c, R) { below(c, 338, () => { poly(c, [[652, 338], [790, 338], [980, 600], [470, 600]]); c.fillStyle = lin(c, 0, 338, 0, 590, [[0, rgba('#ffce7a', 0.4)], [0.5, rgba('#ffce7a', 0.14)], [1, rgba('#ffce7a', 0)]]); c.fill(); pool(c, 720, 346, 260, 50, '#ffd890', 0.5, 'screen'); pool(c, 270, 400, 300, 80, '#b8a4ff', 0.24, 'screen'); }); } },
    ocean_1: { paint(c, R) { below(c, 306, () => { pool(c, 430, 316, 420, 70, '#ffe2a0', 0.5, 'soft-light'); streaks(c, R, { n: 40, x: 428, y0: 312, y1: 470, w0: 20, w1: 120, col: '#fff2c8', a: 0.4 }); wash(c, 'soft-light', [[0, 'rgba(0,0,0,0)'], [0.4, 'rgba(0,0,0,0)'], [1, rgba('#7a2c6a', 0.42)]], 306); }); } },
    volcano_1: { paint(c, R) { below(c, 306, () => { pool(c, 480, 316, 520, 80, '#ff8a3a', 0.42, 'screen'); streaks(c, R, { n: 34, x: 480, y0: 316, y1: 470, w0: 60, w1: 200, col: '#ffb066', a: 0.24 }); }); } },
    volcano_2: { paint(c, R) { below(c, 306, () => { pool(c, 720, 318, 380, 76, '#ff7a34', 0.5, 'screen'); pool(c, 110, 330, 170, 50, '#7ab0ff', 0.32, 'screen'); }); } },
    sky_1: { paint(c, R) { // the sun shines through the great ring and lays its shape on the terrace
      below(c, 304, () => { c.save(); c.globalCompositeOperation = 'soft-light'; oval(c, 408, 424, 250, 74); c.fillStyle = rgba('#5a2c50', 0.24); c.fill(); oval(c, 408, 424, 186, 54); c.fillStyle = rgba('#fff0c0', 0.5); c.fill(); c.restore(); pool(c, 408, 424, 190, 56, '#ffd89a', 0.24, 'screen'); });
    } },
    swamp_0: { paint(c, R) { below(c, 326, () => { for (const x of [46, 208, 320, 520, 660]) pool(c, x, 338, 92, 16, '#ffd27a', 0.34, 'screen'); pool(c, 520, 340, 420, 70, '#f6f0a8', 0.2, 'screen'); }); } },
    swamp_1: { paint(c, R) { below(c, 326, () => { pool(c, 572, 366, 360, 74, '#c2f24a', 0.42, 'screen'); pool(c, 136, 360, 250, 62, '#3fe0c4', 0.42, 'screen'); pool(c, 912, 366, 200, 56, '#ff7ab8', 0.4, 'screen'); }); } },
    wreck_0: { paint(c, R) { // the striped giant outside colours the deck
      below(c, 332, () => { c.save(); c.globalCompositeOperation = 'screen'; const cols = ['#e8f0b8', '#f0915a', '#8fd8b8', '#f4e4a8', '#d8603c', '#8fd8b8']; cols.forEach((col, i) => { const x = 330 + i * 60, d = i * 34 - 150; poly(c, [[x, 332], [x + 58, 332], [x + 58 + d * 1.5 + 60, 600], [x + d * 1.5 - 20, 600]]); c.fillStyle = lin(c, 0, 332, 0, 580, [[0, rgba(col, 0.3)], [0.6, rgba(col, 0.1)], [1, rgba(col, 0)]]); c.fill(); }); c.restore(); });
    } },
    wreck_1: { paint(c, R) { below(c, 334, () => { pool(c, 760, 344, 260, 56, '#ffb040', 0.5, 'screen'); pool(c, 110, 344, 220, 50, '#ff7a34', 0.5, 'screen'); streaks(c, R, { n: 22, x: 752, y0: 340, y1: 480, w0: 24, w1: 80, col: '#ffd070', a: 0.4 }); }); } },
    ice_1: { paint(c, R) { below(c, 318, () => { streaks(c, R, { n: 40, x: 300, y0: 322, y1: 560, w0: 120, w1: 300, col: '#5ff0e0', a: 0.24 }); streaks(c, R, { n: 30, x: 760, y0: 322, y1: 560, w0: 120, w1: 280, col: '#c08cff', a: 0.24 }); pool(c, 664, 326, 240, 40, '#ffd9cc', 0.4, 'screen'); }); } },
    ice_2: { paint(c, R) { // the great window repeats itself on the floor as loose panes of colour
      below(c, 312, () => { c.save(); c.globalCompositeOperation = 'screen'; const cols = ['#8fe8ff', '#b8a8ff', '#e8fbff', '#7ad0ff', '#d0c0ff']; for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + r * 0.26, d0 = 180 + r * 64, d1 = d0 + 50, w = 0.2 - r * 0.02, p = (q, d) => [680 + cos(q) * d * 1.15, 452 + sin(q) * d * 0.34]; poly(c, [p(a - w, d0), p(a, d0 - 14), p(a + w, d0), p(a + w * 0.7, d1), p(a - w * 0.7, d1)]); c.fillStyle = rgba(cols[(i + r) % 5], 0.17 - r * 0.03); c.fill(); } c.restore(); });
    } },
    arena_0: { paint(c, R) { below(c, 328, () => { pool(c, 520, 334, 420, 60, '#fff0b8', 0.5, 'soft-light'); streaks(c, R, { n: 30, x: 520, y0: 332, y1: 560, w0: 24, w1: 100, col: '#ffe8b0', a: 0.3 }); }); } },
    dune_0: { paint(c, R) { below(c, 400, () => { planes(c, { y0: 410, from: 1, cols: ['#d99a7c', '#d8987a', '#ca8874', '#b8786e', '#a36868'], seed: 4, amp: 12, rim: '#ffe6b8', rimA: 0.5, pow: 1.1 }); }); } },
    storm_1: { paint(c, R) {
      wash(c, 'color', [[0, rgba('#1c6a86', 0.55)], [0.5, rgba('#2a8c9c', 0.55)], [1, rgba('#2f5f8c', 0.45)]]);
      wash(c, 'soft-light', [[0, 'rgba(0,0,0,0)'], [0.5, rgba('#d8fff6', 0.5)], [0.75, rgba('#bfeef4', 0.24)], [1, rgba('#0a1430', 0.3)]]);
      below(c, 300, () => { pool(c, 480, 318, 330, 74, '#8ffff0', 0.42, 'screen'); rings(c, 480, 300, [120, 210, 320, 450, 600], 0.36, '#a8fff2', 0.16, 4); });
      for (const [x, y, q] of [[72, 88, 1], [163, 162, 0.7], [206, 217, 0.6], [793, 223, 0.55], [853, 132, 0.75], [934, 60, 1.1]]) { pool(c, x, y, 20 * q, 20 * q, '#ffb400', 1, 'color'); pool(c, x, y, 60 * q, 60 * q, '#ffce4a', 0.5, 'screen'); pool(c, x, 308, 70 * q, 13 * q, '#ffd86a', 0.4, 'screen'); }
    }, live(c, t) { for (let i = 0; i < 3; i++) { const k = (t * 0.16 + i / 3) % 1, r = 60 + k * 560; c.globalAlpha = 0.34 * (1 - k) * Math.min(1, k * 8); c.strokeStyle = '#b4fff4'; c.lineWidth = 2 + k * 3; c.beginPath(); c.ellipse(480, 300, r, r * 0.36, 0, 0.06, Math.PI - 0.06); c.stroke(); } } },
    storm_2: { paint(c, R) {
      wash(c, 'color', [[0, rgba('#3a1c6a', 0.4)], [0.42, rgba('#b0407e', 0.62)], [0.52, rgba('#8a3a84', 0.42)], [0.7, rgba('#5a3488', 0.3)], [1, rgba('#3a2a78', 0.45)]]);
      pool(c, 430, 292, 560, 74, '#ff8fb4', 0.42, 'screen');
      below(c, 302, () => { pool(c, 430, 306, 520, 40, '#ffb0b8', 0.3, 'screen'); pool(c, 720, 436, 330, 104, '#ffd98a', 0.26, 'screen'); });
      cloudRim(c, R, 303, 34, ['#7d4a92', '#a2649f', '#c686ae'], [[640, 800]]);
    } },
    sky_2: { paint(c, R) { cloudRim(c, R, 304, 40, ['#6f8cc0', '#93aeda', '#bcd2f0'], [[60, 170]]); } },
    volcano_0: { paint(c, R) {
      below(c, 304, () => { pool(c, 336, 330, 330, 80, '#ffb066', 0.5, 'screen'); pool(c, 800, 320, 200, 46, '#ff8f52', 0.4, 'screen'); });
      for (const [x, s] of [[596, 9], [612, 14], [634, 8], [690, 7], [24, 10], [52, 15], [905, 11], [936, 16]]) rock(c, x, 314 + s * 0.3, s, ['#4a3348', '#c07a6a']);
    } },
    canyon_1: { paint(c, R) { pool(c, 480, 330, 300, 60, '#fff0c0', 0.4, 'screen'); pool(c, 590, 456, 200, 56, '#ffd9a0', 0.3, 'screen'); } },
    canyon_2: { paint(c, R) { // blue night outside, fire inside: the gate is the only warm thing here
      c.save(); c.beginPath(); c.rect(0, 0, W, H); c.moveTo(642, 318); c.lineTo(642, 216); c.arc(720, 216, 78, Math.PI, 0); c.lineTo(798, 318); c.closePath(); c.clip('evenodd'); wash(c, 'color', [[0, rgba('#23407c', 0.35)], [0.5, rgba('#2f5a90', 0.42)], [1, rgba('#2c4c86', 0.62)]]); c.restore();
      below(c, 314, () => {
        poly(c, [[652, 314], [788, 314], [900, 470], [930, 600], [510, 600], [540, 470]]); c.fillStyle = lin(c, 0, 314, 0, 600, [[0, rgba('#ff9a4a', 0.62)], [0.45, rgba('#ff9a4a', 0.26)], [1, rgba('#ff9a4a', 0)]]); c.fill(); pool(c, 720, 330, 220, 50, '#ffc070', 0.6, 'screen');
        // processional band of inlaid diamonds leading to the seal
        for (let i = 0; i < 13; i++) { const x = 96 + i * 36, y = 454 - i * 0.7; poly(c, [[x - 12, y], [x, y - 5], [x + 12, y], [x, y + 5]]); c.fillStyle = rgba(i % 2 ? '#e8b070' : '#9fd0e4', 0.32); c.fill(); }
        rings(c, 720, 434, [196, 236], 0.3, '#ffcf90', 0.22, 3);
      });
      pool(c, 720, 250, 200, 150, '#ff9a50', 0.24, 'screen');
    } },
    nebula_0: { paint(c, R) {
      wash(c, 'color', [[0, rgba('#1f8f9c', 0)], [0.5, rgba('#1f8f9c', 0)], [0.56, rgba('#1f8f9c', 0.4)], [1, rgba('#1c7a94', 0.42)]]);
      below(c, 312, () => { pool(c, 615, 326, 420, 90, '#ffd9a0', 0.44, 'screen'); streaks(c, R, { n: 60, x: 620, dx: 30, y0: 318, y1: 590, w0: 30, w1: 110, col: '#ffe2ac', a: 0.3 }); streaks(c, R, { n: 60, x: 300, dx: -60, y0: 324, y1: 594, w0: 120, w1: 330, col: '#8ff0ea', a: 0.16 }); });
    } },
    nebula_2: { paint(c, R) { // the birthplace is the warm one: plum floor, gold orbits inlaid around the ring
      wash(c, 'color', [[0, rgba('#8a3a66', 0)], [0.48, rgba('#8a3a66', 0)], [0.56, rgba('#8a3a66', 0.4)], [1, rgba('#6a2c5e', 0.58)]]);
      below(c, 303, () => { pool(c, 480, 340, 470, 110, '#ffc47a', 0.5, 'screen'); rings(c, 480, 300, [330, 460, 610, 780], 0.36, '#ffdc98', 0.26, 2.4); for (const [r, a, s] of [[330, 2.5, 7], [460, 0.72, 9], [460, 2.2, 6], [610, 1.9, 11], [780, 1.2, 12]]) { const x = 480 + cos(a) * r, y = 300 + sin(a) * r * 0.36; oval(c, x, y, s * 1.7, s * 0.62); c.fillStyle = '#5a2c60'; c.fill(); oval(c, x, y, s * 1.2, s * 0.44); c.fillStyle = rgba('#ffdc98', 0.65); c.fill(); } });
    } },
    dusk_2: { paint(c, R) {
      wash(c, 'color', [[0, rgba('#4a1c50', 0.25)], [0.3, rgba('#6a2a5c', 0.38)], [1, rgba('#5a2450', 0.55)]]); wash(c, 'multiply', [[0, rgba('#8a7090', 0.35)], [0.55, rgba('#b8a0b8', 0.35)], [1, rgba('#7a5a80', 0.5)]]);
      // shadow-clock stones on the rim, against the pale sky, each with a lit edge towards the black sun
      for (const [x, y, w, h] of [[520, 186, 9, 44], [566, 182, 12, 74], [622, 172, 16, 112], [688, 166, 13, 84], [742, 152, 10, 60], [792, 128, 8, 42]]) { poly(c, [[x - w, y], [x - w * 0.62, y - h], [x + w * 0.2, y - h - w * 0.9], [x + w * 0.66, y - h * 0.94], [x + w, y]]); c.fillStyle = '#2c1a40'; c.fill(); poly(c, [[x - w, y], [x - w * 0.62, y - h], [x + w * 0.2, y - h - w * 0.9], [x - w * 0.3, y - h * 0.9], [x - w * 0.55, y]]); c.fillStyle = '#c9a0c4'; c.fill(); }
      below(c, 318, () => { c.save(); c.globalCompositeOperation = 'screen'; for (let i = 0; i < 9; i++) { const a = 0.34 + i * 0.27, l = 760; poly(c, [[304, 92], [304 + cos(a) * l, 92 + sin(a) * l], [304 + cos(a + 0.1) * l, 92 + sin(a + 0.1) * l]]); c.fillStyle = c.createRadialGradient(304, 92, 200, 304, 92, 700); c.fillStyle.addColorStop(0, rgba('#ffe6d4', 0.14)); c.fillStyle.addColorStop(1, rgba('#ffe6d4', 0)); c.fill(); } c.restore(); });
    } },
    dusk_1: { paint(c, R) { wash(c, 'color', [[0, rgba('#2c6a88', 0.45)], [0.5, rgba('#4a9aa8', 0.42)], [1, rgba('#2c5c80', 0.5)]]); below(c, 312, () => { pool(c, 500, 330, 300, 70, '#e6fff8', 0.36, 'screen'); streaks(c, R, { n: 36, x: 500, y0: 320, y1: 590, w0: 30, w1: 120, col: '#e8fff6', a: 0.2 }); }); } },
  };

  // ---------------------------------------------------------------- small moving life, one kind per place
  const spr = {}; const dot = (col) => spr[col] || (spr[col] = (() => { const s = document.createElement('canvas'); s.width = s.height = 32; const x = s.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, rgba(col, 1)); g.addColorStop(0.25, rgba(col, 0.5)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return s; })());
  const h1 = (i, k) => { const v = sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const LIFE = {
    // paper lanterns let go over the rooftops, slow and small with distance
    lanterns(c, t, o) { for (let i = 0; i < o.n; i++) { const k = (t / (46 + h1(i, 1) * 26) + h1(i, 2)) % 1, s = 1.6 + h1(i, 3) * 3.4, x = o.x0 + h1(i, 4) * (o.x1 - o.x0) + sin(t * 0.3 + i) * 8 + k * 40, y = o.y1 - k * (o.y1 - o.y0), a = Math.min(1, k * 6, (1 - k) * 4); c.globalAlpha = a * 0.7; c.drawImage(dot('#ffb45a'), x - s * 3.4, y - s * 3.4, s * 6.8, s * 6.8); c.globalAlpha = a; c.fillStyle = '#ffdc94'; c.fillRect(x - s * 0.55, y - s * 0.7, s * 1.1, s * 1.4); } },
    // long flat veils of sand or snow that slide over the ground
    veils(c, t, o) { c.fillStyle = o.col; for (let i = 0; i < o.n; i++) { const k = (t * (0.035 + h1(i, 1) * 0.03) + h1(i, 2)) % 1, y = o.y0 + h1(i, 3) * (o.y1 - o.y0), p = (y - 300) / 300, x = -220 + k * 1400, w = 90 + 130 * p; c.globalAlpha = o.a * Math.min(1, k * 5, (1 - k) * 5); c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - 5 - 7 * p, x + w, y - 1); c.quadraticCurveTo(x, y + 2 + 3 * p, x - w, y); c.fill(); } },
    // a loose flock far away
    birds(c, t, o) { c.strokeStyle = o.col; c.lineWidth = 1.4; c.globalAlpha = o.a || 0.7; c.beginPath(); for (let i = 0; i < o.n; i++) { const x = ((t * 11 + h1(i, 1) * 90 + o.x) % 1160) - 100, y = o.y + h1(i, 2) * 26 + sin(t * 0.5 + i) * 4, f = sin(t * 5 + i * 1.7) * 2.6, s = 4 + h1(i, 3) * 2.4; c.moveTo(x - s, y - f); c.quadraticCurveTo(x - s * 0.4, y - 1.6, x, y); c.quadraticCurveTo(x + s * 0.4, y - 1.6, x + s, y - f); } c.stroke(); },
    // motes that wander up from the ground
    motes(c, t, o) { for (let i = 0; i < o.n; i++) { const k = (t * (0.03 + h1(i, 1) * 0.03) + h1(i, 2)) % 1, x = h1(i, 3) * W + sin(t * 0.6 + i * 2) * 14, y = 590 - k * (o.h || 320), s = 4 + h1(i, 4) * 6; c.globalAlpha = 0.75 * sin(k * Math.PI) * (0.6 + 0.4 * sin(t * 2 + i)); c.drawImage(dot(o.cols[i % o.cols.length]), x - s, y - s, s * 2, s * 2); } },
  };
  LIFE.shade = (c, t, o) => { c.fillStyle = o.col; for (let i = 0; i < o.n; i++) { const x = ((t * 9 + i * (1500 / o.n)) % 1500) - 270, y = o.y0 + h1(i, 3) * (o.y1 - o.y0), w = 120 + h1(i, 2) * 90; c.globalAlpha = o.a; c.beginPath(); c.ellipse(x, y, w, w * 0.17, 0, 0, TAU); c.ellipse(x + w * 0.6, y + 9, w * 0.7, w * 0.12, 0, 0, TAU); c.fill(); } }; // shadows of clouds crossing a lawn
  const LIVE = {
    forest_0: (c, t) => LIFE.shade(c, t, { n: 4, y0: 350, y1: 570, col: '#1c5a3c', a: 0.1 }),
    sky_0: (c, t) => LIFE.shade(c, t, { n: 4, y0: 340, y1: 570, col: '#1c5a5c', a: 0.11 }),
    ocean_0: (c, t) => LIFE.shade(c, t, { n: 3, y0: 360, y1: 570, col: '#9a6a48', a: 0.09 }),
    dune_1: (c, t) => LIFE.veils(c, t, { n: 5, y0: 350, y1: 580, col: '#fff0e0', a: 0.2 }),
    arena_1: (c, t) => LIFE.veils(c, t, { n: 4, y0: 360, y1: 580, col: '#ffe0b8', a: 0.14 }),
    wreck_1: (c, t) => LIFE.motes(c, t, { n: 12, cols: ['#ffb040', '#ff7a34'], h: 260 }),
    dusk_0: (c, t) => LIFE.lanterns(c, t, { n: 13, x0: 330, x1: 760, y0: 30, y1: 285 }),
    dune_0: (c, t) => LIFE.veils(c, t, { n: 7, y0: 340, y1: 580, col: '#fff0cc', a: 0.22 }),
    volcano_0: (c, t) => LIFE.veils(c, t, { n: 4, y0: 340, y1: 580, col: '#ffc8a0', a: 0.12 }),
    canyon_1: (c, t) => LIFE.veils(c, t, { n: 5, y0: 340, y1: 570, col: '#ffeccc', a: 0.16 }),
    canyon_2: (c, t) => LIFE.motes(c, t, { n: 12, cols: ['#ffb46a', '#8fe0ff'], h: 260 }),
    ice_0: (c, t) => LIFE.veils(c, t, { n: 7, y0: 330, y1: 580, col: '#ffffff', a: 0.24 }),
    arena_0: (c, t) => { LIFE.birds(c, t, { n: 6, x: 200, y: 108, col: '#5a3a40' }); c.globalAlpha = 1; LIFE.veils(c, t, { n: 4, y0: 350, y1: 570, col: '#ffe0b8', a: 0.14 }); },
    ocean_1: (c, t) => LIFE.birds(c, t, { n: 7, x: 500, y: 64, col: '#4a2850' }),
    ocean_2: (c, t) => LIFE.motes(c, t, { n: 14, cols: ['#7af0ff', '#c8a4ff'], h: 250 }),
    sky_2: (c, t) => LIFE.motes(c, t, { n: 12, cols: ['#c8fff0', '#ffe9b0'], h: 280 }),
    storm_2: (c, t) => LIFE.motes(c, t, { n: 10, cols: ['#ffd98a', '#ffa8d0'], h: 240 }),
  };
  for (const key in Object.assign({}, FIN, LIVE)) {
    const art = G.BACKDROP_ART[key], f = FIN[key] || {}; if (!art) continue;
    const paint = art.paint, live = art.live, more = [f.live, LIVE[key]].filter(Boolean);
    if (f.paint) art.paint = (c, rnd) => { paint(c, rnd); c.save(); f.paint(c, kit(rnd, 9200 + key.length * 7 + key.charCodeAt(0))); c.restore(); };
    if (more.length) art.live = (c, t, rnd) => { if (live) { c.save(); live(c, t, rnd); c.restore(); } for (const m of more) { c.save(); m(c, t); c.restore(); } };
  }
})();
