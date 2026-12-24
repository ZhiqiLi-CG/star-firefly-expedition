// Battle move effects: a library of parameterised effect archetypes (ARCH) and a table (TABLE) that gives every
// move its own look. An effect is a pure function of time, so nothing has to be simulated or cleaned up.
//   const fx = G.MoveFx.make(moveId, el, cat, fromSpot, toSpot)   spots: {x, y (ground), size}
//   fx.lead  seconds of wind-up before the effect starts;  fx.hit  seconds (from the very start) of the impact
//   fx.end   total seconds;  fx.back(ctx, t) dims the arena;  fx.draw(ctx, t) draws;  fx.shake(t) → camera offset
(function () {
  const G = window.G, TAU = Math.PI * 2, { sin, cos, min, max, abs, PI } = Math;
  const cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const seg = (t, a, b) => cl((t - a) / (b - a));
  const mix = (a, b, k) => a + (b - a) * k;
  const eo = (k) => 1 - (1 - k) * (1 - k), ei = (k) => k * k, es = (k) => k * k * (3 - 2 * k);
  const H = (i, s) => { const v = sin(i * 127.1 + (s || 0) * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
  const bell = (k, a, b) => min(cl(k / a), cl((1 - k) / b)); // fade in over a, out over b
  const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${cl(a).toFixed(3)})`; };

  // element identity: main, dark, light
  const PAL = {
    moss: ['#62cf6e', '#22683a', '#dcffa8'], tide: ['#43aef2', '#1b5fae', '#d6f6ff'], flame: ['#ff7a35', '#b32a14', '#ffe08a'],
    bolt: ['#ffd633', '#c07a08', '#fffbd0'], rock: ['#c0935c', '#6b4a2c', '#f3dcb0'], gale: ['#7fe3cf', '#23747f', '#f0fffb'],
    star: ['#b98cff', '#5a37b8', '#f6e6ff'], plain: ['#ffdc82', '#664168', '#fff9dc'],
    frost: ['#9fe4ff', '#3a86c8', '#f2fdff'], brawl: ['#f08a4a', '#8a3524', '#ffe2b8'], shade: ['#6a5aa8', '#221a44', '#f2e9a8'],
    gear: ['#e0a53c', '#4a5670', '#5fe0d8'], venom: ['#b4dc3c', '#7a2f86', '#f0ffc0'], chime: ['#e8b070', '#a04868', '#fff0d8'],
  };

  // ---------------- drawing primitives ----------------
  function glow(c, x, y, r, col, a) {
    if (r <= 0.5 || a <= 0.01) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r); // painted and then added, so the hue survives a bright backdrop
    g.addColorStop(0, rgba(col, a * 0.6)); g.addColorStop(0.4, rgba(col, a * 0.27)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    const o = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; c.fill(); c.globalCompositeOperation = o;
  }
  function puff(c, x, y, r, col, a) { // soft matte cloud ball
    if (r <= 0.5 || a <= 0.01) return;
    const g = c.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(0.6, rgba(col, a * 0.75)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  const ell = (c, x, y, rx, ry, rot, a0, a1) => { c.beginPath(); c.ellipse(x, y, max(0.1, rx), max(0.1, ry), rot || 0, a0 || 0, a1 == null ? TAU : a1); };
  // filled ribbon along pts whose half-width follows prof(s), s = 0..1
  function ribbon(c, pts, w, col, prof) {
    const n = pts.length; if (n < 2) return;
    const L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy) || 1;
      const s = i / (n - 1), h = w * (prof ? prof(s) : sin(PI * s));
      L.push([pts[i][0] - dy / q * h, pts[i][1] + dx / q * h]); R.push([pts[i][0] + dy / q * h, pts[i][1] - dx / q * h]);
    }
    c.fillStyle = col; c.beginPath(); c.moveTo(L[0][0], L[0][1]);
    for (let i = 1; i < n; i++) c.lineTo(L[i][0], L[i][1]);
    for (let i = n - 1; i >= 0; i--) c.lineTo(R[i][0], R[i][1]);
    c.closePath(); c.fill();
  }
  function poly(c, pts, fill, line, lw) {
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw || 1.5; c.lineJoin = 'round'; c.stroke(); }
  }
  function spiky(c, x, y, n, r0, r1, rot, fill, line, lw, jit) {
    const P = []; for (let i = 0; i < n * 2; i++) { const a = rot + i * PI / n, r = (i % 2 ? r0 : r1) * (jit ? 1 - jit * H(i, n) : 1); P.push([x + cos(a) * r, y + sin(a) * r]); }
    poly(c, P, fill, line, lw);
  }
  // small props carried by volleys, storms, clouds …
  function prop(c, kind, x, y, r, rot, p, a) {
    c.save(); c.translate(x, y); c.rotate(rot); if (a != null) c.globalAlpha *= cl(a);
    const [m, dk, lt] = [p.c, p.c2, p.c3]; c.lineJoin = 'round'; c.lineCap = 'round';
    switch (kind) {
      case 'leaf': c.fillStyle = m; c.strokeStyle = dk; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(-r * 0.1, -r * 0.85, r * 1.25, 0); c.quadraticCurveTo(-r * 0.1, r * 0.85, -r, 0); c.fill(); c.stroke(); c.strokeStyle = lt; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-r * 0.8, 0); c.lineTo(r * 0.9, 0); c.stroke(); break;
      case 'petal': c.fillStyle = p.c4 || '#ff9fce'; c.strokeStyle = p.c5 || '#d9569b'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-r, 0); c.bezierCurveTo(-r * 0.4, -r, r * 0.9, -r * 0.9, r * 0.75, 0); c.bezierCurveTo(r * 0.9, r * 0.9, -r * 0.4, r, -r, 0); c.fill(); c.stroke(); break;
      case 'thorn': poly(c, [[r * 1.7, 0], [-r, -r * 0.42], [-r * 0.6, 0], [-r, r * 0.42]], m, dk, 1.5); c.strokeStyle = lt; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-r * 0.4, -1); c.lineTo(r * 1.2, 0); c.stroke(); break;
      case 'feather': c.fillStyle = lt; c.strokeStyle = dk; c.lineWidth = 1.5; c.beginPath(); c.moveTo(r * 1.5, 0); c.quadraticCurveTo(0, -r * 0.8, -r * 1.1, -r * 0.3); c.lineTo(-r * 0.8, 0); c.lineTo(-r * 1.2, r * 0.25); c.quadraticCurveTo(0, r * 0.6, r * 1.5, 0); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-r * 1.6, 0); c.lineTo(r, 0); c.stroke(); c.fillStyle = m; c.beginPath(); c.moveTo(-r * 0.2, 0); c.quadraticCurveTo(-r * 0.6, r * 0.5, -r * 1.2, r * 0.25); c.lineTo(-r * 0.8, 0); c.fill(); break;
      case 'rock': { const P = []; for (let i = 0; i < 8; i++) { const q = i * TAU / 8, R = r * (0.78 + 0.3 * H(i, Math.round(r))); P.push([cos(q) * R, sin(q) * R]); } poly(c, P, m, dk, max(1.5, r * 0.09)); poly(c, [P[4], P[5], P[6], [0, -r * 0.15]], lt); poly(c, [P[0], P[1], P[2], [r * 0.1, r * 0.2]], rgba(dk, 0.55)); break; }
      case 'shard': poly(c, [[r * 1.5, 0], [r * 0.1, -r * 0.55], [-r * 1.2, -r * 0.15], [-r * 0.6, r * 0.5]], m, dk, 1.6); poly(c, [[r * 1.4, 0], [r * 0.1, -r * 0.5], [-r * 0.5, 0]], lt); break;
      case 'gem': poly(c, [[0, -r * 1.3], [r * 0.7, -r * 0.3], [r * 0.45, r], [-r * 0.45, r], [-r * 0.7, -r * 0.3]], m, dk, 1.6); poly(c, [[0, -r * 1.2], [-r * 0.6, -r * 0.3], [-r * 0.1, r * 0.8]], lt); break;
      case 'drop': c.fillStyle = m; c.strokeStyle = dk; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-r * 1.7, 0); c.quadraticCurveTo(-r * 0.2, -r * 0.9, r * 0.5, -r * 0.62); c.arc(r * 0.35, 0, r * 0.65, -1.4, 1.4); c.quadraticCurveTo(-r * 0.2, r * 0.9, -r * 1.7, 0); c.fill(); c.stroke(); c.fillStyle = '#ffffff'; ell(c, r * 0.45, -r * 0.22, r * 0.2, r * 0.14); c.fill(); break;
      case 'pearl': c.fillStyle = m; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.fillStyle = lt; c.beginPath(); c.arc(-r * 0.15, -r * 0.15, r * 0.72, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-r * 0.35, -r * 0.35, r * 0.28, 0, TAU); c.fill(); break;
      case 'bubble': c.fillStyle = rgba(m, 0.64); c.strokeStyle = dk; c.lineWidth = max(3.8, r * 0.31); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke(); c.strokeStyle = lt; c.lineWidth *= 0.5; c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = max(1.5, r * 0.16); c.beginPath(); c.arc(0, 0, r * 0.68, PI * 1.05, PI * 1.45); c.stroke(); break;
      case 'star': glow(c, 0, 0, r * 2.4, m, 0.6); spiky(c, 0, 0, 4, r * 0.34, r * 1.35, 0, lt, m, 1.4); break;
      case 'star5': spiky(c, 0, 0, 5, r * 0.5, r * 1.15, -PI / 2, m, dk, 1.6); spiky(c, 0, 0, 5, r * 0.28, r * 0.68, -PI / 2, lt); break;
      case 'ember': glow(c, 0, 0, r * 2.6, m, 0.75); c.fillStyle = m; c.beginPath(); c.moveTo(-r * 1.9, 0); c.quadraticCurveTo(0, -r, r * 0.8, 0); c.quadraticCurveTo(0, r, -r * 1.9, 0); c.fill(); c.fillStyle = lt; c.beginPath(); c.arc(r * 0.1, 0, r * 0.42, 0, TAU); c.fill(); break;
      case 'zap': poly(c, [[-r * 1.2, -r * 0.15], [r * 0.15, -r * 0.75], [0, -r * 0.1], [r * 1.3, -r * 0.1], [-r * 0.2, r * 0.8], [r * 0.05, r * 0.15]], lt, m, 2.2); break;
      case 'snow': c.strokeStyle = lt; c.lineWidth = max(1.6, r * 0.2); for (let i = 0; i < 3; i++) { c.rotate(PI / 3); c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(r * 0.5, 0); c.lineTo(r * 0.85, -r * 0.35); c.moveTo(-r * 0.5, 0); c.lineTo(-r * 0.85, r * 0.35); c.stroke(); } break;
      case 'plus': c.fillStyle = lt; c.strokeStyle = m; c.lineWidth = 1.5; c.beginPath(); c.rect(-r * 0.3, -r, r * 0.6, r * 2); c.rect(-r, -r * 0.3, r * 2, r * 0.6); c.stroke(); c.fill(); break;
      case 'note': c.fillStyle = c.strokeStyle = m; c.lineWidth = max(2, r * 0.2); ell(c, -r * 0.4, r * 0.7, r * 0.5, r * 0.36, -0.4); c.fill(); c.beginPath(); c.moveTo(r * 0.02, r * 0.6); c.lineTo(r * 0.02, -r); c.quadraticCurveTo(r * 0.9, -r * 0.7, r * 0.6, 0); c.stroke(); break;
      case 'note2': c.fillStyle = c.strokeStyle = m; c.lineWidth = max(2, r * 0.2); ell(c, -r * 0.8, r * 0.7, r * 0.42, r * 0.3, -0.4); c.fill(); ell(c, r * 0.55, r * 0.5, r * 0.42, r * 0.3, -0.4); c.fill(); c.beginPath(); c.moveTo(-r * 0.45, r * 0.6); c.lineTo(-r * 0.45, -r * 0.8); c.lineTo(r * 0.9, -r); c.lineTo(r * 0.9, r * 0.4); c.stroke(); break;
      case 'moon': c.fillStyle = m; c.lineWidth = max(2, r * 0.12); c.strokeStyle = dk; c.beginPath(); c.arc(0, 0, r, 0.7, TAU - 0.7); c.quadraticCurveTo(-r * 0.35, 0, r * cos(0.7), r * sin(0.7)); c.fill(); c.stroke(); break;
      default: glow(c, 0, 0, r * 2, m, 0.7); c.fillStyle = lt; c.beginPath(); c.arc(0, 0, r * 0.6, 0, TAU); c.fill();
    }
    c.restore();
  }
  function sparks(c, x, y, t, d, n, r, p, seed, up) { // little droplets thrown out of an impact
    const k = t / d; if (k <= 0 || k >= 1) return;
    for (let i = 0; i < n; i++) {
      const a = up ? -PI * (0.1 + 0.8 * H(i, seed)) : TAU * H(i, seed), v = r * (0.45 + 0.55 * H(i, seed + 3)) * eo(k);
      const px = x + cos(a) * v, py = y + sin(a) * v + r * 0.5 * k * k; c.globalAlpha = 1 - k;
      c.fillStyle = i % 3 ? p.c : p.c3; c.beginPath(); c.arc(px, py, (2 + 3.4 * H(i, seed + 5)) * (1 - k * 0.6), 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }
  function zigzag(x0, y0, x1, y1, amp, seed, n) {
    const P = [], dx = x1 - x0, dy = y1 - y0, q = Math.hypot(dx, dy) || 1; n = n || max(5, Math.round(q / 34));
    for (let i = 0; i <= n; i++) { const s = i / n, o = i && i < n ? (H(i, seed) - 0.5) * 2 * amp : 0; P.push([x0 + dx * s - dy / q * o, y0 + dy * s + dx / q * o]); }
    return P;
  }
  function arcLine(c, P, w, p, a) { // electric stroke: halo, colour, white core
    c.lineJoin = 'round'; c.lineCap = 'round';
    const go = () => { c.beginPath(); P.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.stroke(); };
    c.strokeStyle = rgba(p.c, 0.28 * a); c.lineWidth = w * 4.2; go(); c.strokeStyle = rgba(p.c2, 0.75 * a); c.lineWidth = w * 2.1; go();
    c.strokeStyle = rgba(p.c, a); c.lineWidth = w * 1.5; go(); c.strokeStyle = rgba('#ffffff', a); c.lineWidth = w * 0.6; go();
  }

  // ---------------- archetypes: (ctx, t seconds, d duration, e environment, p parameters) ----------------
  // e: A/B centres of user/target, gA/gB ground y, sA/sB sizes, M muzzle point, dir ±1, S strength scale
  const at = (e, p) => (p.on === 'A' ? { x: e.A.x, y: e.A.y, g: e.gA, s: e.sA } : { x: e.B.x, y: e.B.y, g: e.gB, s: e.sB });
  const ARCH = {
    // Tapered air trails end just behind the attacking silhouette. Shorter
    // paired strokes let the claw pass read separately from a shoulder charge.
    wake(c, t, d, e, p) {
      const f = bell(t / d, 0.18, 0.5);
      const x = e.A.x + e.offset.dx, y = e.A.y + e.offset.dy;
      const length = min(abs(x - e.A.x), p.len || 156);
      if (length < 12) return;
      c.save(); c.translate(x, y); c.scale(e.dir, 1);
      c.rotate(Math.atan2(e.B.y - e.A.y, abs(e.B.x - e.A.x)));
      c.globalAlpha = f;
      for (let i = 0; i < p.n; i++) {
        const h = (i - (p.n - 1) / 2) * 19;
        const l = length * (0.66 + H(i, 9) * 0.45);
        const pts = [[-l - 28, h * 1.4], [-l * 0.52 - 28, h], [-26, h * 0.86]];
        ribbon(c, pts, 7, p.c2); ribbon(c, pts, 4.5, i % 2 ? p.c : p.c3);
      }
      c.restore();
    },
    // crescent cuts across the target
    slash(c, t, d, e, p) {
      const n = p.n || 1, gap = p.gap || 0.08, o = at(e, p), L = (p.len || 92) * e.S, w = (p.w || 13) * e.S, bow = p.bow == null ? 0.42 : p.bow;
      for (let i = 0; i < n; i++) {
        const tt = t - i * gap; if (tt <= 0 || tt > 0.4) continue;
        const u = eo(seg(tt, 0, 0.13)), v = ei(seg(tt, 0.13, 0.4)), f = 1 - seg(tt, 0.26, 0.4), ang = (p.ang == null ? -0.7 : p.ang) + i * (p.turn || 0);
        const off = (i - (n - 1) / 2) * (p.off || 0), P = [];
        for (let j = 0; j <= 20; j++) { const s = mix(v * 0.7, u, j / 20), x = (s * 2 - 1) * L, y = -bow * L * sin(PI * s) + bow * L * 0.5 + off; P.push([x, y]); }
        c.save(); c.translate(o.x, o.y); c.scale(e.dir, 1); c.rotate(ang); c.globalAlpha = f;
        ribbon(c, P, w * 2.1, rgba(p.c, 0.35)); ribbon(c, P, w * 1.25, p.c2); ribbon(c, P, w, p.c); ribbon(c, P, w * 0.5, '#ffffff');
        c.restore(); c.globalAlpha = 1;
        const h = P[P.length - 1]; if (u < 1) { const q = cos(ang), r = sin(ang); glow(c, o.x + (h[0] * q - h[1] * r) * e.dir, o.y + h[0] * r + h[1] * q, 34, p.c3, 0.9); }
        sparks(c, o.x, o.y, tt - 0.08, 0.3, 9, L * 0.95, p, i + 2);
      }
    },
    // two toothed jaws snap shut on the target
    bite(c, t, d, e, p) {
      const o = at(e, p), sn = p.snap || 0.15, k = ei(seg(t, 0, sn)), re = eo(seg(t, sn + 0.16, sn + 0.4)), R = (p.r || 62) * e.S, f = min(seg(t, 0, 0.06), 1 - re);
      const gap = mix(R * 1.05, 0, k) + re * R * 0.35;
      c.save(); c.translate(o.x, o.y); c.globalAlpha = f;
      glow(c, 0, 0, R * 1.7, p.c, 0.5 * k);
      for (const s of [-1, 1]) {
        c.save(); c.translate(0, s * gap); c.scale(e.dir, s); // drawn as the lower jaw; teeth point up
        const n = p.n || 6, top = (x) => R * 0.62 * (1 - (x / R) * (x / R));
        c.beginPath(); c.moveTo(-R, -4); c.quadraticCurveTo(0, R * 1.32, R, -4); c.quadraticCurveTo(0, R * 0.86, -R, -4); c.closePath(); c.fillStyle = p.c2; c.fill(); c.strokeStyle = p.c; c.lineWidth = 3; c.stroke();
        for (let i = 0; i < n; i++) {
          const x = mix(-R * 0.8, R * 0.8, (i + (s > 0 ? 0.5 : 0)) / (n - (s > 0 ? 0 : 1))), big = i === 1 || i === n - 2 ? 1.35 : 0.9, y = top(x) * 0.82 + 4, hh = (y + R * 0.1) * 0.62 * big + R * 0.14, ww = R * 0.15;
          if (abs(x) > R * 0.95) continue; poly(c, [[x - ww, y], [x + ww * 0.2, y - hh], [x + ww, y]], p.c3, p.c, 2);
        }
        c.restore();
      }
      c.restore(); c.globalAlpha = 1;
      const q = t - sn; if (q > 0 && q < 0.2) { spiky(c, o.x, o.y, 9, R * 0.25, R * (0.6 + q * 5), 0.3, rgba('#ffffff', 0.9 - q * 4.5), rgba(p.c, 0.9 - q * 4), 3); }
      sparks(c, o.x, o.y, q, 0.42, 14, R * 1.7, p, 4);
      if (p.zap && q > 0 && q < 0.35) for (let i = 0; i < 4; i++) { const a = i * 1.6 + Math.floor(t * 18), r = R * 1.35; arcLine(c, zigzag(o.x, o.y, o.x + cos(a) * r, o.y + sin(a) * r, 12, Math.floor(t * 20) + i, 5), 2.4, p, 1 - q / 0.35); }
    },
    // a flexible lash curls out from the user and cracks on the target
    whip(c, t, d, e, p) {
      const n = p.n || 1;
      for (let i = 0; i < n; i++) {
        const tt = t - i * 0.17; if (tt <= 0) continue;
        const ext = eo(seg(tt, 0, 0.17)) * (1 - ei(seg(tt, 0.3, 0.52))); if (ext <= 0.02) continue;
        const sg = i % 2 ? -1 : 1, x1 = e.B.x + 18 * e.dir, y1 = e.B.y + sg * 14, P = [], N = 36;
        for (let j = 0; j <= N; j++) { const s = j / N * ext, o = sin(s * PI * 2.2 - tt * 9 * sg) * 46 * (1 - ext * 0.55) * s + sg * -70 * sin(PI * s) * (1.2 - ext * 0.6); P.push([mix(e.M.x, x1, s), mix(e.M.y, y1, s) + o]); }
        const w = (p.w || 9) * e.S, pr = (s) => min(1, 0.1 + s * 16) * (1 - s * 0.72);
        ribbon(c, P, w + 3, p.c2, pr); ribbon(c, P, w, p.c, pr); ribbon(c, P.map((q) => [q[0], q[1] - w * 0.3]), w * 0.3, p.c3, pr);
        for (let j = 5; j < N; j += 5) { const a = P[j], b = P[j + 1], r = Math.atan2(b[1] - a[1], b[0] - a[0]); prop(c, p.leaf || 'leaf', a[0], a[1], 10 * e.S, r + (j % 2 ? 1 : -1), p); }
        const q = tt - 0.15; if (q > 0 && q < 0.22) spiky(c, x1, y1, 8, 12 + q * 60, 34 + q * 220, i, rgba('#ffffff', 1 - q * 4.5), rgba(p.c, 1 - q * 4.5), 4);
        sparks(c, x1, y1, q, 0.35, 10, 80, p, i);
      }
    },
    // sustained ray; style: ray | helix | prism | pulse
    beam(c, t, d, e, p) {
      const ch = p.charge == null ? 0.12 : p.charge, u = eo(seg(t, ch, ch + 0.12)), v = seg(t, d - 0.22, d), W = (p.w || 15) * e.S * (1 - v) * (1 + 0.12 * sin(t * 70)), M = e.M, B = e.B;
      if (t < ch + 0.1) { const k = t / (ch + 0.1); glow(c, M.x, M.y, 60 * k + 10, p.c, 0.9); for (let i = 0; i < 10; i++) { const a = i * 0.63 + t * 5, r = (1 - ((k * 1.6 + H(i, 1)) % 1)) * 58; c.fillStyle = p.c3; c.beginPath(); c.arc(M.x + cos(a) * r, M.y + sin(a) * r, 2.6, 0, TAU); c.fill(); } }
      if (u <= 0 || W < 0.5) return;
      const x1 = mix(M.x, B.x, u), y1 = mix(M.y, B.y, u), ang = Math.atan2(y1 - M.y, x1 - M.x), L = Math.hypot(x1 - M.x, y1 - M.y);
      const line = (o0, o1, w, col, a) => { c.strokeStyle = rgba(col, a); c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, o0); c.lineTo(L, o1); c.stroke(); };
      c.save(); c.translate(M.x, M.y); c.rotate(ang);
      if (p.style === 'prism') {
        const cols = ['#ff7d8e', '#ffc15e', '#fff58a', '#7be8a4', '#74b9ff', '#c69bff'];
        cols.forEach((q, i) => { const o = (i - 2.5) * W * 0.62; line(o * 0.15, o, W * 0.72, q, 0.85); }); line(0, 0, W * 0.8, '#ffffff', 0.9);
      } else {
        line(0, 0, W * 3, p.c, 0.22); line(0, 0, W * 1.9, p.c2, 0.75); line(0, 0, W * 1.45, p.c, 1); line(0, 0, W * 0.6, '#ffffff', 1);
        if (p.style === 'helix') for (const s of [0, PI]) { c.strokeStyle = s ? p.c3 : p.c4 || p.c3; c.lineWidth = 3.5; c.beginPath(); for (let x = 0; x <= L; x += 7) { const y = sin(x * 0.045 - t * 30 + s) * W * 1.7; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
        if (p.style === 'pulse') for (let i = 0; i < 6; i++) { const x = ((i / 6 + t * 2.2) % 1) * L; c.strokeStyle = p.c3; c.lineWidth = 4; ell(c, x, 0, W * 0.6, W * 2); c.stroke(); }
      }
      c.restore();
      glow(c, M.x, M.y, W * 3.4, p.c3, 0.9);
      if (u >= 1) { glow(c, B.x, B.y, W * 5.5, p.c, 0.9); spiky(c, B.x, B.y, 8, W * 0.9, W * 2.6 * (1 + 0.2 * sin(t * 60)), t * 7, rgba('#ffffff', 0.85), p.c, 3); for (let i = 0; i < 12; i++) { const q = (t * 3 + H(i, 2)) % 1, a = H(i, 7) * TAU; prop(c, p.spark || 'dot', B.x + cos(a) * q * 90 * e.S, B.y + sin(a) * q * 90 * e.S, 6, a, p, 1 - q); } }
    },
    // several small shots, one after the other
    volley(c, t, d, e, p) {
      const n = p.n || 5, gap = p.gap || 0.05, fly = p.fly || 0.24, r = (p.r || 13) * (0.85 + e.S * 0.2), sp = p.spread == null ? 30 : p.spread, arc = p.arc == null ? 26 : p.arc;
      for (let i = 0; i < n; i++) {
        const tt = t - i * gap, o = (H(i, 5) - 0.5) * 2, k = tt / fly, x1 = e.B.x + o * sp * 0.7, y1 = e.B.y + (H(i, 9) - 0.5) * 2 * sp; if (tt < 0) continue;
        const pos = (s) => [mix(e.M.x, x1, s), mix(e.M.y, y1, s) - sin(PI * s) * (arc + o * sp * 1.4)];
        if (k < 1) {
          const [x, y] = pos(k), [xb, yb] = pos(max(0, k - 0.05)), P = []; for (let j = 0; j <= 8; j++) P.push(pos(max(0, k - 0.24 * (1 - j / 8))));
          if (p.trail !== 0) { ribbon(c, P, r * 0.8, rgba(p.tc || p.c, 0.45), (s) => s); ribbon(c, P, r * 0.3, rgba(p.c3, 0.7), (s) => s); }
          prop(c, p.shape, x, y, r, p.spin ? t * p.spin + i : Math.atan2(y - yb, x - xb), p);
        } else {
          const q = tt - fly; if (q < 0.18) { c.strokeStyle = rgba(p.c3, 1 - q / 0.18); c.lineWidth = 3; c.beginPath(); c.arc(x1, y1, 6 + q * 160, 0, TAU); c.stroke(); glow(c, x1, y1, 34, p.c, 1 - q / 0.18); }
          sparks(c, x1, y1, q, 0.32, 6, 46, p, i);
        }
      }
    },
    // things drop from above onto the target
    fall(c, t, d, e, p) {
      const n = p.n || 5, gap = p.gap || 0.07, fly = p.fly || 0.24, sp = p.spread == null ? 70 : p.spread, o = at(e, p);
      for (let i = 0; i < n; i++) {
        const tt = t - i * gap; if (tt < 0) continue;
        const r = (p.r || 20) * e.S * (0.7 + 0.6 * H(i, 3)), x1 = o.x + (n > 1 ? (((i * 0.618) % 1) - 0.5) * 2 * sp : 0), y1 = o.g - r * 0.5 + (H(i, 6) - 0.5) * 18, k = tt / fly;
        if (k < 1) { const y = mix(-60, y1, k * k * 0.6 + k * 0.4), x = x1 - (1 - k) * 90 * e.dir * (p.slant == null ? 0.4 : p.slant); ribbon(c, [[x - 50 * e.dir * (p.slant == null ? 0.4 : p.slant), y - 110], [x, y]], r * 0.8, rgba(p.c3, 0.35), (s) => s); prop(c, p.shape || 'rock', x, y, r, (p.spin == null ? 9 : p.spin) * t + i + (p.rot || 0), p); }
        else { const q = tt - fly, f = 1 - seg(q, 0.12, 0.34); if (f > 0) { const hop = sin(min(1, q / 0.2) * PI) * 16; prop(c, p.shape || 'rock', x1 + (i % 2 ? 1 : -1) * q * 90, y1 - hop, r * (0.7 + f * 0.3), i + q * 8 + (p.rot || 0), p, f); } for (let j = 0; j < 3; j++) puff(c, x1 + (j - 1) * (14 + q * 130), y1 + r * 0.4 - q * 30, 12 + q * 60, p.dust || p.c3, 0.55 * (1 - seg(q, 0, 0.32))); }
      }
    },
    // eruptions out of the ground: lava or water geysers
    pillar(c, t, d, e, p) {
      const n = p.n || 1, gap = p.gap || 0.1, o = at(e, p);
      for (let i = 0; i < n; i++) {
        const tt = t - i * gap, dd = d - (n - 1) * gap; if (tt <= 0 || tt >= dd) continue;
        const u = eo(seg(tt, 0.04, 0.22)), v = ei(seg(tt, dd - 0.22, dd)), h = (p.h || 200) * e.S * u * (1 - v * 0.6), W = (p.w || 40) * e.S * (1 - v), x = o.x + (n > 1 ? (i - (n - 1) / 2) * (p.off || 62) * (i % 2 ? 1 : 1) : 0), y = o.g + 6;
        c.save(); c.globalAlpha = 1 - v; c.fillStyle = p.c2; ell(c, x, y, W * 1.7, W * 0.42); c.fill(); c.fillStyle = p.c; ell(c, x, y, W * 1.35, W * 0.3); c.fill();
        const col = (w, cc) => { const L = [], R = []; for (let j = 0; j <= 14; j++) { const s = j / 14, ww = w * (1.15 - 0.55 * s + 0.35 * s * s * s) + sin(s * 9 - t * 26 + i) * w * 0.13; L.push([x - ww, y - h * s]); R.push([x + ww, y - h * s]); } c.beginPath(); L.forEach((q, j) => (j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); for (let j = 0; j < 7; j++) { const x0 = mix(L[14][0], R[14][0], j / 7), x1 = mix(L[14][0], R[14][0], (j + 1) / 7), xm = (x0 + x1) / 2 + ((j - 3) / 3) * w * 0.55, pk = w * (0.55 + 0.75 * abs(sin(t * 17 + j * 2.1 + i))) * (1.15 - abs(j - 3) * 0.16); c.quadraticCurveTo(x0, y - h - pk * 0.5, xm, y - h - pk); c.quadraticCurveTo(x1, y - h - pk * 0.4, x1, y - h); } for (let j = 13; j >= 0; j--) c.lineTo(R[j][0], R[j][1]); c.closePath(); c.fillStyle = cc; c.fill(); };
        col(W * 1.12, p.c2); col(W * 0.92, p.c); col(W * 0.5, p.c3); col(W * 0.18, '#ffffff');
        for (let j = 0; j < 24; j++) { const q = (tt * 1.9 + H(j, i)) % 1, a = (H(j, 4) - 0.5) * 2, px = x + a * W * (1 + 2.6 * q), py = y - h * (0.95 + 0.4 * sin(PI * q)) + q * q * h * 0.95; c.fillStyle = j % 3 ? p.c : p.c3; c.beginPath(); c.arc(px, py, (3 + 5 * H(j, 8)) * (1 - q * 0.5) * e.S, 0, TAU); c.fill(); }
        c.restore(); glow(c, x, y - h * 0.4, W * 3, p.c, 0.4 * (1 - v));
      }
    },
    // lightning; from: sky | user, with forks
    bolt(c, t, d, e, p) {
      const n = p.n || 1, gap = p.gap || 0.09, life = p.life || 0.3, w = (p.w || 5) * e.S;
      for (let i = 0; i < n; i++) {
        const tt = t - i * gap; if (tt <= 0 || tt >= life) continue;
        const a = 1 - ei(tt / life), sd = Math.floor(tt / 0.055) + i * 13, o = n > 1 ? (((i * 0.618 + 0.3) % 1) - 0.5) * 2 * (p.spread || 30) : 0;
        const S = p.from === 'user' ? [e.M.x, e.M.y] : [e.B.x + o * 1.4 - 40 * e.dir, -12], T = p.from === 'user' ? [e.B.x + o * 0.4, e.B.y + o] : [e.B.x + o, e.gB - 14];
        const u = seg(tt, 0, 0.05), P = zigzag(S[0], S[1], mix(S[0], T[0], u), mix(S[1], T[1], u), p.amp || 26, sd);
        for (let j = 0; j < (p.forks == null ? 3 : p.forks); j++) { const q = P[min(P.length - 2, 1 + Math.floor(H(j, sd) * (P.length - 2)))], an = Math.atan2(T[1] - S[1], T[0] - S[0]) + (j % 2 ? 0.8 : -0.8), r = 50 + 70 * H(j, sd + 1); arcLine(c, zigzag(q[0], q[1], q[0] + cos(an) * r, q[1] + sin(an) * r, 13, sd + j, 4), w * 0.45, p, a * 0.9); }
        arcLine(c, P, w, p, a); glow(c, T[0], T[1], 80 * e.S, p.c, 0.9 * a); spiky(c, T[0], T[1], 7, 10 * e.S, 34 * e.S * (0.6 + tt * 3), sd, rgba('#ffffff', a), rgba(p.c, a), 3);
        if (p.flash && tt < 0.12) { c.fillStyle = rgba(p.c3, p.flash * (1 - tt / 0.12)); c.fillRect(-20, -20, G.W + 40, G.H + 40); }
        sparks(c, T[0], T[1], tt, 0.4, 10, 90, p, i);
      }
    },
    // spinning funnel that travels to the target
    tornado(c, t, d, e, p) {
      const n = p.n || 1, f = bell(t / d, 0.12, 0.22), mv = es(seg(t, 0, p.move || 0.3));
      for (let m = 0; m < n; m++) {
        const off = (m - (n - 1) / 2) * 95, x0 = mix(mix(e.A.x, e.B.x, 0.12), e.B.x + off, mv), y0 = mix(e.gA, e.gB + 8, mv), h = (p.h || 170) * e.S, W = (p.w || 62) * e.S, N = 19;
        c.save(); c.globalAlpha = f; c.lineCap = 'round';
        const X = (s) => x0 + sin(s * 3.2 - t * 9 + m) * 14 * s * e.S, Y = (s) => y0 - s * h, R = (s) => W * (0.16 + 0.84 * Math.pow(s, 1.25));
        const Lp = [], Rp = []; for (let j = 0; j <= N; j++) { const s = j / N; Lp.push([X(s) - R(s), Y(s)]); Rp.unshift([X(s) + R(s), Y(s)]); }
        const g = c.createLinearGradient(0, y0 - h, 0, y0); g.addColorStop(0, rgba(p.c, 0.72)); g.addColorStop(1, rgba(p.c2, 0.85)); poly(c, Lp.concat(Rp), g); c.fillStyle = p.c2; ell(c, X(1), Y(1), R(1), R(1) * 0.27); c.fill();
        for (let j = 0; j <= N; j++) { const s = j / N, r = R(s), a = t * (20 - s * 7) + j * 1.9; c.lineWidth = (3 + 5 * s) * (0.7 + e.S * 0.3); c.strokeStyle = j % 3 === 0 ? p.c3 : j % 3 === 1 ? p.c : p.c2; ell(c, X(s), Y(s), r, r * 0.27, 0, a, a + 2.6); c.stroke(); c.lineWidth *= 0.5; c.strokeStyle = rgba('#ffffff', 0.8); ell(c, X(s), Y(s), r * 0.86, r * 0.22, 0, a + 3.3, a + 4.6); c.stroke(); }
        for (let j = 0; j < (p.nd || 9); j++) { const s = (H(j, 3) + t * 0.8) % 1, a = t * 13 + j * 2.1; prop(c, p.debris || 'dot', X(s) + cos(a) * R(s) * 1.35, Y(s) + sin(a) * R(s) * 0.34, (p.dr || 7) * (0.7 + 0.6 * H(j, 1)), a, p); }
        for (let j = 0; j < 5; j++) puff(c, x0 + (j - 2) * 20 + sin(t * 20 + j) * 8, y0, 20 * e.S, p.dust || p.c3, 0.4);
        c.restore();
      }
    },
    // drifting spores, dust, mist; mode: to | self | over
    cloud(c, t, d, e, p) {
      const n = p.n || 16, k = t / d, md = p.mode || 'to', R = (p.r || 34), cov = p.a || 0.6;
      const o = md === 'self' ? { x: e.A.x, y: e.A.y, g: e.gA, s: e.sA } : { x: e.B.x, y: e.B.y, g: e.gB, s: e.sB };
      for (let i = 0; i < n; i++) {
        const q = i / n; let x, y, r, a;
        if (md === 'to') { const lt = seg(t, q * 0.22, q * 0.22 + 0.42 + 0.1 * H(i, 2)), s = es(lt); x = mix(e.M.x, o.x + (H(i, 4) - 0.5) * 2 * o.s * 0.62, s); y = mix(e.M.y, o.y + (H(i, 6) - 0.5) * o.s * 0.9, s) - sin(PI * s) * 34 * (H(i, 8) + 0.3) + sin(t * 5 + i) * 5; r = R * (0.45 + 0.65 * s) * (0.7 + 0.5 * H(i, 5)); a = (lt > 0 ? 1 : 0) * min(1, lt * 5); }
        else if (md === 'over') { const s = eo(seg(t, 0, 0.2)); x = o.x + (q - 0.5) * 2 * 105 * s * e.S; y = 74 + sin(i * 2.4) * 15 + sin(t * 4 + i) * 3; r = R * (0.9 + 0.5 * H(i, 5)) * s; a = 1; }
        else { const an = q * TAU + t * 2.4, s = eo(seg(t, 0, 0.3)); x = o.x + cos(an) * o.s * (0.95 - 0.35 * s); y = o.y + 18 + sin(an) * o.s * 0.42 * (0.6 + 0.4 * H(i, 1)); r = R * s * (0.8 + 0.4 * H(i, 5)); a = 1; }
        a *= cov * min(1, (1 - k) / 0.3); puff(c, x, y, r, i % 3 === 0 ? p.c2 : i % 3 === 1 ? p.c : p.c3, a);
      }
      const ns = p.ns == null ? 16 : p.ns;
      for (let i = 0; i < ns; i++) { const lt = seg(t, i / ns * 0.25, i / ns * 0.25 + 0.4), a = min(1, (1 - k) / 0.25) * (lt > 0 ? 1 : 0); let x, y; if (md === 'to') { x = mix(e.M.x, o.x + (H(i, 14) - 0.5) * 2 * o.s * 0.7, es(lt)); y = mix(e.M.y, o.y + (H(i, 16) - 0.5) * o.s, es(lt)) - sin(PI * lt) * 60 * H(i, 18) + sin(t * 6 + i * 2) * 7; } else if (md === 'self') { const an = i / ns * TAU - t * 3; x = o.x + cos(an) * o.s * 0.72; y = o.y + 10 + sin(an) * o.s * 0.4; } else continue; prop(c, p.speck || 'dot', x, y, (p.sr || 6) * (0.7 + 0.6 * H(i, 11)), p.speck === 'moon' || p.speck === 'note' ? sin(t * 4 + i) * 0.3 : t * 3 + i, p, a); }
    },
    // expanding shock rings; mode: round | flat | travel (sound arcs moving to the target)
    ring(c, t, d, e, p) {
      const n = p.n || 3, gap = p.gap || 0.1, life = p.life || 0.4, o = at(e, p), R = (p.r || 100) * e.S;
      for (let i = 0; i < n; i++) {
        const tt = t - i * gap; if (tt <= 0 || tt >= life) continue; const k = tt / life, a = 1 - ei(k), lw = (p.w || 8) * (1 - k * 0.6) * e.S;
        const st = (f) => { c.lineCap = 'round'; for (const [w, col] of [[lw * 1.9, rgba(p.c2, 0.6 * a)], [lw, rgba(p.c, a)], [lw * 0.35, rgba('#ffffff', a)]]) { c.lineWidth = w; c.strokeStyle = col; f(); c.stroke(); } };
        if (p.mode === 'travel') { const s = k, x = mix(e.M.x, e.B.x, s), y = mix(e.M.y, e.B.y, s), an = Math.atan2(e.B.y - e.M.y, e.B.x - e.M.x), r = R * (0.25 + 0.5 * s); st(() => { ell(c, x - cos(an) * r * 0.5, y - sin(an) * r * 0.5, r, r, 0, an - 0.85, an + 0.85); }); }
        else if (p.mode === 'zig') { const P = []; for (let j = 0; j <= 30; j++) { const q = j / 30 * TAU, r = R * eo(k) * (1 + (j % 2 ? 0.1 : -0.1) + 0.08 * H(j % 30, i + Math.floor(t * 18))); P.push([o.x + cos(q) * r, o.y + sin(q) * r * (p.sq || 0.8)]); } arcLine(c, P, lw * 0.5, p, a); }
        else st(() => { const r = R * eo(k); ell(c, o.x, p.mode === 'flat' ? o.g : o.y, r, p.mode === 'flat' ? r * 0.3 : r); });
      }
    },
    // one heavy body falls in at a slant, trailing fire, and explodes
    meteor(c, t, d, e, p) {
      const fly = p.fly || 0.3, r = (p.r || 30) * e.S, x1 = e.B.x, y1 = e.B.y + 14, x0 = x1 - 360 * e.dir, y0 = y1 - 420, k = seg(t, 0, fly), s = k * (0.55 + 0.45 * k);
      if (k < 1) { const x = mix(x0, x1, s), y = mix(y0, y1, s), P = []; for (let j = 0; j <= 12; j++) { const q = (1 - j / 12) * 0.62; P.push([x - 360 * e.dir * q + sin(t * 40 + j) * 5 * (1 - j / 12), y - 420 * q]); } ribbon(c, P, r * 1.5, rgba(p.c2, 0.6), (v) => v); ribbon(c, P, r * 1.05, rgba(p.c, 0.85), (v) => v * v); ribbon(c, P, r * 0.55, p.c3, (v) => v * v * v); glow(c, x, y, r * 3, p.c, 0.9); prop(c, p.shape || 'rock', x, y, r, t * 12, p); }
      else ARCH.burst(c, t - fly, d - fly, e, Object.assign({}, p, { r: (p.br || 95), style: p.style || 'fire' }));
    },
    // wobbling bubbles that float over and pop
    bubbles(c, t, d, e, p) {
      const n = p.n || 12, gap = p.gap || 0.03, fly = p.fly || 0.42;
      for (let i = 0; i < n; i++) {
        const tt = t - i * gap; if (tt < 0) continue; const k = tt / fly, r = (p.r || 17) * (0.55 + 0.8 * H(i, 2)) * e.S, x1 = e.B.x + (H(i, 4) - 0.5) * 110, y1 = e.B.y + (H(i, 6) - 0.5) * 100;
        if (k < 1) { const s = eo(k); prop(c, 'bubble', mix(e.M.x, x1, s) + sin(tt * 14 + i) * 8, mix(e.M.y, y1, s) - sin(PI * s) * (20 + 60 * H(i, 7)) + cos(tt * 11 + i * 2) * 9, r * min(1, 0.4 + k * 2), 0, p); }
        else { const q = (tt - fly) / 0.2; if (q < 1) { c.strokeStyle = rgba(p.c3, 1 - q); c.lineWidth = 2.5; for (let j = 0; j < 7; j++) { const a = j * TAU / 7; c.beginPath(); c.moveTo(x1 + cos(a) * r * (0.8 + q * 0.5), y1 + sin(a) * r * (0.8 + q * 0.5)); c.lineTo(x1 + cos(a) * r * (1.1 + q), y1 + sin(a) * r * (1.1 + q)); c.stroke(); } } }
      }
    },
    // widening cone of fire, gas or cold air
    breath(c, t, d, e, p) {
      const n = p.n || 46, em = d * 0.55, L = p.life || 0.34, B = e.B, M = e.M, an = Math.atan2(B.y - M.y, B.x - M.x), D = Math.hypot(B.x - M.x, B.y - M.y) * 1.08;
      glow(c, M.x, M.y, 46 * e.S, p.c3, 0.8 * (1 - seg(t, em, em + 0.1)));
      for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
        const k = (t - i / n * em) / L; if (k <= 0 || k >= 1) continue; const s = eo(k), o = (H(i, 3) - 0.5) * 2 * (p.cone || 0.26), r = (7 + 34 * s) * e.S * (0.7 + 0.5 * H(i, 5));
        const x = M.x + cos(an + o * s) * D * s, y = M.y + sin(an + o * s) * D * s - s * s * (p.lift || 14);
        if (!pass) puff(c, x, y, r * 1.35, p.c2, 0.55 * (1 - k)); else { puff(c, x, y, r, k < 0.45 ? p.c : p.c4 || p.c, 0.85 * (1 - k * k)); if (k < 0.6) puff(c, x, y, r * 0.55, p.c3, 0.95 * (1 - k)); }
      }
      if (p.speck) for (let i = 0; i < 18; i++) { const k = (t - i / 18 * em) / (L * 1.15); if (k <= 0 || k >= 1) continue; const o = (H(i, 23) - 0.5) * 0.7; prop(c, p.speck, M.x + cos(an + o * k) * D * k, M.y + sin(an + o * k) * D * k, 9, t * 6 + i, p, 1.3 - k); }
      if (t > 0.2) glow(c, B.x, B.y, 90 * e.S, p.c, 0.55 * (1 - seg(t, d * 0.7, d)));
    },
    // restoring double spiral round the user
    heal(c, t, d, e, p) {
      const o = { x: e.A.x, y: e.A.y, g: e.gA, s: e.sA }, k = t / d, f = bell(k, 0.15, 0.25), h = o.s * 1.15, W = o.s * 0.52;
      const g = c.createLinearGradient(0, o.g - h, 0, o.g); g.addColorStop(0, rgba(p.c, 0)); g.addColorStop(1, rgba(p.c, 0.45 * f)); c.fillStyle = g; c.beginPath(); c.moveTo(o.x - W, o.g); c.lineTo(o.x - W * 0.8, o.g - h); c.lineTo(o.x + W * 0.8, o.g - h); c.lineTo(o.x + W, o.g); c.fill();
      c.strokeStyle = rgba(p.c3, f); c.lineWidth = 3; ell(c, o.x, o.g, W * (0.7 + 0.5 * k), W * 0.24 * (0.7 + 0.5 * k)); c.stroke();
      for (const ph of [0, PI]) { const P = []; for (let j = 0; j <= 26; j++) { const s = k * 1.55 - (1 - j / 26) * 0.55; if (s < 0 || s > 1) continue; P.push([o.x + cos(s * 9 + ph) * W * (1 - s * 0.35), o.g - s * h + sin(s * 9 + ph) * W * 0.24]); } if (P.length > 2) { ribbon(c, P, 8, rgba(p.c, 0.8 * f), (s) => s); ribbon(c, P, 3.5, rgba('#ffffff', f), (s) => s); const q = P[P.length - 1]; if (k < 0.64) glow(c, q[0], q[1], 26, p.c3, f); } }
      for (let i = 0; i < 12; i++) { const s = (H(i, 2) + t * 1.1) % 1; prop(c, p.shape || 'plus', o.x + (H(i, 4) - 0.5) * 2 * W * 1.15 + sin(t * 4 + i) * 6, o.g - s * h, (p.r || 9) * (0.7 + 0.5 * H(i, 5)), p.shape && p.shape !== 'plus' ? sin(t * 3 + i) - 1 : 0, p, f * min(1, (1 - s) * 3)); }
    },
    // power gathering upwards round the user; style: chevron | flame | volt | wind | grow
    aura(c, t, d, e, p) {
      const o = p.on === 'B' ? at(e, p) : { x: e.A.x, y: e.A.y, g: e.gA, s: e.sA }, k = t / d, f = bell(k, 0.12, 0.28), W = o.s * 0.62, st = p.style || 'chevron', ns = p.stems || 7, lf = p.leaf || 13;
      glow(c, o.x, o.y + 10, o.s * 0.95, p.c, 0.4 * f); c.strokeStyle = rgba(p.c, 0.9 * f); c.lineWidth = 4; ell(c, o.x, o.g, W * (1.35 - 0.35 * eo(k)), W * 0.28); c.stroke();
      if (st === 'flame') for (let i = 0; i < 11; i++) { const a = i / 10 - 0.5, x = o.x + a * 2 * W * 1.05, h = o.s * (0.55 + 0.5 * cos(a * 2.6)) * eo(seg(t, 0, 0.2)) * (0.8 + 0.25 * sin(t * 22 + i * 2)), y = o.g + 4 - abs(a) * 10; for (const [m, q, z] of [[1, p.c2, 0.5], [0.72, p.c, 0.65], [0.4, p.c3, 0.75]]) { c.fillStyle = rgba(q, z * f); c.beginPath(); c.moveTo(x - 15 * m, y); c.quadraticCurveTo(x - 18 * m, y - h * 0.5 * m, x + sin(t * 14 + i) * 9, y - h * m); c.quadraticCurveTo(x + 18 * m, y - h * 0.45 * m, x + 15 * m, y); c.fill(); } }
      if (st === 'volt') { for (let i = 0; i < 6; i++) { const sd = Math.floor(t * 16) + i * 7, a = H(i, sd) * TAU, b = a + 1.1; arcLine(c, zigzag(o.x + cos(a) * W, o.y + sin(a) * W, o.x + cos(b) * W, o.y + sin(b) * W, 13, sd, 6), 2.8, p, f); } for (let i = 0; i < 12; i++) { const s = 1 - ((t * 2 + H(i, 3)) % 1), a = i * 0.52; prop(c, 'zap', o.x + cos(a) * W * (0.4 + s), o.y + sin(a) * W * (0.4 + s), 8, a, p, f * (1 - s * 0.5)); } }
      if (st === 'wind') for (let i = 0; i < 7; i++) { const s = i / 6, a = t * 15 + i * 1.7, r = W * (0.7 + 0.45 * s); c.lineCap = 'round'; c.strokeStyle = rgba(i % 2 ? p.c3 : p.c, f); c.lineWidth = 7 - i * 0.5; ell(c, o.x, o.g - s * o.s, r, r * 0.26, 0, a, a + 2.7); c.stroke(); }
      if (st === 'grow') for (let i = 0; i < ns; i++) { const a = ns > 1 ? (i / (ns - 1) - 0.5) * 2 : 0, h = o.s * (1.05 - 0.45 * abs(a)) * eo(seg(t, i * 0.025, 0.3 + i * 0.025)), x = o.x + a * W * 1.1, P = []; for (let j = 0; j <= 12; j++) { const s = j / 12; P.push([x + sin(s * 5 + i + t * 3) * 9 * s + a * 22 * s, o.g + 4 - h * s]); } ribbon(c, P, 7, rgba(p.c2, f), (s) => 1 - s * 0.7); ribbon(c, P, 4.5, rgba(p.c, f), (s) => 1 - s * 0.7); const q = P[12]; if (ns < 7) { prop(c, 'leaf', q[0] + lf * 0.8, q[1] - 4, lf, -0.45, p, f); prop(c, 'leaf', q[0] - lf * 0.8, q[1] - 4, lf, -2.7, p, f); } else prop(c, 'leaf', q[0], q[1], lf, -1.2 + a, p, f); prop(c, 'leaf', P[7][0], P[7][1], lf * 0.7, i % 2 ? -0.3 : -2.8, p, f); }
      const nc = p.nc == null ? 9 : p.nc;
      for (let i = 0; i < nc; i++) { const s = (t * 1.5 + H(i, 2)) % 1, x = o.x + (i / (nc - 1) - 0.5) * 2 * W * 1.15, y = o.g - s * o.s * 1.15, r = 11 * (p.big || 1); c.globalAlpha = f * min(1, (1 - s) * 2.5); if (p.shape) prop(c, p.shape, x, y, r * 0.8, t * 2 + i, p); else { c.lineCap = c.lineJoin = 'round'; for (const [w, q] of [[8, p.c2], [4, p.c3]]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.moveTo(x - r, y + r * 0.6); c.lineTo(x, y - r * 0.4); c.lineTo(x + r, y + r * 0.6); c.stroke(); } } c.globalAlpha = 1; }
    },
    // weakening the target; style: droop | chain | crack | magnet
    hex(c, t, d, e, p) {
      const o = at(e, p), k = t / d, f = bell(k, 0.12, 0.25), W = o.s * 0.62, st = p.style || 'droop';
      if (st === 'droop') { for (let i = 0; i < 9; i++) { const s = (t * 1.35 + H(i, 2)) % 1, x = o.x + (i / 8 - 0.5) * 2 * W, y = o.y - o.s * 0.6 + s * o.s * 1.1, r = 11; c.globalAlpha = f * bell(s, 0.15, 0.3); c.lineCap = c.lineJoin = 'round'; for (const [w, q] of [[8, p.c2], [4, p.c3]]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.moveTo(x - r, y - r * 0.6); c.lineTo(x, y + r * 0.4); c.lineTo(x + r, y - r * 0.6); c.stroke(); } } c.globalAlpha = 1; }
      if (st === 'chain') for (let b = 0; b < 3; b++) { const q = eo(seg(t, b * 0.06, 0.24 + b * 0.06)), y = o.y + (b - 1) * 34, r = W * (1.9 - 0.85 * q); for (let i = 0; i < 15; i++) { const a = PI * i / 14, x = o.x + cos(a) * r, yy = y + sin(a) * r * 0.3; c.save(); c.translate(x, yy); c.rotate(i % 2 ? 0 : 0.6); c.globalAlpha = f; for (const [w, cc] of [[7, p.c2], [3.4, p.c]]) { c.strokeStyle = cc; c.lineWidth = w; ell(c, 0, 0, 9, i % 2 ? 6 : 3); c.stroke(); } c.restore(); } }
      if (st === 'crack') {
        const q = eo(seg(t, 0, 0.18)), br = seg(t, 0.3, d), r = W * mix(1.7, 0.85, q); c.globalAlpha = 1 - br; c.lineWidth = 4;
        // Two halves share a jagged seam, then peel apart along it.
        for (const side of [-1, 1]) {
          c.save(); c.translate(o.x + side * br * 90, o.y + br * br * 58);
          c.rotate(side * br * 0.75); c.scale(side * r, r);
          const edge = side === 1 ? 1 : -1;
          const half = [[0, -0.95], [0.73, -0.65], [0.68, 0.35], [0, 1],
            [-0.13 * edge, 0.3], [0.12 * edge, -0.08], [-0.09 * edge, -0.31]];
          poly(c, half, rgba(p.c, 0.26), p.c2, 0.105);
          poly(c, half, null, p.c3, 0.045); c.restore();
        }
        for (let i = 0; i < 4; i++) { c.strokeStyle = p.c2; c.lineWidth = 9; ell(c, o.x, o.y, r, r, 0, i * PI / 2 + 0.25 + t * 2, i * PI / 2 + 1.3 + t * 2); c.stroke(); c.strokeStyle = p.c3; c.lineWidth = 4.5; c.stroke(); }
        c.globalAlpha = 1; if (t > 0.24) for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + 0.2, v = 14 + br * 100; prop(c, 'shard', o.x + cos(a) * v, o.y + sin(a) * v + br * br * 40, 15, a + br * 3, p, 1 - br); }
        if (t > 0.18 && t < 0.5) for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.4, P = zigzag(o.x, o.y, o.x + cos(a) * W, o.y + sin(a) * W, 10, i, 5); c.lineWidth = 6; c.strokeStyle = rgba(p.c2, 1 - seg(t, 0.35, 0.5)); c.beginPath(); P.forEach((z, j) => (j ? c.lineTo(z[0], z[1]) : c.moveTo(z[0], z[1]))); c.stroke(); c.lineWidth = 2.6; c.strokeStyle = rgba('#ffffff', 1 - seg(t, 0.35, 0.5)); c.stroke(); }
      }
      if (st === 'magnet') { for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const r = W * (0.35 + i * 0.24) * (1 + 0.06 * sin(t * 30 + i)); c.strokeStyle = rgba(s > 0 ? p.c : '#7fb4ff', f * (1 - i * 0.12)); c.lineWidth = 6; c.setLineDash([18, 9]); c.lineDashOffset = -t * 160 * s; ell(c, o.x + s * r * 0.75, o.y, r * 0.75, r * 1.05); const cs = c.strokeStyle; c.strokeStyle = rgba('#1b2440', f * 0.55); c.lineWidth = 10; c.stroke(); c.strokeStyle = cs; c.lineWidth = 5.5; c.stroke(); } c.setLineDash([]); for (const s of [-1, 1]) { const y = o.y + s * o.s * 0.6; c.fillStyle = s > 0 ? '#7fb4ff' : p.c; c.globalAlpha = f; c.beginPath(); c.arc(o.x, y, 17, 0, TAU); c.fill(); c.strokeStyle = '#1b2440'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#1b2440'; c.fillRect(o.x - 9, y - 2.5, 18, 5); if (s < 0) c.fillRect(o.x - 2.5, y - 9, 5, 18); c.globalAlpha = 1; } }
      puff(c, o.x, o.y, W * 1.1, p.c2, 0.22 * f);
    },
    // protective shell closing over the user; style: hex | plates | leaf | crystal | veil | water
    dome(c, t, d, e, p) {
      const o = { x: e.A.x, g: e.gA, s: e.sA }, k = t / d, f = bell(k, 0.1, 0.25), R = o.s * 0.72, st = p.style || 'hex', u = eo(seg(t, 0, 0.26)), gy = o.g + 8, HH = R * 1.62;
      c.save(); c.beginPath(); c.ellipse(o.x, gy, R, HH * u + 1, 0, PI, TAU); c.ellipse(o.x, gy, R, R * 0.24, 0, 0, PI); c.closePath();
      const g = c.createRadialGradient(o.x, gy - HH * 0.5, R * 0.3, o.x, gy - HH * 0.5, HH * 0.75); g.addColorStop(0, rgba(p.c, 0.1 * f)); g.addColorStop(1, rgba(p.c, 0.6 * f)); c.fillStyle = g; c.fill();
      c.strokeStyle = rgba(p.c2, f); c.lineWidth = 9; c.stroke();
      c.strokeStyle = rgba(p.c3, f); c.lineWidth = 4; c.stroke(); c.clip();
      if (st === 'hex') { const r = 21; for (let q = -5; q <= 5; q++) for (let v = 0; v < 9; v++) { const x = o.x + q * r * 1.55, y = gy - v * r * 1.8 - (q & 1 ? r * 0.9 : 0), P = []; for (let j = 0; j < 6; j++) P.push([x + cos(j * PI / 3) * r * 0.92, y + sin(j * PI / 3) * r * 0.92]); const b = max(0, 1 - abs(seg(t, 0.15, 0.55) * 1.4 - (q + 5 + v) / 14) * 5); poly(c, P, rgba(p.c3, 0.6 * b * f), rgba(p.c3, 0.55 * f), 2); } }
      if (st === 'veil') for (let i = 0; i < 8; i++) { const x = o.x + (i / 7 - 0.5) * 2 * R, w = 13; c.fillStyle = rgba(i % 2 ? p.c3 : p.c, 0.32 * f); c.beginPath(); c.moveTo(x - w, gy - HH); for (let j = 0; j <= 10; j++) c.lineTo(x - w + sin(j * 0.8 + t * 6 + i) * 8, gy - HH + j / 10 * HH * 1.2); for (let j = 10; j >= 0; j--) c.lineTo(x + w + sin(j * 0.8 + t * 6 + i) * 8, gy - HH + j / 10 * HH * 1.2); c.fill(); }
      if (st === 'water') for (let i = 0; i < 6; i++) { c.strokeStyle = rgba(i % 2 ? p.c3 : '#ffffff', 0.7 * f); c.lineWidth = 3.5; c.beginPath(); for (let x = -R; x <= R; x += 8) { const y = gy - (i + 0.5) / 6 * HH * u + sin(x * 0.07 + t * 9 + i) * 7; x === -R ? c.moveTo(o.x + x, y) : c.lineTo(o.x + x, y); } c.stroke(); }
      const gl = seg(t, d * 0.42, d * 0.78); if (gl > 0 && gl < 1) { const x = mix(o.x - R * 1.8, o.x + R * 1.8, gl); poly(c, [[x, gy - HH], [x + 34, gy - HH], [x - 26, gy + 20], [x - 60, gy + 20]], rgba('#ffffff', 0.55)); }
      c.restore();
      const ring = (n, fn) => { for (let i = 0; i < n; i++) { const a = PI + PI * (i + 0.5) / n, s = eo(seg(t, i * 0.018, 0.2 + i * 0.018)); fn(o.x + cos(a) * R * mix(1.9, 1, s), gy + sin(a) * HH * 0.98 * mix(1.5, 1, s), a, s, i); } };
      if (st === 'plates') ring(9, (x, y, a, s, i) => prop(c, 'rock', x, y, 25, a + i, p, f * s));
      if (st === 'leaf') { ring(12, (x, y, a, s) => prop(c, 'leaf', x, y, 24, a + PI / 2, p, f * s)); ring(8, (x, y, a, s, i) => puff(c, x + 6, y + 14, 20, p.c, 0.8 * f * s)); }
      if (st === 'crystal') ring(9, (x, y, a, s) => prop(c, 'gem', x, y, 23, a + PI / 2, p, f * s));
      if (st === 'veil') ring(9, (x, y, a, s, i) => prop(c, 'star', x, y, 8 + 4 * sin(t * 12 + i), 0, p, f * s));
      if (st === 'cloud') ring(11, (x, y, a, s, i) => { puff(c, x, y, 34, p.c3, 0.95 * f * s); puff(c, x, y + 10, 25, p.c, 0.6 * f * s); });
    },
    // a wall of water, heat or sand rolls from the user over the target
    wave(c, t, d, e, p) {
      const k = es(seg(t, 0, d * 0.82)), f = 1 - seg(t, d * 0.72, d), x = mix(e.A.x - 10 * e.dir, e.B.x + 70 * e.dir, k), y = mix(e.gA + 14, e.gB + 22, k), h = (p.h || 120) * e.S * min(1, 0.35 + eo(seg(t, 0, 0.25))) * (1 - 0.35 * seg(t, d * 0.65, d)), W = (p.w || 105) * e.S;
      c.save(); c.translate(x, y); c.scale(e.dir, 1); c.globalAlpha = f;
      if (p.style === 'heat') { for (let i = 0; i < 7; i++) { const q = i / 6, xx = -q * W * 1.7; const P = []; for (let j = 0; j <= 16; j++) { const v = j / 16; P.push([xx + sin(v * PI) * 46 + sin(v * 6 - t * 18 + i * 1.3) * 9 * v, 12 - v * h * (1.35 - q * 0.45 + 0.12 * sin(i * 2.2))]); }
          for (const [w, cc, a] of [[21, p.c2, 0.5], [14, p.c, 0.9], [5.5, p.c3, 0.95]]) ribbon(c, P, w * (1 - q * 0.45) * e.S, rgba(cc, a * (1 - q * 0.7)), (v) => Math.pow(sin(PI * v), 0.7) * (1 - v * 0.45)); } }
      else {
        const layer = (sc, dx, col, a) => { const w = W * sc, hh = h * sc; c.fillStyle = rgba(col, a); c.beginPath(); c.moveTo(-w * 1.9 + dx, 6); c.bezierCurveTo(-w * 1.1 + dx, -4, -w * 0.75 + dx, -hh * 0.95, -w * 0.05 + dx, -hh); c.bezierCurveTo(w * 0.55 + dx, -hh * 1.02, w * 0.75 + dx, -hh * 0.55, w * 0.5 + dx, -hh * 0.46); c.bezierCurveTo(w * 0.46 + dx, -hh * 0.72, w * 0.02 + dx, -hh * 0.7, w * 0.05 + dx, -hh * 0.28); c.quadraticCurveTo(w * 0.1 + dx, 0, w * 0.55 + dx, 6); c.closePath(); c.fill(); };
        if (p.big) layer(1.28, -W * 0.75, p.c2, 0.75); layer(1.1, -W * 0.22, p.c2, 0.95); layer(1, 0, p.c, 0.95); layer(0.78, -W * 0.16, p.c3, 0.4);
        for (let i = 0; i < 4; i++) { c.strokeStyle = rgba('#ffffff', 0.55); c.lineWidth = 3; c.beginPath(); c.moveTo(-W * (1.2 - i * 0.2), -6 - i * 4); c.quadraticCurveTo(-W * (0.65 - i * 0.12), -h * (0.4 + i * 0.1), -W * 0.05 + i * 6, -h * (0.84 - i * 0.08)); c.stroke(); }
        for (let i = 0; i < 15; i++) { const s = i / 14, a = mix(-1.15, 0.75, s); c.fillStyle = i % 2 ? '#ffffff' : p.c3; c.beginPath(); c.arc(W * (0.05 + 0.52 * sin(a + 0.6)) + sin(t * 25 + i) * 4, -h * (0.72 + 0.3 * cos(a * 1.2)) + cos(t * 21 + i) * 4, (6 + 6 * H(i, 2)) * e.S, 0, TAU); c.fill(); }
        for (let i = 0; i < 14; i++) { const q = (t * 2.4 + H(i, 3)) % 1; c.globalAlpha = f * (1 - q); prop(c, p.speck || 'dot', W * (0.3 + 0.8 * q * H(i, 5)), -h * (0.9 + 0.4 * sin(PI * q) * H(i, 7)) + q * q * h * 0.5, 7 * e.S, i + t * 4, p); }
      }
      c.restore(); c.globalAlpha = 1;
      const q = t - d * 0.6; sparks(c, e.B.x, e.B.y, q, 0.4, 18, 130 * e.S, p, 3, true);
    },
    // blunt contact: a star-shaped flash with radiating strokes
    impact(c, t, d, e, p) {
      const o = at(e, p), k = seg(t, 0, p.life || 0.32); if (t <= 0 || k >= 1) return; const x = o.x + (p.dx || 0) * e.dir, y = o.y + (p.dy || 0), R = (p.r || 58) * e.S * (0.55 + 0.6 * eo(k)), a = 1 - ei(k), n = p.n || 9;
      glow(c, x, y, R * 1.9, p.c, 0.7 * a); spiky(c, x, y, n, R * 0.5, R * 1.12, p.rot || 0.2, rgba(p.c2, 0.9 * a), null, 0, 0.3); spiky(c, x, y, n, R * 0.42, R * 0.95, p.rot || 0.2, rgba(p.c, a), null, 0, 0.3); spiky(c, x, y, n, R * 0.26, R * 0.6, p.rot || 0.2, rgba('#ffffff', a), null, 0, 0.3);
      c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const q = i * TAU / 12 + 0.13, r0 = R * (1.05 + 0.6 * k), r1 = r0 + R * 0.45 * (1 - k) * (0.6 + 0.7 * H(i, 2)); c.strokeStyle = rgba(i % 2 ? p.c3 : p.c, a); c.lineWidth = 4; c.beginPath(); c.moveTo(x + cos(q) * r0, y + sin(q) * r0); c.lineTo(x + cos(q) * r1, y + sin(q) * r1); c.stroke(); }
      sparks(c, x, y, t, 0.4, 10, R * 1.7, p, 6);
    },
    // speed streaks and a charging bow-front running from user to target
    dash(c, t, d, e, p) {
      const fl = p.fly || 0.15, k = eo(seg(t, 0, fl)), v = ei(seg(t, fl * 0.55, fl + 0.24)), n = p.n || 7, a = 1 - seg(t, fl + 0.1, fl + 0.28); if (a <= 0) return;
      const x0 = e.A.x, y0 = e.A.y + 8, x1 = e.B.x - 12 * e.dir, y1 = e.B.y + 6, an = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0), H2 = (p.h || 44) * e.S;
      c.save(); c.translate(x0, y0); c.rotate(an); c.globalAlpha = a;
      for (let i = 0; i < n; i++) { const o = (i / (n - 1) - 0.5) * 2, j = H(i, 3) * 0.12, P = []; for (let q = 0; q <= 12; q++) { const s = mix(v, max(v, k - j - abs(o) * 0.05), q / 12); P.push([s * L, o * H2 * (1 - 0.35 * s) + (p.zig ? (q % 2 ? 9 : -9) : p.curl ? sin(s * 11 + i - t * 20) * 9 : 0)]); } const w = (p.w || 8) * (1 - abs(o) * 0.45) * e.S; ribbon(c, P, w * 1.5, rgba(p.c2, 0.6), (s) => Math.pow(s, 0.8) * (1 - Math.pow(s, 9))); ribbon(c, P, w, i % 2 ? p.c : p.c3, (s) => s * (1 - Math.pow(s, 9))); }
      if (k < 1 || t < fl + 0.1) { const hx = k * L; c.strokeStyle = p.c; c.lineCap = 'round'; for (const [w, cc, r] of [[13, p.c2, 1], [8, p.c, 1], [3, '#ffffff', 0.98]]) { c.strokeStyle = cc; c.lineWidth = w; ell(c, hx - H2 * 0.55, 0, H2 * 0.75 * r, H2 * 1.1 * r, 0, -1.25, 1.25); c.stroke(); } glow(c, hx, 0, H2 * 1.8, p.c, 0.8); }
      if (p.shape) for (let i = 0; i < 12; i++) { const s = H(i, 5) * k; if (s < v) continue; prop(c, p.shape, s * L, (H(i, 7) - 0.5) * 2.6 * H2 * (1 + t), 9 * e.S, i + t * 6, p, 1); }
      c.restore();
    },
    // life force drawn out of the target and into the user
    drain(c, t, d, e, p) {
      const n = p.n || 18, fly = p.fly || 0.36, f0 = d - fly - 0.08;
      const w = bell(cl(t / d), 0.15, 0.35); c.save(); c.globalAlpha = w; for (let i = 0; i < 3; i++) { c.strokeStyle = i % 2 ? p.c3 : p.c; c.lineWidth = 4; const r = 66 * (1 - ((t * 1.8 + i / 3) % 1)) * e.S; ell(c, e.B.x, e.B.y, r, r * 0.85, t * 3); c.stroke(); } c.restore();
      for (let i = 0; i < n; i++) {
        const k = (t - i / n * f0) / fly; if (k <= 0 || k >= 1) continue; const sg = i % 2 ? 1 : -1, am = (46 + 50 * H(i, 3)) * sg;
        const pos = (s) => { s = cl(s); const q = s * s * (3 - 2 * s); return [mix(e.B.x + (H(i, 5) - 0.5) * 50, e.A.x, q), mix(e.B.y + (H(i, 6) - 0.5) * 50, e.A.y, q) - sin(PI * q) * am + sin(q * 9) * 6]; };
        const P = []; for (let j = 0; j <= 7; j++) P.push(pos(k - 0.22 * (1 - j / 7))); ribbon(c, P, 9 * e.S, rgba(p.c2, 0.6), (s) => s); ribbon(c, P, 6.5 * e.S, rgba(p.c, 0.9), (s) => s); ribbon(c, P, 2.5 * e.S, rgba(p.c3, 0.9), (s) => s); const [x, y] = pos(k); prop(c, p.shape || 'dot', x, y, (p.r || 9) * e.S, t * 5 + i, p);
      }
      const g = seg(t, fly * 0.9, d); if (g > 0) glow(c, e.A.x, e.A.y, 90, p.c, 0.6 * sin(PI * g));
    },
    // notes riding a waving stave
    song(c, t, d, e, p) {
      const k = t / d, f = bell(k, 0.1, 0.28), ext = eo(seg(t, 0, 0.32)), amp = p.amp || 26, line = (s, o) => [mix(e.M.x, e.B.x, s), mix(e.M.y, e.B.y, s) + sin(s * 7 - t * 7) * amp * sin(PI * min(1, s * 1.1)) + (o - (p.staves || 4) / 2) * 13 * (0.35 + s)];
      for (let o = 0; o <= (p.staves || 4); o++) { c.lineCap = 'round'; c.beginPath(); for (let j = 0; j <= 30; j++) { const q = line(j / 30 * ext, o); j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.strokeStyle = rgba(p.c2, 0.55 * f); c.lineWidth = 6; c.stroke(); c.strokeStyle = rgba(p.c3, 0.95 * f); c.lineWidth = 2.6; c.stroke(); }
      const n = p.n || 8, NC = p.cols || [p.c, p.c3]; for (let i = 0; i < n; i++) { const s = seg(t, i * 0.05, i * 0.05 + 0.4); if (s <= 0) continue; const q = line(s * (1 - (i % 3) * 0.05), 1 + i % 3), over = s >= 1 ? t - i * 0.05 - 0.4 : 0; const cc = NC[i % NC.length], r = (p.r || 16) * e.S * (0.8 + 0.4 * H(i, 2)), nx = q[0] + (s >= 1 ? sin(i * 2.4) * 52 * min(1, over * 6) : 0), ny = q[1] - 12 - over * 80; prop(c, i % 2 ? 'note2' : 'note', nx + 2, ny + 2, r, sin(t * 5 + i) * 0.25, { c: p.c2 }, f); prop(c, i % 2 ? 'note2' : 'note', nx, ny, r, sin(t * 5 + i) * 0.25, { c: cc }, f); }
    },
    // detonation at the target; style: fire | nova | implode | flare
    burst(c, t, d, e, p) {
      const o = at(e, p), R = (p.r || 110) * e.S, st = p.style || 'fire', pre = st === 'implode' ? d * 0.55 : p.pre || 0;
      if (t < pre) {
        const k = t / pre; if (st === 'implode') { puff(c, o.x, o.y, R * 0.75 * eo(k), '#0b0620', 0.95); puff(c, o.x, o.y, R * 0.5 * eo(k), '#0b0620', 1); }
        for (let i = 0; i < (st === 'implode' ? 5 : 3); i++) { const q = 1 - ((k * 1.7 + i / 5) % 1); c.strokeStyle = rgba(i % 2 ? p.c3 : p.c, (1 - q) * 0.95); c.lineWidth = 5; ell(c, o.x, o.y, R * 1.35 * q, R * (st === 'implode' ? 0.55 : 1.35) * q, st === 'implode' ? -0.35 + i * 0.3 : 0); c.stroke(); }
        for (let i = 0; i < 26; i++) { const q = 1 - ((k * 1.5 + H(i, 1)) % 1), a = i * 2.4 + (1 - q) * 3.2, r = R * 1.6 * q; prop(c, p.shape || 'dot', o.x + cos(a) * r, o.y + sin(a) * r * 0.8, 7, a, p, 1.2 - q); }
        if (st !== 'implode') glow(c, o.x, o.y, R * 0.7 * k + 10, p.c3, 0.9); return;
      }
      const tt = t - pre, dd = d - pre, k = cl(tt / dd), g = eo(seg(k, 0, 0.55)), a = 1 - ei(k);
      if (st === 'fire') {
        for (let i = 0; i < 18; i++) { const q = i * TAU / 18 + H(i, 3), r = R * g * (0.55 + 0.35 * H(i, 4)); puff(c, o.x + cos(q) * r, o.y + sin(q) * r - k * 20, R * 0.42 * (0.7 + 0.5 * k), i % 2 ? p.c2 : p.c, a); }
        puff(c, o.x, o.y, R * 0.95 * g, p.c, a); puff(c, o.x, o.y, R * 0.7 * g, p.c3, a * (1 - k * 0.5)); puff(c, o.x, o.y, R * 0.42 * g, '#ffffff', a * (1 - k));
      } else if (st === 'implode') {
        c.save(); c.translate(o.x, o.y); c.scale(1, 0.34); for (let i = 0; i < 20; i++) { const q = i * TAU / 20; c.save(); c.rotate(q); poly(c, [[0, -R * 0.12 * (1 - k)], [R * (i % 2 ? 1.5 : 2.3) * g, 0], [0, R * 0.12 * (1 - k)]], rgba(i % 2 ? p.c3 : p.c, a)); c.restore(); } c.restore();
        glow(c, o.x, o.y, R * 1.2 * g, p.c, a); const w = R * 0.12 * (1 - k); poly(c, [[o.x - w, o.y], [o.x, o.y - R * 2 * g], [o.x + w, o.y], [o.x, o.y + R * 0.9 * g]], rgba(p.c3, a)); puff(c, o.x, o.y, R * 0.62 * (1 - k * 0.5), '#1a0b3a', a); c.strokeStyle = rgba('#ffffff', a); c.lineWidth = 5; ell(c, o.x, o.y, R * 0.5 * (1 - k * 0.5), R * 0.5 * (1 - k * 0.5)); c.stroke();
      } else {
        for (let i = 0; i < 16; i++) { const q = i * TAU / 16 + 0.1 + (st === 'flare' ? t * 0.8 : 0), L = R * (i % 2 ? 1.1 : 1.75) * g; c.save(); c.translate(o.x, o.y); c.rotate(q); poly(c, [[0, -R * 0.11 * (1 - k)], [L, 0], [0, R * 0.11 * (1 - k)]], rgba(i % 2 ? p.c3 : p.c, a)); c.restore(); }
        glow(c, o.x, o.y, R * 1.7 * g, p.c, a); puff(c, o.x, o.y, R * 0.72 * g, p.c, a * 0.9); puff(c, o.x, o.y, R * 0.5 * g, p.c3, a); puff(c, o.x, o.y, R * 0.34 * g, '#ffffff', a);
      }
      c.strokeStyle = rgba(p.c3, a); c.lineWidth = 9 * (1 - k) + 1; ell(c, o.x, o.y, R * 1.45 * g, R * 1.45 * g * (st === 'implode' ? 0.34 : 1)); c.stroke(); c.strokeStyle = rgba(p.c, a * 0.8); c.lineWidth = 5 * (1 - k) + 1; ell(c, o.x, o.g, R * 1.9 * g, R * 0.45 * g); c.stroke();
      for (let i = 0; i < 14; i++) { const q = i * 0.45 + H(i, 8), r = R * 1.7 * eo(k) * (0.6 + 0.5 * H(i, 9)); prop(c, p.shape || 'ember', o.x + cos(q) * r, o.y + sin(q) * r + k * k * 40, 9 * e.S * (1 - k * 0.5), q, p, a); }
      if (p.flash && tt < 0.16) { c.fillStyle = rgba(p.c3, p.flash * (1 - tt / 0.16)); c.fillRect(-20, -20, G.W + 40, G.H + 40); }
    },
    // petals, feathers, grains sweep over in a widening whirl
    swirl(c, t, d, e, p) {
      const n = p.n || 34, k = t / d, f = bell(k, 0.08, 0.22);
      for (let i = 0; i < n; i++) { const s = es(seg(t, i / n * 0.16, 0.28 + i / n * 0.16)), a = t * (p.v || 10) + i * 2.4, r = (26 + 78 * H(i, 2)) * e.S * (0.3 + 0.7 * s), x = mix(e.M.x, e.B.x, s) + cos(a) * r, y = mix(e.M.y, e.B.y, s) + sin(a) * r * 0.62 - sin(PI * s) * 40; if (i % 4 === 0) { c.strokeStyle = rgba(p.tc || p.c3, 0.6 * f); c.lineWidth = 3.5; c.lineCap = 'round'; ell(c, mix(e.M.x, e.B.x, s), mix(e.M.y, e.B.y, s) - sin(PI * s) * 40, r, r * 0.62, 0, a - 1.1, a - 0.15); c.stroke(); } prop(c, p.mixd && i % 3 === 0 ? p.mixd : p.shape || 'petal', x, y, (p.r || 12) * (0.7 + 0.6 * H(i, 5)), a * 1.3 + i, p, f); }
    },
    // one giant thing comes down hard; shape: foot | hammer | fist | boulder | canopy
    smash(c, t, d, e, p) {
      const o = at(e, p), fl = p.fly || 0.16, k = seg(t, 0, fl), q = t - fl, f = 1 - seg(q, 0.18, 0.4), R = (p.r || 62) * e.S, s = p.shape || 'foot', side = s === 'fist', y = side ? o.y : mix(o.g - 330, o.g - (s === 'boulder' ? R * 0.8 : 6), ei(k)), x = side ? mix(o.x - 210 * e.dir, o.x - 14 * e.dir, ei(k)) : o.x;
      if (q > 0 && !side) { c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = PI * (i / 8), L = R * 2 * eo(seg(q, 0, 0.12)) * (0.7 + 0.5 * H(i, 1)), P = zigzag(o.x, o.g, o.x + cos(a) * L, o.g + sin(a) * L * 0.34 - 3, 8, i, 5); for (const [w, cc] of [[8, p.c2], [3.5, p.crack || p.c3]]) { c.strokeStyle = rgba(cc, f); c.lineWidth = w; c.beginPath(); P.forEach((z, j) => (j ? c.lineTo(z[0], z[1]) : c.moveTo(z[0], z[1]))); c.stroke(); } } }
      if (f > 0) {
        c.save(); c.translate(x, y); if (q > 0 && !side) c.scale(1 + 0.12 * sin(min(1, q / 0.12) * PI), 1 - 0.1 * sin(min(1, q / 0.12) * PI)); c.scale(e.dir, 1); c.globalAlpha = min(1, 0.35 + k) * f * (p.al || 0.94); c.lineWidth = 5; c.strokeStyle = p.c2; c.fillStyle = p.c; c.lineJoin = 'round';
        if (k < 1) for (let i = -2; i <= 2; i++) { c.strokeStyle = rgba(p.c3, 0.7); c.beginPath(); if (side) { c.moveTo(-R * 1.1, i * R * 0.28); c.lineTo(-R * 2.6, i * R * 0.28); } else { c.moveTo(i * R * 0.42, -R * 1.9); c.lineTo(i * R * 0.42, -R * 3.4); } c.stroke(); } c.strokeStyle = p.c2;
        if (s === 'foot') { c.beginPath(); c.moveTo(-R * 0.55, -R * 1.9); c.lineTo(-R * 0.75, -R * 0.4); c.quadraticCurveTo(-R * 0.95, 0, -R * 0.6, 0); c.lineTo(R * 0.85, 0); c.quadraticCurveTo(R * 1.15, -R * 0.45, R * 0.62, -R * 0.62); c.lineTo(R * 0.5, -R * 1.9); c.closePath(); c.fill(); c.stroke(); c.fillStyle = p.c3; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(R * (0.2 + i * 0.3), -2); c.lineTo(R * (0.32 + i * 0.3), -R * 0.34); c.lineTo(R * (0.5 + i * 0.3), -2); c.fill(); c.stroke(); } c.strokeStyle = rgba(p.c3, 0.8); c.beginPath(); c.moveTo(-R * 0.3, -R * 1.7); c.quadraticCurveTo(-R * 0.45, -R * 0.9, -R * 0.2, -R * 0.5); c.stroke(); }
        if (s === 'hammer') { c.save(); c.translate(-R * 0.1, -R * 0.62); c.rotate(-0.12); c.fillStyle = p.c2; c.fillRect(-R * 0.16, -R * 1.9, R * 0.32, R * 1.6); c.fillStyle = p.c; c.beginPath(); c.rect(-R * 1.05, -R * 0.58, R * 2.1, R * 1.16); c.fill(); c.stroke(); c.fillStyle = p.c3; c.fillRect(-R * 1.05, -R * 0.58, R * 0.3, R * 1.16); c.fillRect(R * 0.75, -R * 0.58, R * 0.3, R * 1.16); c.strokeRect(-R * 1.05, -R * 0.58, R * 2.1, R * 1.16); prop(c, 'zap', 0, 0, R * 0.42, 0, p); c.restore(); }
        if (s === 'fist') { c.beginPath(); c.arc(0, 0, R * 0.72, 0, TAU); c.fill(); c.stroke(); for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? p.c : p.c3; ell(c, R * 0.5, (i - 1.5) * R * 0.34, R * 0.34, R * 0.2); c.fill(); c.stroke(); } c.fillStyle = p.c3; ell(c, R * 0.05, R * 0.52, R * 0.42, R * 0.19, -0.3); c.fill(); c.stroke(); }
        if (s === 'boulder') { c.scale(e.dir, 1); prop(c, 'rock', 0, 0, R * 1.05, k * 2.2, p); prop(c, 'rock', -R * 0.75, -R * 0.55, R * 0.34, 2, p); }
        if (s === 'canopy') { c.fillStyle = p.wood || '#7a5232'; c.fillRect(-R * 0.2, -R * 0.7, R * 0.4, R * 0.7); for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, m = i === 12 ? 0 : 1; c.fillStyle = i % 2 ? p.c : p.c2; c.beginPath(); c.arc(cos(a) * R * 0.85 * m, -R * 1.2 + sin(a) * R * 0.5 * m, R * 0.46, 0, TAU); c.fill(); } for (let i = 0; i < 16; i++) prop(c, 'leaf', (H(i, 1) - 0.5) * R * 2.2, -R * 1.2 + (H(i, 2) - 0.5) * R * 1.2, 15, H(i, 3) * 6, { c: p.c, c2: p.c2, c3: p.c3 }); }
        c.restore(); c.globalAlpha = 1;
      }
      if (q > 0) { const bx = o.x, by = side ? o.y : o.g; if (q < 0.4) { const g = eo(q / 0.4); c.strokeStyle = rgba(p.c3, 1 - q / 0.4); c.lineWidth = 7; ell(c, bx, by, R * 2.1 * g, side ? R * 2.1 * g : R * 0.6 * g); c.stroke(); } if (!side) for (let i = 0; i < 10; i++) { const a = i / 9 * PI, v = R * 1.7 * eo(seg(q, 0, 0.4)); puff(c, bx + cos(a) * v, by - 6 - sin(a) * v * 0.22, 26 * e.S * (0.6 + q * 2), p.dust || p.c3, 0.6 * (1 - seg(q, 0.05, 0.42))); } sparks(c, bx, by, q, 0.45, 18, R * 2.2, p, 5, !side); if (p.debris) for (let i = 0; i < 8; i++) { const a = -PI * (0.12 + 0.76 * H(i, 12)), z = seg(q, 0, 0.45); if (z < 1) prop(c, p.debris, bx + cos(a) * R * 2.3 * eo(z), by + sin(a) * R * 2 * eo(z) + z * z * R * 1.4, 12 * e.S, z * 8 + i, p, 1.4 - z); } }
    },
    // a stare that pins the target
    glare(c, t, d, e, p) {
      const k = t / d, f = bell(k, 0.1, 0.25), op = eo(seg(t, 0.02, 0.16)) * (1 - ei(seg(t, d - 0.14, d))), x = e.A.x + 6 * e.dir, y = e.A.y - e.sA * 0.42;
      const go = seg(t, 0.14, 0.32); for (const s of [-1, 1]) { const y0 = y, P = [[x + s * 38, y0], [e.B.x, e.B.y - 42], [e.B.x, e.B.y + 42]]; if (go > 0) { c.save(); c.globalAlpha = f * go; const g = c.createLinearGradient(x, y, e.B.x, e.B.y); g.addColorStop(0, rgba(p.c, 0.65)); g.addColorStop(1, rgba(p.c, 0.12)); poly(c, P, g); c.restore(); } }
      for (const s of [-1, 1]) { c.save(); c.translate(x + s * 38, y); c.scale(1.35, 1.35 * op); c.globalAlpha = min(1, f * 1.6); c.beginPath(); c.moveTo(-26, s * -7); c.quadraticCurveTo(0, -24, 26, s * 7); c.quadraticCurveTo(0, 20, -26, s * -7); c.fillStyle = p.c3; c.fill(); c.strokeStyle = p.c2; c.lineWidth = 5; c.stroke(); c.fillStyle = p.c4 || '#e8503c'; c.beginPath(); c.arc(3 * e.dir, 0, 10, 0, TAU); c.fill(); c.fillStyle = '#1a1026'; ell(c, 3 * e.dir, 0, 3.4, 9); c.fill(); c.restore(); }
      if (go >= 1) for (let i = 0; i < 4; i++) { const q = 1 - ((t * 2.2 + i / 4) % 1), r = 40 + 50 * q; c.strokeStyle = rgba(p.c4 || '#e8503c', f * (1 - q)); c.lineWidth = 5; ell(c, e.B.x, e.B.y, r, r, 0, i, i + 4); c.stroke(); }
    },
    // folded space round the user
    warp(c, t, d, e, p) {
      const o = { x: e.A.x, y: e.A.y, g: e.gA, s: e.sA }, k = t / d, f = bell(k, 0.1, 0.25);
      for (let i = 0; i < 7; i++) { const q = (k * 1.6 + i / 7) % 1, r = o.s * (1.05 - 0.75 * q); c.strokeStyle = rgba([p.c, p.c3, '#7fd8ff'][i % 3], f * (0.3 + q * 0.7)); c.lineWidth = 3 + 4 * q; ell(c, o.x, o.y, r * (0.55 + 0.45 * abs(cos(t * 5 + i))), r, t * 2.6 + i * 0.45); c.stroke(); }
      for (let i = 0; i < 22; i++) { const q = (t * 2.3 + H(i, 1)) % 1, y = o.y + (H(i, 3) - 0.5) * o.s * 1.3, x = o.x + e.dir * (q * 2 - 1) * 190, L = 60 * sin(PI * q); ribbon(c, [[x - L * e.dir, y], [x, y]], 3.5, rgba(i % 2 ? p.c3 : '#9fe6ff', f * sin(PI * q)), (s) => s); }
      glow(c, o.x, o.y, o.s * 0.8, p.c, 0.5 * f);
    },
    // crystal or stone spikes race along the ground and burst up under the target
    spikes(c, t, d, e, p) {
      const n = p.n || 9, f = 1 - seg(t, d - 0.2, d);
      for (let i = 0; i < n; i++) { const s = 0.3 + 0.7 * i / (n - 1), tt = t - i * 0.024, u = eo(seg(tt, 0, 0.12)); if (u <= 0) continue; const last = i >= n - 3, x = mix(e.A.x, e.B.x, s) + (last ? (i - n + 2) * 40 : 0), y = mix(e.gA, e.gB + 10, s) + (i % 2 ? 7 : -5), h = (last ? 105 : 34 + 42 * s) * e.S * u, w = (last ? 21 : 13) * e.S, l = (H(i, 2) - 0.5) * 22 + 10 * e.dir; c.globalAlpha = f; poly(c, [[x - w, y], [x + l, y - h], [x + w, y], [x, y + w * 0.4]], p.c, p.c2, 3); poly(c, [[x - w * 0.8, y], [x + l, y - h], [x - w * 0.05, y]], p.c3); c.globalAlpha = 1; puff(c, x, y, 20 + tt * 50, p.dust || p.c3, 0.5 * (1 - seg(tt, 0, 0.35))); }
    },
    // a comet circles the target on a tilted orbit
    orbit(c, t, d, e, p) {
      const f = bell(t / d, 0.06, 0.25), R = (p.r || 92) * e.S, tl = -0.35 * e.dir, a = PI + eo(seg(t, 0, d * 0.85)) * TAU * (p.turns || 1.6), pos = (q) => { const x = cos(q) * R, y = sin(q) * R * 0.36; return [e.B.x + x * cos(tl) - y * sin(tl), e.B.y + x * sin(tl) + y * cos(tl)]; };
      c.strokeStyle = rgba(p.c3, 0.6 * f); c.lineWidth = 2.5; c.setLineDash([9, 7]); ell(c, e.B.x, e.B.y, R, R * 0.36, tl); c.stroke(); c.setLineDash([]);
      const P = []; for (let j = 0; j <= 22; j++) P.push(pos(a - 2.3 * (1 - j / 22))); c.globalAlpha = f; ribbon(c, P, 17 * e.S, rgba(p.c2, 0.7), (s) => s); ribbon(c, P, 11 * e.S, p.c, (s) => s); ribbon(c, P, 5 * e.S, p.c3, (s) => s); const [x, y] = pos(a); glow(c, x, y, 46, p.c, f); prop(c, p.shape || 'star', x, y, 17 * e.S, t * 8, p, f); c.globalAlpha = 1;
    },
  };

  // ---------------- the table: move id → [duration, impact, shake 0..1, dim 0..1, ...layers] ----------------
  // times are seconds after the wind-up; a layer is [archetype, params], params.at delays it, params.d shortens it.
  // Contact moves reach the target about 0.12 s in, when the creature's lunge is at its peak.
  const A = (id) => (t) => [id, t || {}];
  const { wake, slash, bite, whip, beam, volley, fall, pillar, bolt, tornado, cloud, ring, meteor, bubbles, breath, heal, aura, hex, dome, wave, impact, dash, drain, song, burst, swirl, smash, glare, warp, spikes, orbit } = Object.fromEntries(Object.keys(ARCH).map((k) => [k, A(k)]));
  const ICE = { c: '#9fe4ff', c2: '#3a86c8', c3: '#f2fdff' }, TOX = { c: '#b46be0', c2: '#5d2a86', c3: '#e9b8ff' }, DREAM = { c: '#b7a8ff', c2: '#5a51a8', c3: '#f1ecff' };
  const GEM = { c: '#7fe3e0', c2: '#2c8796', c3: '#f0ffff' }, SAND = { c: '#dcb878', c2: '#9c7440', c3: '#f7e6bd' }, PINK = { c: '#ff8fc6', c2: '#b34a86', c3: '#ffe3f2' }, ASH = { c: '#ff9a5a', c2: '#7a4a48', c3: '#ffd9a8' };
  const TABLE = {
    // 普 — plain, warm white: body blows and voices
    c_tackle: [0.5, 0.13, 0.25, 0, wake({ d: 0.22, n: 5 }), impact({ at: 0.11, r: 63, n: 8 }), ring({ at: 0.13, mode: 'flat', n: 1, r: 95, life: 0.25 })],
    c_scratch: [0.55, 0.14, 0.15, 0, wake({ d: 0.17, n: 2, len: 92 }), slash({ at: 0.065, n: 3, gap: 0.026, off: 27, len: 72, w: 10, bow: 0.34, ang: -1.05, turn: 0.07, c: '#ffad68', c2: '#74324f' })],
    c_quick: [0.5, 0.12, 0.15, 0, dash({ n: 7, h: 31, w: 6, fly: 0.11, c: '#92eaff', c2: '#345383' }), slash({ at: 0.1, len: 84, w: 7, bow: 0.05, ang: -0.35 })],
    c_growl: [0.7, 0.42, 0.12, 0, ring({ mode: 'travel', n: 5, gap: 0.08, r: 120, w: 9, life: 0.38, c: '#e8a56a', c2: '#8a4a28' }), hex({ at: 0.34, d: 0.36, c: '#e8a56a', c2: '#8a4a28' })],
    c_harden: [0.7, 0.45, 0, 0, dome({ style: 'hex', c: '#85b2da', c2: '#354678', c3: '#ffffff' })],
    c_focus: [0.75, 0.48, 0, 0.15, ring({ on: 'A', n: 3, r: 90, w: 4, c: '#8fc8ff', c2: '#3a6ab0' }), aura({ style: 'chevron', shape: 'star', c: '#8fc8ff', c2: '#3a6ab0', c3: '#f2f9ff', nc: 11 })],
    c_slam: [0.65, 0.14, 0.55, 0, dash({ n: 5, h: 58, w: 12, fly: 0.12 }), impact({ at: 0.11, r: 84, n: 12, life: 0.42 }), ring({ at: 0.13, mode: 'flat', n: 2, r: 125 })],
    c_rest: [0.8, 0.5, 0, 0.15, cloud({ mode: 'self', n: 10, a: 0.35, speck: 'moon', ns: 6, sr: 13, ...DREAM }), heal({ c: '#a9c8ff', c2: '#5a78b8', c3: '#fdfbe0', shape: 'plus' })],
    c_glare: [0.75, 0.45, 0, 0.3, glare({ c: '#ffcf70', c2: '#5e2a20', c3: '#fff6d8' })],
    c_guardbreak: [0.7, 0.36, 0.2, 0.12, hex({ style: 'crack', c: '#ff8649', c2: '#4c2450', c3: '#ffe799' })],
    plain_headbutt: [0.55, 0.14, 0.4, 0, wake({ d: 0.2, n: 3, len: 132 }), impact({ at: 0.1, r: 66, n: 7, dy: 12 }), ring({ at: 0.12, n: 2, gap: 0.07, r: 95, w: 6, life: 0.3 })],
    plain_swift: [0.75, 0.32, 0.15, 0, volley({ shape: 'star5', n: 8, gap: 0.035, fly: 0.27, r: 14, spin: 10, arc: 62, spread: 34, c: '#ffd86a', c2: '#c08a28' })],
    plain_rally: [0.75, 0.46, 0, 0, aura({ style: 'chevron', c: '#ff9a3c', c2: '#8a2a14', c3: '#ffe9a0', big: 1.6 }), ring({ on: 'A', mode: 'flat', n: 3, r: 105, c: '#ffb45e' })],
    plain_tumble: [0.68, 0.16, 0.5, 0, dash({ curl: 1, n: 6, h: 50, w: 10, fly: 0.14 }), impact({ at: 0.13, r: 74 }), cloud({ at: 0.14, d: 0.5, n: 9, r: 30, ns: 0, ...SAND, mode: 'to' })],
    plain_echo: [0.8, 0.4, 0.25, 0, ring({ mode: 'travel', n: 7, gap: 0.06, r: 150, w: 8, life: 0.42, c2: '#8fa4c4' }), ring({ at: 0.42, n: 2, r: 90, w: 5, life: 0.32 })],
    plain_lullaby: [0.85, 0.55, 0, 0.2, song({ n: 6, staves: 2, amp: 34, ...PINK, cols: ['#ff9fd0', '#ffe9a8', '#c9b4ff'] }), cloud({ at: 0.35, d: 0.5, n: 7, a: 0.3, ns: 5, speck: 'moon', sr: 12, ...DREAM })],
    plain_flurry: [0.65, 0.13, 0.3, 0, wake({ d: 0.18, n: 4, len: 85 }), impact({ at: 0.08, r: 42, dx: -34, dy: -20, life: 0.24 }), impact({ at: 0.2, r: 42, dx: 30, dy: 8, rot: 1, life: 0.24 }), impact({ at: 0.32, r: 50, dx: -4, dy: 28, rot: 2, life: 0.26 })],
    plain_burst: [0.85, 0.24, 0.85, 0.3, aura({ d: 0.3, style: 'chevron', nc: 7, c: '#ffd98a', c3: '#ffffff' }), smash({ at: 0.06, shape: 'fist', r: 74, c: '#ffd98a', c2: '#a86a2c' }), impact({ at: 0.22, r: 92, n: 14, life: 0.5, c: '#ffd98a', c2: '#d9803a' })],
    plain_chorus: [1.0, 0.5, 0.6, 0.25, ring({ mode: 'travel', n: 6, gap: 0.08, r: 190, w: 10, life: 0.45 }), song({ n: 14, staves: 4, amp: 40, r: 19, c2: '#6a4a7a', cols: ['#ffd86a', '#ff9fb8', '#9fe0ff', '#c8f59a'] }), ring({ at: 0.5, n: 3, r: 120, gap: 0.09, c: '#ffd86a' })],

    // 苔 — greens: vines, leaves, spores, blossom
    moss_vine: [0.75, 0.17, 0.2, 0, whip({ n: 2, w: 9 })],
    moss_leaf: [0.72, 0.3, 0.2, 0, volley({ shape: 'leaf', n: 9, gap: 0.028, fly: 0.24, r: 17, arc: 20, spread: 46 }), slash({ at: 0.3, len: 80, w: 7, ang: 0.6 })],
    moss_absorb: [0.8, 0.34, 0.05, 0, drain({ n: 14, shape: 'dot', r: 9 })],
    moss_megadrain: [0.85, 0.38, 0.15, 0.2, whip({ d: 0.55, n: 2, w: 6 }), drain({ at: 0.12, n: 30, shape: 'drop', r: 12, c3: '#e6ffc8' }), ring({ on: 'A', at: 0.5, n: 2, r: 90 })],
    moss_thorn: [0.7, 0.22, 0.2, 0, volley({ shape: 'thorn', n: 7, gap: 0.055, fly: 0.17, r: 13, arc: 4, spread: 34, c: '#a6c452', c2: '#4b5f1c', c3: '#f4ffc0' })],
    moss_spore: [0.85, 0.55, 0, 0.12, cloud({ n: 16, r: 36, a: 0.55, c: '#a9e07a', c2: '#6cae5a', c3: '#f3ffc4', ns: 18, sr: 7, speck: 'dot' }), cloud({ at: 0.35, d: 0.5, n: 1, a: 0.1, ns: 4, speck: 'moon', sr: 14, ...DREAM })],
    moss_poisonpowder: [0.85, 0.52, 0, 0, cloud({ n: 22, r: 40, a: 0.7, ns: 24, sr: 6, speck: 'dot', ...TOX }), fall({ at: 0.3, n: 7, gap: 0.03, fly: 0.3, shape: 'pearl', r: 6, slant: 0, ...TOX })],
    moss_sprout: [0.85, 0.5, 0, 0, aura({ d: 0.8, style: 'grow', nc: 0, stems: 3, leaf: 27 }), heal({ shape: 'leaf', r: 10 })],
    moss_growth: [0.75, 0.46, 0, 0, aura({ style: 'grow', nc: 9, big: 1.15, c: '#8fe04e', c2: '#2b6a24', c3: '#f0ff9a' })],
    moss_shell: [0.78, 0.48, 0, 0, dome({ style: 'leaf' })],
    moss_toxin: [0.78, 0.32, 0.2, 0, breath({ n: 40, cone: 0.2, c: '#a24fd6', c2: '#3f6a2a', c3: '#d4f07a', c4: '#7d9a34' }), bubbles({ at: 0.12, n: 7, fly: 0.3, r: 13, ...TOX, c3: '#d4f07a' })],
    moss_stomp: [0.8, 0.18, 0.75, 0, smash({ shape: 'foot', r: 60, fly: 0.17, debris: 'leaf', dust: '#a88a5a', c: '#5fae58', crack: '#ffe9a8' })],
    moss_bloom: [0.95, 0.42, 0.4, 0.15, swirl({ shape: 'petal', mixd: 'leaf', n: 46, r: 14, v: 9, tc: '#ffd0e8' }), ring({ at: 0.45, n: 2, r: 105, c: '#ff9fce', c2: '#b34a86', c3: '#fff' })],
    moss_canopy: [1.05, 0.22, 1, 0.2, dash({ d: 0.4, shape: 'leaf', h: 70, w: 14, n: 7 }), smash({ at: 0.03, shape: 'canopy', r: 78, fly: 0.19, debris: 'leaf', dust: '#8fbf6a' })],

    // 潮 — blues: droplets, bubbles, surf
    tide_splash: [0.7, 0.24, 0.15, 0, volley({ shape: 'drop', n: 5, gap: 0.02, fly: 0.22, r: 16, arc: 50, spread: 26 }), pillar({ at: 0.2, d: 0.45, h: 70, w: 24 })],
    tide_bubble: [0.8, 0.42, 0.05, 0.08, bubbles({ n: 12, gap: 0.027, r: 23, fly: 0.42, c: '#28c7f8', c2: '#163e89' }), ring({ at: 0.41, mode: 'flat', n: 2, r: 92, life: 0.27 })],
    tide_dash: [0.6, 0.13, 0.2, 0, wave({ d: 0.36, h: 62, w: 62 }), impact({ at: 0.13, r: 48 })],
    tide_ram: [0.72, 0.15, 0.4, 0, dash({ curl: 1, n: 7, h: 52, w: 12, shape: 'drop' }), impact({ at: 0.13, r: 60 }), pillar({ at: 0.14, d: 0.5, n: 2, gap: 0.03, h: 95, w: 18, off: 84 })],
    tide_fin: [0.65, 0.15, 0.3, 0, slash({ at: 0.05, n: 2, gap: 0.09, turn: 1.5, len: 100, w: 15, ang: -0.8, bow: 0.55 }), volley({ at: 0.1, d: 0.4, shape: 'drop', n: 4, gap: 0.02, r: 8, fly: 0.16 })],
    tide_pearl: [0.75, 0.24, 0.1, 0, volley({ shape: 'pearl', n: 6, gap: 0.07, fly: 0.2, r: 13, arc: 30, spread: 36, c3: '#eafcff' })],
    tide_frost: [0.8, 0.34, 0.15, 0, breath({ n: 44, cone: 0.18, lift: 0, speck: 'snow', ...ICE }), spikes({ at: 0.34, d: 0.45, n: 5, ...ICE })],
    tide_wave: [0.85, 0.46, 0.45, 0, wave({ h: 130, w: 100 })],
    tide_crash: [0.95, 0.2, 0.75, 0.1, wave({ d: 0.42, h: 100, w: 90 }), impact({ at: 0.18, r: 78, n: 12, life: 0.42 }), pillar({ at: 0.18, d: 0.65, n: 3, gap: 0.05, h: 150, w: 25, off: 70 })],
    tide_tsunami: [1.2, 0.62, 1, 0.35, wave({ h: 215, w: 165, big: 1, d: 1.1 }), pillar({ at: 0.62, d: 0.55, n: 3, h: 130, w: 26, gap: 0.05, off: 95 })],
    tide_mist: [0.85, 0.52, 0, 0, cloud({ n: 24, r: 50, a: 0.5, c: '#dcecf6', c2: '#a9c6dc', c3: '#ffffff', ns: 0 }), hex({ at: 0.45, d: 0.4, style: 'droop' })],
    tide_deep: [0.8, 0.48, 0, 0.3, dome({ style: 'water', c: '#2a78c8', c2: '#0f3f80' }), aura({ shape: 'bubble', nc: 8, c: '#2a78c8' })],
    tide_cure: [0.85, 0.5, 0, 0, heal({ shape: 'drop', r: 11 }), ring({ on: 'A', mode: 'flat', n: 4, gap: 0.12, r: 115, w: 6 })],
    tide_lull: [0.85, 0.55, 0, 0.2, song({ n: 5, staves: 3, amp: 44, c: '#8fd4ff', cols: ['#9fe0ff', '#e6f8ff', '#8fb0ff'] }), bubbles({ at: 0.2, d: 0.6, n: 6, fly: 0.5, r: 14 })],

    // 焰 — orange reds: embers, tongues of fire, magma
    flame_spark: [0.7, 0.24, 0.12, 0, volley({ shape: 'ember', n: 6, gap: 0.035, fly: 0.22, r: 11, arc: 34, spread: 40 })],
    flame_ember: [0.65, 0.17, 0.35, 0, smash({ shape: 'fist', r: 52, fly: 0.13 }), impact({ at: 0.13, r: 54 }), volley({ at: 0.14, d: 0.4, shape: 'ember', n: 3, r: 7, fly: 0.12, trail: 0 })],
    flame_dash: [0.6, 0.13, 0.2, 0, dash({ shape: 'ember', n: 7, h: 32, w: 11, fly: 0.12 }), impact({ at: 0.11, r: 44 })],
    flame_rain: [0.85, 0.28, 0.2, 0.1, fall({ shape: 'ember', n: 12, gap: 0.04, fly: 0.22, r: 12, spread: 80, spin: 0, rot: 1.25, slant: 0.5, dust: '#ff9a5a' })],
    flame_claw: [0.65, 0.15, 0.35, 0, slash({ at: 0.05, n: 3, gap: 0.045, off: 36, len: 92, w: 13, bow: 0.28, ang: -0.85 }), burst({ at: 0.16, d: 0.35, r: 42 })],
    flame_fang: [0.72, 0.17, 0.4, 0, burst({ at: 0.15, d: 0.45, r: 58 }), bite({ r: 70 })],
    flame_wave: [0.85, 0.46, 0.35, 0.1, wave({ style: 'heat', h: 130, w: 95 })],
    flame_charge: [0.8, 0.16, 0.7, 0.1, aura({ d: 0.32, style: 'flame', nc: 0 }), dash({ n: 9, h: 62, w: 17, fly: 0.14, shape: 'ember' }), burst({ at: 0.14, d: 0.55, r: 72 })],
    flame_lava: [1.05, 0.34, 0.7, 0.2, pillar({ n: 3, gap: 0.09, h: 165, w: 36, off: 74, c: '#ff5a22', c2: '#7a1a10', c3: '#ffc84a' }), fall({ at: 0.36, d: 0.6, n: 6, shape: 'rock', r: 10, c: '#7a3a2a', c2: '#2e1412', c3: '#ff9a3a', dust: '#ff9a5a' })],
    flame_stomp: [0.95, 0.19, 0.9, 0.1, smash({ shape: 'foot', r: 66, fly: 0.17, debris: 'rock', dust: '#ff9a5a', c: '#8a3a28', c2: '#30120e', c3: '#ffb84a', crack: '#ffce4a' }), pillar({ at: 0.2, d: 0.65, n: 2, gap: 0.04, h: 95, w: 18, off: 150, c: '#ff5a22', c2: '#7a1a10', c3: '#ffc84a' })],
    flame_burst: [1.2, 0.55, 1, 0.45, burst({ d: 1.15, pre: 0.5, r: 135, flash: 0.6 }), ring({ at: 0.52, mode: 'flat', n: 3, r: 190, w: 9 })],
    flame_ignite: [0.72, 0.34, 0, 0, volley({ shape: 'ember', n: 1, fly: 0.28, r: 16, arc: 80, spread: 0 }), aura({ at: 0.26, d: 0.46, on: 'B', style: 'flame', shape: 'ember', nc: 5 })],
    flame_haze: [0.85, 0.5, 0, 0, cloud({ n: 20, r: 42, a: 0.5, ns: 0, ...ASH }), wave({ d: 0.8, style: 'heat', h: 90, w: 60, c: '#ffb27a', c2: '#a06a60' })],
    flame_stoke: [0.78, 0.46, 0, 0.15, aura({ style: 'flame', shape: 'ember', nc: 8 })],

    // 雷 — yellow: zigzags, sparks, storm
    bolt_spark: [0.6, 0.12, 0.12, 0, bolt({ from: 'user', w: 4.6, n: 2, gap: 0.12, amp: 18, forks: 2, spread: 24, c2: '#773788' }), ring({ at: 0.1, n: 1, r: 62, mode: 'zig', life: 0.23 })],
    bolt_static: [0.8, 0.46, 0, 0, ring({ mode: 'zig', n: 4, gap: 0.13, r: 88, w: 7, life: 0.42 }), cloud({ ns: 14, n: 0, speck: 'zap', sr: 9 })],
    bolt_dash: [0.6, 0.12, 0.25, 0, dash({ zig: 1, n: 5, h: 38, w: 9, fly: 0.1, shape: 'zap' }), impact({ at: 0.1, r: 48, n: 6 })],
    bolt_charge: [0.78, 0.46, 0, 0.2, aura({ style: 'volt', nc: 0 })],
    bolt_arc: [0.7, 0.22, 0.25, 0, volley({ d: 0.3, shape: 'zap', n: 1, r: 24, fly: 0.2, arc: 60, spin: 26, spread: 0 }), slash({ at: 0.17, len: 108, w: 13, bow: 0.8, ang: -0.3 }), ring({ at: 0.2, mode: 'zig', n: 1, r: 90, w: 6, life: 0.35 })],
    bolt_fang: [0.72, 0.17, 0.4, 0, bite({ r: 66, zap: 1 })],
    bolt_cloud: [0.78, 0.46, 0, 0, cloud({ mode: 'self', n: 12, r: 34, a: 0.75, c: '#8a93b8', c2: '#525a80', c3: '#cfd6ee', ns: 7, speck: 'zap', sr: 11 }), aura({ style: 'wind', nc: 5 })],
    bolt_chain: [0.75, 0.12, 0.2, 0, bolt({ from: 'user', n: 5, gap: 0.09, life: 0.24, w: 3.6, forks: 1, spread: 44, amp: 24 })],
    bolt_magnet: [0.82, 0.48, 0, 0, hex({ style: 'magnet' })],
    bolt_storm: [1.15, 0.36, 0.9, 0.45, cloud({ mode: 'over', n: 16, r: 44, a: 0.92, c: '#6f78a4', c2: '#3a4068', c3: '#a9b2d8', ns: 0 }), bolt({ at: 0.3, n: 6, gap: 0.1, w: 5, spread: 95, flash: 0.3 })],
    bolt_hammer: [0.95, 0.2, 0.9, 0.2, smash({ shape: 'hammer', r: 62, fly: 0.17, debris: 'zap' }), bolt({ at: 0.16, n: 2, gap: 0.08, w: 5, spread: 60, flash: 0.25 }), ring({ at: 0.18, mode: 'zig', sq: 0.35, n: 2, r: 130, w: 8 })],
    bolt_siphon: [0.82, 0.34, 0.1, 0, bolt({ from: 'user', w: 2.4, n: 3, gap: 0.12, forks: 0, amp: 14, spread: 20 }), drain({ shape: 'zap', n: 14, r: 10 })],
    bolt_wrath: [1.2, 0.42, 1, 0.55, ring({ d: 0.4, mode: 'flat', n: 3, r: 90, w: 5 }), bolt({ at: 0.38, w: 15, life: 0.5, forks: 7, amp: 34, flash: 0.7 }), bolt({ at: 0.52, n: 3, gap: 0.1, w: 5, spread: 110 }), ring({ at: 0.42, mode: 'flat', n: 3, r: 175, w: 9 })],
    bolt_quake: [0.78, 0.18, 0.7, 0, ring({ at: 0.1, mode: 'zig', n: 4, gap: 0.08, r: 125, w: 9, sq: 0.45, life: 0.4 }), impact({ at: 0.1, r: 56, n: 7 })],

    // 岩 — tans: stones, sand, crystal
    rock_pebble: [0.6, 0.26, 0.2, 0, volley({ at: 0.06, shape: 'rock', n: 1, r: 24, fly: 0.19, arc: 48, spin: 16, spread: 0, c2: '#45293e' }), impact({ at: 0.25, r: 40 })],
    rock_sandblast: [0.82, 0.48, 0, 0, breath({ n: 40, cone: 0.32, ...SAND }), cloud({ at: 0.2, d: 0.6, n: 10, a: 0.45, ns: 14, sr: 4, ...SAND })],
    rock_shard: [0.7, 0.26, 0.3, 0, volley({ at: 0.05, shape: 'shard', n: 4, gap: 0.04, r: 18, fly: 0.17, arc: 8, spread: 40 }), slash({ at: 0.24, len: 84, w: 11, ang: 0.5, bow: 0.12 })],
    rock_glint: [0.72, 0.28, 0.15, 0, beam({ w: 9, ...GEM, spark: 'star' })],
    rock_roll: [0.75, 0.2, 0.5, 0, volley({ shape: 'rock', n: 1, r: 40, fly: 0.19, arc: -14, spin: 22, spread: 0, tc: '#dcb878' }), impact({ at: 0.18, r: 64 }), cloud({ at: 0.06, d: 0.6, n: 12, a: 0.45, ns: 0, ...SAND })],
    rock_armor: [0.8, 0.48, 0.15, 0, dome({ style: 'plates' })],
    rock_gravel: [0.75, 0.24, 0.2, 0, volley({ at: 0.04, shape: 'rock', n: 11, gap: 0.035, r: 10, fly: 0.2, arc: 66, spin: 14, spread: 56 })],
    rock_sandstorm: [0.85, 0.42, 0.35, 0.1, tornado({ n: 2, h: 135, w: 52, debris: 'rock', dr: 7, dust: '#dcb878', ...SAND }), cloud({ n: 16, r: 50, a: 0.35, ns: 0, ...SAND })],
    rock_hardshell: [0.8, 0.48, 0, 0, dome({ style: 'crystal', ...GEM })],
    rock_gem: [0.85, 0.32, 0.35, 0.15, beam({ w: 14, style: 'helix', spark: 'gem', c: '#ff7fb4', c2: '#a03670', c3: '#ffe6f4', c4: '#7fe3e0' })],
    rock_quake: [0.95, 0.26, 0.85, 0, fall({ n: 8, gap: 0.055, fly: 0.2, r: 27, spread: 90 }), ring({ at: 0.22, mode: 'flat', n: 3, r: 165 })],
    rock_canyon: [0.95, 0.26, 0.9, 0.1, dash({ d: 0.4, n: 5, h: 60, w: 14 }), spikes({ n: 12, d: 0.85, c: '#b5764a', c2: '#5a2f1c', c3: '#f0c08a' }), impact({ at: 0.24, r: 78 })],
    rock_prism: [0.95, 0.32, 0.5, 0.35, beam({ w: 22, style: 'prism', spark: 'star', ...GEM })],
    rock_boulder: [1.1, 0.27, 1, 0.15, smash({ shape: 'boulder', r: 92, fly: 0.24, debris: 'rock' }), ring({ at: 0.25, mode: 'flat', n: 3, r: 190, w: 10 })],

    // 风 — pale teal: gusts, plumes, sky
    gale_breeze: [0.62, 0.22, 0.1, 0, volley({ d: 0.3, shape: 'moon', n: 1, r: 31, fly: 0.2, arc: 19, spread: 0, c: '#46dbc5', c2: '#134771', tc: '#246992' }), slash({ at: 0.18, len: 88, w: 14, bow: 0.6, ang: 0.3, c2: '#134771' })],
    gale_gust: [0.8, 0.36, 0.2, 0, tornado({ h: 125, w: 50, debris: 'leaf', nd: 5 })],
    gale_feather: [0.68, 0.26, 0.2, 0, volley({ at: 0.05, shape: 'feather', n: 5, gap: 0.04, r: 19, fly: 0.18, arc: 14, spread: 48 })],
    gale_swift: [0.55, 0.12, 0.15, 0, dash({ n: 5, h: 26, w: 7, fly: 0.09, shape: 'feather' }), slash({ at: 0.08, len: 96, w: 7, bow: 0.15, ang: 0.35 })],
    gale_flurry: [0.75, 0.13, 0.25, 0, slash({ at: 0.04, n: 5, gap: 0.085, turn: 1.9, len: 68, w: 13, bow: 0.65 }), swirl({ at: 0.05, d: 0.65, shape: 'feather', n: 9, r: 10 })],
    gale_whirl: [0.82, 0.34, 0.2, 0, swirl({ shape: 'dot', n: 26, r: 6, v: 15, tc: '#8be6d3' }), ring({ at: 0.25, n: 4, gap: 0.09, r: 95, w: 6, life: 0.36 })],
    gale_siphon: [0.82, 0.34, 0.1, 0, drain({ n: 16, shape: 'feather', r: 8 }), aura({ at: 0.35, d: 0.45, style: 'wind', nc: 0 })],
    gale_dive: [0.78, 0.2, 0.6, 0, meteor({ fly: 0.19, r: 22, shape: 'feather', br: 52, style: 'flare' }), ring({ at: 0.19, mode: 'flat', n: 2, r: 140 }), swirl({ at: 0.15, d: 0.5, shape: 'feather', n: 7, r: 9 })],
    gale_slash: [0.8, 0.17, 0.7, 0.2, slash({ at: 0.07, len: 165, w: 21, bow: 0.24, ang: -0.6 }), slash({ at: 0.2, len: 135, w: 11, bow: 0.24, ang: 0.7 })],
    gale_cyclone: [1.1, 0.46, 0.8, 0.25, tornado({ h: 225, w: 98, debris: 'rock', nd: 12, dr: 8, move: 0.38 })],
    gale_sky: [1.2, 0.52, 1, 0.4, ring({ d: 0.55, n: 3, r: 130, w: 5 }), cloud({ mode: 'over', n: 16, r: 44, a: 0.9, c: '#d6f4f0', c2: '#7fb8c4', c3: '#ffffff', ns: 0 }), pillar({ at: 0.4, d: 0.75, h: 330, w: 58, c2: '#4aa0a8' }), slash({ at: 0.5, n: 4, gap: 0.1, turn: 0.9, len: 140, w: 12 }), ring({ at: 0.5, mode: 'flat', n: 3, r: 180 })],
    gale_tailwind: [0.76, 0.46, 0, 0, aura({ style: 'wind', nc: 6, shape: 'feather' })],
    gale_cloudveil: [0.8, 0.48, 0, 0, dome({ style: 'cloud', c: '#b9dbe6' })],
    gale_lull: [0.85, 0.55, 0, 0.18, cloud({ n: 12, r: 36, a: 0.4, c: '#c4f0ea', c2: '#8fb8d8', ns: 7, speck: 'moon', sr: 14 }), song({ n: 1, staves: 2, amp: 40, r: 1, c: '#8be6d3' })],

    // 星 — violets: light, dust, orbits, collapse
    star_glimmer: [0.68, 0.28, 0.1, 0, beam({ w: 8, style: 'pulse', spark: 'star', c2: '#462582' })],
    star_dust: [0.82, 0.38, 0.12, 0, swirl({ shape: 'star', n: 28, r: 8, v: 6 }), cloud({ n: 9, a: 0.35, ns: 0, c: '#8f7af0' })],
    star_shower: [0.75, 0.2, 0.2, 0, fall({ shape: 'star', n: 9, gap: 0.05, fly: 0.16, r: 13, spread: 62, slant: 1.3 })],
    star_comet: [0.78, 0.18, 0.45, 0.12, slash({ at: 0.05, len: 135, w: 26, bow: 0.5, ang: -0.15 }), swirl({ at: 0.1, d: 0.6, shape: 'star', n: 14, r: 8 }), impact({ at: 0.15, r: 50 })],
    star_meteor: [0.92, 0.26, 0.8, 0.2, meteor({ fly: 0.25, r: 34, br: 82, c: '#ff9a6a', c2: '#7a3ab8', c3: '#ffeac0' }), ring({ at: 0.25, mode: 'flat', n: 2, r: 160 })],
    star_siphon: [0.85, 0.36, 0.1, 0.1, drain({ n: 20, shape: 'star', r: 9 }), ring({ on: 'A', at: 0.4, n: 2, r: 80, w: 4 })],
    star_pulse: [0.85, 0.36, 0.3, 0.15, ring({ on: 'A', d: 0.5, n: 2, gap: 0.12, r: 70, w: 5 }), beam({ w: 5, charge: 0.05, d: 0.6, style: 'ray' }), ring({ at: 0.24, n: 5, gap: 0.09, r: 120, w: 10, life: 0.32 })],
    star_nebula: [0.85, 0.36, 0.35, 0.25, breath({ n: 54, cone: 0.32, c: '#c06bf0', c2: '#3a2a9c', c3: '#ffc4f0', c4: '#5aa8ff', speck: 'star', life: 0.4 })],
    star_orbit: [0.78, 0.16, 0.35, 0.1, orbit({ turns: 1.8 }), impact({ at: 0.12, r: 40, life: 0.25 })],
    star_flare: [1.0, 0.34, 0.65, 0.3, burst({ pre: 0.26, style: 'flare', r: 92, c: '#ffb04a', c2: '#d9502a', c3: '#fff2b8', shape: 'ember', flash: 0.35 }), ring({ at: 0.3, mode: 'flat', n: 2, r: 170, c: '#ffb04a', c2: '#d9502a', c3: '#fff2b8' })],
    star_gravity: [1.15, 0.6, 0.95, 0.5, burst({ style: 'implode', r: 118, shape: 'star' }), hex({ d: 0.6, style: 'droop' })],
    star_nova: [1.24, 0.5, 1, 0.6, burst({ pre: 0.44, style: 'nova', r: 155, shape: 'star', flash: 0.85, c3: '#fff0ff' }), ring({ at: 0.46, n: 3, gap: 0.12, r: 235, w: 12, life: 0.55, c: '#ff9fe8' })],
    star_void: [0.85, 0.55, 0, 0.45, cloud({ n: 18, r: 40, a: 0.65, c: '#5a3aa8', c2: '#1c1040', c3: '#8f74e0', ns: 6, speck: 'moon', sr: 13 }), ring({ at: 0.35, mode: 'round', n: 3, r: 80, w: 3 })],
    star_veil: [0.82, 0.48, 0, 0.2, dome({ style: 'veil' })],
    star_warp: [0.78, 0.46, 0, 0.3, warp({})],
  };

  // Optional story packs register their moves independently of the base roster.
  const story = {
    mantis_twinarc: [0.75, 0.15, 0.34, 0.16, slash({ at: 0.08, n: 2, gap: 0.16, ang: -0.8, turn: 1.6, bow: 0.58, len: 103, w: 16, c2: '#341e4c' })],
    mantis_eclipse: [1.12, 0.51, 0.86, 0.55, burst({ style: 'implode', r: 105, shape: 'ember' }), ring({ at: 0.49, r: 174, w: 15, n: 2, c: '#ff803c', c2: '#8f273a' })],
    tort_tread: [0.98, 0.23, 0.94, 0.12, smash({ shape: 'foot', r: 94, fly: 0.21, debris: 'rock' }), ring({ at: 0.22, mode: 'flat', n: 3, r: 184 })],
    tort_garden: [0.84, 0.29, 0.12, 0.17, fall({ shape: 'leaf', n: 11, gap: 0.03, fly: 0.24, r: 22, slant: 0 }), drain({ at: 0.23, n: 14, shape: 'petal', r: 10 })],
    lbell_toll: [1.06, 0.43, 0.7, 0.18, ring({ mode: 'travel', n: 4, r: 155, gap: 0.11 }), wave({ at: 0.12, d: 0.64, h: 98 })],
    lbell_current: [0.84, 0.31, 0.32, 0.13, ring({ mode: 'flat', n: 3, r: 112, c: '#68bdff' }), bolt({ at: 0.24, n: 2, w: 5 }), drain({ at: 0.32, shape: 'drop', n: 12, r: 9 })],
    ray_curtain: [1.04, 0.48, 0.55, 0.24, pillar({ n: 6, gap: 0.055, h: 265, w: 26, off: 225, c2: '#5266c2' }), swirl({ at: 0.3, shape: 'feather', n: 11, r: 13 })],
    ray_seven: [0.84, 0.22, 0.22, 0.18, fall({ n: 7, shape: 'star', gap: 0.074, fly: 0.21, r: 19, spread: 87, slant: -0.25 })],
  };
  for (const id in story) if (G.MOVES?.[id]) TABLE[id] = story[id];

  // fallback for moves added later
  function fallback(el, cat, pow) {
    const big = pow >= 90, r = 50 + pow * 0.3;
    if (cat === 'stat') return [0.75, 0.46, 0, 0, aura({ style: 'chevron' })];
    if (cat === 'spec') return { moss: [0.8, 0.32, 0.2, 0, volley({ shape: 'leaf', n: 7 })], tide: [0.8, 0.42, 0.2, 0, wave({})], flame: [0.8, 0.32, 0.2, 0, breath({})], bolt: [0.7, 0.14, 0.25, 0, bolt({ from: 'user', n: 2 })], rock: [0.8, 0.3, 0.3, 0, fall({})], gale: [0.8, 0.36, 0.2, 0, tornado({ h: 130, w: 55 })], star: [0.75, 0.3, 0.2, 0, beam({ spark: 'star' })] }[el] || [0.8, 0.4, 0.2, 0, ring({ mode: 'travel', n: 5 })];
    return [0.65, 0.14, big ? 0.7 : 0.3, 0, dash({}), impact({ at: 0.11, r })];
  }

  function make(id, el, cat, from, to) {
    const mv = (G.MOVES && G.MOVES[id]) || { pow: cat === 'stat' ? 0 : 60 }, pow = mv.pow || 0, own = Object.prototype.hasOwnProperty.call(TABLE, id), row = own ? TABLE[id] : fallback(el, cat, pow);
    const [dur, hit, shake, dim] = row, pal = PAL[el] || PAL.plain, base = { c: pal[0], c2: pal[1], c3: pal[2] };
    const layers = row.slice(4).map(([k, p]) => ({ k, f: ARCH[k], at: p.at || 0, d: p.d || dur - (p.at || 0), p: Object.assign({}, base, p) }));
    const dir = to.x > from.x ? 1 : -1;
    const ranged = ['gale_feather', 'moss_vine', 'moss_thorn', 'rock_pebble', 'rock_shard', 'rock_gravel', 'rock_boulder', 'rock_quake', 'star_shower', 'star_meteor'].includes(id);
    const lead = cat !== 'phys' ? 0.25 : min(ranged ? 0.23 : 0.18, (pow >= 90 ? 1.5 : 1.1) - dur);
    const e = { A: { x: from.x, y: from.y - (from.height ?? from.size * 0.44) }, B: { x: to.x, y: to.y - (to.height ?? to.size * 0.42) }, gA: from.y, gB: to.y, sA: from.size, sB: to.size, dir, S: pow ? 0.86 + min(pow, 130) / 330 : 1 };
    const muzzle = { x: e.A.x + (from.reach ?? from.size * 0.38) * 0.86 * dir, y: e.A.y - from.size * 0.06 };
    return {
      id, own, ranged, lead, hit: lead + hit, end: lead + dur,
      back(c, t) { if (!dim) return; const a = dim * min(cl(t / 0.18), cl((lead + dur - t) / 0.25)); if (a > 0.01) { c.fillStyle = `rgba(6,8,26,${a.toFixed(3)})`; c.fillRect(-30, -30, G.W + 60, G.H + 60); } },
      draw(c, t, pose) {
        e.offset = pose || { dx: 0, dy: 0 };
        const follow = pose && (cat !== 'phys' || ranged);
        const height = from.height ?? from.size * 0.44;
        e.M = follow ? { x: muzzle.x + pose.dx + dir * pose.lean * height, y: muzzle.y + pose.dy + pose.squash * height } : muzzle;
        if (cat !== 'phys' && t < lead + 0.08) { // energy gathers while the creature winds up
          const k = cl(t / lead), f = 1 - seg(t, lead, lead + 0.08), x = cat === 'stat' ? e.A.x : e.M.x, y = cat === 'stat' ? e.A.y : e.M.y;
          c.save(); glow(c, x, y, 16 + 40 * k, base.c, 0.75 * f * k); for (let i = 0; i < 9; i++) { const q = 1 - cl(k * 1.35 - H(i, 1) * 0.35), a = i * 0.7 + k * 2.4; c.globalAlpha = f * k * 0.95; c.fillStyle = i % 2 ? base.c : base.c3; c.beginPath(); c.arc(x + cos(a) * q * 74, y + sin(a) * q * 60, 3.4, 0, TAU); c.fill(); } c.restore();
        }
        const tt = t - lead; if (tt < 0) return;
        for (const L of layers) { const q = tt - L.at; if (q > 0 && q < L.d) { c.save(); L.f(c, q, L.d, e, L.p); c.restore(); } }
      },
      shake(t) { const q = t - lead - hit; if (!shake || q < 0 || q > 0.42) return null; const a = shake * 13 * (1 - q / 0.42) ** 2; return { x: sin(q * 83) * a, y: cos(q * 67) * a * 0.7, z: 1 + a / 300 }; },
    };
  }

  // Packs in their own files add rows (and archetypes) for their moves: G.MoveFx.add({ move_id: [dur, hit, shake, dim, K.slash({...}), ...] })
  //   K.<archetype>(params) builds a layer; new archetypes go in ARCH first, then G.MoveFx.K.<name> exists on the next read.
  const K = new Proxy({}, { get: (_, k) => (ARCH[k] ? A(k) : undefined) });
  const kit = { TAU, cl, seg, mix, eo, ei, es, H, bell, rgba, glow, puff, ell, ribbon, poly, spiky, prop, sparks, zigzag, arcLine, at };
  G.MoveFx = { ARCH, TABLE, PAL, K, kit, make, add(rows) { for (const id in rows) TABLE[id] = rows[id]; } };
})();
