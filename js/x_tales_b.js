// 星萤远征 resident side stories of 霆云星 (volta) and 嶙峋星 (terron): five tales, state in G.S.flags.tb_tales.
//   v1 第一百零九盏灯   timed dash + lamp signals → a luminous companion       v2 云上第一句话   repair with parts of two planets → two endings
//   v3 数到七           friendly battles + standing still under thunder        t1 会走的路标     lead a creature home, then follow it → 活地图
//   t2 第七个回声       riddle in the scenery → the echo well opens; t3 井里的风 is its short return visit after 穹风星
// Load after scene_world.js and quests.js.
(function () {
  'use strict';
  const G = window.G, TAU = Math.PI * 2, INK = '#1d1a33';
  const FONT = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

  // ---------- items ----------
  Object.assign(G.ITEMS, {
    tb_map: { name: '活地图', kind: '信物', desc: '阿陌画的地图，会动的地方都用铅笔。附近藏着稀有星灵时，它会标出位置。', icon(x) { mapIcon(x); } },
    tb_pendant: { name: '静雷坠', kind: '信物', desc: '雷伯小时候戴的导针坠子。每次战斗胜利后，全队再恢复一成体力，并解除麻痹。', icon(x) { pendantIcon(x); } },
  });

  // ---------- state ----------
  const wins = () => (G.S.stats && G.S.stats.wins) || 0;
  function tale(k) {
    const f = G.S.flags;
    if (!f.tb_tales || typeof f.tb_tales !== 'object') f.tb_tales = {};
    return f.tb_tales[k] || (f.tb_tales[k] = { s: 0 });
  }
  const at = (k) => tale(k).s;
  function sync() { G.save(); try { G.quests.evaluate(); } catch (e) { /* log not ready */ } G.hud.refresh(); }
  function step(k, s) { tale(k).s = s; G.setFlag('tb_' + k + '_' + s); sync(); }

  // ---------- small helpers ----------
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* optional */ } };
  const snd = (n, k) => { try { G.terrain.snd(n, k); } catch (e) { /* optional */ } };
  const say = (lines, speaker, onDone) => G.ui.dialog(lines, { speaker, onDone });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const blocking = () => !!(G.ui.isBlocking && G.ui.isBlocking());
  const world = () => (G.sceneName === 'world' && G.worldState ? G.worldState() : null);
  const visited = (pid) => { const m = G.S.quests && G.S.quests._m; return !!(m && m.planets && m.planets[pid]); };
  const stage = (sp, lv) => { let s = sp; while (G.SPECIES[s].evo && lv >= G.SPECIES[s].evo.lv && G.SPECIES[G.SPECIES[s].evo.to]) s = G.SPECIES[s].evo.to; return s; };
  function choose(title, text, opts) {
    const p = document.createElement('p'); p.className = 'ui-confirm-text'; p.textContent = text; p.style.whiteSpace = 'pre-line';
    return G.ui.modal({ title, body: p, compact: true, closable: false, buttons: opts.map((o) => ({ label: o[0], primary: !!o[2], onClick: (close) => { close(); if (o[1]) o[1](); } })) });
  }
  function duel(name, team, onWin) {
    const st = world(); if (!st) return;
    const foes = team.map(([sp, lv, nick]) => { const m = G.makeMon(stage(sp, lv), lv); if (nick) m.nick = nick; m.atkMul = 0.8; m.defMul = 0.9; m.hp = G.statsOf(m).hp; return m; });
    G.startBattle({ kind: 'trainer', foes, name, canCatch: false, canRun: false, backdrop: st.area.backdrop, onEnd: (r) => { if (r && r.win) onWin(); } });
  }

  // =====================================================================
  // drawing kit
  // =====================================================================
  const lin = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((k, i) => g.addColorStop(s.length < 2 ? 0 : i / (s.length - 1), k)); return g; };
  const ink = (c, f, w, col) => { c.fillStyle = f; c.fill(); c.strokeStyle = col || INK; c.lineWidth = w == null ? 1.3 : w; c.stroke(); };
  const ell = (c, x, y, rx, ry, a) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a || 0, 0, TAU); };
  const poly = (c, p) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); };
  const line = (c, ...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const box = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const glow = (c, x, y, r, rgb, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const shadow = (c, rx) => { c.fillStyle = 'rgba(8,10,30,0.32)'; ell(c, 0, 0, rx, rx * 0.28); c.fill(); };
  const limb = (c, p, w, col) => { c.lineCap = 'round'; c.lineJoin = 'round'; for (const [lw, k] of [[w + 2.4, INK], [w, col]]) { c.strokeStyle = k; c.lineWidth = lw; c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[2], p[3], p[4], p[5]); c.stroke(); } };
  const draw = (x, y, fn) => (c, t, hov) => { c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round'; try { fn(c, t, hov); } finally { c.restore(); } };
  function pill(c, text, x, y, o) {
    o = o || {}; c.save(); c.font = `${o.size || 12}px ${FONT}`; const w = c.measureText(text).width + 14, h = (o.size || 12) + 8;
    box(c, x - w / 2, y - h / 2, w, h, h / 2 - 0.1); c.fillStyle = 'rgba(8,16,40,0.78)'; c.fill(); c.strokeStyle = o.border || '#4fd0c8'; c.lineWidth = 1.3; c.stroke();
    c.fillStyle = o.color || '#fff7d6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + 0.5); c.restore();
  }

  // a person, feet at (0,0), about 60 px tall like the residents. p: { skin, coat:[light,mid,dark], pants, boot, hem, eye, brow, blush, back, front, hair, hat, L, R (arm paths), sleeve }
  function person(c, t, p) {
    const br = Math.sin(t * 2) * 0.55, hem = p.hem || 11, bot = p.bot || -15, S = p.skin || ['#ffe0c6', '#efbb92', '#d68f67'];
    shadow(c, 16);
    for (const s of [-1, 1]) {
      box(c, s * 3.9 - 3.1, -18, 6.2, 15, 2.2); ink(c, p.pants || '#3d4c6a');
      c.beginPath(); c.ellipse(s * 4.7, -2.4, 4.5, 3.6, 0, Math.PI, 0); c.lineTo(s * 4.7 + 4.7, 0); c.lineTo(s * 4.7 - 4.7, 0); c.closePath(); ink(c, p.boot || '#6c3a20');
    }
    c.translate(0, br * 0.5);
    if (p.back) p.back(c, t);
    if (p.L) limb(c, p.L, 5, p.sleeve || p.coat[2]);
    const body = () => { c.beginPath(); c.moveTo(-9.6, -36.4); c.quadraticCurveTo(0, -39.4, 9.6, -36.4); c.quadraticCurveTo(12.4, -30, hem, bot); c.quadraticCurveTo(0, bot + 3, -hem, bot); c.quadraticCurveTo(-12.4, -30, -9.6, -36.4); c.closePath(); };
    body(); c.fillStyle = lin(c, -12, -38, 12, bot, ...p.coat); c.fill();
    c.save(); body(); c.clip(); if (p.trim) p.trim(c, t); c.restore(); body(); c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke();
    if (p.L) { ell(c, p.L[4], p.L[5], 2.6, 2.6); ink(c, S[1], 1.1); }
    // head
    const hy = -46.5; c.save(); c.translate(0, hy); if (p.nod) c.rotate(p.nod(t));
    if (p.hairBack) p.hairBack(c, t);
    for (const s of [-1, 1]) { ell(c, s * 10, 1, 2.3, 2.5); ink(c, S[1], 1.1); }
    ell(c, 0, 0, 10.4, 10.2); ink(c, lin(c, -7, -9, 7, 10, ...S), 1.4);
    const bl = t % 4.6 < 0.13;
    for (const s of [-1, 1]) {
      if (p.closed || bl) { c.strokeStyle = '#3a2634'; c.lineWidth = 1.3; c.beginPath(); c.arc(s * 4, 0.4, 2.1, p.closed ? 0.15 * Math.PI : 0, p.closed ? 0.85 * Math.PI : Math.PI); c.stroke(); }
      else { ell(c, s * 4, 0.6, 1.8, 2.5); c.fillStyle = '#2a1e30'; c.fill(); ell(c, s * 4, 1.5, 1.25, 1.2); c.fillStyle = p.eye || '#7a5638'; c.fill(); ell(c, s * 4 - 0.6, -0.4, 0.75, 0.8); c.fillStyle = '#fff'; c.fill(); }
      c.strokeStyle = p.brow || '#5a3b2c'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(s * 6, -4 - (p.frown ? 0.8 : 0)); c.quadraticCurveTo(s * 4, -5.1, s * 2.1, -4.2 + (p.frown || 0)); c.stroke();
      c.fillStyle = 'rgba(240,120,110,0.28)'; ell(c, s * 6.4, 4, 2, 1.2); c.fill();
    }
    c.strokeStyle = '#8a3a34'; c.lineWidth = 1; c.beginPath(); c.arc(0, 4, 2, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
    if (p.hair) p.hair(c, t);
    if (p.hat) p.hat(c, t);
    c.restore();
    if (p.R) { limb(c, p.R, 5, p.sleeve || p.coat[1]); ell(c, p.R[4], p.R[5], 2.6, 2.6); ink(c, S[1], 1.1); }
    if (p.front) p.front(c, t);
  }

  // 阿檠, lamp keeper of the harbour: long oilskin, sou'wester, a hooked lantern pole
  const KEEPER = {
    coat: ['#5fa7a4', '#2f6e74', '#1b444f'], hem: 14, bot: -9, pants: '#3b3550', boot: '#c98a2c', eye: '#3f7f8a', brow: '#6a4a3a',
    L: [-9.5, -33, -14.5, -26, -11, -20], R: [9.6, -33, 15, -29, 15.5, -23],
    trim(c) { c.strokeStyle = 'rgba(255,220,130,0.9)'; c.lineWidth = 2; line(c, -15, -13, 15, -13); c.strokeStyle = 'rgba(10,30,40,0.5)'; c.lineWidth = 1; line(c, 0.5, -36, 0.5, -9); c.fillStyle = '#ffd76a'; for (const y of [-31, -25, -19]) { ell(c, 2.6, y, 1.1, 1.1); c.fill(); } c.fillStyle = '#c8503c'; c.fillRect(-12, -37.6, 24, 4.4); },
    hairBack(c) { c.beginPath(); c.moveTo(-10, -3); c.quadraticCurveTo(-14, 8, -9.5, 15); c.quadraticCurveTo(-5, 12, -5, 6); c.lineTo(5, 6); c.quadraticCurveTo(6, 11, 9, 13); c.quadraticCurveTo(13, 6, 10, -3); c.closePath(); ink(c, '#a65b38', 1.2); },
    hair(c) { c.beginPath(); c.moveTo(-10, -1); c.quadraticCurveTo(-9, -7, -2, -6); c.quadraticCurveTo(3, -2.6, 9.8, -1); c.quadraticCurveTo(11, -9, 0, -11); c.quadraticCurveTo(-11, -9, -10, -1); c.closePath(); ink(c, '#bd6c42', 1); },
    hat(c) { c.beginPath(); c.moveTo(-16, -3.6); c.quadraticCurveTo(-10, -8, -9.4, -9); c.quadraticCurveTo(-8, -18, 0, -18); c.quadraticCurveTo(8, -18, 9.4, -9); c.quadraticCurveTo(10, -8, 15, -5.6); c.quadraticCurveTo(0, -9.4, -16, -3.6); c.closePath(); ink(c, lin(c, -9, -18, 9, -4, '#ffd98a', '#e0a53c', '#a86c1c'), 1.4); c.strokeStyle = '#7a4a18'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-9.6, -9.4); c.quadraticCurveTo(0, -12.6, 9.6, -9.6); c.stroke(); },
    front(c, t) {
      c.strokeStyle = INK; c.lineWidth = 3.6; line(c, 15.5, 0, 15.5, -62); c.strokeStyle = '#9a7048'; c.lineWidth = 1.8; line(c, 15.5, 0, 15.5, -62);
      c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(15.5, -62); c.quadraticCurveTo(16, -70, 23, -67); c.lineTo(23, -62); c.stroke();
      ell(c, 15.5, -23, 2.6, 2.6); ink(c, '#efbb92', 1.1);
      const sw = Math.sin(t * 1.6) * 0.1; c.save(); c.translate(23, -62); c.rotate(sw); glow(c, 0, 7, 20, '255,214,120', 0.55 + 0.12 * Math.sin(t * 5)); box(c, -4.4, 1, 8.8, 12, 2.4); ink(c, lin(c, 0, 1, 0, 13, '#fffbe0', '#ffd05a'), 1.2); c.fillStyle = '#6a4a2a'; c.fillRect(-5, 0, 10, 2.4); c.fillRect(-5, 12, 10, 2.2); c.restore();
    },
  };

  // 鸢昔, thunder chaser: flight goggles, silver-teal braid, a folded box kite on her back
  const CHASER = {
    coat: ['#f08a6a', '#c04e52', '#7a2c48'], hem: 11.5, bot: -17, pants: '#2c3560', boot: '#e8e4f4', eye: '#5a8ad8', brow: '#5f8f98', frown: 0.8,
    L: [-9.6, -33, -15, -27, -9.6, -20], R: [9.6, -33, 15.6, -32, 14.6, -40],
    back(c, t) { // box kite: two square cells on four spars
      c.save(); c.translate(-9, -38); c.rotate(-0.5 + Math.sin(t * 1.3) * 0.03); for (const y of [-24, 0]) { box(c, -8, y, 16, 11, 1); ink(c, lin(c, -8, y, 8, y + 11, '#fff3c0', '#f2c24a'), 1.2); c.fillStyle = 'rgba(192,78,82,0.9)'; c.fillRect(-1.4, y + 0.8, 2.8, 9.4); } c.strokeStyle = '#4a3658'; c.lineWidth = 1.5; for (const x of [-8, 8]) line(c, x, -27, x, 14); c.restore();
    },
    trim(c) { c.fillStyle = '#ffe9b0'; c.fillRect(-13, -21, 26, 2); c.strokeStyle = 'rgba(70,20,50,0.55)'; c.lineWidth = 1; line(c, 0, -34, 0, -16); poly(c, [[-9, -40], [0, -31], [9, -40]]); c.fillStyle = '#f4ecff'; c.fill(); c.strokeStyle = '#3c2a5c'; c.lineWidth = 2.4; line(c, -10, -38, 11, -20); },
    hairBack(c, t) { const w = Math.sin(t * 1.8) * 2; limb(c, [8, 4, 15, 8 + w, 11 + w, 20], 4.6, '#a8dcd8'); c.fillStyle = '#f08a6a'; ell(c, 11 + w, 20, 2.4, 2); c.fill(); },
    hair(c) { c.beginPath(); c.moveTo(-10.6, 1); c.quadraticCurveTo(-13, -11, -2, -12.6); c.quadraticCurveTo(12, -13.6, 10.8, 1.5); c.quadraticCurveTo(8.6, -3, 7.4, -5); c.quadraticCurveTo(3, -2.6, 0.6, -6); c.quadraticCurveTo(-3, -2, -7, -3.4); c.quadraticCurveTo(-9.6, -2, -10.6, 1); c.closePath(); ink(c, lin(c, -10, -12, 10, 2, '#e4fbf6', '#a8dcd8', '#6aa6b0'), 1.2); },
    hat(c) { c.strokeStyle = '#4a3040'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-10.4, -6); c.quadraticCurveTo(0, -11, 10.4, -6); c.stroke(); for (const s of [-1, 1]) { ell(c, s * 4.2, -9, 3.9, 3.3); ink(c, lin(c, 0, -12, 0, -6, '#fff6c0', '#ff9a4a'), 1.4, '#3a2438'); c.fillStyle = 'rgba(255,255,255,0.85)'; ell(c, s * 4.2 - 1.2, -10.2, 1, 0.6, -0.4); c.fill(); } },
  };

  // 阿陌, surveyor: big canvas hat, a quiver of rolled maps, a pencil behind the ear, a brass compass
  const SURVEYOR = {
    skin: ['#f2c39a', '#cf9468', '#a36a45'], coat: ['#e9dcb4', '#bda56c', '#80683c'], hem: 12, bot: -14, pants: '#5b4a3a', boot: '#7a3f28', eye: '#6a4a24', brow: '#2f2430',
    L: [-9.6, -33, -14.6, -26, -8, -22], R: [9.6, -33, 14, -27, 8.6, -23],
    back(c) { c.save(); c.translate(9, -30); c.rotate(0.42); for (const [x, h, k] of [[-4, 24, '#fff6dc'], [1, 29, '#e8f2ea'], [5.4, 22, '#fbe6c8']]) { box(c, x - 2.6, -h, 5.2, h, 1.6); ink(c, k, 1.1); c.strokeStyle = '#b06a4a'; c.lineWidth = 1.2; line(c, x - 2.4, -h + 5, x + 2.4, -h + 5); } box(c, -8, -10, 17, 22, 3); ink(c, lin(c, -8, 0, 9, 0, '#a8653c', '#6c3a24'), 1.3); c.restore(); },
    trim(c) { c.fillStyle = 'rgba(90,70,40,0.45)'; box(c, -9, -25, 7, 6, 1); c.fill(); box(c, 2.4, -25, 7, 6, 1); c.fill(); c.strokeStyle = '#2f8a86'; c.lineWidth = 4; line(c, -8, -37, 0, -33, 8, -37); },
    hair(c) { c.beginPath(); c.moveTo(-10.4, 4); c.quadraticCurveTo(-12, -6, -7, -7); c.lineTo(8, -7); c.quadraticCurveTo(12, -5, 10.4, 4); c.quadraticCurveTo(9, 0, 8, -3); c.quadraticCurveTo(2, -4.6, -2, -3); c.quadraticCurveTo(-6, -2.6, -8.4, -3); c.closePath(); ink(c, '#3a2c3c', 1); c.strokeStyle = '#ffb347'; c.lineWidth = 2; line(c, 8, -1, 14, -5); c.strokeStyle = '#3a2430'; c.lineWidth = 1.4; line(c, 14, -5, 15.4, -6); },
    hat(c) { ell(c, 0, -6.4, 18, 4.8, -0.05); ink(c, lin(c, 0, -11, 0, -2, '#f8efcf', '#cdb27a'), 1.4); c.beginPath(); c.moveTo(-9, -7.4); c.quadraticCurveTo(-9, -18, 0, -17.4); c.quadraticCurveTo(9.4, -18, 9, -7.8); c.quadraticCurveTo(0, -4.6, -9, -7.4); c.closePath(); ink(c, lin(c, -8, -17, 8, -6, '#fff8de', '#d9c088'), 1.3); c.strokeStyle = '#2f8a86'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-8.6, -9); c.quadraticCurveTo(0, -6.2, 8.8, -9.2); c.stroke(); },
    front(c, t) { ell(c, 0.4, -21, 6.4, 5.2); ink(c, lin(c, -6, -26, 6, -16, '#ffe9a0', '#c98a2c'), 1.3); ell(c, 0.4, -21.4, 4.4, 3.5); c.fillStyle = '#fbfaf0'; c.fill(); const a = Math.sin(t * 1.1) * 0.7 + Math.sin(t * 3.7) * 0.12; c.strokeStyle = '#c8402c'; c.lineWidth = 1.3; line(c, 0.4, -21.4, 0.4 + Math.sin(a) * 3.6, -21.4 - Math.cos(a) * 2.8); c.strokeStyle = '#3a4a6a'; line(c, 0.4, -21.4, 0.4 - Math.sin(a) * 3, -21.4 + Math.cos(a) * 2.4); },
  };

  // 阿谷, listener of the walls: strata-striped shawl, a long clay ear horn, eyes always closed
  const LISTENER = {
    skin: ['#e8b48c', '#bf8460', '#8f5a42'], coat: ['#8a5a6a', '#6a4058', '#43283e'], hem: 14.5, bot: -7, pants: '#43283e', boot: '#3c2a34', closed: true, brow: '#e6e0ea', nod: (t) => 0.1 + Math.sin(t * 0.9) * 0.035,
    L: [-9.6, -31, -15, -24, -11.5, -17], R: [9.4, -32, 17, -33, 14.6, -44],
    back(c) { c.strokeStyle = INK; c.lineWidth = 3.4; line(c, -13, 0, -12, -26); c.strokeStyle = '#8a6a4a'; c.lineWidth = 1.7; line(c, -13, 0, -12, -26); },
    trim(c) { ['#e8c08a', '#c9784a', '#f0dcb4', '#9a4a3c', '#d9a05c'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.moveTo(-15, -38 + i * 4); c.quadraticCurveTo(0, -32 + i * 4.6, 15, -38 + i * 4); c.lineTo(15, -34 + i * 4); c.quadraticCurveTo(0, -27.4 + i * 4.6, -15, -34 + i * 4); c.closePath(); c.fill(); }); },
    hairBack(c) { ell(c, -3, -11.6, 6, 5); ink(c, lin(c, -8, -16, 3, -7, '#ffffff', '#c6c0d4'), 1.2); c.strokeStyle = '#c9784a'; c.lineWidth = 1.7; line(c, -11, -15, 4, -9.6); },
    hair(c) { c.beginPath(); c.moveTo(-10.8, 3); c.quadraticCurveTo(-13, -10, 0, -11.4); c.quadraticCurveTo(13, -10, 10.8, 3); c.quadraticCurveTo(9, -4.4, 0, -6.4); c.quadraticCurveTo(-9, -4.4, -10.8, 3); c.closePath(); ink(c, lin(c, 0, -11, 0, 3, '#ffffff', '#cfc8dc'), 1.1); c.strokeStyle = 'rgba(110,60,50,0.55)'; c.lineWidth = 0.8; for (const s of [-1, 1]) { line(c, s * 7, 1.4, s * 9, 0.6); line(c, s * 3, 6.6, s * 4.4, 5.2); } },
    front(c, t) { c.save(); c.translate(11, -45); c.rotate(-0.32 + Math.sin(t * 0.9) * 0.04); c.beginPath(); c.moveTo(-1, -1.6); c.quadraticCurveTo(12, -3, 21, -11); c.lineTo(24, 8); c.quadraticCurveTo(12, 3, -1, 1.8); c.closePath(); ink(c, lin(c, 0, -8, 0, 8, '#f0b888', '#b8683c', '#7a3c28'), 1.4); ell(c, 22.6, -1.6, 3, 9.8, -0.15); ink(c, '#4a2430', 1.4); c.strokeStyle = '#fff0c8'; c.lineWidth = 1; for (const x of [6, 10, 14]) line(c, x, -3 - (x - 6) * 0.35, x + 0.6, 2.4 + (x - 6) * 0.12); c.restore(); },
  };
  const human = (x, y, P) => draw(x, y, (c, t) => person(c, t + x * 0.01, P));

  // ---------- things ----------
  const lampArt = (x, y, lit) => draw(x, y, (c, t) => {
    shadow(c, 13); if (lit) { glow(c, 0, -40, 46, '255,214,120', 0.5 + 0.08 * Math.sin(t * 4 + x)); c.fillStyle = 'rgba(255,220,140,0.16)'; ell(c, 0, 2, 44, 11); c.fill(); }
    poly(c, [[-10, 0], [-6, -7], [6, -7], [10, 0]]); ink(c, lin(c, -9, 0, 9, 0, '#8d8ab4', '#4a4670')); box(c, -2.4, -31, 4.8, 25, 1); ink(c, lin(c, -3, 0, 3, 0, '#d9a066', '#7d4a34')); c.strokeStyle = '#ffd98a'; c.lineWidth = 1; for (const q of [-12, -18, -24]) line(c, -2.4, q, 2.4, q - 1.4);
    ell(c, 0, -40, 9.4, 10.4); ink(c, lit ? lin(c, 0, -50, 0, -30, '#fffdf0', '#ffd66a') : lin(c, 0, -50, 0, -30, '#9aa3c8', '#464a74')); c.strokeStyle = 'rgba(40,30,60,0.7)'; c.lineWidth = 1.2; line(c, -5, -48, -5, -32); line(c, 5, -48, 5, -32);
    c.fillStyle = 'rgba(255,255,255,0.75)'; ell(c, -4, -44, 1.6, 3.2, 0.3); c.fill(); poly(c, [[-9, -49], [0, -57], [9, -49]]); ink(c, lin(c, -9, 0, 9, 0, '#d9a066', '#7d4a34')); box(c, -7, -32, 14, 3, 1); ink(c, '#7d4a34', 1.1);
  });
  const coilArt = (x, y, on) => draw(x, y, (c, t) => {
    shadow(c, 18); box(c, -15, -9, 30, 10, 3); ink(c, lin(c, 0, -9, 0, 1, '#7f7ba8', '#454168')); box(c, -5, -44, 10, 36, 3); ink(c, '#4d4870');
    for (let i = 0; i < 6; i++) { ell(c, 0, -12 - i * 5.4, 11 - i * 0.7, 3.4); ink(c, lin(c, -11, 0, 11, 0, '#ffcf8a', '#c97a3c', '#7a3f28'), 1.1); }
    const k = on ? 1 : 0.35; glow(c, 0, -50, on ? 34 : 18, '190,220,255', 0.65 * k); ell(c, 0, -49, 6.4, 6.4); ink(c, lin(c, -5, -55, 5, -43, '#ffffff', '#9fd0ff', '#5f7ae0'));
    if (on) { c.strokeStyle = '#fdf6b8'; c.lineWidth = 1.6; for (let i = 0; i < 3; i++) { const a = Math.floor(t * 9 + i * 3) * 2.4; c.beginPath(); c.moveTo(0, -49); c.lineTo(Math.cos(a) * 10, -49 + Math.sin(a) * 8); c.lineTo(Math.cos(a + 0.5) * 19, -49 + Math.sin(a + 0.4) * 15); c.stroke(); } }
  });
  // 迟归号: a small patched cloud skiff, moored and hovering
  const skiffArt = (x, y, eel) => draw(x, y, (c, t) => {
    const b = Math.sin(t * 1.2) * 2.4; c.fillStyle = 'rgba(8,10,30,0.32)'; ell(c, 0, 2, 54, 9); c.fill(); c.strokeStyle = '#c9a878'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-46, -20 + b); c.quadraticCurveTo(-58, -4, -62, 4); c.stroke(); box(c, -66, -1, 8, 7, 1.4); ink(c, '#6b6894', 1.2);
    c.translate(0, b);
    c.strokeStyle = '#6a5a70'; c.lineWidth = 1.2; for (const q of [-34, -12, 12, 34]) line(c, q, -28, q * 0.86, -62);
    c.beginPath(); c.moveTo(-54, -78); c.bezierCurveTo(-46, -100, 34, -104, 54, -80); c.bezierCurveTo(40, -58, -38, -54, -54, -78); c.closePath(); ink(c, lin(c, 0, -100, 0, -58, '#fbe8c4', '#dca87a', '#8f5a5c'), 1.6);
    c.save(); c.clip(); c.fillStyle = 'rgba(47,110,116,0.85)'; for (const q of [-30, 6]) { c.beginPath(); c.ellipse(q, -80, 7, 26, 0.06, 0, TAU); c.fill(); } c.fillStyle = 'rgba(255,255,255,0.25)'; ell(c, -4, -94, 38, 5, -0.04); c.fill(); c.restore();
    box(c, 24, -84, 13, 11, 1.5); ink(c, '#e8d8a8', 1); c.strokeStyle = '#9a5a44'; c.lineWidth = 1; for (let i = 0; i < 4; i++) line(c, 25 + i * 3.4, -86, 25 + i * 3.4, -83);
    c.strokeStyle = INK; c.lineWidth = 2; line(c, -52, -78, -62, -78); box(c, -72, -88, 11, 20, 2); ink(c, lin(c, 0, -88, 0, -68, '#e8705a', '#a83c38'), 1.3); c.strokeStyle = '#ffd98a'; c.lineWidth = 1; line(c, -71, -81, -62, -81); line(c, -71, -75, -62, -75);
    c.beginPath(); c.moveTo(-46, -30); c.lineTo(48, -30); c.quadraticCurveTo(46, -8, 20, -5); c.lineTo(-24, -5); c.quadraticCurveTo(-44, -8, -46, -30); c.closePath(); ink(c, lin(c, 0, -30, 0, -4, '#b9784c', '#7d4a34', '#4a2c34'), 1.6); c.strokeStyle = 'rgba(40,20,30,0.45)'; c.lineWidth = 1; line(c, -44, -21, 46, -21); line(c, -38, -13, 40, -13);
    box(c, -22, -19, 12, 9, 1); ink(c, '#d9b27a', 1); c.fillStyle = '#4a2c34'; for (const [u, v] of [[-20.6, -17.6], [-11.6, -17.6], [-20.6, -11.6], [-11.6, -11.6]]) { ell(c, u, v, 0.8, 0.8); c.fill(); }
    box(c, -48, -34, 98, 5, 2); ink(c, '#e0b070', 1.2); c.fillStyle = '#fff1c8'; c.font = `700 8px ${FONT}`; c.textAlign = 'center'; c.fillText('迟 归', 14, -13);
    glow(c, 44, -46, 26, '255,214,120', eel ? 0.75 : 0.4); c.strokeStyle = INK; c.lineWidth = 1.6; line(c, 44, -33, 44, -40); box(c, 39, -52, 10, 12, 3); ink(c, lin(c, 0, -52, 0, -40, '#fffdf0', '#ffd05a'), 1.2);
    if (eel) { G.drawCreature(c, eel, 14, -26, 38, { flip: true, t, lum: 1, noShadow: true }); c.beginPath(); c.moveTo(-20, -30); c.lineTo(38, -30); c.lineTo(38, -24); c.lineTo(-20, -24); c.closePath(); c.fillStyle = '#b06e46'; c.fill(); box(c, -48, -34, 98, 5, 2); ink(c, '#e0b070', 1.2); }
  });
  // 记云机 嘀卡: a waist-high weather recorder with two reels, a dial for a face and four short feet
  const recorderArt = (x, y, awake) => draw(x, y, (c, t) => {
    shadow(c, 25); const tilt = awake ? Math.sin(t * 2.2) * 0.02 : 0.05; c.rotate(tilt);
    for (const q of [-17, -7, 7, 17]) { box(c, q - 3, -7, 6, 8, 2); ink(c, '#5a4a6a', 1.1); }
    box(c, -22, -58, 44, 52, 7); ink(c, lin(c, -22, -58, 22, -6, '#9ad0c4', '#4f8f92', '#2b5468'), 1.6); c.fillStyle = 'rgba(255,255,255,0.22)'; box(c, -19, -55, 6, 44, 3); c.fill(); c.fillStyle = 'rgba(170,84,50,0.6)'; for (const [u, v, r] of [[17, -11, 4], [-17, -12, 3], [14, -52, 2.6]]) { ell(c, u, v, r, r * 0.7); c.fill(); }
    for (const s of [-1, 1]) { c.save(); c.translate(s * 12, -62); c.rotate(awake ? t * 1.6 : 0.4); ell(c, 0, 0, 10, 10); ink(c, lin(c, -8, -8, 8, 8, '#f0d8a0', '#a86c3c'), 1.4); for (let i = 0; i < 3; i++) { ell(c, Math.cos(i * 2.09) * 5, Math.sin(i * 2.09) * 5, 2.3, 2.3); c.fillStyle = '#3b2c48'; c.fill(); } ell(c, 0, 0, 1.7, 1.7); c.fillStyle = '#fff3c0'; c.fill(); c.restore(); } c.strokeStyle = '#3b2c48'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-12, -52); c.quadraticCurveTo(0, -48, 12, -52); c.stroke();
    ell(c, 0, -35, 13, 12); ink(c, lin(c, 0, -47, 0, -23, '#fffbe8', '#e0d0a0'), 1.5); c.fillStyle = '#3b2c48'; if (awake) { const bl = t % 3.4 < 0.12 ? 0.3 : 2.4; for (const s of [-1, 1]) { ell(c, s * 5, -36, 1.8, bl); c.fill(); } } else { c.strokeStyle = '#3b2c48'; c.lineWidth = 1.4; for (const s of [-1, 1]) line(c, s * 5 - 2.4, -35, s * 5 + 2.4, -35); }
    c.strokeStyle = '#c8402c'; c.lineWidth = 1.3; const a = awake ? Math.sin(t * 2.7) * 0.8 : -1.1; line(c, 0, -28, Math.sin(a) * 8, -28 - Math.cos(a) * 5.6);
    box(c, -12, -20, 24, 5, 1.5); ink(c, '#2a2038', 1.1); c.beginPath(); c.moveTo(-9, -18); c.lineTo(9, -18); c.lineTo(10, -5); c.quadraticCurveTo(4, -9, 0, -5); c.quadraticCurveTo(-5, -1, -10, -5); c.closePath(); ink(c, '#fffaf0', 1); c.strokeStyle = '#5f7ae0'; c.lineWidth = 0.9; c.beginPath(); for (let i = -7; i <= 7; i++) c.lineTo(i, -12 + Math.sin(i * 1.7 + (awake ? t * 3 : 0)) * (awake ? 2.4 : 0.6)); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 1.6; line(c, 20, -56, 27, -78); ell(c, 27, -79, 2.6, 2.6); ink(c, awake && t % 1.6 < 0.8 ? '#ff8a5c' : '#8a5a5c', 1.1);
  });
  const fluffArt = (x, y) => draw(x, y, (c, t) => {
    c.fillStyle = 'rgba(8,10,30,0.25)'; ell(c, 0, 0, 9, 2.6); c.fill(); c.translate(Math.sin(t * 0.9 + x) * 5, -20 + Math.sin(t * 1.7 + x) * 4); glow(c, 0, 0, 22, '255,240,160', 0.5); c.strokeStyle = '#fff9d8'; c.lineWidth = 1.3; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + Math.sin(t + i) * 0.1, r = 9 + (i % 3) * 2; line(c, Math.cos(a) * 3, Math.sin(a) * 3, Math.cos(a) * r, Math.sin(a) * r); } ell(c, 0, 0, 6.4, 6); ink(c, lin(c, 0, -6, 0, 6, '#ffffff', '#ffe9a0'), 0.9, '#a88a3a'); if ((t * 1.3 + x) % 1 < 0.2) { c.strokeStyle = '#9fd0ff'; c.lineWidth = 1.4; line(c, 8, -8, 12, -11, 11, -15, 16, -18); }
  });
  const reedArt = (x, y) => draw(x, y, (c, t) => { c.save(); c.translate(-26, -2); c.rotate(-0.3); box(c, -9, -4, 18, 5, 1.4); ink(c, lin(c, 0, -4, 0, 1, '#ffe9a0', '#c98a2c'), 1.1); c.restore(); if (t % 2 < 0.5) glow(c, -26, -4, 12, '255,240,170', 0.8); G.drawCreature(c, 'bolt_3a', 4, 0, 62, { flip: false, t: t * 0.4 }); c.fillStyle = '#e8f4ff'; c.font = `700 12px ${FONT}`; for (let i = 0; i < 2; i++) { const k = (t * 0.4 + i * 0.5) % 1; c.globalAlpha = 1 - k; c.fillText('z', 22 + k * 12, -48 - k * 20); } });
  const slatesArt = (x, y) => draw(x, y, (c) => { shadow(c, 32); [[-20, 27, -0.1, '#d9a07a'], [2, 36, 0.03, '#a86a78'], [22, 23, 0.14, '#e6c08a']].forEach(([q, h, a, k]) => { c.save(); c.translate(q, 0); c.rotate(a); poly(c, [[-10, 0], [-8, -h], [4, -h - 4], [10, -h + 3], [9, 0]]); ink(c, lin(c, -9, -h, 9, 0, '#f6dcc0', k, '#5c3040')); c.strokeStyle = 'rgba(60,24,40,0.45)'; c.lineWidth = 1; for (let i = 6; i < h - 2; i += 6) line(c, -8, -i, 8.4, -i - 1.6); c.restore(); }); });
  const ringArt = (x, y, on) => draw(x, y, (c, t) => { c.strokeStyle = on ? '#fff3a8' : 'rgba(210,220,255,0.75)'; c.lineWidth = 2; ell(c, 0, 0, 40, 13); c.stroke(); c.lineWidth = 1; ell(c, 0, 0, 33, 10); c.stroke(); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i / 7) * TAU, lit = on && i < on; ell(c, Math.cos(a) * 36.5, Math.sin(a) * 11.6, 3.2, 2); ink(c, lit ? '#ffe27a' : '#6f6c9c', 1); if (lit) glow(c, Math.cos(a) * 36.5, Math.sin(a) * 11.6, 12, '255,230,130', 0.7); } });
  // 滚鳞团 rolled up: a ball of sandstone scales with a turquoise glint at the tail tip
  const ballArt = (x, y, r, glint) => draw(x, y, (c, t) => {
    shadow(c, r * 1.05); const wob = glint ? Math.sin(t * 9) * 0.06 * (t % 3 < 0.6 ? 1 : 0) : 0; c.translate(0, -r + 2); c.rotate(wob); ell(c, 0, 0, r, r * 0.94); ink(c, lin(c, -r * 0.6, -r, r * 0.6, r, '#f2d69c', '#c99a58', '#7a5230'), 1.5);
    c.save(); ell(c, 0, 0, r - 0.6, r * 0.94 - 0.6); c.clip(); c.strokeStyle = 'rgba(84,50,30,0.6)'; c.lineWidth = 1.2; for (let j = -2; j <= 3; j++) for (let i = -3; i <= 3; i++) { c.beginPath(); c.arc((i + (j & 1 ? 0.5 : 0)) * r * 0.5, j * r * 0.36, r * 0.27, 0.05 * Math.PI, 0.95 * Math.PI); c.stroke(); } c.restore();
    if (glint) { const k = Math.max(0, Math.sin((t % 3) / 0.9 * Math.PI)) * (t % 3 < 0.9 ? 1 : 0); ell(c, r * 0.62, r * 0.56, 3, 2.2, 0.5); ink(c, '#4fd0c8', 1); glow(c, r * 0.62, r * 0.56, 8 + k * 16, '110,240,225', 0.35 + k * 0.6); }
  });
  const plainStone = (x, y, r) => draw(x, y, (c) => { shadow(c, r * 1.05); ell(c, 0, -r + 2, r, r * 0.92); ink(c, lin(c, -r * 0.6, -r * 2, r * 0.6, 0, '#ecc79a', '#b37753', '#6c3f34'), 1.5); c.strokeStyle = 'rgba(80,40,34,0.5)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-r * 0.8, -r * 1.1); c.quadraticCurveTo(0, -r * 0.8, r * 0.9, -r * 1.2); c.moveTo(-r * 0.7, -r * 0.6); c.quadraticCurveTo(0, -r * 0.3, r * 0.75, -r * 0.7); c.stroke(); });
  const studArt = (x, y) => draw(x, y, (c, t) => { ell(c, 0, 0, 9, 3.6); ink(c, '#5c4334', 1); poly(c, [[-5, 0], [-3.6, -9], [3.6, -9], [5, 0]]); ink(c, lin(c, -5, 0, 5, 0, '#ffe9a0', '#b87a2c'), 1.1); ell(c, 0, -9.6, 5.4, 2.4); ink(c, '#ffd76a', 1.1); if (t % 2.2 < 0.4) glow(c, 0, -10, 13, '255,236,160', 0.9); });
  const slabArt = (x, y, done) => draw(x, y, (c, t) => {
    shadow(c, 24); poly(c, [[-20, 1], [-17, -34], [-6, -41], [13, -37], [20, -20], [18, 1]]); ink(c, lin(c, -18, -40, 18, 0, '#f0cfa6', '#b57a5c', '#6a3e48'), 1.6); c.strokeStyle = 'rgba(70,30,44,0.35)'; c.lineWidth = 1.4; line(c, -17, -11, 19, -15); line(c, -17, -24, 18, -27);
    const k = done ? 0.45 : 0.75 + 0.25 * Math.sin(t * 2.4 + x); c.strokeStyle = done ? 'rgba(80,40,50,0.8)' : `rgba(120,246,232,${k})`; c.lineWidth = 1.7; if (!done) glow(c, 0, -20, 28, '110,240,225', 0.28 * k); c.beginPath(); for (let i = 0; i < 26; i++) { const a = i * 0.5, r = 1 + i * 0.36; c.lineTo(-3 + Math.cos(a) * r, -21 + Math.sin(a) * r * 0.9); } c.stroke(); for (let i = 0; i < 3; i++) line(c, 11, -29 + i * 6, 15.5, -29.6 + i * 6);
  });
  const wellArt = (x, y, ready) => draw(x, y, (c, t) => {
    ell(c, 0, 0, 42, 15); ink(c, lin(c, 0, -15, 0, 15, '#d8b08a', '#7a4c4c'), 1.6); ell(c, 0, 0, 33, 11); ink(c, '#140a22', 1.4); c.strokeStyle = 'rgba(70,30,44,0.6)'; c.lineWidth = 1.2; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; line(c, Math.cos(a) * 33, Math.sin(a) * 11, Math.cos(a) * 42, Math.sin(a) * 15); }
    ['#e8c08a', '#c9784a', '#a86a78', '#6a4a8c', '#4a5ab0', '#3f9aa8'].forEach((k, i) => { c.globalAlpha = 0.75 - i * 0.06; c.strokeStyle = k; c.lineWidth = 1.5; ell(c, 0, 1 + i * 1.1, 31 - i * 4.4, 9.6 - i * 1.3); c.stroke(); }); c.globalAlpha = 1;
    if (ready) { glow(c, 0, 2, 34, '120,240,228', 0.4 + 0.15 * Math.sin(t * 2)); for (let i = 0; i < 2; i++) { const k = (t * 0.45 + i * 0.5) % 1; c.globalAlpha = (1 - k) * 0.8; c.strokeStyle = '#a8fff0'; c.lineWidth = 1.6; ell(c, 0, -k * 34, 12 + k * 20, 4 + k * 7); c.stroke(); } c.globalAlpha = 1; }
  });
  function mapIcon(x) { x.save(); x.lineJoin = 'round'; box(x, 4, 7, 24, 19, 2); ink(x, lin(x, 4, 7, 28, 26, '#fff8de', '#dcc48a'), 1.4); x.strokeStyle = '#b06a4a'; x.lineWidth = 1.4; x.setLineDash([2.4, 1.8]); x.beginPath(); x.moveTo(8, 21); x.quadraticCurveTo(13, 11, 17, 17); x.quadraticCurveTo(20, 21, 24, 12); x.stroke(); x.setLineDash([]); ell(x, 24, 12, 2.2, 2.2); x.fillStyle = '#2fb8ae'; x.fill(); x.restore(); }
  function pendantIcon(x) { x.save(); x.strokeStyle = '#c9a878'; x.lineWidth = 1.6; x.beginPath(); x.arc(16, 9, 9, 0.15 * Math.PI, 0.85 * Math.PI, true); x.stroke(); poly(x, [[16, 10], [21, 18], [16, 30], [11, 18]]); ink(x, lin(x, 11, 10, 21, 30, '#fffbe0', '#ffcf5a', '#b8742c'), 1.4); ell(x, 16, 18, 2.3, 2.3); x.fillStyle = '#5f7ae0'; x.fill(); x.restore(); }

  // =====================================================================
  // v1 · 第一百零九盏灯  (霆云星 · 避雷港)
  // =====================================================================
  const LAMPS = [[235, 478], [480, 480], [695, 462]], COIL = [820, 398], DASH = 10;
  let dash = null; // { t0, n } while the spark is alive
  const litCount = () => (at('v1') >= 2 ? 3 : dash ? dash.n : 0);
  const SIGNAL = [['101', '「 还 在 」'], ['0110', '「 看见灯了 」'], ['10100', '「 接我们下去 」']]; // 0 short, 1 long

  function talkKeeper() {
    const s = at('v1'), N = '守灯人 阿檠';
    if (s === 0) {
      say(['你从船上下来的时候，数过港里的灯吗？', '一百零八盏。可灯册上写的是一百零九。', '最后那盏挂在「迟归号」船头。十九天前它上云去修中继站，说好三天回来。', '灯亮着，船才认得路。偏偏今晚一道雷下来，近地的三盏航灯全灭了。',
        '那边的聚雷桩能取一点电火，可它离了桩子只活十秒。我腿脚慢，跑不完三盏。', '你替我跑一趟。从最西边那盏点起，风是从东边来的，倒着点会被吹灭。'], N, () => { step('v1', 1); G.ui.toast('去右边的聚雷桩取电火，由西向东点亮三盏航灯', 3600); });
    } else if (s === 1) say(['电火只活十秒。先别管近的，直奔最西边那盏，回头再点中间和东边。', '灭了就再取。桩子里的雷，今晚管够。'], N);
    else if (s === 2) say(['等等。……你看灯。', '我没碰它。三盏灯自己在闪，有人在云上借着雷给我们打灯语。', '港里的老规矩：对面闪什么，就照样回什么。回对了，他们才知道底下有人。'], N, signalGame);
    else if (s === 3) say(['缆绳绷直了。船就在那儿。', '……你先上去看看吧。我在这儿，把灯举着。'], N);
    else if (s === 4) say(['给我吧。', { s: '航行日志', t: '「中继站的主灯坏了，我们五个留下修，人都好。船先自己回去报平安。」' }, { s: '航行日志', t: '「噼啪鳗不肯下船。它说灯归它管。大概是这个意思。　——舵手 阿桅」' },
      '阿桅是我弟弟。十九天，写了两行字。', '……人都好。那就好。', '那只小的，是一路拿自己的电养着船头那盏灯回来的。它快空了。', '蓄电矿它能吃。给它两块吧，港里、回廊里地上都有。'], N, () => step('v1', 5));
    else if (s === 5) say(['两块蓄电矿。别直接塞，放在灯底下，它自己会过来。'], N);
    else say([G.pick(['一百零九。今晚也齐了。', '阿桅又回了灯语。这回长一点，他说中继站的饭很难吃。', '你带着的那盏别弄丢了。它不归册子管，归你管。'])], N);
  }
  function takeSpark() {
    if (at('v1') !== 1) { say([at('v1') > 1 ? '桩子低低地嗡着。今晚的灯都亮了，它可以歇一歇。' : '铜线圈里关着一道雷。没人指点，还是别碰。']); return; }
    dash = { t0: G.t, n: 0 }; snd('zap'); sfx('buff'); G.fx.text(COIL[0], COIL[1] - 70, '先去最西边！', '#ffe27a');
  }
  function lightLamp(i) {
    if (at('v1') !== 1) { say([at('v1') > 1 ? '灯罩暖暖的，罩子里有很轻的噼啪声。' : '灯罩是凉的。灯座上刻着编号，字被摸得很光滑。']); return; }
    if (!dash) { G.ui.toast(i < litCount() ? '这盏已经亮了' : '手里没有电火，先去右边的聚雷桩取'); return; }
    if (i < dash.n) return;
    if (i > dash.n) { G.ui.toast(dash.n ? '风会吹灭它，按顺序往东点' : '先点最西边那盏'); return; }
    dash.n++; snd('note', i); G.fx.burst(LAMPS[i][0], LAMPS[i][1] - 40, '#ffe27a', 14);
    if (dash.n === 3) { const left = Math.max(0, DASH - (G.t - dash.t0)); dash = null; step('v1', 2); sfx('levelup'); G.ui.toast(`三盏航灯都亮了，还剩 ${left.toFixed(1)} 秒`, 2600); }
  }
  // watch the lamp, answer with the same long and short flashes
  function signalGame() {
    const q = tale('v1'); let timers = [], input = '', busy = false, modal = null;
    const D = (css, txt) => { const e = document.createElement('div'); e.style.cssText = css; if (txt != null) e.textContent = txt; return e; };
    const lamp = D('width:84px;height:84px;margin:6px auto 12px;border-radius:50%;border:4px solid #7d4a34;background:#2c2c50;transition:background .08s,box-shadow .08s');
    const note = D('text-align:center;min-height:24px;font-size:15px;color:#fff3c4'), typed = D('text-align:center;min-height:30px;font-size:22px;letter-spacing:8px;color:#9fe9d8'), row = D('display:flex;gap:12px;justify-content:center;margin-top:8px');
    const later = (fn, ms) => timers.push(setTimeout(fn, ms)), lit = (on) => { lamp.style.background = on ? '#ffe9a0' : '#2c2c50'; lamp.style.boxShadow = on ? '0 0 34px 10px rgba(255,220,130,.7)' : 'none'; };
    const flash = (k) => { lit(true); snd('note', k ? 0 : 2); later(() => lit(false), k ? 640 : 190); };
    const cur = () => SIGNAL[q.r || 0];
    function play() { timers.forEach(clearTimeout); timers = []; input = ''; typed.textContent = ''; busy = true; lit(false); note.textContent = '看灯……'; let d = 500; for (const ch of cur()[0]) { const k = +ch; later(() => flash(k), d); d += (k ? 640 : 190) + 330; } later(() => { busy = false; note.textContent = '照样回给他们'; }, d); }
    function press(k) {
      if (busy) return; flash(k); input += k; typed.textContent += k ? '━' : '•'; const want = cur()[0];
      if (input.length < want.length) return; busy = true;
      if (input !== want) { later(() => { sfx('error'); note.textContent = '不对。云那边停了一下，又闪了一遍。'; }, 500); later(play, 1700); return; }
      const msg = cur()[1]; q.r = (q.r || 0) + 1; G.save(); later(() => { sfx('coin'); note.textContent = '灯语的意思是' + msg; }, 700);
      later(() => { if (q.r >= SIGNAL.length) { modal.close(); landed(); } else play(); }, 2500);
    }
    const B = (txt, fn, cls) => { const b = document.createElement('button'); b.className = 'btn ' + (cls || ''); b.textContent = txt; b.addEventListener('click', fn); return b; };
    row.append(B('短 •', () => press(0), 'primary'), B('长 ━', () => press(1), 'primary'), B('再看一遍', () => { if (!busy) play(); }));
    const body = document.createElement('div'); body.append(D('text-align:center;font-size:13px;opacity:.8', '看清灯闪的长短，再按同样的顺序回灯。'), lamp, note, typed, row);
    if ((q.r || 0) >= SIGNAL.length) { landed(); return; }
    modal = G.ui.modal({ title: '云上的灯语', body, compact: true, onClose: () => { timers.forEach(clearTimeout); } }); play();
  }
  function landed() {
    step('v1', 3); snd('wind'); sfx('warp');
    say(['云层里亮起一粒很小的光。它晃了晃，朝三盏航灯落下来。', { s: '守灯人 阿檠', t: '一百零九。' }, { s: '守灯人 阿檠', t: '……是「迟归号」。它自己认得路。' }], '');
  }
  function boardSkiff() {
    const s = at('v1'), sp = stage('bolt_2a', 24);
    if (s === 3) say(['舱里没有人。杯子扣着，毯子叠得很整齐。', '船头的灯亮着。一只瘦瘦的星灵盘在灯座上，用自己的电一下一下地喂它。', '它看见你，没有躲，只是把灯抱得更紧了一点。', '灯座下压着一本航行日志。带给阿檠看看吧。'], '迟归号', () => { step('v1', 4); });
    else if (s === 4) say(['它盘在灯上，眼睛半闭着。先把日志带给阿檠吧。'], '迟归号');
    else if (s === 5) {
      const n = G.itemCount('ore_bolt'); if (n < 2) { say([`它闻了闻你的手，又把头埋了回去。（需要蓄电矿 ×2，现在有 ${n} 块）`], '迟归号'); return; }
      say(['你把两块蓄电矿放在灯底下。', '它犹豫了很久，松开灯，凑过来咬了一口。鳞片从尾巴尖开始，一片一片亮了起来。', { s: '守灯人 阿檠', t: '十九天都吃灯光，把自己也吃成一盏灯了。' }, { s: '守灯人 阿檠', t: '港里的灯有我看着。它这盏会走，得跟着会走的人。' }, '它绕到你的手腕上，暖的。'], '迟归号', () => {
        G.addItem('ore_bolt', -2); const m = G.makeMon(sp, 24); m.lum = 1; m.iv = Math.max(m.iv, 27); m.nick = '一〇九'; m.hp = G.statsOf(m).hp; const where = G.addMon(m);
        sfx('catch'); step('v1', 6); say([`辉光·${G.SPECIES[sp].name}「一〇九」加入了你们！` + (where === 'box' ? '（队伍已满，它在研究室等你）' : '')], '');
      });
    } else say(['船舱收拾得干干净净，等着下一次出发。', '船头那盏灯还亮着，这回接的是港里的电。'], '迟归号');
  }

  // =====================================================================
  // v2 · 云上第一句话  (霆云星 → 嶙峋星 → 塔顶)
  // =====================================================================
  const FLUFF = { volta_1: [[185, 522], [612, 506], [852, 505]], volta_2: [[362, 440], [575, 462], [900, 520]] }, NEED = 5;
  const parts = () => { const q = tale('v2'); return { f: (q.f || []).length >= NEED, reed: !!q.reed, stone: !!q.stone }; };
  const partCount = () => { const p = parts(); return p.f + p.reed + p.stone; };
  function gotPart() { sync(); if (partCount() === 3) G.ui.toast('零件齐了，回积云回廊找嘀卡', 3000); }
  function talkRecorder() {
    const q = tale('v2'), s = q.s, N = '记云机 嘀卡';
    if (s === 0) say(['嘀。第二万两千二百六十八天。云量十成。无人来访。', '更正。有人来访。', '我是记云机。云说过的每一句话都在我肚子里，一天一卷，从没漏过。', '可是第一卷放不出来了。那天录的不是云，是一个人。我忘了那是谁的声音。',
      '忘记，对我来说是故障。请协助维修。', '需要三样零件。静电绒五团，它们打雷后飘在这里和避雷港；铜簧一片，应该滚到塔顶去了。', '还有一片会记住声音的石头。这颗星球上没有石头。据说下一颗星球上，除了石头什么都没有。'], N, () => step('v2', 1));
    else if (s === 1) {
      const p = parts();
      if (partCount() < 3) { say([`嘀。清点零件。静电绒 ${Math.min(NEED, (q.f || []).length)}/${NEED}。铜簧 ${p.reed ? '已到' : '未到，在雷鸣塔顶附近'}。记音石 ${p.stone ? '已到' : '未到，在嶙峋星的回声峡谷'}。`, p.stone ? '嶙峋星的石头比我想的安静。' : G.S.flags.boss_volta ? '嶙峋星已经可以去了。请挑一片会把话慢慢还给你的石头。' : '石头不着急。等你通过塔顶那位的考验，去嶙峋星的航线就开了。我等得起。'], N); return; }
      say(['零件齐了。请掀开我的后盖。对，那里有点痒。', '静电绒垫在轴上，铜簧归位，记音石压住磁头……', '嘀，嘀，咔。', '第一卷。播放。', { s: '第一卷', t: '「……开了吗？开了。咳。第一天。雷很大。」' }, { s: '第一卷', t: '「大人都说云上没有人住。那我住下来，不就有人了嘛。」' }, { s: '第一卷', t: '「我不怕。……有一点怕。要是有人听见，能不能跟我说句话？」' },
        '是个孩子。背景里的雷声，来自塔顶，方位没有变过。', '六十一年来，一直在塔顶的人只有一个。请把第一卷带给他。'], N, () => { step('v2', 2); sfx('levelup'); });
    } else if (s === 2) say(['第一卷在你手上。塔顶那位守塔的老人，应该认得它。'], N);
    else if (q.end === 'b') radioLetter(N); else say([G.pick(['嘀。塔顶的老人每天傍晚来和我说一句话。今天说的是：风停了。', '第一卷的位置空着。空着也是一种记录。', '今日云量七成。来访一人。心情：良好。'])], N);
  }
  const LETTERS = [
    ['「我在澜海星的栈桥上修网，听见你说有一点怕。我也是。所以我唱歌。」', { item: 'potion2', n: 2 }], ['「我是炽岩星的矿工。换班的时候我们一屋子人都在听。告诉那个孩子，有人听见了。」', { item: 'battery', n: 1 }],
    ['「我奶奶说她小时候也往天上喊过话。这个送给你，她说谢谢你把回信带到了。」', { item: 'capsule2', n: 3 }], ['「穹风星风太大，你们的声音总是断断续续。我把听到的部分拼成了一首曲子。」', { item: 'cure', n: 2 }],
    ['「我也一个人守着一座站。今晚不算一个人。」', { item: 'notes', n: 2 }], ['「请问云上那个孩子后来怎么样了？」　嘀卡已代为回复：他把雷守住了。', { item: 'capsule3', n: 2 }],
  ];
  function radioLetter(N) {
    const q = tale('v2'), i = q.l || 0;
    if (i < LETTERS.length && wins() - (q.w || 0) >= 4) { const [txt, g] = LETTERS[i]; say([`嘀。云讯，第 ${i + 1} 封来信。`, { s: '来信', t: txt }, '随信附有物品。请签收。'], N, () => { q.l = i + 1; q.w = wins(); G.addItem(g.item, g.n); G.save(); sfx('coin'); G.ui.toast(`获得了 ${G.ITEMS[g.item].name} ×${g.n}`); G.hud.refresh(); }); } else say([i < LETTERS.length ? '嘀。今天的来信还在路上。你去忙一会儿，再来看看。' : '来信都归档了。我把它们和云放在同一个柜子里。'], N);
  }
  function takeReed() {
    say(['一只磁铛蜥趴在铜簧上睡得正香。你一碰铜簧，它就醒了。', '看样子，它觉得这是它的东西。'], '', () => { const st = world(); if (!st) return; const lv = 28; G.startBattle({ kind: 'wild', foes: [G.makeWild(stage('bolt_3a', lv) === 'bolt_3a' ? 'bolt_3a' : stage('bolt_3a', lv), lv)], canCatch: true, canRun: true, backdrop: st.area.backdrop, onEnd: (r) => { if (r && (r.win || r.caught)) { tale('v2').reed = 1; sfx('ore'); say(['捡起了铜簧。它被焐得暖烘烘的，弹一下，嗡的一声，很久才停。'], '', gotPart); } } }); });
  }
  function pickSlate() {
    const no = (t) => () => { say([t], '薄石片', pickSlate); };
    choose('三片薄石片', '嘀卡要一片「会记住声音的石头」。你对着三片石头各喊了一声「喂」。\n左边：喂喂喂喂喂。\n中间：（安静了好一会儿）……喂。\n右边：嗡嗡嗡。', [
      ['左边那片', no('它抢着把你的话学了五遍，第六遍就忘了。这片留不住声音。')], ['中间那片', () => { tale('v2').stone = 1; sfx('ore'); say(['你把它拿起来，它又轻轻说了一声：喂。', '是你刚才的声音，连那点犹豫都在。'], '记音石', gotPart); }], ['右边那片', no('它只会跟着抖，什么也没听进去。')]]);
  }
  function thunderKeeper() { // 塔守 雷伯 already lives at the top of the tower: continue after his usual lines
    const N = '塔守 雷伯';
    say([{ s: '第一卷', t: '「……第一天。雷很大。」' }, '……', '这台机器还在转？我九岁那年用旧零件拼的，拼完就忘了关。', '那时候我每天对着它说话，等人回我。等着等着，就把塔守了下来。', '六十一年了。原来是我自己等到了自己。'], N, () => choose('第一卷', '雷伯把磁带放在膝上，很久没有说话。塔顶的天线还能用，只要接上，整片星区都听得见这句话。', [
      ['留给他一个人听', () => { const q = tale('v2'); q.end = 'a'; say(['嗯。这句话不用让别人听见。我听见就行。', '这个坠子是那时候我妈给的，说戴着它，雷会绕开走。', '我不怕雷了。你路远，你戴着。'], N, () => { G.addItem('tb_pendant', 1); step('v2', 3); sfx('levelup'); G.ui.toast('获得了「静雷坠」：胜利后全队再恢复一成体力', 3600); }); }, 1],
      ['接上天线，放给所有人', () => { const q = tale('v2'); q.end = 'b'; q.w = wins() - 4; say(['你倒是比我胆子大。……行，接吧。', { s: '第一卷', t: '「要是有人听见，能不能跟我说句话？」' }, '云层安静了一会儿。然后，一颗星球，又一颗星球，信号灯接连亮了起来。', '……这么多人啊。', '让嘀卡收信吧。我慢慢听，听到一百岁。'], N, () => { G.addItem('capsule3', 2); step('v2', 3); sfx('levelup'); G.ui.toast('嘀卡开始替你们收信了，有空去看看它', 3600); }); }, 1]]));
  }

  // =====================================================================
  // v3 · 数到七  (霆云星 · 积云回廊 → 塔顶)
  // =====================================================================
  const RING = [398, 470];
  let hold = null; // { t0, n, x, y } while counting
  const ground = () => G.S.team.find((m) => m.hp > 0 && G.SPECIES[m.sp].el.some((e) => e === 'rock' || e === 'moss'));
  (G.needMon = G.needMon || []).push(() => (at('v3') === 2 ? [(m) => G.SPECIES[m.sp].el.some((e) => e === 'rock' || e === 'moss')] : [])); // must not be released, see js/panels.js
  function talkChaser() {
    const s = at('v3'), N = '追电手 鸢昔';
    if (s === 0) say(['站那儿别动。……三、四、五。', '轰！听见没？那道雷离我们五里。', '我是追电手，看见闪就数，数到响。整颗星球没人比我追得近。', '你也有伙伴？正好。风还没起来，比一场，输的人替赢的人扛风筝。'], N, () => { step('v3', 1); chaserFight1(); });
    else if (s === 1) say(['还差一场没分胜负呢。来不来？'], N, chaserFight1);
    else if (s === 2) {
      const m = ground();
      if (!m) { say(['找一只不怕雷的伙伴来。岩系的，苔系的，雷打在身上能顺着脚走掉的那种。', '让它走在队伍里就行，别让它带着伤来。'], N); return; }
      const nm = G.monName(m); say([`这就是……${nm}？`, `天边闪了一下。豆针缩成一团，${nm}只是眨了眨眼，把脚往地上踩实了一点。`, `雷响了。${nm}没有动。豆针从它身后探出头来，也学着把脚踩实。`, '……它从来没有自己探出头过。', '行，趁这股劲。塔顶有个数雷圈，站进去，从闪数到响，不许挪脚。我和它在那儿等你。'], N, () => step('v3', 3));
    } else if (s === 3) say(world() && world().area.id === 'volta_3' ? ['圈就在旁边。站进去以后不许挪脚，雷再响也不许。', '你先来。它看着你呢。'] : ['塔顶见。'], N);
    else if (s === 4) say(['豆针换了一身针。昨晚它自己站到风筝线底下去的。', '这次不闹着玩。它想跟你们好好打一场。我也想。'], N, () => ask('鸢昔和豆针都准备好了。你们呢？', chaserFight2));
    else say(['今天的雷离得很近，数到三就响。', '豆针在前面跑，我在后面追。以前是反过来的。'], N, () => ask('要和鸢昔再比一场吗？', rematch));
  }
  const ask = (txt, yes) => choose('追电手 鸢昔', txt, [['下次吧', null], ['来吧', yes, 1]]);
  function chaserFight1() {
    duel('追电手 鸢昔', [['bolt_1a', 15, '豆针'], ['plain_2a', 24]], () => { step('v3', 2); say(['……输了。风筝我自己扛。', '你看见了吧？还没打，豆针就在抖。', '它不是怕你。它怕雷。一只雷系的，怕雷。说出去谁信。', '我带它追了一年，越追它越往我帽子里钻。', '你去的地方多。帮我找一只打雷也站得住的伙伴，让它看一眼就行。岩系，或者苔系。'], '追电手 鸢昔'); });
  }
  function startHold() {
    if (at('v3') !== 3) { say(['地上刻着七个圆点，每一点都被鞋底磨得发亮。'], '数雷圈'); return; }
    if (hold) return; const st = world(); if (!st) return; st.path = st.T.nav.path(st.player, { x: RING[0], y: RING[1] + 4 }); st.target = st.path[st.path.length - 1] || null;
    hold = { t0: 0, n: 0, f: -9 }; // the count starts once the player stands in the ring
  }
  function tickHold(st) {
    if (!hold) return; const p = st.player;
    if (!hold.t0) { if (st.path.length) return; if (Math.hypot(p.x - RING[0], p.y - RING[1] - 4) > 12) { hold = null; return; } hold = { t0: G.t, n: 0, x: p.x, y: p.y, f: G.t }; snd('zap'); G.ui.toast('闪了！数到七，别挪脚', 2000); return; }
    if (Math.hypot(p.x - hold.x, p.y - hold.y) > 6 || st.moving) { hold = null; sfx('fail'); G.fx.text(p.x, p.y - 76, '脚动了，重来', '#ffb08a'); return; }
    const n = Math.min(7, Math.floor((G.t - hold.t0) / 1.05)); if (n === hold.n) return; hold.n = n; const w = '一二三四五六七'[n - 1];
    G.fx.text(p.x, p.y - 80, w, '#fff3a8'); if (n === 3 || n === 5) { hold.f = G.t; snd('zap'); } else snd('note', 0);
    if (n === 7) { hold.f = G.t; snd('rumble'); sfx('hit'); setTimeout(held, 700); }
  }
  function held() {
    if (!hold || at('v3') !== 3) return; hold = null;
    say(['七。', '雷在头顶炸开，脚底下一阵麻。你没有动。豆针站在圈边上，也没有动。', { s: '追电手 鸢昔', t: '……' }, '鸢昔蹲在地上，双手捂着耳朵。', { s: '追电手 鸢昔', t: '……别看我。数到五我就蹲下了。每次都是。' }, { s: '追电手 鸢昔', t: '怕雷的一直是我。追着跑，是因为停下来更怕。豆针天天待在我帽子里，它是跟我学的。' }, { s: '追电手 鸢昔', t: '可它刚才没躲。那我也不能老蹲着。……拉我一把。' }], '', () => step('v3', 4));
  }
  function chaserFight2() {
    duel('追电手 鸢昔', [['plain_2b', 27], ['gale_2a', 28], ['bolt_1a', 29, '豆针']], () => { step('v3', 5); sfx('win'); say(['哈！刚才那一下你看见没？雷响的时候，它是往前冲的！', '输了还这么高兴，头一回。', '风筝线分你一截。以后你在哪儿看见闪，就替我数一数。', '数到响为止，别提前跑。'], '追电手 鸢昔'); });
  }
  const rematch = () => { const L = G.clamp(Math.max(...G.S.team.map((m) => m.lv)), 28, 70); duel('追电手 鸢昔', [['plain_2a', L - 4], ['gale_2a', L - 3], ['bolt_1a', L - 2, '豆针']], () => { G.addItem('potion2', 1); G.save(); say(['再来！……算了，明天再来。这个拿去，给它们涂上。（获得修复凝胶 ×1）'], '追电手 鸢昔'); }); };

  // =====================================================================
  // t1 · 会走的路标  (嶙峋星)
  // =====================================================================
  const STONES = [[238, 442, 0], [432, 562, 1], [800, 502, 0]], MATE = [700, 442];
  const TRAIL = [ // [x, y, lines] places 滚鳞团 leads to in 裂层遗迹
    [385, 462, ['它在一枚旧测绘钉旁边停下，用鼻子碰了碰。', { s: '钉帽上的字', t: '「一号。它在这里等过我。　——陌」' }]],
    [502, 458, [{ s: '钉帽上的字', t: '「二号。去年这里还是路，今年塌了。它绕着走，所以我也绕着画。」' }, '它看看你，又往前走。']],
    [596, 522, [{ s: '钉帽上的字', t: '「三号。我老了，跟不上了。它每走一段就停下来等我。」' }, '钉子旁边有一小块地面特别光滑，像是常有什么在这里坐着。']],
    [770, 524, null], [846, 408, null],
  ];
  const HOMES = { terron_1: [215, 470], terron_2: [432, 562], terron_3: [596, 540] };
  let fol = null, lastSt = null, carried = false; // fol = { area, x, y, dir, curled, wait }
  function follower() {
    const q = tale('t1');
    if (q.s === 2) { if (!fol) fol = { area: q.a || 'terron_2', x: q.x || 432, y: q.y || 562, dir: -1, curled: false, w: 0 }; } else if (q.s === 3) { if (!fol || fol.lead == null) fol = { area: 'terron_3', x: 170, y: 452, dir: 1, curled: false, lead: Math.min(q.w || 0, TRAIL.length - 1) }; if (q.w && fol.fresh == null && fol.lead > 0) { const p = TRAIL[fol.lead - 1]; fol.x = p[0]; fol.y = p[1]; } fol.fresh = 1; } else fol = null;
    return fol;
  }
  function walkTo(st, f, tx, ty, v, dt) {
    const nav = st.T.nav, a = nav.free(f.x, f.y) ? f : nav.nearest(f.x, f.y), b = { x: tx, y: ty }; let g = b;
    if (!nav.los(a, b)) { if (!f.path || !f.path.length || G.t > (f.re || 0)) { f.path = nav.path({ x: a.x, y: a.y }, b); f.re = G.t + 0.5; } while (f.path.length > 1 && Math.hypot(f.path[0].x - f.x, f.path[0].y - f.y) < 4) f.path.shift(); g = f.path[0] || b; } else f.path = null;
    const dx = g.x - f.x, dy = g.y - f.y, d = Math.hypot(dx, dy); if (d < 1) return; const s = Math.min(d, v * dt); f.x += (dx / d) * s; f.y += (dy / d) * s; if (Math.abs(dx) > 1) f.dir = dx > 0 ? 1 : -1; f.moving = G.t;
  }
  function tickFollower(st, dt) {
    const f = follower(), q = tale('t1'), p = st.player, area = st.area.id; if (!f) { carried = false; lastSt = st; return; }
    if (st !== lastSt) { if (carried && f.area !== area && q.s === 2 && st.planet.id === 'terron') { f.area = area; f.x = p.x - p.dir * 30; f.y = p.y; f.curled = false; f.path = null; q.a = area; q.x = f.x; q.y = f.y; G.save(); } lastSt = st; }
    if (f.area !== area) { carried = false; return; } const d = dist(f, p);
    if (f.lead == null) { // it follows; too far behind and it rolls up
      if (f.curled) { if (d < 72) { f.curled = false; snd('leaf'); G.fx.text(f.x, f.y - 44, '跟上来了', '#9ff4e8'); } } else if (d > 172) { f.curled = true; snd('knock'); G.ui.toast('太快了，它缩成了一团。回去接它一下', 2200); } else if (d > 44) walkTo(st, f, p.x, p.y, 102, dt);
      carried = !f.curled && d < 150; q.x = Math.round(f.x); q.y = Math.round(f.y); q.a = area; return;
    }
    const w = TRAIL[f.lead]; if (!w) return; const r = Math.hypot(w[0] - f.x, w[1] - f.y);
    if (r > 5) { if (d < 185) walkTo(st, f, w[0], w[1], 118, dt); else f.dir = p.x > f.x ? 1 : -1; return; }
    if (w[2]) { if (d < 95) { st.path = []; st.target = null; st.intent = null; say(w[2], '', () => { nextTrail(f, q); }); } else f.dir = p.x > f.x ? 1 : -1; } else if (f.lead < TRAIL.length - 1) nextTrail(f, q);
    else if (d < 110) { st.path = []; st.target = null; st.intent = null; say(['它在一道裂口前坐下。裂口里亮着许多青绿色的小点，一眨一眨。', '是它的家人。挤在最里面的几只，壳上还沾着胎土。', '它每年走一遍全部的路，回来告诉它们哪里还能走、哪里塌了。', '它回头看了你一眼，钻了进去。', '回赭石营告诉阿陌吧。'], '', () => { step('t1', 4); fol = null; snd('sparkle'); }); }
  }
  function nextTrail(f, q) { f.lead++; q.w = f.lead; q.m = Math.max(q.m || 0, f.lead); sync(); }
  function talkSurveyor() {
    const s = at('t1'), N = '测绘员 阿陌';
    if (s === 0) say(['三百二十步，偏东……不对。三百四十步？不对不对。', '啊，你好。我在画峡谷的图。画了三版，三版都错。', '错的是同一个点。界石十二号。圆的，这么大，图上在东边，今天在南边，上个月在北边。', '石头是不会走的。所以要么我疯了，要么它不是石头。', '你去回声峡谷替我找找？真正的界石，尾端会露一点青绿色的光。我爷爷的笔记里写的。'], N, () => step('t1', 1));
    else if (s === 1) say(['它一定在回声峡谷。圆的，有好几块长得像，只有一块露着青绿色的光。', '看仔细，它会眨。'], N);
    else if (s === 2) {
      const st = world(), f = follower();
      if (!f || f.area !== 'terron_1' || f.curled || Math.hypot(f.x - MATE[0], f.y - MATE[1]) > 240 || !st) { say(['找到了？它跟着你？在哪儿呢？', '走慢一点，别把人家落下了。'], N); return; }
      say(['它、它有脚！', '好，好，不要紧。我有办法。钉一枚测绘钉，它就不会再跑了。锤子呢……', '它缩成了一团。阿陌举着锤子，忽然停住了。', '这片鳞上有字。', { s: '鳞片上的旧刻痕', t: '「别钉它。跟着它。　——陌」' }, '……这是我爷爷的字。', '他的图从来没有错过。我一直以为是他步子数得准。', '你跟着它走一趟吧。我腿短，跟过三次都跟丢了。它会去裂层遗迹，去年是，前年也是。'], N, () => { step('t1', 3); fol = null; follower(); });
    } else if (s === 3) say(['它在裂层遗迹等你呢。这次换它带路，你在后面跟。', '别急，它走一段会回头看你。'], N);
    else if (s === 4) say(['一号、二号、三号……塌的地方，绕的地方。原来它就是他的图。', '一条路一年一个样。用墨水画，画完就错了。', '所以得用铅笔。', '给，这是照着画的第四版。会动的地方都是铅笔的，它走到哪儿，我就改到哪儿。', '哪里藏着难得一见的星灵，它的鳞片会先知道，图上也就会有。你走得远，你带着。'], N, () => { G.addItem('tb_map', 1); step('t1', 5); sfx('levelup'); G.ui.toast('获得了「活地图」：附近藏着稀有星灵时会标出位置', 3800); });
    else say([G.pick(['第五版在画了。这一版会比第四版更错一点，也更对一点。', '它昨天从我营帐门口过，还停下来等了我一会儿。', '三百二十步，偏东，用铅笔。对了。'])], N);
  }
  function touchStone(i) {
    if (!STONES[i][2]) { say([i ? '你敲了敲。很实，很沉，很石头。' : '一块圆石头。晒得热乎乎的，一点光也没有。'], '圆石'); return; }
    say(['你蹲下来。石头眯开一条缝，里面是一只湿漉漉的眼睛。', '它慢慢展开，抖了抖沙子，尾巴尖亮着一点青绿色。', '它往后退了一步，又往前走了两步。好像愿意跟你走，只是走不快。'], '界石十二号', () => { const q = tale('t1'); q.a = 'terron_2'; q.x = STONES[i][0]; q.y = STONES[i][1]; fol = null; step('t1', 2); G.ui.toast('带它回赭石营。走走停停，别把它落下', 3400); });
  }

  // =====================================================================
  // t2 · 第七个回声  (嶙峋星)   t3 · 井里的风
  // =====================================================================
  const SLABS = { terron_1: [415, 564], terron_2: [695, 514], terron_3: [796, 538] }, WELL = [272, 462];
  const VERSE = {
    terron_1: ['「上半夜，先唤离残月最近的那一根。」', '石面上还刻着一轮断开的月亮，月亮下方有一根柱子。'],
    terron_2: ['「再唤它脚下的那一根。它们之间，只隔一条走道。」', '两道竖线，一上一下，画在同一侧。'],
    terron_3: ['「然后向西，仍在南边。剩下的那一根会自己应你。」', '最后一笔拖得很长，一直伸到石头边缘。'],
  };
  const ORDER = ['e2', 'e3', 'e1', 'e0']; // pillars of terron_3: NW e0, SW e1, NE e2, SE e3
  let seq = 0, heard = {}, seqSt = null;
  const rubs = () => Object.keys(tale('t2').r || {}).length;
  function talkListener() {
    const s = at('t2'), N = '听壁人 阿谷';
    if (tale('t3').s === 0 && s === 5 && G.S.flags.boss_aeris) { say(['你来了。脚步声比上回重，走过很高的地方。', '天上的风醒了，昨夜一直灌到裂层里去。你去井边站一站。', '我听了一辈子墙，头一回听见它唱。'], N, () => step('t3', 1)); return; }
    if (tale('t3').s === 1) { say(['去井边吧。别说话，先听。'], N); return; }
    if (s === 0) say(['别出声。……好了，你可以踩那块石头了。', '我是听壁人。这峡谷有六层石头，喊一声，它还你六声，一层一声。', '我听了五十二年，六声，从来没多过。', '前天，它还了我七声。', '第七声说的，不是我喊的话。', '最底下还有一层，也有人在那里刻过字。我看不见，你替我去摸一摸。营地、峡谷、遗迹，各有一块带螺纹的碑。'], N, () => step('t2', 1));
    else if (s === 1) say([rubs() ? `你手上有 ${rubs()} 段了。纸在抖，是好碑。` : '碑不高，上头有一圈一圈的螺纹。摸到了，就拓下来。', '赭石营一块，回声峡谷一块，裂层遗迹一块。'], N);
    else if (s === 2) say(['三段念给我听。……离残月最近的那一根，再唤它脚下的，然后向西，仍在南边，最后剩下一根。', '说的是遗迹里那四根柱子。你去把它们一根一根唤醒。', '残月在哪儿？抬头看呀。我看不见，你又不是。'], N);
    else if (s === 3) say(['井开了？我听见了。整座峡谷吸了一口气。', '下去问问，是谁在应我。'], N);
    else if (s === 4) say(['尾巴上长着晶刺，走起来叮叮响……原来是个小家伙。', '我问你。它应你的时候，说的是什么？', '「有。」', '……就一个字？', '我八岁那年走丢了，对着这面墙喊了一整夜：有人吗，有人吗。', '五十二年。它学了五十二年，才学会怎么答我。', '那我得回它一声。　　——哎，听见了！'], N, () => { step('t2', 5); snd('sparkle'); });
    else say([G.pick(['今天还是七声。有一声比我年轻。', '你踩到第三层了。那层石头怕痒。', '想见它们，就去井边喊。隔几场仗再去，它们也要攒力气。'])], N);
  }
  function rub(area) {
    const q = tale('t2'); if (q.s !== 1 || (q.r && q.r[area])) { say(q.s === 0 ? ['一块半人高的碑，刻着一圈一圈的螺纹。'] : VERSE[area], '螺纹碑'); return; }
    say(['你把纸铺上去，用炭轻轻擦。字从石头里浮了出来。', ...VERSE[area]], '螺纹碑', () => { (q.r = q.r || {})[area] = 1; sfx('ore'); if (rubs() === 3) { step('t2', 2); G.ui.toast('三段都拓齐了。答案在裂层遗迹的石柱之间', 3600); } else { sync(); G.ui.toast(`拓片 ${rubs()} / 3`); } });
  }
  function tickPillars(st) { // the pillars are ordinary scenery (js/terrain.js): a click leaves its time in st.anim
    if (seqSt !== st) { seqSt = st; seq = 0; heard = Object.assign({}, st.anim); }
    for (const k of ORDER) {
      const v = st.anim[k]; if (v == null || v === heard[k]) continue; heard[k] = v; const e = st.T.ents.find((q) => q.key === k); if (!e) continue;
      if (ORDER.indexOf(k) < seq) continue; // already awake
      if (k !== ORDER[seq]) { seq = 0; sfx('fail'); G.fx.text(e.x, e.y - 96, '回声散了', '#ffb08a'); continue; }
      seq++; G.fx.text(e.x, e.y - 96, `第${'一二三四'[seq - 1]}声`, '#a8fff0'); snd('note', seq - 1);
      if (seq === 4) { step('t2', 3); st.path = []; st.target = null; st.intent = null; snd('rumble'); setTimeout(() => { if (world()) say(['四根柱子一起响了。声音没有散开，而是往下沉。', '柱子中间的石板向四周退开，露出一口井。井壁一层一层，一共六种颜色。', '第七层太深，看不见。只听见很轻的叮叮声。'], '', () => sfx('levelup')); }, 900); }
    }
  }
  const wellNeed = () => (at('t3') >= 2 ? 3 : 6), wellReady = () => at('t2') === 3 || at('t3') === 1 || (at('t2') >= 4 && wins() - (tale('t2').w || 0) >= wellNeed());
  function useWell() {
    const q = tale('t2'), st = world(), N = '回声井'; if (!st) return;
    if (tale('t3').s === 1) { say(['风从天上灌下来，穿过六层石头，在井底转了个弯。', '井开始唱歌。没有词，一层一个音，第七个音最高。', '曲子很旧，像是很多人在很久以前约好了，要一起把它唱完。', '井沿上，风吹来的沙子聚成一小堆，里面埋着东西。'], N, () => { G.addItem('capsule3', 2); step('t3', 2); snd('chime'); }); return; }
    if (!wellReady()) { say([`你喊了一声。六层石头各还了一声。（再赢 ${Math.max(1, wellNeed() - wins() + (q.w || 0))} 场战斗，井底会重新热闹起来）`], N); return; }
    const first = at('t2') === 3, lv = first ? 34 : G.clamp(G.randInt(33, 37), 30, 60), lum = first || (q.lum && !q.got ? true : G.rollLum(6));
    const sp = stage(first || !q.got ? 'rock_2a' : G.pick(['rock_3a', 'rock_2a', 'rock_3a', 'rock_1a']), lv);
    const go = () => G.startBattle({ kind: 'wild', foes: [G.makeWild(sp, lv, { lum })], canCatch: true, canRun: true, backdrop: st.area.backdrop, onEnd: (r) => {
      if (!r || !(r.win || r.caught)) return; q.w = wins(); if (r.caught) q.got = 1; q.lum = 1; G.save();
      if (first) say(r.caught ? ['它钻进胶囊之前，尾巴尖轻轻碰了一下井沿：叮。', '回去告诉阿谷吧。'] : ['它晃了晃尾巴，退回井里去了。井底叮叮响了两声，像是说下次再来。', '（它还会回来的。先去告诉阿谷吧。）'], N, () => step('t2', 4));
    } });
    if (first) say(['你趴在井沿上，喊：有人吗？', '一声，两声，三声，四声，五声，六声。', '……', { s: '第七声', t: '有。' }, '一团光顺着井壁爬了上来，晶刺一路叮叮作响。'], N, go); else say(['你喊了一声。第七声回来的时候，带着脚步声。'], N, go);
  }

  // =====================================================================
  // what stands in each area right now
  // =====================================================================
  const NOHIT = { hw: 0.01, h: 0.01 };
  const deco = (id, y, fn) => Object.assign({ id, x: -50, y, draw: fn }, NOHIT);
  const mk = (id, x, y, hw, h, label, art, onClick, mark, col) => ({ id, x, y, hw, h, label, draw: art, onClick, mark, markColor: col });
  const LIST = {
    volta_1() {
      const s = at('v1'), out = [mk('tb_keeper', 700, 394, 22, 70, '守灯人 阿檠', human(700, 394, KEEPER), talkKeeper, s === 0 || s === 2 || s === 4 ? '!' : '', s === 0 ? '#ffd23f' : '#9ff4e8')];
      LAMPS.forEach((p, i) => out.push(mk('tb_lamp' + i, p[0], p[1], 14, 58, '', lampArt(p[0], p[1], i < litCount()), () => lightLamp(i), s === 1 && i >= litCount() ? '一二三'[i] : '', dash ? '#ffd23f' : '#cfd3ea')));
      out.push(mk('tb_coil', COIL[0], COIL[1], 17, 58, s === 1 ? '聚雷桩' : '', coilArt(COIL[0], COIL[1], s === 1), takeSpark, s === 1 && !dash ? '!' : ''));
      if (s >= 3) out.push(mk('tb_skiff', 355, 482, 54, 100, '迟归号', skiffArt(355, 482, s < 6 ? stage('bolt_2a', 24) : null), boardSkiff, s === 3 || s === 5 ? '!' : ''));
      return out.concat(fluffs('volta_1'));
    },
    volta_2() {
      const s = at('v2'), v = at('v3'), q = tale('v2'), out = [];
      const letter = s === 3 && q.end === 'b' && (q.l || 0) < LETTERS.length && wins() - (q.w || 0) >= 4;
      out.push(mk('tb_recorder', 240, 462, 26, 82, '记云机 嘀卡', recorderArt(240, 462, s > 0), talkRecorder, s === 0 || (s === 1 && partCount() === 3) || letter ? '!' : '', letter ? '#9ff4e8' : ''));
      if (v < 3) { out.push(mk('tb_chaser', 815, 436, 20, 74, '追电手 鸢昔', human(815, 436, CHASER), talkChaser, v === 0 ? '!' : v === 2 && ground() ? '!' : '')); out.push(deco('tb_bean', 437, bean(848, 437, v === 2))); }
      return out.concat(fluffs('volta_2'));
    },
    volta_3() {
      const v = at('v3'), out = [], q = tale('v2');
      if (v >= 3) { out.push(mk('tb_chaser', 330, 440, 20, 74, '追电手 鸢昔', human(330, 440, CHASER), talkChaser, v === 4 ? '!' : '')); out.push(deco('tb_bean', 444, bean(362, 444, v === 3 && !hold))); out.push(mk('tb_ring', RING[0], RING[1], 40, 14, v === 3 && !hold ? '数雷圈' : '', ringArt(RING[0], RING[1], hold ? hold.n : 0), startHold, v === 3 && !hold ? '!' : '')); out[out.length - 1].under = 1; }
      if (at('v2') === 1 && !q.reed) out.push(mk('tb_reed', 625, 536, 34, 60, '铜簧', reedArt(625, 536), takeReed, '!'));
      if (at('v2') === 2) out.push(deco('tb_hint', 2000, (c, t) => bub(c, 292, 326 + Math.sin(t * 4) * 3))); return out;
    },
    terron_1() {
      const s = at('t1'), out = [mk('tb_mate', MATE[0], MATE[1], 22, 74, '测绘员 阿陌', human(MATE[0], MATE[1], SURVEYOR), talkSurveyor, s === 0 || s === 4 || (s === 2 && fol && fol.area === 'terron_1') ? '!' : '', s ? '#9ff4e8' : '')];
      return out.concat(slab('terron_1'), walker('terron_1'));
    },
    terron_2() {
      const s = at('t2'), t1 = at('t1'), v = tale('v2'), w = tale('t3').s, out = [mk('tb_listener', 172, 470, 22, 70, '听壁人 阿谷', human(172, 470, LISTENER), talkListener, s === 0 || s === 4 || (s === 5 && !w && G.S.flags.boss_aeris) ? '!' : '', s ? '#9ff4e8' : '')];
      if (t1 === 1) STONES.forEach((p, i) => out.push(mk('tb_stone' + i, p[0], p[1], 17, 34, '', p[2] ? ballArt(p[0], p[1], 16, true) : plainStone(p[0], p[1], 15 + i), () => touchStone(i), '?', '#e6c79a')));
      if (v.s === 1 && !v.stone) out.push(mk('tb_slates', 854, 429, 30, 42, '薄石片', slatesArt(854, 429), pickSlate, '!'));
      return out.concat(slab('terron_2'), walker('terron_2'));
    },
    terron_3() {
      const s = at('t2'), out = [];
      if (s >= 3) out.push(mk('tb_well', WELL[0], WELL[1], 40, 15, '回声井', wellArt(WELL[0], WELL[1], wellReady()), useWell, wellReady() ? '!' : '', '#9ff4e8'));
      if (s === 2) [[210, 372, 1], [210, 508, 0.85], [330, 366, 0.8], [340, 508, 1]].forEach((p, i) => { if (ORDER.indexOf('e' + i) < seq) out.push(deco('tb_glow' + i, p[1] + 0.2, (c, t) => { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, p[0], p[1] - 46 * p[2], 60 * p[2], '110,240,225', 0.45 + 0.1 * Math.sin(t * 3)); c.restore(); })); });
      if (at('t1') >= 3) { const m = at('t1') > 3 ? 9 : tale('t1').m || 0; TRAIL.slice(0, 3).forEach((p, i) => { if (i <= m) out.push(deco('tb_stud' + i, p[1] - 8, studArt(p[0] + 24, p[1] - 8))); }); }
      return out.concat(slab('terron_3'), walker('terron_3'));
    },
  };
  function bub(c, x, y) { ell(c, x, y, 9, 9); ink(c, '#9ff4e8', 2, 'rgba(10,18,44,0.85)'); c.fillStyle = '#1a1030'; c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', x, y + 1); }
  function bean(x, y, scared) { return (c, t) => G.drawCreature(c, at('v3') >= 4 ? 'bolt_1b' : 'bolt_1a', x + (scared ? Math.sin(t * 38) * 0.9 : 0), y, at('v3') >= 4 ? 56 : 42, { flip: false, t: scared ? t * 2 : t, squash: scared ? 0.14 : 0 }); }
  function fluffs(a) { const q = tale('v2'); if (q.s !== 1 || (q.f || []).length >= NEED) return []; return FLUFF[a].map((p, i) => ((q.f || []).includes(a + i) ? null : mk('tb_fluff' + i, p[0], p[1], 15, 40, '', fluffArt(p[0], p[1]), () => takeFluff(a, i)))).filter(Boolean); }
  function takeFluff(a, i) { const q = tale('v2'); q.f = q.f || []; if (q.f.includes(a + i)) return; q.f.push(a + i); snd('zap'); G.fx.text(FLUFF[a][i][0], FLUFF[a][i][1] - 44, `静电绒 ${q.f.length}/${NEED}`, '#ffe9a0'); G.fx.burst(FLUFF[a][i][0], FLUFF[a][i][1] - 20, '#fff3a8', 10); gotPart(); }
  function slab(a) { const q = tale('t2'); if (q.s < 1) return []; const p = SLABS[a], done = q.s > 1 || !!(q.r && q.r[a]); return [mk('tb_slab', p[0], p[1], 20, 42, done ? '' : '螺纹碑', slabArt(p[0], p[1], done), () => rub(a), done ? '' : '!')]; }
  function walker(a) {
    const s = at('t1');
    if (s >= 5) { const k = ['terron_1', 'terron_2', 'terron_3'][Math.floor(wins() / 2) % 3]; if (k !== a) return []; const h = HOMES[a]; return [mk('tb_walker', h[0], h[1], 18, 38, '', (c, t) => G.drawCreature(c, 'rock_3a', h[0], h[1], 46, { flip: true, t }), () => { snd('leaf'); say(['它抬头看了你一眼，尾巴尖亮了一下，继续走它的路。'], '界石十二号'); })]; }
    const f = follower(); if (!f || f.area !== a) return []; const mv = G.t - (f.moving || -9) < 0.15, art = f.curled ? ballArt(f.x, f.y, 16, true) : (c, t) => G.drawCreature(c, 'rock_3a', f.x, f.y - (mv ? Math.abs(Math.sin(t * 8)) * 2 : 0), 48, { flip: f.dir > 0, t });
    const st = world(), far = st && f.lead != null && dist(f, st.player) >= 185;
    return [mk('tb_walker', f.x, f.y, 18, 38, f.curled ? '等你回来接它' : far ? '它在等你' : '', art, () => { snd('leaf'); G.fx.text(f.x, f.y - 48, f.lead != null ? '跟着它走' : '它跟着你', '#9ff4e8'); }, f.curled || far ? '…' : '', '#9ff4e8')];
  }

  // running clocks; called once per frame while the world scene is drawn
  let lastT = -1;
  function tick(st) {
    if (G.t === lastT) return; const dt = G.clamp(G.t - lastT, 0, 0.05); lastT = G.t; const a = st.area.id, blk = blocking();
    if (dash) { if (a !== 'volta_1') dash = null; else if (blk) dash.t0 += dt; else if (G.t - dash.t0 > DASH) { const n = dash.n; dash = null; sfx('miss'); G.fx.text(st.player.x, st.player.y - 78, '电火灭了', '#ffb08a'); if (n === 2) G.ui.toast('就差一盏！再取一次', 1800); } }
    if (hold) { if (a !== 'volta_3') hold = null; else if (!blk) tickHold(st); }
    if (st.planet.id === 'terron') { if (!blk && !st.leaving) tickFollower(st, dt); if (a === 'terron_3' && at('t2') === 2 && !blk) tickPillars(st); } else { lastSt = st; carried = false; }
  }
  function overlay(st) {
    const out = [], p = st.player;
    if (dash) out.push(deco('tb_dash', 2000, (c, t) => { const k = G.clamp(1 - (G.t - dash.t0) / DASH, 0, 1), x = p.x, y = p.y - 84; glow(c, x, y, 26, '200,225,255', 0.7); c.lineWidth = 5; c.strokeStyle = 'rgba(8,16,40,0.7)'; ell(c, x, y, 14, 14); c.stroke(); c.strokeStyle = k < 0.3 ? '#ff8a5c' : '#ffe27a'; c.lineWidth = 3.4; c.beginPath(); c.arc(x, y, 14, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); poly(c, [[x + 2, y - 9], [x - 5, y + 1], [x - 0.5, y + 1], [x - 2, y + 9], [x + 5, y - 2], [x + 0.5, y - 2]]); ink(c, '#fffbe0', 1.2); }));
    if (hold) out.push(deco('tb_flash', 2001, (c) => { const k = 1 - (G.t - hold.f) / 0.5; if (k > 0) { c.save(); c.globalAlpha = k * 0.42; c.fillStyle = '#e8ecff'; c.fillRect(0, 40, G.W, G.H - 40); c.restore(); } }));
    if (G.itemCount('tb_map') > 0 && st.c.rare && st.c.rare.sp && !st.c.rare.out && G.t >= st.c.rare.at) { const r = st.T.rares.find((q) => q.key === st.c.rare.spot); if (r) out.push(deco('tb_pin', 2002, (c, t) => { const y = r.y - (r.k === 'liq' ? 26 : 58) + Math.sin(t * 3) * 2; glow(c, r.x, y + 8, 18, '79,208,200', 0.5); pill(c, '有动静', r.x, y, { size: 11 }); poly(c, [[r.x - 4, y + 10], [r.x + 4, y + 10], [r.x, y + 16]]); c.fillStyle = '#4fd0c8'; c.fill(); })); }
    return out;
  }
  G.worldExt = G.worldExt || [];
  G.worldExt.push((pid, aid) => { const st = world(); if (!st || st.area.id !== aid) return []; tick(st); return (LIST[aid] ? LIST[aid]() : []).concat(overlay(st)); });

  G.on('talk', (d) => { if (d.npc === 'volta_n5' && at('v2') === 2) setTimeout(thunderKeeper, 0); });
  G.on('scene', (d) => { if (d.name !== 'world' && d.name !== 'battle') carried = false; if (d.name === 'title' || d.name === 'intro') { fol = null; dash = hold = null; } });
  G.on('battleEnd', (r) => {
    dash = hold = null;
    if (r && r.win && G.itemCount('tb_pendant') > 0) { G.S.team.forEach((m) => { if (m.hp > 0) { const mx = G.statsOf(m).hp; m.hp = Math.min(mx, m.hp + Math.ceil(mx * 0.1)); if (m.status === 'para') m.status = null; } }); G.hud.refresh(); }
  });

  // =====================================================================
  // quest log: one entry per story; the text always names the next thing to do
  // =====================================================================
  function log(k, pid, title, goal, value, reward, desc, extra) {
    G.quests.add({ id: 'tb_' + k, title, tag: '支线', goal, value, reward, get req() { return (extra ? extra() : visited(pid)) ? [] : ['tb_locked']; }, get desc() { return desc(at(k)); } });
  }
  log('v1', 'volta', '第一百零九盏灯', 6, () => at('v1'), { coins: 1500, items: { battery: 1 } }, (s) => ['霆云星·避雷港：守灯人阿檠在数港里的灯，数来数去少一盏。去和她聊聊。', '避雷港：从右边的聚雷桩取电火，十秒内由西向东点亮三盏航灯。', '航灯自己闪了起来。去避雷港问问阿檠。', '「迟归号」回来了。去避雷港的船上看看。', '把航行日志带给避雷港的阿檠。', `船上的星灵快没电了。带 2 块蓄电矿给它（现有 ${G.itemCount('ore_bolt')} 块），霆云星的地面上能捡到。`, '一百零九盏灯都亮着。其中一盏跟着你走了。'][s] || '');
  log('v2', 'volta', '云上第一句话', 6, () => { const s = at('v2'); return s === 0 ? 0 : s === 1 ? 1 + partCount() : s === 2 ? 5 : 6; }, { coins: 1800, items: { potion3: 1 } }, (s) => {
    if (s === 1) { const p = parts(), q = tale('v2'); if (partCount() === 3) return '零件齐了。回积云回廊找记云机嘀卡。'; return '帮记云机嘀卡找零件：' + [p.f ? '静电绒 ✓' : `静电绒 ${(q.f || []).length}/${NEED}（避雷港、积云回廊）`, p.reed ? '铜簧 ✓' : '铜簧（雷鸣塔顶）', p.stone ? '记音石 ✓' : '记音石（嶙峋星·回声峡谷，击败雷霆领主后可前往）'].join('，') + '。'; }
    return ['霆云星·积云回廊：一台旧机器在自言自语，它说自己忘了一个声音。', '', '把第一卷磁带带给雷鸣塔顶的塔守雷伯。', tale('v2').end === 'b' ? '那句话传遍了星区。嘀卡在替雷伯收信，打几场仗再去看看。' : '那句话留给了说它的人。'][s] || '';
  });
  log('v3', 'volta', '数到七', 5, () => at('v3'), { coins: 1500, items: { capsule3: 2, revive: 1 } }, (s) => ['霆云星·积云回廊：一个背着风筝的女孩在对着闪电数数。', '积云回廊：和追电手鸢昔比一场。', '带一只能战斗的岩系或苔系伙伴在队伍里，去积云回廊给鸢昔的豆针看看。', '去雷鸣塔顶，站进数雷圈，数到七之前不要挪脚。', '雷鸣塔顶：和鸢昔、豆针认真打一场。', '豆针不躲雷了。鸢昔随时可以再比一场。'][s] || '');
  log('t1', 'terron', '会走的路标', 5, () => at('t1'), { coins: 2000, items: { capsule2: 3 } }, (s) => ['嶙峋星·赭石营：测绘员阿陌的地图怎么画都是错的。', '去回声峡谷，找出尾端露着青绿色光的那块圆石。', '带界石十二号回赭石营见阿陌。它走不快，离得太远会缩成一团，回到它身边就好。', '去裂层遗迹，跟着界石十二号走。它会停下来等你。', '回赭石营，把看到的告诉阿陌。', '第四版地图是用铅笔画的。带着它，能看见稀有星灵的动静。'][s] || '');
  log('t2', 'terron', '第七个回声', 5, () => at('t2'), { coins: 2000, items: { revive: 2 } }, (s) => { const r = tale('t2').r || {}; return ['嶙峋星·回声峡谷：听壁人阿谷说，峡谷多还了她一声。', '拓下三块螺纹碑：' + [['terron_1', '赭石营'], ['terron_2', '回声峡谷'], ['terron_3', '裂层遗迹']].map(([k, n]) => n + (r[k] ? ' ✓' : '')).join('，') + '。', '裂层遗迹的四根石柱：先唤离残月最近的，再唤它脚下的，然后向西仍在南边，最后是剩下的那根。', '裂层遗迹的石板退开了。去回声井边喊一声。', '回回声峡谷，告诉阿谷是谁在应她。', '回声井一直开着。每赢几场战斗，就可以再去喊一声。'][s] || ''; });
  log('t3', 'terron', '井里的风', 2, () => at('t3'), { coins: 2500, items: { capsule3: 1, notes: 2 } }, (s) => ['穹风星的风醒了，一直吹到嶙峋星的地底。去回声峡谷找阿谷。', '去裂层遗迹，在回声井边听一听。', '井会唱歌了。井底的星灵也来得更勤。'][s] || '', () => at('t2') >= 5 && !!G.S.flags.boss_aeris);

  G.talesB = { tale, LAMPS, COIL, FLUFF, SLABS, SIGNAL, ORDER, runtime: () => ({ dash, hold, fol, seq }) }; // for tests
})();
