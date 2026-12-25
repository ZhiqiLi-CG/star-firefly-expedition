// Optional features (G.extras): one "更多玩法" button on the ship opens a grid of them.
(function () {
  const G = window.G;
  const HINT = { mining: LL('钻探小行星，推理矿脉位置', 'Drill asteroids, work out where the veins run'), daily: LL('签到奖励与每日委托', 'Check-in rewards and daily requests'), achieve: LL('勋章墙与成就奖励', 'The medal wall and its rewards'), train: LL('强化潜能、重配技能', 'Boost potential, rearrange moves'), arena: LL('挑战 21 位巡航员', 'Challenge 21 Wayfarers'), match: LL('星灵翻牌记忆游戏', 'A Lumen memory card game'), guide: LL('克制表与巡航员手册', 'Matchup chart and Wayfarer\'s handbook'), cabin: LL('和队伍里的星灵互动', 'Spend time with the Lumens on your team'), expedition: LL('派仓库星灵外出探索', 'Send Lumens in storage out exploring'), notes: LL('每种星灵的观测目标与奖励', 'Goals and rewards for observing each Lumen'), scores: LL('收集技谱，传授与回想招式', 'Collect move scores; teach and recall moves'), follow: LL('伙伴的本事与各星球的发现', 'What your companion can do, and what it has found'), settings: LL('声音、存档导入导出', 'Sound, save export and import') };
  const openMenu = () => {
    let m;
    const cards = G.extras.map((x) => G.ui.el('button', {
      class: 'card', style: 'text-align:left;cursor:pointer;padding:' + (G.extras.length > 15 ? 6 : 12) + 'px 14px;display:flex;flex-direction:column;gap:4px',
      onclick: () => { m.close(); try { x.open(); } catch (e) { console.error(e); } },
    }, [G.ui.el('div', { class: 'title', text: x.label }), G.ui.el('div', { class: 'muted', text: HINT[x.id] || x.hint || '' })]));
    m = G.ui.modal({ title: LL('更多玩法', 'More to Do'), wide: true, body: G.ui.el('div', { class: 'grid3' }, cards) });
  };
  const render = (name) => {
    G.ui.removeLayer && G.ui.removeLayer('extras');
    if (name !== 'ship' || !G.extras.length || !G.ui.layer) return;
    G.ui.layer('extras').appendChild(G.ui.el('button', {
      class: 'btn small', text: LL('更多玩法', 'More to Do'), style: 'position:absolute;right:10px;top:50px;pointer-events:auto',
      onclick: () => { G.audio.sfx('open'); openMenu(); },
    }));
  };
  G.on('scene', (e) => render(e.name));
})();
