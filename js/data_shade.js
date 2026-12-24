// 影系 (shade) 数据：技能、星灵、特性与首领机制 —— 幽幕星 umbra
// Play identity: blind the foe (accuracy drops), cut its attack back down, and land critical hits, which ignore
// whatever defence it has built up.
// Species and moves need only core.js. Abilities and the guardian rule are registered as soon as js/abilities.js has run.
(function () {
  const G = window.G;

  G.addMoves([
    { id: 'shade_graze', name: '擦影', el: 'shade', cat: 'phys', pow: 40, acc: 100, pp: 30, pri: 1, desc: '影子先从对手脚边擦过，疼痛才跟着到，必定先手。', fx: [] },
    { id: 'shade_snuff', name: '吹灯', el: 'shade', cat: 'spec', pow: 45, acc: 100, pp: 30, pri: 0, desc: '呼地一口气，四周的光灭了一盏，有时会使对手命中下降。', fx: [{ k: 'stage', stat: 'acc', n: -1, to: 'foe', ch: 20 }] },
    { id: 'shade_gnaw', name: '啃月', el: 'shade', cat: 'phys', pow: 55, acc: 100, pp: 25, pri: 0, desc: '在对手的影子上咬出一个缺口，容易击中要害。', fx: [{ k: 'crit' }] },
    { id: 'shade_blot', name: '泼墨', el: 'shade', cat: 'spec', pow: 65, acc: 100, pp: 20, pri: 0, desc: '一掌浓墨当头泼下，时常糊住对手的眼睛，使其命中下降。', fx: [{ k: 'stage', stat: 'acc', n: -1, to: 'foe', ch: 30 }] },
    { id: 'shade_trail', name: '曳烟', el: 'shade', cat: 'stat', pow: 0, acc: 0, pp: 15, pri: 0, desc: '化进一缕烟里绕场一周，提高自己的速度，也让对手更难打中。', fx: [{ k: 'stage', stat: 'spe', n: 1, to: 'self' }, { k: 'stage', stat: 'acc', n: -1, to: 'foe' }] },
    { id: 'shade_scissor', name: '剪影', el: 'shade', cat: 'stat', pow: 0, acc: 100, pp: 15, pri: 0, desc: '把对手的影子剪短一截，它攒起来的气势也短了一截，攻击大幅下降。', fx: [{ k: 'stage', stat: 'atk', n: -2, to: 'foe' }] },
    { id: 'shade_nightfall', name: '合幕', el: 'shade', cat: 'stat', pow: 0, acc: 60, pp: 10, pri: 0, desc: '夜色像幕布一样缓缓合上，对手在黑暗里睡着了。', fx: [{ k: 'status', s: 'sleep', to: 'foe' }] },
    { id: 'shade_pilfer', name: '偷光', el: 'shade', cat: 'spec', pow: 65, acc: 100, pp: 15, pri: 0, desc: '从对手身上顺走一点亮光，藏进怀里，恢复造成伤害的一半。', fx: [{ k: 'drain', pct: 50 }] },
    { id: 'shade_behind', name: '身后有人', el: 'shade', cat: 'phys', pow: 80, acc: 100, pp: 15, pri: 0, desc: '对手刚想回头，已经晚了，容易击中要害。', fx: [{ k: 'crit' }] },
    { id: 'shade_twofold', name: '形影双至', el: 'shade', cat: 'phys', pow: 45, acc: 95, pp: 10, pri: 0, desc: '本体在前，影子在后，各出一击，连续命中 2 次。', fx: [{ k: 'multi', min: 2, max: 2 }] },
    { id: 'shade_ringdark', name: '蚀环', el: 'shade', cat: 'spec', pow: 90, acc: 100, pp: 10, pri: 0, desc: '一圈黑日罩住对手，边缘亮得刺眼，有时会使其特攻下降。', fx: [{ k: 'stage', stat: 'spa', n: -1, to: 'foe', ch: 20 }] },
    { id: 'shade_moongulp', name: '吞月', el: 'shade', cat: 'phys', pow: 115, acc: 85, pp: 5, pri: 0, desc: '张口把天上那点光一并吞下，四下骤暗，有时会使对手命中下降。', fx: [{ k: 'stage', stat: 'acc', n: -1, to: 'foe', ch: 30 }] },
    { id: 'shade_starless', name: '无星之夜', el: 'shade', cat: 'spec', pow: 120, acc: 85, pp: 5, pri: 0, desc: '展开一片连星星都没有的夜空压下去，之后自己的特攻会下降。', fx: [{ k: 'stage', stat: 'spa', n: -1, to: 'self' }] },
  ]);

  const list = [
    // ---- 常见线：瘦影豺 → 烟鬃豺 → 噬月豺王 ----
    {
      id: 'shade_1a', name: '瘦影豺', el: ['shade'], base: { hp: 44, atk: 62, def: 40, spa: 38, spd: 40, spe: 76 },
      learn: [[1, 'c_scratch'], [1, 'shade_graze'], [10, 'c_glare'], [20, 'shade_gnaw'], [30, 'c_guardbreak'], [38, 'shade_trail'], [44, 'shade_behind']],
      evo: { to: 'shade_1b', lv: 41 }, rate: 190, expY: 64,
      desc: '耳朵比脸还大，尾巴是一缕散不开的烟。它总走在路灯照不到的那一侧，和行人保持着同样的步子。',
      look: { body: 'quad', c1: '#3b3452', c2: '#e8e2d4', c3: '#8d84a8', ears: 'long', tail: 'flame', horn: 0, wings: 'none', pattern: 'none', eyes: 'sharp', aura: 'none', scale: 0.95 },
    },
    {
      id: 'shade_1b', name: '烟鬃豺', el: ['shade'], base: { hp: 60, atk: 88, def: 56, spa: 50, spd: 56, spe: 100 },
      learn: [[1, 'shade_graze'], [1, 'c_scratch'], [20, 'shade_gnaw'], [30, 'c_guardbreak'], [38, 'shade_trail'], [44, 'shade_behind'], [49, 'shade_scissor']],
      evo: { to: 'shade_1c', lv: 51 }, rate: 190, expY: 126,
      desc: '鬃毛化成了向后流淌的烟，尾巴分成两缕。跑起来时腿上的白环连成一线，像有人在暗处划了根火柴。',
      look: { body: 'quad', c1: '#2f2945', c2: '#dcd6ca', c3: '#a49bc0', ears: 'long', tail: 'flame', horn: 0, wings: 'none', pattern: 'stripes', eyes: 'sharp', aura: 'dust', scale: 1.02 },
    },
    {
      id: 'shade_1c', name: '噬月豺王', el: ['shade'], base: { hp: 78, atk: 112, def: 70, spa: 62, spd: 74, spe: 110 },
      learn: [[1, 'shade_graze'], [44, 'shade_behind'], [49, 'shade_scissor'], [51, 'shade_twofold'], [58, 'shade_moongulp']],
      evo: null, rate: 190, expY: 204,
      desc: '双耳弯成两片月牙刃，背后立着另一个它。胸口那轮白月缺了一角，没人知道是谁咬的，它也从不解释。',
      look: { body: 'quad', c1: '#231e36', c2: '#efe9d2', c3: '#b7add6', ears: 'point', tail: 'flame', horn: 2, wings: 'none', pattern: 'belly', eyes: 'sharp', aura: 'dust', scale: 1.12 },
    },

    // ---- 少见线：墨囊仔 → 披墨乌贼 → 泼墨幻师 ----
    {
      id: 'shade_2a', name: '墨囊仔', el: ['shade'], base: { hp: 48, atk: 36, def: 48, spa: 62, spd: 54, spe: 54 },
      learn: [[1, 'c_tackle'], [1, 'shade_snuff'], [10, 'c_focus'], [22, 'shade_blot'], [32, 'shade_nightfall'], [40, 'shade_pilfer']],
      evo: { to: 'shade_2b', lv: 42 }, rate: 120, expY: 88,
      desc: '用四条短触手走路，囊尖永远挂着一滴将落未落的墨。它走过的石板上，会留下一行没人看得懂的字。',
      look: { body: 'blob', c1: '#4a3f68', c2: '#d9d3e4', c3: '#1f1a2e', ears: 'antenna', tail: 'none', horn: 0, wings: 'none', pattern: 'spots', eyes: 'dot', aura: 'none', scale: 0.9 },
    },
    {
      id: 'shade_2b', name: '披墨乌贼', el: ['shade'], base: { hp: 66, atk: 44, def: 64, spa: 94, spd: 78, spe: 70 },
      learn: [[1, 'shade_snuff'], [1, 'c_focus'], [22, 'shade_blot'], [32, 'shade_nightfall'], [40, 'shade_pilfer'], [46, 'shade_scissor'], [50, 'shade_ringdark']],
      evo: { to: 'shade_2c', lv: 52 }, rate: 120, expY: 142,
      desc: '裹着一件墨做的披风悬在半空，裙边轻轻翻卷。你盯着它的眼睛看久了，会忘记自己刚才要说什么。',
      look: { body: 'fish', c1: '#392f55', c2: '#cfc8de', c3: '#efe6b8', ears: 'fin', tail: 'fin', horn: 0, wings: 'fin', pattern: 'stripes', eyes: 'sleepy', aura: 'bubble', scale: 1 },
    },
    {
      id: 'shade_2c', name: '泼墨幻师', el: ['shade'], base: { hp: 82, atk: 52, def: 80, spa: 122, spd: 100, spe: 86 },
      learn: [[1, 'shade_snuff'], [1, 'shade_blot'], [32, 'shade_nightfall'], [40, 'shade_pilfer'], [46, 'shade_trail'], [52, 'shade_ringdark'], [60, 'shade_starless']],
      evo: null, rate: 120, expY: 204,
      desc: '臂端是两支不用蘸墨的笔，挥一笔，空中就多出一扇门。至于门后有什么，它每次都画得不一样。',
      look: { body: 'biped', c1: '#2a2340', c2: '#f0ebdf', c3: '#7c6fb0', ears: 'none', tail: 'none', horn: 1, wings: 'fin', pattern: 'none', eyes: 'sharp', aura: 'bubble', scale: 1.12 },
    },

    // ---- 稀有线：蚀灯蛾 → 无光蛾后 ----
    {
      id: 'shade_3a', name: '蚀灯蛾', el: ['shade'], base: { hp: 56, atk: 38, def: 50, spa: 80, spd: 62, spe: 64 },
      learn: [[1, 'c_scratch'], [1, 'shade_snuff'], [12, 'c_glare'], [24, 'shade_blot'], [34, 'shade_pilfer'], [42, 'shade_trail'], [48, 'shade_ringdark']],
      evo: { to: 'shade_3b', lv: 50 }, rate: 60, expY: 130,
      desc: '翅上两枚眼斑像被吃掉一半的月亮。别的蛾子扑向灯火，它一落下，灯火反倒往它身上靠。',
      look: { body: 'bird', c1: '#4b4460', c2: '#cfc9d6', c3: '#f3ecc0', ears: 'antenna', tail: 'short', horn: 0, wings: 'big', pattern: 'spots', eyes: 'dot', aura: 'dust', scale: 0.98 },
    },
    {
      id: 'shade_3b', name: '无光蛾后', el: ['shade'], base: { hp: 80, atk: 54, def: 74, spa: 118, spd: 98, spe: 96 },
      learn: [[1, 'shade_snuff'], [1, 'shade_blot'], [34, 'shade_pilfer'], [42, 'shade_trail'], [50, 'shade_ringdark'], [56, 'shade_nightfall'], [62, 'shade_starless']],
      evo: null, rate: 60, expY: 210,
      desc: '四翼张开，周围的光便一层层暗下去，只剩头顶那一圈冷环。镇上的人说，看见两轮月亮的夜晚，有一轮是它。',
      look: { body: 'bird', c1: '#2c263c', c2: '#8f88a4', c3: '#fdf6cf', ears: 'antenna', tail: 'long', horn: 3, wings: 'big', pattern: 'spots', eyes: 'sharp', aura: 'star', scale: 1.15 },
    },

    // ---- 幽幕星守护者（翼里裹着一片夜空，所以兼有星系） ----
    {
      id: 'shade_4x', name: '垂幕蝠王', el: ['shade', 'star'], base: { hp: 104, atk: 92, def: 96, spa: 122, spd: 104, spe: 82 },
      learn: [[1, 'shade_snuff'], [1, 'shade_graze'], [22, 'shade_blot'], [30, 'shade_scissor'], [36, 'shade_pilfer'], [42, 'star_nebula'], [48, 'shade_ringdark'], [62, 'shade_nightfall'], [66, 'shade_starless']],
      evo: null, rate: 20, expY: 250,
      desc: '幽幕星的守护者，倒悬在什么也没有的半空。双翼合着时是夜，张开时是夜的里面，里头只有一只睁着的眼睛。',
      look: { body: 'bird', c1: '#1e1930', c2: '#4b4168', c3: '#f6efc4', ears: 'long', tail: 'none', horn: 2, wings: 'big', pattern: 'none', eyes: 'sharp', aura: 'star', scale: 1.25 },
    },
  ];

  // 守护者幼体: built the way js/guardian_young.js builds the others (0.6 × guardian base, grows into the guardian)
  const X = list[list.length - 1], YLV = 60, half = {};
  Object.keys(X.base).forEach((k) => { half[k] = Math.round(X.base[k] * 0.6); });
  list.push({
    id: 'shade_4a', name: '裹翼蝠崽', el: X.el.slice(), base: half,
    learn: [[1, 'c_tackle']].concat(X.learn.filter((l) => l[0] <= YLV)),
    evo: { to: 'shade_4x', lv: YLV }, rate: 20, expY: 150, young: 1,
    desc: '倒挂着把自己裹成一枚花苞，只露两只耳尖和一只眼睛。它以为这样就没人看得见，你最好别拆穿。',
    look: Object.assign({}, X.look, { horn: 0, wings: 'small', eyes: 'dot', scale: 0.85 }),
  });
  G.addSpecies(list);

  // ---------- 特性与首领机制 ----------
  // `id` names the behaviour battle.js runs (ABILITY_FX); name and text are this line's own
  function register() {
    const A = G.ABILITIES, M = G.SPECIES_ABILITY;
    if (!A || !M) return false;
    A.shade_ambush = { id: 'thunderclap', name: '伏影', desc: '从暗处扑出的那一下最狠：每次登场后，第一次命中的伤害招式威力 ×1.5。', tell: '影子先动了，这一下快得看不清！' };
    A.shade_decoy = { id: 'bedrock', name: '墨替身', desc: '被打散的只是一团墨：体力全满时，即使受到致命的一击，也会以 1 点体力撑住。', tell: '散开的只是一团墨！' };
    A.shade_corona = { id: 'starcrown', name: '冷环', desc: '登场时头顶的光环缓缓亮起：特防提高 1 级。' };
    A.shade_curtain = { id: 'bristle', name: '夜幕压境', desc: '登场时四周骤然暗下，对手不敢上前，攻击降低 1 级。' };
    ['1a', '1b', '1c'].forEach((s) => { M['shade_' + s] = 'shade_ambush'; });
    ['2a', '2b', '2c'].forEach((s) => { M['shade_' + s] = 'shade_decoy'; });
    ['3a', '3b'].forEach((s) => { M['shade_' + s] = 'shade_corona'; });
    ['4a', '4x'].forEach((s) => { M['shade_' + s] = 'shade_curtain'; });
    if (G.BOSS_RULES) {
      G.BOSS_RULES.shade_4x = { kind: 'enrage', name: '揭幕', below: 0.5, stages: { spa: 1, spe: 1 },
        desc: '体力第一次跌破 50% 时双翼完全张开：特攻和速度各提高 1 级。' };
    }
    return true;
  }
  if (!register() && typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', register);
})();
