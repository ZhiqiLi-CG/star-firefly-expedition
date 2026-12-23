import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..'), require = createRequire(import.meta.url);
const pw = (() => { for (const c of [path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'), 'playwright-core']) { try { return require(c); } catch (e) {} } throw new Error('no playwright'); })();
let chrome; const base = path.join(os.homedir(), '.cache/ms-playwright');
const walk = (d, n) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory() && n < 4) walk(p, n + 1); else if (/^(headless_shell|chrome-headless-shell)$/.test(f)) chrome = chrome || p; } };
for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) walk(path.join(base, d), 0);
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png' };
export const shotDir = path.join(root, 'tests/shots/play_sys'); fs.mkdirSync(shotDir, { recursive: true });
export async function serve() {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(root, u), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(u)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d); } }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); return { srv, url: `http://127.0.0.1:${srv.address().port}/` };
}
export async function launch(ctxOpts = {}, { init, args } = {}) {
  const browser = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox', ...(args || [])] });
  const context = await browser.newContext(Object.assign({ viewport: { width: 960, height: 600 } }, ctxOpts));
  await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  if (init) await context.addInitScript(init);
  const page = await context.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push('PAGEERR ' + e.message.split('\n')[0])); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('CONSOLE ' + m.text().split('\n')[0].slice(0, 200)); });
  return { browser, context, page, errs, close: () => browser.close() };
}
