// 潮 (tide) element data: moves + 9 species (planet 澜海星).
(function () {
  const G = window.G;

  G.addMoves([
    { id: 'tide_splash', name: '水花', el: 'tide', cat: 'spec', pow: 40, acc: 100, pp: 35, desc: '溅起一捧清凉的水花冲向对手。', fx: [] },
    { id: 'tide_bubble', name: '泡沫弹', el: 'tide', cat: 'spec', pow: 45, acc: 100, pp: 30, desc: '吹出大串泡泡，有时会拖慢对手。', fx: [{ k: 'stage', stat: 'spe', n: -1, to: 'foe', ch: 20 }] },
    { id: 'tide_dash', name: '浪冲', el: 'tide', cat: 'phys', pow: 40, acc: 100, pp: 30, pri: 1, desc: '乘着浪头抢先撞向对手。', fx: [] },
    { id: 'tide_ram', name: '潮涌撞', el: 'tide', cat: 'phys', pow: 55, acc: 100, pp: 20, desc: '裹着水流猛撞，可能让对手愣住。', fx: [{ k: 'flinch', ch: 30 }] },
    { id: 'tide_fin', name: '鳍刃', el: 'tide', cat: 'phys', pow: 70, acc: 100, pp: 20, desc: '把鳍磨成薄刃，容易打中要害。', fx: [{ k: 'crit' }] },
    { id: 'tide_pearl', name: '珠雨', el: 'tide', cat: 'spec', pow: 25, acc: 95, pp: 18, desc: '连续射出 2 到 5 颗水珠。', fx: [{ k: 'multi', min: 2, max: 5 }] },
    { id: 'tide_frost', name: '寒流', el: 'tide', cat: 'spec', pow: 65, acc: 100, pp: 20, desc: '带着冰凉气息的水流，会拖慢对手的速度。', fx: [{ k: 'stage', stat: 'spe', n: -1, to: 'foe', ch: 30 }] },
    { id: 'tide_wave', name: '浪涌', el: 'tide', cat: 'spec', pow: 80, acc: 100, pp: 15, desc: '掀起一道大浪席卷全场。', fx: [] },
    { id: 'tide_crash', name: '碎浪冲击', el: 'tide', cat: 'phys', pow: 95, acc: 90, pp: 10, desc: '全力撞向对手，自己也会受到一点反震。', fx: [{ k: 'recoil', pct: 20 }] },
    { id: 'tide_tsunami', name: '海啸', el: 'tide', cat: 'spec', pow: 120, acc: 80, pp: 5, desc: '召来排山倒海的巨浪，威力惊人。', fx: [] },
    { id: 'tide_mist', name: '薄雾', el: 'tide', cat: 'stat', pow: 0, acc: 0, pp: 20, desc: '喷出白茫茫的雾气，降低对手的命中。', fx: [{ k: 'stage', stat: 'acc', n: -1, to: 'foe' }] },
    { id: 'tide_deep', name: '深潜', el: 'tide', cat: 'stat', pow: 0, acc: 0, pp: 15, desc: '沉入深水，大幅提高自己的防御。', fx: [{ k: 'stage', stat: 'def', n: 2, to: 'self' }] },
    { id: 'tide_cure', name: '潮疗', el: 'tide', cat: 'stat', pow: 0, acc: 0, pp: 10, desc: '让温柔的潮水洗去疲惫，恢复一半体力。', fx: [{ k: 'heal', pct: 50 }] },
    { id: 'tide_lull', name: '潮汐摇篮曲', el: 'tide', cat: 'stat', pow: 0, acc: 60, pp: 10, desc: '哼起舒缓的海浪声，让对手昏昏欲睡。', fx: [{ k: 'status', s: 'sleep', to: 'foe' }] },
  ]);

  G.addSpecies([
    // ---- line 1 (common, starter): 汐龙仔 -> 汐帆龙 -> 沧汐龙王 (sea drake) ----
    {
      id: 'tide_1a', name: '汐龙仔', el: ['tide'],
      base: { hp: 50, atk: 40, def: 50, spa: 55, spd: 50, spe: 55 },
      learn: [[1, 'c_tackle'], [1, 'tide_splash'], [5, 'c_growl'], [8, 'tide_bubble'], [11, 'tide_dash'], [14, 'tide_mist'], [18, 'tide_ram'], [22, 'tide_pearl'], [26, 'c_harden']],
      evo: { to: 'tide_1b', lv: 16 }, rate: 190, expY: 64,
      desc: '长着鳍耳的小海龙，额前一片金色小冠刃，尾鳍是一颗心的形状。最受新手欢迎。',
      look: { body: 'blob', c1: '#6cc8ff', c2: '#d9f4ff', c3: '#ffd25e', ears: 'round', tail: 'short', horn: 0, wings: 'none', pattern: 'belly', eyes: 'big', aura: 'bubble', scale: 1 },
    },
    {
      id: 'tide_1b', name: '汐帆龙', el: ['tide'],
      base: { hp: 65, atk: 55, def: 65, spa: 80, spd: 70, spe: 70 },
      learn: [[1, 'tide_splash'], [1, 'tide_bubble'], [16, 'tide_frost'], [20, 'tide_ram'], [24, 'tide_wave'], [28, 'tide_cure'], [32, 'tide_pearl'], [36, 'c_focus']],
      evo: { to: 'tide_1c', lv: 34 }, rate: 190, expY: 135,
      desc: '背上竖起双峰帆鳍，能借着海风在浪尖上飞奔。帆鳍的颜色会随心情变深变浅。',
      look: { body: 'quad', c1: '#3f9be8', c2: '#bfe9ff', c3: '#ffd25e', ears: 'fin', tail: 'fin', horn: 0, wings: 'none', pattern: 'stripes', eyes: 'big', aura: 'bubble', scale: 1 },
    },
    {
      id: 'tide_1c', name: '沧汐龙王', el: ['tide'],
      base: { hp: 80, atk: 70, def: 80, spa: 105, spd: 90, spe: 85 },
      learn: [[1, 'tide_wave'], [1, 'tide_frost'], [34, 'tide_deep'], [38, 'tide_crash'], [42, 'tide_cure'], [48, 'tide_tsunami'], [54, 'c_focus']],
      evo: null, rate: 190, expY: 215,
      desc: '昂首直立的海中领主，扇形帆鳍层层展开，珍珠色鬃浪垂落肩头。一声长啸便能唤来潮汐。',
      look: { body: 'quad', c1: '#2a6fd0', c2: '#aee6ff', c3: '#ffe27a', ears: 'fin', tail: 'long', horn: 2, wings: 'fin', pattern: 'crystal', eyes: 'sharp', aura: 'bubble', scale: 1 },
    },
    // ---- line 2 (uncommon): 浪鲨仔 -> 裂浪鲨 -> 碎渊巨鲨 (wave-fin shark) ----
    {
      id: 'tide_2a', name: '浪鲨仔', el: ['tide'],
      base: { hp: 45, atk: 55, def: 45, spa: 35, spd: 40, spe: 75 },
      learn: [[1, 'c_quick'], [1, 'tide_dash'], [6, 'c_scratch'], [10, 'tide_fin'], [14, 'c_glare'], [18, 'tide_ram'], [24, 'tide_mist']],
      evo: { to: 'tide_2b', lv: 20 }, rate: 120, expY: 80,
      desc: '会在空中游的小鲨鱼，背鳍是一卷小浪花，身侧一道银线。总在浅滩边追来追去。',
      look: { body: 'fish', c1: '#4fd4d0', c2: '#e6fffb', c3: '#ff7fb0', ears: 'none', tail: 'fin', horn: 0, wings: 'fin', pattern: 'spots', eyes: 'dot', aura: 'none', scale: 1 },
    },
    {
      id: 'tide_2b', name: '裂浪鲨', el: ['tide'],
      base: { hp: 60, atk: 80, def: 60, spa: 50, spd: 55, spe: 100 },
      learn: [[1, 'tide_fin'], [1, 'tide_dash'], [20, 'c_slam'], [24, 'tide_crash'], [28, 'c_guardbreak'], [32, 'tide_frost'], [36, 'tide_deep']],
      evo: { to: 'tide_2c', lv: 38 }, rate: 120, expY: 145,
      desc: '背鳍像一道正在碎开的浪，镰刀似的胸鳍劈开海面。脾气急，看到闪光的东西就想追。',
      look: { body: 'fish', c1: '#2d86c9', c2: '#d4ecf7', c3: '#ff5a5a', ears: 'fin', tail: 'fin', horn: 1, wings: 'fin', pattern: 'belly', eyes: 'sharp', aura: 'none', scale: 1 },
    },
    {
      id: 'tide_2c', name: '碎渊巨鲨', el: ['tide'],
      base: { hp: 75, atk: 105, def: 75, spa: 65, spd: 70, spe: 125 },
      learn: [[1, 'tide_crash'], [1, 'tide_fin'], [38, 'tide_wave'], [42, 'c_guardbreak'], [46, 'tide_tsunami'], [52, 'tide_deep']],
      evo: null, rate: 120, expY: 220,
      desc: '从漩涡中破水而出的深海霸主，背上掀起一道高耸的浪峰。它只服从比自己更勇敢的巡航员。',
      look: { body: 'fish', c1: '#1c4f9e', c2: '#9fd0ee', c3: '#ffcf3f', ears: 'fin', tail: 'fin', horn: 3, wings: 'fin', pattern: 'stripes', eyes: 'sharp', aura: 'dust', scale: 1 },
    },
    // ---- line 3 (rare): 雾灯鳐 -> 霜角灯鳐 (lure-lamp manta ray) ----
    {
      id: 'tide_3a', name: '雾灯鳐', el: ['tide'],
      base: { hp: 60, atk: 50, def: 70, spa: 75, spd: 70, spe: 25 },
      learn: [[1, 'tide_mist'], [1, 'tide_splash'], [8, 'c_harden'], [12, 'tide_bubble'], [17, 'tide_cure'], [22, 'tide_lull'], [26, 'tide_frost'], [30, 'c_rest']],
      evo: { to: 'tide_3b', lv: 30 }, rate: 60, expY: 120,
      desc: '紫色的小鳐鱼，下巴底下挂着一盏发光的小灯。它慢悠悠地飘过晨雾，让人看着就想打瞌睡。',
      look: { body: 'orb', c1: '#a58cff', c2: '#e9e2ff', c3: '#7ff0e0', ears: 'antenna', tail: 'long', horn: 0, wings: 'none', pattern: 'spots', eyes: 'sleepy', aura: 'dust', scale: 1 },
    },
    {
      id: 'tide_3b', name: '霜角灯鳐', el: ['tide'],
      base: { hp: 96, atk: 70, def: 106, spa: 100, spd: 104, spe: 30 },
      learn: [[1, 'tide_frost'], [1, 'tide_lull'], [30, 'tide_deep'], [34, 'tide_cure'], [38, 'tide_wave'], [44, 'tide_pearl'], [50, 'tide_tsunami']],
      evo: null, rate: 60, expY: 210,
      desc: '头生霜角的巨鳐，身后垂着冰蓝的发光长须。它会提着颔下的灯，为迷路的小星灵引路。',
      look: { body: 'orb', c1: '#7fb8ff', c2: '#e0f4ff', c3: '#c58bff', ears: 'antenna', tail: 'long', horn: 0, wings: 'small', pattern: 'crystal', eyes: 'sleepy', aura: 'star', scale: 1 },
    },
    // ---- guardian of 澜海星 ----
    {
      id: 'tide_4x', name: '抱月渊龙', el: ['tide', 'star'],
      base: { hp: 105, atk: 90, def: 100, spa: 120, spd: 110, spe: 75 },
      learn: [[1, 'tide_bubble'], [1, 'tide_ram'], [16, 'tide_frost'], [18, 'tide_wave'], [20, 'tide_deep'], [30, 'tide_cure'], [40, 'tide_crash'], [50, 'tide_lull'], [60, 'tide_tsunami'], [70, 'c_focus']],
      evo: null, rate: 20, expY: 250,
      desc: '澜海星的守护者，长躯环抱着一轮苍白的明月，尾端卷起漩涡。新月角一亮，整片海洋都随之涨潮。',
      look: { body: 'serpent', c1: '#1f5fc4', c2: '#8fe3ff', c3: '#ffe66b', ears: 'fin', tail: 'fin', horn: 3, wings: 'big', pattern: 'crystal', eyes: 'sharp', aura: 'star', scale: 1 },
    },
  ]);
})();
