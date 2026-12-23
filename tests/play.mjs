// Real-click playthrough of the first planet: node tests/play.mjs [starterIndex 0|1|2] [--video]
// Everything is done with mouse clicks / key presses like a player; G is only READ to find things.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), require = createRequire(import.meta.url);
const pw = (() => { for (const c of [path.join(here, 'node_modules/playwright-core'), path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'), 'playwright-core']) { try { return require(c); } catch (e) {} } throw new Error('playwright-core not found'); })();
let chrome; const base = path.join(os.homedir(), '.cache/ms-playwright');
const walk = (d, n) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory() && n < 4) walk(p, n + 1); else if (/^(headless_shell|chrome|chrome-headless-shell)$/.test(f)) chrome = chrome || p; } };
for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) walk(path.join(base, d), 0);
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(root, u), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(d); } }); });
await new Promise((r) => srv.listen(0, r));
const starter = +(process.argv[2] || 1), video = process.argv.includes('--video'), shots = path.join(here, 'shots', 'play'); fs.mkdirSync(shots, { recursive: true });
const b = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 960, height: 600 }, ...(video ? { recordVideo: { dir: shots, size: { width: 960, height: 600 } } } : {}) });
const page = await ctx.newPage(); const errs = [];
page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' && !/404|ERR_/.test(m.text())) errs.push(m.text()); });
await page.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
await page.goto(`http://localhost:${srv.address().port}/`); await page.waitForTimeout(800);
const S = () => page.evaluate(() => ({ scene: G.sceneName, block: G.ui.isBlocking(), team: G.S.team.map((m) => `${G.monName(m)} Lv${m.lv} ${m.hp}/${G.statsOf(m).hp}`), coins: G.S.coins, flags: Object.keys(G.S.flags) }));
const shot = (n) => page.screenshot({ path: path.join(shots, n + '.png') });
const log = (...a) => console.log(...a);
// click a visible button whose text contains one of the given strings; returns the text or null
const clickBtn = async (...texts) => {
  for (const t of texts) {
    const el = page.locator('#ui button:visible, #ui .card:visible', { hasText: t }).last();
    if (await el.count()) { try { await el.click({ timeout: 800 }); return t; } catch (e) {} }
  }
  return null;
};
// ---------- title + intro ----------
await clickBtn('新的旅程'); await page.waitForTimeout(500);
for (let i = 0; i < 200; i++) {
  const s = await S(); if (s.scene === 'ship' && !s.block) break;
  if (s.scene === 'intro') {
    const cards = page.locator('#ui .card:visible');
    if (await cards.count() >= 3 && !(await page.locator('#ui .card.sel:visible').count())) { await cards.nth(starter).click(); await page.waitForTimeout(300); continue; }
  }
  if (!(await clickBtn('就决定是你', '确认', '确定', '出发', '开始', '好的', '下一步', '继续'))) { await page.keyboard.press('Space'); }
  await page.waitForTimeout(220);
}
log('after intro:', JSON.stringify(await S())); await shot('01_ship');
// ---------- bridge → star map → first planet (real clicks) ----------
const settle = async () => { for (let i = 0; i < 60; i++) { const s0 = await S(); if (!s0.block) return; if (!(await clickBtn('知道了', '好的', '确定', '关闭'))) await page.keyboard.press('Space'); await page.waitForTimeout(200); } };
await page.waitForTimeout(1200);
for (let i = 0; i < 12 && (await S()).scene !== 'starmap'; i++) { await settle(); await page.mouse.click(480, 430); for (let k = 0; k < 12 && (await S()).scene !== 'starmap'; k++) await page.waitForTimeout(250); }
await page.waitForTimeout(600); await shot('02_starmap');
for (let i = 0; i < 8 && (await S()).scene !== 'world'; i++) { await settle(); await page.mouse.click(210, 455); await page.waitForTimeout(700); await clickBtn('出发'); for (let k = 0; k < 16 && (await S()).scene !== 'world'; k++) await page.waitForTimeout(250); }
await page.waitForTimeout(1200); await settle(); log('landed:', JSON.stringify(await S())); await shot('03_landed');
// ---------- helpers ----------
const bstate = () => page.evaluate(() => { const t = G.S.team; const a = t.find((m) => m.hp > 0); const txt = (document.querySelector('#ui') || {}).innerText || ''; return { n: t.length, hp: a ? a.hp / G.statsOf(a).hp : 0, caps: G.S.bag.capsule || 0, pot: G.S.bag.potion || 0, txt: txt.replace(/\s+/g, ' ').slice(0, 90) }; });
let foeLog = '';
const useBag = async (name) => {
  if (!(await clickBtn('背包'))) return false;
  await page.waitForTimeout(200);
  const row = page.locator('#ui .bt-row:not(.dis):visible', { hasText: name }).first();
  if (!(await row.count())) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); return false; }
  try { await row.click({ timeout: 600 }); } catch (e) { await page.keyboard.press('Escape'); return false; }
  await page.waitForTimeout(250);
  const tgt = page.locator('#ui .bt-row:not(.dis):visible').first();       // heal target list
  if (await tgt.count()) { try { await tgt.click({ timeout: 600 }); } catch (e) {} }
  return true;
};
const battle = async (wild) => {
  let n = 0, turns = 0, thrown = 0, healed = 0;
  foeLog = (await bstate()).txt;
  while ((await S()).scene === 'battle' && n++ < 500) {
    const main = page.locator('#ui button:visible', { hasText: '技能' });
    const mv = page.locator('#ui .bt-mv:visible:not([disabled])');
    if (await mv.count()) {
      const idx = await page.evaluate(() => { const els = [...document.querySelectorAll('#ui .bt-mv')].filter((e) => !e.disabled && e.offsetParent); let k = els.findIndex((e) => /克制/.test(e.textContent)); if (k < 0) k = 0; return k; });
      try { await mv.nth(idx).click({ timeout: 500 }); } catch (e) {}
    } else if (await main.count()) {
      const st = await bstate(); turns++;
      // like a real kid: heal when low, catch new friends after softening them up
      if (st.hp < 0.4 && st.pot > 0 && healed < 4 && await useBag('喷雾')) { healed++; }
      else if (wild && st.n < 4 && turns >= 2 && st.caps > 0 && thrown < 3 && await useBag('胶囊')) { thrown++; }
      else await clickBtn('技能');
    } else {
      const sw = page.locator('#ui button:visible', { hasText: /Lv/ }).first();   // forced switch list
      if (await sw.count()) { try { await sw.click({ timeout: 500 }); } catch (e) {} } else await page.keyboard.press(n % 25 === 24 ? 'Escape' : 'Space');
    }
    await page.waitForTimeout(140);
  }
  if ((await S()).scene === 'battle') { await page.screenshot({ path: 'tests/shots/play/stuck.png' }); log('  STUCK in battle:', (await bstate()).txt); }
  await page.waitForTimeout(500);
};
const walkTo = async (x, y) => { await page.mouse.click(x, y); };
const world = () => page.evaluate(() => { const st = G.worldState(); if (!st) return null; return { area: st.area.id, p: st.player, wild: st.c.wild.filter((w) => !w.gone && !w.dead).map((w) => ({ x: w.x, y: w.y, lv: w.lv, sp: w.sp })), exits: st.area.exits, boss: st.area.boss, walk: st.walk }; });
const stats = { battles: 0, wins: 0, wipes: 0 };
const fightWild = async () => {
  for (let tries = 0; tries < 30; tries++) {
    if ((await S()).scene !== 'battle') {
      await settle(); const w = await world(); if (!w) { await page.waitForTimeout(400); continue; }
      const t = w.wild.sort((a, c) => Math.hypot(a.x - w.p.x, a.y - w.p.y) - Math.hypot(c.x - w.p.x, c.y - w.p.y))[0];
      if (t) await walkTo(t.x, t.y - 18); else await page.waitForTimeout(600);
      await page.waitForTimeout(450);
    }
    if ((await S()).scene === 'battle') {
      const before = await page.evaluate(() => G.S.stats.wins);
      log('  foe:', await page.evaluate(() => { const b = G.battleNow || null; const t = document.querySelector('#ui') ? document.querySelector('#ui').innerText.replace(/\s+/g, ' ').slice(0, 120) : ''; return t; }));
      await battle(true); stats.battles++;
      const s = await S(); if (await page.evaluate(() => G.S.stats.wins) > before) stats.wins++;
      if (s.scene !== 'world') { stats.wipes++; log('  LOST vs', foeLog); return 'wiped'; }
      return true;
    }
  }
  return false;
};
const goExit = async (to) => {
  const w = await world(); const ex = w.exits.find((e) => e.to === to); if (!ex) return false;
  await walkTo(ex.x, ex.y - 10);
  for (let i = 0; i < 60; i++) { await page.waitForTimeout(250); const s = await S(); if (s.scene === 'battle') { await battle(true); await walkTo(ex.x, ex.y - 10); } const w2 = await world(); if (!w2 || w2.area !== w.area) return true; }
  return false;
};
// ---------- area 1: a handful of wild battles ----------
for (let i = 0; i < 8; i++) { const r = await fightWild(); log(`battle ${stats.battles}:`, r, (await S()).team.join(' | ')); if (r === 'wiped') break; if (i === 0) await shot('04_after_first_battle'); }
await shot('05_area1_done');
log('SUMMARY area1', JSON.stringify(stats), JSON.stringify(await S()));
if (process.argv.includes('--boss') && (await S()).scene === 'world') {
  await goExit('verda_2'); for (let i = 0; i < 8; i++) { const r = await fightWild(); log(`battle ${stats.battles}:`, r, (await S()).team.join(' | ')); if (r !== true) break; }
  if ((await S()).scene === 'world') { await goExit('verda_3'); for (let i = 0; i < 4; i++) { const r = await fightWild(); log(`battle ${stats.battles} (area3):`, r, (await S()).team.join(' | ')); if (r !== true) break; } }
  const w = await world();
  if (w && w.boss) {
    await shot('06_boss_area'); await walkTo(w.boss.x, w.boss.y - 40);
    for (let i = 0; i < 80 && (await S()).scene !== 'battle'; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(250); }
    await shot('07_boss_battle'); await battle(); await page.waitForTimeout(800);
    for (let i = 0; i < 20; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(200); }
    log('BOSS RESULT flags:', (await S()).flags.join(','));
  }
  await shot('08_end');
}
log('FINAL', JSON.stringify(stats), JSON.stringify(await S()), '| errors:', errs.join(' || ') || 'none');
await ctx.close(); await b.close(); srv.close();
