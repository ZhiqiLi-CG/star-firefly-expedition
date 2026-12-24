// Headless smoke test for 星萤远征. Run: node tests/smoke.mjs [--only <step>] [--list]
// Steps: boot, start, ship, starmap, world, battle, panels, extras
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const shots = path.join(here, 'shots');
fs.mkdirSync(shots, { recursive: true });

// reuse the playwright-core install of ~/sunny_town/tests (or a local one)
const require = createRequire(import.meta.url);
function loadPW() {
  const cands = [path.join(here, 'node_modules/playwright-core'), path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'), 'playwright-core', 'playwright'];
  for (const c of cands) { try { return require(c); } catch (e) {} }
  throw new Error('playwright-core not found; run `npm i playwright-core` in tests/');
}
function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const base = path.join(os.homedir(), '.cache', 'ms-playwright');
  if (!fs.existsSync(base)) return undefined;
  const walk = (d, depth) => {
    if (depth > 3) return null;
    for (const n of fs.readdirSync(d)) {
      const f = path.join(d, n), st = fs.statSync(f);
      if (st.isFile() && (n === 'headless_shell' || n === 'chrome-headless-shell')) return f;
      if (st.isDirectory()) { const r = walk(f, depth + 1); if (r) return r; }
    }
    return null;
  };
  for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) { const r = walk(path.join(base, d), 0); if (r) return r; }
}

const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]); const f = path.join(root, p === '/' ? 'index.html' : p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(fs.readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/index.html`;

const browser = await loadPW().chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] });
const page = await (await browser.newContext({ viewport: { width: 960, height: 600 } })).newPage();
const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
await page.goto(url, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.G && G.audio && G.audio.level, null, { timeout: 60000 }); await page.waitForTimeout(1500); await page.mouse.click(480, 300);
const out = await page.evaluate(async () => { const r = []; const AC = window.AudioContext; let made = 0; const oc = AC.prototype.createOscillator; AC.prototype.createOscillator = function () { made++; return oc.call(this); };
  G.audio.unlock(); for (const [n, v] of [['title'], ['ship'], ['planet', 0], ['planet', 5], ['battle'], ['boss'], ['tower']]) { made = 0; G.audio.music(n, v); if (n === 'battle') G.audio.level(1); await new Promise((k) => setTimeout(k, 2500)); r.push(n + (v ? ':' + v : '') + '  notes scheduled in 2.5 s: ' + made); } G.audio.music('none'); return r; });
console.log(out.join('\n')); console.log('errors:', errs.length ? errs.join(' | ') : 'none'); await browser.close(); server.close(); process.exit(0);
