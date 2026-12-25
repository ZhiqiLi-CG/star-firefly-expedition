// 鸣系 (chime) 数据：技能、星灵、特性与首领机制 —— 鸣砂星 sona
// Play identity: rhythm. Many-hit moves, flinches that break the foe's beat, tuning up before the finale.
// Species and moves need only core.js. Abilities and the guardian rule are registered as soon as js/abilities.js has run.
(function () {
  const G = window.G;

  G.addMoves([
    { id: 'chime_ting', name: LL('叩铃', 'Bell Tap'), el: 'chime', cat: 'spec', pow: 40, acc: 100, pp: 35, pri: 0, desc: LL('轻轻一叩，清亮的一声直直撞在对手额头上。', 'One light tap, and a clear note strikes the foe square on the forehead.'), fx: [] },
    { id: 'chime_offbeat', name: LL('抢拍', 'Jump the Beat'), el: 'chime', cat: 'phys', pow: 40, acc: 100, pp: 30, pri: 1, desc: LL('不等上一拍落地就踏了出去，必定先手。', 'Steps out before the last beat has landed. Always goes first.'), fx: [] },
    { id: 'chime_pluck', name: LL('拨弦', 'String Pluck'), el: 'chime', cat: 'spec', pow: 25, acc: 95, pp: 20, pri: 0, desc: LL('指尖滚过一排弦，每根弦都弹出一道音刃，命中 2 到 5 下。', 'Runs its fingers across a row of strings, and each throws off a blade of sound. Hits 2 to 5 times.'), fx: [{ k: 'multi', min: 2, max: 5 }] },
    { id: 'chime_patter', name: LL('碎步点', 'Patter Step'), el: 'chime', cat: 'phys', pow: 20, acc: 95, pp: 20, pri: 0, desc: LL('蹄尖敲出一串细碎的鼓点，命中 3 到 4 下。', 'Taps out a flurry of tiny beats with its hooves. Hits 3 to 4 times.'), fx: [{ k: 'multi', min: 3, max: 4 }] },
    { id: 'chime_membrane', name: LL('震膜', 'Drumskin Thrum'), el: 'chime', cat: 'spec', pow: 60, acc: 100, pp: 20, pri: 0, desc: LL('鼓膜猛地一绷，闷响钻进对手胸口，时常让它畏缩。', 'Pulls its drumskin tight and sends a dull thud into the foe\'s chest. Often makes it flinch.'), fx: [{ k: 'flinch', ch: 30 }] },
    { id: 'chime_tuneup', name: LL('定弦', 'Tune Up'), el: 'chime', cat: 'stat', pow: 0, acc: 0, pp: 15, pri: 0, desc: LL('侧耳听准一个音，把自己调到最好的状态，提高特攻和速度。', 'Listens for one true note and tunes itself to its best, raising its Spirit and Speed.'), fx: [{ k: 'stage', stat: 'spa', n: 1, to: 'self' }, { k: 'stage', stat: 'spe', n: 1, to: 'self' }] },
    { id: 'chime_sour', name: LL('走调', 'Sour Note'), el: 'chime', cat: 'stat', pow: 0, acc: 95, pp: 15, pri: 0, desc: LL('故意唱偏半个音，听得对手浑身难受，特防大幅下降。', 'Sings half a tone off on purpose. It sets the foe\'s teeth on edge and sharply lowers its Ward.'), fx: [{ k: 'stage', stat: 'spd', n: -2, to: 'foe' }] },
    { id: 'chime_restmark', name: LL('休止符', 'Rest Mark'), el: 'chime', cat: 'stat', pow: 0, acc: 0, pp: 10, pri: 0, desc: LL('曲子忽然停下，在那片安静里恢复一半体力。', 'The tune stops short, and in the quiet it recovers half its HP.'), fx: [{ k: 'heal', pct: 50 }] },
    { id: 'chime_strike', name: LL('撞钟', 'Bell Ram'), el: 'chime', cat: 'phys', pow: 75, acc: 100, pp: 15, pri: 0, desc: LL('低头撞出浑厚的一声，余音里对手有时会愣住，无法行动。', 'Lowers its head and rings out one deep note. The foe sometimes stands dazed in the echo and flinches.'), fx: [{ k: 'flinch', ch: 25 }] },
    { id: 'chime_resonance', name: LL('同频', 'Resonance'), el: 'chime', cat: 'spec', pow: 90, acc: 100, pp: 10, pri: 0, desc: LL('找到对手身体里的那个音，然后唱得比它更响，有时使其特防下降。', 'Finds the note inside the foe\'s body, then sings it louder. Sometimes lowers its Ward.'), fx: [{ k: 'stage', stat: 'spd', n: -1, to: 'foe', ch: 20 }] },
    { id: 'chime_carillon', name: LL('满架齐鸣', 'Full Carillon'), el: 'chime', cat: 'phys', pow: 34, acc: 90, pp: 10, pri: 0, desc: LL('一整架钟由小到大依次砸响，命中 2 到 4 下。', 'A whole rack of bells crashes down, smallest to largest. Hits 2 to 4 times.'), fx: [{ k: 'multi', min: 2, max: 4 }] },
    { id: 'chime_dunefall', name: LL('崩沙回响', 'Dunefall'), el: 'chime', cat: 'phys', pow: 115, acc: 85, pp: 5, pri: 0, desc: LL('整座沙丘随着一声低吼塌下来，时常使对手速度下降。', 'An entire dune caves in with one low roar. Often lowers the foe\'s Speed.'), fx: [{ k: 'stage', stat: 'spe', n: -1, to: 'foe', ch: 50 }] },
    { id: 'chime_finale', name: LL('最后一个音', 'The Final Note'), el: 'chime', cat: 'spec', pow: 120, acc: 80, pp: 5, pri: 0, desc: LL('前面所有的旋律都是为了它。一声落下，对手有时会忘了还手。', 'Every melody before was leading here. When the note falls, the foe sometimes forgets to fight back.'), fx: [{ k: 'flinch', ch: 20 }] },
  ]);

  const list = [
    // ---- 常见线：鼓腹蝉 → 琴翅蝉 → 万弦蝉师 ----
    {
      id: 'chime_1a', name: LL('鼓腹蝉', 'Drumcada'), el: ['chime'], base: { hp: 46, atk: 36, def: 48, spa: 62, spd: 46, spe: 62 },
      learn: [[1, 'chime_ting'], [12, 'c_focus'], [24, 'chime_pluck'], [40, 'chime_membrane']],
      evo: { to: 'chime_1b', lv: 61 }, rate: 190, expY: 66,
      desc: LL('肚皮绷得像一面小鼓，拍一下能响半条沙沟。它在沙里数着拍子长大，数错了就从头再来。', 'Its belly is as tight as a small drum, and one pat carries halfway down a sand gully. It grows up counting beats in the sand, and starts over whenever it loses count.'),
      look: { body: 'orb', c1: '#d9b27c', c2: '#f6e6cd', c3: '#e58ea8', ears: 'antenna', tail: 'none', horn: 0, wings: 'small', pattern: 'belly', eyes: 'dot', aura: 'none', scale: 0.88 },
    },
    {
      id: 'chime_1b', name: LL('琴翅蝉', 'Harpcada'), el: ['chime'], base: { hp: 62, atk: 44, def: 62, spa: 90, spd: 62, spe: 88 },
      learn: [[1, 'chime_ting'], [1, 'c_focus'], [24, 'chime_pluck'], [55, 'chime_tuneup'], [64, 'chime_resonance']],
      evo: { to: 'chime_1c', lv: 69 }, rate: 190, expY: 130,
      desc: LL('翅脉绷成了琴弦，风一过便自己响起来。旅人说那曲子很熟，却没有一个人记得在哪里听过。', 'The veins of its wings have tightened into strings that sound whenever the wind passes. Travelers say they know the tune, yet not one of them remembers from where.'),
      look: { body: 'bird', c1: '#cf9d5f', c2: '#f7e2c0', c3: '#dc7898', ears: 'antenna', tail: 'none', horn: 0, wings: 'big', pattern: 'stripes', eyes: 'sharp', aura: 'none', scale: 1 },
    },
    {
      id: 'chime_1c', name: LL('万弦蝉师', 'Virtucada'), el: ['chime'], base: { hp: 78, atk: 54, def: 78, spa: 122, spd: 80, spe: 112 },
      learn: [[1, 'chime_ting'], [1, 'chime_pluck'], [55, 'chime_tuneup'], [64, 'chime_resonance'], [75, 'chime_finale']],
      evo: null, rate: 190, expY: 208,
      desc: LL('双翅合拢便是一张大琴，两根触须是弓。它一生只写一首曲子，每年夏天改掉其中一个音。', 'With its wings folded it is one great harp, and its two feelers are the bows. It writes a single piece in its whole life, and every summer it changes one note.'),
      look: { body: 'biped', c1: '#b27f45', c2: '#f8ead2', c3: '#e06a92', ears: 'antenna', tail: 'none', horn: 0, wings: 'big', pattern: 'stripes', eyes: 'sharp', aura: 'star', scale: 1.12 },
    },

    // ---- 少见线：哨壳螺 → 号角螺 → 巨号螺皇 ----
    {
      id: 'chime_2a', name: LL('哨壳螺', 'Conchirp'), el: ['chime'], base: { hp: 58, atk: 40, def: 60, spa: 58, spd: 56, spe: 30 },
      learn: [[1, 'c_tackle'], [1, 'chime_ting'], [14, 'c_harden'], [28, 'chime_membrane'], [44, 'chime_sour'], [56, 'chime_restmark']],
      evo: { to: 'chime_2b', lv: 62 }, rate: 120, expY: 90,
      desc: LL('壳口像一只小小的铜哨，赶路时总在吹同一个音。落在后面的同伴，就循着那个音慢慢跟上来。', 'The mouth of its shell is like a small copper whistle, and it blows the same note all the way along the road. Companions who fall behind follow that note and slowly catch up.'),
      look: { body: 'blob', c1: '#e2b9a4', c2: '#c78f3f', c3: '#f4dcae', ears: 'antenna', tail: 'short', horn: 0, wings: 'none', pattern: 'stripes', eyes: 'dot', aura: 'none', scale: 0.9 },
    },
    {
      id: 'chime_2b', name: LL('号角螺', 'Conchorn'), el: ['chime'], base: { hp: 80, atk: 52, def: 80, spa: 82, spd: 76, spe: 40 },
      learn: [[1, 'chime_ting'], [1, 'c_harden'], [28, 'chime_membrane'], [44, 'chime_sour'], [56, 'chime_restmark'], [65, 'chime_resonance']],
      evo: { to: 'chime_2c', lv: 70 }, rate: 120, expY: 146,
      desc: LL('壳舒展成一支长长的弯号，吹响前要先把整个身子立起来。号声贴着沙面走，能翻过七道沙梁。', 'Its shell has unrolled into a long curved horn, and it must rear its whole body up before it can blow. The call runs low along the sand and can cross seven ridges.'),
      look: { body: 'blob', c1: '#d49c88', c2: '#b67c30', c3: '#f8d890', ears: 'antenna', tail: 'long', horn: 1, wings: 'none', pattern: 'stripes', eyes: 'sleepy', aura: 'none', scale: 1.05 },
    },
    {
      id: 'chime_2c', name: LL('巨号螺皇', 'Concherto'), el: ['chime'], base: { hp: 102, atk: 64, def: 104, spa: 106, spd: 94, spe: 48 },
      learn: [[1, 'chime_ting'], [1, 'chime_membrane'], [44, 'chime_sour'], [56, 'chime_restmark'], [65, 'chime_resonance'], [76, 'chime_finale']],
      evo: null, rate: 120, expY: 208,
      desc: LL('背上三支号口大小不一，低音震沙，中音唤风，高音只有星灵听得见。三声齐鸣时，沙丘会排成整齐的波纹。', 'The three horns on its back are all of different sizes. The low one shakes the sand, the middle one calls the wind, and only Lumens can hear the high one. When all three sound, the dunes line up in even ripples.'),
      look: { body: 'blob', c1: '#b97a6c', c2: '#a06a24', c3: '#ffd77a', ears: 'antenna', tail: 'long', horn: 3, wings: 'none', pattern: 'stripes', eyes: 'sharp', aura: 'dust', scale: 1.2 },
    },

    // ---- 稀有线：铃角羚 → 编钟羚王 ----
    {
      id: 'chime_3a', name: LL('铃角羚', 'Tinkelope'), el: ['chime'], base: { hp: 54, atk: 76, def: 52, spa: 44, spd: 52, spe: 72 },
      learn: [[1, 'chime_offbeat'], [16, 'c_glare'], [30, 'chime_patter'], [46, 'chime_strike'], [58, 'c_guardbreak'], [64, 'chime_carillon']],
      evo: { to: 'chime_3b', lv: 67 }, rate: 60, expY: 132,
      desc: LL('琴形的角上挂着几枚小铃，走得稳时一声不响。铃声一乱，就是它在提醒你：前面的沙是空的。', 'A few small bells hang from its lyre-shaped horns. While it walks steadily they make no sound. When they jangle, it is warning you that the sand ahead is hollow.'),
      look: { body: 'quad', c1: '#e3c08f', c2: '#fbf0dc', c3: '#d98c3a', ears: 'point', tail: 'short', horn: 2, wings: 'none', pattern: 'belly', eyes: 'dot', aura: 'none', scale: 1 },
    },
    {
      id: 'chime_3b', name: LL('编钟羚王', 'Carillope'), el: ['chime'], base: { hp: 78, atk: 116, def: 80, spa: 58, spd: 80, spe: 108 },
      learn: [[1, 'chime_offbeat'], [1, 'chime_patter'], [46, 'chime_strike'], [58, 'c_guardbreak'], [64, 'chime_carillon'], [73, 'chime_dunefall']],
      evo: null, rate: 60, expY: 212,
      desc: LL('枝角上悬着一整架编钟，由小到大，从不重音。它踏沙而行，步子就是节拍，整片沙海都跟着它换调。', 'A full rack of bells hangs from its branching horns, small to large, no two alike. Its steps on the sand are the beat, and the whole desert changes key along with it.'),
      look: { body: 'quad', c1: '#c99a5c', c2: '#fff4e2', c3: '#e8829e', ears: 'point', tail: 'long', horn: 3, wings: 'none', pattern: 'belly', eyes: 'sharp', aura: 'star', scale: 1.15 },
    },

    // ---- 鸣砂星守护者（整副身子就是一支笛，纯鸣系） ----
    {
      id: 'chime_4x', name: LL('鸣砂蠕龙', 'Songwyrm'), el: ['chime'], base: { hp: 118, atk: 114, def: 108, spa: 106, spd: 92, spe: 62 },
      learn: [[1, 'chime_ting'], [1, 'chime_offbeat'], [26, 'chime_pluck'], [38, 'chime_membrane'], [48, 'chime_restmark'], [52, 'chime_strike'], [58, 'chime_carillon'], [62, 'chime_resonance'], [68, 'chime_dunefall'], [78, 'chime_finale']],
      evo: null, rate: 20, expY: 255,
      desc: LL('鸣砂星的守护者，周身的孔窍是一支没有尽头的长笛。它从沙下拱起时，风穿身而过，整颗星球便有了主旋律。', 'The guardian of Sonara. The openings along its body form one endless flute. When it arches up from under the sand, the wind runs through it and the whole planet has its theme.'),
      look: { body: 'serpent', c1: '#c9a06a', c2: '#f3dcc0', c3: '#d8708f', ears: 'none', tail: 'long', horn: 3, wings: 'none', pattern: 'spots', eyes: 'sharp', aura: 'dust', scale: 1.3 },
    },
  ];

  // 守护者幼体: built the way js/guardian_young.js builds the others (0.6 × guardian base, grows into the guardian)
  const X = list[list.length - 1], YLV = 74, half = {};
  Object.keys(X.base).forEach((k) => { half[k] = Math.round(X.base[k] * 0.6); });
  list.push({
    id: 'chime_4a', name: LL('小笛蚯', 'Fifeworm'), el: X.el.slice(), base: half,
    learn: [[1, 'c_tackle']].concat(X.learn.filter((l) => l[0] <= YLV)),
    evo: { to: 'chime_4x', lv: YLV }, rate: 20, expY: 150, young: 1,
    desc: LL('身上一排小孔，扭一扭就漏出几个音。它正在练一首完整的曲子，目前练到了第三个音。', 'It has a row of tiny holes along its body, and a wriggle lets a few notes slip out. It is practicing a complete song and has got as far as the third note.'),
    look: Object.assign({}, X.look, { horn: 2, eyes: 'dot', aura: 'none', scale: 0.8 }),
  });
  G.addSpecies(list);

  // ---------- 特性与首领机制 ----------
  // `id` names the behaviour battle.js runs (ABILITY_FX); name and text are this line's own
  function register() {
    const A = G.ABILITIES, M = G.SPECIES_ABILITY;
    if (!A || !M) return false;
    A.chime_pitch = { id: 'sharpquill', name: LL('绝对音准', 'Perfect Pitch'), desc: LL('每个音都落在最脆弱的那一点上：击中要害的几率翻倍。', 'Every note lands on the weakest point: doubles the chance of a critical hit.') };
    A.chime_selftune = { id: 'whalesong', name: LL('自鸣调音', 'Self-Tuning'), desc: LL('听见自己哪里不对，就吹一声校正：每回合结束时，有 30% 的几率治愈自己的异常状态。', 'When it hears itself go off key, it blows a note to correct it: at the end of each turn, 30% chance to cure its own status condition.') };
    A.chime_upbeat = { id: 'dash', name: LL('弱起', 'Pickup Beat'), desc: LL('曲子还没开始，它已经起步：体力全满时，所用技能的先制度 +1。', 'It is moving before the tune has begun: at full HP, its moves get +1 priority.') };
    A.chime_overture = { id: 'thunderclap', name: LL('第一声', 'First Voice'), desc: LL('沉默了很久才开口：每次登场后，第一次命中的伤害招式威力 ×1.5。', 'It speaks only after a long silence: each time it enters battle, its first damaging move to hit has ×1.5 power.'), tell: LL('憋了很久的第一个音，震得沙子都跳了起来！', 'The first note, held back for so long, made the very sand jump!') };
    ['1a', '1b', '1c'].forEach((s) => { M['chime_' + s] = 'chime_pitch'; });
    ['2a', '2b', '2c'].forEach((s) => { M['chime_' + s] = 'chime_selftune'; });
    ['3a', '3b'].forEach((s) => { M['chime_' + s] = 'chime_upbeat'; });
    ['4a', '4x'].forEach((s) => { M['chime_' + s] = 'chime_overture'; });
    if (G.BOSS_RULES) {
      G.BOSS_RULES.chime_4x = { kind: 'tides', name: LL('沙潮节拍', 'Sand-Tide Beat'), up: 1.3, guard: 0.7,
        desc: LL('沙海随它的节拍起落。奇数回合涨潮：它造成的伤害 ×1.3；偶数回合退潮：它受到的伤害 ×0.7。', 'The sand sea rises and falls to its beat. Odd turns, the tide comes in: it deals ×1.3 damage. Even turns, the tide goes out: it takes ×0.7 damage.') };
    }
    return true;
  }
  if (!register() && typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', register);
})();
