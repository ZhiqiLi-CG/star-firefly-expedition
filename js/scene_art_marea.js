// 澜海星 marea — bespoke hand-painted backdrops for the three ocean areas.
//   ocean_0  贝壳栈桥  morning landing shore: a shell-and-hull pier leading to the giant spiral-shell lighthouse 「螺灯塔」
//   ocean_1  珊瑚浅滩  sunset reef flat: a colossal lace sea-fan 「霞扇」 backlit by the setting sun, a stilt field lab
//   ocean_2  深蓝海沟  night sanctuary: the singing stone pipes 「歌者之环」 around the glowing trench, the old lighthouse
// paint(ctx, rnd) draws the static picture once; live(ctx, t, rnd) adds cheap per-frame life.
(function () {
  const G = window.G;
  if (!G || !G.BACKDROP_ART) return;
  const W = 960, H = 600, TAU = Math.PI * 2;
  let RND = null;

  // ------------------------------------------------------------------ kit
  function mkR(seed) {
    const r = RND(seed);
    const f = () => r();
    f.r = (a, b) => a + (b - a) * r();
    f.i = (a, b) => Math.floor(a + (b - a + 1) * r());
    f.pick = (arr) => arr[Math.floor(r() * arr.length) % arr.length];
    f.g = () => (r() + r() + r() - 1.5) / 1.5;
    return f;
  }
  const RGB = {};
  function rgb(c) {
    let v = RGB[c];
    if (v) return v;
    let h = c.charAt(0) === '#' ? c.slice(1) : c;
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    RGB[c] = v;
    return v;
  }
  function rgba(c, a) {
    const p = rgb(c);
    return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + (a < 0 ? 0 : a > 1 ? 1 : a).toFixed(3) + ')';
  }
  function mix(a, b, k) {
    const A = rgb(a), B = rgb(b);
    let s = '#';
    for (let i = 0; i < 3; i++) s += Math.round(A[i] + (B[i] - A[i]) * k).toString(16).padStart(2, '0');
    return s;
  }
  function lin(ctx, x0, y0, x1, y1, st) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const s of st) g.addColorStop(s[0], s[1]);
    return g;
  }
  function radg(ctx, x, y, r, st, x0, y0, r0) {
    const g = ctx.createRadialGradient(x0 == null ? x : x0, y0 == null ? y : y0, r0 || 0, x, y, Math.max(0.1, r));
    for (const s of st) g.addColorStop(s[0], s[1]);
    return g;
  }
  function ell(ctx, x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
  function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, TAU); }
  function poly(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); }
  function smooth(ctx, pts, closed) {
    const n = pts.length;
    ctx.beginPath();
    if (closed) {
      ctx.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
      for (let i = 0; i < n; i++) {
        const p = pts[i], q = pts[(i + 1) % n];
        ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
      }
      ctx.closePath();
    } else {
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < n - 1; i++) {
        const p = pts[i], q = pts[i + 1];
        ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
      }
      ctx.lineTo(pts[n - 1][0], pts[n - 1][1]);
    }
  }
  function blobPts(R, x, y, rx, ry, n, jit, flatBottom) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, j = 1 + R.r(-jit, jit);
      let py = y + Math.sin(a) * ry * j;
      if (flatBottom && py > y) py = y + (py - y) * 0.35;
      pts.push([x + Math.cos(a) * rx * j, py]);
    }
    return pts;
  }
  function glow(ctx, x, y, r, col, a, op) {
    ctx.save();
    ctx.globalCompositeOperation = op || 'lighter';
    ctx.fillStyle = radg(ctx, x, y, r, [[0, rgba(col, a)], [0.3, rgba(col, a * 0.5)], [1, rgba(col, 0)]]);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }
  function eglow(ctx, x, y, rx, ry, col, a, op) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(1, ry / rx);
    glow(ctx, 0, 0, rx, col, a, op);
    ctx.restore();
  }
  function shadow(ctx, x, y, rx, ry, a, col) {
    col = col || '#1c2438';
    ctx.save();
    ctx.translate(x, y); ctx.scale(1, ry / rx);
    ctx.fillStyle = radg(ctx, 0, 0, rx, [[0, rgba(col, a)], [0.55, rgba(col, a * 0.65)], [1, rgba(col, 0)]]);
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  }
  function off(fn) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d');
    x.lineJoin = 'round'; x.lineCap = 'round';
    fn(x);
    return c;
  }
  function sparkle(ctx, x, y, r, col, a) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rgba(col, a); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
    ctx.fillStyle = rgba(col, a); circ(ctx, x, y, Math.max(0.6, r * 0.22)); ctx.fill();
    ctx.restore();
  }
  // a sky gradient filled over [0, y1]
  function sky(ctx, stops, y1) { ctx.fillStyle = lin(ctx, 0, 0, 0, y1, stops); ctx.fillRect(0, 0, W, y1 + 1); }
  // painterly cumulus with flat base at y, lit from direction L ([dx,dy], toward the light)
  function cloud(ctx, R, x, y, w, h, pal, L) {
    const puffs = [];
    const n = Math.max(4, Math.round(w / (h * 0.5)));
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1), dome = Math.pow(Math.sin(Math.PI * (0.06 + 0.88 * k)), 0.9);
      const r = h * (0.22 + 0.36 * dome) * R.r(0.8, 1.2);
      puffs.push([x - w / 2 + w * k + R.r(-0.08, 0.08) * h, y - r * 0.5 - dome * h * 0.3, r]);
    }
    const m = Math.round(n * 0.7);
    for (let i = 0; i < m; i++) {
      const k = R.r(0.15, 0.85), dome = Math.sin(Math.PI * k);
      const r = h * (0.18 + 0.32 * dome) * R.r(0.8, 1.2);
      puffs.push([x - w / 2 + w * k, y - h * 0.4 - dome * h * 0.42, r]);
    }
    const c = off((o) => {
      const pass = (col, f, sc) => {
        o.fillStyle = col;
        o.beginPath();
        for (const p of puffs) {
          const px = p[0] + L[0] * p[2] * f, py = p[1] + L[1] * p[2] * f;
          o.moveTo(px + p[2] * sc, py); o.arc(px, py, p[2] * sc, 0, TAU);
        }
        o.fill();
      };
      pass(pal.shade, 0, 1);
      pass(pal.mid, 0.12, 0.88);
      pass(pal.lit, 0.3, 0.62);
      if (pal.rim) pass(pal.rim, 0.45, 0.32);
      o.globalCompositeOperation = 'destination-out';
      o.fillStyle = '#000'; o.fillRect(0, y, W, H);
      o.globalCompositeOperation = 'source-atop';
      o.fillStyle = lin(o, 0, y - h * 0.55, 0, y, [[0, rgba(pal.shade, 0)], [1, rgba(pal.base || pal.shade, 0.75)]]);
      o.fillRect(0, y - h, W, h);
    });
    ctx.save(); ctx.globalAlpha = pal.alpha == null ? 1 : pal.alpha; ctx.drawImage(c, 0, 0); ctx.restore();
  }
  // long thin streak clouds (stratus / cirrus)
  function streak(ctx, R, x, y, w, h, col, a, litCol) {
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const xx = x + R.r(-w * 0.2, w * 0.2), yy = y + R.r(-h, h), ww = w * R.r(0.4, 0.9), hh = h * R.r(0.3, 0.7);
      ctx.fillStyle = rgba(col, a * R.r(0.5, 1));
      ell(ctx, xx, yy, ww / 2, hh); ctx.fill();
      if (litCol) { ctx.fillStyle = rgba(litCol, a * 0.8); ell(ctx, xx + ww * 0.05, yy + hh * 0.5, ww * 0.42, hh * 0.35); ctx.fill(); }
    }
    ctx.restore();
  }
  // short horizontal water strokes between y0..y1 (denser near y0), skipping points where skip(x,y)
  function waterStrokes(ctx, R, n, y0, y1, cols, skip, wMax) {
    ctx.save();
    for (let i = 0; i < n; i++) {
      const k = Math.pow(R(), 1.5), y = y0 + (y1 - y0) * k, x = R.r(-20, W + 20);
      if (skip && skip(x, y)) continue;
      const len = (3 + (wMax || 34) * k) * R.r(0.5, 1.2), col = cols[i % cols.length];
      ctx.strokeStyle = rgba(col[0], col[1] * R.r(0.6, 1.1));
      ctx.lineWidth = 0.6 + 1.6 * k;
      ctx.beginPath(); ctx.moveTo(x - len, y); ctx.quadraticCurveTo(x, y - 1 - 2 * k, x + len, y); ctx.stroke();
    }
    ctx.restore();
  }
  function speckle(ctx, R, n, x0, y0, x1, y1, cols, rMax, test) {
    for (let i = 0; i < n; i++) {
      const x = R.r(x0, x1), y = R.r(y0, y1);
      if (test && !test(x, y)) continue;
      const c = cols[i % cols.length];
      ctx.fillStyle = rgba(c[0], c[1] * R.r(0.4, 1));
      const r = R.r(0.4, rMax);
      ctx.fillRect(x, y, r * 1.6, r);
    }
  }
  function vignette(ctx, col, a, cx, cy) {
    ctx.fillStyle = radg(ctx, cx || W / 2, cy || H * 0.55, 640, [[0, rgba(col, 0)], [0.6, rgba(col, 0)], [1, rgba(col, a)]], cx || W / 2, cy || H * 0.55, 200);
    ctx.fillRect(0, 0, W, H);
  }

  // -------------------------------------------------------------- beach props
  function scallop(ctx, x, y, s, col, rot, lightDx) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
    shadow(ctx, -2 * (lightDx || 1), 2, 9, 3, 0.25);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(0, 2);
    ctx.lineTo(-7, -3); ctx.quadraticCurveTo(-6, -9, 0, -9.5); ctx.quadraticCurveTo(6, -9, 7, -3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = mix(col, '#ffffff', 0.45); ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(2, -9); ctx.quadraticCurveTo(6, -8, 7, -3); ctx.closePath(); ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = mix(col, '#6a3a2a', 0.45); ctx.lineWidth = 0.7;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(0, 1.5); ctx.lineTo(i * 2.1, -8.6 + Math.abs(i) * 0.6); ctx.stroke(); }
    ctx.fillStyle = mix(col, '#6a3a2a', 0.2); ctx.fillRect(-2.5, 0.5, 5, 2);
    ctx.restore();
  }
  function spiralShell(ctx, x, y, s, col, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
    shadow(ctx, -1, 2, 8, 2.5, 0.25);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(-6, 1); ctx.quadraticCurveTo(-5, -5, 1, -5); ctx.lineTo(8, -1); ctx.quadraticCurveTo(2, 3, -6, 1); ctx.fill();
    ctx.strokeStyle = mix(col, '#5a3020', 0.5); ctx.lineWidth = 0.7;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-1 + i * 3, -4.6 + i * 1.2); ctx.quadraticCurveTo(0 + i * 3, -1, -2 + i * 3, 1.5); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ell(ctx, -2, -3, 2, 0.8, -0.3); ctx.fill();
    ctx.fillStyle = mix(col, '#ff9a8a', 0.5); ell(ctx, -4, 0, 2, 1.2); ctx.fill();
    ctx.restore();
  }
  function starfish(ctx, x, y, s, col, rot) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s * 0.55); ctx.rotate(rot || 0);
    ctx.fillStyle = 'rgba(30,30,50,0.18)';
    starPath(ctx, -1, 3, 8, 3, 5); ctx.fill();
    ctx.fillStyle = col; starPath(ctx, 0, 0, 8, 3.2, 5); ctx.fill();
    ctx.fillStyle = mix(col, '#ffffff', 0.4);
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5; circ(ctx, Math.cos(a) * 3.8, Math.sin(a) * 3.8, 0.8); ctx.fill(); }
    ctx.restore();
  }
  function starPath(ctx, x, y, r1, r2, n, rot) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (rot || 0) - Math.PI / 2 + (i * Math.PI) / n, r = i % 2 ? r2 : r1;
      i ? ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
  }
  function pebble(ctx, x, y, s, col) {
    shadow(ctx, x - 1, y + 1.5 * s, 5 * s, 2 * s, 0.22);
    ctx.fillStyle = col; ell(ctx, x, y, 4 * s, 2.6 * s); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ell(ctx, x + 1 * s, y - 1 * s, 2 * s, 1 * s); ctx.fill();
  }
  function sandDollar(ctx, x, y, s, col) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s * 0.5);
    ctx.fillStyle = 'rgba(40,30,30,0.16)'; circ(ctx, -1, 3, 7); ctx.fill();
    ctx.fillStyle = col; circ(ctx, 0, 0, 6.5); ctx.fill();
    ctx.strokeStyle = mix(col, '#8a6a50', 0.5); ctx.lineWidth = 0.8;
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 2.2, 0.8, a, 0, TAU); ctx.stroke(); }
    ctx.restore();
  }
  // jellyfish-shaped glass lamp (the planet's floating 水母灯)
  function jellyLamp(ctx, x, y, s, col, a) {
    a = a == null ? 1 : a;
    glow(ctx, x, y, 26 * s, col, 0.5 * a);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = rgba(col, 0.55 * a); ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const tx = -4.5 + i * 3;
      ctx.beginPath(); ctx.moveTo(tx, 2); ctx.quadraticCurveTo(tx + 2.5, 6, tx - 0.5, 9); ctx.quadraticCurveTo(tx - 2, 12, tx + 1, 14 + (i % 2) * 2); ctx.stroke();
    }
    ctx.fillStyle = radg(ctx, -1.5, -4, 9, [[0, rgba('#ffffff', 0.95 * a)], [0.45, rgba(col, 0.85 * a)], [1, rgba(mix(col, '#3a5a9a', 0.35), 0.55 * a)]]);
    ctx.beginPath(); ctx.moveTo(-7.5, 2);
    ctx.bezierCurveTo(-8, -6, -4, -9, 0, -9); ctx.bezierCurveTo(4, -9, 8, -6, 7.5, 2);
    for (let i = 0; i < 5; i++) { const x0 = 7.5 - i * 3, x1 = x0 - 3; ctx.quadraticCurveTo((x0 + x1) / 2, 3.8, x1, 2); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgba('#ffffff', 0.7 * a); ell(ctx, -3, -5, 2, 1.2, -0.5); ctx.fill();
    ctx.restore();
  }
  function seaweed(ctx, R, x, y, len, col, lean, w) {
    ctx.save();
    ctx.strokeStyle = col; ctx.lineWidth = w || 2.2;
    const segs = 6;
    ctx.beginPath(); ctx.moveTo(x, y);
    let px = x, py = y;
    for (let i = 1; i <= segs; i++) {
      const k = i / segs, nx = x + lean * len * k + Math.sin(k * 6 + x) * 3, ny = y - len * k;
      ctx.quadraticCurveTo(px + R.r(-3, 3), (py + ny) / 2, nx, ny); px = nx; py = ny;
    }
    ctx.stroke();
    ctx.restore();
  }
  function tuftGrass(ctx, R, x, y, s, col, col2) {
    ctx.save(); ctx.lineWidth = 1.6 * s;
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + R.r(-0.8, 0.8), L = R.r(10, 24) * s;
      ctx.strokeStyle = i % 2 ? col : col2;
      ctx.beginPath(); ctx.moveTo(x + R.r(-4, 4) * s, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * L * 0.4, y + Math.sin(a) * L * 0.6, x + Math.cos(a) * L + R.r(-3, 3), y + Math.sin(a) * L); ctx.stroke();
    }
    ctx.restore();
  }
  // shallow tide pool sunk into a beach / rock shelf
  function tidePool(ctx, R, x, y, rx, ry, P) {
    ctx.fillStyle = rgba(P.rim, 0.55); ell(ctx, x, y + 1.5, rx + 6, ry + 3.5); ctx.fill();
    ctx.fillStyle = lin(ctx, 0, y - ry, 0, y + ry, [[0, P.deep], [1, P.shallow]]);
    ell(ctx, x, y, rx, ry); ctx.fill();
    ctx.save(); ell(ctx, x, y, rx, ry); ctx.clip();
    ctx.fillStyle = rgba(P.sky, 0.55); ell(ctx, x + rx * 0.15, y - ry * 0.55, rx * 0.8, ry * 0.4); ctx.fill();
    for (let i = 0; i < 5; i++) { ctx.fillStyle = rgba(P.stone, 0.6); ell(ctx, x + R.r(-rx, rx) * 0.7, y + R.r(0, ry * 0.7), R.r(2, 5), R.r(1, 2)); ctx.fill(); }
    ctx.strokeStyle = rgba('#ffffff', 0.35); ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) { const yy = y - ry * 0.2 + i * ry * 0.3; ctx.beginPath(); ctx.moveTo(x - rx * 0.5 + i * 5, yy); ctx.lineTo(x - rx * 0.2 + i * 7, yy); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = rgba(P.lip, 0.7); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.strokeStyle = rgba('#000000', 0.18); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 1.1 * Math.PI, 1.9 * Math.PI); ctx.stroke();
  }

  // ========================================================== ocean_0 贝壳栈桥
  // Morning. The sun rises over a cloud bank on the right; a pier of planks, shells and recycled hull plates runs
  // from the right beach out to the 螺灯塔, a giant spiral seashell turned lighthouse with porthole windows.
  const A1 = {
    hy: 198, vpx: 160, yn: 290, xnl: 852, xnr: 948, yf: 238,
    sun: [818, 88], moon: [262, 116],
    P: {
      sky: [[0, '#2a84d0'], [0.5, '#64b4e6'], [0.86, '#b4e0f0'], [1, '#ffe6c2']],
      sea0: '#bfe6ee', sea1: '#64bfdc', sea2: '#2d9fcc', sea3: '#34b4c8', shallow: '#7fdcd2',
      sand0: '#d2b585', sand1: '#ead09e', sand2: '#dfbb84', wet: '#b39a76',
      wood: '#9b6a48', wood2: '#c48e60', woodD: '#5e3c2c', hull: '#8ea6bc', hullD: '#566a84', rust: '#c47b4a',
      shell: '#fbe8d4', shell2: '#f0c2a4', shellD: '#c98c78', lip: '#ff9db0', lamp: '#9ff4ff', lamp2: '#ffb8e6',
      rock: '#6c7d8c', rockL: '#a9bac4', rockD: '#3e4a5a', ink: '#2b3550',
    },
  };
  const a1K = (y) => (y - A1.hy) / (A1.yn - A1.hy);
  const a1XL = (y) => A1.vpx + (A1.xnl - A1.vpx) * a1K(y);
  const a1XR = (y) => A1.vpx + (A1.xnr - A1.vpx) * a1K(y);
  const a1Yz = (z) => A1.hy + (A1.yn - A1.hy) / z;
  const A1ZF = (A1.yn - A1.hy) / (A1.yf - A1.hy);
  const A1LEG = 30; // deck top to water at near scale
  const a1Shore = (x) => 306 + 4 * Math.sin(x * 0.013 + 1.3) + 2.5 * Math.sin(x * 0.037 + 0.4);
  const a1Head = { x: 482, y: 238 };
  const A1CS = 0.92; // lighthouse scale
  function a1PierPoly() {
    const kf = a1K(A1.yf);
    return [[a1XL(A1.yf) - 46, A1.yf - 10], [a1XR(A1.yf) + 30, A1.yf - 10], [a1XR(A1.yn) + 4, A1.yn - 4], [a1XR(A1.yn) + 4, A1.yn + A1LEG + 4],
      [a1XL(A1.yn) - 4, A1.yn + A1LEG + 4], [a1XL(A1.yf) - 46, A1.yf + A1LEG * kf + 8]];
  }
  function inPoly(pts, x, y) {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  function a1Blocked(x, y) {
    if (inPoly(a1PierPoly(), x, y)) return true;
    if (x > 425 && x < 545 && y < 250) return true; // lighthouse
    if (x < 215 && y > 236) return true;            // left outcrop
    return y > a1Shore(x) - 5;
  }

  // the giant spiral shell lighthouse 螺灯塔, base centre (0,0), ~174 tall + lantern at s=1, lit from the right.
  // Eye level is near its base, so the whorl sutures arch upward (∩) and slope down to the right (the helix).
  function conchTower(ctx, R, bx, by, s, P) {
    ctx.save(); ctx.translate(bx, by); ctx.scale(s, s);
    const ink = P.ink;
    // sutures bottom→top: [yLeft, yRight, halfWidth]
    const SU = [[-80, -72, 46], [-108, -101, 34], [-130, -125, 25], [-146, -142, 17.5], [-158, -155, 11.5], [-166, -164, 6.5]];
    const sil = [[-40, 3], [-56, -18], [-58, -46], [-51, -70]];
    const mids = [];
    for (let i = 0; i < SU.length; i++) {
      const [yl, , hw] = SU[i];
      sil.push([-hw, yl]);
      const nx = SU[i + 1], ytop = nx ? nx[0] : -174, hwTop = nx ? nx[2] : 2;
      sil.push([-(hw + hwTop) / 2 - hw * 0.14, (yl + ytop) / 2]);
    }
    sil.push([-1.5, -172], [0, -176], [1.5, -172]);
    for (let i = SU.length - 1; i >= 0; i--) {
      const [, yr, hw] = SU[i];
      const nx = SU[i + 1], ytop = nx ? nx[1] : -174, hwTop = nx ? nx[2] : 2;
      sil.push([(hw + hwTop) / 2 + hw * 0.16, (yr + ytop) / 2]);
      sil.push([hw + 1, yr]);
    }
    sil.push([54, -58], [61, -36], [57, -12], [42, 3], [0, 7]);
    // whorl centre lines (for knobs / highlights)
    const bands = [[-36, -32, 57]];
    for (let i = 0; i < SU.length; i++) {
      const nx = SU[i + 1], yl = nx ? (SU[i][0] + nx[0]) / 2 : SU[i][0] - 5, yr = nx ? (SU[i][1] + nx[1]) / 2 : SU[i][1] - 5;
      bands.push([yl, yr, nx ? (SU[i][2] + nx[2]) / 2 + SU[i][2] * 0.12 : SU[i][2] * 0.7]);
    }
    const arc = (yl, yr, hw, lift) => { ctx.beginPath(); ctx.moveTo(-hw, yl); ctx.quadraticCurveTo(0, (yl + yr) / 2 - lift, hw, yr); };
    // body
    shadow(ctx, -10, 4, 74, 12, 0.35, '#0e3a5a');
    smooth(ctx, sil, true);
    ctx.fillStyle = lin(ctx, -60, 0, 62, 0, [[0, '#a07282'], [0.25, '#d6a294'], [0.55, '#f2ceb6'], [0.8, '#fff0e0'], [0.93, '#fffaf2'], [1, '#efcfc0']]);
    ctx.fill();
    ctx.save(); smooth(ctx, sil, true); ctx.clip();
    // spiral colour bands following the whorls
    ctx.setLineDash([7, 5]);
    for (let i = 0; i < bands.length; i++) {
      const [yl, yr, hw] = bands[i], h = i ? (SU[i - 1][0] - (SU[i] ? SU[i][0] : -174)) : 60;
      for (let k = -1; k <= 1; k += 2) {
        ctx.strokeStyle = rgba('#c46a4e', 0.3); ctx.lineWidth = Math.max(1, h * 0.09);
        arc(yl + k * h * 0.22, yr + k * h * 0.22, hw * 1.15, hw * 0.12); ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    // grooves at the sutures and rounded whorl highlights
    SU.forEach(([yl, yr, hw]) => {
      ctx.strokeStyle = rgba('#7a4a52', 0.35); ctx.lineWidth = 5; arc(yl + 2.5, yr + 2.5, hw * 1.25, hw * 0.13); ctx.stroke();
      ctx.strokeStyle = rgba('#7a4a52', 0.6); ctx.lineWidth = 1.2; arc(yl, yr, hw * 1.25, hw * 0.13); ctx.stroke();
      ctx.strokeStyle = rgba('#ffffff', 0.55); ctx.lineWidth = 1; arc(yl - 1.5, yr - 1.5, hw * 1.25, hw * 0.13); ctx.stroke();
    });
    bands.forEach(([yl, yr, hw], i) => {
      const h = i ? (SU[i - 1][0] - (SU[i] ? SU[i][0] : -174)) : 70;
      ctx.strokeStyle = lin(ctx, -hw, 0, hw, 0, [[0, 'rgba(255,255,255,0)'], [0.55, 'rgba(255,255,255,0.12)'], [0.85, 'rgba(255,255,255,0.5)'], [1, 'rgba(255,255,255,0.1)']]);
      ctx.lineWidth = h * 0.3; arc(yl - h * 0.08, yr - h * 0.08, hw * 1.2, hw * 0.12); ctx.stroke();
    });
    // occlusion at the base, cool sky bounce on the shadow side
    ctx.fillStyle = lin(ctx, 0, -30, 0, 6, [[0, 'rgba(90,50,70,0)'], [1, 'rgba(90,50,70,0.4)']]); ctx.fillRect(-70, -30, 140, 40);
    ctx.fillStyle = lin(ctx, -60, 0, -20, 0, [[0, 'rgba(120,170,220,0.35)'], [1, 'rgba(120,170,220,0)']]); ctx.fillRect(-70, -180, 50, 190);
    ctx.restore();
    // knobs riding each whorl (spines of the shell)
    bands.forEach(([yl, yr, hw], i) => {
      if (i === 0) return;
      const n = Math.max(3, Math.round(hw / 5.5)), kr = Math.max(1.6, hw * 0.13);
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n, x = -hw * 1.02 + u * hw * 2.04, y = yl + (yr - yl) * u - Math.sin(u * Math.PI) * hw * 0.12 - kr * 0.6;
        const lit = 0.35 + 0.65 * u;
        ctx.fillStyle = rgba('#8a5a5e', 0.35); ell(ctx, x - kr * 0.4, y + kr * 0.5, kr * 1.05, kr * 0.75); ctx.fill();
        ctx.fillStyle = mix('#e7b9a6', '#fffaf0', lit); ell(ctx, x, y, kr, kr * 0.8); ctx.fill();
        ctx.fillStyle = rgba('#ffffff', 0.7 * lit); circ(ctx, x + kr * 0.3, y - kr * 0.3, kr * 0.35); ctx.fill();
      }
    });
    smooth(ctx, sil, true); ctx.strokeStyle = rgba(ink, 0.8); ctx.lineWidth = 1.4; ctx.stroke();
    // big body knobs on the shoulder silhouette
    [[-50, -70, 4.5], [-30, -76, 4.4], [-8, -79, 4.6], [16, -78, 4.6], [38, -73, 4.4], [53, -62, 4]].forEach(([x, y, r], i) => {
      const lit = i / 5;
      ctx.fillStyle = mix('#e2b2a2', '#fffaf0', lit); ell(ctx, x, y, r, r * 1.1); ctx.fill();
      ctx.strokeStyle = rgba(ink, 0.55); ctx.lineWidth = 0.9; ctx.stroke();
      ctx.fillStyle = rgba('#ffffff', 0.6 * lit + 0.1); circ(ctx, x + 1.2, y - 1.4, 1.4); ctx.fill();
    });
    // wooden balcony walkway wrapping the body whorl
    const balc = (y, col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(-60, y + 2); ctx.quadraticCurveTo(0, y - 6, 63, y + 4); ctx.stroke(); };
    balc(-44, P.woodD, 4); balc(-46, P.wood2, 2.4);
    ctx.strokeStyle = P.woodD; ctx.lineWidth = 1.1;
    for (let k = 0; k <= 12; k++) { const u = k / 12, x = -60 + u * 123, y = -46 + 2 + (4 - 2) * u - Math.sin(u * Math.PI) * 4 - 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 8); ctx.stroke(); }
    balc(-56, P.woodD, 1.3);
    // aperture (the shell's mouth) = the front door, flared pink lip on the lower right
    ctx.beginPath(); ctx.moveTo(8, -50); ctx.bezierCurveTo(36, -60, 60, -36, 50, -4); ctx.bezierCurveTo(44, 10, 16, 10, 8, -4); ctx.bezierCurveTo(2, -20, 0, -40, 8, -50); ctx.closePath();
    ctx.fillStyle = lin(ctx, 4, -56, 50, 8, [[0, '#ffe0d2'], [0.45, P.lip], [1, '#e2607e']]); ctx.fill();
    ctx.strokeStyle = rgba(ink, 0.8); ctx.lineWidth = 1.3; ctx.stroke();
    ctx.strokeStyle = rgba('#ffffff', 0.6); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(14, -50); ctx.bezierCurveTo(36, -56, 54, -38, 50, -14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, -38); ctx.bezierCurveTo(32, -44, 42, -28, 38, -6); ctx.bezierCurveTo(34, 2, 20, 2, 16, -6); ctx.bezierCurveTo(12, -18, 12, -32, 16, -38); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, -40, 0, 2, [[0, '#fff0b8'], [1, '#ffaa50']]); ctx.fill();
    ctx.strokeStyle = rgba('#8a4a30', 0.6); ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = rgba('#7a3a2a', 0.45); ctx.fillRect(25.5, -32, 1.2, 32);
    ctx.fillStyle = '#7a4a30'; circ(ctx, 30, -15, 1.3); ctx.fill();
    glow(ctx, 27, -16, 40, '#ffd27a', 0.3);
    // porthole windows (recycled ship portholes) climbing the spiral
    const port = (px, py, r) => {
      ctx.fillStyle = '#8a98aa'; circ(ctx, px, py, r + 1.8); ctx.fill();
      ctx.strokeStyle = rgba(ink, 0.7); ctx.lineWidth = 0.9; ctx.stroke();
      ctx.fillStyle = radg(ctx, px, py, r, [[0, '#fff6c8'], [1, '#ffb050']]); circ(ctx, px, py, r); ctx.fill();
      ctx.fillStyle = rgba('#ffffff', 0.7); circ(ctx, px - r * 0.35, py - r * 0.35, r * 0.3); ctx.fill();
      glow(ctx, px, py, r * 4, '#ffcf7a', 0.18);
    };
    port(-32, -26, 5); port(-20, -92, 4.2); port(14, -114, 3.6); port(-8, -137, 3); port(4, -151, 2.2);
    // radar dish from an old ship bolted to the right shoulder
    ctx.strokeStyle = P.hullD; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(32, -100); ctx.lineTo(48, -116); ctx.stroke();
    ctx.save(); ctx.translate(51, -120); ctx.rotate(-0.6);
    ctx.fillStyle = lin(ctx, -10, 0, 10, 0, [[0, P.hullD], [1, '#e2ecf4']]); ell(ctx, 0, 0, 10, 4); ctx.fill();
    ctx.strokeStyle = rgba(ink, 0.7); ctx.lineWidth = 0.9; ctx.stroke();
    ctx.strokeStyle = P.hullD; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -6); ctx.stroke();
    ctx.fillStyle = '#ff7a6a'; circ(ctx, 0, -6.5, 1.6); ctx.fill();
    ctx.restore();
    // lantern room at the tip
    ctx.fillStyle = P.hullD; ctx.fillRect(-10, -178, 20, 3.2);
    ctx.fillStyle = '#c8d6e2'; ctx.fillRect(-10, -178, 20, 1);
    glow(ctx, 0, -188, 50, P.lamp, 0.55);
    ctx.fillStyle = radg(ctx, -2, -190, 11, [[0, '#ffffff'], [0.5, rgba(P.lamp, 0.95)], [1, rgba('#4aa8d8', 0.75)]]);
    ctx.beginPath(); ctx.moveTo(-8, -178); ctx.bezierCurveTo(-9, -188, -5, -196, 0, -196); ctx.bezierCurveTo(5, -196, 9, -188, 8, -178); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(ink, 0.8); ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = rgba(ink, 0.5); ctx.lineWidth = 0.8;
    for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(k * 4, -178); ctx.quadraticCurveTo(k * 5.5, -188, 0, -196); ctx.stroke(); }
    ctx.strokeStyle = rgba(ink, 0.7); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -196); ctx.lineTo(0, -204); ctx.stroke();
    ctx.restore();
  }

  function a1Pier(ctx, R, P) {
    const zs = [];
    for (let z = 1; z <= A1ZF + 1e-6; z += 0.028) zs.push(z);
    const K = (y) => a1K(y);
    const post = (x, y, k, front) => {
      const top = y, bot = y + (A1LEG + 6) * k, w = Math.max(1.6, 4.5 * k);
      // reflection in the water
      ctx.fillStyle = rgba(P.woodD, 0.22);
      ctx.fillRect(x - w / 2, bot, w, 10 * k + 4);
      ctx.fillStyle = front ? P.woodD : mix(P.woodD, P.sea2, 0.35);
      ctx.fillRect(x - w / 2, top, w, bot - top);
      ctx.fillStyle = rgba(P.wood2, front ? 0.7 : 0.3); ctx.fillRect(x + w * 0.1, top, w * 0.35, bot - top);
      // barnacle / weed band at the waterline
      ctx.fillStyle = rgba('#3f6a52', 0.8); ctx.fillRect(x - w / 2, bot - 4 * k, w, 4 * k);
      ctx.strokeStyle = rgba('#ffffff', 0.55); ctx.lineWidth = Math.max(0.6, 1.2 * k);
      ctx.beginPath(); ctx.moveTo(x - w * 1.4, bot + 0.5); ctx.quadraticCurveTo(x, bot - 1, x + w * 1.4, bot + 0.5); ctx.stroke();
    };
    // far-side posts first
    zs.forEach((z, i) => { if (i % 6 === 0) { const y = a1Yz(z); post(a1XR(y) - 2 * K(y), y, K(y), false); } });
    // underside shadow on water
    ctx.fillStyle = rgba('#0e4a6a', 0.22);
    poly(ctx, [[a1XL(A1.yf), A1.yf + A1LEG * K(A1.yf)], [a1XR(A1.yf), A1.yf + A1LEG * K(A1.yf)], [a1XR(A1.yn), A1.yn + A1LEG], [a1XL(A1.yn), A1.yn + A1LEG]]);
    ctx.fill();
    // deck planks: wood with occasional recycled hull plates
    for (let i = zs.length - 2; i >= 0; i--) {
      const y0 = a1Yz(zs[i]), y1 = a1Yz(zs[i + 1]);
      const plate = Math.floor(i / 5) % 4 === 2;
      let col = plate ? (i % 2 ? P.hull : mix(P.hull, P.hullD, 0.25)) : (i % 3 === 0 ? P.wood2 : i % 3 === 1 ? mix(P.wood, P.wood2, 0.5) : P.wood);
      col = mix(col, '#cfe6f0', (1 - K(y0)) * 0.35);
      ctx.fillStyle = col;
      poly(ctx, [[a1XL(y1), y1], [a1XR(y1), y1], [a1XR(y0), y0], [a1XL(y0), y0]]); ctx.fill();
      ctx.strokeStyle = rgba(P.woodD, 0.55); ctx.lineWidth = Math.max(0.5, 1 * K(y0));
      ctx.beginPath(); ctx.moveTo(a1XL(y0), y0); ctx.lineTo(a1XR(y0), y0); ctx.stroke();
      if (plate && i % 5 === 0) {
        ctx.fillStyle = rgba('#e8f0f8', 0.7);
        for (let r = 0; r < 4; r++) { const xx = a1XL(y0) + (a1XR(y0) - a1XL(y0)) * (0.15 + r * 0.23); circ(ctx, xx, y0 - 1.5 * K(y0), 0.9 * K(y0) + 0.3); ctx.fill(); }
      }
      if (plate && i % 5 === 3) { ctx.fillStyle = rgba(P.rust, 0.45); ell(ctx, a1XL(y0) + (a1XR(y0) - a1XL(y0)) * R.r(0.2, 0.8), y0 - 1, 6 * K(y0), 1.5 * K(y0)); ctx.fill(); }
    }
    // sunlight on the deck (light from the right)
    ctx.fillStyle = lin(ctx, a1XL(A1.yn), 0, a1XR(A1.yn), 0, [[0, 'rgba(255,240,210,0)'], [1, 'rgba(255,240,210,0.22)']]);
    poly(ctx, [[a1XL(A1.yf), A1.yf], [a1XR(A1.yf), A1.yf], [a1XR(A1.yn), A1.yn], [a1XL(A1.yn), A1.yn]]); ctx.fill();
    // front side face (the deck's edge beam)
    const th = 7;
    ctx.fillStyle = lin(ctx, 0, A1.yf, 0, A1.yn + th, [[0, mix(P.woodD, '#8fb8cc', 0.3)], [1, P.woodD]]);
    poly(ctx, [[a1XL(A1.yf), A1.yf], [a1XL(A1.yn), A1.yn], [a1XL(A1.yn), A1.yn + th], [a1XL(A1.yf), A1.yf + th * K(A1.yf)]]); ctx.fill();
    ctx.strokeStyle = rgba(P.ink, 0.6); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(a1XL(A1.yf), A1.yf); ctx.lineTo(a1XL(A1.yn), A1.yn); ctx.stroke();
    // near-side posts, rope railing, shell finials and jellyfish lanterns
    const lamps = [];
    let prev = null;
    zs.forEach((z, i) => {
      if (i % 6 !== 0) return;
      const y = a1Yz(z), k = K(y), x = a1XL(y);
      post(x, y + th * k * 0.5, k, true);
      const ptop = y - 16 * k;
      ctx.fillStyle = P.woodD; ctx.fillRect(x - 1.6 * k, ptop, 3.2 * k + 0.5, 16 * k);
      spiralShell(ctx, x, ptop + 1, Math.max(0.35, 0.75 * k), P.shell, -0.6);
      // the far-edge railing post too
      const xr = a1XR(y);
      ctx.fillStyle = mix(P.woodD, P.sea1, 0.25); ctx.fillRect(xr - 1.2 * k, ptop, 2.4 * k + 0.4, 16 * k);
      if (prev) {
        ctx.strokeStyle = rgba('#e8d2a8', 0.9); ctx.lineWidth = Math.max(0.6, 1.3 * k);
        ctx.beginPath(); ctx.moveTo(prev[0], prev[1] + 3 * prev[2]); ctx.quadraticCurveTo((prev[0] + x) / 2, (prev[1] + ptop) / 2 + 7 * k, x, ptop + 3 * k); ctx.stroke();
        ctx.strokeStyle = rgba('#d8c0a0', 0.6); ctx.lineWidth = Math.max(0.5, 1 * k);
        ctx.beginPath(); ctx.moveTo(prev[3], prev[1] + 3 * prev[2]); ctx.quadraticCurveTo((prev[3] + xr) / 2, (prev[1] + ptop) / 2 + 6 * k, xr, ptop + 3 * k); ctx.stroke();
        // pennant bunting on the near rope
        const nflag = 4;
        for (let f = 1; f < nflag; f++) {
          const u = f / nflag, fx = prev[0] + (x - prev[0]) * u, fy = prev[1] + 3 * prev[2] + (ptop + 3 * k - prev[1] - 3 * prev[2]) * u + Math.sin(u * Math.PI) * 6 * k;
          ctx.fillStyle = ['#ff8f86', '#ffd36a', '#7fe0d6', '#ffffff'][(i + f) % 4];
          poly(ctx, [[fx - 2.5 * k, fy], [fx + 2.5 * k, fy], [fx, fy + 6 * k]]); ctx.fill();
        }
      }
      if ((i / 6) % 2 === 1) lamps.push([x - 7 * k, ptop - 9 * k, k]);
      prev = [x, ptop, k, xr];
    });
    // lantern arms
    for (const l of lamps) {
      ctx.strokeStyle = P.woodD; ctx.lineWidth = Math.max(0.8, 1.6 * l[2]);
      ctx.beginPath(); ctx.moveTo(l[0] + 7 * l[2], l[1] + 9 * l[2]); ctx.lineTo(l[0] + 7 * l[2], l[1] - 6 * l[2]); ctx.lineTo(l[0], l[1] - 6 * l[2]); ctx.lineTo(l[0], l[1] - 3 * l[2]); ctx.stroke();
      jellyLamp(ctx, l[0], l[1] + 3 * l[2], 0.75 * l[2] + 0.15, P.lamp);
    }
    // stairs down to the sand at the near end
    for (let s = 0; s < 4; s++) {
      const yy = A1.yn + 6 + s * 7, x0 = a1XL(A1.yn) + 26 + s * 3, x1 = x0 + 40;
      ctx.fillStyle = s % 2 ? P.wood2 : P.wood; ctx.fillRect(x0, yy, x1 - x0, 5);
      ctx.fillStyle = rgba(P.woodD, 0.8); ctx.fillRect(x0, yy + 5, x1 - x0, 2);
    }
    // gulls perched on posts
    const gull = (x, y, s) => {
      ctx.fillStyle = '#ffffff'; ell(ctx, x, y, 4 * s, 2.6 * s); ctx.fill();
      circ(ctx, x + 3 * s, y - 2.4 * s, 1.8 * s); ctx.fill();
      ctx.fillStyle = '#9aa8b8'; ell(ctx, x - 1 * s, y - 0.8 * s, 3 * s, 1.4 * s, -0.2); ctx.fill();
      ctx.fillStyle = '#ffb04a'; poly(ctx, [[x + 4.6 * s, y - 2.6 * s], [x + 7 * s, y - 2 * s], [x + 4.6 * s, y - 1.6 * s]]); ctx.fill();
    };
    { const y = a1Yz(zs[12]), k = K(y); gull(a1XL(y), y - 22 * k, 0.9 * k + 0.2); }
    { const y = a1Yz(zs[30]), k = K(y); gull(a1XR(y), y - 20 * k, 0.8 * k + 0.2); }
  }

  function a1HeadPlatform(ctx, R, P) {
    const { x, y } = a1Head, k = a1K(y);
    // stilts
    for (let i = 0; i < 7; i++) {
      const px = x - 46 + i * 15.3, py = y + 4;
      ctx.fillStyle = rgba(P.woodD, 0.25); ctx.fillRect(px - 1.5, py + 16, 3, 7);
      ctx.fillStyle = P.woodD; ctx.fillRect(px - 1.5, py, 3, 16);
      ctx.strokeStyle = rgba('#ffffff', 0.5); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(px - 4, py + 16); ctx.lineTo(px + 4, py + 16); ctx.stroke();
    }
    ctx.fillStyle = P.woodD; ell(ctx, x, y + 3, 54, 12); ctx.fill();
    ctx.fillStyle = lin(ctx, x - 54, 0, x + 54, 0, [[0, P.wood], [1, mix(P.wood2, '#fff0d0', 0.2)]]); ell(ctx, x, y, 54, 11); ctx.fill();
    ctx.strokeStyle = rgba(P.woodD, 0.5); ctx.lineWidth = 0.7;
    for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(x + i * 11, y - 10.5 + Math.abs(i) * 0.6); ctx.lineTo(x + i * 12, y + 10.5 - Math.abs(i) * 0.6); ctx.stroke(); }
    void k;
  }

  function a1Outcrop(ctx, R, P) {
    // layered wet rocks at the left, framing the bay
    const rocks = [
      [40, 232, 52, 30], [92, 258, 88, 36], [176, 284, 56, 24], [16, 296, 66, 40], [122, 310, 78, 22], [204, 318, 34, 10],
    ];
    rocks.forEach((r) => {
      const [x, y, rx, ry] = r, haze = Math.max(0, (300 - y) / 140);
      const pts = blobPts(R, x, y, rx, ry, 12, 0.12, true);
      const base = mix(P.rock, '#a8c8d8', haze * 0.5);
      ctx.save();
      smooth(ctx, pts, true);
      ctx.fillStyle = lin(ctx, x - rx, y - ry, x + rx * 0.7, y + ry, [[0, mix(P.rockD, base, 0.3)], [0.5, base], [1, mix(base, '#d8c8a8', 0.25)]]);
      ctx.fill();
      ctx.clip();
      // broad lit top plane (sun from the upper right) with a warm edge
      ctx.fillStyle = rgba(mix(P.rockL, '#e8e0cc', 0.3), 0.8); ell(ctx, x + rx * 0.22, y - ry * 0.62, rx * 0.72, ry * 0.4, -0.12); ctx.fill();
      ctx.fillStyle = rgba('#fff2d6', 0.4); ell(ctx, x + rx * 0.42, y - ry * 0.78, rx * 0.34, ry * 0.16, -0.12); ctx.fill();
      // ochre lichen and strata
      for (let s = 0; s < 3; s++) { ctx.fillStyle = rgba('#c8a868', 0.22); ell(ctx, x + R.r(-0.6, 0.6) * rx, y + R.r(-0.5, 0.1) * ry, R.r(5, 12), R.r(2, 4)); ctx.fill(); }
      ctx.strokeStyle = rgba(P.rockD, 0.35); ctx.lineWidth = 1;
      for (let s = 0; s < 3; s++) { const yy = y - ry * 0.2 + s * ry * 0.3; ctx.beginPath(); ctx.moveTo(x - rx, yy + R.r(-3, 3)); ctx.quadraticCurveTo(x, yy - 4, x + rx, yy + R.r(-3, 3)); ctx.stroke(); }
      // shadow side + wet dark base with weed fringe
      ctx.fillStyle = lin(ctx, x - rx, 0, x, 0, [[0, rgba('#22304a', 0.45)], [1, rgba('#22304a', 0)]]); ctx.fillRect(x - rx, y - ry, rx, ry * 2);
      ctx.fillStyle = lin(ctx, 0, y + ry * 0.1, 0, y + ry, [[0, rgba('#1e2a3a', 0)], [1, rgba('#1e2a3a', 0.6)]]); ctx.fillRect(x - rx - 2, y, rx * 2 + 4, ry);
      ctx.fillStyle = rgba('#4f7a4a', 0.7);
      for (let s = 0; s < rx / 4; s++) { const wx = x - rx + s * 8 + R.r(-2, 2); ell(ctx, wx, y + ry * 0.45 + R.r(-2, 2), 4, R.r(2, 4)); ctx.fill(); }
      for (let s = 0; s < rx * 0.12; s++) {
        const bx = x + R.r(-rx, rx) * 0.7, by = y + R.r(0.05, 0.35) * ry;
        ctx.fillStyle = rgba('#d8d6cc', 0.6); circ(ctx, bx, by, R.r(0.8, 1.6)); ctx.fill();
      }
      ctx.restore();
      smooth(ctx, pts, true); ctx.strokeStyle = rgba(P.ink, 0.45); ctx.lineWidth = 1.2; ctx.stroke();
    });
    // a little pool on the big rock, a cairn and a lantern pole
    tidePool(ctx, R, 82, 244, 26, 6, { rim: '#4a5664', deep: '#4fa8c8', shallow: '#8fd8e2', sky: '#e8fbff', stone: '#5a6a78', lip: '#c8d8e0' });
    const cairn = [[126, 268, 9, 5], [127, 259, 7, 4.2], [125, 251.5, 5, 3.4], [126.5, 246, 3.2, 2.4]];
    cairn.forEach((c) => { ctx.fillStyle = lin(ctx, c[0] - c[2], 0, c[0] + c[2], 0, [[0, P.rockD], [1, P.rockL]]); ell(ctx, c[0], c[1], c[2], c[3]); ctx.fill(); ctx.strokeStyle = rgba(P.ink, 0.5); ctx.lineWidth = 0.8; ctx.stroke(); });
    ctx.fillStyle = P.woodD; ctx.fillRect(176, 196, 3.4, 82);
    ctx.fillStyle = rgba(P.wood2, 0.7); ctx.fillRect(177.6, 196, 1.2, 82);
    ctx.strokeStyle = P.woodD; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(178, 200); ctx.lineTo(192, 200); ctx.lineTo(192, 205); ctx.stroke();
    jellyLamp(ctx, 192, 212, 0.85, P.lamp2);
    // rope from pole down to the boat
    ctx.strokeStyle = rgba('#e2cca0', 0.9); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(178, 262); ctx.quadraticCurveTo(205, 300, 232, 306); ctx.stroke();
    // foam around the rocks
    ctx.strokeStyle = rgba('#ffffff', 0.7); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 334); ctx.quadraticCurveTo(80, 330, 150, 332); ctx.quadraticCurveTo(200, 330, 226, 322); ctx.stroke();
    ctx.lineWidth = 1.2; ctx.strokeStyle = rgba('#ffffff', 0.5);
    ctx.beginPath(); ctx.moveTo(104, 290); ctx.quadraticCurveTo(140, 296, 172, 292); ctx.stroke();
  }

  function a1Boat(ctx, R, P) {
    // the fisherman's rowboat drawn up on the wet sand
    const x = 266, y = 314;
    shadow(ctx, x - 6, y + 6, 52, 7, 0.3);
    ctx.fillStyle = lin(ctx, 0, y - 14, 0, y + 6, [[0, '#ff9a6a'], [0.5, '#e8704a'], [1, '#a84a3a']]);
    ctx.beginPath(); ctx.moveTo(x - 46, y - 12); ctx.quadraticCurveTo(x - 30, y + 6, x, y + 6); ctx.quadraticCurveTo(x + 34, y + 6, x + 44, y - 14); ctx.lineTo(x - 46, y - 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(P.ink, 0.75); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#f6eedc'; ctx.fillRect(x - 40, y - 8, 80, 3);
    ctx.fillStyle = P.woodD; ell(ctx, x - 1, y - 12.5, 45, 3.6); ctx.fill();
    ctx.fillStyle = P.wood2; ctx.fillRect(x - 12, y - 15, 5, 3); ctx.fillRect(x + 14, y - 15, 5, 3);
    // oar and net
    ctx.strokeStyle = P.wood2; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x - 30, y - 22); ctx.lineTo(x + 22, y - 4); ctx.stroke();
    ctx.fillStyle = P.wood2; ell(ctx, x + 26, y - 2.5, 6, 2.6, 0.35); ctx.fill();
    ctx.strokeStyle = rgba('#e8e0c8', 0.7); ctx.lineWidth = 0.6;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x + 30 + i * 3, y - 14); ctx.lineTo(x + 34 + i * 2, y + 4); ctx.stroke(); }
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 30, y - 10 + i * 4); ctx.lineTo(x + 46, y - 12 + i * 4.5); ctx.stroke(); }
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 7px sans-serif'; ctx.globalAlpha = 0.6;
    ctx.fillRect(x - 30, y - 4, 2, 2); ctx.fillRect(x - 26, y - 4, 2, 2); ctx.globalAlpha = 1;
  }

  function a1Sky(ctx, R, P) {
    sky(ctx, P.sky, A1.hy);
    // high cirrus veils
    streak(ctx, R, 560, 62, 260, 6, '#ffffff', 0.16);
    streak(ctx, R, 380, 88, 200, 5, '#ffffff', 0.12);
    streak(ctx, R, 120, 150, 220, 6, '#ffffff', 0.14);
    // tidal moon (pale, daytime) + a small sister moon
    const [mx, my] = A1.moon, mr = 60;
    glow(ctx, mx, my, mr * 1.8, '#ffffff', 0.18, 'source-over');
    ctx.save(); circ(ctx, mx, my, mr); ctx.clip();
    ctx.fillStyle = lin(ctx, mx - mr, my, mx + mr, my, [[0, rgba('#dfe8f8', 0.35)], [0.5, rgba('#f2f6ff', 0.62)], [1, rgba('#ffffff', 0.78)]]);
    ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    const RM = mkR(9091);
    for (let i = 0; i < 9; i++) { ctx.fillStyle = rgba('#9cb0d4', RM.r(0.12, 0.26)); ell(ctx, mx + RM.r(-40, 46), my + RM.r(-40, 40), RM.r(6, 20), RM.r(4, 14), RM.r(0, 3)); ctx.fill(); }
    for (let i = 0; i < 14; i++) {
      const cx = mx + RM.r(-48, 50), cy = my + RM.r(-48, 48), cr = RM.r(2, 7);
      ctx.strokeStyle = rgba('#8ea2c8', 0.25); ctx.lineWidth = 1; circ(ctx, cx, cy, cr); ctx.stroke();
      ctx.strokeStyle = rgba('#ffffff', 0.35); ctx.beginPath(); ctx.arc(cx, cy, cr, -0.3, 1.6); ctx.stroke();
    }
    ctx.fillStyle = lin(ctx, mx - mr, my, mx + mr * 0.3, my, [[0, rgba('#8fc4ec', 0.55)], [1, rgba('#8fc4ec', 0)]]);
    ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    ctx.restore();
    ctx.fillStyle = rgba('#f4f8ff', 0.6); circ(ctx, 352, 64, 11); ctx.fill();
    ctx.fillStyle = rgba('#9cc8ec', 0.4); circ(ctx, 348, 64, 10); ctx.fill();
    // sun with bloom
    const [sx, sy] = A1.sun;
    glow(ctx, sx, sy, 230, '#fff2c8', 0.26);
    glow(ctx, sx, sy, 80, '#fffbe8', 0.55);
    ctx.fillStyle = '#fffdf2'; circ(ctx, sx, sy, 26); ctx.fill();
    // god rays fanning down-left from the sun
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * 0.55 + i * 0.11 + R.r(-0.03, 0.03), L = 700, w = R.r(0.02, 0.05);
      ctx.fillStyle = lin(ctx, sx, sy, sx + Math.cos(a) * L, sy + Math.sin(a) * L, [[0, 'rgba(255,244,214,0.16)'], [1, 'rgba(255,244,214,0)']]);
      poly(ctx, [[sx, sy], [sx + Math.cos(a - w) * L, sy + Math.sin(a - w) * L], [sx + Math.cos(a + w) * L, sy + Math.sin(a + w) * L]]); ctx.fill();
    }
    ctx.restore();
    // cloud bank under the sun, lit from above-right
    const pal = { shade: '#b9c9e4', mid: '#e6eef8', lit: '#fffaf0', rim: '#fff3d6', base: '#a4b8d8' };
    cloud(ctx, R, 700, 196, 300, 66, pal, [0.5, -0.8]);
    cloud(ctx, R, 900, 194, 170, 54, pal, [-0.3, -0.9]);
    cloud(ctx, R, 618, 196, 110, 34, pal, [0.6, -0.8]);
    cloud(ctx, R, 330, 132, 110, 26, Object.assign({}, pal, { alpha: 0.85 }), [0.7, -0.6]);
    cloud(ctx, R, 140, 196, 220, 40, Object.assign({}, pal, { alpha: 0.7 }), [0.7, -0.6]);
    cloud(ctx, R, 640, 66, 90, 20, Object.assign({}, pal, { alpha: 0.8 }), [0.6, -0.7]);
    // horizon haze
    ctx.fillStyle = lin(ctx, 0, A1.hy - 40, 0, A1.hy, [[0, 'rgba(255,240,220,0)'], [1, 'rgba(255,240,220,0.55)']]);
    ctx.fillRect(0, A1.hy - 40, W, 40);
    // far islands
    const isle = (x, w, h, col, arch) => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(x - w / 2, A1.hy + 1);
      ctx.bezierCurveTo(x - w * 0.35, A1.hy - h * 0.6, x - w * 0.2, A1.hy - h, x, A1.hy - h * 0.95);
      ctx.bezierCurveTo(x + w * 0.25, A1.hy - h * 0.9, x + w * 0.35, A1.hy - h * 0.4, x + w / 2, A1.hy + 1); ctx.closePath(); ctx.fill();
      if (arch) {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(x + w / 2 - 4, A1.hy + 1); ctx.quadraticCurveTo(x + w / 2 + 10, A1.hy - h * 0.9, x + w / 2 + 36, A1.hy - h * 0.5);
        ctx.lineTo(x + w / 2 + 40, A1.hy + 1); ctx.lineTo(x + w / 2 + 32, A1.hy + 1); ctx.quadraticCurveTo(x + w / 2 + 22, A1.hy - h * 0.4, x + w / 2 + 6, A1.hy + 1); ctx.closePath(); ctx.fill();
      }
      // tufts of trees on the ridge
      for (let i = 0; i < 6; i++) { circ(ctx, x + R.r(-w * 0.25, w * 0.25), A1.hy - h * R.r(0.75, 1) - 2, R.r(2.5, 5)); ctx.fill(); }
    };
    isle(70, 120, 16, mix('#6aa2bc', '#dff2f6', 0.45), false);
    isle(250, 170, 26, mix('#5f98b4', '#cfeaf2', 0.25), true);
    isle(640, 120, 14, mix('#6aa2bc', '#e6f4f6', 0.4), false);
    isle(930, 160, 20, mix('#5f98b4', '#e6f4f6', 0.3), false);
    // tiny far sails
    const sail = (x, y, s) => { ctx.fillStyle = rgba('#ffffff', 0.85); poly(ctx, [[x, y - 10 * s], [x, y], [x + 7 * s, y]]); ctx.fill(); ctx.fillStyle = rgba('#5a7a9a', 0.6); ctx.fillRect(x - 4 * s, y, 12 * s, 2 * s); };
    sail(372, A1.hy + 4, 0.8); sail(706, A1.hy + 3, 0.6);
  }

  function a1Sea(ctx, R, P) {
    const hy = A1.hy;
    ctx.fillStyle = lin(ctx, 0, hy, 0, 340, [[0, P.sea0], [0.18, P.sea1], [0.6, P.sea2], [0.86, P.sea3], [1, P.shallow]]);
    ctx.fillRect(0, hy, W, 340 - hy);
    // reflected glow from the sky near the horizon & under the sun
    ctx.fillStyle = lin(ctx, 0, hy, 0, hy + 30, [[0, 'rgba(255,246,226,0.6)'], [1, 'rgba(255,246,226,0)']]); ctx.fillRect(0, hy, W, 30);
    eglow(ctx, A1.sun[0], hy + 20, 180, 40, '#fff4d0', 0.45);
    ctx.fillStyle = rgba('#ffffff', 0.7); ctx.fillRect(0, hy, W, 1.2);
    // long swell bands
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const k = i / 15, y = hy + 6 + Math.pow(k, 1.6) * 100;
      ctx.strokeStyle = rgba(i % 2 ? '#ffffff' : '#1f7fb0', 0.06 + 0.06 * k); ctx.lineWidth = 2 + 5 * k;
      ctx.beginPath();
      for (let x = -10; x <= W + 10; x += 20) { const yy = y + Math.sin(x * (0.02 - k * 0.012) + i) * (1 + 2 * k); x < 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); }
      ctx.stroke();
    }
    ctx.restore();
    waterStrokes(ctx, R, 900, hy + 2, 318, [['#ffffff', 0.35], ['#1d6f9e', 0.25], ['#dff8ff', 0.3], ['#2a8cbc', 0.2]], (x, y) => y > a1Shore(x) - 3, 30);
    // sun glitter path
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 340; i++) {
      const k = Math.pow(R(), 1.3), y = hy + 2 + k * 110, spread = 14 + k * 120, x = A1.sun[0] + R.g() * spread;
      if (y > a1Shore(x) - 4) continue;
      const len = (2 + 10 * k) * R.r(0.4, 1);
      ctx.fillStyle = rgba('#fff6d8', R.r(0.25, 0.8) * (1 - k * 0.4)); ctx.fillRect(x - len / 2, y, len, 0.8 + k * 1.3);
    }
    ctx.restore();
    // turquoise shallows: sand showing through near the beach
    ctx.fillStyle = lin(ctx, 0, 272, 0, 312, [[0, rgba(P.shallow, 0)], [1, rgba('#bfe8d2', 0.75)]]);
    ctx.fillRect(0, 272, W, 40);
    // floating jellyfish lamps (static bodies; their glow pulses in live)
    for (const j of A1J) { jellyLamp(ctx, j[0], j[1], j[2], j[3]); ctx.fillStyle = rgba(j[3], 0.25); ell(ctx, j[0], j[1] + 10 * j[2], 9 * j[2], 1.6 * j[2]); ctx.fill(); }
  }
  const A1J = [[332, 232, 0.55, '#9ff4ff'], [620, 222, 0.45, '#ffb8e6'], [395, 262, 0.75, '#ffb8e6'], [760, 246, 0.6, '#9ff4ff'], [250, 286, 0.8, '#9ff4ff']];

  function a1Beach(ctx, R, P) {
    const top = (x) => a1Shore(x);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 8) ctx.lineTo(x, top(x)); ctx.lineTo(W, H); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, 300, 0, H, [[0, P.sand0], [0.12, mix(P.sand0, P.sand1, 0.6)], [0.4, P.sand1], [1, P.sand2]]);
    ctx.fill();
    ctx.clip();
    // wet band with sky reflections
    ctx.beginPath(); ctx.moveTo(0, top(0)); for (let x = 0; x <= W; x += 8) ctx.lineTo(x, top(x)); for (let x = W; x >= 0; x -= 8) ctx.lineTo(x, top(x) + 16 + 7 * Math.sin(x * 0.02 + 2)); ctx.closePath();
    ctx.fillStyle = rgba(P.wet, 0.5); ctx.fill();
    for (let i = 0; i < 120; i++) {
      const x = R.r(0, W), y = top(x) + R.r(2, 16), L = R.r(6, 30);
      ctx.fillStyle = rgba(i % 3 ? '#cdeefa' : '#fff3da', R.r(0.12, 0.35)); ctx.fillRect(x, y, L, R.r(0.8, 1.6));
    }
    // broad light & shade masses (sun from the upper right)
    ctx.fillStyle = radg(ctx, 650, 430, 380, [[0, 'rgba(255,246,222,0.3)'], [1, 'rgba(255,246,222,0)']]); ctx.fillRect(0, 300, W, 300);
    ctx.fillStyle = lin(ctx, 0, 0, W, 0, [[0, 'rgba(140,100,80,0.12)'], [0.4, 'rgba(140,100,80,0)'], [1, 'rgba(140,100,80,0)']]); ctx.fillRect(0, 300, W, 300);
    // ripple marks
    for (let i = 0; i < 260; i++) {
      const x = R.r(-10, W), y = R.r(top(x) + 20, H), k = (y - 300) / 300, L = R.r(8, 22) * (0.6 + k);
      ctx.strokeStyle = rgba('#b8925e', 0.13); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + L / 2, y - 2.5 * (0.6 + k), x + L, y); ctx.stroke();
      ctx.strokeStyle = rgba('#fff6e2', 0.18); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y - 1.3); ctx.quadraticCurveTo(x + L / 2, y - 3.8 * (0.6 + k), x + L, y - 1.3); ctx.stroke();
    }
    speckle(ctx, R, 3200, 0, 300, W, H, [['#fff8e6', 0.5], ['#b08a5a', 0.35], ['#d4a870', 0.4], ['#ffffff', 0.4], ['#9a7a5a', 0.25]], 1.4, (x, y) => y > top(x) + 3);
    // the trodden path from portal to portal, with a branch up to the pier stairs
    const path = [[30, 462], [140, 448], [300, 440], [470, 446], [640, 438], [780, 444], [930, 452]];
    ctx.save();
    ctx.globalAlpha = 0.18; ctx.strokeStyle = '#c29a68'; ctx.lineWidth = 46; smooth(ctx, path, false); ctx.stroke();
    ctx.globalAlpha = 0.22; ctx.lineWidth = 26; smooth(ctx, path, false); ctx.stroke();
    ctx.globalAlpha = 0.2; ctx.lineWidth = 18; smooth(ctx, [[800, 444], [850, 400], [880, 350], [896, 322]], false); ctx.stroke();
    ctx.restore();
    // footprints along the path
    for (let i = 0; i < 40; i++) {
      const u = i / 40, x = 80 + u * 800, y = 446 + Math.sin(u * 7) * 5 + (i % 2 ? 5 : -5);
      ctx.fillStyle = rgba('#a07a50', 0.22); ell(ctx, x, y, 3.2, 1.6, 0.1); ctx.fill();
      ctx.fillStyle = rgba('#fff4dc', 0.25); ell(ctx, x + 0.6, y - 1, 2.4, 0.8, 0.1); ctx.fill();
    }
    // crab trail
    ctx.fillStyle = rgba('#9a7450', 0.3);
    for (let i = 0; i < 26; i++) { const x = 600 + i * 6, y = 360 + Math.sin(i * 0.5) * 6; circ(ctx, x, y - 2, 0.9); ctx.fill(); circ(ctx, x + 2, y + 2, 0.9); ctx.fill(); }
    ctx.restore();
    // foam lace on the waterline
    ctx.save();
    for (let pass = 0; pass < 3; pass++) {
      ctx.strokeStyle = rgba('#ffffff', [0.9, 0.5, 0.35][pass]); ctx.lineWidth = [2.6, 1.6, 1.2][pass];
      ctx.beginPath();
      for (let x = 210; x <= W; x += 6) {
        const y = top(x) - pass * 6 + Math.sin(x * 0.09 + pass) * 1.2 - (pass ? 2 : 0);
        if (R() < 0.12 && pass) { ctx.moveTo(x, y); continue; }
        x === 210 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 200; i++) { const x = R.r(210, W), y = top(x) + R.r(-8, 4); ctx.fillStyle = rgba('#ffffff', R.r(0.3, 0.8)); circ(ctx, x, y, R.r(0.5, 1.5)); ctx.fill(); }
    ctx.restore();
    // washed-up seaweed along the wet line
    for (let i = 0; i < 7; i++) {
      const x = R.r(300, 820), y = top(x) + R.r(16, 24);
      shadow(ctx, x + 8, y + 2, 14, 2.5, 0.2);
      ctx.strokeStyle = rgba(R() < 0.5 ? '#5a6a3a' : '#7a5a3a', 0.6); ctx.lineWidth = 1.3;
      for (let s = 0; s < 3; s++) { ctx.beginPath(); ctx.moveTo(x, y + s); ctx.quadraticCurveTo(x + 8, y - 2 + s * 1.5, x + 18 + s * 3, y + 1 + s); ctx.stroke(); }
    }
    // tide pools on the open sand
    const tp = { rim: '#b89a72', deep: '#5fc2cc', shallow: '#a8e2d6', sky: '#f2fcff', stone: '#a08a6a', lip: '#fff2d6' };
    tidePool(ctx, R, 658, 350, 40, 9, tp);
    tidePool(ctx, R, 372, 508, 34, 8.5, tp);
    tidePool(ctx, R, 812, 532, 28, 7.5, tp);
    // little anemones and a starfish in/at the pools
    starfish(ctx, 668, 352, 0.75, '#ff8a6a', 0.3);
    ctx.fillStyle = '#ff7aa0'; circ(ctx, 384, 510, 2.2); ctx.fill(); circ(ctx, 362, 505, 1.6); ctx.fill();
    // scattered shells etc. (denser toward the edges, sparse in the middle)
    const cols = ['#fbe6d2', '#ffd0b8', '#ffb5a0', '#fff4ea', '#f6c89a', '#e8d0f0'];
    const items = [];
    for (let i = 0; i < 90; i++) {
      const x = R.r(10, 950), y = R.r(330, 595), cx = Math.abs(x - 480) / 480;
      const inBand = y > 350 && y < 545 && x > 150 && x < 820;
      if (R() > (inBand ? 0.12 : 0.4) + cx * 0.6) continue;
      items.push([x, y, R.i(0, 9)]);
    }
    items.sort((a, b) => a[1] - b[1]);
    for (const it of items) {
      const [x, y, k] = it, s = 0.7 + (y - 300) / 380;
      if (k < 3) scallop(ctx, x, y, s * 0.8, R.pick(cols), R.r(-0.6, 0.6));
      else if (k < 5) spiralShell(ctx, x, y, s * 0.8, R.pick(cols), R.r(-0.5, 0.5));
      else if (k === 5) starfish(ctx, x, y, s * 0.8, R.pick(['#ff9a6a', '#ffc35a', '#ff7f9a']), R.r(0, 1));
      else if (k === 6) sandDollar(ctx, x, y, s * 0.9, '#f4e2c4');
      else pebble(ctx, x, y, s * 0.8, R.pick(['#a89a8a', '#c4b4a0', '#8a8a9a']));
    }
    // driftwood
    ctx.save(); ctx.translate(520, 330); ctx.rotate(-0.06);
    shadow(ctx, -3, 5, 46, 5, 0.25);
    ctx.fillStyle = lin(ctx, 0, -5, 0, 5, [[0, '#d8c2a0'], [1, '#8a7258']]); ctx.beginPath(); ctx.moveTo(-42, -2); ctx.quadraticCurveTo(0, -7, 40, -3); ctx.lineTo(42, 3); ctx.quadraticCurveTo(0, 5, -40, 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba('#6a5440', 0.5); ctx.lineWidth = 0.7; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-36 + i * 15, -1); ctx.lineTo(-24 + i * 15, 0); ctx.stroke(); }
    ctx.strokeStyle = '#a08868'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(20, -3); ctx.lineTo(30, -12); ctx.stroke();
    ctx.restore();
    // sandcastle + bucket next to 小贝
    {
      const x = 628, y = 548;
      shadow(ctx, x - 6, y + 2, 26, 6, 0.28);
      ctx.fillStyle = '#e2bd84'; ctx.fillRect(x - 16, y - 12, 32, 12); ctx.fillRect(x - 20, y - 18, 9, 18); ctx.fillRect(x + 11, y - 18, 9, 18); ctx.fillRect(x - 6, y - 24, 12, 12);
      ctx.fillStyle = '#f4d6a4'; ctx.fillRect(x + 11, y - 18, 9, 3); ctx.fillRect(x - 6, y - 24, 12, 3); ctx.fillRect(x - 20, y - 18, 9, 3);
      ctx.fillStyle = '#b8925e'; ctx.fillRect(x - 3, y - 7, 6, 7);
      ctx.strokeStyle = '#7a5a40'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.lineTo(x, y - 34); ctx.stroke();
      ctx.fillStyle = '#ff7a6a'; poly(ctx, [[x, y - 34], [x + 8, y - 31], [x, y - 28]]); ctx.fill();
      scallop(ctx, x + 2, y - 13, 0.5, '#ffd0e0', 0);
      shadow(ctx, x + 30, y + 10, 12, 3.5, 0.3);
      ctx.fillStyle = lin(ctx, x + 24, 0, x + 40, 0, [[0, '#2fa8d8'], [1, '#7fdcff']]);
      poly(ctx, [[x + 23, y - 4], [x + 41, y - 4], [x + 38, y + 10], [x + 26, y + 10]]); ctx.fill();
      ctx.fillStyle = '#1f78a8'; ell(ctx, x + 32, y - 4, 9, 2.4); ctx.fill();
      ctx.strokeStyle = '#ffd36a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + 32, y - 4, 9, Math.PI, TAU); ctx.stroke();
    }
    // coiled rope + fish basket by the fisherman
    {
      const x = 232, y = 372;
      shadow(ctx, x - 4, y + 3, 18, 5, 0.28);
      ctx.strokeStyle = '#c8aa78'; ctx.lineWidth = 2.6;
      for (let i = 0; i < 3; i++) { ell(ctx, x, y - i * 2.2, 12 - i * 2.6, 4 - i * 0.8); ctx.stroke(); }
      ctx.strokeStyle = '#9a7a4a'; ctx.lineWidth = 0.8; for (let i = 0; i < 3; i++) { ell(ctx, x, y - i * 2.2 + 0.6, 12 - i * 2.6, 4 - i * 0.8); ctx.stroke(); }
      const bx = 360, by = 372;
      shadow(ctx, bx - 4, by + 3, 16, 4.5, 0.28);
      ctx.fillStyle = lin(ctx, bx - 11, 0, bx + 11, 0, [[0, '#9a7444'], [1, '#d8b47a']]); poly(ctx, [[bx - 11, by - 14], [bx + 11, by - 14], [bx + 9, by], [bx - 9, by]]); ctx.fill();
      ctx.strokeStyle = rgba('#6a4a2a', 0.6); ctx.lineWidth = 0.8; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(bx - 10, by - 11 + i * 3.4); ctx.lineTo(bx + 10, by - 11 + i * 3.4); ctx.stroke(); }
      ctx.fillStyle = '#8ad8f0'; ell(ctx, bx - 3, by - 15, 5, 2, -0.3); ctx.fill(); ctx.fillStyle = '#ffb87a'; ell(ctx, bx + 3, by - 15.5, 4.5, 1.8, 0.3); ctx.fill();
    }
    // half-buried anchor
    {
      const x = 120, y = 392;
      shadow(ctx, x - 3, y + 2, 18, 4, 0.25);
      ctx.strokeStyle = '#6a7484'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y - 16); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 7, y - 19, 3, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 10, y - 4); ctx.quadraticCurveTo(x - 2, y + 3, x + 9, y - 2); ctx.stroke();
      ctx.strokeStyle = rgba('#c47b4a', 0.6); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 2, y - 6); ctx.lineTo(x + 5, y - 13); ctx.stroke();
    }
  }

  function a1Foreground(ctx, R, P) {
    // bottom-left barnacled boulder with kelp
    const bl = blobPts(R, 34, 598, 92, 52, 12, 0.1, false);
    smooth(ctx, bl, true);
    ctx.fillStyle = lin(ctx, 0, 548, 120, 600, [[0, '#4a5a6a'], [0.6, '#36424f'], [1, '#262f3a']]); ctx.fill();
    ctx.save(); smooth(ctx, bl, true); ctx.clip();
    ctx.fillStyle = rgba('#8fa2ae', 0.55); ell(ctx, 66, 560, 52, 13, -0.22); ctx.fill();
    ctx.fillStyle = rgba('#fff0d8', 0.28); ell(ctx, 88, 553, 24, 4.5, -0.22); ctx.fill();
    ctx.fillStyle = rgba('#c8a868', 0.2); ell(ctx, 40, 575, 18, 6); ctx.fill();
    // a few barnacle clusters
    for (let c = 0; c < 3; c++) {
      const cx = [26, 58, 84][c], cy = [586, 574, 584][c];
      for (let i = 0; i < 6; i++) {
        const x = cx + R.r(-7, 7), y = cy + R.r(-4, 4), r = R.r(1.4, 2.8);
        ctx.fillStyle = rgba('#20283a', 0.4); circ(ctx, x - 0.6, y + 0.8, r); ctx.fill();
        ctx.fillStyle = rgba('#d8d4c8', 0.9); circ(ctx, x, y, r); ctx.fill();
        ctx.fillStyle = rgba('#3a4250', 0.8); circ(ctx, x, y - 0.3, r * 0.4); ctx.fill();
      }
    }
    ctx.restore();
    smooth(ctx, bl, true); ctx.strokeStyle = rgba(P.ink, 0.6); ctx.lineWidth = 1.4; ctx.stroke();
    for (let i = 0; i < 5; i++) seaweed(ctx, R, 100 + i * 7, 600, R.r(26, 46), i % 2 ? '#5a8a4a' : '#3f6e44', R.r(0.1, 0.5), 3);
    // a small red crab on the boulder
    {
      const x = 96, y = 548;
      ctx.fillStyle = '#e8584a'; ell(ctx, x, y, 7, 4.5); ctx.fill();
      ctx.strokeStyle = '#b8383a'; ctx.lineWidth = 1.2;
      for (let s = -1; s <= 1; s += 2) for (let l = 0; l < 3; l++) { ctx.beginPath(); ctx.moveTo(x + s * 5, y + 1 + l); ctx.lineTo(x + s * 10, y + 4 + l * 1.5); ctx.stroke(); }
      ctx.fillStyle = '#ff7a5a'; circ(ctx, x - 8, y - 4, 2.4); ctx.fill(); circ(ctx, x + 8, y - 4, 2.4); ctx.fill();
      ctx.fillStyle = '#1a1a2a'; circ(ctx, x - 2, y - 4.5, 1); ctx.fill(); circ(ctx, x + 2, y - 4.5, 1); ctx.fill();
    }
    // bottom-right: a half-buried old ship thruster, colonised by shells
    {
      // bell-shaped nozzle lying on its side, mouth toward the viewer-left
      const x = 896, y = 578;
      shadow(ctx, x - 6, y + 14, 80, 14, 0.35);
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.18);
      ctx.fillStyle = lin(ctx, 0, -34, 0, 34, [[0, '#c4d2de'], [0.3, '#8fa2b6'], [0.75, '#56667c'], [1, '#3a4658']]);
      ctx.beginPath(); ctx.moveTo(-36, -36); ctx.bezierCurveTo(0, -24, 40, -16, 80, -14); ctx.lineTo(80, 16); ctx.bezierCurveTo(40, 18, 0, 26, -36, 38); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = rgba(P.ink, 0.7); ctx.lineWidth = 1.3; ctx.stroke();
      // cooling ribs
      for (let i = 0; i < 5; i++) {
        const u = 0.15 + i * 0.17, xx = -36 + u * 116, hh = 37 - u * 22;
        ctx.strokeStyle = rgba('#2e3a4c', 0.55); ctx.lineWidth = 2.2; ell(ctx, xx, 1, 5 - u * 2, hh); ctx.beginPath(); ctx.ellipse(xx, 1, 5 - u * 2, hh, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
        ctx.strokeStyle = rgba('#e2ecf4', 0.45); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(xx + 2, 1, 5 - u * 2, hh, 0, -Math.PI / 2, -0.2); ctx.stroke();
      }
      ctx.fillStyle = rgba(P.rust, 0.5);
      for (let i = 0; i < 7; i++) { ell(ctx, R.r(-20, 60), R.r(-14, 18), R.r(3, 9), R.r(1.5, 3.5), R.r(-0.3, 0.3)); ctx.fill(); }
      // mouth: dark interior with a bright rim
      ctx.fillStyle = radg(ctx, -32, 2, 34, [[0, '#0e1420'], [0.7, '#243042'], [1, '#3a4a60']]); ell(ctx, -36, 1, 13, 37); ctx.fill();
      ctx.strokeStyle = '#b8c8d6'; ctx.lineWidth = 3.5; ell(ctx, -36, 1, 13, 37); ctx.stroke();
      ctx.strokeStyle = rgba('#ffffff', 0.7); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(-36, 1, 13, 37, 0, -2.2, -0.6); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = lin(ctx, 0, 570, 0, 600, [[0, rgba(P.sand2, 0)], [0.45, P.sand2], [1, P.sand2]]);
      ctx.beginPath(); ctx.moveTo(830, 600); ctx.quadraticCurveTo(880, 572, 960, 580); ctx.lineTo(960, 600); ctx.closePath(); ctx.fill();
      scallop(ctx, 890, 570, 1.1, '#ffd0b8', -0.3); spiralShell(ctx, 930, 560, 1, '#fbe6d2', 0.4); scallop(ctx, 948, 586, 0.9, '#e8d0f0', 0.2);
      tuftGrass(ctx, R, 862, 594, 1.2, '#8aa65a', '#b8c878'); tuftGrass(ctx, R, 950, 548, 1, '#8aa65a', '#c8d488');
    }
    // right edge: a tall shell-crowned mooring pole with a lamp, framing the portal side
    ctx.fillStyle = P.woodD; ctx.fillRect(936, 160, 6, 160);
    ctx.fillStyle = rgba(P.wood2, 0.6); ctx.fillRect(939.5, 160, 1.8, 160);
    ctx.strokeStyle = rgba('#e2cca0', 0.9); ctx.lineWidth = 1.6; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(935, 262 + i * 3); ctx.lineTo(943, 264 + i * 3); ctx.stroke(); }
    spiralShell(ctx, 939, 160, 1.4, '#fbe6d2', -1.2);
    ctx.strokeStyle = P.woodD; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(938, 176); ctx.lineTo(922, 176); ctx.lineTo(922, 182); ctx.stroke();
    jellyLamp(ctx, 922, 190, 1, P.lamp);
  }

  G.BACKDROP_ART.ocean_0 = {
    paint(ctx, rnd) {
      RND = rnd;
      const R = mkR(20201), P = A1.P;
      a1Sky(ctx, R, P);
      a1Sea(ctx, R, P);
      // the lighthouse reflection, then the pier head, lighthouse and pier
      ctx.save(); ctx.globalAlpha = 0.18;
      ctx.fillStyle = lin(ctx, 0, 246, 0, 300, [[0, '#ffe6d8'], [1, 'rgba(255,230,216,0)']]);
      for (let i = 0; i < 16; i++) { const yy = 248 + i * 3.4; ctx.fillRect(a1Head.x - 26 + Math.sin(i * 1.7) * 4, yy, 52 - i * 2.2, 1.6); }
      ctx.restore();
      a1HeadPlatform(ctx, R, P);
      conchTower(ctx, R, a1Head.x + 2, a1Head.y - 4, A1CS, P);
      a1Pier(ctx, R, P);
      a1Outcrop(ctx, R, P);
      a1Beach(ctx, R, P);
      a1Boat(ctx, R, P);
      a1Foreground(ctx, R, P);
      // warm morning wash from the upper right, cool vignette
      ctx.save(); ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle = lin(ctx, W, 0, 200, H, [[0, 'rgba(255,214,150,0.5)'], [1, 'rgba(60,110,170,0.35)']]); ctx.fillRect(0, 0, W, H);
      ctx.restore();
      vignette(ctx, '#14305a', 0.35);
    },
    live(ctx, t, rnd) {
      RND = rnd;
      const D = a1Live();
      // water shimmer
      ctx.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass ? 'rgba(255,255,255,0.45)' : 'rgba(20,100,150,0.22)';
        ctx.lineWidth = pass ? 1.2 : 1.6;
        ctx.beginPath();
        for (let i = pass; i < D.dash.length; i += 2) {
          const d = D.dash[i], ph = t * d.sp + d.ph, a = Math.sin(ph);
          if (a < 0.1) continue;
          const x = d.x + Math.sin(ph * 0.5) * 6, w = d.w * a;
          ctx.moveTo(x - w, d.y); ctx.quadraticCurveTo(x, d.y - 1.5, x + w, d.y);
        }
        ctx.stroke();
      }
      // sun glitter twinkles
      for (const g of D.glit) { const a = Math.sin(t * g.sp + g.ph); if (a > 0.55) sparkle(ctx, g.x, g.y, 2 + 5 * (a - 0.55), '#fffbe6', (a - 0.55) * 2); }
      // shore wash: the foam line breathes up and down the sand
      const wash = Math.sin(t * 0.7) * 0.5 + 0.5;
      ctx.strokeStyle = rgba('#ffffff', 0.35 + 0.4 * (1 - wash)); ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let x = 214; x <= W; x += 12) { const y = a1Shore(x) + 3 + wash * 9 + Math.sin(x * 0.05 + t * 1.5) * 1.4; x === 214 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke();
      ctx.fillStyle = rgba('#e8fbff', 0.12 + 0.12 * (1 - wash));
      ctx.beginPath(); ctx.moveTo(214, a1Shore(214));
      for (let x = 214; x <= W; x += 16) ctx.lineTo(x, a1Shore(x) + 3 + wash * 9);
      for (let x = W; x >= 214; x -= 16) ctx.lineTo(x, a1Shore(x) - 2);
      ctx.closePath(); ctx.fill();
      // floating jellyfish lamps: bob and pulse
      A1J.forEach((j, i) => {
        const p = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 1.9);
        eglow(ctx, j[0], j[1] + Math.sin(t * 1.2 + i) * 1.5, 30 * j[2] + 6 * p, 14 * j[2] + 3 * p, j[3], 0.25 + 0.2 * p);
      });
      // pier lanterns + lighthouse lamp pulse
      for (const l of D.lamps) glow(ctx, l[0], l[1], l[2] * (1 + 0.15 * Math.sin(t * 2 + l[0])), A1.P.lamp, 0.16 + 0.08 * Math.sin(t * 2.3 + l[1]));
      const lp = 0.5 + 0.5 * Math.sin(t * 1.3);
      glow(ctx, a1Head.x + 2, a1Head.y - 4 - 188 * A1CS, 40 + 10 * lp, '#bff8ff', 0.25 + 0.2 * lp);
      // gulls gliding across the sky
      ctx.strokeStyle = 'rgba(60,80,110,0.75)'; ctx.lineWidth = 1.6;
      for (const g of D.gulls) {
        const x = ((g.x + t * g.sp) % 1200) - 120, y = g.y + Math.sin(t * 0.6 + g.ph) * 8, f = Math.sin(t * g.fl + g.ph) * 3;
        ctx.beginPath(); ctx.moveTo(x - 8 * g.s, y - f * g.s); ctx.quadraticCurveTo(x - 3 * g.s, y - 4 * g.s, x, y); ctx.quadraticCurveTo(x + 3 * g.s, y - 4 * g.s, x + 8 * g.s, y - f * g.s); ctx.stroke();
      }
      // wet-sand sparkles
      for (const s of D.sand) { const a = Math.sin(t * 2.2 + s.ph); if (a > 0.8) sparkle(ctx, s.x, s.y, 2.5, '#ffffff', (a - 0.8) * 4); }
    },
  };
  let A1D = null;
  function a1Live() {
    if (A1D) return A1D;
    const R = mkR(20277), D = { dash: [], glit: [], lamps: [], gulls: [], sand: [] };
    while (D.dash.length < 56) {
      const k = Math.pow(R(), 1.4), y = A1.hy + 4 + k * 104, x = R.r(0, W);
      if (a1Blocked(x - 10, y) || a1Blocked(x + 10, y)) continue;
      D.dash.push({ x, y, w: 3 + 12 * k, sp: R.r(1, 2.4), ph: R.r(0, TAU) });
    }
    while (D.glit.length < 14) {
      const k = Math.pow(R(), 1.2), y = A1.hy + 3 + k * 100, x = A1.sun[0] + R.g() * (14 + k * 110);
      if (a1Blocked(x, y)) continue;
      D.glit.push({ x, y, sp: R.r(2, 4), ph: R.r(0, TAU) });
    }
    // pier lamp positions (mirror the paint logic)
    const zs = [];
    for (let z = 1; z <= A1ZF + 1e-6; z += 0.028) zs.push(z);
    zs.forEach((z, i) => { if (i % 6 === 0 && (i / 6) % 2 === 1) { const y = a1Yz(z), k = a1K(y); D.lamps.push([a1XL(y) - 7 * k, y - 16 * k - 6 * k, 22 * k + 4]); } });
    D.lamps.push([922, 190, 26], [192, 212, 22]);
    for (let i = 0; i < 4; i++) D.gulls.push({ x: R.r(0, 1200), y: R.r(70, 170), sp: R.r(14, 26), s: R.r(0.7, 1.2), ph: R.r(0, TAU), fl: R.r(3, 5) });
    for (let i = 0; i < 12; i++) { const x = R.r(230, 940); D.sand.push({ x, y: a1Shore(x) + R.r(4, 16), ph: R.r(0, TAU) }); }
    A1D = D;
    return D;
  }
  // ========================================================== ocean_1 珊瑚浅滩
  // Sunset. The sun sinks behind 霞扇, a colossal lace sea-fan rising from a reef islet on the horizon; a tiered
  // table-coral pagoda frames the left, 洛汐's field lab stands on stilts at the right; the reef flat is pale coral
  // sand with clear lagoon pools and a line of flat coral stepping slabs.
  const A2 = {
    hy: 214, sun: [430, 168], fan: [430, 214],
    P: {
      sky: [[0, '#1f2860'], [0.28, '#4a3686'], [0.52, '#a4528a'], [0.74, '#f07e6e'], [0.9, '#ffb878'], [1, '#ffdc9a']],
      fan: '#5a1848', fanGlow: '#ff9a5a', polyp: '#ffe08a',
      far: '#8a4a7a', sea0: '#ffd8a0', sea1: '#f2927c', sea2: '#a45a8a', sea3: '#4a6aa4', shallow: '#47b8b2',
      sand0: '#d6a08c', sand1: '#f2cdb0', sand2: '#e2a88a', wet: '#b4806e',
      coral: ['#ff6f86', '#ff9a4a', '#b070e0', '#ffd25a', '#ff8fc0', '#5fd6c0'],
      slab: '#f7e0cc', slabD: '#b88a7a', ink: '#3a2440', wood: '#8a5a4a', woodD: '#4a2c34', hull: '#a8a0c4', hullD: '#5a5478',
    },
  };
  const a2Shore = (x) => 300 + 5 * Math.sin(x * 0.011 + 0.6) + 3 * Math.sin(x * 0.029 + 2.1);
  const A2POOLS = [[226, 372, 84, 17], [462, 520, 112, 21], [700, 360, 66, 14], [868, 548, 58, 13]];
  function a2Blocked(x, y) {
    if (y > a2Shore(x) - 5) return true;
    if (x < 200 && y > 110) return true;                 // coral pagoda
    if (x > 730 && x < 925 && y > 120) return true;      // stilt lab
    if (x > 318 && x < 545 && y < 224) return true;      // islet + fan base
    return false;
  }

  function sunsetCloud(ctx, R, x, y, w, h, P, near) {
    for (let i = 0; i < 9; i++) {
      const xx = x + R.r(-0.35, 0.35) * w, yy = y + R.r(-0.6, 0.6) * h, ww = w * R.r(0.25, 0.6), hh = h * R.r(0.35, 0.8);
      ctx.fillStyle = rgba(mix('#6a3a7e', '#c4607e', near * 0.6), R.r(0.45, 0.75)); ell(ctx, xx, yy, ww, hh); ctx.fill();
      ctx.fillStyle = rgba(mix('#ff8a6a', '#ffd29a', near), R.r(0.5, 0.85)); ell(ctx, xx + ww * 0.05, yy + hh * 0.55, ww * 0.85, hh * 0.38); ctx.fill();
      ctx.fillStyle = rgba('#fff0c0', 0.35 * near); ell(ctx, xx + ww * 0.1, yy + hh * 0.75, ww * 0.6, hh * 0.16); ctx.fill();
    }
  }
  function staghorn(ctx, R, x, y, s, col, depth, ang, len, w) {
    const ex = x + Math.cos(ang) * len * s, ey = y + Math.sin(ang) * len * s;
    ctx.strokeStyle = mix(col, '#3a1a3a', 0.25); ctx.lineWidth = w * s;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(ang + 0.25) * len * s * 0.5, y + Math.sin(ang + 0.25) * len * s * 0.5, ex, ey); ctx.stroke();
    ctx.strokeStyle = rgba(mix(col, '#ffffff', 0.4), 0.6); ctx.lineWidth = w * s * 0.35;
    ctx.beginPath(); ctx.moveTo(x + w * s * 0.2, y); ctx.quadraticCurveTo(x + Math.cos(ang + 0.25) * len * s * 0.5 + w * s * 0.2, y + Math.sin(ang + 0.25) * len * s * 0.5, ex + w * s * 0.15, ey); ctx.stroke();
    if (depth > 0) {
      staghorn(ctx, R, ex, ey, s, col, depth - 1, ang - R.r(0.3, 0.6), len * R.r(0.62, 0.8), w * 0.74);
      staghorn(ctx, R, ex, ey, s, col, depth - 1, ang + R.r(0.3, 0.6), len * R.r(0.62, 0.8), w * 0.74);
    } else {
      ctx.fillStyle = mix(col, '#fff4e0', 0.55); circ(ctx, ex, ey, w * s * 0.55); ctx.fill();
    }
  }
  function brainCoral(ctx, R, x, y, rx, ry, col) {
    shadow(ctx, x, y + ry * 0.15, rx * 1.25, ry * 0.45, 0.3, '#3a1a3a');
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry * 1.25, 0, Math.PI, TAU); ctx.ellipse(x, y, rx, ry * 0.3, 0, 0, Math.PI); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, y - ry * 1.25, 0, y + ry * 0.3, [[0, mix(col, '#fff0dc', 0.35)], [0.6, col], [1, mix(col, '#3a1a3a', 0.45)]]);
    ctx.fill(); ctx.clip();
    ctx.strokeStyle = rgba(mix(col, '#3a1a3a', 0.55), 0.6); ctx.lineWidth = Math.max(0.8, rx * 0.05);
    for (let i = 0; i < rx * 0.5; i++) {
      let px = x + R.r(-rx, rx), py = y - R.r(0, ry * 1.1), a = R.r(0, TAU);
      ctx.beginPath(); ctx.moveTo(px, py);
      for (let k = 0; k < 6; k++) { a += R.r(-1.2, 1.2); px += Math.cos(a) * rx * 0.12; py += Math.sin(a) * ry * 0.14; ctx.lineTo(px, py); }
      ctx.stroke();
    }
    ctx.fillStyle = rgba('#fff4e0', 0.3); ell(ctx, x - rx * 0.2, y - ry * 0.85, rx * 0.5, ry * 0.25); ctx.fill();
    ctx.restore();
  }
  function anemone(ctx, R, x, y, s, col, tip) {
    shadow(ctx, x, y + 1, 10 * s, 3 * s, 0.3, '#3a1a3a');
    ctx.fillStyle = mix(col, '#3a1a3a', 0.35); ell(ctx, x, y - 2 * s, 5 * s, 3 * s); ctx.fill();
    ctx.lineWidth = 1.6 * s;
    for (let i = 0; i < 13; i++) {
      const a = -Math.PI + (i / 12) * Math.PI + R.r(-0.1, 0.1), L = R.r(7, 11) * s;
      const ex = x + Math.cos(a) * L, ey = y - 3 * s + Math.sin(a) * L * 0.9;
      ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 2 * s, y - 3 * s); ctx.quadraticCurveTo(x + Math.cos(a) * L * 0.6 + R.r(-2, 2), ey + 2 * s, ex, ey); ctx.stroke();
      ctx.fillStyle = tip; circ(ctx, ex, ey, 1.2 * s); ctx.fill();
    }
  }
  function urchin(ctx, x, y, s) {
    shadow(ctx, x, y + 1, 8 * s, 2.5 * s, 0.3, '#2a1030');
    ctx.strokeStyle = '#2a1838'; ctx.lineWidth = 0.9;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; ctx.beginPath(); ctx.moveTo(x, y - 3 * s); ctx.lineTo(x + Math.cos(a) * 8 * s, y - 3 * s + Math.sin(a) * 6 * s); ctx.stroke(); }
    ctx.fillStyle = '#3a2450'; circ(ctx, x, y - 3 * s, 3.6 * s); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,220,0.5)'; circ(ctx, x + 1 * s, y - 4.2 * s, 1.1 * s); ctx.fill();
  }
  function giantClam(ctx, R, x, y, s) {
    shadow(ctx, x, y + 2, 26 * s, 6 * s, 0.32, '#2a1030');
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const lip = (dy, col) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-22, 0);
      for (let i = 0; i <= 8; i++) { const xx = -22 + i * 5.5; ctx.lineTo(xx, dy + (i % 2 ? -4 : 0)); }
      ctx.lineTo(22, 2); ctx.quadraticCurveTo(0, 10, -22, 2); ctx.closePath(); ctx.fill();
    };
    lip(-9, '#e8d6c4');
    // iridescent mantle
    ctx.fillStyle = lin(ctx, -20, 0, 20, 0, [[0, '#2fb8c8'], [0.5, '#6a7ae8'], [1, '#2fd8a8']]);
    ctx.beginPath(); ctx.moveTo(-19, -5); ctx.quadraticCurveTo(0, -12, 19, -5); ctx.quadraticCurveTo(0, 2, -19, -5); ctx.fill();
    ctx.fillStyle = 'rgba(200,255,250,0.8)'; for (let i = 0; i < 9; i++) { circ(ctx, -15 + i * 3.8, -5.5 + Math.sin(i) * 1.5, 0.9); ctx.fill(); }
    lip(-2, '#f6e8da');
    ctx.strokeStyle = rgba('#8a6a6a', 0.5); ctx.lineWidth = 0.7;
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(-18 + i * 6, -2); ctx.lineTo(-16 + i * 5.4, 5); ctx.stroke(); }
    ctx.restore();
  }
  function lagoonPool(ctx, R, x, y, rx, ry, P) {
    const pts = blobPts(R, x, y, rx, ry, 14, 0.06, false);
    ctx.save();
    smooth(ctx, pts.map((p) => [x + (p[0] - x) * 1.08, y + 2 + (p[1] - y) * 1.22]), true);
    ctx.fillStyle = rgba(P.wet, 0.45); ctx.fill();
    smooth(ctx, pts, true);
    ctx.fillStyle = lin(ctx, 0, y - ry, 0, y + ry, [[0, '#2fa4a8'], [0.5, '#4cc4bc'], [1, '#9fe6d6']]);
    ctx.fill(); ctx.clip();
    // sunset sky mirrored in the far half
    ctx.fillStyle = lin(ctx, 0, y - ry, 0, y, [[0, 'rgba(255,170,130,0.55)'], [1, 'rgba(255,170,130,0)']]); ctx.fillRect(x - rx, y - ry, rx * 2, ry);
    // sand ripples on the floor
    ctx.strokeStyle = rgba('#dff8ee', 0.35); ctx.lineWidth = 1;
    for (let i = 0; i < rx / 5; i++) { const xx = x + R.r(-rx, rx), yy = y + R.r(-ry * 0.3, ry); ctx.beginPath(); ctx.moveTo(xx - 8, yy); ctx.quadraticCurveTo(xx, yy - 2, xx + 8, yy); ctx.stroke(); }
    // little coral heads and pebbles below the surface
    for (let i = 0; i < rx / 14; i++) {
      const xx = x + R.r(-rx * 0.8, rx * 0.8), yy = y + R.r(-ry * 0.2, ry * 0.7);
      ctx.fillStyle = rgba(R.pick(P.coral), 0.55); ell(ctx, xx, yy, R.r(3, 7), R.r(1.5, 3)); ctx.fill();
    }
    // static caustic web
    ctx.strokeStyle = rgba('#e8fff8', 0.22); ctx.lineWidth = 0.9;
    for (let i = 0; i < rx / 3; i++) {
      const xx = x + R.r(-rx, rx), yy = y + R.r(-ry, ry);
      ctx.beginPath(); ctx.moveTo(xx, yy); ctx.quadraticCurveTo(xx + 5, yy - 2, xx + 9, yy + 1); ctx.quadraticCurveTo(xx + 6, yy + 3, xx + 2, yy + 2); ctx.stroke();
    }
    ctx.restore();
    smooth(ctx, pts, true); ctx.strokeStyle = rgba('#fff0e0', 0.55); ctx.lineWidth = 1.3; ctx.stroke();
  }

  function a2Sky(ctx, R, P) {
    sky(ctx, P.sky, A2.hy);
    // first stars of the evening
    for (let i = 0; i < 46; i++) { const x = R.r(0, W), y = R.r(40, 110); ctx.fillStyle = rgba('#fff6e8', R.r(0.2, 0.7) * (1 - (y - 40) / 90)); circ(ctx, x, y, R.r(0.5, 1.2)); ctx.fill(); }
    // thin crescent moon
    ctx.save(); circ(ctx, 858, 72, 13); ctx.clip();
    ctx.fillStyle = '#fff2d8'; circ(ctx, 858, 72, 13); ctx.fill();
    ctx.fillStyle = mix('#2a2a6a', '#4a3686', 0.5); circ(ctx, 864, 69, 12.5); ctx.fill();
    ctx.restore();
    glow(ctx, 856, 72, 30, '#ffe8c8', 0.18);
    const [sx, sy] = A2.sun;
    glow(ctx, sx, sy + 20, 420, '#ff9a60', 0.32);
    glow(ctx, sx, sy, 170, '#ffd08a', 0.5);
    ctx.fillStyle = radg(ctx, sx, sy, 40, [[0, '#fffbe0'], [0.6, '#ffe08a'], [1, '#ffb060']]); circ(ctx, sx, sy, 40); ctx.fill();
    glow(ctx, sx, sy, 70, '#fff4d0', 0.5);
    // crepuscular rays fanning up from the sinking sun (seen through the lace of the fan)
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 13; i++) {
      const a = -Math.PI + 0.18 + (i / 12) * (Math.PI - 0.36) + R.r(-0.03, 0.03), w = R.r(0.025, 0.05), L = 620;
      ctx.fillStyle = lin(ctx, sx, sy, sx + Math.cos(a) * L, sy + Math.sin(a) * L, [[0, 'rgba(255,214,150,0.16)'], [0.5, 'rgba(255,190,140,0.06)'], [1, 'rgba(255,190,140,0)']]);
      poly(ctx, [[sx, sy], [sx + Math.cos(a - w) * L, sy + Math.sin(a - w) * L], [sx + Math.cos(a + w) * L, sy + Math.sin(a + w) * L]]); ctx.fill();
    }
    ctx.restore();
    // clouds lit from below
    sunsetCloud(ctx, R, 180, 88, 180, 12, P, 0.2);
    sunsetCloud(ctx, R, 640, 70, 220, 12, P, 0.25);
    sunsetCloud(ctx, R, 300, 140, 160, 9, P, 0.6);
    sunsetCloud(ctx, R, 600, 132, 200, 10, P, 0.65);
    sunsetCloud(ctx, R, 860, 150, 170, 9, P, 0.4);
    // violet bars across the sun
    ctx.fillStyle = rgba('#8a3a6e', 0.45); ell(ctx, sx - 10, sy + 10, 90, 2.6); ctx.fill(); ell(ctx, sx + 20, sy + 22, 70, 2); ctx.fill();
    ctx.fillStyle = rgba('#ffd29a', 0.7); ell(ctx, sx - 10, sy + 12.5, 80, 1.1); ctx.fill();
    // horizon haze band
    ctx.fillStyle = lin(ctx, 0, A2.hy - 50, 0, A2.hy, [[0, 'rgba(255,214,160,0)'], [1, 'rgba(255,214,160,0.6)']]); ctx.fillRect(0, A2.hy - 50, W, 50);
    // far atolls with coral spires
    const atoll = (x, w, h, k) => {
      const col = mix(P.far, '#ffc898', k);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(x - w / 2, A2.hy + 1); ctx.quadraticCurveTo(x - w * 0.3, A2.hy - h, x, A2.hy - h); ctx.quadraticCurveTo(x + w * 0.3, A2.hy - h, x + w / 2, A2.hy + 1); ctx.closePath(); ctx.fill();
      for (let i = 0; i < w / 14; i++) {
        const px = x + R.r(-w * 0.4, w * 0.4), ph = R.r(6, 22) * (h / 10);
        ctx.beginPath(); ctx.moveTo(px - 2, A2.hy - h * 0.6); ctx.lineTo(px - 0.6, A2.hy - h * 0.6 - ph); ctx.lineTo(px + 0.6, A2.hy - h * 0.6 - ph); ctx.lineTo(px + 2, A2.hy - h * 0.6); ctx.fill();
        if (R() < 0.35) { ell(ctx, px, A2.hy - h * 0.6 - ph, 5 * (h / 10), 1.6 * (h / 10)); ctx.fill(); }
      }
    };
    atoll(110, 200, 9, 0.55); atoll(640, 140, 8, 0.5); atoll(820, 220, 12, 0.4); atoll(260, 90, 6, 0.6);
  }

  function a2Sea(ctx, R, P) {
    const hy = A2.hy;
    ctx.fillStyle = lin(ctx, 0, hy, 0, 330, [[0, P.sea0], [0.14, P.sea1], [0.42, P.sea2], [0.72, P.sea3], [1, P.shallow]]);
    ctx.fillRect(0, hy, W, 330 - hy);
    eglow(ctx, A2.sun[0], hy + 6, 260, 30, '#ffe0a0', 0.6);
    ctx.fillStyle = rgba('#fff4d0', 0.8); ctx.fillRect(0, hy, W, 1.2);
    waterStrokes(ctx, R, 950, hy + 2, 310, [['#ffd0a0', 0.4], ['#5a2a6a', 0.3], ['#ffe8c8', 0.3], ['#3a3a7a', 0.25]], (x, y) => y > a2Shore(x) - 3, 30);
    // glitter column under the sun
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 420; i++) {
      const k = Math.pow(R(), 1.1), y = hy + 2 + k * 95, spread = 10 + k * 70, x = A2.sun[0] + R.g() * spread;
      if (y > a2Shore(x) - 4) continue;
      const len = (3 + 14 * k) * R.r(0.4, 1);
      ctx.fillStyle = rgba(k < 0.3 ? '#fff4c8' : '#ffc08a', R.r(0.25, 0.75) * (1 - k * 0.5)); ctx.fillRect(x - len / 2, y, len, 0.8 + k * 1.4);
    }
    ctx.restore();
    // turquoise shallows over the reef edge
    ctx.fillStyle = lin(ctx, 0, 262, 0, 306, [[0, rgba(P.shallow, 0)], [1, rgba('#7fd8c4', 0.7)]]); ctx.fillRect(0, 262, W, 44);
  }

  function a2Fan(ctx, R, P) {
    const [bx, by] = A2.fan;
    const segs = [];
    const env = (a) => { const u = (a + Math.PI) / Math.PI; return 154 * (0.74 + 0.26 * Math.sin(u * Math.PI)) * (0.9 + 0.07 * Math.sin(u * 7 + 1) + 0.03 * Math.sin(u * 23)); };
    const grow = (x, y, ang, len, w, depth) => {
      let ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
      const dx = ex - bx, dy = (ey - by) * 1.12, d = Math.hypot(dx, dy), lim = env(Math.atan2(dy, dx));
      if (d > lim) { const f = lim / d; ex = bx + dx * f; ey = by + (dy * f) / 1.12; }
      segs.push([x, y, ex, ey, w]);
      if (depth > 0 && d < lim) {
        grow(ex, ey, ang - R.r(0.16, 0.34), len * R.r(0.78, 0.9), w * 0.74, depth - 1);
        grow(ex, ey, ang + R.r(0.16, 0.34), len * R.r(0.78, 0.9), w * 0.74, depth - 1);
      }
    };
    segs.push([bx, by + 4, bx, by - 18, 8]);
    [-2.45, -1.98, -1.57, -1.16, -0.7].forEach((a) => grow(bx + Math.cos(a) * 4, by - 18, a, 30, 5.2, 5));
    // lace net on a jittered polar grid
    const rings = [];
    for (let r = 24; r < 160; r += 8) {
      const ring = [], n = Math.round(r * 0.2) + 5;
      for (let i = 0; i <= n; i++) {
        const a = -Math.PI + 0.32 + (i / n) * (Math.PI - 0.64) + R.r(-0.03, 0.03), rr = r + R.r(-2.5, 2.5);
        if (rr > env(a) - 2) { ring.push(null); continue; }
        ring.push([bx + Math.cos(a) * rr, by - 16 + (Math.sin(a) * rr) / 1.12, a]);
      }
      rings.push(ring);
    }
    const net = [];
    rings.forEach((ring, j) => {
      ring.forEach((p, i) => {
        if (!p) return;
        const q = ring[i + 1];
        if (q && R() < 0.8) net.push([p[0], p[1], q[0], q[1]]);
        const nx = rings[j + 1];
        if (nx) {
          let best = null, bd = 1e9;
          for (const c of nx) if (c) { const d = Math.abs(c[2] - p[2]); if (d < bd) { bd = d; best = c; } }
          if (best && R() < 0.85) net.push([p[0], p[1], best[0], best[1]]);
        }
      });
    });
    const strokeAll = (list, col, add, mode) => {
      ctx.save(); if (mode) ctx.globalCompositeOperation = mode;
      ctx.strokeStyle = col;
      for (const s of list) { ctx.lineWidth = (s[4] || 1) + add; ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); ctx.stroke(); }
      ctx.restore();
    };
    // reflection of the fan in the sea
    ctx.save(); ctx.globalAlpha = 0.28;
    ctx.translate(0, by * 2 + 8); ctx.scale(1, -0.45);
    strokeAll(segs, P.fan, 0.6); strokeAll(net.map((n) => n.concat([1])), P.fan, 0);
    ctx.restore();
    // the reef islet at its foot
    ctx.fillStyle = lin(ctx, 0, by - 18, 0, by + 8, [[0, '#5a2a52'], [1, '#2e1638']]);
    ctx.beginPath(); ctx.moveTo(322, by + 6); ctx.bezierCurveTo(350, by - 10, 390, by - 20, 430, by - 18); ctx.bezierCurveTo(470, by - 20, 512, by - 12, 540, by + 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba('#ffb070', 0.8); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(340, by - 2); ctx.bezierCurveTo(370, by - 14, 400, by - 19, 430, by - 18); ctx.bezierCurveTo(462, by - 19, 495, by - 14, 520, by - 3); ctx.stroke();
    // small coral spires and mushroom corals on the islet
    for (let i = 0; i < 9; i++) {
      const x = R.r(345, 520), h = R.r(8, 24), w = R.r(2, 4), yb = by - 10 - Math.sin(((x - 322) / 218) * Math.PI) * 8;
      if (Math.abs(x - 430) < 18) continue;
      ctx.fillStyle = '#3a1a44'; ctx.beginPath(); ctx.moveTo(x - w, yb); ctx.lineTo(x - w * 0.3, yb - h); ctx.lineTo(x + w * 0.3, yb - h); ctx.lineTo(x + w, yb); ctx.fill();
      if (R() < 0.5) { ell(ctx, x, yb - h, w * 2.6, w * 0.9); ctx.fill(); ctx.strokeStyle = rgba('#ffb070', 0.7); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(x, yb - h, w * 2.6, w * 0.9, 0, Math.PI * 1.05, Math.PI * 1.7); ctx.stroke(); }
    }
    // the fan: warm bloom, dark lace core, glowing polyps
    strokeAll(segs, rgba(P.fanGlow, 0.13), 3.5, 'lighter');
    strokeAll(net.map((n) => n.concat([1])), rgba(P.fanGlow, 0.07), 2.5, 'lighter');
    strokeAll(net.map((n) => n.concat([1.25])), rgba(P.fan, 0.86), 0);
    strokeAll(segs, rgba('#4a1240', 0.96), 0.6);
    strokeAll(segs.filter((s) => s[4] > 1.6), rgba('#ff9a6a', 0.55), -1.2);
    // sunlight wrapping round the lace near the disc
    glow(ctx, A2.sun[0], A2.sun[1], 90, '#ffe0a0', 0.4);
    for (let i = 0; i < 130; i++) {
      const s = R.pick(segs), u = R();
      const x = s[0] + (s[2] - s[0]) * u, y = s[1] + (s[3] - s[1]) * u;
      if (y > by - 22) continue;
      ctx.fillStyle = rgba(R() < 0.5 ? P.polyp : '#ffb0c8', R.r(0.5, 1)); circ(ctx, x, y, R.r(0.7, 1.5)); ctx.fill();
    }
    A2D_TIPS.length = 0;
    for (const s of segs) if (s[4] < 1.4 && R() < 0.35) A2D_TIPS.push([s[2], s[3]]);
  }
  const A2D_TIPS = [];

  // tiered table-coral pagoda at the left
  function a2Pagoda(ctx, R, P) {
    const x0 = 92, base = 304;
    // reflection
    ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = '#3a1a48';
    for (let i = 0; i < 12; i++) ctx.fillRect(x0 - 60 + Math.sin(i * 1.3) * 6, base - 6 + i * 2, 120 - i * 8, 1.4);
    ctx.restore();
    // trunk
    ctx.fillStyle = lin(ctx, x0 - 16, 0, x0 + 16, 0, [[0, '#5a2a5a'], [0.6, '#8a4a7a'], [1, '#ffb08a']]);
    ctx.beginPath(); ctx.moveTo(x0 - 18, base); ctx.bezierCurveTo(x0 - 8, base - 60, x0 - 14, base - 120, x0 - 4, base - 186); ctx.lineTo(x0 + 6, base - 186);
    ctx.bezierCurveTo(x0 + 4, base - 120, x0 + 14, base - 60, x0 + 20, base); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(P.ink, 0.6); ctx.lineWidth = 1.2; ctx.stroke();
    const plates = [
      [x0 + 6, base - 34, 84, 13, P.coral[1]], [x0 - 10, base - 74, 68, 11, P.coral[0]], [x0 + 12, base - 112, 56, 9.5, P.coral[2]],
      [x0 - 4, base - 146, 42, 8, P.coral[3]], [x0 + 4, base - 172, 28, 6, P.coral[4]], [x0, base - 190, 15, 4, P.coral[5]],
    ];
    plates.forEach(([x, y, rx, ry, col], i) => {
      // underside with hanging polyp fringe
      ctx.fillStyle = mix(col, '#2a1030', 0.55); ell(ctx, x, y + ry * 0.5, rx * 0.96, ry * 0.9); ctx.fill();
      ctx.strokeStyle = rgba(mix(col, '#2a1030', 0.3), 0.9); ctx.lineWidth = 1.4;
      for (let k = 0; k < rx / 4; k++) { const fx = x - rx * 0.85 + k * 8 + R.r(-2, 2), fy = y + ry * 0.9 + Math.sin(k) * 1.5; ctx.beginPath(); ctx.moveTo(fx, fy - 2); ctx.lineTo(fx + R.r(-1, 1), fy + R.r(3, 7)); ctx.stroke(); }
      // the plate top: backlit, so the far rim glows
      ctx.fillStyle = lin(ctx, 0, y - ry, 0, y + ry, [[0, mix(col, '#ffe0b0', 0.6)], [0.45, col], [1, mix(col, '#3a1a3a', 0.4)]]);
      ell(ctx, x, y, rx, ry); ctx.fill();
      ctx.strokeStyle = rgba('#ffe0b0', 0.85); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      ctx.strokeStyle = rgba(P.ink, 0.6); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0.05 * Math.PI, 0.95 * Math.PI); ctx.stroke();
      // texture: radial ribs and polyp dots on top
      ctx.strokeStyle = rgba(mix(col, '#3a1a3a', 0.4), 0.35); ctx.lineWidth = 0.7;
      for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * rx * 0.9, y + Math.sin(a) * ry * 0.9); ctx.stroke(); }
      for (let k = 0; k < rx / 3; k++) { const a = R.r(0, TAU), rr = R.r(0.2, 0.9); ctx.fillStyle = rgba('#fff0d0', 0.6); circ(ctx, x + Math.cos(a) * rx * rr, y + Math.sin(a) * ry * rr, 0.8); ctx.fill(); }
      // residents on the plates
      if (i < 4) {
        const n = 3 - Math.floor(i / 2);
        for (let k = 0; k < n; k++) {
          const px = x + R.r(-rx * 0.6, rx * 0.6), py = y - ry * 0.2 + R.r(-2, 2);
          if (k % 2) anemone(ctx, R, px, py, 0.6, R.pick(P.coral), '#fff0c0');
          else staghorn(ctx, R, px, py, 0.5, R.pick(P.coral), 2, -Math.PI / 2 + R.r(-0.3, 0.3), 16, 4);
        }
      }
    });
    // a little sea-fan sprig and seaweed on the trunk
    seaweed(ctx, R, x0 - 14, base - 4, 46, '#3a7a5a', -0.4, 2.4);
    seaweed(ctx, R, x0 + 16, base - 2, 36, '#4a8a5a', 0.3, 2);
    // the base rocks in the shallows
    const rocks = [[x0 - 40, base + 2, 52, 14], [x0 + 44, base + 6, 48, 12], [x0 + 4, base + 10, 70, 10], [178, base + 10, 30, 8]];
    rocks.forEach(([x, y, rx, ry]) => {
      const pts = blobPts(R, x, y, rx, ry, 10, 0.12, true);
      smooth(ctx, pts, true);
      ctx.fillStyle = lin(ctx, 0, y - ry, 0, y + ry, [[0, '#b0708a'], [0.4, '#6a3a62'], [1, '#3a1e44']]); ctx.fill();
      ctx.strokeStyle = rgba(P.ink, 0.45); ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = rgba('#ffc89a', 0.5); ell(ctx, x - rx * 0.1, y - ry * 0.7, rx * 0.6, ry * 0.2); ctx.fill();
    });
    ctx.strokeStyle = rgba('#fff0e0', 0.7); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, base + 18); ctx.quadraticCurveTo(100, base + 24, 210, base + 16); ctx.stroke();
  }

  // 洛汐's field lab: a recycled ship pod on stilts
  function a2Lab(ctx, R, P) {
    const cx = 832, deck = 250, water = 292;
    // reflection
    ctx.save(); ctx.globalAlpha = 0.25;
    for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 3 ? '#3a1e4a' : '#ffb070'; ctx.fillRect(cx - 70 + Math.sin(i * 1.7) * 5, water + 2 + i * 2.2, 140 - i * 7, 1.4); }
    ctx.restore();
    // stilts with cross braces
    ctx.strokeStyle = P.woodD; ctx.lineWidth = 4;
    [-56, -20, 20, 56].forEach((dx) => { ctx.beginPath(); ctx.moveTo(cx + dx, deck); ctx.lineTo(cx + dx * 1.08, water + 4); ctx.stroke(); });
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx - 56, deck + 6); ctx.lineTo(cx - 20, water - 6); ctx.moveTo(cx - 20, deck + 6); ctx.lineTo(cx - 56, water - 6);
    ctx.moveTo(cx + 20, deck + 6); ctx.lineTo(cx + 56, water - 6); ctx.moveTo(cx + 56, deck + 6); ctx.lineTo(cx + 20, water - 6); ctx.stroke();
    ctx.strokeStyle = rgba('#ffd0a0', 0.6); ctx.lineWidth = 1;
    [-56, -20, 20, 56].forEach((dx) => { ctx.beginPath(); ctx.moveTo(cx + dx * 1.08 - 6, water + 4); ctx.quadraticCurveTo(cx + dx * 1.08, water + 2, cx + dx * 1.08 + 6, water + 4); ctx.stroke(); });
    // deck
    ctx.fillStyle = P.woodD; ctx.fillRect(cx - 74, deck - 2, 148, 8);
    ctx.fillStyle = lin(ctx, cx - 74, 0, cx + 74, 0, [[0, '#d88a6a'], [0.4, P.wood], [1, '#5a3444']]); ctx.fillRect(cx - 74, deck - 6, 148, 5);
    // railing with string lights
    ctx.strokeStyle = P.woodD; ctx.lineWidth = 1.4;
    for (let i = 0; i <= 8; i++) { const x = cx - 72 + i * 18; ctx.beginPath(); ctx.moveTo(x, deck - 6); ctx.lineTo(x, deck - 18); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx - 72, deck - 18); ctx.lineTo(cx + 72, deck - 18); ctx.stroke();
    ctx.strokeStyle = rgba('#3a2440', 0.7); ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(cx - 72, deck - 17); for (let i = 1; i <= 8; i++) ctx.quadraticCurveTo(cx - 72 + i * 18 - 9, deck - 12, cx - 72 + i * 18, deck - 17); ctx.stroke();
    A2LAB.lights.length = 0;
    for (let i = 0; i < 8; i++) { const x = cx - 63 + i * 18, y = deck - 13.5; ctx.fillStyle = ['#ffe08a', '#9ff4ff', '#ffb0d0'][i % 3]; circ(ctx, x, y, 1.6); ctx.fill(); A2LAB.lights.push([x, y, i % 3]); }
    // the pod: an old cockpit capsule, hull plates and portholes
    const py = deck - 50;
    ctx.fillStyle = lin(ctx, cx - 46, 0, cx + 46, 0, [[0, '#ffc8a0'], [0.25, P.hull], [0.75, P.hullD], [1, '#3a3458']]);
    ctx.beginPath(); ctx.moveTo(cx - 46, deck - 6); ctx.bezierCurveTo(cx - 50, py - 30, cx - 22, py - 46, cx, py - 46); ctx.bezierCurveTo(cx + 24, py - 46, cx + 50, py - 30, cx + 46, deck - 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(P.ink, 0.8); ctx.lineWidth = 1.4; ctx.stroke();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = rgba('#2a2a48', 0.45); ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.ellipse(cx, deck - 6, 46, 46 * (i / 4) + 14, 0, Math.PI, TAU); ctx.stroke(); }
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 18, deck - 6); ctx.quadraticCurveTo(cx + i * 14, py - 30, cx + i * 6, py - 46); ctx.stroke(); }
    ctx.fillStyle = rgba('#d4704a', 0.35); ell(ctx, cx + 22, py - 6, 10, 4, 0.4); ctx.fill(); ell(ctx, cx - 30, py + 22, 6, 3); ctx.fill();
    ctx.fillStyle = rgba('#ffd8b0', 0.5); ell(ctx, cx - 30, py - 26, 10, 18, 0.5); ctx.fill();
    ctx.restore();
    // porthole + door
    ctx.fillStyle = '#5a5470'; circ(ctx, cx - 14, py - 4, 13); ctx.fill();
    ctx.fillStyle = radg(ctx, cx - 14, py - 4, 11, [[0, '#fff6c8'], [1, '#ffaa50']]); circ(ctx, cx - 14, py - 4, 10.5); ctx.fill();
    ctx.strokeStyle = rgba(P.ink, 0.7); ctx.lineWidth = 1; circ(ctx, cx - 14, py - 4, 13); ctx.stroke();
    ctx.strokeStyle = rgba('#7a4a2a', 0.5); ctx.beginPath(); ctx.moveTo(cx - 24.5, py - 4); ctx.lineTo(cx - 3.5, py - 4); ctx.moveTo(cx - 14, py - 14.5); ctx.lineTo(cx - 14, py + 6.5); ctx.stroke();
    glow(ctx, cx - 14, py - 4, 40, '#ffc070', 0.35);
    ctx.fillStyle = '#3a3454'; ctx.beginPath(); ctx.moveTo(cx + 12, deck - 6); ctx.lineTo(cx + 12, py + 2); ctx.quadraticCurveTo(cx + 22, py - 8, cx + 32, py + 2); ctx.lineTo(cx + 32, deck - 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgba('#ffcf7a', 0.9); ctx.fillRect(cx + 15, py + 4, 14, 3);
    // antenna mast, wind turbine, solar sail
    ctx.strokeStyle = '#3a3454'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx + 6, py - 45); ctx.lineTo(cx + 8, 118); ctx.stroke();
    ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx + 2, 132); ctx.lineTo(cx + 14, 132); ctx.moveTo(cx + 3, 146); ctx.lineTo(cx + 13, 146); ctx.stroke();
    ctx.strokeStyle = rgba('#3a2440', 0.5); ctx.beginPath(); ctx.moveTo(cx + 8, 120); ctx.lineTo(cx + 70, deck - 18); ctx.moveTo(cx + 8, 120); ctx.lineTo(cx - 60, deck - 18); ctx.stroke();
    A2LAB.blink = [cx + 8, 116];
    const tx = cx - 34, ty = py - 40;
    ctx.strokeStyle = '#3a3454'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(tx, ty + 18); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.fillStyle = '#f2e6f4';
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + 0.4 + (i * TAU) / 3; ctx.save(); ctx.translate(tx, ty); ctx.rotate(a); ell(ctx, 7, 0, 7, 1.6); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = '#3a3454'; circ(ctx, tx, ty, 1.8); ctx.fill();
    ctx.save(); ctx.translate(cx + 40, py - 22); ctx.rotate(0.35);
    ctx.fillStyle = lin(ctx, 0, -10, 0, 10, [[0, '#6a8ad8'], [1, '#2a3a7a']]); ctx.fillRect(-2, -12, 22, 16);
    ctx.strokeStyle = rgba('#c8d8ff', 0.6); ctx.lineWidth = 0.6; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-2 + i * 5.5, -12); ctx.lineTo(-2 + i * 5.5, 4); ctx.stroke(); }
    ctx.restore();
    // ladder to the water and a moored kayak
    ctx.strokeStyle = P.woodD; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(cx - 84, deck); ctx.lineTo(cx - 88, water); ctx.moveTo(cx - 74, deck); ctx.lineTo(cx - 78, water); ctx.stroke();
    for (let i = 1; i < 6; i++) { const y = deck + i * 7; ctx.beginPath(); ctx.moveTo(cx - 84 - i * 0.6, y); ctx.lineTo(cx - 74 - i * 0.6, y); ctx.stroke(); }
    ctx.fillStyle = '#ffb04a'; ctx.beginPath(); ctx.moveTo(cx - 132, water + 2); ctx.quadraticCurveTo(cx - 108, water + 9, cx - 84, water + 1); ctx.quadraticCurveTo(cx - 108, water - 3, cx - 132, water + 2); ctx.fill();
    ctx.strokeStyle = rgba(P.ink, 0.6); ctx.lineWidth = 0.8; ctx.stroke();
    ctx.fillStyle = '#3a2440'; ell(ctx, cx - 108, water + 1, 6, 1.6); ctx.fill();
    ctx.strokeStyle = rgba('#fff0e0', 0.6); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx - 136, water + 5); ctx.quadraticCurveTo(cx - 108, water + 11, cx - 80, water + 4); ctx.stroke();
    // a buoy with a sensor
    ctx.fillStyle = '#ff6a5a'; ctx.beginPath(); ctx.moveTo(cx + 92, water - 2); ctx.lineTo(cx + 88, water - 16); ctx.lineTo(cx + 96, water - 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff0e0'; ctx.fillRect(cx + 88, water - 10, 8, 2.5);
    ctx.strokeStyle = '#3a2440'; ctx.beginPath(); ctx.moveTo(cx + 92, water - 16); ctx.lineTo(cx + 92, water - 24); ctx.stroke();
    A2LAB.buoy = [cx + 92, water - 25];
  }
  const A2LAB = { lights: [], blink: [0, 0], buoy: [0, 0] };

  function a2Ground(ctx, R, P) {
    const top = (x) => a2Shore(x);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 8) ctx.lineTo(x, top(x)); ctx.lineTo(W, H); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, 294, 0, H, [[0, P.sand0], [0.12, mix(P.sand0, P.sand1, 0.7)], [0.45, P.sand1], [1, P.sand2]]);
    ctx.fill(); ctx.clip();
    // the sunset's warm path across the wet reef flat, cool shade at the sides
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = radg(ctx, A2.sun[0], 300, 340, [[0, 'rgba(255,150,90,0.22)'], [1, 'rgba(255,150,90,0)']]); ctx.fillRect(0, 290, W, 310);
    ctx.restore();
    ctx.fillStyle = lin(ctx, 0, 0, W, 0, [[0, 'rgba(90,50,120,0.16)'], [0.3, 'rgba(90,50,120,0)'], [0.7, 'rgba(90,50,120,0)'], [1, 'rgba(90,50,120,0.2)']]); ctx.fillRect(0, 290, W, 310);
    // wet band
    ctx.beginPath(); ctx.moveTo(0, top(0)); for (let x = 0; x <= W; x += 8) ctx.lineTo(x, top(x)); for (let x = W; x >= 0; x -= 8) ctx.lineTo(x, top(x) + 14 + 6 * Math.sin(x * 0.023)); ctx.closePath();
    ctx.fillStyle = rgba(P.wet, 0.4); ctx.fill();
    for (let i = 0; i < 120; i++) { const x = R.r(0, W), y = top(x) + R.r(2, 14); ctx.fillStyle = rgba(R() < 0.5 ? '#ffc8a0' : '#c8a0e0', R.r(0.15, 0.4)); ctx.fillRect(x, y, R.r(6, 26), R.r(0.8, 1.5)); }
    // coral-sand texture: ripples and grains
    for (let i = 0; i < 220; i++) {
      const x = R.r(-10, W), y = R.r(top(x) + 18, H), k = (y - 300) / 300, L = R.r(8, 20) * (0.6 + k);
      ctx.strokeStyle = rgba('#b07a6a', 0.12); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + L / 2, y - 2.5, x + L, y); ctx.stroke();
      ctx.strokeStyle = rgba('#fff0e0', 0.16); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - 1.3); ctx.quadraticCurveTo(x + L / 2, y - 3.8, x + L, y - 1.3); ctx.stroke();
    }
    speckle(ctx, R, 3000, 0, 296, W, H, [['#fff4ea', 0.5], ['#a86a6a', 0.3], ['#ff9a8a', 0.3], ['#ffffff', 0.35], ['#8a5a7a', 0.25]], 1.4, (x, y) => y > top(x) + 3);
    // coral rubble near the waterline
    for (let i = 0; i < 70; i++) {
      const x = R.r(200, 940), y = top(x) + R.r(8, 30);
      if (x > 730 && x < 930) continue;
      ctx.fillStyle = rgba(R.pick(['#f6dccc', '#e8b0a8', '#d8a0c0', '#ffd8b0']), 0.85);
      ctx.save(); ctx.translate(x, y); ctx.rotate(R.r(-1, 1)); ctx.fillRect(-R.r(2, 5), -1, R.r(4, 10), R.r(1.5, 2.5)); ctx.restore();
    }
    ctx.restore();
    // foam lace on the reef edge
    ctx.save();
    for (let pass = 0; pass < 3; pass++) {
      ctx.strokeStyle = rgba(pass ? '#ffe8d8' : '#fff6ee', [0.85, 0.5, 0.3][pass]); ctx.lineWidth = [2.4, 1.5, 1.1][pass];
      ctx.beginPath();
      for (let x = 196; x <= W; x += 6) { const y = top(x) - pass * 6 + Math.sin(x * 0.08 + pass) * 1.2; if (pass && R() < 0.14) { ctx.moveTo(x, y); continue; } x === 196 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.restore();
    // lagoon pools
    A2POOLS.forEach((p) => lagoonPool(ctx, R, p[0], p[1], p[2], p[3], P));
    // flat coral stepping slabs from portal to portal
    const path = [[52, 462], [160, 452], [300, 440], [420, 458], [560, 452], [680, 438], [800, 446], [928, 456]];
    const pts = [];
    for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < 1; k += 0.25) pts.push([path[i][0] + (path[i + 1][0] - path[i][0]) * k, path[i][1] + (path[i + 1][1] - path[i][1]) * k]);
    pts.forEach((p, i) => {
      const x = p[0] + R.r(-5, 5), y = p[1] + (i % 2 ? 6 : -6) + R.r(-2, 2), rx = R.r(10, 15), ry = R.r(3.8, 5);
      shadow(ctx, x - 2, y + 3, rx + 4, ry + 1.5, 0.2, '#5a2a4a');
      const sp = blobPts(R, x, y, rx, ry, 9, 0.12, false);
      smooth(ctx, sp.map((q) => [q[0], q[1] + 2.2]), true); ctx.fillStyle = rgba(P.slabD, 0.8); ctx.fill();
      smooth(ctx, sp, true); ctx.fillStyle = lin(ctx, 0, y - ry, 0, y + ry, [[0, '#f8dccb'], [1, '#e6bca6']]); ctx.fill();
      ctx.fillStyle = rgba('#c8907a', 0.5); for (let k = 0; k < 4; k++) { circ(ctx, x + R.r(-rx, rx) * 0.6, y + R.r(-ry, ry) * 0.5, R.r(0.6, 1.3)); ctx.fill(); }
    });
    // low reef life, mostly toward the edges and around the pools
    const spots = [
      ['brain', 122, 330, 18, 9, P.coral[2]], ['brain', 600, 330, 14, 7, P.coral[1]], ['brain', 960 - 60, 352, 16, 8, P.coral[0]],
      ['anem', 312, 372, 0.8, P.coral[4]], ['anem', 640, 366, 0.7, P.coral[5]], ['anem', 548, 512, 0.8, P.coral[0]], ['anem', 160, 586, 1, P.coral[1]],
      ['urch', 268, 384, 0.8], ['urch', 750, 372, 0.7], ['urch', 380, 528, 0.8], ['urch', 920, 520, 0.9],
      ['stag', 152, 360, 0.55, P.coral[0]], ['stag', 764, 358, 0.5, P.coral[3]], ['stag', 410, 504, 0.5, P.coral[2]],
      ['clam', 712, 560, 0.9], ['star', 498, 382, 0.8, '#ff7a6a'], ['star', 266, 520, 0.9, '#ffb04a'], ['star', 840, 470, 0.8, '#ff8fc0'],
    ];
    spots.sort((a, b) => a[2] - b[2]).forEach((s) => {
      if (s[0] === 'brain') brainCoral(ctx, R, s[1], s[2], s[3], s[4], s[5]);
      else if (s[0] === 'anem') anemone(ctx, R, s[1], s[2], s[3], s[4], '#fff0c0');
      else if (s[0] === 'urch') urchin(ctx, s[1], s[2], s[3]);
      else if (s[0] === 'stag') { shadow(ctx, s[1], s[2] + 1, 14, 3.5, 0.3, '#3a1a3a'); for (let k = -1; k <= 1; k++) staghorn(ctx, R, s[1] + k * 4, s[2], s[3], s[4], 2, -Math.PI / 2 + k * 0.5, 20, 4.5); }
      else if (s[0] === 'clam') giantClam(ctx, R, s[1], s[2], s[3]);
      else if (s[0] === 'star') starfish(ctx, s[1], s[2], s[3], s[4], R.r(0, 1));
    });
    // sparse shells on the open sand (kept quiet in the walk band)
    for (let i = 0; i < 60; i++) {
      const x = R.r(10, 950), y = R.r(320, 595), band = y > 360 && y < 545 && x > 150 && x < 820;
      if (R() > (band ? 0.18 : 0.6)) continue;
      if (A2POOLS.some((p) => ((x - p[0]) / (p[2] + 6)) ** 2 + ((y - p[1]) / (p[3] + 5)) ** 2 < 1)) continue;
      const s = 0.7 + (y - 300) / 380;
      if (R() < 0.5) scallop(ctx, x, y, s * 0.75, R.pick(['#fbe6d2', '#ffd0c8', '#f0c8e8', '#ffe8c0']), R.r(-0.6, 0.6), -1);
      else spiralShell(ctx, x, y, s * 0.75, R.pick(['#fbe6d2', '#ffd0c8', '#f6d8b0']), R.r(-0.5, 0.5));
    }
  }

  function a2Foreground(ctx, R, P) {
    // bottom-left: staghorn thicket in a shallow puddle
    ctx.fillStyle = rgba('#3fa8a8', 0.5); ell(ctx, 50, 596, 110, 26); ctx.fill();
    ctx.fillStyle = rgba('#9fe6d6', 0.35); ell(ctx, 60, 590, 80, 12); ctx.fill();
    const cols = [P.coral[2], P.coral[0], P.coral[4], P.coral[1]];
    [[14, 606, 1.15], [56, 612, 1.1], [100, 610, 0.8], [-8, 590, 1]].forEach(([x, y, s], i) => {
      for (let k = -2; k <= 2; k++) staghorn(ctx, R, x + k * 5, y, s, cols[i], 3, -Math.PI / 2 + k * 0.38 + R.r(-0.1, 0.1), 21, 6);
    });
    anemone(ctx, R, 128, 592, 1.3, P.coral[3], '#ffffff');
    // bottom-right: brain-coral boulder with a sea-fan sprig and a giant clam
    brainCoral(ctx, R, 918, 604, 74, 40, '#c46aa0');
    brainCoral(ctx, R, 850, 606, 34, 18, '#ff9a6a');
    ctx.save(); ctx.strokeStyle = rgba('#7a2a6a', 0.9); ctx.lineWidth = 1.1;
    const fx = 940, fy = 560;
    for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 - 0.9 + i * 0.26; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.quadraticCurveTo(fx + Math.cos(a) * 18, fy + Math.sin(a) * 22, fx + Math.cos(a) * 34, fy + Math.sin(a) * 40); ctx.stroke(); }
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(fx, fy, 10 + i * 5, -Math.PI / 2 - 0.9, -Math.PI / 2 + 0.95); ctx.stroke(); }
    ctx.restore();
    giantClam(ctx, R, 880, 586, 0.85);
  }

  G.BACKDROP_ART.ocean_1 = {
    paint(ctx, rnd) {
      RND = rnd;
      const R = mkR(20237), P = A2.P;
      a2Sky(ctx, R, P);
      a2Sea(ctx, R, P);
      a2Fan(ctx, R, P);
      a2Pagoda(ctx, R, P);
      a2Lab(ctx, R, P);
      a2Ground(ctx, R, P);
      a2Foreground(ctx, R, P);
      ctx.save(); ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle = radg(ctx, A2.sun[0], A2.sun[1], 900, [[0, 'rgba(255,190,120,0.55)'], [0.5, 'rgba(255,150,120,0.15)'], [1, 'rgba(70,40,130,0.5)']]); ctx.fillRect(0, 0, W, H);
      ctx.restore();
      vignette(ctx, '#2a1440', 0.4);
    },
    live(ctx, t, rnd) {
      RND = rnd;
      const D = a2Live();
      // sea shimmer, warmer near the sun column
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass ? 'rgba(255,226,180,0.5)' : 'rgba(70,30,90,0.25)'; ctx.lineWidth = pass ? 1.2 : 1.5;
        ctx.beginPath();
        for (let i = pass; i < D.dash.length; i += 2) {
          const d = D.dash[i], ph = t * d.sp + d.ph, a = Math.sin(ph);
          if (a < 0.1) continue;
          const x = d.x + Math.sin(ph * 0.5) * 5, w = d.w * a;
          ctx.moveTo(x - w, d.y); ctx.quadraticCurveTo(x, d.y - 1.4, x + w, d.y);
        }
        ctx.stroke();
      }
      for (const g of D.glit) { const a = Math.sin(t * g.sp + g.ph); if (a > 0.5) sparkle(ctx, g.x, g.y, 2 + 5 * (a - 0.5), '#fff4d0', (a - 0.5) * 1.8); }
      // polyps twinkling on the sea fan
      for (const p of D.tips) { const a = Math.sin(t * p[2] + p[3]); if (a > 0.7) glow(ctx, p[0], p[1], 6, '#ffe08a', (a - 0.7) * 2.2); }
      // caustics dancing in the lagoon pools
      ctx.lineWidth = 1.1;
      A2POOLS.forEach((p, j) => {
        ctx.save(); ell(ctx, p[0], p[1], p[2] * 0.96, p[3] * 0.9); ctx.clip();
        ctx.strokeStyle = 'rgba(235,255,250,0.32)';
        ctx.beginPath();
        const n = Math.round(p[2] / 12);
        for (let i = 0; i < n; i++) {
          const u = i / n, x = p[0] - p[2] + u * p[2] * 2 + Math.sin(t * 0.9 + i * 2.1 + j) * 8, y = p[1] + Math.sin(i * 1.7 + j) * p[3] * 0.6 + Math.cos(t * 1.1 + i) * 2;
          ctx.moveTo(x - 8, y); ctx.quadraticCurveTo(x, y - 3 - Math.sin(t * 2 + i) * 2, x + 8, y + 1);
        }
        ctx.stroke();
        ctx.restore();
      });
      // warm bubbles rising in 浪花's pool and from the corals
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (const b of D.bub) {
        const k = ((t * b.sp + b.ph) % 1), x = b.x + Math.sin(t * 3 + b.ph * 7) * 2, y = b.y - k * b.h;
        ctx.moveTo(x + b.r, y); ctx.arc(x, y, b.r * (0.6 + k * 0.6), 0, TAU);
      }
      ctx.stroke();
      // a fish leaps out of the sea now and then
      const cyc = t % 7, fi = Math.floor(t / 7) % D.fish.length;
      if (cyc < 1.2) {
        const f = D.fish[fi], u = cyc / 1.2, x = f[0] + u * 34, y = f[1] - Math.sin(u * Math.PI) * 22;
        ctx.save(); ctx.translate(x, y); ctx.rotate(-Math.cos(u * Math.PI) * 0.9);
        ctx.fillStyle = '#ffd29a'; ell(ctx, 0, 0, 6, 2.4); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-9, -3); ctx.lineTo(-9, 3); ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = rgba('#fff0d8', 0.6 * (1 - u)); ctx.lineWidth = 1;
        ell(ctx, f[0], f[1] + 1, 4 + u * 10, 1 + u * 2.4); ctx.stroke(); ell(ctx, f[0] + 34, f[1] + 1, 2 + u * 8, 0.6 + u * 2); ctx.stroke();
      }
      // birds heading home
      ctx.strokeStyle = 'rgba(50,20,60,0.75)'; ctx.lineWidth = 1.5;
      for (const g of D.birds) {
        const x = W + 60 - ((g.x + t * g.sp) % 1100), y = g.y + Math.sin(t * 0.5 + g.ph) * 6, f = Math.sin(t * g.fl + g.ph) * 3;
        ctx.beginPath(); ctx.moveTo(x - 7 * g.s, y - f * g.s); ctx.quadraticCurveTo(x - 3 * g.s, y - 3.5 * g.s, x, y); ctx.quadraticCurveTo(x + 3 * g.s, y - 3.5 * g.s, x + 7 * g.s, y - f * g.s); ctx.stroke();
      }
      // lab lights
      A2LAB.lights.forEach((l, i) => glow(ctx, l[0], l[1], 7, ['#ffe08a', '#9ff4ff', '#ffb0d0'][l[2]], 0.35 + 0.25 * Math.sin(t * 3 + i)));
      if ((t % 1.6) < 0.5) glow(ctx, A2LAB.blink[0], A2LAB.blink[1], 12, '#ff5a5a', 0.9);
      if (((t + 0.8) % 2.4) < 0.4) glow(ctx, A2LAB.buoy[0], A2LAB.buoy[1], 9, '#9ff4ff', 0.8);
      // the reef-edge wash
      const wash = Math.sin(t * 0.65) * 0.5 + 0.5;
      ctx.strokeStyle = rgba('#fff4ea', 0.3 + 0.4 * (1 - wash)); ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 200; x <= W; x += 12) { const y = a2Shore(x) + 2 + wash * 8 + Math.sin(x * 0.05 + t * 1.4) * 1.3; x === 200 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke();
      // drifting glow-plankton over the shallows
      for (const m of D.motes) {
        const x = (m.x + t * m.sp) % W, y = m.y + Math.sin(t * 0.8 + m.ph) * 3, a = 0.5 + 0.5 * Math.sin(t * 2 + m.ph);
        ctx.fillStyle = rgba(m.c, 0.35 + 0.5 * a); circ(ctx, x, y, 1.2); ctx.fill();
      }
    },
  };
  let A2D = null;
  function a2Live() {
    if (A2D) return A2D;
    const R = mkR(20263), D = { dash: [], glit: [], tips: [], bub: [], fish: [], birds: [], motes: [] };
    while (D.dash.length < 56) {
      const k = Math.pow(R(), 1.3), y = A2.hy + 4 + k * 82, x = R.r(0, W);
      if (a2Blocked(x - 10, y) || a2Blocked(x + 10, y)) continue;
      D.dash.push({ x, y, w: 3 + 12 * k, sp: R.r(1, 2.2), ph: R.r(0, TAU) });
    }
    while (D.glit.length < 16) {
      const k = Math.pow(R(), 1.1), y = A2.hy + 3 + k * 80, x = A2.sun[0] + R.g() * (10 + k * 60);
      if (a2Blocked(x, y)) continue;
      D.glit.push({ x, y, sp: R.r(2, 4), ph: R.r(0, TAU) });
    }
    for (let i = 0; i < Math.min(24, A2D_TIPS.length); i++) { const p = A2D_TIPS[Math.floor(R() * A2D_TIPS.length)]; D.tips.push([p[0], p[1], R.r(1.5, 3), R.r(0, TAU)]); }
    const pool = A2POOLS[0];
    for (let i = 0; i < 10; i++) D.bub.push({ x: pool[0] + R.r(-pool[2] * 0.6, pool[2] * 0.6), y: pool[1] + R.r(-3, 6), h: R.r(14, 30), r: R.r(1.2, 2.6), sp: R.r(0.3, 0.7), ph: R.r(0, 1) });
    for (const p of [[600, 330], [900, 352], [122, 330], [548, 512]]) for (let i = 0; i < 2; i++) D.bub.push({ x: p[0] + R.r(-6, 6), y: p[1] - 8, h: R.r(16, 26), r: R.r(1, 1.8), sp: R.r(0.3, 0.6), ph: R.r(0, 1) });
    for (let i = 0; i < 5; i++) { let x, y; do { x = R.r(220, 700); y = R.r(240, 280); } while (a2Blocked(x, y) || a2Blocked(x + 34, y)); D.fish.push([x, y]); }
    for (let i = 0; i < 5; i++) D.birds.push({ x: R.r(0, 1100), y: R.r(60, 150), sp: R.r(16, 26), s: R.r(0.7, 1.1), ph: R.r(0, TAU), fl: R.r(3, 5) });
    for (let i = 0; i < 14; i++) D.motes.push({ x: R.r(0, W), y: R.r(276, 300), sp: R.r(3, 8), ph: R.r(0, TAU), c: R.pick(['#9ff4ff', '#ffe08a', '#ffb0d0']) });
    A2D = D;
    return D;
  }

  // ========================================================== ocean_2 深蓝海沟
  // Night. A rift of the deep trench glows cyan under the sea; the giant stone ring 歌者之环 stands over it, framing the
  // guardian's rune dais, flanked by hollow organ-pipe spires that sing when the swell runs through them. Far left, the
  // keeper 海伯's lighthouse on its rock. The shore is a moonlit basalt shelf with glowing algae and plankton pools.
  const A3 = {
    hy: 206, moon: [244, 108], ring: [720, 236, 104, 82], dais: [720, 442, 166, 46], lamp: [88, 128],
    P: {
      sky: [[0, '#040820'], [0.38, '#0a1440'], [0.7, '#173a76'], [1, '#3482b0']],
      sea0: '#1c4a7c', sea1: '#10294e', sea2: '#0b1c3c', sea3: '#14365a',
      glow: '#5ff0ff', glow2: '#9a8aff', glow3: '#7affc8', warm: '#ffe6a0',
      stone: '#273062', stoneL: '#8a9ad0', stoneD: '#10142e',
      g0: '#4c5688', g1: '#3c4474', g2: '#2e3460', ink: '#0c1030',
    },
  };
  const a3Shore = (x) => 304 + 5 * Math.sin(x * 0.012 + 2.2) + 3 * Math.sin(x * 0.031 + 0.7);
  const A3PIPES = [
    { x: 570, y: 254, h: 182, r: 15, back: true }, { x: 870, y: 254, h: 196, r: 16, back: true },
    { x: 526, y: 264, h: 126, r: 12 }, { x: 916, y: 263, h: 142, r: 13 },
    { x: 598, y: 272, h: 92, r: 10 }, { x: 842, y: 270, h: 98, r: 10.5 }, { x: 954, y: 274, h: 80, r: 9.5 },
  ];
  const A3POOLS = [[120, 522, 36, 9], [424, 362, 46, 10], [612, 562, 40, 9], [884, 376, 32, 8]];
  const A3STUMPS = [];
  const a3TrenchY = (x) => 262 + Math.sin((x - 330) * 0.006) * 6;
  const a3TrenchW = (x) => { const u = (x - 330) / 630; return u < 0 || u > 1 ? 0 : Math.sin(u * Math.PI) * 22 * (0.7 + 0.3 * Math.sin(u * 9)); };
  function a3Blocked(x, y) {
    if (y > a3Shore(x) - 5) return true;
    if (x < 180 && y > 96) return true; // lighthouse rock
    for (const p of A3PIPES) if (Math.abs(x - p.x) < p.r + 6 && y < p.y + 6) return true;
    const d = Math.hypot(x - A3.ring[0], y - A3.ring[1]);
    return d < A3.ring[2] + 6 && d > A3.ring[3] - 6;
  }

  function aurora(ctx, R, pts, h, colA, colB) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let x = pts[0][0]; x <= pts[pts.length - 1][0]; x += 2.5) {
      let y = pts[0][1];
      for (let i = 0; i < pts.length - 1; i++) if (x >= pts[i][0] && x <= pts[i + 1][0]) { const u = (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0]); y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * (0.5 - 0.5 * Math.cos(u * Math.PI)); }
      const hh = h * (0.55 + 0.45 * Math.sin(x * 0.031) * Math.sin(x * 0.011 + 1)) + 10;
      const a = 0.05 + 0.06 * (0.5 + 0.5 * Math.sin(x * 0.07 + R() * 0.6));
      ctx.strokeStyle = lin(ctx, 0, y, 0, y - hh, [[0, rgba(colA, a * 1.6)], [0.35, rgba(colA, a)], [1, rgba(colB, 0)]]);
      ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x, y - hh); ctx.stroke();
    }
    ctx.restore();
  }
  function pipeSpire(ctx, R, p, P) {
    const { x, y, h, r } = p, top = y - h, rt = r * 0.82;
    ctx.save(); ctx.globalAlpha = 0.22;
    for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 4 === 1 ? P.glow : '#2a3a70'; ctx.fillRect(x - r + Math.sin(i * 1.9) * 2, y + 2 + i * 2.6, r * 2 - i * 0.6, 1.3); }
    ctx.restore();
    // cylinder body, moonlit from the upper left
    ctx.fillStyle = lin(ctx, x - r, 0, x + r, 0, [[0, '#9aaae0'], [0.1, '#5a68a0'], [0.32, P.stone], [0.8, mix(P.stone, P.stoneD, 0.6)], [0.94, P.stoneD], [1, '#2a4a7a']]);
    ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x - rt, top); ctx.lineTo(x + rt, top); ctx.lineTo(x + r, y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(P.ink, 0.8); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = rgba(P.stoneD, 0.55); ctx.lineWidth = 0.8;
    for (let yy = y - 10; yy > top + 6; yy -= 12 + (r % 3)) { const k = (y - yy) / h, rr = r + (rt - r) * k; ctx.beginPath(); ctx.moveTo(x - rr, yy); ctx.quadraticCurveTo(x, yy - 2, x + rr, yy); ctx.stroke(); }
    for (const b of [0.28, 0.62]) {
      const yy = y - h * b, rr = r + (rt - r) * b;
      ctx.strokeStyle = rgba(P.glow, 0.85); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - rr, yy); ctx.quadraticCurveTo(x, yy - 2.5, x + rr, yy); ctx.stroke();
      eglow(ctx, x, yy - 1, rr * 2, 6, P.glow, 0.35);
    }
    for (let i = 0; i < 3; i++) {
      const yy = y - h * (0.42 + i * 0.12) + 2, hx = x - r * 0.15;
      ctx.fillStyle = '#060a20'; ell(ctx, hx, yy, r * 0.22, r * 0.34); ctx.fill();
      ctx.fillStyle = rgba(P.glow, 0.6); ell(ctx, hx + r * 0.05, yy + r * 0.08, r * 0.1, r * 0.16); ctx.fill();
    }
    ctx.fillStyle = P.stoneL; ell(ctx, x, top, rt + 1.5, rt * 0.34 + 1); ctx.fill();
    ctx.fillStyle = radg(ctx, x, top, rt, [[0, '#d8ffff'], [0.4, P.glow], [1, '#0a2050']]); ell(ctx, x, top, rt - 1, rt * 0.3); ctx.fill();
    glow(ctx, x, top - 4, rt * 3.2, P.glow, 0.4);
    for (let i = 0; i < 10; i++) {
      const bx = x + R.r(-r, r), by = y - R.r(0, 16);
      ctx.fillStyle = rgba(R.pick(['#9a7ae8', '#5fd0d0', '#d07ad8', '#c8d0f0']), 0.8); circ(ctx, bx, by, R.r(1, 2.6)); ctx.fill();
    }
    ctx.strokeStyle = rgba('#a8e8ff', 0.7); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - r - 5, y + 1); ctx.quadraticCurveTo(x, y + 4, x + r + 5, y + 1); ctx.stroke();
  }
  function stoneRing(ctx, R, P) {
    const [cx, cy, r0, r1] = A3.ring, water = 282;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, water); ctx.clip();
    // inner side face (the ring's depth), then the carved band
    ctx.beginPath(); ctx.arc(cx + 6, cy + 3, r1, 0, TAU); ctx.arc(cx, cy, r1, 0, TAU, true);
    ctx.fillStyle = P.stoneD; ctx.fill('evenodd');
    ctx.beginPath(); ctx.arc(cx, cy, r0, 0, TAU); ctx.arc(cx + 6, cy + 3, r1, 0, TAU, true);
    ctx.fillStyle = lin(ctx, cx - r0, cy - r0, cx + r0, cy + r0, [[0, '#6a78b4'], [0.3, '#36407a'], [0.6, P.stone], [1, P.stoneD]]);
    ctx.fill('evenodd');
    ctx.strokeStyle = rgba(P.ink, 0.55); ctx.lineWidth = 1.1;
    for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU + 0.07; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (r1 + 2), cy + Math.sin(a) * (r1 + 2)); ctx.lineTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.stroke(); }
    ctx.strokeStyle = rgba(P.stoneD, 0.8); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(cx + 2, cy + 1, (r0 + r1) / 2 + 1, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgba(P.glow, 0.75); ctx.lineWidth = 1;
    for (let i = 0; i < 22; i++) {
      const a = ((i + 0.5) / 22) * TAU + 0.07, rr = (r0 + r1) / 2 + 1, gx = cx + 2 + Math.cos(a) * rr, gy = cy + 1 + Math.sin(a) * rr;
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(a + Math.PI / 2);
      const k = i % 4;
      ctx.beginPath();
      if (k === 0) { ctx.arc(0, 0, 3, 0, TAU); ctx.moveTo(-1, 0); ctx.lineTo(1, 0); }
      else if (k === 1) { ctx.moveTo(-4, 1.5); ctx.quadraticCurveTo(-2, -2.5, 0, 1.5); ctx.quadraticCurveTo(2, -2.5, 4, 1.5); }
      else if (k === 2) { ctx.moveTo(0, -3); ctx.lineTo(0, 3); ctx.moveTo(-3, 0); ctx.lineTo(3, -1); }
      else { ctx.moveTo(-3, -2); ctx.lineTo(0, 2); ctx.lineTo(3, -2); }
      ctx.stroke(); ctx.restore();
      if (i % 2 === 0) glow(ctx, gx, gy, 9, P.glow, 0.35);
    }
    ctx.strokeStyle = rgba('#d8e4ff', 0.55); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(cx, cy, r0 - 1, Math.PI * 0.95, Math.PI * 1.6); ctx.stroke();
    ctx.strokeStyle = rgba(P.ink, 0.8); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, cy, r0, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 6, cy + 3, r1, 0, TAU); ctx.stroke();
    // the rift's light catches the inner edge
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rgba(P.glow, 0.45); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx + 4, cy + 2, r1 - 1.5, -0.1 * Math.PI, 1.1 * Math.PI); ctx.stroke();
    ctx.strokeStyle = rgba(P.glow, 0.12); ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx + 4, cy + 2, r1 - 3, 0, Math.PI); ctx.stroke();
    ctx.restore();
    for (let i = 0; i < 26; i++) {
      const a = R.r(-0.2, 0.25) * Math.PI + (R() < 0.5 ? 0 : Math.PI * 0.95), rr = R.r(r1 + 2, r0 - 2);
      const gx = cx + Math.cos(a) * rr, gy = cy + Math.sin(a) * rr;
      if (gy < cy) continue;
      ctx.fillStyle = rgba(R.pick(['#9a7ae8', '#5fd0d0', '#7affc8']), 0.85); circ(ctx, gx, gy, R.r(1, 2.2)); ctx.fill();
    }
    ctx.strokeStyle = rgba('#2f6a5a', 0.9); ctx.lineWidth = 1.6;
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (1.12 + i * 0.09), gx = cx + Math.cos(a) * (r1 + 3), gy = cy + Math.sin(a) * (r1 + 3);
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + 3, gy + 10, gx + R.r(-2, 2), gy + R.r(14, 26)); ctx.stroke();
    }
    // keystone crest: a carved shell-and-wave emblem
    const kx = cx, ky = cy - (r0 + r1) / 2 - 1;
    ctx.fillStyle = P.stoneL; ctx.beginPath(); ctx.moveTo(kx - 13, ky + 10); ctx.lineTo(kx - 9, ky - 14); ctx.quadraticCurveTo(kx, ky - 22, kx + 9, ky - 14); ctx.lineTo(kx + 13, ky + 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(P.ink, 0.8); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = P.glow; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(kx, ky - 2, 6, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(kx - 6, ky + 5); ctx.quadraticCurveTo(kx - 3, ky + 1, kx, ky + 5); ctx.quadraticCurveTo(kx + 3, ky + 1, kx + 6, ky + 5); ctx.stroke();
    glow(ctx, kx, ky, 26, P.glow, 0.45);
    ctx.restore();
    const dx = Math.sqrt(Math.max(0, r0 * r0 - (water - cy) ** 2)), dx1 = Math.sqrt(Math.max(0, r1 * r1 - (water - cy - 3) ** 2));
    ctx.strokeStyle = rgba('#bfe8ff', 0.7); ctx.lineWidth = 1.4;
    for (const s of [-1, 1]) { const x0 = cx + s * dx1 + (s > 0 ? 6 : 0), x1 = cx + s * dx; ctx.beginPath(); ctx.moveTo(Math.min(x0, x1) - 5, water + 1); ctx.quadraticCurveTo((x0 + x1) / 2, water + 4, Math.max(x0, x1) + 5, water + 1); ctx.stroke(); }
  }

  function a3Sky(ctx, R, P) {
    sky(ctx, P.sky, A3.hy);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 60; i++) {
      const u = R(), x = 330 + u * 660, y = 40 + u * 90 + R.g() * 26;
      ctx.fillStyle = rgba(R() < 0.5 ? '#6a7aff' : '#5ad8e8', R.r(0.015, 0.04)); ell(ctx, x, y, R.r(20, 60), R.r(8, 20), 0.15); ctx.fill();
    }
    ctx.restore();
    for (let i = 0; i < 520; i++) {
      const x = R.r(0, W), y = Math.pow(R(), 1.3) * (A3.hy - 20), b = R();
      ctx.fillStyle = rgba(b < 0.8 ? '#cfd8ff' : '#fff2d0', (0.2 + 0.7 * b * b) * (1 - (y / A3.hy) * 0.5)); circ(ctx, x, y, 0.4 + b * 0.9); ctx.fill();
    }
    for (let i = 0; i < 10; i++) { const x = R.r(300, 940), y = R.r(46, 170); sparkle(ctx, x, y, R.r(3, 6), '#e8f0ff', 0.7); glow(ctx, x, y, 8, '#bcd0ff', 0.3); }
    aurora(ctx, R, [[360, 120], [520, 96], [700, 128], [860, 84], [960, 104]], 70, P.glow3, P.glow2);
    aurora(ctx, R, [[480, 152], [640, 140], [800, 160], [960, 136]], 44, P.glow, P.glow2);
    const [mx, my] = A3.moon, mr = 40;
    glow(ctx, mx, my, 190, '#9ab8ff', 0.22);
    glow(ctx, mx, my, 70, '#e8f0ff', 0.4);
    ctx.save(); circ(ctx, mx, my, mr); ctx.clip();
    ctx.fillStyle = radg(ctx, mx - 10, my - 12, mr * 1.4, [[0, '#ffffff'], [0.6, '#dce6ff'], [1, '#9aaee0']]); ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    const RM = mkR(3313);
    for (let i = 0; i < 8; i++) { ctx.fillStyle = rgba('#8a9ccc', RM.r(0.2, 0.4)); ell(ctx, mx + RM.r(-30, 30), my + RM.r(-28, 28), RM.r(5, 14), RM.r(4, 10), RM.r(0, 3)); ctx.fill(); }
    for (let i = 0; i < 12; i++) { const cx = mx + RM.r(-34, 34), cy = my + RM.r(-34, 34), cr = RM.r(1.5, 5); ctx.strokeStyle = rgba('#7a8cc0', 0.45); ctx.lineWidth = 1; circ(ctx, cx, cy, cr); ctx.stroke(); }
    ctx.fillStyle = lin(ctx, mx + mr, my, mx, my, [[0, 'rgba(20,40,90,0.45)'], [1, 'rgba(20,40,90,0)']]); ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    ctx.restore();
    streak(ctx, R, 150, 168, 220, 6, '#3a5a9a', 0.35, '#8aa8e0');
    streak(ctx, R, 420, 182, 180, 5, '#30508a', 0.3, '#7a98d0');
    ctx.fillStyle = lin(ctx, 0, A3.hy - 70, 0, A3.hy, [[0, 'rgba(90,180,215,0)'], [1, 'rgba(90,180,215,0.5)']]); ctx.fillRect(0, A3.hy - 70, W, 70);
    // far silhouettes: sea stacks and a drowned colonnade
    ctx.fillStyle = mix('#163462', '#2a6a96', 0.35);
    const stack = (x, w, h) => { ctx.beginPath(); ctx.moveTo(x - w / 2, A3.hy + 1); ctx.lineTo(x - w * 0.35, A3.hy - h); ctx.quadraticCurveTo(x, A3.hy - h * 1.12, x + w * 0.35, A3.hy - h); ctx.lineTo(x + w / 2, A3.hy + 1); ctx.closePath(); ctx.fill(); };
    stack(330, 30, 34); stack(352, 18, 20); stack(470, 40, 18); stack(980, 60, 26);
    for (let i = 0; i < 6; i++) { const x = 380 + i * 14, h = [28, 34, 12, 30, 22, 8][i]; ctx.fillRect(x, A3.hy - h, 6, h); if (h > 20) ctx.fillRect(x - 2, A3.hy - h - 3, 10, 3); }
    ctx.fillRect(376, A3.hy - 37, 50, 3);
  }

  function a3Sea(ctx, R, P) {
    const hy = A3.hy;
    ctx.fillStyle = lin(ctx, 0, hy, 0, 330, [[0, P.sea0], [0.16, P.sea1], [0.6, P.sea2], [1, P.sea3]]);
    ctx.fillRect(0, hy, W, 330 - hy);
    ctx.fillStyle = rgba('#8ad8ff', 0.5); ctx.fillRect(0, hy, W, 1);
    waterStrokes(ctx, R, 800, hy + 2, 312, [['#6a9ad8', 0.3], ['#04102a', 0.35], ['#9ac0f0', 0.22]], (x, y) => y > a3Shore(x) - 3, 26);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 260; i++) {
      const k = Math.pow(R(), 1.2), y = hy + 2 + k * 96, x = A3.moon[0] + R.g() * (8 + k * 60);
      if (y > a3Shore(x) - 4 || (x < 180 && y > 250)) continue;
      const len = (2 + 10 * k) * R.r(0.4, 1);
      ctx.fillStyle = rgba('#dce8ff', R.r(0.2, 0.7) * (1 - k * 0.4)); ctx.fillRect(x - len / 2, y, len, 0.8 + k);
    }
    ctx.restore();
    // the trench rift: deep water opening into a glowing abyss
    const top = [], bot = [];
    for (let x = 330; x <= 960; x += 10) { const c = a3TrenchY(x), w = a3TrenchW(x); top.push([x, c - w * 0.55]); bot.push([x, c + w * 0.45]); }
    ctx.save();
    ctx.beginPath(); top.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); for (let i = bot.length - 1; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, 236, 0, 286, [[0, '#03081c'], [0.5, '#06204a'], [1, '#03081c']]); ctx.fill();
    ctx.clip();
    for (let x = 340; x < 960; x += 18) eglow(ctx, x, a3TrenchY(x) + 2, 26, 9 * (a3TrenchW(x) / 22) + 2, P.glow, 0.22);
    eglow(ctx, 720, 264, 120, 18, P.glow, 0.45);
    ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const edge of [top, bot]) for (let i = 0; i < edge.length - 1; i++) for (let k = 0; k < 3; k++) {
      const u = R(), x = edge[i][0] + (edge[i + 1][0] - edge[i][0]) * u, y = edge[i][1] + (edge[i + 1][1] - edge[i][1]) * u;
      ctx.fillStyle = rgba(R() < 0.7 ? P.glow : P.glow2, R.r(0.3, 0.9)); circ(ctx, x, y, R.r(0.5, 1.3)); ctx.fill();
    }
    // light rising from the deep, strongest through the ring
    const shaft = (x, w, a) => { ctx.fillStyle = lin(ctx, 0, 270, 0, 40, [[0, rgba(P.glow, a)], [0.5, rgba(P.glow, a * 0.35)], [1, rgba(P.glow, 0)]]); poly(ctx, [[x - w * 0.5, 270], [x + w * 0.5, 270], [x + w * 0.9, 40], [x - w * 0.9, 40]]); ctx.fill(); };
    shaft(720, 70, 0.16); shaft(720, 30, 0.14); shaft(548, 18, 0.07); shaft(892, 22, 0.07); shaft(430, 14, 0.05);
    ctx.restore();
  }
  function a3Lighthouse(ctx, R, P) {
    // rock island
    const rocks = [[70, 268, 92, 30], [150, 292, 50, 20], [20, 300, 60, 34], [104, 312, 84, 18]];
    rocks.forEach(([x, y, rx, ry]) => {
      const pts = blobPts(R, x, y, rx, ry, 12, 0.14, true);
      smooth(ctx, pts, true);
      ctx.fillStyle = lin(ctx, x - rx, y - ry, x + rx, y + ry, [[0, '#4a5a8e'], [0.45, '#2a3466'], [1, '#141a3a']]); ctx.fill();
      ctx.strokeStyle = rgba(P.ink, 0.6); ctx.lineWidth = 1.2; ctx.stroke();
      ctx.save(); smooth(ctx, pts, true); ctx.clip();
      ctx.fillStyle = rgba('#8aa0d8', 0.4); ell(ctx, x - rx * 0.3, y - ry * 0.7, rx * 0.6, ry * 0.25); ctx.fill();
      for (let i = 0; i < rx * 0.2; i++) { ctx.fillStyle = rgba(R.pick([P.glow, P.glow3, P.glow2]), R.r(0.4, 0.9)); circ(ctx, x + R.r(-rx, rx) * 0.8, y + R.r(0, ry * 0.5), R.r(0.6, 1.4)); ctx.fill(); }
      ctx.restore();
    });
    ctx.strokeStyle = rgba('#a8d8ff', 0.6); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, 334); ctx.quadraticCurveTo(90, 326, 196, 318); ctx.stroke();
    // keeper's cottage
    const hx = 140, hy = 262;
    ctx.fillStyle = '#2a3260'; ctx.fillRect(hx - 18, hy - 22, 36, 22);
    ctx.fillStyle = '#5a3a5a'; poly(ctx, [[hx - 22, hy - 21], [hx, hy - 36], [hx + 22, hy - 21]]); ctx.fill();
    ctx.strokeStyle = rgba(P.ink, 0.8); ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#ffd88a'; ctx.fillRect(hx - 10, hy - 16, 8, 7); ctx.fillRect(hx + 4, hy - 16, 6, 14);
    glow(ctx, hx - 6, hy - 12, 24, '#ffc870', 0.45);
    ctx.fillStyle = '#2a3260'; ctx.fillRect(hx + 8, hy - 40, 5, 10);
    // the tower
    const [lx, ly] = A3.lamp, base = 262, wB = 17, wT = 11;
    ctx.fillStyle = lin(ctx, lx - wB, 0, lx + wB, 0, [[0, '#c8cce0'], [0.4, '#8a90b4'], [1, '#3a4070']]);
    ctx.beginPath(); ctx.moveTo(lx - wB, base); ctx.lineTo(lx - wT, ly + 22); ctx.lineTo(lx + wT, ly + 22); ctx.lineTo(lx + wB, base); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip();
    for (let i = 0; i < 4; i++) {
      const y0 = base - 20 - i * 34;
      ctx.fillStyle = lin(ctx, lx - wB, 0, lx + wB, 0, [[0, '#a85a6a'], [0.5, '#7a3a54'], [1, '#3a1e3a']]);
      ctx.beginPath(); ctx.moveTo(lx - 30, y0); ctx.quadraticCurveTo(lx, y0 - 3, lx + 30, y0); ctx.lineTo(lx + 30, y0 - 14); ctx.quadraticCurveTo(lx, y0 - 17, lx - 30, y0 - 14); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = rgba(P.ink, 0.8); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(lx - wB, base); ctx.lineTo(lx - wT, ly + 22); ctx.lineTo(lx + wT, ly + 22); ctx.lineTo(lx + wB, base); ctx.stroke();
    ctx.fillStyle = '#ffe6a0'; ctx.fillRect(lx - 2, base - 70, 4, 6); ctx.fillRect(lx - 2, base - 120, 4, 6);
    // gallery, lantern room, cap
    ctx.fillStyle = '#2a3058'; ctx.fillRect(lx - 17, ly + 18, 34, 5);
    ctx.strokeStyle = '#2a3058'; ctx.lineWidth = 1; for (let i = 0; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(lx - 16 + i * 5.3, ly + 18); ctx.lineTo(lx - 16 + i * 5.3, ly + 11); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(lx - 17, ly + 11); ctx.lineTo(lx + 17, ly + 11); ctx.stroke();
    glow(ctx, lx, ly, 120, P.warm, 0.35);
    ctx.fillStyle = radg(ctx, lx, ly + 4, 12, [[0, '#ffffff'], [0.5, '#fff2c0'], [1, '#ffc060']]); ctx.fillRect(lx - 9, ly - 6, 18, 18);
    ctx.strokeStyle = '#2a3058'; ctx.lineWidth = 1.2; ctx.strokeRect(lx - 9, ly - 6, 18, 18); ctx.beginPath(); ctx.moveTo(lx, ly - 6); ctx.lineTo(lx, ly + 12); ctx.stroke();
    ctx.fillStyle = '#5a3a5a'; ctx.beginPath(); ctx.moveTo(lx - 12, ly - 6); ctx.quadraticCurveTo(lx, ly - 22, lx + 12, ly - 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2a3058'; ctx.beginPath(); ctx.moveTo(lx, ly - 16); ctx.lineTo(lx, ly - 26); ctx.stroke();
    glow(ctx, lx, ly + 3, 40, '#fff8e0', 0.6);
  }

  function a3Ground(ctx, R, P) {
    const top = (x) => a3Shore(x);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 8) ctx.lineTo(x, top(x)); ctx.lineTo(W, H); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, 300, 0, H, [[0, '#2a3160'], [0.1, P.g0], [0.5, P.g1], [1, P.g2]]); ctx.fill();
    ctx.clip();
    // moonlight pooling from the upper left, cool glow from the rift on the right
    ctx.fillStyle = radg(ctx, 330, 420, 460, [[0, 'rgba(150,170,235,0.34)'], [1, 'rgba(150,170,235,0)']]); ctx.fillRect(0, 290, W, 310);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = radg(ctx, 720, 330, 360, [[0, 'rgba(60,200,230,0.16)'], [1, 'rgba(60,200,230,0)']]); ctx.fillRect(0, 290, W, 310);
    ctx.restore();
    // basalt plates; glowing algae along some cracks
    for (let i = 0; i < 70; i++) {
      const x = R.r(-20, W + 20), y = R.r(top(x) + 10, H + 10), k = (y - 300) / 300, rx = R.r(26, 60) * (0.6 + k), ry = rx * R.r(0.18, 0.26);
      const pts = blobPts(R, x, y, rx, ry, 7, 0.22, false);
      smooth(ctx, pts, true);
      ctx.fillStyle = rgba(R() < 0.5 ? '#4a5488' : '#262c54', R.r(0.12, 0.3)); ctx.fill();
      ctx.strokeStyle = rgba('#141a3a', 0.35); ctx.lineWidth = 1; ctx.stroke();
      if (R() < 0.35) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let j = 0; j < 6; j++) { const p = R.pick(pts); ctx.fillStyle = rgba(R.pick([P.glow, P.glow3]), R.r(0.25, 0.6)); circ(ctx, p[0] + R.r(-2, 2), p[1] + R.r(-1, 1), R.r(0.6, 1.2)); ctx.fill(); }
        ctx.restore();
      }
    }
    speckle(ctx, R, 2400, 0, 298, W, H, [['#9aa8e0', 0.35], ['#141a3a', 0.4], ['#6a78b8', 0.3], ['#c8d4ff', 0.25]], 1.3, (x, y) => y > top(x) + 3);
    ctx.beginPath(); ctx.moveTo(0, top(0)); for (let x = 0; x <= W; x += 8) ctx.lineTo(x, top(x)); for (let x = W; x >= 0; x -= 8) ctx.lineTo(x, top(x) + 14 + 5 * Math.sin(x * 0.03)); ctx.closePath();
    ctx.fillStyle = rgba('#141a3a', 0.4); ctx.fill();
    for (let i = 0; i < 90; i++) { const x = R.r(0, W), y = top(x) + R.r(2, 14); ctx.fillStyle = rgba(R() < 0.6 ? '#8ab0e8' : P.glow, R.r(0.12, 0.35)); ctx.fillRect(x, y, R.r(6, 24), R.r(0.8, 1.4)); }
    ctx.restore();
    // bioluminescent surf line
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = rgba(pass ? P.glow : '#c8f4ff', pass ? 0.35 : 0.6); ctx.lineWidth = pass ? 4 : 1.6;
      ctx.beginPath(); for (let x = 190; x <= W; x += 6) { const y = top(x) - 1 + Math.sin(x * 0.07) * 1.2; x === 190 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke();
    }
    ctx.restore();
    // plankton pools
    A3POOLS.forEach(([x, y, rx, ry]) => {
      ctx.fillStyle = rgba('#10142e', 0.6); ell(ctx, x, y + 1.5, rx + 6, ry + 3.5); ctx.fill();
      ctx.fillStyle = lin(ctx, 0, y - ry, 0, y + ry, [[0, '#0a2a5a'], [1, '#1a6a9a']]); ell(ctx, x, y, rx, ry); ctx.fill();
      ctx.save(); ell(ctx, x, y, rx, ry); ctx.clip();
      eglow(ctx, x, y + 1, rx, ry * 1.2, P.glow, 0.35);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < rx * 0.8; i++) { ctx.fillStyle = rgba(R.pick([P.glow, P.glow3, '#ffffff']), R.r(0.3, 0.9)); circ(ctx, x + R.r(-rx, rx), y + R.r(-ry, ry), R.r(0.5, 1.2)); ctx.fill(); }
      ctx.restore();
      ctx.strokeStyle = rgba('#a8c8ff', 0.4); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    });
    // rune-lit stepping stones from the portal to the dais
    const path = [[96, 462], [190, 470], [290, 448], [390, 456], [480, 446], [552, 442]];
    let n = 0;
    for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < 0.99; k += 0.34) {
      const x = path[i][0] + (path[i + 1][0] - path[i][0]) * k + R.r(-4, 4), y = path[i][1] + (path[i + 1][1] - path[i][1]) * k + (n++ % 2 ? 5 : -5);
      const rx = R.r(12, 16), ry = R.r(4, 5.5);
      shadow(ctx, x + 2, y + 3, rx + 3, ry + 1.5, 0.35, '#080c22');
      const sp = blobPts(R, x, y, rx, ry, 8, 0.12, false);
      smooth(ctx, sp.map((q) => [q[0], q[1] + 2.2]), true); ctx.fillStyle = '#1c2248'; ctx.fill();
      smooth(ctx, sp, true); ctx.fillStyle = lin(ctx, 0, y - ry, 0, y + ry, [[0, '#6a78b0'], [1, '#4a5488']]); ctx.fill();
      glow(ctx, x, y, 8, P.glow, 0.4);
      ctx.strokeStyle = rgba(P.glow, 0.8); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.quadraticCurveTo(x, y - 2, x + 3, y); ctx.stroke();
    }
    // sea lilies, glowing anemones and urchins, mostly toward the edges
    const lily = (x, y, s, col) => {
      ctx.strokeStyle = rgba('#4a5a9a', 0.9); ctx.lineWidth = 1.4 * s;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4 * s, y - 12 * s, x + 2 * s, y - 22 * s); ctx.stroke();
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.45; ctx.strokeStyle = rgba(col, 0.9); ctx.lineWidth = 1 * s; ctx.beginPath(); ctx.moveTo(x + 2 * s, y - 22 * s); ctx.quadraticCurveTo(x + 2 * s + Math.cos(a) * 6 * s, y - 22 * s + Math.sin(a) * 8 * s, x + 2 * s + Math.cos(a) * 10 * s, y - 20 * s + Math.sin(a) * 6 * s); ctx.stroke(); }
      glow(ctx, x + 2 * s, y - 22 * s, 12 * s, col, 0.5);
    };
    [[168, 352, 0.8, P.glow2], [250, 336, 0.7, P.glow], [520, 322, 0.6, P.glow3], [600, 336, 0.6, P.glow2], [884, 340, 0.8, P.glow], [930, 420, 0.9, P.glow2], [60, 560, 1, P.glow]].forEach((l) => lily(l[0], l[1], l[2], l[3]));
    [[350, 330, 0.7, '#d07ad8'], [470, 350, 0.6, '#7affc8'], [866, 400, 0.8, '#d07ad8'], [240, 590, 0.9, '#9a8aff'], [560, 590, 0.8, '#5ff0ff']].forEach(([x, y, s, c]) => { anemone(ctx, R, x, y, s, c, '#ffffff'); glow(ctx, x, y - 6 * s, 14 * s, c, 0.35); });
    [[312, 352, 0.7], [640, 380, 0.6], [910, 470, 0.8], [380, 570, 0.8]].forEach(([x, y, s]) => urchin(ctx, x, y, s));
    for (let i = 0; i < 40; i++) {
      const x = R.r(10, 950), y = R.r(330, 595), band = y > 360 && y < 545 && x > 150 && x < 880;
      if (R() > (band ? 0.12 : 0.5)) continue;
      if (Math.hypot((x - A3.dais[0]) / A3.dais[2], (y - A3.dais[1]) / A3.dais[3]) < 1.1) continue;
      if (R() < 0.5) spiralShell(ctx, x, y, 0.8, R.pick(['#8a9ad8', '#a8a0e0', '#7ab0d0']), R.r(-0.5, 0.5));
      else pebble(ctx, x, y, 0.8, R.pick(['#5a6496', '#3a4272', '#6a74a8']));
    }
  }
  function a3Dais(ctx, R, P) {
    const [x, y, rx, ry] = A3.dais, th = 10;
    shadow(ctx, x + 10, y + 10, rx + 24, ry + 12, 0.45, '#05081a');
    // side band
    ctx.fillStyle = lin(ctx, x - rx, 0, x + rx, 0, [[0, '#4a5488'], [0.5, '#2a3060'], [1, '#1a1e44']]);
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI); ctx.lineTo(x - rx, y + th); ctx.ellipse(x, y + th, rx, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(P.ink, 0.7); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = rgba('#141a3a', 0.6); ctx.lineWidth = 1;
    for (let i = 1; i < 12; i++) { const a = (i / 12) * Math.PI, px = x + Math.cos(a) * rx, py = y + Math.sin(a) * ry; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + th); ctx.stroke(); }
    // top surface
    ctx.fillStyle = radg(ctx, x - rx * 0.3, y - ry * 0.4, rx * 1.2, [[0, '#7682b8'], [0.6, '#5a6698'], [1, '#3e4676']]);
    ell(ctx, x, y, rx, ry); ctx.fill();
    ctx.strokeStyle = rgba(P.ink, 0.75); ctx.lineWidth = 1.2; ctx.stroke();
    // concentric grooves and wave glyphs glowing cyan
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    [0.92, 0.66, 0.38].forEach((k, i) => { ctx.strokeStyle = rgba(i === 1 ? P.glow2 : P.glow, 0.6); ctx.lineWidth = i === 0 ? 1.6 : 1.2; ell(ctx, x, y, rx * k, ry * k); ctx.stroke(); });
    ctx.strokeStyle = rgba(P.glow, 0.55); ctx.lineWidth = 1.1;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU, gx = x + Math.cos(a) * rx * 0.79, gy = y + Math.sin(a) * ry * 0.79;
      ctx.beginPath(); ctx.moveTo(gx - 5, gy); ctx.quadraticCurveTo(gx - 2.5, gy - 3, gx, gy); ctx.quadraticCurveTo(gx + 2.5, gy + 3, gx + 5, gy); ctx.stroke();
    }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; circ(ctx, x + Math.cos(a) * rx * 0.52, y + Math.sin(a) * ry * 0.52, 2); ctx.stroke(); }
    ctx.restore();
    eglow(ctx, x, y, rx * 0.8, ry * 0.8, P.glow, 0.18);
    ctx.strokeStyle = rgba('#b8c8ff', 0.5); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(x, y, rx - 2, ry - 1, 0, Math.PI * 1.08, Math.PI * 1.75); ctx.stroke();
    // steps down on the left, toward the stone path
    for (let i = 0; i < 3; i++) {
      const sx = x - rx - 2 - i * 10, sy = y + 2 + i * 3;
      ctx.fillStyle = '#1c2248'; ctx.fillRect(sx - 18, sy + 2, 26, th - 3 - i * 2);
      ctx.fillStyle = i % 2 ? '#5a6698' : '#6a76ac'; ell(ctx, sx - 5, sy + 2, 15, 5); ctx.fill();
    }
    // broken pillar stumps with candle-lights around the far rim
    A3STUMPS.length = 0;
    [[-0.85, 0.7], [-0.45, 0.95], [0.45, 0.95], [0.86, 0.7]].forEach(([u, v]) => {
      const px = x + u * rx, py = y - v * ry + 2;
      ctx.fillStyle = lin(ctx, px - 8, 0, px + 8, 0, [[0, '#8a98d0'], [1, '#2a3266']]); ctx.fillRect(px - 7, py - 16, 14, 16);
      ctx.fillStyle = '#6a76ac'; ell(ctx, px, py - 16, 7, 2.6); ctx.fill();
      ctx.strokeStyle = rgba(P.ink, 0.7); ctx.lineWidth = 1; ctx.strokeRect(px - 7, py - 16, 14, 16);
      ctx.fillStyle = '#ffe6a0'; circ(ctx, px, py - 20, 2.4); ctx.fill(); glow(ctx, px, py - 21, 16, P.warm, 0.45);
      A3STUMPS.push([px, py - 21]);
    });
  }

  function a3Foreground(ctx, R, P) {
    // bottom-left: a giant fossil spiral shell, its chambers glowing
    const x = 44, y = 584;
    shadow(ctx, x + 20, y + 10, 100, 18, 0.45, '#05081a');
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.2);
    ctx.fillStyle = lin(ctx, -70, -60, 60, 40, [[0, '#7a86b8'], [0.5, '#4a5486'], [1, '#232a54']]);
    circ(ctx, 0, 0, 66); ctx.fill();
    ctx.strokeStyle = rgba(P.ink, 0.8); ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = rgba('#141a3a', 0.8); ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 260; i++) { const a = i * 0.06, r = 64 * Math.exp(-a * 0.16), px = Math.cos(a) * r - (64 - r) * 0.1, py = Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke();
    for (let i = 0; i < 24; i++) {
      const aa = i * 0.62, rr = 64 * Math.exp(-aa * 0.16), rr2 = 64 * Math.exp(-(aa + TAU) * 0.16);
      ctx.strokeStyle = rgba('#141a3a', 0.6); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(Math.cos(aa) * rr, Math.sin(aa) * rr); ctx.lineTo(Math.cos(aa) * rr2, Math.sin(aa) * rr2); ctx.stroke();
      if (i % 3 === 0) { const mr = (rr + rr2) / 2; glow(ctx, Math.cos(aa + 0.3) * mr, Math.sin(aa + 0.3) * mr, 10, i % 2 ? P.glow : P.glow2, 0.45); }
    }
    ctx.fillStyle = rgba('#c8d4ff', 0.25); ell(ctx, -24, -36, 26, 10, -0.5); ctx.fill();
    ctx.restore();
    ctx.fillStyle = lin(ctx, 0, 576, 0, 600, [[0, rgba(P.g2, 0)], [0.5, P.g2], [1, P.g2]]);
    ctx.beginPath(); ctx.moveTo(0, 600); ctx.quadraticCurveTo(60, 574, 150, 600); ctx.closePath(); ctx.fill();
    // bottom-right: a toppled carved column with glowing kelp
    ctx.save(); ctx.translate(924, 582); ctx.rotate(-0.12);
    shadow(ctx, -6, 18, 80, 12, 0.45, '#05081a');
    ctx.fillStyle = lin(ctx, 0, -26, 0, 26, [[0, '#8a98d0'], [0.5, '#4a5488'], [1, '#1c2248']]); ctx.fillRect(-60, -24, 140, 46);
    ctx.strokeStyle = rgba('#141a3a', 0.6); ctx.lineWidth = 1.4; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(-60, -18 + i * 5); ctx.lineTo(80, -18 + i * 5); ctx.stroke(); }
    ctx.fillStyle = '#6a76ac'; ell(ctx, -60, -1, 9, 23); ctx.fill(); ctx.strokeStyle = rgba(P.ink, 0.8); ctx.stroke();
    ctx.strokeStyle = rgba(P.glow, 0.8); ctx.lineWidth = 1.2; ell(ctx, -60, -1, 5, 14); ctx.stroke();
    ctx.restore();
    for (let i = 0; i < 6; i++) {
      const kx = 904 + i * 11, ky = 600, L = R.r(36, 62) + (i > 3 ? 16 : 0);
      ctx.strokeStyle = rgba(i % 2 ? '#2f6a7a' : '#3a5a8a', 0.95); ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(kx, ky); ctx.bezierCurveTo(kx - 10, ky - L * 0.3, kx + 12, ky - L * 0.6, kx + R.r(-6, 6), ky - L); ctx.stroke();
      for (let k = 1; k < 4; k++) { const bx = kx + Math.sin(k * 1.7 + i) * 6, by = ky - L * (k / 4); ctx.fillStyle = rgba(k % 2 ? P.glow : P.glow3, 0.9); circ(ctx, bx, by, 2.2); ctx.fill(); glow(ctx, bx, by, 10, P.glow, 0.35); }
    }
  }
  G.BACKDROP_ART.ocean_2 = {
    paint(ctx, rnd) {
      RND = rnd;
      const R = mkR(20299), P = A3.P;
      a3Sky(ctx, R, P);
      a3Sea(ctx, R, P);
      A3PIPES.filter((p) => p.back).forEach((p) => pipeSpire(ctx, R, p, P));
      eglow(ctx, A3.ring[0], A3.ring[1] + 20, 90, 80, '#3a8ad8', 0.25); // soft halo behind the guardian
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(P.glow, 0.15);
      for (const w of [28, 16, 8]) { ctx.lineWidth = w; ctx.beginPath(); ctx.arc(A3.ring[0], A3.ring[1], A3.ring[2] + 2, Math.PI * 0.86, Math.PI * 2.14); ctx.stroke(); }
      ctx.restore();
      stoneRing(ctx, R, P);
      A3PIPES.filter((p) => !p.back).forEach((p) => pipeSpire(ctx, R, p, P));
      a3Lighthouse(ctx, R, P);
      a3Ground(ctx, R, P);
      a3Dais(ctx, R, P);
      a3Foreground(ctx, R, P);
      ctx.save(); ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle = radg(ctx, 720, 300, 800, [[0, 'rgba(120,220,255,0.35)'], [0.7, 'rgba(60,60,120,0.2)'], [1, 'rgba(10,10,60,0.45)']]); ctx.fillRect(0, 0, W, H);
      ctx.restore();
      vignette(ctx, '#02040f', 0.42);
    },
    live(ctx, t, rnd) {
      RND = rnd;
      const D = a3Live(), P = A3.P;
      // lighthouse beam sweeping (a rotating lamp seen from the side)
      const ph = t * 0.55, c = Math.cos(ph), s = Math.sin(ph), lx = A3.lamp[0], ly = A3.lamp[1];
      if (c > 0.05) {
        const L = 520 * c + 40, spread = 10 + 26 * (1 - c);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = lin(ctx, lx, ly, lx + L, ly, [[0, rgba(P.warm, 0.34 * c)], [1, rgba(P.warm, 0)]]);
        poly(ctx, [[lx, ly - 3], [lx + L, ly - spread - 6], [lx + L, ly + spread], [lx, ly + 5]]); ctx.fill();
        ctx.restore();
      }
      const face = Math.max(0, -s);
      glow(ctx, lx, ly + 3, 26 + 50 * face * face, P.warm, 0.25 + 0.6 * Math.pow(face, 4));
      for (const st of D.stars) { const a = Math.sin(t * st.sp + st.ph); if (a > 0.6) sparkle(ctx, st.x, st.y, 2 + 4 * (a - 0.6), '#eef4ff', (a - 0.6) * 2.2); }
      // a shooting star every so often
      const sc = t % 9;
      if (sc < 0.9) {
        const u = sc / 0.9, k = Math.floor(t / 9) % 3, x0 = [520, 700, 380][k], y0 = [50, 70, 60][k];
        const x = x0 + u * 180, y = y0 + u * 60;
        ctx.strokeStyle = lin(ctx, x - 50, y - 17, x, y, [[0, 'rgba(220,235,255,0)'], [1, rgba('#eef6ff', 0.9 * (1 - u))]]);
        ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - 50, y - 17); ctx.lineTo(x, y); ctx.stroke();
      }
      // aurora shimmer
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const x = 380 + ((i * 137 + t * 22) % 600), a = 0.05 + 0.04 * Math.sin(t * 0.8 + i);
        ctx.fillStyle = lin(ctx, 0, 150, 0, 60, [[0, rgba(P.glow3, a)], [1, rgba(P.glow2, 0)]]);
        ctx.fillRect(x - 10, 60, 20 + 10 * Math.sin(t + i), 100);
      }
      ctx.restore();
      // moon glitter + swell glints
      ctx.strokeStyle = 'rgba(220,235,255,0.55)'; ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (const d of D.moonDash) { const a = Math.sin(t * d.sp + d.ph); if (a < 0.2) continue; const w = d.w * a; ctx.moveTo(d.x - w, d.y); ctx.lineTo(d.x + w, d.y); }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(120,200,255,0.22)'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (const d of D.dash) { const a = Math.sin(t * d.sp + d.ph); if (a < 0.2) continue; const x = d.x + Math.sin(t * 0.5 + d.ph) * 5, w = d.w * a; ctx.moveTo(x - w, d.y); ctx.quadraticCurveTo(x, d.y - 1.2, x + w, d.y); }
      ctx.stroke();
      // the rift breathes; the pipes sing in a travelling wave
      const br = 0.5 + 0.5 * Math.sin(t * 0.9);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = lin(ctx, 0, 270, 0, 60, [[0, rgba(P.glow, 0.08 + 0.08 * br)], [1, rgba(P.glow, 0)]]);
      poly(ctx, [[690, 270], [750, 270], [780, 60], [660, 60]]); ctx.fill();
      ctx.restore();
      eglow(ctx, 720, 264, 110, 16, P.glow, 0.12 + 0.14 * br);
      A3PIPES.forEach((p, i) => {
        const a = 0.5 + 0.5 * Math.sin(t * 1.8 - i * 0.9);
        glow(ctx, p.x, p.y - p.h - 4, p.r * (2.4 + 1.4 * a), P.glow, 0.12 + 0.3 * a);
        if (a > 0.85) { const k = (a - 0.85) / 0.15; ctx.strokeStyle = rgba(P.glow, 0.5 * k); ctx.lineWidth = 1; ell(ctx, p.x, p.y - p.h - 6 - 10 * k, p.r * (1 + k), p.r * 0.35 * (1 + k)); ctx.stroke(); }
      });
      // runes kindling around the ring
      const rcx = A3.ring[0], rcy = A3.ring[1], rr = (A3.ring[2] + A3.ring[3]) / 2 + 1;
      for (let k = 0; k < 5; k++) {
        const a = Math.PI + 0.25 + ((t * 0.35 + k / 5) % 1) * (Math.PI - 0.5);
        glow(ctx, rcx + 2 + Math.cos(a) * rr, rcy + 1 + Math.sin(a) * rr, 12, P.glow, 0.45);
      }
      A3STUMPS.forEach((p, i) => glow(ctx, p[0], p[1], 12 + 3 * Math.sin(t * 7 + i * 2), P.warm, 0.25 + 0.15 * Math.sin(t * 9 + i)));
      // the dais: slow turning rings of light
      const [dx, dy, drx, dry] = A3.dais;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.setLineDash([10, 16]); ctx.lineDashOffset = -t * 14;
      ctx.strokeStyle = rgba(P.glow, 0.45); ctx.lineWidth = 2; ell(ctx, dx, dy, drx * 0.92, dry * 0.92); ctx.stroke();
      ctx.lineDashOffset = t * 10; ctx.strokeStyle = rgba(P.glow2, 0.4); ell(ctx, dx, dy, drx * 0.66, dry * 0.66); ctx.stroke();
      ctx.restore();
      A3POOLS.forEach((p, i) => {
        const k = (t * 0.4 + i * 0.37) % 1;
        ctx.strokeStyle = rgba(P.glow, 0.45 * (1 - k)); ctx.lineWidth = 1; ell(ctx, p[0] + (i % 2 ? 8 : -6), p[1], 3 + k * p[2] * 0.6, 1 + k * p[3] * 0.6); ctx.stroke();
      });
      // drifting plankton lights
      for (const m of D.motes) {
        const y = m.y - ((t * m.sp + m.ph * 40) % m.h), x = m.x + Math.sin(t * 0.7 + m.ph * 5) * 8, a = 0.5 + 0.5 * Math.sin(t * 2.5 + m.ph * 9);
        ctx.fillStyle = rgba(m.c, 0.25 + 0.6 * a); circ(ctx, x, y, m.r); ctx.fill();
      }
      // glowing surf
      const wash = Math.sin(t * 0.6) * 0.5 + 0.5;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rgba(P.glow, 0.25 + 0.35 * (1 - wash)); ctx.lineWidth = 2;
      ctx.beginPath(); for (let x = 192; x <= W; x += 12) { const y = a3Shore(x) + 2 + wash * 8 + Math.sin(x * 0.05 + t * 1.3) * 1.3; x === 192 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke();
      ctx.restore();
    },
  };
  let A3D = null;
  function a3Live() {
    if (A3D) return A3D;
    const R = mkR(20311), D = { stars: [], dash: [], moonDash: [], motes: [] };
    for (let i = 0; i < 22; i++) D.stars.push({ x: R.r(200, 950), y: R.r(44, 190), sp: R.r(1, 3), ph: R.r(0, TAU) });
    while (D.moonDash.length < 22) {
      const k = Math.pow(R(), 1.2), y = A3.hy + 3 + k * 90, x = A3.moon[0] + R.g() * (8 + k * 55);
      if (a3Blocked(x - 8, y) || a3Blocked(x + 8, y)) continue;
      D.moonDash.push({ x, y, w: 2 + 8 * k, sp: R.r(1.5, 3), ph: R.r(0, TAU) });
    }
    while (D.dash.length < 34) {
      const k = Math.pow(R(), 1.3), y = A3.hy + 4 + k * 90, x = R.r(180, W);
      if (a3Blocked(x - 10, y) || a3Blocked(x + 10, y)) continue;
      D.dash.push({ x, y, w: 3 + 10 * k, sp: R.r(1, 2), ph: R.r(0, TAU) });
    }
    for (let i = 0; i < 46; i++) {
      const near = i < 22;
      D.motes.push({ x: near ? R.r(560, 900) : R.r(20, 940), y: near ? R.r(250, 300) : R.r(330, 600), h: near ? R.r(80, 200) : R.r(40, 120),
        sp: R.r(4, 12), ph: R.r(0, 10), r: R.r(0.8, 1.8), c: R.pick([A3.P.glow, A3.P.glow, A3.P.glow2, A3.P.glow3]) });
    }
    A3D = D;
    return D;
  }

})();
