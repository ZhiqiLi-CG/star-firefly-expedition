// 星萤远征 x_tales_c.js — side stories of 穹风星 (aeris) and 星渊 (nebula), and the crew story of the 萤火号.
//   风里的信 (p) · 不落地 (w) · 镜子那边 (r) · 第一声 (h) · 第六只杯子 (c, crew story, nine steps, ship + six planets)
// State: G.S.flags.tc_s (one object; missing = nothing started). Every step has a log entry whose text says what to do next.
// People and objects on planets come through G.worldExt; the ones on the ship through G.shipExt, the same kind of
// provider list: G.shipExt.push((room) => [{ id, x, y, hw, h, label, mark, draw, onClick }]) (called by js/scene_ship.js).
(function () {
  const G = window.G, TAU = Math.PI * 2, INK = '#1c2142', TR = G.terrain;

  // =====================================================================
  // state + small helpers
  // =====================================================================
  const S = () => { const f = G.S.flags; if (!f.tc_s || typeof f.tc_s !== 'object') f.tc_s = {}; return f.tc_s; };
  const v = (k) => S()[k] || 0;
  function set(o) { Object.assign(S(), o); G.save(); G.quests.evaluate(); G.hud.refresh(); }
  const boss = (p) => !!G.S.flags['boss_' + p];
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* audio is optional */ } };
  const snd = (n, k) => TR.snd(n, k);
  const el = (...a) => G.ui.el(...a);
  const pl = () => { const w = G.worldState && G.worldState(); return w ? w.player : null; };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const hasEl = (e) => G.S.team.some((m) => m.hp > 0 && G.SPECIES[m.sp].el.includes(e));
  (G.needMon = G.needMon || []).push(() => { const is = (e) => (m) => G.SPECIES[m.sp].el.includes(e); return [v('w') === 1 && is('bolt'), v('h') === 3 && is('tide'), v('c') === 3 && !v('cb_volta_1') && is('bolt')].filter(Boolean); }); // must not be released, see js/panels.js
  const elMon = (e) => G.S.team.find((m) => m.hp > 0 && G.SPECIES[m.sp].el.includes(e));

  // lines: '说话人|内容', or plain text for the narrator
  function say(lines, done) {
    G.ui.dialog(lines.map((l) => { const i = l.indexOf('|'); return i < 0 ? { s: '', t: l } : { s: l.slice(0, i), t: l.slice(i + 1) }; }), { onDone: done });
  }
  function choose(title, text, options) {
    G.ui.modal({
      title, closable: false, compact: true, body: el('p', { class: 'ui-confirm-text', style: 'line-height:1.8;white-space:pre-line', text }),
      buttons: options.map(([label, fn], i) => ({ label, primary: i === 0, onClick: (close) => { close(); fn(); } })),
    });
  }
  // a modal with a live canvas; draw(c, t) runs every frame while it is open
  function canvasModal(o) {
    const cv = el('canvas', { width: o.w * 2, height: o.h * 2, style: { width: o.w, height: o.h, display: 'block', margin: '0 auto', borderRadius: '10px', cursor: o.onTap ? 'pointer' : 'default' } });
    const c = cv.getContext('2d'); let open = true; const t0 = performance.now();
    const m = G.ui.modal({ title: o.title, closable: o.closable !== false, body: [cv].concat(o.body || []), buttons: o.buttons || [], onClose: () => { open = false; if (o.onClose) o.onClose(); } });
    if (o.onTap) cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(); o.onTap(((e.clientX - r.left) / r.width) * o.w, ((e.clientY - r.top) / r.height) * o.h); });
    const loop = () => {
      if (!open || !cv.isConnected) return;
      c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, o.w, o.h); c.lineCap = c.lineJoin = 'round';
      try { o.draw(c, (performance.now() - t0) / 1000); } catch (e) { console.error(e); open = false; }
      requestAnimationFrame(loop);
    };
    loop();
    return m;
  }
  // a creature that joins for good
  function join(sp, lv, o) {
    const m = G.makeMon(sp, lv); m.iv = Math.max(m.iv, 28); Object.assign(m, o || {}); m.hp = G.statsOf(m).hp;
    const where = G.addMon(m); sfx('catch'); G.save(); G.hud.refresh();
    G.ui.toast(LL(`「${G.monName(m)}」${where === 'team' ? '加入了队伍！' : '来到了你的星灵仓库！（队伍已满）'}`, `${G.monName(m)} ${where === 'team' ? 'joined the team!' : 'is waiting in your Lumen Storage! (The team is full.)'}`), 3600);
  }
  // a friendly match: story characters fight fair and hit a little softer than a guardian
  function duel(name, team, backdrop, onWin, onLose) {
    const foes = team.map(([sp, lv]) => { const m = G.makeMon(sp, lv); m.atkMul = 0.85; return m; });
    G.startBattle({ kind: 'trainer', foes, name, canCatch: false, canRun: false, backdrop, onEnd: (r) => (r && r.win ? onWin() : onLose()) });
  }

  // =====================================================================
  // drawing kit (ink outline, light from the upper left, like js/scene_art_props.js)
  // =====================================================================
  const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
  const ell = (c, x, y, rx, ry, a) => { c.beginPath(); c.ellipse(x, y, rx, ry, a || 0, 0, TAU); };
  const poly = (c, p) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); };
  const line = (c, x0, y0, x1, y1) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  const lin = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((k, i) => g.addColorStop(i / (s.length - 1), k)); return g; };
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  const ink = (c, fill, lw) => { c.fillStyle = fill; c.fill(); c.lineWidth = lw || 1.3; c.strokeStyle = INK; c.stroke(); };
  function glow(c, x, y, r, rgb, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.4, `rgba(${rgb},${a * 0.45})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; circ(c, x, y, r); c.fill(); }
  const shadow = (c, rx) => { c.fillStyle = 'rgba(8,10,30,0.28)'; ell(c, 0, 0, rx, rx * 0.29); c.fill(); };
  function limb(c, p, w, col) { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = w + 2.5; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
  const at = (x, y, fn, s) => (ctx, t, hov) => { ctx.save(); ctx.translate(x, y); if (s) ctx.scale(s, s); ctx.lineCap = ctx.lineJoin = 'round'; fn(ctx, t, hov); ctx.restore(); };
  const star4 = (c, x, y, r, col, a) => TR.star(c, x, y, r, col, a);

  // One adult figure, feet at (0, 0), about 60 px tall. o: coat [light, dark], len (hem y), flare, legs, boot, skin, hair [light, dark],
  // armL / armR (three points), sleeve, and the hooks back / body / hand / hairBack / hairFront / top for what makes each person themselves.
  function person(c, T, o) {
    const br = Math.sin(T * 1.8 + (o.ph || 0)) * 0.5, sk = o.skin || ['#fbe0c8', '#e2a988'], len = o.len || -14, fl = o.flare || 11;
    shadow(c, 15);
    if (o.back) o.back(c, T);
    for (const s of [-1, 1]) {
      const lx = s * 3.5;
      rr(c, lx - 2.8, -21, 5.6, 18, 2.2); ink(c, lin(c, lx - 3, 0, lx + 3, 0, o.legs[0], o.legs[1]), 1.2);
      c.beginPath(); c.ellipse(lx + s * 0.8, -2.4, 4.1, o.bootH || 3.2, 0, Math.PI, 0); c.lineTo(lx + s * 0.8 + 4.2, 0); c.lineTo(lx + s * 0.8 - 4.2, 0); c.closePath(); ink(c, o.boot, 1.2);
    }
    c.translate(0, br * 0.5);
    if (o.armL) { limb(c, o.armL, 4.8, o.sleeve[1]); const e = o.armL[o.armL.length - 1]; circ(c, e[0], e[1], 2.4); ink(c, sk[1], 1.1); }
    const body = () => { c.beginPath(); c.moveTo(-8.6, -39.6); c.quadraticCurveTo(0, -42.4, 8.6, -39.6); c.quadraticCurveTo(11.4, -36, 10.8, -27); c.quadraticCurveTo(10.8, len - 5, fl, len); c.quadraticCurveTo(0, len + 3, -fl, len); c.quadraticCurveTo(-10.8, len - 5, -10.8, -27); c.quadraticCurveTo(-11.4, -36, -8.6, -39.6); c.closePath(); };
    body(); c.fillStyle = lin(c, -11, -40, 12, len, o.coat[0], o.coat[1]); c.fill();
    c.save(); body(); c.clip(); c.fillStyle = 'rgba(20,24,60,0.16)'; poly(c, [[3, -42], [14, -42], [14, 0], [5, 0]]); c.fill(); if (o.body) o.body(c, T, len, fl); c.restore();
    body(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
    if (o.over) o.over(c, T);
    if (o.armR) { limb(c, o.armR, 4.8, o.sleeve[0]); }
    if (o.hand) o.hand(c, T);
    if (o.armR) { const e = o.armR[o.armR.length - 1]; circ(c, e[0], e[1], 2.4); ink(c, sk[0], 1.1); }
    const hy = -50; c.save(); c.translate(0, hy + (o.nod ? Math.sin(T * 1.1) * o.nod : 0));
    if (o.hairBack) o.hairBack(c, T);
    for (const s of [-1, 1]) { circ(c, s * 9.7, 1.4, 2.1); ink(c, sk[1], 1); }
    circ(c, 0, 0, 9.8); const g = c.createRadialGradient(-4, -4.4, 0.8, 0, 0, 10.2); g.addColorStop(0, '#fff4e8'); g.addColorStop(0.5, sk[0]); g.addColorStop(1, sk[1]); ink(c, g, 1.4);
    const blink = o.shut || ((T + (o.ph || 0)) % 4.1) < 0.13, dx = o.look || 0;
    for (const s of [-1, 1]) {
      const ex = s * 3.6 + dx;
      if (blink) { c.strokeStyle = '#271d3c'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(ex - 1.6, 0.9); c.quadraticCurveTo(ex, 2.1, ex + 1.6, 0.9); c.stroke(); }
      else { ell(c, ex, 1, 1.3, 1.8); c.fillStyle = '#271d3c'; c.fill(); circ(c, ex - 0.45, 0.2, 0.6); c.fillStyle = '#fff'; c.fill(); }
      c.strokeStyle = o.hair[1]; c.lineWidth = 1.1; line(c, ex - 1.8, -2.8 + s * (o.brow || 0), ex + 1.8, -2.8 - s * (o.brow || 0));
    }
    c.strokeStyle = '#9a4a4a'; c.lineWidth = 0.9; c.beginPath(); c.arc(0.3 + dx * 0.6, 4.2, 1.8, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
    c.fillStyle = 'rgba(255,105,120,0.26)'; ell(c, -5.9, 3.6, 1.8, 1); c.fill(); ell(c, 5.9, 3.6, 1.8, 1); c.fill();
    if (o.hairFront) o.hairFront(c, T);
    if (o.top) o.top(c, T);
    c.restore();
  }

  // 鹊七, wind-mail courier: short mustard jacket, a satchel as big as she is, black hair with one white streak, a paper vane on her cap
  const drawQueqi = (c, T) => person(c, T, {
    ph: 0.4, coat: ['#ffd77a', '#d8923a'], sleeve: ['#f4bf5c', '#c98534'], len: -20, flare: 11.5, legs: ['#46618f', '#2b3f68'], boot: '#a4482f', bootH: 4.6,
    hair: ['#3a3f5c', '#20243c'], armL: [[-8.6, -36], [-13, -28], [-8, -22]], armR: [[8.6, -36], [13.6, -39 - Math.sin(T * 5) * 1.5], [15.5, -48 - Math.sin(T * 5) * 2.5]],
    back(k) { k.fillStyle = '#7ad0bd'; k.beginPath(); const w = Math.sin(T * 3) * 3; k.moveTo(-6, -40); k.quadraticCurveTo(-20, -40 + w, -29, -33 + w); k.quadraticCurveTo(-19, -34 + w, -8, -34); k.closePath(); ink(k, '#7ad0bd', 1.2); },
    body(k) { k.fillStyle = '#fff3d2'; k.fillRect(-1.6, -42, 3.2, 26); k.fillStyle = '#5c4630'; for (let i = 0; i < 3; i++) { circ(k, 0, -35 + i * 6, 0.9); k.fill(); } },
    over(k) {
      k.strokeStyle = INK; k.lineWidth = 4; line(k, 7, -39, -11, -22); k.strokeStyle = '#8a5a3a'; k.lineWidth = 2; line(k, 7, -39, -11, -22);
      rr(k, -21, -26, 17, 15, 3.5); ink(k, lin(k, -21, -26, -4, -11, '#c78a58', '#8a5232'), 1.4); poly(k, [[-21, -25], [-4, -25], [-6, -17.6], [-19, -17.6]]); ink(k, '#d9a06c', 1.1);
      circ(k, -12.5, -17.6, 1.7); ink(k, '#ffe08a', 0.9);
      k.save(); k.translate(-16, -26); k.rotate(-0.25); k.fillStyle = '#fffdf4'; rr(k, -4, -5, 9, 6, 0.8); ink(k, '#fffdf4', 0.9); k.restore();
    },
    hairBack(k) { k.beginPath(); k.moveTo(-10.6, 2); k.quadraticCurveTo(-12, -11, 0, -11.6); k.quadraticCurveTo(12, -11, 10.6, 2); k.quadraticCurveTo(12, 9, 8, 10.4); k.lineTo(-8, 10.4); k.quadraticCurveTo(-12, 9, -10.6, 2); k.closePath(); ink(k, '#20243c', 1.3); },
    hairFront(k) { k.beginPath(); k.moveTo(-10.2, 1); k.quadraticCurveTo(-11, -10, 0, -10.4); k.quadraticCurveTo(11, -10, 10.2, 1); k.quadraticCurveTo(8, -4, 3, -4.4); k.quadraticCurveTo(-3, -3.4, -5, -4.6); k.quadraticCurveTo(-8.6, -3, -10.2, 1); k.closePath(); ink(k, '#343a58', 1.2); k.strokeStyle = '#f4f6ff'; k.lineWidth = 2; k.beginPath(); k.moveTo(4, -9.6); k.quadraticCurveTo(8.4, -7, 8.6, -2); k.stroke(); },
    top(k) {
      k.beginPath(); k.moveTo(-10.6, -5.6); k.quadraticCurveTo(-9, -14.6, 0.5, -14.6); k.quadraticCurveTo(9.4, -14.4, 10.6, -5.6); k.quadraticCurveTo(0, -8.6, -10.6, -5.6); k.closePath(); ink(k, lin(k, -8, -14, 8, -5, '#58b6a6', '#2c7a74'), 1.3);
      k.beginPath(); k.moveTo(4, -6.9); k.quadraticCurveTo(13, -8, 16, -4.4); k.quadraticCurveTo(11, -4.4, 6, -5.6); k.closePath(); ink(k, '#256660', 1.1);
      k.strokeStyle = INK; k.lineWidth = 1.4; line(k, 0, -14.6, 0, -21);
      k.save(); k.translate(0, -21); k.scale(Math.cos(T * 4), 1); poly(k, [[0, 0], [7, -3.4], [6, 1.6]]); ink(k, '#ff8a6a', 0.9); poly(k, [[0, 0], [-7, -3.4], [-6, 1.6]]); ink(k, '#fff3d2', 0.9); k.restore();
    },
  });

  // 聂野, grounded glider pilot: tall, wine-red flight suit with one arm in a brace, a wing spar strapped to his back
  const drawNieye = (fly) => (c, T) => person(c, T, {
    ph: 2.2, coat: ['#b8505a', '#74273a'], sleeve: ['#a8444e', '#6d2436'], len: -17, flare: 9.4, legs: ['#5e3346', '#3a1e30'], boot: '#2c2e44', bootH: 4.6, skin: ['#f0c8a4', '#c08a68'], brow: 0.5,
    hair: ['#d8d2c4', '#8d8576'], armL: fly ? [[-8.6, -36], [-15, -42], [-19, -50]] : [[-8.6, -36], [-13.4, -28], [-9.6, -20.6]], armR: [[8.6, -36], [12, -28], [4, -25.4]],
    back(k) {
      k.save(); k.translate(-3, -30); k.rotate(-0.34 + Math.sin(T * 1.4) * 0.02);
      k.beginPath(); k.moveTo(-3, 22); k.quadraticCurveTo(-19, 2, -10, -38); k.quadraticCurveTo(2, -26, 5, 18); k.closePath(); ink(k, lin(k, -14, -30, 4, 20, '#f7f0df', '#9fc9c4'), 1.4);
      k.strokeStyle = 'rgba(60,90,100,0.6)'; k.lineWidth = 0.9; for (let i = 0; i < 5; i++) line(k, 0, 14 - i * 9, -11 + i * 0.6, 4 - i * 9.6);
      k.strokeStyle = INK; k.lineWidth = 3.4; line(k, 0, 24, -9.6, -38); k.strokeStyle = '#d8a45a'; k.lineWidth = 1.6; line(k, 0, 24, -9.6, -38); k.restore();
    },
    body(k, t, len) { k.strokeStyle = '#ffcf7a'; k.lineWidth = 1.2; line(k, 0, -40, 0, len + 2); k.fillStyle = '#3a1828'; k.fillRect(-12, -23, 24, 3); k.fillStyle = '#ffcf7a'; k.fillRect(-2, -23.4, 4, 3.8); k.fillStyle = '#f7f0df'; poly(k, [[-9, -34], [-4, -36], [-5.6, -31]]); k.fill(); },
    over(k) { rr(k, -4.6, -44, 9.2, 5, 2.2); ink(k, '#f0e2bd', 1.1); },
    hand(k) { limb(k, [[12, -28], [6, -26]], 6, '#dfe6f4'); k.strokeStyle = '#5a6488'; k.lineWidth = 1; line(k, 10.6, -31, 10, -24); line(k, 7.8, -30, 7.2, -23.4); k.strokeStyle = '#dfe6f4'; k.lineWidth = 1.6; line(k, 10, -29, 2, -40); },
    hairBack(k) { k.beginPath(); k.moveTo(-10.4, 3); k.quadraticCurveTo(-13, -10, -2, -12); k.quadraticCurveTo(11, -13, 10.4, 3); k.closePath(); ink(k, '#a49b8a', 1.3); limb(k, [[-8, 5], [-12 + Math.sin(T * 2), 11], [-10 + Math.sin(T * 2) * 2, 17]], 2.8, '#c4bcaa'); },
    hairFront(k) { k.beginPath(); k.moveTo(-10.4, 0); k.quadraticCurveTo(-12, -11, -3, -12.4); k.quadraticCurveTo(10, -14, 11, -1); k.quadraticCurveTo(7, -7.4, 2.4, -6.4); k.quadraticCurveTo(-2, -3, -6.4, -4.2); k.closePath(); ink(k, lin(k, -10, -12, 8, 0, '#eee8da', '#a89f8e'), 1.2); k.strokeStyle = '#a4604a'; k.lineWidth = 1.1; line(k, 6.2, 2.6, 8.4, 6); },
  });

  // 洛笙, the sound collector: long moss-grey poncho, a brass listening horn taller than his head, eyes always on your lips
  const drawLuosheng = (c, T) => person(c, T, {
    ph: 1.1, coat: ['#8fb0a0', '#4a6a72'], sleeve: ['#e8dcc0', '#c0ae8c'], len: -13, flare: 14, legs: ['#6b5a4a', '#43372f'], boot: '#3b3048', skin: ['#e8b98e', '#ae7650'], look: Math.sin(T * 0.7) * 0.7,
    hair: ['#6a4630', '#3a2418'], armR: [[8.6, -36], [13.4, -30], [11.6, -23]], armL: [[-8.6, -36], [-13, -28], [-8.6, -23]],
    back(k) {
      k.save(); k.translate(9, -40); k.rotate(0.3); k.strokeStyle = INK; k.lineWidth = 6; k.beginPath(); k.moveTo(-6, 18); k.quadraticCurveTo(4, 6, 2, -14); k.stroke(); k.strokeStyle = '#d29a45'; k.lineWidth = 3.4; k.stroke();
      k.beginPath(); k.moveTo(-1, -13); k.quadraticCurveTo(-7, -24, -17, -29); k.lineTo(20, -31); k.quadraticCurveTo(8, -25, 5, -13); k.closePath(); ink(k, lin(k, -14, -30, 14, -14, '#ffe3a0', '#a8682a'), 1.4);
      ell(k, 1.5, -30, 18.5, 5, -0.05); ink(k, '#5a3418', 1.4); k.strokeStyle = '#ffd98a'; k.lineWidth = 1; ell(k, 1.5, -30, 15.5, 3.6, -0.05); k.stroke(); k.restore();
    },
    body(k, t, len) { k.strokeStyle = '#e9d9ae'; k.lineWidth = 1.6; k.beginPath(); for (let x = -15; x <= 15; x += 3) k.lineTo(x, len - 6 + (x / 3 % 2 ? 2.2 : -1)); k.stroke(); k.strokeStyle = 'rgba(30,50,60,0.35)'; k.lineWidth = 1; line(k, -5, -34, -7, len); line(k, 5, -34, 7, len); },
    over(k) { k.beginPath(); k.moveTo(-9.4, -40); k.quadraticCurveTo(0, -46, 9.4, -40); k.quadraticCurveTo(6, -33, 0, -32.6); k.quadraticCurveTo(-6, -33, -9.4, -40); k.closePath(); ink(k, '#d9744e', 1.2); },
    hand(k) { circ(k, 11.6, -21, 4.2); ink(k, lin(k, 8, -25, 15, -17, '#ffe3a0', '#a8682a'), 1.2); circ(k, 11.6, -21, 2.2); ink(k, '#f9f5e4', 0.8); },
    hairBack(k) { k.beginPath(); k.moveTo(-11, 4); k.quadraticCurveTo(-14, -11, 0, -12.6); k.quadraticCurveTo(14, -11, 11, 4); k.quadraticCurveTo(0, 9, -11, 4); k.closePath(); ink(k, '#3a2418', 1.3); },
    hairFront(k) { k.beginPath(); k.moveTo(-10.4, 0.6); k.quadraticCurveTo(-10, -11, 0, -11); k.quadraticCurveTo(10, -11, 10.4, 0.6); k.quadraticCurveTo(7, -6, 4, -3.6); k.quadraticCurveTo(1.6, -6, -1.6, -3.4); k.quadraticCurveTo(-5, -6, -10.4, 0.6); k.closePath(); ink(k, '#5a3a28', 1.2); },
    top(k) { rr(k, -11, -9.4, 22, 4.2, 2); ink(k, '#ead9b0', 1.1); k.fillStyle = '#d9744e'; for (let i = -2; i < 3; i++) { circ(k, i * 4, -7.3, 1); k.fill(); } },
  });

  // 汀, someone's left-behind reflection: pale, cool-toned, one long braid; `flip` draws her inside the water
  const drawTing = (c, T) => person(c, T, {
    ph: 3, coat: ['#dfeaff', '#8fa2e0'], sleeve: ['#cddcff', '#93a6e4'], len: -8, flare: 13, legs: ['#7f8cd0', '#5a66b0'], boot: '#4a5298', skin: ['#eaf0ff', '#b4bfe8'],
    hair: ['#7d8fe8', '#4a56b4'], armL: [[-8.6, -36], [-12, -28], [-6, -23]], armR: [[8.6, -36], [12, -28], [6, -23]],
    body(k, t, len) { k.strokeStyle = 'rgba(255,255,255,0.75)'; k.lineWidth = 1; for (let i = 0; i < 4; i++) { k.beginPath(); k.ellipse(0, len - 3 - i * 5, 12 - i, 2.2, 0, 0, Math.PI); k.stroke(); } },
    over(k) { circ(k, 0, -38.6, 2); ink(k, '#fff6c0', 0.9); },
    hairBack(k) { k.beginPath(); k.moveTo(-11, 5); k.quadraticCurveTo(-13, -12, 0, -12); k.quadraticCurveTo(13, -12, 11, 5); k.closePath(); ink(k, '#5563c4', 1.3); const w = Math.sin(T * 1.6) * 2; limb(k, [[8, 5], [12 + w * 0.4, 14], [10 + w, 24], [12 + w * 1.4, 32]], 4, '#7384de'); circ(k, 12 + w * 1.4, 33, 2.2); ink(k, '#fff6c0', 0.9); },
    hairFront(k) { k.beginPath(); k.moveTo(-10.4, 2); k.quadraticCurveTo(-11, -11, 0, -11); k.quadraticCurveTo(11, -11, 10.4, 2); k.quadraticCurveTo(9, -5, 1, -6.6); k.quadraticCurveTo(-7, -5, -10.4, 2); k.closePath(); ink(k, lin(k, -9, -11, 9, 2, '#a4b3ff', '#6271d2'), 1.2); },
  });

  // 陆迟, the navigator who stayed: long storm-blue coat lined with a star chart, greying hair, a hand lamp
  const drawLuchi = (c, T) => person(c, T, {
    ph: 0.9, coat: ['#4f6f94', '#25365c'], sleeve: ['#456488', '#22325a'], len: -7, flare: 13.4, legs: ['#4b4a60', '#2d2c42'], boot: '#5d4030', bootH: 4, skin: ['#f2caa8', '#c48c6c'],
    hair: ['#8b93a6', '#4c5368'], armL: [[-8.6, -36], [-12.8, -27], [-10.6, -19]], armR: [[8.6, -36], [14, -31], [16.4, -36]],
    body(k, t, len) { k.fillStyle = '#e9dcb8'; poly(k, [[-3.2, -42], [3.2, -42], [2.4, len + 3], [-2.4, len + 3]]); k.fill(); k.fillStyle = '#ffe9a0'; poly(k, [[-3.2, -38], [-7.4, -40], [-4.8, len + 3], [-2.4, len + 3]]); k.fill(); k.fillStyle = '#25365c'; [[-4.6, -30], [-4, -22], [-4.2, -14]].forEach((p) => { circ(k, p[0], p[1], 0.8); k.fill(); }); k.fillStyle = '#c9a25a'; k.fillRect(-14, len - 2, 28, 1.6); },
    over(k) { k.beginPath(); k.moveTo(-9, -40); k.quadraticCurveTo(-13, -45, -6, -45.6); k.lineTo(0, -40); k.lineTo(6, -45.6); k.quadraticCurveTo(13, -45, 9, -40); k.quadraticCurveTo(0, -36, -9, -40); k.closePath(); ink(k, '#35507a', 1.2); },
    hand(k) { k.strokeStyle = INK; k.lineWidth = 1.4; circ(k, 17, -40.6, 3); k.stroke(); const f = 0.8 + 0.2 * Math.sin(T * 5); glow(k, 17, -30, 20, '255,222,130', 0.5 * f); rr(k, 12.6, -37, 8.8, 12, 2.6); ink(k, '#ffeeb0', 1.3); star4(k, 17, -31, 4.6 * f, '#ff9f3a', 1); k.fillStyle = '#6d4a2c'; rr(k, 11.8, -38, 10.4, 2.4, 1); ink(k, '#8c6038', 1); rr(k, 11.8, -26.4, 10.4, 2.4, 1); ink(k, '#8c6038', 1); },
    hairBack(k) { k.beginPath(); k.moveTo(-10.4, 3); k.quadraticCurveTo(-13, -11, 0, -12); k.quadraticCurveTo(13, -11, 10.4, 3); k.closePath(); ink(k, '#4c5368', 1.3); },
    hairFront(k) { k.beginPath(); k.moveTo(-10.4, 0); k.quadraticCurveTo(-12, -12, 2, -12.4); k.quadraticCurveTo(12, -11.6, 10.4, 0); k.quadraticCurveTo(8.6, -5, 6, -5.6); k.quadraticCurveTo(-1, -5, -5, -8); k.quadraticCurveTo(-8.6, -4, -10.4, 0); k.closePath(); ink(k, lin(k, -10, -12, 9, 0, '#c3c9d6', '#5b6278'), 1.2); k.strokeStyle = 'rgba(90,98,120,0.55)'; k.lineWidth = 0.8; for (let i = -3; i <= 3; i++) line(k, i * 1.6, 7.4, i * 1.5, 8.6); },
  });

  // ---------- objects ----------
  function drawLetter(c, t, k) { // k: height above the ground
    shadow(c, 9); c.translate(0, -12 - k * 34 + Math.sin(t * 3) * 1.6); c.rotate(Math.sin(t * 2.1) * 0.16 + k * Math.sin(t * 13) * 0.5);
    glow(c, 0, 0, 22, '255,244,190', 0.5); rr(c, -12, -8, 24, 16, 1.6); ink(c, lin(c, -12, -8, 12, 8, '#ffffff', '#e8dcc0'), 1.4);
    c.strokeStyle = '#a99878'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-11, -7); c.lineTo(0, 1.6); c.lineTo(11, -7); c.stroke(); circ(c, 0, 1.4, 2.6); ink(c, '#e0604e', 0.9);
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.4; for (let i = 0; i < 2; i++) { const s = ((t * 1.4 + i * 0.5) % 1); c.globalAlpha = 1 - s; line(c, -16 - s * 12, -3 + i * 7, -21 - s * 14, -3 + i * 7); }
  }
  const drawPost = (lit) => (c, t) => { // wind-mail post: a brass funnel on a pole with a little door
    shadow(c, 13); rr(c, -2.6, -34, 5.2, 34, 1.5); ink(c, lin(c, -3, 0, 3, 0, '#a07850', '#5e4230'), 1.3);
    if (lit) glow(c, 0, -46, 34, '180,240,255', 0.4 + 0.15 * Math.sin(t * 3));
    rr(c, -14, -57, 28, 25, 6); ink(c, lin(c, -14, -57, 14, -32, '#7ed0c4', '#2e7c80'), 1.5); rr(c, -9, -50, 18, 5, 2.4); ink(c, '#173c48', 1); c.fillStyle = 'rgba(255,255,255,0.35)'; rr(c, -11, -55, 3, 16, 1.5); c.fill();
    c.strokeStyle = '#fff3d2'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-6, -38); c.quadraticCurveTo(-1, -43, 3, -39); c.quadraticCurveTo(6, -36, 8, -39); c.stroke();
    c.save(); c.translate(0, -57); c.rotate(Math.sin(t * 1.5) * 0.3); c.strokeStyle = INK; c.lineWidth = 1.6; line(c, 0, 0, 0, -10); poly(c, [[-9, -13], [6, -13], [11, -10], [6, -7], [-9, -7], [-6, -10]]); ink(c, '#ffb45e', 1.2); c.restore();
  };
  const drawRack = (t0, flying) => (c, t) => { // 不落地 on its launch stand, or in the air
    if (!flying) { shadow(c, 34); c.strokeStyle = INK; c.lineWidth = 5; line(c, -22, 0, -4, -26); line(c, 22, 0, 4, -26); c.strokeStyle = '#a07850'; c.lineWidth = 2.6; line(c, -22, 0, -4, -26); line(c, 22, 0, 4, -26); }
    c.save(); c.translate(0, -34 + Math.sin(t * 1.6) * 1.6); c.rotate(Math.sin(t * 1.1) * 0.03);
    for (const s of [-1, 1]) {
      c.save(); c.scale(s, 1); c.beginPath(); c.moveTo(0, -4); c.quadraticCurveTo(26, -26, 58, -14); c.quadraticCurveTo(44, -8, 40, 2); c.quadraticCurveTo(30, -3, 24, 7); c.quadraticCurveTo(12, 0, 0, 8); c.closePath(); ink(c, lin(c, 0, -20, 50, 6, '#fff8e6', s > 0 ? '#8cc6c4' : '#b9dcd4'), 1.5);
      c.strokeStyle = 'rgba(60,96,110,0.55)'; c.lineWidth = 1.1; line(c, 2, 0, 52, -13); line(c, 14, -4, 24, 6); line(c, 27, -7, 40, 1); c.fillStyle = '#d9605a'; poly(c, [[44, -13], [58, -14], [48, -9]]); c.fill(); c.restore();
    }
    ell(c, 0, 0, 6.5, 11); ink(c, lin(c, -6, -10, 6, 10, '#c85a62', '#74273a'), 1.4); circ(c, 0, -3, 2.6); const p = t0 ? 0.6 + 0.4 * Math.sin(t * 5) : 0.15; ink(c, p > 0.3 ? '#ffe86a' : '#5a6488', 1); if (t0) glow(c, 0, -3, 14, '255,232,106', 0.5 * p); c.restore();
  };
  const drawGust = (c, t) => { // where the air rises
    for (let i = 0; i < 4; i++) { const k = (t * 0.5 + i / 4) % 1; c.globalAlpha = Math.sin(k * Math.PI) * 0.8; c.strokeStyle = i % 2 ? '#ffffff' : '#bff6ec'; c.lineWidth = 2; c.beginPath(); c.ellipse(Math.sin(k * 7 + i) * 4, -k * 62, 22 - k * 11, 7 - k * 3, 0, 0.3, Math.PI * 1.5); c.stroke(); }
  };
  const drawRipple = (hot) => (c, t) => { for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; c.globalAlpha = (1 - k) * 0.85; c.strokeStyle = hot ? '#ffe9a0' : '#c9d6ff'; c.lineWidth = 1.8; ell(c, 0, 0, 6 + k * 26, 2 + k * 8); c.stroke(); } c.globalAlpha = 0.9; star4(c, 0, -14 + Math.sin(t * 2.4) * 3, 7, hot ? '#ffe9a0' : '#dfe8ff', 0.6 + 0.4 * Math.sin(t * 4)); };
  function drawHush(c, t) { // a bubble with a sound asleep inside
    shadow(c, 12); c.translate(0, -26 + Math.sin(t * 2) * 3); glow(c, 0, 0, 34, '150,220,255', 0.4);
    const g = c.createRadialGradient(-6, -7, 1, 0, 0, 18); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.4, 'rgba(160,210,255,0.28)'); g.addColorStop(1, 'rgba(190,150,255,0.55)'); circ(c, 0, 0, 17 + Math.sin(t * 3) * 0.7); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(240,250,255,0.9)'; c.lineWidth = 1.4; c.stroke();
    c.strokeStyle = '#fff6c0'; c.lineWidth = 2; c.beginPath(); for (let i = -9; i <= 9; i++) c.lineTo(i, Math.sin(i * 0.9 + t * 6) * 5 * Math.cos(i / 6.2)); c.stroke();
  }
  const drawBeacon = (on) => (c, t) => { // 陆迟's echo beacon: a squat shell of plates with a spiral aerial, half buried
    shadow(c, 20); if (on) glow(c, 0, -34, 40, '255,226,130', 0.4 + 0.15 * Math.sin(t * 4));
    poly(c, [[-18, 0], [-14, -16], [14, -16], [18, 0]]); ink(c, lin(c, -18, -16, 18, 0, '#93a4c8', '#46547e'), 1.5); c.strokeStyle = 'rgba(20,28,60,0.5)'; c.lineWidth = 1.1; line(c, -6, -15, -8, -1); line(c, 6, -15, 8, -1);
    ell(c, 0, -16, 12, 5); ink(c, '#2c3860', 1.3); c.strokeStyle = INK; c.lineWidth = 3.6; c.beginPath(); for (let a = 0; a < 15; a++) c.lineTo(Math.sin(a * 0.9) * (9 - a * 0.5), -17 - a * 2.1); c.stroke(); c.strokeStyle = on ? '#ffe27a' : '#aeb9d8'; c.lineWidth = 1.8; c.stroke();
    circ(c, 0, -50, 4); ink(c, on ? '#fff3b0' : '#5a6488', 1.2); star4(c, 0, -8, 4.5, '#ffe27a', on ? 1 : 0.35); c.fillStyle = '#6a8f5a'; ell(c, -14, -1, 7, 2.6); c.fill(); ell(c, 12, 0, 8, 2.4); c.fill();
  };
  function drawScope(c, t) {
    shadow(c, 16); c.strokeStyle = INK; c.lineWidth = 4.4; [[-12, 0], [0, 1], [12, 0]].forEach((p) => line(c, 0, -30, p[0], p[1])); c.strokeStyle = '#a07850'; c.lineWidth = 2.2; [[-12, 0], [0, 1], [12, 0]].forEach((p) => line(c, 0, -30, p[0], p[1]));
    c.save(); c.translate(0, -34); c.rotate(-0.55); rr(c, -20, -5, 24, 10, 2); ink(c, lin(c, 0, -5, 0, 5, '#f0c878', '#94602a'), 1.4); rr(c, 2, -7, 22, 14, 2); ink(c, lin(c, 0, -7, 0, 7, '#5d86b0', '#2a4468'), 1.4); rr(c, 22, -8.4, 4, 16.8, 1.5); ink(c, '#f0c878', 1.2); rr(c, -25, -3.4, 6, 6.8, 1.4); ink(c, '#2a3050', 1.1); c.restore();
    star4(c, 20, -58, 5, '#fff6c0', 0.5 + 0.5 * Math.sin(t * 3));
  }
  const drawTea = (kind) => (c, t) => { // 0: tight bud, 1: one bud and two leaves, 2: old broad leaves
    shadow(c, 18); const sway = Math.sin(t * 1.4 + kind) * 0.03;
    c.beginPath(); c.moveTo(-20, 0); c.quadraticCurveTo(-26, -16, -12, -21); c.quadraticCurveTo(0, -31, 13, -21); c.quadraticCurveTo(26, -15, 20, 0); c.quadraticCurveTo(0, 5, -20, 0); c.closePath(); ink(c, lin(c, -18, -26, 18, 0, '#5fa86a', '#20584a'), 1.5);
    c.fillStyle = 'rgba(180,240,170,0.35)'; [[-9, -14], [4, -19], [11, -9], [-3, -7]].forEach((p) => { ell(c, p[0], p[1], 4, 2.2, 0.5); c.fill(); });
    const leaf = (x, y, a, l, w, col) => { c.save(); c.translate(x, y); c.rotate(a + sway); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(w, -l * 0.5, 0, -l); c.quadraticCurveTo(-w, -l * 0.5, 0, 0); c.closePath(); ink(c, col, 1.1); c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 0.8; line(c, 0, -2, 0, -l + 3); c.restore(); };
    for (const x of [-10, 2, 12]) {
      c.strokeStyle = '#2f6a48'; c.lineWidth = 2; line(c, x, -20, x, -31);
      if (kind === 0) leaf(x, -30, 0, 9, 3, '#c8f08a');
      else if (kind === 1) { leaf(x, -29, -0.95, 13, 4.6, '#a4e47a'); leaf(x, -29, 0.95, 13, 4.6, '#8fd86e'); leaf(x, -30, 0, 13, 3, '#f1ffc0'); }
      else for (const a of [-1.3, -0.5, 0.4, 1.2]) leaf(x, -27, a, 15, 7, '#3f8a5a');
    }
    if (kind === 1) star4(c, 2, -46, 3.5, '#f6ffd0', 0.5 + 0.5 * Math.sin(t * 3));
  };
  // the seventh locker of the hangar
  function drawLocker(c, t) {
    const n = G.PLANET_ORDER.filter(boss).length, open = v('c') > 0, knock = v('c') < 9 && wantLocker() ? Math.max(0, Math.sin(t * 9)) * ((t % 2.6) < 1.1 ? 1 : 0) : 0;
    shadow(c, 38); c.translate(knock * 1.2, 0);
    rr(c, -31, -112, 62, 110, 6); ink(c, lin(c, -31, -112, 31, 0, '#7f96b8', '#33436c'), 1.8); rr(c, -25, -105, 50, 96, 4); ink(c, lin(c, -25, -105, 25, -9, '#5a7096', '#2a375c'), 1.4);
    c.fillStyle = 'rgba(255,255,255,0.14)'; poly(c, [[-22, -102], [-10, -102], [-20, -12], [-23, -12]]); c.fill();
    c.fillStyle = 'rgba(170,110,60,0.35)'; ell(c, 20, -14, 8, 5); c.fill(); ell(c, -22, -100, 5, 7); c.fill();
    const H = [[-15, -62], [-10, -78], [0, -88], [10, -78], [15, -62], [7, -48], [-7, -48]]; // seven star-shaped holes in a ring
    H.forEach((p, i) => { const on = i < n; if (on) glow(c, p[0], p[1], 11, '255,226,122', 0.55 + 0.2 * Math.sin(t * 3 + i)); star4(c, p[0], p[1], 6.4, '#141b38', 1); star4(c, p[0], p[1], 5, on ? '#ffe27a' : '#4c5c84', 1); });
    circ(c, 0, -66, 6); ink(c, n === 7 ? '#fff3b0' : '#1c2748', 1.2); c.fillStyle = '#ffe27a'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText('6', 0, -63);
    rr(c, 14, -36, 5, 12, 2); ink(c, '#d8b06a', 1.1);
    for (let i = 0; i < 3; i++) { const o = i === 0 && open ? 5 : 0; rr(c, -20 - o, -36 + i * 9 + (o ? 1 : 0), 30, 7, 1.6); ink(c, o ? '#93a9cc' : '#42547e', 1.1); c.fillStyle = '#d8b06a'; c.fillRect(-9 - o, -33.4 + i * 9, 8, 1.8); }
    if (knock > 0.4) { c.strokeStyle = '#ffe9a0'; c.lineWidth = 2; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { c.globalAlpha = knock * (0.9 - i * 0.4); c.beginPath(); c.arc(s * (34 + i * 7), -70, 9, s > 0 ? -0.9 : Math.PI - 0.9, s > 0 ? 0.9 : Math.PI + 0.9); c.stroke(); } }
  }
  function drawKettle(c, t) { // a trolley with a kettle and a row of cups
    shadow(c, 26); c.strokeStyle = INK; c.lineWidth = 3; line(c, -20, -4, -20, -28); line(c, 20, -4, 20, -28); circ(c, -20, -3, 3); ink(c, '#5a6488', 1); circ(c, 20, -3, 3); ink(c, '#5a6488', 1); rr(c, -25, -32, 50, 6, 2); ink(c, '#c08a58', 1.4); rr(c, -22, -14, 44, 4, 2); ink(c, '#9a6a42', 1.2);
    c.beginPath(); c.moveTo(-17, -33); c.quadraticCurveTo(-19, -52, -8, -52); c.quadraticCurveTo(3, -52, 1, -33); c.closePath(); ink(c, lin(c, -17, -52, 2, -33, '#f0b45e', '#b05e34'), 1.4); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(-8, -52, 7, Math.PI, 0); c.stroke(); limb(c, [[1, -42], [7, -47]], 2.6, '#c87a42');
    for (let i = 0; i < 6; i++) { const x = -18 + i * 7.2; rr(c, x - 2.4, -20, 5, 5.4, 1.4); ink(c, i === 5 ? '#ffe27a' : '#eef3ff', 0.9); }
    c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1.6; const s = Math.sin(t * 2) * 2; c.beginPath(); c.moveTo(8, -50); c.quadraticCurveTo(10 + s, -56, 7, -61); c.quadraticCurveTo(5 - s, -66, 9, -70); c.stroke();
  }
  function drawFile(c, t) { // a tray of old medical files
    shadow(c, 22); rr(c, -19, -30, 38, 30, 3); ink(c, lin(c, -19, -30, 19, 0, '#e8f0fa', '#9fb4d0'), 1.5); for (let i = 0; i < 2; i++) { rr(c, -15, -27 + i * 13, 30, 10, 2); ink(c, '#c8d8ec', 1.1); c.fillStyle = '#ff9db0'; c.fillRect(-4, -23 + i * 13, 8, 2); }
    for (let i = 0; i < 5; i++) { c.save(); c.translate(-12 + i * 6, -30); c.rotate((i - 2) * 0.05); rr(c, -2.4, -14, 5, 15, 1); ink(c, ['#7cc6e8', '#ffd98a', '#a7e0b8', '#7cc6e8', '#d8dbe8'][i], 1); c.restore(); } star4(c, 13, -48, 4, '#ffe27a', 0.5 + 0.5 * Math.sin(t * 3));
  }
  function drawBook(c, t) { // a notebook on a stand
    shadow(c, 17); c.strokeStyle = INK; c.lineWidth = 5; line(c, 0, 0, 0, -30); c.strokeStyle = '#8c6038'; c.lineWidth = 2.6; line(c, 0, 0, 0, -30); rr(c, -11, -3, 22, 4, 2); ink(c, '#8c6038', 1.1);
    c.save(); c.translate(0, -36); for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.beginPath(); c.moveTo(0, 3); c.quadraticCurveTo(10, -3, 20, 2); c.lineTo(18, -14); c.quadraticCurveTo(9, -18, 0, -12); c.closePath(); ink(c, s > 0 ? '#fff6dc' : '#efe2c0', 1.3); c.restore(); }
    c.strokeStyle = '#8f7a5a'; c.lineWidth = 0.9; for (let i = 0; i < 3; i++) { line(c, -15, -8 + i * 3.4, -4, -9 + i * 3.4); } star4(c, 9, -7, 4.6, '#5a7fc0', 0.9); c.restore(); star4(c, 12, -62, 3.5, '#fff6c0', 0.5 + 0.5 * Math.sin(t * 2.6));
  }
  function drawSeat(c, t) { // the second pilot's chair
    shadow(c, 24); rr(c, -4, -20, 8, 17, 2); ink(c, '#46547e', 1.3); ell(c, 0, -2, 15, 4.4); ink(c, '#5a6a96', 1.4); c.beginPath(); c.moveTo(-16, -26); c.quadraticCurveTo(-20, -72, -8, -78); c.quadraticCurveTo(0, -82, 8, -78); c.quadraticCurveTo(20, -72, 16, -26); c.closePath(); ink(c, lin(c, -16, -78, 16, -26, '#4f8f9c', '#22475e'), 1.6);
    c.strokeStyle = 'rgba(255,226,140,0.7)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-11, -30); c.quadraticCurveTo(-14, -66, -5, -72); c.moveTo(11, -30); c.quadraticCurveTo(14, -66, 5, -72); c.stroke(); star4(c, 0, -62, 6, '#ffe27a', 0.9);
    rr(c, -20, -30, 40, 11, 5); ink(c, lin(c, 0, -30, 0, -19, '#63a6b0', '#2c5a70'), 1.5); for (const s of [-1, 1]) { rr(c, s * 21 - 4, -42, 8, 20, 3); ink(c, '#35607a', 1.3); }
    c.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 3; i++) { const k = (t * 0.2 + i * 0.33) % 1; circ(c, -8 + i * 8, -46 - k * 26, 0.9 * (1 - k) + 0.2); c.fill(); }
  }
  const drawTable = (c, t) => { // six cups at last
    shadow(c, 46); for (const s of [-1, 1]) { rr(c, s * 34 - 3, -22, 6, 22, 2); ink(c, '#7a5032', 1.3); } ell(c, 0, -25, 46, 12); ink(c, lin(c, -40, -36, 40, -14, '#c89058', '#8a5832'), 1.6); ell(c, 0, -27, 38, 8.6); c.fillStyle = 'rgba(255,240,200,0.25)'; c.fill();
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.4, x = Math.cos(a) * 28, y = -28 + Math.sin(a) * 6; rr(c, x - 4, y - 7, 8, 8, 2); ink(c, i === 1 ? '#ffe27a' : '#f2f6ff', 1.1); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1.3; const s = Math.sin(t * 2 + i) * 2; c.beginPath(); c.moveTo(x, y - 9); c.quadraticCurveTo(x + s, y - 14, x, y - 19); c.stroke(); }
    ell(c, 0, -34, 9, 8); ink(c, lin(c, -8, -42, 8, -26, '#8fc0b0', '#3c7a74'), 1.4); limb(c, [[8, -34], [14, -39]], 2.4, '#5a9a8e'); circ(c, 0, -43, 2); ink(c, '#ffe27a', 1);
  };
  const crit = (sp, size, o) => (c, t) => G.drawCreature(c, sp, 0, (o && o.dy) || 0, size, Object.assign({ t }, o));
  const people = (c, t, kind) => G.drawNPC(c, kind, 0, 0, t);

  // entry builders
  const E = (id, x, y, draw, onClick, o) => Object.assign({ id: 'tc_' + id, x, y, hw: 24, h: 72, draw: at(x, y, draw), onClick }, o);

  // =====================================================================
  // 穹风星 · 风里的信 (p: 0 new · 1 catch five letters · 2 bring them back · 3 find the right post · 4 tell 鹊七 · 5 done)
  // =====================================================================
  const QQ = LL('风邮差 鹊七', 'Windmail Courier Maggie');
  const LETTERS = [ // [area, resting places, what the envelope says]
    ['aeris_1', [[175, 482], [325, 432], [400, 535]], LL('「给灯塔上的风车：你转得太快了，我睡不着。」', '"To the windmill on the lighthouse: you spin too fast. I can\'t sleep."')],
    ['aeris_1', [[800, 474], [790, 398], [836, 506]], LL('「寄给三年后的我：伞修好了吗？」', '"To myself, three years from now: did you ever get the umbrella mended?"')],
    ['aeris_2', [[420, 480], [500, 500], [560, 530]], LL('「衡风收：你的扳手在我这儿，我不打算还。」', '"To Vane: I have your wrench, and I don\'t plan to give it back."')],
    ['aeris_2', [[735, 476], [820, 500], [775, 412]], LL('「妈妈：我在浮岛上学会了睡午觉。」', '"Mom: up on the floating isles, I\'ve learned to take naps."')],
    ['aeris_3', [[210, 498], [345, 432], [540, 505]], LL('（没有收信人，没有地址。信封背面画着一幅画。）', '(No name, no address. On the back of the envelope is a drawing.)')],
  ];
  const REST = 3.4, FLIT = 0.9;
  function letterAt(i, t) {
    const P = LETTERS[i][1], T = (t + i * 1.7) / (REST + FLIT), n = Math.floor(T), u = (T - n) * (REST + FLIT), a = P[n % 3], b = P[(n + 1) % 3];
    if (u < REST) return { x: a[0], y: a[1], k: 0 };
    const k = (u - REST) / FLIT, e = k * k * (3 - 2 * k); return { x: a[0] + (b[0] - a[0]) * e, y: a[1] + (b[1] - a[1]) * e, k: Math.sin(k * Math.PI) };
  }
  const nLetters = () => LETTERS.filter((_, i) => S()['pl' + i]).length;
  function clickLetter(i) {
    const p = pl(), q = letterAt(i, G.t); if (!p || v('p') !== 1 || v('pl' + i)) return;
    if (q.k > 0 || dist(p, q) > 80) { G.fx.text(p.x, p.y - 66, LL('被风卷走了！', 'The wind took it!'), '#cfe8ff'); snd('wind'); return; }
    sfx('coin'); snd('leaf'); G.fx.burst(q.x, q.y - 12, '#fff3c0', 12); set({ ['pl' + i]: 1 });
    const n = nLetters(); say([LETTERS[i][2]], () => { if (n >= 5) { set({ p: 2 }); G.ui.toast(LL('五封信都追回来了，去云阶码头交给鹊七。', 'All five letters are back. Take them to Maggie at Cloudstep Dock.'), 3000); } else G.ui.toast(LL(`追回的信：${n} / 5`, `Letters recovered: ${n} / 5`)); });
  }
  function letterPicture(c) { // what is drawn on the back of the envelope: the great ring over the west bridge
    c.fillStyle = '#f6ecd2'; c.fillRect(0, 0, 420, 210); c.strokeStyle = '#6a5a7a'; c.lineWidth = 2.2; c.globalAlpha = 0.9;
    circ(c, 185, 78, 58); c.stroke(); circ(c, 185, 78, 46); c.stroke(); for (let i = 0; i < 5; i++) { const x = 160 + i * 12; line(c, x, 38, x, 56 + (i % 2) * 9); rr(c, x - 2.4, 56 + (i % 2) * 9, 4.8, 15, 2); c.stroke(); }
    c.fillStyle = 'rgba(240,150,90,0.55)'; circ(c, 185, 88, 24); c.fill(); for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(30 + i * 90, 146, 34, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    c.beginPath(); c.moveTo(120, 160); c.quadraticCurveTo(165, 176, 210, 160); c.moveTo(120, 178); c.quadraticCurveTo(165, 194, 210, 178); c.stroke(); for (let i = 0; i < 7; i++) line(c, 126 + i * 13, 163 + Math.sin(i / 6 * Math.PI) * 7, 126 + i * 13, 181 + Math.sin(i / 6 * Math.PI) * 7);
    c.strokeStyle = '#c0503e'; c.lineWidth = 3; line(c, 232, 158, 248, 174); line(c, 248, 158, 232, 174); c.globalAlpha = 1;
  }
  const showPicture = (done) => canvasModal({
    title: LL('信封背面的画', 'The Drawing on the Envelope'), w: 420, h: 210, draw: letterPicture, onClose: done,
    body: el('p', { style: 'text-align:center;line-height:1.9;margin:12px 0 0', html: LL('「圆圆的大耳朵听着落日，<br>木桥躺在它脚边。<br>过了桥就是我家，伸手能摸到云。」', '"A big round ear listens to the sunset,<br>a wooden bridge lies at its feet.<br>Across the bridge is my home, where you can touch the clouds."') }),
    buttons: [{ label: LL('记住了', 'Got It'), primary: true }],
  });
  function talkQueqi() {
    const p = v('p');
    if (p === 0) return say([
      QQ + LL('|让一让让一让！啊——不用让了，已经飞走了。', '|Out of the way, out of the way! Oh. Never mind. It\'s already flown off.'),
      QQ + LL('|我是鹊七，风邮局的。今天二十三封信，送出去十八封，剩下五封……包自己开了。', '|I\'m Maggie, from the wind post. Twenty-three letters today. Eighteen delivered, and the other five... the bag opened by itself.'),
      QQ + LL('|不是我没扣好！扣子是从外面被拨开的。你信吗？反正局长不信。', '|It\'s not that I forgot to button it! Somebody undid it from the outside. Do you believe me? The postmaster doesn\'t.'),
      QQ + LL('|信在三座岛上乱飘。风卷着的时候抓不住，等它歇下来，你再伸手。', '|The letters are drifting all over three islands. You can\'t catch one while the wind has it. Wait for it to settle, then reach out.'),
    ], () => { set({ p: 1 }); G.ui.toast(LL('去穹风星的三个区域，追回五封被风吹走的信。', 'Go through the three areas of Aeria and recover the five letters the wind took.'), 3400); });
    if (p === 1) return say([QQ + LL(`|追回 ${nLetters()} 封了！还差 ${5 - nLetters()} 封。`, `|${nLetters()} back already! ${5 - nLetters()} to go.`), QQ + LL('|码头两封，长廊两封，还有一封胆子最大，飞到山顶去了。', '|Two at the dock, two on the walk, and the boldest of them all flew up to the peak.')]);
    if (p === 2) return say([
      QQ + LL('|一、二、三、四……四封我认得。第五封，没有名字。', '|One, two, three, four... Those four I know. The fifth has no name on it.'),
      QQ + LL('|这种信我见过。老邮差交班的时候说：「每个月会有一封没地址的，照着画送。」', '|I\'ve seen letters like this. When the old courier handed over the round, he said, "Once a month there\'ll be one with no address. Deliver it by the picture."'),
      QQ + LL('|可他上个月才说完，就退休搬到山下去了。我……把这事忘了。三个月没送。', '|But he\'d barely finished saying so when he retired and moved down the mountain. And I... forgot all about it. Three months without a delivery.'),
      QQ + LL('|画在这儿，你眼力好，帮我看看？这上面的地方，应该就立着一座风信筒。', '|Here\'s the picture. You have good eyes, will you take a look for me? The place in it ought to have a wind-mail tube.'),
    ], () => showPicture(() => set({ p: 3 })));
    if (p === 3) return choose(LL('鹊七把信递过来', 'Maggie holds out the letter'), LL('「再看一眼画？找到画里的地方，把信投进那里的风信筒。」', '"Another look at the picture? Find the place it shows, and drop the letter into the wind-mail tube there."'), [[LL('看看画', 'See Picture'), () => showPicture()], [LL('我去找', 'I\'ll Find It'), () => {}]]);
    if (p === 4) return say([
      QQ + LL('|所以，拨开我扣子的……就是收信的这位？', '|So the one who undid my button... was the one the letter was for?'),
      LL('雾缕蛇从你肩后探出头，尾尖一勾，又把鹊七的包拨开了。', 'Wispent peers out from behind your shoulder, hooks the tip of its tail, and undoes Maggie\'s bag again.'),
      QQ + LL('|啊！人赃并获！', '|Ha! Caught in the act!'),
      QQ + LL('|……它不是想偷信。它只是翻一翻，看有没有自己的。翻了三个月。', '|...It wasn\'t trying to steal letters. It was only looking through them for one of its own. For three months.'),
      QQ + LL('|信我替它念了。「我走不动山路了，往后会有个毛毛躁躁的姑娘来。别生她的气，她会记得的。」', '|I read the letter out to it. "I can\'t manage the mountain road any more. From now on a scatterbrained young lady will come. Don\'t be cross with her. She\'ll remember."'),
      QQ + LL('|呜。我记得了。我真的记得了。', '|Sniff. I\'ve got it now. I really have.'),
      QQ + LL('|它好像想跟你走。邮局有规矩：信送到了，要有回执。那它就叫「回执」吧！', '|I think it wants to go with you. The post office has a rule: when a letter is delivered, you need a receipt. So let\'s call it Receipt!'),
    ], () => { join('gale_3a', 29, { nick: LL('回执', 'Receipt'), iv: 31 }); set({ p: 5 }); });
    say([G.pick([QQ + LL('|今天三十一封，三十一封都在。扣子我换成了双层的。', '|Thirty-one letters today, and all thirty-one still here. I\'ve changed to a double button.'), QQ + LL('|画上的那座信筒，我每个月还是会去看一眼。空的也去。', '|I still go and check the tube in the picture every month. Even when there\'s nothing to bring.'), QQ + LL('|回执还好吗？它要是翻你的背包，那是在找信，别骂它。', '|How is Receipt? If it goes through your bag, it\'s only looking for letters. Don\'t scold it.')])]);
  }
  const POSTS = { aeris_1: [[806, 408, 0]], aeris_2: [[374, 424, 1], [728, 392, 0]], aeris_3: [[352, 484, 0]] };
  function clickPost(ok) {
    if (v('p') !== 3) return say([LL('一座风信筒。风从里面穿过去，吹出一声很轻的哨音。', 'A wind-mail tube. The wind passes through it and blows a very soft whistle.')]);
    if (!ok) { snd('wind'); return say([LL('你抬头看了看四周，又低头看了看画。', 'You look up at the view around you, then down at the picture.'), LL('不像。这里没有那只「听落日的大耳朵」。', 'Not quite. There is no big ear listening to the sunset here.')]); }
    snd('chime'); say([
      LL('头顶是巨大的风环，铃管挂了一排，落日正从正中央穿过来。就是这里。', 'Overhead is a huge ring of wind, hung with a row of chimes, and the setting sun is coming straight through the middle. This is the place.'),
      LL('你把信投进去。没有落底的声音。', 'You drop the letter in. You never hear it land.'),
      LL('……一条薄荷色的小天蛇从信筒里慢慢升起来，把信抱在怀里。', '...A small mint-colored sky serpent rises slowly out of the tube, hugging the letter.'),
      LL('它展开信纸，一个字也不认得，却看了很久很久。', 'It unfolds the page. It can\'t read a single word, yet it looks at it for a long, long time.'),
      LL('信筒底下铺着厚厚一层旧信封，每一封背面都画着同一幅画。最上面，是一枚鹊七的铜扣子。', 'The bottom of the tube is thick with old envelopes, and every one has the same picture on the back. On top of them lies one of Maggie\'s copper buttons.'),
      LL('它叼起铜扣子，绕着你转了一圈，不走了。', 'It picks up the copper button in its mouth, circles you once, and stays.'),
    ], () => { set({ p: 4 }); G.ui.toast(LL('带着它回云阶码头找鹊七。', 'Take it back to Maggie at Cloudstep Dock.'), 3000); });
  }

  // =====================================================================
  // 穹风星 · 不落地 (w: 0 new · 1 bring a 雷 creature · 2 walk the chick to the wind · 3 duel · 4 watch him fly · 5 done)
  // =====================================================================
  const NY = LL('停飞的滑翔手 聂野', 'Grounded Glider Wilder'), GUST = { x: 424, y: 414 };
  function talkNieye2() { // 浮岛长廊
    const w = v('w');
    if (w === 0) return say([
      NY + LL('|别碰那根弦。碰断了，你赔不起；没碰断，我还得谢你。', '|Don\'t touch that string. If you break it, you can\'t afford it. If you don\'t, I\'ll have to thank you.'),
      NY + LL('|这副翼叫「不落地」。上一副叫「稳得很」。', '|This wing is called "Never Land". The last one was called "Rock Steady".'),
      LL('他抬了抬右臂的支架，算是解释了「稳得很」的下场。', 'He lifts the brace on his right arm a little, which explains what became of "Rock Steady".'),
      NY + LL('|骨架、蒙布都好了，差线圈里一口气。穹风星的电太软，得让雷系星灵亲自咬一口。', '|The frame\'s done, the cloth\'s done. All it lacks is a breath of life in the coil. Aeria\'s current is too gentle. It needs a Bolt Lumen to bite it in person.'),
      NY + LL('|你队里有雷系的，就带来。没有的话，山顶那堆遗落风标附近，偶尔有几只。', '|If you have a Bolt type in your team, bring it over. If not, a few turn up now and then near that heap of lost wind vanes on the peak.'),
    ], () => set({ w: 1 }));
    if (w === 1) {
      const m = elMon('bolt'); if (!m) return say([NY + LL('|没有雷系星灵。队伍里要有一只站着的才行。', '|No Bolt Lumen. You\'ll need one in the team, and on its feet.'), NY + LL('|山顶「遗落风标」附近碰碰运气，或者回霆云星。不急，我都等三年了。', '|Try your luck near the Lost Wind Vane on the peak, or go back to Volta. No rush. I\'ve been waiting three years already.')]);
      snd('zap'); return say([
        LL(`${G.monName(m)}凑过去，对着线圈轻轻一咬。翼骨从头亮到尾，嗡了一声。`, `${G.monName(m)} leans in and gives the coil a gentle bite. The wing lights up from one end of its frame to the other, with a hum.`),
        NY + LL('|……响了。', '|...It sang.'),
        LL('工作台底下也响了一声。一只翠翎雏钻出来，站到聂野的靴子上。', 'Something under the workbench sings out too. A Jadechick crawls out and climbs onto Wilder\'s boot.'),
        NY + LL('|它在翼架里破的壳，睁眼第一个看见我。现在它觉得，鸟就是不飞的。', '|It hatched in the wing rack. I was the first thing it saw. Now it thinks birds don\'t fly.'),
        NY + LL('|它得去山顶的风口看一眼。我腿脚不便，你带它去。', '|It needs one look at the wind gap on the peak. My legs aren\'t up to it. You take it.'),
        LL('（他的腿好好的。）', '(There is nothing wrong with his legs.)'),
        NY + LL('|它走得慢，胆子小。你走远了，它就原地坐下；有野生星灵凑近，它会僵住。等等它。', '|It walks slowly and it scares easily. Get too far ahead and it\'ll sit down where it is. If a wild Lumen comes near, it\'ll freeze. Wait for it.'),
      ], () => { set({ w: 2, wa: 'aeris_2' }); chick = null; G.ui.toast(LL('慢慢走，把翠翎雏带到苍穹之巅的风口。', 'Walk slowly, and bring Jadechick to the wind gap on Firmament Peak.'), 3400); });
    }
    if (w === 2) return say([NY + LL('|风口在山顶，那只大风眼的南沿。', '|The gap\'s on the peak, on the south rim of that big wind eye.'), NY + LL('|我不去。我还有活儿。', '|I\'m not going. I have work to do.')]);
  }
  function talkNieye3() { // 苍穹之巅
    const w = v('w');
    if (w === 3) return choose(LL('聂野', 'Wilder'), LL('「我这副翼，三年前就修好了。\n每天拆一颗螺丝，再装回去，就不用飞。」\n\n「陪我打一场。你赢了，我今天飞。我赢了，我明天飞。」', '"I finished mending this wing of mine three years ago.\nEvery day I take out one screw and put it back in, so I don\'t have to fly."\n\n"Have a match with me. If you win, I fly today. If I win, I fly tomorrow."'), [[LL('来吧', 'Let\'s Go'), () => duel(LL('滑翔手 聂野', 'Glider Wilder'), [['plain_2b', 42], ['bolt_1c', 43], ['gale_2c', 44]], { theme: 'sky', variant: 2, seed: 677 },
      () => { set({ w: 4 }); say([NY + LL('|痛快。', '|That was good.'), NY + LL('|……行。今天就今天。', '|...All right. Today it is.')]); },
      () => say([NY + LL('（通讯）|那我明天飞。', ' (Comms)|Then I\'ll fly tomorrow.'), NY + LL('（通讯）|养好了再上来。别让我真的拖到明天。', ' (Comms)|Get them mended and come back up. Don\'t let me really put it off till tomorrow.')]))], [LL('我准备一下', 'Get Ready'), () => {}]]);
    if (w === 4) return say([
      LL('聂野扣上最后一颗螺丝，把扳手递给你。', 'Wilder fastens the last screw and hands you the wrench.'),
      NY + LL('|拿着。省得我又拆。', '|Take it. Saves me undoing it again.'),
      LL('他助跑了三步，第四步没有踩到地。', 'He runs three steps. The fourth never touches the ground.'),
      LL('「不落地」斜着切进风里，沉了一下，又稳稳抬起来。翠翎雏在他旁边，扑得比谁都响。', '"Never Land" cuts into the wind at a slant, sinks a little, then rises, steady. Beside him Jadechick flaps louder than anyone.'),
      LL('过了很久，他落在你面前，脸上有一道风吹出来的印子。', 'A long time later he lands in front of you, with a line across his face where the wind has been.'),
      NY + LL('|名字起错了。落地也挺好的，落地才能再来一次。', '|I gave it the wrong name. Landing\'s fine too. You have to land before you can go again.'),
      NY + LL('|这架子以后就立在这儿。你想上去看看，随时来。', '|The rack will stay right here from now on. If you want to go up and see, come any time.'),
    ], () => { set({ w: 5, wn: 0 }); G.fx.burst(560, 440, '#bff6ec', 24); G.ui.toast(LL('苍穹之巅多了一处新地点：「不落地」风台！', 'There is a new place on Firmament Peak: the "Never Land" Wind Deck!'), 3600); });
    say([G.pick([NY + LL('|那个谁，昨天飞到灯塔去了，今天早上又蹲在我靴子上。', '|You-know-who flew all the way to the lighthouse yesterday. This morning it was sitting on my boot again.'), NY + LL('|三条风道。低的捡东西，中的看热闹，高的……看命。', '|Three wind lanes. The low one\'s for picking things up, the middle one\'s for the view, and the high one... is up to fate.'), NY + LL('|扳手你留着。我有备用的，但我不告诉别人。', '|Keep the wrench. I have a spare, but I don\'t tell people that.')])]);
  }
  // ---- the chick follows the player's steps ----
  let chick = null; // { area, x, y, t, trail, lost, scare, near, fly }
  function chickTick(area) {
    const ws = G.worldState(); if (!ws || v('w') !== 2) return null;
    const p = ws.player;
    if (chick && chick.t === G.t) return chick.area === area ? chick : null;
    if (chick && chick.area !== area && chick.near && !chick.fly && (area === 'aeris_2' || area === 'aeris_3')) { chick = null; S().wa = area; }
    if (!chick) {
      if (area !== (v('wa') || 'aeris_2')) return null;
      const home = area === 'aeris_2' && !(ws.params.from === 'aeris_3') && dist(p, { x: 205, y: 478 }) < 130 ? { x: 236, y: 492 } : ws.T.nav.nearest(p.x - p.dir * 34, p.y + 4, p);
      chick = { area, x: home.x, y: home.y, t: G.t, trail: [], lost: false, scare: 0, cool: G.t + 3, near: true, fly: 0, dir: 1, mv: false };
    }
    const c = chick; if (c.area !== area) { c.near = false; return null; }
    const dt = Math.min(0.06, G.t - c.t); c.t = G.t;
    if (c.fly) { if (G.t - c.fly > 4.4 && !G.ui.isBlocking()) { chick = null; flown(); return null; } return c; }
    const d = dist(p, c); c.near = d < 150; c.mv = false;
    const last = c.trail[c.trail.length - 1] || c; if (dist(last, p) > 10) c.trail.push({ x: p.x, y: p.y });
    if (!c.lost && d > 215) { c.lost = true; G.fx.text(c.x, c.y - 44, LL('叽……', 'Cheep...'), '#cfe8ff'); }
    if (c.lost && d < 80) { c.lost = false; c.trail = ws.T.nav.path(c, p); G.fx.text(c.x, c.y - 44, LL('叽！', 'Cheep!'), '#ffe27a'); }
    if (G.t > c.cool && ws.c.wild.some((w) => dist(w, c) < 62)) { c.scare = G.t + 1.8; c.cool = G.t + 7; G.fx.text(c.x, c.y - 44, LL('！', '!'), '#ff8a5c'); }
    if (!c.lost && G.t > c.scare && d > 48) {
      let s = 112 * dt; while (s > 0 && c.trail.length) { const q = c.trail[0], e = dist(q, c); if (Math.abs(q.x - c.x) > 1) c.dir = q.x > c.x ? 1 : -1; if (e <= s) { c.x = q.x; c.y = q.y; c.trail.shift(); s -= e; } else { c.x += ((q.x - c.x) / e) * s; c.y += ((q.y - c.y) / e) * s; s = 0; } }
      c.mv = true;
    }
    if (area === 'aeris_3' && dist(c, GUST) < 74 && d < 150) { c.fly = G.t; c.fx = c.x; c.fy = c.y; snd('wind'); }
    return c;
  }
  function flown() {
    snd('chime'); say([
      LL('它往下看了一眼。云很深，风很响。', 'It takes one look down. The clouds are deep, and the wind is loud.'),
      LL('然后它就跳了，连个招呼都没打。', 'Then it jumps, without so much as a goodbye.'),
      LL('往下掉了一阵……又歪歪扭扭地升上来，越扑越高，高得要眯起眼睛看。', 'It drops for a while... then comes wobbling back up, higher and higher, until you have to squint to see it.'),
      NY + LL('|它连翅膀都没长齐。', '|Its feathers haven\'t even all come in.'),
      LL('聂野不知道什么时候站在你身后，背着那副「不落地」。', 'Wilder is standing behind you. You don\'t know how long he has been there, with "Never Land" on his back.'),
      NY + LL('|它就这么跳了。', '|It just jumped. Like that.'),
    ], () => { set({ w: 3 }); G.ui.toast(LL('和聂野说说话。', 'Talk to Wilder.'), 2600); });
  }
  const glideReady = () => ((G.S.stats && G.S.stats.wins) || 0) >= v('wn');
  function glide() {
    if (!glideReady()) return say([LL(`风还没有攒够。（再赢 ${v('wn') - G.S.stats.wins} 场对战，风道就会重新张开）`, `The wind hasn't gathered yet. (Win ${v('wn') - G.S.stats.wins} more, and the wind lanes will open again.)`)]);
    const fly = (lane) => {
      let done = false; const end = () => { if (done) return; done = true; set({ wn: G.S.stats.wins + 3 }); land(lane); };
      const m = canvasModal({ title: [LL('低风道', 'Low Lane'), LL('中风道', 'Middle Lane'), LL('高风道', 'High Lane')][lane], w: 460, h: 220, closable: false, draw(c, t) {
        c.fillStyle = lin(c, 0, 0, 0, 220, ...[['#bfe9f5', '#fff3da'], ['#7fc4e8', '#e8f8ff'], ['#26336e', '#8fa8e8']][lane]); c.fillRect(0, 0, 460, 220);
        for (let i = 0; i < 12; i++) { const s = 40 + (i % 4) * 46, x = 520 - ((t * s * 2 + i * 137) % 620), y = 70 + ((i * 53) % 150); c.fillStyle = `rgba(255,255,255,${0.35 + (i % 4) * 0.14})`; ell(c, x, y, 34 + (i % 4) * 9, 9 + (i % 4) * 2.4); c.fill(); ell(c, x + 14, y - 7, 18, 9); c.fill(); }
        c.save(); c.translate(150 + t * 34, 140 - Math.sin(t * 1.5) * 34 - lane * 14); c.rotate(Math.cos(t * 1.5) * -0.22); c.translate(0, 34); drawRack(1, true)(c, t); c.restore();
      } });
      snd('wind'); setTimeout(() => { m.close(); end(); }, 2600);
    };
    choose(LL('「不落地」风台', '"Never Land" Wind Deck'), LL('扣好搭扣，选一条风道。', 'Fasten the buckles and choose a wind lane.'), [[LL('低风道：贴着崖壁', 'Low: along the cliff'), () => fly(0)], [LL('中风道：穿过云带', 'Middle: through the clouds'), () => fly(1)], [LL('高风道：往看不见的地方', 'High: out of sight'), () => fly(2)]]);
  }
  function land(lane) {
    if (lane === 0) { const n = G.randInt(2, 3); G.addItem('ore_gale', n); sfx('ore'); G.save(); return say([LL(`崖壁背风的缝里长着一排羽晶，你顺手掰了 ${n} 颗。`, `A row of plume crystals grows in a sheltered crack in the cliff. You snap off ${n} on the way past.`)]); }
    if (lane === 1) { const id = G.pick(['potion3', 'capsule3', 'battery', 'notes', 'revive']); G.addItem(id, 1); sfx('coin'); G.save(); return say([LL(`云带里挂着别人掉的东西。你捞到了一份「${G.ITEMS[id].name}」。`, `Things other people have dropped are caught in the clouds. You fish one out: ${G.ITEMS[id].name}.`)]); }
    const sp = G.pick(['gale_3b', 'gale_1c', 'gale_2c']), lum = G.rollLum(6);
    say([LL('越往上越安静。你听见自己的心跳，然后听见另一颗。', 'The higher you go, the quieter it gets. You can hear your own heartbeat. Then you hear another.'), lum ? LL('一道不属于这片天空的光，和你并肩飞着！', 'A light that does not belong to this sky is flying side by side with you!') : LL('有什么东西掉转了方向，朝你飞来！', 'Something has turned around and is flying toward you!')], () => G.startBattle({ kind: 'wild', foes: [G.makeWild(sp, G.randInt(43, 46), { lum })], canCatch: true, canRun: true, backdrop: { theme: 'sky', variant: 2, seed: 677 } }));
  }

  // =====================================================================
  // 星渊 · 镜子那边 (r: 0 new · 1 three things water cannot show · 2 bring them · 3 chosen, leave 星渊 and come back · 4 done)
  // =====================================================================
  const TING = LL('水里的人', 'Figure in the Water'), TN = () => (v('r') >= 2 ? LL('汀', 'Strand') : TING);
  const SIGHTS = [ // [area, x, y, answer index or 0, text]
    ['nebula_3', 460, 405, 1, LL('你对着石头喊了一声。石头想了想，用你的声音还了你一声。\n你把这一声小心地收进手心。（得到：回声）', 'You shout at the stone. The stone thinks it over and gives you a shout back, in your own voice.\nYou tuck it carefully into your palm. (Got: Echo)')],
    ['nebula_3', 196, 510, 2, LL('裂隙里的光并不刺眼，可你的手指一靠近，就自己缩了回来。\n你把这一点热拢在掌心里。（得到：温度）', 'The light in the rift isn\'t dazzling, but when your fingers come close they draw back by themselves.\nYou cup that bit of heat in your hands. (Got: Warmth)')],
    ['nebula_1', 362, 474, 3, LL('花苞开了一条缝。你闭上眼，还是知道它在哪里。\n你让那股气味沾满袖口。（得到：气味）', 'The bud has opened a crack. You close your eyes, and still you know where it is.\nYou let the scent soak into your sleeves. (Got: Scent)')],
    ['nebula_1', 700, 430, 0, LL('枝条碎成一片一片的亮光。很美，可是水面也照得见。不是它。', 'The branches break into flake after flake of bright light. It\'s lovely, but the water can show it too. This isn\'t it.')],
    ['nebula_2', 700, 508, 0, LL('虚隙黑得什么也没有。水面照不出它，你也带不走它。不是它。', 'The void gap is so black there is nothing there at all. The water can\'t show it, and you can\'t take it with you. This isn\'t it.')],
    ['nebula_3', 672, 536, 0, LL('巢里的蛋圆圆的，闪着星星点点。水里也有一窝一模一样的。不是它。', 'The eggs in the nest are round and speckled with stars. There is a nest just like it in the water. This isn\'t it.')],
  ];
  const VERSE = [LL('「有一样东西蹲在圆石头里，你喊它，它就喊你。我只看见你张嘴。」', '"There\'s a thing that crouches inside a round stone. Call it, and it calls you. All I see is your mouth opening."'), LL('「有一样东西红着脸，躲在地缝里。我知道它亮，他们说它还有别的。」', '"There\'s a thing with a red face that hides in a crack in the ground. I know it\'s bright. They say there\'s more to it than that."'), LL('「有一样东西开在渡口。你们闭上眼也找得到它。我隔着水看了一万次，什么也没找到。」', '"There\'s a thing that blooms at the crossing. You can find it with your eyes closed. I\'ve looked through the water ten thousand times and found nothing."')];
  const nSight = () => [1, 2, 3].filter((i) => v('rs' + i)).length;
  function clickSight(q) {
    const lines = q[4].split('\n');
    if (!q[3]) { snd('plop'); return say(lines); }
    snd('sparkle'); say(lines, () => { set({ ['rs' + q[3]]: 1 }); if (nSight() >= 3) { set({ r: Math.max(v('r'), 1) }); G.ui.toast(LL('三样都齐了，回星云回廊的镜面星池。', 'That\'s all three. Go back to the Mirror Star Pool in the Nebula Gallery.'), 3000); } else G.ui.toast(LL(`水照不出来的东西：${nSight()} / 3`, `Things the water can't show: ${nSight()} / 3`)); });
  }
  function talkTing() {
    const r = v('r');
    if (r === 0) return say([
      LL('你低头看水面。水里的人也低头看你。', 'You look down at the water. The figure in the water looks down at you.'),
      LL('可是，那不是你。', 'But it isn\'t you.'),
      TING + LL('|吗见听能你', '|?em raeh uoy naC'),
      LL('……她想了想，把嘴型倒过来，又说了一遍。', '...She thinks for a moment, turns the shapes of her mouth around, and says it again.'),
      TING + LL('|你能听见吗。啊，这次对了。', '|Can you hear me? Ah, got it right this time.'),
      TING + LL('|我是别人的倒影。那个人在这里站了三天，然后去了环那边，没有从这条路回来。', '|I\'m someone else\'s reflection. He stood here for three days, then went on to the Ring, and he never came back this way.'),
      TING + LL('|倒影不能自己走。所以我一直站着，站成他离开时的样子。', '|A reflection can\'t walk off by itself. So I\'ve been standing here ever since, the way he stood when he left.'),
      TING + LL('|你那边的东西，凡是水照得出的，我都见过。照不出的，我一样也没有。你能带三样给我看看吗？', '|If it\'s something water can show, I\'ve seen it, everything on your side. The things it can\'t show, I have none of. Will you bring me three, so I can see?'),
      TING + '|' + VERSE[0], TING + '|' + VERSE[1], TING + '|' + VERSE[2],
    ], () => { set({ r: 1 }); G.ui.toast(LL('在星渊的三个区域，找出水面照不出来的三样东西。', 'In the three areas of the Star Abyss, find three things the water can\'t show.'), 3400); });
    if (r === 1 && nSight() < 3) return say([TING + LL(`|带来了 ${nSight()} 样。还没有的是——`, `|You've brought ${nSight()}. Still missing:`)].concat(VERSE.filter((_, i) => !v('rs' + (i + 1))).map((s) => TING + '|' + s)));
    if (r === 1) return say([
      LL('你把手伸进水里，一样一样松开。', 'You put your hand into the water and let them go, one by one.'),
      LL('回声在水下转了三圈。她捂住耳朵，又慢慢把手拿开。', 'The echo circles three times under the water. She covers her ears, then slowly takes her hands away.'),
      LL('温度碰到她的指尖，她的脸颊第一次有了颜色。', 'The warmth touches her fingertips, and for the first time there is color in her cheeks.'),
      LL('气味散开的时候，她没有说话，过了很久。', 'When the scent spreads, she says nothing, for a long time.'),
      TING + LL('|原来那个人站在这里三天，是在闻花。', '|So that\'s what he was doing here for three days. He was smelling the flowers.'),
      TING + LL('|我一直以为，他是在看我。', '|I always thought he was looking at me.'),
      TING + LL('|谢谢你。我想给自己起个名字。岸边叫「汀」，对不对？我就叫汀。', '|Thank you. I\'d like to give myself a name. The edge of the water is called a strand, isn\'t it? Then I\'ll be Strand.'),
    ], () => { set({ r: 2 }); tingChoice(); });
    if (r === 2) return tingChoice();
    if (r === 3 && v('rc') === 1) return say([LL('水面空空的。连你自己的倒影，都比平时淡一点。', 'There is nothing on the water. Even your own reflection is a little fainter than usual.'), LL('（离开星渊一趟，再回渡口看看吧。）', '(Leave the Star Abyss for a while, then come back to the crossing.)')]);
    if (r === 3) {
      if (!v('rb')) return say([LL('灯在水底亮着。汀坐在灯旁边，正在学怎么打哈欠。', 'The lamp is glowing on the bottom. Strand sits beside it, learning how to yawn.'), LL('（离开星渊一趟，再回来看看她吧。）', '(Leave the Star Abyss for a while, then come back and see her.)')]);
      return say([
        LL('汀|你走以后，来过两只水母，一条鲸，还有一个迷路的人。', 'Strand|After you left, two jellyfish came by, and a whale, and somebody who was lost.'),
        LL('汀|以前他们从水面走过去，我就跟着学一遍。现在我会叫住他们，问他们：那边闻起来怎么样？', 'Strand|They used to walk across the water, and I\'d copy them as they went. Now I call out to them and ask: what does it smell like over there?'),
        LL('汀|迷路的人说，灯真好，隔很远就看见了。', 'Strand|The one who was lost said it was a good lamp. You could see it from a long way off.'),
        LL('汀|我从来没有做过灯。做倒影的时候，要等别人先动。做灯不用。', 'Strand|I\'d never been a lamp before. A reflection has to wait for someone else to move first. A lamp doesn\'t.'),
        LL('汀|这个给你。是用水面最平的那一层卷起来的，能把跑得最快的星灵也照住。', 'Strand|This is for you. It\'s rolled from the flattest layer of the water. It can hold the light on even the fastest Lumen.'),
      ], () => { G.addItem('tc_mirrorcap', 2); sfx('coin'); set({ r: 4, rn: G.S.stats.wins + 4 }); G.ui.toast(LL('获得了 镜渊胶囊 ×2', 'Got Mirrordeep Capsule ×2'), 3200); });
    }
    if (v('rc') === 2) {
      if (G.S.stats.wins >= v('rn')) { G.addItem('ore_star', 1); sfx('ore'); set({ rn: G.S.stats.wins + 4 }); return say([LL('汀|有人往水里丢了一颗亮的许愿。愿望我记下了，亮的给你。', 'Strand|Somebody threw a shiny one in and made a wish. I\'ve written down the wish. The shiny one is for you.'), LL('（获得 星尘结晶 ×1）', '(Got Stardust Crystal ×1)')]); }
      return say([G.pick([LL('汀|今天没有人来。灯也亮着。我发现这两件事可以同时成立。', 'Strand|No one came today. The lamp was lit anyway. I\'ve found that both of those can be true at once.'), LL('汀|打哈欠我学会了。原来是会传染的，那条鲸也打了。', 'Strand|I\'ve learned to yawn. It turns out to be catching. That whale did it too.'), LL('汀|你今天走路，右脚重一点。累了就坐一会儿。', 'Strand|You\'re coming down harder on your right foot today. If you\'re tired, sit for a bit.')])]);
    }
    say([LL('水面上只有你自己。你动一动，它也动一动，分毫不差。', 'There is only you on the water. You move a little and it moves a little, exactly the same.')]);
  }
  function tingChoice() {
    choose(LL('汀把手贴在水面的另一侧', 'Strand puts her hand against the other side of the water'), LL('「那个人不会回来找倒影了。\n所以这一次，轮到我自己决定。可我不会决定，我没有做过。」\n\n「你说呢？」', '"He isn\'t coming back for his reflection.\nSo this time it\'s my turn to decide. But I don\'t know how. I\'ve never done it."\n\n"What do you say?"'), [
      [LL('伸手，拉她上来', 'Reach out and pull her up'), () => { snd('plop'); say([LL('水面像一张绷紧的膜。你抓住她的手，凉得像凌晨。', 'The water is like a film stretched tight. You catch her hand. It\'s as cold as the hour before dawn.'), LL('「哗」的一声，她站在了岸上，湿漉漉的，低头找自己的影子。', 'With a splash she is standing on the bank, dripping wet, looking around at her feet for her shadow.'), LL('汀|没有。啊……对，我自己就是。', 'Strand|There isn\'t one. Oh... that\'s right. I\'m it.'), LL('汀|我想先去渡口，看花。你先忙你的，下次来，我大概就会走路了。', 'Strand|I want to go to the crossing first, to see the flowers. You carry on. By the next time you come, I\'ll probably know how to walk.')], () => { set({ r: 3, rc: 1, rb: 0 }); G.ui.toast(LL('离开星渊，过些时候再回微光渡口看看。', 'Leave the Star Abyss for a while, then come back to Glimmer Crossing.'), 3200); }); }],
      [LL('留一盏灯，陪她在水里', 'Leave her a lamp to keep her company'), () => { snd('sparkle'); say([LL('你解下提灯，让它慢慢沉下去。灯没有灭，停在她膝边。', 'You unhook your lantern and let it sink slowly. The light doesn\'t go out. It comes to rest by her knee.'), LL('汀|好亮。你那边不要紧吗？', 'Strand|It\'s so bright. Will you be all right without it?'), LL('你说还有备用的。', 'You tell her you have a spare.'), LL('汀|那我就不等了。等人是站着的，点灯是坐着的。我想坐一会儿。', 'Strand|Then I won\'t wait any more. Waiting for someone is done standing up. Keeping a lamp is done sitting down. I\'d like to sit for a while.')], () => { set({ r: 3, rc: 2, rb: 0 }); G.ui.toast(LL('离开星渊，过些时候再来看看她。', 'Leave the Star Abyss for a while, then come back and see her.'), 3200); }); }],
    ]);
  }
  function talkTingShore() {
    if (v('r') === 3) return say([
      LL('汀|你回来了。我会走路了，会迷路，也会打喷嚏。', 'Strand|You\'re back. I can walk now. I can get lost, and I can sneeze.'),
      LL('汀|小萤教我数星星。水里的星星是单数，天上的是双数。因为水里少了我。', 'Strand|Glim is teaching me to count stars. The ones in the water come out odd, the ones in the sky come out even. That\'s because the water is one short, without me.'),
      LL('汀|昨天有个人来渡口，在花旁边站了很久。我走过去，站在他旁边。', 'Strand|Yesterday someone came to the crossing and stood by the flowers for a long time. I walked over and stood beside him.'),
      LL('汀|他没有认出我。我也没有说。我们一起闻了一会儿。这样就很好。', 'Strand|He didn\'t recognize me. I didn\'t tell him. We smelled the flowers together for a while. That was plenty.'),
      LL('一只幽蓝的小水母从她袖口飘出来，浑身亮得像一小片白天。', 'A small, deep blue jellyfish drifts out of her sleeve, glowing all over like a little piece of daytime.'),
      LL('汀|它以前是我怀里的一道波纹，跟我一起上了岸。它比我更想看看外面。带它走吧。', 'Strand|It used to be a ripple in my arms, and it came ashore with me. It wants to see what\'s out there even more than I do. Take it with you.'),
    ], () => { join('star_3a', 29, { nick: LL('涟漪', 'Ripple'), lum: 1, iv: 30 }); set({ r: 4 }); });
    say([G.pick([LL('汀|今天我比别人先动了一下。没有人发现，我自己高兴了一整天。', 'Strand|Today I moved a little before somebody else did. No one noticed. I was happy about it all day.'), LL('汀|涟漪还发光吗？亮就是开心。', 'Strand|Is Ripple still glowing? Bright means happy.'), LL('汀|你闻，花今天开得很响。……不对，是很香。我还在学。', 'Strand|Smell that. The flowers are very loud today. ...No. Very sweet. I\'m still learning.')])]);
  }

  // =====================================================================
  // 星渊 · 第一声 (h: 0 new · 1 find three hush bubbles by ear · 2 tell 洛笙 · 3 sing at the reflecting pool · 4 the whale · 5 last word · 6 done)
  // =====================================================================
  const LS = LL('收音人 洛笙', 'Sound Collector Timbre');
  const HUSH = [['nebula_1', 590, 506], ['nebula_2', 330, 452], ['nebula_3', 556, 444]];
  const nHush = () => HUSH.filter((_, i) => v('hb' + i)).length;
  function talkLuosheng() {
    const h = v('h');
    if (h === 0) return say([
      LL('你在他背后喊了两声。他没有回头。', 'You call out twice behind his back. He doesn\'t turn around.'),
      LL('你绕到他面前，他才笑起来，看着你说话。', 'Only when you walk round in front of him does he smile and watch you speak.'),
      LS + LL('|抱歉，听筒里的声音太大了。我叫洛笙，收集「第一声」。', '|Sorry, it\'s awfully loud in the horn. I\'m Timbre. I collect first voices.'),
      LS + LL('|光落到哪里，星灵就在哪里睁眼。那一下它会叫一声，一辈子只有一次。叫声沿着光溪漂回星渊，在这儿听得最全。我收了四百零七声。', '|Wherever the light lands, a Lumen opens its eyes. In that moment it calls out, once in its whole life. The call drifts back along the light stream to the Star Abyss, and this is the best place to hear them all. I have four hundred and seven.'),
      LS + LL('|可是这个月，一声也没有。新生的星灵睁开眼，张开嘴，没有声音。像被谁提前收走了。', '|But this month there hasn\'t been one. The newborns open their eyes, open their mouths, and there\'s no sound. As if someone had collected it ahead of me.'),
      LS + LL('|这只小听筒借你。声音被藏起来的地方，它会发烫：颜色越暖、跳得越快，就越近。', '|I\'ll lend you this little listening horn. It gets hot near a place where sound is hidden. The warmer the color and the faster it beats, the closer you are.'),
    ], () => { set({ h: 1 }); G.ui.toast(LL('在星渊的三个区域走动，跟着听筒的光环找出「静默泡」。', 'Walk through the three areas of the Star Abyss and follow the horn\'s rings of light to the hush bubbles.'), 3600); });
    if (h === 1) return say([LS + LL(`|找到 ${nHush()} 处了。`, `|That's ${nHush()} found.`), LS + LL('|三个区域，每处藏着一个。光环越暖，跳得越快，就越近。', '|Three areas, with one hidden in each. The warmer the rings and the faster they beat, the closer you are.')]);
    if (h === 2) return say([
      LL('他把三个泡泡依次贴在听筒的铜壁上，手掌也贴上去，闭着眼。', 'He holds the three bubbles to the copper wall of the horn, one after another, and lays his palm there too, with his eyes closed.'),
      LS + LL('|……不是贼。你看，这一段是翠翎雏的啼声，这一段是水母的。中间夹着的这个，低低的，断断续续。', '|...It\'s not a thief. See, this bit is a Jadechick\'s cry, and this bit is a jellyfish. And in between there\'s this one, low, coming and going.'),
      LS + LL('|有谁在学。学每一只星灵的第一声，学得都不像。', '|Someone is practicing. It\'s copying every Lumen\'s first voice, and getting every one of them wrong.'),
      LS + LL('|它自己的那一声，大概是没人听见。所以它以为自己不会叫。', '|I don\'t suppose anyone heard its own. So it thinks it can\'t sing.'),
      LS + LL('|调子我记下来了。诞生之环有一池倒影，声音从那里能传到最深处。', '|I\'ve written down the tune. There\'s a pool of reflections at the Ring of Birth. From there, sound can reach the very bottom.'),
      LS + LL('|声音下水要有人带路，队里带一只潮系星灵去。唱给它听，让它知道有人在听。', '|Sound needs a guide to go underwater, so bring a Tide Lumen in your team. Sing to it. Let it know that someone is listening.'),
    ], () => { G.addItem('capsule3', 2); sfx('coin'); set({ h: 3 }); G.ui.toast(LL('获得 极光胶囊 ×2。带一只潮系星灵，去诞生之环的倒影星池。', 'Got Aurora Capsule ×2. Take a Tide Lumen to the Reflecting Star Pool at the Ring of Birth.'), 3800); });
    if (h === 3) return say([LS + LL('|诞生之环，南边那一池倒影。带上潮系星灵。', '|The Ring of Birth, the pool of reflections on the south side. Bring a Tide Lumen.'), LS + LL('|唱错了也没关系。它最懂唱错是什么感觉。', '|It doesn\'t matter if you get it wrong. No one knows better than it does what that\'s like.')]);
    if (h === 4) return say([LS + LL('|水面在震。它上来了，对不对？去吧，去见它。', '|The water\'s trembling. It\'s come up, hasn\'t it? Go on. Go and meet it.')]);
    if (h === 5) return say([
      LS + LL('|回来了！怎么样，它叫了吗？', '|You\'re back! Well? Did it sing?'),
      LL('你说了一遍。他盯着你的嘴，看得很认真，一个字也没有漏。', 'You tell him the whole story. He watches your lips closely and doesn\'t miss a word.'),
      LL('你忽然明白了。你走到他身后，轻轻喊了一声他的名字。', 'Suddenly you understand. You walk around behind him and softly call his name.'),
      LL('他没有回头。', 'He doesn\'t turn around.'),
      LS + LL('|……被你发现啦。', '|...You\'ve found me out.'),
      LS + LL('|我六岁以后就听不见了。声音对我来说，是铜壁上的一点麻，是手心里的一阵风。', '|I haven\'t been able to hear since I was six. To me, a sound is a bit of a tingle on a copper wall, a puff of wind in my palm.'),
      LS + LL('|他们说，那你收声音做什么呢？我说，正因为听不见，才怕它们没人收。', '|People ask, then what do you collect sounds for? And I say, it\'s because I can\'t hear them that I worry no one\'s keeping them.'),
      LL('他拉过你的手，贴在听筒上。铜壁先是凉的，然后，一下，一下，像一颗很大很慢的心。', 'He takes your hand and lays it on the horn. The copper is cool at first. Then a beat, and another beat, like a very large, very slow heart.'),
      LS + LL('|第四百零八声。你看，是这个样子的。', '|Number four hundred and eight. There. That\'s what it\'s like.'),
    ], () => { G.addItem('notes', 3); G.addItem('remint', 1); sfx('win'); set({ h: 6 }); G.ui.toast(LL('获得 特训笔记 ×3、性格重塑针 ×1', 'Got Training Notes ×3, Nature Needle ×1'), 3400); });
    say([G.pick([LS + LL('|四百一十一声了。昨晚一口气来了三只，手都麻了。', '|Four hundred and eleven now. Three came at once last night. My hand went numb.'), LS + LL('|跟我说话要站在前面。站在后面也行，跺跺脚。', '|Stand in front of me when you talk to me. Behind me is fine too. Just stamp your feet.'), LS + LL('|那条鲸还会来找你吗？它记得每一个肯听它唱错的人。', '|Does that whale still come to see you? It remembers everyone who was willing to hear it get it wrong.')])]);
  }
  function popHush(i) {
    if (v('h') !== 1 || v('hb' + i)) return;
    snd('plop'); setTimeout(() => [0, 1, 2].forEach((k) => setTimeout(() => snd('note', (k + i) % 5), k * 220)), 150);
    G.fx.burst(HUSH[i][1], HUSH[i][2] - 26, '#bfe8ff', 18);
    say([[LL('泡泡破了。里面掉出一声细细的「啾」，和一句低沉的、跑了调的「呜」。', 'The bubble bursts. Out falls a thin little "peep", then a low, off-key "hoo".')], [LL('这个泡泡里有风铃似的笑声。紧跟着又是一声「呜」，努力往上扬，没扬上去。', 'In this bubble is a laugh like wind chimes. Right behind it comes another "hoo", trying hard to climb and not quite getting there.')], [LL('最后一个泡泡里什么也没有学。只有「呜」，很小声，像在问：有人吗？', 'The last bubble isn\'t copying anyone. There is only a "hoo", very quiet, as if to ask: is anybody there?')]][i],
      () => { set({ ['hb' + i]: 1 }); if (nHush() >= 3) { set({ h: 2 }); G.ui.toast(LL('三处都找到了，回微光渡口找洛笙。', 'That\'s all three. Go back to Timbre at Glimmer Crossing.'), 3000); } else G.ui.toast(LL(`静默泡：${nHush()} / 3`, `Hush bubbles: ${nHush()} / 3`)); });
  }
  function clickSong() {
    const m = elMon('tide'); if (!m) return say([LL('水面很静，声音一碰就滑开了。', 'The water is still. Sound slides off as soon as it touches.'), LL('（要让一只潮系星灵带着声音下水。诞生之环的「月潮眼」偶尔就有。）', '(You need a Tide Lumen to carry the sound down. Now and then there is one at the Moontide Eye, here at the Ring of Birth.)')]);
    say([LL(`${G.monName(m)}滑进池里，回头看着你，等你起头。`, `${G.monName(m)} slips into the pool and looks back at you, waiting for you to begin.`)], songGame);
  }
  // follow the bells: rounds of 3, 4 and 5 notes; a slip only repeats the round
  function songGame() {
    const N = 4, col = ['#7ee0d0', '#ffd66e', '#ff9d8a', '#c0a4ff'], tune = [0, 2, 1, 3, 2];
    let round = 3, pos = 0, playing = true, lit = -1, litT = 0, msg = LL('先听它带一遍……', 'First, listen to it once...'), done = false, m = null;
    const now = () => performance.now();
    const ring = (i) => { lit = i; litT = now(); snd('note', i); };
    const demo = () => { playing = true; pos = 0; for (let i = 0; i < round; i++) setTimeout(() => ring(tune[i]), 700 + i * 560); setTimeout(() => { playing = false; msg = LL(`轮到你了（${round} 个音）`, `Your turn (${round} notes)`); }, 700 + round * 560); };
    const tap = (i) => {
      if (playing || done || i < 0 || i >= N) return; ring(i);
      if (i !== tune[pos]) { msg = LL('唱错了。水底传来一声「呜」，好像在笑。再听一遍。', 'Wrong note. A "hoo" from below, like a laugh. Listen again.'); demo(); return; }
      if (++pos < round) return;
      if (round < 5) { round++; msg = LL('水面起了一圈波纹。再长一点……', 'A ring of ripples spreads out. A little longer now...'); demo(); return; }
      done = true; msg = LL('池子深处，有什么跟着唱了起来！', 'Deep in the pool, something has begun to sing along!');
      setTimeout(() => { m.close(); snd('rumble'); say([LL('「呜——」', '"Hoooo—"'), LL('这一次，没有跑调。', 'This time it is in tune.'), LL('整池星光被托了起来。一条浑身发光的鲸，从倒影里慢慢升到你面前。', 'A whole pool of starlight lifts. Out of the reflections a whale rises slowly in front of you, glowing from end to end.'), LL('它看看你，又看看你的星灵，摆了摆尾巴。它想和你们比一比，谁的声音更大。', 'It looks at you, then at your Lumens, and swishes its tail. It wants to find out which of you has the bigger voice.')], () => set({ h: 4 })); }, 1100);
    };
    m = canvasModal({ title: LL('唱给水底听', 'Sing to the Deep'), w: 440, h: 210, onTap: (x) => tap(Math.floor((x - 20) / 100)), draw(c, t) {
      c.fillStyle = lin(c, 0, 0, 0, 210, '#1a1748', '#3b2f86'); c.fillRect(0, 0, 440, 210); for (let i = 0; i < 26; i++) star4(c, (i * 71) % 440, (i * 37) % 120, 2 + (i % 3), '#fff', 0.25 + 0.25 * Math.sin(t * 2 + i));
      c.fillStyle = 'rgba(120,150,255,0.35)'; ell(c, 220, 196, 230, 40); c.fill();
      for (let i = 0; i < N; i++) { const k = lit === i ? Math.max(0, 1 - (now() - litT) / 480) : 0, x = 70 + i * 100; if (k) glow(c, x, 104, 62, '255,246,200', 0.8 * k); c.save(); c.translate(x, 104 + Math.sin(t * 2 + i) * 3); c.scale(1 + k * 0.16, 1 + k * 0.16); c.beginPath(); c.moveTo(-26, 22); c.quadraticCurveTo(-22, -34, 0, -36 - i * 3); c.quadraticCurveTo(22, -34, 26, 22); c.quadraticCurveTo(0, 32, -26, 22); c.closePath(); ink(c, k ? '#fffbe0' : col[i], 2); star4(c, 0, 30, 9, '#fff', 0.8); c.restore(); }
      c.fillStyle = '#fff3c4'; c.font = '14px "Noto Sans SC", sans-serif'; c.textAlign = 'center'; c.fillText(msg, 220, 190);
    } });
    G.tcSong = { tune, tap, ready: () => !playing, round: () => round }; // read by the test
    demo();
  }
  function meetWhale() {
    say([LL('发光的鲸停在水面上，等你先开口。', 'The glowing whale rests on the water, waiting for you to speak first.')], () => G.startBattle({
      kind: 'wild', foes: [G.makeWild('star_2c', 54, { lum: true })], canCatch: true, canRun: true, backdrop: { theme: 'nebula', variant: 2, seed: 778 },
      onEnd(r) {
        if (!r || (!r.win && !r.caught && !r.ran)) return; // knocked out: it is still waiting at the pool
        const first = v('h') === 4, o = { hg: r.caught ? 1 : 0, hr: r.caught ? 0 : 1 }; if (first) o.h = 5; set(o);
        const l = r.caught ? [LL('它把头靠在你手心，唱了一声。那是它自己的第一声。', 'It lays its head in your palm and sings one note. It is its own first voice.')] : [LL('它转了一圈，潜回倒影里，一路唱着走了。', 'It turns a circle and dives back into the reflections, singing all the way.'), LL('（它记住了这个地方。下次来诞生之环，它还会在倒影星池等你。）', '(It will remember this place. The next time you come to the Ring of Birth, it will be waiting in the Reflecting Star Pool.)')];
        if (first) l.push(LL('（去微光渡口，把这件事告诉洛笙。）', '(Go to Glimmer Crossing and tell Timbre about this.)')); say(l);
      },
    }));
  }

  // =====================================================================
  // 船员 · 第六只杯子 (c = finished steps 0..9, ca = sub-stage of the running step)
  // =====================================================================
  const NEED = ['verda', 'marea', 'pyra', 'volta', 'terron', 'aeris', 'nebula'], CAP = LL('岑曜舰长', 'Captain Cassian'), LC = LL('陆迟', 'Latimer');
  // the recording: each piece is heard from the given guardian on; the same words, slowly losing their noise
  const SEG = [[LL('岑曜，', 'Cassian,'), 1], [LL('这里是陆迟。', 'this is Latimer.'), 2], [LL('不要', 'Don\'t'), 1], [LL('为我难过。', 'grieve for me.'), 6], [LL('我没有迷路，', 'I\'m not lost.'), 4], [LL('是我自己留下的。', 'I chose to stay.'), 5], [LL('门上的灯快灭了，', 'The lamp on the Gate is going out,'), 3], [LL('总得有人守着。', 'and someone has to keep it.'), 5], [LL('等门里面亮了，', 'When it\'s light again inside the Gate,'), 6], [LL('灯就不用我守了。', 'the lamp won\'t need me any more.'), 7], [LL('到那时，', 'When that day comes,'), 7], [LL('来星渊', 'come to the Star Abyss'), 1], [LL('接我。', 'and take me home.'), 7], [LL('别一个人来，', 'Don\'t come alone.'), 6], [LL('带上替我点灯的那个人。', 'Bring the one who lit the lamps for me.'), 7], [LL('还有，', 'And one more thing:'), 7], [LL('带茶。', 'bring tea.'), 7]];
  function recording(lv, done) {
    const span = SEG.map(([s, k]) => el('span', { style: k > lv ? 'color:#5d6a94;letter-spacing:1px' : k === lv ? 'color:#ffe27a;font-weight:700' : 'color:#eaf2ff', text: (k > lv ? '▒'.repeat(Math.max(2, Math.round(s.length * (window.SF_LANG === 'en' ? 0.45 : 0.7)))) : s) + (window.SF_LANG === 'en' ? ' ' : '') }));
    for (let i = 0; i < Math.min(5, lv); i++) setTimeout(() => snd('note', i), i * 150);
    G.ui.modal({ title: LL(`柜子里的录音（${lv} / 7）`, `The Recording in the Locker (${lv} / 7)`), compact: true, body: [el('p', { style: 'line-height:2.1;font-size:17px;margin:4px 0 8px;max-width:440px', }, span), el('p', { class: 'muted', style: 'margin:0', text: lv < 7 ? LL('每有一位守护者醒来，杂音就少一层。', 'Each time a guardian wakes, one layer of noise falls away.') : LL('杂音全都没有了。', 'The noise is all gone.') })], buttons: [{ label: LL('收起', 'Put Away'), primary: true }], onClose: done });
  }
  const wantLocker = () => { const c = v('c'); return c < 7 && boss(NEED[c]) && (!v('ca') || (c === 1 && nAsk() >= 4)); };
  const ASK = ['shop', 'medbay', 'lab', 'bridge'], nAsk = () => ASK.filter((k) => v('ck_' + k)).length;
  const step = (n) => set({ c: n, ca: 0 });

  function clickLocker() {
    const c = v('c'), lv = Math.min(7, c + 1);
    if (!wantLocker()) {
      const heard = Math.min(7, c + (v('ca') ? 1 : 0)); if (!heard) return;
      return choose(LL('编号「6」的储物柜', 'The locker marked "6"'), LL('七个星形的孔围成一圈。', 'Seven star-shaped holes in a ring.'), [[LL('再听一遍录音', 'Hear the Recording'), () => recording(heard)], [LL('听听敲门声', 'Hear the Knocking'), () => { knock(); G.ui.toast(LL('咚咚——咚。两短，一长。', 'Knock-knock... knock. Two short, one long.'), 2600); }], [LL('离开', 'Leave'), () => {}]]);
    }
    if (c === 0) { knock(); return say([
      LL('咚咚——咚。', 'Knock-knock... knock.'),
      LL('机械师 小铆|你也听见了？我还以为是我没睡好！两短一长，从你们打完翠原星回来就开始敲。', 'Mechanic Rivet|You hear it too? I thought I just hadn\'t slept! Two short, one long. It\'s been knocking ever since you got back from Verda.'),
      LL('机械师 小铆|这是六号柜。可咱们船上就五个人，一人一格，谁也不用六号。我上船那天它就锁着。', 'Mechanic Rivet|This is Locker Six. But there are only five of us aboard, one locker each, and nobody uses six. It was already locked the day I joined.'),
      LL('柜门上有七个星形的小孔。其中一个，刚刚亮了。', 'There are seven little star-shaped holes in the locker door. One of them has just lit up.'),
      LL('你把耳朵贴上去。里面有人在说话，隔着很厚很厚的杂音。', 'You put your ear to it. Someone inside is talking, through layer upon layer of noise.'),
    ], () => recording(1, () => { step(1); say([LL('「岑曜……不要……来星渊……」', '"Cassian... don\'t... come to the Star Abyss..."'), LL('机械师 小铆|这、这是警告吧？要告诉舰长吗？', 'Mechanic Rivet|Th-that\'s a warning, isn\'t it? Do we tell the captain?'), LL('机械师 小铆|……再等等。等它再亮一格，说不定能听清。', 'Mechanic Rivet|...Let\'s wait. If one more lights up, maybe we\'ll hear it better.')]); })); }
    if (c === 1 && v('ca')) return choose(LL('这只杯子是谁的？', 'Whose cup is this?'), LL('杯底的字磨掉了一半，只剩左边一个「阝」。\n想想大家说过的话。', 'The name on the bottom is half worn away. Only the first letter is left: an "L".\nThink back over what everyone told you.'), [
      [LL('船医 阮辞', 'Ship\'s Doctor Linden'), () => say([LL('小铆翻了翻旧名册。', 'Rivet leafs through the old crew list.'), LL('机械师 小铆|阮辞只来代过一个月班，自带保温杯。不是他。', 'Mechanic Rivet|Linden only filled in for a month, and brought a flask from home. Not Linden.')])],
      [LL('机械师 陆舟', 'Mechanic Luther'), () => say([LL('机械师 小铆|陆舟是我师父！他喝咖啡，而且杯子比脸大。不是他。', 'Mechanic Rivet|Luther was my teacher! He drinks coffee, out of a mug bigger than his face. Not him.')])],
      [LL('领航员 陆迟', 'Navigator Latimer'), () => say([LL('机械师 小铆|陆迟……名册上有！「领航员，二号驾驶席」。后面本来该写离船日期的，是空的。', 'Mechanic Rivet|Latimer... he\'s on the list! "Navigator, Second Pilot\'s Seat." There should be a date of departure after that. It\'s blank.'), LL('机械师 小铆|没有写离开，那就是……还没回来？', 'Mechanic Rivet|No date of departure. So that means... he isn\'t back yet?')], () => step(2))]]);
    if (c === 1) return say([LL('第二颗星亮了。柜子最上面的抽屉，自己滑开了一条缝。', 'The second star is lit. The top drawer of the locker slides open a crack by itself.'), LL('里面是一只豁了口的茶杯，洗得很干净。', 'Inside is a teacup with a chipped rim, washed very clean.')], () => recording(2, () => { set({ ca: 1 }); G.ui.toast(LL('船上有人认得这只杯子。去补给站、医疗舱、研究室和舰桥看看。', 'Someone aboard will know this cup. Try the Supply Station, the Medbay, the Lab and the Bridge.'), 3800); }));
    if (c === 2) return say([LL('第三颗星。第二层抽屉里掉出一页航行笔记，字很潦草。', 'The third star. A page of flight notes falls out of the second drawer, in a hasty scrawl.'), LL('「回声信标三座：翠原的萤火降落坪，澜海的贝壳栈桥，炽岩的余烬营地。」', '"Three echo beacons: Firefly Landing on Verda, Seashell Pier on Marea, Ember Camp on Ignea."'), LL('「万一我又迟到了，就让它们替我说。」', '"In case I\'m late again, let them speak for me."')], () => recording(3, () => { set({ ca: 1 }); G.ui.toast(LL('去翠原、澜海、炽岩的第一个区域，调准三座回声信标。', 'Go to the first area of Verda, Marea and Ignea, and tune the three echo beacons.'), 3800); }));
    if (c === 3) return say([LL('第四颗星。笔记的背面还有一行更浅的字，像是后来补的。', 'The fourth star. On the back of the notes is one more line, fainter, as if added later.'), LL('「第四座在霆云的避雷港。那天没电了，也没时间了。对不起。」', '"The fourth is at Rodhaven Harbor on Volta. That day there was no power left, and no time either. I\'m sorry."')], () => recording(4, () => { set({ ca: 1 }); G.ui.toast(LL('带一只雷系星灵，去霆云星的避雷港。', 'Take a Bolt Lumen to Rodhaven Harbor on Volta.'), 3400); }));
    if (c === 4) return say([LL('第五颗星。杂音退得更远了，说话的人好像就在隔壁。', 'The fifth star. The noise has drawn further off, and the speaker could be in the next room.'), LL('身后有脚步声。舰长站在机库门口，不知道听了多久。', 'There are footsteps behind you. The captain is standing at the Hangar door. You can\'t tell how long he has been listening.'), CAP + LL('|……来舰桥。把你听到的，都告诉我。', '|...Come to the Bridge. Tell me everything you\'ve heard.')], () => recording(5, () => { set({ ca: 1 }); G.ui.toast(LL('去舰桥的二号驾驶席，和舰长谈谈。', 'Go to the Second Pilot\'s Seat on the Bridge and talk with the captain.'), 3200); }));
    if (c === 5) return say([LL('第六颗星亮起来的时候，小铆把扳手掉在了地上。', 'As the sixth star lights up, Rivet drops the wrench on the floor.'), LL('机械师 小铆|等等，你听！中间那段！', 'Mechanic Rivet|Wait, listen! That bit in the middle!')], () => recording(6, () => { set({ ca: 1 }); say([LL('「不要」后面，原来还有四个字。', 'There were three more words after "Don\'t" all along.'), LL('「不要为我难过。」', '"Don\'t grieve for me."'), LL('机械师 小铆|不是「不要来」！舰长听反了，听反了十一年！', 'Mechanic Rivet|It isn\'t "don\'t come"! The captain heard it backward. For eleven years he\'s had it backward!'), LL('机械师 小铆|可是他现在还在不在，谁也不知道……穹风星的山顶有架老望远镜，正对着星渊。你去看看，那盏灯还亮着没有！', 'Mechanic Rivet|But whether he\'s still there now, nobody knows... There\'s an old telescope on the peak on Aeria, pointed straight at the Star Abyss. Go and see if that lamp is still lit!')]); }));
    if (c === 6) return say([LL('七颗星全亮了。', 'All seven stars are lit.'), LL('敲门声停了。柜子深处「咔哒」一响，最后一层打开了。', 'The knocking has stopped. Something clicks deep in the locker, and the last drawer opens.')], () => recording(7, () => { set({ ca: 1 }); say([LL('最后一层里只有一只空茶罐。罐底贴着纸条：', 'In the last drawer there is only an empty tea tin. A note is stuck to the bottom:'), LL('「翠原，古树深处，朝着树心的那几丛。一芽两叶，别贪。」', '"Verda, Elder Tree Deep, the bushes that face the heart of the tree. One bud, two leaves. Don\'t be greedy."'), LL('机械师 小铆|……他等了十一年，要的是这个？', 'Mechanic Rivet|...He\'s waited eleven years, and this is what he wants?'), v('ct') ? CAP + LL('|他一向如此。我去备船。你去摘茶。', '|He was always like that. I\'ll ready the ship. You go and pick the tea.') : LL('舰长不知什么时候站到了柜子前，把七颗星从头看到尾。', 'At some point the captain has come to stand in front of the locker. He looks at the seven stars, from the first to the last.'), v('ct') ? '' : CAP + LL('|你早就知道他还在，对吗？……不必道歉。换作我，也不敢先说。去摘茶吧，我备船。', '|You already knew he was still there, didn\'t you? ...Don\'t apologize. In your place, I wouldn\'t have dared to say it first either. Go and pick the tea. I\'ll ready the ship.')].filter(Boolean)); }));
  }
  const knock = () => [0, 260, 620].forEach((d, i) => setTimeout(() => { snd('knock'); if (i === 2) setTimeout(() => snd('knock'), 40); }, d));

  // ---- step 2: who drank from the sixth cup ----
  const CREW = {
    shop: ['kettle', LL('六只杯子', 'Six Cups'), 250, 474, drawKettle, 32, [LL('补给官 老贝|每天早上我泡六杯茶。船上五个人，对，我数得清。', 'Quartermaster Barnaby|Every morning I make six cups of tea. There are five of us aboard. Yes, I can count.'), LL('补给官 老贝|习惯了。第六杯不放糖，烫一点，放到凉，再倒掉。', 'Quartermaster Barnaby|It\'s habit. No sugar in the sixth, and a bit hotter. I let it go cold, then I pour it out.'), LL('补给官 老贝|他老说马上来，马上来。人呐，就没准时吃过一顿早饭。', 'Quartermaster Barnaby|"Coming, coming," he always said. That fellow never once made it to breakfast on time.')]],
    medbay: ['file', LL('旧病历', 'Old Medical File'), 250, 474, drawFile, 28, [LL('护理机 暖暖|滴——二号驾驶席的健康档案：存在。姓名：无法显示。', 'Medbot Cozy|Beep. Health file, Second Pilot\'s Seat: found. Name: cannot be displayed.'), LL('护理机 暖暖|该档案被舰长设为「只读」。暖暖只能读出最后一行。', 'Medbot Cozy|The captain has set this file to read-only. Cozy can read out the last line and nothing else.'), LL('护理机 暖暖|「领航员。长期睡眠不足。建议：少看星星，多睡觉。」', 'Medbot Cozy|"Navigator. Long-term lack of sleep. Advice: fewer stars, more sleep."'), LL('护理机 暖暖|暖暖每天都会检查一次这份档案。它没有新增内容。暖暖不知道为什么还要检查。', 'Medbot Cozy|Cozy checks this file once a day. Nothing new has been added. Cozy does not know why Cozy keeps checking.')]],
    lab: ['book', LL('没写完的笔记', 'Unfinished Notebook'), 712, 516, drawBook, 22, [LL('苏萤博士|这本笔记是我接手研究室时就在的。写到一半，断在一句话中间。', 'Dr. Lucerne|This notebook was already here when I took over the Lab. It gets halfway and breaks off in the middle of a sentence.'), LL('苏萤博士|「七处的星光是连着的。暗下去的不是星星，是——」没有了。', 'Dr. Lucerne|"The starlight in all seven places is connected. It isn\'t the stars that have gone dark, it\'s—" And there it ends.'), LL('苏萤博士|每一页的落款都是一个「迟」字。我一直以为，是在说他交晚了。', 'Dr. Lucerne|Every page is signed with the same three letters, "Lat". I always took it for "Late", and thought he was owning up to missing his deadline.')]],
    bridge: ['seat', LL('二号驾驶席', 'Second Pilot\'s Seat'), 600, 470, drawSeat, 28, [CAP + LL('|那把椅子坏了。不要坐。', '|That chair is broken. Don\'t sit in it.'), LL('椅子没有坏。靠背擦得很亮，坐垫上一点灰也没有。', 'The chair isn\'t broken. Its back is polished bright, and there isn\'t a speck of dust on the cushion.'), CAP + LL('|……杯子放回去吧。它的主人不在船上。', '|...Put the cup back. Its owner is not aboard.')]],
  };
  function askCrew(room) {
    const first = !v('ck_' + room); say(CREW[room][6], () => { if (!first) return; set({ ['ck_' + room]: 1 }); if (nAsk() >= 4) G.ui.toast(LL('都问过了。回机库的六号柜，想想杯子是谁的。', 'You\'ve asked everyone. Go back to Locker Six in the Hangar and think about whose cup it is.'), 3200); else G.ui.toast(LL(`问过的人：${nAsk()} / 4`, `People asked: ${nAsk()} / 4`)); });
  }

  // ---- steps 3 and 4: beacons ----
  const BEACON = {
    verda_1: [802, 446, 3, 4, [LL('录音里先是一阵风声，然后是一个年轻的声音。', 'The recording begins with a gust of wind, and then a young voice.'), LC + LL('（录音）|测试，测试。岑曜，你听得到吗？听不到就回一句听不到。', ' (recording)|Testing, testing. Cassian, can you hear me? If you can\'t, say you can\'t.'), CAP + LL('（录音）|陆迟，正经一点。', ' (recording)|Latimer. Be serious.'), LC + LL('（录音）|好的舰长。第一座信标，翠原星，天气好。这里适合种茶。', ' (recording)|Yes, Captain. First beacon, Verda, fine weather. It\'d be a good place to grow tea.')]],
    marea_1: [262, 552, 5, 2, [LL('海浪声。他说话慢了一些。', 'The sound of waves. He is speaking more slowly.'), LC + LL('（录音）|第二座，澜海星。今晚我数了四遍，天上少了一颗星。', ' (recording)|Second beacon, Marea. I counted four times tonight. There\'s a star missing from the sky.'), LC + LL('（录音）|舰长说我数错了。我也希望是我数错了。', ' (recording)|The captain says I miscounted. I hope I did.'), LC + LL('（录音）|苔王睡着了，海沟里的歌声也停了。它们不是累了，是在省着那点光。', ' (recording)|The Moss King is asleep, and the singing in the trench has stopped too. They aren\'t tired. They\'re saving what light there is.')]],
    pyra_1: [818, 492, 7, 5, [LL('火焰噼啪作响。他压低了声音。', 'Flames crackle. He has lowered his voice.'), LC + LL('（录音）|第三座，炽岩星。我算出来了。七颗星球的光，都从星渊那扇门上的一盏灯里来。', ' (recording)|Third beacon, Ignea. I\'ve worked it out. The light of all seven planets comes from one lamp, on the Gate in the Star Abyss.'), LC + LL('（录音）|灯要灭了。守护者一个接一个睡下去，就是为了让它灭得慢一点。', ' (recording)|The lamp is going out. The guardians are falling asleep one after another to make it last a little longer.'), LC + LL('（录音）|得有人去门口守着它，守到门里面重新亮起来。……这话我还没敢跟岑曜说。', ' (recording)|Someone has to go and keep it, there at the Gate, until it\'s light inside again. ...I haven\'t dared tell Cassian that yet.')]],
    volta_1: [272, 500, 4, 5, [LL('电流爬过天线，第四座信标亮了。录音里在打雷，两个人都在喊。', 'Current creeps along the antenna, and the fourth beacon lights up. There is thunder in the recording, and both of them are shouting.'), CAP + LL('（录音）|我不批准！没有补给，没有返程燃料，你这是——', ' (recording)|Permission denied! No supplies, no fuel for the return trip, this is—'), LC + LL('（录音）|舰长，这船上五个人要吃饭，要回家。领航员少一个，船还能开。', ' (recording)|Captain, there are five people on this ship who need to eat and need to get home. It\'ll still fly with one navigator less.'), CAP + LL('（录音）|陆迟，这是命令。', ' (recording)|Latimer, that is an order.'), LC + LL('（录音）|那就当我又迟到了一次。等我回来，你再罚我。', ' (recording)|Then call it me being late again. You can punish me when I get back.'), LL('舱门关上的声音。然后，很久很久，只有雷声。', 'The sound of a hatch closing. Then, for a long, long time, only thunder.')]],
  };
  const nBeacon = () => ['verda_1', 'marea_1', 'pyra_1'].filter((k) => v('cb_' + k)).length;
  function clickBeacon(k) {
    const b = BEACON[k];
    if (v('cb_' + k)) return say(b[4]);
    if (k === 'volta_1') { const m = elMon('bolt'); if (!m) return say([LL('信标一点反应也没有，电早就耗尽了。', 'The beacon doesn\'t respond at all. Its power ran out long ago.'), LL('（队伍里要有一只雷系星灵，才能把它叫醒。）', '(You need a Bolt Lumen in the team to wake it.)')]); snd('zap'); return say([LL(`${G.monName(m)}把额头抵在信标上，一点一点把电渡过去。`, `${G.monName(m)} rests its forehead against the beacon and passes its current across, little by little.`)], () => tune(k)); }
    tune(k);
  }
  // two dials: match the beacon's wave (gold) with yours (teal)
  function tune(k) {
    const b = BEACON[k]; let f = 1, a = 1, hold = 0, done = false, m = null;
    const dial = (label, max, fn) => el('label', { style: 'display:flex;gap:12px;align-items:center;margin-top:10px' }, [el('span', { style: 'width:52px', text: label }), el('input', { type: 'range', min: 1, max, step: 1, value: 1, style: 'flex:1', oninput: (e) => { fn(+e.target.value); snd('note', (+e.target.value) % 5); } })]);
    m = canvasModal({ title: LL('调准回声信标', 'Tune the Echo Beacon'), w: 440, h: 150, body: [dial(LL('频率', 'Pitch'), 9, (x) => { f = x; }), dial(LL('振幅', 'Height'), 6, (x) => { a = x; }), el('p', { class: 'muted', style: 'margin:10px 0 0;text-align:center', text: LL('转动两个旋钮，让青色的波和金色的波重合。', 'Turn the two dials until the teal wave lies on the gold one.') })], draw(c, t) {
      c.fillStyle = '#0d1636'; c.fillRect(0, 0, 440, 150); c.strokeStyle = 'rgba(120,150,220,0.18)'; c.lineWidth = 1; for (let x = 0; x < 440; x += 22) line(c, x, 0, x, 150); for (let y = 9; y < 150; y += 22) line(c, 0, y, 440, y);
      const wave = (F, A, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let x = 0; x <= 440; x += 3) c.lineTo(x, 75 + Math.sin((x / 440) * Math.PI * 2 * F * 0.75 + t * 2) * A * 10); c.stroke(); };
      const ok = f === b[2] && a === b[3]; wave(b[2], b[3], 'rgba(255,214,100,0.9)', 5); wave(f, a, ok ? '#ffffff' : '#6ff0dc', 2.4);
      if (ok) { hold = hold || t; if (!done && t - hold > 0.7) { done = true; setTimeout(() => { m.close(); beaconOk(k); }, 0); } } else hold = 0;
    } });
  }
  function beaconOk(k) {
    snd('sparkle'); set({ ['cb_' + k]: 1 });
    say(BEACON[k][4], () => {
      if (k === 'volta_1') { step(4); return; }
      if (nBeacon() >= 3) step(3); else G.ui.toast(LL(`回声信标：${nBeacon()} / 3`, `Echo beacons: ${nBeacon()} / 3`));
    });
  }

  // ---- step 5: the captain ----
  function clickSeat() {
    const c = v('c');
    if (c === 1 && v('ca')) return askCrew('bridge');
    if (c !== 4) return say([LL('二号驾驶席。阳光从舷窗照进来，正好落在坐垫上。', 'The Second Pilot\'s Seat. Sunlight comes in through the porthole and falls right on the cushion.')]);
    choose(CAP, LL('「十一年前，我收到过这段录音。那时只听得清几个字：不要，来星渊。等门里面亮了。\n他叫我不要来，我就没有去。每一天都没有去。\n出航前一夜，门里亮了三下。」\n\n「航图在我这里。可要我交给一个会走丢的人，我做不到第二次。\n赢了我，它就是你的。」', '"Eleven years ago I received this recording. All I could make out then was a few words: don\'t, come to the Star Abyss, when it\'s light inside the Gate.\nHe told me not to come, so I didn\'t go. Every single day, I didn\'t go.\nThe night before we set out, there were three flashes inside the Gate."\n\n"I have the chart. But to hand it to someone who might not come back... I can\'t do that twice.\nBeat me, and it\'s yours."'), [
      [LL('请指教', 'I\'m Ready'), () => duel(CAP, [['plain_1c', 36], ['tide_2b', 36], ['rock_1b', 36], ['bolt_1c', 38]], { theme: 'nebula', variant: 1, seed: 5 },
        () => { step(5); say([CAP + LL('|……好。你比我当年有把握。', '|...Good. You\'re surer than I was back then.'), LL('他从二号席的扶手里抽出一张折得很旧的航图，边角都磨圆了。', 'From the armrest of the second seat he draws a chart, folded so many times that its corners have worn round.'), CAP + LL('|他画的。我每年描一遍，怕它褪色。', '|He drew it. I trace over it once a year, so it won\'t fade.'), CAP + LL('|去吧。录音清楚了，第一个告诉我。', '|Go. When the recording comes clear, tell me first.')]); },
        () => say([CAP + LL('|还不够。医疗舱在左手边，修好了再来。', '|Not yet. The Medbay is on your left. Mend, then come back.'), CAP + LL('|我等得起。我很会等。', '|I can wait. I\'m very good at waiting.')]))],
      [LL('再准备一下', 'Not Yet'), () => {}]]);
  }

  // ---- step 6: the lamp seen from 苍穹之巅 ----
  const BLINK = [[1, 0, 0], [0, 0, 1], [0, 1, 0]]; // 1 = long; the middle one repeats the knocking
  function clickScope() {
    if (v('c') !== 5) return say([LL('镜筒正对着星渊。一点很小的光，不慌不忙地亮着。', 'The telescope points straight at the Star Abyss. A very small light is burning there, in no hurry at all.')]);
    const lightAt = (p, t) => { let u = t % 3.6; for (const l of p) { const d = l ? 0.95 : 0.3; if (u < d) return 1; u -= d + 0.34; if (u < 0) return 0; } return 0; };
    const pick = (i) => (close) => {
      if (i !== 1) { sfx('error'); G.ui.toast(LL('节奏不对。想想柜子里的敲门声。', 'The rhythm is wrong. Think of the knocking in the locker.'), 2400); return; }
      close(); knock(); say([LL('短，短，长。', 'Short, short, long.'), LL('和柜子里的敲门声，一模一样。', 'Exactly like the knocking in the locker.'), LL('灯还亮着。有人在星渊的门口，一遍一遍地敲着同一扇门，敲了十一年。', 'The lamp is still lit. Someone at the entrance to the Star Abyss has been knocking on the same door, over and over, for eleven years.')], () => choose(LL('要现在告诉舰长吗？', 'Tell the captain now?'), LL('通讯器就在手边。\n灯亮着，可还没有亲眼见到人。', 'The communicator is right there.\nThe lamp is lit, but you haven\'t seen anyone with your own eyes yet.'), [
        [LL('现在就告诉他', 'Tell him now'), () => { say([CAP + LL('（通讯）|……', ' (Comms)|...'), CAP + LL('（通讯）|两短，一长。我听见了。', ' (Comms)|Two short, one long. I heard it.'), CAP + LL('（通讯）|那是他的敲门声。他每次迟到，都这么敲。', ' (Comms)|That\'s his knock. Every time he was late, he knocked like that.'), LL('通讯那头很久没有声音。然后传来一把椅子被拉开的声音。', 'For a long time there is no sound from the other end. Then comes the scrape of a chair being pulled out.')], () => { set({ ct: 1 }); step(6); }); }],
        [LL('等亲眼见到人再说', 'Wait until you\'ve seen him'), () => { say([LL('你把通讯器放回口袋。', 'You put the communicator back in your pocket.'), LL('有些话，得等到能当面说的时候。', 'Some things have to wait until they can be said face to face.')], () => { set({ ct: 0 }); step(6); }); }]]));
    };
    canvasModal({ title: LL('望远镜里的星渊', 'The Star Abyss Through the Telescope'), w: 440, h: 230, draw(c, t) {
      c.fillStyle = '#070a1e'; c.fillRect(0, 0, 440, 230); c.save(); circ(c, 220, 115, 108); c.clip(); c.fillStyle = lin(c, 120, 10, 330, 220, '#2b2466', '#120f34'); c.fillRect(0, 0, 440, 230);
      for (let i = 0; i < 40; i++) star4(c, 112 + ((i * 67) % 216), 8 + ((i * 41) % 214), 1.4 + (i % 3) * 0.7, '#cfd8ff', 0.35); c.strokeStyle = 'rgba(255,220,150,0.35)'; c.lineWidth = 5; ell(c, 220, 118, 78, 26, -0.2); c.stroke();
      BLINK.forEach((p, i) => { const x = 152 + i * 68, y = [128, 92, 120][i], on = lightAt(p, t); if (on) glow(c, x, y, 30, '255,226,130', 0.8); star4(c, x, y, on ? 13 : 5, on ? '#fff6cc' : '#7c86b8', 1); }); c.restore();
      c.strokeStyle = '#c79a55'; c.lineWidth = 6; circ(c, 220, 115, 108); c.stroke(); c.fillStyle = '#cfd8ff'; c.font = '13px "Noto Sans SC", sans-serif'; c.textAlign = 'center'; [LL('左', 'Left'), LL('中', 'Middle'), LL('右', 'Right')].forEach((s, i) => c.fillText(s, 152 + i * 68, 176));
    }, body: el('p', { class: 'muted', style: 'text-align:center;margin:10px 0 0', text: LL('三颗光点在闪。哪一颗，敲着你听过的节奏？', 'Three points of light are flashing. Which one is knocking out the rhythm you know?') }), buttons: [{ label: LL('左边', 'Left'), onClick: pick(0) }, { label: LL('中间', 'Middle'), onClick: pick(1) }, { label: LL('右边', 'Right'), onClick: pick(2) }] });
  }

  // ---- step 7: tea ----
  function clickTea(kind) {
    if (kind === 0) return say([LL('芽尖还裹得紧紧的，一片叶子也没展开。太早了。', 'The bud is still wrapped up tight, and not one leaf has opened. Too early.')]);
    if (kind === 2) return say([LL('叶子又宽又厚，掰一下都费劲。太老了。', 'The leaves are broad and thick, and hard even to snap. Too old.')]);
    snd('leaf'); say([LL('一芽，两叶。露水还没有干。', 'One bud, two leaves. The dew hasn\'t dried yet.'), LL('你摘了刚好一罐，多一片也没有拿。', 'You pick exactly one tin, and not a leaf more.'), LL('千年苔王在不远处看着你，轻轻「嗡」了一声，像是认得这只罐子。', 'The Elder Moss King watches you from nearby and gives a soft hum, as if it knows the tin.')], () => { step(7); G.ui.toast(LL('茶有了。去星渊的诞生之环。', 'You have the tea. Go to the Ring of Birth in the Star Abyss.'), 3000); });
  }

  // ---- step 8: bringing him home ----
  function reunion() {
    say([
      LL('门下站着两个人。一个站得很直，一个提着灯。谁也没有先开口。', 'Two people stand below the Gate. One stands very straight, one holds a lamp. Neither has spoken first.'),
      LC + LL('|……你怎么有白头发了。', '|...When did you get gray hair?'),
      CAP + LL('|你也有。', '|You have it too.'),
      LC + LL('|我那是星尘。', '|Mine\'s stardust.'),
      LL('舰长把手里的茶罐递过去，手很稳，罐盖却一直在响。', 'The captain holds out the tea tin. His hand is quite steady, but the lid won\'t stop rattling.'),
      CAP + LL('|我听成了「不要来」。', '|I heard "don\'t come".'),
      LC + LL('|啊？', '|Huh?'),
      CAP + LL('|十一年。我听成了「不要来星渊」。', '|Eleven years. I heard "don\'t come to the Star Abyss".'),
      LL('陆迟张了张嘴，又合上。灯晃了一下。', 'Latimer opens his mouth, then closes it. The lamp sways a little.'),
      LC + LL('|那不怪你，是我啰嗦。应该把「来接我」放在最前面的。', '|That\'s not your fault. I talk too much. I should have put "take me home" at the very front.'),
      CAP + LL('|应该把「我走了」当面说。', '|You should have said "I\'m leaving" to my face.'),
      LC + LL('|……嗯。', '|...Yeah.'),
      LC + LL(`|你就是点灯的那个人吧？{name}。每亮一位守护者，我这盏灯就轻一点。到第七位那天，我拿一根手指就提起来了。`, `|You're the one who lit the lamps, aren't you? {name}. With every guardian you woke, this lamp of mine got a little lighter. By the seventh, I could lift it with one finger.`),
      LC + LL('|前面那些话，我录了十一年没改过。「带上替我点灯的那个人」，是今年才加的。', '|I never changed the rest of that recording in eleven years. "Bring the one who lit the lamps for me": I only added that this year.'),
      v('ct') ? CAP + LL('|他从山顶告诉我灯还亮着的那晚，我把二号席擦了三遍。', '|The night I heard from the peak that the lamp was still lit, I polished the second seat three times.') : CAP + LL('|他瞒着我，怕我空欢喜一场。跟你一个毛病。', '|This one kept it from me, for fear I\'d get my hopes up for nothing. Same bad habit as yours.'),
      LC + LL('|门后头有时会响一下，像谁睡着翻了个身。我一直当是风。', '|Sometimes there\'s a sound behind the Gate, like someone rolling over in their sleep. I always put it down to the wind.'),
      CAP + LL('|走吧。', '|Let\'s go.'),
      LC + LL('|这里怎么办？', '|What about this place?'),
      CAP + LL('|今晚有人值班。', '|Someone\'s on duty tonight.'),
      LL('门边蹲着一只小小的星灵，怀里抱着一盏灯，坐得笔直。', 'By the Gate crouches a very small Lumen, a lamp in its arms, sitting bolt upright.'),
      LC + LL('|……那我回去喝茶。水边的花开得那么好，我来的时候看了三天，差点就迟到了。', '|...Then I\'m going home for tea. The flowers by the water were in such fine bloom. On the way here I looked at them for three days, and I was nearly late.'),
    ], () => { step(8); snd('chime'); G.ui.toast(LL('回萤火号的舰桥，大家都在等。', 'Go back to the Firefly\'s Bridge. Everyone is waiting.'), 3200); });
  }

  // ---- step 9: six cups ----
  function teaParty() {
    say([
      LL('补给官 老贝|六杯。一二三四五六。今天，哪一杯都不倒。', 'Quartermaster Barnaby|Six cups. One, two, three, four, five, six. Today I\'m not pouring any of them out.'),
      LL('护理机 暖暖|滴——二号驾驶席档案更新：「睡眠不足。体重偏轻。心情：良好。」暖暖等这一行，等了四千零二十一天。', 'Medbot Cozy|Beep. File updated, Second Pilot\'s Seat: "Lack of sleep. Slightly underweight. Mood: good." Cozy has waited four thousand and twenty-one days for this line.'),
      LL('苏萤博士|笔记最后那句话，断在「暗下去的不是星星，是——」是什么？', 'Dr. Lucerne|That last sentence in the notebook, where it stops at "It isn\'t the stars that have gone dark, it\'s—". It\'s what?'),
      LC + LL('|啊，那个啊。当时老贝喊吃饭，我就去吃饭了。', '|Oh, that. Barnaby called us to dinner, so I went to dinner.'),
      LC + LL('|是「是我们没有抬头」。', '|It\'s "it\'s us who stopped looking up".'),
      LL('机械师 小铆|师父说得对，领航员都怪怪的。六号柜我给你上了新油！', 'Mechanic Rivet|Luther was right, navigators are all a bit odd. I\'ve put fresh oil on Locker Six for you!'),
      LL('舰长端起那只豁了口的杯子，看了看，换给了自己。把新的那只推过去。', 'The captain picks up the cup with the chipped rim, looks at it, and keeps it for himself. He slides the new one across.'),
      CAP + LL('|二号驾驶席，报告状态。', '|Second Pilot\'s Seat, report.'),
      LC + LL('|二号驾驶席，陆迟，已就位。迟到十一年零四天，请舰长处分。', '|Second Pilot\'s Seat, Latimer, in position. Eleven years and four days late. Awaiting the captain\'s punishment.'),
      CAP + LL('|罚你把茶喝完。', '|Your punishment is to finish your tea.'),
      LC + LL('|对了，{name}。每晚绕着门飞一圈、替我把录音带出来的，是它。门口没事做了，它想跟着点灯的人走。', '|Oh, and {name}. The one who circled the Gate every night and carried the recording out for me was this one. There\'s nothing left to do at the Gate now, and it wants to go with the one who lit the lamps.'),
      LL('舷窗外，一条发着光的银汉龙收拢翼膜，朝你低下了头。', 'Outside the porthole a glowing Glintwyrm folds its wings and bows its head to you.'),
    ], () => {
      join('star_1c', 52, { nick: LL('守夜', 'Nightwatch'), lum: 1, iv: 31 }); if (v('ct')) G.addItem('potion3', 3); else G.addItem('capsule3', 3); step(9); sfx('win');
      setTimeout(() => G.ui.toast(v('ct') ? LL('舰长悄悄塞给你 全效修复舱 ×3', 'The captain quietly slips you Full Mend Pod ×3') : LL('舰长悄悄塞给你 极光胶囊 ×3', 'The captain quietly slips you Aurora Capsule ×3'), 3200), 1400);
    });
  }
  function talkLuchi() {
    choose(LL('二号驾驶席 陆迟', 'Latimer, Second Pilot\'s Seat'), G.pick([LL('「睡了十一年地板，现在床太软，我睡不着。」', '"Eleven years of sleeping on the floor. Now the bed\'s too soft and I can\'t sleep."'), LL('「六号柜里现在放着茶。你要喝自己拿，别告诉老贝。」', '"Locker Six has tea in it these days. Help yourself. Don\'t tell Barnaby."'), LL('「守夜还好吗？它爱绕圈，你别拦，绕完就睡了。」', '"How\'s Nightwatch? It likes going in circles. Don\'t stop it. Once it\'s done, it\'ll sleep."'), LL('「我今天吃早饭了。准时的。你可以去问舰长。」', '"I had breakfast today. On time. You can ask the captain."')]), [
      [LL('切磋一场', 'A Friendly Match'), () => duel(LL('领航员 陆迟', 'Navigator Latimer'), [['star_1c', 53], ['gale_3b', 53], ['tide_2c', 54], ['star_3b', 55]], { theme: 'nebula', variant: 2, seed: 778 }, () => say([LC + LL('|输给点灯的人，不丢人。', '|No shame in losing to the one who lit the lamps.'), LC + LL('|下回我早点到，先热热身。', '|Next time I\'ll come early and warm up first.')]), () => say([LC + LL('|别泄气，我可是练了十一年，对手只有影子。', '|Don\'t lose heart. I had eleven years to practice, with nothing but shadows to fight.')]))],
      [LL('再听一遍录音', 'Hear the Recording'), () => recording(7)], [LL('回头见', 'See You'), () => {}]]);
  }

  // =====================================================================
  // what stands where
  // =====================================================================
  const near = (a, x, y) => { const p = pl(); return p && Math.hypot(p.x - x, p.y - y) < a; };
  function hornHint(i) { // the listening piece: rings around the pilot, warmer and faster when close
    const p = pl(), q = HUSH[i]; if (!p) return null;
    const d = Math.hypot(p.x - q[1], p.y - q[2]), k = G.clamp(1 - (d - 50) / 420, 0, 1);
    return { id: 'tc_horn', x: p.x, y: p.y + 0.02, hw: 0.01, h: 0.01, draw(c, t) {
      c.save(); c.translate(p.x, p.y - 30); c.strokeStyle = `hsl(${210 - k * 170},95%,${70}%)`; c.lineWidth = 2 + k * 1.6;
      for (let j = 0; j < 3; j++) { const u = (t * (0.35 + k * 1.5) + j / 3) % 1; c.globalAlpha = (1 - u) * (0.45 + 0.5 * k); circ(c, 0, 0, 22 + u * 26); c.stroke(); } c.restore();
    } };
  }
  G.worldExt = G.worldExt || [];
  G.worldExt.push((pid, aid) => {
    if (!G.S || !G.S.flags) return [];
    const out = [], add = (...a) => out.push(E(...a)), t = G.t;
    // ---- crew story stops ----
    const c = v('c'), ca = v('ca');
    if (BEACON[aid] && ((c === 2 && ca && aid !== 'volta_1') || (c === 3 && ca && aid === 'volta_1') || v('cb_' + aid))) { const b = BEACON[aid], on = v('cb_' + aid); add('beacon', b[0], b[1], drawBeacon(on), () => clickBeacon(aid), { label: LL('回声信标', 'Echo Beacon'), mark: on ? null : '!', h: 56 }); }
    if (aid === 'aeris_3' && ((c === 5 && ca) || c > 5)) add('scope', 168, 408, drawScope, clickScope, { label: LL('旧望远镜', 'Old Telescope'), mark: c === 5 ? '!' : null, h: 62, hw: 20 });
    if (aid === 'verda_3' && c === 6 && ca) [[556, 372, 0], [614, 424, 1], [540, 452, 2]].forEach((q) => add('tea' + q[2], q[0], q[1], drawTea(q[2]), () => clickTea(q[2]), { label: LL('野茶', 'Wild Tea'), h: 44, hw: 22, mark: '?' }));
    if (aid === 'nebula_3' && c === 7) { add('cap', 476, 502, (k, T) => people(k, T, 'pilot'), reunion, { label: CAP, mark: '!' }); add('luchi', 546, 494, drawLuchi, reunion, { label: LC, mark: '!' }); }
    if (pid === 'aeris') {
      const p = v('p'), w = v('w');
      if (aid === 'aeris_1') add('queqi', 424, 486, drawQueqi, talkQueqi, { label: QQ, mark: p === 0 || p === 2 || p === 4 ? '!' : p === 1 || p === 3 ? '…' : null });
      if (aid === 'aeris_1' && p === 4) add('fog', 374, 492, crit('gale_3a', 56, { dy: -10, flip: true }), talkQueqi, { h: 50 });
      if (p === 1) LETTERS.forEach((L, i) => { if (L[0] !== aid || v('pl' + i)) return; const q = letterAt(i, t); add('letter' + i, q.x, q.y, (k, T) => drawLetter(k, T, q.k), () => clickLetter(i), { hw: 18, h: 34 }); });
      if (p >= 3) (POSTS[aid] || []).forEach((q, i) => add('post' + i, q[0], q[1], drawPost(q[2] && p >= 4), () => clickPost(q[2]), { label: LL('风信筒', 'Wind-Mail Tube'), mark: p === 3 ? '?' : null, hw: 17, h: 70 }));
      if (aid === 'aeris_2' && w < 3) add('nieye', 205, 478, drawNieye(false), talkNieye2, { label: NY, mark: w === 0 || (w === 1 && hasEl('bolt')) ? '!' : '…' });
      if (aid === 'aeris_3' && w >= 3) {
        add('nieye', 650, 483, drawNieye(w === 5), talkNieye3, { label: NY, mark: w < 5 ? '!' : null, hw: 22 });
        if (w === 5) { add('rack', 540, 500, drawRack(glideReady()), glide, { label: LL('「不落地」风台', '"Never Land" Wind Deck'), mark: glideReady() ? '!' : null, hw: 40, h: 56 }); const T = t * 0.5; add('kid', 540 + Math.cos(T) * 70, 470, crit('gale_2a', 34, { dy: -66 - Math.sin(T * 2) * 14, flip: Math.sin(T) < 0, noShadow: true }), () => {}, { hw: 0.01, h: 0.01 }); }
      }
      if (w === 2) {
        const q = chickTick(aid);
        if (aid === 'aeris_3') add('gust', GUST.x, GUST.y, drawGust, () => say([LL('风从崖下涌上来，把你的衣角吹得笔直。', 'Wind wells up from below the cliff and blows the hem of your coat out straight.'), LL('（把翠翎雏带到这里来。）', '(Bring Jadechick here.)')]), { label: LL('风口', 'Wind Gap'), hw: 20, h: 50 });
        if (q && q.fly) { const u = G.clamp((t - q.fly) / 4.2, 0, 1), x = q.fx + (GUST.x - q.fx) * Math.min(1, u * 5) - Math.sin(u * 5) * 60 * u, hop = u < 0.2 ? Math.sin(u / 0.2 * Math.PI) * 26 : 0, y = u < 0.2 ? hop : u < 0.42 ? -((u - 0.2) / 0.22) * 70 : -70 + ((u - 0.42) / 0.58) * 330;
          add('chick', x, GUST.y - 14, (k, T) => { if (u > 0.24 && u < 0.4) k.globalAlpha = 0.45; G.drawCreature(k, 'gale_2a', 0, -y, 44, { t: T * (u > 0.4 ? 3 : 1), flip: Math.cos(u * 5) < 0, noShadow: true }); }, () => {}, { hw: 0.01, h: 0.01 });
        } else if (q) add('chick', q.x, q.y, (k, T) => G.drawCreature(k, 'gale_2a', q.scare > t ? Math.sin(t * 50) : 0, q.mv ? -Math.abs(Math.sin(T * 11)) * 4 : 0, 42, { t: T, flip: q.dir > 0 }), () => { G.fx.text(q.x, q.y - 44, LL('叽？', 'Cheep?'), '#ffe27a'); snd('leaf'); }, { hw: 17, h: 38, mark: q.lost ? '…' : q.scare > t ? '!' : null, markColor: q.scare > t ? '#ff8a5c' : '#cfe8ff' });
      }
    }
    if (pid === 'nebula') {
      const r = v('r'), h = v('h');
      if (aid === 'nebula_2') add('ting', 250, 408, (k, T) => { // she stands upside down in the pool
        k.save(); ell(k, -14, -20, 122, 30); k.clip(); if (r < 3 || v('rc') === 2) { if (v('rc') === 2) glow(k, 34, -16, 40, '255,226,130', 0.75); glow(k, 0, -22, 46, '190,205,255', 0.55); k.save(); k.translate(Math.sin(T * 1.3) * 1.5, -49); k.scale(1.02 + Math.sin(T * 2.2) * 0.02, -0.9); k.globalAlpha = 0.95; drawTing(k, T); k.restore(); if (v('rc') === 2) star4(k, 34, -16, 9, '#ffe9a0', 1); }
        k.strokeStyle = 'rgba(220,232,255,0.5)'; k.lineWidth = 1.4; for (let i = 0; i < 3; i++) { const u = (T * 0.3 + i / 3) % 1; k.globalAlpha = 1 - u; ell(k, 0, -20, 14 + u * 60, 3 + u * 14); k.stroke(); } k.restore();
      }, talkTing, { label: r === 0 ? LL('不对劲的倒影', 'A Reflection That\'s Wrong') : r === 3 && v('rc') === 1 ? LL('镜面星池', 'Mirror Star Pool') : r >= 4 && v('rc') === 1 ? null : TN(), mark: r === 0 || r === 2 || (r === 1 && nSight() >= 3) || (r === 3 && v('rc') === 2 && v('rb')) ? '!' : r === 1 ? '…' : null, hw: 34, h: 52 });
      if (r === 1) SIGHTS.forEach((q, i) => { if (q[0] === aid && !(q[3] && v('rs' + q[3]))) add('sight' + i, q[1], q[2], drawRipple(near(90, q[1], q[2])), () => clickSight(q), { hw: 22, h: 30, mark: '?', markColor: '#c9d6ff' }); });
      if (aid === 'nebula_1' && v('rc') === 1 && (r === 4 || (r === 3 && v('rb')))) add('tingshore', 376, 480, drawTing, talkTingShore, { label: LL('汀', 'Strand'), mark: r === 3 ? '!' : null, hw: 20 });
      if (aid === 'nebula_1') add('luosheng', 792, 446, drawLuosheng, talkLuosheng, { label: LS, mark: h === 0 || h === 2 || h === 5 ? '!' : h < 5 ? '…' : null, hw: 22 });
      if (h === 1) HUSH.forEach((q, i) => { if (q[0] !== aid || v('hb' + i)) return; if (near(78, q[1], q[2])) add('hush' + i, q[1], q[2], drawHush, () => popHush(i), { label: LL('静默泡', 'Hush Bubble'), hw: 20, h: 46 }); else { const e = hornHint(i); if (e) out.push(e); } });
      if (aid === 'nebula_3' && h === 3) add('song', 300, 556, drawRipple(true), clickSong, { label: LL('倒影星池', 'Reflecting Star Pool'), mark: '!', hw: 40, h: 34 });
      if (aid === 'nebula_3' && h >= 4 && !v('hg') && !v('hr')) add('whale', 254, 556, (k, T) => {
        const y = Math.sin(T * 1.2) * 4; glow(k, 0, -34, 84, '190,220,255', 0.45); k.save(); k.beginPath(); k.rect(-120, -150, 240, 146); k.clip(); G.drawCreature(k, 'star_2c', 0, y + 16, 92, { t: T, lum: true, noShadow: true, flip: true }); k.restore();
        k.strokeStyle = '#e8f2ff'; k.lineWidth = 2; ell(k, 0, -4, 52 + Math.sin(T * 2) * 3, 9); k.stroke(); for (let i = 0; i < 6; i++) { const a = T * 0.8 + (i / 6) * TAU; star4(k, Math.cos(a) * 64, -42 + Math.sin(a) * 34, 5 + 2 * Math.sin(T * 5 + i), i % 2 ? '#fff6c0' : '#bff6ff', 0.8); }
      }, meetWhale, { label: LL('发光的鲸', 'Glowing Whale'), mark: '!', hw: 52, h: 92 });
    }
    return out;
  });

  G.shipExt = G.shipExt || [];
  G.shipExt.push((room) => {
    if (!G.S || !G.S.flags) return [];
    const out = [], c = v('c'), ca = v('ca'), add = (...a) => out.push(E(...a));
    if (room === 'hangar' && boss('verda')) {
      add('locker', 806, 436, drawLocker, clickLocker, { label: c === 9 ? LL('陆迟的储物柜', 'Latimer\'s Locker') : LL('六号柜', 'Locker Six'), mark: wantLocker() ? '!' : null, hw: 32, h: 112 });
      if (c === 9) add('luchi', 738, 496, drawLuchi, talkLuchi, { label: LL('领航员 陆迟', 'Navigator Latimer'), hw: 20 });
    }
    if (c === 1 && ca && CREW[room] && room !== 'bridge') { const q = CREW[room]; add(q[0], q[2], q[3], q[4], () => askCrew(room), { label: q[1], mark: v('ck_' + room) ? null : '!', hw: q[5], h: 66 }); }
    if (room === 'bridge') { // between the star map and the 观天台 (js/x_sky.js), which stands at 689–781
      if (c === 8) { add('table', 640, 524, drawTable, teaParty, { label: LL('六只杯子', 'Six Cups'), mark: '!', hw: 46, h: 58 }); add('luchi', 566, 474, drawLuchi, teaParty, { label: LC, hw: 18 }); }
      else if (c >= 1 && c < 9 && (c > 1 || ca)) add('seat', 600, 470, drawSeat, clickSeat, { label: LL('二号驾驶席', 'Second Pilot\'s Seat'), mark: (c === 1 && ca && !v('ck_bridge')) || (c === 4 && ca) ? '!' : null, hw: 28, h: 82 });
    }
    return out;
  });

  // return visits: leaving 星渊 lets time pass there; the whale is back at the pool on the next visit
  G.on('scene', (d) => { if (d.name === 'ship' && v('r') === 3 && !v('rb')) set({ rb: 1 }); });
  G.on('enterArea', (d) => { if (v('hr') && d.area !== 'nebula_3') S().hr = 0; if (v('r') === 3 && !v('rb') && d.planet !== 'nebula') set({ rb: 1 }); });

  G.ITEMS.tc_mirrorcap = { name: LL('镜渊胶囊', 'Mirrordeep Capsule'), kind: 'ball', mult: 6, desc: LL('汀用最平的一层水面卷成的胶囊。照住的星灵很难挣脱，商店里买不到。', 'A Capsule that Strand rolled from the flattest layer of the water. A Lumen caught in it can hardly break free. No shop sells it.') };

  // =====================================================================
  // log entries: one per step; `desc` is read when the log opens, so it always names the next thing to do
  // =====================================================================
  const Q = (id, tag, key, n, title, reward, req, desc, o) => {
    const q = Object.assign({ id: 'tc_' + id, tag, title, goal: 1, value: () => (v(key) >= n ? 1 : 0), reward, req }, o);
    Object.defineProperty(q, 'desc', { enumerable: true, get: typeof desc === 'function' ? desc : () => desc }); G.quests.add(q);
  };
  const S1 = LL('支线', 'Side'), C1 = LL('船员', 'Crew');
  Q('p1', S1, 'p', 1, LL('风里的信 · 开了的邮包', 'Letters on the Wind · The Open Mailbag'), { coins: 200 }, ['m_boss_terron'], LL('穹风星的云阶码头上，有个风邮差正对着空邮包发愁。去听听怎么回事。', 'At Cloudstep Dock on Aeria, a wind courier is fretting over an empty mailbag. Go and hear what happened.'));
  Q('p2', S1, 'p', 2, LL('风里的信 · 追信', 'Letters on the Wind · The Chase'), { coins: 600, items: { potion2: 2 } }, ['tc_p1'], LL('五封信在穹风星上乱飘：码头两封、浮岛长廊两封、苍穹之巅一封。等信落下来歇着的时候，走过去捡。', 'Five letters are drifting around Aeria: two at the dock, two on Skyisle Walk, one on Firmament Peak. When a letter comes down to rest, walk over and pick it up.'), { goal: 5, value: () => (v('p') >= 2 ? 5 : nLetters()) });
  Q('p3', S1, 'p', 3, LL('风里的信 · 没有地址', 'Letters on the Wind · No Address'), { coins: 200 }, ['tc_p2'], LL('把五封信交给云阶码头的鹊七。', 'Give the five letters to Maggie at Cloudstep Dock.'));
  Q('p4', S1, 'p', 4, LL('风里的信 · 画上的地方', 'Letters on the Wind · The Place in the Drawing'), { coins: 800 }, ['tc_p3'], LL('「圆圆的大耳朵听着落日，木桥躺在它脚边。过了桥就是我家。」在穹风星找到画里的地方，把信投进那里的风信筒。', '"A big round ear listens to the sunset, a wooden bridge lies at its feet. Across the bridge is my home." Find the place in the drawing on Aeria, and drop the letter into the wind-mail tube there.'));
  Q('p5', S1, 'p', 5, LL('风里的信 · 回执', 'Letters on the Wind · Receipt'), { coins: 1000, items: { capsule3: 1 } }, ['tc_p4'], LL('带着信筒里的住客，回云阶码头找鹊七。', 'Take the tube\'s lodger back to Maggie at Cloudstep Dock.'));
  Q('w1', S1, 'w', 1, LL('不落地 · 停飞的人', 'Never Land · The Grounded Man'), { coins: 200 }, ['m_boss_terron'], LL('浮岛长廊的西边，有人天天在修同一副翅膀。去和他说说话。', 'On the west side of Skyisle Walk, someone mends the same pair of wings day after day. Go and talk to him.'));
  Q('w2', S1, 'w', 2, LL('不落地 · 一口电', 'Never Land · A Bite of Current'), { coins: 500 }, ['tc_w1'], LL('让队伍里有一只雷系星灵，再去浮岛长廊找聂野。山顶「遗落风标」附近偶尔能遇到。', 'Put a Bolt Lumen in your team, then go to Wilder on Skyisle Walk. Now and then you can meet one near the Lost Wind Vane on the peak.'));
  Q('w3', S1, 'w', 3, LL('不落地 · 慢慢走', 'Never Land · Slowly Now'), { coins: 900, items: { potion3: 1 } }, ['tc_w2'], LL('把翠翎雏从浮岛长廊带到苍穹之巅的风口。走太远它会坐下，回到它身边就会继续跟；野生星灵靠近时，等它缓一缓。', 'Lead Jadechick from Skyisle Walk to the wind gap on Firmament Peak. If you go too far it sits down; go back to it and it will follow again. When a wild Lumen comes near, give it a moment.'));
  Q('w4', S1, 'w', 4, LL('不落地 · 今天还是明天', 'Never Land · Today or Tomorrow'), { coins: 1200 }, ['tc_w3'], LL('在苍穹之巅和聂野切磋一场。赢了，他今天就飞。', 'Have a match with Wilder on Firmament Peak. If you win, he flies today.'));
  Q('w5', S1, 'w', 5, LL('不落地 · 第四步', 'Never Land · The Fourth Step'), { coins: 800, items: { capsule3: 1 } }, ['tc_w4'], LL('在苍穹之巅再和聂野说说话，看他起飞。', 'Talk to Wilder again on Firmament Peak and watch him take off.'));
  Q('r1', S1, 'r', 1, LL('镜子那边 · 不对劲的倒影', 'Beyond the Mirror · A Reflection That\'s Wrong'), { coins: 300 }, ['m_boss_aeris'], LL('星云回廊的镜面星池里，映着一个不是你的人。去水边看看。', 'The Mirror Star Pool in the Nebula Gallery is reflecting someone who isn\'t you. Go to the water and look.'));
  Q('r2', S1, 'r', 2, LL('镜子那边 · 水照不出来的东西', 'Beyond the Mirror · What Water Can\'t Show'), { coins: 1000 }, ['tc_r1'], () => (nSight() >= 3 ? LL('三样都找齐了，回星云回廊的镜面星池交给她。', 'You have all three. Take them to her at the Mirror Star Pool in the Nebula Gallery.') : LL('在星渊三个区域找会泛光的地方：' + VERSE.filter((_, i) => !v('rs' + (i + 1))).join(''), 'Look for faintly glowing places in the three areas of the Star Abyss: ' + VERSE.filter((_, i) => !v('rs' + (i + 1))).join(' '))), { goal: 4, value: () => (v('r') >= 2 ? 4 : nSight()) });
  Q('r3', S1, 'r', 3, LL('镜子那边 · 汀', 'Beyond the Mirror · Strand'), { coins: 800 }, ['tc_r2'], LL('汀要做她的第一个决定。去镜面星池，告诉她你怎么想。', 'Strand is about to make her first decision. Go to the Mirror Star Pool and tell her what you think.'));
  Q('r4', S1, 'r', 4, LL('镜子那边 · 后来', 'Beyond the Mirror · Afterward'), { coins: 1200 }, ['tc_r3'], () => (v('rb') ? (v('rc') === 1 ? LL('回星渊的微光渡口，看看上了岸的汀。', 'Go back to Glimmer Crossing in the Star Abyss and see Strand, who has come ashore.') : LL('回星云回廊的镜面星池，看看灯旁边的汀。', 'Go back to the Mirror Star Pool in the Nebula Gallery and see Strand by her lamp.')) : LL('先离开星渊（回一趟萤火号），给汀一点时间，再回来看她。', 'Leave the Star Abyss first (go back to the Firefly). Give Strand a little time, then come and see her.')));
  Q('h1', S1, 'h', 1, LL('第一声 · 叫不应的人', 'First Voice · The Man Who Doesn\'t Answer'), { coins: 300 }, ['m_boss_aeris'], LL('微光渡口的东边，有个背着大铜喇叭的人，喊他也不回头。绕到他面前试试。', 'On the east side of Glimmer Crossing there is a man with a big copper horn on his back. He doesn\'t turn when you call. Try walking around in front of him.'));
  Q('h2', S1, 'h', 2, LL('第一声 · 静默泡', 'First Voice · Hush Bubbles'), { coins: 1000, items: { potion3: 1 } }, ['tc_h1'], LL('星渊的三个区域各藏着一个静默泡。跟着身上的光环走：颜色越暖、跳得越快，就越近；走到跟前它会现形。', 'A hush bubble is hidden in each of the three areas of the Star Abyss. Follow the rings of light around you: the warmer the color and the faster they beat, the closer you are. Right up close, it will show itself.'), { goal: 3, value: () => (v('h') >= 2 ? 3 : nHush()) });
  Q('h3', S1, 'h', 4, LL('第一声 · 唱给水底听', 'First Voice · Sing to the Deep'), { coins: 1000 }, ['tc_h2'], () => (v('h') <= 2 ? LL('把三个静默泡里的声音带给微光渡口的洛笙。', 'Take the sounds from the three hush bubbles to Timbre at Glimmer Crossing.') : LL('队伍里带一只潮系星灵，去诞生之环南边的倒影星池，把调子唱给水底听。', 'With a Tide Lumen in your team, go to the Reflecting Star Pool on the south side of the Ring of Birth and sing the tune to the deep.')));
  Q('h4', S1, 'h', 5, LL('第一声 · 发光的鲸', 'First Voice · The Glowing Whale'), { coins: 1000 }, ['tc_h3'], LL('诞生之环的倒影星池里，那条发光的鲸在等你。它可以被收容。', 'The glowing whale is waiting for you in the Reflecting Star Pool at the Ring of Birth. It can be befriended.'));
  Q('h5', S1, 'h', 6, LL('第一声 · 第四百零八', 'First Voice · Number Four Hundred and Eight'), { coins: 1500 }, ['tc_h4'], LL('回微光渡口，告诉洛笙它叫了。', 'Go back to Glimmer Crossing and tell Timbre that it sang.'));
  const lock = (a, b) => () => (v('ca') ? b : a);
  Q('c1', C1, 'c', 1, LL('第六只杯子 · 两短一长', 'The Sixth Cup · Two Short, One Long'), { coins: 300 }, ['m_boss_verda'], LL('萤火号的机库里，没人用的六号柜在响。去看看。', 'In the Firefly\'s Hangar, something is making a noise in Locker Six, which nobody uses. Go and see.'));
  Q('c2', C1, 'c', 2, LL('第六只杯子 · 不放糖的茶', 'The Sixth Cup · Tea Without Sugar'), { coins: 500, items: { potion2: 2 } }, ['tc_c1', 'm_boss_marea'], () => (!v('ca') ? LL('六号柜的第二颗星亮了，去机库听一听。', 'The second star on Locker Six is lit. Go and listen in the Hangar.') : nAsk() >= 4 ? LL('四个人都问过了。回机库的六号柜，想想杯子是谁的。', 'You\'ve asked all four. Go back to Locker Six in the Hangar and think about whose cup it is.') : LL('拿着豁口的杯子，去问问补给站、医疗舱、研究室和舰桥。', 'Take the chipped cup and ask around at the Supply Station, the Medbay, the Lab and the Bridge.')));
  Q('c3', C1, 'c', 3, LL('第六只杯子 · 三座信标', 'The Sixth Cup · Three Beacons'), { coins: 900, items: { capsule2: 3 } }, ['tc_c2', 'm_boss_pyra'], lock(LL('六号柜的第三颗星亮了，去机库听一听。', 'The third star on Locker Six is lit. Go and listen in the Hangar.'), LL('调准三座回声信标：翠原星的萤火降落坪、澜海星的贝壳栈桥、炽岩星的余烬营地。', 'Tune the three echo beacons: Firefly Landing on Verda, Seashell Pier on Marea and Ember Camp on Ignea.')), { goal: 3, value: () => (v('c') >= 3 ? 3 : Math.min(2, nBeacon())) });
  Q('c4', C1, 'c', 4, LL('第六只杯子 · 那天在打雷', 'The Sixth Cup · It Was Thundering That Day'), { coins: 900, items: { battery: 1 } }, ['tc_c3', 'm_boss_volta'], lock(LL('六号柜的第四颗星亮了，去机库听一听。', 'The fourth star on Locker Six is lit. Go and listen in the Hangar.'), LL('第四座信标在霆云星的避雷港，早就没电了。队伍里带一只雷系星灵去叫醒它。', 'The fourth beacon is at Rodhaven Harbor on Volta. It ran out of power long ago. Bring a Bolt Lumen in your team to wake it.')));
  Q('c5', C1, 'c', 5, LL('第六只杯子 · 二号驾驶席', 'The Sixth Cup · Second Pilot\'s Seat'), { coins: 1500, items: { potion3: 1 } }, ['tc_c4', 'm_boss_terron'], lock(LL('六号柜的第五颗星亮了，去机库听一听。', 'The fifth star on Locker Six is lit. Go and listen in the Hangar.'), LL('舰长在舰桥的二号驾驶席旁等你。赢过他，拿到星渊的航图。', 'The captain is waiting for you by the Second Pilot\'s Seat on the Bridge. Beat him, and get the chart of the Star Abyss.')));
  Q('c6', C1, 'c', 6, LL('第六只杯子 · 听反了的话', 'The Sixth Cup · Words Heard Backward'), { coins: 1500, items: { capsule3: 1 } }, ['tc_c5', 'm_boss_aeris'], lock(LL('六号柜的第六颗星亮了，去机库听一听。', 'The sixth star on Locker Six is lit. Go and listen in the Hangar.'), LL('去穹风星的苍穹之巅，用那架旧望远镜找出星渊门口的灯。它的节奏，和柜子里的敲门声一样。', 'Go to Firmament Peak on Aeria and use the old telescope to find the lamp at the entrance to the Star Abyss. It keeps the same rhythm as the knocking in the locker.')));
  Q('c7', C1, 'c', 7, LL('第六只杯子 · 带茶', 'The Sixth Cup · Bring Tea'), { coins: 1000 }, ['tc_c6', 'm_boss_nebula'], lock(LL('七颗星全亮了。去机库，把录音听完。', 'All seven stars are lit. Go to the Hangar and hear the recording to the end.'), LL('去翠原星的古树深处摘茶。「一芽两叶，别贪。」', 'Pick tea in Elder Tree Deep on Verda. "One bud, two leaves. Don\'t be greedy."')));
  Q('c8', C1, 'c', 8, LL('第六只杯子 · 接他回家', 'The Sixth Cup · Bringing Him Home'), { coins: 2000 }, ['tc_c7'], LL('带着茶，去星渊的诞生之环。', 'Take the tea to the Ring of Birth in the Star Abyss.'));
  Q('c9', C1, 'c', 9, LL('第六只杯子 · 已就位', 'The Sixth Cup · In Position'), { coins: 4000, items: { capsule3: 3 } }, ['tc_c8'], LL('回萤火号的舰桥，大家都在等。', 'Go back to the Firefly\'s Bridge. Everyone is waiting.'));
})();
