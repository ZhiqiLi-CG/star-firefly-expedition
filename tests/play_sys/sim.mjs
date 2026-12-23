// Progression simulation. node tests/play_sys/sim.mjs [starter] [seed-free]
import { G } from './load.mjs';
const starter = process.argv[2] || 'moss'; const POLICY = process.argv[3] || 'even';
const els = (m) => { const e = G.SPECIES[m.sp].el; return Array.isArray(e) ? e : [e]; };
const clone = (m) => JSON.parse(JSON.stringify(m));

import { fight } from './policy.mjs';
const runBattle = (opts, pol) => fight(opts, pol);
function setupPlayer(st) {
  G.S = G.newState(); G.S.uid = 1;
  G.addMon(G.makeMon(st + '_1a', 5)); G.S.bag = { capsule: 5, potion: 3 }; G.S.coins = 500;
}
const areaOf = (pl, i) => pl.areas[i];
function wildFoe(area) {
  const s = G.weighted(area.spawns); return G.makeMon(s.sp, G.randInt(s.lvMin, s.lvMax));
}
function bossMon(pl) { const b = pl.areas[2].boss; return G.makeMon(b.sp, b.lv); }

function bossTrial(pl, n = 40, potions = 6) {
  const snapTeam = G.S.team.map(clone), snapBag = Object.assign({}, G.S.bag), snapCoins = G.S.coins, snapBox = G.S.box.map(clone);
  let win = 0, turnsSum = 0;
  for (let k = 0; k < n; k++) {
    G.S.team = snapTeam.map(clone); G.S.team.forEach(G.healMon);
    G.S.bag = { potion2: potions };
    const pol = { potionCap: potions, potionUsed: 0 };
    const r = runBattle({ kind: 'boss', foes: [bossMon(pl)], name: pl.areas[2].boss.name, canCatch: false, canRun: false }, pol);
    if (r.res && r.res.win) win++; turnsSum += r.turns;
  }
  G.S.team = snapTeam; G.S.bag = snapBag; G.S.coins = snapCoins; G.S.box = snapBox;
  return { rate: win / n, turns: turnsSum / n };
}

function playthrough(st) {
  setupPlayer(st);
  const rows = []; let totalBattles = 0, coinsTotal = 0, spent = 0;
  for (const pid of G.PLANET_ORDER) {
    const pl = G.PLANETS[pid];
    const startLv = Math.max(...G.S.team.map((m) => m.lv));
    let n = 0, r50 = null, r80 = null, rate = 0, coinsHere = 0, area = 0;
    const startCoins = G.S.coins; let spentHere = 0; const lvAt = {};
    const lvLog = [];
    while (n < 700) {
      // restock: buy potions / capsules by budget
      const buy = (id, want, frac) => { const it = G.ITEMS[id]; while (G.itemCount(id) < want && G.S.coins * frac >= it.price) { G.S.coins -= it.price; spentHere += it.price; G.addItem(id, 1); } };
      const pi = G.PLANET_ORDER.indexOf(pid);
      if (pi >= 4) buy('capsule3', 4, 0.2); else if (pi >= 2) buy('capsule2', 5, 0.25); else buy('capsule', 6, 0.3);
      buy(pi >= 3 ? 'potion2' : 'potion', 8, 0.4);
      // area choice by top level
      const top = Math.max(...G.S.team.map((m) => m.lv));
      area = 0; pl.areas.forEach((a, i) => { const lo = Math.min(...a.spawns.map((s) => s.lvMin)); if (top >= lo && (i < 2 || n > 25)) area = i; });
      if (n < 10) area = 0;
      const foe = wildFoe(pl.areas[area]);
      G.S.team.forEach((m) => { if (m.hp / G.statsOf(m).hp < 0.5 || m.hp <= 0) G.healMon(m); }); // medbay is free
      if (POLICY === 'even') { // lead = lowest-level mon among the 4 strongest (spreads exp like a player who trains the team)
        const idx = G.S.team.map((m, i) => i).sort((a, b) => G.S.team[b].lv - G.S.team[a].lv).slice(0, 4).filter((i) => G.S.team[i].hp > 0);
        idx.sort((a, b) => G.S.team[a].lv - G.S.team[b].lv); const lead = G.S.team[idx[0]];
        G.S.team = [lead].concat(G.S.team.filter((m) => m !== lead));
      }
      const before = G.S.coins;
      const pol = { potionCap: 99, potionUsed: 0, catch: (f) => !G.S.caught[f.sp] ? (f.hp / G.statsOf(f).hp < 0.6) : false };
      runBattle({ kind: 'wild', foes: [foe], canCatch: true, canRun: true }, pol);
      coinsHere += G.S.coins - before; n++;
      // team mgmt: promote strongest box mons
      const all = G.S.team.concat(G.S.box);
      if (G.S.box.length) {
        all.sort((a, b) => b.lv - a.lv || G.statsOf(b).hp - G.statsOf(a).hp);
        G.S.team = all.slice(0, 6); G.S.box = all.slice(6);
      }
      if (n % 10 === 0 || n === 1) {
        G.S.team.forEach(G.healMon);
        const t = bossTrial(pl, 40); rate = t.rate;
        if (r50 == null && rate > 0.5) r50 = { n, lv: Math.max(...G.S.team.map((m) => m.lv)), avg: avgLv(), turns: t.turns };
        if (r80 == null && rate >= 0.8) { r80 = { n, lv: Math.max(...G.S.team.map((m) => m.lv)), avg: avgLv(), turns: t.turns }; break; }
      }
      if (r50 && n >= r50.n + 30) break;
    }
    const top = Math.max(...G.S.team.map((m) => m.lv));
    // after boss: grant boss quest reward + boss battle coins/exp
    const bossBattle = runBattle({ kind: 'boss', foes: [bossMon(pl)], name: 'b', canCatch: false, canRun: false }, { potionCap: 99, potionUsed: 0 });
    G.S.team.forEach(G.healMon);
    G.S.coins += 0; // quest reward added below
    const BOSSQ = { verda: 800, marea: 1200, pyra: 1600, volta: 2000, terron: 2500, aeris: 3000, nebula: 6000 }[pid];
    G.S.coins += BOSSQ; coinsTotal += coinsHere + BOSSQ; spent += spentHere; totalBattles += n;
    rows.push({ pid, enterTop: startLv, n, r50, r80, rate, top, teamLv: G.S.team.map((m) => m.sp.replace(/^(\w+)_/, '$1_') + ':' + m.lv).join(' '), coinsHere, spentHere, coinsEnd: G.S.coins, bossWon: bossBattle.res && bossBattle.res.win, bossLv: pl.areas[2].boss.lv, lv: pl.lv, caught: Object.keys(G.S.caught).length });
    if (!(bossBattle.res && bossBattle.res.win)) { /* retry until win */ let t = 0; while (t++ < 20) { G.S.team.forEach(G.healMon); G.S.bag.potion2 = 6; const r = runBattle({ kind: 'boss', foes: [bossMon(pl)], canCatch: false, canRun: false }, { potionCap: 99, potionUsed: 0 }); if (r.res && r.res.win) break; } }
  }
  return { rows, totalBattles, coinsTotal, spent };
}
const avgLv = () => Math.round(G.S.team.reduce((a, m) => a + m.lv, 0) / G.S.team.length * 10) / 10;
const out = playthrough(starter);
console.log('STARTER', starter, 'totalBattles', out.totalBattles, 'coinsTotal', out.coinsTotal, 'spent', out.spent);
for (const r of out.rows) console.log(JSON.stringify(r));
