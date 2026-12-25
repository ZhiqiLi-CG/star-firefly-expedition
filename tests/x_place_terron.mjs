// Plays 「第十三碗」 to the end and one more round of 挑盐石. usage: node tests/x_place_terron.mjs
import { open } from './x_place_lib.mjs';
const P = await open('terron', 4), { ok, wait, ev } = P;
// three against three, then one against one: two weighings always find the hollow stone
const at = (i) => [96 + i * 66, 274], put = async (i, pan) => { for (let k = 0; k < pan; k++) { const q = await ev((i) => { const r = G.placeKit.run, s = r.st[i]; if (!s.p) return null; const l = r.st.filter((v) => v.p === s.p), k = l.indexOf(s), n = Math.min(5, l.length); return [(s.p === 1 ? 250 : 470) + (k - (n - 1) / 2) * 30, 174 + (s.p === 1 ? -1 : 1) * r.tilt * 34]; }, i); await P.clickBoard(...(q || at(i))); await wait(60); } };
const sift = async (wrong, again) => { await P.press(again ? '再来一次' : '开始');
  const weigh = async (a, b) => { for (const i of a) await put(i, 1); for (const i of b) await put(i, 2); ok(await ev(([a, b]) => G.placeKit.run.st.every((s, i) => s.p === (a.includes(i) ? 1 : b.includes(i) ? 2 : 0)), [a, b]), `pans hold ${a.map((i) => i + 1)} and ${b.map((i) => i + 1)}`); await P.press('称一称'); await wait(500); await P.shot('board_live'); return ev(() => G.placeKit.run.goal); };
  const clear = async (a, b) => { for (const i of b) await put(i, 1); for (const i of a) await put(i, 2); };
  const g = await weigh([0, 1, 2], [3, 4, 5]), T = g === 0 ? [6, 7, 8] : g < 0 ? [3, 4, 5] : [0, 1, 2]; await wait(800); await clear([0, 1, 2], [3, 4, 5]); const h = await weigh([T[0]], [T[1]]), i = h === 0 ? T[2] : h < 0 ? T[1] : T[0]; await wait(800); await clear([T[0]], [T[1]]);
  await P.press('敲开一块'); await P.clickBoard(...at(wrong ? (i + 1) % 9 : i)); await wait(1400); const r = await P.run(); ok(r && r.over, `round ends: ${r && r.msg} ${r && r.got}`); await P.shot('board_end'); return r; };
await P.go('terron_1', '1'); await P.tap('t_cook'); await P.talk(); await P.at(1, 'accepted');
await P.go('terron_2', '2'); await P.tap('t_bowls'); await P.talk(); await P.at(2, 'row of bowls'); await P.go('terron_1'); await P.tap('t_cook'); await P.talk(); await P.at(3, 'the knot');
await P.go('terron_2'); await P.tap('t_bowls'); await P.talk(); await P.at(4, 'who it was'); await P.go('terron_1', '3'); await P.tap('t_pile'); await P.board('board'); await sift(true); ok((await P.step()) === 4, 'a wrong stone does not pass'); await sift(false, true); await P.close(); await P.talk(); await P.at(5, 'salt stone');
await P.go('terron_3', '4'); await P.tap('t_table'); await P.talk(); await P.at(6, 'table set'); await P.done('end', 'pl_stonesoup', 3); await P.go('terron_3', '5'); await P.tap('t_table'); await P.talk(); await P.go('terron_2', '6'); await P.tap('t_bowls'); await P.talk();
await P.go('terron_1'); await P.tap('t_cook'); await P.talk(); await P.tap('t_pile'); await sift(false); await P.close(); await P.free('after the activity');
await P.end();
