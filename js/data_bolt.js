// 雷系 (bolt) data: moves + 9 species. Planet: 霆云星.
(function () {
  G.addMoves([
    { id: 'bolt_spark', name: LL('电火花', 'Stray Sparks'), el: 'bolt', cat: 'spec', pow: 40, acc: 100, pp: 30, desc: LL('放出细小的电火花，偶尔令对手麻痹。', 'Lets loose a few tiny sparks. Now and then they paralyze the target.'), fx: [{ k: 'status', s: 'para', ch: 10 }] },
    { id: 'bolt_static', name: LL('静电场', 'Prickle Field'), el: 'bolt', cat: 'stat', pow: 0, acc: 90, pp: 20, desc: LL('布下静电，让对手全身发麻。', 'Lays down a field of static that numbs the target from head to toe.'), fx: [{ k: 'status', s: 'para', ch: 100 }] },
    { id: 'bolt_dash', name: LL('雷驰', 'Boltstride'), el: 'bolt', cat: 'phys', pow: 40, acc: 100, pp: 30, pri: 1, desc: LL('裹着电光抢先冲向对手。', 'Wrapped in lightning, it reaches the target first.'), fx: [] },
    { id: 'bolt_charge', name: LL('蓄电', 'Amp'), el: 'bolt', cat: 'stat', pow: 0, acc: 0, pp: 20, desc: LL('积蓄电力，提升特攻与特防。', 'Builds up a charge, raising its own Spirit and Ward.'), fx: [{ k: 'stage', stat: 'spa', n: 1, to: 'self' }, { k: 'stage', stat: 'spd', n: 1, to: 'self' }] },
    { id: 'bolt_arc', name: LL('电弧斩', 'Arc Cutter'), el: 'bolt', cat: 'spec', pow: 65, acc: 100, pp: 20, desc: LL('甩出弯曲的电弧，容易打中要害。', 'Whips out a curving arc of current. Lands critical hits easily.'), fx: [{ k: 'crit' }] },
    { id: 'bolt_fang', name: LL('雷牙', 'Livewire Bite'), el: 'bolt', cat: 'phys', pow: 65, acc: 100, pp: 15, desc: LL('带电的利齿咬住对手，可能令其麻痹。', 'Bites the target with electrified fangs. May paralyze it.'), fx: [{ k: 'status', s: 'para', ch: 20 }] },
    { id: 'bolt_cloud', name: LL('疾云', 'Racing Cloud'), el: 'bolt', cat: 'stat', pow: 0, acc: 0, pp: 20, desc: LL('乘着风暴云加速，大幅提升速度。', 'Rides a storm cloud to gather pace, sharply raising its own Speed.'), fx: [{ k: 'stage', stat: 'spe', n: 2, to: 'self' }] },
    { id: 'bolt_chain', name: LL('连环闪', 'Chain Flashes'), el: 'bolt', cat: 'spec', pow: 25, acc: 90, pp: 20, desc: LL('连续闪出数道电光。', 'Fires off several flashes of lightning in a row.'), fx: [{ k: 'multi', min: 2, max: 5 }] },
    { id: 'bolt_magnet', name: LL('磁场干扰', 'Field Scramble'), el: 'bolt', cat: 'stat', pow: 0, acc: 95, pp: 15, desc: LL('扰乱磁场，降低对手的防御与速度。', 'Scrambles the magnetic field, lowering the target\'s Defense and Speed.'), fx: [{ k: 'stage', stat: 'def', n: -1, to: 'foe' }, { k: 'stage', stat: 'spe', n: -1, to: 'foe' }] },
    { id: 'bolt_storm', name: LL('雷暴云', 'Stormhead'), el: 'bolt', cat: 'spec', pow: 110, acc: 70, pp: 10, desc: LL('召唤雷云轰击全场，常令对手麻痹。', 'Calls up a thundercloud that pounds the whole field. Often paralyzes the target.'), fx: [{ k: 'status', s: 'para', ch: 30 }] },
    { id: 'bolt_hammer', name: LL('轰雷锤', 'Boomhammer'), el: 'bolt', cat: 'phys', pow: 100, acc: 85, pp: 10, desc: LL('以雷霆灌注全身猛力砸下，自己也会受伤。', 'Fills its whole body with thunder and slams down hard. It gets hurt too.'), fx: [{ k: 'recoil', pct: 25 }] },
    { id: 'bolt_siphon', name: LL('吸电', 'Current Siphon'), el: 'bolt', cat: 'spec', pow: 50, acc: 100, pp: 15, desc: LL('吸取对手的电能，恢复自己的体力。', 'Draws off the target\'s electricity to restore its own HP.'), fx: [{ k: 'drain', pct: 50 }] },
    { id: 'bolt_wrath', name: LL('万钧雷霆', 'Heaven\'s Weight'), el: 'bolt', cat: 'spec', pow: 120, acc: 80, pp: 5, desc: LL('天空降下巨雷，威力惊人，可能使对手畏缩。', 'A colossal bolt falls from the sky. Tremendous power, and it may make the target flinch.'), fx: [{ k: 'flinch', ch: 20 }] },
    { id: 'bolt_quake', name: LL('震颤电波', 'Tremor Pulse'), el: 'bolt', cat: 'phys', pow: 75, acc: 100, pp: 15, desc: LL('电波贯穿身体，震得对手无法动弹。', 'Sends a pulse clean through the target, shaking it until it can barely move. May cause flinching.'), fx: [{ k: 'flinch', ch: 30 }] },
  ]);

  G.addSpecies([
    // ---- common line: 雷针仔 → 擎针蜥 → 霆针龙皇, lightning-rod-tailed lizard ----
    { id: 'bolt_1a', name: LL('雷针仔', 'Pylet'), el: ['bolt'], base: { hp: 45, atk: 40, def: 40, spa: 55, spd: 45, spe: 65 },
      learn: [[1, 'c_tackle'], [1, 'bolt_spark'], [5, 'c_growl'], [8, 'bolt_dash'], [11, 'bolt_static'], [14, 'bolt_charge']],
      evo: { to: 'bolt_1b', lv: 16 }, rate: 190, expY: 55,
      desc: LL('深蓝色的小蜥蜴，环纹尾巴尖上竖着一根黄色电针。打雷天它总是第一个跑出来。', 'A little deep-blue lizard with a yellow needle standing up from the tip of its ringed tail. When a storm rolls in, it is always the first one outside.'),
      look: { body: 'blob', c1: '#f6d43a', c2: '#fff1a0', c3: '#7a4bd6', ears: 'antenna', tail: 'bolt', horn: 0, wings: 'none', pattern: 'belly', eyes: 'big', aura: 'spark', scale: 1 } },
    { id: 'bolt_1b', name: LL('擎针蜥', 'Pylizard'), el: ['bolt'], base: { hp: 60, atk: 55, def: 55, spa: 85, spd: 65, spe: 95 },
      learn: [[1, 'bolt_spark'], [1, 'bolt_dash'], [16, 'bolt_arc'], [20, 'bolt_charge'], [24, 'bolt_chain'], [28, 'c_guardbreak'], [32, 'bolt_siphon']],
      evo: { to: 'bolt_1c', lv: 34 }, rate: 190, expY: 105,
      desc: LL('学会了直立行走，环纹长尾高高举过头顶，像一根避雷针。雷雨天大家都爱躲在它身边。', 'It has learned to walk upright, its long ringed tail held high overhead like a lightning rod. In a storm, everyone likes to shelter beside it.'),
      look: { body: 'quad', c1: '#f2c832', c2: '#fff1a0', c3: '#6a3fc4', ears: 'point', tail: 'bolt', horn: 0, wings: 'none', pattern: 'stripes', eyes: 'sharp', aura: 'spark', scale: 1 } },
    { id: 'bolt_1c', name: LL('霆针龙皇', 'Pylondrake'), el: ['bolt'], base: { hp: 75, atk: 65, def: 70, spa: 104, spd: 78, spe: 104 },
      learn: [[1, 'bolt_arc'], [1, 'bolt_chain'], [34, 'bolt_cloud'], [38, 'bolt_magnet'], [42, 'bolt_storm'], [48, 'bolt_wrath'], [54, 'c_rest']],
      evo: null, rate: 190, expY: 175,
      desc: LL('它昂然立起时，金色鬃领张开，巨大的针尾引下天雷。据说它能预知落雷的位置。', 'When it rears to its full height, its golden ruff spreads wide and its huge tail needle calls down the lightning. They say it knows where each bolt will land.'),
      look: { body: 'quad', c1: '#e9b928', c2: '#8a52e0', c3: '#fff7b0', ears: 'long', tail: 'bolt', horn: 1, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'spark', scale: 1 } },

    // ---- uncommon line: 噼啪鳗 → 冠霆鳗 → 环霆鳗龙, floating spark eel ----
    { id: 'bolt_2a', name: LL('噼啪鳗', 'Crackleel'), el: ['bolt'], base: { hp: 55, atk: 60, def: 50, spa: 40, spd: 45, spe: 60 },
      learn: [[1, 'c_scratch'], [1, 'bolt_dash'], [6, 'c_quick'], [10, 'bolt_fang'], [14, 'c_focus'], [18, 'bolt_static']],
      evo: { to: 'bolt_2b', lv: 20 }, rate: 120, expY: 75,
      desc: LL('在空中游来游去的琥珀色小鳗，紫色背鳍沿着脊背一路起伏，吻端翘着两根黄色电须。打喷嚏时须尖会噼啪冒电花。', 'A small amber eel that swims through the air, a purple fin rippling down its back and two yellow feelers curling up from its snout. When it sneezes, the tips crackle with sparks.'),
      look: { body: 'bird', c1: '#fbe38a', c2: '#a98af0', c3: '#4b2a9a', ears: 'none', tail: 'short', horn: 0, wings: 'small', pattern: 'belly', eyes: 'dot', aura: 'spark', scale: 1 } },
    { id: 'bolt_2b', name: LL('冠霆鳗', 'Cresteel'), el: ['bolt'], base: { hp: 70, atk: 85, def: 65, spa: 55, spd: 60, spe: 80 },
      learn: [[1, 'bolt_fang'], [1, 'bolt_dash'], [20, 'bolt_quake'], [24, 'c_slam'], [28, 'bolt_cloud'], [32, 'bolt_arc'], [36, 'c_guardbreak']],
      evo: { to: 'bolt_2c', lv: 38 }, rate: 120, expY: 115,
      desc: LL('长身弯成优雅的弧，头顶竖起一圈紫色鳍冠。鳍冠一抖，周围便噼啪闪起电光。', 'Its long body bends in a graceful arc, and a crown of purple fins stands up on its head. One shake of that crown and the air around it snaps with light.'),
      look: { body: 'bird', c1: '#e8c030', c2: '#6b3fd0', c3: '#fff1a0', ears: 'point', tail: 'long', horn: 0, wings: 'big', pattern: 'stripes', eyes: 'sharp', aura: 'wind', scale: 1 } },
    { id: 'bolt_2c', name: LL('环霆鳗龙', 'Ouroboreel'), el: ['bolt'], base: { hp: 85, atk: 115, def: 85, spa: 65, spd: 70, spe: 110 },
      learn: [[1, 'bolt_quake'], [1, 'bolt_cloud'], [38, 'bolt_hammer'], [42, 'bolt_magnet'], [46, 'bolt_storm'], [52, 'bolt_wrath']],
      evo: null, rate: 120, expY: 190,
      desc: LL('身躯首尾相衔，盘成一轮浮空的雷环，头顶三道闪电冠。缎带般的鳍一扬，便是一声惊雷。', 'Its body closes head to tail into a floating ring of thunder, crowned with three forks of lightning. When its ribbon-like fins lift, the thunder claps.'),
      look: { body: 'bird', c1: '#5a34b8', c2: '#f2c832', c3: '#fff7b0', ears: 'point', tail: 'bolt', horn: 2, wings: 'big', pattern: 'crystal', eyes: 'sharp', aura: 'spark', scale: 1 } },

    // ---- rare line: 磁铛蜥 → 磁岳钢龙, steel-plated lizard brute ----
    { id: 'bolt_3a', name: LL('磁铛蜥', 'Jinglode'), el: ['bolt'], base: { hp: 60, atk: 65, def: 80, spa: 50, spd: 55, spe: 40 },
      learn: [[1, 'c_tackle'], [1, 'c_harden'], [8, 'bolt_static'], [13, 'bolt_fang'], [18, 'bolt_magnet'], [23, 'c_guardbreak'], [27, 'bolt_quake']],
      evo: { to: 'bolt_3b', lv: 30 }, rate: 60, expY: 120,
      desc: LL('六足的钢甲小蜥，头顶一对马蹄形磁角，角间总悬着一枚铁片。尾尖金铃一摇，叮当作响。', 'A small six-legged lizard in steel plate, with a pair of horseshoe-magnet horns and a scrap of iron always hanging between them. The gold bell on its tail jingles with every swish.'),
      look: { body: 'biped', c1: '#8a96a8', c2: '#c9d2de', c3: '#f2c832', ears: 'round', tail: 'short', horn: 0, wings: 'none', pattern: 'spots', eyes: 'sleepy', aura: 'dust', scale: 1 } },
    { id: 'bolt_3b', name: LL('磁岳钢龙', 'Grandlode'), el: ['bolt'], base: { hp: 85, atk: 106, def: 120, spa: 60, spd: 85, spe: 70 },
      learn: [[1, 'bolt_quake'], [1, 'bolt_magnet'], [30, 'bolt_hammer'], [34, 'c_harden'], [38, 'bolt_siphon'], [44, 'bolt_storm'], [50, 'c_rest']],
      evo: null, rate: 60, expY: 200,
      desc: LL('六足踏地的钢甲巨兽，肩生巨大的马蹄形磁冠，碎铁悬在两极之间。金铃尾锤一甩，便是一声闷雷。', 'A steel-clad giant on six legs, a huge horseshoe magnet rising from its shoulders with broken iron hovering between the poles. One swing of its gold bell-hammer tail and there is a low roll of thunder.'),
      look: { body: 'biped', c1: '#6e7b8e', c2: '#aab6c6', c3: '#f6d43a', ears: 'none', tail: 'none', horn: 2, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'spark', scale: 1 } },

    // ---- guardian of 霆云星 ----
    { id: 'bolt_4x', name: LL('雷穹鹿王', 'Stormhart'), el: ['bolt', 'star'], base: { hp: 90, atk: 90, def: 95, spa: 125, spd: 100, spe: 100 },
      learn: [[1, 'bolt_arc'], [1, 'bolt_cloud'], [10, 'bolt_chain'], [20, 'bolt_charge'], [30, 'bolt_siphon'], [40, 'bolt_storm'], [50, 'bolt_hammer'], [60, 'bolt_wrath'], [70, 'c_rest']],
      evo: null, rate: 20, expY: 250,
      desc: LL('霆云星的守护者，鹿角是分叉的闪电，蹄下踏着云团。它扬蹄长鸣时，整片天空跟着闪烁。', 'The Guardian of Volta. Its antlers are forked lightning and its hooves tread on cloud. When it rears and calls, the whole sky flickers along.'),
      look: { body: 'serpent', c1: '#4a2fa8', c2: '#f6d43a', c3: '#e8e4ff', ears: 'fin', tail: 'bolt', horn: 3, wings: 'fin', pattern: 'crystal', eyes: 'sharp', aura: 'star', scale: 1 } },
  ]);
})();
