// A player walks every area of the chosen planets and clicks every thing a place adds to it (people, clue spots, switches), pressing
// through whatever opens. After each click the save is checked: the state must serialise, G.save() must succeed, what is stored must be
// what is in memory, and a fresh load of the stored text must keep every story flag.
//   node tests/save_walk.mjs [planet ids, comma separated; default all]
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { launch, PREP } = await import('./play_lib.mjs');
const arg = process.argv[2] || '', skip = arg.startsWith('-') ? arg.slice(1).split(',') : [], only = arg && !skip.length ? arg.split(',') : null;
const T = await launch(); let bad = 0; const say = (ok, t) => { if (!ok) bad++; if (!ok) console.log('FAIL ' + t); };
try {
  await T.boot(PREP);
  await T.ev(() => { const S = G.S; Object.keys(G.PLANETS).forEach((id) => { S.flags['boss_' + id] = 1; }); S.coins = 99999; S.team.forEach((m) => { m.lv = 70; m.exp = G.expFor(70); m.hp = G.statsOf(m).hp; }); });
  const planets = await T.ev(() => Object.values(G.PLANETS).map((p) => ({ id: p.id, name: p.name, areas: p.areas.map((a) => ({ id: a.id, name: a.name })) })));
  const check = (tag) => T.ev((tag) => {
    const out = []; let text;
    try { text = JSON.stringify(G.S); } catch (e) { return ['state cannot be serialised: ' + e.message]; }
    if (G.save() !== true) out.push('G.save() refused');
    const stored = localStorage.getItem('starfirefly_save_v1'); if (stored !== text) out.push('stored text differs from the state');
    // a value that JSON drops or changes (undefined, NaN, Infinity, Set, Map, Date, function)
    const walk = (v, p) => { if (v === undefined || typeof v === 'function' || (typeof v === 'number' && !isFinite(v)) || v instanceof Set || v instanceof Map || v instanceof Date) out.push('not storable at ' + p); else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], p + '.' + k); };
    walk(G.S, 'S');
    // a fresh load keeps the flags, the bag and the purse
    const keep = G.S; let loaded = null; try { G.load(); loaded = G.S; } finally { G.S = keep; }
    const a = JSON.parse(text), b = JSON.parse(JSON.stringify(loaded));
    const diff = (x, y, p) => { if (out.length > 6) return; if (x && typeof x === 'object' && y && typeof y === 'object') { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) diff(x[k], y[k], p + '.' + k); } else if (JSON.stringify(x) !== JSON.stringify(y)) out.push(`lost on load at ${p}: ${JSON.stringify(x)} -> ${JSON.stringify(y)}`); };
    for (const k of ['flags', 'bag', 'quests', 'coins', 'stats', 'seen', 'caught']) diff(a[k], b[k], k);
    return out;
  }, tag);
  const settle = async () => { for (let i = 0; i < 60; i++) { const s = await T.ev(() => ({ scene: G.sceneName, block: G.ui.isBlocking(), modal: document.querySelectorAll('#ui .ui-back').length })); if (s.scene === 'battle') { await T.ev(() => { try { G.go('world', G.__back); } catch (e) {} }); await T.page.waitForTimeout(300); continue; } if (!s.block && !s.modal) return; if (s.modal) { const closed = await T.ev(() => { const m = [...document.querySelectorAll('#ui .ui-back')].pop(); const b = m.querySelector('.ui-close') || [...m.querySelectorAll('button')].pop(); if (b) { b.click(); return true; } return false; }); if (!closed) await T.page.keyboard.press('Escape'); } else await T.clickXY(480, 520, 60); await T.page.waitForTimeout(60); } };
  let clicks = 0;
  for (const p of planets) { if ((only && !only.includes(p.id)) || skip.includes(p.id)) continue;
    for (const a of p.areas) {
      await T.ev(([pid, aid]) => { G.__back = { planet: pid, area: aid }; G.go('world', G.__back); }, [p.id, a.id]); await T.page.waitForTimeout(500); await settle();
      say(!(await check()).length, `${p.id}/${a.id} on arrival: ${(await check()).join('; ')}`);
      // every click may change the story, so the list is asked for again each round; each id is clicked up to 4 times
      const done = {};
      for (let round = 0; round < 40; round++) {
        const next = await T.ev((done) => { const w = G.worldState(); if (!w) return null; const l = []; for (const f of G.worldExt) { try { for (const e of f(w.planet.id, w.area.id, w.area) || []) if (e && e.onClick) l.push(e); } catch (err) {} } const e = l.find((q) => (done[q.id] || 0) < 4); if (!e) return null; try { e.onClick(); } catch (err) { return { id: e.id, err: String(err) }; } return { id: e.id, label: e.label || '' }; }, done);
        if (!next) break; done[next.id] = (done[next.id] || 0) + 1; clicks++;
        say(!next.err, `${p.id}/${a.id} ${next.id}: click threw ${next.err}`);
        await T.page.waitForTimeout(80); const mid = await check(); say(!mid.length, `${p.id}/${a.id} ${next.id} (${next.label}) while open: ${mid.join('; ')}`);
        await settle(); const after = await check(); say(!after.length, `${p.id}/${a.id} ${next.id} (${next.label}) after: ${after.join('; ')}`);
        if ((await T.ev(() => G.sceneName)) !== 'world') { await T.ev(() => G.go('world', G.__back)); await T.page.waitForTimeout(300); await settle(); }
      }
      console.log(`${p.id}/${a.id}: ${Object.keys(done).length} things`);
    } }
  console.log('clicks', clicks, 'page errors', T.errs.length, T.errs.slice(0, 5));
  if (T.errs.length) bad++;
} finally { try { await T.b.close(); T.srv.close(); } catch (e) {} }
console.log(bad ? bad + ' PROBLEM(S)' : 'all fine'); process.exit(bad ? 1 : 0);
