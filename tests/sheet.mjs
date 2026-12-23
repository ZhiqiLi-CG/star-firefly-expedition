// Render a contact sheet of one element's 9 creatures: node tests/sheet.mjs <el> [out.png]
// rows: large (t=0), animated frame (t=1.3, flipped), silhouette, small icon size.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), require = createRequire(import.meta.url);
const el = process.argv[2] || 'moss', out = process.argv[3] || path.join(here, 'shots', `sheet_${el}.png`);
const pw = (() => { for (const c of [path.join(here, 'node_modules/playwright-core'), path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'), 'playwright-core']) { try { return require(c); } catch (e) {} } throw new Error('playwright-core not found'); })();
const chrome = (() => { const base = path.join(os.homedir(), '.cache/ms-playwright'); const walk = (d, n) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory() && n < 4) { const r = walk(p, n + 1); if (r) return r; } else if (/^(headless_shell|chrome|chrome-headless-shell)$/.test(f)) return p; } }; for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) { const r = walk(path.join(base, d), 0); if (r) return r; } })();
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(d); } }); });
await new Promise((r) => srv.listen(0, r)); const port = srv.address().port;
const files = ['core', `data_${el}`, 'data_star', 'draw_creatures', 'art_core', ...(process.env.ART ? process.env.ART.split(',') : [`art_${el}`])];
const html = `<!DOCTYPE html><body style="margin:0;background:#1b2440"><canvas id="c" width="1620" height="760"></canvas>${files.map((f) => `<script src="http://localhost:${port}/js/${f}.js"></script>`).join('')}`;
const browser = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] }), page = await browser.newPage({ viewport: { width: 1620, height: 760 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.setContent(html, { waitUntil: 'load' });
const info = await page.evaluate((el) => {
  const ctx = document.getElementById('c').getContext('2d'), ids = ['1a', '1b', '1c', '2a', '2b', '2c', '3a', '3b', '4x'].map((k) => el + '_' + k), miss = [];
  ctx.font = '15px sans-serif';
  ids.forEach((id, i) => {
    const x = 90 + i * 180, sp = G.SPECIES[id]; if (!sp) return; if (!G.ART[id]) miss.push(id);
    ctx.fillStyle = '#cfe'; ctx.textAlign = 'center'; ctx.fillText(id + ' ' + (sp ? sp.name : '?'), x, 20);
    G.drawCreature(ctx, id, x, 240, 150, { t: 0 });
    G.drawCreature(ctx, id, x, 450, 130, { t: 1.3, flip: true });
    G.drawCreature(ctx, id, x, 620, 110, { silhouette: true });
    G.drawCreature(ctx, id, x - 30, 730, 56, {}); G.drawCreature(ctx, id, x + 40, 730, 56, { hurt: 0.7 });
  });
  return { miss };
}, el);
fs.mkdirSync(path.dirname(out), { recursive: true }); await page.screenshot({ path: out });
await browser.close(); srv.close();
console.log('wrote', out, '| missing bespoke art:', info.miss.join(',') || 'none', '| errors:', errs.length ? errs.join(' || ') : 'none');
