// 传说星灵 周天蛟 (legend_apex): species, its three signature moves and its ability. It is met only through js/x_legend_apex.js.
(function () {
  const G = window.G;

  G.addMoves([
    { id: 'apex_align', name: LL('三环合度', 'Ring Alignment'), el: 'star', cat: 'spec', pow: 95, acc: 0, pp: 8, pri: 0, desc: LL('三道铜环转到同一个方向，像瞄准镜一样套住对手，星光从正中穿过去。必定命中，有时会使自己的特攻提高。', 'Three bronze rings turn to one bearing and frame the target like a gunsight; starlight goes straight through the middle. Never misses, and sometimes raises the user\'s Spirit.'), fx: [{ k: 'stage', stat: 'spa', n: 1, to: 'self', ch: 20 }] },
    { id: 'apex_quarter', name: LL('四分一度', 'Quarter Lash'), el: 'plain', cat: 'phys', pow: 27, acc: 100, pp: 10, pri: 0, desc: LL('长身一节一节地甩过去，不多不少，正好四下。', 'Swings its long body in one length at a time. Four hits, no more and no fewer.'), fx: [{ k: 'multi', min: 4, max: 4 }] },
    { id: 'apex_round', name: LL('周行不息', 'Unending Round'), el: 'plain', cat: 'stat', pow: 0, acc: 0, pp: 5, pri: 0, desc: LL('顺着环走完一圈，回到原处时伤已好了大半。恢复 40% 体力，速度提高。', 'Walks the ring full circle, and is mostly healed by the time it is back. Restores 40% HP and raises Speed.'), fx: [{ k: 'heal', pct: 40 }, { k: 'stage', stat: 'spe', n: 1, to: 'self' }] },
  ]);

  G.addSpecies([{
    id: 'legend_apex', name: LL('周天蛟', 'Meridrake'), el: ['star', 'plain'], base: { hp: 115, atk: 108, def: 112, spa: 132, spd: 115, spe: 98 },
    learn: [[1, 'c_glare'], [1, 'star_dust'], [12, 'plain_echo'], [20, 'star_siphon'], [30, 'star_pulse'], [38, 'star_nebula'], [46, 'plain_chorus'], [50, 'star_gravity'], [54, 'apex_quarter'], [60, 'apex_align'], [66, 'apex_round']],
    evo: null, rate: 5, expY: 300, legend: 1,
    desc: LL('身长不知几许的象牙色巨蛟，穿行在三道自己背着的铜环里。外环量远近，中环量时辰，内环上一个刻度也没有。它绕着群星走，走一圈，刻一度。', 'An ivory dragon of no known length, winding through three bronze rings it carries on its own back. The outer ring measures distance, the middle ring measures hours, and the inner ring has no marks at all. It circles the stars, and for every circuit it cuts one mark.'),
    look: { body: 'serpent', c1: '#f3ead6', c2: '#27305f', c3: '#e0a63a', ears: 'fin', tail: 'long', horn: 1, wings: 'none', pattern: 'stripes', eyes: 'sharp', aura: 'star', scale: 1.2 },
  }]);

  // 环护: its own name and text over the behaviour the engine already has (ABILITY_FX.tidescale, js/battle.js)
  if (G.ABILITIES && G.ABILITIES.tidescale) G.ABILITIES.apex_ward = { id: 'tidescale', name: LL('环护', 'Ring Guard'), desc: LL('三道环转个不停，总有一道挡在要害前面：受到效果拔群的伤害 ×0.75。', 'Three rings never stop turning, and one of them is always in front of whatever matters: damage from telling hits ×0.75.') };
  if (G.SPECIES_ABILITY) G.SPECIES_ABILITY.legend_apex = G.ABILITIES && G.ABILITIES.apex_ward ? 'apex_ward' : 'tidescale';
})();
