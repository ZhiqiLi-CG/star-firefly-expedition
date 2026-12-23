import { launch, PREP, inv, gotoRoom, fightOut } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
const P = async (label, n=700) => console.log(`--- ${label}\n`, (await T.txt()).replace(/\n+/g, ' | ').slice(0, n));
const st = () => T.ev(()=>JSON.stringify({coins:G.S.coins,best:G.S.tower.best, sc:G.sceneName, hp:G.S.team.map(m=>m.hp).join(',')}));
await T.ev(()=>{ G.S.team.forEach(m=>{m.lv=60; m.exp=G.expFor(60); m.hp=G.statsOf(m).hp; }); });
await gotoRoom(T, '机库', 330, 432); console.log('modals', await T.modals()); await T.shot('c0_tower'); await P('tower'); await T.audit('tower');
await T.esc(); console.log('esc closes', await T.modals());
await gotoRoom(T, '机库', 330, 432, 300);
await T.click('开始挑战', {wait:2500}); console.log('scene', await T.ev(()=>G.sceneName));
for (let fl=1; fl<=4; fl++) {
  const n = await fightOut(T, 160, 'c'+fl); console.log('floor', fl, 'rounds', n, await st());
  await T.page.waitForTimeout(500); console.log(' modals', await T.modals()); await P('cleared '+fl, 300); if (fl===1) await T.shot('c1_cleared'); 
  if (fl===2) { await T.esc(); console.log('  esc on cleared modal -> modals', await T.modals()); }
  await T.click('继续挑战', {wait:2500});
}
await fightOut(T, 160, 'c5'); await T.page.waitForTimeout(500); await P('floor5 cleared', 400); await T.shot('c5_cleared'); console.log(await st(), await T.ev(()=>JSON.stringify(G.S.bag)));
await T.click('带着奖励离开'); console.log('left', await st(), await T.modals());
await T.reload(); console.log('reload best', await T.ev(()=>G.S.tower.best));
await T.click('继续旅程', {any:true, wait:1500});
// lose
await T.ev(()=>{ G.go('ship',{room:'hangar'}); G.S.team.forEach(m=>{m.lv=3; m.exp=G.expFor(3); m.hp=G.statsOf(m).hp; }); });
await T.page.waitForTimeout(500);
await T.clickXY(330, 372, 2500); await T.click('开始挑战', {wait:2500}); console.log('scene', await T.ev(()=>G.sceneName));
for (let k=0;k<6;k++) { const n = await fightOut(T, 100, 'd'); if ((await T.ev(()=>G.sceneName))!=='battle') break; }
await T.page.waitForTimeout(1000); console.log('after loss', await st(), 'modals', await T.modals()); await P('lost', 400); await T.shot('c6_lost');
await T.click('好的'); console.log('modals', await T.modals(), await T.ev(()=>G.sceneName));
await T.ev(()=>{}); await inv(T,'tower'); console.log(T.errs); await T.close();
