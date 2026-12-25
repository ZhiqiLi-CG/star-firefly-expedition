// 采矿 extra: asteroid cross-section deduction mini-game. Original design.
(function () {
  const COLS = 12, ROWS = 7, CW = 60, CH = 52, OX = 20, OY = 28, CVW = 760, CVH = 400;
  const ENERGY = 24, DAILY = 5;

  function sfx(n) { try { G.audio.sfx && G.audio.sfx(n); } catch (e) {} }
  function today() {
    const d = new Date(), p = (n) => (n < 10 ? '0' + n : '' + n);
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function store() {
    let s = G.S.x_mining;
    if (!s || typeof s !== 'object') s = G.S.x_mining = { day: today(), used: 0 };
    if (s.day !== today()) { s.day = today(); s.used = 0; }
    return s;
  }
  const remaining = () => Math.max(0, DAILY - store().used);

  function injectStyle() {
    if (document.getElementById('mining-style')) return;
    const st = document.createElement('style');
    st.id = 'mining-style';
    st.textContent = `
.mining-wrap{position:relative;width:640px;max-width:100%;margin:0 auto}
.mining-cv{display:block;width:100%;border-radius:14px;border:3px solid #6b5a8e;background:#1d1830;cursor:crosshair;touch-action:none}
.mining-top{display:flex;align-items:center;gap:12px;margin-bottom:8px;font-size:14px}
.mining-top .bar{flex:1;height:14px}
.mining-bot{display:flex;align-items:center;gap:10px;margin-top:8px;justify-content:space-between;font-size:13px}
.mining-loot{min-height:20px;text-align:right}.mining-top .btn{min-height:32px;padding:4px 16px}
.mining-sum{position:absolute;left:0;top:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;background:rgba(14,10,28,.78);border-radius:14px}
.mining-sum .mining-card{background:#2b2347;border:3px solid #f2c832;border-radius:16px;padding:16px 26px;min-width:320px;text-align:center}
.mining-sum h3{margin:0 0 8px;font-size:22px}
.mining-line{margin:4px 0;font-size:15px}
.mining-hint{font-size:12px;opacity:.75}
`;
    document.head.appendChild(st);
  }

  // elements of unlocked planets -> ore item ids
  function unlockedOres() {
    const out = [];
    G.allPlanets().forEach((pid) => {
      const p = G.PLANETS[pid];
      if (p && G.planetUnlocked(p) && G.ITEMS['ore_' + p.el]) out.push({ el: p.el, item: 'ore_' + p.el, weight: 1 });
    });
    if (!out.length && G.ITEMS.ore_moss) out.push({ el: 'moss', item: 'ore_moss', weight: 1 });
    return out;
  }

  function genGrid() {
    const g = [];
    for (let r = 0; r < ROWS; r++) {
      g.push([]);
      for (let c = 0; c < COLS; c++) g[r].push({ type: 'rock', hard: Math.random() < 0.15, dug: false, crack: 0, t: 99, seed: Math.random() * 100 });
    }
    const ores = unlockedOres();
    const veins = G.randInt(3, 5);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let v = 0; v < veins; v++) {
      const o = G.weighted(ores);
      let r = G.randInt(0, ROWS - 1), c = G.randInt(0, COLS - 1);
      const len = G.randInt(2, 4);
      for (let i = 0; i < len; i++) {
        const cell = g[r][c];
        if (cell.type === 'rock') { cell.type = 'ore'; cell.el = o.el; cell.item = o.item; }
        const d = G.pick(dirs);
        r = G.clamp(r + d[0], 0, ROWS - 1); c = G.clamp(c + d[1], 0, COLS - 1);
      }
    }
    const place = (type, n, extra) => {
      let guard = 200;
      while (n > 0 && guard-- > 0) {
        const cell = g[G.randInt(0, ROWS - 1)][G.randInt(0, COLS - 1)];
        if (cell.type === 'rock') { cell.type = type; Object.assign(cell, extra()); n--; }
      }
    };
    place('coin', G.randInt(5, 7), () => ({ coins: G.randInt(20, 60) }));
    if (Math.random() < 0.12) place('cap', 1, () => ({ item: Math.random() < 0.2 ? 'capsule2' : 'capsule' }));
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const cell = g[r][c];
      if (cell.type !== 'rock') cell.hard = cell.type === 'ore' ? Math.random() < 0.1 : false;
    }
    return g;
  }

  function hintOf(g, r, c) {
    let n = 0;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && g[rr][cc].type === 'ore') n++;
    }
    return n;
  }

  function open() {
    injectStyle();
    store();
    const el = G.ui.el;
    const cv = el('canvas', { class: 'mining-cv', width: CVW, height: CVH });
    const ctx = cv.getContext('2d');
    const energyFill = el('div', { class: 'fill' });
    const energyTxt = el('span', { class: 'num', text: '' });
    const remTxt = el('span', { class: 'muted', text: '' });
    const lootTxt = el('div', { class: 'mining-loot', text: '' });
    const hintTxt = el('span', { class: 'mining-hint', text: LL('数字 = 周围 8 格内的矿石数量；深色硬岩要敲 2 下。', 'Numbers = ore in the 8 cells around; dark hard rock takes 2 hits.') });
    const wrap = el('div', { class: 'mining-wrap' }, [cv]);
    const againBtn = el('button', { class: 'btn primary', text: LL('开始钻探', 'Start Drilling') });
    const endBtn = el('button', { class: 'btn small', text: LL('提前结算', 'Cash Out') });
    const top = el('div', { class: 'mining-top' }, [el('span', { text: LL('钻头能量', 'Drill Power') }), el('div', { class: 'bar' }, [energyFill]), energyTxt, remTxt, endBtn, againBtn]);
    const bot = el('div', { class: 'mining-bot' }, [hintTxt, lootTxt]); // the buttons sit above the field, so nothing has to be scrolled to
    const body = el('div', {}, [top, wrap, bot]);

    let started = false;
    let grid = genGrid(), energy = ENERGY, active = false, ended = false, closed = false;
    let loot = { coins: 0, items: {} }, hover = null, parts = [], floats = [], summary = null, last = performance.now(), raf = 0;

    function refreshInfo() {
      energyFill.style.width = (energy / ENERGY * 100) + '%';
      energyTxt.textContent = energy + ' / ' + ENERGY;
      remTxt.textContent = LL('今日剩余 ' + remaining() + ' / ' + DAILY + ' 局', remaining() + ' / ' + DAILY + ' rounds left today');
      const bits = [];
      if (loot.coins) bits.push('🪙 ' + loot.coins);
      Object.keys(loot.items).forEach((id) => bits.push((G.ITEMS[id] ? G.ITEMS[id].name : id) + '×' + loot.items[id]));
      lootTxt.textContent = active || ended ? LL('战利品：' + (bits.length ? bits.join('  ') : '暂无'), 'Loot: ' + (bits.length ? bits.join('  ') : 'none yet')) : '';
      endBtn.disabled = !active; endBtn.style.visibility = active ? '' : 'hidden'; // nothing to settle outside a round
      againBtn.disabled = remaining() <= 0 || active;
      againBtn.textContent = remaining() <= 0 ? LL('今日已用完', 'Done for today') : (started ? LL('再来一局', 'Play Again') : LL('开始钻探', 'Start Drilling'));
    }

    function startRound() {
      if (remaining() <= 0 || active) { if (remaining() <= 0) sfx('error'); return; }
      store().used++; G.save(); started = true;
      grid = genGrid(); energy = ENERGY; loot = { coins: 0, items: {} };
      active = true; ended = false; summary = null; parts = []; floats = [];
      const old = wrap.querySelector('.mining-sum'); if (old) old.remove();
      sfx('click'); refreshInfo();
    }

    function finish() {
      if (!active) return;
      active = false; ended = true;
      let oreN = 0;
      if (loot.coins) G.S.coins += loot.coins;
      Object.keys(loot.items).forEach((id) => {
        G.addItem(id, loot.items[id]);
        if (id.indexOf('ore_') === 0) for (let i = 0; i < loot.items[id]; i++) { oreN++; G.emit('ore', { item: id }); }
      });
      try { G.hud.refresh(); } catch (e) {}
      G.save();
      if (!closed) {
        sfx(oreN || loot.coins ? 'coin' : 'error');
        const card = el('div', { class: 'mining-card' }, [el('h3', { text: oreN ? LL('挖矿完成！', 'All dug out!') : LL('本局结束', 'Round over') })]);
        const lines = [];
        Object.keys(loot.items).forEach((id) => lines.push((G.ITEMS[id] ? G.ITEMS[id].name : id) + ' × ' + loot.items[id]));
        if (loot.coins) lines.push(LL('星币 + ' + loot.coins, 'Star Coins + ' + loot.coins));
        if (!lines.length) lines.push(LL('什么也没挖到，下次再接再厉！', 'Nothing but rock this time. Better luck next round!'));
        lines.forEach((t) => card.appendChild(el('div', { class: 'mining-line', text: t })));
        card.appendChild(el('div', { class: 'mining-hint', style: 'margin-top:8px', text: LL('今日还可挖 ' + remaining() + ' 局', 'Rounds left today: ' + remaining()) }));
        const sum = el('div', { class: 'mining-sum' }, [card]);
        sum.addEventListener('click', () => sum.remove());
        wrap.appendChild(sum);
        refreshInfo();
      }
    }

    function burst(x, y, color, n) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283, s = G.rand(40, 170);
        parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: G.rand(0.4, 0.8), t: 0, c: color, r: G.rand(1.5, 3.5) });
      }
    }
    function floatText(x, y, text, color) { floats.push({ x, y, text, color, t: 0 }); }

    function tap(r, c) {
      if (!active) return;
      const cell = grid[r][c];
      if (cell.dug) { sfx('error'); return; }
      const cx = OX + c * CW + CW / 2, cy = OY + r * CH + CH / 2;
      energy--;
      cell.t = 0;
      if (cell.hard && !cell.crack) {
        cell.crack = 1; sfx('hit'); burst(cx, cy, '#9aa3c0', 6);
        floatText(cx, cy - 10, LL('硬岩！', 'Hard rock!'), '#cfd6f5');
      } else {
        cell.dug = true; cell.crack = 2;
        sfx('hit');
        burst(cx, cy, '#a58a68', 8);
        if (cell.type === 'ore') {
          loot.items[cell.item] = (loot.items[cell.item] || 0) + 1;
          sfx('ore'); burst(cx, cy, G.ELS[cell.el].color, 16);
          floatText(cx, cy - 10, '+' + G.ITEMS[cell.item].name, G.ELS[cell.el].color);
        } else if (cell.type === 'coin') {
          loot.coins += cell.coins; sfx('coin'); burst(cx, cy, '#ffd54a', 14);
          floatText(cx, cy - 10, LL('+' + cell.coins + ' 星币', '+' + cell.coins + ' Star Coins'), '#ffd54a');
        } else if (cell.type === 'cap') {
          loot.items[cell.item] = (loot.items[cell.item] || 0) + 1;
          sfx('ore'); burst(cx, cy, '#7ff0e0', 18);
          floatText(cx, cy - 10, '+' + G.ITEMS[cell.item].name, '#7ff0e0');
        } else {
          cell.hint = hintOf(grid, r, c);
        }
      }
      if (cell.dug && cell.type !== 'rock') cell.hint = -1;
      refreshInfo();
      let any = false;
      grid.forEach((row) => row.forEach((x) => { if (!x.dug && (x.type === 'ore')) any = true; }));
      if (energy <= 0 || !any) setTimeout(() => { if (!closed) finish(); }, 450);
    }

    function cellAt(e) {
      const rect = cv.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width * CVW, y = (e.clientY - rect.top) / rect.height * CVH;
      const c = Math.floor((x - OX) / CW), r = Math.floor((y - OY) / CH);
      return c >= 0 && c < COLS && r >= 0 && r < ROWS ? { r, c } : null;
    }
    cv.addEventListener('pointermove', (e) => { hover = cellAt(e); });
    cv.addEventListener('pointerleave', () => { hover = null; });
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const h = cellAt(e);
      if (!h) return;
      if (!active) { if (ended) return; sfx('error'); return; }
      if (energy <= 0) return;
      tap(h.r, h.c);
    });
    againBtn.addEventListener('click', startRound);
    endBtn.addEventListener('click', () => { if (active) finish(); });

    // ---------- drawing ----------
    function blob(x, y, w, h, seed, rad) {
      // hand-drawn wobbly rounded rect
      const k = (i) => Math.sin(seed * 12.9898 + i * 78.233) * 1.6;
      ctx.beginPath();
      ctx.moveTo(x + rad + k(0), y + k(1));
      ctx.lineTo(x + w - rad + k(2), y + k(3));
      ctx.quadraticCurveTo(x + w + k(4), y + k(5), x + w + k(6), y + rad);
      ctx.lineTo(x + w + k(7), y + h - rad);
      ctx.quadraticCurveTo(x + w + k(8), y + h + k(9), x + w - rad, y + h + k(10));
      ctx.lineTo(x + rad, y + h + k(11));
      ctx.quadraticCurveTo(x + k(12), y + h + k(13), x + k(14), y + h - rad);
      ctx.lineTo(x + k(15), y + rad);
      ctx.quadraticCurveTo(x + k(16), y + k(17), x + rad + k(18), y + k(19));
      ctx.closePath();
    }
    function drawGem(cx, cy, color, s, t) {
      ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
      ctx.fillStyle = color; ctx.strokeStyle = '#1a1226'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(14, -3); ctx.lineTo(8, 15); ctx.lineTo(-8, 15); ctx.lineTo(-14, -3); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.45)';
      ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(-14, -3); ctx.lineTo(-2, -1); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-2, -1); ctx.lineTo(14, -3); ctx.lineTo(0, 15); ctx.lineTo(-8, 15); ctx.closePath();
      ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fill();
      const tw = 0.5 + 0.5 * Math.sin(t * 4);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.5 + 0.4 * tw) + ')';
      ctx.fillRect(6, -10, 3, 3);
      ctx.restore();
    }
    function drawCoin(cx, cy, s, t) {
      ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
      ctx.fillStyle = '#ffd54a'; ctx.strokeStyle = '#1a1226'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.5; const x = Math.cos(a) * 15, y = Math.sin(a) * 15; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff2a6'; ctx.font = 'bold 15px "ZCOOL KuaiLe",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('★', 0, 1);
      ctx.restore();
    }
    function drawCap(cx, cy, s) {
      ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
      ctx.strokeStyle = '#1a1226'; ctx.lineWidth = 2.5;
      ctx.fillStyle = '#7ff0e0'; ctx.beginPath(); ctx.arc(0, 0, 15, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 6.283); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    function drawCracks(x, y, w, h, seed, p) {
      ctx.strokeStyle = '#150f22'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      const cx = x + w / 2, cy = y + h / 2;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = seed * 3 + i * 1.26, l = (14 + (i % 3) * 7) * p;
        ctx.moveTo(cx, cy);
        const mx = cx + Math.cos(a) * l * 0.5 + Math.sin(a * 3) * 3, my = cy + Math.sin(a) * l * 0.5;
        ctx.lineTo(mx, my); ctx.lineTo(cx + Math.cos(a + 0.3) * l, cy + Math.sin(a + 0.3) * l);
      }
      ctx.stroke();
    }

    function draw(t, dt) {
      ctx.clearRect(0, 0, CVW, CVH);
      // backdrop: cosmic strip
      const bg = ctx.createLinearGradient(0, 0, 0, CVH);
      bg.addColorStop(0, '#2a2146'); bg.addColorStop(1, '#16102a');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, CVW, CVH);
      for (let i = 0; i < 26; i++) {
        const sx = (i * 97.3) % CVW, sy = (i * 53.7) % OY + 2, tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i));
        ctx.fillStyle = 'rgba(255,240,170,' + tw * 0.8 + ')'; ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.fillStyle = '#cfc3f2'; ctx.font = '13px "Noto Sans SC",sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(LL('小行星剖面 · 点击挖掘', 'Asteroid cross-section · tap to dig'), OX, 13);
      // rock slab backing
      ctx.fillStyle = '#3a2f55'; blob(OX - 6, OY - 5, COLS * CW + 12, ROWS * CH + 10, 3, 14); ctx.fill();

      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const cell = grid[r][c], x = OX + c * CW + 2, y = OY + r * CH + 2, w = CW - 4, h = CH - 4;
        const cx = x + w / 2, cy = y + h / 2;
        cell.t += dt;
        if (!cell.dug) {
          const hov = active && hover && hover.r === r && hover.c === c;
          let sx = 0, sy = 0;
          if (cell.t < 0.25 && cell.crack === 1) { sx = Math.sin(cell.t * 90) * 2.5; sy = Math.cos(cell.t * 70) * 1.5; }
          ctx.save(); ctx.translate(sx, sy - (hov ? 1.5 : 0));
          ctx.fillStyle = cell.hard ? (hov ? '#6d7694' : '#59617f') : (hov ? '#c7a77b' : '#b08f66');
          ctx.strokeStyle = '#1a1226'; ctx.lineWidth = 2.5;
          blob(x, y, w, h, cell.seed, 9); ctx.fill(); ctx.stroke();
          // texture
          ctx.fillStyle = cell.hard ? 'rgba(20,24,46,.35)' : 'rgba(80,50,30,.22)';
          for (let i = 0; i < 4; i++) {
            const dx = Math.sin(cell.seed * 7 + i * 2.1) * w * 0.3, dy = Math.cos(cell.seed * 5 + i * 1.7) * h * 0.28;
            ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 2 + (i % 2) * 1.5, 0, 6.283); ctx.fill();
          }
          ctx.fillStyle = 'rgba(255,255,255,.18)';
          ctx.beginPath(); ctx.ellipse(x + w * 0.3, y + 8, w * 0.18, 3, 0, 0, 6.283); ctx.fill();
          if (cell.hard) {
            ctx.strokeStyle = 'rgba(15,18,40,.5)'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(x + 8, y + h - 10); ctx.lineTo(x + 18, y + h - 18); ctx.moveTo(x + w - 10, y + 10); ctx.lineTo(x + w - 20, y + 18); ctx.stroke();
            if (!cell.crack) { ctx.fillStyle = '#cfd6f5'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(LL('硬', 'HARD'), cx, cy); }
          }
          if (cell.crack === 1) drawCracks(x, y, w, h, cell.seed, 0.7 + 0.3 * Math.min(1, cell.t * 6));
          ctx.restore();
          // reveal missed contents after the round
          if (ended && cell.type !== 'rock') {
            ctx.globalAlpha = 0.45;
            if (cell.type === 'ore') drawGem(cx, cy, G.ELS[cell.el].color, 0.8, t);
            else if (cell.type === 'coin') drawCoin(cx, cy, 0.8, t);
            else drawCap(cx, cy, 0.8);
            ctx.globalAlpha = 1;
          }
        } else {
          ctx.fillStyle = '#251c3b'; ctx.strokeStyle = '#120c20'; ctx.lineWidth = 2;
          blob(x, y, w, h, cell.seed + 1, 9); ctx.fill(); ctx.stroke();
          const pop = G.clamp(cell.t / 0.3, 0, 1), sc = 0.4 + 0.6 * (1 - Math.pow(1 - pop, 3)) + Math.sin(pop * 3.14) * 0.15;
          if (cell.type === 'ore') drawGem(cx, cy, G.ELS[cell.el].color, sc, t);
          else if (cell.type === 'coin') drawCoin(cx, cy, sc, t);
          else if (cell.type === 'cap') drawCap(cx, cy, sc);
          else {
            const n = cell.hint || 0;
            if (cell.t < 0.3) { ctx.globalAlpha = 1 - cell.t / 0.3; drawCracks(x, y, w, h, cell.seed, 1 + cell.t * 2); ctx.globalAlpha = 1; }
            ctx.font = 'bold 22px "ZCOOL KuaiLe","Noto Sans SC",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            if (n > 0) {
              ctx.fillStyle = ['', '#7fe3a0', '#ffd54a', '#ff9a5a', '#ff6a8a', '#e07aff', '#fff', '#fff', '#fff'][n];
              ctx.fillText(n, cx, cy + 1);
            } else { ctx.fillStyle = 'rgba(180,170,220,.35)'; ctx.fillText('·', cx, cy); }
          }
          if (cell.type !== 'rock' && cell.hint === -1 && cell.t < 0.5) {
            ctx.strokeStyle = 'rgba(255,255,255,' + (0.6 - cell.t) + ')'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(cx, cy, 14 + cell.t * 40, 0, 6.283); ctx.stroke();
          }
        }
      }
      // particles
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.t += dt;
        if (p.t > p.life) { parts.splice(i, 1); continue; }
        p.vy += 380 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.globalAlpha = 1 - p.t / p.life; ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i]; f.t += dt;
        if (f.t > 1.1) { floats.splice(i, 1); continue; }
        ctx.globalAlpha = Math.min(1, 2.2 - f.t * 2); ctx.font = 'bold 15px "Noto Sans SC",sans-serif'; ctx.textAlign = 'center';
        ctx.lineWidth = 4; ctx.strokeStyle = '#120c20'; ctx.strokeText(f.text, f.x, f.y - f.t * 36);
        ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y - f.t * 36);
      }
      ctx.globalAlpha = 1;
      if (!active && !ended) {
        ctx.fillStyle = 'rgba(14,10,28,.7)'; ctx.fillRect(0, 0, CVW, CVH);
        ctx.fillStyle = '#ffd54a'; ctx.font = '26px "ZCOOL KuaiLe","Noto Sans SC",sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(remaining() > 0 ? LL('点击「开始钻探」，敲开岩层', 'Press "Start Drilling" to break ground') : LL('今天的采矿次数用完啦，明天再来吧', 'No mining rounds left today. Come back tomorrow!'), CVW / 2, CVH / 2);
      }
    }

    function loop(now) {
      if (closed) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      try { draw(now / 1000, dt); } catch (e) { console.error(e); }
      raf = requestAnimationFrame(loop);
    }

    G.ui.modal({
      title: LL('采矿 · 小行星钻探', 'Mining · Asteroid Drill'), body, wide: true,
      buttons: [{ label: LL('关闭', 'Close'), onClick: (close) => close() }],
      onClose: () => { closed = true; cancelAnimationFrame(raf); if (active) finish(); },
    });

    refreshInfo();
    raf = requestAnimationFrame(loop);
  }

  G.addExtra({ id: 'mining', label: LL('采矿', 'Mining'), open });
})();
