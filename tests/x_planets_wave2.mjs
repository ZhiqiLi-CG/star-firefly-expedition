// Outer-ring places of wave two (腐沼星 mire, 锈环站 ferra, 幽幕星 umbra, 鸣砂星 sona), start to finish: star map, flight, three
// areas each, layout checks, belts / sand / lamps, nook + chest, healer, wild battle, guardian, young, log.
//   node tests/x_planets_wave2.mjs [mire|ferra|umbra|sona]   → tests/shots/planets_wave2/*.png
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { launch, PREP } from './play_lib.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), OUT = path.join(here, 'shots/planets_wave2'); fs.mkdirSync(OUT, { recursive: true });
const want = process.argv[2] ? [process.argv[2]] : ['mire', 'ferra', 'umbra', 'sona'];
const T = await launch(), { page, ev } = T, fails = [], ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails.push(m); };
const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') }), wait = (ms) => page.waitForTimeout(ms);

const INFO = { mire: { el: 'venom', after: 'marea', lv: 24, at: [250, 224] }, ferra: { el: 'gear', after: 'pyra', lv: 32, at: [558, 498] }, umbra: { el: 'shade', after: 'terron', lv: 47, at: [742, 500] }, sona: { el: 'chime', after: 'nebula', lv: 66, at: [890, 400] } };

// serve index.html with the script tags the new files need, if the lead has not added them yet
await page.route((u) => u.pathname === '/' || u.pathname === '/index.html', async (r) => {
  let h = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const add = (f, before) => { if (fs.existsSync(path.join(root, 'js', f)) && !h.includes(`js/${f}"`)) h = h.replace(`<script src="js/${before}">`, `<script src="js/${f}"></script>\n$&`); };
  Object.entries(INFO).forEach(([p, q]) => { add(`data_${q.el}.js`, 'planets.js'); add(`scene_art_${p}.js`, 'scene_art_ship_a.js'); });
  await r.fulfill({ contentType: 'text/html', body: h });
});
await T.boot(PREP);
console.log('art loaded:', await ev(() => Object.keys(G.BACKDROP_ART).filter((k) => /swamp|wreck|dusk|dune/.test(k)).join(' ') || 'none'));
ok(await ev(() => G.PLANET_ORDER.length === 7 && G.OUTER_PLANETS.join() === 'mire,ferra,glacia,umbra,agon,sona'), 'story route unchanged, six outer places in level order');

const go = (s, p) => ev(([s, p]) => { G.ui.clear(); G.go(s, p); }, [s, p]);
const talkOn = async (max = 14) => { const seen = []; for (let i = 0; i < max; i++) { const s = await ev(() => { const w = document.querySelector('.ui-dialog-wrap'); return w ? w.innerText.replace(/\s+/g, ' ') : ''; }); if (!s) break; seen.push(s); await T.clickXY(480, 520, 260); } return seen; };
const settle = async () => { for (let i = 0; i < 40; i++) { if (await ev(() => G.sceneName !== 'starmap')) return; await wait(100); } };

await go('starmap'); await wait(2500); await shot('map_locked');
await page.mouse.click(...INFO.ferra.at); await wait(400); ok(/击败 炽岩星 的首领后开放/.test(await T.txt()), 'locked ferra card says how to open it'); await shot('card_locked'); await ev(() => G.ui.clear());

for (const pid of want) {
  const { el, after, at, lv: LV } = INFO[pid];
  console.log('== ' + pid);
  await ev(([after, lv]) => {
    const S = G.S; for (const p of G.PLANET_ORDER) { S.flags['boss_' + p] = 1; S.flags['young_' + p] = 1; if (p === after) break; }
    S.team = ['tide_1c', 'moss_1c', 'star_1c', 'bolt_1c'].map((s) => G.makeMon(s, lv)); S.team.forEach((m) => { S.seen[m.sp] = S.caught[m.sp] = 1; });
    S.stats.wins = 20; S.quests = {}; G.go('ship', { room: 'bridge' });
    const m = () => G.S.quests._m; G.quests.evaluate(); m().planets.verda = 1; m().catches = 3; G.quests.evaluate();
  }, [after, LV]);
  const open = await ev((pid) => ['o_visit_', 'o_boss_'].map((k) => { const q = G.quests.get(k + pid); return !!q && !q.main && q.tag === '外环' && q.req.every(G.quests.isDone); }).join(), pid);
  ok(open === 'true,true', 'log: both side entries open after ' + after); ok(after === 'nebula' || await ev(() => G.quests.current().id !== undefined && !/^o_/.test(G.quests.current().id)), 'main quest is still the main chain');
  await wait(300); await ev(() => G.ui.clear()); await ev(() => G.quests.openLog()); await wait(300); await shot(pid + '_log'); await ev(() => G.ui.clear());
  await go('starmap'); await wait(1500); await shot(pid + '_map');
  await page.mouse.click(at[0], at[1]); await wait(400); await shot(pid + '_card');
  await T.click('出发'); await settle(); await wait(900);
  ok(await ev((pid) => G.sceneName === 'world' && G.sceneParams.area === pid + '_1', pid), 'flew to ' + pid + '_1');

  for (let i = 1; i <= 3; i++) {
    const id = pid + '_' + i;
    if (i > 1) { // through the exit, on foot
      const e = await ev((id) => { const q = G.sceneParams, a = G.PLANETS[q.planet].areas.find((x) => x.id === q.area); a.maxWild = -1; return a.exits.find((x) => x.to === id); }, id);
      await go('world', { planet: pid, area: pid + '_' + (i - 1), from: i === 2 ? 'ship' : pid + '_1' }); await wait(400); await page.mouse.click(e.x, e.y - 30);
      for (let k = 0; k < 150 && (await ev(() => G.sceneParams.area)) !== id; k++) await wait(200);
      ok(await ev((id) => G.sceneParams.area === id, id), 'walked through the exit into ' + id);
    }
    await ev(() => { G.S.flags.hint_props = 1; }); await wait(1300); await shot(id);
    // layout: everything the player must reach is reachable, nothing stands on something else
    const bad = await ev((id) => {
      const A = G.PLANETS[id.slice(0, -2)].areas.find((a) => a.id === id), Tn = G.terrain.get(id, A.walk), N = Tn.nav, st = N.nearest(A.exits[0].x + 60, A.exits[0].y, null), out = [], pts = [];
      A.exits.forEach((e) => pts.push(['exit ' + e.to, e.x, e.y, 34])); A.npcs.forEach((n) => pts.push(['npc ' + n.name, n.x, n.y, 24])); A.ores.forEach((o, i) => pts.push(['ore' + i, o.x, o.y, 16])); if (A.boss) pts.push(['boss', A.boss.x, A.boss.y, 62]);
      if (Tn.chest) pts.push(['chest', Tn.chest.x, Tn.chest.y, 20]);
      (Tn.L.patch || []).filter((p) => p.flow).forEach((p) => A.exits.forEach((e) => { if (Math.abs(e.x - p.x) < p.rx + 60 && Math.abs(e.y - p.y) < p.ry + 40) out.push('moving ground ends at an exit'); }));
      Tn.ents.forEach((e) => pts.push([e.k + (e.n ? ' ' + e.n : ''), e.x, e.y, 22 * e.s]));
      Tn.liq.forEach((l) => { for (const p of pts) if (!(p[0] === 'chest' && Tn.L.isle) && l.rx && Math.hypot((p[1] - l.x) / (l.rx + 8), (p[2] - l.y) / (l.ry + 6)) < 1) out.push(p[0] + ' in ' + l.n); });
      const shut = Tn.gateShut();
      pts.forEach((p, i) => { const q = N.nearest(p[1], p[2] + (/exit|ore/.test(p[0]) ? 0 : 24), st); if (!(p[0] === 'chest' && shut) && Math.hypot(q.x - p[1], q.y - p[2]) > (/exit|ore/.test(p[0]) ? 26 : 62)) out.push('unreachable ' + p[0] + ` ${q.x | 0},${q.y | 0}`);
        for (let j = 0; j < i; j++) { const o = pts[j]; if (Math.abs(o[1] - p[1]) < (o[3] + p[3]) * 0.9 && Math.abs(o[2] - p[2]) < 20) out.push(o[0] + ' x ' + p[0]); } });
      A.spawns.forEach((s) => { if (!s.rare && !Tn.zonesOf(s.sp).length) out.push('no habitat ' + s.sp); if (s.rare && !Tn.spotOf(s.sp)) out.push('no spot ' + s.sp); });
      return out;
    }, id);
    ok(!bad.length, id + ' layout' + (bad.length ? ': ' + bad.join(' | ') : '')); console.log('       spawns ' + await ev((id) => G.PLANETS[id.slice(0, -2)].areas.find((a) => a.id === id).spawns.map((s) => `${G.SPECIES[s.sp].name}${s.lvMin}-${s.lvMax}@${s.hab}`).join(' '), id));

    // every resident talks; the healer heals; gifts arrive
    await ev((id) => { G.PLANETS[id.slice(0, -2)].areas.forEach((a) => { a.maxWild = -1; }); }, id); await go('world', { planet: pid, area: id }); await wait(300);
    for (const n of await ev((id) => G.PLANETS[id.slice(0, -2)].areas.find((a) => a.id === id).npcs.map((n) => ({ id: n.id, x: n.x, y: n.y, heal: n.heal, gift: n.gift && n.gift.item })), id)) {
      if (n.heal) await ev(() => { G.S.team.forEach((m) => { m.hp = 5; }); });
      await page.mouse.click(n.x, n.y - 24); let l = []; for (let k = 0; k < 30 && !l.length; k++) { await wait(250); l = await talkOn(); }
      ok(l.length >= 3 && await ev(([id, g]) => !g || !!G.S.flags['npc_' + id], [n.id, n.gift]), `talked to ${n.id} (${l.length} lines)`);
      if (n.heal) ok(await ev(() => G.S.team.every((m) => m.hp > 5)), 'healed');
    }
    const flow = await ev((id) => (G.terrain.LAY[id].patch || []).filter((p) => p.flow).map((p) => ({ x: p.x, y: p.y, rx: p.rx, v: p.flow, n: p.n })), id);
    for (const p of flow) { // stand still on a belt or a slide: carried in its direction, set down at the end, able to walk off
      const x0 = p.x - Math.sign(p.v[0]) * p.rx * 0.5; await go('world', { planet: pid, area: id, x: x0, y: p.y }); await wait(900); const x1 = await ev(() => G.sceneParams.x); await shot(id + '_ride'); await wait(5200); const x2 = await ev(() => G.sceneParams.x);
      ok((x1 - x0) * p.v[0] > 0 && Math.abs(x1 - x0) > 15 && Math.abs(x2 - p.x) > p.rx * 0.5, `${p.n} carries: ${x0 | 0} → ${x1 | 0} → ${x2 | 0}`);
      await page.mouse.click(300, 430); await wait(2600); ok(await ev((x) => Math.abs(G.sceneParams.x - x) > 20 || G.sceneName !== 'world', x2), 'walks off it again'); await ev(() => G.ui.clear());
    }
    const lamps = await ev((id) => G.terrain.LAY[id].ent.filter((e) => e[0] === 'lamp').map((e) => [e[1], e[2]]), id);
    if (lamps.length) { await go('world', { planet: pid, area: id }); await wait(300); const c0 = await ev(() => JSON.stringify([G.S.coins, G.S.bag])); for (const q of lamps) { await page.mouse.click(q[0] + 4, q[1] - 60); await wait(250); } await wait(700); await shot(id + '_lit'); ok(c0 !== await ev(() => JSON.stringify([G.S.coins, G.S.bag])), `${lamps.length} lamps lit, thanks received`); }
    if (i === 2) { await go('world', { planet: pid, area: id }); await wait(300); const h = await ev((id) => G.terrain.LAY[id].chest, id); await page.mouse.click(h[0], h[1] - 10); await wait(500); const say = await ev(() => document.body.innerText); ok((await ev((id) => (G.terrain.LAY[id].secret || {}).hint, id)).split('。').some((x) => x && say.includes(x)), 'closed nook gives its hint'); await shot(id + '_shut'); await go('world', { planet: pid, area: id }); await wait(300);
      // the secret: three notes from low to high open the shelf
      for (const e of await ev((id) => G.terrain.LAY[id].ent.filter((e) => e[4] && e[4].note != null).sort((a, b) => a[4].note - b[4].note).map((e) => [e[1], e[2]]), id)) { await page.mouse.click(e[0], e[1] - 30); await wait(500); }
      ok(await ev((id) => !!G.S.flags['nook_' + id], id), 'nook opened'); await wait(1300); await shot(id + '_open'); const c = await ev((id) => G.terrain.LAY[id].chest, id); await wait(300);
      await page.mouse.click(c[0], c[1] - 10); for (let k = 0; k < 50 && !(await ev((id) => G.S.flags['nook_chest_' + id], id)); k++) await wait(200);
      ok(await ev((id) => !!G.S.flags['nook_chest_' + id], id), 'chest opened'); await shot(id + '_chest');
    }
    // every other prop answers a click
    const e0 = T.errs.length; for (const e of await ev((id) => G.terrain.get(id, G.PLANETS[id.slice(0, -2)].areas[0].walk).ents.map((e) => [e.x, e.y]), id)) { await page.mouse.click(e[0], e[1] - 12); await wait(90); } await wait(500); await shot(id + '_props'); ok(T.errs.length === e0, 'props clicked without errors');
    await ev(() => { if (G.sceneName === 'battle') { G.endBattle({ win: false, ran: true, caught: null }); G.ui.clear(); } }); // a creature shaken out of a prop was met
    if (i === 1) { // a wild battle by clicking a creature
      await ev((id) => { G.PLANETS[id.slice(0, -2)].areas.forEach((a) => { a.maxWild = 5; }); G.healAll(); }, id); await go('world', { planet: pid, area: id }); await wait(900); await shot(id + '_wild');
      for (let k = 0; k < 14 && (await ev(() => G.sceneName)) === 'world'; k++) { await ev(() => G.ui.clear()); await page.mouse.click(300 + (k * 97) % 520, 380 + (k * 53) % 180); await wait(200); let q = ''; for (let j = 0; j < 14; j++) { const n = await ev(() => G.sceneName + G.sceneParams.x + ',' + G.sceneParams.y); if (n === q || !n.startsWith('world')) break; q = n; await wait(250); } }
      if (await ev(() => G.sceneName) !== 'battle') await ev(([sp, bd]) => G.startBattle({ kind: 'wild', foes: [G.makeWild(sp, 20)], canCatch: true, canRun: true, backdrop: G.PLANETS[bd].areas[0].backdrop }), [el + '_1a', pid]);
      console.log('       at ' + await ev(() => G.sceneName + ' ' + (G.sceneParams.area || '') + ' alive ' + G.teamAlive())); for (let k = 0; k < 20 && (await ev(() => G.sceneName)) !== 'battle'; k++) await wait(200); await wait(2600); ok(await ev(() => G.sceneName === 'battle'), 'wild battle runs'); await shot(pid + '_battle');
      await ev(() => { G.endBattle({ win: false, ran: true, caught: null }); G.ui.clear(); }); await go('world', { planet: pid, area: id }); await wait(300);
    }
  }
  ok(await ev((pid) => G.quests.isDone('o_visit_' + pid), pid), 'log: three areas visited');
  // guardian: real walk, real talk, real battle start; the fight itself is cut short
  await ev((pid) => { G.PLANETS[pid].areas.forEach((a) => { a.maxWild = -1; }); G.healAll(); }, pid); await go('world', { planet: pid, area: pid + '_3' }); await wait(500); await page.mouse.click(720, 400);
  let l = []; for (let k = 0; k < 30 && !l.length; k++) { await wait(250); l = await talkOn(); } console.log('       ' + l.length + ' guardian lines'); await wait(600);
  if (await ev(() => !!document.querySelector('.sk-ask'))) await T.click('平常迎战', { wait: 300 }); // js/x_sky.js asks first when a sky event is on
  await wait(3000); ok(await ev(() => G.sceneName === 'battle'), 'guardian battle starts'); await shot(pid + '_boss');
  for (let k = 0; k < 60 && (await ev(() => G.sceneName)) === 'battle'; k++) { await ev(() => { G.sceneParams.foes.forEach((f) => { f.hp = Math.min(f.hp, 1); }); G.S.team.forEach((m) => { m.hp = Math.max(m.hp, 60); }); });
    const labels = await ev(() => [...document.querySelectorAll('#ui button')].filter((b) => b.offsetWidth && b.getBoundingClientRect().y > 100).map((b) => b.innerText.trim()));
    const mv = labels.find((x) => /PP/.test(x)); if (mv) await T.click(mv.split('\n')[0], { wait: 500 }); else if (labels.includes('技能')) await T.click('技能', { exact: true, wait: 300 }); else if (labels.some((x) => /继续|确定|离开|返回/.test(x))) await T.click(labels.find((x) => /继续|确定|离开|返回/.test(x)), { wait: 400 }); else await T.clickXY(480, 520, 400); }
  ok(await ev((pid) => !!G.S.flags['boss_' + pid], pid), 'guardian beaten'); const said = (await talkOn()).join(' / '); console.log('       ' + said); ok(!/所有星球/.test(said), 'no "all guardians" line after an outer guardian'); await wait(400); await shot(pid + '_3_beaten');
  await go('ship', { room: 'bridge' }); let y = []; for (let k = 0; k < 16 && !y.some((s) => /托付/.test(s)); k++) { await wait(250); y = y.concat(await ev(() => { const w = document.querySelector('.ui-dialog-wrap'); return w ? [w.innerText.replace(/\s+/g, ' ')] : []; })); }
  await shot(pid + '_young'); await talkOn(); ok(await ev(([pid, el]) => !!G.S.flags['young_' + pid] && G.S.team.concat(G.S.box).some((m) => m.sp === el + '_4a'), [pid, el]), 'young handed over: ' + (y.pop() || ''));
  ok(await ev((pid) => { G.quests.evaluate(); return G.quests.isDone('o_boss_' + pid) && G.S.bag['ore_' + G.PLANETS[pid].el] !== 0; }, pid), 'log: guardian entry done');
}
await ev(() => { G.PLANET_ORDER.forEach((p) => { G.S.flags['boss_' + p] = 1; }); }); await go('starmap'); await wait(1500); await shot('map_all');
await ev(() => { G.PLANET_ORDER.concat(G.OUTER_PLANETS).forEach((p) => { G.S.flags['young_' + p] = 1; }); }); await go('ship', { room: 'bridge' }); await wait(300); await ev(() => G.panels.codex()); await wait(500); await shot('codex'); await ev(() => G.ui.clear());
for (const x of ['guide', 'expedition', 'mining']) { await ev((x) => { const e = G.extras.find((q) => q.id === x); e && e.open(); }, x); await wait(500); if (x === 'guide') await T.click('星球'); await wait(300); await shot('extra_' + x); await ev(() => G.ui.clear()); }
console.log('errors:', T.errs.length ? T.errs.slice(0, 8) : 'none'); console.log(fails.length || T.errs.length ? 'FAIL ' + fails.length : 'PASS'); await T.close(); process.exit(fails.length || T.errs.length ? 1 : 0);
