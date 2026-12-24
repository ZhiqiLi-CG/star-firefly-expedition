// Guardian young hand-over: it is a dialogue; with a panel open, toasts dock below the panel title.
import { launch, PREP } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
await T.ev(() => { G.S.flags.boss_verda = 1; });
await T.page.waitForTimeout(2500);
console.log('scene', await T.ev(() => G.sceneName), 'young', await T.ev(() => !!G.S.flags.young_verda),
  'dialog', await T.ev(() => (document.querySelector('.ui-dialog') || {}).innerText || null), 'toasts', await T.ev(() => document.querySelectorAll('.ui-toast').length));
await T.shot('young_dialog');
await T.page.keyboard.press('Space'); await T.page.waitForTimeout(300); await T.page.keyboard.press('Space'); await T.page.waitForTimeout(500);
console.log('dialog closed', await T.ev(() => !document.querySelector('.ui-dialog')));
await T.ev(() => { G.ui.toast('测试提示：这是一条提示', 5000); G.panels.team(); });
await T.page.waitForTimeout(500);
console.log(await T.ev(() => { const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; };
  return JSON.stringify({ head: r('.ui-modal-head'), modal: r('.ui-modal'), toast: r('.ui-toast') }); }));
await T.shot('young_toast_panel');
console.log('errs', T.errs); await T.close();
