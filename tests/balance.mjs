// Balance simulation: plays planets like a careful kid would. node tests/balance.mjs [planetId ...]
// Policy: best-damage move, potion when the active mon is under 35%, switch on faint, heal at the ship
// when the lead is low, catch two extra team members early. Prints win rates so numbers can be tuned.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
for (const f of ['core', 'data_moss', 'data_tide', 'data_flame', 'data_bolt', 'data_rock', 'data_gale', 'data_star', 'data_plain', 'planets', 'abilities', 'battle']) {
  const p = path.join(root, 'js', f + '.js'); if (fs.existsSync(p)) (0, eval)(fs.readFileSync(p, 'utf8'));
}
const G = globalThis.G;
for (const kv of (process.env.TUNE || '').split(',').filter(Boolean)) { const [k, v] = kv.split('='); G.TUNE[k] = +v; }
const BOSSD = +(process.env.BOSSD || 0);
const moveValue = (m, mv, f) => { const M = G.MOVES[mv.id]; if (mv.pp <= 0 || !M.pow) return -1; return M.pow * G.typeMult(M.el, G.SPECIES[f.sp].el) * (G.SPECIES[m.sp].el.includes(M.el) ? 1.5 : 1) * ((M.acc || 100) / 100); };
// one battle with the current G.S.team; returns true on win
const fight = (foes, kind, usePotions, bossHp) => {
  const b = G.Battle.create({ kind, foes, canCatch: false, canRun: false, bossHp }); b.start(); let n = 0;
  while (!b.over && n++ < 300) {
    if (b.needSwitch) {
      const f0 = b.foe(); let i = -1, bs = -1e9;
      G.S.team.forEach((m, k) => { if (m.hp <= 0 || !b.canSwitchTo(k)) return; const off = Math.max(...m.moves.map((mv) => moveValue(m, mv, f0))), def = Math.max(...G.SPECIES[f0.sp].el.map((e) => G.typeMult(e, G.SPECIES[m.sp].el))); const sc = off / def; if (sc > bs) { bs = sc; i = k; } });
      if (i < 0) break; b.chooseSwitch(i); continue;
    }
    const m = b.active(), f = b.foe(); if (!m || !f) break;
    if (usePotions && m.hp < b.maxHp(m) * 0.35 && G.itemCount('potion') > 0) { b.turn({ t: 'item', id: 'potion', target: G.S.team.indexOf(m) }); continue; }
    let best = -1, bv = -1; m.moves.forEach((mv, i) => { const v = moveValue(m, mv, f); if (v > bv) { bv = v; best = i; } });
    b.turn({ t: 'move', i: best });
  }
  return !!(b.result && b.result.win);
};
const order = G.PLANET_ORDER, want = process.argv.slice(2).length ? process.argv.slice(2) : order;
const TR = 60;
for (const starter of ['moss_1a', 'tide_1a', 'flame_1a']) {
  console.log(`\n== starter ${G.SPECIES[starter].name} (${starter})`);
  // persistent run across planets (median-ish single run repeated TR times for boss rate)
  for (const pid of want) {
    const P = G.PLANETS[pid]; let line = `${P.name.padEnd(4)}`;
    const res = { wildWin: 0, wildN: 0, battles: 0, bossWin: 0, lvAtBoss: 0, faint: 0 };
    for (let r = 0; r < TR; r++) {
      G.S = G.newState(); const pi = order.indexOf(pid);
      // team entering this planet: starter line at the previous planet's exit level, plus two local catches
      const startLv = pi === 0 ? 5 : G.PLANETS[order[pi - 1]].lv[1] + 2;
      const evolved = (sp, lv) => { let s = sp; while (G.SPECIES[s].evo && lv >= G.SPECIES[s].evo.lv) s = G.SPECIES[s].evo.to; return s; };
      const lead = G.makeMon(evolved(starter, startLv), startLv); G.S.team = [lead];
      // a returning player's team: the starter, a 普 companion, and one creature from each planet visited so far (≤6)
      if (pi > 0) { G.S.team.push(G.makeMon(evolved('plain_1a', startLv - 1), startLv - 1)); for (let k = pi - 1; k >= 0 && G.S.team.length < 6; k--) { const el = G.PLANETS[order[k]].el; if (G.SPECIES[starter].el.includes(el)) continue; G.S.team.push(G.makeMon(evolved(el + '_1a', startLv - 2), startLv - 2)); } }
      G.S.bag = { potion: 6 + pi * 2 };
      const bossArea = P.areas.find((a) => a.boss), boss = bossArea.boss;
      let battles = 0;
      // grind: fight wild creatures area by area until the lead is boss.lv - 2 (max 60 battles); catch two helpers on planet 1
      for (const a of P.areas) {
        let inArea = 0;
        // a kid trains in each area until the lead is about as strong as the strongest creature there
        const areaMax = Math.max(...a.spawns.map((x) => x.lvMax)), goal = a === bossArea ? boss.lv + BOSSD + 1 : areaMax + 1;
        while (inArea < 25 && battles < 70 && (inArea < 4 || G.S.team[0].lv < goal)) {
          const sp = G.weighted(a.spawns), foe = G.makeWild(sp.sp, G.randInt(sp.lvMin, sp.lvMax));
          const ok = fight([foe], 'wild', false); battles++; inArea++; res.wildN++; if (ok) res.wildWin++;
          if (ok) { G.S.team.forEach((m) => { if (m.hp > 0) { const mx = G.statsOf(m).hp; m.hp = Math.min(mx, m.hp + Math.ceil(mx * G.TUNE.winRegen)); } }); }
          if (pi === 0 && ok && G.S.team.length < 3 && battles > 2) { const c = G.makeMon(sp.sp, foe.lv); G.addMon(c); }
          if (!G.teamAlive()) { res.faint++; G.healAll(); }
          else if (G.S.team[0].hp < G.statsOf(G.S.team[0]).hp * 0.3) G.healAll(); // walks back to heal
        }
      }
      G.healAll(); res.battles += battles; res.lvAtBoss += G.S.team[0].lv;
      const bm = G.gentle(G.makeMon(boss.sp, boss.lv + BOSSD)); if (boss.atk && boss.atk !== 1) bm.atkMul = boss.atk;
      if (fight([bm], 'boss', true, boss.hp || 1)) res.bossWin++;
    }
    console.log(`${line} wild win ${(100 * res.wildWin / res.wildN).toFixed(0)}%  wipe-outs/run ${(res.faint / TR).toFixed(1)}  battles ${(res.battles / TR).toFixed(0)}  lead lv ${(res.lvAtBoss / TR).toFixed(1)} vs boss lv ${P.areas.find((a) => a.boss).boss.lv}  BOSS WIN ${(100 * res.bossWin / TR).toFixed(0)}%`);
  }
}
