// Screenshot the real game after running some JS: node tests/shot.mjs "<js>" out.png [waitMs]
// The game is booted with a saved-looking state (two mons, intro done) on the ship bridge first.
// Examples:  node tests/shot.mjs "G.go('world',{planet:'verda',area:'verda_2'})" tests/shots/x.png
//            node tests/shot.mjs "G.go('ship',{room:'medbay'})" tests/shots/medbay.png
//            node tests/shot.mjs "G.go('starmap')" tests/shots/starmap.png
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), require = createRequire(import.meta.url);
const pw = (() => { for (const c of [path.join(here, 'node_modules/playwright-core'), path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'), 'playwright-core']) { try { return require(c); } catch (e) {} } throw new Error('playwright-core not found'); })();
let chrome; const base = path.join(os.homedir(), '.cache/ms-playwright');
const walk = (d, n) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory() && n < 4) walk(p, n + 1); else if (/^(headless_shell|chrome|chrome-headless-shell)$/.test(f)) chrome = chrome || p; } };
for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) walk(path.join(base, d), 0);
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(root, u), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(d); } }); });
await new Promise((r) => srv.listen(0, r));
const b = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] }), page = await b.newPage({ viewport: { width: 960, height: 600 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' && !/404|ERR_/.test(m.text())) errs.push(m.text()); });
await page.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
await page.goto(`http://localhost:${srv.address().port}/`); await page.waitForTimeout(500);
await page.evaluate(() => { G.addMon(G.makeMon('moss_1a', 12)); G.addMon(G.makeMon('flame_2a', 9)); G.S.started = true; G.S.flags.ship_intro = 1; G.go('ship', { room: 'bridge' }); });
await page.waitForTimeout(300); await page.evaluate(process.argv[2] || '0'); await page.waitForTimeout(+process.argv[4] || 3200);
const out = process.argv[3] || path.join(here, 'shots', 'shot.png'); fs.mkdirSync(path.dirname(out), { recursive: true });
await page.screenshot({ path: out }); await b.close(); srv.close();
console.log('wrote', out, '| errors:', errs.join(' || ') || 'none');
