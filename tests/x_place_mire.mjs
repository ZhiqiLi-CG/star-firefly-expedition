// Plays 「走丢的房子」 to the end and one round of 送汤. usage: node tests/x_place_mire.mjs
import { open } from './x_place_lib.mjs';
const P = await open('mire', 3), { ok, wait, ev } = P;
// what a careful player does: walk, and stand still whenever the pot sways too much, then walk on
// a spot next to the pilot with nothing clickable on it
const still = (q) => ev((q) => { const w = G.worldState(), W = G.scenes.world; for (const [dx, dy] of [[0, 6], [8, 14], [-8, 14], [14, 2], [-14, 2], [0, 24], [24, 10], [-24, 10], [0, -14]]) { W.pointer('move', q.x + dx, q.y + dy); if (!w.hover && q.y + dy < 575) return [q.x + dx, q.y + dy]; } return [q.x, q.y + 6]; }, q);
const carry = async (x, y, arrived) => { let moving = false;
  for (let i = 0; i < 700; i++) { if (await ev(arrived)) return true;
    const q = await ev(() => { const w = G.worldState(), r = G.placeMire(); return w && r ? { sway: r.sway, x: w.player.x, y: w.player.y, path: w.path.length } : null; }); if (!q) return ev(arrived);
    if (q.sway > 0.6) { await P.T.page.mouse.click(...(await still(q))); moving = false; await wait(420); } else if (!moving || !q.path) { await P.T.page.mouse.click(x, y); moving = true; } await wait(60); }
  return false; };
await P.go('mire_1', '1'); await P.tap('m_her'); await P.talk(); await P.at(1, 'accepted');
await P.go('mire_2', '2'); for (const i of [0, 1, 2]) { await P.tap('m_print' + i); await P.talk(); } await P.at(2, 'three rows of prints');
await P.go('mire_3', '3'); await P.tap('m_house'); await P.talk(); await P.at(3, 'the house');
await P.go('mire_1'); await P.tap('m_her'); await P.talk(); await P.at(4, 'told her'); ok(await ev(() => !!G.placeMire()), 'soup in hand'); await P.free('soup in hand');
// spilling and running out: walk without a stop
await ev(() => { G.placeMire().soup = 0.15; G.placeMire().sway = 0.99; }); await P.T.page.mouse.click(300, 450); await wait(500); ok(!(await ev(() => G.placeMire())), 'an empty pot ends the walk'); await P.tap('m_her'); await P.press('端汤出发');
ok(await carry(884, 360, () => G.worldState().area.id === 'mire_2'), 'soup reaches the grove'); await P.shot('carry'); ok(await carry(886, 470, () => G.worldState().area.id === 'mire_3'), 'soup reaches the pool');
console.log('  soup and heat: ' + JSON.stringify(await ev(() => { const r = G.placeMire(); return r && [r.soup.toFixed(2), r.heat.toFixed(2)]; })));
ok(await carry(884, 340, () => G.ui.isBlocking()), 'at the house'); await P.talk(); await P.at(5, 'the house follows');
await P.go('mire_1', '4'); await P.tap('m_her'); await P.talk(); await P.at(6, 'home'); await P.done('end', 'pl_liaosoup', 3); await P.tap('m_home'); await P.talk();
await P.tap('m_her'); await P.press('帮忙送汤'); ok(await carry(884, 360, () => G.worldState().area.id === 'mire_2'), 'round: into the grove'); await P.covered('stumps'); await P.shot('stops');
for (const [i, x, y] of [[2, 524, 390], [0, 694, 450], [1, 660, 520]]) ok(await carry(x, y, new Function(`const r = G.placeMire(); return !r || !!r.done[${i}];`)), `stump ${i} served`);
await wait(200); console.log('  ' + (await P.talk()).trim().replace(/\n/g, ' | ')); ok(await ev(() => !G.placeMire() && G.placeKit.left('mire') === 2), 'round paid'); await P.free('after the round');
await P.go('mire_1'); await P.tap('m_her'); await P.press('帮忙送汤'); await ev(() => G.go('ship', { room: 'bridge' })); await wait(300); ok(!(await ev(() => G.placeMire())), 'leaving the planet ends the round');
await P.end();
