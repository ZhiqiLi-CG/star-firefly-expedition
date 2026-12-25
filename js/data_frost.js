// 霜系 (frost) 数据：技能、星灵、特性与首领机制 —— 凛霜星 glacia
// Species and moves need only core.js. Abilities and the guardian rule are registered as soon as js/abilities.js has run.
(function () {
  const G = window.G;

  G.addMoves([
    { id: 'frost_graupel', name: LL('撒霰', 'Graupel Toss'), el: 'frost', cat: 'phys', pow: 40, acc: 100, pp: 35, pri: 0, desc: LL('抖落一身硬邦邦的雪粒，劈头盖脸撒过去。', 'Shakes hard little pellets of snow loose and flings them all at once.'), fx: [] },
    { id: 'frost_breath', name: LL('呵霜', 'Hoar Breath'), el: 'frost', cat: 'spec', pow: 45, acc: 100, pp: 30, pri: 0, desc: LL('轻轻呵一口白气，霜花立刻爬上对手的关节，有时会拖慢它。', "Breathes out a soft white mist, and frost climbs the target's joints. Sometimes slows it down."), fx: [{ k: 'stage', stat: 'spe', n: -1, to: 'foe', ch: 20 }] },
    { id: 'frost_skate', name: LL('履冰一掠', 'Black Ice Glide'), el: 'frost', cat: 'phys', pow: 40, acc: 100, pp: 30, pri: 1, desc: LL('脚下先铺出一线薄冰，人未动，影子已经滑到，必定先手。', 'Lays a thread of thin ice underfoot and arrives before it seems to move. Always strikes first.'), fx: [] },
    { id: 'frost_quills', name: LL('霜棘连射', 'Rime Quills'), el: 'frost', cat: 'phys', pow: 25, acc: 95, pp: 20, pri: 0, desc: LL('把背上的冰棘一根根弹出去，一次打中 2 到 5 下。', 'Snaps the ice spines off its back one by one, hitting 2 to 5 times.'), fx: [{ k: 'multi', min: 2, max: 5 }] },
    { id: 'frost_lantern', name: LL('雪夜灯', 'Snow Lantern'), el: 'frost', cat: 'spec', pow: 65, acc: 100, pp: 20, pri: 0, desc: LL('一盏冷灯忽然亮到刺眼，有时会让对手看不清，命中下降。', "A cold lamp flares until it hurts to look at. Sometimes lowers the target's Accuracy."), fx: [{ k: 'stage', stat: 'acc', n: -1, to: 'foe', ch: 20 }] },
    { id: 'frost_sail', name: LL('冰帆斜切', 'Ice Sail Slice'), el: 'frost', cat: 'phys', pow: 75, acc: 100, pp: 15, pri: 0, desc: LL('侧身掠过，用薄如蝉翼的冰刃划开对手，容易击中要害。', "Skims past sideways and cuts with a blade of ice as thin as a cicada's wing. Lands critical hits easily."), fx: [{ k: 'crit' }] },
    { id: 'frost_drift', name: LL('积雪为垒', 'Snow Rampart'), el: 'frost', cat: 'stat', pow: 0, acc: 0, pp: 20, pri: 0, desc: LL('把四周的雪拢到身前压实，提高自己的防御和特防。', 'Draws in the snow all around and packs it tight, raising its Defense and Ward.'), fx: [{ k: 'stage', stat: 'def', n: 1, to: 'self' }, { k: 'stage', stat: 'spd', n: 1, to: 'self' }] },
    { id: 'frost_hush', name: LL('大雪无声', 'Snowfall Hush'), el: 'frost', cat: 'stat', pow: 0, acc: 60, pp: 10, pri: 0, desc: LL('雪落下来，声音一点点消失，对手在寂静里睡着了。', 'Snow falls, sound fades little by little, and the target drifts off in the quiet.'), fx: [{ k: 'status', s: 'sleep', to: 'foe' }] },
    { id: 'frost_leech', name: LL('融雪回流', 'Meltwater Draw'), el: 'frost', cat: 'spec', pow: 60, acc: 100, pp: 15, pri: 0, desc: LL('抽走对手的体温化开一捧雪，恢复造成伤害的一半。', "Draws the target's body heat to melt a handful of snow, recovering half the damage dealt."), fx: [{ k: 'drain', pct: 50 }] },
    { id: 'frost_facet', name: LL('六出折光', 'Sixfold Glint'), el: 'frost', cat: 'spec', pow: 90, acc: 100, pp: 10, pri: 0, desc: LL('六片冰晶来回折射同一束冷光，最后一齐射出，有小概率降低特防。', 'Six ice crystals pass one cold beam back and forth, then loose it together. Has a small chance to lower Ward.'), fx: [{ k: 'stage', stat: 'spd', n: -1, to: 'foe', ch: 10 }] },
    { id: 'frost_rift', name: LL('裂川', 'Glacier Rift'), el: 'frost', cat: 'phys', pow: 95, acc: 90, pp: 10, pri: 0, desc: LL('一击落地，裂缝沿着冰面追到对手脚下，有时使其速度下降。', "Strikes the ground, and a crack chases across the ice to the target's feet. Sometimes lowers its Speed."), fx: [{ k: 'stage', stat: 'spe', n: -1, to: 'foe', ch: 30 }] },
    { id: 'frost_longnight', name: LL('长冬将至', 'The Long Winter'), el: 'frost', cat: 'spec', pow: 120, acc: 80, pp: 5, pri: 0, desc: LL('唤来一整个冬天的风雪，倾泻之后自己的特攻会下降。', 'Calls down a whole winter of wind and snow. Once it is spent, its own Spirit drops.'), fx: [{ k: 'stage', stat: 'spa', n: -1, to: 'self' }] },
    { id: 'frost_pillar', name: LL('倾柱', 'Pillar Topple'), el: 'frost', cat: 'phys', pow: 120, acc: 80, pp: 5, pri: 0, desc: LL('推倒一根撑天的冰柱，砸得地动山摇，自己也会受到反震。', 'Topples a sky-high pillar of ice with a crash that shakes the ground. The user takes recoil too.'), fx: [{ k: 'recoil', pct: 25 }] },
  ]);

  const list = [
    // ---- 常见线：霜棘鼬 → 冰帆鼬 → 裂川猎手 ----
    {
      id: 'frost_1a', name: LL('霜棘鼬', 'Frostoat'), el: ['frost'], base: { hp: 45, atk: 58, def: 42, spa: 40, spd: 40, spe: 75 },
      learn: [[1, 'c_scratch'], [1, 'frost_graupel'], [6, 'c_glare'], [10, 'frost_skate'], [16, 'frost_quills'], [22, 'c_guardbreak'], [28, 'frost_sail']],
      evo: { to: 'frost_1b', lv: 33 }, rate: 190, expY: 62,
      desc: LL('贴着雪面潜行的细长小兽，脊背上立着一排玻璃似的短棘。棘尖轻轻一碰就响，所以它走路时总是屏着气。', 'A slim little hunter that keeps low to the snow, with a row of glassy spines along its back. The tips ring at the slightest touch, so it always walks holding its breath.'),
      look: { body: 'quad', c1: '#b9cfde', c2: '#eaf5fb', c3: '#7fd0f0', ears: 'round', tail: 'long', horn: 0, wings: 'none', pattern: 'crystal', eyes: 'dot', aura: 'none', scale: 0.95 },
    },
    {
      id: 'frost_1b', name: LL('冰帆鼬', 'Floestoat'), el: ['frost'], base: { hp: 60, atk: 84, def: 58, spa: 50, spd: 58, spe: 104 },
      learn: [[1, 'frost_graupel'], [1, 'frost_skate'], [16, 'frost_quills'], [22, 'c_guardbreak'], [28, 'frost_sail'], [33, 'c_slam'], [40, 'frost_rift']],
      evo: { to: 'frost_1c', lv: 44 }, rate: 190, expY: 122,
      desc: LL('背棘连成了一面半透明的冰帆，迎风竖起便能在冻湖上滑出几里远。黑色面纹是它的护目镜，雪再亮也晃不到眼。', 'The spines on its back have joined into a half-clear sail of ice. Raised to the wind, it carries it for miles across a frozen lake. The black mask is its pair of goggles; no snow is bright enough to dazzle it.'),
      look: { body: 'quad', c1: '#a4bfd3', c2: '#e4f3fb', c3: '#66c6ee', ears: 'point', tail: 'long', horn: 0, wings: 'fin', pattern: 'crystal', eyes: 'sharp', aura: 'wind', scale: 1 },
    },
    {
      id: 'frost_1c', name: LL('裂川猎手', 'Crevastoat'), el: ['frost'], base: { hp: 86, atk: 120, def: 84, spa: 52, spd: 84, spe: 117 },
      learn: [[1, 'frost_sail'], [1, 'frost_skate'], [30, 'frost_quills'], [38, 'c_slam'], [44, 'frost_rift'], [50, 'c_guardbreak'], [54, 'frost_pillar']],
      evo: null, rate: 190, expY: 192,
      desc: LL('从肩到尾倒伏着一排长刃，奔跑时会一片片张开。冰川上那些笔直的裂缝，据说有一半是它追猎时留下的。', 'Long blades lie flat from shoulder to tail and open one by one as it runs. Half of the dead-straight cracks in the glaciers, they say, were left by its hunts.'),
      look: { body: 'quad', c1: '#7f9db8', c2: '#d9edf8', c3: '#4fb8ea', ears: 'point', tail: 'long', horn: 2, wings: 'fin', pattern: 'crystal', eyes: 'sharp', aura: 'wind', scale: 1.05 },
    },

    // ---- 少见线：雪灯籽 → 六棱环 → 寒枝灯灵 ----
    {
      id: 'frost_2a', name: LL('雪灯籽', 'Hexeed'), el: ['frost'], base: { hp: 48, atk: 30, def: 60, spa: 66, spd: 62, spe: 36 },
      learn: [[1, 'c_tackle'], [1, 'frost_breath'], [8, 'c_focus'], [14, 'frost_lantern'], [20, 'frost_hush'], [28, 'c_rest']],
      evo: { to: 'frost_2b', lv: 34 }, rate: 120, expY: 84,
      desc: LL('悬在半空的六角冰籽，中间一道细缝里透出微光。雪夜里若看见远处有盏灯不偏不倚地跟着你，多半就是它。', 'A six-cornered seed of ice that hangs in midair, a faint light showing through the slit in its middle. If a distant lamp follows you exactly on a snowy night, it is probably this.'),
      look: { body: 'orb', c1: '#cdeaf7', c2: '#f4fcff', c3: '#8fdcff', ears: 'none', tail: 'none', horn: 1, wings: 'none', pattern: 'crystal', eyes: 'sleepy', aura: 'star', scale: 0.9 },
    },
    {
      id: 'frost_2b', name: LL('六棱环', 'Hexorbit'), el: ['frost'], base: { hp: 62, atk: 42, def: 82, spa: 92, spd: 84, spe: 53 },
      learn: [[1, 'frost_breath'], [1, 'c_focus'], [14, 'frost_lantern'], [20, 'frost_hush'], [34, 'frost_leech'], [38, 'frost_drift'], [42, 'frost_facet']],
      evo: { to: 'frost_2c', lv: 45 }, rate: 120, expY: 136,
      desc: LL('六枚冰片绕着核心缓缓转动，从不相撞。它们停下的那一刻，十字形的眼睛就会锁定目标。', 'Six plates of ice turn slowly around a core and never touch. The moment they stop, its cross-shaped eye has found its target.'),
      look: { body: 'orb', c1: '#a9d9f0', c2: '#ecfaff', c3: '#6ccbff', ears: 'none', tail: 'none', horn: 3, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'star', scale: 1 },
    },
    {
      id: 'frost_2c', name: LL('寒枝灯灵', 'Hexandelier'), el: ['frost'], base: { hp: 90, atk: 50, def: 102, spa: 122, spd: 104, spe: 74 },
      learn: [[1, 'frost_lantern'], [1, 'frost_breath'], [30, 'frost_hush'], [36, 'frost_leech'], [40, 'c_focus'], [45, 'frost_facet'], [50, 'frost_drift'], [55, 'frost_longnight']],
      evo: null, rate: 120, expY: 194,
      desc: LL('冰片叠成兜帽，垂下的冰枝像一盏冻住的吊灯。它在冰窟深处替迷路的人点灯，只是从不说那条路通向哪里。', 'Its ice plates fold into a hood, and the branches of ice below hang like a frozen chandelier. Deep in the ice caves it lights lamps for the lost. It just never says where that road leads.'),
      look: { body: 'biped', c1: '#8fc4e2', c2: '#e6f7ff', c3: '#bff0ff', ears: 'none', tail: 'none', horn: 3, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'star', scale: 1.1 },
    },

    // ---- 稀有线：负冰蟹 → 冰堡巨蟹 ----
    {
      id: 'frost_3a', name: LL('负冰蟹', 'Bergback'), el: ['frost'], base: { hp: 62, atk: 70, def: 82, spa: 45, spd: 56, spe: 35 },
      learn: [[1, 'c_tackle'], [1, 'frost_graupel'], [8, 'c_harden'], [15, 'frost_quills'], [22, 'c_slam'], [28, 'frost_drift'], [35, 'frost_rift']],
      evo: { to: 'frost_3b', lv: 42 }, rate: 60, expY: 124,
      desc: LL('背着一座歪歪斜斜的小冰山。大螯用来挡风，小螯用来修补冰山的缺角，一天到晚修个没完。', 'It carries a small, crooked iceberg on its back. The big claw keeps off the wind, the small one patches the chips in the ice, and the repairs are never finished.'),
      look: { body: 'orb', c1: '#5f87a8', c2: '#dff3fd', c3: '#9fe0ff', ears: 'none', tail: 'none', horn: 1, wings: 'none', pattern: 'crystal', eyes: 'dot', aura: 'none', scale: 1 },
    },
    {
      id: 'frost_3b', name: LL('冰堡巨蟹', 'Bergkeep'), el: ['frost'], base: { hp: 106, atk: 118, def: 122, spa: 58, spd: 96, spe: 52 },
      learn: [[1, 'frost_quills'], [1, 'frost_sail'], [28, 'frost_drift'], [34, 'c_slam'], [42, 'frost_rift'], [48, 'c_rest'], [54, 'frost_pillar']],
      evo: null, rate: 60, expY: 205,
      desc: LL('冰山长成了有拱门和冻瀑布的堡垒，许多小生灵住在里面过冬。它走得极慢，因为它记得每一位房客。', 'The iceberg has grown into a fortress with arches and frozen waterfalls, and many small creatures winter inside. It walks very slowly, because it remembers every one of its tenants.'),
      look: { body: 'orb', c1: '#46708f', c2: '#d3eefb', c3: '#7fd4ff', ears: 'none', tail: 'none', horn: 3, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'dust', scale: 1.15 },
    },

    // ---- 凛霜星守护者（冰川是冻住的海，所以兼有潮系） ----
    {
      id: 'frost_4x', name: LL('擎冰熊主', 'Ursolumn'), el: ['frost', 'tide'], base: { hp: 110, atk: 120, def: 118, spa: 88, spd: 94, spe: 70 },
      learn: [[1, 'frost_graupel'], [1, 'frost_lantern'], [18, 'frost_quills'], [26, 'frost_drift'], [32, 'frost_sail'], [38, 'frost_rift'], [44, 'tide_crash'], [52, 'c_rest'], [58, 'frost_pillar']],
      evo: null, rate: 20, expY: 250,
      desc: LL('凛霜星的守护者，肩背上的冰柱撑着整座冰窟的穹顶。它一睡就是百年，醒来的第一件事是数一数柱子有没有少。', 'The guardian of Gelida. The ice pillars on its back hold up the roof of the entire cavern. It sleeps a hundred years at a time, and the first thing it does on waking is count the pillars.'),
      look: { body: 'biped', c1: '#dbe9f2', c2: '#a9c7da', c3: '#5cc4f2', ears: 'round', tail: 'short', horn: 3, wings: 'none', pattern: 'crystal', eyes: 'sharp', aura: 'dust', scale: 1.15 },
    },
  ];

  // 守护者幼体: built the way js/guardian_young.js builds the others (0.6 × guardian base, grows into the guardian)
  const X = list[list.length - 1], YLV = 52, half = {};
  Object.keys(X.base).forEach((k) => { half[k] = Math.round(X.base[k] * 0.6); });
  list.push({
    id: 'frost_4a', name: LL('冰柱熊崽', 'Ursicle'), el: X.el.slice(), base: half,
    learn: [[1, 'c_tackle']].concat(X.learn.filter((l) => l[0] <= YLV)),
    evo: { to: 'frost_4x', lv: YLV }, rate: 20, expY: 150, young: 1,
    desc: LL('肩上冒出几截短短的冰柱，走路总要侧着身子才能钻进洞口。它学着大熊的样子顶住洞顶，其实还差着老高。', 'A few stubby ice pillars poke out of its shoulders, so it has to turn sideways to fit through a doorway. It props up the cave roof just like the big bear does, or would, if it could reach.'),
    look: Object.assign({}, X.look, { scale: 0.9 }),
  });
  G.addSpecies(list);

  // ---------- 特性与首领机制 ----------
  // `id` names the behaviour battle.js runs (ABILITY_FX); name and text are this line's own
  function register() {
    const A = G.ABILITIES, M = G.SPECIES_ABILITY;
    if (!A || !M) return false;
    A.frost_edge = { id: 'sharpquill', name: LL('霜刃', 'Frost Edge'), desc: LL('冰棘薄得看不见边：击中要害的几率翻倍。', 'Ice spines with edges too thin to see: doubles the chance of a critical hit.') };
    A.frost_prism = { id: 'crystalguard', name: LL('六棱护光', 'Hexlight Guard'), desc: LL('登场时冰片合拢成一面晶盾，可替自己吸收相当于最大体力 1/6 的伤害。', 'On entry, its ice plates close into a crystal ward that absorbs damage equal to 1/6 of its max HP.') };
    A.frost_chill = { id: 'quicksand', name: LL('寒域', 'Cold Domain'), desc: LL('登场时寒气贴着地面漫开，使对手的速度降低 1 级。', "On entry, cold spreads along the ground and lowers the foe's Speed by 1 stage.") };
    A.frost_plate = { id: 'thickrock', name: LL('万年冰甲', 'Ancient Ice Mail'), desc: LL('一层冰压着一层冰，压了一万年：受到的物理伤害 ×0.8。', 'Ice laid over ice for ten thousand years: physical damage taken ×0.8.') };
    ['1a', '1b', '1c'].forEach((s) => { M['frost_' + s] = 'frost_edge'; });
    ['2a', '2b', '2c'].forEach((s) => { M['frost_' + s] = 'frost_prism'; });
    ['3a', '3b'].forEach((s) => { M['frost_' + s] = 'frost_chill'; });
    ['4a', '4x'].forEach((s) => { M['frost_' + s] = 'frost_plate'; });
    if (G.BOSS_RULES) {
      G.BOSS_RULES.frost_4x = { kind: 'barrier', name: LL('擎天冰柱', 'Skybearing Pillars'), frac: 0.25, label: LL('冰柱', 'Ice Pillars'),
        desc: LL('开战时立起一圈冰柱，先替它吸收相当于最大体力 25% 的伤害。', 'A ring of ice pillars rises at the start of battle and absorbs damage equal to 25% of its max HP.') };
    }
    return true;
  }
  if (!register() && typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', register);
})();
