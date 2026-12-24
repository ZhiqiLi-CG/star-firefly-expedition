// 技谱 (js/x_scores.js).  node tests/x_scores.mjs            plays it in the browser, screenshots in tests/shots/sys_moves/
//                         node tests/x_scores.mjs --balance  main-line guardians with and without two taught moves (no browser)
//                         node tests/x_scores.mjs --rules    every sheet: who can learn it
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here);
if (process.argv.includes('--balance') || process.argv.includes('--rules')) { await headless(); process.exit(0); }

// ===================================================================== browser
const { launch, PREP } = await import('./play_lib.mjs');
const out = path.join(here, 'shots/sys_moves'); fs.mkdirSync(out, { recursive: true });
const T = await launch(), { page, ev } = T; let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + m); return c; }, wait = (ms) => page.waitForTimeout(ms);
const shot = (n) => page.screenshot({ path: path.join(out, n + '.png') });
const blocked = () => ev(() => G.ui.isBlocking());
const talk = async (n = 60) => { for (let i = 0; i < n; i++) { const d = await ev(() => !!document.querySelector('#ui .ui-dialog-wrap')); if (!d) return i; await page.mouse.click(480, 540); await wait(60); } return n; };
const until = async (f, a, ms = 9000) => { for (let t = 0; t < ms; t += 100) { if (await ev(f, a)) return true; await wait(100); } return false; };
const go = async (area, at) => { await ev(([a, at]) => { G.ui.clear(); G.PLANETS[a.slice(0, -2)].areas.forEach((x) => { x.maxWild = -1; }); G.go('world', Object.assign({ planet: a.slice(0, -2), area: a }, at || {})); }, [area, at]); await wait(500); };
const pick = (sel) => page.click('#ui .ui-back:last-of-type ' + sel);
const entry = (id) => ev((id) => { let r = null; for (const f of G.worldExt) for (const e of f(G.sceneParams.planet, G.sceneParams.area, G.PLANETS[G.sceneParams.planet].areas.find((a) => a.id === G.sceneParams.area)) || []) if (e && e.id === id) r = { x: e.x, y: e.y }; return r; }, id);
const clickSheet = async (id) => { const e = await entry('sc_' + id); if (!e) return null; await page.mouse.click(e.x, e.y - 14); return e; };
const collect = async (id) => { const r = await until((id) => !!G.S.sc_.got[id], id); if (!r) return false; await wait(200); return true; };
const shut = async () => { await T.click('收好', { exact: true }); await wait(150); };
try {
  await T.boot(PREP);
  if (!(await ev(() => !!G.scores))) { await page.addScriptTag({ url: '/js/x_scores.js' }); console.log('  (not in index.html yet: loaded by the test)'); }
  await ev(() => { G.S.stats.wins = 12; G.S.flags.hint_props = 1; for (const p of G.allPlanets()) for (let i = 1; i < 4; i++) delete G.S.flags['nook_' + p + '_' + i]; });
  const n = await ev(() => G.scores.sheets().length); ok(n >= 36, n + ' sheets in this build');
  ok(await ev(() => G.scores.sheets().every((s) => G.scores.resolveIn && (s.src !== 'hide' || Object.values(G.scores.resolveIn(s.area)).every((p) => { const a = G.PLANETS[s.area.slice(0, -2)].areas.find((v) => v.id === s.area); return G.terrain.get(a.id, a.walk).nav.free(p.x, p.y) && Math.hypot(p.x - p.want[0], p.y - p.want[1]) < 70; })))), 'every hidden sheet stands on free ground near its written place');

  // the keeper
  await ev(() => G.go('ship', { room: 'lab' })); await wait(1300); await shot('01_lab'); await page.mouse.click(270, 496);
  ok(await until(() => !!document.querySelector('.ui-dialog-wrap')), 'keeper talks'); await wait(900); await shot('02_keeper'); await talk();
  ok(await until(() => !!document.querySelector('.sc-book')), 'intro ends in the collection screen'); await wait(200); await shot('03_book_empty');
  ok(await ev(() => document.querySelectorAll('.sc-cell.miss').length === G.scores.sheets().length), 'every sheet is listed as missing, with a hint'); await T.esc();

  // glint: a real click in an area
  await go('verda_1'); await shot('04_glint_far'); await clickSheet('breath'); ok(await collect('breath'), 'verda_1: walked up and took the sheet'); await wait(300); await shot('05_got'); await shut();
  ok((await entry('sc_breath')) === null, 'the sheet is gone from the area');
  // mound: three knocks
  await go('marea_1'); for (let i = 0; i < 3; i++) { await clickSheet('ladle'); await wait(i ? 700 : 3600); if (i === 1) await shot('06_mound'); } ok(await collect('ladle'), 'marea_1: dug up after three knocks'); await shut();
  // hum: stand still
  await go('volta_1', { x: 440, y: 456 }); await wait(700); await shot('07_hum'); let e = await clickSheet('rod'); await wait(1200); ok(await ev(() => !G.S.sc_.got.rod), 'volta_1: not to be had while walking'); await wait(2200); await shot('08_hum_out'); await clickSheet('rod'); ok(await collect('rod'), 'came out after standing still'); await shut();
  // trail
  await go('terron_3'); for (let i = 0; i < 3; i++) { const p = await clickSheet('rock_gem'); await wait(i ? 3300 : 2200); if (i === 0) await shot('09_trail'); if (p) console.log('       note at ' + p.x + ',' + p.y); } ok(await collect('rock_gem'), 'terron_3: caught on the third try'); await shut();
  // seal: refused without the element, opened with it
  await ev(() => { G.S.flags.boss_aeris = 1; G.S.team = G.S.team.filter((m) => !G.SPECIES[m.sp].el.includes('bolt')); }); await go('aeris_3', { x: 470, y: 440 }); await clickSheet('gale_slash'); ok(await until(() => !!document.querySelector('.ui-dialog-wrap')), 'aeris_3: sealed without a 雷 creature'); await wait(600); await shot('10_seal'); await talk();
  await ev(() => { G.S.team.push(G.makeMon('bolt_1a', 12)); G.S.team.forEach(G.healMon); }); await clickSheet('gale_slash'); await until(() => !!document.querySelector('.ui-dialog-wrap')); await talk(); ok(await collect('gale_slash'), 'opened by a 雷 creature'); await shut();
  // shelf: shut, then open after the three notes
  await go('verda_2', { x: 600, y: 440 }); await clickSheet('twig'); await wait(2200); ok(await ev(() => !G.S.sc_.got.twig), 'verda_2: out of reach behind the gate');
  for (const q of await ev(() => G.terrain.LAY.verda_2.ent.filter((x) => x[4] && x[4].note != null).sort((a, b) => a[4].note - b[4].note).map((x) => [x[1], x[2]]))) { await page.mouse.click(q[0], q[1] - 20); await wait(500); }
  await clickSheet('twig'); ok(await collect('twig'), 'taken from the shelf once the notes were played'); await wait(200); await shot('11_shelf'); await shut();
  // after the guardian
  ok(await ev(() => { G.S.flags.boss_nebula = 0; return !G.worldExt.some((f) => (f('nebula', 'nebula_3', G.PLANETS.nebula.areas[2]) || []).some((q) => q && q.id === 'sc_unarmor')); }), 'nebula_3: nothing before the guardian agrees'); await ev(() => { G.S.flags.boss_nebula = 1; }); await go('nebula_3'); await clickSheet('unarmor'); ok(await collect('unarmor'), 'nebula_3: there afterwards'); await shut();

  // a favour, start to finish: talk → ask → ore → talk → sheet
  await ev(() => { G.S.bag.ore_moss = 0; delete G.S.bag.ore_moss; G.S.flags.npc_verda_n4 = 1; }); await go('verda_2', { x: 640, y: 540 });
  const su = await ev(() => { const v = G.PLANETS.verda.areas[1].npcs.find((q) => q.id === 'verda_n4'); return [v.x, v.y]; }), meet = async () => { await page.mouse.click(su[0], su[1] - 24); await until(() => !!document.querySelector('.ui-dialog-wrap')); await talk(); await wait(500); };
  await meet(); await shot('12_favour'); await talk(); ok(await until(() => !!G.S.sc_.fav.verda_n4), 'favour offered by 苏桐'); await wait(300);
  ok(await ev(() => { G.quests.evaluate(); const q = G.quests.get('sc_f_verda_n4'); return q.req.length === 0 && /苔纹晶/.test(q.desc); }), 'and written in the log'); await meet(); await talk(); await wait(200); ok(await ev(() => !G.S.sc_.got.moss_sprout), 'not without the ore');
  await ev(() => G.addItem('ore_moss', 3)); await meet(); await talk(); ok(await collect('moss_sprout') && await ev(() => !G.itemCount('ore_moss')), 'ore handed over, sheet received'); await shut();
  // wins in an area count for a favour
  await ev(() => { G.S.sc_.fav.marea_n4 = { n0: G.S.sc_.w.marea_2 || 0 }; }); await go('marea_2'); for (let i = 0; i < 3; i++) { await ev(() => { G.startBattle({ kind: 'wild', foes: [G.makeWild('tide_1a', 5)], canRun: true, backdrop: G.PLANETS.marea.areas[1].backdrop }); }); await wait(150); await ev(() => G.endBattle({ win: true, ran: false, caught: null })); await wait(150); } ok(await ev(() => G.scores.taskState(G.scores.sheet('daybreak'))[0] === 3), 'three wins counted for 洛汐');

  // pilots and guardians
  const fight = async (o) => { await until(() => !G.ui.isBlocking()); await ev((o) => { G.startBattle({ kind: o.kind, foes: [G.makeMon(o.sp, 10)], name: '试', backdrop: G.PLANETS.verda.areas[0].backdrop }); }, o); await wait(150); await ev(() => G.endBattle({ win: true, ran: false, caught: null })); await wait(500); };
  await go('verda_1'); await ev(() => { G.S.sc_.tw = 4; }); await fight({ kind: 'trainer', sp: 'plain_1a' }); await until(() => !!document.querySelector('.ui-dialog-wrap')); await talk(); ok(await collect('flame_wave'), 'fifth pilot beaten: 热浪'); await shut();
  await ev(() => { G.S.flags.boss_verda = 0; }); await fight({ kind: 'boss', sp: 'moss_4x' }); ok(await ev(() => !G.S.sc_.og.verda), 'the first victory over a guardian does not count'); await ev(() => { G.S.flags.boss_verda = 1; });
  await fight({ kind: 'boss', sp: 'moss_4x' }); await until(() => !!document.querySelector('.ui-dialog-wrap')); await talk(); ok(await collect('star_pulse'), 'the second one does: 脉冲星波'); await shut();

  // ---------------- teaching, with real clicks
  await ev(() => { const S = G.S, mk = (sp, lv) => { const m = G.makeMon(sp, lv); return m; }; S.team = [mk('gale_2c', 50), mk('tide_1c', 45), mk('rock_3b', 45), mk('star_1c', 48), mk('moss_1a', 9), mk('legend_ray', 52)]; S.coins = 9000; for (const id of ['wick', 'rootnote', 'kindling', 'ballast']) S.sc_.got[id] = 1; G.save(); G.go('ship', { room: 'bridge' }); }); await wait(700); await talk(); await wait(400); await talk();
  await T.click('更多玩法', { any: true }); await T.click('技谱'); await wait(300); await pick('[data-sheet="gale_slash"]').catch(() => {}); await wait(100);
  ok(/已经会/.test(await ev(() => document.querySelector('.sc-refuse').innerText)), 'refused: already known'); ok(await ev(() => /自己就学过/.test(G.scores.refuse(Object.assign({}, G.S.team[0], { moves: [] }), G.scores.sheet('gale_slash')))), 'refused: a move of its own line, sent to 回想'); await shot('13_refuse_own');
  await pick('[data-sheet="wick"]'); await wait(100); ok(/对不上/.test(await ev(() => document.querySelector('.sc-refuse').innerText)) || /力气/.test(await ev(() => document.querySelector('.sc-refuse').innerText)), 'refused: 碧霄刃鹰 and 剪烛 — ' + await ev(() => document.querySelector('.sc-refuse').innerText)); await shot('14_refuse_rule');
  await pick('[data-sheet="rod"]'); await wait(100); await shot('15_teach_full'); ok(await ev(() => document.querySelector('.sc-side .btn.primary').disabled), 'four moves known: must choose one to put down');
  const old = await ev(() => G.S.team[0].moves.map((m) => m.id)); await pick(`.sc-four [data-move="${old[0]}"]`); await wait(100); await ev(() => document.querySelectorAll('.ui-toast,.toast').forEach((t) => t.remove())); await shot('16_teach_preview'); await T.click('传授', { nth: 1 }); if (!(await ev(() => G.S.team[0].moves.some((m) => m.id === 'sc_rod')))) await pick('.sc-side .btn.primary'); await wait(200);
  ok(await ev((o) => { const m = G.S.team[0]; return m.moves.length === 4 && m.moves[0].id === 'sc_rod' && !m.moves.some((v) => v.id === o) && m.sc.join() === 'sc_rod' && m.moves[0].pp === G.MOVES.sc_rod.pp; }, old[0]), '引雷针 learned, ' + old[0] + ' put down');
  ok(await ev(() => { const m = G.S.team[0]; return G.scores.teach(m, 'twig', m.moves[1].id) === null && /最多/.test(G.scores.teach(m, 'breath', m.moves[2].id)) && G.scores.teach(m, 'breath', 'sc_twig') === null; }), 'two taught moves at most; a third has to replace one of them');
  ok(await ev(() => /还早/.test(G.scores.refuse(G.S.team[4], G.scores.sheet('rootnote')))), 'refused: level too low');
  // recall
  await T.click('回想', { exact: true }); await wait(150); await shot('17_recall'); await pick(`[data-recall="${old[0]}"]`); await wait(100); const cost = await ev(() => { const c = G.S.coins; return [c, G.scores.relearnFee(G.S.team[0])]; });
  await pick('.sc-four [data-move="sc_breath"]'); await wait(100); await shot('18_recall_pick'); await pick('.sc-side .btn.primary'); await wait(200);
  ok(await ev(([o, c]) => G.S.team[0].moves.some((m) => m.id === o) && G.S.coins === c, [old[0], cost[0]]) && cost[1] === 0, 'the forgotten move is back, first time free'); ok(await ev(() => G.scores.relearnFee(G.S.team[0]) === 20 + 50 * 3), 'the next one costs coins');
  ok(await ev(() => G.scores.relearnList(G.S.team[0]).some((o) => o.id === 'sc_breath' && o.sheet)), 'a taught move can be recalled too');
  // a taught move is not pushed out by levelling up
  ok(await ev(() => { let lost = 0, tries = 0; for (const sp of ['plain_1a', 'flame_1a', 'tide_1a', 'gale_2a']) for (const id of ['sc_breath']) { const m = G.makeMon(sp, 12); m.sc = [id]; if (m.moves.length > 3) m.moves.pop(); m.moves.push({ id, pp: 5 }); G.gainExp(m, G.expFor(60)); tries++; if (!m.moves.some((v) => v.id === id) || m.moves.length > 4) lost++; } return tries === 4 && !lost; }), 'levelling 12 → 60 keeps the taught move');
  await T.click('谱册', { exact: true }); await wait(150); await shot('19_book'); await ev(() => { document.querySelector('.sc-book').scrollTop = 1500; }); await wait(100); await shot('20_book_more');
  await T.click('抄本', { exact: true }); await wait(150); await shot('21_buy'); await pick('[data-buy="sixbeat"] .btn'); await wait(250); ok(await ev(([c]) => !!G.S.sc_.got.sixbeat && G.S.coins === c - 600, cost), 'bought 六拍 for 600'); await shut(); await T.esc();
  await T.audit('scores');

  // the new moves in the engine, and in the battle screen
  const probe = await ev(() => { const S0 = G.S.team, bad = []; for (const id of Object.keys(G.MOVES).filter((k) => k.startsWith('sc_'))) { const a = G.makeMon('plain_1c', 50), f = G.makeMon('plain_1c', 50); a.moves = [{ id, pp: 5 }]; a.hp = 40; f.moves = [{ id: 'c_harden', pp: 30 }]; G.S.team = [a]; const b = G.Battle.create({ kind: 'trainer', foes: [f], name: 't' }); b.start(); const evs = b.turn({ t: 'move', i: 0 }); const did = evs.some((e) => ['hit', 'miss', 'stage', 'hp', 'status'].includes(e.t) && (e.t !== 'stage' || e.stat !== 'def' || e.side === 'p' || e.n < 0)); if (!did || evs.some((e) => /什么也没有发生/.test(e.text || ''))) bad.push(id); } G.S.team = S0; return bad; }); ok(!probe.length, 'every new move does something in battle ' + probe.join());
  await ev(() => { G.S.team[0].moves = ['sc_rod', 'sc_twig', 'sc_unarmor', 'sc_late'].map((id) => ({ id, pp: G.MOVES[id].pp })); G.startBattle({ kind: 'trainer', foes: [G.makeMon('tide_3b', 40)], name: '试', canRun: true, backdrop: G.PLANETS.verda.areas[0].backdrop }); }); await wait(4500); for (let i = 0; i < 8 && !(await ev(() => [...document.querySelectorAll('#ui button')].some((b) => b.offsetWidth && /引雷针/.test(b.innerText)))); i++) { await page.mouse.click(480, 520); await wait(500); if (await ev(() => [...document.querySelectorAll('#ui button')].some((b) => b.offsetWidth && b.innerText.trim() === '技能'))) await T.click('技能', { exact: true }); } await shot('22_battle_menu'); await T.click('引雷针', { any: true }); await wait(900); await shot('23_battle_fx'); await ev(() => { if (G.sceneName === 'battle') G.endBattle({ win: false, ran: true, caught: null }); G.ui.clear(); });

  // save, reload, still there
  const before = await ev(() => { G.save(); return JSON.stringify([G.S.sc_, G.S.team[0].moves.map((m) => m.id), G.S.team[0].sc]); }); await T.reload(); const inIndex = await ev(() => !!G.scores); if (!inIndex) { await page.addScriptTag({ url: '/js/x_scores.js' }); await ev(() => { G.load(); }); }
  const after = await ev(() => JSON.stringify([G.scores.state(), G.S.team[0].moves.map((m) => m.id), G.S.team[0].sc])); if (inIndex) ok(before === after, 'saved and loaded'); else ok(JSON.parse(before)[0].n === JSON.parse(after)[0].n && JSON.parse(before)[2].join() === JSON.parse(after)[2].join(), 'sheets and taught list survive a reload (moves need the script tag before boot)');
  ok(await ev(() => { const s = G.S.sc_; G.S.sc_ = undefined; const n = Object.keys(G.scores.state().got).length; G.S.sc_ = s; return n === 0; }), 'an old save without this data works');

  // the last page
  await ev(() => { const s = G.scores.state(); G.S.started = true; for (const q of G.scores.sheets()) s.got[q.id] = 1; s.beat = { page: 1, 10: 1, 20: 1, 30: 1 }; G.ui.clear(); G.go('ship', { room: 'lab' }); }); await wait(900); await page.mouse.click(270, 496); await until(() => !!document.querySelector('.ui-dialog-wrap')); await wait(500); await shot('24_all'); await talk(); ok(await ev(() => !!G.S.sc_.full && G.scores.capOf(G.S.team[0]) === 3), 'all found: a creature may carry three'); await ev(() => { G.quests.openLog(); }); await wait(300); await shot('25_log');
} catch (x) { bad++; console.log('CRASH ' + (x.stack || x)); await shot('crash'); } finally { console.log('errs: ' + (T.errs.join(' || ') || 'none')); await T.close(); }
console.log(bad || T.errs.length ? `${bad} FAILED` : 'ALL OK'); process.exit(bad || T.errs.length ? 1 : 0);

// ===================================================================== node only
async function headless() {
  globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  const seen = (fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/js\/(core|data_\w+|planets|abilities|guardian_young|battle)\.js/g) || []);
  for (const f of seen.concat('js/x_scores.js')) (0, eval)(fs.readFileSync(path.join(root, f), 'utf8'));
  const G = globalThis.G, SC = G.scores;
  if (process.argv.includes('--rules')) {
    const fin = Object.values(G.SPECIES).filter((s) => !s.evo);
    for (const s of SC.sheets()) { const M = G.MOVES[s.move], who = fin.filter((f) => !SC.refuse({ sp: f.id, lv: 100, moves: [], nick: '' }, s)); console.log([s.id, M.name, G.ELS[M.el].name + (M.pow || '变'), s.src + (s.area ? ':' + s.area + '/' + s.way : s.npc ? ':' + s.npc : s.n ? ':' + s.n : ':' + s.price), SC.ruleText(s), who.length + '/' + fin.length].join(' | ')); }
    return;
  }
  // Teams as in tests/balance.mjs: the starter, a 普 companion, one creature from each planet visited; the guardian at its
  // tuned strength. The starter is as strong as the guardian minus one level, the others two lower. The pilot switches in
  // whoever is best placed after a faint and uses potions below 35 %.
  const N = +(process.env.N || 400), order = G.PLANET_ORDER, est = (m, id, f, foeAtk) => { const M = G.MOVES[id]; if (!M || !M.pow) return -1; const st = G.statsOf(m), fs_ = G.statsOf(f), mu = (M.fx || []).find((x) => x.k === 'multi'), h = mu ? (mu.min + mu.max) / 2 : 1; return M.pow * h * (M.cat === 'phys' ? st.atk / fs_.def : st.spa / fs_.spd) * G.typeMult(M.el, G.SPECIES[f.sp].el) * (G.SPECIES[m.sp].el.includes(M.el) ? 1.5 : 1) * ((M.acc || 100) / 100); };
  const evolved = (sp, lv) => { let s = sp; while (G.SPECIES[s].evo && lv >= G.SPECIES[s].evo.lv) s = G.SPECIES[s].evo.to; return s; };
  const fight = (boss, hp) => {
    const b = G.Battle.create({ kind: 'boss', foes: [boss], bossHp: hp || 1 }); b.start(); let n = 0;
    const best = (m, f) => { let i = 0, v = -9; m.moves.forEach((r, k) => { const q = r.pp > 0 ? est(m, r.id, f) : -5; if (q > v) { v = q; i = k; } }); return [i, v]; };
    while (!b.over && n++ < 300) {
      const f = b.foe();
      if (b.needSwitch) { let i = -1, bs = -1; G.S.team.forEach((m, k) => { if (!b.canSwitchTo(k)) return; const s = best(m, f)[1] / Math.max(...G.SPECIES[f.sp].el.map((e) => G.typeMult(e, G.SPECIES[m.sp].el))); if (s > bs) { bs = s; i = k; } }); if (i < 0) break; b.chooseSwitch(i); continue; }
      const m = b.active(); if (m.hp < b.maxHp(m) * 0.35 && G.itemCount('potion') > 0) { b.turn({ t: 'item', id: 'potion', target: G.S.team.indexOf(m) }); continue; }
      b.turn({ t: 'move', i: best(m, f)[0] });
    }
    return [!!(b.result && b.result.win), n];
  };
  const reach = (s, pi) => { // can a pilot who has just arrived at planet pi's guardian have this sheet?
    const at = (pid) => { const i = order.indexOf(pid); return i >= 0 ? i : G.planetRank(pid); };
    if (s.src === 'hide') { const i = at(s.area.replace(/_\d$/, '')); return s.way === 'after' ? i < pi : i <= pi && !(G.PLANETS[s.area.slice(0, -2)].outer && i >= pi); }
    if (s.src === 'fav') { const pid = s.npc.split('_')[0]; return at(pid) <= pi && !(G.PLANETS[pid].outer && at(pid) >= pi); }
    if (s.src === 'duel') return s.n <= pi * 3; if (s.src === 'oath') return false; return !s.after || order.indexOf(s.after.slice(5)) < pi;
  };
  // two best (creature, sheet, move given up) choices against this guardian, each on a different creature
  const teachTwo = (team, foe, pi) => {
    const list = []; for (const m of team) { const top = Math.max(...m.moves.map((r) => est(m, r.id, foe))); for (const s of SC.sheets()) { if ((pi >= 0 && !reach(s, pi)) || SC.refuse(pi >= 0 ? m : Object.assign({}, m, { lv: 100 }), s)) continue; const g = est(m, s.move, foe); if (g > top) list.push({ m, s, gain: g - top }); } }
    list.sort((a, b) => b.gain - a.gain); const used = [], done = [];
    for (const c of list) { if (used.includes(c.m) || used.length >= 2) continue; used.push(c.m); const weak = c.m.moves.slice().sort((a, b) => est(c.m, a.id, foe) - est(c.m, b.id, foe))[0]; if (c.m.moves.length >= 4) c.m.moves.splice(c.m.moves.indexOf(weak), 1); c.m.moves.push({ id: c.s.move, pp: G.MOVES[c.s.move].pp }); done.push(c.s.id); }
    return done;
  };
  // plus = levels added to the guardian. The tuned fights are mostly won anyway, so the table is made twice: as in the game,
  // and with the guardian raised (or lowered) until the untaught team wins about half, where a small advantage shows most.
  console.log(`N = ${N} fights per cell and starter; win % (mean turns)\nguardian | none | two taught, reachable by then | two taught, any sheet | most used`);
  for (const pid of order) {
    const pi = order.indexOf(pid), boss = G.PLANETS[pid].areas.find((a) => a.boss).boss, use = {};
    const cell = (mode, plus, n) => { // → [win %, per starter, mean turns]
      let w = 0, turns = 0; const per = [];
      for (const starter of ['moss_1a', 'tide_1a', 'flame_1a']) { let v = 0; for (let r = 0; r < n; r++) {
        G.S = G.newState(); const lv = Math.max(5, boss.lv - 1), mk = (sp, l) => { const m = G.makeMon(evolved(sp, l), l); m.iv = 15; return m; };
        G.S.team = [mk(starter, lv)]; if (pi) { G.S.team.push(mk('plain_1a', lv - 1)); for (let k = pi - 1; k >= 0 && G.S.team.length < 6; k--) { const el = G.PLANETS[order[k]].el; if (!G.SPECIES[starter].el.includes(el)) G.S.team.push(mk(el + '_1a', lv - 2)); } }
        G.S.bag = { potion: 6 + pi * 2 }; const foe = G.gentle(G.makeMon(boss.sp, boss.lv + plus)); if (boss.atk) foe.atkMul = boss.atk; if (boss.def) foe.defMul = boss.def;
        if (mode) teachTwo(G.S.team, foe, mode === 1 ? pi : -1).forEach((id) => { if (mode === 1) use[id] = (use[id] || 0) + 1; }); const [ok, t] = fight(foe, boss.hp); if (ok) v++; turns += t; }
        w += v; per.push(Math.round((100 * v) / n)); }
      return [(100 * w) / (3 * n), per, turns / (3 * n)];
    };
    const show = ([w, per, t]) => `${w.toFixed(0)} [${per.join('/')}] (${t.toFixed(1)})`;
    let plus = 0, gap = 1e9; for (let d = -4; d <= 40; d += 2) { const g = Math.abs(cell(0, d, 40)[0] - 50); if (g < gap) { gap = g; plus = d; } }
    for (const d of [0, plus]) console.log([`${G.PLANETS[pid].name} Lv.${boss.lv}${d ? (d > 0 ? '+' : '') + d : ''}`, ...[0, 1, 2].map((m) => show(cell(m, d, N))), d ? '' : Object.entries(use).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => G.MOVES[SC.sheet(k).move].name).join(' ')].join(' | '));
  }
}
