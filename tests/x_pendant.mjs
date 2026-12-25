// 星佩 (js/x_pendant.js).  node tests/x_pendant.mjs            engine checks + browser run with screenshots
//                          node tests/x_pendant.mjs engine     engine checks only
//                          node tests/x_pendant.mjs balance N  guardian win rates with and without pendants (N teams per cell)
// The two small hooks the module needs in battle.js / panels.js are patched in memory when those files do not have them yet.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), mode = process.argv[2] || 'all';
const read = (f) => fs.readFileSync(path.join(root, 'js', f), 'utf8');
const patch = (src, mark, find, add) => { if (src.includes(mark)) return src; const n = src.split(find).length - 1; if (n !== 1) throw new Error(`hook anchor for ${mark} found ${n} times`); return src.replace(find, () => add); };
export const patched = {
  'battle.js': () => patch(read('battle.js'), 'G.battleExt', "if (r) list.push({ kind: 'rule', id: r.kind, def: r, fx: RULE_FX[r.kind] });",
    "if (r) list.push({ kind: 'rule', id: r.kind, def: r, fx: RULE_FX[r.kind] });\n      for (const f of G.battleExt || []) list.push(...(f(side, b) || [])); // gear and other modules: [{kind, id, def: {name}, fx}]"),
  'panels.js': () => patch(read('panels.js'), 'G.monDetailExt', "right.appendChild(h('div', { class: 'sf-sec' }, `技能 (${mon.moves.length}/4)`));",
    "(G.monDetailExt || []).forEach((f) => { try { const n = f(mon, refreshAll); if (n) right.appendChild(n); } catch (e) { console.error(e); } });\n      right.appendChild(h('div', { class: 'sf-sec' }, `技能 (${mon.moves.length}/4)`));"),
};
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + t); };

// ---------------------------------------------------------------- engine without a page
function engine() {
  globalThis.window = globalThis; globalThis.LL = (zh) => zh; globalThis.SF_LANG = 'zh'; globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] || null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } };
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), data = [...html.matchAll(/js\/(core|data_\w+|planets|abilities|guardian_young)\.js/g)].map((m) => m[1] + '.js');
  for (const f of [...data, 'battle.js', 'x_pendant.js']) (0, eval)(patched[f] ? patched[f]() : read(f));
  return globalThis.G;
}
const withRandom = (fn, f) => { const r = Math.random; Math.random = fn; try { return f(); } finally { Math.random = r; } };

function engineChecks(G) {
  const P = G.pendants; console.log(`== engine: ${P.SETS.length} sets, ${P.SETS.length * 3} pendants`);
  G.save = () => true; G.ui.toast = () => {};
  const fresh = () => { G.S = G.newState(); G.S.flags.boss_verda = 1; };
  const mon = (sp, lv, ids, moves, o) => { const m = G.makeMon(sp, lv); m.nat = 'n0'; m.iv = 15; if (ids) { m.pd = [null, null, null]; ids.forEach((id) => { m.pd['crt'.indexOf(id.slice(-1))] = P.make(id, 5, null); }); m.pd.forEach((p) => { if (p) p.sub = null; }); } if (moves) m.moves = moves.map((id) => ({ id, pp: 40 })); m.hp = G.statsOf(m).hp; return Object.assign(m, o || {}); };
  G.addMoves([['moss', 'spec'], ['tide', 'spec'], ['flame', 'spec'], ['bolt', 'spec'], ['frost', 'spec'], ['star', 'spec'], ['chime', 'spec'], ['shade', 'spec'], ['plain', 'phys'], ['gear', 'phys'], ['rock', 'phys'], ['gale', 'phys'], ['brawl', 'phys'], ['venom', 'spec']].map(([el, cat]) => ({ id: 't_' + el, name: '试' + el, el, cat, pow: 60, acc: 100, pp: 40, pri: 0, desc: '', fx: [] }))
    .concat([{ id: 't_idle', name: '发呆', el: 'plain', cat: 'stat', pow: 0, acc: 0, pp: 40, pri: 0, desc: '', fx: [] }, { id: 't_def', name: '破甲', el: 'plain', cat: 'stat', pow: 0, acc: 0, pp: 40, pri: 0, desc: '', fx: [{ k: 'stage', stat: 'def', n: -1, to: 'foe' }] }, { id: 't_spe', name: '拖慢', el: 'plain', cat: 'stat', pow: 0, acc: 0, pp: 40, pri: 0, desc: '', fx: [{ k: 'stage', stat: 'spe', n: -1, to: 'foe' }] }, { id: 't_atk', name: '泄气', el: 'plain', cat: 'stat', pow: 0, acc: 0, pp: 40, pri: 0, desc: '', fx: [{ k: 'stage', stat: 'atk', n: -1, to: 'foe' }] },
      { id: 't_psn', name: '下毒', el: 'plain', cat: 'stat', pow: 0, acc: 0, pp: 40, pri: 0, desc: '', fx: [{ k: 'status', s: 'poison', to: 'foe' }] }, { id: 't_burn', name: '点火', el: 'plain', cat: 'stat', pow: 0, acc: 0, pp: 40, pri: 0, desc: '', fx: [{ k: 'status', s: 'burn', to: 'foe' }] }, { id: 't_slp', name: '催眠', el: 'plain', cat: 'stat', pow: 0, acc: 0, pp: 40, pri: 0, desc: '', fx: [{ k: 'status', s: 'sleep', to: 'foe' }] }]));
  // a battle played through G.Battle; r = the value every Math.random() returns
  const play = (o) => withRandom(() => (o.r == null ? 0.5 : o.r), () => {
    fresh(); const me = mon(o.sp || 'plain_1a', 40, o.ids, [o.mv || 't_idle', 't_idle']); const bench = (o.bench || []).map((x) => mon(x, 40, o.benchIds, ['t_idle']));
    G.S.team = [me, ...bench]; const foes = o.foes || [mon(o.foe || 'plain_1a', o.foeLv || 40, null, [o.fmv || 't_idle'])];
    if (o.hp) me.hp = Math.max(1, Math.floor(G.statsOf(me).hp * o.hp)); if (o.fhp) foes[0].hp = Math.max(1, Math.floor(G.statsOf(foes[0]).hp * o.fhp)); if (o.st) me.status = o.st; if (o.fst) foes[0].status = o.fst;
    if (o.before) o.before(me, foes[0]);
    const b = G.Battle.create({ kind: o.kind || 'trainer', foes }), ev = b.start().slice();
    for (const a of o.turns || [0]) { if (b.over) break; if (b.needSwitch) ev.push(...b.chooseSwitch(1)); else ev.push(...b.turn(typeof a === 'object' ? a : { t: 'move', i: a })); }
    return { o, b, ev, me, foe: foes[0], says: ev.filter((e) => e.t === 'msg').map((e) => e.text).join('|'), fired: ev.filter((e) => e.t === 'ability').map((e) => e.id), dmg: ev.filter((e) => e.t === 'hit' && e.side === 'f').map((e) => e.amt), took: ev.filter((e) => e.t === 'hit' && e.side === 'p').map((e) => e.amt) };
  });
  const seen = new Set();
  const fires = (id, o, extra) => { const ids = id.endsWith('_2') ? [id[0] && id.slice(0, -2) + '_c', id.slice(0, -2) + '_t'] : id.endsWith('_3') ? ['c', 'r', 't'].map((k) => id.slice(0, -1) + k) : [id]; const r = play(Object.assign({ ids }, o)); const hit = r.fired.includes('pd_' + id), more = !extra || extra(r); if (hit) seen.add(id); ok(hit && more, `${id.padEnd(8)} ${P.pieceOf(id) ? P.pieceOf(id)[0] : P.setOf(id.slice(0, -2) + '_c').name + (id.endsWith('_2') ? '·双佩' : '·成纹')}${extra ? ' (outcome checked)' : ''}${hit ? '' : '   fired: ' + r.fired}`); return r; };
  // the same battle with the same pendants worn (same stats) but no effects: only the effect may explain the difference
  const weaker = (dir) => (r) => { const ext = G.battleExt; G.battleExt = []; const base = play(r.o); G.battleExt = ext; return dir === 'out' ? r.dmg[r.dmg.length - 1] > base.dmg[base.dmg.length - 1] : r.took[0] < base.took[0]; };
  // element pendants: own element stronger, given element weaker
  for (const s of P.SETS) if (s.id !== 'guest') { const k = ['c', 'r', 't'].find((c) => s[c][4].includes(`${G.ELS[s.id].name}系招式威力`)); const o = { mv: 't_' + s.id }; fires(`${s.id}_${k}`, o, weaker('out', o)); }
  for (const [id, el] of [['tide_r', 'flame'], ['flame_r', 'frost'], ['bolt_r', 'bolt'], ['frost_r', 'flame'], ['gale_r', 'star'], ['rock_r', 'tide'], ['brawl_r', 'shade'], ['chime_r', 'chime']]) { const o = { fmv: 't_' + el, turns: [1] }; fires(id, o, weaker('in', o)); }
  const healed = (r) => r.ev.some((e) => e.t === 'hp' && e.side === 'p' && e.kind === 'heal'), st = (r, s, side) => r.ev.some((e) => e.t === 'status' && e.side === (side || 'f') && e.s === s), stage = (r, side, stat, n) => r.ev.some((e) => e.t === 'stage' && e.side === side && e.stat === stat && Math.sign(e.n) === n);
  fires('moss_c', { hp: 0.4 }, healed); fires('moss_r', { fmv: 't_plain', r: 0.1, turns: [1] }, (r) => stage(r, 'p', 'def', 1)); fires('moss_2', { hp: 0.6 }, healed); fires('moss_3', { hp: 0.32, fmv: 't_plain', turns: [1] }, healed);
  fires('tide_c', { st: 'poison', r: 0.1 }, (r) => st(r, null, 'p')); fires('tide_2', { hp: 0.6 }, healed); fires('tide_3', {}, (r) => r.ev.some((e) => e.t === 'shield' && e.side === 'p' && e.gain > 0));
  fires('venom_c', { fmv: 't_plain', r: 0.1, turns: [1] }, (r) => st(r, 'poison')); fires('venom_r', { fst: 'burn', fmv: 't_star', turns: [1] }, weaker('in', { fst: 'burn', fmv: 't_star', turns: [1] })); fires('venom_2', { fmv: 't_psn' }, (r) => !st(r, 'poison', 'p')); fires('venom_3', { fst: 'burn', sp: 'star_1c', mv: 't_star', foe: 'moss_2c' }, weaker('out'));
  fires('flame_c', { hp: 0.4, mv: 't_plain' }, weaker('out', { hp: 0.4, mv: 't_plain' })); fires('flame_2', { mv: 't_plain', r: 0.05 }, (r) => st(r, 'burn'));
  const two = () => [mon('plain_1a', 10, null, ['t_idle']), mon('plain_1a', 10, null, ['t_idle'])]; fires('flame_3', { mv: 't_plain', foes: two(), turns: [0] }, (r) => stage(r, 'p', 'atk', 1) || stage(r, 'p', 'spa', 1)); fires('brawl_3', { hp: 0.5, mv: 't_plain', foes: two() }, healed);
  fires('gear_c', { fmv: 't_star', turns: [1, 1, 1] }, (r) => r.took[2] < r.took[0] && r.took[1] === r.took[0]); fires('gear_t', { fmv: 't_spe' }, (r) => !stage(r, 'p', 'spe', -1)); fires('gear_2', { mv: 't_plain', turns: [0, 0] }, (r) => r.dmg[0] > r.dmg[1]); fires('gear_3', { mv: 't_plain', foe: 'rock_2c', turns: [0, 0, 0] }, (r) => r.dmg[2] > r.dmg[1]);
  fires('bolt_c', { fmv: 't_star', mv: 't_plain', foe: 'rock_2c', before: (m, f) => { f.lv = 40; }, turns: [0, 0] }, (r) => r.dmg[1] > r.dmg[0]); fires('bolt_2', { mv: 't_plain', r: 0.08 }, (r) => r.ev.some((e) => e.crit)); fires('bolt_3', { mv: 't_plain', r: 0.1 }, (r) => stage(r, 'f', 'spe', -1));
  fires('rock_c', { fmv: 't_star', turns: [1] }, weaker('in', { fmv: 't_star', turns: [1] })); ok(play({ ids: ['rock_r'], fmv: 't_def' }).says.includes('没有被降低'), 'rock_r   guards defence'); fires('rock_2', {}, (r) => r.ev.some((e) => e.t === 'shield' && e.gain > 0)); fires('rock_3', { hp: 0.9, fmv: 't_star', foe: 'star_1c', foeLv: 100, turns: [1] }, (r) => r.me.hp === 1);
  fires('frost_c', { fmv: 't_star', r: 0.1, turns: [1] }, (r) => stage(r, 'f', 'spe', -1)); fires('frost_2', { fmv: 't_burn' }, (r) => !st(r, 'burn', 'p')); fires('frost_3', { mv: 't_plain', turns: [1, 0], before: (m) => { m.moves[1] = { id: 't_spe', pp: 9 }; } }, weaker('out', { mv: 't_plain', turns: [1, 0], before: (m) => { m.moves[1] = { id: 't_spe', pp: 9 }; } }));
  G.MOVES.t_miss = Object.assign({}, G.MOVES.t_plain, { id: 't_miss', acc: 48 }); fires('gale_c', { mv: 't_miss' }, (r) => r.dmg.length === 1); fires('gale_2', { mv: 't_plain', fmv: 't_plain', foe: 'gale_1c', ids: ['gale_r', 'gale_t'] }, (r) => r.ev.find((e) => e.t === 'use').side === 'p'); fires('gale_3', { hp: 0.35, fmv: 't_plain', turns: [1] }, (r) => stage(r, 'p', 'spe', 1));
  fires('shade_c', { hp: 0.5, mv: 't_plain' }, healed); fires('shade_r', { hp: 0.02, fmv: 't_plain', bench: ['plain_1a'], turns: [1] }, (r) => r.foe.hp < G.statsOf(r.foe).hp); fires('shade_2', { mv: 't_plain', foe: 'rock_2c', fhp: 0.3 }); fires('shade_3', { mv: 't_plain', fst: 'burn', r: 0.12 }, (r) => r.ev.some((e) => e.crit));
  fires('brawl_c', { mv: 't_plain', foe: 'rock_2c', turns: [0, 0, 0] }, (r) => r.dmg[2] > r.dmg[0]); ok(play({ ids: ['brawl_r'], fmv: 't_atk' }).says.includes('没有被降低'), 'brawl_r  guards attack'); fires('brawl_2', { hp: 0.6, sp: 'star_1c', mv: 't_star', foe: 'moss_2c' }, weaker('out'));
  fires('star_c', { mv: 't_brawl' }, weaker('out', { mv: 't_brawl' })); fires('star_r', { fmv: 't_brawl', turns: [1] }, weaker('in', { fmv: 't_brawl', turns: [1] })); fires('star_2', { sp: 'star_1c', mv: 't_star', foe: 'moss_2c' }, weaker('out')); fires('star_3', { mv: 't_plain' }, (r) => r.ev.some((e) => e.t === 'shield' && e.side === 'p' && e.gain > 0));
  fires('chime_c', { fmv: 't_def', r: 0.1 }, (r) => stage(r, 'p', 'def', 1)); ok(play({ ids: ['chime_r'], fmv: 't_slp' }).says.includes('不会陷入睡眠'), 'chime_r  blocks sleep'); fires('chime_2', { sp: 'star_1c', mv: 't_star', foe: 'moss_2c', turns: [0, 0] }, weaker('out')); fires('chime_3', { mv: 't_plain', r: 0.1 }, (r) => r.says.includes('回声又打中了'));
  fires('guest_c', { ids: null, bench: ['plain_1a'], benchIds: ['guest_c'], turns: [{ t: 'switch', i: 1 }], before: () => { G.S.team[1].hp = 20; } }, healed); fires('guest_r', { kind: 'boss', fmv: 't_star', turns: [1] }, weaker('in', { kind: 'boss', fmv: 't_star', turns: [1] })); fires('guest_t', { mv: 't_plain' }, weaker('out', { mv: 't_plain' })); fires('guest_2', { st: 'burn', r: 0.1 }, (r) => st(r, null, 'p'));
  fires('guest_3', { hp: 0.9, sp: 'star_1c', mv: 't_star', foe: 'moss_2c', bench: ['plain_1a'], before: () => { G.S.team[1].hp = 0; } }, weaker('out'));
  const want = P.SETS.flatMap((s) => [s.id + '_c', s.id + '_r', s.id + '_t', s.id + '_2', s.id + '_3']), miss = want.filter((k) => !seen.has(k)); ok(!miss.length, `every pendant and set bonus fired: ${seen.size}/${want.length}${miss.length ? '  missing ' + miss : ''}`);
  // economy and storage
  fresh(); const S = G.S; S.team = [mon('moss_1a', 20), mon('tide_1a', 20)]; S.coins = 1e5; Object.keys(G.ITEMS).filter((i) => i.startsWith('ore_') || i === 'pd_shard').forEach((i) => { S.bag[i] = 60; });
  const m = S.team[0], h0 = G.statsOf(m).hp; m.hp = h0 - 5; const p = P.craft('moss_c'); ok(p && S.bag.ore_moss === 57 && S.coins === 1e5 - 150, 'craft pays 3 苔纹晶 + 2 any + 150'); P.equip(m, p); ok(m.pd[0] === p && !P.state().bag.length && G.statsOf(m).hp > h0 && G.statsOf(m).hp - m.hp === 5, 'equip: stat up, missing HP kept');
  while (P.upgrade(p)); ok(p.lv === 5 && !P.upgrade(p), 'upgrade stops at Lv.5'); const sub = p.sub; P.recut(p); ok(p.sub !== sub && p.sub !== 'hp', 'recut gives another side stat'); P.equip(S.team[1], p); ok(!m.pd && S.team[1].pd[0] === p, 'moves from one creature to another');
  ok(P.melt(p) === null, 'a worn pendant cannot be melted'); P.unequip(S.team[1], 0); ok(!S.team[1].pd && P.state().bag[0] === p, 'unequip'); const spent = 60 - S.bag.ore_moss, g = P.melt(p); ok(g.ore === Math.floor((spent - 1) * 0.75) && !P.state().bag.length, `melt returns ${g.ore} of ${spent - 1} ore`);
  G.ITEMS.ore_later = { name: '后来的矿', kind: 'ore', sell: 5 }; S.bag = { ore_later: 2, ore_moss: 3 }; ok(!!P.craft('moss_t') && !S.bag.ore_later, 'an ore added later works as grit'); delete G.ITEMS.ore_later;
  S.team[0].pd = [P.make('moss_c'), { id: 'nope_r' }, 7]; S.team[0].hp = 9999; const old = JSON.parse(JSON.stringify(S)); delete old.pd_; G.S = G.sanitize(Object.assign(G.newState(), old)); ok(G.S.team[0].pd[0].id === 'moss_c' && G.S.team[0].hp === G.statsOf(G.S.team[0]).hp && P.state().bag.length === 0, 'broken or missing state is tolerated');
  G.S.flags.boss_nebula = 1; const foes = [mon('rock_1c', 70), mon('gale_1c', 72)]; P.dressFoes({ kind: 'trainer', foes }); ok(!foes[0].pd && P.setCount(foes[1]).gale === 2 && foes[1].hp === G.statsOf(foes[1]).hp, 'late opponents: the last creature wears two');
  ok(!P.dressFoes({ kind: 'trainer', foes: [mon('rock_1c', 50)] }) && !P.dressFoes({ kind: 'boss', foes: [mon('rock_1c', 70)] }), 'earlier opponents and guardians do not');
}

// ---------------------------------------------------------------- balance: same trained team, same guardian, different gear
function balance(G, N) {
  G.save = () => true; G.ui.toast = () => {}; const P = G.pendants, order = G.PLANET_ORDER;
  const val = (m, mv, f) => { const M = G.MOVES[mv.id]; if (mv.pp <= 0 || !M.pow) return -1; return M.pow * G.typeMult(M.el, G.SPECIES[f.sp].el) * (G.SPECIES[m.sp].el.includes(M.el) ? 1.5 : 1) * ((M.acc || 100) / 100); };
  const fight = (foes, kind, pot, bossHp) => { const b = G.Battle.create({ kind, foes, bossHp }); b.start(); let n = 0;
    while (!b.over && n++ < 300) { if (b.needSwitch) { const f0 = b.foe(); let i = -1, bs = -1e9; G.S.team.forEach((m, k) => { if (m.hp <= 0 || !b.canSwitchTo(k)) return; const sc = Math.max(...m.moves.map((v) => val(m, v, f0))) / Math.max(...G.SPECIES[f0.sp].el.map((e) => G.typeMult(e, G.SPECIES[m.sp].el))); if (sc > bs) { bs = sc; i = k; } }); if (i < 0) break; b.chooseSwitch(i); continue; }
      const m = b.active(), f = b.foe(); if (pot && m.hp < b.maxHp(m) * 0.35 && G.itemCount('potion') > 0) { b.turn({ t: 'item', id: 'potion', target: G.S.team.indexOf(m) }); continue; }
      let bi = 0, bv = -9; m.moves.forEach((v, i) => { const x = val(m, v, f); if (x > bv) { bv = x; bi = i; } }); b.turn({ t: 'move', i: bi }); } return !!(b.result && b.result.win); };
  const evolved = (sp, lv) => { let s = sp; while (G.SPECIES[s].evo && lv >= G.SPECIES[s].evo.lv) s = G.SPECIES[s].evo.to; return s; };
  // sets a pilot can own before this guardian: ores of planets beaten earlier (outer ring included), the creature's own element first, then the highest tier
  const pick = (m, pi) => { const have = P.SETS.filter((s) => s.id !== 'guest' && Object.values(G.PLANETS).some((p) => p.el === s.id && (p.outer ? order.indexOf(p.unlock.slice(5)) < pi - 1 : order.indexOf(p.id) < pi))); return have.find((s) => G.SPECIES[m.sp].el.includes(s.id)) || have.sort((a, b) => b.tier - a.tier)[0]; };
  const dress = (m, pi, lv) => { const s = pick(m, pi); if (s) m.pd = ['c', 'r', 't'].map((k) => P.make(`${s.id}_${k}`, lv)); };
  const CASES = [['none', () => {}], ['lead Lv3', (t, pi) => dress(t[0], pi, 3)], ['team Lv3', (t, pi) => t.forEach((m) => dress(m, pi, 3))], ['team Lv5', (t, pi) => t.forEach((m) => dress(m, pi, 5))]];
  const run = (under) => { const tot = {}; console.log(`\n== guardian win rate, ${under ? `lead ${under} levels below the guardian` : 'team trained as in tests/balance.mjs'}: mean over 3 starters, ${N} teams each (binomial SD about ${(50 / Math.sqrt(3 * N)).toFixed(1)} points at 50%)`); console.log('planet   ' + CASES.map((c) => c[0].padStart(10)).join('') + '     change (lead Lv3 / team Lv3 / team Lv5)');
    order.forEach((pid, pi) => { const PL = G.PLANETS[pid], boss = PL.areas.find((a) => a.boss).boss, win = CASES.map(() => 0);
      for (const starter of ['moss_1a', 'tide_1a', 'flame_1a']) for (let r = 0; r < N; r++) {
        G.S = G.newState(); const start = under ? Math.max(5, boss.lv - under) : pi === 0 ? 5 : G.PLANETS[order[pi - 1]].lv[1] + 2; G.S.team = [G.makeMon(evolved(starter, start), start)];
        if (pi > 0) { G.S.team.push(G.makeMon(evolved('plain_1a', start - 1), start - 1)); for (let k = pi - 1; k >= 0 && G.S.team.length < 6; k--) { const el = G.PLANETS[order[k]].el; if (!G.SPECIES[starter].el.includes(el)) G.S.team.push(G.makeMon(evolved(el + '_1a', start - 2), start - 2)); } } else if (under) G.S.team.push(G.makeMon('plain_1a', start));
        G.S.bag = { potion: 6 + pi * 2 }; let battles = 0;
        if (!under) for (const a of PL.areas) { let n = 0; const goal = a.boss ? boss.lv + 1 : Math.max(...a.spawns.map((x) => x.lvMax)) + 1; while (n < 25 && battles < 70 && (n < 4 || G.S.team[0].lv < goal)) { const w = G.weighted(a.spawns), foe = G.makeWild(w.sp, G.randInt(w.lvMin, w.lvMax)), won = fight([foe], 'wild'); battles++; n++; if (won) G.S.team.forEach((m) => { if (m.hp > 0) { const mx = G.statsOf(m).hp; m.hp = Math.min(mx, m.hp + Math.ceil(mx * G.TUNE.winRegen)); } }); if (pi === 0 && won && G.S.team.length < 3 && battles > 2) G.addMon(G.makeMon(w.sp, foe.lv)); if (!G.teamAlive() || G.S.team[0].hp < G.statsOf(G.S.team[0]).hp * 0.3) G.healAll(); } }
        const base = JSON.stringify(G.S);
        CASES.forEach(([, f], i) => { G.S = JSON.parse(base); f(G.S.team, pi); G.healAll(); const bm = G.gentle(G.makeMon(boss.sp, boss.lv)); if (boss.atk !== 1) bm.atkMul = boss.atk; if (boss.def && boss.def !== 1) bm.defMul = boss.def; if (fight([bm], 'boss', true, boss.hp || 1)) win[i]++; });
      }
      const pc = win.map((w) => (100 * w) / (3 * N)); console.log(PL.name.padEnd(6, '　') + pc.map((x) => x.toFixed(1).padStart(10)).join('') + '     ' + pc.slice(1).map((x) => (x - pc[0] >= 0 ? '+' : '') + (x - pc[0]).toFixed(1)).join(' / ')); pc.forEach((x, i) => { tot[i] = (tot[i] || 0) + x / order.length; }); });
    console.log('mean      ' + Object.values(tot).map((x) => x.toFixed(1).padStart(9)).join(' ')); };
  run(0); run(+process.argv[4] || 4);
}

const G0 = engine();
if (mode === 'balance') { balance(G0, +process.argv[3] || 100); process.exit(0); }
engineChecks(G0);
if (mode === 'engine') { console.log(bad ? `${bad} FAILED` : 'engine ok'); process.exit(bad ? 1 : 0); }

// ---------------------------------------------------------------- the game itself, with real clicks
const { launch, PREP } = await import('./play_lib.mjs');
const OUT = path.join(root, 'tests/shots/pendant'); fs.mkdirSync(OUT, { recursive: true });
const T = await launch(), shot = (n) => T.page.screenshot({ path: path.join(OUT, n + '.png') });
try {
  console.log('== browser');
  for (const f of Object.keys(patched)) await T.page.route('**/js/' + f, (r) => r.fulfill({ contentType: 'text/javascript', body: patched[f]() }));
  await T.page.route(/\/(index\.html)?$/, (r) => { let h = fs.readFileSync(path.join(root, 'index.html'), 'utf8'); if (!h.includes('x_pendant.js')) h = h.replace('<script src="js/extras.js">', '<script src="js/x_pendant.js"></script>\n<script src="js/extras.js">'); r.fulfill({ contentType: 'text/html', body: h }); });
  await T.boot(PREP);
  await T.ev(() => { const S = G.S; S.flags.boss_verda = S.flags.boss_marea = S.flags.boss_pyra = 1; S.coins = 60000; Object.assign(S.bag, { ore_moss: 20, ore_tide: 40, ore_flame: 24, ore_bolt: 3, pd_shard: 9 }); S.team[0].nat = S.team[2].nat = 'n0'; G.go('ship', { room: 'hangar' }); });
  await T.page.waitForTimeout(900);
  for (let i = 0; i < 30 && (await T.ev(() => G.ui.isBlocking())); i++) await T.clickXY(480, 520, 200); // the guardians' young arrive first
  await T.page.waitForTimeout(3200); await shot('1_hangar');
  await T.clickXY(232, 420, 1900); ok((await T.ev(() => document.querySelector('.ui-dialog-name') && document.querySelector('.ui-dialog-name').textContent)) === '机械师 小铆', 'walking to the bench starts the first talk'); await shot('2_talk');
  for (let i = 0; i < 14 && !(await T.modals()); i++) await T.clickXY(480, 520, 180);
  ok(await T.ev(() => G.S.pd_.bag.length === 1 && G.S.pd_.bag[0].id === 'moss_c'), 'first pendant received, screen open');
  await T.click('打制', { exact: true }); await T.click('「听潮」'); await shot('3_craft');
  for (let i = 0; i < 3; i++) await T.ev((i) => { const b = [...document.querySelectorAll('.pd-card .btn')].filter((x) => x.textContent === '打制')[i]; b.click(); }, i);
  ok(await T.ev(() => ['tide_c', 'tide_r', 'tide_t'].every((id) => G.S.pd_.bag.some((p) => p.id === id))), 'three 听潮 pendants cut with clicks');
  await T.click('「月缺」'); await shot('4_craft_unknown'); await T.click('「听潮」');
  await T.click('打磨与熔炼', { exact: true }); await T.click('逆流尾'); await T.click('打磨', { exact: true }); await T.click('打磨', { exact: true }); await T.click('重刻', { exact: true });
  ok(await T.ev(() => G.S.pd_.bag.find((p) => p.id === 'tide_t').lv === 3), 'upgraded to Lv.3 and re-cut with clicks'); await T.page.waitForTimeout(2600); await shot('5_keep');
  await T.click('佩戴', { exact: true }); await T.click(await T.ev(() => G.monName(G.S.team[2]))); await T.click('核位空着'); await T.click('珠核坠'); await T.click('环位空着'); await T.click('回澜环'); await T.click('尾位空着'); await T.click('逆流尾');
  ok(await T.ev(() => G.pendants.setCount(G.S.team[2]).tide === 3), 'full set worn with clicks'); await T.click('珠核坠'); await shot('6_wear'); await T.audit('wear'); await T.esc();
  await T.ev(() => G.panels.monDetail ? G.panels.monDetail(G.S.team[2]) : null); await T.page.waitForTimeout(400); await T.ev(() => { const e = document.querySelector('.pd-sock'); if (e) e.scrollIntoView({ block: 'center' }); }); await shot('7_detail');
  ok(await T.ev(() => !!document.querySelector('.pd-sock')), '星佩 block in the detail panel'); await T.click('佩戴', { exact: true }); await shot('8_wear_from_detail'); await T.audit('single');
  await T.click('回澜环'); await T.click('取下', { exact: true }); ok(await T.ev(() => !G.S.team[2].pd[1] && G.S.pd_.bag.some((p) => p.id === 'tide_r')), 'taken off with a click'); await T.click('回澜环'); ok(await T.ev(() => !!G.S.team[2].pd[1]), 'and put back'); await T.esc(); await T.esc();
  const before = await T.ev(() => { G.save(); return JSON.stringify([G.S.team.map((m) => [m.uid, m.hp, m.pd || 0]), G.S.pd_, G.itemCount('pd_shard')]); }); await T.reload();
  ok(before === await T.ev(() => JSON.stringify([G.S.team.map((m) => [m.uid, m.hp, m.pd || 0]), G.S.pd_, G.itemCount('pd_shard')])), 'identical after save and reload');
  ok(await T.ev(() => ['pd_1', 'pd_2'].every((id) => G.S.pd_['q' + id.slice(3)] || G.pendants.setCount(G.S.team[2]).tide === 3)), 'log steps reached');
  // a battle through the battle screen: the water film must appear, and a dressed late opponent
  await T.ev(() => { G.S.flags.boss_nebula = 1; G.S.team.unshift(G.S.team.splice(2, 1)[0]); G.healAll(); G.go('ship', { room: 'hangar' }); const f = G.makeMon('rock_1c', 62); f.atkMul = 0.1; f.moves = [{ id: 'c_tackle', pp: 20 }]; window.F = f; const c = G.Battle.create; window.EV = []; G.Battle.create = (o) => { const b = c(o); for (const k of ['start', 'turn']) { const r = b[k]; b[k] = (a) => { const e = r(a); window.EV.push(...e); return e; }; } return b; }; G.startBattle({ kind: 'trainer', foes: [f], name: '试佩的对手', canRun: false }); });
  await T.page.waitForTimeout(1500); ok(await T.ev(() => window.F.pd && window.F.pd[0].id === 'rock_c'), 'late opponent wears 「叠岩」');
  let shown = false; for (let i = 0; i < 60; i++) { const has = await T.ev(() => window.EV.filter((e) => e.t === 'ability' && /^pd_/.test(e.id)).map((e) => e.name)); if (has.length && !shown) { shown = true; await shot('9_battle'); } if (has.includes('听潮·成纹') || (await T.ev(() => G.sceneName)) !== 'battle') break; const labels = await T.ev(() => [...document.querySelectorAll('#ui button')].filter((b) => b.offsetWidth).map((b) => b.innerText.trim())); if (labels.includes('技能')) await T.click('技能', { exact: true, wait: 250 }); else if (labels.some((l) => /PP/.test(l))) await T.click(labels.find((l) => /PP/.test(l)).split('\n')[0], { wait: 500 }); else await T.clickXY(480, 540, 300); }
  const names = await T.ev(() => [...new Set(window.EV.filter((e) => e.t === 'ability' && /^pd_/.test(e.id)).map((e) => e.side + ':' + e.name))]); console.log('  fired on the battle screen: ' + names.join('、')); await T.page.waitForTimeout(900); await shot('10_battle'); ok(names.some((n) => n.startsWith('p:')) && names.some((n) => n.startsWith('f:')), 'effects of both sides fire in a played battle');
  // drop
  const s0 = await T.ev(() => G.itemCount('pd_shard')); await T.ev(() => G.emit('battleEnd', { win: true, kind: 'trainer', foes: [window.F] })); ok((await T.ev(() => G.itemCount('pd_shard'))) === s0 + 2, 'dressed opponent drops 2 客星屑');
  // sheet of all pictures
  await T.ev(() => { G.ui.clear(); const c = document.createElement('canvas'); c.id = 'pdsheet'; c.width = 960; c.height = 600; c.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#14224a'; document.body.appendChild(c); const x = c.getContext('2d'); G.pendants.SETS.forEach((s, i) => ['c', 'r', 't'].forEach((k, j) => { x.save(); x.translate(70 + (i % 7) * 135, 70 + j * 90 + Math.floor(i / 7) * 295); x.scale(1.7, 1.7); G.pendants.paint(x, s.id + '_' + k); x.restore(); if (!j) { x.fillStyle = '#fff'; x.font = '14px sans-serif'; x.fillText(s.name, 55 + (i % 7) * 135, 20 + Math.floor(i / 7) * 295); } })); }); await shot('11_icons');
  console.log('errs', T.errs); if (T.errs.length) bad++;
} finally { await T.close(); }
console.log(bad ? `${bad} FAILED` : 'all ok'); process.exit(bad ? 1 : 0);
