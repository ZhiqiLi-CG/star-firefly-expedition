// 周天七关. node tests/x_legend_apex.mjs        plays the whole story: every gate, every broken rule, the capture (one browser)
//           node tests/x_legend_apex.mjs sim [N]  headless balance of the seven gates with typical post-game teams
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here);
if (process.argv[2] === 'sim') { sim(+(process.argv[3] || 400)); process.exit(0); }

// ---------------------------------------------------------------- the whole story in the browser
const { launch, PREP, inv, fightOut } = await import('./play_lib.mjs');
const DIR = path.join(here, 'shots/legend_apex'); fs.mkdirSync(DIR, { recursive: true });
const T = await launch(); let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; }, texts = [];
const shot = (n) => T.page.screenshot({ path: path.join(DIR, n + '.png') }), wait = (ms) => T.page.waitForTimeout(ms), scene = () => T.ev(() => G.sceneName);
const S = () => T.ev(() => JSON.parse(JSON.stringify(G.S.flags.lg_apex_st || {}))), done = (q) => T.ev((q) => G.quests.isDone('lg_apex_' + q), q);
const read = async () => { for (let i = 0; i < 80; i++) { const k = await T.ev(() => { const d = document.querySelector('#ui .ui-dialog'), m = document.querySelector('#ui .ui-back'); return m ? 'modal' : d ? d.getAttribute('aria-label') : ''; }); if (!k || k === 'modal') return k; if (texts[texts.length - 1] !== k) texts.push(k); await T.page.keyboard.press('Space'); await wait(45); } };
const use = async (id) => { // a real click on the thing; the pilot walks there and it answers
  const e = await T.ev((id) => { const p = G.sceneParams, L = []; if (G.sceneName === 'ship') G.shipExt.forEach((f) => L.push(...(f(p.room) || []))); else G.worldExt.forEach((f) => L.push(...(f(p.planet, p.area) || []))); const r = L.find((q) => q && q.id === 'lg_apex_' + id); return r && { x: r.x, y: r.y, h: r.h }; }, id);
  if (!e) return ok(false, id + ' is present'); await T.page.mouse.click(e.x, e.y - e.h * 0.5); for (let i = 0; i < 50; i++) { await wait(150); if (await T.ev(() => G.ui.isBlocking())) return; } ok(false, id + ' answers'); };
const area = async () => { await T.ev(() => G.go('world', { planet: 'nebula', area: 'nebula_3' })); await wait(500); };
const bridge = async () => { await T.ev(() => { G.ui.clear(); G.go('ship', { room: 'bridge' }); }); await wait(400); for (let i = 0; i < 4 && !(await T.ev(() => !!document.querySelector('.lg-apex-row'))); i++) { await read(); await T.ev(() => G.ui.clear()); await use('stand'); await read(); await wait(200); } }; // other stories may speak first
const gate = async (n, btn, el) => { // start gate n from the list with real clicks
  const p = await T.ev(([n, btn]) => { const b = [...document.querySelectorAll(`[data-gate="${n}"] button`)].find((x) => x.innerText.trim() === btn); if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [n, btn || '挑战']);
  if (!p) return ok(false, `gate ${n} can be started`); await T.page.mouse.click(...p); await wait(300);
  if (el) await T.page.locator(`[data-el="${el}"]`).click(); else await T.click('开始', { exact: true }); await wait(200); await read(); await wait(300); };
const menu = async () => { for (let i = 0; i < 90; i++) { if (await T.ev(() => [...document.querySelectorAll('.bt-menu button')].some((b) => b.innerText.trim() === '背包'))) return true; if ((await scene()) !== 'battle') return false; await T.clickXY(480, 520, 250); } return false; };
const over = async () => { for (let i = 0; i < 60 && (await scene()) === 'battle'; i++) await T.clickXY(480, 520, 250); await wait(500); };
const res = () => T.ev(() => window.lastRes), full = () => T.ev(() => G.S.team.forEach(G.healMon));

await T.boot(PREP);
for (const f of ['data_legend_apex', 'x_legend_apex']) if (!(await T.ev((f) => !!document.querySelector(`script[src*="${f}.js"]`), f))) await T.page.addScriptTag({ url: '/js/' + f + '.js' });
await T.ev(async () => { // until the sprite strip is built the still render stands in for it
  if (!G.SPRITE_META.legend_apex) { const im = new Image(); im.src = '/tests/shots/legend_apex/sprite.png'; await new Promise((r) => { im.onload = im.onerror = r; }); if (im.width) G.ART.legend_apex = (c) => { c.drawImage(im, -104, -(104 + 72 * Math.cos(0.14)), 208, 208); }; }
  G.S.team = [['moss_1c', 78], ['tide_1c', 77], ['flame_1c', 76], ['bolt_2c', 76], ['star_2c', 75], ['moss_3b', 74]].map(([s, l]) => { const m = G.makeMon(s, l); m.moves[0] = { id: 'plain_swift', pp: 20 }; return m; }); G.S.bag.potion3 = 9; G.S.bag.potion = 9;
  window.weak = true; const sb = G.startBattle; G.startBattle = (o) => { window.lastOpts = o; if (window.weak) { o.foes.forEach((m) => { m.hp = 1; if (!o.canCatch) m.moves = [{ id: 'c_growl', pp: 40 }]; }); G.S.team.forEach((m) => { m.defMul = 40; m.atkMul = 4; }); } const e = o.onEnd; o.onEnd = (r) => { window.lastRes = r; G.S.team.forEach((m) => { delete m.defMul; delete m.atkMul; }); e && e(r); }; return sb(o); };
});
const has = (id) => T.ev((id) => G.worldExt.map((f) => f('nebula', 'nebula_3')).concat(G.shipExt.map((f) => f('bridge'))).some((l) => (l || []).some((e) => e && e.id === 'lg_apex_' + id)), id);
ok(!(await has('arc')) && !(await has('stand')), 'nothing before the last guardian');
await T.ev(() => { ['verda', 'marea', 'pyra', 'volta', 'terron', 'aeris', 'nebula'].forEach((p) => { G.S.flags['young_' + p] = 1; G.setFlag('boss_' + p); }); ['m_launch', 'm_firstwin', 'm_firstcatch', ...['verda', 'marea', 'pyra', 'volta', 'terron', 'aeris', 'nebula'].map((p) => 'm_boss_' + p)].forEach((q) => { G.S.quests[q] = { p: 1, done: 1 }; }); G.quests.evaluate(); }); await wait(300);
await area(); await shot('01_arc'); await use('arc'); await read(); await wait(200); ok((await S()).arc === 1 && (await done('q0')), 'arc picked up, log entry done');
await T.ev(() => { G.ui.clear(); G.go('ship', { room: 'bridge' }); }); await wait(400); await use('stand'); await wait(900); await shot('02_stand_talk'); await read(); await wait(500); await shot('03_panel'); await T.audit('panel');
ok(await T.ev(() => document.querySelectorAll('.lg-apex-row').length === 7 && document.querySelectorAll('.lg-apex-row.lock').length === 6 && !G.itemCount('lg_apex_arc')), 'seven gates listed, six still closed');

// 1 同色: a creature of another colour ends the gate
await gate(1, null, 'moss'); ok((await scene()) === 'battle' && (await T.ev(() => lastOpts.foes.length === 2)), 'gate 1: two moss creatures meet two foes'); await menu(); await shot('04_battle_1');
await T.click('星灵', { exact: true }); await T.page.locator('.bt-row').nth(1).click(); await over(); await read(); ok(/没有苔系/.test((await res()).broke || '') && !(await S()).done, 'gate 1: a tide creature breaks the rule → failed'); await shot('05_failed');
await gate(1, null, 'moss'); await fightOut(T, 200, 'lgx'); await wait(500); await read(); ok((await S()).done === 1 && (await done('q1')), 'gate 1 won'); console.log('  ' + JSON.stringify(await res()) + (await scene()));
// 2 空手: a hand in the bag ends it, the item is not lost
await bridge(); await gate(2); await T.ev(() => { G.S.team[0].hp = 40; }); await menu(); const p0 = await T.ev(() => G.itemCount('potion3')); await T.click('背包', { exact: true }); await T.click('全效修复舱'); await T.page.locator('.bt-row:not(.dis)').first().click(); await over(); await read();
ok(/背包/.test((await res()).broke || '') && (await S()).done === 1 && (await T.ev(() => G.itemCount('potion3'))) === p0, 'gate 2: using an item breaks the rule → failed, item kept');
await gate(2); await fightOut(T, 260, 'lgx'); await wait(500); await read(); ok((await S()).done === 2 && (await done('q2')), 'gate 2 won'); ok(await T.ev(() => !!G.S.quests.lg_apex_q2), 'reward booked');

// rules 3, 4, 6, 7 turn by turn on the real battle engine (no animation)
const eng = await T.ev(() => {
  const out = {}, A = G.lgApex, tank = () => { G.S.team.forEach((m) => { G.healMon(m); m.defMul = 60; m.atkMul = 0.02; }); }, first = () => ({ t: 'move', i: 0 });
  const mv = (id) => { G.S.team[0].moves = [{ id, pp: 99 }]; };
  const keep = JSON.stringify(G.S.team);
  tank(); let b = G.Battle.create(A.foesFor(3)); b.start(); mv('c_tackle'); while (!b.over && b.turnNo < 40) b.turn(first()); out.limit = [b.turnNo, b.result.win, b.result.broke];
  tank(); b = G.Battle.create(A.foesFor(4)); b.f.team.forEach((m) => { m.sp = 'tide_1c'; m.atkMul = 0.01; }); b.start(); let f = b.foe(); f.hp = 50; mv('c_tackle'); b.turn(first()); out.heal = [f.hp, b.lgHeal, b.maxHp(f)];
  f.hp = 50; mv('moss_megadrain'); G.S.team[0].atkMul = 0.0001; b.turn(first()); out.noheal = [f.hp, b.lgHeal];
  tank(); b = G.Battle.create(A.foesFor(6)); b.start(); mv('c_tackle'); const els = []; for (let i = 0; i < 7; i++) { els.push(b.snap('f').els[0] + '/' + G.MOVES[b.foe().moves[0].id].el); b.turn(first()); } out.els = els;
  tank(); b = G.Battle.create(A.foesFor(7)); let ev = b.start(); f = b.foe(); out.p1 = [b.lgPhase, b.f.shield > 0, b.snap('f').els.join()]; mv('c_tackle');
  f.hp = Math.floor(b.maxHp(f) * 0.6); b.f.st.atk = -2; b.p.st.def = 3; b.turn(first()); out.p2 = [b.lgPhase, b.f.st.atk, b.f.st.spe]; b.turn(first()); b.turn(first()); const h0 = b.active().hp; ev = b.turn(first()); out.toll = [b.p.st.def, ev.some((e) => e.t === 'msg' && /时辰/.test(e.text)), b.active().hp >= 1];
  f.hp = Math.floor(b.maxHp(f) * 0.2); b.turn(first()); out.p3 = [b.lgPhase, b.snap('f').els.join(), b.f.st.atk, b.f.st.def]; f.hp = 1; b.f.shield = 0; G.S.team[0].atkMul = 1; for (let i = 0; i < 9 && !b.over; i++) { f.hp = Math.min(f.hp, 1); b.turn(first()); } out.win = b.result;
  G.S.team = JSON.parse(keep); return out;
});
console.log('  ' + JSON.stringify(eng));
ok(eng.limit[0] === 10 && !eng.limit[1] && /回合/.test(eng.limit[2]), 'gate 3: the tenth turn without a win → failed');
ok(eng.heal[1] === 2 && eng.heal[0] > 50 + eng.heal[2] * 0.2, 'gate 4: the foe heals a quarter'); ok(eng.noheal[1] === 1 && eng.noheal[0] <= 50, 'gate 4: a super-effective hit stops the healing');
ok(eng.els[0] === eng.els[2] && eng.els[2] !== eng.els[3] && eng.els[3] !== eng.els[6] && eng.els.every((e) => e.split('/')[0] === e.split('/')[1]), 'gate 6: a new element (and moves) every three turns');
ok(eng.p1[0] === 1 && eng.p1[1] && eng.p2[0] === 2 && eng.p2[1] === 0 && eng.p2[2] === 1 && eng.toll[0] === 0 && eng.toll[1] && eng.p3[0] === 3 && eng.p3[1] === 'plain' && eng.win && eng.win.win, 'gate 7: three phases, each with its own rule, then a win');

await bridge(); await gate(3); await menu(); await shot('06_battle_3'); await fightOut(T, 260, 'lgx'); await wait(500); await read(); ok((await S()).done === 3 && (await done('q3')), 'gate 3 won in time');
await bridge(); await gate(4); await fightOut(T, 260, 'lgx'); await wait(500); await read(); ok((await S()).done === 4 && (await done('q4')), 'gate 4 won');
// 5 三人行: the fourth creature ends it
await bridge(); await T.ev(() => { window.weak = false; }); await gate(5); await T.ev(() => G.S.team.forEach((m) => { m.defMul = 40; }));
for (const i of [1, 2, 3]) { await menu(); await T.click('星灵', { exact: true }); await T.page.locator('.bt-row').nth(i).click(); await wait(300); } await over(); await read(); await T.ev(() => { G.S.team.forEach((m) => { delete m.defMul; }); window.weak = true; });
ok(/第四只/.test((await res()).broke || '') && (await S()).done === 4, 'gate 5: a fourth creature breaks the rule → failed');
await gate(5); await fightOut(T, 260, 'lgx'); await wait(500); await read(); ok((await S()).done === 5 && (await done('q5')), 'gate 5 won');
await bridge(); await gate(6); await menu(); await shot('07_battle_6'); await fightOut(T, 200, 'lgx'); await wait(500); await read(); ok((await S()).done === 6 && (await done('q6')), 'gate 6 won');
await bridge(); await gate(7); await menu(); await wait(300); await shot('08_battle_7'); await T.ev(() => G.endBattle({ win: false, ran: false, caught: null })); await wait(400); await read(); ok((await S()).done === 6, 'a lost gate 7 keeps the six cleared ones');
await bridge(); await gate(7); await fightOut(T, 200, 'lgx'); await wait(600); await read(); ok((await S()).done === 7 && (await done('q7')) && (await T.ev(() => G.itemCount('lg_apex_cap') === 3)), 'gate 7 won, capsules received');
await wait(400); await bridge(); await wait(400); await shot('09_panel_done'); await T.audit('panel done'); await gate(2, '重走'); ok((await scene()) === 'battle', 'a cleared gate can be walked again'); await T.ev(() => G.endBattle({ win: true, ran: false, caught: null })); await wait(300); await read(); ok((await S()).done === 7, 'nothing lost by it');

// the creature itself
await T.ev(() => { G.ui.clear(); window.weak = false; }); await area(); await wait(300); await shot('10_nebula_3'); await use('self'); await read(); await T.click('确定', { exact: true, wait: 700 }); ok((await scene()) === 'battle', 'encounter starts'); await menu(); await shot('11_capture_battle');
await T.ev(() => G.endBattle({ win: false, ran: false, caught: null })); await wait(300); await read(); ok(await has('self'), 'lost: it stays');
await area(); await use('self'); await read(); await T.click('确定', { exact: true, wait: 700 }); await T.ev(() => G.endBattle({ win: true, ran: false, caught: null })); await wait(300); await read(); ok(await has('self'), 'knocked out: it stays');
await T.ev(() => { window.weak = true; G.S.bag.lg_apex_cap = 40; G.S.team.forEach(G.healMon); }); await use('self'); await read(); await T.click('确定', { exact: true, wait: 700 }); for (let i = 0; i < 25 && (await menu()); i++) { await T.click('背包', { exact: true }); await T.click('周天胶囊', { wait: 900 }); } await over(); await read(); await T.ev(() => G.S.team.forEach((m) => { delete m.defMul; })); await wait(500);
ok((await S()).caught === 1 && (await done('q8')) && (await T.ev(() => { const m = G.S.team.concat(G.S.box).find((x) => x.sp === 'legend_apex'); return !!m && !m.atkMul && m.moves.some((v) => v.id === 'apex_align'); })), 'caught with capsules, last log entry done');
ok(!(await has('self')) && (await has('stand')) && (await T.ev(() => !/lg_apex_echo/.test(JSON.stringify(G.S)) && !Object.keys(G.SPECIES).includes('lg_apex_echo') && G.S.seen.legend_apex === 1 && G.SPECIES.legend_apex.el.join() === 'star,plain')), 'it left the ring; no trace of the echo in the codex');
ok(await T.ev(() => { const k = () => JSON.stringify([G.S.flags.lg_apex_st, Object.entries(G.S.bag).sort(), G.S.team, G.S.box]); G.save(); const a = k(); G.load(); const b = k(); let i = 0; while (i < a.length && a[i] === b[i]) i++; window.dif = a === b ? '' : a.slice(i - 90, i + 60) + ' >> ' + b.slice(i - 90, i + 60); return a === b; }), 'state survives save and load'); console.log('  ' + (await T.ev(() => window.dif)));
await T.ev(() => G.quests.openLog()); await wait(300); await shot('12_log'); await T.esc();
await T.ev(() => { delete G.S.flags.lg_apex_st; }); ok(await has('arc'), 'missing state = not started');
await inv(T, 'end'); fs.writeFileSync(path.join(DIR, 'texts.txt'), texts.join('\n'));
console.log(bad ? `${bad} FAILED` : 'ALL OK', '| errs:', T.errs.length ? T.errs.join('\n') : 'none'); await T.close(); process.exit(bad ? 1 : 0);

// ---------------------------------------------------------------- headless balance
function sim(N) {
  globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  const load = (f) => (0, eval)(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'));
  load('core'); const datas = [...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/js\/(data_[a-z_]+)\.js/g)].map((m) => m[1]).filter((f) => f !== 'data_legend_apex');
  const G = globalThis.G; datas.filter((f) => !/legend/.test(f)).forEach(load); load('planets'); load('abilities'); datas.filter((f) => /legend/.test(f)).forEach(load); load('data_legend_apex'); load('battle');
  G.quests.add = () => {}; load('x_legend_apex'); const A = G.lgApex;
  for (const kv of (process.env.TUNE || '').split(',').filter(Boolean)) { const [k, v] = kv.split('='), [n, q] = k.split('.'); A.TUNE[n][q] = +v; }
  const finals = Object.keys(G.SPECIES).filter((id) => /_(1c|2c|3b)$|^plain_2b$/.test(id)), starters = ['moss_1c', 'tide_1c', 'flame_1c'], el0 = (id) => G.SPECIES[id].el[0];
  const mon = (sp, lv) => { const m = G.makeMon(sp, lv); const b = G.SPECIES[sp].base, k = b.atk > b.spa ? 'atk' : 'spa'; G.addEv(m, k, 100); G.addEv(m, 'hp', 60); m.hp = G.statsOf(m).hp; return m; };
  // a post-game team: the starter, four finals of other elements, and a guardian or a legend for every second pilot; levels L-5 … L
  const team = (L, colour, k) => {
    const st = G.pick(starters), ids = [st], els = [el0(st)];
    while (ids.length < 5) { const id = G.pick(finals); if (!els.includes(el0(id))) { ids.push(id); els.push(el0(id)); } }
    ids.push(Math.random() < 0.5 ? G.pick(['legend_ray', 'legend_bell', 'legend_tort', 'legend_mantis']) : G.pick(finals.filter((id) => !ids.includes(id))));
    if (colour) { const own = finals.filter((id) => el0(id) === colour).sort(() => Math.random() - 0.5).slice(0, k); return own.map((id) => mon(id, L - G.randInt(0, 4))); }
    return ids.map((id, i) => mon(id, i ? L - G.randInt(0, 5) : L));
  };
  const val = (m, v, f) => { const M = G.MOVES[v.id]; if (v.pp <= 0 || !M.pow) return -1; const mu = (M.fx || []).find((x) => x.k === 'multi'), h = mu ? (mu.min + mu.max) / 2 : 1, s = G.statsOf(m); return M.pow * h * G.typeMult(M.el, G.SPECIES[f.sp].el) * (G.SPECIES[m.sp].el.includes(M.el) ? 1.5 : 1) * ((M.acc || 100) / 100) * (M.cat === 'phys' ? s.atk : s.spa) / 200; };
  const best = (m, f) => { let i = -1, v = -1; m.moves.forEach((q, k) => { const x = val(m, q, f); if (x > v) { v = x; i = k; } }); return [i, v]; };
  const threat = (m, f) => Math.max(...f.moves.map((q) => (G.MOVES[q.id].pow ? G.typeMult(G.MOVES[q.id].el, G.SPECIES[m.sp].el) : 0)), 0.5);
  const score = (m, f) => best(m, f)[1] / threat(m, f);
  function fight(n, el, potions) {
    const b = G.Battle.create(A.foesFor(n, el)); G.healAll(); b.start(); let g = 0, last = -9;
    const ok = (k) => b.canSwitchTo(k) && (n !== 5 || b.lgUsed.includes(G.S.team[k].uid) || b.lgUsed.length < 3);
    const top = () => { let i = -1, v = -1; G.S.team.forEach((m, k) => { if (ok(k) && score(m, b.foe()) > v) { v = score(m, b.foe()); i = k; } }); return [i, v]; };
    while (!b.over && g++ < 300) {
      if (b.needSwitch) { b.chooseSwitch(top()[0]); continue; }
      const m = b.active(), f = b.foe(), [i, v] = top();
      if (n !== 2 && potions > 0 && m.hp < b.maxHp(m) * 0.3) { potions--; G.S.bag.potion3 = 1; b.turn({ t: 'item', id: 'potion3', target: G.S.team.indexOf(m) }); continue; }
      const swap = n === 3 ? 3.5 : 2.2; // changes over when somebody on the bench is clearly better placed
      if (i >= 0 && v > score(m, f) * swap && b.turnNo - last > 2) { last = b.turnNo; b.turn({ t: 'switch', i }); continue; }
      b.turn({ t: 'move', i: best(m, f)[0] });
    }
    return { win: !!(b.result && b.result.win), turns: b.turnNo, broke: b.result && b.result.broke };
  }
  console.log(`gate            L70   L75   L80   L85   all   turns  (first-try win rate, ${N} teams per level, 3 full heals where items are allowed)`);
  const line = (name, f) => { let w = 0, t = 0; const c = [70, 75, 80, 85].map((L) => { let x = 0; for (let i = 0; i < N; i++) { G.S = G.newState(); const r = f(L); x += r.win; t += r.turns; } w += x; return `${(100 * x / N).toFixed(0)}%`.padStart(4); }); console.log(name.padEnd(12) + c.join('  ') + `  ${(100 * w / N / 4).toFixed(0)}%`.padStart(7) + `  ${(t / N / 4).toFixed(1)}`.padStart(7)); };
  for (const k of [1, 2, 3]) line(`1 同色 ×${k}`, (L) => { const el = G.pick(['moss', 'tide', 'flame', 'bolt', 'rock', 'gale', 'star', 'frost', 'brawl'].filter((e) => finals.some((id) => el0(id) === e))); G.S.team = team(L, el, k); return fight(1, el, k); });
  for (let n = 2; n <= 7; n++) line(`${n} ${A.GATES[n].name}`, (L) => { G.S.team = team(L); G.S.team.sort((a, b) => 0); return fight(n, null, 3); });
}
