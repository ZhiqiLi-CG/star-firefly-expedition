// 分光台 / 光卵 (js/x_hatch.js).  nice node tests/x_hatch.mjs   → rules, all 14 traits, then the whole loop with real clicks; shots in tests/shots/hatch/
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..'), shots = path.join(here, 'shots/hatch'); fs.mkdirSync(shots, { recursive: true });
const require = createRequire(import.meta.url);
const { chromium } = (() => { for (const c of [path.join(here, 'node_modules/playwright-core'), path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'), 'playwright-core']) { try { return require(c); } catch (e) { /* next */ } } throw new Error('playwright-core not found'); })();
function findChrome() { if (process.env.CHROME_PATH) return process.env.CHROME_PATH; const base = path.join(os.homedir(), '.cache', 'ms-playwright'); if (!fs.existsSync(base)) return undefined; const walk = (d, n) => { if (n > 3) return null; for (const x of fs.readdirSync(d)) { const f = path.join(d, x), s = fs.statSync(f); if (s.isFile() && /^(headless_shell|chrome-headless-shell)$/.test(x)) return f; if (s.isDirectory()) { const r = walk(f, n + 1); if (r) return r; } } return null; }; for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) { const r = walk(path.join(base, d), 0); if (r) return r; } }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, p === '/' ? 'index.html' : p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/index.html`;
const browser = await chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] }), page = await (await browser.newContext({ viewport: { width: 960, height: 600 } })).newPage();
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + t); };
page.on('pageerror', (e) => ok(false, 'page error ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) ok(false, 'console ' + m.text().slice(0, 200)); });
await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
const ev = (f, a) => page.evaluate(f, a), wait = (ms) => page.waitForTimeout(ms), shot = (n) => page.screenshot({ path: path.join(shots, n + '.png') });
const click = async (text, scope = '#ui') => { const b = page.locator(`${scope} button, ${scope} .tab, ${scope} .card`).filter({ hasText: text }).last(); await b.click({ timeout: 4000 }); await wait(250); };
const talk = async () => { for (let i = 0; i < 40 && await page.locator('.ui-dialog').count(); i++) { await page.locator('.ui-dialog').click(); await wait(90); } };
const overflow = (sel) => ev((q) => [...document.querySelectorAll(q)].filter((e) => e.scrollWidth > e.clientWidth + 2).map((e) => e.className + ':' + e.textContent.slice(0, 30)), sel);

await page.goto(url); await page.waitForFunction(() => window.G && G.sceneName); await wait(500);

console.log('== rules');
const R = await ev(() => {
  const H = G.hatch, out = { traits: [], bad: [] }, save = G.save; G.save = () => true;
  const mk = (sp, lv, x) => { const m = G.makeMon(sp, lv); m.nat = 'n0'; m.iv = 15; m.hp = G.statsOf(m).hp; return Object.assign(m, x); };
  // every trait: the same battle with and without its hooks
  G.addMoves([{ id: 't_a', name: '试', el: 'star', cat: 'phys', pow: 60, acc: 0, pp: 40, pri: 0, desc: '', fx: [] }, { id: 't_b', name: '待', el: 'plain', cat: 'stat', pow: 0, acc: 0, pp: 40, pri: 0, desc: '', fx: [] }]);
  const run = (te, k, o, off) => {
    G.S = G.newState(); const me = mk('plain_1c', 40, { hx: { be: 'plain', te, k, st: 'spe', mv: 'c_tackle', a: ['甲', 'plain_1a'], b: ['乙', 'moss_1a'] } }), mv = (id) => ({ id, pp: 40 }); me.moves = [mv('t_a'), mv('t_b')];
    G.S.team = [me].concat([1, 2, 3, 4, 5].slice(0, o.bench || 0).map(() => mk('rock_1c', 40))); const foe = mk(o.foe || 'rock_1c', o.lv || 40); foe.moves = [mv(o.hit ? 't_a' : 't_b')]; foe.hp = G.statsOf(foe).hp;
    if (o.hp) me.hp = Math.ceil(G.statsOf(me).hp * o.hp); if (o.st) me.status = o.st; if (o.fst) foe.status = o.fst; if (o.back) { G.S.team = [G.S.team[1], me]; }
    const ext = G.battleExt, rnd = Math.random; if (off) G.battleExt = []; Math.random = () => 0.5; const b = G.Battle.create({ kind: 'trainer', foes: [foe] }), e = b.start().slice();
    for (const t of o.turns) { if (b.over) break; me.hp = Math.max(me.hp, 1); foe.hp = G.statsOf(foe).hp; e.push(...b.turn(t === 'S' ? { t: 'switch', i: 1 } : { t: 'move', i: t })); }
    G.battleExt = ext; Math.random = rnd; const hits = (s) => e.filter((x) => x.t === 'hit' && x.side === s).map((x) => x.amt); return { dealt: hits('f'), took: hits('p'), heal: e.filter((x) => x.t === 'hp' && x.side === 'p' && x.kind === 'heal').map((x) => x.amt), says: e.filter((x) => x.t === 'msg').map((x) => x.text) };
  };
  const C = { moss: { hp: 0.25, turns: [1, 1, 1] }, tide: { st: 'para', hit: 1, turns: [1] }, flame: { hp: 0.25, turns: [0] }, bolt: { turns: [0, 0, 0] }, rock: { hit: 1, turns: [1, 1] }, gale: { back: 1, bench: 1, turns: ['S', 0, 0] }, star: { lv: 50, hit: 1, turns: [1] }, plain: { turns: [0, 0, 0, 0] }, frost: { hit: 1, turns: [1] }, brawl: { hit: 1, turns: [1, 0] }, shade: { hit: 1, turns: [1], el: 'brawl' }, gear: { turns: [0, 0, 0] }, venom: { fst: 'poison', turns: [0] }, chime: { bench: 4, turns: [0] } };
  for (const te in C) { const o = C[te]; if (o.el) G.MOVES.t_a.el = o.el; const a = run(te, 1, o), z = run(te, 1, o, true), l = (x) => x[x.length - 1], inn = o.hit && !['brawl'].includes(te), q = te === 'moss' ? a.heal.length : (te === 'gale' ? a.dealt[0] / z.dealt[0] : inn ? l(a.took) / l(z.took) : l(a.dealt) / l(z.dealt)); if (o.el) G.MOVES.t_a.el = 'star';
    out.traits.push([te, H.trait('plain', te, 1).name, Math.round(q * 1000) / 1000, a.says.filter((t) => t.includes('路上')).length]); if (te === 'moss' ? q !== 2 : inn ? !(q < 0.985 && q > 0.9) : !(q > 1.01 && q < 1.1)) out.bad.push(te + ' ' + q); }
  const V = Object.keys(H.TRACE).flatMap((te) => [0, 1, 2].map((k) => H.trait('moss', te, k).v)); out.max = Math.max(...V); out.names = new Set(Object.keys(H.PLACE).flatMap((a) => Object.keys(H.PLACE).map((b) => H.trait(a, b, 1).name))).size;
  const kinds = [0, 0, 0]; Object.keys(H.PLACE).forEach((a) => Object.keys(H.PLACE).forEach((b) => kinds[H.kindOf(a, b)]++)); out.kinds = kinds;
  // who may stand
  G.S = G.newState(); out.unfit = Object.keys(G.SPECIES).filter((id) => H.unfit({ sp: id })).length; out.legend = Object.keys(G.SPECIES).filter((id) => (G.SPECIES[id].legend || G.SPECIES[id].young) && !H.unfit({ sp: id }));
  out.roots = Object.keys(G.SPECIES).filter((id) => { const r = H.rootOf(id); return Object.values(G.SPECIES).some((s) => s.evo && s.evo.to === r); });
  // broken and missing state
  for (const v of [undefined, null, 7, [], { eggs: 'x' }, { eggs: [null, { sp: 'nope' }], seen: 3 }]) { G.S.hatch = v; const s = H.state(); if (!Array.isArray(s.eggs) || s.eggs.length || typeof s.seen !== 'object') out.bad.push('state ' + JSON.stringify(v)); }
  const w = mk('moss_1a', 20, { hx: { te: 'zzz' } }); if (H.traitOf(w) || G.markOf(w) || H.source({ mon: w, mem: {} })) out.bad.push('broken hx'); G.statsOf(w);
  G.save = save; return out;
});
console.log('       ' + R.traits.map((t) => `${t[1]} ${t[0] === 'moss' ? t[2] + ' heals' : '×' + t[2]}`).join(' · '));
ok(!R.bad.length, `all 14 traits act and are mild${R.bad.length ? ': ' + R.bad.join(', ') : ''}`); ok(R.traits.every((t) => t[3] >= 1 && t[3] <= 2), 'each is told in battle, once per stay'); ok(R.max <= 9, `strongest trait value ${R.max}%`);
ok(R.names === 196, `${R.names} names; ordered pairs 同源/相安/相逐 = ${R.kinds}`); ok(!R.legend.length && !R.roots.length, `${R.unfit} species kept off the stand; the young is always a first form`);

console.log('== the loop, with clicks');
await ev(() => {
  G.resetSave(); const S = G.S; S.started = true; S.name = '测试员'; ['ship_intro', 'boss_verda', 'boss_marea', 'boss_pyra', 'young_verda', 'young_marea', 'young_pyra'].forEach((f) => { S.flags[f] = 1; });
  const mk = (sp, lv) => { const m = G.makeMon(sp, lv); m.iv = 16; m.hp = G.statsOf(m).hp; return m; }; S.team = [mk('flame_1b', 26), mk('tide_1b', 25), mk('moss_2b', 24), mk('rock_2a', 20)]; S.box = [mk('gale_1a', 18), G.makeMon('legend_bell', 40)];
  ['m_launch', 'm_firstwin', 'm_firstcatch', 'm_boss_verda', 'm_boss_marea', 'm_boss_pyra'].forEach((id) => { S.quests[id] = { done: true, at: 1 }; }); S.coins = 5000; Object.keys(G.ITEMS).filter((i) => i.startsWith('ore_')).forEach((i) => { S.bag[i] = 8; });
  S.x_cabin = { bond: {} }; [[0, 3], [1, 4], [2, 1], [3, 3]].forEach(([i, lv]) => { S.x_cabin.bond[S.team[i].uid] = { mood: 80, lv, xp: 20, last: Date.now(), cd: {} }; }); G.save(); G.go('ship', { room: 'medbay' });
});
await wait(2500); await talk(); await ev(() => G.ui.clear()); await wait(300); await shot('01_medbay');
await page.mouse.click(160, 480); await page.waitForSelector('.ui-dialog', { timeout: 8000 }); await wait(1500); await shot('02_dialog'); await talk(); await page.waitForSelector('.ht'); await wait(700); await shot('03_empty');
const uids = await ev(() => G.S.team.map((m) => m.uid).concat(G.S.box.map((m) => m.uid)));
await page.click(`.ht-it[data-uid="${uids[2]}"]`); await wait(200); ok(await page.locator('.ht-it.on').count() === 0, 'a creature without enough bond is refused'); await page.click(`.ht-it[data-uid="${uids[5]}"]`); ok(await page.locator('.ht-it.on').count() === 0, 'a legend is refused');
await page.click(`.ht-it[data-uid="${uids[0]}"]`); await wait(200); await page.click(`.ht-it[data-uid="${uids[1]}"]`); await wait(900); await shot('04_pair');
const info1 = await page.locator('.ht-info').innerText(); ok(/灶边听潮/.test(info1) && /相逐/.test(info1) && /Lv\.12/.test(info1), 'compatibility shown: ' + info1.split('\n').slice(0, 2).join(' '));
ok(!(await overflow('.ht-info, .ht-tr, .ht-pay, .ht-it b, .ht-it>div')).length, 'no text cut off ' + (await overflow('.ht-info, .ht-tr, .ht-pay, .ht-it b, .ht-it>div')));
await click('对调'); ok(/水底留火/.test(await page.locator('.ht-info').innerText()), 'swapping body and trace changes the result'); await click('对调');
const mvs = await page.locator('.ht-mv button').evaluateAll((l) => l.map((b) => b.dataset.mv)), pickMv = mvs[mvs.length - 1]; await page.click(`.ht-mv button[data-mv="${pickMv}"]`); await wait(300); ok(await page.locator('.ht-mv button.on').getAttribute('data-mv') === pickMv, 'move chosen: ' + pickMv);
const c0 = await ev(() => G.S.coins); await click('叠一次光'); await wait(900); await shot('05_egg');
const e1 = await ev(() => ({ egg: G.S.hatch.eggs[0], coins: G.S.coins, ore: [G.S.bag.ore_flame, G.S.bag.ore_tide], rest: Object.values(G.S.hatch.rest) })); ok(e1.egg.sp === 'flame_1a' && e1.egg.mv === pickMv && e1.egg.need === 45, 'egg made'); ok(c0 - e1.coins === 900 - 300 && e1.ore.join() === '6,6' && e1.rest.join() === '8,8', 'paid 900 coins and 2 + 2 ores (the first quest gave 300 back); parents rest 8 wins');
await click('叠光'); await wait(300); ok(/歇光中/.test(await page.locator('.ht-list').innerText()), 'parents show 歇光中'); await click('余光谱'); await wait(300); await shot('06_dex_empty'); await page.click('.ui-x'); await wait(500); await shot('07_ship_badge');
ok(await page.locator('.ht-badge button').count() === 1, 'badge on the ship');
// one real battle by clicks
await ev(() => { G.healAll(); G.startBattle({ kind: 'wild', foes: [G.makeMon('moss_1a', 8)], name: '野生星灵', canCatch: true, canRun: true }); });
for (let i = 0; i < 90 && await ev(() => G.sceneName === 'battle'); i++) { const b = await page.$$eval('#ui button', (l) => l.filter((x) => { const r = x.getBoundingClientRect(); return r.width > 2 && !x.disabled; }).map((x) => { const r = x.getBoundingClientRect(); return { t: x.innerText, c: x.className, x: r.x + r.width / 2, y: r.y + r.height / 2 }; })); const q = b.find((x) => /^技能/.test(x.t)) || b.find((x) => /move/i.test(x.c)) || b.find((x) => !/逃|背包|星灵|收容|返回|取消|联携/.test(x.t)); if (q) await page.mouse.click(q.x, q.y); await wait(300); }
await wait(600); await ev(() => G.ui.clear()); ok(await ev(() => G.sceneName !== 'battle' && G.S.hatch.eggs[0].got === 4 && Object.values(G.S.hatch.rest).join() === '7,7'), 'a won battle: +2, +1 for each parent; one rest win counted');
// walking on a planet
await ev(() => G.go('world', { planet: 'verda', area: G.PLANETS.verda.areas[0].id })); await wait(1500); await ev(() => G.ui.clear()); const s0 = await ev(() => G.S.stats.steps); for (const x of [780, 250]) { await page.mouse.click(x, 500); await wait(1800); if (await ev(() => G.sceneName) === 'battle') await ev(() => G.endBattle({ ran: true })); }
await ev(() => G.ui.clear()); const s1 = await ev(() => G.S.stats.steps), g0 = await ev(() => G.S.hatch.eggs[0].got); ok(s1 > s0, `walked ${s1 - s0} counted steps`); await ev(() => { G.S.stats.steps += 120; }); await wait(1300); ok(await ev((g) => G.S.hatch.eggs[0].got >= g + 2, g0), '120 steps: +2'); await shot('08_world_badge');
const wins = (n, kind) => ev(async ([k, kd]) => { for (let i = 0; i < k; i++) { G.healAll(); G.startBattle({ kind: kd, foes: [G.makeMon('moss_1a', 24)], name: '试' }); G.endBattle({ win: true }); await new Promise((r) => setTimeout(r, 30)); } }, [n, kind]);
await wins(4, 'trainer'); await ev(() => G.go('ship', { room: 'medbay' })); await wait(700); await page.click('.ht-badge button'); await wait(800); await shot('09_egg_warm'); const mid = await ev(() => G.S.hatch.eggs[0].got); ok(mid > 20 && mid < 45, `warmth ${mid} / 45 after five wins and a walk`); await page.click('.ui-x');
await page.reload(); await page.waitForFunction(() => window.G && G.sceneName === 'title'); ok(await ev((g) => G.S.hatch.eggs[0].got === g, mid), 'reload keeps the egg'); await ev(() => G.go('ship', { room: 'medbay' })); await wait(700); await ev(() => G.ui.clear());
await wins(5, 'trainer'); await wait(1300); await ev(() => G.ui.clear()); await wait(2600); for (let i = 0; i < 6 && await ev(() => G.ui.isBlocking()); i++) { await ev(() => G.ui.clear()); await wait(700); } await shot('10_ready'); ok(/醒了/.test(await page.locator('.ht-badge').innerText()), 'badge says it is awake');
const n0 = await ev(() => G.S.team.length); await page.click('.ht-badge button'); await wait(1300); await shot('11_scene_a'); await wait(2050); await shot('12_scene_b'); await wait(1000); await shot('13_scene_c'); await page.waitForSelector('.ht-res', { timeout: 9000 }); await wait(700); await shot('14_scene_end'); ok(!(await overflow('.ht-res, .ht-res *')).length, 'result text fits');
const y = await ev((n) => { const m = G.S.team[n]; return m && { sp: m.sp, lv: m.lv, hx: m.hx, kn: m.kn, moves: m.moves.map((v) => v.id), mark: G.markOf(m), tr: G.hatch.traitOf(m).name, uid: m.uid, lean: G.statsOf(m)[m.hx.st], plain: G.statsOf(Object.assign({}, m, { hx: null }))[m.hx.st] }; }, n0);
ok(y && y.sp === 'flame_1a' && y.lv === 12, 'the young joined the team: ' + (y && y.sp)); ok(y.moves.includes(pickMv) && y.kn.includes(pickMv), 'inherited move known, and kept for the training cabin'); ok(y.tr === '灶边听潮' && y.mark === 'tide' && y.lean > y.plain, `trait ${y.tr}, mark ${y.mark}, ${y.hx.st} ${y.plain} → ${y.lean}`);
await click('看看它'); await wait(900); await shot('15_detail'); await ev(() => { const e = document.querySelector('.ht-detail'); e && e.scrollIntoView({ block: 'center' }); }); await wait(300); await shot('16_detail_trace'); ok(/灶边听潮/.test(await page.locator('.ht-detail').innerText()) && /双亲/.test(await page.locator('.ht-detail').innerText()), 'detail panel names trait and both parents'); await ev(() => G.ui.clear());
await ev(() => G.panels.team()); await wait(900); await page.locator('.ui-modal .scroll').first().evaluate((e) => { e.scrollTop = 999; }); await wait(300); await shot('17_team'); await ev(() => G.ui.clear());
await ev((u) => { const m = G.S.team.find((q) => q.uid === u); G.healAll(); G.S.team = [m, ...G.S.team.filter((q) => q !== m)]; G.startBattle({ kind: 'wild', foes: [G.makeMon('moss_1a', 12)], name: '野生星灵', canCatch: true, canRun: true }); }, y.uid); await wait(4200); await shot('18_battle'); await click('技能'); await page.locator('#ui button').filter({ hasText: /PP|\d+\/\d+/ }).first().click(); await wait(420); await shot('18b_battle_move'); await wait(300); await shot('18c_battle_move'); await ev(() => { G.endBattle({ win: true }); G.ui.clear(); });
await ev(() => { G.go('ship', { room: 'medbay' }); }); await wait(500); await click('更多玩法'); await wait(500); await shot('19_menu'); ok(await page.locator('.card').filter({ hasText: '光卵' }).count() === 1, 'card under 更多玩法'); await page.locator('.card').filter({ hasText: '光卵' }).click(); await wait(400); await click('余光谱'); await wait(400); await shot('20_dex'); ok(await page.locator('.ht-cell').filter({ hasText: '✦' }).count() === 1, 'one trait discovered'); await ev(() => G.ui.clear());
await ev(() => G.save()); await page.reload(); await page.waitForFunction(() => window.G && G.sceneName === 'title'); const z = await ev((u) => { const m = G.S.team.find((q) => q.uid === u); return m && { hx: m.hx, kn: m.kn, mark: G.markOf(m), moves: m.moves.map((v) => v.id), born: G.S.hatch.born, seen: G.S.hatch.seen, q: ['ht_1', 'ht_2'].map((i) => G.quests.isDone(i)) }; }, y.uid);
ok(z && JSON.stringify(z.hx) === JSON.stringify(y.hx) && z.kn.includes(pickMv) && z.moves.includes(pickMv) && z.mark === 'tide' && z.born === 1 && z.seen['flame|tide'] === 1, 'reload keeps trait, move, mark and count'); ok(z.q.every(Boolean), 'first two quests done');
// training cabin offers the inherited move after it was swapped out
await ev((u) => { G.S.started = true; G.go('ship', { room: 'medbay' }); const m = G.S.team.find((q) => q.uid === u); m.moves = m.moves.filter((v) => v.id !== G.S.team[0].hx.mv); if (!m.moves.length) m.moves = [{ id: 'c_tackle', pp: 10 }]; G.extras.find((x) => x.id === 'train').open(); }, y.uid); await wait(400); await click('技能重配'); const mvName = await ev((i) => G.MOVES[i].name, pickMv); ok((await page.locator('.train-mvbox').innerText()).includes(mvName), 'training cabin can teach it again'); await ev(() => G.ui.clear());
// second basket
ok(await ev(() => { const H = G.hatch, a = H.slots(); G.S.hatch.born = 3; const b = H.slots(); return a === 1 && b === 2; }), 'second basket after three hatchings');
// evolution keeps the trace; marks of all colours, for the eye
ok(await ev((u) => { const m = G.S.team.find((q) => q.uid === u); const al = G.autoLearn; G.autoLearn = true; G.gainExp(m, G.expFor(40)); G.autoLearn = al; return m.sp !== 'flame_1a' && G.markOf(m) === 'tide' && !!G.hatch.traitOf(m); }, y.uid), 'the trace stays after evolution');
await ev(async () => {
  G.ui.clear(); const els = Object.keys(G.hatch.PLACE), sp = ['flame_1c', 'moss_1b', 'star_2b', 'frost_1b', 'rock_2c', 'gale_1b', 'tide_1c']; await Promise.all(sp.map((s) => new Promise((r) => (G.spriteReady(s) ? r() : G.spriteWhen(s, r)))));
  const cv = document.createElement('canvas'); cv.id = 'sheet'; cv.width = 1400; cv.height = 800; cv.style.cssText = 'position:fixed;left:0;top:0;width:960px;height:549px;z-index:9999;background:#2c5f68'; document.body.appendChild(cv); const c = cv.getContext('2d'); c.fillStyle = '#2c5f68'; c.fillRect(0, 0, 1400, 800); c.font = '16px sans-serif'; c.textAlign = 'center';
  sp.forEach((s, i) => { G.drawCreature(c, s, 100 + i * 200, 240, 150 / G.SPECIES[s].look.scale, { t: 1 }); });
  els.forEach((e, i) => { const x = 100 + (i % 7) * 200, y = 500 + Math.floor(i / 7) * 260; G.drawCreature(c, sp[i % 7], x, y, 150 / G.SPECIES[sp[i % 7]].look.scale, { t: 1 + i, mark: e }); c.fillStyle = '#fff'; c.fillText(G.ELS[e].name, x, y + 24); });
}); await wait(200); await shot('21_marks'); await ev(() => document.getElementById('sheet').remove());
// cost of the mark per frame
const ms = await ev(() => { const c = document.createElement('canvas'); c.width = 960; c.height = 600; const x = c.getContext('2d'), t = (m) => { const a = performance.now(); for (let i = 0; i < 60; i++) G.drawCreature(x, 'flame_1c', 300, 400, 190, { t: i / 60, mark: m }); x.getImageData(0, 0, 1, 1); return (performance.now() - a) / 60; }; t(null); return [t(null), t('tide')]; }); console.log(`       draw ${ms[0].toFixed(2)} ms plain, ${ms[1].toFixed(2)} ms with the mark (software rendering)`);
console.log(bad ? `FAIL ${bad} problem(s)` : 'PASS 0 problem(s)'); await browser.close(); server.close(); process.exit(bad ? 1 : 0);
