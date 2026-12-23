// 星萤远征 data: 焰 (flame) element moves and species.
(function () {
  const G = window.G;
  const b = (hp, atk, def, spa, spd, spe) => ({ hp, atk, def, spa, spd, spe });

  G.addMoves([
    { id: 'flame_spark', name: '火花', el: 'flame', cat: 'spec', pow: 40, acc: 100, pp: 30, desc: '喷出细碎的火星，有时会让对手灼伤。', fx: [{ k: 'status', s: 'burn', ch: 10 }] },
    { id: 'flame_ember', name: '余烬拳', el: 'flame', cat: 'phys', pow: 55, acc: 100, pp: 25, desc: '裹着余烬的一拳，有时会烫伤对手。', fx: [{ k: 'status', s: 'burn', ch: 10 }] },
    { id: 'flame_dash', name: '火线疾冲', el: 'flame', cat: 'phys', pow: 40, acc: 100, pp: 25, pri: 1, desc: '拖着火线抢先撞向对手。', fx: [] },
    { id: 'flame_rain', name: '火星雨', el: 'flame', cat: 'spec', pow: 30, acc: 95, pp: 25, desc: '洒下一阵火星，连续命中2到5次。', fx: [{ k: 'multi', min: 2, max: 5 }] },
    { id: 'flame_claw', name: '灼爪', el: 'flame', cat: 'phys', pow: 70, acc: 100, pp: 20, desc: '烧得通红的利爪，容易打出要害。', fx: [{ k: 'crit' }] },
    { id: 'flame_fang', name: '炎牙', el: 'flame', cat: 'phys', pow: 65, acc: 95, pp: 15, desc: '滚烫的獠牙一口咬下，可能灼伤或吓退对手。', fx: [{ k: 'status', s: 'burn', ch: 20 }, { k: 'flinch', ch: 10 }] },
    { id: 'flame_wave', name: '热浪', el: 'flame', cat: 'spec', pow: 80, acc: 95, pp: 15, desc: '掀起一圈灼热的气浪席卷对手。', fx: [{ k: 'status', s: 'burn', ch: 10 }] },
    { id: 'flame_charge', name: '烈焰冲锋', el: 'flame', cat: 'phys', pow: 90, acc: 100, pp: 15, desc: '全身燃火猛冲，自己也会受到反冲伤害。', fx: [{ k: 'recoil', pct: 25 }] },
    { id: 'flame_lava', name: '熔岩涌', el: 'flame', cat: 'spec', pow: 95, acc: 85, pp: 10, desc: '召唤滚烫的熔岩淹没对手，常造成灼伤。', fx: [{ k: 'status', s: 'burn', ch: 30 }] },
    { id: 'flame_stomp', name: '熔岩踏', el: 'flame', cat: 'phys', pow: 100, acc: 90, pp: 10, desc: '以沉重的脚步踏碎地面，溅起熔岩。', fx: [{ k: 'stage', stat: 'def', n: -1, to: 'foe', ch: 30 }] },
    { id: 'flame_burst', name: '爆炎', el: 'flame', cat: 'spec', pow: 120, acc: 80, pp: 5, desc: '凝聚全部热量一次引爆，之后特攻会大幅下降。', fx: [{ k: 'stage', stat: 'spa', n: -2, to: 'self' }] },
    { id: 'flame_ignite', name: '点燃', el: 'flame', cat: 'stat', pow: 0, acc: 90, pp: 15, desc: '把火苗弹到对手身上，使其灼伤。', fx: [{ k: 'status', s: 'burn', to: 'foe' }] },
    { id: 'flame_haze', name: '热雾', el: 'flame', cat: 'stat', pow: 0, acc: 0, pp: 20, desc: '蒸腾的热雾扰乱视线，降低对手命中。', fx: [{ k: 'stage', stat: 'acc', n: -1, to: 'foe' }] },
    { id: 'flame_stoke', name: '蓄焰', el: 'flame', cat: 'stat', pow: 0, acc: 0, pp: 20, desc: '让体内的火越烧越旺，攻击和特攻都提高。', fx: [{ k: 'stage', stat: 'atk', n: 1, to: 'self' }, { k: 'stage', stat: 'spa', n: 1, to: 'self' }] },
  ]);

  G.addSpecies([
    // ---- common line: 火绒狐 → 焰尾狐 → 曜炎狐 (fire fox, starter) ----
    {
      id: 'flame_1a', name: '火绒狐', el: ['flame'], base: b(45, 48, 40, 50, 38, 79),
      learn: [[1, 'c_tackle'], [1, 'flame_spark'], [5, 'c_growl'], [8, 'flame_ember'], [11, 'flame_dash'], [14, 'flame_ignite'], [16, 'c_quick'], [19, 'flame_rain'], [22, 'flame_fang']],
      evo: { to: 'flame_1b', lv: 16 }, rate: 190, expY: 60,
      desc: '坐得端端正正的小狐狸，尾巴尖燃着一团小火球。开心时会像蒲公英一样飘出火星。',
      look: { body: 'quad', c1: '#ff9a5a', c2: '#ffe2b8', c3: '#ffd23c', ears: 'round', tail: 'flame', horn: 0, wings: 'none', pattern: 'belly', eyes: 'big', aura: 'flame', scale: 1 },
    },
    {
      id: 'flame_1b', name: '焰尾狐', el: ['flame'], base: b(62, 66, 58, 72, 56, 100),
      learn: [[1, 'flame_spark'], [1, 'flame_ember'], [8, 'flame_ember'], [16, 'flame_claw'], [18, 'flame_rain'], [22, 'flame_fang'], [26, 'flame_stoke'], [30, 'flame_wave'], [34, 'c_focus']],
      evo: { to: 'flame_1c', lv: 34 }, rate: 190, expY: 120,
      desc: '三条火尾在奔跑时拖出橙色的光带。它们会用尾巴的热度给同伴取暖。',
      look: { body: 'quad', c1: '#f2682e', c2: '#ffe0a8', c3: '#ffd23c', ears: 'point', tail: 'flame', horn: 0, wings: 'none', pattern: 'belly', eyes: 'sharp', aura: 'flame', scale: 1 },
    },
    {
      id: 'flame_1c', name: '曜炎狐', el: ['flame'], base: b(78, 84, 74, 98, 72, 118),
      learn: [[1, 'flame_claw'], [1, 'flame_wave'], [16, 'flame_claw'], [26, 'flame_stoke'], [34, 'flame_lava'], [38, 'flame_charge'], [42, 'c_quick'], [46, 'flame_burst'], [52, 'c_glare']],
      evo: null, rate: 190, expY: 200,
      desc: '毛色如黑曜石般油亮，彗尾燃着蓝金色火焰。据说它一声长嚎就能点亮整片夜空。',
      look: { body: 'quad', c1: '#2e2a30', c2: '#ff6a2a', c3: '#ffd84a', ears: 'long', tail: 'flame', horn: 1, wings: 'none', pattern: 'stripes', eyes: 'sharp', aura: 'flame', scale: 1 },
    },
    // ---- uncommon line: 炭团蟹 → 烬钳蟹 → 熔山巨蟹 (lava crab, volcano shell) ----
    {
      id: 'flame_2a', name: '炭团蟹', el: ['flame'], base: b(55, 52, 60, 40, 45, 48),
      learn: [[1, 'c_tackle'], [1, 'flame_spark'], [6, 'c_harden'], [10, 'flame_ember'], [14, 'flame_haze'], [18, 'c_slam'], [22, 'flame_ignite'], [26, 'c_guardbreak']],
      evo: { to: 'flame_2b', lv: 20 }, rate: 120, expY: 80,
      desc: '圆滚滚的炭壳小蟹，壳缝里透出一颗火种的红光。被摸太久会变烫。',
      look: { body: 'blob', c1: '#3b3438', c2: '#e8542a', c3: '#ff9d3c', ears: 'none', tail: 'short', horn: 0, wings: 'none', pattern: 'spots', eyes: 'sleepy', aura: 'dust', scale: 1 },
    },
    {
      id: 'flame_2b', name: '烬钳蟹', el: ['flame'], base: b(75, 74, 86, 52, 64, 64),
      learn: [[1, 'flame_ember'], [1, 'c_harden'], [14, 'flame_haze'], [20, 'flame_fang'], [24, 'c_slam'], [28, 'flame_charge'], [32, 'flame_stoke'], [36, 'c_rest'], [40, 'flame_stomp']],
      evo: { to: 'flame_2c', lv: 38 }, rate: 120, expY: 140,
      desc: '壳上结着一层灰烬，一对大钳烧得通红。生气时会高举双钳，咔咔作响。',
      look: { body: 'quad', c1: '#4a3f44', c2: '#ef5a28', c3: '#ffb347', ears: 'round', tail: 'short', horn: 2, wings: 'none', pattern: 'crystal', eyes: 'dot', aura: 'dust', scale: 1 },
    },
    {
      id: 'flame_2c', name: '熔山巨蟹', el: ['flame'], base: b(92, 98, 108, 64, 84, 74),
      learn: [[1, 'flame_stomp'], [1, 'flame_fang'], [20, 'flame_fang'], [28, 'flame_charge'], [38, 'flame_lava'], [42, 'c_rest'], [46, 'flame_stoke'], [50, 'c_guardbreak'], [54, 'c_slam']],
      evo: null, rate: 120, expY: 210,
      desc: '背上驮着一座喷发的火山，每一步都留下发光的脚印。脾气很稳，从不先动手。',
      look: { body: 'quad', c1: '#33292d', c2: '#ff4f1f', c3: '#ffc23a', ears: 'none', tail: 'long', horn: 3, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'flame', scale: 1 },
    },
    // ---- rare line: 灰烬雀 → 烬羽凰 (ember bird) ----
    {
      id: 'flame_3a', name: '灰烬雀', el: ['flame'], base: b(60, 55, 50, 75, 55, 55),
      learn: [[1, 'flame_spark'], [1, 'c_quick'], [6, 'flame_haze'], [10, 'flame_rain'], [15, 'flame_wave'], [20, 'c_focus'], [25, 'flame_ignite'], [30, 'flame_claw']],
      evo: { to: 'flame_3b', lv: 30 }, rate: 60, expY: 130,
      desc: '灰扑扑的圆胖雏鸟，尾羽像一把余烬小扇。扇一扇，就抖落一串暗红的光点。',
      look: { body: 'bird', c1: '#7a6f72', c2: '#e65a2c', c3: '#ffd04a', ears: 'point', tail: 'long', horn: 0, wings: 'small', pattern: 'spots', eyes: 'sharp', aura: 'dust', scale: 1 },
    },
    {
      id: 'flame_3b', name: '烬羽凰', el: ['flame'], base: b(80, 70, 72, 118, 84, 96),
      learn: [[1, 'flame_wave'], [1, 'flame_claw'], [30, 'flame_claw'], [34, 'flame_stoke'], [38, 'flame_lava'], [42, 'c_focus'], [46, 'flame_burst'], [50, 'c_rest'], [55, 'c_glare']],
      evo: null, rate: 60, expY: 220,
      desc: '昂首阔步的火鸟，半张的双翼像披风般从深红烧到金黄，长长的火穗尾羽拖过地面，留下点点余烬。',
      look: { body: 'bird', c1: '#d9441f', c2: '#ffb22e', c3: '#fff0a0', ears: 'long', tail: 'flame', horn: 0, wings: 'big', pattern: 'belly', eyes: 'big', aura: 'flame', scale: 1 },
    },
    // ---- guardian of 炽岩星 ----
    {
      id: 'flame_4x', name: '赤脉熔王', el: ['flame', 'rock'], base: b(110, 105, 115, 95, 90, 85),
      learn: [[1, 'flame_stomp'], [1, 'flame_lava'], [1, 'c_slam'], [1, 'c_harden'], [20, 'flame_charge'], [30, 'flame_stoke'], [40, 'flame_wave'], [50, 'flame_burst'], [60, 'c_rest'], [70, 'c_guardbreak']],
      evo: null, rate: 20, expY: 250,
      desc: '炽岩星的守护者，熔脉在岩躯下奔流。颈后的三瓣焰伞一张开，金色冠角便随心跳明灭。',
      look: { body: 'biped', c1: '#2f2629', c2: '#ff5a1e', c3: '#ffd24a', ears: 'none', tail: 'flame', horn: 3, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'flame', scale: 1 },
    },
  ]);
})();
