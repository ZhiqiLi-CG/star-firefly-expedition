// 毒系 (venom) 数据：技能、星灵、特性与首领机制 —— 腐沼星 mire
// Play identity: poison, then outlast. Stat wearing-down, healing, slow bulky bodies (and one fast stinger line).
// Species and moves need only core.js. Abilities and the guardian rule are registered as soon as js/abilities.js has run.
(function () {
  const G = window.G;

  G.addMoves([
    { id: 'venom_drool', name: LL('甩涎', 'Drool Fling'), el: 'venom', cat: 'spec', pow: 40, acc: 100, pp: 35, pri: 0, desc: LL('甩出一串黏糊糊的绿涎，偶尔会让对手中毒。', 'Flings a string of sticky green drool that occasionally poisons the foe.'), fx: [{ k: 'status', s: 'poison', to: 'foe', ch: 10 }] },
    { id: 'venom_nibble', name: LL('酸啮', 'Sour Nibble'), el: 'venom', cat: 'phys', pow: 45, acc: 100, pp: 30, pri: 0, desc: LL('轻轻啃一口，留下一圈发软的牙印，有时使对手防御下降。', "A light bite that leaves a ring of softened tooth marks and sometimes lowers the foe's Defense."), fx: [{ k: 'stage', stat: 'def', n: -1, to: 'foe', ch: 20 }] },
    { id: 'venom_seep', name: LL('渗骨', 'Bone Seep'), el: 'venom', cat: 'stat', pow: 0, acc: 90, pp: 15, pri: 0, desc: LL('毒意顺着影子爬上去，对手察觉时已经中毒了。', 'Venom creeps up along the shadow. By the time the foe notices, it is already poisoned.'), fx: [{ k: 'status', s: 'poison', to: 'foe' }] },
    { id: 'venom_wilt', name: LL('蔫气', 'Wilting Haze'), el: 'venom', cat: 'stat', pow: 0, acc: 100, pp: 20, pri: 0, desc: LL('吐出一团闷热的雾，花草低头，对手的攻击和特攻也跟着下降。', "Breathes out a muggy haze. Flowers droop, and so do the foe's Attack and Spirit."), fx: [{ k: 'stage', stat: 'atk', n: -1, to: 'foe' }, { k: 'stage', stat: 'spa', n: -1, to: 'foe' }] },
    { id: 'venom_needles', name: LL('乱针', 'Needle Flurry'), el: 'venom', cat: 'phys', pow: 25, acc: 95, pp: 20, pri: 0, desc: LL('细针又急又密，一次扎中 2 到 5 下。', 'Fine needles, fast and thick, that strike 2 to 5 times.'), fx: [{ k: 'multi', min: 2, max: 5 }] },
    { id: 'venom_lacquer', name: LL('化漆', 'Melting Lacquer'), el: 'venom', cat: 'spec', pow: 55, acc: 100, pp: 20, pri: 0, desc: LL('一层亮晶晶的黏液裹上去，再硬的护壳也慢慢化开，半数时候会降低特防。', 'A coat of glossy slime that slowly dissolves even the hardest shell. Lowers Ward half the time.'), fx: [{ k: 'stage', stat: 'spd', n: -1, to: 'foe', ch: 50 }] },
    { id: 'venom_barb', name: LL('倒钩', 'Barbed Hook'), el: 'venom', cat: 'phys', pow: 70, acc: 100, pp: 15, pri: 0, desc: LL('扎进去容易，拔出来难。有三成机会让对手中毒。', 'Easy in, hard out. Has a 30% chance to poison the foe.'), fx: [{ k: 'status', s: 'poison', to: 'foe', ch: 30 }] },
    { id: 'venom_urn', name: LL('入瓮', 'Into the Urn'), el: 'venom', cat: 'spec', pow: 65, acc: 100, pp: 15, pri: 0, desc: LL('把对手的力气引进瓮里慢慢消化，恢复造成伤害的一半。', "Draws the foe's strength into the urn to digest at leisure, recovering half the damage dealt."), fx: [{ k: 'drain', pct: 50 }] },
    { id: 'venom_mudbath', name: LL('沼泥浴', 'Bog Bath'), el: 'venom', cat: 'stat', pow: 0, acc: 0, pp: 10, pri: 0, desc: LL('往暖烘烘的泥里一躺，恢复三分之一的体力，裹上的泥还能提高特防。', 'Lies back in warm mud to recover a third of its HP. The coating raises Ward, too.'), fx: [{ k: 'heal', pct: 33 }, { k: 'stage', stat: 'spd', n: 1, to: 'self' }] },
    { id: 'venom_sporefall', name: LL('落孢如雨', 'Sporefall'), el: 'venom', cat: 'spec', pow: 85, acc: 100, pp: 10, pri: 0, desc: LL('发光的孢子静静落满全场，落在谁身上，谁就可能中毒。', 'Glowing spores settle quietly over the field and may poison whoever they land on.'), fx: [{ k: 'status', s: 'poison', to: 'foe', ch: 20 }] },
    { id: 'venom_pierce', name: LL('隙中针', 'Chink Needle'), el: 'venom', cat: 'phys', pow: 90, acc: 95, pp: 10, pri: 0, desc: LL('只等护甲露出一条缝，一针就够，容易击中要害。', 'Waits for a chink in the armor; one needle is enough. Often lands a critical hit.'), fx: [{ k: 'crit' }] },
    { id: 'venom_thousand', name: LL('万针归一', 'Thousand as One'), el: 'venom', cat: 'phys', pow: 115, acc: 85, pp: 5, pri: 0, desc: LL('所有的刺指向同一个点，扎透之后对手的防御常会下降。', 'Every sting aimed at a single point. Once pierced, the foe often loses Defense.'), fx: [{ k: 'stage', stat: 'def', n: -1, to: 'foe', ch: 30 }] },
    { id: 'venom_deluge', name: LL('倾沼', 'Swamp Deluge'), el: 'venom', cat: 'spec', pow: 115, acc: 80, pp: 5, pri: 0, desc: LL('把整片沼泽掀起来倒下去，被浇透的对手多半会中毒。', 'Lifts the whole swamp and tips it over. A drenched foe has a good chance of being poisoned.'), fx: [{ k: 'status', s: 'poison', to: 'foe', ch: 40 }] },
  ]);

  const list = [
    // ---- 常见线：涎囊蜥 → 双囊蝾 → 沼冠蝾王 ----
    {
      id: 'venom_1a', name: LL('涎囊蜥', 'Dripnewt'), el: ['venom'], base: { hp: 55, atk: 38, def: 46, spa: 58, spd: 58, spe: 45 },
      learn: [[1, 'c_tackle'], [1, 'venom_drool'], [6, 'c_growl'], [10, 'venom_seep'], [15, 'venom_lacquer'], [20, 'c_focus']],
      evo: { to: 'venom_1b', lv: 17 }, rate: 190, expY: 62,
      desc: LL('喉下挂着一只透亮的涎囊，里面的绿液随呼吸一明一暗。它紧张时会咕咚咽一口，囊里便少一截光。', 'A clear drool sac hangs beneath its throat, the green liquid inside brightening and dimming with each breath. When nervous it gulps, and the sac loses a little of its light.'),
      look: { body: 'quad', c1: '#6f4a78', c2: '#b9d65a', c3: '#d8f07a', ears: 'none', tail: 'long', horn: 0, wings: 'none', pattern: 'spots', eyes: 'dot', aura: 'none', scale: 0.92 },
    },
    {
      id: 'venom_1b', name: LL('双囊蝾', 'Twinnewt'), el: ['venom'], base: { hp: 75, atk: 50, def: 64, spa: 84, spd: 80, spe: 55 },
      learn: [[1, 'venom_drool'], [1, 'c_growl'], [10, 'venom_seep'], [15, 'venom_lacquer'], [21, 'venom_urn'], [27, 'venom_wilt'], [32, 'venom_sporefall']],
      evo: { to: 'venom_1c', lv: 32 }, rate: 190, expY: 122,
      desc: LL('两肩各长出一只囊，一只存毒，一只存解药。它自己偶尔也会记混，所以脾气总是很小心。', 'A sac grows on each shoulder, one for venom and one for the antidote. Now and then it forgets which is which, so it is careful about everything.'),
      look: { body: 'quad', c1: '#5d3d6b', c2: '#a9c94f', c3: '#e06aa6', ears: 'fin', tail: 'fin', horn: 0, wings: 'none', pattern: 'spots', eyes: 'sharp', aura: 'bubble', scale: 1 },
    },
    {
      id: 'venom_1c', name: LL('沼冠蝾王', 'Crownewt'), el: ['venom'], base: { hp: 96, atk: 62, def: 84, spa: 112, spd: 104, spe: 64 },
      learn: [[1, 'venom_drool'], [10, 'venom_seep'], [21, 'venom_urn'], [32, 'venom_sporefall'], [48, 'venom_deluge']],
      evo: null, rate: 190, expY: 200,
      desc: LL('外鳃像珊瑚一样长成了王冠，帆尾拖过的水面会留下一道发亮的绿痕。沼里的水是清是浊，由它说了算。', 'Its gills have grown into a crown like coral, and its sail tail leaves a glowing green trail on the water. Whether the bog runs clear or cloudy is its decision.'),
      look: { body: 'quad', c1: '#472f58', c2: '#94b844', c3: '#f07ab0', ears: 'fin', tail: 'fin', horn: 3, wings: 'none', pattern: 'spots', eyes: 'sharp', aura: 'bubble', scale: 1.1 },
    },

    // ---- 少见线：鬼伞菇 → 链孢菇灯 → 腐冠菌主 ----
    {
      id: 'venom_2a', name: LL('鬼伞菇', 'Lurkcap'), el: ['venom'], base: { hp: 52, atk: 44, def: 62, spa: 54, spd: 60, spe: 30 },
      learn: [[1, 'c_tackle'], [1, 'venom_drool'], [10, 'venom_seep'], [15, 'venom_lacquer'], [22, 'venom_urn']],
      evo: { to: 'venom_2b', lv: 18 }, rate: 120, expY: 82,
      desc: LL('伞盖压得很低，只露出两点眼光。天黑后它会换个地方站着，害得赶路人总以为自己走错了岔口。', 'It wears its cap low, with only two points of light showing beneath. After dark it goes and stands somewhere else, and travelers think they have taken the wrong fork.'),
      look: { body: 'biped', c1: '#7c5a86', c2: '#e4dcc6', c3: '#a6cf4c', ears: 'none', tail: 'none', horn: 1, wings: 'none', pattern: 'spots', eyes: 'sleepy', aura: 'none', scale: 0.9 },
    },
    {
      id: 'venom_2b', name: LL('链孢菇灯', 'Lanterncap'), el: ['venom'], base: { hp: 74, atk: 54, def: 84, spa: 76, spd: 82, spe: 40 },
      learn: [[1, 'venom_drool'], [1, 'venom_seep'], [16, 'venom_urn'], [22, 'venom_wilt'], [28, 'c_rest'], [34, 'venom_sporefall']],
      evo: { to: 'venom_2c', lv: 34 }, rate: 120, expY: 138,
      desc: LL('三顶伞盖共用一副身子，中间那顶亮着孢子灯。左右两顶总在争论该往哪边走，最后听灯的。', 'Three caps share one body, and the middle one carries a spore lantern. The left and right caps always argue over which way to go. In the end they follow the lantern.'),
      look: { body: 'biped', c1: '#65466f', c2: '#d9d0b8', c3: '#c7f05e', ears: 'none', tail: 'none', horn: 3, wings: 'none', pattern: 'spots', eyes: 'sharp', aura: 'leaf', scale: 1 },
    },
    {
      id: 'venom_2c', name: LL('腐冠菌主', 'Blightcap'), el: ['venom'], base: { hp: 90, atk: 64, def: 104, spa: 102, spd: 102, spe: 48 },
      learn: [[1, 'venom_drool'], [1, 'venom_seep'], [16, 'venom_wilt'], [21, 'venom_urn'], [34, 'venom_sporefall'], [42, 'venom_mudbath'], [50, 'venom_deluge']],
      evo: null, rate: 120, expY: 202,
      desc: LL('头上的菌阶一年只长一层，它的帽子已经高得数不清。菌丝垂幕拂过的倒木，来年都会长出新的林子。', 'Its cap adds a single tier each year, and there are now too many to count. Every fallen log its curtain of threads brushes past will be a new grove by next year.'),
      look: { body: 'biped', c1: '#4c3557', c2: '#cfc4a6', c3: '#9fc93f', ears: 'none', tail: 'long', horn: 3, wings: 'none', pattern: 'stripes', eyes: 'sharp', aura: 'leaf', scale: 1.15 },
    },

    // ---- 稀有线：针尾蝎蝇 → 千针蝎后 ----
    {
      id: 'venom_3a', name: LL('针尾蝎蝇', 'Needlefly'), el: ['venom'], base: { hp: 52, atk: 78, def: 52, spa: 42, spd: 48, spe: 78 },
      learn: [[1, 'venom_nibble'], [8, 'c_quick'], [14, 'venom_needles'], [18, 'c_glare'], [25, 'venom_barb']],
      evo: { to: 'venom_3b', lv: 27 }, rate: 60, expY: 122,
      desc: LL('尾巴卷成一个问号，长喙像一支细笔。它停在哪片叶子上，哪片叶子就会先抖一下。', 'Its tail curls into a question mark, and its long beak is as fine as a pen. Whichever leaf it lands on trembles first.'),
      look: { body: 'bird', c1: '#5a3c50', c2: '#d6c890', c3: '#b7e04c', ears: 'antenna', tail: 'long', horn: 0, wings: 'small', pattern: 'stripes', eyes: 'sharp', aura: 'wind', scale: 0.95 },
    },
    {
      id: 'venom_3b', name: LL('千针蝎后', 'Needlequeen'), el: ['venom'], base: { hp: 74, atk: 118, def: 82, spa: 58, spd: 76, spe: 112 },
      learn: [[1, 'venom_nibble'], [1, 'c_quick'], [14, 'venom_needles'], [19, 'venom_barb'], [27, 'venom_seep'], [36, 'venom_pierce'], [48, 'venom_thousand']],
      evo: null, rate: 60, expY: 208,
      desc: LL('玻璃似的薄翅一振，双尾针便同时抬起。它从不刺第二回，不是仁慈，是没有必要。', "One beat of its glassy wings and both tail stings rise together. It never stings twice. That isn't mercy; there is simply no need."),
      look: { body: 'bird', c1: '#3f2c44', c2: '#c9b878', c3: '#c4f04e', ears: 'antenna', tail: 'bolt', horn: 2, wings: 'big', pattern: 'stripes', eyes: 'sharp', aura: 'wind', scale: 1.12 },
    },

    // ---- 腐沼星守护者（扎根水底的瓶草，所以兼有苔系） ----
    {
      id: 'venom_4x', name: LL('万涎沼母', 'Miremother'), el: ['venom', 'moss'], base: { hp: 122, atk: 84, def: 104, spa: 118, spd: 112, spe: 60 },
      learn: [[1, 'venom_drool'], [1, 'venom_seep'], [14, 'venom_lacquer'], [24, 'venom_urn'], [26, 'venom_wilt'], [32, 'moss_bloom'], [38, 'venom_sporefall'], [46, 'venom_mudbath'], [54, 'venom_deluge']],
      evo: null, rate: 20, expY: 250,
      desc: LL('腐沼星的守护者，三只巨瓶各有各的脾气：一只装雨，一只装毒，一只从来不肯打开给人看。', 'The guardian of Mire. Each of its three great urns has a temper of its own: one holds rain, one holds venom, and one has never let anybody look inside.'),
      look: { body: 'serpent', c1: '#5a7a4a', c2: '#c06aa0', c3: '#cbe860', ears: 'leaf', tail: 'leaf', horn: 3, wings: 'none', pattern: 'spots', eyes: 'sleepy', aura: 'bubble', scale: 1.2 },
    },
  ];

  // 守护者幼体: built the way js/guardian_young.js builds the others (0.6 × guardian base, grows into the guardian)
  const X = list[list.length - 1], YLV = 40, half = {};
  Object.keys(X.base).forEach((k) => { half[k] = Math.round(X.base[k] * 0.6); });
  list.push({
    id: 'venom_4a', name: LL('独瓶芽', 'Pitchling'), el: X.el.slice(), base: half,
    learn: [[1, 'c_tackle']].concat(X.learn.filter((l) => l[0] <= YLV)),
    evo: { to: 'venom_4x', lv: YLV }, rate: 20, expY: 150, young: 1,
    desc: LL('一只小瓶子顶着歪歪的盖，用两片叶子啪嗒啪嗒地走。下雨天它就仰起头接水，接满了会得意地打个嗝。', 'A little pitcher with a crooked lid that pads about on two leaves. When it rains it tips its head back to catch the water, and once full it gives a proud little burp.'),
    look: Object.assign({}, X.look, { horn: 0, scale: 0.85 }),
  });
  G.addSpecies(list);

  // ---------- 特性与首领机制 ----------
  // `id` names the behaviour battle.js runs (ABILITY_FX); name and text are this line's own
  function register() {
    const A = G.ABILITIES, M = G.SPECIES_ABILITY;
    if (!A || !M) return false;
    A.venom_balm = { id: 'breathlight', name: LL('解药囊', 'Antidote Pouch'), desc: LL('自己酿的解药自己先尝：每回合结束时恢复最大体力的 1/16。', 'It tastes its own antidote first: recovers 1/16 of max HP at the end of each turn.') };
    A.venom_mycel = { id: 'quicksand', name: LL('缠足菌丝', 'Snaring Mycelium'), desc: LL('登场时菌丝悄悄爬满地面，使对手的速度降低 1 级。', "Threads quietly cover the ground on entry, lowering the foe's Speed by 1 stage.") };
    A.venom_aim = { id: 'hawkeye', name: LL('寻隙', 'Gap Finder'), desc: LL('尾针总能找到那条缝：招式的命中率 ×1.3。', 'Its sting always finds the gap: move accuracy ×1.3.') };
    A.venom_bogroot = { id: 'deeproot', name: LL('沼底老根', 'Old Bog Roots'), desc: LL('根系铺满整片沼底：能力不会被对手降低，每回合结束时恢复最大体力的 1/16。', 'Its roots cover the whole bog floor: foes cannot lower its stats, and it recovers 1/16 of max HP at the end of each turn.') };
    ['1a', '1b', '1c'].forEach((s) => { M['venom_' + s] = 'venom_balm'; });
    ['2a', '2b', '2c'].forEach((s) => { M['venom_' + s] = 'venom_mycel'; });
    ['3a', '3b'].forEach((s) => { M['venom_' + s] = 'venom_aim'; });
    ['4a', '4x'].forEach((s) => { M['venom_' + s] = 'venom_bogroot'; });
    if (G.BOSS_RULES) {
      G.BOSS_RULES.venom_4x = { kind: 'absorb', name: LL('三瓶纳光', 'Three Urns of Light'), stat: 'spa', n: 1,
        desc: LL('每当你的星灵倒下，瓶盖就开合一次，把散落的光收进瓶中：特攻提高 1 级。', 'Each time one of your Lumens falls, a lid opens and shuts, gathering the scattered light into an urn: Spirit rises by 1 stage.') };
    }
    return true;
  }
  if (!register() && typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', register);
})();
