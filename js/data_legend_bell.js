// 传说星灵「钟潮水母」: species, two signature moves, ability. Load after data_*.js and abilities.js.
// The side story that leads to it is js/x_legend_bell.js; its 3D model is model3d/m_legend_bell.js.
(function () {
  const G = window.G;

  G.addMoves([
    { id: 'lbell_toll', name: '万顷一钟', el: 'tide', cat: 'spec', pow: 95, acc: 95, pp: 10,
      desc: '钟身一震，整片海跟着应声。声浪推着潮水压过去，常会拖慢对手。', fx: [{ k: 'stage', stat: 'spe', n: -1, to: 'foe', ch: 50 }] },
    { id: 'lbell_current', name: '潜流引电', el: 'bolt', cat: 'spec', pow: 80, acc: 100, pp: 10,
      desc: '流缨垂进水里，把电悄悄送到对手脚下，再顺势收回一部分体力。', fx: [{ k: 'drain', pct: 35 }] },
  ]);

  G.addSpecies([{
    id: 'legend_bell', name: '钟潮水母', el: ['tide', 'bolt'], legend: 1,
    base: { hp: 110, atk: 60, def: 105, spa: 130, spd: 120, spe: 75 },
    learn: [[1, 'tide_splash'], [1, 'bolt_spark'], [12, 'tide_frost'], [20, 'bolt_charge'], [28, 'bolt_siphon'], [36, 'lbell_current'], [44, 'lbell_toll'], [56, 'tide_cure'], [64, 'bolt_wrath'], [72, 'tide_tsunami']],
    evo: null, rate: 15, expY: 255,
    desc: '身体就是一口钟的海中古兽。琉璃穹顶里养着一道不灭的雷，钟舌每晃一下，澜海星的潮水就起落一次。没有人铸过它，最早的钟，是照着它的样子造的。',
    look: { body: 'blob', c1: '#23836c', c2: '#c9f7f5', c3: '#ffe14d', ears: 'antenna', tail: 'none', horn: 0, wings: 'none', pattern: 'belly', eyes: 'sharp', aura: 'spark', scale: 1.15 },
  }]);

  // its first blow after coming out lands like the first stroke of a bell
  if (G.SPECIES_ABILITY) G.SPECIES_ABILITY.legend_bell = 'thunderclap';
})();
