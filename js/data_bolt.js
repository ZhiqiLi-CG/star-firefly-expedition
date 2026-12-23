// 雷系 (bolt) data: moves + 9 species. Planet: 霆云星.
(function () {
  G.addMoves([
    { id: 'bolt_spark', name: '电火花', el: 'bolt', cat: 'spec', pow: 40, acc: 100, pp: 30, desc: '放出细小的电火花，偶尔令对手麻痹。', fx: [{ k: 'status', s: 'para', ch: 10 }] },
    { id: 'bolt_static', name: '静电场', el: 'bolt', cat: 'stat', pow: 0, acc: 90, pp: 20, desc: '布下静电，让对手全身发麻。', fx: [{ k: 'status', s: 'para', ch: 100 }] },
    { id: 'bolt_dash', name: '雷驰', el: 'bolt', cat: 'phys', pow: 40, acc: 100, pp: 30, pri: 1, desc: '裹着电光抢先冲向对手。', fx: [] },
    { id: 'bolt_charge', name: '蓄电', el: 'bolt', cat: 'stat', pow: 0, acc: 0, pp: 20, desc: '积蓄电力，提升特攻与特防。', fx: [{ k: 'stage', stat: 'spa', n: 1, to: 'self' }, { k: 'stage', stat: 'spd', n: 1, to: 'self' }] },
    { id: 'bolt_arc', name: '电弧斩', el: 'bolt', cat: 'spec', pow: 65, acc: 100, pp: 20, desc: '甩出弯曲的电弧，容易打中要害。', fx: [{ k: 'crit' }] },
    { id: 'bolt_fang', name: '雷牙', el: 'bolt', cat: 'phys', pow: 65, acc: 100, pp: 15, desc: '带电的利齿咬住对手，可能令其麻痹。', fx: [{ k: 'status', s: 'para', ch: 20 }] },
    { id: 'bolt_cloud', name: '疾云', el: 'bolt', cat: 'stat', pow: 0, acc: 0, pp: 20, desc: '乘着风暴云加速，大幅提升速度。', fx: [{ k: 'stage', stat: 'spe', n: 2, to: 'self' }] },
    { id: 'bolt_chain', name: '连环闪', el: 'bolt', cat: 'spec', pow: 25, acc: 90, pp: 20, desc: '连续闪出数道电光。', fx: [{ k: 'multi', min: 2, max: 5 }] },
    { id: 'bolt_magnet', name: '磁场干扰', el: 'bolt', cat: 'stat', pow: 0, acc: 95, pp: 15, desc: '扰乱磁场，降低对手的防御与速度。', fx: [{ k: 'stage', stat: 'def', n: -1, to: 'foe' }, { k: 'stage', stat: 'spe', n: -1, to: 'foe' }] },
    { id: 'bolt_storm', name: '雷暴云', el: 'bolt', cat: 'spec', pow: 110, acc: 70, pp: 10, desc: '召唤雷云轰击全场，常令对手麻痹。', fx: [{ k: 'status', s: 'para', ch: 30 }] },
    { id: 'bolt_hammer', name: '轰雷锤', el: 'bolt', cat: 'phys', pow: 100, acc: 85, pp: 10, desc: '以雷霆灌注全身猛力砸下，自己也会受伤。', fx: [{ k: 'recoil', pct: 25 }] },
    { id: 'bolt_siphon', name: '吸电', el: 'bolt', cat: 'spec', pow: 50, acc: 100, pp: 15, desc: '吸取对手的电能，恢复自己的体力。', fx: [{ k: 'drain', pct: 50 }] },
    { id: 'bolt_wrath', name: '万钧雷霆', el: 'bolt', cat: 'spec', pow: 120, acc: 80, pp: 5, desc: '天空降下巨雷，威力惊人，可能使对手畏缩。', fx: [{ k: 'flinch', ch: 20 }] },
    { id: 'bolt_quake', name: '震颤电波', el: 'bolt', cat: 'phys', pow: 75, acc: 100, pp: 15, desc: '电波贯穿身体，震得对手无法动弹。', fx: [{ k: 'flinch', ch: 30 }] },
  ]);

  G.addSpecies([
    // ---- common line: 闪萤兽 small round bug-like glow creature ----
    { id: 'bolt_1a', name: '嘀电团', el: ['bolt'], base: { hp: 45, atk: 40, def: 40, spa: 55, spd: 45, spe: 65 },
      learn: [[1, 'c_tackle'], [1, 'bolt_spark'], [5, 'c_growl'], [8, 'bolt_dash'], [11, 'bolt_static'], [14, 'bolt_charge']],
      evo: { to: 'bolt_1b', lv: 16 }, rate: 190, expY: 55,
      desc: '圆滚滚的小团子，毛里总在噼啪冒电花。开心时整个身体都会亮起来。',
      look: { body: 'blob', c1: '#f6d43a', c2: '#fff1a0', c3: '#7a4bd6', ears: 'antenna', tail: 'bolt', horn: 0, wings: 'none', pattern: 'belly', eyes: 'big', aura: 'spark', scale: 0.8 } },
    { id: 'bolt_1b', name: '嘀电鼬', el: ['bolt'], base: { hp: 60, atk: 55, def: 55, spa: 85, spd: 65, spe: 95 },
      learn: [[1, 'bolt_spark'], [1, 'bolt_dash'], [16, 'bolt_arc'], [20, 'bolt_charge'], [24, 'bolt_chain'], [28, 'c_guardbreak'], [32, 'bolt_siphon']],
      evo: { to: 'bolt_1c', lv: 34 }, rate: 190, expY: 105,
      desc: '身体变得细长灵活，尾巴像一道曲折的闪电。能在草丛间一闪而过。',
      look: { body: 'quad', c1: '#f2c832', c2: '#fff1a0', c3: '#6a3fc4', ears: 'point', tail: 'bolt', horn: 0, wings: 'none', pattern: 'stripes', eyes: 'sharp', aura: 'spark', scale: 1.0 } },
    { id: 'bolt_1c', name: '霆闪皇', el: ['bolt'], base: { hp: 75, atk: 65, def: 70, spa: 110, spd: 80, spe: 120 },
      learn: [[1, 'bolt_arc'], [1, 'bolt_chain'], [34, 'bolt_cloud'], [38, 'bolt_magnet'], [42, 'bolt_storm'], [48, 'bolt_wrath'], [54, 'c_rest']],
      evo: null, rate: 190, expY: 175,
      desc: '披着紫金色的雷鬃，奔跑时身后拉出长长的光痕。据说它能预知落雷的位置。',
      look: { body: 'quad', c1: '#e9b928', c2: '#8a52e0', c3: '#fff7b0', ears: 'long', tail: 'bolt', horn: 1, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'spark', scale: 1.3 } },

    // ---- uncommon line: 云雀 bird-like ----
    { id: 'bolt_2a', name: '雷羽雏', el: ['bolt'], base: { hp: 55, atk: 60, def: 50, spa: 40, spd: 45, spe: 60 },
      learn: [[1, 'c_scratch'], [1, 'bolt_dash'], [6, 'c_quick'], [10, 'bolt_fang'], [14, 'c_focus'], [18, 'bolt_static']],
      evo: { to: 'bolt_2b', lv: 20 }, rate: 120, expY: 75,
      desc: '羽毛尖端带着淡紫的电光，刚学会飞，常常撞到云朵上。',
      look: { body: 'bird', c1: '#fbe38a', c2: '#a98af0', c3: '#4b2a9a', ears: 'none', tail: 'short', horn: 0, wings: 'small', pattern: 'belly', eyes: 'dot', aura: 'spark', scale: 0.85 } },
    { id: 'bolt_2b', name: '雷羽鹰', el: ['bolt'], base: { hp: 70, atk: 85, def: 65, spa: 55, spd: 60, spe: 80 },
      learn: [[1, 'bolt_fang'], [1, 'bolt_dash'], [20, 'bolt_quake'], [24, 'c_slam'], [28, 'bolt_cloud'], [32, 'bolt_arc'], [36, 'c_guardbreak']],
      evo: { to: 'bolt_2c', lv: 38 }, rate: 120, expY: 115,
      desc: '翅膀一振便有雷声滚过。喜欢在积雨云边缘盘旋，寻找猎物。',
      look: { body: 'bird', c1: '#e8c030', c2: '#6b3fd0', c3: '#fff1a0', ears: 'point', tail: 'long', horn: 0, wings: 'big', pattern: 'stripes', eyes: 'sharp', aura: 'wind', scale: 1.15 } },
    { id: 'bolt_2c', name: '裂空雷鹰', el: ['bolt'], base: { hp: 85, atk: 115, def: 85, spa: 65, spd: 70, spe: 110 },
      learn: [[1, 'bolt_quake'], [1, 'bolt_cloud'], [38, 'bolt_hammer'], [42, 'bolt_magnet'], [46, 'bolt_storm'], [52, 'bolt_wrath']],
      evo: null, rate: 120, expY: 190,
      desc: '展开双翼足有云层那么宽，俯冲时天空会被劈开一道亮线。',
      look: { body: 'bird', c1: '#5a34b8', c2: '#f2c832', c3: '#fff7b0', ears: 'point', tail: 'bolt', horn: 2, wings: 'big', pattern: 'crystal', eyes: 'sharp', aura: 'spark', scale: 1.5 } },

    // ---- rare line: 磁甲 steel-grey tanky biped ----
    { id: 'bolt_3a', name: '磁铛兽', el: ['bolt'], base: { hp: 60, atk: 65, def: 80, spa: 50, spd: 55, spe: 40 },
      learn: [[1, 'c_tackle'], [1, 'c_harden'], [8, 'bolt_static'], [13, 'bolt_fang'], [18, 'bolt_magnet'], [23, 'c_guardbreak'], [27, 'bolt_quake']],
      evo: { to: 'bolt_3b', lv: 30 }, rate: 60, expY: 120,
      desc: '钢灰色的外壳带着磁性，走过的地方会吸起小铁屑，叮叮当当响个不停。',
      look: { body: 'biped', c1: '#8a96a8', c2: '#c9d2de', c3: '#f2c832', ears: 'round', tail: 'short', horn: 0, wings: 'none', pattern: 'spots', eyes: 'sleepy', aura: 'dust', scale: 1.05 } },
    { id: 'bolt_3b', name: '磁岳巨像', el: ['bolt'], base: { hp: 85, atk: 100, def: 120, spa: 60, spd: 85, spe: 70 },
      learn: [[1, 'bolt_quake'], [1, 'bolt_magnet'], [30, 'bolt_hammer'], [34, 'c_harden'], [38, 'bolt_siphon'], [44, 'bolt_storm'], [50, 'c_rest']],
      evo: null, rate: 60, expY: 200,
      desc: '浑身是厚重的磁钢铠甲，胸口的线圈嗡嗡运转。一拳落下便是一声闷雷。',
      look: { body: 'biped', c1: '#6e7b8e', c2: '#aab6c6', c3: '#f6d43a', ears: 'none', tail: 'none', horn: 2, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'spark', scale: 1.5 } },

    // ---- guardian of 霆云星 ----
    { id: 'bolt_4x', name: '雷穹龙', el: ['bolt', 'star'], base: { hp: 90, atk: 90, def: 95, spa: 125, spd: 100, spe: 100 },
      learn: [[1, 'bolt_arc'], [1, 'bolt_cloud'], [10, 'bolt_chain'], [20, 'bolt_charge'], [30, 'bolt_siphon'], [40, 'bolt_storm'], [50, 'bolt_hammer'], [60, 'bolt_wrath'], [70, 'c_rest']],
      evo: null, rate: 20, expY: 250,
      desc: '霆云星的守护者，长长的身躯盘绕在最厚的雷云之间。每一次呼吸，整片天空都跟着闪烁。',
      look: { body: 'serpent', c1: '#4a2fa8', c2: '#f6d43a', c3: '#e8e4ff', ears: 'fin', tail: 'bolt', horn: 3, wings: 'fin', pattern: 'crystal', eyes: 'sharp', aura: 'star', scale: 1.6 } },
  ]);
})();
