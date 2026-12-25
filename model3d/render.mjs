// 3D creature renderer: node model3d/render.mjs <id> [out.png] [size]
// Loads model3d/m_<id>.js (sets globalThis.MODEL = {parts:[...], yaw, pitch, span, cy}) and ray-marches it
// (smooth-blended ellipsoids / round cones + paint decals) with lighting, AO, rim light and an outline.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
const id = process.argv[2], out = process.argv[3] || path.join(here, 'out', id + '.png'), SIZE = Math.min(+(process.argv[4] || 420), +(process.env.HQ ? 640 : 420));
// at most 5 renders at once on this machine (software WebGL is CPU-heavy): take a slot or wait
const slotDir = '/tmp/sf_render_slots'; fs.mkdirSync(slotDir, { recursive: true }); let slot = null;
for (let tries = 0; !slot; tries++) { for (let k = 0; k < 5 && !slot; k++) { const d = path.join(slotDir, 's' + k); try { fs.mkdirSync(d); slot = d; } catch (e) { try { if (Date.now() - fs.statSync(d).mtimeMs > 240000) fs.rmdirSync(d); } catch (e2) {} } } if (!slot) await new Promise((r) => setTimeout(r, 1500 + Math.random() * 1500)); }
const release = () => { try { fs.rmdirSync(slot); } catch (e) {} }; process.on('exit', release); process.on('SIGINT', () => process.exit(1)); process.on('SIGTERM', () => process.exit(1));
const pw = require(path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'));
const chrome = (() => { const base = path.join(os.homedir(), '.cache/ms-playwright'); const walk = (d, n) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory() && n < 4) { const r = walk(p, n + 1); if (r) return r; } else if (/^(headless_shell|chrome|chrome-headless-shell)$/.test(f)) return p; } }; for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) { const r = walk(path.join(base, d), 0); if (r) return r; } })();
const client = fs.readFileSync(path.join(here, 'ink.js'), 'utf8') + '\n' + fs.readFileSync(path.join(here, 'client.js'), 'utf8'), model = fs.readFileSync(path.join(here, `m_${id}.js`), 'utf8');
const browser = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.setContent(`<!DOCTYPE html><body style="margin:0"><canvas id="gl" width="${SIZE}" height="${SIZE}"></canvas><script>window.CLEAN_INK=${process.env.CLEAN_INK !== '0'};window.SS=${process.env.HQ ? 1.5 : 1};window.PHASE=${+(process.env.PHASE || 0)};window.CLIP=${JSON.stringify(process.env.CLIP || '')};</script><script>${model}</script><script>${client}</script>`);
const url = await page.evaluate((bg) => window.renderModel(MODEL, bg), process.env.BG || '');
fs.mkdirSync(path.dirname(out), { recursive: true });
if (url) fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await browser.close(); console.log(url ? 'wrote ' + out : 'FAILED', '| errors:', errs.join(' || ') || 'none');
