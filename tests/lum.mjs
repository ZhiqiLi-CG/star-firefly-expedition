// Luminous variant check: a luminous wild creature next to the normal colours, in a real battle screen.
import { launch, PREP } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
await T.ev(() => { G.startBattle({ kind: 'wild', foes: [G.makeWild('flame_1b', 12, { lum: true })], canCatch: true, canRun: true }); });
await T.page.waitForTimeout(3500);
console.log('foe', await T.ev(() => JSON.stringify(G.Battle && G.sceneName)), await T.ev(() => document.querySelector('#ui').innerText.replace(/\s+/g, ' ').slice(0, 120)));
await T.shot('lum_battle');
console.log('errs', T.errs); await T.close();
