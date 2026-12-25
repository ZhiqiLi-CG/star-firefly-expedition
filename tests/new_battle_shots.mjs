// Battle pictures of chosen creatures: node tests/new_battle_shots.mjs  → tests/shots/new_battle/<n>_{idle,atk1,atk2}.png
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), require = createRequire(import.meta.url);
const pw = require(path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'));
let chrome; const base = path.join(os.homedir(), '.cache/ms-playwright');
const walk = (d, n) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory() && n < 4) walk(p, n + 1); else if (/^(headless_shell|chrome|chrome-headless-shell)$/.test(f)) chrome = chrome || p; } };
for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) walk(path.join(base, d), 0);
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(root, u), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(d); } }); });
await new Promise((r) => srv.listen(0, r));
const b = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const OUT = path.join(here, 'shots', 'new_battle'); fs.mkdirSync(OUT, { recursive: true });
const errs = [];
const PAIRS = (process.argv[2] ? JSON.parse(process.argv[2]) : [
  ['shade_1c', 'shade_4x', 'dusk', 2], ['gear_1c', 'gear_4x', 'wreck', 2], ['chime_1c', 'chime_4x', 'dune', 2],
  ['frost_1c', 'frost_4x', 'ice', 2], ['brawl_1c', 'brawl_4x', 'arena', 2], ['shade_2c', 'gear_2c', 'wreck', 1], ['chime_3b', 'shade_3b', 'dusk', 1],
]);
for (const [sp, foe, theme, variant] of PAIRS) {
  const page = await b.newPage({ viewport: { width: 960, height: 600 } });
  page.on('pageerror', (e) => errs.push(sp + ': ' + e)); page.on('console', (m) => { if (m.type() === 'error' && !/404|ERR_/.test(m.text())) errs.push(sp + ': ' + m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await page.goto(`http://localhost:${srv.address().port}/`); await page.waitForTimeout(500);
  await page.evaluate(({ sp, foe, backdrop }) => {
    G.S.started = true; G.S.flags.ship_intro = 1; G.go('ship', { room: 'bridge' }); G.S.team.length = 0;
    G.addMon(G.makeMon(sp, 60)); G.startBattle({ kind: 'wild', foes: [G.makeMon(foe, 60)], canCatch: false, canRun: false, backdrop });
  }, { sp, foe, backdrop: { theme, variant } });
  for (let i = 0; i < 400; i++) { if (await page.locator('.bt-menu button', { hasText: '技能' }).count()) break; await page.mouse.click(480, 520); await page.waitForTimeout(40); }
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, `${sp}_idle.png`) });
  await page.locator('.bt-menu button', { hasText: '技能' }).first().click(); await page.waitForTimeout(250);
  const mv = page.locator('.bt-menu .bt-mv'); await mv.nth(Math.max(0, (await mv.count()) - 1)).click();
  for (const [k, ms] of [[1, 450], [2, 350], [3, 900]]) { await page.waitForTimeout(ms); await page.screenshot({ path: path.join(OUT, `${sp}_atk${k}.png`) }); }
  console.log('shot', sp, 'vs', foe); await page.close();
}
console.log('errs', JSON.stringify(errs)); await b.close(); srv.close();
