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

let step = 'load';
const errors = []; // {step, kind, msg}
const err = (kind, msg) => { const m = (kind === 'console' || kind === 'pageerror' ? String(msg).split('\n')[0] : String(msg)).slice(0, 300); if (!errors.some((e) => e.step === step && e.kind === kind && e.msg === m)) errors.push({ step, kind, msg: m }); };
page.on('console', (m) => {
  if (m.type() !== 'error') return;
  const t = m.text();
  if (/Failed to load resource/.test(t)) return; // reported via response/requestfailed with the URL
  err('console', t);
});
page.on('pageerror', (e) => err('pageerror', e.message));
page.on('response', (r) => { if (r.status() >= 400) err(/\.js(\?|$)/.test(r.url()) ? 'missing-script' : 'http' + r.status(), r.url().replace(/^http:\/\/127\.0\.0\.1:\d+/, '')); });
page.on('requestfailed', (r) => { if (!/^http:\/\/127\.0\.0\.1/.test(r.url()) || /\.js(\?|$)/.test(r.url())) return; err('requestfailed', r.url()); });
// external requests (google fonts) are blocked silently; the game must not depend on them
await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());

const wait = (ms) => page.waitForTimeout(ms);
const shot = async (name) => { try { await page.screenshot({ path: path.join(shots, `${name}.png`) }); } catch (e) { err('screenshot', e.message); } };
const gev = (fn, arg) => page.evaluate(fn, arg);
const notes = [];
const info = (m) => notes.push(`[${step}] ${m}`);

async function visibleButtons() {
  return gev(() => [...document.querySelectorAll('#ui button, #ui [role=button], #ui .btn')].filter((b) => { const r = b.getBoundingClientRect(); const s = getComputedStyle(b); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none' && !b.disabled; })
    .map((b) => { const r = b.getBoundingClientRect(); return { text: (b.innerText || '').trim().replace(/\s+/g, ' '), cls: b.className, x: r.x + r.width / 2, y: r.y + r.height / 2 }; }));
}
async function clickText(re) {
  const b = (await visibleButtons()).find((x) => re.test(x.text));
  if (!b) return null; await page.mouse.click(b.x, b.y); return b;
}
const sceneName = () => gev(() => (window.G && G.sceneName) || '');

const STEPS = {
  async boot() {
    const st = await gev(() => ({ hasG: !!window.G, scene: window.G && G.sceneName, scenes: window.G ? Object.keys(G.scenes) : [], species: window.G ? Object.keys(G.SPECIES).length : 0, planets: window.G ? G.PLANET_ORDER : [], extras: window.G ? G.extras.length : 0 }));
    info(`scene=${st.scene} scenes=[${st.scenes}] species=${st.species} planets=[${st.planets}] extras=${st.extras}`);
    if (!st.hasG) throw new Error('window.G missing (core.js failed)');
    if (!st.scene) throw new Error('boot reached no scene');
    await wait(800); await shot('01_boot');
  },
  async start() {
    let sc = await sceneName();
    if (sc === 'title') {
      const b = await clickText(/新的旅程/); if (!b) info('no 新的旅程 button visible');
      await wait(400); await clickText(/确定|确认|是/); // overwrite-confirm if any
      await wait(400);
    }
    for (let i = 0; i < 40 && !(await gev(() => G.S.started)); i++) {
      if ((await sceneName()) !== 'intro') break;
      await shot('02_intro_' + String(i).padStart(2, '0')).catch(() => {});
      const inp = await page.$('#ui input'); if (inp && !(await inp.inputValue())) await inp.fill('测试员');
      const bs = await visibleButtons();
      const pref = bs.find((x) => /苔|草|翠/.test(x.text) && /选|就|它|moss/i.test(x.text + x.cls)) || bs.find((x) => /下一|继续|确定|确认|出发|开始|就是|选择|好|出发|完成/.test(x.text)) || bs[0];
      if (pref) await page.mouse.click(pref.x, pref.y); else await page.mouse.click(480, 300);
      await wait(350);
    }
    if (!(await gev(() => G.S.started))) {
      info('intro did not finish via clicks -> programmatic fallback');
      await gev(() => { if (!G.S.team.length) G.addMon(G.makeMon('moss_1a', 5)); G.S.started = true; G.go('ship', { room: 'bridge' }); });
    } else info('intro finished through real clicks');
    if (!(await gev(() => G.S.team.length))) await gev(() => G.addMon(G.makeMon('moss_1a', 5)));
    await wait(800); await shot('02_started');
    const sn = await sceneName(); if (sn !== 'ship') { info(`after start scene=${sn}, forcing ship`); await gev(() => G.go('ship', { room: 'bridge' })); }
  },
  async ship() {
    for (const room of ['bridge', 'medbay', 'lab', 'shop', 'hangar']) {
      step = 'ship:' + room;
      await gev((r) => { G.ui.clear && G.ui.clear(); G.go('ship', { room: r }); }, room);
      await wait(1000); await shot(`03_ship_${room}`);
    }
  },
  async starmap() {
    await gev(() => G.go('starmap')); await wait(1200); await shot('04_starmap');
  },
  async world() {
    const list = await gev(() => G.PLANET_ORDER.map((id) => ({ id, areas: (G.PLANETS[id].areas || []).map((a) => a.id) })));
    if (!list.length) throw new Error('no planets registered');
    // make sure every planet is reachable
    await gev(() => { for (const id of G.PLANET_ORDER) { const u = G.PLANETS[id].unlock; if (u) G.S.flags[u] = 1; } });
    for (const p of list) for (const a of p.areas) {
      step = `world:${p.id}/${a}`;
      await gev((o) => { G.ui.clear && G.ui.clear(); G.go('world', o); }, { planet: p.id, area: a });
      await wait(1000); await shot(`05_world_${p.id}_${a}`);
      const sn = await sceneName(); if (sn !== 'world') err('scene', `expected world, got ${sn}`);
    }
  },
  async battle() {
    await gev(() => {
      G.ui.clear && G.ui.clear();
      if (!G.S.team.length) G.addMon(G.makeMon('moss_1a', 5)); G.healAll();
      G.S.team.forEach((m) => { m.hp = G.statsOf(m).hp; });
      G.go('ship', { room: 'bridge' });
      G.startBattle({ kind: 'wild', foes: [G.makeMon('tide_1a', 3)], name: '野生星灵', canCatch: true, canRun: true, onEnd() {} });
    });
    await wait(1500); await shot('06_battle_start');
    if ((await sceneName()) !== 'battle') throw new Error('startBattle did not enter scene "battle" (scene=' + (await sceneName()) + ')');
    const t0 = Date.now(); let n = 0, ended = false, shots = 0;
    while (Date.now() - t0 < 60000) {
      if ((await sceneName()) !== 'battle') { ended = true; break; }
      const bs = await visibleButtons();
      let b = bs.find((x) => /^技能/.test(x.text));
      if (!b) b = bs.find((x) => /move|skill/i.test(x.cls)) || bs.find((x) => /继续|确定|下一|好的|关闭|领取|OK/.test(x.text)) || bs.find((x) => !/逃|背包|星灵|队伍|捕|收容|返回|取消/.test(x.text));
      if (b) { await page.mouse.click(b.x, b.y); n++; } else if (n % 5 === 0) await page.mouse.click(480, 300); // maybe canvas dialogue
      if (n === 2 && shots === 0) { await wait(600); await shot('06_battle_mid'); shots++; }
      await wait(350);
    }
    info(`${n} clicks, battle ${ended ? 'ended' : 'NOT ended in 60s'}`);
    if (!ended) err('timeout', 'battle did not end within 60s of real clicks');
    await wait(800); await shot('06_battle_end');
  },
  async panels() {
    await gev(() => { G.ui.clear(); G.go('ship', { room: 'bridge' }); if (!G.S.team.length) G.addMon(G.makeMon('moss_1a', 5)); });
    await wait(300);
    const names = await gev(() => Object.keys(G.panels));
    info('panels: ' + names.join(','));
    if (!names.length) throw new Error('G.panels is empty (panels.js missing?)');
    for (const nme of names) {
      step = 'panels:' + nme;
      if (nme === 'pickMon' || nme === 'useItem') { info(`skip ${nme} (needs args)`); continue; }
      await gev((n) => { G.ui.clear(); G.panels[n](n === 'monDetail' ? G.S.team[0] : undefined); }, nme);
      await wait(500); await shot(`07_panel_${nme}`);
      await gev(() => G.ui.clear()); await wait(100);
    }
  },
  async extras() {
    await gev(() => { G.ui.clear(); G.go('ship', { room: 'bridge' }); }); await wait(300);
    const n = await gev(() => G.extras.length); info(`${n} extras`);
    for (let i = 0; i < n; i++) {
      const id = await gev((i) => G.extras[i].id, i); step = `extras:${id}`;
      await gev((i) => { G.ui.clear(); G.extras[i].open(); }, i); await wait(500); await shot(`08_extra_${id}`);
      await gev(() => G.ui.clear()); await wait(100);
    }
    step = 'extras:tower';
    for (const [lab, code] of [['tower', () => G.tower.open()], ['quests', () => G.quests.openLog()]]) {
      step = 'extras:' + lab;
      const ok = await gev((l) => typeof (l === 'tower' ? G.tower.open : G.quests.openLog) === 'function', lab);
      if (!ok) { err('missing', `G.${lab === 'tower' ? 'tower.open' : 'quests.openLog'} is not a function`); continue; }
      await gev((l) => { G.ui.clear(); l === 'tower' ? G.tower.open() : G.quests.openLog(); }, lab); await wait(500); await shot(`08_${lab}`);
      await gev(() => G.ui.clear());
    }
  },
};
if (args.includes('--list')) { console.log(Object.keys(STEPS).join(' ')); await browser.close(); server.close(); process.exit(0); }

await page.goto(url, { waitUntil: 'load' }).catch((e) => err('goto', e.message));
await wait(500);
// later steps need earlier state; when --only is used, boot+start run silently as setup
const order = Object.keys(STEPS);
const run = only ? (['boot', 'start'].includes(only) ? order.slice(0, order.indexOf(only) + 1) : ['boot', 'start', only]) : order;
if (only && !STEPS[only]) { console.log('unknown step', only, 'valid:', order.join(' ')); process.exit(2); }
const status = {};
for (const s of run) {
  step = s; const before = errors.length;
  try { await STEPS[s](); } catch (e) { err('exception', e.message); }
  status[s] = errors.length === before ? 'ok' : 'FAIL';
}
// scripts that 404 are listed up-front
const missing = errors.filter((e) => e.kind === 'missing-script').map((e) => e.msg);
console.log('==== star_firefly smoke ====');
if (missing.length) console.log(`MISSING SCRIPTS (${missing.length}): ${[...new Set(missing)].join(' ')}`);
for (const s of run) console.log(`${status[s] === 'ok' ? 'PASS' : 'FAIL'}  ${s}`);
for (const n of notes) console.log('  note ' + n);
const real = errors.filter((e) => e.kind !== 'missing-script');
if (real.length) { console.log(`\nERRORS (${real.length}):`); for (const e of real) console.log(`  [${e.step}] ${e.kind}: ${e.msg}`); }
const failed = errors.length > 0;
console.log(`\n${failed ? 'FAIL' : 'PASS'}  ${errors.length} problem(s); screenshots in ${shots}`);
await browser.close(); server.close();
process.exit(failed ? 1 : 0);
