// Late-game repairs, each checked with real mouse clicks. node tests/x_late_fixes.mjs [part ...]
// parts: outer follow cabin starmap codex mining settings dispatch aid link stele lead firstboss goal nextup sky shore loss rival8
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { launch, PREP } from './play_lib.mjs';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'shots/late_fix'); fs.mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2), want = (p) => !only.length || only.includes(p);
const T = await launch(), P = T.page, ev = T.ev, wait = (ms) => P.waitForTimeout(ms); let bad = 0, n = 0; await T.boot(PREP);
const ok = (c, m, x) => { n++; if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + m + (x === undefined ? '' : '  [' + (typeof x === 'string' ? x : JSON.stringify(x)) + ']')); };
const shot = (k) => P.screenshot({ path: path.join(OUT, k + '.png') });
const until = async (f, a, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(50); } return false; };
const ch2 = (s, done) => ev(([s, done]) => { const S = G.S; G.allPlanets().forEach((p) => { S.flags['boss_' + p] = 1; }); S.c2_state = { v: 1, open: 1, call: 2, p: {}, atlas: {}, phase: 0, aid: {}, won: done ? 1 : 0, name: '小灯笼' }; G.PLANET_ORDER.forEach((p) => { S.c2_state.p[p] = { s, n: 0 }; }); if (done) S.flags.c2_done = 1; else delete S.flags.c2_done; }, [s, done]);
const go = async (a, x, y) => { await ev(([a, x, y]) => { G.ui.clear(); G.go('world', { planet: a.split('_')[0], area: a, x, y }); const s = G.worldState(); s.banner = 99; s.c.wild = []; s.area.maxWild = -1; }, [a, x, y]); await wait(400); };
const extra = async (id) => { await ev((id) => { G.ui.clear(); G.go('ship', { room: 'bridge' }); (G.extras || []).find((e) => e.id === id).open(); }, id); await wait(500); };
const inView = (re) => ev((re) => { const b = [...document.querySelectorAll('.ui-modal button')].find((e) => new RegExp(re).test(e.textContent)); if (!b) return null; const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return { x, y, top: b.contains(document.elementFromPoint(x, y)) }; }, re);
const dialog = () => ev(() => { const d = document.querySelector('#ui .ui-dialog'); return d ? d.getAttribute('aria-label') || d.innerText : ''; });

if (want('outer')) {
  console.log('chapter two and the outer ring'); await ch2(1); await ev(() => { G.S.c2_state.p.mire = { s: 0, n: 0 }; });
  T.errs.length = 0; const outer = await ev(() => G.allPlanets().filter((p) => !G.PLANET_ORDER.includes(p)));
  for (const p of outer) { await go(p + '_1', 480, 520); await P.mouse.click(520, 500); await wait(300); }
  ok(outer.length === 6 && !T.errs.length, 'no error on any outer place', T.errs.slice(0, 2)); ok(await ev(() => Object.keys(G.S.c2_state.p).every((p) => G.PLANET_ORDER.includes(p))), 'the save keeps the seven planets only');
}
if (want('stele')) {
  console.log('things that were covered: one click on each reaches it');
  const reach = async (area, id, set) => { await ch2(1); await ev(set || (() => {})); await go(area, 480, 545);
    const e = await ev((id) => { const w = G.worldState(); for (const f of G.worldExt) for (const e of f(w.planet.id, w.area.id, w.area) || []) if (e && e.id === id) return { x: e.x, y: e.y, h: e.h || 72 }; return null; }, id); if (!e) { ok(false, `${area} ${id} is there`); return; }
    await P.mouse.move(e.x, e.y - e.h * 0.5); await P.mouse.click(e.x, e.y - e.h * 0.5); const got = await ev(() => { const i = G.worldState().intent; return i && i.ref && i.ref.id; }); ok(got === id, `${area} ${id}`, got || 'nothing'); };
  await reach('terron_1', 'c2_stele0'); await until(() => G.ui.isBlocking()); ok(/岩最先合眼/.test(await dialog()), 'the first stele is read', await dialog());
  await reach('pyra_1', 'lg_mantis_yan', () => { G.S.flags.lg_mantis_st = { step: 1, mark: { pyra_1: 1 } }; }); await until(() => G.ui.isBlocking()); ok(await dialog(), '燕迟 answers', (await dialog()).slice(0, 24)); await shot('yan');
  await reach('pyra_3', 'lg_mantis_ring_pyra_3', () => { G.S.flags.lg_mantis_st = { step: 0, mark: {} }; });
  await reach('volta_1', 'tb_lamp2', () => { G.S.flags.tb_tales = { v1: { s: 1 } }; }); await reach('marea_1', 'c2_bell3'); await reach('marea_1', 'ta_m2who'); await reach('aeris_1', 'tc_queqi');
  await reach('aeris_2', 'tc_nieye'); await reach('aeris_2', 'lg_tort_beast', () => { G.S.flags.lg_tort_st = { step: 1, fs: {}, found: [], site: 'aeris_2', mv: Date.now() + 1e9, here: 1 }; });
}
if (want('follow')) {
  console.log('the companion gives way'); await ch2(1); await ev(() => { G.S.flags.fw_st = null; delete G.S.flags.fw_st; }); await go('terron_1', 480, 545);
  const e = await ev(() => { const q = G.chapter2.STELES[0].at, p = G.follow.run().pal; p.x = q[0]; p.y = q[1] + 6; p.trail = []; p.goal = null; p.still = 0; p.aside = G.t + 99; return { x: q[0], y: q[1] }; }); await wait(120); await shot('pal_on_stele');
  await P.mouse.click(e.x, e.y - 20); ok(await ev(() => (G.worldState().intent || { ref: {} }).ref.id === 'c2_stele0'), 'standing on the stele, the click goes to the stele'); await until(() => G.ui.isBlocking()); ok(/岩最先合眼/.test(await dialog()), 'and reads it');
  await ev(() => { G.ui.clear(); const q = G.chapter2.STELES[0].at, p = G.follow.run().pal; p.x = q[0]; p.y = q[1] + 6; p.trail = []; p.goal = null; p.aside = 0; }); await P.mouse.move(200, 300); await wait(2600);
  const d = await ev(() => { const q = G.chapter2.STELES[0].at, p = G.follow.run().pal; return { dx: Math.round(p.x - q[0]), dy: Math.round(p.y - q[1]) }; }); ok(Math.abs(d.dx) > 30 || Math.abs(d.dy) > 40, 'left alone it steps aside', d); await shot('pal_aside');
  const c = await ev(() => { const p = G.follow.run().pal; return { x: p.x, y: p.y - p.h * 0.45 - p.alt }; }); await P.mouse.click(c.x, c.y); await until(() => !!document.querySelector('.fw-card'), null, 3000); ok(await ev(() => !!document.querySelector('.fw-card')), 'in the open it still answers a click');
}
if (want('cabin')) {
  console.log('the cabin'); await extra('cabin'); await ev(() => { G.S.coins = 500; });
  const cv = await ev(() => { const r = document.querySelector('.cabin-wrap canvas').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const pick = async () => { for (let y = cv.y + 90; y < cv.y + cv.h - 10; y += 26) for (let x = cv.x + 30; x < cv.x + cv.w - 20; x += 34) { await P.mouse.click(x, y); if (await ev(() => !!document.querySelector('.cabin-info b'))) return true; } return false; };
  ok(await pick(), 'a creature is chosen by a click'); await T.click('喂食', { wait: 60 }); await T.click('抚摸', { wait: 60 }); await T.click('玩耍', { wait: 60 }); ok(await ev(() => G.S.coins) === 480, 'one snack paid', await ev(() => G.S.coins));
  await wait(7500); await T.click('喂食', { wait: 60 }); ok(await ev(() => G.S.coins) === 460, '喂食, 抚摸: the snack was eaten and feeding works again', await ev(() => G.S.coins)); await wait(7500);
  await T.click('玩耍', { wait: 60 }); await T.click('抚摸', { wait: 60 }); await T.click('喂食', { wait: 60 }); ok(await ev(() => G.S.coins) === 460, 'nothing is paid while the ball rolls'); await wait(12000); await T.click('喂食', { wait: 60 }); ok(await ev(() => G.S.coins) === 440, '玩耍, 抚摸: the game ended and feeding works', await ev(() => G.S.coins)); await shot('cabin');
}
if (want('starmap')) {
  console.log('the named star'); await ev(() => { G.ui.clear(); delete G.S.flags.c2_done; }); await ch2(4); await ev(() => G.go('starmap')); await wait(300); await P.mouse.click(578, 226); await wait(300); ok(!(await dialog()), 'not there before the end of the chapter');
  await ch2(4, 1); await wait(3500); await shot('starmap'); await P.mouse.click(578, 226); await wait(700); ok(/小灯笼/.test(await dialog()), 'shown with the name the player gave; a click tells about it', await dialog());
}
if (want('codex')) {
  console.log('the codex'); await ev(() => { G.ui.clear(); G.go('ship', { room: 'bridge' }); }); await wait(300); await T.click('图鉴', { any: true, wait: 600 });
  const t = await ev(() => { const l = [...document.querySelectorAll('.ui-modal .tab')].map((e) => e.innerText.trim()), names = Object.values(G.ELS).map((e) => e.name); return { miss: names.filter((x) => !l.some((q) => q.includes(x))), n: names.length }; }); ok(t.n === 14 && !t.miss.length, 'a tab for each of the 14 elements', t); await shot('codex');
}
if (want('mining')) {
  console.log('the asteroid drill'); await ev(() => { delete G.S.x_mining; }); await extra('mining'); const b = await inView('^开始钻探$'); ok(b && b.top && await ev(() => { const q = document.querySelector('.ui-modal-body'); return q.scrollTop === 0; }), 'the start button is in view without scrolling', b); await shot('mining');
  const h = await ev(() => { const q = document.querySelector('.ui-modal-body'); return q.scrollHeight - q.clientHeight; }); ok(h <= 1, 'nothing below the fold', h); await P.mouse.click(b.x, b.y); await wait(200); ok(await ev(() => G.S.x_mining.used) === 1, 'the click starts the round'); await T.click('提前结算', { wait: 300 }); ok((await inView('^再来一局$') || {}).top, 'afterwards it offers another round'); await shot('mining_end');
}
if (want('settings')) {
  console.log('settings'); await ch2(4, 1); await extra('settings'); ok(/13 \/ 13/.test(await ev(() => document.querySelector('.settings-stat').innerText)), 'guardians counted out of thirteen');
  for (const bad of ['hello world', '{"v":1,', 'eyJ2IjoxLA==', '随便写点什么']) { await ev(() => { document.querySelectorAll('.toast,.ui-toast').forEach((e) => e.remove()); }); await P.fill('#settings-import', bad); await T.click('导入存档', { exact: true, wait: 250 }); const s = await ev(() => document.body.innerText.split('\n').filter((l) => /导入失败/.test(l)).pop() || ''); ok(s && !/[A-Za-z]{3}/.test(s), `「${bad}」`, s); }
  await shot('settings');
}
if (want('dispatch')) {
  console.log('dispatch'); await extra('expedition'); const l = await ev(() => [...document.querySelectorAll('.expedition-row .btn b')].slice(0, 6).map((b) => { const r = b.getBoundingClientRect(); return [b.textContent, Math.round(r.width), Math.round(r.height)]; })); ok(l.length >= 3 && l.every((q) => q[2] < 24 && q[1] > 30), 'the times stand on one line', l); await shot('dispatch');
}
if (want('aid')) {
  console.log('helpers in the dream'); await ch2(4); await ev(() => { const c = G.S.c2_state; c.phase = 1; G.PLANET_ORDER.forEach((p) => { c.aid[p] = 1; }); }); await go('nebula_3', 560, 470); await P.mouse.click(510, 390);
  for (let i = 0; i < 60 && !(await ev(() => /请哪位守护者/.test(document.getElementById('ui').innerText))); i++) { if (await dialog()) await P.keyboard.press('Space'); await wait(120); }
  const b = await ev(() => [...document.querySelectorAll('.ui-modal .card')].map((e) => [e.disabled, /已经出过手/.test(e.innerText)])); ok(b.length === 7 && b.every((q) => !q[0] && !q[1]), 'all seven used: all seven can be asked again', b); await shot('aid');
}
if (want('lead')) {
  console.log('the wrong companion: 让它领路 goes on with the same spot'); await ev(() => { G.S.team = [G.makeMon('moss_2a', 40), G.makeMon('tide_1b', 40)]; delete G.S.flags.fw_st; }); await go('verda_1', 640, 500); await wait(900);
  await P.mouse.click(770, 434); ok(await until(() => [...document.querySelectorAll('#ui button')].some((b) => /让它领路/.test(b.innerText))), 'the card opens'); await wait(400); await T.click('让它领路', { wait: 200 });
  ok(await until(() => { const r = G.follow.run(); return r && r.act; }, null, 9000), 'the new leader starts on the spot without another click'); ok(await ev(() => G.S.team[0].sp === 'tide_1b'), 'it leads the team'); ok(await until(() => G.S.flags.fw_st && G.S.flags.fw_st.found['verda_1#1'], null, 15000), 'and the find is recorded'); await shot('lead');
}
const toBoss = async () => { const b = await ev(() => { const a = G.worldState().area; return [a.boss.x, a.boss.y - 40]; }); await P.mouse.click(b[0], b[1]); let asked = false; // the talk, the offer, the fight
  for (let i = 0; i < 80; i++) { const q = await ev(() => ({ b: G.sceneName === 'battle', ask: !!document.querySelector('.sk-ask'), d: !!document.querySelector('#ui .ui-dialog'), go: ([...document.querySelectorAll('#ui .ui-back:last-child button')].map((e) => e.innerText.trim()).find((l) => /挑战|应战|开始/.test(l))) })); if (q.ask) { asked = true; break; } if (q.b) break; if (q.go) await T.click(q.go, { wait: 300 }); else if (q.d) await P.keyboard.press('Space'); await wait(200); }
  return { asked, battle: await ev(() => G.sceneName === 'battle') }; };
if (want('firstboss')) {
  console.log('the first guardian under a sky event');
  const setup = async (one) => { await ev((one) => { G.ui.clear(); G.allPlanets().forEach((p) => { delete G.S.flags['boss_' + p]; }); delete G.S.c2_state; if (one) G.S.flags.boss_marea = 1; G.S.team = [G.makeMon('tide_1c', 40)]; const w = G.sky.LIST.find((q) => q.pid === 'verda' || /^verda_/.test(q.id)), a = G.PLANETS.verda.areas.findIndex((x) => x.boss); G.sky.demo('verda', w.id, { card: false, area: a }); G.worldState().c.wild = []; G.worldState().area.maxWild = -1; }, one); await wait(900); };
  await setup(false); const a = await toBoss(); ok(!a.asked && a.battle, 'nobody beaten yet: straight to the fight', a); await wait(600); ok(await ev(() => !(G.sky.battle && G.sky.battle.on)), 'the sky changes nothing in that fight'); await ev(() => G.endBattle({ win: false, ran: true })); await wait(700);
  await setup(true); const b = await toBoss(); ok(b.asked, 'one guardian beaten: the choice is offered', b); await ev(() => { G.ui.clear(); G.go('ship', { room: 'bridge' }); }); await wait(400);
}
const menu = () => until(() => [...document.querySelectorAll('.bt-menu button')].some((b) => b.offsetWidth && b.innerText.trim() === '技能'), null, 30000);
if (want('goal')) {
  console.log('a first capture completes the first goal'); await ev(() => { G.ui.clear(); G.newGame && 0; ['m_firstwin', 'm_firstcatch'].forEach((q) => { delete G.S.quests[q]; }); G.S.quests.m_launch = { p: 1, done: 1 }; if (G.S.quests._m) G.S.quests._m.catches = 0; G.S.stats.wins = 0; G.S.bag.capsule = 5; G.S.team = [G.makeMon('tide_1a', 12)]; }); await go('verda_1', 480, 520); await ev(() => G.hud.refresh()); await wait(300);
  const g0 = await ev(() => document.querySelector('.sf-hud-goal').innerText); ok(/收容/.test(g0) && /打赢/.test(g0), 'the goal names both ways', g0);
  await ev(() => { G.startBattle({ kind: 'wild', canCatch: true, canRun: true, foes: [G.makeMon('moss_1a', 5)], backdrop: G.worldState().area.backdrop }); const c = document.querySelector('.bt-menu'); void c; }); await menu(); await wait(500); await ev(() => { window.__r = Math.random; Math.random = () => 0.01; });
  await T.click('背包', { wait: 500, any: true }); await T.click('萤光胶囊', { wait: 400, any: true }); const back = await until(() => G.sceneName !== 'battle', null, 40000); await ev(() => { Math.random = window.__r; }); await wait(800);
  ok(back && await ev(() => G.S.team.length + G.S.box.length >= 2), 'caught with a capsule'); ok(await ev(() => G.S.stats.wins === 0 && G.quests.isDone('m_firstwin')), 'the first goal is done without a win'); const g1 = await ev(() => { G.hud.refresh(); return document.querySelector('.sf-hud-goal').innerText; }); ok(g1 !== g0, 'the bar shows the next goal', g1);
}
if (want('nextup')) {
  console.log('the list of who comes next: those able to fight first'); await ev(() => { G.ui.clear(); G.S.team = ['tide_1c', 'moss_1b', 'flame_1b', 'rock_1b'].map((q) => G.makeMon(q, 40)); G.S.team[1].hp = 0; }); await go('verda_1', 480, 520);
  await ev(() => G.startBattle({ kind: 'wild', canCatch: true, canRun: true, foes: [G.makeMon('moss_1a', 5)], backdrop: G.worldState().area.backdrop })); await menu(); await wait(500); await T.click('星灵', { exact: true, any: true, wait: 500 });
  const rows = await ev(() => [...document.querySelectorAll('.bt-pop .bt-row')].map((r) => [!r.classList.contains('dis'), r.querySelector('.t1 span').innerText])), nm = await ev(() => G.S.team.map((m) => G.monName(m))); ok(rows.length === 4 && rows.map((r) => r[1]).join() === [nm[2], nm[3], nm[0], nm[1]].join() && rows.map((r) => +r[0]).join('') === '1100', 'order', rows); await shot('nextup');
  await P.locator('.bt-pop .bt-row').first().click(); await menu(); ok(await ev((n) => document.querySelector('#ui').innerText.includes(n), nm[2]), 'a click on the first row sends that one'); await ev(() => G.endBattle({ win: false, ran: true })); await wait(500);
}
if (want('sky')) {
  console.log('the sky waits for the story'); const W = await ev(() => G.sky.LIST.find((q) => q.pid === 'volta' || /^volta_/.test(q.id)).id);
  await ch2(1); await ev((w) => { Object.assign(G.S.c2_state, { call: 1 }); G.ui.clear(); G.sky.demo('volta', w, { area: 0 }); G.S.c2_state.p.volta = { s: 1, n: 0 }; const c = G.worldState().c; c.wild = []; G.worldState().area.maxWild = -1; G.chapter2.relay.on = true; G.chapter2.relay.i = 1; G.chapter2.relay.until = G.t + 6; }, W); await wait(4500);
  ok(await ev(() => G.chapter2.relay.on && !G.sky.ev), 'no event starts during the relay'); await shot('sky_held'); ok(await until(() => !G.chapter2.relay.on && G.sky.ev, null, 9000), 'it comes once the relay is over'); await wait(1500); await shot('sky_after');
  await ev((w) => { G.sky.stop(); G.sky.demo('verda', w); G.ui.dialog(['一句话。', '两句话。']); }, await ev(() => G.sky.LIST.find((q) => q.pid === 'verda' || /^verda_/.test(q.id)).id)); await wait(3000); ok(await ev(() => !G.sky.ev), 'no event while somebody is talking'); await shot('sky_talk'); await P.keyboard.press('Space'); await wait(200); await P.keyboard.press('Space'); await wait(200); await P.keyboard.press('Space'); ok(await until(() => !G.ui.isBlocking() && G.sky.ev, null, 9000), 'and it comes after the talk'); await ev(() => G.sky.stop());
}
const labels = async (ms = 30000) => { const seen = []; for (const t0 = Date.now(); Date.now() - t0 < ms;) { const d = await dialog(); if (!d) { await wait(250); if (!(await dialog())) break; continue; } if (seen[seen.length - 1] !== d) seen.push(d); await P.keyboard.press('Space'); await wait(70); } return seen; };
if (want('shore')) {
  console.log('the third call in two scenes'); await ch2(4); await ev(() => { const c = G.S.c2_state; c.call = 1; delete c.shore; c.p.nebula = { s: 0, n: 0 }; G.go('ship', { room: 'bridge' }); });
  ok(await until(() => document.querySelector('#ui .ui-dialog'), null, 9000), 'the call comes on the ship'); const a = (await labels()).filter((v) => !/^托付/.test(v)); ok(a.length === 9 && /去送灯/.test(a[a.length - 1]), 'first scene ends with 去送灯', a.map((v) => v.slice(0, 14))); ok(await ev(() => G.S.c2_state.call === 2 && G.S.c2_state.shore === 1), 'the second scene is noted');
  await ev(() => { G.save(); G.load(); }); await go('verda_1', 480, 520); await wait(1800); ok(!(await dialog()), 'elsewhere nobody calls'); await go('nebula_1', 480, 520); ok(await until(() => document.querySelector('#ui .ui-dialog'), null, 9000), 'after a reload: 季临 calls on arrival at 星渊'); await shot('shore');
  const b = await labels(); ok(b.length === 8 && /数过有多少盏灯/.test(b[0]) && /那边冷/.test(b[b.length - 1]), 'all of the second scene', b.length); await go('nebula_1', 480, 520); await wait(2200); ok(!(await dialog()) && await ev(() => G.S.c2_state.shore === 2), 'only once');
}
if (want('loss')) {
  console.log('a lost relay or moth battle says what to do next'); await ev(() => { window.__t = []; const t = G.ui.toast; G.ui.toast = function (x) { window.__t.push(x); return t.apply(this, arguments); }; });
  const lose = async () => { ok(await until(() => G.sceneName === 'battle', null, 6000), 'the battle starts'); await wait(400); await ev(() => { window.__t.length = 0; G.S.team.forEach((m) => { m.hp = 0; }); G.endBattle({ win: false, ran: false, caught: null }); }); await wait(500); return ev(() => window.__t.join(' | ')); };
  await ch2(1); await ev(() => { G.S.c2_state.p.volta = { s: 1, n: 2 }; }); await go('volta_1', 480, 520); await ev(() => { const R = G.chapter2.relay, run = G.chapter2.RUNS[2]; R.on = true; R.i = run.length - 1; R.until = G.t + 60; R.span = 60; }); await wait(200);
  const q = await ev(() => { const run = G.chapter2.RUNS[2]; return G.chapter2.RODS[run[run.length - 1]]; }); await P.mouse.click(q[0], q[1] - 40); const r = await lose(); ok(/再送一次/.test(r), 'relay', r); ok(await ev(() => G.S.c2_state.p.volta.n === 2), 'two deliveries are kept');
  await ch2(1); await ev(() => { G.S.team.forEach((m) => { m.hp = G.statsOf(m).hp; }); G.S.c2_state.p.aeris = { s: 1, n: 2 }; }); await go('aeris_3', 480, 520); await wait(500); const at = await ev(() => { const m = G.chapter2.moth; m.mode = 'rest'; m.span = 60; m.until = G.t + 60; return [m.x, m.y]; }); await P.mouse.click(at[0], at[1] - 44); const m = await lose(); ok(/再追它一次/.test(m), 'moth', m);
}
if (want('rival8')) {
  console.log('the last rival fight: nobody stands behind the exit sign'); await ev(() => { G.ui.clear(); G.PLANET_ORDER.forEach((p) => { G.S.flags['boss_' + p] = 1; }); delete G.S.c2_state; const s = G.rivals.state(); s.rival = 7; }); await go('nebula_3', 76, 400);
  const e = await ev(() => { for (const f of G.worldExt) for (const e of f('nebula', 'nebula_3', G.worldState().area) || []) if (e && e.id === 'rv_rival') return [e.x, e.y]; return null; }); ok(e, 'she waits there', e); if (e) { await P.mouse.click(e[0], e[1] - 30); await until(() => G.ui.isBlocking()); await wait(500); const u = await ev(() => [G.worldState().player.x, G.worldState().player.y]); ok(u[0] > 150, 'the pilot talks clear of the sign', u); await shot('rival8'); }
  await ev(() => G.ui.clear());
}
if (want('link')) {
  console.log('the partner list');
  await ev(() => { G.ui.clear(); G.S.flags.boss_marea = 1; const mk = (sp) => { const m = G.makeMon(sp, 45); return m; }; G.S.team = ['flame_1c', 'star_1c', 'tide_1c', 'moss_1c', 'gear_1c', 'frost_1c'].map(mk); const f = mk('rock_2c'); f.defMul = 4; f.atkMul = 0.1; G.startBattle({ kind: 'trainer', foes: [f], name: '对手', canRun: true }); });
  await until(() => [...document.querySelectorAll('.bt-menu .btn')].some((b) => /技能/.test(b.innerText)), null, 20000); await wait(500); await ev(() => { const b = G.link.battle(); b.link.p.g = 100; G.emit('linkGauge', { b, p: 100, f: 0, got: [], arm: '' }); }); await until(() => G.link.ready());
  const g = await ev(() => { const r = document.querySelector('.lk-go').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }); await P.mouse.click(g.x, g.y); await wait(500); await shot('link');
  const r = await ev(() => { const p = document.querySelector('.lk-pop').getBoundingClientRect(), L = [...document.querySelectorAll('.lk-it')].map((e) => e.getBoundingClientRect()); return { top: p.top, bottom: p.bottom, n: L.length, inside: L.every((q) => q.bottom <= p.bottom && q.right <= p.right && q.height > 40) }; }); ok(r.top > 460 && r.n === 5 && r.inside, 'five partners fit in the bar at the bottom', r);
  const q = await ev(() => { const r = document.querySelectorAll('.lk-it')[4].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }); await P.mouse.move(q.x, q.y); await wait(150); ok(!/占用这一回合/.test(await ev(() => document.querySelector('.lk-tip').innerText)), 'pointing at one shows its whole text', await ev(() => document.querySelector('.lk-tip').innerText)); await shot('link_hover');
  await P.mouse.click(q.x, q.y); ok(await until(() => !!G.link.cine(), null, 4000), 'a click calls the partner');
}
console.log(T.errs.length ? 'page errors: ' + T.errs.slice(0, 4).join('\n') : 'no page errors'); console.log(bad || T.errs.length ? `${bad} of ${n} FAILED` : `all ${n} passed`); await T.close(); process.exit(bad || T.errs.length ? 1 : 0);
