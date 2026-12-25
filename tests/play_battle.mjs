// Playtest driver for battle: node tests/play_battle.mjs [scenario...]
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), require = createRequire(import.meta.url);
const pw = require(path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'));
let chrome; const base = path.join(os.homedir(), '.cache/ms-playwright');
const walk = (d, n) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory() && n < 4) walk(p, n + 1); else if (/^(headless_shell|chrome|chrome-headless-shell)$/.test(f)) chrome = chrome || p; } };
for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) walk(path.join(base, d), 0);
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(root, u), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(d); } }); });
await new Promise((r) => srv.listen(0, r));
const b = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const OUT = path.join(here, 'shots', 'play_battle'); fs.mkdirSync(OUT, { recursive: true });
const errs = [];
async function fresh(setup) {
  const page = await b.newPage({ viewport: { width: 960, height: 600 } });
  page.on('pageerror', (e) => errs.push(new Date().toISOString().slice(11, 19) + ' ' + String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/404|ERR_/.test(m.text())) errs.push(m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await page.goto(`http://localhost:${srv.address().port}/`); await page.waitForTimeout(500);
  await page.evaluate(() => { G.S.started = true; G.S.flags.ship_intro = 1; G.go('ship', { room: 'bridge' }); });
  await page.evaluate(setup); await page.waitForTimeout(200);
  await page.evaluate(() => { window.__log = []; new MutationObserver(() => { const t = document.querySelector('.bt-msg span'); if (t && t.textContent && window.__log[window.__log.length - 1] !== t.textContent) window.__log.push(t.textContent); }).observe(document.body, { subtree: true, childList: true, characterData: true }); });
  return page;
}
const shot = (page, n) => page.screenshot({ path: path.join(OUT, n + '.png') });
const scene = (page) => page.evaluate(() => G.sceneName);
const menuBtns = (page) => page.evaluate(() => [...document.querySelectorAll('.bt-menu button')].map((e) => e.textContent.replace(/\s+/g, ' ') + (e.disabled ? '(dis)' : '')));
async function waitMenu(page, ms = 20000) { // advance messages by real clicks until a menu / forced switch appears or battle over
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if ((await scene(page)) !== 'battle') return 'end';
    const st = await page.evaluate(() => ({ m: document.querySelectorAll('.bt-menu button').length, p: document.querySelector('.bt-pop') && document.querySelector('.bt-pop').style.display !== 'none' }));
    if (st.m || st.p) return 'menu';
    const no = page.locator('#ui button', { hasText: '不学' }); if (await no.count()) { await no.first().click(); await page.waitForTimeout(300); continue; } // the question about a new move
    await page.mouse.click(480, 520); await page.waitForTimeout(120);
  }
  return 'timeout';
}
const clickBtn = async (page, text) => { const l = page.locator('.bt-menu button', { hasText: text }).first(); await l.click({ timeout: 3000 }); await page.waitForTimeout(250); }; // a list that has just opened takes no clicks in its first moment
const log = async (page) => page.evaluate(() => window.__log.splice(0));
const txt = (page) => page.evaluate(() => document.querySelector('.bt-bottom') ? document.querySelector('.bt-bottom').innerText : '');
const plates = (page) => page.evaluate(() => [...document.querySelectorAll('.bt-pl, [class*=bt-pl]')].filter((e) => e.className.split(' ').some((c) => /^bt-pl/.test(c)) && e.querySelector('.bt-bar')).map((e) => e.innerText.replace(/\s+/g, ' ')).slice(0, 4));

// generic: play a whole battle choosing via fn(page)->action string; returns log
async function playOut(page, choose, maxTurns = 60, tag = '') {
  const L = []; let turns = 0;
  for (; turns < maxTurns; turns++) {
    const w = await waitMenu(page, 20000);
    L.push(...(await log(page)));
    if (w !== 'menu') { L.push('<<' + w + '>>'); break; }
    const forced = await page.evaluate(() => { const p = document.querySelector('.bt-pop'); return p && p.style.display !== 'none' && !document.querySelector('.bt-menu button'); });
    if (forced) { await page.locator('.bt-pop .bt-row:not(.dis)').first().click(); continue; }
    await choose(page, turns);
  }
  L.push(...(await log(page)));
  return { L, turns, scene: await scene(page) };
}
const useMove = async (page, i) => { await clickBtn(page, '技能'); const l = page.locator('.bt-menu .bt-mv:not([disabled])'); await l.nth(Math.min(i, (await l.count()) - 1)).click(); };
const compact = (L) => L.filter((x, i) => !(L[i + 1] && L[i + 1].startsWith(x) && L[i + 1].length > x.length)); // drop typing prefixes
const R = {}; // results
const scen = {};
const GIVE = 'G.S.team.length=0;G.S.bag={capsule:5,capsule2:2,capsule3:1,potion:3,potion2:2,potion3:1,cure:2,revive:2,battery:2};';

scen.menus = async () => {
  const page = await fresh(GIVE + "G.addMon(G.makeMon('moss_1a',14));G.addMon(G.makeMon('flame_2a',12));G.addMon(G.makeMon('tide_1a',10));G.startBattle({kind:'wild',foes:[G.makeMon('bolt_1a',12)],canCatch:true,canRun:true});");
  const o = []; o.push(await waitMenu(page)); o.push(await menuBtns(page)); await shot(page, 'menu_main');
  await clickBtn(page, '技能'); await page.waitForTimeout(300); o.push(await menuBtns(page)); await shot(page, 'menu_moves');
  await clickBtn(page, '返回'); await page.waitForTimeout(200); o.push('afterBack:' + (await menuBtns(page)));
  await clickBtn(page, '技能'); await page.keyboard.press('Escape'); await page.waitForTimeout(200); o.push('esc:' + (await menuBtns(page)));
  await clickBtn(page, '星灵'); await page.waitForTimeout(300); await shot(page, 'menu_switch'); o.push('sw:' + (await page.evaluate(() => document.querySelector('.bt-pop').innerText.replace(/\s+/g, ' '))));
  await page.locator('.bt-pop button', { hasText: '返回' }).click(); await page.waitForTimeout(200); o.push('afterSw:' + (await menuBtns(page)));
  await clickBtn(page, '背包'); await page.waitForTimeout(300); await shot(page, 'menu_bag'); o.push('bag:' + (await page.evaluate(() => document.querySelector('.bt-pop').innerText.replace(/\s+/g, ' '))));
  await page.locator('.bt-row', { hasText: '修复喷雾' }).first().click().catch((e) => o.push('potion row click fail'));
  await page.waitForTimeout(300); await shot(page, 'menu_target'); o.push('tgt:' + (await page.evaluate(() => document.querySelector('.bt-pop').innerText.replace(/\s+/g, ' '))));
  await page.keyboard.press('Escape'); await page.waitForTimeout(200); o.push('escTarget:' + (await page.evaluate(() => document.querySelector('.bt-pop').innerText.slice(0, 20))));
  await page.keyboard.press('Escape'); await page.waitForTimeout(200); o.push('esc2:' + (await menuBtns(page)));
  await clickBtn(page, '逃跑'); await clickBtn(page, '确定逃跑'); o.push(await waitMenu(page)); o.push(await log(page)); o.push('scene:' + await scene(page));
  await page.close(); return o;
};

const MK = "const MK=(sp,lv,mv,o)=>{const m=G.makeMon(sp,lv);if(mv)m.moves=mv.map(id=>({id,pp:G.MOVES[id].pp}));Object.assign(m,o||{});return m;};";
const WILD = (foes, extra) => `G.startBattle(Object.assign({kind:'wild',foes:${foes},canCatch:true,canRun:true},${extra || '{}'}));`;
async function say(page, n) { return compact(n); }
const mv = (name) => async (page) => { await clickBtn(page, '技能'); await page.locator('.bt-menu .bt-mv', { hasText: name }).first().click(); };

scen.statusP2F = async () => { // player inflicts statuses on foe
  const page = await fresh(GIVE + MK + "G.addMon(MK('moss_1a',40,['moss_poisonpowder','flame_ignite','bolt_static','moss_spore']));" + WILD("[MK('rock_1a',40,['c_tackle'],{})]", "{canRun:false}"));
  const out = []; let shots = 0;
  for (const m of ['毒雾', '点燃', '静电', '催眠']) {
    const w = await waitMenu(page); if (w !== 'menu') { out.push('end early ' + m); break; }
    await mv(m)(page); await page.waitForTimeout(1500); await shot(page, 'status_foe_' + m); 
    out.push('--' + m); const w2 = await waitMenu(page); out.push(...compact(await log(page)).filter((x) => x.length > 3 && !/要怎么做/.test(x)));
  }
  out.push(await page.evaluate(() => document.querySelector('.bt-pl-top') ? [...document.querySelectorAll('.bt-pl-top')].map((e) => e.innerText.replace(/\s+/g, ' ')).join(' | ') : ''));
  // keep playing 6 turns with tackle-ish to see status ticks
  const r = await playOut(page, async (pg) => { await useMove(pg, 0); }, 8);
  out.push('...', ...compact(r.L).filter((x) => /灼|毒|麻|睡|醒|无法|受到/.test(x)).slice(0, 14));
  await page.close(); return out;
};
scen.statusF2P = async () => { // foe inflicts statuses on player
  const page = await fresh(GIVE + MK + "G.addMon(MK('rock_1a',40,['c_tackle','c_tackle','c_tackle','c_tackle']));G.addMon(MK('moss_1a',30));G.S.team[0].hp=9999;" + WILD("[MK('moss_2a',20,['moss_poisonpowder','flame_ignite','bolt_static','moss_spore'])]", "{canCatch:false}"));
  const out = []; 
  for (let i = 0; i < 7; i++) {
    const w = await waitMenu(page); out.push(...compact(await log(page)).filter((x) => x.length > 3 && !/要怎么做/.test(x)));
    if (w !== 'menu') break;
    if (i === 3) await shot(page, 'status_player');
    await clickBtn(page, '技能'); await page.locator('.bt-menu .bt-mv').first().click();
  }
  await page.close(); return out;
};
scen.movefx = async () => {
  const page = await fresh(GIVE + MK + "G.addMon(MK('bolt_1a',30,['bolt_chain','moss_absorb','bolt_hammer','bolt_dash']));G.addMon(MK('moss_1a',30));" + WILD("[MK('rock_1a',22,['moss_stomp'],{defMul:30,atkMul:0.05})]", "{canRun:false,canCatch:false}"));
  const out = [];
  for (const m of ['连环闪', '汲取', '轰雷锤', '雷驰', '连环闪', '雷驰']) {
    const w = await waitMenu(page); if (w !== 'menu') { out.push('END'); break; }
    out.push(...compact(await log(page)).filter((x) => x.length > 3 && !/要怎么做/.test(x)).slice(-6));
    out.push('HP>' + await page.evaluate(() => [...document.querySelectorAll('.bt-hprow, .bt-pl')].map((e) => e.innerText.replace(/\s+/g, ' ')).join('|').slice(0, 120)));
    await mv(m)(page); out.push('--' + m); if (m === '连环闪') { await page.waitForTimeout(1300); await shot(page, 'multi_mid'); }
  }
  await page.close(); return out;
};
scen.pp0 = async () => {
  const page = await fresh(GIVE + MK + "G.addMon(MK('moss_1a',50,['moss_absorb','c_tackle'])); G.S.team[0].moves.forEach(m=>m.pp=1);" + WILD("[MK('rock_1a',50,['c_rest'])]", "{canRun:false,canCatch:false}"));
  const out = [];
  for (let i = 0; i < 4; i++) {
    const w = await waitMenu(page); if (w !== 'menu') { out.push('END'); break; }
    out.push(...compact(await log(page)).filter((x) => x.length > 3).slice(-5));
    await clickBtn(page, '技能'); await page.waitForTimeout(250); out.push(await menuBtns(page)); if (i === 2) await shot(page, 'pp0_menu');
    const l = page.locator('.bt-menu .bt-mv:not([disabled])'); await l.first().click();
  }
  await page.close(); return out;
};
scen.wipe = async () => {
  const page = await fresh(GIVE + MK + "G.addMon(MK('moss_1a',5));G.addMon(MK('flame_2a',5));G.S.coins=500;G.startBattle({kind:'trainer',name:'测试训练师',foes:[MK('rock_1a',40,['c_tackle']),MK('rock_1a',40)],canRun:false});");
  const r = await playOut(page, async (pg) => { await useMove(pg, 0); }, 20);
  const out = [...compact(r.L).filter((x) => x.length > 3 && !/要怎么做|选择要/.test(x)), 'scene:' + r.scene, await page.evaluate(() => JSON.stringify(G.S.team.map((m) => m.hp)) + ' coins' + G.S.coins)];
  await page.waitForTimeout(500); await shot(page, 'wipe_after'); await page.close(); return out;
};
scen.switch = async () => {
  const page = await fresh(GIVE + MK + "G.addMon(MK('moss_1a',20));G.addMon(MK('flame_2a',20));G.addMon(MK('tide_1a',20,null,{hp:0}));" + WILD("[MK('rock_1a',20,['c_tackle'])]", "{canRun:false}"));
  const out = []; await waitMenu(page);
  await clickBtn(page, '星灵'); out.push('rows:' + await page.locator('.bt-pop .bt-row').count(), 'dis:' + await page.locator('.bt-pop .bt-row.dis').count());
  await page.locator('.bt-pop .bt-row.dis').first().click({ force: true }); await page.waitForTimeout(200); out.push('afterDisClick pop visible:' + await page.evaluate(() => document.querySelector('.bt-pop').style.display));
  await page.locator('.bt-pop .bt-row:not(.dis)').nth(0).click(); // flame
  await waitMenu(page); out.push(...compact(await log(page)).filter((x) => x.length > 3));
  // make active faint -> forced switch
  await page.evaluate(() => { G.S.team[1].hp = 1; });
  for (let i = 0; i < 6; i++) { const w = await waitMenu(page); if (w !== 'menu') break; const forced = await page.evaluate(() => !document.querySelector('.bt-menu button')); if (forced) { await shot(page, 'forced_switch'); out.push('FORCED:' + await page.evaluate(() => document.querySelector('.bt-bottom').innerText.replace(/\s+/g, ' ') + ' / ' + document.querySelector('.bt-pop').innerText.replace(/\s+/g, ' '))); await page.keyboard.press('Escape'); await page.waitForTimeout(200); out.push('escForcedStillPop:' + await page.evaluate(() => document.querySelector('.bt-pop').style.display)); await page.locator('.bt-pop .bt-row:not(.dis)').first().click(); break; } await useMove(page, 0); }
  await waitMenu(page); out.push(...compact(await log(page)).filter((x) => x.length > 3).slice(-8));
  await page.close(); return out;
};
scen.items = async () => {
  const page = await fresh(GIVE + MK + "G.addMon(MK('moss_1a',30,null,{status:'poison'}));G.addMon(MK('flame_2a',30,null,{hp:0}));G.S.team[0].hp=10;G.S.team[0].moves.forEach(m=>m.pp=1);" + WILD("[MK('rock_1a',20,['c_tackle'])]", "{canRun:false,canCatch:false}"));
  const out = []; await waitMenu(page);
  for (const it of ['修复喷雾', '修复凝胶', '全效修复舱', '净化剂', '唤醒晶片', '能量电池']) {
    const w = await waitMenu(page); if (w !== 'menu') { out.push('END'); break; }
    await clickBtn(page, '背包');
    const row = page.locator('.bt-pop .bt-row', { hasText: it }).first();
    const dis = await row.evaluate((e) => e.classList.contains('dis'));
    out.push(it + ' usable:' + !dis);
    if (dis) { await page.locator('.bt-pop button', { hasText: '返回' }).click(); continue; }
    await row.click(); await page.waitForTimeout(300);
    const tr = page.locator('.bt-pop .bt-row:not(.dis)'); out.push('targets:' + await tr.count() + ' ' + await page.evaluate(() => document.querySelector('.bt-pop').innerText.replace(/\s+/g, ' ').slice(0, 130)));
    await tr.first().click(); await waitMenu(page); out.push(...compact(await log(page)).filter((x) => x.length > 3 && !/要怎么做|要使用|对谁/.test(x)).slice(0, 5));
  }
  out.push(await page.evaluate(() => JSON.stringify(G.S.bag)));
  await page.close(); return out;
};
scen.capture = async () => {
  const out = [];
  for (const [label, hpf, ball, team] of [['fullhp', 1, '萤光胶囊', 1], ['lowhp', 0.05, '萤光胶囊', 1], ['lowhp+ultra', 0.05, '极光胶囊', 1], ['fullteam→box', 0.05, '极光胶囊', 6]]) {
    const page = await fresh(GIVE + MK + `for(let i=0;i<${team};i++)G.addMon(MK('moss_1a',20));const f=MK('rock_1a',20,['c_tackle']);f.hp=Math.max(1,Math.floor(G.statsOf(f).hp*${hpf}));G.S.box=[];` + WILD('[f]'));
    await waitMenu(page); await clickBtn(page, '背包'); await page.locator('.bt-pop .bt-row', { hasText: ball }).first().click();
    await page.waitForTimeout(900); await shot(page, 'capture_' + label.replace(/[^a-z]/g, ''));
    const r = await playOut(page, async (pg) => { await clickBtn(pg, '背包'); await pg.locator('.bt-pop .bt-row', { hasText: '萤光胶囊' }).first().click(); }, 12);
    out.push(label + ' | ' + compact(r.L).filter((x) => x.length > 3 && !/要怎么做|要使用/.test(x)).join(' / ').slice(0, 400) + ' | scene:' + r.scene + ' ' + await page.evaluate(() => 'team' + G.S.team.length + ' box' + G.S.box.length + ' caughtstat' + G.S.stats.caught));
    await page.close();
  }
  return out;
};
scen.levelup = async () => {
  const page = await fresh(GIVE + MK + "const m=MK('moss_1a',15,['moss_vine','moss_absorb','moss_leaf','moss_spore']);G.addMon(m);m.exp=G.expFor(16)-1;" + WILD("[MK('rock_1a',16,['c_tackle'])]", "{canRun:false,canCatch:false}"));
  const r = await playOut(page, async (pg) => { await useMove(pg, 2); }, 30);
  await shot(page, 'levelup_end');
  const out = [...compact(r.L).filter((x) => x.length > 3 && !/要怎么做|选择要/.test(x)), 'scene:' + r.scene, await page.evaluate(() => JSON.stringify(G.S.team.map((m) => [m.sp, m.lv, m.moves.map((x) => x.id)])))];
  await page.close(); return out;
};
scen.evolve = async () => {
  const page = await fresh(GIVE + MK + "const sp=G.SPECIES.moss_1a;const m=MK('moss_1a',sp.evo.lv-1,['moss_vine','moss_absorb','moss_leaf','moss_spore']);G.addMon(m);m.exp=G.expFor(sp.evo.lv)-1;" + WILD("[MK('rock_1a',sp.evo.lv,['c_tackle'])]", "{canRun:false,canCatch:false}"));
  let r; let shots = 0;
  r = await playOut(page, async (pg) => { await useMove(pg, 2); }, 30);
  const out = [...compact(r.L).filter((x) => x.length > 3 && !/要怎么做|选择要/.test(x)), 'scene:' + r.scene, await page.evaluate(() => JSON.stringify(G.S.team.map((m) => [m.sp, m.lv, m.moves.map((x) => x.id)])))];
  await page.close(); return out;
};
scen.trainer = async () => {
  const page = await fresh(GIVE + MK + "G.addMon(MK('moss_1a',30,['moss_absorb','moss_leaf','moss_vine','c_tackle']));G.addMon(MK('flame_2a',30));G.startBattle({kind:'trainer',name:'一个名字非常非常长的星际训练师·阿尔法半人马座第三号',foes:[MK('rock_1a',25,['c_tackle']),MK('tide_1a',25),MK('bolt_1a',25)],canRun:false,canCatch:false});");
  const r = await playOut(page, async (pg, t) => { if (t === 1) await shot(pg, 'trainer_mid'); await useMove(pg, 1); }, 40);
  const out = [...compact(r.L).filter((x) => x.length > 3 && !/要怎么做|选择要/.test(x)), 'turns' + r.turns, 'scene:' + r.scene];
  await page.close(); return out;
};
scen.boss = async () => {
  const bossId = await (async () => { const pg = await fresh('0'); const id = await pg.evaluate(() => { const l = Object.values(G.PLANETS).map((p) => [p.id, p.boss && JSON.stringify(p.boss).slice(0, 200)]); return JSON.stringify(l.slice(0, 2)); }); await pg.close(); return id; })();
  const page = await fresh(GIVE + MK + "G.addMon(MK('moss_1a',20,['moss_absorb','moss_leaf','moss_vine','c_tackle']));G.addMon(MK('flame_2a',20));G.startBattle({kind:'boss',name:'翠原守护者',foes:[MK('moss_3a',22,null)],canRun:false,canCatch:false});");
  const out = ['planets:' + bossId];
  await waitMenu(page); await shot(page, 'boss_start');
  const r = await playOut(page, async (pg, t) => { if (t === 2) await shot(pg, 'boss_mid'); await useMove(pg, 1); }, 30);
  out.push(...compact(r.L).filter((x) => x.length > 3 && !/要怎么做|选择要/.test(x)), 'turns' + r.turns, 'scene:' + r.scene);
  await page.close(); return out;
};
scen.tower = async () => {
  const page = await fresh(GIVE + MK + "G.addMon(MK('moss_1a',30));G.startBattle({kind:'tower',name:'试炼之塔 第12层',foes:[MK('rock_1a',20,['c_tackle']),MK('tide_1a',20)],canRun:false,canCatch:false});");
  const r = await playOut(page, async (pg, t) => { await useMove(pg, 0); }, 30);
  const out = [...compact(r.L).filter((x) => x.length > 3 && !/要怎么做|选择要/.test(x)).slice(0, 60), 'scene:' + r.scene];
  await page.close(); return out;
};
scen.spam = async () => {
  const page = await fresh(GIVE + MK + "G.addMon(MK('moss_1a',30,['moss_absorb','moss_leaf','moss_vine','c_tackle']));G.addMon(MK('flame_2a',30));" + WILD("[MK('rock_1a',25,['c_tackle'])]", "{canRun:false,canCatch:false}"));
  const out = []; const t0 = Date.now();
  for (let i = 0; i < 300 && (await scene(page)) === 'battle'; i++) {
    const r = i % 7;
    if (r === 0) await page.mouse.click(480, 520); else if (r === 1) await page.keyboard.press('1'); else if (r === 2) await page.keyboard.press('Enter'); else if (r === 3) await page.keyboard.press('Space'); else if (r === 4) await page.mouse.click(300 + (i % 3) * 200, 540); else if (r === 5) await page.keyboard.press('2'); else await page.keyboard.press('Escape');
    if (i % 50 === 0) await page.waitForTimeout(50);
    // occasionally click menu buttons blindly
    if (i % 5 === 0) { const bs = page.locator('.bt-menu button:not([disabled])'); const n = await bs.count(); if (n) await bs.nth(i % n).click({ timeout: 500, noWaitAfter: true }).catch(() => {}); }
    if (i % 5 === 1) { const bs = page.locator('.bt-pop .bt-row:not(.dis), .bt-pop button'); const n = await bs.count(); if (n) await bs.nth(i % n).click({ timeout: 500 }).catch(() => {}); }
    await page.waitForTimeout(25);
  }
  out.push('scene after spam:' + await scene(page) + ' ms' + (Date.now() - t0));
  if ((await scene(page)) === 'battle') { const r = await playOut(page, async (pg) => { await useMove(pg, 0); }, 40); out.push('then', r.scene, 'turns' + r.turns); }
  out.push('wins' + await page.evaluate(() => G.S.stats.wins));
  await page.close(); return out;
};
scen.big = async () => {
  const page = await fresh(GIVE + MK + "G.addMon(MK('star_1a',95,['star_nova','moss_megadrain','bolt_wrath','c_rest'],{nick:'超级无敌霹雳星灵大王呀呀'}));G.addMon(MK('flame_2a',90));" + WILD("[MK('rock_1a',99,['rock_boulder'],{nick:'岩岩岩岩岩岩岩岩岩岩岩岩'})]", "{canRun:false}"));
  const out = []; await waitMenu(page); await shot(page, 'big_start'); out.push(await page.evaluate(() => document.querySelector('.bt-bottom').innerText));
  const r = await playOut(page, async (pg, t) => { if (t === 0) { await clickBtn(pg, '技能'); await shot(pg, 'big_moves'); await pg.locator('.bt-menu .bt-mv').first().click(); await pg.waitForTimeout(1200); await shot(pg, 'big_hit'); } else await useMove(pg, t % 3 == 2 ? 3 : 0); }, 12);
  out.push(...compact(r.L).filter((x) => x.length > 3 && !/要怎么做|选择要/.test(x)).slice(0, 30), 'scene:' + r.scene);
  await page.close(); return out;
};
scen.long = async () => { // very long battle: both sides healers
  const page = await fresh(GIVE + MK + "G.addMon(MK('flame_2a',30,['c_rest','moss_sprout']));G.addMon(MK('bolt_1a',30));" + WILD("[MK('rock_1a',30,['c_rest','tide_cure'])]", "{canRun:true,canCatch:false}"));
  const t0 = Date.now(); let turns = 0;
  const r = await playOut(page, async (pg) => { await useMove(pg, 0); }, 60);
  const out = ['turns' + r.turns, 'ms' + (Date.now() - t0), 'scene:' + r.scene, 'msgs' + r.L.length, 'perturn ms ' + Math.round((Date.now() - t0) / Math.max(1, r.turns))];
  await page.close(); return out;
};

scen.learn = async () => {
  const page = await fresh(GIVE + MK + "const m=MK('moss_1a',12,['c_tackle','c_scratch','moss_vine','moss_absorb']);G.addMon(m);G.addMon(MK('flame_2a',9));m.exp=G.expFor(13)-1;" + WILD("[MK('rock_1a',13,['c_tackle'])]", "{canRun:false,canCatch:false}"));
  const r = await playOut(page, async (pg) => { await useMove(pg, 3); }, 30);
  const out = [...compact(r.L).filter((x) => x.length > 3 && !/要怎么做|选择要/.test(x)), 'scene:' + r.scene, await page.evaluate(() => JSON.stringify(G.S.team.map((m) => [m.sp, m.lv, m.exp, m.moves.map((x) => x.id)])))];
  await page.close(); return out;
};
scen.evoshots = async () => {
  const page = await fresh(GIVE + MK + "const sp=G.SPECIES.moss_1a;const m=MK('moss_1a',sp.evo.lv-1,['moss_vine','moss_absorb','moss_leaf','moss_spore']);G.addMon(m);m.exp=G.expFor(sp.evo.lv)-1;" + WILD("[MK('rock_1a',12,['c_tackle'])]", "{canRun:false,canCatch:false}"));
  await waitMenu(page); await useMove(page, 2); let n = 0;
  for (let i = 0; i < 400 && (await scene(page)) === 'battle'; i++) { if (await page.locator('.bt-menu button', { hasText: '技能' }).count()) await useMove(page, 2); const tx = await txt(page); if (/升到|闪耀|进化|藤钳甲/.test(tx) || (await page.evaluate(() => window.__log.slice(-1)[0] || '')).match(/升到|闪耀|进化/)) { await shot(page, 'evo_' + n++); } await page.waitForTimeout(150); }
  const lg = compact(await log(page)); await page.close(); return ['shots' + n, lg.slice(-8)];
};
scen.crit = async () => {
  const page = await fresh(GIVE + MK + "G.addMon(MK('moss_1a',30,['c_tackle']));" + WILD("[MK('rock_1a',30,['c_tackle'])]", "{canRun:false,canCatch:false}"));
  await waitMenu(page); await useMove(page, 0); const out = [];
  for (let i = 0; i < 30; i++) { await page.waitForTimeout(120); out.push(await page.evaluate(() => [...document.querySelectorAll('.bt-pl-top, .bt-hprow')].length)); if (i == 8) await shot(page, 'hit_anim'); }
  await page.close(); return ['ok'];
};
scen.catchrate = async () => {
  const page = await fresh(GIVE + MK + "G.addMon(MK('moss_1a',20));0");
  const out = await page.evaluate(() => { const r = {}; for (const [sp, lv] of [['rock_1a', 5], ['rock_1a', 30], ['moss_3a', 40], ['star_1a', 60]]) { const m = G.makeMon(sp, lv); const full = G.statsOf(m).hp; r[sp + lv] = [1, 0.5, 0.1].map((f) => { m.hp = Math.max(1, Math.round(full * f)); return [1, 1.6, 2.6].map((i) => { try { return +G.catchChance(m, i).toFixed(2); } catch (e) { return String(e).slice(0, 40); } }); }); } return JSON.stringify(r); });
  await page.close(); return [out];
};

scen.pstat = async () => { // each status on the player, with screenshots
  const out = [];
  for (const st of ['burn', 'poison', 'para', 'sleep']) {
    const page = await fresh(GIVE + MK + `G.addMon(MK('rock_1a',50,['c_tackle','c_tackle'],{status:'${st}'}));G.S.team[0].hp=G.statsOf(G.S.team[0]).hp;G.addMon(MK('moss_1a',20));` + WILD("[MK('moss_2a',25,['c_tackle'])]", "{canRun:false,canCatch:false}"));
    await waitMenu(page); await shot(page, 'pstat_' + st + '_menu'); const r = []; 
    for (let i = 0; i < 6; i++) { const w = await waitMenu(page); if (w !== 'menu') break; r.push(...compact(await log(page)).filter((x) => x.length > 3 && !/要怎么做|选择要/.test(x))); if (i === 1) await shot(page, 'pstat_' + st); await useMove(page, 0); await page.waitForTimeout(350); if (i === 1) await shot(page, 'pstat_' + st + '_anim'); }
    out.push(st + ': ' + [...new Set(r)].join(' / ').slice(0, 500)); await page.close();
  }
  return out;
};
scen.fstat = async () => { // burn/sleep/para on foe & immune
  const out = [];
  const page = await fresh(GIVE + MK + "G.addMon(MK('star_1a',60,['c_tackle','c_tackle'],{}));" + WILD("[MK('moss_1a',25,['c_tackle'],{status:'sleep'})]", "{canRun:false,canCatch:true}"));
  await waitMenu(page); await shot(page, 'fstat_sleep'); const r = [];
  for (let i = 0; i < 3; i++) { const w = await waitMenu(page); if (w !== 'menu') break; r.push(...compact(await log(page)).filter((x) => x.length > 3 && !/要怎么做|选择要/.test(x))); await clickBtn(page, '背包'); await page.locator('.bt-pop .bt-row', { hasText: '萤光胶囊' }).first().click(); await page.waitForTimeout(500); }
  out.push(r.join(' / ')); await page.close();
  const p2 = await fresh(GIVE + MK + "G.addMon(MK('star_1a',40,['c_tackle']));G.addMon(MK('bolt_1a',30,['bolt_dash']));" + WILD("[MK('rock_1a',30,['bolt_dash'])]", "{canRun:true}"));
  await waitMenu(p2); await clickBtn(p2, '技能'); out.push(await menuBtns(p2)); await p2.locator('.bt-menu .bt-mv').first().click(); await waitMenu(p2); out.push(...compact(await log(p2)).filter((x) => x.length > 3));
  await p2.close(); return out;
};

scen.pace = async () => { // no clicking: how long does a turn take when the player just waits?
  const page = await fresh(GIVE + MK + "G.addMon(MK('flame_2a',30,['flame_rain','c_tackle']));G.addMon(MK('bolt_1a',30));" + WILD("[MK('rock_1a',45,['c_tackle'])]", "{canRun:false,canCatch:false}"));
  const out = [];
  const waitNoClick = async () => { const t0 = Date.now(); while (Date.now() - t0 < 30000) { if (await page.locator('.bt-menu button').count()) return Date.now() - t0; await page.waitForTimeout(50); } return -1; };
  out.push('intro ms ' + await waitNoClick());
  for (let i = 0; i < 3; i++) { await useMove(page, 0); await page.waitForTimeout(100); out.push('turn' + i + ' ms ' + await waitNoClick() + ' msgs ' + (await log(page)).filter((x) => /！|。|……/.test(x)).length); }
  await page.close(); return out;
};

scen.ret = async () => {
  const out = [];
  let page = await fresh(GIVE + MK + "G.addMon(MK('flame_2a',30,['flame_rain','c_tackle']));G.go('world',{planet:'verda',area:'verda_1'});");
  await page.waitForTimeout(800); out.push('before:' + await page.evaluate(() => G.sceneName + JSON.stringify(G.sceneParams).slice(0, 80)));
  await page.evaluate(() => { const f = G.Battle; G.startBattle({ kind: 'wild', foes: [G.makeMon('rock_1a', 5)], canCatch: true, canRun: true }); G.startBattle({ kind: 'wild', foes: [G.makeMon('rock_1a', 5)], canCatch: true, canRun: true }); });
  const r = await playOut(page, async (pg) => { await useMove(pg, 1); }, 20);
  await page.waitForTimeout(600); out.push('after double start:' + await page.evaluate(() => G.sceneName), 'turns' + r.turns);
  await page.screenshot({ path: path.join(OUT, 'ret_world.png') }); await page.close();
  page = await fresh(GIVE + MK + "G.addMon(MK('flame_2a',30,['flame_rain','c_tackle']));G.S.team[0].hp=0;0");
  out.push('allfainted:' + await page.evaluate(() => { G.startBattle({ kind: 'wild', foes: [G.makeMon('rock_1a', 5)], canRun: true }); return G.sceneName; }));
  await page.close();
  page = await fresh(GIVE + MK + "G.addMon(MK('flame_2a',30));G.startBattle({kind:'wild',foes:[],canRun:true});");
  await page.waitForTimeout(1500); out.push('nofoes:' + await scene(page));
  await page.close();
  page = await fresh(GIVE + MK + "G.addMon(MK('flame_2a',30));G.startBattle({kind:'wild',foes:[MK('rock_1a',5)],canRun:true});");
  await waitMenu(page); await page.evaluate(() => G.go('ship', { room: 'bridge' })); await page.waitForTimeout(1500); out.push('leave mid-battle scene:' + await scene(page) + ' domLeft:' + await page.evaluate(() => document.querySelectorAll('.bt-layer,.bt-bottom').length));
  await page.close();
  return out;
};

scen.dbl = async () => {
  const out = [];
  const page = await fresh(GIVE + MK + "G.addMon(MK('flame_2a',30,['flame_rain','c_tackle']));G.go('world',{planet:'verda',area:'verda_1'});");
  await page.waitForTimeout(800);
  await page.evaluate(() => { for (let i = 0; i < 2; i++) G.startBattle({ kind: 'wild', foes: [G.makeMon('rock_1a', 5)], canCatch: true, canRun: true }); });
  for (let round = 0; round < 3; round++) {
    const r = await playOut(page, async (pg) => { await useMove(pg, 1); }, 15).catch((e) => ({ L: ['playOut exc ' + e.message.slice(0, 80)] })); out.push(JSON.stringify(compact(r.L || []).slice(-4)));
    await page.waitForTimeout(1500); out.push('round' + round + ' scene:' + await scene(page) + ' menuBtns:' + (await menuBtns(page)).join(',') + ' msg:' + (await txt(page)).replace(/\s+/g, ' ').slice(0, 60));
    if ((await scene(page)) !== 'battle') break;
  }
  await shot(page, 'dbl_stuck'); await page.close(); return out;
};
const names = process.argv.slice(2);
for (const n of Object.keys(scen)) if (!names.length || names.includes(n)) {
  try { R[n] = await scen[n](); } catch (e) { R[n] = 'EXC ' + e.message.split('\n').slice(0,3).join(' ~ '); }
  console.log('==', n, JSON.stringify(R[n], null, 1));
}
console.log('ERRS', errs);
await b.close(); srv.close();
