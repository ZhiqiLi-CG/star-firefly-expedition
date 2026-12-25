// 星萤远征 scene_art_props.js — hand-crafted sprites for the world: the pilot of the 萤火号, six NPC
// characters, seven ore clusters and the warp gate. Loaded after draw_world.js and REPLACES
//   G.drawPlayer(ctx, x, y, {dir, moving, t})   G.drawNPC(ctx, kind, x, y, t)
//   G.drawOre(ctx, item, x, y, t)               G.drawPortal(ctx, x, y, t, label)
// with identical signatures and anchors: (x, y) is the point on the ground under the feet / base.
// Pure Canvas 2D paths and gradients, deterministic in t (no Math.random), light from the upper-left,
// dark ink outlines, balanced save/restore. No shadowBlur (too slow for ~15 sprites per frame).
(function () {
  'use strict';
  const G = window.G;
  if (!G) return;
  const TAU = Math.PI * 2;
  const INK = '#1c2142';
  const FONT = '"Noto Sans SC", sans-serif';

  // =====================================================================
  // helpers
  // =====================================================================
  const rgbCache = {};
  function rgb(c) {
    let v = rgbCache[c];
    if (v) return v;
    let h = c.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    v = rgbCache[c] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    return v;
  }
  function rgba(c, a) {
    const p = rgb(c);
    return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + (a < 0 ? 0 : a > 1 ? 1 : a).toFixed(3) + ')';
  }
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const bell = (k) => Math.sin(clamp01(k) * Math.PI); // 0 → 1 → 0 over k ∈ [0,1]
  function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

  function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.01, r), 0, TAU); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU); }
  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  function poly(c, pts) { c.beginPath(); for (let i = 0; i < pts.length; i++) (i ? c.lineTo : c.moveTo).call(c, pts[i][0], pts[i][1]); c.closePath(); }
  function line(c, x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); for (const s of stops) g.addColorStop(s[0], s[1]); return g; }
  function rad(c, x0, y0, r0, x1, y1, r1, stops) {
    const g = c.createRadialGradient(x0, y0, Math.max(0, r0), x1, y1, Math.max(0.01, r1));
    for (const s of stops) g.addColorStop(s[0], s[1]);
    return g;
  }
  // fill the current path and outline it
  function ink(c, fill, lw, stroke) { c.fillStyle = fill; c.fill(); c.lineWidth = lw || 1.3; c.strokeStyle = stroke || INK; c.stroke(); }
  function glow(c, x, y, r, col, a) {
    if (r <= 0.5 || a <= 0.005) return;
    c.fillStyle = rad(c, x, y, 0, x, y, r, [[0, rgba(col, a)], [0.35, rgba(col, a * 0.5)], [1, rgba(col, 0)]]);
    circle(c, x, y, r); c.fill();
  }
  // elliptical soft glow / shadow on the ground
  function groundGlow(c, x, y, rx, ry, col, a) {
    if (a <= 0.005) return;
    c.save(); c.translate(x, y); c.scale(1, ry / rx);
    c.fillStyle = rad(c, 0, 0, 0, 0, 0, rx, [[0, rgba(col, a)], [0.5, rgba(col, a * 0.45)], [1, rgba(col, 0)]]);
    circle(c, 0, 0, rx); c.fill();
    c.restore();
  }
  function shadow(c, x, y, rx, ry, a) {
    c.save(); c.translate(x, y); c.scale(1, ry / rx);
    c.fillStyle = rad(c, 0, 0, 0, 0, 0, rx, [[0, 'rgba(8,10,30,' + a + ')'], [0.6, 'rgba(8,10,30,' + a * 0.75 + ')'], [1, 'rgba(8,10,30,0)']]);
    circle(c, 0, 0, rx); c.fill();
    c.restore();
  }
  // a limb: polyline stroked with an ink edge, a body colour and a thin highlight
  function limb(c, pts, w, col, hi) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = INK; c.lineWidth = w + 2.5; c.stroke();
    c.strokeStyle = col; c.lineWidth = w; c.stroke();
    if (hi) {
      c.save(); c.translate(-w * 0.18, -w * 0.12);
      c.strokeStyle = hi; c.lineWidth = w * 0.32; c.stroke();
      c.restore();
    }
  }
  function sparkle(c, x, y, r, col, a) {
    if (a <= 0.02 || r <= 0.2) return;
    c.fillStyle = rgba(col, a);
    c.beginPath();
    c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
    c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
  }
  // a band of light that sweeps across whatever clip is active (glint that travels)
  function sweep(c, k, x0, x1, y0, y1, w, a) {
    if (k < 0 || k > 1) return;
    const x = x0 + (x1 - x0) * k;
    c.fillStyle = lin(c, x - w, 0, x + w, 0, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,' + a + ')'], [1, 'rgba(255,255,255,0)']]);
    c.beginPath(); c.moveTo(x - w, y1); c.lineTo(x - w + (y1 - y0) * 0.45, y0); c.lineTo(x + w + (y1 - y0) * 0.45, y0); c.lineTo(x + w, y1); c.closePath(); c.fill();
  }
  // glossy front-facing eyes
  function eyes(c, x, y, gap, T, o) {
    o = o || {};
    const s = o.s || 1, col = o.col || '#271d3c', blink = (T % (o.per || 3.9)) < 0.13;
    const dx = o.dx || 0, dy = o.dy || 0;
    for (let i = -1; i <= 1; i += 2) {
      const ex = x + i * gap;
      if (blink) {
        c.strokeStyle = col; c.lineWidth = 1.15 * s;
        c.beginPath(); c.moveTo(ex - 1.5 * s, y + 0.2); c.quadraticCurveTo(ex, y + 1.1 * s, ex + 1.5 * s, y + 0.2); c.stroke();
      } else {
        ell(c, ex + dx, y + dy, 1.32 * s, 1.78 * s); c.fillStyle = col; c.fill();
        c.fillStyle = '#ffffff'; circle(c, ex + dx - 0.45 * s, y + dy - 0.75 * s, 0.6 * s); c.fill();
        if (o.shine2) { c.fillStyle = 'rgba(255,255,255,0.7)'; circle(c, ex + dx + 0.5 * s, y + dy + 0.8 * s, 0.32 * s); c.fill(); }
      }
    }
  }
  function blush(c, x, y, gap, a, rx) {
    c.fillStyle = 'rgba(255,105,120,' + a + ')';
    ell(c, x - gap, y, rx || 2.1, (rx || 2.1) * 0.55); c.fill();
    ell(c, x + gap, y, rx || 2.1, (rx || 2.1) * 0.55); c.fill();
  }
  // shaded head disc lit from the upper-left
  function head(c, x, y, r, skin, skinL, skinD) {
    circle(c, x, y, r);
    ink(c, rad(c, x - r * 0.4, y - r * 0.45, r * 0.08, x, y, r * 1.04, [[0, skinL], [0.55, skin], [1, skinD]]), 1.4);
  }
  // the same label pill draw_world uses for portals (kept identical so the look does not change)
  function pill(c, text, x, y) {
    c.save();
    c.font = 'bold 14px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(text).width + 22, h = 24;
    x = Math.max(w / 2 + 4, Math.min(960 - w / 2 - 4, x)); // a long name stays on the screen
    rr(c, x - w / 2, y - h / 2, w, h, 12);
    c.fillStyle = 'rgba(14,22,52,0.8)'; c.fill();
    c.strokeStyle = 'rgba(127,240,224,0.85)'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#ffffff'; c.fillText(text, x, y + 1);
    c.restore();
  }

  // =====================================================================
  // the pilot of the 萤火号
  // =====================================================================
  const PL = {
    suit: '#ffcc3a', suitL: '#fff0a8', suitD: '#e2971d', suitDD: '#a7620f',
    teal: '#1fb5aa', tealL: '#7af2df', tealD: '#0f6e73',
    shell: '#f2f6fc', shellD: '#b3c1da', shellDD: '#7a8bb0',
    rim: '#123f55', skin: '#ffdcc4', skinL: '#fff1e6', skinD: '#efab8b', hair: '#3e2850', hairL: '#6b4585',
    boot: '#283264', bootL: '#5565a8', sole: '#eef3fb',
    scarf: '#ff6656', scarfL: '#ffa58c', scarfD: '#c23a3e',
    glove: '#ffffff', gloveD: '#c3cfe5', lamp: '#e8ff6a',
  };

  function pilotBoot(c, ax, ay, r, front) {
    c.save(); c.translate(ax, ay); c.rotate(r);
    c.beginPath();
    c.moveTo(-2.7, -2.3); c.lineTo(2.1, -2.5);
    c.quadraticCurveTo(2.9, -0.3, 4.8, 0.5);
    c.quadraticCurveTo(6.7, 1.2, 6.3, 3.3);
    c.lineTo(-3.4, 3.3);
    c.quadraticCurveTo(-4, 0.3, -2.7, -2.3);
    c.closePath();
    ink(c, lin(c, 0, -2.5, 0, 3.3, front ? [[0, PL.bootL], [1, PL.boot]] : [[0, '#3c4886'], [1, '#1e2650']]), 1.3);
    rr(c, -3.7, 1.9, 10.3, 1.9, 0.9); ink(c, front ? PL.sole : '#b7c2d8', 1.1);
    c.fillStyle = front ? PL.teal : PL.tealD; rr(c, -2.4, -1.5, 4.6, 1.5, 0.6); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.45)'; ell(c, 4.1, 0.6, 1.4, 0.65, 0.3); c.fill();
    c.restore();
  }

  // static parts of the pilot, painted once per facing into cached layers
  function lanternBody(c) {
    c.strokeStyle = INK; c.lineWidth = 1.1;
    c.beginPath(); c.moveTo(-2.2, 2.2); c.quadraticCurveTo(0, -1.4, 2.2, 2.2); c.stroke();
    rr(c, -3, 1.7, 6, 2.2, 1); ink(c, lin(c, -3, 0, 3, 0, [[0, PL.tealL], [1, PL.tealD]]), 1.1);
    ell(c, 0, 7.4, 3.9, 4.5);
    ink(c, rad(c, -0.8, 6.4, 0.3, 0, 7.4, 4.6, [[0, '#ffffff'], [0.35, '#fbffd0'], [0.75, rgba(PL.lamp, 0.9)], [1, rgba('#b8e040', 0.85)]]), 1.1);
    c.strokeStyle = rgba(PL.tealD, 0.7); c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(-1.6, 3.4); c.quadraticCurveTo(-2.4, 7.4, -1.6, 11.4); c.moveTo(1.6, 3.4); c.quadraticCurveTo(2.4, 7.4, 1.6, 11.4); c.stroke();
    rr(c, -2.6, 11.3, 5.2, 1.9, 0.9); ink(c, PL.teal, 1);
    c.fillStyle = 'rgba(255,255,255,0.8)'; ell(c, -1.6, 5.6, 0.7, 1.6, 0.2); c.fill();
  }
  function backpackBody(c, LX) {
    rr(c, -15.4, -14.4, 9.8, 14, 3.6);
    ink(c, lin(c, -15.4 + (LX > 0 ? 0 : 9.8), -14, -15.4 + (LX > 0 ? 9.8 : 0), 0, [[0, '#ffffff'], [0.5, PL.shell], [1, PL.shellD]]), 1.4);
    c.save(); rr(c, -15.4, -14.4, 9.8, 14, 3.6); c.clip();
    c.fillStyle = lin(c, 0, -14.4, 0, -10.6, [[0, PL.tealL], [1, PL.teal]]); c.fillRect(-16, -14.4, 11, 3.6);
    c.fillStyle = rgba(PL.shellDD, 0.55); c.fillRect(-16, -2.4, 11, 2.4);
    c.restore();
    c.strokeStyle = rgba(PL.shellDD, 0.9); c.lineWidth = 0.9;
    line(c, -13.4, -7.4, -9.4, -7.4); line(c, -13.4, -5.6, -9.4, -5.6);
    rr(c, -16.4, -8.6, 3.4, 6.4, 1.4); ink(c, PL.shellD, 1.1);
  }
  function torsoBody(c, LX) {
    const torsoPath = () => {
      c.beginPath();
      c.moveTo(-8, -13);
      c.quadraticCurveTo(0, -15.4, 8.2, -13);
      c.quadraticCurveTo(10.5, -11.6, 10.1, -5.6);
      c.quadraticCurveTo(9.9, 2.5, 0.6, 2.5);
      c.quadraticCurveTo(-9.3, 2.5, -9.5, -5);
      c.quadraticCurveTo(-10, -11.8, -8, -13);
      c.closePath();
    };
    torsoPath();
    c.fillStyle = lin(c, LX * 9, -14, -LX * 9, 2.4, [[0, PL.suitL], [0.42, PL.suit], [1, PL.suitD]]); c.fill();
    c.save(); torsoPath(); c.clip();
    c.fillStyle = lin(c, -10.2, 0, -6.6, 0, [[0, PL.tealD], [1, PL.teal]]); c.fillRect(-10.4, -16, 3.8, 20);
    c.fillStyle = PL.teal; poly(c, [[-3.4, -14.2], [4.6, -14.2], [1.4, -9.2]]); c.fill();
    c.fillStyle = lin(c, 0, -2.4, 0, 0.8, [[0, PL.teal], [1, PL.tealD]]); c.fillRect(-10, -2.4, 20, 3.2);
    c.fillStyle = rgba(PL.suitDD, 0.28); ell(c, 4, 2.6, 9, 2.6); c.fill();
    c.strokeStyle = rgba(PL.suitDD, 0.65); c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(1.4, -9.2); c.lineTo(1.9, -2.4); c.stroke();
    c.beginPath(); c.moveTo(5.6, -1.2); c.quadraticCurveTo(7.6, -4.6, 8.8, -4.4); c.stroke();
    c.beginPath(); c.moveTo(-5.6, -10.6); c.quadraticCurveTo(-5.2, -6, -5.8, -2.4); c.stroke();
    c.restore();
    torsoPath(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
    // shoulder strap, buckle, chest badge
    c.strokeStyle = PL.tealD; c.lineWidth = 2.1;
    c.beginPath(); c.moveTo(-5.4, -12.9); c.quadraticCurveTo(-4.1, -8, -3.8, -2.4); c.stroke();
    c.strokeStyle = rgba(PL.tealL, 0.8); c.lineWidth = 0.7; c.stroke();
    rr(c, 1, -2.7, 2.8, 3.2, 0.7); ink(c, lin(c, 1, -2.7, 3.8, 0.5, [[0, '#ffffff'], [1, '#a9b6cc']]), 0.9);
    circle(c, 5, -8.6, 2.1); ink(c, PL.tealD, 1);
    c.fillStyle = 'rgba(255,255,255,0.8)'; ell(c, 3.9, -9.6, 0.9, 0.45, -0.5); c.fill(); ell(c, 6.1, -9.6, 0.9, 0.45, 0.5); c.fill();
  }
  // helmet in its own coordinates (centre 0,0): shell, crest, ear pod, visor rim and the face behind the glass
  const HR = 13.2, HVX = 5.3, HVY = 1, HVRX = 8.4, HVRY = 7.8, HFX = HVX + 0.9, HFY = HVY + 1.6;
  function helmetBack(c, LX) {
    const R = HR;
    circle(c, 0, 0, R);
    c.fillStyle = rad(c, LX * 5.2, -6.2, 0.8, 0, 0, R * 1.06, [[0, '#ffffff'], [0.5, PL.shell], [1, PL.shellD]]); c.fill();
    c.save(); circle(c, 0, 0, R); c.clip();
    ell(c, -4.2, -1, 2.3, R + 2, -0.22);
    c.fillStyle = lin(c, -7, 0, -1.5, 0, [[0, PL.suitD], [0.5, PL.suit], [1, PL.suitL]]); c.fill();
    c.strokeStyle = PL.teal; c.lineWidth = 0.9; c.stroke();
    c.fillStyle = lin(c, LX * R, -R, -LX * R * 0.6, R, [[0, 'rgba(120,138,180,0)'], [0.55, 'rgba(120,138,180,0)'], [1, 'rgba(90,104,150,0.45)']]);
    c.fillRect(-R, -R, R * 2, R * 2);
    c.restore();
    circle(c, 0, 0, R); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
    // ear pod
    circle(c, -6.1, 1.8, 4.2); ink(c, lin(c, -10, -2, -2, 6, [[0, PL.tealL], [1, PL.tealD]]), 1.2);
    circle(c, -6.1, 1.8, 2.2); ink(c, PL.shell, 0.9, PL.tealD);
    c.fillStyle = '#e8ff8a'; circle(c, -6.1, 1.8, 0.9); c.fill();
    // visor rim + interior + face + hair fringe
    ell(c, HVX, HVY, HVRX + 1.5, HVRY + 1.5, 0.08); ink(c, lin(c, HVX, HVY - 9, HVX, HVY + 9, [[0, '#2a7f93'], [1, PL.rim]]), 1.3);
    c.save(); ell(c, HVX, HVY, HVRX, HVRY, 0.08); c.clip();
    c.fillStyle = '#16304e'; c.fillRect(HVX - HVRX, HVY - HVRY, HVRX * 2, HVRY * 2);
    circle(c, HFX, HFY, 8);
    c.fillStyle = rad(c, HFX - 2.5, HFY - 2.5, 0.4, HFX, HFY, 8, [[0, PL.skinL], [0.6, PL.skin], [1, PL.skinD]]); c.fill();
    c.beginPath(); c.moveTo(HFX - 9, HFY - 4.2);
    c.quadraticCurveTo(HFX - 4, HFY - 9.5, HFX + 6, HFY - 7.2);
    c.quadraticCurveTo(HFX + 8.8, HFY - 5.4, HFX + 9, HFY - 3.4);
    c.quadraticCurveTo(HFX + 6, HFY - 5.2, HFX + 4.8, HFY - 3.6);
    c.quadraticCurveTo(HFX + 2.8, HFY - 5.4, HFX + 0.6, HFY - 3.4);
    c.quadraticCurveTo(HFX - 1.6, HFY - 5.6, HFX - 4.2, HFY - 3.8);
    c.closePath();
    c.fillStyle = lin(c, 0, HFY - 9, 0, HFY - 3, [[0, PL.hairL], [1, PL.hair]]); c.fill();
    c.fillStyle = 'rgba(255,110,120,0.45)'; ell(c, HFX - 4.2, HFY + 2.6, 1.8, 1); c.fill(); ell(c, HFX + 4.6, HFY + 2.6, 1.4, 0.9); c.fill();
    c.restore();
  }
  function playerFace(c, t, moving) {
    // eyes (3/4 view: the far eye is narrower) and mouth; they blink and glance around when idle
    const look = moving ? 0.5 : (Math.sin(t * 0.55) > 0.7 ? -0.6 : 0.3);
    const blink = (t % 3.7) < 0.12;
    const e1x = HFX - 2.6 + look, e2x = HFX + 2.2 + look, ey = HFY - 0.4;
    c.fillStyle = '#261c3c'; c.strokeStyle = '#261c3c';
    if (blink) {
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(e1x - 1.4, ey + 0.4); c.quadraticCurveTo(e1x, ey + 1.3, e1x + 1.4, ey + 0.4); c.stroke();
      c.beginPath(); c.moveTo(e2x - 1.1, ey + 0.4); c.quadraticCurveTo(e2x, ey + 1.2, e2x + 1.1, ey + 0.4); c.stroke();
    } else {
      ell(c, e1x, ey, 1.55, 2.15); c.fill(); ell(c, e2x, ey, 1.25, 2.05); c.fill();
      c.fillStyle = '#ffffff'; circle(c, e1x - 0.4, ey - 0.8, 0.62); c.fill(); circle(c, e2x - 0.3, ey - 0.8, 0.5); c.fill();
      c.fillStyle = 'rgba(120,230,255,0.7)'; circle(c, e1x + 0.3, ey + 0.9, 0.35); c.fill();
    }
    c.strokeStyle = '#7a3a3a'; c.lineWidth = 0.9;
    c.beginPath(); c.arc(HFX + 0.6 + look * 0.4, HFY + 2.9, moving ? 1.7 : 1.5, 0.2 * Math.PI, 0.85 * Math.PI); c.stroke();
  }
  function helmetGlass(c, LX) {
    c.save(); ell(c, HVX, HVY, HVRX, HVRY, 0.08); c.clip();
    c.fillStyle = lin(c, 0, HVY - HVRY, 0, HVY + HVRY, [[0, 'rgba(110,235,255,0.34)'], [0.42, 'rgba(60,150,210,0.04)'], [1, 'rgba(20,70,130,0.26)']]);
    c.fillRect(HVX - HVRX, HVY - HVRY, HVRX * 2, HVRY * 2);
    c.fillStyle = 'rgba(200,250,255,0.16)';
    c.beginPath(); c.ellipse(HVX, HVY + 9, HVRX * 1.4, 6.4, 0, Math.PI, TAU); c.fill();
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 1.5;
    c.beginPath(); c.ellipse(HVX, HVY, HVRX - 1.8, HVRY - 1.8, 0.08, LX > 0 ? -1.75 : -2.75, LX > 0 ? -0.85 : -1.75); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.9)'; circle(c, HVX + LX * 4.6, HVY - 2.6, 0.9); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 0.8;
    c.beginPath(); c.ellipse(HVX, HVY, HVRX - 1.4, HVRY - 1.4, 0.08, 0.35, 1.05); c.stroke();
  }

  function drawPlayer(c, x, y, o) {
    const dir = o.dir === -1 ? -1 : 1, moving = !!o.moving, t = o.t == null ? G.t : o.t;
    const LX = -dir; // local x sign that points at the upper-left light after the flip
    const ph = t * 9.4, sw = moving ? Math.sin(ph) : 0;
    const L1 = 7, L2 = 6.8, ANK = 3.3, AMP = 0.52;
    const breath = Math.sin(t * 2.2);
    const h0 = -(ANK + (L1 + L2) * Math.cos(AMP * sw)); // hip height keeps the planted foot on the ground
    const lean = moving ? 0.075 : 0;
    const bh = moving ? -Math.abs(Math.cos(ph)) * 0.6 : breath * 0.45; // head / chest float
    const lampA = moving ? -0.34 + 0.2 * Math.sin(ph * 2 + 0.8) : 0.1 * Math.sin(t * 1.5);
    const pulse = 0.78 + 0.22 * Math.sin(t * 3.6);

    c.translate(x, y);
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.scale(dir, 1);
    // firefly light pooled on the ground + contact shadow
    c.save(); c.globalCompositeOperation = 'lighter';
    groundGlow(c, -13, 0, 24, 6.5, PL.lamp, 0.13 * pulse);
    c.restore();
    shadow(c, 0, 0, 15, 4.3, 0.34);

    // ---- legs ----
    const leg = (hx, q, front) => {
      const a = moving ? AMP * Math.sin(q) : (front ? 0.07 : -0.07);
      const bend = moving ? 0.95 * Math.max(0, Math.cos(q)) : 0;
      const kx = hx + Math.sin(a) * L1, ky = h0 + Math.cos(a) * L1;
      const b = a - bend;
      const ax = kx + Math.sin(b) * L2, ay = ky + Math.cos(b) * L2;
      limb(c, [[hx, h0 - 1.5], [kx, ky], [ax, ay - 1]], 5.6, front ? PL.suit : PL.suitD, front ? PL.suitL : null);
      // knee pad
      ell(c, kx + 0.7, ky, 2, 1.7, -a); ink(c, front ? lin(c, kx - 2, ky - 2, kx + 2, ky + 2, [[0, PL.tealL], [1, PL.teal]]) : PL.tealD, 1);
      pilotBoot(c, ax, ay, -b * 0.3, front);
    };
    leg(-2.2, ph + Math.PI, false);
    leg(1.8, ph, true);

    // ---- upper body (leans into the walk around the hip) ----
    c.save();
    c.translate(0, h0); c.rotate(lean);

    // back arm
    const arm = (sx, sy, al, front) => {
      const ex = sx + Math.sin(al) * 5.4, ey = sy + Math.cos(al) * 5.4;
      const be = al + 0.5;
      const hx = ex + Math.sin(be) * 4.8, hy = ey + Math.cos(be) * 4.8;
      limb(c, [[sx, sy], [ex, ey], [hx, hy]], 4.7, front ? PL.suit : PL.suitD, front ? PL.suitL : null);
      const cx = ex + Math.sin(be) * 3.1, cy = ey + Math.cos(be) * 3.1;
      circle(c, cx, cy, 2.5); ink(c, front ? PL.teal : PL.tealD, 1.1);
      circle(c, hx, hy, 2.75);
      ink(c, front ? rad(c, hx - 1, hy - 1, 0.2, hx, hy, 3, [[0, '#ffffff'], [1, PL.gloveD]]) : PL.gloveD, 1.2);
    };
    arm(-1.8, -11.8 + bh, moving ? 0.8 * sw : -0.14 - breath * 0.03, false);

    // lantern rod + firefly lantern (hangs from a hook above the backpack)
    c.beginPath(); c.moveTo(-11.6, -13.6 + bh); c.quadraticCurveTo(-12.2, -27 + bh, -18, -30.5 + bh);
    c.strokeStyle = INK; c.lineWidth = 2.8; c.stroke();
    c.strokeStyle = '#8f9cc0'; c.lineWidth = 1.3; c.stroke();
    const hookX = -18, hookY = -30.5 + bh;
    c.save();
    c.translate(hookX, hookY); c.rotate(-lampA);
    blit(c, layer('plamp', -4.6, -1.4, 4.6, 14, lanternBody));
    // the firefly inside
    const fx = Math.sin(t * 2.7) * 1.1, fy = 7.2 + Math.cos(t * 3.3) * 1.3, wf = Math.abs(Math.sin(t * 31));
    c.fillStyle = 'rgba(255,255,255,0.85)';
    ell(c, fx - 0.9, fy - 1, 1.1, 0.5 + 0.5 * wf, -0.5); c.fill(); ell(c, fx + 0.9, fy - 1, 1.1, 0.5 + 0.5 * wf, 0.5); c.fill();
    c.fillStyle = '#5a6a20'; circle(c, fx, fy - 0.4, 0.8); c.fill();
    c.fillStyle = '#ffffff'; circle(c, fx, fy + 0.7, 1); c.fill();
    c.restore();

    // backpack
    c.save(); c.translate(0, bh); blit(c, layer('pk' + dir, -17.6, -15.6, -4, 1.4, (g) => backpackBody(g, LX))); c.restore();
    glow(c, -8.2, -3 + bh, 3.2, PL.lamp, 0.6 * pulse);
    c.fillStyle = '#f6ffb0'; circle(c, -8.2, -3 + bh, 0.9); c.fill();

    // scarf tail streaming behind
    {
      const ax0 = -4.2, ay0 = -12.4 + bh, len = moving ? 18 : 13, n = 8, top = [], bot = [];
      for (let i = 0; i <= n; i++) {
        const k = i / n;
        const wv = Math.sin(t * (moving ? 13 : 3.2) - k * 5) * k * (moving ? 2.3 : 0.9);
        const px = ax0 - len * k * (moving ? 1 : 0.55), py = ay0 + k * len * (moving ? 0.22 : 0.85) + wv;
        const w = 2.6 * (1 - 0.3 * k);
        top.push([px, py - w]); bot.push([px, py + w]);
      }
      const tip = top[n], tipB = bot[n];
      c.beginPath(); c.moveTo(top[0][0], top[0][1]);
      for (let i = 1; i <= n; i++) c.lineTo(top[i][0], top[i][1]);
      c.lineTo((tip[0] + tipB[0]) / 2 + 1.6, (tip[1] + tipB[1]) / 2); // notched tip
      for (let i = n; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]);
      c.closePath();
      ink(c, lin(c, ax0, ay0 - 2, ax0, ay0 + 6, [[0, PL.scarfL], [0.5, PL.scarf], [1, PL.scarfD]]), 1.2);
      c.strokeStyle = 'rgba(255,240,210,0.75)'; c.lineWidth = 0.8;
      c.beginPath(); c.moveTo((top[1][0] + bot[1][0]) / 2, (top[1][1] + bot[1][1]) / 2);
      for (let i = 2; i < n; i++) c.lineTo((top[i][0] + bot[i][0]) / 2, (top[i][1] + bot[i][1]) / 2);
      c.stroke();
    }

    // torso (one-piece flight suit)
    c.save(); c.translate(0, bh * 0.5); blit(c, layer('pt' + dir, -11.2, -16.4, 11.6, 4.2, (g) => torsoBody(g, LX))); c.restore();
    glow(c, 5, -8.6 + bh * 0.5, 4.2, PL.lamp, 0.55 * pulse);
    c.fillStyle = '#f7ffc0'; circle(c, 5, -8.6 + bh * 0.5, 0.95); c.fill();

    // collar ring
    ell(c, 0.9, -13.3 + bh, 7.3, 2.5); ink(c, lin(c, 0, -15.8 + bh, 0, -10.8 + bh, [[0, PL.tealL], [1, PL.tealD]]), 1.2);

    // ---- helmet ----
    const hx = 1.6, hy = -27.2 + bh, R = 13.2;
    // antenna (springs back when running)
    {
      const sway = moving ? -2.6 + Math.sin(ph * 2) * 0.9 : Math.sin(t * 1.8) * 1.1;
      const bx = hx - 5.6, by = hy - 11.9, tx = hx - 8.4 + sway, ty = hy - 19.4;
      c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx - 0.4, by - 5, tx, ty);
      c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke();
      c.strokeStyle = '#7d8bb4'; c.lineWidth = 0.9; c.stroke();
      glow(c, tx, ty, 6.5, PL.lamp, 0.45 * pulse);
      circle(c, tx, ty, 2.1); ink(c, rad(c, tx - 0.7, ty - 0.7, 0.1, tx, ty, 2.2, [[0, '#ffffff'], [1, '#c6ef3c']]), 1.1);
    }
    c.save(); c.translate(hx, hy);
    blit(c, layer('phA' + dir, -15, -15, 16.6, 15.2, (g) => helmetBack(g, LX)));
    playerFace(c, t, moving);
    blit(c, layer('phB' + dir, -4.4, -8.4, 15.4, 10.6, (g) => helmetGlass(g, LX)));
    c.restore();

    // scarf knot under the chin, front flap
    {
      const kx = 4.6, ky = -12.4 + bh;
      const fl = moving ? Math.sin(t * 13) * 0.5 : Math.sin(t * 2.4) * 0.3;
      poly(c, [[kx - 0.6, ky + 0.6], [kx + 2.4 + fl, ky + 6.4], [kx + 0.4 + fl, ky + 7.2], [kx - 1.8, ky + 1.4]]);
      ink(c, PL.scarfD, 1);
      ell(c, kx, ky, 2.6, 2.1); ink(c, rad(c, kx - 1, ky - 1, 0.2, kx, ky, 2.8, [[0, PL.scarfL], [1, PL.scarf]]), 1.1);
    }

    // front arm
    arm(1.4, -11.5 + bh, moving ? -0.8 * sw : 0.12 + breath * 0.03, true);
    c.restore(); // upper body

    // the lantern's soft light spills over the sprite
    const lx = hookX + Math.sin(lampA) * 7.4, ly = h0 + hookY + Math.cos(lampA) * 7.4;
    c.save(); c.globalCompositeOperation = 'lighter';
    glow(c, lx, ly, 19, PL.lamp, 0.3 * pulse);
    glow(c, lx, ly, 7, '#ffffff', 0.25 * pulse);
    c.restore();
  }

  // =====================================================================
  // NPCs — six original characters
  // =====================================================================
  const NPC = {};

  // ---- 老驾驶员 / captain: veteran pilot with a peaked cap, bomber jacket and a steaming mug ----
  NPC.pilot = function (c, T) {
    const br = Math.sin(T * 2) * 0.55;
    const k = T % 7.5, sip = k > 4.8 && k < 6.6 ? bell((k - 4.8) / 1.8) : 0;
    shadow(c, 0, 0, 16, 4.6, 0.32);
    // legs + boots
    for (const s of [-1, 1]) {
      const lx = s * 3.8;
      rr(c, lx - 3.1, -18, 6.2, 14.5, 2.4);
      ink(c, lin(c, lx - 3, 0, lx + 3, 0, [[0, '#5a6ba3'], [0.5, '#3d4c82'], [1, '#2a3462']]), 1.3);
      c.fillStyle = 'rgba(16,22,52,0.35)'; rr(c, lx - 2.3 + s * 0.3, -12.8, 4.6, 3.4, 1); c.fill();
      const bx = lx + s * 0.9;
      c.beginPath(); c.ellipse(bx, -2.4, 4.4, 3.4, 0, Math.PI, 0); c.lineTo(bx + 4.7, 0); c.lineTo(bx - 4.7, 0); c.closePath();
      ink(c, lin(c, 0, -6, 0, 0, [[0, '#b0703e'], [1, '#6c3a20']]), 1.3);
      c.fillStyle = '#3a2216'; c.fillRect(bx - 4.6, -1.2, 9.2, 1.2);
      c.fillStyle = 'rgba(255,230,190,0.45)'; ell(c, bx - 1.3, -3.6, 1.6, 0.8, -0.3); c.fill();
    }
    c.translate(0, br * 0.4);
    // back arm, fist on the hip
    limb(c, [[-9.6, -32.5], [-14.4, -25], [-10.2, -19.2]], 5.2, '#7a4326');
    circle(c, -10.2, -19.2, 2.6); ink(c, '#e7ab84', 1.2);
    // jacket
    const jacket = () => {
      c.beginPath();
      c.moveTo(-10.4, -36.4);
      c.quadraticCurveTo(0, -39.2, 10.4, -36.4);
      c.quadraticCurveTo(12.8, -33, 12.1, -26);
      c.lineTo(11, -16.6);
      c.quadraticCurveTo(0, -14.2, -11, -16.6);
      c.lineTo(-12.1, -26);
      c.quadraticCurveTo(-12.8, -33, -10.4, -36.4);
      c.closePath();
    };
    jacket(); c.fillStyle = lin(c, -12, -38, 12, -15, [[0, '#cd8450'], [0.45, '#9c5631'], [1, '#62311d']]); c.fill();
    c.save(); jacket(); c.clip();
    c.fillStyle = '#4e2618'; c.fillRect(-13, -19.6, 26, 6);
    c.strokeStyle = 'rgba(255,220,190,0.16)'; c.lineWidth = 0.8;
    for (let i = -11; i <= 11; i += 2) line(c, i, -19.2, i, -15);
    c.strokeStyle = 'rgba(255,225,190,0.35)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(-10.5, -33.5); c.quadraticCurveTo(-9, -27, -9.8, -21); c.stroke();
    c.fillStyle = 'rgba(40,16,10,0.28)'; rr(c, -9, -29.5, 6, 3.6, 1); c.fill(); rr(c, 3.2, -29.5, 6, 3.6, 1); c.fill();
    c.restore();
    jacket(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
    c.strokeStyle = '#f0d8a4'; c.lineWidth = 0.9; c.setLineDash([1.2, 1]);
    line(c, 0.4, -32, 0.4, -19.6); c.setLineDash([]);
    // gold wing pin
    c.fillStyle = '#ffd24a';
    poly(c, [[3.6, -31.6], [6.6, -32.8], [5.4, -31]]); c.fill(); poly(c, [[9.6, -31.6], [6.6, -32.8], [7.8, -31]]); c.fill();
    circle(c, 6.6, -31.6, 1.1); ink(c, '#ffe68a', 0.7, '#8a5a12');
    sparkle(c, 7.2, -32.4, 2.2 * bell(((T * 0.4) % 1) * 3 - 1), '#ffffff', 0.9);
    // fleece collar
    c.beginPath();
    c.moveTo(-9.4, -36.6);
    c.quadraticCurveTo(-11, -31, -5.6, -30.2);
    c.quadraticCurveTo(-2.4, -32.8, 0, -31.2);
    c.quadraticCurveTo(2.4, -32.8, 5.6, -30.2);
    c.quadraticCurveTo(11, -31, 9.4, -36.6);
    c.quadraticCurveTo(0, -41, -9.4, -36.6);
    c.closePath();
    ink(c, lin(c, -9, -40, 9, -30, [[0, '#fffaf0'], [0.6, '#f0e2c2'], [1, '#c9b48a']]), 1.3);
    c.strokeStyle = 'rgba(160,130,90,0.55)'; c.lineWidth = 0.7;
    for (const p of [[-7, -34], [-4, -32.4], [4, -32.4], [7, -34]]) { c.beginPath(); c.arc(p[0], p[1], 1.1, 0.2, 2.6); c.stroke(); }
    // head
    const hy = -46.5;
    circle(c, -10, hy + 1, 2.4); ink(c, '#e7ab84', 1.1); circle(c, 10, hy + 1, 2.4); ink(c, '#e7ab84', 1.1);
    head(c, 0, hy, 10.2, '#efbb92', '#ffe0c6', '#d68f67');
    // silver sideburns + beard
    c.fillStyle = lin(c, 0, hy - 4, 0, hy + 11, [[0, '#f4f6fb'], [1, '#c3cad8']]);
    c.beginPath();
    c.moveTo(-9.8, hy - 2); c.quadraticCurveTo(-10.4, hy + 6.5, -4.5, hy + 9.6); c.quadraticCurveTo(0, hy + 11.8, 4.5, hy + 9.6);
    c.quadraticCurveTo(10.4, hy + 6.5, 9.8, hy - 2); c.lineTo(8.2, hy - 1.5); c.quadraticCurveTo(8.2, hy + 5, 4, hy + 6.8);
    c.quadraticCurveTo(0, hy + 7.8, -4, hy + 6.8); c.quadraticCurveTo(-8.2, hy + 5, -8.2, hy - 1.5); c.closePath();
    c.fill(); c.strokeStyle = 'rgba(90,100,130,0.8)'; c.lineWidth = 0.9; c.stroke();
    // moustache
    c.beginPath();
    c.moveTo(0, hy + 3.4); c.quadraticCurveTo(-3, hy + 2.4, -5.6, hy + 4.8); c.quadraticCurveTo(-2.6, hy + 5.4, 0, hy + 4.6);
    c.quadraticCurveTo(2.6, hy + 5.4, 5.6, hy + 4.8); c.quadraticCurveTo(3, hy + 2.4, 0, hy + 3.4); c.closePath();
    ink(c, '#eef1f7', 0.8, '#6a7390');
    c.strokeStyle = '#8a3a34'; c.lineWidth = 0.9; c.beginPath(); c.arc(0, hy + 5.2, 1.6, 0.25 * Math.PI, 0.75 * Math.PI); c.stroke();
    // nose, eyes, brows, crow's feet
    c.fillStyle = 'rgba(190,110,80,0.55)'; ell(c, 0.4, hy + 1.6, 1.6, 1.2); c.fill();
    eyes(c, 0, hy - 1.4, 3.8, T, { s: 0.92, per: 4.3 });
    c.strokeStyle = '#d8dde8'; c.lineWidth = 1.7;
    line(c, -6, hy - 5.2, -2.2, hy - 4.6); line(c, 6, hy - 5.2, 2.2, hy - 4.6);
    c.strokeStyle = 'rgba(150,80,60,0.45)'; c.lineWidth = 0.6;
    line(c, -7.2, hy - 1.6, -8.6, hy - 2.4); line(c, -7.2, hy - 0.8, -8.6, hy - 0.4);
    line(c, 7.2, hy - 1.6, 8.6, hy - 2.4); line(c, 7.2, hy - 0.8, 8.6, hy - 0.4);
    blush(c, 0, hy + 1.8, 6.2, 0.3, 1.8);
    // peaked captain's cap
    c.beginPath();
    c.moveTo(-10.6, hy - 5.6);
    c.quadraticCurveTo(-13.4, hy - 13.6, -3, hy - 15.6);
    c.quadraticCurveTo(9.6, hy - 17, 12.2, hy - 10.6);
    c.quadraticCurveTo(12.6, hy - 7.4, 10.6, hy - 5.6);
    c.closePath();
    ink(c, lin(c, -10, hy - 16, 10, hy - 6, [[0, '#4b5c9e'], [0.5, '#2f3b74'], [1, '#1d2552']]), 1.4);
    rr(c, -10.6, hy - 8.6, 21.2, 3.6, 1.2); ink(c, '#1a2048', 1.1);
    c.strokeStyle = '#ffd24a'; c.lineWidth = 0.9; line(c, -9.6, hy - 6.8, 9.6, hy - 6.8);
    // firefly cap badge
    glow(c, 0, hy - 10.6, 4.6, '#eaff6a', 0.45);
    c.fillStyle = '#ffd24a'; ell(c, -2, hy - 11, 1.8, 1, -0.4); c.fill(); ell(c, 2, hy - 11, 1.8, 1, 0.4); c.fill();
    circle(c, 0, hy - 10.6, 1.4); ink(c, '#f4ff9a', 0.7, '#7a5a10');
    // glossy visor brim
    c.beginPath(); c.moveTo(-10.8, hy - 5.4); c.quadraticCurveTo(0, hy - 1.2, 11, hy - 5.4); c.quadraticCurveTo(0, hy - 3.8, -10.8, hy - 5.4); c.closePath();
    ink(c, '#151a38', 1.1);
    c.strokeStyle = 'rgba(160,190,255,0.6)'; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(-7, hy - 4.6); c.quadraticCurveTo(-2, hy - 3.1, 2, hy - 3.3); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.1;
    c.beginPath(); c.moveTo(-7, hy - 12.6); c.quadraticCurveTo(-3, hy - 15, 2, hy - 15); c.stroke();
    // front arm with the mug (sips now and then)
    const hxm = 8.2 - sip * 3.4, hym = -21.6 - sip * 14.6;
    limb(c, [[9.8, -33], [13.8 - sip * 0.6, -25.4 - sip * 6], [hxm + 2, hym + 1]], 5.2, '#a45d34', 'rgba(255,215,180,0.35)');
    // shoulder patch
    circle(c, 11.4, -31.4, 2.3); ink(c, '#1fb5aa', 0.9);
    c.fillStyle = '#eaff6a'; circle(c, 11.4, -31.4, 0.8); c.fill();
    // mug + steam
    rr(c, hxm - 3.3, hym - 5.6, 6.6, 7.2, 1.6);
    ink(c, lin(c, hxm - 3.3, 0, hxm + 3.3, 0, [[0, '#ffffff'], [1, '#c8d2e6']]), 1.2);
    c.fillStyle = '#1fb5aa'; c.fillRect(hxm - 3.2, hym - 3.4, 6.4, 1.6);
    c.strokeStyle = INK; c.lineWidth = 1.1; c.beginPath(); c.arc(hxm + 3.6, hym - 1.8, 1.8, -1.3, 1.3); c.stroke();
    circle(c, hxm + 1.9, hym + 0.6, 2.5); ink(c, '#efb48c', 1.1);
    if (sip < 0.3) {
      c.lineWidth = 1.25; c.lineCap = 'round';
      for (let i = 0; i < 2; i++) {
        const q = (T * 0.55 + i * 0.5) % 1, a = bell(q) * 0.85;
        c.strokeStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
        const sx = hxm - 1 + i * 2, sy = hym - 6 - q * 9;
        c.beginPath(); c.moveTo(sx, sy + 3); c.quadraticCurveTo(sx + 2 * Math.sin(T * 3 + i), sy + 1.5, sx, sy); c.quadraticCurveTo(sx - 2 * Math.sin(T * 3 + i), sy - 1.5, sx, sy - 3); c.stroke();
      }
    }
  };

  // ---- 研究员: scientist with flared lab coat, tech goggles and a hologram tablet ----
  NPC.scientist = function (c, T) {
    const br = Math.sin(T * 1.8) * 0.5;
    const tapK = (T * 1.25) % 2.4, tap = tapK < 0.22 ? bell(tapK / 0.22) : 0;
    const look = Math.sin(T * 0.6) > 0.55;
    shadow(c, 0, 0, 14.5, 4.3, 0.3);
    for (const s of [-1, 1]) {
      const lx = s * 3.3;
      rr(c, lx - 2.5, -21, 5, 18.5, 2.2); ink(c, lin(c, lx - 2.5, 0, lx + 2.5, 0, [[0, '#5d6290'], [1, '#383c66']]), 1.2);
      const bx = lx + s * 0.8;
      c.beginPath(); c.ellipse(bx, -2.1, 3.8, 2.9, 0, Math.PI, 0); c.lineTo(bx + 4, 0); c.lineTo(bx - 4, 0); c.closePath();
      ink(c, lin(c, 0, -5, 0, 0, [[0, '#4fe0d2'], [1, '#1b8e8e']]), 1.2);
      c.fillStyle = '#f4f8ff'; c.fillRect(bx - 3.9, -1.3, 7.8, 1.3);
    }
    c.translate(0, br * 0.4);
    // coat
    const coat = () => {
      c.beginPath();
      c.moveTo(-8.4, -40.4);
      c.quadraticCurveTo(0, -42.8, 8.4, -40.4);
      c.quadraticCurveTo(11.6, -38.4, 11.6, -30);
      c.quadraticCurveTo(12.6, -18, 14, -8.6 + Math.sin(T * 1.7) * 0.4);
      c.quadraticCurveTo(0, -5.6, -14, -8.6 - Math.sin(T * 1.7) * 0.4);
      c.quadraticCurveTo(-12.6, -18, -11.6, -30);
      c.quadraticCurveTo(-11.6, -38.4, -8.4, -40.4);
      c.closePath();
    };
    coat(); c.fillStyle = lin(c, -13, -40, 14, -8, [[0, '#ffffff'], [0.5, '#edf2fb'], [1, '#b9c4dc']]); c.fill();
    c.save(); coat(); c.clip();
    c.fillStyle = lin(c, 0, -41, 0, -28, [[0, '#6b5bd0'], [1, '#43378f']]);
    poly(c, [[-4.2, -41], [4.2, -41], [0, -28.5]]); c.fill();
    c.fillStyle = '#7d6de0'; rr(c, -3.4, -42.4, 6.8, 3.4, 1.4); c.fill();
    c.fillStyle = 'rgba(120,135,175,0.28)'; poly(c, [[0, -28.5], [14.5, -9], [14.5, -40], [6, -40]]); c.fill();
    c.strokeStyle = 'rgba(110,124,165,0.75)'; c.lineWidth = 0.9;
    c.beginPath(); c.moveTo(-4.2, -41); c.lineTo(-1.2, -30.6); c.lineTo(-6.4, -35); c.stroke();
    c.beginPath(); c.moveTo(4.2, -41); c.lineTo(1.2, -30.6); c.lineTo(6.4, -35); c.stroke();
    line(c, 0, -28.5, 0, -6);
    c.beginPath(); c.moveTo(-6, -14); c.quadraticCurveTo(-8, -11, -7.6, -7); c.stroke();
    c.fillStyle = lin(c, 0, -10, 0, -5, [[0, '#1fb5aa'], [1, '#0f7a7a']]); c.fillRect(-15, -10.4, 30, 1.5);
    rr(c, -10.6, -20.4, 5.6, 4.4, 1); c.stroke();
    c.restore();
    coat(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
    // pens in the breast pocket
    rr(c, -8.8, -34.8, 1.3, 4.6, 0.5); ink(c, '#ff6a6a', 0.6); rr(c, -7.1, -35.6, 1.3, 5.4, 0.5); ink(c, '#4a8cff', 0.6);
    c.strokeStyle = 'rgba(110,124,165,0.75)'; c.lineWidth = 0.9; rr(c, -9.6, -31.8, 5, 3.6, 0.8); c.stroke();
    // ID badge
    rr(c, 4.4, -35.4, 3.6, 4.6, 0.8); ink(c, '#eaf9ff', 0.7);
    c.fillStyle = '#1fb5aa'; c.fillRect(4.9, -34.9, 2.6, 1.4);
    // back arm (crosses the body, holds the stylus)
    const sxp = 3.4 + tap * 1.2, syp = -27.6 + tap * 0.8;
    limb(c, [[-8.4, -37.6], [-9.6, -29.6], [sxp - 1.6, syp + 1]], 4.6, '#f3f6fc', '#ffffff');
    circle(c, -8.6, -29.6 + 1, 2.2); c.fillStyle = '#1fb5aa'; c.fill();
    // tablet + hologram
    c.save();
    c.translate(11.4, -26.6); c.rotate(-0.14);
    rr(c, -6.6, -5.2, 13.2, 9.6, 1.8); ink(c, '#2a3258', 1.2);
    const scr = 0.75 + 0.25 * Math.sin(T * 3.4);
    rr(c, -5.5, -4.1, 11, 7.4, 1); c.fillStyle = lin(c, 0, -3.6, 0, 2.8, [[0, rgba('#7af2ff', scr)], [1, rgba('#1f9ec4', scr)]]); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 0.6;
    c.beginPath(); c.moveTo(-3.6, 1.6); c.lineTo(-1.8, -0.4); c.lineTo(-0.2, 0.8); c.lineTo(1.6, -1.8); c.lineTo(3.6, -1); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(-3.6, -2.9, 3, 0.7);
    c.restore();
    {
      const hx = 14.6, hy = -41.5, fl = 0.55 + 0.25 * Math.sin(T * 9) * Math.sin(T * 2.3);
      c.save(); c.globalCompositeOperation = 'lighter';
      c.fillStyle = lin(c, 0, -29, 0, hy, [[0, rgba('#5ff0ff', 0.32 * fl)], [1, rgba('#5ff0ff', 0)]]);
      poly(c, [[8.6, -29.4], [14.2, -30.6], [hx + 5.6, hy], [hx - 5.6, hy]]); c.fill();
      glow(c, hx, hy, 9, '#5ff0ff', 0.3 * fl);
      c.strokeStyle = rgba('#a8fbff', 0.85 * fl); c.lineWidth = 0.8;
      circle(c, hx, hy, 4.4); c.stroke();
      ell(c, hx, hy, 4.4 * Math.abs(Math.cos(T * 1.6)), 4.4); c.stroke();
      ell(c, hx, hy, 4.4, 1.5); c.stroke();
      ell(c, hx, hy + 0.2, 7.2, 2.2, -0.25); c.strokeStyle = rgba('#ffe27a', 0.8 * fl); c.stroke();
      const ma = T * 2.2; c.fillStyle = rgba('#ffffff', fl);
      circle(c, hx + Math.cos(ma) * 7.2 * Math.cos(-0.25), hy + 0.2 + Math.sin(ma) * 2.2 + Math.cos(ma) * 7.2 * Math.sin(-0.25), 0.9); c.fill();
      c.restore();
    }
    // front arm holding the tablet from below
    limb(c, [[8.6, -37.6], [12.6, -31.2], [11.4, -23.6]], 4.6, '#e9eef8', '#ffffff');
    circle(c, 11.4, -23.6, 2.3); ink(c, '#f6d4b8', 1.1);
    // stylus hand
    c.strokeStyle = INK; c.lineWidth = 1.4; line(c, sxp, syp, sxp + 3.6, syp - 3.2);
    c.strokeStyle = '#ffd24a'; c.lineWidth = 0.7; line(c, sxp, syp, sxp + 3.6, syp - 3.2);
    circle(c, sxp, syp, 2.3); ink(c, '#f6d4b8', 1.1);
    // head
    const hy = -49.6;
    circle(c, -10, hy + 1.2, 2.3); ink(c, '#f2c6a6', 1); circle(c, 10, hy + 1.2, 2.3); ink(c, '#f2c6a6', 1);
    // hair back + bun with a pencil
    c.beginPath(); c.moveTo(-10.6, hy + 4); c.quadraticCurveTo(-13, hy - 9, 0, hy - 11.6); c.quadraticCurveTo(13, hy - 9, 10.6, hy + 4); c.quadraticCurveTo(11.8, hy + 7.6, 8.8, hy + 8.2); c.lineTo(-8.8, hy + 8.2); c.quadraticCurveTo(-11.8, hy + 7.6, -10.6, hy + 4); c.closePath();
    ink(c, lin(c, -10, hy - 12, 10, hy + 8, [[0, '#6c5ed8'], [1, '#3a2f86']]), 1.3);
    c.strokeStyle = INK; c.lineWidth = 2.2; line(c, -5.4, hy - 17.4, 6.6, hy - 12.6);
    c.strokeStyle = '#ffc94a'; c.lineWidth = 1.1; line(c, -5.4, hy - 17.4, 6.6, hy - 12.6);
    c.fillStyle = '#ff8a8a'; circle(c, -5.4, hy - 17.4, 0.8); c.fill();
    circle(c, 0.4, hy - 14.2, 4.6); ink(c, lin(c, -4, hy - 19, 4, hy - 10, [[0, '#7d70e6'], [1, '#43378f']]), 1.3);
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 0.8; c.beginPath(); c.arc(0.4, hy - 14.2, 3, 3.6, 4.8); c.stroke();
    head(c, 0, hy, 9.8, '#fad7bd', '#fff0e4', '#e6ae8e');
    // fringe
    c.beginPath(); c.moveTo(-10.2, hy + 1);
    c.quadraticCurveTo(-11.4, hy - 10.4, 1, hy - 10.6);
    c.quadraticCurveTo(10.6, hy - 10, 10.4, hy + 1.4);
    c.quadraticCurveTo(8.6, hy - 4, 5, hy - 4.6);
    c.quadraticCurveTo(1.6, hy - 2.6, -1.4, hy - 5.4);
    c.quadraticCurveTo(-5.8, hy - 3.6, -8, hy - 4.6);
    c.quadraticCurveTo(-9.4, hy - 1.6, -10.2, hy + 1);
    c.closePath();
    ink(c, lin(c, -10, hy - 11, 8, hy, [[0, '#7d70e6'], [1, '#4a3ea0']]), 1.2);
    // face: eyes glance from the tablet to the viewer
    eyes(c, 0, hy + 0.8, 3.6, T + 1.3, { s: 0.95, dx: look ? 0 : 0.6, dy: look ? 0 : 0.7 });
    c.strokeStyle = '#3a2f86'; c.lineWidth = 0.9;
    line(c, -5.4, hy - 2.8, -2.2, hy - 3.2); line(c, 2.2, hy - 3.2, 5.4, hy - 2.8);
    c.strokeStyle = '#a04a4a'; c.lineWidth = 0.9;
    c.beginPath(); c.arc(0.3, hy + 4.4, look ? 1.6 : 1.1, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
    blush(c, 0, hy + 3.4, 5.8, 0.3, 1.7);
    c.fillStyle = 'rgba(170,100,70,0.55)';
    for (const p of [[-6.4, 3.1], [-5.3, 3.9], [-7.2, 4.1], [6.4, 3.1], [5.3, 3.9], [7.2, 4.1]]) { circle(c, p[0], hy + p[1], 0.32); c.fill(); }
    // tech goggles pushed up on the forehead
    c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-10.4, hy - 4.6); c.quadraticCurveTo(0, hy - 8.4, 10.4, hy - 4.6); c.stroke();
    c.strokeStyle = '#e56a8a'; c.lineWidth = 1.4; c.stroke();
    for (const gx of [-4.3, 4.3]) {
      circle(c, gx, hy - 6.8, 3.4); ink(c, lin(c, gx - 3, hy - 10, gx + 3, hy - 3, [[0, '#ffe6a0'], [1, '#c8862a']]), 1.2);
      circle(c, gx, hy - 6.8, 2.3);
      c.fillStyle = rad(c, gx - 0.8, hy - 7.6, 0.2, gx, hy - 6.8, 2.4, [[0, '#ffffff'], [0.35, '#8af4ff'], [1, '#1a7fa8']]); c.fill();
    }
    c.fillStyle = 'rgba(255,255,255,' + (0.5 + 0.5 * bell(((T * 0.3) % 1) * 4 - 1)).toFixed(3) + ')';
    circle(c, -5.2, hy - 7.8, 0.8); c.fill();
  };

  // ---- 护理机: hovering nurse helper unit with a face screen and a healing-gel belly ----
  NPC.robot = function (c, T) {
    const hov = Math.sin(T * 2.6) * 2.4, h01 = (hov + 2.4) / 4.8; // 0 high … 1 low
    const k = T % 8.2, happy = k > 5.2 && k < 6.8, blink = (T % 3.3) < 0.12 || (k > 7.3 && k < 7.42);
    const wave = Math.sin(T * 5.2), waving = (T % 6) < 2.4;
    // ground: pulsing light ring + shadow that tightens as it rises
    c.save(); c.globalCompositeOperation = 'lighter';
    groundGlow(c, 0, 0, 20, 5.8, '#5ff0e6', 0.22 + 0.1 * Math.sin(T * 5));
    c.restore();
    shadow(c, 0, 0, 10 + h01 * 3, 3.2 + h01 * 0.8, 0.22 + h01 * 0.1);
    c.strokeStyle = rgba('#7ff6ee', 0.55 + 0.25 * Math.sin(T * 5)); c.lineWidth = 1.2;
    ell(c, 0, 0, 11 + Math.sin(T * 5) * 0.8, 3); c.stroke();
    // thruster beam
    c.save(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = lin(c, 0, -11 + hov, 0, 0, [[0, 'rgba(120,250,240,0.5)'], [1, 'rgba(120,250,240,0)']]);
    poly(c, [[-3.6, -11 + hov], [3.6, -11 + hov], [7, 0], [-7, 0]]); c.fill();
    c.restore();
    c.translate(0, hov);
    // nozzle
    ell(c, 0, -11.4, 5.2, 2.6); ink(c, lin(c, -5, 0, 5, 0, [[0, '#6d7aa0'], [1, '#353f66']]), 1.2);
    ell(c, 0, -10.6, 3, 1.1); c.fillStyle = '#c8fffa'; c.fill();
    // left arm holding a heal capsule
    limb(c, [[-10, -27.6], [-14.6, -22.6], [-15, -17.6]], 3, '#9aa8c6');
    c.save(); c.translate(-15.2, -16.4); c.rotate(0.35);
    rr(c, -2, -3.8, 4, 7.6, 2); ink(c, lin(c, 0, -3.8, 0, 3.8, [[0, '#ffffff'], [0.5, '#ffffff'], [0.5, '#4fe0a0'], [1, '#1f9e72']]), 1);
    c.restore();
    circle(c, -15, -17.6, 2.5); ink(c, '#1fb5aa', 1.1);
    // right arm waving
    const wa = waving ? wave : 0;
    const rx2 = 16.6 + wa * 1.6, ry2 = waving ? -37 + Math.abs(wa) * 0.6 : -18.4;
    limb(c, [[10, -27.6], [15.4, waving ? -30 : -23], [rx2, ry2]], 3, '#9aa8c6');
    circle(c, rx2, ry2, 2.6); ink(c, '#1fb5aa', 1.1);
    // egg body
    ell(c, 0, -23.6, 11.4, 12.2);
    ink(c, rad(c, -4, -29, 0.5, 0, -23.6, 12.6, [[0, '#ffffff'], [0.55, '#e9eff8'], [1, '#a5b4d2']]), 1.5);
    c.save(); ell(c, 0, -23.6, 11.4, 12.2); c.clip();
    c.fillStyle = lin(c, 0, -27, 0, -23, [[0, '#4fe0d2'], [1, '#169a98']]); c.fillRect(-12, -27.4, 24, 3.2);
    c.fillStyle = 'rgba(90,105,150,0.25)'; ell(c, 3, -14, 12, 4.4); c.fill();
    c.restore();
    // belly window with bubbling healing gel
    circle(c, 0.6, -18.4, 4.6); ink(c, '#cdd6ea', 1.1);
    c.save(); circle(c, 0.6, -18.4, 3.6); c.clip();
    c.fillStyle = '#123050'; c.fillRect(-4, -23, 9.2, 9.2);
    const lvl = -19 + Math.sin(T * 2.2) * 0.6;
    c.fillStyle = lin(c, 0, lvl, 0, -14.8, [[0, '#9affc8'], [1, '#22b07a']]);
    c.beginPath(); c.moveTo(-4, lvl); c.quadraticCurveTo(0.6, lvl - 1.2 * Math.sin(T * 3), 5.2, lvl); c.lineTo(5.2, -14); c.lineTo(-4, -14); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 3; i++) { const q = (T * 0.8 + i / 3) % 1; circle(c, -1.4 + i * 1.6, -15 - q * 4, 0.5 + 0.2 * i); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,0.45)'; ell(c, -0.8, -20.6, 1.6, 0.8, -0.5); c.fill();
    c.restore();
    // teal plus emblem
    c.fillStyle = '#1fb5aa'; c.fillRect(-7.4, -30.2, 3.6, 1.2); c.fillRect(-6.2, -31.4, 1.2, 3.6);
    // neck joint
    ell(c, 0, -35.6, 4.4, 1.9); ink(c, '#6d7aa0', 1.1);
    // ear dishes
    for (const s of [-1, 1]) {
      const ex = s * 14.2, ey = -46.6;
      circle(c, ex, ey, 3.6); ink(c, lin(c, ex - 3, ey - 3, ex + 3, ey + 3, [[0, '#7af2df'], [1, '#128a86']]), 1.2);
      c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 0.8;
      ell(c, ex, ey, 2 * Math.abs(Math.cos(T * 2.4 + s)), 2); c.stroke();
    }
    // head shell + face screen
    rr(c, -13.4, -57.2, 26.8, 20.4, 8);
    ink(c, lin(c, -13, -57, 13, -37, [[0, '#ffffff'], [0.5, '#edf2fa'], [1, '#aebcd8']]), 1.5);
    rr(c, -10.6, -54.6, 21.2, 15, 5.6);
    ink(c, lin(c, 0, -54.6, 0, -39.6, [[0, '#24386a'], [1, '#0d1634']]), 1.1, '#5a6a96');
    c.save(); rr(c, -10.6, -54.6, 21.2, 15, 5.6); c.clip();
    c.fillStyle = 'rgba(255,255,255,0.13)'; poly(c, [[-11, -55], [-2, -55], [-9, -39], [-11, -39]]); c.fill();
    c.restore();
    const eg = '#6ff8ee';
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, -47.6, 11, eg, 0.18); c.restore();
    c.strokeStyle = eg; c.fillStyle = eg; c.lineWidth = 1.8; c.lineCap = 'round';
    if (blink) { line(c, -6.4, -47.4, -2.6, -47.4); line(c, 2.6, -47.4, 6.4, -47.4); }
    else if (happy) {
      c.beginPath(); c.moveTo(-6.6, -46.4); c.quadraticCurveTo(-4.5, -50.6, -2.4, -46.4); c.moveTo(2.4, -46.4); c.quadraticCurveTo(4.5, -50.6, 6.6, -46.4); c.stroke();
    } else {
      rr(c, -6, -51, 3.4, 5.6, 1.6); c.fill(); rr(c, 2.6, -51, 3.4, 5.6, 1.6); c.fill();
      c.fillStyle = '#ffffff'; c.fillRect(-5.2, -50.2, 1.1, 1.3); c.fillRect(3.4, -50.2, 1.1, 1.3);
    }
    c.strokeStyle = eg; c.lineWidth = 1.1;
    c.beginPath(); c.moveTo(-2, -43.4); c.quadraticCurveTo(-1, -42.2, 0, -43.2); c.quadraticCurveTo(1, -42.2, 2, -43.4); c.stroke();
    c.fillStyle = 'rgba(255,120,170,0.75)'; c.fillRect(-8.6, -44.6, 2.2, 1.1); c.fillRect(6.4, -44.6, 2.2, 1.1);
    // carry-handle + status bulb
    c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(-4.6, -57); c.quadraticCurveTo(0, -63.4, 4.6, -57); c.stroke();
    c.strokeStyle = '#aebcd8'; c.lineWidth = 1.4; c.stroke();
    const on = 0.6 + 0.4 * Math.sin(T * 3.2);
    glow(c, 0, -62, 6.5, '#ffe27a', 0.5 * on);
    circle(c, 0, -61.6, 1.9); ink(c, rgba('#ffe27a', 0.6 + 0.4 * on), 1);
  };

  // ---- 长者: hooded elder in a starry robe with a sprouting spiral staff ----
  NPC.elder = function (c, T) {
    const br = Math.sin(T * 1.4) * 0.5, sway = Math.sin(T * 1.1);
    shadow(c, 0, 0, 17, 4.8, 0.3);
    c.translate(0, br * 0.3);
    // hood draped behind the head
    c.beginPath(); c.moveTo(-11, -38); c.quadraticCurveTo(-14, -52, -3, -56); c.quadraticCurveTo(-8, -48, -2, -40); c.closePath();
    ink(c, lin(c, -13, -56, -3, -38, [[0, '#4a86b0'], [1, '#22476d']]), 1.3);
    // robe
    const robe = () => {
      c.beginPath();
      c.moveTo(-8.6, -37.4);
      c.quadraticCurveTo(0, -40.2, 9, -37.4);
      c.quadraticCurveTo(12, -24, 15.4, -1.6);
      c.quadraticCurveTo(12.4, 0.4, 9.6, -0.6);
      c.quadraticCurveTo(6.4, 0.8, 3.2, -0.4);
      c.quadraticCurveTo(0, 0.8, -3.2, -0.4);
      c.quadraticCurveTo(-6.4, 0.8, -9.6, -0.6);
      c.quadraticCurveTo(-12.4, 0.4, -15.4, -1.6);
      c.quadraticCurveTo(-12, -24, -8.6, -37.4);
      c.closePath();
    };
    // slipper toes peeking out
    ell(c, -4.4, -0.6, 3.2, 1.8); ink(c, '#a0482e', 1.1); ell(c, 4.6, -0.6, 3.2, 1.8); ink(c, '#a0482e', 1.1);
    robe(); c.fillStyle = lin(c, -14, -38, 15, 0, [[0, '#3f78a0'], [0.5, '#2a5680'], [1, '#18304f']]); c.fill();
    c.save(); robe(); c.clip();
    c.strokeStyle = 'rgba(10,20,46,0.35)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(-4, -26); c.quadraticCurveTo(-6, -12, -6.6, 0); c.moveTo(5, -24); c.quadraticCurveTo(7, -12, 8, 0); c.stroke();
    // constellation embroidery
    const st = [[-9.4, -8.6], [-6, -12.6], [-2.4, -9.6], [-4.2, -4.6], [5.4, -12], [8.6, -6.4]];
    c.strokeStyle = 'rgba(255,214,120,0.55)'; c.lineWidth = 0.6;
    c.beginPath(); c.moveTo(st[0][0], st[0][1]); c.lineTo(st[1][0], st[1][1]); c.lineTo(st[2][0], st[2][1]); c.lineTo(st[3][0], st[3][1]); c.moveTo(st[4][0], st[4][1]); c.lineTo(st[5][0], st[5][1]); c.stroke();
    st.forEach((p, i) => sparkle(c, p[0], p[1], 1.4 + 0.8 * bell(((T * 0.5 + i * 0.37) % 1)), '#ffe29a', 0.95));
    c.fillStyle = lin(c, 0, -4, 0, 0, [[0, '#ffd24a'], [1, '#c88a1e']]); c.fillRect(-16, -3.4, 32, 1.4);
    c.restore();
    robe(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
    // woven shawl over the shoulders
    const shawl = () => {
      c.beginPath();
      c.moveTo(-9.8, -37.4);
      c.quadraticCurveTo(0, -41.4, 10, -37.4);
      c.quadraticCurveTo(13.4, -30, 11.6, -24.6);
      c.quadraticCurveTo(0, -20, -11.6, -24.6);
      c.quadraticCurveTo(-13.4, -30, -9.8, -37.4);
      c.closePath();
    };
    shawl(); c.fillStyle = lin(c, -12, -40, 12, -22, [[0, '#f6ead0'], [0.6, '#dcc79c'], [1, '#b39b6c']]); c.fill();
    c.save(); shawl(); c.clip();
    c.strokeStyle = '#2fa89a'; c.lineWidth = 1.1;
    c.beginPath(); c.moveTo(-13, -27.6); c.quadraticCurveTo(0, -23.4, 13, -27.6); c.stroke();
    c.strokeStyle = '#c4553a'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(-13, -29.4); c.quadraticCurveTo(0, -25.2, 13, -29.4); c.stroke();
    c.restore();
    shawl(); c.lineWidth = 1.3; c.strokeStyle = INK; c.stroke();
    c.strokeStyle = '#b39b6c'; c.lineWidth = 0.8;
    for (let i = -10; i <= 10; i += 2.2) { const yy = -24.6 + (1 - (i / 11) * (i / 11)) * 2.2; line(c, i, yy + 1.6, i + Math.sin(T * 1.6 + i) * 0.4, yy + 3.6); }
    // left hand resting in a wide sleeve
    c.beginPath(); c.moveTo(-10.6, -32); c.quadraticCurveTo(-15.6, -22, -11, -16.6); c.lineTo(-3, -18.4); c.quadraticCurveTo(-6, -24, -6.4, -30); c.closePath();
    ink(c, lin(c, -14, -30, -4, -18, [[0, '#3f78a0'], [1, '#22476d']]), 1.3);
    circle(c, -3.4, -19, 2.4); ink(c, '#e9be9a', 1.1);
    // staff: driftwood shaft curling into a spiral cradle
    const top = -60;
    c.beginPath(); c.moveTo(14.6, 0);
    c.quadraticCurveTo(13, -20, 15.2, -36); c.quadraticCurveTo(16.6, -48, 14.4, top + 3);
    c.strokeStyle = INK; c.lineWidth = 4.6; c.stroke();
    c.strokeStyle = '#8a5a34'; c.lineWidth = 2.8; c.stroke();
    c.strokeStyle = 'rgba(255,220,170,0.45)'; c.lineWidth = 0.9; c.stroke();
    c.beginPath(); c.moveTo(14.4, top + 3); c.bezierCurveTo(12.8, top - 3, 18.4, top - 9.6, 21.6, top - 4.2); c.bezierCurveTo(23.8, top, 20.2, top + 3.4, 18.4, top + 0.8);
    c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
    c.strokeStyle = '#9c6a3e'; c.lineWidth = 2.3; c.stroke();
    // sprouting leaves
    for (const lf of [[15.2, -40, -2.4], [16, -46, 0.5]]) {
      c.save(); c.translate(lf[0], lf[1]); c.rotate(lf[2] + Math.sin(T * 1.8 + lf[1]) * 0.12);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(2.6, -2.2, 5.6, 0); c.quadraticCurveTo(2.6, 2.2, 0, 0); c.closePath();
      ink(c, lin(c, 0, -2, 5, 2, [[0, '#a8f07a'], [1, '#3f9a4a']]), 0.9);
      c.restore();
    }
    // hanging charm: cord + jade bead + tassel (swings)
    c.save(); c.translate(15.6, top + 7); c.rotate(Math.sin(T * 1.6) * 0.25);
    c.strokeStyle = '#d0443a'; c.lineWidth = 0.9; line(c, 0, 0, 0, 5.6);
    circle(c, 0, 6.6, 1.5); ink(c, lin(c, -1, 5, 1, 8, [[0, '#9ff0c8'], [1, '#2a9a6a']]), 0.8);
    c.strokeStyle = '#d0443a'; c.lineWidth = 1.2; line(c, -0.6, 8, -0.8, 11); line(c, 0.6, 8, 0.8, 11); line(c, 0, 8, 0, 11.4);
    c.restore();
    // floating seed-light in the spiral
    const op = 0.5 + 0.5 * Math.sin(T * 2.3), ox = 18.4, oy = top - 3.6 + Math.sin(T * 1.9) * 0.8;
    c.save(); c.globalCompositeOperation = 'lighter';
    glow(c, ox, oy, 15 + op * 4, '#7ff0d8', 0.38);
    c.restore();
    c.beginPath(); c.moveTo(ox, oy - 4); c.quadraticCurveTo(ox + 3.4, oy, ox, oy + 3.6); c.quadraticCurveTo(ox - 3.4, oy, ox, oy - 4); c.closePath();
    ink(c, rad(c, ox - 0.8, oy - 1.2, 0.2, ox, oy, 4, [[0, '#ffffff'], [0.45, '#b8fff0'], [1, '#3fd0b0']]), 1);
    for (let i = 0; i < 3; i++) {
      const a = T * 1.7 + (i * TAU) / 3, mx = ox + Math.cos(a) * 7, my = oy + Math.sin(a) * 2.6;
      c.fillStyle = rgba(i === 1 ? '#ffe27a' : '#c8fff4', Math.sin(a) > 0 ? 0.95 : 0.5);
      circle(c, mx, my, 0.9); c.fill();
    }
    // head (slightly forward: a gentle stoop)
    const hx = -0.6, hy = -45.2;
    head(c, hx, hy, 9.6, '#ecc29e', '#fde2c8', '#d29d77');
    // bald crown sheen + white tufts
    c.fillStyle = 'rgba(255,255,255,0.45)'; ell(c, hx - 3.4, hy - 6.4, 3, 1.5, -0.4); c.fill();
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(hx + s * 7.4, hy - 6.4);
      c.quadraticCurveTo(hx + s * 13.4, hy - 6.4, hx + s * 11.6, hy + 0.6);
      c.quadraticCurveTo(hx + s * 10.4, hy - 1.6, hx + s * 8.6, hy + 1);
      c.quadraticCurveTo(hx + s * 7.6, hy - 2.4, hx + s * 7.4, hy - 6.4); c.closePath();
      ink(c, '#f6f7fb', 1.1);
    }
    // long eyebrows drooping over closed, smiling eyes
    c.strokeStyle = '#3a3048'; c.lineWidth = 1.1;
    c.beginPath(); c.arc(hx - 3.6, hy - 0.2, 1.8, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    c.beginPath(); c.arc(hx + 3.6, hy - 0.2, 1.8, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(hx + s * 1.4, hy - 3.6);
      c.quadraticCurveTo(hx + s * 6, hy - 5.6, hx + s * (9.6 + sway * 0.3), hy - 0.8);
      c.quadraticCurveTo(hx + s * 6, hy - 3, hx + s * 1.4, hy - 2.4); c.closePath();
      ink(c, '#ffffff', 0.8, '#8a8fa8');
    }
    blush(c, hx, hy + 2.6, 5.6, 0.35, 1.8);
    // long beard with a braided tip and bead
    const bs = sway * 0.6;
    c.beginPath();
    c.moveTo(hx - 7.6, hy + 1);
    c.quadraticCurveTo(hx - 8.6, hy + 10, hx - 3.4 + bs * 0.5, hy + 15.6);
    c.quadraticCurveTo(hx - 1 + bs, hy + 19.4, hx + bs, hy + 21.6);
    c.quadraticCurveTo(hx + 1 + bs, hy + 19.4, hx + 3.4 + bs * 0.5, hy + 15.6);
    c.quadraticCurveTo(hx + 8.6, hy + 10, hx + 7.6, hy + 1);
    c.quadraticCurveTo(hx + 4, hy + 5.4, hx, hy + 4.4);
    c.quadraticCurveTo(hx - 4, hy + 5.4, hx - 7.6, hy + 1);
    c.closePath();
    ink(c, lin(c, hx - 6, hy, hx + 6, hy + 20, [[0, '#ffffff'], [0.6, '#eef0f6'], [1, '#c2c8d8']]), 1.2);
    c.strokeStyle = 'rgba(140,150,180,0.6)'; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(hx - 3, hy + 7); c.quadraticCurveTo(hx - 3.6, hy + 11, hx - 1.6 + bs * 0.5, hy + 15);
    c.moveTo(hx + 3, hy + 7); c.quadraticCurveTo(hx + 3.6, hy + 11, hx + 1.6 + bs * 0.5, hy + 15); c.stroke();
    circle(c, hx + bs, hy + 17.4, 1.5); ink(c, '#ffd24a', 0.8, '#8a5a12');
    // nose + moustache
    ell(c, hx, hy + 2.4, 2, 1.6); ink(c, '#e8a888', 0.9, '#a86a50');
    c.beginPath(); c.moveTo(hx, hy + 3.8); c.quadraticCurveTo(hx - 4, hy + 2.6, hx - 6.6, hy + 5.8); c.quadraticCurveTo(hx - 3, hy + 5.8, hx, hy + 4.8);
    c.quadraticCurveTo(hx + 3, hy + 5.8, hx + 6.6, hy + 5.8); c.quadraticCurveTo(hx + 4, hy + 2.6, hx, hy + 3.8); c.closePath();
    ink(c, '#ffffff', 0.8, '#8a8fa8');
    // right hand gripping the staff (in front)
    c.beginPath(); c.moveTo(9.4, -36); c.quadraticCurveTo(15.6, -32, 15.4, -27.6); c.lineTo(10.2, -25.4); c.quadraticCurveTo(9, -30, 6.8, -33); c.closePath();
    ink(c, lin(c, 7, -36, 15, -26, [[0, '#3f78a0'], [1, '#22476d']]), 1.3);
    rr(c, 12.2, -30.4, 5.2, 4.6, 2.2); ink(c, '#e9be9a', 1.1);
  };

  // ---- 小朋友: bouncy kid in a coral hoodie with a bug-catching net ----
  NPC.kid = function (c, T) {
    const hopK = Math.max(0, Math.sin(T * 3.4)), hop = hopK * 2.4;
    const land = Math.max(0, -Math.sin(T * 3.4)) * 0.06;
    shadow(c, 0, 0, 11 - hopK * 1.6, 3.6, 0.3 - hopK * 0.06);
    c.translate(0, -hop);
    c.scale(1 + land, 1 - land);
    // legs: striped socks + chunky sneakers
    for (const s of [-1, 1]) {
      const lx = s * 3.2;
      rr(c, lx - 2.1, -10.4, 4.2, 8.4, 1.8); ink(c, '#fff8f0', 1.1);
      c.fillStyle = '#2fc1b0'; c.fillRect(lx - 1.6, -8.6, 3.2, 1.2); c.fillRect(lx - 1.6, -5.8, 3.2, 1.2);
      const bx = lx + s * 0.8;
      c.beginPath(); c.ellipse(bx, -2, 3.9, 3, 0, Math.PI, 0); c.lineTo(bx + 4.1, 0); c.lineTo(bx - 4.1, 0); c.closePath();
      ink(c, lin(c, 0, -5, 0, 0, [[0, '#ff7a68'], [1, '#d43e48']]), 1.2);
      c.fillStyle = '#ffffff'; c.fillRect(bx - 4, -1.2, 8, 1.2);
      c.fillStyle = 'rgba(255,255,255,0.55)'; ell(c, bx - 1.2, -3.2, 1.3, 0.7, -0.3); c.fill();
    }
    // shorts
    rr(c, -6.6, -13.2, 13.2, 5.4, 2); ink(c, lin(c, 0, -13, 0, -8, [[0, '#4a6ab8'], [1, '#2c4486']]), 1.2);
    // bug net resting on the shoulder, leaning outward; the mesh droops with gravity
    const na = 0.46 + Math.sin(T * 1.7) * 0.06, PLN = 35;
    const nx0 = 7.6, ny0 = -16.6, nhx = nx0 + Math.sin(na) * PLN, nhy = ny0 - Math.cos(na) * PLN;
    c.strokeStyle = INK; c.lineWidth = 2.6; line(c, nx0, ny0, nhx, nhy);
    c.strokeStyle = '#e8c27a'; c.lineWidth = 1.3; line(c, nx0, ny0, nhx, nhy);
    const sway2 = Math.sin(T * 1.7 - 0.6) * 1.4;
    const hl = [nhx - Math.cos(na) * 5.8, nhy - Math.sin(na) * 5.8], hr = [nhx + Math.cos(na) * 5.8, nhy + Math.sin(na) * 5.8];
    c.beginPath(); c.moveTo(hl[0], hl[1]);
    c.quadraticCurveTo(nhx - 2 + sway2, nhy + 9, nhx + 3 + sway2, nhy + 11.5);
    c.quadraticCurveTo(nhx + 7, nhy + 7, hr[0], hr[1]); c.closePath();
    c.fillStyle = 'rgba(170,250,236,0.4)'; c.fill();
    c.save(); c.clip();
    c.strokeStyle = 'rgba(40,120,120,0.55)'; c.lineWidth = 0.5;
    for (let i = -3; i <= 3; i++) line(c, nhx + i * 1.7, nhy - 2, nhx + 2.4 + i * 1.1 + sway2, nhy + 12);
    for (let j = 1; j <= 4; j++) line(c, nhx - 8, nhy + j * 2.6 - 2, nhx + 8, nhy + j * 2.6 + 1);
    c.restore();
    c.strokeStyle = 'rgba(40,120,120,0.85)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(hl[0], hl[1]); c.quadraticCurveTo(nhx - 2 + sway2, nhy + 9, nhx + 3 + sway2, nhy + 11.5); c.quadraticCurveTo(nhx + 7, nhy + 7, hr[0], hr[1]); c.stroke();
    ell(c, nhx, nhy, 5.8, 2.3, na); c.strokeStyle = INK; c.lineWidth = 2.3; c.stroke();
    c.strokeStyle = '#ffd24a'; c.lineWidth = 1.1; c.stroke();
    // hood bump behind the head
    ell(c, 0, -23.4, 8.4, 3.4); ink(c, '#e8663f', 1.2);
    // hoodie body
    const hoodie = () => {
      c.beginPath();
      c.moveTo(-6.8, -24);
      c.quadraticCurveTo(0, -25.6, 6.8, -24);
      c.quadraticCurveTo(8.8, -18, 8, -11.6);
      c.quadraticCurveTo(0, -10, -8, -11.6);
      c.quadraticCurveTo(-8.8, -18, -6.8, -24);
      c.closePath();
    };
    hoodie(); c.fillStyle = lin(c, -8, -25, 8, -11, [[0, '#ffb07a'], [0.45, '#ff8a52'], [1, '#d85a36']]); c.fill();
    c.save(); hoodie(); c.clip();
    c.fillStyle = 'rgba(150,40,20,0.25)'; rr(c, -4.6, -17.2, 9.2, 4.2, 1.6); c.fill();
    c.fillStyle = '#ffe0c4'; c.fillRect(-9, -13.4, 18, 1.8);
    c.restore();
    hoodie(); c.lineWidth = 1.3; c.strokeStyle = INK; c.stroke();
    c.strokeStyle = '#fff3e6'; c.lineWidth = 0.8; line(c, -1.6, -23.6, -1.8, -19.6); line(c, 1.6, -23.6, 1.8, -19.4);
    c.fillStyle = '#fff3e6'; circle(c, -1.8, -19.4, 0.7); c.fill(); circle(c, 1.8, -19.2, 0.7); c.fill();
    // firefly badge
    circle(c, -4.4, -21, 1.6); ink(c, '#1fb5aa', 0.8); c.fillStyle = '#eaff6a'; circle(c, -4.4, -21, 0.6); c.fill();
    // arms: one waving, one gripping the net
    const wv = Math.sin(T * 6), waving = (T % 5) < 1.8;
    const lhx = waving ? -12.6 + wv * 1.4 : -9.6, lhy = waving ? -29.6 : -13.4;
    limb(c, [[-6.6, -22.4], [waving ? -10.4 : -8.8, waving ? -25.6 : -17.6], [lhx, lhy]], 3.8, '#ff8a52', 'rgba(255,220,190,0.5)');
    circle(c, lhx, lhy, 2.2); ink(c, '#f6cba8', 1.1);
    limb(c, [[6.6, -22.4], [9.4, -18.6], [7.8, -16]], 3.8, '#e86a40');
    circle(c, 7.8, -16, 2.2); ink(c, '#f6cba8', 1.1);
    // head
    const hy0 = -32.6;
    circle(c, -10.6, hy0 + 1.4, 2.4); ink(c, '#f6cba8', 1); circle(c, 10.6, hy0 + 1.4, 2.4); ink(c, '#f6cba8', 1);
    head(c, 0, hy0, 10.8, '#fbd4b4', '#fff0e4', '#e8a684');
    // messy hair with a bouncing cowlick
    c.beginPath(); c.moveTo(-11.2, hy0 + 1.6);
    c.quadraticCurveTo(-12.6, hy0 - 11.6, 0, hy0 - 11.8);
    c.quadraticCurveTo(12.6, hy0 - 11.6, 11.2, hy0 + 1.6);
    c.lineTo(9.2, hy0 - 2.2); c.lineTo(7.8, hy0 - 0.2); c.lineTo(6, hy0 - 4.4);
    c.quadraticCurveTo(3, hy0 - 2.2, 0.6, hy0 - 5.6);
    c.quadraticCurveTo(-2.6, hy0 - 2.4, -5.2, hy0 - 5);
    c.lineTo(-7.2, hy0 - 0.8); c.lineTo(-8.6, hy0 - 3.4);
    c.closePath();
    ink(c, lin(c, -10, hy0 - 12, 10, hy0, [[0, '#a86a40'], [1, '#6a3a22']]), 1.3);
    const cw = Math.sin(T * 3.4 + 0.6) * 0.25;
    c.save(); c.translate(1, hy0 - 11.2); c.rotate(cw);
    c.beginPath(); c.moveTo(-1.8, 0.6); c.quadraticCurveTo(-1.6, -5.6, 3.8, -6); c.quadraticCurveTo(0.6, -4, 1.8, 0.6); c.closePath();
    ink(c, '#94562f', 1);
    c.restore();
    c.strokeStyle = 'rgba(255,220,180,0.4)'; c.lineWidth = 1; c.beginPath(); c.arc(-3, hy0 - 6, 5, 3.5, 4.4); c.stroke();
    // star hair clip
    c.save(); c.translate(-7.4, hy0 - 6.2); c.rotate(T * 0.4);
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 1.1 : 2.6; (i ? c.lineTo : c.moveTo).call(c, Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); ink(c, '#ffd24a', 0.8, '#8a5a12');
    c.restore();
    // big sparkly eyes, open smile
    eyes(c, 0, hy0 + 1.2, 3.9, T + 2.1, { s: 1.28, shine2: true, per: 3.4 });
    c.strokeStyle = '#6a3a22'; c.lineWidth = 0.9;
    line(c, -5.6, hy0 - 2.8, -2.8, hy0 - 3.2); line(c, 2.8, hy0 - 3.2, 5.6, hy0 - 2.8);
    c.beginPath(); c.moveTo(-2.2, hy0 + 4.6); c.quadraticCurveTo(0, hy0 + 8.4, 2.2, hy0 + 4.6); c.closePath();
    ink(c, '#8a2a3a', 0.8, '#5a1a2a');
    c.fillStyle = '#ff8a9a'; ell(c, 0, hy0 + 6.4, 1.2, 0.7); c.fill();
    blush(c, 0, hy0 + 4, 6.6, 0.45, 2.1);
  };

  // ---- 商人: travelling merchant under a towering pack of wares ----
  NPC.merchant = function (c, T) {
    const br = Math.sin(T * 1.6) * 0.6;
    shadow(c, 0, 0, 18, 5, 0.32);
    c.translate(0, br * 0.4);
    // pack frame poles
    c.strokeStyle = INK; c.lineWidth = 3.4; line(c, -14, -12, -14.6, -66); line(c, 14, -12, 14.4, -62);
    c.strokeStyle = '#a8743e'; c.lineWidth = 1.8; line(c, -14, -12, -14.6, -66); line(c, 14, -12, 14.4, -62);
    // canvas sack
    c.beginPath(); c.moveTo(-15.6, -18); c.quadraticCurveTo(-18, -34, -12, -42); c.lineTo(12, -42); c.quadraticCurveTo(18, -34, 15.6, -18); c.closePath();
    ink(c, lin(c, -16, -42, 16, -18, [[0, '#e8d3a2'], [1, '#a88a58']]), 1.4);
    // crate
    rr(c, -12.4, -55.4, 21, 13.8, 1.4); ink(c, lin(c, -12, -55, 9, -42, [[0, '#d69a5a'], [1, '#8a5a30']]), 1.3);
    c.strokeStyle = 'rgba(70,40,20,0.6)'; c.lineWidth = 0.8; line(c, -12, -50.8, 8.4, -50.8); line(c, -12, -46.4, 8.4, -46.4);
    c.fillStyle = '#1fb5aa'; circle(c, -1.8, -48.6, 2.4); c.fill(); c.fillStyle = '#eaff6a'; circle(c, -1.8, -48.6, 0.9); c.fill();
    c.strokeStyle = '#6a3a22'; c.lineWidth = 1.2; line(c, 4.6, -55.4, 4.6, -41.6);
    // rolled rug on top
    c.save(); c.translate(-1.4, -59.6); c.rotate(-0.06);
    rr(c, -15, -4.2, 28, 8.4, 4.2); ink(c, lin(c, 0, -4, 0, 4, [[0, '#e86a5a'], [1, '#9a2e3a']]), 1.3);
    c.strokeStyle = '#ffd24a'; c.lineWidth = 1; line(c, -8, -4, -8, 4); line(c, 6, -4, 6, 4);
    ell(c, 13, 0, 2.4, 4.2); ink(c, '#f0a080', 1.1);
    c.strokeStyle = '#9a2e3a'; c.lineWidth = 0.6; c.beginPath(); c.arc(13, 0, 1.6, 0, 5); c.stroke();
    c.restore();
    // pennant
    const fw = Math.sin(T * 3.4);
    c.beginPath(); c.moveTo(-14.6, -66); c.quadraticCurveTo(-9, -68 + fw, -4.4, -66.2 + fw * 1.4); c.lineTo(-14.6, -62.2); c.closePath();
    ink(c, lin(c, -14, -66, -5, -64, [[0, '#ffd24a'], [1, '#ff9a3a']]), 1);
    // hanging lantern (left) + copper kettle (right), both sway
    c.save(); c.translate(-16.4, -40); c.rotate(Math.sin(T * 1.9) * 0.18);
    c.strokeStyle = INK; c.lineWidth = 1; line(c, 0, 0, 0, 3);
    rr(c, -2.6, 3, 5.2, 1.6, 0.6); ink(c, '#5a3a22', 0.9);
    const lp = 0.7 + 0.3 * Math.sin(T * 4.2);
    rr(c, -2.4, 4.6, 4.8, 6, 1.6); ink(c, rgba('#ffd86a', 0.75 + 0.25 * lp), 1);
    c.restore();
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, -16.4, -32.2, 10, '#ffc860', 0.4 * lp); c.restore();
    c.save(); c.translate(16.8, -34); c.rotate(Math.sin(T * 1.6 + 1) * 0.15);
    c.strokeStyle = INK; c.lineWidth = 1; line(c, 0, 0, 0, 2.4);
    c.beginPath(); c.moveTo(-3.6, 7.6); c.quadraticCurveTo(-4.4, 2.6, 0, 2.4); c.quadraticCurveTo(4.4, 2.6, 3.6, 7.6); c.closePath();
    ink(c, lin(c, -4, 2, 4, 8, [[0, '#ffc08a'], [1, '#b0602e']]), 1.1);
    c.strokeStyle = INK; c.lineWidth = 1.1; c.beginPath(); c.moveTo(3.4, 4.6); c.quadraticCurveTo(6.4, 3.6, 6, 1.6); c.stroke();
    c.restore();
    // scroll tubes poking out
    rr(c, 8.6, -60.6, 3, 9, 1.4); ink(c, '#f3e6c4', 1); rr(c, 11.2, -58.4, 2.6, 7.4, 1.2); ink(c, '#bfe8f0', 1);
    // legs
    for (const s of [-1, 1]) {
      rr(c, s * 4.6 - 2.8, -12, 5.6, 9.6, 2.2); ink(c, lin(c, 0, -12, 0, -2, [[0, '#7a5a4a'], [1, '#4e362c']]), 1.2);
      const bx = s * 5.2;
      c.beginPath(); c.ellipse(bx, -2.2, 4.2, 3, 0, Math.PI, 0); c.lineTo(bx + 4.4, 0); c.lineTo(bx - 4.4, 0); c.closePath();
      ink(c, '#3a2a22', 1.2);
      c.fillStyle = 'rgba(255,230,200,0.3)'; ell(c, bx - 1.2, -3.2, 1.4, 0.7, -0.3); c.fill();
    }
    // round body: cream shirt, rust vest, green sash with pouches
    ell(c, 0, -22.6, 12.6, 13);
    ink(c, rad(c, -4, -28, 0.5, 0, -22.6, 13.5, [[0, '#fff6e2'], [1, '#d8c49a']]), 1.5);
    c.save(); ell(c, 0, -22.6, 12.6, 13); c.clip();
    c.fillStyle = lin(c, -13, -30, 13, -10, [[0, '#e0784a'], [1, '#9a3e26']]);
    c.beginPath(); c.moveTo(-14, -36); c.lineTo(-3.2, -36); c.lineTo(-2.4, -9); c.lineTo(-14, -9); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(14, -36); c.lineTo(3.2, -36); c.lineTo(2.4, -9); c.lineTo(14, -9); c.closePath(); c.fill();
    c.fillStyle = lin(c, 0, -19, 0, -14, [[0, '#4aa86a'], [1, '#2a6a44']]); c.fillRect(-14, -19.4, 28, 4.8);
    c.restore();
    ell(c, 0, -22.6, 12.6, 13); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
    rr(c, -2, -19.6, 4, 5.2, 1); ink(c, '#ffd24a', 0.9, '#8a5a12');
    rr(c, -10.4, -16.4, 5, 5, 1.6); ink(c, '#a86a3e', 1);
    c.beginPath(); c.ellipse(7.6, -13.6, 3, 3.4, 0, 0, TAU); ink(c, '#c8a050', 1);
    c.strokeStyle = '#7a5a20'; c.lineWidth = 0.8; line(c, 6, -16.4, 9.2, -16.4);
    c.fillStyle = '#ffd24a'; circle(c, 7.6, -13.4, 0.9); c.fill();
    c.fillStyle = '#fff6e2'; circle(c, 0, -28, 0.7); c.fill(); circle(c, 0, -24.4, 0.7); c.fill();
    // pack straps
    c.strokeStyle = '#6a3a22'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-8.6, -33); c.quadraticCurveTo(-6, -27, -7, -20); c.moveTo(8.6, -33); c.quadraticCurveTo(6, -27, 7, -20); c.stroke();
    // back arm on the strap
    limb(c, [[-11, -30], [-13.4, -23.4], [-8, -24.6]], 4.6, '#efe0bc');
    circle(c, -8, -24.6, 2.5); ink(c, '#f0c49a', 1.1);
    // front arm raised, flipping a coin
    const per = 2.6, q = (T % per) / per, air = q < 0.5 ? bell(q / 0.5) : 0;
    const hx2 = 15.4, hy2 = -32.4 - air * 0.8;
    limb(c, [[11, -30], [15.6, -26], [hx2, hy2]], 4.6, '#efe0bc', 'rgba(255,255,255,0.6)');
    circle(c, hx2, hy2, 2.6); ink(c, '#f0c49a', 1.1);
    const cy = hy2 - 4 - air * 10, cs = q < 0.5 ? Math.cos(T * 15) : 1;
    ell(c, hx2, cy, Math.max(0.4, 2.6 * Math.abs(cs)), 2.6);
    ink(c, lin(c, hx2 - 2.6, cy - 2.6, hx2 + 2.6, cy + 2.6, [[0, '#fff3a0'], [1, '#d89a1e']]), 1, '#7a5210');
    if (Math.abs(cs) > 0.5) { c.fillStyle = 'rgba(160,110,20,0.8)'; c.fillRect(hx2 - 0.4, cy - 1.3, 0.8, 2.6); }
    sparkle(c, hx2 - 1.4, cy - 1.6, 2.6 * (air > 0.7 ? 1 : air > 0.01 ? 0.4 : bell(((T * 0.8) % 1) * 3 - 1)), '#ffffff', 0.95);
    // head
    const hy = -42.2;
    circle(c, -9.6, hy + 1.2, 2.3); ink(c, '#f0c49a', 1); circle(c, 9.6, hy + 1.2, 2.3); ink(c, '#f0c49a', 1);
    head(c, 0, hy, 9.6, '#f3c79e', '#ffe6cc', '#d89a70');
    // closed happy eyes, bushy brows, big rosy nose, curled moustache
    c.strokeStyle = '#3a2418'; c.lineWidth = 1.2;
    c.beginPath(); c.arc(-3.6, hy - 0.4, 1.8, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke();
    c.beginPath(); c.arc(3.6, hy - 0.4, 1.8, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke();
    c.fillStyle = '#5a3424'; ell(c, -4, hy - 4.2, 2.8, 1, -0.15); c.fill(); ell(c, 4, hy - 4.2, 2.8, 1, 0.15); c.fill();
    blush(c, 0, hy + 2.4, 6, 0.4, 2);
    c.beginPath(); c.moveTo(0, hy + 3.4);
    c.bezierCurveTo(-3, hy + 2, -6.4, hy + 3.6, -7.6, hy + 2); c.bezierCurveTo(-7.2, hy + 6.2, -3, hy + 6.4, 0, hy + 4.8);
    c.bezierCurveTo(3, hy + 6.4, 7.2, hy + 6.2, 7.6, hy + 2); c.bezierCurveTo(6.4, hy + 3.6, 3, hy + 2, 0, hy + 3.4); c.closePath();
    ink(c, '#5a3424', 0.8);
    circle(c, 0, hy + 1.6, 2.4); ink(c, rad(c, -0.8, hy + 0.8, 0.2, 0, hy + 1.6, 2.6, [[0, '#ffc0a0'], [1, '#e07a62']]), 1, '#9a4a3a');
    // wide felt hat with a feather
    c.beginPath(); c.moveTo(-7.6, hy - 6.4); c.quadraticCurveTo(-8, hy - 15.6, 0.6, hy - 15.4); c.quadraticCurveTo(8.6, hy - 15.2, 8, hy - 6.4); c.closePath();
    ink(c, lin(c, -8, hy - 16, 8, hy - 6, [[0, '#46a098'], [1, '#225a56']]), 1.3);
    c.fillStyle = '#ffd24a'; c.fillRect(-7.8, hy - 8.8, 15.8, 1.8);
    c.save(); c.translate(-6, hy - 8.4); c.rotate(-0.9 + Math.sin(T * 2) * 0.06);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-2.4, -5, 0, -10); c.quadraticCurveTo(2.4, -5, 0, 0); c.closePath();
    ink(c, lin(c, -2, -10, 2, 0, [[0, '#ff8a6a'], [1, '#c23a3e']]), 0.9);
    c.strokeStyle = 'rgba(255,240,220,0.7)'; c.lineWidth = 0.5; line(c, 0, -1, 0, -9);
    c.restore();
    ell(c, 0.2, hy - 6.4, 13.4, 2.8, -0.04); ink(c, lin(c, 0, hy - 9, 0, hy - 4, [[0, '#3a8a82'], [1, '#1d4a48']]), 1.3);
    c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-5.6, hy - 11); c.quadraticCurveTo(-4, hy - 14, 0, hy - 14.4); c.stroke();
  };

  function drawNPC(c, kind, x, y, t) {
    const fn = NPC[kind] || NPC.pilot;
    const T = t + (x * 0.0137 + y * 0.0071) * 7; // de-sync idles of different NPCs
    c.translate(x, y);
    c.lineJoin = 'round'; c.lineCap = 'round';
    fn(c, T);
  }

  // =====================================================================
  // layer cache: the static parts of ores and gates are painted once (2x supersampled) and blitted;
  // only glows, glints and moving bits are drawn per frame
  // =====================================================================
  const SS = 2, LAYERS = {};
  function layer(key, x0, y0, x1, y1, paint) {
    let e = LAYERS[key];
    if (!e) {
      const w = x1 - x0, h = y1 - y0, cv = document.createElement('canvas');
      cv.width = Math.ceil(w * SS); cv.height = Math.ceil(h * SS);
      const g = cv.getContext('2d');
      g.setTransform(SS, 0, 0, SS, -x0 * SS, -y0 * SS);
      g.lineJoin = 'round'; g.lineCap = 'round';
      try { paint(g); } catch (er) { console.error('prop layer', key, er); }
      e = LAYERS[key] = { cv, x0, y0, w, h };
    }
    return e;
  }
  function blit(c, e) { c.drawImage(e.cv, e.x0, e.y0, e.w, e.h); }
  // a travelling glint: a slanted light band masked by a cached silhouette layer
  let scratch = null;
  function glint(c, mask, k, bandW, a) {
    if (k < 0 || k > 1) return;
    const W2 = mask.cv.width, H2 = mask.cv.height;
    if (!scratch || scratch.width < W2 || scratch.height < H2) {
      scratch = document.createElement('canvas');
      scratch.width = Math.max(W2, 160); scratch.height = Math.max(H2, 160); scratch.g = scratch.getContext('2d');
    }
    const g = scratch.g;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W2, H2);
    g.drawImage(mask.cv, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.setTransform(SS, 0, 0, SS, -mask.x0 * SS, -mask.y0 * SS);
    sweep(g, k, mask.x0 - bandW, mask.x0 + mask.w + bandW, mask.y0, mask.y0 + mask.h, bandW, a);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
    c.drawImage(scratch, 0, 0, W2, H2, mask.x0, mask.y0, mask.w, mask.h);
  }

  // =====================================================================
  // ores — one mineral per element
  // =====================================================================
  const OP = {
    ore_moss: { L: '#e4ffc4', M: '#62d47a', D: '#1f7a4a', E: '#13472f', G: '#9cff8a' },
    ore_tide: { L: '#e4f8ff', M: '#4fb4f2', D: '#1f56aa', E: '#14306a', G: '#8ad8ff' },
    ore_flame: { L: '#fff2a0', M: '#ff8a3a', D: '#c2361e', E: '#3a1418', G: '#ffa050' },
    ore_bolt: { L: '#fffbe0', M: '#ffd83a', D: '#c28a0a', E: '#6a4608', G: '#fff07a' },
    ore_rock: { L: '#fff6c0', M: '#ffc23a', D: '#d0780e', E: '#4a2a0a', G: '#ffd070' },
    ore_gale: { L: '#f2fffc', M: '#8fe8d6', D: '#38a294', E: '#1a5a5a', G: '#b0fff0' },
    ore_star: { L: '#fff0ff', M: '#b48cf0', D: '#5a3aa8', E: '#24145a', G: '#d8b8ff' },
  };

  // faceted hexagonal prism standing on its base (current transform), lit from the left
  function prismOutline(c, h, w) {
    const a = -w * 0.5, b = w * 0.5, m = -w * 0.06, sh = -h + w * 0.82;
    poly(c, [[a, 0], [a, sh + w * 0.1], [m, -h], [b, sh], [b, 0]]);
  }
  function prism(c, h, w, P) {
    const a = -w * 0.5, b = w * 0.5, m = -w * 0.06, sh = -h + w * 0.82;
    poly(c, [[a, 0], [a, sh + w * 0.1], [m, -h], [m, 0]]);
    c.fillStyle = lin(c, a, 0, m, 0, [[0, P.L], [1, P.M]]); c.fill();
    poly(c, [[m, 0], [m, -h], [b, sh], [b, 0]]);
    c.fillStyle = lin(c, m, -h, b, 0, [[0, P.M], [1, P.D]]); c.fill();
    poly(c, [[a, sh + w * 0.1], [m, -h], [m, sh + w * 0.42]]);
    c.fillStyle = rgba('#ffffff', 0.55); c.fill();
    poly(c, [[m, -h], [b, sh], [m + w * 0.2, sh + w * 0.3]]);
    c.fillStyle = rgba(P.L, 0.3); c.fill();
    c.fillStyle = rgba(P.E, 0.18); poly(c, [[a, 0], [a, -h * 0.22], [b, -h * 0.22], [b, 0]]); c.fill();
    prismOutline(c, h, w); c.lineWidth = 1.2; c.strokeStyle = P.E; c.stroke();
    c.strokeStyle = rgba('#ffffff', 0.55); c.lineWidth = 0.7; line(c, m, -h + 1, m, -1);
  }
  // each entry: [x, y, h, w, angle]
  function prisms(c, list, P, mask) {
    for (const q of list) {
      c.save(); c.translate(q[0], q[1]); c.rotate(q[4]);
      if (mask) { prismOutline(c, q[2], q[3]); c.fill(); } else prism(c, q[2], q[3], P);
      c.restore();
    }
  }

  const MOSS_CR = [[3.4, -6, 13, 5.2, 0.2], [-6.4, -4, 17, 7, -0.42], [7.6, -4, 15, 6.6, 0.5], [-0.4, -5, 26, 9.4, -0.04]];
  const FLAME_CR = [[-9.6, -6, 9, 4, -0.42], [9.8, -5.6, 8, 3.6, 0.38]];
  const BOLT_CR = [[-7.6, -5, 15, 4.6, -0.62], [7.8, -5, 16, 4.8, 0.58], [-2.8, -6, 22, 5.4, -0.2], [3.4, -6, 27, 5.8, 0.12]];
  const ROCK_CR = [[0.4, -2, 25, 9.6, 0.03], [-3.4, -2.4, 12, 4.8, -0.46], [4, -2.4, 9, 4, 0.5]];
  const FLAME_ROCK = [[-14, 0], [-15, -7], [-10, -15], [-2, -18.4], [7, -16.6], [13.4, -10], [14.4, 0]];
  const FLAME_CLEFT = (c) => { c.beginPath(); c.moveTo(-5, -17.6); c.quadraticCurveTo(0, -9, -1, 0); c.lineTo(4, 0); c.quadraticCurveTo(3.4, -9, 4, -17.2); c.closePath(); };

  const ORE = {};
  ORE.ore_moss = {
    box: [-19, -34, 19, 5],
    back(c, P) {
      c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(-16, -7, -9, -9.6); c.quadraticCurveTo(0, -12, 9, -9.6); c.quadraticCurveTo(16, -7, 14, 0); c.closePath();
      ink(c, lin(c, -14, -10, 14, 0, [[0, '#8c9aa4'], [1, '#4a5562']]), 1.3);
      for (const q of MOSS_CR) {
        c.save(); c.translate(q[0], q[1]); c.rotate(q[4]); prism(c, q[2], q[3], P);
        // moss-vein pattern inside each crystal (the 苔纹)
        c.strokeStyle = rgba(P.E, 0.35); c.lineWidth = 0.6;
        c.beginPath(); c.moveTo(-q[3] * 0.1, -2); c.lineTo(-q[3] * 0.1, -q[2] * 0.62); c.moveTo(-q[3] * 0.1, -q[2] * 0.3); c.lineTo(-q[3] * 0.38, -q[2] * 0.42);
        c.moveTo(-q[3] * 0.1, -q[2] * 0.46); c.lineTo(q[3] * 0.26, -q[2] * 0.58); c.stroke();
        c.restore();
      }
      // moss blanket with tufts over the boulder top
      c.beginPath(); c.moveTo(-14.4, -2.6);
      c.quadraticCurveTo(-15, -8.6, -10, -9.4); c.quadraticCurveTo(-7, -12, -4.6, -7.6); c.quadraticCurveTo(-1, -9.6, 3, -7.4);
      c.quadraticCurveTo(6, -10.4, 9.6, -8.2); c.quadraticCurveTo(14.6, -8.4, 14.6, -3);
      c.quadraticCurveTo(11, -4.6, 8, -3.4); c.quadraticCurveTo(4, -5.2, 0, -3.6); c.quadraticCurveTo(-4, -5.4, -8, -3.6); c.quadraticCurveTo(-11, -4.8, -14.4, -2.6); c.closePath();
      ink(c, lin(c, 0, -11, 0, -3, [[0, '#9ae86a'], [1, '#3f8a3e']]), 1.1, '#1f4a2a');
      c.fillStyle = 'rgba(220,255,170,0.55)';
      for (const p of [[-10, -8.6], [-5, -8.4], [4, -8], [9.4, -7.8]]) { circle(c, p[0], p[1], 0.9); c.fill(); }
      c.strokeStyle = '#2f7a3a'; c.lineWidth = 1.1;
      c.beginPath(); c.moveTo(-3, -6); c.bezierCurveTo(-8, -11, -6, -17, -1.4, -15.6); c.stroke();
    },
    mask(c) { prisms(c, MOSS_CR, null, true); },
    live(c, t, P, ph) {
      for (const lf of [[-6.4, -12.4, -2.2], [-1.6, -15.6, -0.6]]) {
        c.save(); c.translate(lf[0], lf[1]); c.rotate(lf[2] + Math.sin(t * 2 + ph * 6 + lf[0]) * 0.15);
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(2.2, -1.8, 4.6, 0); c.quadraticCurveTo(2.2, 1.8, 0, 0); c.closePath();
        ink(c, '#7ad65a', 0.8, '#1f4a2a');
        c.restore();
      }
    },
    over(c, t, P, ph) {
      for (let i = 0; i < 4; i++) {
        const q = (t * 0.28 + i * 0.25 + ph) % 1, sx = Math.sin(i * 2.4 + t * 1.3) * 9 + (i - 1.5) * 3, sy = -10 - q * 26;
        c.fillStyle = rgba('#e8ffb0', bell(q) * 0.85); circle(c, sx, sy, 0.8 + 0.4 * (i % 2)); c.fill();
      }
    },
  };
  ORE.ore_tide = {
    box: [-19, -26, 19, 5],
    under(c, t, P, ph) {
      c.fillStyle = 'rgba(240,226,190,0.55)'; ell(c, 0, -1, 15.6, 4.6); c.fill();
      for (let i = 0; i < 2; i++) {
        const q = (t * 0.45 + i * 0.5 + ph) % 1;
        c.strokeStyle = rgba('#c8f2ff', (1 - q) * 0.7); c.lineWidth = 1;
        ell(c, 0, -0.6, 9 + q * 11, 2.8 + q * 3.2); c.stroke();
      }
    },
    back(c) {
      // scalloped shell lid standing open behind, ridges fanning from the hinge
      c.save(); c.translate(0, -4.6);
      const n = 7, edge = [];
      for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; edge.push([Math.cos(a) * 12.6, Math.sin(a) * 15.4 - 1]); }
      const lid = () => {
        c.beginPath(); c.moveTo(0, 1.2); c.lineTo(edge[0][0], edge[0][1]);
        for (let i = 1; i <= n; i++) {
          const am = Math.PI + ((i - 0.5) / n) * Math.PI;
          c.quadraticCurveTo(Math.cos(am) * 14.8, Math.sin(am) * 18 - 1, edge[i][0], edge[i][1]);
        }
        c.closePath();
      };
      lid(); c.fillStyle = lin(c, -12, -17, 12, 0, [[0, '#fff6f8'], [0.55, '#f6cbd8'], [1, '#c98aa4']]); c.fill();
      c.strokeStyle = 'rgba(170,96,128,0.5)'; c.lineWidth = 0.75;
      for (let i = 1; i < n; i++) line(c, 0, 0.6, edge[i][0] * 0.94, edge[i][1] * 0.94);
      c.fillStyle = 'rgba(255,255,255,0.4)';
      c.beginPath(); c.moveTo(-1, -1); c.quadraticCurveTo(-9, -6, -9.6, -12); c.quadraticCurveTo(-5, -8, -1, -1); c.fill();
      lid(); c.lineWidth = 1.2; c.strokeStyle = '#6a3a52'; c.stroke();
      c.restore();
    },
    live(c, t, P, ph) {
      // the pearl: pearlescent white-blue with an iridescent rim and a faint turning tide swirl
      const px = 0.3, py = -12.2 + Math.sin(t * 1.8 + ph * 6) * 0.6, pr = 7;
      glow(c, px, py, 15, P.G, 0.4);
      circle(c, px, py, pr);
      ink(c, rad(c, px - 2.6, py - 2.8, 0.5, px, py, pr, [[0, '#ffffff'], [0.3, '#eef8ff'], [0.75, '#a8d8f6'], [1, '#4f8fd0']]), 1.2, '#2a4a86');
      const a0 = t * 0.5 + ph * 6;
      c.strokeStyle = 'rgba(70,140,210,0.3)'; c.lineWidth = 1.1;
      c.beginPath(); c.arc(px, py, 4.2, a0, a0 + 2.2); c.stroke();
      c.beginPath(); c.arc(px, py, 2.4, a0 + 3.4, a0 + 5); c.stroke();
      c.strokeStyle = lin(c, px - pr, py, px + pr, py + pr, [[0, 'rgba(255,170,225,0)'], [0.5, 'rgba(255,170,225,0.75)'], [1, 'rgba(140,255,236,0.7)']]);
      c.lineWidth = 1.5; c.beginPath(); c.arc(px, py, pr - 1.5, 0.05, 1.75); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.8)'; ell(c, px - 2.6, py - 3, 2.6, 1.6, -0.6); c.fill();
      c.fillStyle = '#ffffff'; circle(c, px - 3.2, py - 3.4, 0.9); c.fill();
    },
    front(c, P) {
      c.beginPath(); c.moveTo(-13.4, -6.2); c.quadraticCurveTo(-11, -0.4, 0, 0); c.quadraticCurveTo(11, -0.4, 13.4, -6.2); c.quadraticCurveTo(0, -3.4, -13.4, -6.2); c.closePath();
      ink(c, lin(c, 0, -7, 0, 0, [[0, '#ffe8ee'], [1, '#d898aa']]), 1.2, '#6a3a52');
      c.strokeStyle = 'rgba(160,90,120,0.5)'; c.lineWidth = 0.6;
      for (let i = -3; i <= 3; i++) line(c, i * 3.4, -4.2 + Math.abs(i) * 0.2, i * 2.6, -0.8);
      for (const sp of [[-6.2, -4.6, 2.5], [6.4, -4.2, 2], [2.6, -3.4, 1.4]]) {
        circle(c, sp[0], sp[1], sp[2]);
        ink(c, rad(c, sp[0] - 0.8, sp[1] - 0.8, 0.2, sp[0], sp[1], sp[2], [[0, '#ffffff'], [0.6, '#d8efff'], [1, '#6aa8e0']]), 0.9, P.E);
      }
    },
    over(c, t, P, ph) {
      const py = -12.2, bq = (t * 0.5 + ph) % 1;
      if (bq < 0.7) { c.strokeStyle = rgba('#e8fbff', bell(bq / 0.7) * 0.9); c.lineWidth = 0.8; circle(c, 4.3 + Math.sin(bq * 9) * 1.2, py - 8 - bq * 16, 1.3 + bq); c.stroke(); }
      const tw = bell(((t * 0.5 + ph) % 1) * 3 - 0.5);
      sparkle(c, 3.9, py - 4.6, 3.2 * tw, '#ffffff', tw);
    },
  };
  ORE.ore_flame = {
    box: [-19, -23, 19, 5],
    under(c, t, P, ph) { glow(c, 0, -9, 18, P.G, 0.28 + 0.12 * Math.sin(t * 2.6 + ph * 6)); },
    back(c, P) {
      const rock = FLAME_ROCK;
      poly(c, rock); c.fillStyle = '#3a2230'; c.fill();
      poly(c, [[-14, 0], [-15, -7], [-10, -15], [-4, -9], [-6, 0]]); c.fillStyle = '#5e3a46'; c.fill();
      poly(c, [[-10, -15], [-2, -18.4], [7, -16.6], [2, -11], [-4, -9]]); c.fillStyle = '#6e4450'; c.fill();
      poly(c, [[7, -16.6], [13.4, -10], [14.4, 0], [6, 0], [2, -11]]); c.fillStyle = '#2c1824'; c.fill();
      c.save(); poly(c, rock); c.clip();
      FLAME_CLEFT(c); c.fillStyle = lin(c, 0, -18, 0, 0, [[0, '#ffe680'], [0.5, '#ff8a2a'], [1, '#c2361e']]); c.fill();
      c.fillStyle = rad(c, 0.6, -9.6, 0.5, 0.6, -9.6, 6, [[0, '#ffffff'], [0.4, rgba('#fff2a0', 0.9)], [1, rgba('#ff8a3a', 0)]]);
      circle(c, 0.6, -9.6, 6); c.fill();
      c.restore();
      poly(c, rock); c.lineWidth = 1.4; c.strokeStyle = P.E; c.stroke();
      c.strokeStyle = 'rgba(255,190,170,0.35)'; c.lineWidth = 0.8; line(c, -10, -15, -4, -9); line(c, -4, -9, 2, -11);
      prisms(c, FLAME_CR, P);
    },
    mask(c) { prisms(c, FLAME_CR, null, true); FLAME_CLEFT(c); c.fill(); },
    live(c, t, P, ph) {
      const pulse = 0.6 + 0.4 * Math.sin(t * 2.6 + ph * 6);
      c.save(); c.globalCompositeOperation = 'lighter';
      c.strokeStyle = rgba('#ffb040', 0.55 + 0.4 * pulse); c.lineWidth = 1 + pulse * 0.8;
      c.beginPath(); c.moveTo(-1.6, -6); c.lineTo(-7, -7.6); c.lineTo(-11, -5); c.moveTo(-7, -7.6); c.lineTo(-8.6, -12);
      c.moveTo(3.6, -5); c.lineTo(8.6, -7.4); c.lineTo(12, -4.6); c.moveTo(8.6, -7.4); c.lineTo(9.4, -12.4); c.stroke();
      c.restore();
    },
    over(c, t, P, ph) {
      for (let i = 0; i < 4; i++) {
        const q = (t * 0.5 + i * 0.25 + ph) % 1, ex = Math.sin(t * 2 + i * 1.7) * 3 + (i - 1.5) * 2.6, ey = -16 - q * 20;
        c.fillStyle = rgba(i % 2 ? '#ffe680' : '#ff9a3a', bell(q)); circle(c, ex, ey, 1 - q * 0.5); c.fill();
      }
    },
  };
  ORE.ore_bolt = {
    box: [-20, -36, 20, 5],
    back(c, P) {
      c.beginPath(); c.moveTo(-14, 0); c.lineTo(-13, -6); c.lineTo(-6, -9); c.lineTo(5, -9.4); c.lineTo(12.6, -6); c.lineTo(14, 0); c.closePath();
      ink(c, lin(c, -14, -9, 14, 0, [[0, '#6a7a9a'], [1, '#353f5a']]), 1.3);
      c.strokeStyle = '#d88a4a'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-11, -3); c.lineTo(-4, -5.4); c.lineTo(3, -3.6); c.lineTo(10, -5.2); c.stroke();
      prisms(c, BOLT_CR, P);
    },
    mask(c) { prisms(c, BOLT_CR, null, true); },
    over(c, t, P, ph) {
      // crackling arcs between tips (re-rolled 8x a second, deterministic)
      const tick = Math.floor(t * 8 + ph * 10), on = hash(tick) > 0.35;
      const tips = BOLT_CR.map((q) => [q[0] + Math.sin(q[4]) * q[2], q[1] - Math.cos(q[4]) * q[2]]);
      if (on) {
        const pairs = [[0, 2], [2, 3], [3, 1]], pk = pairs[tick % 3];
        const A = tips[pk[0]], B = tips[pk[1]];
        c.save(); c.globalCompositeOperation = 'lighter';
        glow(c, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 10, '#fff4a0', 0.45);
        c.beginPath(); c.moveTo(A[0], A[1]);
        for (let i = 1; i < 5; i++) {
          const k = i / 5, j = (hash(tick * 7 + i) - 0.5) * 6;
          c.lineTo(A[0] + (B[0] - A[0]) * k + j * 0.4, A[1] + (B[1] - A[1]) * k - 3 * Math.sin(k * Math.PI) + j);
        }
        c.lineTo(B[0], B[1]);
        c.strokeStyle = 'rgba(160,220,255,0.55)'; c.lineWidth = 3; c.stroke();
        c.strokeStyle = 'rgba(255,250,200,0.95)'; c.lineWidth = 1.3; c.stroke();
        c.restore();
      }
      tips.forEach((p, i) => sparkle(c, p[0], p[1], 2.4 * (0.4 + 0.6 * hash(tick + i * 3)), '#ffffff', on ? 0.95 : 0.4));
      for (let i = 0; i < 2; i++) {
        const q = (t * 1.6 + i * 0.5 + ph) % 1;
        c.fillStyle = rgba('#fff8b0', bell(q)); circle(c, -8 + i * 13 + q * 3, -8 - bell(q) * 5, 0.8); c.fill();
      }
    },
  };
  ORE.ore_rock = {
    box: [-19, -30, 19, 5],
    under(c, t, P, ph) {
      c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, -13, 17, P.G, 0.32 + 0.16 * Math.sin(t * 2 + ph * 6)); c.restore();
    },
    back(c, P) {
      // a glowing amber hexagonal core standing in the split of a layered sandstone boulder
      prisms(c, ROCK_CR, P);
      const halves = [
        [[-16, 0], [-16.8, -6.4], [-13, -12.4], [-6.4, -13.6], [-4.6, -8], [-5.8, -3.6], [-4.6, 0]],
        [[16, 0], [16.4, -6], [12.6, -11.6], [6.6, -12.6], [5, -7.6], [6.2, -3.4], [5, 0]],
      ];
      const strata = ['#8a4a3a', '#f0d8b0', '#a87a8a', '#d88a50', '#f6e2c0'];
      halves.forEach((pts, hi) => {
        poly(c, pts); c.fillStyle = '#c07850'; c.fill();
        c.save(); poly(c, pts); c.clip();
        for (let i = 0; i < 5; i++) {
          const y0 = -i * 2.9, tilt = hi ? -0.7 : 0.7;
          c.fillStyle = strata[i];
          c.beginPath(); c.moveTo(-18, y0 - tilt); c.lineTo(18, y0 + tilt); c.lineTo(18, y0 + tilt - 1.8); c.lineTo(-18, y0 - tilt - 1.8); c.closePath(); c.fill();
        }
        c.fillStyle = lin(c, hi ? 16 : -16, -13, hi ? 4 : -4, 0, hi ? [[0, 'rgba(40,18,10,0.42)'], [1, 'rgba(40,18,10,0.05)']] : [[0, 'rgba(255,245,220,0.3)'], [1, 'rgba(255,245,220,0)']]);
        c.fillRect(-18, -15, 36, 15);
        c.fillStyle = 'rgba(255,190,90,0.26)'; c.fillRect(hi ? 4 : -8.6, -14, 4.6, 14); // core light on the cut faces
        c.restore();
        poly(c, pts); c.lineWidth = 1.3; c.strokeStyle = P.E; c.stroke();
      });
      c.strokeStyle = 'rgba(255,246,225,0.7)'; c.lineWidth = 0.9;
      c.beginPath(); c.moveTo(-16.2, -6.6); c.lineTo(-12.8, -12); c.lineTo(-6.8, -13.2); c.stroke();
      for (const p of [[-13, -0.6, 2.6], [13.4, -0.6, 2.1]]) { ell(c, p[0], p[1], p[2], p[2] * 0.6); ink(c, '#c48a5a', 1, P.E); }
      for (const p of [[-2.8, -0.6], [3.4, -0.4]]) { poly(c, [[p[0] - 1.2, p[1]], [p[0], p[1] - 2.3], [p[0] + 1.2, p[1]]]); ink(c, P.M, 0.7, P.E); }
    },
    mask(c) { prisms(c, ROCK_CR, null, true); },
    over(c, t, P, ph) {
      const gl = bell(((t * 0.6 + ph) % 1) * 2.5 - 0.6);
      sparkle(c, 1.6, -24.4, 3.8 * gl, '#ffffff', gl);
      sparkle(c, -5, -12, 2.4 * bell(((t * 0.6 + ph + 0.5) % 1) * 2.5 - 0.6), '#fff4c8', 0.9);
    },
  };
  // a crystal feather (quill + saw-toothed faceted vane), painted once per blade into a cached layer
  const GALE_BL = [[-0.8, 18, 0.5, -1], [0.7, 17, 1.2, 1], [-0.05, 27, 0, 1]];
  function galeFeather(c, h, dirB, P) {
    const w = h * 0.22, bend = dirB * w * 0.6, n = 4;
    const prof = (k) => Math.pow(Math.max(0, Math.sin((Math.PI * (k - 0.16)) / 0.86)), 0.6);
    const spine = (k) => bend * k * k * 1.6;
    const L = [], Rr = [];
    for (let i = 0; i < n; i++) {
      const k0 = 0.2 + (i / n) * 0.74, k1 = k0 + 0.09;
      L.push([spine(k0) - w * prof(k0 + 0.03) * 1.25, -h * k0], [spine(k1) - w * prof(k1) * 0.86, -h * k1]);
      Rr.push([spine(k0 + 0.04) + w * prof(k0 + 0.07) * 1.15, -h * (k0 + 0.04)], [spine(k1 + 0.04) + w * prof(k1 + 0.04) * 0.82, -h * (k1 + 0.04)]);
    }
    const tip = [spine(1), -h], root = [0, -h * 0.17];
    const halfL = () => { c.beginPath(); c.moveTo(root[0], root[1]); for (const q of L) c.lineTo(q[0], q[1]); c.lineTo(tip[0], tip[1]); c.closePath(); };
    const halfR = () => { c.beginPath(); c.moveTo(root[0], root[1]); for (const q of Rr) c.lineTo(q[0], q[1]); c.lineTo(tip[0], tip[1]); c.closePath(); };
    halfL(); c.fillStyle = lin(c, -w * 1.3, 0, 0, -h * 0.3, [[0, '#ffffff'], [1, P.L]]); c.fill();
    halfR(); c.fillStyle = lin(c, 0, -h * 0.3, w * 1.3, 0, [[0, P.M], [1, P.D]]); c.fill();
    c.save(); halfL(); c.clip(); c.fillStyle = rgba(P.M, 0.35);
    for (let i = 0; i < n; i += 2) { const a = L[i * 2], b = L[i * 2 + 1]; poly(c, [a, b, [spine(-b[1] / h), b[1]], [spine(-a[1] / h), a[1]]]); c.fill(); }
    c.restore();
    halfL(); c.lineWidth = 1; c.strokeStyle = P.E; c.stroke();
    halfR(); c.lineWidth = 1; c.strokeStyle = P.E; c.stroke();
    c.beginPath(); c.moveTo(0, 1.2); c.quadraticCurveTo(spine(0.5) * 0.3, -h * 0.55, tip[0], tip[1] + 1);
    c.strokeStyle = P.E; c.lineWidth = 1.7; c.stroke();
    c.strokeStyle = '#ffffff'; c.lineWidth = 0.7; c.stroke();
  }
  ORE.ore_gale = {
    box: [-13, -10, 14, 4],
    back(c) {
      c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(-11, -5.6, -4, -6.4); c.quadraticCurveTo(4, -7.4, 9.4, -5); c.quadraticCurveTo(12, -2, 10.4, 0); c.closePath();
      ink(c, lin(c, -10, -7, 10, 0, [[0, '#e4ece8'], [1, '#8a9aa0']]), 1.2);
    },
    live(c, t, P, ph) {
      const fl = Math.sin(t * 2.1 + ph * 6) * 1.6;
      GALE_BL.forEach((bd, i) => {
        const h = bd[1], lay = layer('gf' + i, -9, -h - 2, 9, 3, (g) => galeFeather(g, h, bd[3], P));
        const ang = bd[0] + Math.sin(t * 1.5 + ph * 6 + bd[2]) * 0.08;
        c.save(); c.translate(0.4, -6.4 + fl * 0.5); c.rotate(ang);
        blit(c, lay);
        // a glint running up the quill
        const q = (t * 0.45 + bd[2] * 0.37 + ph) % 1.4;
        if (q < 1) sparkle(c, (bd[3] * h * 0.13) * q * q, -h * (0.15 + 0.8 * q), 2.6 * bell(q), '#ffffff', bell(q));
        c.restore();
      });
    },
    over(c, t, P, ph) {
      for (let i = 0; i < 2; i++) {
        const a0 = t * (1.6 + i * 0.4) + i * 3 + ph * 6, ry = -11 - i * 7;
        c.strokeStyle = rgba('#ffffff', 0.55 - i * 0.12); c.lineWidth = 1.1;
        c.beginPath(); c.ellipse(0, ry, 13 - i * 2, 3.4, -0.12, a0, a0 + 2.1); c.stroke();
      }
      for (let i = 0; i < 3; i++) {
        const q = (t * 0.35 + i / 3 + ph) % 1, a = q * TAU * 1.2 + i;
        c.fillStyle = rgba('#e8fffa', bell(q) * 0.9); ell(c, Math.cos(a) * 12, -10 - q * 18, 1.6, 0.6, a); c.fill();
      }
    },
  };
  function starCrystal(c, P) {
    const R1 = 11, R2 = 3.6;
    const pts = [[0, -R1], [R2, -R2], [R1 * 0.82, 0], [R2, R2], [0, R1], [-R2, R2], [-R1 * 0.82, 0], [-R2, -R2]];
    for (let i = 0; i < 8; i++) {
      const p = pts[i], n = pts[(i + 1) % 8];
      poly(c, [[0, 0], p, n]);
      const lit = i < 2 || i > 5; // upper-left facets catch the light
      c.fillStyle = lit ? (i % 2 ? P.L : '#ffffff') : (i % 2 ? P.D : P.M); c.fill();
    }
    c.fillStyle = rad(c, 0, 0, 0, 0, 0, 6, [[0, 'rgba(255,255,255,0.95)'], [1, 'rgba(255,154,216,0)']]); circle(c, 0, 0, 6); c.fill();
    poly(c, pts); c.lineWidth = 1.2; c.strokeStyle = P.E; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 0.6; line(c, 0, -R1 + 1, 0, R1 - 1); line(c, -R1 * 0.8 + 1, 0, R1 * 0.8 - 1, 0);
  }
  ORE.ore_star = {
    box: [-14, -10, 14, 4],
    back(c, P) {
      c.beginPath(); c.moveTo(-11, 0); c.quadraticCurveTo(-12.6, -5, -6.4, -6.6); c.quadraticCurveTo(1, -8.4, 7.6, -6.4); c.quadraticCurveTo(12.6, -4.6, 11, 0); c.closePath();
      ink(c, lin(c, -11, -7, 11, 0, [[0, '#5a4a7a'], [1, '#221a3e']]), 1.3, P.E);
    },
    live(c, t, P, ph) {
      for (let i = 0; i < 5; i++) { const q = bell((t * 0.7 + i * 0.21 + ph) % 1); c.fillStyle = rgba('#ffffff', 0.3 + 0.7 * q); circle(c, -7 + i * 3.4, -2.4 - (i % 2) * 2, 0.5 + 0.3 * q); c.fill(); }
      const fy = -18.6 + Math.sin(t * 1.9 + ph * 6) * 2.2, turn = Math.cos(t * 1.1 + ph * 6), sx = 0.45 + 0.55 * Math.abs(turn);
      glow(c, 0, fy, 20, P.G, 0.4);
      c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, fy, 9, '#ff9ad8', 0.35); c.restore();
      c.strokeStyle = rgba(P.L, 0.45); c.lineWidth = 0.9;
      c.beginPath(); c.ellipse(0, fy + 1, 14, 4, -0.18, Math.PI, TAU); c.stroke();
      c.save(); c.translate(0, fy); c.scale(sx, 1);
      blit(c, layer('star_x', -12, -12, 12, 12, (g) => starCrystal(g, P)));
      c.restore();
      c.strokeStyle = rgba(P.L, 0.75); c.lineWidth = 1;
      c.beginPath(); c.ellipse(0, fy + 1, 14, 4, -0.18, 0, Math.PI); c.stroke();
      for (let i = 0; i < 4; i++) {
        const a = t * 1.4 + (i * TAU) / 4 + ph * 6, ex = Math.cos(a) * 14, ey = Math.sin(a) * 4;
        const rx = ex * Math.cos(-0.18) - ey * Math.sin(-0.18), ry = ex * Math.sin(-0.18) + ey * Math.cos(-0.18);
        sparkle(c, rx, fy + 1 + ry, Math.sin(a) > 0 ? 2.4 : 1.4, i % 2 ? '#ffd6f0' : '#ffffff', Math.sin(a) > 0 ? 1 : 0.5);
      }
      const tw = bell(((t * 0.45 + ph) % 1) * 3 - 1);
      sparkle(c, -3.4 * sx, fy - 6, 4.6 * tw, '#ffffff', tw);
    },
  };

  function drawOre(c, item, x, y, t) {
    const d = ORE[item] || ORE.ore_moss, P = OP[item] || OP.ore_moss, key = ORE[item] ? item : 'ore_moss';
    const ph = (((x * 0.037 + y * 0.011) % 1) + 1) % 1;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + ph * 6);
    const B = d.box;
    c.translate(x, y);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= (0.2 + 0.14 * pulse) / 0.34;
    blit(c, layer('og_' + key, -26, -9, 26, 7, (g) => groundGlow(g, 0, -1, 24, 7.4, P.G, 0.34)));
    c.restore();
    if (d.under) d.under(c, t, P, ph);
    blit(c, layer('ob_' + key, B[0], B[1], B[2], B[3], (g) => { shadow(g, 0, 0, 14, 3.8, 0.3); d.back(g, P); }));
    if (d.live) d.live(c, t, P, ph);
    if (d.front) blit(c, layer('of_' + key, B[0], B[1], B[2], B[3], (g) => d.front(g, P)));
    if (d.mask) glint(c, layer('om_' + key, B[0], B[1], B[2], B[3], (g) => { g.fillStyle = '#ffffff'; d.mask(g, P); }), ((t * 0.3 + ph) % 1.6) / 1.15, 2.6, 0.8);
    if (d.over) d.over(c, t, P, ph);
  }

  // =====================================================================
  // warp gate — a standing ring device on a pad: rotating armour plates, a counter-rotating
  // orbit, a receding tunnel of light inside, motes rising; gold-tinted when it leads to the ship
  // =====================================================================
  const GR = 33, Gr = 24.6, GCY = -46;
  const GATE_PAL = {
    area: { C1: '#6ff4e6', C2: '#5aa8ff', C3: '#e0fffb', DEEP: '#162a6a' },
    ship: { C1: '#ffe27a', C2: '#ffb24a', C3: '#fff8d6', DEEP: '#3a2a5a' },
  };
  function gateBack(c, K) {
    shadow(c, 0, 1, 42, 9, 0.35);
    ell(c, 0, 0, 40, 10.6); ink(c, lin(c, -40, -8, 40, 10, [[0, '#a4b0d8'], [0.5, '#5a6898'], [1, '#2c3560']]), 1.5);
    ell(c, 0, -1.4, 36, 8.6); c.strokeStyle = rgba(K.C1, 0.55); c.lineWidth = 1; c.stroke();
    ell(c, 0, -3.4, 30, 7.4); ink(c, lin(c, 0, -11, 0, 4, [[0, '#e4eaf8'], [1, '#7a88b8']]), 1.3);
    ell(c, 0, -3.4, 24, 5.6); c.strokeStyle = rgba(K.C1, 0.25); c.lineWidth = 1.4; c.stroke();
    for (const s of [-1, 1]) {
      const a = Math.PI / 2 + s * 0.78, rx = Math.cos(a) * (GR - 2), ry = GCY + Math.sin(a) * (GR - 2);
      c.beginPath(); c.moveTo(s * 25, -4); c.quadraticCurveTo(s * 30, -14, rx, ry);
      c.strokeStyle = INK; c.lineWidth = 7.6; c.stroke();
      c.strokeStyle = '#7f8cbc'; c.lineWidth = 5; c.stroke();
      c.strokeStyle = 'rgba(235,242,255,0.7)'; c.lineWidth = 1.3; c.stroke();
      circle(c, s * 26.4, -7, 2.6); ink(c, '#2a3358', 1.1);
    }
  }
  function gatePlates(c) { // centred on the ring, neutral lighting (this layer rotates)
    c.beginPath(); c.arc(0, 0, GR, 0, TAU); c.arc(0, 0, Gr, 0, TAU, true);
    c.fillStyle = '#2a3358'; c.fill();
    const g = rad(c, 0, 0, Gr, 0, 0, GR, [[0, '#8e9ccc'], [0.5, '#c8d2ee'], [1, '#eef2fc']]);
    for (let i = 0; i < 8; i++) {
      const a0 = (i * TAU) / 8 + 0.07, a1 = a0 + TAU / 8 - 0.14;
      c.beginPath(); c.arc(0, 0, GR - 1.3, a0, a1); c.arc(0, 0, Gr + 1.3, a1, a0, true); c.closePath();
      c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(20,24,60,0.85)'; c.lineWidth = 0.9; c.stroke();
      const am = (a0 + a1) / 2;
      for (const da of [-0.26, 0.26]) { c.fillStyle = 'rgba(40,50,90,0.6)'; circle(c, Math.cos(am + da) * (GR - 3.2), Math.sin(am + da) * (GR - 3.2), 0.6); c.fill(); }
    }
  }
  function gateFront(c, K) {
    // fixed light from the upper-left over the (rotating) plates
    c.beginPath(); c.arc(0, GCY, GR, 0, TAU); c.arc(0, GCY, Gr, 0, TAU, true);
    c.fillStyle = lin(c, -GR, GCY - GR, GR, GCY + GR, [[0, 'rgba(255,255,255,0.4)'], [0.42, 'rgba(255,255,255,0)'], [0.58, 'rgba(12,16,44,0)'], [1, 'rgba(12,16,44,0.45)']]);
    c.fill();
    c.strokeStyle = INK; c.lineWidth = 1.5; circle(c, 0, GCY, GR); c.stroke(); circle(c, 0, GCY, Gr); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1.1;
    c.beginPath(); c.arc(0, GCY, GR - 0.9, Math.PI * 1.08, Math.PI * 1.42); c.stroke();
    // keystone crest
    poly(c, [[-6.4, GCY - GR + 2.2], [-3.4, GCY - GR - 3.6], [3.4, GCY - GR - 3.6], [6.4, GCY - GR + 2.2], [0, GCY - GR + 5.2]]);
    ink(c, lin(c, -6, GCY - GR - 4, 6, GCY - GR + 5, [[0, '#eef2fc'], [1, '#6a76a6']]), 1.3);
    // side lamp housings
    for (const s of [-1, 1]) { rr(c, s * (GR + 0.4) - 2.6, GCY - 4.6, 5.2, 9.2, 2); ink(c, '#4a5684', 1.1); }
  }
  function drawPortal(c, x, y, t, label) {
    const v = label && /萤火号|Firefly/.test(String(label)) ? 'ship' : 'area', K = GATE_PAL[v];
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
    c.save();
    c.translate(x, y);
    c.lineJoin = 'round'; c.lineCap = 'round';
    // ground glow, pad, struts
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.7 + 0.3 * pulse;
    blit(c, layer('gg_' + v, -62, -18, 62, 18, (g) => groundGlow(g, 0, 0, 60, 16, K.C1, 0.32)));
    c.restore();
    blit(c, layer('gb_' + v, -46, -84, 46, 14, (g) => gateBack(g, K)));
    c.setLineDash([3, 4.4]); c.lineDashOffset = -t * 12;
    ell(c, 0, -3.4, 24, 5.6); c.strokeStyle = rgba(K.C1, 0.6 + 0.3 * pulse); c.lineWidth = 1.4; c.stroke();
    c.setLineDash([]); c.lineDashOffset = 0;
    c.save(); c.globalAlpha *= 0.6 + 0.4 * pulse;
    blit(c, layer('gp_' + v, -20, -9, 20, 2, (g) => { g.fillStyle = rad(g, 0, -3.4, 0, 0, -3.4, 18, [[0, rgba(K.C3, 0.75)], [1, rgba(K.C1, 0)]]); ell(g, 0, -3.4, 18, 4.4); g.fill(); }));
    c.restore();
    for (const s of [-1, 1]) { c.fillStyle = rgba(K.C1, 0.6 + 0.4 * Math.sin(t * 3 + s)); circle(c, s * 26.4, -7, 1.1); c.fill(); }
    // ---- the field: a receding tunnel of light ----
    blit(c, layer('gf_' + v, -Gr - 1, GCY - Gr - 1, Gr + 1, GCY + Gr + 1, (g) => {
      g.fillStyle = rad(g, 0, GCY, 0, 0, GCY, Gr, [[0, K.C3], [0.25, rgba(K.C1, 0.95)], [0.65, rgba(K.C2, 0.9)], [1, K.DEEP]]);
      circle(g, 0, GCY, Gr + 0.5); g.fill();
    }));
    for (let i = 0; i < 5; i++) {
      const q = (t * 0.35 + i / 5) % 1, r2 = Gr * (1 - q) * (1 - q) + 1;
      c.strokeStyle = rgba('#ffffff', 0.08 + 0.32 * q); c.lineWidth = 0.6 + 1.8 * (1 - q);
      ell(c, 0, GCY, r2, r2 * 0.96); c.stroke();
    }
    c.save(); c.globalCompositeOperation = 'lighter';
    c.lineWidth = 2.4;
    for (let arm = 0; arm < 3; arm++) {
      const base = t * 1.3 + (arm * TAU) / 3;
      c.beginPath();
      for (let i = 0; i <= 12; i++) {
        const k = i / 12, rd = 2 + k * (Gr - 3), a = base + k * 3.2;
        if (i) c.lineTo(Math.cos(a) * rd, GCY + Math.sin(a) * rd); else c.moveTo(Math.cos(a) * rd, GCY + Math.sin(a) * rd);
      }
      c.strokeStyle = rgba(arm === 1 ? K.C1 : K.C3, 0.42); c.stroke();
    }
    for (let i = 0; i < 7; i++) {
      const q = (t * 0.4 + i / 7) % 1, a = i * 2.39 + t * 0.3, d = q * (Gr - 1);
      c.fillStyle = rgba('#ffffff', bell(q) * 0.9); circle(c, Math.cos(a) * d, GCY + Math.sin(a) * d, 0.6 + q); c.fill();
    }
    c.restore();
    blit(c, layer('gr_' + v, -Gr - 1, GCY - Gr - 1, Gr + 1, GCY + Gr + 1, (g) => {
      g.fillStyle = rad(g, 0, GCY, Gr * 0.7, 0, GCY, Gr + 0.5, [[0, 'rgba(10,16,50,0)'], [1, 'rgba(10,16,50,0.55)']]);
      circle(g, 0, GCY, Gr + 0.5); g.fill();
    }));
    // ---- ring: rotating plates with chasing light slots ----
    const spin = t * 0.28, mid = (GR + Gr) / 2;
    c.save(); c.translate(0, GCY); c.rotate(spin);
    blit(c, layer('gpl', -GR - 1, -GR - 1, GR + 1, GR + 1, gatePlates));
    c.lineWidth = 1.4;
    for (let i = 0; i < 8; i++) {
      const am = (i * TAU) / 8 + TAU / 16, on = 0.5 + 0.5 * Math.sin(t * 3 - i * 0.8);
      c.strokeStyle = rgba(K.C1, 0.35 + 0.6 * on);
      c.beginPath(); c.arc(0, 0, mid, am - 0.12, am + 0.12); c.stroke();
    }
    c.restore();
    c.save(); c.globalCompositeOperation = 'lighter';
    c.strokeStyle = rgba(K.C1, 0.5 + 0.3 * pulse); c.lineWidth = 3; circle(c, 0, GCY, Gr + 0.6); c.stroke();
    c.strokeStyle = rgba('#ffffff', 0.55); c.lineWidth = 1; circle(c, 0, GCY, Gr + 0.4); c.stroke();
    c.restore();
    blit(c, layer('gfr_' + v, -GR - 4, GCY - GR - 5, GR + 4, GCY + GR + 2, (g) => gateFront(g, K)));
    // outer counter-rotating orbit with nodes
    const o = -t * 0.6;
    c.strokeStyle = rgba(K.C1, 0.75); c.lineWidth = 1.3;
    for (let i = 0; i < 3; i++) { const a = o + (i * TAU) / 3; c.beginPath(); c.arc(0, GCY, GR + 4.2, a, a + 1.2); c.stroke(); }
    for (let i = 0; i < 3; i++) {
      const a = o + (i * TAU) / 3 + 1.2;
      circle(c, Math.cos(a) * (GR + 4.2), GCY + Math.sin(a) * (GR + 4.2), 1.9); ink(c, K.C3, 0.9);
    }
    // keystone light + side lamps
    glow(c, 0, GCY - GR + 0.2, 7.5, K.C1, 0.5 + 0.3 * pulse);
    circle(c, 0, GCY - GR + 0.2, 1.9); ink(c, K.C3, 0.9, rgba(INK, 0.8));
    for (const s of [-1, 1]) { c.fillStyle = rgba(K.C1, 0.55 + 0.45 * Math.sin(t * 4 + s)); rr(c, s * (GR + 0.4) - 1.2, GCY - 3.2, 2.4, 6.4, 1); c.fill(); }
    // motes rising from the pad
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const q = (t * 0.45 + i / 9) % 1, px = Math.sin(i * 2.3 + t * 0.9) * 22 * (1 - q * 0.4), py = -4 - q * 84;
      c.fillStyle = rgba(i % 2 ? K.C1 : K.C3, bell(q) * 0.85);
      circle(c, px, py, 0.9 + (i % 3) * 0.4); c.fill();
    }
    c.restore();
    c.restore();
    if (label) pill(c, String(label), x, y - 98);
  }

  // =====================================================================
  // install (identical signatures; every call keeps the context balanced)
  // =====================================================================
  G.drawPlayer = function (ctx, x, y, o) {
    ctx.save();
    try { drawPlayer(ctx, x, y, o || {}); } catch (e) { console.error('drawPlayer', e); }
    ctx.restore();
  };
  G.drawNPC = function (ctx, kind, x, y, t) {
    ctx.save();
    try { drawNPC(ctx, kind, x, y, t == null ? G.t : t); } catch (e) { console.error('drawNPC', e); }
    ctx.restore();
  };
  G.drawOre = function (ctx, item, x, y, t) {
    ctx.save();
    try { drawOre(ctx, item, x, y, t == null ? G.t : t); } catch (e) { console.error('drawOre', e); }
    ctx.restore();
  };
  G.drawPortal = function (ctx, x, y, t, label) {
    ctx.save();
    try { drawPortal(ctx, x, y, t == null ? G.t : t, label); } catch (e) { console.error('drawPortal', e); }
    ctx.restore();
  };
})();
