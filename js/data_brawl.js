// 斗系 (brawl) 数据：技能、星灵、特性与首领机制 —— 砺锋星 agon
// Species and moves need only core.js. Abilities and the guardian rule are registered as soon as js/abilities.js has run.
(function () {
  const G = window.G;

  G.addMoves([
    { id: 'brawl_probe', name: '试手', el: 'brawl', cat: 'phys', pow: 40, acc: 100, pp: 35, pri: 0, desc: '先递一招，探探对手的深浅。', fx: [] },
    { id: 'brawl_snap', name: '弹臂', el: 'brawl', cat: 'phys', pow: 40, acc: 100, pp: 30, pri: 1, desc: '蓄紧的臂膀猛然弹开，看清时已经打中了，必定先手。', fx: [] },
    { id: 'brawl_shout', name: '喝阵', el: 'brawl', cat: 'spec', pow: 50, acc: 100, pp: 25, pri: 0, desc: '一声断喝震得沙土跳起，有时会吓退对手，使其攻击下降。', fx: [{ k: 'stage', stat: 'atk', n: -1, to: 'foe', ch: 20 }] },
    { id: 'brawl_posts', name: '打桩', el: 'brawl', cat: 'phys', pow: 25, acc: 95, pp: 20, pri: 0, desc: '把对手当成练功的木桩，一口气敲上 2 到 5 下。', fx: [{ k: 'multi', min: 2, max: 5 }] },
    { id: 'brawl_borrow', name: '借力', el: 'brawl', cat: 'phys', pow: 60, acc: 100, pp: 15, pri: 0, desc: '顺着对手的来势一带一送，把其中一半力气收归己用。', fx: [{ k: 'drain', pct: 50 }] },
    { id: 'brawl_hook', name: '绊马尾', el: 'brawl', cat: 'phys', pow: 70, acc: 100, pp: 20, pri: 0, desc: '贴地一记横扫，专找落脚点，有时会让对手速度下降。', fx: [{ k: 'stage', stat: 'spe', n: -1, to: 'foe', ch: 30 }] },
    { id: 'brawl_root', name: '落地生根', el: 'brawl', cat: 'stat', pow: 0, acc: 0, pp: 20, pri: 0, desc: '沉腰扎稳，气息落到脚底，提高自己的攻击和防御。', fx: [{ k: 'stage', stat: 'atk', n: 1, to: 'self' }, { k: 'stage', stat: 'def', n: 1, to: 'self' }] },
    { id: 'brawl_drumroll', name: '三通鼓', el: 'brawl', cat: 'stat', pow: 0, acc: 0, pp: 15, pri: 0, desc: '一通聚气，二通亮势，三通响过，攻击大幅提高。', fx: [{ k: 'stage', stat: 'atk', n: 2, to: 'self' }] },
    { id: 'brawl_gap', name: '隔山劲', el: 'brawl', cat: 'spec', pow: 80, acc: 100, pp: 15, pri: 0, desc: '掌停在半尺之外，劲已经到了，有时会震散对手的特防。', fx: [{ k: 'stage', stat: 'spd', n: -1, to: 'foe', ch: 20 }] },
    { id: 'brawl_stomp', name: '踏碑', el: 'brawl', cat: 'phys', pow: 85, acc: 95, pp: 15, pri: 0, desc: '高高抬腿，一脚踏下，石碑也要裂开，有时让对手畏缩。', fx: [{ k: 'flinch', ch: 20 }] },
    { id: 'brawl_breaker', name: '破浪锤', el: 'brawl', cat: 'phys', pow: 100, acc: 90, pp: 10, pri: 0, desc: '双锤一前一后砸出，后浪推着前浪，有时会敲开对手的防御。', fx: [{ k: 'stage', stat: 'def', n: -1, to: 'foe', ch: 20 }] },
    { id: 'brawl_thunderhide', name: '声震四野', el: 'brawl', cat: 'spec', pow: 100, acc: 90, pp: 10, pri: 0, desc: '一声闷响从胸腔推出去，远处的山都跟着应，有时让对手畏缩。', fx: [{ k: 'flinch', ch: 20 }] },
    { id: 'brawl_verdict', name: '一合定胜', el: 'brawl', cat: 'phys', pow: 120, acc: 80, pp: 5, pri: 0, desc: '不留退路的一击，胜负就在这一合。出手之后自己的防御会下降。', fx: [{ k: 'stage', stat: 'def', n: -1, to: 'self' }] },
  ]);

  const list = [
    // ---- 常见线：拳虾 → 重锤虾 → 破浪拳魁 ----
    {
      id: 'brawl_1a', name: '拳虾', el: ['brawl'], base: { hp: 50, atk: 62, def: 56, spa: 30, spd: 42, spe: 60 },
      learn: [[1, 'c_tackle'], [1, 'brawl_probe'], [8, 'c_harden'], [14, 'brawl_snap'], [22, 'brawl_posts'], [30, 'c_guardbreak'], [38, 'brawl_hook']],
      evo: { to: 'brawl_1b', lv: 49 }, rate: 190, expY: 64,
      desc: '两只圆螯永远举在脸前，睡觉也不放下。谁从面前走过，它都要先比划两下，再点头放行。',
      look: { body: 'biped', c1: '#d9775f', c2: '#f6d9bd', c3: '#8e2f3a', ears: 'antenna', tail: 'fin', horn: 0, wings: 'none', pattern: 'stripes', eyes: 'dot', aura: 'none', scale: 0.9 },
    },
    {
      id: 'brawl_1b', name: '重锤虾', el: ['brawl'], base: { hp: 65, atk: 88, def: 80, spa: 40, spd: 56, spe: 83 },
      learn: [[1, 'brawl_probe'], [1, 'brawl_snap'], [22, 'brawl_posts'], [30, 'c_guardbreak'], [38, 'brawl_hook'], [49, 'brawl_stomp'], [54, 'brawl_root']],
      evo: { to: 'brawl_1c', lv: 57 }, rate: 190, expY: 126,
      desc: '螯上磨出了一道道棱，敲在崖壁上像打更。它一天要敲满一千下，少一下都睡不踏实。',
      look: { body: 'biped', c1: '#c4573f', c2: '#efc79f', c3: '#6d2331', ears: 'antenna', tail: 'fin', horn: 1, wings: 'none', pattern: 'stripes', eyes: 'sharp', aura: 'dust', scale: 1 },
    },
    {
      id: 'brawl_1c', name: '破浪拳魁', el: ['brawl'], base: { hp: 80, atk: 122, def: 98, spa: 50, spd: 72, spe: 102 },
      learn: [[1, 'brawl_snap'], [1, 'brawl_hook'], [30, 'brawl_posts'], [44, 'brawl_stomp'], [50, 'brawl_root'], [57, 'brawl_breaker'], [64, 'brawl_verdict']],
      evo: null, rate: 190, expY: 196,
      desc: '以尾扇为桩直立而起，双臂收紧时能听见弓弦般的声响。它曾一拳分开迎面的大浪，从中间走了过去。',
      look: { body: 'biped', c1: '#a83f34', c2: '#f0b987', c3: '#ffcf5a', ears: 'antenna', tail: 'fin', horn: 3, wings: 'none', pattern: 'stripes', eyes: 'sharp', aura: 'dust', scale: 1.1 },
    },

    // ---- 少见线：顿尾幼武 → 刃尾鳞士 → 鳞铠武僧 ----
    {
      id: 'brawl_2a', name: '顿尾幼武', el: ['brawl'], base: { hp: 50, atk: 48, def: 56, spa: 52, spd: 48, spe: 42 },
      learn: [[1, 'c_tackle'], [1, 'brawl_shout'], [10, 'c_harden'], [18, 'c_focus'], [26, 'brawl_borrow'], [34, 'c_rest'], [42, 'brawl_gap']],
      evo: { to: 'brawl_2b', lv: 50 }, rate: 120, expY: 88,
      desc: '用后腿站定，钝尾往地上一顿，就算报过姓名了。起手式练得一板一眼，只是还记不住第二招。',
      look: { body: 'biped', c1: '#c79a6b', c2: '#f1dcb8', c3: '#b5493c', ears: 'none', tail: 'long', horn: 0, wings: 'none', pattern: 'belly', eyes: 'dot', aura: 'none', scale: 0.95 },
    },
    {
      id: 'brawl_2b', name: '刃尾鳞士', el: ['brawl'], base: { hp: 68, atk: 66, def: 80, spa: 84, spd: 70, spe: 49 },
      learn: [[1, 'brawl_shout'], [1, 'c_focus'], [26, 'brawl_borrow'], [36, 'c_rest'], [42, 'brawl_gap'], [50, 'brawl_stomp'], [55, 'brawl_root']],
      evo: { to: 'brawl_2c', lv: 58 }, rate: 120, expY: 142,
      desc: '尾上的鳞片一片片立成了刀。它练功时在尾尖系一根草，一套打完，草还在，周围的木桩已经断了。',
      look: { body: 'biped', c1: '#a87a50', c2: '#e6c79a', c3: '#a23a32', ears: 'none', tail: 'long', horn: 1, wings: 'none', pattern: 'stripes', eyes: 'sharp', aura: 'none', scale: 1.05 },
    },
    {
      id: 'brawl_2c', name: '鳞铠武僧', el: ['brawl'], base: { hp: 85, atk: 80, def: 108, spa: 112, spd: 92, spe: 46 },
      learn: [[1, 'brawl_shout'], [1, 'brawl_hook'], [30, 'c_focus'], [40, 'brawl_borrow'], [48, 'brawl_gap'], [54, 'c_rest'], [58, 'brawl_thunderhide']],
      evo: null, rate: 120, expY: 198,
      desc: '颈间一圈圆鳞磨得发亮，重尾落地便是第三条腿。它一生只在别人出手之后出手，至今没有晚过。',
      look: { body: 'biped', c1: '#8b5f3e', c2: '#dcb985', c3: '#d9a441', ears: 'none', tail: 'long', horn: 0, wings: 'none', pattern: 'stripes', eyes: 'sleepy', aura: 'dust', scale: 1.15 },
    },

    // ---- 稀有线：踏风鸵 → 盔冠鹤驼 ----
    {
      id: 'brawl_3a', name: '踏风鸵', el: ['brawl'], base: { hp: 55, atk: 78, def: 50, spa: 35, spd: 47, spe: 85 },
      learn: [[1, 'c_scratch'], [1, 'brawl_probe'], [10, 'c_quick'], [20, 'c_glare'], [28, 'brawl_posts'], [40, 'brawl_hook'], [50, 'brawl_stomp']],
      evo: { to: 'brawl_3b', lv: 56 }, rate: 60, expY: 128,
      desc: '小翅膀只管平衡，力气全长在腿上。它沿着悬桥来回冲刺，桥板还没来得及晃，它已经到了对岸。',
      look: { body: 'bird', c1: '#7a5a4c', c2: '#e9c9a6', c3: '#d9624c', ears: 'none', tail: 'short', horn: 0, wings: 'small', pattern: 'none', eyes: 'sharp', aura: 'wind', scale: 1 },
    },
    {
      id: 'brawl_3b', name: '盔冠鹤驼', el: ['brawl'], base: { hp: 80, atk: 122, def: 74, spa: 50, spd: 72, spe: 122 },
      learn: [[1, 'brawl_probe'], [1, 'brawl_hook'], [28, 'brawl_posts'], [40, 'c_glare'], [50, 'brawl_stomp'], [56, 'brawl_breaker'], [62, 'brawl_drumroll'], [68, 'brawl_verdict']],
      evo: null, rate: 60, expY: 208,
      desc: '头顶骨盔，身披蓑衣般的黑羽，踢出去的一脚能让岩壁留下三道爪痕。它在擂台边走一圈，场上就安静一圈。',
      look: { body: 'bird', c1: '#33303c', c2: '#6f5a5f', c3: '#e0793f', ears: 'none', tail: 'long', horn: 1, wings: 'small', pattern: 'none', eyes: 'sharp', aura: 'dust', scale: 1.15 },
    },

    // ---- 砺锋星守护者（擂台凿在山石里，所以兼有岩系） ----
    {
      id: 'brawl_4x', name: '镇场擂牛', el: ['brawl', 'rock'], base: { hp: 112, atk: 120, def: 108, spa: 84, spd: 94, spe: 82 },
      learn: [[1, 'brawl_probe'], [1, 'brawl_shout'], [20, 'brawl_posts'], [30, 'c_harden'], [40, 'brawl_hook'], [46, 'rock_quake'], [50, 'brawl_stomp'], [56, 'brawl_breaker'], [62, 'brawl_drumroll'], [70, 'brawl_verdict']],
      evo: null, rate: 20, expY: 250,
      desc: '砺锋星的守护者，背上的肉峰绷成一面战鼓，双角便是鼓槌。鼓声一起，满场的对手都会不由自主地站直。',
      look: { body: 'quad', c1: '#6b3f35', c2: '#d9b48a', c3: '#e2503f', ears: 'round', tail: 'short', horn: 2, wings: 'none', pattern: 'belly', eyes: 'sharp', aura: 'dust', scale: 1.2 },
    },
  ];

  // 守护者幼体: built the way js/guardian_young.js builds the others (0.6 × guardian base, grows into the guardian)
  const X = list[list.length - 1], YLV = 66, half = {};
  Object.keys(X.base).forEach((k) => { half[k] = Math.round(X.base[k] * 0.6); });
  list.push({
    id: 'brawl_4a', name: '小擂犊', el: X.el.slice(), base: half,
    learn: [[1, 'c_tackle']].concat(X.learn.filter((l) => l[0] <= YLV)),
    evo: { to: 'brawl_4x', lv: YLV }, rate: 20, expY: 150, young: 1,
    desc: '背上鼓着一面巴掌大的小鼓，一跑就咚咚响，想偷偷溜走都不行。两只短角总想够到鼓面，每次都差一点。',
    look: Object.assign({}, X.look, { horn: 1, scale: 0.9 }),
  });
  G.addSpecies(list);

  // ---------- 特性与首领机制 ----------
  // `id` names the behaviour battle.js runs (ABILITY_FX); name and text are this line's own
  function register() {
    const A = G.ABILITIES, M = G.SPECIES_ABILITY;
    if (!A || !M) return false;
    A.brawl_first = { id: 'dash', name: '抢手', desc: '拳头总比念头快：体力全满时，所用技能的先制度 +1。' };
    A.brawl_stake = { id: 'bedrock', name: '不倒桩', desc: '站定了就不会倒：体力全满时，即使受到致命的一击，也会以 1 点体力撑住。' };
    A.brawl_runup = { id: 'galestart', name: '助跑', desc: '登场时已经跑了起来，自己的速度提高 1 级。' };
    A.brawl_warhide = { id: 'bristle', name: '鼓威', desc: '登场时先擂一声鼓，震得对手的攻击降低 1 级。' };
    ['1a', '1b', '1c'].forEach((s) => { M['brawl_' + s] = 'brawl_first'; });
    ['2a', '2b', '2c'].forEach((s) => { M['brawl_' + s] = 'brawl_stake'; });
    ['3a', '3b'].forEach((s) => { M['brawl_' + s] = 'brawl_runup'; });
    ['4a', '4x'].forEach((s) => { M['brawl_' + s] = 'brawl_warhide'; });
    if (G.BOSS_RULES) {
      G.BOSS_RULES.brawl_4x = { kind: 'enrage', name: '急鼓催战', below: 0.5, stages: { atk: 1, spe: 1 },
        desc: '体力第一次跌破 50% 时鼓点骤急，它陷入暴怒：攻击和速度各提高 1 级。' };
    }
    return true;
  }
  if (!register() && typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', register);
})();
