// 霜系 (frost) 数据：技能、星灵、特性与首领机制 —— 凛霜星 glacia
// Species and moves need only core.js. Abilities and the guardian rule are registered as soon as js/abilities.js has run.
(function () {
  const G = window.G;

  G.addMoves([
    { id: 'frost_graupel', name: '撒霰', el: 'frost', cat: 'phys', pow: 40, acc: 100, pp: 35, pri: 0, desc: '抖落一身硬邦邦的雪粒，劈头盖脸撒过去。', fx: [] },
    { id: 'frost_breath', name: '呵霜', el: 'frost', cat: 'spec', pow: 45, acc: 100, pp: 30, pri: 0, desc: '轻轻呵一口白气，霜花立刻爬上对手的关节，有时会拖慢它。', fx: [{ k: 'stage', stat: 'spe', n: -1, to: 'foe', ch: 20 }] },
    { id: 'frost_skate', name: '履冰一掠', el: 'frost', cat: 'phys', pow: 40, acc: 100, pp: 30, pri: 1, desc: '脚下先铺出一线薄冰，人未动，影子已经滑到，必定先手。', fx: [] },
    { id: 'frost_quills', name: '霜棘连射', el: 'frost', cat: 'phys', pow: 25, acc: 95, pp: 20, pri: 0, desc: '把背上的冰棘一根根弹出去，一次打中 2 到 5 下。', fx: [{ k: 'multi', min: 2, max: 5 }] },
    { id: 'frost_lantern', name: '雪夜灯', el: 'frost', cat: 'spec', pow: 65, acc: 100, pp: 20, pri: 0, desc: '一盏冷灯忽然亮到刺眼，有时会让对手看不清，命中下降。', fx: [{ k: 'stage', stat: 'acc', n: -1, to: 'foe', ch: 20 }] },
    { id: 'frost_sail', name: '冰帆斜切', el: 'frost', cat: 'phys', pow: 75, acc: 100, pp: 15, pri: 0, desc: '侧身掠过，用薄如蝉翼的冰刃划开对手，容易击中要害。', fx: [{ k: 'crit' }] },
    { id: 'frost_drift', name: '积雪为垒', el: 'frost', cat: 'stat', pow: 0, acc: 0, pp: 20, pri: 0, desc: '把四周的雪拢到身前压实，提高自己的防御和特防。', fx: [{ k: 'stage', stat: 'def', n: 1, to: 'self' }, { k: 'stage', stat: 'spd', n: 1, to: 'self' }] },
    { id: 'frost_hush', name: '大雪无声', el: 'frost', cat: 'stat', pow: 0, acc: 60, pp: 10, pri: 0, desc: '雪落下来，声音一点点消失，对手在寂静里睡着了。', fx: [{ k: 'status', s: 'sleep', to: 'foe' }] },
    { id: 'frost_leech', name: '融雪回流', el: 'frost', cat: 'spec', pow: 60, acc: 100, pp: 15, pri: 0, desc: '抽走对手的体温化开一捧雪，恢复造成伤害的一半。', fx: [{ k: 'drain', pct: 50 }] },
    { id: 'frost_facet', name: '六出折光', el: 'frost', cat: 'spec', pow: 90, acc: 100, pp: 10, pri: 0, desc: '六片冰晶来回折射同一束冷光，最后一齐射出，有小概率降低特防。', fx: [{ k: 'stage', stat: 'spd', n: -1, to: 'foe', ch: 10 }] },
    { id: 'frost_rift', name: '裂川', el: 'frost', cat: 'phys', pow: 95, acc: 90, pp: 10, pri: 0, desc: '一击落地，裂缝沿着冰面追到对手脚下，有时使其速度下降。', fx: [{ k: 'stage', stat: 'spe', n: -1, to: 'foe', ch: 30 }] },
    { id: 'frost_longnight', name: '长冬将至', el: 'frost', cat: 'spec', pow: 120, acc: 80, pp: 5, pri: 0, desc: '唤来一整个冬天的风雪，倾泻之后自己的特攻会下降。', fx: [{ k: 'stage', stat: 'spa', n: -1, to: 'self' }] },
    { id: 'frost_pillar', name: '倾柱', el: 'frost', cat: 'phys', pow: 120, acc: 80, pp: 5, pri: 0, desc: '推倒一根撑天的冰柱，砸得地动山摇，自己也会受到反震。', fx: [{ k: 'recoil', pct: 25 }] },
  ]);

  const list = [
    // ---- 常见线：霜棘鼬 → 冰帆鼬 → 裂川猎手 ----
    {
      id: 'frost_1a', name: '霜棘鼬', el: ['frost'], base: { hp: 45, atk: 58, def: 42, spa: 40, spd: 40, spe: 75 },
      learn: [[1, 'c_scratch'], [1, 'frost_graupel'], [6, 'c_glare'], [10, 'frost_skate'], [16, 'frost_quills'], [22, 'c_guardbreak'], [28, 'frost_sail']],
      evo: { to: 'frost_1b', lv: 33 }, rate: 190, expY: 62,
      desc: '贴着雪面潜行的细长小兽，脊背上立着一排玻璃似的短棘。棘尖轻轻一碰就响，所以它走路时总是屏着气。',
      look: { body: 'quad', c1: '#b9cfde', c2: '#eaf5fb', c3: '#7fd0f0', ears: 'round', tail: 'long', horn: 0, wings: 'none', pattern: 'crystal', eyes: 'dot', aura: 'none', scale: 0.95 },
    },
    {
      id: 'frost_1b', name: '冰帆鼬', el: ['frost'], base: { hp: 60, atk: 84, def: 58, spa: 50, spd: 58, spe: 104 },
      learn: [[1, 'frost_graupel'], [1, 'frost_skate'], [16, 'frost_quills'], [22, 'c_guardbreak'], [28, 'frost_sail'], [33, 'c_slam'], [40, 'frost_rift']],
      evo: { to: 'frost_1c', lv: 44 }, rate: 190, expY: 122,
      desc: '背棘连成了一面半透明的冰帆，迎风竖起便能在冻湖上滑出几里远。黑色面纹是它的护目镜，雪再亮也晃不到眼。',
      look: { body: 'quad', c1: '#a4bfd3', c2: '#e4f3fb', c3: '#66c6ee', ears: 'point', tail: 'long', horn: 0, wings: 'fin', pattern: 'crystal', eyes: 'sharp', aura: 'wind', scale: 1 },
    },
    {
      id: 'frost_1c', name: '裂川猎手', el: ['frost'], base: { hp: 86, atk: 120, def: 84, spa: 52, spd: 84, spe: 117 },
      learn: [[1, 'frost_sail'], [1, 'frost_skate'], [30, 'frost_quills'], [38, 'c_slam'], [44, 'frost_rift'], [50, 'c_guardbreak'], [54, 'frost_pillar']],
      evo: null, rate: 190, expY: 192,
      desc: '从肩到尾倒伏着一排长刃，奔跑时会一片片张开。冰川上那些笔直的裂缝，据说有一半是它追猎时留下的。',
      look: { body: 'quad', c1: '#7f9db8', c2: '#d9edf8', c3: '#4fb8ea', ears: 'point', tail: 'long', horn: 2, wings: 'fin', pattern: 'crystal', eyes: 'sharp', aura: 'wind', scale: 1.05 },
    },

    // ---- 少见线：雪灯籽 → 六棱环 → 寒枝灯灵 ----
    {
      id: 'frost_2a', name: '雪灯籽', el: ['frost'], base: { hp: 48, atk: 30, def: 60, spa: 66, spd: 62, spe: 36 },
      learn: [[1, 'c_tackle'], [1, 'frost_breath'], [8, 'c_focus'], [14, 'frost_lantern'], [20, 'frost_hush'], [28, 'c_rest']],
      evo: { to: 'frost_2b', lv: 34 }, rate: 120, expY: 84,
      desc: '悬在半空的六角冰籽，中间一道细缝里透出微光。雪夜里若看见远处有盏灯不偏不倚地跟着你，多半就是它。',
      look: { body: 'orb', c1: '#cdeaf7', c2: '#f4fcff', c3: '#8fdcff', ears: 'none', tail: 'none', horn: 1, wings: 'none', pattern: 'crystal', eyes: 'sleepy', aura: 'star', scale: 0.9 },
    },
    {
      id: 'frost_2b', name: '六棱环', el: ['frost'], base: { hp: 62, atk: 42, def: 82, spa: 92, spd: 84, spe: 53 },
      learn: [[1, 'frost_breath'], [1, 'c_focus'], [14, 'frost_lantern'], [20, 'frost_hush'], [34, 'frost_leech'], [38, 'frost_drift'], [42, 'frost_facet']],
      evo: { to: 'frost_2c', lv: 45 }, rate: 120, expY: 136,
      desc: '六枚冰片绕着核心缓缓转动，从不相撞。它们停下的那一刻，十字形的眼睛就会锁定目标。',
      look: { body: 'orb', c1: '#a9d9f0', c2: '#ecfaff', c3: '#6ccbff', ears: 'none', tail: 'none', horn: 3, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'star', scale: 1 },
    },
    {
      id: 'frost_2c', name: '寒枝灯灵', el: ['frost'], base: { hp: 90, atk: 50, def: 102, spa: 122, spd: 104, spe: 74 },
      learn: [[1, 'frost_lantern'], [1, 'frost_breath'], [30, 'frost_hush'], [36, 'frost_leech'], [40, 'c_focus'], [45, 'frost_facet'], [50, 'frost_drift'], [55, 'frost_longnight']],
      evo: null, rate: 120, expY: 194,
      desc: '冰片叠成兜帽，垂下的冰枝像一盏冻住的吊灯。它在冰窟深处替迷路的人点灯，只是从不说那条路通向哪里。',
      look: { body: 'biped', c1: '#8fc4e2', c2: '#e6f7ff', c3: '#bff0ff', ears: 'none', tail: 'none', horn: 3, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'star', scale: 1.1 },
    },

    // ---- 稀有线：负冰蟹 → 冰堡巨蟹 ----
    {
      id: 'frost_3a', name: '负冰蟹', el: ['frost'], base: { hp: 62, atk: 70, def: 82, spa: 45, spd: 56, spe: 35 },
      learn: [[1, 'c_tackle'], [1, 'frost_graupel'], [8, 'c_harden'], [15, 'frost_quills'], [22, 'c_slam'], [28, 'frost_drift'], [35, 'frost_rift']],
      evo: { to: 'frost_3b', lv: 42 }, rate: 60, expY: 124,
      desc: '背着一座歪歪斜斜的小冰山。大螯用来挡风，小螯用来修补冰山的缺角，一天到晚修个没完。',
      look: { body: 'orb', c1: '#5f87a8', c2: '#dff3fd', c3: '#9fe0ff', ears: 'none', tail: 'none', horn: 1, wings: 'none', pattern: 'crystal', eyes: 'dot', aura: 'none', scale: 1 },
    },
    {
      id: 'frost_3b', name: '冰堡巨蟹', el: ['frost'], base: { hp: 106, atk: 118, def: 122, spa: 58, spd: 96, spe: 52 },
      learn: [[1, 'frost_quills'], [1, 'frost_sail'], [28, 'frost_drift'], [34, 'c_slam'], [42, 'frost_rift'], [48, 'c_rest'], [54, 'frost_pillar']],
      evo: null, rate: 60, expY: 205,
      desc: '冰山长成了有拱门和冻瀑布的堡垒，许多小生灵住在里面过冬。它走得极慢，因为它记得每一位房客。',
      look: { body: 'orb', c1: '#46708f', c2: '#d3eefb', c3: '#7fd4ff', ears: 'none', tail: 'none', horn: 3, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'dust', scale: 1.15 },
    },

    // ---- 凛霜星守护者（冰川是冻住的海，所以兼有潮系） ----
    {
      id: 'frost_4x', name: '擎冰熊主', el: ['frost', 'tide'], base: { hp: 110, atk: 120, def: 118, spa: 88, spd: 94, spe: 70 },
      learn: [[1, 'frost_graupel'], [1, 'frost_lantern'], [18, 'frost_quills'], [26, 'frost_drift'], [32, 'frost_sail'], [38, 'frost_rift'], [44, 'tide_crash'], [52, 'c_rest'], [58, 'frost_pillar']],
      evo: null, rate: 20, expY: 250,
      desc: '凛霜星的守护者，肩背上的冰柱撑着整座冰窟的穹顶。它一睡就是百年，醒来的第一件事是数一数柱子有没有少。',
      look: { body: 'biped', c1: '#dbe9f2', c2: '#a9c7da', c3: '#5cc4f2', ears: 'round', tail: 'short', horn: 3, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'dust', scale: 1.15 },
    },
  ];

  // 守护者幼体: built the way js/guardian_young.js builds the others (0.6 × guardian base, grows into the guardian)
  const X = list[list.length - 1], YLV = 52, half = {};
  Object.keys(X.base).forEach((k) => { half[k] = Math.round(X.base[k] * 0.6); });
  list.push({
    id: 'frost_4a', name: '冰柱熊崽', el: X.el.slice(), base: half,
    learn: [[1, 'c_tackle']].concat(X.learn.filter((l) => l[0] <= YLV)),
    evo: { to: 'frost_4x', lv: YLV }, rate: 20, expY: 150, young: 1,
    desc: '肩上冒出几截短短的冰柱，走路总要侧着身子才能钻进洞口。它学着大熊的样子顶住洞顶，其实还差着老高。',
    look: Object.assign({}, X.look, { scale: 0.9 }),
  });
  G.addSpecies(list);

  // ---------- 特性与首领机制 ----------
  // `id` names the behaviour battle.js runs (ABILITY_FX); name and text are this line's own
  function register() {
    const A = G.ABILITIES, M = G.SPECIES_ABILITY;
    if (!A || !M) return false;
    A.frost_edge = { id: 'sharpquill', name: '霜刃', desc: '冰棘薄得看不见边：击中要害的几率翻倍。' };
    A.frost_prism = { id: 'crystalguard', name: '六棱护光', desc: '登场时冰片合拢成一面晶盾，可替自己吸收相当于最大体力 1/6 的伤害。' };
    A.frost_chill = { id: 'quicksand', name: '寒域', desc: '登场时寒气贴着地面漫开，使对手的速度降低 1 级。' };
    A.frost_plate = { id: 'thickrock', name: '万年冰甲', desc: '一层冰压着一层冰，压了一万年：受到的物理伤害 ×0.8。' };
    ['1a', '1b', '1c'].forEach((s) => { M['frost_' + s] = 'frost_edge'; });
    ['2a', '2b', '2c'].forEach((s) => { M['frost_' + s] = 'frost_prism'; });
    ['3a', '3b'].forEach((s) => { M['frost_' + s] = 'frost_chill'; });
    ['4a', '4x'].forEach((s) => { M['frost_' + s] = 'frost_plate'; });
    if (G.BOSS_RULES) {
      G.BOSS_RULES.frost_4x = { kind: 'barrier', name: '擎天冰柱', frac: 0.25, label: '冰柱',
        desc: '开战时立起一圈冰柱，先替它吸收相当于最大体力 25% 的伤害。' };
    }
    return true;
  }
  if (!register() && typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', register);
})();
