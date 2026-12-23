import { launch, PREP, inv, gotoRoom } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
const P = async (label, n=900) => console.log(`--- ${label}\n`, (await T.txt()).replace(/\n+/g, ' | ').slice(0, n));
const tm = () => T.ev(() => 'team ' + G.S.team.map(m=>m.uid+G.monName(m)+(m.hp>0?'':'(x)')).join(',') + ' | box ' + G.S.box.map(m=>m.uid+G.monName(m)+(m.hp>0?'':'(x)')).join(','));
await gotoRoom(T, '研究室', 360, 432);
console.log('modals', await T.modals()); await T.shot('40_box'); await P('box', 800); await T.audit('box');
console.log(await tm());
await T.rowBtn('雷穹鹿王','⇄ 交换'); await T.click('雷针仔'); console.log('swap with fainted', await tm()); 
await T.shot('40b_swap');
// deposit sequence: deposit all but see last-able rule
for (let k=0;k<7;k++) { const r = await T.rowBtn('Lv','存入 →'); await T.page.waitForTimeout(100); }
console.log('after deposits', await tm());
await P('after deposits', 500); await T.shot('40c_lastone');
// make remaining team = 1 fainted + able? set state: team of [fainted, able]
await inv(T,'box');
// withdraw all
for (let k=0;k<8;k++) await T.rowBtn('Lv','← 加入');
console.log('after withdraw', await tm());
// detail from box
await T.rowBtn('Lv','详情'); await P('box detail', 150); await T.esc();
await T.esc(); console.log('closed', await T.modals());
// reopen shows persisted
await gotoRoom(T,'研究室',360,432); console.log(await tm());
await inv(T,'box');
console.log(T.errs); await T.close();
