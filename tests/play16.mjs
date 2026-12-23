import { launch, PREP, inv } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
const P = async (label, n=1500) => console.log(`--- ${label}\n`, (await T.txt()).replace(/\n+/g, ' | ').slice(0, n));
const btns = () => T.ev(()=>[...document.querySelectorAll('#ui .ui-back:last-of-type button, #ui .ui-back:last-of-type .tab')].filter(b=>b.offsetWidth).map(b=>b.innerText.trim().replace(/\n/g,'/')+(b.disabled?'(dis)':'')).join(' , '));
const more = async (n) => { await T.click('更多玩法', { any: true }); await T.click(n); };
await more('派遣'); await T.shot('a0_exp'); await P('exp'); await T.audit('exp'); console.log(await btns());
console.log(await T.ev(()=>JSON.stringify(G.S.x_expedition||null)));
const ex = () => T.ev(()=>JSON.stringify({box:G.S.box.map(m=>m.uid+':'+G.monName(m)+'L'+m.lv), slots:(G.S.x_expedition.slots).map(s=>s?{n:G.monName(s.mon),uid:s.mon.uid,left:Math.round((s.start+[180000,900000,3600000][s.dur]-Date.now())/1000)}:null), coins:G.S.coins, team:G.S.team.length}));
console.log(await ex());
await T.click('3 分钟', {nth:0}); await T.shot('a1_pick'); await P('pick', 700); await T.audit('exp pick');
await T.click('曜炎狐'); console.log('start1', await ex());
await T.shot('a2_running'); await P('running', 700);
console.log(await btns());
// second mission, different duration, same planet; try the same mon again (should not be listed)
await T.click('15 分钟', {nth:0}); await P('pick2', 500); await T.click('藤钳甲'); console.log('start2', await ex());
// fill all 3
await T.click('60 分钟', {nth:0}); await T.click('雷穹鹿王'); console.log('start3', await ex());
await T.shot('a3_full');
// try more: board should say?
await T.click('3 分钟', {nth:0}); await P('no free slot', 500); console.log(await btns());
// claim disabled
console.log('claim', await T.click('领取', {nth:0}), await ex());
// reload mid-mission
await T.reload(); await T.click('继续旅程', {any:true, wait:1500}); console.log('scene', await T.ev(()=>G.sceneName)); console.log('after reload', await ex());
await T.ev(()=>{ if (G.sceneName!=='ship') G.go('ship',{room:'bridge'}); G.hud.show(); });
await more('派遣'); await P('after reload view', 600);
// recall slot 3
await T.click('召回', {nth:2}); await P('confirm', 300); await T.shot('a4_recall_confirm'); await T.click('取消'); console.log('cancel recall', await ex());
await T.click('召回', {nth:2}); await T.click('确定'); console.log('recall', await ex());
// FAKE TIME: shift slot 0 start back so it is complete (test-only)
await T.ev(()=>{ const s=G.S.x_expedition.slots[0]; if(s) s.start -= 181000; });
await T.page.waitForTimeout(1500); await P('done?', 700); await T.shot('a5_done');
const c0 = await ex(); await T.click('领取', {nth:0, wait:600}); console.log('claimed', await ex());
await T.page.waitForTimeout(600); await T.shot('a6_claimed');
await inv(T,'exp'); console.log(T.errs); await T.close();
