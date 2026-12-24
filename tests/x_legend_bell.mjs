// Plays the whole 钟潮 side story with real clicks: node tests/x_legend_bell.mjs   (shots → tests/shots/legend_bell/)
import fs from 'node:fs'; import path from 'node:path'; import { launch, PREP, fightOut } from './play_lib.mjs';
const T = await launch(), dir = path.join(path.dirname(new URL(import.meta.url).pathname), 'shots/legend_bell'); fs.mkdirSync(dir, { recursive: true });
const shot = (n) => T.page.screenshot({ path: path.join(dir, n + '.png') }), wait = (ms) => T.page.waitForTimeout(ms);
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const st = () => T.ev(() => { const o = {}; for (const k in G.S.flags) if (/^lg_bell/.test(k)) o[k.slice(8)] = G.S.flags[k]; return o; });
const done = (n) => T.ev((n) => G.quests.isDone('lg_bell_' + n), n);
const go = async (planet, area) => { await T.ev(([planet, area]) => { G.ui.clear(); G.go('world', { planet, area }); }, [planet, area]); await wait(500); };
const ent = (id) => T.ev((id) => { for (const f of G.worldExt) for (const e of f(G.sceneParams.planet, G.sceneParams.area, {}) || []) if (e && e.id === id) return { x: e.x, y: e.y }; return null; }, id);
// real click on one of our things, then wait until the player has walked there and something opened
const visit = async (id, name) => {
  const e = await ent(id); if (!e) { ok(false, 'no entry ' + id); return; }
  if (name) { await wait(2600); await shot(name); }
  for (let k = 0; k < 3; k++) {
    await T.page.mouse.click(e.x, e.y - 12);
    for (let i = 0; i < 40; i++) { await wait(200); if (await T.ev(() => G.ui.isBlocking() || G.sceneName === 'battle')) return; }
  }
  ok(false, 'nothing opened at ' + id);
};
const text = () => T.ev(() => { const w = [...document.querySelectorAll('.ui-dialog-wrap')].pop(); return w ? w.innerText : ''; });
// read a dialogue to its end with real clicks; returns everything that was said
const read = async (name) => {
  let all = '', n = 0;
  for (let i = 0; i < 80; i++) {
    if (!(await T.ev(() => !!document.querySelector('.ui-dialog-wrap')))) { await wait(350); if (!(await T.ev(() => !!document.querySelector('.ui-dialog-wrap')))) break; }
    await T.clickXY(480, 520, 60); const t = await text(); if (!all.includes(t)) all += t + '\n';
    if (name && n++ === 1) await shot(name); await T.clickXY(480, 520, 60);
  }
  return all;
};
const until = async (f, n = 60) => { for (let i = 0; i < n; i++) { if (await T.ev(f)) return true; await wait(250); } return false; };
const dialogUp = () => until(() => !!document.querySelector('.ui-dialog-wrap'));

await T.boot(PREP);
if (!(await T.ev(() => !!G.SPECIES.legend_bell))) await T.page.addScriptTag({ url: '/js/data_legend_bell.js' });
if (!(await T.ev(() => !!G.quests.get('lg_bell_1')))) await T.page.addScriptTag({ url: '/js/x_legend_bell.js' });
await T.ev(async () => { // until the sprite strip is built: show the model's still render
  if (G.ART.legend_bell) return; const im = new Image(); im.src = '/model3d/out/legend_bell_t.png'; try { await im.decode(); } catch (e) { return; }
  G.ART.legend_bell = (c) => c.drawImage(im, -90, -(90 + 66 * Math.cos(0.14)), 180, 180);
});
await T.ev(() => { const s = G.SPECIES.legend_bell; console.log(JSON.stringify([Object.values(s.base).reduce((a, b) => a + b), G.movesAt('legend_bell', 46)])); });
ok(await T.ev(() => { const m = G.movesAt('legend_bell', 46); return m.includes('lbell_toll') && m.includes('lbell_current') && Object.values(G.SPECIES.legend_bell.base).reduce((a, b) => a + b) === 600 && G.SPECIES.legend_bell.learn.every((l) => G.MOVES[l[1]]); }), 'species: total 600, both signature moves at Lv46, all moves exist');
await go('marea', 'marea_1'); ok(!(await ent('lg_bell_keeper')), 'nothing shown before the guardian is beaten');
await T.ev(() => { // state at the start of the story: marea beaten, main quests up to there done
  G.S.quests = G.S.quests || {}; G.quests.list.filter((q) => q.main).forEach((q) => { if (!/boss_(pyra|volta|terron|aeris|nebula)/.test(q.id)) G.S.quests[q.id] = { p: q.goal, done: 1 }; });
  G.S.team = [G.makeMon('moss_1c', 80), G.makeMon('plain_1c', 80)]; ['boss_verda', 'boss_marea'].forEach((f) => G.setFlag(f));
});
await T.ev(() => G.PLANET_ORDER.forEach((p) => G.PLANETS[p].areas.forEach((a) => { a.maxWild = 0; }))); // no wild creature strays into our clicks
// 1 the keeper
await go('marea', 'marea_1'); await visit('lg_bell_keeper', 'a1_keeper'); const t1 = await read('a1_talk'); ok(/潮谱/.test(t1) && (await st()).step === 1 && (await done(1)), 'step 1: keeper told her story, score received');
// 2 the chimes: wrong order first, then right
const hit = async (area, id, n) => { await go('marea', area); await visit('lg_bell_' + id, n); if (n) await shot(n + '_modal'); await T.click('敲钟', { exact: true, wait: 300 }); return read(); };
await hit('marea_1', 'sand', 'a2_sand'); let s = await st(); ok(!s.seq && s.miss === 1, 'wrong first chime resets'); 
await hit('marea_3', 'deep', 'a2_deep'); ok((await st()).seq === 1, 'deep chime counts as first');
await hit('marea_2', 'coral', 'a2_coral'); ok((await st()).seq === 0, 'coral second is wrong');
await go('marea', 'marea_1'); await visit('lg_bell_keeper'); ok(/最深的是沟/.test(await read()), 'keeper gives a plainer hint after two mistakes');
await hit('marea_3', 'deep'); await hit('marea_1', 'sand'); ok((await st()).seq === 2, 'two in order'); await hit('marea_2', 'coral'); ok((await st()).step === 2 && (await done(2)), 'step 2: chimes solved');
await go('marea', 'marea_1'); await visit('lg_bell_keeper'); await read(); ok((await st()).step === 3, 'keeper sends the player to the thunder tower');
await T.ev(() => G.quests.openLog()); await wait(400); await shot('a3_log'); await T.esc();
// 3 the mast and the timing game
await T.ev(() => G.setFlag('boss_pyra')); await go('volta', 'volta_3'); await visit('lg_bell_mast', 'a3_mast'); await read(); await until(() => !!document.querySelector('.ui-back canvas')); await wait(1050); await shot('a3_game');
// play it as a person would: press when the ring colour turns hot
for (let i = 0; i < 40 && (await st()).step === 3; i++) {
  await T.ev(() => new Promise((res) => { const cv = document.querySelector('.ui-back canvas'); if (!cv) return res(); const x = cv.getContext('2d'), t0 = performance.now();
    const f = () => { const d = x.getImageData(cv.width / 2 - 4, 2 * (52 + 60), 1, 1).data; if ((d[0] > 240 && d[1] > 200) || performance.now() - t0 > 4000) { [...document.querySelectorAll('.ui-back button')].find((b) => b.innerText === '摘！').click(); res(); } else requestAnimationFrame(f); }; setTimeout(f, 500); }));
  await wait(750);
}
await dialogUp(); await read(); ok((await st()).step === 4 && (await done(3)), 'step 3: tongue taken after the timing game');
// 4 hang it: refused without a bolt creature, battle with one
await go('marea', 'marea_3'); await visit('lg_bell_deep'); ok(/雷系/.test(await read()) && (await st()).step === 4, 'refused without a bolt creature');
await T.ev(() => { G.S.team.unshift(G.makeMon('bolt_1c', 80)); }); await visit('lg_bell_deep'); await read(); ok(await until(() => G.sceneName === 'battle'), 'shoal battle starts');
await wait(2500); await shot('a4_shoal'); console.log('  turns', await fightOut(T, 160, 'legend_bell_shoal')); await dialogUp(); await read('a4_glimpse'); ok((await st()).step === 5 && (await done(4)), 'step 4: shoal beaten, shard received');
// 5 the glassblower
await T.ev(() => ['boss_volta', 'boss_terron'].forEach((f) => G.setFlag(f))); await go('aeris', 'aeris_1'); await visit('lg_bell_blower', 'a5_blower'); await read(); ok((await st()).met === 1 && (await st()).step === 5, 'glassblower asks for ores');
await visit('lg_bell_blower'); ok(/还差/.test(await read()), 'tells what is missing'); await T.ev(() => { G.addItem('ore_gale', 4); G.addItem('ore_flame', 2); });
await visit('lg_bell_blower'); await T.click('确定', { exact: true }); await dialogUp(); await read(); ok(await T.ev(() => G.S.flags.lg_bell_step === 6 && G.itemCount('ore_gale') === 1 && !G.itemCount('ore_flame')), 'ores handed over, glass cooling');
for (let i = 0; i < 3; i++) { await T.ev(() => { G.healAll(); G.startBattle({ kind: 'wild', foes: [G.makeWild('plain_1a', 3)], canCatch: true, canRun: true, backdrop: G.PLANETS.aeris.areas[0].backdrop }); }); await fightOut(T, 60, 'legend_bell_cool'); await wait(300); }
ok((await st()).cool === 3, 'three wins counted'); await wait(400); await T.ev(() => G.ui.clear()); await visit('lg_bell_blower'); const t5 = await read(); s = await st(); ok(s.step === 7 && (await done(5)), 'step 5: living glass received'); if (s.step !== 7) { console.log(t5); await shot('fail5'); await T.close(); process.exit(1); }
// 6 the encounter: lose, win by knock-out, then catch
await go('marea', 'marea_3'); ok(!(await ent('lg_bell_it')), 'creature not there before the chime'); await visit('lg_bell_deep'); await read(); ok((await st()).glass === 1 && !!(await ent('lg_bell_it')), 'glass given, the creature surfaces');
const meet = async (n) => { await go('marea', 'marea_3'); await visit('lg_bell_it', n); await read(); await T.click('确定', { exact: true }); const b = await until(() => G.sceneName === 'battle'); await wait(2500); return b; };
await T.ev(() => { window._team = G.S.team; G.S.team = [G.makeMon('flame_1a', 3)]; }); ok(await meet('a6_bell'), 'battle starts'); await shot('a6_battle'); await fightOut(T, 60, 'legend_bell_lose'); await dialogUp(); await read(); s = await st();
ok(s.step === 7 && s.back > Date.now(), 'lost: still at step 7, comes back later'); await go('marea', 'marea_3'); ok(!(await ent('lg_bell_it')), 'gone for the moment'); await visit('lg_bell_deep'); ok(/换气/.test(await read()), 'the chime tells the waiting time');
await T.ev(() => { G.S.team = window._team; G.healAll(); G.S.flags.lg_bell_back = Date.now() - 1; }); ok(await meet(), 'battle again'); console.log('  turns', await fightOut(T, 160, 'legend_bell_ko')); await dialogUp(); await read(); s = await st(); ok(s.step === 7 && s.back > Date.now() + 60000, 'knocked out: returns after some minutes');
await T.ev(() => { G.S.flags.lg_bell_back = 1; G.healAll(); G.addItem('capsule3', 5); window._cc = G.catchChance; G.catchChance = () => 1; }); ok(await meet(), 'third battle'); 
for (let i = 0; i < 40 && (await T.ev(() => G.sceneName === 'battle')); i++) {
  const row = T.page.locator('.bt-row', { hasText: '极光胶囊' });
  if (await row.count()) { await row.first().click(); await wait(600); } else if (await T.ev(() => [...document.querySelectorAll('#ui button')].some((b) => b.offsetWidth && b.innerText.trim() === '背包'))) await T.click('背包', { exact: true, any: true, wait: 400 }); else await T.clickXY(480, 520, 400);
}
await T.ev(() => { G.catchChance = window._cc; }); await dialogUp(); await read('a6_caught'); ok(await T.ev(() => { const m = G.S.team.concat(G.S.box).find((m) => m.sp === 'legend_bell'); return !!m && !m.defMul && !m.wild && G.S.flags.lg_bell_step === 8; }) && (await done(6)), 'step 6: caught, clean instance');
// 7 epilogue + chime heals
await go('marea', 'marea_1'); ok(!(await ent('lg_bell_it')), 'no second creature'); await visit('lg_bell_keeper'); await read(); ok((await st()).step === 9 && (await done(7)), 'step 7: epilogue');
await T.ev(() => { G.S.team[0].hp = 1; }); const e = await ent('lg_bell_sand'); await T.page.mouse.click(e.x, e.y - 12); ok(await until(() => G.S.team[0].hp > 1), 'chime heals the team when the creature is in it');
await T.ev(() => { G.ui.clear(); G.save(); }); await T.ev(() => G.quests.openLog()); await wait(300); await shot('a7_log'); await T.esc();
await T.ev(() => G.panels.codex()); await wait(500); await shot('a7_codex');
console.log('state', JSON.stringify(await st())); console.log('errs', JSON.stringify(T.errs)); console.log(bad || T.errs.length ? `RESULT ${bad} failed` : 'RESULT all passed'); await T.close();
