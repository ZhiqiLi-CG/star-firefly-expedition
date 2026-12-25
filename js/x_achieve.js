// Extra 'achieve' (勋章): achievements / medal wall. State in G.S.x_achieve.
(function () {
  const G = window.G;

  // ---------- state ----------
  const st = () => {
    const S = G.S;
    const x = S.x_achieve || (S.x_achieve = {});
    x.counters = x.counters || {};
    x.done = x.done || {};     // "id:tierIndex" -> 1 (completed)
    x.claimed = x.claimed || {}; // "id:tierIndex" -> 1 (reward taken)
    x.scenes = x.scenes || {};
    return x;
  };
  const cnt = (k) => st().counters[k] || 0;
  const bump = (k, n) => { const c = st().counters; c[k] = (c[k] || 0) + (n || 1); };

  // ---------- derived numbers ----------
  const allMons = () => (G.S.team || []).concat(G.S.box || []);
  const bossCount = () => Object.keys(G.S.flags || {}).filter((f) => G.PLANET_ORDER.includes(f.slice(5)) && f.indexOf('boss_') === 0).length;
  const finalOwned = () => Object.keys(G.S.caught || {}).filter((id) => {
    const s = G.SPECIES[id];
    return s && !s.evo && /[cb]$/.test(id);
  }).length;
  const elementsOwned = () => {
    const set = {};
    Object.keys(G.S.caught || {}).forEach((id) => { const s = G.SPECIES[id]; if (s) s.el.forEach((e) => { set[e] = 1; }); });
    return Object.keys(set).length;
  };
  const maxLv = () => allMons().reduce((m, o) => Math.max(m, o.lv || 0), 0);
  const countLv = (n) => allMons().filter((m) => m.lv >= n).length;
  const teamLvSum = () => (G.S.team || []).reduce((a, m) => a + m.lv, 0);
  const bagTotal = () => Object.keys(G.S.bag || {}).reduce((a, k) => a + G.S.bag[k], 0);
  const bagKinds = () => Object.keys(G.S.bag || {}).length;
  const ST = () => G.S.stats || {};

  // ---------- definitions ----------
  // cat: 探索 对战 收集 培养 财富 ; goals: per-tier target ; rw: per-tier reward {coins, items:{id:n}}
  const c = (n) => ({ coins: n });
  const CATS = ['探索', '对战', '收集', '培养', '财富'];
  const A = [
    // 探索
    { id: 'steps', cat: '探索', name: LL('星际漫步', 'Star Stroll'), desc: LL('累计行走步数', 'Steps walked in total'), goals: [500, 3000, 10000], rw: [c(100), c(300), c(800)], f: () => ST().steps || 0 },
    { id: 'planets', cat: '探索', name: LL('一盏一盏', 'Lamp by Lamp'), desc: LL('赢得星球守护者的认可', 'Guardians who have acknowledged you'), goals: [1, 4, 7], rw: [c(200), c(600), { coins: 2000, items: { capsule3: 3 } }], f: bossCount },
    { id: 'talk', cat: '探索', name: LL('热心访客', 'Friendly Visitor'), desc: LL('与居民交谈次数', 'Talks with locals'), goals: [5, 20, 50], rw: [c(100), c(300), c(700)], f: () => cnt('talk') },
    { id: 'ore', cat: '探索', name: LL('矿脉猎手', 'Vein Hunter'), desc: LL('采集矿物数量', 'Minerals gathered'), goals: [10, 50, 150], rw: [c(150), c(500), c(1200)], f: () => cnt('ore') },
    { id: 'medic', cat: '探索', name: LL('飞船常客', 'Ship Regular'), desc: LL('在医疗舱或居民处治疗次数', 'Times mended in the medbay or by locals'), goals: [3, 15], rw: [c(100), c(400)], f: () => cnt('heal') },
    { id: 'scenes', cat: '探索', name: LL('足迹遍布', 'Footprints Everywhere'), desc: LL('到访过的不同场景种类', 'Different kinds of places visited'), goals: [4, 6], rw: [c(100), c(300)], f: () => Object.keys(st().scenes).length },
    // 对战
    { id: 'wins', cat: '对战', name: LL('常胜巡航员', 'Winning Wayfarer'), desc: LL('累计战斗胜利', 'Battles won in total'), goals: [10, 50, 150, 400], rw: [c(150), c(400), c(1000), { coins: 2500, items: { potion3: 3 } }], f: () => ST().wins || 0 },
    { id: 'battles', cat: '对战', name: LL('身经百战', 'Battle-Seasoned'), desc: LL('累计参加战斗', 'Battles fought in total'), goals: [20, 100, 300], rw: [c(100), c(400), c(1000)], f: () => cnt('battles') },
    { id: 'streak', cat: '对战', name: LL('连胜达人', 'Streak Master'), desc: LL('最高连续胜利场数', 'Longest winning streak'), goals: [5, 15], rw: [c(300), { coins: 1000, items: { revive: 2 } }], f: () => cnt('bestStreak') },
    { id: 'boss1', cat: '对战', name: LL('第一盏灯', 'The First Lamp'), desc: LL('赢得第一位守护者的认可', "Earn the first guardian's acknowledgment"), goals: [1], rw: [{ coins: 300, items: { potion2: 2 } }], f: () => (G.S.flags.boss_verda ? 1 : 0) },
    { id: 'bossall', cat: '对战', name: LL('七灯齐亮', 'Seven Lamps Lit'), desc: LL('赢得全部七位守护者的认可', 'Earn the acknowledgment of all seven guardians'), goals: [7], rw: [{ coins: 3000, items: { capsule3: 5, battery: 3 } }], f: bossCount },
    { id: 'tower', cat: '对战', name: LL('登塔者', 'Tower Climber'), desc: LL('试炼之塔最高层数', 'Highest floor in the Trial Tower'), goals: [5, 15, 30], rw: [c(300), c(900), { coins: 2500, items: { potion3: 3 } }], f: () => (G.S.tower && G.S.tower.best) || 0 },
    { id: 'floors', cat: '对战', name: LL('步步高升', 'Ever Upward'), desc: LL('累计通过试炼之塔层数', 'Trial Tower floors cleared in total'), goals: [20, 100], rw: [c(400), c(1500)], f: () => cnt('floors') },
    // 收集
    { id: 'caught', cat: '收集', name: LL('图鉴收藏家', 'Codex Collector'), desc: LL('收容的不同星灵种类', 'Different Lumens befriended'), goals: [5, 15, 30, 50], rw: [c(150), c(400), c(1000), { coins: 3000, items: { capsule3: 5 } }], f: () => Object.keys(G.S.caught || {}).length },
    { id: 'capture', cat: '收集', name: LL('胶囊投手', 'Capsule Pitcher'), desc: LL('累计成功收容次数', 'Lumens befriended in total'), goals: [10, 50, 150], rw: [c(200), c(600), c(1500)], f: () => ST().caught || 0 },
    { id: 'seen', cat: '收集', name: LL('博闻强识', 'Well-Versed'), desc: LL('图鉴中遇见的星灵种类', 'Different Lumens met in the Codex'), goals: [10, 30, 60], rw: [c(100), c(400), c(1000)], f: () => Object.keys(G.S.seen || {}).length },
    { id: 'final', cat: '收集', name: LL('完全体收藏', 'Final Form Collector'), desc: LL('拥有的最终形态星灵种类', 'Different final forms owned'), goals: [3, 8, 15], rw: [c(300), c(1000), { coins: 2500, items: { battery: 3 } }], f: finalOwned },
    { id: 'elements', cat: '收集', name: LL('七色全齐', 'All the Colors'), desc: LL('收容过的属性种类', 'Different elements befriended'), goals: [4, 7], rw: [c(300), { coins: 1500, items: { capsule2: 5 } }], f: elementsOwned },
    { id: 'owned', cat: '收集', name: LL('星灵大家庭', 'One Big Family'), desc: LL('队伍与仓库中的星灵总数', 'Lumens in team and storage'), goals: [10, 30], rw: [c(300), c(1000)], f: () => allMons().length },
    // 培养
    { id: 'toplv', cat: '培养', name: LL('突破极限', 'Beyond the Limit'), desc: LL('最高等级的星灵', 'Level of your strongest Lumen'), goals: [20, 50, 80, 100], rw: [c(200), c(700), c(1500), { coins: 4000, items: { potion3: 5 } }], f: maxLv },
    { id: 'lv30', cat: '培养', name: LL('可靠的伙伴', 'Reliable Partners'), desc: LL('30 级以上的星灵数量', 'Lumens at Lv 30 or higher'), goals: [1, 6], rw: [c(300), c(1200)], f: () => countLv(30) },
    { id: 'teamlv', cat: '培养', name: LL('全队成长', 'Growing Together'), desc: LL('队伍等级总和', 'Total levels of your team'), goals: [60, 180, 360], rw: [c(200), c(800), c(2000)], f: teamLvSum },
    { id: 'fullteam', cat: '培养', name: LL('满编出征', 'Full Muster'), desc: LL('队伍成员数量', 'Lumens on your team'), goals: [6], rw: [{ coins: 300, items: { potion2: 3 } }], f: () => (G.S.team || []).length },
    { id: 'lv50', cat: '培养', name: LL('老练巡航员', 'Veteran Wayfarer'), desc: LL('50 级以上的星灵数量', 'Lumens at Lv 50 or higher'), goals: [1, 3], rw: [c(1000), { coins: 3000, items: { revive: 3 } }], f: () => countLv(50) },
    // 财富
    { id: 'coins', cat: '财富', name: LL('萤光富翁', 'Glowing Fortune'), desc: LL('持有的星币数量', 'Star Coins held'), goals: [1000, 5000, 20000], rw: [c(100), c(500), { coins: 2000, items: { capsule2: 5 } }], f: () => G.S.coins || 0 },
    { id: 'buy', cat: '财富', name: LL('购物达人', 'Shopping Expert'), desc: LL('商店购买物品总数', 'Items bought at the shop'), goals: [5, 30, 100], rw: [c(100), c(400), c(1000)], f: () => cnt('buy') },
    { id: 'bag', cat: '财富', name: LL('满载而归', 'Full Haul'), desc: LL('背包中的物品总数', 'Items in your bag'), goals: [20, 60], rw: [c(150), c(500)], f: bagTotal },
    { id: 'kinds', cat: '财富', name: LL('装备齐全', 'Fully Equipped'), desc: LL('背包中的物品种类', 'Different items in your bag'), goals: [5, 10], rw: [c(150), c(600)], f: bagKinds },
    { id: 'oreBag', cat: '财富', name: LL('矿石囤积', 'Ore Hoarder'), desc: LL('背包中的矿物数量', 'Minerals in your bag'), goals: [10, 40], rw: [c(150), c(600)], f: () => Object.keys(G.S.bag || {}).filter((k) => k.indexOf('ore_') === 0).reduce((a, k) => a + G.S.bag[k], 0) },
  ];
  const BYID = {};
  A.forEach((a) => { BYID[a.id] = a; });

  const prog = (a) => { try { return Math.max(0, Math.floor(a.f() || 0)); } catch (e) { return 0; } };
  const tiersDone = (a) => { const d = st().done; let n = 0; for (let i = 0; i < a.goals.length; i++) if (d[a.id + ':' + i]) n++; return n; };
  const unclaimed = (a) => {
    const x = st(); const out = [];
    for (let i = 0; i < a.goals.length; i++) if (x.done[a.id + ':' + i] && !x.claimed[a.id + ':' + i]) out.push(i);
    return out;
  };

  // ---------- evaluation ----------
  let pendingToasts = [];
  const flushToasts = () => {
    pendingToasts.forEach((t, i) => setTimeout(() => {
      try { G.ui.toast(LL('获得勋章：', 'Medal earned: ') + t, 2400); G.audio.sfx('levelup'); } catch (e) {}
    }, i * 900));
    pendingToasts = [];
  };
  let onChange = null;
  const evaluate = () => {
    if (!G.S || !G.S.started) return false; // no journey yet, or a sealed copy of one (a fight inside a rift)
    const x = st(); let changed = false;
    A.forEach((a) => {
      const p = prog(a);
      a.goals.forEach((g, i) => {
        const key = a.id + ':' + i;
        if (!x.done[key] && p >= g) {
          x.done[key] = 1; changed = true;
          pendingToasts.push(a.goals.length > 1 ? a.name + ' ' + ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'][i] : a.name);
        }
      });
    });
    if (changed) { G.save(); flushToasts(); if (onChange) onChange(); }
    return changed;
  };

  // ---------- event counters ----------
  let streak = 0;
  G.on('battleEnd', (d) => {
    const x = st();
    bump('battles');
    if (d.win) { streak++; if (streak > (x.counters.bestStreak || 0)) x.counters.bestStreak = streak; } else if (!d.ran) streak = 0;
    evaluate();
  });
  G.on('caught', () => evaluate());
  G.on('flag', () => evaluate());
  G.on('ore', () => { bump('ore'); evaluate(); });
  G.on('buy', (d) => { bump('buy', (d && d.n) || 1); evaluate(); });
  G.on('talk', () => { bump('talk'); evaluate(); });
  G.on('heal', () => { bump('heal'); evaluate(); });
  G.on('towerFloor', () => { bump('floors'); evaluate(); });
  G.on('scene', (d) => { if (d && d.name) st().scenes[d.name] = 1; evaluate(); });

  // ---------- icon ----------
  const TIERC = [
    { a: '#e0a070', b: '#8a4f2a' }, // bronze
    { a: '#e6edf5', b: '#8796a8' }, // silver
    { a: '#ffe27a', b: '#c98a10' }, // gold
    { a: '#a8f0ff', b: '#4a7be0' }, // diamond
  ];
  const CATC = { 探索: '#4ad6c4', 对战: '#f0703c', 收集: '#b48cf0', 培养: '#5fbf6b', 财富: '#f2c832' };
  const poly = (ctx, cx, cy, r, n, rot) => {
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const an = rot + (i / n) * Math.PI * 2; const px = cx + Math.cos(an) * r, py = cy + Math.sin(an) * r; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.closePath();
  };
  const drawMedal = (cv, a, tier, locked) => {
    const ctx = cv.getContext('2d'), W = cv.width, cx = W / 2, cy = W / 2 + 2, r = W * 0.4;
    ctx.clearRect(0, 0, W, W);
    const tc = locked ? { a: '#5a6272', b: '#303644' } : TIERC[Math.min(tier, 3)];
    const cc = locked ? '#424a5a' : CATC[a.cat];
    // ribbon
    ctx.fillStyle = locked ? '#3a4150' : cc;
    ctx.beginPath(); ctx.moveTo(cx - 12, 2); ctx.lineTo(cx - 2, cy - 6); ctx.lineTo(cx - 14, cy - 6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 12, 2); ctx.lineTo(cx + 2, cy - 6); ctx.lineTo(cx + 14, cy - 6); ctx.closePath(); ctx.fill();
    // body by category
    const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, tc.a); g.addColorStop(1, tc.b);
    ctx.fillStyle = g; ctx.strokeStyle = locked ? '#222833' : tc.b; ctx.lineWidth = 2.5;
    if (a.cat === '探索') { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); }
    else if (a.cat === '对战') {
      ctx.beginPath(); ctx.moveTo(cx - r, cy - r * 0.8); ctx.lineTo(cx + r, cy - r * 0.8); ctx.lineTo(cx + r, cy + r * 0.1);
      ctx.quadraticCurveTo(cx + r * 0.9, cy + r * 0.8, cx, cy + r); ctx.quadraticCurveTo(cx - r * 0.9, cy + r * 0.8, cx - r, cy + r * 0.1); ctx.closePath();
    } else if (a.cat === '收集') poly(ctx, cx, cy, r, 6, Math.PI / 6);
    else if (a.cat === '培养') poly(ctx, cx, cy, r, 8, Math.PI / 8);
    else { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); }
    ctx.fill(); ctx.stroke();
    // inner plate
    ctx.fillStyle = locked ? '#2a303c' : cc; ctx.globalAlpha = locked ? 1 : 0.9;
    if (a.cat === '对战' || a.cat === '收集' || a.cat === '培养') { ctx.save(); ctx.translate(cx, cy); ctx.scale(0.62, 0.62); ctx.translate(-cx, -cy); }
    else { ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r * 0.66, 0, 7); }
    if (a.cat === '对战') { ctx.beginPath(); ctx.moveTo(cx - r, cy - r * 0.8); ctx.lineTo(cx + r, cy - r * 0.8); ctx.lineTo(cx + r, cy + r * 0.1); ctx.quadraticCurveTo(cx + r * 0.9, cy + r * 0.8, cx, cy + r); ctx.quadraticCurveTo(cx - r * 0.9, cy + r * 0.8, cx - r, cy + r * 0.1); ctx.closePath(); }
    else if (a.cat === '收集') poly(ctx, cx, cy, r, 6, Math.PI / 6);
    else if (a.cat === '培养') poly(ctx, cx, cy, r, 8, Math.PI / 8);
    ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
    // glyph
    ctx.strokeStyle = locked ? '#566075' : '#fffbe8'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (a.cat === '探索') { // compass needle
      ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.5); ctx.lineTo(cx + 5, cy); ctx.lineTo(cx, cy + r * 0.5); ctx.lineTo(cx - 5, cy); ctx.closePath(); ctx.fill();
    } else if (a.cat === '对战') { // crossed blades
      ctx.beginPath(); ctx.moveTo(cx - 9, cy - 9); ctx.lineTo(cx + 9, cy + 9); ctx.moveTo(cx + 9, cy - 9); ctx.lineTo(cx - 9, cy + 9); ctx.stroke();
    } else if (a.cat === '收集') { // gem facets
      ctx.beginPath(); ctx.moveTo(cx - 9, cy - 3); ctx.lineTo(cx, cy - 10); ctx.lineTo(cx + 9, cy - 3); ctx.lineTo(cx, cy + 10); ctx.closePath(); ctx.moveTo(cx - 9, cy - 3); ctx.lineTo(cx + 9, cy - 3); ctx.stroke();
    } else if (a.cat === '培养') { // sprout
      ctx.beginPath(); ctx.moveTo(cx, cy + 10); ctx.lineTo(cx, cy - 2); ctx.moveTo(cx, cy + 2); ctx.quadraticCurveTo(cx - 10, cy, cx - 9, cy - 9); ctx.quadraticCurveTo(cx - 1, cy - 8, cx, cy + 2); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + 10, cy - 2, cx + 9, cy - 11); ctx.quadraticCurveTo(cx + 1, cy - 10, cx, cy); ctx.stroke();
    } else { // coin
      ctx.beginPath(); ctx.arc(cx, cy, 9, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx, cy - 5); ctx.lineTo(cx, cy + 5); ctx.stroke();
    }
    // tier pips
    if (!locked) {
      ctx.fillStyle = '#fff';
      for (let i = 0; i <= tier && i < 4; i++) { ctx.beginPath(); ctx.arc(cx - ((Math.min(tier, 3)) * 5) + i * 10, cy + r + 4, 2.4, 0, 7); ctx.fill(); }
    }
  };

  // ---------- styles ----------
  let styled = false;
  const css = () => {
    if (styled) return; styled = true;
    const s = document.createElement('style');
    s.textContent = [
      '.achieve-top{display:flex;align-items:center;gap:12px;margin-bottom:8px}',
      '.achieve-top .bar{flex:1;height:14px}',
      '.achieve-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}',
      '.achieve-card{display:flex;gap:10px;align-items:center;padding:8px;border-radius:10px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12)}',
      '.achieve-card.locked canvas{opacity:.8}',
      '.achieve-card.ready{border-color:#ffe27a;box-shadow:0 0 10px rgba(255,226,122,.35)}',
      '.achieve-info{flex:1;min-width:0;font-size:12px}',
      '.achieve-info b{font-size:14px}',
      '.achieve-info .bar{height:8px;margin:4px 0}',
      '.achieve-rw{font-size:11px;opacity:.8}',
    ].join('\n');
    document.head.appendChild(s);
  };

  // ---------- modal ----------
  const rewardText = (r) => {
    const p = [];
    if (r.coins) p.push(r.coins + LL(' 星币', ' Coins'));
    if (r.items) Object.keys(r.items).forEach((k) => p.push((G.ITEMS[k] ? G.ITEMS[k].name : k) + '×' + r.items[k]));
    return p.join(LL('、', ', '));
  };
  const claim = (a) => {
    const x = st(); let coins = 0; const got = [];
    unclaimed(a).forEach((i) => {
      const r = a.rw[i] || {};
      x.claimed[a.id + ':' + i] = 1;
      if (r.coins) { G.S.coins += r.coins; coins += r.coins; }
      if (r.items) Object.keys(r.items).forEach((k) => { G.addItem(k, r.items[k]); });
      got.push(rewardText(r));
    });
    return { coins, got };
  };
  const afterClaim = (msg) => {
    G.save(); G.hud.refresh();
    G.audio.sfx('coin'); G.ui.toast(msg, 2200);
  };

  let cur = '探索';
  const open = () => {
    css(); evaluate();
    const body = G.ui.el('div', {});
    const m = G.ui.modal({ title: LL('勋章墙', 'Medal Wall'), body, wide: true, onClose: () => { onChange = null; } });
    const render = () => {
      body.innerHTML = '';
      const total = A.reduce((n, a) => n + a.goals.length, 0), done = A.reduce((n, a) => n + tiersDone(a), 0);
      const pct = Math.floor((done / total) * 100);
      const allUn = A.filter((a) => unclaimed(a).length);
      body.appendChild(G.ui.el('div', { class: 'achieve-top' }, [
        G.ui.el('span', { class: 'big', text: LL('完成度 ' + pct + '%', pct + '% complete') }),
        G.ui.el('div', { class: 'bar' }, [G.ui.el('div', { class: 'fill', style: 'width:' + pct + '%' })]),
        G.ui.el('span', { class: 'muted', text: done + ' / ' + total }),
        G.ui.el('button', {
          class: 'btn primary small', text: LL('一键领取' + (allUn.length ? '（' + allUn.length + '）' : ''), 'Claim All' + (allUn.length ? ' (' + allUn.length + ')' : '')),
          disabled: allUn.length ? null : 'disabled',
          onclick: () => {
            let coins = 0; allUn.forEach((a) => { coins += claim(a).coins; });
            afterClaim(LL('已领取全部勋章奖励' + (coins ? '，星币 +' + coins : ''), 'All medal rewards claimed' + (coins ? ': +' + coins + ' Star Coins' : '')));
            render();
          },
        }),
      ]));
      body.appendChild(G.ui.el('div', { class: 'tabs' }, CATS.map((k) => {
        const list = A.filter((a) => a.cat === k), n = list.filter((a) => unclaimed(a).length).length;
        const dn = list.reduce((s, a) => s + tiersDone(a), 0), tt = list.reduce((s, a) => s + a.goals.length, 0);
        return G.ui.el('button', {
          class: 'tab' + (k === cur ? ' on' : ''), text: LL(k + ' ' + dn + '/' + tt + (n ? ' ●' : ''), ['Explore', 'Battle', 'Collect', 'Raise', 'Wealth'][CATS.indexOf(k)] + ' ' + dn + '/' + tt + (n ? ' ●' : '')),
          onclick: () => { cur = k; G.audio.sfx('click'); render(); },
        });
      })));
      const grid = G.ui.el('div', { class: 'achieve-grid' });
      A.filter((a) => a.cat === cur).forEach((a) => {
        const d = tiersDone(a), multi = a.goals.length > 1, ti = Math.min(d, a.goals.length - 1);
        const p = prog(a), goal = a.goals[ti], full = d >= a.goals.length;
        const un = unclaimed(a);
        const cv = G.ui.el('canvas', { width: 64, height: 72 });
        drawMedal(cv, a, d > 0 ? d - 1 : 0, d === 0);
        const rwIdx = un.length ? un[0] : ti;
        const info = G.ui.el('div', { class: 'achieve-info' }, [
          G.ui.el('div', {}, [G.ui.el('b', { text: a.name }), multi ? G.ui.el('span', { class: 'badge', text: ' ' + d + '/' + a.goals.length + LL(' 阶', ' tiers') }) : null].filter(Boolean)),
          G.ui.el('div', { class: 'muted', text: a.desc }),
          G.ui.el('div', { class: 'bar' }, [G.ui.el('div', { class: 'fill', style: 'width:' + Math.min(100, Math.floor((full ? 1 : p / goal) * 100)) + '%' })]),
          G.ui.el('div', { class: 'num', text: full ? LL('已全部达成', 'All achieved') : Math.min(p, goal) + ' / ' + goal }),
          G.ui.el('div', { class: 'achieve-rw', text: LL('奖励：', 'Reward: ') + rewardText(a.rw[rwIdx] || {}) }),
        ]);
        const kids = [cv, info];
        if (un.length) {
          kids.push(G.ui.el('button', {
            class: 'btn primary small', text: LL('领取', 'Claim'),
            onclick: () => { const r = claim(a); afterClaim(LL('领取成功：' + r.got.join('；'), 'Claimed: ' + r.got.join('; '))); render(); },
          }));
        }
        grid.appendChild(G.ui.el('div', { class: 'achieve-card' + (d === 0 ? ' locked' : '') + (un.length ? ' ready' : '') }, kids));
      });
      body.appendChild(grid);
    };
    onChange = render;
    render();
    return m;
  };

  G.addExtra({ id: 'achieve', label: LL('勋章', 'Medals'), open });
  G.achieve = { evaluate, list: A };
})();
