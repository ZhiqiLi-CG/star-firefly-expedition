// Optional features (G.extras): one "更多玩法" button on the ship opens a grid of them.
(function () {
  const G = window.G;
  const HINT = { mining: '钻探小行星，推理矿脉位置', daily: '签到奖励与每日委托', achieve: '勋章墙与成就奖励', train: '强化潜能、重配技能', arena: '挑战 21 位巡航员', match: '星灵翻牌记忆游戏', guide: '克制表与巡航员手册', cabin: '和队伍里的星灵互动', expedition: '派仓库星灵外出探索', notes: '每种星灵的观测目标与奖励', scores: '收集技谱，传授与回想招式', follow: '伙伴的本事与各星球的发现', settings: '声音、存档导入导出' };
  const openMenu = () => {
    let m;
    const cards = G.extras.map((x) => G.ui.el('button', {
      class: 'card', style: 'text-align:left;cursor:pointer;padding:' + (G.extras.length > 15 ? 6 : 12) + 'px 14px;display:flex;flex-direction:column;gap:4px',
      onclick: () => { m.close(); try { x.open(); } catch (e) { console.error(e); } },
    }, [G.ui.el('div', { class: 'title', text: x.label }), G.ui.el('div', { class: 'muted', text: HINT[x.id] || x.hint || '' })]));
    m = G.ui.modal({ title: '更多玩法', wide: true, body: G.ui.el('div', { class: 'grid3' }, cards) });
  };
  const render = (name) => {
    G.ui.removeLayer && G.ui.removeLayer('extras');
    if (name !== 'ship' || !G.extras.length || !G.ui.layer) return;
    G.ui.layer('extras').appendChild(G.ui.el('button', {
      class: 'btn small', text: '更多玩法', style: 'position:absolute;right:10px;top:50px;pointer-events:auto',
      onclick: () => { G.audio.sfx('open'); openMenu(); },
    }));
  };
  G.on('scene', (e) => render(e.name));
})();
