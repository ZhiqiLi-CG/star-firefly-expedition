// 炽岩星 (pyra) — hand-painted backdrops for its three areas, registered as
// G.BACKDROP_ART['volcano_0' | 'volcano_1' | 'volcano_2'] (contract: js/scene_art_core.js).
//   volcano_0 余烬营地   dusk landing camp on the ash plains, watched by the Ember Beacon:
//                        a twisted obsidian spire that holds an undying flame in its crown.
//   volcano_1 熔岩河谷   night valley between basalt organ-pipe cliffs; a lava fall pours onto
//                        the Sky Anvil, a mesa shaped like a smith's anvil, and splits into the river.
//   volcano_2 炎心火山口 the guardian's crater: the Flame Heart, a vast ember crystal cradled by
//                        obsidian talons over the caldera, with a rune dais where the guardian waits.
// paint() runs once into a cached canvas; live() adds the cheap per-frame life on top.
(function () {
  'use strict';
  const G = window.G;
  if (!G || !G.BACKDROP_ART) return;
  const W = 960, H = 600, TAU = Math.PI * 2;

  // ====================================================================== colour
  const RGB = {};
  function rgb(h) {
    let v = RGB[h];
    if (v) return v;
    let s = h.charAt(0) === '#' ? h.slice(1) : h;
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    const n = parseInt(s, 16);
    v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    RGB[h] = v;
    return v;
  }
  const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
  function rgba(h, a) {
    const v = rgb(h);
    return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + clamp01(a).toFixed(3) + ')';
  }
  function mix(h1, h2, k) {
    k = clamp01(k);
    const a = rgb(h1), b = rgb(h2);
    let s = '#';
    for (let i = 0; i < 3; i++) s += Math.round(a[i] + (b[i] - a[i]) * k).toString(16).padStart(2, '0');
    return s;
  }

  // ====================================================================== random / noise
  function mkR(rnd, seed) {
    const f = rnd(seed);
    f.r = (a, b) => a + (b - a) * f();
    f.i = (a, b) => Math.floor(a + (b - a + 1) * f());
    f.s = () => f() * 2 - 1;
    f.pick = (arr) => arr[Math.floor(f() * arr.length) % arr.length];
    return f;
  }
  function noise1(rnd, seed) {
    const f = rnd(seed), v = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) v[i] = f();
    return (x) => {
      const i = Math.floor(x), t = x - i, s = t * t * (3 - 2 * t);
      return v[i & 1023] + (v[(i + 1) & 1023] - v[i & 1023]) * s;
    };
  }
  // fractal noise, roughly -1..1
  function fbm(rnd, seed, oct) {
    const ns = [];
    for (let o = 0; o < (oct || 4); o++) ns.push(noise1(rnd, seed + o * 977));
    return (x) => {
      let s = 0, a = 1, f = 1, n = 0;
      for (const nn of ns) { s += (nn(x * f) - 0.5) * a; n += a; a *= 0.5; f *= 2.13; }
      return (s / n) * 2.4;
    };
  }

  // ====================================================================== primitives
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.05, rx), Math.max(0.05, ry), rot || 0, 0, TAU); }
  function poly(c, pts) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) c.lineTo(pts[k][0], pts[k][1]);
    c.closePath();
  }
  function curve(c, pts, closed) { // quadratic smoothing through midpoints
    const n = pts.length;
    c.beginPath();
    if (closed) {
      c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
      for (let k = 0; k < n; k++) { const p = pts[k], q = pts[(k + 1) % n]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
      c.closePath();
    } else {
      c.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < n - 1; k++) { const p = pts[k], q = pts[k + 1]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
      c.lineTo(pts[n - 1][0], pts[n - 1][1]);
    }
  }
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); for (const s of stops) g.addColorStop(s[0], s[1]); return g; }
  function rad(c, x, y, r0, r1, stops, x1, y1) {
    const g = c.createRadialGradient(x, y, Math.max(0, r0), x1 == null ? x : x1, y1 == null ? y : y1, Math.max(0.1, r1));
    for (const s of stops) g.addColorStop(s[0], s[1]);
    return g;
  }
  // soft radial light, optionally squashed vertically
  function glow(c, x, y, r, col, a, sy, op) {
    if (r <= 0.5 || a <= 0) return;
    c.save();
    c.globalCompositeOperation = op || 'lighter';
    c.translate(x, y); c.scale(1, sy || 1);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(0.22, rgba(col, a * 0.62));
    g.addColorStop(0.55, rgba(col, a * 0.2)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r);
    c.restore();
  }
  // paint at 1/k resolution and scale up: a cheap, portable blur for atmosphere
  function softLayer(c, k, fn, alpha, op) {
    const s = document.createElement('canvas');
    s.width = Math.ceil(W / k); s.height = Math.ceil(H / k);
    const x = s.getContext('2d');
    x.scale(1 / k, 1 / k); x.lineCap = 'round'; x.lineJoin = 'round';
    fn(x);
    c.save();
    c.globalAlpha = alpha == null ? 1 : alpha;
    if (op) c.globalCompositeOperation = op;
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(s, 0, 0, W, H);
    c.restore();
  }
  function spline(ctrl, per) { // Catmull-Rom through control points of any dimension
    const out = [], n = ctrl.length;
    for (let i = 0; i < n - 1; i++) {
      const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(n - 1, i + 2)];
      for (let k = 0; k < per; k++) {
        const t = k / per, t2 = t * t, t3 = t2 * t, o = [];
        for (let j = 0; j < p1.length; j++) {
          o.push(0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3));
        }
        out.push(o);
      }
    }
    out.push(ctrl[n - 1].slice());
    return out;
  }
  // [x,y,w] samples → closed outline; sq squashes the vertical offset (ground perspective)
  function ribbon(pts, ws, sq) {
    const A = [], B = [];
    sq = sq == null ? 1 : sq;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1];
      const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const w = (pts[i][2] * (ws || 1)) / 2;
      A.push([pts[i][0] - dy * w, pts[i][1] + dx * w * sq]);
      B.push([pts[i][0] + dy * w, pts[i][1] - dx * w * sq]);
    }
    return A.concat(B.reverse());
  }
  function strokePath(c, pts, col, w) {
    c.strokeStyle = col; c.lineWidth = w;
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) c.lineTo(pts[k][0], pts[k][1]);
    c.stroke();
  }
  function shadow(c, x, y, rx, ry, a, col) {
    c.fillStyle = rad(c, x, y, 0, rx, [[0, rgba(col || '#140a20', a)], [0.6, rgba(col || '#140a20', a * 0.55)], [1, rgba(col || '#140a20', 0)]]);
    c.save(); c.translate(x, y); c.scale(1, ry / rx); c.translate(-x, -y);
    c.beginPath(); c.arc(x, y, rx, 0, TAU); c.fill();
    c.restore();
  }
  // pseudo-perspective ground (3/4 view): screen scale grows linearly from s0 at y0 to 1 at y1
  function gmap(y0, y1, s0, sq) {
    const m = (sq * (1 - s0)) / (y1 - y0);
    return {
      Zmax: Math.log(1 / s0) / m,
      p: (X, Z) => { const e = Math.exp(m * Z); return [480 + X * s0 * e, y0 + (sq * s0 * (e - 1)) / m]; },
      sc: (Z) => s0 * Math.exp(m * Z),
    };
  }
  const persp = (y, y0, y1, s0) => s0 + (1 - s0) * clamp01((y - y0) / (y1 - y0));

  // ====================================================================== shared painters
  function ridgePath(c, fn, x0, x1, step, bottom) {
    c.beginPath(); c.moveTo(x0, bottom);
    for (let x = x0; x <= x1 + step; x += step) c.lineTo(x, fn(x));
    c.lineTo(x1 + step, bottom); c.closePath();
  }
  function ridgeRim(c, fn, x0, x1, step, col, w) {
    c.strokeStyle = col; c.lineWidth = w;
    c.beginPath(); c.moveTo(x0, fn(x0));
    for (let x = x0 + step; x <= x1 + step; x += step) c.lineTo(x, fn(x));
    c.stroke();
  }
  // irregular boulder sitting on the ground at (x, y)
  function boulder(c, r, x, y, rx, ry, o) {
    const n = r.i(8, 12), pts = [];
    for (let k = 0; k < n; k++) {
      const a = Math.PI + (k / (n - 1)) * Math.PI, j = 1 + r.s() * 0.17;
      const edge = k === 0 || k === n - 1;
      pts.push([x + Math.cos(a) * rx * j, y + Math.sin(a) * ry * j * (edge ? 0.12 : 1)]);
    }
    pts.push([x + rx * 0.85, y + ry * 0.07]); pts.push([x - rx * 0.85, y + ry * 0.09]);
    if (o.shadow !== false) shadow(c, x + rx * 0.12, y + 2, rx * 1.25, ry * 0.32, o.shadowA || 0.42);
    const lx = o.lx == null ? -1 : o.lx;
    poly(c, pts);
    c.fillStyle = lin(c, x - rx * lx, y - ry, x + rx * lx, y, [[0, o.light], [0.5, o.base], [1, o.dark]]);
    c.fill();
    c.save(); poly(c, pts); c.clip();
    // facets
    for (let f = 0; f < 4; f++) {
      const p = pts[r.i(1, n - 2)], q = [x + r.s() * rx * 0.6, y + ry * 0.1];
      c.strokeStyle = rgba(f % 2 ? o.dark : o.light, 0.35); c.lineWidth = Math.max(1, rx * 0.025);
      c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo((p[0] + q[0]) / 2 + r.s() * rx * 0.2, (p[1] + q[1]) / 2, q[0], q[1]); c.stroke();
    }
    c.fillStyle = lin(c, 0, y - ry * 0.45, 0, y + 2, [[0, 'rgba(10,6,20,0)'], [1, rgba(o.occl || '#0c0816', 0.55)]]);
    c.fillRect(x - rx * 1.3, y - ry * 1.3, rx * 2.6, ry * 1.4);
    if (o.bounce) { c.globalCompositeOperation = 'lighter'; glow(c, x + o.bounce[1], y, rx * 1.1, o.bounce[0], o.bounce[2] || 0.25, 0.6); }
    c.restore();
    if (o.rim) {
      c.save();
      c.strokeStyle = lin(c, x - rx, 0, x + rx, 0, lx < 0 ? [[0, rgba(o.rim, o.rimA || 0.8)], [0.6, rgba(o.rim, 0)]] : [[0.4, rgba(o.rim, 0)], [1, rgba(o.rim, o.rimA || 0.8)]]);
      c.lineWidth = o.rimW || 1.6;
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < n; k++) c.lineTo(pts[k][0], pts[k][1]);
      c.stroke();
      c.restore();
    }
    return pts;
  }
  // one crystal shard: two visible faces + edge highlight
  function shard(c, x, y, h, w, ang, o) {
    c.save(); c.translate(x, y); c.rotate(ang);
    poly(c, [[-w / 2, 0], [-w / 2, -h * 0.76], [0, -h], [0, 0]]); c.fillStyle = o.lit; c.fill();
    poly(c, [[0, 0], [0, -h], [w / 2, -h * 0.76], [w / 2, 0]]); c.fillStyle = o.dark; c.fill();
    c.strokeStyle = o.edge; c.lineWidth = Math.max(0.7, w * 0.08);
    c.beginPath(); c.moveTo(0, -h); c.lineTo(0, -h * 0.08); c.stroke();
    c.strokeStyle = rgba('#ffffff', 0.35); c.lineWidth = Math.max(0.5, w * 0.05);
    c.beginPath(); c.moveTo(-w / 2, -h * 0.76); c.lineTo(0, -h); c.stroke();
    c.restore();
  }
  function crystals(c, r, x, y, s, o) {
    shadow(c, x, y + 1, 30 * s, 7 * s, 0.4);
    if (o.glow) glow(c, x, y - 14 * s, 46 * s, o.glow, o.glowA || 0.35, 0.8);
    const n = r.i(4, 7), list = [];
    for (let k = 0; k < n; k++) list.push({ dx: r.s() * 20 * s, h: r.r(20, 52) * s * (k === 0 ? 1.3 : 1), w: r.r(7, 13) * s, a: r.s() * 0.55 });
    list.sort((p, q) => q.h - p.h);
    for (const k of list) shard(c, x + k.dx, y + 2, k.h, k.w, k.a + k.dx * 0.012 / s, o);
  }
  // flame tongue (teardrop) with a hot core
  function flame(c, x, y, w, h, lean, cols, a) {
    c.save(); c.globalAlpha = a == null ? 1 : a;
    const tongue = (sw, sh, col) => {
      c.fillStyle = col;
      c.beginPath(); c.moveTo(x - sw / 2, y);
      c.bezierCurveTo(x - sw * 0.6, y - sh * 0.45, x + lean * 0.4 - sw * 0.15, y - sh * 0.7, x + lean, y - sh);
      c.bezierCurveTo(x + lean * 0.4 + sw * 0.25, y - sh * 0.65, x + sw * 0.62, y - sh * 0.4, x + sw / 2, y);
      c.quadraticCurveTo(x, y + sw * 0.25, x - sw / 2, y); c.fill();
    };
    tongue(w, h, cols[0]); tongue(w * 0.68, h * 0.72, cols[1]); tongue(w * 0.38, h * 0.42, cols[2]);
    c.restore();
  }
  // vertical-gradient vignette + painterly mottling + fine film grain
  function finish(c, rnd, seed, vig, grainA, vcol) {
    const g = c.createRadialGradient(W / 2, H * 0.5, H * 0.38, W / 2, H * 0.52, W * 0.7);
    g.addColorStop(0, rgba(vcol || '#0c0820', 0)); g.addColorStop(1, rgba(vcol || '#0c0820', vig));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const r = mkR(rnd, seed);
    const m = document.createElement('canvas'); m.width = 120; m.height = 75;
    const mx = m.getContext('2d'), md = mx.createImageData(120, 75);
    for (let i = 0; i < md.data.length; i += 4) { const v = 128 + r.s() * 80; md.data[i] = md.data[i + 1] = md.data[i + 2] = v; md.data[i + 3] = 255; }
    mx.putImageData(md, 0, 0);
    c.save(); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.32; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(m, 0, 0, W, H); c.restore();
    const f = document.createElement('canvas'); f.width = W; f.height = H;
    const fx = f.getContext('2d'), fd = fx.createImageData(W, H);
    for (let i = 0; i < fd.data.length; i += 4) { const v = 128 + r.s() * 110; fd.data[i] = fd.data[i + 1] = fd.data[i + 2] = v; fd.data[i + 3] = 255; }
    fx.putImageData(fd, 0, 0);
    c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = grainA; c.drawImage(f, 0, 0); c.restore();
  }
  // streaky cloud lit from below
  function cloudBand(c, r, x0, x1, y, th, top, bot, a) {
    const n = Math.max(4, Math.round((x1 - x0) / 9));
    for (let k = 0; k < n; k++) {
      const u = k / (n - 1), env = Math.sin(Math.PI * u) * 0.75 + 0.25;
      const x = x0 + (x1 - x0) * u + r.r(-6, 6);
      const ry = th * env * r.r(0.55, 1.05), rx = r.r(16, 40) * (0.6 + env * 0.8);
      const yy = y + r.s() * th * 0.35 - ry * 0.25;
      c.fillStyle = lin(c, 0, yy - ry, 0, yy + ry, [[0, rgba(top, a * 0.85)], [0.5, rgba(mix(top, bot, 0.45), a)], [1, rgba(bot, a)]]);
      ell(c, x, yy, rx, ry); c.fill();
    }
  }
  // drifting smoke column (static part); returns nothing
  function plume(c, r, x, y, len, drift, w0, w1, colLow, colHigh, a) {
    const n = 34;
    for (let k = 0; k < n; k++) {
      const u = k / (n - 1);
      const px = x + drift * u * u + Math.sin(u * 7 + r() * 0.5) * 8 * u + r.s() * 4;
      const py = y - len * u + r.s() * 4;
      const rr = w0 + (w1 - w0) * u * r.r(0.8, 1.15);
      c.fillStyle = rad(c, px, py, 0, rr, [[0, rgba(mix(colLow, colHigh, u), a * (1 - u * 0.55))], [0.65, rgba(mix(colLow, colHigh, u), a * 0.5 * (1 - u * 0.55))], [1, rgba(colHigh, 0)]]);
      ell(c, px, py, rr, rr * 0.85); c.fill();
    }
  }
  function lanternString(c, x0, y0, x1, y1, sag, n, out, cols) {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag;
    c.strokeStyle = cols.rope; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke();
    for (let k = 1; k < n; k++) {
      const t = k / n, u = 1 - t;
      const x = u * u * x0 + 2 * u * t * mx + t * t * x1, y = u * u * y0 + 2 * u * t * my + t * t * y1;
      const col = cols.list[k % cols.list.length];
      glow(c, x, y + 4, 12, col, 0.35);
      c.strokeStyle = cols.rope; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 2); c.stroke();
      c.fillStyle = mix(col, '#ffffff', 0.35);
      c.beginPath(); c.ellipse(x, y + 4.5, 2.4, 3.2, 0, 0, TAU); c.fill();
      c.fillStyle = rgba('#2a1a20', 0.8); c.fillRect(x - 1.6, y + 1.2, 3.2, 1.2);
      out.push([x, y + 4.5, col]);
    }
  }
  function ladder(c, x0, y0, x1, y1, w, col) {
    const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy), nx = (-dy / d) * w / 2, ny = (dx / d) * w / 2;
    c.strokeStyle = col; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(x0 + nx, y0 + ny); c.lineTo(x1 + nx, y1 + ny); c.moveTo(x0 - nx, y0 - ny); c.lineTo(x1 - nx, y1 - ny); c.stroke();
    c.lineWidth = 1.1;
    for (let t = 0.05; t < 1; t += 9 / d) { const x = x0 + dx * t, y = y0 + dy * t; c.beginPath(); c.moveTo(x + nx, y + ny); c.lineTo(x - nx, y - ny); c.stroke(); }
  }
  function crate(c, x, y, w, h, o) { // front face + top, (x,y) = bottom-left
    const d = w * 0.28;
    poly(c, [[x, y - h], [x + d, y - h - d * 0.5], [x + w + d, y - h - d * 0.5], [x + w, y - h]]); c.fillStyle = o.top; c.fill();
    poly(c, [[x + w, y], [x + w, y - h], [x + w + d, y - h - d * 0.5], [x + w + d, y - d * 0.5]]); c.fillStyle = o.side; c.fill();
    c.fillStyle = o.front; c.fillRect(x, y - h, w, h);
    c.strokeStyle = o.line; c.lineWidth = 1;
    c.strokeRect(x + 0.5, y - h + 0.5, w - 1, h - 1);
    c.beginPath(); c.moveTo(x + 1, y - h + 1); c.lineTo(x + w - 1, y - 1); c.stroke();
    if (o.mark) { c.fillStyle = o.mark; c.fillRect(x + w * 0.3, y - h * 0.62, w * 0.4, h * 0.22); }
  }

  // live-sprite cache: soft dots and puffs pre-rendered once, drawn with drawImage each frame
  const SPR = {};
  function dotSprite(col) {
    const key = 'd' + col;
    if (SPR[key]) return SPR[key];
    const s = document.createElement('canvas'); s.width = s.height = 64;
    const x = s.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, rgba(col, 1)); g.addColorStop(0.16, rgba(col, 0.75)); g.addColorStop(0.42, rgba(col, 0.2)); g.addColorStop(1, rgba(col, 0));
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return (SPR[key] = s);
  }
  function puffSprite(col) {
    const key = 'p' + col;
    if (SPR[key]) return SPR[key];
    const s = document.createElement('canvas'); s.width = s.height = 64;
    const x = s.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, rgba(col, 0.9)); g.addColorStop(0.5, rgba(col, 0.45)); g.addColorStop(1, rgba(col, 0));
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return (SPR[key] = s);
  }
  function spr(ctx, s, x, y, r, a, sy) {
    if (a <= 0.004 || r <= 0.2) return;
    sy = sy || 1;
    ctx.globalAlpha = a > 1 ? 1 : a;
    ctx.drawImage(s, x - r, y - r * sy, 2 * r, 2 * r * sy);
  }
  function makeEmbers(r, n, box) {
    const list = [];
    for (let i = 0; i < n; i++) {
      list.push({ x: r.r(box[0], box[2]), y: r.r(box[1], box[3]), rise: r.r(box[4] * 0.5, box[4]), dx: r.r(-40, 40), sp: r.r(0.08, 0.22), ph: r(), wf: r.r(1, 2.4), amp: r.r(4, 14), s: r.r(0.7, 1.6), hot: r() < 0.35 });
    }
    return list;
  }
  function drawEmbers(ctx, t, list, warm, hot, k) {
    const sw = dotSprite(warm), sh = dotSprite(hot);
    for (const e of list) {
      const life = (t * e.sp + e.ph) % 1;
      const x = e.x + Math.sin(t * e.wf + e.ph * 6.3) * e.amp + life * e.dx, y = e.y - life * e.rise;
      const a = Math.sin(life * Math.PI) * (k || 1);
      spr(ctx, e.hot ? sh : sw, x, y, 5 * e.s, a * 0.9);
    }
  }
  // travelling bright flecks along a polyline (lava currents)
  function flowFlecks(ctx, t, path, n, speed, col, size, a) {
    const s = dotSprite(col), L = path.length - 1;
    for (let i = 0; i < n; i++) {
      const u = ((i / n) + t * speed + Math.sin(i * 12.9) * 0.05) % 1, f = u * L, k = Math.floor(f), q = f - k;
      const p = path[k], p2 = path[Math.min(L, k + 1)];
      const x = p[0] + (p2[0] - p[0]) * q, y = p[1] + (p2[1] - p[1]) * q;
      const off = Math.sin(i * 7.31) * (p[2] || 0) * 0.32;
      const fade = Math.sin(u * Math.PI);
      spr(ctx, s, x, y + off * 0.5, size * (0.7 + 0.5 * Math.abs(Math.sin(i * 3.7))), a * fade, 0.45);
    }
  }

  // ======================================================================
  // AREA 1 — 余烬营地  (volcano_0)
  // Dusk. Cool indigo sky with a ringed giant; warm afterglow on the horizon; the camp strings
  // its lanterns toward the Ember Beacon spire. Ash plain, a worn trail from the landing pad east.
  // ======================================================================
  const HY1 = 292;
  const P1 = {
    sky: [[0, '#0e1533'], [0.26, '#1f2556'], [0.47, '#3e2e66'], [0.64, '#77406c'], [0.8, '#bb5b6a'], [0.92, '#e88d6e'], [1, '#f7bd86']],
    cloudTop: '#4a3a72', cloudBot: '#ef8e78',
    haze: '#e0937e', far1: '#8a5677', far2: '#6a3f69', ridge: '#3a2645', rim: '#ffb987',
    g0: '#9c7470', g1: '#806260', g2: '#674e57', g3: '#4a3a4c', g4: '#2f2539',
    path: '#b8907e', obs: '#251b34', obs2: '#3d2d50', obsHi: '#9fc0f0',
    lava: '#ff6a2a', lava2: '#ffae45', lava3: '#fff0b8',
    teal: '#3f8a8e', sand: '#cfae88', rust: '#b45a42', metal: '#56627c', metal2: '#8f9cb8', wood: '#6a4636',
  };
  const A1 = { fire: [338, 299], beacon: [802, 88], mast: [548, 194], crater: [468, 158], lanterns: [], padLights: [], lamps: [], vents: [] };

  function paintCamp(c, rnd) {
    const r = mkR(rnd, 30311);
    A1.lanterns = []; A1.padLights = []; A1.lamps = []; A1.vents = [];
    // ---------------- sky
    c.fillStyle = lin(c, 0, 0, 0, HY1 + 10, P1.sky); c.fillRect(0, 0, W, HY1 + 12);
    for (let i = 0; i < 120; i++) {
      const x = r.r(0, W), y = r.r(30, 190), a = Math.pow(1 - (y - 30) / 160, 1.4) * r.r(0.15, 0.75);
      c.fillStyle = rgba(r() < 0.2 ? '#ffd9b8' : '#dde6ff', a);
      const s = r() < 0.07 ? 1.9 : r.r(0.6, 1.25); c.fillRect(x, y, s, s);
    }
    for (const [sx, sy] of [[612, 62], [905, 118], [120, 70], [690, 132]]) { glow(c, sx, sy, 7, '#e8eeff', 0.5); c.fillStyle = '#ffffff'; c.fillRect(sx - 0.8, sy - 0.8, 1.6, 1.6); }
    // ringed giant, low and hazy in the cool upper sky
    ringPlanet(c, 226, 136, 52, {
      tilt: -0.32, ringFlat: 0.26, lx: 0.62, ly: 0.7,
      c0: '#f6e9cf', c1: '#9fbcc2', c2: '#3f5a80', band: '#7795a8', band2: '#efe0c2', night: '#141a44',
      ring: '#ecd9bd', ring2: '#9fb2d2', ringA: 0.55, atmo: '#ffd2a8',
    });
    // little cold moon
    c.fillStyle = rad(c, 868, 92, 0, 11, [[0, '#f2f4ff'], [0.7, '#c6cfee'], [1, '#8f9bcc']], 865, 89); ell(c, 868, 92, 10, 10); c.fill();
    c.fillStyle = rgba('#7480b0', 0.5); ell(c, 865, 95, 2.4, 2); c.fill(); ell(c, 871, 88, 1.6, 1.4); c.fill();
    glow(c, 868, 92, 34, '#c8d4ff', 0.2, 1, 'screen');
    // afterglow: the sun has just set behind the western hills
    glow(c, 330, HY1 - 2, 380, '#ffb07a', 0.55, 0.36, 'screen');
    glow(c, 330, HY1 - 2, 150, '#ffe2aa', 0.55, 0.5, 'screen');
    // clouds: high cool streaks, low warm underlit banks
    softLayer(c, 3, (s) => {
      cloudBand(s, r, 380, 760, 92, 9, '#3a3266', '#7a4f86', 0.42);
      cloudBand(s, r, 560, 900, 64, 6, '#2e2c60', '#6a4a86', 0.4);
      cloudBand(s, r, 600, 960, 140, 11, '#45386e', '#c06a7c', 0.48);
      cloudBand(s, r, 660, 980, 172, 8, '#4a3a70', '#d8787c', 0.4);
      cloudBand(s, r, -40, 330, 205, 12, '#5a3e74', '#f0947a', 0.45);
      cloudBand(s, r, 520, 980, 214, 13, '#5c3f74', '#f29a7c', 0.42);
      cloudBand(s, r, 250, 640, 238, 8, '#7a4a78', '#ffb08a', 0.38);
    });
    // ---------------- far mountains
    const n1 = fbm(rnd, 3121, 5), n2 = fbm(rnd, 3122, 5), n3 = fbm(rnd, 3123, 4);
    softLayer(c, 2, (s) => {
      s.fillStyle = lin(s, 0, 200, 0, HY1, [[0, mix(P1.far1, P1.haze, 0.42)], [1, mix(P1.far1, P1.haze, 0.82)]]);
      ridgePath(s, (x) => 246 + n1(x * 0.007) * 26 - Math.max(0, 90 - Math.abs(x - 860)) * 0.35, -10, W + 10, 6, HY1 + 4); s.fill();
    });
    // the old cone "灰炉" with its crater glow and smoke
    const cone = { cx: A1.crater[0], top: A1.crater[1], base: HY1 + 2, hw: 300, lip: 26 };
    const conePts = coneShape(c, rnd, cone, 3131);
    c.save(); poly(c, conePts); c.clip();
    c.fillStyle = lin(c, 0, cone.top, 0, cone.base, [[0, '#4a3060'], [0.45, mix('#5a3a68', P1.haze, 0.22)], [1, mix('#6a4270', P1.haze, 0.55)]]);
    c.fillRect(0, cone.top - 10, W, cone.base - cone.top + 20);
    // gullies
    for (let g = 0; g < 26; g++) {
      const side = g % 2 ? 1 : -1, u0 = r.r(0.02, 0.25), x0 = cone.cx + side * cone.lip * r.r(0.2, 1), y0 = cone.top + 6;
      const len = r.r(0.35, 1), spread = side * r.r(40, 290) * len;
      const pts = [];
      for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push([x0 + spread * Math.pow(t, 1.1) + r.s() * 2, y0 + (cone.base - y0) * len * Math.pow(t, 0.8)]); }
      strokePath(c, pts, rgba('#24142e', 0.3), r.r(1, 2.6));
      strokePath(c, pts.map((p) => [p[0] - 2, p[1]]), rgba('#ffb890', side < 0 ? 0.2 : 0.07), 1.2);
      void u0;
    }
    // strata of old flows wrapping the cone, darker skirt at its base
    for (let k = 0; k < 9; k++) {
      const yy = cone.top + 18 + k * 13 + r.s() * 3, half = (yy - cone.top) / (cone.base - cone.top);
      const hw = cone.lip + (cone.hw - cone.lip) * Math.pow(half, 0.6);
      c.strokeStyle = rgba(k % 2 ? '#24142e' : '#ffc0a0', k % 2 ? 0.16 : 0.07); c.lineWidth = r.r(1.5, 3.5);
      c.beginPath(); c.moveTo(cone.cx - hw, yy + 6); c.quadraticCurveTo(cone.cx, yy - 4, cone.cx + hw, yy + 6); c.stroke();
    }
    c.fillStyle = lin(c, 0, cone.base - 50, 0, cone.base, [[0, 'rgba(30,18,44,0)'], [1, 'rgba(30,18,44,0.35)']]); c.fillRect(0, cone.base - 50, W, 52);
    // rim light from the afterglow (western side)
    c.fillStyle = lin(c, cone.cx - cone.hw, 0, cone.cx + 30, 0, [[0, rgba('#ffb08a', 0.32)], [0.6, rgba('#ffb08a', 0.06)], [1, rgba('#ffb08a', 0)]]);
    c.fillRect(0, cone.top - 10, W, cone.base - cone.top + 20);
    // old cooled flows and two living rivulets on the east flank
    for (let k = 0; k < 3; k++) {
      const pts = []; let x = cone.cx + 8 + k * 7, y = cone.top + 3;
      for (let i = 0; i < 18; i++) { pts.push([x, y]); x += r.r(1, 5) + k * 1.2; y += r.r(4, 7); }
      glowPath(c, pts, P1.lava, k === 0 ? 1.8 : 1.1, k === 0 ? 0.85 : 0.5);
    }
    c.restore();
    c.strokeStyle = lin(c, cone.cx - cone.hw, 0, cone.cx, 0, [[0, rgba('#ffb88a', 0.7)], [1, rgba('#ffb88a', 0.15)]]); c.lineWidth = 1.3;
    c.beginPath(); c.moveTo(conePts[0][0], conePts[0][1]); for (let k = 1; k < 50; k++) c.lineTo(conePts[k][0], conePts[k][1]); c.stroke();
    glow(c, cone.cx, cone.top + 2, 90, '#ff7a3a', 0.55, 0.55);
    glow(c, cone.cx, cone.top + 2, 22, '#ffe0a0', 0.8, 0.5);
    c.fillStyle = '#ffd890'; ell(c, cone.cx, cone.top + 2, cone.lip * 0.75, 2.6); c.fill();
    softLayer(c, 3, (s) => plume(s, r, cone.cx - 4, cone.top - 4, 150, -190, 10, 60, '#c46a6a', '#4a3a66', 0.32));
    // a small parasitic cone on the western skirt, still warm
    const pc = { cx: 262, top: 250, base: HY1 + 2, hw: 74, lip: 9 };
    const pcPts = coneShape(c, rnd, pc, 3137);
    poly(c, pcPts); c.fillStyle = lin(c, 0, pc.top, 0, pc.base, [[0, '#4a3060'], [1, mix('#5a3a68', P1.haze, 0.5)]]); c.fill();
    glow(c, pc.cx, pc.top + 1, 22, '#ff8a3a', 0.5, 0.6);
    c.fillStyle = '#ffc070'; ell(c, pc.cx, pc.top + 1.5, 5, 1.4); c.fill();
    // distant lights of other camps on the far hills
    for (const [lx, ly] of [[598, 262], [612, 264], [880, 252], [52, 262], [690, 270]]) { glow(c, lx, ly, 8, '#ffc070', 0.6); c.fillStyle = '#fff0c0'; c.fillRect(lx - 0.7, ly - 0.7, 1.5, 1.5); }
    // middle ridge: dark, rim-lit hills just beyond the plain
    const rf = (x) => HY1 - 6 - Math.max(0, n2(x * 0.011) * 20 + 10) - Math.max(0, 140 - Math.abs(x - 70)) * 0.22 - Math.max(0, 120 - Math.abs(x - 930)) * 0.3;
    c.fillStyle = lin(c, 0, 240, 0, HY1 + 4, [[0, mix(P1.ridge, P1.haze, 0.25)], [1, mix(P1.ridge, P1.haze, 0.52)]]);
    ridgePath(c, rf, -10, W + 10, 5, HY1 + 6); c.fill();
    ridgeRim(c, rf, -10, W + 10, 5, rgba(P1.rim, 0.45), 1.3);
    // haze where plain meets sky
    c.fillStyle = lin(c, 0, HY1 - 40, 0, HY1 + 26, [[0, rgba(P1.haze, 0)], [0.55, rgba(P1.haze, 0.42)], [1, rgba(P1.haze, 0)]]);
    c.fillRect(0, HY1 - 40, W, 66);

    // ---------------- ground plain
    groundCamp(c, r, rnd, n3);
    // ---------------- camp on the horizon (behind the walk zone)
    campProps(c, r);
    // ---------------- the Ember Beacon
    beaconSpire(c, r, rnd);
    // ---------------- foreground framing
    campForeground(c, r);
    // light pass: afterglow on the upper plain, cool night creeping into the front
    c.save();
    c.globalCompositeOperation = 'soft-light';
    c.fillStyle = lin(c, 0, HY1, 0, H, [[0, 'rgba(255,196,150,0.6)'], [0.35, 'rgba(255,190,140,0.12)'], [0.6, 'rgba(255,190,140,0)'], [1, 'rgba(40,40,120,0.6)']]);
    c.fillRect(0, HY1, W, H - HY1);
    c.restore();
    // warm pool thrown by the camp onto the plain
    glow(c, 330, 318, 260, '#ff9a50', 0.12, 0.3);
    finish(c, rnd, 3199, 0.5, 0.05, '#0d0a26');
  }

  function coneShape(c, rnd, o, seed) {
    const nL = fbm(rnd, seed, 4), nR = fbm(rnd, seed + 9, 4), pts = [], N = 48;
    for (let k = 0; k <= N; k++) {
      const u = k / N;
      pts.push([o.cx - o.hw + (o.hw - o.lip) * u + nL(u * 5) * 6, o.base - (o.base - o.top) * Math.pow(u, 1.75) + nL(u * 11 + 3) * 6 * (1 - u * 0.7)]);
    }
    pts.push([o.cx - o.lip * 0.45, o.top + 3]); pts.push([o.cx + o.lip * 0.15, o.top + 1.5]);
    for (let k = N; k >= 0; k--) {
      const u = k / N;
      pts.push([o.cx + o.hw - (o.hw - o.lip) * u + nR(u * 5) * 6, o.base - (o.base - o.top) * Math.pow(u, 1.6) + nR(u * 11 + 3) * 6 * (1 - u * 0.7)]);
    }
    return pts;
  }
    function glowPath(c, pts, col, w, a) {
    c.save(); c.globalCompositeOperation = 'lighter';
    strokePath(c, pts, rgba(col, a * 0.18), w * 5);
    strokePath(c, pts, rgba(col, a * 0.45), w * 2.2);
    c.restore();
    strokePath(c, pts, rgba(mix(col, '#fff0b0', 0.5), a), w);
  }

  function ringPlanet(c, x, y, R0, o) {
    const ring = (from, to) => {
      c.save(); c.translate(x, y); c.rotate(o.tilt);
      for (let k = 0; k < 30; k++) {
        const s = 1.3 + k * 0.032;
        if (k === 17 || k === 18) continue; // dark gap
        const a = o.ringA * (0.35 + 0.65 * Math.pow(Math.sin(k * 1.37 + 0.4), 2)) * (k < 3 ? 0.45 : 1) * (k > 25 ? 0.5 : 1);
        c.strokeStyle = rgba(k % 3 ? o.ring : o.ring2, a); c.lineWidth = 1.7;
        c.beginPath(); c.ellipse(0, 0, R0 * s, R0 * s * o.ringFlat, 0, from, to); c.stroke();
      }
      c.restore();
    };
    glow(c, x, y, R0 * 2.2, o.atmo, 0.1, 1, 'screen');
    ring(Math.PI, TAU);
    c.save(); ell(c, x, y, R0, R0); c.clip();
    c.fillStyle = rad(c, x + o.lx * R0 * 0.45, y + o.ly * R0 * 0.45, R0 * 0.05, R0 * 1.55, [[0, o.c0], [0.5, o.c1], [1, o.c2]]);
    c.fillRect(x - R0, y - R0, 2 * R0, 2 * R0);
    c.translate(x, y); c.rotate(o.tilt);
    for (let k = -9; k <= 9; k++) {
      c.fillStyle = rgba(k % 2 ? o.band : o.band2, 0.16 + 0.08 * Math.abs(Math.sin(k * 2.1)));
      ell(c, Math.sin(k) * 3, k * R0 * 0.11, R0 * 1.3, R0 * (0.025 + 0.025 * Math.abs(Math.sin(k * 1.3)))); c.fill();
    }
    c.fillStyle = rgba('#d89070', 0.35); ell(c, R0 * 0.3, R0 * 0.28, R0 * 0.14, R0 * 0.06); c.fill(); // a storm eye
    c.rotate(-o.tilt); c.translate(-x, -y);
    c.fillStyle = rad(c, x - o.lx * R0 * 0.75, y - o.ly * R0 * 0.75, R0 * 0.25, R0 * 1.55, [[0, rgba(o.night, 0.92)], [0.55, rgba(o.night, 0.55)], [1, rgba(o.night, 0)]]);
    c.fillRect(x - R0, y - R0, 2 * R0, 2 * R0);
    // ring shadow across the globe
    c.translate(x, y); c.rotate(o.tilt);
    c.strokeStyle = rgba(o.night, 0.4); c.lineWidth = R0 * 0.07;
    c.beginPath(); c.ellipse(0, -R0 * 0.1, R0 * 1.45, R0 * 1.45 * o.ringFlat, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    c.restore();
    ring(0, Math.PI);
    c.save();
    c.strokeStyle = lin(c, x - o.lx * R0, y - o.ly * R0, x + o.lx * R0, y + o.ly * R0, [[0.3, rgba(o.atmo, 0)], [1, rgba(o.atmo, 0.85)]]);
    c.lineWidth = 2; ell(c, x, y, R0 - 0.5, R0 - 0.5); c.stroke();
    c.restore();
    // sit it in the haze of the dusk sky
    c.fillStyle = rgba('#3a2f66', 0.16); ell(c, x, y, R0 * 2.1, R0 * 0.75, o.tilt); c.fill();
  }

  function groundCamp(c, r, rnd, nz) {
    c.fillStyle = lin(c, 0, HY1, 0, H, [[0, P1.g0], [0.1, P1.g1], [0.42, P1.g2], [0.78, P1.g3], [1, P1.g4]]);
    c.fillRect(0, HY1 - 2, W, H - HY1 + 2);
    // broad dune shading (soft): warm crests, cool troughs
    softLayer(c, 4, (s) => {
      for (let i = 0; i < 60; i++) {
        const y = r.r(HY1 + 6, H + 20), p = persp(y, HY1, H, 0.3);
        const x = r.r(-60, W + 60), rx = r.r(70, 200) * p, ry = rx * r.r(0.08, 0.16);
        const warm = r() < 0.5;
        s.fillStyle = warm ? rgba('#e0a888', 0.12) : rgba('#2a2448', 0.16);
        ell(s, x, y, rx, ry); s.fill();
      }
    });
    // the trail: landing pad → camp fork → east portal
    const trail = spline([[30, 476, 30], [130, 470, 40], [235, 456, 44], [338, 438, 46], [468, 440, 48], [598, 452, 50], [716, 454, 48], [818, 447, 46], [900, 452, 44], [990, 456, 44]], 10);
    const fork = spline([[336, 446, 34], [334, 410, 30], [334, 372, 24], [337, 336, 19], [338, 306, 15]], 10);
    for (const [ws, a] of [[1.8, 0.1], [1.35, 0.18], [1.0, 0.28], [0.68, 0.24]]) {
      c.fillStyle = rgba('#c9a28c', a);
      curve(c, ribbon(trail, ws, 0.42), true); c.fill();
      curve(c, ribbon(fork, ws, 0.42), true); c.fill();
    }
    // rover ruts + footprints along the trail
    for (const side of [-1, 1]) {
      const pts = trail.map((p) => [p[0], p[1] + side * p[2] * 0.12]);
      c.strokeStyle = rgba('#4e3640', 0.22); c.lineWidth = 1.6; curve(c, pts, false); c.stroke();
      c.strokeStyle = rgba('#e8c4aa', 0.1); c.lineWidth = 1; curve(c, pts.map((p) => [p[0], p[1] + 1.6]), false); c.stroke();
    }
    for (let i = 6; i < trail.length - 3; i += 3) { // edge stones lining the trail
      const p = trail[i];
      for (const side of [-1, 1]) {
        const x = p[0] + r.s() * 4, y = p[1] + side * p[2] * 0.46 + r.s() * 1.5, rr = r.r(1.6, 3);
        c.fillStyle = rgba('#1c1428', 0.35); ell(c, x + 1, y + 1.2, rr * 1.3, rr * 0.45); c.fill();
        c.fillStyle = mix('#6a5058', '#9a7a78', r()); ell(c, x, y, rr, rr * 0.62); c.fill();
        c.fillStyle = rgba('#f0c8b0', 0.3); ell(c, x - rr * 0.2, y - rr * 0.25, rr * 0.5, rr * 0.25); c.fill();
      }
    }
    for (let i = 4; i < trail.length - 4; i += 2) {
      const p = trail[i], side = (i / 2) % 2 ? 1 : -1;
      c.fillStyle = rgba('#4a3440', 0.22); ell(c, p[0] + r.s() * 2, p[1] + side * 3 - p[2] * 0.08, 2.2, 1.1); c.fill();
    }
    // ash ripples (perspective-scaled)
    for (let i = 0; i < 2600; i++) {
      const y = HY1 + 4 + Math.pow(r(), 1.25) * (H - HY1), p = persp(y, HY1, H, 0.25);
      const x = r.r(-10, W + 10), L = r.r(6, 20) * p, bend = r.r(0.5, 2) * p;
      const nearTrail = Math.abs(y - (448 + (x - 480) * -0.01)) < 26;
      c.strokeStyle = rgba('#d8ae98', (nearTrail ? 0.05 : 0.1) * r.r(0.5, 1)); c.lineWidth = Math.max(0.6, 1.1 * p);
      c.beginPath(); c.moveTo(x - L, y); c.quadraticCurveTo(x, y - bend, x + L, y); c.stroke();
      c.strokeStyle = rgba('#2a1e30', 0.1 * r.r(0.5, 1));
      c.beginPath(); c.moveTo(x - L, y + 1.3 * p); c.quadraticCurveTo(x, y - bend + 1.3 * p, x + L, y + 1.3 * p); c.stroke();
    }
    // scattered pebbles and obsidian chips, each with a small cast shadow
    for (let i = 0; i < 420; i++) {
      const y = HY1 + 6 + Math.pow(r(), 1.1) * (H - HY1), p = persp(y, HY1, H, 0.3);
      const x = r.r(0, W), rr = r.r(0.8, 3.4) * p * (r() < 0.06 ? 2.2 : 1);
      c.fillStyle = rgba('#1c1428', 0.3); ell(c, x + rr * 0.5, y + rr * 0.4, rr * 1.4, rr * 0.45); c.fill();
      const obs = r() < 0.25;
      c.fillStyle = obs ? P1.obs : mix(P1.g2, P1.g4, r.r(0, 0.6)); ell(c, x, y, rr, rr * 0.7); c.fill();
      c.fillStyle = obs ? rgba(P1.obsHi, 0.55) : rgba('#e6bca4', 0.25); ell(c, x - rr * 0.25, y - rr * 0.3, rr * 0.45, rr * 0.25); c.fill();
    }
    // a few warm cracks, sparse in the middle, livelier at the edges
    for (let i = 0; i < 26; i++) {
      const edge = i < 18;
      let x = edge ? (r() < 0.5 ? r.r(0, 170) : r.r(780, W)) : r.r(200, 760), y = edge ? r.r(HY1 + 30, H) : r.r(500, H);
      if (!edge && y < 520) continue;
      const pts = [[x, y]], n = r.i(5, 11), p = persp(y, HY1, H, 0.3);
      let a = r.r(0, TAU);
      for (let k = 0; k < n; k++) { a += r.s() * 0.9; x += Math.cos(a) * 9 * p; y += Math.sin(a) * 4 * p; pts.push([x, y]); }
      strokePath(c, pts, rgba('#1a1020', 0.5), 2.2 * p);
      glowPath(c, pts, P1.lava, 0.9 * p, edge ? 0.55 : 0.3);
    }
    // ember-moss tufts (low, glowing) near the edges
    for (let i = 0; i < 22; i++) {
      const left = i % 2 === 0, x = left ? r.r(0, 140) : r.r(820, W), y = r.r(HY1 + 30, 560), p = persp(y, HY1, H, 0.3);
      for (let k = 0; k < 9; k++) {
        const dx = r.s() * 10 * p, dy = r.s() * 3 * p;
        c.fillStyle = rgba(r() < 0.5 ? '#ff7a3a' : '#ffb04a', 0.7); ell(c, x + dx, y + dy, 1.4 * p, 1 * p); c.fill();
      }
      glow(c, x, y, 16 * p, '#ff7a3a', 0.12, 0.5);
    }
    // the landing pad of 萤火号 (flat, under the ship portal)
    landingPad(c, r, 78, 457);
    // trail lamps: short posts, warm pools of light
    for (const [x, y] of [[200, 437], [276, 482], [418, 420], [540, 476], [668, 431], [776, 478]]) {
      glow(c, x, y + 2, 40, '#ffb060', 0.16, 0.42);
      shadow(c, x + 4, y + 1, 7, 2, 0.4);
      c.fillStyle = '#2a2030'; c.fillRect(x - 1.2, y - 13, 2.4, 13);
      c.fillStyle = '#4a3a48'; c.fillRect(x - 3, y - 17, 6, 4);
      c.fillStyle = '#ffd890'; c.fillRect(x - 2, y - 16, 4, 2.5);
      glow(c, x, y - 15, 10, '#ffc070', 0.6);
      A1.lamps.push([x, y - 15]);
    }
    // signpost to the lava valley
    signpost(c, 842, 352);
  }

  function landingPad(c, r, x, y) {
    shadow(c, x, y + 4, 96, 28, 0.35);
    // scorch
    c.fillStyle = rad(c, x, y, 20, 100, [[0, 'rgba(20,14,26,0.45)'], [1, 'rgba(20,14,26,0)']]);
    ell(c, x, y, 100, 30); c.fill();
    // rim (side) and deck
    c.fillStyle = '#2b3042'; ell(c, x, y + 4, 82, 24); c.fill();
    c.fillStyle = lin(c, x - 80, y - 20, x + 80, y + 20, [[0, '#7a8296'], [0.5, '#596179'], [1, '#3e4560']]);
    ell(c, x, y, 82, 23); c.fill();
    // deck plates
    c.save(); ell(c, x, y, 82, 23); c.clip();
    c.strokeStyle = rgba('#2a3046', 0.6); c.lineWidth = 1;
    for (let k = -4; k <= 4; k++) { c.beginPath(); c.moveTo(x + k * 20, y - 30); c.lineTo(x + k * 20 + 6, y + 30); c.stroke(); }
    c.beginPath(); c.ellipse(x, y, 60, 17, 0, 0, TAU); c.stroke();
    c.strokeStyle = rgba('#ffd27a', 0.7); c.lineWidth = 2.2; c.setLineDash([9, 7]);
    c.beginPath(); c.ellipse(x, y, 70, 19.5, 0, 0, TAU); c.stroke(); c.setLineDash([]);
    c.strokeStyle = rgba('#7ff0e0', 0.55); c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y, 44, 12, 0, 0, TAU); c.stroke();
    // chevrons
    c.fillStyle = rgba('#ffd27a', 0.65);
    for (const s of [-1, 1]) poly(c, [[x + s * 50, y - 3], [x + s * 58, y], [x + s * 50, y + 3], [x + s * 54, y]]), c.fill();
    c.restore();
    c.strokeStyle = rgba('#b8c4dc', 0.5); c.lineWidth = 1; ell(c, x, y, 82, 23); c.stroke();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU, lx = x + Math.cos(a) * 77, ly = y + Math.sin(a) * 21;
      c.fillStyle = k % 2 ? '#7ff0e0' : '#ffd27a'; ell(c, lx, ly, 1.8, 1.2); c.fill();
      A1.padLights.push([lx, ly, k % 2 ? '#7ff0e0' : '#ffd27a']);
    }
    // cargo by the pad
    crate(c, 132, 432, 16, 12, { top: '#8a8ea0', side: '#3a3e52', front: '#5e647a', line: rgba('#24283a', 0.8), mark: rgba('#ffd27a', 0.7) });
    crate(c, 150, 434, 12, 9, { top: '#a07a5e', side: '#4a3430', front: '#7a5a46', line: rgba('#2a1a1a', 0.7) });
    // beacon pylon at the far side of the pad
    const px = 22, py = 418;
    shadow(c, px + 6, py + 2, 12, 3, 0.4);
    c.fillStyle = '#2a2f44'; poly(c, [[px - 5, py], [px - 2, py - 92], [px + 2, py - 92], [px + 5, py]]); c.fill();
    c.fillStyle = rgba('#9fb0d0', 0.4); c.fillRect(px - 2.2, py - 90, 1.2, 88);
    for (let k = 0; k < 5; k++) { c.fillStyle = k % 2 ? '#ffd27a' : '#3a4058'; c.fillRect(px - 3.5, py - 20 - k * 14, 7, 5); }
    glow(c, px, py - 96, 16, '#7ff0e0', 0.7);
    c.fillStyle = '#e8fffa'; ell(c, px, py - 96, 3, 3); c.fill();
    A1.padLights.push([px, py - 96, '#7ff0e0', 1]);
  }

  function signpost(c, x, y) {
    shadow(c, x + 5, y + 1, 10, 2.5, 0.45);
    c.fillStyle = P1.wood; c.fillRect(x - 1.8, y - 30, 3.6, 30);
    c.fillStyle = '#8a5e44';
    poly(c, [[x - 16, y - 30], [x + 14, y - 30], [x + 22, y - 25], [x + 14, y - 20], [x - 16, y - 20]]); c.fill();
    c.fillStyle = '#5a3a2c'; c.fillRect(x - 16, y - 21.5, 30, 1.5);
    c.fillStyle = '#ffd890'; poly(c, [[x + 4, y - 28], [x + 12, y - 25], [x + 4, y - 22]]); c.fill();
    c.fillStyle = rgba('#ffe0b0', 0.7); for (let k = 0; k < 3; k++) c.fillRect(x - 12 + k * 5, y - 26, 3, 2);
  }

  function domeTent(c, x, y, w, h, o) {
    shadow(c, x + w * 0.06, y + 3, w * 0.66, h * 0.16, 0.45);
    const L = x - w / 2, Rx = x + w / 2, k = 1.34;
    const body = () => { c.beginPath(); c.moveTo(L, y); c.bezierCurveTo(L + w * 0.04, y - h * k, Rx - w * 0.04, y - h * k, Rx, y); c.closePath(); };
    body(); c.fillStyle = lin(c, L, 0, Rx, 0, [[0, o.lit], [0.5, o.mid], [1, o.dark]]); c.fill();
    c.save(); body(); c.clip();
    for (const q of [-0.62, -0.25, 0.18, 0.56]) {
      c.strokeStyle = rgba(o.seam, 0.5); c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(x + q * w * 0.5, y); c.quadraticCurveTo(x + q * w * 0.36, y - h * 1.18, x + q * w * 0.04, y - h); c.stroke();
    }
    c.fillStyle = lin(c, 0, y - h, 0, y, [[0, 'rgba(255,214,170,0.16)'], [0.6, 'rgba(0,0,0,0)'], [1, 'rgba(20,10,30,0.42)']]);
    c.fillRect(L - 2, y - h - 4, w + 4, h + 6);
    c.fillStyle = rgba(o.trim, 0.85); c.fillRect(L - 2, y - h * 0.18, w + 4, h * 0.07);
    c.restore();
    c.strokeStyle = lin(c, L, 0, Rx, 0, [[0, rgba('#ffc49a', 0.85)], [0.55, rgba('#ffc49a', 0.1)], [1, rgba('#ffc49a', 0)]]);
    c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(L, y); c.bezierCurveTo(L + w * 0.04, y - h * k, Rx - w * 0.04, y - h * k, Rx, y); c.stroke();
    if (o.door) {
      const dx = x + o.door * w, dw = w * 0.17, dh = h * 0.52;
      c.fillStyle = o.lamp ? '#ffb45a' : '#1e1626';
      c.beginPath(); c.moveTo(dx - dw, y); c.quadraticCurveTo(dx - dw * 0.4, y - dh * 1.1, dx, y - dh); c.quadraticCurveTo(dx + dw * 0.4, y - dh * 1.1, dx + dw, y); c.closePath(); c.fill();
      if (o.lamp) {
        c.fillStyle = rad(c, dx, y - dh * 0.3, 0, dw * 1.2, [[0, '#fff0c0'], [1, 'rgba(255,170,80,0)']]); c.fill();
        glow(c, dx, y - 4, w * 0.4, '#ffa050', 0.4, 0.45);
        A1.lanterns.push([dx, y - dh * 0.4, '#ffb45a', 1]);
      }
      c.fillStyle = o.mid; // tied-back flap
      poly(c, [[dx + dw, y], [dx, y - dh], [dx + dw * 1.5, y - dh * 0.5], [dx + dw * 1.6, y]]); c.fill();
      c.strokeStyle = rgba(o.seam, 0.7); c.lineWidth = 1; c.stroke();
    }
    c.strokeStyle = rgba('#d8c0b0', 0.35); c.lineWidth = 0.8;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * w * 0.32, y - h * 0.68); c.lineTo(x + s * w * 0.68, y + 2); c.stroke(); c.fillStyle = '#2a2030'; c.fillRect(x + s * w * 0.68 - 1, y, 2, 3); }
    c.strokeStyle = '#3a2e3a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x, y - h - 12); c.stroke();
    return [x, y - h - 12];
  }

  function aTent(c, x, y, w, h, o) {
    shadow(c, x + 4, y + 2, w * 0.62, h * 0.16, 0.45);
    const d = w * 0.3; // depth of the ridge going back
    poly(c, [[x, y - h], [x + d, y - h - d * 0.35], [x + w / 2 + d, y - d * 0.35], [x + w / 2, y]]); c.fillStyle = o.dark; c.fill();
    poly(c, [[x - w / 2, y], [x, y - h], [x + w / 2, y]]); c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [[0, o.lit], [1, o.mid]]); c.fill();
    c.fillStyle = '#1e1626'; poly(c, [[x - w * 0.14, y], [x, y - h * 0.62], [x + w * 0.14, y]]); c.fill();
    c.strokeStyle = rgba('#ffc49a', 0.75); c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x, y - h); c.lineTo(x + d, y - h - d * 0.35); c.stroke();
    c.strokeStyle = rgba(o.seam, 0.6); c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x, y); c.stroke();
    c.strokeStyle = '#3a2e3a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x, y - h - 8); c.stroke();
    c.fillStyle = rgba(o.trim, 0.9); poly(c, [[x, y - h - 8], [x + 10, y - h - 5], [x, y - h - 3]]); c.fill();
    return [x, y - h - 6];
  }

  function campProps(c, r) {
    const tentA = domeTent(c, 166, 306, 122, 64, { lit: '#5aa8a6', mid: '#3a7c80', dark: '#24485a', seam: '#1c3240', trim: '#e0864a', door: 0.16, lamp: true });
    const tentB = aTent(c, 262, 301, 76, 46, { lit: '#e0c098', mid: '#b69070', dark: '#6a4c48', seam: '#4a3438', trim: '#3f8a8e' });
    // the camp stove: a ring of stones with coals, a tripod kettle and crate seats
    const [fx, fy] = A1.fire;
    glow(c, fx, fy - 6, 110, '#ff9040', 0.32, 0.55);
    glow(c, fx, fy, 60, '#ffc070', 0.25, 0.4, 'screen');
    crate(c, fx - 38, fy + 3, 14, 10, { top: '#b08868', side: '#4a3430', front: '#80604a', line: rgba('#2a1a1a', 0.6) });
    crate(c, fx + 24, fy + 4, 13, 9, { top: '#b08868', side: '#4a3430', front: '#80604a', line: rgba('#2a1a1a', 0.6) });
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * (0.95 + (k / 8) * 1.1), sx = fx + Math.cos(a) * 15, sy = fy + Math.sin(a) * 4 + 1;
      c.fillStyle = '#3a2c3a'; ell(c, sx, sy, 4, 3); c.fill();
      c.fillStyle = rgba('#ffb070', 0.5); ell(c, sx, sy - 1, 2.6, 1.3); c.fill();
    }
    c.fillStyle = '#ffb04a'; ell(c, fx, fy - 1, 10, 3); c.fill();
    c.fillStyle = '#fff0b0'; ell(c, fx, fy - 1.5, 5, 1.6); c.fill();
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * (0.05 + (k / 8) * 0.9), sx = fx + Math.cos(a) * 15, sy = fy + Math.sin(a) * 4 + 1;
      c.fillStyle = '#4a3644'; ell(c, sx, sy, 4.2, 3); c.fill();
      c.fillStyle = rgba('#ffb070', 0.55); ell(c, sx, sy - 1.2, 3, 1.2); c.fill();
    }
    c.strokeStyle = '#2a2030'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(fx - 13, fy + 2); c.lineTo(fx, fy - 30); c.lineTo(fx + 13, fy + 2); c.moveTo(fx, fy - 30); c.lineTo(fx + 2, fy + 4); c.stroke();
    c.beginPath(); c.moveTo(fx, fy - 29); c.lineTo(fx, fy - 21); c.stroke();
    c.fillStyle = '#4a5a6e'; ell(c, fx, fy - 17, 6, 5); c.fill();
    c.fillStyle = rgba('#ffc890', 0.7); ell(c, fx - 1, fy - 14, 4.5, 2); c.fill();
    // a rust tarp on two poles shades the stove; its underside catches the fire
    c.strokeStyle = '#2e2434'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(fx - 30, fy + 2); c.lineTo(fx - 30, fy - 52); c.moveTo(fx + 32, fy + 3); c.lineTo(fx + 32, fy - 56); c.stroke();
    poly(c, [[fx - 34, fy - 52], [fx + 36, fy - 57], [fx + 46, fy - 38], [fx - 22, fy - 34]]);
    c.fillStyle = lin(c, 0, fy - 58, 0, fy - 34, [[0, '#a04a38'], [1, '#e8925a']]); c.fill();
    c.strokeStyle = rgba('#ffd0a0', 0.7); c.lineWidth = 1; c.beginPath(); c.moveTo(fx - 22, fy - 34); c.lineTo(fx + 46, fy - 38); c.stroke();
    c.strokeStyle = rgba('#5a2a26', 0.6); for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(fx - 34 + k * 17, fy - 53 - k * 1.2); c.lineTo(fx - 22 + k * 17, fy - 35 - k); c.stroke(); }
    c.strokeStyle = rgba('#d8c0b0', 0.4); c.lineWidth = 0.8; c.beginPath(); c.moveTo(fx - 34, fy - 52); c.lineTo(fx - 48, fy + 2); c.moveTo(fx + 36, fy - 57); c.lineTo(fx + 54, fy + 2); c.stroke();
    // supply stack and a water barrel
    crate(c, 388, 307, 22, 16, { top: '#8a8ea0', side: '#33374a', front: '#5a6076', line: rgba('#22263a', 0.8), mark: rgba('#7ff0e0', 0.6) });
    crate(c, 410, 307, 18, 14, { top: '#b08868', side: '#4a3430', front: '#80604a', line: rgba('#2a1a1a', 0.6) });
    crate(c, 393, 291, 16, 12, { top: '#c09878', side: '#4a3430', front: '#906a52', line: rgba('#2a1a1a', 0.6), mark: rgba('#e0864a', 0.8) });
    shadow(c, 438, 308, 10, 3, 0.4);
    c.fillStyle = lin(c, 430, 0, 444, 0, [[0, '#6a7c96'], [1, '#2e3850']]); c.fillRect(430, 290, 14, 18);
    c.fillStyle = '#8a9cb8'; ell(c, 437, 290, 7, 2.2); c.fill();
    c.strokeStyle = rgba('#20283a', 0.8); c.lineWidth = 1; c.beginPath(); c.moveTo(430, 296); c.lineTo(444, 296); c.moveTo(430, 302); c.lineTo(444, 302); c.stroke();
    // lantern pole behind the stack
    c.strokeStyle = '#2e2434'; c.lineWidth = 2; c.beginPath(); c.moveTo(422, 292); c.lineTo(422, 236); c.stroke();
    // a small rust dome for the kid's family
    const tentC = domeTent(c, 488, 303, 80, 44, { lit: '#d0805e', mid: '#a45640', dark: '#5a3036', seam: '#3a1e26', trim: '#ffd27a', door: -0.12, lamp: false });
    // laundry line between pole and the rust tent
    c.strokeStyle = rgba('#d8c0b0', 0.5); c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(422, 262); c.quadraticCurveTo(450, 272, tentC[0] - 2, tentC[1] + 14); c.stroke();
    for (const [lx, ly, col] of [[436, 268, '#3f8a8e'], [452, 271, '#ffd27a']]) { c.fillStyle = col; poly(c, [[lx - 4, ly], [lx + 4, ly], [lx + 3, ly + 8], [lx - 3, ly + 8]]); c.fill(); }
    // antenna mast
    const [mx, my] = A1.mast;
    shadow(c, mx + 6, 304, 12, 3, 0.4);
    c.strokeStyle = '#2a2438'; c.lineWidth = 1.3;
    c.beginPath(); c.moveTo(mx - 6, 304); c.lineTo(mx, my); c.lineTo(mx + 6, 304); c.stroke();
    for (let yy = 300; yy > my + 6; yy -= 9) { const w = 6 * (yy - my) / (304 - my); c.beginPath(); c.moveTo(mx - w, yy); c.lineTo(mx + w * 0.8, yy - 9); c.stroke(); }
    c.fillStyle = '#4a5470'; c.save(); c.translate(mx + 4, my + 22); c.rotate(-0.5); ell(c, 0, 0, 9, 4); c.fill(); c.fillStyle = rgba('#c0d0f0', 0.5); ell(c, -1, -1, 6, 2.4); c.fill(); c.restore();
    c.strokeStyle = '#2a2438'; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx, my - 8); c.stroke();
    // heat panels: tilted to the sky, reflecting its violet and coral
    for (let k = 0; k < 3; k++) {
      const px = 584 + k * 34, py = 304;
      shadow(c, px + 14, py + 1, 18, 3, 0.35);
      c.strokeStyle = '#2a2438'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(px + 4, py); c.lineTo(px + 6, py - 12); c.moveTo(px + 22, py); c.lineTo(px + 20, py - 16); c.stroke();
      poly(c, [[px, py - 10], [px + 26, py - 14], [px + 30, py - 28], [px + 4, py - 24]]);
      c.fillStyle = lin(c, 0, py - 28, 0, py - 10, [[0, '#9a5a86'], [0.5, '#4a3c78'], [1, '#2a2c58']]); c.fill();
      c.strokeStyle = rgba('#c8b8e8', 0.4); c.lineWidth = 0.7;
      for (let q = 1; q < 4; q++) { c.beginPath(); c.moveTo(px + q * 6.5, py - 10 - q * 1); c.lineTo(px + 4 + q * 6.5, py - 24 - q * 1); c.stroke(); }
      c.beginPath(); c.moveTo(px + 2, py - 17); c.lineTo(px + 28, py - 21); c.stroke();
      c.strokeStyle = rgba('#ffc49a', 0.6); c.lineWidth = 1; c.beginPath(); c.moveTo(px + 4, py - 24); c.lineTo(px + 30, py - 28); c.stroke();
    }
    // steam vent the camp taps for heat (pipe toward the panels)
    const vx = 700, vy = 303;
    shadow(c, vx + 4, vy + 1, 14, 3, 0.35);
    c.fillStyle = '#3a2a3a'; ell(c, vx, vy - 2, 9, 3.5); c.fill();
    c.fillStyle = rgba('#ffd0a0', 0.4); ell(c, vx, vy - 3, 5, 1.5); c.fill();
    c.strokeStyle = '#5a6680'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(vx - 6, vy - 3); c.lineTo(vx - 18, vy - 3); c.lineTo(vx - 18, vy - 9); c.lineTo(686 - 22, vy - 9); c.stroke();
    softLayer(c, 2, (s) => plume(s, r, vx, vy - 6, 60, -10, 4, 16, '#e8d0d8', '#b8a0c0', 0.25));
    A1.vents.push([vx, vy - 6]);
    // lantern strings across the camp
    const cols = { rope: rgba('#2a1e2c', 0.85), list: ['#ffcf70', '#ff9a5a', '#7ff0e0', '#ffcf70', '#ff7a6a'] };
    lanternString(c, tentA[0], tentA[1], tentB[0], tentB[1], 10, 5, A1.lanterns, cols);
    lanternString(c, tentB[0], tentB[1], 422, 236, 16, 7, A1.lanterns, cols);
    lanternString(c, 422, 236, mx, my + 12, 22, 7, A1.lanterns, cols);
    lanternString(c, mx, my + 12, 772, 186, 34, 11, A1.lanterns, cols);
    // ledge rocks and basalt stubs at the far right edge
    const rk = { base: '#3a2a40', dark: '#1e1628', light: '#6a4a5e', rim: '#ffb987', rimA: 0.6, lx: -1 };
    boulder(c, r, 905, 306, 48, 30, rk);
    boulder(c, r, 952, 302, 36, 44, rk);
    boulder(c, r, 118, 302, 26, 12, rk);
    boulder(c, r, 620, 307, 18, 8, rk);
  }

  function beaconSpire(c, r, rnd) {
    const bx = 802, base = 306, top = A1.beacon[1] + 10, nz = fbm(rnd, 3141, 4);
    const N = 60, Lp = [], Rp = [];
    const cxAt = (t) => bx + Math.sin(t * 4.1 + 0.6) * 11 * (1 - t * 0.4) - t * 8;
    const wAt = (t) => 16 + 58 * Math.pow(1 - t, 1.9) + Math.sin(t * 13) * 2.5 + (t > 0.9 ? (t - 0.9) * 120 : 0);
    for (let k = 0; k <= N; k++) {
      const t = k / N, y = base - (base - top) * t, cx = cxAt(t), w = wAt(t);
      Lp.push([cx - w / 2 + nz(t * 9) * 4, y]); Rp.push([cx + w / 2 + nz(t * 9 + 40) * 4, y]);
    }
    shadow(c, bx + 18, base + 2, 90, 12, 0.5);
    const outline = Lp.concat(Rp.slice().reverse());
    poly(c, outline);
    c.fillStyle = lin(c, bx - 40, 0, bx + 40, 0, [[0, '#4a3658'], [0.35, P1.obs2], [0.7, P1.obs], [1, '#140e1e']]);
    c.fill();
    c.save(); poly(c, outline); c.clip();
    // glassy facets that follow the twist
    for (let f = 0; f < 16; f++) {
      const off = r.r(-0.5, 0.5), pts = [];
      for (let k = 0; k <= N; k += 3) { const t = k / N; pts.push([cxAt(t) + off * wAt(t) + Math.sin(t * 8 + f) * 2, base - (base - top) * t]); }
      strokePath(c, pts, rgba(f % 3 ? '#120c1c' : P1.obsHi, f % 3 ? 0.35 : 0.22), r.r(0.8, 2.2));
    }
    // sky reflection on the west face, beacon light from above
    c.fillStyle = lin(c, bx - 45, 0, bx, 0, [[0, rgba('#ffb08a', 0.32)], [1, rgba('#ffb08a', 0)]]); c.fillRect(bx - 60, top - 20, 80, base - top + 30);
    c.fillStyle = lin(c, 0, top, 0, top + 120, [[0, rgba('#ffb060', 0.45)], [1, rgba('#ffb060', 0)]]); c.fillRect(bx - 60, top - 20, 120, 140);
    // spiral crack glowing from within
    const sp = [];
    for (let k = 0; k <= 120; k++) { const t = 0.04 + (k / 120) * 0.9; sp.push([cxAt(t) + Math.sin(t * 22) * wAt(t) * 0.38, base - (base - top) * t + Math.cos(t * 22) * 2]); }
    for (let k = 0; k < sp.length - 1; k++) if (Math.sin(k * 0.26) > -0.2) glowPath(c, [sp[k], sp[k + 1]], P1.lava, 1.2, 0.75);
    c.fillStyle = lin(c, 0, base - 60, 0, base, [[0, 'rgba(12,8,20,0)'], [1, 'rgba(12,8,20,0.6)']]); c.fillRect(bx - 80, base - 60, 160, 62);
    c.restore();
    c.strokeStyle = lin(c, bx - 40, 0, bx + 10, 0, [[0, rgba('#ffc49a', 0.8)], [1, rgba('#ffc49a', 0)]]); c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(Lp[0][0], Lp[0][1]); for (const p of Lp) c.lineTo(p[0], p[1]); c.stroke();
    // rubble skirt
    const rk = { base: '#33263e', dark: '#17101f', light: '#5a4258', rim: '#ffb987', rimA: 0.55, lx: -1 };
    boulder(c, r, bx - 62, base + 1, 26, 15, rk);
    boulder(c, r, bx + 56, base + 2, 30, 18, rk);
    boulder(c, r, bx - 30, base + 4, 16, 8, rk);
    // crown bowl + perpetual flame
    const [fx, fy] = A1.beacon, cw = wAt(1) / 2 + 4;
    c.fillStyle = '#1a1222'; ell(c, fx, fy + 10, cw, 5); c.fill();
    glow(c, fx, fy - 6, 120, '#ff8a3a', 0.35);
    glow(c, fx, fy - 4, 46, '#ffd080', 0.5);
    flame(c, fx - 6, fy + 9, 16, 36, -6, ['#ff6a2a', '#ffb347', '#fff2c0'], 0.95);
    flame(c, fx + 5, fy + 9, 14, 28, -3, ['#ff5a2a', '#ffa040', '#fff0b0'], 0.9);
    c.fillStyle = '#ffcf70'; ell(c, fx, fy + 9, cw - 3, 3); c.fill();
    c.strokeStyle = rgba('#ffd890', 0.8); c.lineWidth = 1.2; ell(c, fx, fy + 10, cw, 5); c.stroke();
    // pennant
    c.strokeStyle = '#2a2030'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(fx + cw - 2, fy + 8); c.lineTo(fx + cw + 2, fy - 34); c.stroke();
    c.fillStyle = P1.teal; c.beginPath(); c.moveTo(fx + cw + 2, fy - 34); c.quadraticCurveTo(fx + cw - 12, fy - 36, fx + cw - 26, fy - 30); c.quadraticCurveTo(fx + cw - 12, fy - 28, fx + cw + 1.5, fy - 25); c.fill();
    c.fillStyle = rgba('#bffff0', 0.4); c.beginPath(); c.moveTo(fx + cw + 2, fy - 34); c.quadraticCurveTo(fx + cw - 12, fy - 36, fx + cw - 26, fy - 30); c.lineTo(fx + cw - 10, fy - 32); c.fill();
    // lookout deck halfway up, with a ladder from the ground
    const dt = 0.5, dy = base - (base - top) * dt, dcx = cxAt(dt), dw = wAt(dt) / 2;
    const d0 = dcx - dw - 34, d1 = dcx + 4;
    ladder(c, bx - 46, base + 1, d0 + 10, dy + 2, 7, '#7a5a44');
    c.fillStyle = '#5a3e30'; c.fillRect(d0, dy, d1 - d0, 4);
    c.fillStyle = '#8a6448'; c.fillRect(d0, dy - 1, d1 - d0, 1.5);
    c.strokeStyle = '#4a3428'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(d0 + 2, dy + 4); c.lineTo(dcx - dw + 2, dy + 22); c.stroke();
    for (let x = d0 + 2; x <= d1; x += 8) { c.beginPath(); c.moveTo(x, dy); c.lineTo(x, dy - 10); c.stroke(); }
    c.beginPath(); c.moveTo(d0 + 2, dy - 10); c.lineTo(d1, dy - 10); c.stroke();
    c.fillStyle = '#ffcf70'; ell(c, d0 + 6, dy - 14, 2.4, 3); c.fill(); glow(c, d0 + 6, dy - 14, 14, '#ffb060', 0.55);
    A1.lanterns.push([d0 + 6, dy - 14, '#ffcf70', 1]);
    // the string from the camp mast ends here
    c.strokeStyle = rgba('#2a1e2c', 0.85); c.lineWidth = 1; c.beginPath(); c.moveTo(772, 186); c.lineTo(d0 + 2, dy - 9); c.stroke();
  }

  function campForeground(c, r) {
    // bottom-left: a rim-lit basalt boulder with a camp lantern and a coil of rope
    const rk = { base: '#2a2034', dark: '#120c1a', light: '#4a3a52', rim: '#ffb987', rimA: 0.7, lx: 1, rimW: 2, occl: '#08050e' };
    boulder(c, r, 24, 612, 92, 74, rk);
    boulder(c, r, 128, 606, 44, 22, rk);
    const lx = 58, ly = 548;
    glow(c, lx, ly, 70, '#ffb060', 0.3, 0.8);
    c.fillStyle = '#2a2232'; c.fillRect(lx - 6, ly + 6, 12, 3);
    c.fillStyle = '#ffd890'; ell(c, lx, ly, 4, 5.5); c.fill();
    c.fillStyle = '#fff6d8'; ell(c, lx, ly - 1, 1.8, 2.6); c.fill();
    c.strokeStyle = '#3a2e3e'; c.lineWidth = 1.4; c.strokeRect(lx - 5, ly - 7, 10, 13);
    c.beginPath(); c.moveTo(lx - 5, ly - 7); c.lineTo(lx, ly - 11); c.lineTo(lx + 5, ly - 7); c.stroke();
    c.beginPath(); c.arc(lx, ly - 12, 2.5, Math.PI, TAU); c.stroke();
    glow(c, lx, ly, 26, '#ffd080', 0.55);
    A1.lanterns.push([lx, ly, '#ffcf70', 1]);
    c.strokeStyle = rgba('#b8946e', 0.8); c.lineWidth = 2;
    for (let k = 0; k < 3; k++) { ell(c, 86, 566 - k * 2, 12 - k, 4); c.stroke(); }
    // bottom-right: ember ferns arching out of a split rock
    boulder(c, r, 930, 612, 70, 44, rk);
    const fernCol = { stem: '#2a1420', leaf: '#5a2430', tip: '#ff8a3a' };
    for (let k = 0; k < 9; k++) emberFern(c, r, 922 + r.s() * 14, 590, r.r(70, 120), -Math.PI / 2 - r.r(0.15, 1.15), fernCol);
    for (let k = 0; k < 4; k++) emberFern(c, r, 24 + r.s() * 10, 560, r.r(40, 70), -Math.PI / 2 + r.r(0.2, 0.9), fernCol);
    // obsidian chips glinting cool in the foreground
    for (let k = 0; k < 6; k++) shard(c, 866 + k * 13 + r.s() * 4, 598, r.r(10, 22), r.r(6, 9), r.s() * 0.6, { lit: '#4a4070', dark: '#1a1428', edge: rgba(P1.obsHi, 0.8) });
  }

  function emberFern(c, r, x, y, len, ang, o) {
    const n = 16, pts = [];
    let px = x, py = y, a = ang;
    const curl = (ang < -Math.PI / 2 ? -1 : 1) * r.r(0.04, 0.09);
    for (let k = 0; k <= n; k++) { pts.push([px, py, a]); a += curl; px += Math.cos(a) * len / n; py += Math.sin(a) * len / n; }
    c.strokeStyle = o.stem; c.lineWidth = 2; curve(c, pts, false); c.stroke();
    for (let k = 2; k < n; k++) {
      const [qx, qy, qa] = pts[k], L = 13 * Math.sin((k / n) * Math.PI) * (len / 100) + 2;
      for (const side of [-1, 1]) {
        const la = qa + side * 1.05, ex = qx + Math.cos(la) * L, ey = qy + Math.sin(la) * L + 2;
        c.strokeStyle = mix(o.leaf, o.tip, Math.pow(k / n, 1.6)); c.lineWidth = 2.2 * (1 - k / n) + 0.8;
        c.beginPath(); c.moveTo(qx, qy); c.quadraticCurveTo((qx + ex) / 2, (qy + ey) / 2 - 3, ex, ey); c.stroke();
      }
    }
    const tip = pts[n];
    glow(c, tip[0], tip[1], 10, o.tip, 0.5);
  }

  function liveCamp(ctx, t, rnd) {
    if (!liveCamp.st) {
      const r = mkR(rnd, 30399);
      liveCamp.st = {
        fire: makeEmbers(r, 16, [A1.fire[0] - 8, A1.fire[1] - 8, A1.fire[0] + 8, A1.fire[1], 120]),
        beacon: makeEmbers(r, 12, [A1.beacon[0] - 10, A1.beacon[1] - 10, A1.beacon[0] + 10, A1.beacon[1], 110]),
        ground: makeEmbers(r, 14, [0, 330, W, 600, 160]),
        motes: Array.from({ length: 12 }, () => ({ x: r.r(0, W), y: r.r(320, 590), sp: r.r(8, 22), ph: r() * TAU, s: r.r(1.5, 3) })),
      };
    }
    const st = liveCamp.st;
    ctx.globalCompositeOperation = 'lighter';
    const flick = (k) => 0.75 + 0.25 * Math.sin(t * 9.3 + k) * Math.sin(t * 5.1 + k * 2);
    // crater + beacon + campfire glows
    const [cx, cy] = A1.crater;
    spr(ctx, dotSprite('#ff8a3a'), cx, cy, 70, 0.18 + 0.1 * Math.sin(t * 1.3), 0.6);
    const [bx, by] = A1.beacon;
    spr(ctx, dotSprite('#ffa040'), bx, by - 4, 70, 0.28 * flick(1), 1);
    const [fx, fy] = A1.fire;
    spr(ctx, dotSprite('#ff9040'), fx, fy - 4, 56, 0.3 * flick(2), 0.7);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // living flame tongues
    for (let k = 0; k < 3; k++) {
      const s = 0.8 + 0.3 * Math.sin(t * 8 + k * 2.1), lean = Math.sin(t * 3 + k) * 4 - 4;
      flame(ctx, bx - 8 + k * 7, by + 9, 11 - k * 2, (26 - k * 5) * s, lean, ['#ff6a2a', '#ffb347', '#fff2c0'], 0.85);
    }
    for (let k = 0; k < 3; k++) {
      const s = 0.75 + 0.35 * Math.sin(t * 10 + k * 1.7);
      flame(ctx, fx - 5 + k * 5, fy, 7, 14 * s, Math.sin(t * 4 + k) * 2, ['#ff6a2a', '#ffb347', '#fff2c0'], 0.9);
    }
    // smoke: volcano plume, campfire wisps, the heat vent
    const sm = puffSprite('#8a6a8a'), sw = puffSprite('#e8d6e0');
    for (let k = 0; k < 6; k++) {
      const life = (t * 0.035 + k / 6) % 1;
      spr(ctx, sm, cx - 6 - life * 170 * life, cy - 8 - life * 140, 14 + life * 46, 0.22 * Math.sin(life * Math.PI), 0.8);
    }
    for (let k = 0; k < 4; k++) {
      const life = (t * 0.12 + k / 4) % 1;
      spr(ctx, sw, fx + Math.sin(t + k) * 4 - life * 18, fy - 30 - life * 60, 5 + life * 12, 0.16 * Math.sin(life * Math.PI));
    }
    for (const [vx, vy] of A1.vents) for (let k = 0; k < 3; k++) {
      const life = (t * 0.2 + k / 3) % 1;
      spr(ctx, sw, vx - life * 10, vy - life * 50, 4 + life * 12, 0.22 * Math.sin(life * Math.PI));
    }
    ctx.globalCompositeOperation = 'lighter';
    // lanterns twinkle, pad lights chase, trail lamps breathe
    A1.lanterns.forEach((l, i) => spr(ctx, dotSprite(l[2]), l[0], l[1], l[3] ? 14 : 9, 0.35 + 0.3 * Math.sin(t * 2.2 + i * 1.7), 1));
    A1.padLights.forEach((l, i) => {
      if (l[3]) { spr(ctx, dotSprite(l[2]), l[0], l[1], 16, Math.sin(t * 3) > 0.2 ? 0.9 : 0.15); return; }
      const k = (t * 1.2 - i / 10) % 1;
      spr(ctx, dotSprite(l[2]), l[0], l[1], 7, 0.25 + 0.7 * Math.pow(1 - k, 4), 0.7);
    });
    A1.lamps.forEach((l, i) => spr(ctx, dotSprite('#ffb060'), l[0], l[1], 12, 0.3 + 0.12 * Math.sin(t * 6 + i * 2.3) * Math.sin(t * 2.7 + i), 1));
    const [mx, my] = A1.mast;
    spr(ctx, dotSprite('#ff5a5a'), mx, my - 8, 12, (t % 1.6) < 0.25 ? 0.95 : 0.1);
    // embers
    drawEmbers(ctx, t, st.fire, '#ff9040', '#ffe0a0', 0.9);
    drawEmbers(ctx, t, st.beacon, '#ff9040', '#ffe0a0', 0.9);
    drawEmbers(ctx, t, st.ground, '#ff7a3a', '#ffc070', 0.45);
    ctx.globalCompositeOperation = 'source-over';
    // ash motes drifting on the evening wind
    const ash = puffSprite('#d8c0c0');
    for (const m of st.motes) {
      const x = (m.x - t * m.sp + W * 10) % (W + 40) - 20, y = m.y + Math.sin(t * 0.8 + m.ph) * 6;
      spr(ctx, ash, x, y, m.s, 0.22);
    }
    ctx.globalAlpha = 1;
  }

  // ======================================================================
  // AREA 2 — 熔岩河谷  (volcano_1)
  // Night. Teal-indigo sky, a cold moon. Organ-pipe basalt cliffs frame a valley; far away a lava
  // fall drops from the ridge onto the Sky Anvil and spills into a river that crosses the scene.
  // Foreground: a causeway of hexagonal basalt, warm along the river, cool toward us.
  // ======================================================================
  const P2 = {
    sky: [[0, '#08112a'], [0.3, '#10234a'], [0.55, '#1c2c58'], [0.75, '#352a58'], [0.88, '#6a2e4c'], [1, '#b8482e']],
    lava: '#ff5a1a', lava2: '#ffa030', lava3: '#ffeaa8',
    colCool: '#252c4c', colMid: '#3e2c44', colWarm: '#b4502e', cap: '#7286b8', capWarm: '#ffa868', joint: '#120e1e',
    spring: '#53dccb', spring2: '#1f8a9a', mineral: '#e8cfa0',
  };
  const A2 = {
    fall: [[505, 128, 12], [503, 144, 15], [500, 164, 19], [499, 184, 22]],
    anvil: { cx: 492, top: 186 },
    pool: [486, 268],
    main: null, left: null, spill: [], moon: [372, 84], spring: [272, 335], pod: [168, 319], probe: [650, 316],
  };

  function paintValley(c, rnd) {
    const r = mkR(rnd, 30321);
    // ---------------- sky
    c.fillStyle = lin(c, 0, 0, 0, 300, P2.sky); c.fillRect(0, 0, W, 300);
    for (let i = 0; i < 160; i++) {
      const x = r.r(200, 760), y = r.r(30, 200), a = Math.pow(1 - (y - 30) / 175, 1.2) * r.r(0.15, 0.85);
      c.fillStyle = rgba(r() < 0.15 ? '#ffe0c0' : '#d8e4ff', a);
      const s = r() < 0.06 ? 1.9 : r.r(0.6, 1.2); c.fillRect(x, y, s, s);
    }
    // cold moon with soft halo
    const [mx, my] = A2.moon;
    glow(c, mx, my, 130, '#8aa8ff', 0.16, 1, 'screen');
    glow(c, mx, my, 50, '#c8d8ff', 0.3, 1, 'screen');
    c.fillStyle = rad(c, mx - 7, my - 7, 2, 24, [[0, '#f8fbff'], [0.6, '#d4ddf6'], [1, '#93a3d2']]);
    ell(c, mx, my, 22, 22); c.fill();
    for (const [dx, dy, rr] of [[-6, 4, 4.5], [7, -5, 3], [5, 9, 2.5], [-9, -8, 2], [10, 4, 1.6]]) { c.fillStyle = rgba('#8090c0', 0.45); ell(c, mx + dx, my + dy, rr, rr * 0.85); c.fill(); }
    c.fillStyle = rad(c, mx + 14, my + 10, 4, 30, [[0, rgba('#1a2250', 0.6)], [1, rgba('#1a2250', 0)]]); ell(c, mx, my, 22, 22); c.fill();
    // ash plume rising from behind the ridge, underlit by the lava
    softLayer(c, 3, (s) => {
      plume(s, r, 600, 150, 150, 240, 24, 90, '#a04838', '#1c2246', 0.5);
      plume(s, r, 640, 160, 120, 300, 20, 70, '#c05a3a', '#262a52', 0.35);
      cloudBand(s, r, 160, 560, 196, 10, '#2a2a58', '#c0583e', 0.35);
      cloudBand(s, r, 560, 980, 210, 12, '#2a2a58', '#d06040', 0.4);
    });
    // ---------------- far ridge the fall pours from
    const nw = fbm(rnd, 3221, 5);
    const ridgeY = (x) => 126 + nw(x * 0.012) * 18 + Math.pow(Math.abs(x - 480) / 260, 2) * 34 + (Math.abs(x - 503) < 16 ? 6 * Math.cos((x - 503) / 16 * Math.PI / 2) : 0);
    c.fillStyle = lin(c, 0, 110, 0, 280, [[0, '#2c2c52'], [0.55, '#40284a'], [1, '#8a3a32']]);
    ridgePath(c, ridgeY, 150, 820, 4, 290); c.fill();
    c.save(); ridgePath(c, ridgeY, 150, 820, 4, 290); c.clip();
    for (let k = 0; k < 120; k++) { // far columns as vertical striations
      const x = r.r(150, 820), y0 = ridgeY(x) + r.r(2, 30), len = r.r(20, 120);
      c.strokeStyle = rgba(r() < 0.5 ? '#14122a' : '#5a4a78', r.r(0.12, 0.3)); c.lineWidth = r.r(1, 3);
      c.beginPath(); c.moveTo(x, y0); c.lineTo(x + r.s() * 2, y0 + len); c.stroke();
    }
    c.fillStyle = lin(c, 0, 200, 0, 290, [[0, rgba('#ff6a2a', 0)], [1, rgba('#ff6a2a', 0.22)]]); c.fillRect(150, 180, 670, 110);
    c.restore();
    ridgeRim(c, ridgeY, 150, 820, 4, rgba('#9ab0f0', 0.5), 1.2);
    // distant hairline falls on the ridge
    for (const fx of [292, 668, 742]) {
      const y0 = ridgeY(fx) + 6, pts = [];
      for (let k = 0; k <= 8; k++) pts.push([fx + Math.sin(k) * 1.5, y0 + k * 12]);
      glowPath(c, pts, P2.lava, 0.9, 0.55);
    }
    // ---------------- far plains between the cliff feet
    c.fillStyle = lin(c, 0, 240, 0, 296, [[0, '#4a2438'], [1, '#2a1a30']]);
    ridgePath(c, (x) => 252 + Math.sin(x * 0.02) * 3, 150, 820, 6, 300); c.fill();
    for (let i = 0; i < 40; i++) { // glowing crack network on the far lava field
      let x = r.r(170, 800), y = r.r(256, 290); const pts = [[x, y]];
      for (let k = 0; k < r.i(3, 7); k++) { x += r.s() * 14; y += r.s() * 2; pts.push([x, y]); }
      glowPath(c, pts, P2.lava, 0.7, r.r(0.25, 0.6));
    }
    // ---------------- the lava fall and the Sky Anvil
    skyAnvil(c, r);
    // ---------------- basalt cliffs (far hazy set, then the near organ pipes)
    basaltWall(c, r, { x0: 110, x1: 330, base: 292, top: (x) => 168 + (x - 110) * 0.32, w: [14, 20], jit: 8, lit: 1, haze: 0.45 });
    basaltWall(c, r, { x0: 640, x1: 860, base: 292, top: (x) => 236 - (x - 640) * 0.3, w: [14, 20], jit: 8, lit: -1, haze: 0.45 });
    basaltWall(c, r, { x0: -24, x1: 262, base: 296, top: (x) => 46 + Math.pow(Math.max(0, x) / 262, 1.6) * 196, w: [24, 32], jit: 10, lit: 1, haze: 0 });
    basaltWall(c, r, { x0: 704, x1: 990, base: 296, top: (x) => 240 - Math.pow(Math.max(0, x - 704) / 286, 1.5) * 196, w: [24, 32], jit: 10, lit: -1, haze: 0 });
    // talus at the cliff feet
    const tal = { base: '#3a2a3e', dark: '#1a1222', light: '#a04a30', rim: '#ffa060', rimA: 0.6, lx: 1, shadowA: 0.3 };
    for (let k = 0; k < 9; k++) boulder(c, r, r.r(0, 250), r.r(287, 296), r.r(8, 22), r.r(5, 11), tal);
    for (let k = 0; k < 9; k++) boulder(c, r, r.r(710, W), r.r(287, 296), r.r(8, 22), r.r(5, 11), Object.assign({}, tal, { lx: -1 }));
    // ---------------- the river
    lavaRiver(c, r);
    // ---------------- hex causeway
    hexCauseway(c, r, rnd);
    // ---------------- story props
    hotSpring(c, r);
    healPod(c);
    probe(c);
    valleyForeground(c, r);
    // night light pass: moonlight cools the front, river warms the back
    c.save();
    c.globalCompositeOperation = 'soft-light';
    c.fillStyle = lin(c, 0, 300, 0, H, [[0, 'rgba(255,140,60,0.5)'], [0.3, 'rgba(255,140,60,0)'], [1, 'rgba(60,90,200,0.45)']]);
    c.fillRect(0, 300, W, H - 300);
    c.restore();
    finish(c, rnd, 3299, 0.55, 0.05, '#070a1e');
  }

  function skyAnvil(c, r) {
    const { cx, top } = A2.anvil, pool = A2.pool;
    // backlight: halo behind the mesa so its silhouette reads dark against fire
    glow(c, cx + 10, top + 10, 210, '#ff6a2a', 0.38, 0.75);
    glow(c, pool[0], pool[1] - 6, 170, '#ff6a2a', 0.42, 0.3);
    // the fall from the ridge notch
    const fall = spline(A2.fall, 8);
    c.save(); c.globalCompositeOperation = 'lighter';
    curve(c, ribbon(fall, 2.6), true); c.fillStyle = rgba('#ff5a1a', 0.22); c.fill();
    c.restore();
    curve(c, ribbon(fall, 1), true);
    c.fillStyle = lin(c, 490, 0, 515, 0, [[0, '#ff6a1a'], [0.35, '#ffc050'], [0.6, '#fff0b0'], [1, '#ff7a2a']]); c.fill();
    for (let k = 0; k < 7; k++) {
      const off = (k / 6 - 0.5) * 0.8;
      strokePath(c, fall.map((p) => [p[0] + off * p[2], p[1]]), rgba(k % 2 ? '#fff8d0' : '#ff8a30', 0.5), 1);
    }
    // the anvil mesa: a pointed horn to the west, a squared heel to the east, pinched waist, broad feet
    const T = top, hornX = cx - 152, heelX = cx + 108;
    const outline = [
      [hornX, T + 10], [cx - 114, T + 1], [cx - 70, T - 2], [cx + 60, T - 3], [heelX - 2, T - 2], [heelX + 2, T + 3],
      [heelX + 1, T + 22], [cx + 64, T + 26], [cx + 46, T + 32], [cx + 37, T + 46], [cx + 41, T + 58], [cx + 66, T + 66], [cx + 96, 268],
      [cx - 98, 268], [cx - 72, T + 64], [cx - 49, T + 56], [cx - 43, T + 44], [cx - 52, T + 32], [cx - 84, T + 25], [cx - 122, T + 17],
    ];
    shadow(c, cx, 268, 140, 8, 0.5);
    poly(c, outline);
    c.fillStyle = lin(c, 0, T - 4, 0, 268, [[0, '#3a3456'], [0.3, '#1c162e'], [0.8, '#22162a'], [1, '#4a1e24']]); c.fill();
    c.save(); poly(c, outline); c.clip();
    for (let k = 0; k < 46; k++) { // columnar jointing on the body
      const x = r.r(cx - 100, cx + 104);
      c.strokeStyle = rgba(r() < 0.55 ? '#0c0a18' : '#5a5080', 0.28); c.lineWidth = r.r(1, 2.4);
      c.beginPath(); c.moveTo(x, T + r.r(0, 24)); c.lineTo(x + r.s() * 3, 270); c.stroke();
    }
    // the face under the horn and heel is in shadow; the waist glows from the pool below
    c.fillStyle = lin(c, 0, T + 4, 0, T + 30, [[0, 'rgba(8,6,16,0)'], [1, 'rgba(8,6,16,0.35)']]); c.fillRect(cx - 160, T + 4, 280, 26);
    c.fillStyle = lin(c, 0, 248, 0, 268, [[0, rgba('#ff6a2a', 0)], [1, rgba('#ff8a3a', 0.45)]]); c.fillRect(cx - 160, 248, 320, 22);
    c.restore();
    // outline light: cold moon on the upper west edges, lava warmth along the lower east edges
    c.strokeStyle = rgba('#b4c6ff', 0.75); c.lineWidth = 1.3;
    c.beginPath(); c.moveTo(outline[19][0], outline[19][1]); c.lineTo(hornX, T + 10); c.lineTo(cx - 114, T + 1); c.lineTo(cx - 70, T - 2); c.stroke();
    c.strokeStyle = rgba('#ffa060', 0.8); c.lineWidth = 1.3;
    c.beginPath(); for (let k = 5; k <= 12; k++) { const p = outline[k]; if (k === 5) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); } c.stroke();
    c.beginPath(); for (let k = 14; k <= 17; k++) { const p = outline[k]; if (k === 14) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); } c.stroke();
    // lava pooling across the anvil face and dripping off horn and heel
    c.fillStyle = lin(c, hornX, 0, heelX, 0, [[0, rgba('#ff6a1a', 0.3)], [0.3, '#ff8a2a'], [0.55, '#ffd060'], [0.8, '#ff8a2a'], [1, rgba('#ff6a1a', 0.5)]]);
    c.beginPath(); c.moveTo(hornX + 26, T + 1); c.quadraticCurveTo(cx, T - 8, heelX - 2, T + 1); c.quadraticCurveTo(cx, T + 4, hornX + 26, T + 1); c.fill();
    glow(c, 500, T - 2, 60, '#ffd070', 0.55, 0.45);
    A2.spill = [];
    for (const [sx, wid, ex] of [[hornX + 12, 6, -6], [heelX + 1, 9, 6], [cx - 66, 4, -3]]) {
      const pts = spline([[sx, T + 4, wid * 0.7], [sx + ex * 0.3, T + 26, wid], [sx + ex, T + 46, wid * 1.1], [sx + ex * 1.3, 266, wid * 1.3]], 6);
      c.save(); c.globalCompositeOperation = 'lighter'; curve(c, ribbon(pts, 3), true); c.fillStyle = rgba('#ff5a1a', 0.18); c.fill(); c.restore();
      curve(c, ribbon(pts, 1), true); c.fillStyle = lin(c, sx - wid, 0, sx + wid, 0, [[0, '#ff5a1a'], [0.5, '#ffd070'], [1, '#ff5a1a']]); c.fill();
      A2.spill.push(pts);
    }
    // rim light from the moon on the anvil's top edge, and hot spray at the impact point
    c.strokeStyle = rgba('#a8bcff', 0.55); c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(hornX, T + 6); c.lineTo(hornX + 30, T - 1); c.lineTo(cx - 60, T - 3); c.stroke();
    for (let k = 0; k < 26; k++) {
      const a = -Math.PI / 2 + r.s() * 1.3, L = r.r(6, 28), sx = 500 + r.s() * 6, sy = T - 2;
      c.strokeStyle = rgba(r() < 0.5 ? '#ffe9a0' : '#ff9a40', r.r(0.4, 0.9)); c.lineWidth = r.r(0.6, 1.3);
      c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + Math.cos(a) * L, sy + Math.sin(a) * L, sx + Math.cos(a) * L * 1.4, sy + Math.sin(a) * L * 0.8 + 6); c.stroke();
    }
    // the pool at the anvil's feet
    glow(c, pool[0], pool[1] + 4, 130, '#ff6a2a', 0.22, 0.12);
    c.fillStyle = lin(c, 0, pool[1] - 8, 0, pool[1] + 8, [[0, '#ffd070'], [1, '#ff6a1a']]);
    ell(c, pool[0], pool[1], 118, 8); c.fill();
    c.fillStyle = rgba('#fff2c0', 0.8); ell(c, pool[0] + 8, pool[1] - 1, 60, 2.2); c.fill();
  }

  function basaltWall(c, r, o) {
    const cols = [];
    for (let x = o.x0; x < o.x1;) {
      const w = r.r(o.w[0], o.w[1]);
      cols.push({ x, w, top: o.top(x + w / 2) + r.s() * o.jit, base: o.base + r.r(-2, 3) });
      x += w * r.r(0.9, 1);
    }
    // the taller pipes stand behind
    const order = cols.slice().sort((a, b) => a.top - b.top);
    for (const k of order) prism(c, r, k.x, k.w, k.top, k.base, o);
  }

  function prism(c, r, x, w, top, base, o) {
    const hz = o.haze || 0, hazeCol = '#3a3058';
    const cool = mix(P2.colCool, hazeCol, hz), midc = mix(P2.colMid, hazeCol, hz), warm = mix(P2.colWarm, '#6a3040', hz);
    const cap = w * 0.24, split = o.lit > 0 ? 0.4 : 0.6, xm = x + w * split, h = base - top;
    const wr = Math.min(0.95, 120 / Math.max(1, h)); // warm light reaches ~120px up the column
    const faceA = lin(c, 0, top, 0, base, [[0, mix(cool, '#000000', 0.25)], [Math.max(0, 1 - wr), mix(midc, '#000000', 0.25)], [1, mix(warm, '#000000', 0.35)]]);
    const faceB = lin(c, 0, top, 0, base, [[0, cool], [Math.max(0, 1 - wr), midc], [1, warm]]);
    const leftFace = [[x, top], [xm, top + cap], [xm, base], [x, base]], rightFace = [[xm, top + cap], [x + w, top], [x + w, base], [xm, base]];
    poly(c, leftFace); c.fillStyle = o.lit > 0 ? faceA : faceB; c.fill();
    poly(c, rightFace); c.fillStyle = o.lit > 0 ? faceB : faceA; c.fill();
    // cap: moonlit hexagon top, warmed at its front edge
    const capPts = [[x, top], [x + w * 0.24, top - cap * 0.85], [x + w * 0.76, top - cap * 0.85], [x + w, top], [xm, top + cap]];
    poly(c, capPts);
    c.fillStyle = lin(c, 0, top - cap, 0, top + cap, [[0, mix(P2.cap, hazeCol, hz * 0.6)], [1, mix(mix(P2.cap, '#5a4a70', 0.5), hazeCol, hz)]]); c.fill();
    // joints across the pipe
    c.lineWidth = 1;
    for (let jy = top + r.r(12, 34); jy < base - 8; jy += r.r(18, 46)) {
      const j1 = jy + r.s() * 2, j2 = jy + cap * 0.6 + r.s() * 2, j3 = jy + r.s() * 2;
      c.strokeStyle = rgba(P2.joint, 0.55);
      c.beginPath(); c.moveTo(x + 0.5, j1); c.lineTo(xm, j2); c.lineTo(x + w - 0.5, j3); c.stroke();
      c.strokeStyle = rgba(jy > base - 110 ? '#ffa060' : '#8a9ad0', 0.16 * (1 - hz));
      c.beginPath(); c.moveTo(x + 0.5, j1 + 1.2); c.lineTo(xm, j2 + 1.2); c.lineTo(x + w - 0.5, j3 + 1.2); c.stroke();
    }
    // edges: cool moon rim on the cap, warm rim on the lit vertical edge
    c.strokeStyle = rgba('#b4c4ff', 0.5 * (1 - hz)); c.lineWidth = 1;
    c.beginPath(); c.moveTo(x, top); c.lineTo(x + w * 0.24, top - cap * 0.85); c.lineTo(x + w * 0.76, top - cap * 0.85); c.stroke();
    const ex = o.lit > 0 ? x + w - 0.6 : x + 0.6;
    c.strokeStyle = lin(c, 0, base - 140, 0, base, [[0, rgba('#ffa060', 0)], [1, rgba('#ffb070', 0.7 * (1 - hz * 0.7))]]);
    c.lineWidth = 1.2; c.beginPath(); c.moveTo(ex, Math.max(top, base - 140)); c.lineTo(ex, base); c.stroke();
    c.strokeStyle = rgba('#0c0a16', 0.5); c.lineWidth = 0.8; c.beginPath(); c.moveTo(xm, top + cap); c.lineTo(xm, base); c.stroke();
    // occasional crystal nest on a ledge
    if (!hz && r() < 0.12 && h > 60) {
      const cy = top + r.r(20, h * 0.5);
      crystals(c, r, x + w * 0.5, cy, 0.28, { lit: '#ff9a5a', dark: '#a03a2a', edge: rgba('#fff0c0', 0.8), glow: '#ff7a3a', glowA: 0.3 });
    }
  }

  function lavaRiver(c, r) {
    const main = spline([[486, 268, 26], [528, 279, 30], [596, 290, 32], [690, 296, 34], [800, 300, 34], [900, 301, 34], [1000, 302, 34]], 10);
    const left = spline([[476, 270, 22], [430, 283, 26], [350, 293, 30], [240, 298, 32], [120, 301, 34], [-40, 302, 34]], 10);
    A2.main = main; A2.left = left;
    for (const path of [main, left]) {
      // glow on the banks
      c.save(); c.globalCompositeOperation = 'lighter';
      curve(c, ribbon(path, 3.2, 0.5), true); c.fillStyle = rgba('#ff5a1a', 0.12); c.fill();
      curve(c, ribbon(path, 1.8, 0.5), true); c.fillStyle = rgba('#ff6a1a', 0.18); c.fill();
      c.restore();
      // dark crusted banks
      curve(c, ribbon(path, 1.25, 0.5), true); c.fillStyle = '#2a1418'; c.fill();
      // molten body
      curve(c, ribbon(path, 1, 0.5), true);
      c.fillStyle = lin(c, 0, 262, 0, 316, [[0, '#ffb040'], [0.5, '#ff7a20'], [1, '#e04a18']]); c.fill();
      c.save(); curve(c, ribbon(path, 1, 0.5), true); c.clip();
      // hot core and drifting crust plates
      strokePath(c, path.map((p) => [p[0], p[1] - p[2] * 0.06]), rgba('#fff0b0', 0.75), 2.2);
      for (let k = 0; k < path.length; k += 1) {
        const p = path[k];
        if (r() < 0.55) {
          const px = p[0] + r.s() * 6, py = p[1] + r.s() * p[2] * 0.2, s = r.r(3, 9);
          c.fillStyle = rgba('#3a1a1a', r.r(0.5, 0.85));
          poly(c, [[px - s, py], [px - s * 0.3, py - s * 0.28], [px + s, py - s * 0.15], [px + s * 0.6, py + s * 0.25], [px - s * 0.5, py + s * 0.22]]); c.fill();
          c.strokeStyle = rgba('#ffd070', 0.6); c.lineWidth = 0.8; c.stroke();
        }
      }
      c.restore();
    }
    // the near bank lip: the causeway's edge catches the glow
    const lip = [];
    for (let x = -10; x <= W + 10; x += 8) lip.push([x, 316 + Math.sin(x * 0.03) * 1.5 + Math.sin(x * 0.11) * 1]);
    c.fillStyle = '#1e1622';
    c.beginPath(); c.moveTo(-10, 330); for (const p of lip) c.lineTo(p[0], p[1]); c.lineTo(W + 10, 330); c.closePath(); c.fill();
    strokePath(c, lip, rgba('#ffb060', 0.85), 1.6);
    strokePath(c, lip.map((p) => [p[0], p[1] - 1.5]), rgba('#ff7a2a', 0.4), 2.5);
  }

  function hexCauseway(c, r, rnd) {
    const y0 = 318, gm = gmap(y0, H, 0.62, 0.5), s = 30;
    c.fillStyle = lin(c, 0, y0, 0, H, [[0, '#2a1e26'], [1, '#14121e']]); c.fillRect(0, y0, W, H - y0);
    const hexes = [];
    const dz = 1.5 * s, dx = Math.sqrt(3) * s;
    for (let row = 0, Z = 4; Z < gm.Zmax + 60; row++, Z += dz) {
      const off = row % 2 ? dx / 2 : 0;
      for (let X = -900 + off; X < 900; X += dx) {
        const c0 = gm.p(X, Z);
        if (c0[0] < -60 || c0[0] > W + 60) continue;
        hexes.push({ X: X + r.s() * 1.2, Z: Z + r.s() * 1.2, row });
      }
    }
    const nz = fbm(rnd, 3241, 3);
    for (const hx of hexes) {
      const pts = [];
      for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; pts.push(gm.p(hx.X + Math.cos(a) * s * 0.94, hx.Z + Math.sin(a) * s * 0.94)); }
      const ctr = gm.p(hx.X, hx.Z), sc = gm.sc(hx.Z), depth = clamp01((ctr[1] - y0) / (H - y0));
      const lift = (r() < 0.1 ? r.r(4, 9) : r.r(0, 2.4)) * sc;
      const tone = nz(hx.X * 0.01 + hx.Z * 0.013) * 0.5 + r.s() * 0.22;
      let base = mix('#6c5058', '#4a4a64', Math.min(1, depth * 1.7));
      base = tone > 0 ? mix(base, '#8a8098', tone * 0.5) : mix(base, '#262234', -tone * 0.6);
      const tint = r();
      if (tint < 0.12) base = mix(base, '#7a4840', 0.35); else if (tint < 0.22) base = mix(base, '#3a4a70', 0.3);
      const up = pts.map((p) => [p[0], p[1] - lift]);
      if (lift > 0.5) { // visible front side faces of a raised column
        poly(c, [up[2], up[1], up[0], pts[0], pts[1], pts[2]]); c.fillStyle = mix(base, '#120e1a', 0.6); c.fill();
      }
      poly(c, up); c.fillStyle = base; c.fill();
      // back edges: warm near the river, moonlit blue nearer to us
      const rimC = mix('#ffa060', '#9ab0e0', Math.min(1, depth * 1.4));
      c.strokeStyle = rgba(rimC, 0.17 + 0.16 * (1 - depth)); c.lineWidth = Math.max(0.7, 1.2 * sc);
      c.beginPath(); c.moveTo(up[2][0], up[2][1]); c.lineTo(up[3][0], up[3][1]); c.lineTo(up[4][0], up[4][1]); c.lineTo(up[5][0], up[5][1]); c.stroke();
      c.strokeStyle = rgba('#0e0a16', 0.3); c.lineWidth = Math.max(0.6, 1.1 * sc);
      c.beginPath(); c.moveTo(up[5][0], up[5][1]); c.lineTo(up[0][0], up[0][1]); c.lineTo(up[1][0], up[1][1]); c.lineTo(up[2][0], up[2][1]); c.stroke();
      // a little surface wear
      if (r() < 0.5) { c.fillStyle = rgba(r() < 0.5 ? '#1a1624' : '#a898b0', 0.12); ell(c, ctr[0] + r.s() * 8 * sc, ctr[1] - lift + r.s() * 3 * sc, r.r(3, 9) * sc, r.r(1, 3) * sc); c.fill(); }
      if (r() < 0.06) { // hairline crack, faintly hot near the river
        const a = gm.p(hx.X - s * 0.5, hx.Z - s * 0.2), b = gm.p(hx.X + s * 0.4, hx.Z + s * 0.3);
        strokePath(c, [[a[0], a[1] - lift], [ctr[0] + 3, ctr[1] - lift], [b[0], b[1] - lift]], rgba(depth < 0.3 ? '#ff8a3a' : '#120e1a', 0.6), 1);
      }
    }
    // drifts of pale ash soften the middle of the causeway (calm walking ground)
    softLayer(c, 4, (sx) => {
      for (let i = 0; i < 64; i++) {
        const y = r.r(336, 590), p = persp(y, y0, H, 0.5), x = r.r(60, 900);
        sx.fillStyle = rgba(r() < 0.7 ? '#86788a' : '#3a3046', r.r(0.16, 0.32));
        ell(sx, x, y, r.r(60, 150) * p, r.r(10, 22) * p); sx.fill();
      }
    });
    // warm light thrown on the causeway by the river
    c.save(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = lin(c, 0, 316, 0, 420, [[0, 'rgba(255,110,40,0.3)'], [0.4, 'rgba(255,110,40,0.1)'], [1, 'rgba(255,110,40,0)']]);
    c.fillRect(0, 316, W, 110);
    c.restore();
  }

  function hotSpring(c, r) {
    const [x, y] = A2.spring;
    glow(c, x, y, 90, '#3ad0c0', 0.22, 0.4);
    // sinter terraces
    for (let k = 3; k >= 0; k--) {
      c.fillStyle = mix(P2.mineral, '#6a4a52', k * 0.2); ell(c, x + k * 3, y + k * 2.4, 40 + k * 7, 8.5 + k * 2.3); c.fill();
      c.strokeStyle = rgba('#fff0d0', 0.45); c.lineWidth = 1; c.beginPath(); c.ellipse(x + k * 3, y + k * 2.4, 40 + k * 7, 8.5 + k * 2.3, 0, 0.1, Math.PI - 0.1); c.stroke();
    }
    c.fillStyle = rad(c, x - 6, y - 2, 3, 40, [[0, '#d8fff8'], [0.35, P2.spring], [1, P2.spring2]]);
    ell(c, x, y, 35, 7); c.fill();
    c.strokeStyle = rgba('#e8fffa', 0.6); c.lineWidth = 1;
    for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(x - 5 + k * 3, y, 10 + k * 7, 1.8 + k * 1.3, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    softLayer(c, 2, (s) => { for (let k = 0; k < 2; k++) plume(s, r, x - 12 + k * 22, y - 3, 50, -16 + k * 10, 5, 18, '#e8fffa', '#a0b8d8', 0.13); });
  }

  function healPod(c) {
    // 暖炉's recovery capsule: a warm glass-domed bed pod on a plinth, fed by the spring through a pipe
    const [x, y] = A2.pod, dir = Math.sign(A2.spring[0] - x), sx = A2.spring[0] - dir * 34, sy = A2.spring[1] - 2, ex = x + dir * 40;
    c.strokeStyle = '#2a2a3c'; c.lineWidth = 5; c.beginPath(); c.moveTo(sx, sy); c.bezierCurveTo(sx - dir * 24, sy + 4, ex + dir * 24, y + 2, ex, y - 6); c.stroke();
    c.strokeStyle = '#6a7898'; c.lineWidth = 3; c.stroke();
    c.strokeStyle = rgba('#c8d8f0', 0.6); c.lineWidth = 1; c.beginPath(); c.moveTo(sx, sy - 1); c.bezierCurveTo(sx - dir * 24, sy + 3, ex + dir * 24, y + 1, ex, y - 7); c.stroke();
    for (const k of [0.3, 0.62]) { const px = sx + (ex - sx) * k, py = sy + (y - 6 - sy) * k + 3; c.fillStyle = '#8a98b8'; c.fillRect(px - 2, py - 3.5, 4, 7); }
    shadow(c, x + 6, y + 3, 52, 8, 0.55);
    glow(c, x, y - 10, 80, '#ff9a50', 0.22, 0.6);
    // plinth
    poly(c, [[x - 44, y], [x - 38, y - 9], [x + 38, y - 9], [x + 44, y]]); c.fillStyle = '#2e3246'; c.fill();
    c.fillStyle = '#4a5270'; c.fillRect(x - 38, y - 10, 76, 2);
    c.fillStyle = '#7ff0e0'; for (let k = 0; k < 5; k++) { ell(c, x - 24 + k * 12, y - 4.5, 1.6, 1); c.fill(); }
    // shell: a rounded tub, pearl white with warm reflections
    const shell = () => { c.beginPath(); c.moveTo(x - 40, y - 26); c.quadraticCurveTo(x - 42, y - 10, x - 30, y - 10); c.lineTo(x + 30, y - 10); c.quadraticCurveTo(x + 42, y - 10, x + 40, y - 26); c.closePath(); };
    shell(); c.fillStyle = lin(c, 0, y - 28, 0, y - 10, [[0, '#f2f4fa'], [0.5, '#c4cce0'], [1, '#7a84a4']]); c.fill();
    c.fillStyle = rgba('#ffb070', 0.35); c.fillRect(x - 40, y - 26, 80, 3);
    c.strokeStyle = rgba('#5a6280', 0.7); c.lineWidth = 1; c.beginPath(); c.moveTo(x - 36, y - 18); c.lineTo(x + 36, y - 18); c.stroke();
    // glass canopy with the amber healing light inside
    const dome = () => { c.beginPath(); c.moveTo(x - 38, y - 26); c.bezierCurveTo(x - 36, y - 58, x + 36, y - 58, x + 38, y - 26); c.closePath(); };
    dome(); c.fillStyle = lin(c, 0, y - 56, 0, y - 26, [[0, 'rgba(255,232,170,0.9)'], [0.6, 'rgba(255,170,90,0.85)'], [1, 'rgba(255,130,60,0.9)']]); c.fill();
    c.save(); dome(); c.clip();
    glow(c, x, y - 30, 40, '#fff4d0', 0.45);
    c.fillStyle = rgba('#ffffff', 0.55); c.beginPath(); c.moveTo(x - 30, y - 30); c.quadraticCurveTo(x - 28, y - 50, x - 8, y - 53); c.quadraticCurveTo(x - 24, y - 46, x - 24, y - 30); c.closePath(); c.fill();
    c.strokeStyle = rgba('#fff6e0', 0.35); c.lineWidth = 1;
    for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(x + 4, y - 30, 12 + k * 8, 3 + k * 2, 0, Math.PI, TAU); c.stroke(); }
    c.restore();
    c.strokeStyle = '#d8deec'; c.lineWidth = 2; dome(); c.stroke();
    c.strokeStyle = rgba('#7ff0e0', 0.8); c.lineWidth = 1; c.beginPath(); c.moveTo(x - 38, y - 26); c.lineTo(x + 38, y - 26); c.stroke();
    // hinge, status lamps and a little exhaust stack
    c.fillStyle = '#8a92a8'; c.fillRect(x - 42, y - 30, 6, 6);
    c.fillStyle = '#6fe3a1'; ell(c, x - 30, y - 14, 1.8, 1.8); c.fill(); c.fillStyle = '#ffd27a'; ell(c, x - 24, y - 14, 1.8, 1.8); c.fill();
    c.fillStyle = '#4a5270'; c.fillRect(x - 47, y - 40, 7, 30); c.fillStyle = '#6a7290'; c.fillRect(x - 48, y - 42, 9, 3);
    c.fillStyle = '#ffb060'; c.fillRect(x - 45, y - 36, 3, 8);
    c.fillStyle = '#3ad0a0'; c.fillRect(x - 3, y - 66, 6, 2); c.fillRect(x - 1, y - 68, 2, 6);
    glow(c, x, y - 66, 10, '#6fe3a1', 0.6);
  }

  function probe(c) {
    const [x, y] = A2.probe; // the geologist's thermometer staked at the river's edge
    c.strokeStyle = '#2a2a3a'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(x - 7, y + 2); c.lineTo(x, y - 22); c.lineTo(x + 7, y + 2); c.moveTo(x, y - 22); c.lineTo(x + 1, y + 3); c.stroke();
    c.fillStyle = '#4a5470'; c.fillRect(x - 6, y - 30, 12, 9);
    c.fillStyle = '#7ff0e0'; c.fillRect(x - 4, y - 28, 8, 4);
    c.strokeStyle = '#8a92a8'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 2, y - 22); c.lineTo(x + 10, y - 6); c.lineTo(x + 12, y - 2); c.stroke();
    c.strokeStyle = rgba('#3a3a50', 0.9); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 5, y - 24); c.bezierCurveTo(x - 20, y + 8, x - 6, y + 20, x - 18, y + 34); c.stroke();
    c.fillStyle = '#ffd27a'; poly(c, [[x + 1, y - 30], [x + 1, y - 42], [x + 11, y - 38]]); c.fill();
    c.strokeStyle = '#2a2a3a'; c.beginPath(); c.moveTo(x + 1, y - 30); c.lineTo(x + 1, y - 43); c.stroke();
  }

  function valleyForeground(c, r) {
    // bottom-left: broken hex column stumps, rim-lit by the river behind us
    const stump = (x, w, top, base, lit) => {
      const cap = w * 0.25, xm = x + w * 0.45;
      poly(c, [[x, top], [xm, top + cap], [xm, base], [x, base]]); c.fillStyle = lin(c, 0, top, 0, base, [[0, '#3a3a56'], [1, '#14121e']]); c.fill();
      poly(c, [[xm, top + cap], [x + w, top], [x + w, base], [xm, base]]); c.fillStyle = lin(c, 0, top, 0, base, [[0, '#2a2840'], [1, '#0c0a14']]); c.fill();
      poly(c, [[x, top], [x + w * 0.25, top - cap * 0.85], [x + w * 0.75, top - cap * 0.85], [x + w, top], [xm, top + cap]]); c.fillStyle = '#6a7298'; c.fill();
      c.strokeStyle = rgba(lit, 0.75); c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, top); c.lineTo(x + w * 0.25, top - cap * 0.85); c.lineTo(x + w * 0.75, top - cap * 0.85); c.lineTo(x + w, top); c.stroke();
      for (let jy = top + 22; jy < base - 6; jy += 30) { c.strokeStyle = rgba('#0a0812', 0.6); c.lineWidth = 1; c.beginPath(); c.moveTo(x, jy); c.lineTo(xm, jy + cap * 0.6); c.lineTo(x + w, jy); c.stroke(); }
    };
    shadow(c, 40, 600, 80, 18, 0.5);
    stump(-16, 40, 486, 610, '#ffb070');
    stump(18, 34, 530, 610, '#ffb070');
    stump(-8, 30, 560, 610, '#9ab0e0');
    stump(46, 26, 572, 610, '#9ab0e0');
    // bottom-right: obsidian shards and ember lilies
    const obs = { lit: '#3a3a62', dark: '#14121e', edge: rgba('#a8c0ff', 0.85) };
    crystals(c, r, 930, 602, 1.25, obs);
    crystals(c, r, 880, 606, 0.7, obs);
    for (let k = 0; k < 6; k++) emberLily(c, r, 848 + k * 18 + r.s() * 5, 600, r.r(26, 52));
    for (let k = 0; k < 3; k++) emberLily(c, r, 62 + k * 16, 600, r.r(18, 34));
    // a thin crack of light along the very bottom right
    const pts = []; for (let x = 760; x <= W; x += 12) pts.push([x, 598 - (x - 760) * 0.05 + r.s() * 2]);
    glowPath(c, pts, P2.lava, 1.2, 0.6);
  }

  function emberLily(c, r, x, y, h) {
    const lean = r.s() * 10;
    c.strokeStyle = '#1e1420'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * 0.2, y - h * 0.6, x + lean, y - h); c.stroke();
    for (const s of [-1, 1]) { c.fillStyle = '#2a1a26'; c.beginPath(); c.moveTo(x, y - 2); c.quadraticCurveTo(x + s * 10, y - h * 0.3, x + s * 14, y - h * 0.45); c.quadraticCurveTo(x + s * 4, y - h * 0.28, x, y - 2); c.fill(); }
    glow(c, x + lean, y - h - 3, 12, '#ff7a3a', 0.5);
    c.fillStyle = '#ffb050'; ell(c, x + lean, y - h - 3, 3.2, 4.2); c.fill();
    c.fillStyle = '#fff0b0'; ell(c, x + lean - 0.6, y - h - 4, 1.3, 1.8); c.fill();
  }

  function liveValley(ctx, t, rnd) {
    if (!liveValley.st) {
      const r = mkR(rnd, 30398);
      liveValley.st = {
        river: makeEmbers(r, 30, [0, 290, W, 312, 120]),
        spark: Array.from({ length: 22 }, () => ({ a: -Math.PI / 2 + r.s() * 1.25, v: r.r(30, 70), ph: r(), sp: r.r(0.7, 1.4) })),
        ash: Array.from({ length: 6 }, (_, i) => ({ ph: i / 6 })),
      };
    }
    const st = liveValley.st, T = A2.anvil.top;
    ctx.globalCompositeOperation = 'lighter';
    // river and pool breathe
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.4);
    spr(ctx, dotSprite('#ff6a1a'), A2.pool[0], A2.pool[1], 150, 0.16 + 0.08 * pulse, 0.25);
    spr(ctx, dotSprite('#ff6a1a'), 250, 300, 220, 0.08 + 0.05 * Math.sin(t * 1.1 + 1), 0.16);
    spr(ctx, dotSprite('#ff6a1a'), 760, 300, 220, 0.08 + 0.05 * Math.sin(t * 1.2 + 2), 0.16);
    // currents
    flowFlecks(ctx, t, A2.main, 26, 0.05, '#fff0b0', 7, 0.85);
    flowFlecks(ctx, t, A2.left, 24, 0.05, '#fff0b0', 7, 0.85);
    // the fall and the spills run downward
    const fall = A2.fall, sFall = dotSprite('#fff6d0');
    for (let k = 0; k < 10; k++) {
      const u = (t * 0.9 + k / 10) % 1, i = Math.min(2, Math.floor(u * 3)), q = u * 3 - i, a = fall[i], b = fall[i + 1];
      spr(ctx, sFall, a[0] + (b[0] - a[0]) * q + Math.sin(k * 3.1) * a[2] * 0.25, a[1] + (b[1] - a[1]) * q, 5, 0.8, 1.8);
    }
    for (const pts of A2.spill) for (let k = 0; k < 3; k++) {
      const u = (t * 0.8 + k / 3) % 1, p = pts[Math.floor(u * (pts.length - 1))];
      spr(ctx, sFall, p[0], p[1], 4, 0.7 * Math.sin(u * Math.PI), 1.6);
    }
    // the anvil strikes: sparks burst at the impact point
    spr(ctx, dotSprite('#ffd070'), 500, T - 2, 34, 0.35 + 0.25 * Math.sin(t * 7) * Math.sin(t * 3.3), 0.6);
    const ss = dotSprite('#ffe9a0');
    for (const s of st.spark) {
      const life = (t * s.sp + s.ph) % 1, tt = life * 0.9;
      const x = 500 + Math.cos(s.a) * s.v * tt, y = T - 2 + Math.sin(s.a) * s.v * tt + 60 * tt * tt;
      spr(ctx, ss, x, y, 3, 1 - life);
    }
    // embers lifting off the river
    drawEmbers(ctx, t, st.river, '#ff7a2a', '#ffe0a0', 0.8);
    // spring + pod
    spr(ctx, dotSprite('#3ad0c0'), A2.spring[0], A2.spring[1], 50, 0.12 + 0.05 * Math.sin(t * 2), 0.3);
    spr(ctx, dotSprite('#ffb060'), A2.pod[0], A2.pod[1] - 36, 34, 0.18 + 0.12 * Math.sin(t * 2.6), 0.7);
    spr(ctx, dotSprite('#6fe3a1'), A2.pod[0], A2.pod[1] - 66, 9, 0.4 + 0.4 * Math.sin(t * 3.1), 1);
    const [px, py] = A2.probe;
    spr(ctx, dotSprite('#7ff0e0'), px, py - 26, 8, Math.sin(t * 4) > 0 ? 0.8 : 0.3);
    ctx.globalCompositeOperation = 'source-over';
    const steam = puffSprite('#e8fffa');
    for (let k = 0; k < 5; k++) {
      const life = (t * 0.16 + k / 5) % 1;
      spr(ctx, steam, A2.spring[0] - 20 + k * 10 + Math.sin(t + k) * 4, A2.spring[1] - 6 - life * 50, 5 + life * 14, 0.15 * Math.sin(life * Math.PI));
    }
    for (let k = 0; k < 2; k++) {
      const life = (t * 0.22 + k / 2) % 1;
      spr(ctx, steam, A2.pod[0] - 44 - life * 6, A2.pod[1] - 44 - life * 34, 3 + life * 9, 0.18 * Math.sin(life * Math.PI));
    }
    // heat shimmer over the river
    ctx.strokeStyle = 'rgba(255,200,150,0.07)'; ctx.lineWidth = 2; ctx.globalAlpha = 1;
    for (let k = 0; k < 4; k++) {
      const y = 286 - k * 7;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 24) { const yy = y + Math.sin(x * 0.05 + t * 3 + k) * 1.6; if (x) ctx.lineTo(x, yy); else ctx.moveTo(x, yy); }
      ctx.stroke();
    }
    // ash plume drifts east past the moon
    const ash = puffSprite('#2a2a4a');
    for (const a of st.ash) {
      const life = (t * 0.03 + a.ph) % 1;
      spr(ctx, ash, 610 + life * 260, 150 - life * 120, 20 + life * 50, 0.3 * Math.sin(life * Math.PI), 0.8);
    }
    ctx.globalAlpha = 1;
  }

  // ======================================================================
  // AREA 3 — 炎心火山口  (volcano_2)
  // Deep night inside the crater. Terraced walls veined with living lava radiate from the Flame
  // Heart, a vast crystal held aloft by obsidian talons over the caldera; its light climbs as a
  // pillar into the sky. A rune dais (boss) and a slab path lead from the west portal; ancient
  // forge arches stand in the western wall where the old craftsman keeps watch.
  // ======================================================================
  const P3 = {
    sky: [[0, '#06061a'], [0.35, '#120c2e'], [0.7, '#281238'], [1, '#521836']],
    wallTop: '#191328', wallMid: '#2c1c38', wallBot: '#6a2830',
    lava: '#ff6a1a', lava2: '#ffb040', lava3: '#fff0b8',
    claw: '#140e1e', clawHi: '#ff9a50', clawCool: '#7a6ac8',
    crys: '#8fd8ff', crys2: '#8a6aff',
  };
  const A3 = { heart: [720, 150], dais: [720, 442], veins: [], falls: [], moat: null, cairns: [], runes: [], arch: [118, 292] };
  const rimY3 = (x, nz) => 150 - 104 * Math.pow((x - 470) / 490, 2) + nz(x * 0.01) * 10;

  function paintCrater(c, rnd) {
    const r = mkR(rnd, 30331), nz = fbm(rnd, 3311, 5);
    A3.veins = []; A3.falls = []; A3.cairns = []; A3.runes = [];
    const [hx, hy] = A3.heart;
    // ---------------- sky
    c.fillStyle = lin(c, 0, 0, 0, 240, P3.sky); c.fillRect(0, 0, W, 260);
    for (let i = 0; i < 170; i++) {
      const x = r.r(0, W), y = r.r(30, 190), a = Math.pow(1 - (y - 30) / 170, 1.1) * r.r(0.15, 0.9);
      c.fillStyle = rgba(r() < 0.25 ? '#ffd8c0' : '#d8d8ff', a);
      const s = r() < 0.06 ? 2 : r.r(0.6, 1.3); c.fillRect(x, y, s, s);
    }
    softLayer(c, 4, (s) => { // faint violet star-cloud, cool against the crater's fire
      for (let k = 0; k < 30; k++) { s.fillStyle = rgba(k % 2 ? '#5a3a9a' : '#2a3a8a', 0.08); ell(s, 180 + k * 22 + r.s() * 30, 80 + Math.sin(k * 0.5) * 30 + r.s() * 14, r.r(30, 70), r.r(10, 22), -0.3); s.fill(); }
    });
    // the light pillar rising from the Heart
    softLayer(c, 3, (s) => {
      s.fillStyle = lin(s, hx - 70, 0, hx + 70, 0, [[0, 'rgba(255,170,80,0)'], [0.5, 'rgba(255,200,120,0.55)'], [1, 'rgba(255,170,80,0)']]);
      s.beginPath(); s.moveTo(hx - 26, hy - 40); s.lineTo(hx - 80, 0); s.lineTo(hx + 80, 0); s.lineTo(hx + 26, hy - 40); s.closePath(); s.fill();
      s.fillStyle = lin(s, hx - 20, 0, hx + 20, 0, [[0, 'rgba(255,220,160,0)'], [0.5, 'rgba(255,240,200,0.6)'], [1, 'rgba(255,220,160,0)']]);
      s.fillRect(hx - 20, 0, 40, hy - 30);
      for (let k = 0; k < 4; k++) { s.strokeStyle = rgba('#ffc080', 0.3 - k * 0.05); s.lineWidth = 6; ell(s, hx + Math.sin(k) * 6, 120 - k * 30, 44 + k * 14, 8 + k * 2); s.stroke(); }
    }, 1, 'lighter');
    glow(c, hx, hy, 280, '#ff5a2a', 0.3, 0.8);
    // smoke banks lit from below
    softLayer(c, 3, (s) => {
      cloudBand(s, r, -40, 200, 112, 9, '#1c1430', '#8a3040', 0.3);
      cloudBand(s, r, 120, 400, 132, 7, '#1c1430', '#7a2a40', 0.22);
      cloudBand(s, r, 820, 1000, 100, 10, '#1c1430', '#a0383a', 0.32);
    });
    // ---------------- crater wall: terraces, veins, falls
    const rim = (x) => rimY3(x, nz), FLOOR = 304;
    c.fillStyle = lin(c, 0, 50, 0, FLOOR, [[0, P3.wallTop], [0.45, P3.wallMid], [1, P3.wallBot]]);
    ridgePath(c, rim, -10, W + 10, 4, FLOOR + 10); c.fill();
    c.save(); ridgePath(c, rim, -10, W + 10, 4, FLOOR + 10); c.clip();
    // heart light washing the wall
    glow(c, hx, hy + 40, 330, '#ff6a2a', 0.32, 0.7);
    // terraces
    for (let k = 1; k <= 5; k++) {
      const f = k / 6, ty = (x) => rim(x) + (FLOOR - rim(x)) * f + nz(x * 0.02 + k * 7) * 6;
      const near = 0.35 + f * 0.65;
      c.fillStyle = rgba('#07040e', 0.35);
      c.beginPath(); c.moveTo(-10, ty(-10)); for (let x = -10; x <= W + 10; x += 6) c.lineTo(x, ty(x)); for (let x = W + 10; x >= -10; x -= 6) c.lineTo(x, ty(x) + 6 + f * 8); c.closePath(); c.fill();
      c.strokeStyle = lin(c, 0, 0, W, 0, [[0, rgba('#c06050', 0.25 * near)], [hx / W, rgba('#ffb070', 0.6 * near)], [1, rgba('#c06050', 0.3 * near)]]);
      c.lineWidth = 1.2; c.beginPath(); c.moveTo(-10, ty(-10)); for (let x = -10; x <= W + 10; x += 6) c.lineTo(x, ty(x)); c.stroke();
    }
    // erosion gullies
    for (let k = 0; k < 140; k++) {
      const x = r.r(-10, W + 10), y0 = rim(x) + r.r(0, 40), len = r.r(20, 90);
      c.strokeStyle = rgba(r() < 0.6 ? '#07040e' : '#6a4a70', r.r(0.1, 0.25)); c.lineWidth = r.r(1, 3);
      c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + r.s() * 4, y0 + len / 2, x + r.s() * 3, y0 + len); c.stroke();
    }
    // lava veins radiating from behind the heart
    const veinRoot = [hx, hy + 96];
    for (let v = 0; v < 11; v++) {
      const ang = Math.PI * 1.04 + (v / 10) * Math.PI * 0.92 + r.s() * 0.08;
      growVein(c, r, veinRoot[0] + Math.cos(ang) * 50, veinRoot[1] + Math.sin(ang) * 22, ang, r.r(130, 330), 2.2, 0, A3.veins);
    }
    // three slender lava falls from the terraces
    for (const [fx, top] of [[158, 170], [404, 214], [904, 130]]) {
      const pts = []; for (let y = top; y <= FLOOR; y += 8) pts.push([fx + Math.sin(y * 0.06) * 2, y]);
      glowPath(c, pts, P3.lava, 2, 0.9);
      glow(c, fx, FLOOR, 30, '#ff8a3a', 0.4, 0.4);
      A3.falls.push(pts);
    }
    c.restore();
    ridgeRim(c, rim, -10, W + 10, 4, rgba('#ff9a70', 0.4), 1.2);
    ridgeRim(c, rim, -10, W + 10, 4, rgba('#8a7ad8', 0.25), 3);
    // ---------------- an old switchback stair climbs the western wall to the rim
    craterStair(c, r, rim);
    // ---------------- the ancient forge in the western wall
    forgeRuins(c, r);
    // ---------------- caldera moat
    craterMoat(c, r);
    // ---------------- obsidian talons and the Flame Heart
    const talons = [
      [592, 296, 34, 668, 98, -46, 0], [852, 296, 34, 774, 96, 46, 0],
      [630, 304, 28, 688, 124, -24, 0], [812, 304, 28, 752, 124, 24, 0],
      [664, 312, 24, 702, 180, -12, 1], [778, 312, 24, 740, 180, 12, 1],
    ];
    for (const tl of talons) if (!tl[6]) talon(c, r, tl);
    flameHeart(c, r);
    for (const tl of talons) if (tl[6]) talon(c, r, tl);
    // ---------------- crater floor
    crustFloor(c, r, rnd);
    runeDais(c, r);
    slabPath(c, r);
    keeperCorner(c, r);
    craterForeground(c, r);
    // light pass: the heart warms the east, the night keeps the west cool
    c.save();
    c.globalCompositeOperation = 'soft-light';
    c.fillStyle = rad(c, hx, 380, 40, 520, [[0, 'rgba(255,150,70,0.5)'], [0.6, 'rgba(255,120,60,0.1)'], [1, 'rgba(90,80,190,0.28)']]);
    c.fillRect(0, 300, W, H - 300);
    c.restore();
    finish(c, rnd, 3399, 0.52, 0.05, '#06040f');
  }

  function growVein(c, r, x, y, ang, len, w, depth, out) {
    const pts = [[x, y]];
    let a = ang;
    const steps = Math.max(3, Math.round(len / 14));
    for (let k = 0; k < steps; k++) {
      a += r.s() * 0.35 + (Math.PI * 1.5 - a) * 0.02; // drift slightly upward
      x += Math.cos(a) * 14; y += Math.sin(a) * 8;
      pts.push([x, y]);
      if (depth < 2 && r() < 0.13) growVein(c, r, x, y, a + r.s() * 0.9, len * 0.45, w * 0.6, depth + 1, out);
    }
    // taper and cool off with distance from the heart
    for (let k = 0; k < pts.length - 1; k++) {
      const f = 1 - k / pts.length, ww = Math.max(0.5, w * (0.45 + 0.55 * f));
      glowPath(c, [pts[k], pts[k + 1]], depth ? '#ff5a1a' : P3.lava, ww, (depth ? 0.45 : 0.75) * (0.25 + 0.75 * f));
    }
    if (depth === 0) out.push(pts);
  }

  function craterStair(c, r, rim) {
    const legs = [[196, 286, 300, 250], [300, 250, 214, 214], [214, 214, 322, 178], [322, 178, 262, 150], [262, 150, 330, 128]];
    A3.stairLamps = [];
    for (const [x0, y0, x1, y1] of legs) {
      const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 7);
      c.strokeStyle = rgba('#07040e', 0.55); c.lineWidth = 7; c.beginPath(); c.moveTo(x0, y0 + 3); c.lineTo(x1, y1 + 3); c.stroke();
      c.strokeStyle = '#3a2a40'; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      c.strokeStyle = rgba('#ff9a70', 0.35); c.lineWidth = 1;
      for (let k = 0; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; c.beginPath(); c.moveTo(x - 2.5, y - 1.5); c.lineTo(x + 2.5, y - 1.5); c.stroke(); }
      // a lamp at each landing
      glow(c, x1, y1 - 4, 14, '#ff8a3a', 0.55);
      c.fillStyle = '#ffb04a'; ell(c, x1, y1 - 4, 1.8, 1.8); c.fill();
      A3.stairLamps.push([x1, y1 - 4]);
    }
    // a lookout niche where the stair meets the rim
    c.fillStyle = '#0c0814'; c.beginPath(); c.moveTo(322, 128); c.quadraticCurveTo(330, 112, 340, 128); c.closePath(); c.fill();
    glow(c, 331, 124, 10, '#6ab8ff', 0.5);
  }

  function forgeRuins(c, r) {
    const [ax, ay] = A3.arch;
    // stepped plinth
    for (let k = 0; k < 3; k++) { c.fillStyle = mix('#3a2838', '#1a1222', k * 0.3); c.fillRect(ax - 70 + k * 8, ay - k * 6, 140 - k * 16, 6); c.fillStyle = rgba('#ff9a60', 0.35); c.fillRect(ax - 70 + k * 8, ay - k * 6, 140 - k * 16, 1); }
    // the arch: dressed blocks around a deep doorway lit cold by crystals inside
    const aw = 46, ah = 96, top = ay - 18 - ah;
    c.fillStyle = '#2c2034';
    c.beginPath(); c.moveTo(ax - aw - 16, ay - 18); c.lineTo(ax - aw - 16, top + aw * 0.5); c.quadraticCurveTo(ax - aw - 14, top - 26, ax, top - 30); c.quadraticCurveTo(ax + aw + 14, top - 26, ax + aw + 16, top + aw * 0.5); c.lineTo(ax + aw + 16, ay - 18); c.closePath(); c.fill();
    const door = () => { c.beginPath(); c.moveTo(ax - aw, ay - 18); c.lineTo(ax - aw, top + aw * 0.6); c.quadraticCurveTo(ax - aw, top - 6, ax, top - 10); c.quadraticCurveTo(ax + aw, top - 6, ax + aw, top + aw * 0.6); c.lineTo(ax + aw, ay - 18); c.closePath(); };
    door(); c.fillStyle = lin(c, 0, top, 0, ay - 18, [[0, '#0a0818'], [1, '#141c3a']]); c.fill();
    c.save(); door(); c.clip();
    glow(c, ax, ay - 40, 70, '#6ab8ff', 0.45);
    crystals(c, r, ax - 14, ay - 18, 0.75, { lit: '#9ad8ff', dark: '#4a5ab8', edge: rgba('#ffffff', 0.85) });
    crystals(c, r, ax + 20, ay - 18, 0.5, { lit: '#b89aff', dark: '#5a3aa8', edge: rgba('#ffffff', 0.8) });
    // the cold old hearth inside
    c.fillStyle = '#1a1428'; c.fillRect(ax - 26, ay - 52, 52, 8);
    c.restore();
    // voussoir blocks
    for (let k = 0; k <= 10; k++) {
      const a = Math.PI + (k / 10) * Math.PI, x0 = ax + Math.cos(a) * (aw + 2), y0 = top + aw * 0.55 + Math.sin(a) * (aw * 0.55 + 14);
      const x1 = ax + Math.cos(a) * (aw + 15), y1 = top + aw * 0.55 + Math.sin(a) * (aw * 0.55 + 28);
      c.strokeStyle = rgba('#0c0814', 0.8); c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    }
    for (let y = ay - 30; y > top + aw * 0.5; y -= 14) for (const s of [-1, 1]) { c.strokeStyle = rgba('#0c0814', 0.7); c.beginPath(); c.moveTo(ax + s * aw, y); c.lineTo(ax + s * (aw + 16), y); c.stroke(); }
    c.strokeStyle = rgba('#ffa070', 0.55); c.lineWidth = 1.3;
    c.beginPath(); c.moveTo(ax + aw + 16, ay - 18); c.lineTo(ax + aw + 16, top + aw * 0.5); c.quadraticCurveTo(ax + aw + 14, top - 26, ax, top - 30); c.stroke();
    // keystone glyph
    c.fillStyle = '#ffb060'; ell(c, ax, top - 20, 4, 4); c.fill(); glow(c, ax, top - 20, 16, '#ff8a3a', 0.6);
    // hanging chains
    for (const s of [-1, 1]) {
      c.strokeStyle = rgba('#5a4a5a', 0.9); c.lineWidth = 1.4;
      for (let k = 0; k < 9; k++) { ell(c, ax + s * (aw + 26), top + 4 + k * 6, 1.8, 3); c.stroke(); }
    }
    // broken colonnade along the ledge to the east of the arch
    for (let k = 0; k < 6; k++) {
      const px = 206 + k * 30 + r.s() * 4, ph = [58, 34, 64, 22, 46, 16][k], pw = 14;
      shadow(c, px + 8, 300, 14, 3, 0.5);
      c.fillStyle = lin(c, px - pw / 2, 0, px + pw / 2, 0, [[0, '#3e2c40'], [0.6, '#2a1e30'], [1, '#160e1a']]);
      c.fillRect(px - pw / 2, 300 - ph, pw, ph);
      c.fillStyle = '#4a3448'; c.fillRect(px - pw / 2 - 2, 300 - ph - 4, pw + 4, 4);
      c.fillStyle = rgba('#ffa070', 0.5); c.fillRect(px + pw / 2 - 1.5, 300 - ph, 1.5, ph);
      if (ph < 30) { c.fillStyle = '#2a1e30'; poly(c, [[px - pw / 2, 300 - ph - 4], [px - 2, 300 - ph - 10], [px + pw / 2 + 2, 300 - ph - 4]]); c.fill(); }
      for (let y = 300 - ph + 10; y < 300; y += 12) { c.strokeStyle = rgba('#0c0814', 0.6); c.lineWidth = 1; c.beginPath(); c.moveTo(px - pw / 2, y); c.lineTo(px + pw / 2, y); c.stroke(); }
    }
    for (let k = 0; k < 5; k++) boulder(c, r, r.r(190, 370), r.r(298, 306), r.r(6, 14), r.r(4, 8), { base: '#33243a', dark: '#140c1a', light: '#5a3a4a', rim: '#ffa070', rimA: 0.5, lx: 1 });
  }

  function craterMoat(c, r) {
    const [hx] = A3.heart;
    const moat = spline([[300, 302, 10], [380, 298, 18], [480, 293, 24], [600, 288, 30], [hx, 286, 34], [840, 289, 30], [920, 294, 26], [1000, 298, 24]], 10);
    A3.moat = moat;
    c.save(); c.globalCompositeOperation = 'lighter';
    curve(c, ribbon(moat, 3, 0.55), true); c.fillStyle = rgba('#ff4a1a', 0.14); c.fill();
    c.restore();
    curve(c, ribbon(moat, 1.25, 0.55), true); c.fillStyle = '#2a1018'; c.fill();
    curve(c, ribbon(moat, 1, 0.55), true);
    c.fillStyle = lin(c, 300, 0, W, 0, [[0, '#c03a18'], [0.4, '#ff7a20'], [(hx - 300) / 660, '#ffd060'], [1, '#ff6a1a']]); c.fill();
    c.save(); curve(c, ribbon(moat, 1, 0.55), true); c.clip();
    for (let k = 0; k < moat.length; k++) {
      const p = moat[k];
      if (r() < 0.6) {
        const px = p[0] + r.s() * 5, py = p[1] + r.s() * p[2] * 0.12, s = r.r(3, 8);
        c.fillStyle = rgba('#3a1416', r.r(0.4, 0.8)); ell(c, px, py, s, s * 0.3); c.fill();
      }
    }
    // the heart's reflection
    c.fillStyle = rad(c, hx, 288, 0, 60, [[0, 'rgba(255,250,220,0.9)'], [1, 'rgba(255,220,140,0)']]); ell(c, hx, 288, 60, 8); c.fill();
    c.restore();
    glow(c, hx, 290, 200, '#ff6a1a', 0.35, 0.2);
  }

  function talon(c, r, tl) {
    const [bx, by, bw, tx, ty, bend] = tl, n = 24, L = [], R = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n, u = 1 - t;
      const cx = u * u * bx + 2 * u * t * (bx + bend * 0.2 + (tx - bx) * 0.15) + t * t * tx;
      const cy = u * u * by + 2 * u * t * ((by + ty) / 2 + 10) + t * t * ty;
      const w = (bw / 2) * Math.pow(u, 0.85) + 0.6;
      L.push([cx - w, cy]); R.push([cx + w, cy]);
    }
    const inner = tx > bx ? 1 : -1; // side facing the heart
    shadow(c, bx, by + 2, bw * 1.2, 5, 0.5);
    const outline = L.concat(R.slice().reverse());
    poly(c, outline);
    c.fillStyle = lin(c, bx - bw, 0, bx + bw, 0, inner > 0 ? [[0, '#2a2240'], [0.55, P3.claw], [1, '#4a2222']] : [[0, '#4a2222'], [0.45, P3.claw], [1, '#2a2240']]);
    c.fill();
    c.save(); poly(c, outline); c.clip();
    c.fillStyle = lin(c, 0, ty, 0, by, [[0, rgba('#ff9a50', 0.25)], [0.6, rgba('#ff9a50', 0)], [1, rgba('#ff6a2a', 0.3)]]); c.fillRect(Math.min(bx, tx) - bw * 2, ty - 5, Math.abs(tx - bx) + bw * 4, by - ty + 10);
    c.restore();
    // inner rim light (heart side) and cool sky specular on the outer side
    const rimSide = inner > 0 ? R : L, coolSide = inner > 0 ? L : R;
    strokePath(c, rimSide, rgba(P3.clawHi, 0.9), 1.6);
    c.save(); c.globalCompositeOperation = 'lighter'; strokePath(c, rimSide, rgba('#ff7a2a', 0.25), 5); c.restore();
    strokePath(c, coolSide.slice(4, n - 4).map((p) => [p[0] + inner * 2.5, p[1]]), rgba(P3.clawCool, 0.5), 1.2);
    // gloss streak
    strokePath(c, L.slice(3, n - 6).map((p, i) => [(p[0] + R[i + 3][0]) / 2 - inner * 2, p[1]]), rgba('#c8c0ff', 0.18), 1.4);
  }

  function flameHeart(c, r) {
    const [x, y] = A3.heart;
    glow(c, x, y, 160, '#ff7a2a', 0.5);
    glow(c, x, y, 80, '#ffd27a', 0.55);
    // outline: a faceted ember crystal, broad shoulders tapering to a point
    const S = 0.86, o = [[0, -62], [28, -50], [44, -22], [44, 8], [28, 36], [0, 62], [-28, 36], [-44, 8], [-44, -22], [-28, -50]].map((p) => [x + p[0] * S, y + p[1] * S]);
    const core = [x - 4, y - 6];
    const facetCols = ['#ffe8a0', '#ff9a40', '#ffd070', '#e05a24', '#ffb04a', '#c03a1e', '#ffc060', '#ff8030', '#ffe0a0', '#d04a20'];
    for (let k = 0; k < o.length; k++) {
      const a = o[k], b = o[(k + 1) % o.length];
      poly(c, [core, a, b]);
      c.fillStyle = lin(c, core[0], core[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, [[0, '#fffbe8'], [0.35, facetCols[k]], [1, mix(facetCols[k], '#6a1020', 0.55)]]);
      c.fill();
    }
    // inner girdle facets
    const g = o.map((p) => [x + (p[0] - x) * 0.55 - 2, y + (p[1] - y) * 0.55 - 3]);
    c.strokeStyle = rgba('#fff6d0', 0.55); c.lineWidth = 1;
    poly(c, g); c.stroke();
    for (let k = 0; k < o.length; k++) { c.beginPath(); c.moveTo(g[k][0], g[k][1]); c.lineTo(o[k][0], o[k][1]); c.stroke(); }
    c.strokeStyle = rgba('#7a1a20', 0.6); c.lineWidth = 1.4; poly(c, o); c.stroke();
    // molten seams inside
    for (let k = 0; k < 5; k++) {
      const pts = [[core[0], core[1]]]; let px = core[0], py = core[1], a = r.r(0, TAU);
      for (let i = 0; i < 4; i++) { a += r.s() * 0.6; px += Math.cos(a) * 9; py += Math.sin(a) * 9; pts.push([px, py]); }
      strokePath(c, pts, rgba('#fffbe8', 0.7), 1.2);
    }
    glow(c, core[0], core[1], 30, '#ffffff', 0.6);
    // hovering shards around it
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU + 0.4, sx = x + Math.cos(a) * 62, sy = y + Math.sin(a) * 20 - 8;
      shard(c, sx, sy + 6, r.r(8, 14), r.r(4, 6), r.s() * 0.8, { lit: '#ffb060', dark: '#8a2a20', edge: rgba('#fff0c0', 0.8) });
    }
    A3.heartPoly = o;
  }

  function crustFloor(c, r, rnd) {
    const y0 = 306, gm = gmap(y0, H, 0.55, 0.5);
    // seams: dark crust, hot where the heart's warmth reaches
    c.fillStyle = lin(c, 0, y0, 0, H, [[0, '#2a1018'], [1, '#120c18']]); c.fillRect(0, y0 - 4, W, H - y0 + 4);
    c.save(); c.globalCompositeOperation = 'lighter';
    glow(c, A3.dais[0], A3.dais[1] - 20, 330, '#ff5a1a', 0.35, 0.45);
    glow(c, 640, 310, 360, '#ff5a1a', 0.3, 0.18);
    c.restore();
    // jittered plate mesh in pseudo-perspective
    const step = 40, xs = [], zs = [];
    for (let X = -1000; X <= 1000; X += step) xs.push(X);
    for (let Z = -10; Z <= gm.Zmax + 80; Z += step * 0.82) zs.push(Z);
    const V = zs.map((Z) => xs.map((X) => [X + r.s() * step * 0.38, Z + r.s() * step * 0.32]));
    const nz = fbm(rnd, 3351, 3);
    for (let j = 0; j < zs.length - 1; j++) {
      for (let i = 0; i < xs.length - 1; i++) {
        const q = [V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]];
        const P = q.map((v) => gm.p(v[0], v[1]));
        const cx = (P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4, cy = (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4;
        if (cx < -60 || cx > W + 60 || cy < y0 - 10) continue;
        const inset = 0.86 + r() * 0.06;
        const pts = P.map((p) => [cx + (p[0] - cx) * inset, cy + (p[1] - cy) * inset]);
        const depth = clamp01((cy - y0) / (H - y0)), dx = (cx - A3.dais[0]) / 520, warmth = clamp01(1 - Math.hypot(dx, (cy - 420) / 260));
        let col = mix('#4c3c56', '#6e4a54', warmth);
        col = mix(col, '#3a3050', depth * 0.45);
        const tone = nz(cx * 0.01 + cy * 0.02) * 0.4 + r.s() * 0.18;
        col = tone > 0 ? mix(col, '#7a6070', tone * 0.4) : mix(col, '#1a1220', -tone * 0.5);
        poly(c, pts); c.fillStyle = col; c.fill();
        // slight dome: lighter top edge, darker lower edge
        c.strokeStyle = rgba(mix('#b08090', '#ffa070', warmth), 0.2 + 0.15 * warmth); c.lineWidth = 1;
        c.beginPath(); c.moveTo(pts[3][0], pts[3][1]); c.lineTo(pts[0][0], pts[0][1]); c.lineTo(pts[1][0], pts[1][1]); c.stroke();
        c.strokeStyle = rgba('#0a0610', 0.4);
        c.beginPath(); c.moveTo(pts[1][0], pts[1][1]); c.lineTo(pts[2][0], pts[2][1]); c.lineTo(pts[3][0], pts[3][1]); c.stroke();
        if (r() < 0.3) { c.fillStyle = rgba(r() < 0.5 ? '#0e0a14' : '#9a7a8a', 0.12); ell(c, cx + r.s() * 6, cy + r.s() * 2, r.r(3, 10) * gm.sc(V[j][i][1]), r.r(1, 3)); c.fill(); }
      }
    }
    // soft ash to calm the walking ground
    softLayer(c, 4, (s) => {
      for (let i = 0; i < 40; i++) {
        const y = r.r(330, 590), p = persp(y, y0, H, 0.5), x = r.r(40, 560);
        s.fillStyle = rgba(r() < 0.7 ? '#6a5a74' : '#2a2236', r.r(0.12, 0.26));
        ell(s, x, y, r.r(60, 140) * p, r.r(10, 20) * p); s.fill();
      }
    });
    // the floor's back edge against the moat
    const lip = []; for (let x = 280; x <= W + 10; x += 8) lip.push([x, 308 + Math.sin(x * 0.04) * 1.5]);
    strokePath(c, lip, rgba('#ffb060', 0.75), 1.5);
  }

  function runeDais(c, r) {
    const [x, y] = A3.dais, rx = 172, ry = 50;
    shadow(c, x, y + 10, rx * 1.15, ry * 1.1, 0.5);
    c.fillStyle = '#120c18'; ell(c, x, y + 7, rx, ry); c.fill();
    c.fillStyle = lin(c, 0, y - ry, 0, y + ry + 8, [[0, '#3a2a40'], [1, '#1a1222']]); c.fillRect(x - rx, y, rx * 2, 8);
    c.fillStyle = rad(c, x, y - ry * 0.6, 10, rx * 1.1, [[0, '#5a3e4c'], [0.5, '#34263c'], [1, '#1e1628']], x, y);
    ell(c, x, y, rx, ry); c.fill();
    // polished sheen reflecting the heart (toward the back edge)
    c.save(); ell(c, x, y, rx, ry); c.clip();
    c.fillStyle = rad(c, x, y - ry * 0.85, 0, rx * 0.7, [[0, 'rgba(255,190,120,0.45)'], [1, 'rgba(255,190,120,0)']]); c.fillRect(x - rx, y - ry, rx * 2, ry * 2);
    // segmented flagstones
    c.strokeStyle = rgba('#0e0a14', 0.5); c.lineWidth = 1;
    for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * rx * 0.36, y + Math.sin(a) * ry * 0.36); c.lineTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry); c.stroke(); }
    c.restore();
    // two inlaid rings
    for (const [k, a, w] of [[0.84, 0.7, 2], [0.58, 0.45, 1.3], [0.36, 0.3, 1]]) {
      c.save(); c.globalCompositeOperation = 'lighter';
      c.strokeStyle = rgba('#ff8a3a', a * 0.4); c.lineWidth = w * 4; ell(c, x, y, rx * k, ry * k); c.stroke();
      c.restore();
      c.strokeStyle = rgba('#ffd070', a); c.lineWidth = w; ell(c, x, y, rx * k, ry * k); c.stroke();
    }
    // rune glyphs between the rings (original marks: bars, dots and hooks)
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * TAU, gx = x + Math.cos(a) * rx * 0.71, gy = y + Math.sin(a) * ry * 0.71, s = 0.7 + 0.3 * Math.sin(a);
      c.strokeStyle = rgba('#ffcf6a', 0.8); c.lineWidth = 1.2;
      c.beginPath();
      switch (k % 4) {
        case 0: c.moveTo(gx - 3 * s, gy); c.lineTo(gx + 3 * s, gy); c.moveTo(gx, gy - 2 * s); c.lineTo(gx, gy + 2 * s); break;
        case 1: c.moveTo(gx - 3 * s, gy + 1.5 * s); c.lineTo(gx, gy - 1.5 * s); c.lineTo(gx + 3 * s, gy + 1.5 * s); break;
        case 2: c.ellipse(gx, gy, 2.4 * s, 1.4 * s, 0, 0, TAU); break;
        default: c.moveTo(gx - 2.5 * s, gy - 1.5 * s); c.lineTo(gx - 2.5 * s, gy + 1.5 * s); c.lineTo(gx + 2.5 * s, gy + 1.5 * s);
      }
      c.stroke();
      A3.runes.push([gx, gy]);
    }
    c.strokeStyle = rgba('#ffb070', 0.5); c.lineWidth = 1.2;
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    // ember bowls on low stone stubs around the rim
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU + TAU / 16, bx = x + Math.cos(a) * (rx + 4), by = y + Math.sin(a) * (ry + 2);
      shadow(c, bx + 3, by + 2, 8, 2.5, 0.5);
      c.fillStyle = '#2a1e2e'; c.fillRect(bx - 3.5, by - 8, 7, 8);
      c.fillStyle = '#4a3444'; ell(c, bx, by - 8, 6, 2.4); c.fill();
      c.fillStyle = '#ffb04a'; ell(c, bx, by - 8.6, 4, 1.4); c.fill();
      glow(c, bx, by - 9, 16, '#ff8a3a', 0.6);
      A3.cairns.push([bx, by - 9, 1]);
    }
  }

  function slabPath(c, r) {
    const pts = spline([[24, 466, 0], [92, 462, 0], [180, 458, 0], [268, 452, 0], [360, 448, 0], [452, 444, 0], [548, 442, 0]], 3);
    for (let k = 0; k < pts.length; k++) {
      const [x, y] = pts[k], w = r.r(26, 34), h = w * 0.34;
      const q = [];
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + r.s() * 0.2; q.push([x + Math.cos(a) * w * (0.85 + r() * 0.2) + r.s() * 2, y + Math.sin(a) * h * (0.85 + r() * 0.2)]); }
      shadow(c, x + 2, y + 3, w * 1.05, h * 0.9, 0.45);
      c.fillStyle = '#1a1220'; curve(c, q.map((p) => [p[0], p[1] + 2.5]), true); c.fill();
      curve(c, q, true); c.fillStyle = lin(c, 0, y - h, 0, y + h, [[0, '#7a6070'], [1, '#4a3846']]); c.fill();
      c.strokeStyle = rgba('#d8a890', 0.3); c.lineWidth = 1; curve(c, q, true); c.stroke();
      if (r() < 0.4) { c.strokeStyle = rgba('#1a1220', 0.5); c.beginPath(); c.moveTo(x - w * 0.4, y - h * 0.2); c.lineTo(x + w * 0.1, y + h * 0.3); c.stroke(); }
    }
    // ember cairns marking the way
    for (const [x, y] of [[150, 422], [236, 494], [404, 410], [380, 488], [600, 404], [580, 494]]) {
      shadow(c, x + 3, y + 1, 10, 2.6, 0.5);
      for (let k = 0; k < 3; k++) { c.fillStyle = mix('#4a3444', '#2a1e2e', k * 0.3); ell(c, x + (k % 2) * 1.2, y - 2 - k * 4, 7 - k * 1.6, 2.6); c.fill(); }
      c.fillStyle = '#ffb04a'; ell(c, x, y - 14, 2.2, 1.6); c.fill();
      glow(c, x, y - 14, 18, '#ff8a3a', 0.55);
      A3.cairns.push([x, y - 14, 0]);
    }
  }

  function keeperCorner(c, r) {
    // where 烬叔 keeps watch: a stone bench, his small anvil and hammer, a kettle on a brazier
    const bx = 392, by = 334;
    shadow(c, bx + 4, by + 2, 26, 4, 0.5);
    c.fillStyle = '#3a2a3c'; c.fillRect(bx - 22, by - 9, 44, 6);
    c.fillStyle = '#2a1e2e'; c.fillRect(bx - 18, by - 3, 6, 4); c.fillRect(bx + 12, by - 3, 6, 4);
    c.fillStyle = rgba('#d8a890', 0.3); c.fillRect(bx - 22, by - 9, 44, 1);
    const ax = 446, ay = 338;
    shadow(c, ax + 4, ay + 1, 14, 3, 0.5);
    c.fillStyle = '#2a2234'; c.fillRect(ax - 4, ay - 10, 8, 10);
    c.fillStyle = '#4a4258'; poly(c, [[ax - 12, ay - 14], [ax + 9, ay - 14], [ax + 12, ay - 11], [ax - 6, ay - 10], [ax - 14, ay - 12]]); c.fill();
    c.fillStyle = rgba('#ffc090', 0.6); c.fillRect(ax - 12, ay - 14.5, 21, 1);
    c.strokeStyle = '#6a4a3a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(ax + 2, ay - 15); c.lineTo(ax + 12, ay - 24); c.stroke();
    c.fillStyle = '#5a5268'; c.fillRect(ax + 9, ay - 28, 6, 5);
    const kx = 352, ky = 340;
    glow(c, kx, ky - 6, 30, '#ff8a3a', 0.45);
    c.fillStyle = '#2a1e2e'; poly(c, [[kx - 7, ky], [kx - 5, ky - 7], [kx + 5, ky - 7], [kx + 7, ky]]); c.fill();
    c.fillStyle = '#ffb04a'; ell(c, kx, ky - 7, 5, 1.5); c.fill();
    c.fillStyle = '#4a5468'; ell(c, kx, ky - 12, 5, 4); c.fill();
    c.fillStyle = rgba('#ffc890', 0.6); ell(c, kx - 1, ky - 9.5, 3.6, 1.4); c.fill();
    A3.cairns.push([kx, ky - 8, 0]);
  }

  function craterForeground(c, r) {
    const cool = { lit: '#8fd8ff', dark: '#3a4aa8', edge: rgba('#ffffff', 0.85), glow: '#6ab8ff', glowA: 0.3 };
    const vio = { lit: '#b89aff', dark: '#4a2a98', edge: rgba('#ffffff', 0.8), glow: '#8a6aff', glowA: 0.25 };
    const rk = { base: '#221a2e', dark: '#0c0814', light: '#3e2e48', rim: '#ff9a60', rimA: 0.6, lx: 1, rimW: 1.8, occl: '#06040a' };
    boulder(c, r, 30, 614, 96, 70, rk);
    crystals(c, r, 44, 566, 1.5, cool);
    crystals(c, r, 98, 596, 0.9, vio);
    boulder(c, r, 936, 616, 84, 60, Object.assign({}, rk, { lx: -1 }));
    crystals(c, r, 920, 576, 1.3, vio);
    crystals(c, r, 868, 602, 0.8, cool);
    // half-buried relic: the head of an enormous old forge hammer, its haft leaning out of the ash
    c.save(); c.translate(800, 590); c.rotate(-0.16);
    c.fillStyle = lin(c, 0, -60, 0, 0, [[0, '#5a3e30'], [1, '#2a1a18']]);
    poly(c, [[-6, -6], [-14, -78], [-6, -80], [4, -6]]); c.fill();
    c.strokeStyle = rgba('#ffb080', 0.5); c.lineWidth = 1; c.beginPath(); c.moveTo(-14, -78); c.lineTo(-6, -6); c.stroke();
    c.fillStyle = '#2e2838'; for (let k = 0; k < 3; k++) c.fillRect(-13 + k * 0.6, -66 + k * 16, 13, 4);
    poly(c, [[-44, -4], [-40, -30], [36, -30], [44, -4]]); c.fillStyle = lin(c, -44, 0, 44, 0, [[0, '#4e4660'], [0.55, '#3a3448'], [1, '#1c1828']]); c.fill();
    poly(c, [[-40, -30], [-34, -36], [30, -36], [36, -30]]); c.fillStyle = '#6a6280'; c.fill();
    c.strokeStyle = rgba('#ffb070', 0.6); c.lineWidth = 1.2; c.beginPath(); c.moveTo(-40, -30); c.lineTo(-34, -36); c.lineTo(30, -36); c.stroke();
    c.strokeStyle = rgba('#ffcf6a', 0.85); c.lineWidth = 1.4; c.beginPath(); c.moveTo(-8, -22); c.lineTo(0, -14); c.lineTo(8, -22); c.moveTo(0, -14); c.lineTo(0, -6); c.stroke();
    c.restore();
    glow(c, 800, 576, 22, '#ff8a3a', 0.45);
  }

  function liveCrater(ctx, t, rnd) {
    if (!liveCrater.st) {
      const r = mkR(rnd, 30397);
      liveCrater.st = {
        embers: makeEmbers(r, 28, [300, 280, W, 320, 240]),
        floor: makeEmbers(r, 12, [40, 360, 900, 600, 160]),
        frags: Array.from({ length: 6 }, (_, i) => ({ a: (i / 6) * TAU, rr: r.r(58, 80), sp: r.r(0.25, 0.45), s: r.r(2, 3.5), dy: r.s() * 6 })),
      };
    }
    const st = liveCrater.st, [hx, hy] = A3.heart;
    const beatAt = (tt) => { const ph = ((tt % 1.5) + 1.5) % 1.5 / 1.5; return Math.exp(-Math.pow((ph - 0.06) / 0.05, 2)) + 0.6 * Math.exp(-Math.pow((ph - 0.24) / 0.06, 2)); };
    const beat = beatAt(t);
    ctx.globalCompositeOperation = 'lighter';
    // heart: heartbeat glow + core flare
    spr(ctx, dotSprite('#ff7a2a'), hx, hy, 150 + 20 * beat, 0.22 + 0.3 * beat, 0.9);
    spr(ctx, dotSprite('#ffe0a0'), hx - 4, hy - 6, 46 + 8 * beat, 0.25 + 0.45 * beat);
    if (A3.heartPoly) { ctx.globalAlpha = 0.12 + 0.25 * beat; poly(ctx, A3.heartPoly); ctx.fillStyle = '#ffcc80'; ctx.fill(); }
    // light pillar shimmer
    const pil = dotSprite('#ffc080');
    for (let k = 0; k < 3; k++) {
      const u = (t * 0.12 + k / 3) % 1;
      spr(ctx, pil, hx + Math.sin(t * 0.7 + k) * 6, hy - 60 - u * 160, 34 + u * 20, 0.16 * Math.sin(u * Math.PI) * (0.7 + 0.5 * beat), 2.2);
    }
    // smoke rings climbing the pillar
    ctx.globalCompositeOperation = 'source-over';
    for (let k = 0; k < 3; k++) {
      const u = (t * 0.06 + k / 3) % 1;
      ctx.globalAlpha = 0.28 * Math.sin(u * Math.PI);
      ctx.strokeStyle = '#ffb880'; ctx.lineWidth = 2.2 - u;
      ell(ctx, hx + Math.sin(t * 0.5 + k * 2) * 6, hy - 70 - u * 150, 26 + u * 40, 5 + u * 6); ctx.stroke();
    }
    // orbiting fragments (dim when behind the heart)
    for (const f of st.frags) {
      const a = f.a + t * f.sp, x = hx + Math.cos(a) * f.rr, y = hy - 4 + f.dy + Math.sin(a) * 16, front = Math.sin(a) > 0;
      if (!front && Math.abs(x - hx) < 44) continue;
      ctx.globalAlpha = front ? 1 : 0.6;
      ctx.fillStyle = front ? '#ffb060' : '#a04a30';
      poly(ctx, [[x, y - f.s * 1.6], [x + f.s, y], [x, y + f.s * 1.2], [x - f.s, y]]); ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
    // veins: the pulse travels outward from the heart after each beat
    const vs = dotSprite('#ff7a2a');
    A3.veins.forEach((pts, i) => {
      for (let k = 2; k < pts.length; k += 4) {
        const d = Math.hypot(pts[k][0] - hx, pts[k][1] - hy), b = beatAt(t - d / 260 - i * 0.01);
        if (b > 0.05) spr(ctx, vs, pts[k][0], pts[k][1], 12, 0.5 * b, 0.7);
      }
    });
    // falls and the moat
    const fs = dotSprite('#fff0b0');
    A3.falls.forEach((pts, i) => {
      for (let k = 0; k < 3; k++) { const u = (t * 0.7 + k / 3 + i * 0.3) % 1, p = pts[Math.floor(u * (pts.length - 1))]; spr(ctx, fs, p[0], p[1], 4, 0.8 * Math.sin(u * Math.PI), 1.8); }
    });
    if (A3.moat) flowFlecks(ctx, t, A3.moat, 22, 0.03, '#fff0b0', 6, 0.8);
    spr(ctx, dotSprite('#ff6a1a'), hx, 290, 180, 0.08 + 0.12 * beat, 0.18);
    // dais: ring breathes, runes light in a slow procession
    const [dx, dy] = A3.dais;
    ctx.globalAlpha = 0.18 + 0.2 * beat; ctx.strokeStyle = '#ff9a40'; ctx.lineWidth = 5;
    ell(ctx, dx, dy, 172 * 0.84, 50 * 0.84); ctx.stroke();
    const rs = dotSprite('#ffd070');
    A3.runes.forEach((p, i) => { const k = ((t * 0.5 - i / A3.runes.length) % 1 + 1) % 1; spr(ctx, rs, p[0], p[1], 8, 0.15 + 0.7 * Math.pow(1 - k, 6)); });
    A3.cairns.forEach((p, i) => spr(ctx, dotSprite('#ff9040'), p[0], p[1], p[2] ? 14 : 11, 0.3 + 0.18 * Math.sin(t * 5 + i * 1.9) * Math.sin(t * 2.3 + i)));
    (A3.stairLamps || []).forEach((p, i) => spr(ctx, dotSprite('#ff9040'), p[0], p[1], 9, 0.3 + 0.2 * Math.sin(t * 4 + i * 2.2)));
    // embers
    drawEmbers(ctx, t, st.embers, '#ff7a2a', '#ffe0a0', 0.9);
    drawEmbers(ctx, t, st.floor, '#ff6a2a', '#ffc070', 0.5);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  // ====================================================================== register
  G.BACKDROP_ART['volcano_0'] = { paint: paintCamp, live: liveCamp };
  G.BACKDROP_ART['volcano_1'] = { paint: paintValley, live: liveValley };
  G.BACKDROP_ART['volcano_2'] = { paint: paintCrater, live: liveCrater };
})();
