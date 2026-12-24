// Plays the 蚀轮螳 story start to finish: rings, card, solo bout, shadows (with and without items), tower, 星渊, duel (won, lost, caught), late bout.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { launch, PREP, fightOut } from './play_lib.mjs';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), dir = path.join(root, 'tests/shots/legend_mantis'); fs.mkdirSync(dir, { recursive: true });
const T = await launch(), { page, ev } = T; let bad = 0, shotN = 0;
const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const shot = (n) => page.screenshot({ path: path.join(dir, `${String(++shotN).padStart(2, '0')}_${n}.png`) });
const step = () => ev(() => G.legendMantis.step());
const quest = (n) => ev((n) => G.quests.isDone('lg_mantis_q' + n), n);
const until = async (f, a, ms = 15000) => { for (let i = 0; i < ms / 150; i++) { if (await ev(f, a)) return true; await page.waitForTimeout(150); } return false; };
const go = async (p, a) => { await ev(([p, a]) => G.go('world', { planet: p, area: a }), [p, a]); await page.waitForTimeout(500); };
const ent = (id) => ev((id) => { const q = G.sceneParams, a = G.PLANETS[q.planet].areas.find((x) => x.id === q.area); for (const f of G.worldExt) for (const e of f(q.planet, q.area, a) || []) if (e && e.id === id) return { x: e.x, y: e.y, h: e.h, label: e.label, mark: e.mark }; return null; }, id);
// a real click on the entity; waits until something opens. Reads all dialogue lines.
const visit = async (id, name) => {
  const e = await ent(id); if (!e) { ok(false, 'no entity ' + id); return ''; }
  if (name) { await page.mouse.move(20, 590); await page.waitForTimeout(200); await shot(name); }
  await page.mouse.click(e.x, e.y - Math.min(12, e.h / 2));
  ok(await until(() => G.ui.isBlocking()), `click on ${id} (${e.label || '-'}) opens something`);
  return read(name && name + '_talk');
};
const read = async (name) => {
  let all = '';
  for (let i = 0; i < 60; i++) {
    const d = await ev(() => { const w = [...document.querySelectorAll('.ui-dialog-wrap')].pop(); return w ? w.querySelector('.ui-dialog').getAttribute('aria-label') : null; });
    if (!d) break;
    all += d + '\n'; if (i === 0 && name) { await page.waitForTimeout(900); await shot(name); }
    await ev(() => { const w = [...document.querySelectorAll('.ui-dialog-wrap')].pop(), l = w && w.querySelector('.ui-dialog').getAttribute('aria-label'); for (let k = 0; k < 2; k++) { const v = [...document.querySelectorAll('.ui-dialog-wrap')].pop(); if (v && v.querySelector('.ui-dialog').getAttribute('aria-label') === l) v.click(); } });
    await page.waitForTimeout(60);
  }
  if (process.env.TEXT) console.log(all); return all;
};
const yes = async () => { await T.click('确定', { exact: true, wait: 700 }); return ev(() => G.sceneName === 'battle'); };
const team = (list) => ev((list) => { G.S.team = list.map(([sp, lv]) => { const m = G.makeMon(sp, lv); m.iv = 31; m.nat = 'n0'; m.hp = G.statsOf(m).hp; return m; }); }, list);
const menu = () => until(() => [...document.querySelectorAll('#ui button')].some((b) => b.offsetWidth && b.innerText.trim() === '技能'), null, 60000);
const turn = async (act) => { await menu(); await ev((act) => window.__b.turn(act), act); }; // engine call without playback, for item use
const fight = async (tag) => { const n = await fightOut(T, 200, 'mantis_' + tag); await until(() => G.sceneName !== 'battle', null, 8000); await page.waitForTimeout(300); return n; };

await T.boot(PREP);
await ev(() => { const c = G.Battle.create; G.Battle.create = function (o) { return (window.__b = c.apply(this, arguments)); }; });
for (const f of ['data_legend_mantis', 'x_legend_mantis']) if (!(await ev((f) => !![...document.scripts].find((s) => s.src.includes(f + '.js')), f))) await page.addScriptTag({ url: `/js/${f}.js` });
await ev(() => { G.TUNE.lumRate = 0; Object.values(G.PLANETS).forEach((p) => p.areas.forEach((a) => { a.maxWild = -1; })); }); // no wild creature may stand in the way of a click

console.log('--- before 炽岩星 is cleared');
await go('pyra', 'pyra_1'); ok(!(await ent('lg_mantis_ring_pyra_1')), 'nothing to see before the guardian is beaten');
await ev(() => { ['verda', 'marea', 'pyra'].forEach((p) => { G.setFlag('boss_' + p); G.S.flags['young_' + p] = 1; }); ['m_boss_verda', 'm_boss_marea', 'm_boss_pyra'].forEach((q) => { G.S.quests[q] = { p: 1, done: 1, at: 1 }; }); G.quests.evaluate(); });
await team([['tide_1c', 40], ['moss_1b', 30]]);
const moves = await ev(() => ({ m: G.movesAt('legend_mantis', 56), t: Object.values(G.SPECIES.legend_mantis.base).reduce((a, b) => a + b), ab: G.abilityOf({ sp: 'legend_mantis' }), miss: G.SPECIES.legend_mantis.learn.filter((l) => !G.MOVES[l[1]]) }));
console.log(JSON.stringify(moves)); ok(moves.t === 600 && !moves.miss.length && moves.m.includes('mantis_twinarc') && moves.m.includes('mantis_eclipse'), 'species data');

console.log('--- step 1: rings');
for (const a of ['pyra_1', 'pyra_2', 'pyra_3']) { await go('pyra', a); await visit('lg_mantis_ring_' + a, 'ring_' + a); }
ok((await step()) === 1 && await quest(1), 'three rings read, log entry done');
console.log('--- step 2: 燕迟');
await go('pyra', 'pyra_1'); await visit('lg_mantis_yan', 'yan'); await page.waitForTimeout(200);
ok((await step()) === 2 && await quest(2) && await ev(() => G.itemCount('lg_mantis_card') === 1), 'card received');
console.log('--- step 3: solo');
const probe = await ev(() => { // engine-level check of the watcher: a switch breaks the condition, and a weaker foe does not count
  const run = (lv, sw) => { G.S.team.forEach(G.healMon); const o = { kind: 'wild', foes: [G.makeMon('plain_1a', lv)] }, b = G.Battle.create(o); b.start(); if (sw) b.turn({ t: 'switch', i: 1 }); G.emit('battleEnd', { win: true, foes: o.foes, kind: 'wild' }); return G.legendMantis.step(); };
  return [run(40, true), run(12, false)]; });
ok(probe.join() === '2,2', 'switching or a weaker foe does not count: ' + probe);
await ev(() => G.healAll());
await visit('lg_mantis_yan'); ok(await yes(), 'spar with 阿钝 starts'); await menu(); await shot('spar');
ok(await ev(() => __b.foe().lv === 40), '阿钝 has the level of the first creature');
await ev(() => { __b.foe().hp = 1; __b.foe().atkMul = 0.02; }); await fight('spar'); await read('arc1');
ok((await step()) === 3 && await quest(3), 'first arc');
await visit('lg_mantis_yan'); ok((await step()) === 4 && await quest(4) === false, 'second condition told');
console.log('--- step 4: shadows');
await go('pyra', 'pyra_3'); await visit('lg_mantis_ring_pyra_3', 'hotring'); ok(await yes(), 'shadow battle starts');
await ev(() => { __b.active().hp -= 20; }); await turn({ t: 'item', id: 'potion', target: 0 }); await shot('shadows');
await ev(() => { __b.f.team.forEach((m) => { m.hp = 1; m.atkMul = 0.02; }); }); await fight('shadow1'); const no = await read('refused');
ok(/不算/.test(no) && (await step()) === 4, 'win with an item is refused');
await ev(() => G.healAll()); await visit('lg_mantis_ring_pyra_3'); ok(await yes(), 'again');
await ev(() => { __b.f.team.forEach((m) => { m.hp = 1; m.atkMul = 0.02; }); }); await fight('shadow2'); await read('arc2');
ok((await step()) === 5 && await quest(4), 'second arc');
console.log('--- step 5: tower');
await ev(() => { G.S.tower.best = 14; G.emit('towerFloor', { floor: 14 }); }); ok((await step()) === 5, 'floor 14 is not enough');
await ev(() => { G.S.tower.best = 15; G.emit('towerFloor', { floor: 15 }); }); ok((await step()) === 6 && await quest(5), 'floor 15: third arc');
await ev(() => G.panels.bag()); await page.waitForTimeout(400); await shot('bag'); await T.esc();
await go('pyra', 'pyra_1'); await visit('lg_mantis_yan');
console.log('--- step 6: 星渊');
await ev(() => { ['volta', 'terron', 'aeris'].forEach((p) => { G.setFlag('boss_' + p); G.S.flags['young_' + p] = 1; }); });
await go('nebula', 'nebula_1'); await visit('lg_mantis_ring_nebula_1', 'shore'); ok((await step()) === 7, 'ring of eleven years');
await go('nebula', 'nebula_2'); await visit('lg_mantis_yan', 'truth'); ok((await step()) === 8 && await quest(6), 'truth told, duel open');
console.log('--- step 7: the duel');
await team([['tide_1c', 70], ['rock_3b', 70]]); await go('nebula', 'nebula_2');
await visit('lg_mantis_foe', 'foe'); ok(await yes(), 'duel starts'); await menu(); await shot('duel');
console.log(JSON.stringify(await ev(() => ({ lv: __b.foe().lv, st: G.statsOf(__b.foe()), can: __b.canCatch() }))));
await ev(() => { __b.foe().hp = 1; __b.foe().atkMul = 0.02; }); await fight('duelwin'); await read('duelwin');
ok((await step()) === 8 && await ev(() => G.legendMantis.restMs() > 0) && !(await ent('lg_mantis_foe')), 'knocked out: it leaves for a while');
await visit('lg_mantis_ring_nebula_2', 'away'); await visit('lg_mantis_yan');
await ev(() => { G.S.stats.wins += 2; }); ok(!!(await ent('lg_mantis_foe')), 'back after two other wins');
await team([['tide_1c', 70]]); await visit('lg_mantis_foe'); await yes(); await menu();
ok(await ev(() => { const f = __b.foe(); return Math.abs(f.hp / G.statsOf(f).hp - 0.85) < 0.02; }), 'it comes back hurt (85 %)');
await ev(() => { G.S.team.forEach((m) => { m.hp = 1; m.moves.forEach((v) => { v.id = 'c_growl'; }); }); }); await fight('duellose'); await read('duellose');
ok(await ev(() => G.sceneName === 'ship') && (await step()) === 8, 'lost: back in the med bay, story still open');
await ev(() => { const s = G.S.flags.lg_mantis_st; s.back = Date.now() - 1; });
await team([['tide_1c', 70], ['rock_3b', 70]]); await ev(() => { G.S.bag.capsule3 = 5; }); await go('nebula', 'nebula_2');
await visit('lg_mantis_foe'); await yes(); await menu();
await ev(() => { __b.foe().hp = 5; __b.foe().atkMul = 0.02; const r = Math.random; Math.random = () => 0.01; window.__r = r; });
await T.click('背包', { wait: 500, any: true }); await shot('throw'); await T.click('极光胶囊', { wait: 400, any: true }); await ev(() => { setTimeout(() => { Math.random = window.__r; }, 300); });
await until(() => G.sceneName !== 'battle', null, 40000); await page.waitForTimeout(300); await read('caught');
ok((await step()) === 9 && await quest(7) && await ev(() => G.S.team.concat(G.S.box).some((m) => m.sp === 'legend_mantis')), 'caught');
console.log('--- epilogue');
await visit('lg_mantis_yan', 'epilogue'); ok(await yes(), 'late bout starts'); await menu(); await shot('bout');
await ev(() => { __b.f.team.forEach((m) => { m.hp = 1; m.atkMul = 0.02; }); }); await fight('bout'); await read('bout_end');
ok((await step()) === 10 && await quest(8), 'story finished'); await page.mouse.move(20, 590); await page.waitForTimeout(300); await shot('closed_ring');
await ev(() => G.quests.openLog()); await page.waitForTimeout(400); await T.click('已完成', { wait: 300 }); await shot('log'); await T.esc();
await ev(() => { G.save(); G.load(); }); ok((await step()) === 10, 'state survives save and load');
console.log('errs', T.errs, bad ? bad + ' FAILED' : 'ALL OK'); await T.close(); process.exit(bad || T.errs.length ? 1 : 0);
