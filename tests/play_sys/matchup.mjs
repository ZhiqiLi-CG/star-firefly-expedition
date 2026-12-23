import { G } from './load.mjs';
const lineAt = (el, k, lv) => { let id = `${el}_${k}a`; for (;;) { const e = G.SPECIES[id].evo; if (e && lv >= e.lv && G.SPECIES[e.to]) id = e.to; else return id; } };
import { fight } from './policy.mjs';
function trial(team, bossId, bossLv, n) {
  let win = 0, turns = 0;
  for (let t = 0; t < n; t++) {
    G.S = G.newState(); G.S.team = team.map((x) => G.makeMon(x[0], x[1])); G.S.bag = { potion2: 6 };
    const r = fight({ kind: 'boss', foes: [G.makeMon(bossId, bossLv)], canCatch: false, canRun: false }, { potionCap: 6 });
    turns += r.turns; if (r.res && r.res.win) win++;
  }
  return [win / n, turns / n];
}
const ELS = ['moss', 'tide', 'flame', 'bolt', 'rock', 'gale', 'star'];
const N = +process.argv[2] || 24;
for (const pid of G.PLANET_ORDER) {
  const pl = G.PLANETS[pid], bs = pl.areas[2].boss, el = pl.el;
  console.log(`== ${pid} boss ${bs.sp} lv${bs.lv} (wild ${pl.lv.join('-')}) `);
  // level needed for 50%/80% per attacker element (team of 3: lines 1,2,3)
  const row = {};
  for (const E of ELS) {
    let l50 = null, l80 = null; const curve = [];
    for (let L = Math.max(5, pl.lv[0] - 6); L <= bs.lv + 14; L += 2) {
      const team = [[lineAt(E, 1, L), L], [lineAt(E, 2, L), L], [lineAt(E, 3, L), L]];
      const [w, tn] = trial(team, bs.sp, bs.lv, N);
      curve.push(`${L}:${Math.round(w * 100)}`);
      if (l50 == null && w > 0.5) l50 = L; if (l80 == null && w >= 0.8) { l80 = L; break; }
    }
    row[E] = { l50, l80 };
  }
  console.log(ELS.map((E) => `${E}: ${row[E].l50 ?? '>'}/${row[E].l80 ?? '>'}`).join('  '));
}
