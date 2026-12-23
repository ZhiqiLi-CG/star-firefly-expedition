import { G } from './load.mjs';
// ---- exp curve: solo kills needed per level, foes at mid-range of each planet's deep area weighted by spawn
console.log('## exp: solo kills per level-up vs wild at planet lv (avg expY by spawn weights, area 2 mid)');
for (const pid of G.PLANET_ORDER) {
  const pl = G.PLANETS[pid]; const a = pl.areas[1]; let wsum = 0, ey = 0; a.spawns.forEach((s) => { wsum += s.weight; ey += s.weight * G.SPECIES[s.sp].expY; }); ey /= wsum;
  const lv = Math.round((pl.lv[0] + pl.lv[1]) / 2);
  const out = [];
  let tot = 0;
  for (let L = pl.lv[0]; L < pl.areas[2].boss.lv; L++) { const yield_ = Math.floor(ey * Math.min(pl.lv[1], Math.max(pl.lv[0], L)) / 7); const need = G.expFor(L + 1) - G.expFor(L); tot += need / yield_; if (L === pl.lv[0] || L === lv || L === pl.lv[1]) out.push(`L${L}:${(need / yield_).toFixed(1)}`); }
  console.log(pid, 'avgExpY', ey.toFixed(0), out.join(' '), `kills lv${pl.lv[0]}->boss${pl.areas[2].boss.lv}: ${tot.toFixed(0)} (solo, foe lv capped at area max)`);
}
// ---- coins/battle
console.log('## coin/battle (wild) at planet lv mid, price check');
for (const pid of G.PLANET_ORDER) { const pl = G.PLANETS[pid]; const lv = (pl.lv[0] + pl.lv[1]) / 2; console.log(pid, 'wild coin', (6 + 2 * lv + 2.5).toFixed(0), 'boss battle', 150 + pl.areas[2].boss.lv * 12, 'capsule/potion2 price', 100, 220, '-> battles per potion2', (220 / (8.5 + 2 * lv)).toFixed(1)); }
// ---- catch chance
console.log('## catch chance (ball x hp frac) for rate 190/120/60/20');
for (const rate of [190, 120, 60, 20]) { const row = []; for (const [bn, bm] of [['c1', 1], ['c2', 1.6], ['c3', 2.6]]) for (const f of [1, 0.5, 0.2]) { const mx = 100, hp = f * mx; row.push(`${bn}@${f * 100}%=${Math.max(0.02, Math.min(1, ((3 * mx - 2 * hp) / (3 * mx)) * (rate / 255) * bm)).toFixed(2)}`); } console.log('rate', rate, row.join(' ')); }
// ---- moves
console.log('## move outliers (expected power = pow*acc*multi, STAB not counted), per pp');
const mv = Object.values(G.MOVES).map((M) => { const multi = (M.fx || []).find((f) => f.k === 'multi'); const hits = multi ? (multi.min + multi.max) / 2 : 1; const ep = (M.pow || 0) * ((M.acc || 100) / 100) * hits * ((M.fx || []).some(f => f.k === 'recoil') ? 0.9 : 1); return { id: M.id, name: M.name, el: M.el, cat: M.cat, pow: M.pow, acc: M.acc, pp: M.pp, ep, fx: (M.fx || []).map(f => f.k).join(',') }; });
const dm = mv.filter((m) => m.pow > 0).sort((a, b) => b.ep - a.ep);
console.log('top', dm.slice(0, 10).map((m) => `${m.name}${m.pow}/${m.acc}pp${m.pp}=${m.ep.toFixed(0)}[${m.fx}]`).join(' | '));
console.log('bottom', dm.slice(-10).map((m) => `${m.name}${m.pow}/${m.acc}pp${m.pp}=${m.ep.toFixed(0)}[${m.fx}]`).join(' | '));
const used = {}; for (const s of Object.values(G.SPECIES)) for (const [l, id] of s.learn) used[id] = (used[id] || 0) + 1;
console.log('moves never learned by any species:', mv.filter((m) => !used[m.id]).map((m) => m.id).join(' ') || 'none');
console.log('moves with pp<=5 & pow>=100:', dm.filter(m => m.pp <= 5 && m.pow >= 100).map(m => m.name).length, '; pow>=110', dm.filter(m => m.pow >= 110).map(m => `${m.name}${m.pow}/${m.acc}/pp${m.pp}`).join(' '));
// ---- species roster: stat totals vs spec; evo lv; learnsets at level
console.log('## species BST by stage');
const bst = (s) => Object.values(s.base).reduce((a, b) => a + b, 0);
const stages = {}; for (const s of Object.values(G.SPECIES)) { const k = s.id.replace(/^[a-z]+_/, ''); (stages[k] = stages[k] || []).push([s.id, bst(s)]); }
for (const k in stages) { const v = stages[k].map((x) => x[1]); console.log(k, 'min', Math.min(...v), 'max', Math.max(...v), 'mean', (v.reduce((a, b) => a + b) / v.length).toFixed(0), stages[k].filter(x => x[1] === Math.max(...v) || x[1] === Math.min(...v)).map(x => x[0] + ':' + x[1]).join(' ')); }
// species whose best damaging move at level 30/50 is weak (no STAB move?)
console.log('## species lacking an own-element damaging move by lv 30 (fully evolved view)');
for (const s of Object.values(G.SPECIES)) { const mv30 = G.movesAt(s.id, 40).map((id) => G.MOVES[id]); const els = s.el; const stab = mv30.filter((m) => m.pow > 0 && els.includes(m.el)); if (!stab.length) console.log('  noSTAB@40', s.id, mv30.map((m) => m.name + m.pow).join(',')); const best = Math.max(0, ...mv30.map((m) => m.pow || 0)); if (best < 60 && s.evo == null) console.log('  bestPow<60', s.id, best); }
