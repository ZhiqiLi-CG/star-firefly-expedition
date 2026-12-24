// plays 观测手记 (js/x_notes.js): node tests/x_notes.mjs  → prints ok / FAIL lines and errs; screenshots in tests/shots/sys_notes/
import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { launch, fightOut } from './play_lib.mjs';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), OUT = path.join(root, 'tests/shots/sys_notes'); fs.mkdirSync(OUT, { recursive: true });
const T = await launch(), { page, ev } = T; let bad = 0;
const ok = (c, t, x) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t + (x === undefined ? '' : '  ' + JSON.stringify(x))); };
const shot = (n) => ev(() => { const t = document.querySelector('.ui-toasts'); if (t) t.replaceChildren(); }).then(() => page.screenshot({ path: path.join(OUT, n + '.png') }));
const wait = (ms) => page.waitForTimeout(ms);
// index.html may already contain the script once the lead adds it
const load = async () => { if (!(await ev(() => !!G.notes))) await page.addScriptTag({ url: '/js/x_notes.js' }); };
const closeAll = () => ev(() => G.ui.clear());
const talk = async () => { for (let i = 0; i < 30 && await ev(() => !!document.querySelector('.ui-dialog-wrap')); i++) { await ev(() => document.querySelector('.ui-dialog-wrap').click()); await wait(60); } };
// the clean hook described in the report, applied on the fly to prove the codex entry
let hook = false;
await page.route('**/js/panels.js', async (r) => {
  let s = fs.readFileSync(path.join(root, 'js/panels.js'), 'utf8');
  if (hook && !s.includes('G.codexExt')) {
    s = s.replace("h('span', { class: 'title' }, '图鉴'),", "h('span', { class: 'title' }, '图鉴'), (G.codexExt || []).map((x) => btn(x.label, () => x.open())),");
    s = s.replace("h('div', { class: 'sf-dname' }, sp.name),\n          h('div', { class: 'sf-chips' }, [sp.el.map((e) => G.ui.elChip(e)), h('span', { class: 'badge' }, rarity(sp)),", "h('div', { class: 'sf-dname' }, sp.name),\n          h('div', { class: 'sf-chips' }, [sp.el.map((e) => G.ui.elChip(e)), (G.codexExt || []).map((x) => btn(x.label, () => x.open(spId))), h('span', { class: 'badge' }, rarity(sp)),");
  }
  r.fulfill({ contentType: 'text/javascript', body: s });
});

// ---------- 1. a new pilot ----------
await T.boot(() => { const S = G.S; S.started = true; S.flags.ship_intro = 1; S.name = '测试员'; S.team = []; G.addMon(G.makeMon('flame_1a', 14)); S.team[0].iv = 31; });
await load();
await ev(() => { G.go('ship', { room: 'lab' }); }); await wait(500);
const shape = await ev(() => { const o = {}, n = {}; let few = [], many = []; for (const id in G.SPECIES) { const g = G.notes.goalsOf(id).filter((q) => !q.extra); n[g.length] = (n[g.length] || 0) + 1; g.forEach((q) => { o[q.k] = (o[q.k] || 0) + 1; }); if (g.length < 5) few.push(id); if (g.length > 7) many.push(id); } return { pages: n, kinds: o, few, many, bad: Object.keys(G.SPECIES).filter((id) => G.notes.goalsOf(id).some((q) => !(q.n > 0) || !q.t || /undefined|NaN/.test(q.t + G.notes.whereText(id) + G.notes.fact(id, q.k)))) }; });
ok(!shape.bad.length && !shape.many.length, 'every page well formed', shape);
await shot('1_lab');
// real click on the stand
await page.mouse.click(212, 420); await wait(2200);
ok(/苏萤博士/.test(await ev(() => document.getElementById('ui').innerText)), 'the stand opens the introduction'); await shot('2_intro');
await talk(); await wait(400);
ok(await ev(() => !!document.querySelector('.nt')), 'journal opens after the introduction'); await shot('3_overview_new');
await closeAll();

// ---------- 2. real battle: meet, moves, win, habitat, weakness ----------
await ev(() => { const s = G.S; s.bag.capsule = 5; const m = s.team[0]; m.moves = ['flame_ember', 'c_tackle'].map((id) => ({ id, pp: 20 })).filter((q) => G.MOVES[q.id]); const f = G.SPECIES.flame_1a.learn.map((l) => l[1]).filter((id) => G.MOVES[id].el === 'flame' && G.MOVES[id].pow > 0); m.moves = f.slice(0, 2).map((id) => ({ id, pp: 20 })); G.healAll(); G.go('world', { planet: 'verda', area: 'verda_2' }); });
await wait(500);
await ev(() => { const f = G.makeWild('moss_1a', 6); G.startBattle({ kind: 'wild', foes: [f], canCatch: true, canRun: true, backdrop: G.PLANETS.verda.areas[1].backdrop, name: 'x' }); });
await fightOut(T, 90, 'nt'); await wait(400);
let n = await ev(() => { const x = G.S.nt_notes; return { moss: x.n.moss_1a, fl: x.n.flame_1a, g: x.g }; });
ok(n.moss && n.moss.d === 1 && n.moss.hb && n.moss.hb.verda_2 && n.moss.wk >= 1, 'defeat, habitat and weakness observed in a played battle', n.moss);
ok(n.fl && n.fl.w === 1 && n.fl.sk >= 1 && Object.keys(n.fl.mv || {}).length >= 1, 'win, move and effective hit credited to the own creature', n.fl);
ok(n.g.moss_1a && n.g.moss_1a.seen === 1, 'goal "seen" written');

// ---------- 3. engine-level: a full-health catch, evolution, luminous, bond ----------
const r3 = await ev(() => {
  const o = {}; G.S.bag.capsule3 = 60; const f = G.makeWild('gale_1c', 9, { lum: true }), opts = { kind: 'wild', foes: [f], canCatch: true, canRun: true };
  const b = G.Battle.create(opts), feed = (l) => l.forEach((e) => { if (e.t === 'emit') G.emit(e.name, e.data); }); feed(b.start());
  G.healMon(G.S.team[0]); const cc = G.catchChance; G.catchChance = () => 1; feed(b.turn({ t: 'item', id: 'capsule3' })); G.catchChance = cc;
  o.caught = !!b.caught; G.emit('battleEnd', Object.assign({ kind: 'wild', foes: opts.foes }, b.result)); o.n = G.S.nt_notes.n.gale_1c;
  const m = G.S.team[0]; m.exp = G.expFor(m.lv); const w0 = G.S.nt_notes.n.flame_1a.ev || 0; G.gainExp(m, G.expFor(16) - m.exp + 1); o.evolved = m.sp; o.ev = [w0, G.S.nt_notes.n.flame_1a.ev];
  G.S.x_cabin = { bond: { [m.uid]: { mood: 60, lv: 3, xp: 15, last: Date.now(), cd: {} } } }; G.notes.evaluate(); o.bond = G.S.nt_notes.g.flame_1a.bond; o.lum = G.S.nt_notes.g.gale_1c.lum; o.ab = G.notes.goalsOf('flame_1a').map((q) => [q.k, q.now, q.n, q.done]); return o;
});
ok(r3.caught && r3.n.fu === 1 && r3.n.lu, 'full-health catch and 辉光体 noticed', r3.n); ok(r3.evolved === 'flame_1b' && r3.ev[1] === 1, 'evolution noticed', r3.ev); ok(r3.bond && r3.lum, 'bond (later form counts for the first partner) and 辉光 goals', r3.ab);

// ---------- 4. rewards ----------
const r4 = await ev(() => { const c0 = G.S.coins, n0 = G.notes.pending(), got = G.notes.claim(), again = G.notes.claim(); return { n0, got, dc: G.S.coins - c0, again, left: G.notes.pending() }; });
ok(r4.n0 > 0 && r4.dc === r4.got.coins && r4.again === null && r4.left === 0, 'rewards paid once', r4);
const r5 = await ev(() => { // the whole 苔 chapter
  const x = G.S.nt_notes, ids = Object.keys(G.SPECIES).filter((id) => G.SPECIES[id].el[0] === 'moss'), log = [];
  const fill = (id) => { G.S.seen[id] = G.S.caught[id] = 1; const c = x.n[id] = { d: 9, w: 9, wk: 9, sk: 9, fu: 1, ev: 1, lv: 100, bo: 5, mv: {}, ob: { a: 1, b: 1, c: 1 }, hb: {} }; for (const l of G.SPECIES[id].learn) c.mv[l[1]] = 1; for (const p of G.allPlanets()) for (const a of G.PLANETS[p].areas) c.hb[a.id] = 1; };
  fill(ids[0]); let f = G.notes.evaluate(); log.push(['one species', f.filter((a) => a.page).length, G.notes.claim()]);
  ids.slice(1, 3).forEach(fill); f = G.notes.evaluate(); log.push(['its line', f.filter((a) => a.line).map((a) => a.line), G.notes.claim()]);
  ids.slice(3).forEach(fill); f = G.notes.evaluate(); log.push(['chapter', f.filter((a) => a.el), G.notes.claim(), x.t.moss]); x.title = 'moss'; return log;
});
ok(r5[0][1] === 1 && r5[1][1].length === 1 && r5[2][3] === 1, 'page, line and chapter rewards, chapter title', r5);
await ev(() => { G.ui.clear(); G.notes.open('moss_1c'); }); await wait(700); await shot('18_full_top'); await ev(() => { const p = document.querySelector('.nt-page'); p.scrollTop = 9999; }); await wait(200); await shot('19_full_bottom'); await closeAll();
// a species added later by another file gets a page and takes nothing away
const r6 = await ev(() => { const base = Object.assign({}, G.SPECIES.moss_1a, { id: 'moss_9a', name: '后来者', evo: null }); G.addSpecies([base]); G.notes.evaluate(); const o = { goals: G.notes.goalsOf('moss_9a').length, chapter: G.S.nt_notes.e['moss:2'], t: G.S.nt_notes.t.moss, where: G.notes.whereText('moss_9a') }; delete G.SPECIES.moss_9a; G.notes.evaluate(); return o; });
ok(r6.goals >= 5 && r6.chapter && r6.t, 'late species tolerated', r6);

// ---------- 5. quest log ----------
const q = await ev(() => { G.S.quests.m_firstcatch = { done: 1, p: 1 }; G.quests.evaluate(); G.quests.openLog(); return G.quests.list.filter((a) => a.tag === '手记').map((a) => [a.id, G.quests.isDone(a.id), a.desc]); });
ok(q.length === 9 && q[0][1], 'quest entries (tag 手记)', q.map((a) => a.slice(0, 2))); console.log('     ' + q.find((a) => !a[1])[2]); await wait(200); await shot('4_log'); await closeAll();

// ---------- 6. save / load ----------
const before = await ev(() => { G.save(); return JSON.stringify(G.S.nt_notes); });
await T.reload(); await load(); await ev(() => { G.go('ship', { room: 'lab' }); }); await wait(600);
ok(before === await ev(() => JSON.stringify(G.S.nt_notes)), 'state survives save and reload', before.length + ' bytes');
await shot('5_title');

// ---------- 7. an old save (no journal state), all species loaded, codex hook, speed ----------
hook = true;
await ev(() => { const S = G.newState(); S.started = true; S.name = '老飞行员'; S.coins = 1000; S.flags.ship_intro = 1; for (const p of ['verda', 'marea', 'pyra', 'volta']) S.flags['boss_' + p] = 1; S.stats = { wins: 160, caught: 40, steps: 0 };
  G.S = S; const ids = Object.keys(G.SPECIES).filter((id) => /^(moss|tide|flame|bolt|plain)_[123][abc]$/.test(id)); ids.forEach((id) => { S.seen[id] = 1; if (hashy(id) % 3) S.caught[id] = 1; }); function hashy(s) { let h = 0; for (const c of s) h = h * 31 + c.charCodeAt(0) | 0; return Math.abs(h); }
  ['moss_4x', 'tide_4x', 'flame_4x', 'bolt_4x'].forEach((id) => { S.seen[id] = 1; });
  S.team = ['moss_1c', 'tide_2b', 'flame_3b'].map((id, i) => { const m = G.makeMon(id, 38 + i); m.ev.atk = 60; S.caught[id] = S.seen[id] = 1; return m; }); S.quests = { _m: { planets: {}, areas: { 'verda/verda_1': 1, 'verda/verda_2': 1 }, npcs: {}, ores: 0, buys: 0, heals: 0, defeats: 200, catches: 40, snap: {}, floor: 0 }, m_firstcatch: { done: 1 } }; G.save(); });
await T.reload(); await load(); await ev(() => G.go('ship', { room: 'lab' })); await wait(700);
const old = await ev(() => ({ pr: G.notes.progress(), pend: G.notes.pending(), boss: G.notes.goalsOf('moss_4x').map((a) => [a.k, a.now, a.n]), own: G.notes.goalsOf('moss_1c').map((a) => [a.k, a.now, a.n]) }));
ok(old.pr.done > 60 && old.boss[1][1] === 1 && old.own.find((a) => a[0] === 'win')[1] >= 3, 'old save credited', { done: old.pr.done, goals: old.pr.goals, pages: old.pr.pages, species: old.pr.species, pend: old.pend, boss: old.boss, own: old.own });
await ev(() => G.notes.open()); await wait(300); await shot('6_old_intro'); await talk(); await wait(500); await shot('7_overview');
await closeAll();
const ms = await ev(() => { const o = []; for (const s of [null, null, 'moss_1c', 'star_1a', 'moss_4x']) { const t = performance.now(); G.notes.open(s); document.querySelector('.nt').getBoundingClientRect(); o.push(Math.round((performance.now() - t) * 10) / 10); G.ui.clear(); } const e = performance.now(); G.notes.evaluate(); o.push('full evaluate ' + Math.round((performance.now() - e) * 10) / 10); return o; });
ok(ms.slice(0, 5).every((a) => a < 150), `open time in ms with ${old.pr.species} species (overview ×2, 3 pages)`, ms);
const more = await ev(() => { const add = []; for (let i = 0; i < 60; i++) add.push(Object.assign({}, G.SPECIES.moss_1a, { id: 'moss_x' + i, name: '试' + i, evo: null })); G.addSpecies(add); const t = performance.now(); G.notes.open('moss_1a'); document.querySelector('.nt').getBoundingClientRect(); const a = performance.now() - t; G.ui.clear(); add.forEach((s) => delete G.SPECIES[s.id]); return Math.round(a); });
ok(more < 250, 'open time with 60 more species, all in one chapter', more);
for (const [id, name] of [['moss_1c', '8_page_final'], ['moss_1a', '9_page_wild'], ['bolt_2a', '10_page_trace'], ['moss_4x', '11_page_guardian'], ['star_3b', '12_page_unknown'], ['legend_ray', '13_page_legend']]) { await ev((s) => { G.ui.clear(); G.notes.open(s); }, id); await wait(700); await shot(name); }
// everything in the panel fits
const fit = await ev(() => { const b = document.querySelector('.ui-modal-body'); return [b.scrollHeight, b.clientHeight, b.scrollWidth, b.clientWidth]; }); ok(fit[0] <= fit[1] + 1 && fit[2] <= fit[3], 'panel does not scroll as a whole', fit); await T.audit('page');
// clicks: another species, another chapter, take rewards, titles
await T.click('潮', { exact: true }); await T.click('裂浪鲨'); ok(/裂浪鲨/.test(await ev(() => document.querySelector('.nt-page h3').innerText)), 'row click turns the page');
const c0 = await ev(() => G.S.coins); await T.click('收下全部稿费'); await wait(300); ok((await ev(() => G.S.coins)) > c0, 'claim-all button pays', (await ev(() => G.S.coins)) - c0); await shot('14_claimed');
await T.click('称号', { nth: 0 }); await wait(200); await shot('15_titles'); await T.click('见习观测员'); await wait(200); await closeAll(); await wait(3500); await shot('16_badge');
await ev(() => G.panels.codex()); await wait(500); await shot('17_codex_hook'); await T.click('观测手记'); await wait(400); ok(await ev(() => !!document.querySelector('.nt')), 'codex hook opens the journal');
await closeAll(); await ev(() => { G.go('ship', { room: 'hangar' }); }); ok(await ev(() => G.extras.some((x) => x.id === 'notes')), 'extras menu entry');
console.log('errs', T.errs); console.log(bad ? bad + ' FAILED' : 'ALL OK'); await T.close(); process.exit(bad || T.errs.length ? 1 : 0);
