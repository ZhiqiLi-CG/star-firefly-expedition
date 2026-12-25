// Chapter two (js/x_chapter2.js): balance simulation, then the chapter played in the browser from a finished-main-line save.
//   node tests/x_chapter2.mjs            both parts
//   node tests/x_chapter2.mjs sim [runs] battles only, headless engine
//   node tests/x_chapter2.mjs play       browser only
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), mode = process.argv[2] || 'all';
let bad = 0; const check = (ok, name, extra) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra == null ? '' : ' ' + extra}`); };

function simulate(RUNS) {
  const box = { console, Math, JSON, Object, Array, setInterval() {}, setTimeout() {}, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } };
  box.window = box; vm.createContext(box); box.LL = (zh) => zh; box.SF_LANG = 'zh';
  for (const f of ['core', 'data_moss', 'data_tide', 'data_flame', 'data_bolt', 'data_rock', 'data_gale', 'data_star', 'data_plain', 'planets', 'abilities', 'guardian_young', 'battle', 'x_chapter2']) vm.runInContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), box, { filename: f });
  const G = box.G, K = G.chapter2;
  const val = (m, mv, f) => { const M = G.MOVES[mv.id]; if (mv.pp <= 0 || !M.pow) return -1; return M.pow * G.typeMult(M.el, G.SPECIES[f.sp].el) * (G.SPECIES[m.sp].el.includes(M.el) ? 1.5 : 1) * ((M.acc || 100) / 100); };
  // plays like an attentive player: best-damage move, best counter after a faint, a heal under 35 %, at most `heals` per battle
  const fight = (o, heals) => {
    const b = G.Battle.create(Object.assign({ kind: 'trainer', canCatch: false, canRun: false }, o)); b.start(); let n = 0, used = 0;
    while (!b.over && n++ < 600) {
      const f = b.foe();
      if (b.needSwitch) { let i = -1, bs = -1; G.S.team.forEach((m, k) => { if (m.hp <= 0 || !b.canSwitchTo(k)) return; const s = Math.max(...m.moves.map((v) => val(m, v, f))) / Math.max(...G.SPECIES[f.sp].el.map((e) => G.typeMult(e, G.SPECIES[m.sp].el))); if (s > bs) { bs = s; i = k; } }); if (i < 0) break; b.chooseSwitch(i); continue; }
      const m = b.active(); if (!m || !f) break;
      if (used < heals && m.hp < b.maxHp(m) * 0.35) { used++; G.S.bag.potion3 = 9; b.turn({ t: 'item', id: 'potion3', target: G.S.team.indexOf(m) }); continue; }
      let best = 0, bv = -2; m.moves.forEach((mv, i) => { const v = val(m, mv, f); if (v > bv) { bv = v; best = i; } }); b.turn({ t: 'move', i: best });
    }
    const win = !!(b.result && b.result.win);
    if (win) G.S.team.forEach((m) => { if (m.hp > 0) { const mx = G.statsOf(m).hp; m.hp = Math.min(mx, m.hp + Math.ceil(mx * G.TUNE.winRegen)); m.moves.forEach((v) => { const pp = G.MOVES[v.id].pp; v.pp = Math.min(pp, v.pp + Math.ceil(pp * 0.25)); }); } });
    return win;
  };
  const fresh = () => { // six creatures of six elements, level 58–62, as a player has them at the end of the main line
    G.S = G.newState(); G.S.flags.boss_nebula = 1; G.S.team = ['moss_1c', 'tide_1c', 'flame_1c', 'bolt_2c', 'rock_2c', 'gale_2c'].sort(() => Math.random() - 0.5).map((sp, i) => G.makeMon(sp, 62 - Math.min(4, i)));
    const c = K.state(); c.open = 1; c.call = 2;
  };
  const avg = () => G.S.team.reduce((s, m) => s + m.lv, 0) / G.S.team.length;
  const T = {}; const row = (k, first, lv, tries) => { const r = T[k] || (T[k] = { n: 0, w: 0, lv: 0, tr: 0 }); r.n++; r.w += first ? 1 : 0; r.lv += lv; r.tr += tries; };
  const until = (k, fn) => { const lv = avg(); let t = 0, first = false; for (;;) { G.healAll(); t++; const ok = fn(); if (t === 1) first = ok; if (ok || t > 14) break; } row(k, first, lv, t); };
  const wild = (pid, n) => { for (let i = 0; i < n; i++) { G.healAll(); const sp = G.PLANETS[pid].el + '_' + G.pick(['1c', '2c', '3b']); const m = G.makeWild(sp, G.clamp(56 + G.PLANET_ORDER.indexOf(pid) * 2 + K.beaten() + G.randInt(-1, 2), 55, 75)); m.atkMul = 1.25; G.S.team.sort((a, b) => a.lv - b.lv); fight({ kind: 'wild', foes: [m] }, 1); } };
  let end = 0;
  for (let r = 0; r < RUNS; r++) {
    fresh();
    for (const pid of G.PLANET_ORDER) {
      if (pid === 'verda') wild(pid, 7);
      if (pid === 'marea') { until('event marea', () => fight({ foes: K.evt(pid, 2) }, 2)); fight({ foes: K.evt(pid, 2) }, 2); }
      if (pid === 'pyra') { let n = 0, coal = 3; until('event pyra (5 waves)', () => { while (n < 5) { if (!fight({ foes: K.evt(pid, K.WAVE_N[n], 0.95) }, 2)) return false; n++; if (coal && G.S.team.filter((m) => m.hp > G.statsOf(m).hp * 0.5).length < 4) { coal--; G.healAll(); } } return true; }); }
      if (['volta', 'terron', 'aeris'].includes(pid)) until('event ' + pid, () => fight({ foes: K.evt(pid, 2) }, 2));
      if (pid === 'nebula') for (const q of [0, 2, 3]) { G.healAll(); const s = JSON.stringify(G.S.team), lv = avg(), w = fight({ foes: K.mirrorFoes(q) }, 3); row(`mirror, ${q} answers right`, w, lv, 1); if (q < 3) G.S.team = JSON.parse(s); }
      wild(pid, 3); // the rest of the atlas on the way
      G.S.team.sort((a, b) => b.lv - a.lv);
      until('rematch ' + pid, () => fight({ kind: 'boss', bossHp: K.REMATCH_HP, foes: K.rematchFoes(pid) }, 4));
      K.state().p[pid] = { s: 4, n: 0 };
    }
    let ph = 0, aids = ['volta', 'terron', 'pyra'], fell = false; const lv = avg(); let tries = 0; // the dream: three battles in a row
    while (ph < 3 && tries++ < 20) { G.healAll(); let aid = ''; for (; ph < 3; ph++) { if (ph || fell) { aid = G.S.team.filter((m) => m.hp <= 0).length > 1 && !G.used ? 'aeris' : aids[ph] || ''; K.applyAid(aid); } const lv0 = avg(), ok = fight(K.finalFoes(ph, aid), 4); row(`dream layer ${ph + 1}`, ok, lv0, 1); if (!ok) { fell = true; break; } } }
    row('dream, all three at once', !fell, lv, tries); end += avg();
  }
  console.log(`\nbalance, ${RUNS} runs, team Lv.58–62 at the start, wins at the first attempt`);
  for (const k in T) console.log(`  ${k.padEnd(26)} win ${String(Math.round((100 * T[k].w) / T[k].n)).padStart(3)} %   team Lv.${(T[k].lv / T[k].n).toFixed(1)}   attempts ${(T[k].tr / T[k].n).toFixed(1)}`);
  console.log(`  team at the end Lv.${(end / RUNS).toFixed(1)}`);
}
if (mode !== 'play') simulate(+process.argv[3] || 60);

async function play() {
  const { launch, PREP } = await import('./play_lib.mjs');
  const shots = path.join(root, 'tests/shots/postgame'); fs.mkdirSync(shots, { recursive: true });
  const T = await launch(), wait = (ms) => T.page.waitForTimeout(ms), shot = (n) => T.page.screenshot({ path: path.join(shots, n + '.png') });
  // a save written by the game before this chapter existed: main chain finished, no c2 state
  await T.boot(PREP);
  await T.ev(() => {
    const S = G.S; S.team = ['moss_1c', 'tide_1c', 'flame_1c', 'bolt_2c', 'rock_2c', 'gale_2c'].map((s, i) => G.makeMon(s, 61 - (i % 3))); S.box = [];
    G.PLANET_ORDER.forEach((p) => { S.flags['boss_' + p] = 1; S.flags['young_' + p] = 1; }); G.quests.evaluate();
    ['m_launch', 'm_firstwin', 'm_firstcatch'].concat(G.PLANET_ORDER.map((p) => 'm_boss_' + p)).forEach((q) => { S.quests[q] = { p: 1, done: 1, at: 1 }; });
    delete S.c2_state; G.save();
  });
  await T.reload(); // index.html loads the module; adding it again here would put two copies of everything in the world
  check(await T.ev(() => !G.S.c2_state && !!G.S.flags.boss_nebula), 'old save loaded without chapter state');
  await T.ev(() => { // battles: real entry and exit through startBattle/endBattle, the turns themselves are settled at once
    window.__b = []; window.__lose = 0; const go = G.go;
    G.go = function (n, p) { go.call(G, n, p); if (n === 'battle') { window.__b.push({ name: p.name || '野生', kind: p.kind, foes: p.foes.map((f) => f.sp + ':' + f.lv) }); if (!window.__real) setTimeout(() => { const lose = window.__lose > 0; if (lose) { window.__lose--; G.S.team.forEach((m) => { m.hp = 0; }); } G.endBattle({ win: !lose, ran: false, caught: null }); }, 60); } };
    G.go('ship', { room: 'bridge' });
  });
  // the walking companion (js/x_follow.js) and passing sky events (js/x_sky.js) stand at random places and are not part of the chapter
  await T.ev(() => { G.worldExt.forEach((f, i) => { G.worldExt[i] = (...a) => (f(...a) || []).filter((e) => e && e.id !== 'fw_pal' && e.id !== 'sky_ev'); }); });
  const st = () => T.ev(() => JSON.parse(JSON.stringify(G.S.c2_state || {})));
  const scene = () => T.ev(() => G.sceneName);
  // press through dialogues; every other overlay is left to the caller, except the music sheet js/x_scores.js hands over after some won battles
  const talk = async (ms = 900) => { let idle = 0, seen = ''; while (idle < ms) { if (await T.ev(() => !!document.querySelector('#ui .sc-got'))) { await T.click('收好'); idle = 0; continue; } const d = await T.ev(() => { const e = [...document.querySelectorAll('#ui .ui-dialog')].pop(); return e ? e.innerText : null; }); if (d) { idle = 0; seen += d + '\n'; await T.page.keyboard.press('Space'); await wait(40); } else { idle += 60; await wait(60); } } return seen; };
  const until = async (f, ms = 9000, a) => { for (let i = 0; i < ms / 100; i++) { if (await T.ev(f, a)) return true; await wait(100); } return false; };
  const goArea = async (p, a, x, y) => { await T.ev(([p, a, x, y]) => G.go('world', { planet: p, area: a, x, y }), [p, a, x, y]); await wait(250); };
  const click = (x, y) => T.page.mouse.click(x, y);
  // click a thing on the ground and walk there for real
  const visit = async (x, y, ms = 7000) => { await click(x, y - 24); await until(() => !!(document.querySelector('#ui .ui-dialog, #ui .ui-back') || G.sceneName !== 'world'), ms); };
  const resident = async (pid, n) => { const q = await T.ev(([pid, n]) => { for (const a of G.PLANETS[pid].areas) for (const c of a.npcs) if (c.id === pid + '_n' + n) return { a: a.id, x: c.x, y: c.y }; }, [pid, n]); await goArea(pid, q.a, q.x + 60, q.y + 14); if (n === 1 || n === 2) await shot('give_' + pid); await visit(q.x, q.y); return talk(700); };
  const btn = (t) => T.click(t, { wait: 200 });
  const rematch = async (pid) => {
    const b = await T.ev((pid) => { const a = G.PLANETS[pid].areas[2]; return { a: a.id, x: a.boss.x, y: a.boss.y }; }, pid);
    await goArea(pid, b.a, b.x - 150, b.y + 20); await wait(400); await shot('rematch_' + pid); await visit(b.x, b.y); await talk(400); await btn('确定'); await wait(700); const s = await talk(1600);
    check((await st()).p[pid].s === 4, `${pid} rematch closes the chain`, JSON.stringify(await T.ev(() => window.__b[window.__b.length - 1]))); return s;
  };
  const hint = () => T.ev(() => { const q = G.quests.current(); return q.title + ' | ' + q.desc; });

  check(await until(() => !!document.querySelector('.ui-dialog'), 5000), 'the captain calls on the ship'); await shot('call0'); console.log('    hint before:', await hint()); await talk();
  check((await st()).open === 1 && await T.ev(() => G.quests.isDone('c2_open')), 'chapter open'); console.log('    hint:', await hint());
  await T.ev(() => G.quests.openLog()); await wait(300); check((await T.txt()).includes('第二章'), 'quest log shows tag 第二章'); await shot('log'); await T.esc();

  // --- verda: hunt
  await resident('verda', 2); check((await st()).p.verda.s === 1, 'verda started');
  for (const a of ['verda_1', 'verda_2', 'verda_3']) for (const key of ['SPOT', 'HUNT']) {
    const [x, y] = await T.ev(([k, a]) => G.chapter2[k][a], [key, a]), n = () => T.ev(() => Object.keys(G.S.c2_state.p.verda.hunt || {}).length), n0 = await n();
    for (let i = 0; i < 4 && (await n()) === n0; i++) { await goArea('verda', a, x + 80, y); if (key === 'SPOT' && !i) { await wait(500); await shot('hunt_' + a); } await click(x, y - 14); await wait(700); await until(() => G.sceneName === 'world' && G.S.stats.wins > (window.__w || 0), 6000); await T.ev(() => { window.__w = G.S.stats.wins; }); await wait(450); }
  }
  check((await st()).p.verda.s === 2, 'six awakened creatures calmed', 'n=' + (await st()).p.verda.n); await resident('verda', 5); await rematch('verda');

  // --- marea: song (last part backwards), with one mistake
  await resident('marea', 1); await goArea('marea', 'marea_1', 470, 500); await wait(300); await shot('song');
  for (let r = 0; r < 3; r++) {
    { const q = await T.ev(() => G.chapter2.BELLS[1]); await click(q[0], q[1] - 30); } await until(() => G.chapter2.song.mode === 'input', 14000); if (r === 0) await shot('song_input');
    let seq = await T.ev(() => G.chapter2.song.seq); if (r === 2) seq = seq.slice().reverse();
    if (r === 1) { const w = (seq[0] + 1) % 4, q = await T.ev((w) => G.chapter2.BELLS[w], w); await click(q[0], q[1] - 30); check(await until(() => G.chapter2.song.mode === 'play', 6000), 'a wrong note replays the song'); await until(() => G.chapter2.song.mode === 'input', 14000); }
    for (const i of seq) { const p0 = await T.ev(() => G.chapter2.song.pos + ':' + G.S.c2_state.p.marea.n), q = await T.ev((i) => G.chapter2.BELLS[i], i); await click(q[0], q[1] - 30); await until((p) => G.chapter2.song.pos + ':' + G.S.c2_state.p.marea.n !== p, 7000, p0); }
    await wait(1700); await until(() => G.sceneName === 'world', 3000); await wait(600);
  }
  check((await st()).p.marea.s === 2, 'song solved'); await resident('marea', 5); await rematch('marea');

  // --- pyra: five waves, a retreat after a defeat, one ember burnt
  await resident('pyra', 1); await goArea('pyra', 'pyra_2', 290, 410); await wait(200); await shot('pod'); await visit(222, 392); await talk(400); await btn('确定'); await wait(900); await shot('pod_rest'); await btn('烧一块炉心'); await wait(900);
  await T.ev(() => { window.__lose = 1; }); await btn('直接迎战'); await wait(1200); check(await scene() === 'ship' && (await st()).p.pyra.n === 2, 'defeat keeps the wave count', 'n=' + (await st()).p.pyra.n);
  await goArea('pyra', 'pyra_2', 290, 410); await visit(222, 392); await talk(400); for (let i = 0; i < 3; i++) { await btn('直接迎战'); await wait(900); } await talk();
  check((await st()).p.pyra.s === 2, 'night watch held'); await resident('pyra', 5); await rematch('pyra');

  await T.ev(() => G.go('ship', { room: 'hangar' })); check(await until(() => !!document.querySelector('.ui-dialog'), 5000), 'second call'); await talk(); check((await st()).call === 1, 'wave two open'); console.log('    hint:', await hint());

  // --- volta: relay run by really walking; first a run that is allowed to fade
  await resident('volta', 1); await goArea('volta', 'volta_1', 400, 440); await wait(200); await shot('relay'); const rod = (k) => T.ev((k) => G.chapter2.RODS[k], k);
  { const q = await rod(0); await click(q[0], q[1] - 30); check(await until(() => G.chapter2.relay.on, 5000), 'relay starts'); await wait(200); await shot('relay_on'); check(await until(() => !G.chapter2.relay.on, 12000), 'an idle run fades', ''); }
  for (let r = 0; r < 3; r++) for (const k of await T.ev((r) => G.chapter2.RUNS[r], r)) { const q = await rod(k), p0 = await T.ev(() => G.chapter2.relay.on + ':' + G.chapter2.relay.i + ':' + G.S.c2_state.p.volta.n); await until(() => G.sceneName === 'world', 2000); await click(q[0], q[1] - 60); await until((p) => G.chapter2.relay.on + ':' + G.chapter2.relay.i + ':' + G.S.c2_state.p.volta.n !== p, 7000, p0); }
  await wait(900); check((await st()).p.volta.s === 2, 'three old lightnings landed by walking', 'n=' + (await st()).p.volta.n); await resident('volta', 5); await rematch('volta');

  // --- terron: steles and the order puzzle (its clues allow exactly one order)
  const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms(a.filter((_, j) => j !== i)).map((p) => [x, ...p])));
  const fit = perms(['rock', 'moss', 'gale', 'tide', 'flame', 'bolt', 'star']).filter((p) => { const i = (e) => p.indexOf(e); return i('rock') === 0 && i('star') === 6 && i('tide') === 3 && i('gale') === i('moss') + 1 && i('bolt') === i('flame') + 1 && i('gale') < i('tide'); });
  check(fit.length === 1 && fit[0].join() === (await T.ev(() => G.chapter2.ANSWER.join())), 'the clues allow one order only', fit.length);
  await resident('terron', 1); for (let i = 0; i < 4; i++) { const q = await T.ev((i) => G.chapter2.STELES[i], i); await goArea('terron', q.a, q.at[0] + 70, q.at[1] + 6); await wait(150); await shot('stele' + i); for (let j = 0; j < 3 && !(await T.ev((i) => (G.S.c2_state.p.terron.read || {})[i], i)); j++) { await visit(q.at[0], q.at[1]); await talk(1300); } }
  check((await st()).p.terron.s === 2, 'four steles read'); await resident('terron', 5); await wait(300); for (const n of ['潮', '苔', '焰', '雷', '岩', '风', '星']) await T.click(n, { exact: true, wait: 60 }); await btn('放上石台'); check((await st()).p.terron.s === 2, 'a wrong order is refused');
  for (const n of ['岩', '苔', '风', '潮', '焰', '雷', '星']) await T.click(n, { exact: true, wait: 60 }); await shot('puzzle'); await btn('放上石台'); await talk(); check((await st()).p.terron.s === 3, 'the right order opens the way'); await rematch('terron');

  // --- aeris: chase the moth on foot
  await resident('aeris', 1); let hops = 0;
  for (let k = 0; k < 3; k++) {
    await goArea('aeris', 'aeris_' + (k + 1)); await wait(300); if (!k) await shot('moth');
    for (let i = 0; i < 60; i++) { const m = await T.ev(() => ({ x: G.chapter2.moth.x, y: G.chapter2.moth.y, m: G.chapter2.moth.mode, n: G.S.c2_state.p.aeris.n, s: G.S.c2_state.p.aeris.s, w: G.sceneName })); if (m.n > k || m.s > 1) break; if (m.w !== 'world') { await wait(300); continue; } if (m.m !== 'fly') { await click(m.x, m.y - 40); hops++; if (m.m === 'rest' && k === 1) await shot('moth_rest'); } await until(() => G.chapter2.moth.mode === 'fly', 1500); await until(() => G.chapter2.moth.mode !== 'fly', 1500); }
    await wait(300);
  }
  await wait(900); check((await st()).p.aeris.s === 2, 'the moth is caught in all three areas on foot', hops + ' clicks'); await resident('aeris', 5); await rematch('aeris');
  await T.ev(() => G.go('ship', { room: 'hangar' })); await until(() => !!document.querySelector('.ui-dialog'), 5000); await talk(); check((await st()).call === 2 && (await st()).shore === 1, 'wave three open'); await goArea('nebula', 'nebula_1', 430, 460); check(await until(() => /季临/.test((document.querySelector('.ui-dialog') || {}).innerText || '') || /数过有多少盏灯/.test((document.querySelector('.ui-dialog') || {getAttribute: () => ''}).getAttribute('aria-label') || ''), 6000), '季临 calls on the first arrival at 星渊'); await talk(); check((await st()).shore === 2, 'and only once');

  // --- nebula: mirror
  await resident('nebula', 1); await goArea('nebula', 'nebula_2', 430, 460); await wait(200); await shot('mirror'); await visit(335, 436); await talk(400);
  for (const f of [() => G.monName(G.S.team[0]), () => '千年苔王', () => G.S.name]) { await T.click(await T.ev(f), { exact: true, wait: 350 }); } await talk(1500); check((await st()).p.nebula.s === 2, 'yesterday beaten', JSON.stringify(await T.ev(() => window.__b[window.__b.length - 1].foes))); await resident('nebula', 5); await rematch('nebula');

  // --- the dream, with a defeat on layer two, then the ending
  await goArea('nebula', 'nebula_3', 600, 440); await wait(300); await shot('eighth'); console.log('    hint:', await hint()); await visit(510, 395); await talk(400); await btn('确定'); await talk(1200); await shot('aid');
  await T.ev(() => { window.__lose = 1; }); await btn('雷霆领主'); await talk(1200); check(await scene() === 'ship' && (await st()).phase === 1, 'the dream keeps its layer');
  await goArea('nebula', 'nebula_3', 600, 440); await visit(510, 395); await talk(400); await btn('岩脊巨像'); await talk(1200); await btn('熔炉君主'); await talk(1200); check((await st()).won === 1, 'dream finished');
  check(await until(() => G.sceneName === 'c2_ending', 4000), 'ending scene'); await until(() => !!document.querySelector('.ui-dialog'), 5000); await wait(400); await shot('ending1'); await talk(500); await wait(300); await shot('ending_name'); await T.page.fill('#c2-name', '小晚'); await btn('就叫这个'); await wait(2600); await shot('ending2'); await until(() => !!document.querySelector('.ui-dialog'), 5000); await talk(500);
  check(await until(() => G.sceneName === 'ship' && G.S.flags.c2_done, 4000), 'back on the bridge'); await wait(700); await shot('bridge_lamp');
  const gift = await T.ev(() => { const m = G.S.team.concat(G.S.box).find((x) => x.nick === '小晚'); return m && [m.sp, m.lv, m.lum, m.iv].join(); }); check(gift === 'star_4a,60,1,31', 'gift creature', gift);
  check(await T.ev(() => G.quests.list.filter((q) => q.tag === '第二章' && !G.quests.isDone(q.id)).map((q) => q.id).join()) === 'c2_atlas', 'only the atlas is left in the log'); console.log('    hint after:', await hint(), '| atlas', Object.keys((await st()).atlas).length);
  await goArea('nebula', 'nebula_3', 600, 440); await wait(400); await shot('after_nebula3');

  // --- every awakened spot, a real battle screen, reload
  for (const a of await T.ev(() => Object.keys(G.chapter2.SPOT))) { await T.ev((a) => { const [x, y] = G.chapter2.SPOT[a]; G.go('world', { planet: a.split('_')[0], area: a, x: x + 90, y }); }, a); await wait(260); await shot('spot_' + a); }
  await T.ev(() => { window.__real = 1; const o = G.chapter2.finalFoes(2, 'volta'); G.startBattle(Object.assign({ canCatch: false, canRun: false, backdrop: { theme: 'nebula', variant: 2, seed: 3 } }, o)); }); await wait(4500); await shot('final_battle');
  await T.reload(); check(await T.ev(() => G.S.flags.c2_done === 1 && G.S.c2_state.name === '小晚'), 'state survives a reload');
  // a new game sees nothing of the chapter
  await T.ev(() => { G.S = G.newState(); G.S.started = true; G.S.flags.ship_intro = 1; G.S.team = [G.makeMon('moss_1a', 5)]; G.go('ship', { room: 'bridge' }); }); await wait(2200); check(await T.ev(() => !document.querySelector('.ui-dialog') && !G.S.c2_state && G.quests.current().title === '初次着陆'), 'a new game is untouched');
  console.log('errs', T.errs); check(!T.errs.length, 'no page errors'); await T.close();
}
if (mode !== 'sim') { try { await play(); } catch (e) { bad++; console.error(e); process.exit(1); } }
console.log(bad ? `\n${bad} problem(s)` : '\nall fine'); process.exit(bad ? 1 : 0);
