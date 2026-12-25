// Plays the five resident side stories of 霆云星 / 嶙峋星 (js/x_tales_b.js) to the end with real clicks on the canvas and the dialogue box.
// node tests/x_tales_b.mjs [v1,v2,v2b,v3,t1,t2]   screenshots: tests/shots/tales_b/
import { launch, PREP } from './play_lib.mjs';
import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'shots/tales_b'); fs.mkdirSync(DIR, { recursive: true });
const only = (process.argv[2] || 'v1,v2,v2b,v3,t1,t2').split(','), T = await launch(), P = T.page;
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + m); };
const shot = (n) => P.screenshot({ path: path.join(DIR, n + '.png') }), wait = (ms) => P.waitForTimeout(ms);
const gt = async (ms) => { const t0 = await T.ev(() => G.t); for (let i = 0; i < 400 && (await T.ev(() => G.t)) - t0 < ms / 1000; i++) await wait(40); }; // wait in game time: a loaded machine runs slower than the clock
const S = (k) => T.ev((k) => G.talesB.tale(k), k), step = async (k, n) => ok((await S(k)).s === n, `${k} step ${n} (is ${(await S(k)).s})`);
const seen = [];
async function boot() { // fresh game, strong team, script loaded after the core files unless index.html already has it
  await T.boot(() => G.resetSave()); await T.ev(PREP);
  if (!(await T.ev(() => !!G.talesB))) await P.addScriptTag({ url: '/js/x_tales_b.js' });
  await T.ev(() => { G.S.team = [['moss_1c', 60], ['tide_1c', 60], ['flame_1c', 60]].map(([s, l]) => G.makeMon(s, l)); G.S.flags.hint_props = 1; G.S.flags.boss_pyra = 1; ['verda', 'marea', 'pyra'].forEach((p) => { G.S.flags['boss_' + p] = 1; G.S.flags['young_' + p] = 1; }); });
}
const go = async (area) => { await T.ev((a) => G.go('world', { planet: a.split('_')[0], area: a }), area); await wait(500); };
const spot = async (x, y) => { await T.ev(([x, y]) => { const st = G.worldState(), q = st.T.nav.nearest(x, y); st.player.x = q.x; st.player.y = q.y; st.path = []; st.c.wild = []; st.c.pending = []; }, [x, y]); };
const ent = (id) => T.ev((id) => { const st = G.worldState(); for (const f of G.worldExt) for (const e of f(st.planet.id, st.area.id, st.area) || []) if (e && e.id === id) return { x: e.x, y: e.y, h: e.h, label: e.label, mark: e.mark }; return null; }, id);
async function tap(id, max = 9000) { // walk to an entry with a real click and wait until something happened
  const e = await ent(id); if (!e) { ok(false, 'entry ' + id + ' present'); return; }
  await T.ev(() => { G.worldState().c.wild = []; }); await P.mouse.click(e.x, e.y - Math.min(20, e.h / 2)); const t0 = Date.now();
  while (Date.now() - t0 < max) { await wait(60); if (await T.ev(() => G.ui.isBlocking() || G.sceneName !== 'world' || !G.worldState().intent)) break; } await wait(80);
}
async function read(tag) { // read a dialogue to the end; returns its lines
  const out = []; for (let i = 0; i < 80; i++) {
    const v = await T.ev(() => { const d = document.querySelector('#ui .ui-dialog-wrap'); return d ? d.querySelector('.ui-dialog').getAttribute('aria-label') : null; });
    if (v == null) { await wait(160); if (!(await T.ev(() => !!document.querySelector('#ui .ui-dialog-wrap')))) break; continue; }
    if (out[out.length - 1] !== v) { out.push(v); if (tag && out.length === 2) { await P.keyboard.press('Enter'); await shot(tag); } }
    await P.keyboard.press('Enter'); await wait(30);
  } seen.push(...out); return out;
}
async function fight(tag, mayLose) { // the battle itself really runs (AI foes, our moves); a strong team keeps it short
  await wait(1200); const sc = await T.ev(() => G.sceneName); ok(sc === 'battle', tag + ' battle started'); if (sc !== 'battle') return;
  const foes = await T.ev(() => G.sceneParams.foes.map((m) => (m.nick || '') + G.SPECIES[m.sp].name + ' Lv' + m.lv + (m.lum ? ' lum' : ''))); console.log('       foes: ' + foes.join(', ')); await wait(1500); await shot(tag);
  for (let i = 0; i < 420; i++) {
    if ((await T.ev(() => G.sceneName)) !== 'battle') break;
    const l = await T.ev(() => [...document.querySelectorAll('#ui button')].filter((b) => b.offsetWidth && !b.disabled && b.getBoundingClientRect().y > 100).map((b) => b.innerText.trim())), mv = l.find((x) => /PP/.test(x));
    if (await P.getByText('派出下一只星灵').count()) { const r = P.locator('.bt-pop .bt-row:not(.dis)').first(); if (await r.count()) await r.click(); await wait(400); continue; }
    if (l.includes('不学')) { await T.click('不学', { wait: 400 }); continue; } // the "learn a new move" question
    if (mv) await T.click(mv.split('\n')[0], { wait: 200 }); else if (l.includes('技能')) await T.click('技能', { exact: true, wait: 120 }); else { const k = l.find((x) => /继续|确定|离开|下一/.test(x)); if (k) await T.click(k, { wait: 200 }); else await T.clickXY(480, 520, 150); }
  } const at = await T.ev(() => G.sceneName); ok(at === 'world' || (mayLose && at === 'ship'), tag + ' ended in ' + at); await wait(300);
}
const pick = async (t) => { const r = await T.click(t, { wait: 250 }); ok(r === true, 'choose ' + t); };
const quest = async (id) => { const d = await T.ev((id) => { const q = G.quests.get('tb_' + id); return { done: G.quests.isDone('tb_' + id), desc: q.desc, open: !q.req.length }; }, id); return d; };
const done = async (id) => { const q = await quest(id); ok(q.done, `log entry ${id} completed`); };
const says = async (id) => console.log('       log: ' + (await quest(id)).desc);

const RUN = {
  async v1() {
    await boot(); ok(!(await quest('v1')).open, 'log hidden before the planet is visited'); await go('volta_1'); ok((await quest('v1')).open, 'log shown after landing'); await says('v1'); await spot(600, 430); await wait(3300); await shot('v1_0');
    await tap('tb_keeper'); await read('v1_talk'); await step('v1', 1); await says('v1');
    await tap('tb_coil'); ok(!!(await T.ev(() => G.talesB.runtime().dash)), 'spark taken'); await wait(400); await shot('v1_dash'); await gt(10200); ok(!(await T.ev(() => G.talesB.runtime().dash)), 'spark dies after ten seconds');
    await tap('tb_coil'); await tap('tb_lamp1'); ok((await T.ev(() => G.talesB.runtime().dash.n)) === 0, 'wrong lamp refused'); await gt(9500); await tap('tb_coil'); for (const i of [0, 1, 2]) await tap('tb_lamp' + i); await step('v1', 2);
    await tap('tb_keeper'); await read(); await wait(300); // lamp signals: one wrong answer first, then right
    const flash = async (code) => { for (let i = 0; i < 60 && !(await P.getByText('照样回给他们').count()); i++) await wait(150); for (const c of code) { await T.click(c === '1' ? '长' : '短', { wait: 160 }); } };
    await shot('v1_signal'); await flash('000'); await wait(1900); const sig = await T.ev(() => G.talesB.SIGNAL.map((x) => x[0])); for (const c of sig) { await flash(c); await wait(1100); if (c === sig[0]) await shot('v1_signal2'); await wait(1600); }
    await read(); await step('v1', 3); await spot(500, 520); await wait(300); await shot('v1_ship'); await tap('tb_skiff'); await read(); await step('v1', 4); await tap('tb_keeper'); await read(); await step('v1', 5); await T.ev(() => { delete G.S.bag.ore_bolt; }); await tap('tb_skiff'); await read(); await step('v1', 5);
    await T.ev(() => G.addItem('ore_bolt', 3)); const n = await T.ev(() => G.S.team.length + G.S.box.length); await tap('tb_skiff'); await read(); await step('v1', 6);
    const m = await T.ev(() => { const m = G.S.team.concat(G.S.box).find((m) => m.nick === '一〇九'); return m && [m.sp, m.lv, m.lum, m.iv]; }); ok(m && m[2] === 1 && (await T.ev(() => G.S.team.length + G.S.box.length)) === n + 1, 'companion joined ' + m); ok((await T.ev(() => G.itemCount('ore_bolt'))) === 1, 'two ores used'); await done('v1'); await wait(3500); await shot('v1_end'); await tap('tb_keeper'); await read();
  },
  async v2(end = 'a') {
    await boot(); await go('volta_2'); await spot(330, 470); await wait(3300); await shot('v2_0' + end); await tap('tb_recorder'); await read(); await step('v2', 1); await says('v2'); for (const i of [0, 1, 2]) await tap('tb_fluff' + i); await go('volta_1'); await wait(200); await shot('v2_fluff'); await tap('tb_fluff0'); await tap('tb_fluff1'); ok((await S('v2')).f.length === 5, 'five fluffs');
    await go('volta_3'); await spot(520, 470); await wait(200); await shot('v2_reed'); await tap('tb_reed'); await read(); await fight('v2_reedfight'); await read(); ok((await S('v2')).reed === 1, 'reed'); await says('v2'); await T.ev(() => { G.S.flags.boss_volta = 1; G.S.flags.young_volta = 1; });
    await go('terron_2'); await spot(800, 420); await wait(200); await shot('v2_slates'); await tap('tb_slates'); await shot('v2_choose'); await pick('左边那片'); await read(); await pick('中间那片'); await read(); ok((await S('v2')).stone === 1, 'stone');
    await go('volta_2'); await spot(330, 470); await tap('tb_recorder'); await read('v2_tape'); await step('v2', 2); await go('volta_3'); await spot(400, 500); await T.ev(() => { G.worldState().c.wild = []; }); await shot('v2_elder'); await P.mouse.click(258, 400); await wait(1800); await read(); await wait(300); await read(); await shot('v2_ending' + end);
    await pick(end === 'a' ? '留给他一个人听' : '接上天线'); await read(); await step('v2', 3); await done('v2');
    if (end === 'a') { ok((await T.ev(() => G.itemCount('tb_pendant'))) === 1, 'pendant'); const h = await T.ev(() => { const m = G.S.team[0]; m.hp = 1; m.status = 'para'; G.emit('battleEnd', { win: true, foes: [] }); return [m.hp, m.status]; }); ok(h[0] > 1 && !h[1], 'pendant heals ' + h); }
    else { await go('volta_2'); await spot(330, 470); await wait(200); await tap('tb_recorder'); await read(); ok((await S('v2')).l === 1, 'first letter'); await tap('tb_recorder'); await read(); ok((await S('v2')).l === 1, 'next letter waits for wins'); await T.ev(() => { G.S.stats.wins += 4; }); await tap('tb_recorder'); await read(); ok((await S('v2')).l === 2, 'second letter'); }
  },
  v2b: () => RUN.v2('b'),
  async v3() {
    await boot(); await go('volta_2'); await spot(740, 480); await wait(3300); await shot('v3_0'); await tap('tb_chaser'); await read(); await fight('v3_fight1'); await read(); await step('v3', 2); const keep = await T.ev(() => { const t = G.S.team; G.S.team = t.filter((m) => G.SPECIES[m.sp].el[0] !== 'moss'); window.__t = t; return t.length; }); await tap('tb_chaser'); await read(); await step('v3', 2);
    await T.ev(() => { G.S.team = window.__t; }); await tap('tb_chaser'); await read('v3_bring'); await step('v3', 3); await go('volta_3'); await spot(460, 450); await wait(300); await shot('v3_ring'); await tap('tb_chaser'); await read(); await tap('tb_ring'); await gt(3800); ok(!!(await T.ev(() => G.talesB.runtime().hold)), 'counting'); await shot('v3_count'); await P.mouse.click(480, 440); await wait(500); ok(!(await T.ev(() => G.talesB.runtime().hold)), 'moving breaks the count'); await step('v3', 3);
    await wait(900); await tap('tb_ring'); await gt(9800); await wait(1200); await read(); await step('v3', 4); await shot('v3_4'); await tap('tb_chaser'); await read(); await pick('下次吧'); await tap('tb_chaser'); await read(); await pick('来吧'); await fight('v3_fight2'); await read(); await step('v3', 5); await done('v3'); await T.ev(() => { G.S.team.forEach((m) => { m.lv = 60; m.exp = G.expFor(60); m.iv = 31; }); G.healAll(); }); await tap('tb_chaser'); await read(); await pick('来吧'); await fight('v3_rematch', true); await read();
  },
  async t1() {
    await boot(); await go('terron_1'); await spot(620, 480); await wait(3300); await shot('t1_0'); await tap('tb_mate'); await read(); await step('t1', 1); await go('terron_2'); await spot(520, 575); await wait(200); await shot('t1_stones'); await tap('tb_stone0'); await read(); await step('t1', 1); await tap('tb_stone1'); await read(); await step('t1', 2);
    const f = () => T.ev(() => { const r = G.talesB.runtime().fol, p = G.worldState().player; return r && { a: r.area, x: r.x, y: r.y, c: r.curled, lead: r.lead, d: Math.hypot(r.x - p.x, r.y - p.y) }; }), walk = async (x, y, ms) => { // a click on bare ground, at or near the wanted point: other modules put clickable things in these areas too
      await T.ev(() => { G.worldState().c.wild = []; }); let at = [x, y]; for (const [dx, dy] of [[0, 0], [0, 22], [0, -22], [30, 0], [-30, 0], [0, 44], [0, -44], [60, 20], [-60, 20], [0, 70]]) { const q = [x + dx, Math.min(570, y + dy)]; await P.mouse.move(q[0], q[1]); await wait(60); if (await T.ev(() => { const h = G.worldState().hover; return !h || h.ref.id === 'tb_walker'; })) { at = q; break; } }
      await P.mouse.click(at[0], at[1]); await gt(ms); };
    await walk(600, 540, 1600); await walk(604, 420, 1500); await shot('t1_follow'); await walk(140, 430, 3400); let q = await f(); ok(q.c, 'rolls up when left behind ' + Math.round(q.d)); await shot('t1_curled'); await walk(q.x, q.y - 14, 3000); await wait(300); q = await f(); ok(!q.c, 'follows again');
    for (let i = 0; i < 14 && (await f()).a === 'terron_2'; i++) { const p = await T.ev(() => G.worldState().player.x); if (p > 200) await walk(Math.max(180, p - 130), 488, 1900); else await walk(76, 420, 2000); } q = await f(); ok(q.a === 'terron_1' && (await T.ev(() => G.worldState().area.id)) === 'terron_1', 'came along to terron_1'); await shot('t1_home');
    for (const x of [780, 740]) { await walk(x, 480, 2600); } await shot('t1_mate'); await tap('tb_mate'); await read(); await step('t1', 3); await says('t1');
    await go('terron_3'); await wait(300); await shot('t1_lead'); let n = 0; for (let i = 0; i < 60 && (await S('t1')).s === 3; i++) { if (await T.ev(() => G.ui.isBlocking())) { await shot('t1_stop' + n++); await read(); continue; } q = await f(); if (q && q.d > 70) await T.ev((q) => { const st = G.worldState(); st.c.wild = []; }, q); if (q) await walk(q.x - 35, Math.min(565, q.y + 12), 700); }
    await read(); await step('t1', 4); ok(n >= 3, 'stops on the way: ' + n); await go('terron_1'); await tap('tb_mate'); await read(); await step('t1', 5); await done('t1'); ok((await T.ev(() => G.itemCount('tb_map'))) === 1, 'map'); for (const a of ['terron_2', 'volta_2', 'verda_2']) { await go(a); await wait(3500); await shot('t1_map_' + a); } await T.ev(() => G.panels.bag && G.panels.bag()); await wait(300); await shot('t1_bag'); 
  },
  async t2() {
    await boot(); await go('terron_2'); await spot(300, 440); await wait(3300); await shot('t2_0'); await tap('tb_listener'); await read(); await step('t2', 1); await tap('tb_slab'); await shot('t2_rub'); await read(); await spot(620, 540); await shot('t2_slab2'); await go('terron_1'); await spot(500, 480); await shot('t2_slab1'); await tap('tb_slab'); await read(); await says('t2'); await go('terron_3'); await spot(600, 520); await shot('t2_slab3'); await tap('tb_slab'); await read(); await step('t2', 2); await says('t2');
    const pil = { e0: [210, 340], e1: [210, 480], e2: [330, 340], e3: [340, 475] }, hit = async (k) => { await T.ev(() => { G.worldState().c.wild = []; }); await P.mouse.click(...pil[k]); await wait(700); }; await wait(200);
    await hit('e2'); await hit('e1'); ok((await T.ev(() => G.talesB.runtime().seq)) === 0, 'wrong pillar resets'); for (const k of ['e2', 'e3', 'e1']) await hit(k); await shot('t2_pillars'); await hit('e0'); await wait(1300); await read(); await step('t2', 3); await spot(420, 470); await wait(200); await shot('t2_well'); await tap('tb_well'); await read(); await fight('t2_fight'); await read(); await step('t2', 4);
    await go('terron_2'); await tap('tb_listener'); await read(); await step('t2', 5); await done('t2'); await says('t2'); ok(!(await quest('t3')).open, 't3 waits for the 穹风星 guardian'); await T.ev(() => { G.S.flags.boss_aeris = 1; }); await spot(300, 440); await wait(100); await tap('tb_listener'); await read(); await step('t3', 1); await go('terron_3'); await spot(400, 470); await tap('tb_well'); await read(); await step('t3', 2); await done('t3');
    await tap('tb_well'); const l = await read(); ok(/再赢/.test(l.join('')), 'well needs rest'); await T.ev(() => { G.S.stats.wins += 3; }); await tap('tb_well'); await read(); await fight('t2_again');
  },
};
for (const k of only) { console.log('== ' + k); try { await RUN[k](); } catch (e) { bad++; console.log('  THROW ' + e.stack); await shot('fail_' + k); } }
// saved state survives a reload, and an old save without it is "not started"
await T.ev(() => G.save()); const before = await T.ev(() => JSON.stringify(G.S.flags.tb_tales)), back = await T.ev(() => { G.load(); return JSON.stringify(G.S.flags.tb_tales); }); ok(before === back, 'state survives save and load'); ok(await T.ev(() => { delete G.S.flags.tb_tales; return G.talesB.tale('v1').s === 0; }), 'missing state = not started');
console.log('errs', T.errs, bad ? `FAILED ${bad}` : 'ALL OK'); await T.close(); process.exit(bad || T.errs.length ? 1 : 0);
