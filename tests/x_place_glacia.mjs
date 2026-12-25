// Plays 「第七户」 to the end and one more round of 守影. usage: node tests/x_place_glacia.mjs
import { open } from './x_place_lib.mjs';
const P = await open('glacia', 5), { ok, wait, ev } = P;
const fish = async (lag) => { await P.press('开始'); const b = await ev(() => { const r = document.querySelector('#ui .ui-modal canvas').getBoundingClientRect(); return [r.x, r.y]; });
  for (let i = 0; i < 1500; i++) { const q = await ev(() => { const r = G.placeKit.run; if (!r || r.over) return null; const f = r.fish, a = r.t * f.v + f.p; return { x: 360 + 250 * Math.sin(a) * Math.cos(a * 0.37 + f.p), y: 172 + 92 * Math.sin(a * 1.31 + f.p * 2) }; }); if (!q) break; await P.T.page.mouse.move(b[0] + q.x, b[1] + q.y); await wait(lag); if (i === 30) await P.shot('board_live'); }
  const r = await P.run(); ok(r && r.over, `round ends: ${r && r.msg} ${r && r.got}`); await P.shot('board_end'); };
await P.go('glacia_1', '1'); await P.tap('g_her'); await P.talk(); await P.at(1, 'accepted');
await P.go('glacia_2', '2'); for (const i of [0, 1, 2]) { await P.tap('g_hearth' + i); await P.talk(); } await P.at(2, 'three hearths');
await P.go('glacia_3', '3'); await P.tap('g_back'); await P.talk(); await P.at(3, 'pillars');
await P.go('glacia_1'); await P.tap('g_her'); await P.talk(); await P.at(4, 'told her'); await P.go('glacia_1', '4'); await P.tap('g_hole'); await P.board('board'); await fish(60); await P.close(); await P.talk(); await P.at(5, 'fish caught');
await P.go('glacia_2', '5'); await P.tap('g_hearth2'); await P.talk(); await P.at(6, 'hearth lit'); await P.done('end', 'pl_fishsoup', 3); await P.go('glacia_2', '6'); await P.tap('g_hearth2'); await P.talk();
await P.go('glacia_1'); await P.tap('g_hole'); await fish(150); await P.close(); await P.free('after the activity');
await P.end();
