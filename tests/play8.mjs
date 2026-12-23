import { launch, PREP, inv, gotoRoom } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
const P = async (label, n=900) => console.log(`--- ${label}\n`, (await T.txt()).replace(/\n+/g, ' | ').slice(0, n));
await T.click('任务', { any: true }); await T.shot('60_quests'); await P('quests', 1200); await T.audit('quests');
console.log(await T.modals()); 
const tabs = await T.ev(()=>[...document.querySelectorAll('#ui .ui-back:last-of-type .tab, #ui .ui-back:last-of-type button')].filter(e=>e.offsetWidth).map(e=>e.innerText.trim()).join(','));
console.log(tabs);
await T.esc();
// stack: team -> detail -> esc -> esc; click backdrop
await T.click('队伍', { any: true }); await T.rowBtn('Lv','详情'); await T.shot('61_stack');
console.log('stack', await T.modals()); await T.clickXY(20, 300); console.log('after backdrop click', await T.modals()); await T.clickXY(20, 300); console.log('2nd', await T.modals());
// HUD click through while modal open
await T.click('队伍', { any: true }); await T.click('背包', { any: true }); console.log('hud under modal -> modals', await T.modals());
await T.esc(); await T.esc();
// save / sound
await T.click('存档', { any: true }); console.log(await T.ev(()=>[...document.querySelectorAll('.toast, #ui [class*=toast]')].map(e=>e.innerText).join('|')));
await T.click('声音', { any: true }); console.log(await T.ev(()=>[G.S.sound, document.getElementById('ui').innerText.match(/声音 ?[开关]/)?.[0]]));
await T.click('声音', { any: true }); 
// keyboard Space on HUD focus
await T.page.keyboard.press('Space'); await T.page.waitForTimeout(200); console.log('space modals', await T.modals());
await T.reload(); console.log(await T.ev(()=>G.sceneName), await T.ev(()=>G.S.team.length));
console.log(T.errs); await T.close();
