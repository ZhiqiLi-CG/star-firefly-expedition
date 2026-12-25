// Rivals, challengers and the salvage crew (js/x_rivals.js).
//   node tests/x_rivals.mjs sim [trials]   headless win-rate table (no browser)
//   node tests/x_rivals.mjs play           plays the content in the browser, start to finish
//   node tests/x_rivals.mjs shots          screenshots of every character in place → tests/shots/rivals/
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), mode = process.argv[2] || 'all';
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + t); };

// ---------- balance: same policy as tests/balance.mjs (best-damage move, best matchup on a faint), no items used ----------
function sim() {
  globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  for (const f of ['core', 'data_moss', 'data_tide', 'data_flame', 'data_bolt', 'data_rock', 'data_gale', 'data_star', 'data_plain', 'planets', 'abilities', 'battle', 'x_rivals']) (0, eval)(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'));
  const G = globalThis.G, R = G.rivals, N = +(process.argv[3] || 300), order = G.PLANET_ORDER;
  const mv = (m, r, f) => { const M = G.MOVES[r.id]; if (r.pp <= 0 || !M.pow) return -1; return M.pow * G.typeMult(M.el, G.SPECIES[f.sp].el) * (G.SPECIES[m.sp].el.includes(M.el) ? 1.5 : 1) * ((M.acc || 100) / 100); };
  const fight = (foes) => {
    const b = G.Battle.create({ kind: 'trainer', foes, canCatch: false, canRun: false }); b.start(); let n = 0;
    while (!b.over && n++ < 400) {
      if (b.needSwitch) { const f = b.foe(); let i = -1, bs = -1e9; G.S.team.forEach((m, k) => { if (m.hp <= 0 || !b.canSwitchTo(k)) return; const s = Math.max(...m.moves.map((r) => mv(m, r, f))) / Math.max(...G.SPECIES[f.sp].el.map((e) => G.typeMult(e, G.SPECIES[m.sp].el))); if (s > bs) { bs = s; i = k; } }); if (i < 0) break; b.chooseSwitch(i); continue; }
      const m = b.active(), f = b.foe(); if (!m || !f) break; let best = -1, bv = -1; m.moves.forEach((r, i) => { const v = mv(m, r, f); if (v > bv) { bv = v; best = i; } }); b.turn({ t: 'move', i: best });
    }
    return !!(b.result && b.result.win);
  };
  // a player who meets this area normally: the lead has reached the strongest wild level of the area, the others trail behind
  // it (they get half the experience); team = starter line, a 普 companion, one creature per planet visited before, at most 6
  const team = (el, areaId) => {
    const pid = areaId.split('_')[0], pi = order.indexOf(pid), P = G.PLANETS[pid], ai = P.areas.findIndex((a) => a.id === areaId), prev = pi ? G.PLANETS[order[pi - 1]].lv[1] + 1 : 5;
    const lead = Math.max(prev, ...P.areas[ai].spawns.map((s) => s.lvMax)), t = [G.makeMon(R.stageAt(el + '_1', lead), lead)];
    if (pi || ai || areaId === 'verda_1') t.push(G.makeMon(R.stageAt('plain_1', lead - 2), lead - 2));
    if (!pi && ai === 2) t.push(G.makeMon(R.stageAt('moss_1', lead - 2), lead - 2));
    for (let k = pi - 1; k >= 0 && t.length < 6; k--) { const e = G.PLANETS[order[k]].el; if (e !== el) t.push(G.makeMon(R.stageAt(e + '_1', lead - 3), lead - 3)); }
    return t;
  };
  const rate = (areaId, foes, post) => { const out = []; for (const el of ['moss', 'tide', 'flame']) { let w = 0, lv = 0; for (let i = 0; i < N; i++) { G.S = G.newState(); G.S.team = team(el, areaId); if (post) post(); lv = G.S.team[0].lv; G.S.rv_ = { starter: el }; if (fight(foes(el))) w++; } out.push([Math.round((100 * w) / N), lv]); } return out; };
  const rows = []; const row = (kind, name, area, foes, lo, hi, post) => { const r = rate(area, foes, post), avg = Math.round(r.reduce((a, q) => a + q[0], 0) / 3); G.S = G.newState(); G.S.team = team('moss', area); if (post) post(); G.S.rv_ = { starter: 'moss' }; const f = foes('moss'); rows.push([kind, name, avg]); console.log(`${kind}  ${name.padEnd(5, '　')} ${area.padEnd(9)} foe Lv.${f.map((m) => m.lv).join('/').padEnd(15)} player lead ${String(r[0][1]).padStart(2)}  moss ${String(r[0][0]).padStart(3)}%  tide ${String(r[1][0]).padStart(3)}%  flame ${String(r[2][0]).padStart(3)}%  mean ${avg}%  ${avg < lo ? '← hard' : avg > hi ? '← easy' : ''}`); };
  console.log(`win rate over ${N} battles per starter, full health at the start, no items used`);
  R.ENC.forEach((e, i) => row('rival', '第' + (i + 1) + '次', e.area, (el) => R.rivalTeam(i, el), 60, 80));
  R.CH.forEach((c) => row('chall', c.name, c.area, () => R.chTeam(c), 70, 90));
  R.CREW.forEach((c, i) => row('crew ', '第' + (i + 1) + '幕', c.area, () => R.crewTeam(i), 70, 90));
  const m = (k) => { const q = rows.filter((r) => r[0] === k).map((r) => r[2]); return `${Math.min(...q)}–${Math.max(...q)}% (mean ${Math.round(q.reduce((a, b) => a + b, 0) / q.length)}%)`; };
  console.log(`rival ${m('rival')}   challengers ${m('chall')}   crew ${m('crew ')}`);
}
if (mode === 'sim' || mode === 'all') sim();

// ---------- in the browser ----------
async function browser() {
  const { launch, PREP, inv } = await import('./play_lib.mjs');
  const T = await launch(); const dir = path.join(here, 'shots/rivals'); fs.mkdirSync(dir, { recursive: true });
  const page = T.page, wait = (ms) => page.waitForTimeout(ms), shot = (n) => page.screenshot({ path: path.join(dir, n + '.png') });
  await T.boot(PREP); if (!(await T.ev(() => !!G.rivals))) await page.addScriptTag({ url: '/js/x_rivals.js' });
  // a strong team, quiet toasts, animations kept
  const strong = (lv) => T.ev((lv) => { const t = (sp) => { const m = G.makeMon(sp, lv); m.iv = 31; m.hp = G.statsOf(m).hp; return m; }; G.S.team = ['moss_1c', 'tide_1c', 'flame_1c', 'bolt_1c', 'rock_1c', 'gale_1c'].map(t); G.S.caught = { moss_1a: 1 }; }, lv);
  // js/x_scores.js hands over a music sheet after some won battles (a short dialogue, then a panel): take it as a player does
  const drain = async () => { for (let idle = 0; idle < 450;) { const k = await T.ev(() => (document.querySelector('#ui .sc-got') ? 'sheet' : document.querySelector('#ui .ui-dialog') ? 'dialog' : '')); if (!k) { idle += 50; await wait(50); continue; } idle = 0; if (k === 'sheet') await T.click('收好'); else await page.keyboard.press('Enter'); await wait(40); } };
  const goto = async (area, x, y) => { if (await T.ev(() => G.sceneName === 'world')) await drain(); await T.ev(([a, x, y]) => { G.ui.clear(); G.go('world', { planet: a.split('_')[0], area: a, x, y }); const s = G.worldState(); s.c.wild = []; s.banner = 9; }, [area, x, y]); await wait(200); };
  const ents = () => T.ev(() => { const s = G.worldState(); return s ? G.worldExt.flatMap((f) => f(s.planet.id, s.area.id, s.area) || []).filter(Boolean).map((e) => ({ id: e.id, x: e.x, y: e.y, label: e.label, mark: e.mark, h: e.h })) : []; });
  // walk up with a real click; returns true when something opened
  const visit = async (id) => { await drain(); const e = (await ents()).find((q) => q.id === id); if (!e) { ok(false, id + ' is here'); return false; } await T.ev(() => { G.worldState().c.wild = []; }); await page.mouse.click(e.x, e.y - 26); await page.waitForFunction(() => G.ui.isBlocking() || G.sceneName === 'battle' || !G.worldState() || !G.worldState().intent, null, { timeout: 25000 }).catch(() => 0); await wait(120); const r = await T.ev(() => { const s = G.worldState(); return G.ui.isBlocking() || G.sceneName === 'battle' ? '' : JSON.stringify([G.sceneName, s && [s.player, s.intent && s.intent.kind, s.area.id]]); }); if (r && !/pin/.test(id)) console.log('  ?? nothing opened for ' + id + ' ' + r); return true; };
  // read a dialogue to its end; returns the lines
  const read = async () => { const out = []; for (let i = 0; i < 60; i++) { const q = await T.ev(() => { const b = [...document.querySelectorAll('#ui .ui-dialog')].pop(); return b ? b.getAttribute('aria-label') : null; }); if (q == null) break; if (out[out.length - 1] !== q) out.push(q); await page.keyboard.press('Enter'); await wait(35); } return out; };
  // settle the running battle through the real exit (G.endBattle), as the battle screen does
  const settle = async (win) => { for (let i = 0; i < 40 && (await T.ev(() => G.sceneName)) !== 'battle'; i++) await wait(50); const info = await T.ev((win) => { if (G.sceneName !== 'battle') return null; const p = G.sceneParams, r = { name: p.name, foes: p.foes.map((m) => m.sp + ' ' + m.lv) }; if (!win) G.S.team.forEach((m) => { m.hp = 0; }); G.endBattle({ win, ran: false, caught: null }); return r; }, win); await wait(150); return info; };
  const q = (id) => T.ev((id) => ({ done: G.quests.isDone(id), p: G.quests.progress(id), desc: G.quests.get(id).desc }), id);
  const coins = () => T.ev(() => G.S.coins);
  const bosses = (n) => T.ev((n) => { G.PLANET_ORDER.slice(0, n).forEach((p) => { G.S.flags['boss_' + p] = 1; }); G.S.stats.wins = Math.max(5, G.S.stats.wins); G.quests.evaluate(); }, n);
  await strong(60);

  if (mode === 'shots' || mode === 'all') {
    await T.ev(() => { G.ui.toast = () => {}; });
    for (const pid of ['verda', 'marea', 'pyra', 'volta', 'terron', 'aeris', 'nebula']) for (let i = 1; i < 4; i++) {
      const a = pid + '_' + i; // show whoever can ever stand here at once: rival, crew, challengers, pins
      await T.ev((a) => { const s = G.rivals.state(); G.S.flags.boss_nebula = a === 'nebula_3' ? 1 : 0; const r = G.rivals.ENC.findIndex((e) => e.area === a); s.rival = r < 0 ? 0 : r; const c = G.rivals.CREW.findIndex((e) => e.area === a); s.crew = c < 0 ? (a === 'volta_2' ? { s: 1, met: 1, pins: {} } : { s: 0, pins: {} }) : { s: c, met: c === 1 ? 1 : 0, pins: {} }; }, a);
      const e0 = await T.ev((a) => { const ar = G.PLANETS[a.split('_')[0]].areas.find((q) => q.id === a); return ar.exits[0]; }, a);
      await goto(a, e0.x, e0.y);
      // geometry: reachable, clear of exits, residents, ores, the guardian and each other
      const g = await T.ev(() => { const s = G.worldState(), A = s.area, es = G.worldExt.flatMap((f) => f(s.planet.id, A.id, A) || []).filter(Boolean), out = []; for (const e of es) { if (!/^rv_/.test(e.id)) continue; const at = (o, dx, dy, n) => { if (Math.abs(o.x - e.x) < dx && Math.abs(o.y - e.y) < dy) out.push(e.id + ' near ' + n); }; const hw = e.hw || 26; A.exits.forEach((o) => at(o, hw + 40, 42, 'exit')); A.npcs.forEach((o) => at(o, hw + 26, 40, o.name)); A.ores.forEach((o) => at(o, hw + 14, 20, 'ore')); if (A.boss) at(A.boss, hw + 66, 60, 'boss'); es.forEach((o) => { if (o !== e) at(o, hw + (o.hw || 26), 40, o.id); }); const n = s.T.nav, spot = [-1, 1].map((k) => n.nearest(e.x + k * (hw + 20), e.y + 2, s.player)).some((p) => Math.abs(p.x - e.x) < hw + 60 && Math.abs(p.y - e.y) < 40); if (!spot) out.push(e.id + ' unreachable'); if (e.x - hw < 30 || e.x + hw > 932) out.push(e.id + ' off edge'); } return { out, n: es.map((e) => e.id + '@' + e.x + ',' + e.y) }; });
      ok(!g.out.length, `${a}: ${g.n.join(' ')} ${g.out.join('; ')}`); await wait(500); await shot(a);
    }
    await T.ev(() => { const s = G.rivals.state(); s.rival = 8; s.crew = { s: 4, pins: {}, slow: 1, at: 0 }; }); await goto('aeris_1', 200, 480); await wait(300); await shot('aeris_1_ally');
    await page.evaluate(() => { const cv = document.createElement('canvas'); cv.width = 1900; cv.height = 1240; cv.id = 'lineup'; cv.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;width:960px'; const c = cv.getContext('2d'); c.fillStyle = '#5b7a86'; c.fillRect(0, 0, 1900, 1240); c.scale(3.3, 3.3); G.rivals.CH.forEach((q, i) => G.rivals.person(c, q.look, 34 + (i % 9) * 62, 92 + Math.floor(i / 9) * 100, 1.3)); G.rivals.drawRival(c, 50, 320, 1.3); for (let i = 0; i < 4; i++) G.rivals.drawCrew(c, i, 160 + i * 118, 320, 1.3); document.body.appendChild(cv); });
    await wait(200); await page.setViewportSize({ width: 960, height: 630 }); await shot('lineup'); await page.evaluate(() => document.getElementById('lineup').remove()); await page.setViewportSize({ width: 960, height: 600 });
  }

  if (mode === 'play' || mode === 'all') {
    await T.ev(() => { G.S.rv_ = undefined; G.S.flags = { ship_intro: 1 }; G.S.quests = {}; G.S.stats.wins = 0; G.S.coins = 5000; G.quests.evaluate(); G.S.quests._m.catches = 1; }); await strong(8);
    console.log('challenger');
    await goto('verda_1', 200, 480); await visit('rv_ch_jump'); let l = await read(); ok(l.length === 2, 'intro lines: ' + l.join(' | ')); await wait(300); await shot('ui_card'); await T.audit('card');
    await T.click('先不打'); ok((await T.modals()) === 0, 'can say no'); await visit('rv_ch_jump'); await T.click('接受挑战'); let c0 = await coins(), b = await settle(false); l = await read(); ok(b && (await T.ev(() => G.sceneName)) === 'ship' && l.length === 1 && !(await T.ev(() => G.rivals.chBeaten('verda'))), `lost to ${b.name} (${b.foes}): ${l}`);
    await goto('verda_1', 200, 480); await visit('rv_ch_jump'); await T.click('接受挑战'); await wait(900); await shot('ui_battle'); c0 = await coins(); await settle(true); l = await read(); ok(l.length === 2, 'won: ' + l.join(' | ')); ok((await coins()) > c0, 'coins +' + ((await coins()) - c0)); await T.ev(() => G.quests.evaluate()); ok((await q('rv_ch_verda')).p === 1, 'log 1/2: ' + (await q('rv_ch_verda')).desc);
    await visit('rv_ch_jump'); l = await read(); ok(/再赢 \d+ 场/.test(l.join('')) && !(await T.modals()), 'resting: ' + l[1]); await T.ev(() => { G.S.stats.wins += 9; }); ok((await ents()).find((e) => e.id === 'rv_ch_jump').label.startsWith('再战'), 're-challenge open'); await visit('rv_ch_jump'); const foe = await T.txt(); await T.click('接受挑战'); b = await settle(true); await read(); ok(b.foes.some((f) => +f.split(' ')[1] >= 7), 'stronger team ' + b.foes + ' / ' + (foe.match(/最高 Lv\.\d+.*/) || [''])[0]);
    // one battle fought with real clicks
    await strong(14); await goto('verda_3', 200, 480); await visit('rv_ch_night'); await read(); await T.click('接受挑战'); await wait(500); for (let i = 0; i < 150 && (await T.ev(() => G.sceneName)) === 'battle'; i++) { const m = await T.ev(() => { const v = [...document.querySelectorAll('#ui button')].filter((b) => b.offsetWidth && !b.disabled), a = v.find((b) => /PP/.test(b.innerText)) || v.find((b) => b.innerText.trim() === '技能'); if (a) { a.click(); return 1; } return 0; }); if (!m) await page.mouse.click(480, 300); await wait(350); } l = await read(); ok(l.some((x) => /挑战者全部击败/.test(x)), 'fought by hand: ' + l.join(' | ')); await wait(300); ok((await q('rv_ch_verda')).done, 'planet entry complete');

    console.log('rival'); await strong(60); await bosses(0); await T.ev(() => { G.quests.evaluate(); });
    ok((await T.ev(() => G.rivals.starterEl())) === 'moss', 'starter read as moss');
    for (let i = 0; i < 8; i++) {
      await bosses(i === 7 ? 7 : i); const e = await T.ev((i) => { const e = G.rivals.ENC[i]; return { area: e.area }; }, i), id = 'rv_r' + (i + 1); const from = await T.ev((a) => G.PLANETS[a.split('_')[0]].areas.find((q) => q.id === a).exits[0], e.area);
      await goto(e.area, from.x, from.y); await visit('rv_rival'); l = await read(); const n0 = l.length;
      if (i === 0) { b = await settle(false); const s = await read(); ok(s.length === 1 && (await T.ev(() => G.rivals.state().rival)) === 0, 'loss does not advance: ' + s); await strong(60); await goto(e.area, from.x, from.y); await visit('rv_rival'); await read(); }
      if (i === 1) { await wait(200); }
      b = await settle(true); l = await read(); await T.ev(() => G.quests.evaluate()); const d = await q(id); ok(b && b.name.includes('季临') && n0 >= 4 && l.length >= 2 && d.done, `${id} ${e.area}: ${n0} lines, team ${b && b.foes.join(', ')}, then ${l.length} lines, log done=${d.done}`);
      if (i === 0) { await goto(e.area, from.x, from.y); ok(!(await ents()).some((x) => x.id === 'rv_rival'), 'she has moved on'); }
    }
    await T.ev(() => { G.S.stats.wins += 9; }); await goto('nebula_3', 76, 432); await visit('rv_rival'); await read(); b = await settle(true); await read(); ok(b && b.foes.length === 5, 'sparring afterwards: ' + b.foes.join(', '));
    // an old save that finished the game before this content existed
    await T.ev(() => { G.S.rv_ = undefined; }); await goto('verda_2', 76, 455); for (let k = 0; k < 8; k++) { await wait(500); if ((await read()).length) k = 0; } /* all seven guardians are beaten here: the main story's own closing words come first */ await visit('rv_rival'); l = await read(); b = await settle(true); if (!b) await shot('late_no_battle'); ok(b && /星渊亮起来/.test(l.join('')), 'late version: ' + (b ? l[1] + ' / ' + b.foes : 'no fight after ' + JSON.stringify(l))); l = await read(); ok(/不限/.test(l[0]), l[0]);

    // the main story's ending speech (js/quests.js) opens by itself some seconds after the last guardian: let it play out first
    for (let i = 0, seen = 0; i < 25 && !seen; i++) { await wait(1000); seen = (await read()).length; }
    console.log('crew'); await T.ev(() => { G.S.coins = 5000; }); const step = () => T.ev(() => G.rivals.state().crew.s);
    await goto('marea_2', 200, 480); await visit('rv_crew'); l = await read(); await settle(false); await read(); ok((await step()) === 0, `1: ${l.length} lines; loss keeps the step`); await strong(60); await goto('marea_2', 200, 480); await visit('rv_crew'); await read(); b = await settle(true); l = await read(); await T.ev(() => G.quests.evaluate()); ok((await step()) === 1 && (await q('rv_c1')).done, `1 won (${b.foes}), ${l.length} lines`);
    await goto('volta_1', 250, 480); ok(!(await ents()).some((e) => /pin/.test(e.id)), 'no pins before the stall'); await visit('rv_crew'); l = await read(); ok(l.length === 5 && (await T.ev(() => G.sceneName)) === 'world', '2 accused, sent for proof; log: ' + (await q('rv_c2')).desc); await visit('rv_crew'); l = await read(); ok(/拿证据来/.test(l[0]), l[0]);
    for (const [a, i] of [['volta_1', 0], ['volta_2', 1], ['volta_2', 2]]) { await goto(a, a === 'volta_1' ? 250 : 130, 470); await visit('rv_pin' + i); } ok((await T.ev(() => Object.keys(G.rivals.state().crew.pins).length)) === 3, 'three pins picked up; log ' + (await q('rv_c2')).p + '/4 ' + (await q('rv_c2')).desc);
    await goto('volta_1', 250, 480); await visit('rv_crew'); await read(); b = await settle(true); l = await read(); await T.ev(() => G.quests.evaluate()); ok((await step()) === 2 && (await q('rv_c2')).done, `2 won (${b.foes})`);
    await goto('volta_3', 76, 440); await visit('rv_crew'); await read(); b = await settle(true); l = await read(); await wait(200); await shot('ui_help'); c0 = await coins(); await T.click('出 600 星币'); await read(); ok((await step()) === 3 && (await coins()) === c0 - 600, `3 won (${b.foes}), ${l.length} lines, paid 600`);
    await goto('aeris_1', 200, 480); await visit('rv_crew'); await read(); b = await settle(true); c0 = await coins(); l = await read(); await T.ev(() => G.quests.evaluate()); ok((await step()) === 4 && (await q('rv_c4')).done, `4 won (${b.foes}): ${l.slice(-2).join(' | ')}`);
    await T.ev(() => { G.addItem('ore_moss', 4); G.addItem('ore_gale', 2); }); await visit('rv_crew'); await read(); await wait(250); await shot('ui_ore'); await T.audit('ore'); c0 = await coins(); const left = await T.ev(() => Object.keys(G.S.bag).filter((k) => /^ore/.test(k)).reduce((s, k) => s + Math.round(G.ITEMS[k].sell * 1.25) * G.S.bag[k], 0)); await T.click('全部卖掉'); ok((await coins()) === c0 + left && !(await T.ev(() => Object.keys(G.S.bag).some((k) => /^ore/.test(k)))), 'ore sold for ' + left); await T.click('离开');
    await T.ev(() => { G.S.stats.wins += 7; }); await visit('rv_crew'); l = await read(); ok(l.length === 6, '慢叔 is back: ' + l[0]); await wait(200); await shot('aeris_1_end');

    console.log('log and save'); await T.ev(() => { G.ui.clear(); G.quests.openLog(); }); await wait(300); await shot('ui_log'); await T.audit('log'); await T.ev(() => G.ui.clear());
    const keep = await T.ev(() => { const a = JSON.stringify(G.S.rv_); G.save(); G.load(); return a === JSON.stringify(G.S.rv_); }); ok(keep, 'state survives save and load'); await inv(T, 'end');
    await T.ev(() => { G.S.rv_ = { rival: 'x', ch: null, crew: 3 }; }); await goto('volta_1', 250, 480); await wait(200); ok((await ents()).length >= 1, 'damaged state is repaired');
  }
  console.log('errs', T.errs.length, T.errs.slice(0, 6).join('\n')); if (T.errs.length) bad++;
  await T.close();
}
if (mode !== 'sim') await browser();
console.log(bad ? `${bad} FAILED` : 'all ok'); process.exitCode = bad ? 1 : 0;
