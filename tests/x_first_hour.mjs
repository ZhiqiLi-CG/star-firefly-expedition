// The first hour, played with real mouse clicks: one check per problem a new player ran into.
// Run: node tests/x_first_hour.mjs [part ...]   parts: intro toasts panels hud world labels
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { launch } from './play_lib.mjs';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'shots/first_fix'); fs.mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2), want = (p) => !only.length || only.includes(p);
const T = await launch(), P = T.page, ev = T.ev, wait = (ms) => P.waitForTimeout(ms); let bad = 0, n = 0;
const ok = (c, m, x) => { n++; if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + m + (x === undefined ? '' : '  [' + (typeof x === 'string' ? x : JSON.stringify(x)) + ']')); };
const shot = (k) => P.screenshot({ path: path.join(OUT, k + '.png') });
const saved = () => ev(() => JSON.parse(localStorage.getItem('starfirefly_save_v1') || '{}'));
const dialogs = () => ev(() => document.querySelectorAll('#ui .ui-dialog-wrap').length), line = () => ev(() => (document.querySelector('.ui-dialog') || {}).ariaLabel || (document.querySelector('.ui-dialog') ? document.querySelector('.ui-dialog').getAttribute('aria-label') : ''));
const hit = async (sel) => { const p = await ev((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, t = document.elementFromPoint(x, y); return { x, y, top: !!t && (t === e || e.contains(t)) }; }, sel); if (p) await P.mouse.click(p.x, p.y); return p; };
const fresh = (extra) => ev((x) => { G.ui.clear(); G.resetSave(); const S = G.S; S.started = true; S.name = '小航'; S.flags.ship_intro = 1; S.team = [G.makeMon('moss_1a', 9), G.makeMon('tide_1a', 9)]; S.seen = { moss_1a: 1, tide_1a: 1 }; S.caught = { moss_1a: 1, tide_1a: 1 }; Object.assign(S.flags, x || {}); G.save(); }, extra);
const go = async (area, opt) => { await ev(([a, o]) => { G.ui.clear(); G.go('world', Object.assign({ planet: a.split('_')[0], area: a }, o || {})); const s = G.worldState(); s.banner = 99; }, [area, opt]); await wait(900); };
await T.boot();

if (want('intro')) {
  console.log('intro: skip button, order of dialogues, partner choice');
  await hit('.tt-sound'); ok((await saved()).sound === false, '6 the sound switch on the title screen is saved at once'); await hit('.tt-sound');
  await T.click('新的旅程', { wait: 900 }); ok(!(await T.modals()), 'a first-time player is not asked about clearing a save');
  await wait(600); await shot('01_skip_button');
  const p = await hit('#sf-intro-skip'); await wait(400);
  ok(p && p.top, '1 the skip button is on top of the dialogue'); ok(await ev(() => !!document.querySelector('#sf-name-input')) && !(await dialogs()), '1 one click on it opens the name entry');
  await P.keyboard.type('小航'); await T.click('确认登记', { wait: 500 });
  for (let i = 0; i < 14 && await dialogs(); i++) await T.clickXY(480, 520, 160);
  await wait(900); await shot('09_partners');
  const c0 = await ev(() => [...document.querySelectorAll('.st-cv')].map((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let t = c.height, b = 0, l = c.width, r = 0; for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 250) { t = Math.min(t, y); b = Math.max(b, y); l = Math.min(l, x); r = Math.max(r, x); } return [Math.round((r - l) / 2), Math.round((b - t) / 2), c.offsetHeight, c.toDataURL().length]; }));
  ok(c0.length === 3 && c0.every((q) => Math.max(q[0], q[1]) >= 125), '9 every partner fills its card (px)', c0.map((q) => q.slice(0, 3)));
  await wait(400); ok((await ev(() => [...document.querySelectorAll('.st-cv')].map((c) => c.toDataURL().length))).some((v, i) => v !== c0[i][3]), '9 they move');
  await T.clickXY(480, 250, 500); await shot('09_partner_chosen');
  await T.click('与它结伴出发', { wait: 300 }); const said = []; let most = 0;
  for (let i = 0; i < 90; i++) { const d = await dialogs(); most = Math.max(most, d); if (d) { const l = await line(); if (l && said[said.length - 1] !== l) said.push(l); if (i === 14) await shot('02_welcome'); await T.clickXY(480, 520, 60); } else await wait(100); if (i > 25 && !d) break; }
  ok(most === 1, '2 never two dialogue boxes at once', most); const a = said.findIndex((l) => /外套/.test(l)), b = said.findIndex((l) => /加入你的队伍/.test(l)); ok(a >= 0 && b > a && /出发吧/.test(said[said.length - 1]), '2 welcome first, then the briefing', said.map((l) => l.slice(0, 16)));
  await ev(() => { window.__o = []; G.ui.dialog(['甲'], { onDone: () => __o.push(1) }); G.ui.dialog(['乙'], { onDone: () => __o.push(2) }); }); ok(await dialogs() === 1, '2 a second dialogue waits'); for (let i = 0; i < 4; i++) await T.clickXY(480, 520, 120); ok(JSON.stringify(await ev(() => __o)) === '[1,2]' && !(await dialogs()), '2 and opens after the first');
  // the crew are not residents of a planet
  await ev(() => { G.S.flags.ship_intro = 1; }); await wait(300); let spoke = 0;
  for (const [room, x, y] of [['舰桥', 250, 440], ['医疗舱', 740, 440], ['研究室', 800, 440], ['补给站', 720, 436], ['机库', 150, 440]]) {
    if (room !== '舰桥') await T.click(room, { any: true, exact: true, wait: 700 }); await T.clickXY(x, y, 300);
    for (let i = 0; i < 40 && !(await dialogs()); i++) await wait(100); if (await dialogs()) spoke++; for (let i = 0; i < 20 && await dialogs(); i++) await T.clickXY(480, 520, 90);
  }
  await go('verda_1', { x: 610, y: 450 }); const crew = await ev(() => G.quests.progress('s_talk')); ok(spoke === 5 && crew === 0, '4 talking to the five of the crew counts for nothing', { spoke, crew });
  await T.clickXY(690, 370, 300); for (let i = 0; i < 40 && !(await dialogs()); i++) await wait(100); for (let i = 0; i < 20 && await dialogs(); i++) await T.clickXY(480, 520, 90); ok(await ev(() => G.quests.progress('s_talk')) === 1, '4 a resident counts', await ev(() => G.quests.progress('s_talk')));
}

if (want('panels')) {
  console.log('panels: nickname, sound, codex'); await fresh(); await ev(() => G.go('ship', { room: 'bridge' })); await wait(700);
  const open = async () => { await T.click('队伍', { any: true, wait: 400 }); await T.click('详情', { wait: 400 }); await hit('.sf-rename input'); await P.keyboard.press('Control+A'); };
  await open(); await P.keyboard.type('一二三四五六七八九十'); await shot('05_nickname'); ok(/最多 8 个字/.test(await T.txt()), '5 typing past the limit says so'); ok(await ev(() => { const e = document.querySelector('.sf-rename input'); return e.value === '一二三四五六七八' && e.scrollWidth <= e.clientWidth + 1; }), '5 all eight characters are visible');
  await T.click('关闭', { wait: 300 }); ok(await ev(() => G.S.team[0].nick) === '一二三四五六七八' && (await saved()).team[0].nick === '一二三四五六七八', '5 closing without 保存 keeps the name'); await T.esc();
  await open(); await P.keyboard.type('小苔'); await T.esc(); ok((await saved()).team[0].nick === '小苔', '5 so does Esc'); await T.esc();
  await open(); await P.keyboard.type('阿芽'); await T.click('保存', { wait: 200 }); ok((await saved()).team[0].nick === '阿芽', '5 and 保存'); await T.esc(); await T.esc();
  await T.click('声音 开', { any: true }); ok((await saved()).sound === false, '6 the sound switch in the bar is saved at once'); await ev(() => G.extras.find((x) => x.id === 'settings').open()); await wait(200); await hit('#settings-sound'); ok((await saved()).sound === true, '6 the one in 设置 too');
  await hit('#settings-name'); await P.keyboard.press('Control+A'); await P.keyboard.type('远航'); await T.esc(); ok((await saved()).name === '远航', '5 a pilot name typed in 设置 is kept on closing');
  await T.click('图鉴', { any: true, wait: 900 }); await shot('10_codex'); const c = await ev(() => ({ pre: document.querySelectorAll('.sf-cx-pre').length, note: (document.querySelector('.sf-cxnote') || {}).innerText, bare: [...document.querySelectorAll('.sf-cx:not(.unseen)')].filter((e) => !e.querySelector('.sf-cx-pre')).length, seen: Object.keys(G.S.seen).length })); ok(c.pre > 5 && /预告/.test(c.note || '') && c.bare === c.seen, '10 previews are tagged and explained; untagged = met', c); await T.esc();
}

if (want('toasts')) {
  console.log('toasts over open panels'); await fresh(); await ev(() => { G.S.coins = 9000; Object.assign(G.S.bag, { potion: 5, capsule: 5, cure: 2, notes: 2, remint: 1, revive: 1, ore_moss: 3 }); G.S.box = [G.makeMon('moss_1b', 12), G.makeMon('flame_1a', 6)]; G.S.team[0].hp = 3; G.go('ship', { room: 'bridge' }); }); await wait(700);
  const clash = () => ev(() => { const t = [...document.querySelectorAll('.ui-toast')].filter((e) => e.offsetHeight); if (t.length !== 1) return ['toasts shown: ' + t.length]; const r = t[0].getBoundingClientRect(), out = []; if (r.top < 0 || r.bottom > 600 || r.left < 0 || r.right > 960) out.push('off screen');
    const top = [...document.querySelectorAll('#ui > .ui-back')].pop(); for (const b of top.querySelectorAll('button, .tab, input, select, textarea, .card[onclick], .sf-cx, .ui-modal-title')) { let q = b.getBoundingClientRect(); if (b.matches('.ui-modal-title')) { const g = document.createRange(); g.selectNodeContents(b); q = g.getBoundingClientRect(); } const x = Math.min(q.right, r.right) - Math.max(q.left, r.left), y = Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top); if (!b.offsetHeight || x <= 1 || y <= 1) continue; const cx = Math.max(q.left, r.left) + x / 2, cy = Math.max(q.top, r.top) + y / 2; const e = document.elementFromPoint(cx, cy); if (e && (e === b || b.contains(e))) out.push((b.innerText || b.placeholder || b.className).slice(0, 12)); } return out; });
  const list = { 队伍: () => G.panels.team(), 详情: () => G.panels.monDetail(G.S.team[0]), 背包: () => G.panels.bag(), 仓库: () => G.panels.box(), 补给站: () => G.panels.shop(), 图鉴: () => G.panels.codex(), 任务: () => G.quests.openLog(), 确认框: () => G.ui.confirm('确定吗？', () => {}) };
  const run = async (name) => { await wait(420); for (const [k, m] of [['短', '已改名为「小苔」'], ['长', '任务完成「星球上的居民」 获得 200 星币、修复喷雾×1，还有一页新的传记可以看']]) { await ev((m) => { document.querySelectorAll('.ui-toast').forEach((e) => e.remove()); G.ui.toast(m, 4000); }, m); await wait(280); const c = await clash(); ok(!c.length, `12 ${name}: the ${k === '短' ? 'short' : 'long'} notice covers no button`, c.length ? c : undefined); if (['详情', '背包', 'train', 'pendant'].includes(name) && k === '长') await shot('12_toast_' + (name === '详情' ? 'detail' : name === '背包' ? 'bag' : name)); } await ev(() => G.ui.clear()); };
  for (const k in list) { await ev((k) => { G.ui.clear(); const L = { 队伍: () => G.panels.team(), 详情: () => G.panels.monDetail(G.S.team[0]), 背包: () => G.panels.bag(), 仓库: () => G.panels.box(), 补给站: () => G.panels.shop(), 图鉴: () => G.panels.codex(), 任务: () => G.quests.openLog(), 确认框: () => G.ui.confirm('确定吗？', () => {}) }; L[k](); }, k); await run(k); }
  for (const id of await ev(() => G.extras.map((x) => x.id))) { await ev((id) => { G.ui.clear(); if (G.sceneName !== 'ship') G.go('ship', { room: 'bridge' }); G.extras.find((x) => x.id === id).open(); }, id); await wait(300); for (let i = 0; i < 30 && await dialogs(); i++) await T.clickXY(480, 520, 90); await wait(200); if (await ev(() => G.sceneName === 'ship' && !!document.querySelector('#ui > .ui-back'))) await run(id); else console.log('  --   ' + id + ' opens no panel here'); }
  await ev(() => { G.ui.clear(); if (G.sceneName !== 'ship') G.go('ship', { room: 'bridge' }); G.pendants.open(); }); await run('pendant'); await ev(() => { G.pendants.openEquip(G.S.team[0]); }); await run('pendant of one'); await ev(() => { G.ui.clear(); });
}

if (want('hud')) {
  console.log('the goal in the bar'); await fresh(); await ev(() => { G.S.name = '八个字的名字很长'; G.S.coins = 1234567; }); await go('verda_1');
  const ids = await ev(() => G.quests.list.filter((q) => q.main).map((q) => q.id)), cut = [];
  for (let i = 0; i <= ids.length; i++) { await ev(([ids, i]) => { for (const q of ids) G.S.quests[q] = { p: 1, done: 1 }; ids.slice(i).forEach((q) => { G.S.quests[q] = { p: 0, done: 0 }; }); G.hud.refresh(); }, [ids, i]); const g = await ev(() => { const e = document.querySelector('.sf-hud-goal'); return { t: e.textContent, cut: e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 1, s: G.quests.current().short }; }); if (g.cut || !g.t || (g.s && g.t !== g.s)) cut.push(g); if (i === 0 || i === 3) await shot(i ? '07_goal_guardian' : '07_goal_first'); }
  ok(!cut.length, `7 all ${ids.length} goals of the main story are shown whole, with the longest name and a full purse`, cut);
  await ev(() => { G.S.quests = {}; }); await hit('.sf-hud-hint'); await wait(300); ok(/任务日志/.test(await T.txt()), '7 a click on it opens the quest log'); await T.esc(); ok(await ev(() => getComputedStyle(document.querySelector('.sf-hud-hint')).cursor === 'pointer' && /详情/.test(document.querySelector('.sf-hud-hint').innerText)), '7 and it looks like something to click');
}

if (want('world')) {
  console.log('clicking icons and labels in the world'); await fresh();
  const calm = () => ev(() => { const c = G.worldState().c; c.wild.length = 0; c.pending = []; c.rare = { at: Infinity }; });
  const box = (key) => ev((k) => { const l = G.worldState().lab[k]; return l && l.a > 0.4 && l.box ? [(l.box[0] + l.box[2]) / 2, l.main ? l.box[3] - 9 : (l.box[1] + l.box[3]) / 2] : null; }, key);
  const aim = () => ev(() => { const s = G.worldState(); return s.intent ? s.intent.kind + ':' + (s.intent.ref.id || s.intent.ref.name || s.intent.ref.key) : 'none'; });
  const spots = () => ev(() => { const s = G.worldState(); return G.worldExt.flatMap((f) => f(s.planet.id, s.area.id, s.area) || []).filter((e) => e && e.live && /^fw_/.test(e.id)).map((e) => ({ id: e.id, x: e.x, y: e.y, h: e.h, label: e.label })); });
  // companion spots, met on foot: their sign and their name
  let list = []; await go('verda_1'); await calm(); await wait(300); const all = await ev(() => { const s = G.worldState(); return G.worldExt.flatMap((f) => f(s.planet.id, s.area.id, s.area) || []).filter((e) => e && /^fw_verda/.test(e.id) && e.live).map((e) => ({ id: e.id, x: e.x, y: e.y })); });
  for (const s of all) for (const part of ['sign', 'label']) {
    await go('verda_1', { x: s.x + (s.x > 480 ? -84 : 84), y: Math.min(560, s.y + 6) }); await calm(); await wait(900); const e = (await spots()).find((q) => q.id === s.id); if (!e || !e.label) { list.push(s.id + ' not near'); continue; }
    const at = part === 'sign' ? [e.x, e.y - e.h - 34] : await box('e' + s.id); if (!at) { list.push(e.label + ' has no label on screen'); continue; } await P.mouse.move(...at); await wait(60); if (part === 'sign') await shot('03_spot_' + s.id.replace(/\W+/g, '_')); await P.mouse.click(...at); const a = await aim();
    await wait(1700); const r = await ev(() => ({ s: G.sceneName, a: G.sceneParams.area, m: !!document.querySelector('#ui > .ui-back') || !!(G.follow && G.follow.run() && G.follow.run().act) })); ok(a === 'ext:' + s.id && r.s === 'world' && r.a === 'verda_1' && r.m, `3 「${e.label}」: a click on its ${part} does what it promises`, a === 'ext:' + s.id ? undefined : { a, r, at }); await T.esc(); await T.esc();
  }
  if (list.length) ok(false, 'spots reached', list);
  // the footprints in front of the gate, as they stood on the first visit
  await go('verda_1', { x: 300, y: 420 }); await calm(); await ev(() => { window.__c = 0; window.__f = (p, a) => (a === 'verda_1' ? [{ id: 'try_low', x: 232, y: 402, hw: 30, h: 26, live: true, label: '低矮的东西', draw() {}, onClick() { window.__c++; } }] : []); G.worldExt.push(window.__f); }); await wait(900);
  await P.mouse.click(232, 342); await wait(1500); const c1 = await ev(() => __c); const b = await box('etry_low'); await P.mouse.click(...b); await wait(1500); ok(c1 === 1 && await ev(() => __c === 2 && G.sceneName === 'world'), '3 a low thing right in front of the gate: sign and label go to it, not to the ship', [c1, await ev(() => __c)]); await ev(() => { G.worldExt.splice(G.worldExt.indexOf(window.__f), 1); });
  // people, guests of other modules, gate, ore, guardian, wild creature
  await go('verda_1', { x: 560, y: 450 }); await calm(); await wait(700); await P.mouse.click(...await box('nverda_n2')); ok(await aim() === 'npc:verda_n2', '3 a resident by the name', await aim()); await P.mouse.click(690, 370); ok(await aim() === 'npc:verda_n2', '3 a resident by the body');
  await P.mouse.click(...await box('eta_v1who')); ok(await aim() === 'ext:ta_v1who', '3 a story person by the name', await aim());
  await P.mouse.click(668, 535); ok(await ev(() => { const t = G.worldState().target; return t && Math.hypot(t.x - 668, t.y - 548) < 30; }), '3 an ore'); await ev(() => { G.ui.clear(); });
  await go('verda_1', { x: 560, y: 450 }); await calm(); await P.mouse.click(884, 310); await wait(2600); ok(await ev(() => G.sceneParams.area) === 'verda_2', '3 a gate by its name');
  await go('verda_3', { x: 450, y: 520 }); await calm(); await wait(700); await P.mouse.click(...await box('boss')); ok(await aim() === 'boss:千年苔王', '3 the guardian by the name', await aim()); await P.mouse.click(720, 400); ok(await aim() === 'boss:千年苔王', '3 the guardian by the body');
  await go('verda_1', { x: 480, y: 500 }); await ev(() => { const w = G.worldState().c.wild; w.length = 1; const q = w[0]; Object.assign(q, { x: 660, y: 500, tx: 660, ty: 500, wait: 99, alt: 0, swim: false }); G.worldState().c.pending = []; }); await wait(900); const wk = await ev(() => 'w' + G.worldState().c.wild[0].id); const wb = await box(wk); ok(!!wb, '3 a creature nearby shows its level'); if (wb) { await P.mouse.click(...wb); ok((await aim()).startsWith('wild:'), '3 a wild creature by its level', await aim()); }
  // a creature standing behind another thing: the one under the pointer
  await go('verda_1', { x: 560, y: 520 }); await ev(() => { const w = G.worldState().c.wild; w.length = 1; Object.assign(w[0], { x: 716, y: 430, tx: 716, ty: 430, wait: 99, alt: 0, swim: false }); }); await wait(300); await P.mouse.click(684, 372); ok(await aim() === 'npc:verda_n2', '3 overlapping bodies: the centre nearest to the pointer', await aim());
  // the sky's marker
  await ev(() => { G.S.name = '小航'; G.sky.demo('verda', G.sky.LIST.find((p) => p.pid === 'verda').id, { card: false }); }); for (let i = 0; i < 50 && !(await ev(() => !!(G.sky.ev && G.sky.ev.phase === 'idle'))); i++) await wait(100); await wait(700); await calm(); const sb = await box('esky_ev'); ok(!!sb, '3 the marker of a sky event has a label'); if (sb) { await P.mouse.click(...sb); ok(await aim() === 'ext:sky_ev', '3 and is reached by it', await aim()); } await ev(() => G.sky.stop()); await wait(200);
}

if (want('labels')) {
  console.log('crowded places'); await fresh({}); await ev(() => { ['m_launch', 'm_firstwin', 'm_firstcatch'].forEach((q) => { G.S.quests[q] = { p: 1, done: 1 }; }); G.S.stats.wins = 1; G.S.quests._m = undefined; G.quests.evaluate(); G.S.quests._m.catches = 1; });
  for (const a of ['verda_1', 'verda_2', 'verda_3', 'marea_1', 'terron_3', 'umbra_3', 'mire_1', 'glacia_2']) {
    let worst = 0, what = '', wild = 0, far = 0; 
    await go(a); await wait(1200);
    for (let i = 0; i < 12; i++) { await wait(250); const r = await ev(() => { const s = G.worldState(), L = Object.entries(s.lab).filter(([, l]) => l.a > 0.6 && l.box).map(([k, l]) => [k, l.box]), P = s.area.exits.map((e) => ['gate', [e.x - 40, e.y - 110, e.x + 40, e.y - 86]]); let m = 0, w = ''; for (let i = 0; i < L.length; i++) for (const q of L.slice(i + 1).concat(P)) { const [a, b] = [L[i][1], q[1]], x = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), y = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if (x > 0 && y > 0) { const v = x * y / Math.min((a[2] - a[0]) * (a[3] - a[1]), (b[2] - b[0]) * (b[3] - b[1])); if (v > m) { m = v; w = L[i][0] + '/' + q[0]; } } } return { m, w, wild: L.filter((l) => l[0][0] === 'w').length, names: L.length }; }); if (r.m > worst) { worst = r.m; what = r.w; } wild = Math.max(wild, r.wild); far = r.names; }
    await shot('08_' + a); ok(worst < 0.3, `8 ${a}: no label hides another or a gate's name (${far} labels)`, `${Math.round(worst * 100)}% ${what}`); ok(wild <= 5, `8 ${a}: few levels at once`, wild);
  }
  await go('verda_1'); ok(await ev(() => { const m = G.worldState().main; return m && m.kind === 'exit' && m.ref.to === 'verda_2'; }) || (await wait(600), await ev(() => { const m = G.worldState().main; return !!m && m.kind === 'exit' && m.ref.to === 'verda_2'; })), '8 the golden flag shows the way of the main story');
  await go('verda_3'); await wait(600); ok(await ev(() => (G.worldState().main || {}).kind) === 'boss', '8 and at the end of it the guardian'); await go('marea_1'); await wait(600); ok(await ev(() => { const m = G.worldState().main; return !!m && m.kind === 'exit' && m.ref.to === 'ship'; }), '8 on another planet: back to the ship');
}
ok(!T.errs.length, 'no errors in the page', T.errs.slice(0, 3)); console.log(bad ? `FAIL ${bad} of ${n}` : `PASS ${n} checks`); await T.close(); process.exit(bad ? 1 : 0);
