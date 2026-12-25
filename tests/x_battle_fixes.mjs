// Battle screen checks with real clicks, one or more per item. Run: nice node tests/x_battle_fixes.mjs [item ...]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { launch } from './play_lib.mjs';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'shots/battle_fix'); fs.mkdirSync(OUT, { recursive: true });
const T = await launch(), { page, ev } = T, wait = (ms) => page.waitForTimeout(ms), shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') });
let bad = 0, item = ''; const ok = (c, t, x) => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} [${item}] ${t}${!c && x !== undefined ? '  got ' + JSON.stringify(x) : ''}`); };
const only = process.argv.slice(2), run = async (n, f) => { if (only.length && !only.includes(n)) return; item = n; try { await f(); } catch (e) { ok(false, 'threw ' + String(e.stack || e).slice(0, 300)); await shot('threw_' + n); } T.errs.splice(0).forEach((e) => ok(false, 'page error ' + e)); };

// a fresh game with the given team, watching what is said, drawn and played
async function fresh(fn, arg) {
  await page.goto(T.url); await ev(() => localStorage.clear()); await page.goto(T.url); await wait(400);
  await ev(() => {
    window.W = { say: [], fx: [], lv: [], t0: performance.now() }; const W = window.W;
    window.mk = (sp, lv, moves, o) => { const m = G.makeMon(sp, lv); m.nat = 'n0'; m.iv = 10; if (moves) m.moves = moves.map((id) => ({ id, pp: G.MOVES[id].pp })); m.hp = G.statsOf(m).hp; return Object.assign(m, o); };
    const text = G.fx.text; G.fx.text = function (x, y, s, c) { W.fx.push({ x, y, s, c, t: performance.now() }); return text.apply(this, arguments); };
    const lv = G.audio.level; G.audio.level = (n) => { const v = n ? 1 : 0; if (W.lv.at(-1) !== v) W.lv.push(v); return lv(n); };
    const create = G.Battle.create; G.Battle.create = (o) => { const b = create(o); W.b = b; W.ev = []; for (const k of ['start', 'turn', 'chooseSwitch']) { const f = b[k]; b[k] = (...a) => { const r = f(...a); W.ev.push(...r); return r; }; } return b; };
    new MutationObserver(() => { const s = document.querySelector('.bt-msg span'), t = s && s.textContent, L = W.say; if (t && L.at(-1) !== t) { if (L.length && t.startsWith(L.at(-1))) L[L.length - 1] = t; else L.push(t); } }).observe(document.body, { subtree: true, childList: true, characterData: true });
    const S = G.S; S.started = true; S.flags.ship_intro = 1; S.name = '测试员'; S.team = []; S.box = []; S.coins = 9000; S.bag = { capsule: 5, capsule2: 3, capsule3: 2, potion: 4, potion2: 3, potion3: 2, cure: 3, revive: 2, battery: 2 }; G.go('ship', { room: 'bridge' });
  });
  await ev(fn, arg); await wait(150);
}
const S = () => ev(() => { const vis = (e) => e && e.style.display !== 'none'; return { sc: G.sceneName, menu: [...document.querySelectorAll('.bt-menu button')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()), pop: vis(document.querySelector('.bt-pop')), learn: !!document.querySelector('.ln-win'), say: (document.querySelector('.bt-msg span') || {}).textContent || '' }; });
// click the message box until something has to be decided
async function until(want, ms = 45000, click = true) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const s = await S(); if (want(s)) return s; if (click && s.sc === 'battle' && !s.menu.length && !s.pop && !s.learn) await page.mouse.click(300, 540); await wait(70); } throw new Error('waited in vain: ' + JSON.stringify(await S())); }
const menu = async (click) => { const s = await until((q) => q.menu.length || q.sc !== 'battle', 45000, click); await wait(420); return s; };
const press = async (text, w = 420) => { await page.locator('.bt-menu button', { hasText: text }).first().click(); await wait(w); };
const box = (sel, n = 0) => ev(({ sel, n }) => { const r = document.querySelectorAll(sel)[n].getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom }; }, { sel, n });
const mid = (r) => [r.x + r.w / 2, r.y + r.h / 2];
const saidAfter = (L, a, b) => { const i = L.findIndex((t) => t.includes(a)), j = L.findIndex((t) => t.includes(b)); return i >= 0 && j >= 0 && i < j; };
const TACK = ['c_tackle'], four = ['c_tackle', 'c_growl', 'flame_ember', 'c_quick'];

await run('1', async () => {
  await fresh(() => { G.S.team = [mk('moss_1a', 30, ['c_tackle', 'c_growl'])]; G.startBattle({ kind: 'wild', foes: [mk('rock_1a', 30, ['c_growl'])], canCatch: true, canRun: true }); });
  await until((s) => s.menu.length); await menu();
  // hammer the arrow's place through a whole turn, and some more
  await press('技能'); await page.locator('.bt-mv').first().click();
  for (let i = 0; i < 90; i++) { await page.mouse.click(920, 564); await wait(90); if ((await S()).sc !== 'battle') break; }
  let s = await S(); ok(s.sc === 'battle', 'hammering the message arrow never runs away', s);
  await until((q) => q.menu.length); if ((await S()).menu.length === 2) await page.keyboard.press('Escape'); await menu();
  await page.mouse.click(...mid(await box('.bt-menu button', 3))); await wait(400); s = await S(); await shot('01_run_question');
  ok(/确定逃跑？/.test(s.say) && s.menu.join() === '确定逃跑,继续战斗', 'running asks first', s);
  const r = await box('.bt-menu button', 0); ok(!(920 > r.x && 920 < r.r), 'the yes button is away from where 逃跑 was', r);
  await page.keyboard.press('Escape'); await wait(400); s = await S(); ok(s.menu.length === 4 && s.sc === 'battle', 'Escape cancels', s);
  const turns = await ev(() => W.b.turnNo); await page.mouse.dblclick(...mid(await box('.bt-menu button', 0))); await wait(500); s = await S();
  ok(s.menu.length === 3 && await ev(() => W.b.turnNo) === turns, 'a double click on 技能 only opens the moves', s);
  item = '16'; await press('返回'); await page.locator('.bt-menu button', { hasText: '技能' }).click(); await wait(300); await press('返回', 0); await until((q) => q.menu.length === 4, 2000, false); await page.locator('.bt-menu button', { hasText: '技能' }).click(); await wait(20);
  const dim = await ev(() => ({ n: document.querySelectorAll('.bt-mv').length, o: +getComputedStyle(document.querySelector('.bt-menu')).opacity })); await wait(400); ok(dim.n > 0 && dim.o < 0.9 && await ev(() => +getComputedStyle(document.querySelector('.bt-menu')).opacity) === 1, '技能 answers at once, the moves are dim until they listen', dim); item = '1';
  await press('返回'); for (let i = 0; i < 6 && (await S()).sc === 'battle'; i++) { await press('逃跑'); await press('确定逃跑'); await menu(); } // the escape itself may fail
  await until((q) => q.sc !== 'battle', 3000); ok(true, 'confirmed: the battle is left');
});

const near = () => { const id = 'flame_1a', at = G.SPECIES[id].learn.find(([l, m]) => l > 5 && !['c_tackle', 'c_growl', 'c_quick', 'flame_ember'].includes(m)); return { id, lv: at[0] - 1, move: at[1] }; };
await run('2', async () => {
  const setup = async (bench) => { await fresh(({ bench, near }) => {
    const n = (0, eval)('(' + near + ')')(), four = G.SPECIES[n.id].learn.map((l) => l[1]).filter((v) => v !== n.move).concat(['c_growl', 'c_quick', 'plain_slam']).filter((v, i, a) => G.MOVES[v] && a.indexOf(v) === i).slice(0, 4);
    const m = mk(n.id, n.lv, ['c_tackle'].concat(four.filter((v) => v !== 'c_tackle')).slice(0, 4)); m.exp = G.expFor(n.lv + 1) - 1; W.n = n; W.m = m;
    G.S.team = bench ? [mk('tide_1b', 40, ['c_tackle']), m] : [m]; if (!bench) m.iv = 31;
    G.startBattle({ kind: 'wild', foes: [mk('moss_1a', 3, ['c_growl'], { hp: 1 })], canCatch: false, canRun: true }); }, { bench, near: near.toString() }); };
  await setup(false); await menu(); const before = await ev(() => W.m.moves.map((v) => v.id));
  await press('技能'); await page.locator('.bt-mv').first().click(); let s = await until((q) => q.learn || q.sc !== 'battle'); await wait(500); await shot('02_choose');
  ok(s.learn, 'the question opens in battle'); const txt = await ev(() => document.querySelector('.ln-win').innerText);
  ok(await ev((b) => { const c = [...document.querySelectorAll('.ln-mv')].map((e) => e.dataset.move); return c.length === 5 && c[0] === W.n.move && b.every((v) => c.includes(v)); }, before) && /威力/.test(txt) && /命中/.test(txt) && /PP/.test(txt), 'the new move beside the four known ones, with their numbers', txt.slice(0, 200));
  ok((await ev(() => W.m.moves.map((v) => v.id))).join() === before.join(), 'nothing is replaced before the choice');
  await page.keyboard.press('Escape'); await wait(150); ok((await S()).learn, 'it cannot be skipped by accident');
  await page.locator('.ln-four .ln-mv').nth(2).click(); await wait(200); await shot('02b_picked'); await page.locator('.ln-win .btn.primary').click(); await wait(300);
  const now = await ev(() => ({ mv: W.m.moves.map((v) => v.id), kn: W.m.kn, pend: W.m.pend, n: W.n.move })); ok(now.mv[2] === now.n && now.mv.length === 4 && now.kn.includes(before[2]) && !now.pend, 'the picked move makes room and stays re-learnable', now);
  await until((q) => q.sc !== 'battle'); ok(await ev((f) => W.say.some((t) => t.includes('忘记了「' + G.MOVES[f].name)), before[2]), 'said in battle');
  await setup(false); await menu(); await press('技能'); await page.locator('.bt-mv').first().click(); await until((q) => q.learn); await wait(500);
  await page.locator('.ln-win .btn', { hasText: '不学' }).click(); await until((q) => q.sc !== 'battle');
  const kept = await ev(() => ({ mv: W.m.moves.map((v) => v.id), kn: W.m.kn, n: W.n.move })); ok(kept.mv.join() === before.join() && kept.kn.includes(kept.n), 'declined: all four stay, the new one can be learnt later', kept);
  // the training cabin
  await ev(() => { G.ui.clear(); G.S.team = [W.m]; W.m.moves = W.m.moves; W.m.kn = []; const at = G.SPECIES[W.m.sp].learn.find(([l, id]) => l > W.m.lv && !W.m.moves.some((v) => v.id === id)); W.n2 = at[1]; W.m.lv = at[0] - 1; W.m.exp = G.expFor(at[0]) - 1; G.extras.find((x) => x.id === 'train').open(); });
  await wait(300); await T.click('经验特训'); await T.click('轻量训练'); await wait(500); await shot('02c_training');
  ok((await S()).learn && await ev(() => document.querySelector('.ln-mv').dataset.move === W.n2), 'training asks too'); await page.locator('.ln-win .btn', { hasText: '不学' }).click(); await wait(300);
  await T.click('技能重配'); await wait(200); ok(await ev(() => document.querySelector('.train-mvbox').innerText.includes(G.MOVES[W.n2].name)), 'the declined move is on the cabin list'); await shot('02d_cabin_list');
  await ev(() => { G.ui.clear(); W.m.kn = []; W.m.pend = [W.n2]; G.save(); }); await page.reload(); await wait(700);
  await ev(() => G.go('ship', { room: 'bridge' })); await until((q) => q.learn, 6000, false); ok(true, 'an open question comes back after a reload');
  // node-only simulations keep the automatic choice
  await ev(() => { G.ui.clear(); G.autoLearn = true; }); ok(await ev(() => { const m = G.makeMon('flame_1a', 5); const e = G.gainExp(m, G.expFor(40)); return !m.pend && m.moves.length === 4 && !e.some((q) => q.t === 'pend'); }), 'G.autoLearn keeps the old behaviour');
});

await run('3', async () => {
  await fresh(() => { const m = mk('tide_1a', G.SPECIES.tide_1a.evo.lv - 1); while (m.moves.length < 4) m.moves.push({ id: ['c_growl', 'c_quick', 'c_tackle', 'moss_shell'].find((v) => G.MOVES[v] && !m.moves.some((q) => q.id === v)), pp: 9 });
    const nl = G.SPECIES.tide_1a.evo.lv, to = G.SPECIES.tide_1a.evo.to; W.nl = nl; if (!G.SPECIES[to].learn.some(([l]) => l === nl)) G.SPECIES[to].learn.push([nl, 'gale_gust'], [nl, 'flame_ember']); // be sure a move comes with it
    m.moves = m.moves.filter((v) => !['gale_gust', 'flame_ember'].includes(v.id)); while (m.moves.length < 4) m.moves.push({ id: 'c_growl', pp: 9 });
    m.exp = G.expFor(m.lv + 1) - 1; W.m = m; G.S.team = [mk('rock_1b', 45, ['c_tackle']), m]; G.startBattle({ kind: 'wild', foes: [mk('moss_1a', 9, ['c_growl'])], canCatch: false, canRun: true, backdrop: G.PLANETS.verda.areas[0].backdrop }); });
  await menu(); await press('技能'); await page.locator('.bt-mv').first().click(); let seen = 0, asked = 0, evoAt = 0; const t0 = Date.now();
  while (Date.now() - t0 < 60000) { const s = await S(); if (s.sc !== 'battle') break; if (s.learn) { asked++; await wait(450); if (asked === 1) await shot('03_bench_choice'); await page.locator('.ln-win .btn', { hasText: '不学' }).click(); }
    if (/闪耀/.test(s.say) && !evoAt) evoAt = Date.now(); if (evoAt && !seen && Date.now() - evoAt > 2600) { seen = 1; await shot('11_bench_evolves'); } if (seen === 1 && Date.now() - evoAt > 4300) { seen = 2; await shot('11b_bench_evolved'); } await wait(60); }
  const L = await ev(() => W.say); ok(L.some((t) => /进化成了/.test(t) && t.includes('进化成了')) && L.some((t) => /升到了 Lv/.test(t)), 'the bench creature: level and evolution are told', L); ok(asked >= 1, 'and its new moves are asked about');
  item = '11'; ok(seen === 2, 'the evolving creature was shown (pictures 11, 11b)');
});

await run('4', async () => {
  await fresh(() => { G.S.team = [mk('moss_1a', 30, ['c_tackle', 'c_growl']), mk('tide_1a', 30)]; G.startBattle({ kind: 'wild', foes: [mk('rock_1a', 30, ['c_growl'])], canCatch: true, canRun: true }); });
  await menu(); const tags = (s) => ev((s) => [...document.querySelectorAll(`.bt-${s} .bt-stage`)].map((e) => e.textContent).join(' '), s);
  for (let i = 0; i < 2; i++) { await press('技能'); await page.locator('.bt-mv').nth(1).click(); await menu(); } await shot('04_stages');
  const p = await tags('p'), f = await tags('f'), real = await ev(() => [W.b.p.st.atk, W.b.f.st.atk]); ok(p === `攻↓${-real[0]}` && f === `攻↓${-real[1]}`, 'tags follow the real stages on both sides', [p, f, real]);
  await press('星灵'); await page.locator('.bt-row:not(.dis)').first().click(); await menu(); const after = await ev(() => W.b.p.st.atk); ok(await tags('p') === (after ? `攻↓${-after}` : '') && after > -2, 'cleared on switching', [await tags('p'), after]);
  // the fullest plate still ends above the message bar
  await ev(() => { G.endBattle({ ran: true }); }); await wait(300); await ev(() => { G.S.flags.lk_open = 1; G.S.link = { g: 40, seen: {}, tut: 1 }; G.S.team = [mk('shade_1c', 50, ['c_tackle']), mk('tide_1a', 30)]; G.startBattle({ kind: 'boss', foes: [mk('star_4x', 50, ['c_growl'])], canRun: true, linkDemo: true }); }); await menu();
  await ev(() => { for (const k of ['p', 'f']) { const o = W.b[k].st; ['atk', 'def', 'spa', 'spd', 'spe', 'acc'].forEach((q, i) => { o[q] = i % 2 ? -(i + 1) : i + 1; }); } const t = W.b.turn; W.b.turn = (a) => { const r = t(a), k = r.findIndex((e) => e.t === 'end' || e.t === 'needSwitch'); r.splice(k < 0 ? r.length : k, 0, { t: 'snap', side: 'p', snap: W.b.snap('p') }, { t: 'snap', side: 'f', snap: W.b.snap('f') }); return r; }; }); await press('技能'); await page.locator('.bt-mv').first().click(); await menu();
  await shot('04b_boss_link'); const pl = await box('.bt-plate.bt-p'), bt = await box('.bt-bottom'); ok(pl.b <= bt.y, 'plate ends above the bar', [pl.b, bt.y]);
});

await run('5', async () => {
  await fresh(() => { G.S.team = [mk('shade_1c', 40, ['c_tackle'])]; G.startBattle({ kind: 'wild', foes: [mk('tide_1c', 40, ['c_growl'])], canCatch: true, canRun: true, backdrop: G.PLANETS.verda.areas[0].backdrop }); });
  await menu(); await ev(() => { W.fx.length = W.ev.length = 0; }); await press('技能'); await page.locator('.bt-mv').first().click();
  await until((s) => s.say.includes('发动了'), 8000, false); await shot('05_ability_first'); await menu();
  const r = await ev(() => { const e = W.ev, n = e.findIndex((q) => q.t === 'msg' && q.text.includes('使用了「')), all = e.slice(e.findIndex((q) => q.t === 'ability')); return { a: e.findIndex((q) => q.t === 'ability' && q.name === '伏影'), m: e.findIndex((q) => q.t === 'msg' && q.text.includes('【伏影】')), u: e.findIndex((q) => q.t === 'use' && q.side === 'p'), h: e.findIndex((q) => q.t === 'hit' && q.side === 'f'), text: (e.find((q) => q.t === 'msg' && q.text.includes('【伏影】')) || {}).text, fx: W.fx.find((q) => q.s.includes('伏影')) }; });
  ok(r.a >= 0 && r.a < r.m && r.m < r.u && r.u + 1 === r.h, 'name, ability, effect, hit without text in between', r); ok(r.fx && Math.abs(r.fx.x - 250) < 25, 'the label is over the creature', r.fx);
  item = '6'; ok(/影子先动了/.test(r.text) && !/雷声/.test(r.text), '伏影 has its own line', r.text);
  await fresh(() => { G.S.team = [mk('chime_4x', 40, ['c_tackle'])]; G.startBattle({ kind: 'wild', foes: [mk('rock_2c', 40, ['c_growl'])], canCatch: true, canRun: true }); }); await menu(); await press('技能'); await page.locator('.bt-mv').first().click(); await menu();
  const t = await ev(() => (W.ev.find((q) => q.t === 'msg' && q.text.includes('【第一声】')) || {}).text); ok(t && /第一个音/.test(t), '第一声 has its own line', t);
});

await run('7', async () => {
  await fresh(() => { G.S.team = [mk('tide_1c', 60, ['c_tackle'])]; G.tower.open(); }); await wait(300); let t = await T.txt(); await shot('07_tower'); ok(/恢复 50% 体力和 25%/.test(t) && !/不会恢复/.test(t), 'the rules say what is restored', t);
  await ev(() => { G.S.team[0].hp = Math.floor(G.statsOf(G.S.team[0]).hp * 0.4); W.h = G.S.team[0].hp; }); await ev(() => { const s = G.audio.music; W.mu = []; G.audio.music = (n) => { W.mu.push(n); return s(n); }; });
  await T.click('开始挑战'); await menu(); await press('技能'); await page.locator('.bt-mv').first().click(); await until((s) => s.sc !== 'battle'); await wait(500); t = await T.txt(); await shot('07b_cleared');
  ok(/恢复 50% 体力/.test(t) && !/不会自动恢复/.test(t) && await ev(() => G.S.team[0].hp > W.h), 'the result says the same, and it is true', t);
});

await run('8', async () => {
  await fresh(() => { G.S.team = [mk('tide_1c', 40, ['c_tackle', 'c_growl'])]; W.lv.length = 0; G.startBattle({ kind: 'wild', foes: [mk('rock_1a', 40, ['c_growl'])], canCatch: true, canRun: true }); }); await menu(); ok((await ev(() => W.lv)).join() === '0', 'a battle at full HP opens calm', await ev(() => W.lv));
  await ev(() => { W.b.p.mon.hp = 2; }); await press('背包'); await page.locator('.bt-row', { hasText: '修复喷雾' }).click(); await wait(420); await ev(() => {}); await page.locator('.bt-row:not(.dis)').first().click(); await until((s) => s.menu.length); ok((await ev(() => W.lv)).includes(1), 'tense when somebody is nearly down', await ev(() => W.lv));
  const src = await (await fetch(T.url + 'js/audio.js')).text(); ok(/fight = [^;]*'tower'/.test(src), 'the tower counts as a fight');
});

await run('9', async () => {
  await fresh(() => { G.S.team = [mk('tide_1c', 40, ['c_tackle'])]; for (let i = 0; i < 6; i++) G.ui.toast('先到的通知 ' + i, 900); G.startBattle({ kind: 'wild', foes: [mk('moss_1a', 5, ['c_growl'])], canCatch: true, canRun: true }); for (let i = 0; i < 4; i++) G.ui.toast('战斗里的通知 ' + i, 900);
    W.seen = {}; W.max = 0; W.inB = {}; setInterval(() => { const q = [...document.querySelectorAll('.ui-toast')]; W.max = Math.max(W.max, q.length); q.forEach((e) => { (G.sceneName === 'battle' ? W.inB : W.seen)[e.textContent] = 1; }); }, 40); });
  await wait(2500); const b = await ev(() => Object.keys(W.inB)); ok(b.length <= 2, 'only the two already on screen are seen in battle', b); await menu(); await press('技能'); await page.locator('.bt-mv').first().click(); await until((s) => s.sc !== 'battle'); await wait(7500);
  const r = await ev(() => ({ s: Object.keys(W.seen), max: W.max })); await shot('09_toasts'); ok(r.s.filter((t) => /通知/.test(t)).length === 8 && r.max <= 2, 'afterwards all eight, two at a time', r);
});

await run('10', async () => {
  await fresh(() => { G.S.team = [mk('rock_1b', 45, ['c_tackle']), mk('gale_1b', 30, ['c_tackle'])]; G.startBattle({ kind: 'trainer', name: '路人', foes: [mk('moss_1a', 3, ['c_growl']), mk('gale_1a', 20, ['c_growl'])], canRun: true }); });
  const ab = await ev(() => ['gale_1a', 'gale_1b'].map((s) => (G.abilityOf({ sp: s }) || {}).name)); await menu(); await press('技能'); await page.locator('.bt-mv').first().click(); await menu();
  await ev(() => { ['gale_1a', 'gale_1b'].forEach((s) => { G.SPECIES_ABILITY[s] = 'galestart'; }); }); let L;
  await ev(() => { W.b.f.team.push(mk('gale_1a', 12, ['c_growl'])); W.b.f.mon.hp = 1; W.say.length = 0; }); await press('技能'); await page.locator('.bt-mv').first().click(); await menu(); L = await ev(() => W.say); ok(saidAfter(L, '对手派出了', '风驰'), 'foe: entry message first', [ab, L]);
  await ev(() => { W.say.length = 0; }); await press('星灵'); await page.locator('.bt-row:not(.dis)').first().click(); await menu(); L = await ev(() => W.say); ok(saidAfter(L, '去吧，', '风驰'), 'own switch: entry message first', L);
});

await run('12', async () => {
  await fresh(() => { G.S.team = [mk('flame_1c', 60, ['flame_ember', 'c_growl', 'c_tackle', 'apex_align'])]; G.startBattle({ kind: 'wild', foes: [mk('moss_1c', 60, ['c_growl'])], canCatch: true, canRun: true }); }); await menu(); await press('技能');
  const cut = await ev(() => [...document.querySelectorAll('.bt-mv')].map((e) => { const R = e.getBoundingClientRect(), k = [...e.querySelectorAll('.chip,.nm,.meta')].map((q) => q.getBoundingClientRect()); return Math.min(...k.map((q) => R.bottom - q.bottom), ...k.map((q) => q.top - R.top)); })); ok(cut.every((v) => v >= 1), 'nothing in the buttons is cut', cut);
  await page.mouse.move(...mid(await box('.bt-mv', 0))); await wait(200); let s = await S(); await shot('12_move_hover'); ok(s.say.includes(await ev(() => G.MOVES.flame_ember.desc)), 'hovering shows the description', s.say);
  const long = await ev(() => { const t = document.querySelector('.bt-msg'); return [t.scrollHeight, t.clientHeight]; }); await page.mouse.move(...mid(await box('.bt-mv', 3))); await wait(150); const l2 = await ev(() => { const t = document.querySelector('.bt-msg'); return [t.scrollHeight, t.clientHeight]; }); await shot('12b_longest'); ok(long[0] <= long[1] && l2[0] <= l2[1], 'the longest one fits', [long, l2]);
  await page.mouse.click(...mid(await box('.bt-mv', 0))); await wait(120); ok(await ev(() => W.b.turnNo) === 1, 'one mouse click uses it'); await menu();
  // touch, through the browser's own touch input
  await press('技能'); const cdp = await page.context().newCDPSession(page), tap = async (x, y) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(250); };
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true }); const at = mid(await box('.bt-mv', 2)); await tap(...at); s = await S(); await shot('12c_touch'); ok(await ev(() => W.b.turnNo) === 1 && s.say.includes(await ev(() => G.MOVES.c_tackle.desc)), 'first tap shows', s); await tap(...at); ok(await ev(() => W.b.turnNo) === 2, 'second tap uses'); await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false });
});

await run('13', async () => {
  await fresh(() => { G.S.team = ['moss_1c', 'flame_2b', 'tide_1b', 'bolt_1a', 'rock_2a', 'gale_3a'].map((s) => mk(s, 30)); G.S.team[0].hp -= 9; G.S.team[2].status = 'para'; G.startBattle({ kind: 'wild', foes: [mk('moss_1c', 30, ['c_growl'])], canCatch: true, canRun: true }); }); await menu();
  const inside = () => ev(() => { const p = document.querySelector('.bt-pop').getBoundingClientRect(), all = [...document.querySelectorAll('.bt-pop .bt-row, .bt-popfoot .btn')], q = all.map((e) => e.getBoundingClientRect()); return { n: q.length, ok: q.every((r) => r.top >= p.top && r.bottom <= p.bottom + 1 && r.right <= p.right && r.height >= 28) && !q.some((r, i) => q.some((o, j) => j > i && r.left < o.right - 1 && o.left < r.right - 1 && r.top < o.bottom - 1 && o.top < r.bottom - 1)), top: p.top, plates: Math.max(...[...document.querySelectorAll('.bt-plate')].map((e) => e.getBoundingClientRect().bottom)), text: all.map((e) => e.scrollWidth - e.clientWidth), h: p.height, sh: document.querySelector('.bt-pop').scrollHeight }; });
  await press('星灵'); let r = await inside(); await shot('13_team'); ok(r.n === 7 && r.ok, 'six creatures and 返回 all in view', r); await page.locator('.bt-popfoot .btn').click(); await wait(420); ok((await S()).menu.length === 4, '返回 works');
  await press('背包'); r = await inside(); await shot('13b_bag'); ok(r.n >= 10 && r.ok, 'the whole bag and 返回 in view', r); await page.locator('.bt-row', { hasText: '修复喷雾' }).click(); await wait(420); r = await inside(); await shot('13c_target'); ok(r.n === 7 && r.ok, 'target list too', r);
  item = '15'; await page.locator('.bt-popfoot .btn').click(); await wait(420); r = await inside(); ok(r.top >= r.plates && r.top >= 465, 'the list leaves both plates and both creatures in view', r);
  const words = () => ev(() => [...document.querySelectorAll('.bt-odds')].map((e) => e.textContent)), w1 = await words(), want = () => ev(() => ['capsule', 'capsule2', 'capsule3'].map((k) => { const p = G.catchChance(W.b.foe(), G.ITEMS[k].mult, 0); return p < 0.25 ? '很难' : p < 0.65 ? '有机会' : '很有把握'; }));
  ok(w1.join() === (await want()).join(), 'capsules show the chance in words', w1); await page.locator('.bt-popfoot .btn').click(); await wait(300); await ev(() => { W.b.foe().hp = 1; W.b.foe().status = 'sleep'; }); await press('背包'); const w2 = await words(); await shot('15_easy'); ok(w2.join() === (await want()).join() && w2.join() !== w1.join(), 'and follow HP and status', w2);
});

await run('14', async () => {
  await fresh(() => { const m = mk('flame_1c', 100, ['c_tackle']); m.iv = 0; m.ev.hp = 3; W.m = m; G.S.team = [m, mk('tide_1a', 5)]; const hp = Object.keys(G.SPECIES).find((s) => G.evYield(s).stat === 'hp'); W.x = G.statsOf(m).hp; G.S.team[0].lv = 99; m.exp = G.expFor(99); W.x = G.statsOf(m).hp; for (let i = 0; i < 9; i++) { m.ev.hp = i; if (G.statsOf(Object.assign({}, m, { ev: Object.assign({}, m.ev, { hp: i + 1 }) })).hp > G.statsOf(m).hp) break; } m.hp = G.statsOf(m).hp; W.x = m.hp;
    G.startBattle({ kind: 'trainer', name: '路人', foes: [mk(hp, 3, ['c_growl']), mk('moss_1a', 3, ['c_growl'])], canRun: true }); }); await menu(); await press('技能'); await page.locator('.bt-mv').first().click(); await menu();
  const q = await ev(() => ({ plate: document.querySelector('.bt-hpnum').textContent, real: `${W.m.hp} / ${G.statsOf(W.m).hp}`, was: W.x })); ok(q.plate === q.real && !q.real.endsWith(' ' + q.was), 'max HP on the plate follows the trained points', q);
  for (const sp of ['venom_4x', 'chime_4x', 'shade_4x']) { await fresh((sp) => { G.S.team = [mk(sp, 50, ['c_tackle', 'c_growl'])]; G.startBattle({ kind: 'boss', foes: [mk('gear_4x', 50, ['c_growl'])], canRun: true, backdrop: G.PLANETS.verda.areas[0].backdrop }); }, sp); await menu(); await wait(500); await shot('14_big_' + sp);
    const top = await ev((sp) => { const c = document.createElement('canvas'); c.width = 960; c.height = 600; const x = c.getContext('2d'), keep = G.fx.draw, dc = G.drawCreature; let y0 = 600; G.drawCreature = (cx, id, x0, y, size, o) => { if (id === sp) dc(x, id, x0, y, size, Object.assign({}, o, { noShadow: true })); }; G.scenes.battle.draw(document.createElement('canvas').getContext('2d')); G.drawCreature = dc; const d = x.getImageData(0, 0, 354, 600).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) { y0 = Math.floor(i / 4 / 354); break; } return y0; }, sp), pl = await box('.bt-plate.bt-f'); ok(top >= pl.b, `${sp} stands clear of the foe's plate`, [top, pl.b]); }
  await fresh(() => { G.S.team = [mk('shade_1c', 60, ['shade_claw', 'c_tackle'].filter((v) => G.MOVES[v]).concat(Object.keys(G.MOVES).filter((v) => G.MOVES[v].el === 'shade' && G.MOVES[v].pow && G.MOVES[v].acc >= 95)).slice(0, 3))]; G.startBattle({ kind: 'wild', foes: [mk('tide_1c', 60, ['c_growl'])], canCatch: true, canRun: true, backdrop: G.PLANETS.verda.areas[0].backdrop }); }); await menu(); await press('技能');
  await ev(() => { const r = Math.random; Math.random = () => 0; setTimeout(() => { Math.random = r; }, 60); }); await page.locator('.bt-mv').first().click(); await page.waitForFunction(() => W.fx.some((f) => /-\d+/.test(f.s)), null, { timeout: 20000 }); await wait(180); await shot('14b_number');
  const n = await ev(() => W.fx.find((f) => /-\d+/.test(f.s))); const c = (n.c.match(/\d+/g) || []).map(Number); ok(/^会心一击 -/.test(n.s) && c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 >= 180, 'one word for a critical hit, a bright number', n);
  await ev(() => { G.S.team.forEach((m) => { m.hp = 0; }); G.save(); }); await page.reload(); await wait(1200); ok(await ev(() => G.S.team.length > 0 && G.S.team.every((m) => m.hp === G.statsOf(m).hp)), 'a fallen team is healed on loading'); await shot('14c_reload');
});

await T.close(); console.log(bad ? `FAIL ${bad}` : 'PASS'); process.exit(bad ? 1 : 0);
