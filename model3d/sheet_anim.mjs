// Contact sheets of the animated sprites: per creature four frames (idle A, idle B, attack strike, cast strike).
// node model3d/sheet_anim.mjs  → model3d/out/_anim1.jpg, _anim2.jpg, _anim3.jpg
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), require = createRequire(import.meta.url);
const pw = require(path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'));
const chrome = (() => { const base = path.join(os.homedir(), '.cache/ms-playwright'); const walk = (d, n) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory() && n < 4) { const r = walk(p, n + 1); if (r) return r; } else if (/^(headless_shell|chrome|chrome-headless-shell)$/.test(f)) return p; } }; for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) { const r = walk(path.join(base, d), 0); if (r) return r; } })();
globalThis.window = { G: {} }; (0, eval)(fs.readFileSync(path.join(root, 'js/creature_sprites.js'), 'utf8').replace('window.G.SPRITE_META', 'globalThis.META'));
const order = ['plain', 'moss', 'tide', 'flame', 'bolt', 'rock', 'gale', 'star'], ids = Object.keys(globalThis.META).sort((a, b) => order.indexOf(a.split('_')[0]) - order.indexOf(b.split('_')[0]) || a.localeCompare(b));
const names = {}; for (const f of fs.readdirSync(path.join(root, 'js')).filter((x) => /^(data_|guardian_young)/.test(x))) { const s = fs.readFileSync(path.join(root, 'js', f), 'utf8'); for (const m of s.matchAll(/id: '(\w+_\d\w)', name: '([^']+)'/g)) names[m[1]] = m[2]; }
const browser = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const per = 26, C = 150, COLS = 2;
for (let k = 0; k * per < ids.length; k++) {
  const part = ids.slice(k * per, (k + 1) * per), rows = Math.ceil(part.length / COLS), W = COLS * (C * 4 + 20), H = rows * (C + 22);
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const items = part.map((id) => ({ id, name: names[id] || '', m: globalThis.META[id], url: 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'assets/creatures', id + '.png')).toString('base64') }));
  await page.setContent(`<body style="margin:0;background:#1b2240"><canvas id="c" width="${W}" height="${H}"></canvas>`);
  await page.evaluate(async ({ items, C, COLS }) => {
    const cv = document.getElementById('c'), x = cv.getContext('2d'); x.font = '13px sans-serif'; x.textBaseline = 'top';
    for (let i = 0; i < items.length; i++) {
      const it = items[i], im = new Image(); im.src = it.url; await im.decode();
      const m = it.m, fr = m.fr || 1, n = fr + (m.afr || 0) + (m.cfr || 0), fw = im.width / n, ox = (i % COLS) * (C * 4 + 20), oy = Math.floor(i / COLS) * (C + 22);
      const g = x.createLinearGradient(0, oy + 20, 0, oy + 20 + C); g.addColorStop(0, '#8fd0ff'); g.addColorStop(1, '#e4f3d4'); x.fillStyle = g; x.fillRect(ox, oy + 20, C * 4, C);
      x.fillStyle = '#fff'; x.fillText(`${it.id}  ${it.name}      待机 / 待机 / 近身出击 / 施放`, ox + 4, oy + 3);
      const pick = [0, Math.floor(fr / 2) - 1 + 2, m.afr ? fr + (m.afr === 10 ? 5 : 2) : 0, m.cfr ? fr + (m.afr || 0) + (m.cfr === 10 ? 5 : 2) : 0];
      pick.forEach((f, j) => x.drawImage(im, f * fw, 0, fw, im.height, ox + j * C, oy + 20, C, C));
    }
  }, { items, C, COLS });
  await page.screenshot({ path: path.join(here, 'out', `_anim${k + 1}.jpg`), type: 'jpeg', quality: 88 }); await page.close();
}
await browser.close(); console.log('ok', ids.length);
