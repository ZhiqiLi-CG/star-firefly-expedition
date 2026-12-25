// Extra 'cabin' 星灵小屋: team mons roam a cosy cabin; pet / feed / play; bond levels with one-time gifts.
(function () {
  const G = window.G;
  const CW = 760, CH = 380;
  const AREA = { x0: 50, x1: 710, y0: 238, y1: 362 };
  const CD = 20000;                       // per-action cooldown per mon (ms)
  const XP_AT = [3, 8, 15, 25, 40];       // accumulated interactions needed for lv 1..5
  const DECAY_PER_MIN = 0.12;             // mood lost per real minute
  const GIFTS = [
    { coins: 50, msg: LL('把今天捡到的小亮片送给你，谢谢你照顾我！', "I found something shiny today. It's yours, for looking after me!") },
    { items: { potion: 2 }, coins: 0, msg: LL('我藏了点修复喷雾，给你备着~', 'I hid some Mending Spray away, just in case you need it~') },
    { coins: 150, msg: LL('这是我攒的零花，你拿去买胶囊吧！', 'These are my savings. Go buy yourself some capsules!') },
    { items: { capsule2: 2 }, coins: 0, msg: LL('和你在一起最安心了，这个送你！', "I feel safest when I'm with you. Here, have this!") },
    { coins: 300, items: { potion3: 2 }, msg: LL('你是我最重要的伙伴！这是我全部的宝贝~', 'You matter more to me than anyone! These are all my treasures~') },
  ];

  if (!document.getElementById('cabin-style')) {
    const st = document.createElement('style');
    st.id = 'cabin-style';
    st.textContent = '.cabin-wrap{display:flex;flex-direction:column;align-items:center;gap:8px}' +
      '.cabin-cv{width:760px;height:380px;max-width:100%;border-radius:12px;border:2px solid #2a4d66;background:#0b1626;cursor:pointer;display:block}' +
      '.cabin-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center}' +
      '.cabin-info{min-width:200px;text-align:center;font-size:14px}';
    document.head.appendChild(st);
  }

  function store() {
    const S = G.S;
    if (!S.x_cabin || typeof S.x_cabin !== 'object') S.x_cabin = {};
    if (!S.x_cabin.bond) S.x_cabin.bond = {};
    const bond = S.x_cabin.bond;
    const own = {};
    S.team.forEach((m) => { own[m.uid] = 1; });
    S.box.forEach((m) => { own[m.uid] = 1; });
    try { JSON.stringify((S.x_expedition && S.x_expedition.slots) || [], (k, v) => { if (k === 'uid') own[v] = 1; return v; }); } catch (e) { /* ignore */ } // away on dispatch is still ours
    Object.keys(bond).forEach((k) => { if (!own[k]) delete bond[k]; });
    return S.x_cabin;
  }
  function getBond(uid) {
    const bd = store().bond;
    let b = bd[uid];
    if (!b) b = bd[uid] = { mood: 50, lv: 0, last: Date.now() };
    if (b.xp == null) b.xp = 0;
    if (!b.cd) b.cd = {};
    return b;
  }
  function decay(b) {
    const now = Date.now();
    const mins = Math.max(0, (now - (b.last || now)) / 60000);
    b.mood = G.clamp(b.mood - mins * DECAY_PER_MIN, 0, 100);
    b.last = now;
  }
  function sfx(n) { try { G.audio.sfx(n); } catch (e) {} }

  function open() {
    const team = G.S.team;
    store();
    const cv = G.ui.el('canvas', { class: 'cabin-cv', width: CW, height: CH });
    const ctx = cv.getContext('2d');
    const info = G.ui.el('div', { class: 'cabin-info muted', text: LL('点击一只星灵选中它', 'Click a Lumen to select it') });
    const wrap = G.ui.el('div', { class: 'cabin-wrap' });
    let running = true, raf = 0, last = performance.now(), T = 0;
    let sel = null, ball = null, snack = null;
    const parts = []; // hearts / sparkles
    const btns = {};

    // ---- sprites ----
    const sprites = [];
    function syncSprites() {
      G.S.team.forEach((m) => {
        if (!sprites.some((s) => s.mon === m)) {
          const x = G.rand(AREA.x0, AREA.x1), y = G.rand(AREA.y0, AREA.y1);
          sprites.push({ mon: m, x, y, tx: x, ty: y, dir: Math.random() < 0.5 ? -1 : 1, wait: G.rand(0.3, 2), speed: G.rand(28, 44), hop: 0, task: null, eat: 0 });
        }
      });
      for (let i = sprites.length - 1; i >= 0; i--) if (!G.S.team.includes(sprites[i].mon)) sprites.splice(i, 1);
    }
    syncSprites();
    sprites.forEach((s) => { decay(getBond(s.mon.uid)); });

    function burstHearts(x, y, n, col) {
      for (let i = 0; i < n; i++) parts.push({ x: x + G.rand(-18, 18), y: y + G.rand(-10, 10), vx: G.rand(-14, 14), vy: G.rand(-48, -24), life: G.rand(0.9, 1.5), age: 0, s: G.rand(7, 12), col: col || '#ff6f91' });
    }
    function say(sp, text) { parts.push({ txt: text, x: sp.x, y: sp.y - 90, vx: 0, vy: -10, life: 1.4, age: 0 }); }

    // ---- bond logic ----
    function interact(sp, kind, moodGain) {
      const b = getBond(sp.mon.uid);
      decay(b);
      const now = Date.now();
      let counted = false;
      if (!b.cd[kind] || now - b.cd[kind] >= CD) {
        b.cd[kind] = now; counted = true;
        b.mood = G.clamp(b.mood + moodGain, 0, 100);
        b.xp += 1;
        while (b.lv < 5 && b.xp >= XP_AT[b.lv]) {
          b.lv++;
          const g = GIFTS[b.lv - 1];
          if (g.coins) G.S.coins += g.coins;
          if (g.items) Object.keys(g.items).forEach((k) => G.addItem(k, g.items[k]));
          const parts2 = [];
          if (g.coins) parts2.push(g.coins + LL(' 星币', ' Star Coins'));
          if (g.items) Object.keys(g.items).forEach((k) => parts2.push((G.ITEMS[k] ? G.ITEMS[k].name : k) + '×' + g.items[k]));
          G.ui.toast(LL(G.monName(sp.mon) + '：「' + g.msg + '」（好感 Lv' + b.lv + '，获得 ' + parts2.join('、') + '）', G.monName(sp.mon) + ': "' + g.msg + '" (Bond Lv' + b.lv + ', received ' + parts2.join(', ') + ')'), 4200);
          sfx('coin'); burstHearts(sp.x, sp.y - 40, 14, '#ffd84a');
          G.hud.refresh();
        }
      } else {
        b.mood = G.clamp(b.mood + moodGain * 0.25, 0, 100);
      }
      b.last = now;
      G.save();
      refreshInfo();
      return counted;
    }

    function hearts(b) {
      const n = Math.round(b.mood / 20);
      let s = '';
      for (let i = 0; i < 5; i++) s += i < n ? '♥' : '♡';
      return s;
    }
    function stars(b) {
      let s = '';
      for (let i = 0; i < 5; i++) s += i < b.lv ? '★' : '☆';
      return s;
    }
    function refreshInfo() {
      info.innerHTML = '';
      if (!G.S.team.length) { info.textContent = LL('队伍里还没有星灵。', 'No Lumens on your team yet.'); return; }
      if (!sel) { info.className = 'cabin-info muted'; info.textContent = LL('点击一只星灵选中它', 'Click a Lumen to select it'); return; }
      const b = getBond(sel.mon.uid);
      info.className = 'cabin-info';
      info.appendChild(G.ui.el('div', { html: '<b>' + G.monName(sel.mon) + '</b> Lv' + sel.mon.lv + '　<span style="color:#ffd84a">' + stars(b) + '</span>　<span style="color:#ff6f91">' + hearts(b) + '</span>' }));
      const next = b.lv < 5 ? LL('再互动 ' + (XP_AT[b.lv] - b.xp) + ' 次升到好感 Lv' + (b.lv + 1), (XP_AT[b.lv] - b.xp) + ' more to reach Bond Lv' + (b.lv + 1)) : LL('好感已满', 'Bond is full');
      info.appendChild(G.ui.el('div', { class: 'muted', style: 'font-size:12px', text: LL('心情 ', 'Mood ') + Math.round(b.mood) + '/100 · ' + next }));
    }

    // ---- actions ----
    function needSel() {
      if (!G.S.team.length) { G.ui.toast(LL('队伍里没有星灵。', 'There are no Lumens on your team.')); return false; }
      if (!sel) { G.ui.toast(LL('先点击选中一只星灵。', 'Click a Lumen to select it first.')); sfx('error'); return false; }
      return true;
    }
    // a snack or a ball under way is finished first; nothing replaces it and nothing is paid twice
    function busy() {
      const k = sel.task && sel.task.type;
      if (k !== 'snack' && k !== 'eat' && k !== 'ball') return false;
      G.ui.toast(G.monName(sel.mon) + (k === 'ball' ? LL('正追着球跑，等它玩完。', ' is chasing the ball. Let it finish.') : LL('正惦记着零食，等它吃完。', ' has its mind on the snack. Let it finish.')));
      return true;
    }
    function doPet() {
      if (!needSel() || busy()) return;
      sfx('heal');
      sel.task = { type: 'pet', t: 1.2 }; sel.tx = sel.x; sel.ty = sel.y; sel.hop = 1;
      burstHearts(sel.x, sel.y - 50, 9);
      interact(sel, 'pet', 6);
    }
    function doFeed() {
      if (!needSel() || busy()) return;
      if (snack) { G.ui.toast(LL('零食还没吃完呢。', "The snack isn't finished yet.")); return; }
      if (G.S.coins < 20) { G.ui.toast(LL('星币不够（需要 20）。', 'Not enough Star Coins (20 needed).')); sfx('error'); return; }
      G.S.coins -= 20; G.hud.refresh(); sfx('coin');
      snack = { x: G.rand(AREA.x0 + 40, AREA.x1 - 40), y: G.rand(AREA.y0 + 10, AREA.y1), h: -160, who: sel };
      sel.task = { type: 'snack' };
      G.save();
    }
    function doPlay() {
      if (!needSel() || busy()) return;
      if (ball) { G.ui.toast(LL('球还在滚呢。', 'The ball is still rolling.')); return; }
      sfx('click');
      throwBall(sel, 3);
    }
    function throwBall(sp, rounds) {
      ball = { x: sp.x, y: sp.y - 20, tx: G.rand(AREA.x0, AREA.x1), ty: G.rand(AREA.y0, AREA.y1), p: 0, who: sp, rounds, h: 0 };
      sp.task = { type: 'ball' };
    }

    function mkBtn(key, label, fn, cls) {
      btns[key] = G.ui.el('button', { class: 'btn ' + (cls || ''), text: label, onclick: () => { fn(); } });
      return btns[key];
    }
    const bar = G.ui.el('div', { class: 'cabin-bar' }, [
      mkBtn('pet', LL('抚摸', 'Pet'), doPet), mkBtn('feed', LL('喂食（20星币）', 'Feed (20 Coins)'), doFeed), mkBtn('play', LL('玩耍', 'Play'), doPlay), info,
    ]);
    wrap.appendChild(cv); wrap.appendChild(bar);
    refreshInfo();

    // ---- input ----
    cv.addEventListener('pointerdown', (e) => {
      const r = cv.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * CW, y = ((e.clientY - r.top) / r.height) * CH;
      let hit = null, best = 1e9;
      sprites.forEach((s) => {
        const sz = 64 * ((G.SPECIES[s.mon.sp] && G.SPECIES[s.mon.sp].look && G.SPECIES[s.mon.sp].look.scale) || 1);
        if (Math.abs(x - s.x) < sz * 0.5 && y > s.y - sz * 1.05 && y < s.y + 8) {
          const d = Math.abs(y - (s.y - sz * 0.45));
          if (d < best) { best = d; hit = s; }
        }
      });
      if (hit) { sel = hit; sfx('click'); refreshInfo(); burstHearts(hit.x, hit.y - 70, 2, '#9fe8ff'); }
      else if (sel) { sel = null; refreshInfo(); }
    });

    // ---- update ----
    function walkTo(s, dt, speed) {
      const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy);
      if (d < 3) return true;
      const st = Math.min(d, speed * dt);
      s.x += (dx / d) * st; s.y += (dy / d) * st;
      if (Math.abs(dx) > 2) s.dir = dx > 0 ? 1 : -1;
      return false;
    }
    function update(dt) {
      T += dt;
      syncSprites();
      sprites.forEach((s) => {
        s.hop = Math.max(0, s.hop - dt * 1.6);
        const tk = s.task;
        if (tk && tk.type === 'pet') { tk.t -= dt; if (tk.t <= 0) s.task = null; return; }
        if (tk && tk.type === 'snack') {
          if (!snack || snack.who !== s) { s.task = null; return; }
          if (snack.h < 0) return; // still falling
          s.tx = snack.x; s.ty = snack.y;
          if (walkTo(s, dt, 80)) { s.task = { type: 'eat', t: 1.6 }; }
          return;
        }
        if (tk && tk.type === 'eat') {
          tk.t -= dt; s.hop = 0.35 + 0.2 * Math.sin(T * 14);
          if (Math.random() < dt * 6) parts.push({ x: s.x + s.dir * 14, y: s.y - 20, vx: G.rand(-20, 20), vy: G.rand(-40, -15), life: 0.5, age: 0, s: 3, col: '#ffcf70' });
          if (tk.t <= 0) {
            snack = null; s.task = null;
            const m = s.mon, mx = G.statsOf(m).hp;
            if (m.hp > 0) m.hp = Math.min(mx, m.hp + Math.ceil(mx * 0.15));
            sfx('heal'); burstHearts(s.x, s.y - 50, 12);
            parts.push({ txt: m.hp > 0 ? LL('好吃！体力+15%', 'Yum! HP +15%') : LL('好吃！', 'Yum!'), x: s.x, y: s.y - 95, vx: 0, vy: -12, life: 1.5, age: 0 });
            interact(s, 'feed', 14);
          }
          return;
        }
        if (tk && tk.type === 'ball') {
          if (!ball || ball.who !== s) { s.task = null; return; }
          if (ball.p < 1) return; // ball in flight
          s.tx = ball.x; s.ty = ball.y;
          if (walkTo(s, dt, 105)) {
            s.hop = 1; sfx('click');
            const rounds = ball.rounds - 1;
            burstHearts(s.x, s.y - 40, 3, '#ffd84a');
            if (rounds <= 0) { ball = null; s.task = null; parts.push({ txt: LL('好玩！', 'Fun!'), x: s.x, y: s.y - 90, vx: 0, vy: -12, life: 1.2, age: 0 }); interact(s, 'play', 12); }
            else throwBall(s, rounds);
          }
          return;
        }
        // wander
        if (s.wait > 0) {
          s.wait -= dt;
          if (s.wait <= 0) { s.tx = G.clamp(s.x + G.rand(-140, 140), AREA.x0, AREA.x1); s.ty = G.clamp(s.y + G.rand(-45, 45), AREA.y0, AREA.y1); }
          return;
        }
        if (walkTo(s, dt, s.speed)) { s.wait = G.rand(1, 4); if (Math.random() < 0.25) s.dir = -s.dir; }
      });
      if (snack && snack.h < 0) { snack.h = Math.min(0, snack.h + 260 * dt); }
      if (ball && ball.p < 1) {
        ball.p = Math.min(1, ball.p + dt * 1.1);
        const p = ball.p, sx = ball.who.x, sy = ball.who.y - 20;
        if (!ball.sx) { ball.sx = sx; ball.sy = ball.who.y; }
        ball.x = ball.sx + (ball.tx - ball.sx) * p;
        ball.y = ball.sy + (ball.ty - ball.sy) * p;
        ball.h = Math.sin(p * Math.PI) * 90;
      } else if (ball) ball.h = Math.abs(Math.sin(T * 6)) * 0 ;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.age >= p.life) parts.splice(i, 1);
      }
    }

    // ---- drawing ----
    function heart(c, x, y, s, col, a) {
      c.save(); c.globalAlpha = a; c.fillStyle = col; c.translate(x, y); c.scale(s / 10, s / 10);
      c.beginPath(); c.moveTo(0, 3); c.bezierCurveTo(-10, -4, -5, -11, 0, -5); c.bezierCurveTo(5, -11, 10, -4, 0, 3); c.fill(); c.restore();
    }
    function drawRoom(c) {
      // wall
      let g = c.createLinearGradient(0, 0, 0, 230);
      g.addColorStop(0, '#2b3a66'); g.addColorStop(1, '#3d4f80');
      c.fillStyle = g; c.fillRect(0, 0, CW, 230);
      // wall panels
      c.strokeStyle = 'rgba(255,255,255,0.07)'; c.lineWidth = 2;
      for (let x = 60; x < CW; x += 120) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 230); c.stroke(); }
      // wainscot
      c.fillStyle = '#2a3560'; c.fillRect(0, 196, CW, 34);
      c.fillStyle = '#ffcf70'; c.fillRect(0, 194, CW, 4);
      // floor
      g = c.createLinearGradient(0, 230, 0, CH);
      g.addColorStop(0, '#8a6a4a'); g.addColorStop(1, '#6b4f38');
      c.fillStyle = g; c.fillRect(0, 230, CW, CH - 230);
      c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 1.5;
      for (let y = 250; y < CH; y += 22) { c.beginPath(); c.moveTo(0, y); c.lineTo(CW, y); c.stroke(); }
      for (let r = 0; r < 7; r++) for (let x = (r % 2) * 60; x < CW; x += 120) { c.beginPath(); c.moveTo(x, 230 + r * 22); c.lineTo(x, 252 + r * 22); c.stroke(); }
      // round window to space
      const wx = 560, wy = 100, wr = 66;
      c.save(); c.beginPath(); c.arc(wx, wy, wr, 0, 7); c.clip();
      g = c.createRadialGradient(wx, wy, 5, wx, wy, wr);
      g.addColorStop(0, '#12204a'); g.addColorStop(1, '#070c22');
      c.fillStyle = g; c.fillRect(wx - wr, wy - wr, wr * 2, wr * 2);
      for (let i = 0; i < 26; i++) {
        const sx = wx - wr + ((i * 53) % 131), sy = wy - wr + ((i * 37 + 11) % 131);
        const tw = 0.5 + 0.5 * Math.sin(T * 2 + i);
        c.fillStyle = 'rgba(255,255,230,' + (0.35 + 0.65 * tw) + ')'; c.fillRect(sx, sy, i % 5 === 0 ? 2.5 : 1.5, i % 5 === 0 ? 2.5 : 1.5);
      }
      // small planet + shooting star
      c.fillStyle = '#e8805a'; c.beginPath(); c.arc(wx + 28, wy + 22, 15, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.arc(wx + 23, wy + 17, 6, 0, 7); c.fill();
      c.strokeStyle = '#f6e7a8'; c.lineWidth = 3; c.beginPath(); c.ellipse(wx + 28, wy + 22, 24, 5, -0.3, 0, 7); c.stroke();
      const sp = (T * 0.25) % 1;
      c.strokeStyle = 'rgba(255,255,255,' + (1 - sp) + ')'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(wx - 50 + sp * 80, wy - 40 + sp * 40); c.lineTo(wx - 62 + sp * 80, wy - 46 + sp * 40); c.stroke();
      c.restore();
      c.strokeStyle = '#ffcf70'; c.lineWidth = 7; c.beginPath(); c.arc(wx, wy, wr, 0, 7); c.stroke();
      c.strokeStyle = '#c78f3a'; c.lineWidth = 3; c.beginPath(); c.arc(wx, wy, wr + 4, 0, 7); c.stroke();
      c.strokeStyle = '#ffcf70'; c.lineWidth = 4; c.beginPath(); c.moveTo(wx - wr, wy); c.lineTo(wx + wr, wy); c.moveTo(wx, wy - wr); c.lineTo(wx, wy + wr); c.stroke();
      // shelf with trinkets
      c.fillStyle = '#c78f3a'; c.fillRect(110, 118, 130, 8);
      c.fillStyle = '#5fbf6b'; c.fillRect(124, 96, 22, 22); c.fillStyle = '#f2c832'; c.beginPath(); c.arc(170, 108, 10, 0, 7); c.fill();
      c.fillStyle = '#b48cf0'; c.beginPath(); c.moveTo(200, 118); c.lineTo(212, 92); c.lineTo(224, 118); c.fill();
      // picture frame
      c.fillStyle = '#ffcf70'; c.fillRect(300, 60, 80, 62); c.fillStyle = '#1b2b50'; c.fillRect(306, 66, 68, 50);
      c.fillStyle = '#ffe36e'; c.beginPath(); c.arc(340, 90, 9, 0, 7); c.fill();
      c.fillStyle = '#4aa8e8'; c.beginPath(); c.moveTo(306, 116); c.lineTo(330, 100); c.lineTo(350, 112); c.lineTo(374, 98); c.lineTo(374, 116); c.fill();
      // rug
      c.fillStyle = '#7a3b57'; c.beginPath(); c.ellipse(380, 305, 230, 52, 0, 0, 7); c.fill();
      c.fillStyle = '#e8b04a'; c.beginPath(); c.ellipse(380, 305, 208, 44, 0, 0, 7); c.fill();
      c.fillStyle = '#3a8f95'; c.beginPath(); c.ellipse(380, 305, 184, 36, 0, 0, 7); c.fill();
      c.fillStyle = '#fff3b0';
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; c.beginPath(); c.arc(380 + Math.cos(a) * 130, 305 + Math.sin(a) * 24, 4, 0, 7); c.fill(); }
      // plants
      plant(c, 56, 232, 1); plant(c, 705, 236, 1.15);
      // lamp (firefly)
      const lx = 440, ly = 150, glow = 0.7 + 0.3 * Math.sin(T * 2.2);
      c.strokeStyle = '#caa86a'; c.lineWidth = 2; c.beginPath(); c.moveTo(lx, 0); c.lineTo(lx, ly - 24); c.stroke();
      g = c.createRadialGradient(lx, ly + 6, 4, lx, ly + 6, 80);
      g.addColorStop(0, 'rgba(255,240,120,' + 0.45 * glow + ')'); g.addColorStop(1, 'rgba(255,240,120,0)');
      c.fillStyle = g; c.fillRect(lx - 90, ly - 80, 180, 180);
      c.fillStyle = 'rgba(190,240,255,0.55)';
      c.beginPath(); c.ellipse(lx - 14, ly - 6, 15, 7, -0.5, 0, 7); c.fill();
      c.beginPath(); c.ellipse(lx + 14, ly - 6, 15, 7, 0.5, 0, 7); c.fill();
      c.fillStyle = '#3a3050'; c.beginPath(); c.ellipse(lx, ly - 12, 7, 8, 0, 0, 7); c.fill();
      c.fillStyle = '#4a4268'; c.beginPath(); c.ellipse(lx, ly + 4, 9, 14, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,238,110,' + glow + ')'; c.beginPath(); c.ellipse(lx, ly + 20, 11, 12, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.fillRect(lx - 6, ly - 14, 2, 2); c.fillRect(lx + 4, ly - 14, 2, 2);
      // cushions
      cushion(c, 96, 336, '#e86a8a'); cushion(c, 650, 338, '#6aa8e8'); cushion(c, 176, 350, '#f2c832');
    }
    function plant(c, x, y, s) {
      c.save(); c.translate(x, y); c.scale(s, s);
      c.fillStyle = '#b5683c'; c.beginPath(); c.moveTo(-18, -30); c.lineTo(18, -30); c.lineTo(13, 0); c.lineTo(-13, 0); c.fill();
      c.fillStyle = '#d98b55'; c.fillRect(-20, -34, 40, 7);
      c.fillStyle = '#4fae5e';
      for (let i = -2; i <= 2; i++) { c.save(); c.translate(i * 5, -34); c.rotate(i * 0.4 + Math.sin(T * 1.3 + i) * 0.04); c.beginPath(); c.ellipse(0, -26, 8, 28, 0, 0, 7); c.fill(); c.restore(); }
      c.fillStyle = '#7fd68a'; c.beginPath(); c.ellipse(-1, -52, 4, 14, 0.1, 0, 7); c.fill();
      c.restore();
    }
    function cushion(c, x, y, col) {
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(x, y + 8, 30, 8, 0, 0, 7); c.fill();
      c.fillStyle = col; c.beginPath(); c.ellipse(x, y, 28, 14, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.ellipse(x - 6, y - 4, 14, 5, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x - 2, y - 14, 4, 4);
    }
    function draw() {
      const c = ctx;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, CW, CH);
      drawRoom(c);
      // depth-sorted items
      const items = sprites.map((s) => ({ y: s.y, s, k: 's' }));
      if (snack) items.push({ y: snack.y, k: 'snack' });
      if (ball) items.push({ y: ball.y, k: 'ball' });
      items.sort((a, b) => a.y - b.y);
      items.forEach((it) => {
        if (it.k === 'snack') {
          const y = snack.y + snack.h;
          c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(snack.x, snack.y, 12, 4, 0, 0, 7); c.fill();
          c.fillStyle = '#e8a64a'; c.beginPath(); c.arc(snack.x, y - 8, 9, 0, 7); c.fill();
          c.fillStyle = '#7a4a22'; c.fillRect(snack.x - 4, y - 12, 2, 2); c.fillRect(snack.x + 2, y - 8, 2, 2); c.fillRect(snack.x - 2, y - 5, 2, 2);
        } else if (it.k === 'ball') {
          c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(ball.x, ball.y, 10, 4, 0, 0, 7); c.fill();
          const by = ball.y - 9 - ball.h;
          c.fillStyle = '#ff6f91'; c.beginPath(); c.arc(ball.x, by, 9, 0, 7); c.fill();
          c.fillStyle = '#fff'; c.beginPath(); c.arc(ball.x - 3, by - 3, 3, 0, 7); c.fill();
          c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(ball.x, by, 9, 0.3, 2.4); c.stroke();
        } else {
          const s = it.s;
          const look = G.SPECIES[s.mon.sp] && G.SPECIES[s.mon.sp].look;
          const sc = (look && look.scale) || 1;
          c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(s.x, s.y, 26 * sc, 7 * sc, 0, 0, 7); c.fill();
          const moving = Math.hypot(s.tx - s.x, s.ty - s.y) > 3 && !s.task;
          const bob = moving ? Math.abs(Math.sin(T * 9)) * 4 : 0;
          const hop = Math.abs(Math.sin(s.hop * 3.1416)) * 14 * Math.min(1, s.hop * 2);
          if (s === sel) {
            c.strokeStyle = 'rgba(255,230,120,' + (0.6 + 0.3 * Math.sin(T * 5)) + ')'; c.lineWidth = 2.5;
            c.beginPath(); c.ellipse(s.x, s.y, 34 * sc, 10 * sc, 0, 0, 7); c.stroke();
          }
          try { G.drawCreature(c, s.mon.sp, s.x, s.y - bob - hop, 64, { flip: s.dir > 0, t: T + s.mon.uid, mark: G.markOf ? G.markOf(s.mon) : null }); } catch (e) {}
          if (s === sel) {
            const b = getBond(s.mon.uid), nm = G.monName(s.mon);
            const py = s.y - 64 * sc - 24;
            c.font = 'bold 13px "Noto Sans SC",sans-serif'; c.textAlign = 'center';
            const w = Math.max(70, c.measureText(nm).width + 22);
            c.fillStyle = 'rgba(10,18,40,0.82)'; c.strokeStyle = '#ffd84a'; c.lineWidth = 1.5;
            c.beginPath(); c.roundRect ? c.roundRect(s.x - w / 2, py - 16, w, 40, 8) : c.rect(s.x - w / 2, py - 16, w, 40);
            c.fill(); c.stroke();
            c.fillStyle = '#fff'; c.fillText(nm, s.x, py - 1);
            const n = b.mood / 20;
            for (let i = 0; i < 5; i++) heart(c, s.x - 32 + i * 16, py + 14, 9, i + 1 <= Math.round(n) ? '#ff6f91' : '#55607f', 1);
          }
        }
      });
      // particles
      parts.forEach((p) => {
        const a = 1 - p.age / p.life;
        if (p.txt) {
          c.globalAlpha = Math.min(1, a * 1.5); c.font = 'bold 14px "Noto Sans SC",sans-serif'; c.textAlign = 'center';
          c.lineWidth = 3; c.strokeStyle = '#1b2b50'; c.strokeText(p.txt, p.x, p.y); c.fillStyle = '#fff6b0'; c.fillText(p.txt, p.x, p.y); c.globalAlpha = 1;
        } else if (p.col === '#ff6f91' || p.s > 6) heart(c, p.x, p.y, p.s, p.col, a);
        else { c.globalAlpha = a; c.fillStyle = p.col; c.fillRect(p.x, p.y, p.s, p.s); c.globalAlpha = 1; }
      });
      if (!G.S.team.length) {
        c.fillStyle = 'rgba(10,18,40,0.7)'; c.fillRect(220, 160, 320, 60);
        c.fillStyle = '#fff'; c.font = 'bold 16px "Noto Sans SC",sans-serif'; c.textAlign = 'center';
        c.fillText(LL('队伍里还没有星灵，小屋空荡荡的~', 'No Lumens yet. The cabin is empty~'), 380, 196);
      }
    }

    function frame(now) {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      try { update(dt); draw(); } catch (e) { console.error(e); }
      raf = requestAnimationFrame(frame);
    }

    G.ui.modal({
      title: LL('星灵小屋', 'Lumen Cabin'), body: wrap, wide: true,
      buttons: [{ label: LL('离开', 'Leave'), onClick: (close) => close() }],
      onClose: () => { running = false; cancelAnimationFrame(raf); G.save(); },
    });
    raf = requestAnimationFrame(frame);
  }

  G.addExtra({ id: 'cabin', label: LL('小屋', 'Cabin'), open });
})();
