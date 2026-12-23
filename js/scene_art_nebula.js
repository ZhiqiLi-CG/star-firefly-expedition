// 星萤远征 — hand-painted backdrops for 星渊 (nebula, element 星), the edge of a fading star-sea.
//   nebula_0 微光渡口  arrival shore: a mirror shoal, the moored Lantern Ferry, the great light setting on the horizon
//   nebula_1 星云回廊  deeper: a twisting corridor of floating arches over the abyss, leading into a nebula vortex
//   nebula_2 诞生之环  the guardian's sanctum: the colossal Ring of Birth around the dimming heart-star
// Registered into G.BACKDROP_ART (see js/scene_art_core.js): paint(ctx, rnd) once into a cache, live(ctx, t, rnd) per frame.
(function () {
  'use strict';
  const G = window.G;
  const W = 960, H = 600, TAU = Math.PI * 2;

  // =====================================================================
  // paint kit
  // =====================================================================
  const RGB = {};
  function rgb(c) {
    let v = RGB[c];
    if (!v) {
      let h = c.slice(1);
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      const n = parseInt(h, 16);
      v = RGB[c] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    return v;
  }
  function rgba(c, a) {
    const p = rgb(c);
    a = a < 0 ? 0 : a > 1 ? 1 : a;
    return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a.toFixed(3) + ')';
  }
  function mix(c1, c2, k) {
    const a = rgb(c1), b = rgb(c2);
    let s = '#';
    for (let i = 0; i < 3; i++) s += Math.round(a[i] + (b[i] - a[i]) * k).toString(16).padStart(2, '0');
    return s;
  }
  const lerp = (a, b, k) => a + (b - a) * k;
  const gs = (R) => (R() + R() + R() - 1.5) / 1.5; // bell-shaped in [-1, 1]
  const pick = (R, arr) => arr[Math.floor(R() * arr.length) % arr.length];
  const range = (R, a, b) => a + R() * (b - a);

  function lin(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    for (const s of stops) g.addColorStop(s[0], s[1]);
    return g;
  }
  function rad(c, x0, y0, r0, x1, y1, r1, stops) {
    const g = c.createRadialGradient(x0, y0, r0, x1, y1, r1);
    for (const s of stops) g.addColorStop(s[0], s[1]);
    return g;
  }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.01, r), 0, TAU); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU); }
  function poly(c, pts) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
  }
  // soft round light / cloud puff
  function blob(c, x, y, r, col, a) {
    if (r < 0.5 || a <= 0.002) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, a));
    g.addColorStop(0.25, rgba(col, a * 0.72));
    g.addColorStop(0.55, rgba(col, a * 0.3));
    g.addColorStop(0.8, rgba(col, a * 0.08));
    g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function eblob(c, x, y, rx, ry, rot, col, a) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(1, ry / rx);
    blob(c, 0, 0, rx, col, a);
    c.restore();
  }
  function layer() {
    const k = document.createElement('canvas'); k.width = W; k.height = H;
    const x = k.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round';
    return { k, x };
  }
  // point on a polyline of [x, y, halfWidth] at parameter u in 0..1
  function along(pts, u) {
    const n = pts.length - 1, f = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(f), k = f - i;
    const a = pts[i], b = pts[i + 1];
    return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), w: lerp(a[2], b[2], k), i, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  }
  // nebula: many soft translucent puffs scattered along a path
  function cloud(c, R, pts, o) {
    c.save(); c.globalCompositeOperation = o.mode || 'screen';
    for (let i = 0; i < o.n; i++) {
      const p = along(pts, R());
      const r = o.r[0] + (o.r[1] - o.r[0]) * Math.pow(R(), o.pow || 1.6);
      blob(c, p.x + gs(R) * p.w, p.y + gs(R) * p.w * (o.sq || 0.6), r, pick(R, o.cols), o.a[0] + (o.a[1] - o.a[0]) * R());
    }
    c.restore();
  }
  // dark dust lanes carving structure into a nebula
  function dust(c, R, pts, o) {
    for (let i = 0; i < o.n; i++) {
      const p = along(pts, R());
      const r = o.r[0] + (o.r[1] - o.r[0]) * Math.pow(R(), 1.5);
      blob(c, p.x + gs(R) * p.w, p.y + gs(R) * p.w * 0.5, r, o.col, o.a[0] + (o.a[1] - o.a[0]) * R());
    }
  }
  // fine filaments following a path
  function wisps(c, R, pts, n, cols, a, lw, len) {
    // strokes go to a scratch layer that is blurred once (a filter per stroke is very slow)
    const L = layer(), x2 = L.x;
    for (let i = 0; i < n; i++) {
      const p = along(pts, R());
      const ang = p.ang + gs(R) * 0.5, Ln = len * (0.4 + R()), ca = Math.cos(ang), sa = Math.sin(ang);
      const x = p.x + gs(R) * p.w * 0.9, y = p.y + gs(R) * p.w * 0.5, bend = gs(R) * Ln * 0.35;
      x2.strokeStyle = rgba(pick(R, cols), a * (0.3 + 0.7 * R()));
      x2.lineWidth = lw * (0.4 + R());
      x2.beginPath();
      x2.moveTo(x - ca * Ln / 2, y - sa * Ln / 2);
      x2.quadraticCurveTo(x - sa * bend, y + ca * bend, x + ca * Ln / 2, y + sa * Ln / 2);
      x2.stroke();
    }
    c.save(); c.globalCompositeOperation = 'screen'; c.filter = 'blur(0.7px)';
    c.drawImage(L.k, 0, 0);
    c.restore();
  }
  // four-point sparkle
  function glint(c, x, y, L, col, a) {
    blob(c, x, y, L * 0.75, col, a * 0.35);
    c.save(); c.globalCompositeOperation = 'lighter';
    let g = c.createLinearGradient(x - L, 0, x + L, 0);
    g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.5, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.fillRect(x - L, y - 0.6, L * 2, 1.2);
    g = c.createLinearGradient(0, y - L, 0, y + L);
    g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.5, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.fillRect(x - 0.6, y - L, 1.2, L * 2);
    c.fillStyle = rgba('#ffffff', a); circ(c, x, y, Math.min(1.6, L * 0.14)); c.fill();
    c.restore();
  }
  const STARC = ['#ffffff', '#e6eeff', '#c8d6ff', '#fff1d2', '#ffdcae', '#ffd4ec', '#c4fff2'];
  function starfield(c, R, n, x0, y0, x1, y1, o) {
    o = o || {};
    for (let i = 0; i < n; i++) {
      const x = range(R, x0, x1), y = range(R, y0, y1);
      const m = Math.pow(R(), o.pow || 3.4), col = pick(R, o.cols || STARC), a = (0.25 + 0.75 * R()) * (o.a || 1);
      if (o.mask && !o.mask(x, y)) continue;
      if (m < 0.32) { c.fillStyle = rgba(col, a * 0.85); const s = 0.5 + m * 2; c.fillRect(x, y, s, s); }
      else if (m < 0.82) { blob(c, x, y, 3 + m * 5, col, a * 0.3); c.fillStyle = rgba(col, a); circ(c, x, y, 0.5 + m * 1.1); c.fill(); }
      else glint(c, x, y, 5 + m * 9, col, a);
    }
  }
  function constellation(c, pts, links, col, a) {
    c.save();
    c.strokeStyle = rgba(col, a * 0.42); c.lineWidth = 0.9; c.setLineDash([2, 3]);
    for (const l of links) { c.beginPath(); c.moveTo(pts[l[0]][0], pts[l[0]][1]); c.lineTo(pts[l[1]][0], pts[l[1]][1]); c.stroke(); }
    c.setLineDash([]);
    c.restore();
    for (const p of pts) glint(c, p[0], p[1], p[2] || 5, col, a);
  }
  // faceted floating crystal shard, lit facet on the right (rotate to aim it)
  function shard(c, R, x, y, h, rot, light, dark, rimA) {
    const w = h * range(R, 0.22, 0.4);
    const top = [gs(R) * w * 0.2, -h / 2], bot = [gs(R) * w * 0.25, h / 2];
    const l1 = [-w * range(R, 0.8, 1.1), -h * range(R, 0.08, 0.3)], l2 = [-w * range(R, 0.55, 0.85), h * range(R, 0.12, 0.32)];
    const r1 = [w * range(R, 0.8, 1.1), -h * range(R, 0.12, 0.32)], r2 = [w * range(R, 0.55, 0.85), h * range(R, 0.18, 0.34)];
    c.save(); c.translate(x, y); c.rotate(rot);
    poly(c, [top, l1, l2, bot]); c.fillStyle = dark; c.fill();
    poly(c, [top, r1, r2, bot]); c.fillStyle = lin(c, 0, -h / 2, w, h / 2, [[0, light], [1, dark]]); c.fill();
    c.strokeStyle = rgba('#ffffff', rimA); c.lineWidth = 0.9;
    c.beginPath(); c.moveTo(top[0], top[1]); c.lineTo(r1[0], r1[1]); c.lineTo(r2[0], r2[1]); c.stroke();
    c.strokeStyle = rgba('#ffffff', rimA * 0.6);
    c.beginPath(); c.moveTo(top[0], top[1]); c.lineTo(bot[0], bot[1]); c.stroke();
    c.restore();
  }
  // mirror a layer around a horizontal axis into the band y0..y1, alpha fading a0 -> a1
  function reflect(c, src, axis, y0, y1, o) {
    const T = layer(), t = T.x;
    const F = o.wave ? layer() : T, f = F.x;
    f.save();
    if (o.blur) f.filter = 'blur(' + o.blur + 'px)';
    f.translate(0, axis); f.scale(1, -(o.squash || 1)); f.translate(0, -axis);
    f.drawImage(src, 0, 0);
    f.restore();
    if (o.wave) {
      // break the mirror into horizontal strips that sway like a glassy swell
      const h = o.wave.h || 2;
      for (let y = y0; y < y1; y += h) {
        const k = (y - y0) / Math.max(1, y1 - y0);
        const dx = (Math.sin(y * o.wave.f) + 0.5 * Math.sin(y * o.wave.f * 2.7 + 1.3)) * o.wave.a * (0.35 + k);
        t.drawImage(F.k, 0, y, W, h, dx, y, W, h);
      }
    }
    t.globalCompositeOperation = 'destination-in';
    t.fillStyle = lin(t, 0, y0, 0, y1, [[0, 'rgba(0,0,0,' + o.a0 + ')'], [1, 'rgba(0,0,0,' + o.a1 + ')']]);
    t.fillRect(0, 0, W, H);
    c.save();
    c.beginPath(); c.rect(0, y0, W, y1 - y0); c.clip();
    c.globalCompositeOperation = o.mode || 'source-over';
    c.drawImage(T.k, 0, 0);
    c.restore();
  }
  // erase everything below y (keeps a sky layer clean above its horizon)
  function cutBelow(c, y) {
    c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fillRect(0, y, W, H - y); c.restore();
  }
  function vignette(c, cx, cy, r0, r1, col, a) {
    c.fillStyle = rad(c, cx, cy, r0, cx, cy, r1, [[0, rgba(col, 0)], [1, rgba(col, a)]]);
    c.fillRect(0, 0, W, H);
  }
  // floating rock: flat top at y, jagged cone hanging below
  function floatRock(c, R, x, y, w, h, top, side, rim) {
    const pts = [[x - w, y]];
    const n = 9;
    for (let i = 1; i < n; i++) {
      const k = i / n, d = 1 - Math.abs(2 * k - 1);
      pts.push([x - w + 2 * w * k + gs(R) * w * 0.05, y + h * Math.pow(d, 0.7) * range(R, 0.72, 1)]);
    }
    pts.push([x + w, y]);
    poly(c, pts);
    c.fillStyle = lin(c, x - w, y, x + w * 0.4, y + h, [[0, side], [1, mix(side, '#000000', 0.45)]]); c.fill();
    ell(c, x, y, w, w * 0.18); c.fillStyle = top; c.fill();
    if (rim) { c.strokeStyle = rim; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y, w, w * 0.18, 0, 0.1, Math.PI - 0.1); c.stroke(); }
  }
  // flat glowing flower lying on the glass
  function starLily(c, x, y, s, col, core) {
    c.save(); c.translate(x, y); c.scale(1, 0.38);
    blob(c, 0, 0, 26 * s, col, 0.22);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3;
      c.save(); c.rotate(a);
      c.fillStyle = lin(c, 0, 0, 13 * s, 0, [[0, rgba(core, 0.9)], [1, rgba(col, 0.25)]]);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(7 * s, -5 * s, 14 * s, 0); c.quadraticCurveTo(7 * s, 5 * s, 0, 0); c.fill();
      c.restore();
    }
    c.fillStyle = core; circ(c, 0, 0, 2.6 * s); c.fill();
    c.restore();
  }
  // hanging glass lantern with a captured star
  function lantern(c, x, y, s, glow, core) {
    blob(c, x, y, 26 * s, glow, 0.35);
    c.fillStyle = rad(c, x - 2 * s, y - 3 * s, 0, x, y, 8 * s, [[0, '#ffffff'], [0.4, core], [1, rgba(glow, 0.5)]]);
    c.beginPath(); c.moveTo(x, y - 10 * s);
    c.bezierCurveTo(x + 8 * s, y - 4 * s, x + 7 * s, y + 6 * s, x, y + 9 * s);
    c.bezierCurveTo(x - 7 * s, y + 6 * s, x - 8 * s, y - 4 * s, x, y - 10 * s);
    c.fill();
    c.strokeStyle = rgba('#ffe6a8', 0.9); c.lineWidth = Math.max(0.8, 1.1 * s); c.stroke();
    c.fillStyle = '#ffe6a8'; c.fillRect(x - 3 * s, y - 12 * s, 6 * s, 2.4 * s);
  }
  // cheap lazy cache for live data (deterministic: built from rnd(seed))
  function lazy(key, build) { return LIVE[key] || (LIVE[key] = build()); }
  const LIVE = {};
  function twinkle(c, list, t) {
    for (const s of list) {
      const k = 0.5 + 0.5 * Math.sin(t * s.w + s.p), a = s.a * k * k;
      if (a < 0.03) continue;
      if (s.g) glint(c, s.x, s.y, s.r * (0.7 + 0.5 * k), s.c, a);
      else { c.fillStyle = rgba(s.c, a); circ(c, s.x, s.y, s.r); c.fill(); }
    }
  }
  function makeTwinkles(R, n, x0, y0, x1, y1, glints) {
    const out = [];
    for (let i = 0; i < n; i++) {
      out.push({ x: range(R, x0, x1), y: range(R, y0, y1), r: i < glints ? range(R, 5, 10) : range(R, 0.7, 1.6), g: i < glints,
        c: pick(R, STARC), a: range(R, 0.5, 1), w: range(R, 0.8, 2.6), p: R() * TAU });
    }
    return out;
  }

  // =====================================================================
  // nebula_0 · 微光渡口 — the ferry shore at the edge of the star-sea
  // =====================================================================
  const A1 = { HY: 272, SH: 316, LX: 616, BOATX: 258, WL: 304 };

  function ferryGreatLight(c, R) {
    const x = A1.LX, y = A1.HY + 20, r = 56; // mostly sunk below the horizon
    c.save(); c.globalCompositeOperation = 'screen';
    // pillar of light rising from the setting star
    c.fillStyle = lin(c, 0, 40, 0, y, [[0, 'rgba(255,226,170,0)'], [0.65, 'rgba(255,226,170,0.06)'], [1, 'rgba(255,236,196,0.24)']]);
    c.beginPath(); c.moveTo(x - 40, y); c.lineTo(x - 5, 40); c.lineTo(x + 5, 40); c.lineTo(x + 40, y); c.fill();
    // broad soft rays
    for (let i = 0; i < 22; i++) {
      const a = -Math.PI * (0.05 + 0.9 * (i / 21)) + gs(R) * 0.04, L = range(R, 140, 400), wd = range(R, 0.01, 0.026);
      c.fillStyle = rad(c, x, y, 0, x, y, L, [[0, 'rgba(255,230,184,0.09)'], [1, 'rgba(255,230,184,0)']]);
      c.beginPath(); c.moveTo(x, y); c.arc(x, y, L, a - wd, a + wd); c.closePath(); c.fill();
    }
    // fine corona threads
    for (let i = 0; i < 110; i++) {
      const a = -Math.PI * (0.02 + 0.96 * R()), r0 = r + range(R, 2, 10), L = range(R, 30, 120) * (R() < 0.12 ? 2.4 : 1);
      c.strokeStyle = rgba(R() < 0.2 ? '#bffff4' : '#ffeac4', range(R, 0.05, 0.17)); c.lineWidth = range(R, 0.5, 1.4);
      c.beginPath(); c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); c.lineTo(x + Math.cos(a) * (r0 + L), y + Math.sin(a) * (r0 + L)); c.stroke();
    }
    blob(c, x, y, 440, '#ffb47a', 0.13);
    blob(c, x, y, 240, '#ffd8a8', 0.22);
    blob(c, x, y, 130, '#fff2dc', 0.45);
    // halo ring
    c.strokeStyle = rgba('#ffeccc', 0.1); c.lineWidth = 18; c.beginPath(); c.arc(x, y, 112, Math.PI, TAU); c.stroke();
    c.strokeStyle = rgba('#ffeccc', 0.22); c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, 112, Math.PI, TAU); c.stroke();
    c.strokeStyle = rgba('#bffff4', 0.12); c.lineWidth = 1; c.beginPath(); c.arc(x, y, 150, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    c.restore();
    // the star's face: pale, almost white
    c.fillStyle = rad(c, x - 10, y - 18, 3, x, y, r, [[0, '#ffffff'], [0.55, '#fff7e6'], [0.85, '#ffe6b8'], [1, '#ffd29a']]);
    circ(c, x, y, r); c.fill();
    // ash: a grey-violet broken ring where its fire has gone quiet
    for (let j = 0; j < 7; j++) {
      const a0 = -Math.PI + j * 0.46 + R() * 0.2, a1 = a0 + range(R, 0.12, 0.34);
      c.strokeStyle = rgba('#7a6aa8', 0.55); c.lineWidth = 2.4; c.beginPath(); c.arc(x, y, r + 5, a0, a1); c.stroke();
      c.strokeStyle = rgba('#ffeccc', 0.5); c.lineWidth = 1; c.beginPath(); c.arc(x, y, r + 12 + (j % 3) * 6, a0 + 0.2, a1 + 0.35); c.stroke();
    }
  }

  function farIsle(c, R, x, y, w, col, light) {
    floatRock(c, R, x, y, w, w * 0.9, mix(col, '#ffffff', 0.08), col, rgba(light, 0.4));
    const n = 2 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) {
      const sx = x + gs(R) * w * 0.6, sh = range(R, 0.5, 1.4) * w;
      c.fillStyle = col;
      c.beginPath(); c.moveTo(sx - 2.5, y); c.lineTo(sx, y - sh); c.lineTo(sx + 2.5, y); c.fill();
      blob(c, sx, y - sh * 0.7, 5, light, 0.6);
      c.fillStyle = light; c.fillRect(sx - 0.6, y - sh * 0.7 - 0.6, 1.2, 1.2);
    }
  }

  function ferryFar(c, R) {
    const HY = A1.HY, haze = '#33467e';
    // distant floating isles, left
    farIsle(c, R, 128, 236, 18, mix('#1c2860', haze, 0.6), '#ffe0a0');
    farIsle(c, R, 470, 236, 12, mix('#1c2860', haze, 0.7), '#ffe0a0');
    // the ferrymen's harbour on the left horizon: a low headland of domes with lit windows
    const hc = mix('#1e2a62', haze, 0.62);
    c.fillStyle = hc;
    c.beginPath(); c.moveTo(-10, HY + 1);
    for (let x = -10; x <= 300; x += 10) c.lineTo(x, HY - 9 * Math.exp(-((x - 70) * (x - 70)) / 9000) - 3 * Math.sin(x * 0.07) - 3);
    c.lineTo(300, HY + 1); c.fill();
    for (const [dx, dr] of [[18, 9], [44, 13], [70, 7], [98, 11], [150, 8], [196, 6], [232, 9]]) {
      const by = HY - 9 * Math.exp(-((dx - 70) * (dx - 70)) / 9000) - 3;
      c.fillStyle = mix(hc, '#ffffff', 0.06); c.beginPath(); c.arc(dx, by, dr, Math.PI, TAU); c.fill();
      c.fillStyle = rgba('#ffe0a0', 0.35); c.fillRect(dx - dr, by - 1, dr * 2, 1);
      if (dr > 7) { blob(c, dx, by - dr * 0.4, 6, '#ffd890', 0.6); c.fillStyle = '#ffe8b8'; c.fillRect(dx - 1, by - dr * 0.5, 2, 2.4); }
    }
    // a slim beacon tower
    c.fillStyle = hc; c.fillRect(126, HY - 58, 4, 52);
    c.beginPath(); c.moveTo(121, HY - 6); c.lineTo(128, HY - 64); c.lineTo(135, HY - 6); c.fill();
    blob(c, 128, HY - 64, 16, '#9ff4ea', 0.6); glint(c, 128, HY - 64, 9, '#e8fffb', 0.9);
    // a stair that climbs out of the sea and stops in mid-air (right)
    const sc = mix('#24346e', haze, 0.55);
    c.strokeStyle = sc; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(772, HY); c.lineTo(776 + 15 * 6.6, HY - 6 - 15 * 6.4); c.stroke();
    for (let i = 0; i < 21; i++) {
      const loose = Math.max(0, i - 15);
      const x = 776 + i * 6.6 + loose * 4, y = HY - 4 - i * 6.4 - loose * loose * 2.2;
      c.save(); c.translate(x + 5, y); c.rotate(loose * 0.12 * (i % 2 ? 1 : -1));
      c.fillStyle = sc; c.fillRect(-5, 0, 10, 3);
      c.fillStyle = rgba('#ffe2a8', 0.45); c.fillRect(-5, 0, 10, 0.9);
      c.restore();
    }
    lantern(c, 931, 92, 0.5, '#ffd48a', '#fff2c8');
    // broken far arch on the right edge
    c.save();
    c.strokeStyle = mix('#1c2860', haze, 0.4); c.lineWidth = 9;
    c.beginPath(); c.moveTo(880, HY); c.lineTo(880, 196); c.arc(915, 196, 35, Math.PI, Math.PI * 1.55); c.stroke();
    c.beginPath(); c.arc(915, 192, 35, Math.PI * 1.75, Math.PI * 2.05); c.stroke(); // floating fragment
    c.beginPath(); c.moveTo(951, 206); c.lineTo(951, HY); c.stroke();
    c.strokeStyle = rgba('#ffe0a0', 0.3); c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(884.5, HY); c.lineTo(884.5, 196); c.stroke();
    c.restore();
  }

  function ferryShards(c, R) {
    // big crystal fragments drifting above the right side of the sea
    const big = [[792, 128, 46, 0.5], [846, 176, 30, -0.4], [742, 196, 22, 0.9], [900, 110, 24, -0.7], [700, 132, 14, 0.2]];
    for (const b of big) {
      blob(c, b[0], b[1], b[2] * 1.4, '#8fe8ff', 0.12);
      shard(c, R, b[0], b[1], b[2], b[3], '#c8f4ff', '#3a4a92', 0.6);
    }
    for (let i = 0; i < 11; i++) {
      const x = range(R, 660, 950), y = range(R, 70, 240), h = range(R, 4, 9);
      blob(c, x, y, h * 1.6, '#8fe8ff', 0.1);
      shard(c, R, x, y, h, R() * TAU, '#b8e8ff', '#3a4a8a', 0.35);
    }
  }

  function ferryBoat(c) {
    const X = A1.BOATX;
    // lantern on the mooring rope and the post on the shore
    c.strokeStyle = rgba('#e8dcc0', 0.55); c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(118, 246); c.quadraticCurveTo(84, 296, 58, 288); c.stroke();
    c.fillStyle = '#1a2050'; c.fillRect(52, 280, 10, 34);
    c.fillStyle = '#ffd890'; c.fillRect(50, 278, 14, 3);
    lantern(c, 57, 270, 0.6, '#ffd48a', '#fff4d0');
    // wing-sails (translucent, veined like a firefly's wings)
    const sail = (pts, tint) => {
      c.save();
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      c.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]);
      c.bezierCurveTo(pts[4][0], pts[4][1], pts[5][0], pts[5][1], pts[6][0], pts[6][1]);
      c.closePath();
      c.fillStyle = lin(c, 0, 130, 0, 270, [[0, rgba(tint, 0.42)], [0.6, rgba('#8a7cf0', 0.22)], [1, rgba('#b8fff0', 0.12)]]);
      c.fill();
      c.strokeStyle = rgba('#e6fffa', 0.6); c.lineWidth = 1.1; c.stroke();
      c.clip();
      c.strokeStyle = rgba('#e6fffa', 0.18); c.lineWidth = 0.8;
      for (let i = 1; i < 7; i++) {
        c.beginPath(); c.moveTo(pts[0][0], pts[0][1] + i * 4);
        c.quadraticCurveTo(lerp(pts[0][0], pts[3][0], 0.5) + (pts[3][0] - pts[0][0]) * 0.1, pts[0][1] + i * 20, pts[3][0] + (pts[0][0] - pts[3][0]) * 0.05 * i, pts[0][1] + i * 22);
        c.stroke();
      }
      c.restore();
    };
    sail([[X + 4, 128], [X - 30, 128], [X - 66, 140], [X - 70, 156], [X - 52, 206], [X - 40, 248], [X + 2, 264]], '#7ee8e0');
    sail([[X + 6, 136], [X + 40, 136], [X + 78, 150], [X + 82, 162], [X + 70, 206], [X + 56, 244], [X + 8, 258]], '#a4b8ff');
    // constellation sewn into the sails
    constellation(c, [[X - 44, 168, 4], [X - 22, 196, 5], [X - 40, 226, 3.5], [X + 30, 176, 4], [X + 50, 214, 5], [X + 24, 236, 3.5]],
      [[0, 1], [1, 2], [3, 4], [4, 5], [1, 4]], '#ffe6a8', 0.8);
    // mast + yard
    c.strokeStyle = '#2a2a62'; c.lineWidth = 4.5;
    c.beginPath(); c.moveTo(X + 4, 284); c.lineTo(X + 4, 112); c.stroke();
    c.strokeStyle = '#e8e2ff'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(X + 5, 284); c.lineTo(X + 5, 112); c.stroke();
    c.strokeStyle = '#ffd890'; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(X - 72, 142); c.quadraticCurveTo(X + 4, 112, X + 86, 148); c.stroke();
    for (const ry of [150, 196, 240]) { c.fillStyle = '#ffd890'; c.fillRect(X + 1, ry, 8, 3); }
    glint(c, X + 4, 108, 14, '#fff2c8', 0.95);
    // the guiding lantern hanging from the yard tip
    c.strokeStyle = rgba('#ffe6a8', 0.8); c.lineWidth = 1;
    c.beginPath(); c.moveTo(X + 86, 148); c.lineTo(X + 86, 168); c.stroke();
    lantern(c, X + 86, 180, 1.15, '#ffd07a', '#fff6d8');
    // hull: a pale crescent
    const hull = () => {
      c.beginPath();
      c.moveTo(114, 238);
      c.bezierCurveTo(150, 270, 204, 280, X, 280);
      c.bezierCurveTo(318, 280, 372, 266, 404, 226);
      c.bezierCurveTo(394, 270, 342, 302, X, 302);
      c.bezierCurveTo(182, 302, 132, 280, 114, 238);
      c.closePath();
    };
    hull();
    c.fillStyle = lin(c, 0, 236, 0, 303, [[0, '#f4f0ff'], [0.3, '#c4c2f0'], [0.7, '#6a68b0'], [1, '#34347a']]);
    c.fill();
    c.save(); hull(); c.clip();
    c.fillStyle = lin(c, 0, 286, 0, 303, [[0, 'rgba(120,240,224,0)'], [1, 'rgba(120,240,224,0.45)']]);
    c.fillRect(100, 280, 320, 24);
    c.strokeStyle = rgba('#ffffff', 0.55); c.lineWidth = 2;
    c.beginPath(); c.moveTo(130, 254); c.bezierCurveTo(170, 282, 230, 288, X, 288); c.bezierCurveTo(300, 288, 360, 276, 392, 246); c.stroke();
    c.restore();
    c.strokeStyle = rgba('#ffe2b0', 0.55); c.lineWidth = 3;
    c.beginPath(); c.moveTo(404, 228); c.bezierCurveTo(394, 270, 342, 300, X + 40, 301); c.stroke();
    c.strokeStyle = '#ffd890'; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(114, 238); c.bezierCurveTo(150, 270, 204, 280, X, 280); c.bezierCurveTo(318, 280, 372, 266, 404, 226); c.stroke();
    // curled prow and stern
    c.lineWidth = 2.4;
    c.beginPath(); c.arc(121, 232, 8, Math.PI * 0.8, Math.PI * 2.4); c.stroke();
    c.beginPath(); c.arc(400, 218, 9, Math.PI * 0.6, Math.PI * -0.9, true); c.stroke();
    c.strokeStyle = rgba('#ffe6a8', 0.7); c.lineWidth = 1;
    c.beginPath(); c.moveTo(126, 228); c.lineTo(126, 248); c.stroke();
    c.beginPath(); c.moveTo(406, 212); c.lineTo(408, 236); c.stroke();
    lantern(c, 126, 254, 0.55, '#ffd48a', '#fff4d0');
    lantern(c, 408, 242, 0.55, '#9ff4ea', '#e8fffb');
    // portholes
    for (let i = 0; i < 7; i++) {
      const px = 176 + i * 28, py = 290 - Math.sin((i / 6) * Math.PI) * 2;
      blob(c, px, py, 9, '#9ff4ea', 0.4);
      c.fillStyle = '#e6fffb'; circ(c, px, py, 2.2); c.fill();
    }
  }

  function paintFerry(c, rnd) {
    const R = rnd(70701), HY = A1.HY, SH = A1.SH;
    // ---------------------------------------------------------------- sky layer (also reflected)
    const S = layer(), s = S.x;
    s.fillStyle = lin(s, 0, 0, 0, HY, [[0, '#04061a'], [0.3, '#0a103a'], [0.62, '#16215c'], [0.86, '#283a78'], [1, '#3c548e']]);
    s.fillRect(0, 0, W, HY + 2);
    s.save(); s.globalCompositeOperation = 'screen';
    eblob(s, A1.LX, HY, 560, 170, 0, '#ff9a5c', 0.2);
    eblob(s, A1.LX, HY, 300, 90, 0, '#ffd690', 0.28);
    eblob(s, 130, HY + 10, 380, 100, 0, '#36c8c0', 0.16);
    s.restore();
    // the teal sky-river, sweeping down toward the great light
    const river = [[-90, 34, 60], [60, 56, 84], [220, 92, 96], [380, 140, 86], [520, 192, 64], [630, 240, 40]];
    cloud(s, R, river, { n: 780, cols: ['#2ab4c6', '#3a84d8', '#5a6ae6', '#78e2d8'], a: [0.018, 0.07], r: [16, 130] });
    cloud(s, R, river, { n: 260, cols: ['#b4fff2', '#80d8ff', '#e0fff8'], a: [0.025, 0.085], r: [4, 26], sq: 0.3 });
    dust(s, R, [[-70, 52, 22], [90, 76, 28], [250, 112, 24], [410, 158, 18], [550, 204, 10]], { n: 200, col: '#050824', a: [0.05, 0.17], r: [8, 38] });
    wisps(s, R, river, 110, ['#a4f6ec', '#8cb6ff', '#d8fff8'], 0.09, 1.3, 80);
    // rose-violet veil, upper right
    const veil = [[640, 66, 60], [780, 56, 90], [920, 96, 90], [1010, 150, 60]];
    cloud(s, R, veil, { n: 360, cols: ['#7a56d8', '#b866c8', '#5c5ee0', '#e088c0'], a: [0.014, 0.055], r: [20, 110] });
    cloud(s, R, veil, { n: 90, cols: ['#ffc8e8', '#e0b0ff'], a: [0.02, 0.06], r: [4, 20] });
    dust(s, R, [[660, 80, 20], [800, 74, 30], [940, 116, 30]], { n: 80, col: '#060824', a: [0.05, 0.14], r: [10, 34] });
    // stars
    starfield(s, R, 950, 0, 40, W, HY - 4);
    starfield(s, R, 160, 0, 40, 640, 250, { mask: (x, y) => Math.abs(y - (40 + x * 0.33)) < 50, pow: 2.4 });
    constellation(s, [[392, 66, 5], [426, 54, 4], [462, 70, 6], [450, 100, 4], [490, 112, 4.5], [520, 96, 3.5]],
      [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5]], '#ffe6a8', 0.75);
    constellation(s, [[690, 58, 4], [720, 82, 5], [748, 62, 4], [770, 92, 3.5]], [[0, 1], [1, 2], [1, 3]], '#bffff4', 0.7);
    // the great light, setting into the star-sea
    ferryGreatLight(s, R);
    ferryFar(s, R);
    ferryShards(s, R);
    cutBelow(s, HY);
    c.drawImage(S.k, 0, 0);

    // ---------------------------------------------------------------- the star-sea band (deep, mirror-like)
    c.fillStyle = lin(c, 0, HY, 0, SH, [[0, '#121844'], [1, '#1c2458']]);
    c.fillRect(0, HY, W, SH - HY);
    reflect(c, S.k, HY, HY, SH + 2, { a0: 0.85, a1: 0.55, blur: 1.2, wave: { a: 2.2, f: 0.9, h: 2 } });
    // ---------------------------------------------------------------- the shoal (walkable mirror-glass)
    c.fillStyle = lin(c, 0, SH, 0, H, [[0, '#3a4a88'], [0.45, '#35447e'], [1, '#2a3468']]);
    c.fillRect(0, SH, W, H - SH);
    reflect(c, S.k, HY, SH, H, { a0: 0.5, a1: 0.16, blur: 5, mode: 'screen', wave: { a: 3, f: 0.21, h: 3 } });
    // ferry posts across the sea, leading to the great light
    for (let i = 7; i >= 0; i--) {
      const k = i / 7, y = HY + 2 + (SH - 4 - HY) * Math.pow(1 - k, 1.7), p = (y - HY) / (SH - HY);
      const x = A1.LX + (760 - A1.LX) * p + 6 * Math.sin(i * 1.7), h = 6 + 66 * p;
      c.fillStyle = rgba('#ffe0a0', 0.18 * p + 0.05); c.fillRect(x - 0.6, y, 1.2 + p, (SH - y) * 0.7);
      c.fillStyle = '#141a46'; c.fillRect(x - 1.5 * p - 0.6, y - h, 3 * p + 1.2, h);
      c.fillStyle = '#ffd890'; c.fillRect(x - 2.4 * p - 0.6, y - h, 4.8 * p + 1.2, 1.6 * p + 0.6);
      c.strokeStyle = rgba('#ffe6a8', 0.6); c.lineWidth = 0.6 + p * 0.6;
      c.beginPath(); c.moveTo(x, y - h * 0.9); c.lineTo(x - 9 * p, y - h * 0.9); c.lineTo(x - 9 * p, y - h * 0.8); c.stroke();
      lantern(c, x - 9 * p, y - h * 0.8 + 6 * p, 0.25 + 0.5 * p, '#ffd07a', '#fff4d0');
      // stepping pads of light between posts
      eblob(c, x - 18 * p, y + 2, 22 * p + 4, 4 * p + 1, 0, '#ffe0a0', 0.22);
    }
    // the gold road of the great light on the water
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 260; i++) {
      const y = HY + Math.pow(R(), 1.6) * (H - HY), p = (y - HY) / (H - HY), wd = 10 + p * 170;
      const x = A1.LX + gs(R) * wd + p * 40, a = (y < SH ? 0.22 : 0.07) * (1 - p * 0.7);
      c.fillStyle = rgba(R() < 0.25 ? '#fff4d8' : '#ffc878', a);
      c.fillRect(x, y, range(R, 4, 18) * (0.4 + p), 1 + p * 1.2);
    }
    c.restore();
    // boat reflection then boat
    const B = layer();
    ferryBoat(B.x);
    reflect(c, B.k, A1.WL, A1.WL, SH + 30, { a0: 0.55, a1: 0, blur: 1.5, wave: { a: 2, f: 0.8, h: 2 } });
    c.drawImage(B.k, 0, 0);
    // little lantern-boats drifting out toward the great light
    for (const [x, y, sc] of [[470, 286, 0.5], [520, 279, 0.36], [560, 290, 0.55], [700, 300, 0.7], [436, 297, 0.66], [668, 282, 0.4]]) {
      c.fillStyle = rgba('#ffe0a0', 0.25); c.fillRect(x - 0.8, y + 2, 1.6, 14 * sc);
      c.fillStyle = '#dcd6ff';
      c.beginPath(); c.moveTo(x - 9 * sc, y - 2 * sc); c.quadraticCurveTo(x, y + 4 * sc, x + 9 * sc, y - 3 * sc); c.lineTo(x + 5 * sc, y + 2 * sc); c.lineTo(x - 5 * sc, y + 2 * sc); c.fill();
      blob(c, x, y - 6 * sc, 12 * sc + 3, '#ffd07a', 0.55);
      c.fillStyle = '#fff4d0'; circ(c, x, y - 6 * sc, 1.8 * sc + 0.4); c.fill();
    }
    // dark glass ripples across the sea band
    for (let i = 0; i < 90; i++) {
      const y = range(R, HY + 2, SH), p = (y - HY) / (SH - HY);
      c.fillStyle = rgba(R() < 0.5 ? '#0a0e30' : '#8ab8ff', R() < 0.5 ? 0.25 : 0.08);
      c.fillRect(range(R, -20, W), y, range(R, 20, 120) * (0.4 + p), 0.8 + p * 0.6);
    }
    // ---------------------------------------------------------------- tide line of starlight foam
    const tide = (x) => SH + Math.sin(x * 0.031) * 2.2 + Math.sin(x * 0.0113 + 1) * 3;
    c.save();
    c.globalCompositeOperation = 'screen';
    for (const [lw, a, dy] of [[9, 0.07, 0], [4, 0.14, 0], [1.4, 0.55, 0], [1, 0.22, 7], [0.8, 0.12, 15]]) {
      c.strokeStyle = rgba('#bffff4', a); c.lineWidth = lw;
      c.beginPath();
      for (let x = -10; x <= W + 10; x += 8) { const y = tide(x) + dy + (dy ? Math.sin(x * 0.05 + dy) * 1.5 : 0); x < 0 ? c.moveTo(x, y) : c.lineTo(x, y); }
      c.stroke();
    }
    for (let i = 0; i < 160; i++) { const x = R() * W; blob(c, x, tide(x) + gs(R) * 3, range(R, 2, 6), pick(R, ['#bffff4', '#ffffff', '#ffe6b0']), range(R, 0.2, 0.6)); }
    c.restore();
    // ---------------------------------------------------------------- shoal texture
    // pale shallow pools catching the sky
    for (let i = 0; i < 26; i++) {
      const y = range(R, SH + 20, H - 20), p = (y - SH) / (H - SH);
      eblob(c, R() * W, y, range(R, 50, 140) * (0.6 + p), range(R, 6, 16) * (0.6 + p), 0, pick(R, ['#7a8ad0', '#6ab8c8', '#8a7ad0']), 0.08);
    }
    // ripple marks in the glass sand (perspective spacing)
    for (let j = 0; j < 30; j++) {
      const k = j / 29, y = SH + 12 + Math.pow(k, 1.5) * (H - SH - 6), gap = 26 + k * 70, amp = 1 + k * 3.5;
      for (let x = -R() * gap; x < W; x += gap * range(R, 0.7, 1.4)) {
        const L = gap * range(R, 0.5, 1.1), yy = y + gs(R) * (3 + k * 9);
        c.strokeStyle = rgba('#c0d2ff', 0.05 + 0.05 * R()); c.lineWidth = 0.7 + k * 0.9;
        c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + L / 2, yy - amp, x + L, yy); c.stroke();
        c.strokeStyle = rgba('#141a48', 0.08); c.lineWidth = 0.7 + k;
        c.beginPath(); c.moveTo(x + 2, yy + 1.5 + k); c.quadraticCurveTo(x + L / 2, yy - amp + 1.5 + k, x + L - 2, yy + 1.5 + k); c.stroke();
      }
    }
    // star sand
    for (let i = 0; i < 2600; i++) {
      const y = SH + Math.pow(R(), 0.85) * (H - SH), p = (y - SH) / (H - SH);
      c.fillStyle = rgba(pick(R, ['#bffff4', '#ffe6b0', '#ffffff', '#a8b8ff']), range(R, 0.08, 0.42));
      const sz = 0.5 + p * 1.3 * R();
      c.fillRect(R() * W, y, sz, sz);
    }
    // stepping-stone path from portal to portal
    const path = (x) => 452 + Math.sin((x - 70) / 820 * Math.PI) * 26 + Math.sin(x * 0.012) * 6;
    for (let x = 118; x < 860; x += range(R, 40, 52)) {
      const y = path(x), rx = range(R, 15, 20), ry = rx * 0.36, rot = gs(R) * 0.15;
      eblob(c, x, y + 3, rx + 6, ry + 3, rot, '#0e1440', 0.3);
      ell(c, x, y, rx, ry, rot);
      c.fillStyle = lin(c, 0, y - ry, 0, y + ry, [[0, 'rgba(150,170,236,0.42)'], [1, 'rgba(70,86,160,0.36)']]); c.fill();
      c.strokeStyle = 'rgba(214,236,255,0.3)'; c.lineWidth = 1;
      c.beginPath(); c.ellipse(x, y, rx, ry, rot, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      if (R() < 0.4) glint(c, x + gs(R) * rx * 0.5, y - ry * 0.3, 4, '#bffff4', 0.5);
    }
    // star lilies resting on the glass (kept clear of NPC / ore / portal spots)
    const lilies = [[150, 360, 0.8], [392, 352, 0.7], [640, 344, 0.65], [842, 368, 0.75], [262, 566, 1.1], [686, 560, 1.05], [410, 506, 0.9], [820, 520, 0.9], [130, 498, 0.85], [560, 432, 0.7]];
    for (const l of lilies) starLily(c, l[0], l[1], l[2], pick(R, ['#7fe8e0', '#ffd890', '#b8a4ff']), '#fff8e0');
    // glass pebbles
    for (let i = 0; i < 70; i++) {
      const y = range(R, SH + 14, H - 6), p = (y - SH) / (H - SH), x = R() * W, r = (1.5 + R() * 3) * (0.6 + p);
      ell(c, x, y, r * 1.4, r * 0.6); c.fillStyle = rgba('#141a48', 0.35); c.fill();
      ell(c, x - r * 0.3, y - r * 0.2, r * 0.6, r * 0.2); c.fillStyle = rgba('#d8f0ff', 0.35); c.fill();
    }
    // ---------------------------------------------------------------- foreground framing
    // crystal reeds, bottom-left
    for (let i = 0; i < 22; i++) {
      const bx = range(R, -10, 112), top = range(R, 506, 560), lean = range(R, -14, 20), wd = range(R, 2, 4.5);
      c.fillStyle = lin(c, 0, top, 0, H, [[0, '#7ae4e0'], [0.3, '#2c4a84'], [1, '#0c1238']]);
      c.beginPath(); c.moveTo(bx - wd, H + 2); c.quadraticCurveTo(bx + lean * 0.2, (top + H) / 2, bx + lean, top); c.quadraticCurveTo(bx + lean * 0.3 + wd, (top + H) / 2, bx + wd, H + 2); c.fill();
      blob(c, bx + lean, top, 7, '#9ff4ea', 0.5);
    }
    // dark glass boulder + a fallen ferry lantern, bottom-right
    c.fillStyle = lin(c, 860, 520, 960, 600, [[0, '#2a3672'], [1, '#0a0e2c']]);
    c.beginPath(); c.moveTo(842, H + 2); c.lineTo(856, 566); c.lineTo(888, 538); c.lineTo(930, 530); c.lineTo(964, 546); c.lineTo(964, H + 2); c.fill();
    c.strokeStyle = 'rgba(190,230,255,0.45)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(856, 566); c.lineTo(888, 538); c.lineTo(930, 530); c.stroke();
    shard(c, R, 868, 548, 34, -0.5, '#bff4ff', '#2a3a7c', 0.7);
    shard(c, R, 948, 520, 44, 0.25, '#c8e8ff', '#26326e', 0.7);
    c.save(); c.translate(904, 560); c.rotate(-1.3);
    lantern(c, 0, 0, 1.7, '#ffc070', '#ffe8b8');
    c.restore();
    c.strokeStyle = rgba('#e8dcc0', 0.5); c.lineWidth = 1.1;
    c.beginPath(); c.moveTo(886, 556); c.quadraticCurveTo(870, 574, 850, 568); c.stroke();
    // soft framing shadow in the bottom corners and the top
    vignette(c, 480, 330, 300, 720, '#03041a', 0.55);
    c.fillStyle = lin(c, 0, 40, 0, 90, [[0, 'rgba(3,4,22,0.35)'], [1, 'rgba(3,4,22,0)']]); c.fillRect(0, 40, W, 50);
  }

  function liveFerry(c, t, rnd) {
    const L = lazy('ferry', () => {
      const R = rnd(70777);
      return {
        tw: makeTwinkles(R, 44, 0, 44, W, A1.HY - 10, 8),
        motes: Array.from({ length: 12 }, () => ({ x: range(R, 0, W), v: range(R, 6, 14), p: R() * 100, a: range(R, 0.4, 0.9) })),
        drift: Array.from({ length: 4 }, () => ({ x: range(R, 340, 940), y: range(R, 70, 240), h: range(R, 6, 11), p: R() * TAU, seed: Math.floor(R() * 1e6) })),
        posts: Array.from({ length: 8 }, (_, i) => {
          const k = i / 7, y = A1.HY + 2 + (A1.SH - 4 - A1.HY) * Math.pow(1 - k, 1.7), p = (y - A1.HY) / (A1.SH - A1.HY);
          const x = A1.LX + (760 - A1.LX) * p + 6 * Math.sin(i * 1.7), h = 6 + 66 * p;
          return { x: x - 9 * p, y: y - h * 0.8 + 6 * p, s: 0.25 + 0.5 * p };
        }),
      };
    });
    c.globalCompositeOperation = 'lighter';
    // aurora ribbons drifting high over the star-sea
    for (let k = 0; k < 2; k++) {
      const y0 = 92 + k * 46, ph = t * (0.11 + k * 0.04) + k * 2;
      c.beginPath(); c.moveTo(-40, y0 + Math.sin(ph) * 14);
      c.bezierCurveTo(260, y0 - 50 + Math.sin(ph * 1.3) * 26, 560, y0 + 40 + Math.cos(ph) * 24, 1000, y0 - 20 + Math.sin(ph * 0.8 + 1) * 18);
      c.strokeStyle = rgba(k ? '#9ff4ea' : '#b8a8ff', 0.035 + 0.02 * Math.sin(t * 0.5 + k)); c.lineWidth = 22; c.stroke();
      c.strokeStyle = rgba('#e8fffb', 0.05 + 0.03 * Math.sin(t * 0.7 + k)); c.lineWidth = 2; c.stroke();
    }
    // great light breathing
    const br = 0.5 + 0.5 * Math.sin(t * 0.7);
    blob(c, A1.LX, A1.HY + 4, 120 + br * 20, '#ffd890', 0.07 + br * 0.06);
    // shimmer on the gold road
    for (let i = 0; i < 14; i++) {
      const y = A1.HY + 4 + i * 6 + (i > 6 ? (i - 6) * 14 : 0), p = (y - A1.HY) / (H - A1.HY);
      const x = A1.LX + p * 40 + Math.sin(t * 1.3 + i * 2.1) * (8 + p * 120);
      c.fillStyle = rgba('#fff0c8', (0.25 + 0.2 * Math.sin(t * 3 + i)) * (1 - p));
      c.fillRect(x, y, 8 + p * 24, 1.2 + p);
    }
    // lanterns flicker
    const fl = (x, y, r, col, ph) => blob(c, x, y, r * (0.9 + 0.12 * Math.sin(t * 5.3 + ph) + 0.06 * Math.sin(t * 13 + ph)), col, 0.22);
    fl(A1.BOATX + 86, 180, 34, '#ffd07a', 0);
    fl(126, 254, 14, '#ffd48a', 1); fl(408, 242, 14, '#9ff4ea', 2); fl(57, 270, 14, '#ffd48a', 3);
    for (let i = 0; i < L.posts.length; i++) { const q = L.posts[i]; fl(q.x, q.y, 16 * q.s + 4, '#ffd07a', i * 1.3); }
    c.globalCompositeOperation = 'source-over';
    twinkle(c, L.tw, t);
    // drifting shards
    for (const d of L.drift) {
      const x = d.x + Math.sin(t * 0.21 + d.p) * 10, y = d.y + Math.sin(t * 0.37 + d.p) * 6;
      shard(c, rnd(d.seed), x, y, d.h, t * 0.25 + d.p, '#c8f4ff', '#3a4a92', 0.6);
    }
    // star-motes rising off the tide line
    c.globalCompositeOperation = 'lighter';
    for (const m of L.motes) {
      const k = ((t * m.v + m.p * 13) % 160) / 160, y = A1.SH + 40 - k * 160, x = m.x + Math.sin(t * 0.6 + m.p) * 14;
      const a = m.a * Math.sin(k * Math.PI);
      blob(c, x, y, 7, '#bffff4', a * 0.5);
      c.fillStyle = rgba('#ffffff', a); c.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
    }
    // foam glimmer
    for (let i = 0; i < 8; i++) {
      const x = ((i * 137 + t * 22) % (W + 80)) - 40, y = A1.SH + Math.sin(x * 0.031) * 2.2 + Math.sin(x * 0.0113 + 1) * 3;
      c.fillStyle = rgba('#e8fffb', 0.25 + 0.2 * Math.sin(t * 2 + i));
      c.fillRect(x, y - 0.6, 26, 1.3);
    }
    c.globalCompositeOperation = 'source-over';
  }

  // =====================================================================
  // nebula_1 · 星云回廊 — a twisting corridor of floating arches into the vortex
  // =====================================================================
  const A2 = { VX: 480, VY: 232, EDGE: 318 };

  // centre line of one pointed arch in local units (origin = the corridor's vanishing point)
  function archLine() {
    const a = 340, sp = 60, h = 400, LB = 170;
    const xc = (h * h - a * a) / (2 * a), r = a + xc, al = Math.asin(h / r);
    const pts = [];
    for (let i = 0; i <= 10; i++) pts.push([-a, LB + (-sp - LB) * (i / 10)]);
    for (let i = 1; i <= 28; i++) { const f = al * i / 28; pts.push([xc - r * Math.cos(f), -sp - r * Math.sin(f)]); }
    for (let i = 27; i >= 0; i--) { const f = al * i / 28; pts.push([-(xc - r * Math.cos(f)), -sp - r * Math.sin(f)]); }
    for (let i = 1; i <= 10; i++) pts.push([a, -sp + (LB + sp) * (i / 10)]);
    return pts;
  }
  const ARCH = archLine();

  function drawArch(c, R, A) {
    // A: {s, th, cutY (screen y where the legs dissolve), stone, rim, gap:[u0,u1] | null, i}
    const d = 0.058, cos = Math.cos(A.th), sin = Math.sin(A.th);
    const tf = (p, k, sm) => { const ss = A.s * (sm || 1), x = p[0] * k, y = p[1] * k; return [A2.VX + (x * cos - y * sin) * ss, A2.VY + (x * sin + y * cos) * ss]; };
    const n = ARCH.length;
    const seg = (i0, i1, dx, dy, rot) => {
      const outer = [], inner = [], deep = [];
      for (let i = i0; i <= i1; i++) { outer.push(tf(ARCH[i], 1 + d)); inner.push(tf(ARCH[i], 1 - d)); deep.push(tf(ARCH[i], 1 - d, 0.92)); }
      let pts = outer.concat(inner.slice().reverse()), sof = inner.concat(deep.reverse());
      if (dx || dy || rot) {
        let cx = 0, cy = 0; for (const p of pts) { cx += p[0]; cy += p[1]; } cx /= pts.length; cy /= pts.length;
        const cr = Math.cos(rot || 0), sr = Math.sin(rot || 0);
        const mv = (p) => [cx + (p[0] - cx) * cr - (p[1] - cy) * sr + dx, cy + (p[0] - cx) * sr + (p[1] - cy) * cr + dy];
        pts = pts.map(mv); sof = sof.map(mv);
      }
      return { pts, sof };
    };
    const T = layer(), t = T.x;
    const paintSeg = (sg) => {
      const pts = sg.pts, sof = sg.sof;
      // the soffit: the arch's inner thickness, lit by the vortex
      poly(t, sof);
      t.fillStyle = A.soffit; t.fill();
      const ms = sof.length / 2;
      t.save(); poly(t, sof); t.clip();
      // shade toward the far edge so it reads as depth, then coffer panels
      t.strokeStyle = rgba('#0c0828', 0.45); t.lineWidth = Math.max(2, 24 * A.s);
      t.beginPath(); for (let i = ms; i < sof.length; i++) { i === ms ? t.moveTo(sof[i][0], sof[i][1]) : t.lineTo(sof[i][0], sof[i][1]); } t.stroke();
      t.strokeStyle = rgba('#0c0828', 0.32); t.lineWidth = Math.max(0.5, 1.3 * A.s);
      for (let i = 2; i < ms - 1; i += 3) { const a = sof[i], b = sof[sof.length - 1 - i]; t.beginPath(); t.moveTo(a[0], a[1]); t.lineTo(b[0], b[1]); t.stroke(); }
      t.restore();
      t.strokeStyle = rgba('#e8fffb', 0.25); t.lineWidth = Math.max(0.5, 1 * A.s);
      t.beginPath(); for (let i = sof.length / 2; i < sof.length; i++) { i === sof.length / 2 ? t.moveTo(sof[i][0], sof[i][1]) : t.lineTo(sof[i][0], sof[i][1]); } t.stroke();
      poly(t, pts);
      t.fillStyle = A.stone; t.fill();
      // inner rim, lit by the vortex
      const m = pts.length / 2;
      t.strokeStyle = A.rim; t.lineWidth = Math.max(0.8, 2.6 * A.s);
      t.beginPath(); for (let i = m; i < pts.length; i++) { i === m ? t.moveTo(pts[i][0], pts[i][1]) : t.lineTo(pts[i][0], pts[i][1]); } t.stroke();
      t.strokeStyle = rgba('#ffffff', 0.12); t.lineWidth = Math.max(0.6, 1.2 * A.s);
      t.beginPath(); for (let i = 0; i < m; i++) { i === 0 ? t.moveTo(pts[i][0], pts[i][1]) : t.lineTo(pts[i][0], pts[i][1]); } t.stroke();
      // voussoir joints + gold glyph studs
      for (let i = 2; i < m - 1; i += 3) {
        const o = pts[i], q = pts[pts.length - 1 - i];
        t.strokeStyle = rgba('#000000', 0.35); t.lineWidth = Math.max(0.5, 1.4 * A.s);
        t.beginPath(); t.moveTo(o[0], o[1]); t.lineTo(q[0], q[1]); t.stroke();
        if (A.s > 0.2 && i % 2 === 0) {
          const gx = (o[0] + q[0]) / 2, gy = (o[1] + q[1]) / 2;
          t.fillStyle = rgba(i % 4 === 0 ? '#ffd890' : '#9ff4ea', 0.7); circ(t, gx, gy, Math.max(0.6, 2 * A.s)); t.fill();
        }
      }
    };
    if (A.gap) {
      const g0 = Math.floor(A.gap[0] * (n - 1)), g1 = Math.floor(A.gap[1] * (n - 1));
      paintSeg(seg(0, g0, 0, 0, 0));
      paintSeg(seg(g1, n - 1, 0, 0, 0));
      paintSeg(seg(g0 + 2, g1 - 2, A.gapOff[0] * A.s, A.gapOff[1] * A.s, A.gapOff[2]));
    } else paintSeg(seg(0, n - 1, 0, 0, 0));
    // lanterns hung on chains from the nearer arches
    if (A.lanterns) {
      for (const u of [0.3, 0.7]) {
        const p = tf(ARCH[Math.floor(u * (n - 1))], 1 - d, 0.92), len = 26 * A.s;
        if (p[1] < 46) continue;
        t.strokeStyle = rgba('#d8c8ff', 0.5); t.lineWidth = 1;
        t.beginPath(); t.moveTo(p[0], p[1]); t.lineTo(p[0], p[1] + len); t.stroke();
        lantern(t, p[0], p[1] + len + 8 * A.s, 0.7 * A.s + 0.2, '#9ff4ea', '#effffc');
      }
    }
    // keystone crystal at the apex
    const apex = tf([0, -460], 1);
    if (apex[1] > 30) {
      t.save(); t.globalCompositeOperation = 'lighter';
      blob(t, apex[0], apex[1], 40 * A.s + 6, '#ffd890', 0.5);
      t.restore();
      shard(t, R, apex[0], apex[1], 46 * A.s + 3, A.th, '#fff2c8', '#b07a3a', 0.8);
    }
    // legs dissolve into star-dust where they would reach the terrace
    if (A.cutY) {
      t.save(); t.globalCompositeOperation = 'destination-out';
      t.fillStyle = lin(t, 0, A.cutY - 70 * A.s - 10, 0, A.cutY, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]);
      t.fillRect(0, A.cutY - 70 * A.s - 10, W, H);
      t.restore();
      // falling rubble + dust under the dissolving legs
      for (const sx of [-1, 1]) {
        const foot = tf([sx * 340, 0], 1);
        const x0 = foot[0];
        for (let k = 0; k < 14; k++) {
          const y = A.cutY - range(R, 0, 60 * A.s + 10), x = x0 + gs(R) * 30 * A.s;
          t.fillStyle = rgba(k % 3 ? '#bfa8ff' : '#9ff4ea', range(R, 0.2, 0.7)); t.fillRect(x, y, 1.4, 1.4);
        }
        for (let k = 0; k < 3; k++) {
          const y = A.cutY + range(R, -20, 6) * A.s, x = x0 + gs(R) * 24 * A.s;
          shard(t, R, x, y, range(R, 8, 18) * A.s + 2, R() * TAU, mix(A.stone, '#ffffff', 0.35), A.stone, 0.4);
        }
      }
    }
    c.drawImage(T.k, 0, 0);
  }

  function helixStair(c, R, cx, cy, rx, ry, rise, n, col, top) {
    // a stair that winds around a pillar of light and leads nowhere
    const steps = [];
    for (let i = 0; i < n; i++) {
      const a = i * 0.42, x = cx + Math.cos(a) * rx, y = cy - i * rise + Math.sin(a) * ry;
      steps.push({ x, y, back: Math.sin(a) < 0, a });
    }
    const draw = (st) => {
      const w = 13 + Math.cos(st.a) * 2;
      c.fillStyle = st.back ? mix(col, '#000000', 0.3) : col;
      c.fillRect(st.x - w / 2, st.y, w, 5);
      c.fillStyle = rgba(top, st.back ? 0.35 : 0.8); c.fillRect(st.x - w / 2, st.y, w, 1.3);
    };
    for (const st of steps) if (st.back) draw(st);
    c.save(); c.globalCompositeOperation = 'screen';
    c.fillStyle = lin(c, cx - 8, 0, cx + 8, 0, [[0, 'rgba(160,250,240,0)'], [0.5, 'rgba(160,250,240,0.45)'], [1, 'rgba(160,250,240,0)']]);
    c.fillRect(cx - 8, cy - n * rise - 30, 16, n * rise + 50);
    blob(c, cx, cy - n * rise * 0.5, 60, '#7fe8e0', 0.18);
    c.restore();
    for (const st of steps) if (!st.back) draw(st);
  }

  function invertedIsle(c, R, x, y, w) {
    // an island hanging upside down: roots and rock point up, its meadow of crystals faces the abyss below
    c.save(); c.translate(x, y); c.scale(1, -1);
    floatRock(c, R, 0, 0, w, w * 1.1, '#5a4aa0', '#2a1e5a', 'rgba(190,170,255,0.5)');
    c.restore();
    for (let i = 0; i < 9; i++) {
      const cx = x + gs(R) * w * 0.8;
      shard(c, R, cx, y + range(R, 6, 14), range(R, 10, 22), Math.PI + gs(R) * 0.4, '#d8c8ff', '#4a3a96', 0.6);
    }
    // the little observatory, hanging under it
    c.fillStyle = '#2a2060'; c.fillRect(x - 9, y + 2, 18, 18);
    c.beginPath(); c.arc(x, y + 20, 11, 0, Math.PI); c.fill();
    c.strokeStyle = rgba('#ffd890', 0.8); c.lineWidth = 1.2; c.beginPath(); c.arc(x, y + 20, 11, 0, Math.PI); c.stroke();
    blob(c, x, y + 12, 14, '#ffd890', 0.5);
    c.fillStyle = '#ffe8b0'; c.fillRect(x - 2, y + 8, 4, 6);
    // star-dust falling upward from its rim
    c.save(); c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 160; i++) {
      const sx = x + w * 0.85 + gs(R) * 6, k = Math.pow(R(), 0.8), sy = y - k * 150;
      c.fillStyle = rgba(pick(R, ['#bfa8ff', '#9ff4ea', '#ffffff']), (1 - k) * 0.6);
      c.fillRect(sx + Math.sin(k * 6) * 4 * k, sy, 1.3, 1.3 + (1 - k) * 2);
    }
    c.fillStyle = lin(c, 0, y - 150, 0, y, [[0, 'rgba(180,160,255,0)'], [1, 'rgba(180,160,255,0.25)']]);
    c.fillRect(x + w * 0.85 - 3, y - 150, 6, 150);
    c.restore();
  }

  function paintCorridor(c, rnd) {
    const R = rnd(70702), VX = A2.VX, VY = A2.VY, E = A2.EDGE;
    const S = layer(), s = S.x;
    // ---------------------------------------------------------------- the void
    s.fillStyle = lin(s, 0, 0, 0, E + 10, [[0, '#07041a'], [0.45, '#140a36'], [0.8, '#22104c'], [1, '#2c1658']]);
    s.fillRect(0, 0, W, E + 10);
    s.save(); s.globalCompositeOperation = 'screen';
    eblob(s, VX, VY, 520, 300, 0, '#5a2aa0', 0.32);
    eblob(s, VX, VY, 300, 170, 0, '#8a4ad0', 0.3);
    s.restore();
    // the vortex: three flattened spiral arms around the vanishing point
    for (let arm = 0; arm < 3; arm++) {
      const pts = [];
      for (let k = 0; k <= 24; k++) {
        const f = k / 24, ang = arm * TAU / 3 + f * 3.6, r = 18 + f * 470;
        pts.push([VX + Math.cos(ang) * r, VY + Math.sin(ang) * r * 0.42, 12 + f * 70]);
      }
      const inner = pts.slice(0, 9), outer = pts.slice(6);
      cloud(s, R, inner, { n: 200, cols: ['#9ff4ea', '#c8b8ff', '#e8fffb'], a: [0.03, 0.1], r: [6, 50] });
      cloud(s, R, outer, { n: 380, cols: ['#7a4ae0', '#c04ab8', '#4a5ae0', '#e070c0', '#5ad0e0'], a: [0.018, 0.065], r: [14, 120] });
      wisps(s, R, pts, 70, ['#e0c8ff', '#9ff4ea', '#ffc8e8'], 0.1, 1.2, 70);
      const lane = [];
      for (let k = 0; k <= 20; k++) {
        const f = k / 20, ang = arm * TAU / 3 + f * 3.6 + 0.35, r = 40 + f * 440;
        lane.push([VX + Math.cos(ang) * r, VY + Math.sin(ang) * r * 0.42, 6 + f * 26]);
      }
      dust(s, R, lane, { n: 130, col: '#08041c', a: [0.05, 0.16], r: [8, 34] });
    }
    // rose bloom upper-left, teal veil upper-right
    cloud(s, R, [[-40, 60, 60], [120, 90, 70], [240, 70, 50]], { n: 260, cols: ['#c050b0', '#8a40c8', '#f080c0'], a: [0.015, 0.05], r: [20, 100] });
    cloud(s, R, [[700, 60, 50], [860, 80, 70], [990, 120, 60]], { n: 240, cols: ['#3ab0c8', '#4a70e0', '#70e0d0'], a: [0.015, 0.05], r: [20, 100] });
    starfield(s, R, 900, 0, 40, W, E);
    starfield(s, R, 220, VX - 300, VY - 120, VX + 300, VY + 120, { mask: (x, y) => ((x - VX) ** 2) / 90000 + ((y - VY) ** 2) / 14400 < 1, pow: 2.2 });
    // the great light — far, small and dim at the heart of the vortex
    s.save(); s.globalCompositeOperation = 'screen';
    blob(s, VX, VY, 140, '#c8b0ff', 0.35);
    blob(s, VX, VY, 60, '#e8fffb', 0.55);
    s.restore();
    s.fillStyle = rad(s, VX - 3, VY - 3, 0, VX, VY, 13, [[0, '#ffffff'], [0.6, '#e4fff8'], [1, 'rgba(180,240,240,0)']]);
    circ(s, VX, VY, 13); s.fill();
    s.strokeStyle = rgba('#e8fffb', 0.35); s.lineWidth = 1;
    for (let k = 0; k < 3; k++) { s.beginPath(); s.ellipse(VX, VY, 22 + k * 10, 8 + k * 4, -0.1, 0.3 + k, 2.4 + k); s.stroke(); }
    // distant ruins on floating rocks, hazed into the nebula
    const haze = '#3a2470';
    const ruin = (x, y, w, k) => {
      const col = mix('#1a0e3a', haze, k);
      floatRock(s, R, x, y, w, w * 0.9, mix(col, '#ffffff', 0.08), col, rgba('#c8b0ff', 0.3));
      for (let i = 0; i < 4; i++) {
        const px = x - w * 0.7 + i * w * 0.46, ph = range(R, 0.6, 1.6) * w * (i === 1 ? 0.5 : 1);
        s.fillStyle = col; s.fillRect(px - 2, y - ph, 4, ph);
        if (i < 3 && R() < 0.6) s.fillRect(px - 2, y - ph, w * 0.46 + 4, 3);
      }
    };
    ruin(76, 262, 30, 0.55); ruin(250, 292, 18, 0.7); ruin(712, 288, 20, 0.7); ruin(900, 250, 34, 0.5);
    // a bridge of light running from the terrace into the vortex
    s.save(); s.globalCompositeOperation = 'screen';
    s.fillStyle = lin(s, 0, VY, 0, E, [[0, 'rgba(200,255,250,0.5)'], [1, 'rgba(160,240,236,0.16)']]);
    s.beginPath(); s.moveTo(VX - 2, VY + 4); s.lineTo(VX + 2, VY + 4); s.lineTo(VX + 34, E); s.lineTo(VX - 34, E); s.fill();
    for (let k = 1; k < 16; k++) {
      const z = Math.pow(0.8, k), y = VY + 4 + (E - VY - 4) * z, w = 34 * z;
      s.fillStyle = rgba('#e8fffb', 0.5 * z + 0.15); s.fillRect(VX - w, y, w * 2, Math.max(0.6, 1.6 * z));
    }
    s.strokeStyle = 'rgba(255,224,170,0.55)'; s.lineWidth = 1;
    s.beginPath(); s.moveTo(VX - 2, VY + 4); s.lineTo(VX - 34, E); s.moveTo(VX + 2, VY + 4); s.lineTo(VX + 34, E); s.stroke();
    s.restore();
    // a few loose stones drifting beside it
    for (const [x, y, rx] of [[396, 300, 16], [574, 292, 12], [430, 268, 8], [538, 262, 6], [352, 276, 7], [612, 304, 10]]) {
      blob(s, x, y + rx * 0.5, rx * 1.6, '#7fe8e0', 0.14);
      s.fillStyle = '#160c38';
      s.beginPath(); s.moveTo(x - rx, y); s.lineTo(x - rx * 0.3, y + rx * 0.6); s.lineTo(x + rx, y); s.fill();
      ell(s, x, y, rx, rx * 0.26); s.fillStyle = '#4a3a8a'; s.fill();
      s.strokeStyle = rgba('#9ff4ea', 0.5); s.lineWidth = 0.9; s.beginPath(); s.ellipse(x, y, rx, rx * 0.26, 0, 0.1, Math.PI - 0.1); s.stroke();
    }
    // the arches, far to near
    const ARCHES = [];
    for (let i = 0; i < 10; i++) {
      const sc = 0.07 * Math.pow(1.41, i);
      if (sc > 1.3) break;
      const hz = Math.pow(1 - i / 9, 1.2);
      const footY = VY + 170 * sc;
      ARCHES.push({
        s: sc, th: (9 - i) * 0.055 * (i % 2 ? 1 : 1), i,
        cutY: Math.min(E - 18, footY),
        stone: mix('#120e36', '#8a72d8', hz * 0.72),
        soffit: mix(mix('#1e2060', '#8a72d8', hz * 0.7), '#6fe0e0', 0.34),
        lanterns: i >= 6,
        rim: mix('#9ff4ea', '#ffe6b0', i / 9),
        gap: i === 5 ? [0.56, 0.68] : i === 7 ? [0.3, 0.4] : null,
        gapOff: i === 5 ? [26, -30, 0.18] : [-20, -26, -0.2],
      });
    }
    for (const A of ARCHES) drawArch(s, R, A);
    // in front of the arches: the inverted isle (right) and the helix stair to nowhere (left)
    invertedIsle(s, R, 812, 160, 46);
    helixStair(s, R, 214, 286, 28, 8, 9.6, 20, '#3a2c7c', '#ffd890');
    blob(s, 214, 92, 10, '#ffd890', 0.6); glint(s, 214, 92, 10, '#fff2c8', 0.9);
    // small floating cubes (impossible geometry: each shows two "front" faces)
    const cube = (x, y, z, rot) => {
      s.save(); s.translate(x, y); s.rotate(rot);
      s.fillStyle = '#3a2a7a'; s.fillRect(-z, -z, z * 2, z * 2);
      s.fillStyle = '#5a46a8'; poly(s, [[-z, -z], [-z * 0.4, -z * 1.6], [z * 1.6, -z * 1.6], [z, -z]]); s.fill();
      s.fillStyle = '#271c5c'; poly(s, [[z, -z], [z * 1.6, -z * 1.6], [z * 1.6, z * 0.4], [z, z]]); s.fill();
      s.strokeStyle = rgba('#9ff4ea', 0.6); s.lineWidth = 0.8; s.strokeRect(-z, -z, z * 2, z * 2);
      s.restore();
    };
    cube(604, 118, 7, 0.2); cube(360, 104, 5, 0.5);
    for (let i = 0; i < 10; i++) { const x = range(R, 20, 940), y = range(R, 60, 290); blob(s, x, y, 10, '#c8b0ff', 0.12); shard(s, R, x, y, range(R, 3, 8), R() * TAU, '#d8c8ff', '#4a3a8a', 0.35); }
    cutBelow(s, E);
    c.drawImage(S.k, 0, 0);

    // ---------------------------------------------------------------- the terrace (walkable polished glass tiles)
    c.fillStyle = lin(c, 0, E, 0, H, [[0, '#3e3680'], [0.5, '#3a3378'], [1, '#2c2662']]);
    c.fillRect(0, E, W, H - E);
    reflect(c, S.k, E, E, H, { a0: 0.5, a1: 0.14, blur: 3, mode: 'screen' });
    // perspective slabs converging to the vortex
    const rows = [];
    for (let n = 0, y = E; y < H + 80; n++) { rows.push(y); y = VY + (E - VY) * Math.pow(1.3, n + 1); }
    const fx = (k, y) => VX + k * 46 * (y - VY) / (E - VY);
    for (let r = 0; r < rows.length - 1; r++) {
      const y0 = rows[r], y1 = rows[r + 1];
      for (let k = -18; k <= 17; k++) {
        const q = [[fx(k, y0), y0], [fx(k + 1, y0), y0], [fx(k + 1, y1), y1], [fx(k, y1), y1]];
        if (q[2][0] < -80 || q[3][0] > W + 80) continue;
        const v = R();
        poly(c, q);
        c.fillStyle = v < 0.45 ? 'rgba(160,140,240,0.05)' : v < 0.85 ? 'rgba(16,8,44,0.07)' : 'rgba(120,232,228,0.05)';
        c.fill();
        if (R() < 0.08) {
          // a cracked slab
          const cx = lerp(q[0][0], q[2][0], range(R, 0.3, 0.7)), cy = lerp(y0, y1, range(R, 0.3, 0.7));
          for (let j = 0; j < 3; j++) {
            const a = R() * TAU, L = (y1 - y0) * range(R, 0.3, 0.6);
            c.strokeStyle = 'rgba(14,6,40,0.35)'; c.lineWidth = 1;
            c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * L * 0.5 + gs(R) * 3, cy + Math.sin(a) * L * 0.3); c.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L * 0.5); c.stroke();
            c.strokeStyle = 'rgba(220,210,255,0.12)';
            c.beginPath(); c.moveTo(cx + 1, cy + 1); c.lineTo(cx + Math.cos(a) * L + 1, cy + Math.sin(a) * L * 0.5 + 1); c.stroke();
          }
        }
      }
    }
    for (const [col, off] of [['rgba(16,8,44,0.3)', 0], ['rgba(210,190,255,0.08)', 1.2]]) {
      c.strokeStyle = col; c.lineWidth = 1;
      for (const y of rows) { c.beginPath(); c.moveTo(0, y + off); c.lineTo(W, y + off); c.stroke(); }
      for (let k = -18; k <= 18; k++) { c.beginPath(); c.moveTo(fx(k, E) + off, E); c.lineTo(fx(k, H) + off, H); c.stroke(); }
    }
    // a channel of liquid starlight running down the centre of the terrace
    const cw = (y) => 40 * (y - VY) / (E - VY);
    c.save();
    c.beginPath(); c.moveTo(VX - cw(E), E); c.lineTo(VX + cw(E), E); c.lineTo(VX + cw(H), H); c.lineTo(VX - cw(H), H); c.closePath();
    c.fillStyle = lin(c, 0, E, 0, H, [[0, 'rgba(14,8,44,0.28)'], [1, 'rgba(14,8,44,0.16)']]); c.fill();
    c.clip();
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 46; i++) {
      const y = range(R, E, H), w = cw(y);
      eblob(c, VX + gs(R) * w * 0.8, y, w * range(R, 0.3, 0.7), 4 + (y - E) * 0.04, 0, pick(R, ['#7fe8e0', '#a890ff', '#ffd890']), 0.1);
    }
    for (let i = 0; i < 360; i++) {
      const y = E + Math.pow(R(), 0.8) * (H - E), w = cw(y), sz = 0.6 + (y - E) / (H - E) * 1.4 * R();
      c.fillStyle = rgba(pick(R, STARC), range(R, 0.3, 0.9)); c.fillRect(VX + (R() * 2 - 1) * w, y, sz, sz);
    }
    c.restore();
    c.strokeStyle = 'rgba(255,216,144,0.5)'; c.lineWidth = 1.4;
    for (const sd of [-1, 1]) {
      c.beginPath(); c.moveTo(VX + sd * cw(E), E); c.lineTo(VX + sd * cw(H), H); c.stroke();
      c.strokeStyle = 'rgba(255,216,144,0.2)';
      c.beginPath(); c.moveTo(VX + sd * (cw(E) + 5), E); c.lineTo(VX + sd * (cw(H) + 22), H); c.stroke();
      c.strokeStyle = 'rgba(255,216,144,0.5)';
    }
    // compass rose inlaid in the centre of the terrace
    c.save(); c.translate(VX, 452); c.scale(1, 0.3);
    for (const [r, a, lw] of [[150, 0.35, 1.5], [138, 0.22, 1], [96, 0.3, 1.2], [40, 0.4, 1.4]]) { c.strokeStyle = rgba('#ffd890', a); c.lineWidth = lw / 0.3 * 0.4; circ(c, 0, 0, r); c.stroke(); }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU, L = i % 4 === 0 ? 148 : i % 2 === 0 ? 112 : 80;
      c.fillStyle = rgba(i % 4 === 0 ? '#ffd890' : '#9ff4ea', i % 4 === 0 ? 0.3 : 0.18);
      c.beginPath(); c.moveTo(Math.cos(a) * L, Math.sin(a) * L); c.lineTo(Math.cos(a + 0.12) * 30, Math.sin(a + 0.12) * 30); c.lineTo(Math.cos(a - 0.12) * 30, Math.sin(a - 0.12) * 30); c.fill();
    }
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; c.fillStyle = rgba('#9ff4ea', 0.4); circ(c, Math.cos(a) * 120, Math.sin(a) * 120, 2.4); c.fill(); }
    c.restore();
    // terrace edge: a gold-inlaid lip over the abyss
    c.fillStyle = '#1a1240'; c.fillRect(0, E - 2, W, 6);
    c.fillStyle = lin(c, 0, E - 3, 0, E + 2, [[0, 'rgba(255,224,170,0.65)'], [1, 'rgba(255,224,170,0)']]); c.fillRect(0, E - 3, W, 5);
    for (let x = 12; x < W; x += 48) { c.fillStyle = rgba('#9ff4ea', 0.55); c.fillRect(x, E + 1, 3, 2); }
    // glints and fine dust on the glass
    for (let i = 0; i < 1400; i++) {
      const y = E + Math.pow(R(), 0.9) * (H - E), p = (y - E) / (H - E), sz = 0.5 + p * R() * 1.2;
      c.fillStyle = rgba(pick(R, ['#d8c8ff', '#9ff4ea', '#ffffff', '#ffd890']), range(R, 0.05, 0.3));
      c.fillRect(R() * W, y, sz, sz);
    }
    for (let i = 0; i < 22; i++) glint(c, range(R, 0, W), range(R, E + 10, H - 10), range(R, 3, 7), pick(R, ['#e8fffb', '#ffe6b0']), 0.45);
    // ---------------------------------------------------------------- foreground
    // fallen voussoir block, bottom-left
    c.save(); c.translate(48, 574); c.rotate(-0.12);
    c.fillStyle = lin(c, -60, -30, 60, 30, [[0, '#4a3a90'], [1, '#160c38']]);
    poly(c, [[-80, 30], [-62, -22], [58, -34], [80, 30]]); c.fill();
    c.strokeStyle = rgba('#9ff4ea', 0.55); c.lineWidth = 1.4; c.beginPath(); c.moveTo(-62, -22); c.lineTo(58, -34); c.stroke();
    for (let i = 0; i < 4; i++) { c.fillStyle = rgba('#ffd890', 0.75); circ(c, -34 + i * 26, -8 - i * 2.5, 2.2); c.fill(); }
    c.restore();
    shard(c, R, 112, 566, 26, 0.5, '#d8c8ff', '#3a2a7a', 0.6);
    // broken keystone crystal, bottom-right
    blob(c, 908, 556, 60, '#ffd890', 0.2);
    shard(c, R, 912, 548, 58, 0.45, '#fff2c8', '#9a6a3a', 0.85);
    shard(c, R, 862, 578, 24, -0.6, '#fff2c8', '#9a6a3a', 0.7);
    shard(c, R, 946, 586, 30, 1.2, '#d8c8ff', '#3a2a7a', 0.6);
    vignette(c, 480, 300, 280, 700, '#04021a', 0.6);
    c.fillStyle = lin(c, 0, 40, 0, 100, [[0, 'rgba(4,2,26,0.4)'], [1, 'rgba(4,2,26,0)']]); c.fillRect(0, 40, W, 60);
  }

  function liveCorridor(c, t, rnd) {
    const VX = A2.VX, VY = A2.VY;
    const L = lazy('corr', () => {
      const R = rnd(70788);
      return {
        tw: makeTwinkles(R, 40, 0, 44, W, A2.EDGE - 8, 7),
        flyers: Array.from({ length: 14 }, () => ({ a: R() * TAU, p: R(), v: range(R, 0.05, 0.11), c: pick(R, ['#9ff4ea', '#ffd890', '#e0c8ff']) })),
        rise: Array.from({ length: 12 }, () => ({ p: R(), v: range(R, 0.08, 0.16), dx: gs(R) * 5 })),
      };
    });
    c.globalCompositeOperation = 'lighter';
    // vortex heartbeat
    const br = 0.5 + 0.5 * Math.sin(t * 0.9);
    blob(c, VX, VY, 50 + br * 16, '#e8fffb', 0.12 + br * 0.1);
    // slowly turning ribbons around the vortex
    for (let k = 0; k < 4; k++) {
      const a0 = t * 0.12 + k * TAU / 4;
      c.strokeStyle = rgba(k % 2 ? '#9ff4ea' : '#e0b8ff', 0.1 + 0.05 * Math.sin(t + k)); c.lineWidth = 3 - k * 0.4;
      c.beginPath(); c.ellipse(VX, VY, 90 + k * 46, (90 + k * 46) * 0.4, -0.08, a0, a0 + 1.4); c.stroke();
    }
    // motes flying out of the corridor toward the viewer
    for (const f of L.flyers) {
      const k = (f.p + t * f.v) % 1, z = Math.pow(k, 2.2), r = 10 + z * 520;
      const x = VX + Math.cos(f.a) * r, y = VY + Math.sin(f.a) * r * 0.5;
      if (y > A2.EDGE + 40 * z || y < 44) continue;
      const a = Math.sin(k * Math.PI) * 0.9;
      blob(c, x, y, 3 + z * 10, f.c, a * 0.5);
      c.fillStyle = rgba('#ffffff', a); c.fillRect(x - 0.7 - z, y - 0.7 - z, 1.4 + z * 2, 1.4 + z * 2);
    }
    // star-dust falling up from the inverted isle
    for (const m of L.rise) {
      const k = (m.p + t * m.v) % 1, x = 806 + 42 + m.dx + Math.sin(k * 6) * 4 * k, y = 152 - k * 150;
      c.fillStyle = rgba('#e0d0ff', (1 - k) * 0.8); c.fillRect(x, y, 1.6, 2.4);
    }
    // helix light shimmer
    blob(c, 200, 180 + Math.sin(t * 0.8) * 40, 22, '#9ff4ea', 0.2);
    c.globalCompositeOperation = 'source-over';
    twinkle(c, L.tw, t);
    // inlaid compass glow
    c.save(); c.translate(VX, 452); c.scale(1, 0.3); c.globalCompositeOperation = 'lighter';
    c.strokeStyle = rgba('#ffd890', 0.12 + 0.1 * Math.sin(t * 1.4)); c.lineWidth = 3; circ(c, 0, 0, 120 + Math.sin(t * 0.7) * 4); c.stroke();
    c.restore();
  }

  // =====================================================================
  // nebula_2 · 诞生之环 — the Ring of Birth around the dimming heart-star
  // =====================================================================
  const A3 = { HY: 300, CX: 480, CY: 208, R0: 110, R1: 136, HR: 44 };

  function godRays(c, R, x, y, n, len, col, a) {
    c.save(); c.globalCompositeOperation = 'screen';
    for (let i = 0; i < n; i++) {
      const ang = R() * TAU, L = len * range(R, 0.5, 1.1), wd = range(R, 0.01, 0.04);
      c.fillStyle = rad(c, x, y, 0, x, y, L, [[0, rgba(col, a * range(R, 0.4, 1))], [1, rgba(col, 0)]]);
      c.beginPath(); c.moveTo(x, y); c.arc(x, y, L, ang - wd, ang + wd); c.closePath(); c.fill();
    }
    c.restore();
  }

  function spire(c, R, x, yb, h, w, lightRight) {
    floatRock(c, R, x, yb, w * 2.4, w * 3.2, '#4a3a86', '#1c1444', 'rgba(255,220,160,0.5)');
    const top = yb - h;
    const L = [[x - w, yb], [x - w * 0.62, top + h * 0.12], [x, top], [x, yb]];
    const Rr = [[x, yb], [x, top], [x + w * 0.62, top + h * 0.12], [x + w, yb]];
    poly(c, L); c.fillStyle = lightRight ? '#1c1648' : lin(c, x - w, 0, x, 0, [[0, '#7a5ab0'], [1, '#3a2a70']]); c.fill();
    poly(c, Rr); c.fillStyle = lightRight ? lin(c, x, 0, x + w, 0, [[0, '#3a2a70'], [1, '#7a5ab0']]) : '#1c1648'; c.fill();
    c.strokeStyle = rgba('#ffd890', 0.7); c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(lightRight ? x + w : x - w, yb); c.lineTo(lightRight ? x + w * 0.62 : x - w * 0.62, top + h * 0.12); c.lineTo(x, top); c.stroke();
    for (const k of [0.2, 0.46, 0.7]) {
      const y = yb - h * k, ww = lerp(w, w * 0.62, k / 0.88);
      c.fillStyle = rgba('#ffd890', 0.65); c.fillRect(x - ww, y, ww * 2, 2);
    }
    // glowing slit
    c.fillStyle = lin(c, 0, top + h * 0.15, 0, yb - h * 0.1, [[0, 'rgba(159,244,234,0.9)'], [1, 'rgba(159,244,234,0.1)']]);
    c.fillRect(x - 1, top + h * 0.15, 2, h * 0.75);
    // floating crown of shards with a flame
    const cy = top - w * 1.6;
    blob(c, x, cy, w * 4.2, '#ffd07a', 0.35);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3;
      shard(c, R, x + Math.cos(a) * w * 1.6, cy + Math.sin(a) * w * 0.5, w * 1.3, Math.cos(a) * 0.4, '#fff2c8', '#9a6a3a', 0.7);
    }
    c.fillStyle = rad(c, x, cy, 0, x, cy, w * 0.9, [[0, '#ffffff'], [0.5, '#fff0c0'], [1, 'rgba(255,200,120,0)']]);
    circ(c, x, cy, w * 0.9); c.fill();
    return { x, y: cy };
  }

  function birthRing(c, R) {
    const { CX, CY, R0, R1, HR } = A3;
    // back half of the tilted orbit
    const orbit = (from, to, a) => {
      c.save(); c.translate(CX, CY); c.rotate(-0.17);
      c.strokeStyle = rgba('#ffd890', a); c.lineWidth = 2.4; c.beginPath(); c.ellipse(0, 0, 246, 52, 0, from, to); c.stroke();
      c.strokeStyle = rgba('#ffd890', a * 0.5); c.lineWidth = 1; c.beginPath(); c.ellipse(0, 0, 256, 56, 0, from, to); c.stroke();
      for (let i = 0; i < 28; i++) {
        const u = from + (to - from) * (i + 0.5) / 28;
        const bx = Math.cos(u) * 246, by = Math.sin(u) * 52;
        c.fillStyle = rgba(i % 3 ? '#ffe6b0' : '#9ff4ea', a); circ(c, bx, by, i % 3 ? 1.6 : 2.6); c.fill();
      }
      c.restore();
    };
    orbit(Math.PI, TAU, 0.45);
    // heart glow behind everything
    c.save(); c.globalCompositeOperation = 'screen';
    blob(c, CX, CY, 330, '#ffb870', 0.2);
    blob(c, CX, CY, 200, '#ffd890', 0.3);
    blob(c, CX, CY, R0, '#fff0c8', 0.35);
    c.restore();
    // the ring band
    c.save();
    c.beginPath(); c.arc(CX, CY, R1, 0, TAU); c.arc(CX, CY, R0, 0, TAU, true);
    c.fillStyle = rad(c, CX, CY, R0, CX, CY, R1, [[0, '#b898e0'], [0.14, '#5e48a8'], [0.6, '#2c2266'], [0.9, '#3a2e78'], [1, '#56449a']]);
    c.fill('evenodd');
    c.clip('evenodd');
    // light falling on the band from the upper side
    c.fillStyle = lin(c, 0, CY - R1, 0, CY + R1, [[0, 'rgba(255,230,180,0.22)'], [0.5, 'rgba(255,230,180,0.04)'], [1, 'rgba(120,240,230,0.12)']]);
    c.fillRect(CX - R1, CY - R1, R1 * 2, R1 * 2);
    c.fillStyle = lin(c, CX - R1, CY - R1, CX + R1 * 0.4, CY + R1 * 0.4, [[0, 'rgba(255,255,255,0.16)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0.12)']]);
    c.fillRect(CX - R1, CY - R1, R1 * 2, R1 * 2);
    c.restore();
    c.strokeStyle = rgba('#ffd890', 0.5); c.lineWidth = 0.9;
    circ(c, CX, CY, R0 + 5); c.stroke(); circ(c, CX, CY, R1 - 5); c.stroke();
    // segment joints and engraved glyphs
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU, ca = Math.cos(a), sa = Math.sin(a);
      c.strokeStyle = 'rgba(10,6,30,0.6)'; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(CX + ca * (R0 + 2), CY + sa * (R0 + 2)); c.lineTo(CX + ca * (R1 - 2), CY + sa * (R1 - 2)); c.stroke();
      const b = a + TAU / 96, rr = (R0 + R1) / 2;
      if (i % 2 === 0) { c.fillStyle = rgba('#9ff4ea', 0.75); circ(c, CX + Math.cos(b) * rr, CY + Math.sin(b) * rr, 2.1); c.fill(); }
      else {
        c.strokeStyle = rgba('#ffd890', 0.7); c.lineWidth = 1.2;
        c.beginPath(); c.arc(CX, CY, rr, b - 0.03, b + 0.03); c.stroke();
        c.beginPath(); c.arc(CX, CY, rr - 7, b - 0.02, b + 0.02); c.stroke();
        c.beginPath(); c.arc(CX, CY, rr + 7, b - 0.02, b + 0.02); c.stroke();
      }
    }
    // rims
    c.save(); c.globalCompositeOperation = 'screen';
    c.strokeStyle = rgba('#ffd890', 0.35); c.lineWidth = 8; circ(c, CX, CY, R0); c.stroke();
    c.restore();
    c.strokeStyle = '#ffe2a0'; c.lineWidth = 2.2; circ(c, CX, CY, R0); c.stroke();
    c.strokeStyle = '#e8b868'; c.lineWidth = 2.6; circ(c, CX, CY, R1); c.stroke();
    c.strokeStyle = rgba('#ffe2a0', 0.4); c.lineWidth = 1; circ(c, CX, CY, R1 + 6); c.stroke();
    // inner teeth of glass
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU + TAU / 48, ca = Math.cos(a), sa = Math.sin(a), Lr = i % 2 ? 12 : 20;
      const bx = CX + ca * R0, by = CY + sa * R0, tx = CX + ca * (R0 - Lr), ty = CY + sa * (R0 - Lr);
      c.fillStyle = lin(c, bx, by, tx, ty, [[0, '#8a7ad0'], [1, '#f4f0ff']]);
      c.beginPath(); c.moveTo(bx - sa * 4, by + ca * 4); c.lineTo(tx, ty); c.lineTo(bx + sa * 4, by - ca * 4); c.fill();
      c.strokeStyle = rgba('#ffffff', 0.6); c.lineWidth = 0.8; c.beginPath(); c.moveTo(bx - sa * 4, by + ca * 4); c.lineTo(tx, ty); c.stroke();
    }
    // crown spikes on the outer rim (the topmost a great star-point)
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI / 2 + (i / 16) * TAU, ca = Math.cos(a), sa = Math.sin(a);
      const Lr = i === 0 ? 30 : i % 2 ? 11 : 22, wd = i === 0 ? 9 : i % 2 ? 3.5 : 5.5;
      const bx = CX + ca * R1, by = CY + sa * R1, tx = CX + ca * (R1 + Lr), ty = CY + sa * (R1 + Lr);
      c.fillStyle = lin(c, bx, by, tx, ty, [[0, '#c89a50'], [0.5, '#ffe6b0'], [1, '#fffaf0']]);
      c.beginPath(); c.moveTo(bx - sa * wd, by + ca * wd); c.lineTo(tx, ty); c.lineTo(bx + sa * wd, by - ca * wd); c.fill();
      if (i % 2 === 0) glint(c, tx, ty, i === 0 ? 16 : 7, '#fff6dc', 0.9);
    }
    // light streams spiralling out of the heart (where new star-spirits are born)
    c.save(); c.globalCompositeOperation = 'screen';
    for (let k = 0; k < 7; k++) {
      const a0 = (k / 7) * TAU + 0.4;
      c.beginPath();
      for (let j = 0; j <= 40; j++) {
        const f = j / 40, a = a0 + f * 2.2, r = HR * 0.8 + f * 190;
        const x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r * 0.8;
        j ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.strokeStyle = rgba(k % 2 ? '#9ff4ea' : '#ffe2a0', 0.12); c.lineWidth = 5; c.stroke();
      c.strokeStyle = rgba('#ffffff', 0.14); c.lineWidth = 1; c.stroke();
      for (let j = 0; j < 9; j++) {
        const f = R(), a = a0 + f * 2.2, r = HR * 0.8 + f * 190;
        blob(c, CX + Math.cos(a) * r, CY + Math.sin(a) * r * 0.8, 6, '#fff2c8', 0.5);
      }
    }
    c.restore();
    // the heart-star itself: white-hot core, soft burning limb, ash-clouds where its fire is quieting
    c.save(); c.globalCompositeOperation = 'screen';
    blob(c, CX, CY, HR * 3, '#ffd890', 0.5);
    blob(c, CX, CY, HR * 1.7, '#fff2d8', 0.7);
    c.restore();
    c.fillStyle = rad(c, CX - 8, CY - 10, 0, CX, CY, HR * 1.12, [[0, '#ffffff'], [0.4, '#fffaee'], [0.72, 'rgba(255,236,190,0.97)'], [0.88, 'rgba(255,214,150,0.6)'], [1, 'rgba(255,200,130,0)']]);
    circ(c, CX, CY, HR * 1.12); c.fill();
    c.save(); circ(c, CX, CY, HR * 0.98); c.clip();
    c.globalCompositeOperation = 'multiply';
    for (let i = 0; i < 40; i++) {
      const a = R() * TAU, r = Math.sqrt(R()) * HR * 0.9;
      blob(c, CX + Math.cos(a) * r, CY + Math.sin(a) * r, range(R, 4, 10), '#f0c890', 0.25);
    }
    c.globalCompositeOperation = 'source-over';
    c.filter = 'blur(5px)';
    c.fillStyle = 'rgba(112,92,176,0.42)';
    c.beginPath(); c.ellipse(CX - 22, CY + 22, HR * 0.62, HR * 0.3, -0.5, 0, TAU); c.fill();
    c.fillStyle = 'rgba(112,92,176,0.3)';
    c.beginPath(); c.ellipse(CX + 18, CY + 30, HR * 0.36, HR * 0.16, 0.3, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(CX - 34, CY - 6, HR * 0.2, HR * 0.32, 0.2, 0, TAU); c.fill();
    c.filter = 'none';
    c.restore();
    c.save(); c.globalCompositeOperation = 'screen';
    c.strokeStyle = rgba('#ffffff', 0.7); c.lineWidth = 2; c.beginPath(); c.arc(CX, CY, HR * 0.96, -1.9, -0.2); c.stroke();
    for (let k = 0; k < 3; k++) {
      c.strokeStyle = rgba('#fff0c8', 0.5 - k * 0.12); c.lineWidth = 1.4;
      for (let j = 0; j < 4; j++) { const a0 = j * 1.6 + k * 0.7 + R() * 0.4; c.beginPath(); c.arc(CX, CY, HR + 10 + k * 9, a0, a0 + range(R, 0.4, 0.9)); c.stroke(); }
    }
    c.restore();
    // grey ash drifting off the lower limb
    for (let i = 0; i < 26; i++) {
      const a = Math.PI * range(R, 0.45, 1.05), r = HR + range(R, 4, 40);
      c.fillStyle = rgba('#9a8ac0', range(R, 0.2, 0.55)); c.fillRect(CX + Math.cos(a) * r, CY + Math.sin(a) * r, 1.6, 1.6);
    }
    // seeds of unborn star-spirits, drifting in glass bubbles around the ring
    for (const [bx, by, br] of [[300, 120, 9], [338, 300, 6], [646, 112, 8], [672, 262, 11], [612, 64, 5], [356, 70, 6], [262, 222, 7], [712, 190, 6]]) {
      blob(c, bx, by, br * 2.4, '#ffe6b0', 0.25);
      c.strokeStyle = rgba('#e8fffb', 0.55); c.lineWidth = 1; circ(c, bx, by, br); c.stroke();
      c.fillStyle = rgba('#ffffff', 0.5); c.beginPath(); c.arc(bx, by, br * 0.75, Math.PI * 1.1, Math.PI * 1.5); c.lineWidth = 1.2; c.stroke();
      glint(c, bx, by, br * 0.8, '#fff6dc', 0.9);
    }
    // front half of the tilted orbit
    orbit(0, Math.PI, 0.85);
  }

  function paintSanctum(c, rnd) {
    const R = rnd(70703), HY = A3.HY, CX = A3.CX, CY = A3.CY;
    const S = layer(), s = S.x;
    // ---------------------------------------------------------------- sky
    s.fillStyle = lin(s, 0, 0, 0, HY, [[0, '#03041a'], [0.4, '#0a0f38'], [0.75, '#151c54'], [1, '#232a66']]);
    s.fillRect(0, 0, W, HY + 2);
    // fragments of a far greater ring behind everything — the scale of the place
    s.save(); s.translate(CX, CY + 40); s.rotate(0.08);
    for (const [rx, ry, a, lw] of [[470, 250, 0.1, 12], [500, 268, 0.06, 4]]) {
      for (let j = 0; j < 7; j++) {
        const a0 = Math.PI * 1.02 + j * 0.14, a1 = a0 + 0.1;
        s.strokeStyle = rgba('#b8a8ff', a); s.lineWidth = lw; s.beginPath(); s.ellipse(0, 0, rx, ry, 0, a0, a1); s.stroke();
        s.beginPath(); s.ellipse(0, 0, rx, ry, 0, TAU - a1 + Math.PI * 0.04, TAU - a0 + Math.PI * 0.04); s.stroke();
      }
    }
    s.restore();
    godRays(s, R, CX, CY, 40, 560, '#ffd890', 0.09);
    // wings of the birth-nebula, spreading left and right from the ring
    for (const sd of [-1, 1]) {
      const wing = [[CX, CY, 40], [CX + sd * 160, CY - 30, 70], [CX + sd * 300, CY - 70, 90], [CX + sd * 440, CY - 40, 80], [CX + sd * 560, CY + 20, 60]];
      cloud(s, R, wing, { n: 520, cols: sd < 0 ? ['#3a7ae0', '#4ab8d8', '#5a6ae8', '#6ae0d0'] : ['#e0809a', '#ffb070', '#c070c0', '#ffd08a'], a: [0.012, 0.05], r: [16, 120] });
      cloud(s, R, wing, { n: 150, cols: sd < 0 ? ['#c8fff4', '#a8d8ff'] : ['#fff0c8', '#ffd0e0'], a: [0.02, 0.07], r: [4, 22], sq: 0.35 });
      const lane = wing.map((p) => [p[0], p[1] + 26, p[2] * 0.35]);
      dust(s, R, lane, { n: 140, col: '#050418', a: [0.05, 0.16], r: [8, 34] });
      wisps(s, R, wing, 90, ['#ffe6c8', '#d8c8ff', '#9ff4ea'], 0.1, 1.2, 90);
    }
    // a faint spiral galaxy, top-left
    s.save(); s.translate(150, 96); s.rotate(-0.4); s.scale(1, 0.42);
    for (let arm = 0; arm < 2; arm++) for (let j = 0; j < 60; j++) {
      const f = j / 60, a = arm * Math.PI + f * 5, r = 6 + f * 60;
      blob(s, Math.cos(a) * r, Math.sin(a) * r, 8 + f * 6, pick(R, ['#a8b8ff', '#e0c8ff', '#ffffff']), 0.08);
    }
    blob(s, 0, 0, 16, '#fff6e0', 0.6);
    s.restore();
    starfield(s, R, 950, 0, 40, W, HY - 4);
    // far "nursery" rings — smaller cousins of the great ring
    const nurse = (x, y, r, a) => {
      s.save(); s.globalCompositeOperation = 'screen';
      blob(s, x, y, r * 1.8, '#ffd890', 0.12 * a);
      s.strokeStyle = rgba('#ffe6b0', 0.5 * a); s.lineWidth = 1.2; circ(s, x, y, r); s.stroke();
      s.strokeStyle = rgba('#ffe6b0', 0.25 * a); s.lineWidth = 0.8; s.beginPath(); s.ellipse(x, y, r * 1.6, r * 0.35, -0.2, 0, TAU); s.stroke();
      s.fillStyle = rgba('#fff6dc', 0.9 * a); circ(s, x, y, r * 0.22); s.fill();
      s.restore();
    };
    nurse(86, 168, 13, 0.8); nurse(238, 70, 8, 0.7); nurse(790, 64, 10, 0.75); nurse(898, 182, 15, 0.85); nurse(700, 120, 5, 0.6);
    // darken the edges of the sky so the ring holds the eye
    s.fillStyle = rad(s, CX, CY, 170, CX, CY, 620, [[0, 'rgba(3,3,20,0)'], [1, 'rgba(3,3,20,0.5)']]);
    s.fillRect(0, 0, W, HY);
    // the Ring of Birth
    birthRing(s, R);
    // choir spires
    const flames = [];
    flames.push(spire(s, R, 92, 286, 150, 9, true));
    flames.push(spire(s, R, 228, 270, 92, 6, true));
    flames.push(spire(s, R, 870, 284, 160, 9.5, false));
    flames.push(spire(s, R, 752, 272, 88, 6, false));
    A3.flames = flames;
    cutBelow(s, HY);
    c.drawImage(S.k, 0, 0);

    // ---------------------------------------------------------------- the dais (stepped well of light)
    const D = layer(), d = D.x;
    const tiers = [[318, 292, 18, 12], [250, 280, 14, 11], [190, 268, 11, 10]];
    let tierN = 0;
    for (const [rx, ty, ry, hgt] of tiers) {
      tierN++;
      d.fillStyle = lin(d, 0, ty, 0, ty + ry + hgt, [[0, '#4a3a86'], [1, '#1a1440']]);
      d.beginPath(); d.moveTo(CX - rx, ty); d.ellipse(CX, ty, rx, ry, 0, Math.PI, 0, true); d.lineTo(CX + rx, ty + hgt); d.ellipse(CX, ty + hgt, rx, ry, 0, 0, Math.PI); d.closePath(); d.fill();
      ell(d, CX, ty, rx, ry); d.fillStyle = lin(d, 0, ty - ry, 0, ty + ry, [[0, '#2a2060'], [1, '#5a4a9a']]); d.fill();
      d.save(); d.globalCompositeOperation = 'screen'; eblob(d, CX, ty + ry * 0.3, rx * 0.7, ry * 0.8, 0, '#ffd890', 0.3); d.restore();
      d.strokeStyle = rgba('#ffd890', 0.75); d.lineWidth = 1.4; d.beginPath(); d.ellipse(CX, ty, rx, ry, 0, 0, Math.PI); d.stroke();
      // carved niches along the face, each holding a small light
      const nN = 12 + tierN * 4;
      for (let i = 1; i < nN; i++) {
        const a = (i / nN) * Math.PI, nx = CX + Math.cos(a) * rx * 0.985, ny = ty + Math.sin(a) * ry + hgt * 0.15;
        const nw = Math.max(1.5, 3.4 * Math.sin(a)), nh = hgt * 0.62;
        d.fillStyle = 'rgba(10,6,34,0.7)';
        d.beginPath(); d.moveTo(nx - nw, ny + nh); d.lineTo(nx - nw, ny + nw); d.arc(nx, ny + nw, nw, Math.PI, 0); d.lineTo(nx + nw, ny + nh); d.fill();
        d.fillStyle = rgba(i % 2 ? '#9ff4ea' : '#ffd890', 0.85); circ(d, nx, ny + nh * 0.6, Math.max(0.7, nw * 0.4)); d.fill();
      }
      d.strokeStyle = rgba('#ffd890', 0.35); d.lineWidth = 1; d.beginPath(); d.ellipse(CX, ty + hgt, rx, ry, 0, 0.02, Math.PI - 0.02); d.stroke();
    }
    // the pool of light on the top tier, from which the ring rises
    d.save(); d.globalCompositeOperation = 'screen';
    eblob(d, CX, 268, 260, 36, 0, '#ffd890', 0.3);
    d.restore();
    d.save(); d.globalCompositeOperation = 'lighter';
    d.fillStyle = rad(d, CX, 268, 0, CX, 268, 150, [[0, 'rgba(255,246,220,0.95)'], [0.5, 'rgba(255,226,170,0.55)'], [1, 'rgba(255,210,150,0)']]);
    d.save(); d.translate(CX, 268); d.scale(1, 9 / 150); d.translate(-CX, -268); circ(d, CX, 268, 150); d.fill(); d.restore();
    d.restore();
    // grand stair down the front of the dais
    for (let i = 0; i < 12; i++) {
      const y = 276 + i * 3.9, w = 30 + i * 4.4;
      d.fillStyle = i % 2 ? '#3a2e74' : '#4c3e8c'; d.fillRect(CX - w, y, w * 2, 3.9);
      d.fillStyle = rgba('#ffe6b0', 0.45 - i * 0.02); d.fillRect(CX - w, y, w * 2, 1);
    }
    d.save(); d.globalCompositeOperation = 'screen';
    d.fillStyle = lin(d, 0, 272, 0, 326, [[0, 'rgba(255,230,170,0.55)'], [1, 'rgba(255,230,170,0)']]);
    d.beginPath(); d.moveTo(CX - 24, 272); d.lineTo(CX + 24, 272); d.lineTo(CX + 72, 326); d.lineTo(CX - 72, 326); d.fill();
    d.restore();

    // ---------------------------------------------------------------- the mirror floor
    c.fillStyle = lin(c, 0, HY, 0, H, [[0, '#181a4a'], [0.35, '#262a66'], [1, '#22265c']]);
    c.fillRect(0, HY, W, H - HY);
    reflect(c, S.k, HY, HY, H, { a0: 0.55, a1: 0.12, blur: 2.5, mode: 'screen', wave: { a: 1.5, f: 0.3, h: 3 } });
    reflect(c, D.k, 322, 320, H, { a0: 0.35, a1: 0, blur: 3 });
    c.drawImage(D.k, 0, 0);
    // the golden column — the heart's reflection running toward the viewer
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 220; i++) {
      const y = 330 + Math.pow(R(), 1.3) * (H - 330), p = (y - 330) / (H - 330), wd = 20 + p * 90;
      c.fillStyle = rgba(R() < 0.3 ? '#fff6dc' : '#ffcf80', 0.1 * (1 - p * 0.6));
      c.fillRect(CX + gs(R) * wd - 6, y, range(R, 6, 22) * (0.5 + p), 1 + p);
    }
    c.restore();
    // ceremonial aisle inlaid in the glass
    const aisle = (y) => 46 + (y - 320) * 0.7;
    c.strokeStyle = 'rgba(255,216,144,0.32)'; c.lineWidth = 1.4;
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(CX + sd * aisle(320), 320); c.lineTo(CX + sd * aisle(H), H); c.stroke(); }
    for (let y = 340, n = 0; y < H; n++, y += 18 + n * 6) {
      const w = aisle(y) * 0.55, ry = 3 + (y - 320) * 0.035;
      c.save(); c.translate(CX, y); c.scale(1, ry / w);
      c.strokeStyle = rgba('#ffd890', 0.22); c.lineWidth = 1.5 * w / ry * 0.25; circ(c, 0, 0, w); c.stroke();
      c.fillStyle = rgba('#9ff4ea', 0.25); circ(c, 0, 0, w * 0.2); c.fill();
      c.restore();
    }
    // ripples spreading from the dais
    for (let k = 0; k < 7; k++) {
      const rx = 360 + k * 110, ry = 26 + k * 34;
      c.strokeStyle = rgba('#c8b8ff', 0.09 - k * 0.008); c.lineWidth = 1 + k * 0.3;
      c.beginPath(); c.ellipse(CX, 318, rx, ry, 0, 0.02, Math.PI - 0.02); c.stroke();
    }
    // the guardian's sigil, where the boss waits
    c.save(); c.translate(720, 438); c.scale(1, 0.28);
    for (const [r, a] of [[118, 0.3], [104, 0.18], [70, 0.22]]) { c.strokeStyle = rgba('#ffd890', a); c.lineWidth = 5; circ(c, 0, 0, r); c.stroke(); }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      c.fillStyle = rgba(i % 2 ? '#9ff4ea' : '#ffd890', 0.35);
      c.save(); c.rotate(a); c.fillRect(78, -4, 20, 8); c.restore();
    }
    c.restore();
    // glints / fine dust on the floor
    for (let i = 0; i < 1500; i++) {
      const y = HY + Math.pow(R(), 0.9) * (H - HY), p = (y - HY) / (H - HY), sz = 0.5 + p * R() * 1.2;
      c.fillStyle = rgba(pick(R, ['#ffe6b0', '#d8c8ff', '#ffffff', '#9ff4ea']), range(R, 0.05, 0.3));
      c.fillRect(R() * W, y, sz, sz);
    }
    for (let i = 0; i < 20; i++) glint(c, range(R, 0, W), range(R, 330, H - 10), range(R, 3, 7), pick(R, ['#fff6dc', '#e8fffb']), 0.45);
    // ---------------------------------------------------------------- foreground: fallen ring fragments and crystals
    const fragment = (x, y, r, a0, a1, flip) => {
      c.save(); c.translate(x, y); if (flip) c.scale(-1, 1);
      c.beginPath(); c.arc(0, 0, r, a0, a1); c.arc(0, 0, r - 26, a1, a0, true); c.closePath();
      c.fillStyle = lin(c, -r, -r, r, r, [[0, '#4a3a86'], [1, '#120c30']]); c.fill();
      c.strokeStyle = '#e8b868'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r, a0, a1); c.stroke();
      c.strokeStyle = rgba('#ffe2a0', 0.6); c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, r - 26, a0, a1); c.stroke();
      for (let i = 0; i < 6; i++) { const a = lerp(a0, a1, (i + 0.5) / 6); c.fillStyle = rgba('#9ff4ea', 0.8); circ(c, Math.cos(a) * (r - 13), Math.sin(a) * (r - 13), 2); c.fill(); }
      c.restore();
    };
    fragment(-40, 690, 170, -1.25, -0.55, false);
    fragment(1000, 700, 180, -1.3, -0.6, true);
    shard(c, R, 130, 580, 30, 0.4, '#fff2c8', '#9a6a3a', 0.8);
    shard(c, R, 22, 520, 40, -0.3, '#d8c8ff', '#2a1e5a', 0.7);
    shard(c, R, 940, 512, 46, 0.3, '#d8c8ff', '#2a1e5a', 0.7);
    shard(c, R, 858, 584, 28, -0.5, '#fff2c8', '#9a6a3a', 0.8);
    vignette(c, 480, 280, 300, 700, '#03021a', 0.62);
    c.fillStyle = lin(c, 0, 40, 0, 100, [[0, 'rgba(3,2,26,0.4)'], [1, 'rgba(3,2,26,0)']]); c.fillRect(0, 40, W, 60);
  }

  function liveSanctum(c, t, rnd) {
    const { CX, CY, R0, R1, HR } = A3;
    const L = lazy('sanct', () => {
      const R = rnd(70799);
      return {
        tw: makeTwinkles(R, 40, 0, 44, W, A3.HY - 8, 8),
        born: Array.from({ length: 22 }, () => ({ a: R() * TAU, p: R(), v: range(R, 0.04, 0.09), c: pick(R, ['#fff2c8', '#9ff4ea', '#ffd0e8']) })),
      };
    });
    // heartbeat of the dimming star: two beats, then a long quiet
    const ph = (t * 0.8) % 2.4, beat = Math.exp(-ph * 5) + 0.6 * Math.exp(-Math.max(0, ph - 0.35) * 6) * (ph > 0.35 ? 1 : 0);
    c.globalCompositeOperation = 'lighter';
    blob(c, CX, CY, HR * 2 + beat * 30, '#ffe6b0', 0.1 + beat * 0.22);
    blob(c, CX, CY, HR * 0.9, '#fffaf0', 0.08 + beat * 0.25);
    // glints running round the ring
    for (let i = 0; i < 10; i++) {
      const a = t * 0.18 + (i / 10) * TAU, r = i % 2 ? R1 : R0;
      const x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r;
      if (y > A3.HY - 30) continue;
      blob(c, x, y, 8, '#fff2c8', 0.4);
    }
    // orbit beads on the tilted ring
    for (let i = 0; i < 6; i++) {
      const u = t * 0.3 + (i / 6) * TAU, ox = Math.cos(u) * 246, oy = Math.sin(u) * 52, r = -0.17;
      const x = CX + ox * Math.cos(r) - oy * Math.sin(r), y = CY + ox * Math.sin(r) + oy * Math.cos(r);
      blob(c, x, y, Math.sin(u) > 0 ? 9 : 5, '#9ff4ea', Math.sin(u) > 0 ? 0.55 : 0.25);
    }
    // newborn star-motes spiralling out of the heart
    for (const b of L.born) {
      const k = (b.p + t * b.v) % 1, a = b.a + k * 2.4, r = HR + k * 330;
      const x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r * 0.8;
      if (y > A3.HY + 4 || y < 44) continue;
      const al = Math.sin(k * Math.PI) * 0.85;
      blob(c, x, y, 5 + k * 6, b.c, al * 0.55);
      c.fillStyle = rgba('#ffffff', al); c.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
    }
    // grey ash drifting off the dimming heart
    c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 8; i++) {
      const k = (i / 8 + t * 0.035) % 1, a = Math.PI * (0.5 + 0.55 * ((i * 0.37) % 1)), r = HR + 4 + k * 70;
      c.fillStyle = rgba('#a898d0', 0.5 * Math.sin(k * Math.PI));
      c.fillRect(CX + Math.cos(a) * r + Math.sin(t + i) * 3, CY + Math.sin(a) * r + k * 10, 1.8, 1.8);
    }
    c.globalCompositeOperation = 'lighter';
    // spire flames
    (A3.flames || []).forEach((f, i) => blob(c, f.x, f.y, 16 + 4 * Math.sin(t * 4.1 + i * 2) + 2 * Math.sin(t * 11 + i), '#ffd07a', 0.3));
    // the gold column shimmering on the mirror floor
    for (let i = 0; i < 10; i++) {
      const y = 336 + i * 26, p = (y - 330) / (H - 330);
      const x = CX + Math.sin(t * 1.1 + i * 1.9) * (14 + p * 60);
      c.fillStyle = rgba('#fff0c8', (0.2 + 0.12 * Math.sin(t * 2.6 + i)) * (1 - p * 0.6));
      c.fillRect(x - 10 - p * 10, y, 20 + p * 20, 1.4 + p);
    }
    // ripples expanding from the dais
    for (let k = 0; k < 3; k++) {
      const f = ((t * 0.12) + k / 3) % 1, rx = 330 + f * 600, ry = 24 + f * 190;
      c.strokeStyle = rgba('#e0d0ff', 0.14 * (1 - f)); c.lineWidth = 1.5;
      c.beginPath(); c.ellipse(CX, 318, rx, ry, 0, 0.03, Math.PI - 0.03); c.stroke();
    }
    c.globalCompositeOperation = 'source-over';
    twinkle(c, L.tw, t);
  }

  G.BACKDROP_ART['nebula_0'] = { paint: paintFerry, live: liveFerry };
  G.BACKDROP_ART['nebula_1'] = { paint: paintCorridor, live: liveCorridor };
  G.BACKDROP_ART['nebula_2'] = { paint: paintSanctum, live: liveSanctum };
})();
