// Interactive playtest driver: keeps a browser open; control via HTTP on port 9911.
// POST /eval  body=JS (runs in page, returns JSON) ; /click?x=&y= ; /key?k= ; /shot?n= ; /btns ; /clickt?re=
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), require = createRequire(import.meta.url);
const pw = require(path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'));
let chrome; const base = path.join(os.homedir(), '.cache/ms-playwright');
const walk = (d, n) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory() && n < 4) walk(p, n + 1); else if (/^(headless_shell|chrome|chrome-headless-shell)$/.test(f)) chrome = chrome || p; } };
for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) walk(path.join(base, d), 0);
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(root, u), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(d); } }); });
await new Promise((r) => srv.listen(0, r));
const b = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] }), page = await b.newPage({ viewport: { width: 960, height: 600 } });
const errs = []; page.on('pageerror', (e) => errs.push('PAGEERR ' + String(e).slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error' && !/404|ERR_|Failed to load/.test(m.text())) errs.push('CONSOLE ' + m.text().slice(0, 300)); });
await page.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
await page.goto(`http://localhost:${srv.address().port}/`); await page.waitForTimeout(800);
const shots = path.join(here, 'shots/play_new');
const ctl = http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'); let body = ''; for await (const c of q) body += c; let out;
  try {
    if (u.pathname === '/eval') out = await page.evaluate(body);
    else if (u.pathname === '/click') { await page.mouse.click(+u.searchParams.get('x'), +u.searchParams.get('y')); await page.waitForTimeout(+u.searchParams.get('w') || 300); out = 'ok'; }
    else if (u.pathname === '/key') { await page.keyboard.press(u.searchParams.get('k')); await page.waitForTimeout(+u.searchParams.get('w') || 200); out = 'ok'; }
    else if (u.pathname === '/hold') { const k = u.searchParams.get('k'); await page.keyboard.down(k); await page.waitForTimeout(+u.searchParams.get('ms') || 500); await page.keyboard.up(k); out = 'ok'; }
    else if (u.pathname === '/type') { await page.keyboard.type(u.searchParams.get('t')); out = 'ok'; }
    else if (u.pathname === '/wait') { await page.waitForTimeout(+u.searchParams.get('ms')); out = 'ok'; }
    else if (u.pathname === '/shot') { const f = path.join(shots, u.searchParams.get('n') + '.png'); await page.screenshot({ path: f }); out = f; }
    else if (u.pathname === '/btns') out = await page.evaluate(() => [...document.querySelectorAll('#ui button, #ui [role=button], #ui .btn, #ui input')].filter((b) => { const r = b.getBoundingClientRect(); const s = getComputedStyle(b); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none'; }).map((b) => { const r = b.getBoundingClientRect(); return `${Math.round(r.x + r.width / 2)},${Math.round(r.y + r.height / 2)} ${b.disabled ? '[dis] ' : ''}${(b.innerText || b.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 40)}`; }));
    else if (u.pathname === '/clickt') { const re = new RegExp(u.searchParams.get('re')); const bs = await page.evaluate(() => [...document.querySelectorAll('#ui button, #ui [role=button], #ui .btn')].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(b).display !== 'none'; }).map((b) => { const r = b.getBoundingClientRect(); return { t: (b.innerText || '').trim().replace(/\s+/g, ' '), x: r.x + r.width / 2, y: r.y + r.height / 2 }; })); const f = bs.find((x) => re.test(x.t)); if (f) { await page.mouse.click(f.x, f.y); await page.waitForTimeout(+u.searchParams.get('w') || 300); out = 'clicked ' + f.t; } else out = 'NOTFOUND'; }
    else if (u.pathname === '/errs') out = errs;
    else if (u.pathname === '/quit') { r.end('bye'); await b.close(); process.exit(0); }
  } catch (e) { out = 'ERR ' + String(e).slice(0, 400); }
  r.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }); r.end(typeof out === 'string' ? out : JSON.stringify(out));
});
ctl.listen(9911); console.log('ready');
