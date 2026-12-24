// Compare installed strips with small, serial WebGL previews. No assets or manifest are written.
// node tests/fx_poses.mjs before|after [model ids...]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here);
const [mode, ...args] = process.argv.slice(2);
if (!['before', 'after'].includes(mode)) throw Error('expected before or after');
const ids = args.length ? args : 'rock_2a moss_4a bolt_3b star_1a tide_1a flame_2c plain_1a gale_2c moss_2b bolt_2a tide_3b star_3b'.split(' ');
const out = path.join(here, 'shots', 'codex_art', mode);
fs.mkdirSync(out, { recursive: true });
const pw = createRequire(import.meta.url)(path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'));
const cache = path.join(os.homedir(), '.cache/ms-playwright');
const bin = fs.readdirSync(cache, { recursive: true }).sort().reverse().find(f => /chromium.*\/(headless_shell|chrome-headless-shell)$/.test(f));
const browser = await pw.chromium.launch({ executablePath: path.join(cache, bin), args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const size = 130, page = await browser.newPage();
  await page.setContent(`<canvas id="gl" width="${size}" height="${size}"></canvas><canvas id="sheet" width="${size * 10 + 12}" height="${ids.length * (size + 22)}"></canvas>`);
  await page.addScriptTag({ path: path.join(root, 'model3d/client.js') });
  for (const [row, id] of ids.entries()) {
    const src = mode === 'before' ? 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'assets/creatures', id + '.png')).toString('base64') : '';
    if (!src) await page.addScriptTag({ path: path.join(root, 'model3d/m_' + id + '.js') });
    await page.evaluate(async ({ id, row, size, src }) => {
      const x = document.querySelector('#sheet').getContext('2d'), y = row * (size + 22);
      x.fillStyle = '#142240'; x.fillRect(0, y, x.canvas.width, size + 22);
      x.fillStyle = '#fff'; x.font = '14px sans-serif';
      x.fillText(id + '    /    Attack', 6, y + 16); x.fillText('Cast', size * 5 + 18, y + 16);
      x.imageSmoothingQuality = 'high';
      const im = new Image();
      if (src) { im.src = src; await im.decode(); }
      for (const [j, clip] of ['atk', 'cast'].entries()) {
        const left = j * (size * 5 + 12);
        x.fillStyle = '#bbdfef'; x.fillRect(left, y + 22, size * 5, size);
        for (const [i, phase] of [.23, .36, .46, .61, .72].entries()) {
          let frame = 0;
          if (src) frame = 8 + j * 6 + Math.floor(phase * 6);
          else {
            window.CLIP = clip; window.PHASE = phase;
            im.src = window.renderModel(MODEL, ''); await im.decode();
          }
          x.drawImage(im, frame * im.height, 0, im.height, im.height, left + i * size, y + 22, size, size);
        }
      }
    }, { id, row, size, src });
    console.log(id);
  }
  const url = await page.evaluate(() => document.querySelector('#sheet').toDataURL());
  fs.writeFileSync(path.join(out, args.length ? args[0] + '.png' : 'poses.png'), Buffer.from(url.split(',')[1], 'base64'));
} finally { await browser.close(); }
