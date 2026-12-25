import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), require = createRequire(import.meta.url);
const pw = require(path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'));
let chrome; const base = path.join(os.homedir(), '.cache/ms-playwright');
const walk = (d, n) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory() && n < 4) walk(p, n + 1); else if (/^(headless_shell|chrome|chrome-headless-shell)$/.test(f)) chrome = chrome || p; } };
for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) walk(path.join(base, d), 0);
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
export const SHOTS = path.join(here, 'shots/play_ui'); fs.mkdirSync(SHOTS, { recursive: true });
export async function launch() {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(root, u), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': MIME[path.extname(u)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d); } }); });
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 960, height: 600 } });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push('PAGEERR ' + (e.stack||e))); page.on('console', (m) => { if (m.type() === 'error' && !/404|ERR_|Failed to load/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  const url = `http://localhost:${srv.address().port}/`;
  const T = {
    page, errs, url, b, srv,
    async boot(init) { await page.goto(url); await page.waitForTimeout(500); if (init) await page.evaluate(init); await page.waitForTimeout(300); },
    async reload() { await page.reload(); await page.waitForTimeout(600); },
    ev: (f, a) => page.evaluate(f, a),
    shot: async (n) => { await page.screenshot({ path: path.join(SHOTS, n + '.png') }); },
    // text of topmost modal (or whole #ui)
    async txt() { return page.evaluate(() => { const m = [...document.querySelectorAll('#ui .ui-back')].pop(); return (m || document.getElementById('ui')).innerText; }); },
    async modals() { return page.evaluate(() => document.querySelectorAll('#ui .ui-back').length); },
    // real mouse click on the visible element (smallest) whose own text matches
    async click(text, opt = {}) {
      const pos = await page.evaluate(({ text, opt }) => {
        const root = document.getElementById('ui'); const backs = root.querySelectorAll('.ui-back'); const scope = opt.any ? root : (backs.length ? backs[backs.length - 1] : root);
        const els = [...scope.querySelectorAll('button, .btn, .tab, .card, [onclick], input[type=checkbox], label, .chip, canvas, div, span')].filter((e) => {
          const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return false;
          const t = (e.innerText || e.value || e.title || e.getAttribute('aria-label') || '').trim(); return opt.exact ? t === text : t.includes(text);
        });
        // prefer buttons, then smallest area
        els.sort((a, b) => { const pa = /BUTTON|A/.test(a.tagName) || a.classList.contains('btn') || a.classList.contains('tab') ? 0 : 1, pb = /BUTTON|A/.test(b.tagName) || b.classList.contains('btn') || b.classList.contains('tab') ? 0 : 1; if (pa !== pb) return pa - pb; const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return ra.width * ra.height - rb.width * rb.height; });
        const e = els[opt.nth || 0]; if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2, dis: e.disabled || e.classList.contains('disabled') };
      }, { text, opt });
      if (!pos) { T.log(`  !! click: no element "${text}"`); return false; }
      await page.mouse.click(pos.x, pos.y); await page.waitForTimeout(opt.wait ?? 250); return pos.dis ? 'disabled' : true;
    },
    // click button `btn` inside the smallest container (in topmost modal) that contains `rowText` and that button
    async rowBtn(rowText, btn = '使用', w = 350) {
      const p = await page.evaluate(({ rowText, btn }) => { const bk = document.querySelectorAll('#ui .ui-back'); const sc = bk.length ? bk[bk.length - 1] : document.getElementById('ui');
        const cands = [...sc.querySelectorAll('*')].filter((e) => e.innerText && e.innerText.includes(rowText) && [...e.querySelectorAll('button')].some((b) => b.innerText.trim() === btn)); cands.sort((a, b) => a.innerText.length - b.innerText.length);
        const row = cands[0]; if (!row) return null; const b = [...row.querySelectorAll('button')].find((b) => b.innerText.trim() === btn); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, dis: b.disabled }; }, { rowText, btn });
      if (!p) { T.log(`  !! rowBtn: none "${rowText}"/${btn}`); return false; } await page.mouse.click(p.x, p.y); await page.waitForTimeout(w); return p.dis ? 'disabled' : true; },
    async clickXY(x, y, w = 250) { await page.mouse.click(x, y); await page.waitForTimeout(w); },
    async esc() { await page.keyboard.press('Escape'); await page.waitForTimeout(200); },
    // layout audit of everything inside #ui
    async audit(tag) {
      const r = await page.evaluate(() => {
        const out = []; const root = document.getElementById('ui'); const RB = root.getBoundingClientRect();
        const desc = (e) => (e.className && e.className.baseVal === undefined ? '.' + String(e.className).split(' ').join('.') : e.tagName) + ' "' + (e.innerText || '').trim().slice(0, 24).replace(/\n/g, '/') + '"';
        for (const e of root.querySelectorAll('*')) {
          const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
          if (e.closest('.toast') || e.closest('.scroll') || e.closest('.sf-scroll')) continue; { let a = e.parentElement, sc = false; while (a && a !== root) { const o = getComputedStyle(a).overflowY; if (o === 'auto' || o === 'scroll') { sc = true; break; } a = a.parentElement; } if (sc) continue; }
          const txt = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
          if (txt && (cs.overflow !== 'visible' || cs.textOverflow === 'ellipsis') && (e.scrollWidth > e.clientWidth + 2) && cs.overflowX !== 'auto' && cs.overflowX !== 'scroll') out.push('CLIPX ' + desc(e) + ` sw${e.scrollWidth}>cw${e.clientWidth}`);
          if (txt && cs.overflowY === 'hidden' && e.scrollHeight > e.clientHeight + 3) out.push('CLIPY ' + desc(e) + ` sh${e.scrollHeight}>ch${e.clientHeight}`);
          if (txt && (r.right > RB.right + 1 || r.left < RB.left - 1 || r.bottom > RB.bottom + 1 || r.top < RB.top - 1)) out.push('OFFSCREEN ' + desc(e));
          if (/BUTTON/.test(e.tagName) && !e.closest('.ui-dialog-wrap') && (r.height < 22 || r.width < 22) && (e.innerText || '').trim()) out.push(`TINY ${r.width | 0}x${r.height | 0} ` + desc(e));
          if (txt && parseFloat(cs.fontSize) < 10.5 && (e.innerText || '').trim()) out.push(`SMALLFONT ${cs.fontSize} ` + desc(e));
        }
        // modals content beyond its panel
        for (const p of root.querySelectorAll('.ui-back > *')) { const pr = p.getBoundingClientRect(); for (const e of p.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (r.width > 1 && (e.innerText || '').trim() && getComputedStyle(e).position !== 'absolute' && (r.right > pr.right + 2 || r.bottom > pr.bottom + 2) && !e.closest('.scroll') && getComputedStyle(p).overflow === 'visible') out.push('OUTSIDEPANEL ' + desc(e)); } }
        return [...new Set(out)].slice(0, 12);
      });
      if (r.length) T.log(`  [audit ${tag}] ` + r.join(' | ')); return r;
    },
    log(...a) { console.log(...a); },
    async state() { return page.evaluate(() => JSON.stringify({ coins: G.S.coins, bag: G.S.bag, team: G.S.team.map((m) => [m.uid, m.sp, m.lv, m.nick, m.hp]), box: G.S.box.map((m) => [m.uid, m.sp, m.lv, m.nick]) })); },
    async close() { await b.close(); srv.close(); },
  };
  return T;
}
export const PREP = () => {
  const S = G.S; S.started = true; S.flags.ship_intro = 1; S.name = '测试员'; S.coins = 5000;
  const mk = (sp, lv, hpf) => { const m = G.makeMon(sp, lv); if (hpf != null) m.hp = Math.max(0, Math.floor(G.statsOf(m).hp * hpf)); return m; };
  S.team = [mk('moss_1a', 14), mk('flame_2a', 22, 0.4), mk('tide_1b', 20), mk('bolt_1a', 8, 0), mk('rock_2a', 18), mk('gale_3a', 31)];
  S.box = [mk('star_1a', 5), mk('moss_1b', 17), mk('tide_3a', 29), mk('flame_1c', 40), mk('bolt_4x', 50)];
  S.team.concat(S.box).forEach((m) => { S.seen[m.sp] = 1; S.caught[m.sp] = 1; });
  ['moss_2c', 'tide_2b', 'rock_1c', 'gale_1a', 'star_2c'].forEach((s) => { S.seen[s] = 1; });
  S.bag = { capsule: 5, capsule2: 3, capsule3: 1, potion: 4, potion2: 3, potion3: 2, cure: 3, revive: 2, remint: 2, notes: 3, reset: 2, battery: 2, ore_moss: 4, ore_tide: 3, ore_star: 2 };
  G.go('ship', { room: 'bridge' }); G.hud.show && G.hud.show();
};
export async function inv(T, tag) {
  const r = await T.ev(() => { const S = G.S, p = [], all = S.team.concat(S.box), u = {}; all.forEach((m) => { u[m.uid] = (u[m.uid] || 0) + 1; if (!(m.hp >= 0) || m.hp > G.statsOf(m).hp) p.push('hp?' + m.uid + ':' + m.hp); if (m.moves.length > 4 || !m.moves.length) p.push('moves?' + m.uid); });
    for (const k in u) if (u[k] > 1) p.push('DUP uid ' + k);
    if (S.team.length > 6) p.push('team>6'); if (!(S.coins >= 0) || !Number.isInteger(S.coins)) p.push('coins=' + S.coins);
    for (const k in S.bag) if (!(S.bag[k] > 0) || !G.ITEMS[k]) p.push('bag ' + k + '=' + S.bag[k]);
    return { p, n: all.length, coins: S.coins }; });
  console.log(`  [inv ${tag}] mons=${r.n} coins=${r.coins} ` + (r.p.length ? 'PROBLEMS ' + r.p.join(',') : 'ok')); return r;
}
export async function gotoRoom(T, nav, hx, hy, wait = 2500) { // real clicks: nav button then hotspot marker
  await T.click(nav, { any: true, wait: 600 }); if (hx) { await T.clickXY(hx, hy - 60, wait); }
}
// drive a battle with real clicks until the scene leaves 'battle'
export async function fightOut(T, max = 120, tag = 'b') {
  for (let i = 0; i < max; i++) {
    const sc = await T.ev(() => G.sceneName); if (sc !== 'battle') return i;
    const labels = await T.ev(() => [...document.querySelectorAll('#ui button')].filter((b) => b.offsetWidth && b.getBoundingClientRect().y > 100).map((b) => b.innerText.trim().replace(/\n/g, '/')));
    if (i === 3) await T.shot(tag + '_menu');
    if (labels.includes("不学")) { await T.click("不学", { wait: 500 }); continue; }   // the "learn a new move" question
    const mv = labels.find((l) => /PP/.test(l));
    if (mv) { await T.click(mv.split('/')[0], { wait: 600 }); continue; }
    if (labels.includes('技能')) { await T.click('技能', { exact: true, wait: 300 }); continue; }
    if (labels.some((l) => /继续|确定|离开|领取|返回|下一/.test(l))) { const l = labels.find((l) => /继续|确定|离开|领取|返回|下一/.test(l)); await T.click(l, { wait: 500 }); continue; }
    await T.clickXY(480, 520, 400); // advance dialog
  }
  return -1;
}
