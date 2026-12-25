// Plays 「负城而行」 (js/x_legend_tort.js) from the foreshadowing to the epilogue. node tests/x_legend_tort.mjs [shot]
// Travel is skipped with G.go; prints, people, the bed and the giant are reached with real mouse clicks.
import { launch, PREP, inv } from './play_lib.mjs'; import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'shots/legend_tort'); fs.mkdirSync(dir, { recursive: true });
const T = await launch(), P = T.page; let bad = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const shot = (n) => P.screenshot({ path: path.join(dir, n + '.png') });
const st = () => T.ev(() => JSON.parse(JSON.stringify(G.S.flags.lg_tort_st || {})));
const ents = () => T.ev(() => { const p = G.sceneParams, o = []; G.worldExt.forEach((f) => (f(p.planet, p.area) || []).filter(Boolean).forEach((e) => o.push({ id: e.id, x: e.x, y: e.y, h: e.h, label: e.label, mark: e.mark }))); return o.filter((e) => /^lg_tort/.test(e.id)); });
const go = async (a, x = 300, y = 500) => { await T.ev(([a, x, y]) => { G.ui.clear(); G.go('world', { planet: a.split('_')[0], area: a, x, y }); }, [a, x, y]); await P.waitForTimeout(900); };
const clearWild = () => T.ev(() => { G.PLANET_ORDER.forEach((p) => G.PLANETS[p].areas.forEach((a) => { a.maxWild = -1; })); });
async function read(max = 60) { const seen = []; for (let i = 0; i < max; i++) { const t = await T.ev(() => { const d = document.querySelector('#ui .ui-dialog'); return d ? d.getAttribute('aria-label') : ''; }); if (!t) break; if (seen[seen.length - 1] !== t) seen.push(t); await P.keyboard.press('Space'); await P.waitForTimeout(60); } return seen; }
async function tap(id, up = 10) { // real click on an entry, wait for the walk to end
  const e = (await ents()).find((v) => v.id === id); if (!e) { ok(false, 'no entry ' + id); return []; }
  await P.mouse.click(e.x, e.y - up);
  await P.waitForFunction(() => G.ui.isBlocking() || G.sceneName === 'battle', null, { timeout: 9000 }).catch(() => ok(false, 'nothing happened at ' + id));
  await P.waitForTimeout(150);
  return [];
}
const log = (id) => T.ev((id) => { const q = G.quests.get(id); return { d: q.desc, done: !!G.quests.isDone(id), p: G.quests.progress(id) }; }, id);
const endBattle = async (res) => { await P.waitForFunction(() => G.sceneName === 'battle', null, { timeout: 5000 }); await P.waitForTimeout(500); await T.ev((r) => { if (r.caught) { const m = G.makeWild('legend_tort', 42); G.addMon(m); r.caught = m; } G.endBattle(r); }, res); await P.waitForTimeout(500); };

const files = ['data_legend_tort', 'x_legend_tort'];
const load = async () => { for (const f of files) if (!(await T.ev((f) => !!document.querySelector(`script[src*="${f}"]`), f))) await P.addScriptTag({ url: `/js/${f}.js` }); };
await T.boot(PREP); await load(); await clearWild();
await T.ev(async () => { // the sprite strip is built by the lead: until then use the still preview, so that the screenshots show the real creature
  if (G.ART && G.ART.legend_tort) return; const im = new Image(); im.src = 'model3d/out/legend_tort_t.png'; await im.decode().catch(() => 0); if (!im.width || !G.ART) return;
  const sp = 88, top = -(sp + 70 * Math.cos(0.14)); G.ART.legend_tort = (ctx) => { ctx.drawImage(im, -sp, top, sp * 2, sp * 2); };
});
await T.ev(() => { G.S.team = [G.makeMon('tide_1c', 60), G.makeMon('moss_1c', 60), G.makeMon('star_1c', 60)]; G.S.flags.boss_verda = 1; });
const sp = await T.ev(() => { const s = G.SPECIES.legend_tort; return { tot: Object.values(s.base).reduce((a, b) => a + b, 0), miss: s.learn.map((l) => l[1]).filter((m) => !G.MOVES[m]), at42: G.movesAt('legend_tort', 42), ab: G.abilityOf({ sp: 'legend_tort' }).name, ch: [1, 1.6, 2.6].map((m) => { const w = G.makeWild('legend_tort', 42); w.hp = Math.round(w.hp * 0.15); return +G.catchChance(w, m).toFixed(2); }) }; });
console.log('species', JSON.stringify(sp)); ok(sp.tot === 600 && !sp.miss.length, 'species: total 600, all moves exist');

// 0 foreshadowing before the terron guardian
await go('terron_1'); ok(!(await ents()).length, 'nothing in terron before its guardian');
await go('verda_2', 600, 450); await shot('01_old_verda'); await tap('lg_tort_old'); console.log((await read()).join('\n   '));
ok(!(await ents()).length, 'old print is gone after reading'); await go('pyra_1', 400, 470); await tap('lg_tort_old'); await read(); await shot('02_old_pyra');
ok((await log('lg_tort_q0')).done, 'log: foreshadowing entry done');

// 1 薜荔
await T.ev(() => ['marea', 'pyra', 'volta', 'terron'].forEach((p) => { G.setFlag('boss_' + p); G.S.flags['young_' + p] = 1; })); await T.ev(() => { G.S.flags.young_verda = 1; });
await go('terron_1', 600, 480); await shot('03_her'); await tap('lg_tort_her', 30); await shot('04_her_talk'); console.log((await read()).join('\n   '));
let s = await st(); ok(s.step === 1 && !!s.site, 'tracking started at ' + s.site); console.log('log:', (await log('lg_tort_q2')).d);
await tap('lg_tort_her', 30); await read();

// 2 three planets; the first time the trail is let go cold
const site0 = s.site; await T.ev(() => { G.S.flags.lg_tort_st.mv = 0; }); await go('volta_1'); s = await st(); ok(s.site !== site0, `trail moved on: ${site0} -> ${s.site}`);
await T.ev(() => { G.S.flags.lg_tort_st.mv = Date.now() + 1e6; });
for (let i = 0; i < 3; i++) {
  s = await st(); const p = s.site.split('_')[0], other = [1, 2, 3].map((k) => p + '_' + k).find((a) => a !== s.site);
  await go(other, 480, 500); let e = (await ents()).find((v) => v.id === 'lg_tort_print'); ok(e && e.label === '浅脚印', `${other}: faint print`); await tap('lg_tort_print'); console.log('   ' + (await read()).join(' / ')); if (!i) await shot('05_faint');
  await go(s.site, 480, 500); await T.ev(() => { G.S.flags.lg_tort_st.mv = 0; }); await P.waitForTimeout(200); ok((await st()).site === s.site, 'stays while the player is in its area');
  await shot('06_fresh_' + s.site); await tap('lg_tort_print'); console.log('   ' + (await read()).join(' / ')); await T.ev(() => { G.S.flags.lg_tort_st.mv = Date.now() + 1e6; }); await read();
}
s = await st(); ok(s.step === 2 && s.found.length === 3, 'three finds: ' + s.found); ok((await T.ev(() => ['lgt_seed_verda', 'lgt_seed_terron', 'lgt_seed_aeris', 'lgt_tile'].map(G.itemCount).join())) === '1,1,1,3', 'story items in the bag');

// 3 report, 4 soil
await go('terron_1', 600, 480); await tap('lg_tort_her', 30); console.log((await read()).join('\n   ')); ok((await st()).step === 3, 'report');
await T.ev(() => { ['ore_moss', 'ore_rock', 'ore_gale'].forEach((o) => { delete G.S.bag[o]; }); });
await go('terron_3', 600, 520); await shot('07_base'); await tap('lg_tort_bed'); console.log('   ' + (await read()).join(' / ')); ok((await st()).step === 3, 'not planted without soil');
await T.ev(() => { ['ore_moss', 'ore_rock', 'ore_gale'].forEach((o) => G.addItem(o, 2)); }); await tap('lg_tort_bed'); await T.click('确定'); await read(); ok((await st()).step === 4, 'planted');

// 5 three waterings, the raid (one lost by leaving), dry times
await tap('lg_tort_bed'); await read(); ok((await st()).grow === 1, 'first watering'); await tap('lg_tort_bed'); console.log('   ' + (await read()).join(' / ')); ok((await st()).grow === 1, 'wet earth is refused');
await T.ev(() => { G.S.stats.wins += 2; }); await P.waitForTimeout(200); await shot('08_raid'); await tap('lg_tort_bed'); await read(); await endBattle({ win: false, ran: true, caught: null }); ok((await st()).raid === 1, 'left the raid: it waits');
await tap('lg_tort_bed'); await read(); await P.waitForTimeout(1500); await shot('09_raid_battle'); await endBattle({ win: true, ran: false, caught: null }); await read(); ok((await st()).raid === 2, 'raid beaten');
await tap('lg_tort_bed'); await read(); ok((await st()).grow === 2, 'second watering'); await shot('10_grow2');
await T.ev(() => { G.S.stats.wins += 2; }); await tap('lg_tort_bed'); await read(); ok((await st()).step === 5, 'in bloom'); await shot('11_bloom');
await go('terron_3', 600, 520); ok((await st()).step === 5, 'does not come while watched'); await go('terron_2'); await go('terron_3', 640, 520); await P.waitForTimeout(700); await read(); ok((await st()).step === 6, 'it came'); await P.waitForTimeout(3500); await shot('12_beast');

// 6 battle: knocked out -> track again, lost -> track again, run -> it waits, caught for real with a capsule
await tap('lg_tort_beast', 60); console.log('   ' + (await read()).join(' / ')); await T.click('确定'); await P.waitForTimeout(2500); await shot('13_battle'); await endBattle({ win: true, ran: false, caught: null }); await read(); s = await st(); ok(s.step === 7 && s.site && s.site !== 'terron_3', 'knocked out: wanders to ' + s.site); console.log('log:', (await log('lg_tort_q6')).d);
for (const how of ['lost', 'ran', 'caught']) {
  s = await st(); if (!s.here) { await go(s.site, 480, 520); await tap('lg_tort_print'); await read(); ok((await ents()).some((e) => e.id === 'lg_tort_beast'), 'stands at ' + s.site); await P.waitForTimeout(300); await shot('14_beast_' + s.site); }
  await tap('lg_tort_beast', 60); await read(); await T.click('确定');
  if (how === 'lost') { await endBattle({ win: false, ran: false, caught: null }); await read(); s = await st(); ok(s.step === 7 && !s.here, 'lost: tracked again at ' + s.site); }
  if (how === 'ran') { await endBattle({ win: false, ran: true, caught: null }); ok((await st()).here === 1, 'ran: it waits'); }
  if (how === 'caught') {
    await T.ev(() => { G.catchChance = () => 1; G.S.bag.capsule3 = 5; }); await P.waitForTimeout(3500);
    for (let i = 0; i < 60 && (await T.ev(() => G.sceneName)) === 'battle'; i++) {
      const v = await T.ev(() => { const on = (e) => e.offsetWidth > 0; return { bag: [...document.querySelectorAll('#ui button')].some((b) => on(b) && b.innerText.trim() === '背包' && b.getBoundingClientRect().y > 100), ball: [...document.querySelectorAll('#ui .bt-row')].some((b) => on(b) && b.innerText.includes('极光胶囊')) }; });
      if (v.ball) await T.click('极光胶囊', { any: true, wait: 900 }); else if (v.bag) { const q = await T.ev(() => { const b = [...document.querySelectorAll('#ui button')].find((b) => b.innerText.trim() === '背包' && b.getBoundingClientRect().y > 100), r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await T.clickXY(q[0], q[1], 400); } else await T.clickXY(480, 540, 450);
    }
  }
}
await P.waitForTimeout(500); console.log('   ' + (await read()).join(' / ')); s = await st(); ok(s.step === 8 && (await T.ev(() => G.S.team.concat(G.S.box).some((m) => m.sp === 'legend_tort' && !m.wild))), 'caught with a real capsule throw');
await go('terron_3', 480, 540); await tap('lg_tort_her', 30); console.log((await read()).join('\n   ')); ok((await st()).step === 9, 'epilogue');
await T.ev(() => { G.S.flags.lg_tort_st.hv = 0; }); await P.waitForTimeout(100); const b0 = await T.ev(() => Object.values(G.S.bag).reduce((a, b) => a + b, 0)); const e = (await ents()).find((v) => v.id === 'lg_tort_bed'); await P.mouse.click(e.x, e.y - 5); await P.waitForTimeout(3000); ok((await T.ev(() => Object.values(G.S.bag).reduce((a, b) => a + b, 0))) > b0, 'harvest'); await shot('15_after');

for (let i = 0; i < 8; i++) ok((await log('lg_tort_q' + i)).done, 'log entry q' + i + ' done');
await T.ev(() => { G.ui.clear(); G.quests.openLog(); }); await P.waitForTimeout(300); await T.click('已完成'); await shot('16_log');
// saves: the state survives a reload, and an old save without any state starts cleanly
await T.ev(() => G.save()); ok(await T.ev(() => { const o = JSON.parse(localStorage.getItem('starfirefly_save_v1')); return G.sanitize(o).flags.lg_tort_st.step === 9; }), 'state survives saving');
await T.ev(() => { G.ui.clear(); delete G.S.flags.lg_tort_st; Object.keys(G.S.quests).forEach((k) => { if (/^lg_tort/.test(k)) delete G.S.quests[k]; }); }); await go('terron_1', 600, 480); ok((await ents()).some((v) => v.id === 'lg_tort_her') && !(await log('lg_tort_q1')).done, 'old save: 薜荔 is there, entry open');
await inv(T, 'end'); console.log('errs', T.errs); console.log(bad || T.errs.length ? 'FAILED ' + bad : 'ALL OK'); await T.close(); process.exit(bad || T.errs.length ? 1 : 0);
