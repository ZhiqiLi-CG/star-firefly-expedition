import { serve, launch, shotDir } from './b.mjs'; import path from 'node:path';
const { srv, url } = await serve();
for (const [name, opts] of [['390x844p', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }], ['768x1024p', { viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }], ['844x390l', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }]]) {
  for (const fix of [false, true]) {
    const b = await launch(opts, { init: fix ? () => { document.addEventListener('DOMContentLoaded', () => { const m = document.querySelector('meta[name=viewport]'); m.content = 'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no'; const s = document.createElement('style'); s.textContent = 'html,body{position:fixed;inset:0;width:100%;height:100%;overflow:hidden}'; document.head.appendChild(s); }); } : undefined });
    const p = b.page; await p.goto(url); await p.waitForTimeout(700);
    const q = () => p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return JSON.stringify({ inner: [innerWidth, innerHeight], vv: [visualViewport.width, visualViewport.height], stage: [r.left, r.top, r.width, r.height].map((x) => Math.round(x)), s: +G.scale.toFixed(3) }); });
    const a = await q(); await p.evaluate(() => window.dispatchEvent(new Event('resize'))); await p.waitForTimeout(200); const c = await q();
    console.log(name, fix ? 'WITH meta+css fix' : 'as shipped', '| at load', a, '| after one resize event', c);
    if (fix) await p.screenshot({ path: path.join(shotDir, 'C_fix_' + name + '.png') });
    await b.close();
  }
}
srv.close();
