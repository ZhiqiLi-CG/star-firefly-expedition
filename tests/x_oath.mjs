// 守护者誓约 (js/x_oath.js): engine checks of every burden, balance simulation, then the feature played in the browser.
//   node tests/x_oath.mjs                all three parts
//   node tests/x_oath.mjs rules          headless: each burden is enforced
//   node tests/x_oath.mjs sim [runs]     headless: win rates by burden total
//   node tests/x_oath.mjs each [runs]    headless: what every single burden costs
//   node tests/x_oath.mjs play           browser only (shots → tests/shots/sys_oath/)
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), mode = process.argv[2] || 'all';
let bad = 0; const ok = (c, m, x) => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${x == null ? '' : '  ' + x}`); };

function engine() {
  const box = { console, Math, JSON, Object, Array, Date, setInterval() {}, setTimeout() {}, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } };
  box.window = box; vm.createContext(box); box.LL = (zh) => zh; box.SF_LANG = 'zh';
  const data = fs.readdirSync(path.join(root, 'js')).filter((f) => /^data_.*\.js$/.test(f)).map((f) => f.slice(0, -3)).sort((a, b) => /legend/.test(a) - /legend/.test(b));
  for (const f of ['core', ...data.filter((d) => !/legend/.test(d)), 'planets', 'abilities', 'guardian_young', ...data.filter((d) => /legend/.test(d)), 'battle', 'x_oath']) {
    try { vm.runInContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), box, { filename: f }); } catch (e) { console.log('  (skipped ' + f + ': ' + e.message + ')'); }
  }
  return box.G;
}

// ---------- players ----------
const evolved = (G, sp, lv) => { let s = sp; while (G.SPECIES[s].evo && lv >= G.SPECIES[s].evo.lv) s = G.SPECIES[s].evo.to; return s; };
// the team a pilot has when the guardian of `pid` has just been beaten: a starter, a 普 companion, one catch per place so far
function teamAt(G, pid, lv) {
  const boss = G.PLANETS[pid].areas.find((a) => a.boss).boss, r = G.planetRank(pid), top = lv || boss.lv + 1;
  const seen = lv ? G.PLANET_ORDER : G.PLANET_ORDER.slice(0, r + 1), els = [...new Set([G.pick(['moss', 'tide', 'flame']), ...seen.map((p) => G.PLANETS[p].el).sort(() => Math.random() - 0.5)])];
  const size = lv ? 6 : Math.min(6, 3 + r), ids = els.map((e) => `${e}_${G.pick(['1a', '1a', '2a'])}`); ids.splice(1, 0, 'plain_1a'); while (ids.length < size) ids.push(G.pick(['plain_2a', 'moss_2a']));
  return ids.slice(0, size).map((sp, i) => G.makeMon(evolved(G, sp, top - Math.min(3, i)), Math.max(3, top - Math.min(3, i))));
}
const val = (G, b, m, mv, f) => { const M = G.MOVES[mv.id]; if (mv.pp <= 0 || !M.pow) return -1; let t = G.typeMult(M.el, G.SPECIES[f.sp].el); if (b.oath && b.oath.bur.blunt) t = Math.min(1, t); const s = G.statsOf(m); return M.pow * t * (G.SPECIES[m.sp].el.includes(M.el) ? 1.5 : 1) * ((M.acc || 100) / 100) * (M.cat === 'phys' ? s.atk : s.spa); };
// an attentive player: best move, best counter after a faint, a heal under 35 % (four per fight at most)
function fight(G, opts, heals = 4) {
  const b = G.Battle.create(opts); b.start(); let n = 0, used = 0; const lv = opts.guardian ? 1 : opts.oath.guardian.lv, item = lv < 20 ? 'potion' : lv < 35 ? 'potion2' : 'potion3';
  while (!b.over && n++ < 400) {
    const f = b.foe();
    if (b.needSwitch) { let i = -1, bs = -1; G.S.team.forEach((m, k) => { if (!b.canSwitchTo(k)) return; const s = Math.max(...m.moves.map((v) => val(G, b, m, v, f))) / G.statsOf(m).atk / Math.max(...G.SPECIES[f.sp].el.map((e) => G.typeMult(e, G.SPECIES[m.sp].el))); if (s > bs) { bs = s; i = k; } }); if (i < 0) break; b.chooseSwitch(i); continue; }
    const m = b.active();
    if (!b.oath.bur.empty && used < heals && m.hp < b.maxHp(m) * 0.35) { used++; G.S.bag[item] = 9; b.turn({ t: 'item', id: item, target: G.S.team.indexOf(m) }); continue; }
    let best = 0, bv = -2; m.moves.forEach((v, i) => { const s = val(G, b, m, v, f); if (s > bv) { bv = s; best = i; } }); b.turn({ t: 'move', i: best });
  }
  return { win: !!(b.result && b.result.win), turns: b.turnNo };
}
// a random set of burdens worth lo..hi points (counted without the weekly doubling, so the table does not depend on the date)
const worth = (K, bur) => Object.keys(bur).reduce((s, id) => s + K.LIST.find((x) => x.id === id).p[bur[id] - 1], 0);
function draw(G, lo, hi) {
  const K = G.oath;
  for (let t = 0; t < 4000; t++) {
    const bur = {}; for (const x of K.LIST.slice().sort(() => Math.random() - 0.5)) { if (worth(K, bur) >= lo) break; bur[x.id] = G.randInt(1, x.p.length); }
    const w = worth(K, bur), uids = K.fit(bur, G.S.team.map((m) => m.uid)); if (w >= lo && w <= hi && !K.refuse(bur, uids)) return { bur, uids };
  }
  return null;
}
const trial = (G, pid, lv, pick) => { G.S = G.newState(); G.S.team = teamAt(G, pid, lv); const q = pick(); if (!q) return null; const o = G.oath.battleOpts(pid, q.bur, q.uids); return fight(G, o); };
const shuffleEcho = (G) => { G.oath.now.date = () => 1.7e12 + Math.floor(Math.random() * 400) * 7 * 864e5; }; // a random week: another borrowed rule
const pc = (w, n) => (n ? String(Math.round((100 * w) / n)).padStart(4) : '  --');

function simulate(RUNS) {
  const G = engine(), K = G.oath, bands = [[0, 0], [5, 7], [10, 12], [16, 19], [20, 24]], sum = {};
  console.log(`\nwin %, ${RUNS} fights per cell, random burdens of that total\n${'guardian'.padEnd(10)} | right after beating it: 0 / 5-7 / 10-12 / 16-19 / 20-24 | team Lv.60: 0 / 5-7 / 10-12 / 16-19 / 20-24`);
  for (const pid of K.places()) {
    const cells = [0, 60].map((lv) => bands.map(([lo, hi], j) => { let w = 0, n = 0; for (let i = 0; i < RUNS; i++) { shuffleEcho(G); const r = trial(G, pid, lv, () => (hi ? draw(G, lo, hi) : { bur: {}, uids: G.S.team.map((m) => m.uid) })); if (r) { n++; w += r.win; } } const k = lv + '/' + j; sum[k] = sum[k] || [0, 0]; sum[k][0] += w; sum[k][1] += n; return pc(w, n); }));
    console.log(`${pid.padEnd(8)}Lv.${String(G.PLANETS[pid].areas.find((a) => a.boss).boss.lv).padEnd(3)}|${cells[0].join('  ')}   |${cells[1].join('  ')}`);
  }
  console.log(`${'all'.padEnd(14)}|${bands.map((_, j) => pc(...sum['0/' + j])).join('  ')}   |${bands.map((_, j) => pc(...sum['60/' + j])).join('  ')}`);
}
function each(RUNS) {
  const G = engine(), K = G.oath, P = K.places(), run = (bur) => { let w = 0, n = 0, t = 0; for (let i = 0; i < RUNS; i++) for (const pid of P) for (const lv of [0, 60]) { shuffleEcho(G); const r = trial(G, pid, lv, () => { const uids = K.fit(bur, G.S.team.map((m) => m.uid)); return K.refuse(bur, uids) ? null : { bur, uids }; }); if (r) { n++; w += r.win; t += r.turns; } } return [(100 * w) / n, t / n]; };
  const BASE = [['nothing else', {}], ['with 空手+带伤Ⅰ', { empty: 1, hurt: 1 }]];
  const base = BASE.map((b) => run(b[1])); console.log(`\nbase win ${base.map((r) => r[0].toFixed(0) + ' % in ' + r[1].toFixed(1) + ' turns').join(' | ')}`);
  for (const x of K.LIST) x.p.forEach((p, i) => { const r = BASE.map((b) => run(Object.assign({}, b[1], { [x.id]: i + 1 }))); console.log(`${x.n}${i + 1}  ${p} pts   ${r.map((q, j) => `${q[0].toFixed(0)} % (${(q[0] - base[j][0]).toFixed(0)})`.padEnd(14)).join(' ')} turns ${r[0][1].toFixed(1)}`); });
}
// finds TRIM: the strength at which burdens worth 10-12 are won about 55 % of the time
function tune(RUNS) {
  const G = engine(), K = G.oath, out = {};
  for (const pid of K.places()) out[pid] = [0, 60].map((lv, side) => {
    let lo = 0.35, hi = 1.8;
    for (let s = 0; s < 8; s++) { const k = (lo + hi) / 2; K.TRIM[pid] = [k, k]; let w = 0, n = 0; for (let i = 0; i < RUNS; i++) { shuffleEcho(G); const r = trial(G, pid, lv, () => draw(G, 10, 12)); if (r) { n++; w += r.win; } } if (w / n > 0.55) lo = k; else hi = k; }
    return +((lo + hi) / 2).toFixed(2);
  });
  console.log(JSON.stringify(out).replace(/"/g, ''));
}
// ---------- every burden is enforced by the engine itself ----------
function rules() {
  const G = engine(), K = G.oath, ids = () => G.S.team.map((m) => m.uid), J = (x) => JSON.stringify(x);
  const fresh = (lv = 60) => { G.S = G.newState(); G.S.team = ['moss_1c', 'tide_1c', 'flame_1c', 'bolt_1c', 'moss_2b', 'plain_1c'].map((sp) => G.makeMon(sp, lv)); K.places().forEach((p) => { G.S.flags[G.PLANETS[p].areas.find((a) => a.boss).boss.flag] = 1; }); G.S.bag = { potion3: 5, revive: 5 }; };
  const open = (bur, uids, pid = 'pyra', mul = 0) => { const o = K.battleOpts(pid, bur, uids || K.fit(bur, ids())); if (!o) return null; o.guardian = o.oath.guardian; if (mul) o.guardian.atkMul = mul; const b = G.Battle.create(o); return { b, o, ev: b.start() }; };
  const tank = (b, foe = 1) => { b.f.mon.hp = Math.max(1, Math.floor(b.maxHp(b.f.mon) * foe)); G.S.team.forEach((m) => { m.hp = G.statsOf(m).hp; }); b.p.team.forEach((m) => { if (m.hp > 0) m.moves.forEach((v) => { v.pp = 9; }); }); };
  const soft = (b) => { b.f.mon.atkMul = 0.05; }; // a guardian that barely scratches, so a fight lasts as long as a check needs
  const weak = (b) => b.active().moves.reduce((k, m, i, l) => ((G.MOVES[m.id].pow || 0) < (G.MOVES[l[k].id].pow || 0) ? i : k), 0);
  fresh();
  const T = G.S.team; { const { b } = open({}); ok(G.S.team === T && b.p.team.every((m, i) => m === T[i]), 'no burden: the real team fights, the state is untouched'); }
  { const { b } = open({ empty: 1 }); T[0].hp = 20; const n = b.turnNo, h = b.foe().hp, r = b.turn({ t: 'item', id: 'potion3', target: 0 }); ok(!b.itemList().length && !b.canUseItemOn('potion3', T[0]) && b.turnNo === n && b.foe().hp === h && T[0].hp === 20 && G.itemCount('potion3') === 5 && r.length === 1, '空手: an item is refused, nothing is spent, no turn passes'); }
  { const all = ids(), sub = K.fit({ few: 2 }, all), { b, o } = open({ few: 2 }); const out = T.findIndex((m) => !sub.includes(m.uid)), outM = T[out], hp = outM.hp, xp = outM.exp;
    ok(K.battleOpts('pyra', { few: 2 }, all) === null && /最多派 3/.test(K.refuse({ few: 2 }, all)) && sub.length === 3, '寡众: a fourth creature cannot be sworn in');
    b.turn({ t: 'switch', i: out }); ok(b.p.idx !== out && b.turnNo === 0 && !b.canSwitchTo(out), '寡众: a creature left out cannot be switched in');
    G.S.bag.revive = 5; b.turn({ t: 'item', id: 'revive', target: out }); ok(b.turnNo === 0 && G.itemCount('revive') === 5, '寡众: a creature left out cannot be revived into the fight');
    o.guardian.atkMul = 60; o.guardian.moves.forEach((m) => { m.pp = 99; }); let n = 0; while (!b.over && n++ < 80) { if (b.needSwitch) { const i = T.findIndex((_, k) => b.canSwitchTo(k)); b.chooseSwitch(i); } else { b.f.mon.hp = b.maxHp(b.f.mon); b.turn({ t: 'move', i: weak(b) }); } }
    ok(b.over && !b.result.win && outM.hp === hp && outM.exp === xp, '寡众: three fallen = lost, though others stand outside', `in ${b.turnNo} turns`); ok(T.every((m) => m.hp === G.statsOf(m).hp), 'after a loss the stone has healed everyone (no trip to the medbay)'); }
  fresh();
  { const all = ids(), sub = K.fit({ duo: 1 }, all), e = new Set(G.S.team.filter((m) => sub.includes(m.uid)).flatMap((m) => G.SPECIES[m.sp].el)); ok(K.battleOpts('pyra', { duo: 1 }, all) === null && sub.length >= 2 && K.refuse({ duo: 1 }, sub) === '', '双色: a mixed team is refused, the proposal keeps the oath', [...e].join('+')); }
  { G.S.team.length = 3; ok(!!K.refuse({ few: 2 }, ids()) && K.battleOpts('pyra', { few: 2 }, ids()) === null, '寡众: worth nothing for a team of three, so it cannot be taken'); }
  fresh();
  for (const t of [1, 2]) { const { b } = open({ hurt: t }), m = b.active(); ok(m.hp === Math.floor(G.statsOf(m).hp * [0.75, 0.5][t - 1]), `带伤${t}: the first creature stands at ${[75, 50][t - 1]} %`); }
  for (const t of [1, 2]) { const { b, o } = open({ kin: t }); ok(b.f.team.length === t + 1 && b.f.team[t] === o.guardian && b.foe() !== o.guardian, `同行${t}: companions first, the guardian last`, b.f.team.map((m) => m.sp + ':' + m.lv).join(' ')); }
  ok(J([0, 1, 2].map((t) => open(t ? { rise: t } : {}).o.guardian.lv)) === '[60,63,66]', '高鸣: Lv.60 → 63 → 66');
  { G.S.team.forEach((m) => { m.lv = 100; }); const g = open({ rise: 2 }).o.guardian, g0 = open({}).o.guardian; ok(g.lv === 100 && g.atkMul > g0.atkMul * 1.1, '高鸣: above Lv.100 it grows in strength instead'); } fresh();
  for (const t of [1, 2]) { const { b, o } = open({ clock: t, kin: 1 }); let n = 0, last; while (!b.over && n++ < 60) { tank(b); soft(b); last = b.turn({ t: 'move', i: weak(b) }); } ok(o.oath.limit === [12, 8][t - 1] + 4 && b.turnNo === o.oath.limit && b.result && !b.result.win && last[last.length - 1].t === 'end' && last[last.length - 1].how === 'lose', `限时${t}: turn ${b.turnNo} ends the fight as a loss`); }
  { const { b } = open({ stand: 1 }); b.turn({ t: 'switch', i: 1 }); const a = b.p.idx === 0 && b.turnNo === 0 && !b.canSwitchTo(1); b.p.mon.hp = 1; b.f.mon.atkMul = 9; let n = 0; while (!b.needSwitch && !b.over && n++ < 20) { b.f.mon.hp = b.maxHp(b.f.mon); b.p.mon.hp = Math.min(1, b.p.mon.hp); b.turn({ t: 'move', i: weak(b) }); } const c = b.canSwitchTo(1); b.chooseSwitch(1); ok(a && c && b.p.idx === 1, '守位: no switch by choice, a switch after a faint works'); }
  { const tm = G.typeMult, { b } = open({ blunt: 1 }, null, 'pyra'); b.f.mon.atkMul = 0.05; let hits = 0, sup = 0; for (let k = 0; k < 40 && !b.over; k++) { tank(b); soft(b); const i = [1, 0][k % 2]; if (b.p.idx !== 1) { b.turn({ t: 'switch', i: 1 }); continue; } const ev = b.turn({ t: 'move', i: k % b.active().moves.length }); ev.forEach((e) => { if (e.t === 'hit' && e.side === 'f') { hits++; if (e.mult > 1) sup++; } }); }
    ok(hits > 5 && sup === 0 && G.typeMult === tm && b.moveMult('tide_1c' && b.active().moves[0].id) <= 1 && G.typeMult('tide', ['flame']) === 2, '藏锋: tide moves on a flame guardian never land as super effective', `${hits} hits`); }
  { const { b } = open({ swell: 1 }); const seen = []; for (let k = 0; k < 8; k++) { tank(b); soft(b); const s0 = b.f.st.atk, ev = b.turn({ t: 'move', i: weak(b) }); if (ev.some((e) => e.t === 'msg' && /渐强/.test(e.text))) seen.push(b.turnNo); } ok(J(seen) === '[4,8]', '渐强: attack rises after turns 4 and 8'); }
  { const { b } = open({ bare: 1, mist: 1 }); const a = J(b.p.st); soft(b); b.turn({ t: 'switch', i: 1 }); const c = [b.p.st.def, b.p.st.spd, b.p.st.acc]; ok(/"def":-1,"spa":0,"spd":-1,"spe":0,"acc":-1/.test(a) && c.every((v) => v <= -1), '卸甲、迷雾: applied to the first creature and to the one switched in'); }
  { const { b } = open({}); const ev = b.turn({ t: 'run' }); ok(b.over && b.result.ran && !b.result.win && ev[ev.length - 1].t === 'end', 'giving up always works and is not a win'); }
  // the seven borrowed rules
  const need = (e) => { for (let w = 0; w < 400; w++) { K.now.date = () => 1.7e12 + w * 7 * 864e5; for (const p of K.places()) if (K.echoOf(p) === e) return p; } };
  for (const e of Object.keys(K.ECHO)) for (let att = 1; att <= 4; att++) { // a lucky critical hit can end a fight before the rule shows: try again
    if (e === 'aeris') G.S.team = ['rock_1c', 'tide_1c', 'flame_1c', 'bolt_1c', 'gale_1c', 'star_1c'].map((sp) => G.makeMon(sp, 60)); const pid = need(e), { b, o, ev } = open({ echo: 1 }, null, pid, e === 'nebula' ? 30 : 0.02), g = o.guardian, k0 = [g.atkMul, g.defMul]; let pass = o.oath.echo === e && ev.some((x) => x.t === 'msg' && x.text.includes('异律·' + K.ECHO[e][0]));
    const go = (frac) => { tank(b, frac); return b.turn({ t: 'move', i: weak(b) }); };
    if (e === 'pyra') pass = pass && b.f.shield >= Math.floor(b.maxHp(g) * 0.15);
    if (e === 'verda') { soft(b); let r = [], n = 0; while (n++ < 12 && !r.some((x) => /新芽/.test(x.text || ''))) r = go(0.4 - n * 0.01); pass = pass && r.some((x) => x.t === 'hp' && x.side === 'f' && x.kind === 'heal'); }
    if (e === 'volta') { soft(b); let r = [], n = 0; while (n++ < 12 && !b.over && !r.some((x) => /电光/.test(x.text || ''))) { tank(b, 0.45); r = b.turn({ t: 'move', i: n % b.active().moves.length }); } pass = pass && b.f.st.spe >= 1; }
    if (e === 'terron') { soft(b); g.status = 'poison'; b.f.st.atk = -2; go(1); pass = pass && !g.status && b.f.st.atk >= 0; }
    if (e === 'marea') { let up = 0; const so = G.statsOf; G.statsOf = (m) => { if (m === g) up = Math.max(up, m.atkMul); return so(m); }; go(1); G.statsOf = so; pass = pass && Math.abs(up / k0[0] - 1.2) < 1e-9 && g.atkMul === k0[0] && g.defMul === k0[1]; }
    if (e === 'nebula') { let n = 0; while (!b.needSwitch && !b.over && n++ < 30) { g.atkMul = 9; g.hp = b.maxHp(g); b.p.mon.hp = 1; b.turn({ t: 'move', i: weak(b) }); } pass = pass && b.f.st.spa + b.f.st.atk >= 1; }
    if (e === 'aeris') { soft(b); let r = [], n = 0; while (n++ < 60 && !b.over && !r.some((x) => /风卷了回来/.test(x.text || ''))) { tank(b); const i = n % 6; if (b.p.idx !== i && b.canSwitchTo(i)) b.turn({ t: 'switch', i }); for (let q = 0; q < b.active().moves.length && !b.over && !b.needSwitch; q++) { tank(b); r = b.turn({ t: 'move', i: q }); if (r.some((x) => /风卷了回来/.test(x.text || ''))) break; } } pass = pass && r.some((x) => x.t === 'hp' && x.side === 'p' && x.kind === 'recoil') && b.p.mon.hp > 0; }
    if (!pass && att < 4) { fresh(); continue; }
    ok(pass, `异律·${K.ECHO[e][0]} (from ${e}) works on ${pid}`); fresh(); break;
  }
  // scores, weekly resonance, rewards, 辉光之约
  const wk = []; for (let w = 0; w < 60; w++) { K.now.date = () => 1.7e12 + w * 7 * 864e5; const r = K.resonant(); wk.push(r.join()); if (r[0] === r[1]) ok(false, 'two different resonant burdens'); } ok(new Set(wk).size > 30, 'the resonant pair changes with the week', `${new Set(wk).size} pairs in 60 weeks`);
  { const r = K.resonant(), one = {}; one[r[0]] = 1; const x = K.LIST.find((q) => q.id === r[0]); ok(K.scoreOf(one) === x.p[0] * 2, 'a resonant burden counts double'); }
  fresh(); const c0 = G.S.coins, r1 = K.record('verda', { empty: 1 }, 11), c1 = G.S.coins, r2 = K.record('verda', { empty: 1 }, 11); ok(r1.gifts.length === 2 && c1 > c0 && !r2.gifts.length && G.S.coins === c1 && K.state().best.verda === 11, 'marks 5 and 10 are paid once'); K.record('verda', {}, 0); ok(K.state().best.verda === 11 && K.state().won.verda === 3, 'a lower score keeps the best');
  const r3 = K.record('verda', {}, 21); ok(r3.gifts.length === 3 && K.title() === '踏苔无声' && K.state().tier.verda === 4, 'marks 15 and 20, a title, and the first total', r3.gifts.map((g) => g[0]).join(' '));
  { fresh(); const y = G.makeMon('flame_4a', 30); G.S.box.push(y); let n = 0; while (!y.lum && n++ < 40) K.record('pyra', {}, 10); ok(y.lum === 1 && y.iv >= 26 && K.lumChance('pyra', 20) === 0, '辉光之约: the young in storage turns luminous, once', `after ${n} oaths`); n = 0; while (!K.state().lum.volta && n++ < 40) K.record('volta', {}, 20); ok(G.S.team.concat(G.S.box).some((m) => m.sp === 'bolt_4a' && m.lum), 'without one of its line a luminous young is given'); }
  { const P = JSON.parse(J(G.PLANETS.verda)); P.id = 'later'; P.outer = true; P.unlock = 'boss_verda'; P.el = 'plain'; P.areas.forEach((a, i) => { a.id = 'later_' + (i + 1); }); P.areas[2].boss.flag = 'boss_later'; G.PLANETS.later = P; G.OUTER_PLANETS.push('later'); fresh(); const { b, o } = open({ echo: 1, kin: 1 }, null, 'later'); K.record('later', {}, 16); ok(K.places().includes('later') && !!b && o.guardian.lv === 60 && !!K.title(), 'a place added later joins without any entry here', K.title()); G.OUTER_PLANETS.pop(); }
  { const s = JSON.parse(J(G.S)); s.flags.oa_st = { best: { verda: 7 } }; G.S = G.sanitize(s); K.record('marea', {}, 6); ok(K.total() === 13 && K.state().titles.length >= 0, 'a half-written state is repaired'); }
}
if (mode === 'rules' || mode === 'all') rules();
if (mode === 'tune') tune(+process.argv[3] || 300);
if (mode === 'sim' || mode === 'all') simulate(+process.argv[3] || 200);
if (mode === 'each') each(+process.argv[3] || 30);

async function play() {
  const { launch, PREP } = await import('./play_lib.mjs');
  const shots = path.join(root, 'tests/shots/sys_oath'); fs.mkdirSync(shots, { recursive: true });
  const T = await launch(), wait = (ms) => T.page.waitForTimeout(ms), shot = (n) => T.page.screenshot({ path: path.join(shots, n + '.png') });
  await T.boot(PREP);
  if (!(await T.ev(() => !!G.oath))) await T.page.addScriptTag({ url: '/js/x_oath.js' });
  await T.ev(() => { // a save from the end of the main line, made before oaths existed
    const S = G.S; S.team = ['moss_1c', 'tide_1c', 'flame_1c', 'bolt_1c', 'rock_1c', 'plain_1c'].map((s, i) => G.makeMon(s, 60 - (i % 3))); S.box = [G.makeMon('moss_4a', 20)]; S.bag = { potion3: 5, revive: 2 };
    G.allPlanets().forEach((p) => { S.flags['young_' + p] = 1; G.PLANETS[p].areas.forEach((a) => { a.maxWild = -1; }); });
    G.quests.list.filter((q) => q.main).forEach((q) => { S.quests[q.id] = { p: q.goal, done: 1, at: 1 }; });
    const c = G.Battle.create; G.Battle.create = function (o) { return (window.__b = c.apply(this, arguments)); };
  });
  const until = async (f, ms = 9000, a) => { for (let i = 0; i < ms / 100; i++) { if (await T.ev(f, a)) return true; await wait(100); } return false; };
  const go = async (pid) => { await T.ev((pid) => { G.ui.clear(); const a = G.PLANETS[pid].areas.find((x) => x.boss); G.go('world', { planet: pid, area: a.id, x: a.boss.x - 190, y: a.boss.y + 30 }); }, pid); await wait(500); };
  const ents = () => T.ev(() => { const p = G.sceneParams, a = G.PLANETS[p.planet].areas.find((x) => x.id === p.area); return G.worldExt.flatMap((f) => f(p.planet, p.area, a) || []).filter((e) => e && /^oa_/.test(e.id)).map((e) => ({ id: e.id, x: e.x, y: e.y })); });
  const talk = async (ms = 700) => { let idle = 0, seen = ''; while (idle < ms) { const d = await T.ev(() => { const e = [...document.querySelectorAll('#ui .ui-dialog')].pop(); return e ? e.innerText : null; }); if (d) { idle = 0; seen += d + '\n'; await T.page.keyboard.press('Space'); await wait(40); } else { idle += 60; await wait(60); } } return seen; };
  // js/x_scores.js hands over a music sheet after some oaths (a short dialogue, then a panel): take it as a player does
  const drain = async () => { for (let idle = 0; idle < 450;) { const k = await T.ev(() => (document.querySelector('#ui .sc-got') ? 'sheet' : document.querySelector('#ui .ui-dialog') ? 'dialog' : '')); if (!k) { idle += 50; await wait(50); continue; } idle = 0; if (k === 'sheet') await T.click('收好'); else await T.page.keyboard.press('Space'); await wait(80); } };
  const visit = async (id) => { await drain(); const e = (await ents()).find((q) => q.id === id); await T.page.mouse.click(e.x, e.y - 24); await until(() => !!document.querySelector('#ui .ui-dialog'), 7000); return talk(500); };
  const burden = (id) => T.page.click(`.oa-b[data-b=${id}]`);
  const advance = async (cond, ms = 40000) => { for (let i = 0; i < ms / 120; i++) { if (await T.ev(cond)) return true; await T.page.mouse.click(480, 300); await wait(120); } return false; };
  const ready = async () => { // the command menu is open (a forced change is answered with the first creature that may enter), or the battle is over
    for (let k = 0; k < 6; k++) {
      await advance(() => G.sceneName !== 'battle' || !!document.querySelector('.bt-pop .bt-row:not(.dis)') || [...document.querySelectorAll('.bt-menu button')].some((b) => b.innerText.trim() === '技能' && b.offsetWidth));
      if (!(await T.ev(() => { const r = window.__b && window.__b.needSwitch && document.querySelector('.bt-pop .bt-row:not(.dis)'); if (r) r.click(); return !!r; }))) return;
      await wait(200);
    }
  };
  const attack = async () => { await T.click('技能', { exact: true, any: true, wait: 200 }); await T.ev(() => { const b = window.__b, m = b.active().moves; const i = m.findIndex((v) => G.MOVES[v.id].pow > 0 && v.pp > 0); [...document.querySelectorAll('.bt-mv')][i].click(); }); };
  const state = () => T.ev(() => JSON.parse(JSON.stringify(G.S.flags.oa_st || null)));

  await go('verda'); ok(!(await ents()).length && !(await state()), 'nothing is offered before the guardian is beaten');
  await T.ev(() => G.allPlanets().forEach((p) => { G.S.flags['boss_' + p] = 1; }));
  const all = await T.ev(() => G.oath.places());
  for (const pid of all) { await go(pid); await wait(300); const e = await ents(); ok(e.length === 2, `${pid}: guardian and stone`, JSON.stringify(e[1])); await shot('stone_' + pid); }

  // a first oath, spoken to the guardian itself
  await go('pyra'); const said = await visit('oa_boss'); ok(/石面上浮出一行字/.test(said), 'the guardian offers the oath, the stone explains it'); await shot('ask'); await T.click('立誓', { exact: true, wait: 400 }); await shot('swear_empty');
  const two = await T.ev(() => G.oath.resonant());
  for (const id of ['empty', 'few', 'few', 'stand', 'mist', 'echo', 'clock', 'kin']) { await burden(id); await wait(80); }
  await shot('swear_full'); await T.audit('swear');
  const shown = await T.ev(() => parseInt(document.querySelector('.oa-score').textContent, 10)), on = await T.ev(() => [...document.querySelectorAll('.oa-mon.on')].map((e) => +e.dataset.uid));
  ok(shown === await T.ev(() => G.oath.scoreOf({ empty: 1, few: 2, stand: 1, mist: 1, echo: 1, clock: 1, kin: 1 })) && on.length === 3, 'score on screen, three creatures chosen', `${shown} points, resonant ${two}`);
  await T.ev(() => document.querySelector('.oa-mon:not(.on)').click()); const told = await until(() => /寡众/.test((document.querySelector('.ui-toasts') || {}).innerText || ''), 40000); /* notices queue: one at a time over a panel */ ok(told && await T.ev(() => document.querySelectorAll('.oa-mon.on').length) === 3, 'a fourth creature is refused with the reason');
  await T.click('以此为誓', { wait: 600 }); ok(await T.ev(() => G.sceneName === 'battle' && !!window.__b.oath), 'the fight begins');
  await ready(); await shot('battle'); ok(/剩 16 回合/.test(await T.ev(() => document.querySelector('.oa-strip').innerText)), 'the strip shows score, burdens and turns left');
  await T.click('背包', { exact: true, any: true, wait: 300 }); await shot('battle_bag'); ok(await T.ev(() => document.querySelectorAll('.bt-pop .bt-row').length) === 0, '空手: the bag is empty on screen'); await T.page.keyboard.press('Escape'); await wait(200);
  await T.click('星灵', { exact: true, any: true, wait: 300 }); ok(await T.ev(() => document.querySelectorAll('.bt-pop .bt-row:not(.dis)').length) === 0, '守位: no creature can be chosen on screen'); await shot('battle_team'); await T.page.keyboard.press('Escape'); await wait(200);
  for (let k = 0; k < 14 && await T.ev(() => G.sceneName === 'battle' && !window.__b.over); k++) { await T.ev(() => { const b = window.__b; b.foe().hp = 1; b.f.shield = 0; b.active().hp = b.maxHp(b.active()); }); await attack(); await ready(); if (!k) await shot('battle_turn'); }
  await until(() => G.sceneName === 'world', 9000); await wait(400); const w = await talk(600); ok(/痛快/.test(w), 'the guardian answers the victory'); await shot('result');
  let s = await state(); ok(s.best.pyra === shown && s.tier.pyra === await T.ev((n) => G.oath.tierOf(n), shown) && s.won.pyra === 1, 'score, marks and win are recorded', JSON.stringify([s.best, s.tier, s.sum, s.titles])); ok(await T.ev(() => G.quests.isDone('oa_q1')), 'log: the first oath is done');
  ok(await T.ev(() => G.S.team.length === 6 && G.S.team.every((m) => m.hp === G.statsOf(m).hp)), 'the whole team is back and healed');

  // a loss by the turn limit, with the same guardian through the stone
  await T.click('收下', { wait: 300 }); await visit('oa_stone'); await T.click('立誓', { exact: true, wait: 300 }); await T.click('清空', { wait: 200 }); await burden('clock'); await burden('clock'); await T.click('以此为誓', { wait: 500 }); await ready();
  await T.ev(() => { const b = window.__b; b.turnNo = b.oath.limit - 1; b.foe().hp = b.maxHp(b.foe()); b.oath.guardian.defMul = 50; }); await attack(); await advance(() => G.sceneName !== 'battle'); await wait(500);
  const lost = await talk(600); s = await state(); ok(/烧焦的只是一层皮/.test(lost) && s.won.pyra === 1 && s.best.pyra === shown && await T.ev(() => G.sceneName === 'world' && !!document.querySelector('.oa-swear')), 'the limit passed: a loss, no reward, back in front of the guardian with the same choice');
  await T.esc();
  // giving up
  await visit('oa_stone'); await T.click('立誓', { exact: true, wait: 300 }); await T.click('以此为誓', { wait: 500 }); await ready(); await wait(500); await T.click('逃跑', { any: true, wait: 700 }); await shot('flee'); await T.click('确定逃跑', { any: true, exact: true, wait: 300 }); ok(await advance(() => G.sceneName === 'world') && (await state()).won.pyra === 1, 'giving up returns to the guardian', await T.ev(() => G.sceneName)); await shot('fled'); await wait(400); await T.ev(() => G.ui.clear());

  // the wall in the hangar
  await T.ev(() => { const K = G.oath; [['verda', 21], ['marea', 12], ['volta', 7], ['terron', 16], ['mire', 5], ['glacia', 11]].forEach(([p, n]) => K.record(p, { empty: 1, hurt: 2 }, n)); G.save(); G.go('ship', { room: 'hangar' }); }); await wait(900); await shot('hangar'); await talk(1800); await T.ev(() => G.ui.clear());
  await T.page.mouse.click(485, 380); await until(() => !!document.querySelector('.oa-board'), 6000); await wait(300); await shot('board'); await T.audit('board'); ok(await T.ev(() => document.querySelectorAll('.oa-w').length === G.oath.places().length && +document.querySelector('.oa-total').textContent === G.oath.total()), 'the wall lists every guardian and the total', await T.ev(() => G.oath.total()));
  await T.page.click('.tab[data-t=week]'); await wait(200); await shot('board_week'); await T.page.click('.tab[data-t=title]'); await wait(200); await T.ev(() => [...document.querySelectorAll('.oa-board .card')].pop().click()); await wait(200); await shot('board_title'); const worn = await T.ev(() => G.oath.title()); ok(!!worn, 'a title can be worn', worn);
  await T.page.click('.tab[data-t=wall]'); await wait(150); await T.page.click('.oa-w[data-p=marea]'); await wait(300); await shot('detail'); await T.click('去深蓝海沟', { wait: 900 }); ok(await T.ev(() => G.sceneName === 'world' && G.sceneParams.area === 'marea_3'), 'from the wall straight to the guardian');
  ok((await visit('oa_boss')).includes(`「${worn}」`), 'the guardian uses the title'); await T.ev(() => G.ui.clear());
  await go('verda'); await wait(300); await shot('stone_gold');
  await T.ev(() => G.quests.openLog()); await wait(300); ok(/誓约/.test(await T.txt()), 'the log shows tag 誓约'); await T.ev(() => { const c = [...document.querySelectorAll('.q-card')].find((e) => /誓约/.test(e.innerText)); if (c) c.scrollIntoView(); }); await shot('log'); await T.esc();
  // save and load
  const before = JSON.stringify(await state()); await T.ev(() => G.save()); await T.reload(); if (!(await T.ev(() => !!G.oath))) await T.page.addScriptTag({ url: '/js/x_oath.js' });
  ok(JSON.stringify(await state()) === before && await T.ev(() => G.oath.total() > 60), 'scores, marks and titles survive save and load');
  console.log('errs', JSON.stringify(T.errs)); if (T.errs.length) bad++; await T.close();
}
if (mode === 'play' || mode === 'all') await play();
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
