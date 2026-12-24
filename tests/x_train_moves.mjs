// Move reconfiguration in the training cabin, by real clicks: the list scrolls to its end, the save button is always in view,
// a saved choice survives a reload, and the earlier moves can be put back.
import { launch } from './play_lib.mjs';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), 'shots/train');
const T = await launch(); let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
await T.boot(() => { G.S.started = true; G.S.flags.ship_intro = 1; G.S.team.length = 0; G.S.coins = 99999; G.addMon(G.makeMon('moss_4x', 60)); G.addMon(G.makeMon('tide_1c', 50)); G.save(); });
await T.reload(); await T.ev(() => G.go('ship', { room: 'bridge' })); await T.page.waitForTimeout(600);
await T.ev(() => G.extras.find((x) => x.id === 'train').open()); await T.page.waitForTimeout(500);
for (let i = 0; i < 10 && (await T.ev(() => !!document.querySelector('.ui-dialog-wrap'))); i++) { await T.page.keyboard.press('Space'); await T.page.waitForTimeout(150); }
await T.page.locator('.tab', { hasText: '技能重配' }).click(); await T.page.waitForTimeout(300);
const before = await T.ev(() => G.S.team[0].moves.map((m) => m.id));
const info = () => T.ev(() => { const box = document.querySelector('.train-mvbox'), btn = [...document.querySelectorAll('#ui button')].find((b) => /保存配置/.test(b.textContent)); const r = btn.getBoundingClientRect(), last = box.lastElementChild.getBoundingClientRect(), br = box.getBoundingClientRect(); return { n: box.children.length, scrollable: box.scrollHeight > box.clientHeight, top: box.scrollTop, max: box.scrollHeight - box.clientHeight, btnIn: r.top >= 0 && r.bottom <= 600 && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === btn, lastIn: last.bottom <= br.bottom + 1 && last.bottom <= 600, disabled: btn.disabled }; });
let s = await info(); console.log('moves offered', s.n, 'current', before.join(','));
ok(s.btnIn, 'save button is in view before scrolling'); await T.page.screenshot({ path: path.join(out, '1_open.png') });
const bx = await T.ev(() => { const r = document.querySelector('.train-mvbox').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
await T.page.mouse.move(bx[0], bx[1]); for (let i = 0; i < 30; i++) { await T.page.mouse.wheel(0, 200); await T.page.waitForTimeout(30); }
s = await info(); ok(!s.scrollable || Math.abs(s.top - s.max) < 2, `list scrolls to its end (${s.top}/${s.max})`); ok(s.lastIn, 'last move is fully visible at the end'); ok(s.btnIn, 'save button still in view after scrolling');
await T.page.screenshot({ path: path.join(out, '2_bottom.png') });
// drop the first current move, take the last one in the list that is not current
const cards = T.page.locator('.train-mvbox .train-mv');
const idx = await T.ev(() => { const c = [...document.querySelectorAll('.train-mvbox .train-mv')]; return { on: c.findIndex((e) => e.classList.contains('sel')), off: c.length - 1 - [...c].reverse().findIndex((e) => !e.classList.contains('sel')) }; });
await cards.nth(idx.off).scrollIntoViewIfNeeded(); const topBefore = (await info()).top;
await cards.nth(idx.on).scrollIntoViewIfNeeded(); await cards.nth(idx.on).click(); await T.page.waitForTimeout(200);
await cards.nth(idx.off).scrollIntoViewIfNeeded(); const keep = (await info()).top; await cards.nth(idx.off).click(); await T.page.waitForTimeout(250);
s = await info(); ok(Math.abs(s.top - keep) < 3, `list keeps its place after a click (${keep} -> ${s.top})`); ok(!s.disabled, 'save button is enabled after a change');
await T.page.screenshot({ path: path.join(out, '3_changed.png') });
await T.page.locator('#ui button', { hasText: '保存配置' }).click(); await T.page.waitForTimeout(400);
const after = await T.ev(() => G.S.team[0].moves.map((m) => m.id)); ok(after.join() !== before.join(), 'moves changed after saving: ' + after.join(','));
await T.reload(); const kept = await T.ev(() => G.S.team[0].moves.map((m) => m.id)); ok(kept.join() === after.join(), 'moves kept after reloading the page');
// put the earlier moves back
await T.ev(() => G.go('ship', { room: 'bridge' })); await T.page.waitForTimeout(600); await T.ev(() => G.extras.find((x) => x.id === 'train').open()); await T.page.waitForTimeout(500);
await T.page.locator('.tab', { hasText: '技能重配' }).click(); await T.page.waitForTimeout(300);
const offered = await T.ev(() => [...document.querySelectorAll('.train-mvbox .train-mv')].length);
const names = await T.ev((ids) => ids.map((id) => G.MOVES[id].name), before);
ok((await T.ev((ns) => ns.every((n) => [...document.querySelectorAll('.train-mvbox .train-mv')].some((e) => e.textContent.includes(n))), names)), 'every earlier move is offered again (' + offered + ' offered)');
for (const want of [false, true]) for (let k = 0; k < 8; k++) { const i = await T.ev(({ ns, want }) => [...document.querySelectorAll('.train-mvbox .train-mv')].findIndex((e) => { const isOld = ns.some((n) => e.textContent.includes(n + '  ')), on = e.classList.contains('sel'); return want ? isOld && !on : !isOld && on; }), { ns: names, want }); if (i < 0) break; await cards.nth(i).scrollIntoViewIfNeeded(); await cards.nth(i).click(); await T.page.waitForTimeout(200); }
await T.page.screenshot({ path: path.join(out, '4_back.png') });
await T.page.locator('#ui button', { hasText: '保存配置' }).click(); await T.page.waitForTimeout(400); await T.reload();
const back = await T.ev(() => G.S.team[0].moves.map((m) => m.id)); ok(back.slice().sort().join() === before.slice().sort().join(), 'earlier moves are back after saving and reloading: ' + back.join(','));
console.log('page errors:', T.errs.length ? T.errs.join(' | ') : 'none'); console.log(bad ? `FAILED ${bad}` : 'ALL OK');
await T.b.close(); T.srv.close(); process.exit(bad ? 1 : 0);
