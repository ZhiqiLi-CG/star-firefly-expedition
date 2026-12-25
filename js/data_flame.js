// 星萤远征 data: 焰 (flame) element moves and species.
(function () {
  const G = window.G;
  const b = (hp, atk, def, spa, spd, spe) => ({ hp, atk, def, spa, spd, spe });

  G.addMoves([
    { id: 'flame_spark', name: LL('火花', 'Cinder Spit'), el: 'flame', cat: 'spec', pow: 40, acc: 100, pp: 30, desc: LL('喷出细碎的火星，有时会让对手灼伤。', 'Spits out a scatter of fine sparks. Sometimes burns the target.'), fx: [{ k: 'status', s: 'burn', ch: 10 }] },
    { id: 'flame_ember', name: LL('余烬拳', 'Ashen Knuckle'), el: 'flame', cat: 'phys', pow: 55, acc: 100, pp: 25, desc: LL('裹着余烬的一拳，有时会烫伤对手。', 'A punch wrapped in smoldering ash. Sometimes burns the target.'), fx: [{ k: 'status', s: 'burn', ch: 10 }] },
    { id: 'flame_dash', name: LL('火线疾冲', 'Fuse Dash'), el: 'flame', cat: 'phys', pow: 40, acc: 100, pp: 25, pri: 1, desc: LL('拖着火线抢先撞向对手。', 'Trails a line of fire and slams into the target first.'), fx: [] },
    { id: 'flame_rain', name: LL('火星雨', 'Spark Rain'), el: 'flame', cat: 'spec', pow: 27, acc: 95, pp: 15, desc: LL('洒下一阵火星，连续命中2到5次。', 'Scatters a shower of sparks that hits 2 to 5 times in a row.'), fx: [{ k: 'multi', min: 2, max: 5 }] },
    { id: 'flame_claw', name: LL('灼爪', 'Searing Claw'), el: 'flame', cat: 'phys', pow: 70, acc: 100, pp: 20, desc: LL('烧得通红的利爪，容易打出要害。', 'Claws heated to a red glow. Lands critical hits easily.'), fx: [{ k: 'crit' }] },
    { id: 'flame_fang', name: LL('炎牙', 'Scorching Bite'), el: 'flame', cat: 'phys', pow: 65, acc: 95, pp: 15, desc: LL('滚烫的獠牙一口咬下，可能灼伤或吓退对手。', 'Sinks scalding fangs into the target. May burn it or make it flinch.'), fx: [{ k: 'status', s: 'burn', ch: 20 }, { k: 'flinch', ch: 10 }] },
    { id: 'flame_wave', name: LL('热浪', 'Swelter'), el: 'flame', cat: 'spec', pow: 80, acc: 95, pp: 15, desc: LL('掀起一圈灼热的气浪席卷对手。', 'Raises a ring of searing air that rolls over the target.'), fx: [{ k: 'status', s: 'burn', ch: 10 }] },
    { id: 'flame_charge', name: LL('烈焰冲锋', 'Blazing Rush'), el: 'flame', cat: 'phys', pow: 90, acc: 100, pp: 15, desc: LL('全身燃火猛冲，自己也会受到反冲伤害。', 'Charges with its whole body on fire. It takes recoil damage too.'), fx: [{ k: 'recoil', pct: 25 }] },
    { id: 'flame_lava', name: LL('熔岩涌', 'Magma Surge'), el: 'flame', cat: 'spec', pow: 95, acc: 85, pp: 10, desc: LL('召唤滚烫的熔岩淹没对手，常造成灼伤。', 'Calls up scalding lava to swamp the target. Often leaves a burn.'), fx: [{ k: 'status', s: 'burn', ch: 30 }] },
    { id: 'flame_stomp', name: LL('熔岩踏', 'Magma Stomp'), el: 'flame', cat: 'phys', pow: 100, acc: 90, pp: 10, desc: LL('以沉重的脚步踏碎地面，溅起熔岩。', 'Breaks the ground with a heavy step and sends the magma flying.'), fx: [{ k: 'stage', stat: 'def', n: -1, to: 'foe', ch: 30 }] },
    { id: 'flame_burst', name: LL('爆炎', 'Flashfire'), el: 'flame', cat: 'spec', pow: 120, acc: 80, pp: 5, desc: LL('凝聚全部热量一次引爆，之后特攻会下降。', 'Gathers every bit of its heat and sets it off at once. Lowers its own Spirit afterward.'), fx: [{ k: 'stage', stat: 'spa', n: -1, to: 'self' }] },
    { id: 'flame_ignite', name: LL('点燃', 'Kindle'), el: 'flame', cat: 'stat', pow: 0, acc: 90, pp: 15, desc: LL('把火苗弹到对手身上，使其灼伤。', 'Flicks a small flame onto the target, burning it.'), fx: [{ k: 'status', s: 'burn', to: 'foe' }] },
    { id: 'flame_haze', name: LL('热雾', 'Heat Shimmer'), el: 'flame', cat: 'stat', pow: 0, acc: 0, pp: 20, desc: LL('蒸腾的热雾扰乱视线，降低对手命中。', 'A rising shimmer of heat blurs the view, lowering the target\'s Accuracy.'), fx: [{ k: 'stage', stat: 'acc', n: -1, to: 'foe' }] },
    { id: 'flame_stoke', name: LL('蓄焰', 'Stoke'), el: 'flame', cat: 'stat', pow: 0, acc: 0, pp: 20, desc: LL('让体内的火越烧越旺，攻击和特攻都提高。', 'Feeds the fire inside until it roars, raising its own Attack and Spirit.'), fx: [{ k: 'stage', stat: 'atk', n: 1, to: 'self' }, { k: 'stage', stat: 'spa', n: 1, to: 'self' }] },
  ]);

  G.addSpecies([
    // ---- common line: 火绒狐 → 焰尾狐 → 曜炎狐 (fire fox, starter) ----
    {
      id: 'flame_1a', name: LL('火绒狐', 'Tinderkit'), el: ['flame'], base: b(45, 48, 40, 50, 38, 79),
      learn: [[1, 'c_tackle'], [1, 'flame_spark'], [5, 'c_growl'], [8, 'flame_ember'], [11, 'flame_dash'], [14, 'flame_ignite'], [16, 'c_quick'], [19, 'flame_rain'], [22, 'flame_fang']],
      evo: { to: 'flame_1b', lv: 16 }, rate: 190, expY: 60,
      desc: LL('坐得端端正正的小狐狸，尾巴尖燃着一团小火球。开心时会像蒲公英一样飘出火星。', 'A small fox that sits up very straight, with a little ball of fire at the tip of its tail. When it is happy, sparks drift off it like dandelion seeds.'),
      look: { body: 'quad', c1: '#ff9a5a', c2: '#ffe2b8', c3: '#ffd23c', ears: 'round', tail: 'flame', horn: 0, wings: 'none', pattern: 'belly', eyes: 'big', aura: 'flame', scale: 1 },
    },
    {
      id: 'flame_1b', name: LL('焰尾狐', 'Tinderbrush'), el: ['flame'], base: b(62, 66, 58, 72, 56, 100),
      learn: [[1, 'flame_spark'], [1, 'flame_ember'], [8, 'flame_ember'], [16, 'flame_claw'], [18, 'flame_rain'], [22, 'flame_fang'], [26, 'flame_stoke'], [30, 'flame_wave'], [34, 'c_focus']],
      evo: { to: 'flame_1c', lv: 34 }, rate: 190, expY: 120,
      desc: LL('三条火尾在奔跑时拖出橙色的光带。它们会用尾巴的热度给同伴取暖。', 'Its three fiery tails trail ribbons of orange light as it runs. It uses their heat to keep its companions warm.'),
      look: { body: 'quad', c1: '#f2682e', c2: '#ffe0a8', c3: '#ffd23c', ears: 'point', tail: 'flame', horn: 0, wings: 'none', pattern: 'belly', eyes: 'sharp', aura: 'flame', scale: 1 },
    },
    {
      id: 'flame_1c', name: LL('曜炎狐', 'Tinderlux'), el: ['flame'], base: b(78, 84, 74, 98, 72, 118),
      learn: [[1, 'flame_claw'], [1, 'flame_wave'], [16, 'flame_claw'], [26, 'flame_stoke'], [34, 'flame_lava'], [38, 'flame_charge'], [42, 'c_quick'], [46, 'flame_burst'], [52, 'c_glare']],
      evo: null, rate: 190, expY: 200,
      desc: LL('毛色如黑曜石般油亮，彗尾燃着蓝金色火焰。据说它一声长嚎就能点亮整片夜空。', 'Its coat gleams like obsidian, and its comet of a tail burns blue and gold. They say one long howl can light up the whole night sky.'),
      look: { body: 'quad', c1: '#2e2a30', c2: '#ff6a2a', c3: '#ffd84a', ears: 'long', tail: 'flame', horn: 1, wings: 'none', pattern: 'stripes', eyes: 'sharp', aura: 'flame', scale: 1 },
    },
    // ---- uncommon line: 炭团蟹 → 烬钳蟹 → 熔山巨蟹 (lava crab, volcano shell) ----
    {
      id: 'flame_2a', name: LL('炭团蟹', 'Coalclaw'), el: ['flame'], base: b(55, 52, 60, 40, 45, 48),
      learn: [[1, 'c_tackle'], [1, 'flame_spark'], [6, 'c_harden'], [10, 'flame_ember'], [14, 'flame_haze'], [18, 'c_slam'], [22, 'flame_ignite'], [26, 'c_guardbreak']],
      evo: { to: 'flame_2b', lv: 20 }, rate: 120, expY: 80,
      desc: LL('圆滚滚的炭壳小蟹，壳缝里透出一颗火种的红光。被摸太久会变烫。', 'A round little crab in a shell of coal, the red glow of a single ember showing through the cracks. Pet it too long and it gets hot.'),
      look: { body: 'blob', c1: '#3b3438', c2: '#e8542a', c3: '#ff9d3c', ears: 'none', tail: 'short', horn: 0, wings: 'none', pattern: 'spots', eyes: 'sleepy', aura: 'dust', scale: 1 },
    },
    {
      id: 'flame_2b', name: LL('烬钳蟹', 'Ashclaw'), el: ['flame'], base: b(75, 74, 86, 52, 64, 64),
      learn: [[1, 'flame_ember'], [1, 'c_harden'], [14, 'flame_haze'], [20, 'flame_fang'], [24, 'c_slam'], [28, 'flame_charge'], [32, 'flame_stoke'], [36, 'c_rest'], [40, 'flame_stomp']],
      evo: { to: 'flame_2c', lv: 38 }, rate: 120, expY: 140,
      desc: LL('壳上结着一层灰烬，一对大钳烧得通红。生气时会高举双钳，咔咔作响。', 'Ash has crusted over its shell, and its big pincers glow red. When it is angry it lifts them both high and clacks them.'),
      look: { body: 'quad', c1: '#4a3f44', c2: '#ef5a28', c3: '#ffb347', ears: 'round', tail: 'short', horn: 2, wings: 'none', pattern: 'crystal', eyes: 'dot', aura: 'dust', scale: 1 },
    },
    {
      id: 'flame_2c', name: LL('熔山巨蟹', 'Calderaclaw'), el: ['flame'], base: b(92, 98, 108, 64, 84, 74),
      learn: [[1, 'flame_stomp'], [1, 'flame_fang'], [20, 'flame_fang'], [28, 'flame_charge'], [38, 'flame_lava'], [42, 'c_rest'], [46, 'flame_stoke'], [50, 'c_guardbreak'], [54, 'c_slam']],
      evo: null, rate: 120, expY: 210,
      desc: LL('背上驮着一座喷发的火山，每一步都留下发光的脚印。脾气很稳，从不先动手。', 'It carries an erupting volcano on its back, and every step leaves a glowing footprint. Very even-tempered. It never strikes first.'),
      look: { body: 'quad', c1: '#33292d', c2: '#ff4f1f', c3: '#ffc23a', ears: 'none', tail: 'long', horn: 3, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'flame', scale: 1 },
    },
    // ---- rare line: 灰烬雀 → 烬羽凰 (ember bird) ----
    {
      id: 'flame_3a', name: LL('灰烬雀', 'Ashwren'), el: ['flame'], base: b(60, 55, 50, 75, 55, 55),
      learn: [[1, 'flame_spark'], [1, 'c_quick'], [6, 'flame_haze'], [10, 'flame_rain'], [15, 'flame_wave'], [20, 'c_focus'], [25, 'flame_ignite'], [30, 'flame_claw']],
      evo: { to: 'flame_3b', lv: 30 }, rate: 60, expY: 130,
      desc: LL('灰扑扑的圆胖雏鸟，尾羽像一把余烬小扇。扇一扇，就抖落一串暗红的光点。', 'A plump, ash-gray chick with tail feathers like a little fan of embers. One flick shakes loose a string of dark red lights.'),
      look: { body: 'bird', c1: '#7a6f72', c2: '#e65a2c', c3: '#ffd04a', ears: 'point', tail: 'long', horn: 0, wings: 'small', pattern: 'spots', eyes: 'sharp', aura: 'dust', scale: 1 },
    },
    {
      id: 'flame_3b', name: LL('烬羽凰', 'Ashenplume'), el: ['flame'], base: b(80, 70, 72, 118, 84, 96),
      learn: [[1, 'flame_wave'], [1, 'flame_claw'], [30, 'flame_claw'], [34, 'flame_stoke'], [38, 'flame_lava'], [42, 'c_focus'], [46, 'flame_burst'], [50, 'c_rest'], [55, 'c_glare']],
      evo: null, rate: 60, expY: 220,
      desc: LL('昂首阔步的火鸟，半张的双翼像披风般从深红烧到金黄，长长的火穗尾羽拖过地面，留下点点余烬。', 'A firebird with a proud stride. Its half-open wings burn from deep crimson to gold like a cloak, and its long, flaming tail plumes sweep the ground, leaving embers behind.'),
      look: { body: 'bird', c1: '#d9441f', c2: '#ffb22e', c3: '#fff0a0', ears: 'long', tail: 'flame', horn: 0, wings: 'big', pattern: 'belly', eyes: 'big', aura: 'flame', scale: 1 },
    },
    // ---- guardian of 炽岩星 ----
    {
      id: 'flame_4x', name: LL('赤脉熔王', 'Lavarch'), el: ['flame', 'rock'], base: b(110, 105, 115, 95, 90, 85),
      learn: [[1, 'flame_stomp'], [1, 'flame_lava'], [1, 'c_slam'], [1, 'c_harden'], [20, 'flame_charge'], [30, 'flame_stoke'], [40, 'flame_wave'], [50, 'flame_burst'], [60, 'c_rest'], [70, 'c_guardbreak']],
      evo: null, rate: 20, expY: 250,
      desc: LL('炽岩星的守护者，熔脉在岩躯下奔流。颈后的三瓣焰伞一张开，金色冠角便随心跳明灭。', 'The Guardian of Ignea, with veins of lava rushing beneath its rocky hide. When the three-petaled flame parasol behind its neck opens, its golden crown horns glow and dim with its heartbeat.'),
      look: { body: 'biped', c1: '#2f2629', c2: '#ff5a1e', c3: '#ffd24a', ears: 'none', tail: 'flame', horn: 3, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'flame', scale: 1 },
    },
  ]);
})();
