// A player goes through the areas of the chosen planets and clicks every thing on the map the way a player does, with the mouse: props
// of the terrain, ore spots and whatever the stories put there. Then the page is really reloaded and the game is entered again. What was
// stored before the reload must be what is in memory after it, and every thing on the map must look the way it was left.
//   node tests/reload_walk.mjs [planet ids, comma separated; default ferra,glacia]
const { launch, PREP } = await import('./play_lib.mjs');
const only = (process.argv[2] || 'ferra,glacia').split(',');
const T = await launch(); let bad = 0; const fail = (t) => { bad++; console.log('FAIL ' + t); };
const KEY = 'starfirefly_save_v1';
// what the map shows: the state of every prop, the gate and the chest, the label and the mark of every story thing
const look = () => T.ev(() => {
  const w = G.worldState(), out = {}; if (!w) return out;
  for (const e of w.T.ents) { const s = w.c.props[e.key] || {}; out['prop ' + e.k + ' ' + e.key] = [s.lit ? 'lit' : '', s.broken > G.t ? 'broken' : ''].join(''); }
  out.gate = w.T.gateShut() ? 'shut' : 'open'; out.chest = G.S.flags['nook_chest_' + w.area.id] ? 'empty' : 'full'; out.notes = 'struck ' + (w.seq || 0);
  for (const f of G.worldExt) { try { for (const e of f(w.planet.id, w.area.id, w.area) || []) if (e) out['thing ' + e.id] = (e.label || '') + '|' + (e.mark || ''); } catch (err) {} }
  return out;
});
const settle = async () => { for (let i = 0; i < 60; i++) { const s = await T.ev(() => ({ scene: G.sceneName, block: G.ui.isBlocking(), modal: document.querySelectorAll('#ui .ui-back').length })); if (s.scene === 'battle') { await T.ev(() => { try { G.go('world', G.__back); } catch (e) {} }); await T.page.waitForTimeout(300); continue; } if (!s.block && !s.modal) return; if (s.modal) { const closed = await T.ev(() => { const m = [...document.querySelectorAll('#ui .ui-back')].pop(); const b = m.querySelector('.ui-close') || [...m.querySelectorAll('button')].pop(); if (b) { b.click(); return true; } return false; }); if (!closed) await T.page.keyboard.press('Escape'); } else await T.clickXY(480, 520, 60); await T.page.waitForTimeout(60); } };
const enter = async (pid, aid) => { await T.ev(([pid, aid]) => { G.__back = { planet: pid, area: aid }; G.go('world', G.__back); }, [pid, aid]); await T.page.waitForTimeout(500); await settle(); };
// a click on the map at game coordinates, then the walk there
const tap = async (x, y) => { const r = await T.ev(() => { const b = G.canvas.getBoundingClientRect(); return [b.left, b.top, b.width / G.W, b.height / G.H]; }); await T.page.mouse.click(r[0] + x * r[2], r[1] + y * r[3]); for (let i = 0; i < 30; i++) { await T.page.waitForTimeout(120); if (!(await T.ev(() => { const w = G.worldState(); return !!(w && w.path && w.path.length); }))) break; } await T.page.waitForTimeout(150); await settle(); };
try {
  await T.boot(PREP);
  await T.ev(() => { const S = G.S; Object.keys(G.PLANETS).forEach((id) => { S.flags['boss_' + id] = 1; }); S.coins = 99999; S.team.forEach((m) => { m.lv = 70; m.exp = G.expFor(70); m.hp = G.statsOf(m).hp; }); G.save(); });
  const planets = await T.ev(() => Object.values(G.PLANETS).map((p) => ({ id: p.id, areas: p.areas.map((a) => a.id) })));
  for (const p of planets) { if (!only.includes(p.id)) continue;
    for (const aid of p.areas) {
      await enter(p.id, aid);
      const spots = await T.ev(() => { const w = G.worldState(), l = []; for (const e of w.T.ents) if (e.k !== 'patch' && e.k !== 'liq') l.push([e.k + ' ' + e.key, e.x, e.y - 12]); (w.area.ores || []).forEach((o, i) => l.push(['ore ' + i, o.x, o.y - 6])); for (const f of G.worldExt) { try { for (const e of f(w.planet.id, w.area.id, w.area) || []) if (e && e.onClick) l.push(['thing ' + e.id, e.x, e.y - (e.h || 40) / 2]); } catch (err) {} } return l; });
      // notes are struck low to high first, so that the gate opens the way a player opens it
      const notes = await T.ev(() => G.worldState().T.ents.filter((e) => e.note != null).sort((a, b) => a.note - b.note).map((e) => [e.x, e.y - 12]));
      for (const [x, y] of notes) await tap(x, y);
      for (const [name, x, y] of spots) for (let k = 0; k < 3; k++) { await tap(x, y); if ((await T.ev(() => G.sceneName)) !== 'world') await enter(p.id, aid); }
      await T.page.waitForTimeout(300); await settle(); await enter(p.id, aid);
      const before = await look(), mem = await T.ev(() => JSON.stringify(G.S)), stored = await T.ev((k) => localStorage.getItem(k), KEY);
      if (mem !== stored) { const a = JSON.parse(mem), b = JSON.parse(stored || '{}'), d = []; const diff = (x, y, q) => { if (d.length > 8) return; if (x && typeof x === 'object' && y && typeof y === 'object') { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) diff(x[k], y[k], q + '.' + k); } else if (JSON.stringify(x) !== JSON.stringify(y) && !/stats\.steps|sky\.clock/.test(q)) d.push(`${q}: ${JSON.stringify(x)} in memory, ${JSON.stringify(y)} stored`); }; diff(a, b, 'S'); if (d.length) fail(`${aid}: not everything was written to the save before the reload: ${d.join('; ')}`); }
      // the player closes the page without warning (no pagehide save) and comes back
      await T.page.evaluate(() => { window.stop(); }); await T.boot(null);
      const back = await T.ev(() => JSON.stringify(G.S));
      if (stored && JSON.stringify(JSON.parse(back)) !== JSON.stringify(JSON.parse(stored))) { const a = JSON.parse(stored), b = JSON.parse(back), d = []; const diff = (x, y, q) => { if (d.length > 8) return; if (x && typeof x === 'object' && y && typeof y === 'object') { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) diff(x[k], y[k], q + '.' + k); } else if (JSON.stringify(x) !== JSON.stringify(y) && !/stats\.steps|sky\.clock/.test(q)) d.push(`${q}: ${JSON.stringify(x)} stored, ${JSON.stringify(y)} after the reload`); }; diff(a, b, 'S'); if (d.length) fail(`${aid}: the reload changed the save: ${d.join('; ')}`); }
      await enter(p.id, aid);
      const after = await look(), lost = Object.keys(before).filter((k) => before[k] !== after[k]).map((k) => `${k}: "${before[k]}" -> "${after[k]}"`);
      console.log(`${aid}: ${spots.length} spots clicked; after the reload ${lost.length ? 'CHANGED: ' + lost.join('; ') : 'everything looks the same'}`);
    } }
  console.log('page errors', T.errs.length, T.errs.slice(0, 5)); if (T.errs.length) bad++;
} finally { try { await T.b.close(); T.srv.close(); } catch (e) {} }
console.log(bad ? bad + ' PROBLEM(S)' : 'no save problem'); process.exit(bad ? 1 : 0);
