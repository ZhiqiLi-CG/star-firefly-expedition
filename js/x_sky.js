// 星萤远征 天象: every place has three sky phenomena of its own (two common, one rare) that come and go on a schedule.
//
// Clock:   G.S.sky.clock counts seconds of play on the ship, the star map and in the areas (it stands still in battles and
//          while a panel is open). windows(place, k) derives the schedule from the save's seed, so a forecast is always true.
// Drawing: each entry of V has sky() (behind the scenery: the open sky of a backdrop is found once per area, see cutout()),
//          gnd() (on the ground, under everybody) and air() (in front of everybody). World: two G.worldExt entries that draw
//          first and last. Battle: G.drawBackdrop and G.scenes.battle.draw are wrapped.
// Battle:  effects are hook objects handed to the engine through G.battleExt, the same for both sides; "quick" moves get
//          one more priority while a turn is resolved. Only ordinary wild battles take part; a guardian only if the player says so.
// Wild:    area.spawns answers with a longer list while a phenomenon lasts, G.rollLum gets better odds.
// State:   G.S.sky = { clock, seed, seen: {id: times}, ev: {id: events finished}, mark: 天痕, done: {place: start of the last
//          finished event}, got: {milestone: 1}, lum: {id: 1}, pull, dome, met, quiet, n }. Missing = not started.
(function () {
  const G = window.G, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs;
  const E = (...a) => G.ui.el(...a);
  const CV = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // ================================================================ drawing kit
  const RT = (() => { let a = 77123; return Float32Array.from({ length: 1024 }, () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }); })();
  const r = (i) => RT[(i * 73) & 1023], fr = (x) => x - Math.floor(x), mix = (a, b, k) => a + (b - a) * k, cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  let K = 1; // strength of the phenomenon while one pass is drawn
  const al = (c, a) => { a *= K; c.globalAlpha = a < 0 ? 0 : a > 1 ? 1 : a; };
  const bakes = {};
  const bake = (k, w, h, f) => { let b = bakes[k]; if (!b) { b = bakes[k] = CV(w, h); const c = b.getContext('2d'); c.lineCap = c.lineJoin = 'round'; f(c, w, h); } return b; };
  const glow = (col, R) => bake('g' + col + R, R * 2, R * 2, (c) => { const g = c.createRadialGradient(R, R, 0, R, R, R); g.addColorStop(0, col); g.addColorStop(0.35, col + '88'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(0, 0, R * 2, R * 2); });
  const put = (c, m, x, y, s, rot, sx) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale((s || 1) * (sx == null ? 1 : sx), s || 1); c.drawImage(m, -m.width / 2, -m.height / 2); c.restore(); };
  const blit = (c, m, x, y) => c.drawImage(m, Math.round(x - m.width / 2), Math.round(y - m.height / 2));
  const poly = (c, p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]); c.closePath(); };
  const spark = (c, x, y, R, q) => { q = R * (q || 0.16); c.moveTo(x, y - R); c.lineTo(x + q, y - q); c.lineTo(x + R, y); c.lineTo(x + q, y + q); c.lineTo(x, y + R); c.lineTo(x - q, y + q); c.lineTo(x - R, y); c.lineTo(x - q, y - q); };
  const dot = (c, x, y, R) => { c.moveTo(x + R, y); c.arc(x, y, R, 0, TAU); };
  const disc = (c, x, y, R, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); };
  const oval = (c, x, y, a, b, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); };
  const vgrad = (c, h, st) => { const g = c.createLinearGradient(0, 0, 0, h); st.forEach((s) => g.addColorStop(s[0], s[1])); return g; };
  const tintOf = (id, st) => bake('tint' + id, 960, 600, (c) => { c.fillStyle = vgrad(c, 600, st); c.fillRect(0, 0, 960, 600); });
  const jag = (x0, y0, x1, y1, d, q) => { let p = [[x0, y0], [x1, y1]]; for (; d > 2.5; d *= 0.52) { const n = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, o = (q() - 0.5) * 2 * d; n.push([(a[0] + b[0]) / 2 - (dy / L) * o, (a[1] + b[1]) / 2 + (dx / L) * o], b); } p = n; } return p; };
  const trace = (c, p) => { c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); };
  const rng = (s) => { let i = s * 131 + 7; return () => r(i++); };

  // a wheel of light: N wedges of half-width w (radians) and length L that fade out towards their end
  const wheel = (c, N, rot, w, L, col) => { const H = Math.max(8, Math.ceil(Math.tan(w) * 400)), m = bake('ray' + col + H, 400, H * 2, (b) => { const g = b.createLinearGradient(0, 0, 400, 0); g.addColorStop(0, col); g.addColorStop(0.35, col); g.addColorStop(1, col + '00'); b.fillStyle = g; poly(b, [0, H, 400, 0, 400, H * 2]); b.fill(); }); for (let i = 0; i < N; i++) { c.save(); c.rotate((i / N) * TAU + rot); c.drawImage(m, 0, (-H * L) / 400, L, (H * 2 * L) / 400); c.restore(); } };
  // one low bank of fog: a single scalloped shape with a lighter crest, fading out downwards
  const fogbank = (k, body, crest) => bake('fog' + k, 1200, 190, (c) => { const shape = (dy, z, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 26; i++) for (const o of [-1200, 0, 1200]) { const x = (i / 26) * 1200 + r(i + k * 31) * 30 + o, R = (46 + r(i + k * 31 + 9) * 40) * z, y = 74 + r(i + k * 17) * 26 + dy; c.moveTo(x + R * 1.5, y); c.ellipse(x, y, R * 1.5, R * 0.62, 0, 0, TAU); } c.rect(0, 84 + dy, 1200, 110); c.fill(); }; shape(0, 1, crest); shape(17, 0.94, body); c.globalCompositeOperation = 'destination-out'; c.fillStyle = vgrad(c, 190, [[0.3, 'rgba(0,0,0,0)'], [0.98, 'rgba(0,0,0,1)']]); c.fillRect(0, 0, 1200, 190); });

  // ================================================================ the 39 phenomena, as pictures
  const V = {};
  // ---------------- 翠原星
  const lampSeed = () => bake('seed', 80, 100, (c) => {
    c.drawImage(glow('#ffe48a', 26), 14, 48);
    c.strokeStyle = 'rgba(240,255,225,0.95)'; c.lineWidth = 1.5;
    for (let i = 0; i < 13; i++) { const a = -Math.PI / 2 + (i - 6) * 0.2, L = 34 - abs(i - 6) * 0.7; c.beginPath(); c.moveTo(40, 46); c.quadraticCurveTo(40 + cos(a) * L * 0.5, 46 + sin(a) * L * 0.75, 40 + cos(a) * L, 46 + sin(a) * L); c.stroke(); disc(c, 40 + cos(a) * L, 46 + sin(a) * L, 2, '#ffffff'); }
    c.strokeStyle = '#d6f5b8'; c.lineWidth = 2; c.beginPath(); c.moveTo(40, 46); c.lineTo(40, 70); c.stroke();
    oval(c, 40, 74, 5, 7.5, '#ffcf4d'); oval(c, 40, 72, 2.6, 4, '#fff6cf');
  });
  V.verda_spore = {
    tint: [[0, 'rgba(8,46,66,0.5)'], [0.5, 'rgba(8,58,60,0.34)'], [1, 'rgba(6,40,44,0.4)']], bit: lampSeed,
    sky(c, t) { c.fillStyle = '#e9ffd0'; c.beginPath(); for (let i = 0; i < 70; i++) dot(c, fr(r(i) + t * 0.004) * 960, 40 + fr(r(i + 90) + t * 0.006) * 260, 1 + r(i + 7) * 1.6); al(c, 0.75); c.fill(); },
    gnd(c, t) { const g = glow('#ffe48a', 26); for (let i = 0; i < 12; i++) { al(c, 0.3 + 0.2 * sin(t * 1.4 + i)); c.drawImage(g, r(i + 40) * 900, 340 + r(i + 60) * 200, 56, 20); } },
    air(c, t) { const m = lampSeed(); for (let i = 0; i < 32; i++) { const d = 0.32 + r(i + 11) * r(i + 12) * 1.25, y = fr(r(i) + t * 0.022 * (0.5 + d)) * 720 - 60, x = fr(r(i + 50) + t * 0.008 * d + sin(t * 0.4 + i) * 0.012) * 1040 - 40; al(c, 0.55 + d * 0.5); put(c, m, x, y, d, sin(t * 0.8 + i * 1.7) * 0.32); } },
  };
  V.verda_rain = {
    tint: [[0, 'rgba(255,220,120,0.10)'], [1, 'rgba(255,206,110,0.16)']],
    bit: () => bake('bow', 64, 44, (c) => ['#ff7b6b', '#ffc04d', '#fff07a', '#74e08a', '#63b8ff', '#a98bff'].forEach((q, i) => { c.strokeStyle = q; c.lineWidth = 4.4; c.beginPath(); c.arc(32, 38, 29 - i * 4, Math.PI, 0); c.stroke(); })),
    sky(c, t) {
      const m = bake('rainbow', 960, 340, (c) => { const q = ['#ff6f61', '#ffa24a', '#ffe566', '#74e08a', '#55bdf2', '#6f86ff', '#b07cf0'];
        q.forEach((k, i) => { c.lineWidth = 8.6; c.strokeStyle = k; c.globalAlpha = 0.78; c.beginPath(); c.arc(520, 420, 372 - i * 8, Math.PI, 0); c.stroke(); c.globalAlpha = 0.34; c.beginPath(); c.arc(520, 420, 404 + i * 8, Math.PI, 0); c.stroke(); });
        c.globalAlpha = 0.16; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(520, 420, 312, Math.PI, 0); c.fill(); });
      al(c, 0.92 + 0.08 * sin(t)); c.drawImage(m, 0, 0);
    },
    gnd(c, t) { c.strokeStyle = '#f4fdff'; c.lineWidth = 1.5; for (let i = 0; i < 26; i++) { const q = fr(r(i) + t * 1.1), n = Math.floor(r(i) + t * 1.1), x = r(i * 3 + n) * 960, y = 335 + r(i * 5 + n) * 255; al(c, (1 - q) * 0.8); c.beginPath(); c.ellipse(x, y, 3 + q * 13, 1.2 + q * 4.6, 0, 0, TAU); c.stroke(); } },
    air(c, t) { for (let p = 0; p < 2; p++) { c.strokeStyle = p ? '#fff3bd' : '#dff6ff'; c.lineWidth = p ? 2.6 : 1.5; al(c, p ? 0.8 : 0.6); c.beginPath(); for (let i = 0; i < (p ? 34 : 70); i++) { const v = p ? 1.5 : 1.1, y = fr(r(i + p * 90) + t * v) * 720 - 60, x = r(i + 140 + p * 60) * 1100 - 40 - y * 0.16, L = p ? 30 : 20; c.moveTo(x, y); c.lineTo(x - L * 0.16, y + L); } c.stroke(); } },
  };
  // roots: grown once, then light runs along them and lamp blossoms open at the tips
  const ROOTS = (() => { const out = []; const grow = (x, y, a, L, w, d, s) => { const p = [[x, y]]; const n = 9; for (let i = 0; i < n; i++) { a += (r(s + i) - 0.5) * 0.42; a = mix(a, Math.PI / 2, 0.16); x += cos(a) * L / n; y += sin(a) * L / n; p.push([x, y]); } out.push({ p, w, d }); if (d < 2) for (let j = 0; j < 2 + (d ? 0 : 1); j++) { const q = p[4 + j * 2 > 9 ? 9 : 4 + j * 2]; grow(q[0], q[1], Math.PI / 2 + (j % 2 ? 1 : -1) * (0.5 + r(s + j + 20) * 0.5), L * (0.42 + r(s + j) * 0.2), w * 0.5, d + 1, s + 31 * (j + 1)); } };
    [[70, 170], [205, 235], [345, 165], [480, 215], [610, 150], [745, 240], [885, 190]].forEach(([x, L], i) => grow(x, -14, Math.PI / 2, L, 17 - (i % 3) * 3, 0, i * 57 + 3)); return out; })();
  const blossom = (c, x, y, s, k) => { c.save(); c.translate(x, y); c.scale(s, s); for (let i = 0; i < 5; i++) { c.save(); c.rotate((i - 2) * 0.62 * k); oval(c, 0, 13, 5.5, 13, i % 2 ? '#ffd9ec' : '#fff2f8'); c.restore(); } disc(c, 0, 4, 5, '#ffe27a'); c.restore(); };
  V.verda_root = {
    deep: 1, tint: [[0, 'rgba(6,34,50,0.62)'], [0.6, 'rgba(8,52,52,0.4)'], [1, 'rgba(8,40,40,0.44)']], bit: () => bake('blos', 60, 60, (c) => { c.drawImage(glow('#ffd9ec', 28), 2, 2); blossom(c, 30, 16, 1.05, 1); }),
    gnd(c, t) { V.verda_root.hang(c, t); const g = glow('#a8ffb0', 60); ROOTS.forEach((o, i) => { if (o.d) return; const e = o.p[9]; al(c, 0.34 + 0.14 * sin(t * 1.3 + i)); c.drawImage(g, e[0] - 90, 400 + (i % 3) * 50, 180, 54); }); },
    hang(c, t) {
      const m = bake('roots', 960, 420, (c) => { const line = (col, k, ox) => ROOTS.forEach((o) => { c.strokeStyle = col; for (let i = 1; i < 10; i++) { c.lineWidth = Math.max(1.2, o.w * (1 - i / 12) * k); c.beginPath(); c.moveTo(o.p[i - 1][0] + ox, o.p[i - 1][1]); c.lineTo(o.p[i][0] + ox, o.p[i][1]); c.stroke(); } }); line('#0f3a34', 1.35, 0); line('#3f8f5a', 1, 0); line('#8fe08a', 0.42, -1.6); });
      const y0 = (1 - cl(K * 1.4)) * -260; c.save(); c.translate(sin(t * 0.3) * 3, y0); c.globalAlpha = 1; c.drawImage(m, 0, 0); const g = glow('#d8ffb0', 14), h = glow('#ffd9ec', 38);
      ROOTS.forEach((o, i) => { const n = o.d === 0 ? 3 : 1; for (let j = 0; j < n; j++) { const q = fr(t * 0.24 + r(i) + j / n) * 9, a = Math.floor(q), f = q - a, A = o.p[a], B = o.p[a + 1]; al(c, 0.9 * sin((q / 9) * Math.PI)); blit(c, g, mix(A[0], B[0], f), mix(A[1], B[1], f)); } });
      ROOTS.forEach((o, i) => { if (o.d < 1) return; const e = o.p[9], k = 0.55 + 0.45 * sin(t * 0.9 + i * 1.3); al(c, 0.75); blit(c, h, e[0], e[1] + 10); al(c, 1); blossom(c, e[0], e[1] - 2, o.d === 1 ? 1 : 0.72, k); });
      c.restore();
    },
    air(c, t) { c.fillStyle = '#ffd9ec'; for (let i = 0; i < 26; i++) { const y = 150 + fr(r(i) + t * 0.07) * 470, x = r(i + 30) * 960 + sin(t + i) * 26; al(c, 0.9); c.save(); c.translate(x, y); c.rotate(t + i); c.beginPath(); c.ellipse(0, 0, 5.5, 2.6, 0, 0, TAU); c.fill(); c.restore(); }
    },
  };
  // ---------------- 澜海星
  const jelly = (c, x, y, s, t, a) => {
    const p = sin(t * 2.1), w = s * (1 + 0.13 * p), h = s * (0.95 - 0.13 * p); c.save(); c.translate(x, y); c.rotate(sin(t * 0.5) * 0.14);
    c.lineWidth = s * 0.045; c.strokeStyle = '#c9f6ff'; al(c, a * 0.6); c.beginPath(); for (let i = 0; i < 8; i++) { const q = (i / 7 - 0.5) * 1.6 * w; c.moveTo(q, 0); for (let j = 1; j <= 7; j++) c.lineTo(q * (1 - j * 0.05) + sin(t * 2.4 - j * 0.8 + i) * s * 0.09, j * s * 0.3); } c.stroke();
    c.lineWidth = s * 0.15; c.strokeStyle = '#ffc9ee'; al(c, a * 0.6); c.beginPath(); for (let i = -1; i < 2; i++) { c.moveTo(i * w * 0.24, -s * 0.05); for (let j = 1; j <= 5; j++) c.lineTo(i * w * 0.22 + sin(t * 2 - j + i * 2) * s * 0.12, j * s * 0.24); } c.stroke();
    const bell = (k) => { c.beginPath(); c.moveTo(-w * k, 0); c.bezierCurveTo(-w * k, -h * 1.5 * k, w * k, -h * 1.5 * k, w * k, 0); for (let i = 5; i >= 0; i--) { const q = ((i + 0.5) / 6 - 0.5) * 2 * w * k; c.quadraticCurveTo(q, s * 0.18, (i / 6 - 0.5) * 2 * w * k, 0); } c.closePath(); };
    al(c, a * 0.62); c.fillStyle = '#6fd6ff'; bell(1); c.fill(); al(c, a * 0.55); c.fillStyle = '#b9f1ff'; bell(0.68); c.fill(); al(c, a * 0.9); c.fillStyle = '#ffe9a8'; bell(0.26); c.fill();
    al(c, a * 0.95); c.strokeStyle = '#eaffff'; c.lineWidth = s * 0.05; bell(1); c.stroke(); c.restore();
  };
  V.marea_jelly = {
    tint: [[0, 'rgba(10,24,84,0.48)'], [0.55, 'rgba(12,44,96,0.34)'], [1, 'rgba(8,30,74,0.34)']], bit: () => bake('jel', 64, 80, (c) => { const k = K; K = 1; c.drawImage(glow('#9fe8ff', 30), 2, 6); jelly(c, 32, 38, 21, 1, 1); K = k; }),
    sky(c, t) { const g = glow('#9fe8ff', 60); for (let i = 0; i < 9; i++) { const q = fr(r(i) + t * 0.014), s = 13 + r(i + 20) * 14, x = 40 + r(i + 5) * 880 + sin(t * 0.3 + i) * 20, y = 330 - q * 380; al(c, 0.5); c.drawImage(g, x - s * 2, y - s * 2, s * 4, s * 4); jelly(c, x, y, s, t + i, 0.85 * Math.min(1, q * 6)); } },
    gnd(c, t) { const g = glow('#7fe0ff', 60); for (let i = 0; i < 6; i++) { al(c, 0.24 + 0.1 * sin(t * 2 + i)); c.drawImage(g, r(i + 9) * 860 - 20, 380 + r(i + 3) * 150, 190, 50); } },
    air(c, t) { const g = glow('#9fe8ff', 60); for (let i = 0; i < 5; i++) { const q = fr(i / 5 + t * 0.018), s = 30 + r(i + 70) * 26, x = 90 + i * 195 + sin(t * 0.35 + i * 2) * 36, y = 680 - q * 860; al(c, 0.5); c.drawImage(g, x - s * 2.2, y - s * 2.2, s * 4.4, s * 4.4); jelly(c, x, y, s, t + i * 1.3, 0.8); } c.strokeStyle = '#dffaff'; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < 30; i++) { const y = 620 - fr(r(i + 33) + t * 0.05 * (1 + r(i))) * 640, x = r(i + 80) * 960 + sin(t + i) * 8, R = 1.5 + r(i + 2) * 4; c.moveTo(x + R, y); c.arc(x, y, R, 0, TAU); } al(c, 0.75); c.stroke(); },
  };
  V.marea_mist = {
    deep: 1, tint: [[0, 'rgba(120,150,176,0.30)'], [0.55, 'rgba(176,200,214,0.40)'], [1, 'rgba(120,150,172,0.26)']], bit: () => bake('mlamp', 50, 60, (c) => { c.drawImage(glow('#ffe49a', 25), 0, 6); c.strokeStyle = '#26324c'; c.lineWidth = 2.5; c.beginPath(); c.arc(25, 16, 7, Math.PI, 0); c.stroke(); c.fillStyle = '#26324c'; c.fillRect(15, 16, 20, 4); c.fillRect(15, 42, 20, 5); c.fillStyle = '#ffd86b'; c.fillRect(17, 20, 16, 22); c.fillStyle = '#fff6cf'; c.fillRect(22, 24, 6, 15); }),
    front: 1, hero(c, t, h) { const m = bake('beam', 760, 120, (c) => { const g = c.createLinearGradient(0, 0, 760, 0); g.addColorStop(0, 'rgba(255,240,180,0.9)'); g.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = g; poly(c, [0, 56, 760, 0, 760, 120, 0, 64]); c.fill(); }), a = t * 0.5; for (let i = 0; i < 2; i++) { const q = a + i * Math.PI, z = cos(q); c.save(); c.translate(h[0], h[1]); if (z < 0) c.scale(-1, 1); c.rotate(-0.16 - 0.12 * sin(q)); al(c, 0.25 + 0.5 * abs(z)); c.drawImage(m, 0, -60, 760 * Math.max(0.12, abs(z)), 120); c.restore(); } al(c, 1); blit(c, glow('#ffe49a', 60), h[0], h[1]); c.fillStyle = '#ffffff'; c.beginPath(); spark(c, h[0], h[1], 20 + 34 * Math.pow(abs(sin(a)), 8), 0.1); c.fill(); },
    air(c, t) {
      const L = [[288, 9, 0.62, fogbank(0, '#b9cede', '#e4eff6')], [368, -15, 0.56, fogbank(1, '#c9dbe7', '#f2f9fc')], [462, 22, 0.5, fogbank(2, '#c2d6e4', '#ecf5fa')], [558, -30, 0.62, fogbank(3, '#d6e5ee', '#ffffff')]];
      L.forEach(([y, v, a, m], i) => {
        if (i === 1) { const x = fr(t * 0.012 + 0.1) * 1300 - 170, yy = 338 + sin(t) * 3; c.save(); c.translate(x, yy); al(c, 0.72); c.fillStyle = '#4a6076'; poly(c, [-88, -8, -64, 18, 66, 18, 98, -16, 60, -6]); c.fill(); c.fillRect(-4, -92, 5, 90); poly(c, [4, -88, 4, -22, 60, -26]); c.fill(); poly(c, [-8, -80, -8, -24, -46, -26]); c.fill(); al(c, 1); blit(c, glow('#ffe49a', 38), 74, -30); disc(c, 74, -30, 5, '#fff3c0'); c.restore(); }
        const x = -fr((t * v) / 1200 + 2) * 1200; al(c, a); const Y = Math.round(y - 110 + sin(t * 0.4 + i) * 6); c.drawImage(m, Math.round(x), Y); if (x < -240) c.drawImage(m, Math.round(x) + 1200, Y);
      });
    },
  };
  V.marea_sea = {
    deep: 1, tint: [[0, 'rgba(4,26,84,0.5)'], [0.5, 'rgba(6,60,110,0.36)'], [1, 'rgba(4,40,90,0.36)']], bit: () => bake('fishb', 60, 44, (c) => { c.drawImage(glow('#8fe3ff', 22), 8, 0); c.fillStyle = '#eafcff'; c.beginPath(); c.ellipse(27, 22, 17, 8.5, 0, 0, TAU); c.fill(); poly(c, [42, 22, 56, 11, 52, 22, 56, 33]); c.fill(); disc(c, 17, 20, 2.2, '#12305c'); c.fillStyle = '#7fd4f5'; poly(c, [26, 14, 36, 6, 34, 15]); c.fill(); }),
    gnd(c, t) { c.strokeStyle = '#a8f4ff'; c.lineWidth = 2.6; al(c, 0.4); c.beginPath(); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const x = i * 116 + (j % 2) * 58 + sin(t * 0.8 + i + j) * 16, y = 352 + j * 66 + cos(t * 0.7 + i * 2) * 7, w = 44 + sin(t * 1.3 + i * j) * 12; c.moveTo(x - w, y); c.quadraticCurveTo(x, y - 20, x + w, y); c.quadraticCurveTo(x, y + 14, x - w, y); } c.stroke(); },
    air(c, t) {
      const drop = (1 - cl(K * 1.3)) * -190; c.save(); c.translate(0, drop); c.globalAlpha = 1;
      const L = [['#0f3f86', 206, 17, 0.0068, 0.55, 0.86], ['#1767ae', 172, 20, 0.0084, -0.75, 0.88], ['#2a93d4', 132, 18, 0.0105, 0.95, 0.9], ['#5cc3ee', 88, 14, 0.013, -1.2, 0.9]];
      const f = (o, x) => o[1] + sin(x * o[3] + t * o[4]) * o[2] + sin(x * o[3] * 2.3 - t * o[4] * 1.4) * o[2] * 0.4;
      L.forEach((o, n) => { // the hanging sea: every layer ends in a foam line that points down
        al(c, o[5]); c.fillStyle = o[0]; c.beginPath(); c.moveTo(0, -10); for (let x = 0; x <= 960; x += 24) c.lineTo(x, f(o, x)); c.lineTo(960, -10); c.fill();
        c.strokeStyle = n === 3 ? '#ffffff' : '#c8f3ff'; c.lineWidth = n === 0 ? 5 : 2.4; al(c, n === 0 ? 0.95 : 0.6); c.beginPath(); for (let x = 0; x <= 960; x += 24) x ? c.lineTo(x, f(o, x)) : c.moveTo(x, f(o, x)); c.stroke();
        if (n === 1) { c.fillStyle = '#0b2c62'; al(c, 0.8); for (let i = 0; i < 3; i++) { const x = fr(t * 0.02 + i * 0.36) * 1200 - 120, y = 118 + i * 14 + sin(t + i * 2) * 8, s = 1 - i * 0.2; c.save(); c.translate(x, y); c.scale(s, -s); c.beginPath(); c.moveTo(58, 0); c.quadraticCurveTo(22, -27, -40, -5); c.lineTo(-70, -22); c.lineTo(-60, 0); c.lineTo(-72, 18); c.lineTo(-40, 6); c.quadraticCurveTo(14, 24, 58, 0); c.fill(); c.beginPath(); c.moveTo(6, -16); c.lineTo(-10, -36); c.lineTo(-16, -12); c.fill(); c.restore(); } }
        if (n === 3) { c.fillStyle = '#eafcff'; al(c, 0.9); for (let i = 0; i < 16; i++) { const x = 980 - fr(t * 0.045 + r(i) * 0.3 + (i % 2) * 0.5) * 1060, y = 40 + r(i + 8) * 78 + sin(t * 2 + i) * 4; c.beginPath(); c.ellipse(x, y, 9, 3.8, 0, 0, TAU); c.moveTo(x + 7, y); c.lineTo(x + 15, y - 5); c.lineTo(x + 15, y + 5); c.fill(); } }
      });
      for (const [x, w, ph] of [[212, 26, 0], [724, 34, 2]]) { // two threads of water still joining both seas
        const y0 = f(L[0], x) - 6; for (let q = 0; q < 2; q++) { al(c, q ? 0.8 : 0.72); c.fillStyle = q ? '#bff1ff' : '#2f9bd8'; c.beginPath(); const W = (y) => { const u = (y - y0) / (360 - y0); return (q ? 0.34 : 1) * w * (0.32 + 1.6 * Math.pow(abs(u - 0.5) * 2, 3)); }, X = (y) => x + sin(y * 0.03 + t * 2 + ph) * 7; for (let y = y0; y <= 360; y += 18) c.lineTo(X(y) - W(y), y); for (let y = 360; y >= y0; y -= 18) c.lineTo(X(y) + W(y), y); c.fill(); }
        c.strokeStyle = '#eafcff'; c.lineWidth = 2; al(c, 0.8); for (let i = 0; i < 3; i++) { const q = fr(t * 0.7 + i / 3); al(c, 1 - q); c.beginPath(); c.ellipse(x + 5, 362, w * (0.8 + q * 2), w * 0.3 * (0.8 + q * 2), 0, 0, TAU); c.stroke(); }
      }
      c.fillStyle = '#dff8ff'; al(c, 0.85); c.beginPath(); for (let i = 0; i < 44; i++) { const q = fr(r(i) - t * 0.11 * (0.6 + r(i + 3))), x = r(i + 50) * 960, y = 205 + q * 400, R = 1.6 + r(i + 70) * 2.6; c.moveTo(x, y - R * 2.4); c.quadraticCurveTo(x + R * 1.5, y, x, y + R); c.quadraticCurveTo(x - R * 1.5, y, x, y - R * 2.4); } c.fill();
      c.restore();
    },
  };
  // ---------------- 炽岩星
  const flake = (n) => bake('ash' + n, 26, 26, (c) => { c.fillStyle = ['#8d8792', '#b6afb4', '#5f5a68'][n]; c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, R = 6 + r(n * 9 + i) * 6; c.lineTo(13 + cos(a) * R, 13 + sin(a) * R * 0.8); } c.closePath(); c.fill(); c.strokeStyle = '#ff9a4d'; c.lineWidth = 1.6; c.beginPath(); c.arc(13, 13, 8, 0.4 + n, 2 + n); c.stroke(); });
  V.pyra_ash = {
    tint: [[0, 'rgba(40,30,44,0.42)'], [0.5, 'rgba(90,60,60,0.26)'], [1, 'rgba(36,26,36,0.32)']], bit: () => bake('cinder', 48, 48, (c) => { c.drawImage(glow('#ff8a3c', 24), 0, 0); poly(c, [24, 9, 35, 17, 34, 31, 22, 38, 12, 29, 13, 16]); c.fillStyle = '#4c3440'; c.fill(); c.strokeStyle = '#ffb14d'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(18, 17); c.lineTo(25, 24); c.lineTo(22, 33); c.moveTo(25, 24); c.lineTo(33, 22); c.stroke(); }),
    sky(c, t) { const m = bake('ashcloud', 1200, 170, (c) => { for (let i = 0; i < 40; i++) for (const o of [-1200, 0, 1200]) { const R = 40 + r(i + 3) * 50; c.globalAlpha = 0.5; oval(c, r(i + 77) * 1200 + o, 40 + r(i) * 40, R * 1.5, R * 0.6, i % 3 ? '#4b414e' : '#655560'); } c.globalAlpha = 0.8; c.strokeStyle = '#ff9a5a'; c.lineWidth = 2; for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(r(i + 20) * 1200, 84 + r(i) * 20, 28 + r(i + 1) * 20, 0.5, 2.4); c.stroke(); } }); const x = -fr(t * 0.008) * 1200; al(c, 0.9); c.drawImage(m, x, 20); c.drawImage(m, x + 1200, 20); },
    air(c, t) { for (let i = 0; i < 78; i++) { const d = 0.35 + r(i + 4) * 0.95, y = fr(r(i) + t * 0.045 * d) * 660 - 30, x = fr(r(i + 20) + sin(t * 0.5 + i) * 0.014 - t * 0.006) * 1000 - 20; al(c, 0.5 + d * 0.45); put(c, flake(i % 3), x, y, d, t * (r(i) - 0.5) * 1.6 + i, cos(t * 1.1 + i)); } const g = glow('#ff9a3c', 12); for (let i = 0; i < 34; i++) { const q = fr(r(i + 200) - t * 0.07 * (0.6 + r(i))), x = r(i + 220) * 960 + sin(t * 1.3 + i) * 22, y = q * 620; al(c, 0.4 + 0.6 * abs(sin(t * 3 + i))); blit(c, g, x, y); } },
  };
  const twister = (c, x, y, h, w, t, a) => { for (let j = 0; j < 3; j++) { c.strokeStyle = ['#c8351f', '#ff8a2e', '#ffe07a'][j]; for (let i = 0; i < 20; i++) { const u = i / 19, R = w * (0.16 + u * u * 0.95) * (1 - j * 0.24), yy = y - u * h, xx = x + sin(u * 4 - t * 1.6) * w * 0.3 * u, s = t * (5 - u * 2.4) + i * 0.9 + j * 2; c.lineWidth = (h / 20) * (0.8 - j * 0.18); al(c, a * (1 - u * 0.45)); c.beginPath(); c.ellipse(xx, yy, R, R * 0.2, 0.05 * sin(t + i), s, s + 3.5 - j * 0.6); c.stroke(); } } };
  V.pyra_whirl = {
    tint: [[0, 'rgba(70,10,20,0.28)'], [0.6, 'rgba(150,40,10,0.20)'], [1, 'rgba(60,10,16,0.30)']], bit: () => bake('whb', 60, 66, (c) => { const k = K; K = 1; c.drawImage(glow('#ff9a3c', 28), 2, 8); c.lineCap = 'round'; twister(c, 30, 58, 50, 24, 1.2, 1); K = k; }),
    gnd(c, t) { const g = glow('#ff7a2e', 60); al(c, 0.5 + 0.12 * sin(t * 6)); c.drawImage(g, 320 + sin(t * 0.09 + 1) * 130, 300, 360, 110); c.drawImage(g, 90 + sin(t * 0.13) * 70, 306, 200, 60); }, front: 1, hero(c, t) { twister(c, 190 + sin(t * 0.13) * 70, 322, 230, 62, t, 0.8); twister(c, 800 + sin(t * 0.11 + 2) * 60, 322, 180, 46, t * 1.1 + 4, 0.75); twister(c, 500 + sin(t * 0.09 + 1) * 130, 326, 320, 104, t * 0.9 + 2, 1); },
    air(c, t) { c.lineCap = 'round'; for (let p = 0; p < 2; p++) { c.strokeStyle = p ? '#ffe28a' : '#ff8a2e'; c.lineWidth = p ? 2 : 3; al(c, 0.85); c.beginPath(); for (let i = 0; i < 44; i++) { const q = fr(r(i + p * 60) + t * (0.12 + r(i) * 0.14)), a = q * 5 + r(i + 9) * TAU, R = 120 + q * 460, x = 500 + cos(a) * R, y = 590 - q * 600 + sin(a) * 60; c.moveTo(x, y); c.lineTo(x - sin(a) * 11, y + cos(a) * 6 - 4); } c.stroke(); } },
  };
  V.pyra_twin = {
    tint: [[0, 'rgba(120,14,20,0.34)'], [0.5, 'rgba(190,56,14,0.24)'], [1, 'rgba(90,14,14,0.32)']], bit: () => bake('sundrop', 50, 64, (c) => { c.drawImage(glow('#ff9a3c', 25), 0, 14); c.fillStyle = '#ff7a2e'; c.beginPath(); c.moveTo(25, 4); c.bezierCurveTo(30, 24, 43, 32, 39, 46); c.arc(25, 44, 14, 0.1, Math.PI - 0.1); c.bezierCurveTo(7, 32, 20, 24, 25, 4); c.fill(); disc(c, 25, 45, 8.5, '#ffd65c'); disc(c, 25, 47, 4, '#fff6cf'); }),
    sky(c, t, h) {
      const [x, y, s] = h; al(c, 0.55); c.fillStyle = '#7a1420'; c.fillRect(0, 0, 960, 330);
      c.save(); c.translate(x, y); c.scale(s, s); al(c, 0.3); wheel(c, 14, t * 0.05, 0.1 + 0.015 * sin(t), 720, '#ffb04a');
      al(c, 0.9); blit(c, glow('#ff7a2e', 210), 0, 0);
      const ring = (R, col, amp, n, v) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 72; i++) { const a = (i / 72) * TAU, q = R + amp * abs(sin(a * n + t * v)) + amp * 0.5 * sin(a * 11 - t * 2); c.lineTo(cos(a) * q, sin(a) * q); } c.fill(); };
      al(c, 1); ring(104, '#d93a1c', 22, 5, 0.9); ring(98, '#ff7a24', 14, 7, -1.2); ring(92, '#ffb53c', 5, 4, 1); disc(c, 0, 0, 84, '#ffd865');
      c.save(); c.beginPath(); c.arc(0, 0, 84, 0, TAU); c.clip(); c.strokeStyle = '#ff9a34'; c.lineWidth = 7; for (let i = 0; i < 7; i++) { const yy = -78 + i * 26; c.beginPath(); for (let q = -90; q <= 90; q += 15) c.lineTo(q, yy + sin(q * 0.05 + t * 0.8 + i * 2) * 7); c.stroke(); } for (let i = 0; i < 6; i++) { const q = fr(r(i) + t * 0.02) * 200 - 100, yy = -50 + r(i + 5) * 100; oval(c, q, yy, 11 + r(i) * 8, 6 + r(i + 1) * 4, '#c24418'); } c.restore();
      c.strokeStyle = '#ffd06a'; for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.5 + sin(t * 0.2) * 0.1, u = 0.5 + 0.5 * sin(t * 0.7 + i * 2); c.save(); c.rotate(a); al(c, u); c.lineWidth = 5; c.beginPath(); c.ellipse(92, 0, 22 + u * 26, 17, 0, -Math.PI * 0.62, Math.PI * 0.62); c.stroke(); c.restore(); }
      for (let i = 0; i < 6; i++) { const q = fr(t * 0.16 + i / 6), xx = -62 + i * 25, y0 = Math.sqrt(Math.max(0, 7000 - xx * xx)), L = q < 0.45 ? q * 150 : 0; al(c, 1); c.fillStyle = '#ffb53c'; if (L) { c.beginPath(); c.moveTo(xx - 10, y0 - 8); c.quadraticCurveTo(xx - 3, y0 + L * 0.6, xx - 5, y0 + L); c.arc(xx, y0 + L, 6, Math.PI, 0, true); c.quadraticCurveTo(xx + 3, y0 + L * 0.6, xx + 10, y0 - 8); c.fill(); } else { const v = (q - 0.45) / 0.55, yy = y0 + 68 + v * v * 320; c.beginPath(); c.moveTo(xx, yy - 26); c.quadraticCurveTo(xx + 9, yy - 4, xx, yy + 7); c.quadraticCurveTo(xx - 9, yy - 4, xx, yy - 26); c.fill(); } }
      c.restore();
    },
    gnd(c, t, h) { const g = glow('#ff9a3c', 60); al(c, 0.5); c.drawImage(g, h[0] - 320, 320, 640, 150); for (let i = 0; i < 6; i++) { const q = fr(t * 0.16 + i / 6); if (q > 0.2) continue; al(c, 1 - q * 5); c.strokeStyle = '#ffd06a'; c.lineWidth = 3; c.beginPath(); c.ellipse(h[0] + (-62 + ((i + 5) % 6) * 25) * h[2], 340, 10 + q * 240, 3 + q * 60, 0, 0, TAU); c.stroke(); } },
    air(c, t) { const g = glow('#ffb04a', 12); for (let i = 0; i < 40; i++) { al(c, 0.4 + 0.5 * abs(sin(t * 2 + i))); blit(c, g, r(i + 31) * 960 + sin(t + i) * 18, 620 - fr(r(i) + t * 0.05 * (0.5 + r(i + 1))) * 640); } },
  };
  // ---------------- 霆云星
  const orb = () => bake('orb', 120, 120, (c) => { c.drawImage(glow('#ffe14d', 60), 0, 0); c.lineWidth = 3; c.strokeStyle = '#b79cff'; c.beginPath(); c.arc(60, 60, 25, 0, TAU); c.stroke(); disc(c, 60, 60, 18, '#ffd23f'); disc(c, 60, 60, 11, '#fffbe0'); });
  V.volta_ball = {
    tint: [[0, 'rgba(24,16,70,0.36)'], [1, 'rgba(18,14,56,0.36)']], bit: orb,
    pos(i, t) { return [130 + i * 142 + sin(t * 0.45 + i * 2.1) * 74, 300 + sin(t * 0.6 + i * 1.7) * 130 + (i % 2) * 60]; },
    gnd(c, t) { const g = glow('#ffe14d', 60); for (let i = 0; i < 6; i++) { const p = V.volta_ball.pos(i, t); al(c, 0.4); c.drawImage(g, p[0] - 90, Math.max(350, p[1] + 90), 180, 40); } },
    air(c, t) { const P = []; for (let i = 0; i < 6; i++) P.push(V.volta_ball.pos(i, t)); const n = Math.floor(t * 14); c.lineCap = 'round'; for (let i = 0; i < 5; i++) { const a = P[i], b = P[i + 1], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > 250) continue; const p = jag(a[0], a[1], b[0], b[1], 26, rng(n + i * 7)); al(c, 0.6 * (1.15 - d / 260)); c.strokeStyle = '#a88cff'; c.lineWidth = 8; c.beginPath(); trace(c, p); c.stroke(); al(c, 1.2 - d / 260); c.strokeStyle = '#fffbe0'; c.lineWidth = 2.6; c.beginPath(); trace(c, p); c.stroke(); }
      P.forEach((p, i) => { al(c, 1); put(c, orb(), p[0], p[1], 0.85 + 0.12 * sin(t * 9 + i), t * 2 + i); c.strokeStyle = '#fff6b0'; c.lineWidth = 2; c.beginPath(); for (let j = 0; j < 3; j++) { const a = r(n * 3 + i * 5 + j) * TAU, q = jag(p[0] + cos(a) * 16, p[1] + sin(a) * 16, p[0] + cos(a) * 46, p[1] + sin(a) * 46, 8, rng(n + i + j)); trace(c, q); } c.stroke(); }); },
  };
  const redTree = (n) => bake('red' + n, 340, 330, (c) => { // a discharge that grows upward from the cloud top and trails tendrils below
    const q = rng(n * 40 + 5), col = (p, w, k) => { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); trace(c, p); c.stroke(); }, all = [];
    for (let i = 0; i < 11; i++) { const x = 170 + (i - 5) * 13; all.push(jag(x, 150, 170 + (i - 5) * 30 + (q() - 0.5) * 24, 270 + q() * 56, 15, q)); if (i % 2) all.push(jag(x, 140, 170 + (i - 5) * 29, 36 + q() * 30 + abs(i - 5) * 7, 13, q)); }
    all.forEach((p) => col(p, 13, 'rgba(255,40,80,0.28)')); all.forEach((p) => col(p, 6.5, 'rgba(255,52,92,0.95)')); all.forEach((p) => col(p, 2.6, '#ffe6ea'));
    const g = c.createRadialGradient(170, 146, 4, 170, 146, 100); g.addColorStop(0, 'rgba(255,120,150,0.95)'); g.addColorStop(1, 'rgba(255,40,90,0)'); c.fillStyle = g; c.save(); c.translate(0, 80); c.scale(1, 0.45); c.beginPath(); c.arc(170, 146, 100, 0, TAU); c.fill(); c.restore();
    c.strokeStyle = 'rgba(255,190,205,0.9)'; c.lineWidth = 3; c.beginPath(); c.ellipse(170, 34, 104, 16, 0, 0, TAU); c.stroke();
  });
  V.volta_tree = {
    tint: [[0, 'rgba(60,4,34,0.34)'], [1, 'rgba(26,8,50,0.36)']], bit: () => bake('redb', 60, 60, (c) => c.drawImage(redTree(0), 0, 0, 60, 58)),
    sky(c, t) { al(c, 0.6); blit(c, glow('#ff2e62', 300), 480, 210); }, front: 1,
    hero(c, t) { for (let i = 0; i < 4; i++) { const T = t * 0.42 + i * 0.27, n = Math.floor(T), q = fr(T), x = 130 + r(n * 7 + i * 31) * 700, s = 0.7 + r(n + i * 3) * 0.6, a = q < 0.06 ? q / 0.06 : (1 - Math.pow((q - 0.06) / 0.94, 2)) * (0.86 + 0.14 * sin(t * 40)); al(c, a * 1.1); put(c, redTree((n + i) % 3), x, 165 + i * 8, s); } },
    air(c, t) { for (let i = 0; i < 2; i++) { const T = t * 0.42 + i * 0.27, q = fr(T); if (q < 0.1) { al(c, (0.1 - q) * 1.7); c.fillStyle = '#ff5a80'; c.fillRect(0, 0, 960, 600); } } c.fillStyle = '#ff8ba4'; al(c, 0.9); c.beginPath(); for (let i = 0; i < 46; i++) { const y = fr(r(i) - t * 0.05 * (1 + r(i + 2))) * 640 - 10; dot(c, r(i + 60) * 960 + sin(t + i) * 12, y, 1.2 + r(i + 4) * 1.8); } c.fill(); },
  };
  const BIG = () => bake('bigbolt', 960, 340, (c) => {
    const q = rng(9), P = []; const br = (x0, y0, x1, y1, w, d) => { const p = jag(x0, y0, x1, y1, d ? 24 : 52, q); P.push([p, w]); if (d < 3) for (let i = 0; i < 4 - d; i++) { const k = Math.floor((0.2 + q() * 0.65) * p.length), a = p[k], s = q() < 0.5 ? -1 : 1; br(a[0], a[1], a[0] + s * (90 + q() * 150) / (d + 1), a[1] + (60 + q() * 100) / (d * 0.6 + 1), w * 0.5, d + 1); } };
    br(500, -20, 380, 336, 13, 0); br(500, 40, 60, 200, 8, 1); br(490, 60, 930, 230, 8, 1);
    P.forEach(([p, w]) => { c.strokeStyle = 'rgba(150,110,255,0.24)'; c.lineWidth = w * 3; c.beginPath(); trace(c, p); c.stroke(); }); P.forEach(([p, w]) => { c.strokeStyle = '#b69cff'; c.lineWidth = w * 1.4; c.beginPath(); trace(c, p); c.stroke(); }); P.forEach(([p, w]) => { c.strokeStyle = '#fffdf0'; c.lineWidth = Math.max(1, w * 0.6); c.beginPath(); trace(c, p); c.stroke(); });
  });
  const hang = () => bake('hangdrop', 24, 34, (c) => { c.fillStyle = '#9fc6ff'; c.beginPath(); c.moveTo(12, 2); c.bezierCurveTo(14, 12, 21, 17, 20, 23); c.arc(12, 23, 8, 0, Math.PI); c.bezierCurveTo(3, 17, 10, 12, 12, 2); c.fill(); c.fillStyle = '#eef6ff'; c.beginPath(); c.ellipse(9, 22, 2.6, 5, 0.3, 0, TAU); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 1.4; c.beginPath(); c.arc(12, 23, 7.4, 0.2, 1.4); c.stroke(); });
  V.volta_still = {
    tint: [[0, 'rgba(26,14,90,0.40)'], [0.5, 'rgba(60,40,130,0.22)'], [1, 'rgba(18,10,64,0.42)']], bit: () => bake('hangb', 56, 60, (c) => { c.drawImage(glow('#b69cff', 28), 0, 4); c.drawImage(hang(), 10, 4, 36, 51); }),
    sky(c, t) { al(c, 0.7 + 0.1 * sin(t * 0.8)); blit(c, glow('#8f7bff', 330), 460, 140); al(c, 1); c.drawImage(BIG(), 0, 0); al(c, 0.55 + 0.45 * sin(t * 1.1)); c.drawImage(BIG(), 0, 0); },
    gnd(c, t) { c.strokeStyle = '#cdbdff'; c.lineWidth = 2.2; for (let i = 0; i < 9; i++) { const x = r(i + 21) * 900 + 30, y = 350 + r(i + 31) * 220; al(c, 0.55); c.beginPath(); for (let j = 1; j < 4; j++) { c.moveTo(x + j * 13, y); c.ellipse(x, y, j * 13, j * 4.4, 0, 0, TAU); } c.stroke(); } al(c, 0.5); c.drawImage(glow('#b69cff', 60), 180, 306, 420, 90); },
    air(c, t) { // rain that has forgotten to fall: a slow wave of light passes through it
      const m = hang(); for (let i = 0; i < 118; i++) { const x = r(i) * 960, y = r(i + 130) * 600, d = 0.35 + r(i + 260) * 0.75, w = Math.max(0, sin(x * 0.009 + y * 0.006 - t * 1.5)); al(c, 0.5 + 0.5 * w); put(c, m, x, y + sin(t * 0.7 + i) * 1.5, d * (1 + 0.35 * w * w)); if (w > 0.97 && d > 0.8) { c.fillStyle = '#ffffff'; al(c, 1); c.beginPath(); spark(c, x - 3, y, 13); c.fill(); } } },
  };
  // ---------------- 嶙峋星
  V.terron_sand = {
    tint: [[0, 'rgba(150,84,30,0.34)'], [0.6, 'rgba(196,120,50,0.34)'], [1, 'rgba(120,64,26,0.30)']], bit: () => bake('sandb', 60, 46, (c) => { c.strokeStyle = '#ffd28a'; c.lineWidth = 5; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(5 + i * 4, 8 + i * 10); c.quadraticCurveTo(26, 0 + i * 10, 36, 9 + i * 9); c.quadraticCurveTo(46, 16 + i * 8, 54 - i * 4, 7 + i * 10); c.stroke(); } }),
    air(c, t) {
      const band = (n, col, hi) => bake('sand' + n, 1200, 150, (c) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 150); for (let x = 0; x <= 1200; x += 12) c.lineTo(x, 44 + sin((x / 1200) * TAU * 3 + n) * 17 + sin((x / 1200) * TAU * 7 + n * 3) * 9); c.lineTo(1200, 150); c.fill(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = vgrad(c, 150, [[0, 'rgba(0,0,0,0)'], [0.55, 'rgba(0,0,0,0.15)'], [1, 'rgba(0,0,0,1)']]); c.fillRect(0, 0, 1200, 150); c.globalCompositeOperation = 'source-over'; c.strokeStyle = hi; c.lineWidth = 3; for (let j = 0; j < 3; j++) { c.globalAlpha = 0.8 - j * 0.24; c.beginPath(); for (let x = 0; x <= 1200; x += 12) { const y = 46 + j * 13 + sin((x / 1200) * TAU * 3 + n) * 17 + sin((x / 1200) * TAU * 7 + n * 3) * 9; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } });
      [[40, 90, 0, 0.8], [170, 150, 1, 0.8], [300, 210, 2, 0.7], [430, 300, 0, 0.75], [520, 380, 1, 0.85]].forEach(([y, v, n, a], i) => { const x = -fr((t * v) / 1200 + i * 0.3) * 1200, m = band(n, ['#d8954a', '#e8b066', '#bd7436'][n], ['#ffe0a4', '#fff0c8', '#f2b56c'][n]); al(c, a); const Y = Math.round(y + sin(t * 0.8 + i) * 9); c.drawImage(m, Math.round(x), Y); if (x < -240) c.drawImage(m, Math.round(x) + 1200, Y); });
      for (let p = 0; p < 2; p++) { c.strokeStyle = p ? '#fff0c8' : '#ffd08a'; c.lineWidth = p ? 2.4 : 1.4; al(c, 0.8); c.beginPath(); for (let i = 0; i < 60; i++) { const v = 0.5 + r(i + 2) * 0.7, x = 1000 - fr(r(i + p * 70) + t * v) * 1060, y = r(i + p * 70 + 31) * 610 + sin(t * 2 + i) * 6, L = 16 + v * 34; c.moveTo(x, y); c.lineTo(x + L, y - 3); } c.stroke(); }
    },
  };
  const rock = (n) => bake('rk' + n, 130, 120, (c) => { const p = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, R = 36 + r(n * 11 + i) * 20; p.push(65 + cos(a) * R * 1.1, 58 + sin(a) * R * (sin(a) > 0 ? 1 : 0.62)); } poly(c, p); c.fillStyle = ['#8a5a3c', '#a56c44', '#744a3a'][n]; c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(255,214,150,0.42)'; c.fillRect(0, 0, 130, 38); c.fillStyle = 'rgba(40,16,30,0.35)'; poly(c, [0, 78, 130, 64, 130, 120, 0, 120]); c.fill(); c.restore(); poly(c, p); c.strokeStyle = '#2c1626'; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = '#ffe08a'; c.lineWidth = 3; c.beginPath(); if (n === 0) { c.arc(62, 58, 13, 0.4, 5.4); c.moveTo(62, 58); c.lineTo(72, 66); } else if (n === 1) { c.moveTo(44, 58); c.lineTo(58, 46); c.lineTo(72, 60); c.lineTo(88, 48); } else { c.moveTo(65, 40); c.lineTo(65, 74); c.moveTo(52, 50); c.lineTo(78, 50); c.moveTo(56, 64); c.lineTo(74, 64); } c.stroke(); });
  V.terron_float = {
    tint: [[0, 'rgba(70,40,110,0.24)'], [1, 'rgba(60,30,80,0.24)']], bit: () => bake('rkb', 60, 56, (c) => { c.drawImage(glow('#ffe08a', 28), 2, 0); c.drawImage(rock(0), 3, 3, 54, 50); }),
    P(i, t) { const d = 0.42 + r(i + 5) * 0.75; return [60 + ((i * 173) % 860) + sin(t * 0.2 + i) * 14, 80 + ((i * 97) % 400) + sin(t * 0.7 + i * 1.9) * 16, d]; },
    sky(c, t) { for (let i = 0; i < 6; i++) { const y = 70 + ((i * 53) % 190) + sin(t * 0.6 + i) * 10; al(c, 0.95); put(c, rock(i % 3), 90 + i * 160, y, 0.32 + r(i) * 0.3, sin(t * 0.3 + i) * 0.4); } },
    gnd(c, t) { for (let i = 0; i < 9; i++) { const [x, y, d] = V.terron_float.P(i, t); al(c, 0.28); oval(c, x, Math.min(585, Math.max(360, y + 130)), 46 * d, 11 * d, '#1c0c22'); } },
    air(c, t) { c.strokeStyle = '#ffdca0'; c.lineWidth = 1.8; al(c, 0.7); c.beginPath(); for (let i = 0; i < 50; i++) { const y = 610 - fr(r(i) + t * 0.07 * (0.5 + r(i + 1))) * 640, x = r(i + 77) * 960; c.moveTo(x, y); c.lineTo(x, y + 9 + r(i) * 10); } c.stroke(); for (let i = 0; i < 9; i++) { const [x, y, d] = V.terron_float.P(i, t); al(c, 0.55 + 0.25 * sin(t * 1.6 + i)); c.drawImage(glow('#ffe08a', 60), x - 62 * d, y - 60 * d, 124 * d, 124 * d); al(c, 1); put(c, rock(i % 3), x, y, d, sin(t * 0.33 + i * 2) * 0.35); c.fillStyle = '#c79a6a'; c.beginPath(); for (let j = 0; j < 4; j++) { const q = fr(t * 0.5 + r(i * 4 + j)); dot(c, x + (r(i + j) - 0.5) * 60 * d, y + 50 * d + q * 40, 2.6 * (1 - q)); } c.fill(); } },
  };
  const fire = () => bake('metf', 420, 90, (c) => { // a burning stone flying to the left, its tail to the right
    const tail = (w, L, k) => { const g = c.createLinearGradient(40, 0, 40 + L, 0); g.addColorStop(0, k); g.addColorStop(1, k + '00'); c.fillStyle = g; c.beginPath(); c.moveTo(36, 45 - w); c.quadraticCurveTo(40 + L * 0.4, 45 - w * 0.8, 40 + L, 45); c.quadraticCurveTo(40 + L * 0.4, 45 + w * 0.8, 36, 45 + w); c.arc(38, 45, w, Math.PI / 2, -Math.PI / 2); c.fill(); };
    tail(30, 370, '#ff5a2a'); tail(22, 280, '#ff9a34'); tail(13, 190, '#ffe07a'); poly(c, [20, 40, 28, 27, 46, 26, 58, 38, 56, 54, 42, 64, 25, 58]); c.fillStyle = '#5a3040'; c.fill(); c.strokeStyle = '#ffe9a8'; c.lineWidth = 3; c.stroke(); c.strokeStyle = '#ff9a34'; c.beginPath(); c.moveTo(30, 36); c.lineTo(40, 45); c.lineTo(37, 56); c.moveTo(40, 45); c.lineTo(52, 42); c.stroke();
  });
  V.terron_meteor = {
    tint: [[0, 'rgba(60,8,50,0.44)'], [0.55, 'rgba(150,50,30,0.24)'], [1, 'rgba(50,14,40,0.34)']], bit: () => bake('metb', 60, 60, (c) => { c.drawImage(glow('#ff9a34', 30), 0, 0); poly(c, [14, 28, 24, 14, 42, 16, 49, 32, 40, 47, 21, 44]); c.fillStyle = '#5a3040'; c.fill(); c.strokeStyle = '#ffe07a'; c.lineWidth = 3; c.stroke(); c.beginPath(); c.moveTo(24, 24); c.lineTo(33, 32); c.lineTo(29, 42); c.moveTo(33, 32); c.lineTo(44, 29); c.stroke(); }),
    sky(c, t) { c.strokeStyle = '#ffe3b0'; c.lineWidth = 1.8; al(c, 0.9); c.beginPath(); for (let i = 0; i < 26; i++) { const T = t * 0.5 + r(i), q = fr(T), n = Math.floor(T), x = 1040 - r(n * 3 + i) * 1000 - q * 260, y = -20 + r(n + i * 5) * 160 + q * 150; const L = 46 * (1 - q); c.moveTo(x, y); c.lineTo(x + L, y - L * 0.58); } c.stroke();
      for (let i = 0; i < 5; i++) { const T = t * 0.3 + i / 5, q = fr(T), n = Math.floor(T), X = 80 + r(n * 7 + i * 13) * 780; if (q < 0.62) { const u = q / 0.62, y = 318 - (1 - u) * 420, x = X + (1 - u) * 640; al(c, 1); c.save(); c.translate(x, y); c.rotate(-0.58); c.scale(0.62, 0.62); c.drawImage(fire(), -38, -45); c.restore(); } else { const u = (q - 0.62) / 0.38; al(c, (1 - u) * 1.2); c.fillStyle = '#ffd07a'; c.beginPath(); c.ellipse(X, 322, 30 + u * 130, 24 + u * 70 * (1 - u * 0.4), 0, Math.PI, 0); c.fill(); al(c, 1 - u); c.fillStyle = '#fff4cf'; c.beginPath(); c.ellipse(X, 322, 18 + u * 60, 16 + u * 30, 0, Math.PI, 0); c.fill(); } } },
    gnd(c, t) { for (let i = 0; i < 5; i++) { const T = t * 0.3 + i / 5, q = fr(T), n = Math.floor(T), X = 80 + r(n * 7 + i * 13) * 780; if (q > 0.62) { const u = (q - 0.62) / 0.38; al(c, 0.6 * (1 - u)); c.drawImage(glow('#ff9a34', 60), X - 170, 320, 340, 110); } } },
    air(c, t) { for (let i = 0; i < 2; i++) { const T = t * 0.21 + i * 0.5, q = fr(T), n = Math.floor(T), x = 1240 - q * 1700 + r(n + i * 9) * 240, y = -160 + q * 940; if (y > 660) continue; al(c, 1); c.save(); c.translate(x, y); c.rotate(-0.505); c.scale(1.25, 1.25); c.drawImage(fire(), -38, -45); c.restore(); } const g = glow('#ff9a34', 12); for (let i = 0; i < 30; i++) { al(c, 0.4 + 0.5 * abs(sin(t * 3 + i))); blit(c, g, fr(r(i) - t * 0.02) * 960, fr(r(i + 40) + t * 0.05) * 620); } },
  };
  // ---------------- 穹风星
  const feather = (n) => bake('fea' + n, 70, 30, (c) => { const k = [['#ffffff', '#bfe9e0'], ['#a8ecdc', '#4fb8a4'], ['#ffe9a8', '#f2bd52']][n]; c.fillStyle = k[0]; c.beginPath(); c.moveTo(4, 17); c.quadraticCurveTo(26, -2, 64, 8); c.quadraticCurveTo(48, 27, 14, 20); c.fill(); c.fillStyle = k[1]; c.beginPath(); c.moveTo(14, 19); c.quadraticCurveTo(40, 18, 64, 8); c.quadraticCurveTo(48, 27, 14, 20); c.fill(); c.strokeStyle = '#2c5a66'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(1, 20); c.quadraticCurveTo(30, 15, 60, 9); c.stroke(); });
  V.aeris_feather = {
    tint: [[0, 'rgba(110,220,220,0.12)'], [1, 'rgba(90,190,190,0.12)']], bit: () => bake('feb', 64, 40, (c) => { c.drawImage(feather(2), 0, 5, 63, 27); }),
    sky(c, t) { c.strokeStyle = '#ffffff'; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const q = fr(t * 0.11 + i / 6), x = q * 1300 - 260, y = 60 + i * 40; al(c, 0.75 * sin(q * Math.PI)); c.lineWidth = 4; c.beginPath(); c.moveTo(x - 220, y + 10); c.bezierCurveTo(x - 80, y - 20, x, y + 30, x + 90, y); c.bezierCurveTo(x + 150, y - 24, x + 176, y - 62, x + 132, y - 62); c.bezierCurveTo(x + 104, y - 60, x + 108, y - 30, x + 134, y - 36); c.stroke(); } },
    air(c, t) { for (let i = 0; i < 44; i++) { const d = 0.4 + r(i + 8) * 0.85, x = fr(r(i) + t * 0.075 * (0.5 + d)) * 1140 - 90, y = r(i + 30) * 600 + sin(x * 0.008 + i + t * 0.6) * 58; al(c, 0.95); put(c, feather(i % 3), x, y, d, sin(x * 0.011 + i * 2 + t) * 0.7, cos(t * 1.1 + i) > 0 ? 1 : -1); } c.strokeStyle = '#eafffb'; c.lineWidth = 1.6; al(c, 0.6); c.beginPath(); for (let i = 0; i < 14; i++) { const x = fr(r(i + 55) + t * 0.42) * 1200 - 150, y = r(i + 66) * 600; c.moveTo(x, y); c.quadraticCurveTo(x + 60, y - 9, x + 128, y + 3); } c.stroke(); },
  };
  V.aeris_halo = {
    tint: [[0, 'rgba(255,240,190,0.10)'], [0.5, 'rgba(255,246,214,0.16)'], [1, 'rgba(255,226,160,0.12)']], bit: () => bake('halob', 60, 60, (c) => { c.drawImage(glow('#fff3b0', 30), 0, 0); c.strokeStyle = '#ffd05a'; c.lineWidth = 3.4; c.beginPath(); c.arc(30, 30, 19, 0, TAU); c.stroke(); disc(c, 30, 30, 9, '#fffbe6'); disc(c, 11, 30, 4.6, '#ffb36b'); disc(c, 49, 30, 4.6, '#8fd8ff'); }),
    front: 1, hero(c, t, h) {
      const m = bake('halo', 720, 480, (c) => { const X = 360, Y = 230; ['#ff9c7a', '#ffc766', '#fff2a6', '#b8f0c0', '#9fd8ff', '#c9b6ff'].forEach((k, i) => { c.strokeStyle = k; c.lineWidth = 3.6; c.globalAlpha = 0.95; c.beginPath(); c.arc(X, Y, 150 + i * 3.4, 0, TAU); c.stroke(); c.globalAlpha = 0.6; c.beginPath(); c.arc(X, Y, 214 + i * 3, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); c.globalAlpha = 0.8; c.beginPath(); c.ellipse(X, Y - 176 + i * 3, 96, 25, 0, 0.12, Math.PI - 0.12); c.stroke(); });
        c.globalAlpha = 0.5; c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.beginPath(); c.ellipse(X, Y, 340, 40, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; c.drawImage(glow('#fff6cf', 130), X - 130, Y - 130); disc(c, X, Y, 42, '#fffbe6');
        for (const s of [-1, 1]) { c.drawImage(glow('#ffe2a0', 60), X + s * 160 - 60, Y - 60); [['#9fd8ff', 24], ['#fff2a6', 13], ['#ff9c7a', 2]].forEach(([k, o]) => { c.fillStyle = k; c.beginPath(); c.ellipse(X + s * (150 + o), Y, 19 - o * 0.3, 27 - o * 0.4, 0, 0, TAU); c.fill(); }); disc(c, X + s * 156, Y, 11, '#fffdf0'); } });
      c.save(); c.translate(h[0], h[1]); c.scale(h[2], h[2]); al(c, 0.5); wheel(c, 8, t * 0.06, 0.045, 560, '#fff6d8'); al(c, 0.94 + 0.06 * sin(t * 1.3)); c.drawImage(m, -360, -230); al(c, 1); c.fillStyle = '#ffffff'; for (const s of [-1, 1]) { c.beginPath(); spark(c, s * 156, 0, 30 + 12 * sin(t * 2 + s), 0.09); c.fill(); } c.restore();
    },
    air(c, t) { const q = ['#ffffff', '#ffe08a', '#a8e6ff', '#ffc0b0']; for (let p = 0; p < 4; p++) { c.fillStyle = q[p]; al(c, 1); c.beginPath(); for (let i = 0; i < 17; i++) { const x = r(i + p * 40) * 960 + sin(t * 0.3 + i) * 20, y = fr(r(i + p * 40 + 20) + t * 0.018) * 600, w = Math.pow(abs(sin(t * 1.4 + i * 2.3 + p)), 6); if (w > 0.03) spark(c, x, y, 3 + w * 12); } c.fill(); } },
  };
  const whale = (c, t, s, big) => { // drawn around its middle, swimming to the right
    c.save(); c.scale(s, s); const w = (x) => sin(t * 0.9 - x * 0.008) * 10 * Math.max(0, (180 - x) / 300);
    const top = [], bot = []; for (let i = 0; i <= 20; i++) { const u = Math.pow(i / 20, 1.3), x = 290 - u * 520, h = u < 0.35 ? 74 * Math.pow(sin((u / 0.35) * Math.PI / 2), 0.5) : 74 * Math.pow(1 - (u - 0.35) / 0.68, 0.9), y = w(x); top.push([x, y - h * 0.86]); bot.push([x, y + h * (u < 0.55 ? 0.92 : 0.7)]); }
    const T = w(-230); c.save(); c.translate(-226, T); c.rotate(cos(t * 0.9 + 1.8) * 0.28); c.fillStyle = '#e8f7fb'; c.beginPath(); c.moveTo(14, 0); c.bezierCurveTo(-26, -10, -50, -52, -100, -56); c.bezierCurveTo(-92, -28, -76, -10, -62, 0); c.bezierCurveTo(-78, 12, -92, 28, -92, 54); c.bezierCurveTo(-50, 48, -24, 12, 14, 0); c.fill(); c.restore();
    c.fillStyle = '#d2edf5'; c.beginPath(); trace(c, top); for (let i = 20; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(bot[0][0], bot[0][1]); for (let i = 0; i <= 13; i++) c.lineTo(bot[i][0], mix(top[i][1], bot[i][1], 0.62 + i * 0.012)); for (let i = 13; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]); c.fill();
    c.strokeStyle = '#9fcddd'; c.lineWidth = 3; for (let j = 0; j < 5; j++) { c.beginPath(); for (let i = 1; i <= 11 - j; i++) { const y = mix(top[i][1], bot[i][1], 0.7 + j * 0.062); i === 1 ? c.moveTo(bot[i][0], y) : c.lineTo(bot[i][0], y); } c.stroke(); }
    c.fillStyle = '#a9d9e6'; c.save(); c.translate(130, 48 + w(130)); c.rotate(0.5 + sin(t * 0.8) * 0.3); c.beginPath(); c.moveTo(24, -6); c.bezierCurveTo(0, 40, -50, 92, -112, 100); c.bezierCurveTo(-88, 62, -58, 18, -26, -8); c.fill(); c.restore();
    c.fillStyle = '#16405a'; c.beginPath(); c.ellipse(208, 12 + w(208), 7, 8, 0, 0, TAU); c.fill(); disc(c, 210, 9 + w(208), 2.6, '#ffffff'); c.strokeStyle = '#7db4c8'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(286, 14 + w(280)); c.quadraticCurveTo(240, 36, 196, 28 + w(200)); c.stroke();
    if (big) { c.fillStyle = '#fff3b0'; c.beginPath(); for (let i = 0; i < 26; i++) { const u = 2 + Math.floor(r(i) * 14), k = 0.1 + r(i + 30) * 0.38; spark(c, top[u][0] + r(i + 3) * 20, mix(top[u][1], bot[u][1], k), 3 + 4 * abs(sin(t * 1.5 + i)), 0.24); } c.fill(); }
    c.restore();
  };
  V.aeris_whale = {
    tint: [[0, 'rgba(40,110,170,0.28)'], [0.55, 'rgba(150,220,235,0.16)'], [1, 'rgba(40,100,140,0.22)']], bit: () => bake('whlb', 70, 46, (c) => { c.drawImage(glow('#dffaff', 23), 12, 0); c.translate(37, 22); whale(c, 1, 0.11); }),
    pos: (t) => [fr(t * 0.0125 + 0.36) * 1700 - 370, 158 + sin(t * 0.35) * 16],
    front: 1, hero(c, t) {
      const [x, y] = V.aeris_whale.pos(t), puff = bake('puff', 260, 110, (c) => { for (let i = 0; i < 12; i++) oval(c, 40 + r(i) * 180, 62 + (r(i + 9) - 0.5) * 24, 34 + r(i + 5) * 14, 24 + r(i + 7) * 10, '#ffffff'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = vgrad(c, 110, [[0.4, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.9)']]); c.fillRect(0, 0, 260, 110); });
      for (let i = 0; i < 6; i++) { al(c, 0.75 - i * 0.1); c.drawImage(puff, x - 420 - i * 120, y - 30 + sin(t * 0.5 + i) * 12, 260, 110); }
      al(c, 1); c.save(); c.translate(x, y); c.rotate(cos(t * 0.35) * 0.045); whale(c, t, 1.04, 1); c.restore(); c.save(); c.translate(x - 330, y + 72 + sin(t * 0.6) * 10); whale(c, t * 1.5 + 2, 0.3); c.restore(); c.save(); c.translate(x - 430, y + 14 + sin(t * 0.7 + 1) * 10); whale(c, t * 1.6 + 4, 0.22); c.restore();
      for (let i = 0; i < 7; i++) { al(c, 0.92); c.drawImage(puff, fr(i / 7 - t * 0.006) * 1240 - 260, 238 + (i % 2) * 22, 280, 118); }
    },
    gnd(c, t) { const p = V.aeris_whale.pos(t); al(c, 0.24); oval(c, p[0], 440, 290, 42, '#0c3350'); al(c, 0.2); oval(c, p[0] - 330, 470, 90, 15, '#0c3350'); },
    air(c, t) { c.strokeStyle = '#ffffff'; c.lineWidth = 2; al(c, 0.85); c.beginPath(); for (let i = 0; i < 36; i++) { const x = fr(r(i) - t * 0.03 * (1 + r(i + 1))) * 1000 - 20, y = r(i + 44) * 600 + sin(t + i) * 10, R = 2 + r(i + 5) * 6; c.moveTo(x + R, y); c.arc(x, y, R, 0, 4.4); } c.stroke(); c.fillStyle = '#ffffff'; al(c, 0.9); c.beginPath(); for (let i = 0; i < 24; i++) spark(c, r(i + 60) * 960, fr(r(i + 80) - t * 0.02) * 600, 7 * abs(sin(t + i * 2))); c.fill(); },
  };
  // ---------------- 星渊
  V.nebula_river = {
    tint: [[0, 'rgba(30,10,80,0.16)'], [1, 'rgba(20,10,70,0.2)']], bit: () => bake('starb', 60, 60, (c) => { c.drawImage(glow('#d9b8ff', 30), 0, 0); c.fillStyle = '#fff3b0'; c.beginPath(); spark(c, 30, 30, 23, 0.26); c.fill(); }),
    y: (x, t, o) => 190 + sin(x * 0.0065 + t * 0.35) * 74 + sin(x * 0.0021 - t * 0.2) * 46 + o,
    air(c, t) { const f = V.nebula_river.y, L = [['#5a3cc8', 78, 0.34], ['#9a6cf0', 50, 0.4], ['#6fd0ff', 27, 0.4], ['#ffffff', 8, 0.6]]; L.forEach(([k, w, a], n) => { c.fillStyle = k; al(c, a); c.beginPath(); for (let x = -10; x <= 970; x += 28) { const y = f(x, t, sin(x * 0.012 + t + n) * 10 - w * (0.7 + 0.3 * sin(x * 0.008 - t * 0.6 + n))); x < 0 ? c.moveTo(x, y) : c.lineTo(x, y); } for (let x = 970; x >= -10; x -= 28) c.lineTo(x, f(x, t, sin(x * 0.012 + t + n) * 10 + w * (0.7 + 0.3 * sin(x * 0.01 + t * 0.5 + n)))); c.fill(); });
      const q = ['#ffffff', '#ffe9a8', '#a8ecff', '#ffc4f0']; for (let p = 0; p < 4; p++) { c.fillStyle = q[p]; al(c, 1); c.beginPath(); for (let i = 0; i < 40; i++) { const k = i + p * 40, x = fr(r(k) + t * (0.035 + r(k + 7) * 0.05)) * 1000 - 20, o = (r(k + 90) + r(k + 91) - 1) * 118, y = f(x, t, o), w = abs(sin(t * 2.2 + k * 1.7)); spark(c, x, y, 2 + (1 - abs(o) / 130) * 7 * w + r(k) * 2, 0.24); } c.fill(); }
      c.fillStyle = '#e3d4ff'; al(c, 0.9); c.beginPath(); for (let i = 0; i < 26; i++) { const x = r(i + 300) * 960, q2 = fr(r(i + 310) + t * 0.09), y = f(x, t, 60) + q2 * 330; spark(c, x + sin(t + i) * 9, y, 6 * (1 - q2), 0.2); } c.fill(); },
  };
  const FIG = [ // our own star figures: points and the lines between them
    { p: [0, 0, 38, -26, 84, -24, 118, 6, 150, -34, 176, -30, 190, -66, 158, -84, 214, -74, 30, 62, 92, 66, -34, -18], l: [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 6, 8, 0, 9, 3, 10, 0, 11, 3, 0] },
    { p: [0, 0, 52, -36, 116, -30, 158, 2, 112, 34, 48, 34, -40, -28, -46, 30, 92, 0, 86, -66], l: [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 0, 0, 6, 0, 7, 6, 7, 1, 9, 9, 2, 3, 8] },
    { p: [0, 0, 46, -20, 80, 4, 44, 26, -58, -62, -120, -50, 116, -70, 178, -66, 104, 22, -30, 38], l: [0, 1, 1, 2, 2, 3, 3, 0, 0, 4, 4, 5, 1, 6, 6, 7, 2, 8, 0, 9] },
  ];
  V.nebula_line = {
    tint: [[0, 'rgba(8,10,60,0.34)'], [1, 'rgba(10,8,50,0.24)']], bit: () => bake('lineb', 60, 60, (c) => { c.drawImage(glow('#9fd8ff', 30), 0, 0); c.strokeStyle = '#d8f0ff'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(12, 42); c.lineTo(26, 18); c.lineTo(38, 36); c.lineTo(50, 14); c.stroke(); [[12, 42], [26, 18], [38, 36], [50, 14]].forEach(([x, y]) => disc(c, x, y, 5, '#fff3b0')); }),
    air(c, t) {
      const at = [[150, 170, 1.05], [440, 130, 1.1], [745, 180, 1.05]]; c.lineCap = 'round';
      at.forEach(([X, Y, s], n) => { const f = FIG[n], T = fr(t * 0.055 + n * 0.31), m = f.l.length / 2, on = cl(T / 0.45) * m, a = T > 0.88 ? (1 - T) / 0.12 : 1, x = (i) => X + (f.p[i * 2] - 60) * s, y = (i) => Y + f.p[i * 2 + 1] * s + sin(t * 0.8 + n) * 5;
        for (let w = 0; w < 2; w++) { c.strokeStyle = w ? '#eaf6ff' : '#6fb6ff'; c.lineWidth = w ? 2.2 : 7; al(c, a * (w ? 1 : 0.4)); c.beginPath(); for (let j = 0; j < m && j < on; j++) { const p = f.l[j * 2], q = f.l[j * 2 + 1], k = cl(on - j); c.moveTo(x(p), y(p)); c.lineTo(mix(x(p), x(q), k), mix(y(p), y(q), k)); } c.stroke(); }
        if (T > 0.45) { const k = cl((T - 0.45) * 6); al(c, a * 0.24 * k); c.fillStyle = '#9fd8ff'; c.beginPath(); for (let j = 0; j < m; j++) { const p = f.l[j * 2]; j ? c.lineTo(x(p), y(p)) : c.moveTo(x(p), y(p)); } c.fill(); }
        const g = glow('#bfe0ff', 20); for (let i = 0; i < f.p.length / 2; i++) { al(c, 0.9); blit(c, g, x(i), y(i)); } al(c, 1); c.fillStyle = '#fff8d8'; c.beginPath(); for (let i = 0; i < f.p.length / 2; i++) spark(c, x(i), y(i), 9 + 4 * sin(t * 2.4 + i * 2), 0.24); c.fill(); });
      c.fillStyle = '#cfe6ff'; al(c, 0.9); c.beginPath(); for (let i = 0; i < 44; i++) spark(c, r(i + 5) * 960, 300 + r(i + 95) * 300 + sin(t * 0.5 + i) * 8, 6 * Math.pow(abs(sin(t + i * 1.9)), 4), 0.2); c.fill();
    },
  };
  V.nebula_eye = {
    tint: [[0, 'rgba(6,2,30,0.5)'], [0.5, 'rgba(20,6,60,0.28)'], [1, 'rgba(6,4,36,0.44)']], bit: () => bake('eyeb', 64, 64, (c) => { c.drawImage(glow('#ffb35a', 32), 0, 0); c.lineWidth = 6; c.strokeStyle = '#ffb35a'; c.beginPath(); c.ellipse(32, 32, 26, 9, -0.25, 0, TAU); c.stroke(); disc(c, 32, 32, 12, '#0a0418'); c.strokeStyle = '#fff3cf'; c.lineWidth = 2.4; c.beginPath(); c.arc(32, 32, 13, 0, TAU); c.stroke(); }),
    sky(c, t, h) {
      c.save(); c.translate(h[0], h[1]); c.scale(h[2], h[2]); al(c, 0.75); blit(c, glow('#7a3cff', 300), 0, 0);
      const m = bake('accr', 620, 620, (c) => { c.translate(310, 310); for (let i = 0; i < 230; i++) { const R = 92 + Math.pow(r(i), 1.25) * 205, u = (R - 92) / 205, a = r(i + 300) * TAU; c.strokeStyle = u < 0.16 ? '#fffbe8' : u < 0.36 ? '#ffe08a' : u < 0.6 ? '#ff9a4a' : u < 0.8 ? '#d8508a' : '#7a4cf0'; c.globalAlpha = 0.85 - u * 0.4; c.lineWidth = 2 + r(i + 9) * 6; c.beginPath(); c.arc(0, 0, R, a, a + 0.7 + r(i + 77) * 1.7); c.stroke(); } });
      const disk = (half) => { c.save(); c.beginPath(); c.rect(-340, half ? 0 : -340, 680, 340); c.clip(); c.scale(1, 0.27); c.rotate(-t * 0.55); al(c, 1); c.drawImage(m, -310, -310); c.restore(); };
      c.rotate(-0.16 + sin(t * 0.2) * 0.04); disk(0);
      for (let i = 0; i < 3; i++) { c.strokeStyle = ['#ff9a4a', '#ffe08a', '#fffbe8'][i]; c.lineWidth = [22, 12, 4][i]; al(c, [0.55, 0.8, 1][i]); c.beginPath(); c.arc(0, 0, 84 - i * 5, Math.PI * 0.98, Math.PI * 2.02); c.stroke(); al(c, 0.4); c.lineWidth *= 0.5; c.beginPath(); c.arc(0, 0, 80 - i * 4, 0, Math.PI); c.stroke(); }
      al(c, 1); disc(c, 0, 0, 68, '#05020f'); c.strokeStyle = '#fff6da'; c.lineWidth = 2.6; c.beginPath(); c.arc(0, 0, 70, 0, TAU); c.stroke(); disk(1);
      c.fillStyle = '#ffffff'; al(c, 1); c.beginPath(); for (let i = 0; i < 40; i++) { const q = fr(r(i) + t * 0.05), R = 420 * (1 - q) + 70, a = r(i + 50) * TAU + q * q * 9; spark(c, cos(a) * R, sin(a) * R * 0.55, 7 * (1 - q) + 2, 0.22); } c.fill(); c.restore();
    },
    gnd(c, t, h) { al(c, 0.4); c.drawImage(glow('#ff9a4a', 60), h[0] - 300, 330, 600, 130); },
    air(c, t, h) { c.strokeStyle = '#e8d6ff'; c.lineWidth = 2; al(c, 0.85); c.beginPath(); for (let i = 0; i < 46; i++) { const q = fr(r(i + 60) + t * 0.07), a = r(i + 90) * TAU + q, R = (1 - q * q) * 640 + 60, x = h[0] + cos(a) * R, y = h[1] + sin(a) * R * 0.75; c.moveTo(x, y); c.lineTo(x - cos(a) * (6 + q * 22), y - sin(a) * (6 + q * 22) * 0.75); } c.stroke(); },
  };
  // ---------------- 腐沼星
  const wisp = (c, x, y, s, t) => { al(c, 0.85); c.drawImage(glow('#8dff7a', 60), x - s * 2.6, y - s * 2.9, s * 5.2, s * 5.2); const f = (k, col) => { c.fillStyle = col; c.beginPath(); const w = s * k, tip = sin(t * 5) * s * 0.35; c.moveTo(x - w, y); c.bezierCurveTo(x - w * 1.1, y - w * 1.3, x - w * 0.2 + tip, y - w * 1.5, x + tip, y - w * 2.6); c.bezierCurveTo(x + w * 0.5 + tip * 0.4, y - w * 1.6, x + w * 1.2, y - w, x + w, y); c.arc(x, y, w, 0, Math.PI); c.fill(); }; al(c, 1); f(1, '#3fcf5a'); f(0.7, '#a8ff7a'); f(0.4, '#fbffd8'); c.fillStyle = '#1c4a30'; c.beginPath(); c.ellipse(x - s * 0.32, y - s * 0.05, s * 0.11, s * 0.17, 0, 0, TAU); c.ellipse(x + s * 0.32, y - s * 0.05, s * 0.11, s * 0.17, 0, 0, TAU); c.fill(); };
  V.mire_wisp = {
    tint: [[0, 'rgba(20,16,60,0.5)'], [0.6, 'rgba(20,50,56,0.40)'], [1, 'rgba(14,20,44,0.44)']], bit: () => bake('wspb', 60, 70, (c) => { const k = K; K = 1; wisp(c, 30, 46, 14, 1); K = k; }),
    pos: (i, t) => [80 + ((i * 197) % 830) + sin(t * 0.37 + i * 1.7) * 60, 215 + ((i * 89) % 330) + sin(t * 0.8 + i * 2.3) * 24, 9 + r(i + 4) * 15],
    gnd(c, t) { const g = glow('#8dff7a', 60); for (let i = 0; i < 13; i++) { const [x, y, s] = V.mire_wisp.pos(i, t); al(c, 0.4); c.drawImage(g, x - s * 5, Math.max(345, y + s * 2), s * 10, s * 2.6); } },
    air(c, t) { for (let i = 0; i < 3; i++) { const x = -fr(t * 0.008 * (i + 1) + i * 0.3) * 1200; al(c, 0.5); const m = fogbank(5 + i, '#7f5bb4', '#c79aea'); const X = Math.round(x); c.drawImage(m, X, 262 + i * 112); if (X < -240) c.drawImage(m, X + 1200, 262 + i * 112); } for (let i = 0; i < 13; i++) { const p = V.mire_wisp.pos(i, t); wisp(c, p[0], p[1], p[2], t + i); c.fillStyle = '#d8ff9a'; c.beginPath(); for (let j = 0; j < 4; j++) { const q = fr(t * 0.5 + j / 4 + i * 0.13); dot(c, p[0] + sin(q * 6 + i) * 8, p[1] - p[2] * 2 - q * 46, 2.6 * (1 - q)); } c.fill(); } },
  };
  const bubble = (n) => bake('bub' + n, 120, 120, (c) => { c.fillStyle = 'rgba(214,240,255,0.16)'; c.beginPath(); c.arc(60, 60, 54, 0, TAU); c.fill(); [['#ff9ad8', 0.2, 2.1], ['#ffe07a', 1.8, 1.4], ['#7af0d0', 2.9, 1.6], ['#8ab4ff', 4.2, 2]].forEach(([k, a, L], i) => { c.strokeStyle = k; c.lineWidth = 7; c.globalAlpha = 0.72; c.beginPath(); c.arc(60, 60, 50 - (i % 2) * 5, a + n, a + n + L); c.stroke(); }); c.globalAlpha = 1; c.strokeStyle = '#f4ffff'; c.lineWidth = 2.4; c.beginPath(); c.arc(60, 60, 55, 0, TAU); c.stroke(); c.lineWidth = 7; c.globalAlpha = 0.95; c.beginPath(); c.arc(60, 60, 39, 3.6, 4.4); c.stroke(); c.beginPath(); c.arc(60, 60, 39, 4.62, 4.72); c.stroke(); });
  V.mire_bubble = {
    tint: [[0, 'rgba(200,120,210,0.16)'], [1, 'rgba(60,150,140,0.20)']], bit: () => bake('bubb', 56, 56, (c) => { c.drawImage(bubble(0), 2, 2, 52, 52); }),
    air(c, t) { for (let i = 0; i < 30; i++) { const v = 0.05 + r(i + 3) * 0.05, T = r(i) + t * v, q = fr(T), n = Math.floor(T), R = 0.14 + Math.pow(r(i + 9), 2) * 0.86, top = 0.12 + r(i + n) * 0.5, x = r(i * 3 + n) * 960 + sin(t * 0.8 + i) * 22, y = 640 - q * 700, s = R * cl(q * 7) * (1 + 0.04 * sin(t * 4 + i)); if (y > top * 600) { al(c, 1); put(c, bubble(i % 3), x, y, s, 0, 1 + 0.06 * sin(t * 3 + i)); } else { const u = (top * 600 - y) / 46; if (u < 1) { const Y = top * 600; c.strokeStyle = '#ffffff'; c.lineWidth = 3 * (1 - u); al(c, 1 - u); c.beginPath(); c.arc(x, Y, 55 * R * (1 + u * 0.5), 0, TAU); c.stroke(); c.fillStyle = '#ffd8f4'; c.beginPath(); for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU; dot(c, x + cos(a) * 60 * R * (1 + u), Y + sin(a) * 60 * R * (1 + u) + u * u * 26, 4 * R + 1); } c.fill(); } } } },
  };
  V.mire_cap = {
    tint: [[0, 'rgba(30,6,66,0.5)'], [0.55, 'rgba(80,20,96,0.28)'], [1, 'rgba(20,20,60,0.36)']], bit: () => bake('capb', 64, 64, (c) => { c.drawImage(glow('#ff8ae0', 32), 0, 0); c.fillStyle = '#ffe9f8'; c.fillRect(27, 32, 10, 24); c.fillStyle = '#e05ac0'; c.beginPath(); c.moveTo(8, 36); c.bezierCurveTo(10, 4, 54, 4, 56, 36); c.fill(); oval(c, 32, 36, 24, 5.5, '#ffc9ef'); disc(c, 24, 22, 4, '#fff'); disc(c, 40, 19, 3, '#fff'); }),
    sky(c) { al(c, 0.55); c.fillStyle = '#2a0f55'; c.fillRect(0, 0, 960, 330); }, front: 1, hero(c, t, h) {
      const cap = (n, col, lit, gill) => bake('cap' + n, 700, 400, (c) => { c.translate(350, 150); const g = c.createLinearGradient(0, 40, 0, 250); g.addColorStop(0, lit); g.addColorStop(1, lit + '00'); c.fillStyle = g; c.beginPath(); c.moveTo(-26, 40); c.quadraticCurveTo(-16, 150, -44, 250); c.lineTo(44, 250); c.quadraticCurveTo(16, 150, 26, 40); c.fill();
        c.fillStyle = col; c.beginPath(); c.moveTo(-300, 40); c.bezierCurveTo(-290, -170, 290, -170, 300, 40); c.bezierCurveTo(200, 84, -200, 84, -300, 40); c.fill(); c.fillStyle = 'rgba(255,255,255,0.16)'; c.beginPath(); c.moveTo(-270, 6); c.bezierCurveTo(-200, -150, 120, -150, 190, -72); c.bezierCurveTo(60, -120, -190, -90, -270, 6); c.fill();
        for (let i = 0; i < 15; i++) { const a = -1.25 + (i / 14) * 2.5, q = 0.5 + r(i + n) * 0.42; c.save(); c.translate(sin(a) * 262 * q, 20 - cos(a) * 118 * q); oval(c, 0, 0, 13 + r(i) * 12, 7 + r(i + 1) * 6, lit); c.restore(); }
        oval(c, 0, 42, 298, 40, gill); c.strokeStyle = lit; c.lineWidth = 2.6; c.beginPath(); for (let i = 0; i < 54; i++) { const a = (i / 54) * TAU; c.moveTo(cos(a) * 30, 40 + sin(a) * 5); c.lineTo(cos(a) * 292, 42 + sin(a) * 38); } c.stroke(); c.lineWidth = 5; c.beginPath(); c.ellipse(0, 42, 298, 40, 0, 0, TAU); c.stroke(); });
      const G3 = [[h[0] - 320, h[1] + 78, 0.44, cap(1, '#3a55b8', '#9fe8ff', '#1c2c70'), '#9fe8ff', 0.2], [h[0] + 315, h[1] + 60, 0.5, cap(2, '#5a3cb8', '#d8b0ff', '#2a1a70'), '#d8b0ff', 0.1], [h[0], h[1], 1, cap(0, '#b8388f', '#ffb8ec', '#5a1a58'), '#ff8ae0', 0]];
      G3.forEach(([x, y, s, m, g, d], i) => { const k = cl(K * 1.5 - d), z = s * h[2] * (0.72 + 0.28 * k) * (1 + 0.012 * sin(t * 1.1 + i)); al(c, 0.7); c.drawImage(glow(g, 60), x - 380 * z, y - 230 * z, 760 * z, 560 * z); c.globalAlpha = k; put(c, m, x, y + (1 - k) * 180 + 50 * z, z); c.fillStyle = '#fff0fb'; al(c, 1); c.beginPath(); for (let j = 0; j < 22; j++) { const q = fr(r(j + i * 30) + t * 0.1), xx = x + (r(j + i * 30 + 9) - 0.5) * 540 * z; dot(c, xx + sin(t + j) * 8, y + 44 * z + q * 270, 2.8 * (1 - q * 0.6)); } c.fill(); });
    },
    gnd(c, t) { c.strokeStyle = '#ffb8ec'; c.lineWidth = 3; for (let i = 0; i < 3; i++) { const q = fr(t * 0.22 + i / 3); al(c, 0.7 * (1 - q)); c.beginPath(); c.ellipse(480, 450, 60 + q * 460, 16 + q * 125, 0, 0, TAU); c.stroke(); } },
    air(c, t) { const g = glow('#ffb8ec', 12); for (let i = 0; i < 44; i++) { al(c, 0.55 + 0.45 * sin(t * 2 + i)); blit(c, g, r(i) * 960 + sin(t * 0.6 + i) * 26, fr(r(i + 60) + t * 0.035) * 620); } },
  };
  // ---------------- 锈环站
  V.ferra_spark = {
    tint: [[0, 'rgba(20,14,30,0.36)'], [1, 'rgba(70,34,10,0.20)']], bit: () => bake('weld', 60, 60, (c) => { c.drawImage(glow('#ffb347', 30), 0, 0); c.strokeStyle = '#fff0b8'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; c.moveTo(30 + cos(a) * 7, 30 + sin(a) * 7); c.lineTo(30 + cos(a) * (15 + (i % 2) * 9), 30 + sin(a) * (15 + (i % 2) * 9)); } c.stroke(); disc(c, 30, 30, 6, '#ffffff'); }),
    X: [140, 395, 640, 850],
    gnd(c, t) { V.ferra_spark.X.forEach((x, i) => { al(c, 0.34 + 0.12 * sin(t * 17 + i * 2)); c.drawImage(glow('#ffb347', 60), x - 170, 400 + (i % 2) * 60, 340, 100); }); },
    air(c, t) { c.lineCap = 'round'; V.ferra_spark.X.forEach((X, e) => { const x = X + sin(t * 0.4 + e * 2) * 46, y = 44 + (e % 2) * 22, fy = 440 + (e % 2) * 60; al(c, 0.9 + 0.1 * sin(t * 40 + e)); c.drawImage(glow('#ffe9a8', 60), x - 90, y - 90, 180, 180); for (let p = 0; p < 2; p++) { c.strokeStyle = p ? '#fff6cf' : '#ff9a34'; c.lineWidth = p ? 1.8 : 3.2; al(c, p ? 1 : 0.8); c.beginPath(); for (let i = 0; i < 34; i++) { const T = r(i + e * 50) + t * (0.55 + r(i + 8) * 0.25), q = fr(T) * 1.25, n = Math.floor(T), vx = (r(i * 3 + n + e) - 0.5) * 300, vy = -60 + r(i + n * 7) * 130; const P = (u) => { let X2 = x + vx * u, Y = y + vy * u + 460 * u * u; const lim = fy + r(i) * 70; if (Y > lim) { const hit = (-vy + Math.sqrt(vy * vy + 1840 * (lim - y))) / 920, v = u - hit; Y = lim - 150 * v + 460 * v * v; if (Y > lim) Y = lim; } return [X2, Y]; }; const a = P(q), b = P(Math.max(0, q - 0.045)); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } c.stroke(); } al(c, 1); disc(c, x, y, 7 + 2 * sin(t * 50 + e), '#ffffff'); }); },
  };
  const part = (n) => bake('part' + n, 60, 60, (c) => { c.translate(30, 30); c.strokeStyle = '#1b2436'; c.lineWidth = 3; if (n < 2) { const N = n ? 8 : 10, R = n ? 20 : 24; c.fillStyle = n ? '#d99a4a' : '#9db4c8'; c.beginPath(); for (let i = 0; i < N * 4; i++) { const a = (i / (N * 4)) * TAU, q = i % 4 < 2 ? R : R - 6; c.lineTo(cos(a) * q, sin(a) * q); } c.closePath(); c.fill(); c.stroke(); disc(c, 0, 0, 7, '#26344c'); } else if (n === 2) { c.fillStyle = '#b8c8d8'; c.fillRect(-7, -14, 14, 34); c.strokeRect(-7, -14, 14, 34); c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(-7, i * 6 - 4); c.lineTo(7, i * 6 - 1); } c.stroke(); c.fillStyle = '#8fa3b5'; c.fillRect(-15, -24, 30, 11); c.strokeRect(-15, -24, 30, 11); } else { c.fillStyle = '#e8c06a'; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(cos((i / 6) * TAU) * 20, sin((i / 6) * TAU) * 20); c.closePath(); c.fill(); c.stroke(); disc(c, 0, 0, 9, '#26344c'); } });
  V.ferra_mag = {
    tint: [[0, 'rgba(10,20,70,0.34)'], [1, 'rgba(16,16,60,0.28)']], bit: () => bake('magb', 64, 64, (c) => { c.drawImage(glow('#7ab8ff', 32), 0, 0); c.lineWidth = 11; c.strokeStyle = '#e0524a'; c.beginPath(); c.arc(32, 32, 16, Math.PI * 1.0, Math.PI * 2); c.stroke(); c.lineCap = 'butt'; c.beginPath(); c.moveTo(16, 30); c.lineTo(16, 42); c.moveTo(48, 30); c.lineTo(48, 42); c.stroke(); c.strokeStyle = '#f0f6ff'; c.beginPath(); c.moveTo(16, 42); c.lineTo(16, 52); c.moveTo(48, 42); c.lineTo(48, 52); c.stroke(); }),
    F(i, u) { const s = i % 2 ? 1 : -1, H = 60 + Math.floor(i / 2) * 62; return [240 + u * 480 - sin(u * TAU) * H * 0.42, 262 + s * sin(u * Math.PI) * H * 0.92]; },
    air(c, t) {
      const F = V.ferra_mag.F, m = bake('field', 960, 600, (c) => { for (let w = 0; w < 2; w++) { c.strokeStyle = w ? '#d4ecff' : 'rgba(90,150,255,0.35)'; c.lineWidth = w ? 1.8 : 8; c.beginPath(); for (let i = 0; i < 10; i++) for (let j = 0; j <= 28; j++) { const p = F(i, j / 28); j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke(); } });
      al(c, 0.6 + 0.2 * sin(t * 2)); c.drawImage(m, 0, 0); c.fillStyle = '#ffffff'; al(c, 1); c.beginPath(); for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) { const p = F(i, fr(t * 0.22 + j / 3 + i * 0.07)); dot(c, p[0], p[1], 3); } c.fill();
      for (const [x, k] of [[240, '#ff6a5a'], [720, '#6aa8ff']]) { al(c, 0.9); blit(c, glow(k, 90), x, 262); al(c, 1); c.strokeStyle = k; c.lineWidth = 5; c.beginPath(); for (let i = 0; i < 3; i++) { const R = 12 + fr(t * 0.6 + i / 3) * 30; c.moveTo(x + R, 262); c.arc(x, 262, R, 0, TAU); } c.stroke(); disc(c, x, 262, 9, '#ffffff'); }
      for (let i = 0; i < 26; i++) { const n = i % 10, u = fr(r(i) + t * (0.035 + r(i + 5) * 0.03)), p = F(n, u), q = F(n, Math.min(1, u + 0.02)), s = (0.42 + r(i + 40) * 0.6) * cl(u * 9) * cl((1 - u) * 9); al(c, 1); put(c, part(i % 4), p[0], p[1], s, Math.atan2(q[1] - p[1], q[0] - p[0]) + (i % 4 < 2 ? t * 1.6 : Math.PI / 2)); }
    },
  };
  const hull = () => bake('hull', 860, 330, (c) => { // the ship that never came back, as the old beacon remembers it
    const up = [[20, 190], [70, 150], [180, 138], [230, 104], [330, 100], [352, 62], [420, 56], [440, 98], [600, 112], [700, 140], [830, 176]], dn = [[830, 184], [720, 214], [560, 236], [520, 282], [430, 288], [400, 240], [220, 232], [80, 214]];
    c.fillStyle = 'rgba(60,220,230,0.20)'; c.beginPath(); trace(c, up); dn.forEach((p) => c.lineTo(p[0], p[1])); c.closePath(); c.fill(); for (let w = 0; w < 2; w++) { c.strokeStyle = w ? '#c8fffb' : 'rgba(60,220,230,0.45)'; c.lineWidth = w ? 2.4 : 9; c.stroke(); }
    c.strokeStyle = '#5fe8ea'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 17; i++) { const x = 60 + i * 46; c.moveTo(x, 146 - 34 * sin((i / 17) * Math.PI)); c.quadraticCurveTo(x + 15, 184, x, 218 + 16 * sin((i / 17) * Math.PI)); } for (const y of [160, 180, 200]) { c.moveTo(48, y + 6); c.quadraticCurveTo(430, y - 12, 812, y); } c.stroke();
    c.fillStyle = '#fff3b0'; for (let i = 0; i < 15; i++) c.fillRect(200 + i * 34, 168 + (i % 2) * 3, 13, 7); c.strokeStyle = '#c8fffb'; c.lineWidth = 2; for (const x of [386, 470]) { c.beginPath(); c.moveTo(x, 58); c.lineTo(x, 18); c.moveTo(x - 12, 26); c.lineTo(x + 12, 26); c.stroke(); } c.beginPath(); c.ellipse(30, 182, 13, 28, 0, 0, TAU); c.ellipse(52, 182, 13, 30, 0, 0, TAU); c.stroke();
  });
  V.ferra_ghost = {
    deep: 1, tint: [[0, 'rgba(0,24,46,0.56)'], [0.5, 'rgba(0,50,66,0.36)'], [1, 'rgba(0,24,40,0.46)']], bit: () => bake('ghb', 64, 64, (c) => { c.drawImage(glow('#5fe8ea', 32), 0, 0); c.strokeStyle = '#c8fffb'; c.lineWidth = 3; c.beginPath(); c.moveTo(10, 36); c.lineTo(24, 24); c.lineTo(40, 24); c.lineTo(55, 35); c.lineTo(38, 43); c.lineTo(20, 43); c.closePath(); c.stroke(); disc(c, 28, 33, 2.6, '#fff3b0'); disc(c, 38, 33, 2.6, '#fff3b0'); }),
    gnd(c, t) { for (let i = 0; i < 20; i++) { const n = i % 10, s = i < 10 ? -1 : 1, on = fr(n / 10 - t * 0.9) < 0.3; const u = n / 9, x = 480 + s * (90 + u * 380), y = 340 + u * 230; al(c, on ? 1 : 0.3); c.fillStyle = on ? '#fff3b0' : '#3fb8c0'; c.beginPath(); c.ellipse(x, y, 9 + u * 7, 3.4 + u * 3, 0, 0, TAU); c.fill(); if (on) { al(c, 0.7); c.drawImage(glow('#ffe07a', 60), x - 40, y - 18, 80, 36); } } },
    air(c, t) {
      const m = hull(), x = 50 + sin(t * 0.16) * 40, y = 22 + sin(t * 0.5) * 8, g = Math.floor(t * 9), cut = (n) => (r(g + n) > 0.86 ? (r(g + n + 5) - 0.5) * 60 : 0);
      al(c, 0.5); c.fillStyle = '#5fe8ea'; const a = sin(t * 0.7) * 0.5; c.beginPath(); c.moveTo(480, 640); c.lineTo(480 + sin(a - 0.2) * 760, 640 - 640); c.lineTo(480 + sin(a + 0.2) * 760, 0); c.save(); c.clip(); al(c, 0.16); c.fillRect(0, 0, 960, 640); c.restore();
      for (let i = 0; i < 11; i++) { al(c, 0.72 + 0.28 * sin(t * 13 + i * 3)); c.drawImage(m, 0, i * 30, 860, 30, x + cut(i), y + i * 30, 860, 30); }
      const s = 330 * fr(t * 0.24); al(c, 0.9); c.fillStyle = '#ffffff'; c.fillRect(x - 10, y + s, 880, 2.4); al(c, 0.25); c.fillStyle = '#9ffcff'; c.fillRect(x - 10, y + s - 26, 880, 26);
      c.fillStyle = '#06262e'; al(c, 0.25); for (let q = 0; q < 330; q += 6) c.fillRect(x, y + q, 860, 1.6);
      c.strokeStyle = '#7ff4f0'; c.lineWidth = 2.6; for (let i = 0; i < 3; i++) { const q = fr(t * 0.3 + i / 3); al(c, 1 - q); c.beginPath(); c.arc(x + 386, y + 20, 10 + q * 150, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } c.fillStyle = '#9ffcff'; al(c, 0.9); c.beginPath(); for (let i = 0; i < 40; i++) c.rect(r(i) * 960, fr(r(i + 50) - t * 0.05) * 600, 3, 3 + r(i) * 6); c.fill();
    },
  };
  // ---------------- 凛霜星
  V.glacia_dust = {
    tint: [[0, 'rgba(60,110,190,0.22)'], [1, 'rgba(90,150,220,0.16)']], bit: () => bake('gem', 60, 60, (c) => { c.drawImage(glow('#c8f4ff', 30), 0, 0); poly(c, [30, 8, 46, 24, 30, 54, 14, 24]); c.fillStyle = '#8fdcff'; c.fill(); poly(c, [30, 8, 38, 24, 30, 54, 22, 24]); c.fillStyle = '#e8fbff'; c.fill(); poly(c, [30, 8, 46, 24, 30, 54, 14, 24]); c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke(); }),
    sky(c, t) { const m = bake('pillar', 70, 330, (c) => { const g = c.createLinearGradient(0, 0, 70, 0); g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(0.5, 'rgba(255,246,220,0.95)'); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.fillRect(0, 0, 70, 330); c.globalCompositeOperation = 'destination-in'; c.fillStyle = vgrad(c, 330, [[0, 'rgba(0,0,0,0)'], [0.5, 'rgba(0,0,0,0.8)'], [1, 'rgba(0,0,0,1)']]); c.fillRect(0, 0, 70, 330); }); for (let i = 0; i < 8; i++) { al(c, 0.6 + 0.35 * sin(t * 0.7 + i * 1.9)); const w = 34 + r(i) * 60; c.drawImage(m, 40 + i * 122 + r(i + 5) * 50 - w / 2, 10, w, 325); } },
    air(c, t) { const q = ['#ffffff', '#bdf0ff', '#ffe6f4', '#fff2b8']; for (let p = 0; p < 4; p++) { c.fillStyle = q[p]; al(c, 1); c.beginPath(); for (let i = 0; i < 32; i++) { const k = i + p * 50, x = fr(r(k) + sin(t * 0.2 + k) * 0.01) * 960, y = fr(r(k + 25) + t * 0.022 * (0.5 + r(k + 3))) * 620 - 10, w = Math.pow(abs(sin(t * 1.5 + k * 2.7)), 5); spark(c, x, y, 3 + w * (8 + r(k + 9) * 13), 0.15); } c.fill(); } for (let i = 0; i < 16; i++) { const f = cos(t * 1.6 + i * 2), x = r(i + 210) * 960, y = fr(r(i + 230) + t * 0.03) * 660 - 30; c.save(); c.translate(x, y); c.scale(1, 0.25 + 0.75 * abs(f)); c.rotate(i); al(c, 0.9); c.fillStyle = f > 0.7 ? '#ffffff' : '#a8e4ff'; c.beginPath(); for (let j = 0; j < 6; j++) c.lineTo(cos((j / 6) * TAU) * 11, sin((j / 6) * TAU) * 11); c.closePath(); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.stroke(); c.restore(); } },
  };
  V.glacia_aurora = {
    tint: [[0, 'rgba(6,14,60,0.52)'], [0.6, 'rgba(14,50,90,0.36)'], [1, 'rgba(10,30,70,0.36)']], bit: () => bake('aurb', 60, 60, (c) => { ['#7affc0', '#62d8ff', '#c08aff'].forEach((k, i) => { c.fillStyle = k; c.globalAlpha = 0.85; c.beginPath(); c.moveTo(8 + i * 15, 10 + i * 4); c.quadraticCurveTo(18 + i * 15, 22, 10 + i * 15, 50 - i * 3); c.lineTo(21 + i * 15, 46 - i * 3); c.quadraticCurveTo(30 + i * 13, 22, 19 + i * 15, 8 + i * 4); c.fill(); }); }),
    sky(c, t) {
      al(c, 0.62); c.fillStyle = '#071238'; c.fillRect(0, 0, 960, 330); c.fillStyle = '#ffffff'; al(c, 0.9); c.beginPath(); for (let i = 0; i < 60; i++) dot(c, r(i) * 960, r(i + 70) * 240, 0.7 + r(i + 5) * abs(sin(t + i)) * 1.5); c.fill();
      const S = (n, a, b, d) => bake('aur' + n, 24, 240, (c) => { c.fillStyle = vgrad(c, 240, [[0, d + '00'], [0.3, d + '88'], [0.62, b + 'cc'], [0.9, a + 'ff'], [0.94, '#f4fff8ff'], [1, a + '00']]); c.fillRect(0, 0, 24, 240); });
      [[S(0, '#5cf0b0', '#38c8e8', '#7a5cf0'), 235, 0.0062, 0.42, 34, 1], [S(1, '#8affc8', '#5cd8d0', '#d06cf0'), 175, 0.0078, -0.5, 28, 0.9], [S(2, '#ff9ad8', '#b080ff', '#5a6cf0'), 120, 0.0095, 0.62, 20, 0.75]].forEach(([m, Y, f, v, A, a], n) => { for (let x = -10; x < 970; x += 10) { const y = Y + sin(x * f + t * v) * A + sin(x * f * 2.7 - t * v * 1.6 + n) * A * 0.4, h = 150 + 70 * sin(x * 0.013 + t * 0.7 + n * 2) + 24 * sin(x * 0.08 + t * 2.1 + n); al(c, a * (0.68 + 0.32 * sin(x * 0.021 - t * 1.1 + n))); c.drawImage(m, x, y - h, 10, h); } });
    },
    gnd(c, t) { ['#5cf0b0', '#38c8e8', '#c080ff'].forEach((k, i) => { al(c, 0.3 + 0.1 * sin(t + i)); c.drawImage(glow(k, 60), 60 + i * 270 + sin(t * 0.3 + i) * 50, 350 + i * 40, 340, 110); }); },
    air(c, t) { c.fillStyle = '#d8fff0'; al(c, 0.9); c.beginPath(); for (let i = 0; i < 54; i++) dot(c, fr(r(i) + sin(t * 0.2 + i) * 0.015) * 960, fr(r(i + 60) + t * 0.02) * 620, 1.2 + r(i + 9) * 1.8); c.fill(); },
  };
  V.glacia_flower = {
    tint: [[0, 'rgba(10,30,110,0.46)'], [0.55, 'rgba(60,130,210,0.24)'], [1, 'rgba(20,60,130,0.32)']], bit: () => bake('sixb', 60, 60, (c) => { c.drawImage(glow('#bff0ff', 30), 0, 0); c.translate(30, 30); c.strokeStyle = '#ffffff'; c.lineWidth = 3.4; c.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.moveTo(0, 0); c.lineTo(cos(a) * 23, sin(a) * 23); for (const s of [-1, 1]) { c.moveTo(cos(a) * 13, sin(a) * 13); c.lineTo(cos(a) * 13 + cos(a + s) * 8, sin(a) * 13 + sin(a + s) * 8); } } c.stroke(); }),
    sky(c) { al(c, 0.72); c.fillStyle = '#0c2f7a'; c.fillRect(0, 0, 960, 330); }, front: 1, hero(c, t, h) {
      const arm = (n) => bake('arm' + n, 250, 130, (c) => { c.translate(0, 65); const L = n ? 150 : 238, col = n ? ['#5cc0f4', '#d8f6ff'] : ['#8fdcff', '#ffffff']; for (let w = 0; w < 2; w++) { c.strokeStyle = col[w]; c.lineWidth = w ? 3 : 9; c.beginPath(); c.moveTo(0, 0); c.lineTo(L, 0); for (let i = 1; i < 7; i++) { const x = (i / 7) * L, q = (n ? 34 : 56) * sin((i / 7) * Math.PI * 0.92 + 0.25); for (const s of [-1, 1]) { c.moveTo(x, 0); c.lineTo(x + q * 0.8, s * q * 0.92); if (!n && i > 1 && i < 6) { c.moveTo(x + q * 0.45, s * q * 0.52); c.lineTo(x + q * 0.95, s * q * 0.42); } } } c.stroke(); } poly(c, [L - 26, 0, L - 8, -10, L + 10, 0, L - 8, 10]); c.fillStyle = '#ffffff'; c.fill(); if (!n) for (let i = 0; i < 3; i++) { const x = 46 + i * 52; poly(c, [x, 0, x + 14, -9, x + 28, 0, x + 14, 9]); c.fillStyle = 'rgba(190,240,255,0.95)'; c.fill(); } });
      c.save(); c.translate(h[0], h[1]); c.scale(h[2], h[2]); const k = cl(K * 1.2); al(c, 0.85); blit(c, glow('#8fdcff', 270), 0, 0); al(c, 0.34); wheel(c, 6, -t * 0.07, 0.07, 640, '#e8fbff'); wheel(c, 6, -t * 0.07 + 0.52, 0.03, 560, '#e8fbff');
      const br = 1 + 0.025 * sin(t * 0.9); for (let n = 0; n < 2; n++) for (let i = 0; i < 6; i++) { c.save(); c.rotate((i / 6) * TAU + (n ? -t * 0.11 + 0.52 : t * 0.06)); c.scale((0.3 + 0.7 * k) * br, (0.3 + 0.7 * k) * br); al(c, n ? 0.9 : 1); c.drawImage(arm(n), 0, -65); c.restore(); }
      al(c, 1); c.fillStyle = '#ffffff'; c.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + t * 0.06; spark(c, cos(a) * 246 * br, sin(a) * 246 * br, 13 + 7 * sin(t * 2 + i), 0.14); } c.fill(); c.save(); c.rotate(t * 0.2); poly(c, Array.from({ length: 12 }, (_, i) => (i % 2 ? sin : cos)(((i >> 1) / 6) * TAU) * 27)); c.fillStyle = '#eafcff'; c.fill(); c.strokeStyle = '#7ccdf4'; c.lineWidth = 4; c.stroke(); c.restore(); c.restore();
    },
    gnd(c, t, h) { al(c, 0.4 + 0.08 * sin(t)); c.drawImage(glow('#bff0ff', 60), h[0] - 330, 330, 660, 170); },
    air(c, t) { const m = V.glacia_flower.bit(); for (let i = 0; i < 26; i++) { const d = 0.25 + r(i + 7) * 0.6; al(c, 0.95); put(c, m, fr(r(i) + sin(t * 0.3 + i) * 0.02) * 960, fr(r(i + 33) + t * 0.035 * (0.5 + d)) * 660 - 30, d, t * (r(i + 3) - 0.5) + i); } },
  };
  // ---------------- 幽幕星
  V.umbra_flock = {
    tint: [[0, 'rgba(20,6,50,0.34)'], [1, 'rgba(20,8,44,0.32)']], bit: () => bake('quill', 60, 60, (c) => { c.drawImage(glow('#9a7cf0', 30), 0, 0); c.fillStyle = '#1a1030'; c.beginPath(); c.moveTo(14, 48); c.quadraticCurveTo(14, 18, 46, 10); c.quadraticCurveTo(46, 40, 20, 46); c.fill(); c.strokeStyle = '#c8b0ff'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(10, 53); c.quadraticCurveTo(22, 28, 45, 11); c.stroke(); }),
    sky(c, t) { V.umbra_flock.birds(c, t, 0, 230, 1); },
    birds(c, t, from, n, s) { for (let p = 0; p < 2; p++) { c.fillStyle = p ? '#2c1a54' : '#120a26'; al(c, 0.96); c.beginPath(); for (let i = from + p; i < from + n; i += 2) { const q = i * 0.0273, w = t * 0.36 + q * 1.35, X = 480 + sin(w) * 300 + sin(w * 2.3 + 1) * 90, Y = 165 + sin(w * 1.7 + 0.5) * 82, R = 26 + 74 * (0.5 + 0.5 * sin(w * 1.3 + t * 0.2)), a = r(i) * TAU + t * 0.5, x = X + cos(a) * R * r(i + 400) * 1.7, y = Y + sin(a) * R * r(i + 401), f = sin(t * 11 + i) * 5 * s, z = (4.5 + r(i + 7) * 6) * s; c.moveTo(x - z * 1.5, y - f); c.quadraticCurveTo(x - z * 0.5, y - z * 0.5, x, y + z * 0.2); c.quadraticCurveTo(x + z * 0.5, y - z * 0.5, x + z * 1.5, y - f); c.quadraticCurveTo(x + z * 0.4, y, x, y + z * 0.8); c.quadraticCurveTo(x - z * 0.4, y, x - z * 1.5, y - f); } c.fill(); } },
    air(c, t) { c.fillStyle = '#150c2c'; al(c, 0.95); c.beginPath(); for (let i = 0; i < 9; i++) { const x = fr(r(i) + t * (0.09 + r(i + 3) * 0.05)) * 1200 - 120, y = 90 + r(i + 20) * 420 + sin(t * 1.4 + i) * 40, z = 20 + r(i + 8) * 20, f = sin(t * 9 + i * 2) * z * 0.8; c.moveTo(x - z * 1.5, y - f); c.quadraticCurveTo(x - z * 0.5, y - z * 0.6, x, y + z * 0.1); c.quadraticCurveTo(x + z * 0.5, y - z * 0.6, x + z * 1.5, y - f); c.quadraticCurveTo(x + z * 0.5, y, x + z * 0.1, y + z * 0.7); c.lineTo(x - z * 0.1, y + z * 0.7); c.quadraticCurveTo(x - z * 0.5, y, x - z * 1.5, y - f); } c.fill(); const m = V.umbra_flock.bit(); for (let i = 0; i < 16; i++) { al(c, 0.9); put(c, m, r(i + 60) * 960 + sin(t * 1.1 + i) * 40, fr(r(i + 80) + t * 0.045) * 660 - 30, 0.42 + r(i) * 0.3, sin(t * 1.3 + i) * 0.9 + i); } },
  };
  const lantern = () => bake('lant', 90, 110, (c) => { c.drawImage(glow('#ffb347', 45), 0, 10); c.fillStyle = '#ffb04a'; c.beginPath(); c.moveTo(27, 26); c.quadraticCurveTo(45, 16, 63, 26); c.quadraticCurveTo(70, 52, 60, 78); c.lineTo(30, 78); c.quadraticCurveTo(20, 52, 27, 26); c.fill(); c.fillStyle = '#ffe49a'; c.beginPath(); c.moveTo(37, 24); c.quadraticCurveTo(45, 21, 53, 24); c.quadraticCurveTo(56, 52, 51, 77); c.lineTo(39, 77); c.quadraticCurveTo(34, 52, 37, 24); c.fill(); c.strokeStyle = '#c8502a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(30, 78); c.lineTo(60, 78); c.moveTo(24, 44); c.quadraticCurveTo(45, 49, 66, 44); c.moveTo(24, 60); c.quadraticCurveTo(45, 65, 65, 60); c.stroke(); disc(c, 45, 74, 5, '#ffffff'); });
  V.umbra_lamp = {
    tint: [[0, 'rgba(26,8,50,0.44)'], [0.6, 'rgba(110,44,40,0.24)'], [1, 'rgba(30,10,44,0.34)']], bit: lantern,
    L(c, t, n, o, s0, s1, a) { const m = lantern(); for (let i = 0; i < n; i++) { const d = s0 + r(i + o) * (s1 - s0), y = 640 - fr(r(i + o + 20) + t * 0.021 * (0.6 + d)) * 740, x = r(i + o + 50) * 960 + sin(t * 0.4 + i) * 22; al(c, a * (0.86 + 0.14 * sin(t * 5 + i))); put(c, m, x, y, d, sin(t * 0.7 + i) * 0.1); } },
    sky(c, t) { V.umbra_lamp.L(c, t, 34, 100, 0.13, 0.32, 1); },
    gnd(c, t) { for (let i = 0; i < 6; i++) { al(c, 0.3 + 0.08 * sin(t * 2 + i)); c.drawImage(glow('#ffb347', 60), r(i + 5) * 840 - 40, 360 + r(i + 9) * 160, 220, 60); } },
    air(c, t) { V.umbra_lamp.L(c, t, 20, 240, 0.4, 1.05, 1); const g = glow('#ffd28a', 10); for (let i = 0; i < 24; i++) { al(c, abs(sin(t * 2 + i))); blit(c, g, r(i + 3) * 960, 620 - fr(r(i + 7) + t * 0.06) * 640); } },
  };
  V.umbra_ecl = {
    tint: [[0, 'rgba(4,2,20,0.66)'], [0.5, 'rgba(14,6,44,0.5)'], [1, 'rgba(6,3,28,0.6)']], bit: () => bake('eclb', 64, 64, (c) => { c.drawImage(glow('#ffe9b8', 32), 0, 0); c.strokeStyle = '#fff6da'; c.lineWidth = 2.6; c.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; c.moveTo(32 + cos(a) * 17, 32 + sin(a) * 17); c.lineTo(32 + cos(a) * (22 + (i % 2) * 8), 32 + sin(a) * (22 + (i % 2) * 8)); } c.stroke(); disc(c, 32, 32, 17, '#0a0418'); }),
    sky(c, t, h) {
      al(c, 0.8); c.fillStyle = '#0a0524'; c.fillRect(0, 0, 960, 330); c.fillStyle = '#ffffff'; al(c, 1); c.beginPath(); for (let i = 0; i < 90; i++) { const w = abs(sin(t * 0.9 + i)); i % 6 ? dot(c, r(i) * 960, r(i + 100) * 300, 0.7 + w) : spark(c, r(i) * 960, r(i + 100) * 280, 4 + w * 6, 0.16); } c.fill();
    },
    front: ['dusk_2'], hero(c, t, h) {
      const cor = (n, N, R, w, k) => bake('cor' + n, 680, 680, (c) => { c.translate(340, 340); for (let i = 0; i < N; i++) { const a = (i / N) * TAU + (r(i + n * 40) - 0.5) * 0.16, L = R * (0.5 + 0.5 * Math.pow(r(i + n * 40 + 9), 1.4)) * (abs(cos(a)) * 0.5 + 0.62), q = w * (0.6 + r(i) * 0.8), g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, k); g.addColorStop(0.3, k); g.addColorStop(1, k + '00'); c.save(); c.rotate(a); c.fillStyle = g; c.beginPath(); c.moveTo(40, -q * 0.7); c.quadraticCurveTo(L * 0.45, -q * 0.6, L, 0); c.quadraticCurveTo(L * 0.45, q * 0.6, 40, q * 0.7); c.fill(); c.restore(); } });
      c.save(); c.translate(h[0], h[1]); c.scale(h[2], h[2]); al(c, 1); blit(c, glow('#8f6cf0', 250), 0, 0); al(c, 0.75 + 0.1 * sin(t * 0.8)); put(c, cor(0, 26, 335, 34, '#a88cf4'), 0, 0, 1, t * 0.02); al(c, 0.9); put(c, cor(1, 22, 270, 26, '#ffd9a0'), 0, 0, 1 + 0.03 * sin(t * 1.1), -t * 0.03); al(c, 1); put(c, cor(2, 44, 150, 15, '#fffaf0'), 0, 0, 1, t * 0.05); disc(c, 0, 0, 86, '#fffdf4');
      const k = cl(K * 1.15); c.save(); c.translate((1 - k) * 190, (1 - k) * -70); al(c, 1); disc(c, 0, 0, 82, '#07030f'); c.strokeStyle = '#2a1a4c'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 80, 2.2, 3.9); c.stroke(); c.restore();
      c.fillStyle = '#ff5a6a'; for (let i = 0; i < 5; i++) { const a = [0.5, 1.9, 2.7, 4.4, 5.5][i] + t * 0.02, q = 11 + 5 * sin(t * 0.8 + i); c.save(); c.rotate(a); al(c, 0.95); c.beginPath(); c.moveTo(82, -8); c.quadraticCurveTo(88 + q * 1.6, 0, 82, 8); c.fill(); c.restore(); }
      const d = 0.6 + 0.4 * sin(t * 0.7); al(c, d); blit(c, glow('#ffffff', 70), 62, -58); c.fillStyle = '#ffffff'; al(c, 1); c.beginPath(); spark(c, 62, -58, 74 * d, 0.05); spark(c, 62, -58, 22, 0.3); c.fill(); c.restore();
    },
    gnd(c, t, h) { c.strokeStyle = '#d8c8ff'; al(c, 0.17); c.lineWidth = 8; c.beginPath(); for (let i = 0; i < 7; i++) { for (let x = -20; x <= 980; x += 100) { const y = 345 + i * 40 + sin(x * 0.012 + i * 1.3 + t * 2) * 10 + fr(t * 0.3) * 40; x < 0 ? c.moveTo(x, y) : c.lineTo(x, y); } } c.stroke(); al(c, 0.5); c.drawImage(glow('#ffe9b8', 60), h[0] - 260, 326, 520, 120); },
    air(c, t) { const g = glow('#c8b0ff', 12); for (let i = 0; i < 40; i++) { al(c, 0.4 + 0.6 * abs(sin(t * 1.3 + i))); blit(c, g, r(i + 9) * 960 + sin(t * 0.5 + i) * 20, 620 - fr(r(i + 49) + t * 0.03) * 640); } },
  };
  // ---------------- 砺锋星
  V.agon_drum = {
    tint: [[0, 'rgba(120,30,16,0.18)'], [1, 'rgba(90,20,14,0.22)']], bit: () => bake('drumb', 60, 60, (c) => { c.fillStyle = '#c43a2c'; c.beginPath(); c.moveTo(9, 20); c.quadraticCurveTo(4, 36, 13, 50); c.lineTo(47, 50); c.quadraticCurveTo(56, 36, 51, 20); c.fill(); oval(c, 30, 20, 22, 8.5, '#fff0cf'); c.strokeStyle = '#4a1a1c'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(30, 20, 22, 8.5, 0, 0, TAU); c.stroke(); c.fillStyle = '#ffd23f'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(14 + i * 10.6, 34 + (i % 3 ? 2 : 0), 2.8, 0, TAU); c.fill(); } }),
    sky(c, t) { const b = t / 1.15; for (let i = 0; i < 5; i++) { const q = fr(b + i / 5 * 1) , e = q; al(c, 0.75 * (1 - e)); c.strokeStyle = i % 2 ? '#ffe0a0' : '#ff9a5a'; c.lineWidth = 16 * (1 - e) + 2; c.beginPath(); c.arc(480, 330, 50 + e * 560, Math.PI, 0); c.stroke(); } },
    gnd(c, t) { const b = t / 1.15; for (let i = 0; i < 3; i++) { const q = fr((b + i) / 3), R = 40 + q * 640; al(c, 0.9 * (1 - q)); c.strokeStyle = '#ffd9a0'; c.lineWidth = 12 * (1 - q) + 2; c.beginPath(); c.ellipse(480, 455, R, R * 0.29, 0, 0, TAU); c.stroke(); c.fillStyle = '#e8b88a'; c.beginPath(); for (let j = 0; j < 26; j++) { const a = (j / 26) * TAU + i; dot(c, 480 + cos(a) * R, 455 + sin(a) * R * 0.29 - 10 * sin(q * 3), 5 + 12 * q * (0.4 + r(j))); } al(c, 0.55 * (1 - q)); c.fill(); } },
    air(c, t) { const q = fr(t / 1.15), h = sin(q * Math.PI); c.fillStyle = '#8a4a34'; al(c, 1); c.beginPath(); for (let i = 0; i < 48; i++) { const x = r(i) * 960, y = 350 + r(i + 60) * 240, z = 2.5 + r(i + 9) * 5; const Y = y - h * (18 + r(i + 5) * 74); c.moveTo(x - z, Y); c.lineTo(x, Y - z); c.lineTo(x + z, Y); c.lineTo(x, Y + z * 0.8); } c.fill(); al(c, 0.16 * (1 - q) * (q < 0.2 ? 1 : 0.4)); c.fillStyle = '#fff0cf'; c.fillRect(0, 0, 960, 600); const g = glow('#ffc070', 12); for (let i = 0; i < 22; i++) { al(c, 0.7); blit(c, g, r(i + 90) * 960, 600 - fr(r(i + 70) + t * 0.05) * 620); } },
  };
  V.agon_silk = {
    tint: [[0, 'rgba(160,20,30,0.14)'], [1, 'rgba(120,20,30,0.14)']], bit: () => bake('silkb', 60, 60, (c) => { c.fillStyle = '#e8323c'; c.beginPath(); c.moveTo(6, 16); c.bezierCurveTo(24, 2, 34, 30, 54, 14); c.lineTo(54, 26); c.bezierCurveTo(34, 42, 24, 14, 6, 28); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(8, 36); c.bezierCurveTo(24, 24, 36, 50, 52, 36); c.lineTo(52, 43); c.bezierCurveTo(36, 57, 24, 31, 8, 43); c.fill(); }),
    silk(c, t, i, y, w, k, sp) { const N = 26, L = 720 + r(i) * 260, X = fr(t * sp + r(i + 4)) * (1040 + L) - L, P = []; for (let j = 0; j <= N; j++) { const x = X + (j / N) * L, u = j / N; P.push([x, y + sin(x * 0.0085 - t * 1.7 + i * 2) * 46 * (1.1 - u * 0.5) + sin(x * 0.021 + t * 2.3 + i) * 12, w * (0.35 + 0.65 * abs(sin(x * 0.0105 - t * 1.2 + i))) * Math.min(1, u * 6 + 0.15) * Math.min(1, (1 - u) * 9 + 0.1)]); }
      for (let p = 0; p < 2; p++) for (let j = 0; j < N; j++) { const a = P[j], b = P[j + 1], fold = sin(a[0] * 0.0105 - t * 1.2 + i) > 0; if (fold !== !!p) continue; c.fillStyle = k[p]; c.beginPath(); c.moveTo(a[0] - 0.6, a[1] - a[2]); c.lineTo(b[0] + 0.6, b[1] - b[2]); c.lineTo(b[0] + 0.6, b[1] + b[2]); c.lineTo(a[0] - 0.6, a[1] + a[2]); c.fill(); }
      c.strokeStyle = '#ffd77a'; c.lineWidth = 2; c.beginPath(); for (let j = 0; j <= N; j++) j ? c.lineTo(P[j][0], P[j][1] - P[j][2]) : c.moveTo(P[j][0], P[j][1] - P[j][2]); c.stroke(); },
    sky(c, t) { al(c, 0.96); const s = V.agon_silk.silk; s(c, t, 1, 70, 13, ['#a81c30', '#e23a44'], 0.05); s(c, t, 2, 150, 16, ['#8a1430', '#d02c40'], 0.062); s(c, t, 3, 215, 13, ['#b8561c', '#f29a34'], 0.045); },
    air(c, t) { al(c, 0.96); const s = V.agon_silk.silk; s(c, t, 4, 110, 25, ['#b01a2c', '#f0404a'], 0.075); s(c, t, 5, 500, 22, ['#a81c30', '#e8323c'], 0.085); for (let p = 0; p < 2; p++) { c.fillStyle = p ? '#ffd23f' : '#ff6a5a'; al(c, 1); c.beginPath(); for (let i = 0; i < 30; i++) { const k = i + p * 40, x = fr(r(k) + t * 0.13 * (0.5 + r(k + 3))) * 1040 - 40, y = fr(r(k + 20) + t * 0.03) * 620 + sin(t * 2 + k) * 14, f = 5 * abs(cos(t * 3 + k)) + 1; c.moveTo(x - 6, y); c.lineTo(x, y - f); c.lineTo(x + 6, y); c.lineTo(x, y + f); } c.fill(); } },
  };
  // one of the two fighters in the sky, from the waist up, facing right; e = how far the punch has gone (0..1), a = arms up
  const fighter = (c, k, e, t) => {
    const body = c.createLinearGradient(0, -120, 0, 190); body.addColorStop(0, k.lit); body.addColorStop(0.45, k.col); body.addColorStop(1, k.col + '00'); const lean = e * 26, br = 3 * sin(t * 1.8);
    const S1 = [34 + lean, 4 + br], F1 = [mix(92, 250, e) + lean * 0.4, mix(-22, -6, e) + br], E1 = [mix(60, 146, e) + lean, mix(56, 14, e) + br], S0 = [-58 + lean, 6 + br], F0 = [mix(62, 20, e) + lean, mix(-34, -14, e) + br], E0 = [-34 + lean, 70 + br];
    const arm = (S, E2, F, col, edge) => { c.lineCap = c.lineJoin = 'round'; c.strokeStyle = edge; c.lineWidth = 50; c.beginPath(); c.moveTo(S[0], S[1]); c.lineTo(E2[0], E2[1]); c.lineTo(F[0], F[1]); c.stroke(); c.strokeStyle = col; c.lineWidth = 41; c.stroke(); disc(c, F[0], F[1], 37, edge); disc(c, F[0], F[1], 32, k.fist); c.strokeStyle = edge; c.lineWidth = 4; c.beginPath(); for (let i = -1; i < 2; i++) { c.moveTo(F[0] + 11, F[1] + i * 13 - 3); c.lineTo(F[0] + 28, F[1] + i * 12 - 3); } c.stroke(); };
    arm(S0, E0, F0, k.back, k.edge);
    c.fillStyle = body; c.strokeStyle = k.edge; c.lineWidth = 5; c.beginPath(); c.moveTo(-88 + lean, 8 + br); c.quadraticCurveTo(-60 + lean, -30, -14 + lean, -30 + br); c.quadraticCurveTo(44 + lean, -30, 62 + lean, 4 + br); c.quadraticCurveTo(52, 90, 46, 190); c.lineTo(-74, 190); c.quadraticCurveTo(-76, 90, -88 + lean, 8 + br); c.fill(); c.beginPath(); c.moveTo(-86 + lean, 40); c.quadraticCurveTo(-92 + lean, 6 + br, -60 + lean, -14 + br); c.stroke();
    const X = -4 + lean * 1.3, Y = -74 + br * 1.3; c.fillStyle = k.hair; c.beginPath(); k.head(c, X, Y, t); c.fill(); disc(c, X, Y, 43, k.edge); disc(c, X, Y, 38, k.lit); c.fillStyle = k.band; c.beginPath(); c.moveTo(X - 38, Y - 10); c.quadraticCurveTo(X, Y - 24, X + 37, Y - 12); c.lineTo(X + 38, Y - 1); c.quadraticCurveTo(X, Y - 12, X - 38, Y + 2); c.fill(); c.beginPath(); c.moveTo(X - 34, Y - 6); c.quadraticCurveTo(X - 70, Y - 2 + 10 * sin(t * 3), X - 104, Y + 14 + 14 * sin(t * 3 - 1)); c.lineTo(X - 96, Y + 26 + 12 * sin(t * 3 - 1)); c.quadraticCurveTo(X - 66, Y + 14, X - 34, Y + 6); c.fill(); c.fillStyle = k.edge; c.beginPath(); c.moveTo(X + 8, Y + 2); c.lineTo(X + 28, Y + 6); c.lineTo(X + 27, Y + 13); c.lineTo(X + 10, Y + 9); c.fill();
    arm(S1, E1, F1, k.col, k.edge);
    c.strokeStyle = '#ffffff'; c.lineWidth = 2; const o = c.globalAlpha; c.globalAlpha = o * 0.65; c.beginPath(); trace(c, [F1, E1, S1, [X, Y + 30], S0, E0, F0]); c.moveTo(S1[0], S1[1]); c.lineTo(14, 120); c.lineTo(S0[0], S0[1]); c.stroke(); c.globalAlpha = o; c.fillStyle = '#ffffff'; c.beginPath(); [F1, E1, S1, S0, E0, F0, [14, 120]].forEach((q, i) => spark(c, q[0], q[1], 11 + 5 * sin(t * 2.4 + i), 0.18)); c.fill();
  };
  const FIGHT = [{ col: '#f0692e', lit: '#ffc26a', back: '#b8401f', fist: '#ffe08a', edge: '#4a1220', hair: '#ffd23f', band: '#fff3d0', head: (c, x, y, t) => { for (let i = 0; i < 5; i++) { const a = -2.9 + i * 0.5, w = 4 * sin(t * 4 + i); c.moveTo(x + cos(a - 0.3) * 36, y + sin(a - 0.3) * 36); c.lineTo(x + cos(a) * (84 + w), y + sin(a) * (84 + w)); c.lineTo(x + cos(a + 0.3) * 36, y + sin(a + 0.3) * 36); } } },
    { col: '#3f7df0', lit: '#a9dcff', back: '#2450b0', fist: '#e2f4ff', edge: '#10183f', hair: '#7a4cf0', band: '#ffd23f', head: (c, x, y, t) => { c.moveTo(x - 10, y - 34); c.quadraticCurveTo(x - 24, y - 84, x - 78, y - 84 + 6 * sin(t * 3)); c.quadraticCurveTo(x - 60, y - 58, x - 70, y - 38); c.quadraticCurveTo(x - 44, y - 48, x - 34, y - 14); } }];
  V.agon_giant = {
    tint: [[0, 'rgba(30,8,50,0.5)'], [0.55, 'rgba(120,40,30,0.28)'], [1, 'rgba(50,14,30,0.34)']], bit: () => bake('fistb', 64, 64, (c) => { c.drawImage(glow('#ffd23f', 32), 0, 0); c.fillStyle = '#ffd23f'; c.beginPath(); spark(c, 32, 32, 27, 0.3); c.fill(); c.fillStyle = '#fff6da'; c.beginPath(); spark(c, 32, 32, 15, 0.34); c.fill(); }),
    sky(c, t, h) {
      al(c, 0.6); c.fillStyle = '#24103c'; c.fillRect(0, 0, 960, 330); c.fillStyle = '#ffe9c0'; al(c, 0.9); c.beginPath(); for (let i = 0; i < 46; i++) dot(c, r(i + 3) * 960, r(i + 53) * 250, 1 + r(i) * 1.2); c.fill();
    },
    front: 1, hero(c, t, h) {
      const q = fr(t * 0.36), n = Math.floor(t * 0.36), hit = q > 0.42 ? cl(1 - (q - 0.42) / 0.4) : 0, lunge = q < 0.42 ? Math.pow(q / 0.42, 3) : cl(1 - (q - 0.42) / 0.5), wind = q < 0.24 ? sin((q / 0.24) * Math.PI) : 0, z = h[2];
      for (const s of [-1, 1]) { const me = (n % 2 ? 1 : -1) === s, x = h[0] + s * (250 - (me ? 66 : 0) * lunge + (me ? 22 : 0) * wind + (me ? 0 : 34) * hit) * z, y = h[1] + 26 - (me ? 26 * sin(Math.min(1, q / 0.42) * Math.PI) : 0) + 4 * sin(t * 1.6 + s); al(c, 0.8); c.drawImage(glow(s < 0 ? '#ff7a4a' : '#5aa8ff', 60), x - 230 * z, y - 220 * z, 460 * z, 440 * z); al(c, 1); c.save(); c.translate(x, y); c.scale(-s * 0.98 * z, 0.98 * z); c.rotate(me ? 0.05 * lunge - 0.08 * wind : -0.12 * hit); fighter(c, FIGHT[s < 0 ? 0 : 1], me ? lunge : 0, t + s); c.restore(); }
      if (hit > 0) { const X = h[0] + (n % 2 ? -66 : 66) * z, Y = h[1] + 16; al(c, hit); c.strokeStyle = '#fff3c0'; c.lineWidth = 14 * hit; c.beginPath(); c.arc(X, Y, 30 + (1 - hit) * 330, 0, TAU); c.stroke(); blit(c, glow('#fff0b0', 170), X, Y); c.fillStyle = '#ffffff'; c.beginPath(); for (let i = 0; i < 3; i++) { c.save(); spark(c, X, Y, 70 + hit * 90, 0.07 + i * 0.05); c.restore(); } c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = 5; c.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + n, R = 60 + (1 - hit) * 220; c.moveTo(X + cos(a) * R, Y + sin(a) * R); c.lineTo(X + cos(a) * (R + 46 * hit), Y + sin(a) * (R + 46 * hit)); } c.stroke(); }
    },
    gnd(c, t, h) { const q = fr(t * 0.36); if (q > 0.42) { const u = (q - 0.42) / 0.58; al(c, 0.7 * (1 - u)); c.strokeStyle = '#ffe0a0'; c.lineWidth = 9 * (1 - u) + 1; c.beginPath(); c.ellipse(h[0], 440, 60 + u * 520, 16 + u * 140, 0, 0, TAU); c.stroke(); } },
    air(c, t) { const g = glow('#ffc05a', 12); for (let i = 0; i < 40; i++) { al(c, 0.4 + 0.6 * abs(sin(t * 2 + i))); blit(c, g, r(i + 2) * 960 + sin(t + i) * 14, 620 - fr(r(i + 42) + t * 0.05 * (0.6 + r(i))) * 640); } },
  };
  // ---------------- 鸣砂星
  const shard = (n) => bake('shd' + n, 50, 64, (c) => { const p = [[25, 3, 42, 26, 30, 60, 12, 38], [22, 4, 38, 16, 34, 52, 18, 60, 9, 30], [28, 6, 40, 40, 20, 58, 10, 20], [25, 5, 34, 32, 25, 60, 16, 32], [14, 10, 40, 18, 33, 55]][n], k = [['#8fe8ff', '#e8fdff'], ['#ffb0dc', '#fff0fa'], ['#ffe08a', '#fffbe0'], ['#b8a4ff', '#f0eaff'], ['#8ff0c4', '#eafff4']][n]; poly(c, p); c.fillStyle = k[0]; c.globalAlpha = 0.86; c.fill(); c.globalAlpha = 1; poly(c, [p[0], p[1], p[2], p[3], 25, 32]); c.fillStyle = k[1]; c.fill(); poly(c, [p[p.length - 2], p[p.length - 1], 25, 32, p[4], p[5]]); c.fillStyle = 'rgba(255,255,255,0.45)'; c.fill(); poly(c, p); c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke(); });
  V.sona_glass = {
    tint: [[0, 'rgba(70,30,110,0.32)'], [0.6, 'rgba(120,60,130,0.20)'], [1, 'rgba(60,30,100,0.24)']], bit: () => bake('shb', 60, 68, (c) => { c.drawImage(glow('#ffc8ec', 30), 0, 4); c.drawImage(shard(0), 5, 2); }),
    sky(c, t) { for (let i = 0; i < 40; i++) { al(c, 0.8); put(c, shard(i % 5), r(i + 7) * 960, fr(r(i + 60) + t * 0.12) * 360 - 20, 0.2 + r(i) * 0.14, t + i, cos(t * 3 + i)); } },
    gnd(c, t) { c.fillStyle = '#ffffff'; for (let i = 0; i < 30; i++) { const T = t * 0.5 + r(i), q = fr(T), n = Math.floor(T), x = r(i * 5 + n) * 960, y = 345 + r(i * 3 + n * 7) * 245; al(c, 1 - q); c.beginPath(); spark(c, x, y, 5 + 16 * sin(q * Math.PI), 0.12); c.fill(); c.strokeStyle = ['#8fe8ff', '#ffb0dc', '#ffe08a'][i % 3]; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 4 + q * 26, 1.6 + q * 8, 0, 0, TAU); c.stroke(); } },
    air(c, t) { for (let i = 0; i < 52; i++) { const d = 0.34 + r(i + 5) * 0.72, y = fr(r(i) + t * 0.13 * (0.55 + d * 0.6)) * 700 - 50, x = r(i + 70) * 1010 - y * 0.06, f = cos(t * (1.6 + r(i)) + i * 2); al(c, 0.95); put(c, shard(i % 5), x, y, d, t * (r(i + 2) - 0.5) * 1.8 + i, 0.2 + 0.8 * abs(f)); if (f > 0.94) { c.fillStyle = '#ffffff'; al(c, 1); c.beginPath(); spark(c, x, y - 6 * d, 26 * d, 0.1); c.fill(); } } },
  };
  V.sona_wave = {
    tint: [[0, 'rgba(60,20,90,0.26)'], [1, 'rgba(90,30,70,0.18)']], bit: () => bake('wavb', 64, 50, (c) => { c.strokeStyle = '#ff9ad0'; c.lineWidth = 5; c.beginPath(); for (let i = 0; i < 7; i++) { const h = [6, 14, 22, 12, 19, 10, 5][i]; c.moveTo(8 + i * 8, 25 - h); c.lineTo(8 + i * 8, 25 + h); } c.stroke(); }),
    sky(c, t) { const k = ['#ff8ac8', '#ffd07a', '#8ff0e0', '#c0a0ff', '#ffffff']; for (let n = 0; n < 5; n++) { const y = 74 + n * 46, f = 0.032 + n * 0.012, S = sin(t * (3.2 + n * 0.7)); for (let w = 0; w < 2; w++) { c.strokeStyle = k[n]; c.lineWidth = w ? 2.6 : 9; al(c, w ? 1 : 0.24); c.beginPath(); for (let x = 0; x <= 960; x += w ? 9 : 16) { const e = Math.exp(-Math.pow((x - (480 + sin(t * 0.5 + n * 1.7) * 330)) / 190, 2)), q = y + sin(x * f) * S * (7 + 44 * e); x ? c.lineTo(x, q) : c.moveTo(x, q); } c.stroke(); } } },
    gnd(c, t) { // sand gathers on the still lines of a singing plate, and moves when the note changes
      const M = [[2, 3], [1, 4], [3, 5], [2, 5], [4, 3]], T = t * 0.16, n = Math.floor(T), q = fr(T), pts = (k) => { const [a, b] = M[k % 5]; return bakes['ch' + (k % 5)] || (bakes['ch' + (k % 5)] = (() => { const o = []; const F = (x, y) => cos(a * Math.PI * x) * cos(b * Math.PI * y) - cos(b * Math.PI * x) * cos(a * Math.PI * y); for (let i = 0; i < 9000 && o.length < 420; i++) { const x = r(i * 3 + 1 + (i >> 9)) , y = r(i * 7 + 2 + (i >> 8)); if (abs(F(x, y)) < 0.055) o.push(x, y); } return o; })()); };
      const A = pts(n), B = pts(n + 1), m = Math.min(A.length, B.length), e = q < 0.75 ? 0 : (q - 0.75) / 0.25, u = e * e * (3 - 2 * e), j = 2 + 10 * sin(u * Math.PI); for (let p = 0; p < 2; p++) { c.fillStyle = p ? '#fff3cf' : '#ff9ad0'; al(c, p ? 1 : 0.6); c.beginPath(); for (let i = 0; i < m; i += 2) { const x = 90 + mix(A[i], B[i], u) * 780, y = 338 + mix(A[i + 1], B[i + 1], u) * 236 - abs(sin(t * 16 + i)) * j, z = p ? 2.2 : 4.4; c.rect(x - z, y - z * 0.7, z * 2, z * 1.4); } c.fill(); } },
    air(c, t) { c.strokeStyle = '#ffd9ef'; for (let i = 0; i < 4; i++) { const q = fr(t * 0.3 + i / 4); al(c, 0.8 * (1 - q)); c.lineWidth = 3.4 * (1 - q) + 0.6; c.beginPath(); c.arc(480, 455, 60 + q * 560, 0, TAU); c.stroke(); } c.fillStyle = '#fff3cf'; al(c, 0.9); c.beginPath(); for (let i = 0; i < 40; i++) { const h = abs(sin(t * 4 + i * 1.7)); dot(c, r(i + 12) * 960, 360 + r(i + 72) * 220 - h * 40, 1.8 + r(i)); } c.fill(); },
  };
  const city = () => bake('city', 960, 300, (c) => { // built upside down: roots in the sky, towers pointing at the sand
    const layer = (n, col, lit, H, k) => { let x = -20, i = 0; while (x < 980) { const w = 34 + r(i + n * 50) * 46, h = H * (0.42 + r(i * 3 + n * 50) * 0.58), t = Math.floor(r(i * 5 + n * 9) * 4); c.fillStyle = col; c.fillRect(x, 0, w, h); const m = x + w / 2; c.beginPath(); if (t === 0) { c.arc(m, h, w / 2, 0, Math.PI); c.moveTo(m - 3, h + w / 2 - 2); c.lineTo(m, h + w / 2 + 24); c.lineTo(m + 3, h + w / 2 - 2); } else if (t === 1) { c.moveTo(x - 4, h); c.lineTo(m, h + 52); c.lineTo(x + w + 4, h); } else if (t === 2) { c.moveTo(x, h); c.bezierCurveTo(x - 9, h + 28, m - 5, h + 26, m, h + 56); c.bezierCurveTo(m + 5, h + 26, x + w + 9, h + 28, x + w, h); } else { c.rect(x + w * 0.2, h, w * 0.6, 18); c.rect(x + w * 0.36, h + 18, w * 0.28, 22); } c.fill();
      if (k) { c.strokeStyle = k; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 1, 0); c.lineTo(x + 1, h); c.stroke(); } c.fillStyle = lit; for (let a = 0; a < 3; a++) for (let b = 0; b < h / 26 - 1; b++) if (r(i * 11 + a * 5 + b * 3 + n) > 0.42) { c.beginPath(); c.arc(x + w * (0.25 + a * 0.25), h - 16 - b * 26, 3.4, 0, Math.PI); c.rect(x + w * (0.25 + a * 0.25) - 3.4, h - 24 - b * 26, 6.8, 8); c.fill(); } x += w + 3 + r(i + 7) * 16; i++; } };
    layer(1, '#c98ac8', 'rgba(255,240,200,0.55)', 210); layer(2, '#8d5cae', '#ffe6a0', 165, '#d8a8e8'); layer(3, '#54357e', '#ffd86b', 112, '#a87cd0');
  });
  V.sona_mirage = {
    deep: 1, tint: [[0, 'rgba(110,40,120,0.36)'], [0.5, 'rgba(255,170,150,0.20)'], [1, 'rgba(110,50,110,0.24)']], bit: () => bake('mirb', 60, 64, (c) => { c.drawImage(glow('#ffd86b', 30), 0, 2); c.fillStyle = '#7a4c9e'; c.fillRect(16, 6, 28, 22); c.beginPath(); c.moveTo(12, 28); c.bezierCurveTo(10, 44, 28, 42, 30, 60); c.bezierCurveTo(32, 42, 50, 44, 48, 28); c.fill(); c.fillStyle = '#ffd86b'; c.fillRect(21, 13, 6, 9); c.fillRect(33, 13, 6, 9); }),
    air(c, t) {
      const m = city(), k = cl(K * 1.3), y0 = -70 * (1 - k); for (let i = 0; i < 30; i++) { const y = i * 10, a = Math.min(1, (300 - y) / 110), s = sin(t * 1.5 + i * 0.52) * (1 + i * 0.32) + sin(t * 3.1 + i * 1.3) * i * 0.11; al(c, 0.55 + 0.42 * a); c.drawImage(m, 0, y, 960, 10, s, y0 + y, 960, 10.5); }
      c.fillStyle = '#ffe9c8'; for (let i = 0; i < 6; i++) { const y = 236 + i * 21 + sin(t * 0.9 + i) * 6, w = 330 + 200 * sin(t * 0.4 + i * 2); al(c, 0.34 - i * 0.03); c.beginPath(); c.ellipse(480 + sin(t * 0.3 + i * 1.4) * 170, y, w, 5 + i, 0, 0, TAU); c.fill(); }
      c.fillStyle = '#ffe6a0'; al(c, 1); c.beginPath(); for (let i = 0; i < 70; i++) { const q = fr(r(i) - t * 0.06 * (0.5 + r(i + 1))), x = r(i + 40) * 960 + sin(t + i) * 8; c.rect(x, 90 + q * 510, 2.2, 5 + 9 * (1 - q)); } c.fill(); const g = glow('#ffd86b', 14); for (let i = 0; i < 16; i++) { al(c, 0.3 + 0.7 * abs(sin(t * 0.8 + i * 2))); blit(c, g, r(i + 200) * 960, 30 + r(i + 220) * 180); }
    },
  };

  // ---------------- big slow pictures are painted 12 to 30 times a second into a layer of their own and only copied in between
  const slowly = (id, part, H, gap) => { const f = V[id][part]; let b = null, T = -9, q = ''; V[id][part] = (c, t, h) => { const key = K.toFixed(2) + (h || ''); if (!b) b = CV(960, H); if (abs(t - T) >= (gap || 0.05) - 0.004 || key !== q) { T = t; q = key; const x = b.getContext('2d'); x.clearRect(0, 0, 960, H); x.save(); f(x, t, h); x.restore(); } c.globalAlpha = 1; c.drawImage(b, 0, 0); }; };
  [['umbra_ecl', 'hero', 470, 0.117], ['glacia_flower', 'hero', 600, 0.1], ['pyra_twin', 'sky', 340, 0.067], ['verda_root', 'hang', 440, 0.067], ['mire_cap', 'hero', 460], ['glacia_aurora', 'sky', 340, 0.067], ['nebula_eye', 'sky', 400], ['marea_jelly', 'sky', 340, 0.083], ['umbra_lamp', 'sky', 340, 0.067], ['aeris_halo', 'hero', 600], ['sona_wave', 'sky', 340, 0.05], ['agon_giant', 'hero', 400, 0.034], ['pyra_whirl', 'hero', 400, 0.034]].forEach((a) => slowly(...a));

  // ================================================================ where the sky is, area by area
  // seed points inside the open sky (and its sun or moon) of each hand-painted backdrop; the sky is found by flooding from
  // them over the smooth painting. 'A' = every large smooth field above y1. No entry = nothing to hide behind (halls, caves).
  const SEEDS = {
    forest_0: [480, 60, 818, 90, 300, 110, 700, 40, 560, 130, 200, 90, 40, 90, 620, 90, 900, 120, 380, 130, 100, 60, 940, 60, 700, 150, 480, 190, 60, 170, 330, 60], forest_1: [320, 120, 120, 240, 190, 160, 480, 250], forest_2: [380, 200, 120, 220, 510, 230, 400, 56, 580, 180, 860, 220],
    ocean_0: [600, 60, 260, 110, 350, 60, 816, 90], ocean_1: ['A', 104], ocean_2: [600, 60, 240, 110, 820, 110],
    volcano_0: ['A', 200, 11], volcano_1: [300, 60, 700, 60, 370, 84], volcano_2: [300, 60, 840, 60],
    storm_0: ['A', 240], storm_1: ['A', 150], storm_2: ['A', 190], canyon_0: [480, 60, 712, 94, 300, 215, 580, 210, 660, 200], canyon_2: [480, 60, 316, 104, 180, 200],
    sky_0: [480, 60, 800, 60, 800, 120, 230, 120], sky_1: [300, 50, 900, 60], sky_2: [300, 60, 840, 80, 900, 140, 520, 100, 244, 126],
    swamp_0: [400, 60, 520, 144, 530, 200], swamp_1: [40, 44, 900, 50, 160, 190, 260, 180, 640, 200, 780, 210, 370, 170], swamp_2: [480, 60],
    ice_0: [480, 60, 250, 100, 350, 100, 290, 200, 292, 196, 340, 140, 250, 220, 340, 220, 250, 150, 300, 290, 300, 60, 292, 130, 292, 100, 292, 160, 250, 84, 214, 108, 232, 92, 270, 80, 406, 195, 200, 120], ice_1: [300, 60, 600, 200, 664, 226], dusk_0: [300, 60, 580, 280], dusk_1: [480, 60, 200, 44, 920, 44, 480, 100, 500, 180, 512, 140, 480, 170, 540, 160, 512, 190], dusk_2: [600, 60, 300, 92],
    arena_0: [480, 60, 520, 214, 380, 82], arena_1: [760, 50, 280, 44, 520, 60], arena_2: [300, 60, 320, 100], dune_0: [480, 60, 250, 236, 740, 96], dune_1: [480, 60], dune_2: [300, 60, 560, 84],
  };
  // [x, y, scale] of the one big thing in the sky, so that it stands where that painting has room for it
  const HERO = { volcano_0: [420, 130, 0.82], volcano_1: [610, 118, 0.8], volcano_2: [440, 120, 0.8], sky_0: [420, 160, 0.82], sky_1: [660, 132, 0.72], sky_2: [450, 150, 0.8], nebula_0: [640, 158, 0.86], nebula_1: [480, 214, 0.62], nebula_2: [218, 172, 0.66],
    swamp_0: [430, 150, 0.86], swamp_1: [480, 150, 0.9], swamp_2: [420, 170, 0.95], ice_0: [420, 158, 0.86], ice_1: [270, 168, 0.8], ice_2: [724, 162, 0.72], dusk_0: [520, 160, 0.86], dusk_1: [486, 128, 0.9], ocean_0: [486, 62, 1], ocean_1: [832, 126, 1], ocean_2: [89, 128, 1], dusk_2: [306, 104, 0.78], arena_0: [470, 170, 0.92], arena_1: [500, 176, 0.92], arena_2: [440, 160, 0.92] };
  const heroOf = (key) => HERO[key] || [480, 160, 0.9];
  const cuts = {};
  function cutout(key, art) { // the painting with its sky taken out, drawn again over whatever stands in the sky
    if (key in cuts) return cuts[key];
    const sd = SEEDS[key]; if (!sd) return (cuts[key] = null);
    try {
      const W = 960, H = 340, N = W * H, c = CV(W, H), x = c.getContext('2d', { willReadFrequently: true }), lv = art.live;
      art.live = null; try { base0(x, { theme: key.slice(0, key.lastIndexOf('_')), variant: +key.slice(-1) }, 0); } finally { art.live = lv; }
      const im = x.getImageData(0, 0, W, H), d = im.data, lab = new Uint8Array(N), auto = sd[0] === 'A', tol = (auto && sd[2]) || 7, stack = new Int32Array(N);
      const flood = (i0) => { if (lab[i0]) return; let n = 0, h = 0; stack[n++] = i0; lab[i0] = 1; const near = (a, b) => abs(d[a * 4] - d[b * 4]) + abs(d[a * 4 + 1] - d[b * 4 + 1]) + abs(d[a * 4 + 2] - d[b * 4 + 2]) < tol; while (h < n) { const i = stack[h++], X = i % W; if (X && !lab[i - 1] && near(i, i - 1)) { lab[i - 1] = 1; stack[n++] = i - 1; } if (X < W - 1 && !lab[i + 1] && near(i, i + 1)) { lab[i + 1] = 1; stack[n++] = i + 1; } if (i >= W && !lab[i - W] && near(i, i - W)) { lab[i - W] = 1; stack[n++] = i - W; } if (i < N - W && !lab[i + W] && near(i, i + W)) { lab[i + W] = 1; stack[n++] = i + W; } } if (auto) { const v = n > 2500 ? 2 : 3; for (let j = 0; j < n; j++) lab[stack[j]] = v; } };
      if (auto) for (let y = 45; y < sd[1]; y += 12) for (let X = 6; X < W; X += 12) flood(y * W + X); else for (let i = 0; i < sd.length; i += 2) flood(sd[i + 1] * W + sd[i]);
      let m = new Uint8Array(N); for (let i = 0; i < N; i++) m[i] = lab[i] === 1 || lab[i] === 2 ? 1 : 0;
      const grow = (v, R) => { for (const s of [1, W]) { const o = new Uint8Array(N); for (let i = 0; i < N; i++) { let q = m[i]; for (let k = 1; k <= R && q !== v; k++) { const a = i - k * s, b = i + k * s; if (a >= 0 && m[a] === v) q = v; if (b < N && m[b] === v) q = v; } o[i] = q; } m = o; } };
      grow(1, 4); grow(0, 3); // close the pinholes left by stars and brush strokes, then step back to the outline
      for (let i = 0; i < N; i++) if (m[i]) { const e = i > W && i < N - W && m[i - 1] && m[i + 1] && m[i - W] && m[i + W]; d[i * 4 + 3] = e ? 0 : 120; }
      x.putImageData(im, 0, 0); cuts[key] = c;
    } catch (e) { cuts[key] = null; } // a canvas that may not be read: the phenomenon is simply drawn in front
    return cuts[key];
  }
  const keyOf = (bd) => (bd ? bd.theme + '_' + (bd.variant || 0) : '');
  const base0 = G.drawBackdrop;
  const pass = (c, f, k, t, h) => { if (!f || k <= 0) return; const o = K; K = k; c.save(); try { f(c, t, h); } catch (e) { console.error('sky', e); } c.restore(); K = o; };
  const tint = (c, id, k) => { const v = V[id]; if (!v.tint || k <= 0) return; c.globalAlpha = Math.min(1, k); c.drawImage(tintOf(id, v.tint), 0, 0); c.globalAlpha = 1; };
  // backdrop with the sky part of a phenomenon behind its scenery
  function drawBack(c, bd, t, id, k) {
    const key = keyOf(bd), art = G.BACKDROP_ART && G.BACKDROP_ART[key], v = V[id], h = heroOf(key);
    const front = v.front === 1 || !!(v.front && v.front.includes(key)), cut = art && (v.sky || (v.hero && !front)) ? cutout(key, art) : null;
    if (!cut) { base0(c, bd, t); if (cut !== null || !SEEDS[key] || !art) pass(c, v.sky, k * (front ? 0.7 : 1), t, h); pass(c, v.hero, k, t, h); return; }
    const lv = art.live;
    art.live = null; try { base0(c, bd, t); } finally { art.live = lv; }
    pass(c, v.sky, k, t, h); if (!front) pass(c, v.hero, k, t, h); c.drawImage(cut, 0, 0);
    if (lv) { c.save(); try { lv.call(art, c, t || 0, G.sceneRnd); } catch (e) { console.error(e); } c.restore(); }
    if (front) pass(c, v.hero, k, t, h);
  }
  // the whole picture at once (previews, tests)
  function picture(c, pid, ai, id, t, k) { const bd = G.PLANETS[pid].areas[ai || 0].backdrop, h = heroOf(keyOf(bd)); k = k == null ? 1 : k; drawBack(c, bd, t, id, k); pass(c, V[id].gnd, k, t, h); tint(c, id, k); pass(c, V[id].air, k, t, h); }

  // ================================================================ the 39 phenomena, as rules
  // eff: see effects below. w: guests (first forms; the stage follows the level). ev: [kind, name, what to do]
  const LIST = [], P = {};
  const add = (id, rare, name, col, line, eff, w, ev) => { const p = { id, pid: id.split('_')[0], rare: !!rare, name, col, line, eff, w, ev: { k: ev[0], n: ev[1], d: ev[2] } }; if (!G.PLANETS[p.pid]) return; LIST.push(p); P[id] = p; };
  add('verda_spore', 0, LL('孢灯雪', 'Spore-Lamp Snow'), '#ffe48a', LL('老树把一年的话写成种子，点着灯寄出去。', 'The old trees put a year of talk into seeds, light a lamp in each, and post them off.'), { el: { moss: 15 } }, ['venom_2a', 'plain_2a'], ['catch', LL('接孢灯', 'Catch Spore Lamps'), LL('孢灯落地就会熄。跑到光圈里，把它们接住。', 'A spore lamp goes out when it touches the ground. Run into the rings of light and catch them.')]);
  add('verda_rain', 0, LL('晴雨双虹', 'Sunshower Twin Rainbows'), '#7fd0ff', LL('太阳没躲，雨也没让，两边各画了一道弯。', 'The sun wouldn\'t hide and the rain wouldn\'t yield, so each drew an arch of its own.'), { el: { tide: 15, flame: -15 } }, ['bolt_2a', 'gale_1a'], ['chase', LL('追虹脚', 'Chase the Rainbow\'s Foot'), LL('彩虹的脚踩在地上会跑。追上它，它就换个地方站。', 'The foot of a rainbow runs about on the ground. Catch up with it, and it moves somewhere else.')]);
  add('verda_root', 1, LL('天根垂落', 'Falling Sky Roots'), '#ffc9e4', LL('有一棵树长在天的那一边。它的根今天够着了这里。', 'There is a tree that grows on the far side of the sky. Today its roots reached this far.'), { regen: 10 }, ['star_1a', 'chime_2a'], ['trace', LL('应根声', 'Answer the Roots'), LL('根尖会依次亮起。记住顺序，再一处一处走过去应它。', 'The root tips light up in turn. Remember the order, then walk to each one and answer it.')]);
  add('marea_jelly', 0, LL('水灯升天', 'Rising Water Lamps'), '#8fe6ff', LL('水母们以为天是更深的海。', 'The jellyfish take the sky for a deeper sea.'), { el: { tide: 15 } }, ['star_1a', 'bolt_2a'], ['chase', LL('送水灯', 'Send Off the Water Lamp'), LL('有一只小水灯找不到上去的路。追上它，轻轻托它一把。', 'One little water lamp can\'t find the way up. Catch up with it and give it a gentle lift.')]);
  add('marea_mist', 0, LL('白潮雾', 'White Tide Fog'), '#dbe8f0', LL('雾里有船经过，船上的人也以为雾里有人经过。', 'A boat passes in the fog. The people aboard think someone is passing in the fog, too.'), { acc: -10, quick: 'stat' }, ['shade_1a', 'frost_2a'], ['visit', LL('雾里的船', 'The Boat in the Fog'), LL('有人提着灯在雾里等。去看看。', 'Someone with a lantern is waiting in the fog. Go and see.')]);
  add('marea_sea', 1, LL('天海倒悬', 'Upside-Down Sea'), '#4fc0f5', LL('另一片海翻过来盖在头顶，鱼从那边看着我们，也觉得我们在倒着游。', 'Another sea has turned over and settled above us. The fish look down from it and think we are the ones swimming upside down.'), { slow: 1 }, ['star_1a', 'frost_2a'], ['catch', LL('接天鱼', 'Catch Sky Fish'), LL('天上的小鱼会漏下来几条。接住它们，再放回水里。', 'A few small fish will slip out of the sky. Catch them and put them back in the water.')]);
  add('pyra_ash', 0, LL('灰雪', 'Ash Snow'), '#c8b8bc', LL('火山叹了一口很长的气，落下来是温的。', 'The volcano let out one very long sigh. It comes down warm.'), { el: { flame: 15, frost: -15 } }, ['gear_1a', 'plain_2a'], ['catch', LL('拾暖烬', 'Gather Warm Embers'), LL('灰里夹着还没凉的火种。趁它落地前后赶过去捡。', 'There are embers still alive in the ash. Get to them as they land and pick them up.')]);
  add('pyra_whirl', 0, LL('火旋游行', 'Fire-Whirl Parade'), '#ff9a4d', LL('三条火站起来，在河谷里散步。', 'Three flames got to their feet and went for a walk in the valley.'), { st: ['burn', 12] }, ['gale_1a', 'brawl_1a'], ['ring', LL('走风眼', 'Walk the Calm Eye'), LL('火旋中间有一小圈安静的地方，会慢慢移动。跟着它走。', 'In the middle of the fire whirl is a small calm place that drifts along. Walk with it.')]);
  add('pyra_twin', 1, LL('坠日', 'Falling Sun'), '#ffb53c', LL('第二个太阳是熔的。它低头看这颗星球，看着看着，滴了下来。', 'The second sun is molten. It bent down to look at this planet, and looked so long that it dripped.'), { low: 25 }, ['star_1a', 'rock_1a'], ['catch', LL('盛日滴', 'Catch Sun Drops'), LL('日滴落地会烫出一圈光。站进光里，把它盛住。', 'A sun drop burns a ring of light where it lands. Stand in the light and catch it.')]);
  add('volta_ball', 0, LL('滚雷珠', 'Rolling Thunder Pearls'), '#ffe14d', LL('雷不想劈了，想滚一会儿。', 'The thunder is tired of striking. It would like to roll for a while.'), { el: { bolt: 15 } }, ['gear_2a', 'plain_1a'], ['ring', LL('遛雷珠', 'Walk the Thunder Pearl'), LL('最大的一颗愿意让你陪着走。待在它脚下的光圈里。', 'The biggest one doesn\'t mind company. Stay in the ring of light beneath it.')]);
  add('volta_tree', 0, LL('赤电树', 'Red Lightning Trees'), '#ff5a80', LL('云的背面也会开花，红的，只开一眨眼。', 'Clouds flower on their far side too. The flowers are red, and last a blink.'), { crit: 10 }, ['flame_2a', 'shade_3a'], ['trace', LL('记电花', 'Remember the Sparks'), LL('电花依次落在地上。记住先后，照着走一遍。', 'The sparks land one after another. Remember the order, then walk it.')]);
  add('volta_still', 1, LL('停雷', 'Halted Thunder'), '#c4b0ff', LL('一道雷劈到一半，忽然想不起来自己要去哪。雨也停在半空，等它想。', 'Halfway down, a bolt of lightning forgot where it was going. The rain has stopped in midair to let it think.'), { quick: 'stat', el: { bolt: 15 } }, ['star_1a', 'chime_1a'], ['catch', LL('摘停雨', 'Pick Halted Rain'), LL('悬着的雨滴里封着光。在它们想起要落之前摘下来。', 'There is light sealed in the hanging raindrops. Pick them before they remember to fall.')]);
  add('terron_sand', 0, LL('赤砂幕', 'Red Sand Veil'), '#f0b060', LL('沙子排着队搬家，经过谁就把谁擦亮一点。', 'The sand is moving house in single file, and gives everyone it passes a little polish.'), { el: { rock: 15 } }, ['chime_1a', 'gale_1a'], ['visit', LL('裹砂的旅商', 'The Sand-Wrapped Trader'), LL('砂幕里有一串驼铃。走近听听。', 'There are camel bells inside the sand veil. Go closer and listen.')]);
  add('terron_float', 0, LL('浮岩时', 'Hour of Floating Stones'), '#ffe08a', LL('石头偶尔也想知道，轻是什么感觉。', 'Now and then, even a stone wants to know how it feels to be light.'), { el: { gale: 15, rock: -15 } }, ['gale_2a', 'star_1a'], ['catch', LL('捞浮石', 'Net Floating Stones'), LL('刻着字的小石头正往天上飘。飘高之前捞住它。', 'Small stones with words carved on them are drifting skyward. Net them before they get too high.')]);
  add('terron_meteor', 1, LL('群星叩门', 'Stars at the Door'), '#ff9a4d', LL('它们敲了一整夜的门。门不开，就把自己扔了进来。', 'They knocked at the door all night. It didn\'t open, so they threw themselves in.'), { first: 25 }, ['star_1a', 'flame_1a'], ['catch', LL('迎陨星', 'Meet the Meteors'), LL('盯住地上变大的影子，在星石落下时赶到。', 'Watch for the shadows growing on the ground, and be there when the stars come down.')]);
  add('aeris_feather', 0, LL('万羽风', 'Wind of Ten Thousand Feathers'), '#a8ecdc', LL('不知道是哪只大鸟，把整个秋天的羽毛一次换完了。', 'Some great bird, nobody knows which, has shed a whole autumn of feathers at once.'), { el: { gale: 15 } }, ['plain_2a', 'shade_3a'], ['chase', LL('追金羽', 'Chase the Golden Feather'), LL('有一根金色的羽毛不肯落地。追上它。', 'One golden feather refuses to land. Catch up with it.')]);
  add('aeris_halo', 0, LL('三日同天', 'Three Suns'), '#ffd05a', LL('两个是假的。它们自己也知道，所以站得格外直。', 'Two of them are fake. They know it, so they stand up extra straight.'), { el: { star: 15, shade: -15 } }, ['star_1a', 'flame_1a'], ['trace', LL('数日影', 'Count the Sun Shadows'), LL('三个太阳轮流在地上投下光。记住次序，走一遍。', 'The three suns take turns casting light on the ground. Remember the order and walk it.')]);
  add('aeris_whale', 1, LL('云鲸过境', 'Cloud Whale Passing'), '#dffaff', LL('云里住着一个比岛还大的好脾气。它每次路过，风都会先让开。', 'In the clouds lives something bigger than an island, and very good-natured. When it passes, even the wind steps aside.'), { shield: 10 }, ['star_1a', 'frost_2a', 'plain_2a'], ['ring', LL('走鲸影', 'Walk in the Whale\'s Shadow'), LL('云鲸的影子正从地上经过。走在影子里，它会知道有人作伴。', 'The cloud whale\'s shadow is crossing the ground. Walk in it, and the whale will know it has company.')]);
  add('nebula_river', 0, LL('星屑潮', 'Stardust Tide'), '#d9b8ff', LL('一条河没有岸，也没有水。', 'A river with no banks, and no water either.'), { el: { star: 15 } }, ['chime_1a', 'gale_2a'], ['catch', LL('淘星屑', 'Pan for Stardust'), LL('潮头溅起的星屑会落在脚边。赶在熄灭前拾起。', 'Stardust splashed up by the tide will land at your feet. Pick it up before it goes out.')]);
  add('nebula_line', 0, LL('连星成形', 'Self-Drawn Constellations'), '#9fd8ff', LL('星星们闲着没事，自己把自己连成了画。', 'The stars had nothing to do, so they joined themselves up into pictures.'), { chain: 12 }, ['frost_1a', 'chime_2a'], ['trace', LL('续星线', 'Continue the Star Lines'), LL('看它们怎么连，再用脚步连一遍。', 'Watch how they connect, then connect them again with your own steps.')]);
  add('nebula_eye', 1, LL('渊眼', 'Eye of the Abyss'), '#ffb35a', LL('黑的那一点不是洞，是瞳孔。它在看你，不眨。', 'That black point is not a hole. It is a pupil. It is looking at you, and it doesn\'t blink.'), { all: 20 }, ['shade_2a', 'venom_3a'], ['ring', LL('定心圈', 'The Still Circle'), LL('到处都在往眼里落，只有一圈地面是静的。它在移动，别离开它。', 'Everything is falling into the eye except one still circle of ground. It moves. Don\'t leave it.')]);
  add('mire_wisp', 0, LL('鬼灯游', 'Ghost Lamp Stroll'), '#a8ff7a', LL('沼泽的灯自己出来散步，见了人还会点头。', 'The lamps of the marsh are out for a stroll. They nod to anyone they meet.'), { el: { venom: 15 } }, ['shade_1a', 'moss_2a'], ['chase', LL('跟鬼灯', 'Follow the Ghost Lamp'), LL('最小的那盏总回头看你。跟上它。', 'The smallest one keeps looking back at you. Follow it.')]);
  add('mire_bubble', 0, LL('泡汛', 'Bubble Flood'), '#ffb0e4', LL('水底下有人在说话，一个泡是一个字。', 'Someone is talking under the water. Every bubble is a word.'), { shield: 8 }, ['plain_2a', 'moss_1a'], ['catch', LL('捧字泡', 'Cup the Word Bubbles'), LL('字泡从水里冒上来，升高就破。趁低的时候捧住。', 'Word bubbles rise from the water and burst when they get high. Cup them while they\'re low.')]);
  add('mire_cap', 1, LL('巨伞撑天', 'Giant Parasols'), '#ff8ae0', LL('天上撑开三把伞。下的不是雨，是伞自己。', 'Three parasols have opened in the sky. What falls isn\'t rain. It\'s the parasols themselves.'), { st: ['poison', 18], drunk: 15 }, ['moss_2a', 'shade_3a', 'star_1a'], ['trace', LL('听伞骨', 'Listen to the Parasol Ribs'), LL('伞骨一根一根地响，响一声，地上亮一处。照着走。', 'The ribs sound one by one, and with each note a spot on the ground lights up. Walk where they lead.')]);
  add('ferra_spark', 0, LL('焊花雨', 'Welding Rain'), '#ffb347', LL('没有人下令。机器们决定今晚把天花板修好。', 'Nobody gave the order. The machines simply decided that tonight they would mend the ceiling.'), { el: { gear: 15 } }, ['flame_1a', 'rock_2a'], ['ring', LL('替班', 'Cover the Shift'), LL('一圈照明灯在巡线，替它走完这一班。', 'A ring of work lights is on patrol. Walk the rest of the shift for it.')]);
  add('ferra_mag', 0, LL('磁潮', 'Magnetic Tide'), '#8ab8ff', LL('所有的螺丝同时想起了北方。', 'All the screws remembered north at the same moment.'), { st: ['para', 12] }, ['bolt_3a', 'brawl_1a'], ['catch', LL('拾零件', 'Pick Up Parts'), LL('浮起来的零件会停一小会儿。趁它们还没被吸走。', 'The floating parts hang still for a little while. Get them before they\'re pulled away.')]);
  add('ferra_ghost', 1, LL('归航影', 'Homebound Ghost Ship'), '#7ff4f0', LL('六十年前没等到的那艘船，今天在灯塔的记忆里靠了岸。', 'The ship that never came in, sixty years ago, has docked today in the lighthouse\'s memory.'), { quick: 'stat' }, ['star_1a', 'shade_2a'], ['trace', LL('打灯语', 'Signal with Lamps'), LL('跑道灯在问话。记住它闪的顺序，用同样的顺序回答。', 'The runway lamps are asking something. Remember the order of the flashes, and answer in the same order.')]);
  add('glacia_dust', 0, LL('钻石尘', 'Diamond Dust'), '#d8f6ff', LL('冷到连空气都想把自己收好，叠成一粒一粒的。', 'It is so cold that even the air wants to put itself away, folded into grains.'), { el: { frost: 15 } }, ['gale_2a', 'star_1a'], ['catch', LL('收冰晶', 'Collect Ice Crystals'), LL('最大的几粒会慢慢落下来。接在掌心里。', 'The largest grains come down slowly. Catch them in your palm.')]);
  add('glacia_aurora', 0, LL('极光帘', 'Aurora Blinds'), '#7affc0', LL('夜把窗帘拉上，又忍不住掀开一角。', 'The night drew its curtains, then couldn\'t help lifting a corner.'), { guard: 1 }, ['star_1a', 'chime_1a'], ['visit', LL('数光的人', 'The Light-Counter'), LL('有人坐在光底下，数到了一个很大的数。', 'Someone is sitting under the lights. They have counted to a very large number.')]);
  add('glacia_flower', 1, LL('六出天花', 'Six-Petaled Sky'), '#bff0ff', LL('整片天空结成了一朵雪花。它转得很慢，怕惊醒底下睡着的那位。', 'The whole sky has frozen into one snowflake. It turns very slowly, so as not to wake the one asleep below.'), { soft: 15 }, ['star_1a', 'gale_3a'], ['trace', LL('描花瓣', 'Trace the Petals'), LL('六瓣依次亮起。跟着它，在地上描一朵一样的。', 'Six petals light up in turn. Follow them, and trace one just like it on the ground.')]);
  add('umbra_flock', 0, LL('影羽潮', 'Shadow-Feather Tide'), '#b094ff', LL('几百只影子鸟共用一个念头，飞过来，又改了主意。', 'Several hundred shadow birds share a single thought. They fly over, then change their mind.'), { el: { shade: 15 } }, ['gale_2a', 'plain_2a'], ['chase', LL('找领头影', 'Find the Lead Shadow'), LL('有一只总比别的先转弯。盯住它，追上去。', 'One of them always turns before the rest. Keep your eye on it and catch up.')]);
  add('umbra_lamp', 0, LL('灯河', 'River of Lamps'), '#ffb347', LL('镇上的人把没寄出去的话折成灯。今晚一起放。', 'The townspeople have folded the words they never sent into lamps. Tonight they let them go together.'), { el: { flame: 15, shade: -15 } }, ['flame_3a', 'plain_1a'], ['catch', LL('托灯', 'Lift the Lamps'), LL('有些灯飞不起来，会歇在地上。扶它一把。', 'Some lamps can\'t get off the ground and stop there to rest. Give them a hand.')]);
  add('umbra_ecl', 1, LL('长夜蚀', 'Long Night Eclipse'), '#ffe9b8', LL('傍晚停了一百年，今天终于有人把它吹灭了。', 'Dusk stood still for a hundred years. Today someone finally blew it out.'), { el: { shade: 20 }, crit: 10 }, ['star_1a', 'star_3a'], ['ring', LL('守日缝', 'Guard the Sun\'s Seam'), LL('黑日边上漏下一束光，在地上慢慢走。守住它，别让它断。', 'A thread of light leaks from the edge of the black sun and moves slowly over the ground. Stay with it. Don\'t let it break.')]);
  add('agon_drum', 0, LL('尘鼓天', 'Dust-Drum Sky'), '#ffc070', LL('地底下有一面鼓。没人见过敲鼓的人，只见过灰跳起来。', 'There is a drum under the ground. No one has seen the drummer, only the dust jumping.'), { el: { brawl: 15 } }, ['rock_1a', 'gear_1a'], ['ring', LL('踩鼓点', 'Step to the Drum'), LL('鼓心的光圈在场上走，站在里面，跟上拍子。', 'The ring at the heart of the drum moves around the field. Stand inside it and keep the beat.')]);
  add('agon_silk', 0, LL('赤绫风', 'Red Ribbon Wind'), '#ff6a5a', LL('赢过的人把绫带系在风上，风替他们走遍全场。', 'Those who have won tie their ribbons to the wind, and the wind runs the lap of honor for them.'), { quick: 'phys' }, ['gale_3a', 'flame_2a'], ['chase', LL('夺彩绫', 'Snatch the Ribbon'), LL('最短的那条绫带会逗人。抓住它。', 'The shortest ribbon is a tease. Grab hold of it.')]);
  add('agon_giant', 1, LL('古斗影', 'Ancient Duel Shadows'), '#ffd23f', LL('第一场比试的两位，至今没分出胜负。每隔一阵，天上就接着打。', 'The two from the very first bout still haven\'t settled it. Every so often they pick it up again in the sky.'), { under: 25 }, ['brawl_2a', 'rock_1a'], ['catch', LL('接拳星', 'Catch Fist Sparks'), LL('两拳相碰，火星会落到场上。接得住，才算看懂了。', 'When the two fists meet, sparks fall on the field. Only those who catch them have really followed the fight.')]);
  add('sona_glass', 0, LL('琉璃雨', 'Glass Rain'), '#ffb8e4', LL('沙海唱得太高，把天唱碎了一小块。每一片落下来，都还在响。', 'The sand sea sang too high and broke off a bit of sky. Every piece is still ringing as it falls.'), { el: { chime: 15 } }, ['frost_1a', 'star_1a'], ['catch', LL('接琉璃', 'Catch the Glass'), LL('碎片落地就哑了。在它还响着的时候接住。', 'The shards go silent when they land. Catch them while they are still ringing.')]);
  add('sona_wave', 0, LL('声纹天', 'Soundwave Sky'), '#ff9ad0', LL('声音终于有了样子。沙子最先看懂，排好了队。', 'Sound has a shape at last. The sand was first to read it, and has lined up in rows.'), { quick: 'spec' }, ['bolt_2a', 'gear_3a'], ['trace', LL('走音谱', 'Walk the Score'), LL('沙面依次亮起几个音。按先后踩一遍。', 'A few notes light up on the sand in turn. Step on them in the same order.')]);
  add('sona_mirage', 1, LL('倒城', 'Inverted City'), '#ffd86b', LL('一座城挂在天上，灯火通明。那里的人说，他们也看见了一座倒着的沙漠。', 'A city hangs in the sky with all its lamps lit. The people there say they can see a desert too, upside down.'), { acc: -10, crit: 15 }, ['star_1a', 'shade_2a', 'plain_2a'], ['chase', LL('追门影', 'Chase the Gate\'s Shadow'), LL('那座城的门，影子落在沙上，会自己走。追到它关上为止。', 'The shadow of the city\'s gate falls on the sand and walks by itself. Follow it until the gate closes.')]);

  const elN = (e) => (G.ELS[e] ? G.ELS[e].name : e), STN = { burn: LL('灼伤', 'Burn'), poison: LL('中毒', 'Poison'), para: LL('麻痹', 'Paralysis'), sleep: LL('睡眠', 'Sleep') }, CATN = { stat: LL('变化招式', 'Support moves'), phys: LL('物理招式', 'Physical moves'), spec: LL('特殊招式', 'Spirit moves') };
  const stageAt = (sp, lv) => { let s = sp; while (G.SPECIES[s] && G.SPECIES[s].evo && lv >= G.SPECIES[s].evo.lv) s = G.SPECIES[s].evo.to; return s; };
  function effText(p) {
    const e = p.eff, o = [];
    if (e.el) for (const k in e.el) o.push(LL(`${elN(k)}系招式威力 ${e.el[k] > 0 ? '+' : '−'}${abs(e.el[k])}%`, `${elN(k)} moves ${e.el[k] > 0 ? '+' : '−'}${abs(e.el[k])}% power`));
    if (e.all) o.push(LL(`所有招式威力 +${e.all}%`, `All moves +${e.all}% power`));
    if (e.low) o.push(LL(`体力低于一半的一方，招式威力 +${e.low}%`, `Whoever is below half HP: moves +${e.low}% power`));
    if (e.under) o.push(LL(`体力比例较低的一方，招式威力 +${e.under}%`, `Whoever has the lower share of HP: moves +${e.under}% power`));
    if (e.first) o.push(LL(`每只星灵上场后的第一次命中，威力 +${e.first}%`, `Each Lumen\'s first hit after stepping in: +${e.first}% power`));
    if (e.chain) o.push(LL(`连续使用同一属性的招式，威力 +${e.chain}%`, `Using the same element twice in a row: +${e.chain}% power`));
    if (e.soft) o.push(LL(`受到的招式伤害 −${e.soft}%`, `Damage taken from moves −${e.soft}%`));
    if (e.st) o.push(LL(`招式命中后有 ${e.st[1]}% 几率使对手${STN[e.st[0]]}`, `Moves have a ${e.st[1]}% chance to cause ${STN[e.st[0]].toLowerCase()}`));
    if (e.drunk) o.push(LL(`中毒的一方，招式威力 +${e.drunk}%`, `Whoever is poisoned: moves +${e.drunk}% power`));
    if (e.slow) o.push(LL('速度较慢的一方先出手', 'The slower side moves first'));
    if (e.quick) o.push(LL(`${CATN[e.quick]}抢先一步（先制 +1）`, `${CATN[e.quick]} come out first (priority +1)`));
    if (e.crit) o.push(LL(`会心率 +${e.crit}%`, `Critical rate +${e.crit}%`));
    if (e.acc) o.push(LL(`招式命中率 −${abs(e.acc)}%`, `Move accuracy −${abs(e.acc)}%`));
    if (e.regen) o.push(LL(`每逢双数回合，恢复 1/${e.regen} 体力`, `Every even turn restores 1/${e.regen} of max HP`));
    if (e.guard) o.push(LL('不会陷入异常状态', 'No one can get a status condition'));
    if (e.shield) o.push(LL(`星灵首次上场时披上一层光膜，吸收相当于 ${e.shield}% 体力的伤害`, `On first stepping in, each Lumen gets a film of light that absorbs damage equal to ${e.shield}% of its HP`));
    return o.join(LL('；', '; '));
  }
  const hidden = (pid, lv) => stageAt(G.PLANETS[pid].el + '_3a', lv);
  function wildText(p) { const lv = G.PLANETS[p.pid].lv, n = p.w.filter((s) => G.SPECIES[s]).map((s) => G.SPECIES[stageAt(s, lv[0])].name); return LL(`来客：${n.join('、')}`, `Visitors: ${n.join(', ')}`) + (p.rare ? LL(`；平时藏起来的${G.SPECIES[hidden(p.pid, lv[0])].name}会走出来；辉光体出现几率 ×4`, `; ${G.SPECIES[hidden(p.pid, lv[0])].name}, usually hidden, comes out; Radiant odds ×4`) : LL('；辉光体出现几率 ×2', '; Radiant odds ×2')); }

  // ================================================================ state and schedule
  const CYC = 900, LAST = 240, FADE = 5; // seconds of play: one cycle, how long a phenomenon lasts, how long it takes to come up
  const places = () => (G.allPlanets ? G.allPlanets() : G.PLANET_ORDER).filter((id) => LIST.some((p) => p.pid === id));
  const open = (pid) => G.planetUnlocked(G.PLANETS[pid]);
  const awake = () => !!(G.S && G.S.started && (G.S.sky || G.S.stats.wins >= 3 || G.S.flags.boss_verda));
  const st = () => { const S = G.S; if (!S.sky || typeof S.sky !== 'object') S.sky = { clock: 0, seed: Math.floor(Math.random() * 1e6), seen: {}, ev: {}, mark: 2, done: {}, got: {}, lum: {}, met: 0 }; const s = S.sky; for (const k of ['seen', 'ev', 'done', 'got', 'lum']) if (!s[k] || typeof s[k] !== 'object') s[k] = {}; if (!(s.clock >= 0)) s.clock = 0; if (!(s.mark >= 0)) s.mark = 0; return s; };
  const peek = () => (awake() ? st() : null);
  const h01 = (a, b, c) => { let q = (a * 374761393 + b * 668265263 + c * 2147483647 + st().seed * 1274126177) | 0; q = Math.imul(q ^ (q >>> 13), 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  let force = null; // demo / tests: { pid, id }
  // the two windows of cycle k at a place; one cycle in ten ends with the rare one, a different one at each place
  function windows(pid, k) {
    const i = places().indexOf(pid), L = LIST.filter((p) => p.pid === pid), com = L.filter((p) => !p.rare), rare = L.find((p) => p.rare), base = k * CYC + i * 67, f = h01(i, k, 1) < 0.5 ? 0 : 1;
    const a = i === 0 && k === 0 ? 24 : base + 60 + Math.floor(h01(i, k, 2) * 3) * 60, b = base + 480 + Math.floor(h01(i, k, 3) * 3) * 60;
    return [{ p: com[f], a, b: a + LAST }, { p: (k + i * 3 + 9) % 10 === 0 ? rare : com[1 - f], a: b, b: b + LAST }];
  }
  function forecast(pid, t0, t1) {
    let o = []; for (let k = Math.floor(t0 / CYC) - 2; k <= Math.floor(t1 / CYC) + 1; k++) if (k >= -1) o.push(...windows(pid, k));
    const u = st().pull; if (u && P[u.id] && P[u.id].pid === pid) { o = o.filter((w) => w.b <= u.a || w.a >= u.b || w.a < u.a).map((w) => (w.b > u.a && w.a < u.a ? { p: w.p, a: w.a, b: u.a } : w)); o.push({ p: P[u.id], a: u.a, b: u.b, pull: 1 }); }
    return o.filter((w) => w.b > t0 && w.a < t1 && w.b > 0 && w.b - w.a > 20).sort((x, y) => x.a - y.a);
  }
  const memo = { t: -1, m: {} };
  function now(pid) { // what is in the sky of a place: { p, a, b, k } or null
    if (force) return force.pid === pid ? { p: P[force.id], a: force.a, b: Infinity, k: 1 } : null;
    if (!awake() || !pid) return null; const t = st().clock, q = Math.floor(t * 2) + (st().pull ? 0.5 : 0); if (memo.t !== q || memo.s !== G.S) { memo.t = q; memo.m = {}; memo.s = G.S; }
    if (!(pid in memo.m)) memo.m[pid] = forecast(pid, t, t + 1)[0] || null;
    const w = memo.m[pid]; if (!w || t < w.a || t >= w.b) return null; return { p: w.p, a: w.a, b: w.b, k: Math.min(1, (t - w.a) / FADE, (w.b - t) / FADE) };
  }
  const nextRare = (span) => { const t = st().clock; let b = null; for (const pid of places()) if (open(pid)) for (const w of forecast(pid, t, t + span)) if (w.p.rare && (!b || w.a < b.a)) b = w; return b; };
  const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const world = () => (G.sceneName === 'world' && G.worldState ? G.worldState() : null);
  const here = () => { const w = world(); return w ? now(w.planet.id) : null; };

  // ================================================================ which creatures show up
  const lists = new Map();
  Object.values(G.PLANETS).forEach((pl) => (LIST.some((p) => p.pid === pl.id) ? pl.areas : []).forEach((a) => {
    let own = a.spawns;
    Object.defineProperty(a, 'spawns', { enumerable: true, configurable: true, set(v) { own = v; }, get() {
      // (in the first ten seconds almost every newcomer is a guest)
      const w = world(); if (!w || w.area !== a) return own; const n = now(pl.id); if (!n) return own;
      const boost = !force && st().clock - n.a < 10 ? 6 : 1, key = a.id + n.p.id + boost; let l = lists.get(key); if (l && l.own === own) return l; if (!own || !own.length) return own;
      const lo = Math.min(...own.map((s) => s.lvMin)), hi = Math.max(...own.map((s) => s.lvMax)), L = (G.terrain.LAY || {})[a.id] || {}, tot = own.reduce((q, s) => q + (s.rare ? 0 : s.weight || 1), 0) || 40;
      l = own.slice(); l.own = own; const guests = n.p.w.map((sp) => stageAt(sp, lo)).filter((sp) => G.SPECIES[sp] && (!G.terrain.isSwim(sp) || (L.hab && L.hab[sp.slice(0, -1)])));
      guests.forEach((sp) => l.push({ sp, lvMin: lo, lvMax: Math.max(lo, hi - 1), weight: (boost * tot * (n.p.rare ? 0.7 : 0.6)) / guests.length, sky: 1 }));
      if (n.p.rare) l.push({ sp: hidden(pl.id, lo), lvMin: Math.max(lo, 1), lvMax: hi, weight: tot * 0.4, sky: 1 });
      lists.set(key, l); return l;
    } });
  }));
  const lum0 = G.rollLum; if (lum0) G.rollLum = (k) => { const n = here(); return lum0((k || 1) * (n ? (n.p.rare ? 4 : 2) : 1)); };

  // ================================================================ battles
  let B = null; // the battle under a sky: { opts, p, on, told, seen }
  const live = (s) => !!(s && s.mon && s.mon.hp > 0 && !s.captured);
  const pace = (s) => { const n = s.st.spe; return G.statsOf(s.mon).spe * (n >= 0 ? (2 + n) / 2 : 2 / (2 - n)) * (s.mon.status === 'para' ? 0.5 : 1); };
  function hooks(p, X) {
    const e = p.eff, frac = (x) => x.mon.hp / x.b.maxHp(x.mon), other = (x) => (x.foe.mon ? x.foe.mon.hp / x.b.maxHp(x.foe.mon) : 0), pc = (v, q) => v * (1 + q / 100);
    const why = (x, M) => (e.el && e.el[M.el] ? LL(`${elN(M.el)}系招式${e.el[M.el] > 0 ? '更有力' : '使不上力'}了！`, `${elN(M.el)} moves ${e.el[M.el] > 0 ? 'hit harder' : 'can\'t find their strength'} under this sky!`) : e.low && frac(x) < 0.5 ? LL('越是吃力，越是发亮！', 'The harder it gets, the brighter it burns!') : e.under && frac(x) < other(x) ? LL('落后的一方不肯认输！', 'The one behind won\'t give in!') : e.first && !x.mem.sky_hit ? LL('第一击带着星石的分量！', 'The first blow lands with the weight of a star!') : e.chain && x.mem.sky_el === M.el && M.el ? LL('和上一招连成了线！', 'It joins up with the last move!') : e.drunk && x.mon.status === 'poison' ? LL('毒意上头，出手更重了！', 'The poison goes to its head, and it strikes harder!') : '');
    const f = { quiet: true,
      outPower(x, v, M) { if (e.el && e.el[M.el]) v = pc(v, e.el[M.el]); if (e.all) v = pc(v, e.all); if (e.low && frac(x) < 0.5) v = pc(v, e.low); if (e.under && frac(x) < other(x)) v = pc(v, e.under); if (e.first && !x.mem.sky_hit) v = pc(v, e.first); if (e.chain && M.el && x.mem.sky_el === M.el) v = pc(v, e.chain); if (e.drunk && x.mon.status === 'poison') v = pc(v, e.drunk); return v; },
      afterAttack(x, h) { const w = why(x, h.M), k = x.self.key; x.mem.sky_hit = 1; x.mem.sky_el = h.M.el; if (w && !X.told[k]) { X.told[k] = 1; x.notice(w); } if (e.st && h.total > 0 && Math.random() * 100 < e.st[1] && x.canInflict(x.foe, e.st[0])) { x.announce(); x.inflict(x.foe, e.st[0]); } },
      enter(x) { if (!X.told.all) { X.told.all = 1; x.notice(LL(`${effText(p)}。双方都一样。`, `${effText(p)}. The same goes for both sides.`)); } if (e.shield) for (const s of [x.self]) { const n = Math.max(1, Math.floor((x.b.maxHp(s.mon) * e.shield) / 100)); if (!X.seen.has(s.mon) && s.shield < n) { X.seen.add(s.mon); x.shield(n, p.name); } } } };
    if (e.soft) f.inDamage = (x, v) => v * (1 - e.soft / 100);
    if (e.crit) f.critRate = (x, v) => Math.min(1, v + e.crit / 100);
    if (e.acc) f.accuracy = (x, v) => v * (1 + e.acc / 100);
    if (e.slow) f.priority = (x, v) => (live(x.foe) && pace(x.self) < pace(x.foe) ? v + 1 : v);
    if (e.guard) f.blockStatus = () => true;
    if (e.regen) f.endTurn = (x) => { if (x.b.turnNo % 2 === 0 && x.hpFrac() < 1) x.heal(1 / e.regen); };
    return { kind: 'sky', id: 'sky', def: { name: p.name }, fx: f };
  }
  (G.battleExt = G.battleExt || []).push((side, b) => { if (!B || !B.on || b.opts !== B.opts) return null; return B.src || (B.src = [hooks(B.p, B)]); });
  if (G.Battle) { const create0 = G.Battle.create; G.Battle.create = (o) => {
    const b = create0(o), q = B && B.on && B.opts === o && B.p.eff.quick; if (!q) return b; const turn = b.turn;
    b.turn = (a) => { const M = new Set(); for (const s of [b.p, b.f]) if (s.mon) for (const v of s.mon.moves) if (G.MOVES[v.id] && G.MOVES[v.id].cat === q) M.add(G.MOVES[v.id]); M.forEach((m) => { m.pri = (m.pri || 0) + 1; }); try { return turn(a); } finally { M.forEach((m) => { m.pri -= 1; }); } }; return b;
  }; }
  const arm = (o, p, on) => { B = { opts: o, p, on, told: {}, seen: new Set() }; return B; };
  const start0 = G.startBattle;
  G.startBattle = (o) => {
    const w = world(), n = w && now(w.planet.id); if (!n || !o) { if (G.sceneName !== 'battle') B = null; return start0(o); }
    const run = (on) => { arm(o, n.p, on); start0(o); if (G.sceneName !== 'battle') B = null; }, a = w.area;
    if (o.kind === 'wild' && o.canCatch && !o.name && o.backdrop === a.backdrop && (o.foes || []).every((m) => /_[123][abc]$/.test(m.sp))) return run(true);
    if (o.kind === 'boss' && a.boss && o.name === a.boss.name && !G.S.flags[a.boss.flag]) { // the guardian of the story: only if the player wants it
      if (!G.PLANET_ORDER.some((id) => G.PLANETS[id].areas.some((v) => v.boss && G.S.flags[v.boss.flag]))) return run(false); // the very first guardian: no extra question
      const end = o.onEnd; let m = null;
      m = G.ui.modal({ title: LL('天象正盛', 'The Sky Is in Full Show'), compact: true, cls: 'sk-ask', body: E('div', {}, [E('p', {}, [LL(`${o.name}抬头看了看天。此刻是「`, `${o.name} looks up at the sky. Right now: `), E('b', { style: 'color:' + n.p.col, text: n.p.name }), LL('」。', '.')]), E('p', { class: 'sk-eff', text: effText(n.p) + LL('。双方都一样。', '. The same goes for both sides.') }), E('p', { class: 'muted', text: LL('平常迎战：天象不影响这一场，和平时完全相同。天象下迎战：按上面的规则打，胜利后多得 3 枚天痕。', 'Fight as Usual: the sky plays no part, and the battle is the same as always. Fight Under This Sky: the rules above apply, and a win earns 3 extra Sky Traces.') })]), buttons: [
        { label: LL('天象下迎战', 'Fight Under This Sky'), onClick: (c) => { c(); o.onEnd = (res) => { if (end) end(res); if (res && res.win) { st().mark += 3; G.ui.toast(LL('在天象下赢得了认可，获得天痕 ×3', 'You won its respect under this sky. Sky Traces ×3')); G.save(); } }; run(true); } }, { label: LL('平常迎战', 'Fight as Usual'), primary: true, onClick: (c) => { c(); run(false); } }] });
      return m;
    }
    return run(false);
  };

  // ================================================================ the short event of every phenomenon
  // kinds: catch (things land or leave, be there in time) · chase (it moves on when you reach it) · trace (repeat an order)
  //        ring (stay inside a moving circle) · visit (somebody who is only here now). A rare one ends with a guest.
  let ev = null; // { key, w, area, x, y, phase: 'idle' | 'run' | 'guest' | 'over', ... }
  const free = (w, o) => { // a place to stand, reachable, clear of exits and people
    const nav = w.T.nav, a = w.area, W = w.walk, p = w.player; let best = null, bs = -1e9;
    // a marker or a guest is clicked (box 32 x 92): it also keeps off everything else that takes clicks there, ores above all
    const fw = o.ents && G.follow && G.follow.SPOTS ? G.follow.SPOTS[a.id] || [] : [], box = o.ents ? (a.ores || []).map((e) => ({ x: e.x, y: e.y, hw: 22, h: 40 })).concat((a.npcs || []).map((e) => ({ x: e.x, y: e.y, hw: 26, h: 72 })), fw.map((e) => ({ x: e.x, y: e.y, hw: e.pool ? 36 : e.hw, h: 90 }))) : [];
    for (let i = 0; i < (o.ents ? 240 : 60); i++) {
      const x = G.rand(Math.max(70, W.x0), Math.min(890, W.x1)), y = G.rand(Math.max(372, W.y0), Math.min(556, W.y1)); if (!nav.free(x, y) || !nav.same(p, { x, y })) continue;
      let s = 0; for (const e of a.exits || []) s = Math.min(s, Math.hypot(e.x - x, (e.y - y) * 1.3) - 96); for (const e of a.npcs || []) s = Math.min(s, Math.hypot(e.x - x, e.y - y) - 52); if (a.boss) s = Math.min(s, Math.hypot(a.boss.x - x, a.boss.y - y) - 120); if (o.ents) for (const e of w.T.ents) s = Math.min(s, Math.hypot(e.x - x, e.y - y) - 46);
      for (const e of box) s = Math.min(s, Math.max(Math.abs(e.x - x) - e.hw - 38, e.y - e.h - y - 18, y - 98 - e.y - 12) * 3);
      s *= 6; if (o.from) { const d = Math.hypot(o.from.x - x, o.from.y - y); s -= Math.max(0, o.min - d) * 2 + Math.max(0, d - o.max) * 2; } for (const q of o.apart || []) s -= Math.max(0, (o.gap || 130) - Math.hypot(q.x - x, q.y - y)) * 3;
      s += Math.random() * 20; if (s > bs) { bs = s; best = { x, y }; }
    }
    return best || { x: p.x + 40, y: p.y };
  };
  const occ = (w) => w.p.id + ':' + Math.round(w.a);
  const doneHere = (pid, w) => st().done[pid] === occ(w);
  // Dialogues, timed story games and scenes about to be told come first: no banner and no new event until they have been over for a moment.
  let calm = 9; const story = () => G.ui.isBlocking() || (G.storyBusy || []).some((f) => { try { return f(); } catch (e) { return false; } });
  const hush = () => calm < 1.2;
  function evTick(dt) {
    const w = world(); if (!w || !awake()) { ev = null; return; }
    const pid = w.planet.id, n = now(pid);
    if (!n) { if (ev) { if (ev.phase === 'run') finish(w); if (ev && ev.phase !== 'run') ev = null; } return; }
    const key = occ(n) + '/' + w.area.id;
    if (!ev || ev.key !== key) { if (hush()) { ev = null; return; } if (doneHere(pid, n) && !(st().guest && st().guest.key === occ(n))) { ev = null; return; } const q = free(w, { ents: 1, apart: others(w), gap: 104 }); const gu = st().guest; ev = { key, w: n, area: w.area.id, x: q.x, y: q.y, phase: doneHere(pid, n) && gu ? 'guest' : 'idle', born: G.t }; if (ev.phase === 'guest') Object.assign(ev, { sp: gu.sp, lv: gu.lv, lum: gu.lum }); }
    ev.w = n; if (ev.phase === 'run' && !G.ui.isBlocking()) runTick(w, dt);
  }
  let asking = false;
  const others = (w) => { if (asking) return []; asking = true; const o = []; try { for (const f of G.worldExt) for (const e of f(w.planet.id, w.area.id, w.area) || []) if (e && e.x > 0 && !/^sky_/.test(e.id || '')) o.push({ x: e.x, y: e.y }); } catch (e) { /* another module */ } asking = false; return o; };
  const say = (l, who, fn) => G.ui.dialog(l, { speaker: who, onDone: fn });

  function begin() {
    const w = world(); if (!w || !ev || ev.phase !== 'idle') return; const p = ev.w.p, k = p.ev.k;
    if (k === 'visit') return visit(p);
    w.intent = null; w.path = []; w.target = null; if (card) card.t = 99; Object.assign(ev, { phase: 'run', t: 0, items: [], got: 0, n: 0, miss: 0, fx: [] });
    if (k === 'catch') { ev.goal = 14; ev.len = 27; ev.next = 0.5; ev.mode = { verda_spore: 'fall', marea_sea: 'fall', pyra_ash: 'fall', pyra_twin: 'fall', terron_meteor: 'fall', nebula_river: 'fall', glacia_dust: 'fall', agon_giant: 'fall', sona_glass: 'fall', terron_float: 'rise', mire_bubble: 'rise', umbra_lamp: 'rise' }[p.id] || 'hang'; }
    if (k === 'chase') { ev.goal = 7; ev.len = 28; Object.assign(ev, free(w, { from: w.player, min: 170, max: 320 }), { hop: 0 }); }
    if (k === 'trace') { ev.goal = 8; ev.len = 60; round(w, 3); }
    if (k === 'ring') { ev.goal = 12; ev.len = 24; ev.path = [{ x: ev.x, y: ev.y }]; ev.R = 62; }
    G.audio.sfx('buff'); hud();
  }
  function round(w, n) { const L = []; for (let i = 0; i < n; i++) L.push(free(w, { apart: L, gap: 165 })); ev.nodes = L; ev.show = -0.5; ev.at = 0; ev.aim = null; }
  function runTick(w, dt) {
    const p = w.player, k = ev.w.p.ev.k; ev.t += dt; w.armed = false; const near = (q, R) => Math.hypot(p.x - q.x, (p.y - q.y) * 1.25) < R;
    if (k === 'catch') {
      ev.next -= dt; if (ev.next <= 0 && ev.n < ev.goal) { const last = ev.items[ev.items.length - 1] || p; ev.items.push(Object.assign(free(w, { from: ev.n ? last : p, min: 90, max: 235 }), { t: 0, id: ev.n })); ev.n++; ev.next = 1.62; TRs('plop'); }
      for (const q of ev.items) { if (q.end) continue; q.t += dt; const lo = ev.mode === 'fall' ? 0.95 : 0.15, hi = ev.mode === 'fall' ? 4.4 : 4.1; if (q.t > lo && q.t < hi && near(q, 42)) { q.end = 1; ev.got++; pop(q, '+1'); } else if (q.t >= hi) { q.end = 2; ev.miss++; } }
      if (ev.n >= ev.goal && ev.items.every((q) => q.end)) return finish(w);
    } else if (k === 'chase') {
      ev.hop += dt; if (near(ev, 50)) { ev.got++; pop(ev, `${ev.got} / ${ev.goal}`); if (ev.got >= ev.goal) return finish(w); leap(w); } else if (ev.hop > 5.5) leap(w);
      if (ev.gx != null) { const q = cl(ev.hop / 0.55); ev.vx = mix(ev.gx, ev.x, q); ev.vy = mix(ev.gy, ev.y, q) - sin(q * Math.PI) * 70; } else { ev.vx = ev.x; ev.vy = ev.y; }
    } else if (k === 'trace') {
      if (ev.show < ev.nodes.length) { const a = Math.floor(ev.show / 1); ev.show += dt / 0.72; const b = Math.floor(ev.show); if (b !== a && b < ev.nodes.length && b >= 0) TRs('note', b); w.path = []; w.target = null; }
      else if (ev.aim != null && near(ev.nodes[ev.aim], 34)) { const i = ev.aim; ev.aim = null; if (i === ev.at) { ev.at++; ev.got++; pop(ev.nodes[i], LL('应', 'Yes')); if (ev.at >= ev.nodes.length) { if (ev.nodes.length === 3) { round(w, 5); } else return finish(w); } } else { ev.miss++; ev.bad = G.t; G.audio.sfx('error'); G.fx.text(ev.nodes[i].x, ev.nodes[i].y - 60, LL('不是这里，再看一遍', 'Not this one. Watch again'), '#ffb0a0'); ev.got -= ev.at; ev.at = 0; ev.show = -0.6; } }
    } else if (k === 'ring') {
      const q = ev.path[0], d = Math.hypot(q.x - ev.x, q.y - ev.y), s = 74 * dt; if (d <= s + 1) { ev.path.shift(); if (!ev.path.length) { const f = free(w, { from: ev, min: 150, max: 330 }); ev.path = w.T.nav.path(ev, f); if (!ev.path.length) ev.path = [f]; } } else { ev.x += ((q.x - ev.x) / d) * s; ev.y += ((q.y - ev.y) / d) * s; }
      ev.in = near(ev, ev.R); if (ev.in) { const a = Math.floor(ev.got); ev.got += dt; if (Math.floor(ev.got) !== a) TRs('note', a % 5); if (ev.got >= ev.goal) return finish(w); }
    }
    if (ev.t >= ev.len) finish(w);
  }
  const TRs = (n, a) => { try { G.terrain.snd(n, a); } catch (e) { /* sound is optional */ } };
  const pop = (q, t) => { G.fx.burst(q.x, q.y - 22, ev.w.p.col, 16); G.fx.burst(q.x, q.y - 22, '#ffffff', 6); G.fx.text(q.x, q.y - 54, t, '#fff3b0'); TRs('note', ev.got % 5); };
  const leap = (w) => { ev.gx = ev.x; ev.gy = ev.y; Object.assign(ev, free(w, { from: w.player, min: 150, max: 270 })); ev.hop = 0; TRs('leaf'); };

  function finish(w) {
    const p = ev.w.p, s = cl(ev.got / ev.goal), g = s >= 0.85 ? 2 : s >= 0.5 ? 1 : 0; w.path = []; w.target = null; ev.phase = 'over'; ev.res = g; hud(); reward(w, p, g); ev = ev.phase === 'guest' ? ev : null;
  }
  const RARE_OF = { moss: 'moss_3a' };
  function reward(w, p, g) {
    const S = st(), pid = p.pid, rank = Math.max(0, G.planetRank(pid)), coins = Math.round(((50 + 30 * rank) * (p.rare ? 2.2 : 1) * [0.4, 1, 1.5][g]) / 5) * 5, mark = [0, 1, 2][g] + (p.rare ? [1, 2, 2][g] : 0), items = [];
    if (g) { const q = rank < 2 ? ['potion', 'capsule'] : rank < 5 ? ['potion2', 'capsule2'] : ['potion3', 'capsule3']; items.push([p.rare ? q[1] : G.pick(q), p.rare ? 2 : 1]); if (g === 2) items.push(['ore_' + G.PLANETS[pid].el, p.rare ? 4 : 2]); }
    G.S.coins += coins; S.mark += mark; items.forEach(([id, n]) => G.ITEMS[id] && G.addItem(id, n)); S.done[pid] = occ(ev.w); const first = !S.ev[p.id]; if (g) S.ev[p.id] = (S.ev[p.id] || 0) + 1;
    G.audio.sfx(g ? 'levelup' : 'coin'); G.ui.toast(LL(`${['没赶上几次', '做到了', '漂亮！'][g]}　${p.ev.n}：星币 +${coins}${mark ? `、天痕 +${mark}` : ''}${items.map(([id, n]) => `、${G.ITEMS[id].name} ×${n}`).join('')}`, `${['Missed a few.', 'You did it!', 'Beautiful!'][g]} ${p.ev.n}: Star Coins +${coins}${mark ? `, Sky Traces +${mark}` : ''}${items.map(([id, n]) => `, ${G.ITEMS[id].name} ×${n}`).join('')}`), 3600);
    if (p.rare && g) { // somebody stays behind to look at the pilot
      const lv = G.clamp(w.area.spawns.reduce((a, s) => Math.max(a, s.lvMax || 1), 1), 3, 70), lum = !S.lum[p.id] || Math.random() < 0.25; S.guest = { key: occ(ev.w), sp: hidden(pid, lv), lv, lum: lum ? 1 : 0 };
      const q = free(w, { from: w.player, min: 90, max: 200, ents: 1 }); Object.assign(ev, { phase: 'guest', x: q.x, y: q.y, born: G.t, sp: S.guest.sp, lv, lum: S.guest.lum }); setTimeout(() => G.ui.toast(LL(`一只${lum ? '辉光闪动的' : ''}${G.SPECIES[S.guest.sp].name}被天象引来了，它在等你。天象结束前去见它。`, `The sky has drawn in a visitor: ${lum ? 'Radiant ' : ''}${G.SPECIES[S.guest.sp].name}. It\'s waiting for you. Go and meet it before the sky changes.`), 4200), 900);
    }
    G.emit('sky', { id: p.id, grade: g, first }); G.hud.refresh(); G.quests.evaluate && G.quests.evaluate(); G.save();
  }
  function meetGuest() {
    const w = world(); if (!w || !ev || ev.phase !== 'guest') return; const S = st(), g = S.guest, id = ev.w.p.id; if (!g) return; const mon = G.makeWild(g.sp, g.lv, { lum: g.lum });
    G.startBattle({ kind: 'wild', foes: [mon], canCatch: true, canRun: true, backdrop: w.area.backdrop, onEnd(r) { if (r && (r.win || r.caught)) { if (g.lum) S.lum[id] = 1; delete S.guest; ev = null; G.save(); } } });
  }
  const FOLK = { marea_mist: ['pilot', LL('摆渡人 迟音', 'Boatman Linger'), [LL('嘘。雾天别喊，喊出去的话会替你走很远。', 'Shh. No shouting in fog. Whatever you shout will walk a long way without you.'), LL('我这条船只在雾里靠岸，船上的东西也只在雾里拿得出来。', 'This boat of mine only lands in fog, and what\'s aboard can only be handed over in fog.'), LL('挑一样吧。只能一样，船吃水浅。', 'Choose something. Just one. She sits low in the water as it is.')]], terron_sand: ['merchant', LL('砂商 骆千铃', 'Sand Trader Jangles'), [LL('别揉眼睛，越揉越进。先听铃，听见铃就丢不了。', 'Don\'t rub your eyes, it only goes in deeper. Listen for the bells first. If you can hear bells, you aren\'t lost.'), LL('我一路捡被沙子擦亮的东西。今天擦亮了三样。', 'I pick up things the sand has polished along the way. Today it polished three.'), LL('你拿一样，算是替它找个家。', 'Take one. Call it finding the thing a home.')]], glacia_aurora: ['elder', LL('数光人 简霁', 'Light-Counter Sumner'), [LL('……四万三千零二十一，四万三千零二十二。啊，你站在我第四万三千零二十三道光里了。', '…Forty-three thousand and twenty-one, forty-three thousand and twenty-two. Ah. You\'re standing in my forty-three thousand and twenty-third light.'), LL('没关系，让它记作你的。我每数满一夜，就送出去一样东西。', 'Never mind, I\'ll put that one down as yours. For every full night I count, I give something away.'), LL('选一样，我好接着数。', 'Choose one, so I can go on counting.')]] };
  function visit(p) {
    const f = FOLK[p.id], rank = G.planetRank(p.pid), el = G.PLANETS[p.pid].el; say(f[2], f[1], () => {
      const opt = [[LL('一袋零钱', 'A bag of change'), LL(`${120 + 50 * rank} 星币`, `${120 + 50 * rank} Star Coins`), () => { G.S.coins += 120 + 50 * rank; }], [LL('一把矿石', 'A handful of ore'), `${G.ITEMS['ore_' + el].name} ×4`, () => G.addItem('ore_' + el, 4)], [LL('一小段天光', 'A length of skylight'), LL('天痕 ×2', 'Sky Traces ×2'), () => { st().mark += 2; }]];
      let m = null; const take = (o) => { m.close(); o[2](); const w = world(), S = st(); S.done[p.pid] = occ(ev.w); S.ev[p.id] = (S.ev[p.id] || 0) + 1; G.audio.sfx('coin'); G.ui.toast(LL(`从${f[1]}那里得到了${o[1]}`, `Got ${o[1]} from ${f[1]}`)); if (ev) { G.fx.burst(ev.x, ev.y - 30, p.col, 24); ev = null; } G.emit('sky', { id: p.id, grade: 1 }); G.hud.refresh(); G.quests.evaluate && G.quests.evaluate(); G.save(); };
      css(); m = G.ui.modal({ title: f[1], compact: true, body: E('div', { class: 'sk-opts' }, opt.map((o) => E('button', { class: 'card sk-opt', onclick: () => take(o) }, [E('b', { text: o[0] }), E('span', { text: o[1] })]))) });
    });
  }

  // ---------- drawing of the event
  const lamp = (c, x, y, col, t, s) => { c.save(); c.translate(x, y); al(c, 0.5); c.drawImage(glow(col, 60), -66 * s, -24 * s, 132 * s, 48 * s); al(c, 1); c.strokeStyle = col; c.lineWidth = 2.6; for (let i = 0; i < 2; i++) { c.beginPath(); c.ellipse(0, 0, (30 + i * 10) * s, (9 + i * 3) * s, 0, t * (i ? -1 : 1), t * (i ? -1 : 1) + 4.4); c.stroke(); } c.restore(); };
  const icon = (c, p, x, y, s, rot) => { const m = V[p.id].bit(), k = s / Math.max(m.width, m.height); put(c, m, x, y, k, rot); };
  function drawBeacon(c, t, hov) { const p = ev.w.p, y = ev.y - 58 + sin(t * 2) * 5; c.globalAlpha = 1; lamp(c, ev.x, ev.y, p.col, t, 1); al(c, 0.55); c.fillStyle = p.col; c.beginPath(); c.moveTo(ev.x - 26, ev.y); c.lineTo(ev.x - 7, y + 14); c.lineTo(ev.x + 7, y + 14); c.lineTo(ev.x + 26, ev.y); c.globalAlpha = 0.26; c.fill(); c.globalAlpha = 1; c.save(); c.translate(ev.x, y); c.rotate(Math.PI / 4 + sin(t) * 0.08); c.fillStyle = 'rgba(8,12,34,0.82)'; c.strokeStyle = hov ? '#ffd451' : p.col; c.lineWidth = 3; c.beginPath(); c.rect(-21, -21, 42, 42); c.fill(); c.stroke(); c.restore(); icon(c, p, ev.x, y, 40, sin(t * 1.4) * 0.12); c.globalAlpha = 1; }
  function drawRunGround(c, t) {
    const p = ev.w.p, k = p.ev.k;
    if (k === 'catch') for (const q of ev.items) { if (q.end) continue; const u = ev.mode === 'fall' ? cl(q.t / 1.2) : 1, left = cl((4.4 - q.t) / 3); lamp(c, q.x, q.y, p.col, t * 1.5, 0.5 + 0.5 * u); al(c, 0.9); c.strokeStyle = left < 0.4 ? '#ff8a6a' : '#ffffff'; c.lineWidth = 3.4; c.beginPath(); c.ellipse(q.x, q.y, 34, 11, 0, -Math.PI / 2, -Math.PI / 2 + TAU * left); c.stroke(); }
    if (k === 'chase') lamp(c, ev.vx || ev.x, ev.y, p.col, t * 2, 0.9);
    if (k === 'ring') { al(c, 0.85); c.drawImage(glow(p.col, 60), ev.x - ev.R * 1.6, ev.y - ev.R * 1.05, ev.R * 3.2, ev.R * 2.1); al(c, ev.in ? 0.34 : 0.16); oval(c, ev.x, ev.y, ev.R, ev.R / 1.25, ev.in ? '#ffffff' : p.col); al(c, 1); c.strokeStyle = ev.in ? '#ffffff' : p.col; c.lineWidth = ev.in ? 5 : 3; c.setLineDash([18, 9]); c.lineDashOffset = -t * 40; c.beginPath(); c.ellipse(ev.x, ev.y, ev.R, ev.R / 1.25, 0, 0, TAU); c.stroke(); c.setLineDash([]); c.strokeStyle = '#ffd451'; c.lineWidth = 6; c.beginPath(); c.ellipse(ev.x, ev.y, ev.R + 9, (ev.R + 9) / 1.25, 0, -Math.PI / 2, -Math.PI / 2 + TAU * cl(ev.got / ev.goal)); c.stroke(); }
    if (k === 'trace') ev.nodes.forEach((q, i) => { const on = ev.show < ev.nodes.length ? Math.floor(ev.show) === i && ev.show >= 0 : false, ok = i < ev.at && ev.show >= ev.nodes.length, a = on || ok; al(c, a ? 1 : 0.35); c.drawImage(glow(ok ? '#ffd451' : p.col, 60), q.x - 74, q.y - 30, 148, 60); al(c, 1); c.strokeStyle = ok ? '#ffd451' : on ? '#ffffff' : p.col; c.lineWidth = on ? 6 : 3; c.beginPath(); c.ellipse(q.x, q.y, on ? 42 : 34, on ? 14 : 11, 0, 0, TAU); c.stroke(); if (on) { c.fillStyle = '#ffffff'; al(c, 0.5); c.beginPath(); c.moveTo(q.x - 30, q.y); c.lineTo(q.x - 12, q.y - 190); c.lineTo(q.x + 12, q.y - 190); c.lineTo(q.x + 30, q.y); c.fill(); } });
  }
  function drawRunAir(c, t) {
    const p = ev.w.p, k = p.ev.k;
    if (k === 'catch') for (const q of ev.items) { if (q.end) continue; let y = q.y - 24, a = 1; if (ev.mode === 'fall') { const u = cl(q.t / 1); y = q.y - 24 - (1 - u * u) * 430; if (u === 1) y -= abs(sin(q.t * 3)) * 6; } else if (ev.mode === 'rise') { y = q.y - 14 - Math.pow(cl((q.t - 1) / 3.2), 2) * 150; a = cl(q.t * 4); } else { y = q.y - 40 + sin(t * 2 + q.id) * 6; a = cl(q.t * 4); } al(c, q.t > 3.6 ? 0.5 + 0.5 * sin(t * 24) : a); icon(c, p, q.x, y, 50, sin(t * 2 + q.id) * 0.25); }
    if (k === 'chase' && ev.vx != null) { al(c, 0.7); c.drawImage(glow(p.col, 60), ev.vx - 52, ev.vy - 92, 104, 104); al(c, 1); const by = ev.vy - 104 + sin(t * 6) * 6; c.fillStyle = '#ffd451'; c.strokeStyle = '#141b3f'; c.lineWidth = 4; c.lineJoin = 'round'; poly(c, [ev.vx - 15, by - 14, ev.vx + 15, by - 14, ev.vx, by + 8]); c.stroke(); c.fill(); icon(c, p, ev.vx, ev.vy - 40 + sin(t * 4) * 5, 60, sin(t * 3) * 0.3); c.fillStyle = p.col; c.beginPath(); for (let i = 0; i < 6; i++) { const q = fr(t * 0.9 + i / 6); dot(c, ev.vx + sin(i * 2 + t * 3) * 22, ev.vy - 10 + q * 22, 3 * (1 - q)); } c.fill(); }
    if (k === 'trace') ev.nodes.forEach((q, i) => { const on = ev.show < ev.nodes.length && Math.floor(ev.show) === i && ev.show >= 0, ok = i < ev.at && ev.show >= ev.nodes.length; al(c, on || ok ? 1 : 0.6); icon(c, p, q.x, q.y - 32 + sin(t * 2 + i) * 4, on ? 58 : 38, 0); });
  }
  const guestTop = () => 62 * ((((G.SPECIES[ev.sp] || {}).look || {}).scale) || 1);
  function drawGuest(c, t) { const p = ev.w.p, k = cl((t - ev.born) * 1.4), h = guestTop(); lamp(c, ev.x, ev.y, p.col, t, 1.1); c.globalAlpha = 0.75; blit(c, glow(ev.lum ? '#fff0a8' : p.col, 60), ev.x, ev.y - h * 0.5); c.globalAlpha = 0.5 * k; c.fillStyle = p.col; c.beginPath(); for (let i = 0; i < 9; i++) { const q = fr(t * 0.4 + i / 9); spark(c, ev.x + sin(i * 2.2 + t) * 36, ev.y - q * (h + 34), 8 * (1 - q), 0.2); } c.fill(); c.globalAlpha = 1; G.drawCreature(c, ev.sp, ev.x, ev.y - (1 - k) * 60, 70, { t, alpha: k, lum: !!ev.lum, flip: !!(world() && world().player.x > ev.x) }); }

  // ---------- the area scene: two layers and the event's things
  G.worldExt = G.worldExt || [];
  G.worldExt.push((pid, aid) => {
    if (asking) return null; const n = now(pid), out = []; if (!n || G.sceneName !== 'world') return null; const v = V[n.p.id], w = world(), h = heroOf(w ? keyOf(w.area.backdrop) : ''), k = n.k;
    out.push({ id: 'sky_gnd', x: -999, y: -1, hw: -1, h: 0, draw(c, t) { pass(c, v.gnd, k, t, h); if (ev && ev.phase === 'run') { K = 1; c.save(); drawRunGround(c, t); c.restore(); } } });
    out.push({ id: 'sky_air', x: -999, y: 9999, hw: -1, h: 0, draw(c, t) { tint(c, n.p.id, k); pass(c, v.air, k, t, h); if (ev && ev.phase === 'run') { K = 1; c.save(); drawRunAir(c, t); c.restore(); } } });
    if (ev && ev.area === aid) {
      if (ev.phase === 'idle') { const f = FOLK[n.p.id]; out.push(f ? { id: 'sky_ev', x: ev.x, y: ev.y, hw: 28, h: 76, label: f[1], mark: '!', markColor: n.p.col, draw(c, t) { lamp(c, ev.x, ev.y, n.p.col, t, 0.9); c.globalAlpha = 1; G.drawNPC(c, f[0], ev.x, ev.y, t); }, onClick: begin } : { id: 'sky_ev', x: ev.x, y: ev.y, hw: 32, h: 92, label: n.p.ev.n, mark: '!', markColor: n.p.col, draw: drawBeacon, onClick: ask }); }
      if (ev.phase === 'guest') out.push({ id: 'sky_guest', x: ev.x, y: ev.y, hw: 38, h: guestTop() + 14, label: LL(`${ev.lum ? '辉光·' : ''}${G.SPECIES[ev.sp].name} Lv.${ev.lv}`, `${ev.lum ? 'Radiant ' : ''}${G.SPECIES[ev.sp].name} Lv.${ev.lv}`), mark: '!', markColor: '#ffd451', draw: drawGuest, onClick: meetGuest });
    }
    return out;
  });
  const HOW = { catch: LL('看见地上的光圈就跑过去，站到它跟前就算接住', 'When a ring of light appears on the ground, run to it. Standing at it counts as a catch'), chase: LL('跑到它身边就算追上一次', 'Run up beside it to catch it once'), trace: LL('先看，再点击亮过的地方，按顺序走过去', 'Watch first, then click the spots that lit up and walk to them in order'), ring: LL('点击地面移动，一直待在光圈里', 'Click the ground to move, and stay inside the ring of light') };
  function ask() {
    if (!ev || ev.phase !== 'idle') return; css(); const p = ev.w.p; G.ui.modal({ title: p.ev.n, compact: true, cls: 'sk-ask', body: E('div', {}, [E('p', { text: p.ev.d }), E('p', { class: 'muted', text: HOW[p.ev.k] + LL('。做得好得到天痕、星币和补给；这场天象里只能试一次。', '. Do well to earn Sky Traces, Star Coins and supplies. You get one try under each sky.') }), p.rare ? E('p', { style: 'color:#ffd451', text: LL('做到了，会有一位客人留下来见你。', 'Do it, and a guest will stay behind to meet you.') }) : null]), buttons: [{ label: LL('再等等', 'Wait a Bit'), onClick: (c) => c() }, { label: LL('开始', 'Start'), primary: true, onClick: (c) => { c(); begin(); } }] });
  }

  // ================================================================ scenes: clock, layers, title card
  let card = null, last = null, stay = 0;
  function witness(p) {
    const S = st(), first = !S.seen[p.id]; S.seen[p.id] = (S.seen[p.id] || 0) + 1; if (first) { const rank = Math.max(0, G.planetRank(p.pid)), c = (p.rare ? 300 : 80) + rank * (p.rare ? 100 : 30), m = p.rare ? 4 : 1; G.S.coins += c; S.mark += m; G.hud.refresh(); setTimeout(() => { G.audio.sfx('coin'); G.ui.toast(LL(`初次目睹「${p.name}」：星币 +${c}、天痕 +${m}`, `First sighting: ${p.name}. Star Coins +${c}, Sky Traces +${m}`), 3600); }, 2700); }
    G.emit('sky', { id: p.id, seen: 1, first }); G.quests.evaluate && G.quests.evaluate(); G.save();
  }
  let warned = '';
  function tick(dt) { // one frame in an area, on the ship or on the star map
    if (!awake()) return; const S = st(), blk = G.ui.isBlocking(); if (!blk && !(ev && ev.phase === 'run')) S.clock += dt;
    calm = story() ? 0 : calm + dt;
    const w = world(), n = w && now(w.planet.id), key = n ? w.planet.id + occ(n) : '';
    if (key !== last) { // it has just begun, ended, or the pilot has just arrived
      const arrive = w && w.banner < 1; if (n) { stay = arrive ? -3.2 : 0; card = null; if (!arrive) freshen(w); } else if (last && w && !arrive) G.ui.toast(LL('天色恢复了平常。', 'The sky is back to normal.')); last = key; if (!n) card = null;
    }
    if (n && blk && card) card.t += card.t > 1.6 ? dt : 0;
    if (n && !blk && (card || !hush())) { stay += dt; if (stay > 0 && !card) { const again = S.saw === key; card = { p: n.p, t: again ? 99 : 0 }; if (!again) G.audio.sfx(n.p.rare ? 'levelup' : 'buff'); } if (card) { const a = card.t; card.t += dt; if (a < 1.6 && card.t >= 1.6 && !(S.saw === key)) { S.saw = key; witness(n.p); } } }
    evTick(dt); hudT -= dt; if (hudT <= 0) { hudT = 0.25; hud(); }
    if (S.met && !S.quiet && !blk && !force) { const q = nextRare(150); if (q && occ(q) !== warned && q.a > S.clock && !(w && w.planet.id === q.p.pid)) { warned = occ(q); G.ui.toast(LL(`观天台远讯：${G.PLANETS[q.p.pid].name}将有「${q.p.name}」，${mmss(q.a - S.clock)} 后开始`, `Skywatch alert: ${q.p.name} over ${G.PLANETS[q.p.pid].name}, starting in ${mmss(q.a - S.clock)}`), 4600); } }
  }
  // part of the creatures in sight leaves so that the guests of the sky can come in
  function freshen(w) { const c = w.c, away = c.wild.filter((q) => !q.rare && !q.exp && !(w.intent && w.intent.ref === q)).sort((a, b) => Math.hypot(b.x - w.player.x, b.y - w.player.y) - Math.hypot(a.x - w.player.x, a.y - w.player.y)); away.slice(0, Math.ceil(away.length * 0.6)).forEach((q, i) => { c.wild.splice(c.wild.indexOf(q), 1); c.pending.push(G.t + 1.2 + i * 0.8); }); if (c.rare && !c.rare.sp && c.rare.at < Infinity) c.rare.at = Math.min(c.rare.at, G.t + 3); }
  const TITLE = '"ZCOOL KuaiLe", "Noto Sans SC", sans-serif', BODY = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
  const enTitle = (c, s) => { c.font = '46px ' + TITLE; c.font = Math.min(46, (46 * 600) / c.measureText(s).width) + 'px ' + TITLE; const W = c.measureText(s).width; return { font: c.font, x: (i) => 480 - W / 2 + c.measureText(s.slice(0, i)).width + c.measureText(s[i]).width / 2 }; }; function drawCard(c) {
    if (!card || card.t > 4.4 || calm === 0) return; /* never over a story */ const p = card.p, t = card.t, a = t < 3.6 ? 1 : 1 - (t - 3.6) / 0.8, n = p.name.length, y = 192, W = 300 * cl(t * 2.6);
    c.save(); c.globalAlpha = a; c.drawImage(bake('band' + p.rare, 960, 150, (x) => { const g = x.createLinearGradient(0, 0, 960, 0); g.addColorStop(0, 'rgba(6,8,28,0)'); g.addColorStop(0.28, 'rgba(6,8,28,0.72)'); g.addColorStop(0.72, 'rgba(6,8,28,0.72)'); g.addColorStop(1, 'rgba(6,8,28,0)'); x.fillStyle = g; x.fillRect(0, 0, 960, 150); }), 0, y - 72);
    c.fillStyle = p.col; c.fillRect(480 - W, y - 72, W * 2, 2.4); c.fillRect(480 - W, y + 76, W * 2, 2.4); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '14px ' + BODY; c.fillStyle = p.rare ? '#ffd451' : '#bfeee3'; c.fillText(p.rare ? LL('★ 稀有天象 ★', '★ Rare Sky Event ★') : LL('天象', 'Sky Event'), 480, y - 50);
    for (let i = 0; i < n; i++) { const q = cl((t - 0.15 - i * LL(0.11, 0.03)) * 3.4), z = 1 + (1 - q) * 1.5; c.save(); c.translate(LL(480 + (i - (n - 1) / 2) * 62, enTitle(c, p.name).x(i)), y - 8); c.scale(z, z); c.globalAlpha = a * q; c.font = LL('52px ' + TITLE, enTitle(c, p.name).font); c.lineWidth = 8; c.lineJoin = 'round'; c.strokeStyle = 'rgba(6,8,28,0.9)'; c.strokeText(p.name[i], 0, 0); c.fillStyle = i % 2 ? '#ffffff' : p.col; c.fillText(p.name[i], 0, 0); c.restore(); }
    c.globalAlpha = a * cl((t - 0.7) * 3); c.font = '14px ' + BODY; c.fillStyle = '#eaf3ff'; c.fillText(p.line, 480, y + 34); c.font = '13px ' + BODY; c.fillStyle = p.col; c.fillText(LL('战斗中：', 'In battle: ') + effText(p), 480, y + 57); c.restore();
  }
  G.drawBackdrop = (c, bd, t) => {
    if (G.sceneName === 'world' && c === G.ctx) { const n = here(); if (n) return drawBack(c, bd, t, n.p.id, n.k); }
    if (G.sceneName === 'battle' && c === G.ctx && B && bd) { const id = B.p.id, v = V[id], h = heroOf(keyOf(bd)); drawBack(c, bd, t, id, 1); pass(c, v.gnd, 0.8, t, h); if (v.deep) pass(c, v.air, 1, t, h); tint(c, id, 0.85); return; }
    return base0(c, bd, t);
  };
  const wrap = (name, f) => { const s = G.scenes[name]; if (s) f(s); };
  wrap('world', (s) => {
    const u = s.update, d = s.draw, p = s.pointer; s.update = function (dt) { u.call(s, dt); if (G.scene === s) tick(dt); };
    s.draw = function (c) { d.call(s, c); drawCard(c); };
    s.pointer = function (type, x, y) { // while an event runs a click only means: go there
      const w = world(); if (type === 'down' && w && ev && ev.phase === 'run' && !G.ui.isBlocking()) { if (y < 40) return; const nav = w.T.nav, q = w.player; if (ev.nodes) { if (ev.show < ev.nodes.length) return; let b = null, bd = 56; ev.nodes.forEach((o, i) => { const e = Math.min(Math.hypot(o.x - x, o.y - y), Math.hypot(o.x - x, o.y - 32 - y)); if (i >= ev.at && e < bd) { bd = e; b = i; } }); ev.aim = b; if (b != null) { x = ev.nodes[b].x; y = ev.nodes[b].y; } } w.path = nav.path(nav.free(q.x, q.y) ? q : nav.nearest(q.x, q.y, w.area.exits[0]), { x: G.clamp(x, w.walk.x0, w.walk.x1), y: G.clamp(y, w.walk.y0, w.walk.y1) }); w.target = w.path.length ? w.path[w.path.length - 1] : null; w.intent = null; w.marker = { t: 0 }; return; }
      return p.call(s, type, x, y);
    };
  });
  for (const n of ['ship', 'starmap']) wrap(n, (s) => { const u = s.update; s.update = function (dt) { u.call(s, dt); if (G.scene === s) tick(dt); }; });
  let airK = 1; // the air layer leaves while the cut-in of a link plays and comes back softly
  wrap('battle', (s) => { const d = s.draw; s.draw = function (c) { d.call(s, c); airK = G.link && G.link.cine && G.link.cine() ? 0 : Math.min(1, airK + 0.05); if (B && !V[B.p.id].deep && airK > 0) { const o = (B.opts.backdrop && heroOf(keyOf(B.opts.backdrop))) || [480, 160, 0.9]; pass(c, V[B.p.id].air, 0.85 * airK, G.t, o); } }; });
  G.on('scene', (e) => { if (e.name !== 'battle') B = null; if (e.name !== 'world' && e.name !== 'battle') { ev = null; last = null; card = null; } if (e.name === 'world' && !(e.params && e.params.resume)) { last = null; card = null; ev = null; } hudT = 0; hud(); });

  // ================================================================ small signs on the screen
  let hudT = 0, chipKey = '';
  function css() {
    if (document.getElementById('sk-css')) return; const s = document.createElement('style'); s.id = 'sk-css'; s.textContent = `
#ui .sk-chip{position:absolute;left:10px;top:98px;display:flex;align-items:center;gap:7px;padding:4px 11px 4px 5px;border-radius:14px;background:rgba(8,14,38,.8);border:1.5px solid var(--sc,#3fe3cf);color:#eaf3ff;font-size:12.5px;line-height:18px;cursor:pointer;font-family:var(--font-body)}
#ui .sk-chip.off{border-color:rgba(140,170,210,.4);color:#b9c8e0;background:rgba(8,14,38,.62);padding-left:11px}
#ui .sk-chip b{color:var(--sc);font-weight:700}#ui .sk-chip canvas{width:22px;height:22px}
#ui .sk-chip.bt{left:auto;right:24px;top:26px;cursor:help;max-width:330px;align-items:flex-start;border-radius:12px;padding:6px 11px 6px 6px}
#ui .sk-chip.bt span{display:block;color:#dbe6f8;font-size:12px;line-height:17px}
#ui .sk-run{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);min-width:340px;padding:6px 16px 9px;border-radius:14px;background:rgba(8,12,36,.86);border:2px solid var(--sc);text-align:center;color:#fff;font-size:13px;pointer-events:none}
#ui .sk-run b{font-family:var(--font-display);font-size:19px;font-weight:400;color:var(--sc);margin-right:12px}
#ui .sk-run i{display:block;height:6px;border-radius:4px;background:rgba(255,255,255,.16);margin-top:5px;overflow:hidden}#ui .sk-run i>u{display:block;height:100%;background:var(--sc);border-radius:4px}
#ui .sk-eff{color:#ffe9a8;line-height:1.7}
#ui .sk-opts{display:grid;gap:9px}#ui .sk-opt{display:flex;justify-content:space-between;align-items:center;cursor:pointer;text-align:left;padding:11px 15px;color:var(--ink);font-size:15px}#ui .sk-opt span{color:var(--firefly)}#ui .sk-opt:hover{border-color:var(--firefly)}
#ui .ui-modal.wide.sk-obs{width:924px;max-width:924px;max-height:580px}
#ui .sk-obs .ui-modal-body{padding-top:6px;overflow:hidden}
#ui .sk-top{display:flex;align-items:center;gap:8px;margin-bottom:8px}#ui .sk-top .sp{flex:1}
#ui .sk-mark{display:inline-flex;align-items:center;gap:6px;padding:3px 12px;border-radius:12px;background:rgba(255,212,81,.13);border:1px solid rgba(255,212,81,.5);color:#ffe9a8;font-size:13px}
#ui .sk-main{display:grid;grid-template-columns:558px 1fr;gap:14px}
#ui .sk-chart{width:558px;height:434px;display:block;border-radius:12px;cursor:pointer}
#ui .sk-side{display:flex;flex-direction:column;gap:7px;height:434px;min-width:0}
#ui .sk-view{width:100%;height:160px;object-fit:cover;border-radius:12px;display:block;border:2px solid var(--sc)}
#ui .sk-name{font-family:var(--font-display);font-size:23px;line-height:1.15;color:var(--sc)}#ui .sk-name small{font-size:12.5px;color:#cfe0f5;font-family:var(--font-body);margin-left:9px}
#ui .sk-t{font-size:12.5px;line-height:1.55;color:#d5e2f6}#ui .sk-t b{color:var(--firefly);font-weight:700;margin-right:6px}
#ui .sk-btns{margin-top:auto;display:flex;gap:8px}#ui .sk-btns .btn{flex:1;margin:0;padding-left:6px;padding-right:6px;white-space:nowrap}
#ui .sk-rec{height:434px;overflow-y:auto;padding-right:6px}
#ui .sk-goals{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:10px}#ui .sk-goal{padding:7px 9px;text-align:center;font-size:12px;line-height:1.5}#ui .sk-goal b{display:block;color:var(--firefly);font-size:14px}#ui .sk-goal.ok{border-color:var(--firefly);cursor:pointer}#ui .sk-goal.got{opacity:.55}
#ui .sk-row{display:grid;grid-template-columns:92px repeat(3,1fr);gap:8px;margin-bottom:8px;align-items:stretch}
#ui .sk-pl{display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:13px;color:#cfe0f5}
#ui .sk-tile{position:relative;height:104px;border-radius:12px;overflow:hidden;border:2px solid rgba(120,160,210,.35);padding:0;background:#0a1130;cursor:pointer;display:block;text-align:left}
#ui .sk-tile.on{border-color:var(--sc)}#ui .sk-tile canvas{width:100%;height:100%;display:block;object-fit:cover}#ui .sk-tile span{position:absolute;left:0;right:0;bottom:0;padding:3px 9px;background:rgba(6,10,30,.78);color:#fff;font-size:13px}#ui .sk-tile em{position:absolute;right:7px;top:5px;font-style:normal;color:#ffd451;font-size:12px;text-shadow:0 1px 3px #000}`;
    document.head.appendChild(s);
  }
  const iconCv = (p, s) => { const c = CV(s * 2, s * 2), x = c.getContext('2d'); K = 1; icon(x, p, s, s, s * 1.9, 0); return c; };
  function hud() {
    if (!G.ui || !G.ui.layer) return; const w = world(), bt = G.sceneName === 'battle' && B, n = w && now(w.planet.id); let key = '';
    if (awake() && w) { if (ev && ev.phase === 'run') key = 'run'; else if (n) key = 'on' + n.p.id; else { const f = forecast(w.planet.id, st().clock, st().clock + CYC)[0]; key = f ? 'next' + f.p.id + f.a : ''; } } else if (bt) key = 'bt' + B.p.id + B.on;
    if (!key) { if (chipKey) { G.ui.removeLayer('sky'); chipKey = ''; } return; }
    css(); const L = G.ui.layer('sky');
    if (key !== chipKey || !L.firstChild) {
      L.innerHTML = ''; chipKey = key; const p = bt ? B.p : ev && ev.phase === 'run' ? ev.w.p : n ? n.p : null;
      if (key === 'run') L.appendChild(E('div', { class: 'sk-run', style: '--sc:' + p.col }, [E('b', { text: p.ev.n }), E('span', { class: 'v' }), E('i', {}, [E('u', {})])]));
      else if (bt) L.appendChild(E('div', { class: 'sk-chip bt', style: '--sc:' + p.col }, [iconCv(p, 22), E('div', {}, [E('b', { text: LL('天象 · ', 'Sky Event · ') + p.name }), E('span', { text: B.on ? effText(p) : LL('天象不影响这场战斗', 'The sky plays no part in this battle') })])]));
      else L.appendChild(E('div', { class: 'sk-chip' + (p ? '' : ' off'), style: p ? '--sc:' + p.col : '', title: LL('查看天象', 'View Sky Event'), onclick: () => { G.audio.sfx('click'); info(); } }, [p ? iconCv(p, 22) : null, E('div', { class: 'v' })]));
    }
    if (bt) { const o = document.querySelector('.oa-strip'); L.firstChild.style.top = o ? `${o.offsetTop + o.offsetHeight + 6}px` : ''; } // the oath's own strip stands in that corner
    const v = L.querySelector('.v'); if (!v) return;
    if (key === 'run') { const k = ev.w.p.ev.k; v.textContent = LL(`${k === 'ring' ? Math.floor(ev.got) + ' / ' + ev.goal + ' 秒' : Math.max(0, ev.got) + ' / ' + ev.goal}　剩 ${Math.max(0, Math.ceil(ev.len - ev.t))} 秒`, `${k === 'ring' ? Math.floor(ev.got) + ' / ' + ev.goal + ' s' : Math.max(0, ev.got) + ' / ' + ev.goal} · ${Math.max(0, Math.ceil(ev.len - ev.t))} s left`) + (k === 'trace' && ev.show < ev.nodes.length ? LL('　看好了', ' · Watch closely') : ''); L.querySelector('u').style.width = (100 * cl(ev.got / ev.goal)).toFixed(0) + '%'; }
    else if (n) { const s = force ? '' : LL(`　余 ${mmss(n.b - st().clock)}`, ` · ${mmss(n.b - st().clock)} left`); if (v.dataset.s !== s || !v.firstChild) { v.dataset.s = s; v.innerHTML = ''; v.append(E('b', { text: n.p.name }), s); } }
    else { const f = forecast(w.planet.id, st().clock, st().clock + CYC)[0]; if (f) v.textContent = LL(`晴静　${mmss(f.a - st().clock)} 后「${f.p.name}」`, `Calm · ${f.p.name} in ${mmss(f.a - st().clock)}`); }
  }
  function info() { // what the sign in the corner opens
    const w = world(); if (!w || (ev && ev.phase === 'run')) return; css(); const n = now(w.planet.id), t = st().clock, f = forecast(w.planet.id, t, t + CYC * 2).filter((x) => x.a > t).slice(0, 3);
    G.ui.modal({ title: LL(w.planet.name + '的天象', 'Sky over ' + w.planet.name), compact: true, body: E('div', {}, [n ? E('div', {}, [E('p', { class: 'sk-name', style: '--sc:' + n.p.col, text: n.p.name }), E('p', { class: 'muted', text: n.p.line }), E('p', { class: 'sk-t' }, [E('b', { text: LL('战斗', 'Battle') }), effText(n.p) + LL('。双方都一样。', '. The same goes for both sides.')]), E('p', { class: 'sk-t' }, [E('b', { text: LL('星灵', 'Lumens') }), wildText(n.p) + LL('。', '.')]), E('p', { class: 'sk-t' }, [E('b', { text: LL('天象点', 'Sky Spot') }), doneHere(w.planet.id, n) ? LL('这一场已经去过了。', 'You have already been to this one.') : LL(`「${n.p.ev.n}」${n.p.ev.d}`, `${n.p.ev.n}: ${n.p.ev.d}`)])]) : E('p', { class: 'muted', text: LL('此刻天色平常。', 'The sky is ordinary right now.') }),
      E('p', { class: 'sk-t', style: 'margin-top:8px' }, [E('b', { text: LL('接下来', 'Coming up') }), f.map((x) => LL(`${mmss(x.a - t)} 后「${x.p.name}」${x.p.rare ? '★' : ''}`, `${x.p.name}${x.p.rare ? ' ★' : ''} in ${mmss(x.a - t)}`)).join(LL('，', ', ')) || LL('没有预报', 'Nothing in the forecast')]), E('p', { class: 'muted', style: 'font-size:12px', text: LL('萤火号舰桥的观天台能看到所有地方的预报。时间只在探索和飞船上流动，战斗和看面板时不走。', 'The Skywatch on the Firefly\'s bridge shows the forecast for every planet. Time only passes while you explore or are aboard ship, not in battles or menus.') })]) });
  }

  // ================================================================ the observatory on the bridge
  const AT = { x: 735, y: 512 }, GOALS = [[5, 400, { potion2: 3 }, LL('识云', 'Cloud Reader')], [12, 900, { capsule2: 5 }, LL('观潮', 'Tide Watcher')], [20, 1600, { notes: 2 }, LL('辨星', 'Star Namer')], [30, 2600, { capsule3: 3 }, LL('知时', 'Timekeeper')], [39, 5000, { capsule3: 5, notes: 3 }, LL('与天相识', 'Friend of the Sky')]];
  const nSeen = () => { const S = st(); return LIST.filter((p) => S.seen[p.id]).length; }, titleOf = () => { const n = nSeen(); let t = ''; for (const g of GOALS) if (n >= g[0]) t = g[3]; return t; };
  const claimable = () => { const n = nSeen(), S = st(); return GOALS.some((g) => n >= g[0] && !S.got[g[0]]); };
  let dome = null, dn = 0;
  function domePick() { const S = st(); if (S.dome && P[S.dome]) return P[S.dome]; let b = null; for (const pid of places()) { if (!open(pid)) continue; const n = now(pid); if (n && (!b || (n.p.rare && !b.rare))) b = n.p; } return b || P.nebula_line || LIST[0]; }
  function drawDome(c, t, hov) {
    const x = AT.x, y = AT.y, R = 47, cy = y - 78, p = domePick();
    if (!dome) dome = CV(188, 188);
    if (dn++ % 5 === 0) { const d = dome.getContext('2d'); d.setTransform(1, 0, 0, 1, 0, 0); d.globalAlpha = 1; d.clearRect(0, 0, 188, 188); d.save(); d.beginPath(); d.arc(94, 94, 92, 0, TAU); d.clip(); d.fillStyle = vgrad(d, 188, [[0, '#0d1440'], [0.7, '#22306e'], [1, '#121a45']]); d.fillRect(0, 0, 188, 188); d.translate(94 - 480 * 0.4, -14); d.scale(0.4, 0.4); pass(d, V[p.id].sky, 1, t, [480, 210, 0.8]); pass(d, V[p.id].hero, 1, t, [480, 210, 0.8]); pass(d, V[p.id].air, 1, t, [480, 210, 0.8]); d.restore(); }
    c.save(); c.lineJoin = c.lineCap = 'round'; oval(c, x, y + 2, 46, 11, 'rgba(6,10,30,0.4)');
    // foot: three bent legs and a ring of brass that carries the ball
    c.strokeStyle = '#141b3f'; c.lineWidth = 11; const legs = () => { c.beginPath(); for (const s of [-1, 1]) { c.moveTo(x + s * 32, y); c.quadraticCurveTo(x + s * 30, y - 24, x + s * 10, y - 34); } c.moveTo(x, y + 4); c.lineTo(x, y - 34); c.stroke(); }; legs(); c.strokeStyle = '#c98f3d'; c.lineWidth = 6; legs();
    c.fillStyle = '#141b3f'; c.beginPath(); c.ellipse(x, y - 34, 31, 9, 0, 0, TAU); c.fill(); c.fillStyle = '#e8b45a'; c.beginPath(); c.ellipse(x, y - 36, 27, 6.5, 0, 0, TAU); c.fill();
    c.globalAlpha = 0.5 + 0.12 * sin(t * 2); c.drawImage(glow(p.col, 60), x - 92, cy - 92, 184, 184); c.globalAlpha = 1; c.drawImage(dome, x - R, cy - R, R * 2, R * 2); c.lineWidth = 6; c.strokeStyle = '#141b3f'; c.beginPath(); c.arc(x, cy, R, 0, TAU); c.stroke(); c.lineWidth = 2.6; c.strokeStyle = hov ? '#ffd451' : '#9fd8ea'; c.stroke();
    // two brass rings turning round the ball, one bead for the time of the cycle
    for (let i = 0; i < 2; i++) { const a = t * (i ? -0.22 : 0.16) + i * 1.3; c.save(); c.translate(x, cy); c.rotate(i ? 0.5 : -0.42); c.strokeStyle = '#e8b45a'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, R + 11, 15, 0, 0.1, Math.PI - 0.1); c.stroke(); const q = fr(a / TAU) * Math.PI; disc(c, cos(q) * (R + 11), sin(q) * 15, 5, i ? '#3fe3cf' : '#ffd451'); c.restore(); }
    c.restore();
  }
  (G.shipExt = G.shipExt || []).push((room) => (room !== 'bridge' || !awake() ? [] : [{ id: 'sky_obs', x: AT.x, y: AT.y, hw: 46, h: 132, label: LL('观天台', 'Skywatch'), mark: claimable() ? '!' : !st().met ? LL('新', 'New') : nextRare(1) ? '★' : null, markColor: '#ffd451', draw: drawDome, onClick: () => observatory() }]));

  if (G.addExtra) G.addExtra({ id: 'sky', label: LL('天象', 'Sky Event'), hint: LL('各地的天色预报与牵引', 'Sky forecasts for every planet, and drawing events in'), open: () => { if (awake()) observatory(); else G.ui.toast(LL('先赢下三场对战。之后，各地的天色就会开始变化。', 'Win three battles first. After that, the skies will begin to change.'), 3200); } });
  // the star map: a small sign on the shoulder of a place whose sky is showing something right now
  const planet0 = G.drawPlanetIcon, signs = {};
  if (planet0) G.drawPlanetIcon = function (c, id, x, y, rad, t) {
    planet0.apply(this, arguments); if (G.sceneName !== 'starmap' || c !== G.ctx || !awake() || !G.PLANETS[id] || !open(id)) return; const n = now(id); if (!n) return;
    const p = n.p, sx = x - rad * 0.8, sy = y - rad * 0.72, q = 1 + 0.06 * sin(t * 3); c.save(); c.globalAlpha = 1; c.translate(sx, sy); c.scale(q, q); disc(c, 0, 0, 14, 'rgba(8,12,34,0.92)'); c.lineWidth = 2.4; c.strokeStyle = p.rare ? '#ffd451' : p.col; c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.stroke(); c.drawImage(signs[p.id] || (signs[p.id] = iconCv(p, 22)), -11, -11, 22, 22); c.restore();
  };

  function travel(pid, ai) { G.save(); G.audio.sfx('warp'); G.go('world', { planet: pid, area: G.PLANETS[pid].areas[ai || 0].id }); }
  function pull(p) {
    const S = st(), c = p.rare ? 9 : 3, n = now(p.pid); if (S.mark < c || !open(p.pid) || (S.pull && S.pull.b > S.clock) || (n && n.p === p)) return false;
    S.mark -= c; const a = Math.round(S.clock) + 10; S.pull = { id: p.id, a, b: a + LAST }; S.pulls = (S.pulls || 0) + 1; memo.t = -1; G.audio.sfx('levelup'); G.emit('sky', { id: p.id, pull: 1 }); G.quests.evaluate && G.quests.evaluate(); G.save(); return true;
  }

  function observatory(o) {
    css(); o = o || {}; const S = st(), first = !S.met; S.met = 1; if (first) { S.mark += 1; G.quests.evaluate && G.quests.evaluate(); G.save(); }
    const root = E('div', {}); let tab = o.tab || 'cast', span = 2400, sel = null, ai = 0, raf = 0, stop = false, t0 = performance.now();
    const m = G.ui.modal({ title: LL('观天台', 'Skywatch'), wide: true, cls: 'sk-obs', body: root, onClose: () => { stop = true; cancelAnimationFrame(raf); G.hud.refresh(); hud(); } });
    const rows = places(), bars = () => { const r0 = []; for (const pid of rows) for (const w of forecast(pid, S.clock, S.clock + span)) r0.push(w); return r0; };
    const pickFirst = () => { const L = bars().filter((w) => open(w.p.pid)); return L.find((w) => w.p.rare) || L.sort((a, b) => a.a - b.a)[0]; };
    const setSel = (w) => { sel = { p: w.p, w }; if (tab === 'cast') { paint(); side(); } };
    let cv = null, box = null, view = null;
    const LX = LL(88, 130), HY = 24, RH = (434 - HY) / rows.length, X = (t) => LX + ((t - S.clock) / span) * (558 - LX);
    function paint() { // the schedule: one row per place, time runs to the right
      if (!cv) return; const c = cv.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, 558, 434); c.fillStyle = '#0a1030'; c.fillRect(0, 0, 558, 434); c.textBaseline = 'middle';
      const step = span <= 1200 ? 240 : span <= 2400 ? 480 : 1200; c.font = '11px ' + BODY; for (let s = 0; s < span; s += step) { const x = LX + (s / span) * (558 - LX); c.fillStyle = 'rgba(150,180,230,0.16)'; c.fillRect(x, HY, 1, 434); c.fillStyle = '#9db4d6'; c.textAlign = s ? 'center' : 'left'; c.fillText(s ? LL(`${s / 60} 分后`, `+${s / 60} min`) : LL('现在', 'Now'), x + (s ? 0 : 3), 12); }
      rows.forEach((pid, i) => {
        const y = HY + i * RH, on = open(pid), pl = G.PLANETS[pid]; c.fillStyle = i % 2 ? 'rgba(120,150,220,0.05)' : 'rgba(120,150,220,0.11)'; c.fillRect(0, y, 558, RH); if (sel && sel.p.pid === pid) { c.fillStyle = 'rgba(63,227,207,0.14)'; c.fillRect(0, y, 558, RH); }
        c.globalAlpha = on ? 1 : 0.4; c.textAlign = 'left'; c.font = '13px ' + BODY; c.fillStyle = on ? '#eaf3ff' : '#8fa0c0'; disc(c, 12, y + RH / 2, 4.5, (G.ELS[pl.el] || {}).color || '#9fd8ea'); c.fillStyle = on ? '#eaf3ff' : '#8fa0c0'; c.fillText(pl.name, 23, y + RH / 2 + 1);
        for (const w of forecast(pid, S.clock, S.clock + span)) {
          const x0 = Math.max(LX, X(w.a)), x1 = Math.min(558, X(w.b)); if (x1 - x0 < 2) continue; const me = sel && sel.w && sel.w.a === w.a && sel.w.p === w.p; c.globalAlpha = on ? 1 : 0.28;
          c.beginPath(); c.roundRect(x0 + 1, y + 4, x1 - x0 - 2, RH - 8, 6); if (w.p.rare) { c.fillStyle = '#ffd451'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff6c8'; c.stroke(); } else { c.globalAlpha *= 0.3; c.fillStyle = w.p.col; c.fill(); c.globalAlpha = on ? 1 : 0.28; c.lineWidth = 1.5; c.strokeStyle = w.p.col; c.stroke(); }
          if (me) { c.lineWidth = 3; c.strokeStyle = '#ffffff'; c.stroke(); }
          c.save(); c.clip(); c.font = (w.p.rare ? '700 ' : '') + '12px ' + BODY; c.fillStyle = w.p.rare ? '#3a2408' : '#ffffff'; let tw = c.measureText(w.p.name).width; if (x1 - x0 < tw + 5 && x1 - x0 > tw * 0.88 + 2) { c.font = (w.p.rare ? '700 ' : '') + '10.5px ' + BODY; tw *= 0.86; } if (x1 - x0 > tw + 2) { c.textAlign = 'center'; c.fillText(w.p.name, (x0 + x1) / 2, y + RH / 2 + 1); } else if (w.p.rare) { c.textAlign = 'center'; c.fillText('★', (x0 + x1) / 2, y + RH / 2 + 1); } c.restore();
        }
        c.globalAlpha = 1;
      });
      c.fillStyle = '#3fe3cf'; c.fillRect(LX - 1, HY - 4, 2.5, 434);
    }
    function side() {
      if (!box) return; box.innerHTML = ''; view = null; if (!sel) return; const p = sel.p, pl = G.PLANETS[p.pid], n = now(p.pid), on = open(p.pid), cost = p.rare ? 9 : 3, busy = S.pull && S.pull.b > S.clock, isNow = n && n.p === p, nx = forecast(p.pid, S.clock, S.clock + 7200).find((w) => w.p === p && w.b > S.clock); box.style.setProperty('--sc', p.col);
      view = E('canvas', { class: 'sk-view', width: 640, height: 400 });
      const when = isNow ? LL(`正在发生，余 ${mmss(n.b - S.clock)}`, `now, ${mmss(n.b - S.clock)} left`) : nx ? LL(`${mmss(nx.a - S.clock)} 后开始`, `starts in ${mmss(nx.a - S.clock)}`) : LL('两小时内没有', 'not in the next 2 h');
      box.append(view, E('div', { class: 'sk-name' }, [(p.rare ? '★ ' : '') + p.name, E('small', { text: LL(`${pl.name}　${when}`, `${pl.name} · ${when}`) })]), E('div', { class: 'sk-t muted', text: p.line }), E('div', { class: 'sk-t' }, [E('b', { text: LL('战斗', 'Battle') }), effText(p)]), E('div', { class: 'sk-t' }, [E('b', { text: LL('星灵', 'Lumens') }), wildText(p)]), E('div', { class: 'sk-t' }, [E('b', { text: LL('天象点', 'Sky Spot') }), LL(`${p.ev.n}${p.rare ? '，做到了会引来客人' : ''}`, `${p.ev.n}${p.rare ? '. Do it, and a guest will come' : ''}`)]),
        E('div', { class: 'sk-top', style: 'margin:0' }, pl.areas.slice(0, 3).map((a, i) => { const L = a.spawns.reduce((q, s) => [Math.min(q[0], s.lvMin), Math.max(q[1], s.lvMax)], [99, 1]); return E('button', { class: 'tab' + (i === ai ? ' active on' : ''), style: 'flex:1;min-width:0;padding:4px 2px;font-size:12px;line-height:1.35;white-space:nowrap;overflow:hidden', title: a.name, onclick: () => { ai = i; G.audio.sfx('click'); side(); } }, [a.name, E('br'), `Lv.${L[0]}–${L[1]}`]); })),
        E('div', { class: 'sk-btns' }, [E('button', { class: 'btn small', disabled: !on || busy || isNow || S.mark < cost, title: LL('用天痕把这种天象提前引来，10 秒后开始，持续 4 分钟', 'Spend Sky Traces to draw this sky event in early. It starts after 10 seconds and lasts 4 minutes'), text: busy ? LL('牵引中', 'Drawing In') : LL(`牵引（天痕 ${cost}）`, `Draw In (${cost} Traces)`), onclick: () => { if (pull(p)) { G.ui.toast(LL(`「${p.name}」正在靠近${pl.name}，10 秒后开始`, `${p.name} is moving in on ${pl.name}. Starts in 10 seconds`)); const w = forecast(p.pid, S.clock, S.clock + 400).find((q) => q.pull); if (w) setSel(w); head(); } } }), E('button', { class: 'btn small primary', disabled: !on, text: on ? LL('前往', 'Go') : LL('尚未抵达', 'Not reached'), onclick: () => { m.close(); travel(p.pid, ai); } })]));
      show();
    }
    const show = () => { if (!view || !sel) return; const c = view.getContext('2d'), z = 640 / 960; c.setTransform(z, 0, 0, z, 0, -30 * z); try { picture(c, sel.p.pid, ai, sel.p.id, (performance.now() - t0) / 1000 + 3); } catch (e) { console.error(e); } };
    const top = E('div', { class: 'sk-top' }), main = E('div', {}); root.append(top, main);
    function head() {
      top.innerHTML = ''; const B1 = (k, n) => E('button', { class: 'tab' + (tab === k ? ' active on' : ''), text: n, onclick: () => { if (tab !== k) { tab = k; G.audio.sfx('click'); draw(); } } });
      top.append(B1('cast', LL('预报', 'Forecast')), B1('rec', LL(`见录 ${nSeen()}/${LIST.length}`, `Sightings ${nSeen()}/${LIST.length}`))); if (tab === 'cast') for (const [s, n] of [[1200, LL('20 分', '20 min')], [2400, LL('40 分', '40 min')], [7200, LL('2 时', '2 h')]]) top.append(E('button', { class: 'tab' + (span === s ? ' on active' : ''), style: 'padding:3px 9px;font-size:12px', text: n, onclick: () => { span = s; G.audio.sfx('click'); head(); paint(); } }));
      const q = nextRare(7200); top.append(E('span', { class: 'sp' })); if (q && tab === 'cast') top.append(E('button', { class: 'tab', style: 'padding:3px 10px;font-size:12px;color:#ffd451', text: LL(`下一场稀有：${G.PLANETS[q.p.pid].name}「${q.p.name}」${q.a > S.clock ? mmss(q.a - S.clock) + ' 后' : '正在发生'}`, `Next rare: ${q.p.name} ${q.a > S.clock ? 'in ' + mmss(q.a - S.clock) : 'now'}`), onclick: () => { if (q.a > S.clock + span) span = 7200; head(); setSel(q); } })); top.append(E('span', { class: 'sk-mark', title: LL('目睹天象、完成天象点得到，用来牵引天象', 'Earned by seeing sky events and completing Sky Spots. Used to draw sky events in'), text: LL(`天痕 ${S.mark}`, `Traces ${S.mark}`) }), E('button', { class: 'tab', style: 'padding:3px 9px;font-size:12px', text: S.quiet ? LL('远讯 关', 'Alerts Off') : LL('远讯 开', 'Alerts On'), title: LL('稀有天象开始前两分多钟，在探索时提醒', 'While you explore, tells you about two minutes before a rare sky event begins'), onclick: () => { S.quiet = S.quiet ? 0 : 1; head(); } }));
    }
    function draw() {
      head(); main.innerHTML = ''; cv = box = view = null;
      if (tab === 'cast') {
        cv = E('canvas', { class: 'sk-chart', width: 1116, height: 868 }); box = E('div', { class: 'sk-side' }); main.append(E('div', { class: 'sk-main' }, [cv, box]));
        cv.onclick = (ev2) => { const R = cv.getBoundingClientRect(), x = ((ev2.clientX - R.left) / R.width) * 558, y = ((ev2.clientY - R.top) / R.height) * 434, i = Math.floor((y - HY) / RH), pid = rows[i]; if (!pid) return; const L = forecast(pid, S.clock, S.clock + span), hit = L.find((w) => x >= X(w.a) - 3 && x <= X(w.b) + 3) || L.slice().sort((a, b) => abs((X(a.a) + X(a.b)) / 2 - x) - abs((X(b.a) + X(b.b)) / 2 - x))[0]; if (hit) { G.audio.sfx('click'); if (!sel || sel.p.pid !== pid) ai = 0; setSel(hit); } };
        if (!sel) { const f = o.id && P[o.id] ? { p: P[o.id] } : pickFirst(); if (f) sel = { p: f.p, w: f.p === f && null || f }; } paint(); side();
      } else record();
    }
    function record() {
      const n = nSeen(), goals = E('div', { class: 'sk-goals' }, GOALS.map((g) => { const ok = n >= g[0] && !S.got[g[0]]; return E('button', { class: 'card sk-goal' + (S.got[g[0]] ? ' got' : ok ? ' ok' : ''), disabled: !ok, onclick: () => { S.got[g[0]] = 1; G.S.coins += g[1]; for (const k in g[2]) G.addItem(k, g[2][k]); G.audio.sfx('levelup'); G.ui.toast(LL(`见录称号「${g[3]}」　星币 +${g[1]}${Object.keys(g[2]).map((k) => `、${G.ITEMS[k].name} ×${g[2][k]}`).join('')}`, `Sightings title: ${g[3]}. Star Coins +${g[1]}${Object.keys(g[2]).map((k) => `, ${G.ITEMS[k].name} ×${g[2][k]}`).join('')}`)); G.hud.refresh(); G.save(); draw(); } }, [E('b', { text: LL(`目睹 ${g[0]} 种`, `Seen: ${g[0]}`) }), S.got[g[0]] ? LL(`称号「${g[3]}」`, `${g[3]}`) : ok ? LL('点击领取', 'Claim') : `${Math.min(n, g[0])} / ${g[0]}`]); }));
      const list = E('div', { class: 'sk-rec scroll' }, [goals, ...rows.map((pid) => E('div', { class: 'sk-row' }, [E('div', { class: 'sk-pl' }, [G.PLANETS[pid].name]), ...LIST.filter((p) => p.pid === pid).map((p) => { const k = S.seen[p.id] || 0, c = CV(288, 180), t = E('button', { class: 'sk-tile' + (k ? ' on' : ''), style: '--sc:' + (p.rare ? '#ffd451' : p.col), title: k ? p.line : LL('还没有亲眼见过', 'Not yet seen with your own eyes'), onclick: () => tile(p) }, [c, E('span', { text: (p.rare ? '★ ' : '') + (k ? p.name : LL('？？？', '???')) }), k ? E('em', { text: '×' + k }) : null]); if (k) queue.push([c, p]); else { const x = c.getContext('2d'); x.fillStyle = '#0d1536'; x.fillRect(0, 0, 288, 180); x.fillStyle = 'rgba(150,180,230,0.35)'; x.font = '64px ' + TITLE; x.textAlign = 'center'; x.fillText('?', 144, 98); } return t; })])),
        E('p', { class: 'muted', style: 'font-size:12px', text: LL('点一格可以看它的样子和下一次出现的时间，也可以把它投在观天台的玻璃球里。', 'Click a tile to see what it looks like and when it comes next, or to show it in the Skywatch\'s glass globe.') })]); main.append(list);
    }
    const queue = [];
    function tile(p) {
      G.audio.sfx('click'); const k = S.seen[p.id] || 0; if (!k) { tab = 'cast'; sel = null; o.id = p.id; const w = forecast(p.pid, S.clock, S.clock + 7200).find((q) => q.p === p); if (w && w.a > S.clock + span) span = 7200; draw(); if (w) setSel(w); return; }
      const c = CV(960, 600); c.style.cssText = 'width:100%;height:374px;object-fit:cover;border-radius:12px;display:block'; let end = false; const w = forecast(p.pid, S.clock, S.clock + 7200).find((q) => q.p === p), shown = S.dome === p.id;
      G.ui.modal({ title: p.name, wide: true, cls: 'sk-big', body: E('div', {}, [c, E('p', { class: 'muted', style: 'margin:8px 0 2px', text: p.line }), E('p', { class: 'sk-t', text: LL(`目睹 ${k} 次，天象点完成 ${S.ev[p.id] || 0} 次。${w ? (w.a > S.clock ? `下一次：${mmss(w.a - S.clock)} 后。` : '正在发生。') : '两小时内不会出现，可以牵引。'}`, `Seen: ${k}. Sky Spot completed: ${S.ev[p.id] || 0}. ${w ? (w.a > S.clock ? `Next in ${mmss(w.a - S.clock)}.` : 'Happening now.') : 'Not due in the next two hours, but it can be drawn in.'}`) })]), buttons: [{ label: shown ? LL('不再投影', 'Stop Showing') : LL('投在玻璃球里', 'Show in Globe'), onClick: (x) => { S.dome = shown ? '' : p.id; dn = 0; G.save(); x(); G.ui.toast(shown ? LL('玻璃球会自己挑正在发生的天象', 'The globe will pick from what\'s happening now') : LL(`玻璃球里换成了「${p.name}」`, `The globe now shows ${p.name}`)); } }, { label: LL('看预报', 'View Forecast'), primary: true, onClick: (x) => { x(); tab = 'cast'; sel = { p, w }; ai = 0; if (w && w.a > S.clock + span) span = 7200; draw(); } }], onClose: () => { end = true; } });
      const run = () => { if (end || stop) return; picture(c.getContext('2d'), p.pid, 0, p.id, (performance.now() - t0) / 1000 + 3); requestAnimationFrame(run); }; run();
    }
    let f = 0; const loop = () => { if (stop) return; raf = requestAnimationFrame(loop); if (queue.length) { const [c, p] = queue.shift(), x = c.getContext('2d'); x.setTransform(0.3, 0, 0, 0.3, 0, 0); picture(x, p.pid, 0, p.id, 6); } if (tab === 'cast' && f++ % 2 === 0) show(); };
    draw(); loop(); if (first) G.ui.toast(LL('观天台启动了。天痕 +1', 'The Skywatch is running. Sky Traces +1'));
    return m;
  }

  // ================================================================ quests
  if (G.quests && G.quests.add && LIST.length) {
    const S = () => peek() || { seen: {}, ev: {}, got: {} }, Q = (o) => G.quests.add(Object.assign({ tag: LL('天象', 'Sky Event'), goal: 1 }, o)), seen = () => LIST.filter((p) => S().seen[p.id]).length;
    Q({ id: 'sky_1', title: LL('天象 · 抬头看看', 'Sky Event · Look Up'), req: ['m_boss_verda'], desc: LL('每个地方的天空都有自己的脾气。有时候映在天上的，是很久以前的某一天。左上角的小牌子会写着下一次变天的时间，等它一次。', 'Every place has a sky with a temper of its own. Sometimes what it shows is a day from long ago. The small sign at the top left tells you when it will next change. Wait for it once.'), value: () => Math.min(1, seen()), reward: { coins: 150, items: { capsule: 3 } } });
    Q({ id: 'sky_2', title: LL('天象 · 观天台', 'Sky Event · The Skywatch'), req: ['sky_1'], desc: LL('萤火号舰桥右边多了一颗玻璃球。用它看所有地方的预报。', 'There is a new glass globe on the right side of the Firefly\'s bridge. Use it to see the forecast for every planet.'), value: () => (S().met ? 1 : 0), reward: { coins: 200 } });
    Q({ id: 'sky_3', title: LL('天象 · 只有这时候', 'Sky Event · Only Right Now'), req: ['sky_1'], desc: LL('天象出现时，地上会有一处发光的天象点。天色恢复之前去看看，并且做到它。', 'When a sky event begins, a glowing Sky Spot appears on the ground. Go to it before the sky clears, and see it through.'), value: () => Math.min(1, Object.keys(S().ev).length), reward: { coins: 250, items: { potion2: 2 } } });
    Q({ id: 'sky_4', title: LL('天象 · 五种天色', 'Sky Event · Five Skies'), req: ['sky_2'], desc: LL('亲眼看见 5 种不同的天象。', 'See 5 different sky events with your own eyes.'), goal: 5, value: () => Math.min(5, seen()), reward: { coins: 500, items: { capsule2: 3 } } });
    Q({ id: 'sky_5', title: LL('天象 · 值得跑一趟', 'Sky Event · Worth the Trip'), req: ['sky_2'], desc: LL('预报里金色的是稀有天象。赶在它结束之前到场。', 'The gold ones in the forecast are rare sky events. Be there before one ends.'), value: () => (LIST.some((p) => p.rare && S().seen[p.id]) ? 1 : 0), reward: { coins: 800, items: { capsule3: 1 } } });
    Q({ id: 'sky_6', title: LL('天象 · 牵一片天', 'Sky Event · Draw Down the Sky'), req: ['sky_3', 'sky_2'], desc: LL('用天痕把一种天象提前引来。在观天台选中它，按下「牵引」。', 'Draw in a sky event early with Sky Traces. Choose one at the Skywatch and press Draw In.'), value: () => Math.min(1, S().pulls || 0), reward: { coins: 400 } });
    Q({ id: 'sky_7', title: LL('天象 · 天色收集者', 'Sky Event · Collector of Skies'), req: ['sky_4'], desc: LL('亲眼看见 15 种不同的天象。', 'See 15 different sky events with your own eyes.'), goal: 15, value: () => Math.min(15, seen()), reward: { coins: 1500, items: { notes: 2 } } });
    Q({ id: 'sky_8', title: LL('天象 · 与天相识', 'Sky Event · Friend of the Sky'), req: ['sky_7'], desc: LL(`亲眼看见全部 ${LIST.length} 种天象。`, `See all ${LIST.length} sky events with your own eyes.`), goal: LIST.length, value: () => seen(), reward: { coins: 4000, items: { capsule3: 5 } } });
  }

  // ================================================================ for the trailer and for tests
  // demo('aeris', 'aeris_whale') puts the phenomenon on and goes there; opt: { area: 0-2, card: false, battle: true, event: true, stay: true }
  function demo(pid, id, opt) {
    opt = opt || {}; const p = P[id] || P[pid + '_' + id] || LIST.find((q) => q.pid === pid && q.rare); if (!p) return null; css(); if (G.sceneName === 'battle') G.endBattle({ win: false, ran: true }); force = { pid: p.pid, id: p.id, a: Math.round(st().clock) }; memo.t = -1; ev = null; last = null; card = null; delete st().done[p.pid]; delete st().saw; delete st().guest;
    if (!opt.stay || !world()) G.go('world', { planet: p.pid, area: G.PLANETS[p.pid].areas[opt.area || 0].id }); const w = world(); if (w) w.banner = 99;
    if (opt.card === false) { card = { p, t: 99 }; stay = 1; }
    if (opt.battle) { const a = w.area, s = a.spawns.find((q) => q.sky) || a.spawns[0]; G.startBattle({ kind: 'wild', foes: [G.makeWild(opt.foe || s.sp, s.lvMax)], canCatch: true, canRun: true, backdrop: a.backdrop }); }
    if (opt.event) setTimeout(() => { evTick(0); if (ev && ev.phase === 'idle') begin(); }, opt.event === true ? 300 : opt.event);
    return { id: p.id, name: p.name, effect: effText(p) };
  }
  const stopDemo = () => { force = null; memo.t = -1; last = null; ev = null; card = null; hud(); };
  G.sky = { demo, stop: stopDemo, base: base0, time: (id, k, run) => run((c, t) => pass(c, V[id][k], 1, t, [480, 160, 0.9]), 60), picture, open: observatory, LIST, P, V, now, forecast, windows, nextRare, pull, travel, title: titleOf, effText, wildText, arm, disarm: () => { B = null; }, state: st, seenCount: nSeen, cutout: (key) => cutout(key, G.BACKDROP_ART[key]), tick, get ev() { return ev; }, get battle() { return B; }, begin, dress: (c, bd, t, id, k) => drawBack(c, bd, t, id, k == null ? 1 : k) };
})();
