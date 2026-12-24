// 星萤远征 — scene_art_ship_a.js
// Hand-painted interiors of the research vessel 萤火号: bridge (舰桥), medbay (医疗舱), lab (研究室).
// Ship identity: a rounded hull of ivory ribs with amber + teal glow seams, quilted soft wall panels,
// lantern lights and polished floors in one-point perspective (vanishing point VX,VY).
// scene_ship.js draws the player, NPCs, hotspot markers, labels, doors and the room banner on top:
// hero props sit right behind the hotspot markers (bridge 480 · medbay 500 · lab 360 / 620, all y 432),
// the walk floor (x 60..900, y 380..560) is kept clear, and the banner spot (x 400..560, y 40..92) calm.
(function () {
  'use strict';
  const G = window.G;
  if (!G || !G.ROOM_ART) return;
  const W = 960, H = 600, TAU = Math.PI * 2;
  const VX = 480, VY = 172;                         // vanishing point
  const WB = 338;                                   // back wall meets the floor
  const BX0 = 112, BX1 = 848, BY0 = 46, BR = 84;    // back wall (rounded top corners)
  const SE = VX / (VX - BX0);                       // depth scale where the side walls leave the canvas
  const SIDE_Y = VY + (WB - VY) * SE;               // floor / side-wall line at x = 0 and x = W
  const SMAX = (H - VY) / (WB - VY);                // depth scale at the bottom edge
  const AMB = '#ffb44a', AMB2 = '#ffdc8c', TEAL = '#5ee8d4', TEAL2 = '#c4fff4', INK = '#1d2244';

  // ------------------------------------------------------------------ helpers
  const cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const hx = (c) => {
    if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
    const n = parseInt(c.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const rgba = (c, a) => { const p = hx(c); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + cl(a).toFixed(3) + ')'; };
  const mix = (a, b, k) => { const p = hx(a), q = hx(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const lgt = (c, k) => mix(c, '#ffffff', k), drk = (c, k) => mix(c, '#000000', k);
  function lg(c, x0, y0, x1, y1, st) { const g = c.createLinearGradient(x0, y0, x1, y1); for (const s of st) g.addColorStop(s[0], s[1]); return g; }
  function rg(c, x, y, r0, r1, st, x1, y1) {
    const g = c.createRadialGradient(x, y, Math.max(0, r0), x1 == null ? x : x1, y1 == null ? y : y1, Math.max(0.1, r1));
    for (const s of st) g.addColorStop(s[0], s[1]);
    return g;
  }
  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function rr2(c, x, y, w, h, rt, rb) { // separate top / bottom corner radii
    rt = Math.max(0, Math.min(rt, w / 2, h)); rb = Math.max(0, Math.min(rb, w / 2, h - rt));
    c.beginPath(); c.moveTo(x + rt, y);
    c.arcTo(x + w, y, x + w, y + h, rt); c.arcTo(x + w, y + h, x, y + h, rb);
    c.arcTo(x, y + h, x, y, rb); c.arcTo(x, y, x + w, y, rt); c.closePath();
  }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU); }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.01, r), 0, TAU); }
  function poly(c, pts) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); }
  function seg(c, x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  function glow(c, x, y, r, col, a) {
    if (r <= 0 || a <= 0) return;
    c.fillStyle = rg(c, x, y, 0, r, [[0, rgba(col, a)], [0.4, rgba(col, a * 0.45)], [1, rgba(col, 0)]]);
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  function glowE(c, x, y, rx, ry, col, a) { c.save(); c.translate(x, y); c.scale(1, ry / rx); glow(c, 0, 0, rx, col, a); c.restore(); }
  function shadow(c, x, y, rx, ry, a) {
    c.save(); c.translate(x, y); c.scale(1, ry / rx);
    c.fillStyle = rg(c, 0, 0, 0, rx, [[0, 'rgba(6,8,22,' + (a == null ? 0.5 : a) + ')'], [0.6, 'rgba(6,8,22,' + (a == null ? 0.5 : a) * 0.45 + ')'], [1, 'rgba(6,8,22,0)']]);
    c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore();
  }
  function sparkle(c, x, y, r, col, a) {
    glow(c, x, y, r * 2.4, col, a * 0.35);
    c.fillStyle = rgba(col, a);
    c.beginPath(); c.moveTo(x - r, y);
    c.quadraticCurveTo(x, y, x, y - r); c.quadraticCurveTo(x, y, x + r, y);
    c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.fill();
  }
  const mk = () => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round'; return x;
  };
  const P3 = (x, y, s) => [VX + (x - VX) * s, VY + (y - VY) * s];
  const floorY = (s) => VY + (WB - VY) * s;
  const pick = (R, a) => a[Math.floor(R() * a.length) % a.length];
  const blur = () => {}, noBlur = () => {};
  function soft(c, k, fn, alpha) { // draw fn into a reduced-resolution layer, upscale → cheap soft focus
    const cv = document.createElement('canvas'); cv.width = Math.ceil(W * k); cv.height = Math.ceil(H * k);
    const x = cv.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round'; x.scale(k, k); fn(x);
    c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; if (alpha != null) c.globalAlpha = alpha;
    c.drawImage(cv, 0, 0, W, H); c.restore();
  }
  function creature(c, id, x, y, size, opts) {
    try { if (G.SPECIES && G.SPECIES[id] && G.drawCreature) G.drawCreature(c, id, x, y, size, opts || {}); } catch (e) { /* decorative */ }
  }

  // abstract "text": rows of short dashes
  function glyphs(c, x, y, w, rows, lh, col, R, a, lw) {
    c.strokeStyle = rgba(col, a == null ? 0.75 : a); c.lineWidth = lw || 1.5; c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i < rows; i++) {
      let xx = x; const end = x + w * (0.45 + R() * 0.55);
      while (xx < end) { const l = 1.5 + R() * 6; c.moveTo(xx, y + i * lh); c.lineTo(Math.min(end, xx + l), y + i * lh); xx += l + 2.5 + R() * 2; }
    }
    c.stroke();
  }
  function cable(c, x0, y0, x1, y1, sag, w, col) {
    const mx = (x0 + x1) / 2, my = Math.max(y0, y1) + sag;
    c.lineCap = 'round';
    c.strokeStyle = col; c.lineWidth = w;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = Math.max(0.8, w * 0.3);
    c.beginPath(); c.moveTo(x0, y0 - w * 0.2); c.quadraticCurveTo(mx, my - w * 0.25, x1, y1 - w * 0.2); c.stroke();
  }
  function leaf(c, x, y, len, ang, wd, col, hi) {
    const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len, nx = -Math.sin(ang) * wd, ny = Math.cos(ang) * wd;
    const mx = (x + ex) / 2, my = (y + ey) / 2;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx + nx, my + ny, ex, ey); c.quadraticCurveTo(mx - nx, my - ny, x, y);
    c.fillStyle = col; c.fill();
    if (hi) { c.strokeStyle = hi; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx + nx * 0.12, my + ny * 0.12, ex, ey); c.stroke(); }
  }
  function mug(c, x, y, s, col) { // y = bottom
    c.strokeStyle = drk(col, 0.25); c.lineWidth = 2 * s;
    c.beginPath(); c.arc(x + 5 * s, y - 6 * s, 3.4 * s, -1.2, 1.2); c.stroke();
    rr(c, x - 5 * s, y - 11 * s, 10 * s, 11 * s, 2.4 * s);
    c.fillStyle = lg(c, x - 5 * s, 0, x + 5 * s, 0, [[0, lgt(col, 0.3)], [0.6, col], [1, drk(col, 0.25)]]); c.fill();
    ell(c, x, y - 11 * s, 5 * s, 1.6 * s); c.fillStyle = '#3a2418'; c.fill();
    c.fillStyle = rgba('#ffffff', 0.7); c.fillRect(x - 2 * s, y - 7 * s, 4 * s, 1.4 * s);
  }
  function plushFly(c, x, y, s) { // little firefly plush toy, y = bottom
    shadow(c, x, y, 11 * s, 3 * s, 0.35);
    glow(c, x + 8 * s, y - 6 * s, 14 * s, '#ffd35a', 0.55);
    ell(c, x + 8 * s, y - 6 * s, 6 * s, 5 * s); c.fillStyle = '#ffe58a'; c.fill();
    c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
    ell(c, x - 1 * s, y - 15 * s, 5 * s, 3 * s, -0.5); c.fillStyle = 'rgba(220,245,255,0.8)'; c.fill(); c.stroke();
    ell(c, x, y - 8 * s, 8.5 * s, 8 * s); c.fillStyle = lg(c, 0, y - 16 * s, 0, y, [[0, '#fff7e4'], [1, '#e2c9a2']]); c.fill(); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 1;
    seg(c, x - 3 * s, y - 15 * s, x - 6 * s, y - 21 * s); seg(c, x + 2 * s, y - 15.5 * s, x + 3 * s, y - 22 * s);
    c.fillStyle = '#ffcf5a'; circ(c, x - 6 * s, y - 21.5 * s, 1.8 * s); c.fill(); circ(c, x + 3 * s, y - 22.5 * s, 1.8 * s); c.fill();
    c.fillStyle = INK; circ(c, x - 3.5 * s, y - 9 * s, 1.3 * s); c.fill(); circ(c, x + 2 * s, y - 9 * s, 1.3 * s); c.fill();
    c.fillStyle = 'rgba(255,140,150,0.6)'; ell(c, x - 5.5 * s, y - 6.5 * s, 1.8 * s, 1 * s); c.fill(); ell(c, x + 4.5 * s, y - 6.5 * s, 1.8 * s, 1 * s); c.fill();
  }
  function note(c, x, y, w, h, rot, col, R) { // sticky note
    c.save(); c.translate(x, y); c.rotate(rot);
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-w / 2 + 1.5, -h / 2 + 2, w, h);
    c.fillStyle = col; c.fillRect(-w / 2, -h / 2, w, h);
    c.fillStyle = 'rgba(0,0,0,0.08)'; c.fillRect(-w / 2, -h / 2, w, 3);
    glyphs(c, -w / 2 + 3, -h / 2 + 6, w - 6, Math.max(1, Math.floor((h - 7) / 4)), 4, '#4a3a5a', R, 0.6, 1);
    c.restore();
  }
  function lantern(c, x, y, s, col, top) { // hanging lantern light (cord from y = top)
    if (top != null) { c.strokeStyle = 'rgba(18,16,28,0.85)'; c.lineWidth = 1.3; seg(c, x, top, x, y - 18 * s); }
    glow(c, x, y, 64 * s, col, 0.22);
    rr(c, x - 7 * s, y - 20 * s, 14 * s, 6 * s, 2.5 * s); c.fillStyle = '#6a5034'; c.fill();
    c.fillStyle = 'rgba(255,230,180,0.25)'; c.fillRect(x - 6 * s, y - 19.5 * s, 12 * s, 1.5 * s);
    ell(c, x, y, 11 * s, 15 * s);
    c.fillStyle = rg(c, x - 3 * s, y - 4 * s, 1, 17 * s, [[0, '#fffbea'], [0.45, lgt(col, 0.45)], [1, drk(col, 0.12)]]); c.fill();
    c.strokeStyle = rgba(drk(col, 0.5), 0.5); c.lineWidth = 1;
    for (const k of [0.38, 0.75]) { ell(c, x, y, 11 * s * k, 15 * s); c.stroke(); }
    ell(c, x, y, 11 * s, 4 * s); c.strokeStyle = rgba(drk(col, 0.45), 0.35); c.stroke();
    rr(c, x - 4 * s, y + 13.5 * s, 8 * s, 4 * s, 2 * s); c.fillStyle = '#6a5034'; c.fill();
    c.strokeStyle = rgba(col, 0.9); c.lineWidth = 1.5; seg(c, x, y + 17.5 * s, x, y + 25 * s);
    c.fillStyle = col; circ(c, x, y + 26 * s, 1.8 * s); c.fill();
  }
  function screen(c, x, y, w, h, r, P, R, kind, col) {
    col = col || TEAL;
    rr(c, x - 5, y - 5, w + 10, h + 10, r + 4); c.fillStyle = lg(c, 0, y - 5, 0, y + h + 5, [[0, P.ribHi], [0.45, P.rib], [1, P.ribLo]]); c.fill();
    rr(c, x - 1.5, y - 1.5, w + 3, h + 3, r + 1); c.fillStyle = '#0a1024'; c.fill();
    rr(c, x, y, w, h, r); c.fillStyle = lg(c, 0, y, 0, y + h, [[0, '#0a1830'], [1, '#11294a']]); c.fill();
    c.save(); rr(c, x, y, w, h, r); c.clip();
    glow(c, x + w / 2, y + h / 2, Math.max(w, h) * 0.75, col, 0.2);
    c.strokeStyle = rgba(col, 0.1); c.lineWidth = 1;
    for (let gx = x + 8; gx < x + w; gx += 10) seg(c, gx, y, gx, y + h);
    for (let gy = y + 6; gy < y + h; gy += 10) seg(c, x, gy, x + w, gy);
    if (kind === 'glyph') glyphs(c, x + 7, y + 8, w - 14, Math.floor((h - 10) / 7), 7, col, R);
    else if (kind === 'graph') {
      c.strokeStyle = rgba(col, 0.9); c.lineWidth = 1.6; c.beginPath();
      for (let i = 0; i <= 20; i++) { const xx = x + 5 + (i / 20) * (w - 10), yy = y + h * 0.62 - Math.sin(i * 0.8 + R() * 0.6) * h * 0.18 - (i / 20) * h * 0.2; if (i) c.lineTo(xx, yy); else c.moveTo(xx, yy); }
      c.stroke();
      c.fillStyle = rgba(AMB, 0.8);
      for (let i = 0; i < 6; i++) { const bh = 3 + R() * h * 0.25; c.fillRect(x + 6 + i * 7, y + h - 5 - bh, 4, bh); }
    } else if (kind === 'radar') {
      const cx = x + w / 2, cy = y + h / 2, rr0 = Math.min(w, h) / 2 - 3;
      c.strokeStyle = rgba(col, 0.45); c.lineWidth = 1;
      for (const k of [1, 0.66, 0.33]) { circ(c, cx, cy, rr0 * k); c.stroke(); }
      seg(c, cx - rr0, cy, cx + rr0, cy); seg(c, cx, cy - rr0, cx, cy + rr0);
      c.fillStyle = AMB; for (let i = 0; i < 4; i++) { circ(c, cx + (R() - 0.5) * rr0 * 1.3, cy + (R() - 0.5) * rr0 * 1.3, 1.6); c.fill(); }
    } else if (kind === 'map') {
      c.strokeStyle = rgba(col, 0.55); c.lineWidth = 1;
      for (const k of [0.25, 0.45, 0.65]) { ell(c, x + w / 2, y + h / 2, w * k, h * k * 0.55); c.stroke(); }
      c.fillStyle = AMB2; circ(c, x + w / 2, y + h / 2, 2.5); c.fill();
      const pc = ['#7ee07a', '#6ac0ff', '#ff8a5a', '#ffe06a', '#d8a8ff'];
      for (let i = 0; i < 5; i++) { const a = R() * TAU, k = 0.25 + i * 0.1; c.fillStyle = pc[i]; circ(c, x + w / 2 + Math.cos(a) * w * k, y + h / 2 + Math.sin(a) * h * k * 0.55, 2); c.fill(); }
    } else if (kind === 'heart') {
      c.strokeStyle = rgba(col, 0.9); c.lineWidth = 1.6; c.beginPath();
      const b = y + h * 0.58;
      for (let i = 0; i <= w; i += 2) { const ph = (i + 7) % 34; const yy = ph > 14 && ph < 17 ? b - h * 0.36 : ph >= 17 && ph < 20 ? b + h * 0.18 : b; if (i) c.lineTo(x + i, yy); else c.moveTo(x + i, yy); }
      c.stroke();
    }
    c.fillStyle = 'rgba(0,0,0,0.16)'; for (let yy = y; yy < y + h; yy += 3) c.fillRect(x, yy, w, 1);
    c.fillStyle = 'rgba(255,255,255,0.07)'; poly(c, [[x + w * 0.08, y], [x + w * 0.42, y], [x + w * 0.18, y + h], [x - w * 0.16, y + h]]); c.fill();
    c.restore();
    rr(c, x, y, w, h, r); c.strokeStyle = rgba(col, 0.45); c.lineWidth = 1; c.stroke();
  }

  // ------------------------------------------------------------------ shared ship shell
  function backWallPath(c, open) {
    c.beginPath(); c.moveTo(BX0, WB); c.lineTo(BX0, BY0 + BR); c.arcTo(BX0, BY0, BX0 + BR, BY0, BR);
    c.lineTo(BX1 - BR, BY0); c.arcTo(BX1, BY0, BX1, BY0 + BR, BR); c.lineTo(BX1, WB);
    if (!open) c.closePath();
  }
  function floorPath(c) { c.beginPath(); c.moveTo(0, SIDE_Y); c.lineTo(BX0, WB); c.lineTo(BX1, WB); c.lineTo(W, SIDE_Y); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); }
  const quadPt = (q, u, v) => { // bilinear point in quad [tl, tr, br, bl]
    const tx = q[0][0] + (q[1][0] - q[0][0]) * u, ty = q[0][1] + (q[1][1] - q[0][1]) * u;
    const bx = q[3][0] + (q[2][0] - q[3][0]) * u, by = q[3][1] + (q[2][1] - q[3][1]) * u;
    return [tx + (bx - tx) * v, ty + (by - ty) * v];
  };
  // padded, button-tufted panel on any quad
  function quilt(c, q, nu, nv, P, lit) {
    poly(c, q);
    const ys = Math.min(q[0][1], q[1][1]), ye = Math.max(q[2][1], q[3][1]);
    c.fillStyle = lg(c, 0, ys, 0, ye, [[0, lgt(P.panel, 0.06 + (lit || 0))], [1, P.panelLo]]); c.fill();
    c.save(); poly(c, q); c.clip();
    const lines = (dx, col, lw) => {
      c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
      for (let k = -nv; k <= nu + nv; k++) {
        let a = quadPt(q, k / nu, 0), b = quadPt(q, (k + nv) / nu, 1);
        c.moveTo(a[0] + dx, a[1]); c.lineTo(b[0] + dx, b[1]);
        a = quadPt(q, k / nu, 0); b = quadPt(q, (k - nv) / nu, 1);
        c.moveTo(a[0] + dx, a[1]); c.lineTo(b[0] + dx, b[1]);
      }
      c.stroke();
    };
    lines(0.8, 'rgba(255,255,255,0.07)', 2);
    lines(0, 'rgba(4,6,20,0.28)', 1.1);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const p = quadPt(q, i / nu, j / nv);
      c.fillStyle = 'rgba(4,6,20,0.35)'; circ(c, p[0], p[1], 1.6); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.12)'; circ(c, p[0] - 0.5, p[1] - 0.6, 0.8); c.fill();
    }
    // soft pillow shading toward the edges
    c.strokeStyle = 'rgba(4,6,20,0.25)'; c.lineWidth = 5; poly(c, q); c.stroke();
    c.restore();
    poly(c, q); c.strokeStyle = rgba(drk(P.panelLo, 0.5), 0.8); c.lineWidth = 1.2; c.stroke();
  }
  function seam(c, x0, y0, x1, y1, col, a) {
    c.strokeStyle = rgba(col, (a || 1) * 0.16); c.lineWidth = 6; seg(c, x0, y0, x1, y1);
    c.strokeStyle = rgba(col, (a || 1) * 0.9); c.lineWidth = 1.5; seg(c, x0, y0, x1, y1);
  }
  // vertical ivory rib on the back wall
  function ribV(c, x, y0, y1, w, P, node) {
    rr(c, x - w / 2 - 1.5, y0, w + 3, y1 - y0, w / 2); c.fillStyle = drk(P.ribLo, 0.35); c.fill();
    rr(c, x - w / 2, y0, w, y1 - y0, w / 2);
    c.fillStyle = lg(c, x - w / 2, 0, x + w / 2, 0, [[0, P.ribLo], [0.3, P.ribHi], [0.55, P.rib], [1, P.ribLo]]); c.fill();
    c.strokeStyle = rgba(drk(P.ribLo, 0.4), 0.6); c.lineWidth = 1.1;
    for (let y = y0 + 16; y < y1 - 8; y += 22) { c.beginPath(); c.moveTo(x - w / 2 + 1, y); c.quadraticCurveTo(x, y + 3, x + w / 2 - 1, y); c.stroke(); }
    if (node) {
      glow(c, x, node, 14, AMB, 0.5);
      ell(c, x, node, w * 0.32, 4.5); c.fillStyle = AMB2; c.fill();
    }
  }
  function sideRib(c, P, sd, s) {
    const X = (x) => (sd < 0 ? x : W - x), w = 13 * s;
    const bx = VX + (BX0 - VX) * s, yb = floorY(s) + 2, cx = VX + (BX0 + BR - VX) * s, cy = VY + (BY0 + BR - VY) * s, r = BR * s, yt = VY + (BY0 - VY) * s;
    const path = (d) => {
      c.beginPath(); c.moveTo(X(bx + d), yb); c.lineTo(X(bx + d), cy);
      if (sd < 0) c.arc(cx, cy, r - d, Math.PI, Math.PI * 1.5); else c.arc(W - cx, cy, r - d, 0, -Math.PI / 2, true);
      c.lineTo(X(VX), yt + d);
    };
    c.lineCap = 'butt';
    path(0); c.strokeStyle = drk(P.ribLo, 0.35); c.lineWidth = w + 3; c.stroke();
    path(0); c.strokeStyle = P.rib; c.lineWidth = w; c.stroke();
    path(-w * 0.28); c.strokeStyle = P.ribLo; c.lineWidth = w * 0.35; c.stroke();
    path(w * 0.2); c.strokeStyle = P.ribHi; c.lineWidth = w * 0.25; c.stroke();
    c.strokeStyle = rgba(drk(P.ribLo, 0.45), 0.7); c.lineWidth = 1.2;
    for (let y = yb - 20 * s; y > cy + 6; y -= 26 * s) seg(c, X(bx - w / 2), y, X(bx + w / 2), y - 2 * s);
    path(w * 0.56); c.strokeStyle = rgba(AMB, 0.14); c.lineWidth = 6; c.stroke();
    path(w * 0.56); c.strokeStyle = rgba(AMB, 0.85); c.lineWidth = 1.4; c.stroke();
    c.lineCap = 'round';
  }
  function sideWall(c, R, P, sd, deco) {
    const X = (x) => (sd < 0 ? x : W - x);
    const pt = (y, s) => { const p = P3(BX0, y, s); return [X(p[0]), p[1]]; };
    poly(c, [pt(BY0 - 40, 1), pt(WB, 1), pt(WB, SE), pt(BY0 - 40, SE)]);
    c.fillStyle = lg(c, X(BX0), 0, X(0), 0, [[0, P.sideBack], [1, P.side]]); c.fill();
    const ribs = [1.1, 1.24];
    const bays = [[1.0, 1.1], [1.1, 1.24], [1.24, SE + 0.05]];
    for (const [s0, s1] of bays) {
      const a = s0 + 0.02, b = s1 - 0.02;
      quilt(c, [pt(BY0 + BR + 6, a), pt(BY0 + BR + 6, b), pt(P.dado - 8, b), pt(P.dado - 8, a)], 2, 5, { panel: P.sidePanel || P.panel, panelLo: P.sidePanelLo || P.panelLo }, -0.06);
      poly(c, [pt(P.dado + 8, a), pt(P.dado + 8, b), pt(WB - 12, b), pt(WB - 12, a)]);
      c.fillStyle = drk(P.sideBack, 0.15); c.fill();
      c.fillStyle = 'rgba(4,6,20,0.45)';
      for (let k = 0; k < 3; k++) {
        const y = P.dado + 20 + k * 12;
        poly(c, [pt(y, a + 0.02), pt(y, b - 0.02), pt(y + 4, b - 0.02), pt(y + 4, a + 0.02)]); c.fill();
      }
    }
    // dado + skirting light lines
    let p0 = pt(P.dado, 1), p1 = pt(P.dado, SE);
    c.strokeStyle = P.ribLo; c.lineWidth = 6; seg(c, p0[0], p0[1], p1[0], p1[1]);
    c.strokeStyle = P.rib; c.lineWidth = 3; seg(c, p0[0], p0[1] - 1, p1[0], p1[1] - 1);
    p0 = pt(WB - 6, 1); p1 = pt(WB - 6, SE);
    seam(c, p0[0], p0[1], p1[0], p1[1], TEAL, 0.7);
    if (deco) deco(pt, X);
    for (const s of ribs) sideRib(c, P, sd, s);
    // depth shading toward the back corner
    poly(c, [pt(BY0 - 40, 1), pt(WB, 1), pt(WB, 1.12), pt(BY0 - 40, 1.12)]);
    c.fillStyle = lg(c, X(BX0), 0, X(BX0 - 50), 0, [[0, 'rgba(4,6,20,0.35)'], [1, 'rgba(4,6,20,0)']]); c.fill();
  }
  function shell(c, R, P, decoL, decoR) {
    c.fillStyle = lg(c, 0, 0, 0, H, [[0, P.ceil], [0.5, P.side], [1, P.sideLo]]); c.fillRect(0, 0, W, H);
    // ceiling band (mostly under the HUD) with its ribs
    c.fillStyle = lg(c, 0, 0, 0, BY0, [[0, drk(P.ceil, 0.3)], [1, P.ceil]]); c.fillRect(0, 0, W, BY0);
    sideWall(c, R, P, -1, decoL); sideWall(c, R, P, 1, decoR);
    backWallPath(c);
    c.fillStyle = lg(c, 0, BY0, 0, WB, [[0, P.wallTop], [1, P.wallBot]]); c.fill();
  }
  function wallShade(c) { // ambient occlusion where the back wall meets the hull
    c.save(); backWallPath(c); c.clip();
    c.fillStyle = lg(c, BX0, 0, BX0 + 70, 0, [[0, 'rgba(4,6,20,0.4)'], [1, 'rgba(4,6,20,0)']]); c.fillRect(BX0, BY0, 70, WB - BY0);
    c.fillStyle = lg(c, BX1, 0, BX1 - 70, 0, [[0, 'rgba(4,6,20,0.4)'], [1, 'rgba(4,6,20,0)']]); c.fillRect(BX1 - 70, BY0, 70, WB - BY0);
    c.fillStyle = lg(c, 0, BY0, 0, BY0 + 50, [[0, 'rgba(4,6,20,0.45)'], [1, 'rgba(4,6,20,0)']]); c.fillRect(BX0, BY0, BX1 - BX0, 50);
    c.restore();
    backWallPath(c, true); c.strokeStyle = drk(PCUR.ribLo, 0.3); c.lineWidth = 9; c.stroke();
    backWallPath(c, true); c.strokeStyle = PCUR.rib; c.lineWidth = 5; c.stroke();
    backWallPath(c, true); c.strokeStyle = rgba(PCUR.ribHi, 0.8); c.lineWidth = 1.5; c.stroke();
  }
  let PCUR = null;
  // perspective floor: tiles or planks, wall reflection, sheen
  function floor(c, R, P) {
    floorPath(c); c.fillStyle = lg(c, 0, WB, 0, H, [[0, P.floorFar], [0.4, P.floorMid], [1, P.floorNear]]); c.fill();
    c.save(); floorPath(c); c.clip();
    const sRows = []; for (let z = 1; z > 1 / (SMAX + 0.3); z -= P.dz || 0.07) sRows.push(1 / z);
    if (P.planks) {
      const U = P.planks;
      for (let u = -26; u < 26; u++) {
        let s0 = 1, tone = R();
        while (s0 < SMAX + 0.2) {
          const s1 = Math.min(SMAX + 0.3, 1 / (1 / s0 - (0.12 + R() * 0.16)));
          const q = [[VX + u * U * s0, floorY(s0)], [VX + (u + 1) * U * s0, floorY(s0)], [VX + (u + 1) * U * s1, floorY(s1)], [VX + u * U * s1, floorY(s1)]];
          poly(c, q); c.fillStyle = mix(P.wood, P.woodLo, tone * 0.55); c.fill();
          c.strokeStyle = rgba(P.woodHi, 0.12); c.lineWidth = 1;
          for (let k = 0; k < 2; k++) { const f = 0.25 + R() * 0.5; seg(c, q[0][0] + (q[1][0] - q[0][0]) * f, q[0][1], q[3][0] + (q[2][0] - q[3][0]) * (f + (R() - 0.5) * 0.1), q[3][1]); }
          c.strokeStyle = 'rgba(30,16,8,0.55)'; c.lineWidth = 1.2; seg(c, q[0][0], q[0][1], q[1][0], q[1][1]);
          s0 = s1; tone = Math.min(1, Math.max(0, tone + (R() - 0.5) * 0.5));
        }
        c.strokeStyle = 'rgba(30,16,8,0.6)'; c.lineWidth = 1.3; seg(c, VX + u * U, WB, VX + u * U * (SMAX + 0.3), floorY(SMAX + 0.3));
      }
    } else {
      const U = P.tile || 52;
      for (let i = 0; i < sRows.length - 1; i++) {
        const s0 = sRows[i], s1 = sRows[i + 1], y0 = floorY(s0), y1 = floorY(s1);
        for (let u = -12; u < 12; u++) {
          const q = [[VX + u * U * s0, y0], [VX + (u + 1) * U * s0, y0], [VX + (u + 1) * U * s1, y1], [VX + u * U * s1, y1]];
          poly(c, q); c.fillStyle = mix((u + i) % 2 ? P.tileA : P.tileB, P.floorMid, R() * 0.3); c.fill();
          if (P.softTile) { // rounded inset highlight
            const g = 0.12, qi = [quadPt(q, g, g), quadPt(q, 1 - g, g), quadPt(q, 1 - g, 1 - g), quadPt(q, g, 1 - g)];
            poly(c, qi); c.fillStyle = 'rgba(255,255,255,0.05)'; c.fill();
          }
        }
      }
      c.strokeStyle = P.grout; c.lineWidth = 1.2;
      for (let u = -12; u <= 12; u++) seg(c, VX + u * U, WB, VX + u * U * (SMAX + 0.3), floorY(SMAX + 0.3));
      for (const s of sRows) seg(c, 0, floorY(s), W, floorY(s));
    }
    c.restore();
  }
  function reflectFrom(c, src, base, a, len, soften) {
    const k = soften ? (soften > 1.5 ? 0.4 : 0.55) : 1, cv = document.createElement('canvas');
    cv.width = Math.ceil(W * k); cv.height = Math.ceil(H * k);
    const T = cv.getContext('2d'); T.scale(k, k);
    T.save(); T.translate(0, 2 * base); T.scale(1, -1); T.drawImage(src, 0, 0, W, base, 0, 0, W, base); T.restore();
    T.globalCompositeOperation = 'destination-in';
    T.fillStyle = lg(T, 0, base, 0, base + len, [[0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']]); T.fillRect(0, 0, W, H);
    c.save(); floorPath(c); c.clip(); c.globalAlpha = a; c.imageSmoothingEnabled = true; c.drawImage(cv, 0, 0, W, H); c.restore();
  }
  function floorFinish(c, P) {
    c.save(); floorPath(c); c.clip();
    c.fillStyle = lg(c, 0, WB, 0, WB + 22, [[0, 'rgba(4,6,20,0.5)'], [1, 'rgba(4,6,20,0)']]); c.fillRect(0, WB, W, 22);
    // side-wall contact lines
    c.fillStyle = 'rgba(4,6,20,0.35)';
    poly(c, [[0, SIDE_Y], [BX0, WB], [BX0 + 10, WB], [0, SIDE_Y + 26]]); c.fill();
    poly(c, [[W, SIDE_Y], [BX1, WB], [BX1 - 10, WB], [W, SIDE_Y + 26]]); c.fill();
    // front darkening keeps the walk area mid-value, not muddy
    c.fillStyle = lg(c, 0, 470, 0, H, [[0, 'rgba(4,6,20,0)'], [1, 'rgba(4,6,20,' + (P.frontDark || 0.22) + ')']]); c.fillRect(0, 470, W, H - 470);
    c.restore();
    c.strokeStyle = rgba(TEAL, 0.55); c.lineWidth = 1.5; seg(c, BX0, WB + 0.5, BX1, WB + 0.5);
    c.strokeStyle = rgba(TEAL, 0.4); seg(c, 0, SIDE_Y, BX0, WB); seg(c, W, SIDE_Y, BX1, WB);
  }
  // draw a prop group in its own layer, with a soft floor reflection mirrored about its base
  function propLayer(c, base, refl, fn) {
    const L = mk(); fn(L);
    if (refl > 0) reflectFrom(c, L.canvas, base, refl, 70, 1.2);
    c.drawImage(L.canvas, 0, 0);
  }
  // foreground hull ribs in the two top corners (soft focus)
  function fgCorners(c, P) {
    for (const sd of [-1, 1]) {
      const X = (x) => (sd < 0 ? x : W - x);
      c.save(); blur(c, 1.4);
      const cx = X(222), cy = 232, r = 226;
      c.beginPath();
      if (sd < 0) { c.moveTo(-10, cy); c.arc(cx, cy, r, Math.PI, Math.PI * 1.5); c.lineTo(cx, -10); c.lineTo(-10, -10); }
      else { c.moveTo(W + 10, cy); c.arc(cx, cy, r, 0, -Math.PI / 2, true); c.lineTo(cx, -10); c.lineTo(W + 10, -10); }
      c.closePath();
      c.fillStyle = lg(c, X(0), 40, X(90), 120, [[0, '#07081a'], [1, drk(P.side, 0.55)]]); c.fill();
      c.lineCap = 'butt';
      c.beginPath(); if (sd < 0) c.arc(cx, cy, r + 2, Math.PI * 1.02, Math.PI * 1.48); else c.arc(cx, cy, r + 2, -Math.PI * 0.02, -Math.PI * 0.48, true);
      c.strokeStyle = rgba(P.ribHi, 0.55); c.lineWidth = 3; c.stroke();
      c.beginPath(); if (sd < 0) c.arc(cx, cy, r - 1, Math.PI * 1.02, Math.PI * 1.48); else c.arc(cx, cy, r - 1, -Math.PI * 0.02, -Math.PI * 0.48, true);
      c.strokeStyle = rgba(AMB, 0.9); c.lineWidth = 1.5; c.stroke();
      c.strokeStyle = rgba(AMB, 0.18); c.lineWidth = 7; c.stroke();
      c.beginPath(); if (sd < 0) c.arc(cx, cy, r + 16, Math.PI * 1.02, Math.PI * 1.48); else c.arc(cx, cy, r + 16, -Math.PI * 0.02, -Math.PI * 0.48, true);
      c.strokeStyle = 'rgba(255,255,255,0.08)'; c.lineWidth = 2; c.stroke();
      for (let k = 0; k < 6; k++) { // segment bolts
        const a = sd < 0 ? Math.PI * (1.06 + k * 0.075) : -Math.PI * (0.06 + k * 0.075);
        c.fillStyle = 'rgba(255,220,170,0.35)'; circ(c, cx + Math.cos(a) * (r + 9), cy + Math.sin(a) * (r + 9), 1.6); c.fill();
      }
      c.restore(); c.lineCap = 'round';
    }
  }
  function vignette(c, a) {
    c.fillStyle = rg(c, W / 2, H * 0.46, H * 0.45, H * 0.95, [[0, 'rgba(4,5,18,0)'], [1, 'rgba(4,5,18,' + a + ')']]);
    c.fillRect(0, 0, W, H);
  }

  // ================================================================== BRIDGE 舰桥
  const PB = {
    ceil: '#0f1130', side: '#1f2350', sideLo: '#131536', sideBack: '#181b40', sidePanel: '#2b3068', sidePanelLo: '#1f2352',
    wallTop: '#1d2150', wallBot: '#2a2f62', panel: '#30366f', panelLo: '#242957',
    rib: '#d9c9a9', ribHi: '#f8efdc', ribLo: '#8f7f68', dado: 262,
    floorFar: '#2b3264', floorMid: '#384280', floorNear: '#2d3568', tileA: '#354078', tileB: '#2f396f',
    grout: 'rgba(140,235,225,0.13)', tile: 54, dz: 0.075, frontDark: 0.18,
  };
  const WIN = { x: 150, y: 66, w: 660, h: 222, rt: 64, rb: 16 };
  const winPath = (c, g) => { g = g || 0; rr2(c, WIN.x - g, WIN.y - g, WIN.w + 2 * g, WIN.h + 2 * g, WIN.rt + g, WIN.rb + g); };
  const MULL = [370, 590];
  const PLANET = { x: 712, y: 192, r: 92 };

  function planetRing(c, x, y, r, tilt, back) {
    c.save(); c.translate(x, y); c.rotate(tilt);
    const bands = [[1.32, 3, '#f6dcb0', 0.6], [1.43, 7, '#e8b48e', 0.38], [1.56, 2, '#fff6e6', 0.5], [1.68, 10, '#c49ac0', 0.22], [1.84, 2.5, '#f0d4ea', 0.32]];
    for (const [k, w, col, a] of bands) {
      c.strokeStyle = rgba(col, a * (back ? 0.7 : 1)); c.lineWidth = w;
      c.beginPath(); c.ellipse(0, 0, r * k, r * k * 0.24, 0, back ? Math.PI : 0, back ? TAU : Math.PI); c.stroke();
    }
    c.restore();
  }
  function bigPlanet(c, R) {
    const { x, y, r } = PLANET, tilt = -0.3;
    glow(c, x, y, r * 1.6, '#62d8cc', 0.2);
    glow(c, x - r * 0.4, y - r * 0.3, r * 1.3, '#ffc890', 0.1);
    planetRing(c, x, y, r, tilt, true);
    c.save(); circ(c, x, y, r); c.clip();
    c.fillStyle = lg(c, x - r, y - r, x + r, y + r, [[0, '#ffe0b2'], [0.45, '#ee9a78'], [1, '#7a3f6e']]); c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.translate(x, y); c.rotate(tilt);
    const bands = [[-0.86, 0.1, '#fff2d4', 0.5], [-0.62, 0.13, '#c45e6a', 0.35], [-0.42, 0.07, '#ffe6b6', 0.45], [-0.26, 0.17, '#5cb4aa', 0.5],
      [-0.04, 0.06, '#fff6e0', 0.45], [0.12, 0.13, '#d2705e', 0.38], [0.34, 0.09, '#ffe0b8', 0.3], [0.5, 0.16, '#86497a', 0.4], [0.74, 0.1, '#5cb4aa', 0.3]];
    for (const [k, h, col, a] of bands) {
      c.fillStyle = rgba(col, a); c.beginPath();
      for (let i = 0; i <= 24; i++) { const xx = -r + (i * r) / 12; const yy = k * r + Math.sin(i * 1.1 + k * 9) * r * 0.018; if (i) c.lineTo(xx, yy); else c.moveTo(xx, yy); }
      for (let i = 24; i >= 0; i--) { const xx = -r + (i * r) / 12; c.lineTo(xx, (k + h) * r + Math.sin(i * 0.9 + k * 7) * r * 0.02); }
      c.fill();
    }
    c.fillStyle = rgba('#fff4dc', 0.6); ell(c, r * 0.28, -r * 0.18, r * 0.13, r * 0.055); c.fill();
    c.strokeStyle = rgba('#c45e6a', 0.5); c.lineWidth = 1.5; ell(c, r * 0.28, -r * 0.18, r * 0.18, r * 0.08); c.stroke();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.restore();
    c.save(); circ(c, x, y, r); c.clip();
    c.fillStyle = rg(c, x - r * 0.5, y - r * 0.55, r * 0.1, r * 1.55, [[0, 'rgba(255,244,226,0.22)'], [0.45, 'rgba(30,14,50,0)'], [1, 'rgba(10,6,34,0.85)']]);
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore();
    c.strokeStyle = rgba('#fff0d6', 0.55); c.lineWidth = 2; c.beginPath(); c.arc(x, y, r - 1, Math.PI * 1.02, Math.PI * 1.62); c.stroke();
    c.strokeStyle = rgba('#7ef0e0', 0.35); c.lineWidth = 3; c.beginPath(); c.arc(x, y, r + 1.5, Math.PI * 0.95, Math.PI * 1.7); c.stroke();
    c.save(); circ(c, x, y, r); c.clip(); c.translate(x, y); c.rotate(tilt); // ring shadow on the body
    c.strokeStyle = 'rgba(30,10,40,0.28)'; c.lineWidth = 9; c.beginPath(); c.ellipse(0, r * 0.1, r * 1.45, r * 0.3, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    c.restore();
    planetRing(c, x, y, r, tilt, false);
    // a small moon in its ring plane
    const mx = x - r * 1.95, my = y + r * 0.55;
    glow(c, mx, my, 16, '#c8d4ff', 0.25);
    circ(c, mx, my, 8); c.fillStyle = rg(c, mx - 3, my - 3, 1, 9, [[0, '#f0f0ff'], [1, '#7a7aa8']]); c.fill();
  }
  function bridgeSpace(c, R) {
    c.save(); winPath(c); c.clip();
    c.fillStyle = lg(c, 0, WIN.y, 0, WIN.y + WIN.h, [[0, '#05071d'], [0.5, '#0f0e36'], [1, '#24164a']]); c.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
    const neb = [[300, 160, 240, '#6a3cb0', 0.4], [190, 250, 180, '#2a90a2', 0.26], [520, 250, 200, '#c24c7c', 0.22], [740, 110, 210, '#3a4cb8', 0.3], [430, 200, 130, '#e48a6a', 0.12], [620, 270, 140, '#ff9a6a', 0.1]];
    for (const n of neb) glow(c, n[0], n[1], n[2], n[3], n[4]);
    for (let i = 0; i < 90; i++) { // wispy filaments along a diagonal
      const u = R(), x = 150 + u * 560, y = 260 - u * 140 + (R() - 0.5) * 80;
      glow(c, x, y, 14 + R() * 36, pick(R, ['#a070e0', '#f08aa8', '#70c8e0', '#ffb890']), 0.05 + R() * 0.06);
    }
    for (let i = 0; i < 26; i++) { const u = R(); glow(c, 200 + u * 420, 230 - u * 100 + (R() - 0.5) * 30, 10 + R() * 26, '#04051a', 0.3); }
    for (let i = 0; i < 520; i++) {
      const x = WIN.x + R() * WIN.w, y = WIN.y + R() * WIN.h, s = R() < 0.88 ? 0.6 + R() * 0.8 : 1.3 + R() * 0.9;
      c.fillStyle = rgba(pick(R, ['#ffffff', '#cfe0ff', '#ffe9c8', '#ffffff']), 0.25 + R() * 0.75); c.fillRect(x, y, s, s);
    }
    for (let i = 0; i < 12; i++) sparkle(c, WIN.x + 20 + R() * (WIN.w - 40), WIN.y + 30 + R() * (WIN.h - 60), 3 + R() * 4, '#ffffff', 0.6 + R() * 0.4);
    // distant spiral galaxy
    c.save(); c.translate(282, 118); c.rotate(-0.4); c.scale(1, 0.42);
    glow(c, 0, 0, 34, '#ffe6c8', 0.45);
    for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 40; i++) {
      const a = arm * Math.PI + i * 0.16, d = 3 + i * 0.75;
      c.fillStyle = rgba(i % 3 ? '#b8c8ff' : '#ffd8f0', 0.6 - i * 0.012); circ(c, Math.cos(a) * d, Math.sin(a) * d, 1.3); c.fill();
    }
    c.fillStyle = '#fff8e8'; circ(c, 0, 0, 2.6); c.fill();
    c.restore();
    // pale violet moon in the left pane
    const mx = 250, my = 222, mr = 17;
    glow(c, mx, my, 40, '#b8a8ff', 0.25);
    circ(c, mx, my, mr); c.fillStyle = rg(c, mx - 6, my - 6, 2, mr * 1.2, [[0, '#f4eeff'], [0.6, '#a898d8'], [1, '#4a3c7a']]); c.fill();
    c.fillStyle = 'rgba(70,56,120,0.4)'; circ(c, mx + 4, my - 3, 3.5); c.fill(); circ(c, mx - 5, my + 6, 2.5); c.fill(); circ(c, mx + 7, my + 7, 1.8); c.fill();
    // a comet sliding toward the planet
    c.save(); c.translate(548, 128); c.rotate(0.42);
    c.fillStyle = lg(c, -70, 0, 0, 0, [[0, 'rgba(160,240,255,0)'], [1, 'rgba(200,250,255,0.55)']]);
    c.beginPath(); c.moveTo(-70, -1); c.quadraticCurveTo(-30, -4, 0, -2.4); c.lineTo(0, 2.4); c.quadraticCurveTo(-30, 4, -70, 1); c.fill();
    c.restore();
    sparkle(c, 548, 128, 4, '#e8fdff', 0.9);
    bigPlanet(c, R);
    // glass tint + soft reflections
    c.fillStyle = lg(c, 0, WIN.y, 0, WIN.y + WIN.h, [[0, 'rgba(120,200,255,0.05)'], [1, 'rgba(255,180,120,0.06)']]); c.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
    c.fillStyle = 'rgba(255,255,255,0.045)';
    poly(c, [[200, 66], [270, 66], [180, 288], [110, 288]]); c.fill();
    poly(c, [[640, 66], [668, 66], [584, 288], [556, 288]]); c.fill();
    c.restore();
  }
  function mullion(c, x, P) {
    const y0 = WIN.y - 4, y1 = WIN.y + WIN.h + 4, bow = x < VX ? -5 : 5;
    const path = (dx) => { c.beginPath(); c.moveTo(x + dx, y0); c.quadraticCurveTo(x + bow + dx, (y0 + y1) / 2, x + dx, y1); };
    c.lineCap = 'butt';
    path(0); c.strokeStyle = drk(P.ribLo, 0.4); c.lineWidth = 15; c.stroke();
    path(0); c.strokeStyle = P.rib; c.lineWidth = 12; c.stroke();
    path(-3); c.strokeStyle = P.ribHi; c.lineWidth = 3; c.stroke();
    path(3.5); c.strokeStyle = P.ribLo; c.lineWidth = 3; c.stroke();
    c.strokeStyle = rgba(drk(P.ribLo, 0.4), 0.7); c.lineWidth = 1;
    for (let y = y0 + 18; y < y1 - 8; y += 24) { const bx = x + bow * Math.sin(((y - y0) / (y1 - y0)) * Math.PI) * 0.75; seg(c, bx - 6, y, bx + 6, y + 1); }
    for (const y of [y0 + 6, y1 - 6]) { glow(c, x, y, 10, AMB, 0.45); c.fillStyle = AMB2; circ(c, x, y, 2.4); c.fill(); }
    c.lineCap = 'round';
  }
  function bridgeWindow(c, R, P) {
    // outer ribbed frame
    winPath(c, 20); c.fillStyle = drk(P.ribLo, 0.35); c.fill();
    winPath(c, 17); c.fillStyle = lg(c, 0, WIN.y - 17, 0, WIN.y + WIN.h + 17, [[0, P.ribHi], [0.35, P.rib], [1, P.ribLo]]); c.fill();
    winPath(c, 9); c.fillStyle = lg(c, 0, WIN.y - 9, 0, WIN.y + WIN.h + 9, [[0, P.rib], [1, drk(P.ribLo, 0.1)]]); c.fill();
    c.save(); winPath(c, 17); c.clip(); // frame segment grooves
    c.strokeStyle = rgba(drk(P.ribLo, 0.45), 0.55); c.lineWidth = 1.2;
    for (let x = WIN.x + 30; x < WIN.x + WIN.w - 20; x += 34) { seg(c, x, WIN.y - 17, x + 1, WIN.y - 9); seg(c, x, WIN.y + WIN.h + 9, x + 1, WIN.y + WIN.h + 17); }
    for (let y = WIN.y + 60; y < WIN.y + WIN.h; y += 30) { seg(c, WIN.x - 17, y, WIN.x - 9, y); seg(c, WIN.x + WIN.w + 9, y, WIN.x + WIN.w + 17, y); }
    c.restore();
    bridgeSpace(c, R);
    winPath(c, 1.5); c.strokeStyle = rgba(AMB, 0.9); c.lineWidth = 2; c.stroke();
    winPath(c, 4); c.strokeStyle = rgba(AMB, 0.16); c.lineWidth = 7; c.stroke();
    for (const x of MULL) mullion(c, x, P);
  }
  function bridgeSideDeco(pt, X, c, left) {
    // perspective star-chart poster (left) / instrument gauges (right)
    const q = [pt(118, 1.03), pt(118, 1.085), pt(214, 1.085), pt(214, 1.03)];
    poly(c, q); c.fillStyle = left ? '#e9dcc0' : '#2a2f58'; c.fill();
    c.strokeStyle = '#6a5034'; c.lineWidth = 2; c.stroke();
    if (left) {
      const qi = [quadPt(q, 0.12, 0.08), quadPt(q, 0.88, 0.08), quadPt(q, 0.88, 0.92), quadPt(q, 0.12, 0.92)];
      poly(c, qi); c.fillStyle = '#1b2250'; c.fill();
      c.strokeStyle = rgba(AMB2, 0.7); c.lineWidth = 1;
      const st = [[0.3, 0.2], [0.6, 0.32], [0.45, 0.5], [0.7, 0.64], [0.35, 0.78]];
      c.beginPath(); st.forEach((s, i) => { const p = quadPt(qi, s[0], s[1]); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.stroke();
      c.fillStyle = '#fff2c8'; for (const s of st) { const p = quadPt(qi, s[0], s[1]); circ(c, p[0], p[1], 1.4); c.fill(); }
    } else {
      for (let i = 0; i < 3; i++) {
        const p = quadPt(q, 0.5, 0.2 + i * 0.3);
        ell(c, p[0], p[1], 6, 11); c.fillStyle = '#e9dcc0'; c.fill(); c.strokeStyle = '#6a5034'; c.lineWidth = 1.2; c.stroke();
        c.strokeStyle = i === 1 ? '#e0603a' : '#2a2f58'; seg(c, p[0], p[1], p[0] + (i - 1) * 3, p[1] - 7);
      }
    }
  }
  function stationDesk(c, R, P, x0, x1, sd) {
    const cxm = (x0 + x1) / 2, top = 300, base = 348;
    shadow(c, cxm, base + 2, (x1 - x0) * 0.56, 9, 0.55);
    // front body with a soft curve
    c.beginPath(); c.moveTo(x0 + 4, top + 10); c.quadraticCurveTo(cxm, top + 4, x1 - 4, top + 10);
    c.lineTo(x1 - 10, base - 6); c.quadraticCurveTo(cxm, base + 2, x0 + 10, base - 6); c.closePath();
    c.fillStyle = lg(c, 0, top, 0, base, [[0, P.rib], [0.25, lgt(P.rib, 0.1)], [1, drk(P.ribLo, 0.15)]]); c.fill();
    c.strokeStyle = drk(P.ribLo, 0.4); c.lineWidth = 1.5; c.stroke();
    // inset dark panel with lights
    rr(c, x0 + 22, top + 18, x1 - x0 - 44, 20, 8); c.fillStyle = '#141838'; c.fill();
    seam(c, x0 + 30, top + 28, x1 - 30, top + 28, sd < 0 ? AMB : TEAL, 0.7);
    for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(4,6,20,0.35)'; rr(c, x0 + 28 + i * ((x1 - x0 - 56) / 8) - 3, base - 12, 6, 4, 2); c.fill(); }
    // top slab seen from above
    c.beginPath(); c.moveTo(x0, top + 9); c.quadraticCurveTo(cxm, top - 8, x1, top + 9); c.quadraticCurveTo(cxm, top + 4, x0, top + 9); c.closePath();
    c.fillStyle = lg(c, 0, top - 6, 0, top + 9, [[0, P.ribHi], [1, P.rib]]); c.fill();
    c.strokeStyle = drk(P.ribLo, 0.25); c.lineWidth = 1; c.stroke();
    // glowing key rows on the slab
    for (let row = 0; row < 2; row++) for (let i = 0; i < 12; i++) {
      const u = (i + 0.5) / 12, xx = x0 + 26 + u * (x1 - x0 - 52), yy = top - 1 + row * 4 - Math.sin(u * Math.PI) * 6;
      c.fillStyle = (i + row) % 5 === 0 ? AMB : (i + row) % 3 ? rgba(TEAL, 0.8) : '#9aa8d8';
      rr(c, xx - 3, yy, 6, 2.4, 1); c.fill();
    }
    seam(c, x0 + 16, base - 3, x1 - 16, base - 3, sd < 0 ? AMB : TEAL, 0.55);
    // hanging cable bundle under the desk
    cable(c, x0 + 30, base - 6, x0 + 80, base - 6, 7, 3, '#2a2040');
    cable(c, x0 + 46, base - 6, x0 + 104, base - 6, 5, 2.5, '#3a2a50');
  }
  function chairBack(c, x, base, s, col, P) { // crew seat seen from behind, facing the window
    shadow(c, x, base + 1, 44 * s, 9 * s, 0.55);
    c.lineCap = 'round';
    for (let i = 0; i < 5; i++) { // five-spoke foot with casters
      const a = (i / 5) * TAU + 0.31, ex = x + Math.cos(a) * 26 * s, ey = base - 5 * s + Math.sin(a) * 6 * s;
      c.strokeStyle = drk(P.ribLo, 0.35); c.lineWidth = 5 * s; seg(c, x, base - 6 * s, ex, ey);
      c.fillStyle = '#1a1a2e'; circ(c, ex, ey + 2 * s, 2.6 * s); c.fill();
    }
    rr(c, x - 5 * s, base - 34 * s, 10 * s, 30 * s, 4 * s); c.fillStyle = lg(c, x - 5 * s, 0, x + 5 * s, 0, [[0, P.ribLo], [0.45, P.ribHi], [1, P.ribLo]]); c.fill();
    // wide seat cushion + armrests
    rr(c, x - 38 * s, base - 46 * s, 76 * s, 16 * s, 8 * s); c.fillStyle = lg(c, 0, base - 46 * s, 0, base - 30 * s, [[0, lgt(col, 0.2)], [1, drk(col, 0.4)]]); c.fill();
    for (const d of [-1, 1]) {
      rr(c, x + d * 38 * s - 6 * s, base - 62 * s, 12 * s, 26 * s, 6 * s); c.fillStyle = lg(c, 0, base - 62 * s, 0, base - 36 * s, [[0, P.ribHi], [1, P.ribLo]]); c.fill();
      c.fillStyle = rgba(TEAL, 0.9); circ(c, x + d * 38 * s, base - 56 * s, 1.8 * s); c.fill();
    }
    // tapered ivory shell back with a fabric panel
    const shellP = (k) => {
      c.beginPath(); c.moveTo(x - 28 * k * s, base - 42 * s);
      c.bezierCurveTo(x - 36 * k * s, base - 62 * s, x - 38 * k * s, base - 92 * s, x, base - 96 * s + (1 - k) * 8 * s);
      c.bezierCurveTo(x + 38 * k * s, base - 92 * s, x + 36 * k * s, base - 62 * s, x + 28 * k * s, base - 42 * s);
      c.quadraticCurveTo(x, base - 38 * s, x - 28 * k * s, base - 42 * s); c.closePath();
    };
    shellP(1.06); c.fillStyle = drk(P.ribLo, 0.4); c.fill();
    shellP(1); c.fillStyle = lg(c, x - 36 * s, 0, x + 36 * s, 0, [[0, P.ribLo], [0.3, P.ribHi], [0.65, P.rib], [1, P.ribLo]]); c.fill();
    shellP(0.72); c.fillStyle = lg(c, 0, base - 92 * s, 0, base - 42 * s, [[0, lgt(col, 0.22)], [1, drk(col, 0.3)]]); c.fill();
    c.strokeStyle = rgba(drk(col, 0.55), 0.55); c.lineWidth = 1.2;
    for (const d of [-9, 0, 9]) { c.beginPath(); c.moveTo(x + d * s, base - 84 * s); c.quadraticCurveTo(x + d * 1.15 * s, base - 64 * s, x + d * 0.9 * s, base - 46 * s); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(x - 22 * s, base - 76 * s); c.quadraticCurveTo(x - 16 * s, base - 88 * s, x - 4 * s, base - 89 * s); c.stroke();
    c.strokeStyle = rgba(AMB, 0.95); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 25 * s, base - 47 * s); c.quadraticCurveTo(x, base - 43 * s, x + 25 * s, base - 47 * s); c.stroke();
    // headrest
    rr(c, x - 17 * s, base - 110 * s, 34 * s, 15 * s, 7.5 * s); c.fillStyle = lg(c, 0, base - 110 * s, 0, base - 95 * s, [[0, lgt(col, 0.3)], [1, drk(col, 0.25)]]); c.fill();
    c.fillStyle = drk(P.ribLo, 0.3); c.fillRect(x - 6 * s, base - 96 * s, 3 * s, 4 * s); c.fillRect(x + 3 * s, base - 96 * s, 3 * s, 4 * s);
  }
  function chartTable(c, R, P) {
    const x = 480, base = 398, ty = 356;
    shadow(c, x, base + 2, 112, 18, 0.6);
    // plinth
    ell(c, x, base - 4, 72, 13); c.fillStyle = drk(P.ribLo, 0.3); c.fill();
    ell(c, x, base - 7, 70, 12); c.fillStyle = lg(c, 0, base - 19, 0, base + 5, [[0, P.ribHi], [1, P.ribLo]]); c.fill();
    ell(c, x, base - 8, 58, 9); c.strokeStyle = rgba(AMB, 0.85); c.lineWidth = 1.5; c.stroke();
    // organic ribbed stem
    c.beginPath(); c.moveTo(x - 40, base - 10);
    c.bezierCurveTo(x - 20, base - 18, x - 22, ty + 14, x - 56, ty + 4); c.lineTo(x + 56, ty + 4);
    c.bezierCurveTo(x + 22, ty + 14, x + 20, base - 18, x + 40, base - 10); c.closePath();
    c.fillStyle = lg(c, x - 50, 0, x + 50, 0, [[0, P.ribLo], [0.3, P.ribHi], [0.6, P.rib], [1, drk(P.ribLo, 0.2)]]); c.fill();
    c.strokeStyle = rgba(drk(P.ribLo, 0.4), 0.6); c.lineWidth = 1;
    for (const d of [-14, 0, 14]) { c.beginPath(); c.moveTo(x + d * 1.6, ty + 8); c.quadraticCurveTo(x + d * 0.7, ty + 22, x + d * 1.4, base - 12); c.stroke(); }
    for (const d of [-7, 7]) { c.strokeStyle = rgba(TEAL, 0.85); c.lineWidth = 2; c.beginPath(); c.moveTo(x + d * 1.5, ty + 12); c.quadraticCurveTo(x + d * 0.7, ty + 24, x + d * 1.3, base - 14); c.stroke(); }
    // table top: rim + glass chart
    ell(c, x, ty + 7, 110, 25); c.fillStyle = drk(P.ribLo, 0.25); c.fill();
    ell(c, x, ty + 3, 110, 25); c.fillStyle = lg(c, 0, ty - 22, 0, ty + 28, [[0, P.ribHi], [0.5, P.rib], [1, P.ribLo]]); c.fill();
    ell(c, x, ty, 96, 19); c.fillStyle = '#0a1434'; c.fill();
    c.save(); ell(c, x, ty, 96, 19); c.clip();
    c.fillStyle = rg(c, x, ty, 2, 96, [[0, 'rgba(90,232,212,0.55)'], [0.5, 'rgba(40,110,160,0.25)'], [1, 'rgba(10,20,52,0)']]); c.fillRect(x - 96, ty - 20, 192, 40);
    c.strokeStyle = rgba(TEAL, 0.4); c.lineWidth = 1;
    for (const k of [0.3, 0.5, 0.72, 0.92]) { ell(c, x, ty, 96 * k, 19 * k); c.stroke(); }
    c.fillStyle = '#e8fffa';
    for (let i = 0; i < 40; i++) { const a = R() * TAU, d = R(); c.fillRect(x + Math.cos(a) * 92 * d, ty + Math.sin(a) * 18 * d, 1.2, 1.2); }
    c.restore();
    c.strokeStyle = rgba(AMB, 0.9); c.lineWidth = 1.6; ell(c, x, ty, 97, 19.5); c.stroke();
    // petal knobs round the rim
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.3, px = x + Math.cos(a) * 104, py = ty + 3 + Math.sin(a) * 23;
      if (Math.sin(a) < -0.2) continue;
      ell(c, px, py, 5, 3); c.fillStyle = drk(P.ribLo, 0.15); c.fill();
      c.fillStyle = i % 3 ? rgba(TEAL, 0.9) : AMB; circ(c, px, py - 0.6, 1.5); c.fill();
    }
  }
  function bridgeForeground(c, P) {
    for (const sd of [-1, 1]) {
      const X = (x) => (sd < 0 ? x : W - x);
      c.save(); blur(c, 1.2);
      c.beginPath(); c.moveTo(X(-10), 572); c.quadraticCurveTo(X(150), 562, X(268), 586); c.quadraticCurveTo(X(278), 592, X(272), 610); c.lineTo(X(-10), 610); c.closePath();
      c.fillStyle = lg(c, 0, 562, 0, 600, [[0, '#2a2546'], [1, '#0c0c1e']]); c.fill();
      c.beginPath(); c.moveTo(X(-10), 573); c.quadraticCurveTo(X(150), 563, X(268), 587);
      c.strokeStyle = rgba(AMB, 0.85); c.lineWidth = 2; c.stroke(); c.strokeStyle = rgba(AMB, 0.15); c.lineWidth = 7; c.stroke();
      noBlur(c);
      for (let i = 0; i < 5; i++) { const xx = X(40 + i * 34), yy = 584 + i * 1.6; c.fillStyle = i % 2 ? rgba(TEAL, 0.9) : AMB; rr(c, xx - 5, yy, 10, 3, 1.5); c.fill(); glow(c, xx, yy + 1, 8, i % 2 ? TEAL : AMB, 0.3); }
      c.restore();
    }
  }
  function paintBridge(c, rnd) {
    const R = rnd(4101), P = PB; PCUR = P;
    shell(c, R, P, (pt, X) => bridgeSideDeco(pt, X, c, true), (pt, X) => bridgeSideDeco(pt, X, c, false));
    // walls flanking the window: ribs
    wallShade(c);
    bridgeWindow(c, rnd(4102), P);
    for (const x of [BX0 + 12, BX1 - 12]) ribV(c, x, BY0 + 70, WB - 4, 12, P, 250);
    // sill + skirting below the window
    rr(c, 126, 300, 708, 12, 5); c.fillStyle = lg(c, 0, 300, 0, 312, [[0, P.ribHi], [1, P.ribLo]]); c.fill();
    c.fillStyle = lg(c, 0, 312, 0, WB, [[0, '#191c44'], [1, '#22265a']]); c.fillRect(BX0, 312, BX1 - BX0, WB - 312);
    for (let x = 140; x < 830; x += 46) { rr(c, x, 318, 30, 4, 2); c.fillStyle = 'rgba(4,6,20,0.55)'; c.fill(); rr(c, x, 325, 30, 4, 2); c.fill(); }
    seam(c, BX0, 333, BX1, 333, TEAL, 0.65);
    // sill trinkets between the stations
    plushFly(c, 604, 301, 0.9);
    c.fillStyle = '#6a5034'; seg(c, 344, 300, 350, 284); seg(c, 356, 300, 350, 284);
    c.save(); c.translate(350, 282); c.rotate(-0.35); rr(c, -11, -3, 22, 6, 3); c.fillStyle = lg(c, 0, -3, 0, 3, [[0, '#ffe2a8'], [1, '#b8863a']]); c.fill(); c.restore();
    // lanterns hanging in front of the view
    lantern(c, 232, 112, 1, AMB, 40); lantern(c, 728, 112, 1, AMB, 40);
    floor(c, R, P);
    reflectFrom(c, c.canvas, WB, 0.24, 190, 2);
    // planet + window glow on the polished floor
    c.save(); floorPath(c); c.clip();
    glowE(c, 712, 372, 150, 32, '#ffb890', 0.12); glowE(c, 480, 362, 330, 36, '#8a7aff', 0.08);
    c.restore();
    floorFinish(c, P);
    // inlaid command ring around the chart table
    c.save();
    c.strokeStyle = rgba(AMB, 0.22); c.lineWidth = 2; ell(c, 480, 440, 270, 66); c.stroke();
    c.strokeStyle = rgba(TEAL, 0.14); c.lineWidth = 6; ell(c, 480, 440, 252, 61); c.stroke();
    c.strokeStyle = rgba(AMB, 0.18); c.lineWidth = 1.5;
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, ca = Math.cos(a), sa = Math.sin(a); seg(c, 480 + ca * 262, 440 + sa * 64, 480 + ca * 280, 440 + sa * 69); }
    c.restore();
    // stations, chairs and the chart table (each with a floor reflection)
    propLayer(c, 348, 0.2, (L) => {
      stationDesk(L, R, P, 98, 338, -1); stationDesk(L, R, P, 622, 862, 1);
      screen(L, 122, 236, 92, 56, 8, P, R, 'glyph', TEAL);
      screen(L, 230, 230, 96, 62, 8, P, R, 'map', TEAL);
      screen(L, 638, 240, 70, 52, 26, P, R, 'radar', TEAL);
      screen(L, 724, 232, 112, 60, 8, P, R, 'graph', AMB2);
      note(L, 124, 236, 14, 13, -0.2, '#ffe680', R); note(L, 140, 233, 12, 12, 0.15, '#ffb3c8', R);
      note(L, 828, 236, 13, 13, 0.25, '#b8f0d8', R);
      // photo strip + mug + plush on the left desk, thermos + succulent on the right
      L.save(); L.translate(318, 247); L.rotate(0.12); L.fillStyle = '#f2ead8'; L.fillRect(-7, -12, 14, 26); L.fillStyle = '#5a7ac8'; L.fillRect(-5, -10, 10, 9); L.fillStyle = '#e08a6a'; L.fillRect(-5, 1, 10, 9); L.restore();
      mug(L, 312, 300, 1.1, '#e0603a'); plushFly(L, 118, 301, 0.8);
      // the captain's cap resting on the console, headphones on the comms screen
      L.save(); L.translate(160, 299); ell(L, 0, 0, 15, 4); L.fillStyle = '#1e2a4a'; L.fill();
      L.beginPath(); L.moveTo(-11, -1); L.quadraticCurveTo(-10, -14, 1, -14); L.quadraticCurveTo(12, -14, 12, -1); L.closePath(); L.fillStyle = lg(L, 0, -14, 0, 0, [[0, '#f4f0e6'], [1, '#c8c0b0']]); L.fill();
      L.fillStyle = '#2a3a6a'; L.fillRect(-11, -5, 23, 4); L.fillStyle = AMB; circ(L, 1, -8, 2.2); L.fill(); L.restore();
      L.strokeStyle = '#2a2a40'; L.lineWidth = 3; L.beginPath(); L.arc(724, 248, 12, Math.PI * 1.05, Math.PI * 1.95); L.stroke();
      L.fillStyle = '#c4703e'; ell(L, 713, 252, 4, 6); L.fill(); ell(L, 735, 252, 4, 6); L.fill();
      rr(L, 846, 274, 10, 24, 4); L.fillStyle = lg(L, 846, 0, 856, 0, [[0, '#7ab8c8'], [1, '#3a6a80']]); L.fill();
      L.fillStyle = '#a8724a'; rr(L, 628, 290, 16, 10, 3); L.fill();
      for (let i = 0; i < 5; i++) leaf(L, 636, 291, 9, -Math.PI / 2 + (i - 2) * 0.45, 3, '#6ac08a', 'rgba(255,255,255,0.3)');
    });
    propLayer(c, 392, 0.18, (L) => { chairBack(L, 206, 392, 0.68, '#c4703e', P); chairBack(L, 754, 392, 0.68, '#3a8f8c', P); });
    propLayer(c, 398, 0.3, (L) => chartTable(L, R, P));
    soft(c, 0.6, (x) => bridgeForeground(x, P));
    soft(c, 0.6, (x) => fgCorners(x, P));
    vignette(c, 0.4);
  }
  const BR_STARS = [], BR_SCREENS = [[122, 236, 92, 56], [230, 230, 96, 62], [724, 232, 112, 60]];
  function liveBridge(c, t, rnd) {
    if (!BR_STARS.length) { const R = rnd(4199); for (let i = 0; i < 46; i++) BR_STARS.push({ x: R() * WIN.w, y: WIN.y + 4 + R() * (WIN.h - 8), sp: 4 + R() * 14, s: 0.8 + R() * 1.4, ph: R() * TAU }); }
    // drifting stars + twinkles in the window
    c.save(); winPath(c); c.clip();
    for (const s of BR_STARS) {
      const x = WIN.x + ((((s.x - t * s.sp) % WIN.w) + WIN.w) % WIN.w);
      if (Math.abs(x - MULL[0]) < 8 || Math.abs(x - MULL[1]) < 8) continue;
      if (Math.hypot(x - PLANET.x, s.y - PLANET.y) < PLANET.r + 2) continue;
      c.fillStyle = rgba('#ffffff', 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2 + s.ph))); c.fillRect(x, s.y, s.s, s.s);
    }
    const tw = [[214, 92], [452, 228], [668, 82], [792, 132], [320, 266], [560, 96]];
    tw.forEach((p, i) => { const a = 0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.1); if (a > 0.55) sparkle(c, p[0], p[1], 2 + a * 3, '#ffffff', (a - 0.55) * 2); });
    c.restore();
    // star-chart hologram: light cone + rotating wire globe with orbiting worlds
    const hx0 = 480, hy = 240, hr = 54;
    c.fillStyle = lg(c, 0, hy, 0, 352, [[0, rgba(TEAL, 0)], [1, rgba(TEAL, 0.16 + 0.04 * Math.sin(t * 3))]]);
    poly(c, [[hx0 - 72, 352], [hx0 + 72, 352], [hx0 + hr * 0.9, hy + 20], [hx0 - hr * 0.9, hy + 20]]); c.fill();
    glow(c, hx0, hy, hr * 1.5, TEAL, 0.16);
    c.lineWidth = 1;
    c.strokeStyle = rgba(TEAL2, 0.55); circ(c, hx0, hy, hr); c.stroke();
    for (let k = 0; k < 4; k++) { const a = t * 0.5 + (k * Math.PI) / 4; c.strokeStyle = rgba(TEAL2, 0.18 + 0.2 * Math.abs(Math.sin(a))); ell(c, hx0, hy, hr * Math.abs(Math.cos(a)), hr); c.stroke(); }
    c.strokeStyle = rgba(TEAL2, 0.28);
    for (const k of [-0.55, 0, 0.55]) { ell(c, hx0, hy + k * hr, hr * Math.sqrt(1 - k * k), hr * 0.16 * Math.sqrt(1 - k * k)); c.stroke(); }
    const cols = ['#7ee07a', '#6ac0ff', '#ff8a5a', '#ffe06a', '#d8a8ff', '#9ff0e0', '#ffb8e0'];
    for (let i = 0; i < 7; i++) {
      const rx = 20 + i * 7, ry = rx * 0.32, a = t * (0.9 - i * 0.08) + i * 1.7;
      c.strokeStyle = rgba(AMB2, 0.12); ell(c, hx0, hy, rx, ry, -0.25); c.stroke();
      const ca = Math.cos(a) * rx, sa = Math.sin(a) * ry, px = hx0 + ca * Math.cos(-0.25) - sa * Math.sin(-0.25), py = hy + ca * Math.sin(-0.25) + sa * Math.cos(-0.25);
      glow(c, px, py, 7, cols[i], 0.7); c.fillStyle = cols[i]; circ(c, px, py, 2.2); c.fill();
    }
    glow(c, hx0, hy, 20, AMB2, 0.55 + 0.15 * Math.sin(t * 2.3)); c.fillStyle = '#fff8d8'; circ(c, hx0, hy, 4); c.fill();
    // table glass shimmer
    c.save(); ell(c, 480, 356, 96, 19); c.clip();
    const k = (t * 0.35) % 1; c.fillStyle = rgba(TEAL2, 0.16); poly(c, [[384 + k * 260, 336], [404 + k * 260, 336], [374 + k * 260, 376], [354 + k * 260, 376]]); c.fill();
    c.restore();
    // screens: scan bars + radar sweep
    for (const s of BR_SCREENS) { const y = s[1] + ((t * 22 + s[0]) % s[3]); c.fillStyle = rgba(TEAL2, 0.12); c.fillRect(s[0], y, s[2], 3); }
    const rcx = 673, rcy = 266, ra = t * 1.6;
    c.save(); rr(c, 638, 240, 70, 52, 26); c.clip();
    c.fillStyle = rgba(TEAL, 0.25); c.beginPath(); c.moveTo(rcx, rcy); c.arc(rcx, rcy, 30, ra - 0.6, ra); c.closePath(); c.fill();
    c.strokeStyle = rgba(TEAL2, 0.8); c.lineWidth = 1.2; seg(c, rcx, rcy, rcx + Math.cos(ra) * 30, rcy + Math.sin(ra) * 30);
    c.restore();
    // blinking keys / LEDs
    for (let i = 0; i < 12; i++) {
      const on = Math.sin(t * (2 + (i % 3)) + i * 1.9) > 0.55;
      if (!on) continue;
      const left = i < 6, u = ((i % 6) + 0.5) / 6, x0 = left ? 98 : 622, xx = x0 + 26 + u * 188, yy = 299 - Math.sin(u * Math.PI) * 6;
      glow(c, xx, yy + 1, 7, i % 2 ? AMB : TEAL, 0.6);
    }
    // lantern breathing + mug steam
    for (const x of [232, 728]) glow(c, x, 112, 34, AMB2, 0.14 + 0.06 * Math.sin(t * 1.3 + x));
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 1.5;
    for (let i = 0; i < 2; i++) {
      const p = (t * 0.5 + i * 0.5) % 1, y = 286 - p * 16;
      c.globalAlpha = Math.sin(p * Math.PI); c.beginPath(); c.moveTo(310 + i * 4, y + 6); c.quadraticCurveTo(306 + i * 4 + Math.sin(t * 3 + i) * 3, y, 312 + i * 4, y - 6); c.stroke();
    }
    c.globalAlpha = 1;
  }

  // ================================================================== MEDBAY 医疗舱
  const PM = {
    ceil: '#1a2d33', side: '#33585a', sideLo: '#213a3e', sideBack: '#2b4a4d', sidePanel: '#4d7774', sidePanelLo: '#3c6461',
    wallTop: '#3d6463', wallBot: '#4a716d', panel: '#5b8783', panelLo: '#46716d',
    rib: '#efe2c8', ribHi: '#fffaf0', ribLo: '#a69780', dado: 266,
    floorFar: '#698c84', floorMid: '#7a9e94', floorNear: '#678a80', tileA: '#80a499', tileB: '#76998e',
    grout: 'rgba(255,246,226,0.24)', tile: 50, dz: 0.075, softTile: true, frontDark: 0.16,
  };
  const POD = { x: 500, base: 398, dy: 266 };
  function petal(c, bx, by, tx, ty, w, back) {
    const mx = (bx + tx) / 2, my = (by + ty) / 2, dx = tx - bx, dy = ty - by, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    c.beginPath(); c.moveTo(bx - nx * 6, by - ny * 6);
    c.bezierCurveTo(mx - nx * w * 1.1, my - ny * w * 1.1, tx - nx * w * 0.3 - dx * 0.1, ty - ny * w * 0.3 - dy * 0.1, tx, ty);
    c.bezierCurveTo(tx + nx * w * 0.3 - dx * 0.1, ty + ny * w * 0.3 - dy * 0.1, mx + nx * w * 1.1, my + ny * w * 1.1, bx + nx * 6, by + ny * 6);
    c.closePath();
    c.fillStyle = lg(c, bx, by, tx, ty, back ? [[0, '#c98a8a'], [0.5, '#e8c2b4'], [1, '#f6e2d4']] : [[0, '#e6a69c'], [0.45, '#f7dccd'], [1, '#fff6ec']]); c.fill();
    c.strokeStyle = rgba('#8a5a5a', back ? 0.35 : 0.45); c.lineWidth = 1.2; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(mx + nx * w * 0.15, my + ny * w * 0.15, tx - dx * 0.08, ty - dy * 0.08); c.stroke();
    c.strokeStyle = rgba('#ffffff', 0.25); c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(bx - nx * 4, by - ny * 4); c.quadraticCurveTo(mx - nx * w * 0.8, my - ny * w * 0.8, tx - nx * 2, ty - ny * 2); c.stroke();
  }
  function healingPod(c, R, P) {
    const { x, base, dy } = POD;
    // ceiling stem + two curling tendrils feeding the crown
    for (const k of [-1, 1]) {
      const tp = () => { c.beginPath(); c.moveTo(x + k * 26, dy - 108); c.bezierCurveTo(x + k * 70, dy - 120, x + k * 40, dy - 190, x + k * 92, BY0 - 4); };
      tp(); c.strokeStyle = drk(P.ribLo, 0.35); c.lineWidth = 8; c.stroke();
      tp(); c.strokeStyle = P.rib; c.lineWidth = 5.5; c.stroke();
      tp(); c.strokeStyle = rgba(AMB, 0.85); c.lineWidth = 1.4; c.stroke();
      for (let i = 1; i < 4; i++) { const f = i / 4, bx = x + k * (26 + f * 66), by = dy - 108 - f * 100; glow(c, bx, by, 6, AMB2, 0.6); }
    }
    rr(c, x - 7, 44, 14, 130, 6); c.fillStyle = lg(c, x - 7, 0, x + 7, 0, [[0, P.ribLo], [0.4, P.ribHi], [1, P.ribLo]]); c.fill();
    c.strokeStyle = rgba(drk(P.ribLo, 0.4), 0.6); c.lineWidth = 1; for (let y = 60; y < 170; y += 16) seg(c, x - 6, y, x + 6, y + 1);
    shadow(c, x, base + 2, 140, 22, 0.55);
    // dais
    ell(c, x, base - 6, 122, 22); c.fillStyle = drk(P.ribLo, 0.25); c.fill();
    ell(c, x, base - 9, 120, 21); c.fillStyle = lg(c, 0, base - 30, 0, base + 12, [[0, P.ribHi], [1, P.ribLo]]); c.fill();
    ell(c, x, base - 10, 104, 17); c.strokeStyle = rgba(AMB, 0.85); c.lineWidth = 1.8; c.stroke();
    ell(c, x, base - 15, 92, 15); c.fillStyle = lg(c, 0, base - 30, 0, base, [[0, '#fffaf0'], [1, '#d8c8ac']]); c.fill();
    // back petals
    for (const [tx, ty, w] of [[x - 104, 300, 30], [x - 52, 270, 32], [x + 52, 270, 32], [x + 104, 300, 30]]) petal(c, x + (tx - x) * 0.18, base - 24, tx, ty, w, true);
    // glass dome with warm healing light
    const rx = 74, ry = 86;
    glow(c, x, dy, 140, '#ffe0a0', 0.13);
    ell(c, x, dy, rx, ry); c.fillStyle = rg(c, x - 18, dy - 30, 4, ry * 1.1, [[0, 'rgba(255,250,230,0.5)'], [0.4, 'rgba(255,214,160,0.26)'], [0.8, 'rgba(110,210,190,0.3)'], [1, 'rgba(60,150,150,0.5)']]); c.fill();
    c.save(); ell(c, x, dy, rx, ry); c.clip();
    // liquid surface + inner glow orb + swirls
    c.fillStyle = lg(c, 0, dy - 30, 0, dy + ry, [[0, 'rgba(130,240,210,0.3)'], [1, 'rgba(60,180,170,0.5)']]); c.fillRect(x - rx, dy - 30, rx * 2, ry + 40);
    c.strokeStyle = 'rgba(255,255,240,0.7)'; c.lineWidth = 1.5; ell(c, x, dy - 30, rx * 0.96, 8); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.12)'; ell(c, x, dy - 30, rx * 0.96, 8); c.fill();
    glow(c, x, dy + 18, 44, '#fff6d0', 0.55);
    // a soft healing seed of light resting in the liquid
    glow(c, x, dy + 22, 18, '#ffffff', 0.7);
    c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 2;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(x, dy + 20, 30 + i * 12, 9 + i * 3, -0.15 + i * 0.12, 0.3, Math.PI * 1.4); c.stroke(); }
    c.restore();
    ell(c, x, dy, rx, ry); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2.2; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = 5;
    c.beginPath(); c.ellipse(x, dy, rx - 10, ry - 10, 0, Math.PI * 1.08, Math.PI * 1.38); c.stroke();
    c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, dy, rx - 12, ry - 12, 0, Math.PI * 1.45, Math.PI * 1.52); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, dy, rx - 8, ry - 8, 0, -0.5, 0.25); c.stroke();
    // crown cap (lantern-like) holding the dome
    ell(c, x, dy - ry + 4, 40, 12); c.fillStyle = drk(P.ribLo, 0.25); c.fill();
    c.beginPath(); c.moveTo(x - 44, dy - ry + 4); c.quadraticCurveTo(x - 40, dy - ry - 26, x, dy - ry - 30); c.quadraticCurveTo(x + 40, dy - ry - 26, x + 44, dy - ry + 4);
    c.quadraticCurveTo(x, dy - ry + 14, x - 44, dy - ry + 4); c.closePath();
    c.fillStyle = lg(c, x - 44, 0, x + 44, 0, [[0, P.ribLo], [0.35, P.ribHi], [0.7, P.rib], [1, P.ribLo]]); c.fill();
    c.strokeStyle = rgba(drk(P.ribLo, 0.4), 0.6); c.lineWidth = 1;
    for (const d of [-24, -8, 8, 24]) { c.beginPath(); c.moveTo(x + d * 0.4, dy - ry - 28); c.quadraticCurveTo(x + d * 1.1, dy - ry - 16, x + d * 1.5, dy - ry + 6); c.stroke(); }
    c.strokeStyle = rgba(AMB, 0.9); c.lineWidth = 2; c.beginPath(); c.ellipse(x, dy - ry + 4, 41, 9, 0, 0.1, Math.PI - 0.1); c.stroke();
    glow(c, x, dy - ry - 30, 14, AMB, 0.6); c.fillStyle = AMB2; circ(c, x, dy - ry - 31, 3.5); c.fill();
    // front petals overlap the dome's foot
    for (const [tx, ty, w] of [[x - 128, 336, 30], [x - 70, 330, 30], [x + 70, 330, 30], [x + 128, 336, 30], [x, 334, 30]]) petal(c, x + (tx - x) * 0.12, base - 14, tx, ty, w, false);
    // tiny dew lights along the petal tips
    for (const tx of [x - 128, x - 70, x + 70, x + 128]) { glow(c, tx, tx < x ? 336 : 336, 6, AMB2, 0.6); }
  }
  function curtainPanel(c, x0, x1, y0, y1, R, col, gathered) {
    const n = gathered ? 6 : Math.max(5, Math.round((x1 - x0) / 12));
    c.beginPath(); c.moveTo(x0, y0);
    for (let i = 0; i <= n; i++) { const xx = x0 + ((x1 - x0) * i) / n; c.lineTo(xx, y0 + (i % 2) * 2); }
    for (let i = n; i >= 0; i--) { const xx = x0 + ((x1 - x0) * i) / n + (gathered ? 0 : Math.sin(i * 1.7) * 2); c.quadraticCurveTo(xx + 3, y1 + 4 + (i % 2) * 3, xx, y1 + (i % 2) * 2); }
    c.closePath();
    const g = c.createLinearGradient(x0, 0, x1, 0);
    for (let i = 0; i <= n; i++) { g.addColorStop(i / n, i % 2 ? drk(col, 0.16) : lgt(col, 0.18)); }
    c.fillStyle = g; c.fill();
    c.fillStyle = lg(c, 0, y0, 0, y1, [[0, 'rgba(255,255,255,0.12)'], [0.6, 'rgba(255,255,255,0)'], [1, 'rgba(60,20,30,0.18)']]); c.fill();
    c.strokeStyle = rgba(drk(col, 0.4), 0.5); c.lineWidth = 1; c.stroke();
  }
  function heartEmblem(c, x, y, s) {
    c.beginPath(); c.moveTo(x, y + 9 * s);
    c.bezierCurveTo(x - 16 * s, y - 2 * s, x - 9 * s, y - 13 * s, x, y - 5 * s);
    c.bezierCurveTo(x + 9 * s, y - 13 * s, x + 16 * s, y - 2 * s, x, y + 9 * s); c.closePath();
    c.fillStyle = lg(c, 0, y - 12 * s, 0, y + 9 * s, [[0, '#ffb2a8'], [1, '#e8706e']]); c.fill();
    c.strokeStyle = '#7a3a44'; c.lineWidth = 1.3; c.stroke();
    leaf(c, x, y - 5 * s, 9 * s, -1.2, 3 * s, '#7ad08a', 'rgba(255,255,255,0.5)');
    sparkle(c, x + 6 * s, y - 1 * s, 2.5 * s, '#fffbe0', 0.95);
  }
  function bottle(c, x, y, w, h, col, R, glowIt) { // y = bottom
    if (glowIt) glow(c, x, y - h * 0.4, h * 1.1, col, 0.3);
    rr(c, x - w / 2, y - h, w, h, Math.min(w / 2, 5)); c.fillStyle = rgba('#e8fff8', 0.25); c.fill();
    rr(c, x - w / 2 + 1.5, y - h * 0.7, w - 3, h * 0.7 - 1.5, Math.min(w / 2, 4)); c.fillStyle = lg(c, 0, y - h * 0.7, 0, y, [[0, lgt(col, 0.3)], [1, drk(col, 0.15)]]); c.fill();
    rr(c, x - w / 2, y - h, w, h, Math.min(w / 2, 5)); c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 1; c.stroke();
    rr(c, x - w * 0.28, y - h - 5, w * 0.56, 5, 1.5); c.fillStyle = '#8a6040'; c.fill();
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(x - w / 2 + 2, y - h + 3, 1.5, h * 0.6);
    c.fillStyle = '#f4ecd8'; c.fillRect(x - w / 2 + 1, y - h * 0.5, w - 2, h * 0.18);
  }
  function plant(c, x, y, s, R, kind, potCol) { // y = bottom of pot
    potCol = potCol || '#c98a5a';
    shadow(c, x, y, 20 * s, 4 * s, 0.45);
    const lc = ['#3f9a5e', '#5ab874', '#2f7a4e', '#7ad08a'];
    if (kind === 'monstera') {
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i - 4) * 0.32 + (R() - 0.5) * 0.15, len = (40 + R() * 30) * s;
        c.strokeStyle = '#2f6a3e'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(x, y - 14 * s); c.quadraticCurveTo(x + Math.cos(a) * len * 0.3, y - 14 * s + Math.sin(a) * len * 0.7, x + Math.cos(a) * len * 0.8, y - 14 * s + Math.sin(a) * len * 0.8); c.stroke();
        const lx = x + Math.cos(a) * len * 0.8, ly = y - 14 * s + Math.sin(a) * len * 0.8;
        leaf(c, lx, ly, 26 * s, a + (R() - 0.5) * 0.5, 13 * s, lc[i % 4], 'rgba(255,255,255,0.35)');
      }
    } else if (kind === 'fern') {
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i - 4) * 0.36, len = (34 + R() * 16) * s;
        for (let k = 1; k < 8; k++) {
          const f = k / 8, px = x + Math.cos(a) * len * f + Math.cos(a) * f * f * 6, py = y - 12 * s + Math.sin(a) * len * f + f * f * 18 * s;
          leaf(c, px, py, 8 * s * (1 - f * 0.5), a - 1.1, 2.2 * s, lc[(i + k) % 3]);
          leaf(c, px, py, 8 * s * (1 - f * 0.5), a + 1.1, 2.2 * s, lc[(i + k + 1) % 3]);
        }
      }
    } else {
      for (let i = 0; i < 7; i++) leaf(c, x + (i - 3) * 2 * s, y - 12 * s, (26 + R() * 18) * s, -Math.PI / 2 + (i - 3) * 0.22, 4 * s, lc[i % 4], 'rgba(255,255,255,0.3)');
    }
    c.beginPath(); c.moveTo(x - 13 * s, y - 16 * s); c.lineTo(x + 13 * s, y - 16 * s); c.lineTo(x + 10 * s, y); c.lineTo(x - 10 * s, y); c.closePath();
    c.fillStyle = lg(c, x - 13 * s, 0, x + 13 * s, 0, [[0, drk(potCol, 0.2)], [0.35, lgt(potCol, 0.25)], [1, drk(potCol, 0.3)]]); c.fill();
    rr(c, x - 14 * s, y - 19 * s, 28 * s, 5 * s, 2 * s); c.fillStyle = lgt(potCol, 0.15); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x - 6 * s, y - 11 * s, 10 * s, 1.4 * s);
  }
  function medAlcove(c, R, P) {
    const x0 = 128, x1 = 380, y0 = 106;
    rr2(c, x0 - 9, y0 - 9, x1 - x0 + 18, WB - y0 + 9, 66, 0); c.fillStyle = drk(P.ribLo, 0.3); c.fill();
    rr2(c, x0 - 6, y0 - 6, x1 - x0 + 12, WB - y0 + 6, 63, 0); c.fillStyle = lg(c, 0, y0, 0, WB, [[0, P.ribHi], [1, P.ribLo]]); c.fill();
    rr2(c, x0, y0, x1 - x0, WB - y0, 58, 0); c.fillStyle = lg(c, 0, y0, 0, WB, [[0, '#d8c2ae'], [0.55, '#c6ab98'], [1, '#9e8676']]); c.fill();
    c.save(); rr2(c, x0, y0, x1 - x0, WB - y0, 58, 0); c.clip();
    glow(c, 254, 140, 170, '#fff0c8', 0.5);
    // wallpaper of tiny sprigs
    for (let i = 0; i < 50; i++) { const px = x0 + 8 + R() * (x1 - x0 - 16), py = y0 + 10 + R() * 170; leaf(c, px, py, 5, -1.2 + R() * 2.4, 1.6, 'rgba(120,150,110,0.35)'); }
    // inner shadow of the recess
    c.strokeStyle = 'rgba(60,30,30,0.25)'; c.lineWidth = 16; rr2(c, x0, y0, x1 - x0, WB - y0 + 20, 58, 0); c.stroke();
    // cot A (curtained) and cot B (open)
    for (const [cx0, cx1] of [[146, 254], [270, 366]]) {
      rr(c, cx0, 294, cx1 - cx0, 12, 6); c.fillStyle = lg(c, 0, 294, 0, 306, [[0, '#fffdf6'], [1, '#e8dccc']]); c.fill();
      rr(c, cx0 - 4, 304, cx1 - cx0 + 8, 18, 6); c.fillStyle = lg(c, 0, 304, 0, 322, [[0, P.rib], [1, P.ribLo]]); c.fill();
      c.fillStyle = drk(P.ribLo, 0.2); c.fillRect(cx0 + 2, 322, 6, 16); c.fillRect(cx1 - 8, 322, 6, 16);
      rr(c, cx1 - 34, 282, 28, 15, 7); c.fillStyle = lg(c, 0, 282, 0, 297, [[0, '#ffffff'], [1, '#e8dfd6']]); c.fill();
    }
    // cot B: a 星灵 recovering under a blanket, monitor + drip lantern
    shadow(c, 312, 298, 26, 5, 0.3);
    creature(c, 'moss_1a', 312, 300, 46, { noShadow: true });
    c.beginPath(); c.moveTo(272, 300); c.quadraticCurveTo(300, 284, 336, 292); c.quadraticCurveTo(352, 294, 364, 300); c.lineTo(364, 308); c.lineTo(272, 308); c.closePath();
    c.fillStyle = lg(c, 0, 286, 0, 308, [[0, '#9be0c8'], [1, '#5aa894']]); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(276, 302); c.quadraticCurveTo(310, 290, 360, 302); c.stroke(); c.setLineDash([]);
    screen(c, 296, 168, 54, 34, 6, P, R, 'heart', '#7dffb0');
    c.strokeStyle = '#8a7a62'; c.lineWidth = 2.5; seg(c, 264, 338, 264, 178);
    c.lineWidth = 1.5; seg(c, 264, 178, 276, 172);
    glow(c, 278, 190, 26, '#ffb0a0', 0.5);
    ell(c, 278, 190, 8, 11); c.fillStyle = rg(c, 276, 187, 1, 11, [[0, '#fff0e8'], [1, '#ff9a8a']]); c.fill(); c.strokeStyle = 'rgba(120,50,50,0.5)'; c.lineWidth = 1; c.stroke();
    c.strokeStyle = 'rgba(255,200,190,0.7)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(278, 201); c.bezierCurveTo(282, 240, 296, 250, 300, 292); c.stroke();
    c.restore();
    // curtain rail + curtains
    c.strokeStyle = '#b08a4a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x0 + 10, 132); c.quadraticCurveTo((x0 + x1) / 2, 124, x1 - 10, 132); c.stroke();
    c.strokeStyle = 'rgba(255,240,200,0.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0 + 10, 131); c.quadraticCurveTo((x0 + x1) / 2, 123, x1 - 10, 131); c.stroke();
    curtainPanel(c, 140, 262, 132, 330, R, '#f2c2b8', false);
    // back-lit silhouette of a resting 星灵 on the drawn curtain
    soft(c, 0.3, (x) => creature(x, 'gale_1a', 198, 300, 60, { silhouette: true, noShadow: true }), 0.3);
    glow(c, 200, 250, 70, '#fff0d8', 0.18);
    curtainPanel(c, 352, 378, 132, 334, R, '#f2c2b8', true);
    c.fillStyle = '#d8a050'; rr(c, 350, 230, 30, 5, 2); c.fill();
    for (let i = 0; i < 9; i++) { c.fillStyle = '#d4b070'; circ(c, x0 + 16 + i * 28, 130 - Math.sin((i / 8) * Math.PI) * 5, 2.6); c.fill(); }
    // sconce at the alcove crown
    glow(c, 254, 118, 30, AMB, 0.55); ell(c, 254, 118, 12, 6); c.fillStyle = AMB2; c.fill();
  }
  function podHalo(c, P) {
    const x = POD.x, y = 238, r = 116;
    circ(c, x, y, r + 12); c.fillStyle = drk(P.ribLo, 0.3); c.fill();
    circ(c, x, y, r + 9); c.fillStyle = lg(c, 0, y - r, 0, y + r, [[0, P.ribHi], [1, P.ribLo]]); c.fill();
    circ(c, x, y, r); c.fillStyle = rg(c, x, y + 10, 10, r, [[0, '#ffe8c0'], [0.55, '#e6a890'], [1, '#6a8a88']]); c.fill();
    c.save(); circ(c, x, y, r); c.clip();
    for (let i = 0; i < 16; i++) { // sunburst of petal ribs
      const a = (i / 16) * TAU, ca = Math.cos(a), sa = Math.sin(a);
      c.beginPath(); c.moveTo(x + ca * 40, y + sa * 40);
      c.quadraticCurveTo(x + Math.cos(a + 0.12) * 80, y + Math.sin(a + 0.12) * 80, x + ca * r, y + sa * r);
      c.strokeStyle = rgba(P.ribHi, 0.6); c.lineWidth = 5; c.stroke();
      c.strokeStyle = rgba(AMB, 0.5); c.lineWidth = 1.2; c.stroke();
    }
    glow(c, x, y + 10, r, '#fff4d8', 0.5);
    c.restore();
    circ(c, x, y, r); c.strokeStyle = rgba(AMB, 0.9); c.lineWidth = 1.8; c.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.fillStyle = rgba(AMB2, 0.9); circ(c, x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5), 1.8); c.fill(); }
  }
  function nurseStation(c, R, P) {
    // porthole with a pastel nebula
    const ox = 792, oy = 104, or = 36;
    circ(c, ox, oy, or + 11); c.fillStyle = drk(P.ribLo, 0.3); c.fill();
    circ(c, ox, oy, or + 8); c.fillStyle = lg(c, 0, oy - or, 0, oy + or, [[0, P.ribHi], [1, P.ribLo]]); c.fill();
    circ(c, ox, oy, or); c.fillStyle = lg(c, 0, oy - or, 0, oy + or, [[0, '#18204a'], [1, '#3a2a5a']]); c.fill();
    c.save(); circ(c, ox, oy, or); c.clip();
    glow(c, ox - 10, oy + 6, 40, '#f0a0c0', 0.4); glow(c, ox + 14, oy - 10, 30, '#80d8e0', 0.35);
    for (let i = 0; i < 40; i++) { c.fillStyle = rgba('#ffffff', 0.3 + R() * 0.7); c.fillRect(ox - or + R() * or * 2, oy - or + R() * or * 2, 1.2, 1.2); }
    c.fillStyle = 'rgba(255,255,255,0.1)'; poly(c, [[ox - 30, oy - 40], [ox - 14, oy - 40], [ox - 40, oy + 30], [ox - 56, oy + 30]]); c.fill();
    c.restore();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.4; c.fillStyle = drk(P.ribLo, 0.2); circ(c, ox + Math.cos(a) * (or + 4.5), oy + Math.sin(a) * (or + 4.5), 1.8); c.fill(); }
    // plaque with the firefly-heart emblem
    rr(c, 664, 76, 64, 50, 14); c.fillStyle = lg(c, 0, 76, 0, 126, [[0, P.ribHi], [1, P.ribLo]]); c.fill();
    rr(c, 669, 81, 54, 40, 11); c.fillStyle = '#fff8ec'; c.fill();
    heartEmblem(c, 696, 103, 1.15);
    // shelves of remedies
    for (const sy of [168, 218]) {
      rr(c, 644, sy, 200, 7, 3); c.fillStyle = lg(c, 0, sy, 0, sy + 7, [[0, P.ribHi], [1, P.ribLo]]); c.fill();
      c.fillStyle = 'rgba(10,20,20,0.3)'; c.fillRect(648, sy + 7, 192, 4);
    }
    const bc = ['#ff9aa8', '#7dffc8', '#ffd36a', '#a8c8ff', '#ffb08a', '#c8a8ff'];
    let bx = 656;
    while (bx < 836) { const w = 9 + R() * 8, h = 16 + R() * 16; bottle(c, bx + w / 2, 168, w, h, pick(R, bc), R, R() < 0.5); bx += w + 4 + R() * 5; }
    bottle(c, 664, 218, 12, 24, '#7dffc8', R, true); bottle(c, 682, 218, 10, 18, '#ff9aa8', R, true);
    for (let i = 0; i < 3; i++) { rr(c, 700 + i * 13, 200, 11, 18, 5); c.fillStyle = '#fffaf2'; c.fill(); c.strokeStyle = '#d8c8b0'; c.lineWidth = 1; c.stroke(); }
    // plush 星灵 toy on the shelf
    creature(c, 'tide_1a', 770, 218, 30, {});
    plant(c, 822, 218, 0.6, R, 'fern', '#e8d8c0');
    // counter with drawers
    rr(c, 640, 262, 208, 10, 4); c.fillStyle = lg(c, 0, 262, 0, 272, [[0, P.ribHi], [1, P.rib]]); c.fill();
    c.fillStyle = lg(c, 0, 272, 0, WB, [[0, P.rib], [1, drk(P.ribLo, 0.1)]]); c.fillRect(644, 272, 200, WB - 272);
    for (let i = 0; i < 4; i++) {
      rr(c, 650 + i * 49, 278, 44, 26, 6); c.fillStyle = lgt(P.rib, 0.15); c.fill(); c.strokeStyle = rgba(drk(P.ribLo, 0.3), 0.6); c.lineWidth = 1; c.stroke();
      rr(c, 664 + i * 49, 289, 16, 4, 2); c.fillStyle = '#b08a4a'; c.fill();
    }
    seam(c, 648, 312, 840, 312, AMB, 0.6);
    // counter-top: kettle, cups, flowers, monitor
    rr(c, 652, 244, 22, 18, 8); c.fillStyle = lg(c, 652, 0, 674, 0, [[0, '#f0a090'], [1, '#b8605a']]); c.fill();
    c.strokeStyle = '#b8605a'; c.lineWidth = 2; c.beginPath(); c.arc(663, 246, 8, Math.PI, 0); c.stroke();
    mug(c, 686, 262, 1, '#8ad0c0'); mug(c, 700, 262, 1, '#ffd08a');
    rr(c, 740, 244, 12, 18, 4); c.fillStyle = rgba('#d8f4ff', 0.5); c.fill();
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.4; c.strokeStyle = '#5a9a5a'; c.lineWidth = 1; seg(c, 746, 246, 746 + Math.cos(a) * 16, 246 + Math.sin(a) * 16); c.fillStyle = pick(R, ['#ffb0c0', '#fff0a0', '#ffffff']); circ(c, 746 + Math.cos(a) * 17, 246 + Math.sin(a) * 17, 3.2); c.fill(); }
    c.strokeStyle = '#8a7a62'; c.lineWidth = 3; seg(c, 806, 262, 806, 252);
    screen(c, 774, 216, 66, 34, 6, P, R, 'heart', '#7dffb0');
  }
  function medForeground(c, R) {
    c.save(); blur(c, 2);
    const lc = ['#1f4a34', '#2a5e42', '#173a2a'];
    for (let i = 0; i < 7; i++) leaf(c, -10 + i * 6, 600, 70 + i * 10, -0.25 - i * 0.2, 18, lc[i % 3], 'rgba(255,255,255,0.08)');
    for (let i = 0; i < 4; i++) leaf(c, 0, 470 + i * 26, 56, -0.3 + i * 0.25, 13, lc[(i + 1) % 3]);
    // linen trolley in the right corner: ivory shelf, folded towels, a basket of glow-berries
    rr(c, 744, 574, 240, 40, 14); c.fillStyle = lg(c, 0, 574, 0, 610, [[0, '#f4e8d0'], [1, '#9a8a72']]); c.fill();
    c.strokeStyle = rgba(AMB, 0.8); c.lineWidth = 2; seg(c, 756, 577, 970, 577);
    const tw = ['#f2c2b8', '#bfe6da', '#fff4e4', '#f6d6a8'];
    for (let i = 0; i < 4; i++) {
      const ty = 562 - i * 11, tx = 884 + (i % 2) * 4;
      rr(c, tx, ty, 74, 12, 6); c.fillStyle = lg(c, 0, ty, 0, ty + 12, [[0, lgt(tw[i], 0.3)], [1, drk(tw[i], 0.12)]]); c.fill();
      c.strokeStyle = rgba(drk(tw[i], 0.35), 0.8); c.lineWidth = 1; seg(c, tx + 8, ty + 6, tx + 66, ty + 6);
    }
    c.restore();
    c.save(); blur(c, 1);
    ell(c, 800, 576, 30, 8); c.fillStyle = '#a8784a'; c.fill();
    for (let i = 0; i < 7; i++) { const bx = 780 + i * 7, by = 570 - (i % 3) * 3; glow(c, bx, by, 8, '#ff9ab0', 0.45); c.fillStyle = i % 2 ? '#ff8aa8' : '#ffc0d0'; circ(c, bx, by, 3.6); c.fill(); }
    c.beginPath(); c.moveTo(770, 576); c.quadraticCurveTo(800, 592, 830, 576); c.lineTo(826, 592); c.quadraticCurveTo(800, 604, 774, 592); c.closePath(); c.fillStyle = '#c8965e'; c.fill();
    c.strokeStyle = 'rgba(90,50,20,0.5)'; c.lineWidth = 1; for (let i = 0; i < 6; i++) seg(c, 776 + i * 9, 580, 778 + i * 9, 596);
    c.restore();
  }
  function paintMedbay(c, rnd) {
    const R = rnd(5201), P = PM; PCUR = P;
    const sidePort = (pt, X) => {
      const p = pt(150, 1.05); ell(c, p[0] + (X(0) === 0 ? -14 : 14), p[1], 15, 30); c.fillStyle = drk(P.ribLo, 0.2); c.fill();
      ell(c, p[0] + (X(0) === 0 ? -14 : 14), p[1], 11, 25); c.fillStyle = lg(c, 0, p[1] - 25, 0, p[1] + 25, [[0, '#1a2050'], [1, '#4a3060']]); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 6; i++) c.fillRect(p[0] + (X(0) === 0 ? -14 : 14) + (R() - 0.5) * 14, p[1] + (R() - 0.5) * 36, 1.2, 1.2);
    };
    shell(c, R, P, sidePort, sidePort);
    // quilted back wall bays + dado + wainscot
    const bays = [[BX0 + 6, 386], [614, BX1 - 6]];
    for (const [a, b] of bays) quilt(c, [[a, BY0 + 14], [b, BY0 + 14], [b, P.dado - 6], [a, P.dado - 6]], Math.round((b - a) / 34), 6, P, 0.02);
    c.fillStyle = lg(c, 0, P.dado, 0, WB, [[0, '#3e6663'], [1, '#33575a']]); c.fillRect(BX0, P.dado, BX1 - BX0, WB - P.dado);
    for (let x = BX0 + 14; x < BX1; x += 26) { c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(x, P.dado + 10, 2, WB - P.dado - 18); c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(x + 2, P.dado + 10, 2, WB - P.dado - 18); }
    rr(c, BX0, P.dado - 6, BX1 - BX0, 10, 4); c.fillStyle = lg(c, 0, P.dado - 6, 0, P.dado + 4, [[0, P.ribHi], [1, P.ribLo]]); c.fill();
    seam(c, BX0 + 4, P.dado + 6, BX1 - 4, P.dado + 6, AMB, 0.5);
    seam(c, BX0, 333, BX1, 333, TEAL, 0.5);
    wallShade(c);
    ribV(c, 393, BY0 + 10, WB - 2, 13, P, 300); ribV(c, 607, BY0 + 10, WB - 2, 13, P, 300);
    podHalo(c, P);
    medAlcove(c, R, P);
    // a get-well drawing pinned above the alcove
    c.save(); c.translate(334, 80); c.rotate(0.06);
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-17, -12, 36, 28); c.fillStyle = '#fffaf0'; c.fillRect(-19, -14, 36, 28);
    c.strokeStyle = '#e8706e'; c.lineWidth = 1.4; ell(c, -4, 3, 8, 6); c.stroke(); seg(c, -9, -1, -12, -7); seg(c, 0, -2, 3, -8);
    c.fillStyle = '#e8706e'; circ(c, -7, 2, 1); c.fill(); circ(c, -2, 2, 1); c.fill();
    c.strokeStyle = '#7ad08a'; c.beginPath(); c.moveTo(6, 8); c.quadraticCurveTo(10, 0, 13, -6); c.stroke();
    c.fillStyle = '#ffd36a'; sparkle(c, 10, -8, 3, '#ffc040', 1);
    c.fillStyle = '#50a0e8'; circ(c, -1, -13, 2.2); c.fill();
    c.restore();
    nurseStation(c, R, P);
    // hanging fern basket + lanterns
    c.strokeStyle = '#6a5034'; c.lineWidth = 1.2; seg(c, 640, 42, 632, 78); seg(c, 640, 42, 648, 78);
    plant(c, 640, 92, 0.8, R, 'fern', '#c8a070');
    lantern(c, 186, 74, 0.85, AMB, 42); lantern(c, 840, 230, 0.75, '#ffc8a0', null);
    floor(c, R, P);
    reflectFrom(c, c.canvas, WB, 0.13, 150, 2);
    c.save(); floorPath(c); c.clip();
    glowE(c, POD.x, 410, 230, 60, '#ffe6b0', 0.28);
    // petal mosaic ring on the floor around the dais
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU, px = POD.x + Math.cos(a) * 176, py = 420 + Math.sin(a) * 44;
      c.save(); c.translate(px, py); c.scale(1, 0.26); c.rotate(a + Math.PI / 2);
      c.beginPath(); c.moveTo(0, -16); c.quadraticCurveTo(10, 0, 0, 16); c.quadraticCurveTo(-10, 0, 0, -16); c.fillStyle = 'rgba(255,240,220,0.16)'; c.fill(); c.restore();
    }
    c.restore();
    floorFinish(c, P);
    propLayer(c, 352, 0.15, (L) => plant(L, 624, 352, 1.35, R, 'monstera', '#e8d2b0'));
    propLayer(c, POD.base, 0.22, (L) => healingPod(L, R, P));
    soft(c, 0.45, (x) => medForeground(x, R));
    soft(c, 0.6, (x) => fgCorners(x, P));
    vignette(c, 0.32);
  }
  const MB = { bub: [], motes: [] };
  function liveMedbay(c, t, rnd) {
    if (!MB.bub.length) {
      const R = rnd(5299);
      for (let i = 0; i < 18; i++) MB.bub.push({ dx: (R() - 0.5) * 100, sp: 10 + R() * 18, ph: R() * 200, r: 1.5 + R() * 3 });
      for (let i = 0; i < 14; i++) MB.motes.push({ x: 120 + R() * 740, y: 80 + R() * 250, sp: 4 + R() * 8, ph: R() * TAU });
    }
    const { x, dy } = POD;
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.6);
    glow(c, x, dy + 10, 120, '#fff0c0', 0.05 + 0.05 * pulse);
    c.save(); ell(c, x, dy, 72, 84); c.clip();
    glow(c, x, dy + 18, 40, '#fffbe0', 0.25 + 0.2 * pulse);
    for (const b of MB.bub) {
      const y = dy + 80 - ((t * b.sp + b.ph) % 140), bx = x + b.dx * (0.6 + 0.4 * ((y - dy + 80) / 160)) + Math.sin(t * 2 + b.ph) * 3;
      if (y < dy - 30) continue;
      c.strokeStyle = 'rgba(255,255,250,0.75)'; c.lineWidth = 1; circ(c, bx, y, b.r); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.6)'; circ(c, bx - b.r * 0.35, y - b.r * 0.35, b.r * 0.3); c.fill();
    }
    c.strokeStyle = rgba('#ffffff', 0.35 + 0.2 * Math.sin(t * 2)); c.lineWidth = 1.5; ell(c, x, dy - 30 + Math.sin(t * 1.4) * 1.5, 70, 7.5); c.stroke();
    c.restore();
    // heart monitors
    for (const s of [[296, 168, 54, 34], [774, 216, 66, 34]]) {
      c.save(); rr(c, s[0], s[1], s[2], s[3], 6); c.clip();
      const k = (t * 40) % (s[2] + 30), hx0 = s[0] + k - 15, b = s[1] + s[3] * 0.58;
      c.strokeStyle = '#d8ffe8'; c.lineWidth = 2; c.beginPath(); c.moveTo(hx0 - 10, b); c.lineTo(hx0 - 4, b); c.lineTo(hx0, b - s[3] * 0.36); c.lineTo(hx0 + 4, b + s[3] * 0.18); c.lineTo(hx0 + 8, b); c.stroke();
      glow(c, hx0, b - 4, 10, '#7dffb0', 0.5);
      c.restore();
    }
    // floating pollen sparkles
    for (const m of MB.motes) {
      const mx = m.x + Math.sin(t * 0.4 + m.ph) * 20, my = m.y - ((t * m.sp) % 60) + Math.cos(t * 0.7 + m.ph) * 6, a = 0.5 + 0.5 * Math.sin(t * 2 + m.ph);
      glow(c, mx, my, 6, '#fff2b0', 0.3 * a); c.fillStyle = rgba('#fffbe0', 0.8 * a); circ(c, mx, my, 1.2); c.fill();
    }
    // drip lantern + petal tips + sconce breathing
    const d = (t * 0.8) % 1; c.fillStyle = rgba('#ffc0b0', Math.sin(d * Math.PI)); circ(c, 278 + d * 4, 204 + d * 40, 1.6); c.fill();
    for (const tx of [372, 430, 570, 628]) glow(c, tx, 336, 9, AMB2, 0.3 + 0.3 * Math.sin(t * 2 + tx));
    glow(c, 254, 118, 26, AMB, 0.15 + 0.1 * pulse);
    glow(c, 500, POD.dy - 117, 14, AMB2, 0.3 + 0.3 * pulse);
  }

  // ================================================================== LAB 研究室
  const PL = {
    ceil: '#0e1b1e', side: '#1d3434', sideLo: '#112224', sideBack: '#162a2b', sidePanel: '#25433f', sidePanelLo: '#1b3330',
    wallTop: '#1c3634', wallBot: '#274542', panel: '#2a4a46', panelLo: '#203c39',
    rib: '#dcc8a2', ribHi: '#f8edd4', ribLo: '#8e7a5c', dado: 254,
    planks: 24, wood: '#8a5d3b', woodLo: '#6b442a', woodHi: '#c08a5a',
    floorFar: '#6a4930', floorMid: '#7b5537', floorNear: '#68462d', frontDark: 0.2,
  };
  const CELLS = [
    { id: 'moss_1a', bg: ['#4a9a52', '#163a22'], acc: '#b8ff9a', kind: 'moss' },
    { id: 'tide_1a', bg: ['#3a8ad0', '#0f3466'], acc: '#a8e8ff', kind: 'tide' },
    { id: 'flame_1a', bg: ['#d0663a', '#4a1814'], acc: '#ffc080', kind: 'flame' },
    { id: 'bolt_1a', bg: ['#d0b030', '#4a3a0e'], acc: '#fff4a0', kind: 'bolt' },
    { id: 'gale_1a', bg: ['#8ad0d8', '#2a6078'], acc: '#f0fffa', kind: 'gale' },
    { id: 'star_1a', bg: ['#7a52c0', '#1a1046'], acc: '#e8d0ff', kind: 'star' },
  ];
  const CAB = { x0: 250, x1: 470, y0: 92, cw: 62, ch: 90, gx: 10, top: 122 };
  const cellRect = (i) => { const col = i % 3, row = Math.floor(i / 3); return [CAB.x0 + 14 + col * (CAB.cw + CAB.gx), CAB.top + row * (CAB.ch + 12), CAB.cw, CAB.ch]; };
  const CODEX = { x0: 540, x1: 700, y0: 100, sx: 554, sy: 116, sw: 132, sh: 176 };
  function habitatCell(c, R, P, i) {
    const [x, y, w, h] = cellRect(i), cd = CELLS[i];
    rr2(c, x - 3, y - 3, w + 6, h + 6, 31, 6); c.fillStyle = drk(P.ribLo, 0.35); c.fill();
    rr2(c, x, y, w, h, 28, 4); c.fillStyle = lg(c, 0, y, 0, y + h, [[0, cd.bg[0]], [1, cd.bg[1]]]); c.fill();
    c.save(); rr2(c, x, y, w, h, 28, 4); c.clip();
    glow(c, x + w / 2, y + h * 0.45, w, cd.acc, 0.3);
    const gy = y + h - 16;
    if (cd.kind === 'moss') {
      c.fillStyle = '#2f6a36'; ell(c, x + w / 2, gy + 14, w * 0.8, 16); c.fill();
      for (let k = 0; k < 10; k++) leaf(c, x + 4 + R() * (w - 8), gy + 4, 8 + R() * 8, -Math.PI / 2 + (R() - 0.5) * 0.8, 2, '#7ad06a');
      c.fillStyle = '#ffd0a0'; rr(c, x + 8, gy - 8, 3, 10, 1); c.fill(); c.fillStyle = '#e8705a'; ell(c, x + 9.5, gy - 8, 6, 3.5); c.fill();
    } else if (cd.kind === 'tide') {
      c.fillStyle = 'rgba(160,230,255,0.25)'; c.fillRect(x, y + 26, w, h);
      c.strokeStyle = 'rgba(220,250,255,0.6)'; c.lineWidth = 1; seg(c, x, y + 26, x + w, y + 26);
      c.fillStyle = '#d8c090'; ell(c, x + w / 2, gy + 14, w * 0.8, 14); c.fill();
      for (let k = 0; k < 3; k++) { c.strokeStyle = '#3aa880'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 8 + k * 22, gy + 6); c.quadraticCurveTo(x + 2 + k * 22, gy - 14, x + 10 + k * 22, gy - 26); c.stroke(); }
    } else if (cd.kind === 'flame') {
      c.fillStyle = '#3a1a16'; ell(c, x + w / 2, gy + 14, w * 0.8, 14); c.fill();
      for (let k = 0; k < 4; k++) { const rx = x + 6 + k * 16; poly(c, [[rx, gy + 6], [rx + 6, gy - 8 - (k % 2) * 6], [rx + 13, gy + 6]]); c.fillStyle = '#5a2a22'; c.fill(); c.strokeStyle = 'rgba(255,140,60,0.8)'; c.lineWidth = 1; seg(c, rx + 4, gy + 2, rx + 7, gy - 4); }
      glow(c, x + w / 2, gy + 6, 26, '#ff8a3a', 0.4);
    } else if (cd.kind === 'bolt') {
      c.fillStyle = '#3a3420'; ell(c, x + w / 2, gy + 14, w * 0.8, 14); c.fill();
      c.strokeStyle = '#c0a050'; c.lineWidth = 2; for (let k = 0; k < 4; k++) { ell(c, x + 12, gy - 6 - k * 6, 5, 2); c.stroke(); }
      c.strokeStyle = rgba('#fff4a0', 0.8); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + 12, y + 30); c.lineTo(x + 18, y + 40); c.lineTo(x + 13, y + 44); c.lineTo(x + 20, y + 54); c.stroke();
    } else if (cd.kind === 'gale') {
      for (let k = 0; k < 3; k++) { const cx = x + 10 + k * 22, cy = gy + 6 - (k % 2) * 6; c.fillStyle = 'rgba(255,255,255,0.75)'; circ(c, cx, cy, 9); c.fill(); circ(c, cx + 8, cy + 2, 7); c.fill(); }
      c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1; c.beginPath(); c.arc(x + w * 0.7, y + 36, 8, 0, Math.PI * 1.5); c.stroke();
    } else {
      c.fillStyle = '#2a1c50'; ell(c, x + w / 2, gy + 14, w * 0.8, 14); c.fill();
      for (let k = 0; k < 14; k++) { c.fillStyle = rgba('#ffffff', 0.4 + R() * 0.6); c.fillRect(x + R() * w, y + R() * h * 0.7, 1.2, 1.2); }
      for (let k = 0; k < 3; k++) { const cx = x + 10 + k * 20; poly(c, [[cx, gy + 6], [cx + 4, gy - 12 - k * 3], [cx + 8, gy + 6]]); c.fillStyle = '#c8a8ff'; c.fill(); }
    }
    creature(c, cd.id, x + w / 2 + 3, gy + 6, 40, {});
    c.fillStyle = 'rgba(255,255,255,0.12)'; poly(c, [[x + 6, y], [x + 18, y], [x + 8, y + h], [x - 4, y + h]]); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(x + w - 10, y + 20, 3, h - 30);
    c.restore();
    rr2(c, x, y, w, h, 28, 4); c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 1.2; c.stroke();
    // name plate (abstract glyphs) + status light
    rr(c, x + 8, y + h + 2, w - 16, 7, 3); c.fillStyle = '#2a2018'; c.fill();
    glyphs(c, x + 12, y + h + 5.5, w - 30, 1, 0, '#ffe0a0', R, 0.7, 1);
    c.fillStyle = cd.acc; circ(c, x + w - 13, y + h + 5.5, 2); c.fill();
  }
  function habitatCabinet(c, R, P) {
    const { x0, x1, y0 } = CAB;
    shadow(c, (x0 + x1) / 2, WB + 2, 130, 10, 0.5);
    rr2(c, x0 - 4, y0 - 4, x1 - x0 + 8, WB - y0 + 2, 54, 6); c.fillStyle = drk(P.ribLo, 0.4); c.fill();
    rr2(c, x0, y0, x1 - x0, WB - y0 - 2, 50, 4); c.fillStyle = lg(c, x0, 0, x1, 0, [[0, P.ribLo], [0.18, P.rib], [0.5, P.ribHi], [0.82, P.rib], [1, P.ribLo]]); c.fill();
    c.strokeStyle = rgba(AMB, 0.85); c.lineWidth = 1.5; rr2(c, x0 + 6, y0 + 6, x1 - x0 - 12, WB - y0 - 14, 44, 3); c.stroke();
    // crest: capsule emblem
    const ex = (x0 + x1) / 2, ey = y0 + 15;
    glow(c, ex, ey, 18, AMB, 0.5);
    c.strokeStyle = INK; c.lineWidth = 1.2; circ(c, ex, ey - 10.5, 2.2); c.stroke();
    rr(c, ex - 5, ey - 8, 10, 16, 4); c.fillStyle = '#d8fff4'; c.fill(); c.stroke(); // our lantern capsule: glass, a light inside, two caps
    c.fillStyle = '#ffc84a'; ell(c, ex, ey, 2.4, 3.6); c.fill();
    c.fillStyle = TEAL; rr(c, ex - 6, ey - 9, 12, 4, 1.5); c.fill(); c.stroke(); rr(c, ex - 6, ey + 5, 12, 4, 1.5); c.fill(); c.stroke();
    for (let i = 0; i < 6; i++) habitatCell(c, R, P, i);
    // base drawers
    for (let i = 0; i < 3; i++) { rr(c, x0 + 18 + i * 64, 318, 56, 12, 4); c.fillStyle = lgt(P.ribLo, 0.15); c.fill(); rr(c, x0 + 38 + i * 64, 322, 16, 3, 1.5); c.fillStyle = '#6a5034'; c.fill(); }
    // stickers
    c.save(); c.translate(x1 - 10, 300); c.rotate(0.3); plushFly(c, 0, 6, 0.45); c.restore();
  }
  function storageDock(c, R, P) { // low terminal in front of the cabinet (hotspot x 360)
    const x = 360, base = 392, top = 352;
    shadow(c, x, base + 2, 84, 13, 0.55);
    c.beginPath(); c.moveTo(x - 62, base - 4); c.lineTo(x - 54, top + 8); c.quadraticCurveTo(x, top - 2, x + 54, top + 8); c.lineTo(x + 62, base - 4); c.quadraticCurveTo(x, base + 4, x - 62, base - 4); c.closePath();
    c.fillStyle = lg(c, 0, top, 0, base, [[0, P.ribHi], [0.4, P.rib], [1, P.ribLo]]); c.fill();
    c.strokeStyle = drk(P.ribLo, 0.4); c.lineWidth = 1.2; c.stroke();
    c.beginPath(); c.moveTo(x - 50, top + 12); c.quadraticCurveTo(x, top + 3, x + 50, top + 12); c.lineTo(x + 46, top + 22); c.quadraticCurveTo(x, top + 14, x - 46, top + 22); c.closePath();
    c.fillStyle = '#132a30'; c.fill();
    for (let i = 0; i < 7; i++) { const u = (i + 0.5) / 7; c.fillStyle = i % 3 ? rgba(TEAL, 0.85) : AMB; rr(c, x - 44 + u * 88 - 4, top + 13 + Math.abs(u - 0.5) * 6, 8, 3, 1.5); c.fill(); }
    seam(c, x - 50, base - 12, x + 50, base - 12, TEAL, 0.6);
    // capsule tubes from the dock up into the cabinet
    cable(c, x - 40, top + 6, x - 70, 332, -4, 4, '#4a3a2a'); cable(c, x + 40, top + 6, x + 70, 332, -4, 4, '#4a3a2a');
  }
  function codexTerminal(c, R, P) {
    const { x0, x1, y0, sx, sy, sw, sh } = CODEX, cx = (x0 + x1) / 2;
    shadow(c, cx, WB + 2, 100, 9, 0.5);
    // ornate arched frame
    rr2(c, x0 - 5, y0 - 5, x1 - x0 + 10, 222, 70, 18); c.fillStyle = drk(P.ribLo, 0.4); c.fill();
    rr2(c, x0, y0, x1 - x0, 212, 66, 16); c.fillStyle = lg(c, x0, 0, x1, 0, [[0, P.ribLo], [0.2, P.rib], [0.5, P.ribHi], [0.8, P.rib], [1, P.ribLo]]); c.fill();
    c.strokeStyle = rgba(drk(P.ribLo, 0.4), 0.5); c.lineWidth = 1;
    for (let k = 0; k < 9; k++) { const a = Math.PI * (1.08 + k * 0.105); seg(c, cx + Math.cos(a) * 64, y0 + 66 + Math.sin(a) * 60, cx + Math.cos(a) * 76, y0 + 66 + Math.sin(a) * 70); }
    rr2(c, sx - 3, sy - 3, sw + 6, sh + 6, 56, 10); c.fillStyle = '#081418'; c.fill();
    rr2(c, sx, sy, sw, sh, 53, 8); c.fillStyle = lg(c, 0, sy, 0, sy + sh, [[0, '#06202a'], [1, '#0c3440']]); c.fill();
    c.save(); rr2(c, sx, sy, sw, sh, 53, 8); c.clip();
    glow(c, cx, sy + sh * 0.6, sw, TEAL, 0.28);
    c.strokeStyle = rgba(TEAL, 0.1); c.lineWidth = 1;
    for (let gx = sx + 6; gx < sx + sw; gx += 11) seg(c, gx, sy, gx, sy + sh);
    for (let gy = sy + 4; gy < sy + sh; gy += 11) seg(c, sx, gy, sx + sw, gy);
    // data columns + element dots
    glyphs(c, sx + 8, sy + 60, 26, 10, 7, TEAL2, R, 0.55, 1.2);
    glyphs(c, sx + sw - 34, sy + 60, 26, 10, 7, TEAL2, R, 0.55, 1.2);
    const ec = ['#7ee07a', '#6ac0ff', '#ff8a5a', '#ffe06a', '#c8a070', '#9ff0e0', '#d8a8ff'];
    ec.forEach((col, i) => { const a = Math.PI * (1.2 + i * 0.1); glow(c, cx + Math.cos(a) * 50, sy + 56 + Math.sin(a) * 36, 6, col, 0.6); c.fillStyle = col; circ(c, cx + Math.cos(a) * 50, sy + 56 + Math.sin(a) * 36, 2.6); c.fill(); });
    // evolution strip: three growing silhouettes
    for (let i = 0; i < 3; i++) { c.fillStyle = rgba(TEAL2, 0.35 + i * 0.15); const s = 4 + i * 2.2, bx = sx + 34 + i * 30, by = sy + sh - 14; ell(c, bx, by - s, s, s); c.fill(); if (i < 2) { c.strokeStyle = rgba(AMB2, 0.7); c.lineWidth = 1.2; seg(c, bx + s + 3, by - s, bx + s + 9, by - s); } }
    c.fillStyle = rgba(AMB, 0.7); rr(c, sx + sw - 46, sy + sh - 20, 34, 5, 2.5); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.15)'; for (let yy = sy; yy < sy + sh; yy += 3) c.fillRect(sx, yy, sw, 1);
    c.fillStyle = 'rgba(255,255,255,0.05)'; poly(c, [[sx + 10, sy], [sx + 50, sy], [sx + 20, sy + sh], [sx - 20, sy + sh]]); c.fill();
    c.restore();
    rr2(c, sx, sy, sw, sh, 53, 8); c.strokeStyle = rgba(TEAL, 0.6); c.lineWidth = 1.2; c.stroke();
    // holo emitter ring at the screen base
    ell(c, cx, sy + sh - 22, 34, 6); c.strokeStyle = rgba(TEAL2, 0.6); c.lineWidth = 1.5; c.stroke();
    // crest lamp
    glow(c, cx, y0 + 6, 16, AMB, 0.6); ell(c, cx, y0 + 6, 9, 5); c.fillStyle = AMB2; c.fill();
  }
  function codexPedestal(c, R, P) { // console under the codex screen (hotspot x 620)
    const cx = (CODEX.x0 + CODEX.x1) / 2;
    const base = 392, top = 352;
    shadow(c, cx, base + 2, 92, 14, 0.55);
    c.fillStyle = lg(c, cx - 30, 0, cx + 30, 0, [[0, P.ribLo], [0.5, P.rib], [1, P.ribLo]]); c.fillRect(cx - 26, 312, 52, 44);
    c.beginPath(); c.moveTo(cx - 70, base - 4); c.lineTo(cx - 60, top + 6); c.quadraticCurveTo(cx, top - 6, cx + 60, top + 6); c.lineTo(cx + 70, base - 4); c.quadraticCurveTo(cx, base + 4, cx - 70, base - 4); c.closePath();
    c.fillStyle = lg(c, 0, top, 0, base, [[0, P.ribHi], [0.4, P.rib], [1, P.ribLo]]); c.fill(); c.strokeStyle = drk(P.ribLo, 0.4); c.lineWidth = 1.2; c.stroke();
    c.beginPath(); c.moveTo(cx - 56, top + 10); c.quadraticCurveTo(cx, top - 1, cx + 56, top + 10); c.lineTo(cx + 52, top + 20); c.quadraticCurveTo(cx, top + 11, cx - 52, top + 20); c.closePath();
    c.fillStyle = '#132a30'; c.fill();
    for (let row = 0; row < 2; row++) for (let i = 0; i < 10; i++) { const u = (i + 0.5) / 10; c.fillStyle = (i + row) % 4 ? '#b8c8d0' : AMB; rr(c, cx - 50 + u * 100 - 3.5, top + 9 + row * 4 + Math.abs(u - 0.5) * 6, 7, 2.6, 1); c.fill(); }
    seam(c, cx - 56, base - 12, cx + 56, base - 12, AMB, 0.6);
  }
  function bookcase(c, R, P) {
    const x0 = 122, x1 = 238, y0 = 70;
    rr(c, x0 - 4, y0 - 4, x1 - x0 + 8, WB - y0 + 4, 8); c.fillStyle = '#3a2416'; c.fill();
    c.fillStyle = lg(c, x0, 0, x1, 0, [[0, '#5a3a24'], [0.5, '#7a5034'], [1, '#4a2e1c']]); c.fillRect(x0, y0, x1 - x0, WB - y0);
    c.fillStyle = '#2a1a10'; c.fillRect(x0 + 6, y0 + 6, x1 - x0 - 12, WB - y0 - 12);
    const shelves = [126, 180, 232, 284, 330];
    for (const sy of shelves) { c.fillStyle = lg(c, 0, sy, 0, sy + 7, [[0, '#b08050'], [1, '#6a4428']]); c.fillRect(x0 + 2, sy, x1 - x0 - 4, 7); }
    const bookCols = ['#c0503a', '#3a7ab0', '#e0b050', '#4a9a6a', '#8a5ab0', '#d88a60', '#2a5a70', '#e8d8b8'];
    const rowsTop = [y0 + 8, 133, 187, 239, 291];
    for (let r = 0; r < 5; r++) {
      let x = x0 + 9; const bottom = shelves[r];
      while (x < x1 - 12) {
        const pickK = R();
        if (r === 1 && x > 150 && x < 160) { // specimen jar with a glowing sprout
          bottle(c, x + 13, bottom, 22, 34, '#7ad07a', R, true); leaf(c, x + 13, bottom - 14, 12, -1.3, 4, '#b8ff9a'); x += 28; continue;
        }
        if (r === 2 && x > 175 && x < 185) { // small planet globe
          c.fillStyle = '#6a4428'; c.fillRect(x + 8, bottom - 6, 12, 6); circ(c, x + 14, bottom - 20, 13); c.fillStyle = rg(c, x + 10, bottom - 24, 2, 14, [[0, '#a8e8ff'], [1, '#2a6a9a']]); c.fill();
          c.fillStyle = 'rgba(120,200,110,0.8)'; ell(c, x + 10, bottom - 22, 5, 3); c.fill(); ell(c, x + 18, bottom - 16, 4, 2); c.fill(); x += 30; continue;
        }
        if (r === 3 && x > 130 && x < 140) { // rock-type terrarium dome with crystals
          ell(c, x + 18, bottom - 2, 18, 4); c.fillStyle = '#4a3a2a'; c.fill();
          c.beginPath(); c.arc(x + 18, bottom - 4, 17, Math.PI, 0); c.fillStyle = 'rgba(200,240,255,0.15)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 1; c.stroke();
          for (let k = 0; k < 3; k++) { poly(c, [[x + 10 + k * 7, bottom - 4], [x + 13 + k * 7, bottom - 16 - k * 3], [x + 16 + k * 7, bottom - 4]]); c.fillStyle = ['#e0a870', '#ffd890', '#c8955a'][k]; c.fill(); }
          glow(c, x + 18, bottom - 10, 16, '#ffc070', 0.35); x += 40; continue;
        }
        if (r === 4 && x > 180 && x < 190) { // fossil skull
          ell(c, x + 14, bottom - 9, 13, 9); c.fillStyle = '#e8dcc0'; c.fill(); c.fillStyle = '#2a1a10'; circ(c, x + 9, bottom - 10, 2.6); c.fill(); circ(c, x + 17, bottom - 10, 2.6); c.fill();
          poly(c, [[x + 2, bottom - 16], [x + 6, bottom - 26], [x + 9, bottom - 15]]); c.fillStyle = '#e8dcc0'; c.fill(); x += 30; continue;
        }
        if (pickK < 0.16) { bottle(c, x + 6, bottom, 10, 14 + R() * 12, pick(R, ['#ff9aa8', '#7dffc8', '#ffd36a', '#a8c8ff']), R, true); x += 13; continue; }
        const bw = 6 + R() * 6, bh = Math.min(bottom - rowsTop[r] - 2, 24 + R() * 22), col = pick(R, bookCols), lean = R() < 0.12 ? 0.18 : 0;
        c.save(); c.translate(x, bottom); c.rotate(lean);
        c.fillStyle = lg(c, 0, 0, bw, 0, [[0, drk(col, 0.25)], [0.4, lgt(col, 0.12)], [1, drk(col, 0.35)]]); c.fillRect(0, -bh, bw, bh);
        c.fillStyle = rgba('#ffe8b0', 0.7); c.fillRect(0, -bh + 4, bw, 1.5); c.fillRect(0, -6, bw, 1.5);
        c.restore();
        x += bw + 0.8 + lean * 18;
      }
    }
    // trailing vine from the top
    c.strokeStyle = '#3a7a4a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x1 - 10, y0 + 4); c.bezierCurveTo(x1 + 6, y0 + 60, x1 - 16, y0 + 120, x1 + 2, y0 + 170); c.stroke();
    for (let k = 0; k < 10; k++) { const f = k / 10, vx = x1 - 10 + Math.sin(f * 7) * 9, vy = y0 + 8 + f * 160; leaf(c, vx, vy, 9, k % 2 ? 0.4 : 2.7, 3.5, k % 3 ? '#5ab874' : '#3f9a5e'); }
  }
  function corkboard(c, R, P) {
    const x0 = 712, x1 = 852, y0 = 150, y1 = 270;
    rr(c, x0 - 6, y0 - 6, x1 - x0 + 12, y1 - y0 + 12, 6); c.fillStyle = '#5a3a22'; c.fill();
    rr(c, x0, y0, x1 - x0, y1 - y0, 3); c.fillStyle = lg(c, 0, y0, 0, y1, [[0, '#c8955e'], [1, '#a87444']]); c.fill();
    c.fillStyle = 'rgba(80,40,20,0.35)'; for (let i = 0; i < 180; i++) c.fillRect(x0 + R() * (x1 - x0), y0 + R() * (y1 - y0), 1.3, 1.3);
    const pins = [];
    const items = [[738, 178, 34, 30, -0.08, '#fff6dc', 'sketch'], [784, 172, 30, 26, 0.1, '#ffe680', 'note'], [826, 182, 28, 34, 0.06, '#f4f0ff', 'photo'],
      [736, 232, 30, 30, 0.12, '#bff0dc', 'note'], [776, 236, 38, 34, -0.05, '#fff6dc', 'sketch2'], [826, 240, 26, 24, -0.14, '#ffc8d8', 'note']];
    for (const [x, y, w, h, rot, col, kind] of items) {
      c.save(); c.translate(x, y); c.rotate(rot);
      c.fillStyle = 'rgba(30,14,6,0.35)'; c.fillRect(-w / 2 + 2, -h / 2 + 3, w, h);
      c.fillStyle = col; c.fillRect(-w / 2, -h / 2, w, h);
      c.strokeStyle = '#3a3050'; c.lineWidth = 1.1;
      if (kind === 'sketch' || kind === 'sketch2') { // doodle of a 星灵 with notes
        ell(c, -3, 3, 9, 7); c.stroke(); seg(c, -9, -2, -12, -9); seg(c, 3, -3, 6, -10);
        c.fillStyle = '#3a3050'; circ(c, -6, 2, 1.2); c.fill(); circ(c, 0, 2, 1.2); c.fill();
        if (kind === 'sketch2') { c.beginPath(); c.moveTo(8, 6); c.quadraticCurveTo(16, 2, 14, -6); c.stroke(); seg(c, 11, -10, 17, -10); seg(c, 14, -13, 14, -7); }
        glyphs(c, -w / 2 + 4, h / 2 - 6, w - 8, 1, 0, '#3a3050', R, 0.6, 1);
      } else if (kind === 'photo') {
        c.fillStyle = '#1a2450'; c.fillRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 12);
        glow(c, 0, -4, 10, '#ffb890', 0.7); circ(c, 0, -4, 6); c.fillStyle = '#e8906a'; c.fill();
      } else glyphs(c, -w / 2 + 4, -h / 2 + 6, w - 8, Math.floor(h / 5) - 1, 4.5, '#3a3050', R, 0.6, 1);
      c.restore();
      pins.push([x, y - h / 2 + 4]);
    }
    c.strokeStyle = 'rgba(220,60,60,0.75)'; c.lineWidth = 1; c.beginPath(); c.moveTo(pins[0][0], pins[0][1]); c.lineTo(pins[4][0], pins[4][1]); c.lineTo(pins[2][0], pins[2][1]); c.stroke();
    pins.forEach((p, i) => { c.fillStyle = 'rgba(0,0,0,0.35)'; circ(c, p[0] + 1.5, p[1] + 2, 2.6); c.fill(); c.fillStyle = ['#e85050', '#50a0e8', '#f0c040', '#50c080'][i % 4]; circ(c, p[0], p[1], 2.6); c.fill(); c.fillStyle = 'rgba(255,255,255,0.6)'; circ(c, p[0] - 0.8, p[1] - 0.8, 0.9); c.fill(); });
  }
  function doctorDesk(c, R, P) {
    const x0 = 706, x1 = 864, top = 312, base = 362;
    shadow(c, (x0 + x1) / 2, base + 2, 92, 9, 0.55);
    c.fillStyle = lg(c, 0, top, 0, base, [[0, '#7a4e30'], [1, '#4a2e1c']]); c.fillRect(x0 + 6, top + 8, x1 - x0 - 12, base - top - 8);
    for (let i = 0; i < 2; i++) { rr(c, x0 + 16 + i * 74, top + 16, 64, 18, 3); c.fillStyle = '#8a5a38'; c.fill(); c.strokeStyle = '#3a2214'; c.lineWidth = 1; c.stroke(); rr(c, x0 + 40 + i * 74, top + 23, 16, 3.5, 1.5); c.fillStyle = '#d8b060'; c.fill(); }
    c.fillStyle = '#3a2214'; c.fillRect(x0 + 10, base - 10, 8, 10); c.fillRect(x1 - 18, base - 10, 8, 10);
    rr(c, x0, top, x1 - x0, 10, 3); c.fillStyle = lg(c, 0, top, 0, top + 10, [[0, '#c08a5a'], [1, '#8a5a38']]); c.fill();
    // papers + open notebook
    c.save(); c.translate(780, top + 2); c.rotate(-0.06);
    c.fillStyle = '#f4ead4'; c.fillRect(-22, -6, 44, 8); c.fillStyle = '#e8dcc0'; c.fillRect(-1, -6, 2, 8);
    c.restore();
    c.save(); c.translate(748, top + 2); c.rotate(0.12); c.fillStyle = '#fffaf0'; c.fillRect(-12, -4, 24, 6); c.restore();
    // microscope
    const mx = 732;
    c.fillStyle = '#2a2a3a'; rr(c, mx - 10, top - 4, 20, 5, 2); c.fill();
    c.strokeStyle = '#e8dcc0'; c.lineWidth = 4; c.beginPath(); c.moveTo(mx - 4, top - 4); c.quadraticCurveTo(mx - 10, top - 20, mx - 2, top - 30); c.stroke();
    c.save(); c.translate(mx + 2, top - 26); c.rotate(0.45); rr(c, -4, -14, 8, 22, 3); c.fillStyle = lg(c, -4, 0, 4, 0, [[0, '#b8863a'], [0.5, '#ffe2a8'], [1, '#8a6020']]); c.fill(); c.restore();
    c.fillStyle = '#3a3a4a'; c.fillRect(mx - 2, top - 12, 14, 3);
    // mushroom lamp casting a warm pool
    const lx = 842;
    glowE(c, lx - 10, top + 2, 50, 10, AMB, 0.4);
    c.strokeStyle = '#e8dcc0'; c.lineWidth = 3; seg(c, lx, top, lx, top - 26);
    c.beginPath(); c.moveTo(lx - 16, top - 24); c.quadraticCurveTo(lx, top - 44, lx + 16, top - 24); c.quadraticCurveTo(lx, top - 20, lx - 16, top - 24); c.closePath();
    c.fillStyle = lg(c, 0, top - 40, 0, top - 22, [[0, '#ff9a6a'], [1, '#e86a4a']]); c.fill();
    c.fillStyle = 'rgba(255,240,220,0.8)'; circ(c, lx - 6, top - 32, 2); c.fill(); circ(c, lx + 5, top - 34, 1.6); c.fill();
    glow(c, lx, top - 22, 30, AMB2, 0.5);
    mug(c, 812, top + 1, 1.1, '#5aa8c8');
    plant(c, 716, top + 1, 0.45, R, 'sprout', '#e8d2b0');
  }
  function labForeground(c, R) {
    c.save(); blur(c, 2);
    // books + specimen crate bottom-left
    rr(c, -10, 566, 150, 44, 6); c.fillStyle = '#4a2e1c'; c.fill();
    c.fillStyle = 'rgba(255,220,160,0.35)'; c.fillRect(0, 572, 130, 2);
    const bc = ['#c0503a', '#3a7ab0', '#e0b050', '#4a9a6a'];
    for (let i = 0; i < 4; i++) { rr(c, 150 + i * 4, 576 - i * 9, 96 - i * 8, 10, 2); c.fillStyle = bc[i]; c.fill(); }
    glow(c, 60, 560, 30, '#7ad07a', 0.3); bottle(c, 60, 568, 22, 30, '#7ad07a', R, false);
    // fern bottom-right
    const lc = ['#1f4a34', '#2a5e42', '#173a2a'];
    for (let i = 0; i < 7; i++) leaf(c, 970 - i * 6, 600, 80 + i * 8, Math.PI + 0.25 + i * 0.2, 17, lc[i % 3], 'rgba(255,255,255,0.08)');
    c.restore();
  }
  function paintLab(c, rnd) {
    const R = rnd(6301), P = PL; PCUR = P;
    const sideEvo = (pt, X) => { // evolution chart poster on the left side wall
      const q = [pt(122, 1.03), pt(122, 1.09), pt(224, 1.09), pt(224, 1.03)];
      poly(c, q); c.fillStyle = '#efe2c4'; c.fill(); c.strokeStyle = '#5a3a22'; c.lineWidth = 2; c.stroke();
      for (let i = 0; i < 3; i++) { const p = quadPt(q, 0.5, 0.22 + i * 0.28); c.fillStyle = '#2a4a46'; ell(c, p[0], p[1], 3 + i * 1.6, 4 + i * 2.2); c.fill(); }
    };
    const sidePipe = (pt, X) => { const a = pt(120, 1), b = pt(120, SE); c.strokeStyle = '#6a5a40'; c.lineWidth = 7; seg(c, a[0], a[1], b[0], b[1]); c.strokeStyle = 'rgba(255,230,180,0.3)'; c.lineWidth = 2; seg(c, a[0], a[1] - 2, b[0], b[1] - 2); };
    shell(c, R, P, sideEvo, sidePipe);
    // back wall: teal panels + wood wainscot
    for (let x = BX0 + 4; x < BX1 - 10; x += 92) quilt(c, [[x, BY0 + 30], [x + 88, BY0 + 30], [x + 88, P.dado - 8], [x, P.dado - 8]], 3, 6, P, 0);
    c.fillStyle = lg(c, 0, P.dado, 0, WB, [[0, '#6a4428'], [1, '#4a2e1c']]); c.fillRect(BX0, P.dado, BX1 - BX0, WB - P.dado);
    for (let x = BX0 + 4; x < BX1; x += 46) { rr(c, x, P.dado + 12, 40, WB - P.dado - 22, 4); c.strokeStyle = 'rgba(255,210,160,0.12)'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = 'rgba(0,0,0,0.1)'; c.fill(); }
    rr(c, BX0, P.dado - 6, BX1 - BX0, 10, 3); c.fillStyle = lg(c, 0, P.dado - 6, 0, P.dado + 4, [[0, '#c89a68'], [1, '#7a5034']]); c.fill();
    seam(c, BX0 + 4, P.dado + 6, BX1 - 4, P.dado + 6, AMB, 0.55);
    wallShade(c);
    // overhead pipes with valves and vines
    for (const [y, w, col] of [[56, 9, '#7a6a4a'], [70, 6, '#4a6a62']]) {
      c.strokeStyle = drk(col, 0.4); c.lineWidth = w + 2; seg(c, BX0, y, BX1, y);
      c.strokeStyle = col; c.lineWidth = w; seg(c, BX0, y, BX1, y);
      c.strokeStyle = 'rgba(255,240,200,0.25)'; c.lineWidth = 1.5; seg(c, BX0, y - w * 0.25, BX1, y - w * 0.25);
      for (let x = 160; x < BX1; x += 120) { c.fillStyle = drk(col, 0.2); rr(c, x, y - w / 2 - 2, 8, w + 4, 2); c.fill(); }
    }
    c.fillStyle = '#c04a3a'; circ(c, 330, 56, 6); c.fill(); c.fillStyle = '#ffe0c0'; circ(c, 330, 56, 2); c.fill();
    for (const vx of [200, 300, 590, 690, 780]) {
      const len = 30 + R() * 40;
      c.strokeStyle = '#3a7a4a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(vx, 58); c.quadraticCurveTo(vx + 8, 58 + len * 0.5, vx - 2, 58 + len); c.stroke();
      for (let k = 0; k < 5; k++) leaf(c, vx + Math.sin(k) * 4, 62 + (k * len) / 5, 7, k % 2 ? 0.5 : 2.6, 3, k % 2 ? '#5ab874' : '#3f9a5e');
    }
    bookcase(c, R, P);
    // rolling library ladder leaning on the bookcase
    c.strokeStyle = '#4a2e1c'; c.lineWidth = 5; seg(c, 206, 92, 222, 336); seg(c, 236, 92, 248, 336);
    c.strokeStyle = '#a8784a'; c.lineWidth = 3.5; seg(c, 206, 92, 222, 336); seg(c, 236, 92, 248, 336);
    for (let k = 0; k < 8; k++) { const f = (k + 0.6) / 8.4; c.strokeStyle = '#8a5a34'; c.lineWidth = 3; seg(c, 206 + f * 16, 92 + f * 244, 236 + f * 12, 92 + f * 244); }
    c.strokeStyle = '#d8b060'; c.lineWidth = 2; seg(c, 196, 90, 246, 90);
    c.fillStyle = '#2a2a3a'; circ(c, 222, 336, 3); c.fill(); circ(c, 248, 336, 3); c.fill();
    habitatCabinet(c, R, P);
    note(c, 478, 152, 16, 16, 0.2, '#ffe680', R); note(c, 474, 176, 14, 13, -0.15, '#bff0dc', R);
    // nutrient column between cabinet and codex
    rr(c, 488, 96, 36, 240, 16); c.fillStyle = drk(P.ribLo, 0.4); c.fill();
    rr(c, 492, 110, 28, 212, 12); c.fillStyle = lg(c, 492, 0, 520, 0, [[0, 'rgba(120,255,200,0.25)'], [0.5, 'rgba(160,255,220,0.45)'], [1, 'rgba(80,200,160,0.3)']]); c.fill();
    glow(c, 506, 220, 40, '#7dffc8', 0.3);
    rr(c, 488, 96, 36, 16, 6); c.fillStyle = PL.rib; c.fill(); rr(c, 488, 320, 36, 16, 6); c.fillStyle = PL.rib; c.fill();
    c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(497, 116, 3, 200);
    codexTerminal(c, R, P);
    // porthole + notes + desk on the right
    const ox = 790, oy = 98, or = 32;
    circ(c, ox, oy, or + 10); c.fillStyle = drk(P.ribLo, 0.3); c.fill();
    circ(c, ox, oy, or + 7); c.fillStyle = lg(c, 0, oy - or, 0, oy + or, [[0, P.ribHi], [1, P.ribLo]]); c.fill();
    circ(c, ox, oy, or); c.fillStyle = lg(c, 0, oy - or, 0, oy + or, [[0, '#0a1430'], [1, '#1a3050']]); c.fill();
    c.save(); circ(c, ox, oy, or); c.clip(); glow(c, ox + 10, oy + 10, 34, '#3ab0a0', 0.4);
    for (let i = 0; i < 30; i++) { c.fillStyle = rgba('#ffffff', 0.3 + R() * 0.7); c.fillRect(ox - or + R() * or * 2, oy - or + R() * or * 2, 1.2, 1.2); }
    circ(c, ox - 12, oy + 8, 7); c.fillStyle = '#8a7ad8'; c.fill();
    c.restore();
    corkboard(c, R, P);
    note(c, 694, 168, 15, 15, 0.18, '#ffc8d8', R); note(c, 548, 300, 14, 13, -0.2, '#ffe680', R);
    lantern(c, 664, 104, 0.85, AMB, 74);
    lantern(c, 196, 84, 0.7, '#ffc070', 42);
    floor(c, R, P);
    reflectFrom(c, c.canvas, WB, 0.08, 120, 2);
    // round woven rug
    c.save(); floorPath(c); c.clip();
    shadow(c, 488, 482, 330, 70, 0.3);
    ell(c, 488, 478, 318, 66); c.fillStyle = '#5a3430'; c.fill();
    ell(c, 488, 478, 310, 63); c.fillStyle = lg(c, 0, 415, 0, 541, [[0, '#7a4a3e'], [1, '#6a3c34']]); c.fill();
    c.strokeStyle = 'rgba(255,226,180,0.3)'; c.lineWidth = 2; ell(c, 488, 478, 294, 59); c.stroke();
    for (let i = 0; i < 40; i++) { // woven diamond motifs
      const a = (i / 40) * TAU, px = 488 + Math.cos(a) * 278, py = 478 + Math.sin(a) * 55.5;
      c.fillStyle = i % 2 ? 'rgba(110,210,195,0.28)' : 'rgba(255,200,120,0.3)';
      poly(c, [[px - 5, py], [px, py - 2.4], [px + 5, py], [px, py + 2.4]]); c.fill();
    }
    c.strokeStyle = 'rgba(255,226,180,0.22)'; c.lineWidth = 1.5; ell(c, 488, 478, 262, 52); c.stroke();
    c.strokeStyle = 'rgba(255,226,180,0.12)'; c.lineWidth = 1.2; ell(c, 488, 478, 190, 37); c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.1)'; ell(c, 488, 486, 308, 58); c.fill();
    glowE(c, 506, 360, 70, 20, '#7dffc8', 0.15); glowE(c, 620, 370, 100, 24, TEAL, 0.12); glowE(c, 842, 366, 60, 14, AMB, 0.2);
    c.restore();
    floorFinish(c, P);
    propLayer(c, 392, 0.12, (L) => { storageDock(L, R, P); codexPedestal(L, R, P); });
    doctorDesk(c, R, P);
    creature(c, 'moss_2a', 772, 315, 26, {});
    soft(c, 0.45, (x) => labForeground(x, R));
    soft(c, 0.6, (x) => fgCorners(x, P));
    vignette(c, 0.38);
  }
  const LB = { flies: [], bub: [] }, holoCache = {};
  const HOLO_IDS = ['flame_1c', 'tide_4x', 'star_1c', 'moss_1c', 'bolt_4x'];
  function holoSprite(id) {
    if (holoCache[id] !== undefined) return holoCache[id];
    holoCache[id] = null;
    try {
      const S = 150, cv = document.createElement('canvas'); cv.width = S; cv.height = S; const x = cv.getContext('2d');
      creature(x, id, S / 2, S - 10, 84, { silhouette: true, noShadow: true });
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = lg(x, 0, 0, 0, S, [[0, 'rgba(200,255,250,1)'], [1, 'rgba(70,210,235,1)']]); x.fillRect(0, 0, S, S);
      const rim = document.createElement('canvas'); rim.width = S; rim.height = S; const r = rim.getContext('2d');
      for (const [dx, dy] of [[-1.6, 0], [1.6, 0], [0, -1.6], [0, 1.6]]) r.drawImage(cv, dx, dy);
      r.globalCompositeOperation = 'source-in'; r.fillStyle = '#f0fffc'; r.fillRect(0, 0, S, S);
      r.globalCompositeOperation = 'destination-out'; r.drawImage(cv, 0, 0);
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(0, 0, S, S);
      x.fillStyle = 'rgba(0,0,0,0.7)'; for (let yy = 0; yy < S; yy += 3) x.fillRect(0, yy, S, 1);
      x.globalCompositeOperation = 'source-over'; x.drawImage(rim, 0, 0);
      holoCache[id] = cv;
    } catch (e) { holoCache[id] = null; }
    return holoCache[id];
  }
  function liveLab(c, t, rnd) {
    if (!LB.flies.length) {
      const R = rnd(6399);
      for (let i = 0; i < 11; i++) LB.flies.push({ x: 130 + R() * 720, y: 90 + R() * 230, ax: 20 + R() * 40, ay: 10 + R() * 20, sp: 0.2 + R() * 0.4, ph: R() * TAU });
      for (let i = 0; i < 10; i++) LB.bub.push({ dx: (R() - 0.5) * 18, sp: 14 + R() * 20, ph: R() * 200, r: 1 + R() * 2 });
    }
    // habitat cells breathe
    CELLS.forEach((cd, i) => {
      const [x, y, w, h] = cellRect(i), a = 0.5 + 0.5 * Math.sin(t * 1.3 + i * 1.1);
      c.save(); rr2(c, x, y, w, h, 28, 4); c.clip();
      glow(c, x + w / 2, y + h * 0.5, w * 0.8, cd.acc, 0.06 + 0.1 * a);
      if (cd.kind === 'tide') for (let k = 0; k < 4; k++) { const by = y + h - ((t * (12 + k * 5) + k * 30) % (h - 26)); c.strokeStyle = 'rgba(230,250,255,0.7)'; c.lineWidth = 1; circ(c, x + 10 + k * 14, by, 1.5 + (k % 2)); c.stroke(); }
      if (cd.kind === 'flame') for (let k = 0; k < 3; k++) { const p = (t * 0.6 + k / 3) % 1; c.fillStyle = rgba('#ffc070', Math.sin(p * Math.PI)); circ(c, x + 14 + k * 16 + Math.sin(t * 3 + k) * 3, y + h - 16 - p * 50, 1.4); c.fill(); }
      if (cd.kind === 'star') { const s = 0.5 + 0.5 * Math.sin(t * 2.5); sparkle(c, x + 18, y + 30, 2 + s * 2.5, '#ffffff', 0.4 + 0.5 * s); }
      if (cd.kind === 'bolt' && Math.sin(t * 5.3) > 0.85) glow(c, x + 16, y + 42, 18, '#fff4a0', 0.6);
      c.restore();
    });
    // nutrient column bubbles
    c.save(); rr(c, 492, 110, 28, 212, 12); c.clip();
    for (const b of LB.bub) { const y = 320 - ((t * b.sp + b.ph) % 210); c.strokeStyle = 'rgba(230,255,245,0.75)'; c.lineWidth = 1; circ(c, 506 + b.dx * 0.6 + Math.sin(t * 2 + b.ph) * 2, y, b.r); c.stroke(); }
    c.restore();
    // codex hologram: turntable of evolved forms, crossfading
    const ids = HOLO_IDS.filter((id) => G.SPECIES && G.SPECIES[id]);
    const { sx, sy, sw, sh } = CODEX, cx = (CODEX.x0 + CODEX.x1) / 2, fy = sy + sh - 22;
    c.save(); rr2(c, sx, sy, sw, sh, 53, 8); c.clip();
    c.fillStyle = lg(c, 0, sy + 30, 0, fy, [[0, rgba(TEAL, 0)], [1, rgba(TEAL, 0.2)]]);
    poly(c, [[cx - 34, fy], [cx + 34, fy], [cx + 56, sy + 40], [cx - 56, sy + 40]]); c.fill();
    if (ids.length) {
      const per = 6, k = t / per, idx = Math.floor(k) % ids.length, f = k - Math.floor(k);
      const spr = holoSprite(ids[idx]);
      if (spr) {
        const turn = Math.cos(f * TAU * 0.5 + Math.PI * 0.25) * 0.85 + Math.sign(Math.cos(f * Math.PI)) * 0.15;
        c.globalAlpha = Math.min(1, f * 5, (1 - f) * 5) * (0.82 + 0.12 * Math.sin(t * 21) * Math.sin(t * 3.3));
        c.translate(cx, fy + 6); c.scale(turn, 1);
        c.drawImage(spr, -75, -146);
        c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
      }
    }
    const scan = sy + ((t * 40) % sh);
    c.fillStyle = rgba(TEAL2, 0.18); c.fillRect(sx, scan, sw, 2);
    glowE(c, cx, fy, 40, 8, TEAL2, 0.35 + 0.15 * Math.sin(t * 3));
    c.restore();
    for (let i = 0; i < 4; i++) { const a = t * 1.5 + (i * TAU) / 4; c.fillStyle = rgba(TEAL2, 0.8); circ(c, cx + Math.cos(a) * 34, fy + Math.sin(a) * 6, 1.6); c.fill(); }
    // fireflies drifting through the lab
    for (const fl of LB.flies) {
      const x = fl.x + Math.sin(t * fl.sp + fl.ph) * fl.ax, y = fl.y + Math.sin(t * fl.sp * 1.7 + fl.ph * 2) * fl.ay, a = 0.45 + 0.55 * Math.max(0, Math.sin(t * 2.2 + fl.ph * 3));
      glow(c, x, y, 9, '#ffd86a', 0.45 * a); c.fillStyle = rgba('#fff4c0', 0.9 * a); circ(c, x, y, 1.5); c.fill();
    }
    // blinking dock + console keys, lantern breathing, lamp flicker
    for (let i = 0; i < 7; i++) if (Math.sin(t * 2.4 + i * 1.7) > 0.6) { const u = (i + 0.5) / 7; glow(c, 316 + u * 88, 366 + Math.abs(u - 0.5) * 6, 7, i % 2 ? TEAL : AMB, 0.6); }
    for (let i = 0; i < 10; i++) if (Math.sin(t * 3.1 + i * 2.3) > 0.7) { const u = (i + 0.5) / 10; glow(c, 570 + u * 100, 362 + Math.abs(u - 0.5) * 6, 6, AMB, 0.6); }
    glow(c, 664, 104, 34, AMB2, 0.12 + 0.06 * Math.sin(t * 1.2));
    glow(c, 842, 290, 22, AMB2, 0.18 + 0.04 * Math.sin(t * 7) * Math.sin(t * 1.3));
  }

  G.ROOM_ART.bridge = { paint: paintBridge, live: liveBridge };
  G.ROOM_ART.medbay = { paint: paintMedbay, live: liveMedbay };
  G.ROOM_ART.lab = { paint: paintLab, live: liveLab };
})();
