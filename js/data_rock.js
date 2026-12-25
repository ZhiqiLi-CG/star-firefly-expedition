// 岩系 (rock) moves and species: stone, crystal, sand, canyon. Planet guardian: rock_4x of 嶙峋星.
(function () {
  const G = window.G;

  G.addMoves([
    { id: 'rock_pebble', name: '碎石弹', el: 'rock', cat: 'phys', pow: 40, acc: 100, pp: 35, desc: '弹出一颗小石子攻击对手。', fx: [] },
    { id: 'rock_sandblast', name: '扬沙', el: 'rock', cat: 'stat', pow: 0, acc: 100, pp: 15, desc: '扬起一阵沙尘迷住对手的眼睛，降低命中。', fx: [{ k: 'stage', stat: 'acc', n: -1, to: 'foe' }] },
    { id: 'rock_shard', name: '岩片斩', el: 'rock', cat: 'phys', pow: 55, acc: 95, pp: 25, desc: '甩出锋利的岩片，容易打中要害。', fx: [{ k: 'crit' }] },
    { id: 'rock_glint', name: '晶光', el: 'rock', cat: 'spec', pow: 60, acc: 100, pp: 25, desc: '晶体折射出刺眼的光束，有时会降低对手特防。', fx: [{ k: 'stage', stat: 'spd', n: -1, to: 'foe', ch: 20 }] },
    { id: 'rock_roll', name: '滚岩', el: 'rock', cat: 'phys', pow: 70, acc: 90, pp: 20, desc: '缩成一团猛烈滚动撞击，有时让对手畏缩。', fx: [{ k: 'flinch', ch: 20 }] },
    { id: 'rock_armor', name: '岩甲', el: 'rock', cat: 'stat', pow: 0, acc: 0, pp: 15, desc: '让岩石覆盖全身，大幅提高防御。', fx: [{ k: 'stage', stat: 'def', n: 2, to: 'self' }] },
    { id: 'rock_gravel', name: '碎砾雨', el: 'rock', cat: 'phys', pow: 25, acc: 90, pp: 18, desc: '连续抛出多颗碎砾，一次打中 2 到 5 下。', fx: [{ k: 'multi', min: 2, max: 5 }] },
    { id: 'rock_sandstorm', name: '沙暴', el: 'rock', cat: 'spec', pow: 75, acc: 90, pp: 15, desc: '卷起呼啸的沙暴，有机会降低对手命中。', fx: [{ k: 'stage', stat: 'acc', n: -1, to: 'foe', ch: 30 }] },
    { id: 'rock_hardshell', name: '晶壳', el: 'rock', cat: 'stat', pow: 0, acc: 0, pp: 20, desc: '结出一层晶壳，提高自己的防御和特防。', fx: [{ k: 'stage', stat: 'def', n: 1, to: 'self' }, { k: 'stage', stat: 'spd', n: 1, to: 'self' }] },
    { id: 'rock_gem', name: '宝石光束', el: 'rock', cat: 'spec', pow: 80, acc: 100, pp: 15, desc: '聚起宝石般的光芒射出，有时降低对手特攻。', fx: [{ k: 'stage', stat: 'spa', n: -1, to: 'foe', ch: 30 }] },
    { id: 'rock_quake', name: '崩岩', el: 'rock', cat: 'phys', pow: 95, acc: 85, pp: 10, desc: '震落大片岩石砸向对手，常使对手畏缩。', fx: [{ k: 'flinch', ch: 30 }] },
    { id: 'rock_canyon', name: '峡谷冲击', el: 'rock', cat: 'phys', pow: 100, acc: 90, pp: 10, desc: '以峡谷般的力量猛冲，但会让自己防御下降。', fx: [{ k: 'stage', stat: 'def', n: -1, to: 'self' }] },
    { id: 'rock_prism', name: '棱镜射线', el: 'rock', cat: 'spec', pow: 90, acc: 100, pp: 10, desc: '巨大棱晶折射出的强光，有小概率降低特防。', fx: [{ k: 'stage', stat: 'spd', n: -1, to: 'foe', ch: 10 }] },
    { id: 'rock_boulder', name: '巨岩坠', el: 'rock', cat: 'phys', pow: 120, acc: 75, pp: 5, desc: '抛出整块巨岩，威力惊人，自己也会受到反震。', fx: [{ k: 'recoil', pct: 25 }] },
  ]);

  G.addSpecies([
    // ---- common line: 砂角羔 → 刃角岩羊 → 琥角磐王 (ibex) ----
    {
      id: 'rock_1a', name: '砂角羔', el: ['rock'],
      base: { hp: 50, atk: 55, def: 65, spa: 35, spd: 40, spe: 55 },
      learn: [[1, 'c_tackle'], [1, 'rock_pebble'], [4, 'c_harden'], [7, 'rock_sandblast'], [10, 'rock_shard'], [13, 'c_glare'], [15, 'rock_roll'], [15, 'c_quick']],
      evo: { to: 'rock_1b', lv: 16 }, rate: 190, expY: 60,
      desc: '刚会走路的小岩羊，砂岩小角尖上带着一点琥珀色。石头小蹄在崖上踩得哒哒响。',
      look: { body: 'blob', c1: '#b59a78', c2: '#8d7658', c3: '#e8d2a6', ears: 'round', tail: 'short', horn: 0, wings: 'none', pattern: 'spots', eyes: 'dot', aura: 'dust', scale: 1 },
    },
    {
      id: 'rock_1b', name: '刃角岩羊', el: ['rock'],
      base: { hp: 65, atk: 75, def: 85, spa: 45, spd: 55, spe: 85 },
      learn: [[1, 'c_tackle'], [1, 'rock_pebble'], [10, 'rock_shard'], [15, 'rock_roll'], [18, 'rock_armor'], [22, 'c_guardbreak'], [26, 'rock_gravel'], [30, 'rock_quake'], [33, 'c_slam']],
      evo: { to: 'rock_1c', lv: 34 }, rate: 190, expY: 105,
      desc: '长出弯刀般的长角，背脊竖起一排板岩尖刺。它常抬起一只前蹄，为迷路的人指出方向。',
      look: { body: 'quad', c1: '#9c8a74', c2: '#6e6152', c3: '#d9b878', ears: 'round', tail: 'short', horn: 1, wings: 'none', pattern: 'spots', eyes: 'big', aura: 'dust', scale: 1 },
    },
    {
      id: 'rock_1c', name: '琥角磐王', el: ['rock'],
      base: { hp: 76, atk: 96, def: 110, spa: 55, spd: 66, spe: 100 },
      learn: [[1, 'rock_roll'], [1, 'rock_shard'], [18, 'rock_armor'], [26, 'rock_gravel'], [30, 'rock_quake'], [34, 'rock_canyon'], [38, 'c_focus'], [42, 'rock_boulder'], [48, 'c_rest']],
      evo: null, rate: 190, expY: 175,
      desc: '壮得像座小山的岩羊之王，一对琥珀巨角各盘成一整圈，肩披板岩，颔下垂着石须。它抬起前蹄一跺，迷路的旅人便知道该往哪儿走。',
      look: { body: 'quad', c1: '#8a7a68', c2: '#5c5043', c3: '#f0c868', ears: 'point', tail: 'long', horn: 3, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'dust', scale: 1 },
    },

    // ---- uncommon line: 晶螯蟹 → 晶尾蝎 → 簇晶蝎王 (crystal crab → scorpion) ----
    {
      id: 'rock_2a', name: '晶螯蟹', el: ['rock'],
      base: { hp: 45, atk: 40, def: 60, spa: 65, spd: 55, spe: 40 },
      learn: [[1, 'c_tackle'], [1, 'rock_glint'], [5, 'c_focus'], [9, 'rock_sandblast'], [13, 'rock_hardshell'], [17, 'rock_gem'], [19, 'c_glare'], [19, 'c_rest']],
      evo: { to: 'rock_2b', lv: 20 }, rate: 120, expY: 85,
      desc: '贴着地面爬的小石蟹，壳上嵌着石英纹，一对螯是紫水晶。受惊就缩成一颗卵石。',
      look: { body: 'orb', c1: '#7f7aa3', c2: '#a89ed8', c3: '#e6a4f0', ears: 'none', tail: 'none', horn: 2, wings: 'none', pattern: 'crystal', eyes: 'sleepy', aura: 'spark', scale: 1 },
    },
    {
      id: 'rock_2b', name: '晶尾蝎', el: ['rock'],
      base: { hp: 60, atk: 55, def: 80, spa: 90, spd: 75, spe: 55 },
      learn: [[1, 'rock_glint'], [1, 'c_focus'], [13, 'rock_hardshell'], [17, 'rock_gem'], [22, 'rock_sandstorm'], [26, 'c_quick'], [30, 'rock_prism'], [34, 'c_guardbreak'], [37, 'rock_armor']],
      evo: { to: 'rock_2c', lv: 38 }, rate: 120, expY: 130,
      desc: '五节长尾高高翘起，尾尖是一枚紫晶毒刺。它在洞穴里爬过时，晶刺会叮叮作响。',
      look: { body: 'bird', c1: '#8e86b8', c2: '#c9bff0', c3: '#ff9ed2', ears: 'point', tail: 'long', horn: 1, wings: 'small', pattern: 'crystal', eyes: 'big', aura: 'spark', scale: 1 },
    },
    {
      id: 'rock_2c', name: '簇晶蝎王', el: ['rock'],
      base: { hp: 72, atk: 70, def: 96, spa: 112, spd: 90, spe: 60 },
      learn: [[1, 'rock_gem'], [1, 'rock_sandstorm'], [22, 'rock_hardshell'], [30, 'rock_prism'], [34, 'c_focus'], [38, 'rock_canyon'], [42, 'rock_armor'], [46, 'rock_boulder'], [52, 'c_rest']],
      evo: null, rate: 120, expY: 190,
      desc: '高举巨螯的晶洞霸主，尾端绽开六枚晶簇。尾巴一扫，阳光便被折成七色光束。',
      look: { body: 'bird', c1: '#6f68a8', c2: '#d6ccff', c3: '#ffd45e', ears: 'long', tail: 'long', horn: 2, wings: 'big', pattern: 'crystal', eyes: 'sharp', aura: 'star', scale: 1 },
    },

    // ---- rare line: 滚鳞团 → 穿岩鳞王 (pangolin) ----
    {
      id: 'rock_3a', name: '滚鳞团', el: ['rock'],
      base: { hp: 60, atk: 70, def: 75, spa: 40, spd: 55, spe: 50 },
      learn: [[1, 'c_scratch'], [1, 'rock_sandblast'], [6, 'rock_pebble'], [11, 'rock_shard'], [16, 'rock_gravel'], [21, 'c_glare'], [26, 'rock_roll'], [29, 'rock_sandstorm']],
      evo: { to: 'rock_3b', lv: 30 }, rate: 60, expY: 120,
      desc: '受惊就蜷成一颗砂岩鳞片的球，只露出尾尖一点绿松石的光。常被误认成路边的石头。',
      look: { body: 'serpent', c1: '#d9b66e', c2: '#b88a45', c3: '#fff0b8', ears: 'none', tail: 'short', horn: 0, wings: 'none', pattern: 'stripes', eyes: 'sleepy', aura: 'wind', scale: 1 },
    },
    {
      id: 'rock_3b', name: '穿岩鳞王', el: ['rock'],
      base: { hp: 84, atk: 108, def: 110, spa: 50, spd: 74, spe: 66 },
      learn: [[1, 'rock_sandstorm'], [1, 'rock_roll'], [26, 'rock_gravel'], [30, 'rock_quake'], [34, 'rock_armor'], [38, 'rock_canyon'], [42, 'c_slam'], [46, 'rock_boulder'], [50, 'c_rest']],
      evo: null, rate: 60, expY: 185,
      desc: '直立行走的鳞甲掘士，一双大爪能掘穿整座山丘。它挖过的隧道里会留下绿松石色的微光。',
      look: { body: 'serpent', c1: '#c79a52', c2: '#8f6a30', c3: '#4fd0c8', ears: 'fin', tail: 'long', horn: 2, wings: 'none', pattern: 'belly', eyes: 'sharp', aura: 'dust', scale: 1 },
    },

    // ---- guardian of 嶙峋星 ----
    {
      id: 'rock_4x', name: '擎星岩猿', el: ['rock', 'star'],
      base: { hp: 100, atk: 100, def: 125, spa: 100, spd: 95, spe: 80 },
      learn: [[1, 'rock_quake'], [1, 'rock_gem'], [20, 'rock_hardshell'], [28, 'rock_sandstorm'], [36, 'rock_prism'], [44, 'rock_canyon'], [50, 'c_focus'], [56, 'rock_boulder'], [62, 'rock_armor'], [70, 'c_rest']],
      evo: null, rate: 20, expY: 250,
      desc: '嶙峋星的守护者，肩上长满青色晶簇，手里高擎一颗捉来的星辰。它沉睡时，群山也跟着屏息。',
      look: { body: 'biped', c1: '#6d6560', c2: '#4a4440', c3: '#8cf0ff', ears: 'none', tail: 'none', horn: 3, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'star', scale: 1 },
    },
  ]);
})();
