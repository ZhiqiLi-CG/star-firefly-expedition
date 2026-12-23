import { serve, launch, shotDir } from './b.mjs'; import path from 'node:path';
const { srv, url } = await serve();
const shot = (p, n) => p.screenshot({ path: path.join(shotDir, n + '.png') });
const SETUP = () => { G.addMon(G.makeMon('moss_1a', 14)); G.addMon(G.makeMon('flame_2a', 11)); G.S.started = true; G.S.flags.ship_intro = 1; G.S.flags.boss_verda = 1; G.save(); };
// 1) walking by tap in world on phone/landscape/desktop
for (const [name, opts, touch] of [['390x844p', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }, true], ['844x390l', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }, true], ['1366x768', { viewport: { width: 1366, height: 768 } }, false]]) {
  const b = await launch(opts); const p = b.page; await p.goto(url); await p.waitForTimeout(500); await p.evaluate(SETUP);
  await p.evaluate(() => G.go("world", { planet: "verda", area: "verda_2" })); await p.waitForTimeout(2500);
  const r = await p.evaluate(() => { const q = document.getElementById('stage').getBoundingClientRect(); return { l: q.left, t: q.top, s: G.scale }; });
  const P0 = await p.evaluate(() => ({ x: G.worldState() ? G.worldState().player.x : -1, y: G.worldState() ? G.worldState().player.y : -1, sc: G.sceneName }));
  const tx = 700, ty = 520; const sx = r.l + tx * r.s, sy = r.t + ty * r.s;
  if (touch) await p.touchscreen.tap(sx, sy); else await p.mouse.click(sx, sy);
  await p.waitForTimeout(2500);
  const P1 = await p.evaluate(() => ({ x: G.worldState() ? G.worldState().player.x : -1, y: G.worldState() ? G.worldState().player.y : -1, sc: G.sceneName }));
  console.log(name, 'player', JSON.stringify(P0), '→', JSON.stringify(P1), 'target', tx, ty, 'visible on screen?', sx >= 0 && sx <= (await p.evaluate(() => visualViewport.width)), 'tap at', sx.toFixed(0), sy.toFixed(0), 'vv', await p.evaluate(() => [visualViewport.width, visualViewport.height]));
  await b.close();
}
// 2) verify the viewport fix hypothesis (injected CSS + meta), not editing game files
for (const [name, opts] of [['390x844p', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }], ['768x1024p', { viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }], ['844x390l', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }]]) {
  const b = await launch(opts, { init: () => { document.addEventListener('DOMContentLoaded', () => { const m = document.querySelector('meta[name=viewport]'); m.content = 'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover'; const s = document.createElement('style'); s.textContent = 'html,body{position:fixed;inset:0;width:100%;height:100%;overflow:hidden;overscroll-behavior:none}'; document.head.appendChild(s); }); } });
  const p = b.page; await p.goto(url); await p.waitForTimeout(700);
  const g = await p.evaluate(() => { const q = document.getElementById('stage').getBoundingClientRect(); return { inner: [innerWidth, innerHeight], vv: [visualViewport.width, visualViewport.height], stage: [q.left, q.top, q.width, q.height].map((x) => +x.toFixed(0)), s: +G.scale.toFixed(3) }; });
  console.log('FIXED', name, JSON.stringify(g)); await shot(p, 'C_fix_' + name); await b.close();
}
srv.close();
