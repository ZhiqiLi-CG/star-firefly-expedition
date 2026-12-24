// Gameplay demo recorder: node tests/demo.mjs [--cut-only]
// Records one real-click journey with Playwright recordVideo (960x600), then cuts the waiting time with ffmpeg:
//   demo/demo_raw.webm (uncut) · demo/demo.mp4 (H.264, cut) · demo/demo.webm (VP9, cut, only with --webm) · demo/segments.json · demo/shots.json
// Two "时间加速 ▶▶" cards set the save state through G; chosen wild creatures are planted at fixed spots so each shot is short.
// Everything else (scenery, battles, menus, star map, guardian) is real mouse / keyboard input. The cursor is drawn in the page.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), require = createRequire(import.meta.url);
const OUT = path.join(root, 'demo'); fs.mkdirSync(OUT, { recursive: true });
const RAW = path.join(OUT, 'demo_raw.webm'), SEGS = path.join(OUT, 'segments.json');
const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);

// ---------------------------------------------------------------- cutting (ffmpeg)
function cutVideo() {
  const { segs } = JSON.parse(fs.readFileSync(SEGS, 'utf8'));
  const n = segs.length;
  const parts = segs.map((s, i) => `[0:v]trim=start=${s.a.toFixed(3)}:end=${s.b.toFixed(3)},setpts=PTS-STARTPTS,fps=25[v${i}]`);
  const graph = parts.join(';') + ';' + segs.map((_, i) => `[v${i}]`).join('') + `concat=n=${n}:v=1:a=0[out]`;
  const mp4 = path.join(OUT, 'demo.mp4'), webm = path.join(OUT, 'demo.webm');
  log('ffmpeg → demo.mp4');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-threads', '2', '-i', RAW, '-filter_complex', graph, '-map', '[out]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-threads', '2', mp4], { stdio: 'inherit' });
  if (process.argv.includes('--webm')) execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-threads', '2', '-i', mp4, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '32', '-deadline', 'good', '-cpu-used', '4', '-row-mt', '1', '-threads', '2', webm], { stdio: 'inherit' });
  let t = 0; const shots = segs.map((s) => { const r = { at: +t.toFixed(2), len: +(s.b - s.a).toFixed(2), label: s.label }; t += s.b - s.a; return r; });
  fs.writeFileSync(path.join(OUT, 'shots.json'), JSON.stringify({ total: +t.toFixed(2), shots }, null, 1));
  log('cut total', t.toFixed(1), 's');
  shots.forEach((s) => log(`  ${s.at.toFixed(1).padStart(6)}s  +${s.len.toFixed(1).padStart(5)}s  ${s.label}`));
}
if (process.argv.includes('--cut-only')) { cutVideo(); process.exit(0); }

// ---------------------------------------------------------------- browser + server
const pw = (() => { for (const c of [path.join(here, 'node_modules/playwright-core'), path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'), 'playwright-core']) { try { return require(c); } catch (e) {} } throw new Error('playwright-core not found'); })();
let chrome; const base = path.join(os.homedir(), '.cache/ms-playwright');
const walk = (d, n) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory() && n < 4) walk(p, n + 1); else if (/^(headless_shell|chrome|chrome-headless-shell)$/.test(f)) chrome = chrome || p; } };
for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) walk(path.join(base, d), 0);
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(root, u), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': MIME[path.extname(u)] || 'application/octet-stream' }); r.end(d); } }); });
await new Promise((r) => srv.listen(0, r));
const vdir = path.join(OUT, '.rec'); fs.rmSync(vdir, { recursive: true, force: true }); fs.mkdirSync(vdir, { recursive: true });
const browser = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 600 }, recordVideo: { dir: vdir, size: { width: 960, height: 600 } } });
const page = await ctx.newPage(); const T0 = Date.now();
const errs = [];
page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' && !/404|ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
await page.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());

// ---------------------------------------------------------------- segments (what the final cut keeps)
const now = () => (Date.now() - T0) / 1000;
const segs = []; let open = null;
const keep = (label) => { if (open) cut(); open = { a: now(), label }; };
const cut = (pad = 0) => { if (!open) return; open.b = now() + pad; if (open.b - open.a > 0.3) segs.push(open); open = null; };
const drop = () => { open = null; };
const sleep = (ms) => page.waitForTimeout(ms);
const until = async (fn, ms = 15000, step = 100) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(step); } return false; };
const ev = (f, a) => page.evaluate(f, a);
const S = () => ev(() => ({ scene: G.sceneName, block: G.ui.isBlocking(), dlg: !!document.querySelector('.ui-dialog-wrap'), modal: document.querySelectorAll('#ui .ui-back').length }));

// ---------------------------------------------------------------- captions drawn in the page (outside #ui, never clickable)
async function installCaptions() {
  await ev(() => {
    if (document.getElementById('demo-css')) return;
    const css = document.createElement('style'); css.id = 'demo-css';
    css.textContent = `
#demo-chip{position:absolute;left:50%;top:50px;transform:translate(-50%,-8px);z-index:9000;pointer-events:none;opacity:0;transition:opacity .35s,transform .35s;
  padding:7px 18px 8px;border-radius:999px;background:rgba(8,12,34,.82);border:2px solid #ffe27a;box-shadow:0 0 22px rgba(255,226,122,.35);
  color:#fff3c4;font:700 21px "LXGW WenKai GB Lite","Noto Sans SC",sans-serif;letter-spacing:2px;white-space:nowrap}
#demo-chip.on{opacity:1;transform:translate(-50%,0)}
#demo-chip i{font-style:normal;color:#7ff0d8;margin-right:10px}
#demo-skip{position:absolute;inset:0;z-index:9100;pointer-events:none;opacity:0;transition:opacity .25s;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;
  background:radial-gradient(ellipse at center,rgba(6,10,30,.55) 0%,rgba(4,6,20,.86) 75%);overflow:hidden}
#demo-skip.on{opacity:1}
#demo-skip .streaks{position:absolute;inset:-50px;background:repeating-linear-gradient(90deg,rgba(255,255,255,0) 0 46px,rgba(200,240,255,.20) 46px 48px,rgba(255,255,255,0) 48px 140px);animation:dsk .35s linear infinite}
#demo-skip .streaks2{position:absolute;inset:-50px;background:repeating-linear-gradient(90deg,rgba(255,255,255,0) 0 90px,rgba(255,236,150,.22) 90px 93px,rgba(255,255,255,0) 93px 230px);animation:dsk2 .22s linear infinite}
@keyframes dsk{from{transform:translateX(0)}to{transform:translateX(-140px)}}
@keyframes dsk2{from{transform:translateX(0)}to{transform:translateX(-230px)}}
#demo-skip .big{position:relative;font:900 76px "LXGW WenKai GB Lite","Noto Sans SC",sans-serif;color:#ffe27a;letter-spacing:8px;text-shadow:0 0 26px rgba(255,214,90,.8),0 4px 0 #6b4a00}
#demo-skip .big b{display:inline-block;margin-left:18px;color:#7ff0d8;text-shadow:0 0 22px rgba(127,240,216,.9);animation:dblink .5s steps(2) infinite}
@keyframes dblink{50%{opacity:.35}}
#demo-skip .sub{position:relative;font:700 26px "LXGW WenKai GB Lite","Noto Sans SC",sans-serif;color:#e8f6ff;letter-spacing:3px;text-shadow:0 2px 6px #000}
#demo-end{position:absolute;inset:0;z-index:9200;pointer-events:none;opacity:0;transition:opacity .6s;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:linear-gradient(rgba(4,6,20,.75),rgba(4,6,20,.45) 55%,rgba(4,6,20,0) 75%);padding-bottom:210px}
#demo-end.on{opacity:1}
#demo-cur{position:absolute;left:0;top:0;width:26px;height:30px;z-index:9050;pointer-events:none;transition:transform .16s ease-out;filter:drop-shadow(0 2px 3px rgba(0,0,0,.55))}
.demo-ring{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:3px solid #ffe27a;z-index:9049;pointer-events:none;animation:dring .45s ease-out forwards}
@keyframes dring{from{transform:scale(.2);opacity:1}to{transform:scale(1.1);opacity:0}}
#demo-end .t{font:900 84px "LXGW WenKai GB Lite","Noto Sans SC",sans-serif;color:#ffe27a;letter-spacing:14px;text-shadow:0 0 30px rgba(255,214,90,.85),0 5px 0 #6b4a00}
#demo-end .s{font:700 24px "LXGW WenKai GB Lite","Noto Sans SC",sans-serif;color:#bff7ec;letter-spacing:4px}`;
    document.head.appendChild(css);
    const wrap = document.getElementById('wrap');
    const chip = document.createElement('div'); chip.id = 'demo-chip'; wrap.appendChild(chip);
    const sk = document.createElement('div'); sk.id = 'demo-skip'; sk.innerHTML = '<div class="streaks"></div><div class="streaks2"></div><div class="big">时间加速<b>▶▶</b></div><div class="sub"></div>'; wrap.appendChild(sk);
    const en = document.createElement('div'); en.id = 'demo-end'; en.innerHTML = '<div class="t">星萤远征</div><div class="s"></div>'; wrap.appendChild(en);
    const cur = document.createElement('div'); cur.id = 'demo-cur'; cur.innerHTML = '<svg width="26" height="30" viewBox="0 0 26 30"><path d="M3 2 L3 23 L8.6 18.4 L12.4 27 L16.4 25.2 L12.7 16.9 L20 16.4 Z" fill="#fff7d6" stroke="#1a1030" stroke-width="2" stroke-linejoin="round"/></svg>'; wrap.appendChild(cur);
    addEventListener('pointermove', (e) => { cur.style.transform = `translate(${e.clientX - 3}px,${e.clientY - 2}px)`; }, true);
    addEventListener('pointerdown', (e) => { const r = document.createElement('div'); r.className = 'demo-ring'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; wrap.appendChild(r); setTimeout(() => r.remove(), 480); }, true);
  });
}
const chip = (text, ms = 2600) => ev(({ text, ms }) => { const c = document.getElementById('demo-chip'); c.innerHTML = text; c.classList.add('on'); clearTimeout(window.__chipT); if (ms) window.__chipT = setTimeout(() => c.classList.remove('on'), ms); }, { text, ms });
const chipOff = () => ev(() => document.getElementById('demo-chip').classList.remove('on'));
const skipOn = (sub) => ev((sub) => { const s = document.getElementById('demo-skip'); s.querySelector('.sub').textContent = sub; s.classList.add('on'); }, sub);
const skipOff = () => ev(() => document.getElementById('demo-skip').classList.remove('on'));

// ---------------------------------------------------------------- input helpers (real mouse / keyboard)
const clickText = async (sel, text, timeout = 3000) => { const l = page.locator(sel, { hasText: text }).filter({ visible: true }).last(); await l.click({ timeout }); };
const clearDialogs = async (max = 120) => { for (let i = 0; i < max; i++) { const s = await S(); if (!s.dlg) return true; await page.keyboard.press('Space'); await sleep(110); } return false; };
// show the current dialog line until it is fully typed (plus `hold` ms), then click it to go on; `lines` lines in total
const readDialog = async (lines, hold = 700) => {
  for (let i = 0; i < lines; i++) {
    if (!(await S()).dlg) return;
    await until(() => ev(() => { const n = document.querySelector('.ui-dialog-next'); return !n || n.classList.contains('on'); }), 6000, 80);
    await sleep(hold);
    await page.mouse.click(480, 520);
    await sleep(150);
  }
};
// clear dialogs until none has been open for `ms` in a row (dialogs that chain with a short delay)
const quiet = async (ms = 1200, max = 30000) => { const t = Date.now(); let calm = Date.now(); while (Date.now() - t < max) { const s = await S(); if (s.dlg) { await page.keyboard.press('Space'); calm = Date.now(); } else if (s.block) { await page.keyboard.press('Escape'); calm = Date.now(); } else if (Date.now() - calm >= ms) return; await sleep(120); } };
const settleModals = async () => { for (let i = 0; i < 10; i++) { const s = await S(); if (!s.block) return; if (s.dlg) await clearDialogs(); else await page.keyboard.press('Escape'); await sleep(200); } };

// ---------------------------------------------------------------- battle helpers
const bt = () => ev(() => {
  const vis = (e) => e && e.offsetParent !== null;
  const menu = [...document.querySelectorAll('.bt-menu button')].filter(vis).map((b) => b.innerText.replace(/\s+/g, ' ').trim());
  const pop = document.querySelector('.bt-pop'), popOn = !!(pop && pop.style.display !== 'none');
  const f = document.querySelector('.bt-f .bt-bar .fill');
  return { scene: G.sceneName, menu, popOn, rows: popOn ? [...pop.querySelectorAll('.bt-row')].map((r) => (r.classList.contains('dis') ? '!' : '') + r.innerText.replace(/\s+/g, ' ')) : [], fhp: f ? parseFloat(f.style.width) / 100 : null, msg: ((document.querySelector('.bt-msg span') || {}).textContent || '') };
});
const msgLog = [];
const watchMsgs = () => ev(() => { if (window.__mo) return; window.__msgs = []; window.__mo = new MutationObserver(() => { const t = document.querySelector('.bt-msg span'); if (t && t.textContent) { const L = window.__msgs, x = t.textContent; if (L.length && x.startsWith(L[L.length - 1])) L[L.length - 1] = x; else if (L[L.length - 1] !== x) L.push(x); } }); window.__mo.observe(document.body, { subtree: true, childList: true, characterData: true }); });
const takeMsgs = async () => { const m = await ev(() => (window.__msgs || []).splice(0)); msgLog.push(...m); return m; };
// play the battle until the player has to decide, or it is over. Like a player who reads fast, click a finished
// message after a short look (longer for the big moments); animations are never skipped by clicks.
const KEY_MSG = /进化|收容|拔群|会心|倒下|首领|升到|学会|闪耀|发动|胜利/;
// routine messages (experience, coins, passive traits …) are clicked away at once and left out of the cut
const DULL = /获得了|后排的|首领机制|【星冕】|特防提高|汲光】|的速度提高|被传送|登场了/; let resume = null;
const waitDecision = async (ms = 40000) => {
  let r = 'timeout', doneAt = 0, lastTxt = '';
  await until(async () => {
    const s = await ev(() => {
      const vis = (e) => e && e.offsetParent !== null;
      const menu = [...document.querySelectorAll('.bt-menu button')].filter(vis).map((b) => b.innerText.trim());
      const pop = document.querySelector('.bt-pop'), more = document.querySelector('.bt-more'), box = document.querySelector('.bt-msg');
      const r = box ? box.getBoundingClientRect() : null;
      return { scene: G.sceneName, menu, popOn: !!(pop && pop.style.display !== 'none'), done: !!(more && more.style.display !== 'none'), txt: ((document.querySelector('.bt-msg span') || {}).textContent || ''), box: r && { x: r.x + r.width * 0.4, y: r.y + r.height / 2 } };
    });
    const dull = s.scene === 'battle' && !s.menu.length && !s.popOn && DULL.test(s.txt);
    if (dull && open) { resume = open.label; cut(); } else if (!dull && !open && resume && (s.txt || s.scene !== 'battle')) { keep(resume); resume = null; }
    if (s.scene !== 'battle') { r = 'end'; return true; }
    if (s.menu.includes('技能')) { r = 'menu'; return true; }
    if (s.popOn && !s.menu.length) { r = 'forced'; return true; }
    if (s.done && s.box) {
      if (s.txt !== lastTxt || !doneAt) { doneAt = Date.now(); lastTxt = s.txt; }
      if (Date.now() - doneAt >= (dull ? 0 : KEY_MSG.test(s.txt) ? 700 : 300)) { await page.mouse.click(s.box.x, s.box.y); doneAt = 0; }
    } else doneAt = 0;
    return false;
  }, ms, 90);
  return r;
};
const useMove = async (prefer, pauseMs = 650) => {
  await sleep(450); await clickText('.bt-menu button', '技能'); await sleep(pauseMs);
  const moves = await ev(() => [...document.querySelectorAll('.bt-menu .bt-mv')].map((e, i) => ({ i, dis: e.disabled, t: e.innerText.replace(/\s+/g, ' ') })));
  let pick = null;
  for (const name of prefer || []) { pick = moves.find((m) => !m.dis && m.t.includes(name)); if (pick) break; }
  if (!pick) { // strongest available attack, super-effective counted double
    let best = -1; for (const m of moves) { if (m.dis) continue; const p = +((m.t.match(/威力 (\d+)/) || [0, 0])[1]) * (m.t.includes('克制') ? 2 : m.t.includes('抵抗') ? 0.5 : 1); if (p > best) { best = p; pick = m; } }
  }
  await page.locator('.bt-menu .bt-mv').nth(pick.i).click({ timeout: 3000 });
  return pick.t.split(' ')[0];
};
const useBag = async (item) => { await sleep(450); await clickText('.bt-menu button', '背包'); await sleep(700); await page.locator('.bt-pop .bt-row:not(.dis)', { hasText: item }).first().click({ timeout: 3000 }); };
const forcedSwitch = async (prefer) => { await sleep(900); const rows = page.locator('.bt-pop .bt-row:not(.dis)'); let l = null; for (const n of prefer || []) { const c = page.locator('.bt-pop .bt-row:not(.dis)', { hasText: n }); if (await c.count()) { l = c.first(); break; } } await (l || rows.first()).click({ timeout: 3000 }); };
const flee = async () => { for (let i = 0; i < 6 && (await S()).scene === 'battle'; i++) { const w = await waitDecision(20000); if (w !== 'menu') break; await clickText('.bt-menu button', '逃跑'); await sleep(400); } await until(async () => (await S()).scene !== 'battle', 15000); };

// ---------------------------------------------------------------- world helpers
const world = () => ev(() => { const st = G.worldState(); if (!st) return null; return { area: st.area.id, p: st.player, wild: st.c.wild.filter((w) => !w.gone && !w.dead).map((w) => ({ x: w.x, y: w.y, lv: w.lv, sp: w.sp })), boss: st.area.boss && { x: st.area.boss.x, y: st.area.boss.y } }; });
// click the planted wild creature (re-aimed) until the battle starts
const engageWild = async () => {
  for (let k = 0; k < 12; k++) {
    if ((await S()).scene === 'battle') return true;
    const c = await ev(() => { const s = G.worldState(), w = s && s.c.wild.find((w) => w === window.__plant); if (w) s.c.wild = s.c.wild.filter((v) => v === w || Math.hypot(v.x - w.x, v.y - w.y) > 90); return w ? { x: w.x, y: w.y } : null; });
    if (c) await tap(c.x, c.y - 24);
    if (await until(async () => (await S()).scene === 'battle', 2500, 60)) return true;
  }
  return false;
};

// ---------------------------------------------------------------- state jumps (time-skip), run in the page
const JUMP = {
  common: `
    const S = G.S;
    const grow = (m, lv, moves) => { let sp = m.sp; while (G.SPECIES[sp].evo && lv >= G.SPECIES[sp].evo.lv) sp = G.SPECIES[sp].evo.to; m.sp = sp; m.lv = lv; m.exp = G.expFor(lv);
      m.moves = (moves || G.movesAt(sp, lv)).map((id) => ({ id, pp: G.MOVES[id].pp })); m.status = null; m.hp = G.statsOf(m).hp; S.seen[sp] = 1; S.caught[sp] = 1; return m; };
    const MK = (sp, lv, moves) => { const m = G.makeMon(sp, lv); m.iv = 20 + G.randInt(0, 11); if (moves) m.moves = moves.map((id) => ({ id, pp: G.MOVES[id].pp })); m.hp = G.statsOf(m).hp; S.seen[sp] = 1; S.caught[sp] = 1; return m; };
    const all = S.team.concat(S.box);
    if (window.__starterUid == null) { const byUid = all.slice().sort((a, b) => a.uid - b.uid); window.__starterUid = byUid[0].uid; window.__friendUid = byUid[1] ? byUid[1].uid : -1; }
    const starter = all.find((m) => m.uid === window.__starterUid) || all[0];
    const friend = all.find((m) => m.uid === window.__friendUid) || null; // the creature caught on the first planet
    const line = (sp) => { let b = sp; for (;;) { const p = Object.keys(G.SPECIES).find((k) => G.SPECIES[k].evo && G.SPECIES[k].evo.to === b); if (!p) return b; b = p; } };
    const markSeen = (ids, caughtToo) => ids.forEach((id) => { if (G.SPECIES[id]) { S.seen[id] = 1; if (caughtToo) S.caught[id] = 1; } });
    const finishQuests = (planets) => { // the jump replays hours of play: record it so no burst of stale quest pop-ups follows
      const Q = S.quests || (S.quests = {}); const m = Q._m || (Q._m = {});
      m.planets = {}; m.areas = {}; planets.forEach((p) => { m.planets[p] = 1; G.PLANETS[p].areas.forEach((a) => { m.areas[p + '/' + a.id] = 1; }); });
      m.npcs = m.npcs || {}; planets.forEach((p) => G.PLANETS[p].areas.forEach((a) => a.npcs.forEach((n) => { m.npcs[n.id] = 1; })));
      m.snap = {}; S.team.concat(S.box).forEach((x) => { m.snap[x.uid] = x.sp; });
      for (const q of G.quests.list) { const p = G.quests.progress(q.id); if (p >= q.goal) Q[q.id] = { p, done: 1, at: Date.now() }; }
    };`,
  // ~12 hours in: three guardians beaten, the starter one level short of its final form
  mid: `
    grow(starter, 33, ['flame_claw', 'flame_rain', 'flame_wave', 'c_quick']); starter.exp = G.expFor(33);
    if (friend) grow(friend, 30);
    S.team = [starter, MK('tide_1c', 35), MK('bolt_1b', 32), friend || MK('plain_1b', 30), MK('moss_3b', 33), MK('gale_2b', 31)];
    S.box = [MK('rock_2a', 18), MK('flame_2b', 24), MK('tide_2b', 22), MK('moss_2b', 21), MK('bolt_2a', 19), MK('plain_2b', 20), MK('moss_4a', 5), MK('tide_4a', 12), MK('flame_4a', 20)];
    ['verda', 'marea', 'pyra'].forEach((p) => { S.flags['young_' + p] = 1; });
    ['boss_verda', 'boss_marea', 'boss_pyra'].forEach((f) => { S.flags[f] = 1; });
    markSeen(['moss_1a','moss_1b','moss_2a','moss_2b','moss_3a','moss_4x','tide_1a','tide_1b','tide_2a','tide_2b','tide_3a','tide_4x','flame_1a','flame_2a','flame_2b','flame_3a','flame_4x','bolt_1a','bolt_2a','plain_1a','plain_1b','plain_2a','plain_2b','rock_1a','gale_1a'], false);
    markSeen(['moss_1a','moss_2a','moss_2b','moss_3a','tide_1a','tide_1b','tide_2a','tide_2b','flame_2a','flame_2b','bolt_1a','bolt_2a','plain_1a','plain_2a','plain_2b','rock_2a'], true);
    S.bag = { capsule: 14, capsule2: 8, potion: 6, potion2: 7, potion3: 1, capsule3: 5, cure: 3, revive: 2, battery: 2 };
    S.coins = 6420; S.stats.wins = 118; S.stats.caught = 31; S.stats.steps = 5120;
    finishQuests(['verda', 'marea', 'pyra', 'volta']); G.save();`,
  // the final stretch: six guardians beaten, the whole team in final form, codex nearly full
  late: `
    grow(starter, 61, ['flame_burst', 'flame_lava', 'flame_charge', 'flame_wave']);
    if (friend) grow(friend, 55);
    const old = S.team.filter((m) => m !== starter && m !== friend);
    S.team = [starter, MK('star_1c', 60, ['star_nova', 'star_nebula', 'star_meteor', 'star_flare']), MK('bolt_4x', 60, ['bolt_wrath', 'bolt_storm', 'bolt_hammer', 'bolt_cloud']),
      MK('tide_1c', 59, ['tide_tsunami', 'tide_crash', 'tide_deep', 'tide_wave']), friend || MK('gale_2c', 55)]; // five: the last place is for the guardian's young
    S.box = S.box.concat(old.map((m) => grow(m, 50)), [MK('moss_1c', 48), MK('gale_2c', 52), MK('star_2c', 51), MK('tide_3b', 47), MK('moss_3b', 46), MK('bolt_3b', 49), MK('rock_2c', 47), MK('gale_1c', 45), MK('flame_3b', 50), MK('star_3a', 44), MK('rock_3a', 40), MK('gale_3a', 43)]);
    ['boss_verda', 'boss_marea', 'boss_pyra', 'boss_volta', 'boss_terron', 'boss_aeris'].forEach((f) => { S.flags[f] = 1; });
    ['volta', 'terron', 'aeris'].forEach((p) => { S.flags['young_' + p] = 1; }); S.box.push(MK('rock_4a', 34), MK('gale_4a', 42));
    const unseen = ['star_4x', 'star_3b', 'gale_3b', 'rock_3b', 'plain_1c'];
    markSeen(Object.keys(G.SPECIES).filter((id) => !unseen.includes(id)), false);
    markSeen(Object.keys(G.SPECIES).filter((id) => !unseen.includes(id) && !/_4x$/.test(id) && !['moss_2c', 'tide_2c', 'flame_2c', 'bolt_2c', 'bolt_3a', 'flame_1b'].includes(id)), true);
    S.team.concat(S.box).forEach((m) => { S.seen[m.sp] = 1; S.caught[m.sp] = 1; });
    S.bag = { capsule: 20, capsule2: 12, capsule3: 6, potion2: 9, potion3: 4, cure: 5, revive: 4, battery: 3 };
    S.coins = 28640; S.stats.wins = 463; S.stats.caught = 97; S.stats.steps = 18340; S.tower.best = 23;
    finishQuests(['verda', 'marea', 'pyra', 'volta', 'terron', 'aeris']); G.save();`,
};
// After a jump the medal wall would announce, one by one, every medal of the skipped hours (~1 toast / 0.9 s for
// 20+ s). Let x_achieve record them now (it listens to 'flag') and keep those stale "获得勋章" toasts off screen.
const MEDALS = `
    const xa = S.x_achieve || {}, before = Object.keys(xa.done || {}).length;
    if (!window.__toastWrapped) { const orig = G.ui.toast; G.ui.toast = (t, ms) => (Date.now() < (window.__dropMedals || 0) && /^获得勋章：/.test(String(t)) ? null : orig(t, ms)); window.__toastWrapped = true; }
    window.__dropMedals = Date.now() + 60000;
    G.emit('flag', { flag: 'demo_jump' });
    const n = Object.keys((S.x_achieve || {}).done || {}).length - before;
    window.__dropMedals = Date.now() + n * 900 + 700;
    document.querySelectorAll('#ui .ui-toast').forEach((t) => t.remove());`;
const jump = (k) => ev(`(() => { ${JUMP.common} ${JUMP[k]} ${MEDALS} return S.team.map((m) => G.monName(m) + ' Lv' + m.lv).join(' | ') + ' · medals recorded ' + n; })()`);

// ---------------------------------------------------------------- sprites, props, presentation
// creature strips load on first use: load them and build their tinted versions before a section is recorded
const warm = async (ids, lum = []) => {
  const bad = await ev(async ({ ids, lum }) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 200; const c = cv.getContext('2d');
    await Promise.all([...new Set(ids.concat(lum))].map((id) => new Promise((r) => { if (!G.SPECIES[id]) throw new Error('no species ' + id); if (G.spriteReady(id)) return r(); G.spriteWhen(id, r); setTimeout(r, 8000); })));
    ids.forEach((id) => G.drawCreature(c, id, 100, 180, 150, { t: 1 }));
    lum.forEach((id) => G.drawCreature(c, id, 100, 180, 150, { t: 1, lum: true }));
    return ids.concat(lum).filter((id) => !G.spriteReady(id));
  }, { ids, lum });
  if (bad.length) throw new Error('sprites not ready: ' + bad);
};
const warmTeamAnd = async (areaIds) => warm(await ev((areaIds) => [...new Set(G.S.team.map((m) => m.sp).concat(...areaIds.map((a) => { const A = G.PLANETS[a.split('_')[0]].areas.find((x) => x.id === a); return A.spawns.map((s) => s.sp).concat(A.boss ? [A.boss.sp] : []); })))], areaIds));
const glide = async (x, y, ms = 260) => { await page.mouse.move(x, y, { steps: 6 }); await sleep(ms); };
const tap = async (x, y) => { await glide(x, y); await page.mouse.click(x, y); };
// click scenery entity `key` (or a liquid / patch at x,y) and check that it really reacted
const prop = async (key, wait = 1300, knocks = 1) => {
  await ev((key) => { const s = G.worldState(), e = s.T.ents.find((q) => q.key === key); s.c.wild = s.c.wild.filter((w) => w === window.__plant || Math.abs(w.x - e.x) > 100 || Math.abs(w.y - w.alt - e.y) > 130); s.c.wild.forEach((w) => { w.wait = Math.max(w.wait, 4); }); }, key); // no creature in front of the thing to click
  const e = await ev((key) => { const e = G.worldState().T.ents.find((q) => q.key === key), H = { tree: 60, boulder: 20, shroom: 34, coral: 30, vent: 12, pylon: 46, puff: 14, clam: 12, crystal: 28 }; return { x: e.x, y: e.y - (H[e.k] || 20) * e.s, k: e.k }; }, key);
  await glide(e.x, e.y);
  for (let i = 0; i < knocks; i++) { await page.mouse.click(e.x, e.y); await sleep(i < knocks - 1 ? 380 : 60); }
  const ok = await ev((key) => { const s = G.worldState(); return !!(s && s.anim[key] != null && G.t - s.anim[key] < 1.5); }, key);
  log('  prop', key, e.k, ok ? 'reacted' : 'NO REACTION'); await sleep(wait);
};
const enter = async (area, x, y) => { await ev(({ area, x, y }) => { G.ui.closeAll && G.ui.closeAll(); G.go('world', { planet: area.split('_')[0], area, x, y }); }, { area, x, y }); await sleep(250); };
// put a chosen wild creature at a chosen spot of the live area (replaces one already there)
const plant = (o) => ev((o) => { const st = G.worldState(), w = st.c.wild[0]; Object.assign(w, { sp: o.sp, lv: o.lv, x: o.x, y: o.y, tx: o.x, ty: o.y, lum: !!o.lum, alt: 0, swim: false, wait: 60, z: { x: o.x, y: o.y, rx: 30, ry: 8 } });
  st.c.wild = st.c.wild.filter((v) => v === w || Math.hypot(v.x - w.x, v.y - w.y) > 190); st.c.pending = []; st.c.wild.forEach((v) => { v.wait = 60; }); window.__plant = w; }, o);
// one battle by real clicks; plan(turn, state) → {move:[names]} | {bag:name} | {swap:name}
const fight = async (plan, max = 16, switchTo) => {
  await watchMsgs();
  for (let turn = 0; turn < max; turn++) {
    const w = await waitDecision(45000); if (w === 'end') break;
    if (w === 'timeout') throw new Error('battle stuck');
    if (w === 'forced') { await forcedSwitch(switchTo); turn--; continue; }
    const s = await bt(); s.me = await ev(() => (document.querySelector('.bt-p .bt-name') || {}).textContent || '');
    const p = plan(turn, s) || {};
    if (p.bag) { await useBag(p.bag); log('  turn', turn, 'bag', p.bag); } else if (p.swap) { await clickText('.bt-menu button', '星灵'); await sleep(700); await page.locator('.bt-pop .bt-row:not(.dis)', { hasText: p.swap }).first().click({ timeout: 3000 }); log('  turn', turn, 'swap', p.swap); } else log('  turn', turn, s.me, Math.round(s.fhp * 100) + '%', '→', await useMove(p.move, 480));
  }
  await until(async () => (await S()).scene !== 'battle', 25000);
  const m = await takeMsgs(); log('  ', m.filter((x) => x.length > 3).join(' / ')); return m;
};

// ======================================================================= the journey
let caughtName = null, evolvedTo = null, bossResult = null, lumCaught = null, young = null;
try {
  await page.goto(`http://localhost:${srv.address().port}/`);
  await until(() => ev(() => window.G && G.sceneName === 'title'), 20000);
  await installCaptions(); await warm(['moss_1a', 'tide_1a', 'flame_1a', 'plain_1a', 'plain_2a']);

  // 1 ── title → pilot name → starter → ship → star map
  keep('标题画面'); await page.mouse.move(700, 470); await sleep(1900);
  await clickText('#ui button', '新的旅程'); await sleep(500); cut();
  await until(async () => { if (await ev(() => !!document.getElementById('sf-name-input'))) return true; await page.keyboard.press('Space'); return false; }, 40000, 140);
  await page.locator('#sf-name-input').click(); await page.keyboard.press('Control+A'); await page.keyboard.type('星野'); await clickText('#ui button', '确认登记');
  await until(async () => { if (await ev(() => document.querySelectorAll('#ui .st-card').length === 3)) return true; if ((await S()).dlg) await page.keyboard.press('Space'); return false; }, 20000, 140); await sleep(400);
  keep('选择第一位搭档');
  const cards = page.locator('#ui .st-card');
  await cards.nth(0).click(); await sleep(750); await cards.nth(1).click(); await sleep(750); await cards.nth(2).click(); await sleep(1000);
  await clickText('#ui button', '与它结伴出发'); await sleep(600); cut();
  await until(async () => (await S()).dlg, 5000); await quiet(1500);
  keep('萤火号舰桥 → 星图'); await sleep(700);
  for (let i = 0; i < 6 && (await S()).scene !== 'starmap'; i++) { await tap(480, 400); await until(async () => (await S()).scene === 'starmap', 4000); }
  await sleep(700); await tap(210, 455); await sleep(800); await clickText('#ui button', '出发');
  await until(async () => (await S()).scene === 'world', 6000); cut();
  await settleModals(); await warmTeamAnd(['verda_1']); await settleModals();

  // 2 ── first planet: scenery reacts, then the first battle and capture
  await enter('verda_1', 300, 440); await quiet(1500); await ev(() => { G.S.flags.hint_props = 1; }); await enter('verda_1', 300, 440); await until(() => ev(() => !document.querySelector('#ui .ui-toast')), 12000, 200);
  keep('翠原星 · 场景互动'); await sleep(500); await chip('翠原星 · 点一点，万物都有反应', 3600);
  await prop('e0', 1250);                 // shake the tree
  await prop('e2', 900, 3);               // knock the boulder until it cracks
  await prop('e3', 1100);                 // bounce the mushroom
  cut(); await settleModals();
  for (let attempt = 0; attempt < 9 && !caughtName; attempt++) {
    if (attempt) { await ev(() => { const S = G.S; G.healAll(); S.team.length = 1; const m = S.team[0]; m.lv = 5; m.exp = G.expFor(5); m.moves.length = Math.min(m.moves.length, 3); G.healMon(m); S.bag.capsule = 8; }); await enter('verda_1', 420, 470); await settleModals(); }
    await plant({ sp: 'plain_1a', lv: 4, x: attempt % 2 ? 560 : 400, y: 520 });
    const n0 = segs.length; keep('点击野生星灵 → 战斗与收容'); await chip('点击野生星灵，开始战斗', 2000); await sleep(350);
    if (!(await engageWild())) { drop(); continue; }
    const m = await fight((t) => (t === 0 ? { move: ['火花'] } : t === 1 && attempt < 2 ? { move: ['低吼'] } : { bag: '萤光胶囊' }), 9);
    const ok = m.find((x) => /成功收容了/.test(x)); await sleep(700);
    const throws = m.filter((x) => /投出了/.test(x)).length; log('  attempt', attempt, 'throws', throws, ok ? 'caught' : 'no capture');
    if (ok && (throws < 2 || attempt > 5)) { caughtName = ok.replace(/.*成功收容了\s*/, '').replace(/！.*/, ''); cut(); } else { drop(); segs.length = n0; }
    await quiet(700);
  }
  if (!caughtName) throw new Error('first capture failed');

  // 3 ── time skip #1
  keep('时间加速 ▶▶ #1'); await skipOn('三位守护首领被击败 · 伙伴们长大了'); await sleep(1600); cut();
  log('mid team:', await jump('mid')); await warmTeamAnd(['marea_2', 'pyra_2', 'volta_2']); await warm(['flame_1c'], ['flame_1b']);
  for (const a of ['volta_2', 'pyra_2', 'marea_2']) { await enter(a); await sleep(300); await quiet(500); }
  // 4 ── three planets, one scenery reaction each
  await enter('marea_2', 300, 470); await sleep(100); await skipOff(); await sleep(250);
  keep('澜海星 · 珊瑚浅滩'); await sleep(450); await prop('e0', 750); await tap(420, 524); await sleep(1100); cut();
  await enter('pyra_2', 560, 520); await plant({ sp: 'flame_1b', lv: 21, lum: true, x: 300, y: 530 });
  keep('炽岩星 · 熔岩河谷 · 辉光体'); await sleep(450); await prop('e4', 1800);        // the vent rumbles, then erupts
  await chip('稀有的辉光体出现了！', 2600); await glide(300, 505, 900);
  if (!(await engageWild())) throw new Error('luminous battle did not start');
  { const m = await fight((t, s) => (t === 0 ? { move: ['疾闪'] } : { bag: '极光胶囊' }), 9);
    lumCaught = m.find((x) => /成功收容了/.test(x)) || null; await sleep(900); cut(); await quiet(600); }
  await ev(() => { G.healAll(); const m = G.S.team[0]; m.exp = G.expFor(m.lv + 1) - 1; });
  // 5 ── 霆云星: battle → evolution
  await enter('volta_2', 560, 430); await plant({ sp: 'bolt_1b', lv: 27, x: 745, y: 495 });
  keep('霆云星 · 战斗 → 进化'); await sleep(450); await prop('e0', 900);
  if (!(await engageWild())) throw new Error('no battle on volta');
  { const m = await fight(() => ({ move: ['热浪', '灼爪'] })); evolvedTo = m.find((x) => /进化成了/.test(x)) || null; }
  await sleep(500); cut(); await quiet(800);

  // 6 ── time skip #2, then the guardian of 星渊
  keep('时间加速 ▶▶ #2'); await skipOn('六颗星球被点亮 · 最后的守护首领'); await sleep(1600); cut();
  log('late team:', await jump('late')); await warmTeamAnd(['nebula_1', 'nebula_3']); await warm(['star_4a']);
  await ev(() => { window.__give = G.giveYoung; G.giveYoung = () => 0; }); // the hand-over waits until the ship is on screen
  await enter('nebula_3', 420, 500); await quiet(1200); await enter('nebula_3', 420, 500);
  await ev(() => { const c = G.worldState().c; c.wild = c.wild.filter((w) => w.x < 330); });
  await skipOff(); await sleep(250);
  keep('诞生之环 · 守护首领'); await sleep(900);
  { const w = await world(); await tap(w.boss.x, w.boss.y - 50); }
  await until(async () => (await S()).dlg, 8000); await readDialog(1, 350); cut(); await clearDialogs();
  await until(async () => (await S()).scene === 'battle', 8000);
  keep('守护首领战 · 星渊主宰');
  { const best = { 银汉龙: ['超新星', '陨星冲击', '耀斑爆发', '星云吐息'], 曜炎狐: ['爆炎', '熔岩涌'], 雷穹鹿王: ['万钧雷霆', '雷暴云'], 沧汐龙王: ['海啸', '碎浪冲击'] }, used = {};
    const m = await fight((t, s) => { const k = Object.keys(best).find((n) => s.me.includes(n)); const i = used[k] = (used[k] || 0) + 1; return { move: k ? best[k].slice((i - 1) % best[k].length) : null }; }, 16, ['银汉龙', '雷穹鹿王', '沧汐龙王']);
    bossResult = m.some((x) => /成功击败了星球首领|认可/.test(x)) || (await ev(() => !!G.S.flags.boss_nebula)) ? 'win' : 'lose'; }
  await until(async () => (await S()).dlg, 6000); await readDialog(1, 700); cut(); await quiet(2500);

  // 7 ── the ship: the guardian's young is handed over
  await ev(() => { G.go('ship', { room: 'bridge' }); }); await quiet(3500);
  keep('萤火号 · 守护者的幼体'); await sleep(300);
  await ev(() => { G.healAll(); G.giveYoung = window.__give; });
  await until(() => ev(() => !!G.S.flags.young_nebula), 5000); await sleep(3000);
  young = await ev(() => G.S.team.concat(G.S.box).filter((m) => m.sp === 'star_4a').map((m) => 'Lv' + m.lv)[0] || null);
  await clickText('#ui .sf-hud-btns button', '队伍'); await sleep(900);
  { const c = page.locator('#ui .card', { hasText: '星冠幼虫' }).first(); await c.scrollIntoViewIfNeeded(); await c.hover(); await sleep(900); await c.locator('button', { hasText: '详情' }).click(); await sleep(2300); } cut();
  await settleModals();

  // 8 ── codex → star map → the last planet
  await clickText('#ui .sf-hud-btns button', '图鉴'); await sleep(1500);
  await ev(async () => { const g = document.querySelector('#ui .sf-cxgrid'); for (let p = g; p && p.id !== 'ui'; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 20) { for (let y = 0; y < p.scrollHeight; y += 200) { p.scrollTop = y; await new Promise((r) => setTimeout(r, 160)); } p.scrollTop = 0; } }); await sleep(600);
  keep('星灵图鉴'); await sleep(700);
  { const gb = await page.locator('#ui .sf-cxgrid').first().boundingBox(); await page.mouse.move(gb.x + gb.width / 2, 340); }
  for (let i = 0; i < 26; i++) { await page.mouse.wheel(0, 52); await sleep(110); }
  await sleep(500); cut(); await settleModals();
  keep('星图 · 七星点亮');
  for (let i = 0; i < 6 && (await S()).scene !== 'starmap'; i++) { await tap(480, 400); await until(async () => (await S()).scene === 'starmap', 4000); }
  await chip('七颗星球，全部点亮', 2200); await sleep(1900);
  await tap(872, 180); await sleep(700); await clickText('#ui button', '出发'); await until(async () => (await S()).scene === 'world', 6000); await sleep(1300); cut();
  // final shot: the whole team lined up in front of the guardian's ring
  await quiet(600); await enter('nebula_3', 480, 560);
  await ev(() => { const st = G.worldState(), t = G.S.team, w = st.c.wild; st.c.pending = []; st.c.rare = { at: Infinity }; st.banner = 99;
    const xs = [150, 270, 390, 510, 600, 850], ys = [500, 540, 510, 530, 500, 540];
    t.forEach((m, i) => { if (!w[i]) w.push(Object.assign({}, w[0])); Object.assign(w[i], { id: 9000 + i, sp: m.sp, lv: m.lv, x: xs[i], y: ys[i], tx: xs[i], ty: ys[i], z: { x: xs[i], y: ys[i], rx: 8, ry: 3 }, alt: 0, swim: false, lum: false, rare: false, exp: 0, wait: 60, dir: i < 3 ? 1 : -1 }); }); w.length = t.length; });
  keep('最终队伍 · 片尾'); await sleep(1600);
  await ev(() => { const e = document.getElementById('demo-end'); e.querySelector('.s').textContent = '下一段旅程，由你出发'; e.classList.add('on'); }); await sleep(2800); cut();
} catch (e) {
  log('ERROR', e.stack || e); cut();
  await page.screenshot({ path: path.join(OUT, 'error.png') }).catch(() => {});
  process.exitCode = 1;
} finally {
  const vid = page.video();
  await ctx.close(); await browser.close(); srv.close();
  const src = await vid.path(); fs.copyFileSync(src, RAW); fs.rmSync(vdir, { recursive: true, force: true });
  fs.writeFileSync(SEGS, JSON.stringify({ caughtName, lumCaught, evolvedTo, bossResult, young, errs, segs }, null, 1));
  log({ caughtName, lumCaught, evolvedTo, bossResult, young }, 'segments', segs.length, 'errors:', errs.join(' || ') || 'none');
}
cutVideo();
