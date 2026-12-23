import { launch, PREP, inv } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
const P = async (label, n=1100) => console.log(`--- ${label}\n`, (await T.txt()).replace(/\n+/g, ' | ').slice(0, n));
const btns = () => T.ev(()=>[...document.querySelectorAll('#ui .ui-back:last-of-type button, #ui .ui-back:last-of-type .tab')].filter(b=>b.offsetWidth).map(b=>b.innerText.trim().replace(/\n/g,'/')+(b.disabled?'(dis)':'')).join(' , '));
const more = async (n) => { await T.click('更多玩法', { any: true }); await T.click(n, {exact:false}); };
const st = () => T.ev(() => JSON.stringify({coins:G.S.coins, bag:G.S.bag, d:G.S.x_daily}));
await more('每日'); await T.shot('80_daily'); await P('daily'); await T.audit('daily'); console.log(await btns()); console.log(await st());
const dd = () => T.ev(()=>JSON.stringify({coins:G.S.coins, d:G.S.x_daily.checkin, pot:G.S.bag.potion, cap:G.S.bag.capsule}));
await T.click('签到领取'); console.log('signin', await dd()); await P('after signin', 500); await T.shot('80b_daily_after');
await T.click('签到领取'); console.log('2nd signin same day', await dd());
// fake next day: shift last by -1 day
await T.ev(()=>{const c=G.S.x_daily.checkin; const d=new Date(); d.setDate(d.getDate()-1); const p=n=>(n<10?'0':'')+n; c.last=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); });
await T.esc(); await more('每日'); await T.click('签到领取'); console.log('day2 (faked date)', await dd());
await T.click('每日委托'); await T.shot('80c_tasks'); await P('tasks', 700); await T.audit('tasks'); console.log(await btns());
// complete tasks via state
await T.ev(()=>{ G.S.x_daily.tasks.list.forEach(t=>{ t.prog=99; }); G.emit('heal',{}); });
await T.esc(); await more('每日'); await T.click('每日委托'); await P('tasks2', 700); console.log(await btns());
await T.shot('80d_tasks_done');
for (let k=0;k<6;k++) { await T.click('领取', {nth:0}); }
console.log(await dd(), await T.ev(()=>JSON.stringify(G.S.x_daily.tasks)));
await P('tasks3', 600);
await T.esc(); await T.reload(); await T.click('继续旅程', {any:true, wait:1500}); await T.ev(()=>{ if(G.sceneName!=='ship') G.go('ship',{room:'bridge'}); });
console.log('after reload', await dd());
await T.esc(); await T.esc();
await T.page.waitForTimeout(500);
await more('勋章'); await P('achieve', 300);
await T.click('一键领取'); console.log('claim all coins', await dd()); await T.shot('81b_achieve_claimed'); await P('achieve after', 400);
for (const tab of ['探索','对战','收集','培养','财富']) { await T.click(tab); await T.shot('81_ach_'+tab); await T.audit('ach '+tab); }
await T.click('一键领取'); console.log('claim all again', await dd());
await T.esc();
await inv(T,'daily');
console.log(T.errs); await T.close();
