// Render every model3d/m_<id>.js (or the ids given) to assets/creatures/<id>.png (transparent) and write js/creature_sprites.js.
// node model3d/build.mjs [id ...]
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), require = createRequire(import.meta.url), SIZE = 384, FR = 8;
const pw = require(path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'));
const chrome = (() => { const base = path.join(os.homedir(), '.cache/ms-playwright'); const walk = (d, n) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory() && n < 4) { const r = walk(p, n + 1); if (r) return r; } else if (/^(headless_shell|chrome|chrome-headless-shell)$/.test(f)) return p; } }; for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) { const r = walk(path.join(base, d), 0); if (r) return r; } })();
const all = fs.readdirSync(here).filter((f) => /^m_.+\.js$/.test(f)).map((f) => f.slice(2, -3)).sort();
const ids = process.argv.length > 2 ? process.argv.slice(2) : all;
const client = fs.readFileSync(path.join(here, 'ink.js'), 'utf8') + '\n' + fs.readFileSync(path.join(here, 'client.js'), 'utf8'), outDir = path.join(root, 'assets/creatures'); fs.mkdirSync(outDir, { recursive: true });
const browser = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const id of ids) {
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } }); const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.setContent(`<!DOCTYPE html><body style="margin:0"><canvas id="gl" width="${SIZE}" height="${SIZE}"></canvas><script>window.CLEAN_INK=${process.env.CLEAN_INK !== '0'};window.SS=1.5;</script><script>${fs.readFileSync(path.join(here, `m_${id}.js`), 'utf8')}</script><script>${client}</script>`);
  // animated models (MODEL.anim) are rendered as a horizontal strip of FR frames over one motion cycle
  const url = await page.evaluate(async (fr) => {
    if (!MODEL.anim) return window.renderModel(MODEL, '');
    const W = document.getElementById('gl').width, st = document.createElement('canvas');
    const frames = Array.from({ length: fr }, (_, i) => ['', i / fr]);
    for (const clip of ['atk', 'cast']) {
      if (MODEL[clip]) for (const phase of window.CLIP_PHASES) frames.push([clip, phase]);
    }
    st.width = W * frames.length; st.height = W;
    const x = st.getContext('2d');
    for (const [i, [clip, phase]] of frames.entries()) {
      window.CLIP = clip; window.PHASE = phase;
      const u = await window.renderModel(MODEL, '');
      if (!u) return null;
      const im = new Image(); im.src = u; await im.decode();
      x.drawImage(im, i * W, 0);
    }
    return st.toDataURL('image/png');
  }, FR);
  if (url) fs.writeFileSync(path.join(outDir, id + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  console.log(id, url ? 'ok' : 'FAILED', errs.join(' || ')); await page.close();
}
// manifest from every model that has a sprite; bb = opaque bounding box of the sprite (fractions of its side), used to fit icons
const meta = {}, bp = await browser.newPage();
const bbox = (b64) => bp.evaluate(async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, fw = c.height; let x0 = fw, y0 = c.height, x1 = 0, y1 = 0; for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) if (d[(j * c.width + i) * 4 + 3] > 24) { const k = i % fw; if (k < x0) x0 = k; if (k > x1) x1 = k; if (j < y0) y0 = j; if (j > y1) y1 = j; } const r = (v) => Math.round(v * 1000) / 1000; return [r(x0 / fw), r(y0 / c.height), r((x1 + 1) / fw), r((y1 + 1) / c.height), Math.round(c.width / fw)]; }, b64);
for (const id of all) { const f = path.join(outDir, id + '.png'); if (!fs.existsSync(f)) continue; globalThis.MODEL = null; new Function(fs.readFileSync(path.join(here, `m_${id}.js`), 'utf8'))(); const M = globalThis.MODEL; meta[id] = { span: M.span || 75, cy: M.cy == null ? 50 : M.cy, pitch: M.pitch == null ? 0.12 : M.pitch, bb: await bbox(fs.readFileSync(f).toString('base64')) };
  // Partial builds can leave 6-pose and 10-pose strips side by side.
  const n = meta[id].bb.pop();
  if (n > 1) {
    meta[id].fr = FR;
    const count = (n - FR) / (Number(!!M.atk) + Number(!!M.cast));
    if (n > FR && Number.isInteger(count)) {
      // Only rebuilt strips have overscan. Restoring it in world units keeps the
      // sprite at the same battle size and the feet at the same height.
      if (count === 10) meta[id].span += M.pad || 0;
      if (M.atk) meta[id].afr = count;
      if (M.cast) meta[id].cfr = count;
    }
  }
}
await browser.close();
fs.writeFileSync(path.join(root, 'js/creature_sprites.js'), '// generated by model3d/build.mjs — do not edit\nwindow.G.SPRITE_META = ' + JSON.stringify(meta) + ';\n');
console.log('manifest:', Object.keys(meta).length, 'sprites');
