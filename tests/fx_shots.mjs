// Pictures of the battle move effects: node tests/fx_shots.mjs [sheet|foe|real] [moveId...]
//   real   plays real turns through the menu and screenshots the page mid-effect  → tests/shots/fx/<move>.png
//   foe    like sheet, but the wild creature on the right uses the move → sheet_foe_<n>.png
//   sheet  fires every move (or the given ones) from the battle scene, three moments each → tests/shots/fx/sheet_<n>.png
// FX_OUT selects a subdirectory of tests/shots. FX_HITS=1 adds a damage event to sheet captures.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), require = createRequire(import.meta.url);
const pw = require(path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'));
let chrome; const base = path.join(os.homedir(), '.cache/ms-playwright');
const walk = (d, n) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory() && n < 4) walk(p, n + 1); else if (/^(headless_shell|chrome|chrome-headless-shell)$/.test(f)) chrome = chrome || p; } };
for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) walk(path.join(base, d), 0);
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(root, u), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(d); } }); });
await new Promise((r) => srv.listen(0, r));
const b = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const OUT = path.join(here, 'shots', process.env.FX_OUT || 'fx'); fs.mkdirSync(OUT, { recursive: true });
const errs = [], args = process.argv.slice(2), foe = args[0] === 'foe', mode = foe || args[0] === 'sheet' ? 'sheet' : 'real', want = args.slice(/^(sheet|real|foe)$/.test(args[0]) ? 1 : 0);
// a creature of the move's element fights; freeze(k) stops the scene clock at the moment the effect reaches time t
async function battle(sp, foe, moves, backdrop) {
  const page = await b.newPage({ viewport: { width: 960, height: 600 } });
  page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' && !/404|ERR_/.test(m.text())) errs.push(m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await page.goto(`http://localhost:${srv.address().port}/`); await page.waitForTimeout(400);
  await page.evaluate(({ sp, foe, moves, backdrop }) => {
    G.S.started = true; G.S.flags.ship_intro = 1; G.go('ship', { room: 'bridge' }); G.S.team.length = 0;
    const make = G.MoveFx.make; window.__cap = null;
    G.MoveFx.make = (...a) => { const fx = make(...a), draw = fx.draw, c = window.__cap; if (c && c.id === a[0]) fx.draw = (x, t, pose) => { draw(x, t, pose); while (c.at.length && t >= c.at[0] * (c.abs ? 1 : fx.end)) { c.at.shift(); c.out.push(Promise.resolve().then(() => G.canvas.toDataURL('image/jpeg', 0.85))); } }; return fx; };
    const dc = G.drawCreature; window.__clips = {}; G.drawCreature = (c, id, x, y, s, o) => { if (o && o.clip) { const r = window.__clips[o.clip] = window.__clips[o.clip] || [1, 0]; r[0] = Math.min(r[0], o.clipP); r[1] = Math.max(r[1], o.clipP); } else window.__clips.none = 1; return dc(c, id, x, y, s, o); };
    const create = G.Battle.create; G.Battle.create = (o) => (window.__b = create(o));
    const mk = (s, lv, mv) => { const m = G.makeMon(s, lv); if (mv) m.moves = mv.map((id) => ({ id, pp: 40 })); return m; };
    G.addMon(mk(sp, 40, moves)); G.addMon(mk('rock_1a', 40)); G.startBattle({ kind: 'wild', foes: [mk(foe, 60, ['c_harden'])], canCatch: false, canRun: false, backdrop });
  }, { sp, foe, moves, backdrop: { theme: backdrop, variant: 0 } });
  return page;
}
async function menu(page) { for (let i = 0; i < 400; i++) { if (await page.locator('.bt-menu button', { hasText: '技能' }).count()) return; await page.mouse.click(480, 520); await page.waitForTimeout(40); } throw new Error('no menu'); }
const SP = { moss: 'moss_2a', tide: 'tide_2a', flame: 'flame_2a', bolt: 'bolt_2a', rock: 'rock_2a', gale: 'gale_2a', star: 'star_2a', plain: 'moss_1a', frost: 'frost_1b', brawl: 'brawl_1b', shade: 'shade_1b', gear: 'gear_1b', venom: 'venom_1b', chime: 'chime_1b' }, BG = { moss: 'forest', tide: 'ocean', flame: 'volcano', bolt: 'storm', rock: 'canyon', gale: 'sky', star: 'nebula', plain: 'canyon', frost: 'ice', brawl: 'arena', shade: 'dusk', gear: 'wreck', venom: 'swamp', chime: 'dune' };
{
  const page = await battle('moss_2a', 'rock_1a', ['c_tackle']);
  const all = await page.evaluate(() => ({ mv: Object.values(G.MOVES).map((m) => ({ id: m.id, el: m.el, cat: m.cat, name: m.name })), sp: Object.keys(G.SPECIES) }));
  for (const el in SP) if (!all.sp.includes(SP[el])) SP[el] = all.sp.find((s) => s.startsWith(el + '_')) || 'moss_1a';
  await page.close();
  const list = want.length ? all.mv.filter((m) => want.includes(m.id)) : mode === 'sheet' ? all.mv : all.mv.filter((m) => ['c_scratch', 'plain_chorus', 'moss_vine', 'moss_bloom', 'moss_shell', 'tide_tsunami', 'tide_bubble', 'tide_cure', 'flame_fang', 'flame_burst', 'flame_haze', 'bolt_wrath', 'bolt_magnet', 'rock_boulder', 'rock_prism', 'gale_cyclone', 'gale_slash', 'star_nova', 'star_orbit', 'star_warp'].includes(m.id));
  const shots = [];
  for (const el of Object.keys(SP)) {
    const L = list.filter((m) => m.el === el); if (!L.length) continue;
    if (mode === 'real') for (let i = 0; i < L.length; i += 4) {
      const four = L.slice(i, i + 4), pg = await battle(SP[el], 'rock_1a', four.map((m) => m.id), BG[el]);
      for (const m of four) {
        await menu(pg); await pg.locator('.bt-menu button', { hasText: '技能' }).first().click(); await pg.waitForTimeout(250);
        // stop the animation loop at the wanted moment so that the page screenshot (with the DOM plates) is exact
        await pg.evaluate((id) => { const make = G.MoveFx.make; G.MoveFx.make = (...a) => { const fx = make(...a), draw = fx.draw; if (a[0] !== id || window.__held) return fx; let held = 0; const stop = fx.hit + Math.min(0.12, (fx.end - fx.hit) * 0.4) - (a[2] === 'stat' ? 0.05 : 0); fx.draw = (x, t, pose) => { draw(x, t, pose); if (t >= stop && !held) { held = window.__held = 1; const raf = window.requestAnimationFrame; window.requestAnimationFrame = (f) => { window.__go = () => { window.requestAnimationFrame = raf; raf(f); }; return 0; }; } }; return fx; }; }, m.id);
        await pg.locator('.bt-menu .bt-mv', { hasText: m.name }).first().click();
        for (let k = 0; k < 200 && !(await pg.evaluate(() => !!window.__go)); k++) { if (k % 12 === 11) await pg.mouse.click(480, 520); await pg.waitForTimeout(30); }
        await pg.screenshot({ path: path.join(OUT, m.id + '.png') }); console.log('real', m.id, m.name);
        await pg.evaluate(() => { const g = window.__go; window.__go = null; if (g) g(); window.__held = 0; });
      }
      console.log('clips', el, await pg.evaluate(() => JSON.stringify(window.__clips))); await pg.close();
    }
    else {
      const pg = await battle(SP[el], 'rock_1a', ['c_tackle'], BG[el]); await menu(pg);
      for (const m of L) {
        await menu(pg);
        await pg.evaluate(({ m, side, hits }) => {
          const c = (window.__cap = { id: m.id, at: [], out: [], abs: 1 });
          const fx = G.MoveFx.make(m.id, m.el, m.cat, { x: 250, y: 430, size: 150 }, { x: 700, y: 300, size: 130 });
          c.at = hits ? [fx.hit, fx.hit + 0.1, fx.hit + Math.min(0.3, (fx.end - fx.hit) * 0.85)] : [fx.lead + (fx.hit - fx.lead) * 0.6, fx.hit + 0.06, fx.hit + (fx.end - fx.hit) * 0.5];
          const events = [{ t: 'use', side, move: m.id, el: m.el, cat: m.cat }];
          if (hits && m.cat !== 'stat') events.push({ t: 'hit', side: side === 'p' ? 'f' : 'p', el: m.el, cat: m.cat, hp: 92, max: 100, amt: 8, mult: 1 });
          window.__b.act = window.__b.turn = () => events;
        }, { m, side: foe ? 'f' : 'p', hits: !!process.env.FX_HITS });
        await pg.locator('.bt-menu button', { hasText: '技能' }).first().click(); await pg.waitForTimeout(250); await pg.locator('.bt-menu .bt-mv').first().click();
        let out = []; for (let k = 0; k < 120; k++) { await pg.waitForTimeout(50); if ((await pg.evaluate(() => window.__cap.out.length)) === 3) break; }
        out = await pg.evaluate(() => Promise.all(window.__cap.out)); if (out.length < 3) errs.push(m.id + ' captured ' + out.length); shots.push({ m, out });
      }
      await pg.close();
    }
  }
  if (mode === 'sheet') {
    const per = 12, pg = await b.newPage({ viewport: { width: 1920, height: 1230 } });
    for (let i = 0; i < shots.length; i += per) {
      await pg.setContent('<body style="margin:0;background:#111;color:#fff;font:15px sans-serif;display:grid;grid-template-columns:1fr 1fr;gap:4px">' + shots.slice(i, i + per).map((s) => `<div>${s.m.id} ${s.m.cat}<div style="display:flex;gap:2px">${s.out.map((u) => `<img src="${u}" style="width:316px">`).join('')}</div></div>`).join(''));
      await pg.waitForTimeout(150); await pg.screenshot({ path: path.join(OUT, `sheet_${foe ? 'foe_' : ''}${i / per}.png`), fullPage: true });
    }
    console.log('sheets', Math.ceil(shots.length / per), 'moves', shots.length);
  }
}
console.log('ERRS', JSON.stringify(errs)); await b.close(); srv.close();
