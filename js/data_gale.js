// 风系 (gale) 数据：技能与星灵 —— 穹风星
(function () {
  const G = window.G;

  G.addMoves([
    { id: 'gale_breeze', name: LL('微风刃', 'Breeze Edge'), el: 'gale', cat: 'spec', pow: 40, acc: 100, pp: 35, pri: 0, desc: LL('吹出一道轻柔却锋利的风。', 'Sends out a breeze that is gentle and still sharp.'), fx: [] },
    { id: 'gale_gust', name: LL('旋风', 'Spinning Wind'), el: 'gale', cat: 'spec', pow: 60, acc: 100, pp: 25, pri: 0, desc: LL('卷起一阵急旋的气流冲击对手。', 'Whips up a quick spinning current and throws it at the foe.'), fx: [] },
    { id: 'gale_feather', name: LL('羽刃', 'Quill Edge'), el: 'gale', cat: 'phys', pow: 55, acc: 95, pp: 25, pri: 0, desc: LL('甩出坚硬的羽毛切割，容易击中要害。', 'Flings hard feathers that cut. Critical hits come easily.'), fx: [{ k: 'crit' }] },
    { id: 'gale_swift', name: LL('疾羽', 'Fleet Feather'), el: 'gale', cat: 'phys', pow: 40, acc: 100, pp: 30, pri: 1, desc: LL('快得看不见的一次掠击，必定先手。', 'A pass too quick to see. Always goes first.'), fx: [] },
    { id: 'gale_flurry', name: LL('连羽乱舞', 'Feather Frenzy'), el: 'gale', cat: 'phys', pow: 25, acc: 95, pp: 20, pri: 0, desc: LL('一口气连续拍出 2 到 5 下羽翼。', 'Beats its wings in one breath, hitting 2 to 5 times.'), fx: [{ k: 'multi', min: 2, max: 5 }] },
    { id: 'gale_whirl', name: LL('风旋', 'Dizzy Eddy'), el: 'gale', cat: 'spec', pow: 70, acc: 100, pp: 15, pri: 0, desc: LL('小小的旋涡晃得对手睁不开眼，有时让对手退缩。', 'A small eddy that keeps the foe from opening its eyes. Sometimes makes it flinch.'), fx: [{ k: 'flinch', ch: 30 }] },
    { id: 'gale_siphon', name: LL('汲风', 'Wind Siphon'), el: 'gale', cat: 'spec', pow: 50, acc: 100, pp: 15, pri: 0, desc: LL('吸收气流的能量，恢复一半造成的伤害。', 'Draws energy from the air and recovers half the damage dealt.'), fx: [{ k: 'drain', pct: 50 }] },
    { id: 'gale_dive', name: LL('俯冲', 'Stoop'), el: 'gale', cat: 'phys', pow: 80, acc: 90, pp: 15, pri: 0, desc: LL('从高空全速俯冲，自己也会受到一点冲击。', 'Dives from high up at full speed. The user takes a little of the impact too.'), fx: [{ k: 'recoil', pct: 15 }] },
    { id: 'gale_slash', name: LL('破空斩', 'Skysplitter'), el: 'gale', cat: 'phys', pow: 90, acc: 100, pp: 10, pri: 0, desc: LL('撕开空气的一击，要害命中率高。', 'A strike that tears the air open. High critical rate.'), fx: [{ k: 'crit' }] },
    { id: 'gale_cyclone', name: LL('龙卷风暴', 'Grand Cyclone'), el: 'gale', cat: 'spec', pow: 100, acc: 85, pp: 10, pri: 0, desc: LL('召唤巨大的龙卷，可能让对手无法行动。', 'Calls down a huge cyclone that may leave the foe unable to act.'), fx: [{ k: 'flinch', ch: 20 }] },
    { id: 'gale_sky', name: LL('天穹裁决', 'Sky\'s Verdict'), el: 'gale', cat: 'spec', pow: 120, acc: 80, pp: 5, pri: 0, desc: LL('倾尽整片天空的风力，之后自己的特攻会下降。', 'Spends the wind of the whole sky at once. The user\'s Spirit drops afterward.'), fx: [{ k: 'stage', stat: 'spa', n: -1, to: 'self' }] },
    { id: 'gale_tailwind', name: LL('顺风', 'Fair Wind'), el: 'gale', cat: 'stat', pow: 0, acc: 0, pp: 20, pri: 0, desc: LL('借着风势，大幅提升自己的速度。', 'Rides the wind to raise the user\'s Speed sharply.'), fx: [{ k: 'stage', stat: 'spe', n: 2, to: 'self' }] },
    { id: 'gale_cloudveil', name: LL('云幕', 'Cloud Curtain'), el: 'gale', cat: 'stat', pow: 0, acc: 0, pp: 20, pri: 0, desc: LL('披上厚厚的云，提升自己的防御和特防。', 'Wraps the user in thick cloud, raising its Defense and Ward.'), fx: [{ k: 'stage', stat: 'def', n: 1, to: 'self' }, { k: 'stage', stat: 'spd', n: 1, to: 'self' }] },
    { id: 'gale_lull', name: LL('安眠风', 'Slumber Breeze'), el: 'gale', cat: 'stat', pow: 0, acc: 60, pp: 10, pri: 0, desc: LL('送出温柔的风，让对手昏昏睡去。', 'Sends a soft wind that lulls the foe to sleep.'), fx: [{ k: 'status', s: 'sleep', to: 'foe' }] },
  ]);

  G.addSpecies([
    // ---- 常见线：絮絮虫 → 云絮蛾 → 穹云蛾王（云毛虫 → 天蛾） ----
    {
      id: 'gale_1a', name: LL('絮絮虫', 'Cumulet'), el: ['gale'], base: { hp: 48, atk: 40, def: 45, spa: 55, spd: 50, spe: 62 },
      learn: [[1, 'c_tackle'], [1, 'gale_breeze'], [5, 'c_growl'], [8, 'gale_swift'], [11, 'gale_gust'], [14, 'gale_tailwind'], [15, 'c_harden'], [16, 'c_glare']],
      evo: { to: 'gale_1b', lv: 16 }, rate: 190, expY: 52,
      desc: LL('天蓝色的小毛虫，背上顶着三朵小云团，身上一点金色日斑。风一吹它就会滚出好远。', 'A small sky-blue caterpillar with three tufts of cloud on its back and a few golden sunspots. One puff of wind and it rolls a long, long way.'),
      look: { body: 'blob', c1: '#f4fbff', c2: '#bfe9f5', c3: '#7fd3e0', ears: 'round', tail: 'short', horn: 0, wings: 'none', pattern: 'belly', eyes: 'big', aura: 'wind', scale: 1 },
    },
    {
      id: 'gale_1b', name: LL('云絮蛾', 'Cumuloth'), el: ['gale'], base: { hp: 62, atk: 55, def: 62, spa: 78, spd: 68, spe: 85 },
      learn: [[1, 'gale_breeze'], [1, 'gale_swift'], [10, 'gale_gust'], [16, 'gale_whirl'], [19, 'gale_tailwind'], [22, 'gale_siphon'], [26, 'c_focus'], [30, 'gale_cloudveil'], [33, 'c_rest']],
      evo: { to: 'gale_1c', lv: 34 }, rate: 190, expY: 120,
      desc: LL('破茧而出的小云蛾，翅缘像云朵一样蓬松卷曲。它喜欢贴着草尖低低滑翔。', 'A little cloud moth fresh from its cocoon, with wing edges as soft and curled as cloud. It likes to glide low, just over the tips of the grass.'),
      look: { body: 'quad', c1: '#eaf8ff', c2: '#9fdcf0', c3: '#ffd978', ears: 'long', tail: 'long', horn: 0, wings: 'small', pattern: 'belly', eyes: 'big', aura: 'wind', scale: 1 },
    },
    {
      id: 'gale_1c', name: LL('穹云蛾王', 'Cumulord'), el: ['gale'], base: { hp: 82, atk: 70, def: 84, spa: 105, spd: 88, spe: 106 },
      learn: [[1, 'gale_whirl'], [1, 'gale_gust'], [20, 'gale_siphon'], [26, 'gale_tailwind'], [30, 'gale_cloudveil'], [34, 'gale_cyclone'], [38, 'c_focus'], [42, 'gale_sky'], [46, 'c_rest']],
      evo: null, rate: 190, expY: 190,
      desc: LL('悬停在半空的巨大天蛾，后翅是两团云，颈间一圈云鬃。传说它飞过的地方，第二天总会放晴。', 'A giant hawkmoth that hovers in midair, its hindwings two banks of cloud, a ruff of cloud at its neck. They say that wherever it passes, the next day is clear.'),
      look: { body: 'bird', c1: '#f7fdff', c2: '#7fcbe8', c3: '#ffc94d', ears: 'point', tail: 'long', horn: 1, wings: 'big', pattern: 'belly', eyes: 'sharp', aura: 'wind', scale: 1 },
    },

    // ---- 少见线：翠翎雏 → 翠风隼 → 碧霄刃鹰（翠隼） ----
    {
      id: 'gale_2a', name: LL('翠翎雏', 'Jadechick'), el: ['gale'], base: { hp: 42, atk: 58, def: 38, spa: 40, spd: 42, spe: 85 },
      learn: [[1, 'c_scratch'], [1, 'gale_swift'], [6, 'c_quick'], [9, 'gale_feather'], [12, 'gale_flurry'], [16, 'c_growl'], [18, 'c_glare'], [19, 'gale_tailwind']],
      evo: { to: 'gale_2b', lv: 20 }, rate: 120, expY: 66,
      desc: LL('翠绿的雏隼，喙尖亮着一点薄荷色的光。还不太会飞，总蹲在风口练习张翅。', 'A jade-green falcon chick with a glint of mint at the tip of its beak. It can\'t really fly yet, so it sits in the wind gap and practices opening its wings.'),
      look: { body: 'bird', c1: '#d9fff0', c2: '#ffffff', c3: '#38c9a0', ears: 'none', tail: 'short', horn: 0, wings: 'small', pattern: 'spots', eyes: 'dot', aura: 'wind', scale: 1 },
    },
    {
      id: 'gale_2b', name: LL('翠风隼', 'Jadekite'), el: ['gale'], base: { hp: 58, atk: 85, def: 58, spa: 55, spd: 58, spe: 116 },
      learn: [[1, 'gale_feather'], [1, 'gale_swift'], [12, 'gale_flurry'], [20, 'gale_dive'], [24, 'c_focus'], [27, 'gale_tailwind'], [31, 'gale_slash'], [35, 'c_guardbreak'], [38, 'c_slam']],
      evo: { to: 'gale_2c', lv: 38 }, rate: 120, expY: 130,
      desc: LL('半张着翅膀一蹦一跳，发光的羽尖在风里划出细线。它正学着从高处俯冲。', 'It hops along with its wings half open, glowing feather tips drawing thin lines in the wind. It is learning to dive from high places.'),
      look: { body: 'bird', c1: '#a8f0d4', c2: '#eafff6', c3: '#1f9e86', ears: 'point', tail: 'long', horn: 0, wings: 'big', pattern: 'stripes', eyes: 'sharp', aura: 'wind', scale: 1 },
    },
    {
      id: 'gale_2c', name: LL('碧霄刃鹰', 'Jadesaber'), el: ['gale'], base: { hp: 72, atk: 118, def: 74, spa: 62, spd: 72, spe: 124 },
      learn: [[1, 'gale_slash'], [1, 'gale_dive'], [24, 'gale_flurry'], [30, 'gale_tailwind'], [36, 'c_focus'], [40, 'gale_cyclone'], [44, 'c_guardbreak'], [48, 'gale_sky'], [52, 'c_slam']],
      evo: null, rate: 120, expY: 200,
      desc: LL('翼尖如两柄碧色长刀，两条尾飘随风猎猎。它巡视时，连云层都会被划出一道缝。', 'Its wingtips are two long jade blades, and a pair of tail streamers snaps in the wind behind it. When it patrols, even the clouds are left with a cut in them.'),
      look: { body: 'bird', c1: '#5fe0b8', c2: '#e8fff5', c3: '#ffe27a', ears: 'point', tail: 'long', horn: 2, wings: 'big', pattern: 'crystal', eyes: 'sharp', aura: 'wind', scale: 1 },
    },

    // ---- 稀有线：雾缕蛇 → 飘霭天龙（天蛇 → 天龙） ----
    {
      id: 'gale_3a', name: LL('雾缕蛇', 'Wispent'), el: ['gale'], base: { hp: 55, atk: 60, def: 55, spa: 70, spd: 55, spe: 55 },
      learn: [[1, 'c_tackle'], [1, 'gale_breeze'], [7, 'gale_lull'], [11, 'gale_siphon'], [15, 'gale_whirl'], [20, 'gale_cloudveil'], [24, 'c_glare'], [28, 'gale_gust']],
      evo: { to: 'gale_3b', lv: 30 }, rate: 60, expY: 120,
      desc: LL('薄荷色的小天蛇，像个问号一样悬在半空，尾尖卷成一缕雾。好奇时珊瑚色的鳍耳会轻轻扇动。', 'A small mint-colored sky serpent that hangs in the air like a question mark, its tail curling into a wisp of mist. When it is curious, its coral ear fins flutter.'),
      look: { body: 'serpent', c1: '#bde7ff', c2: '#e9f6ff', c3: '#8e7bff', ears: 'fin', tail: 'long', horn: 0, wings: 'none', pattern: 'stripes', eyes: 'sleepy', aura: 'dust', scale: 1 },
    },
    {
      id: 'gale_3b', name: LL('飘霭天龙', 'Vesperent'), el: ['gale'], base: { hp: 88, atk: 82, def: 86, spa: 116, spd: 90, spe: 84 },
      learn: [[1, 'gale_whirl'], [1, 'gale_lull'], [20, 'gale_siphon'], [28, 'gale_cloudveil'], [32, 'gale_cyclone'], [36, 'c_focus'], [40, 'gale_tailwind'], [44, 'gale_sky'], [48, 'c_rest']],
      evo: null, rate: 60, expY: 210,
      desc: LL('头生珍珠色鹿角的天龙，身披珊瑚色的晚霞云带。它在天际盘旋，一口吐息就让云海安然入眠。', 'A sky dragon with pearl antlers and a sash of coral sunset cloud. It circles at the edge of the sky, and one breath from it puts the whole cloud sea to sleep.'),
      look: { body: 'serpent', c1: '#a9d8ff', c2: '#f3fbff', c3: '#c58bff', ears: 'fin', tail: 'fin', horn: 2, wings: 'fin', pattern: 'crystal', eyes: 'big', aura: 'star', scale: 1 },
    },

    // ---- 首领：穹风星守护者 ----
    {
      id: 'gale_4x', name: LL('苍穹鹏王', 'Empyroc'), el: ['gale', 'star'], base: { hp: 95, atk: 90, def: 95, spa: 130, spd: 100, spe: 90 },
      learn: [[1, 'gale_whirl'], [1, 'gale_gust'], [10, 'gale_tailwind'], [20, 'gale_siphon'], [30, 'gale_cloudveil'], [40, 'gale_cyclone'], [45, 'gale_slash'], [50, 'gale_sky'], [55, 'c_focus'], [60, 'c_rest']],
      evo: null, rate: 20, expY: 250,
      desc: LL('穹风星的守护者，四只白翼遮天蔽日，扇形尾翎间洒落点点金星。它振翅一次，便是一场长风。', 'The guardian of Aeria. Its four white wings blot out the sky, and flecks of gold fall from its fanned tail. One beat of its wings is a long wind.'),
      look: { body: 'bird', c1: '#e6fbff', c2: '#7fe3d0', c3: '#b48cf0', ears: 'antenna', tail: 'long', horn: 3, wings: 'big', pattern: 'crystal', eyes: 'sharp', aura: 'star', scale: 1 },
    },
  ]);
})();
