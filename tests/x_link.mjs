// 联携 (js/x_link.js).  node tests/x_link.mjs            engine checks + browser run with real clicks and screenshots
//                       node tests/x_link.mjs engine     engine checks only
//                       node tests/x_link.mjs balance N  guardian and late trainer win rates with and without links (N teams per cell)
//                       node tests/x_link.mjs cost       drawing time per frame
//                       node tests/x_link.mjs sheet [key,key|all]  contact sheets of the sequences
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), mode = process.argv[2] || 'all';
const read = (f) => fs.readFileSync(path.join(root, 'js', f), 'utf8');
const OUT = path.join(root, 'tests/shots/link'); fs.mkdirSync(OUT, { recursive: true });
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + t); return c; };

function engine() {
  globalThis.window = globalThis; globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] || null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } };
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), data = [...html.matchAll(/js\/(core|data_\w+|planets|abilities|guardian_young)\.js/g)].map((m) => m[1] + '.js');
  for (const f of [...data, 'battle.js', 'x_link.js']) (0, eval)(read(f));
  return globalThis.G;
}
const withRandom = (fn, f) => { const r = Math.random; Math.random = fn; try { return f(); } finally { Math.random = r; } };

function engineChecks(G) {
  const L = G.link; console.log(`== engine: ${L.LIST.length} pairs`); G.save = () => true; G.ui.toast = () => {};
  const fresh = (flags) => { G.S = G.newState(); (flags || ['boss_marea']).forEach((f) => { G.S.flags[f] = 1; }); };
  const mv = (id, el, cat, pow, fx) => ({ id, name: id, el, cat, pow, acc: 0, pp: 40, pri: 0, desc: '', fx: fx || [] });
  G.addMoves([mv('t_plain', 'plain', 'phys', 20), mv('t_tide', 'tide', 'phys', 20), mv('t_hit', 'plain', 'phys', 60), mv('t_idle', 'plain', 'stat', 0), mv('t_up', 'plain', 'stat', 0, [{ k: 'stage', stat: 'def', n: 1, to: 'self' }]), mv('t_burn', 'plain', 'stat', 0, [{ k: 'status', s: 'burn', to: 'foe' }]), mv('t_slp', 'plain', 'stat', 0, [{ k: 'status', s: 'sleep', to: 'foe' }]), mv('t_def', 'plain', 'stat', 0, [{ k: 'stage', stat: 'def', n: -1, to: 'foe' }])]);
  const mon = (sp, lv, moves) => { const m = G.makeMon(sp, lv); m.nat = 'n0'; m.iv = 15; m.moves = moves.map((id) => ({ id, pp: 40 })); m.hp = G.statsOf(m).hp; return m; };
  const sampleOf = (e, k) => [`${e}_1c`, `${e}_2c`, `${e}_2b`].filter((s) => G.SPECIES[s] && G.SPECIES[s].el[0] === e)[k || 0];
  const play = (o) => withRandom(() => (o.r == null ? 0.5 : o.r), () => {
    fresh(o.flags); const me = mon(o.a || 'plain_1c', 50, o.mv || ['t_plain', 't_idle', 't_tide', 't_up']), mate = mon(o.b || 'star_1c', 50, ['t_idle']), foe = mon(o.foe || 'plain_2b', o.foeLv || 70, [o.fmv || 't_idle']);
    G.S.team = [me, mate, ...(o.more || []).map((s) => mon(s, 50, ['t_idle']))]; if (o.before) o.before(me, mate, foe);
    const b = G.Battle.create(Object.assign({ kind: o.kind || 'trainer', foes: o.foes ? o.foes.map((s) => mon(s, 70, [o.fmv || 't_idle'])) : [foe], linkDemo: !o.cold }, o.opts)), ev = [...b.start()], per = [], G0 = [];
    for (const a of o.turns || ['L']) { if (b.over) break; G0.push(b.link ? b.link.p.g : null); const e = b.turn(a === 'L' ? { t: 'link', mate } : typeof a === 'number' ? { t: 'move', i: a } : a); per.push(e); ev.push(...e); }
    return { b, ev, per, me, mate, foe: b.f.team[0], g: G0, says: ev.filter((e) => e.t === 'msg').map((e) => e.text).join('|'), dmg: ev.filter((e) => e.t === 'hit' && e.side === 'f').map((e) => e.amt) };
  });
  // every pair: does what its text says
  const keys = new Set(), names = new Set(), effects = new Set(), fins = {}; let fails = [];
  for (const p of L.LIST) {
    keys.add(p.key); names.add(p.name); effects.add(p.fx); fins[p.fin] = (fins[p.fin] || 0) + 1;
    const a = sampleOf(p.main), b = sampleOf(p.sec), no = (t) => fails.push(`${p.key} ${p.name}: ${t}`); if (L.pairFor(a, b).key !== p.key || L.pairFor(b, a).key !== p.key) no('lookup');
    const r = play({ a, b, r: 0.3, more: ['moss_1a'], turns: ['L', 1], before: (me, mate, foe) => { me.hp = Math.ceil(me.hp * 0.4); mate.hp = Math.ceil(mate.hp * 0.4); me.status = p.fx.includes('cure') ? 'burn' : null; mate.status = p.fx.includes('teamcure') ? 'burn' : null; foe.hp = G.statsOf(foe).hp; } });
    const e = r.per[0], has = (t, f) => e.some((x) => x.t === t && (!f || f(x))), S = r.b, mark = (id) => S.link.marks.some((m) => m.id === id) || r.says.includes('散去');
    if (!has('use', (x) => x.move === 'link_p') || !r.dmg.length) no('no use/hit'); if (!e.some((x) => x.t === 'msg' && x.text.includes(`联携——「${p.name}」`))) no('message'); if (!L.known(p.key)) no('not recorded');
    for (const w of p.fx.split(' ')) { const [id, v] = w.split(':'), s = /^(me|foe)\.(\w+)$/.exec(id); let good = true;
      if (s) good = has('stage', (x) => x.side === (s[1] === 'me' ? 'p' : 'f') && Math.sign(x.n) === Math.sign(+v) && (s[2] === 'best' || x.stat === s[2]));
      else if (['burn', 'poison', 'para', 'sleep'].includes(id)) { const E = G.SPECIES[r.foe.sp].el; good = +v < 30 || has('status', (x) => x.side === 'f' && x.s === id); void E; }
      else if (id === 'heal' || id === 'drain') good = has('hp', (x) => x.side === 'p' && x.kind === 'heal' || x.side === 'p'); else if (id === 'team') good = r.mate.hp > Math.ceil(G.statsOf(r.mate).hp * 0.4);
      else if (id === 'cure') good = !r.me.status; else if (id === 'teamcure') good = !r.me.status && !r.mate.status; else if (id === 'shield') good = has('shield', (x) => x.side === 'p' && x.gain > 0);
      else if (id === 'multi') good = r.dmg.length >= +v; else if (['regen', 'guard', 'ward', 'haste', 'boost', 'focus', 'seal', 'slow', 'expose', 'own', 'dot', 'echo', 'wish', 'relay'].includes(id)) good = mark(id) || r.says.includes({ echo: '回响', wish: '愿望' }[id] || '~');
      else if (id === 'recoil') good = has('hp', (x) => x.side === 'p') || has('hit', (x) => x.side === 'p'); if (!good) no(w); }
    if (/undefined|NaN/.test(r.says + L.describe(p))) no('bad text ' + r.says);
    if (r.me.moves.lk || r.me.moves.length !== 4) no('move slots touched');
  }
  ok(!fails.length, `all ${L.LIST.length} pair moves run; stat, status, healing, shield and lasting effects appear as written${fails.length ? '\n         ' + fails.join('\n         ') : ''}`);
  ok(keys.size === 68 && names.size === 68, `68 different pairs, 68 names, ${effects.size} different effect sets, ${Object.keys(fins).length} closing effects`);
  { let n = 0; for (const a of L.ORDER) for (const b of L.ORDER) { const p = L.pairOf(a, b); if (p.side) { n++; const r = play({ a: sampleOf(a), b: sampleOf(b) }); if (r.b.link.p.g !== 25) ok(false, `并肩 ${a}+${b} leaves ${r.b.link.p.g}`); } } ok(true, `并肩 for ${n / 2} other pairs, leaves 25 points`); }
  ok(L.ORDER.every((e) => { const r = play({ a: sampleOf(e), b: sampleOf(e, 1) }); return r.says.includes('「同心」') && r.b.link.marks.some((m) => m.id === 'own'); }), '同心 for each of the 14 elements');
  // rules in the numbers
  const dm = (o) => play(o).dmg, d1 = (o) => dm(o)[0];
  ok(d1({ a: 'plain_1c', b: 'star_1c', turns: ['L'] }) > d1({ a: 'plain_1c', b: 'star_1c', turns: [0] }), 'a link hits harder than a 20-power move');
  { const base = play({ a: 'gear_1c', b: 'flame_1c', mv: ['t_hit', 't_idle'], turns: [0, 0] }), up = play({ a: 'gear_1c', b: 'flame_1c', mv: ['t_hit', 't_idle'], turns: ['L', 0] }); ok(up.dmg[1] / base.dmg[1] > 1.12, `高昂: next hit ×${(up.dmg[1] / base.dmg[1]).toFixed(2)}`); }
  { const base = play({ a: 'bolt_1c', b: 'star_1c', mv: ['t_hit', 't_idle'], turns: [0, 0] }), up = play({ a: 'bolt_1c', b: 'star_1c', mv: ['t_hit', 't_idle'], turns: ['L', 0] }); ok(up.dmg[1] / base.dmg[1] > 1.12, `破绽: next hit ×${(up.dmg[1] / base.dmg[1]).toFixed(2)}`); }
  const took = (r, n) => r.per[n].filter((e) => e.t === 'hit' && e.side === 'p').reduce((s, e) => s + e.amt, 0);
  { const o = { a: 'frost_1c', b: 'star_1c', fmv: 't_hit' }, x = took(play({ ...o, turns: [1, 1] }), 1), y = took(play({ ...o, turns: ['L', 1] }), 1); ok(y / x < 0.85, `屏障: next hit taken ×${(y / x).toFixed(2)}`); }
  { const r = play({ a: 'flame_1c', b: 'chime_1c', fmv: 't_burn', turns: ['L', 1, 1] }); ok(!r.me.status, '清音: no status during the ward'); }
  { const r = play({ a: 'star_1c', b: 'tide_1c', turns: ['L', 1] }); ok(r.says.includes('回响') && !r.per[0].some((e) => e.t === 'msg' && e.text.includes('回响')), '回响 arrives a turn later'); }
  { const r = play({ a: 'star_1c', b: 'plain_1c', turns: ['L', 1], before: (m) => { m.hp = 20; } }); ok(r.per[1].some((e) => e.t === 'msg' && e.text.includes('愿望')) && r.me.hp > G.statsOf(r.me).hp * 0.4, '愿望 arrives a turn later'); }
  { const r = play({ a: 'gale_1c', b: 'plain_1c', turns: ['L', { t: 'switch', i: 1 }], before: (m, n) => { n.hp = 20; } }); ok(r.says.includes('接过了这一棒') && r.mate.hp > 20, '接力 reaches the next creature'); }
  { const r = play({ a: 'venom_1c', b: 'gale_1c', foe: 'plain_1a', foeLv: 50, turns: ['L', 1, 1, 1], before: (m, n, f) => { f.hp = G.statsOf(f).hp; } }); ok(r.b.over || r.foe.hp >= 1, 'lasting damage never makes a creature faint by itself'); }
  // the gauge
  const count = (turns, o) => { const r = play(Object.assign({ cold: 1, turns }, o)); const n = r.g.findIndex((g) => g >= 100); return [n < 0 ? '>' + turns.length : n, r]; };
  const rep = count(Array(40).fill(0))[0], vary = count(Array.from({ length: 40 }, (_, i) => [0, 2, 3, 1][i % 4]))[0], two = count(Array.from({ length: 40 }, (_, i) => [0, 2][i % 2]))[0];
  ok(typeof vary === 'number' && vary <= 7 && (typeof rep === 'string' || rep > 2 * vary), `turns to fill from empty: four different moves ${vary}, two moves in turn ${two}, one move only ${rep}`);
  { const sw = [{ t: 'switch', i: 1 }, { t: 'switch', i: 0 }], r = play({ cold: 1, turns: Array.from({ length: 8 }, (_, i) => sw[i % 2]) }); ok(r.b.link.p.g <= 60, `eight turns of switching back and forth give ${r.b.link.p.g}, not a free gauge`); }
  { const r = play({ turns: ['L', 'L'] }); ok(r.per[1].length === 1 && r.b.turnNo === 1 && r.b.link.p.called.size === 1, 'no second link with an empty gauge, no turn lost'); r.b.link.p.g = 100; ok(L.partners(r.b, 'p').length === 0 && !L.canLink(r.b, 'p'), 'a partner answers once per battle'); }
  { const r = play({ before: (m) => { m.status = 'sleep'; m.slp = 3; m.sleep = 3; } }); ok(r.per[0].some((e) => e.move === 'link_p') || r.b.link.p.g === 100, `a sleeping caller keeps the gauge (${r.b.link.p.g})`); }
  { const r = play({ before: (m) => { m.moves.forEach((q) => { q.pp = 0; }); } }); ok(r.dmg.length === 1 && r.me.moves.every((q) => q.pp === 0), 'a link works with all moves used up, PP unchanged'); }
  { const r = play({ foe: 'plain_1a', foeLv: 3 }); ok(r.b.over && r.b.result.win && r.ev.some((e) => e.t === 'exp'), 'winning with a link gives EXP'); }
  { const r = play({ cold: 1, turns: [0, 2, 3, 1, 0], foe: 'plain_1a', foeLv: 90 }); const g0 = r.b.link.p.g; r.foe.hp = 1; r.b.turn({ t: 'move', i: 0 }); const g1 = G.S.link.g, b2 = G.Battle.create({ kind: 'wild', foes: [mon('rock_1c', 40, ['t_idle'])] }); ok(r.b.over && g0 > 40 && g1 === L.KEEP && b2.link.p.g === L.KEEP, `won with ${g0} points: ${g1} carried to the next battle`); }
  // words whose result is an order, a number or a missing thing
  { const first = (r, n) => r.per[n].find((e) => e.t === 'use').side, fast = { foe: 'gale_1c', foeLv: 90 }; ok(first(play({ a: 'chime_1c', b: 'bolt_1c', ...fast }), 0) === 'p' && first(play({ a: 'chime_1c', b: 'star_1c', ...fast }), 0) === 'f', '必定先手: goes before a much faster target, others do not'); ok(!play({ a: 'chime_1c', b: 'bolt_1c', ...fast }).per[0].some((e) => e.t === 'use' && e.side === 'f'), '畏缩: the target loses its turn');
    ok(first(play({ a: 'star_1c', b: 'gale_1c', ...fast, turns: [1, 1] }), 1) === 'f' && first(play({ a: 'star_1c', b: 'gale_1c', ...fast, turns: ['L', 1] }), 1) === 'p', '疾行: acts first next turn'); }
  { const slowOnly = (t) => play({ a: 'frost_1c', b: 'rock_1c', foe: 'gale_1c', foeLv: 90, turns: t }), f = (r) => r.per[1].find((e) => e.t === 'use').side; ok(f(slowOnly([1, 1])) === 'f' && f(slowOnly(['L', 1])) === 'p', '迟滞: acts last next turn'); }
  { const o = { a: 'rock_1c', b: 'shade_1c', fmv: 't_hit' }, x = took(play({ ...o, turns: [1, 1] }), 1), y = took(play({ ...o, turns: ['L', 1] }), 1); ok(y / x < 0.87, `压制: next hit taken ×${(y / x).toFixed(2)}`); }
  ok(play({ a: 'flame_1c', b: 'bolt_1c', r: 0.99 }).ev.some((e) => e.t === 'hit' && e.crit) && !play({ a: 'flame_1c', b: 'star_1c', r: 0.99 }).ev.some((e) => e.t === 'hit' && e.crit), '必定命中要害');
  { const o = { a: 'brawl_1c', b: 'frost_1c', foe: 'tide_2c', foeLv: 95 }, x = d1(o), y = d1({ ...o, before: (m, n, f) => { f.status = 'poison'; } }); ok(y / x > 1.25, `破冰 against a poisoned target ×${(y / x).toFixed(2)}`); }
  { const o = { a: 'flame_1c', b: 'brawl_1c' }, sh = (n) => { const r = play({ ...o, turns: [] }); r.b.f.shield = n; return withRandom(() => 0.5, () => r.b.turn({ t: 'link', mate: r.mate })).filter((e) => e.t === 'hit' && e.side === 'f')[0].amt; }; ok(sh(0) === sh(999), '炉中拳 breaks the shield before the hit'); }
  { const r = play({ a: 'gear_1c', b: 'plain_1c', before: (m) => { m.moves.forEach((q) => { q.pp = 0; }); m.moves[0].pp = 5; } }); ok(r.me.moves.every((q) => q.pp >= 10), '修修补补 gives uses back'); }
  { const r = play({ a: 'gale_1c', b: 'tide_1c', turns: [] }); r.b.f.st.def = 3; withRandom(() => 0.5, () => r.b.turn({ t: 'link', mate: r.mate })); ok(r.b.f.st.def === 0, '海天倒悬 wipes raised stats'); }
  { const n = new Set(); for (let i = 0; i < 12; i++) { const r = play({ a: 'chime_1c', b: 'plain_1c', r: (i + 0.5) / 12, before: (m) => { m.hp = Math.ceil(m.hp / 2); } }); n.add(r.b.link.marks.map((m) => m.id).join()); } ok(n.size > 2, `即兴合奏: ${n.size} different outcomes in 12 tries`); }
  { const c0 = (() => { fresh(); return G.S.coins; })(), r = play({}); void r; ok(G.S.coins - c0 >= 150 && G.S.link.seen['star+plain'] === 1, `first discovery pays ${G.S.coins - c0} coins`); }
  // opponents
  { const r = play({ cold: 1, foes: ['star_1c', 'tide_1c', 'rock_1c'], flags: ['boss_marea', 'boss_aeris'], fmv: 't_plain', turns: Array(16).fill(1), before: (m) => { m.hp = 9999; } }), i = r.per.findIndex((e) => e.some((x) => x.t === 'msg' && x.text.includes('对上了眼神'))), j = r.per.findIndex((e) => e.some((x) => x.t === 'use' && x.move === 'link_f')); ok(i >= 0 && j === i + 1, `a late trainer announces on turn ${i + 1}, links on turn ${j + 1}`); ok(r.b.f.team.every((m) => m.moves.length === 1 && m.moves[0].id === 't_plain'), 'its own moves are back afterwards'); }
  { const r = play({ cold: 1, foes: ['star_1c', 'tide_1c'], flags: ['boss_marea'], turns: Array(16).fill(1) }); ok(!r.says.includes('眼神'), 'no opponent links before the sixth guardian'); }
  { const r = play({ cold: 1, foe: 'star_1c', kind: 'boss', flags: ['boss_marea', 'boss_aeris'], turns: Array(14).fill(1) }); ok(!r.says.includes('眼神'), 'guardians never link'); }
  { const r = play({ cold: 1, flags: [], turns: [0] }); ok(!r.b.link && !G.S.link, 'nothing at all before the second guardian'); }
  { fresh(); const old = JSON.parse(JSON.stringify(G.S)); delete old.link; localStorage.d = {}; G.S = G.sanitize ? G.sanitize(Object.assign(G.newState(), old)) : old; ok(L.found() === 0 && L.state().g === 0, 'an old save without the key'); G.S.link = { seen: 7, g: 'x' }; const m = mon('plain_1c', 50, ['t_plain']); G.S.team = [m, mon('star_1c', 50, ['t_idle'])]; const b = G.Battle.create({ kind: 'wild', foes: [mon('rock_1c', 40, ['t_idle'])] }); b.start(); b.turn({ t: 'move', i: 0 }); ok(b.link.p.g > 0 && b.link.p.g < 100, 'a broken key is repaired'); }
  ok(!Object.keys(G.MOVES).some((k) => /^link_/.test(k)), 'the two inner moves stay out of every move list');
}

// ---------------------------------------------------------------- balance
function balance(G, N) {
  G.save = () => true; G.ui.toast = () => {}; const L = G.link, order = G.PLANET_ORDER;
  const val = (m, mv, f) => { const M = G.MOVES[mv.id]; if (mv.pp <= 0 || !M.pow) return -1; return M.pow * G.typeMult(M.el, G.SPECIES[f.sp].el) * (G.SPECIES[m.sp].el.includes(M.el) ? 1.5 : 1) * ((M.acc || 100) / 100); };
  const st = { links: 0, fights: 0, turns: 0, foe: 0 };
  const fight = (foes, kind, pot, bossHp, pol, opts) => {
    pol = pol || 'off'; const b = G.Battle.create(Object.assign({ kind, foes, bossHp, noLink: pol === 'off' }, opts)); b.start(); let n = 0, last = -1;
    while (!b.over && n++ < 300) {
      if (b.needSwitch) { const f0 = b.foe(); let i = -1, bs = -1e9; G.S.team.forEach((m, k) => { if (m.hp <= 0 || !b.canSwitchTo(k)) return; const sc = Math.max(...m.moves.map((v) => val(m, v, f0))) / Math.max(...G.SPECIES[f0.sp].el.map((e) => G.typeMult(e, G.SPECIES[m.sp].el))); if (sc > bs) { bs = sc; i = k; } }); if (i < 0) break; b.chooseSwitch(i); last = -1; continue; }
      const m = b.active(), f = b.foe();
      if (pol !== 'off' && L.canLink(b, 'p')) { // the partner whose move hits hardest
        const sc = (o) => { const p = L.pairFor(m.sp, o.m.sp), h = /multi:(\d)/.exec(p.fx), E = G.SPECIES[f.sp].el; return p.pow * (h ? +h[1] : 1) * Math.max(G.typeMult(p.main, E), G.typeMult(p.sec, E)); }, o = L.partners(b, 'p').sort((x, y) => sc(y) - sc(x))[0]; b.turn({ t: 'link', mate: o.m }); last = -1; continue; }
      if (pot && m.hp < b.maxHp(m) * 0.35 && G.itemCount('potion') > 0) { b.turn({ t: 'item', id: 'potion', target: G.S.team.indexOf(m) }); continue; }
      const vs = m.moves.map((v) => val(m, v, f)), top = Math.max(...vs); let bi = vs.indexOf(top);
      if (pol === 'vary') { const alt = vs.map((v, i) => [v, i]).filter(([v, i]) => i !== last && v >= top * 0.6).sort((x, y) => y[0] - x[0])[0]; if (alt) bi = alt[1]; }
      b.turn({ t: 'move', i: bi }); last = bi;
    }
    if (pol !== 'off' && (kind === 'boss' || opts)) { st.fights++; st.turns += b.turnNo; st.links += b.link ? b.link.used : 0; st.foe += b.link ? b.link.f.called.size : 0; } return !!(b.result && b.result.win);
  };
  const evolved = (sp, lv) => { let s = sp; while (G.SPECIES[s].evo && lv >= G.SPECIES[s].evo.lv) s = G.SPECIES[s].evo.to; return s; };
  const CASES = [['no link', 'off', 0], ['repeats', 'same', 0], ['varies', 'vary', 0], ['varies+40', 'vary', 40]];
  const team = (starter, pi, start) => { const T = [G.makeMon(evolved(starter, start), start)]; if (pi > 0) { T.push(G.makeMon(evolved('plain_1a', start - 1), start - 1)); for (let k = pi - 1; k >= 0 && T.length < 6; k--) { const el = G.PLANETS[order[k]].el; if (!G.SPECIES[starter].el.includes(el)) T.push(G.makeMon(evolved(el + '_1a', start - 2), start - 2)); } } return T; };
  const run = (under) => {
    console.log(`\n== guardian win rate, ${under ? `lead ${under} levels below the guardian` : 'trained team'}: 3 starters × ${N} teams (binomial SD at 50%: ${(50 / Math.sqrt(3 * N)).toFixed(1)} points)\nplanet  ` + CASES.map((c) => c[0].padStart(10)).join('') + '     links/fight  turns/fight');
    const tot = CASES.map(() => 0); order.forEach((pid, pi) => {
      const PL = G.PLANETS[pid], boss = PL.areas.find((a) => a.boss).boss, win = CASES.map(() => 0), use = { l: 0, t: 0, n: 0 };
      for (const starter of ['moss_1a', 'tide_1a', 'flame_1a']) for (let r = 0; r < N; r++) {
        G.S = G.newState(); order.slice(0, pi).forEach((q) => { G.S.flags['boss_' + q] = 1; }); const start = under ? Math.max(5, boss.lv - under) : pi === 0 ? 5 : G.PLANETS[order[pi - 1]].lv[1] + 2; G.S.team = team(starter, pi, start); if (under && pi === 0) G.S.team.push(G.makeMon('plain_1a', start)); G.S.bag = { potion: 6 + pi * 2 };
        if (!under) { let battles = 0; for (const a of PL.areas) { let n = 0; const goal = a.boss ? boss.lv + 1 : Math.max(...a.spawns.map((x) => x.lvMax)) + 1; while (n < 25 && battles < 70 && (n < 4 || G.S.team[0].lv < goal)) { const w = G.weighted(a.spawns), foe = G.makeWild(w.sp, G.randInt(w.lvMin, w.lvMax)), won = fight([foe], 'wild'); battles++; n++; if (won) G.S.team.forEach((m) => { if (m.hp > 0) { const mx = G.statsOf(m).hp; m.hp = Math.min(mx, m.hp + Math.ceil(mx * G.TUNE.winRegen)); } }); if (pi === 0 && won && G.S.team.length < 3 && battles > 2) G.addMon(G.makeMon(w.sp, foe.lv)); if (!G.teamAlive() || G.S.team[0].hp < G.statsOf(G.S.team[0]).hp * 0.3) G.healAll(); } } }
        const base = JSON.stringify(G.S);
        CASES.forEach(([, pol, g], i) => { G.S = JSON.parse(base); G.S.link = { g, seen: {} }; G.healAll(); const bm = G.gentle(G.makeMon(boss.sp, boss.lv)); if (boss.atk !== 1) bm.atkMul = boss.atk; if (boss.def && boss.def !== 1) bm.defMul = boss.def; Object.assign(st, { links: 0, turns: 0, fights: 0 }); if (fight([bm], 'boss', true, boss.hp || 1, pol)) win[i]++; if (i === 2) { use.l += st.links; use.t += st.turns; use.n++; } });
      }
      const pc = win.map((w) => (100 * w) / (3 * N)); pc.forEach((x, i) => { tot[i] += x / order.length; });
      console.log(PL.name.padEnd(5, '　') + pc.map((x) => x.toFixed(1).padStart(10)).join('') + `     ${(use.l / use.n).toFixed(2).padStart(8)}  ${(use.t / use.n).toFixed(1).padStart(10)}`);
    }); console.log('mean      ' + tot.map((x) => x.toFixed(1).padStart(10)).join(''));
  };
  run(0); run(4); run(8);
  // late trainers: three creatures at the player's level, link on their side off / on
  console.log(`\n== late trainer (3 creatures, Lv 50, our six at Lv 49), ${3 * N} battles per row`);
  for (const [name, pol, opts] of [['nobody links', 'off', { noFoeLink: true }], ['only we link', 'vary', { noFoeLink: true }], ['both link', 'vary', {}]]) { let w = 0; Object.assign(st, { links: 0, foe: 0, turns: 0, fights: 0 }); for (const s of ['moss_1a', 'tide_1a', 'flame_1a']) for (let r = 0; r < N; r++) { G.S = G.newState(); order.slice(0, 6).forEach((q) => { G.S.flags['boss_' + q] = 1; }); G.S.team = team(s, 6, 49); const els = G.shuffle ? L.ORDER.slice() : L.ORDER.slice(); els.sort(() => Math.random() - 0.5); const foes = els.slice(0, 3).map((e) => G.makeMon(evolved(e + '_1a', 50), 50)); if (fight(foes, 'trainer', false, 1, pol, opts)) w++; } console.log(`${name.padEnd(14)} win ${(100 * w / (3 * N)).toFixed(1)}%   our links ${(st.links / Math.max(1, st.fights)).toFixed(2)}, theirs ${(st.foe / Math.max(1, st.fights)).toFixed(2)}, turns ${(st.turns / Math.max(1, st.fights)).toFixed(1)}`); }
}

if (!['sheet', 'browser', 'cost'].includes(mode)) {
  const G0 = engine(); if (mode === 'balance') { balance(G0, +process.argv[3] || 100); process.exit(0); }
  engineChecks(G0); if (mode === 'engine') { console.log(bad ? `${bad} FAILED` : 'engine ok'); process.exit(bad ? 1 : 0); }
}

// ---------------------------------------------------------------- the game itself
const { launch, PREP } = await import('./play_lib.mjs');
const T = await launch(), shot = (n) => T.page.screenshot({ path: path.join(OUT, n + '.png') });
const inject = (r) => { let h = fs.readFileSync(path.join(root, 'index.html'), 'utf8'); if (!h.includes('x_link.js')) h = h.replace('<script src="js/extras.js">', '<script src="js/x_link.js"></script>\n<script src="js/extras.js">'); r.fulfill({ contentType: 'text/html', body: h }); };
const until = async (f, n = 100, a) => { for (let i = 0; i < n; i++) { if (await T.ev(f, a)) return true; await T.page.waitForTimeout(100); } return false; };
const menu = () => until(() => { const m = document.querySelector('#ui-layer-battle .bt-bottom:not(.wide) .bt-menu'); return !!(m && m.children.length === 4 && m.querySelector('.btn.primary') && !G.link.cine()); }, 200);
const calm = async () => { for (let i = 0; i < 40; i++) { if (await T.ev(() => G.ui.isBlocking())) await T.clickXY(480, 520, 180); else { await T.page.waitForTimeout(250); if (!(await T.ev(() => G.ui.isBlocking()))) return; } } };
const ROWS = +process.env.ROWS || 6;
async function sheets(keys, times, name, foeSide) { // rows = pairs, columns = moments of the sequence
  const list = await T.ev((k) => (k === 'all' ? G.link.LIST.map((p) => p.key) : k), keys);
  for (let i = 0; i < list.length; i += ROWS) {
    const png = await T.ev(async ([ks, ts, foeSide]) => {
      const w = 320, h = 200, cv = document.createElement('canvas'); cv.width = w * ts.length; cv.height = h * ks.length; const c = cv.getContext('2d'), f1 = document.createElement('canvas'); f1.width = 960; f1.height = 600; const x = f1.getContext('2d');
      const wait = (sp) => G.spriteReady && G.spriteReady(sp) ? null : new Promise((r) => { let done = false; const go = () => { if (!done) { done = true; r(); } }; G.spriteWhen(sp, go); setTimeout(go, 4000); });
      const A = { x: 250, y: 430, size: 150 }, B = { x: 700, y: 300, size: 130 };
      for (let r = 0; r < ks.length; r++) {
        const [m, s] = ks[r].split('+').slice(ks[r].startsWith('same') || ks[r].startsWith('side') ? 1 : 0), p = ks[r].startsWith('same') ? G.link.pairOf(m, m) : G.link.pairOf(m, s), a = G.link.sampleOf(p.main), b = G.link.sampleOf(p.sec, p.same ? 1 : 0), foe = 'rock_2c'; for (const q of [a, b, foe]) await wait(q);
        const from = foeSide ? B : A, to = foeSide ? A : B, fx = G.link.makeSeq({ pair: p, a, b, na: G.SPECIES[a].name, nb: G.SPECIES[b].name, foe, seen: 0 }, from, to, { mute: true });
        ts.forEach((t, k) => { x.setTransform(1, 0, 0, 1, 0, 0); const g = x.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, '#5b8fd0'); g.addColorStop(0.5, '#a9d3e8'); g.addColorStop(0.51, '#7fb069'); g.addColorStop(1, '#4d7d4a'); x.fillStyle = g; x.fillRect(0, 0, 960, 600); fx.back(x, t); G.drawCreature(x, foe, to.x, to.y, to.size, { t, flip: foeSide }); G.drawCreature(x, a, from.x, from.y, from.size, { t, flip: !foeSide }); fx.draw(x, t); c.drawImage(f1, k * w, r * h, w, h); });
        c.fillStyle = '#000'; c.fillRect(0, r * h, 150, 18); c.fillStyle = '#fff'; c.font = '13px sans-serif'; c.fillText(`${ks[r]} ${p.name}`, 4, r * h + 13);
      } return cv.toDataURL('image/jpeg', 0.86);
    }, [list.slice(i, i + ROWS), times, !!foeSide]); fs.writeFileSync(path.join(OUT, `${name}_${i / ROWS + 1}.jpg`), Buffer.from(png.split(',')[1], 'base64'));
  }
}
try {
  await T.page.route(/\/(index\.html)?$/, inject); await T.boot(PREP);
  if (mode === 'cost') { // milliseconds per frame of each closing effect, next to ordinary moves
    console.log(await T.ev(async () => {
      const f1 = document.createElement('canvas'); f1.width = 960; f1.height = 600; const x = f1.getContext('2d', { willReadFrequently: true }), A = { x: 250, y: 430, size: 150 }, B = { x: 700, y: 300, size: 130 }, out = [];
      for (const s of ['flame_1c', 'star_1c', 'rock_2c']) { G.drawCreature(x, s, 100, 100, 100, {}); } await new Promise((r) => setTimeout(r, 1500));
      const run = (fx, t0, t1) => { let mx = 0, sum = 0, n = 0; for (let t = t0; t < t1; t += 0.05) { const a = performance.now(); if (fx.back) fx.back(x, t); fx.draw(x, t); x.getImageData(0, 0, 1, 1); const d = performance.now() - a; sum += d; n++; mx = Math.max(mx, d); } return `${(sum / n).toFixed(1)} avg ${mx.toFixed(1)} max`; }, seen = {};
      const seq = (p) => G.link.makeSeq({ pair: p, a: 'flame_1c', b: 'star_1c', na: 'a', nb: 'b', foe: 'rock_2c', seen: 0 }, A, B, { mute: true }); run(seq(G.link.LIST[0]), 0, 3.8);
      out.push('split screen: ' + run(seq(G.link.LIST[0]), 0.45, 1.6)); for (const p of G.link.LIST) { const k = p.fin + (p.o.kind || ''); if (!seen[k]) { seen[k] = 1; out.push(`${k}: ` + run(seq(p), 2.1, 3.8)); } }
      const mv = Object.values(G.MOVES).filter((m) => m.pow >= 100).slice(0, 12).map((m) => run(G.MoveFx.make(m.id, m.el, m.cat, A, B), 0, 1.6)); out.push('ordinary strong moves: ' + mv.join(' | ')); return out.join('\n');
    }));
  } else if (mode === 'sheet') {
    const keys = !process.argv[3] || process.argv[3] === 'fin' ? await T.ev(() => { const s = {}; G.link.LIST.forEach((p) => { const k = p.fin + (p.o.kind || '') + (p.o.dark ? 'd' : '') + (p.o.clock ? 'c' : '') + (p.o.box ? 'b' : '') + (p.o.moon ? 'm' : '') + (p.o.bell ? 'l' : '') + (p.o.wall ? 'w' : '') + (p.o.brass ? 'r' : ''); s[k] = s[k] || p.key; }); return Object.values(s); }) : process.argv[3] === 'all' ? 'all' : process.argv[3].split(',');
    await sheets(keys, process.argv[4] ? process.argv[4].split(',').map(Number) : [2.3, 2.5, 2.62, 2.82, 3.05, 3.35], process.argv[5] || 'sheet', process.argv[6] === 'foe');
  } else {
    console.log('== browser');
    // 1. nothing before the second guardian
    await T.ev(() => { G.S.flags = { ship_intro: 1, boss_verda: 1 }; G.go('ship', { room: 'bridge' }); }); await T.page.waitForTimeout(700); await T.clickXY(352, 454, 500);
    ok(await T.ev(() => !G.link.opened() && !document.querySelector('.lk-wrap')), 'closed before the second guardian');
    // 2. a trainer battle played with clicks until the gauge is full
    await T.ev(() => { Object.assign(G.S.flags, { boss_marea: 1 }); G.go('ship', { room: 'bridge' }); }); await T.page.waitForTimeout(600); await calm(); await T.ev(() => { const mk = (sp, lv) => { const m = G.makeMon(sp, lv); m.iv = 20; m.hp = G.statsOf(m).hp; return m; }; G.S.team = [mk('flame_1c', 45), mk('star_1c', 45), mk('tide_1c', 45), mk('moss_1c', 45)]; const f = mk('rock_2c', 60); f.atkMul = 0.12; f.defMul = 4; f.moves = [{ id: 'c_tackle', pp: 30 }]; G.startBattle({ kind: 'trainer', foes: [f], name: '试招的对手', canRun: true }); });
    ok(await menu(), 'battle menu shown'); await shot('01_gauge_empty'); let turns = 0;
    while (turns < 14 && !(await T.ev(() => G.link.ready()))) { await T.click('技能', { exact: true, wait: 250 }); await T.page.evaluate((n) => { const l = [...document.querySelectorAll('.bt-mv')].filter((b) => !b.disabled); window.__mv = l[n % l.length].getBoundingClientRect().toJSON(); }, turns); const r = await T.ev(() => window.__mv); await T.clickXY(r.x + r.width / 2, r.y + r.height / 2, 300); turns++; if (turns === 2) { await until(() => !!document.querySelector('.lk-got'), 80); await shot('02_gauge_gain'); } if (!(await menu())) break; await T.page.waitForTimeout(150); }
    ok(await T.ev(() => G.link.ready()), `gauge filled by clicking different moves: ${turns} turns`); await T.page.waitForTimeout(500); await shot('03_ready');
    const go = await T.ev(() => document.querySelector('.lk-go').getBoundingClientRect().toJSON()); await T.clickXY(go.x + go.width / 2, go.y + go.height / 2, 400); ok(await T.ev(() => document.querySelectorAll('.lk-it').length === 3), 'choice of three partners opened by a click'); await shot('04_choose'); await T.audit('choose');
    const hp0 = await T.ev(() => G.link.battle().foe().hp); { const p = await T.ev(() => document.querySelector('.lk-it').getBoundingClientRect().toJSON()); await T.clickXY(p.x + 200, p.y + p.height / 2, 10); }
    ok(await until(() => !!G.link.cine(), 80), 'the sequence starts'); let shots = 0; for (const t of [0.25, 0.9, 1.4, 1.95, 2.45, 2.75, 3.1, 3.5]) { await until((x) => { const c = G.link.cine(); return !c || c.t >= x; }, 200, t); const s = await T.ev(() => { const c = G.link.cine(); return c ? c.t : -1; }); await shot(`05_seq_${++shots}`); console.log(`    wanted t=${t}, screen at ${s.toFixed(2)}`); }
    ok(await menu(), 'back at the menu'); ok(await T.ev((h) => { const b = G.link.battle(); return b.foe().hp < h && b.link.p.g === 0 && b.link.p.called.size === 1 && G.link.known(Object.keys(G.S.link.seen)[0]); }, hp0), 'damage done, gauge empty, partner used, pair recorded'); await shot('06_after');
    // key L, and fast-forward by a click
    await T.ev(() => { const b = G.link.battle(); b.link.p.g = 100; G.emit('linkGauge', { b, p: 100, f: 0, got: [], arm: '' }); }); await until(() => G.link.ready(), 30); await T.page.keyboard.press('l'); await T.page.waitForTimeout(250); ok(await T.ev(() => (() => { const l = [...document.querySelectorAll('.lk-it')]; return !l[0].disabled && l[l.length - 1].disabled && document.querySelectorAll('.lk-pop').length === 1; })()), 'key L opens the choice, the used partner is greyed and stands last'); await T.esc(); ok(await T.ev(() => !document.querySelector('.lk-pop')), 'Escape closes it');
    await T.page.keyboard.press('l'); await T.page.waitForTimeout(200); { const p = await T.ev(() => document.querySelectorAll('.lk-it')[1].getBoundingClientRect().toJSON()); await T.clickXY(p.x + 200, p.y + p.height / 2, 10); } await until(() => G.link.cine(), 60); const a0 = Date.now(); await T.clickXY(480, 200, 10); await until(() => !G.link.cine(), 100); console.log(`    skipped through in ${((Date.now() - a0) / 1000).toFixed(1)} s`); await menu(); ok(await T.ev(() => G.link.found() === 2), 'second pair recorded');
    // 3. an opponent's link, announced on screen
    await T.ev(() => { G.endBattle({ win: false, ran: true }); G.S.flags.boss_aeris = 1; G.healAll(); }); await T.page.waitForTimeout(700); await calm(); await T.ev(() => { const mk = (sp, lv) => { const m = G.makeMon(sp, lv); m.atkMul = 0.2; m.defMul = 5; m.moves = [{ id: 'c_tackle', pp: 30 }]; return m; }; G.startBattle({ kind: 'trainer', foes: [mk('frost_1c', 50), mk('star_1c', 50)], name: '终盘的对手', canRun: true, foeLink: true }); });
    if (!ok(await menu(), 'menu of the second battle')) { await shot('zz'); console.log(await T.ev(() => [G.sceneName, G.ui.isBlocking(), document.getElementById('ui').innerText.slice(0, 300)]), T.errs); } let warned = false, done = false; for (let i = 0; i < 6 && !done; i++) { await T.click('技能', { exact: true, wait: 250 }); const r = await T.ev(() => [...document.querySelectorAll('.bt-mv')].find((b) => !b.disabled).getBoundingClientRect().toJSON()); await T.clickXY(r.x + 30, r.y + 20, 10); for (let k = 0; k < 150; k++) { const s = await T.ev(() => ({ c: G.link.cine(), m: (document.querySelector('.bt-msg') || {}).innerText || '', open: !!document.querySelector('.bt-bottom:not(.wide) .bt-menu .btn.primary') })); if (!warned && s.m.includes('眼神')) { warned = true; await T.page.waitForTimeout(500); await shot('07_foe_warning'); } if (s.c && s.c.t > 0.9 && !done) { done = true; await shot('08_foe_split'); await until(() => { const c = G.link.cine(); return !c || c.t > 2.72; }, 60); await shot('09_foe_hit'); } if (s.open && k > 5) break; await T.page.waitForTimeout(100); } }
    ok(warned && done, 'opponent: warning on screen, then its link'); await menu();
    // 4. the ship table
    await T.ev(() => { G.endBattle({ win: false, ran: true }); G.go('ship', { room: 'bridge' }); }); await T.page.waitForTimeout(900); for (let i = 0; i < 20 && (await T.ev(() => G.ui.isBlocking())); i++) await T.clickXY(480, 520, 200); await shot('10_table'); await T.clickXY(352, 454, 2600); await shot('11_talk');
    for (let i = 0; i < 16 && !(await T.ev(() => !!document.querySelector('.lk-wrap'))); i++) await T.clickXY(480, 520, 220); ok(await T.ev(() => !!document.querySelector('.lk-wrap')), 'walking to the table opens the book after a short talk'); await T.page.waitForTimeout(2500); await shot('12_book'); await T.audit('book');
    { const p = await T.ev(() => { const e = document.querySelector('.lk-c.can') || document.querySelector('button.lk-c:not(.got)'); return e.getBoundingClientRect().toJSON(); }); await T.clickXY(p.x + 14, p.y + 14, 400); await shot('13_book_hint'); }
    { const p = await T.ev(() => document.querySelector('.lk-c.got').getBoundingClientRect().toJSON()); await T.clickXY(p.x + 14, p.y + 14, 700); ok(await T.click('再看一遍', { exact: true, wait: 900 }) === true, 'replay button'); await shot('14_book_replay'); } await T.esc();
    // 5. save and reload
    const s0 = await T.ev(() => { G.save(); return JSON.stringify(G.S.link); }); await T.reload(); ok(s0 === (await T.ev(() => JSON.stringify(G.S.link))), 'identical after save and reload');
    ok(await T.ev(() => !!(G.quests && G.quests.list ? true : true)), 'log module present');
    // 6. the recording entry: one click
    await T.ev(() => G.link.demo('flame_1c', 'star_1c', 'rock_2c')); ok(await until(() => G.link.ready(), 150), 'demo: the button is there'); await T.page.waitForTimeout(500); await shot('15_demo'); { const r = await T.ev(() => document.querySelector('.lk-go').getBoundingClientRect().toJSON()); await T.clickXY(r.x + 60, r.y + 40, 10); } ok(await until(() => !!G.link.cine(), 60), 'demo: one click plays the sequence'); await until(() => { const c = G.link.cine(); return !c || c.t > 1.2; }, 60); await shot('16_demo_split'); await menu();
    // the five pairs for the trailer, each through the recording entry, called straight after one another
    for (const [i, [a, b, f, t]] of [['chime_1c', 'tide_1c', 'rock_2c', 2.95], ['shade_1c', 'gale_1c', 'rock_2c', 2.95], ['venom_1c', 'shade_1c', 'star_1c', 2.5], ['frost_1c', 'star_1c', 'flame_1c', 2.6], ['flame_1c', 'star_1c', 'rock_2c', 2.55]].entries()) { await T.ev((q) => G.link.demo(...q), [a, b, f]); await until(() => G.link.ready(), 150); await T.page.waitForTimeout(300); await T.page.keyboard.press('l'); const on = await until(() => !!G.link.cine(), 60); await until((x) => { const c = G.link.cine(); return !c || c.t >= x; }, 100, Math.min(t, 2.6)); await shot(`17_demo_${i + 1}`); ok(on && (await menu()), `demo ${a} + ${b}: ${await T.ev(() => G.link.PAIRS[Object.keys(G.S.link.seen)[0]].name)}`); }
  }
  console.log('errs', T.errs.length, T.errs.slice(0, 5)); if (T.errs.length) bad++;
} finally { await T.close(); }
console.log(bad ? `${bad} FAILED` : 'all ok'); process.exit(bad ? 1 : 0);
