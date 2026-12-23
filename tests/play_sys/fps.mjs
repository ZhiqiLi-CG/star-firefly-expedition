import { serve, launch } from './b.mjs';
const { srv, url } = await serve();
const SETUP = () => { G.addMon(G.makeMon('moss_1a', 14)); G.addMon(G.makeMon('flame_2a', 11)); G.addMon(G.makeMon('tide_1a', 9)); G.S.started = true; G.S.flags.ship_intro = 1; G.S.flags.boss_verda = 1; G.S.coins = 3000; G.save(); };
const measure = (p, ms = 5000) => p.evaluate((ms) => new Promise((res) => { const t = []; let last = performance.now(), n0 = last; const f = (now) => { t.push(now - last); last = now; if (now - n0 < ms) requestAnimationFrame(f); else { t.shift(); t.sort((a, b) => a - b); const avg = t.reduce((a, b) => a + b, 0) / t.length; res({ n: t.length, avg: +avg.toFixed(1), p95: +t[Math.floor(t.length * 0.95)].toFixed(1), p99: +t[Math.floor(t.length * 0.99)].toFixed(1), max: +t[t.length - 1].toFixed(1), fps: +(1000 / avg).toFixed(1), over50: t.filter((x) => x > 50).length, scene: G.sceneName }); } }; requestAnimationFrame(f); }), ms);
for (const rate of [4]) {
  const b = await launch({ viewport: { width: 960, height: 600 } }); const p = b.page; await p.goto(url); await p.waitForTimeout(600); await p.evaluate(SETUP);
  const cdp = await b.context.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  const out = {};
  const scenes = {
    title: () => G.go('title'),
    ship_bridge: () => G.go('ship', { room: 'bridge' }),
    starmap: () => G.go('starmap'),
    world_verda_3: async () => { G.go('world', { planet: 'verda', area: 'verda_3' }); },
    battle_wild: () => G.startBattle({ kind: 'wild', foes: [G.makeMon('moss_2a', 8)], canCatch: true, canRun: true, backdrop: { theme: 'forest', variant: 0, seed: 1 } }),
    battle_boss_star: () => G.startBattle({ kind: 'boss', foes: [G.makeMon('star_4x', 62)], name: 'b', canCatch: false, canRun: false, backdrop: { theme: 'nebula', variant: 2, seed: 7 } }),
    battle_tower_3foes: () => G.startBattle({ kind: 'tower', foes: [G.makeMon('flame_1c', 40), G.makeMon('gale_2c', 40), G.makeMon('bolt_1c', 40)], canCatch: false, canRun: false, backdrop: { theme: 'nebula', variant: 1, seed: 3 } }),
    world_pyra_3: () => G.go('world', { planet: 'pyra', area: 'pyra_3' }),
    world_nebula_3: () => G.go('world', { planet: 'nebula', area: 'nebula_3' }),
    ship_with_team_panel: async () => { G.go('ship', { room: 'lab' }); G.panels.team(); },
  };
  for (const [name, fn] of Object.entries(scenes).filter(([n]) => ['title','starmap','world_verda_3','world_pyra_3','battle_wild','battle_boss_star'].includes(n))) {
    await p.evaluate(() => { G.ui.clear(); G.S.team.forEach(G.healMon); G.go('ship', { room: 'bridge' }); }); await p.waitForTimeout(300);
    await p.evaluate(fn); await p.waitForTimeout(name.startsWith('world') ? 4000 : 1800);
    const w = name.startsWith('world') ? await p.evaluate(() => G.worldState() ? G.worldState().c.wild.length : -1) : null;
    const r = await measure(p, 5000); r.wild = w; out[name] = r;
    console.log(`cpu×${rate} ${name.padEnd(20)} avg ${r.avg}ms p95 ${r.p95} p99 ${r.p99} max ${r.max} fps ${r.fps} >50ms:${r.over50} ${w != null ? 'wilds=' + w : ''} endScene=${r.scene}`);
  }
  console.log('errors:', [...new Set(b.errs)].join(';;') || 'none'); await b.close();
}
srv.close();
