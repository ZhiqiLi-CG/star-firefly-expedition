// Plays the side story of 巡天光鳐 from the first shadow to the last talk: real clicks on every person and object,
// real dialogues and battle menus. State set-up only skips travel. node tests/x_legend_ray.mjs
import { launch, PREP, inv, fightOut } from './play_lib.mjs'; import path from 'node:path'; import fs from 'node:fs';
const DIR = path.join(path.dirname(new URL(import.meta.url).pathname), 'shots/legend_ray'); fs.mkdirSync(DIR, { recursive: true });
const T = await launch(); let bad = 0, fatal = null;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const shot = (n) => T.page.screenshot({ path: path.join(DIR, n + '.png') }), wait = (ms) => T.page.waitForTimeout(ms);
const step = () => T.ev(() => (G.S.flags.lg_ray_st || {}).step || 0), done = (q) => T.ev((q) => G.quests.isDone('lg_ray_' + q), q);
const go = async (planet, area) => { await T.ev(([p, a]) => { G.go('world', { planet: p, area: a }); }, [planet, area]); await wait(500); };
const texts = [];
// read every open dialogue to its end; stops at a modal or when nothing is open
const read = async () => { for (let i = 0; i < 60; i++) {
  const k = await T.ev(() => { const d = document.querySelector('#ui .ui-dialog'), m = document.querySelector('#ui .ui-back'); return m ? 'modal' : d ? d.getAttribute('aria-label') : ''; });
  if (!k || k === 'modal') return k; if (texts[texts.length - 1] !== k) texts.push(k); await T.page.keyboard.press('Space'); await wait(45); } };
const ent = (id) => T.ev((id) => { const p = G.sceneParams; let r = null; for (const f of G.worldExt) for (const e of f(p.planet, p.area) || []) if (e && e.id === 'lg_ray_' + id) r = { x: e.x, y: e.y, h: e.h || 72, mark: e.mark, label: e.label }; return r; }, id);
// click a thing and wait until the pilot has walked there and something opened
const use = async (id) => { const e = await ent(id); if (!e) { ok(false, 'entity ' + id + ' present'); return; } await T.page.mouse.click(e.x, e.y - e.h * 0.6);
  for (let i = 0; i < 60; i++) { await wait(150); if (await T.ev(() => G.ui.isBlocking())) return; } ok(false, id + ' reachable and answers'); };
const place = async (x, y) => { await T.page.mouse.click(x, y); await wait(1500); };
const yes = async () => { await T.click('确定', { exact: true, wait: 700 }); };
const scene = () => T.ev(() => G.sceneName);
// fight on; when a creature faints, send the next one out
const fight = async () => { for (let i = 0; i < 6 && (await scene()) === 'battle'; i++) { await fightOut(T, 40, 'lg'); if ((await scene()) !== 'battle') return;
  await T.ev(() => { const r = [...document.querySelectorAll('.bt-row:not(.dis)')][0]; if (r) r.click(); }); await wait(1200); } };
const endWith = async (res) => { await T.ev((r) => { G.endBattle(r); }, res); await wait(500); await read(); };

await T.boot(PREP);
for (const f of ['data_legend_ray', 'x_legend_ray']) if (!(await T.ev((f) => !!document.querySelector(`script[src*="${f}.js"]`), f))) await T.page.addScriptTag({ url: '/js/' + f + '.js' });
await T.ev(async () => { // until the sprite strip is built the still render stands in for it
  if (!G.SPRITE_META.legend_ray) { const im = new Image(); im.src = '/tests/shots/legend_ray/sprite.png'; await new Promise((r) => { im.onload = im.onerror = r; });
    if (im.width) G.ART.legend_ray = (c) => { c.drawImage(im, -90, -(90 + 76 * Math.cos(0.14)), 180, 180); }; }
  window.weak = false; const sb = G.startBattle; G.startBattle = (o) => { window.lastFoes = o.foes; if (window.weak) o.foes.forEach((m) => { m.hp = 1; }); return sb(o); };
  G.S.team.forEach((m) => { G.healMon(m); });
  // wild creatures and passing sky events stand at random places; a click meant for the story must not land on one of them
  G.allPlanets().forEach((p) => G.PLANETS[p].areas.forEach((a) => { a.maxWild = -1; })); G.worldExt.forEach((f, i) => { G.worldExt[i] = (...a) => (f(...a) || []).filter((e) => e && e.id !== 'sky_ev'); });
});
await go('marea', 'marea_1'); ok(!(await ent('tang')), 'nothing before 翠原星 is cleared');
await T.ev(() => { ['m_launch', 'm_firstwin', 'm_firstcatch'].forEach((q) => { G.S.quests[q] = { p: 1, done: 1 }; }); ['verda', 'marea', 'pyra', 'volta', 'terron'].forEach((p) => G.setFlag('boss_' + p)); G.quests.evaluate(); });
await wait(200); ok(!!(await ent('tang')) && !!(await ent('amb')), '棠溪 and the passing shadow appear on 澜海星');

// foreshadowing: stand in the ambient shadow
await place(560, 446); for (let i = 0; i < 90 && !(await T.ev(() => G.S.flags.lg_ray_seen)); i++) await wait(500);
ok(await T.ev(() => !!G.S.flags.lg_ray_seen), 'the shadow passes over the pilot'); await shot('01_marea_1');
await use('tang'); await wait(1200); await shot('02_tang_talk'); await read(); await wait(200); ok((await step()) === 1 && (await done('q1')), 'step 1: cloth received');

for (const [p, a] of [['marea', 'marea_3'], ['pyra', 'pyra_2'], ['volta', 'volta_2']]) { // follow the shadow with real clicks
  await go(p, a); await wait(400); let snap = 0;
  for (let i = 0; i < 130; i++) {
    if (await T.ev((a) => !!G.S.flags.lg_ray_st.sight[a], a)) break;
    const s = await T.ev(() => { const t = G.t, n = Math.floor(t / 12), u = (t - n * 12) / 9; if (u > 1) return null; const d = n % 2 ? -1 : 1, k = d > 0 ? u : 1 - u; return { x: -260 + 1480 * k + d * 60, y: 452 + Math.sin(u * Math.PI * 1.6 + n * 2.1) * 52 }; });
    if (s && s.x > 130 && s.x < 830) { await T.ev((s) => { G.scene.pointer('down', s.x, G.clamp(s.y, 345, 560)); }, s); if (++snap === 5) await shot('03_shadow_' + a); }
    if (await T.ev(() => G.sceneName !== 'world')) { console.log('  met a wild creature or an exit while chasing'); if ((await scene()) === 'battle') await endWith({ win: false, ran: true, caught: null }); else await go(p, a); }
    if (await T.ev((a) => G.ui.isBlocking() && !G.S.flags.lg_ray_st.sight[a], a)) { await read(); await T.ev(() => { if (G.ui.isBlocking()) G.ui.clear(); }); } // clicked a resident or a guardian on the way
    await wait(220);
  }
  ok(await T.ev((a) => !!G.S.flags.lg_ray_st.sight[a], a), 'shadow traced in ' + a); await read();
}
ok((await step()) === 2 && (await done('q2')), 'step 2: cloth full');
await go('terron', 'terron_1'); await shot('04_terron_1'); await use('tang'); await read(); ok((await step()) === 3, 'step 3: 棠溪 reads the cloth');

await go('terron', 'terron_3'); await shot('05_terron_3'); await use('disc'); await wait(200); await shot('06_disc_puzzle');
await T.audit('disc'); await T.page.mouse.click(1, 1);
const press = async (i) => { const b = T.page.locator('.lg-ray-lamp').nth(i - 1); await b.click(); await wait(60); };
await press(5); ok((await step()) === 3, 'one press does not solve it'); await T.click('复原', { exact: true }); for (const i of [1, 3, 4, 6]) await press(i);
await wait(900); await read(); ok((await step()) === 4 && (await done('q3')), 'step 4: disc solved (4 presses)');

const team = (sps, lv) => T.ev(([sps, lv]) => { G.S.team = sps.map((s) => G.makeMon(s, lv)); }, [sps, lv]);
await team(['moss_1c', 'flame_1c'], 46); await go('pyra', 'pyra_3'); await shot('07_pyra_3'); await use('shell'); await read(); ok(!(await T.ev(() => G.S.flags.lg_ray_st.part.shell)), 'shell refuses without a 潮 partner');
await team(['tide_1c', 'gale_2c', 'rock_1c', 'bolt_1c'], 47); await use('shell'); await read(); await wait(300); ok(await T.ev(() => !!G.S.flags.lg_ray_st.part.shell && G.itemCount('lg_ray_shell') === 1), 'shell taken with a 潮 partner');

await go('terron', 'terron_2'); await shot('08_terron_2'); await use('wick'); await read(); await yes(); ok((await scene()) === 'battle', 'wick battle starts'); await wait(1500); await endWith({ win: false, ran: true, caught: null });
ok((await ent('wick')) != null, 'running away keeps the wick available'); await T.ev(() => { window.weak = true; }); await use('wick'); await read(); await yes(); await fight(); await wait(600); await read();
ok(await T.ev(() => !!G.S.flags.lg_ray_st.part.wick), 'wick won in a real battle');

await go('volta', 'volta_3'); await use('fire'); await read(); await yes(); await wait(2600); await shot('09_volta_3_beats'); await T.ev(() => G.scene.pointer('down', 480, 440)); await wait(700); ok((await step()) === 4, 'moving breaks the count');
await wait(1200); await use('fire'); await read(); await yes(); for (let i = 0; i < 40 && (await step()) === 4; i++) await wait(300); await read(); ok((await step()) === 5 && (await done('q4')), 'step 5: fire received after seven beats');

await go('aeris', 'aeris_1'); await use('tang'); await read(); ok((await step()) === 5, 'waits for the guardian of 穹风星'); await T.ev(() => G.setFlag('boss_aeris')); await shot('10_aeris_1'); await use('tang'); await read(); await wait(200);
ok((await step()) === 6 && (await T.ev(() => G.itemCount('lg_ray_lamp') === 1 && !G.itemCount('lg_ray_wick'))), 'step 6: lamp assembled');
await T.ev(() => G.quests.openLog()); await wait(300); await shot('11_log'); await T.esc();

await T.ev(() => { G.S.team.forEach((m) => { m._k = 0; }); }); await go('aeris', 'aeris_3'); await T.ev(() => { window.bench = G.S.team.splice(1, 1)[0]; }); await use('stand'); await read(); ok((await step()) === 6, 'lamp stays dark without a 风 partner'); await T.ev(() => { G.S.team.splice(1, 0, window.bench); });
await use('stand'); await read(); await yes(); ok((await scene()) === 'battle', 'the night swarm attacks'); await fight(); await wait(400); await read(); await wait(1000); await shot('12_ray_descends'); await wait(2400); await read(); ok((await step()) === 7 && (await done('q5')), 'step 7: lamp lit');
await wait(500); await shot('13_aeris_3_ray');

await T.ev(() => { window.weak = false; }); await use('ray'); await wait(700); await shot('14_ray_talk'); await read(); await yes(); ok((await scene()) === 'battle', 'encounter starts'); await wait(3500); await shot('15_battle'); await endWith({ win: false, ran: false, caught: null });
ok(!!(await ent('ray')), 'after a lost battle it is still there'); await use('ray'); await read(); await yes(); await wait(900); await endWith({ win: true, ran: false, caught: null });
ok(!(await ent('ray')), 'knocked out: it leaves'); await use('stand'); await read(); console.log('  ' + texts.slice(-1)); await T.ev(() => { G.S.flags.lg_ray_st.back = Date.now() - 1; }); await wait(200); ok(!!(await ent('ray')), 'and comes back after its round');
await T.ev(() => { G.S.bag.capsule3 = 30; G.S.team.forEach(G.healMon); window.weak = true; }); await use('ray'); await read(); await yes(); await wait(3000);
for (let i = 0; i < 60 && (await scene()) === 'battle'; i++) { const l = await T.ev(() => [...document.querySelectorAll('#ui button')].filter((b) => b.offsetWidth && b.getBoundingClientRect().y > 100).map((b) => b.innerText.trim()));
  if (await T.ev(() => [...document.querySelectorAll('.bt-row')].some((e) => e.innerText.includes('极光胶囊')))) await T.click('极光胶囊', { wait: 900 }); else if (l.includes('背包')) await T.click('背包', { exact: true, wait: 400 }); else await T.clickXY(480, 520, 400); }
await wait(700); await read(); ok((await step()) === 8 && (await T.ev(() => G.S.team.concat(G.S.box).some((m) => m.sp === 'legend_ray' && !m.wild && !m.atkMul && !m.defMul))), 'step 8: caught with capsules');
await go('aeris', 'aeris_1'); await use('tang'); await read(); await wait(300); ok((await step()) === 9 && (await done('q7')), 'step 9: 棠溪 finishes the picture');
await go('aeris', 'aeris_3'); ok(!(await ent('ray')) && !!(await ent('stand')), 'the lamp keeps burning on the summit'); await use('stand'); await read();
ok(await T.ev(() => { const k = () => JSON.stringify([G.S.flags.lg_ray_st, Object.entries(G.S.bag).sort(), G.S.team, G.S.box]); G.save(); const a = k(); G.load(); const b = k(); let i = 0; while (i < a.length && a[i] === b[i]) i++; if (a !== b) window.dif = a.slice(i - 90, i + 60) + ' >> ' + b.slice(i - 90, i + 60); return a === b; }), 'state survives save and load');
const dif = await T.ev(() => window.dif); if (dif) console.log('  ' + dif);
await T.ev(() => { G.S.flags.lg_ray_st = undefined; G.go('world', { planet: 'marea', area: 'marea_1' }); }); await wait(300); ok(!!(await ent('tang')), 'missing state = not started');
await inv(T, 'end'); fs.writeFileSync(path.join(DIR, 'texts.txt'), texts.join('\n'));
console.log(bad ? `${bad} FAILED` : 'ALL OK', '| errs:', T.errs.length ? T.errs.join('\n') : 'none'); await T.close(); process.exit(bad ? 1 : 0);
