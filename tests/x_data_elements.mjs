// Checks js/data_frost.js and js/data_brawl.js: references, evolution chains, engine support, then equal-level duels
// against every existing line of the same rank. node tests/x_data_elements.mjs [duels per pair, default 200]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const load = (f) => (0, eval)(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'));
const late = []; globalThis.document = { addEventListener: (n, f) => { if (n === 'DOMContentLoaded') late.push(f); } };
['core', 'data_moss', 'data_tide', 'data_flame', 'data_bolt', 'data_rock', 'data_gale', 'data_star', 'data_plain'].forEach(load);
const G = globalThis.G, oldMoves = new Set(Object.values(G.MOVES).map((m) => m.name)), oldNames = new Set(Object.values(G.SPECIES).map((s) => s.name));
['data_frost', 'data_brawl', 'planets', 'abilities'].forEach(load); // the position the lead uses: abilities.js comes later
late.forEach((f) => f()); ['guardian_young', 'battle'].forEach(load);

const NEW = ['frost', 'brawl'], errs = [], bad = (c, t) => { if (c) errs.push(t); };
const KINDS = ['status', 'stage', 'heal', 'flinch', 'drain', 'recoil', 'multi', 'crit'];
for (const el of NEW) {
  for (const m of Object.values(G.MOVES).filter((x) => x.el === el)) {
    bad(oldMoves.has(m.name), 'move name taken ' + m.name); (m.fx || []).forEach((f) => bad(!KINDS.includes(f.k), m.id + ' fx ' + f.k));
    bad(!Object.values(G.SPECIES).some((s) => s.learn.some((l) => l[1] === m.id)), m.id + ' is learned by nobody');
  }
  for (const s of ['1a', '1b', '1c', '2a', '2b', '2c', '3a', '3b', '4x', '4a']) {
    const id = el + '_' + s, S = G.SPECIES[id]; if (!S) { errs.push('missing ' + id); continue; }
    bad(oldNames.has(S.name), 'species name taken ' + S.name); S.learn.forEach((l) => bad(!G.MOVES[l[1]], id + ' learns unknown ' + l[1]));
    bad(S.evo && !G.SPECIES[S.evo.to], id + ' evolves into nothing'); bad(!G.abilityOf({ sp: id }), id + ' has no ability');
    // raise it through its evolution with the real experience code
    if (S.evo) { G.S = G.newState(); const m = G.makeMon(id, S.evo.lv - 1); const ev = G.gainExp(m, G.expFor(S.evo.lv) - m.exp); bad(!ev.some((e) => e.t === 'evolve') || m.sp !== S.evo.to, id + ' did not evolve'); }
  }
}

// a duel: both sides at full strength (no wild softening); "p" plays the best expected-damage move with an occasional
// status move (as the engine's foe does); sides are swapped half the time so neither policy favours a species
const est = (m, f, M) => { if (!M.pow) return 0; const a = G.statsOf(m), d = G.statsOf(f), ph = M.cat === 'phys', mu = (M.fx || []).find((x) => x.k === 'multi'); return M.pow * (mu ? (mu.min + mu.max) / 2 : 1) * (ph ? a.atk / d.def : a.spa / d.spd) * G.typeMult(M.el, G.SPECIES[f.sp].el) * (G.SPECIES[m.sp].el.includes(M.el) ? 1.5 : 1) * (M.acc || 100) / 100; };
function duel(a, b, lv, kind = 'trainer') {
  G.S = G.newState(); const pm = G.makeMon(a, lv), fm = G.makeMon(b, lv); G.S.team = [pm];
  const B = G.Battle.create({ kind, foes: [fm], canCatch: false, canRun: false }); B.start(); let n = 0;
  while (!B.over && n++ < 150) {
    const ok = pm.moves.map((v, i) => ({ i, M: G.MOVES[v.id], pp: v.pp })).filter((x) => x.pp > 0); let act = 0;
    if (ok.length) { ok.forEach((x) => { x.s = est(pm, fm, x.M); }); const st = ok.filter((x) => !x.M.pow && (!(x.M.fx || []).some((f) => f.k === 'heal') || pm.hp < G.statsOf(pm).hp * 0.45) && !(fm.status && x.M.fx.some((f) => f.k === 'status'))); act = (st.length && n <= 4 && Math.random() < 0.3 ? G.pick(st) : ok.reduce((p, c) => (c.s > p.s ? c : p))).i; }
    B.turn({ t: 'move', i: act });
  }
  return B.over ? (B.result.win ? 1 : 0) : 0.5;
}
const N = +(process.argv[2] || 200), OLD = ['moss', 'tide', 'flame', 'bolt', 'rock', 'gale', 'star'];
const rate = (a, b, lv, n = N) => { let w = 0; for (let i = 0; i < n; i++) w += i % 2 ? duel(a, b, lv) : 1 - duel(b, a, lv); return w / n; };
// levels at which each stage is met or raised: frost planet 30-40, brawl planet 46-56
const STAGES = ['1a', '2a', '3a', '1b', '2b', '1c', '2c', '3b', '4a', '4x'], AT = { frost: [31, 32, 38, 40, 40, 60, 60, 60, 45, 60], brawl: [47, 47, 54, 53, 53, 62, 62, 62, 58, 62] };
const pct = (v) => (100 * v).toFixed(0).padStart(6);
console.log('species'.padEnd(20) + '  lv ' + OLD.concat('plain').map((e) => e.padStart(6)).join('') + '    ALL');
const sum = {};
for (const el of NEW) for (const s of STAGES) {
  const lv = AT[el][STAGES.indexOf(s)];
  const id = el + '_' + s, cells = [];
  // vs an element: its lines of the same stage (3a/3b count with the a/c ranks)
  const peers = /^4/.test(s) ? [s] : /a$/.test(s) ? (s === '3a' ? ['3a'] : ['1a', '2a']) : /b$/.test(s) && s !== '3b' ? ['1b', '2b'] : ['1c', '2c', '3b'];
  for (const e of OLD.concat('plain')) { const v = peers.map((p) => e + '_' + p).filter((x) => G.SPECIES[x]).map((x) => rate(id, x, lv, Math.ceil(N / peers.length))); cells.push(v.length ? v.reduce((p, c) => p + c) / v.length : null); }
  const got = cells.filter((c) => c != null), all = got.reduce((p, c) => p + c) / got.length; (sum[el] = sum[el] || []).push(all);
  console.log(`${id} ${G.SPECIES[id].name}`.padEnd(16) + `  ${lv} ` + cells.map((c) => (c == null ? '     -' : pct(c))).join('') + ' ' + pct(all));
}
for (const el of NEW) console.log(`${el} mean ${pct(sum[el].reduce((a, b) => a + b) / sum[el].length)}`);
console.log(`frost_4x vs brawl_4x ${pct(rate('frost_4x', 'brawl_4x', 60))}   frost_1c vs brawl_1c ${pct(rate('frost_1c', 'brawl_1c', 60))}`);
if (process.env.REF) for (const s of ['1a', '2a', '1b', '2b', '1c', '2c', '3b']) for (const e of OLD) { const p = /a$/.test(s) ? ['1a', '2a'] : /^3|c$/.test(s) ? ['1c', '2c', '3b'] : ['1b', '2b']; let t = 0; for (const o of OLD) for (const q of p) t += rate(`${e}_${s}`, `${o}_${q}`, /a$/.test(s) ? 30 : /c$|^3/.test(s) ? 60 : 45, 60) / 7 / p.length; console.log(`ref ${e}_${s} ${pct(t)}`); }
// guardian fights run through their rule
for (const [id, lv] of [['frost_4x', 40], ['brawl_4x', 56]]) { let w = 0; for (let i = 0; i < 60; i++) w += duel('star_1b', id, lv, 'boss'); console.log(`boss ${id} lv ${lv}: a lone star_1b wins ${pct(w / 60)}`); }
console.log('errs', errs.length, errs.join(' | ')); process.exit(errs.length ? 1 : 0);
