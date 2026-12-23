import { launch, PREP, inv } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
const P = async (label, n=700) => console.log(`--- ${label}\n`, (await T.txt()).replace(/\n+/g, ' | ').slice(0, n));
const names = () => T.ev(() => G.S.team.map((m,i) => `${i}:${G.monName(m)} lv${m.lv} hp${m.hp}/${G.statsOf(m).hp} st=${m.status} nat=${m.nat} ev=${Object.values(m.ev).join('/')} pp=${m.moves.map(x=>x.pp).join(',')}`).join('\n')+'\nbag '+JSON.stringify(G.S.bag));
const clickNth = async (text, i) => { const p = await T.ev(({text,i}) => { const bs=[...document.querySelectorAll('#ui .ui-back:last-of-type button')].filter(b=>b.innerText.trim()===text && b.offsetWidth); if(!bs[i]) return null; bs[i].scrollIntoView({block:'center'}); const r2=bs[i].getBoundingClientRect(); return {x:r2.x+r2.width/2,y:r2.y+r2.height/2}; }, {text,i}); if(!p){console.log('no btn',text,i);return;} await T.clickXY(p.x,p.y); };
// click use of item by name inside item picker
const useItem = async (monIdx, itemName) => {
  if (!(await T.modals())) await T.click('队伍', { any: true });
  await clickNth('使用道具', monIdx);
  const p = await T.ev((itemName) => { const rows=[...document.querySelectorAll('#ui .ui-back:last-of-type *')].filter(e=>e.children.length>=3 && e.innerText.includes(itemName) && e.querySelector('button') && e.getBoundingClientRect().height<90); const row=rows[rows.length-1]; if(!row) return null; const b=row.querySelector('button'); b.scrollIntoView({block:'center'}); const r=b.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2,dis:b.disabled,why:row.innerText.replace(/\n/g,' ')}; }, itemName);
  if (!p) { console.log('no row', itemName); return; }
  await T.clickXY(p.x,p.y,400); console.log(`use ${itemName} on #${monIdx}: disabled=${p.dis} row="${p.why}" -> modals ${await T.modals()}`);
};
await T.click('队伍', { any: true });
await T.shot('12_team');
await useItem(3,'唤醒晶片'); console.log(await names());
await useItem(1,'修复喷雾'); await useItem(1,'修复凝胶'); await useItem(1,'全效修复舱');  console.log(await names());
await T.ev(()=>{G.S.team[2].status='burn'; G.S.team[2].moves[0].pp=3; G.hud.refresh();});
await T.shot('12b'); 
await useItem(2,'净化剂'); await useItem(2,'能量电池'); console.log(await names());
await useItem(0,'性格重塑针'); console.log(await names());
await useItem(4,'特训笔记'); await T.shot('13_notes'); await P('notes picker'); await T.audit('notes'); 
await T.click('体力'); console.log(await names()); await T.shot('13b_notes_after'); await P('after notes click'); 
console.log('modals', await T.modals());
await T.close();
