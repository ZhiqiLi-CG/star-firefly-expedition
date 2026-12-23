import { G } from './load.mjs';
const ELS = ['moss', 'tide', 'flame', 'bolt', 'rock', 'gale', 'star'];
const lineAt = (id, lv) => { for (;;) { const e = G.SPECIES[id].evo; if (e && lv >= e.lv && G.SPECIES[e.to]) id = e.to; else return id; } };
const LV = +process.argv[2] || 50, N = 6;
const lines = []; for (const e of ELS) for (const k of ['1a', '2a', '3a']) lines.push(`${e}_${k}`);
function duel(a, b) {
  let w = 0;
  for (let t = 0; t < N; t++) {
    G.S = G.newState(); G.S.team = [G.makeMon(lineAt(a, LV), LV)]; const foe = G.makeMon(lineAt(b, LV), LV);
    const bt = G.Battle.create({ kind: 'trainer', foes: [foe], canCatch: false, canRun: false }); bt.start(); let g = 0;
    while (!bt.over && g++ < 200) { const me = bt.active(); let bi = 0, bs = -1; me.moves.forEach((r, i) => { const M = G.MOVES[r.id]; if (!M || r.pp <= 0 || !(M.pow > 0)) return; const sc = M.pow * bt.moveMult(M.id) * (G.SPECIES[me.sp].el.includes(M.el) ? 1.5 : 1) * ((M.acc || 100) / 100); if (sc > bs) { bs = sc; bi = i; } }); bt.turn({ t: 'move', i: bi }); }
    if (bt.result && bt.result.win) w++;
  }
  return w / N;
}
const score = {}; lines.forEach((a) => { let s = 0, n = 0; lines.forEach((b) => { if (a !== b) { s += duel(a, b); n++; } }); score[a] = s / n; });
const arr = Object.entries(score).sort((x, y) => y[1] - x[1]);
console.log('LV', LV, 'line win-rate (1v1 vs 20 other lines, same level, evolved by level):');
console.log(arr.map(([k, v]) => `${lineAt(k, LV)}:${v.toFixed(2)}`).join('  '));
