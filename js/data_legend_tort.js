// 传说星灵 负城玄龟 (legend_tort): species, its two signature moves and its ability. It is met only through js/x_legend_tort.js.
(function () {
  const G = window.G;

  G.addMoves([
    { id: 'tort_tread', name: LL('负城踏', 'Citadel Tread'), el: 'rock', cat: 'phys', pow: 105, acc: 90, pp: 8, pri: 0, desc: LL('抬起一条石柱般的腿，连同背上整座旧城一起压下来。地面半天缓不过劲，常使对手速度降低。', "Lifts one pillar of a leg and brings it down with the whole old city behind it. The ground takes a while to recover, and the foe's Speed often drops."), fx: [{ k: 'stage', stat: 'spe', n: -1, to: 'foe', ch: 50 }] },
    { id: 'tort_garden', name: LL('悬圃垂荫', 'Hanging Garden'), el: 'moss', cat: 'spec', pow: 80, acc: 100, pp: 10, pri: 0, desc: LL('塔上的花藤一齐垂落，把对手笼进浓荫，吸走体力，有时还会替自己织起一层防护，提高特防。', 'The vines on its tower fall all at once and close the foe in deep shade, draining HP. Sometimes they also weave a screen that raises its own Ward.'), fx: [{ k: 'drain', pct: 50 }, { k: 'stage', stat: 'spd', n: 1, to: 'self', ch: 30 }] },
  ]);

  G.addSpecies([{
    id: 'legend_tort', name: LL('负城玄龟', 'Tortower'), el: ['rock', 'moss'], base: { hp: 122, atk: 104, def: 130, spa: 82, spd: 114, spe: 48 },
    learn: [[1, 'rock_roll'], [1, 'moss_absorb'], [12, 'moss_shell'], [20, 'moss_megadrain'], [28, 'rock_quake'], [34, 'moss_stomp'], [38, 'tort_garden'], [42, 'tort_tread'], [50, 'rock_hardshell'], [58, 'rock_canyon'], [66, 'moss_sprout'], [74, 'rock_boulder']],
    evo: null, rate: 14, expY: 260, legend: 1,
    desc: LL('驮着半座旧塔行走的巨兽。塔里的人早已离开，花圃却年年照开。它走得很慢，可你每次抬头，它都不在原来的地方。', 'A giant that walks with half an old tower on its back. The people inside left long ago, but the flower beds bloom every year. It moves very slowly, and yet each time you look up, it is not where it was.'),
    look: { body: 'quad', c1: '#4f6b78', c2: '#e6dcc0', c3: '#7db648', ears: 'none', tail: 'short', horn: 2, wings: 'none', pattern: 'belly', eyes: 'sharp', aura: 'leaf', scale: 1.1 },
  }]);

  // 负城: its own name and text; the entry's `id` selects the behaviour in js/battle.js (physical damage taken x0.8)
  if (G.ABILITIES && G.SPECIES_ABILITY) {
    G.ABILITIES.tort_city = { id: 'thickrock', name: LL('负城', 'City-Bearer'), desc: LL('背上的旧城替它挡下冲撞：受到的物理伤害 ×0.8。', 'The old city on its back takes the brunt: physical damage taken ×0.8.') };
    G.SPECIES_ABILITY.legend_tort = 'tort_city';
  }
})();
