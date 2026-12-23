// 星渊 (nebula) data: common moves, star-element moves, and the 9 star species.
(function () {
  const G = window.G;

  G.addMoves([
    // ---- common moves (neutral "基础" moves, filed under el 'star') ----
    { id: 'c_tackle', name: '撞击', el: 'plain', cat: 'phys', pow: 40, acc: 100, pp: 35, desc: '用身体撞向对手。', fx: [] },
    { id: 'c_scratch', name: '抓挠', el: 'plain', cat: 'phys', pow: 40, acc: 100, pp: 35, desc: '用爪子抓向对手。', fx: [] },
    { id: 'c_quick', name: '疾闪', el: 'plain', cat: 'phys', pow: 40, acc: 100, pp: 30, pri: 1, desc: '快得让对手来不及反应，必定先出手。', fx: [] },
    { id: 'c_growl', name: '低吼', el: 'plain', cat: 'stat', pow: 0, acc: 100, pp: 40, desc: '发出低沉的吼声，降低对手的攻击。', fx: [{ k: 'stage', stat: 'atk', n: -1, to: 'foe' }] },
    { id: 'c_harden', name: '硬化', el: 'plain', cat: 'stat', pow: 0, acc: 0, pp: 30, desc: '绷紧身体，提高自己的防御。', fx: [{ k: 'stage', stat: 'def', n: 1, to: 'self' }] },
    { id: 'c_focus', name: '凝神', el: 'plain', cat: 'stat', pow: 0, acc: 0, pp: 30, desc: '集中精神，提高自己的特攻。', fx: [{ k: 'stage', stat: 'spa', n: 1, to: 'self' }] },
    { id: 'c_slam', name: '猛撞', el: 'plain', cat: 'phys', pow: 80, acc: 85, pp: 15, desc: '全力冲撞对手，威力很大但不一定命中。', fx: [] },
    { id: 'c_rest', name: '小憩', el: 'plain', cat: 'stat', pow: 0, acc: 0, pp: 10, desc: '稍作休息，恢复一半体力。', fx: [{ k: 'heal', pct: 50 }] },
    { id: 'c_glare', name: '瞪视', el: 'plain', cat: 'stat', pow: 0, acc: 100, pp: 30, desc: '用锐利的目光盯住对手，降低其速度。', fx: [{ k: 'stage', stat: 'spe', n: -1, to: 'foe' }] },
    { id: 'c_guardbreak', name: '破防', el: 'plain', cat: 'stat', pow: 0, acc: 100, pp: 30, desc: '找出破绽，降低对手的防御。', fx: [{ k: 'stage', stat: 'def', n: -1, to: 'foe' }] },

    // ---- star moves ----
    { id: 'star_glimmer', name: '微光闪烁', el: 'star', cat: 'spec', pow: 40, acc: 100, pp: 30, desc: '放出一束柔和的星光。', fx: [] },
    { id: 'star_dust', name: '星尘飞散', el: 'star', cat: 'spec', pow: 55, acc: 100, pp: 25, desc: '撒出闪亮的宇宙尘埃，可能迷住对手，降低其速度。', fx: [{ k: 'stage', stat: 'spe', n: -1, to: 'foe', ch: 30 }] },
    { id: 'star_shower', name: '流光连射', el: 'star', cat: 'phys', pow: 30, acc: 95, pp: 20, desc: '连续射出 2 到 5 道细小流光。', fx: [{ k: 'multi', min: 2, max: 5 }] },
    { id: 'star_comet', name: '彗尾横扫', el: 'star', cat: 'phys', pow: 75, acc: 100, pp: 20, desc: '拖着长长的尾焰横扫，可能让对手畏缩。', fx: [{ k: 'flinch', ch: 20 }] },
    { id: 'star_meteor', name: '陨星冲击', el: 'star', cat: 'phys', pow: 90, acc: 90, pp: 15, desc: '像陨星般砸下，容易打出会心一击。', fx: [{ k: 'crit' }] },
    { id: 'star_siphon', name: '汲星', el: 'star', cat: 'spec', pow: 60, acc: 100, pp: 20, desc: '吸取对手的星能，恢复造成伤害一半的体力。', fx: [{ k: 'drain', pct: 50 }] },
    { id: 'star_pulse', name: '脉冲星波', el: 'star', cat: 'spec', pow: 70, acc: 100, pp: 20, desc: '发出规律的脉冲波，可能使对手麻痹。', fx: [{ k: 'status', s: 'para', ch: 20 }] },
    { id: 'star_nebula', name: '星云吐息', el: 'star', cat: 'spec', pow: 80, acc: 100, pp: 15, desc: '吐出绚烂的星云，可能降低对手的特防。', fx: [{ k: 'stage', stat: 'spd', n: -1, to: 'foe', ch: 30 }] },
    { id: 'star_orbit', name: '轨道飞击', el: 'star', cat: 'phys', pow: 65, acc: 100, pp: 20, pri: 1, desc: '沿着轨道高速掠过，必定先出手。', fx: [] },
    { id: 'star_flare', name: '耀斑爆发', el: 'star', cat: 'spec', pow: 95, acc: 95, pp: 10, desc: '释放炽亮的耀斑，可能灼伤对手。', fx: [{ k: 'status', s: 'burn', ch: 15 }] },
    { id: 'star_gravity', name: '引力坍缩', el: 'star', cat: 'spec', pow: 110, acc: 85, pp: 5, desc: '把周围的空间压向对手，之后自己的速度会下降。', fx: [{ k: 'stage', stat: 'spe', n: -1, to: 'self' }] },
    { id: 'star_nova', name: '超新星', el: 'star', cat: 'spec', pow: 130, acc: 80, pp: 5, desc: '倾尽全部星能引发大爆炸，自己也会受到反冲。', fx: [{ k: 'recoil', pct: 25 }] },
    { id: 'star_void', name: '虚空低语', el: 'star', cat: 'stat', pow: 0, acc: 65, pp: 10, desc: '在对手耳边低语，让它沉沉睡去。', fx: [{ k: 'status', s: 'sleep', to: 'foe' }] },
    { id: 'star_veil', name: '星幕', el: 'star', cat: 'stat', pow: 0, acc: 0, pp: 20, desc: '披上一层星光帷幕，大幅提高自己的特防。', fx: [{ k: 'stage', stat: 'spd', n: 2, to: 'self' }] },
    { id: 'star_warp', name: '曲速跃迁', el: 'star', cat: 'stat', pow: 0, acc: 0, pp: 20, desc: '扭曲空间加速，大幅提高自己的速度。', fx: [{ k: 'stage', stat: 'spe', n: 2, to: 'self' }] },
  ]);

  G.addSpecies([
    // ---- line 1: 星尘仔 -> 辉尘兽 -> 银汉龙 (common) ----
    {
      id: 'star_1a', name: '星尘仔', el: ['star'],
      base: { hp: 50, atk: 45, def: 45, spa: 60, spd: 50, spe: 55 },
      learn: [[1, 'c_tackle'], [1, 'star_glimmer'], [5, 'c_focus'], [8, 'star_dust'], [11, 'c_quick'], [14, 'star_shower'], [17, 'star_siphon'], [20, 'c_harden']],
      evo: { to: 'star_1b', lv: 16 }, rate: 190, expY: 62,
      desc: '由漂浮的宇宙尘埃聚成的小团子，身体里藏着一粒会呼吸的微光。',
      look: { body: 'blob', c1: '#9a86e8', c2: '#c9bdf7', c3: '#ffe27a', ears: 'none', tail: 'none', horn: 0, wings: 'none', pattern: 'spots', eyes: 'big', aura: 'dust', scale: 0.8 },
    },
    {
      id: 'star_1b', name: '辉尘兽', el: ['star'],
      base: { hp: 68, atk: 58, def: 60, spa: 80, spd: 66, spe: 73 },
      learn: [[1, 'star_glimmer'], [1, 'c_focus'], [10, 'star_dust'], [14, 'star_shower'], [16, 'star_comet'], [20, 'star_siphon'], [24, 'star_pulse'], [28, 'c_rest'], [32, 'star_nebula'], [36, 'star_orbit']],
      evo: { to: 'star_1c', lv: 34 }, rate: 190, expY: 118,
      desc: '四肢轻盈的星尘兽，奔跑时身后拖出一道闪闪发亮的尘埃轨迹。',
      look: { body: 'quad', c1: '#6f5fd0', c2: '#b7a8f2', c3: '#ffe27a', ears: 'point', tail: 'long', horn: 1, wings: 'none', pattern: 'spots', eyes: 'big', aura: 'dust', scale: 1.0 },
    },
    {
      id: 'star_1c', name: '银汉龙', el: ['star'],
      base: { hp: 85, atk: 72, def: 78, spa: 105, spd: 85, spe: 95 },
      learn: [[1, 'star_nebula'], [1, 'star_comet'], [16, 'star_pulse'], [24, 'star_siphon'], [30, 'star_orbit'], [34, 'star_veil'], [38, 'star_flare'], [42, 'star_meteor'], [48, 'star_gravity'], [55, 'star_nova']],
      evo: null, rate: 190, expY: 190,
      desc: '身躯如银河般蜿蜒的长龙，鳞片上流转着无数微小的星点，传说它每夜都会绕星渊巡游一圈。',
      look: { body: 'serpent', c1: '#c9d3ee', c2: '#5a4fb8', c3: '#ffd95a', ears: 'fin', tail: 'long', horn: 2, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'star', scale: 1.35 },
    },

    // ---- line 2: 云鲸仔 -> 星海鲸 -> 寰宇鲸 (uncommon) ----
    {
      id: 'star_2a', name: '云鲸仔', el: ['star'],
      base: { hp: 55, atk: 62, def: 50, spa: 52, spd: 48, spe: 53 },
      learn: [[1, 'c_tackle'], [1, 'c_growl'], [6, 'star_glimmer'], [9, 'c_harden'], [13, 'c_quick'], [17, 'star_comet'], [21, 'c_glare'], [25, 'star_orbit']],
      evo: { to: 'star_2b', lv: 20 }, rate: 120, expY: 95,
      desc: '在星云里漂游的幼鲸，喜欢追着流星玩耍，叫声像清脆的风铃。',
      look: { body: 'fish', c1: '#7c8de8', c2: '#dfe6ff', c3: '#8affea', ears: 'fin', tail: 'fin', horn: 0, wings: 'fin', pattern: 'belly', eyes: 'sleepy', aura: 'bubble', scale: 0.9 },
    },
    {
      id: 'star_2b', name: '星海鲸', el: ['star'],
      base: { hp: 75, atk: 85, def: 68, spa: 66, spd: 64, spe: 66 },
      learn: [[1, 'star_comet'], [1, 'c_harden'], [14, 'star_shower'], [20, 'star_meteor'], [24, 'c_guardbreak'], [28, 'star_pulse'], [32, 'c_slam'], [36, 'star_warp'], [40, 'c_rest']],
      evo: { to: 'star_2c', lv: 38 }, rate: 120, expY: 150,
      desc: '背脊上亮着一排星座般的斑点，一摆尾就能在虚空中划出涟漪。',
      look: { body: 'fish', c1: '#4e5bc4', c2: '#c2ccff', c3: '#ffe27a', ears: 'fin', tail: 'fin', horn: 0, wings: 'fin', pattern: 'spots', eyes: 'sharp', aura: 'star', scale: 1.15 },
    },
    {
      id: 'star_2c', name: '寰宇鲸', el: ['star'],
      base: { hp: 92, atk: 108, def: 85, spa: 80, spd: 80, spe: 80 },
      learn: [[1, 'star_meteor'], [1, 'star_comet'], [24, 'star_warp'], [32, 'star_flare'], [38, 'c_slam'], [42, 'star_void'], [46, 'star_gravity'], [50, 'star_nova'], [56, 'c_rest']],
      evo: null, rate: 120, expY: 220,
      desc: '体型如小型星体的巨鲸，游过的地方留下长长的光之航道，据说迷路的飞船会循着它的歌声回家。',
      look: { body: 'fish', c1: '#2d2f7a', c2: '#a9b5ff', c3: '#ffd95a', ears: 'fin', tail: 'fin', horn: 1, wings: 'big', pattern: 'crystal', eyes: 'sharp', aura: 'star', scale: 1.5 },
    },

    // ---- line 3: 暗隙团 -> 虚渊使 (rare) ----
    {
      id: 'star_3a', name: '暗隙团', el: ['star'],
      base: { hp: 58, atk: 55, def: 60, spa: 72, spd: 65, spe: 40 },
      learn: [[1, 'c_tackle'], [1, 'star_glimmer'], [8, 'c_glare'], [12, 'star_void'], [16, 'star_dust'], [20, 'star_siphon'], [24, 'c_focus'], [28, 'star_veil'], [32, 'star_gravity']],
      evo: { to: 'star_3b', lv: 30 }, rate: 60, expY: 130,
      desc: '星空里一小块"看不见的缝隙"，只有那双发亮的眼睛暴露了它的位置。',
      look: { body: 'orb', c1: '#2a1f55', c2: '#7d5fe0', c3: '#e8d6ff', ears: 'antenna', tail: 'none', horn: 0, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'dust', scale: 0.95 },
    },
    {
      id: 'star_3b', name: '虚渊使', el: ['star'],
      base: { hp: 85, atk: 70, def: 100, spa: 105, spd: 105, spe: 55 },
      learn: [[1, 'star_gravity'], [1, 'star_void'], [20, 'star_nebula'], [26, 'star_veil'], [30, 'star_pulse'], [34, 'star_flare'], [38, 'c_guardbreak'], [42, 'star_siphon'], [48, 'star_nova']],
      evo: null, rate: 60, expY: 210,
      desc: '披着星幕长袍的神秘身影，能让一小片空间悄悄弯折。没有谁见过它的脸。',
      look: { body: 'biped', c1: '#38307a', c2: '#a58cf0', c3: '#f4e6a0', ears: 'long', tail: 'short', horn: 3, wings: 'small', pattern: 'stripes', eyes: 'sharp', aura: 'star', scale: 1.3 },
    },

    // ---- guardian ----
    {
      id: 'star_4x', name: '星渊之冠', el: ['star', 'bolt'],
      base: { hp: 110, atk: 100, def: 105, spa: 125, spd: 110, spe: 90 },
      learn: [[1, 'star_nebula'], [1, 'star_meteor'], [10, 'star_pulse'], [20, 'star_orbit'], [30, 'star_veil'], [40, 'star_flare'], [50, 'star_gravity'], [60, 'star_nova'], [70, 'star_warp'], [80, 'star_void']],
      evo: null, rate: 20, expY: 250,
      desc: '星渊深处的古老守护者，头顶的光冠由千万颗恒星的余晖织成。它只在认可的旅人面前展开双翼。',
      look: { body: 'bird', c1: '#e9e2ff', c2: '#4b3aa8', c3: '#ffcf4a', ears: 'point', tail: 'long', horn: 3, wings: 'big', pattern: 'crystal', eyes: 'sharp', aura: 'star', scale: 1.6 },
    },
  ]);
})();
