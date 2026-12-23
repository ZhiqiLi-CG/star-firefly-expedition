import { serve, launch, shotDir } from './b.mjs'; import path from 'node:path';
const { srv, url } = await serve(); const KEY = 'starfirefly_save_v1';
const shot = (p, n) => p.screenshot({ path: path.join(shotDir, n + '.png') });
async function fresh(init) { const b = await launch({}, { init }); await b.page.goto(url); await b.page.waitForTimeout(600); return b; }
const goodSave = await (async () => { const b = await fresh(); const s = await b.page.evaluate(() => { G.addMon(G.makeMon('moss_1a', 12)); G.addMon(G.makeMon('flame_2a', 9)); G.S.started = true; G.S.flags.ship_intro = 1; return JSON.stringify(G.S); }); await b.close(); return s; })();
for (const [name, fn] of [['unknownSpecies', (o) => { o.team[0].sp = 'zzz_9x'; }], ['nullFlags', (o) => { o.flags = null; }], ['teamString', (o) => { o.team = 'x'; }]]) {
  const b = await fresh(); const p = b.page; const o = JSON.parse(goodSave); fn(o);
  await p.evaluate(([K, v]) => localStorage.setItem(K, v), [KEY, JSON.stringify(o)]); await p.reload(); await p.waitForTimeout(700);
  await shot(p, 'B3b_' + name + '_title');
  await p.evaluate(() => [...document.querySelectorAll('#ui button')].find((x) => /继续/.test(x.innerText)).click()); await p.waitForTimeout(1200);
  await shot(p, 'B3b_' + name + '_ship');
  const n0 = b.errs.length; await p.waitForTimeout(1500);
  console.log(name, 'scene', await p.evaluate(() => G.sceneName), 'errors total', b.errs.length, [...new Set(b.errs)].join(' ;; ').slice(0, 300));
  // does the frame loop still draw? count canvas changes
  const a = await p.evaluate(() => document.getElementById('stage').toDataURL().length); await p.waitForTimeout(500); const c = await p.evaluate(() => document.getElementById('stage').toDataURL().length);
  console.log('   canvas changing:', a !== c);
  await b.close();
}
// modal open + save + reload ; ore/NPC gift save behaviour
{
  const b = await fresh(); const p = b.page;
  await p.evaluate(() => { G.addMon(G.makeMon('moss_1a', 12)); G.S.started = true; G.S.flags.ship_intro = 1; G.S.coins = 5000; G.go('ship', { room: 'shop' }); G.save(); }); await p.waitForTimeout(500);
  await p.evaluate(() => G.panels.shop()); await p.waitForTimeout(300);
  await p.evaluate(() => { [...document.querySelectorAll('#ui button')].find((x) => /购买/.test(x.innerText)).click(); }); await p.waitForTimeout(200);
  await shot(p, 'B2c_shop_modal');
  const live = await p.evaluate(() => [G.S.coins, JSON.stringify(G.S.bag)]); 
  await p.reload(); await p.waitForTimeout(600);
  console.log('shop buy then reload: live', live, 'after', await p.evaluate(() => [G.S.coins, JSON.stringify(G.S.bag)]));
  await b.close();
}
{ // world: ore + npc gift without save?
  const b = await fresh(); const p = b.page;
  await p.evaluate(() => { G.addMon(G.makeMon('moss_1a', 12)); G.S.started = true; G.S.flags.ship_intro = 1; G.go('world', { planet: 'verda', area: 'verda_1' }); G.save(); }); await p.waitForTimeout(600);
  const r = await p.evaluate(() => { const before = JSON.parse(localStorage.getItem('starfirefly_save_v1')); G.addItem('ore_moss', 2); G.emit('ore', { item: 'ore_moss' }); return before.bag.ore_moss || 0; });
  await p.waitForTimeout(500); console.log('ore emit; stored ore after', await p.evaluate(() => (JSON.parse(localStorage.getItem('starfirefly_save_v1')).bag.ore_moss || 0)));
  await b.close();
}
srv.close();
