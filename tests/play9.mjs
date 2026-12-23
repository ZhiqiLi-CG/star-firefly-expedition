import { launch, PREP, inv, gotoRoom } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
const P = async (label, n=900) => console.log(`--- ${label}\n`, (await T.txt()).replace(/\n+/g, ' | ').slice(0, n));
const mine = async (c, r) => { const p = await T.ev(({c,r}) => { const cv=document.querySelector('.mining-cv'); let rect=cv.getBoundingClientRect(); const y=()=>rect.top+(28+r*52+26)*rect.height/400; let par=cv.parentElement; while(par && !(par.scrollHeight>par.clientHeight+4 && /auto|scroll/.test(getComputedStyle(par).overflowY))) par=par.parentElement; if(par){ const d=y()-290; par.scrollTop+=d; } rect=cv.getBoundingClientRect(); return {x:rect.left+(20+c*60+30)*rect.width/760, y:y()}; }, {c,r}); await T.clickXY(p.x,p.y,60); };
const st = () => T.ev(() => JSON.stringify({u:G.S.x_mining, coins:G.S.coins, ore:Object.keys(G.S.bag).filter(k=>k.startsWith('ore_')).map(k=>k+G.S.bag[k]).join(','), cap:G.S.bag.capsule, ev: document.querySelector('.mining-top')?.innerText.replace(/\n/g,' ')}));
await T.click('更多玩法', { any: true });
await T.click('采矿'); console.log('open', await st());
await T.esc(); console.log('closed w/o digging', await st());
await T.click('更多玩法', { any: true }); await T.click('采矿'); console.log('reopen', await st());
// play round: dig cells in order
let n=0; outer: for (let r=0;r<7;r++) for (let c=0;c<12;c++){ await mine(c,r); n++; if (n===3) { await T.shot('72_mining_mid'); } if (n>=26) break outer; }
await T.page.waitForTimeout(800); await T.shot('72b_mining_end'); console.log(await st());
await P('end', 500);
// click again button
await T.click('再来一局'); console.log('round2', await st());
for (let c=0;c<5;c++) await mine(c,0); 
await T.click('提前结算'); await T.page.waitForTimeout(300); console.log('early finish', await st()); await T.shot('72c_summary');
// rounds 3,4,5 then 6th
for (let k=0;k<4;k++) { await T.click('再来一局'); await T.click('提前结算'); await T.page.waitForTimeout(200); }
console.log('after 5', await st()); await T.click('再来一局'); console.log('6th', await st()); await T.shot('72d_limit'); await P('limit', 300);
await inv(T,'mining');
await T.esc(); await T.reload(); console.log('reload', await T.ev(()=>JSON.stringify(G.S.x_mining)));
console.log(T.errs); await T.close();
