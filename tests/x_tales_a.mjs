// Plays the six stories of js/x_tales_a.js from first word to last reward with real clicks. usage: node tests/x_tales_a.mjs [v1 v2 m1 m2 p1 p2]
import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { launch, PREP, fightOut } from './play_lib.mjs';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'shots/tales_a'); fs.mkdirSync(DIR, { recursive: true });
const only = process.argv.slice(2), T = await launch(), wait = (ms) => T.page.waitForTimeout(ms);
await T.page.emulateMedia({ reducedMotion: 'reduce' }); await T.boot(PREP);
if (!(await T.ev(() => !!G.tales_a))) await T.page.addScriptTag({ url: '/js/x_tales_a.js' });
const shot = async (n) => { await T.page.screenshot({ path: path.join(DIR, n + '.png') }); };
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
const st = (id) => T.ev((i) => G.tales_a.step(i), id);
const reset = () => T.ev(() => {
  G.ui.clear(); const S = G.S; S.ta_tales = {}; S.flags = { ship_intro: 1, hint_props: 1 }; S.quests = {}; S.bag = { potion: 5, capsule2: 5 }; S.coins = 1000;
  S.team = [['moss_1a', 60], ['tide_1a', 60], ['flame_1a', 60], ['plain_2a', 20]].map(([s, l]) => { const m = G.makeMon(s, l); return m; }); S.box = [];
  for (const p in G.PLANETS) G.PLANETS[p].areas.forEach((a) => { a.maxWild = -1; });
});
const main = (ids) => T.ev((l) => { G.quests.evaluate(); G.quests.list.filter((q) => q.main && l.includes(q.id)).forEach((q) => { G.S.quests[q.id] = { p: 1, done: 1 }; }); }, ids);
const goArea = async (a, o) => { await T.ev(([a, o]) => { G.ui.clear(); G.go('world', Object.assign({ planet: a.split('_')[0], area: a }, o || {})); }, [a, o]); await wait(350); };
// leave the open dialogue(s) by clicking through; returns the text seen
async function talk() {
  let s = ''; for (let i = 0; i < 60; i++) {
    const d = await T.ev(() => { const w = document.querySelector('#ui .ui-dialog-wrap'); return w ? w.innerText.replace(/\s+/g, ' ') : null; });
    if (d == null) { await wait(60); if (!(await T.ev(() => !!document.querySelector('#ui .ui-dialog-wrap')))) return s; continue; }
    s += d + '\n'; await T.page.keyboard.press('Space'); await wait(25);
  } return s;
}
const ents = () => T.ev(() => { const w = G.worldState(); if (!w) return []; const o = []; G.worldExt.forEach((f) => o.push(...(f(w.planet.id, w.area.id, w.area) || []))); return o.filter((e) => e && e.x > 0).map((e) => ({ id: e.id, x: e.x, y: e.y, h: e.h, hw: e.hw, label: e.label, mark: e.mark })); });
// a real click on an entry, then wait until the player has walked up
async function tap(id, up) {
  const e = (await ents()).find((v) => v.id === 'ta_' + id); if (!e) { ok(false, 'entry missing ' + id); return ''; }
  await T.page.mouse.click(e.x, e.y - (up || Math.min(20, e.h / 2)));
  const hit = await T.ev(() => { const w = G.worldState(); return w && w.intent && w.intent.kind === 'ext' ? w.intent.ref.id : ''; });
  if (hit && hit !== e.id) ok(false, 'click on ' + id + ' reached ' + hit);
  for (let i = 0; i < 80; i++) { await wait(100); if (await T.ev(() => { const w = G.worldState(); return !w || !w.intent; })) break; }
  const d = await T.ev((q) => { const p = G.worldState() && G.worldState().player; return p ? Math.round(Math.hypot(p.x - q.x, p.y - q.y)) : 0; }, e); if (d > e.hw + 50) ok(false, `${id}: player stopped ${d}px away`);
  return '';
}
const press = async (t) => { await wait(80); const r = await T.click(t, { exact: true, wait: 150 }); ok(r === true, `choice "${t}"`); };
const walk = async (x, y, max = 60) => { await T.ev(([x, y]) => { const w = G.worldState(); w.path = w.T.nav.path(w.player, { x, y }); w.target = w.path[w.path.length - 1]; w.intent = null; }, [x, y]); for (let i = 0; i < max; i++) { await wait(80); if (await T.ev(() => { const w = G.worldState(); return !w || !w.path.length; })) return; } };
const fight = async (tag) => { await wait(200); ok(await T.ev(() => G.sceneName === 'battle'), 'battle starts: ' + tag + ' ' + (await T.ev(() => G.sceneParams.foes ? G.sceneParams.foes.map((m) => G.monName(m) + ' Lv.' + m.lv).join('/') : ''))); const n = await fightOut(T, 200, 'tales_' + tag); ok(n >= 0, 'battle ends'); await wait(300); };
const desc = async (id) => console.log('  log: ' + (await T.ev((i) => { const q = G.quests.get('ta_' + i); return q.desc + ' [' + G.quests.progress('ta_' + i) + '/' + q.goal + ']'; }, id)));
const done = async (id) => { await T.ev(() => G.quests.evaluate()); ok(await T.ev((i) => G.quests.isDone('ta_' + i), id), 'log entry complete: ' + id); };
const has = (n) => T.ev((n) => G.S.team.concat(G.S.box).some((m) => m.nick === n), n);

const PLAY = {
  async v1(end = 'a') {
    await goArea('verda_1'); await main(['m_launch']); await wait(300); await shot('v1_1_who'); await desc('v1');
    await tap('v1who'); await talk(); ok(await st('v1') === 1, 'accepted');
    await goArea('verda_2'); await shot('v1_2_sockets'); for (const i of [0, 1, 2]) { await tap('v1sock' + i, 5); await talk(); } ok(await st('v1') === 2, 'three sockets'); await desc('v1');
    for (const a of ['verda_2', 'verda_3']) { await goArea(a); const l = await T.ev((a) => G.tales_a.V1.trail.filter((q) => q[0] === a), a); let i = 0; for (const q of l) { if (++i === l.length) await shot('v1_3_trail_' + a); await walk(q[1], q[2]); } }
    ok(await st('v1') === 3, 'trail followed'); await shot('v1_4_nest'); await tap('v1mom'); await talk(); await fight('v1'); await talk(); ok(await st('v1') === 4, 'fight won'); await desc('v1');
    await goArea('verda_1'); await tap('v1who'); await talk(); await shot('v1_5_choice'); await press(end === 'a' ? '改路，让它们留下' : '把窝搬到安全的地方'); await talk(); ok(await st('v1') === 5, 'choice ' + end); await desc('v1');
    if (end === 'a') await goArea('verda_3'); else await goArea('verda_1'); await shot('v1_6_end_' + end); await tap('v1mom'); await talk(); await done('v1');
    ok(end === 'a' ? await has('小界') : await T.ev(() => G.itemCount('ta_mosscap') === 3), 'reward ' + end);
    await wait(400); await shot('v1_7_after_' + end); await tap('v1mom'); console.log('  after: ' + (await talk()).trim()); await goArea('verda_2'); await shot('v1_8_road_' + end);
  },
  async v2() {
    await T.ev(() => { G.S.team.unshift(G.S.team.splice(2, 1)[0]); }); // a flame creature leads
    await goArea('verda_2'); await main(['m_launch']); await wait(300); await shot('v2_1_who'); await tap('v2who'); await talk(); ok(await st('v2') === 1, 'accepted'); await desc('v2');
    await goArea('verda_3'); await T.page.mouse.click(900, 415); await wait(2500); ok((await T.ev(() => G.tales_a.R('v2').k || 0)) === 0, 'wrong order is ignored');
    for (const [x, y] of [[232, 530], [600, 535], [900, 415]]) { await T.page.mouse.click(x, y); await wait(300); console.log('  ' + (await talk()).trim().replace(/\n/g, ' | ')); }
    ok(await st('v2') === 2, 'riddle solved'); await goArea('verda_2'); await tap('v2who'); await talk(); ok(await st('v2') === 3, 'waits for the sea'); await desc('v2');
    await goArea('marea_3'); ok(!(await ents()).some((e) => e.id === 'ta_v2shell'), 'no shell before the guardian'); await T.ev(() => { G.setFlag('boss_verda'); G.setFlag('boss_marea'); }); await desc('v2');
    await goArea('marea_3'); await shot('v2_2_shell'); await tap('v2shell'); await talk(); ok(await st('v2') === 4, 'shell filled');
    await goArea('verda_3'); await tap('v2put'); await talk(); await walk(380, 494); await wait(3500); await walk(560, 480); await wait(1200); ok((await T.ev(() => G.tales_a.watch())) < 1, 'moving breaks the watch'); await walk(380, 494);
    for (let i = 0; i < 60 && (await st('v2')) === 4; i++) { await wait(700); if (i === 14) await shot('v2_3_watch'); } await talk(); ok(await st('v2') === 5, 'watch kept'); await wait(300); await shot('v2_4_light');
    await tap('v2lum'); await talk(); await fight('v2'); await talk(); ok(await st('v2') === 6, 'encounter'); await done('v2'); ok((await ents()).some((e) => e.id === 'ta_v2lum'), 'uncaught: still there');
    await tap('v2lum'); await talk(); await wait(200); await T.ev(() => { const f = G.sceneParams.foes[0]; G.addMon(f); G.endBattle({ win: false, ran: false, caught: f }); }); await wait(200); await talk(); ok(!(await ents()).some((e) => e.id === 'ta_v2lum'), 'caught: gone (luminous ' + (await T.ev(() => G.S.team.some((m) => m.lum))) + ')');
    await tap('v2hole'); console.log('  hollow: ' + (await talk()).trim().replace(/\n/g, ' | ')); await tap('v2hole'); console.log('  again: ' + (await talk()).trim().replace(/\n/g, ' | ')); await shot('v2_5_hollow');
  },
  async m1() {
    await T.ev(() => { G.setFlag('boss_verda'); }); await goArea('marea_1'); await main(['m_launch', 'm_firstwin', 'm_firstcatch', 'm_boss_verda']); await wait(300); await shot('m1_1_who'); await tap('m1who'); await talk(); await shot('m1_2_offer');
    await press('开始跑'); ok(await T.ev(() => !!G.tales_a.run()), 'run started'); await T.ev(() => { G.tales_a.run().t = 14.9; }); await wait(500); console.log('  fail: ' + (await talk()).slice(0, 60)); ok(await st('m1') === 1, 'time out → try again'); await tap('m1who'); await press('开始跑');
    const race = async (a) => { const L = await T.ev((a) => G.tales_a.LAMPS[a], a); let i = 0; for (const q of L) { await walk(q[0], q[1] + 6); if (++i === 4) { await shot('m1_3_run_' + a); console.log('   at lamp 4: ' + JSON.stringify(await T.ev(() => { const r = G.tales_a.run(); return r && { t: +r.t.toFixed(1), total: r.total }; }))); } } await wait(200); };
    await race('marea_1'); ok(await st('m1') === 2, 'seven lamps'); await talk(); await desc('m1'); await goArea('marea_2'); await race('marea_2'); ok(await st('m1') === 3, 'five at once'); await talk(); await wait(200); await shot('m1_4_boat');
    await tap('m1boat'); await talk(); ok(await st('m1') === 4, 'bottle seen'); await desc('m1'); await tap('m1boat'); await talk(); await T.ev(() => { G.S.bag.ore_tide = 3; }); await tap('m1boat'); await press('给它'); await talk(); ok(await st('m1') === 5 && await T.ev(() => G.itemCount('ore_tide') === 0), 'traded');
    await goArea('marea_1'); await tap('m1who'); await talk(); await done('m1'); ok(await has('拾浪'), 'shark joined'); await T.ev(() => { G.setFlag('boss_marea'); }); await main(['m_boss_marea']); await T.ev(() => G.quests.evaluate()); await tap('m1who'); await talk(); ok(await st('m1b') === 1, 'reply taken');
    await goArea('pyra_1'); await shot('m1_5_brother'); await tap('m1bro'); await talk(); ok(await st('m1b') === 2, 'reply read'); await goArea('marea_1'); await tap('m1who'); await talk(); await done('m1b');
  },
  async m2() {
    await T.ev(() => { G.setFlag('boss_verda'); }); await goArea('marea_1'); await main(['m_launch', 'm_firstwin', 'm_firstcatch', 'm_boss_verda']); await wait(300); await tap('m2who'); await talk(); await wait(150); await shot('m2_1_pick');
    for (const v of ['啾哨', '汐龙仔', '芽芽甲']) { await T.click(v, { wait: 200 }); await talk(); await wait(100); } ok(await st('m2') === 2, 'three voices'); await shot('m2_2_stage'); await tap('m2who'); await talk();
    const sing = async (tag, wrong) => { for (let r = 0; r < 4; r++) { for (let i = 0; i < 80; i++) { await wait(150); if (await T.ev(() => { const s = G.tales_a.song(); return !s || s.mode === 'you'; })) break; } const s = await T.ev(() => G.tales_a.song() && G.tales_a.song().seq); if (!s) return; if (r === 0) await shot('m2_3_' + tag);
      if (wrong) { wrong = 0; await tap('m2s' + ((s[0] + 1) % 3)); ok(await T.ev(() => G.tales_a.song().mode === 'play'), 'wrong note → replay'); r--; continue; }
      for (const k of s) await tap('m2s' + k); const d = await talk(); if (!d) return; } };
    await sing('rehearse', 1); ok(await st('m2') === 3, 'rehearsed'); await talk(); await desc('m2'); await T.ev(() => { G.setFlag('boss_pyra'); }); await tap('m2who'); await talk(); await wait(100); await T.click('火绒狐', { wait: 200 }); await talk(); ok(await st('m2') === 4, 'fire voice'); await tap('m2who'); await talk();
    await sing('concert'); await wait(1500); await shot('m2_4_show'); await wait(1500); await talk(); await done('m2'); ok(await T.ev(() => G.itemCount('ta_songcap') === 2), 'song capsules');
  },
  async p1() {
    await T.ev(() => { G.setFlag('boss_verda'); G.setFlag('boss_marea'); }); await goArea('pyra_1'); await main(['m_launch', 'm_firstwin', 'm_firstcatch', 'm_boss_verda', 'm_boss_marea']); await wait(300); await shot('p1_1_who'); await tap('p1who'); await talk(); ok(await st('p1') === 1, 'accepted'); await wait(200); await shot('p1_2_moths');
    for (const a of ['pyra_1', 'pyra_2']) { await goArea(a); if (a === 'pyra_2') await shot('p1_3_valley'); const L = await T.ev((a) => G.tales_a.MOTH.map((m, i) => [m[0], i]).filter((m) => m[0] === a).map((m) => m[1]), a); for (const i of L) { await tap('p1m' + i, 30); await tap('p1m' + i, 30); } } await talk(); ok(await st('p1') === 2, 'five moths');
    await goArea('pyra_1'); await tap('p1who'); await talk(); ok(await st('p1') === 3, 'fire will not stay'); await desc('p1'); await goArea('pyra_2'); await T.ev(() => { G.S.team.unshift(G.S.team.splice(1, 1)[0]); }); await tap('p1fei'); await talk(); await press('来！'); await fight('p1'); await talk(); ok(await st('p1') === 4, 'duel won');
    await goArea('pyra_1'); await shot('p1_4_return'); await tap('p1pot'); await talk(); await done('p1'); ok(await T.ev(() => G.itemCount('ta_soup') === 2), 'soup'); await wait(300); await shot('p1_5_lit'); await tap('p1pot'); console.log('  stove: ' + (await talk()).trim().replace(/\n/g, ' | '));
  },
  async p2() {
    await T.ev(() => { ['verda', 'marea', 'pyra'].forEach((p) => G.setFlag('boss_' + p)); }); await goArea('pyra_3'); await main(['m_launch', 'm_firstwin', 'm_firstcatch', 'm_boss_verda', 'm_boss_marea']); await wait(300); await shot('p2_1_who'); await tap('p2who'); await talk(); ok(await st('p2') === 1, 'accepted');
    await goArea('pyra_2'); await shot('p2_2_find'); await tap('p2find'); await talk(); await press('请汐龙仔帮忙'); await talk(); ok(await st('p2') === 2, 'watered');
    // leaving without it: it stays behind
    await T.ev(() => { G.worldState().player.x = 700; G.worldState().player.y = 500; }); await wait(200);
    await goArea('pyra_3', { x: 200, y: 420 }); ok(await T.ev(() => G.tales_a.cub().area === 'pyra_2'), 'left behind → waits in the valley'); await goArea('pyra_2', { x: 300, y: 480 });
    let mx = 0, t0 = Date.now(), snapped = 0; const goal = [[420, 430], [560, 400], [634, 380], [650, 480], [720, 500], [810, 500]];
    for (const q of goal) for (let i = 0; i < 200; i++) { const s = await T.ev((q) => { const w = G.worldState(), c = G.tales_a.cub(); if (!w || !c || w.area.id !== 'pyra_2') return null; const p = w.player, d = Math.hypot(p.x - c.x, p.y - c.y), g = G.t % 9, blow = g < 3.6; if (d > 80 || (blow && d > 50) || blow) { w.path = []; w.target = null; } else if (!w.path.length) { w.path = w.T.nav.path(p, { x: q[0], y: q[1] }).slice(0, 1); w.target = w.path[0]; } return { d: Math.hypot(p.x - q[0], p.y - q[1]), heat: c.heat, blow }; }, q); if (!s) break; mx = Math.max(mx, s.heat); if (s.blow && !snapped++) await shot('p2_3_gust'); if (s.d < 14) break; await wait(60); }
    console.log(`  crossing took ${((Date.now() - t0) / 1000).toFixed(1)}s, hottest ${mx.toFixed(0)}`); for (let i = 0; i < 40 && (await T.ev(() => G.tales_a.cub() && Math.hypot(G.tales_a.cub().x - G.worldState().player.x, G.tales_a.cub().y - G.worldState().player.y))) > 60; i++) await wait(100);
    await walk(884, 530); await wait(600); ok(await T.ev(() => G.worldState().area.id === 'pyra_3' && G.tales_a.cub() && G.tales_a.cub().area === 'pyra_3'), 'came along to the crater'); await shot('p2_4_arrive'); await walk(260, 430); for (let i = 0; i < 40 && (await st('p2')) === 2; i++) await wait(100); await talk(); ok(await st('p2') === 3, 'reached the spring'); await wait(300); await shot('p2_5_asleep'); await tap('p2who'); await talk(); await desc('p2');
    await T.ev(() => { G.setFlag('boss_volta'); }); await tap('p2bed', 6); await talk(); await done('p2'); ok(await has('归雨'), 'joined'); await wait(300); await shot('p2_6_oasis'); await tap('p2spot', 6); console.log('  oasis: ' + (await talk()).trim().replace(/\n/g, ' | '));
  },
};
for (const id of Object.keys(PLAY)) { if (only.length && !only.includes(id)) continue; console.log('== ' + id); await reset(); await PLAY[id](); if (id === 'v1') { console.log('== v1 (other ending)'); await reset(); await PLAY.v1('b'); } }
// an old save without any story state loads and shows the stories as not started
await T.ev(() => { G.ui.clear(); delete G.S.ta_tales; G.save(); }); ok(await T.ev(() => G.load() && G.tales_a.step('v1') === 0 && !!G.quests.get('ta_v1').desc), 'old save');
await T.ev(() => { G.go('ship', { room: 'bridge' }); G.quests.openLog(); }); await wait(300); await shot('log');
console.log(fails ? `${fails} FAILED` : 'ALL PASSED', 'errs', T.errs); await T.close(); process.exit(fails || T.errs.length ? 1 : 0);
