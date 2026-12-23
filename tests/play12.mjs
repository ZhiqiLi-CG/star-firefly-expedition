import { launch, PREP, inv, fightOut } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
const P = async (label, n=1100) => console.log(`--- ${label}\n`, (await T.txt()).replace(/\n+/g, ' | ').slice(0, n));
const more = async (n) => { await T.click('更多玩法', { any: true }); await T.click(n); };
await T.ev(()=>{ G.S.team.forEach(m=>{m.lv=40; m.hp=G.statsOf(m).hp; m.exp=G.expFor(40);}); });
const before = await T.ev(()=>({coins:G.S.coins, team:G.S.team.length}));
await more('竞技'); await T.click('挑战', {nth:0, wait:2500});
const n = await fightOut(T, 150, '95'); console.log('rounds', n, 'scene', await T.ev(()=>G.sceneName), 'modals', await T.modals());
console.log(await T.ev(()=>JSON.stringify({coins:G.S.coins, arena:G.S.x_arena})), before);
await T.page.waitForTimeout(800); await T.shot('95_after_arena'); await P('after', 500);
console.log(await T.ev(()=>[...document.querySelectorAll('#ui button')].filter(b=>b.offsetWidth).map(b=>b.innerText.trim().replace(/\n/g,'/')).join(' , ')));
await T.click('返回竞技场'); await P('arena again', 400); await T.shot('95b_arena_return');
// rematch with 25% coins
const c0 = await T.ev(()=>G.S.coins); await T.click('再战', {wait:2500}); console.log('rematch scene', await T.ev(()=>G.sceneName));
await fightOut(T,150,'95r'); console.log('rematch coins delta', (await T.ev(()=>G.S.coins)) - c0); await P('rematch result', 300);
await T.click('返回竞技场');
// losing: make team weak
await T.ev(()=>{ G.S.team.forEach(m=>{m.lv=2; m.hp=3;}); });
await T.click('挑战', {wait:2500}); await fightOut(T,100,'95l'); console.log('after loss scene', await T.ev(()=>G.sceneName), 'modals', await T.modals(), await T.ev(()=>G.S.team.map(m=>m.hp+'/'+G.statsOf(m).hp).join(',')));
await T.page.waitForTimeout(800); await T.shot('95c_lost'); await P('lost', 400);
console.log(await T.ev(()=>JSON.stringify(G.S.x_arena)));
await inv(T,'arena');
console.log(T.errs); await T.close();
