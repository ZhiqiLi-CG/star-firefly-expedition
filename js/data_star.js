// 星渊 (nebula) data: common moves, star-element moves, and the 9 star species.
(function () {
  const G = window.G;

  G.addMoves([
    // ---- common moves (neutral "基础" moves, filed under el 'star') ----
    { id: 'c_tackle', name: LL('撞击', 'Bump'), el: 'plain', cat: 'phys', pow: 40, acc: 100, pp: 35, desc: LL('用身体撞向对手。', 'Throws its whole body at the foe.'), fx: [] },
    { id: 'c_scratch', name: LL('抓挠', 'Claw Swipe'), el: 'plain', cat: 'phys', pow: 40, acc: 100, pp: 35, desc: LL('用爪子抓向对手。', 'Swipes at the foe with its claws.'), fx: [] },
    { id: 'c_quick', name: LL('疾闪', 'Flicker Hit'), el: 'plain', cat: 'phys', pow: 40, acc: 100, pp: 30, pri: 1, desc: LL('快得让对手来不及反应，必定先出手。', 'Too quick for the foe to react. Always goes first.'), fx: [] },
    { id: 'c_growl', name: LL('低吼', 'Low Snarl'), el: 'plain', cat: 'stat', pow: 0, acc: 100, pp: 40, desc: LL('发出低沉的吼声，降低对手的攻击。', 'Lets out a deep growl that lowers the foe\'s Attack.'), fx: [{ k: 'stage', stat: 'atk', n: -1, to: 'foe' }] },
    { id: 'c_harden', name: LL('硬化', 'Brace'), el: 'plain', cat: 'stat', pow: 0, acc: 0, pp: 30, desc: LL('绷紧身体，提高自己的防御。', 'Tenses its body to raise its own Defense.'), fx: [{ k: 'stage', stat: 'def', n: 1, to: 'self' }] },
    { id: 'c_focus', name: LL('凝神', 'Gather Focus'), el: 'plain', cat: 'stat', pow: 0, acc: 0, pp: 30, desc: LL('集中精神，提高自己的特攻。', 'Gathers its thoughts to raise its own Spirit.'), fx: [{ k: 'stage', stat: 'spa', n: 1, to: 'self' }] },
    { id: 'c_slam', name: LL('猛撞', 'Heavy Crash'), el: 'plain', cat: 'phys', pow: 80, acc: 85, pp: 15, desc: LL('全力冲撞对手，威力很大但不一定命中。', 'Charges the foe at full force. Very strong, but it may miss.'), fx: [] },
    { id: 'c_rest', name: LL('小憩', 'Catnap'), el: 'plain', cat: 'stat', pow: 0, acc: 0, pp: 10, desc: LL('稍作休息，恢复一半体力。', 'Takes a short rest and recovers half its HP.'), fx: [{ k: 'heal', pct: 50 }] },
    { id: 'c_glare', name: LL('瞪视', 'Stare Down'), el: 'plain', cat: 'stat', pow: 0, acc: 100, pp: 30, desc: LL('用锐利的目光盯住对手，降低其速度。', 'Fixes the foe with a sharp stare that lowers its Speed.'), fx: [{ k: 'stage', stat: 'spe', n: -1, to: 'foe' }] },
    { id: 'c_guardbreak', name: LL('破防', 'Open Guard'), el: 'plain', cat: 'stat', pow: 0, acc: 100, pp: 30, desc: LL('找出破绽，降低对手的防御。', 'Finds an opening and lowers the foe\'s Defense.'), fx: [{ k: 'stage', stat: 'def', n: -1, to: 'foe' }] },

    // ---- star moves ----
    { id: 'star_glimmer', name: LL('微光闪烁', 'Glimmer'), el: 'star', cat: 'spec', pow: 40, acc: 100, pp: 30, desc: LL('放出一束柔和的星光。', 'Sends out a beam of soft starlight.'), fx: [] },
    { id: 'star_dust', name: LL('星尘飞散', 'Stardust Toss'), el: 'star', cat: 'spec', pow: 55, acc: 100, pp: 25, desc: LL('撒出闪亮的宇宙尘埃，可能迷住对手，降低其速度。', 'Scatters glittering cosmic dust that may dazzle the foe and lower its Speed.'), fx: [{ k: 'stage', stat: 'spe', n: -1, to: 'foe', ch: 30 }] },
    { id: 'star_shower', name: LL('流光连射', 'Streaming Lights'), el: 'star', cat: 'phys', pow: 27, acc: 95, pp: 15, desc: LL('连续射出 2 到 5 道细小流光。', 'Fires 2 to 5 thin streams of light in a row.'), fx: [{ k: 'multi', min: 2, max: 5 }] },
    { id: 'star_comet', name: LL('彗尾横扫', 'Comet Sweep'), el: 'star', cat: 'phys', pow: 75, acc: 100, pp: 20, desc: LL('拖着长长的尾焰横扫，可能让对手畏缩。', 'Sweeps past with a long blazing tail. May make the foe flinch.'), fx: [{ k: 'flinch', ch: 20 }] },
    { id: 'star_meteor', name: LL('陨星冲击', 'Meteor Crash'), el: 'star', cat: 'phys', pow: 90, acc: 90, pp: 15, desc: LL('像陨星般砸下，容易打出会心一击。', 'Comes down like a meteorite. Lands critical hits easily.'), fx: [{ k: 'crit' }] },
    { id: 'star_siphon', name: LL('汲星', 'Star Siphon'), el: 'star', cat: 'spec', pow: 60, acc: 100, pp: 20, desc: LL('吸取对手的星能，恢复造成伤害一半的体力。', 'Draws out the foe\'s star energy and recovers half the damage dealt as HP.'), fx: [{ k: 'drain', pct: 50 }] },
    { id: 'star_pulse', name: LL('脉冲星波', 'Pulsar Wave'), el: 'star', cat: 'spec', pow: 70, acc: 100, pp: 20, desc: LL('发出规律的脉冲波，可能使对手麻痹。', 'Sends out steady pulsing waves that may paralyze the foe.'), fx: [{ k: 'status', s: 'para', ch: 20 }] },
    { id: 'star_nebula', name: LL('星云吐息', 'Nebula Breath'), el: 'star', cat: 'spec', pow: 80, acc: 100, pp: 15, desc: LL('吐出绚烂的星云，可能降低对手的特防。', 'Breathes out a brilliant nebula that may lower the foe\'s Ward.'), fx: [{ k: 'stage', stat: 'spd', n: -1, to: 'foe', ch: 30 }] },
    { id: 'star_orbit', name: LL('轨道飞击', 'Orbit Strike'), el: 'star', cat: 'phys', pow: 65, acc: 100, pp: 20, pri: 1, desc: LL('沿着轨道高速掠过，必定先出手。', 'Skims past at high speed along an orbit. Always goes first.'), fx: [] },
    { id: 'star_flare', name: LL('耀斑爆发', 'Flare Burst'), el: 'star', cat: 'spec', pow: 95, acc: 95, pp: 10, desc: LL('释放炽亮的耀斑，可能灼伤对手。', 'Releases a white-hot flare that may burn the foe.'), fx: [{ k: 'status', s: 'burn', ch: 15 }] },
    { id: 'star_gravity', name: LL('引力坍缩', 'Collapse'), el: 'star', cat: 'spec', pow: 110, acc: 85, pp: 5, desc: LL('把周围的空间压向对手，之后自己的速度会下降。', 'Presses the space around it onto the foe. Lowers its own Speed afterward.'), fx: [{ k: 'stage', stat: 'spe', n: -1, to: 'self' }] },
    { id: 'star_nova', name: LL('超新星', 'Supernova'), el: 'star', cat: 'spec', pow: 130, acc: 80, pp: 5, desc: LL('倾尽全部星能引发大爆炸，自己也会受到反冲。', 'Spends all its star energy on one great explosion. The recoil hurts it too.'), fx: [{ k: 'recoil', pct: 25 }] },
    { id: 'star_void', name: LL('虚空低语', 'Void Whisper'), el: 'star', cat: 'stat', pow: 0, acc: 65, pp: 10, desc: LL('在对手耳边低语，让它沉沉睡去。', 'Whispers in the foe\'s ear until it falls fast asleep.'), fx: [{ k: 'status', s: 'sleep', to: 'foe' }] },
    { id: 'star_veil', name: LL('星幕', 'Star Veil'), el: 'star', cat: 'stat', pow: 0, acc: 0, pp: 20, desc: LL('披上一层星光帷幕，大幅提高自己的特防。', 'Draws on a curtain of starlight that sharply raises its own Ward.'), fx: [{ k: 'stage', stat: 'spd', n: 2, to: 'self' }] },
    { id: 'star_warp', name: LL('曲速跃迁', 'Warp Leap'), el: 'star', cat: 'stat', pow: 0, acc: 0, pp: 20, desc: LL('扭曲空间加速，大幅提高自己的速度。', 'Bends space to pick up pace, sharply raising its own Speed.'), fx: [{ k: 'stage', stat: 'spe', n: 2, to: 'self' }] },
  ]);

  G.addSpecies([
    // ---- line 1: 星斑守宫 -> 星扇蜥 -> 银汉龙 (common; gecko -> frilled runner -> gliding lizard-dragon) ----
    {
      id: 'star_1a', name: LL('星斑守宫', 'Glintoe'), el: ['star'],
      base: { hp: 50, atk: 45, def: 45, spa: 60, spd: 50, spe: 55 },
      learn: [[1, 'c_tackle'], [1, 'star_glimmer'], [5, 'c_focus'], [8, 'star_dust'], [11, 'c_quick'], [14, 'star_shower'], [17, 'star_siphon'], [20, 'c_harden']],
      evo: { to: 'star_1b', lv: 16 }, rate: 190, expY: 62,
      desc: LL('夜空色的小守宫，身上点缀着金色星点，背上冒出一颗颗晶刺芽。夜里它会贴在舱壁上发光。', 'A small gecko the color of the night sky, dotted with gold stars, with crystal buds sprouting along its back. At night it clings to the ship\'s walls and glows.'),
      look: { body: 'blob', c1: '#9a86e8', c2: '#c9bdf7', c3: '#ffe27a', ears: 'none', tail: 'none', horn: 0, wings: 'none', pattern: 'spots', eyes: 'big', aura: 'dust', scale: 1 },
    },
    {
      id: 'star_1b', name: LL('星扇蜥', 'Glintfan'), el: ['star'],
      base: { hp: 68, atk: 58, def: 60, spa: 80, spd: 66, spe: 73 },
      learn: [[1, 'star_glimmer'], [1, 'c_focus'], [10, 'star_dust'], [14, 'star_shower'], [16, 'star_comet'], [20, 'star_siphon'], [24, 'star_pulse'], [28, 'c_rest'], [32, 'star_nebula'], [36, 'star_orbit']],
      evo: { to: 'star_1c', lv: 34 }, rate: 190, expY: 118,
      desc: LL('学会了用后腿飞奔，头后竖起一面水晶扇冠。扇冠张开时，会把星光折成细碎的彩点。', 'It has learned to sprint on its hind legs, and a crystal fan now stands behind its head. When the fan opens, it breaks starlight into tiny flecks of color.'),
      look: { body: 'quad', c1: '#6f5fd0', c2: '#b7a8f2', c3: '#ffe27a', ears: 'point', tail: 'long', horn: 1, wings: 'none', pattern: 'spots', eyes: 'big', aura: 'dust', scale: 1 },
    },
    {
      id: 'star_1c', name: LL('银汉龙', 'Glintwyrm'), el: ['star'],
      base: { hp: 85, atk: 72, def: 78, spa: 105, spd: 85, spe: 95 },
      learn: [[1, 'star_nebula'], [1, 'star_comet'], [16, 'star_pulse'], [24, 'star_siphon'], [30, 'star_orbit'], [34, 'star_veil'], [38, 'star_flare'], [42, 'star_meteor'], [48, 'star_gravity'], [55, 'star_nova']],
      evo: null, rate: 190, expY: 190,
      desc: LL('昂然直立的紫色星龙，头顶一圈乳白翎冠，蓝色扇翼上缀满金星，尾尖是一枚乳白矛刃。传说它每夜都绕星渊巡游一圈。', 'An upright violet star dragon with a milk-white plume around its crown. Gold stars cover its blue fan wings, and its tail ends in a milk-white spearhead. They say it circles the Star Abyss once every night.'),
      look: { body: 'serpent', c1: '#c9d3ee', c2: '#5a4fb8', c3: '#ffd95a', ears: 'fin', tail: 'long', horn: 2, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'star', scale: 1 },
    },

    // ---- line 2: 小星蝌 -> 星角鲸 -> 寰宇鲸 (uncommon; star tadpole -> narwhal calf -> constellation whale) ----
    {
      id: 'star_2a', name: LL('小星蝌', 'Tadstar'), el: ['star'],
      base: { hp: 55, atk: 62, def: 50, spa: 52, spd: 48, spe: 53 },
      learn: [[1, 'c_tackle'], [1, 'c_growl'], [6, 'star_glimmer'], [9, 'c_harden'], [13, 'c_quick'], [17, 'star_comet'], [21, 'c_glare'], [25, 'star_orbit']],
      evo: { to: 'star_2b', lv: 20 }, rate: 120, expY: 95,
      desc: LL('在星云里漂游的小蝌蚪，额前顶着一颗水晶芽。追着流星玩耍，叫声像清脆的风铃。', 'A little tadpole that drifts through nebulae with a crystal bud on its brow. It plays at chasing meteors, and its call is as clear as a wind chime.'),
      look: { body: 'fish', c1: '#7c8de8', c2: '#dfe6ff', c3: '#8affea', ears: 'fin', tail: 'fin', horn: 0, wings: 'fin', pattern: 'belly', eyes: 'sleepy', aura: 'bubble', scale: 1 },
    },
    {
      id: 'star_2b', name: LL('星角鲸', 'Narstar'), el: ['star'],
      base: { hp: 75, atk: 85, def: 68, spa: 66, spd: 64, spe: 66 },
      learn: [[1, 'star_comet'], [1, 'c_harden'], [14, 'star_shower'], [20, 'star_meteor'], [24, 'c_guardbreak'], [28, 'star_pulse'], [32, 'c_slam'], [36, 'star_warp'], [40, 'c_rest']],
      evo: { to: 'star_2c', lv: 38 }, rate: 120, expY: 150,
      desc: LL('独角幼鲸，额前的水晶芽长成了笔直长角。身上的金星还零零散散，没有连成星座。', 'A young one-horned whale. The crystal bud on its brow has grown into a long, straight horn. The gold stars on its body are still scattered, not yet joined into constellations.'),
      look: { body: 'fish', c1: '#4e5bc4', c2: '#c2ccff', c3: '#ffe27a', ears: 'fin', tail: 'fin', horn: 0, wings: 'fin', pattern: 'spots', eyes: 'sharp', aura: 'star', scale: 1 },
    },
    {
      id: 'star_2c', name: LL('寰宇鲸', 'Narcosmos'), el: ['star'],
      base: { hp: 92, atk: 94, def: 90, spa: 108, spd: 88, spe: 80 },
      learn: [[1, 'star_meteor'], [1, 'star_comet'], [24, 'star_warp'], [32, 'star_flare'], [38, 'c_slam'], [42, 'star_void'], [46, 'star_gravity'], [50, 'star_nova'], [56, 'c_rest']],
      evo: null, rate: 120, expY: 220,
      desc: LL('身侧的金星终于连成星座，水晶长角如一柄长矛。据说迷路的飞船会循着它的歌声回家。', 'The gold stars along its sides have joined into constellations at last, and its crystal horn is as long as a lance. Lost ships are said to follow its song home.'),
      look: { body: 'fish', c1: '#2d2f7a', c2: '#a9b5ff', c3: '#ffd95a', ears: 'fin', tail: 'fin', horn: 1, wings: 'big', pattern: 'crystal', eyes: 'sharp', aura: 'star', scale: 1 },
    },

    // ---- line 3: 暗隙水母 -> 虚渊使 (rare; night-sky jellyfish -> veiled medusa) ----
    {
      id: 'star_3a', name: LL('暗隙水母', 'Gloambell'), el: ['star'],
      base: { hp: 58, atk: 55, def: 60, spa: 72, spd: 65, spe: 40 },
      learn: [[1, 'c_tackle'], [1, 'star_glimmer'], [8, 'c_glare'], [12, 'star_void'], [16, 'star_dust'], [20, 'star_siphon'], [24, 'c_focus'], [28, 'star_veil'], [32, 'star_gravity']],
      evo: { to: 'star_3b', lv: 30 }, rate: 60, expY: 130,
      desc: LL('夜空色的小水母，伞缘亮着一圈青光，暗色面罩里只露出一双金眼。远看就像星空裂开的一道缝。', 'A small jellyfish the color of the night sky, with a ring of teal light around its bell. Only two gold eyes show in its dark mask. From far away it looks like a crack in the stars.'),
      look: { body: 'orb', c1: '#2a1f55', c2: '#7d5fe0', c3: '#e8d6ff', ears: 'antenna', tail: 'none', horn: 0, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'dust', scale: 1 },
    },
    {
      id: 'star_3b', name: LL('虚渊使', 'Gloamherald'), el: ['star'],
      base: { hp: 92, atk: 70, def: 100, spa: 112, spd: 105, spe: 62 },
      learn: [[1, 'star_gravity'], [1, 'star_void'], [20, 'star_nebula'], [26, 'star_veil'], [30, 'star_pulse'], [34, 'star_flare'], [38, 'c_guardbreak'], [42, 'star_siphon'], [48, 'star_nova']],
      evo: null, rate: 60, expY: 210,
      desc: LL('披着星幕斗篷的高大水母，脸藏在兜帽深处。它能让一小片空间悄悄弯折。', 'A tall jellyfish cloaked in a veil of stars, its face hidden deep in the hood. It can quietly bend a small patch of space.'),
      look: { body: 'biped', c1: '#38307a', c2: '#a58cf0', c3: '#f4e6a0', ears: 'long', tail: 'short', horn: 3, wings: 'small', pattern: 'stripes', eyes: 'sharp', aura: 'star', scale: 1 },
    },

    // ---- guardian ----
    {
      id: 'star_4x', name: LL('星渊之冠', 'Diademoth'), el: ['star', 'bolt'],
      base: { hp: 110, atk: 100, def: 105, spa: 125, spd: 110, spe: 90 },
      learn: [[1, 'star_nebula'], [1, 'star_meteor'], [10, 'star_pulse'], [20, 'star_orbit'], [30, 'star_veil'], [40, 'star_flare'], [50, 'star_gravity'], [60, 'star_nova'], [70, 'star_warp'], [80, 'star_void']],
      evo: null, rate: 20, expY: 250,
      desc: LL('星渊深处的古老守护者，头戴金冠的巨蛾。层层翅膀上的金色眼斑一睁开，雷光便沿翅脉奔走。', 'The ancient guardian of the depths of the Star Abyss, a giant moth in a gold crown. When the gold eyespots on its many wings open, lightning runs along the veins.'),
      look: { body: 'bird', c1: '#e9e2ff', c2: '#4b3aa8', c3: '#ffcf4a', ears: 'point', tail: 'long', horn: 3, wings: 'big', pattern: 'crystal', eyes: 'sharp', aura: 'star', scale: 1 },
    },
  ]);
})();
