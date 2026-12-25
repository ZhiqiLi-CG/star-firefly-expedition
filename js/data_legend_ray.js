// 传说星灵 巡天光鳐 (legend_ray): species and its two signature moves. It is met only through js/x_legend_ray.js.
(function () {
  const G = window.G;

  G.addMoves([
    { id: 'ray_curtain', name: LL('极光垂幕', 'Aurora Drape'), el: 'gale', cat: 'spec', pow: 90, acc: 100, pp: 10, pri: 0, desc: LL('放下整面极光，光幕卷着高空的风扫过战场，有时会晃乱对手，使其命中降低。', 'Lets down a whole curtain of aurora that sweeps the field on high winds. It may dazzle the foe and lower its Accuracy.'), fx: [{ k: 'stage', stat: 'acc', n: -1, to: 'foe', ch: 30 }] },
    { id: 'ray_seven', name: LL('七灯巡天', 'Seven Lamps'), el: 'star', cat: 'spec', pow: 22, acc: 100, pp: 5, pri: 0, desc: LL('尾上的灯一盏接一盏地亮起，连续落下 4 到 7 道灯光。', 'The lamps on its tail light one after another, dropping 4 to 7 shafts of light.'), fx: [{ k: 'multi', min: 4, max: 7 }] },
  ]);

  G.addSpecies([{
    id: 'legend_ray', name: LL('巡天光鳐', 'Auroray'), el: ['gale', 'star'], base: { hp: 100, atk: 72, def: 88, spa: 126, spd: 108, spe: 106 },
    learn: [[1, 'gale_gust'], [1, 'star_dust'], [12, 'gale_tailwind'], [20, 'star_siphon'], [28, 'gale_cloudveil'], [36, 'star_nebula'], [42, 'gale_cyclone'], [46, 'ray_curtain'], [48, 'ray_seven'], [56, 'star_veil'], [64, 'gale_sky'], [72, 'c_rest']],
    evo: null, rate: 14, expY: 260, legend: 1,
    desc: LL('在云层之上值夜的巨鳐。翼骨下垂着整幅极光，长尾挑着七盏灯，每盏灯照看一颗星球。它从不落地，人们见过的多半只是它的影子。', 'A giant ray that keeps the night watch above the clouds. A full aurora hangs from its wing bones, and its long tail carries seven lamps, one to look after each planet. It never lands; what most people have seen is only its shadow.'),
    look: { body: 'fish', c1: '#2c5684', c2: '#4fe3ae', c3: '#ffb324', ears: 'fin', tail: 'long', horn: 0, wings: 'big', pattern: 'spots', eyes: 'sharp', aura: 'star', scale: 1.25 },
  }]);

  // 长明 (js/abilities.js): its lamps never go out, so it cannot be put to sleep
  if (G.SPECIES_ABILITY) G.SPECIES_ABILITY.legend_ray = 'everlit';
})();
