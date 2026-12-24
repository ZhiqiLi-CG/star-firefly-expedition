// 星萤远征 · space art — the painted deep-space vista behind the star map and the title, seven hand-crafted
// planet globes and the research ship 萤火号. Loaded after draw_world.js; replaces, with identical signatures:
//   G.drawStarfield(ctx, t) · G.drawPlanetIcon(ctx, planetId, x, y, r, t) · G.drawShip(ctx, x, y, scale, t)
// Cost model: the vista is painted ONCE into a 960x600 canvas (per-pixel warped-noise nebula + stars + galaxy);
// per frame only twinkles and meteors are added. Every planet owns seamless sphere textures (surface, clouds,
// glow; 3 mip levels) baked once from 3D noise in the background; each frame its globe is shaded per pixel
// through a cached per-size lookup table (rotation = texture offset), then rings / moons / weather on top.
(function () {
  'use strict';
  const G = window.G;
  if (!G) return;
  const TAU = Math.PI * 2, W = 960, H = 600;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (a, b, v) => { let k = (v - a) / (b - a); k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); };
  const fract = (v) => v - Math.floor(v);
  const HEX = {};
  const hex = (h) => HEX[h] || (HEX[h] = (() => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; })());
  const rgba = (h, a) => { const c = hex(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + clamp(a, 0, 1).toFixed(3) + ')'; };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const now = () => (window.performance && performance.now ? performance.now() : Date.now());
  function rng(seed) {
    let a = seed >>> 0 || 1;
    return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function ih(i, j, k, s) { // integer lattice hash → 0..1
    let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(k | 0, 1440662683) + Math.imul(s | 0, 1274126177)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  const h1 = (n) => ih(n, 71, 13, 977);

  // =====================================================================================================
  // noise: improved Perlin 3D, fbm, ridged, Worley edges, vortex twist
  // =====================================================================================================
  function makeNoise(seed) {
    const R = rng(seed), perm = new Uint8Array(256), p = new Uint8Array(512);
    for (let i = 0; i < 256; i++) perm[i] = i;
    for (let i = 255; i > 0; i--) { const j = (R() * (i + 1)) | 0, t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
    const g = (h, x, y, z) => {
      switch (h & 15) {
        case 0: case 12: return x + y; case 1: case 14: return y - x; case 2: return x - y; case 3: return -x - y;
        case 4: return x + z; case 5: return z - x; case 6: return x - z; case 7: return -x - z;
        case 8: return y + z; case 9: case 13: return z - y; case 10: return y - z; default: return -y - z;
      }
    };
    const L = (t, a, b) => a + t * (b - a);
    function n3(x, y, z) {
      const fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z), X = fx & 255, Y = fy & 255, Z = fz & 255;
      x -= fx; y -= fy; z -= fz;
      const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10);
      const A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z, B = p[X + 1] + Y, BA = p[B] + Z, BB = p[B + 1] + Z, x1 = x - 1, y1 = y - 1, z1 = z - 1;
      return L(w, L(v, L(u, g(p[AA], x, y, z), g(p[BA], x1, y, z)), L(u, g(p[AB], x, y1, z), g(p[BB], x1, y1, z))),
        L(v, L(u, g(p[AA + 1], x, y, z1), g(p[BA + 1], x1, y, z1)), L(u, g(p[AB + 1], x, y1, z1), g(p[BB + 1], x1, y1, z1))));
    }
    // fbm: typical range ±0.3 (2%..98% ≈ -0.32..0.28); ridge: 0..1 (median ≈ 0.56, 98% ≈ 0.86)
    function fbm(x, y, z, oct) { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * n3(x * f + i * 17.3, y * f, z * f); n += a; a *= 0.5; f *= 2.03; } return s / n; }
    function ridge(x, y, z, oct) { let s = 0, a = 0.5, f = 1, n = 0, pr = 1; for (let i = 0; i < oct; i++) { let r = 1 - Math.abs(n3(x * f + i * 17.3, y * f, z * f)); r *= r; s += a * r * pr; pr = r; n += a; a *= 0.5; f *= 2.03; } return s / n; }
    return { n3, fbm, ridge };
  }
  const NA = makeNoise(1337), NB = makeNoise(4242), NC = makeNoise(9001), ND = makeNoise(31337);

  const WOR = [0, 0];
  function worley(x, y, z, s) { // distances to nearest / second-nearest feature point
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    let f1 = 9, f2 = 9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const i = xi + a, j = yi + b, k = zi + c;
      const dx = i + ih(i, j, k, s) - x, dy = j + ih(i, j, k, s + 7) - y, dz = k + ih(i, j, k, s + 13) - z;
      const d = dx * dx + dy * dy + dz * dz;
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    WOR[0] = Math.sqrt(f1); WOR[1] = Math.sqrt(f2);
    return WOR;
  }

  // a spinning storm on the sphere: rotate the sample point about the storm axis by an angle that grows to the centre
  function vtx(lon, lat, R, k, eye) {
    const cl = Math.cos(lat), cx = cl * Math.cos(lon), cy = Math.sin(lat), cz = cl * Math.sin(lon);
    let ax = -cz, az = cx; const al = Math.hypot(ax, az) || 1; ax /= al; az /= al;          // e1 = up × c (horizontal)
    const bx = cy * az, by = cz * ax - cx * az, bz = -cy * ax;                               // e2 = c × e1
    return { cx, cy, cz, R, cosR: Math.cos(R), k, eye: eye || 0, e1: [ax, 0, az], e2: [bx, by, bz] };
  }
  const TW = [0, 0, 0, 1, 0, 2]; // x, y, z, eye-clear, max closeness, ringT of the first storm
  function twist(x, y, z, vs) {
    let eye = 1, close = 0, ring = 2;
    for (let i = 0; i < vs.length; i++) {
      const v = vs[i], cd = x * v.cx + y * v.cy + z * v.cz;
      if (cd < v.cosR) continue;
      const rho = Math.acos(cd > 1 ? 1 : cd), f = 1 - rho / v.R, ang = v.k * f * f;
      const cs = Math.cos(ang), sn = Math.sin(ang), kx = v.cx, ky = v.cy, kz = v.cz;
      const crx = ky * z - kz * y, cry = kz * x - kx * z, crz = kx * y - ky * x, dt = cd * (1 - cs);
      const nx = x * cs + crx * sn + kx * dt, ny = y * cs + cry * sn + ky * dt, nz = z * cs + crz * sn + kz * dt;
      x = nx; y = ny; z = nz;
      if (v.eye) eye = Math.min(eye, smooth(v.eye * 0.45, v.eye, rho));
      if (f > close) close = f;
      if (i === 0) ring = rho / v.R;
    }
    TW[0] = x; TW[1] = y; TW[2] = z; TW[3] = eye; TW[4] = close; TW[5] = ring;
    return TW;
  }

  // explicit cyclone: two log-spiral arms + an eyewall around a clear eye; returns 0..1 cloud density
  function cyclone(x, y, z, vs, n) {
    let best = 0;
    for (let i = 0; i < vs.length; i++) {
      const v = vs[i], cd = x * v.cx + y * v.cy + z * v.cz;
      if (cd < v.cosR) continue;
      const f = Math.acos(cd > 1 ? 1 : cd) / v.R;
      const th = Math.atan2(x * v.e2[0] + y * v.e2[1] + z * v.e2[2], x * v.e1[0] + y * v.e1[1] + z * v.e1[2]);
      const arms = 0.5 + 0.5 * Math.cos(2 * th + v.k * Math.log(f + 0.04) + n * 2.2);
      const fall = 1 - smooth(0.45, 1, f), wall = Math.exp(-Math.pow((f - 0.13) / 0.07, 2));
      const d = Math.max(smooth(0.42, 0.9, arms + n * 0.5) * fall * (0.55 + 0.45 * (1 - f)), wall) * smooth(0.035, 0.085, f);
      if (d > best) best = d;
    }
    return best;
  }

  // colour ramps as 256-entry LUTs
  function ramp(stops) {
    const lut = new Float32Array(768), cs = stops.map((s) => [s[0], hex(s[1])]);
    for (let i = 0; i < 256; i++) {
      const t = i / 255;
      let k = 0;
      while (k < cs.length - 2 && t > cs[k + 1][0]) k++;
      const a = cs[k], b = cs[k + 1], f = clamp((t - a[0]) / (b[0] - a[0] || 1), 0, 1);
      for (let c = 0; c < 3; c++) lut[i * 3 + c] = a[1][c] + (b[1][c] - a[1][c]) * f;
    }
    return lut;
  }
  function rampAt(lut, t, o) { const i = ((t < 0 ? 0 : t > 1 ? 1 : t) * 255) | 0; o[0] = lut[i * 3]; o[1] = lut[i * 3 + 1]; o[2] = lut[i * 3 + 2]; }
  function mixc(o, col, f) { if (f <= 0) return; if (f > 1) f = 1; o[0] += (col[0] - o[0]) * f; o[1] += (col[1] - o[1]) * f; o[2] += (col[2] - o[2]) * f; }
  function scl(o, k) { o[0] *= k; o[1] *= k; o[2] *= k; }
  const SC = [0, 0, 0, 0];

  // =====================================================================================================
  // THE VISTA (painted once)
  // =====================================================================================================
  const BAND = { x: 480, y: 300, nx: Math.sin(0.418), ny: Math.cos(0.418) }; // star river rising to the upper right
  const bandAt = (x, y, s) => { const d = (x - BAND.x) * BAND.nx + (y - BAND.y) * BAND.ny; return Math.exp(-(d * d) / (2 * s * s)); };
  const STAR_COLS = ['#a9bfff', '#c4d4ff', '#e6ecff', '#ffffff', '#ffffff', '#fff3e0', '#ffe2b8', '#ffc98a', '#bff7ec'];
  let vista = null;

  function paintNebula(c) {
    const hw = 320, hh = 200, sx = W / hw, cv = mk(hw, hh), x2 = cv.getContext('2d'), img = x2.createImageData(hw, hh), d = img.data;
    const c01 = (h) => hex(h).map((v) => v / 255);
    const M = [
      { x: 820, y: 470, rx: 330, ry: 165, a: -0.42, k: 1.0, A: '#5b3be0', B: '#ff5aa6', C: '#ffd6ec' }, // violet veil (lower right)
      { x: 150, y: 140, rx: 340, ry: 150, a: 0.28, k: 0.72, A: '#16a9a8', B: '#3a62e8', C: '#c8fff4' }, // teal drift (upper left)
      { x: 905, y: 75, rx: 280, ry: 160, a: 0.38, k: 1.0, A: '#ffa040', B: '#ff7a5a', C: '#fff0c4' }, // ember glow (upper right)
      { x: 60, y: 575, rx: 300, ry: 120, a: -0.12, k: 0.6, A: '#2a3ec8', B: '#1fb2c4', C: '#c8ecff' }, // deep blue (lower left)
      { x: 520, y: 8, rx: 230, ry: 70, a: 0.0, k: 0.32, A: '#7a44d8', B: '#e0589e', C: '#ffd0f0' }, // rose wisp (top)
      { x: 640, y: 610, rx: 220, ry: 70, a: 0.0, k: 0.3, A: '#3d4fd8', B: '#a058e0', C: '#e8d8ff' }, // faint violet (bottom)
    ].map((m) => Object.assign(m, { ca: Math.cos(m.a), sa: Math.sin(m.a), cA: c01(m.A), cB: c01(m.B), cC: c01(m.C) }));
    const RN = rng(4711);
    for (let j = 0; j < hh; j++) {
      for (let i = 0; i < hw; i++) {
        const X = (i + 0.5) * sx, Y = (j + 0.5) * sx, px = X / 600, py = Y / 600;
        const tb = clamp(X / W * 0.4 + Y / H * 0.6, 0, 1);
        const br = 0.012 + tb * 0.02, bg = 0.02 + tb * 0.03, bb = 0.055 + tb * 0.07;
        const q1 = NA.fbm(px * 1.6, py * 1.6, 0.31, 3), q2 = NA.fbm(px * 1.6 + 5.2, py * 1.6 + 1.3, 1.73, 3);
        const n = NA.fbm(px * 2.3 + q1 * 2.1, py * 2.3 + q2 * 2.1, 3.1, 5);
        const fil = NB.ridge(px * 3.0 + q2 * 1.5, py * 3.0 + q1 * 1.5, 5.3, 4);
        const ex = (X - 480) / 430, ey = (Y - 320) / 265, calm = 0.34 + 0.66 * smooth(0.25, 0.9, Math.sqrt(ex * ex + ey * ey));
        let er = 0, eg = 0, eb = 0, cover = 0;
        for (let m = 0; m < M.length; m++) {
          const o = M[m], dx = X - o.x, dy = Y - o.y, u = (dx * o.ca + dy * o.sa) / o.rx, v = (-dx * o.sa + dy * o.ca) / o.ry;
          const e = Math.exp(-(u * u + v * v));
          if (e < 0.004) continue;
          let dens = e * smooth(-0.24, 0.36, n + (e - 0.55) * 0.5);
          dens *= 0.45 + 1.05 * fil * fil;
          const mt = smooth(-0.22, 0.22, q1 + 0.12 * v);
          let cr = o.cA[0] + (o.cB[0] - o.cA[0]) * mt, cg = o.cA[1] + (o.cB[1] - o.cA[1]) * mt, cb = o.cA[2] + (o.cB[2] - o.cA[2]) * mt;
          const hot = clamp(dens * dens * 0.9, 0, 0.8);
          cr += (o.cC[0] - cr) * hot; cg += (o.cC[1] - cg) * hot; cb += (o.cC[2] - cb) * hot;
          er += cr * dens * o.k; eg += cg * dens * o.k; eb += cb * dens * o.k;
          cover += e * o.k;
        }
        // the star river: faint lavender haze with a warm glow toward its upper-right end
        const bm = bandAt(X, Y, 92), along = clamp((X - 120) / 820, 0, 1);
        const haze = bm * (0.45 + 0.55 * smooth(-0.3, 0.35, n)) * (0.2 + 0.12 * fil);
        er += haze * (0.5 + 0.4 * along); eg += haze * (0.55 + 0.15 * along); eb += haze * (0.95 - 0.35 * along);
        // dust lanes
        const dl = smooth(0.56, 0.84, ND.ridge(px * 2.4 + q1 * 0.9 + 9.1, py * 2.4 + q2 * 0.9, 7.7, 4));
        const dust = dl * clamp(cover * 1.3 + bm * 0.9, 0, 1) * 0.86;
        const k = calm * (1 - dust);
        let r = 1 - Math.exp(-er * k * 1.2), g = 1 - Math.exp(-eg * k * 1.2), b = 1 - Math.exp(-eb * k * 1.2);
        const dim = 1 - dust * 0.45, dth = (RN() - 0.5) * 0.008;
        r += br * dim + dth; g += bg * dim + dth; b += bb * dim + dth;
        const q = (j * hw + i) * 4;
        d[q] = r * 255; d[q + 1] = g * 255; d[q + 2] = b * 255; d[q + 3] = 255;
      }
    }
    x2.putImageData(img, 0, 0);
    c.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in c) c.imageSmoothingQuality = 'high';
    c.drawImage(cv, 0, 0, W, H);
  }

  function softBlob(c, x, y, r, col, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(0.4, rgba(col, a * 0.4)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }

  function paintGalaxy(c, cx, cy, size, ang, flat, seed) {
    const gs = 150, g = mk(gs, gs), gx = g.getContext('2d'), img = gx.createImageData(gs, gs), d = img.data, NG = makeNoise(seed);
    for (let j = 0; j < gs; j++) for (let i = 0; i < gs; i++) {
      const X = ((i + 0.5) / gs) * 2 - 1, Y = ((j + 0.5) / gs) * 2 - 1, r = Math.sqrt(X * X + Y * Y);
      if (r > 1) continue;
      const th = Math.atan2(Y, X), ph = 2 * (th - Math.log(r + 0.04) * 2.3);
      const arm = Math.pow(0.5 + 0.5 * Math.cos(ph), 3), lane = Math.pow(0.5 + 0.5 * Math.cos(ph + 1.0), 8);
      const disk = Math.exp(-r / 0.24), bulge = Math.exp(-(r * r) / 0.01);
      const clump = 0.55 + 1.3 * (NG.fbm(X * 7, Y * 7, 0.5, 3) + 0.3);
      let dens = bulge * 1.7 + disk * (0.16 + 0.95 * arm * clump);
      dens *= 1 - Math.min(0.75, lane * disk * 1.8);
      dens *= 1 - smooth(0.72, 1, r);
      const w = smooth(0.04, 0.4, r);
      let cr = 255 + (175 - 255) * w, cg = 228 + (198 - 228) * w, cb = 175 + (255 - 175) * w;
      const pink = clamp((arm * clump - 0.95) * 2, 0, 1) * smooth(0.12, 0.3, r);
      cr += (255 - cr) * pink; cg += (130 - cg) * pink; cb += (200 - cb) * pink;
      const q = (j * gs + i) * 4;
      d[q] = cr; d[q + 1] = cg; d[q + 2] = cb; d[q + 3] = (1 - Math.exp(-dens * 1.5)) * 255;
    }
    gx.putImageData(img, 0, 0);
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.translate(cx, cy); c.rotate(ang); c.scale(1, flat);
    softBlob(c, 0, 0, size * 0.62, '#b8c4ff', 0.08);
    c.drawImage(g, -size / 2, -size / 2, size, size);
    c.restore();
  }

  function spikeStar(c, x, y, s, col, a) {
    a = a == null ? 1 : a;
    c.save();
    c.globalCompositeOperation = 'lighter';
    softBlob(c, x, y, 18 * s, col, 0.42 * a);
    softBlob(c, x, y, 5 * s, '#ffffff', 0.6 * a);
    const ray = (ang, len, wd, al) => {
      c.save(); c.translate(x, y); c.rotate(ang);
      const g = c.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, rgba('#ffffff', al)); g.addColorStop(0.25, rgba(col, al * 0.6)); g.addColorStop(1, rgba(col, 0));
      c.fillStyle = g;
      c.beginPath(); c.moveTo(0, -wd); c.lineTo(len, 0); c.lineTo(0, wd); c.closePath(); c.fill();
      c.restore();
    };
    for (let k = 0; k < 4; k++) ray(k * Math.PI / 2, (k % 2 ? 22 : 30) * s, 1.1 * s, 0.85 * a);
    for (let k = 0; k < 4; k++) ray(Math.PI / 4 + k * Math.PI / 2, 9 * s, 0.6 * s, 0.35 * a);
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 1.3 * s + 0.4, 0, TAU); c.fill();
    c.restore();
  }

  function paintVista() {
    const cv = mk(W, H), c = cv.getContext('2d'), R = rng(2024);
    paintNebula(c);
    c.globalCompositeOperation = 'lighter';
    // luminous cores where young stars light the clouds
    softBlob(c, 760, 515, 150, '#ff6fb4', 0.1); softBlob(c, 742, 520, 60, '#ffd6ec', 0.12);
    softBlob(c, 905, 70, 140, '#ffb45a', 0.1); softBlob(c, 880, 60, 50, '#fff0c4', 0.1);
    softBlob(c, 120, 150, 150, '#2fd6c6', 0.06);
    softBlob(c, 70, 560, 130, '#3a6cf0', 0.07);
    c.globalCompositeOperation = 'source-over';

    // distant galaxies
    paintGalaxy(c, 236, 246, 150, -0.42, 0.42, 88);
    paintGalaxy(c, 402, 550, 40, 0.32, 0.2, 99);
    paintGalaxy(c, 952 - 70, 382, 26, -0.9, 0.35, 123);

    // dust of faint stars, denser in the river
    for (let i = 0; i < 5200; i++) {
      const x = R() * W, y = R() * H, bm = bandAt(x, y, 120);
      if (R() > 0.28 + 0.72 * bm) continue;
      const a = 0.14 + Math.pow(R(), 2) * 0.55, col = STAR_COLS[(R() * STAR_COLS.length) | 0];
      c.fillStyle = rgba(col, a);
      const s = R() < 0.8 ? 1 : 1.6;
      c.fillRect(x, y, s, s);
    }
    // small stars with a soft glow
    const tw = [];
    for (let i = 0; i < 300; i++) {
      const x = R() * W, y = R() * H, col = STAR_COLS[(R() * STAR_COLS.length) | 0], rr = 0.6 + R() * 0.9;
      c.globalCompositeOperation = 'lighter';
      softBlob(c, x, y, rr * 3.2, col, 0.18);
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = rgba(col, 0.6 + R() * 0.4);
      c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill();
      if (i % 4 === 0) tw.push({ x, y, s: rr * 4 + 2, c: col, f: 0.8 + R() * 2.2, p: R() * TAU, k: 0.55 + R() * 0.45 });
    }
    // medium stars
    for (let i = 0; i < 24; i++) {
      const x = R() * W, y = R() * H, col = STAR_COLS[(R() * STAR_COLS.length) | 0], rr = 1.3 + R() * 0.9;
      c.globalCompositeOperation = 'lighter';
      softBlob(c, x, y, rr * 5, col, 0.24);
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, rr * 0.75, 0, TAU); c.fill();
      tw.push({ x, y, s: rr * 6 + 3, c: col, f: 0.5 + R() * 1.4, p: R() * TAU, k: 0.7, spike: true });
    }
    // an open cluster wrapped in blue reflection haze, a warm one, and a globular cluster
    const cluster = (cx, cy, n, sig, cols, haze) => {
      c.globalCompositeOperation = 'lighter';
      if (haze) softBlob(c, cx, cy, sig * 3.2, haze, 0.14);
      for (let i = 0; i < n; i++) {
        const a = R() * TAU, d = Math.sqrt(-2 * Math.log(1 - R() * 0.995)) * sig, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
        const col = cols[(R() * cols.length) | 0], big = R() < 0.12;
        softBlob(c, x, y, big ? 6 : 2.6, col, big ? 0.5 : 0.35);
        c.fillStyle = '#ffffff'; c.globalAlpha = big ? 1 : 0.75;
        c.beginPath(); c.arc(x, y, big ? 1.2 : 0.55, 0, TAU); c.fill(); c.globalAlpha = 1;
        if (big && R() < 0.5) tw.push({ x, y, s: 9, c: col, f: 1 + R() * 2, p: R() * TAU, k: 0.8, spike: true });
      }
      c.globalCompositeOperation = 'source-over';
    };
    cluster(588, 512, 34, 15, ['#bcd2ff', '#e4ecff', '#9fc0ff'], '#5f8cff');
    cluster(905, 378, 22, 12, ['#fff0d0', '#ffd8a0', '#ffffff'], '#ffb070');
    cluster(380, 66, 18, 10, ['#d8e4ff', '#ffffff'], '#8aa0ff');
    c.globalCompositeOperation = 'lighter';
    softBlob(c, 56, 330, 30, '#fff1d6', 0.22); softBlob(c, 56, 330, 9, '#fffbea', 0.5);
    for (let i = 0; i < 420; i++) {
      const a = R() * TAU, d = Math.sqrt(-2 * Math.log(1 - R() * 0.999)) * 7.5;
      c.fillStyle = rgba(R() < 0.5 ? '#fff4dc' : '#ffe2b0', 0.25 + R() * 0.5);
      c.fillRect(56 + Math.cos(a) * d, 330 + Math.sin(a) * d, 1, 1);
    }
    c.globalCompositeOperation = 'source-over';
    // bright stars with diffraction spikes (kept off the busy centre)
    const SP = [[48, 236, 1.0, '#cfe0ff'], [930, 262, 0.8, '#bff7ec'], [742, 520, 0.95, '#ffd0e4'], [735, 205, 0.7, '#ffe2a8'],
      [300, 178, 0.55, '#ffffff'], [395, 258, 0.45, '#fff0d8'], [22, 420, 0.5, '#d8e4ff'], [160, 30, 0.5, '#ffffff'],
      [612, 82, 0.45, '#cfe0ff'], [858, 572, 0.55, '#ffd8a8'], [258, 588, 0.45, '#bff7ec']];
    const spikes = SP.map(([x, y, s, col]) => { spikeStar(c, x, y, s, col); return { x, y, s, c: col, p: R() * TAU }; });
    // gentle vignette
    const vg = c.createRadialGradient(480, 300, 240, 480, 300, 640);
    vg.addColorStop(0, 'rgba(2,3,12,0)'); vg.addColorStop(1, 'rgba(2,3,12,0.38)');
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
    // glow sprites for the per-frame twinkle
    const sprites = {};
    for (const col of STAR_COLS.concat(['#ffd0e4', '#ffe2a8', '#cfe0ff'])) {
      if (sprites[col]) continue;
      const s = mk(32, 32), x = s.getContext('2d');
      softBlob(x, 16, 16, 16, col, 0.7);
      x.globalCompositeOperation = 'lighter';
      const gl = x.createLinearGradient(0, 16, 32, 16);
      gl.addColorStop(0, rgba(col, 0)); gl.addColorStop(0.5, rgba('#ffffff', 0.9)); gl.addColorStop(1, rgba(col, 0));
      x.fillStyle = gl; x.fillRect(0, 15.3, 32, 1.4);
      const gv = x.createLinearGradient(16, 0, 16, 32);
      gv.addColorStop(0, rgba(col, 0)); gv.addColorStop(0.5, rgba('#ffffff', 0.9)); gv.addColorStop(1, rgba(col, 0));
      x.fillStyle = gv; x.fillRect(15.3, 0, 1.4, 32);
      sprites[col] = s;
    }
    return { cv, tw, spikes, sprites };
  }

  function meteors(ctx, t) {
    const P = 7.5;
    for (let k = 0; k < 2; k++) {
      const T = t + k * 3.7, slot = Math.floor(T / P), local = T - slot * P, sd = slot * 7 + k * 1301;
      const start = h1(sd) * 3, life = 1.0 + h1(sd + 1) * 0.7, age = local - start;
      if (age < 0 || age > life || h1(sd + 9) < 0.25) continue;
      const x0 = 120 + h1(sd + 2) * 720, y0 = 50 + h1(sd + 3) * 230;
      let ang = 2.45 + (h1(sd + 4) - 0.5) * 0.5;
      if (h1(sd + 5) > 0.5) ang = Math.PI - ang;
      const sp = 230 + h1(sd + 6) * 150, hx = x0 + Math.cos(ang) * sp * age, hy = y0 + Math.sin(ang) * sp * age;
      const fade = Math.sin(Math.PI * age / life), len = 40 + 110 * fade;
      const tx = hx - Math.cos(ang) * len, ty = hy - Math.sin(ang) * len;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(hx, hy, tx, ty);
      g.addColorStop(0, rgba('#fffbe8', 0.9 * fade)); g.addColorStop(0.3, rgba('#ffe08a', 0.45 * fade)); g.addColorStop(1, rgba('#7ff0d8', 0));
      ctx.strokeStyle = g; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
      softBlob(ctx, hx, hy, 7, '#fff3c0', 0.7 * fade);
      ctx.restore();
    }
  }

  G.drawStarfield = function (ctx, t) {
    if (t == null) t = G.t || 0;
    if (!vista) vista = paintVista();
    ctx.save();
    ctx.drawImage(vista.cv, 0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (const s of vista.tw) {
      const a = 0.5 + 0.5 * Math.sin(t * s.f + s.p), k = a * a * a * s.k;
      if (k < 0.04) continue;
      ctx.globalAlpha = k;
      const sz = s.spike ? s.s * (0.8 + 0.4 * a) : s.s;
      ctx.drawImage(vista.sprites[s.c] || vista.sprites['#ffffff'], s.x - sz, s.y - sz, sz * 2, sz * 2);
    }
    for (const s of vista.spikes) {
      const a = 0.5 + 0.5 * Math.sin(t * 0.9 + s.p);
      ctx.globalAlpha = 0.25 + 0.35 * a;
      const sz = 20 * s.s * (0.9 + 0.25 * a);
      ctx.drawImage(vista.sprites[s.c] || vista.sprites['#ffffff'], s.x - sz, s.y - sz, sz * 2, sz * 2);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    meteors(ctx, t);
  };

  // =====================================================================================================
  // PLANETS
  // =====================================================================================================
  const TEXW = 384, TEXH = 192;
  const norm = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
  const LD = norm(-0.62, -0.5, 0.6);          // toward the key light (upper left, in front)
  const LB = norm(0.8, 0.3, -0.52);           // cool back light (right, behind)
  const HV = norm(LD[0], LD[1], LD[2] + 1);   // half vector for the specular glint

  // per-size lookup: pixel → texture coordinate, lighting terms, coverage
  const TABLES = {};
  function table(N, tilt) {
    const key = N + '|' + tilt;
    if (TABLES[key]) return TABLES[key];
    const R = N / 2, ct = Math.cos(tilt), st = Math.sin(tilt), cap = N * N;
    const T = { n: 0, PIX: new Int32Array(cap), U: new Float32Array(cap), V: new Float32Array(cap), LIT: new Float32Array(cap), D: new Float32Array(cap),
      S: new Float32Array(cap), RIM: new Float32Array(cap), B: new Float32Array(cap), A: new Float32Array(cap), NZ: new Float32Array(cap) };
    for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
      const sx = (px + 0.5 - R) / R, sy = (py + 0.5 - R) / R, d = Math.sqrt(sx * sx + sy * sy);
      const cov = clamp((1 - d) * R + 0.5, 0, 1);
      if (cov <= 0) continue;
      let nx = sx, ny = sy;
      if (d > 0.999) { nx = sx / d * 0.999; ny = sy / d * 0.999; }
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const qx = nx * ct + ny * st, qy = -nx * st + ny * ct;
      const lat = Math.asin(clamp(-qy, -1, 1)), lon = Math.atan2(qx, nz);
      const k = T.n++;
      T.PIX[k] = py * N + px;
      T.U[k] = lon / TAU + 0.5; T.V[k] = 0.5 - lat / Math.PI;
      const dl = nx * LD[0] + ny * LD[1] + nz * LD[2];
      T.D[k] = dl; T.LIT[k] = smooth(-0.22, 0.62, dl);
      const nh = Math.max(0, nx * HV[0] + ny * HV[1] + nz * HV[2]);
      T.S[k] = Math.pow(nh, 64) * 0.9 + Math.pow(nh, 12) * 0.1;
      T.RIM[k] = 1 - nz; T.B[k] = Math.max(0, nx * LB[0] + ny * LB[1] + nz * LB[2]); T.A[k] = cov; T.NZ[k] = nz;
    }
    return (TABLES[key] = T);
  }

  // bilinear texture sample, u wraps, v clamps (in texels)
  function samp(T, u, v, o) {
    const w = T.w, h = T.h, d = T.data;
    let x = u - 0.5; x -= Math.floor(x / w) * w;
    let y = v - 0.5; y = y < 0 ? 0 : y > h - 1 ? h - 1 : y;
    const x0 = x | 0, fx = x - x0, x1 = x0 + 1 >= w ? 0 : x0 + 1, y0 = y | 0, fy = y - y0, y1 = y0 + 1 < h ? y0 + 1 : y0;
    const a = (y0 * w + x0) << 2, b = (y0 * w + x1) << 2, c = (y1 * w + x0) << 2, e = (y1 * w + x1) << 2;
    const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
    o[0] = d[a] * w00 + d[b] * w10 + d[c] * w01 + d[e] * w11;
    o[1] = d[a + 1] * w00 + d[b + 1] * w10 + d[c + 1] * w01 + d[e + 1] * w11;
    o[2] = d[a + 2] * w00 + d[b + 2] * w10 + d[c + 2] * w01 + d[e + 2] * w11;
    o[3] = d[a + 3] * w00 + d[b + 3] * w10 + d[c + 3] * w01 + d[e + 3] * w11;
  }
  function half(T) {
    const w = T.w >> 1, h = T.h >> 1, d = new Uint8ClampedArray(w * h * 4), s = T.data, sw = T.w;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const a = ((j * 2) * sw + i * 2) * 4, b = a + 4, c = a + sw * 4, e = c + 4, q = (j * w + i) * 4;
      for (let k = 0; k < 4; k++) d[q + k] = (s[a + k] + s[b + k] + s[c + k] + s[e + k]) * 0.25;
    }
    return { w, h, data: d };
  }
  const mips = (T) => { const a = half(T), b = half(a); return [T, a, b]; };

  const PL = {};
  const c01 = (h) => hex(h).map((v) => v / 255);
  function def(id, o) {
    const P = Object.assign({
      id, tilt: 0.3, spin: 0.012, cloudSpin: 0.017, sun: '#fff8ee', amb: '#0c1326', atmo: '#9fd8ff', atmoK: 0.55, back: '#4a6ad0', backK: 0.55,
      specK: 0, sunset: 0, emitK: 0, shadowK: 0.3, halo: 0.6, haloExt: 1.32, gloss: 0.12, moons: [], hasC: true, hasE: false, fb: ['#9ad0ff', '#3a6aa8', '#0c1a3a'],
    }, o);
    P.sunRGB = c01(P.sun); P.ambRGB = c01(P.amb); P.atmoRGB = hex(P.atmo); P.backRGB = hex(P.back);
    P.buf = {}; P.ready = false; P.row = -1; P.queued = false;
    PL[id] = P;
    return P;
  }

  // ---------------------------------------------------------------- baking (progressive, in the background)
  function bakeRows(P, rows) {
    if (P.ready) return;
    if (P.row < 0) {
      if (P.init) P.init();
      const n = TEXW * TEXH * 4;
      P._S = new Uint8ClampedArray(n); P._C = P.hasC ? new Uint8ClampedArray(n) : null; P._E = P.hasE ? new Uint8ClampedArray(n) : null;
      P.row = 0;
    }
    const s = [0, 0, 0, 0], c = [0, 0, 0, 0], e = [0, 0, 0, 0], S = P._S, C = P._C, E = P._E;
    const end = Math.min(TEXH, P.row + rows);
    for (let j = P.row; j < end; j++) {
      const lat = Math.PI / 2 - ((j + 0.5) / TEXH) * Math.PI, cl = Math.cos(lat), sl = Math.sin(lat);
      for (let i = 0; i < TEXW; i++) {
        const lon = ((i + 0.5) / TEXW) * TAU, x = cl * Math.cos(lon), z = cl * Math.sin(lon);
        s[0] = s[1] = s[2] = s[3] = 0; c[0] = c[1] = c[2] = 255; c[3] = 0; e[0] = e[1] = e[2] = 0;
        P.gen(x, sl, z, lat, lon, s, c, e);
        const q = (j * TEXW + i) * 4;
        S[q] = s[0]; S[q + 1] = s[1]; S[q + 2] = s[2]; S[q + 3] = s[3];
        if (C) { C[q] = c[0]; C[q + 1] = c[1]; C[q + 2] = c[2]; C[q + 3] = c[3]; }
        if (E) { E[q] = e[0]; E[q + 1] = e[1]; E[q + 2] = e[2]; E[q + 3] = 255; }
      }
    }
    P.row = end;
    if (P.row >= TEXH) {
      P.tex = mips({ w: TEXW, h: TEXH, data: S });
      P.cloud = C ? mips({ w: TEXW, h: TEXH, data: C }) : null;
      P.emit = E ? mips({ w: TEXW, h: TEXH, data: E }) : null;
      P._S = P._C = P._E = null;
      P.ready = true;
    }
  }
  const bakeAll = (P) => { while (!P.ready) bakeRows(P, TEXH); };
  const queue = [];
  let working = false;
  function request(P) { if (P.ready || P.queued) return; P.queued = true; queue.push(P); pump(); }
  function pump() { if (!working && queue.length) { working = true; setTimeout(work, 0); } }
  function work() {
    const t0 = now();
    try {
      while (queue.length && now() - t0 < 10) { const P = queue[0]; bakeRows(P, 6); if (P.ready) queue.shift(); }
    } catch (err) { console.error('space art bake', err); queue.shift(); }
    working = false;
    pump();
  }

  // ---------------------------------------------------------------- shading one globe
  const tA = new Float32Array(4), tC = new Float32Array(4), tS = new Float32Array(4), tE = new Float32Array(4), tI = new Float32Array(4);
  function shade(P, T, img, t, lv) {
    if (P.custom) return P.custom(P, T, img, t, lv);
    const S = P.tex[lv], C = P.cloud ? P.cloud[lv] : null, E = P.emit ? P.emit[lv] : null, w = S.w, h = S.h, out = img.data;
    const off = fract(-t * P.spin) * w, offC = fract(-t * P.cloudSpin) * w, shd = w * 0.0065;
    const amb = P.ambRGB, sun = P.sunRGB, atm = P.atmoRGB, bk = P.backRGB, ek0 = P.emitK * (P.pulse ? P.pulse(t) : 1);
    const specK = P.specK * 255, atmoK = P.atmoK, backK = P.backK, sunset = P.sunset, shadowK = P.shadowK;
    for (let k = 0; k < T.n; k++) {
      const u = T.U[k] * w, v = T.V[k] * h;
      samp(S, u + off, v, tA);
      let r = tA[0], g = tA[1], b = tA[2], ca = 0;
      const spm = tA[3] / 255;
      if (C) {
        samp(C, u + offC, v, tC); ca = tC[3] / 255;
        samp(C, u + offC + shd, v + shd * 0.4, tS);
        const sh = 1 - (tS[3] / 255) * shadowK * (1 - ca);
        r = (r * sh) + (tC[0] - r * sh) * ca; g = (g * sh) + (tC[1] - g * sh) * ca; b = (b * sh) + (tC[2] - b * sh) * ca;
      }
      const lit = T.LIT[k];
      let lr = amb[0] + lit * sun[0], lg = amb[1] + lit * sun[1], lb = amb[2] + lit * sun[2];
      if (sunset) { const z = (T.D[k] - 0.05) * 7, sb = Math.exp(-z * z) * sunset; lr += sb * 0.3; lg += sb * 0.04; lb -= sb * 0.2; }
      r *= lr; g *= lg; b *= lb;
      if (specK) { const sp = T.S[k] * spm * (1 - ca) * specK; r += sp; g += sp; b += sp * 0.94; }
      const rim = T.RIM[k], sc = rim * rim * (0.35 + 0.65 * rim) * atmoK * (0.18 + 0.82 * lit);
      r += (atm[0] - r) * sc; g += (atm[1] - g) * sc; b += (atm[2] - b) * sc;
      const bl = rim * rim * rim * T.B[k] * backK;
      r += bk[0] * bl; g += bk[1] * bl; b += bk[2] * bl;
      if (E) { samp(E, u + off, v, tE); const ek = ek0 * (1 - 0.55 * lit) * (1 - ca * 0.6); r += tE[0] * ek; g += tE[1] * ek; b += tE[2] * ek; }
      const q = T.PIX[k] << 2;
      out[q] = r; out[q + 1] = g; out[q + 2] = b; out[q + 3] = T.A[k] * 255;
    }
  }

  function globe(ctx, P, x, y, r, t) {
    const m = ctx.getTransform ? ctx.getTransform() : { a: 1, b: 0, c: 0, d: 1 };
    const sc = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
    let N = 2 * r * sc;
    N = N <= 96 ? Math.ceil(N / 4) * 4 : Math.ceil(N / 8) * 8;
    N = clamp(N, 12, 256);
    let B = P.buf[N];
    if (!B) {
      const cv = mk(N, N), cx = cv.getContext('2d');
      B = P.buf[N] = { cv, cx, img: cx.createImageData(N, N), t: null, tab: table(N, P.tilt) };
    }
    if (B.t === null || Math.abs(t - B.t) >= 0.024) {
      let lv = 0;
      while (lv < 2 && P.tex[lv].w / (Math.PI * N) > 1.25) lv++;
      shade(P, B.tab, B.img, t, lv);
      B.cx.putImageData(B.img, 0, 0);
      B.t = t;
    }
    ctx.drawImage(B.cv, x - r, y - r, 2 * r, 2 * r);
  }

  // ---------------------------------------------------------------- canvas helpers for the overlays
  function glowDot(ctx, x, y, r, col, a) {
    if (a <= 0.003 || r <= 0) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(0.35, rgba(col, a * 0.45)); g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  function sparkle(ctx, x, y, s, col, a) {
    if (a <= 0.01 || s <= 0.2) return;
    ctx.fillStyle = rgba(col, a);
    ctx.beginPath();
    ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x, y, x + s, y); ctx.quadraticCurveTo(x, y, x, y + s);
    ctx.quadraticCurveTo(x, y, x - s, y); ctx.quadraticCurveTo(x, y, x, y - s); ctx.fill();
  }
  function halo(ctx, P, x, y, r) {
    const ox = x + LD[0] * r * 0.07, oy = y + LD[1] * r * 0.07, R = r * P.haloExt, k = P.halo;
    const g = ctx.createRadialGradient(ox, oy, r * 0.9, ox, oy, R);
    g.addColorStop(0, rgba(P.atmo, 0.62 * k)); g.addColorStop(0.14, rgba(P.atmo, 0.42 * k));
    g.addColorStop(0.42, rgba(P.atmo, 0.12 * k)); g.addColorStop(1, rgba(P.atmo, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ox, oy, R, 0, TAU); ctx.fill();
  }
  function limb(ctx, P, x, y, r) {
    const g = ctx.createLinearGradient(x + LD[0] * r, y + LD[1] * r, x - LD[0] * r, y - LD[1] * r);
    g.addColorStop(0, rgba('#ffffff', 0.55 * P.halo)); g.addColorStop(0.18, rgba(P.atmo, 0.55 * P.halo));
    g.addColorStop(0.5, rgba(P.atmo, 0.05)); g.addColorStop(1, rgba(P.back, 0.25 * P.backK));
    ctx.strokeStyle = g; ctx.lineWidth = Math.max(0.8, r * 0.03);
    ctx.beginPath(); ctx.arc(x, y, r - ctx.lineWidth * 0.4, 0, TAU); ctx.stroke();
    if (P.gloss > 0 && r > 8) glowDot(ctx, x + LD[0] * r * 0.42, y + LD[1] * r * 0.42, r * 0.5, '#ffffff', P.gloss);
  }
  function fallback(ctx, P, x, y, r) {
    const g = ctx.createRadialGradient(x + LD[0] * r * 0.4, y + LD[1] * r * 0.4, r * 0.05, x, y, r);
    g.addColorStop(0, P.fb[0]); g.addColorStop(0.55, P.fb[1]); g.addColorStop(1, P.fb[2]);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  // a small shaded moon; irregular = captured asteroid
  function moon(ctx, x, y, r, o, seed) {
    if (r < 0.6) return;
    ctx.save();
    ctx.beginPath();
    if (o.irregular) {
      const n = 14, pts = [];
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = 0.78 + 0.3 * h1(seed * 31 + i); pts.push([x + Math.cos(a) * r * k * 1.15, y + Math.sin(a) * r * k * 0.9]); }
      ctx.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
      for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
      ctx.closePath();
    } else ctx.arc(x, y, r, 0, TAU);
    const g = ctx.createRadialGradient(x + LD[0] * r * 0.5, y + LD[1] * r * 0.5, r * 0.08, x + LD[0] * r * 0.1, y + LD[1] * r * 0.1, r * 1.3);
    g.addColorStop(0, o.hi || '#ffffff'); g.addColorStop(0.35, o.c); g.addColorStop(0.8, o.d); g.addColorStop(1, '#05060f');
    ctx.fillStyle = g; ctx.fill();
    if (r > 3.5) {
      ctx.clip();
      for (let i = 0; i < 5; i++) {
        const a = h1(seed * 17 + i) * TAU, d = h1(seed * 13 + i) * r * 0.7, cr = r * (0.12 + 0.16 * h1(seed * 7 + i));
        const cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d;
        ctx.fillStyle = 'rgba(10,12,30,0.22)'; ctx.beginPath(); ctx.arc(cx, cy, cr, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = Math.max(0.5, cr * 0.25);
        ctx.beginPath(); ctx.arc(cx, cy, cr, Math.PI * 0.75, Math.PI * 1.75); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = Math.max(0.6, r * 0.08);
      ctx.beginPath(); ctx.arc(x, y, r * 0.92, Math.PI * 0.95, Math.PI * 1.55); ctx.stroke();
    }
    ctx.restore();
  }
  function orbit(o, x, y, r, t) {
    const ph = o.ph + t * o.sp, ex = Math.cos(ph) * o.a * r, ey = Math.sin(ph) * o.b * r, ct = Math.cos(o.tilt), st = Math.sin(o.tilt);
    return { x: x + ex * ct - ey * st, y: y + ex * st + ey * ct, front: Math.sin(ph) > 0, depth: Math.sin(ph) };
  }
  function moons(ctx, P, x, y, r, t, front) {
    P.moons.forEach((o, i) => {
      const p = orbit(o, x, y, r, t);
      if (p.front !== front) return;
      const mr = r * o.r * (1 + 0.08 * p.depth);
      if (o.glow) glowDot(ctx, p.x, p.y, mr * 3, o.glow, 0.35);
      moon(ctx, p.x, p.y, mr, o, i + 3 + P.id.length);
    });
  }
  // a ring as stacked translucent elliptic bands; back = the far half (drawn before the globe)
  function ringHalf(ctx, x, y, r, R, back) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(R.tilt);
    const a0 = back ? Math.PI : 0, a1 = back ? TAU : Math.PI;
    for (const bd of R.bands) {
      const i0 = r * bd[0], i1 = r * bd[1];
      ctx.beginPath();
      ctx.ellipse(0, 0, i1, i1 * R.flat, 0, a0, a1);
      ctx.ellipse(0, 0, i0, i0 * R.flat, 0, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = rgba(bd[2], bd[3] * (back ? 0.8 : 1));
      ctx.fill();
    }
    ctx.restore();
  }
  function makeBands(seed, r0, r1, cols, aMin, aMax, gaps) {
    const R = rng(seed), out = [], n = 14;
    for (let i = 0; i < n; i++) {
      const a = r0 + (r1 - r0) * (i / n), b = r0 + (r1 - r0) * ((i + 1) / n), mid = (a + b) / 2;
      let al = aMin + (aMax - aMin) * R();
      for (const gp of gaps || []) if (Math.abs(mid - gp) < (r1 - r0) / n) al *= 0.15;
      out.push([a, b + 0.002, cols[i % cols.length], al]);
    }
    return out;
  }
  // a surface feature → screen position (follows the surface rotation)
  const PJ = { x: 0, y: 0, z: 0, l: 0 };
  function proj(P, lat, lon, t, x, y, r) {
    const u0 = fract(lon / TAU + t * P.spin), lv = u0 * TAU - Math.PI, cl = Math.cos(lat);
    const qx = cl * Math.sin(lv), qy = -Math.sin(lat), nz = cl * Math.cos(lv), ct = Math.cos(P.tilt), st = Math.sin(P.tilt);
    const nx = qx * ct - qy * st, ny = qx * st + qy * ct;
    PJ.x = x + nx * r; PJ.y = y + ny * r; PJ.z = nz; PJ.l = nx * LD[0] + ny * LD[1] + nz * LD[2];
    return PJ;
  }
  const clipDisk = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip(); };
  const randSites = (seed, n) => { const R = rng(seed), out = []; for (let i = 0; i < n; i++) out.push({ lon: R() * TAU, lat: Math.asin(R() * 2 - 1), a: R(), b: R(), c: R() }); return out; };

  // ---------------------------------------------------------------- 翠原星 verda · lush moss world
  const V_SEA = ramp([[0, '#4fd2bc'], [0.22, '#2aaab0'], [0.55, '#1a7a9c'], [1, '#124a78']]);
  const V_LAND = ramp([[0, '#d9cc6e'], [0.22, '#aad65e'], [0.48, '#62bc4e'], [0.74, '#399146'], [1, '#236838']]);
  const C_SAND = hex('#e6dc96'), C_MOSSHI = hex('#86b07a'), C_LAKE = hex('#4fc6d2'), C_POLLEN = hex('#f2e27a'), C_ICE = hex('#effcf6');
  def('verda', {
    tilt: 0.36, spin: 0.011, cloudSpin: 0.018, atmo: '#a6f7d6', atmoK: 0.6, back: '#5ad0ff', backK: 0.5, specK: 0.85, sunset: 0.8, shadowK: 0.35,
    halo: 0.62, fb: ['#bff0a0', '#4fae5a', '#123a3a'],
    moons: [{ a: 1.62, b: 0.34, tilt: -0.24, sp: 0.21, ph: 1.15, r: 0.16, c: '#d8d2f2', d: '#4a4672', hi: '#ffffff' }],
    gen(x, y, z, lat, lon, s, c) {
      const wx = NB.fbm(x * 1.4 + 3.1, y * 1.4, z * 1.4, 3), wy = NB.fbm(x * 1.4, y * 1.4 + 7.7, z * 1.4, 3);
      const hg = NA.fbm(x * 1.7 + wx * 0.8, y * 1.7 + wy * 0.8, z * 1.7 - wx * 0.5, 5) + 0.085;
      const fine = NC.fbm(x * 10, y * 10, z * 10, 2);
      if (hg < 0) { rampAt(V_SEA, smooth(0, 0.26, -hg), s); s[3] = 255; }
      else {
        const m = NC.fbm(x * 2.4 + 4.4, y * 2.4, z * 2.4, 3) + fine * 0.2;
        rampAt(V_LAND, 0.58 + m * 1.5, s);
        mixc(s, C_MOSSHI, smooth(0.17, 0.3, hg) * 0.6);
        scl(s, 0.86 + 0.32 * (fine + 0.35));
        mixc(s, C_SAND, (1 - smooth(0.004, 0.022, hg)) * 0.85);
        const lake = smooth(0.19, 0.23, NC.fbm(x * 5.2 + 9, y * 5.2, z * 5.2, 3)) * smooth(0.03, 0.06, hg);
        mixc(s, C_LAKE, lake);
        if (fine > 0.2 && m < 0.02) mixc(s, C_POLLEN, 0.4);
        s[3] = 25 + lake * 210;
      }
      const pole = Math.abs(y) + NB.fbm(x * 4, y * 4, z * 4, 3) * 0.14;
      if (pole > 0.9) { mixc(s, C_ICE, smooth(0.9, 0.95, pole)); s[3] = Math.max(s[3], 90); }
      const cq = NC.fbm(x * 2.1 + wy * 1.3, y * 2.6 + wx * 1.3, z * 2.1, 5) + Math.cos(lat * 5.5) * 0.07;
      c[3] = smooth(0.03, 0.3, cq) * 238;
    },
    post(ctx, x, y, r, t) { // pollen-like motes drifting in the upper air
      if (r < 16) return;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) {
        const a = h1(i + 5) * TAU + t * (0.05 + 0.04 * h1(i + 9)), rr = r * (1.03 + 0.12 * h1(i + 2));
        const tw = 0.5 + 0.5 * Math.sin(t * (1.3 + h1(i) * 2) + i * 2.1);
        glowDot(ctx, x + Math.cos(a) * rr, y + Math.sin(a) * rr, r * 0.05, '#f6ff9a', 0.55 * tw);
      }
      ctx.restore();
    },
  });

  // ---------------------------------------------------------------- 澜海星 marea · ocean world with cyclones
  const M_SEA = ramp([[0, '#0a2c74'], [0.28, '#1356b0'], [0.52, '#1d8ad6'], [0.72, '#28b8e0'], [0.88, '#5ee4dc'], [1, '#b0f8ea']]);
  const C_PALM = hex('#5fbf6a'), C_BEACH = hex('#f4e2a6'), C_BIO = hex('#7ffcff');
  const MV = [vtx(0.9, 0.5, 0.46, 4.2, 0.05), vtx(3.7, -0.42, 0.52, -4.6, 0.06), vtx(5.4, 0.18, 0.3, 3.8, 0.04)];
  def('marea', {
    tilt: -0.28, spin: 0.009, cloudSpin: 0.016, atmo: '#8fdcff', atmoK: 0.7, back: '#6a8cff', backK: 0.55, specK: 1.0, sunset: 0.6, shadowK: 0.4,
    hasE: true, emitK: 1.0, pulse: (t) => 0.75 + 0.25 * Math.sin(t * 1.3), halo: 0.7, fb: ['#a8e8ff', '#2a78d0', '#081c48'],
    moons: [{ a: 1.72, b: 0.3, tilt: 0.2, sp: 0.15, ph: 2.25, r: 0.2, c: '#e2f0ff', d: '#3a5a8a', hi: '#ffffff' },
      { a: 1.38, b: 0.42, tilt: -0.42, sp: 0.33, ph: 4.0, r: 0.085, c: '#c8cede', d: '#3a3e58' }],
    gen(x, y, z, lat, lon, s, c, e) {
      const wx = NB.fbm(x * 1.5 + 2.2, y * 1.5, z * 1.5, 3), wy = NB.fbm(x * 1.5, y * 1.5 + 5.1, z * 1.5, 3);
      const d = NA.fbm(x * 1.6 + wx, y * 1.6 + wy, z * 1.6 - wx * 0.6, 5);
      const rg = NA.ridge(x * 2.3 + 5 + wy * 0.7, y * 2.3, z * 2.3 + wx * 0.7, 4);
      const sh = Math.max(smooth(-0.02, 0.28, d), smooth(0.76, 0.9, rg) * 0.85 * smooth(-0.2, 0.02, d));
      rampAt(M_SEA, 0.22 + sh * 0.78 + Math.min(0, d + 0.16) * 1.1, s);
      const isl = Math.max(smooth(0.285, 0.3, d), smooth(0.895, 0.91, rg) * smooth(-0.02, 0.08, d));
      if (isl > 0) { const inner = Math.max(smooth(0.31, 0.36, d), smooth(0.915, 0.94, rg) * 0.8); SC[0] = C_BEACH[0]; SC[1] = C_BEACH[1]; SC[2] = C_BEACH[2]; mixc(SC, C_PALM, inner); mixc(s, SC, isl); }
      s[3] = 255 * (1 - isl) + 25 * isl;
      // bioluminescent jelly-lamps in the shallows (glow on the night side)
      const gx = x * 30, gy = y * 30, gz = z * 30, ix = Math.floor(gx), iy = Math.floor(gy), iz = Math.floor(gz);
      if (ih(ix, iy, iz, 5) < 0.6 * sh) {
        const ox = ix + 0.3 + 0.4 * ih(ix, iy, iz, 6) - gx, oy = iy + 0.3 + 0.4 * ih(ix, iy, iz, 7) - gy, oz = iz + 0.3 + 0.4 * ih(ix, iy, iz, 8) - gz;
        const bb = Math.exp(-(ox * ox + oy * oy + oz * oz) * 30) * (0.6 + 0.4 * ih(ix, iy, iz, 9));
        e[0] = C_BIO[0] * bb; e[1] = C_BIO[1] * bb; e[2] = C_BIO[2] * bb;
      }
      const q = twist(x, y, z, MV), nn = NC.fbm(q[0] * 2.6, q[1] * 3.6, q[2] * 2.6, 5);
      const streak = smooth(0.05, 0.28, nn + Math.cos(lat * 6) * 0.06) * 0.85;
      c[3] = Math.max(streak * q[3], cyclone(x, y, z, MV, nn)) * 245;
    },
  });

  // ---------------------------------------------------------------- 炽岩星 pyra · cracked volcanic world
  const P_ROCK = ramp([[0, '#0d0706'], [0.4, '#1f110d'], [0.72, '#36211a'], [1, '#56443a']]);
  const P_HEAT = ramp([[0, '#000000'], [0.22, '#3a0602'], [0.48, '#bc2c08'], [0.7, '#ff7418'], [0.86, '#ffbe3c'], [1, '#fff4b4']]);
  const P_ALB = ramp([[0, '#2a1410'], [0.5, '#9c2c0c'], [1, '#ff9c3c']]);
  const C_SCORCH = hex('#5a2212'), C_ASH = hex('#6e5a4e');
  def('pyra', {
    tilt: 0.22, spin: 0.01, cloudSpin: 0.014, atmo: '#ff8a4a', atmoK: 0.5, back: '#ff5a3a', backK: 0.6, amb: '#140a10', sun: '#ffe8d8',
    hasE: true, emitK: 1.15, pulse: (t) => 0.86 + 0.14 * Math.sin(t * 1.7) + 0.05 * Math.sin(t * 4.3), shadowK: 0.5, halo: 0.6, gloss: 0.06,
    fb: ['#ffb070', '#a2300e', '#1a0806'],
    moons: [{ a: 1.55, b: 0.3, tilt: 0.32, sp: 0.26, ph: 0.9, r: 0.11, c: '#8a6e62', d: '#2a1814' }],
    init() { this.vol = randSites(303, 6); this.vol.forEach((v) => { const cl = Math.cos(v.lat); v.x = cl * Math.cos(v.lon); v.y = Math.sin(v.lat); v.z = cl * Math.sin(v.lon); }); },
    gen(x, y, z, lat, lon, s, c, e) {
      const wx = NB.fbm(x * 1.8, y * 1.8, z * 1.8 + 3, 3), wy = NB.fbm(x * 1.8 + 4, y * 1.8, z * 1.8, 3);
      const w1 = worley(x * 2.4 + wx * 0.7, y * 2.4 + wy * 0.7, z * 2.4, 11), e1 = w1[1] - w1[0], f1 = w1[0];
      const w2 = worley(x * 5.8 + wy * 0.5, y * 5.8 + wx * 0.5, z * 5.8, 23), e2 = w2[1] - w2[0];
      const crack = 1 - smooth(0.0, 0.085, e1);
      const crack2 = (1 - smooth(0.0, 0.06, e2)) * smooth(-0.06, 0.18, NC.fbm(x * 2.6, y * 2.6, z * 2.6, 3));
      const lf = NA.fbm(x * 1.3 + wx, y * 1.3 + wy, z * 1.3, 5), lake = smooth(0.17, 0.26, lf);
      const skin = smooth(0.02, 0.22, NC.fbm(x * 9, y * 9, z * 9, 3));
      let heat = Math.max(crack * 0.95, crack2 * 0.62, lake * (0.9 - skin * 0.65));
      rampAt(P_ROCK, 0.45 + NA.fbm(x * 5, y * 5, z * 5, 4) * 1.4 + smooth(0.1, 0.6, f1) * 0.25, s);
      mixc(s, C_SCORCH, (1 - smooth(0, 0.2, e1)) * 0.45);
      const vol = this.vol;
      for (let i = 0; i < vol.length; i++) {
        const v = vol[i], dd = x * v.x + y * v.y + z * v.z;
        if (dd < 0.99) continue;
        const rho = Math.acos(Math.min(1, dd));
        mixc(s, C_ASH, (1 - rho / 0.14) * 0.55);
        if (rho < 0.03) heat = Math.max(heat, 1 - rho / 0.03);
        else if (rho < 0.045) scl(s, 0.6);
      }
      rampAt(P_ALB, heat, SC); mixc(s, SC, heat * 0.9);
      rampAt(P_HEAT, heat, e);
      s[3] = heat * 90;
      c[0] = 62; c[1] = 44; c[2] = 40;
      c[3] = smooth(0.12, 0.42, NB.fbm(x * 2.2 + 3, y * 3.0, z * 2.2, 5)) * 150;
    },
    pre(ctx, x, y, r, t) { glowDot(ctx, x, y, r * 1.7, '#ff4a1a', 0.18 + 0.04 * Math.sin(t * 1.7)); },
    post(ctx, x, y, r, t) { // embers lifting off the limb
      if (r < 14) return;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) {
        const ph = fract(t * (0.22 + 0.1 * h1(i + 40)) + h1(i + 50)), a = -Math.PI * (0.1 + 0.8 * h1(i + 60));
        const rr = r * (1 + ph * 0.32), px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr - ph * r * 0.15;
        glowDot(ctx, px, py, r * 0.06 * (1 - ph * 0.5), '#ffb040', 0.8 * Math.sin(Math.PI * ph));
      }
      ctx.restore();
    },
  });

  // ---------------------------------------------------------------- 霆云星 volta · banded thunder world
  const VB = ramp([[0, '#1d1a4e'], [0.13, '#3a2f8e'], [0.26, '#5a64b8'], [0.37, '#cdbf9c'], [0.48, '#ffeaa8'], [0.6, '#f2c232'], [0.72, '#d6882a'], [0.86, '#583a8c'], [1, '#1d1a4e']]);
  const VS = ramp([[0, '#1a1240'], [0.12, '#fff7d6'], [0.3, '#ffd84a'], [0.55, '#e48c2a'], [0.8, '#7a4aa0'], [1, '#3a2c80']]);
  const VV = [vtx(2.1, -0.38, 0.34, 8, 0.04), vtx(4.9, 0.55, 0.16, -6, 0.02), vtx(0.6, 0.2, 0.1, 5, 0.0)];
  def('volta', {
    tilt: -0.18, spin: 0.016, cloudSpin: 0.026, atmo: '#ffe58a', atmoK: 0.45, back: '#9a7aff', backK: 0.75, amb: '#100e2a', specK: 0, shadowK: 0.25,
    halo: 0.55, fb: ['#fff0a0', '#c89a30', '#1d1a4e'],
    moons: [{ a: 1.75, b: 0.24, tilt: -0.12, sp: 0.18, ph: 1.9, r: 0.13, c: '#f4e6b8', d: '#5a4a3a', hi: '#ffffff' },
      { a: 1.42, b: 0.4, tilt: 0.38, sp: 0.31, ph: 3.6, r: 0.075, c: '#b8c0e8', d: '#2a2e58' }],
    init() { this.bolts = randSites(404, 16); },
    gen(x, y, z, lat, lon, s, c) {
      const q = twist(x, y, z, VV), qx = q[0], qy = q[1], qz = q[2], ring = q[5];
      const wx = NB.fbm(qx * 2.0, qy * 2.0, qz * 2.0, 4);
      const sb = qy * 3.4 + wx * 0.5 + NA.fbm(qx * 1.3, qy * 6.0, qz * 1.3, 4) * 0.45;
      rampAt(VB, fract(sb * 0.5 + 0.25), s);
      scl(s, 0.84 + 0.34 * (NC.fbm(qx * 7, qy * 11, qz * 7, 3) + 0.3));
      if (ring < 1) { rampAt(VS, ring + NC.fbm(qx * 9, qy * 9, qz * 9, 2) * 0.15, SC); mixc(s, SC, 1 - smooth(0.72, 1, ring)); }
      c[0] = 255; c[1] = 246; c[2] = 216;
      c[3] = smooth(0.1, 0.42, NC.fbm(x * 1.6 + 2, y * 7.5, z * 1.6, 4)) * 95;
    },
    post(ctx, x, y, r, t) { // lightning flickering inside the cloud tops, aurora over the pole
      if (!this.ready) return;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (r > 14) {
        ctx.lineWidth = Math.max(1, r * 0.05);
        for (let i = 0; i < 28; i++) {
          const lon = (i / 28) * TAU, p = proj(this, Math.PI / 2 - 0.32 - 0.04 * Math.sin(lon * 3 + t), lon, t, x, y, r);
          if (p.z < 0) continue;
          const ax = p.x, ay = p.y, q = proj(this, Math.PI / 2 - 0.32 - 0.04 * Math.sin((lon + TAU / 28) * 3 + t), lon + TAU / 28, t, x, y, r);
          const a = (0.18 + 0.14 * Math.sin(t * 2.1 + i * 0.7)) * Math.min(1, p.z * 3);
          ctx.strokeStyle = rgba(i % 2 ? '#8affd4' : '#9fd8ff', a);
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(q.x, q.y - r * 0.04); ctx.stroke();
        }
      }
      clipDisk(ctx, x, y, r);
      for (let i = 0; i < this.bolts.length; i++) {
        const b = this.bolts[i], cyc = 2.2 + b.a * 3.4, tt = fract((t + b.b * 9) / cyc) * cyc;
        if (tt > 0.24) continue;
        const k = tt < 0.05 ? 1 : tt < 0.09 ? 0.25 : tt < 0.16 ? 0.85 : 0.35 * (1 - (tt - 0.16) / 0.08);
        const p = proj(this, b.lat, b.lon, t, x, y, r);
        if (p.z < 0.08) continue;
        const px = p.x, py = p.y, vis = Math.min(1, p.z * 2.2);
        glowDot(ctx, px, py, r * 0.3, '#bfe8ff', 0.42 * k * vis);
        glowDot(ctx, px, py, r * 0.1, '#ffffff', 0.9 * k * vis);
        if (r > 22 && k > 0.5) {
          ctx.strokeStyle = rgba('#f4fbff', 0.85 * k * vis); ctx.lineWidth = Math.max(0.7, r * 0.012);
          for (let br = 0; br < 3; br++) {
            let ax = px, ay = py, ang = b.c * TAU + br * 2.1;
            ctx.beginPath(); ctx.moveTo(ax, ay);
            for (let sgi = 0; sgi < 4; sgi++) { ang += (h1(i * 31 + br * 7 + sgi) - 0.5) * 1.6; const L = r * (0.07 + 0.05 * h1(i * 11 + sgi + br)) * p.z; ax += Math.cos(ang) * L; ay += Math.sin(ang) * L * p.z; ctx.lineTo(ax, ay); }
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    },
  });

  // ---------------------------------------------------------------- 嶙峋星 terron · strata, canyons, crystals
  const T_STRATA = ramp([[0, '#9a4a2c'], [0.14, '#c7803f'], [0.28, '#e3b574'], [0.4, '#f0d6a2'], [0.52, '#cf9452'], [0.66, '#7a4e33'], [0.8, '#b0603a'], [0.9, '#d9a066'], [1, '#9a4a2c']]);
  const T_GROUND = ramp([[0, '#5a2e20'], [0.25, '#9a4a2c'], [0.48, '#c47a3e'], [0.68, '#dca868'], [0.86, '#ecd0a0'], [1, '#f6e6c4']]);
  const C_RIM = hex('#fbe8c0'), C_FLOOR = hex('#30140e'), C_CRY1 = hex('#7ff4ff'), C_CRY2 = hex('#c49cff');
  def('terron', {
    tilt: 0.42, spin: 0.008, cloudSpin: 0.012, atmo: '#ffcf96', atmoK: 0.32, back: '#7a9cff', backK: 0.5, amb: '#120e18', specK: 0.9, shadowK: 0.3,
    hasE: true, emitK: 0.9, halo: 0.36, haloExt: 1.22, fb: ['#f0c890', '#a4602e', '#2a140c'],
    moons: [{ a: 1.6, b: 0.32, tilt: 0.26, sp: 0.2, ph: 2.6, r: 0.15, c: '#b49a7a', d: '#3a2a22', hi: '#f0e0c8', irregular: true }],
    init() {
      // crystal clusters sit in the canyons
      const R = rng(505), out = [];
      let guard = 0;
      while (out.length < 40 && guard++ < 4000) {
        const lon = R() * TAU, lat = Math.asin(R() * 2 - 1), cl = Math.cos(lat), x = cl * Math.cos(lon), y = Math.sin(lat), z = cl * Math.sin(lon);
        const wx = NB.fbm(x * 1.6 + 1, y * 1.6, z * 1.6, 3), wy = NB.fbm(x * 1.6, y * 1.6 + 2, z * 1.6, 3);
        const rg = NA.ridge(x * 1.45 + wx * 0.9, y * 1.45 + wy * 0.9, z * 1.45, 4);
        if (rg < 0.7) continue;
        out.push({ lon, lat, x, y, z, a: R(), b: R(), c: R() });
      }
      this.cry = out;
    },
    gen(x, y, z, lat, lon, s, c, e) {
      const wx = NB.fbm(x * 1.6 + 1, y * 1.6, z * 1.6, 3), wy = NB.fbm(x * 1.6, y * 1.6 + 2, z * 1.6, 3);
      const hg = NA.fbm(x * 1.5 + wx * 0.6, y * 1.5 + wy * 0.6, z * 1.5, 5);
      // desert plates in rust → ochre → sand, stepped into mesas (topographic terraces read as banded rock)
      rampAt(T_GROUND, 0.5 + hg * 1.7 + NC.fbm(x * 4, y * 4, z * 4, 3) * 0.25, s);
      const tq = fract(hg * 7 + 0.5);
      scl(s, 0.95 + 0.16 * smooth(0.86, 0.98, tq) - 0.16 * (1 - smooth(0, 0.09, tq)) + NC.fbm(x * 14, y * 14, z * 14, 2) * 0.1);
      // canyon network: dark floors, walls striped with strata, sunlit rims
      const rg = NA.ridge(x * 1.45 + wx * 0.9, y * 1.45 + wy * 0.9, z * 1.45, 4);
      const wall = smooth(0.66, 0.74, rg), cn = smooth(0.78, 0.86, rg), rim = smooth(0.6, 0.66, rg) * (1 - wall);
      if (wall > 0) { rampAt(T_STRATA, fract(rg * 9 + hg * 2), SC); scl(SC, 0.85); mixc(s, SC, wall * (1 - cn)); }
      mixc(s, C_RIM, rim * 0.45); mixc(s, C_FLOOR, cn * 0.9);
      s[3] = 18;
      const cry = this.cry;
      for (let i = 0; i < cry.length; i++) {
        const k = cry[i], dd = x * k.x + y * k.y + z * k.z;
        if (dd < 0.9975) continue;
        const f = 1 - Math.acos(Math.min(1, dd)) / 0.0707;
        if (f <= 0) continue;
        const facet = 0.6 + 0.4 * ih((x * 160) | 0, (y * 160) | 0, (z * 160) | 0, 3);
        const col = k.a < 0.55 ? C_CRY1 : C_CRY2, m = smooth(0, 0.35, f) * facet;
        mixc(s, col, m);
        e[0] = Math.max(e[0], col[0] * m * 0.75); e[1] = Math.max(e[1], col[1] * m * 0.75); e[2] = Math.max(e[2], col[2] * m * 0.75);
        s[3] = Math.max(s[3], 255 * m);
      }
      c[0] = 232; c[1] = 196; c[2] = 146;
      c[3] = smooth(0.16, 0.42, NB.fbm(x * 2 + 1.5, y * 2.8, z * 2, 5)) * 85;
    },
    post(ctx, x, y, r, t) { // crystal glints catching the light
      if (!this.ready || r < 10) return;
      ctx.save(); clipDisk(ctx, x, y, r * 1.02); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.cry.length; i++) {
        const k = this.cry[i], p = proj(this, k.lat, k.lon, t, x, y, r);
        if (p.z < 0.15 || p.l < -0.05) continue;
        const tw = Math.pow(0.5 + 0.5 * Math.sin(t * (1.5 + k.b * 2.5) + k.c * 20), 6);
        const col = k.a < 0.55 ? '#bffcff' : '#e2ccff';
        sparkle(ctx, p.x, p.y, r * (0.05 + 0.07 * tw) * p.z, col, (0.25 + 0.75 * tw) * Math.min(1, p.z * 1.6));
      }
      ctx.restore();
    },
  });

  // ---------------------------------------------------------------- 穹风星 aeris · cloud-wrapped sky world + islet ring
  const A_SKY = ramp([[0, '#2a86c8'], [0.4, '#3fbcd6'], [0.75, '#7fe6e2'], [1, '#c8fff2']]);
  const C_ISAND = hex('#a88a62'), C_IGRN = hex('#7ccf62'), C_IFOR = hex('#3f8f50'), C_ACYAN = hex('#bdf3ff'), C_ALAV = hex('#e6dcff');
  const AV = [vtx(1.2, 0.35, 0.48, 7, 0), vtx(4.2, -0.3, 0.42, -7, 0)];
  const ISLETS = (() => { const R = rng(606), out = []; for (let i = 0; i < 17; i++) out.push({ a: (i / 17) * TAU + (R() - 0.5) * 0.25, rr: 1.36 + R() * 0.2, s: 0.055 + R() * 0.05, h: R(), w: R() < 0.35 }); return out; })();
  def('aeris', {
    tilt: 0.12, spin: 0.007, cloudSpin: 0.021, atmo: '#d4fcff', atmoK: 0.8, back: '#8ab0ff', backK: 0.5, specK: 0.35, sunset: 0.5, shadowK: 0.42,
    halo: 0.8, haloExt: 1.38, fb: ['#e8ffff', '#5cc0e8', '#123a6a'],
    gen(x, y, z, lat, lon, s, c) {
      // the "ground" is open sky: deep blue wells seen between the cloud decks
      rampAt(A_SKY, 0.2 + NA.fbm(x * 1.6, y * 1.6, z * 1.6, 4) * 1.4, s);
      s[3] = 70;
      // cloud sea in soft pastel bands, curled by two great wind-eyes
      const q = twist(x, y, z, AV);
      const band = Math.cos(q[1] * 7.5 + NC.fbm(x * 1.4, y * 1.4, z * 1.4, 3) * 5);
      const cq = NB.fbm(q[0] * 2.0, q[1] * 3.2, q[2] * 2.0, 5) + 0.13 * band + q[4] * 0.14 + 0.07;
      const tint = 0.5 + 0.5 * Math.cos(q[1] * 3.4 + 1.3 + NC.fbm(q[0] * 2, q[1] * 2, q[2] * 2, 3) * 3);
      SC[0] = 255; SC[1] = 255; SC[2] = 255;
      mixc(SC, C_ACYAN, tint * 0.55); mixc(SC, C_ALAV, (1 - tint) * smooth(0, 0.3, band) * 0.5);
      const deck = smooth(-0.15, 0.12, cq);
      scl(SC, 0.86 + 0.14 * smooth(0.1, 0.35, cq)); // cloud tops brighten where they pile up
      c[0] = SC[0]; c[1] = SC[1]; c[2] = SC[2]; c[3] = deck * 250;
      // floating islands riding on the cloud tops
      const L = NC.fbm(x * 3.4 + 2, y * 3.4, z * 3.4, 4);
      if (L > 0.24) {
        const k = smooth(0.24, 0.26, L);
        SC[0] = C_IFOR[0]; SC[1] = C_IFOR[1]; SC[2] = C_IFOR[2];
        mixc(SC, C_IGRN, smooth(0.26, 0.32, L)); mixc(SC, C_ISAND, (1 - smooth(0.24, 0.265, L)) * 0.8);
        c[0] += (SC[0] - c[0]) * k; c[1] += (SC[1] - c[1]) * k; c[2] += (SC[2] - c[2]) * k; c[3] = Math.max(c[3], k * 255);
      }
    },
    pre(ctx, x, y, r, t) { this.isles(ctx, x, y, r, t, false); },
    post(ctx, x, y, r, t) { this.isles(ctx, x, y, r, t, true); },
    isles(ctx, x, y, r, t, front) {
      const tilt = -0.2, flat = 0.3, ct = Math.cos(tilt), st = Math.sin(tilt);
      ctx.save();
      // a faint wind ring carrying the islets
      ctx.translate(x, y); ctx.rotate(tilt);
      for (const [k, a] of [[1.44, 0.22], [1.52, 0.12], [1.33, 0.1]]) {
        ctx.strokeStyle = rgba('#e8ffff', a); ctx.lineWidth = Math.max(0.6, r * 0.018);
        ctx.beginPath(); ctx.ellipse(0, 0, r * k, r * k * flat, 0, front ? 0.05 : Math.PI + 0.05, front ? Math.PI - 0.05 : TAU - 0.05); ctx.stroke();
      }
      ctx.restore();
      const list = [];
      for (const o of ISLETS) {
        const a = o.a + t * 0.045, dz = Math.sin(a);
        if ((dz > 0) !== front) continue;
        const ex = Math.cos(a) * r * o.rr, ey = dz * r * o.rr * flat;
        list.push({ o, x: x + ex * ct - ey * st, y: y + ex * st + ey * ct, z: dz });
      }
      list.sort((p, q) => p.z - q.z);
      for (const p of list) this.islet(ctx, p.x, p.y, r * p.o.s * (1 + 0.15 * p.z), p.o, t);
    },
    islet(ctx, x, y, s, o, t) {
      if (s < 0.8) return;
      const bob = Math.sin(t * 1.2 + o.h * 9) * s * 0.15;
      y += bob;
      ctx.save();
      // rocky underside
      ctx.beginPath(); ctx.moveTo(x - s * 1.2, y); ctx.quadraticCurveTo(x - s * 0.5, y + s * 1.2, x + s * 0.05, y + s * (1.7 + o.h * 0.6)); ctx.quadraticCurveTo(x + s * 0.6, y + s * 1.0, x + s * 1.2, y); ctx.closePath();
      const g = ctx.createLinearGradient(x - s, y, x + s * 0.6, y + s * 1.6);
      g.addColorStop(0, '#b08a62'); g.addColorStop(0.5, '#6e4e3a'); g.addColorStop(1, '#2a1c1c');
      ctx.fillStyle = g; ctx.fill();
      // grassy top
      ctx.beginPath(); ctx.ellipse(x, y, s * 1.25, s * 0.42, 0, 0, TAU);
      const gt = ctx.createLinearGradient(x - s, y - s * 0.4, x + s, y + s * 0.4);
      gt.addColorStop(0, '#c8f08a'); gt.addColorStop(0.5, '#6cc35e'); gt.addColorStop(1, '#3a8a4e');
      ctx.fillStyle = gt; ctx.fill();
      if (s > 2.5) {
        ctx.fillStyle = '#2f7a46'; ctx.beginPath(); ctx.arc(x + s * 0.35, y - s * 0.25, s * 0.32, 0, TAU); ctx.fill();
        ctx.fillStyle = '#58b25a'; ctx.beginPath(); ctx.arc(x + s * 0.25, y - s * 0.38, s * 0.22, 0, TAU); ctx.fill();
        if (o.w) { // a thread of waterfall
          ctx.strokeStyle = 'rgba(220,250,255,0.7)'; ctx.lineWidth = Math.max(0.5, s * 0.14);
          ctx.beginPath(); ctx.moveTo(x - s * 0.7, y + s * 0.1); ctx.lineTo(x - s * 0.75, y + s * 1.6); ctx.stroke();
        }
      }
      ctx.restore();
    },
  });

  // ---------------------------------------------------------------- 星渊 nebula · the translucent, fading star-sea
  const N_GAS = ramp([[0, '#120c3a'], [0.3, '#3a2392'], [0.55, '#7a46e0'], [0.75, '#d65ad2'], [0.9, '#ff9ac8'], [1, '#ffe0f0']]);
  const N_IN = ramp([[0, '#0a2a5a'], [0.4, '#1f8fb0'], [0.7, '#4fe6d8'], [1, '#fff3c0']]);
  const NV = [vtx(0.5, 0.2, 1.0, 4.5, 0)];
  const N_R1 = { tilt: -0.34, flat: 0.27, bands: makeBands(707, 1.2, 1.5, ['#b89cff', '#7fe8ff', '#d8b8ff', '#9fb8ff'], 0.1, 0.42, [1.36]) };
  const N_R2 = { tilt: 0.42, flat: 0.16, bands: [[1.28, 1.31, '#ffe6a0', 0.55], [1.31, 1.325, '#fff6d8', 0.75]] };
  def('nebula', {
    tilt: 0.25, spin: 0.012, cloudSpin: -0.02, atmo: '#c9a6ff', atmoK: 0, back: '#7ff0ff', backK: 0, hasE: true, halo: 0.75, haloExt: 1.4, gloss: 0,
    fb: ['#f0d8ff', '#7a46e0', '#120c3a'],
    gen(x, y, z, lat, lon, s, c, e) {
      const q = twist(x, y, z, NV), q0 = q[0], q1 = q[1], q2 = q[2];
      const g1 = NA.fbm(q0 * 2.2 + 3, q1 * 2.2, q2 * 2.2, 5);
      const lane = smooth(0.6, 0.84, NC.ridge(q0 * 2.8, q1 * 2.8, q2 * 2.8, 4));
      rampAt(N_GAS, 0.35 + g1 * 1.6, s);
      s[3] = smooth(-0.16, 0.28, g1) * (1 - lane * 0.75) * 255;
      const g2 = NB.fbm(x * 3 + 1, y * 3, z * 3, 4);
      rampAt(N_IN, 0.4 + g2 * 1.8, c); c[3] = smooth(-0.1, 0.3, g2) * 255;
      // stars held inside
      for (const [G_, th, sharp, sd] of [[34, 0.32, 70, 1], [12, 0.1, 22, 2]]) {
        const gx = x * G_, gy = y * G_, gz = z * G_, ix = Math.floor(gx), iy = Math.floor(gy), iz = Math.floor(gz);
        if (ih(ix, iy, iz, sd) > th) continue;
        const ox = ix + 0.3 + 0.4 * ih(ix, iy, iz, sd + 1) - gx, oy = iy + 0.3 + 0.4 * ih(ix, iy, iz, sd + 2) - gy, oz = iz + 0.3 + 0.4 * ih(ix, iy, iz, sd + 3) - gz;
        const b = Math.exp(-(ox * ox + oy * oy + oz * oz) * sharp) * 255, hue = ih(ix, iy, iz, sd + 4);
        const col = hue < 0.5 ? [1, 1, 1] : hue < 0.75 ? [1, 0.88, 0.6] : [0.6, 1, 0.95];
        e[0] = Math.max(e[0], b * col[0]); e[1] = Math.max(e[1], b * col[1]); e[2] = Math.max(e[2], b * col[2]);
      }
    },
    custom(P, T, img, t, lv) {
      const S = P.tex[lv], C = P.cloud[lv], E = P.emit[lv], w = S.w, h = S.h, out = img.data;
      const off = fract(-t * P.spin) * w, offI = fract(-t * P.cloudSpin) * w, pulse = 0.85 + 0.15 * Math.sin(t * 1.2);
      for (let k = 0; k < T.n; k++) {
        const u = T.U[k] * w, v = T.V[k] * h, nz = T.NZ[k], rim = T.RIM[k], lit = T.LIT[k];
        samp(S, u + off, v, tA);
        samp(C, (0.5 + (T.U[k] - 0.5) * 0.62) * w + offI, (0.5 + (T.V[k] - 0.5) * 0.62) * h, tI);
        samp(E, u + off, v, tE);
        const dens = tA[3] / 255, dens2 = tI[3] / 255, pr2 = 1 - nz * nz, core = Math.exp(-pr2 * 3.2) * pulse;
        const hot = core * core * core, warm = core * (1 - core) * 4 * pulse; // white-gold heart, rose shell around it
        const gas = (0.55 + 0.6 * lit) * dens * (1 - 0.5 * hot), inner = dens2 * (0.3 + 1.1 * core);
        let r = tI[0] * inner + tA[0] * gas + 255 * hot + 255 * warm * 0.35 + tE[0];
        let g = tI[1] * inner + tA[1] * gas + 240 * hot + 120 * warm * 0.35 + tE[1];
        let b = tI[2] * inner + tA[2] * gas + 205 * hot + 210 * warm * 0.35 + tE[2];
        const fr = rim * rim;
        r += 190 * fr * 0.6; g += 150 * fr * 0.6; b += 255 * fr * 0.6;
        const sp = T.S[k] * 230; r += sp; g += sp; b += sp;
        let a = 0.2 + 0.5 * dens + 0.22 * dens2 + 0.85 * core + 0.6 * fr + Math.max(tE[0], tE[2]) / 255;
        if (rim > 0.7) a *= 0.55 + 0.45 * dens; // the limb frays into star-dust
        const q = T.PIX[k] << 2;
        out[q] = r; out[q + 1] = g; out[q + 2] = b; out[q + 3] = clamp(a, 0, 1) * T.A[k] * 255;
      }
    },
    pre(ctx, x, y, r, t) {
      ringHalf(ctx, x, y, r, N_R1, true); ringHalf(ctx, x, y, r, N_R2, true);
      glowDot(ctx, x, y, r * 1.9, '#8a5cff', 0.22);
    },
    post(ctx, x, y, r, t) {
      // front halves of the rings, their shadow on the globe first
      ctx.save(); clipDisk(ctx, x, y, r); ctx.globalAlpha = 0.35; ringHalf(ctx, x + r * 0.04, y + r * 0.1, r, N_R1, false); ctx.restore();
      ringHalf(ctx, x, y, r, N_R1, false); ringHalf(ctx, x, y, r, N_R2, false);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      // sparks riding the dust ring
      const R1 = N_R1, ct = Math.cos(R1.tilt), st = Math.sin(R1.tilt);
      for (let i = 0; i < 14; i++) {
        const a = h1(i + 70) * TAU + t * 0.12 * (1 + h1(i + 80) * 0.5), rr = r * (1.22 + 0.26 * h1(i + 90));
        const ex = Math.cos(a) * rr, ey = Math.sin(a) * rr * R1.flat, px = x + ex * ct - ey * st, py = y + ex * st + ey * ct;
        if (Math.sin(a) < 0 && Math.hypot(px - x, py - y) < r) continue;
        const tw = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.3 + i * 1.7), 3);
        sparkle(ctx, px, py, Math.max(1, r * 0.045) * tw, '#fff6e0', 0.85 * tw);
      }
      // star-dust motes drifting away from the fading limb
      if (r > 12) {
        for (let i = 0; i < 12; i++) {
          const ph = fract(t * 0.08 + h1(i + 120)), a = h1(i + 130) * TAU + ph * 0.6, rr = r * (0.98 + ph * 0.55);
          glowDot(ctx, x + Math.cos(a) * rr, y + Math.sin(a) * rr, r * 0.05, i % 2 ? '#d8c0ff' : '#9ffcff', 0.6 * Math.sin(Math.PI * ph));
        }
      }
      ctx.restore();
    },
  });

  // ---------------------------------------------------------------- 凛霜星 glacia · a cracked ice shell over dark water (outer ring)
  const F_ICE = ramp([[0, '#3f86bc'], [0.3, '#7dbfe2'], [0.55, '#b4e0f2'], [0.8, '#e2f6fc'], [1, '#ffffff']]);
  const C_DEEP = hex('#123a72'), C_GLINT = hex('#f4fdff');
  def('glacia', {
    tilt: 0.36, spin: 0.006, cloudSpin: 0.01, atmo: '#c4f0ff', atmoK: 0.5, back: '#7f8cff', backK: 0.7, amb: '#10203a', specK: 1, shadowK: 0.12,
    halo: 0.6, fb: ['#ffffff', '#8fcbe8', '#16325e'],
    gen(x, y, z, lat, lon, s, c) {
      const wx = NB.fbm(x * 1.8 + 3, y * 1.8, z * 1.8, 3), wy = NB.fbm(x * 1.8, y * 1.8 + 5, z * 1.8, 3);
      rampAt(F_ICE, 0.5 + NA.fbm(x * 1.7, y * 1.7, z * 1.7, 5) * 1.5 + Math.abs(y) * 0.28, s);
      // two generations of fractures: broad dark leads and fine blue hairlines
      const big = NA.ridge(x * 1.25 + wx * 1.1, y * 1.25 + wy * 1.1, z * 1.25, 3), fine = NC.ridge(x * 4.2 + wx, y * 4.2 + wy, z * 4.2, 3);
      const lead = smooth(0.8, 0.9, big);
      mixc(s, C_GLINT, smooth(0.7, 0.79, big) * (1 - lead) * 0.75); mixc(s, C_DEEP, lead * 0.92); mixc(s, C_DEEP, smooth(0.84, 0.94, fine) * 0.4 * (1 - lead));
      s[3] = 90 + 150 * (1 - lead);
      c[0] = 236; c[1] = 250; c[2] = 255; c[3] = smooth(0.16, 0.5, NC.fbm(x * 2.2, y * 5, z * 2.2 + 4, 4)) * 110;
    },
    pre(ctx, x, y, r, t) { iceShards(ctx, x, y, r, t, false); },
    post(ctx, x, y, r, t) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (r > 14) { // a slow green-violet curtain over the pole
        ctx.lineWidth = Math.max(1, r * 0.045);
        for (let i = 0; i < 26; i++) {
          const lon = (i / 26) * TAU, p = proj(this, 1.12 + 0.07 * Math.sin(lon * 2 + t * 0.7), lon, t, x, y, r); if (p.z < 0) continue;
          const px = p.x, py = p.y, a = (0.2 + 0.16 * Math.sin(t * 1.3 + i * 0.9)) * Math.min(1, p.z * 3);
          ctx.strokeStyle = rgba(i % 3 ? '#86ffd8' : '#b49cff', a); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - r * 0.13); ctx.stroke();
        }
      }
      ctx.restore();
      iceShards(ctx, x, y, r, t, true);
    },
  });
  // a sparse belt of ice splinters instead of a ring
  function iceShards(ctx, x, y, r, t, front) {
    const ct = Math.cos(-0.28), st = Math.sin(-0.28);
    for (let i = 0; i < 26; i++) {
      const a = h1(i + 300) * TAU + t * 0.09 * (0.8 + 0.4 * h1(i + 310)); if (Math.sin(a) > 0 !== front) continue;
      const d = r * (1.24 + 0.3 * h1(i + 320)), ex = Math.cos(a) * d, ey = Math.sin(a) * d * 0.24, px = x + ex * ct - ey * st, py = y + ex * st + ey * ct;
      const L = r * (0.03 + 0.075 * h1(i + 330)), q = h1(i + 340) * TAU + t * 0.3, cx = Math.cos(q) * L, cy = Math.sin(q) * L;
      ctx.fillStyle = rgba(i % 3 ? '#e6faff' : '#8fcff2', front ? 0.95 : 0.55);
      ctx.beginPath(); ctx.moveTo(px + cx, py + cy); ctx.lineTo(px - cy * 0.35, py + cx * 0.35); ctx.lineTo(px - cx, py - cy); ctx.lineTo(px + cy * 0.35, py - cx * 0.35); ctx.fill();
      if (i % 6 === 0) sparkle(ctx, px, py, r * 0.09 * Math.max(0, Math.sin(t * 1.7 + i)), '#ffffff', 0.9);
    }
  }

  // ---------------------------------------------------------------- 砺锋星 agon · red mesas carved with rings that can be seen from orbit (outer ring)
  const A_GROUND = ramp([[0, '#3c1522'], [0.28, '#7a2a30'], [0.5, '#a8443a'], [0.72, '#cf7a52'], [1, '#f0c08a']]);
  const C_CARVE = hex('#f7dcae'), C_PIT = hex('#2c0e1a');
  def('agon', {
    tilt: -0.3, spin: 0.012, cloudSpin: 0.02, atmo: '#ffb48a', atmoK: 0.34, back: '#8a6cff', backK: 0.6, amb: '#180c16', specK: 0, shadowK: 0.25,
    hasE: true, emitK: 1.1, halo: 0.42, haloExt: 1.24, fb: ['#f4c490', '#a8443a', '#260c18'],
    moons: [{ a: 1.55, b: 0.26, tilt: -0.34, sp: 0.24, ph: 0.8, r: 0.13, c: '#c4846a', d: '#3a1c22', hi: '#ffe0b8', irregular: true }],
    init() { // the great rings: centre, angular radius
      this.rings = [[0.4, 0.22, 0.44], [1.9, -0.3, 0.36], [3.1, 0.34, 0.5], [4.5, -0.1, 0.4], [5.5, 0.5, 0.3], [2.5, 0.85, 0.24], [5.1, -0.75, 0.32], [0.9, -0.7, 0.28]]
        .map(([lon, lat, w]) => ({ x: Math.cos(lat) * Math.cos(lon), y: Math.sin(lat), z: Math.cos(lat) * Math.sin(lon), w }));
    },
    gen(x, y, z, lat, lon, s, c, e) {
      const wx = NB.fbm(x * 2, y * 2 + 2, z * 2, 3), h = NA.fbm(x * 1.7 + wx, y * 1.7, z * 1.7, 5);
      rampAt(A_GROUND, 0.46 + h * 1.6, s); scl(s, 0.92 + 0.2 * smooth(0.3, 0.9, fract(h * 6)) + NC.fbm(x * 12, y * 12, z * 12, 2) * 0.12);
      s[3] = 0;
      for (const q of this.rings) {
        const dd = x * q.x + y * q.y + z * q.z; if (dd < 0.8) continue;
        const k = Math.acos(Math.min(1, dd)) / q.w; if (k > 1.12) continue;
        // terraces stepping down to a pale floor, each lip lit
        const st = fract(k * 4), inside = 1 - smooth(0.98, 1.12, k);
        mixc(s, C_PIT, inside * (0.5 - 0.35 * smooth(0, 0.5, st))); mixc(s, C_CARVE, inside * smooth(0.8, 0.94, st) * 0.85); mixc(s, C_CARVE, (1 - smooth(0.16, 0.24, k)) * 0.7);
        const g = Math.exp(-Math.pow((k - 0.98) * 16, 2)) * (0.5 + 0.5 * Math.sin(Math.atan2(y - q.y, x * q.z - z * q.x) * 14)); // torch line on the rim, seen on the night side
        e[0] = Math.max(e[0], 255 * g); e[1] = Math.max(e[1], 150 * g); e[2] = Math.max(e[2], 60 * g);
      }
      c[0] = 255; c[1] = 214; c[2] = 170; c[3] = smooth(0.2, 0.5, NC.fbm(x * 2 + 7, y * 6, z * 2, 4)) * 90;
    },
  });

  // ---------------------------------------------------------------- 腐沼星 mire · green water between plum-coloured fungus mats, spore haze (outer ring)
  const M_MAT = ramp([[0, '#34203e'], [0.3, '#6d3468'], [0.52, '#a04a8c'], [0.75, '#c787a8'], [1, '#e8d8b4']]), M_WATER = ramp([[0, '#0e2c2c'], [0.5, '#2f6b3c'], [1, '#9cc23e']]);
  const C_SHORE = hex('#d6e67a'), C_PORE = hex('#d8ff6a');
  def('mire', {
    tilt: 0.28, spin: 0.009, cloudSpin: 0.022, atmo: '#d2ec8a', atmoK: 0.46, back: '#c06cff', backK: 0.6, amb: '#140f1c', specK: 0.8, shadowK: 0.3,
    hasE: true, emitK: 1, halo: 0.5, fb: ['#d8e07a', '#9a4a88', '#1c1024'],
    gen(x, y, z, lat, lon, s, c, e) {
      const wx = NB.fbm(x * 2 + 4, y * 2, z * 2, 3), h = NA.fbm(x * 1.9 + wx * 1.2, y * 1.9, z * 1.9 + wx, 5), wet = 1 - smooth(-0.02, 0.03, h);
      rampAt(M_MAT, 0.35 + h * 2.4 + NC.fbm(x * 9, y * 9, z * 9, 2) * 0.35, s);
      if (wet > 0) { rampAt(M_WATER, 0.62 + h * 2.2, SC); mixc(s, SC, wet); }
      mixc(s, C_SHORE, Math.exp(-Math.pow((h - 0.005) * 60, 2)) * 0.7); s[3] = 30 + 190 * wet;
      const w = worley(x * 5, y * 5, z * 5, 21), cap = (1 - smooth(0.16, 0.24, w[0])) * smooth(0.05, 0.1, h); // the caps of single giant mushrooms
      mixc(s, C_PORE, cap * 0.55); e[0] = 170 * cap; e[1] = 230 * cap; e[2] = 60 * cap;
      c[0] = 226; c[1] = 238; c[2] = 176; c[3] = smooth(0.1, 0.42, NC.fbm(x * 2 + 3, y * 4, z * 2, 4)) * 130;
    },
    post(ctx, x, y, r, t) { // spores leaving the air
      if (r < 12) return; ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 16; i++) { const q = fract(t * 0.05 + h1(i + 410)), a = h1(i + 420) * TAU + q * 0.8, d = r * (0.96 + q * 0.42); ctx.fillStyle = rgba(i % 3 ? '#d6f27a' : '#f0a0d8', 0.7 * Math.sin(q * Math.PI)); ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.022, 0, TAU); ctx.fill(); }
      ctx.restore();
    },
  });

  // ---------------------------------------------------------------- 幽幕星 umbra · one half always at dusk: ink plains, chains of lamp light, a black pit under a pale ring (outer ring)
  const U_GROUND = ramp([[0, '#0d0a1a'], [0.35, '#251f40'], [0.6, '#44396c'], [0.85, '#7a6ca4'], [1, '#c4b8dc']]), C_DUSK = hex('#f0a88c'), C_VOID = hex('#030208');
  def('umbra', {
    tilt: -0.16, spin: 0.005, cloudSpin: 0.009, atmo: '#b9a4f0', atmoK: 0.42, back: '#ffb890', backK: 0.75, amb: '#0c0a18', specK: 0.5, shadowK: 0.2,
    hasE: true, emitK: 1.25, halo: 0.46, fb: ['#a090c8', '#3a3060', '#080612'],
    gen(x, y, z, lat, lon, s, c, e) {
      const wx = NB.fbm(x * 1.7, y * 1.7 + 6, z * 1.7, 3), h = NA.fbm(x * 1.6 + wx, y * 1.6, z * 1.6, 5);
      rampAt(U_GROUND, 0.42 + h * 1.6, s); mixc(s, C_DUSK, Math.exp(-Math.pow((y - 0.55 + h * 0.4) * 5, 2)) * 0.35); s[3] = 40;
      const px = Math.cos(0.7) * 0.98, pz = Math.sin(0.7) * 0.98, dd = x * px - y * 0.2 + z * pz, k = Math.acos(clamp(dd, -1, 1)) / 0.42; // the pit and its ring
      if (k < 1.5) { mixc(s, C_VOID, 1 - smooth(0.86, 1, k)); const g = Math.exp(-Math.pow((k - 1.02) * 13, 2)); e[0] = 255 * g; e[1] = 236 * g; e[2] = 186 * g; }
      const w = worley(x * 9, y * 9, z * 9, 33), road = 1 - smooth(0.03, 0.1, Math.abs(NC.ridge(x * 1.6, y * 1.6, z * 1.6, 2) - 0.8)), l = (1 - smooth(0.1, 0.2, w[0])) * road * (k > 1.2 ? 1 : 0); // lamps strung along the roads
      e[0] = Math.max(e[0], 255 * l); e[1] = Math.max(e[1], 196 * l); e[2] = Math.max(e[2], 104 * l);
      c[0] = 150; c[1] = 132; c[2] = 190; c[3] = smooth(0.18, 0.5, NC.fbm(x * 1.6, y * 6, z * 1.6 + 2, 4)) * 110;
    },
    pre(ctx, x, y, r) { // thin pale corona, as around an eclipse
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, r * 0.94, x, y, r * 1.42); g.addColorStop(0, rgba('#fff0c4', 0.75)); g.addColorStop(0.2, rgba('#e8c8ff', 0.26)); g.addColorStop(1, rgba('#a890ff', 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.42, 0, TAU); ctx.fill(); ctx.restore();
    },
  });

  // ---------------------------------------------------------------- 鸣砂星 sona · rose dunes combed into standing waves, rings of sound leaving it (outer ring)
  const S_SAND = ramp([[0, '#8a4458'], [0.3, '#c87a78'], [0.55, '#e8ab90'], [0.8, '#fbd9b4'], [1, '#fff6e0']]), C_BRZ = hex('#9a5a34'), C_GLS = hex('#ffe9f4');
  def('sona', {
    tilt: 0.2, spin: 0.011, cloudSpin: 0.018, atmo: '#ffd0d4', atmoK: 0.5, back: '#a88cff', backK: 0.6, amb: '#1c1018', specK: 0.9, shadowK: 0.24,
    halo: 0.5, fb: ['#fff0d8', '#e0a08c', '#3a1c2c'],
    init() { this.src = [[0.5, 0.25], [2.4, -0.35], [4.2, 0.4], [5.6, -0.1]].map(([lon, lat]) => ({ x: Math.cos(lat) * Math.cos(lon), y: Math.sin(lat), z: Math.cos(lat) * Math.sin(lon) })); },
    gen(x, y, z, lat, lon, s, c) {
      const h = NA.fbm(x * 1.5, y * 1.5 + 3, z * 1.5, 4); let wave = 0, bowl = 0; // ripples from four sources interfere: the pattern of a plate that is made to sing
      for (const q of this.src) { const a = Math.acos(clamp(x * q.x + y * q.y + z * q.z, -1, 1)); wave += Math.sin(a * 30 + h * 6) * Math.exp(-a * 0.7); bowl = Math.max(bowl, 1 - smooth(0.1, 0.17, a)); }
      rampAt(S_SAND, 0.52 + h * 0.9 + wave * 0.17, s); mixc(s, C_BRZ, smooth(0.8, 0.92, NC.ridge(x * 2.4, y * 2.4, z * 2.4, 3)) * 0.6); mixc(s, C_GLS, bowl * 0.85); s[3] = 14 + 230 * bowl;
      c[0] = 255; c[1] = 226; c[2] = 206; c[3] = smooth(0.2, 0.5, NC.fbm(x * 2, y * 7, z * 2 + 1, 4)) * 100;
    },
    post(ctx, x, y, r, t) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.24); for (let i = 0; i < 3; i++) { const q = fract(t * 0.16 + i / 3), R = r * (1.08 + q * 0.42); ctx.strokeStyle = rgba(i % 2 ? '#ffd0d8' : '#fff0d0', 0.6 * (1 - q)); ctx.lineWidth = Math.max(0.7, r * 0.03 * (1 - q)); for (const a of [0, Math.PI]) { ctx.beginPath(); ctx.arc(0, 0, R, a - 0.62, a + 0.62); ctx.stroke(); } } ctx.restore();
    },
  });

  // ---------------------------------------------------------------- 锈环站 ferra · not a globe: a derelict orbital shipyard, a broken docking ring turning around a core drum
  function station(ctx, x, y, r, t) {
    const RUST = '#d07a44', STEEL = '#b9cad8', DK = '#1c2430', LT = '#ffffff', OR = '#ff9a3c', TEAL = '#5ff0dc', k = Math.max(0.6, r * 0.03);
    ctx.save(); ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
    let g = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 1.6); g.addColorStop(0, rgba('#ffb060', 0.42)); g.addColorStop(0.5, rgba('#6aa0d8', 0.2)); g.addColorStop(1, rgba('#4a7aa8', 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.6, 0, TAU); ctx.fill();
    ctx.translate(x, y); ctx.rotate(-0.3); const R = r * 1.08, flat = 0.36, rot = t * 0.12;
    const at = (a, q) => [Math.cos(a) * R * (q || 1), Math.sin(a) * R * (q || 1) * flat];
    const ring = (front) => { // 24 deck segments, three of them torn out
      for (let i = 0; i < 24; i++) {
        const a = rot + (i / 24) * TAU, m = Math.sin(a + 0.12); if (m > 0 !== front || i === 7 || i === 8 || i === 17) continue;
        const p = at(a, 1.06), q = at(a + 0.235, 1.06), u = at(a + 0.235, 0.88), v = at(a, 0.88), h = r * 0.15; ctx.fillStyle = front ? (i % 5 === 2 ? RUST : STEEL) : '#7e90a2';
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.lineTo(u[0], u[1]); ctx.lineTo(v[0], v[1]); ctx.closePath(); ctx.fill(); ctx.strokeStyle = DK; ctx.lineWidth = k * 0.5; ctx.stroke();
        const A = front ? p : v, B = front ? q : u; ctx.fillStyle = front ? (i % 5 === 2 ? '#8e4a2a' : '#7488a0') : '#4c5a6a'; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(B[0], B[1] + h); ctx.lineTo(A[0], A[1] + h); ctx.closePath(); ctx.fill(); ctx.stroke();
        if (r > 14 && i % 2) { ctx.fillStyle = i % 4 === 1 ? OR : TEAL; ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 2 + i * 1.7); const w = r * 0.085; ctx.fillRect((A[0] + B[0]) / 2 - w / 2, (A[1] + B[1]) / 2 + h * 0.35, w, w * 0.7); ctx.globalAlpha = 1; }
      }
    };
    const spoke = (i) => { const p = at(rot + 0.26 + (i / 4) * TAU, 0.92); ctx.strokeStyle = DK; ctx.lineWidth = k * 2.6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p[0], p[1]); ctx.stroke(); ctx.strokeStyle = '#a3b6c8'; ctx.lineWidth = k * 1.4; ctx.stroke(); };
    ring(false); for (let i = 0; i < 4; i++) if (Math.sin(rot + 0.26 + (i / 4) * TAU) <= 0) spoke(i);
    // core drum, gantry mast above, tug cradle below
    ctx.strokeStyle = '#a3b6c8'; ctx.lineWidth = k * 1.2; ctx.beginPath(); ctx.moveTo(-r * 0.09, -r * 0.4); ctx.lineTo(-r * 0.03, -r * 1.06); ctx.lineTo(r * 0.03, -r * 1.06); ctx.lineTo(r * 0.09, -r * 0.4); for (let i = 0; i < 4; i++) { ctx.moveTo(-r * 0.08 + i * r * 0.012, -r * (0.5 + i * 0.14)); ctx.lineTo(r * 0.07 - i * r * 0.012, -r * (0.6 + i * 0.14)); } ctx.moveTo(-r * 0.36, -r * 0.84); ctx.lineTo(r * 0.36, -r * 0.84); ctx.stroke();
    ctx.fillStyle = RUST; ctx.fillRect(-r * 0.42, -r * 0.89, r * 0.13, r * 0.1); ctx.fillStyle = STEEL; ctx.fillRect(r * 0.28, -r * 0.89, r * 0.13, r * 0.1);
    g = ctx.createLinearGradient(-r * 0.36, 0, r * 0.36, 0); g.addColorStop(0, LT); g.addColorStop(0.35, STEEL); g.addColorStop(1, DK); ctx.fillStyle = g; ctx.strokeStyle = DK; ctx.lineWidth = k * 0.7;
    ctx.beginPath(); ctx.moveTo(-r * 0.36, -r * 0.34); ctx.lineTo(-r * 0.36, r * 0.36); ctx.quadraticCurveTo(0, r * 0.56, r * 0.36, r * 0.36); ctx.lineTo(r * 0.36, -r * 0.34); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#c3d0da'; ctx.beginPath(); ctx.ellipse(0, -r * 0.34, r * 0.36, r * 0.13, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = RUST; ctx.beginPath(); ctx.moveTo(-r * 0.36, r * 0.12); ctx.quadraticCurveTo(0, r * 0.3, r * 0.36, r * 0.12); ctx.lineTo(r * 0.36, r * 0.22); ctx.quadraticCurveTo(0, r * 0.4, -r * 0.36, r * 0.22); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 5; i++) { ctx.fillStyle = rgba(i === 3 ? '#5a2a1c' : '#ffd08a', 0.65 + 0.35 * Math.sin(t * 1.3 + i * 2)); ctx.fillRect(-r * 0.26 + i * r * 0.115, -r * 0.1 + Math.sin((i + 0.6) * 0.6) * r * 0.06, r * 0.07, r * 0.1); }
    ctx.fillStyle = '#66758a'; ctx.beginPath(); ctx.moveTo(-r * 0.14, r * 0.46); ctx.lineTo(-r * 0.07, r * 0.86); ctx.lineTo(r * 0.07, r * 0.86); ctx.lineTo(r * 0.14, r * 0.46); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 4; i++) if (Math.sin(rot + 0.26 + (i / 4) * TAU) > 0) spoke(i);
    ring(true);
    ctx.globalCompositeOperation = 'lighter'; const b = Math.pow(0.5 + 0.5 * Math.sin(t * 2.6), 4); sparkle(ctx, 0, -r * 1.08, r * (0.1 + 0.2 * b), OR, 0.5 + 0.5 * b); if (fract(t * 0.31) < 0.16) sparkle(ctx, at(rot + 2.05, 1)[0], at(rot + 2.05, 1)[1], r * 0.16 * Math.abs(Math.sin(t * 40)), '#bff4ff', 0.9); // a torn cable sparks
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 9; i++) { const a = h1(i + 510) * TAU + t * 0.07 * (0.7 + h1(i + 520)), d = R * (1.16 + 0.24 * h1(i + 530)), s = r * (0.018 + 0.03 * h1(i + 540)); ctx.fillStyle = i % 3 ? '#8b98a6' : RUST; ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d * 0.5); ctx.rotate(a * 3 + t * 0.4); ctx.fillRect(-s, -s * 0.5, s * 2, s); ctx.restore(); }
    ctx.restore();
  }

  // ---------------------------------------------------------------- unknown id: a quiet grey moonlet
  def('unknown', {
    tilt: 0.2, spin: 0.01, atmo: '#c8d0f0', atmoK: 0.3, halo: 0.3, hasC: false, fb: ['#d0d4e8', '#7a8098', '#1a1c2a'],
    gen(x, y, z, lat, lon, s) {
      const n = NA.fbm(x * 3, y * 3, z * 3, 5), cr = NB.ridge(x * 4, y * 4, z * 4, 3);
      const v = 120 + n * 160 - smooth(0.7, 0.85, cr) * 40;
      s[0] = v; s[1] = v * 1.02; s[2] = v * 1.1; s[3] = 10;
    },
  });

  G.drawPlanetIcon = function (ctx, planetId, x, y, r, t) {
    if (t == null) t = G.t || 0;
    r = Math.max(2, r || 30);
    if (planetId === 'ferra') return station(ctx, x, y, r * 1.16, t);
    const P = PL[planetId] || PL.unknown;
    if (!P.ready) { if (ctx.canvas && ctx.canvas === G.canvas) request(P); else bakeAll(P); }
    ctx.save();
    if (P.pre) P.pre(ctx, x, y, r, t);
    halo(ctx, P, x, y, r);
    moons(ctx, P, x, y, r, t, false);
    if (P.ready) globe(ctx, P, x, y, r, t); else fallback(ctx, P, x, y, r);
    limb(ctx, P, x, y, r);
    if (P.post) P.post(ctx, x, y, r, t);
    moons(ctx, P, x, y, r, t, true);
    ctx.restore();
  };

  // bake in the background right away, in voyage order
  setTimeout(() => { ['verda', 'marea', 'pyra', 'volta', 'terron', 'aeris', 'nebula'].concat(G.OUTER_PLANETS || []).forEach((id) => { if (PL[id]) request(PL[id]); }); }, 30);

  // the outer-ring ores are painted by js/draw_world.js; js/scene_art_props.js knows the seven main ones only
  const oreArt = G.drawOre;
  G.drawOre = (ctx, item, x, y, t) => (G.drawOreBase && /^ore_(frost|brawl|venom|gear|shade|chime)$/.test(item) ? G.drawOreBase : oreArt)(ctx, item, x, y, t);

  // =====================================================================================================
  // THE 萤火号 — firefly-inspired research vessel, facing right
  // =====================================================================================================
  const INK = '#0d1130';
  function shipTrail(ctx, t, pulse) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const L = 76 + Math.sin(t * 21) * 7 + Math.sin(t * 33) * 4;
    let g = ctx.createLinearGradient(-88, 0, -88 - L, 0);
    g.addColorStop(0, rgba('#ffd66e', 0.6 * pulse)); g.addColorStop(0.35, rgba('#ffa846', 0.24 * pulse)); g.addColorStop(1, 'rgba(255,120,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-86, -1); ctx.quadraticCurveTo(-88 - L * 0.5, 3, -88 - L, 11); ctx.quadraticCurveTo(-88 - L * 0.5, 19, -86, 22); ctx.closePath(); ctx.fill();
    g = ctx.createLinearGradient(-88, 0, -88 - L * 0.6, 0);
    g.addColorStop(0, 'rgba(255,255,236,0.95)'); g.addColorStop(0.45, 'rgba(160,255,240,0.38)'); g.addColorStop(1, 'rgba(120,240,230,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-88 - L * 0.27, 10.5, L * 0.3, 3.2, 0.03, 0, TAU); ctx.fill();
    for (let i = 0; i < 14; i++) {
      const a = fract(t * 0.75 + i / 14), px = -92 - a * 120, py = 10.5 + Math.sin(i * 2.7 + t * 1.4) * a * 16;
      ctx.globalAlpha = (1 - a) * 0.8;
      ctx.fillStyle = i % 3 === 0 ? '#a6fbef' : '#ffe08a';
      ctx.beginPath(); ctx.arc(px, py, (1 - a) * 3 + 0.6, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function shipVane(ctx, t, flap, far) {
    const L = far ? 68 : 82, Wd = far ? 15 : 18;
    const ang = far ? -2.36 + flap * 0.12 : -2.74 + flap * 0.12;
    ctx.save();
    ctx.translate(far ? 8 : -2, far ? -28 : -29);
    ctx.rotate(ang);
    const blade = () => {
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.bezierCurveTo(L * 0.15, -Wd, L * 0.55, -Wd * 1.12, L * 0.9, -Wd * 0.6);
      ctx.bezierCurveTo(L * 1.03, -Wd * 0.25, L * 1.01, Wd * 0.25, L * 0.88, Wd * 0.42);
      ctx.bezierCurveTo(L * 0.6, Wd * 0.7, L * 0.25, Wd * 0.52, 0, 0);
      ctx.closePath();
    };
    blade();
    const g = ctx.createLinearGradient(0, 0, L, 0);
    if (far) { g.addColorStop(0, 'rgba(90,170,220,0.42)'); g.addColorStop(0.55, 'rgba(110,110,210,0.3)'); g.addColorStop(1, 'rgba(170,110,200,0.26)'); }
    else { g.addColorStop(0, 'rgba(150,255,240,0.6)'); g.addColorStop(0.45, 'rgba(160,170,255,0.44)'); g.addColorStop(0.8, 'rgba(240,160,240,0.4)'); g.addColorStop(1, 'rgba(255,214,150,0.42)'); }
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); blade(); ctx.clip();
    // solar-cell lattice
    ctx.strokeStyle = far ? 'rgba(210,240,255,0.16)' : 'rgba(225,255,255,0.34)'; ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (const k of [-0.55, -0.2, 0.15]) { ctx.moveTo(4, Wd * k * 0.4); ctx.quadraticCurveTo(L * 0.5, Wd * k * 1.1, L, Wd * k * 0.5); }
    for (let xx = 9; xx < L; xx += 8) { ctx.moveTo(xx, -Wd * 1.2); ctx.lineTo(xx - 3, Wd); }
    ctx.stroke();
    // travelling sheen
    const sx = L * (0.35 + 0.25 * flap), sh = ctx.createLinearGradient(sx - 14, 0, sx + 14, 0);
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, far ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.3)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sh; ctx.fillRect(sx - 14, -Wd * 1.3, 28, Wd * 2.6);
    ctx.restore();
    ctx.strokeStyle = far ? 'rgba(200,240,255,0.35)' : 'rgba(225,255,255,0.8)'; ctx.lineWidth = 1.1; blade(); ctx.stroke();
    // leading-edge spar
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(L * 0.15, -Wd, L * 0.55, -Wd * 1.12, L * 0.9, -Wd * 0.6);
    ctx.strokeStyle = INK; ctx.lineWidth = far ? 1.6 : 2.3; ctx.stroke();
    ctx.strokeStyle = far ? 'rgba(160,190,230,0.5)' : 'rgba(255,255,255,0.75)'; ctx.lineWidth = 0.9; ctx.stroke();
    if (!far) { // red navigation light at the tip
      const on = fract(t * 0.7) < 0.14 ? 1 : 0.25;
      const tx = L * 0.9, ty = -Wd * 0.6;
      ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, tx, ty, 9, '#ff5a6a', 0.7 * on); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = on > 0.5 ? '#ffd0d4' : '#c23848'; ctx.beginPath(); ctx.arc(tx, ty, 2, 0, TAU); ctx.fill();
    }
    // hub
    ctx.beginPath(); ctx.arc(0, 0, far ? 3.5 : 4.5, 0, TAU);
    ctx.fillStyle = far ? '#3a4a7a' : '#8aa0d0'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  }
  function shipLantern(ctx, t, pulse) {
    ctx.save();
    ctx.translate(-56, 8); ctx.rotate(-0.1);
    const body = () => { ctx.beginPath(); ctx.ellipse(0, 0, 35, 21, 0, 0, TAU); };
    body();
    const g = ctx.createRadialGradient(-4, 4, 2, 0, 0, 37);
    g.addColorStop(0, '#fbffec'); g.addColorStop(0.2, '#f4ffb0'); g.addColorStop(0.45, '#ffe46a'); g.addColorStop(0.75, '#ffb233'); g.addColorStop(1, '#d26c16');
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); body(); ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    glowDot(ctx, -4, 4, 22, '#fffbe0', 0.55 * pulse);
    ctx.globalCompositeOperation = 'source-over';
    // segment ribs of the abdomen
    for (const rx of [-22, -8, 6, 20]) {
      ctx.beginPath(); ctx.ellipse(rx, 0, 5 + Math.abs(rx) * 0.08, 22, 0, -Math.PI / 2, Math.PI / 2);
      ctx.strokeStyle = 'rgba(150,80,20,0.32)'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(rx + 1.6, 0, 5 + Math.abs(rx) * 0.08, 22, 0, -Math.PI / 2, Math.PI / 2);
      ctx.strokeStyle = 'rgba(255,255,230,0.7)'; ctx.lineWidth = 1.1; ctx.stroke();
    }
    // glass reflections
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 29, 15, 0, 0.55, 1.5); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(-20, 9, 3.2, 1.6, -0.4, 0, TAU); ctx.fill();
    ctx.restore();
    body(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    // exhaust nozzle at the tip of the lantern
    ctx.save(); ctx.translate(-90.5, 11); ctx.rotate(-0.1);
    ctx.beginPath(); ctx.ellipse(0, 0, 4.5, 9, 0, 0, TAU);
    const ng = ctx.createLinearGradient(0, -9, 0, 9); ng.addColorStop(0, '#5a6a9a'); ng.addColorStop(1, '#161b3a');
    ctx.fillStyle = ng; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, -1, 0, 9, '#a6fbef', 0.7 * pulse); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#e8fffb'; ctx.beginPath(); ctx.ellipse(-1, 0, 1.8, 5.5, 0, 0, TAU); ctx.fill();
    ctx.restore();
    // collar ring joining lantern and hull
    ctx.beginPath(); ctx.ellipse(-27, 4, 6, 16, 0.05, 0, TAU);
    const cg = ctx.createLinearGradient(-33, 0, -21, 0); cg.addColorStop(0, '#2a3866'); cg.addColorStop(0.5, '#7a90c4'); cg.addColorStop(1, '#22305a');
    ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#d8e4ff';
    for (const ry of [-8, 0, 8, 14]) { ctx.beginPath(); ctx.arc(-26, 4 + ry * 0.9, 0.9, 0, TAU); ctx.fill(); }
  }
  function hullPath(ctx) {
    ctx.beginPath(); ctx.moveTo(-32, -8);
    ctx.bezierCurveTo(-22, -21, 2, -26, 30, -25);
    ctx.bezierCurveTo(52, -24, 72, -18, 82, -6);
    ctx.bezierCurveTo(88, 0, 84, 9, 72, 12);
    ctx.bezierCurveTo(52, 17, 18, 20, -12, 18);
    ctx.bezierCurveTo(-24, 17, -33, 8, -32, -8);
    ctx.closePath();
  }
  function shipHull(ctx, t) {
    hullPath(ctx);
    const g = ctx.createLinearGradient(0, -26, 0, 20);
    g.addColorStop(0, '#4f8ad0'); g.addColorStop(0.38, '#2f5f9e'); g.addColorStop(0.72, '#1c3870'); g.addColorStop(1, '#101c44');
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); hullPath(ctx); ctx.clip();
    glowDot(ctx, -30, 14, 42, '#ffb85a', 0.4); // lantern light bouncing on the belly
    // ribbed plating
    for (const rx of [-20, -7, 6, 19, 32, 45, 58, 70]) {
      ctx.beginPath(); ctx.moveTo(rx + 3, -30); ctx.quadraticCurveTo(rx - 3, -4, rx + 2, 24);
      ctx.strokeStyle = 'rgba(6,10,32,0.42)'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(rx + 4.6, -30); ctx.quadraticCurveTo(rx - 1.4, -4, rx + 3.6, 24);
      ctx.strokeStyle = 'rgba(160,205,255,0.26)'; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-36, 5); ctx.bezierCurveTo(0, 7, 40, 6, 90, 1);
    ctx.strokeStyle = 'rgba(6,10,32,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
    // glowing teal flank stripe
    ctx.beginPath(); ctx.moveTo(-36, 9.5); ctx.bezierCurveTo(0, 12, 44, 11, 90, 5); ctx.lineTo(90, 8.5); ctx.bezierCurveTo(44, 14.5, 0, 15.5, -36, 13); ctx.closePath();
    ctx.fillStyle = '#3fe0c8'; ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(160,255,240,0.5)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    // top sheen
    const sh = ctx.createLinearGradient(0, -26, 0, -14); sh.addColorStop(0, 'rgba(255,255,255,0.4)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(40, -20, 44, 5, -0.05, 0, TAU); ctx.fill();
    ctx.restore();
    // rivets + portholes
    ctx.fillStyle = 'rgba(200,225,255,0.55)';
    for (const rx of [-7, 6, 19, 32, 45, 58]) { ctx.beginPath(); ctx.arc(rx - 1.2, 0, 0.8, 0, TAU); ctx.fill(); }
    for (const [px, py] of [[12, -5], [24, -6], [36, -7]]) {
      ctx.beginPath(); ctx.arc(px, py, 2.7, 0, TAU);
      const pg = ctx.createRadialGradient(px - 0.8, py - 0.8, 0.3, px, py, 2.7); pg.addColorStop(0, '#fffbe0'); pg.addColorStop(0.6, '#ffe08a'); pg.addColorStop(1, '#d89a3a');
      ctx.fillStyle = pg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
    }
    hullPath(ctx); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  }
  function shellPath(ctx) {
    ctx.beginPath(); ctx.moveTo(46, -21);
    ctx.bezierCurveTo(32, -34, -6, -37, -38, -30);
    ctx.bezierCurveTo(-58, -25, -76, -15, -84, -3);
    ctx.bezierCurveTo(-72, -7, -54, -10, -32, -11);
    ctx.bezierCurveTo(-8, -12, 22, -13, 46, -21);
    ctx.closePath();
  }
  function shipShell(ctx, t) { // pearl carapace over the back, like a firefly's wing-case
    shellPath(ctx);
    const g = ctx.createLinearGradient(0, -37, 0, -10);
    g.addColorStop(0, '#fffdf4'); g.addColorStop(0.35, '#eef0f8'); g.addColorStop(0.75, '#c2cae2'); g.addColorStop(1, '#8e9ac2');
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); shellPath(ctx); ctx.clip();
    glowDot(ctx, -62, -6, 26, '#ffd87a', 0.45); // lantern glow through the rim
    ctx.strokeStyle = 'rgba(80,92,150,0.42)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-78, -8); ctx.bezierCurveTo(-60, -15, -30, -18, 42, -23); ctx.stroke();
    for (const sx of [-52, -22, 8]) { ctx.beginPath(); ctx.moveTo(sx, -40); ctx.quadraticCurveTo(sx - 3, -26, sx - 2, -16); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(40,46,90,0.55)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-66 + i * 6, -22 + i * 0.5); ctx.lineTo(-61 + i * 6, -25 + i * 0.4); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-50, -27); ctx.bezierCurveTo(-24, -33, 8, -33, 32, -27); ctx.stroke();
    ctx.restore();
    // teal trim along the lower edge
    ctx.beginPath(); ctx.moveTo(-84, -3); ctx.bezierCurveTo(-72, -7, -54, -10, -32, -11); ctx.bezierCurveTo(-8, -12, 22, -13, 46, -21);
    ctx.strokeStyle = '#3fe0c8'; ctx.lineWidth = 2.4; ctx.stroke();
    shellPath(ctx); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    // emblem: a small lantern-star
    ctx.beginPath(); ctx.arc(-30, -22, 3.6, 0, TAU); ctx.fillStyle = '#ffd34d'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
    sparkle(ctx, -30, -22, 2.4, '#fffbe0', 1);
  }
  function shipCanopy(ctx, t) {
    const path = () => {
      ctx.beginPath(); ctx.moveTo(44, -22);
      ctx.bezierCurveTo(54, -34, 74, -28, 84, -8);
      ctx.bezierCurveTo(76, -8, 68, -10, 60, -13);
      ctx.bezierCurveTo(54, -16, 49, -19, 44, -22);
      ctx.closePath();
    };
    path();
    const g = ctx.createLinearGradient(58, -33, 70, -8);
    g.addColorStop(0, '#f2ffff'); g.addColorStop(0.28, '#8ff0f2'); g.addColorStop(0.62, '#2fa8c8'); g.addColorStop(1, '#0e4466');
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); path(); ctx.clip();
    ctx.fillStyle = 'rgba(8,26,56,0.42)'; ctx.beginPath(); ctx.arc(63, -18, 4.6, 0, TAU); ctx.fill(); // pilot's helmet
    ctx.fillStyle = 'rgba(255,220,110,0.7)'; ctx.beginPath(); ctx.ellipse(66, -18.5, 1.8, 1.3, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(50, -25); ctx.bezierCurveTo(57, -30.5, 68, -29, 75, -21); ctx.stroke();
    ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(72, -15); ctx.lineTo(78, -11); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(55, -24, 1.1, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(60, -29.5); ctx.quadraticCurveTo(64, -20, 64, -11.5); ctx.stroke();
    path(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
  }
  function shipAntennae(ctx, t) {
    for (const [bx, by, ex, ey, ph] of [[52, -29, 97, -53, 0], [59, -27, 104, -42, 1.3]]) {
      const sw = Math.sin(t * 1.8 + ph) * 2.2, tx = ex + sw * 0.5, ty = ey + sw;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + 16, by - 22, tx, ty);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.strokeStyle = '#6f8cc8'; ctx.lineWidth = 0.9; ctx.stroke();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, tx, ty, 9, '#bfffe8', 0.55 + 0.3 * Math.sin(t * 3 + ph)); ctx.restore();
      ctx.beginPath(); ctx.arc(tx, ty, 2.6, 0, TAU); ctx.fillStyle = '#fff6c0'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke();
    }
  }
  function shipLegs(ctx) {
    for (const lx of [-6, 16, 38]) {
      ctx.beginPath(); ctx.moveTo(lx, 14); ctx.lineTo(lx - 7, 23); ctx.lineTo(lx + 1, 28.5);
      ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
      ctx.strokeStyle = '#7088ba'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(lx + 2.5, 29.5, 3.6, 1.6, 0, 0, TAU); ctx.fillStyle = '#2b3766'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.stroke();
    }
  }
  function shipLights(ctx, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const st = fract(t * 0.55), strobe = st < 0.04 || (st > 0.09 && st < 0.13) ? 1 : 0;
    if (strobe) glowDot(ctx, -70, -18, 12, '#ffffff', 0.9);
    [[-4, 16.5], [12, 17.6], [28, 17.4], [44, 15.4]].forEach(([lx, ly], i) => {
      const b = 0.25 + 0.75 * Math.max(0, Math.sin(t * 5 - i * 1.1));
      glowDot(ctx, lx, ly, 6, '#ffc86a', 0.6 * b);
    });
    glowDot(ctx, 84, -3, 8, '#9ffcee', 0.6 + 0.2 * Math.sin(t * 2.5));
    ctx.restore();
    ctx.fillStyle = strobe ? '#ffffff' : '#9aa6c8'; ctx.beginPath(); ctx.arc(-70, -18, 1.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8fffb'; ctx.beginPath(); ctx.arc(84, -3, 1.6, 0, TAU); ctx.fill();
  }

  G.drawShip = function (ctx, x, y, scale, t) {
    if (t == null) t = G.t || 0;
    const s = scale || 1, pulse = 0.82 + 0.13 * Math.sin(t * 3.2) + 0.05 * Math.sin(t * 13.7), flap = Math.sin(t * 2.4);
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 1.6) * 1.2 * s);
    ctx.scale(s, s);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    shipTrail(ctx, t, pulse);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glowDot(ctx, -56, 8, 84, '#ffd870', 0.32 * pulse); glowDot(ctx, -56, 8, 44, '#fff0b0', 0.3 * pulse);
    ctx.restore();
    shipVane(ctx, t, flap, true);
    shipLantern(ctx, t, pulse);
    shipLegs(ctx);
    shipHull(ctx, t);
    shipShell(ctx, t);
    shipCanopy(ctx, t);
    shipAntennae(ctx, t);
    shipVane(ctx, t, flap, false);
    shipLights(ctx, t);
    ctx.restore();
  };
})();
