// Plays 「咸露水」 to the end and one round of 接露. usage: node tests/x_place_verda.mjs
import { open } from './x_place_lib.mjs';
const P = await open('verda', 0), { ok, wait, ev } = P;
const dew = async () => { await P.press('开始'); for (let i = 0; i < 900; i++) { const q = await ev(() => { const r = G.placeKit.run; if (!r || r.over) return null; const i = r.drops.findIndex((d) => d && d.k >= 0.8); return { i }; }); if (!q) break; if (q.i >= 0) await P.clickBoard(104 + q.i * 128, 130 + (q.i % 2) * 34); await wait(30); if (i === 60) await P.shot('board_live'); } const r = await P.run(); ok(r && r.over, `round ends: ${r && r.msg} ${r && r.got}`); await P.shot('board_end'); };
await P.go('verda_1', '1'); await P.tap('v_her'); await P.talk(); await P.at(1, 'accepted'); await P.board('board'); await dew(); await P.close(); await P.talk(); await P.at(2, 'dew caught'); await P.free('after the dew');
await P.go('verda_2', '2'); await P.tap('v_bowl'); await P.talk(); await P.at(3, 'bowl of leaves');
await P.go('verda_3', '3'); await P.tap('v_pool'); await P.talk(); await P.at(4, 'old footprint');
await P.go('verda_1'); await P.tap('v_her'); await P.talk(); await P.at(5, 'told her'); await P.done('end', 'pl_dewtea', 3);
await P.tap('v_her'); await P.press('接露'); await P.board('again'); await dew(); await P.close(); await P.free('after the activity');
await P.end();
