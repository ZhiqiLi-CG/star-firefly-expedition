// 械系 (gear) 数据：技能、星灵、特性与首领机制 —— 锈环站 ferra
// Play identity: set-up and armour. Raise a stat first, take hits on plating, then run at full speed.
// Species and moves need only core.js. Abilities and the guardian rule are registered as soon as js/abilities.js has run.
(function () {
  const G = window.G;

  G.addMoves([
    { id: 'gear_rivet', name: '弹铆', el: 'gear', cat: 'phys', pow: 40, acc: 100, pp: 35, pri: 0, desc: '崩出一颗松动的铆钉，打完还要记得捡回来。', fx: [] },
    { id: 'gear_semaphore', name: '闪灯语', el: 'gear', cat: 'spec', pow: 45, acc: 100, pp: 30, pri: 0, desc: '用镜头急促地打出一串灯语，有时会晃花对手的眼，使其命中下降。', fx: [{ k: 'stage', stat: 'acc', n: -1, to: 'foe', ch: 20 }] },
    { id: 'gear_uncoil', name: '松簧', el: 'gear', cat: 'phys', pow: 40, acc: 100, pp: 30, pri: 1, desc: '压到底的弹簧忽然松开，人和声音一起到，必定先手。', fx: [] },
    { id: 'gear_teeth', name: '散齿', el: 'gear', cat: 'phys', pow: 25, acc: 95, pp: 20, pri: 0, desc: '一把旧齿轮撒出去，叮叮当当打中 2 到 4 下。', fx: [{ k: 'multi', min: 2, max: 4 }] },
    { id: 'gear_seam', name: '合缝', el: 'gear', cat: 'stat', pow: 0, acc: 0, pp: 15, pri: 0, desc: '全身的板甲同时咬紧，一丝风也透不进来，防御大幅提高。', fx: [{ k: 'stage', stat: 'def', n: 2, to: 'self' }] },
    { id: 'gear_revup', name: '升转', el: 'gear', cat: 'stat', pow: 0, acc: 0, pp: 15, pri: 0, desc: '转速一格一格往上推，提高自己的攻击和速度。', fx: [{ k: 'stage', stat: 'atk', n: 1, to: 'self' }, { k: 'stage', stat: 'spe', n: 1, to: 'self' }] },
    { id: 'gear_calibrate', name: '校零', el: 'gear', cat: 'stat', pow: 0, acc: 0, pp: 15, pri: 0, desc: '把所有指针拨回零点重新瞄准，提高自己的特攻和命中。', fx: [{ k: 'stage', stat: 'spa', n: 1, to: 'self' }, { k: 'stage', stat: 'acc', n: 1, to: 'self' }] },
    { id: 'gear_vent', name: '泄压', el: 'gear', cat: 'spec', pow: 65, acc: 100, pp: 20, pri: 0, desc: '阀门一开，滚烫的白汽直冲对手，有时会使其灼伤。', fx: [{ k: 'status', s: 'burn', to: 'foe', ch: 20 }] },
    { id: 'gear_auger', name: '慢钻', el: 'gear', cat: 'phys', pow: 75, acc: 100, pp: 15, pri: 0, desc: '不急，一圈一圈地钻进去，有时会使对手防御下降。', fx: [{ k: 'stage', stat: 'def', n: -1, to: 'foe', ch: 30 }] },
    { id: 'gear_carrier', name: '载波', el: 'gear', cat: 'spec', pow: 80, acc: 0, pp: 15, pri: 0, desc: '沿着信号找过去的一束光，发出去就一定会到，必定命中。', fx: [] },
    { id: 'gear_press', name: '落锻', el: 'gear', cat: 'phys', pow: 95, acc: 95, pp: 10, pri: 0, desc: '像锻锤一样垂直砸下，砸实的外壳有时会更硬，提高自己的防御。', fx: [{ k: 'stage', stat: 'def', n: 1, to: 'self', ch: 30 }] },
    { id: 'gear_runaway', name: '飞轮脱轴', el: 'gear', cat: 'phys', pow: 120, acc: 85, pp: 5, pri: 0, desc: '转到极限的飞轮挣脱轴心，一路碾过去，自己也会受到反震。', fx: [{ k: 'recoil', pct: 25 }] },
    { id: 'gear_redline', name: '红区全开', el: 'gear', cat: 'spec', pow: 120, acc: 85, pp: 5, pri: 0, desc: '指针打进红区，所有能量一次放尽，之后自己的特攻会下降。', fx: [{ k: 'stage', stat: 'spa', n: -1, to: 'self' }] },
  ]);

  const list = [
    // ---- 常见线：簧尾蝌 → 簧腿蛙 → 飞轮蛙将 ----
    {
      id: 'gear_1a', name: '簧尾蝌', el: ['gear'], base: { hp: 52, atk: 52, def: 60, spa: 38, spd: 46, spe: 52 },
      learn: [[1, 'c_tackle'], [1, 'gear_rivet'], [8, 'c_harden'], [14, 'gear_uncoil'], [20, 'gear_teeth']],
      evo: { to: 'gear_1b', lv: 25 }, rate: 190, expY: 62,
      desc: '黄铜小舱拖着一截弹簧尾巴，走一步弹三下。船坞停工那天没人关掉它，它就一直这么弹到了现在。',
      look: { body: 'fish', c1: '#c49a4a', c2: '#8d98a4', c3: '#3fc4b8', ears: 'none', tail: 'long', horn: 0, wings: 'none', pattern: 'belly', eyes: 'big', aura: 'none', scale: 0.9 },
    },
    {
      id: 'gear_1b', name: '簧腿蛙', el: ['gear'], base: { hp: 62, atk: 84, def: 80, spa: 46, spd: 56, spe: 82 },
      learn: [[1, 'gear_rivet'], [1, 'gear_uncoil'], [14, 'c_harden'], [26, 'gear_teeth'], [30, 'gear_revup'], [34, 'gear_auger']],
      evo: { to: 'gear_1c', lv: 36 }, rate: 190, expY: 124,
      desc: '两条活塞长腿一伸，就从坞底跳到了吊臂上。背上的小飞轮替它攒着落地时的力气，留给下一跳用。',
      look: { body: 'biped', c1: '#b5883a', c2: '#dcc48a', c3: '#f0813a', ears: 'none', tail: 'none', horn: 0, wings: 'none', pattern: 'belly', eyes: 'big', aura: 'spark', scale: 1 },
    },
    {
      id: 'gear_1c', name: '飞轮蛙将', el: ['gear'], base: { hp: 88, atk: 114, def: 106, spa: 56, spd: 76, spe: 96 },
      learn: [[1, 'gear_uncoil'], [1, 'gear_rivet'], [20, 'gear_teeth'], [28, 'gear_revup'], [36, 'gear_auger'], [44, 'gear_press'], [52, 'gear_runaway']],
      evo: null, rate: 190, expY: 200,
      desc: '肩后立着一轮巨大的辐条飞轮，两只眼是气压表。指针都压到红格时，整座船坞的灯会跟着它一起亮。',
      look: { body: 'biped', c1: '#9c7230', c2: '#cfd6dc', c3: '#ff7a2e', ears: 'round', tail: 'none', horn: 3, wings: 'none', pattern: 'belly', eyes: 'sharp', aura: 'spark', scale: 1.12 },
    },

    // ---- 少见线：链节虫 → 履带蚰 → 钻首龙车 ----
    {
      id: 'gear_2a', name: '链节虫', el: ['gear'], base: { hp: 50, atk: 54, def: 70, spa: 42, spd: 50, spe: 36 },
      learn: [[1, 'c_tackle'], [1, 'gear_rivet'], [9, 'c_harden'], [16, 'gear_teeth'], [22, 'c_glare'], [28, 'gear_seam']],
      evo: { to: 'gear_2b', lv: 26 }, rate: 120, expY: 84,
      desc: '五节铁环一拱一拱地往前爬，头上那盏提灯照着脚下。少了一节它也能走，只是会回头找上一整夜。',
      look: { body: 'serpent', c1: '#7f8b98', c2: '#c9a45a', c3: '#ffb24a', ears: 'none', tail: 'short', horn: 0, wings: 'none', pattern: 'stripes', eyes: 'dot', aura: 'none', scale: 0.9 },
    },
    {
      id: 'gear_2b', name: '履带蚰', el: ['gear'], base: { hp: 70, atk: 76, def: 98, spa: 54, spd: 66, spe: 52 },
      learn: [[1, 'gear_rivet'], [1, 'c_harden'], [16, 'gear_teeth'], [28, 'gear_seam'], [32, 'gear_auger'], [36, 'c_guardbreak']],
      evo: { to: 'gear_2c', lv: 38 }, rate: 120, expY: 140,
      desc: '链节长成了履带，几十只小脚踩着同一个拍子。两盏探照灯轮流熄灭，那是它在打盹。',
      look: { body: 'serpent', c1: '#6b7784', c2: '#b98f42', c3: '#ffd06a', ears: 'none', tail: 'long', horn: 2, wings: 'none', pattern: 'stripes', eyes: 'big', aura: 'dust', scale: 1 },
    },
    {
      id: 'gear_2c', name: '钻首龙车', el: ['gear'], base: { hp: 96, atk: 114, def: 126, spa: 62, spd: 84, spe: 58 },
      learn: [[1, 'gear_teeth'], [1, 'gear_rivet'], [28, 'gear_seam'], [32, 'gear_auger'], [38, 'gear_press'], [46, 'gear_revup'], [54, 'gear_runaway']],
      evo: null, rate: 120, expY: 204,
      desc: '钻头为首，排气鳍沿着脊背一路竖到挂钩尾。锈环站里那些不在图纸上的隧道，全是它散步走出来的。',
      look: { body: 'serpent', c1: '#56626f', c2: '#a87f38', c3: '#ff7f33', ears: 'fin', tail: 'bolt', horn: 1, wings: 'none', pattern: 'stripes', eyes: 'sharp', aura: 'dust', scale: 1.15 },
    },

    // ---- 稀有线：伞齿鹭 → 天线鹤 ----
    {
      id: 'gear_3a', name: '伞齿鹭', el: ['gear'], base: { hp: 50, atk: 38, def: 58, spa: 84, spd: 64, spe: 56 },
      learn: [[1, 'c_scratch'], [1, 'gear_semaphore'], [10, 'c_quick'], [18, 'gear_calibrate'], [24, 'gear_vent'], [32, 'c_glare']],
      evo: { to: 'gear_3b', lv: 34 }, rate: 60, expY: 124,
      desc: '脖子是一节套一节的伸缩管，头顶一圈伞齿转来转去。它单腿立在冷却池边，一等就是一个班次。',
      look: { body: 'bird', c1: '#a9b4be', c2: '#c79c4c', c3: '#3fc4b8', ears: 'none', tail: 'short', horn: 1, wings: 'small', pattern: 'none', eyes: 'dot', aura: 'none', scale: 1 },
    },
    {
      id: 'gear_3b', name: '天线鹤', el: ['gear'], base: { hp: 72, atk: 52, def: 88, spa: 124, spd: 98, spe: 86 },
      learn: [[1, 'gear_semaphore'], [1, 'c_quick'], [18, 'gear_calibrate'], [24, 'gear_vent'], [34, 'gear_carrier'], [42, 'c_rest'], [50, 'gear_redline']],
      evo: null, rate: 60, expY: 208,
      desc: '双翼展开是两面折叠天线，碟形的冠永远朝着深空。它每晚发一次报，收信的那艘船还没有回来。',
      look: { body: 'bird', c1: '#8b98a5', c2: '#d6b05e', c3: '#ff8a3c', ears: 'antenna', tail: 'long', horn: 1, wings: 'big', pattern: 'none', eyes: 'sharp', aura: 'spark', scale: 1.15 },
    },

    // ---- 锈环站守护者（库芯仍通着电，所以兼有雷系） ----
    {
      id: 'gear_4x', name: '千钥守库者', el: ['gear', 'bolt'], base: { hp: 110, atk: 126, def: 128, spa: 78, spd: 104, spe: 54 },
      learn: [[1, 'gear_rivet'], [1, 'gear_semaphore'], [16, 'gear_teeth'], [22, 'gear_seam'], [28, 'gear_auger'], [34, 'gear_revup'], [40, 'bolt_hammer'], [46, 'gear_press'], [58, 'gear_runaway']],
      evo: null, rate: 20, expY: 250,
      desc: '锈环站的守护者，一扇长出三条腿的库门。颈间挂着上千把钥匙，它每一把都记得，只是再没有人来取。',
      look: { body: 'orb', c1: '#6f7b87', c2: '#b88c3e', c3: '#3fd0c2', ears: 'none', tail: 'none', horn: 3, wings: 'none', pattern: 'belly', eyes: 'sharp', aura: 'spark', scale: 1.25 },
    },
  ];

  // 守护者幼体: built the way js/guardian_young.js builds the others (0.6 × guardian base, grows into the guardian)
  const X = list[list.length - 1], YLV = 46, half = {};
  Object.keys(X.base).forEach((k) => { half[k] = Math.round(X.base[k] * 0.6); });
  list.push({
    id: 'gear_4a', name: '小匣灵', el: X.el.slice(), base: half,
    learn: [[1, 'c_tackle']].concat(X.learn.filter((l) => l[0] <= YLV)),
    evo: { to: 'gear_4x', lv: YLV }, rate: 20, expY: 150, young: 1,
    desc: '三条短腿撑着一只小保险匣，尾巴就是自己的钥匙。它把捡来的螺帽全锁在肚子里，走起路来哗啦哗啦响。',
    look: Object.assign({}, X.look, { horn: 0, tail: 'short', eyes: 'dot', scale: 0.85 }),
  });
  G.addSpecies(list);

  // ---------- 特性与首领机制 ----------
  // `id` names the behaviour battle.js runs (ABILITY_FX); name and text are this line's own
  function register() {
    const A = G.ABILITIES, M = G.SPECIES_ABILITY;
    if (!A || !M) return false;
    A.gear_wound = { id: 'galestart', name: '满弦发条', desc: '登场前就把发条上到了头，自己的速度提高 1 级。' };
    A.gear_riveted = { id: 'thickrock', name: '铆接重甲', desc: '一排铆钉压着一排铆钉：受到的物理伤害 ×0.8。' };
    A.gear_rangefind = { id: 'hawkeye', name: '测距镜', desc: '距离、风向、提前量，一眼算清：招式的命中率 ×1.3。' };
    A.gear_tumbler = { id: 'tidescale', name: '层层锁芯', desc: '每一重锁都会卸掉一点力：受到效果拔群的伤害 ×0.75。' };
    ['1a', '1b', '1c'].forEach((s) => { M['gear_' + s] = 'gear_wound'; });
    ['2a', '2b', '2c'].forEach((s) => { M['gear_' + s] = 'gear_riveted'; });
    ['3a', '3b'].forEach((s) => { M['gear_' + s] = 'gear_rangefind'; });
    ['4a', '4x'].forEach((s) => { M['gear_' + s] = 'gear_tumbler'; });
    if (G.BOSS_RULES) {
      G.BOSS_RULES.gear_4x = { kind: 'barrier', name: '千钥重闩', frac: 0.3, label: '门闩',
        desc: '开战时千把钥匙同时落锁，门闩先替它吸收相当于最大体力 30% 的伤害。' };
    }
    return true;
  }
  if (!register() && typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', register);
})();
