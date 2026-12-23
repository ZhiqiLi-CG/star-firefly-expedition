import { launch, PREP } from './play_lib.mjs';
const T = await launch();
await T.boot(PREP);
await T.shot('00_bridge');
console.log(await T.ev(() => document.getElementById('ui').innerText.slice(0, 300)));
console.log(T.errs);
await T.close();
