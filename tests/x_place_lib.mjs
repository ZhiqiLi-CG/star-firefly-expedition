// Shared by tests/x_place_<placeid>.mjs: opens the game in one headless browser, loads the place file if index.html does not have it
// yet, and gives real-click helpers. A click on a thing must reach that thing, dialogue must end, nothing may cover our things.
import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { launch, PREP } from './play_lib.mjs'; export { fightOut } from './play_lib.mjs';
export async function open(pid, before) {
  const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'shots/places'); fs.mkdirSync(DIR, { recursive: true });
  const T = await launch(), P = { T, pid, fails: 0 }, wait = (P.wait = (ms) => T.page.waitForTimeout(ms)), ev = (P.ev = T.ev);
  await T.page.emulateMedia({ reducedMotion: 'reduce' }); await T.boot(PREP);
  const has = await ev(() => [...document.scripts].map((s) => s.src)); for (const f of ['x_place_kit', 'x_place_' + pid]) if (!has.some((s) => s.endsWith(f + '.js'))) await T.page.addScriptTag({ url: `/js/${f}.js` });
  const ok = (P.ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) P.fails++; return c; });
  P.shot = (n) => T.page.screenshot({ path: path.join(DIR, `${pid}_${n}.png`) });
  P.step = () => ev((p) => G.placeKit.step(p), pid);
  P.at = async (n, m) => ok((await P.step()) === n, `step ${n}: ${m}`);
  await ev(([lv, before]) => { // a pilot far enough along: guardians up to `before` beaten, a strong team, no wild creatures in the way
    const S = G.S; G.ui.clear(); S.bag = { potion: 5 }; S.coins = 1000; S.team = ['tide_1a', 'flame_1a', 'gale_1a'].map((s) => G.makeMon(s, lv)); S.box = []; S.flags.hint_props = 1;
    G.PLANET_ORDER.slice(0, before).forEach((p) => { S.flags['boss_' + p] = 1; }); G.quests.evaluate(); G.quests.list.filter((q) => q.main && (!/^m_boss_/.test(q.id) || S.flags[q.id.slice(2)])).forEach((q) => { S.quests[q.id] = { p: 1, done: 1 }; }); G.quests.evaluate();
    for (const p in G.PLANETS) G.PLANETS[p].areas.forEach((a) => { a.maxWild = -1; });
  }, [80, before]);
  const ents = (P.ents = () => ev(() => { const w = G.worldState(), o = []; if (w) G.worldExt.forEach((f) => o.push(...(f(w.planet.id, w.area.id, w.area) || []))); return o.filter((e) => e && e.x > 0).map((e) => ({ id: e.id, x: e.x, y: e.y, h: e.h, hw: e.hw, label: e.label, mark: e.mark })); }));
  // at least half of every thing of ours answers to the pointer, and none of ours takes more than half of somebody else's
  P.covered = async (tag) => { const r = await ev(() => {
    const w = G.worldState(), W = G.scenes.world, list = []; if (!w) return ['no world'];
    G.worldExt.forEach((f) => (f(w.planet.id, w.area.id, w.area) || []).forEach((e) => { if (e && e.x > 0 && e.onClick && !e.low && (e.hw || 26) >= 1) list.push({ kind: 'ext', id: e.id, x: e.x, y: e.y, hw: e.hw || 26, h: e.h || 72 }); }));
    (w.area.npcs || []).forEach((n) => list.push({ kind: 'npc', id: n.id, x: n.x, y: n.y, hw: 26, h: 72 })); (w.area.exits || []).forEach((n) => list.push({ kind: 'exit', id: n.to, x: n.x, y: n.y, hw: 38, h: 92 }));
    const own = list.filter((e) => /^pl_/.test(e.id)), bad = [];
    for (const e of list) { if (!own.includes(e) && !own.some((o) => Math.abs(o.x - e.x) < o.hw + e.hw && o.y > e.y - e.h && o.y - o.h < e.y)) continue; let hit = 0, n = 0;
      for (let y = Math.max(44, e.y - e.h + 3); y <= e.y; y += 6) for (let x = e.x - e.hw * 0.8; x <= e.x + e.hw * 0.8; x += 6) { n++; W.pointer('move', x, y); const h = w.hover; if (h && h.kind === e.kind && (h.ref.id || h.ref.to) === e.id) hit++; }
      if (hit / n < 0.5) bad.push(`${e.id} ${Math.round((hit / n) * 100)}%`); }
    return bad; }); ok(!r.length, `${tag}: nothing covered${r.length ? ' -> ' + r.join(', ') : ''}`); };
  P.go = async (area, tag) => { await ev(([p, a]) => { G.ui.clear(); G.go('world', { planet: p, area: a }); }, [pid, area]); await wait(450); if (tag) { await wait(3200); await P.shot(tag); await P.covered(tag); } };
  // click through whatever dialogue is open; returns the text seen
  P.talk = async () => { let s = '';
    for (let i = 0; i < 120; i++) { const d = await ev(() => { const w = document.querySelector('#ui .ui-dialog-wrap'); return w ? w.innerText.replace(/\s+/g, ' ') : null; });
      if (d == null) { await wait(90); if (!(await ev(() => !!document.querySelector('#ui .ui-dialog-wrap')))) return s; continue; }
      s += d + '\n'; await T.page.mouse.click(480, 520); await wait(20); }
    ok(false, 'dialogue does not end'); return s; };
  P.free = async (tag) => ok(!(await ev(() => G.ui.isBlocking())), `${tag}: screen is free again`);
  // a real click on one of our things, then wait until the pilot has walked up to it
  P.tap = async (id) => { const e = (await ents()).find((v) => v.id === 'pl_' + id); if (!ok(!!e, `thing there: ${id}`)) return false;
    await T.page.mouse.click(e.x, e.y - Math.min(20, e.h / 2)); const hit = await ev(() => { const w = G.worldState(); return w && w.intent && w.intent.kind === 'ext' ? w.intent.ref.id : ''; }); if (hit !== e.id) return ok(false, `click on ${id} reached "${hit}"`);
    for (let i = 0; i < 90; i++) { await wait(100); if (await ev(() => { const w = G.worldState(); return !w || !w.intent; })) return true; } return ok(false, `pilot never arrives at ${id}`); };
  P.press = async (t) => { await wait(120); ok((await T.click(t, { exact: true, wait: 200 })) === true, `button "${t}"`); };
  P.board = async (tag) => { await wait(300); ok(await ev(() => !!document.querySelector('#ui .ui-modal canvas')), `panel open: ${tag}`); await P.shot(tag);
    const a = await T.audit(tag); ok(!a.length, `${tag}: panel layout clean`);
    ok(!(await ev(() => { const B = [...document.querySelectorAll('#ui .ui-modal button, #ui .ui-modal canvas')].map((b) => b.getBoundingClientRect()).filter((r) => r.width); return B.some((p, i) => B.some((q, j) => j > i && p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1)); })), `${tag}: no control covers another`); };
  P.run = () => ev(() => { const r = G.placeKit.run; return r && { over: r.over, msg: r.msg, got: r.got, t: r.t }; });
  P.clickBoard = async (x, y) => { const b = await ev(() => { const r = document.querySelector('#ui .ui-modal canvas').getBoundingClientRect(); return [r.x, r.y]; }); await T.page.mouse.click(b[0] + x, b[1] + y); };
  P.close = async () => { await T.esc(); await wait(200); };
  P.done = async (tag, item, n) => { await ev(() => G.quests.evaluate()); ok(await ev((i) => G.quests.isDone('pl_' + i), pid), 'log entry complete'); ok(await ev(([i, n]) => G.itemCount(i) >= n, [item, n]), 'reward ' + item); await P.free(tag); };
  P.end = async () => {
    await ev(() => { G.quests.openLog(); }); await wait(300); await P.shot('log'); await ev(() => G.ui.clear());
    ok(await ev((p) => { const s = G.placeKit.step(p); G.save(); G.load(); return G.placeKit.step(p) === s; }, pid), 'save and load keep the story');
    ok(await ev((p) => { delete G.S.flags.pl_st; return G.placeKit.step(p) === 0 && !!G.quests.get('pl_' + p).desc; }, pid), 'a save without this story still works');
    ok(!T.errs.length, 'no page error ' + T.errs.slice(0, 3).join(' | ')); console.log(`${pid}: ${P.fails ? P.fails + ' FAILED' : 'ALL PASSED'}`); await T.close(); process.exit(P.fails ? 1 : 0);
  };
  return P;
}
