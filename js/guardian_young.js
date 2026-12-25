// 守护者幼体: after a planet's guardian is defeated it entrusts its young to the pilot. The young (<el>_4a) is the
// only way to raise a guardian (<el>_4x): guardians cannot be caught. Load after data_*.js, planets.js, abilities.js.
(function () {
  const G = window.G;
  // id, name, evolution level, description; elements, moves and ability follow the guardian it grows into
  const YOUNG = [
    ['moss', LL('苔芽小象', 'Sproutusk'), 38, LL('背上顶着一株刚发芽的小树苗的幼象。守护者把它托付给了你：等树苗开花，它就长大了。', 'A baby elephant with a newly sprouted sapling on its back. The guardian has entrusted it to you: when the sapling flowers, it will be grown.')],
    ['tide', LL('抱珠渊仔', 'Pearlcoil'), 42, LL('蜷着身子抱住一颗珍珠睡觉的小海龙。珍珠越养越亮，总有一天会变成一轮月亮。', 'A little sea dragon that sleeps curled around a pearl. The pearl grows brighter in its care, and one day it will be a moon.')],
    ['flame', LL('熔脉幼崽', 'Lavacub'), 46, LL('颈边一圈小小的余烬褶边，生气时会呼地张开。四只脚踩过的地方都是暖的。', 'A ring of small embers frills its neck and flares open when it is angry. Wherever its four feet have stepped, the ground is warm.')],
    ['bolt', LL('雷蹄幼鹿', 'Sparkfawn'), 50, LL('头上只有两粒会冒火花的角芽。每跑一步，蹄下就噼啪闪一下电光。', 'Only two sparking antler buds on its head so far. Every stride snaps a flicker of lightning from its hooves.')],
    ['rock', LL('捧星岩崽', 'Cairnkin'), 54, LL('双手捧着一颗会发光的小星石，走到哪儿抱到哪儿，谁也不让碰。', 'It carries a glowing little star stone in both hands, everywhere it goes, and lets no one touch it.')],
    ['gale', LL('苍穹雏鹏', 'Rocling'), 58, LL('浑身绒毛的雏鸟，背上有四只还飞不起来的小翅膀，扇起来像一团滚动的云。', 'A chick that is all down, with four small wings on its back that cannot fly yet. When it flaps them it looks like a rolling cloud.')],
    ['star', LL('星冠幼虫', 'Tiarva'), 64, LL('额头有一粒小小的冠芽的星斑幼虫。它在夜里结茧，茧上映着整片星空。', 'A star-speckled larva with one small crown bud on its brow. It spins its cocoon at night, and the whole starry sky shows on the silk.')],
  ];
  const list = [];
  YOUNG.forEach(([el, name, lv, desc]) => {
    const g = G.SPECIES[el + '_4x']; if (!g) return;
    const base = {}; Object.keys(g.base).forEach((k) => { base[k] = Math.round(g.base[k] * 0.6); });
    list.push({
      id: el + '_4a', name, el: g.el.slice(), base,
      learn: [[1, 'c_tackle']].concat(g.learn.filter((l) => l[0] <= lv)),
      evo: { to: el + '_4x', lv }, rate: 20, expY: 150, desc, young: 1,
      look: Object.assign({}, g.look, { scale: 1 }),
    });
    if (G.SPECIES_ABILITY) G.SPECIES_ABILITY[el + '_4a'] = G.SPECIES_ABILITY[el + '_4x'];
  });
  G.addSpecies(list);
  G.YOUNG_OF = {}; // planet id → young species id
  (G.allPlanets ? G.allPlanets() : G.PLANET_ORDER || []).forEach((pid) => { const p = G.PLANETS[pid]; if (p && G.SPECIES[p.el + '_4a']) G.YOUNG_OF[pid] = p.el + '_4a'; });

  // Hand over every young that is owed (guardian beaten, young not given yet). Runs when the player is back on the
  // ship with no dialogue open, so it never interrupts the victory scene and also reaches older saves.
  G.giveYoung = () => {
    if (!G.S || !G.S.flags) return 0;
    let n = 0;
    Object.keys(G.YOUNG_OF).forEach((pid) => {
      if (!G.S.flags['boss_' + pid] || G.S.flags['young_' + pid]) return;
      const p = G.PLANETS[pid], bossLv = (function () { for (const a of p.areas || []) if (a.boss) return a.boss.lv; return 10; })();
      const mon = G.makeMon(G.YOUNG_OF[pid], Math.max(5, bossLv - 3)); mon.iv = Math.max(mon.iv, 24); mon.hp = G.statsOf(mon).hp;
      const where = G.addMon(mon); G.S.flags['young_' + pid] = 1; n++;
      // a dialogue, not a toast: it is a story moment, and a blocking box cannot end up on top of a panel
      const line = LL(`${p.name}的守护者认可了你，把自己的幼体「${G.SPECIES[mon.sp].name}」托付给了你！`, `The guardian of ${p.name} has accepted you and entrusts you with its young, ${G.SPECIES[mon.sp].name}!`) + (where === 'box' ? LL('（队伍已满，它被送到了研究室）', ' (Your team is full, so it was sent to the Lab.)') : LL('（它已加入队伍）', ' (It has joined your team.)'));
      if (G.ui && G.ui.dialog) G.ui.dialog([line], { speaker: LL('托付', 'Entrusted') }); else if (G.ui && G.ui.toast) G.ui.toast(line, 4200);
      if (G.audio && G.audio.sfx) { try { G.audio.sfx('coin'); } catch (e) {} }
    });
    if (n) { if (G.save) G.save(); if (G.hud && G.hud.refresh) G.hud.refresh(); }
    return n;
  };
  setInterval(() => { try { if (G.sceneName === 'ship' && G.ui && G.ui.isBlocking && !G.ui.isBlocking()) G.giveYoung(); } catch (e) { console.error(e); } }, 1500);
})();
