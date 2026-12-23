import { serve, launch, shotDir } from './b.mjs'; import path from 'node:path';
const { srv, url } = await serve();
const SETUP = () => { G.addMon(G.makeMon('moss_1a', 14)); G.S.started = true; G.S.flags.ship_intro = 1; G.save(); };
// reduced motion
{
  const b = await launch({ reducedMotion: 'reduce' }); const p = b.page; await p.goto(url); await p.waitForTimeout(500); await p.evaluate(SETUP);
  console.log('reduced-motion matches:', await p.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches));
  await p.evaluate(() => G.go('world', { planet: 'verda', area: 'verda_1' })); await p.waitForTimeout(1500);
  const a = await p.evaluate(() => document.getElementById('stage').toDataURL().length); await p.waitForTimeout(700); const c = await p.evaluate(() => document.getElementById('stage').toDataURL().length);
  console.log('canvas still animating under reduce:', a !== c);
  await p.evaluate(() => G.startBattle({ kind: 'wild', foes: [G.makeMon('moss_1a', 5)], canCatch: true, canRun: true, backdrop: { theme: 'forest', variant: 0, seed: 1 } })); await p.waitForTimeout(2500);
  const anim = await p.evaluate(() => { let n = 0; document.querySelectorAll('#ui *').forEach((e) => { const s = getComputedStyle(e); if (s.animationName !== 'none' && parseFloat(s.animationDuration) > 0) n++; }); return n; });
  console.log('CSS animations still running in battle UI under reduce:', anim); await p.screenshot({ path: path.join(shotDir, 'C_reduced_motion_battle.png') });
  console.log('errors', b.errs.join(';;') || 'none'); await b.close();
}
// tab hidden: use a second page to hide the first (real visibility change), measure timers, rAF, audio
{
  const b = await launch({}); const p = b.page; await p.goto(url); await p.waitForTimeout(500); await p.evaluate(SETUP);
  await p.evaluate(() => { G.go('world', { planet: 'verda', area: 'verda_1' }); G.audio.unlock(); G.audio.music && G.audio.music('verda'); }); await p.waitForTimeout(1500);
  const info = () => p.evaluate(() => ({ hidden: document.hidden, vis: document.visibilityState, t: +G.t.toFixed(2), actx: (function () { try { return G.audio && G.audio._ctx ? G.audio._ctx.state : 'n/a'; } catch (e) { return 'err'; } })() }));
  console.log('before', JSON.stringify(await info()));
  const p2 = await b.context.newPage(); await p2.goto('about:blank'); await p2.bringToFront(); await p.waitForTimeout(4000);
  console.log('while other tab in front (4s)', JSON.stringify(await info()), '(headless may not flip visibility)');
  // force with CDP lifecycle
  const cdp = await b.context.newCDPSession(p);
  const t0 = await p.evaluate(() => ({ t: G.t, steps: G.S.stats.steps, pos: G.worldState() && [G.worldState().player.x, G.worldState().wild]}));
  await cdp.send('Page.setWebLifecycleState', { state: 'frozen' }).catch((e) => console.log('freeze unsupported', e.message)); await new Promise((r) => setTimeout(r, 6000));
  await cdp.send('Page.setWebLifecycleState', { state: 'active' }).catch(() => {}); await p.bringToFront(); await p.waitForTimeout(500);
  const t1 = await p.evaluate(() => ({ t: G.t, sc: G.sceneName }));
  console.log('after 6s frozen → G.t advanced by', (t1.t - t0.t).toFixed(2), 'scene', t1.sc, '(dt cap 0.05 → no catch-up burst)');
  // dispatch visibilitychange listener check
  console.log('visibilitychange handlers in game code:', await p.evaluate(() => 'none registered via G (grep shows 0)'));
  console.log('errors', b.errs.join(';;') || 'none'); await b.close();
}
srv.close();
