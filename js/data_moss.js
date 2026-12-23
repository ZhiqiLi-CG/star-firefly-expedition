// 苔 (moss) element data: moves + species. Original creatures of 翠原星.
(function () {
  const G = window.G;

  G.addMoves([
    { id: 'moss_vine', name: '藤蔓抽打', el: 'moss', cat: 'phys', pow: 45, acc: 100, pp: 25, desc: '用柔韧的藤蔓抽打对手。', fx: [] },
    { id: 'moss_leaf', name: '飞叶刃', el: 'moss', cat: 'spec', pow: 55, acc: 95, pp: 25, desc: '射出锋利的叶片，容易击中要害。', fx: [{ k: 'crit' }] },
    { id: 'moss_absorb', name: '汲取', el: 'moss', cat: 'spec', pow: 40, acc: 100, pp: 25, desc: '吸取对手的体力，恢复自己。', fx: [{ k: 'drain', pct: 50 }] },
    { id: 'moss_megadrain', name: '苔泉汲取', el: 'moss', cat: 'spec', pow: 75, acc: 100, pp: 12, desc: '像清泉一样大量吸收对手的体力。', fx: [{ k: 'drain', pct: 50 }] },
    { id: 'moss_thorn', name: '棘刺连射', el: 'moss', cat: 'phys', pow: 25, acc: 95, pp: 25, desc: '连续射出 2 到 5 根小刺。', fx: [{ k: 'multi', min: 2, max: 5 }] },
    { id: 'moss_spore', name: '催眠孢子', el: 'moss', cat: 'stat', pow: 0, acc: 75, pp: 15, desc: '撒出甜甜的孢子，让对手睡着。', fx: [{ k: 'status', s: 'sleep', to: 'foe' }] },
    { id: 'moss_poisonpowder', name: '毒雾花粉', el: 'moss', cat: 'stat', pow: 0, acc: 85, pp: 20, desc: '飘散紫色花粉，使对手中毒。', fx: [{ k: 'status', s: 'poison', to: 'foe' }] },
    { id: 'moss_sprout', name: '新芽回复', el: 'moss', cat: 'stat', pow: 0, acc: 0, pp: 10, desc: '长出新芽，恢复一半体力。', fx: [{ k: 'heal', pct: 50 }] },
    { id: 'moss_growth', name: '疯长', el: 'moss', cat: 'stat', pow: 0, acc: 0, pp: 20, desc: '拼命生长，提升自己的攻击和特攻。', fx: [{ k: 'stage', stat: 'atk', n: 1, to: 'self' }, { k: 'stage', stat: 'spa', n: 1, to: 'self' }] },
    { id: 'moss_shell', name: '苔甲', el: 'moss', cat: 'stat', pow: 0, acc: 0, pp: 15, desc: '披上厚厚的苔藓，大幅提升防御。', fx: [{ k: 'stage', stat: 'def', n: 2, to: 'self' }] },
    { id: 'moss_toxin', name: '腐蚀孢', el: 'moss', cat: 'spec', pow: 60, acc: 100, pp: 15, desc: '喷出带毒的孢子，有时使对手中毒。', fx: [{ k: 'status', s: 'poison', ch: 30, to: 'foe' }] },
    { id: 'moss_stomp', name: '林间重踏', el: 'moss', cat: 'phys', pow: 90, acc: 100, pp: 12, desc: '沉重的一脚，有时让对手畏缩。', fx: [{ k: 'flinch', ch: 20 }] },
    { id: 'moss_bloom', name: '花瓣风暴', el: 'moss', cat: 'spec', pow: 90, acc: 100, pp: 10, desc: '卷起漫天花瓣，有时降低对手特防。', fx: [{ k: 'stage', stat: 'spd', n: -1, to: 'foe', ch: 30 }] },
    { id: 'moss_canopy', name: '林冠冲撞', el: 'moss', cat: 'phys', pow: 120, acc: 85, pp: 5, desc: '以整片林冠的重量撞向对手，自己也会受伤。', fx: [{ k: 'recoil', pct: 25 }] },
  ]);

  G.addSpecies([
    // ---- common line: 苗苗 -> 藤藤 -> 森冠 ----
    {
      id: 'moss_1a', name: '苗团', el: ['moss'],
      base: { hp: 52, atk: 48, def: 50, spa: 55, spd: 52, spe: 45 }, // 302
      learn: [[1, 'c_tackle'], [1, 'moss_vine'], [4, 'moss_absorb'], [7, 'c_growl'], [10, 'moss_poisonpowder'], [13, 'moss_leaf'], [16, 'moss_spore']],
      evo: { to: 'moss_1b', lv: 16 }, rate: 190, expY: 60,
      desc: '头顶一株小嫩芽的圆滚滚星灵，开心时芽尖会轻轻摇晃。喜欢趴在阳光下打盹。',
      look: { body: 'blob', c1: '#8fd16a', c2: '#e9f5b8', c3: '#ff9fb5', ears: 'leaf', tail: 'none', horn: 0, wings: 'none', pattern: 'belly', eyes: 'big', aura: 'leaf', scale: 0.8 },
    },
    {
      id: 'moss_1b', name: '蔓团兽', el: ['moss'],
      base: { hp: 68, atk: 65, def: 68, spa: 75, spd: 70, spe: 62 }, // 408
      learn: [[1, 'moss_vine'], [1, 'moss_absorb'], [10, 'moss_poisonpowder'], [13, 'moss_leaf'], [16, 'moss_spore'], [20, 'moss_growth'], [24, 'moss_toxin'], [28, 'moss_sprout'], [32, 'moss_megadrain']],
      evo: { to: 'moss_1c', lv: 34 }, rate: 190, expY: 120,
      desc: '芽长成了会缠绕的藤蔓，四肢也变得结实。它会用藤蔓牵住同伴，不让大家走散。',
      look: { body: 'quad', c1: '#5fae4a', c2: '#d8ec9a', c3: '#ff8aa5', ears: 'leaf', tail: 'leaf', horn: 0, wings: 'none', pattern: 'belly', eyes: 'big', aura: 'leaf', scale: 1.0 },
    },
    {
      id: 'moss_1c', name: '森冠巨灵', el: ['moss'],
      base: { hp: 88, atk: 82, def: 88, spa: 100, spd: 90, spe: 72 }, // 520
      learn: [[1, 'moss_vine'], [1, 'moss_leaf'], [16, 'moss_spore'], [20, 'moss_growth'], [24, 'moss_toxin'], [30, 'moss_megadrain'], [34, 'moss_bloom'], [40, 'moss_shell'], [46, 'moss_stomp'], [52, 'moss_canopy']],
      evo: null, rate: 190, expY: 190,
      desc: '背上长出一整片小森林，鸟儿会在上面筑巢。它缓缓行走时，脚下的土地都会变得翠绿。',
      look: { body: 'quad', c1: '#3f8a3c', c2: '#a6cf5a', c3: '#ffd45e', ears: 'leaf', tail: 'leaf', horn: 2, wings: 'none', pattern: 'spots', eyes: 'sleepy', aura: 'leaf', scale: 1.5 },
    },

    // ---- uncommon line: 孢孢 -> 菇影 -> 幻伞王 ----
    {
      id: 'moss_2a', name: '孢孢', el: ['moss'],
      base: { hp: 48, atk: 40, def: 58, spa: 60, spd: 55, spe: 38 }, // 299
      learn: [[1, 'c_tackle'], [1, 'moss_poisonpowder'], [5, 'moss_absorb'], [9, 'c_harden'], [13, 'moss_spore'], [17, 'moss_toxin'], [20, 'moss_shell']],
      evo: { to: 'moss_2b', lv: 20 }, rate: 120, expY: 85,
      desc: '顶着红色小伞帽的蘑菇星灵，一紧张就会噗噗冒出孢子，自己也会被呛得打喷嚏。',
      look: { body: 'orb', c1: '#d9604a', c2: '#fff1d6', c3: '#ffffff', ears: 'none', tail: 'none', horn: 0, wings: 'none', pattern: 'spots', eyes: 'dot', aura: 'dust', scale: 0.75 },
    },
    {
      id: 'moss_2b', name: '菇影', el: ['moss'],
      base: { hp: 66, atk: 55, def: 78, spa: 82, spd: 74, spe: 52 }, // 407
      learn: [[1, 'moss_poisonpowder'], [1, 'moss_absorb'], [13, 'moss_spore'], [17, 'moss_toxin'], [20, 'c_focus'], [24, 'moss_sprout'], [28, 'moss_megadrain'], [32, 'moss_shell'], [36, 'moss_bloom']],
      evo: { to: 'moss_2c', lv: 38 }, rate: 120, expY: 140,
      desc: '伞帽变得宽大，会在林中投下一片凉凉的影子。躲在影子里的小动物总能睡个好觉。',
      look: { body: 'biped', c1: '#9a5ea8', c2: '#f3e3c8', c3: '#7fe0c4', ears: 'none', tail: 'short', horn: 0, wings: 'none', pattern: 'spots', eyes: 'sleepy', aura: 'dust', scale: 1.0 },
    },
    {
      id: 'moss_2c', name: '幻伞王', el: ['moss'],
      base: { hp: 82, atk: 62, def: 96, spa: 112, spd: 98, spe: 62 }, // 512
      learn: [[1, 'moss_spore'], [1, 'moss_toxin'], [20, 'c_focus'], [28, 'moss_megadrain'], [32, 'moss_shell'], [36, 'moss_bloom'], [38, 'moss_growth'], [44, 'moss_sprout'], [50, 'c_rest']],
      evo: null, rate: 120, expY: 185,
      desc: '巨大的伞帽上浮着梦一样的荧光，伞下的孢子雨能让整片森林安静下来。',
      look: { body: 'biped', c1: '#6e3f9a', c2: '#e8d7f5', c3: '#6df2d0', ears: 'none', tail: 'none', horn: 1, wings: 'small', pattern: 'crystal', eyes: 'sharp', aura: 'spark', scale: 1.4 },
    },

    // ---- rare line: 棘鬃 -> 荆棘战狼 ----
    {
      id: 'moss_3a', name: '荆鬃兽', el: ['moss'],
      base: { hp: 55, atk: 75, def: 52, spa: 40, spd: 48, spe: 78 }, // 348
      learn: [[1, 'c_scratch'], [1, 'moss_thorn'], [8, 'c_quick'], [12, 'moss_vine'], [16, 'c_growl'], [20, 'moss_poisonpowder'], [25, 'moss_stomp'], [30, 'moss_growth']],
      evo: { to: 'moss_3b', lv: 30 }, rate: 60, expY: 130,
      desc: '背脊长满硬刺的敏捷小兽，奔跑时像一团滚动的灌木。只在清晨的草丛里偶尔出现。',
      look: { body: 'quad', c1: '#8a6b3d', c2: '#3f7a35', c3: '#f0c04a', ears: 'point', tail: 'short', horn: 0, wings: 'none', pattern: 'stripes', eyes: 'sharp', aura: 'none', scale: 0.95 },
    },
    {
      id: 'moss_3b', name: '荆棘狂狼', el: ['moss'],
      base: { hp: 80, atk: 118, def: 86, spa: 62, spd: 74, spe: 100 }, // 520
      learn: [[1, 'moss_thorn'], [1, 'moss_stomp'], [16, 'c_growl'], [25, 'moss_poisonpowder'], [30, 'moss_growth'], [34, 'moss_leaf'], [40, 'moss_shell'], [46, 'c_slam'], [52, 'moss_canopy']],
      evo: null, rate: 60, expY: 200,
      desc: '全身的藤刺像铠甲一样展开，冲锋时带起一阵落叶风暴。它守护着自己认定的那片草地。',
      look: { body: 'quad', c1: '#6b4f2a', c2: '#2f6b2f', c3: '#ff7a3c', ears: 'point', tail: 'long', horn: 3, wings: 'none', pattern: 'stripes', eyes: 'sharp', aura: 'leaf', scale: 1.3 },
    },

    // ---- guardian of 翠原星 ----
    {
      id: 'moss_4x', name: '翠原古树灵', el: ['moss', 'rock'],
      base: { hp: 105, atk: 100, def: 115, spa: 105, spd: 105, spe: 70 }, // 600
      learn: [[1, 'moss_vine'], [1, 'moss_megadrain'], [20, 'moss_toxin'], [30, 'moss_shell'], [40, 'moss_bloom'], [48, 'moss_stomp'], [56, 'moss_sprout'], [62, 'moss_growth'], [70, 'moss_canopy'], [78, 'c_slam']],
      evo: null, rate: 20, expY: 240,
      desc: '翠原星最古老的守护者，身躯是一棵覆满苔石的巨树。传说它醒来时，整颗星球的花都会同时盛开。',
      look: { body: 'biped', c1: '#4a7a3a', c2: '#9b8a6a', c3: '#ffe27a', ears: 'leaf', tail: 'leaf', horn: 3, wings: 'none', pattern: 'crystal', eyes: 'sleepy', aura: 'star', scale: 1.6 },
    },
  ]);
})();
