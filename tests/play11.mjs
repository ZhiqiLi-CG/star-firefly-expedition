import { launch, PREP, inv } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
const P = async (label, n=1100) => console.log(`--- ${label}\n`, (await T.txt()).replace(/\n+/g, ' | ').slice(0, n));
const btns = () => T.ev(()=>[...document.querySelectorAll('#ui .ui-back:last-of-type button, #ui .ui-back:last-of-type .tab')].filter(b=>b.offsetWidth).map(b=>b.innerText.trim().replace(/\n/g,'/')+(b.disabled?'(dis)':'')).join(' , '));
const more = async (n) => { await T.click('更多玩法', { any: true }); await T.click(n); };
await more('特训'); await T.shot('90_train'); await P('train'); await T.audit('train'); console.log(await btns());
console.log(await T.ev(()=>JSON.stringify(G.S.x_train||null)));
const tr = () => T.ev(()=>JSON.stringify({coins:G.S.coins, ore:Object.keys(G.S.bag).filter(k=>k.startsWith('ore_')).map(k=>k+G.S.bag[k]).join(','), m0:{iv:G.S.team[0].iv, lv:G.S.team[0].lv, exp:G.S.team[0].exp, hp:G.S.team[0].hp, mv:G.S.team[0].moves.map(m=>m.id).join('/')}}));
console.log(await tr());
await T.click('强化 +1'); console.log('iv+1', await tr()); await T.shot('90b_train_after'); await P('after', 300);
await T.click('强化 +3'); console.log('iv+3', await tr());
await T.ev(()=>{ G.S.coins=100; }); await T.click('强化 +1'); console.log('poor', await tr()); await P('poor', 150); await T.shot('90c_poor');
await T.ev(()=>{ G.S.coins=5000; G.hud.refresh(); });
await T.click('技能重配'); await T.shot('91_moves'); await P('moves', 900); await T.audit('train moves'); console.log(await btns());
// pick 4 and uncheck
await T.click('保存配置'); console.log('save as is', await tr());
await T.click('经验特训'); await T.shot('92_exp'); await P('exp', 800); await T.audit('train exp'); console.log(await btns());
const b0 = await btns(); const first = b0.split(' , ').find(x=>x.includes('经验 /')||x.includes('经验'));
console.log('first exp button', first);
await T.click('经验 /', {nth:0}); console.log('exp train', await tr()); await P('exp after', 500);
// train until level up / big
await T.ev(()=>{ G.S.coins=999999; G.hud.refresh(); });
for (let k=0;k<4;k++) await T.click('经验 /', {nth:2});
console.log(await tr()); await P('exp big', 600); await T.shot('92b_exp_big');
// switch mon
await T.click('晶芽'); console.log('switch', await P('sw',200));
await T.esc();
await inv(T,'train');
console.log(T.errs); await T.close();
