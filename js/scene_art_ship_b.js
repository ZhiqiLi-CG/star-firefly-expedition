// Bespoke ship rooms of the research vessel 萤火号 — painter B:
//   shop   (补给站: the quartermaster's market-stall counter)
//   hangar (机库: launch bay with the 出舱口 and the 试炼之塔 terminal)
// Layout contract (scene_ship.js): walk floor x 60..900 / y 380..560, hotspot markers at y 432
// (shop counter x 480; hangar tower x 330, hatch x 640), NPCs shop (720,470) / hangar (150,474),
// doors at the floor edges, HUD over y<40, room banner at the top centre (~x 390..570, y 38..92).
(function () {
  'use strict';
  const G = window.G;
  if (!G || !G.ROOM_ART) return;
  const W = 960, H = 600, TAU = Math.PI * 2, PI = Math.PI;
  const FY = 336, HY = -40, CX = 480;

  // ---------------------------------------------------------------- colour
  const HC = {};
  function hx(h) {
    let v = HC[h];
    if (v) return v;
    let s = h.charAt(0) === '#' ? h.slice(1) : h;
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    const n = parseInt(s, 16);
    v = HC[h] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    return v;
  }
  const rgba = (h, a) => { const v = hx(h); a = a < 0 ? 0 : a > 1 ? 1 : a; return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + a.toFixed(3) + ')'; };
  function mix(a, b, k) { const A = hx(a), B = hx(b); let s = '#'; for (let i = 0; i < 3; i++) s += Math.round(A[i] + (B[i] - A[i]) * k).toString(16).padStart(2, '0'); return s; }
  const shade = (h, k) => (k >= 0 ? mix(h, '#ffffff', Math.min(1, k)) : mix(h, '#000000', Math.min(1, -k)));

  // ---------------------------------------------------------------- paths & light
  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); }
  function poly(c, p) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.closePath(); }
  function line(c, x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  function lin(c, x0, y0, x1, y1, st) { const g = c.createLinearGradient(x0, y0, x1, y1); for (const s of st) g.addColorStop(s[0], s[1]); return g; }
  function rad(c, x, y, r, st, x0, y0) { const g = c.createRadialGradient(x0 == null ? x : x0, y0 == null ? y : y0, 0, x, y, r); for (const s of st) g.addColorStop(s[0], s[1]); return g; }
  function glow(c, x, y, r, col, a) {
    if (r <= 0 || a <= 0) return;
    const p = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter';
    c.fillStyle = rad(c, x, y, r, [[0, rgba(col, a)], [0.35, rgba(col, a * 0.45)], [1, rgba(col, 0)]]);
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.globalCompositeOperation = p;
  }
  function eglow(c, x, y, rx, ry, col, a) { c.save(); c.translate(x, y); c.scale(1, ry / rx); glow(c, 0, 0, rx, col, a); c.restore(); }
  function shadow(c, x, y, rx, ry, a) {
    c.save(); c.translate(x, y); c.scale(1, ry / rx);
    c.fillStyle = rad(c, 0, 0, rx, [[0, 'rgba(2,6,14,' + a + ')'], [0.55, 'rgba(2,6,14,' + a * 0.6 + ')'], [1, 'rgba(2,6,14,0)']]);
    c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore();
  }
  function neon(c, build, col, w, blur) { c.save(); c.strokeStyle = col; c.lineWidth = w; c.shadowColor = col; c.shadowBlur = blur; build(); c.stroke(); c.restore(); }
  function dots(c, pts, r, col) { c.fillStyle = col; for (const p of pts) { circ(c, p[0], p[1], r); c.fill(); } }

  // ---------------------------------------------------------------- floor projection
  // rows grow gently towards the viewer, columns converge on (CX, HY): a soft oblique view that suits
  // the non-scaling sprites walking on it.
  const ROWY = [];
  for (let k = 0, y = FY, h = 15; k < 16; k++, y += h, h *= 1.1) ROWY.push(y);
  function rowAt(v) { if (v <= 0) return FY + v * 15; const i = Math.min(ROWY.length - 2, Math.floor(v)); return ROWY[i] + (ROWY[i + 1] - ROWY[i]) * (v - i); }
  const colX = (u, y) => CX + ((u - CX) * (y - HY)) / (FY - HY);
  const fp = (u, v) => { const y = rowAt(v); return [colX(u, y), y]; };
  function fring(c, u0, v0, ru, rv, a0, a1, n) {
    c.beginPath();
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, p = fp(u0 + Math.cos(a) * ru, v0 + Math.sin(a) * rv); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
  }
  function fquad(c, u0, v0, u1, v1) { poly(c, [fp(u0, v0), fp(u1, v0), fp(u1, v1), fp(u0, v1)]); }

  function deck(c, R, o) {
    c.save(); c.beginPath(); c.rect(0, FY, W, H - FY); c.clip();
    c.fillStyle = lin(c, 0, FY, 0, H, [[0, o.gap], [1, shade(o.gap, -0.25)]]); c.fillRect(0, FY, W, H - FY);
    const nr = ROWY.length - 1, tw = o.tw, gu = o.gu || 2, gv = o.gv || 0.07;
    for (let k = 0; k < nr; k++) {
      const off = o.stagger && k % 2 ? tw / 2 : 0, kk = Math.min(1, k / 10), base = mix(o.far, o.near, kk);
      for (let j = -9; j <= 9; j++) {
        const u0 = CX - tw / 2 + j * tw + off, u1 = u0 + tw;
        const a = fp(u0 + gu, k + gv), b = fp(u1 - gu, k + gv), d = fp(u1 - gu, k + 1 - gv), e = fp(u0 + gu, k + 1 - gv);
        if (Math.max(b[0], d[0]) < -4 || Math.min(a[0], e[0]) > W + 4) continue;
        const v = (R() - 0.5) * (o.vary || 0.06);
        c.fillStyle = lin(c, 0, a[1], 0, e[1], [[0, shade(base, v + 0.05)], [1, shade(base, v - 0.035)]]);
        poly(c, [a, b, d, e]); c.fill();
        c.strokeStyle = 'rgba(255,255,255,' + (0.05 + 0.05 * kk).toFixed(3) + ')'; c.lineWidth = 1;
        line(c, a[0] + 2, a[1] + 0.7, b[0] - 2, b[1] + 0.7);
        if (o.bolts) {
          const m = [(a[0] + b[0] + d[0] + e[0]) / 4, (a[1] + b[1] + d[1] + e[1]) / 4];
          c.fillStyle = 'rgba(6,12,24,0.5)';
          for (const p of [a, b, d, e]) { circ(c, p[0] + (m[0] - p[0]) * 0.1, p[1] + (m[1] - p[1]) * 0.16, 1.2 + kk); c.fill(); }
        }
        if (o.deco) o.deco(c, R, a, b, d, e, k, j);
      }
    }
    c.restore();
  }
  function reflect(c, x, y0, w, h, alpha) {
    if (typeof document === 'undefined') return;
    const t = document.createElement('canvas'); t.width = w; t.height = h;
    const tc = t.getContext('2d');
    tc.translate(0, h); tc.scale(1, -1); tc.drawImage(c.canvas, x, y0 - h, w, h, 0, 0, w, h);
    tc.setTransform(1, 0, 0, 1, 0, 0); tc.globalCompositeOperation = 'destination-in';
    tc.fillStyle = lin(tc, 0, 0, 0, h, [[0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']]); tc.fillRect(0, 0, w, h);
    c.save(); c.globalAlpha = alpha; c.drawImage(t, x, y0); c.restore();
  }
  function vignette(c, a, cy) {
    c.fillStyle = rad(c, CX, cy || 320, 640, [[0.5, 'rgba(2,5,14,0)'], [1, 'rgba(2,5,14,' + a + ')']]);
    c.fillRect(0, 0, W, H);
  }
  function sprite(w, h, fn) {
    if (typeof document === 'undefined') return null;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const x = cv.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round'; fn(x); return cv;
  }

  // ---------------------------------------------------------------- ship architecture (shared language)
  function ribV(c, x, y0, y1, w, glowCol) {
    shadow(c, x, y1, w * 1.1, 6, 0.5);
    rr(c, x - w / 2, y0, w, y1 - y0, w * 0.42);
    c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [[0, '#08111f'], [0.22, '#203a55'], [0.48, '#3b6283'], [0.7, '#1c3450'], [1, '#070f1c']]); c.fill();
    for (let y = y0 + 18; y < y1 - 22; y += 24) {
      rr(c, x - w / 2 + 1, y, w - 2, 4, 2); c.fillStyle = 'rgba(3,8,18,0.55)'; c.fill();
      c.fillStyle = 'rgba(170,220,255,0.10)'; c.fillRect(x - w / 2 + 4, y + 4, w - 8, 1.4);
    }
    neon(c, () => { c.beginPath(); c.moveTo(x, y0 + 16); c.lineTo(x, y1 - 26); }, rgba(glowCol, 0.9), 1.8, 9);
    rr(c, x - w / 2 - 5, y1 - 20, w + 10, 20, 5);
    c.fillStyle = lin(c, 0, y1 - 20, 0, y1, [[0, '#2e4d6a'], [1, '#0b1626']]); c.fill();
    c.fillStyle = rgba('#ffc66a', 0.5); c.fillRect(x - w / 2 - 1, y1 - 18, w + 2, 1.5);
  }
  function archBand(c, x0, x1, ys, yt, t, glowCol) {
    const mx = (x0 + x1) / 2, rx = (x1 - x0) / 2, ry = ys - yt;
    c.beginPath();
    c.ellipse(mx, ys, rx + t / 2, ry + t / 2, 0, PI, TAU);
    c.ellipse(mx, ys, Math.max(1, rx - t / 2), Math.max(1, ry - t / 2), 0, TAU, PI, true);
    c.closePath();
    c.fillStyle = lin(c, 0, yt - t, 0, ys, [[0, '#33587a'], [0.45, '#1d3651'], [1, '#0d1a2d']]); c.fill();
    c.strokeStyle = 'rgba(3,8,18,0.6)'; c.lineWidth = 1.5; c.stroke();
    neon(c, () => { c.beginPath(); c.ellipse(mx, ys, Math.max(1, rx - t / 2 + 2), Math.max(1, ry - t / 2 + 2), 0, PI * 1.02, TAU * 0.99); }, rgba(glowCol, 0.75), 1.5, 8);
  }
  function wallPanel(c, x, y, w, h, R, col) {
    rr(c, x, y, w, h, 10);
    c.fillStyle = lin(c, 0, y, 0, y + h, [[0, shade(col, 0.06)], [1, shade(col, -0.18)]]); c.fill();
    c.strokeStyle = 'rgba(2,6,16,0.55)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(190,230,255,0.06)'; c.fillRect(x + 8, y + 3, w - 16, 2);
    for (let yy = y + 34; yy < y + h - 10; yy += 34 + Math.floor(R() * 10)) { c.fillStyle = 'rgba(2,6,16,0.35)'; c.fillRect(x + 4, yy, w - 8, 2); c.fillStyle = 'rgba(190,230,255,0.05)'; c.fillRect(x + 4, yy + 2, w - 8, 1); }
    c.fillStyle = 'rgba(2,6,16,0.6)';
    for (const p of [[x + 9, y + 9], [x + w - 9, y + 9], [x + 9, y + h - 9], [x + w - 9, y + h - 9]]) { circ(c, p[0], p[1], 2); c.fill(); }
  }
  function pipeH(c, x0, x1, y, r, col) {
    c.fillStyle = lin(c, 0, y - r, 0, y + r, [[0, shade(col, 0.25)], [0.4, col], [1, shade(col, -0.55)]]);
    rr(c, x0, y - r, x1 - x0, r * 2, r); c.fill();
    for (let x = x0 + 30; x < x1 - 10; x += 70) { rr(c, x, y - r - 1.5, 6, r * 2 + 3, 2); c.fillStyle = shade(col, -0.35); c.fill(); }
  }
  function pipeV(c, x, y0, y1, r, col) {
    c.fillStyle = lin(c, x - r, 0, x + r, 0, [[0, shade(col, -0.5)], [0.4, shade(col, 0.25)], [1, shade(col, -0.55)]]);
    rr(c, x - r, y0, r * 2, y1 - y0, r); c.fill();
    for (let y = y0 + 24; y < y1 - 10; y += 60) { rr(c, x - r - 1.5, y, r * 2 + 3, 6, 2); c.fillStyle = shade(col, -0.35); c.fill(); }
  }
  function doorNiche(c, side) {
    // recess the generic side door (drawn later by the game at x 8..54, y 362..548) into the hull
    const x = side === 'left' ? 2 : W - 60;
    shadow(c, x + 29, 552, 40, 8, 0.6);
    rr(c, x, 350, 58, 206, 16);
    c.fillStyle = lin(c, 0, 350, 0, 556, [[0, '#0a1424'], [1, '#050b16']]); c.fill();
    c.strokeStyle = 'rgba(255,190,100,0.35)'; c.lineWidth = 1.5; c.stroke();
    neon(c, () => { rr(c, x + 3, 353, 52, 200, 14); }, 'rgba(95,240,214,0.35)', 1, 6);
  }
  function porthole(c, R, x, y, r, opt) {
    shadow(c, x, y + r + 10, r + 10, 6, 0.35);
    circ(c, x, y, r + 13); c.fillStyle = rad(c, x, y, r + 13, [[0.7, '#0a1526'], [1, '#1b3049']]); c.fill();
    circ(c, x, y, r + 8); c.fillStyle = lin(c, 0, y - r - 8, 0, y + r + 8, [[0, '#d8b072'], [0.5, '#8a6236'], [1, '#4a321c']]); c.fill();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; circ(c, x + Math.cos(a) * (r + 4.5), y + Math.sin(a) * (r + 4.5), 1.6); c.fillStyle = '#3a2814'; c.fill(); }
    c.save(); circ(c, x, y, r); c.clip();
    c.fillStyle = lin(c, 0, y - r, 0, y + r, [[0, '#050a1d'], [1, '#121c46']]); c.fillRect(x - r, y - r, r * 2, r * 2);
    glow(c, x + r * 0.3, y - r * 0.2, r * 1.2, opt.neb || '#7a5ad8', 0.32);
    glow(c, x - r * 0.4, y + r * 0.4, r, '#3fb0c8', 0.22);
    for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + R() * 0.6).toFixed(2) + ')'; const s = 0.6 + R() * 1.3; c.fillRect(x - r + R() * r * 2, y - r + R() * r * 2, s, s); }
    if (opt.planet) {
      const p = opt.planet;
      circ(c, x + p[0], y + p[1], p[2]);
      c.fillStyle = rad(c, x + p[0] - p[2] * 0.4, y + p[1] - p[2] * 0.4, p[2] * 1.4, [[0, p[3]], [0.6, shade(p[3], -0.4)], [1, '#05060f']]); c.fill();
      c.strokeStyle = rgba(shade(p[3], 0.4), 0.6); c.lineWidth = 1.2; c.beginPath(); c.ellipse(x + p[0], y + p[1], p[2] * 1.8, p[2] * 0.4, -0.3, 0, TAU); c.stroke();
    }
    c.fillStyle = 'rgba(200,240,255,0.08)'; poly(c, [[x - r, y - r * 0.2], [x - r * 0.2, y - r], [x + r * 0.15, y - r], [x - r, y + r * 0.2]]); c.fill();
    c.restore();
    circ(c, x, y, r); c.strokeStyle = 'rgba(2,6,14,0.8)'; c.lineWidth = 3; c.stroke();
    neon(c, () => { circ(c, x, y, r + 1.5); }, 'rgba(95,240,214,0.5)', 1.2, 6);
  }
  function sconce(c, x, y, s) {
    // small lantern-like wall lamp (static)
    glow(c, x, y + 6 * s, 46 * s, '#ffb347', 0.28);
    rr(c, x - 3 * s, y - 14 * s, 6 * s, 10 * s, 2 * s); c.fillStyle = '#3a2a18'; c.fill();
    ell(c, x, y + 4 * s, 7 * s, 9 * s); c.fillStyle = rad(c, x, y + 3 * s, 9 * s, [[0, '#fff6d6'], [0.5, '#ffc45c'], [1, '#c8661c']]); c.fill();
    c.strokeStyle = 'rgba(110,60,20,0.5)'; c.lineWidth = 0.8; ell(c, x, y + 4 * s, 3.5 * s, 9 * s); c.stroke();
    rr(c, x - 4 * s, y + 12 * s, 8 * s, 3 * s, 1.5 * s); c.fillStyle = '#3a2a18'; c.fill();
  }

  // ---------------------------------------------------------------- props
  // 萤光胶囊: a small lantern-capsule — glass body with a glowing firefly core between two brass caps
  function capsule(c, x, y, s, col, lit) {
    const w = 9 * s, h = 15 * s, top = y - h;
    if (lit) glow(c, x, y - h * 0.5, 13 * s, col, 0.3);
    rr(c, x - w / 2, top + 2.5 * s, w, h - 5 * s, w * 0.45);
    c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [[0, shade(col, -0.45)], [0.32, shade(col, 0.4)], [0.62, col], [1, shade(col, -0.55)]]); c.fill();
    c.fillStyle = 'rgba(255,255,240,0.9)'; ell(c, x, y - h * 0.5, w * 0.17, h * 0.15); c.fill();
    c.fillStyle = lin(c, 0, top, 0, top + 3.6 * s, [[0, '#f3d08a'], [1, '#8a5a24']]);
    rr(c, x - w * 0.56, top + 0.8 * s, w * 1.12, 3 * s, 1.3 * s); c.fill();
    c.fillStyle = lin(c, 0, y - 3.8 * s, 0, y, [[0, '#d9b06a'], [1, '#6a4418']]);
    rr(c, x - w * 0.56, y - 3.4 * s, w * 1.12, 3 * s, 1.3 * s); c.fill();
    c.strokeStyle = '#c9a060'; c.lineWidth = Math.max(0.7, 0.8 * s); c.beginPath(); c.arc(x, top + 0.8 * s, 2 * s, PI, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = Math.max(0.6, 0.8 * s); line(c, x - w * 0.24, top + 5 * s, x - w * 0.24, y - 6 * s);
  }
  function spray(c, x, y, s, col) {
    const w = 10 * s, h = 17 * s;
    rr(c, x - w / 2, y - h, w, h, 2.6 * s);
    c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [[0, shade(col, -0.35)], [0.35, shade(col, 0.3)], [1, shade(col, -0.45)]]); c.fill();
    c.fillStyle = 'rgba(250,246,232,0.85)'; c.fillRect(x - w / 2, y - h * 0.62, w, h * 0.3);
    c.fillStyle = shade(col, -0.3); circ(c, x, y - h * 0.47, 1.6 * s); c.fill();
    c.fillStyle = '#d6dde6'; c.fillRect(x - 1.8 * s, y - h - 3 * s, 3.6 * s, 3.2 * s);
    rr(c, x - 3.5 * s, y - h - 7.5 * s, 8.5 * s, 4.6 * s, 1.6 * s); c.fillStyle = lin(c, 0, y - h - 8 * s, 0, y - h - 3 * s, [[0, '#ffffff'], [1, '#9aa6b8']]); c.fill();
    c.fillStyle = '#7b8798'; c.fillRect(x + 4.8 * s, y - h - 6.6 * s, 2.2 * s, 1.8 * s);
    c.strokeStyle = '#9aa6b8'; c.lineWidth = 1.1 * s; c.beginPath(); c.moveTo(x + 1 * s, y - h - 3 * s); c.quadraticCurveTo(x + 4 * s, y - h - 1 * s, x + 3 * s, y - h + 3 * s); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 0.9 * s; line(c, x - w * 0.28, y - h + 3 * s, x - w * 0.28, y - 3 * s);
  }
  function flask(c, x, y, s, col) {
    const r = 7 * s;
    glow(c, x, y - r, r * 2.2, col, 0.18);
    c.beginPath(); c.moveTo(x - 2.6 * s, y - r * 2 - 7 * s); c.lineTo(x - 2.6 * s, y - r * 1.75); c.arc(x, y - r, r, -PI / 2 - 0.38, PI * 1.5 + 0.38 - TAU, true);
    c.lineTo(x + 2.6 * s, y - r * 2 - 7 * s); c.closePath();
    c.fillStyle = 'rgba(200,235,255,0.18)'; c.fill();
    c.save(); c.clip();
    c.fillStyle = lin(c, 0, y - r * 1.4, 0, y, [[0, shade(col, 0.35)], [1, shade(col, -0.25)]]); c.fillRect(x - r, y - r * 1.35, r * 2, r * 1.4);
    c.fillStyle = 'rgba(255,255,255,0.65)'; c.fillRect(x - r, y - r * 1.35, r * 2, 1);
    c.restore();
    c.strokeStyle = 'rgba(220,245,255,0.55)'; c.lineWidth = 0.9; c.stroke();
    rr(c, x - 3.2 * s, y - r * 2 - 10 * s, 6.4 * s, 4 * s, 1.2 * s); c.fillStyle = '#9a6a3a'; c.fill();
    c.fillStyle = 'rgba(255,255,255,0.6)'; ell(c, x - r * 0.42, y - r * 1.05, 1.3 * s, 2.6 * s, 0.3); c.fill();
  }
  function box3d(c, x, y, w, h, d, cols, deco) {
    // x,y: front-bottom-left; d: depth. Back face shifts towards the vanishing point, revealing a side.
    const sx = (CX - (x + w / 2)) * d * 0.0018, dy = d * 0.62;
    const tl = [x, y - h], tr = [x + w, y - h], btl = [x + sx, y - h - dy], btr = [x + w + sx, y - h - dy];
    if (sx > 0.5) { poly(c, [tr, [x + w, y], [x + w + sx, y - dy], btr]); c.fillStyle = cols.side; c.fill(); }
    else if (sx < -0.5) { poly(c, [tl, [x, y], [x + sx, y - dy], btl]); c.fillStyle = cols.side; c.fill(); }
    poly(c, [tl, tr, btr, btl]); c.fillStyle = cols.top; c.fill();
    c.fillStyle = cols.front; c.fillRect(x, y - h, w, h);
    if (deco) deco(x, y, w, h);
    c.strokeStyle = 'rgba(2,6,14,0.45)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y - h + 0.5, w - 1, h - 1);
    c.strokeStyle = 'rgba(255,240,210,0.22)'; line(c, tl[0] + 1, tl[1] + 0.5, tr[0] - 1, tr[1] + 0.5);
  }
  function woodCrate(c, x, y, w, h, d, base) {
    box3d(c, x, y, w, h, d, { front: lin(c, 0, y - h, 0, y, [[0, shade(base, 0.08)], [1, shade(base, -0.25)]]), top: shade(base, 0.22), side: shade(base, -0.38) }, () => {
      c.strokeStyle = rgba(shade(base, -0.5), 0.8); c.lineWidth = 1.2;
      for (let yy = y - h + h / 3; yy < y - 2; yy += h / 3) line(c, x + 2, yy, x + w - 2, yy);
      c.lineWidth = 4; c.strokeStyle = rgba(shade(base, -0.28), 0.95); line(c, x + 5, y - 5, x + w - 5, y - h + 5);
      c.lineWidth = 1; c.strokeStyle = rgba(shade(base, 0.25), 0.5); line(c, x + 6, y - 7, x + w - 7, y - h + 6);
      c.fillStyle = '#6d7686';
      for (const p of [[x, y - h], [x + w - 7, y - h], [x, y - 7], [x + w - 7, y - 7]]) c.fillRect(p[0], p[1], 7, 7);
      c.strokeStyle = 'rgba(30,20,10,0.6)'; c.lineWidth = 1.4; circ(c, x + w * 0.5, y - h * 0.5, Math.min(w, h) * 0.13); c.stroke();
    });
  }
  function metalCrate(c, x, y, w, h, d, base, accent) {
    box3d(c, x, y, w, h, d, { front: lin(c, 0, y - h, 0, y, [[0, shade(base, 0.12)], [1, shade(base, -0.3)]]), top: shade(base, 0.25), side: shade(base, -0.42) }, () => {
      rr(c, x + 5, y - h + 5, w - 10, h - 10, 4); c.strokeStyle = 'rgba(2,8,18,0.45)'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = rgba(accent, 0.9); c.fillRect(x + 5, y - h + 5, w - 10, 4);
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#1a1a1a' : accent; poly(c, [[x + w - 22 + i * 5, y - 5], [x + w - 18 + i * 5, y - 5], [x + w - 12 + i * 5, y - 14], [x + w - 16 + i * 5, y - 14]]); c.fill(); }
      c.fillStyle = 'rgba(2,8,18,0.5)'; rr(c, x + 10, y - h * 0.55, 14, 7, 2); c.fill();
    });
  }
  function barrel(c, x, y, r, h, base) {
    shadow(c, x, y, r * 1.3, 5, 0.5);
    c.fillStyle = lin(c, x - r, 0, x + r, 0, [[0, shade(base, -0.5)], [0.35, shade(base, 0.25)], [0.6, base], [1, shade(base, -0.6)]]);
    c.beginPath(); c.moveTo(x - r, y - h); c.lineTo(x - r, y); c.ellipse(x, y, r, r * 0.28, 0, PI, 0, true); c.lineTo(x + r, y - h); c.closePath(); c.fill();
    for (const k of [0.18, 0.82]) { c.strokeStyle = shade(base, -0.45); c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, y - h * k, r, r * 0.28, 0, 0, PI); c.stroke(); }
    ell(c, x, y - h, r, r * 0.28); c.fillStyle = shade(base, 0.15); c.fill(); c.strokeStyle = shade(base, -0.4); c.lineWidth = 1.5; c.stroke();
    ell(c, x + r * 0.35, y - h, r * 0.18, r * 0.07); c.fillStyle = shade(base, -0.5); c.fill();
  }
  function crystal(c, x, y, s, col, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0);
    const p = [[-s * 0.32, 0], [-s * 0.38, -s * 0.85], [0, -s * 1.3], [s * 0.38, -s * 0.85], [s * 0.32, 0]];
    poly(c, p); c.fillStyle = lin(c, -s * 0.4, 0, s * 0.4, 0, [[0, shade(col, 0.45)], [0.5, col], [1, shade(col, -0.45)]]); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 0.8; line(c, 0, -s * 1.25, -s * 0.05, -s * 0.1);
    c.restore();
  }
  function net(c, build, col, step) {
    c.save(); build(); c.clip();
    const b = 600;
    for (const sh of [[2, 'rgba(4,8,16,0.45)'], [0, col]]) {
      c.strokeStyle = sh[1]; c.lineWidth = sh[0] ? 1.6 : 1.1;
      for (let i = -b; i < b; i += step) {
        c.beginPath(); c.moveTo(i + sh[0], -10 + sh[0]); c.quadraticCurveTo(i + 300 + sh[0], 280, i + 600 + sh[0], 610); c.stroke();
        c.beginPath(); c.moveTo(i + 600 + sh[0], -10 + sh[0]); c.quadraticCurveTo(i + 300 + sh[0], 300, i + sh[0], 610); c.stroke();
      }
    }
    c.restore();
  }

  // ================================================================ SHOP 补给站
  const SHOP = { caps: [], bulbs: [], motes: null };
  const CAPCOL = ['#ffc451', '#5ff0d6', '#ff8fa8', '#b993ff', '#9dff8a'];

  function shopShelves(c, R) {
    // cabinet frame (warm wood) behind the counter
    const x0 = 272, x1 = 688, y0 = 146, y1 = 290;
    shadow(c, 480, y1, 230, 10, 0.5);
    rr(c, x0 - 8, y0 - 6, x1 - x0 + 16, y1 - y0 + 10, 8);
    c.fillStyle = lin(c, 0, y0, 0, y1, [[0, '#7a4c2a'], [1, '#4a2c16']]); c.fill();
    rr(c, x0, y0, x1 - x0, y1 - y0, 4);
    c.fillStyle = lin(c, 0, y0, 0, y1, [[0, '#18364a'], [0.5, '#102638'], [1, '#0b1a28']]); c.fill();
    // back-board slats
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1;
    for (let x = x0 + 14; x < x1; x += 18) line(c, x, y0 + 2, x, y1 - 2);
    glow(c, 480, y0 + 10, 260, '#ffc46a', 0.12);
    const shelves = [192, 238, 284];
    // dividers
    for (const dx of [412, 548]) {
      c.fillStyle = lin(c, dx - 4, 0, dx + 4, 0, [[0, '#4a2c16'], [0.5, '#9a6638'], [1, '#4a2c16']]); c.fillRect(dx - 4, y0, 8, y1 - y0);
    }
    // --- row 1: capsules
    let i = 0;
    for (let x = x0 + 14; x < 406; x += 15) { const col = CAPCOL[i++ % 5]; capsule(c, x, 190, 1.25, col, true); SHOP.caps.push([x, 178, col]); }
    // capsule pyramid in the centre section
    const pyr = [[0, 5], [1, 4], [2, 3], [3, 2]];
    for (const [row, n] of pyr) for (let k = 0; k < n; k++) {
      const x = 480 - ((n - 1) * 14) / 2 + k * 14, y = 190 - row * 10.5;
      const col = CAPCOL[(row + k) % 5]; capsule(c, x, y, 1.05, col, row === 3); if (row === 3) SHOP.caps.push([x, y - 8, col]);
    }
    for (let x = 562; x < x1 - 6; x += 15) { const col = CAPCOL[i++ % 5]; capsule(c, x, 190, 1.25, col, true); SHOP.caps.push([x, 178, col]); }
    // --- row 2: sprays, flasks, kits
    const sc = ['#5fd6c8', '#ff9f6a', '#8fd06a', '#7ab0ff', '#ffd15a', '#e08aff'];
    for (let k = 0; k < 7; k++) spray(c, 290 + k * 17, 236, 1.05, sc[k % 6]);
    const fc = ['#ff6f9a', '#5ff0d6', '#ffcf4a', '#a58bff'];
    for (let k = 0; k < 4; k++) flask(c, 432 + k * 32, 236, 1.15, fc[k]);
    for (let k = 0; k < 3; k++) {
      const bx = 562 + k * 40, col = ['#3f8f86', '#8a5a9a', '#b8763a'][k];
      rr(c, bx, 212, 34, 24, 3); c.fillStyle = lin(c, 0, 212, 0, 236, [[0, shade(col, 0.15)], [1, shade(col, -0.25)]]); c.fill();
      c.fillStyle = 'rgba(250,240,220,0.8)'; c.fillRect(bx + 13, 212, 8, 24);
      c.fillStyle = shade(col, 0.5); circ(c, bx + 17, 224, 3); c.fill();
    }
    // --- row 3: seed sacks, scroll tubes, tins, a sprout
    for (let k = 0; k < 3; k++) {
      const bx = 296 + k * 36, col = ['#c9a46a', '#b88f5a', '#d4b07a'][k];
      c.beginPath(); c.moveTo(bx - 14, 282); c.quadraticCurveTo(bx - 17, 258, bx - 8, 252); c.lineTo(bx + 8, 252); c.quadraticCurveTo(bx + 17, 258, bx + 14, 282); c.closePath();
      c.fillStyle = lin(c, bx - 15, 0, bx + 15, 0, [[0, shade(col, -0.3)], [0.4, shade(col, 0.15)], [1, shade(col, -0.4)]]); c.fill();
      c.strokeStyle = '#6a4a26'; c.lineWidth = 2; line(c, bx - 8, 255, bx + 8, 255);
      for (let s = 0; s < 4; s++) { c.fillStyle = CAPCOL[(s + k) % 5]; circ(c, bx - 5 + s * 3.5, 250 - (s % 2) * 2, 1.8); c.fill(); }
    }
    for (let k = 0; k < 4; k++) {
      const bx = 428 + k * 12;
      rr(c, bx, 248 - (k % 2) * 6, 9, 34 + (k % 2) * 6, 4); c.fillStyle = lin(c, bx, 0, bx + 9, 0, [[0, '#6a5a8a'], [0.5, '#b8a8e0'], [1, '#4a3a6a']]); c.fill();
      c.fillStyle = '#e8c27a'; c.fillRect(bx, 252 - (k % 2) * 6, 9, 2);
    }
    for (let k = 0; k < 3; k++) {
      const bx = 492 + k * 18;
      rr(c, bx, 262, 15, 20, 3); c.fillStyle = lin(c, bx, 0, bx + 15, 0, [[0, '#4a6a7a'], [0.4, '#a8c8d8'], [1, '#3a4a5a']]); c.fill();
      c.fillStyle = ['#ffc451', '#ff8fa8', '#5ff0d6'][k]; c.fillRect(bx, 268, 15, 5);
    }
    // sprout pot
    rr(c, 600, 262, 26, 20, 4); c.fillStyle = lin(c, 600, 0, 626, 0, [[0, '#8a4a2a'], [0.5, '#c8743a'], [1, '#6a3a1a']]); c.fill();
    for (let k = 0; k < 5; k++) {
      const a = -PI / 2 + (k - 2) * 0.45; c.fillStyle = k % 2 ? '#6fe0a0' : '#3fb878';
      ell(c, 613 + Math.cos(a) * 12, 258 + Math.sin(a) * 12, 9, 4, a); c.fill();
    }
    glow(c, 613, 248, 22, '#9dff8a', 0.18);
    // a stack of tins
    for (let k = 0; k < 3; k++) { rr(c, 640, 268 - k * 10, 34, 10, 3); c.fillStyle = k % 2 ? '#b8763a' : '#3f8f86'; c.fill(); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(642, 269 - k * 10, 30, 1.5); }
    // shelf boards with amber lip lights
    for (const sy of shelves) {
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x0, sy + 6, x1 - x0, 6);
      rr(c, x0 - 4, sy - 1, x1 - x0 + 8, 7, 2); c.fillStyle = lin(c, 0, sy - 1, 0, sy + 6, [[0, '#c48a52'], [1, '#6a3e1e']]); c.fill();
      neon(c, () => { c.beginPath(); c.moveTo(x0 + 2, sy + 6.5); c.lineTo(x1 - 2, sy + 6.5); }, 'rgba(255,196,110,0.55)', 1, 6);
    }
  }

  function shopAwning(c) {
    const x0 = 246, x1 = 714, yt = 100, yb = 134, n = 14;
    shadow(c, 480, 150, 240, 12, 0.45);
    // valance fabric: stripes widening downwards
    for (let i = 0; i < n; i++) {
      const tA = i / n, tB = (i + 1) / n;
      const ax = 258 + (702 - 258) * tA, bx = 258 + (702 - 258) * tB, cx2 = x0 + (x1 - x0) * tB, dx = x0 + (x1 - x0) * tA;
      const amber = i % 2 === 0, base = amber ? '#e8953a' : '#f3e4c4';
      c.beginPath(); c.moveTo(ax, yt); c.lineTo(bx, yt); c.lineTo(cx2, yb);
      c.quadraticCurveTo((cx2 + dx) / 2, yb + 16, dx, yb); c.closePath();
      c.fillStyle = lin(c, dx, 0, cx2, 0, [[0, shade(base, -0.18)], [0.45, shade(base, 0.08)], [1, shade(base, -0.22)]]); c.fill();
      c.fillStyle = lin(c, 0, yt, 0, yb + 14, [[0, 'rgba(255,255,255,0.12)'], [0.6, 'rgba(0,0,0,0)'], [1, 'rgba(40,10,0,0.25)']]); c.fill();
      // little tassel at each scallop tip
      c.fillStyle = '#ffd88a'; circ(c, dx, yb + 1, 2); c.fill();
    }
    c.fillStyle = '#ffd88a'; circ(c, x1, yb + 1, 2); c.fill();
    // brass rod and its end finials
    rr(c, 240, yt - 6, 480, 8, 4); c.fillStyle = lin(c, 0, yt - 6, 0, yt + 2, [[0, '#ffe2a2'], [0.5, '#c8913e'], [1, '#6a4418']]); c.fill();
    for (const ex of [238, 722]) { circ(c, ex, yt - 2, 6); c.fillStyle = rad(c, ex - 2, yt - 4, 7, [[0, '#fff0c0'], [1, '#9a6424']]); c.fill(); }
    // emblem medallion: a lantern-capsule in a ring (no text)
    const ex = 480, ey = 118;
    circ(c, ex, ey, 15); c.fillStyle = '#16304a'; c.fill();
    c.strokeStyle = '#ffd88a'; c.lineWidth = 2; c.stroke();
    capsule(c, ex, ey + 8, 1.0, '#ffc451', true);
    // under-awning light strip on the cabinet
    neon(c, () => { c.beginPath(); c.moveTo(270, 146); c.lineTo(690, 146); }, 'rgba(255,210,140,0.8)', 2, 10);
    c.save(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = lin(c, 0, 146, 0, 290, [[0, 'rgba(255,190,110,0.20)'], [1, 'rgba(255,190,110,0)']]); c.fillRect(272, 146, 416, 144);
    c.restore();
    // string-light wire (bulbs are live)
    c.strokeStyle = 'rgba(30,20,12,0.85)'; c.lineWidth = 1.2; c.beginPath();
    SHOP.bulbs.length = 0;
    for (let k = 0; k <= 40; k++) { const t = k / 40, x = 262 + 436 * t, y = 150 + 16 * 4 * t * (1 - t); k ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
    for (let k = 1; k < 16; k++) { const t = k / 16, x = 262 + 436 * t, y = 150 + 16 * 4 * t * (1 - t); SHOP.bulbs.push([x, y + 3, k]); c.fillStyle = '#3a2a1a'; c.fillRect(x - 1.5, y - 1, 3, 3); }
  }

  function shopCounter(c, R) {
    const yTop = 286, yF = 300, yB = 378;
    shadow(c, 480, yB + 2, 268, 16, 0.7);
    // posts holding the awning
    for (const px of [256, 704]) {
      c.fillStyle = lin(c, px - 5, 0, px + 5, 0, [[0, '#4a2c16'], [0.45, '#b07a48'], [1, '#3a200e']]); c.fillRect(px - 5, 100, 10, yTop - 100);
      for (let y = 120; y < yTop - 10; y += 40) { c.fillStyle = 'rgba(255,220,160,0.25)'; c.fillRect(px - 5, y, 10, 2); }
    }
    // counter top (polished wood seen slightly from above)
    poly(c, [[258, yTop], [702, yTop], [714, yF], [246, yF]]);
    c.fillStyle = lin(c, 0, yTop, 0, yF, [[0, '#8a5630'], [1, '#c48850']]); c.fill();
    c.save(); poly(c, [[258, yTop], [702, yTop], [714, yF], [246, yF]]); c.clip();
    for (let k = 0; k < 9; k++) { c.strokeStyle = 'rgba(70,36,14,0.25)'; c.lineWidth = 1; const yy = yTop + 2 + k * 1.5; line(c, 250, yy + R() * 2, 710, yy + R() * 2); }
    glow(c, 360, yF - 6, 60, '#ffd890', 0.22); glow(c, 610, yF - 6, 60, '#ffd890', 0.18);
    c.restore();
    rr(c, 244, yF - 2, 472, 7, 3); c.fillStyle = lin(c, 0, yF - 2, 0, yF + 5, [[0, '#ffe2a8'], [0.4, '#c8904e'], [1, '#5a3418']]); c.fill();
    // front face
    rr(c, 250, yF + 5, 460, yB - yF - 9, 6);
    c.fillStyle = lin(c, 0, yF + 5, 0, yB, [[0, '#234c64'], [1, '#132c40']]); c.fill();
    // wooden slat panels left & right
    for (const [px0, px1] of [[262, 410], [550, 698]]) {
      rr(c, px0, yF + 14, px1 - px0, 50, 5); c.fillStyle = '#3a2412'; c.fill();
      c.save(); rr(c, px0, yF + 14, px1 - px0, 50, 5); c.clip();
      for (let x = px0; x < px1; x += 11) {
        c.fillStyle = lin(c, x, 0, x + 10, 0, [[0, '#7a4a26'], [0.5, '#b0743e'], [1, '#6a3c1c']]); c.fillRect(x + 1, yF + 14, 9, 50);
      }
      c.fillStyle = lin(c, 0, yF + 14, 0, yF + 64, [[0, 'rgba(255,210,150,0.18)'], [1, 'rgba(0,0,0,0.25)']]); c.fillRect(px0, yF + 14, px1 - px0, 50);
      c.restore();
      rr(c, px0, yF + 14, px1 - px0, 50, 5); c.strokeStyle = '#5ff0d6'; c.globalAlpha = 0.35; c.lineWidth = 1.5; c.stroke(); c.globalAlpha = 1;
      // brass medallion with capsule silhouette
      const mx = (px0 + px1) / 2, my = yF + 39;
      circ(c, mx, my, 13); c.fillStyle = rad(c, mx - 4, my - 4, 16, [[0, '#ffe8b0'], [0.6, '#c8913e'], [1, '#6a4418']]); c.fill();
      rr(c, mx - 3.5, my - 7, 7, 14, 3.5); c.fillStyle = '#5a3a18'; c.fill();
      c.fillStyle = '#ffe8b0'; circ(c, mx, my, 1.6); c.fill();
    }
    // central display window full of capsules
    rr(c, 418, yF + 12, 124, 54, 8); c.fillStyle = '#0a1a28'; c.fill();
    c.save(); rr(c, 418, yF + 12, 124, 54, 8); c.clip();
    c.fillStyle = lin(c, 0, yF + 12, 0, yF + 66, [[0, '#123a4a'], [1, '#0a1a28']]); c.fillRect(418, yF + 12, 124, 54);
    glow(c, 480, yF + 52, 70, '#ffc451', 0.25);
    for (let k = 0; k < 7; k++) capsule(c, 432 + k * 16, yF + 62, 1.35, CAPCOL[(k + 2) % 5], true);
    for (let k = 0; k < 6; k++) capsule(c, 440 + k * 16, yF + 40, 1.0, CAPCOL[k % 5], false);
    c.fillStyle = 'rgba(210,245,255,0.10)'; poly(c, [[430, yF + 12], [462, yF + 12], [436, yF + 66], [404, yF + 66]]); c.fill();
    c.fillStyle = 'rgba(210,245,255,0.06)'; poly(c, [[476, yF + 12], [488, yF + 12], [462, yF + 66], [450, yF + 66]]); c.fill();
    c.restore();
    rr(c, 418, yF + 12, 124, 54, 8); c.strokeStyle = '#d8a860'; c.lineWidth = 2.5; c.stroke();
    // kick plate + warm under-glow spilling on the floor
    rr(c, 254, yB - 12, 452, 12, 4); c.fillStyle = '#0a1622'; c.fill();
    neon(c, () => { c.beginPath(); c.moveTo(262, yB - 1); c.lineTo(698, yB - 1); }, 'rgba(255,190,100,0.9)', 2, 12);
    eglow(c, 480, yB + 8, 250, 26, '#ffb347', 0.22);
  }

  function shopCounterItems(c, R) {
    const y = 293;
    // brass service bell
    shadow(c, 290, y + 1, 14, 3, 0.5);
    rr(c, 278, y - 3, 24, 4, 2); c.fillStyle = '#5a3a18'; c.fill();
    c.beginPath(); c.arc(290, y - 3, 10, PI, TAU); c.closePath(); c.fillStyle = rad(c, 286, y - 9, 12, [[0, '#fff2c0'], [0.5, '#d8a048'], [1, '#7a4a18']]); c.fill();
    c.fillStyle = '#d8a048'; circ(c, 290, y - 14, 2); c.fill();
    // tray of capsules
    shadow(c, 352, y + 1, 36, 4, 0.5);
    poly(c, [[320, y - 6], [384, y - 6], [388, y], [316, y]]); c.fillStyle = '#4a2c16'; c.fill();
    for (let k = 0; k < 6; k++) { c.save(); c.translate(326 + k * 10.5, y - 6); c.rotate(-PI / 2 + 0.12); capsule(c, 0, 5, 0.75, CAPCOL[k % 5], true); c.restore(); }
    // open ledger with scribbles
    shadow(c, 432, y + 1, 30, 4, 0.5);
    poly(c, [[404, y - 2], [430, y - 8], [432, y], [406, y + 3]]); c.fillStyle = '#efe4c8'; c.fill();
    poly(c, [[432, y], [434, y - 8], [460, y - 2], [458, y + 3]]); c.fillStyle = '#f8f0d8'; c.fill();
    c.strokeStyle = 'rgba(80,60,40,0.55)'; c.lineWidth = 0.8;
    for (let k = 0; k < 3; k++) { line(c, 410, y - 3 + k * 1.8, 426, y - 6 + k * 1.8); line(c, 438, y - 6 + k * 1.8, 454, y - 3 + k * 1.8); }
    c.strokeStyle = '#7a4a26'; c.lineWidth = 1.5; line(c, 448, y - 12, 458, y - 2);
    // register terminal (glyph screen, keypad)
    shadow(c, 590, y + 1, 34, 4, 0.6);
    poly(c, [[562, y], [618, y], [612, y - 18], [568, y - 18]]); c.fillStyle = lin(c, 0, y - 18, 0, y, [[0, '#3a6a86'], [1, '#1a3448']]); c.fill();
    for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) { c.fillStyle = (k + j) % 3 ? '#9ab8c8' : '#ffc451'; c.fillRect(574 + k * 9, y - 14 + j * 6, 6, 3.5); }
    rr(c, 568, y - 50, 44, 30, 5); c.fillStyle = '#2a4a60'; c.fill();
    rr(c, 572, y - 46, 36, 22, 3); c.fillStyle = '#0a2a30'; c.fill();
    c.strokeStyle = '#5ff0d6'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(576, y - 30); c.lineTo(584, y - 36); c.lineTo(592, y - 32); c.lineTo(602, y - 40); c.stroke();
    c.fillStyle = '#ffc451'; circ(c, 580, y - 41, 2); c.fill(); circ(c, 586, y - 41, 2); c.fill();
    glow(c, 590, y - 35, 30, '#5ff0d6', 0.18);
    // jar of glowing seeds
    shadow(c, 646, y + 1, 14, 3, 0.5);
    rr(c, 634, y - 26, 24, 26, 6); c.fillStyle = 'rgba(190,230,255,0.22)'; c.fill();
    c.save(); rr(c, 634, y - 26, 24, 26, 6); c.clip();
    for (let k = 0; k < 18; k++) { c.fillStyle = CAPCOL[k % 5]; circ(c, 637 + R() * 18, y - 3 - R() * 15, 2.2); c.fill(); }
    c.restore();
    glow(c, 646, y - 12, 22, '#ffc451', 0.25);
    rr(c, 632, y - 31, 28, 6, 2); c.fillStyle = '#b07a48'; c.fill();
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(638, y - 22, 2, 16);
    // pot of glowing moss-flowers at the end
    rr(c, 676, y - 16, 20, 16, 4); c.fillStyle = '#5a7a8a'; c.fill();
    for (let k = 0; k < 4; k++) { const a = -PI / 2 + (k - 1.5) * 0.5; c.strokeStyle = '#3fa070'; c.lineWidth = 1.5; line(c, 686, y - 16, 686 + Math.cos(a) * 16, y - 16 + Math.sin(a) * 16); c.fillStyle = '#ffe28a'; circ(c, 686 + Math.cos(a) * 16, y - 16 + Math.sin(a) * 16, 2.6); c.fill(); }
    glow(c, 686, y - 30, 20, '#ffe28a', 0.2);
  }

  function shopCargo(c, R) {
    // stacked cargo under a net, in the left bay
    shadow(c, 150, 374, 100, 10, 0.7);
    woodCrate(c, 70, 372, 88, 70, 22, '#8a5a32');
    metalCrate(c, 158, 372, 70, 52, 18, '#2f6a78', '#ffc451');
    woodCrate(c, 82, 302, 60, 42, 16, '#9a6a3a');
    barrel(c, 196, 320, 18, 34, '#7a4a7a');
    // a sack of capsules slumped against the crates
    c.beginPath(); c.moveTo(150, 374); c.quadraticCurveTo(140, 340, 160, 330); c.quadraticCurveTo(176, 326, 182, 340); c.quadraticCurveTo(190, 360, 186, 374); c.closePath();
    c.fillStyle = lin(c, 140, 0, 190, 0, [[0, '#8a6a42'], [0.5, '#d0aa72'], [1, '#7a5a32']]); c.fill();
    for (let k = 0; k < 5; k++) { c.fillStyle = CAPCOL[k % 5]; circ(c, 160 + k * 4, 331 - (k % 2) * 2, 2); c.fill(); }
    // cargo net draped over the wooden pair
    net(c, () => {
      c.beginPath(); c.moveTo(72, 372); c.lineTo(72, 300); c.lineTo(84, 292); c.lineTo(86, 252); c.lineTo(150, 252); c.lineTo(152, 290); c.lineTo(166, 300); c.lineTo(160, 372); c.closePath();
    }, 'rgba(222,190,128,0.6)', 19);
    c.strokeStyle = '#c8a46a'; c.lineWidth = 3; c.beginPath(); c.moveTo(86, 252); c.quadraticCurveTo(118, 246, 150, 252); c.stroke();
    // blank paper tag
    c.save(); c.translate(204, 286); c.rotate(0.2); rr(c, -7, 0, 14, 18, 2); c.fillStyle = '#efe2c2'; c.fill(); c.strokeStyle = 'rgba(80,60,30,0.5)'; c.lineWidth = 0.8; line(c, -4, 6, 4, 6); line(c, -4, 10, 2, 10); c.restore();
  }

  function shopChalkboard(c, R) {
    const x = 758, y = 104, w = 116, h = 70;
    c.strokeStyle = 'rgba(160,170,190,0.8)'; c.lineWidth = 1.2;
    line(c, x + 14, y, x + 30, 66); line(c, x + w - 14, y, x + w - 30, 66);
    shadow(c, x + w / 2, y + h + 6, w * 0.5, 5, 0.35);
    rr(c, x - 5, y - 5, w + 10, h + 10, 6); c.fillStyle = lin(c, 0, y, 0, y + h, [[0, '#a8743e'], [1, '#5a3418']]); c.fill();
    rr(c, x, y, w, h, 3); c.fillStyle = lin(c, x, y, x + w, y + h, [[0, '#24403a'], [1, '#16302c']]); c.fill();
    c.save(); rr(c, x, y, w, h, 3); c.clip();
    for (let k = 0; k < 5; k++) { c.fillStyle = 'rgba(230,240,230,0.05)'; ell(c, x + R() * w, y + R() * h, 18 + R() * 20, 6 + R() * 6, R()); c.fill(); }
    const ch = 'rgba(236,242,228,0.86)';
    c.strokeStyle = ch; c.fillStyle = ch; c.lineWidth = 1.3;
    // header wave + star
    c.beginPath(); for (let k = 0; k <= 20; k++) { const xx = x + 18 + k * 4, yy = y + 9 + Math.sin(k * 1.3) * 1.6; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();
    // three rows: icon · dotted leader · coin glyphs
    for (let r = 0; r < 3; r++) {
      const ry = y + 24 + r * 15;
      if (r === 0) { rr(c, x + 9, ry - 6, 6, 11, 3); c.stroke(); line(c, x + 9, ry - 3, x + 15, ry - 3); }
      else if (r === 1) { rr(c, x + 9, ry - 4, 6, 9, 1.5); c.stroke(); line(c, x + 10, ry - 7, x + 14, ry - 7); }
      else { poly(c, [[x + 12, ry - 7], [x + 16, ry - 1], [x + 12, ry + 5], [x + 8, ry - 1]]); c.stroke(); }
      for (let k = 0; k < 9; k++) { circ(c, x + 24 + k * 6, ry, 0.7); c.fill(); }
      const n = r + 1;
      for (let k = 0; k < n; k++) { circ(c, x + 88 + k * 8, ry, 3); c.stroke(); circ(c, x + 88 + k * 8, ry, 0.8); c.fill(); }
    }
    // a little drawn capsule doodle with rays
    c.lineWidth = 1; for (let k = 0; k < 5; k++) { const a = -PI / 2 + (k - 2) * 0.5; line(c, x + w - 12 + Math.cos(a) * 6, y + 10 + Math.sin(a) * 6, x + w - 12 + Math.cos(a) * 9, y + 10 + Math.sin(a) * 9); }
    c.restore();
    c.fillStyle = '#e8e8dc'; c.fillRect(x + 8, y + h - 3, 10, 3);
  }

  function shopMachine(c, R) {
    // ore assay hopper for the mineral trade, right bay
    const x0 = 750, x1 = 886, yb = 374;
    shadow(c, 818, yb + 2, 80, 9, 0.7);
    // cabinet
    rr(c, x0, 288, x1 - x0, yb - 288, 12);
    c.fillStyle = lin(c, x0, 0, x1, 0, [[0, '#14303e'], [0.3, '#2f6476'], [0.55, '#24505f'], [1, '#0e2230']]); c.fill();
    c.fillStyle = lin(c, 0, 288, 0, 296, [[0, '#ffe0a0'], [1, '#8a5a24']]); rr(c, x0 - 2, 286, x1 - x0 + 4, 8, 4); c.fill();
    // gauge
    circ(c, 782, 324, 14); c.fillStyle = '#d8a860'; c.fill(); circ(c, 782, 324, 11); c.fillStyle = '#f4ecd8'; c.fill();
    c.strokeStyle = '#5a3a18'; c.lineWidth = 1; for (let k = 0; k < 7; k++) { const a = PI * 0.8 + (k / 6) * PI * 1.4; line(c, 782 + Math.cos(a) * 8, 324 + Math.sin(a) * 8, 782 + Math.cos(a) * 10, 324 + Math.sin(a) * 10); }
    SHOP.gauge = [782, 324];
    // screen
    rr(c, 806, 308, 66, 30, 5); c.fillStyle = '#071a1e'; c.fill(); c.strokeStyle = 'rgba(95,240,214,0.6)'; c.lineWidth = 1.2; c.stroke();
    SHOP.screen = [806, 308, 66, 30];
    // coin tray
    rr(c, 786, 348, 64, 16, 6); c.fillStyle = '#0a1820'; c.fill();
    for (let k = 0; k < 6; k++) { ell(c, 796 + k * 9 + R() * 3, 358 - (k % 2) * 2, 4.5, 2.2); c.fillStyle = k % 2 ? '#ffd15a' : '#e8b040'; c.fill(); }
    // side lever
    c.strokeStyle = '#a0a8b8'; c.lineWidth = 3; line(c, x1 - 4, 330, x1 + 8, 304);
    circ(c, x1 + 8, 302, 5); c.fillStyle = '#ff7a5a'; c.fill();
    // glass dome hopper with crystals
    const dx = 818, dTop = 196, dB = 288;
    c.save();
    c.beginPath(); c.moveTo(dx - 56, dB); c.lineTo(dx - 56, dTop + 56); c.arc(dx, dTop + 56, 56, PI, TAU); c.lineTo(dx + 56, dB); c.closePath();
    c.fillStyle = 'rgba(150,220,255,0.10)'; c.fill();
    c.clip();
    glow(c, dx, dB - 20, 80, '#b993ff', 0.25);
    const cc = ['#b993ff', '#5ff0d6', '#ff8fa8', '#ffc451', '#7ab0ff'];
    for (let k = 0; k < 26; k++) { const px = dx - 50 + R() * 100, py = dB - 2 - R() * 26 * (1 - Math.abs(px - dx) / 70); crystal(c, px, py + 4, 9 + R() * 9, cc[k % 5], (R() - 0.5) * 1.2); }
    c.restore();
    c.beginPath(); c.moveTo(dx - 56, dB); c.lineTo(dx - 56, dTop + 56); c.arc(dx, dTop + 56, 56, PI, TAU); c.lineTo(dx + 56, dB);
    c.strokeStyle = 'rgba(200,240,255,0.55)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.arc(dx, dTop + 56, 48, PI * 1.12, PI * 1.42); c.lineTo(dx - 40, dTop + 70); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 3; c.beginPath(); c.arc(dx, dTop + 56, 50, PI * 1.15, PI * 1.38); c.stroke();
    // brass crown with balance beam
    rr(c, dx - 8, dTop - 12, 16, 14, 4); c.fillStyle = '#c8913e'; c.fill();
    c.strokeStyle = '#d8a860'; c.lineWidth = 3; line(c, dx - 34, dTop - 14, dx + 34, dTop - 10);
    c.lineWidth = 1; c.strokeStyle = '#d8a860';
    for (const s of [[-34, -14], [34, -10]]) { line(c, dx + s[0], dTop + s[1], dx + s[0] - 8, dTop + s[1] + 14); line(c, dx + s[0], dTop + s[1], dx + s[0] + 8, dTop + s[1] + 14); c.beginPath(); c.ellipse(dx + s[0], dTop + s[1] + 15, 10, 3, 0, 0, PI); c.fillStyle = '#b07a3a'; c.fill(); }
    crystal(c, dx - 36, dTop + 2, 8, '#5ff0d6', -0.3); crystal(c, dx + 31, dTop + 6, 7, '#ff8fa8', 0.2); crystal(c, dx + 38, dTop + 6, 6, '#ffc451', 0.4);
    circ(c, dx, dTop - 14, 4); c.fillStyle = '#ffe0a0'; c.fill();
    SHOP.dome = [dx, dB - 20];
  }

  function shopForeground(c, R) {
    // bottom-left: the corner of a crate and a rope coil, out of focus
    c.save(); c.filter = 'blur(1.2px)';
    // crate corner: top face + front with planks and a brass corner
    poly(c, [[-10, 574], [104, 570], [120, 584], [-10, 590]]); c.fillStyle = '#9a6a3a'; c.fill();
    c.fillStyle = lin(c, 0, 584, 0, 600, [[0, '#6a4222'], [1, '#2a180c']]); c.fillRect(-10, 586, 132, 14);
    poly(c, [[104, 570], [120, 584], [120, 600], [104, 600]]); c.fillStyle = '#4a2c14'; c.fill();
    c.strokeStyle = 'rgba(40,22,8,0.6)'; c.lineWidth = 1.2; line(c, -10, 581, 110, 577);
    c.fillStyle = '#c8a060'; poly(c, [[96, 570], [104, 570], [120, 584], [112, 585]]); c.fill();
    c.fillStyle = 'rgba(255,220,160,0.4)'; poly(c, [[-10, 574], [104, 570], [105, 571.5], [-10, 575.5]]); c.fill();
    // coil of rope seen from above, beside it
    for (let k = 0; k < 5; k++) { c.strokeStyle = k % 2 ? '#8a6438' : '#c8a46a'; c.lineWidth = 4; ell(c, 190, 588, 44 - k * 7, 11 - k * 1.7); c.stroke(); }
    c.strokeStyle = '#c8a46a'; c.lineWidth = 4; c.beginPath(); c.moveTo(232, 590); c.quadraticCurveTo(252, 584, 262, 600); c.stroke();
    // bottom-right: basket of glowing fruit
    c.beginPath(); c.moveTo(780, 600); c.lineTo(790, 572); c.lineTo(890, 572); c.lineTo(900, 600); c.closePath();
    c.fillStyle = lin(c, 0, 572, 0, 600, [[0, '#8a6036'], [1, '#3a2410']]); c.fill();
    c.strokeStyle = 'rgba(40,20,8,0.6)'; c.lineWidth = 1.5; for (let x = 796; x < 890; x += 9) line(c, x, 574, x + 3, 600);
    for (let k = 0; k < 7; k++) { const fx = 800 + k * 13, fy = 568 + (k % 2) * 3; circ(c, fx, fy, 7); c.fillStyle = rad(c, fx - 2, fy - 2, 8, [[0, '#fff4b8'], [0.6, CAPCOL[k % 5]], [1, shade(CAPCOL[k % 5], -0.5)]]); c.fill(); }
    c.restore();
    glow(c, 845, 570, 50, '#ffc451', 0.16);
  }

  function shopRug(c, R) {
    // woven welcome rug under the counter marker: wine field, amber border, teal medallion, fringes
    const u0 = 368, u1 = 592, v0 = 3.0, v1 = 7.7;
    const q = (u, v) => fp(u, v);
    shadow(c, 480, rowAt(v1) + 2, 170, 8, 0.35);
    fquad(c, u0, v0, u1, v1); c.fillStyle = lin(c, 0, rowAt(v0), 0, rowAt(v1), [[0, '#4a2232'], [1, '#5e2a3a']]); c.fill();
    fquad(c, u0 + 10, v0 + 0.25, u1 - 10, v1 - 0.25); c.fillStyle = '#9a6234'; c.fill();
    fquad(c, u0 + 16, v0 + 0.4, u1 - 16, v1 - 0.4); c.fillStyle = lin(c, 0, rowAt(v0), 0, rowAt(v1), [[0, '#6a2a3a'], [1, '#7a3242']]); c.fill();
    // border lozenges
    c.fillStyle = 'rgba(255,214,140,0.42)';
    for (let k = 0; k < 13; k++) { const u = u0 + 22 + k * ((u1 - u0 - 44) / 12); for (const v of [v0 + 0.32, v1 - 0.32]) { const p = q(u, v); poly(c, [[p[0], p[1] - 2.2], [p[0] + 4, p[1]], [p[0], p[1] + 2.2], [p[0] - 4, p[1]]]); c.fill(); } }
    // teal medallion and corner sprigs
    c.save(); c.beginPath(); fring(c, 480, 5.35, 64, 1.55, 0, TAU, 40); c.closePath();
    c.fillStyle = '#1f5a62'; c.fill(); c.strokeStyle = 'rgba(255,214,140,0.7)'; c.lineWidth = 2; c.stroke(); c.restore();
    c.beginPath(); fring(c, 480, 5.35, 40, 0.98, 0, TAU, 32); c.closePath(); c.strokeStyle = 'rgba(255,214,140,0.45)'; c.lineWidth = 1.2; c.stroke();
    for (const [u, v] of [[u0 + 40, v0 + 0.9], [u1 - 40, v0 + 0.9], [u0 + 40, v1 - 0.9], [u1 - 40, v1 - 0.9]]) {
      const p = q(u, v); c.fillStyle = 'rgba(95,240,214,0.35)';
      for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU; ell(c, p[0] + Math.cos(a) * 6, p[1] + Math.sin(a) * 2.6, 5, 2, a); c.fill(); }
    }
    // woven texture
    c.save(); fquad(c, u0, v0, u1, v1); c.clip();
    c.strokeStyle = 'rgba(0,0,0,0.08)'; c.lineWidth = 1;
    for (let v = v0; v < v1; v += 0.18) { const a = q(u0, v), b = q(u1, v); line(c, a[0], a[1], b[0], b[1]); }
    c.restore();
    // fringes
    c.strokeStyle = 'rgba(236,214,170,0.75)'; c.lineWidth = 1.2;
    for (let k = 0; k <= 30; k++) { const u = u0 + 4 + k * ((u1 - u0 - 8) / 30); const a = q(u, v1), b = q(u, v1 + 0.28); line(c, a[0], a[1], b[0], b[1]); const d = q(u, v0), e = q(u, v0 - 0.22); line(c, d[0], d[1], e[0], e[1]); }
  }

  function paintShop(c, rnd) {
    const R = rnd(4021);
    SHOP.caps.length = 0;
    // --- back wall
    c.fillStyle = lin(c, 0, 0, 0, FY, [[0, '#091427'], [0.4, '#10233c'], [1, '#17344e']]); c.fillRect(0, 0, W, FY);
    glow(c, 480, 230, 460, '#ff9a3c', 0.08);
    // side-bay panels and an upper conduit run
    wallPanel(c, 72, 120, 150, 214, R, '#1a3550'); wallPanel(c, 738, 120, 150, 214, R, '#1a3550');
    wallPanel(c, -40, 110, 70, 230, R, '#14293f'); wallPanel(c, 930, 110, 70, 230, R, '#14293f');
    pipeH(c, 0, 960, 52, 5, '#4a6a86'); pipeH(c, 0, 960, 64, 3.5, '#8a6a42');
    // conduits down the outer hull walls, with a warm vent and a little valve
    for (const [px, d] of [[16, 1], [944, -1]]) {
      pipeV(c, px, 70, FY - 6, 5, '#4a6a86'); pipeV(c, px + d * 14, 90, FY - 6, 3.5, '#8a6a42');
      rr(c, px - 10, 236, 20, 40, 5); c.fillStyle = '#0a1422'; c.fill();
      for (let k = 0; k < 5; k++) { c.fillStyle = 'rgba(255,170,80,' + (0.25 + k * 0.08).toFixed(2) + ')'; c.fillRect(px - 7, 241 + k * 7, 14, 3); }
      glow(c, px, 256, 34, '#ff9a3c', 0.18);
      c.strokeStyle = '#d86a4a'; c.lineWidth = 2.5; circ(c, px + d * 14, 180, 6); c.stroke(); line(c, px + d * 14 - 6, 180, px + d * 14 + 6, 180);
    }
    // calm dark recess above the stall, under the room banner
    rr(c, 262, 44, 436, 60, 14); c.fillStyle = 'rgba(4,10,22,0.45)'; c.fill();
    for (const lx of [300, 660]) sconce(c, lx, 74, 0.9);
    porthole(c, R, 146, 182, 40, { neb: '#d85a9a', planet: [14, 12, 10, '#ffb36a'] });
    // --- ribbed hull frames and arches
    archBand(c, 52, 240, 118, 48, 16, '#ffb347');
    archBand(c, 720, 908, 118, 48, 16, '#ffb347');
    archBand(c, 240, 720, 112, 22, 18, '#5ff0d6');
    for (const rx of [52, 240, 720, 908]) ribV(c, rx, 104, FY, 32, rx === 240 || rx === 720 ? '#5ff0d6' : '#ffb347');
    // --- stall
    shopShelves(c, R);
    shopAwning(c);
    shopChalkboard(c, R);
    // --- floor
    deck(c, R, { far: '#33506c', near: '#273f5a', gap: '#14243a', tw: 84, vary: 0.05, bolts: true });
    shopRug(c, R);
    // skirting
    c.fillStyle = lin(c, 0, FY - 8, 0, FY + 4, [[0, '#0c1a2c'], [1, '#060d18']]); c.fillRect(0, FY - 8, W, 12);
    neon(c, () => { c.beginPath(); c.moveTo(0, FY - 7); c.lineTo(W, FY - 7); }, 'rgba(95,240,214,0.55)', 1.2, 8);
    c.fillStyle = lin(c, 0, FY + 4, 0, FY + 40, [[0, 'rgba(0,0,0,0.35)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, FY + 4, W, 36);
    // light pools on the floor
    eglow(c, 146, 400, 120, 26, '#ffb347', 0.10);
    eglow(c, 818, 392, 110, 22, '#b993ff', 0.10);
    for (const gx of [256, 704]) { eglow(c, gx, 410, 10, 34, '#ffb347', 0.10); }
    eglow(c, 480, 396, 380, 70, '#ffb347', 0.07);
    eglow(c, 146, 420, 12, 40, '#ffb347', 0.07);
    // --- props on the floor strip
    shopCargo(c, R);
    shopMachine(c, R);
    shopCounter(c, R);
    shopCounterItems(c, R);
    reflect(c, 246, 378, 470, 46, 0.16);
    reflect(c, 748, 374, 140, 34, 0.12);
    doorNiche(c, 'left'); doorNiche(c, 'right');
    // floor sheen and foreground
    c.save(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = lin(c, 0, 380, 0, 600, [[0, 'rgba(120,190,255,0.05)'], [1, 'rgba(120,190,255,0)']]); c.fillRect(0, 380, W, 220);
    c.restore();
    shopForeground(c, R);
    vignette(c, 0.55, 300);
  }

  function liveShop(c, t, rnd) {
    if (!SHOP.motes) {
      const R = rnd(911);
      SHOP.motes = []; for (let i = 0; i < 18; i++) SHOP.motes.push([250 + R() * 460, R() * 200, 6 + R() * 10, R() * TAU]);
      SHOP.pstars = []; for (let i = 0; i < 10; i++) SHOP.pstars.push([R() * 80, R() * 80, 3 + R() * 5, R() * TAU]);
      SHOP.tw = []; for (let i = 0; i < 9 && SHOP.caps.length; i++) SHOP.tw.push(SHOP.caps[Math.floor(R() * SHOP.caps.length)].concat([R() * TAU]));
    }
    // porthole stars drifting past
    c.save(); circ(c, 146, 182, 40); c.clip();
    for (const s of SHOP.pstars) { const x = 106 + (((s[0] - t * s[2]) % 80) + 80) % 80, a = 0.5 + 0.5 * Math.sin(t * 2 + s[3]); c.fillStyle = 'rgba(255,255,255,' + (0.35 + 0.5 * a).toFixed(2) + ')'; c.fillRect(x, 142 + s[1], 1.6, 1.6); }
    c.restore();
    // capsule shelf twinkle
    for (const p of SHOP.tw) glow(c, p[0], p[1], 12, p[2], 0.12 + 0.14 * (0.5 + 0.5 * Math.sin(t * 2.2 + p[3])));
    // string lights
    for (const b of SHOP.bulbs) {
      const a = 0.55 + 0.45 * Math.sin(t * 3 + b[2] * 1.7), col = b[2] % 3 === 0 ? '#5ff0d6' : '#ffc451';
      glow(c, b[0], b[1], 9, col, 0.25 * a + 0.1);
      c.fillStyle = a > 0.6 ? '#fff6d0' : shade(col, -0.1); circ(c, b[0], b[1], 2.2); c.fill();
    }
    // hanging lanterns
    lantern(c, 146, 72, 30, 1.0, Math.sin(t * 1.1) * 0.08, t, 0);
    lantern(c, 256, 104, 30, 0.85, Math.sin(t * 1.3 + 1.2) * 0.1, t, 1);
    lantern(c, 704, 104, 30, 0.85, Math.sin(t * 1.2 + 2.4) * 0.1, t, 2);
    // dust motes in the stall light
    for (const m of SHOP.motes) {
      const y = 290 - ((m[1] + t * m[2]) % 190), x = m[0] + Math.sin(t * 0.7 + m[3]) * 8, a = Math.sin(((290 - y) / 190) * PI) * 0.55;
      c.fillStyle = 'rgba(255,226,170,' + a.toFixed(2) + ')'; c.fillRect(x, y, 1.6, 1.6);
    }
    // assay hopper: crystal pulse, gauge needle, screen bars
    if (SHOP.dome) glow(c, SHOP.dome[0], SHOP.dome[1], 58, '#b993ff', 0.12 + 0.08 * Math.sin(t * 1.6));
    if (SHOP.gauge) { const a = PI * 1.25 + Math.sin(t * 0.9) * 0.6 + Math.sin(t * 3.1) * 0.05; c.strokeStyle = '#c8402a'; c.lineWidth = 1.5; line(c, SHOP.gauge[0], SHOP.gauge[1], SHOP.gauge[0] + Math.cos(a) * 9, SHOP.gauge[1] + Math.sin(a) * 9); }
    if (SHOP.screen) {
      const s = SHOP.screen;
      for (let k = 0; k < 6; k++) { const h = 6 + 14 * (0.5 + 0.5 * Math.sin(t * 2 + k * 1.3)); c.fillStyle = k % 2 ? 'rgba(95,240,214,0.85)' : 'rgba(255,196,81,0.85)'; c.fillRect(s[0] + 6 + k * 9.5, s[1] + s[3] - 4 - h, 6, h); }
    }
  }

  // a sway-able paper-and-brass lantern; (ax, ay) = hook, len = cord, ang = swing angle
  function lantern(c, ax, ay, len, s, ang, t, ph) {
    const x = ax + Math.sin(ang) * len, y = ay + Math.cos(ang) * len, fl = 0.85 + 0.15 * Math.sin(t * 7.3 + ph * 2.1) * Math.sin(t * 3.1 + ph);
    c.strokeStyle = 'rgba(24,16,8,0.9)'; c.lineWidth = 1.2; line(c, ax, ay, x, y);
    glow(c, x, y + 16 * s, 58 * s, '#ffa63a', 0.30 * fl);
    c.save(); c.translate(x, y); c.rotate(-ang);
    rr(c, -6 * s, 0, 12 * s, 4.5 * s, 2 * s); c.fillStyle = '#3a2a18'; c.fill();
    ell(c, 0, 16 * s, 11 * s, 12 * s);
    c.fillStyle = rad(c, -2 * s, 13 * s, 14 * s, [[0, '#fffbe6'], [0.35, '#ffd47a'], [0.8, '#f08a2a'], [1, '#a8481a']]); c.fill();
    c.strokeStyle = 'rgba(120,50,10,0.45)'; c.lineWidth = 1;
    ell(c, 0, 16 * s, 5 * s, 12 * s); c.stroke();
    line(c, -10.5 * s, 13 * s, 10.5 * s, 13 * s); line(c, -10 * s, 20 * s, 10 * s, 20 * s);
    rr(c, -5 * s, 26.5 * s, 10 * s, 3.5 * s, 1.5 * s); c.fillStyle = '#3a2a18'; c.fill();
    c.strokeStyle = '#ff7a4a'; c.lineWidth = 1.5; line(c, 0, 30 * s, 0, 37 * s);
    c.restore();
  }

  // ================================================================ HANGAR 机库
  const HG = { stars: null, pod: null };
  const DOOR = { cx: 640, ys: 182, rx: 144, ry: 74, x0: 496, x1: 784 };
  function openingPath(c) {
    c.beginPath(); c.moveTo(DOOR.x0, FY); c.lineTo(DOOR.x0, DOOR.ys);
    c.ellipse(DOOR.cx, DOOR.ys, DOOR.rx, DOOR.ry, 0, PI, TAU); c.lineTo(DOOR.x1, FY); c.closePath();
  }

  function hangarSpace(c, R) {
    c.save(); openingPath(c); c.clip();
    c.fillStyle = lin(c, 0, 100, 0, FY, [[0, '#040818'], [0.6, '#0a1230'], [1, '#141a44']]); c.fillRect(480, 90, 320, 260);
    glow(c, 560, 170, 170, '#7a4ad8', 0.30); glow(c, 730, 150, 140, '#2fb8c8', 0.22); glow(c, 650, 240, 120, '#d85a9a', 0.14);
    for (let i = 0; i < 90; i++) { const s = R() < 0.1 ? 2 : 1 + R() * 0.6; c.fillStyle = 'rgba(255,255,255,' + (0.25 + R() * 0.7).toFixed(2) + ')'; c.fillRect(500 + R() * 284, 108 + R() * 228, s, s); }
    // a ringed gas giant and its little moon outside
    const px = 760, py = 318, pr = 96;
    c.strokeStyle = 'rgba(255,220,170,0.25)'; c.lineWidth = 5; c.beginPath(); c.ellipse(px, py, pr * 1.75, pr * 0.34, -0.18, PI * 1.02, PI * 1.98); c.stroke();
    circ(c, px, py, pr); c.fillStyle = rad(c, px - 40, py - 40, pr * 1.3, [[0, '#ffd8a8'], [0.45, '#e8885a'], [0.8, '#7a3a5a'], [1, '#1a0f2a']]); c.fill();
    c.save(); circ(c, px, py, pr); c.clip();
    for (let k = 0; k < 7; k++) { c.fillStyle = 'rgba(' + (k % 2 ? '120,40,60' : '255,230,190') + ',0.12)'; c.beginPath(); c.ellipse(px, py - 70 + k * 22, pr * 1.2, 6 + (k % 3) * 3, -0.18, 0, TAU); c.fill(); }
    c.restore();
    c.strokeStyle = 'rgba(255,230,190,0.55)'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(px, py, pr * 1.75, pr * 0.34, -0.18, -0.02, PI * 1.02); c.stroke();
    circ(c, 548, 200, 9); c.fillStyle = rad(c, 545, 197, 11, [[0, '#e0e8ff'], [1, '#4a5680']]); c.fill();
    // force field
    c.fillStyle = lin(c, 0, 110, 0, FY, [[0, 'rgba(95,240,214,0.06)'], [0.7, 'rgba(95,240,214,0.12)'], [1, 'rgba(95,240,214,0.28)']]); c.fillRect(480, 90, 320, 260);
    c.strokeStyle = 'rgba(140,255,230,0.07)'; c.lineWidth = 1;
    for (let row = 0; row < 18; row++) for (let col = 0; col < 14; col++) {
      const hx2 = 500 + col * 22 + (row % 2) * 11, hy = 110 + row * 13;
      c.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + PI / 6; const xx = hx2 + Math.cos(a) * 7, yy = hy + Math.sin(a) * 7; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.closePath(); c.stroke();
    }
    c.restore();
    neon(c, () => { openingPath(c); }, 'rgba(120,255,225,0.9)', 2.5, 16);
  }

  function hangarDoorFrame(c, R) {
    const ox0 = 448, ox1 = 832, oys = 176, orx = 192, ory = 112;
    // frame housing (segmented bay door retracted into it)
    c.beginPath(); c.moveTo(ox0, FY); c.lineTo(ox0, oys); c.ellipse(640, oys, orx, ory, 0, PI, TAU); c.lineTo(ox1, FY);
    c.lineTo(DOOR.x1, FY); c.lineTo(DOOR.x1, DOOR.ys); c.ellipse(DOOR.cx, DOOR.ys, DOOR.rx, DOOR.ry, 0, TAU, PI, true); c.lineTo(DOOR.x0, FY); c.closePath();
    c.fillStyle = lin(c, 0, 60, 0, FY, [[0, '#4a6a8a'], [0.4, '#2a4664'], [1, '#14263c']]); c.fill();
    c.save(); c.clip();
    // radial segment seams along the arch
    for (let k = 0; k <= 12; k++) {
      const a = PI + (k / 12) * PI, ca = Math.cos(a), sa = Math.sin(a);
      c.strokeStyle = 'rgba(4,10,22,0.7)'; c.lineWidth = 3;
      line(c, DOOR.cx + ca * (DOOR.rx - 2), DOOR.ys + sa * (DOOR.ry - 2), 640 + ca * (orx + 4), oys + sa * (ory + 4));
      c.strokeStyle = 'rgba(180,220,255,0.12)'; c.lineWidth = 1;
      line(c, DOOR.cx + ca * DOOR.rx + 2, DOOR.ys + sa * DOOR.ry + 1, 640 + ca * orx + 2, oys + sa * ory + 1);
    }
    for (let y = 196; y < FY; y += 28) { c.strokeStyle = 'rgba(4,10,22,0.7)'; c.lineWidth = 3; line(c, ox0, y, DOOR.x0, y); line(c, DOOR.x1, y, ox1, y); c.strokeStyle = 'rgba(180,220,255,0.12)'; c.lineWidth = 1; line(c, ox0, y + 2, DOOR.x0, y + 2); line(c, DOOR.x1, y + 2, ox1, y + 2); }
    // concentric ribs (shell look)
    c.strokeStyle = 'rgba(160,210,255,0.14)'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(640, (oys + DOOR.ys) / 2, (orx + DOOR.rx) / 2, (ory + DOOR.ry) / 2, 0, PI, TAU); c.stroke();
    // hazard stripes on the lower jambs
    for (const jx of [ox0, DOOR.x1]) {
      c.save(); c.beginPath(); c.rect(jx, 292, 48, 44); c.clip();
      c.fillStyle = '#ffb02a'; c.fillRect(jx, 292, 48, 44);
      c.fillStyle = '#1a1612'; for (let k = -4; k < 8; k++) poly(c, [[jx + k * 14, 336], [jx + k * 14 + 7, 336], [jx + k * 14 + 51, 292], [jx + k * 14 + 44, 292]]), c.fill();
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(jx, 292, 48, 44);
      c.restore();
    }
    c.restore();
    c.strokeStyle = 'rgba(4,10,22,0.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(ox0, FY); c.lineTo(ox0, oys); c.ellipse(640, oys, orx, ory, 0, PI, TAU); c.lineTo(ox1, FY); c.stroke();
    neon(c, () => { c.beginPath(); c.ellipse(640, oys, orx - 3, ory - 3, 0, PI * 1.03, TAU * 0.985); }, 'rgba(255,179,71,0.7)', 1.5, 10);
    // amber beacon sockets around the arch (lit in live)
    HG.beacons = [];
    for (let k = 0; k < 7; k++) {
      const a = PI + ((k + 0.5) / 7) * PI, bx = 640 + Math.cos(a) * ((orx + DOOR.rx) / 2), by = ((oys + DOOR.ys) / 2) + Math.sin(a) * ((ory + DOOR.ry) / 2);
      circ(c, bx, by, 5); c.fillStyle = '#1a1208'; c.fill(); circ(c, bx, by, 3); c.fillStyle = '#7a4a1a'; c.fill();
      HG.beacons.push([bx, by]);
    }
    // hydraulic pistons beside the jambs
    for (const [px, dir] of [[434, -1], [846, 1]]) {
      rr(c, px - 9, 196, 18, 96, 6); c.fillStyle = lin(c, px - 9, 0, px + 9, 0, [[0, '#1a2a3a'], [0.4, '#5a7a96'], [1, '#14202e']]); c.fill();
      rr(c, px - 4, 150, 8, 50, 3); c.fillStyle = lin(c, px - 4, 0, px + 4, 0, [[0, '#7a8a9a'], [0.45, '#f0f6ff'], [1, '#6a7a8a']]); c.fill();
      rr(c, px - 12, 140, 24, 14, 5); c.fillStyle = '#2a3e54'; c.fill();
      rr(c, px - 12, 288, 24, 48, 5); c.fillStyle = lin(c, 0, 288, 0, 336, [[0, '#2a3e54'], [1, '#101c2a']]); c.fill();
      c.fillStyle = '#ffb347'; c.fillRect(px - 9, 300, 18, 2);
    }
  }

  function towerAlcove(c, R) {
    // mysterious arched niche behind the trial-tower terminal
    const x = 330, x0 = 262, x1 = 398, ys = 168, yt = 96;
    c.beginPath(); c.moveTo(x0, FY); c.lineTo(x0, ys); c.ellipse(x, ys, (x1 - x0) / 2, ys - yt, 0, PI, TAU); c.lineTo(x1, FY); c.closePath();
    c.fillStyle = lin(c, 0, yt, 0, FY, [[0, '#120c2a'], [0.6, '#1c1440'], [1, '#2a1a50']]); c.fill();
    c.save(); c.clip();
    glow(c, x, 250, 120, '#9a6aff', 0.22);
    // carved glyph columns
    c.strokeStyle = 'rgba(200,170,255,0.22)'; c.lineWidth = 1.2;
    for (const gx of [276, 384]) for (let k = 0; k < 9; k++) {
      const gy = 150 + k * 18, kind = (k * 7 + gx) % 4;
      if (kind === 0) { circ(c, gx, gy, 4); c.stroke(); }
      else if (kind === 1) { poly(c, [[gx, gy - 5], [gx + 5, gy + 4], [gx - 5, gy + 4]]); c.stroke(); }
      else if (kind === 2) { line(c, gx - 5, gy, gx + 5, gy); line(c, gx, gy - 5, gx, gy + 5); }
      else { rr(c, gx - 4, gy - 4, 8, 8, 2); c.stroke(); }
    }
    // stepped tower silhouette relief at the back
    c.fillStyle = 'rgba(160,120,255,0.07)';
    for (let k = 0; k < 6; k++) { const w = 70 - k * 10; c.fillRect(x - w / 2, 300 - k * 28, w, 26); }
    c.restore();
    c.beginPath(); c.moveTo(x0, FY); c.lineTo(x0, ys); c.ellipse(x, ys, (x1 - x0) / 2, ys - yt, 0, PI, TAU); c.lineTo(x1, FY);
    c.strokeStyle = '#2a3e58'; c.lineWidth = 8; c.stroke();
    neon(c, () => { c.beginPath(); c.moveTo(x0 + 5, FY - 10); c.lineTo(x0 + 5, ys); c.ellipse(x, ys, (x1 - x0) / 2 - 5, ys - yt - 5, 0, PI, TAU); c.lineTo(x1 - 5, FY - 10); }, 'rgba(190,150,255,0.75)', 1.5, 12);
    // keystone gem
    poly(c, [[x, yt - 10], [x + 8, yt - 1], [x, yt + 8], [x - 8, yt - 1]]); c.fillStyle = rad(c, x, yt - 1, 10, [[0, '#ffffff'], [0.4, '#c8a0ff'], [1, '#5a2a9a']]); c.fill();
    glow(c, x, yt - 1, 26, '#b993ff', 0.4);
  }

  function towerPedestal(c) {
    const x = 330, y = 366;
    shadow(c, x, y + 8, 82, 12, 0.65);
    // two-step round dais
    ell(c, x, y + 4, 72, 14); c.fillStyle = '#0e1a2c'; c.fill();
    ell(c, x, y, 72, 14); c.fillStyle = lin(c, 0, y - 14, 0, y + 14, [[0, '#3a5674'], [1, '#1a2a40']]); c.fill();
    c.strokeStyle = 'rgba(190,150,255,0.6)'; c.lineWidth = 1.5; ell(c, x, y, 64, 11); c.stroke();
    ell(c, x, y - 10, 54, 10); c.fillStyle = '#16243a'; c.fill();
    ell(c, x, y - 14, 54, 10); c.fillStyle = lin(c, 0, y - 24, 0, y - 4, [[0, '#4a6a8a'], [1, '#22364e']]); c.fill();
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU, gx = x + Math.cos(a) * 46, gy = y - 14 + Math.sin(a) * 8; c.fillStyle = 'rgba(210,180,255,' + (0.35 + 0.4 * (Math.sin(a) > 0 ? 1 : 0.3)).toFixed(2) + ')'; c.fillRect(gx - 2, gy - 1, 4, 2); }
    // emitter column with a violet lens
    poly(c, [[x - 16, y - 16], [x + 16, y - 16], [x + 10, y - 44], [x - 10, y - 44]]);
    c.fillStyle = lin(c, x - 16, 0, x + 16, 0, [[0, '#1a2840'], [0.45, '#5a7a9a'], [1, '#141e30']]); c.fill();
    c.fillStyle = 'rgba(200,170,255,0.8)'; c.fillRect(x - 9, y - 34, 18, 2);
    ell(c, x, y - 46, 15, 5); c.fillStyle = '#2a3e58'; c.fill();
    ell(c, x, y - 48, 11, 3.6); c.fillStyle = rad(c, x, y - 48, 12, [[0, '#ffffff'], [0.4, '#d0b0ff'], [1, '#6a3aaa']]); c.fill();
    glow(c, x, y - 48, 40, '#b993ff', 0.45);
    eglow(c, x, y + 2, 120, 22, '#9a6aff', 0.16);
  }

  function workbench(c, R) {
    // pegboard with tool silhouettes
    rr(c, 58, 146, 160, 128, 6); c.fillStyle = lin(c, 0, 146, 0, 274, [[0, '#6a5034'], [1, '#4a3622']]); c.fill();
    c.strokeStyle = '#2a1c10'; c.lineWidth = 3; c.stroke();
    c.fillStyle = 'rgba(30,18,8,0.55)'; for (let yy = 156; yy < 270; yy += 10) for (let xx = 66; xx < 214; xx += 10) { circ(c, xx, yy, 1.1); c.fill(); }
    const tool = '#b8c4d4', tdark = '#5a6678';
    c.save(); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowOffsetX = 2; c.shadowOffsetY = 3; c.shadowBlur = 2;
    // wrench
    c.strokeStyle = tool; c.lineWidth = 6; line(c, 80, 170, 80, 234); c.fillStyle = tool; circ(c, 80, 166, 8); c.fill(); c.fillStyle = '#5a4430'; rr(c, 77, 156, 6, 10, 2); c.fill();
    // hammer
    c.strokeStyle = '#a0703a'; c.lineWidth = 5; line(c, 110, 168, 110, 236); c.fillStyle = tdark; rr(c, 98, 160, 24, 12, 3); c.fill();
    // screwdrivers
    for (let k = 0; k < 3; k++) { const sx2 = 136 + k * 10; c.fillStyle = ['#ff7a5a', '#5ff0d6', '#ffc451'][k]; rr(c, sx2 - 3, 166, 6, 18, 3); c.fill(); c.strokeStyle = tool; c.lineWidth = 2; line(c, sx2, 184, sx2, 214); }
    // pliers
    c.strokeStyle = tool; c.lineWidth = 3.5; c.beginPath(); c.moveTo(184, 164); c.quadraticCurveTo(178, 200, 174, 232); c.moveTo(192, 164); c.quadraticCurveTo(198, 200, 202, 232); c.stroke();
    c.fillStyle = '#ff7a5a'; rr(c, 170, 208, 8, 26, 3); c.fill(); rr(c, 198, 208, 8, 26, 3); c.fill();
    // coil of wire and a gear
    c.strokeStyle = '#d8884a'; c.lineWidth = 2; for (let k = 0; k < 4; k++) { circ(c, 96, 258 - k, 10 - k); c.stroke(); }
    c.fillStyle = tdark; circ(c, 150, 252, 12); c.fill(); c.fillStyle = '#4a3622'; circ(c, 150, 252, 4); c.fill();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; c.fillStyle = tdark; c.save(); c.translate(150 + Math.cos(a) * 12, 252 + Math.sin(a) * 12); c.rotate(a); c.fillRect(-2.5, -2.5, 5, 5); c.restore(); }
    c.restore();
    sconce(c, 92, 124, 0.9);
    // bench
    shadow(c, 140, 372, 100, 9, 0.7);
    c.fillStyle = '#16222e'; c.fillRect(60, 304, 8, 68); c.fillRect(212, 304, 8, 68);
    rr(c, 60, 342, 160, 6, 2); c.fillStyle = '#4a3622'; c.fill();
    // toolbox & parts bin on the lower shelf
    rr(c, 76, 318, 52, 24, 4); c.fillStyle = lin(c, 0, 318, 0, 342, [[0, '#ff8a4a'], [1, '#a8441a']]); c.fill();
    c.fillStyle = '#2a1a10'; c.fillRect(76, 326, 52, 2); c.strokeStyle = '#d8d8e0'; c.lineWidth = 2; c.beginPath(); c.arc(102, 318, 8, PI, TAU); c.stroke();
    rr(c, 150, 326, 50, 16, 3); c.fillStyle = '#2f6a78'; c.fill();
    for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#ffc451' : '#a0a8b8'; circ(c, 158 + k * 7, 326, 2.5); c.fill(); }
    rr(c, 50, 292, 180, 13, 3); c.fillStyle = lin(c, 0, 292, 0, 305, [[0, '#c48850'], [1, '#6a3e1e']]); c.fill();
    c.fillStyle = 'rgba(255,230,190,0.35)'; c.fillRect(54, 293, 172, 1.5);
    // vise
    rr(c, 62, 276, 26, 16, 3); c.fillStyle = '#3a5a7a'; c.fill(); rr(c, 58, 270, 10, 10, 2); c.fill(); c.strokeStyle = '#a0a8b8'; c.lineWidth = 2; line(c, 52, 284, 64, 284);
    // a little scout drone under repair
    const dx = 146, dy = 276;
    c.strokeStyle = '#5a6a7a'; c.lineWidth = 3; line(c, dx - 30, dy - 6, dx + 30, dy - 6);
    for (const sx2 of [-30, 30]) { ell(c, dx + sx2, dy - 10, 12, 2.5); c.fillStyle = 'rgba(180,200,220,0.6)'; c.fill(); }
    circ(c, dx, dy - 4, 14); c.fillStyle = rad(c, dx - 4, dy - 9, 16, [[0, '#f0f4f8'], [0.6, '#a8b8c8'], [1, '#4a5a6a']]); c.fill();
    circ(c, dx + 4, dy - 6, 5); c.fillStyle = '#0a2a30'; c.fill(); circ(c, dx + 4, dy - 6, 2.5); c.fillStyle = '#5ff0d6'; c.fill();
    c.strokeStyle = '#ff7a5a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(dx - 8, dy + 6); c.quadraticCurveTo(dx - 14, dy + 14, dx - 22, dy + 14); c.stroke();
    c.fillStyle = '#2a2e38'; rr(c, dx - 40, dy + 8, 16, 8, 2); c.fill();
    HG.weld = [dx - 6, dy + 2];
    // desk lamp
    c.strokeStyle = '#3a4a5a'; c.lineWidth = 3; c.beginPath(); c.moveTo(210, 292); c.lineTo(214, 252); c.lineTo(188, 236); c.stroke();
    rr(c, 200, 286, 20, 6, 2); c.fillStyle = '#3a4a5a'; c.fill();
    c.save(); c.translate(186, 238); c.rotate(0.5); poly(c, [[-8, -6], [8, -6], [12, 6], [-12, 6]]); c.fillStyle = '#ffb347'; c.fill(); c.restore();
    c.save(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = lin(c, 0, 244, 0, 292, [[0, 'rgba(255,210,140,0.28)'], [1, 'rgba(255,210,140,0.02)']]);
    poly(c, [[180, 244], [194, 240], [176, 292], [118, 292]]); c.fill();
    c.restore();
    glow(c, 182, 246, 26, '#ffd890', 0.5);
  }

  function fuelBay(c, R) {
    // pipes from the tanks along the wall to the door frame
    pipeV(c, 884, 110, 190, 5, '#8a6a42'); pipeH(c, 846, 890, 110, 5, '#8a6a42');
    pipeV(c, 928, 96, 208, 4, '#4a6a86');
    // tanks
    for (const [tx, ty, tw, th, fuel] of [[920, 206, 40, 130, '#5ff0d6'], [862, 188, 50, 148, '#ffb347']]) {
      shadow(c, tx + tw / 2, FY, tw * 0.8, 6, 0.6);
      rr(c, tx, ty, tw, th, tw / 2); c.fillStyle = lin(c, tx, 0, tx + tw, 0, [[0, '#14202e'], [0.3, '#5a7a96'], [0.55, '#3a5674'], [1, '#0e1824']]); c.fill();
      for (const k of [0.22, 0.78]) { c.fillStyle = 'rgba(4,10,22,0.6)'; c.fillRect(tx, ty + th * k, tw, 4); c.fillStyle = 'rgba(200,230,255,0.15)'; c.fillRect(tx, ty + th * k + 4, tw, 1.5); }
      rr(c, tx + tw / 2 - 5, ty + th * 0.3, 10, th * 0.44, 5); c.fillStyle = '#081420'; c.fill();
      const fl = ty + th * 0.3 + th * 0.44 * 0.35;
      rr(c, tx + tw / 2 - 3.5, fl, 7, ty + th * 0.74 - fl - 1.5, 3.5); c.fillStyle = lin(c, 0, fl, 0, ty + th * 0.74, [[0, shade(fuel, 0.4)], [1, shade(fuel, -0.2)]]); c.fill();
      glow(c, tx + tw / 2, fl + 20, 26, fuel, 0.3);
      c.save(); c.beginPath(); c.rect(tx, ty + th - 26, tw, 22); c.clip();
      c.fillStyle = '#ffb02a'; c.fillRect(tx, ty + th - 26, tw, 22); c.fillStyle = '#1a1612';
      for (let k = -2; k < 6; k++) { poly(c, [[tx + k * 12, ty + th - 4], [tx + k * 12 + 6, ty + th - 4], [tx + k * 12 + 28, ty + th - 26], [tx + k * 12 + 22, ty + th - 26]]); c.fill(); }
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(tx, ty + th - 26, tw, 22);
      c.restore();
    }
    // valve wheel + gauge on the main tank
    c.strokeStyle = '#ff7a5a'; c.lineWidth = 3; circ(c, 887, 178, 10); c.stroke(); line(c, 877, 178, 897, 178); line(c, 887, 168, 887, 188);
    circ(c, 887, 300, 9); c.fillStyle = '#f0e8d8'; c.fill(); c.strokeStyle = '#c8402a'; c.lineWidth = 1.5; line(c, 887, 300, 892, 294);
    HG.tankLights = [[870, 214], [878, 214], [936, 228]];
    // fuel hose snaking across the floor strip to the shuttle sled
    c.lineCap = 'round';
    c.strokeStyle = '#0a121c'; c.lineWidth = 9; c.beginPath(); c.moveTo(880, 334); c.bezierCurveTo(860, 360, 800, 352, 780, 340); c.bezierCurveTo(764, 332, 760, 318, 748, 306); c.stroke();
    c.strokeStyle = '#2a3e54'; c.lineWidth = 6; c.stroke();
    c.strokeStyle = 'rgba(255,179,71,0.65)'; c.lineWidth = 1.2; c.stroke();
  }

  function drawPod(c, x, y) {
    // a firefly-like shuttle in side view, nose to the right, tail lantern to the left
    // sled + skids
    rr(c, x - 112, y + 4, 214, 11, 5); c.fillStyle = lin(c, 0, y + 4, 0, y + 15, [[0, '#4a6a8a'], [1, '#14202e']]); c.fill();
    for (let k = 0; k < 9; k++) { c.fillStyle = k % 2 ? '#ffb347' : '#5ff0d6'; c.fillRect(x - 100 + k * 23, y + 9, 8, 2); }
    c.strokeStyle = '#3a4a5c'; c.lineWidth = 4; line(c, x - 46, y - 8, x - 54, y + 5); line(c, x + 44, y - 8, x + 52, y + 5);
    // stubby far-side wing
    poly(c, [[x - 14, y - 40], [x + 24, y - 36], [x + 6, y - 58], [x - 30, y - 62]]); c.fillStyle = '#8a8478'; c.fill();
    // tail thruster nozzle (small, dark) behind the lantern abdomen
    ell(c, x - 90, y - 38, 6, 13); c.fillStyle = '#3a3e48'; c.fill();
    ell(c, x - 92, y - 38, 3, 8); c.fillStyle = '#14161c'; c.fill();
    // hull
    c.beginPath();
    c.moveTo(x + 96, y - 28);
    c.bezierCurveTo(x + 92, y - 60, x + 48, y - 80, x - 8, y - 76);
    c.bezierCurveTo(x - 58, y - 72, x - 82, y - 60, x - 88, y - 40);
    c.bezierCurveTo(x - 92, y - 22, x - 78, y - 8, x - 50, y - 6);
    c.bezierCurveTo(x - 10, y - 2, x + 50, y - 4, x + 80, y - 13);
    c.bezierCurveTo(x + 92, y - 17, x + 97, y - 22, x + 96, y - 28);
    c.closePath();
    c.fillStyle = lin(c, 0, y - 80, 0, y, [[0, '#fbf4e4'], [0.45, '#e6dcc4'], [0.82, '#a89e8c'], [1, '#6a6458']]); c.fill();
    c.save(); c.clip();
    c.strokeStyle = '#2fa79a'; c.lineWidth = 9; c.beginPath(); c.moveTo(x - 96, y - 40); c.quadraticCurveTo(x, y - 30, x + 100, y - 36); c.stroke();
    c.strokeStyle = '#ffb347'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 96, y - 33); c.quadraticCurveTo(x, y - 23, x + 100, y - 29); c.stroke();
    c.strokeStyle = 'rgba(60,50,40,0.3)'; c.lineWidth = 1; line(c, x - 30, y - 74, x - 34, y - 46); line(c, x + 2, y - 76, x, y - 44); line(c, x - 60, y - 18, x + 60, y - 12);
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(x - 20, y - 68, 50, 5, -0.05, 0, TAU); c.fill();
    c.fillStyle = 'rgba(40,30,20,0.18)'; c.fillRect(x - 100, y - 12, 200, 14);
    // the firefly lantern: the rear third of the hull is glowing glass in ribbed segments
    c.fillStyle = rad(c, x - 74, y - 40, 52, [[0, '#fffde6'], [0.35, '#fff09a'], [0.75, '#f0c04a'], [1, '#b8862a']]);
    c.beginPath(); c.moveTo(x - 40, y - 90); c.quadraticCurveTo(x - 30, y - 40, x - 42, y + 4); c.lineTo(x - 110, y + 4); c.lineTo(x - 110, y - 90); c.closePath(); c.fill();
    for (const k of [0, 1, 2]) {
      const sx = x - 44 - k * 16;
      c.strokeStyle = 'rgba(110,80,30,0.75)'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(sx + 4, y - 86); c.quadraticCurveTo(sx + 12 - k * 2, y - 40, sx + 2, y + 2); c.stroke();
      c.strokeStyle = 'rgba(255,255,240,0.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(sx - 1, y - 80); c.quadraticCurveTo(sx + 6 - k * 2, y - 40, sx - 3, y - 4); c.stroke();
    }
    c.restore();
    // side portholes
    for (const px of [-14, 6]) { circ(c, x + px, y - 54, 5.5); c.fillStyle = '#3a4a58'; c.fill(); circ(c, x + px, y - 54, 3.8); c.fillStyle = rad(c, x + px - 1, y - 55, 4, [[0, '#c8fff4'], [1, '#2fa79a']]); c.fill(); }
    // canopy bubble
    c.beginPath(); c.ellipse(x + 44, y - 58, 36, 22, -0.18, PI * 1.02, PI * 2.1); c.closePath();
    c.fillStyle = lin(c, 0, y - 82, 0, y - 44, [[0, '#9ef6ff'], [0.5, '#2a7a90'], [1, '#0a2a3a']]); c.fill();
    c.strokeStyle = '#4a5a68'; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(x + 34, y - 70, 14, 4, -0.4, 0, TAU); c.fill();
    // dorsal fin with a teal tip light
    poly(c, [[x - 56, y - 72], [x - 26, y - 76], [x - 54, y - 98], [x - 66, y - 96]]); c.fillStyle = lin(c, 0, y - 98, 0, y - 72, [[0, '#2fa79a'], [1, '#d8cfb8']]); c.fill();
    circ(c, x - 60, y - 96, 3); c.fillStyle = '#c8fff4'; c.fill();
    // near-side wing
    poly(c, [[x - 40, y - 28], [x + 14, y - 24], [x - 6, y - 6], [x - 64, y - 6]]); c.fillStyle = lin(c, 0, y - 28, 0, y - 6, [[0, '#d8cfb8'], [1, '#7a7468']]); c.fill();
    c.strokeStyle = '#ffb347'; c.lineWidth = 2; line(c, x - 64, y - 6, x - 6, y - 6);
    // antenna
    c.strokeStyle = '#6a7484'; c.lineWidth = 1.5; line(c, x + 8, y - 76, x + 18, y - 96); circ(c, x + 18, y - 97, 2.5); c.fillStyle = '#ffb347'; c.fill();
    // nose light
    circ(c, x + 92, y - 26, 3); c.fillStyle = '#c8fff4'; c.fill();
  }

  function hangarFloorMarks(c) {
    c.save(); c.beginPath(); c.rect(0, FY, W, H - FY); c.clip();
    // threshold hazard band in front of the bay door
    c.save(); fquad(c, 452, 0.05, 828, 0.85); c.clip();
    c.fillStyle = '#c88a2a'; c.fillRect(400, FY, 480, 20);
    c.fillStyle = '#1a1612'; for (let k = 0; k < 30; k++) { const a = fp(452 + k * 16, 0), b = fp(452 + k * 16 + 12, 0.9); poly(c, [[a[0], a[1]], [a[0] + 8, a[1]], [b[0] + 8, b[1]], [b[0], b[1]]]); c.fill(); }
    c.fillStyle = 'rgba(20,30,50,0.35)'; c.fillRect(400, FY, 480, 20);
    c.restore();
    // filled chevrons pointing into the bay door, fading towards the viewer
    for (let k = 0; k < 3; k++) {
      const v = 1.0 + k * 0.75, w = 30, th = 0.32;
      const p = [fp(640 - w, v + 0.5), fp(640, v), fp(640 + w, v + 0.5), fp(640 + w, v + 0.5 + th), fp(640, v + th), fp(640 - w, v + 0.5 + th)];
      poly(c, p); c.fillStyle = 'rgba(255,190,90,' + (0.42 - k * 0.1).toFixed(2) + ')'; c.fill();
    }
    // big landing circle with ticks
    c.strokeStyle = 'rgba(255,190,90,0.22)'; c.lineWidth = 3; fring(c, 560, 7.6, 250, 3.6, 0, TAU, 64); c.stroke();
    c.strokeStyle = 'rgba(255,190,90,0.14)'; c.lineWidth = 2; fring(c, 560, 7.6, 196, 2.8, 0, TAU, 64); c.stroke();
    for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU, p0 = fp(560 + Math.cos(a) * 250, 7.6 + Math.sin(a) * 3.6), p1 = fp(560 + Math.cos(a) * 226, 7.6 + Math.sin(a) * 3.25); c.strokeStyle = 'rgba(255,190,90,0.25)'; c.lineWidth = 3; line(c, p0[0], p0[1], p1[0], p1[1]); }
    // faded stencil of the ship's firefly emblem inside the landing circle
    c.save(); c.strokeStyle = 'rgba(255,200,110,0.2)'; c.lineWidth = 3;
    c.beginPath(); fring(c, 560, 7.5, 26, 0.62, 0, TAU, 28); c.closePath(); c.stroke();
    c.beginPath(); fring(c, 560, 8.55, 18, 0.42, 0, TAU, 20); c.closePath(); c.stroke();
    for (const sd of [-1, 1]) { c.beginPath(); fring(c, 560 + sd * 66, 7.05, 52, 0.5, 0, TAU, 28); c.closePath(); c.stroke(); }
    c.lineWidth = 2; for (const sd of [-1, 1]) { const a = fp(560 + sd * 8, 6.9), b = fp(560 + sd * 26, 6.1); line(c, a[0], a[1], b[0], b[1]); }
    c.restore();
    // violet rune ring around the tower terminal spot
    c.strokeStyle = 'rgba(190,150,255,0.22)'; c.lineWidth = 2; fring(c, 330, 5.4, 110, 2.4, 0, TAU, 48); c.stroke();
    c.setLineDash([3, 9]); c.strokeStyle = 'rgba(190,150,255,0.3)'; fring(c, 330, 5.4, 124, 2.7, 0, TAU, 48); c.stroke(); c.setLineDash([]);
    // scuffs and an oil stain
    for (const [u, v, r, a] of [[200, 9, 40, 0.16], [760, 6, 30, 0.14], [430, 11, 50, 0.1], [860, 10, 36, 0.12]]) { const q = fp(u, v); shadow(c, q[0], q[1], r, r * 0.25, a); }
    c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 5;
    for (let k = 0; k < 3; k++) { const a = fp(560 + k * 10, 4), b = fp(620 + k * 12, 9); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2 + 30, (a[1] + b[1]) / 2, b[0], b[1]); c.stroke(); }
    c.restore();
  }

  function hangarCeiling(c, R) {
    // vast ribbed vault
    c.fillStyle = lin(c, 0, 0, 0, 120, [[0, '#060c1a'], [1, 'rgba(6,12,26,0)']]); c.fillRect(0, 0, W, 120);
    archBand(c, 30, 236, 120, 60, 16, '#ffb347');
    archBand(c, 236, 426, 112, 54, 14, '#ffb347');
    archBand(c, 854, 1060, 120, 60, 16, '#ffb347');
    // gantry crane beam with truss
    const gy = 46;
    c.fillStyle = lin(c, 0, gy, 0, gy + 18, [[0, '#5a6a7e'], [0.5, '#2e3e52'], [1, '#141e2c']]); c.fillRect(0, gy, W, 18);
    c.strokeStyle = 'rgba(8,14,24,0.8)'; c.lineWidth = 2;
    for (let x = 0; x < W; x += 24) { line(c, x, gy + 3, x + 12, gy + 15); line(c, x + 12, gy + 15, x + 24, gy + 3); }
    c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(0, gy, W, 1.5);
    c.fillStyle = '#ffb02a'; c.fillRect(0, gy + 16, W, 2);
    // little lantern pendants under the beam
    HG.pend = [];
    for (const lx of [96, 300, 610, 700, 790]) {
      c.strokeStyle = '#1a2230'; c.lineWidth = 1.2; line(c, lx, gy + 18, lx, gy + 30);
      rr(c, lx - 5, gy + 29, 10, 3, 1.5); c.fillStyle = '#3a2a18'; c.fill();
      ell(c, lx, gy + 38, 5.5, 6.5); c.fillStyle = rad(c, lx - 1, gy + 36, 7, [[0, '#fff6d6'], [0.5, '#ffc45c'], [1, '#c8661c']]); c.fill();
      glow(c, lx, gy + 38, 30, '#ffb347', 0.22);
      HG.pend.push([lx, gy + 38]);
    }
    // trolley + hook carrying a thruster ring over the workbench
    HG.hooks = [];
    for (const [tx, len, load] of [[188, 16, 'ring'], [902, 38, 'lamp']]) {
      rr(c, tx - 18, gy + 14, 36, 12, 3); c.fillStyle = '#ffb02a'; c.fill(); c.fillStyle = '#1a1612'; c.fillRect(tx - 18, gy + 18, 36, 3);
      c.strokeStyle = '#1a2230'; c.lineWidth = 1.5; line(c, tx - 2, gy + 26, tx - 2, gy + 26 + len); line(c, tx + 2, gy + 26, tx + 2, gy + 26 + len);
      const hy = gy + 26 + len;
      rr(c, tx - 7, hy, 14, 10, 3); c.fillStyle = '#3a4a5a'; c.fill();
      if (load === 'ring') {
        c.strokeStyle = '#a0a8b8'; c.lineWidth = 2; c.beginPath(); c.arc(tx, hy + 14, 5, -PI * 0.2, PI * 1.1); c.stroke();
        c.strokeStyle = 'rgba(30,40,50,0.9)'; c.lineWidth = 1.2; line(c, tx, hy + 18, tx - 22, hy + 30); line(c, tx, hy + 18, tx + 22, hy + 30);
        ell(c, tx, hy + 34, 26, 8); c.strokeStyle = '#6a7a8e'; c.lineWidth = 7; c.stroke();
        ell(c, tx, hy + 34, 26, 8); c.strokeStyle = '#c0ccd8'; c.lineWidth = 2; c.stroke();
        c.strokeStyle = 'rgba(255,179,71,0.6)'; c.lineWidth = 1; ell(c, tx, hy + 34, 19, 5); c.stroke();
      } else {
        rr(c, tx - 12, hy + 10, 24, 8, 3); c.fillStyle = '#2a3646'; c.fill();
        HG.hooks.push([tx, hy + 20]);
      }
    }
  }

  function hangarForeground(c, R) {
    // big foreground hull rib framing the left edge
    c.fillStyle = lin(c, 0, 0, 40, 0, [[0, '#03070f'], [0.7, '#0c1828'], [1, '#1e3550']]);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(46, 0); c.quadraticCurveTo(26, 120, 30, 600); c.lineTo(0, 600); c.closePath(); c.fill();
    neon(c, () => { c.beginPath(); c.moveTo(42, 10); c.quadraticCurveTo(24, 120, 27, 600); }, 'rgba(255,179,71,0.55)', 1.5, 10);
    for (let y = 80; y < 600; y += 60) { c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(0, y, 30, 4); }
    // bottom-left: the edge of a tool chest and a coiled hose (soft focus)
    c.save(); c.filter = 'blur(1.4px)';
    rr(c, 24, 566, 150, 60, 8); c.fillStyle = lin(c, 0, 566, 0, 600, [[0, '#c8582a'], [1, '#5a2010']]); c.fill();
    c.fillStyle = 'rgba(255,220,190,0.35)'; c.fillRect(28, 567, 142, 2);
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(24, 582, 150, 2.5); c.fillRect(24, 594, 150, 2.5);
    c.fillStyle = '#e0e4ec'; rr(c, 70, 575, 50, 4, 2); c.fill(); rr(c, 70, 587, 50, 4, 2); c.fill();
    c.strokeStyle = '#9aa6b6'; c.lineWidth = 4; line(c, 40, 560, 100, 552); c.fillStyle = '#5a6678'; rr(c, 96, 546, 14, 12, 3); c.fill();
    c.strokeStyle = '#ff7a5a'; c.lineWidth = 5; line(c, 120, 562, 150, 556);
    for (let k = 0; k < 4; k++) { c.strokeStyle = k % 2 ? '#1a2a3a' : '#2a3e54'; c.lineWidth = 7; c.beginPath(); c.ellipse(232, 596 - k * 3, 50 - k * 5, 13 - k, 0, PI, TAU); c.stroke(); }
    // bottom-right: wheel chocks and a beacon cone
    poly(c, [[800, 600], [812, 574], [860, 574], [872, 600]]); c.fillStyle = '#ffb02a'; c.fill();
    c.fillStyle = '#1a1612'; for (let k = 0; k < 4; k++) poly(c, [[810 + k * 16, 600], [818 + k * 16, 600], [828 + k * 16, 574], [820 + k * 16, 574]]), c.fill();
    poly(c, [[884, 600], [900, 548], [916, 548], [932, 600]]); c.fillStyle = lin(c, 884, 0, 932, 0, [[0, '#a8401a'], [0.4, '#ff7a3a'], [1, '#8a3010']]); c.fill();
    c.fillStyle = '#f4f0e8'; poly(c, [[894, 572], [922, 572], [925, 582], [891, 582]]); c.fill();
    c.restore();
    HG.cone = [908, 548];
  }

  function paintHangar(c, rnd) {
    const R = rnd(7307);
    // --- back wall (taller, darker: a vast bay)
    c.fillStyle = lin(c, 0, 0, 0, FY, [[0, '#070f1f'], [0.45, '#0e2036'], [1, '#16304a']]); c.fillRect(0, 0, W, FY);
    glow(c, 640, 240, 400, '#2fb8c8', 0.10);
    wallPanel(c, 44, 96, 186, 238, R, '#17314a');
    wallPanel(c, 852, 96, 120, 238, R, '#17314a');
    wallPanel(c, 242, 100, 178, 234, R, '#152c44');
    // light cones from ceiling lamps
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const lx of [140, 330]) { c.fillStyle = lin(c, 0, 70, 0, FY, [[0, 'rgba(255,200,130,0.10)'], [1, 'rgba(255,200,130,0)']]); poly(c, [[lx - 14, 70], [lx + 14, 70], [lx + 90, FY], [lx - 90, FY]]); c.fill(); }
    c.restore();
    hangarSpace(c, R);
    hangarDoorFrame(c, R);
    towerAlcove(c, R);
    for (const rx of [236, 426, 854]) ribV(c, rx, 104, FY, 30, rx === 426 ? '#b993ff' : '#ffb347');
    workbench(c, R);
    hangarCeiling(c, R);
    fuelBay(c, R);
    // --- floor
    deck(c, R, { far: '#304a64', near: '#253b54', gap: '#111e30', tw: 112, vary: 0.06, bolts: true });
    hangarFloorMarks(c);
    // skirting
    c.fillStyle = lin(c, 0, FY - 8, 0, FY + 4, [[0, '#0c1a2c'], [1, '#060d18']]); c.fillRect(0, FY - 8, 448, 12); c.fillRect(832, FY - 8, 128, 12);
    neon(c, () => { c.beginPath(); c.moveTo(0, FY - 7); c.lineTo(448, FY - 7); c.moveTo(832, FY - 7); c.lineTo(W, FY - 7); }, 'rgba(95,240,214,0.5)', 1.2, 8);
    c.fillStyle = lin(c, 0, FY + 4, 0, FY + 40, [[0, 'rgba(0,0,0,0.3)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, FY + 4, W, 36);
    // force-field light spilling onto the deck
    eglow(c, 640, FY + 10, 230, 60, '#5ff0d6', 0.20);
    eglow(c, 640, FY + 40, 160, 34, '#8affe6', 0.08);
    // faint light shafts from the bay door into the hangar
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [x0, x1, w0, w1] of [[540, 470, 26, 70], [640, 640, 30, 90], [740, 820, 26, 70]]) {
      c.fillStyle = lin(c, 0, 150, 0, 560, [[0, 'rgba(120,255,225,0)'], [0.45, 'rgba(120,255,225,0.035)'], [1, 'rgba(120,255,225,0)']]);
      poly(c, [[x0 - w0 / 2, 150], [x0 + w0 / 2, 150], [x1 + w1 / 2, 560], [x1 - w1 / 2, 560]]); c.fill();
    }
    c.restore();
    // --- launch rail, shuttle, terminal
    const podY = 292;
    rr(c, 484, podY + 14, 316, 12, 4); c.fillStyle = lin(c, 0, podY + 14, 0, podY + 26, [[0, '#5a7a96'], [1, '#1a2a3c']]); c.fill();
    for (let k = 0; k < 13; k++) { c.fillStyle = 'rgba(95,240,214,0.75)'; c.fillRect(492 + k * 24, podY + 18, 10, 2.5); }
    for (const sx2 of [510, 640, 770]) { poly(c, [[sx2 - 8, podY + 26], [sx2 + 8, podY + 26], [sx2 + 12, FY + 4], [sx2 - 12, FY + 4]]); c.fillStyle = '#16243a'; c.fill(); }
    shadow(c, 640, podY + 26, 120, 8, 0.6);
    HG.pod = sprite(260, 140, (x) => { drawPod(x, 140, 112); });
    if (HG.pod) c.drawImage(HG.pod, 640 - 140, podY - 112);
    for (const sx2 of [DOOR.x0 + 4, DOOR.x1 - 4]) eglow(c, sx2, FY + 34, 12, 40, '#8affe6', 0.16);
    eglow(c, 540, FY + 26, 26, 30, '#ffe27a', 0.14);
    towerPedestal(c);
    // fuel tanks over the reflection line
    // --- foreground + grade
    hangarForeground(c, R);
    vignette(c, 0.55, 300);
  }

  function liveHangar(c, t, rnd) {
    if (!HG.stars) {
      const R = rnd(5151);
      HG.stars = []; for (let i = 0; i < 26; i++) HG.stars.push([R() * 300, 110 + R() * 200, 2 + R() * 6, R() * TAU, R() < 0.2 ? 2 : 1.3]);
      HG.sparks = []; for (let i = 0; i < 9; i++) HG.sparks.push([R() * TAU, 0.4 + R() * 0.6, R()]);
    }
    // stars drifting beyond the field
    c.save(); openingPath(c); c.clip();
    for (const s of HG.stars) { const x = 496 + (((s[0] - t * s[2]) % 300) + 300) % 300, a = 0.45 + 0.55 * Math.sin(t * 1.8 + s[3]); c.fillStyle = 'rgba(230,245,255,' + (0.3 + 0.6 * a).toFixed(2) + ')'; c.fillRect(x, s[1], s[4], s[4]); }
    // force-field shimmer bands
    c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) {
      const y = 100 + ((t * 26 + k * 82) % 246);
      c.fillStyle = lin(c, 0, y - 14, 0, y + 14, [[0, 'rgba(120,255,225,0)'], [0.5, 'rgba(120,255,225,' + (0.10 + 0.04 * Math.sin(t * 3 + k)).toFixed(3) + ')'], [1, 'rgba(120,255,225,0)']]);
      c.fillRect(DOOR.x0, y - 14, DOOR.x1 - DOOR.x0, 28);
    }
    for (let k = 0; k < 5; k++) {
      const seed = Math.floor(t * 2) * 7 + k * 13, hx2 = 504 + ((seed * 37) % 270), hy = 120 + ((seed * 53) % 200), a = Math.sin((t * 2 % 1) * PI);
      glow(c, hx2, hy, 10, '#8affe6', 0.22 * a);
    }
    c.restore();
    c.save(); c.globalCompositeOperation = 'lighter';
    c.strokeStyle = 'rgba(140,255,230,' + (0.25 + 0.2 * Math.sin(t * 2.4)).toFixed(3) + ')'; c.lineWidth = 4; openingPath(c); c.stroke();
    c.restore();
    // shuttle redrawn over the field, tail lantern breathing
    if (HG.pod) c.drawImage(HG.pod, 500, 292 - 112);
    glow(c, 640 - 100, 292 - 35, 46, '#ffe27a', 0.25 + 0.15 * Math.sin(t * 2.2));
    const nav = Math.sin(t * 4) > 0.3; if (nav) { glow(c, 640 + 92, 292 - 26, 10, '#8affe6', 0.8); glow(c, 640 - 60, 292 - 96, 9, '#8affe6', 0.6); }
    // arch beacons chase
    if (HG.beacons) HG.beacons.forEach((b, i) => { const a = Math.max(0, Math.sin(t * 3 - i * 0.7)); glow(c, b[0], b[1], 14, '#ffb347', 0.6 * a); c.fillStyle = a > 0.4 ? '#ffe6b0' : '#8a5a2a'; circ(c, b[0], b[1], 2.6); c.fill(); });
    // trial-tower hologram
    towerHolo(c, 330, 314, t);
    // welding sparks on the drone
    if (HG.weld) {
      const on = (t % 2.6) < 1.4;
      if (on) {
        glow(c, HG.weld[0], HG.weld[1], 18 + 6 * Math.sin(t * 40), '#cfe8ff', 0.7);
        for (const s of HG.sparks) { const k = (t * 1.6 * s[1] + s[2]) % 1, a = -PI / 2 + (s[0] - PI) * 0.6, d = k * 26; c.fillStyle = 'rgba(255,220,140,' + (1 - k).toFixed(2) + ')'; c.fillRect(HG.weld[0] + Math.cos(a) * d, HG.weld[1] + Math.sin(a) * d + k * k * 30, 2, 2); }
      }
    }
    // hook lamp and tank indicator blinks
    if (HG.hooks) for (const h of HG.hooks) { const a = 0.5 + 0.5 * Math.sin(t * 2); glow(c, h[0], h[1], 18, '#ff9a3a', 0.3 + 0.4 * a); }
    if (HG.tankLights) HG.tankLights.forEach((p, i) => { const on = Math.sin(t * 2.5 + i * 2) > 0; c.fillStyle = on ? (i === 2 ? '#8affe6' : '#ffd36a') : '#3a2a1a'; circ(c, p[0], p[1], 2.2); c.fill(); if (on) glow(c, p[0], p[1], 8, i === 2 ? '#8affe6' : '#ffb347', 0.5); });
    if (HG.pend) HG.pend.forEach((p, i) => glow(c, p[0], p[1], 16, '#ffc45c', 0.18 + 0.1 * Math.sin(t * 6.3 + i * 1.9) * Math.sin(t * 2.1 + i)));
    if (HG.cone) { const a = Math.max(0, Math.sin(t * 3)); glow(c, HG.cone[0], HG.cone[1], 16, '#ff7a3a', 0.5 * a); }
  }

  // trial tower hologram: stacked tiers that slowly rotate (window marks slide round), a scan band and a rune ring
  function towerHolo(c, x, yb, t) {
    const tiers = 7, TH = 21;
    c.save(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = lin(c, 0, yb - 190, 0, yb, [[0, 'rgba(185,147,255,0)'], [1, 'rgba(185,147,255,0.16)']]);
    poly(c, [[x - 10, yb], [x + 10, yb], [x + 44, yb - 186], [x - 44, yb - 186]]); c.fill();
    const flick = 0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 5.3);
    for (let i = 0; i < tiers; i++) {
      const y1 = yb - 12 - i * TH, y0 = y1 - TH + 4, w1 = 46 - i * 5, w0 = w1 - 4, col = i % 2 ? '#d9b8ff' : '#ffd28a';
      poly(c, [[x - w1 / 2, y1], [x + w1 / 2, y1], [x + w0 / 2, y0], [x - w0 / 2, y0]]);
      c.fillStyle = rgba(col, 0.07 * flick); c.fill();
      c.strokeStyle = rgba(col, 0.6 * flick); c.lineWidth = 1.3; c.stroke();
      for (let k = 0; k < 3; k++) {
        const ph = t * 0.9 + k * 2.09 + i * 0.4, s = Math.sin(ph), front = Math.cos(ph);
        if (front < 0) continue;
        c.fillStyle = rgba('#ffffff', 0.55 * front * flick); c.fillRect(x + s * (w0 / 2 - 4) - 1.5, y0 + 5, 3, TH - 13);
      }
    }
    // crown spire + star
    const ty = yb - 12 - tiers * TH;
    c.strokeStyle = rgba('#ffd28a', 0.8 * flick); c.lineWidth = 1.5; line(c, x, ty + 4, x, ty - 16);
    glow(c, x, ty - 18, 16, '#ffe2a0', 0.6 + 0.2 * Math.sin(t * 3));
    // scan band climbing the tower
    const k = (t * 0.45) % 1, sy = yb - 12 - k * tiers * TH;
    c.fillStyle = rgba('#ffffff', 0.5 * Math.sin(k * PI)); c.fillRect(x - 28 + k * 14, sy - 1, 56 - k * 28, 2);
    // orbiting rune ring + motes
    c.setLineDash([4, 8]); c.lineDashOffset = -t * 18;
    c.strokeStyle = rgba('#c8a8ff', 0.55); c.lineWidth = 1.5; ell(c, x, yb - 60, 42, 9); c.stroke();
    c.setLineDash([]);
    for (let i = 0; i < 4; i++) {
      const a = t * 1.2 + (i / 4) * TAU, mx = x + Math.cos(a) * 42, my = yb - 60 + Math.sin(a) * 9;
      glow(c, mx, my, 7, Math.sin(a) > 0 ? '#ffd28a' : '#b993ff', Math.sin(a) > 0 ? 0.7 : 0.35);
    }
    c.restore();
  }

  G.ROOM_ART.shop = { paint: paintShop, live: liveShop };
  G.ROOM_ART.hangar = { paint: paintHangar, live: liveHangar };
})();
