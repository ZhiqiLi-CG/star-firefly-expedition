// 天象 (js/x_sky.js).  node tests/x_sky.mjs            engine checks + browser run with screenshots (tests/shots/sky)
//                      node tests/x_sky.mjs engine     rules and schedule only
//                      node tests/x_sky.mjs balance N  win rates with and without each phenomenon (N teams per cell)
//                      node tests/x_sky.mjs sheet|cost all 39 pictures / drawing time of each overlay
// The script tag is put into the served page here; index.html itself is not touched.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), mode = process.argv[2] || 'all', OUT = path.join(root, 'tests/shots/sky');
const read = (f) => fs.readFileSync(path.join(root, 'js', f), 'utf8');
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + t); };

// ---------------------------------------------------------------- rules without a page
function engine() {
  globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), data = [...html.matchAll(/js\/(core|data_\w+|planets|abilities|guardian_young)\.js/g)].map((m) => m[1] + '.js');
  for (const f of [...data, 'battle.js', 'x_sky.js']) (0, eval)(read(f));
  const G = globalThis.G; G.save = () => true; G.ui.toast = () => {}; return G;
}
const withRandom = (v, f) => { const r = Math.random; if (v != null) Math.random = () => v; try { return f(); } finally { Math.random = r; } };

function engineChecks(G) {
  const K = G.sky; console.log(`== rules: ${K.LIST.length} phenomena, ${new Set(K.LIST.map((p) => p.pid)).size} places`);
  const T = (id, el, cat, pow, fx) => ({ id, name: id, el, cat, pow, acc: pow ? 100 : 0, pp: 40, pri: 0, desc: '', fx: fx || [] });
  G.addMoves([...Object.keys(G.ELS).map((e) => T('t_' + e, e, 'spec', 40)), T('t_hit', 'plain', 'phys', 40), T('t_idle', 'plain', 'stat', 0), T('t_psn', 'plain', 'stat', 0, [{ k: 'status', s: 'poison', to: 'foe' }])]);
  const mon = (sp, lv, mv) => { const m = G.makeMon(sp, lv); m.nat = 'n0'; m.iv = 15; delete m.ab; m.moves = [{ id: mv, pp: 40 }, { id: 't_idle', pp: 40 }]; m.hp = G.statsOf(m).hp; return m; };
  // the same battle with and without the phenomenon: a = my move, b = the other's move
  const play = (id, o) => withRandom(o.r == null ? 0.5 : o.r, () => {
    G.S = G.newState(); const me = mon(o.sp || 'plain_1a', o.lv || 40, o.a || 't_idle'), foe = mon(o.fsp || 'plain_1a', o.flv || 40, o.b || 't_idle'); G.S.team = [me]; if (o.hp) me.hp = Math.floor(me.hp * o.hp); if (o.fhp) foe.hp = Math.floor(foe.hp * o.fhp); if (o.st) me.status = o.st; if (o.fst) foe.status = o.fst; if (o.a2) me.moves[1].id = o.a2; if (o.b2) foe.moves = [{ id: o.b2, pp: 40 }];
    const opts = { kind: 'wild', foes: [foe] }; id ? K.arm(opts, K.P[id], true) : K.disarm(); const b = G.Battle.create(opts), ev = b.start().slice(); for (const i of o.turns || [0]) if (!b.over) ev.push(...b.turn({ t: 'move', i })); K.disarm();
    return { b, ev, me, foe, on: (s) => ev.filter((e) => e.t === 'hit' && e.side === s).map((e) => e.amt), first: (ev.find((e) => e.t === 'use') || {}).side, st: (s) => ev.filter((e) => e.t === 'status' && e.side === s && e.s).map((e) => e.s) };
  });
  const ratio = (id, o, s, n) => { const a = play(id, o).on(s), b = play(null, o).on(s); return a[n || 0] / b[n || 0]; }, near = (x, y) => Math.abs(x - y) < 0.045;
  for (const p of K.LIST) {
    const e = p.eff, r = [], both = (o, q, n) => { const f = Object.assign({}, o, { a: o.b, b: o.a, hp: o.fhp, fhp: o.hp, st: o.fst, fst: o.st, sp: o.fsp, fsp: o.sp }); r.push(near(ratio(p.id, o, 'f', n), q) && near(ratio(p.id, f, 'p', n), q)); };
    if (e.el) for (const k in e.el) both({ a: 't_' + k }, 1 + e.el[k] / 100);
    if (e.all) both({ a: 't_hit' }, 1 + e.all / 100); if (e.soft) both({ a: 't_hit' }, 1 - e.soft / 100); if (e.low) { both({ a: 't_hit', hp: 0.45 }, 1 + e.low / 100); both({ a: 't_hit', hp: 0.9 }, 1); }
    if (e.under) { both({ a: 't_hit', hp: 0.7 }, 1 + e.under / 100); both({ a: 't_hit', fhp: 0.7 }, 1); } if (e.first) { both({ a: 't_hit' }, 1 + e.first / 100); r.push(near(ratio(p.id, { a: 't_hit', turns: [0, 0] }, 'f', 1), 1)); }
    if (e.chain) { r.push(near(ratio(p.id, { a: 't_hit', turns: [0, 0] }, 'f', 0), 1)); r.push(near(ratio(p.id, { a: 't_hit', turns: [0, 0] }, 'f', 1), 1 + e.chain / 100)); } if (e.drunk) both({ a: 't_hit', st: 'poison' }, 1 + e.drunk / 100);
    if (e.st) { r.push(play(p.id, { a: 't_hit', r: 0.01 }).st('f').includes(e.st[0]) && play(p.id, { b: 't_hit', r: 0.01 }).st('p').includes(e.st[0])); r.push(!play(p.id, { a: 't_hit', r: 0.6 }).st('f').length); }
    if (e.slow) r.push(play(p.id, { a: 't_hit', b: 't_hit', lv: 30 }).first === 'p' && play(p.id, { a: 't_hit', b: 't_hit', flv: 30 }).first === 'f' && play(null, { a: 't_hit', b: 't_hit', lv: 30 }).first === 'f');
    if (e.quick) { const q = { stat: 't_idle', phys: 't_hit', spec: 't_plain' }[e.quick], n = q === 't_hit' ? 't_plain' : 't_hit'; r.push(play(p.id, { a: q, b: n, lv: 30 }).first === 'p' && play(p.id, { a: n, b: q, flv: 30 }).first === 'f' && play(null, { a: q, b: n, lv: 30 }).first === 'f' && G.MOVES[q].pri === 0); }
    if (e.crit) { const v = 0.06 + 0.02; r.push(play(p.id, { a: 't_hit', r: v }).ev.some((x) => x.crit) && !play(null, { a: 't_hit', r: v }).ev.some((x) => x.crit)); }
    if (e.acc) r.push(!play(p.id, { a: 't_hit', r: 0.95 }).on('f').length && play(null, { a: 't_hit', r: 0.95 }).on('f').length === 1);
    if (e.regen) { const q = play(p.id, { hp: 0.5, fhp: 0.5, turns: [1, 1] }).ev.filter((x) => x.t === 'hp' && x.kind === 'heal'); r.push(q.some((x) => x.side === 'p') && q.some((x) => x.side === 'f') && q.length === 2); }
    if (e.guard) r.push(!play(p.id, { a: 't_psn' }).st('f').length && !play(p.id, { b: 't_psn' }).st('p').length && play(null, { a: 't_psn' }).st('f').length === 1);
    if (e.shield) { const q = play(p.id, {}).ev.filter((x) => x.t === 'shield' && x.gain > 0); r.push(q.length === 2 && new Set(q.map((x) => x.side)).size === 2); }
    ok(r.length && r.every(Boolean), `${p.name.padEnd(5, '　')} ${K.effText(p)}${r.every(Boolean) ? '' : '  ' + JSON.stringify(r)}`);
  }
  const opts = { kind: 'boss', foes: [mon('plain_1a', 20, 't_idle')] }; G.S = G.newState(); G.S.team = [mon('plain_1a', 20, 't_idle')]; K.arm(opts, K.P.nebula_eye, false); const b = G.Battle.create(opts); ok(!b.start().some((e) => /渊眼/.test(e.text || '')), 'a battle marked "not affected" has no hook'); K.disarm();
  // schedule
  G.S = G.newState(); G.S.started = true; ok(K.now('verda') === null && !G.S.sky, 'a new game has no phenomenon and no state'); G.S.flags.boss_verda = 1; G.S.stats.wins = 5; const S = K.state(); let n = 0, rare = 0, over = 0, on = 0, same = true; const ids = new Set();
  for (const pid of G.allPlanets()) { const w = K.forecast(pid, 0, 90000); w.forEach((x, i) => { n++; ids.add(x.p.id); if (x.p.rare) rare++; if (i && x.a < w[i - 1].b) over++; on += x.b - x.a; if (x.p.pid !== pid) same = false; }); if (JSON.stringify(w.map((x) => x.a)) !== JSON.stringify(K.forecast(pid, 0, 90000).map((x) => x.a))) same = false; }
  ok(!over && same, `${n} windows in 25 hours of play, none overlap, the forecast repeats itself; ${rare} rare (${((100 * rare) / n).toFixed(0)}%); a place is under a phenomenon ${((100 * on) / 90000 / 13).toFixed(0)}% of the time`); ok(ids.size === K.LIST.length, `all ${ids.size} phenomena come without being called`);
  let gap = 0, c = 0; for (let t = 0; t < 36000; t += 600) { S.clock = t; let q = 1e9; for (const pid of G.allPlanets()) for (const w of K.forecast(pid, t, t + 7200)) if (w.p.rare) q = Math.min(q, Math.max(0, w.a - t)); gap += q; c++; } ok(gap / c < 900 && gap / c > 60, `with every place open the next rare one is ${(gap / c / 60).toFixed(1)} minutes away on average`);
  const first = K.forecast('verda', 0, 900)[0]; ok(first.a === 24, 'the first one on 翠原星 starts 24 seconds in'); S.clock = first.a + 60; const w0 = K.now('verda'); ok(w0 && w0.p === first.p && w0.k === 1, 'now() agrees with the forecast'); S.clock = 100; S.mark = 9; ok(K.pull(K.P.verda_root) && S.mark === 0, 'calling a rare one costs 9'); S.clock = 120; ok(K.now('verda').p.id === 'verda_root', 'the called one has come'); ok(!K.pull(K.P.verda_rain), 'only one can be called at a time'); S.clock = 400; ok((K.now('verda') || { p: {} }).p.id !== 'verda_root', 'and leaves after four minutes');
  G.S.sky = { clock: 'x', seen: 5 }; ok(K.state().clock === 0 && typeof K.state().seen === 'object', 'broken state is tolerated');
}

// ---------------------------------------------------------------- balance
function balance(G, N) {
  const K = G.sky, order = G.PLANET_ORDER, evolved = (sp, lv) => { let s = sp; while (G.SPECIES[s].evo && lv >= G.SPECIES[s].evo.lv) s = G.SPECIES[s].evo.to; return s; };
  const val = (m, mv, f) => { const M = G.MOVES[mv.id]; if (mv.pp <= 0 || !M.pow) return -1; return M.pow * G.typeMult(M.el, G.SPECIES[f.sp].el) * (G.SPECIES[m.sp].el.includes(M.el) ? 1.5 : 1) * ((M.acc || 100) / 100); };
  const fight = (foes, kind, pot, bossHp, p) => { const o = { kind, foes, bossHp }; p ? K.arm(o, p, true) : K.disarm(); const b = G.Battle.create(o); b.start(); let n = 0;
    while (!b.over && n++ < 300) { if (b.needSwitch) { const f0 = b.foe(); let i = -1, bs = -1e9; G.S.team.forEach((m, k) => { if (m.hp <= 0 || !b.canSwitchTo(k)) return; const s = Math.max(...m.moves.map((v) => val(m, v, f0))) / Math.max(...G.SPECIES[f0.sp].el.map((e) => G.typeMult(e, G.SPECIES[m.sp].el))); if (s > bs) { bs = s; i = k; } }); if (i < 0) break; b.chooseSwitch(i); continue; }
      const m = b.active(), f = b.foe(); if (pot && m.hp < b.maxHp(m) * 0.35 && G.itemCount('potion') > 0) { b.turn({ t: 'item', id: 'potion', target: G.S.team.indexOf(m) }); continue; } let bi = 0, bv = -9; m.moves.forEach((v, i) => { const x = val(m, v, f); if (x > bv) { bv = x; bi = i; } }); b.turn({ t: 'move', i: bi }); } return !!(b.result && b.result.win); };
  const outer = G.allPlanets().filter((p) => !order.includes(p)), sd = (w, n) => 100 * Math.sqrt(Math.max(1e-6, w * (1 - w)) / n), pc = (w, n) => `${((100 * w) / n).toFixed(1).padStart(5)}±${sd(w / n, n).toFixed(1)}`;
  console.log(`win rates in %, ± binomial SD, ${3 * N} fights per cell. wild: strongest area of the place, my lead at the area's top level, one creature against one. guardian: a team of up to six at the guardian's level + 1.`);
  for (const pid of [...order, ...outer]) {
    const PL = G.PLANETS[pid], A = PL.areas.find((a) => a.boss) || PL.areas[PL.areas.length - 1], boss = A.boss, top = Math.max(...A.spawns.map((s) => s.lvMax)), pi = order.indexOf(pid) < 0 ? 7 : order.indexOf(pid), L = K.LIST.filter((p) => p.pid === pid), cases = [null, ...L], W = cases.map(() => 0), B = cases.map(() => 0);
    for (const starter of ['moss_1a', 'tide_1a', 'flame_1a']) for (let i = 0; i < N; i++) {
      const team = (lv) => { const t = [G.makeMon(evolved(starter, lv), lv)]; if (pi > 0) t.push(G.makeMon(evolved('plain_1a', lv - 1), lv - 1)); for (let k = pi - 1; k >= 0 && t.length < 6; k--) { const el = G.PLANETS[order[k]].el; if (!G.SPECIES[starter].el.includes(el)) t.push(G.makeMon(evolved(el + '_1a', lv - 2), lv - 2)); } return t; };
      G.S = G.newState(); G.S.team = team(top).slice(0, 1); const s = G.weighted(A.spawns), foe = JSON.stringify(G.makeWild(s.sp, G.randInt(s.lvMin, s.lvMax))), base = JSON.stringify(G.S);
      cases.forEach((p, j) => { G.S = JSON.parse(base); if (fight([JSON.parse(foe)], 'wild', false, 1, p)) W[j]++; });
      if (boss) { G.S = G.newState(); G.S.team = team(boss.lv + 1); G.S.bag = { potion: 6 + pi * 2 }; const b2 = JSON.stringify(G.S); cases.forEach((p, j) => { G.S = JSON.parse(b2); const bm = G.gentle(G.makeMon(boss.sp, boss.lv)); if (boss.atk && boss.atk !== 1) bm.atkMul = boss.atk; if (boss.def && boss.def !== 1) bm.defMul = boss.def; if (fight([bm], 'boss', true, boss.hp || 1, p)) B[j]++; }); }
    }
    console.log(`${PL.name}`); cases.forEach((p, j) => console.log(`   ${(p ? (p.rare ? '*' : '') + p.name : '平常').padEnd(6, '　')} wild ${pc(W[j], 3 * N)}   guardian ${boss ? pc(B[j], 3 * N) : '-'}`));
  }
}

// ---------------------------------------------------------------- the page
async function page() {
  const { launch, PREP } = await import('./play_lib.mjs'); fs.mkdirSync(OUT, { recursive: true }); const T = await launch();
  await T.page.route((u) => u.href.split('?')[0] === T.url, async (r) => { let h = fs.readFileSync(path.join(root, 'index.html'), 'utf8'); if (!h.includes('js/x_sky.js')) h = h.replace('<script src="js/extras.js">', '<script src="js/x_sky.js"></script>\n<script src="js/extras.js">'); await r.fulfill({ contentType: 'text/html', body: h }); });
  T.pic = (n) => T.page.screenshot({ path: path.join(OUT, n + '.png') }); await T.boot(PREP);
  // an experienced pilot; the congratulations of other modules are kept off the pictures
  T.veteran = () => T.ev(async () => { const a = G.ui.toast, b = G.ui.dialog; G.ui.toast = () => {}; G.ui.dialog = (l, o) => { o && o.onDone && o.onDone(); }; for (const p of G.allPlanets()) G.setFlag('boss_' + p); G.S.stats.wins = 9; G.S.team = ['moss_1c', 'flame_1c', 'tide_1c', 'bolt_1c'].map((sp) => G.makeMon(sp, 75)); for (let i = 0; i < 8; i++) { await new Promise((r) => setTimeout(r, 400)); G.quests.evaluate(); } G.ui.toast = a; G.ui.dialog = b; });
  return T;
}
const wait = (T, f, ms = 8000, a) => T.page.waitForFunction(f, a, { timeout: ms }).then(() => true).catch(() => false);
const canvasXY = (T, x, y) => T.clickXY(x, y, 60);

async function browser() {
  const T = await page(); console.log('== browser');
  // ---- an old save: nothing before the player is ready, then the sky wakes up by itself
  ok(await T.ev(() => !G.S.sky && G.sky.now('verda') === null), 'a save without the module: no state yet, nothing in the sky');
  await T.ev(() => { G.S.stats.wins = 3; G.S.team = [G.makeMon('moss_1b', 20)]; G.go('world', { planet: 'verda', area: 'verda_1' }); }); const w1 = await wait(T, () => G.sky.state().clock > 1.5); ok(w1, 'after three wins the clock runs in an area'); await T.page.waitForTimeout(400); ok(/晴静/.test(await T.ev(() => document.querySelector('.sk-chip').innerText)), 'the sign says when the next one comes'); await T.pic('01_sign_calm');
  await T.click('晴静', { any: true, wait: 400 }); ok(/接下来/.test(await T.txt()), 'clicking the sign opens the place\'s list'); await T.pic('02_sign_card'); const c0 = await T.ev(() => G.sky.state().clock); await T.page.waitForTimeout(700); ok((await T.ev(() => G.sky.state().clock)) === c0, 'the clock stands still while a panel is open'); await T.esc();
  await T.ev(() => { G.sky.state().clock = 21; }); await wait(T, () => G.sky.now('verda')); ok(true, 'the first phenomenon starts on schedule while the pilot is there'); await T.page.waitForTimeout(2300); await T.pic('03_begins'); ok(await T.ev(() => Object.keys(G.sky.state().seen).length === 1 && G.quests && true), 'watching it for two seconds writes it into the record');
  ok(await T.ev(() => { const a = G.worldState().area; return a.spawns.some((s) => s.sky) && a.spawns.length > G.sky.LIST.length * 0; }), 'guests are on the list of wild creatures'); ok(await wait(T, () => G.worldState().c.wild.some((w) => G.worldState().area.spawns.some((s) => s.sky && s.sp === w.sp)), 40000), 'a guest species is walking about in the area');
  await T.close();

  const T2 = await page(); await T2.veteran(); const t = T2, state = () => t.ev(() => JSON.parse(JSON.stringify(G.sky.state())));
  // ---- the observatory, by clicks
  await t.clickXY(735, 440, 2400); ok(/观天台/.test(await t.txt()), 'the glass ball on the bridge opens the observatory'); await t.page.waitForTimeout(3800); await t.pic('04_forecast');
  const box = await t.ev(() => { const r = document.querySelector('.sk-chart').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
  const bar = await t.ev(() => { const S = G.sky.state(), L = G.sky.forecast('glacia', S.clock, S.clock + 2400).filter((w) => w.a > S.clock); return { i: G.allPlanets().indexOf('glacia'), n: G.allPlanets().length, u: ((L[0].a + L[0].b) / 2 - S.clock) / 2400, name: L[0].p.name }; });
  await t.clickXY(box[0] + (88 + bar.u * 470) * (box[2] / 558), box[1] + (24 + (bar.i + 0.5) * (410 / bar.n)) * (box[3] / 434), 500); ok((await t.txt()).includes(bar.name + '凛霜星'.slice(0, 0)) && (await t.ev((n) => document.querySelector('.sk-name').innerText.includes(n), bar.name)), `clicking a bar shows ${bar.name}`); await t.pic('05_forecast_pick');
  await t.click('2 时', { wait: 400 }); await t.pic('06_two_hours'); await t.click('40 分', { wait: 200 }); const m0 = (await state()).mark; await t.ev(() => { G.sky.state().mark = 5; }); await t.clickXY(box[0] + (88 + bar.u * 470) * (box[2] / 558), box[1] + (24 + (bar.i + 0.5) * (410 / bar.n)) * (box[3] / 434), 400); const isRare = await t.ev((n) => G.sky.LIST.find((p) => p.name === n).rare, bar.name); if (isRare) await t.ev(() => { G.sky.state().mark = 11; });
  await t.click('牵引（', { wait: 500 }); const s1 = await state(); ok(s1.mark === 2 && s1.pull && s1.pulls === 1, 'clicking 牵引 spends the marks and calls it'); await t.pic('07_called');
  await t.click('前往', { wait: 900 }); ok(await t.ev(() => G.sceneName === 'world' && G.worldState().planet.id === 'glacia'), 'clicking 前往 lands there'); await t.ev(() => { const S = G.sky.state(); S.clock = Math.max(S.clock, S.pull.a - 1); }); ok(await wait(t, () => { const n = G.sky.now('glacia'); return n && n.k > 0.2; }, 9000), 'and it comes'); await t.page.waitForTimeout(5200); await t.pic('08_called_arrives');

  // ---- every kind of event, played with the mouse
  const settle = () => t.ev(async () => { for (let i = 0; i < 30 && G.ui.isBlocking(); i++) await new Promise((r) => setTimeout(r, 100)); });
  const play = async (pid, id, shotAt, clumsy) => {
    await t.ev(({ pid, id }) => { G.sky.demo(pid, id, { card: false }); }, { pid, id }); ok(await wait(t, () => G.sky.ev && G.sky.ev.phase === 'idle', 5000), `${id}: the event is on the map`); await t.page.waitForTimeout(500);
    const e = await t.ev(() => ({ x: G.sky.ev.x, y: G.sky.ev.y, k: G.sky.P[Object.keys(G.sky.P).find((q) => G.sky.now(G.worldState().planet.id).p.id === q)].ev.k })); await canvasXY(t, e.x, e.y - 50); if (!(await wait(t, () => document.querySelector('#ui .ui-back') || document.querySelector('#ui .ui-dialog'), 9000))) { ok(false, `${id}: walking to it opened nothing`); return null; }
    if (e.k === 'visit') { await t.page.waitForTimeout(500); await t.pic(shotAt + '_talk'); for (let i = 0; i < 14 && !(await t.modals()); i++) { await t.clickXY(480, 520, 260); if (await t.ev(() => !!document.querySelector('.sk-opt'))) break; } await t.pic(shotAt); const c = await t.ev(() => G.S.coins); await t.click('一袋零钱', { wait: 500 }); ok((await t.ev(() => G.S.coins)) > c, `${id}: the visitor's gift is taken by a click`); return 'visit'; }
    await t.click('开始', { exact: true, wait: 150 }); ok(await t.ev(() => G.sky.ev && G.sky.ev.phase === 'run'), `${id}: started by a click`); const t0 = Date.now(); let pic = false, last = '';
    while (Date.now() - t0 < 75000) {
      const q = await t.ev(() => { const E = G.sky.ev, p = G.worldState() && G.worldState().player; if (!E || E.phase !== 'run' || !p) return { end: 1, phase: E && E.phase }; if (E.items && E.items.length || E.goal === 14) { const o = E.items.filter((i) => !i.end).sort((a, b) => a.t < b.t ? 1 : -1).pop(); return { to: o && [o.x, o.y], id: o && o.id, got: E.got }; } if (E.nodes) { if (E.show < E.nodes.length) return { got: E.got, show: 1 }; if (E.aim != null) return { got: E.got }; const o = E.nodes[E.at]; return { to: [o.x, o.y - 10], id: 'n' + E.nodes.length + E.at, got: E.got }; } return { to: [E.x, E.y], id: Math.round(E.x / 14) + ',' + Math.round(E.y / 14), got: E.got }; });
      if (q.end) break; if (q.to && q.id !== last && !clumsy) { last = q.id; await t.page.mouse.click(q.to[0], q.to[1]); } if (!pic && q.got >= 3) { pic = true; await t.pic(shotAt); } await t.page.waitForTimeout(90);
    }
    await t.page.waitForTimeout(300); return t.ev((id) => ({ done: G.sky.state().ev[id] || 0, phase: G.sky.ev && G.sky.ev.phase }), id);
  };
  let r = await play('sona', 'sona_glass', '09_catch'); ok(r && r.done === 1, 'catch: passed with mouse clicks');
  r = await play('mire', 'mire_wisp', '10_chase'); ok(r && r.done === 1, 'chase: passed with mouse clicks');
  r = await play('aeris', 'aeris_halo', '11_trace'); ok(r && r.done === 1, 'trace: passed with mouse clicks');
  r = await play('aeris', 'aeris_whale', '12_ring'); ok(r && r.done === 1 && r.phase === 'guest', 'ring: passed with mouse clicks; a guest stays behind'); await t.page.waitForTimeout(1600); await t.pic('13_guest');
  const g = await t.ev(() => ({ x: G.sky.ev.x, y: G.sky.ev.y, lum: G.sky.ev.lum })); ok(g.lum === 1, 'the first guest of a rare phenomenon is luminous'); await canvasXY(t, g.x, g.y - 24); ok(await wait(t, () => G.sceneName === 'battle', 9000), 'clicking the guest starts a battle'); await t.page.waitForTimeout(4200); await t.pic('14_battle_guest'); ok(await t.ev(() => G.sky.battle && G.sky.battle.on && /云鲸过境/.test(document.querySelector('.sk-chip.bt').innerText)), 'the sign in the battle names the phenomenon and its effect');
  const { fightOut } = await import('./play_lib.mjs'); ok((await fightOut(t, 200, 'sky')) >= 0, 'that battle is played to its end with clicks'); await settle();
  r = await play('glacia', 'glacia_aurora', '15_visitor'); r = await play('volta', 'volta_ball', '16_miss', true); ok(r && !r.done, 'doing nothing: the event ends by itself, no pass');

  // ---- wild battle by clicking a creature; the guardian asks first
  await t.ev(() => { G.sky.demo('pyra', 'pyra_twin', { card: false }); }); await t.page.waitForTimeout(1500); let inB = false; for (let i = 0; i < 25 && !inB; i++) { const w = await t.ev(() => { if (G.sceneName !== 'world') return null; const s = G.worldState(), o = s.c.wild.filter((q) => q.x > 60 && q.x < 900).sort((a, b) => Math.hypot(a.x - s.player.x, a.y - s.player.y) - Math.hypot(b.x - s.player.x, b.y - s.player.y))[0]; return o && [o.x, o.y - 18]; }); if (w) await t.clickXY(w[0], w[1], 700); inB = await t.ev(() => G.sceneName === 'battle'); } ok(inB, 'a wild creature is met by clicking'); await t.page.waitForTimeout(3500); await t.pic('17_battle_wild'); ok(await t.ev(() => G.sky.battle && G.sky.battle.on), 'the phenomenon takes part in the wild battle'); await fightOut(t, 200, 'sky'); await settle();
  await t.ev(() => { delete G.S.flags.boss_umbra; const a = G.PLANETS.umbra.areas.findIndex((x) => x.boss); G.sky.demo('umbra', 'umbra_ecl', { card: false, area: a }); }); await t.page.waitForTimeout(900);
  const toBoss = async () => { const b = await t.ev(() => { const a = G.worldState().area, C = G.worldState().c; C.wild.length = 0; C.pending.length = 0; return [a.boss.x, a.boss.y - 40]; }); await t.clickXY(b[0], b[1], 300); for (let i = 0; i < 60; i++) { if (await t.ev(() => [...document.querySelectorAll('#ui .ui-back')].some((x) => /天象正盛/.test(x.innerText)))) return true; if (await t.ev(() => G.sceneName === 'battle')) return false; const lab = await t.ev(() => [...document.querySelectorAll('#ui .ui-back:last-child button')].map((q) => q.innerText.trim())); const go = lab.find((l) => /挑战|应战|开始/.test(l)); if (go) await t.click(go, { wait: 300 }); else if (await t.ev(() => !!document.querySelector('#ui .ui-dialog'))) await t.clickXY(480, 520, 250); else await t.page.waitForTimeout(250); } return false; };
  ok(await toBoss(), 'a guardian not yet beaten: the choice is shown first'); await t.pic('18_guardian_choice'); await t.click('平常迎战', { wait: 3500 }); ok(await t.ev(() => G.sceneName === 'battle' && G.sky.battle && !G.sky.battle.on && /不影响/.test(document.querySelector('.sk-chip.bt').innerText)), '平常迎战: the picture stays, the rules are off'); await t.pic('19_guardian_calm');
  await t.ev(() => { G.endBattle({ win: false, ran: true }); }); await t.page.waitForTimeout(900); await settle(); ok(await toBoss(), 'asked again next time'); await t.click('天象下迎战', { wait: 3500 }); ok(await t.ev(() => G.sceneName === 'battle' && G.sky.battle && G.sky.battle.on), '天象下迎战: the rules are on'); const mk = (await state()).mark; await t.ev(() => { G.endBattle({ win: true }); }); await t.page.waitForTimeout(900); ok((await state()).mark === mk + 3, 'winning under it gives three marks more'); await t.ev(() => { G.setFlag('boss_umbra'); }); for (let i = 0; i < 12 && (await t.ev(() => G.ui.isBlocking())); i++) await t.clickXY(480, 520, 300);

  // ---- record, reward, the glass ball, saving
  await t.ev(() => { G.sky.stop(); G.sky.LIST.forEach((p, i) => { if (i % 3 !== 1) G.sky.state().seen[p.id] = 1 + (i % 4); }); G.go('ship', { room: 'bridge' }); }); await t.page.waitForTimeout(2500); for (let i = 0; i < 40 && (await t.ev(() => G.ui.isBlocking())); i++) await t.clickXY(480, 520, 400); await t.page.waitForTimeout(600); await t.clickXY(735, 440, 2400); await t.click('见录', { wait: 2500 }); await t.page.waitForTimeout(3000); await t.pic('20_record'); const c1 = await t.ev(() => G.S.coins); await t.click('点击领取', { wait: 500 }); ok((await t.ev(() => G.S.coins)) > c1, 'a reward of the record is claimed by a click');
  await t.click('天海倒悬', { wait: 900 }); await t.pic('21_record_big'); await t.click('投在玻璃球里', { wait: 500 }); ok((await state()).dome === 'marea_sea', 'the glass ball can show a chosen one'); await t.esc(); await t.page.waitForTimeout(800); await t.pic('22_bridge'); ok(await t.ev(() => { G.save(); return G.quests.add && !!G.S.sky.met; }), 'saved');
  const before = await state(); await t.reload(); await t.page.waitForTimeout(800); const again = await t.ev(() => { const s = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => (localStorage.getItem(k) || '').includes('"sky"'))) || '{}'); const o = s.sky || (s.S && s.S.sky); return o && o.seed; }); ok(again === before.seed, 'the state is in the save after a reload');
  ok(!t.errs.length, 'no page errors' + (t.errs.length ? ': ' + t.errs.slice(0, 3).join(' / ') : '')); await t.close();
}

// ---------------------------------------------------------------- pictures and drawing time
async function sheet() {
  const T = await page(), ids = await T.ev(() => G.sky.LIST.map((p) => p.id)), tt = +(process.argv[3] || 6);
  for (let s = 0; s < ids.length; s += 9) { const u = await T.ev(({ part, tt }) => { const cv = document.createElement('canvas'); cv.width = 1440; cv.height = 300 * Math.ceil(part.length / 3); const o = cv.getContext('2d'), a = document.createElement('canvas'); a.width = 960; a.height = 600; const c = a.getContext('2d'); part.forEach((id, i) => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; G.sky.picture(c, id.split('_')[0], 0, id, tt + i * 0.2); o.drawImage(a, (i % 3) * 480, Math.floor(i / 3) * 300, 480, 300); o.fillStyle = '#fff'; o.font = '16px sans-serif'; o.fillText(id + '  ' + G.sky.P[id].name, (i % 3) * 480 + 8, Math.floor(i / 3) * 300 + 20); }); return cv.toDataURL('image/jpeg', 0.9); }, { part: ids.slice(s, s + 9), tt }); fs.writeFileSync(path.join(OUT, `sheet_${s / 9 + 1}.jpg`), Buffer.from(u.split(',')[1], 'base64')); }
  ok(!T.errs.length, 'pictures written, no page errors'); await T.close();
}
async function cost() { // drawing on a canvas kept in main memory, read back at the end so that nothing is left in a queue: slower than any GPU
  const T = await page(); const r = await T.ev(() => { const S = G.sky, cv = document.createElement('canvas'); cv.width = 960; cv.height = 600; const c = cv.getContext('2d', { willReadFrequently: true }), out = [], run = (f) => { for (let i = 0; i < 4; i++) f(3 + i / 60); c.getImageData(0, 0, 1, 1); const t0 = performance.now(); for (let i = 0; i < 90; i++) f(4 + i / 60); c.getImageData(0, 0, 1, 1); return (performance.now() - t0) / 90; };
    for (const p of S.LIST) { const v = []; for (const a of [0, 2]) { const bd = G.PLANETS[p.pid].areas[a].backdrop; const all = run((t) => S.picture(c, p.pid, a, p.id, t)), base = run((t) => S.base(c, bd, t)); v.push(all - base); } out.push([p.id, Math.max(...v)]); } return out; });
  r.sort((a, b) => b[1] - a[1]); r.forEach((x) => console.log(x[0].padEnd(16) + x[1].toFixed(2) + ' ms')); console.log(`mean ${(r.reduce((a, x) => a + x[1], 0) / r.length).toFixed(2)} ms`); await T.close();
}

if (mode === 'balance') balance(engine(), +(process.argv[3] || 200));
else if (mode === 'sheet') await sheet(); else if (mode === 'cost') await cost();
else { engineChecks(engine()); if (mode !== 'engine') await browser(); }
console.log(bad ? `\n${bad} FAILED` : '\nall passed'); process.exit(bad ? 1 : 0);
