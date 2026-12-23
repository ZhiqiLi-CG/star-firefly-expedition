import { G } from './load.mjs';
let bad = [];
for (const id of Object.keys(G.SPECIES)) { if (/_4x$/.test(id)) continue;
  G.S = G.newState(); const m = G.makeMon(id, G.SPECIES[id].learn[0][0] > 1 ? 1 : 1); m.lv = 5; m.moves = G.movesAt(id, 5).map((x) => ({ id: x, pp: 1 })); 
  const hist = {};
  for (let L of [20, 30, 40, 50, 60]) { G.gainExp(m, G.expFor(L) - m.exp); const mvs = m.moves.map((r) => G.MOVES[r.id]); const dmg = mvs.filter((x) => x.pow > 0); const stab = dmg.filter((x) => G.SPECIES[m.sp].el.includes(x.el)); hist[L] = { sp: m.sp, dmg: dmg.length, stab: stab.length, best: Math.max(0, ...dmg.map(x => x.pow)), names: mvs.map(x => x.name + (x.pow || '')).join(',') }; }
  const low = Object.entries(hist).filter(([L, h]) => h.dmg < 2 || h.stab < 1 || h.best < 70 && L >= 40);
  if (low.length) bad.push(id + ' ' + low.map(([L, h]) => `L${L}[${h.sp}] dmg${h.dmg} stab${h.stab} best${h.best} ${h.names}`).join(' || '));
}
console.log(bad.length, 'species with a weak moveset snapshot (auto-forget oldest):'); console.log(bad.join('\n'));
