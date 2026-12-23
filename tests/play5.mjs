import { launch, PREP, inv } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
const P = async (label, n=900) => console.log(`--- ${label}\n`, (await T.txt()).replace(/\n+/g, ' | ').slice(0, n));
await T.click('图鉴', { any: true }); await T.shot('30_codex'); await P('codex', 500); await T.audit('codex');
for (const f of ['焰系','星系','全部']) { await T.click(f); await T.shot('30_codex_'+f); }
await T.click('焰系'); 
// click entries: info of seen-uncaught, unseen, caught
const cards = await T.ev(() => [...document.querySelectorAll('#ui .ui-back:last-of-type [title]')].filter(e=>e.offsetWidth).map(e=>e.title).slice(0,12));
console.log(cards);
await T.click('全部');
const click_title = async (t) => { const p = await T.ev((t) => { const e=[...document.querySelectorAll('#ui .ui-back:last-of-type [title]')].find(e=>e.title===t&&e.offsetWidth); if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; }, t); if(!p){console.log('no card',t);return;} await T.clickXY(p.x,p.y,300); };
await click_title('尚未遇见'); console.log('unseen modals', await T.modals());
await click_title('炭团蟹'); await T.shot('31_codex_caught'); await P('caught entry', 900); await T.audit('codex-entry');
await T.esc();
// seen-not-caught
const nm = await T.ev(() => G.SPECIES.moss_2c.name); await click_title(nm); await T.shot('31b_codex_seen'); await P('seen entry', 900); await T.audit('codex-seen');
// click evolution chain inside entry?
console.log('modals', await T.modals());
await T.esc(); await T.esc();
console.log('modals', await T.modals());
console.log(T.errs); await T.close();
