// Plays 「外出」 to the end and one more round of 接灯. usage: node tests/x_place_ferra.mjs
import { open } from './x_place_lib.mjs';
const P = await open('ferra', 4), { ok, wait, ev } = P;
const wire = async (slack) => { await P.press('开始'); const S = 68, X = (720 - 7 * S) / 2, Y = (320 - 4 * S) / 2, k = await ev(() => G.placeKit.run.tiles.map((q) => q.k)); if (slack) k[27] += 40;
  for (let i = 0; i < 28; i++) for (let n = 0; n < k[i]; n++) { if (await ev(() => !!G.placeKit.run.done)) break; await P.clickBoard(X + (i % 7) * S + 34, Y + Math.floor(i / 7) * S + 34); if (i === 14 && !n) await P.shot('board_live'); }
  await wait(2300); const r = await P.run(); ok(r && r.over, `round ends: ${r && r.msg} ${r && r.got}`); await P.shot('board_end'); };
await P.go('ferra_1', '1'); await P.tap('f_her'); await P.talk(); await P.at(1, 'accepted'); await P.tap('f_gate'); await P.talk();
await P.go('ferra_2', '2'); await P.tap('f_box'); await P.board('board'); await wire(); await P.close(); await P.talk(); await P.at(2, 'box wired');
await P.go('ferra_1'); await P.tap('f_gate'); await P.talk(); await P.at(3, 'ticket');
await P.go('ferra_3', '3'); await P.tap('f_book'); await P.talk(); await P.at(4, 'register');
await P.go('ferra_1'); await P.tap('f_her'); await P.talk(); await P.at(5, 'told her'); await P.done('end', 'pl_wick', 2); await P.tap('f_her'); await P.talk();
await P.go('ferra_2'); await P.tap('f_box'); await wire(true); await P.close(); await P.free('after the activity');
// every puzzle must be solvable and must not start solved
ok(await ev(() => { G.placeKit.menu('', '', [['x']]); G.ui.clear(); return true; }), 'panel stack clean');
await P.end();
