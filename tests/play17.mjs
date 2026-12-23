import { launch, PREP, inv } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
chk('L3');
let ne=0; const chk=(t)=>{ if(T.errs.length>ne){ console.log('  ERR@'+t, T.errs.slice(ne).map(e=>String(e).slice(0,300)).join(' || ')); ne=T.errs.length; } };
const P = async (label, n=1500) => console.log(`--- ${label}\n`, (await T.txt()).replace(/\n+/g, ' | ').slice(0, n));
const more = async (n) => { await T.click('更多玩法', { any: true }); await T.click(n); };
const toast = () => T.ev(()=>[...document.querySelectorAll('#ui [class*=toast]')].map(e=>e.innerText).slice(-2).join('|'));
const snap = () => T.ev(()=>JSON.stringify({n:G.S.name,c:G.S.coins,t:G.S.team.map(m=>m.uid).join(),b:G.S.box.length,bag:Object.keys(G.S.bag).length, sc:G.sceneName}));
await more('设置'); await T.shot('b0_settings'); await P('settings', 700); await T.audit('settings');
// rename
const nameIn = await T.page.$('#settings-name'); await nameIn.scrollIntoViewIfNeeded();
await nameIn.click({clickCount:3}); await T.page.keyboard.type('星河巡航员小明同学'); await T.click('确定'); console.log('rename long', await snap(), await toast());
chk('L13');
await nameIn.click({clickCount:3}); await T.page.keyboard.press('Backspace'); await T.click('确定'); console.log('rename empty', await snap(), await toast());
chk('L15');
await nameIn.click({clickCount:3}); await T.page.keyboard.type('  Alice  '); await T.click('确定'); console.log('rename spaces', await snap(), await T.ev(()=>document.querySelector('.sf-hud-name, #hud')?.innerText.slice(0,20)));
chk('L17');
await nameIn.click({clickCount:3}); await T.page.keyboard.type('阿星'); await T.click('确定');
chk('L19');
// export
await T.click('生成存档文本'); const exp = await T.ev(()=>document.getElementById('settings-export').value); console.log('export len', exp.length, exp.slice(0,30));
chk('L22');
await T.click('复制'); console.log('copy', await toast());
chk('L24');
// alter state then import
const before = await snap(); console.log('before', before);
await T.ev(()=>{ G.S.coins = 7; G.S.team.pop(); G.S.name='X'; });
chk('L28');
console.log('altered', await snap());
const imp = await T.page.$('#settings-import'); await imp.scrollIntoViewIfNeeded(); await imp.click();
await T.page.keyboard.insertText('this is not a save'); await T.click('导入存档'); console.log('bad import', await toast(), await snap());
chk('L32');
await imp.click({clickCount:3}); await T.page.keyboard.press('Backspace'); await T.click('导入存档'); console.log('empty import', await toast());
chk('L34');
await imp.click(); await T.page.keyboard.insertText(JSON.stringify({v:1,team:[],box:[],coins:1,name:'q',bag:[]})); await T.click('导入存档'); console.log('bad bag', await toast());
chk('L36');
await imp.click({clickCount:3}); await T.page.keyboard.insertText(exp); await T.click('导入存档'); await P('confirm', 300); await T.shot('b1_import_confirm');
chk('L38');
await T.click('取消'); console.log('after cancel', await snap());
chk('L40');
await T.click('导入存档'); await T.click('确定'); await T.page.waitForTimeout(500); console.log('after import', await snap(), await toast(), 'modals', await T.modals());
chk('L42');
await T.shot('b2_imported');
chk('L44');
// reset flow
await more('设置'); await T.click('重新开始', {exact:true}); await P('reset1', 300); await T.shot('b3_reset1'); await T.click('确定'); await P('reset2', 300); await T.shot('b3b_reset2'); await T.click('取消'); console.log('after cancel2', await snap(), await T.modals());
await T.esc(); await T.esc();
chk('L48');
// survive reload
await T.reload(); console.log('reload', await T.ev(()=>G.sceneName), await T.ev(()=>JSON.stringify({n:G.S.name,c:G.S.coins})));
chk('L51');
await inv(T,'settings'); console.log(T.errs); await T.close();
chk('L53');
