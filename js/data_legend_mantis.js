// 传说星灵 蚀轮螳 (legend_mantis): species, its two signature moves and its ability. It is met only through js/x_legend_mantis.js.
(function () {
  const G = window.G;

  G.addMoves([
    { id: 'mantis_twinarc', name: '双弦斩', el: 'flame', cat: 'phys', pow: 48, acc: 95, pp: 10, pri: 0, desc: '两弯黑月一上一下交错斩过，连续命中 2 次，容易打出要害。', fx: [{ k: 'multi', min: 2, max: 2 }, { k: 'crit' }] },
    { id: 'mantis_eclipse', name: '合轮蚀日', el: 'star', cat: 'spec', pow: 105, acc: 90, pp: 5, pri: 0, desc: '双刃合成一轮黑日，四周骤然暗下，边缘的火环随即炸开。有时会使对手命中降低。', fx: [{ k: 'stage', stat: 'acc', n: -1, to: 'foe', ch: 40 }] },
  ]);

  G.addSpecies([{
    id: 'legend_mantis', name: '蚀轮螳', el: ['flame', 'star'], base: { hp: 80, atk: 132, def: 68, spa: 112, spd: 72, spe: 136 },
    learn: [[1, 'c_scratch'], [1, 'flame_dash'], [8, 'flame_ember'], [15, 'star_comet'], [22, 'flame_claw'], [29, 'flame_stoke'], [36, 'star_orbit'], [42, 'flame_charge'], [48, 'star_meteor'], [52, 'mantis_eclipse'], [56, 'mantis_twinarc']],
    evo: null, rate: 16, expY: 260, legend: 1,
    desc: '身披酒红长鞘的瘦高决斗者。两条前臂是两弯黑月，合拢时便成一轮镶着火边的蚀日。它从不躲人，只在地上烧出一个圆，在里面等一个肯走进来的对手。',
    look: { body: 'biped', c1: '#f1e3cb', c2: '#8a1f45', c3: '#ff7a24', ears: 'point', tail: 'long', horn: 1, wings: 'small', pattern: 'belly', eyes: 'sharp', aura: 'flame', scale: 1.2 },
  }]);

  // 一线: its own name and text over the critical-hit behaviour the engine already has (ABILITY_FX.sharpquill, js/battle.js)
  if (G.ABILITIES && G.ABILITIES.sharpquill) G.ABILITIES.mantis_line = { id: 'sharpquill', name: '一线', desc: '再严的守势也有一线破绽，它总能看见：击中要害的几率翻倍。' };
  if (G.SPECIES_ABILITY) G.SPECIES_ABILITY.legend_mantis = G.ABILITIES && G.ABILITIES.mantis_line ? 'mantis_line' : 'sharpquill';
})();
