import { launch, PREP, inv } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
const P = async (label, n = 1100) => console.log(`--- ${label}\n`, (await T.txt()).replace(/\n+/g, ' | ').slice(0, n));
const more = async (n) => { await T.click('更多玩法', { any: true }); await T.click(n); };
await more('指南'); await T.click('属性克制');
const txtTail = async () => (await T.txt()).split('\n').filter((l) => /系攻击/.test(l)).join('|');
const clickCalc = async (rowIdx, name) => {
  const p = await T.ev(({ rowIdx, name }) => {
    const calc = document.querySelector('.guide-calc'); const rows = [...calc.querySelectorAll('.row')];
    const b = [...rows[rowIdx].querySelectorAll('button')].find((b) => b.innerText.trim() === name); b.scrollIntoView({ block: 'center' });
    const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }, { rowIdx, name });
  await T.clickXY(p.x, p.y);
};
await clickCalc(0, '焰'); console.log('atk flame:', await txtTail());
await clickCalc(1, '苔'); console.log('+苔:', await txtTail());
await clickCalc(1, '风'); console.log('+风:', await txtTail());
await clickCalc(1, '岩'); console.log('3rd pick:', await txtTail());
await T.shot('98_calc');
await clickCalc(1, '苔'); console.log('untoggle:', await txtTail());
await T.click('异常与能力');
const sels = await T.page.$$('#ui .ui-back:last-of-type select');
console.log('selects', sels.length);
const out = async () => (await T.txt()).split('\n').filter((l) => /%|概率|成功|捕/.test(l)).slice(-4).join('|');
await T.ev(() => { document.querySelectorAll('#ui select')[0].scrollIntoView({ block: 'center' }); });
await T.shot('98b_catchcalc'); console.log(await out());
await sels[0].selectOption({ index: 8 }); console.log(await out());
await sels[1].selectOption('capsule3'); console.log(await out());
await sels[2].selectOption({ index: 3 }); console.log(await out());
const inp = await T.page.$('#ui .ui-back:last-of-type input');
for (const v of ['0', '9999', 'abc', '-5', '50']) { await inp.click({ clickCount: 3 }); await T.page.keyboard.type(v); await T.page.waitForTimeout(100); console.log('hp', v, '->', await inp.inputValue(), '|', await out()); }
await T.shot('98c_catchcalc2');
console.log((await T.txt()).split('\n').slice(-14).join('|'));
console.log(T.errs); await T.close();
