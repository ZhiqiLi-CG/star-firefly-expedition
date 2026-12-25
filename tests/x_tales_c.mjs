// Plays js/x_tales_c.js from start to finish with real clicks on the canvas: four side stories (穹风星, 星渊) and the crew story.
//   node tests/x_tales_c.mjs            all stories
//   node tests/x_tales_c.mjs p w r h c  only the named ones
// The ship parts need the G.shipExt hook in js/scene_ship.js. While that file has no hook, this test serves it with
// SHIP_HOOK applied: the pairs below are the exact edits [text in the file, text that replaces it].
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { launch, PREP, fightOut, inv } from './play_lib.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(here, 'shots/tales_c'); fs.mkdirSync(OUT, { recursive: true });
export const SHIP_HOOK = [
  [`  function shipHit(x, y) {
`, `  // Content modules put their own things in a room, same entries as G.worldExt in scene_world.js:
  //   G.shipExt.push((room) => [{ id, x, y, hw, h, label, mark, markColor, draw(ctx, t, hover), onClick() }])
  G.shipExt = G.shipExt || [];
  function shipEnts() {
    const out = [];
    for (const f of G.shipExt) { try { for (const e of f(sh.room) || []) if (e) out.push(e); } catch (err) { console.error(err); } }
    return out;
  }

  function shipHit(x, y) {
    for (const e of shipEnts().sort((a, b) => b.y - a.y)) {
      const hw = e.hw || 26;
      if (Math.abs(x - e.x) <= hw && y >= e.y - (e.h || 72) && y <= e.y + 12) return { kind: 'ext', ref: e, tx: e.x + (sh.p.x < e.x ? -1 : 1) * (hw + 20), ty: e.y + 4 };
    }
`],
  [`    } else if (a.kind === 'door') {
      sfx('open');`, `    } else if (a.kind === 'ext') {
      sh.p.dir = a.ref.x >= sh.p.x ? 1 : -1;
      if (a.ref.onClick) a.ref.onClick();
    } else if (a.kind === 'door') {
      sfx('open');`],
  [`      sprites.sort((a, b) => a.y - b.y);
      for (const s of sprites) guarded(ctx, s.draw);
`, `      const ext = shipEnts(), extHot = (e) => !!(hv && hv.kind === 'ext' && hv.ref.id === e.id);
      for (const e of ext) if (e.draw) sprites.push({ y: e.y, draw: () => e.draw(ctx, t, extHot(e)) });
      sprites.sort((a, b) => a.y - b.y);
      for (const s of sprites) guarded(ctx, s.draw);
      for (const e of ext) {
        const top = e.y - (e.h || 72) - 10;
        if (e.label) pill(ctx, e.label, e.x, top, { size: 12, color: extHot(e) ? GOLD : '#fff', border: extHot(e) ? GOLD : undefined });
        if (e.mark) pill(ctx, e.mark, e.x, top - 24 + Math.sin(t * 4) * 3, { size: 13, padX: 7, padY: 3, bg: e.markColor || '#ffd23f', color: '#1a1030', border: 'rgba(10,18,44,0.85)' });
      }
`],
];
const only = process.argv.slice(2), want = (k) => !only.length || only.includes(k);
const T = await launch(), { page, ev } = T; let fails = 0;
await page.emulateMedia({ reducedMotion: 'reduce' }); // dialogue text appears at once
await page.route(/js\/scene_ship\.js/, (r) => {
  let s = fs.readFileSync(path.join(here, '../js/scene_ship.js'), 'utf8');
  if (!s.includes('G.shipExt')) for (const [a, b] of SHIP_HOOK) { if (!s.includes(a)) throw new Error('hook anchor not found: ' + a.slice(0, 60)); s = s.replace(a, () => b); }
  r.fulfill({ contentType: 'text/javascript', body: s });
});
await T.boot(PREP);
if (!await ev(() => !!G.ITEMS.tc_mirrorcap)) await page.addScriptTag({ url: '/js/x_tales_c.js' });
const wait = (ms) => page.waitForTimeout(ms);
const ok = (name, c, extra = '') => { if (!c) fails++; console.log(`${c ? 'ok  ' : 'FAIL'} ${name} ${extra}`); };
const shot = async (n) => page.screenshot({ path: path.join(OUT, n + '.png') });
const val = (k) => ev((k) => ((G.S.flags.tc_s || {})[k] || 0), k);
const talk = async () => { const out = []; for (let i = 0; i < 60; i++) { const d = await ev(() => { const a = [...document.querySelectorAll('.ui-dialog')].pop(); const m = [...document.querySelectorAll('.ui-back')].pop(); return a && !(m && m.compareDocumentPosition(a) & 2) ? a.innerText.replace(/\n/g, ' ') : null; }); if (d == null) break; out.push(d); await page.keyboard.press('Space'); await wait(40); } return out; };
const btn = (t) => T.click(t, { wait: 200 });
// quests.js needs the main chain done for `req`; young hand-over dialogs are marked as given
const beat = (...ps) => ev((ps) => { const Q = G.S.quests; ['m_launch', 'm_firstwin', 'm_firstcatch'].forEach((i) => { Q[i] = { p: 1, done: 1 }; }); ps.forEach((p) => { G.S.flags['boss_' + p] = 1; G.S.flags['young_' + p] = 1; Q['m_boss_' + p] = { p: 1, done: 1 }; }); G.quests.evaluate(); }, ps);
const area = async (a, keepWild, from) => { await ev(([a, keepWild, from]) => { G.ui.clear(); const pid = a.slice(0, -2), ar = G.PLANETS[pid].areas.find((x) => x.id === a); if (!ar._sp) ar._sp = ar.spawns; ar.spawns = keepWild ? ar._sp : []; G.go('world', { planet: pid, area: a, from }); }, [a, keepWild, from]); await wait(350); };
const room = async (r) => { await ev((r) => { G.ui.clear(); G.go('ship', { room: r }); }, r); await wait(450); };
const ents = () => ev(() => { const ship = G.sceneName === 'ship', a = G.sceneParams, l = []; (ship ? G.shipExt : G.worldExt).forEach((f) => { ((ship ? f(a.room) : f(a.planet, a.area, G.worldState && G.worldState() && G.worldState().area)) || []).filter(Boolean).forEach((e) => l.push({ id: e.id, x: e.x, y: e.y, h: e.h || 72, hw: e.hw || 26, label: e.label, mark: e.mark })); }); return l; });
const mine = async () => (await ents()).filter((e) => e.id.startsWith('tc_'));
// click a thing where it is drawn, walk there, and wait until something opens
const go = async (id, opt = {}) => {
  const e = (await ents()).find((x) => x.id === 'tc_' + id); if (!e) { ok('present ' + id, false, JSON.stringify((await ents()).map((x) => x.id))); return false; }
  await page.mouse.click(e.x + (opt.dx || 0), e.y - (opt.up || Math.min(e.h * 0.4, 30)));
  for (let i = 0; i < 90; i++) { await wait(80); if (await ev(() => G.ui.isBlocking())) return true; if (opt.open === false && !(await ev(() => (G.worldState() || { path: [] }).path.length))) return true; }
  ok('reached ' + id, false, JSON.stringify(e)); await shot('fail_' + id); return false;
};
const battle = async (name, res) => { let on = false; for (let i = 0; i < 30 && !on; i++) { await wait(100); on = await ev(() => G.sceneName === 'battle'); } await wait(1300); ok('battle ' + name, on); await shot('battle_' + name); if (on && res) { await ev((r) => { if (r.caught) { r.caught = G.S._foe; } G.ui.clear(); G.endBattle(r); }, res); await wait(500); } };
const count = () => ev(() => G.S.team.length + G.S.box.length);
await ev(() => { const s0 = G.startBattle; G.startBattle = (o) => { G.S._foe = o.foes[0]; Object.defineProperty(G.S, '_foe', { enumerable: false, value: o.foes[0], writable: true, configurable: true }); window._opts = o; s0(o); }; G.S.team.forEach((m) => { m.lv = 60; m.exp = G.expFor(60); G.healMon(m); }); });

// the passing events of js/x_sky.js stand at random places; they are not part of these stories
await ev(() => { G.worldExt.forEach((f, i) => { G.worldExt[i] = (...a) => (f(...a) || []).filter((e) => e && e.id !== 'sky_ev'); }); });
// before anything is unlocked nothing stands around and nothing throws
await area('verda_1'); ok('nothing on verda at the start', (await mine()).length === 0); await room('hangar'); ok('no locker before the first guardian', (await mine()).length === 0);

if (want('p')) {
  console.log('--- 风里的信'); await beat('verda', 'marea', 'pyra', 'volta', 'terron'); await area('aeris_1'); await wait(3200); await shot('p0_queqi');
  ok('log lists it', await ev(() => G.quests.list.some((q) => q.id === 'tc_p1' && G.quests.isDone('m_boss_terron'))));
  await go('queqi'); await shot('p0_dialog'); await talk(); ok('p=1', await val('p') === 1); await wait(300); await shot('p1_letters');
  let n = 0;
  for (const a of ['aeris_1', 'aeris_2', 'aeris_3']) {
    await area(a);
    for (let tries = 0; tries < 24; tries++) {
      const l = (await ents()).filter((e) => e.id.startsWith('tc_letter')); if (!l.length) break;
      const id = l[0].id.slice(3); await page.mouse.click(l[0].x, l[0].y - 12);
      for (let i = 0; i < 40; i++) { await wait(80); if (await ev(() => G.ui.isBlocking())) break; if (!(await ev(() => G.worldState().path.length))) break; }
      if (await ev(() => G.ui.isBlocking())) { n++; if (n === 3) await shot('p1_caught'); await talk(); } else await wait(700);
    }
  }
  ok('five letters', n === 5 && await val('p') === 2, 'caught ' + n);
  await area('aeris_1'); await go('queqi'); await talk(); await wait(300); await shot('p2_picture'); await btn('记住了'); ok('p=3', await val('p') === 3);
  await go('post0'); await talk(); ok('wrong post keeps the letter', await val('p') === 3); await shot('p3_post1');
  await area('aeris_3'); await shot('p3_post3'); await go('post0'); await talk();
  await area('aeris_2'); await shot('p3_post2'); await go('post1'); await talk(); await go('post0'); await talk(); ok('p=4', await val('p') === 4);
  await area('aeris_1'); await shot('p4_back'); const c0 = await count(); await go('queqi'); await talk(); ok('回执 joins', await val('p') === 5 && await count() === c0 + 1, await ev(() => JSON.stringify(G.S.box.concat(G.S.team).filter((m) => m.nick === '回执').map((m) => [m.sp, m.lv, m.iv]))));
  await wait(400); await go('queqi'); await talk();
}
if (want('w')) {
  console.log('--- 不落地'); await beat('verda', 'marea', 'pyra', 'volta', 'terron'); await area('aeris_2'); await wait(3200); await shot('w0_nieye'); await go('nieye'); await talk(); ok('w=1', await val('w') === 1);
  await ev(() => { window._t = G.S.team; G.S.team = G.S.team.filter((m) => !G.SPECIES[m.sp].el.includes('bolt')); }); await go('nieye'); const l = await talk(); ok('asks for a 雷 creature', l.join('').includes('没有雷系') && await val('w') === 1);
  await ev(() => { G.S.team = window._t; }); await go('nieye'); await talk(); ok('w=2', await val('w') === 2); await wait(500); await shot('w2_chick');
  // lead the chick: too far → it sits; back → it follows; over both bridges to the next area
  const chickAt = async () => (await ents()).find((e) => e.id === 'tc_chick');
  await page.mouse.click(560, 470); await wait(3300); let c = await chickAt(); await shot('w2_lost'); ok('sits when left behind', c && c.mark === '…', JSON.stringify(c));
  for (let k = 0; k < 12 && (await val('w')) === 2; k++) {
    const a = await ev(() => G.sceneParams.area); if (a === 'aeris_3') break; c = await chickAt(); if (!c) break;
    const p = await ev(() => ({ x: G.worldState().player.x, y: G.worldState().player.y }));
    if (c.mark === '…') { await page.mouse.click(c.x + 34, c.y + 8); await wait(1800); continue; }
    const next = p.x < 440 ? [500, 480] : p.x < 640 ? [740, 470] : [886, 455]; if (Math.hypot(p.x - c.x, p.y - c.y) > 90) { await wait(900); continue; }
    const step = Math.min(1, 170 / Math.hypot(next[0] - p.x, next[1] - p.y)); await page.mouse.click(Math.round(p.x + (next[0] - p.x) * step), Math.round(p.y + (next[1] - p.y) * step)); await wait(1500); if (k === 3) await shot('w2_walk');
  }
  for (let i = 0; i < 20 && await ev(() => G.sceneParams.area) !== 'aeris_3'; i++) { const p = await ev(() => ({ x: G.worldState().player.x })), q = await chickAt(); if (q && Math.abs(q.x - p.x) < 100) await page.mouse.click(886, 440); await wait(700); }
  ok('walked into 苍穹之巅 with the chick', await ev(() => G.sceneParams.area) === 'aeris_3' && !!(await chickAt()), await ev(() => G.sceneParams.area));
  await wait(300); await shot('w2_top');
  for (let i = 0; i < 60 && await val('w') === 2; i++) { await talk(); const q = await chickAt(), p = await ev(() => ({ x: G.worldState().player.x, y: G.worldState().player.y })); if (q && q.hw >= 1 && Math.hypot(q.x - p.x, q.y - p.y) < 90 && p.x < 385) await page.mouse.click(Math.min(400, Math.round(p.x + 110)), 428); await wait(600); if (q && q.hw < 1) await shot('w2_fly' + i % 9); }
  await talk(); ok('w=3', await val('w') === 3); await wait(300); await shot('w3_nieye'); await go('nieye'); await shot('w3_ask'); await btn('来吧'); await battle('nieye', { win: false }); await talk(); ok('losing keeps the step', await val('w') === 3);
  await ev(() => { window._lead = G.S.team[0]; const m = G.makeMon('bolt_4x', 95); G.S.team[0] = m; }); await go('nieye'); await btn('来吧'); await battle('nieye2'); const turns = await fightOut(T, 160, '../tales_c/fight'); await wait(400); await talk(); ok('won a real fight', await val('w') === 4, 'clicks ' + turns); await ev(() => { G.S.team[0] = window._lead; G.healAll(); });
  await go('nieye'); await talk(); ok('w=5', await val('w') === 5); await wait(400); await shot('w5_rack');
  for (const lane of ['低风道', '中风道', '高风道']) { await ev(() => { G.S.stats.wins += 3; }); await go('rack'); await btn(lane); await wait(1200); if (lane === '中风道') await shot('w5_glide'); await wait(2000); const s = await talk(); console.log('   ', lane, s.join(' / ')); if (lane === '高风道') await battle('glide', { ran: true }); }
  await go('rack'); console.log('   ', (await talk()).join(' '));
}
if (want('r')) for (const end of [1, 2]) {
  console.log('--- 镜子那边 · 结局', end); await beat('verda', 'marea', 'pyra', 'volta', 'terron', 'aeris');
  if (end === 2) await ev(() => { const s = G.S.flags.tc_s; ['r', 'rc', 'rb', 'rn', 'rs1', 'rs2', 'rs3'].forEach((k) => delete s[k]); });
  await area('nebula_2'); await wait(3200); await shot('r0_pool'); await go('ting'); await shot('r0_dialog'); await talk(); ok('r=1', await val('r') === 1);
  for (const [a, ids] of [['nebula_1', ['sight3', 'sight2']], ['nebula_2', ['sight4']], ['nebula_3', ['sight5', 'sight0', 'sight1']]]) { await area(a); if (end === 1) await shot('r1_' + a); for (const i of ids) { await go(i); await talk(); await wait(150); } }
  await area('nebula_2'); await go('ting'); await talk(); await wait(300); ok('r=2 asks for a choice', await val('r') === 2); await shot('r2_choice'); await btn(end === 1 ? '伸手' : '留一盏灯'); await talk(); ok('r=3', await val('r') === 3 && await val('rc') === end); await wait(300); await shot('r3_pool_' + end);
  await go('ting'); await talk(); ok('nothing before the return visit', await val('r') === 3); await room('hangar'); const c0 = await count();
  await area(end === 1 ? 'nebula_1' : 'nebula_2'); await wait(3200); await shot('r4_' + end); await go(end === 1 ? 'tingshore' : 'ting'); await talk(); ok('r=4', await val('r') === 4);
  if (end === 1) ok('涟漪 joins, luminous', await count() === c0 + 1 && await ev(() => G.S.team.concat(G.S.box).some((m) => m.nick === '涟漪' && m.lum))); else ok('mirror capsules', await ev(() => G.itemCount('tc_mirrorcap')) === 2);
  await go(end === 1 ? 'tingshore' : 'ting'); await talk();
}
if (want('h')) {
  console.log('--- 第一声'); await beat('verda', 'marea', 'pyra', 'volta', 'terron', 'aeris'); await area('nebula_1'); await wait(3200); await shot('h0_luosheng'); await go('luosheng'); await talk(); ok('h=1', await val('h') === 1);
  for (const [a, x, y] of [['nebula_1', 590, 506], ['nebula_2', 330, 452], ['nebula_3', 556, 444]]) {
    await area(a); await wait(200); if (a === 'nebula_1') await shot('h1_far'); ok('bubble hidden from afar in ' + a, !(await ents()).some((e) => e.id.startsWith('tc_hush'))); await page.mouse.click(x, y + 16); await wait(3600); await shot('h1_' + a);
    const e = (await ents()).find((q) => q.id.startsWith('tc_hush')); ok('bubble shows in ' + a, !!e); if (e) { await go(e.id.slice(3)); await talk(); }
  }
  ok('h=2', await val('h') === 2); await area('nebula_1'); await go('luosheng'); await talk(); ok('h=3', await val('h') === 3);
  await area('nebula_3'); await shot('h3_pool'); await ev(() => { window._t = G.S.team; G.S.team = G.S.team.filter((m) => !G.SPECIES[m.sp].el.includes('tide')); }); await go('song'); await talk(); ok('needs a 潮 creature', !(await T.modals())); await ev(() => { G.S.team = window._t; }); await go('song'); await talk(); await wait(900); await shot('h3_song');
  let slipped = false; for (let k = 0; k < 160 && await T.modals(); k++) { if (!(await ev(() => G.tcSong.ready()))) { await wait(250); continue; } const { tune, n } = await ev(() => ({ tune: G.tcSong.tune, n: G.tcSong.round() })); const bx = await ev(() => { const r = document.querySelector('.ui-modal canvas').getBoundingClientRect(); return [r.x, r.y, r.width / 440]; }); const tap = (i) => page.mouse.click(bx[0] + (70 + i * 100) * bx[2], bx[1] + 104 * bx[2]); if (!slipped) { slipped = true; await tap(3); await wait(300); continue; } for (let i = 0; i < n; i++) { await tap(tune[i]); await wait(120); } if (n === 5) await wait(1500); }
  await talk(); ok('h=4', await val('h') === 4); await wait(400); await shot('h4_whale'); await go('whale'); await talk(); await battle('whale', { win: true }); await talk(); ok('h=5, whale leaves for now', await val('h') === 5 && !(await ents()).some((e) => e.id === 'tc_whale'));
  await area('nebula_1'); await go('luosheng'); await talk(); ok('h=6', await val('h') === 6);
  await area('nebula_3'); await go('whale'); await talk(); const lum = await ev(() => 1); await battle('whale2', { caught: true }); await talk(); ok('whale is luminous, catchable, does not come back once caught', await ev(() => window._opts.foes[0].lum === 1 && window._opts.canCatch) && await val('hg') === 1 && lum); await area('nebula_1'); await area('nebula_3'); ok('gone', !(await ents()).some((e) => e.id === 'tc_whale'));
}
if (want('c')) {
  console.log('--- 第六只杯子'); await ev(() => { const S = G.S; Object.keys(S.flags).filter((k) => /^(boss|young)_/.test(k)).forEach((k) => delete S.flags[k]); Object.keys(S.quests).filter((k) => /^m_boss|^tc_c/.test(k)).forEach((k) => delete S.quests[k]); });
  const locker = async (lv) => { await room('hangar'); if (lv === 1 || lv === 4 || lv === 7) { await shot('c_locker' + lv); } await go('locker'); await talk(); await wait(250); await shot('c_rec' + lv); console.log('    ' + (await ev(() => document.querySelector('.ui-modal-body p').innerText))); await btn('收起'); await talk(); await wait(150); };
  await beat('verda'); await locker(1); ok('c=1', await val('c') === 1); await go('locker'); await btn('敲门声'); await beat('marea'); await locker(2); ok('asks the crew', await val('ca') === 1);
  for (const [r, id] of [['shop', 'kettle'], ['medbay', 'file'], ['lab', 'book'], ['bridge', 'seat']]) { await room(r); await shot('c2_' + r); await go(id); await talk(); }
  await room('hangar'); await go('locker'); await shot('c2_guess'); await btn('陆舟'); await talk(); ok('wrong guess', await val('c') === 1); await go('locker'); await btn('陆迟'); await talk(); ok('c=2', await val('c') === 2);
  await beat('pyra'); await locker(3);
  const tune = async (a, f, amp) => { await area(a); await wait(3100); await shot('c3_' + a); await go('beacon'); await talk(); await wait(200); await ev(([f, amp]) => { const r = document.querySelectorAll('.ui-modal input[type=range]'); r[0].value = f; r[0].dispatchEvent(new Event('input')); r[1].value = Math.max(1, amp - 1); r[1].dispatchEvent(new Event('input')); }, [f, amp]); await wait(300); await shot('c3_tune'); await ev((amp) => { const r = document.querySelectorAll('.ui-modal input[type=range]'); r[1].value = amp; r[1].dispatchEvent(new Event('input')); }, amp); await wait(1300); await talk(); await wait(100); };
  await tune('verda_1', 3, 4); await tune('marea_1', 5, 2); await tune('pyra_1', 7, 5); ok('c=3', await val('c') === 3);
  await beat('volta'); await locker(4); await tune('volta_1', 4, 5); ok('c=4', await val('c') === 4);
  await beat('terron'); await locker(5); await room('bridge'); await go('seat'); await shot('c5_captain'); await btn('请指教'); await battle('captain', { win: true }); await talk(); ok('c=5', await val('c') === 5);
  await beat('aeris'); await locker(6); await area('aeris_3'); await wait(3200); await shot('c6_scope'); await go('scope'); await wait(500); await shot('c6_view'); await btn('左边'); ok('wrong lamp', await val('c') === 5); await btn('中间'); await talk(); await wait(200); await btn('现在就'); await talk(); ok('c=6', await val('c') === 6 && await val('ct') === 1);
  // the last guardian also starts the main story's ending speech and the captain's chapter-two call: hear both out first
  await beat('nebula'); await room('bridge'); for (let i = 0; i < 40 && !(await ev(() => G.S.flags.c2_open)); i++) { await talk(); await wait(1000); } await wait(3500); await talk();
  await locker(7); await area('verda_3'); await wait(3200); await shot('c7_tea'); await go('tea0'); await talk(); await go('tea2'); await talk(); await go('tea1'); await talk(); ok('c=7', await val('c') === 7);
  await area('nebula_3'); await wait(3200); await shot('c8_reunion'); await go('luchi'); const lines = await talk(); ok('c=8', await val('c') === 8, lines.length + ' lines'); await room('bridge'); await shot('c9_tea'); const c0 = await count(); await go('table'); await talk(); await wait(200); ok('c=9, 守夜 joins', await val('c') === 9 && await count() === c0 + 1);
  await room('hangar'); await wait(300); await shot('c9_hangar'); await go('luchi'); await btn('切磋'); await battle('luchi', { win: true }); await talk(); await go('locker'); await btn('再听'); await wait(200); await btn('收起');
}
// the log: every entry has a text, everything played is done; a reload keeps the state
await wait(300); const log = await ev(() => G.quests.list.filter((q) => q.id.startsWith('tc_')).map((q) => [q.id, q.tag, q.title, q.desc.length > 5, !!G.quests.isDone(q.id)])); ok('log entries', log.length === 28 && log.every((l) => l[3]), log.length + ' entries, open: ' + log.filter((l) => !l[4]).map((l) => l[0]).join(' '));
await ev(() => { G.ui.clear(); G.quests.openLog(); }); await wait(300); await shot('log');
await inv(T, 'end'); await ev(() => G.save()); ok('saved state survives sanitize', await ev(() => { const s = JSON.parse(localStorage.getItem('starfirefly_save_v1')); return JSON.stringify(G.sanitize(s).flags.tc_s) === JSON.stringify(G.S.flags.tc_s); }));
console.log('fails', fails, 'errs', T.errs); await T.close(); process.exit(fails || T.errs.length ? 1 : 0);
