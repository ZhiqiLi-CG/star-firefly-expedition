import { serve, launch, shotDir } from './b.mjs'; import path from 'node:path';
const { srv, url } = await serve();
const R = []; const rep = (k, v) => { R.push(`${k}: ${v}`); console.log(k, ':', v); };
const KEY = 'starfirefly_save_v1';
async function fresh(opts, init) { const b = await launch(opts, { init }); await b.page.goto(url); await b.page.waitForTimeout(600); return b; }
const st = (p) => p.evaluate(() => ({ scene: G.sceneName, started: G.S.started, team: G.S.team.length, coins: G.S.coins, hasSave: G.hasSave() }));
const shot = (p, n) => p.screenshot({ path: path.join(shotDir, n + '.png') });

// B1: play a bit, save, reload
{
  const b = await fresh(); const p = b.page;
  await p.evaluate(() => { G.addMon(G.makeMon('moss_1a', 12)); G.addMon(G.makeMon('flame_2a', 9)); G.S.started = true; G.S.coins = 1234; G.S.flags.ship_intro = 1; G.addItem('potion2', 3); G.S.team[0].exp += 50; G.go('ship', { room: 'bridge' }); G.save(); });
  const before = await p.evaluate(() => JSON.stringify(G.S));
  await p.reload(); await p.waitForTimeout(600);
  const s1 = await st(p); const after = await p.evaluate(() => JSON.stringify(G.S));
  rep('B1 reload after save: scene/state', JSON.stringify(s1) + ' identical=' + (before === after));
  await shot(p, 'B1_title_continue');
  const btns = await p.evaluate(() => [...document.querySelectorAll('#ui button')].map((x) => x.innerText.replace(/\s+/g, ' ')));
  rep('B1 title buttons', btns.join(' | '));
  // continue
  await p.evaluate(() => [...document.querySelectorAll('#ui button')].find((x) => /继续/.test(x.innerText)).click()); await p.waitForTimeout(500);
  rep('B1 after 继续旅程', JSON.stringify(await st(p)));
  // new journey with save
  await p.evaluate(() => G.go('title')); await p.waitForTimeout(300);
  await p.evaluate(() => [...document.querySelectorAll('#ui button')].find((x) => /新的旅程/.test(x.innerText)).click()); await p.waitForTimeout(400);
  await shot(p, 'B1_new_confirm');
  rep('B1 新的旅程 with save → confirm modal', await p.evaluate(() => !!document.querySelector('#ui .modal, #ui [class*=modal]') + ' scene=' + G.sceneName + ' coinsStill=' + G.S.coins));
  rep('B1 errors', b.errs.join(' || ') || 'none'); await b.close();
}
// B2: save during battle; quit mid-battle by reloading
{
  const b = await fresh(); const p = b.page;
  await p.evaluate(() => { G.addMon(G.makeMon('moss_1a', 12)); G.S.started = true; G.S.flags.ship_intro = 1; G.addItem('capsule', 5); G.go('world', { planet: 'verda', area: 'verda_1' }); G.save(); });
  await p.waitForTimeout(500);
  const coinsBefore = await p.evaluate(() => G.S.coins);
  await p.evaluate(() => { G.startBattle({ kind: 'wild', foes: [G.makeMon('moss_1a', 6)], canCatch: true, canRun: true, backdrop: { theme: 'forest', variant: 0, seed: 1 } }); });
  await p.waitForTimeout(1500);
  // use 2 potions / capsule in battle via engine? just damage state
  await p.evaluate(() => { G.S.team[0].hp = 3; G.addItem('capsule', -2); G.save(); });   // simulate mid-battle save by autosave elsewhere
  await shot(p, 'B2_battle');
  await p.reload(); await p.waitForTimeout(600);
  const s = await p.evaluate(() => ({ scene: G.sceneName, hp: G.S.team[0] && G.S.team[0].hp, caps: G.S.bag.capsule, coins: G.S.coins }));
  rep('B2 reload mid-battle (state saved earlier with hp=3, capsule-2)', JSON.stringify(s) + ' (a player who closes the tab mid-battle without any save keeps the last save)');
  // battle without save: reload -> hp restored from last save
  await p.evaluate(() => [...document.querySelectorAll('#ui button')].find((x) => /继续/.test(x.innerText)).click()); await p.waitForTimeout(400);
  rep('B2 continue → scene', await p.evaluate(() => G.sceneName)); rep('B2 errors', b.errs.join(' || ') || 'none'); await b.close();
}
// B2b: does the game autosave on steps / catch / pagehide? 
{
  const b = await fresh(); const p = b.page;
  await p.evaluate(() => { G.addMon(G.makeMon('moss_1a', 12)); G.S.started = true; G.S.flags.ship_intro = 1; G.go('world', { planet: 'verda', area: 'verda_1' }); G.save(); });
  await p.waitForTimeout(400);
  await p.evaluate(() => { G.S.coins += 777; G.S.stats.steps += 500; });
  await p.waitForTimeout(8000);
  const stored = await p.evaluate((K) => JSON.parse(localStorage.getItem(K)).coins, KEY); const live = await p.evaluate(() => G.S.coins);
  rep('B2b coins in memory vs stored after 8s idle (autosave?)', `${live} vs ${stored}`);
  await p.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await p.waitForTimeout(100);
  rep('B2b after pagehide stored', await p.evaluate((K) => JSON.parse(localStorage.getItem(K)).coins, KEY));
  await b.close();
}
// B3: corrupt saves
const cases = {
  truncated: (s) => s.slice(0, Math.floor(s.length / 2)),
  emptyStr: () => '', nullStr: () => 'null', garbage: () => 'not json{{', arr: () => '[1,2,3]',
  oldVersion: (s) => JSON.stringify(Object.assign(JSON.parse(s), { v: 0 })),
  futureVersion: (s) => JSON.stringify(Object.assign(JSON.parse(s), { v: 2 })),
  monNoNatEv: (s) => { const o = JSON.parse(s); o.team.forEach((m) => { delete m.nat; delete m.ev; delete m.iv; }); return JSON.stringify(o); },
  unknownSpecies: (s) => { const o = JSON.parse(s); o.team[0].sp = 'zzz_9x'; return JSON.stringify(o); },
  unknownSpeciesBox: (s) => { const o = JSON.parse(s); o.box = [Object.assign({}, o.team[0], { sp: 'zzz_9x' })]; return JSON.stringify(o); },
  unknownMove: (s) => { const o = JSON.parse(s); o.team[0].moves = [{ id: 'nope', pp: 5 }]; return JSON.stringify(o); },
  noMoves: (s) => { const o = JSON.parse(s); delete o.team[0].moves; return JSON.stringify(o); },
  teamNotArray: (s) => { const o = JSON.parse(s); o.team = 'x'; return JSON.stringify(o); },
  missingBag: (s) => { const o = JSON.parse(s); delete o.bag; delete o.flags; delete o.stats; delete o.tower; return JSON.stringify(o); },
  nullFields: (s) => { const o = JSON.parse(s); o.bag = null; o.flags = null; o.team = null; return JSON.stringify(o); },
  hpNaN: (s) => { const o = JSON.parse(s); o.team[0].hp = null; o.team[0].lv = 'abc'; return JSON.stringify(o); },
  coinsStr: (s) => { const o = JSON.parse(s); o.coins = 'lots'; return JSON.stringify(o); },
  emptyTeamStarted: (s) => { const o = JSON.parse(s); o.team = []; return JSON.stringify(o); },
};
const goodSave = await (async () => { const b = await fresh(); const s = await b.page.evaluate(() => { G.addMon(G.makeMon('moss_1a', 12)); G.addMon(G.makeMon('flame_2a', 9)); G.S.started = true; G.S.flags.ship_intro = 1; return JSON.stringify(G.S); }); await b.close(); return s; })();
for (const [name, fn] of Object.entries(cases)) {
  const b = await fresh(); const p = b.page;
  await p.evaluate(([K, v]) => localStorage.setItem(K, v), [KEY, fn(goodSave)]);
  await p.reload(); await p.waitForTimeout(800);
  let info; try { info = await p.evaluate(() => ({ scene: G.sceneName, btns: [...document.querySelectorAll('#ui button')].map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 20)).join('/'), team: Array.isArray(G.S.team) ? G.S.team.length : 'NA' })); } catch (e) { info = { fatal: e.message.slice(0, 100) }; }
  let cont = '';
  if (info.btns && /继续/.test(info.btns)) {
    const e0 = b.errs.length; await p.evaluate(() => [...document.querySelectorAll('#ui button')].find((x) => /继续/.test(x.innerText)).click()); await p.waitForTimeout(700);
    // visit panels/world/battle
    const r = await p.evaluate(() => { const out = []; const t = (n, f) => { try { f(); out.push(n + ':ok'); } catch (e) { out.push(n + ':ERR ' + e.message.slice(0, 50)); } };
      t('team', () => G.panels.team()); G.ui.clear(); t('bag', () => G.panels.bag()); G.ui.clear(); t('codex', () => G.panels.codex()); G.ui.clear(); t('box', () => G.panels.box()); G.ui.clear();
      t('heal', () => G.healAll()); t('world', () => G.go('world', { planet: 'verda', area: 'verda_1' })); return out.join(' '); });
    await p.waitForTimeout(800);
    const bat = await p.evaluate(() => { try { G.startBattle({ kind: 'wild', foes: [G.makeMon('moss_1a', 5)], canCatch: true, canRun: true, backdrop: { theme: 'forest', variant: 0, seed: 1 } }); return G.sceneName; } catch (e) { return 'ERR ' + e.message; } });
    await p.waitForTimeout(800);
    cont = ` | continue→${await p.evaluate(() => G.sceneName)} ${r} battle→${bat}`;
  }
  const blank = await p.evaluate(() => { const c = document.getElementById('stage'); const d = c.getContext('2d').getImageData(0, 0, 960, 600).data; let n = 0; for (let i = 3; i < d.length; i += 4000) if (d[i]) n++; return n; });
  rep('B3 ' + name, JSON.stringify(info) + cont + ` | nonblankSamples=${blank} | errs=${[...new Set(b.errs)].join(' ;; ').slice(0, 300) || 'none'}`);
  if (['unknownSpecies', 'truncated', 'monNoNatEv'].includes(name)) await shot(p, 'B3_' + name);
  await b.close();
}
// B4: localStorage unavailable
for (const [label, init] of [['throws on access', () => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } }); }], ['setItem quota throws', () => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new DOMException('quota', 'QuotaExceededError'); }; }]]) {
  const b = await fresh({}, init); const p = b.page;
  let r; try { r = await p.evaluate(() => ({ scene: G.sceneName, has: G.hasSave() })); } catch (e) { r = { fatal: e.message.slice(0, 100) }; }
  await shot(p, 'B4_' + label.split(' ')[0]);
  await p.evaluate(() => [...document.querySelectorAll('#ui button')].find((x) => /新的旅程/.test(x.innerText)).click()).catch(() => {}); await p.waitForTimeout(600);
  const after = await p.evaluate(() => ({ scene: G.sceneName, saveOk: G.save() })).catch((e) => ({ fatal: e.message }));
  rep('B4 localStorage ' + label, JSON.stringify(r) + ' → 新的旅程 → ' + JSON.stringify(after) + ' errs=' + [...new Set(b.errs)].join(';;').slice(0, 200)); await b.close();
}
// B5: two quick reloads
{
  const b = await fresh(); const p = b.page;
  await p.evaluate(() => { G.addMon(G.makeMon('moss_1a', 12)); G.S.started = true; G.S.flags.ship_intro = 1; G.save(); });
  await p.reload(); await p.reload(); await p.waitForTimeout(100); await p.reload({ waitUntil: 'commit' }).catch(() => {}); await p.waitForTimeout(900);
  rep('B5 three quick reloads', JSON.stringify(await st(p)) + ' errs=' + (b.errs.join(';;') || 'none')); await b.close();
}
// B6: intro saving
{
  const b = await fresh(); const p = b.page;
  await p.evaluate(() => [...document.querySelectorAll('#ui button')].find((x) => /新的旅程/.test(x.innerText)).click()); await p.waitForTimeout(600);
  rep('B6 intro scene', await p.evaluate(() => G.sceneName)); await shot(p, 'B6_intro');
  const mid = await p.evaluate(() => ({ started: G.S.started, team: G.S.team.length, hasSave: G.hasSave() }));
  await p.reload(); await p.waitForTimeout(600);
  rep('B6 during intro (nothing chosen) → reload', JSON.stringify(mid) + ' → ' + JSON.stringify(await st(p)) + ' buttons=' + await p.evaluate(() => [...document.querySelectorAll('#ui button')].map((x) => x.innerText.replace(/\s+/g, ' ')).join('|')));
  // pick starter, then reload before 'started'
  await p.evaluate(() => [...document.querySelectorAll('#ui button')].find((x) => /新的旅程/.test(x.innerText)).click()); await p.waitForTimeout(500);
  const flow = [];
  for (let i = 0; i < 25; i++) { const s = await p.evaluate(() => ({ sc: G.sceneName, started: G.S.started, team: G.S.team.length, save: localStorage.getItem('starfirefly_save_v1') ? JSON.parse(localStorage.getItem('starfirefly_save_v1')).started : null, b: [...document.querySelectorAll('#ui button')].map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 10)) })); flow.push(JSON.stringify(s)); if (s.sc !== 'intro') break;
    const inp = await p.$('#ui input'); if (inp && !(await inp.inputValue())) await inp.fill('测试');
    await p.evaluate(() => { const bs = [...document.querySelectorAll('#ui button')].filter((x) => !x.disabled); const x = bs.find((y) => /苔|翠/.test(y.innerText)) || bs.find((y) => /下一|继续|确定|出发|开始|就是|选择|好/.test(y.innerText)) || bs[0]; if (x) x.click(); }); await p.waitForTimeout(350); }
  console.log(flow.slice(0, 12).join('\n'));
  rep('B6 intro finished', JSON.stringify(await st(p))); await b.close();
}
srv.close();
