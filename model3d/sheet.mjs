// Contact sheets of model3d/out/<id>.png: node model3d/sheet.mjs → model3d/out/_sheet1.jpg, _sheet2.jpg
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
const pw = require(path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'));
const chrome = (() => { const base = path.join(os.homedir(), '.cache/ms-playwright'); const walk = (d, n) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory() && n < 4) { const r = walk(p, n + 1); if (r) return r; } else if (/^(headless_shell|chrome|chrome-headless-shell)$/.test(f)) return p; } }; for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) { const r = walk(path.join(base, d), 0); if (r) return r; } })();
const els = ['plain', 'moss', 'tide', 'flame', 'bolt', 'rock', 'gale', 'star'], ks = ['1a', '1b', '1c', '2a', '2b', '2c', '3a', '3b', '4x'], T = 200;
const browser = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
for (const [n, group] of [[1, els.slice(0, 4)], [2, els.slice(4)]]) {
  let html = `<body style="margin:0;background:#1b2440;font:12px sans-serif;color:#cfe"><div style="display:grid;grid-template-columns:repeat(9,${T}px)">`;
  for (const e of group) for (const k of ks) { const f = path.join(here, 'out', `${e}_${k}.png`); html += `<div style="height:${T + 16}px"><div>${e}_${k}</div>${fs.existsSync(f) ? `<img width=${T} height=${T} src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}">` : ''}</div>`; }
  const page = await browser.newPage({ viewport: { width: T * 9, height: (T + 16) * group.length } }); await page.setContent(html + '</div>'); await page.screenshot({ path: path.join(here, 'out', `_sheet${n}.jpg`), quality: 88, type: 'jpeg' }); await page.close();
}
await browser.close(); console.log('ok');
