import { launch, PREP, inv } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
const P = async (label, n=1100) => console.log(`--- ${label}\n`, (await T.txt()).replace(/\n+/g, ' | ').slice(0, n));
const more = async (n) => { await T.click('更多玩法', { any: true }); await T.click(n); };
const coins = () => T.ev(()=>JSON.stringify({c:G.S.coins, m:G.S.x_match}));
await more('翻牌'); await T.shot('96_match_menu'); await P('menu', 400); await T.audit('match menu');
const play = async (label, wrongFirst) => {
  await T.click(label); await T.page.waitForTimeout(300);
  const titles = await T.ev(()=>[...document.querySelectorAll('.x_match-card .front')].map(f=>f.title));
  const pos = async (i) => T.ev((i)=>{ const b=document.querySelectorAll('.x_match-card')[i]; const r=b.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; }, i);
  const clickI = async (i, w=120) => { const p = await pos(i); await T.clickXY(p.x,p.y,w); };
  const seen = {}; const pairs = {}; titles.forEach((t,i)=>{ (pairs[t]=pairs[t]||[]).push(i); });
  if (wrongFirst) { // flip two different cards first
    const keys = Object.keys(pairs); await clickI(pairs[keys[0]][0]); await clickI(pairs[keys[1]][0]); await T.shot('96b_mismatch'); await T.page.waitForTimeout(1000);
    // click a card while locked / double-click same card
    await clickI(pairs[keys[0]][0]); await clickI(pairs[keys[0]][0]);  // second click on same up card
    await T.page.waitForTimeout(100); await clickI(pairs[keys[0]][1]);
    await T.page.waitForTimeout(100);
  }
  for (const k of Object.keys(pairs)) { const [a,b]=pairs[k]; const st = await T.ev(({a})=>document.querySelectorAll('.x_match-card')[a].className, {a}); if (st.includes('done')) continue; await clickI(a); await clickI(b); }
  await T.page.waitForTimeout(600); await T.shot('96_match_'+label.slice(0,2)); await P('result '+label, 400); await T.audit('match '+label);
  console.log(label, await coins());
};
await play('轻松', true); await T.click('选择难度'); await play('标准', false); await T.click('选择难度'); await play('挑战', false);
await T.click('再玩一次'); await T.click('返回'); await P('menu after', 300);
await T.esc(); 
// reward cap
for (let k=0;k<4;k++) { await more('翻牌'); await play('轻松', false); await T.esc(); }
await more('翻牌'); await P('menu cap', 300);
// closing mid-game
await T.click('标准'); await T.esc(); console.log('closed midgame modals', await T.modals());
await inv(T,'match'); console.log(T.errs); await T.close();
