import { launch, PREP, inv, gotoRoom } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
const P = async (label, n=900) => console.log(`--- ${label}\n`, (await T.txt()).replace(/\n+/g, ' | ').slice(0, n));
const c = () => T.ev(() => 'coins=' + G.S.coins + ' potion=' + G.S.bag.potion+' cap='+G.S.bag.capsule + ' hud=' + document.querySelector('.sf-hud-coinbox').innerText);
await T.ev(() => { G.S.coins = 79; });
await gotoRoom(T, '补给站', 480, 432); 
console.log('modals', await T.modals()); await T.shot('50_shop'); await P('shop', 600); await T.audit('shop');
console.log(await c());
console.log('buy 修复喷雾 @79:', await T.rowBtn('修复喷雾', '购买 80'), await c());
await T.ev(() => { G.S.coins = 80; G.hud.refresh(); });  await T.esc(); await gotoRoom(T, '补给站', 480, 432);
console.log('buy @80 exact:', await T.rowBtn('修复喷雾', '购买 80'), await c());
await T.ev(() => { G.S.coins = 100000; G.hud.refresh(); }); await T.esc(); await gotoRoom(T, '补给站', 480, 432);
for (let i=0;i<105;i++) await T.rowBtn('修复喷雾', '+', 0);
await T.shot('50b_shop_qty'); await P('qty', 300);
console.log(await T.ev(()=>[...document.querySelectorAll('#ui .sf-qty')].map(q=>q.innerText.replace(/\n/g,' ')).slice(0,3)));
await T.rowBtn('修复喷雾', '购买 ' + (99*80)); console.log(await c());
// tabs
await T.click('出售矿物'); await T.shot('51_sell'); await P('sell', 600); await T.audit('sell');
await T.rowBtn('苔纹晶','卖出 1 个'); console.log(await c(), await T.ev(()=>G.S.bag.ore_moss));
await T.rowBtn('潮汐珠','全部卖出'); console.log(await c(), await T.ev(()=>G.S.bag.ore_tide));
await T.click('一键卖出'); console.log(await c(), await T.ev(()=>JSON.stringify(G.S.bag)));
await P('sell empty', 300); await T.shot('51b_sell_empty');
await T.click('购买'); await T.esc(); console.log('modals', await T.modals());
// rapid double-click buy
await T.ev(() => { G.S.coins = 160; G.hud.refresh(); }); await gotoRoom(T, '补给站', 480, 432);
const p = await T.ev(() => { const row=[...document.querySelectorAll('#ui .ui-back:last-of-type .sf-item')].find(r=>r.innerText.includes('修复喷雾')); const b=[...row.querySelectorAll('button')].pop(); const r=b.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; });
await T.page.mouse.dblclick(p.x,p.y); await T.page.waitForTimeout(300); console.log('dbl-buy @160', await c());
await inv(T,'shop'); console.log(T.errs); await T.close();
