import { launch, PREP, inv } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
const P = async (label, n=1100) => console.log(`--- ${label}\n`, (await T.txt()).replace(/\n+/g, ' | ').slice(0, n));
const more = async (n) => { await T.click('更多玩法', { any: true }); await T.click(n); };
const bond = () => T.ev(()=>JSON.stringify({coins:G.S.coins, b:Object.fromEntries(Object.entries(G.S.x_cabin.bond).map(([k,v])=>[k,[Math.round(v.mood),v.lv,v.xp]])), bag:G.S.bag.potion}));
const info = () => T.ev(()=>document.querySelector('.cabin-info').innerText.replace(/\n/g,' '));
await more('小屋');
// scroll state
console.log('scroll parent', await T.ev(()=>{ const cv=document.querySelector('#ui canvas'); let p=cv.parentElement; while(p && !(p.scrollHeight>p.clientHeight+2 && /auto|scroll/.test(getComputedStyle(p).overflowY))) p=p.parentElement; return p? p.className+' sh'+p.scrollHeight+' ch'+p.clientHeight : 'none'; }));
// find sprites positions via canvas scan not possible; click grid of points till info shows a mon
let found = false;
scan: for (let y=330;y<=470;y+=18) for (let x=130;x<=830;x+=26) { await T.page.mouse.click(x,y); await T.page.waitForTimeout(40); const i = await info(); if (!/点击一只/.test(i)) { console.log('selected at',x,y,i); found = true; break scan; } }
console.log('found', found);
const scrollDown = () => T.ev(()=>{ const cv=document.querySelector('#ui canvas'); let p=cv.parentElement; while(p && !(p.scrollHeight>p.clientHeight+2 && /auto|scroll/.test(getComputedStyle(p).overflowY))) p=p.parentElement; if(p) p.scrollTop=9999; });
await scrollDown(); await T.shot('99b_cabin_selected');
console.log(await bond());
await T.click('抚摸'); console.log('pet', await bond(), await info());
for (let k=0;k<8;k++) { await T.click('抚摸', {wait:100}); } console.log('pet x8 spam', await bond());
await T.click('喂食'); console.log('feed', await bond()); await T.click('喂食'); console.log('feed again while snack', await bond());
await T.page.waitForTimeout(5000); console.log('after snack', await bond(), await info());
await T.click('玩耍'); await T.click('玩耍'); await T.page.waitForTimeout(6000); console.log('play', await bond(), await info());
await T.shot('99c_cabin_after');
// no selection state: click empty area and press 抚摸
await T.ev(()=>{}); await T.clickXY(120,130,100); await scrollDown(); await T.click('抚摸'); console.log('no sel toast', await T.ev(()=>[...document.querySelectorAll('.toast, [class*=toast]')].map(e=>e.innerText).slice(-1)));
const xpAt = await T.ev(()=>{ const b=G.S.x_cabin.bond; const uid=Object.keys(b).pop(); b[uid].xp=2; b[uid].cd={}; return uid; });
await T.click('抚摸'); console.log('3rd interaction -> lvup?', await bond()); console.log(await T.ev(()=>[...document.querySelectorAll('#ui [class*=toast]')].map(e=>e.innerText).join('|')));
await T.shot('99d_cabin_lvup'); await T.page.waitForTimeout(500);
await T.esc(); await T.reload(); console.log('reload bond', await T.ev(()=>JSON.stringify(G.S.x_cabin.bond)));
await inv(T,'cabin'); console.log(T.errs); await T.close();
