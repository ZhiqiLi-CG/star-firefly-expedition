// 星萤远征 extra: 巡航员竞技场 (arena). A ladder of 21 NPC rival pilots in 7 ranks.
(function () {
  const ELS = ['moss', 'tide', 'flame', 'bolt', 'rock', 'gale', 'star'];

  const RANKS = [
    { name: '见习巡航员', color: '#8fd6c8' },
    { name: '铜翼巡航员', color: '#d09a64' },
    { name: '银翼巡航员', color: '#c4d2e0' },
    { name: '金翼巡航员', color: '#f2c832' },
    { name: '星轨领航员', color: '#7fb4f0' },
    { name: '流星领航员', color: '#f0703c' },
    { name: '银河星冠', color: '#b48cf0' },
  ];

  // [name, taunt (before the fight), line when beaten]
  const PILOTS = [
    [['小满', '我刚拿到巡航证，咱们来切磋一下吧！', '哇，你好厉害！下次我会更努力的。'],
     ['阿禾', '草丛里练出来的默契，可不是白给的哦。', '输得心服口服，请收下我的祝贺！'],
     ['朵朵', '我的星灵今天特别精神，你要小心啦！', '呜，被你超过了……不过真开心！']],
    [['潮生', '海风吹来的好运气，这场就归我啦。', '漂亮的指挥！我的潮水也退下了。'],
     ['蓝鲸', '稳扎稳打是我的风格，来试试看吧。', '你的节奏比我快一拍，佩服。'],
     ['沐阳', '铜翼可不是随便戴的，让我看看你的本事！', '好，这枚铜翼的荣誉你当之无愧。']],
    [['赤羽', '热血上头的时候，我从来不会认输！', '哈哈，输得痛快！再来一场吧？'],
     ['炎秋', '炽岩星的火花，足够把你的队伍点亮。', '火苗熄了，但我的斗志还在。'],
     ['银杏', '银翼之路从这里开始，请多指教。', '你的队伍配合得真默契，恭喜晋级。']],
    [['雷小闪', '我的星灵比光还快，你跟得上吗？', '一眨眼就结束了……你才是更快的那个。'],
     ['云梯', '站得高看得远，你的招数我早看穿啦。', '居然被你算准了，真让人高兴。'],
     ['方知', '战术手册我背了三遍，来验证一下吧。', '看来书上没写的东西，你全都会。']],
    [['石磊', '岩石一样稳，是我唯一的秘诀。', '稳不过你的灵活，这一局我认了。'],
     ['风铃', '星轨领航员可不会手下留情哦。', '风向变了呢，恭喜你，前辈！'],
     ['慕星', '夜空下的比试最浪漫，准备好了吗？', '好美的一场战斗，我会一直记得。']],
    [['流光', '流星划过只有一瞬，抓住它吧！', '被你抓住了！这瞬间真耀眼。'],
     ['夏燎', '火力全开，今天不留任何余地！', '烧得干干净净，痛快！'],
     ['苍穹', '离银河星冠只差一步，别在这里倒下哦。', '你已经站在最亮的那一级台阶上了。']],
    [['星野', '银河星冠的守门人就是我，欢迎来挑战！', '你的光芒已经照到我这里了，恭喜！'],
     ['月见', '这场比试，我想看到你全部的实力。', '原来这就是萤火号巡航员的真正实力。'],
     ['萤火长官', '我是竞技场的最后一位对手，让守护星灵与你同台吧！', '你就是新的银河星冠，萤火号以你为荣！']],
  ];

  // reward items at each rank's last pilot
  const RANK_ITEMS = [
    { item: 'potion2', n: 2 }, { item: 'capsule2', n: 3 }, { item: 'revive', n: 1 }, { item: 'battery', n: 2 },
    { item: 'potion3', n: 2 }, { item: 'capsule3', n: 3 }, { item: 'capsule3', n: 5 },
  ];

  // ---------- ladder construction ----------
  function spId(el, line, stage) {
    if (line === 3) return el + '_3' + (stage === 'a' ? 'a' : 'b');
    return el + '_' + line + stage;
  }
  function stageFor(rank, i, j) {
    let s = rank >= 5 ? 2 : rank >= 3 ? 1 : 0;
    if (i === 0 && j > 0 && (rank === 3 || rank === 5)) s -= 1;
    return 'abc'[Math.max(0, s)];
  }
  function build() {
    const ladder = [];
    let n = 0;
    for (let r = 1; r <= 7; r++) {
      const pool = ELS.slice(0, r);
      const rank = { r, name: RANKS[r - 1].name, color: RANKS[r - 1].color, pilots: [] };
      for (let i = 0; i < 3; i++) {
        const info = PILOTS[r - 1][i];
        const finalBoss = r === 7 && i === 2;
        const size = finalBoss ? 3 : [[2, 2, 3], [2, 3, 3], [3, 3, 3], [3, 3, 4], [3, 4, 4], [3, 4, 4], [4, 4, 3]][r - 1][i];
        const lvl = Math.round(8 + (r - 1) * 8.8 + i * 2);
        const theme = pool[(i + r - 1) % pool.length];
        const team = [];
        if (finalBoss) {
          ['star_4x', 'gale_4x', 'rock_4x'].forEach((sp, j) => team.push({ sp, lv: lvl + (j === 2 ? 1 : 0) }));
        } else {
          const used = {};
          for (let j = 0; j < size; j++) {
            const el = j === 0 ? theme : pool[(pool.indexOf(theme) + j * 2 + i) % pool.length];
            let line = (i + j) % 3 + 1, sp = spId(el, line, stageFor(r, i, j)), k = 0;
            while (used[sp] && k < 3) { line = line % 3 + 1; sp = spId(el, line, stageFor(r, i, j)); k++; }
            used[sp] = 1;
            team.push({ sp, lv: lvl - (j === size - 1 ? 0 : 1) + (j === size - 1 ? 1 : 0) });
          }
        }
        const last = i === 2;
        ladder.push(null);
        rank.pilots.push({
          id: 'r' + r + 'p' + (i + 1), idx: n, r, i, name: info[0], taunt: info[1], lose: info[2],
          hue: (n * 47 + 160) % 360, theme, team, lv: Math.max.apply(null, team.map((t) => t.lv)),
          coins: 120 + n * 70 + r * 30, item: last ? RANK_ITEMS[r - 1] : null,
        });
        n++;
      }
      ladder[r - 1] = rank;
    }
    return ladder.filter(Boolean);
  }
  const LADDER = build();
  const ALL = [];
  LADDER.forEach((rk) => rk.pilots.forEach((p) => { p.rank = rk; ALL.push(p); }));

  // ---------- state ----------
  function st() {
    if (!G.S.x_arena) G.S.x_arena = { beaten: {} };
    if (!G.S.x_arena.beaten) G.S.x_arena.beaten = {};
    return G.S.x_arena;
  }
  const isBeaten = (p) => !!st().beaten[p.id];
  const isUnlocked = (p) => p.idx === 0 || isBeaten(ALL[p.idx - 1]);

  // ---------- style ----------
  function injectStyle() {
    if (document.getElementById('arena-style')) return;
    const s = document.createElement('style');
    s.id = 'arena-style';
    s.textContent = `
      .arena-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
      .arena-tabs .tab{font-size:13px;padding:5px 10px}
      .arena-list{display:flex;flex-direction:column;gap:8px}
      .arena-card{display:flex;align-items:center;gap:12px;padding:8px 12px}
      .arena-card .arena-info{flex:1;min-width:0}
      .arena-card .arena-name{font-size:16px;font-weight:bold}
      .arena-card .arena-taunt{font-size:12px;opacity:.75;margin:2px 0 4px}
      .arena-av{width:64px;height:64px;border-radius:10px;flex:none;border:2px solid rgba(255,255,255,.25)}
      .arena-team{display:flex;gap:4px;align-items:center}
      .arena-ico{position:relative;width:40px;height:40px}
      .arena-ico canvas{width:40px;height:40px}
      .arena-ico.sil canvas{filter:brightness(0) opacity(.75)}
      .arena-ico.sil:after{content:'?';position:absolute;left:0;right:0;top:8px;text-align:center;font-weight:bold;font-size:18px;color:#bfe9ff}
      .arena-side{width:130px;text-align:right;flex:none;display:flex;flex-direction:column;gap:4px;align-items:flex-end}
      .arena-done{color:#ffd95a;font-weight:bold}
      .arena-res{display:flex;gap:14px;align-items:center}
    `;
    document.head.appendChild(s);
  }

  // ---------- avatar ----------
  function drawAvatar(cv, p) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height, k = W / 64;
    c.setTransform(k, 0, 0, k, 0, 0);
    const hue = p.hue, shell = `hsl(${hue},60%,58%)`, dark = `hsl(${hue},55%,30%)`, light = `hsl(${hue},80%,78%)`;
    const bg = c.createLinearGradient(0, 0, 0, 64);
    bg.addColorStop(0, '#16224a'); bg.addColorStop(1, '#0a1230');
    c.fillStyle = bg; c.fillRect(0, 0, 64, 64);
    c.fillStyle = 'rgba(255,255,255,.8)';
    for (let q = 0; q < 7; q++) c.fillRect((p.idx * 13 + q * 17) % 62, (p.idx * 7 + q * 11) % 30, 1, 1);
    // shoulders (suit)
    c.fillStyle = dark; c.beginPath(); c.ellipse(32, 66, 28, 15, 0, Math.PI, 2 * Math.PI); c.fill();
    c.fillStyle = p.rank.color; c.fillRect(24, 52, 16, 3);
    // rank pips
    c.fillStyle = '#ffe27a';
    for (let q = 0; q < p.r; q++) c.fillRect(9 + q * 3, 58, 2, 2);
    // variant extras behind helmet
    const v = p.i % 3;
    if (v === 0) { // antenna with bulb
      c.strokeStyle = light; c.lineWidth = 1.6; c.beginPath(); c.moveTo(32, 12); c.lineTo(38, 3); c.stroke();
      c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(38, 3, 2.4, 0, 7); c.fill();
    } else if (v === 1) { // crest fin
      c.fillStyle = light; c.beginPath(); c.moveTo(26, 14); c.lineTo(32, 1); c.lineTo(38, 14); c.closePath(); c.fill();
    } else { // ear pods
      c.fillStyle = dark;
      c.beginPath(); c.arc(11, 33, 5, 0, 7); c.fill(); c.beginPath(); c.arc(53, 33, 5, 0, 7); c.fill();
      c.fillStyle = '#ffe27a'; c.fillRect(9.5, 32, 3, 2); c.fillRect(51.5, 32, 3, 2);
    }
    // helmet
    const hg = c.createRadialGradient(25, 22, 3, 32, 32, 24);
    hg.addColorStop(0, light); hg.addColorStop(1, shell);
    c.fillStyle = hg; c.beginPath(); c.arc(32, 32, 21, 0, 7); c.fill();
    c.strokeStyle = dark; c.lineWidth = 1.5; c.stroke();
    // stripe
    c.fillStyle = p.rank.color; c.globalAlpha = 0.85;
    c.beginPath(); c.moveTo(29, 11.5); c.lineTo(35, 11.5); c.lineTo(35.5, 20); c.lineTo(28.5, 20); c.closePath(); c.fill();
    c.globalAlpha = 1;
    // visor
    c.fillStyle = '#0b1a33'; c.beginPath(); c.ellipse(32, 35, 15, 11, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.stroke();
    // eyes (style differs by pilot)
    c.fillStyle = '#9ff3ff';
    const ey = 35, ex = 5.5, sty = p.idx % 4;
    if (sty === 0) { c.beginPath(); c.arc(32 - ex, ey, 2.2, 0, 7); c.arc(32 + ex, ey, 2.2, 0, 7); c.fill(); }
    else if (sty === 1) { c.fillRect(32 - ex - 2.5, ey - 1, 5, 2.4); c.fillRect(32 + ex - 2.5, ey - 1, 5, 2.4); }
    else if (sty === 2) { c.lineWidth = 1.6; c.strokeStyle = '#9ff3ff'; c.beginPath(); c.arc(32 - ex, ey + 1, 2.4, Math.PI, 0); c.arc(32 + ex, ey + 1, 2.4, Math.PI, 0); c.stroke(); }
    else { c.beginPath(); c.arc(32 - ex, ey, 1.6, 0, 7); c.arc(32 + ex, ey, 1.6, 0, 7); c.fill(); c.fillRect(30, ey + 4, 4, 1.2); }
    // visor glint
    c.fillStyle = 'rgba(255,255,255,.35)';
    c.beginPath(); c.ellipse(24, 29, 5, 2, -0.5, 0, 7); c.fill();
  }
  function avatar(p) {
    const cv = G.ui.el('canvas', { class: 'arena-av', width: 128, height: 128 });
    try { drawAvatar(cv, p); } catch (e) { console.error(e); }
    return cv;
  }

  // ---------- modal ----------
  let tabRank = 1;
  let main = null;

  function teamIcons(p) {
    const seen = isBeaten(p);
    return G.ui.el('div', { class: 'arena-team' }, p.team.map((t) => {
      const ico = G.ui.el('div', { class: 'arena-ico' + (seen ? '' : ' sil') });
      try { ico.appendChild(G.ui.monIcon(t.sp, 40)); } catch (e) { /* ignore */ }
      return ico;
    }));
  }

  function rewardText(p, rematch) {
    const coins = rematch ? Math.floor(p.coins * 0.25) : p.coins;
    let s = '🪙 ' + coins;
    if (p.item && !rematch) s += ' + ' + G.ITEMS[p.item.item].name + '×' + p.item.n;
    return s;
  }

  function card(p) {
    const ok = isUnlocked(p), done = isBeaten(p);
    const btn = G.ui.el('button', {
      class: 'btn' + (ok ? ' primary' : ''), text: ok ? (done ? '再次挑战' : '挑战') : '未解锁',
      onclick: () => challenge(p),
    });
    if (!ok) btn.disabled = true;
    return G.ui.el('div', { class: 'card arena-card' + (ok ? '' : ' dim') }, [
      avatar(p),
      G.ui.el('div', { class: 'arena-info' }, [
        G.ui.el('div', { class: 'arena-name', text: p.name + (ok ? '' : '  🔒') }),
        G.ui.el('div', { class: 'arena-taunt', text: '“' + p.taunt + '”' }),
        teamIcons(p),
      ]),
      G.ui.el('div', { class: 'arena-side' }, [
        G.ui.el('div', { class: 'num', text: 'Lv.' + p.lv }),
        G.ui.el('div', { class: 'muted', text: (done ? '重赛 ' : '首胜 ') + rewardText(p, done) }),
        done ? G.ui.el('div', { class: 'arena-done', text: '✔ 已击败' }) : null,
        btn,
      ].filter(Boolean)),
    ]);
  }

  function render() {
    if (!main) return;
    main.innerHTML = '';
    const tabs = G.ui.el('div', { class: 'tabs arena-tabs' }, LADDER.map((rk) => {
      const cnt = rk.pilots.filter(isBeaten).length;
      const open = isUnlocked(rk.pilots[0]);
      return G.ui.el('div', {
        class: 'tab' + (rk.r === tabRank ? ' on' : ''),
        text: rk.name + ' ' + (open ? cnt + '/3' : '🔒'),
        onclick: () => { tabRank = rk.r; G.audio.sfx('click'); render(); },
      });
    }));
    const rk = LADDER[tabRank - 1];
    const total = ALL.filter(isBeaten).length;
    main.appendChild(G.ui.el('div', { class: 'muted', style: 'margin-bottom:6px', text: '竞技场进度 ' + total + '/21 ——击败前一位对手即可解锁下一位。首胜奖励丰厚，重赛只有 25% 的金币。' }));
    main.appendChild(tabs);
    main.appendChild(G.ui.el('div', { class: 'arena-list scroll' }, rk.pilots.map(card)));
  }

  function open() {
    injectStyle();
    st();
    const first = ALL.find((p) => isUnlocked(p) && !isBeaten(p));
    tabRank = first ? first.r : 7;
    main = G.ui.el('div', {});
    G.ui.modal({
      title: '巡航员竞技场', body: main, wide: true,
      buttons: [{ label: '关闭', onClick: (close) => close() }],
      onClose: () => { main = null; },
    });
    render();
    G.audio.sfx('open');
  }

  // ---------- battle ----------
  let modalClose = null;
  function challenge(p) {
    if (!isUnlocked(p)) return;
    if (!G.teamAlive()) { G.ui.toast('队伍里没有能战斗的星灵，先回飞船修复吧。'); return; }
    const foes = p.team.filter((t) => G.SPECIES[t.sp]).map((t) => G.makeMon(t.sp, t.lv));
    if (!foes.length) { G.ui.toast('这位对手暂时不在线。'); return; }
    if (G.ui.clear) G.ui.clear();
    main = null;
    G.startBattle({
      kind: 'trainer', foes, name: p.rank.name + ' ' + p.name,
      canCatch: false, canRun: false,
      backdrop: { theme: 'nebula', variant: 1, seed: 77 },
      onEnd: (res) => setTimeout(() => afterBattle(p, res), 0),
    });
  }

  function afterBattle(p, res) {
    const S = st();
    let body, title, sub;
    if (res && res.win) {
      const first = !S.beaten[p.id];
      const coins = first ? p.coins : Math.floor(p.coins * 0.25);
      G.S.coins += coins;
      let itemTxt = '';
      if (first && p.item) { G.addItem(p.item.item, p.item.n); itemTxt = '，' + G.ITEMS[p.item.item].name + ' ×' + p.item.n; }
      S.beaten[p.id] = 1;
      G.hud.refresh(); G.save();
      G.audio.sfx('win'); setTimeout(() => G.audio.sfx('coin'), 350);
      title = first ? '挑战成功！' : '重赛获胜！';
      sub = '获得 🪙 ' + coins + itemTxt + (first ? '' : '（重赛 25%）');
      const next = ALL[p.idx + 1];
      if (first && next) sub += '　已解锁：' + next.name;
      body = p.lose;
    } else {
      G.save();
      title = '这次惜败……';
      sub = '整备一下队伍再来吧，没有任何损失。';
      body = '“' + p.taunt + '” —— 下次再切磋！';
    }
    const node = G.ui.el('div', { class: 'arena-res' }, [
      avatar(p),
      G.ui.el('div', {}, [
        G.ui.el('div', { class: 'arena-name', text: p.rank.name + ' ' + p.name }),
        G.ui.el('div', { style: 'margin:6px 0', text: (res && res.win ? '“' + body + '”' : body) }),
        G.ui.el('div', { class: res && res.win ? 'arena-done' : 'muted', text: sub }),
      ]),
    ]);
    G.ui.modal({
      title, body: node,
      buttons: [
        { label: '返回竞技场', primary: true, onClick: (close) => { close(); open(); } },
        { label: '关闭', onClick: (close) => close() },
      ],
    });
  }

  G.addExtra({ id: 'arena', label: '竞技', open });
})();
