// 星萤远征 试炼之塔: endless floors, kind:'tower' battles, no capture / run.
(function () {
  const G = window.G;
  const el = (...a) => G.ui.el(...a);
  const ITEM_CYCLE = ['potion2', 'capsule2', 'revive', 'battery', 'capsule3'];

  let run = null; // {floor, earned}

  // what a won floor really gives back (G.endBattle in core.js)
  const restText = () => `每赢一层，还站着的星灵恢复 ${Math.round(G.TUNE.winRegen * 100)}% 体力和 25% 技能次数；倒下的不会醒来，异常状态也还在。`;

  function levelFor(n) { return Math.min(100, Math.round(5 + 2.2 * n)); }

  function pickSpecies(n) {
    const ids = Object.keys(G.SPECIES).filter((id) => !/_4x$/.test(id));
    if (!ids.length) return null;
    const tier = n >= 18 ? 'c' : n >= 8 ? 'b' : 'a';
    const tiers = ['a', 'b', 'c'].slice(0, ['a', 'b', 'c'].indexOf(tier) + 1);
    // 70% the preferred stage, otherwise any stage up to it
    const want = Math.random() < 0.7 ? [tier] : tiers;
    let pool = ids.filter((id) => want.includes(id.slice(-1)));
    if (!pool.length) pool = ids.filter((id) => tiers.includes(id.slice(-1)));
    if (!pool.length) pool = ids;
    return G.pick(pool);
  }

  function makeFoes(n) {
    const lv = levelFor(n);
    if (n % 10 === 0) {
      const bosses = Object.keys(G.SPECIES).filter((id) => /_4x$/.test(id));
      if (bosses.length) return [G.makeMon(G.pick(bosses), Math.min(100, lv + 3))];
    }
    const count = n < 5 ? 1 : n < 15 ? 2 : 3;
    const foes = [];
    for (let i = 0; i < count; i++) {
      const sp = pickSpecies(n);
      if (sp) foes.push(G.makeMon(sp, lv));
    }
    return foes;
  }

  function startFloor() {
    if (!run) return;
    const n = run.floor;
    const foes = makeFoes(n);
    if (!foes.length) { G.ui.toast('试炼之塔暂时无法生成对手。'); run = null; return; }
    if (!G.teamAlive()) { G.ui.toast('队伍里没有能战斗的星灵，先回飞船修复吧。'); run = null; return; }
    G.startBattle({
      kind: 'tower', foes, name: `试炼之塔 第${n}层`, canCatch: false, canRun: false,
      backdrop: { theme: 'nebula', variant: n % 3, seed: n },
      onEnd: (res) => onFloorEnd(n, res),
    });
  }

  function onFloorEnd(n, res) {
    if (!run) return;
    if (res && res.win) {
      const S = G.S;
      S.tower = S.tower || { best: 0 };
      if (n > (S.tower.best || 0)) S.tower.best = n;
      G.emit('towerFloor', { floor: n });
      const coins = 20 + 3 * n;
      S.coins += coins; run.earned += coins;
      let itemId = null;
      if (n % 5 === 0) { itemId = ITEM_CYCLE[(n / 5 - 1) % ITEM_CYCLE.length]; G.addItem(itemId, 1); }
      G.hud.refresh();
      G.save();
      setTimeout(() => showCleared(n, coins, itemId), 0);
    } else {
      const r = run; run = null;
      setTimeout(() => showLost(n, r), 0);
    }
  }

  function showCleared(n, coins, itemId) {
    const body = el('div', { class: 'col', style: 'gap:8px' }, [
      el('div', { class: 'title', text: `第 ${n} 层 通关！` }),
      el('div', { html: `获得 <b class="num">${coins}</b> 星币` }),
    ]);
    if (itemId) body.appendChild(el('div', { text: `额外奖励：${G.ITEMS[itemId].name} ×1` }));
    body.appendChild(el('div', { class: 'muted', text: `本次已累计 ${run.earned} 星币。${restText()}` }));
    G.ui.modal({
      title: '试炼之塔', body, closable: false,
      buttons: [
        { label: '带着奖励离开', onClick: (close) => { run = null; close(); G.ui.toast(`带着奖励离开了试炼之塔（最高 ${G.S.tower.best} 层）`); } },
        { label: '继续挑战', primary: true, onClick: (close) => { close(); run.floor = n + 1; startFloor(); } },
      ],
    });
  }

  function showLost(n, r) {
    const body = el('div', { class: 'col', style: 'gap:8px' }, [
      el('div', { class: 'title', text: '挑战结束' }),
      el('div', { text: `你在第 ${n} 层倒下了，成功通关到第 ${Math.max(0, n - 1)} 层。` }),
      el('div', { html: `本次累计获得 <b class="num">${r.earned}</b> 星币` }),
      el('div', { class: 'muted', text: `历史最高：第 ${G.S.tower.best || 0} 层` }),
    ]);
    G.ui.modal({ title: '试炼之塔', body, buttons: [{ label: '好的', primary: true, onClick: (close) => close() }] });
  }

  function open() {
    const best = (G.S.tower && G.S.tower.best) || 0;
    const rules = el('ul', { class: 'muted', style: 'margin:0;padding-left:18px;line-height:1.7' }, [
      el('li', { text: '无尽的楼层，每层一场战斗，不能收容、不能逃跑。' }),
      el('li', { text: '层数越高，对手越多、越强；每 10 层有守关星灵。' }),
      el('li', { text: `${restText()}随时可以带着奖励离开。` }),
      el('li', { text: '每层奖励星币，每 5 层额外获得道具。' }),
    ]);
    const body = el('div', { class: 'col', style: 'gap:10px' }, [
      rules,
      el('div', { html: `历史最高：<b class="num">${best}</b> 层` }),
    ]);
    const alive = G.teamAlive();
    if (!alive) body.appendChild(el('div', { class: 'muted', text: '队伍里没有能战斗的星灵，先去医疗舱修复吧。' }));
    G.ui.modal({
      title: '试炼之塔', body,
      buttons: [
        { label: '关闭', onClick: (close) => close() },
        {
          label: '开始挑战', primary: true,
          onClick: (close) => {
            if (!G.teamAlive()) { G.ui.toast('队伍里没有能战斗的星灵，先回飞船修复吧。'); return; }
            close(); run = { floor: 1, earned: 0 }; startFloor();
          },
        },
      ],
    });
  }

  G.tower = { open };
})();
