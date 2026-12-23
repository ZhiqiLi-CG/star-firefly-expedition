import { launch, PREP, inv } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
const P = async (label) => console.log(`--- ${label}\n`, (await T.txt()).replace(/\n+/g, ' | ').slice(0, 600));
await T.click('队伍', { any: true });
await T.click('设为首发', { nth: 1 }); await P('after lead nth1');
console.log(await T.ev(() => G.S.team.map(m => G.monName(m)).join(',')));
await T.click('上移', { nth: 3 });
console.log(await T.ev(() => G.S.team.map(m => G.monName(m)).join(',')));
await T.click('详情', { nth: 0 }); await T.shot('11_detail'); await P('detail'); await T.audit('detail');
console.log(await T.ev(() => [...document.querySelectorAll('#ui input')].map(i => i.outerHTML)));
await T.ev(() => {}); 
// rename
const nick = async (t) => { const inp = await T.page.$('#ui input'); await inp.click({ clickCount: 3 }); if (t) await T.page.keyboard.type(t); else await T.page.keyboard.press('Backspace'); await T.click('保存'); return T.ev(() => G.S.team.map(m => m.nick).join('|')); };
console.log(await nick('小星星萤火虫'));
console.log(await nick('超级无敌霹雳旋风大魔王星灵一号二号三号'));
console.log(await nick('<b>x</b>&"'));
{ const inp = await T.page.$('#ui input'); await inp.click({ clickCount: 3 }); await T.page.keyboard.type('回车名'); await T.page.keyboard.press('Enter'); await T.page.waitForTimeout(200); console.log('enter:', await T.ev(() => G.S.team.map(m => m.nick).join('|'))); }
console.log(await nick(''));
await T.shot('11b_after_rename'); 
console.log('modals', await T.modals()); await T.esc(); console.log('modals after esc', await T.modals());
await T.shot('11c_team_after'); await T.audit('team-after');
await inv(T,'team');
console.log(T.errs); await T.close();
