// English-language walk for 星萤远征. Run: node tests/lang_en.mjs [--shots]
// Loads the game with ?lang=en, starts a save by script, opens the main panels and reports
//   - script errors
//   - visible text that still contains Chinese characters (DOM text and canvas fillText)
//   - DOM text that does not fit its box (clipped buttons, labels, tabs)
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const shots = path.join(here, 'shots_en');
fs.mkdirSync(shots, { recursive: true });

function loadPW() {
  for (const base of [here, path.join(os.homedir(), 'sunny_town', 'tests')]) {
    try { return createRequire(path.join(base, 'x.js'))('playwright-core'); } catch (e) { /* next */ }
  }
  throw new Error('playwright-core not found');
}
function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const base = path.join(os.homedir(), '.cache', 'ms-playwright');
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

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]); const f = path.join(root, p === '/' ? 'index.html' : p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(fs.readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/index.html?lang=en`;

const browser = await loadPW().chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] });
const page = await (await browser.newContext({ viewport: { width: 960, height: 600 } })).newPage();
await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());

const problems = []; let step = 'load';
const add = (kind, msg) => { const k = kind + '|' + msg; if (!problems.some((p) => p.k === k)) problems.push({ k, step, kind, msg }); };
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) add('error', m.text().split('\n')[0].slice(0, 240)); });
page.on('pageerror', (e) => add('error', e.message.slice(0, 240)));

// record every canvas text draw so Chinese left on the canvas is found too
await page.addInitScript(() => {
  window.__canvasText = new Set();
  const P = CanvasRenderingContext2D.prototype;
  for (const fn of ['fillText', 'strokeText']) { const o = P[fn]; P[fn] = function (t, ...r) { if (/[\u3400-\u9fff]/.test(String(t))) window.__canvasText.add(String(t).slice(0, 60)); return o.call(this, t, ...r); }; }
});

const wait = (ms) => page.waitForTimeout(ms);
const gev = (fn, arg) => page.evaluate(fn, arg);
async function audit(name) {
  step = name;
  await wait(500);
  await page.screenshot({ path: path.join(shots, name + '.png') });
  const r = await gev(() => {
    const CJK = /[\u3400-\u9fff]/; const zh = new Set(), clip = new Set();
    const vis = (e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 2 && b.height > 2 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
    const w = document.createTreeWalker(document.getElementById('ui'), NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const t = n.nodeValue.trim(); if (!t || !n.parentElement || !vis(n.parentElement)) continue;
      if (CJK.test(t) && !/^(中文)$/.test(t)) zh.add(t.slice(0, 50));
    }
    for (const e of document.querySelectorAll('#ui button, #ui .btn, #ui .tab, #ui [class*=label], #ui [class*=name], #ui [class*=title], #ui h3, #ui h4')) {
      if (!vis(e) || !e.innerText.trim()) continue;
      const s = getComputedStyle(e);
      const over = e.scrollWidth - e.clientWidth, overY = e.scrollHeight - e.clientHeight;
      if ((over > 2 && s.overflowX !== 'auto' && s.overflowX !== 'scroll') || (overY > 4 && s.overflowY === 'hidden')) clip.add(`${e.className.split(' ').slice(0, 2).join('.')}: "${e.innerText.trim().replace(/\s+/g, ' ').slice(0, 40)}" (+${over}px wide, +${overY}px tall)`);
      // a single word wider than its box gets broken in the middle
      if (e.children.length === 0) {
        const c = (window.__mc = window.__mc || document.createElement('canvas').getContext('2d')); c.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
        const ls = parseFloat(s.letterSpacing) || 0; const inner = e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
        for (const wd of e.innerText.trim().split(/\s+/)) { const ww = c.measureText(wd).width + ls * wd.length; if (ww > inner + 1) { clip.add(`${e.className.split(' ').slice(0, 2).join('.')}: word "${wd.slice(0, 30)}" is ${Math.round(ww)}px in a ${Math.round(inner)}px box`); break; } }
      }
      const b = e.getBoundingClientRect(); const ui = document.getElementById('ui').getBoundingClientRect();
      if (b.right > ui.right + 2 || b.left < ui.left - 2) clip.add(`${e.className.split(' ').slice(0, 2).join('.')}: "${e.innerText.trim().slice(0, 40)}" runs off the screen`);
    }
    const cv = [...window.__canvasText]; window.__canvasText.clear();
    return { zh: [...zh], clip: [...clip], cv };
  });
  r.zh.forEach((t) => add('chinese-dom', t)); r.cv.forEach((t) => add('chinese-canvas', t)); r.clip.forEach((t) => add('clipped', t));
}
const closeAll = async () => { await gev(() => { try { G.ui.clear(); } catch (e) {} }); await wait(150); };

await page.goto(url); await wait(1500);
if ((await gev(() => window.SF_LANG)) !== 'en') add('error', 'page did not start in English');
await audit('01_title');

// a mid-game save made by script
await gev(() => {
  G.S = G.newState(); G.S.name = 'Tester'; G.S.started = true; G.S.coins = 5000;
  const ids = Object.keys(G.SPECIES); const pick = ['moss_1a', 'tide_1b', 'flame_1c', 'bolt_1a', 'rock_1b', 'gale_1a'].filter((i) => G.SPECIES[i]);
  for (const id of pick) G.addMon(G.makeMon(id, 30));
  for (const id of ids.slice(0, 60)) { G.S.seen && (G.S.seen[id] = 1); G.S.caught && (G.S.caught[id] = 1); }
  for (const k of Object.keys(G.ITEMS).slice(0, 12)) G.S.bag && (G.S.bag[k] = 3);
  // a veteran's flags, so that every feature panel opens
  G.S.flags.ship_intro = 1; (G.allPlanets ? G.allPlanets() : G.PLANET_ORDER).forEach((p) => { G.S.flags['boss_' + p] = 1; G.S.flags['young_' + p] = 1; });
  G.S.stats = G.S.stats || {}; G.S.stats.wins = 20;
  const t0 = G.ui.toast; G.ui.toast = () => {}; setTimeout(() => { G.ui.toast = t0; }, 4000); // the medal toasts of a made-up save would cover the panels
  G.go('ship', { room: 'bridge' });
});
await wait(1200); await closeAll(); await audit('02_ship');

// HUD panels, opened through their buttons
const hudTexts = await gev(() => [...document.querySelectorAll('#ui button')].map((b) => b.innerText.trim()).filter(Boolean));
for (const t of hudTexts.slice(0, 12)) {
  const ok = await gev((t) => { const b = [...document.querySelectorAll('#ui button')].find((x) => x.innerText.trim() === t); if (!b) return false; b.click(); return true; }, t);
  if (!ok) continue;
  await audit('03_hud_' + t.replace(/[^a-z0-9]+/gi, '_').slice(0, 24)); await closeAll();
}
// every extra ("more ways to play")
const extras = await gev(() => (G.extras || []).map((x) => x.id));
for (const id of extras) {
  await gev((id) => { const x = (G.extras || []).find((e) => e.id === id); try { x.open(); } catch (e) { console.error('extra ' + id + ': ' + e.message); } }, id);
  await audit('04_extra_' + id); await closeAll();
  if ((await gev(() => G.sceneName)) !== 'ship' || id === 'rift') { await gev(() => { try { G.go('ship', { room: 'bridge' }); } catch (e) { console.error('back to ship after ' + id + ': ' + e.message); } }); await wait(700); await closeAll(); }
}
// panels that the extras only walk the player to
for (const [name, fn] of [['hatch', () => G.hatch.open()], ['scores_recall', () => G.scores.open('recall')], ['oath', () => G.oath.swear ? G.extras.find((x) => x.id === 'oath') && G.extras.find((x) => x.id === 'oath').open() : null]]) {
  await gev((src) => { try { (0, eval)('(' + src + ')')(); } catch (e) { console.error('panel: ' + e.message); } }, fn.toString());
  await audit('04_panel_' + name); await closeAll();
}
// star map and one planet
await gev(() => { try { G.go('starmap'); } catch (e) { console.error('starmap: ' + e.message); } }); await wait(900); await audit('05_starmap');
for (const [i, [x, y]] of [[436, 90], [371, 250], [105, 228]].entries()) { await page.mouse.click(x, y); await wait(500); await audit('05_starmap_card_' + i); await closeAll(); }
await gev(() => { try { G.go('world', { planet: G.PLANET_ORDER[0] }); } catch (e) { console.error('world: ' + e.message); } }); await wait(1500); await closeAll(); await audit('06_world');
// a wild battle, played for a few turns through the real buttons
await gev(() => {
  G.ui.clear && G.ui.clear(); G.healAll && G.healAll(); G.go('ship', { room: 'bridge' });
  G.startBattle({ kind: 'wild', foes: [G.makeMon('tide_1a', 26)], name: LL('野生星灵', 'Wild Lumen'), canCatch: true, canRun: true, onEnd() {} });
});
await wait(2500); await audit('07_battle_start');
const texts = () => gev(() => [...document.querySelectorAll('#ui button')].filter((b) => b.offsetWidth > 2 && !b.disabled).map((b) => b.innerText.trim().replace(/\s+/g, ' ')));
const clickBtn = (re) => gev((src) => { const re = new RegExp(src, 'i'); const b = [...document.querySelectorAll('#ui button')].find((x) => x.offsetWidth > 2 && !x.disabled && re.test(x.innerText)); if (b) b.click(); return !!b; }, re.source);
console.log('battle buttons:', (await texts()).join(' | ').slice(0, 300));
for (let turn = 0; turn < 4 && (await gev(() => G.sceneName)) === 'battle'; turn++) {
  for (let k = 0; k < 14; k++) { if ((await texts()).length >= 3) break; await page.mouse.click(480, 520); await wait(350); }
  if (turn === 0 && (await clickBtn(/^bag$/))) { await wait(500); await audit('07_battle_bag'); await clickBtn(/back|close|cancel/); await wait(300); }
  if (!(await clickBtn(/fight|attack|move/))) { console.log('no fight button; buttons:', (await texts()).join(' | ').slice(0, 300)); break; }
  await wait(500); await audit('07_battle_moves_' + turn);
  const ms = await texts(); console.log('turn', turn, 'buttons:', ms.join(' | ').slice(0, 300));
  await gev(() => { const b = [...document.querySelectorAll('#ui button')].filter((x) => x.offsetWidth > 2 && !x.disabled && /\d/.test(x.innerText))[0]; if (b) b.click(); });
  for (let k = 0; k < 5; k++) { await wait(700); await audit('07_battle_log_' + turn + '_' + k); await page.mouse.click(480, 520); }
}
const log = await gev(() => (G.battle && G.battle.log ? G.battle.log.slice(-12) : []));
if (log.length) console.log('battle log:', JSON.stringify(log).slice(0, 600));

await browser.close(); server.close();
const by = {}; for (const p of problems) (by[p.kind] = by[p.kind] || []).push(p);
for (const k of Object.keys(by)) { console.log(`\n== ${k} (${by[k].length})`); for (const p of by[k].slice(0, 80)) console.log(`  [${p.step}] ${p.msg}`); }
console.log(`\n${problems.length} finding(s); screenshots in ${shots}`);
process.exit(by.error ? 1 : 0);
