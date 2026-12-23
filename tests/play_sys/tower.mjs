import { G } from './load.mjs'; import { fight } from './policy.mjs'; let totalNoPP = 0, sw = 0;
const lineAt = (id, lv) => { for (;;) { const e = G.SPECIES[id].evo; if (e && lv >= e.lv && G.SPECIES[e.to]) id = e.to; else return id; } };
const levelFor = (n) => Math.min(100, Math.round(5 + 2.2 * n));
const ids = Object.keys(G.SPECIES).filter((id) => !/_4x$/.test(id));
const pick = (n) => { const tier = n >= 18 ? 'c' : n >= 8 ? 'b' : 'a'; const tiers = ['a', 'b', 'c'].slice(0, ['a', 'b', 'c'].indexOf(tier) + 1); const want = Math.random() < 0.7 ? [tier] : tiers; let pool = ids.filter((id) => want.includes(id.slice(-1))); if (!pool.length) pool = ids.filter((id) => tiers.includes(id.slice(-1))); return G.pick(pool); };
const bosses = Object.keys(G.SPECIES).filter((id) => /_4x$/.test(id));
const foesFor = (n) => { const lv = levelFor(n); if (n % 10 === 0) return [G.makeMon(G.pick(bosses), Math.min(100, lv + 3))]; const c = n < 5 ? 1 : n < 15 ? 2 : 3; return Array.from({ length: c }, () => G.makeMon(pick(n), lv)); };
const els = (m) => G.SPECIES[m.sp].el;
function run(L) {
  G.S = G.newState(); G.S.bag = { potion2: 5 };
  for (const e of ['moss', 'tide', 'flame', 'bolt', 'rock', 'gale']) { G.S.team.push(G.makeMon(lineAt(e + '_1a', L), L)); }
  let n = 0, coins = 0; const CYC = ['potion2', 'capsule2', 'revive', 'battery', 'capsule3'];
  for (;;) {
    n++; const foes = foesFor(n);
    // lead = best matchup alive
    const f0 = foes[0]; let bi = -1, bs = -1; G.S.team.forEach((m, i) => { if (m.hp <= 0) return; let s = 0; for (const r of m.moves) { const M = G.MOVES[r.id]; if (M.pow > 0 && r.pp > 0) s = Math.max(s, M.pow * G.typeMult(M.el, els(f0)) * (els(m).includes(M.el) ? 1.5 : 1)); } s *= G.statsOf(m).hp; if (s > bs) { bs = s; bi = i; } });
    if (bi > 0) { const t = G.S.team[bi]; G.S.team.splice(bi, 1); G.S.team.unshift(t); }
    const before = G.S.coins; const pol = { potionCap: 99 }; const r0 = fight({ kind: 'tower', foes, canCatch: false, canRun: false }, pol); const b = r0.b, g = r0.stalled ? 600 : 0; totalNoPP += pol.noPP || 0; sw += pol.noPPswitch || 0;
    if (g >= 600 && process.env.DBG) console.log("STALL needSwitch", b.needSwitch, "over", b.over, "me", b.active().sp, b.active().hp, "foe", b.foe().sp, b.foe().hp, "moves", JSON.stringify(b.active().moves), "bag", JSON.stringify(G.S.bag));
    if (!(b.result && b.result.win)) { if (process.env.DBG) console.log("LOSS floor", n, "foes", foes.map(f=>f.sp+":"+f.lv).join(","), "turns", b.turnNo, "guard", g, "team", G.S.team.map(m=>m.sp+":"+m.hp).join(" "), JSON.stringify(b.result)); return { floor: n - 1, coins }; }
    const c = G.S.coins - before + 30 + 12 * n; coins += c; if (n % 5 === 0) G.addItem(CYC[(n / 5 - 1) % 5], 1);
    // revive fainted for free if revive in bag
    if (G.itemCount('revive') > 0) { const d = G.S.team.find((m) => m.hp <= 0); if (d) { d.hp = Math.floor(G.statsOf(d).hp / 2); G.addItem('revive', -1); } }
    if (n >= 150) return { floor: n, coins };
  }
}
for (const L of [15, 25, 35, 45, 55, 70, 90]) { const r = []; for (let i = 0; i < 12; i++) r.push(run(L)); r.sort((a, b) => a.floor - b.floor); const fl = r.map((x) => x.floor); console.log(`team lv${L}: floors min ${fl[0]} median ${fl[6]} max ${fl[11]}  | tower foe lv at median floor ${levelFor(fl[6])}  coins(median) ${r[6].coins}`); }
console.log('forced status-only turns (no damaging PP, nothing to switch to):', totalNoPP, 'switches due to PP:', sw);
console.log('foe lv by floor:', [1, 5, 10, 20, 30, 40, 50].map((n) => `${n}:${levelFor(n)}`).join(' '), '| coin/floor battle part (3 foes) at 20:', 3 * (40 + 6 * levelFor(20)) + 30 + 12 * 20, 'at 40:', 3 * (40 + 6 * levelFor(40)) + 30 + 12 * 40);
// debug
if (process.argv[2]) { G.S = null; }
