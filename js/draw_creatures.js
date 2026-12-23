// 星萤远征 — procedural creature renderer (all designs original).
//
// G.drawCreature(ctx, spId, x, y, size, opts)
//   (x, y)  feet centre on the ground; size ≈ body height in px before look.scale.
//   Default facing is LEFT (toward -x); opts.flip makes the creature face right.
//   opts: { flip, t (seconds, idle animation), alpha 0..1, silhouette (solid dark shape, no face),
//           hurt 0..1 (white flash), squash (-0.5..0.6; positive flattens, negative stretches) }
//
// Everything is drawn in a 100-unit "body space": feet at (0,0), the top of the head near y = -100,
// the face toward -x. Animation is a pure function of opts.t and a hash of spId (no per-frame randomness).
(function () {
  const G = window.G;
  const TAU = Math.PI * 2, HALF_PI = Math.PI / 2;

  // ------------------------------------------------------------------ utils
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const frac = (v) => v - Math.floor(v);
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ------------------------------------------------------------------ colours
  const DEEP = [28, 22, 54], WARM_WHITE = [255, 252, 240];
  function parseHex(c) {
    if (typeof c !== 'string') return null;
    let s = c.trim().replace(/^#/, '');
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    if (!/^[0-9a-fA-F]{6}$/.test(s)) return null;
    const n = parseInt(s, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const css = (c) => 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')';
  const cssA = (c, a) => 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + a + ')';
  // amt > 0 lightens toward warm white, amt < 0 darkens toward deep indigo (richer than plain black)
  const shade = (c, amt) => css(amt < 0 ? mix(c, DEEP, -amt) : mix(c, WARM_WHITE, amt));

  function makePal(look) {
    const c1 = parseHex(look.c1) || [154, 158, 168];
    const c2 = parseHex(look.c2) || mix(c1, WARM_WHITE, 0.45);
    const c3 = parseHex(look.c3) || mix(c1, DEEP, 0.35);
    const p = {
      grad: true, face: true, detail: true,
      c1: css(c1), c1l: shade(c1, 0.38), c1d: shade(c1, -0.2), c1dd: shade(c1, -0.42),
      c2: css(c2), c2l: shade(c2, 0.4), c2d: shade(c2, -0.22), c2a: cssA(c2, 0.72),
      c3: css(c3), c3l: shade(c3, 0.5), c3d: shade(c3, -0.3), c3glow: cssA(c3, 0.55),
      line: shade(c1, -0.64),
      eye: '#21182f', white: '#ffffff', cheek: 'rgba(255,118,140,0.36)', mouthIn: '#7b2b3d', tongue: '#ff8ea2',
    };
    p.G = { 1: [p.c1l, p.c1, p.c1d], 2: [p.c2l, p.c2, p.c2d], 3: [p.c3l, p.c3, p.c3d] };
    return p;
  }
  // single-colour palettes: silhouette (codex) and the white hurt flash
  function monoPal(col) {
    const p = makePal({ c1: '#888888' });
    for (const k in p) if (typeof p[k] === 'string') p[k] = col;
    p.grad = p.face = p.detail = false;
    p.G = null;
    return p;
  }
  const SIL = monoPal('#1d2442'), FLASH = monoPal('#ffffff');

  // ------------------------------------------------------------------ look + per-species variation
  const ENUMS = {
    body: ['blob', 'quad', 'biped', 'serpent', 'bird', 'fish', 'orb'],
    ears: ['none', 'round', 'point', 'long', 'fin', 'leaf', 'antenna'],
    tail: ['none', 'short', 'long', 'flame', 'leaf', 'fin', 'bolt'],
    wings: ['none', 'small', 'big', 'fin'],
    pattern: ['none', 'spots', 'stripes', 'belly', 'crystal'],
    eyes: ['dot', 'big', 'sharp', 'sleepy'],
    aura: ['none', 'spark', 'flame', 'bubble', 'leaf', 'dust', 'wind', 'star'],
  };
  function normLook(src) {
    const n = {};
    for (const k in ENUMS) n[k] = ENUMS[k].indexOf(src[k]) >= 0 ? src[k] : ENUMS[k][0];
    n.horn = clamp(Math.round(+src.horn || 0), 0, 3);
    n.scale = clamp(+src.scale || 1, 0.4, 2);
    n.pal = makePal(src);
    return n;
  }
  const lookCache = new Map();
  function lookOf(spId) {
    const key = String(spId);
    const sp = G.SPECIES && G.SPECIES[spId];
    const src = sp ? sp.look || null : undefined;
    const hit = lookCache.get(key);
    if (hit && hit.sp === sp && hit.src === src) return hit.n;
    let n;
    if (!sp) n = normLook({ c1: '#9a9ea8', c2: '#cdd0d6', c3: '#70757f' }); // unknown → grey blob
    else if (!src) {
      const el = G.ELS && G.ELS[(sp.el || [])[0]];
      n = normLook({ c1: el ? el.color : '#9a9ea8' });
    } else n = normLook(src);
    lookCache.set(key, { sp, src, n });
    return n;
  }
  const varCache = new Map();
  function varOf(spId) {
    const key = String(spId);
    let v = varCache.get(key);
    if (v) return v;
    const r = mulberry(hashStr(key));
    v = {
      ph: r() * TAU, w: 0.94 + r() * 0.12, ht: 0.95 + r() * 0.1, hd: 0.94 + r() * 0.12, ear: 0.9 + r() * 0.22,
      mouth: Math.floor(r() * 4), cheek: r() < 0.65, ring: r() < 0.5, muzzle: r() < 0.75, tuft: r() < 0.6,
      R: [], spots: [],
    };
    for (let i = 0; i < 40; i++) v.R.push(r());
    const ns = 5 + Math.floor(r() * 3);
    for (let i = 0; i < ns; i++) v.spots.push([r() * 2 - 1, r() * 2 - 1, 0.13 + r() * 0.1]);
    varCache.set(key, v);
    return v;
  }

  // ------------------------------------------------------------------ per-call drawing state
  let C = null, P = null, L = null, V = null, T = 0, PH = 0, LW = 3, BLINK = false;

  function ell(x, y, rx, ry, rot) {
    C.beginPath();
    C.ellipse(x, y, rx > 0.05 ? rx : 0.05, ry > 0.05 ? ry : 0.05, rot || 0, 0, TAU);
  }
  function circ(x, y, r) { C.beginPath(); C.arc(x, y, r > 0.05 ? r : 0.05, 0, TAU); }
  function fs(style) { C.fillStyle = style; C.fill(); C.stroke(); }
  // soft radial gradient lit from the upper left, on colour k (1|2|3)
  function rg(x, y, r, k) {
    if (!P.grad) return k === 1 ? P.c1 : k === 2 ? P.c2 : P.c3;
    r = r > 1 ? r : 1;
    const s = P.G[k], g = C.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.06, x, y, r * 1.15);
    g.addColorStop(0, s[0]); g.addColorStop(0.55, s[1]); g.addColorStop(1, s[2]);
    return g;
  }
  function gloss(x, y, rx, ry, rot) {
    if (!P.detail) return;
    C.save(); C.globalAlpha *= 0.45; C.fillStyle = '#ffffff'; ell(x, y, rx, ry, rot); C.fill(); C.restore();
  }
  function sparkle(x, y, r) {
    C.beginPath(); C.moveTo(x, y - r);
    C.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y);
    C.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r);
    C.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y);
    C.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r);
    C.fill();
  }
  function star5(x, y, r) {
    C.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -HALF_PI + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
      C.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    C.closePath(); C.fill();
  }
  function diamond(x, y, r) {
    C.beginPath(); C.moveTo(x, y - r); C.lineTo(x + r * 0.6, y); C.lineTo(x, y + r); C.lineTo(x - r * 0.6, y); C.closePath(); C.fill();
  }
  function leafP(x, y, s, rot) {
    const c = Math.cos(rot), sn = Math.sin(rot);
    C.beginPath();
    C.moveTo(x - c * s, y - sn * s);
    C.quadraticCurveTo(x + sn * s * 0.7, y - c * s * 0.7, x + c * s, y + sn * s);
    C.quadraticCurveTo(x - sn * s * 0.7, y + c * s * 0.7, x - c * s, y - sn * s);
    C.fill();
  }
  // thin interior line (ribs, veins, gills) in its own state scope
  function thin(style, w, draw) {
    if (!P.detail) return;
    C.save(); C.strokeStyle = style; C.lineWidth = w; C.beginPath(); draw(); C.stroke(); C.restore();
  }

  // ------------------------------------------------------------------ face
  function eye(ex, ey, s, kx, side) {
    C.save();
    C.translate(ex, ey);
    C.scale(s * kx * side, s);
    C.lineWidth = 1.6;
    C.strokeStyle = P.eye;
    const type = L.eyes;
    if (BLINK && type !== 'sleepy') {
      C.beginPath(); C.moveTo(-4.6, 0); C.quadraticCurveTo(0, 2.8, 4.6, 0); C.stroke();
      C.restore(); return;
    }
    if (type === 'dot') {
      C.fillStyle = P.eye; ell(0, 0, 3.4, 4.4); C.fill();
      C.fillStyle = P.white; circ(-1.1, -1.7, 1.3); C.fill();
    } else if (type === 'big') {
      C.fillStyle = P.eye; ell(0, 0, 6.2, 7.6); C.fill();
      C.fillStyle = P.c3; ell(0, 1.7, 4.5, 5.3); C.fill();
      C.fillStyle = P.eye; ell(0, 2, 2.6, 3.3); C.fill();
      C.fillStyle = P.white; circ(-2.3, -3, 2.4); C.fill(); circ(2.3, 3.6, 1.1); C.fill();
    } else if (type === 'sharp') {
      // side > 0: outer corner on +x. Inner corner low, outer high, brow slanting down to the middle.
      C.beginPath(); C.moveTo(-5.6, 1.2); C.quadraticCurveTo(0, -6.6, 6.2, -2.4); C.quadraticCurveTo(1.6, 5.2, -5.6, 1.2); C.closePath();
      C.fillStyle = P.white; C.fill(); C.stroke();
      C.fillStyle = P.eye; ell(-0.4, 0, 2.5, 3.3); C.fill();
      C.fillStyle = P.white; circ(-1.2, -1.2, 0.9); C.fill();
      C.lineWidth = 2.3; C.beginPath(); C.moveTo(-6.8, -3.6); C.lineTo(6.6, -8.4); C.stroke();
    } else { // sleepy: half-lidded
      C.fillStyle = P.eye; ell(0, 0.8, 4.3, 4.3); C.fill();
      C.fillStyle = P.white; circ(-1.3, 2, 1); C.fill();
      C.beginPath(); C.moveTo(-5.4, 0.4); C.bezierCurveTo(-5.2, -6.4, 5.2, -6.4, 5.4, 0.4); C.closePath();
      C.fillStyle = P.c1; C.fill();
      C.beginPath(); C.moveTo(-5.6, 0.5); C.quadraticCurveTo(0, 2, 5.6, 0.5); C.stroke();
      C.beginPath(); C.moveTo(5.4, 0.5); C.lineTo(7, -0.6); C.stroke();
    }
    C.restore();
  }
  function mouth(mx, my, s) {
    let kind = V.mouth;
    if (L.eyes === 'sharp' && kind === 0) kind = 3;
    C.save();
    C.translate(mx, my); C.scale(s, s);
    C.strokeStyle = P.eye; C.lineWidth = 1.5;
    C.beginPath();
    if (kind === 0) {
      C.moveTo(-3.2, -0.6); C.quadraticCurveTo(0, 2.6, 3.2, -0.6); C.stroke();
    } else if (kind === 1) {
      C.moveTo(-4, -0.6); C.quadraticCurveTo(-2, 2.2, 0, -0.2); C.quadraticCurveTo(2, 2.2, 4, -0.6); C.stroke();
    } else if (kind === 2) {
      C.moveTo(-3, -0.8); C.quadraticCurveTo(0, -0.2, 3, -0.8); C.quadraticCurveTo(2.6, 4.4, 0, 4.6); C.quadraticCurveTo(-2.6, 4.4, -3, -0.8); C.closePath();
      C.fillStyle = P.mouthIn; C.fill(); C.stroke();
      C.fillStyle = P.tongue; ell(0.3, 3, 1.8, 1.1); C.fill();
    } else {
      C.moveTo(-3.4, -0.6); C.quadraticCurveTo(0, 2.6, 3.4, -0.6); C.stroke();
      C.beginPath(); C.moveTo(0.6, 0.9); C.lineTo(2.4, 0.4); C.lineTo(1.7, 3); C.closePath();
      C.fillStyle = P.white; C.lineWidth = 0.9; C.fill(); C.stroke();
    }
    C.restore();
  }
  // mode: 'two' (two eyes + mouth + cheeks), 'bird' (two eyes, beak drawn elsewhere), 'one' (side view, single eye)
  function face(fx, fy, s, mode) {
    if (!P.face) return;
    if (mode === 'one') { eye(fx, fy, s * 1.1, 1, -1); return; }
    const gap = mode === 'bird' ? 7.5 : 9.5;
    if (mode === 'two' && V.cheek && L.eyes !== 'sharp') {
      C.fillStyle = P.cheek;
      ell(fx - 15 * s, fy + 7 * s, 4.2 * s, 2.6 * s); C.fill();
      ell(fx + 16 * s, fy + 7 * s, 4.4 * s, 2.7 * s); C.fill();
    }
    eye(fx - gap * s, fy, s * 0.92, 0.86, -1);
    eye(fx + gap * s, fy, s, 1, 1);
    if (mode === 'two') mouth(fx - s, fy + 10 * s, s);
  }

  // ------------------------------------------------------------------ ears / horns / head
  function earShape(type, far) {
    const body = far ? P.c1d : P.c1, inner = far ? P.c2d : P.c2;
    if (type === 'round') {
      circ(0, -8, 11); fs(body);
      if (P.detail) { circ(0, -8, 6); C.fillStyle = inner; C.fill(); }
    } else if (type === 'point') {
      C.beginPath(); C.moveTo(-10, 5); C.quadraticCurveTo(-9, -12, 0, -26); C.quadraticCurveTo(9, -12, 10, 5); C.closePath(); fs(body);
      if (P.detail) {
        C.beginPath(); C.moveTo(-5, 3); C.quadraticCurveTo(-4.5, -8, 0, -17); C.quadraticCurveTo(4.5, -8, 5, 3); C.closePath();
        C.fillStyle = inner; C.fill();
      }
    } else if (type === 'long') {
      C.beginPath(); C.moveTo(-7, 5); C.bezierCurveTo(-13, -18, -9, -42, 0, -44); C.bezierCurveTo(9, -42, 11, -18, 7, 5); C.closePath(); fs(body);
      if (P.detail) {
        C.beginPath(); C.moveTo(-3, 2); C.bezierCurveTo(-7, -16, -5, -34, 0, -36); C.bezierCurveTo(5, -34, 6, -16, 3, 2); C.closePath();
        C.fillStyle = inner; C.fill();
      }
    } else if (type === 'fin') {
      C.beginPath(); C.moveTo(-8, 5); C.quadraticCurveTo(-7, -16, 12, -26); C.quadraticCurveTo(5, -12, 9, 5); C.closePath(); fs(inner);
      thin(P.c3, 1.3, () => { C.moveTo(-4, 3); C.quadraticCurveTo(-2, -10, 8, -20); C.moveTo(2, 3); C.quadraticCurveTo(3, -6, 9, -13); });
    } else if (type === 'leaf') {
      C.beginPath(); C.moveTo(0, 5); C.bezierCurveTo(-14, -4, -11, -24, 2, -32); C.bezierCurveTo(12, -22, 11, -4, 0, 5); C.closePath(); fs(inner);
      thin(P.c2d, 1.3, () => { C.moveTo(0, 3); C.quadraticCurveTo(-2, -14, 2, -29); C.moveTo(-1, -10); C.lineTo(-6, -15); C.moveTo(0, -17); C.lineTo(5, -21); });
    } else if (type === 'antenna') {
      const lw = C.lineWidth;
      C.beginPath(); C.moveTo(0, 4); C.quadraticCurveTo(-7, -12, 2, -24);
      C.lineWidth = lw * 1.9; C.stroke();
      C.strokeStyle = body; C.lineWidth = lw * 0.8; C.stroke();
      C.strokeStyle = P.line; C.lineWidth = lw;
      if (P.detail) {
        const ga = C.globalAlpha;
        C.globalAlpha = ga * (0.45 + 0.3 * Math.sin(T * 4 + PH + (far ? 1.2 : 0)));
        C.fillStyle = P.c3glow; circ(2, -27, 10); C.fill();
        C.globalAlpha = ga;
      }
      circ(2, -27, 5.5); fs(far ? P.c3d : P.c3);
      if (P.detail) { C.fillStyle = P.white; circ(0.6, -28.6, 1.8); C.fill(); }
    }
  }
  function ears(hd) {
    const type = L.ears;
    if (type === 'none') return;
    const s = Math.min(1.25, hd.r / 26) * V.ear * (type === 'long' ? 0.9 : 1);
    const sway = Math.sin(T * 1.9 + PH) * 0.06;
    for (let i = 0; i < 2; i++) {
      const far = i === 0;
      const a = far ? -1.0 : -2.08; // far ear toward the back (+x), near ear toward the face
      const d = hd.r * (type === 'antenna' ? 0.9 : 0.8);
      C.save();
      C.translate(hd.x + Math.cos(a) * d, hd.y + Math.sin(a) * d);
      let rot = a + HALF_PI + sway * (far ? 1.3 : 1);
      if (type === 'long') rot += far ? 0.28 : -0.1;
      if (type === 'fin') rot += 0.15;
      C.rotate(rot);
      const k = far ? s * 0.88 : s;
      C.scale(k, k);
      C.lineWidth = LW / k;
      earShape(type, far);
      C.restore();
    }
  }
  const HORNS = [[], [[-1.75, 1]], [[-2.1, 0.85], [-1.12, 0.85]], [[-1.62, 1.12], [-2.32, 0.72], [-0.96, 0.72]]];
  function horns(hd) {
    const n = L.horn;
    if (!n) return;
    const s = Math.min(1.25, hd.r / 26);
    for (const hc of HORNS[n]) {
      const a = hc[0], len = 20 * hc[1];
      C.save();
      C.translate(hd.x + Math.cos(a) * hd.r * 0.82, hd.y + Math.sin(a) * hd.r * 0.82);
      C.rotate(a + HALF_PI - 0.12);
      C.scale(s, s);
      C.lineWidth = LW / s;
      C.beginPath(); C.moveTo(-5.2, 4); C.quadraticCurveTo(-5.6, -len * 0.5, -1.6, -len); C.quadraticCurveTo(4.6, -len * 0.45, 5.2, 4); C.closePath();
      fs(P.c3);
      thin(P.c3l, 1.6, () => { C.moveTo(-2.6, -1); C.quadraticCurveTo(-3.2, -len * 0.5, -1.5, -len * 0.84); });
      thin(P.c3d, 1.2, () => {
        C.moveTo(-4.6, -len * 0.22); C.quadraticCurveTo(0, -len * 0.14, 4.4, -len * 0.26);
        C.moveTo(-3.8, -len * 0.48); C.quadraticCurveTo(0, -len * 0.4, 3.2, -len * 0.5);
      });
      C.restore();
    }
  }
  function head(hd) {
    horns(hd);
    ears(hd);
    circ(hd.x, hd.y, hd.r);
    fs(rg(hd.x, hd.y, hd.r, 1));
  }
  function tuft(x, y, s) { // little sprout on bare round heads
    C.save();
    C.translate(x, y); C.rotate(Math.sin(T * 2 + PH) * 0.12); C.scale(s, s);
    C.lineWidth = LW / s;
    C.beginPath(); C.moveTo(-4, 5); C.bezierCurveTo(-6, -8, 2, -16, 11, -14); C.bezierCurveTo(4, -10, 3, -3, 5, 5); C.closePath();
    fs(P.c2);
    C.restore();
  }

  // ------------------------------------------------------------------ tail / wings / crystals
  function tail(x, y, ang, s, override) {
    const type = override || L.tail;
    if (type === 'none') return;
    const sw = Math.sin(T * 2.4 + PH) * (type === 'long' ? 0.2 : 0.13);
    C.save();
    C.translate(x, y); C.rotate(ang + sw); C.scale(s, s);
    C.lineWidth = LW / s;
    if (type === 'short') {
      ell(7, -2, 11, 9.5); fs(P.c2);
      if (P.detail) { C.fillStyle = P.c2l; ell(5, -5, 4.5, 3.2, -0.3); C.fill(); }
    } else if (type === 'long') {
      const w = Math.sin(T * 2.4 + PH + 1) * 5;
      C.beginPath(); C.moveTo(0, -6);
      C.bezierCurveTo(16, -8, 22, -22 + w * 0.5, 34, -30 + w);
      C.bezierCurveTo(40, -34 + w, 46, -30 + w, 44, -24 + w);
      C.bezierCurveTo(34, -18 + w * 0.6, 22, 4, 0, 6);
      C.closePath(); fs(P.c1);
      ell(43, -28 + w, 6.5, 5.5, -0.5); fs(P.c3);
    } else if (type === 'flame') {
      C.beginPath(); C.moveTo(0, -5); C.quadraticCurveTo(10, -8, 14, -15); C.lineTo(19, -10); C.quadraticCurveTo(12, 2, 0, 5); C.closePath();
      fs(P.c1);
      const fl = 1 + 0.12 * Math.sin(T * 13 + PH) + 0.06 * Math.sin(T * 21.7);
      const wob = Math.sin(T * 9 + PH) * 2.2;
      C.save();
      C.translate(17, -13); C.rotate(-(ang + sw)); // flame always rises upward on screen
      if (P.detail) {
        const ga = C.globalAlpha;
        C.globalAlpha = ga * 0.5; C.fillStyle = P.c3glow; circ(0, -8, 16 * fl); C.fill(); C.globalAlpha = ga;
      }
      C.beginPath(); C.moveTo(0, 6);
      C.bezierCurveTo(-11, 5, -10, -9, -2 + wob, -25 * fl);
      C.bezierCurveTo(2, -15, 11, -9, 9, 0);
      C.quadraticCurveTo(7, 6, 0, 6); C.closePath();
      fs(P.c3);
      if (P.detail) {
        C.beginPath(); C.moveTo(0, 4); C.bezierCurveTo(-6, 3, -5, -6, -1 + wob * 0.6, -15 * fl); C.bezierCurveTo(2, -8, 6, -5, 5, 0); C.quadraticCurveTo(4, 4, 0, 4);
        C.fillStyle = P.c3l; C.fill();
      }
      C.restore();
    } else if (type === 'leaf') {
      const lw = C.lineWidth;
      C.beginPath(); C.moveTo(0, 0); C.quadraticCurveTo(12, -2, 18, -12);
      C.lineWidth = lw * 1.9; C.stroke(); C.strokeStyle = P.c1d; C.lineWidth = lw * 0.8; C.stroke();
      C.strokeStyle = P.line; C.lineWidth = lw;
      C.save(); C.translate(18, -12); C.rotate(-0.5 + Math.sin(T * 3 + PH) * 0.1);
      C.beginPath(); C.moveTo(0, 0); C.bezierCurveTo(4, -12, 18, -18, 30, -14); C.bezierCurveTo(22, -3, 10, 2, 0, 0); C.closePath();
      fs(P.c2);
      thin(P.c2d, 1.3, () => { C.moveTo(2, -1); C.quadraticCurveTo(14, -8, 27, -13); C.moveTo(12, -6); C.lineTo(15, -12); C.moveTo(18, -9); C.lineTo(20, -4); });
      C.restore();
    } else if (type === 'fin') {
      C.beginPath(); C.moveTo(0, -5); C.quadraticCurveTo(12, -8, 27, -22); C.quadraticCurveTo(24, -8, 18, 0);
      C.quadraticCurveTo(24, 8, 28, 20); C.quadraticCurveTo(12, 8, 0, 5); C.closePath();
      fs(P.c2);
      thin(P.c2d, 1.3, () => { C.moveTo(3, -2); C.lineTo(24, -18); C.moveTo(3, 0); C.lineTo(17, 0); C.moveTo(3, 2); C.lineTo(25, 16); });
    } else if (type === 'bolt') {
      C.beginPath();
      C.moveTo(0, -4); C.lineTo(12, -10); C.lineTo(10, -3); C.lineTo(24, -12); C.lineTo(21, -4); C.lineTo(39, -17);
      C.lineTo(27, 2); C.lineTo(29, -4); C.lineTo(15, 5); C.lineTo(17, -1); C.lineTo(2, 5); C.closePath();
      fs(P.c3);
      thin(P.c3l, 1.4, () => { C.moveTo(3, -2); C.lineTo(11, -6); C.moveTo(14, -6); C.lineTo(22, -10); C.moveTo(24, -6); C.lineTo(34, -13); });
    }
    C.restore();
  }
  function wing(x, y, s, far, force) {
    const type = force || L.wings;
    if (type === 'none') return;
    let flap = type === 'small' ? Math.sin(T * 9 + PH) * 0.45 : type === 'big' ? Math.sin(T * 3.6 + PH) * 0.32 : Math.sin(T * 2.8 + PH) * 0.22;
    if (L.body === 'bird') flap *= 1.3;
    C.save();
    C.translate(x + (far ? -7 : 0), y + (far ? -3 : 0));
    C.rotate(-0.35 - flap * (far ? 0.8 : 1));
    const k = s * (far ? 0.86 : 1);
    C.scale(k, k);
    C.lineWidth = LW / k;
    const fill = far ? P.c2d : P.c2;
    C.beginPath();
    if (type === 'small') {
      C.moveTo(0, 2); C.bezierCurveTo(-2, -14, 16, -28, 30, -22);
      C.quadraticCurveTo(31, -14, 24, -12); C.quadraticCurveTo(25, -5, 17, -4); C.quadraticCurveTo(15, 3, 7, 3); C.quadraticCurveTo(3, 5, 0, 2);
      C.closePath(); fs(fill);
      thin(P.c2d, 1.2, () => { C.moveTo(7, -4); C.quadraticCurveTo(14, -11, 23, -15); });
    } else if (type === 'big') {
      C.moveTo(0, 4); C.bezierCurveTo(-4, -26, 24, -56, 58, -52);
      C.quadraticCurveTo(61, -42, 52, -38); C.quadraticCurveTo(56, -28, 46, -26); C.quadraticCurveTo(48, -16, 37, -15);
      C.quadraticCurveTo(37, -5, 26, -5); C.quadraticCurveTo(22, 4, 12, 3); C.quadraticCurveTo(6, 7, 0, 4);
      C.closePath(); fs(fill);
      if (P.detail) {
        C.save(); C.globalAlpha *= 0.85; C.fillStyle = P.c3;
        C.beginPath(); C.moveTo(58, -52); C.quadraticCurveTo(61, -42, 52, -38); C.quadraticCurveTo(50, -44, 58, -52); C.fill();
        C.restore();
      }
      thin(far ? P.c2dd || P.c2d : P.c2d, 1.3, () => {
        C.moveTo(51, -38); C.lineTo(26, -27); C.moveTo(45, -26); C.lineTo(22, -18); C.moveTo(36, -15); C.lineTo(17, -9);
        C.moveTo(6, -6); C.quadraticCurveTo(18, -26, 40, -40);
      });
    } else { // 'fin' — translucent ribbed membrane
      C.moveTo(0, 3); C.quadraticCurveTo(6, -30, 42, -44);
      C.quadraticCurveTo(38, -32, 42, -24); C.quadraticCurveTo(32, -20, 34, -10); C.quadraticCurveTo(22, -8, 22, 0); C.quadraticCurveTo(10, 0, 0, 3);
      C.closePath(); fs(far ? P.c2d : P.c2a);
      thin(P.c3, 1.6, () => { C.moveTo(2, 0); C.quadraticCurveTo(14, -30, 42, -44); C.moveTo(2, 0); C.lineTo(41, -24); C.moveTo(2, 1); C.lineTo(33, -10); });
    }
    C.restore();
  }
  // shards behind the body: list of [x, y, outwardAngle, scale]
  function crystals(list) {
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      C.save();
      C.translate(c[0], c[1]); C.rotate(c[2] + HALF_PI); C.scale(c[3], c[3]);
      C.lineWidth = LW / c[3];
      C.beginPath(); C.moveTo(-6, 5); C.lineTo(-6.5, -10); C.lineTo(0, -24); C.lineTo(6.5, -10); C.lineTo(6, 5); C.closePath();
      fs(P.c3);
      if (P.detail) {
        C.beginPath(); C.moveTo(0, -24); C.lineTo(-6.5, -10); C.lineTo(-6, 5); C.lineTo(0, 5); C.closePath();
        C.fillStyle = P.c3l; C.fill();
        thin(P.c3d, 1, () => { C.moveTo(0, -23); C.lineTo(0, 4); C.moveTo(-6.4, -10); C.lineTo(6.4, -10); });
        if (i === 0) {
          const tw = Math.sin(T * 3 + PH);
          if (tw > 0) { C.globalAlpha *= tw; C.fillStyle = P.white; sparkle(0, -25, 7 * tw); }
        }
      }
      C.restore();
    }
  }

  // ------------------------------------------------------------------ body pattern (clipped to the body path)
  // box = region for spots/stripes; belly = ellipse used by the 'belly' pattern
  function pattern(path, cx, cy, rx, ry, belly) {
    const pt = L.pattern;
    if (!P.detail || pt === 'none') return;
    C.save();
    path(); C.clip();
    if (pt === 'spots') {
      C.fillStyle = P.c2;
      const m = Math.min(rx, ry);
      for (const s of V.spots) { circ(cx + s[0] * rx * 0.85, cy + s[1] * ry * 0.8 - ry * 0.1, s[2] * m * 1.15); C.fill(); }
    } else if (pt === 'stripes') {
      C.strokeStyle = P.c3; C.lineWidth = Math.max(4, Math.min(rx, ry) * 0.2);
      C.beginPath();
      for (let i = -1; i <= 1; i++) {
        const xx = cx + i * rx * 0.42;
        C.moveTo(xx - rx * 0.06, cy - ry * 1.3);
        C.quadraticCurveTo(xx + rx * 0.16, cy - ry * 0.45, xx - rx * 0.02, cy + ry * 0.2);
      }
      C.stroke();
    } else if (pt === 'belly' && belly) {
      C.fillStyle = P.c2; ell(belly.x, belly.y, belly.rx, belly.ry); C.fill();
      C.fillStyle = P.c2l; ell(belly.x - belly.rx * 0.25, belly.y - belly.ry * 0.35, belly.rx * 0.35, belly.ry * 0.25, -0.3); C.fill();
    } else if (pt === 'crystal') {
      C.fillStyle = P.c3l;
      const m = Math.min(rx, ry);
      for (let i = 0; i < 3; i++) { const s = V.spots[i]; diamond(cx + s[0] * rx * 0.7, cy + s[1] * ry * 0.6, m * 0.16); }
    }
    C.restore();
  }

  // ------------------------------------------------------------------ aura
  const AURA_RGB = {
    spark: [255, 226, 110], flame: [255, 140, 60], bubble: [160, 225, 255], leaf: [125, 212, 108],
    dust: [206, 176, 132], wind: [226, 255, 250], star: [222, 196, 255],
  };
  const AURA_COL = {}, AURA_GLOW = {};
  for (const k in AURA_RGB) {
    AURA_COL[k] = css(AURA_RGB[k]);
    AURA_GLOW[k] = [cssA(AURA_RGB[k], 0.34), cssA(AURA_RGB[k], 0)];
  }
  const EMBER_CORE = '#fff0b0';
  function aura(cx, cy, rad, front) {
    const type = L.aura;
    if (type === 'none' || !P.detail) return;
    const col = AURA_COL[type], ga = C.globalAlpha, R = V.R;
    C.save();
    if (!front && type !== 'dust' && type !== 'wind') {
      const g = C.createRadialGradient(cx, cy, rad * 0.2, cx, cy, rad * 1.35);
      g.addColorStop(0, AURA_GLOW[type][0]); g.addColorStop(1, AURA_GLOW[type][1]);
      C.globalAlpha = ga * (0.75 + 0.25 * Math.sin(T * 2.4 + PH));
      C.fillStyle = g; circ(cx, cy, rad * 1.35); C.fill();
    }
    C.fillStyle = col; C.strokeStyle = col;
    for (let i = 0; i < 8; i++) {
      const r1 = R[i * 4], r2 = R[i * 4 + 1], r3 = R[i * 4 + 2];
      if (type === 'spark') {
        if ((i % 2 === 0) !== front) continue;
        const p = frac(T * 0.7 + r1), a = Math.sin(p * Math.PI);
        C.globalAlpha = ga * a;
        sparkle(cx + (r2 * 2 - 1) * rad * 1.15, cy + (r3 * 2 - 1) * rad * 0.95 - p * 10, 2 + a * 4.5);
      } else if (type === 'flame') {
        if ((i % 2 === 0) !== front) continue;
        const p = frac(T * 0.55 + r1);
        const x = cx + (r2 * 2 - 1) * rad * 0.95 + Math.sin(T * 3 + i * 1.7) * 4, y = cy + rad * 0.75 - p * rad * 2.1;
        C.globalAlpha = ga * (1 - p) * 0.9;
        C.fillStyle = col; circ(x, y, 1.2 + (1 - p) * 3.6); C.fill();
        C.fillStyle = EMBER_CORE; circ(x, y, 0.6 + (1 - p) * 1.6); C.fill();
      } else if (type === 'bubble') {
        if ((i % 2 === 0) !== front) continue;
        const p = frac(T * 0.32 + r1), br = 2.5 + r3 * 4;
        const x = cx + (r2 * 2 - 1) * rad * 1.1 + Math.sin(T * 2 + i * 2.3) * 5, y = cy + rad * 0.85 - p * rad * 2.2;
        C.globalAlpha = ga * Math.min(1, (1 - p) * 1.6) * 0.9;
        C.lineWidth = 1.4; circ(x, y, br); C.stroke();
        C.fillStyle = '#ffffff'; circ(x - br * 0.35, y - br * 0.35, br * 0.28); C.fill();
      } else if (type === 'leaf') {
        const ang = r1 * TAU + T * (0.6 + r3 * 0.5);
        if ((Math.sin(ang) > 0) !== front) continue;
        C.globalAlpha = ga * 0.95;
        leafP(cx + Math.cos(ang) * rad * 1.15, cy + Math.sin(ang) * rad * 0.42 + Math.sin(T * 1.3 + i) * 8 - 6, 5 + r2 * 2, T * 2 + i);
      } else if (type === 'dust') {
        if ((i % 2 === 0) !== front) continue;
        const p = frac(T * 0.45 + r1);
        C.globalAlpha = ga * (1 - p) * 0.7;
        circ(cx + (r2 * 2 - 1) * rad * 1.25 + p * 12, -2 - p * (10 + r3 * 18), 1.5 + r3 * 2.6 + p * 2); C.fill();
      } else if (type === 'wind') {
        if (i >= 5) continue;
        const a0 = r1 * TAU + T * (1.4 + r2 * 0.6);
        if ((Math.sin(a0 + 0.45) > 0) !== front) continue;
        C.globalAlpha = ga * 0.75; C.lineWidth = 2.2;
        C.beginPath(); C.ellipse(cx, cy + (r3 - 0.5) * rad * 0.8, rad * (1.05 + r3 * 0.3), rad * 0.36, -0.12, a0, a0 + 0.9); C.stroke();
      } else if (type === 'star') {
        const ang = r1 * TAU + T * 0.8;
        if ((Math.sin(ang) > 0) !== front) continue;
        C.globalAlpha = ga * (0.6 + 0.4 * Math.sin(T * 5 + i * 1.9));
        star5(cx + Math.cos(ang) * rad * 1.2, cy + Math.sin(ang) * rad * 0.4 - 6 + Math.sin(T * 1.7 + i) * 6, 2.5 + r2 * 2.5);
      }
    }
    C.restore();
  }

  // ------------------------------------------------------------------ body types
  function bodyBlob() { // squishy mochi drop
    const w = 44 * V.w, hh = 86 * V.ht;
    const hd = { x: -3, y: -hh * 0.56, r: hh * 0.42 };
    aura(0, -hh * 0.5, hh * 0.62, false);
    if (L.pattern === 'crystal') crystals([[w * 0.4, -hh * 0.86, -1.15, 0.95], [w * 0.8, -hh * 0.58, -0.6, 0.75], [w * 0.02, -hh * 0.98, -1.62, 0.7]]);
    tail(w * 0.86, -hh * 0.2, -0.45, 0.95);
    wing(w * 0.42, -hh * 0.62, 0.92, true);
    horns(hd); ears(hd);
    if (L.ears === 'none' && !L.horn && V.tuft) tuft(2, -hh + 3, 1.1);
    C.fillStyle = P.c1d;
    ell(-w * 0.46, -1, 11, 6); C.fill(); C.stroke();
    ell(w * 0.4, -1, 10, 5.5); C.fill(); C.stroke();
    const path = () => {
      C.beginPath();
      C.moveTo(-w, -7);
      C.bezierCurveTo(-w - 3, -hh * 0.58, -w * 0.58, -hh, 0, -hh);
      C.bezierCurveTo(w * 0.62, -hh, w + 3, -hh * 0.54, w, -7);
      C.quadraticCurveTo(w, 0, w - 9, 0);
      C.lineTo(-w + 9, 0);
      C.quadraticCurveTo(-w, 0, -w, -7);
      C.closePath();
    };
    path(); C.fillStyle = rg(-w * 0.15, -hh * 0.58, hh * 0.72, 1); C.fill();
    pattern(path, w * 0.3, -hh * 0.55, w * 0.65, hh * 0.42, { x: -w * 0.2, y: -hh * 0.2, rx: w * 0.55, ry: hh * 0.25 });
    path(); C.stroke();
    gloss(-w * 0.42, -hh * 0.8, 9, 5, -0.6);
    face(hd.x - hd.r * 0.3, hd.y + hd.r * 0.12, hd.r / 26, 'two');
    wing(w * 0.42, -hh * 0.62, 0.92, false);
    aura(0, -hh * 0.5, hh * 0.62, true);
  }

  function leg(x, top, w, far) {
    const hw = w / 2;
    C.beginPath();
    C.moveTo(x - hw, top); C.lineTo(x - hw, -5);
    C.quadraticCurveTo(x - hw, 0, x, 0); C.quadraticCurveTo(x + hw, 0, x + hw, -5);
    C.lineTo(x + hw, top); C.closePath();
    fs(far ? P.c1d : P.c1);
    ell(x - 1.5, -2.5, hw * 1.15, 3.6); fs(far ? P.c2d : P.c2);
  }
  function bodyQuad() { // four-legged, big chibi head
    const cx = 10, cy = -36 * V.ht, rx = 38 * V.w, ry = 21 * V.ht;
    const hr = 24 * V.hd, hd = { x: cx - rx * 0.95, y: cy - ry - hr * 0.42, r: hr };
    aura(cx - 10, cy - 10, 50, false);
    if (L.pattern === 'crystal') crystals([[cx - 4, cy - ry + 3, -1.5, 0.85], [cx + 15, cy - ry + 4, -1.25, 1], [cx + 31, cy - ry + 9, -0.95, 0.75]]);
    tail(cx + rx * 0.9, cy - ry * 0.35, -0.7, 1);
    wing(cx + 4, cy - ry * 0.75, 0.95, true);
    leg(cx - rx * 0.3, cy, 12, true); leg(cx + rx * 0.72, cy, 12, true);
    leg(cx - rx * 0.62, cy, 13.5, false); leg(cx + rx * 0.42, cy, 13.5, false);
    const path = () => ell(cx, cy, rx, ry);
    path(); C.fillStyle = rg(cx - 6, cy - 4, rx, 1); C.fill();
    pattern(path, cx + 4, cy - 2, rx * 0.9, ry, { x: cx - 4, y: cy + ry * 0.62, rx: rx * 0.72, ry: ry * 0.5 });
    path(); C.stroke();
    head(hd);
    if (V.muzzle) { ell(hd.x - hr * 0.42, hd.y + hr * 0.42, hr * 0.46, hr * 0.32); fs(P.c2); }
    if (P.face) { C.fillStyle = P.eye; ell(hd.x - hr * 0.8, hd.y + hr * 0.3, 3.2, 2.3); C.fill(); }
    face(hd.x - hr * 0.2, hd.y - hr * 0.1, hr / 26, 'two');
    wing(cx + 4, cy - ry * 0.75, 0.95, false);
    aura(cx - 10, cy - 10, 50, true);
  }

  function foot(x, far) { ell(x, -4, 12, 6.5); fs(far ? P.c1d : P.c1); }
  function arm(x, y, far) {
    const sw = Math.sin(T * 2.2 + PH + (far ? 1.5 : 0)) * 0.12;
    C.save();
    C.translate(x, y); C.rotate((far ? -0.45 : 0.55) + sw);
    ell(0, 9, 6.5, 11); fs(far ? P.c1d : P.c1);
    C.restore();
  }
  function bodyBiped() { // upright, pear body, stubby arms
    const cx = 0, cy = -34 * V.ht, rx = 24 * V.w, ry = 28 * V.ht;
    const hr = 26 * V.hd, hd = { x: -4, y: cy - ry - hr * 0.5, r: hr };
    aura(0, -50, 48, false);
    if (L.pattern === 'crystal') crystals([[cx + rx * 0.75, cy - ry * 0.45, -0.5, 0.85], [cx + rx * 0.95, cy + ry * 0.05, -0.15, 0.7], [cx + rx * 0.35, cy - ry * 0.85, -1.0, 0.75]]);
    tail(cx + rx * 0.8, cy + ry * 0.45, -0.3, 1);
    wing(cx + rx * 0.5, cy - ry * 0.55, 0.95, true);
    arm(cx + rx * 0.7, cy - ry * 0.4, true);
    foot(cx + 11, true); foot(cx - 11, false);
    const path = () => {
      C.beginPath();
      C.moveTo(cx, cy - ry);
      C.bezierCurveTo(cx - rx * 0.85, cy - ry, cx - rx * 1.12, cy + ry * 0.45, cx - rx * 0.72, cy + ry * 0.92);
      C.quadraticCurveTo(cx, cy + ry * 1.12, cx + rx * 0.72, cy + ry * 0.92);
      C.bezierCurveTo(cx + rx * 1.12, cy + ry * 0.45, cx + rx * 0.85, cy - ry, cx, cy - ry);
      C.closePath();
    };
    path(); C.fillStyle = rg(cx - 4, cy - 2, rx * 1.1, 1); C.fill();
    pattern(path, cx + 2, cy, rx, ry, { x: cx - 5, y: cy + 5, rx: rx * 0.62, ry: ry * 0.62 });
    path(); C.stroke();
    arm(cx - rx * 0.78, cy - ry * 0.3, false);
    head(hd);
    face(hd.x - hr * 0.28, hd.y + hr * 0.1, hr / 26, 'two');
    wing(cx + rx * 0.5, cy - ry * 0.55, 0.95, false);
    aura(0, -50, 48, true);
  }

  function traceSmooth(pts, from, to, step) {
    for (let i = from; i !== to; i += step) {
      const a = pts[i], b = pts[i + step];
      C.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    C.lineTo(pts[to][0], pts[to][1]);
  }
  function bodySerpent() { // tapered S-curve rising into a wedge head
    const sw = Math.sin(T * 1.6 + PH), sw2 = Math.sin(T * 1.6 + PH + 1.3), k = V.w;
    const p0x = 46 * k, p0y = -6, p1x = 18 * k + sw * 3, p1y = 8, p2x = -50 * k, p2y = -2 + sw2 * 2, p3x = -22 * k + sw * 3, p3y = -50 * V.ht;
    const N = 16, top = [], bot = [], mid = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, m = 1 - u;
      const px = m * m * m * p0x + 3 * m * m * u * p1x + 3 * m * u * u * p2x + u * u * u * p3x;
      const py = m * m * m * p0y + 3 * m * m * u * p1y + 3 * m * u * u * p2y + u * u * u * p3y;
      let tx = 3 * m * m * (p1x - p0x) + 6 * m * u * (p2x - p1x) + 3 * u * u * (p3x - p2x);
      let ty = 3 * m * m * (p1y - p0y) + 6 * m * u * (p2y - p1y) + 3 * u * u * (p3y - p2y);
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl; ty /= tl;
      const nx = -ty, ny = tx; // toward the back / spine side
      const w = (u < 0.55 ? 2.5 + 14.5 * Math.pow(u / 0.55, 0.65) : 17 - 5 * ((u - 0.55) / 0.45)) * V.w;
      top.push([px + nx * w, py + ny * w]); bot.push([px - nx * w, py - ny * w]); mid.push([px, py, nx, ny, w]);
    }
    const path = () => {
      C.beginPath();
      C.moveTo(top[0][0], top[0][1]);
      traceSmooth(top, 0, N, 1);
      C.lineTo(bot[N][0], bot[N][1]);
      traceSmooth(bot, N, 0, -1);
      C.closePath();
    };
    const hr = 19 * V.hd, hx = p3x - 4, hy = p3y - 14, hd = { x: hx, y: hy, r: hr };
    aura(-8, -32, 50, false);
    if (L.pattern === 'crystal') {
      const cl = [];
      for (const i of [5, 8, 11]) cl.push([top[i][0], top[i][1], Math.atan2(mid[i][3], mid[i][2]), 0.8]);
      crystals(cl);
    }
    tail(p0x - 1, p0y, Math.atan2(p0y - p1y, p0x - p1x), 0.7);
    wing(top[11][0], top[11][1] + 3, 0.85, true);
    path(); C.fillStyle = rg(-14, -32, 52, 1); C.fill();
    if (P.detail && L.pattern !== 'none') {
      C.save(); path(); C.clip();
      if (L.pattern === 'belly') {
        C.beginPath(); C.moveTo(bot[1][0], bot[1][1]);
        for (let i = 2; i <= N; i++) C.lineTo(bot[i][0], bot[i][1]);
        for (let i = N; i >= 1; i--) { const m = mid[i]; C.lineTo(m[0] - m[2] * m[4] * 0.05, m[1] - m[3] * m[4] * 0.05); }
        C.closePath(); C.fillStyle = P.c2; C.fill();
        C.strokeStyle = P.c2d; C.lineWidth = 1.2; C.beginPath();
        for (let i = 3; i < N; i += 2) { const m = mid[i]; C.moveTo(m[0] - m[2] * m[4] * 0.05, m[1] - m[3] * m[4] * 0.05); C.lineTo(bot[i][0], bot[i][1]); }
        C.stroke();
      } else if (L.pattern === 'stripes') {
        C.strokeStyle = P.c3; C.lineWidth = 5; C.beginPath();
        for (let i = 3; i < N; i += 3) { C.moveTo(top[i][0], top[i][1]); C.lineTo(bot[i][0], bot[i][1]); }
        C.stroke();
      } else if (L.pattern === 'spots') {
        C.fillStyle = P.c2;
        for (let i = 2; i < N; i += 2) { const m = mid[i]; circ(m[0] + m[2] * m[4] * 0.4, m[1] + m[3] * m[4] * 0.4, m[4] * 0.32); C.fill(); }
      } else if (L.pattern === 'crystal') {
        C.fillStyle = P.c3l;
        for (let i = 3; i < N; i += 4) { const m = mid[i]; diamond(m[0] + m[2] * m[4] * 0.3, m[1] + m[3] * m[4] * 0.3, m[4] * 0.45); }
      }
      C.restore();
    }
    path(); C.stroke();
    horns(hd); ears(hd);
    C.beginPath();
    C.moveTo(hx + hr * 1.05, hy);
    C.bezierCurveTo(hx + hr * 1.05, hy - hr * 1.15, hx - hr * 0.6, hy - hr * 1.2, hx - hr * 1.15, hy - hr * 0.25);
    C.bezierCurveTo(hx - hr * 1.55, hy + hr * 0.25, hx - hr * 1.3, hy + hr * 0.78, hx - hr * 0.7, hy + hr * 0.75);
    C.bezierCurveTo(hx, hy + hr * 0.85, hx + hr * 1.05, hy + hr * 0.75, hx + hr * 1.05, hy);
    C.closePath();
    fs(rg(hx - 4, hy - 4, hr * 1.2, 1));
    if (P.face) { C.fillStyle = P.eye; circ(hx - hr * 1.22, hy + hr * 0.08, 1.3); C.fill(); }
    face(hx - hr * 0.3, hy - hr * 0.15, (hr / 26) * 1.05, 'two');
    wing(top[11][0], top[11][1] + 3, 0.85, false);
    aura(-8, -32, 50, true);
  }

  function featherFan(x, y) { // default bird tail when look.tail is 'none'
    const sw = Math.sin(T * 2.4 + PH) * 0.08;
    for (let k = -1; k <= 1; k++) {
      C.save(); C.translate(x, y); C.rotate(-0.25 + k * 0.32 + sw);
      ell(13, 0, 14, 5); fs(k === 0 ? P.c2 : P.c2d);
      C.restore();
    }
  }
  function birdLegs(x1, x2, top) {
    C.save();
    C.strokeStyle = P.c3d; C.lineWidth = 2.6;
    C.beginPath();
    for (const x of [x1, x2]) {
      const fx = x - 2, fy = top + 13;
      C.moveTo(x, top); C.lineTo(fx, fy);
      C.moveTo(fx, fy); C.lineTo(fx - 4, fy + 2.5);
      C.moveTo(fx, fy); C.lineTo(fx + 0.5, fy + 4);
      C.moveTo(fx, fy); C.lineTo(fx + 4, fy + 2);
    }
    C.stroke();
    C.restore();
  }
  function foldedWing(x, y) {
    C.save();
    C.translate(x, y); C.rotate(0.22 + Math.sin(T * 2.2 + PH) * 0.04);
    C.beginPath(); C.moveTo(-14, -6); C.bezierCurveTo(-2, -16, 22, -8, 28, 8); C.bezierCurveTo(16, 8, -6, 8, -14, -6); C.closePath();
    fs(P.c2);
    thin(P.c2d, 1.2, () => { C.moveTo(-6, -2); C.quadraticCurveTo(8, -4, 20, 5); C.moveTo(-2, 3); C.quadraticCurveTo(8, 2, 14, 6); });
    C.restore();
  }
  function beak(hd) {
    const r = hd.r, x = hd.x - r * 0.78, y = hd.y + r * 0.12;
    C.beginPath(); C.moveTo(x + 2, y - r * 0.2); C.quadraticCurveTo(x - r * 0.5, y - r * 0.12, x - r * 0.72, y + r * 0.22);
    C.quadraticCurveTo(x - r * 0.3, y + r * 0.3, x + 2, y + r * 0.26); C.closePath(); fs(P.c3);
    C.beginPath(); C.moveTo(x + 1, y + r * 0.26); C.quadraticCurveTo(x - r * 0.3, y + r * 0.32, x - r * 0.42, y + r * 0.34);
    C.quadraticCurveTo(x - r * 0.15, y + r * 0.52, x + 1, y + r * 0.44); C.closePath(); fs(P.c3d);
  }
  function bodyBird() { // round hovering bird
    const cx = 4, cy = -42 * V.ht, rx = 27 * V.w, ry = 25 * V.ht;
    const hr = 20 * V.hd, hd = { x: cx - rx * 0.62, y: cy - ry * 0.88, r: hr };
    aura(cx - 6, cy - 8, 46, false);
    if (L.pattern === 'crystal') crystals([[cx + rx * 0.45, cy - ry * 0.85, -1.1, 0.8], [cx + rx * 0.85, cy - ry * 0.35, -0.55, 0.75]]);
    if (L.tail === 'none') featherFan(cx + rx * 0.8, cy + 4); else tail(cx + rx * 0.85, cy + 2, -0.2, 1);
    birdLegs(cx - 7, cx + 7, cy + ry * 0.8);
    if (L.wings !== 'none') wing(cx + 6, cy - ry * 0.45, 1.1, true);
    const path = () => ell(cx, cy, rx, ry, -0.12);
    path(); C.fillStyle = rg(cx - 4, cy - 4, rx, 1); C.fill();
    pattern(path, cx + 4, cy - 2, rx * 0.9, ry, { x: cx - 7, y: cy + 7, rx: rx * 0.62, ry: ry * 0.66 });
    path(); C.stroke();
    if (L.wings === 'none') foldedWing(cx + 6, cy - 3);
    head(hd);
    beak(hd);
    face(hd.x - hr * 0.16, hd.y - hr * 0.12, (hr / 26) * 1.15, 'bird');
    if (L.wings !== 'none') wing(cx + 6, cy - ry * 0.45, 1.1, false);
    aura(cx - 6, cy - 8, 46, true);
  }

  function bodyFish() { // side-view swimmer, gently rocking
    const k = V.w, h = V.ht, cy = -46;
    C.save();
    C.translate(0, cy); C.rotate(Math.sin(T * 1.4 + PH) * 0.06); C.translate(0, -cy);
    const nose = -46 * k, tj = 36 * k, top = cy - 31 * h, bot = cy + 26 * h;
    const hd = { x: -22 * k, y: cy - 8, r: 22 };
    aura(-4, cy, 50, false);
    if (L.pattern === 'crystal') crystals([[-24 * k, top + 9, -1.85, 0.7], [18 * k, top + 12, -1.15, 0.7]]);
    tail(tj - 2, cy - 1, 0, L.tail === 'none' ? 0.85 : 1.15, L.tail === 'none' ? 'fin' : null);
    const ds = Math.sin(T * 2 + PH) * 2;
    C.beginPath(); C.moveTo(-14 * k, top + 4); C.quadraticCurveTo(-4 * k, top - 18, 12 * k + ds, top - 15); C.quadraticCurveTo(10 * k, top - 3, 18 * k, top + 9); C.closePath();
    fs(P.c2);
    thin(P.c2d, 1.2, () => { C.moveTo(-8 * k, top + 4); C.lineTo(2 * k + ds * 0.5, top - 12); C.moveTo(4 * k, top + 6); C.lineTo(10 * k + ds, top - 10); });
    horns(hd); ears(hd);
    wing(4 * k, top + 10, 0.85, true);
    const path = () => {
      C.beginPath(); C.moveTo(nose, cy + 2);
      C.bezierCurveTo(nose, top - 4, tj * 0.35, top - 2, tj, cy - 2);
      C.bezierCurveTo(tj * 0.4, bot + 4, nose + 2, bot + 2, nose, cy + 2);
      C.closePath();
    };
    path(); C.fillStyle = rg(-12, cy - 6, 46, 1); C.fill();
    pattern(path, 2, cy - 4, 36 * k, 24 * h, { x: -6 * k, y: cy + 17 * h, rx: 36 * k, ry: 12 * h });
    path(); C.stroke();
    thin(P.c1dd, 1.6, () => { C.moveTo(-14 * k, cy - 13); C.quadraticCurveTo(-8 * k, cy, -14 * k, cy + 13); });
    C.save();
    C.translate(-4 * k, cy + 6); C.rotate(0.3 + Math.sin(T * 3 + PH) * 0.25);
    C.beginPath(); C.moveTo(0, 0); C.quadraticCurveTo(12, -4, 20, 4); C.quadraticCurveTo(12, 10, 0, 4); C.closePath();
    fs(P.c2a);
    C.restore();
    gloss(-26 * k, top + 10, 8, 4, -0.3);
    face(-28 * k, cy - 6, 1.1, 'one');
    if (P.face) {
      C.save(); C.strokeStyle = P.eye; C.lineWidth = 1.6;
      C.beginPath(); C.moveTo(nose + 3, cy + 6); C.quadraticCurveTo(nose + 7, cy + 9, nose + 10, cy + 6); C.stroke();
      C.restore();
    }
    wing(4 * k, top + 10, 0.85, false);
    aura(-4, cy, 50, true);
    C.restore();
  }

  function ring(cx, cy, r, front) {
    C.save();
    C.translate(cx, cy); C.rotate(-0.22);
    C.beginPath(); C.ellipse(0, r * 0.25, r * 1.5, r * 0.36, 0, front ? 0 : Math.PI, front ? Math.PI : TAU);
    C.lineWidth = LW + 5; C.strokeStyle = P.line; C.stroke();
    C.lineWidth = 4.2; C.strokeStyle = P.c3; C.stroke();
    C.restore();
  }
  function bodyOrb() { // floating sphere, sometimes ringed
    const r = 33 * V.w, cx = 0, cy = -46;
    const hd = { x: cx, y: cy, r: r };
    aura(cx, cy, r * 1.45, false);
    if (V.ring) ring(cx, cy, r, false);
    if (L.pattern === 'crystal') crystals([[cx + r * 0.55, cy - r * 0.78, -0.95, 0.9], [cx + r * 0.15, cy - r * 0.95, -1.4, 0.75], [cx + r * 0.88, cy - r * 0.38, -0.4, 0.7]]);
    tail(cx + r * 0.62, cy + r * 0.66, 0.55, 0.9);
    wing(cx + r * 0.55, cy - r * 0.3, 0.95, true);
    horns(hd); ears(hd);
    if (L.ears === 'none' && !L.horn && V.tuft) tuft(cx + 2, cy - r + 3, 1);
    const path = () => circ(cx, cy, r);
    path(); C.fillStyle = rg(cx, cy, r, 1); C.fill();
    pattern(path, cx + r * 0.3, cy - r * 0.1, r * 0.65, r * 0.8, { x: cx - r * 0.12, y: cy + r * 0.48, rx: r * 0.62, ry: r * 0.4 });
    path(); C.stroke();
    gloss(cx - r * 0.42, cy - r * 0.48, r * 0.26, r * 0.14, -0.7);
    face(cx - r * 0.26, cy + r * 0.02, r / 28, 'two');
    if (V.ring) ring(cx, cy, r, true);
    wing(cx + r * 0.55, cy - r * 0.3, 0.95, false);
    aura(cx, cy, r * 1.45, true);
  }

  const BODY = { blob: bodyBlob, quad: bodyQuad, biped: bodyBiped, serpent: bodySerpent, bird: bodyBird, fish: bodyFish, orb: bodyOrb };
  const FOOT = { blob: 44, quad: 48, biped: 30, serpent: 46, bird: 24, fish: 32, orb: 28 }; // shadow half-width
  const FLOAT = { orb: [11, 4, 1.6], fish: [10, 3.5, 1.3], bird: [9, 4, 2.4] }; // [lift, amplitude, speed]

  // ------------------------------------------------------------------ public entry
  G.drawCreature = function (ctx, spId, x, y, size, opts) {
    if (!ctx) return;
    opts = opts || {};
    let alpha = opts.alpha == null ? 1 : +opts.alpha;
    if (!(alpha > 0)) return;
    if (alpha > 1) alpha = 1;
    const look = lookOf(spId), v = varOf(spId);
    const t = +opts.t || 0;
    const sc = Math.max(0.02, ((+size || 80) * look.scale) / 100);
    const sil = !!opts.silhouette;
    const hurt = sil ? 0 : clamp(+opts.hurt || 0, 0, 1);
    const sq = clamp(+opts.squash || 0, -0.5, 0.6);
    const br = Math.sin(t * 2.2 + v.ph);
    const sx = (1 + sq * 0.6) * (1 - 0.022 * br), sy = (1 - sq) * (1 + 0.028 * br);
    const fl = FLOAT[look.body];
    const lift = fl ? fl[0] + fl[1] * Math.sin(t * fl[2] + v.ph) : 0;

    C = ctx; L = look; V = v; T = t; PH = v.ph;
    BLINK = t !== 0 && frac((t + v.ph * 0.37) / 4.3) < 0.035;
    LW = clamp(3.2 * sc, 1.1, 3.8) / sc;

    ctx.save();
    try {
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      ctx.globalAlpha *= alpha;
      const ga = ctx.globalAlpha;
      // ground shadow (shrinks while hovering)
      const fw = FOOT[look.body] * v.w * sx * (fl ? 1 - lift / 40 : 1);
      ctx.globalAlpha = ga * (fl ? 0.75 : 1);
      ctx.fillStyle = 'rgba(8,10,28,0.24)';
      ell(0, 0, fw, fw * 0.26); ctx.fill();
      ctx.globalAlpha = ga;
      if (opts.flip) ctx.scale(-1, 1);
      ctx.scale(sx, sy);
      ctx.translate(0, -lift);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const draw = BODY[look.body];
      P = sil ? SIL : look.pal;
      ctx.lineWidth = LW; ctx.strokeStyle = P.line;
      draw();
      if (hurt > 0) { // white flash: same shapes again in flat white on top
        ctx.globalAlpha = ga * hurt;
        P = FLASH;
        ctx.lineWidth = LW; ctx.strokeStyle = P.line;
        draw();
      }
    } finally {
      ctx.restore();
      C = null; P = null;
    }
  };
  G.drawCreature.ENUMS = ENUMS;
})();
