// 嶙峋星 terron — bespoke hand-painted backdrops for the three canyon areas (see js/scene_art_core.js).
//   canyon_0 赭石营   : the survey team's base camp in a sunlit ochre basin.
//                       Landmark: 悬灯石, a giant balancing rock carrying the camp's beacon, roped to the ground.
//   canyon_1 回声峡谷 : a deep slot canyon under a natural stone bridge hung with wind chimes; light pours through
//                       the slit; a giant star-creature fossil is embedded in the sunlit wall.
//   canyon_2 裂层遗迹 : the guardian's hall at dusk. A faulted cliff split by a glowing fracture, the great gate in the
//                       fracture, floating strata slabs, a ruined colonnade and a shattered moon.
(function () {
  const G = window.G;
  if (!G || !G.BACKDROP_ART) return;
  const W = 960, H = 600, TAU = Math.PI * 2;
  let RF = null; // rnd factory handed to paint/live

  // ------------------------------------------------------------------ colour
  const CC = {};
  function rgb(h) {
    if (CC[h]) return CC[h];
    let s = h.replace('#', '');
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    const v = parseInt(s, 16);
    return (CC[h] = [(v >> 16) & 255, (v >> 8) & 255, v & 255]);
  }
  const hx = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hx([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]); };
  const shade = (c, k) => (k >= 0 ? mix(c, '#ffffff', k) : mix(c, '#000000', -k));
  const rgba = (c, a) => { const A = rgb(c); return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')'; };

  // ------------------------------------------------------------------ random / noise
  function mk(seed) {
    const r = (RF || G.sceneRnd)(seed);
    r.range = (a, b) => a + (b - a) * r();
    r.int = (a, b) => Math.floor(a + (b - a + 1) * r());
    r.pick = (arr) => arr[Math.floor(r() * arr.length) % arr.length];
    return r;
  }
  function noise(seed) {
    const r = mk(seed), T = new Float32Array(256);
    for (let i = 0; i < 256; i++) T[i] = r();
    return (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), a = T[i & 255]; return a + (T[(i + 1) & 255] - a) * u; };
  }
  function fbm(n, x, oct) {
    let s = 0, a = 1, f = 1, t = 0;
    for (let o = 0; o < (oct || 4); o++) { s += a * n(x * f + o * 17.31); t += a; a *= 0.5; f *= 2.13; }
    return s / t;
  }
  const lerp = (a, b, t) => a + (b - a) * t;

  // ------------------------------------------------------------------ primitives
  function poly(c, pts) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
  }
  function pline(c, pts) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  }
  function blob(c, pts) { // smooth closed curve through midpoints
    const n = pts.length, m = (i) => [(pts[i][0] + pts[(i + 1) % n][0]) / 2, (pts[i][1] + pts[(i + 1) % n][1]) / 2];
    const s = m(n - 1);
    c.beginPath(); c.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) { const e = m(i); c.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]); }
    c.closePath();
  }
  function smoothLine(c, pts) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    const L = pts[pts.length - 1]; c.lineTo(L[0], L[1]);
  }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, Math.abs(rx)), Math.max(0.1, Math.abs(ry)), rot || 0, 0, TAU); }
  function lin(c, x0, y0, x1, y1, st) { const g = c.createLinearGradient(x0, y0, x1, y1); for (const s of st) g.addColorStop(s[0], s[1]); return g; }
  function radg(c, x, y, r0, r1, st, fx, fy) {
    const g = c.createRadialGradient(fx === undefined ? x : fx, fy === undefined ? y : fy, Math.max(0, r0), x, y, Math.max(0.5, r1));
    for (const s of st) g.addColorStop(s[0], s[1]);
    return g;
  }
  function glow(c, x, y, r, col, a) {
    c.fillStyle = radg(c, x, y, 0, r, [[0, rgba(col, a)], [0.4, rgba(col, a * 0.38)], [1, rgba(col, 0)]]);
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function shadowE(c, x, y, rx, ry, a, col) {
    col = col || '#2a1622';
    c.save(); c.translate(x, y); c.scale(1, Math.max(0.05, ry / Math.max(0.5, rx)));
    c.fillStyle = radg(c, 0, 0, 0, Math.max(0.5, rx), [[0, rgba(col, a)], [0.55, rgba(col, a * 0.55)], [1, rgba(col, 0)]]);
    c.beginPath(); c.arc(0, 0, Math.max(0.5, rx), 0, TAU); c.fill(); c.restore();
  }
  function qpt(x0, y0, cx, cy, x1, y1, t) { const u = 1 - t; return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]; }
  function interpY(pts, x) {
    for (let i = 0; i < pts.length - 1; i++) if (x >= pts[i][0] && x <= pts[i + 1][0]) return lerp(pts[i][1], pts[i + 1][1], (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0] || 1));
    return x < pts[0][0] ? pts[0][1] : pts[pts.length - 1][1];
  }
  function sparkle(c, x, y, s, col, a) {
    if (a <= 0.01) return;
    c.globalAlpha = Math.min(1, a); c.fillStyle = col;
    c.beginPath(); c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s);
    c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s); c.fill(); c.globalAlpha = 1;
  }
  function speckle(c, R, x0, y0, x1, y1, n, cols, smax) {
    for (let i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; const s = R.range(0.6, smax || 1.6); c.fillRect(R.range(x0, x1), R.range(y0, y1), s, s * R.range(0.6, 1)); }
  }

  // ------------------------------------------------------------------ rock kit
  // Sediment bands painted over the current clip region.
  function strata(c, o) {
    const R = mk(o.seed), n = noise(o.seed + 11), step = 6, wob = o.wob == null ? 5 : o.wob;
    let y = o.y0 - wob - 6, i = R.int(0, o.cols.length - 1);
    while (y < o.y1 + 8) {
      const h = R.range(o.hMin, o.hMax), col = shade(o.cols[i % o.cols.length], R.range(-0.04, 0.04));
      const top = [];
      for (let x = o.x0 - step; x <= o.x1 + step; x += step) top.push([x, y + (x - o.x0) * (o.tilt || 0) + (fbm(n, x * (o.freq || 0.013) + i * 7.1, 3) - 0.5) * wob * 2]);
      c.beginPath(); c.moveTo(top[0][0], top[0][1]);
      for (const p of top) c.lineTo(p[0], p[1]);
      c.lineTo(o.x1 + step, o.y1 + 700); c.lineTo(o.x0 - step, o.y1 + 700); c.closePath();
      c.fillStyle = col; c.fill();
      if (o.light) { c.save(); c.translate(0, 1.4); pline(c, top); c.strokeStyle = o.light; c.lineWidth = 1; c.stroke(); c.restore(); }
      if (o.dark) { pline(c, top); c.strokeStyle = o.dark; c.lineWidth = R.range(0.6, 1.7); c.stroke(); }
      if (o.fine) {
        for (let f = 0; f < o.fine; f++) {
          const d = R.range(2, Math.max(3, h - 1)), a0 = R.int(0, top.length - 6), len = R.int(4, top.length);
          c.beginPath();
          for (let j = a0; j < Math.min(top.length, a0 + len); j++) { const p = top[j]; if (j === a0) c.moveTo(p[0], p[1] + d); else c.lineTo(p[0], p[1] + d + R.range(-0.4, 0.4)); }
          c.strokeStyle = R() < 0.5 ? 'rgba(40,16,20,0.08)' : 'rgba(255,240,220,0.08)'; c.lineWidth = 0.8; c.stroke();
        }
      }
      y += h; i++;
    }
  }
  // Vertical erosion grooves (tapering), with a lit lip beside each.
  function grooves(c, R, o) {
    for (let k = 0; k < o.n; k++) {
      const x = R.range(o.x0, o.x1), y = o.yTop(x) + R.range(-2, o.drop == null ? 24 : o.drop), len = R.range(o.lenMin, o.lenMax), w = R.range(o.wMin, o.wMax);
      let xx = x, px = x, py = y;
      for (let s = 8; s <= len; s += 8) {
        xx += R.range(-1.8, 1.8);
        const f = 1 - s / len * 0.8;
        c.strokeStyle = o.dark; c.lineWidth = w * f;
        c.beginPath(); c.moveTo(px, py); c.lineTo(xx, y + s); c.stroke();
        if (o.light) { c.strokeStyle = o.light; c.lineWidth = Math.max(0.5, w * f * 0.4); c.beginPath(); c.moveTo(px + (o.lx || 1.6) * f, py); c.lineTo(xx + (o.lx || 1.6) * f, y + s); c.stroke(); }
        px = xx; py = y + s;
      }
    }
  }
  // Mesa / butte silhouette: talus apron, stepped cliffs, flat caprock.
  function mesaShape(R, cx, by, w, h, capF) {
    const half = w / 2, cap = half * capF, top = by - h, tal = h * R.range(0.16, 0.3);
    const side = (sg) => {
      const pts = [[cx + sg * half, by], [cx + sg * (half * 0.75 + cap * 0.25), by - tal * 0.5]];
      const x0 = cx + sg * (cap + (half - cap) * R.range(0.15, 0.35)), y0 = by - tal, nS = R.int(2, 4);
      pts.push([x0, y0]);
      for (let s = 1; s <= nS; s++) {
        const f = s / nS, x = x0 + (cx + sg * cap - x0) * f, y = y0 + (top - y0) * f;
        if (s < nS) { pts.push([x + sg * R.range(1, 3), y + R.range(2, 5)]); pts.push([x, y]); } else pts.push([x, y]);
      }
      return pts;
    };
    const L = side(-1), Rt = side(1).reverse(), capPts = [];
    for (let k = 1; k < 9; k++) capPts.push([cx - cap + (2 * cap * k) / 9, top + R.range(-1.4, 1.4)]);
    return { pts: L.concat(capPts, Rt), top, cap };
  }
  function drawMesa(c, R, cx, by, w, h, o) {
    const m = mesaShape(R, cx, by, w, h, o.capF || R.range(0.45, 0.75)), hz = o.hz || 0;
    const cols = o.cols.map((k) => mix(k, o.haze, hz));
    c.save(); poly(c, m.pts); c.clip();
    strata(c, { x0: cx - w / 2, x1: cx + w / 2, y0: m.top, y1: by, cols, hMin: Math.max(2.5, h * 0.06), hMax: Math.max(4, h * 0.15), wob: Math.min(3, h * 0.04), tilt: o.tilt || 0, seed: R.int(1, 1e8), dark: rgba(mix(o.dark, o.haze, hz), 0.32 * (1 - hz * 0.5)) });
    if (o.grooves) grooves(c, R, { n: o.grooves, x0: cx - m.cap, x1: cx + m.cap, yTop: () => m.top, lenMin: h * 0.2, lenMax: h * 0.7, wMin: 0.8, wMax: 2, dark: rgba(mix(o.dark, o.haze, hz), 0.22), light: rgba(mix('#fff0d8', o.haze, hz), 0.14) });
    c.globalCompositeOperation = 'multiply';
    const s = o.light;
    c.fillStyle = lin(c, cx + s * m.cap * 0.25, 0, cx - s * w * 0.5, 0, [[0, '#ffffff'], [0.3, mix('#ffffff', o.shadow, 0.6 * (1 - hz * 0.7))], [1, mix('#ffffff', o.shadow, 1 - hz * 0.65)]]);
    c.fillRect(cx - w / 2 - 4, m.top - 4, w + 8, h + 8);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = lin(c, 0, by - h * 0.65, 0, by, [[0, rgba(o.haze, 0)], [1, rgba(o.haze, o.baseHaze == null ? 0.5 : o.baseHaze)]]);
    c.fillRect(cx - w / 2 - 4, by - h - 4, w + 8, h + 8);
    c.restore();
    if (o.rim) {
      c.strokeStyle = rgba(o.rim, o.rimA || 0.5); c.lineWidth = o.rimW || 1.3;
      c.beginPath(); c.moveTo(cx - m.cap + 1, m.top); c.lineTo(cx + m.cap - 1, m.top); c.stroke();
    }
    return m;
  }
  // Rounded boulder lit from one side, with contact shadow, occlusion and rim light.
  function boulder(c, R, x, y, rx, ry, o) {
    if (o.sh) shadowE(c, x - o.lx * rx * 0.3, y + 1, rx * 1.35, Math.max(2.5, ry * 0.3), o.sh, o.shCol);
    const cy = y - ry * 0.9, pts = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + R.range(-0.12, 0.12), k = 1 + R.range(-0.15, 0.1);
      pts.push([x + Math.cos(a) * rx * k, Math.min(y + 1, cy + Math.sin(a) * ry * k)]);
    }
    c.save(); blob(c, pts);
    c.fillStyle = radg(c, x + o.lx * rx * 0.3, cy - ry * 0.3, 0, Math.max(rx, ry) * 1.6, [[0, o.lit], [0.5, o.base], [1, o.dark]], x + o.lx * rx * 0.45, cy - ry * 0.55);
    c.fill(); c.clip();
    if (o.bands) {
      for (let k = 0; k < o.bands; k++) {
        const yy = cy - ry + (k + 1) * (ry * 2) / (o.bands + 1) + R.range(-2, 2);
        c.strokeStyle = rgba(o.dark, 0.25); c.lineWidth = R.range(0.8, 1.6);
        c.beginPath(); c.moveTo(x - rx * 1.2, yy + R.range(-2, 2)); c.quadraticCurveTo(x, yy + R.range(-4, 4), x + rx * 1.2, yy + R.range(-2, 2)); c.stroke();
      }
    }
    if (o.speck) speckle(c, R, x - rx, cy - ry, x + rx, y, o.speck, [rgba(o.dark, 0.25), rgba(o.lit, 0.25)], 1.4);
    c.fillStyle = lin(c, 0, y - ry * 0.6, 0, y + 2, [[0, rgba(o.dark, 0)], [1, rgba(o.dark, 0.75)]]);
    c.fillRect(x - rx * 1.4, y - ry * 1.2, rx * 2.8, ry * 1.2 + 4);
    if (o.rim) {
      c.strokeStyle = lin(c, x - o.lx * rx, cy + ry * 0.4, x + o.lx * rx, cy - ry, [[0, rgba(o.rim, 0)], [0.55, rgba(o.rim, 0)], [1, rgba(o.rim, o.rimA || 0.85)]]);
      c.lineWidth = Math.max(1.4, rx * 0.07); blob(c, pts); c.stroke();
    }
    c.restore();
  }
  function pebble(c, x, y, rx, ry, col, hi, sh) {
    shadowE(c, x + rx * 0.35, y + ry * 0.5, rx * 1.5, ry * 0.8, sh == null ? 0.28 : sh);
    c.fillStyle = col; ell(c, x, y, rx, ry); c.fill();
    c.fillStyle = hi; ell(c, x - rx * 0.22, y - ry * 0.35, rx * 0.55, ry * 0.42); c.fill();
  }
  function crystal(c, x, y, h, w, ang, lit, dark, edge) {
    c.save(); c.translate(x, y); c.rotate(ang);
    const sh = -h * 0.78;
    c.fillStyle = lit; poly(c, [[-w / 2, 0], [-w / 2, sh], [0, -h], [0, w * 0.12]]); c.fill();
    c.fillStyle = dark; poly(c, [[0, w * 0.12], [0, -h], [w / 2, sh], [w / 2, 0]]); c.fill();
    c.strokeStyle = edge; c.lineWidth = Math.max(0.6, w * 0.1);
    c.beginPath(); c.moveTo(0, w * 0.1); c.lineTo(0, -h); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.55)'; poly(c, [[-w * 0.36, sh * 0.2], [-w * 0.36, sh * 0.95], [-w * 0.18, sh * 1.02], [-w * 0.18, sh * 0.3]]); c.fill();
    c.restore();
  }
  function crystalCluster(c, R, x, y, s, lit, dark, edge, glowCol, ga) {
    if (glowCol) glow(c, x, y - 12 * s, 46 * s, glowCol, ga || 0.35);
    shadowE(c, x, y + 1, 20 * s, 5 * s, 0.3);
    const list = [];
    for (let k = 0; k < 7; k++) { const f = (k - 3) / 3; list.push({ dx: f * 12 * s + R.range(-2, 2) * s, h: (34 - Math.abs(f) * 18 + R.range(-4, 4)) * s, w: R.range(6, 9) * s, a: f * 0.55 + R.range(-0.12, 0.12) }); }
    list.sort((a, b) => a.h - b.h);
    for (const k of list) crystal(c, x + k.dx, y, k.h, k.w, k.a, lit, dark, edge);
  }
  function ammonite(c, x, y, r, rot, flat, ink, hi, a) {
    c.save(); c.translate(x, y); c.scale(1, flat); c.rotate(rot);
    const turns = 2.7, b = Math.log(1 / 0.12) / (turns * TAU), rr = (th) => r * Math.exp(-b * th);
    for (let pass = 0; pass < 2; pass++) {
      c.save(); if (!pass) c.translate(0.9, 1.1);
      c.strokeStyle = pass ? rgba(hi, a) : rgba(ink, a);
      c.lineWidth = r * 0.09;
      c.beginPath();
      for (let th = 0; th <= turns * TAU; th += 0.12) { const p = rr(th); if (th === 0) c.moveTo(p, 0); else c.lineTo(Math.cos(th) * p, Math.sin(th) * p); }
      c.stroke();
      c.lineWidth = r * 0.05;
      for (let th = 0; th < (turns - 1) * TAU; th += 0.34) {
        const r1 = rr(th), r0 = rr(th + TAU);
        c.beginPath(); c.moveTo(Math.cos(th) * r0, Math.sin(th) * r0); c.lineTo(Math.cos(th + 0.12) * r1, Math.sin(th + 0.12) * r1); c.stroke();
      }
      c.restore();
    }
    c.restore();
  }
  function cairn(c, R, x, y, s, col, hi) {
    shadowE(c, x + 3 * s, y + 1, 13 * s, 3.4 * s, 0.3);
    let yy = y;
    for (let k = 0; k < 5; k++) {
      const rx = (9.5 - k * 1.5) * s, ry = (3.4 - k * 0.32) * s, xx = x + R.range(-1.4, 1.4) * s;
      c.fillStyle = shade(col, R.range(-0.12, 0.08)); ell(c, xx, yy - ry, rx, ry); c.fill();
      c.fillStyle = rgba(hi, 0.45); ell(c, xx - rx * 0.2, yy - ry * 1.5, rx * 0.6, ry * 0.4); c.fill();
      yy -= ry * 1.75;
    }
  }
  function cracks(c, R, x, y, len, ang, depth, dark, light) {
    let px = x, py = y;
    const pts = [[px, py]];
    for (let s = 0; s < len; s += 6) { ang += R.range(-0.5, 0.5); px += Math.cos(ang) * 6; py += Math.sin(ang) * 6 * 0.45; pts.push([px, py]); }
    if (light) { c.save(); c.translate(0.8, 1); pline(c, pts); c.strokeStyle = light; c.lineWidth = 1; c.stroke(); c.restore(); }
    pline(c, pts); c.strokeStyle = dark; c.lineWidth = Math.max(0.6, depth * 0.8); c.stroke();
    if (depth > 1 && R() < 0.8) { const p = pts[R.int(1, pts.length - 1)]; cracks(c, R, p[0], p[1], len * 0.5, ang + R.range(0.7, 1.4) * (R() < 0.5 ? -1 : 1), depth - 1, dark, light); }
  }
  function bunting(c, x0, y0, x1, y1, sag, n, cols, s, rope) {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag, cx = 2 * mx - (x0 + x1) / 2, cy = 2 * my - (y0 + y1) / 2;
    c.strokeStyle = rope || 'rgba(60,34,30,0.75)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
    for (let i = 1; i < n; i++) {
      const p = qpt(x0, y0, cx, cy, x1, y1, i / n);
      c.fillStyle = cols[i % cols.length];
      poly(c, [[p[0] - s * 0.55, p[1]], [p[0] + s * 0.55, p[1]], [p[0], p[1] + s * 1.35]]); c.fill();
    }
    return [cx, cy];
  }
  function stake(c, x, y, s, ribbon) {
    shadowE(c, x + 3 * s, y, 4 * s, 1.5 * s, 0.3);
    c.strokeStyle = '#6a4630'; c.lineWidth = 1.6 * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 14 * s); c.stroke();
    c.fillStyle = ribbon; poly(c, [[x, y - 14 * s], [x + 7 * s, y - 12 * s], [x, y - 10 * s]]); c.fill();
  }
  function stoneBud(c, x, y, s, body, bloom) {
    shadowE(c, x + 2 * s, y, 9 * s, 2.6 * s, 0.3);
    c.fillStyle = body; ell(c, x, y - 5 * s, 7 * s, 5.5 * s); c.fill();
    c.fillStyle = shade(body, 0.2); ell(c, x - 4 * s, y - 4 * s, 4 * s, 4 * s); c.fill();
    c.fillStyle = shade(body, -0.15); ell(c, x + 4.5 * s, y - 3.5 * s, 3.6 * s, 3.4 * s); c.fill();
    c.strokeStyle = shade(body, -0.3); c.lineWidth = 0.8 * s;
    c.beginPath(); c.moveTo(x, y - 10 * s); c.lineTo(x, y - 1 * s); c.stroke();
    if (bloom) { c.fillStyle = bloom; ell(c, x + 1 * s, y - 10.5 * s, 2.4 * s, 1.8 * s); c.fill(); c.fillStyle = '#fff6d8'; ell(c, x + 1 * s, y - 10.8 * s, 0.9 * s, 0.7 * s); c.fill(); }
  }
  function tuft(c, R, x, y, s, col) {
    c.strokeStyle = col; c.lineWidth = 1 * s;
    for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.28 + R.range(-0.1, 0.1), l = R.range(6, 11) * s; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  }
  // Soft cloud built from many translucent ellipses (lit top, tinted underside).
  function streakCloud(c, R, x, y, len, thick, top, under, a) {
    for (let i = 0; i < 34; i++) {
      const f = R(), px = x + (f - 0.5) * len, env = 1 - Math.pow(Math.abs(f - 0.5) * 2, 2), py = y + R.range(-1, 1) * thick * 0.4 * env;
      const rx = R.range(len * 0.06, len * 0.16) * (0.4 + env), ry = R.range(thick * 0.25, thick * 0.55) * (0.5 + env * 0.6);
      c.fillStyle = rgba(under, a * 0.55); ell(c, px + 2, py + ry * 0.55, rx, ry * 0.8); c.fill();
      c.fillStyle = rgba(top, a * (0.5 + env * 0.5)); ell(c, px, py, rx, ry * 0.7); c.fill();
    }
  }
  function grain(c, R, x0, y0, x1, y1, n, light, dark) {
    for (let i = 0; i < n; i++) {
      const y = R.range(y0, y1), s = 0.5 + (y - y0) / (y1 - y0 + 1) * 1.3;
      c.fillStyle = R() < 0.5 ? light : dark; c.fillRect(R.range(x0, x1), y, s * R.range(0.8, 2.2), s * 0.8);
    }
  }
  function windStreaks(c, R, x0, y0, x1, y1, n, col) {
    for (let i = 0; i < n; i++) {
      const y = R.range(y0, y1), s = 0.4 + (y - y0) / (y1 - y0 + 1);
      c.fillStyle = col; ell(c, R.range(x0, x1), y, R.range(18, 60) * s, R.range(0.8, 1.8) * s); c.fill();
    }
  }
  function patches(c, R, x0, y0, x1, y1, n, light, dark) {
    for (let i = 0; i < n; i++) {
      const y = R.range(y0, y1), s = 0.4 + (y - y0) / (y1 - y0 + 1) * 1.2;
      c.fillStyle = R() < 0.5 ? light : dark; ell(c, R.range(x0, x1), y, R.range(30, 110) * s, R.range(5, 16) * s); c.fill();
    }
  }
  // Lantern on a post: small glowing cage.
  function lantern(c, x, y, s, glowCol) {
    glow(c, x, y, 26 * s, glowCol, 0.45);
    c.fillStyle = '#3a2424'; c.fillRect(x - 3.5 * s, y - 5 * s, 7 * s, 1.6 * s); c.fillRect(x - 3.5 * s, y + 4 * s, 7 * s, 1.6 * s);
    c.fillStyle = '#ffe9a8'; c.fillRect(x - 2.8 * s, y - 3.6 * s, 5.6 * s, 7.6 * s);
    c.strokeStyle = '#3a2424'; c.lineWidth = 0.8 * s; c.beginPath(); c.moveTo(x, y - 3.6 * s); c.lineTo(x, y + 4 * s); c.stroke();
  }

  // ==================================================================== 赭石营 canyon_0
  const CAMP = { sun: [712, 96], hz: 304, beacon: [628, 92], radio: [214, 194], fire: [338, 318], lights: [], neck: [616, 186] };
  function paintCamp(c) {
    const R = mk(50511), n = noise(50512), HZ = CAMP.hz, SX = CAMP.sun[0], SY = CAMP.sun[1];
    // ---- 1. sky
    c.fillStyle = lin(c, 0, 0, 0, HZ, [[0, '#2a6898'], [0.28, '#4f9cc0'], [0.56, '#a9d0c8'], [0.8, '#f0d4a6'], [1, '#f6c08a']]);
    c.fillRect(0, 0, W, HZ + 40);
    glow(c, SX, SY, 420, '#ffe6b0', 0.45);
    glow(c, SX, SY, 120, '#fff6de', 0.85);
    c.fillStyle = '#fffcf0'; ell(c, SX, SY, 22, 22); c.fill();
    ringedPlanet(c, 318, 118, 30, { c0: '#eee6f2', c1: '#aeb0d2', band: '#8f84b8', band2: '#f6ece6', ring: '#f8f0e2', night: '#4a5a96', tilt: -0.32, flat: 0.24, lx: 0.8, ly: -0.3, alpha: 0.62, seed: 9 });
    c.fillStyle = 'rgba(255,255,255,0.7)'; ell(c, 412, 76, 5, 5); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)'; ell(c, 412, 76, 9, 9); c.fill();
    streakCloud(c, R, 170, 76, 300, 14, '#fffaf0', '#f2c9a8', 0.22);
    streakCloud(c, R, 540, 150, 360, 12, '#fff6e8', '#f0b896', 0.2);
    streakCloud(c, R, 860, 58, 260, 10, '#fffaf0', '#f6d0b0', 0.2);
    streakCloud(c, R, 380, 196, 420, 8, '#fff2e0', '#f4b890', 0.16);
    // ---- 2. far mesas (heavy haze)
    const farCols = ['#d98f6a', '#e6a77e', '#cf8460', '#eab48a'], haze = '#f2cba6';
    const far = [[-30, 210, 46], [150, 180, 60], [330, 220, 40], [560, 160, 54], [700, 200, 66], [880, 240, 50], [1010, 160, 44]];
    for (const f of far) drawMesa(c, R, f[0], HZ + 2, f[1], f[2], { cols: farCols, haze, hz: 0.66, light: 1, shadow: '#9c7aa6', dark: '#7a3a30', rim: '#fff0d8', rimA: 0.35, baseHaze: 0.6 });
    farArch(c, 520, HZ + 1, 86, 54, mix('#d0866a', haze, 0.55), mix('#9c7aa6', haze, 0.5));
    // ---- 3. mid mesas
    const midCols = ['#c4683e', '#d9814f', '#b85c38', '#e09a62', '#cc7448', '#a9522f'], haze2 = '#efc09a';
    drawMesa(c, R, 470, HZ + 4, 250, 116, { cols: midCols, haze: haze2, hz: 0.38, light: 1, shadow: '#8a6aa0', dark: '#5a2418', rim: '#ffe6c0', rimA: 0.6, grooves: 18, capF: 0.62, baseHaze: 0.55 });
    drawMesa(c, R, 742, HZ + 4, 170, 78, { cols: midCols, haze: haze2, hz: 0.42, light: 1, shadow: '#8a6aa0', dark: '#5a2418', rim: '#ffe6c0', rimA: 0.5, grooves: 10, capF: 0.5, baseHaze: 0.55 });
    drawMesa(c, R, 250, HZ + 4, 210, 92, { cols: midCols, haze: haze2, hz: 0.45, light: 1, shadow: '#8a6aa0', dark: '#5a2418', rim: '#ffe6c0', rimA: 0.5, grooves: 12, capF: 0.55, baseHaze: 0.6 });
    // a slender far hoodoo spire pair
    hoodooSpire(c, R, 562, HZ + 2, 0.62, ['#cf8a62', '#e0a476', '#b87454'].map((k) => mix(k, haze2, 0.42)), mix('#8a6aa0', haze2, 0.4));
    hoodooSpire(c, R, 543, HZ + 2, 0.42, ['#cf8a62', '#e0a476', '#b87454'].map((k) => mix(k, haze2, 0.5)), mix('#8a6aa0', haze2, 0.45));
    hoodooSpire(c, R, 708, HZ + 2, 0.36, ['#cf8a62', '#e0a476', '#b87454'].map((k) => mix(k, haze2, 0.55)), mix('#8a6aa0', haze2, 0.5));
    // ---- 4. ground base
    const gTop = (x) => HZ + (fbm(n, x * 0.012, 3) - 0.5) * 5;
    c.beginPath(); c.moveTo(-10, H + 10);
    for (let x = -10; x <= W + 10; x += 8) c.lineTo(x, gTop(x));
    c.lineTo(W + 10, H + 10); c.closePath();
    c.fillStyle = lin(c, 0, HZ - 4, 0, H, [[0, '#efc79a'], [0.1, '#e6b98a'], [0.42, '#d9a676'], [1, '#c48d60']]);
    c.fill();
    c.fillStyle = lin(c, 0, HZ - 4, 0, HZ + 30, [[0, 'rgba(255,232,200,0.65)'], [1, 'rgba(255,232,200,0)']]);
    c.fillRect(0, HZ - 6, W, 40);
    patches(c, R, -40, HZ + 6, W + 40, H, 70, 'rgba(255,236,200,0.07)', 'rgba(120,60,40,0.05)');
    windStreaks(c, R, -40, HZ + 6, W + 40, H, 220, 'rgba(255,238,210,0.09)');
    grain(c, R, 0, HZ + 4, W, H, 5200, 'rgba(255,240,215,0.16)', 'rgba(110,56,34,0.12)');
    // shadow cast by the right cliff onto the basin floor (sun is up-right, so it falls towards the viewer-left)
    c.save(); c.globalCompositeOperation = 'multiply';
    c.fillStyle = lin(c, 960, 320, 760, 360, [[0, '#c4a8c0'], [0.7, '#e4d4dc'], [1, '#ffffff']]);
    poly(c, [[770, 318], [980, 300], [980, 400], [870, 372], [780, 336]]); c.fill();
    c.restore();
    // ---- 5. left cliff (sunlit inner face) with the survey scaffold
    leftCliffCamp(c, R);
    // ---- 6. right cliff (shadowed) with wind window and the slot that leads to 回声峡谷
    rightCliffCamp(c, R);
    // ---- 7. landmark: 悬灯石 balancing rock
    balancingRock(c, R, 616, HZ + 2);
    // ---- 8. the camp
    campProps(c, R);
    // ---- 9. ground details: paths, pad, tracks, fossils, pebbles, plants
    campGround(c, R, n);
    // ---- 10. foreground framing
    campForeground(c, R);
    // ---- 11. light grade
    c.save(); c.globalCompositeOperation = 'screen';
    glow(c, SX, SY, 700, '#ffcf8a', 0.14);
    c.restore();
    c.fillStyle = radg(c, W / 2, H * 0.42, 380, 720, [[0, 'rgba(60,24,30,0)'], [1, 'rgba(60,24,30,0.32)']]);
    c.fillRect(0, 0, W, H);
  }

  function ringedPlanet(c, x, y, r, o) {
    c.save(); c.globalAlpha = o.alpha || 1;
    const ring = (a0, a1) => {
      c.save(); c.translate(x, y); c.rotate(o.tilt);
      for (const k of [[2.0, r * 0.14, 0.42], [2.3, r * 0.06, 0.26], [1.68, r * 0.05, 0.3]]) {
        c.strokeStyle = rgba(o.ring, k[2]); c.lineWidth = k[1];
        c.beginPath(); c.ellipse(0, 0, r * k[0], r * k[0] * o.flat, 0, a0, a1); c.stroke();
      }
      c.restore();
    };
    ring(Math.PI, TAU);
    c.save(); ell(c, x, y, r, r); c.clip();
    c.fillStyle = radg(c, x, y, 0, r * 1.1, [[0, o.c0], [1, o.c1]], x + o.lx * r * 0.45, y + o.ly * r * 0.45);
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.save(); c.translate(x, y); c.rotate(o.tilt);
    const Rb = mk(o.seed || 7);
    for (let i = 0; i < 11; i++) { c.fillStyle = rgba(Rb() < 0.5 ? o.band : o.band2, Rb.range(0.08, 0.24)); c.fillRect(-r * 1.3, -r + Rb() * 2 * r, r * 2.6, Rb.range(r * 0.03, r * 0.14)); }
    c.restore();
    const tx = x + o.lx * r * 0.7, ty = y + o.ly * r * 0.7;
    c.fillStyle = radg(c, tx, ty, r * 0.6, r * 2.0, [[0, rgba(o.night, 0)], [0.45, rgba(o.night, 0.2)], [1, rgba(o.night, 0.8)]]);
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore();
    ring(0, Math.PI);
    c.restore();
  }
  function farArch(c, x, by, w, h, col, sh) {
    c.save();
    c.beginPath();
    c.moveTo(x - w / 2, by); c.lineTo(x - w / 2 + 4, by - h * 0.7); c.quadraticCurveTo(x - w * 0.4, by - h, x - w * 0.05, by - h * 1.02);
    c.quadraticCurveTo(x + w * 0.38, by - h * 0.98, x + w / 2 - 3, by - h * 0.66); c.lineTo(x + w / 2, by); c.closePath();
    c.moveTo(x - w * 0.3, by); c.quadraticCurveTo(x - w * 0.32, by - h * 0.7, x - w * 0.02, by - h * 0.74); c.quadraticCurveTo(x + w * 0.3, by - h * 0.72, x + w * 0.3, by); c.closePath();
    c.fillStyle = col; c.fill('evenodd');
    c.clip('evenodd');
    c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [[0, rgba(sh, 0.5)], [0.5, rgba(sh, 0)], [1, 'rgba(255,240,220,0.12)']]);
    c.fillRect(x - w, by - h * 1.2, w * 2, h * 1.3);
    c.strokeStyle = 'rgba(255,240,220,0.22)'; c.lineWidth = 1;
    for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(x - w / 2, by - h * k / 5); c.lineTo(x + w / 2, by - h * k / 5 - 1); c.stroke(); }
    c.restore();
  }
  function hoodooSpire(c, R, x, by, s, cols, sh) {
    // a slender eroded column with bulging hard layers and a dark caprock
    const h = 120 * s, L = [], Rr = [];
    for (let i = 0; i <= 12; i++) {
      const f = i / 12, y = by - f * h, w = (13 - f * 6) * s + Math.sin(f * 15 + x) * 3 * s;
      L.push([x - w, y]); Rr.push([x + w * 0.9, y]);
    }
    const pts = L.concat(Rr.reverse());
    c.save(); poly(c, pts); c.clip();
    strata(c, { x0: x - 20 * s, x1: x + 20 * s, y0: by - h - 4, y1: by + 2, cols, hMin: 4 * s, hMax: 9 * s, wob: 0.6, seed: R.int(1, 1e8), dark: rgba(sh, 0.35) });
    c.fillStyle = lin(c, x - 14 * s, 0, x + 12 * s, 0, [[0, rgba(sh, 0.55)], [0.55, rgba(sh, 0)], [1, 'rgba(255,240,220,0.18)']]); c.fillRect(x - 20 * s, by - h - 4, 40 * s, h + 8);
    c.restore();
    const cy = by - h - 3 * s;
    c.fillStyle = mix(cols[2], sh, 0.3); ell(c, x + 1 * s, cy, 15 * s, 5.5 * s); c.fill();
    c.fillStyle = 'rgba(255,240,220,0.35)'; ell(c, x + 4 * s, cy - 2.6 * s, 9 * s, 2 * s); c.fill();
  }

  function leftCliffCamp(c, R) {
    const P = [[-20, 318], [-20, 44], [30, 42], [58, 50], [80, 47], [96, 62], [98, 90], [124, 96], [132, 136], [158, 142], [166, 172], [190, 184], [194, 226], [212, 236], [220, 278], [246, 296], [262, 312], [230, 318]];
    const cols = ['#b85a33', '#d8783f', '#e8975a', '#c56a3c', '#f1b273', '#a24c2e', '#dd8650', '#c76f45'];
    c.save(); poly(c, P); c.clip();
    strata(c, { x0: -20, x1: 270, y0: 40, y1: 320, cols, hMin: 7, hMax: 20, wob: 4, tilt: 0.05, seed: 7311, dark: 'rgba(80,30,20,0.35)', light: 'rgba(255,220,170,0.22)', fine: 3 });
    // stepped ledges: shadow under each step, light on each ledge top
    for (const yy of [62, 96, 142, 184, 236, 296]) {
      c.fillStyle = lin(c, 0, yy, 0, yy + 16, [[0, 'rgba(70,24,40,0.32)'], [1, 'rgba(70,24,40,0)']]); c.fillRect(-20, yy, 300, 16);
    }
    grooves(c, R, { n: 34, x0: 0, x1: 230, yTop: (x) => (x < 96 ? 50 : x < 132 ? 96 : x < 166 ? 142 : x < 194 ? 184 : 236), lenMin: 30, lenMax: 110, wMin: 1, wMax: 3, dark: 'rgba(80,30,24,0.28)', light: 'rgba(255,224,180,0.25)' });
    speckle(c, R, -20, 40, 270, 320, 1600, ['rgba(90,36,24,0.25)', 'rgba(255,230,190,0.22)'], 1.5);
    // embedded fossil shells and a crystal seam
    ammonite(c, 52, 158, 11, 0.4, 1, '#5a2418', '#ffd9a8', 0.5);
    ammonite(c, 150, 212, 7, 1.1, 1, '#5a2418', '#ffd9a8', 0.45);
    ammonite(c, 34, 262, 8, 2.1, 1, '#5a2418', '#ffd9a8', 0.45);
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = lin(c, -20, 0, 240, 0, [[0, '#b296b4'], [0.5, '#e8d6dc'], [1, '#ffffff']]); c.fillRect(-20, 40, 290, 290);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = lin(c, 0, 250, 0, 320, [[0, 'rgba(255,214,160,0)'], [1, 'rgba(255,214,160,0.35)']]); c.fillRect(-20, 250, 290, 70);
    c.restore();
    // sunlit rim along the right-facing edges
    c.strokeStyle = 'rgba(255,236,196,0.8)'; c.lineWidth = 2;
    pline(c, P.slice(1, 17)); c.stroke();
    // talus apron
    for (let i = 0; i < 26; i++) { const x = R.range(-10, 270), y = R.range(300, 318), s = R.range(0.5, 1.1); pebble(c, x, y, 6 * s, 3.4 * s, R.pick(['#b86a42', '#c87a4c', '#9a5434']), 'rgba(255,220,170,0.5)', 0.3); }
    // scaffold: deck, poles, ladder, mast with crane
    const wood = '#6e4630', wood2 = '#a8744a';
    shadowE(c, 120, 316, 70, 6, 0.3);
    c.strokeStyle = wood; c.lineWidth = 3;
    for (const x of [72, 118, 168]) { c.beginPath(); c.moveTo(x, 236); c.lineTo(x + 2, 316); c.stroke(); }
    c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(72, 250); c.lineTo(118, 300); c.moveTo(118, 250); c.lineTo(72, 300); c.moveTo(118, 250); c.lineTo(168, 300); c.moveTo(168, 250); c.lineTo(118, 300); c.stroke();
    c.fillStyle = wood2; c.fillRect(62, 230, 116, 6); c.fillStyle = wood; c.fillRect(62, 236, 116, 3);
    c.strokeStyle = wood; c.lineWidth = 1.4; c.beginPath(); c.moveTo(64, 230); c.lineTo(64, 216); c.lineTo(176, 216); c.lineTo(176, 230); c.stroke();
    for (let x = 76; x < 176; x += 14) { c.beginPath(); c.moveTo(x, 216); c.lineTo(x, 230); c.stroke(); }
    // ladder down to the ground
    c.lineWidth = 2; c.beginPath(); c.moveTo(186, 232); c.lineTo(196, 316); c.moveTo(196, 232); c.lineTo(206, 316); c.stroke();
    c.lineWidth = 1.4; for (let y = 240; y < 316; y += 10) { const f = (y - 232) / 84; c.beginPath(); c.moveTo(186 + f * 10, y); c.lineTo(196 + f * 10, y); c.stroke(); }
    // mast + crane boom + hanging crate
    c.strokeStyle = wood; c.lineWidth = 3; c.beginPath(); c.moveTo(150, 230); c.lineTo(150, 160); c.stroke();
    c.lineWidth = 2.4; c.beginPath(); c.moveTo(150, 166); c.lineTo(222, 174); c.stroke();
    c.lineWidth = 1; c.beginPath(); c.moveTo(150, 160); c.lineTo(222, 174); c.moveTo(150, 200); c.lineTo(190, 171); c.stroke();
    c.strokeStyle = 'rgba(50,30,24,0.8)'; c.beginPath(); c.moveTo(220, 174); c.lineTo(220, 218); c.stroke();
    crate(c, 220, 236, 0.85, '#b07a48');
    c.fillStyle = '#3aa596'; poly(c, [[150, 160], [168, 164], [150, 170]]); c.fill();
    lantern(c, 140, 186, 1, '#ffd27a');
    // sacks and barrels on the deck
    c.fillStyle = '#d8c09a'; ell(c, 88, 224, 9, 7); c.fill(); c.fillStyle = '#c4a880'; ell(c, 102, 226, 8, 5); c.fill();
    barrel(c, 128, 230, 0.8, '#4f8f8a');
    // pennant line from the deck to the camp flagpole (drawn later from the pole) — anchor kept at (176,216)
  }
  function crate(c, x, y, s, col) {
    const w = 22 * s, h = 17 * s, d = 8 * s;
    shadowE(c, x + 4 * s, y + 1, w * 0.8, 4 * s, 0.25);
    c.fillStyle = shade(col, -0.08); c.fillRect(x - w / 2, y - h, w, h);
    c.fillStyle = shade(col, 0.1); poly(c, [[x + w / 2, y], [x + w / 2, y - h], [x + w / 2 + d, y - h - d * 0.5], [x + w / 2 + d, y - d * 0.5]]); c.fill();
    c.fillStyle = shade(col, 0.26); poly(c, [[x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2 + d, y - h - d * 0.5], [x - w / 2 + d, y - h - d * 0.5]]); c.fill();
    c.strokeStyle = rgba(shade(col, -0.45), 0.7); c.lineWidth = 0.9 * s;
    c.strokeRect(x - w / 2, y - h, w, h);
    c.beginPath(); c.moveTo(x - w / 2, y - h / 2); c.lineTo(x + w / 2, y - h / 2); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y - h); c.stroke();
  }
  function barrel(c, x, y, s, col) {
    const w = 14 * s, h = 18 * s;
    shadowE(c, x + 3 * s, y + 1, w * 0.8, 3 * s, 0.25);
    c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [[0, shade(col, -0.25)], [0.65, shade(col, 0.15)], [1, shade(col, -0.1)]]);
    c.fillRect(x - w / 2, y - h, w, h);
    c.fillStyle = shade(col, 0.3); ell(c, x, y - h, w / 2, w * 0.18); c.fill();
    c.strokeStyle = 'rgba(40,30,30,0.6)'; c.lineWidth = 1.2 * s;
    for (const f of [0.22, 0.78]) { c.beginPath(); c.moveTo(x - w / 2, y - h * f); c.lineTo(x + w / 2, y - h * f); c.stroke(); }
  }

  function rightCliffCamp(c, R) {
    const P = [[980, 318], [980, 40], [868, 40], [850, 64], [838, 110], [856, 122], [846, 170], [826, 186], [822, 232], [806, 250], [800, 292], [786, 312], [800, 320]];
    const cols = ['#a65a40', '#bd6c4a', '#94503c', '#c97a52', '#b2614a', '#8a4636', '#c27250'];
    c.save(); poly(c, P); c.clip();
    strata(c, { x0: 780, x1: 980, y0: 40, y1: 330, cols, hMin: 8, hMax: 22, wob: 4, tilt: -0.04, seed: 7341, dark: 'rgba(50,20,30,0.38)', light: 'rgba(255,200,170,0.12)', fine: 3 });
    grooves(c, R, { n: 22, x0: 820, x1: 980, yTop: () => 60, drop: 200, lenMin: 40, lenMax: 140, wMin: 1, wMax: 3, dark: 'rgba(40,16,30,0.3)', light: 'rgba(255,200,170,0.12)', lx: -1.6 });
    speckle(c, R, 780, 40, 980, 330, 1100, ['rgba(40,20,30,0.25)', 'rgba(255,220,200,0.14)'], 1.5);
    ammonite(c, 930, 248, 10, 0.7, 1, '#3a1a24', '#f0c0a0', 0.4);
    // cool shadow over the whole face (it faces away from the sun), warm bounce at the foot
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = lin(c, 780, 0, 980, 0, [[0, '#8e7aa8'], [0.25, '#9c84ae'], [1, '#b49cc0']]); c.fillRect(780, 40, 200, 290);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = lin(c, 0, 230, 0, 320, [[0, 'rgba(255,170,120,0)'], [1, 'rgba(255,170,120,0.28)']]); c.fillRect(780, 230, 200, 90);
    // wind-carved window: the rock's thickness shows as an inner wall, sky beyond
    const wx = 916, wy = 138;
    c.fillStyle = '#5a3444'; ell(c, wx, wy, 19, 28, -0.15); c.fill();
    c.save(); ell(c, wx + 3, wy + 1, 14, 23, -0.15); c.clip();
    c.fillStyle = lin(c, 0, wy - 24, 0, wy + 24, [[0, '#78b4c8'], [1, '#d6dcc4']]); c.fillRect(wx - 20, wy - 30, 40, 60);
    c.restore();
    c.strokeStyle = 'rgba(255,200,160,0.6)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(wx + 3, wy + 1, 14, 23, -0.15, -1.2, 1.1); c.stroke();
    c.strokeStyle = 'rgba(30,10,24,0.5)'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(wx, wy, 19, 28, -0.15, 1.9, 4.2); c.stroke();
    // the slot leading deeper (path to 回声峡谷): a jagged cleft with cool light seeping from the far side
    const slot = [[862, 322], [866, 296], [872, 286], [870, 262], [878, 246], [880, 222], [887, 206], [893, 222], [896, 244], [904, 258], [903, 284], [912, 298], [918, 322]];
    c.fillStyle = lin(c, 0, 206, 0, 322, [[0, '#1e1430'], [0.6, '#2e2040'], [1, '#3e2c4a']]); poly(c, slot); c.fill();
    c.save(); poly(c, slot); c.clip();
    c.fillStyle = lin(c, 0, 230, 0, 322, [[0, 'rgba(140,190,230,0)'], [1, 'rgba(140,190,230,0.35)']]);
    poly(c, [[880, 322], [886, 250], [890, 236], [894, 252], [900, 322]]); c.fill();
    c.restore();
    c.strokeStyle = 'rgba(255,190,150,0.5)'; c.lineWidth = 1.4; pline(c, slot.slice(0, 7)); c.stroke();
    c.restore();
    c.strokeStyle = 'rgba(255,190,150,0.35)'; c.lineWidth = 1.6; pline(c, P.slice(3, 12)); c.stroke();
    const wood = '#5a3a2a';
    c.strokeStyle = wood; c.lineWidth = 3;
    c.beginPath(); c.moveTo(866, 320); c.lineTo(868, 262); c.moveTo(918, 320); c.lineTo(916, 262); c.stroke();
    c.lineWidth = 4; c.beginPath(); c.moveTo(860, 264); c.lineTo(924, 260); c.stroke();
    lantern(c, 914, 274, 0.9, '#ffd27a');
    bunting(c, 862, 264, 822, 236, 8, 5, ['#3aa596', '#f2c14e', '#ef7d57'], 5);
    for (let i = 0; i < 18; i++) { const x = R.range(780, 960), y = R.range(304, 320), s = R.range(0.5, 1.1); pebble(c, x, y, 6 * s, 3.2 * s, R.pick(['#7a4a44', '#8a5448', '#6a3e3e']), 'rgba(255,200,170,0.3)', 0.3); }
  }

  function balancingRock(c, R, x, by) {
    // long soft shadow on the ground (sun up-right → shadow down-left)
    c.save(); c.globalCompositeOperation = 'multiply';
    c.fillStyle = lin(c, x, by, x - 220, by + 70, [[0, '#c2a2b4'], [0.8, '#e6d6dc'], [1, '#ffffff']]);
    blob(c, [[x - 30, by + 2], [x + 26, by + 2], [x - 120, by + 44], [x - 214, by + 64], [x - 262, by + 60], [x - 190, by + 40]]); c.fill();
    c.restore();
    // pedestal (eroded spire, strata, narrowing neck)
    const L = [], Rr = [];
    const nk = noise(8121);
    for (let i = 0; i <= 14; i++) {
      const f = i / 14, y = by - f * (by - 182);
      const w = lerp(40, 9, Math.pow(f, 0.8)) + Math.sin(f * 9) * 4 * (1 - f) + (nk(f * 6) - 0.5) * 6;
      L.push([x - w + (1 - f) * 2, y]); Rr.push([x + w * 0.92, y]);
    }
    const ped = L.concat(Rr.reverse());
    c.save(); poly(c, ped); c.clip();
    strata(c, { x0: x - 60, x1: x + 60, y0: 176, y1: by + 4, cols: ['#c46a3e', '#dc8a52', '#b25a36', '#e8a266', '#cf7646'], hMin: 6, hMax: 13, wob: 1.6, tilt: 0.02, seed: 8131, dark: 'rgba(70,26,20,0.35)', light: 'rgba(255,220,180,0.25)' });
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = lin(c, x - 40, 0, x + 34, 0, [[0, '#9c80a8'], [0.45, '#e0ccd4'], [0.7, '#ffffff'], [1, '#f0e0e0']]); c.fillRect(x - 60, 170, 120, 140);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = lin(c, x + 10, 0, x + 40, 0, [[0, 'rgba(255,230,190,0)'], [1, 'rgba(255,230,190,0.35)']]); c.fillRect(x, 170, 60, 140);
    c.restore();
    // capstone
    const cx = x + 4, cy = 144, rx = 78, ry = 34, pts = [];
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, k = 1 + (nk(i * 0.9 + 3) - 0.5) * 0.26; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k * (Math.sin(a) > 0 ? 1.1 : 0.92)]); }
    c.save(); c.translate(cx, cy); c.rotate(-0.07); c.translate(-cx, -cy);
    shadowE(c, cx, 186, 30, 6, 0.4);
    blob(c, pts); c.save(); c.clip();
    strata(c, { x0: cx - 90, x1: cx + 90, y0: cy - 40, y1: cy + 40, cols: ['#d07a48', '#e6955c', '#bf6a40', '#f0b070', '#d8844e', '#a8583a'], hMin: 5, hMax: 11, wob: 2.4, tilt: 0.04, seed: 8143, dark: 'rgba(80,30,24,0.32)', light: 'rgba(255,224,184,0.25)', fine: 2 });
    speckle(c, R, cx - rx, cy - ry, cx + rx, cy + ry, 500, ['rgba(80,34,24,0.25)', 'rgba(255,230,200,0.25)'], 1.5);
    c.fillStyle = radg(c, cx + 30, cy - 20, 10, 110, [[0, 'rgba(255,240,210,0.35)'], [1, 'rgba(255,240,210,0)']]); c.fillRect(cx - rx, cy - ry - 4, rx * 2, ry * 2 + 8);
    // weathered top plane and vertical joints
    c.fillStyle = 'rgba(255,236,206,0.22)'; ell(c, cx + 8, cy - ry * 0.62, rx * 0.82, ry * 0.36); c.fill();
    c.strokeStyle = 'rgba(70,26,24,0.4)'; c.lineWidth = 1.2;
    for (const jx of [-44, -12, 22, 50]) { c.beginPath(); c.moveTo(cx + jx, cy - ry); c.lineTo(cx + jx + 3, cy - ry * 0.2); c.lineTo(cx + jx + 1, cy + ry * 0.5); c.stroke(); }
    c.strokeStyle = 'rgba(255,230,196,0.25)'; c.lineWidth = 1;
    for (const jx of [-42, -10, 24, 52]) { c.beginPath(); c.moveTo(cx + jx, cy - ry); c.lineTo(cx + jx + 3, cy - ry * 0.2); c.stroke(); }
    c.fillStyle = lin(c, 0, cy, 0, cy + ry + 4, [[0, 'rgba(70,30,60,0)'], [1, 'rgba(70,30,60,0.6)']]); c.fillRect(cx - rx - 4, cy, rx * 2 + 8, ry + 8);
    c.fillStyle = lin(c, cx - rx, 0, cx, 0, [[0, 'rgba(80,50,100,0.35)'], [1, 'rgba(80,50,100,0)']]); c.fillRect(cx - rx - 4, cy - ry - 4, rx, ry * 2 + 8);
    c.restore();
    c.strokeStyle = lin(c, cx - rx, cy + ry, cx + rx * 0.6, cy - ry, [[0, 'rgba(255,236,200,0)'], [0.55, 'rgba(255,236,200,0.2)'], [1, 'rgba(255,240,210,0.95)']]);
    c.lineWidth = 2.4; blob(c, pts); c.stroke();
    c.restore();
    // beacon tripod with lamp and pennant
    const bx = CAMP.beacon[0], byy = CAMP.beacon[1];
    c.strokeStyle = '#4a3028'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(bx - 10, 116); c.lineTo(bx, byy + 4); c.lineTo(bx + 10, 114); c.moveTo(bx, byy + 4); c.lineTo(bx + 1, 117); c.stroke();
    c.lineWidth = 1.6; c.beginPath(); c.moveTo(bx, byy + 2); c.lineTo(bx, byy - 26); c.stroke();
    c.fillStyle = '#3aa596'; poly(c, [[bx, byy - 26], [bx + 20, byy - 21], [bx, byy - 15]]); c.fill();
    c.fillStyle = '#f2c14e'; ell(c, bx + 7, byy - 21, 2.4, 2.4); c.fill();
    c.fillStyle = '#2f3a4a'; c.fillRect(bx - 5, byy - 6, 10, 9);
    c.fillStyle = '#fff2b0'; c.fillRect(bx - 3.5, byy - 4.5, 7, 6);
    // guy ropes from the capstone to ground anchors, with little survey flags
    bunting(c, x - 58, 160, x - 104, by + 1, 10, 6, ['#ef7d57', '#f2c14e', '#3aa596'], 4.4);
    bunting(c, x + 70, 150, x + 120, by + 1, 12, 6, ['#3aa596', '#f2c14e', '#ef7d57'], 4.4);
    cairn(c, R, x - 104, by + 3, 0.7, '#c47a50', '#ffe0b8');
    cairn(c, R, x + 120, by + 3, 0.65, '#c47a50', '#ffe0b8');
    // rubble at the base
    for (let i = 0; i < 12; i++) { const px = x + R.range(-60, 60), py = by + R.range(-2, 8), s = R.range(0.5, 1.2); pebble(c, px, py, 7 * s, 3.6 * s, R.pick(['#c07046', '#a85c3a', '#d08452']), 'rgba(255,224,184,0.5)', 0.3); }
  }

  function tent(c, x, y, w, h, o) {
    const apex = [x - w * 0.25, y - h], back = w * 0.62, rise = h * 0.1;
    const apexB = [apex[0] + back, apex[1] - rise], bR = [x + back, y - rise];
    shadowE(c, x + back * 0.2, y + 2, w * 0.85, 7, 0.32);
    c.fillStyle = o.side; poly(c, [apex, apexB, bR, [x, y]]); c.fill();
    c.strokeStyle = o.stripe; c.lineWidth = 3.2;
    for (let k = 1; k <= 3; k++) { const t = k / 4, a = [lerp(apex[0], apexB[0], t), lerp(apex[1], apexB[1], t)], b = [lerp(x, bR[0], t), lerp(y, bR[1], t)]; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    c.fillStyle = lin(c, x - w * 0.5, 0, x, 0, [[0, shade(o.front, -0.18)], [1, o.front]]); poly(c, [[x - w * 0.5, y], apex, [x, y]]); c.fill();
    c.fillStyle = o.door; poly(c, [[x - w * 0.36, y], [x - w * 0.25, y - h * 0.62], [x - w * 0.14, y]]); c.fill();
    c.strokeStyle = 'rgba(60,34,30,0.45)'; c.lineWidth = 1; poly(c, [[x - w * 0.5, y], apex, apexB, bR, [x, y]]); c.stroke();
    c.strokeStyle = 'rgba(255,250,235,0.7)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(apex[0], apex[1]); c.lineTo(apexB[0], apexB[1]); c.stroke();
    c.strokeStyle = 'rgba(60,40,30,0.55)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(apex[0], apex[1]); c.lineTo(x - w * 0.72, y + 3); c.moveTo(apexB[0], apexB[1]); c.lineTo(bR[0] + 16, y + 1); c.stroke();
  }
  function campProps(c, R) {
    const wood = '#6a4430';
    // radio mast with dish
    const rx = CAMP.radio[0], ry = CAMP.radio[1];
    shadowE(c, rx, 312, 14, 3, 0.3);
    c.strokeStyle = '#4a4a58'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(rx - 7, 312); c.lineTo(rx, ry); c.lineTo(rx + 7, 312); c.stroke();
    c.lineWidth = 0.8;
    for (let y = 300; y > ry + 10; y -= 12) { const f = (312 - y) / (312 - ry), w = 7 * (1 - f); c.beginPath(); c.moveTo(rx - w, y); c.lineTo(rx + w * 0.8, y - 12); c.stroke(); }
    c.fillStyle = '#d8dce6'; c.beginPath(); c.ellipse(rx + 6, 238, 11, 5, -0.7, 0, TAU); c.fill();
    c.strokeStyle = '#8a90a0'; c.lineWidth = 1; c.stroke();
    c.strokeStyle = '#4a4a58'; c.beginPath(); c.moveTo(rx + 6, 238); c.lineTo(rx + 13, 230); c.stroke();
    // tents
    tent(c, 268, 312, 70, 44, { side: '#f3e6c8', front: '#e2d2b0', stripe: '#3aa596', door: '#5a4034' });
    tent(c, 404, 314, 58, 36, { side: '#f2c35a', front: '#dcaa44', stripe: '#fff1c8', door: '#5a3a2c' });
    // flagpole with the expedition banner (firefly emblem)
    c.strokeStyle = '#ece4d4'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(318, 314); c.lineTo(318, 226); c.stroke();
    c.fillStyle = '#2e8f86'; poly(c, [[319, 228], [352, 232], [350, 252], [319, 250]]); c.fill();
    c.fillStyle = '#f2c14e'; ell(c, 334, 240, 4, 4); c.fill();
    c.fillStyle = 'rgba(255,240,170,0.5)'; ell(c, 334, 240, 7, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(319, 230); c.lineTo(351, 234); c.stroke();
    // campfire ring
    const fx = CAMP.fire[0], fy = CAMP.fire[1];
    shadowE(c, fx, fy + 1, 13, 3.5, 0.35);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; pebble(c, fx + Math.cos(a) * 9, fy + Math.sin(a) * 3, 2.6, 1.8, '#8a6a5a', 'rgba(255,230,200,0.5)', 0.1); }
    c.fillStyle = '#3a2420'; ell(c, fx, fy, 6, 2); c.fill();
    // crates, barrels, sacks
    crate(c, 440, 316, 0.9, '#b07a48'); crate(c, 458, 318, 0.75, '#9c6a3e'); crate(c, 446, 301, 0.7, '#c08a54');
    barrel(c, 248, 316, 0.8, '#4f8f8a'); barrel(c, 236, 318, 0.7, '#c46a44');
    // map table
    c.fillStyle = '#7a5038'; c.fillRect(352, 302, 22, 3); c.fillRect(354, 305, 2, 10); c.fillRect(370, 305, 2, 10);
    c.fillStyle = '#f0e4c4'; c.fillRect(354, 300, 16, 3);
    // drill derrick
    derrick(c, 494, 318, 124, 42, '#5a3e34', '#c8a080');
    // string lights: derrick → flagpole → scaffold mast
    CAMP.lights = [];
    const lightsLine = (x0, y0, x1, y1, sag, nB) => {
      const ctrl = bunting(c, x0, y0, x1, y1, sag, 1, ['#000'], 0, 'rgba(50,30,30,0.6)');
      for (let i = 1; i < nB; i++) { const p = qpt(x0, y0, ctrl[0], ctrl[1], x1, y1, i / nB); CAMP.lights.push([p[0], p[1] + 2]); c.fillStyle = '#ffe9a0'; ell(c, p[0], p[1] + 2, 1.8, 2.2); c.fill(); }
    };
    lightsLine(494, 200, 318, 228, 18, 9);
    lightsLine(318, 228, 152, 164, 22, 8);
    // pennant from the right tent to the derrick
    bunting(c, 430, 282, 480, 230, 10, 6, ['#ef7d57', '#f2c14e', '#3aa596'], 4.6);
  }
  function derrick(c, x, y, h, w, col, hi) {
    const tw = w * 0.2, yt = y - h;
    shadowE(c, x - 10, y + 1, w * 0.9, 5, 0.32);
    const at = (f, s) => [x + s * lerp(w / 2, tw / 2, f), y - h * f];
    c.strokeStyle = col; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - tw / 2, yt); c.moveTo(x + w / 2, y); c.lineTo(x + tw / 2, yt); c.stroke();
    c.lineWidth = 1;
    for (let k = 0; k < 7; k++) {
      const f0 = k / 7, f1 = (k + 1) / 7, a = at(f0, -1), b = at(f0, 1), a1 = at(f1, -1), b1 = at(f1, 1);
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.moveTo(a[0], a[1]); c.lineTo(b1[0], b1[1]); c.moveTo(b[0], b[1]); c.lineTo(a1[0], a1[1]); c.stroke();
    }
    c.strokeStyle = hi; c.lineWidth = 1; c.beginPath(); c.moveTo(x + w / 2 - 1, y); c.lineTo(x + tw / 2 - 0.5, yt); c.stroke();
    c.fillStyle = col; c.fillRect(x - tw, yt - 4, tw * 2, 4);
    c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.arc(x, yt - 8, 5, 0, TAU); c.stroke();
    c.lineWidth = 1; c.beginPath(); c.moveTo(x + 5, yt - 8); c.lineTo(x + 3, y - 36); c.stroke();
    c.fillStyle = '#7a8090'; c.fillRect(x - 1, y - 38, 8, 12);
    c.fillStyle = '#e8b84a'; c.fillRect(x - 10, y - 10, 20, 10);
    c.fillStyle = '#4a3a34'; c.fillRect(x - 10, y - 10, 20, 2);
  }

  const CAMP_PATH = [[-20, 456], [70, 452], [190, 462], [330, 450], [470, 434], [610, 436], [760, 448], [890, 452], [990, 452]];
  function campGround(c, R, n) {
    const P = CAMP_PATH;
    // branch paths: to the camp, to the slot, to the landmark
    const branches = [
      [[322, 452], [316, 410], [326, 364], [340, 326], [346, 314]],
      [[790, 448], [830, 410], [866, 360], [888, 326], [892, 318]],
      [[600, 436], [604, 392], [612, 350], [616, 316]],
    ];
    const drawPath = (pts, w) => {
      c.strokeStyle = 'rgba(120,64,40,0.08)'; c.lineWidth = w + 12; smoothLine(c, pts); c.stroke();
      c.strokeStyle = 'rgba(246,214,170,0.42)'; c.lineWidth = w; smoothLine(c, pts); c.stroke();
      c.strokeStyle = 'rgba(250,228,192,0.26)'; c.lineWidth = w * 0.5; smoothLine(c, pts); c.stroke();
    };
    for (const b of branches) drawPath(b, 14);
    drawPath(P, 34);
    // cart tracks + footprints on the main path
    for (const off of [-7, 7]) { c.strokeStyle = 'rgba(130,74,46,0.16)'; c.lineWidth = 1.6; smoothLine(c, P.map((p) => [p[0], p[1] + off])); c.stroke(); }
    for (let x = 120; x < 860; x += 13) { const y = interpY(P, x) + (Math.floor(x / 13) % 2 ? 2.5 : -2.5); c.fillStyle = 'rgba(120,66,40,0.14)'; ell(c, x, y, 2.6, 1.2); c.fill(); }
    // landing pad markings around the ship portal
    c.save(); c.translate(70, 452);
    c.strokeStyle = 'rgba(255,248,230,0.3)'; c.lineWidth = 3; ell(c, 0, 0, 70, 20); c.stroke();
    c.setLineDash([8, 7]); c.strokeStyle = 'rgba(58,165,150,0.35)'; c.lineWidth = 2; ell(c, 0, 0, 52, 14.5); c.stroke(); c.setLineDash([]);
    c.fillStyle = 'rgba(242,193,78,0.35)';
    for (const s of [-1, 1]) poly(c, [[s * 80, -3], [s * 92, 0], [s * 80, 3], [s * 84, 0]]);
    c.fill();
    c.restore();
    for (const p of [[8, 448], [132, 448]]) { c.fillStyle = '#5a5a66'; c.fillRect(p[0] - 2, p[1] - 7, 4, 7); c.fillStyle = '#7ff0e0'; ell(c, p[0], p[1] - 8, 2.2, 2.2); c.fill(); }
    // cracked ground patches
    for (const p of [[520, 528, 2], [170, 376, 2], [806, 556, 2], [690, 382, 1]]) {
      for (let k = 0; k < 4; k++) cracks(c, R, p[0] + R.range(-40, 40), p[1] + R.range(-10, 10), R.range(24, 56), R.range(0, TAU), p[2], 'rgba(120,60,36,0.15)', 'rgba(255,236,200,0.08)');
    }
    // embedded fossils
    ammonite(c, 420, 562, 14, 0.5, 0.5, '#7a4428', '#ffe6c0', 0.32);
    ammonite(c, 704, 352, 8, 1.4, 0.5, '#7a4428', '#ffe6c0', 0.28);
    ammonite(c, 128, 404, 9, 2.4, 0.5, '#7a4428', '#ffe6c0', 0.28);
    // giant three-toed footprints crossing the basin (a big rock creature walked here)
    for (let i = 0; i < 5; i++) {
      const fx = 560 + i * 34, fy = 596 - i * 20 + (i % 2 ? 6 : -6), s = 1 - i * 0.08;
      c.fillStyle = 'rgba(110,56,34,0.12)'; ell(c, fx, fy, 9 * s, 4 * s, -0.4); c.fill();
      for (let t = -1; t <= 1; t++) { ell(c, fx + 8 * s + t * 3 * s, fy - 6 * s + t * 3 * s, 2.6 * s, 1.6 * s, -0.4); c.fill(); }
    }
    // pebbles (fewer on paths)
    for (let i = 0; i < 380; i++) {
      const x = R.range(-10, W + 10), y = R.range(CAMP.hz + 8, H + 4);
      if (Math.abs(y - interpY(P, x)) < 24 && R() < 0.85) continue;
      const s = (0.35 + (y - CAMP.hz) / 300) * R.range(0.6, 1.3);
      pebble(c, x, y, 4.6 * s, 2.6 * s, R.pick(['#b87048', '#c88456', '#a45e3a', '#d49866', '#9a6a52']), 'rgba(255,230,196,0.55)', 0.26);
    }
    // a few flat sandstone slabs half buried
    for (const p of [[256, 524, 1.3], [640, 566, 1.5], [470, 352, 0.7], [760, 392, 0.8]]) {
      const s = p[2], q = [];
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; q.push([p[0] + Math.cos(a) * 26 * s * R.range(0.75, 1.1), p[1] + Math.sin(a) * 6 * s * R.range(0.75, 1.1)]); }
      shadowE(c, p[0] + 2, p[1] + 3, 28 * s, 6 * s, 0.16);
      c.fillStyle = 'rgba(196,136,90,0.55)'; blob(c, q); c.fill();
      c.save(); blob(c, q); c.clip();
      c.fillStyle = 'rgba(255,232,200,0.28)'; ell(c, p[0] - 3 * s, p[1] - 4 * s, 24 * s, 4 * s); c.fill();
      c.strokeStyle = 'rgba(120,64,40,0.18)'; c.lineWidth = 1; c.beginPath(); c.moveTo(p[0] - 20 * s, p[1] + 1); c.lineTo(p[0] + 18 * s, p[1] - 1); c.stroke();
      c.restore();
    }
    // stone-bud succulents and dry tufts, mostly near the edges
    const buds = [[30, 360], [150, 344], [262, 338], [520, 330], [760, 336], [936, 350], [24, 404], [940, 404], [180, 586], [770, 588], [380, 590], [560, 334]];
    buds.forEach((p, i) => stoneBud(c, p[0], p[1], 0.7 + (p[1] - 300) / 300 * 0.9, i % 2 ? '#7aa86a' : '#8ab07a', i % 3 ? '#ff8fa0' : '#ffd27a'));
    for (let i = 0; i < 30; i++) { const x = R.range(0, W), y = R.range(CAMP.hz + 10, H); if (Math.abs(y - interpY(P, x)) < 30) continue; tuft(c, R, x, y, 0.6 + (y - 300) / 300, 'rgba(150,120,70,0.55)'); }
    // survey stakes along the path
    for (const p of [[164, 482, '#ef7d57'], [440, 466, '#f2c14e'], [690, 470, '#ef7d57'], [258, 432, '#3aa596'], [560, 414, '#3aa596']]) stake(c, p[0], p[1], 0.8 + (p[1] - 300) / 400, p[2]);
  }
  function campForeground(c, R) {
    // bottom-left: dark sandstone boulders, a lantern post, a tool crate
    boulder(c, R, 34, 616, 120, 76, { base: '#7a4030', lit: '#c47a4c', dark: '#3a1a1e', rim: '#ffd8a0', lx: 0.8, sh: 0, bands: 4, speck: 260 });
    boulder(c, R, 118, 612, 44, 30, { base: '#8a4a34', lit: '#cf8656', dark: '#3a1a1e', rim: '#ffd8a0', lx: 0.8, sh: 0.3, bands: 2, speck: 80 });
    c.strokeStyle = '#3a2420'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(88, 552); c.lineTo(88, 512); c.lineTo(100, 512); c.stroke();
    lantern(c, 100, 522, 1, '#ffcf7a');
    tuft(c, R, 140, 594, 1.6, 'rgba(90,64,40,0.8)');
    // bottom-right: boulder with coiled rope and a pickaxe
    boulder(c, R, 936, 618, 130, 70, { base: '#6e3a32', lit: '#b8704c', dark: '#341820', rim: '#ffc890', lx: 0.6, sh: 0, bands: 4, speck: 260 });
    c.strokeStyle = '#d8b880'; c.lineWidth = 2.4;
    for (let k = 0; k < 4; k++) { ell(c, 872, 566 - k * 3, 18 - k * 2, 6 - k * 0.6); c.stroke(); }
    c.strokeStyle = '#5a3a28'; c.lineWidth = 3; c.beginPath(); c.moveTo(906, 574); c.lineTo(926, 520); c.stroke();
    c.strokeStyle = '#8a929e'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(912, 522); c.quadraticCurveTo(926, 512, 942, 522); c.stroke();
    tuft(c, R, 846, 596, 1.5, 'rgba(90,64,40,0.8)');
  }

  function liveCamp(c, t, rnd) {
    const D = LIVE.camp || (LIVE.camp = buildCampLive(rnd));
    // drifting cloud shadows over the basin
    for (const s of D.shadows) {
      const x = ((s.x + t * s.v) % 1500) - 270;
      c.fillStyle = 'rgba(90,50,80,0.06)'; ell(c, x, s.y, s.rx, s.ry); c.fill();
    }
    // birds gliding high up
    c.strokeStyle = 'rgba(60,40,50,0.55)'; c.lineWidth = 1.5;
    for (const b of D.birds) {
      const x = ((b.x + t * b.v) % 1100) - 70, y = b.y + Math.sin(t * 0.6 + b.p) * 6, f = Math.sin(t * 4 + b.p) * 2.6;
      c.beginPath(); c.moveTo(x - 6, y - f); c.quadraticCurveTo(x - 2, y - 2, x, y); c.quadraticCurveTo(x + 2, y - 2, x + 6, y - f); c.stroke();
    }
    // beacon on the balancing rock and the radio mast light
    const bp = 0.5 + 0.5 * Math.sin(t * 2.2);
    glow(c, CAMP.beacon[0], CAMP.beacon[1] - 1, 26 + bp * 10, '#fff0a0', 0.35 + bp * 0.35);
    const blink = (t % 2.4) < 0.25 ? 1 : 0;
    if (blink) glow(c, CAMP.radio[0], CAMP.radio[1], 10, '#ff6a5a', 0.9);
    c.fillStyle = blink ? '#ffb0a0' : '#a04030'; ell(c, CAMP.radio[0], CAMP.radio[1], 1.8, 1.8); c.fill();
    // string lights twinkle
    CAMP.lights.forEach((p, i) => { const a = 0.4 + 0.4 * Math.sin(t * 3 + i * 1.7); glow(c, p[0], p[1], 6, '#ffe08a', a); });
    // campfire flicker + smoke
    const fx = CAMP.fire[0], fy = CAMP.fire[1];
    const fl = 0.75 + 0.25 * Math.sin(t * 11) * Math.sin(t * 7.3);
    glow(c, fx, fy - 4, 22, '#ffb050', 0.4 * fl);
    c.fillStyle = '#ff9a3a'; poly(c, [[fx - 4, fy], [fx - 1, fy - 9 * fl], [fx + 1, fy - 5], [fx + 3, fy - 11 * fl], [fx + 5, fy]]); c.fill();
    c.fillStyle = '#ffe08a'; poly(c, [[fx - 2, fy], [fx, fy - 5 * fl], [fx + 2, fy - 3], [fx + 3, fy]]); c.fill();
    for (let i = 0; i < 6; i++) {
      const k = ((t * 0.22 + i / 6) % 1), x = fx + Math.sin(k * 5 + i) * 4 + k * 26, y = fy - 10 - k * 90;
      c.fillStyle = 'rgba(240,226,210,' + (0.22 * (1 - k)).toFixed(3) + ')'; ell(c, x, y, 3 + k * 10, 2.4 + k * 7); c.fill();
    }
    // sand trickling from the balancing rock's neck
    for (let i = 0; i < 14; i++) {
      const k = (t * 0.7 + i / 14) % 1, x = CAMP.neck[0] - 6 + Math.sin(i * 2.1) * 2 + k * k * 3, y = CAMP.neck[1] + k * 118;
      c.fillStyle = 'rgba(255,226,180,' + (0.55 * (1 - k * 0.6)).toFixed(3) + ')'; c.fillRect(x, y, 1.4, 2.2);
    }
    // drifting dust motes in the sunlight
    for (const m of D.motes) {
      const x = ((m.x + t * m.v) % 1000 + 1000) % 1000 - 20, y = m.y + Math.sin(t * m.f + m.p) * 8, a = 0.25 + 0.25 * Math.sin(t * 1.3 + m.p);
      c.fillStyle = 'rgba(255,244,214,' + a.toFixed(3) + ')'; ell(c, x, y, m.s, m.s); c.fill();
    }
  }
  function buildCampLive(rnd) {
    const r = rnd(50599), D = { motes: [], birds: [], shadows: [] };
    for (let i = 0; i < 40; i++) D.motes.push({ x: r() * 1000, y: 120 + r() * 460, v: 6 + r() * 14, f: 0.4 + r() * 0.8, p: r() * TAU, s: 0.8 + r() * 1.4 });
    for (let i = 0; i < 4; i++) D.birds.push({ x: r() * 1100, y: 70 + r() * 110, v: 10 + r() * 12, p: r() * TAU });
    for (let i = 0; i < 2; i++) D.shadows.push({ x: r() * 1500, y: 380 + r() * 150, v: 9 + r() * 5, rx: 160 + r() * 80, ry: 26 + r() * 12 });
    return D;
  }

  // ==================================================================== 回声峡谷 canyon_1
  const ECHO = { vp: [478, 288], bridge: [486, 156], chimes: [[404, 176, 56], [440, 170, 78], [478, 166, 44], [520, 168, 70], [560, 172, 52]], lantern: [214, 190], glints: [[862, 150], [128, 168], [64, 548], [918, 520], [300, 236], [700, 118]] };
  function paintEcho(c) {
    const R = mk(50548), n = noise(50549), VP = ECHO.vp;
    // ---- 1. sky through the slit
    c.fillStyle = lin(c, 0, 40, 0, 300, [[0, '#5aaecb'], [0.35, '#a2d8d4'], [0.7, '#ffe0a8'], [1, '#ffd08e']]); c.fillRect(0, 0, W, 330);
    glow(c, 470, 258, 280, '#fff4cc', 0.7);
    streakCloud(c, R, 470, 92, 240, 9, '#ffffff', '#f6d8b8', 0.28);
    c.fillStyle = 'rgba(255,255,255,0.5)'; ell(c, 548, 70, 11, 11); c.fill();
    c.fillStyle = rgba('#a2d8d4', 0.8); ell(c, 552, 67, 9.5, 9.5); c.fill();
    // ---- 2. receding canyon walls (far → near), bright at the far end, deeper and cooler forward
    const layers = [
      { fy: 288, xl: 444, xr: 514, top: 176, cols: ['#fbe0b8', '#f4d0a4', '#fde6c4', '#f6d6ac'], sh: '#e8c0b0', haze: '#fff0d0', hz: 0.42 },
      { fy: 292, xl: 412, xr: 552, top: 128, cols: ['#f0bc90', '#e6aa80', '#f6c89c', '#eab286'], sh: '#d8a0a0', haze: '#ffe2b8', hz: 0.26 },
      { fy: 298, xl: 368, xr: 604, top: 80, cols: ['#dc9670', '#cf845f', '#e6a47c', '#d48c66'], sh: '#b8849c', haze: '#f8d0a8', hz: 0.14 },
      { fy: 306, xl: 312, xr: 664, top: 20, cols: ['#b8685a', '#a85a52', '#c47662', '#ae6056'], sh: '#8a6488', haze: '#eebc9a', hz: 0.06 },
    ];
    glow(c, 478, 270, 120, '#fffbe8', 0.65);
    layers.forEach((L, k) => {
      for (const side of [-1, 1]) {
        // stepped cliff profile: vertical faces and outward ledges climbing away from the canyon floor
        const xf = side < 0 ? L.xl : L.xr, outer = side < 0 ? -30 : W + 30, edge = [[xf, L.fy + 8]], ledges = [];
        let x = xf, y = L.fy + 8;
        while (y > L.top) {
          y -= R.range(18, 46) * (0.7 + k * 0.15); x += R.range(-2.5, 2.5) - side * R.range(0, 4);
          edge.push([x, Math.max(L.top, y)]);
          if (y <= L.top) break;
          const nx = x - side * R.range(6, 18 + k * 6);
          ledges.push([[x, y], [nx, y - R.range(1, 4)]]);
          x = nx; y -= R.range(1, 4); edge.push([x, y]);
        }
        const rim = [];
        for (let i = 1; i <= 6; i++) rim.push([lerp(x, outer, i / 6), L.top - i * (6 + k * 5) + R.range(-3, 3)]);
        const pts = edge.concat(rim, [[outer, -10], [outer, L.fy + 30]]);
        c.save(); poly(c, pts); c.clip();
        strata(c, { x0: side < 0 ? -30 : xf - 140, x1: side < 0 ? xf + 140 : W + 30, y0: L.top - 60, y1: L.fy + 30, cols: L.cols, hMin: 4 + k * 2, hMax: 9 + k * 4, wob: 1.5 + k, tilt: -side * 0.025, seed: 9000 + k * 10 + (side > 0 ? 5 : 0), dark: rgba(mix('#6a3040', L.haze, L.hz), 0.32), light: rgba('#fff0d8', 0.14) });
        grooves(c, R, { n: 6 + k * 5, x0: side < 0 ? xf - 120 : xf, x1: side < 0 ? xf : xf + 120, yTop: () => L.top, drop: L.fy - L.top - 40, lenMin: 20, lenMax: 70 + k * 20, wMin: 0.8, wMax: 1.6 + k * 0.5, dark: rgba(mix('#4a2030', L.haze, L.hz), 0.22), light: null });
        // shade the face: lit near the rim, deeper toward the floor; inner edge darker on nearer layers
        c.globalCompositeOperation = 'multiply';
        c.fillStyle = lin(c, 0, L.top, 0, L.fy, [[0, '#ffffff'], [0.45, mix('#ffffff', L.sh, 0.45)], [1, mix('#ffffff', L.sh, 0.7)]]);
        c.fillRect(-30, -10, W + 60, L.fy + 40);
        c.fillStyle = lin(c, xf, 0, xf - side * 60, 0, [[0, mix('#ffffff', L.sh, 0.2 + k * 0.15)], [1, '#ffffff']]);
        c.fillRect(-30, -10, W + 60, L.fy + 40);
        c.globalCompositeOperation = 'source-over';
        c.fillStyle = lin(c, 0, L.fy - 60, 0, L.fy + 10, [[0, rgba(L.haze, 0)], [1, rgba(L.haze, 0.6 - k * 0.12)]]); c.fillRect(-30, L.fy - 70, W + 60, 90);
        c.restore();
        // ledges catch the light; the outer lip of the cliff is rim-lit
        c.strokeStyle = rgba('#fff4d8', 0.6 - k * 0.1); c.lineWidth = 1.3;
        for (const l of ledges) { c.beginPath(); c.moveTo(l[0][0], l[0][1]); c.lineTo(l[1][0], l[1][1]); c.stroke(); }
        c.strokeStyle = rgba('#fff4d8', 0.45 - k * 0.08); c.lineWidth = 1;
        pline(c, edge); c.stroke();
      }
      // haze sheet between depth layers
      c.fillStyle = lin(c, 0, L.top, 0, L.fy + 10, [[0, rgba(L.haze, 0)], [1, rgba(L.haze, 0.18)]]);
      c.fillRect(L.xl - 200, L.top, L.xr - L.xl + 400, L.fy - L.top + 10);
    });
    // ---- 3. floor (dry wash)
    const FL = [[-20, 344], [120, 340], [210, 332], [330, 304], [430, 290], [530, 290], [640, 304], [770, 332], [860, 340], [980, 344]];
    c.beginPath(); c.moveTo(-20, H + 10); for (const p of FL) c.lineTo(p[0], p[1]); c.lineTo(980, H + 10); c.closePath();
    c.fillStyle = lin(c, 0, 286, 0, H, [[0, '#f4d2a2'], [0.08, '#dcb294'], [0.22, '#c49a88'], [0.55, '#b08a84'], [1, '#93727a']]); c.fill();
    c.save(); c.clip();
    patches(c, R, 0, 296, W, H, 60, 'rgba(255,230,210,0.06)', 'rgba(70,40,60,0.06)');
    grain(c, R, 0, 290, W, H, 4800, 'rgba(255,236,220,0.14)', 'rgba(60,34,50,0.14)');
    c.restore();
    // a little rain-pool far down the canyon reflecting the bright sky
    c.fillStyle = lin(c, 0, 296, 0, 304, [[0, '#fff2cc'], [1, '#e8c8a0']]); ell(c, 474, 300, 30, 3.6); c.fill();
    c.strokeStyle = 'rgba(120,80,70,0.35)'; c.lineWidth = 1; ell(c, 474, 300.6, 30, 3.8); c.stroke();
    // ---- 4. the natural stone bridge with eroded echo holes
    stoneBridge(c, R);
    // ---- 5. near walls: shadowed left, sunlit right with the fossil
    leftWallEcho(c, R);
    rightWallEcho(c, R);
    // ---- 6. light shaft through the slit
    c.save(); c.globalCompositeOperation = 'screen';
    // nested wedges give the beam a soft falloff at its edges
    for (let k = 0; k < 6; k++) {
      const s = 1 - k * 0.15;
      c.fillStyle = lin(c, 0, 40, 0, 480, [[0, 'rgba(255,238,196,' + (0.09 + k * 0.012).toFixed(3) + ')'], [0.55, 'rgba(255,228,176,' + (0.045 + k * 0.006).toFixed(3) + ')'], [1, 'rgba(255,220,160,0)']]);
      poly(c, [[410 - 54 * s, 40], [410 + 46 * s, 40], [600 + 104 * s, 480], [600 - 104 * s, 480]]); c.fill();
    }
    c.restore();
    // ---- 7. floor details
    echoGround(c, R);
    // ---- 8. foreground
    echoForeground(c, R);
    // ---- 9. grade: cool vignette
    c.fillStyle = radg(c, 520, 330, 300, 700, [[0, 'rgba(30,20,50,0)'], [1, 'rgba(30,20,50,0.42)']]); c.fillRect(0, 0, W, H);
  }
  function stoneBridge(c, R) {
    const top = [[200, 128], [260, 118], [330, 114], [410, 118], [486, 112], [560, 116], [640, 110], [700, 116], [760, 124]];
    const under = [[760, 214], [720, 196], [660, 178], [590, 166], [520, 160], [450, 162], [380, 170], [310, 186], [250, 204], [200, 222]];
    const pts = top.concat(under);
    c.save(); blob(c, pts); c.clip();
    strata(c, { x0: 180, x1: 780, y0: 100, y1: 230, cols: ['#8a4a52', '#9a5658', '#7a4048', '#a6625e', '#86464e'], hMin: 6, hMax: 12, wob: 3, tilt: -0.01, seed: 9301, dark: 'rgba(40,14,30,0.4)', light: 'rgba(255,200,170,0.14)', fine: 2 });
    speckle(c, R, 180, 100, 780, 230, 700, ['rgba(40,14,30,0.25)', 'rgba(255,210,190,0.14)'], 1.4);
    grooves(c, R, { n: 26, x0: 220, x1: 740, yTop: () => 116, drop: 10, lenMin: 14, lenMax: 60, wMin: 0.8, wMax: 2, dark: 'rgba(30,10,24,0.3)', light: 'rgba(255,200,170,0.1)' });
    c.fillStyle = lin(c, 0, 110, 0, 222, [[0, 'rgba(255,214,170,0.4)'], [0.18, 'rgba(255,214,170,0)'], [0.55, 'rgba(40,20,60,0.12)'], [1, 'rgba(40,18,50,0.5)']]); c.fillRect(180, 100, 600, 130);
    c.fillStyle = lin(c, 0, 150, 0, 222, [[0, 'rgba(255,170,130,0)'], [1, 'rgba(255,170,130,0.16)']]); c.fillRect(180, 150, 600, 80);
    // eroded holes through the deck
    for (const h of [[384, 140, 11, 8], [590, 136, 15, 9], [480, 134, 6, 5]]) {
      c.fillStyle = lin(c, 0, h[1] - h[3], 0, h[1] + h[3], [[0, '#a8dad2'], [1, '#f6deb0']]); ell(c, h[0], h[1], h[2], h[3]); c.fill();
      c.strokeStyle = 'rgba(60,24,40,0.55)'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(h[0], h[1], h[2], h[3], 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      c.strokeStyle = 'rgba(255,220,180,0.5)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(h[0], h[1], h[2], h[3], 0, 0.1, Math.PI * 0.9); c.stroke();
    }
    c.restore();
    c.strokeStyle = 'rgba(255,238,200,0.9)'; c.lineWidth = 2.4; smoothLine(c, top); c.stroke();
    c.strokeStyle = 'rgba(255,250,230,0.5)'; c.lineWidth = 1; c.save(); c.translate(0, -1.2); smoothLine(c, top.slice(2, 7)); c.stroke(); c.restore();
    c.strokeStyle = 'rgba(255,190,150,0.35)'; c.lineWidth = 1.6; smoothLine(c, under.slice(1, 9)); c.stroke();
    // little stone-buds and a cairn on the deck, a rope ladder hanging off it
    for (const x of [300, 352, 616, 668]) stoneBud(c, x, interpY(top, x) + 1, 0.5, '#7a9a7a', '#ffb0a0');
    cairn(c, R, 520, 116, 0.5, '#b8705a', '#ffe0c0');
    c.strokeStyle = 'rgba(70,40,40,0.85)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(286, 192); c.lineTo(290, 262); c.moveTo(296, 189); c.lineTo(300, 260); c.stroke();
    for (let y = 198; y < 260; y += 7) { c.beginPath(); c.moveTo(286 + (y - 192) * 0.06, y); c.lineTo(296 + (y - 189) * 0.06, y); c.stroke(); }
    // chime ropes anchors
    c.fillStyle = 'rgba(60,30,40,0.8)';
    for (const ch of ECHO.chimes) { ell(c, ch[0], ch[1] - 2, 2.4, 1.6); c.fill(); }
  }
  function leftWallEcho(c, R) {
    const edge = [[150, 350], [170, 336], [196, 322], [190, 300], [204, 284], [198, 262], [222, 246], [214, 224], [236, 204], [232, 182], [254, 160], [248, 136], [272, 112], [266, 92], [292, 70], [300, 50], [326, 38]];
    const P = [[-20, 352]].concat(edge, [[326, 20], [-20, 20]]);
    const cols = ['#58385e', '#694670', '#4b3358', '#7a5478', '#5e4066', '#835e80', '#523660'];
    c.save(); poly(c, P); c.clip();
    strata(c, { x0: -20, x1: 340, y0: 20, y1: 360, cols, hMin: 8, hMax: 24, wob: 5, tilt: 0.06, seed: 9401, dark: 'rgba(24,10,30,0.4)', light: 'rgba(230,190,220,0.12)', fine: 3 });
    grooves(c, R, { n: 30, x0: 0, x1: 300, yTop: () => 30, drop: 260, lenMin: 40, lenMax: 150, wMin: 1, wMax: 3.4, dark: 'rgba(20,8,30,0.35)', light: 'rgba(220,180,220,0.12)' });
    speckle(c, R, -20, 20, 340, 360, 1400, ['rgba(20,8,30,0.3)', 'rgba(230,200,230,0.12)'], 1.6);
    // petroglyph panel: spirals, a star-backed creature, a lamp-bearing walker, dots
    petroglyphs(c, R, 40, 232, 'rgba(240,210,230,0.42)');
    // amber crystal seam glowing in a crack
    c.strokeStyle = 'rgba(30,12,30,0.6)'; c.lineWidth = 2.6;
    const seam = [[96, 96], [102, 116], [100, 132], [112, 150], [124, 170]];
    smoothLine(c, seam); c.stroke();
    c.strokeStyle = 'rgba(255,180,90,0.45)'; c.lineWidth = 1; smoothLine(c, seam); c.stroke();
    glow(c, 110, 140, 30, '#ffb050', 0.18);
    crystalCluster(c, R, 128, 176, 0.55, '#ffd08a', '#e08a3a', '#fff0c0', '#ffb050', 0.45);
    // bounce light from the sunny floor and cool rim near the slit
    c.fillStyle = lin(c, 0, 250, 0, 352, [[0, 'rgba(255,170,130,0)'], [1, 'rgba(255,170,130,0.3)']]); c.fillRect(-20, 250, 360, 110);
    c.fillStyle = lin(c, 320, 0, 200, 0, [[0, 'rgba(160,210,230,0.18)'], [1, 'rgba(160,210,230,0)']]); c.fillRect(180, 20, 160, 340);
    c.restore();
    c.strokeStyle = 'rgba(255,214,180,0.55)'; c.lineWidth = 2; pline(c, edge); c.stroke();
    // ledge trail with a rope railing and the hanging lantern
    const ly = 184;
    c.fillStyle = 'rgba(30,14,34,0.55)'; c.fillRect(-20, ly + 3, 252, 8);
    c.fillStyle = '#8a6478'; c.fillRect(-20, ly - 1, 252, 4);
    c.fillStyle = 'rgba(255,214,190,0.35)'; c.fillRect(-20, ly - 1, 252, 1.2);
    c.strokeStyle = '#3a2430'; c.lineWidth = 1.6;
    for (let x = 14; x < 232; x += 40) { c.beginPath(); c.moveTo(x, ly - 1); c.lineTo(x, ly - 16); c.stroke(); }
    c.strokeStyle = 'rgba(220,190,150,0.7)'; c.lineWidth = 1;
    for (let x = 14; x < 192; x += 40) { c.beginPath(); c.moveTo(x, ly - 14); c.quadraticCurveTo(x + 20, ly - 8, x + 40, ly - 14); c.stroke(); }
    c.strokeStyle = '#3a2430'; c.lineWidth = 2; c.beginPath(); c.moveTo(214, ly - 1); c.lineTo(214, ly - 6); c.stroke();
    lantern(c, ECHO.lantern[0], ECHO.lantern[1] + 6, 0.9, '#ffc070');
    // pitons + climbing rope down to the floor
    c.strokeStyle = 'rgba(220,190,150,0.6)'; c.lineWidth = 1.1;
    c.beginPath(); c.moveTo(170, ly + 4); c.bezierCurveTo(160, 240, 176, 280, 164, 336); c.stroke();
    c.fillStyle = '#b8b8c8'; for (const p of [[168, 230], [170, 274], [166, 310]]) { c.fillRect(p[0] - 2, p[1] - 1, 4, 2); }
    // talus at the wall foot
    for (let i = 0; i < 30; i++) { const x = R.range(-10, 220), y = R.range(334, 360), s = R.range(0.6, 1.3); pebble(c, x, y, 7 * s, 3.8 * s, R.pick(['#5e4466', '#6e5070', '#4e3a5a']), 'rgba(230,190,210,0.25)', 0.35); }
  }
  function petroglyphs(c, R, x, y, col) {
    c.save(); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1.6;
    // spiral
    c.beginPath(); for (let a = 0; a < 3.2 * TAU; a += 0.2) { const r = a * 1.3; const px = x + 14 + Math.cos(a) * r, py = y + 14 + Math.sin(a) * r * 0.9; if (a === 0) c.moveTo(px, py); else c.lineTo(px, py); } c.stroke();
    // star-backed four-legged creature
    const cx = x + 70, cy = y + 22;
    c.beginPath(); c.ellipse(cx, cy, 16, 7, 0, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(cx - 10, cy + 6); c.lineTo(cx - 12, cy + 16); c.moveTo(cx - 3, cy + 7); c.lineTo(cx - 3, cy + 16); c.moveTo(cx + 5, cy + 7); c.lineTo(cx + 6, cy + 16); c.moveTo(cx + 12, cy + 5); c.lineTo(cx + 14, cy + 15); c.stroke();
    c.beginPath(); c.moveTo(cx - 16, cy - 2); c.lineTo(cx - 26, cy - 8); c.lineTo(cx - 24, cy - 2); c.stroke();
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 3 : 7; const px = cx + 2 + Math.cos(a) * r, py = cy - 14 + Math.sin(a) * r; if (!i) c.moveTo(px, py); else c.lineTo(px, py); } c.closePath(); c.stroke();
    // walker with a lamp
    const wx = x + 112, wy = y + 12;
    c.beginPath(); c.arc(wx, wy, 3.2, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(wx, wy + 3); c.lineTo(wx, wy + 15); c.moveTo(wx, wy + 15); c.lineTo(wx - 4, wy + 24); c.moveTo(wx, wy + 15); c.lineTo(wx + 4, wy + 24); c.moveTo(wx, wy + 7); c.lineTo(wx + 8, wy + 4); c.stroke();
    c.beginPath(); c.arc(wx + 10, wy + 3, 2.2, 0, TAU); c.fill();
    // concentric circles + dot rows
    for (const r of [3, 7, 11]) { c.beginPath(); c.arc(x + 30, y + 54, r, 0, TAU); c.stroke(); }
    for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(x + 54 + i * 9, y + 56 + Math.sin(i) * 2, 1.4, 0, TAU); c.fill(); }
    c.beginPath(); for (let i = 0; i <= 12; i++) { const px = x + 52 + i * 8, py = y + 68 + (i % 2 ? -4 : 4); if (!i) c.moveTo(px, py); else c.lineTo(px, py); } c.stroke();
    c.restore();
  }
  function rightWallEcho(c, R) {
    const edge = [[960, 352], [858, 348], [790, 334], [784, 312], [770, 296], [776, 270], [758, 252], [762, 226], [744, 206], [746, 182], [728, 160], [732, 132], [712, 112], [714, 86], [694, 66], [690, 44], [672, 30]];
    const P = edge.concat([[672, 20], [980, 20], [980, 352]]);
    const cols = ['#d6764e', '#e88e5c', '#c6663e', '#f0a46c', '#dc8052', '#b85a3c', '#e49860'];
    c.save(); poly(c, P); c.clip();
    strata(c, { x0: 660, x1: 980, y0: 20, y1: 360, cols, hMin: 8, hMax: 22, wob: 5, tilt: -0.05, seed: 9501, dark: 'rgba(80,24,30,0.38)', light: 'rgba(255,226,190,0.22)', fine: 3 });
    grooves(c, R, { n: 28, x0: 690, x1: 960, yTop: () => 30, drop: 240, lenMin: 40, lenMax: 150, wMin: 1, wMax: 3.2, dark: 'rgba(80,24,30,0.3)', light: 'rgba(255,226,190,0.22)', lx: -1.6 });
    speckle(c, R, 660, 20, 980, 360, 1500, ['rgba(80,24,30,0.28)', 'rgba(255,230,200,0.2)'], 1.6);
    skeletonFossil(c, R);
    // shadow cast by the opposite rim: lower part of the face in cool shade, soft edge
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = lin(c, 880, 170, 820, 290, [[0, '#ffffff'], [0.35, '#c8b0c4'], [1, '#806890']]);
    c.fillRect(660, 20, 320, 340);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = lin(c, 0, 280, 0, 352, [[0, 'rgba(255,180,130,0)'], [1, 'rgba(255,180,130,0.25)']]); c.fillRect(660, 280, 320, 80);
    c.fillStyle = radg(c, 760, 110, 10, 200, [[0, 'rgba(255,230,180,0.3)'], [1, 'rgba(255,230,180,0)']]); c.fillRect(660, 20, 320, 300);
    c.restore();
    c.strokeStyle = 'rgba(255,240,206,0.85)'; c.lineWidth = 2.2; pline(c, edge.slice(4)); c.stroke();
    for (let i = 0; i < 30; i++) { const x = R.range(760, 970), y = R.range(334, 362), s = R.range(0.6, 1.3); pebble(c, x, y, 7 * s, 3.8 * s, R.pick(['#8a5a5a', '#9a6a62', '#7a4e56']), 'rgba(255,210,190,0.3)', 0.35); }
  }
  function skeletonFossil(c, R) {
    // a long-necked, spiral-horned star creature curled through the strata
    const p0 = [842, 140], p1 = [930, 170], p2 = [944, 262], p3 = [826, 298];
    const P = (t) => { const u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; };
    const bone = '#f6e6c8', groove = '#4a1a24';
    for (let pass = 0; pass < 2; pass++) {
      const dx = pass ? 0 : 1.6, dy = pass ? 0 : 2, col = pass ? rgba(bone, 0.82) : rgba(groove, 0.5);
      c.fillStyle = col; c.strokeStyle = col;
      // vertebrae
      for (let i = 2; i <= 34; i++) {
        const t = i / 34, p = P(t), q = P(Math.min(1, t + 0.01)), ang = Math.atan2(q[1] - p[1], q[0] - p[0]), s = lerp(5.2, 1.6, t);
        ell(c, p[0] + dx, p[1] + dy, s * 0.7, s, ang); c.fill();
        // ribs on the front third
        if (t > 0.12 && t < 0.52 && i % 2 === 0) {
          const nx = -Math.sin(ang), ny = Math.cos(ang), L = 26 * Math.sin((t - 0.12) / 0.4 * Math.PI) + 6;
          c.lineWidth = 2.2;
          for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(p[0] + dx, p[1] + dy); c.quadraticCurveTo(p[0] + dx + nx * sg * L * 0.7 - Math.cos(ang) * 8, p[1] + dy + ny * sg * L * 0.7 - Math.sin(ang) * 8, p[0] + dx + nx * sg * L - Math.cos(ang) * 16, p[1] + dy + ny * sg * L - Math.sin(ang) * 16); c.stroke(); }
        }
      }
      // limbs
      c.lineWidth = 2.6;
      const hip = P(0.62), sh = P(0.2);
      c.beginPath(); c.moveTo(sh[0] + dx, sh[1] + dy); c.lineTo(sh[0] - 22 + dx, sh[1] + 18 + dy); c.lineTo(sh[0] - 30 + dx, sh[1] + 34 + dy); c.stroke();
      c.beginPath(); c.moveTo(hip[0] + dx, hip[1] + dy); c.lineTo(hip[0] - 16 + dx, hip[1] + 22 + dy); c.lineTo(hip[0] - 10 + dx, hip[1] + 36 + dy); c.stroke();
      // skull
      const sx = p0[0] + dx, sy = p0[1] + dy;
      c.beginPath(); c.moveTo(sx + 6, sy - 6); c.quadraticCurveTo(sx - 14, sy - 14, sx - 30, sy - 2); c.quadraticCurveTo(sx - 34, sy + 4, sx - 26, sy + 6); c.quadraticCurveTo(sx - 10, sy + 10, sx + 6, sy + 6); c.closePath(); c.fill();
      // spiral horn sweeping back
      c.lineWidth = 3; c.beginPath();
      for (let a = 0; a < 2.4 * TAU; a += 0.2) { const r = 16 * Math.exp(-0.16 * a); const px = sx + 10 + Math.cos(a + Math.PI) * r, py = sy - 18 + Math.sin(a + Math.PI) * r; if (!a) c.moveTo(px, py); else c.lineTo(px, py); }
      c.stroke();
      if (pass) {
        c.fillStyle = 'rgba(60,20,30,0.85)'; ell(c, sx - 8, sy - 2, 4, 3); c.fill();
        c.strokeStyle = 'rgba(60,20,30,0.6)'; c.lineWidth = 1;
        for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(sx - 26 + k * 4, sy + 4); c.lineTo(sx - 25 + k * 4, sy + 8); c.stroke(); }
      }
    }
    crystalCluster(c, R, 834, 140, 0.24, '#ffe0a0', '#f09a40', '#fff6d0', '#ffb050', 0.6);
    // survey string grid pinned over the fossil by the archaeologists
    c.strokeStyle = 'rgba(255,250,235,0.35)'; c.lineWidth = 0.8;
    for (let x = 800; x <= 950; x += 30) { c.beginPath(); c.moveTo(x, 110); c.lineTo(x, 310); c.stroke(); }
    for (let y = 110; y <= 310; y += 40) { c.beginPath(); c.moveTo(800, y); c.lineTo(950, y); c.stroke(); }
    c.fillStyle = '#ef7d57'; for (const p of [[800, 110], [950, 110], [800, 310], [950, 310]]) { c.fillRect(p[0] - 2, p[1] - 2, 4, 4); }
  }
  function echoGround(c, R) {
    // dry channel meandering down the wash
    const ch = [[474, 304], [470, 330], [488, 360], [462, 400], [500, 450], [470, 520], [498, 610]];
    c.strokeStyle = 'rgba(80,50,70,0.12)'; c.lineWidth = 40; smoothLine(c, ch); c.stroke();
    c.strokeStyle = 'rgba(80,50,70,0.08)'; c.lineWidth = 22; smoothLine(c, ch); c.stroke();
    // mud-crack flakes inside it
    for (let i = 0; i < 70; i++) {
      const t = R(), k = Math.min(ch.length - 2, Math.floor(t * (ch.length - 1))), f = t * (ch.length - 1) - k;
      const x = lerp(ch[k][0], ch[k + 1][0], f) + R.range(-16, 16), y = lerp(ch[k][1], ch[k + 1][1], f), s = 0.4 + (y - 290) / 300;
      c.strokeStyle = 'rgba(60,34,50,0.22)'; c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(x - 6 * s, y); c.lineTo(x - 2 * s, y - 2.4 * s); c.lineTo(x + 5 * s, y - 1.6 * s); c.lineTo(x + 6 * s, y + 1.4 * s); c.stroke();
      c.strokeStyle = 'rgba(255,230,210,0.14)'; c.beginPath(); c.moveTo(x - 5 * s, y - 1); c.lineTo(x + 4 * s, y - 2.6 * s); c.stroke();
    }
    // sand ripple marks
    for (const p of [[268, 392, 90], [712, 520, 110], [360, 566, 120], [650, 376, 70], [150, 470, 80], [840, 440, 70]]) {
      const s = 0.5 + (p[1] - 290) / 300;
      for (let k = 0; k < 7; k++) {
        const y = p[1] + k * 6 * s, len = p[2] * (1 - Math.abs(k - 3) / 5);
        c.beginPath();
        for (let x = -len / 2; x <= len / 2; x += 4) { const yy = y + Math.sin(x * 0.12 + k) * 1.4 * s; if (x === -len / 2) c.moveTo(p[0] + x, yy); else c.lineTo(p[0] + x, yy); }
        c.strokeStyle = 'rgba(255,232,214,0.14)'; c.lineWidth = 1.2 * s; c.stroke();
        c.save(); c.translate(0, 1.6 * s); c.strokeStyle = 'rgba(70,40,60,0.12)'; c.stroke(); c.restore();
      }
    }
    // the warm pool of light where the shaft lands
    c.save(); c.globalCompositeOperation = 'screen';
    c.fillStyle = radg(c, 590, 458, 10, 190, [[0, 'rgba(255,214,160,0.42)'], [0.6, 'rgba(255,200,150,0.14)'], [1, 'rgba(255,200,150,0)']]);
    c.save(); c.translate(590, 458); c.scale(1, 0.3); c.translate(-590, -458); c.fillRect(380, 260, 420, 400); c.restore();
    c.restore();
    // river-polished stones
    for (let i = 0; i < 300; i++) {
      const x = R.range(-10, W + 10), y = R.range(296, H + 4), edgeD = Math.min(Math.abs(x - 200), Math.abs(x - 780));
      if (x > 220 && x < 760 && R() < 0.78) continue;
      const s = (0.3 + (y - 290) / 300) * R.range(0.6, 1.4) * (edgeD < 80 ? 1.2 : 1);
      const lit = Math.hypot((x - 590) / 190, (y - 458) / 60) < 1;
      pebble(c, x, y, 5 * s, 3 * s, R.pick(lit ? ['#c4907a', '#b8867a', '#d4a08a'] : ['#8a6a74', '#9a7a80', '#7a5e6c', '#a48486']), lit ? 'rgba(255,230,200,0.6)' : 'rgba(230,210,220,0.4)', 0.3);
    }
    // a few flat slabs fallen from the bridge
    for (const p of [[232, 412, 1], [742, 404, 0.9], [610, 340, 0.6], [376, 330, 0.55]]) {
      const s = p[2];
      shadowE(c, p[0] + 4, p[1] + 3, 26 * s, 5 * s, 0.3);
      c.fillStyle = '#9a6a68'; poly(c, [[p[0] - 24 * s, p[1]], [p[0] - 16 * s, p[1] - 9 * s], [p[0] + 18 * s, p[1] - 8 * s], [p[0] + 26 * s, p[1]], [p[0] + 4 * s, p[1] + 4 * s]]); c.fill();
      c.fillStyle = 'rgba(255,220,200,0.35)'; poly(c, [[p[0] - 16 * s, p[1] - 9 * s], [p[0] + 18 * s, p[1] - 8 * s], [p[0] + 12 * s, p[1] - 4 * s], [p[0] - 14 * s, p[1] - 5 * s]]); c.fill();
      c.strokeStyle = 'rgba(60,30,40,0.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(p[0] - 20 * s, p[1] - 2 * s); c.lineTo(p[0] + 22 * s, p[1] - 3 * s); c.stroke();
    }
    // dry tufts by the walls
    for (let i = 0; i < 16; i++) { const left = i % 2 === 0, x = left ? R.range(10, 230) : R.range(740, 950), y = R.range(340, 420); tuft(c, R, x, y, 0.7 + (y - 300) / 300, 'rgba(120,110,90,0.55)'); }
  }
  function echoForeground(c, R) {
    boulder(c, R, 30, 612, 112, 72, { base: '#4a3456', lit: '#8a6078', dark: '#1e1428', rim: '#ffc89a', lx: 0.85, sh: 0, bands: 3, speck: 240 });
    boulder(c, R, 128, 610, 50, 34, { base: '#56405e', lit: '#9a7080', dark: '#1e1428', rim: '#ffc89a', lx: 0.85, sh: 0.3, bands: 2, speck: 70 });
    crystalCluster(c, R, 66, 552, 0.9, '#ffd08a', '#e0843a', '#fff0c0', '#ffb050', 0.4);
    boulder(c, R, 930, 616, 124, 66, { base: '#4e3254', lit: '#9a6474', dark: '#1e1428', rim: '#ffc89a', lx: -0.7, sh: 0, bands: 4, speck: 240 });
    crystalCluster(c, R, 918, 562, 0.6, '#c8f0ff', '#6ab8d8', '#ffffff', '#8ad8ff', 0.3);
    tuft(c, R, 846, 598, 1.6, 'rgba(60,50,60,0.8)'); tuft(c, R, 160, 596, 1.5, 'rgba(60,50,60,0.8)');
  }
  function liveEcho(c, t, rnd) {
    const D = LIVE.echo || (LIVE.echo = buildEchoLive(rnd));
    // echo rings: every few seconds the bridge "sings" and a ring spreads out from the holes
    for (let i = 0; i < 3; i++) {
      const k = ((t * 0.22 + i / 3) % 1);
      c.strokeStyle = 'rgba(255,240,210,' + (0.22 * (1 - k) * (k < 0.08 ? k / 0.08 : 1)).toFixed(3) + ')'; c.lineWidth = 1.4;
      ell(c, ECHO.bridge[0], ECHO.bridge[1], 30 + k * 260, 10 + k * 80); c.stroke();
    }
    // swaying wind chimes under the bridge
    for (let i = 0; i < ECHO.chimes.length; i++) {
      const ch = ECHO.chimes[i], sw = Math.sin(t * 1.3 + i * 1.1) * 0.08, ex = ch[0] + Math.sin(sw) * ch[2], ey = ch[1] + Math.cos(sw) * ch[2];
      c.strokeStyle = 'rgba(70,40,40,0.8)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(ch[0], ch[1]); c.lineTo(ex, ey); c.stroke();
      c.fillStyle = i % 2 ? '#d8a24a' : '#c8b8a8'; c.save(); c.translate(ex, ey); c.rotate(sw);
      if (i % 2) { c.fillRect(-1.6, 0, 3.2, 14); c.fillStyle = 'rgba(255,240,190,0.8)'; c.fillRect(-1.6, 0, 1, 14); }
      else { ell(c, 0, 4, 5, 4); c.fill(); c.fillStyle = 'rgba(60,30,40,0.8)'; ell(c, 0, 4, 1.4, 1.2); c.fill(); }
      c.restore();
    }
    // hanging lantern flicker
    const fl = 0.8 + 0.2 * Math.sin(t * 9) * Math.sin(t * 5.7);
    glow(c, ECHO.lantern[0], ECHO.lantern[1] + 6, 30, '#ffc070', 0.3 * fl);
    // dust motes: bright in the light shaft, faint elsewhere
    for (const m of D.motes) {
      const y = ((m.y + t * m.v) % 440) + 40, x = m.x + Math.sin(t * m.f + m.p) * 10;
      const ax = 406 + (y - 40) / 440 * 194, inBeam = Math.max(0, 1 - Math.abs(x - ax) / 80);
      const a = (0.12 + 0.6 * inBeam) * (0.6 + 0.4 * Math.sin(t * 2 + m.p));
      c.fillStyle = 'rgba(255,240,210,' + a.toFixed(3) + ')'; c.fillRect(x, y, m.s, m.s);
    }
    // sand trickling off the ledge
    for (let i = 0; i < 16; i++) {
      const k = (t * 0.55 + i / 16) % 1, x = 230 + Math.sin(i * 1.7) * 1.5 + k * 4, y = 190 + k * k * 150;
      c.fillStyle = 'rgba(255,220,190,' + (0.5 * (1 - k)).toFixed(3) + ')'; c.fillRect(x, y, 1.3, 2.4);
    }
    // swifts darting through the slit
    c.strokeStyle = 'rgba(40,30,50,0.6)'; c.lineWidth = 1.4;
    for (const b of D.birds) {
      const x = ((b.x + t * b.v) % 520) + 220, y = b.y + Math.sin(t * 1.1 + b.p) * 14, f = Math.sin(t * 9 + b.p) * 2;
      c.beginPath(); c.moveTo(x - 5, y - f); c.lineTo(x, y); c.lineTo(x + 5, y - f); c.stroke();
    }
    // crystal glints
    ECHO.glints.forEach((g, i) => { const a = Math.sin(t * 1.6 + i * 2.3); if (a > 0.55) sparkle(c, g[0], g[1], 6 * a, '#fff6d8', (a - 0.55) * 2.2); });
  }
  function buildEchoLive(rnd) {
    const r = rnd(50598), D = { motes: [], birds: [] };
    for (let i = 0; i < 55; i++) D.motes.push({ x: 300 + r() * 420, y: r() * 440, v: 3 + r() * 7, f: 0.3 + r() * 0.6, p: r() * TAU, s: 1 + r() * 1.4 });
    for (let i = 0; i < 3; i++) D.birds.push({ x: r() * 520, y: 70 + r() * 60, v: 40 + r() * 30, p: r() * TAU });
    return D;
  }

  // ==================================================================== 裂层遗迹 canyon_2
  const RUIN = { gate: [720, 316], emblem: [720, 116], braziers: [[600, 312], [840, 312]], dais: [720, 432], moon: [318, 104],
    slabs: [[714, 62, 22, 7, -0.2], [738, 80, 16, 6, 0.25], [708, 92, 26, 8, 0.06], [742, 50, 11, 5, -0.4], [726, 72, 9, 4, 0.1]],
    crack: [[720, 330], [712, 356], [728, 384], [716, 412], [736, 446], [748, 480], [770, 516], [758, 552], [786, 600]],
    glints: [[912, 548], [880, 520], [470, 252], [56, 210], [946, 470]] };
  function paintRuins(c) {
    const R = mk(50576), n = noise(50577);
    // ---- 1. dusk sky with stars, nebula wash, the shattered moon
    c.fillStyle = lin(c, 0, 0, 0, 316, [[0, '#121334'], [0.34, '#2a295a'], [0.62, '#563e78'], [0.84, '#a2607e'], [1, '#de8e78']]); c.fillRect(0, 0, W, 330);
    c.save(); c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 26; i++) { const t = i / 26, x = lerp(-40, 980, t), y = lerp(40, 200, t) + Math.sin(t * 7) * 20; c.fillStyle = rgba(i % 2 ? '#4a6aa8' : '#8a4a9a', 0.05); ell(c, x, y, 90, 26, 0.16); c.fill(); }
    c.restore();
    for (let i = 0; i < 190; i++) { const x = R.range(0, W), y = Math.pow(R(), 1.6) * 240 + 40, a = R.range(0.25, 0.9) * (1 - (y - 40) / 300); c.fillStyle = rgba(R() < 0.2 ? '#ffe2c0' : '#e8ecff', a); c.fillRect(x, y, R() < 0.1 ? 2 : 1.2, R() < 0.1 ? 2 : 1.2); }
    shatteredMoon(c, R, RUIN.moon[0], RUIN.moon[1], 38);
    streakCloud(c, R, 380, 236, 380, 8, '#f0a8a0', '#7a4a7a', 0.22);
    streakCloud(c, R, 120, 266, 300, 7, '#f6b8a0', '#8a5080', 0.2);
    // ---- 2. far mesas silhouette (left half), rose rims
    const farCols = ['#5a4278', '#4e3a6e', '#634a80'];
    for (const f of [[40, 220, 58], [210, 260, 44], [380, 180, 66], [520, 200, 40]]) drawMesa(c, R, f[0], 312, f[1], f[2], { cols: farCols, haze: '#a06688', hz: 0.45, light: -1, shadow: '#40305a', dark: '#2a1a3a', rim: '#ffb8a0', rimA: 0.55, baseHaze: 0.7 });
    // floating islets far away
    floatIslet(c, R, 404, 190, 0.6); floatIslet(c, R, 112, 176, 0.42);
    // ---- 3. the faulted back cliff with the fracture
    backCliff(c, R);
    // ---- 4. the great gate in the fracture
    greatGate(c, R);
    // ---- 5. plaza floor
    plaza(c, R, n);
    // ---- 6. left terrace + ruined colonnade + shrine + stele
    colonnade(c, R);
    // ---- 7. dais, fracture crack, braziers (static parts)
    daisAndCrack(c, R);
    for (const b of RUIN.braziers) brazier(c, b[0], b[1]);
    // ---- 8. foreground
    ruinsForeground(c, R);
    // ---- 9. grade
    c.fillStyle = radg(c, 640, 360, 320, 720, [[0, 'rgba(14,8,30,0)'], [1, 'rgba(14,8,30,0.5)']]); c.fillRect(0, 0, W, H);
  }
  function shatteredMoon(c, R, x, y, r) {
    glow(c, x, y, r * 4.2, '#d8c8ff', 0.22);
    glow(c, x, y, r * 1.8, '#fff0e0', 0.25);
    const crack = [[x - r * 1.3, y - r * 0.5], [x - r * 0.5, y - r * 0.2], [x - r * 0.2, y + r * 0.15], [x + r * 0.25, y - r * 0.05], [x + r * 0.6, y + r * 0.3], [x + r * 1.3, y + r * 0.2]];
    const half = (upper, ox, oy, rot) => {
      c.save(); c.translate(x + ox, y + oy); c.rotate(rot); c.translate(-x, -y);
      c.beginPath(); c.moveTo(crack[0][0], crack[0][1]); for (const p of crack) c.lineTo(p[0], p[1]);
      c.lineTo(x + r * 1.4, upper ? y - r * 1.5 : y + r * 1.5); c.lineTo(x - r * 1.4, upper ? y - r * 1.5 : y + r * 1.5); c.closePath(); c.clip();
      ell(c, x, y, r, r);
      c.fillStyle = radg(c, x, y, 0, r * 1.05, [[0, '#fff6ea'], [0.7, '#eadcd0'], [1, '#c8b4c8']], x - r * 0.3, y - r * 0.35); c.fill();
      const Rm = mk(upper ? 61 : 62);
      for (let i = 0; i < 9; i++) { const a = Rm() * TAU, d = Rm() * r * 0.8, cr = Rm.range(2, 6); c.fillStyle = 'rgba(150,120,150,0.3)'; ell(c, x + Math.cos(a) * d, y + Math.sin(a) * d, cr, cr * 0.8); c.fill(); c.fillStyle = 'rgba(255,255,255,0.3)'; ell(c, x + Math.cos(a) * d - 0.8, y + Math.sin(a) * d - 0.8, cr * 0.6, cr * 0.4); c.fill(); }
      c.fillStyle = radg(c, x + r * 0.6, y + r * 0.5, r * 0.2, r * 1.4, [[0, 'rgba(90,60,120,0.4)'], [1, 'rgba(90,60,120,0)']]); c.fillRect(x - r, y - r, r * 2, r * 2);
      c.restore();
    };
    half(true, -2, -3, -0.03);
    half(false, 5, 6, 0.06);
    // glowing seam light between the halves
    c.save(); c.translate(1.5, 1.5); c.strokeStyle = 'rgba(255,200,140,0.55)'; c.lineWidth = 1.6;
    pline(c, crack.slice(1, 5)); c.stroke(); c.restore();
    // debris arc
    c.save(); c.translate(x, y); c.rotate(-0.35);
    c.strokeStyle = 'rgba(230,220,255,0.14)'; c.lineWidth = 6; c.beginPath(); c.ellipse(0, 0, r * 2.1, r * 0.5, 0, 0, TAU); c.stroke();
    for (let i = 0; i < 34; i++) {
      const a = R() * TAU, k = R.range(0.85, 1.15), px = Math.cos(a) * r * 2.1 * k, py = Math.sin(a) * r * 0.5 * k, s = R.range(1, 4.2);
      if (py < 0 && Math.hypot(px, py) < r * 1.05) continue;
      c.fillStyle = rgba(R() < 0.5 ? '#f2e6dc' : '#c8b8d0', R.range(0.55, 0.95));
      poly(c, [[px - s, py], [px - s * 0.2, py - s * 0.8], [px + s, py - s * 0.2], [px + s * 0.3, py + s * 0.7]]); c.fill();
    }
    c.restore();
  }
  function floatIslet(c, R, x, y, s) {
    glow(c, x, y + 4 * s, 40 * s, '#ffb870', 0.15);
    c.fillStyle = '#4a3a62'; poly(c, [[x - 30 * s, y], [x - 20 * s, y - 7 * s], [x + 10 * s, y - 9 * s], [x + 30 * s, y - 2 * s], [x + 12 * s, y + 14 * s], [x + 2 * s, y + 30 * s], [x - 8 * s, y + 14 * s]]); c.fill();
    c.fillStyle = 'rgba(255,184,160,0.5)'; poly(c, [[x - 20 * s, y - 7 * s], [x + 10 * s, y - 9 * s], [x + 30 * s, y - 2 * s], [x - 30 * s, y]]); c.fill();
    c.strokeStyle = 'rgba(255,190,110,0.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 12 * s, y + 6 * s); c.lineTo(x + 4 * s, y + 4 * s); c.lineTo(x + 2 * s, y + 18 * s); c.stroke();
  }
  function backCliff(c, R) {
    const topL = [[420, 318], [430, 252], [452, 222], [478, 206], [504, 172], [540, 152], [574, 124], [612, 100], [650, 80], [684, 66]];
    const topR = [[756, 62], [790, 72], [830, 66], [866, 80], [904, 60], [940, 70], [980, 64]];
    const leftPart = topL.concat([[690, 40], [706, 112], [716, 318]]);
    const rightPart = [[724, 318], [734, 112], [748, 40]].concat(topR, [[980, 318]]);
    const cols = ['#4b3d63', '#5a4a72', '#3f3356', '#6a5880', '#54446c', '#7a6690', '#3a2e50', '#6a4a68'];
    const paintSide = (pts, x0, x1, off, seed) => {
      c.save(); poly(c, pts); c.clip();
      strata(c, { x0, x1, y0: 20 + off, y1: 330 + off, cols, hMin: 8, hMax: 22, wob: 4, tilt: 0.07, seed: 9700, dark: 'rgba(16,8,30,0.45)', light: 'rgba(220,190,240,0.12)', fine: 3 });
      grooves(c, R, { n: 22, x0, x1, yTop: () => 70, drop: 180, lenMin: 30, lenMax: 130, wMin: 1, wMax: 3, dark: 'rgba(12,6,24,0.35)', light: 'rgba(220,200,255,0.1)' });
      speckle(c, R, x0, 40, x1, 330, 1100, ['rgba(10,6,24,0.3)', 'rgba(220,200,255,0.1)'], 1.5);
      // dusk afterglow on upper faces, cool depth lower; warm light near the gate
      c.fillStyle = lin(c, 0, 60, 0, 318, [[0, 'rgba(255,170,160,0.22)'], [0.4, 'rgba(255,170,160,0)'], [1, 'rgba(20,10,40,0.35)']]); c.fillRect(x0, 20, x1 - x0, 310);
      c.fillStyle = radg(c, 720, 250, 10, 220, [[0, 'rgba(255,170,90,0.4)'], [1, 'rgba(255,170,90,0)']]); c.fillRect(x0, 20, x1 - x0, 310);
      c.restore();
    };
    paintSide(leftPart, 410, 710, 0, 1);
    paintSide(rightPart, 728, 980, 24, 2); // fault: the right block is displaced downward
    // the fracture interior (between the blocks): open sky at the top, amber depth lower down
    c.fillStyle = lin(c, 0, 40, 0, 116, [[0, '#3a3068'], [0.55, '#6a3e5e'], [1, '#e8904e']]);
    poly(c, [[690, 40], [748, 40], [734, 114], [706, 114]]); c.fill();
    glow(c, 720, 110, 60, '#ffb860', 0.4);
    // fracture lips lit by the glow, and the fault trace continuing down both sides of the niche
    c.strokeStyle = 'rgba(255,190,120,0.75)'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(690, 40); c.lineTo(706, 114); c.moveTo(748, 40); c.lineTo(734, 114); c.stroke();
    // carved niche gallery and a glyph frieze along the cliff
    const niche = (x, y, s) => {
      c.fillStyle = 'rgba(16,8,30,0.65)'; c.beginPath(); c.moveTo(x - 7 * s, y); c.lineTo(x - 7 * s, y - 14 * s); c.arc(x, y - 14 * s, 7 * s, Math.PI, TAU); c.lineTo(x + 7 * s, y); c.closePath(); c.fill();
      c.fillStyle = 'rgba(160,140,190,0.6)'; ell(c, x, y - 8 * s, 3 * s, 5 * s); c.fill(); ell(c, x, y - 15 * s, 2.4 * s, 2.4 * s); c.fill();
      c.strokeStyle = 'rgba(255,190,170,0.35)'; c.lineWidth = 1; c.beginPath(); c.arc(x, y - 14 * s, 8 * s, Math.PI, TAU); c.stroke();
    };
    for (let i = 0; i < 4; i++) niche(494 + i * 32, 246 - i * 3, 0.85);
    for (let i = 0; i < 4; i++) niche(850 + i * 30, 240 + (i % 2) * 4, 0.85);
    // frieze band: a carved relief strip of abstract stone-creature motifs (diamonds, eyes, strata ticks)
    const frieze = (x0, x1, y0, dy) => {
      c.fillStyle = 'rgba(16,8,30,0.28)'; poly(c, [[x0, y0 - 9], [x1, y0 - 9 + dy], [x1, y0 + 3 + dy], [x0, y0 + 3]]); c.fill();
      c.strokeStyle = 'rgba(255,190,140,0.3)'; c.lineWidth = 1;
      for (let x = x0 + 6, i = 0; x < x1 - 6; x += 12, i++) {
        const y = y0 - 3 + (x - x0) / (x1 - x0) * dy;
        c.beginPath();
        if (i % 3 === 0) { c.moveTo(x - 3.5, y); c.lineTo(x, y - 4); c.lineTo(x + 3.5, y); c.lineTo(x, y + 4); c.closePath(); }
        else if (i % 3 === 1) { c.ellipse(x, y, 3.6, 2, 0, 0, TAU); c.moveTo(x + 0.8, y); c.arc(x, y, 0.8, 0, TAU); }
        else { for (let k = -1; k <= 1; k++) { c.moveTo(x - 3, y + k * 2.4); c.lineTo(x + 3, y + k * 2.4); } }
        c.stroke();
      }
    };
    frieze(468, 616, 276, -3); frieze(826, 956, 274, 0);
    // rose rim light along the skyline
    c.strokeStyle = 'rgba(255,180,170,0.6)'; c.lineWidth = 1.6; pline(c, topL.slice(1)); c.stroke(); pline(c, topR); c.stroke();
    // teal crystals sprouting from the fault trace above the niche
    crystalCluster(c, R, 702, 132, 0.3, '#a8fff0', '#3ab8b0', '#e8fffa', '#7fe3d4', 0.3);
    crystalCluster(c, R, 612, 182, 0.32, '#a8fff0', '#3ab8b0', '#e8fffa', '#7fe3d4', 0.3);
    crystalCluster(c, R, 838, 172, 0.28, '#a8fff0', '#3ab8b0', '#e8fffa', '#7fe3d4', 0.3);
  }
  function greatGate(c, R) {
    // The guardian's empty niche: a vast arched recess cut into the fault, its stone doors swung open,
    // amber light breathing out of the depth (the colossus stands in front of it).
    const gx = 720, by = 316, ay = 204, ro = 94, ri = 74;
    // light spilling out of the niche onto the plaza
    c.save(); c.globalCompositeOperation = 'screen';
    c.fillStyle = lin(c, 0, by, 0, 520, [[0, 'rgba(255,180,100,0.32)'], [1, 'rgba(255,170,90,0)']]);
    poly(c, [[650, by], [790, by], [930, 520], [510, 520]]); c.fill();
    c.restore();
    // outer frame (voussoirs + jambs)
    const frame = () => { c.beginPath(); c.moveTo(gx - ro, by); c.lineTo(gx - ro, ay); c.arc(gx, ay, ro, Math.PI, TAU); c.lineTo(gx + ro, by); c.closePath(); };
    const hole = () => { c.beginPath(); c.moveTo(gx - ri, by); c.lineTo(gx - ri, ay); c.arc(gx, ay, ri, Math.PI, TAU); c.lineTo(gx + ri, by); c.closePath(); };
    shadowE(c, gx, by, ro * 1.3, 10, 0.4, '#0a0614');
    frame(); c.fillStyle = lin(c, gx - ro, 0, gx + ro, 0, [[0, '#4a3c64'], [0.3, '#6a5884'], [0.7, '#76628e'], [1, '#4a3c62']]); c.fill();
    c.save(); frame(); c.clip();
    c.strokeStyle = 'rgba(16,8,30,0.45)'; c.lineWidth = 1.2;
    for (let a = Math.PI; a <= TAU + 0.01; a += Math.PI / 11) { c.beginPath(); c.moveTo(gx + Math.cos(a) * ri, ay + Math.sin(a) * ri); c.lineTo(gx + Math.cos(a) * ro, ay + Math.sin(a) * ro); c.stroke(); }
    for (let y = ay + 18; y < by; y += 19) { c.beginPath(); c.moveTo(gx - ro, y); c.lineTo(gx - ri, y); c.moveTo(gx + ri, y); c.lineTo(gx + ro, y); c.stroke(); }
    c.fillStyle = radg(c, gx, by - 40, 20, 160, [[0, 'rgba(255,170,90,0.35)'], [1, 'rgba(255,170,90,0)']]); c.fillRect(gx - ro, ay - ro, ro * 2, by - ay + ro);
    speckle(c, R, gx - ro, ay - ro, gx + ro, by, 500, ['rgba(16,8,30,0.3)', 'rgba(220,200,255,0.12)'], 1.4);
    c.restore();
    c.strokeStyle = 'rgba(255,190,170,0.5)'; c.lineWidth = 1.6; c.beginPath(); c.arc(gx, ay, ro, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    // niche interior: dark vault above, amber depth below, receding inner arch and steps
    hole(); c.fillStyle = lin(c, 0, ay - ri, 0, by, [[0, '#24142e'], [0.35, '#4e2a40'], [0.7, '#b05e40'], [1, '#ffc274']]); c.fill();
    c.save(); hole(); c.clip();
    c.fillStyle = 'rgba(30,14,34,0.45)'; c.beginPath(); c.moveTo(gx - 44, by); c.lineTo(gx - 44, ay + 10); c.arc(gx, ay + 10, 44, Math.PI, TAU); c.lineTo(gx + 44, by); c.closePath(); c.fill();
    glow(c, gx, by - 30, 70, '#ffe2a0', 0.55);
    c.fillStyle = 'rgba(90,40,40,0.35)';
    for (let k = 0; k < 6; k++) { const y = ay + 40 + k * 13, w = 26 + k * 9; c.fillRect(gx - w / 2, y, w, 2); }
    // rune lines on the inner jambs
    c.strokeStyle = 'rgba(255,196,120,0.55)'; c.lineWidth = 1.2;
    for (const sx of [-1, 1]) for (let y = ay - 20; y < by - 16; y += 20) { const x = gx + sx * (ri - 9); c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x, y - 6); c.lineTo(x + 4, y); c.lineTo(x, y + 6); c.closePath(); c.stroke(); }
    c.restore();
    c.strokeStyle = 'rgba(255,180,110,0.7)'; c.lineWidth = 1.4; c.beginPath(); c.arc(gx, ay, ri, Math.PI, TAU); c.stroke();
    // the two stone doors, swung open against the jambs
    for (const sx of [-1, 1]) {
      const x0 = gx + sx * ri, x1 = gx + sx * (ri - 20);
      c.fillStyle = lin(c, x0, 0, x1, 0, [[0, '#2e2440'], [1, '#4a3c5e']]);
      poly(c, [[x0, ay - 6], [x1, ay + 6], [x1, by - 8], [x0, by]]); c.fill();
      c.strokeStyle = 'rgba(255,190,110,0.5)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(lerp(x0, x1, 0.5), ay + 12); c.lineTo(lerp(x0, x1, 0.5), by - 14); c.stroke();
      c.strokeStyle = 'rgba(255,200,140,0.4)'; c.beginPath(); c.moveTo(x1, ay + 6); c.lineTo(x1, by - 8); c.stroke();
    }
    const ex = RUIN.emblem[0], ey = RUIN.emblem[1] - 4;
    c.fillStyle = '#3a2e4c'; ell(c, ex, ey, 15, 15); c.fill();
    c.strokeStyle = '#c89a6a'; c.lineWidth = 2; ell(c, ex, ey, 13, 13); c.stroke();
    c.fillStyle = '#ffcf80'; poly(c, [[ex, ey - 10], [ex + 6, ey], [ex, ey + 10], [ex - 6, ey]]); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.6)'; poly(c, [[ex, ey - 10], [ex - 6, ey], [ex - 2, ey]]); c.fill();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; c.fillStyle = 'rgba(255,200,130,0.7)'; ell(c, ex + Math.cos(a) * 19, ey + Math.sin(a) * 19 * 0.7, 1.4, 1.4); c.fill(); }
    // steps down to the plaza
    for (let k = 0; k < 4; k++) {
      const y = by - 4 + k * 5, w = 100 + k * 22;
      c.fillStyle = k % 2 ? '#6a5880' : '#5e4e74'; c.fillRect(gx - w / 2, y, w, 5);
      c.fillStyle = 'rgba(255,190,120,0.4)'; c.fillRect(gx - w / 2, y, w, 1.2);
    }
  }
  function plaza(c, R, n) {
    const y0 = 314;
    c.fillStyle = lin(c, 0, y0, 0, H, [[0, '#a08496'], [0.25, '#8c7494'], [0.6, '#786688'], [1, '#625476']]);
    c.fillRect(0, y0, W, H - y0);
    c.fillStyle = lin(c, 0, y0, 0, y0 + 26, [[0, 'rgba(255,190,170,0.35)'], [1, 'rgba(255,190,170,0)']]); c.fillRect(0, y0, W, 26);
    // perspective flagstones converging toward the gate
    const VX = 720, VY = 150, tileW = 74;
    const colX = (xb, y) => VX + (xb - VX) * (y - VY) / (600 - VY);
    let yy = y0 + 2, hh = 9, k = 0;
    while (yy < H + 10) {
      const ya = yy, yb = yy + hh, off = (k % 2) * tileW * 0.5;
      for (let xb = -1600 + off; xb < 2600; xb += tileW) {
        const q = [[colX(xb, ya), ya], [colX(xb + tileW, ya), ya], [colX(xb + tileW, yb), yb], [colX(xb, yb), yb]];
        if (q[1][0] < -30 || q[0][0] > 990) continue;
        const v = R.range(-1, 1);
        c.fillStyle = v > 0 ? rgba('#ffe8f0', v * 0.045) : rgba('#140a20', -v * 0.07);
        poly(c, q); c.fill();
        if (R() < 0.1) { c.fillStyle = 'rgba(20,10,30,0.12)'; poly(c, q); c.fill(); }
        if (R() < 0.12) cracks(c, R, lerp(q[0][0], q[1][0], R()), lerp(ya, yb, R()), R.range(8, 20) * (hh / 20), R.range(0, TAU), 1, 'rgba(16,8,30,0.25)', null);
        c.strokeStyle = 'rgba(16,8,30,0.2)'; c.lineWidth = 0.8 + hh / 40;
        c.beginPath(); c.moveTo(q[0][0], q[0][1]); c.lineTo(q[1][0], q[1][1]); c.moveTo(q[1][0], q[1][1]); c.lineTo(q[2][0], q[2][1]); c.stroke();
        c.strokeStyle = 'rgba(255,220,240,0.06)'; c.beginPath(); c.moveTo(q[0][0] + 1, q[0][1] + 1.2); c.lineTo(q[1][0] - 1, q[1][1] + 1.2); c.stroke();
      }
      yy = yb; hh *= 1.16; k++;
    }
    // sand drifts covering the tiles (left side, along the terrace and bottom edge)
    const drift = (x, y, rx, ry, a) => { for (let i = 0; i < 40; i++) { c.fillStyle = rgba('#a88a8c', a); ell(c, x + R.range(-rx, rx) * 0.7, y + R.range(-ry, ry) * 0.5, rx * R.range(0.3, 0.7), ry * R.range(0.3, 0.7)); c.fill(); } };
    drift(150, 560, 220, 50, 0.06); drift(80, 420, 140, 40, 0.06); drift(330, 338, 220, 18, 0.06); drift(930, 380, 100, 40, 0.05); drift(560, 590, 200, 30, 0.05);
    grain(c, R, 0, y0, W, H, 3400, 'rgba(255,230,240,0.1)', 'rgba(16,8,30,0.14)');
    // gate light on the plaza
    c.save(); c.globalCompositeOperation = 'screen';
    c.fillStyle = radg(c, 720, 420, 10, 230, [[0, 'rgba(255,176,100,0.3)'], [1, 'rgba(255,176,100,0)']]);
    c.save(); c.translate(720, 420); c.scale(1, 0.42); c.translate(-720, -420); c.fillRect(470, 100, 500, 640); c.restore();
    c.restore();
    // rubble
    for (let i = 0; i < 160; i++) {
      const x = R.range(-10, W + 10), y = R.range(y0 + 6, H + 4);
      if (Math.hypot((x - 720) / 170, (y - 432) / 60) < 1 && R() < 0.9) continue;
      const s = (0.3 + (y - 300) / 300) * R.range(0.5, 1.2);
      pebble(c, x, y, 5 * s, 2.8 * s, R.pick(['#5a4a6e', '#6a5880', '#4a3c5e']), 'rgba(230,210,240,0.35)', 0.3);
    }
  }
  function colonnade(c, R) {
    // terrace platform with block masonry
    const ty = 296;
    c.fillStyle = '#5a4a72'; c.fillRect(-10, ty, 440, 4);
    c.fillStyle = lin(c, 0, ty + 4, 0, 316, [[0, '#4a3c62'], [1, '#3a2e50']]); c.fillRect(-10, ty + 4, 440, 12);
    c.strokeStyle = 'rgba(16,8,30,0.45)'; c.lineWidth = 1;
    for (let x = -10; x < 430; x += 26) { c.beginPath(); c.moveTo(x, ty + 4); c.lineTo(x, 316); c.stroke(); }
    c.beginPath(); c.moveTo(-10, ty + 10); c.lineTo(430, ty + 10); c.stroke();
    c.fillStyle = 'rgba(255,190,170,0.4)'; c.fillRect(-10, ty, 440, 1.2);
    for (let k = 0; k < 3; k++) { c.fillStyle = k % 2 ? '#56466e' : '#4e4066'; c.fillRect(430 + k * 6, ty + 4 + k * 4, 30 - k * 6, 4); }
    // columns (back to front: tall intact, broken stubs)
    const col = (x, h, broken, w) => {
      w = w || 22;
      const yb = ty, yt = yb - h;
      shadowE(c, x + 10, yb + 1, w, 3, 0.35);
      c.fillStyle = '#6a5880'; c.fillRect(x - w / 2 - 4, yb - 7, w + 8, 7);
      const shaft = broken ? [[x - w / 2, yb - 7], [x - w / 2 + 1, yt + 6], [x - w / 4, yt], [x - 1, yt + 7], [x + w / 5, yt - 3], [x + w / 2 - 1, yt + 5], [x + w / 2, yb - 7]] : [[x - w / 2, yb - 7], [x - w / 2 + 1.5, yt], [x + w / 2 - 1.5, yt], [x + w / 2, yb - 7]];
      c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [[0, '#8a86b8'], [0.18, '#62568a'], [0.55, '#4e406c'], [0.85, '#6a4a6a'], [1, '#8a5a60']]);
      poly(c, shaft); c.fill();
      c.save(); poly(c, shaft); c.clip();
      c.strokeStyle = 'rgba(16,8,30,0.3)'; c.lineWidth = 1;
      for (let fx = -w / 2 + 4; fx < w / 2; fx += 4.5) { c.beginPath(); c.moveTo(x + fx, yb); c.lineTo(x + fx, yt - 10); c.stroke(); }
      for (let y = yb - 26; y > yt; y -= 24) { c.strokeStyle = 'rgba(16,8,30,0.4)'; c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + w, y); c.stroke(); }
      c.restore();
      c.strokeStyle = 'rgba(190,200,255,0.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(shaft[0][0] + 0.5, shaft[0][1]); c.lineTo(shaft[1][0] + 0.5, shaft[1][1]); c.stroke();
      if (!broken) {
        c.fillStyle = '#6a5880'; c.fillRect(x - w / 2 - 6, yt - 6, w + 12, 6);
        c.fillStyle = '#7a6890'; c.fillRect(x - w / 2 - 8, yt - 12, w + 16, 6);
        c.fillStyle = 'rgba(200,200,255,0.35)'; c.fillRect(x - w / 2 - 8, yt - 12, w + 16, 1.4);
      }
    };
    col(60, 108, true); col(142, 138, false); col(222, 136, false); col(302, 70, true); col(380, 34, true);
    // architrave fragment spanning the two intact columns
    c.fillStyle = lin(c, 0, 146, 0, 160, [[0, '#7a6890'], [1, '#4e4068']]); poly(c, [[126, 160], [126, 148], [240, 144], [244, 156]]); c.fill();
    c.strokeStyle = 'rgba(255,180,120,0.35)'; c.lineWidth = 1;
    for (let x = 136; x < 236; x += 12) { c.beginPath(); c.arc(x, 153, 2.6, 0, TAU); c.stroke(); }
    c.fillStyle = 'rgba(200,200,255,0.35)'; poly(c, [[126, 148], [240, 144], [240, 145.4], [126, 149.4]]); c.fill();
    // fallen drums
    for (const d of [[338, 300, 14], [410, 304, 11], [262, 306, 9]]) {
      shadowE(c, d[0] + 6, d[1] + 2, d[2] * 2, 4, 0.35);
      c.fillStyle = lin(c, 0, d[1] - d[2], 0, d[1], [[0, '#7a6890'], [1, '#4a3c62']]); c.fillRect(d[0] - d[2] * 1.4, d[1] - d[2] * 1.4, d[2] * 2.8, d[2] * 1.4);
      c.fillStyle = '#8a7aa0'; ell(c, d[0] + d[2] * 1.4, d[1] - d[2] * 0.7, d[2] * 0.4, d[2] * 0.7); c.fill();
      c.strokeStyle = 'rgba(16,8,30,0.35)'; c.lineWidth = 0.8; ell(c, d[0] + d[2] * 1.4, d[1] - d[2] * 0.7, d[2] * 0.25, d[2] * 0.45); c.stroke();
    }
    // the elder's little shrine: altar stone, offerings, candle
    const sx = 300, sy = 316;
    c.fillStyle = '#5a4a72'; c.fillRect(sx - 16, sy - 12, 32, 12); c.fillStyle = '#6a5a84'; c.fillRect(sx - 18, sy - 15, 36, 4);
    c.fillStyle = 'rgba(255,200,160,0.35)'; c.fillRect(sx - 18, sy - 15, 36, 1);
    c.fillStyle = '#f2e6d0'; c.fillRect(sx - 9, sy - 23, 3, 8); c.fillRect(sx + 6, sy - 21, 3, 6);
    glow(c, sx - 7.5, sy - 25, 14, '#ffcf80', 0.6); glow(c, sx + 7.5, sy - 23, 10, '#ffcf80', 0.5);
    c.fillStyle = '#7fe3d4'; poly(c, [[sx - 1, sy - 15], [sx + 1.5, sy - 24], [sx + 4, sy - 15]]); c.fill();
    // standing stele with runes
    const stx = 470, sty = 312;
    shadowE(c, stx + 8, sty + 1, 18, 4, 0.35);
    c.fillStyle = lin(c, stx - 12, 0, stx + 12, 0, [[0, '#8a80b0'], [0.3, '#5a4a76'], [1, '#3e3256']]);
    poly(c, [[stx - 12, sty], [stx - 11, sty - 52], [stx - 4, sty - 62], [stx + 8, sty - 60], [stx + 12, sty - 48], [stx + 12, sty]]); c.fill();
    c.strokeStyle = 'rgba(127,227,212,0.55)'; c.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) { const y = sty - 50 + i * 11; c.beginPath(); c.moveTo(stx - 5, y); c.lineTo(stx + 5, y + 3); c.moveTo(stx, y - 2); c.lineTo(stx, y + 6); c.stroke(); }
  }
  function daisAndCrack(c, R) {
    const dx = RUIN.dais[0], dy = RUIN.dais[1];
    const ring = (rx, ry, w) => {
      c.strokeStyle = 'rgba(16,8,30,0.35)'; c.lineWidth = w; ell(c, dx, dy + 1.2, rx, ry); c.stroke();
      c.strokeStyle = 'rgba(255,200,140,0.2)'; c.lineWidth = 1; ell(c, dx, dy, rx, ry); c.stroke();
    };
    c.fillStyle = 'rgba(30,16,40,0.12)'; ell(c, dx, dy, 152, 44); c.fill();
    ring(150, 43, 2.4); ring(122, 35, 1.8); ring(70, 20, 1.6);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU, x = dx + Math.cos(a) * 136, y = dy + Math.sin(a) * 39;
      c.strokeStyle = 'rgba(255,196,130,0.3)'; c.lineWidth = 1.2;
      c.beginPath(); if (i % 2) { c.moveTo(x - 3, y); c.lineTo(x, y - 2); c.lineTo(x + 3, y); } else { c.moveTo(x, y - 2.5); c.lineTo(x, y + 2.5); c.moveTo(x - 2.5, y); c.lineTo(x + 2.5, y); } c.stroke();
    }
    // the fracture running out of the gate through the plaza
    const cr = RUIN.crack;
    c.strokeStyle = 'rgba(16,6,24,0.6)'; c.lineWidth = 4; pline(c, cr); c.stroke();
    c.strokeStyle = 'rgba(255,170,90,0.35)'; c.lineWidth = 1.4; pline(c, cr); c.stroke();
    for (let i = 1; i < cr.length - 1; i += 2) cracks(c, R, cr[i][0], cr[i][1], 30, i % 4 ? 0.3 : Math.PI - 0.3, 2, 'rgba(16,6,24,0.4)', null);
  }
  function brazier(c, x, y) {
    shadowE(c, x + 6, y + 1, 16, 3.6, 0.4);
    c.strokeStyle = '#2e2440'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x - 3, y - 22); c.moveTo(x + 9, y); c.lineTo(x + 3, y - 22); c.moveTo(x, y); c.lineTo(x, y - 22); c.stroke();
    c.fillStyle = '#4a3c5a'; poly(c, [[x - 12, y - 30], [x + 12, y - 30], [x + 7, y - 21], [x - 7, y - 21]]); c.fill();
    c.fillStyle = 'rgba(255,190,110,0.5)'; c.fillRect(x - 12, y - 30, 24, 1.4);
  }
  function ruinsForeground(c, R) {
    // toppled column capital, bottom-left
    shadowE(c, 70, 598, 120, 14, 0.5, '#0a0614');
    c.fillStyle = lin(c, 0, 520, 0, 600, [[0, '#4e4068'], [1, '#221a34']]);
    poly(c, [[-20, 600], [-20, 540], [20, 528], [110, 534], [140, 560], [132, 600]]); c.fill();
    c.strokeStyle = 'rgba(16,8,30,0.5)'; c.lineWidth = 1.2;
    for (let x = 0; x < 130; x += 9) { c.beginPath(); c.moveTo(x, 534); c.lineTo(x + 8, 600); c.stroke(); }
    c.fillStyle = '#5a4a72'; c.beginPath(); c.ellipse(118, 566, 24, 34, 0.15, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(190,200,255,0.4)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(118, 566, 24, 34, 0.15, -2.2, 0.4); c.stroke();
    c.strokeStyle = 'rgba(16,8,30,0.4)'; c.lineWidth = 1; c.beginPath(); c.ellipse(118, 566, 12, 18, 0.15, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(190,200,255,0.45)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-20, 540); c.lineTo(20, 528); c.lineTo(110, 534); c.stroke();
    for (let i = 0; i < 10; i++) { const x = R.range(130, 175), y = R.range(578, 600), s = R.range(0.8, 1.6); pebble(c, x, y, 6 * s, 3.4 * s, '#3e3256', 'rgba(190,200,255,0.3)', 0.4); }
    // teal crystal cluster and broken slab, bottom-right
    c.fillStyle = lin(c, 0, 540, 0, 600, [[0, '#3e3258'], [1, '#1a1428']]);
    poly(c, [[834, 600], [850, 566], [900, 548], [980, 552], [980, 600]]); c.fill();
    c.strokeStyle = 'rgba(190,200,255,0.35)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(850, 566); c.lineTo(900, 548); c.lineTo(980, 552); c.stroke();
    crystalCluster(c, R, 912, 568, 1.3, '#a8fff0', '#2a9a9a', '#e8fffa', '#7fe3d4', 0.38);
    crystalCluster(c, R, 872, 588, 0.7, '#a8fff0', '#2a9a9a', '#e8fffa', '#7fe3d4', 0.25);
  }
  function liveRuins(c, t, rnd) {
    const D = LIVE.ruins || (LIVE.ruins = buildRuinsLive(rnd));
    // star twinkle
    for (const s of D.stars) { const a = Math.sin(t * s.f + s.p); if (a > 0.6) sparkle(c, s.x, s.y, 3 + 3 * a, '#f2f0ff', (a - 0.6) * 2); }
    // emblem + fracture glow pulse
    const p = 0.5 + 0.5 * Math.sin(t * 1.6);
    glow(c, RUIN.emblem[0], RUIN.emblem[1] - 4, 30 + p * 10, '#ffc070', 0.25 + p * 0.25);
    glow(c, 720, 120, 50, '#ffb060', 0.12 + p * 0.1);
    // floating strata slabs drifting in the fracture
    RUIN.slabs.forEach((s, i) => {
      const y = s[1] + Math.sin(t * 0.9 + i * 1.7) * 3.2, x = s[0] + Math.sin(t * 0.5 + i) * 1.2, w = s[2], h = s[3];
      c.save(); c.translate(x, y); c.rotate(s[4] + Math.sin(t * 0.7 + i) * 0.04);
      c.fillStyle = '#5a4a72'; poly(c, [[-w / 2, 0], [-w / 2 + 2, -h * 0.6], [w / 2 - 1, -h * 0.7], [w / 2, 0], [w * 0.2, h * 0.6], [-w * 0.25, h * 0.5]]); c.fill();
      c.fillStyle = 'rgba(255,184,160,0.45)'; poly(c, [[-w / 2 + 2, -h * 0.6], [w / 2 - 1, -h * 0.7], [w / 2 - 3, -h * 0.4], [-w / 2 + 3, -h * 0.3]]); c.fill();
      c.strokeStyle = 'rgba(255,190,110,' + (0.55 + 0.35 * p).toFixed(3) + ')'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(-w * 0.25, h * 0.5); c.lineTo(w * 0.2, h * 0.6); c.lineTo(w / 2, 0); c.stroke();
      c.restore();
    });
    // dais runes breathing
    c.strokeStyle = 'rgba(255,196,130,' + (0.1 + 0.16 * p).toFixed(3) + ')'; c.lineWidth = 2;
    ell(c, RUIN.dais[0], RUIN.dais[1], 136, 39); c.stroke();
    c.strokeStyle = 'rgba(255,170,90,' + (0.12 + 0.22 * (0.5 + 0.5 * Math.sin(t * 2.1 + 1))).toFixed(3) + ')'; c.lineWidth = 1.6;
    pline(c, RUIN.crack); c.stroke();
    // braziers
    RUIN.braziers.forEach((b, i) => {
      const fl = 0.75 + 0.25 * Math.sin(t * 10 + i * 2) * Math.sin(t * 6.3 + i);
      glow(c, b[0], b[1] - 36, 34, '#ff9a40', 0.35 * fl);
      c.fillStyle = '#ff8a3a'; poly(c, [[b[0] - 9, b[1] - 30], [b[0] - 5, b[1] - 42 * fl], [b[0] - 1, b[1] - 36], [b[0] + 2, b[1] - 50 * fl], [b[0] + 5, b[1] - 38], [b[0] + 9, b[1] - 30]]); c.fill();
      c.fillStyle = '#ffe08a'; poly(c, [[b[0] - 5, b[1] - 30], [b[0] - 1, b[1] - 38 * fl], [b[0] + 2, b[1] - 34], [b[0] + 5, b[1] - 30]]); c.fill();
    });
    // embers rising from braziers and the gate
    for (const e of D.embers) {
      const k = (t * e.v + e.o) % 1, src = e.src < 2 ? RUIN.braziers[e.src] : [720, 300];
      const x = src[0] + Math.sin(t * e.f + e.p) * 8 * k + e.dx * k, y = src[1] - 40 - k * e.h;
      c.fillStyle = 'rgba(255,' + (170 + Math.floor(60 * (1 - k))) + ',100,' + (0.8 * (1 - k)).toFixed(3) + ')'; c.fillRect(x, y, 1.6, 1.6);
    }
    // dust in the cool air
    for (const m of D.dust) {
      const x = ((m.x + t * m.v) % 1000 + 1000) % 1000 - 20, y = m.y + Math.sin(t * m.f + m.p) * 6;
      c.fillStyle = 'rgba(220,210,255,' + (0.2 + 0.15 * Math.sin(t + m.p)).toFixed(3) + ')'; c.fillRect(x, y, m.s, m.s);
    }
    // crystal glints
    RUIN.glints.forEach((g, i) => { const a = Math.sin(t * 1.4 + i * 2.1); if (a > 0.55) sparkle(c, g[0], g[1], 6 * a, '#e8fffa', (a - 0.55) * 2.2); });
  }
  function buildRuinsLive(rnd) {
    const r = rnd(50597), D = { stars: [], embers: [], dust: [] };
    for (let i = 0; i < 12; i++) D.stars.push({ x: r() * W, y: 46 + r() * 160, f: 0.5 + r() * 1.2, p: r() * TAU });
    for (let i = 0; i < 34; i++) D.embers.push({ src: i % 3, v: 0.18 + r() * 0.25, o: r(), f: 1 + r() * 2, p: r() * TAU, dx: (r() - 0.5) * 30, h: 60 + r() * 120 });
    for (let i = 0; i < 22; i++) D.dust.push({ x: r() * 1000, y: 160 + r() * 420, v: 4 + r() * 8, f: 0.4 + r() * 0.6, p: r() * TAU, s: 1 + r() * 1.2 });
    return D;
  }

  // ------------------------------------------------------------------ registry
  const LIVE = {};
  const wrap = (fn) => (ctx, rnd) => { RF = rnd; try { fn(ctx); } finally { RF = null; } };
  G.BACKDROP_ART.canyon_0 = { paint: wrap(paintCamp), live: liveCamp };
  G.BACKDROP_ART.canyon_1 = { paint: wrap(paintEcho), live: liveEcho };
  G.BACKDROP_ART.canyon_2 = { paint: wrap(paintRuins), live: liveRuins };
})();
