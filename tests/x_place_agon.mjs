// Plays 「四十九次」 to the end (with its bout) and one more round of 站桩. usage: node tests/x_place_agon.mjs
import { open, fightOut } from './x_place_lib.mjs';
const P = await open('agon', 6), { ok, wait, ev } = P;
const stand = async (keys) => { await P.press('开始'); const b = await ev(() => { const r = document.querySelector('#ui .ui-modal canvas').getBoundingClientRect(); return [r.x, r.y]; }), M = P.T.page.mouse, K = P.T.page.keyboard; let dir = 0;
  const hold = async (d) => { if (d === dir) return; if (keys) { if (dir) await K.up(dir < 0 ? 'ArrowLeft' : 'ArrowRight'); if (d) await K.down(d < 0 ? 'ArrowLeft' : 'ArrowRight'); } else { if (dir) await M.up(); if (d) { await M.move(b[0] + 360 + d * 200, b[1] + 160); await M.down(); } } dir = d; };
  for (let i = 0; i < 2500; i++) { const q = await ev(() => { const r = G.placeKit.run; return !r || r.over ? null : r.a + r.v * 0.4; }); if (q == null) break; await hold(q > 0.06 ? -1 : q < -0.06 ? 1 : 0); await wait(30); if (i === 60) await P.shot('board_live'); }
  await hold(0); const r = await P.run(); ok(r && r.over, `round ends (${keys ? 'keys' : 'pointer'}): ${r && r.msg} ${r && r.got}`); await P.shot('board_end'); return r; };
await P.go('agon_1', '1'); await P.tap('a_him'); await P.press('过两招'); await wait(400); ok(await ev(() => G.sceneName === 'battle'), 'bout starts'); ok((await fightOut(P.T, 200, 'agon')) >= 0, 'bout ends'); await wait(400); await P.talk(); await P.at(1, 'bout won');
await P.go('agon_2', '2'); await P.tap('a_pal'); await P.talk(); await P.at(2, 'partner found');
await P.go('agon_1'); await P.tap('a_him'); await P.talk(); await P.at(3, 'the truth'); await P.go('agon_1', '3'); await P.tap('a_him'); await P.press('站桩'); await P.board('board'); await stand(false); await P.close(); await P.talk(); await P.at(4, 'stood on the post');
await P.go('agon_3', '4'); await P.tap('a_ring'); await P.talk(); await P.at(5, 'the fiftieth time'); await P.done('end', 'pl_spring', 3); await P.go('agon_3', '5'); await P.tap('a_spring'); await P.talk();
await P.go('agon_1', '6'); await P.tap('a_him'); await P.talk(); await P.tap('a_post'); await stand(true); await P.close(); await P.free('after the activity');
await P.end();
