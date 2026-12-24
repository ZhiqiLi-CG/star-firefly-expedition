// Plays js/x_lore.js: data checks, the lectern in the lab (real clicks), talk / care, bond from a real battle, unlocks,
// guardian and legend chapters, titles / aura / gifts, quest log, save + reload, broken and old saves, layout audit.
//   node tests/x_lore.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { launch, PREP, fightOut, inv } from './play_lib.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(here, 'shots/lore'); fs.mkdirSync(OUT, { recursive: true });
// the two one-line hooks proposed for js/panels.js; served patched until the lead has applied them
export const PANEL_HOOK = [
  [`btn('保存', saveName, { primary: true })]),\n`, `btn('保存', saveName, { primary: true })]),\n        G.lore ? G.lore.button({ mon }) : null,\n`],
  [`          h('div', { class: 'sf-desc' }, sp.desc || ''),\n          spAb`, `          h('div', { class: 'sf-desc' }, sp.desc || ''),\n          G.lore ? G.lore.button({ sp: spId }) : null,\n          spAb`],
];
const T = await launch(), { page, ev } = T; let fails = 0;
const ok = (n, c, x = '') => { if (!c) fails++; console.log(`${c ? 'ok  ' : 'FAIL'} ${n} ${x}`); };
const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') });
const wait = (ms) => page.waitForTimeout(ms);
await page.emulateMedia({ reducedMotion: 'reduce' });
await page.route(/js\/panels\.js/, (r) => {
  let s = fs.readFileSync(path.join(here, '../js/panels.js'), 'utf8');
  if (!s.includes('G.lore')) for (const [a, b] of PANEL_HOOK) { if (s.split(a).length !== 2) throw new Error('hook anchor: ' + a.slice(0, 60)); s = s.replace(a, () => b); }
  r.fulfill({ contentType: 'text/javascript', body: s });
});
const load = async () => { if (!await ev(() => !!G.lore)) await page.addScriptTag({ url: '/js/x_lore.js' }); };
await T.boot(PREP); await load();
const closeAll = async () => { await ev(() => G.ui.clear()); await wait(80); };
const auditClean = async (tag) => { const r = await T.audit(tag); ok('layout ' + tag, !r.length); const over = await ev(() => { const p = [...document.querySelectorAll('.ui-modal')].pop(); if (!p) return 'no modal'; const r = p.getBoundingClientRect(), b = p.querySelector('.ui-modal-body'); return r.top < 0 || r.bottom > 600 || r.left < 0 || r.right > 960 || b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1 ? JSON.stringify([r.top, r.bottom, b.scrollHeight, b.clientHeight, b.scrollWidth, b.clientWidth]) : ''; }); ok('fits ' + tag, !over, over); };

// ---------- data ----------
const data = await ev(() => { const L = G.lore, n = (s) => [...s.replace(/\s/g, '')].length, bad = []; let c = L.WORLD.length;
  for (const k in L.BIO) { L.BIO[k].ch.forEach((x) => { c++; if (n(x[1]) < 150 || n(x[1]) > 250) bad.push(k + ':' + n(x[1])); }); if (L.BIO[k].ch.length !== 4) bad.push(k); }
  for (const k in L.LEGEND) L.LEGEND[k].ch.forEach(() => c++);
  for (const k in L.LINES) L.LINES[k].slice(1).forEach((x) => { c++; const m = n(x.replace(/\{\d\}/g, '四字名字')); if (m < 60 || m > 120) bad.push(k + ':' + m); });
  const miss = Object.keys(G.SPECIES).filter((s) => !/^(ta|tb|tc|rv)_/.test(s) && !L.subjectOf(s)); return { c, bad, miss, total: L.total() }; });
ok('text lengths', !data.bad.length, data.bad.join(' ')); ok('every species has a subject', !data.miss.length, data.miss.join(' ')); console.log(`     written ${data.c}, reachable with the species loaded now ${data.total}`);
const w = await ev(() => { const L = G.lore; return '# 星萤远征 世界书\n\n（由 js/x_lore.js 的数据导出）\n\n' + L.WORLD.map((x) => `## ${x.title}\n\n${x.text}\n`).join('\n') + '\n# 守护者传记\n\n' + Object.entries(L.BIO).map(([k, b]) => `## ${b.by}《${b.title}》 (${k})\n\n` + b.ch.map((c) => `### ${c[0]}\n\n${c[1]}\n`).join('\n')).join('\n') + '\n# 传说\n\n' + Object.entries(L.LEGEND).map(([k, b]) => `## ${G.SPECIES[k] ? G.SPECIES[k].name : k}《${b.title}》，${b.by}\n\n` + b.ch.map((c) => `### ${c[0]}\n\n${c[1]}\n`).join('\n')).join('\n') + '\n# 星灵谱\n\n' + Object.entries(L.LINES).map(([k, b]) => { const f = (t) => t.replace(/\{(\d)\}/g, (_, n) => { const s = G.SPECIES[k + 'abc'[n - 1]]; return s ? s.name : `{${k}${'abc'[n - 1]}}`; }); return `- **${b[0]}** (${k}) ${f(b[1])} ／ ${f(b[2])}`; }).join('\n') + '\n'; });
fs.writeFileSync(path.join(OUT, 'WORLD.md'), w);

// ---------- the lectern ----------
await T.click('研究室', { any: true, wait: 900 }); await wait(700); await shot('01_lab');
await T.clickXY(490, 370, 1800); ok('lectern opens the shelf', /传记/.test(await T.txt()) && /翻开/.test(await T.txt()));
await shot('02_world'); await auditClean('world');
ok('quest: first page', await ev(() => { G.quests.evaluate(); return G.quests.isDone('lore_1'); }));
for (const [t, n] of [['伙伴', 'm'], ['守护者', 'g'], ['传说', 'l'], ['星灵谱', 's']]) { await T.click(t, { wait: 350 }); await shot('03_shelf_' + n); await auditClean('shelf ' + n); }

// ---------- one creature: talk, care, locked page ----------
await T.click('伙伴', { wait: 300 }); await T.click('芽芽甲', { wait: 300 }); await shot('04_locked');
ok('locked note says how', /Lv\.2/.test(await T.txt())); await auditClean('locked');
await T.click('说说话', { wait: 250 }); await T.click('照料', { wait: 250 }); await shot('05_talked');
const p1 = await ev(() => { const m = G.S.team[0]; return G.S.lore_state.m[m.uid].p; }); ok('talk + care give 5', p1 === 5, p1);
await T.click('说说话', { wait: 250 }); ok('rests after a talk', (await ev(() => G.S.lore_state.m[G.S.team[0].uid].p)) === 5 && /再一起打/.test(await T.txt()));
await T.click('返回书架', { wait: 300 }); ok('back to the shelf', /已翻开/.test(await T.txt())); await closeAll();

// ---------- a real battle ----------
await ev(() => { G.S.team[0].lv = 40; G.healAll(); G.startBattle({ kind: 'wild', foes: [G.makeWild('plain_1a', 3)], canCatch: true, canRun: true, backdrop: G.PLANETS.verda.areas[0].backdrop }); });
await wait(1500); const turns = await fightOut(T, 90, 'lore'); await wait(400);
const b1 = await ev(() => ({ s: G.sceneName, m: G.S.team.map((m) => (G.S.lore_state.m[m.uid] || {}).p || 0), n: G.S.lore_state.n }));
ok('battle: fighter +3, bench +1', b1.m[0] === 8 && b1.m[2] === 1 && b1.n === 1, JSON.stringify(b1) + ' turns ' + turns);
await wait(3000); await closeAll();
ok('no repeat reward outside battle', await ev(() => { const p = G.S.lore_state.m[G.S.team[0].uid].p; G.emit('battleEnd', { win: true }); return p === G.S.lore_state.m[G.S.team[0].uid].p; }));
const tk = await ev(() => { const m = G.S.team[1], a = (G.S.lore_state.m[m.uid] || {}).p || 0; for (let i = 0; i < 8; i++) G.lore.tick(1); return G.S.lore_state.m[m.uid].p - a; }); ok('eight minutes on the team = 2', tk === 2, tk);

// ---------- levels ----------
await ev(() => G.lore.gain(G.S.team[0], 2)); await wait(1200); await shot('06_levelup');
ok('level 2 opens the first note', await ev(() => G.S.lore_state.ch['s:moss_1:0'] === 1 && G.lore.level(G.S.team[0]) === 2));
const bag = await ev(() => { const b = G.S.bag.battery; G.lore.gain(G.S.team[0], 500); return { up: G.S.bag.battery - b, lv: G.lore.level(G.S.team[0]), t: G.lore.title(G.S.team[0]), a: G.S.team[0].lore_aura, ch: G.S.lore_state.ch['s:moss_1:1'] }; });
ok('jump to level 5', bag.lv === 5 && bag.t && bag.a === 1 && bag.ch === 1 && bag.up === 1, JSON.stringify(bag));
ok('gift once per line', await ev(() => { const m = G.makeMon('moss_1a', 5); G.S.box.push(m); const b = G.S.bag.battery; G.lore.gain(m, 500); return G.S.bag.battery === b && G.lore.level(m) === 5; }));
ok('bond survives evolution', await ev(() => { const m = G.S.team[0]; m.sp = 'moss_1b'; return G.lore.level(m) === 5 && G.lore.chapters(G.lore.subjectOf(m.sp)).every((c) => c.open); }));
await ev(() => G.panels.monDetail(G.S.team[0])); await wait(400); await shot('07_hook_detail'); ok('button in the creature panel', await T.click('传记', { wait: 400 }) === true);
await shot('08_line_open'); await auditClean('line page'); await closeAll();

// ---------- guardians ----------
await ev(() => { G.S.flags.young_verda = 1; G.setFlag('boss_verda'); }); await wait(900);
ok('beating a guardian opens chapter 1', await ev(() => { const c = G.lore.chapters(G.lore.subjectOf('moss_4x')); return c[0].open && !c[1].open && G.S.lore_state.ch['w:1'] === 1; }));
ok('her young opens 2, 3 and 4 at levels 2, 3, 5', await ev(() => { const m = G.makeMon('moss_4a', 5); G.S.team[5] = m; const n = () => G.lore.chapters(G.lore.subjectOf('moss_4a')).filter((c) => c.open).length, o = []; for (const p of [10, 20, 40, 60]) { G.lore.gain(m, p); o.push(n()); } return o.join() === '2,3,3,4'; }));
await ev(() => { G.S.seen.moss_4x = 1; G.lore.openSpecies('moss_4x'); }); await wait(300); await shot('09_guardian_1'); await auditClean('guardian');
await T.click('第四章', { wait: 300 }); await shot('10_guardian_4'); await closeAll();
await ev(() => G.go('ship', { room: 'lab' })); await ev(() => G.panels.codex()); await wait(500); await T.click('苔岳古象', { wait: 400 }); await shot('11_hook_codex'); ok('button in the codex', await T.click('传记', { wait: 300 }) === true); await closeAll();
await ev(() => { G.S.caught.legend_ray = 1; G.S.team[4] = G.makeMon('legend_ray', 40); G.lore.gain(G.S.team[4], 31); G.lore.openMon(G.S.team[4]); }); await wait(400); await shot('12_legend');
ok('legend chapters 1-3', await ev(() => G.lore.chapters(G.lore.subjectOf('legend_ray')).map((c) => +c.open).join('')) === '1110'); await closeAll();
// species that do not exist (yet) and the outer elements
ok('unknown species tolerated', await ev(() => G.lore.button({ sp: 'nothing_9z' }) === null && G.lore.subjectOf('') === null));

// the longest texts, all open, at 960x600: they may scroll but must not push the window
await ev(() => { const s = G.S.lore_state; ['g', 'l', 's'].forEach(() => 0); for (const k of ['frost_4x', 'venom_4x', 'gear_4x', 'gale_4x']) for (let i = 0; i < 4; i++) s.ch['g:' + k + ':' + i] = 1; G.S.flags.boss_aeris = 1; });
for (const k of ['gale_4x', 'frost_4x', 'venom_4x', 'gear_4x']) { if (!await ev((k) => !!G.SPECIES[k], k)) { await ev((k) => { G.addSpecies([Object.assign({}, G.SPECIES.rock_4x, { id: k, name: k, el: [k.split('_')[0]] })]); G.S.caught[k] = 1; }, k); } await ev((k) => G.lore.openSpecies(k), k); await wait(250); await T.click('第二章', { wait: 250 }); await shot('13_long_' + k); await auditClean('long ' + k); const e = await ev(() => { const t = document.querySelector('.lo-text'); t.scrollTop = 1e4; return Math.abs(t.scrollTop + t.clientHeight - t.scrollHeight) < 2; }); ok('text can be read to the end', e); await closeAll(); }

// ---------- quest log ----------
await ev(() => { G.quests.evaluate(); G.quests.openLog(); }); await wait(400); ok('log has 传记 entries', /十章/.test(await T.txt()));
await ev(() => { const e = [...document.querySelectorAll('.ui-back *')].filter((n) => n.innerText && /^(十章|三十章)$/.test(n.innerText.trim())).pop(); if (e) e.scrollIntoView({ block: 'center' }); }); await shot('14_log'); await closeAll();

// ---------- save, reload, broken and old saves ----------
const s1 = await ev(() => { G.save(); return { n: G.lore.count(), p: G.S.lore_state.m[G.S.team[0].uid].p, t: G.S.team[0].lore_title }; });
await T.reload(); await load(); const s2 = await ev(() => ({ n: G.lore.count(), p: G.S.lore_state.m[G.S.team[0].uid].p, t: G.S.team[0].lore_title }));
ok('save / load', s1.p === s2.p && s1.t === s2.t && s2.n >= s1.n - 8, JSON.stringify([s1, s2]));
const old = await ev(() => { delete G.S.lore_state; G.S.flags.boss_marea = 1; G.S.started = true; G.go('ship', { room: 'lab' }); const a = G.lore.count(); G.S.lore_state = { m: [], ch: 'x', n: 'y', talks: null }; G.S.lore_state.m = { [G.S.team[0].uid]: 3 }; G.go('ship', { room: 'lab' }); return [a, G.lore.count(), G.lore.level(G.S.team[0])]; });
ok('old save catches up, broken state repaired', old[0] >= 5 && old[1] === old[0] && old[2] === 1, old.join()); await wait(1500); await shot('15_old_save');
ok('new game is empty', await ev(() => { const S = G.S; G.S = G.newState(); const n = G.lore.count(); G.S = S; return n === 0; }));
await inv(T, 'end');
console.log(`fails ${fails}`, 'errs', T.errs); await T.close(); process.exit(fails || T.errs.length ? 1 : 0);
