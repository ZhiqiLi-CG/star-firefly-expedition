// 影系 (shade) 数据：技能、星灵、特性与首领机制 —— 幽幕星 umbra
// Play identity: blind the foe (accuracy drops), cut its attack back down, and land critical hits, which ignore
// whatever defence it has built up.
// Species and moves need only core.js. Abilities and the guardian rule are registered as soon as js/abilities.js has run.
(function () {
  const G = window.G;

  G.addMoves([
    { id: 'shade_graze', name: LL('擦影', 'Shadow Graze'), el: 'shade', cat: 'phys', pow: 40, acc: 100, pp: 30, pri: 1, desc: LL('影子先从对手脚边擦过，疼痛才跟着到，必定先手。', 'The shadow brushes past the foe\'s feet first, and the pain follows. Always goes first.'), fx: [] },
    { id: 'shade_snuff', name: LL('吹灯', 'Snuff Out'), el: 'shade', cat: 'spec', pow: 45, acc: 100, pp: 30, pri: 0, desc: LL('呼地一口气，四周的光灭了一盏，有时会使对手命中下降。', 'One puff, and a light nearby goes out. Sometimes lowers the foe\'s accuracy.'), fx: [{ k: 'stage', stat: 'acc', n: -1, to: 'foe', ch: 20 }] },
    { id: 'shade_gnaw', name: LL('啃月', 'Moon Gnaw'), el: 'shade', cat: 'phys', pow: 55, acc: 100, pp: 25, pri: 0, desc: LL('在对手的影子上咬出一个缺口，容易击中要害。', 'Bites a notch out of the foe\'s shadow. Likely to land a critical hit.'), fx: [{ k: 'crit' }] },
    { id: 'shade_blot', name: LL('泼墨', 'Ink Splash'), el: 'shade', cat: 'spec', pow: 65, acc: 100, pp: 20, pri: 0, desc: LL('一掌浓墨当头泼下，时常糊住对手的眼睛，使其命中下降。', 'A palmful of thick ink, straight to the face. Often clouds the foe\'s eyes and lowers its accuracy.'), fx: [{ k: 'stage', stat: 'acc', n: -1, to: 'foe', ch: 30 }] },
    { id: 'shade_trail', name: LL('曳烟', 'Smoke Trail'), el: 'shade', cat: 'stat', pow: 0, acc: 0, pp: 15, pri: 0, desc: LL('化进一缕烟里绕场一周，提高自己的速度，也让对手更难打中。', 'Slips into a thread of smoke and circles the field, raising its own Speed and making itself harder to hit.'), fx: [{ k: 'stage', stat: 'spe', n: 1, to: 'self' }, { k: 'stage', stat: 'acc', n: -1, to: 'foe' }] },
    { id: 'shade_scissor', name: LL('剪影', 'Shadow Snip'), el: 'shade', cat: 'stat', pow: 0, acc: 100, pp: 15, pri: 0, desc: LL('把对手的影子剪短一截，它攒起来的气势也短了一截，攻击大幅下降。', 'Trims the foe\'s shadow, and its nerve along with it. Sharply lowers Attack.'), fx: [{ k: 'stage', stat: 'atk', n: -2, to: 'foe' }] },
    { id: 'shade_nightfall', name: LL('合幕', 'Curtain Fall'), el: 'shade', cat: 'stat', pow: 0, acc: 60, pp: 10, pri: 0, desc: LL('夜色像幕布一样缓缓合上，对手在黑暗里睡着了。', 'Night draws slowly shut like a curtain, and the foe falls asleep in the dark.'), fx: [{ k: 'status', s: 'sleep', to: 'foe' }] },
    { id: 'shade_pilfer', name: LL('偷光', 'Light Pilfer'), el: 'shade', cat: 'spec', pow: 65, acc: 100, pp: 15, pri: 0, desc: LL('从对手身上顺走一点亮光，藏进怀里，恢复造成伤害的一半。', 'Pockets a little of the foe\'s light, recovering half the damage dealt.'), fx: [{ k: 'drain', pct: 50 }] },
    { id: 'shade_behind', name: LL('身后有人', 'Behind You'), el: 'shade', cat: 'phys', pow: 80, acc: 100, pp: 15, pri: 0, desc: LL('对手刚想回头，已经晚了，容易击中要害。', 'The foe thinks of looking back. Too late. Likely to land a critical hit.'), fx: [{ k: 'crit' }] },
    { id: 'shade_twofold', name: LL('形影双至', 'Twofold Strike'), el: 'shade', cat: 'phys', pow: 45, acc: 95, pp: 10, pri: 0, desc: LL('本体在前，影子在后，各出一击，连续命中 2 次。', 'The body in front, the shadow behind, one blow each. Hits 2 times in a row.'), fx: [{ k: 'multi', min: 2, max: 2 }] },
    { id: 'shade_ringdark', name: LL('蚀环', 'Dark Ring'), el: 'shade', cat: 'spec', pow: 90, acc: 100, pp: 10, pri: 0, desc: LL('一圈黑日罩住对手，边缘亮得刺眼，有时会使其特攻下降。', 'A black sun closes around the foe, its rim painfully bright. Sometimes lowers its Spirit.'), fx: [{ k: 'stage', stat: 'spa', n: -1, to: 'foe', ch: 20 }] },
    { id: 'shade_moongulp', name: LL('吞月', 'Moongulp'), el: 'shade', cat: 'phys', pow: 115, acc: 85, pp: 5, pri: 0, desc: LL('张口把天上那点光一并吞下，四下骤暗，有时会使对手命中下降。', 'Opens wide and swallows what light the sky had left. In the sudden dark, the foe\'s accuracy sometimes drops.'), fx: [{ k: 'stage', stat: 'acc', n: -1, to: 'foe', ch: 30 }] },
    { id: 'shade_starless', name: LL('无星之夜', 'Starless Night'), el: 'shade', cat: 'spec', pow: 120, acc: 85, pp: 5, pri: 0, desc: LL('展开一片连星星都没有的夜空压下去，之后自己的特攻会下降。', 'Unrolls a night sky without a single star and brings it down. The user\'s Spirit falls afterward.'), fx: [{ k: 'stage', stat: 'spa', n: -1, to: 'self' }] },
  ]);

  const list = [
    // ---- 常见线：瘦影豺 → 烟鬃豺 → 噬月豺王 ----
    {
      id: 'shade_1a', name: LL('瘦影豺', 'Slinkal'), el: ['shade'], base: { hp: 44, atk: 62, def: 40, spa: 38, spd: 40, spe: 76 },
      learn: [[1, 'c_scratch'], [1, 'shade_graze'], [10, 'c_glare'], [20, 'shade_gnaw'], [30, 'c_guardbreak'], [38, 'shade_trail'], [44, 'shade_behind']],
      evo: { to: 'shade_1b', lv: 41 }, rate: 190, expY: 64,
      desc: LL('耳朵比脸还大，尾巴是一缕散不开的烟。它总走在路灯照不到的那一侧，和行人保持着同样的步子。', 'Its ears are bigger than its face, and its tail is a wisp of smoke that never quite clears. It keeps to the side of the road the streetlamps miss, matching the pace of whoever is walking.'),
      look: { body: 'quad', c1: '#3b3452', c2: '#e8e2d4', c3: '#8d84a8', ears: 'long', tail: 'flame', horn: 0, wings: 'none', pattern: 'none', eyes: 'sharp', aura: 'none', scale: 0.95 },
    },
    {
      id: 'shade_1b', name: LL('烟鬃豺', 'Smokal'), el: ['shade'], base: { hp: 60, atk: 88, def: 56, spa: 50, spd: 56, spe: 100 },
      learn: [[1, 'shade_graze'], [1, 'c_scratch'], [20, 'shade_gnaw'], [30, 'c_guardbreak'], [38, 'shade_trail'], [44, 'shade_behind'], [49, 'shade_scissor']],
      evo: { to: 'shade_1c', lv: 51 }, rate: 190, expY: 126,
      desc: LL('鬃毛化成了向后流淌的烟，尾巴分成两缕。跑起来时腿上的白环连成一线，像有人在暗处划了根火柴。', 'Its mane has turned to smoke streaming backward, and its tail has split in two. When it runs, the white rings on its legs blur into one line, like someone striking a match in the dark.'),
      look: { body: 'quad', c1: '#2f2945', c2: '#dcd6ca', c3: '#a49bc0', ears: 'long', tail: 'flame', horn: 0, wings: 'none', pattern: 'stripes', eyes: 'sharp', aura: 'dust', scale: 1.02 },
    },
    {
      id: 'shade_1c', name: LL('噬月豺王', 'Eclipsal'), el: ['shade'], base: { hp: 78, atk: 112, def: 70, spa: 62, spd: 74, spe: 110 },
      learn: [[1, 'shade_graze'], [44, 'shade_behind'], [49, 'shade_scissor'], [51, 'shade_twofold'], [58, 'shade_moongulp']],
      evo: null, rate: 190, expY: 204,
      desc: LL('双耳弯成两片月牙刃，背后立着另一个它。胸口那轮白月缺了一角，没人知道是谁咬的，它也从不解释。', 'Its ears curve into two crescent blades, and another of itself stands behind it. The white moon on its chest has a piece missing. No one knows who took the bite, and it has never explained.'),
      look: { body: 'quad', c1: '#231e36', c2: '#efe9d2', c3: '#b7add6', ears: 'point', tail: 'flame', horn: 2, wings: 'none', pattern: 'belly', eyes: 'sharp', aura: 'dust', scale: 1.12 },
    },

    // ---- 少见线：墨囊仔 → 披墨乌贼 → 泼墨幻师 ----
    {
      id: 'shade_2a', name: LL('墨囊仔', 'Blottle'), el: ['shade'], base: { hp: 48, atk: 36, def: 48, spa: 62, spd: 54, spe: 54 },
      learn: [[1, 'c_tackle'], [1, 'shade_snuff'], [10, 'c_focus'], [22, 'shade_blot'], [32, 'shade_nightfall'], [40, 'shade_pilfer']],
      evo: { to: 'shade_2b', lv: 42 }, rate: 120, expY: 88,
      desc: LL('用四条短触手走路，囊尖永远挂着一滴将落未落的墨。它走过的石板上，会留下一行没人看得懂的字。', 'It walks on four short tentacles, with a drop of ink always about to fall from the tip of its sac. On the flagstones it crosses, it leaves a line of writing no one can read.'),
      look: { body: 'blob', c1: '#4a3f68', c2: '#d9d3e4', c3: '#1f1a2e', ears: 'antenna', tail: 'none', horn: 0, wings: 'none', pattern: 'spots', eyes: 'dot', aura: 'none', scale: 0.9 },
    },
    {
      id: 'shade_2b', name: LL('披墨乌贼', 'Blotcape'), el: ['shade'], base: { hp: 66, atk: 44, def: 64, spa: 94, spd: 78, spe: 70 },
      learn: [[1, 'shade_snuff'], [1, 'c_focus'], [22, 'shade_blot'], [32, 'shade_nightfall'], [40, 'shade_pilfer'], [46, 'shade_scissor'], [50, 'shade_ringdark']],
      evo: { to: 'shade_2c', lv: 52 }, rate: 120, expY: 142,
      desc: LL('裹着一件墨做的披风悬在半空，裙边轻轻翻卷。你盯着它的眼睛看久了，会忘记自己刚才要说什么。', 'It hangs in midair in a cape made of ink, the hem slowly curling. Look into its eyes too long and you forget what you were about to say.'),
      look: { body: 'fish', c1: '#392f55', c2: '#cfc8de', c3: '#efe6b8', ears: 'fin', tail: 'fin', horn: 0, wings: 'fin', pattern: 'stripes', eyes: 'sleepy', aura: 'bubble', scale: 1 },
    },
    {
      id: 'shade_2c', name: LL('泼墨幻师', 'Blotmancer'), el: ['shade'], base: { hp: 82, atk: 52, def: 80, spa: 122, spd: 100, spe: 86 },
      learn: [[1, 'shade_snuff'], [1, 'shade_blot'], [32, 'shade_nightfall'], [40, 'shade_pilfer'], [46, 'shade_trail'], [52, 'shade_ringdark'], [60, 'shade_starless']],
      evo: null, rate: 120, expY: 204,
      desc: LL('臂端是两支不用蘸墨的笔，挥一笔，空中就多出一扇门。至于门后有什么，它每次都画得不一样。', 'Its arms end in two brushes that never need dipping. One stroke, and there is a new door in the air. As for what lies behind it, it paints something different every time.'),
      look: { body: 'biped', c1: '#2a2340', c2: '#f0ebdf', c3: '#7c6fb0', ears: 'none', tail: 'none', horn: 1, wings: 'fin', pattern: 'none', eyes: 'sharp', aura: 'bubble', scale: 1.12 },
    },

    // ---- 稀有线：蚀灯蛾 → 无光蛾后 ----
    {
      id: 'shade_3a', name: LL('蚀灯蛾', 'Dimoth'), el: ['shade'], base: { hp: 56, atk: 38, def: 50, spa: 80, spd: 62, spe: 64 },
      learn: [[1, 'c_scratch'], [1, 'shade_snuff'], [12, 'c_glare'], [24, 'shade_blot'], [34, 'shade_pilfer'], [42, 'shade_trail'], [48, 'shade_ringdark']],
      evo: { to: 'shade_3b', lv: 50 }, rate: 60, expY: 130,
      desc: LL('翅上两枚眼斑像被吃掉一半的月亮。别的蛾子扑向灯火，它一落下，灯火反倒往它身上靠。', 'The eyespots on its wings look like half-eaten moons. Other moths fly to the lamplight. When this one lands, the lamplight leans toward it.'),
      look: { body: 'bird', c1: '#4b4460', c2: '#cfc9d6', c3: '#f3ecc0', ears: 'antenna', tail: 'short', horn: 0, wings: 'big', pattern: 'spots', eyes: 'dot', aura: 'dust', scale: 0.98 },
    },
    {
      id: 'shade_3b', name: LL('无光蛾后', 'Noctempress'), el: ['shade'], base: { hp: 80, atk: 54, def: 74, spa: 118, spd: 98, spe: 96 },
      learn: [[1, 'shade_snuff'], [1, 'shade_blot'], [34, 'shade_pilfer'], [42, 'shade_trail'], [50, 'shade_ringdark'], [56, 'shade_nightfall'], [62, 'shade_starless']],
      evo: null, rate: 60, expY: 210,
      desc: LL('四翼张开，周围的光便一层层暗下去，只剩头顶那一圈冷环。镇上的人说，看见两轮月亮的夜晚，有一轮是它。', 'When its four wings open, the light around it dims layer by layer until only the cold ring above its head is left. The townsfolk say that on nights with two moons, one of them is it.'),
      look: { body: 'bird', c1: '#2c263c', c2: '#8f88a4', c3: '#fdf6cf', ears: 'antenna', tail: 'long', horn: 3, wings: 'big', pattern: 'spots', eyes: 'sharp', aura: 'star', scale: 1.15 },
    },

    // ---- 幽幕星守护者（翼里裹着一片夜空，所以兼有星系） ----
    {
      id: 'shade_4x', name: LL('垂幕蝠王', 'Shroudsire'), el: ['shade', 'star'], base: { hp: 104, atk: 92, def: 96, spa: 122, spd: 104, spe: 82 },
      learn: [[1, 'shade_snuff'], [1, 'shade_graze'], [22, 'shade_blot'], [30, 'shade_scissor'], [36, 'shade_pilfer'], [42, 'star_nebula'], [48, 'shade_ringdark'], [62, 'shade_nightfall'], [66, 'shade_starless']],
      evo: null, rate: 20, expY: 250,
      desc: LL('幽幕星的守护者，倒悬在什么也没有的半空。双翼合着时是夜，张开时是夜的里面，里头只有一只睁着的眼睛。', 'Umbra\'s guardian, hanging upside down from nothing at all in midair. Closed, its wings are the night. Open, they are the inside of the night, and all there is in there is one open eye.'),
      look: { body: 'bird', c1: '#1e1930', c2: '#4b4168', c3: '#f6efc4', ears: 'long', tail: 'none', horn: 2, wings: 'big', pattern: 'none', eyes: 'sharp', aura: 'star', scale: 1.25 },
    },
  ];

  // 守护者幼体: built the way js/guardian_young.js builds the others (0.6 × guardian base, grows into the guardian)
  const X = list[list.length - 1], YLV = 60, half = {};
  Object.keys(X.base).forEach((k) => { half[k] = Math.round(X.base[k] * 0.6); });
  list.push({
    id: 'shade_4a', name: LL('裹翼蝠崽', 'Shroudpup'), el: X.el.slice(), base: half,
    learn: [[1, 'c_tackle']].concat(X.learn.filter((l) => l[0] <= YLV)),
    evo: { to: 'shade_4x', lv: YLV }, rate: 20, expY: 150, young: 1,
    desc: LL('倒挂着把自己裹成一枚花苞，只露两只耳尖和一只眼睛。它以为这样就没人看得见，你最好别拆穿。', 'It hangs upside down wrapped up like a flower bud, with only two ear tips and one eye showing. It believes no one can see it this way. Best not to say anything.'),
    look: Object.assign({}, X.look, { horn: 0, wings: 'small', eyes: 'dot', scale: 0.85 }),
  });
  G.addSpecies(list);

  // ---------- 特性与首领机制 ----------
  // `id` names the behaviour battle.js runs (ABILITY_FX); name and text are this line's own
  function register() {
    const A = G.ABILITIES, M = G.SPECIES_ABILITY;
    if (!A || !M) return false;
    A.shade_ambush = { id: 'thunderclap', name: LL('伏影', 'Lurking Shadow'), desc: LL('从暗处扑出的那一下最狠：每次登场后，第一次命中的伤害招式威力 ×1.5。', 'The leap out of the dark is the worst of it: after each entry, its first damaging move to land has ×1.5 power.'), tell: LL('影子先动了，这一下快得看不清！', 'The shadow moved first. That one was too fast to see!') };
    A.shade_decoy = { id: 'bedrock', name: LL('墨替身', 'Ink Double'), desc: LL('被打散的只是一团墨：体力全满时，即使受到致命的一击，也会以 1 点体力撑住。', 'What scattered was only a blot of ink: at full HP, it survives even a knockout blow with 1 HP left.'), tell: LL('散开的只是一团墨！', 'It was only a blot of ink that scattered!') };
    A.shade_corona = { id: 'starcrown', name: LL('冷环', 'Cold Halo'), desc: LL('登场时头顶的光环缓缓亮起：特防提高 1 级。', 'The ring above its head slowly lights up on entry, raising its Ward by 1 stage.') };
    A.shade_curtain = { id: 'bristle', name: LL('夜幕压境', 'Looming Night'), desc: LL('登场时四周骤然暗下，对手不敢上前，攻击降低 1 级。', 'Everything goes dark on entry and the foe shrinks back, lowering its Attack by 1 stage.') };
    ['1a', '1b', '1c'].forEach((s) => { M['shade_' + s] = 'shade_ambush'; });
    ['2a', '2b', '2c'].forEach((s) => { M['shade_' + s] = 'shade_decoy'; });
    ['3a', '3b'].forEach((s) => { M['shade_' + s] = 'shade_corona'; });
    ['4a', '4x'].forEach((s) => { M['shade_' + s] = 'shade_curtain'; });
    if (G.BOSS_RULES) {
      G.BOSS_RULES.shade_4x = { kind: 'enrage', name: LL('揭幕', 'Curtain Rise'), below: 0.5, stages: { spa: 1, spe: 1 },
        desc: LL('体力第一次跌破 50% 时双翼完全张开：特攻和速度各提高 1 级。', 'The first time its HP falls below 50%, its wings open all the way: Spirit and Speed each rise by 1 stage.') };
    }
    return true;
  }
  if (!register() && typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', register);
})();
