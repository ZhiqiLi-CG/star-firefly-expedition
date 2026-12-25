// 星萤远征 试炼之塔: endless floors, kind:'tower' battles, no capture / run.
(function () {
  const G = window.G;
  const el = (...a) => G.ui.el(...a);
  const ITEM_CYCLE = ['potion2', 'capsule2', 'revive', 'battery', 'capsule3'];

  let run = null; // {floor, earned}

  // what a won floor really gives back (G.endBattle in core.js)
  const restText = () => LL(`每赢一层，还站着的星灵恢复 ${Math.round(G.TUNE.winRegen * 100)}% 体力和 25% 技能次数；倒下的不会醒来，异常状态也还在。`, `After each floor you clear, Lumens still standing recover ${Math.round(G.TUNE.winRegen * 100)}% HP and 25% of their move PP. Fallen Lumens stay down, and status conditions stay too.`);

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
    if (!foes.length) { G.ui.toast(LL('试炼之塔暂时无法生成对手。', 'The Trial Tower can\'t find you an opponent right now.')); run = null; return; }
    if (!G.teamAlive()) { G.ui.toast(LL('队伍里没有能战斗的星灵，先回飞船修复吧。', 'No one on your team can battle. Head back to the ship and mend them first.')); run = null; return; }
    G.startBattle({
      kind: 'tower', foes, name: LL(`试炼之塔 第${n}层`, `Trial Tower: Floor ${n}`), canCatch: false, canRun: false,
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
      el('div', { class: 'title', text: LL(`第 ${n} 层 通关！`, `Floor ${n} cleared!`) }),
      el('div', { html: LL(`获得 <b class="num">${coins}</b> 星币`, `You got <b class="num">${coins}</b> Star Coins`) }),
    ]);
    if (itemId) body.appendChild(el('div', { text: LL(`额外奖励：${G.ITEMS[itemId].name} ×1`, `Bonus: ${G.ITEMS[itemId].name} ×1`) }));
    body.appendChild(el('div', { class: 'muted', text: LL(`本次已累计 ${run.earned} 星币。${restText()}`, `${run.earned} Star Coins so far this climb. ${restText()}`) }));
    G.ui.modal({
      title: LL('试炼之塔', 'Trial Tower'), body, closable: false,
      buttons: [
        { label: LL('带着奖励离开', 'Leave with Rewards'), onClick: (close) => { run = null; close(); G.ui.toast(LL(`带着奖励离开了试炼之塔（最高 ${G.S.tower.best} 层）`, `You left the Trial Tower with your rewards (best: Floor ${G.S.tower.best})`)); } },
        { label: LL('继续挑战', 'Keep Climbing'), primary: true, onClick: (close) => { close(); run.floor = n + 1; startFloor(); } },
      ],
    });
  }

  function showLost(n, r) {
    const body = el('div', { class: 'col', style: 'gap:8px' }, [
      el('div', { class: 'title', text: LL('挑战结束', 'Climb Over') }),
      el('div', { text: LL(`你在第 ${n} 层倒下了，成功通关到第 ${Math.max(0, n - 1)} 层。`, `You fell on Floor ${n}. Floors cleared: ${Math.max(0, n - 1)}.`) }),
      el('div', { html: LL(`本次累计获得 <b class="num">${r.earned}</b> 星币`, `You earned <b class="num">${r.earned}</b> Star Coins on this climb`) }),
      el('div', { class: 'muted', text: LL(`历史最高：第 ${G.S.tower.best || 0} 层`, `Personal best: Floor ${G.S.tower.best || 0}`) }),
    ]);
    G.ui.modal({ title: LL('试炼之塔', 'Trial Tower'), body, buttons: [{ label: LL('好的', 'Okay'), primary: true, onClick: (close) => close() }] });
  }

  function open() {
    const best = (G.S.tower && G.S.tower.best) || 0;
    const rules = el('ul', { class: 'muted', style: 'margin:0;padding-left:18px;line-height:1.7' }, [
      el('li', { text: LL('无尽的楼层，每层一场战斗，不能收容、不能逃跑。', 'Endless floors, one battle on each. No befriending, no running.') }),
      el('li', { text: LL('层数越高，对手越多、越强；每 10 层有守关星灵。', 'The higher you go, the more foes you face and the stronger they are. A guardian Lumen waits on every 10th floor.') }),
      el('li', { text: LL(`${restText()}随时可以带着奖励离开。`, `${restText()} You can leave with your rewards at any time.`) }),
      el('li', { text: LL('每层奖励星币，每 5 层额外获得道具。', 'Every floor pays Star Coins, and every 5th floor adds an item.') }),
    ]);
    const body = el('div', { class: 'col', style: 'gap:10px' }, [
      rules,
      el('div', { html: LL(`历史最高：<b class="num">${best}</b> 层`, `Personal best: Floor <b class="num">${best}</b>`) }),
    ]);
    const alive = G.teamAlive();
    if (!alive) body.appendChild(el('div', { class: 'muted', text: LL('队伍里没有能战斗的星灵，先去医疗舱修复吧。', 'No one on your team can battle. Visit the Medbay and mend them first.') }));
    G.ui.modal({
      title: LL('试炼之塔', 'Trial Tower'), body,
      buttons: [
        { label: LL('关闭', 'Close'), onClick: (close) => close() },
        {
          label: LL('开始挑战', 'Begin Challenge'), primary: true,
          onClick: (close) => {
            if (!G.teamAlive()) { G.ui.toast(LL('队伍里没有能战斗的星灵，先回飞船修复吧。', 'No one on your team can battle. Head back to the ship and mend them first.')); return; }
            close(); run = { floor: 1, earned: 0 }; startFloor();
          },
        },
      ],
    });
  }

  G.tower = { open };
})();
