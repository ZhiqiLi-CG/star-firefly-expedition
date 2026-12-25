// Repairs from the click-through crawl, each checked with real mouse clicks. nice node tests/x_crawl_fixes.mjs [part ...]
// parts: codex gifts dispatch guide settings names bag hints train toasts
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { launch, PREP } from './play_lib.mjs';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'shots/crawl_fixes'); fs.mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2), want = (p) => !only.length || only.includes(p);
const T = await launch(), P = T.page, ev = T.ev, wait = (ms) => P.waitForTimeout(ms); let bad = 0, n = 0;
const boot = async () => { await P.goto(T.url); await ev(() => localStorage.clear()); await T.boot(PREP); }; // a new game each time
await boot();
const ok = (c, m, x) => { n++; if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + m + (x === undefined ? '' : '  [' + (typeof x === 'string' ? x : JSON.stringify(x)) + ']')); };
const shot = (k) => P.screenshot({ path: path.join(OUT, k + '.png') });
const until = async (f, a, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(50); } return false; };
const extra = async (id) => { await ev((id) => { G.ui.clear(); G.go('ship', { room: 'bridge' }); (G.extras || []).find((e) => e.id === id).open(); }, id); await wait(500); };
const go = async (a, x, y) => { await ev(([a, x, y]) => { G.ui.clear(); G.go('world', { planet: a.split('_')[0], area: a, x, y }); const s = G.worldState(); s.banner = 99; s.c.wild = []; s.area.maxWild = -1; }, [a, x, y]); await wait(400); };
const NAME = '八个字的长名字呀';
const cut = (sel) => ev((sel) => [...document.querySelectorAll(sel)].map((e) => [e.textContent, e.scrollWidth, e.clientWidth]).filter((q) => q[1] > q[2]), sel);
const saved = () => ev(() => { for (let i = 0; i < localStorage.length; i++) { try { const o = JSON.parse(localStorage.getItem(localStorage.key(i))); if (o && o.team && o.bag) return { same: JSON.stringify(o.bag) === JSON.stringify(G.S.bag) && o.coins === G.S.coins, flags: o.flags }; } catch (e) { /* another key */ } } return null; });
const battle = (o) => ev((o) => { G.ui.clear(); const S = G.S, m = S.team[0]; m.sp = 'star_1a'; m.nick = o.nick; m.lv = 100; m.moves.forEach((q) => { q.pp = 1; }); m.hp = G.statsOf(m).hp - 9; if (o.status) m.status = o.status; S.team[1].hp = 0; G.go('ship', { room: 'bridge' }); G.startBattle({ kind: 'wild', foes: [G.makeMon('moss_1a', 60)], canCatch: true, canRun: true, backdrop: 'forest' }); }, o).then(() => menu());
const menu = async () => { for (let i = 0; i < 200; i++) { if (await ev(() => [...document.querySelectorAll('.bt-menu button')].some((b) => /背包/.test(b.innerText)))) { await wait(400); return true; } await P.mouse.click(300, 540); await wait(100); } return false; };
// rectangles that overlap a visible toast
const under = (sel) => ev((sel) => { const t = [...document.querySelectorAll('.ui-toast')].map((e) => e.getBoundingClientRect()); if (!t.length) return 'no toast'; return [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.width && t.some((q) => q.left < r.right - 1 && q.right > r.left + 1 && q.top < r.bottom - 1 && q.bottom > r.top + 1); }).map((e) => (e.innerText || e.className).slice(0, 16)); }, sel);
const wipeToasts = () => ev(() => document.querySelectorAll('.ui-toast').forEach((e) => e.remove()));

if (want('codex')) {
  console.log('1 the codex opens smoothly');
  for (const all of [0, 1]) {
    await boot(); await ev((all) => { if (all) Object.keys(G.SPECIES).forEach((s) => { G.S.seen[s] = 1; G.S.caught[s] = 1; }); }, all); await wait(2000);
    await ev(() => { const F = (window.__F = []); let l = performance.now(); const f = () => { const q = performance.now(); F.push(q - l); l = q; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await T.click('图鉴', { any: true, wait: 5000 });
    const r = await ev(() => { let run = 0, best = 0; for (const d of __F) { run = d > 50 ? run + d : 0; best = Math.max(best, run); } return { longestRunMs: Math.round(best), worstFrameMs: Math.round(Math.max(...__F)), over50: __F.filter((d) => d > 50).length }; });
    ok(r.longestRunMs < 600, all ? 'everything caught' : 'mostly unseen', r);
    const blank = () => ev(() => { const L = document.querySelector('.sf-cxgrid').parentElement.getBoundingClientRect(); return [...document.querySelectorAll('.sf-cx canvas')].filter((c) => { const b = c.getBoundingClientRect(); return b.bottom > L.top && b.top < L.bottom; }).map((c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v) => v)).reduce((a, v) => (a[v ? 0 : 1]++, a), [0, 0]); });
    let b = await blank(); ok(b[0] > 10 && !b[1], 'every visible card has its picture [drawn, blank]', b); await shot('codex_' + all);
    await P.mouse.move(480, 400); for (let i = 0; i < 20; i++) { await P.mouse.wheel(0, 400); await wait(30); } await wait(4000); b = await blank(); ok(b[0] > 5 && !b[1], 'also at the end of the list', b); await shot('codex_end_' + all);
    await T.click('潮系', { wait: 2500 }); b = await blank(); ok(b[0] > 5 && !b[1], 'and in one element', b);
  }
}
if (want('gifts')) {
  console.log('2 what is given is saved at once'); await boot(); await go('verda_1', 480, 520);
  const q = await ev(() => { const s = G.worldState().area.npcs.find((e) => e.gift); return s && { x: s.x, y: s.y, id: s.id, item: s.gift.item }; }); await P.mouse.click(q.x, q.y - 34);
  ok(await until(() => !!document.querySelector('#ui .ui-dialog')), 'a click walks up and talks'); for (let i = 0; i < 40 && !(await ev((id) => G.S.flags['npc_' + id], q.id)); i++) { await P.mouse.click(480, 520); await wait(120); }
  let s = await saved(); ok(s && s.same && s.flags['npc_' + q.id], 'the resident\'s gift', q);
  await ev(() => { G.ui.clear(); window.__r = Math.random; Math.random = () => 0.6; });
  const e = await ev(() => { const st = G.worldState(), H = G.terrain.HGT; const g = st.T.ents.filter((p) => p.act && H[p.k] && p.note == null && !['lamp', 'chest', 'burrow'].includes(p.k) && p.act !== 'rare' && !G.terrain.ACT[p.act].hits && !G.terrain.ACT[p.act].later && p.y > 380 && p.y < 560); return g.map((p) => ({ x: p.x, y: p.y - H[p.k][1] * (p.s || 1) * 0.45, k: p.k })); });
  let got = null; for (const p of e) { const c = await ev(() => G.S.coins); await P.mouse.click(p.x, p.y); await wait(120); if ((await ev(() => G.S.coins)) > c) { got = p; break; } } s = await saved(); ok(got && s.same, 'coins from scenery', got && got.k);
  const o = await ev(() => { Math.random = window.__r; const a = G.worldState().area.ores[0]; return { x: a.x, y: a.y, item: a.item, n: G.itemCount(a.item) }; }); await P.mouse.click(o.x, o.y - 8); await until((o) => G.itemCount(o.item) > o.n, o); s = await saved(); ok(s.same && await ev((o) => G.itemCount(o.item) > o.n, o), 'ore');
  await ev(() => { G.S.team = [G.makeMon('moss_2a', 40), G.makeMon('tide_1b', 40)]; delete G.S.flags.fw_st; }); await go('verda_1', 640, 500); await wait(900); await P.mouse.click(770, 434);
  if (await until(() => [...document.querySelectorAll('#ui button')].some((b) => /让它领路/.test(b.innerText)))) { await wait(400); await T.click('让它领路', { wait: 200 }); }
  await until(() => G.S.flags.fw_st && Object.keys(G.S.flags.fw_st.found || {}).length, null, 15000); await wait(60); s = await saved(); ok(s.same && s.flags.fw_st && Object.keys(s.flags.fw_st.found).length === 1, 'a spot found with the companion');
}
if (want('dispatch')) {
  console.log('3 dispatch'); await boot(); await extra('expedition'); ok(!(await ev(() => document.querySelector('.expedition-full'))), 'no notice while a slot is free');
  for (let i = 0; i < 3; i++) { await P.locator('.expedition-row .btn').first().click(); await P.locator('.expedition-pick .card').first().click(); await wait(250); }
  const r = await ev(() => { const m = document.querySelector('.expedition-full'), b = [...document.querySelectorAll('.expedition-row .btn')], h = (e) => Math.round(e.getBoundingClientRect().height); return { note: m && m.innerText, h: m && h(m), dis: b.every((q) => q.disabled && /槽位/.test(q.title)), lab: b.slice(0, 3).map((q) => h(q.querySelector('b'))), slot: [...document.querySelectorAll('.expedition-slot span')].filter((q) => /分钟/.test(q.textContent)).map(h) }; });
  ok(r.note && r.note.includes('三个派遣槽位都已占用') && r.h > 10 && r.dis, 'three out: the reason is on the board', r.note); ok(r.lab.every((v) => v < 24) && r.slot.length === 3 && r.slot.every((v) => v < 26), 'the durations stay on one line', [r.lab, r.slot]); await shot('dispatch_full');
}
if (want('guide')) {
  console.log('4 guide'); await extra('guide'); await T.click('道具', { exact: true, wait: 300 }); const t = await ev(() => [...document.querySelectorAll('.guide-tbl tr')].map((e) => e.innerText).filter((q) => /倍率/.test(q))); const k = await ev(() => Object.values(G.ITEMS).filter((i) => i.mult).length); ok(t.length === k && k >= 3, 'every capsule shows its multiplier', t.map((q) => q.match(/×[\d.]+/)[0])); await shot('guide');
}
if (want('settings')) {
  console.log('5 settings'); await extra('settings'); const l = await ev(() => [...document.querySelectorAll('.settings-stat > div')].map((e) => e.innerText.split('：')[0])); ok(new Set(l).size === l.length && l.includes('收容次数') && l.includes('已收容种类'), 'no two rows share a name', l);
}
if (want('names')) {
  console.log('6 names of eight characters'); await boot(); await battle({ nick: NAME });
  let c = await cut('.bt-name'); ok(!c.length, 'battle plate', c); await shot('name_plate'); await ev(() => { G.S.team[0].status = 'burn'; });
  await boot(); await battle({ nick: NAME, status: 'burn' }); c = await cut('.bt-name'); const f = await ev(() => { const p = document.querySelector('.bt-plate.bt-p').getBoundingClientRect(); return [...document.querySelectorAll('.bt-p .bt-pl-top > *')].every((e) => e.getBoundingClientRect().right <= p.right - 8); }); ok(!c.length && f, 'with a status as well, inside the plate', c); await shot('name_plate_status');
  await boot(); await ev((s) => { G.S.team.concat(G.S.box).forEach((m) => { m.nick = s; m.lv = 60; }); G.allPlanets().forEach((p) => { G.S.flags['boss_' + p] = 1; }); G.ui.clear(); G.rift.open(); }, NAME); await wait(700);
  c = await cut('.rf-mon .nm, .rf-pk .nm'); ok(!c.length, 'rift gate', c.slice(0, 2)); await shot('rift_gate'); await T.click('走进裂隙', { any: true, wait: 1500 }); await shot('rift_map'); c = await cut('.rf-mon .nm'); const w = await ev(() => { const r = [...document.querySelectorAll('.rf-bot > *')].map((e) => e.getBoundingClientRect()); return [r.length, Math.round(r[2].right), [...document.querySelectorAll('.rf-fam .t')].every((e) => e.scrollWidth <= e.clientWidth)]; }); ok(!c.length && w[0] === 3 && w[1] <= 960 && w[2], 'rift party cards, and the bar still fits', [c, w]);
  await ev(() => { G.ui.clear(); G.go('ship', { room: 'lab' }); }); await wait(500); await P.mouse.click(490, 372); await wait(800); await T.click('伙伴', { wait: 400 }); const k = await ev(() => document.querySelectorAll('.lo-card .n').length); c = await cut('.lo-card .n'); const w2 = await ev(() => [...document.querySelectorAll('.lo-card')].filter((e) => { const b = e.querySelector('.lo-new'); if (!b) return false; const r = document.createRange(); r.selectNodeContents(e.querySelector('.n')); const p = r.getBoundingClientRect(), q = b.getBoundingClientRect(); return q.left < p.right - 1 && q.bottom > p.top + 3; }).length); ok(k > 5 && !c.length && !w2, '传记 list, no name under the 新 mark', [k, c.slice(0, 2), w2]); await shot('lore');
}
if (want('bag')) {
  console.log('7 battle bag'); await boot(); await battle({ nick: NAME }); await T.click('背包', { any: true, wait: 700 }); const c = await cut('.bt-row.it .t2'), t = await ev(() => [...document.querySelectorAll('.bt-row.it')].map((e) => e.innerText.replace(/\s+/g, ' '))); ok(t.length >= 8 && !c.length, 'no description ends in dots', c.length ? c : t); await shot('bag');
}
if (want('hints')) {
  console.log('8 buttons that cannot be used say why, or are not there'); await boot(); await T.click('队伍', { any: true, wait: 500 });
  const c = await ev(() => [...document.querySelectorAll('.ui-modal .card')].map((e) => [...e.querySelectorAll('button')].map((b) => b.innerText + (b.disabled ? '!' : '')))); ok(c[0].join() === '详情,使用道具' && c[1].length === 4 && !c.flat().some((q) => /!/.test(q)), 'team', c.slice(0, 2)); await shot('team');
  const a = await ev(() => G.S.team[1].uid); await T.click('上移', { wait: 400 }); ok(await ev((a) => G.S.team[0].uid === a, a), 'the second one moves up');
  await ev(() => { delete G.S.x_mining; }); await extra('mining'); const v = () => ev(() => { const b = [...document.querySelectorAll('.mining-top button')].find((q) => /提前结算/.test(q.innerText || q.textContent)); return getComputedStyle(b).visibility; }); const v0 = await v(); await T.click('开始钻探', { wait: 300 }); const v1 = await v(); await T.click('提前结算', { wait: 300 }); ok(v0 === 'hidden' && v1 === 'visible' && (await v()) === 'hidden', 'drill: 提前结算 is there only during a round', [v0, v1]);
  await ev(() => { G.S.flags.boss_verda = 1; }); await go('verda_1', 480, 520); await ev(() => { G.go('ship', { room: 'hangar' }); }); await wait(600); await P.mouse.click(562, 480); await wait(900); const f = await ev(() => { const m = [...document.querySelectorAll('.ui-modal')].pop(), b = [...m.querySelectorAll('button.tab')]; return { q: b.filter((e) => e.disabled).length, t: b.filter((e) => e.disabled).every((e) => e.title), s: /要等航线打开/.test(m.innerText) }; }); ok(f.q > 5 && f.t && f.s, 'the notebook explains ？？', f); await shot('notebook');
}
if (want('train')) {
  console.log('9 the day of the daily training is the local one'); const h = new Date().getUTCHours();
  const ctx = await T.b.newContext({ viewport: { width: 960, height: 600 }, timezoneId: h >= 10 ? 'Pacific/Kiritimati' : 'Etc/GMT+12' }), g = await ctx.newPage(); await g.goto(T.url); await g.waitForTimeout(600); await g.evaluate(PREP); // where it is already tomorrow, or still yesterday
  const d = await g.evaluate(() => { const t = new Date(), p = (v) => String(v).padStart(2, '0'); const local = t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()); G.S.trainExp = { day: local, n: 3 }; G.S.coins = 1e6; G.extras.find((e) => /train/.test(e.id)).open(); return { local, utc: t.toISOString().slice(0, 10) }; }); await g.waitForTimeout(400);
  await g.locator('.ui-modal .tab', { hasText: '特训' }).first().click(); await g.waitForTimeout(300); const left = async () => +(await g.evaluate(() => (document.querySelector('.ui-modal').innerText.match(/还可特训 (\d)/) || [])[1])); const l0 = await left(); await g.locator('.train-btns button', { hasText: '轻量训练' }).click(); await g.waitForTimeout(400); const l1 = await left(), s = await g.evaluate(() => G.S.trainExp);
  ok(d.local !== d.utc && l0 === 2 && l1 === 1 && s.day === d.local && s.n === 4, 'a save from the same local day keeps its count', [d, l0, l1, s]); await ctx.close();
}
if (want('toasts')) {
  console.log('10 notices stay clear of lists and panels'); await boot(); await battle({ nick: NAME }); const LONG = '特性【测试】这是一条比较长的提示，用来看看它会不会挡住下面的列表、返回按钮或者两块状态牌。';
  for (const [b, k] of [['背包', 'bag'], ['星灵', 'switch']]) { await wipeToasts(); await T.click(b, { any: true, exact: true, wait: 600 }); await P.locator('.bt-plate.bt-p .bt-ab').click(); await wait(300); let u = await under('.bt-row, .bt-popfoot button, .bt-pop h3, .bt-plate'); ok(!u.length, `${b}: the tapped trait text`, u); await ev((s) => { G.ui.toast(s, 4000, { now: true }); }, LONG); await wait(300); u = await under('.bt-row, .bt-popfoot button, .bt-pop h3, .bt-plate'); ok(!u.length, `${b}: with a long one`, u); await shot('toast_' + k); await T.click('返回', { any: true, wait: 400 }); }
  await boot(); await ev(() => { G.allPlanets().forEach((p) => { G.S.flags['boss_' + p] = 1; }); G.S.stats.wins = 99; G.ui.clear(); G.rift.open(); }); await wait(700); const CTL = '#ui button:not(:disabled), #ui .tab, #ui .rf-mon, #ui .rf-top';
  const say = async (k, sel) => { await wipeToasts(); await ev((s) => { G.ui.toast(s, 4000); }, LONG); await wait(300); const u = await under(sel || CTL); await shot('toast_' + k); ok(!u.length, k, u); };
  await say('rift_gate'); await T.click('灯与称号', { any: true, wait: 400 }); await say('rift_lamps'); await T.click('出发', { any: true, exact: true, wait: 400 }); await wipeToasts(); await T.click('走进裂隙', { any: true, wait: 1800 }); await say('rift_map', CTL + ', #ui .rf-veil h2, #ui .rf-sub'); await P.locator('.rf-card').first().click(); await wait(900); await say('rift_map2');
  await extra('sky'); await say('sky', '#ui .ui-modal button:not(:disabled), #ui .ui-modal .tab'); await extra('link'); for (let i = 0; i < 30 && !(await ev(() => !!document.querySelector('.lk-wrap'))); i++) { await P.keyboard.press('Space'); await wait(200); } ok(await ev(() => !!document.querySelector('.lk-wrap')), 'the link panel is open'); await say('link', '#ui .ui-modal button:not(:disabled), #ui .ui-modal .tab');
}
ok(!T.errs.length, 'no page errors', T.errs.slice(0, 3)); console.log(bad ? `${bad} of ${n} failed` : `all ${n} ok`); await T.close(); process.exit(bad ? 1 : 0);
