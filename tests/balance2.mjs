// Whole-game balance measurement in plain node (no browser). Seeded, so a rerun gives the same table.
//   node tests/balance2.mjs guard  [N] [seeds] [place,..]  guardian win rate per place and starter: trained / 2 / 4 / 6 levels under
//   node tests/balance2.mjs novice [N] [seeds]             the first place played badly: random moves, one helper, little training
//   node tests/balance2.mjs journey [seeds]                one continuous story run per seed: battles, turns, minutes, coins
//   node tests/balance2.mjs el     [N] [lv]                type chart counts, every final form vs every other, base totals
//   node tests/balance2.mjs moves                          moves whose power, accuracy, uses and effects are off the common line
//   node tests/balance2.mjs catch                          catch chance by place, rarity and HP
//   node tests/balance2.mjs side   [N] [seeds]             pendants and links on a trained / 4-under team
//   node tests/balance2.mjs tower  [N]                     how far a team of a given level climbs; coins per climb
// Every rate is "mean ± SD over seeds". Env TUNE=key=val,.. overrides G.TUNE; BOSS=mire.atk=0.8,.. overrides a guardian; EVAL=<js> runs a what-if change first.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.setInterval = () => 0;
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const data = [...html.matchAll(/js\/(core|data_\w+|planets|abilities|guardian_young)\.js/g)].map((m) => m[1] + '.js');
for (const f of [...data, 'battle.js', 'x_pendant.js', 'x_link.js']) (0, eval)(fs.readFileSync(path.join(root, 'js', f), 'utf8'));
const G = globalThis.G; G.save = () => true; G.ui.toast = () => {};
for (const kv of (process.env.TUNE || '').split(',').filter(Boolean)) { const [k, v] = kv.split('='); G.TUNE[k] = +v; }
const bossOf = (pid) => G.PLANETS[pid].areas.find((a) => a.boss).boss;
for (const kv of (process.env.BOSS || '').split(',').filter(Boolean)) { const [k, v] = kv.split('='), [p, f] = k.split('.'); bossOf(p)[f] = +v; }
if (process.env.EVAL) (0, eval)(process.env.EVAL); // what-if: any change to G before measuring
const seed = (s) => { let a = (s * 2654435761) >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1)); };
const ms = (a, d = 0) => `${mean(a).toFixed(d)}±${sd(a).toFixed(d)}`;
const pad = (s, n) => { s = String(s); let w = 0; for (const c of s) w += c.charCodeAt(0) > 255 ? 2 : 1; return s + ' '.repeat(Math.max(0, n - w)); };
const STORY = G.PLANET_ORDER.slice(), ALL = Object.keys(G.PLANETS), STARTERS = ['moss_1a', 'tide_1a', 'flame_1a'];
const rank = (pid) => (STORY.includes(pid) ? STORY.indexOf(pid) : G.planetRank(pid));
const evolved = (sp, lv) => { let s = sp; while (G.SPECIES[s].evo && lv >= G.SPECIES[s].evo.lv) s = G.SPECIES[s].evo.to; return s; };
const expect = (m, mv, f) => { // what the game shows the player: power, matchup, own element; plus which stat the move uses
  const M = G.MOVES[mv.id]; if (mv.pp <= 0 || !M.pow) return -1; const mu = (M.fx || []).find((x) => x.k === 'multi'), st = G.statsOf(m), fs_ = G.statsOf(f);
  return M.pow * (mu ? (mu.min + mu.max) / 2 : 1) * G.typeMult(M.el, G.SPECIES[f.sp].el) * (G.SPECIES[m.sp].el.includes(M.el) ? 1.5 : 1) * ((M.acc || 100) / 100) * (M.cat === 'phys' ? st.atk / fs_.def : st.spa / fs_.spd);
};
// time a battle takes on screen: a sentence is typed and held about a second, animations and choosing a move add to it
const clock = { t: 0 }; const SEC = { msg: 0.95, use: 0.55, hit: 0.5, send: 0.6, faint: 0.6, evolve: 2.6, lv: 0.4 }, THINK = 2.2, WALK = 14;
const tick = (ev) => { for (const e of ev) clock.t += SEC[e.t] || 0; };
// pol: 'careful' best expected move, potion under 35 % · 'novice' 40 % of turns a random move, potion under 20 %, ignores matchups when switching
function fight(foes, kind, o = {}) {
  const pol = o.pol || 'careful', b = G.Battle.create({ kind, foes, bossHp: o.bossHp, noLink: !o.link, noPendant: !o.pend }); tick(b.start()); let n = 0;
  while (!b.over && n++ < 300) {
    if (b.needSwitch) {
      const f = b.foe(); let i = -1, bs = -1e9;
      G.S.team.forEach((m, k) => { if (m.hp <= 0 || !b.canSwitchTo(k)) return; const off = Math.max(...m.moves.map((v) => expect(m, v, f))), def = Math.max(...G.SPECIES[f.sp].el.map((e) => G.typeMult(e, G.SPECIES[m.sp].el))), sc = pol === 'novice' ? Math.random() : off / def; if (sc > bs) { bs = sc; i = k; } });
      if (i < 0) break; tick(b.chooseSwitch(i)); continue;
    }
    const m = b.active(), f = b.foe(); clock.t += THINK;
    if (o.link && G.link.canLink(b, 'p')) { const sc = (q) => { const p = G.link.pairFor(m.sp, q.m.sp), h = /multi:(\d)/.exec(p.fx), E = G.SPECIES[f.sp].el; return p.pow * (h ? +h[1] : 1) * Math.max(G.typeMult(p.main, E), G.typeMult(p.sec, E)); }; tick(b.turn({ t: 'link', mate: G.link.partners(b, 'p').sort((x, y) => sc(y) - sc(x))[0].m })); continue; }
    if (o.pot && m.hp < b.maxHp(m) * (pol === 'novice' ? 0.2 : 0.35)) { const id = (b.maxHp(m) > 110 ? ['potion3', 'potion2', 'potion'] : ['potion2', 'potion', 'potion3']).find((k) => G.itemCount(k) > 0); if (id) { tick(b.turn({ t: 'item', id, target: G.S.team.indexOf(m) })); continue; } }
    const vs = m.moves.map((v) => expect(m, v, f)); let i = vs.indexOf(Math.max(...vs));
    if (pol === 'novice' && Math.random() < 0.4) { const ok = m.moves.map((v, k) => k).filter((k) => m.moves[k].pp > 0); if (ok.length) i = G.pick(ok); }
    tick(b.turn({ t: 'move', i }));
  }
  return { win: !!(b.result && b.result.win), turns: b.turnNo, last: b };
}
const guardian = (pid) => { const B = bossOf(pid), g = G.gentle(G.makeMon(B.sp, B.lv)); if (B.atk !== 1) g.atkMul = B.atk; if (B.def !== 1) g.defMul = B.def; g.nick = B.name; return g; };
const breath = () => G.S.team.forEach((m) => { if (m.hp > 0) { const mx = G.statsOf(m).hp; m.hp = Math.min(mx, m.hp + Math.ceil(mx * G.TUNE.winRegen)); m.moves.forEach((v) => { const p = G.MOVES[v.id].pp; v.pp = Math.min(p, v.pp + Math.ceil(p * 0.25)); }); } });
const teamFor = (starter, pid, lv) => { // the starter, a common companion, one creature from each story place already visited
  const pi = rank(pid), T = [G.makeMon(evolved(starter, lv), lv)];
  if (pi > 0) { T.push(G.makeMon(evolved('plain_1a', lv - 1), lv - 1)); for (let k = pi - 1; k >= 0 && T.length < 6; k--) { const el = G.PLANETS[STORY[k]].el; if (!G.SPECIES[starter].el.includes(el)) T.push(G.makeMon(evolved(el + '_1a', lv - 2), lv - 2)); } }
  return T;
};
const bagFor = (pid) => { const r = rank(pid); return r < 2 ? { potion: 6 + r * 2 } : r < 4 ? { potion: 3, potion2: 5 } : { potion2: 5, potion3: 3 }; }; // what gifts and quests have handed out by then
const enterLv = (pid) => { const pi = rank(pid); return pi === 0 ? 5 : G.PLANETS[STORY[pi - 1]].lv[1] + 2; };
// Wild fights area by area until the team is ready: best level one above the strongest creature there, starter at most 2 below that.
// The starter goes first; after it faints the best matchup leads for three fights (o.stubborn: the starter always leads).
function train(pid, o = {}) {
  const P = G.PLANETS[pid]; let battles = 0, wins = 0, wipes = 0, down = 0, sub = 0, own = 0; const T = G.S.team, star = T[0], top = () => Math.max(...T.map((m) => m.lv));
  const front = (m) => { const i = T.indexOf(m); if (i > 0) { T.splice(i, 1); T.unshift(m); } }, fit = (m) => { const e = P.el; return (G.typeMult(G.SPECIES[m.sp].el[0], [e]) / G.typeMult(e, G.SPECIES[m.sp].el)) * m.lv; };
  for (const a of P.areas) {
    let n = 0; const goal = a.boss ? a.boss.lv + 1 : Math.max(...a.spawns.map((x) => x.lvMax)) + 1;
    while (n < 25 && battles < 70 && (n < 4 || (o.stubborn ? star.lv < goal : top() < goal || star.lv < goal - 2))) {
      const w = G.weighted(a.spawns), foe = G.makeWild(w.sp, G.randInt(w.lvMin, w.lvMax)); if (sub > 0 && T.length > 1 && !o.stubborn) { front(T.filter((m) => m !== star).sort((x, y) => fit(y) - fit(x))[0]); sub--; } else { front(star); own++; }
      const r = fight([foe], 'wild', o); battles++; n++; clock.t += WALK; if (star.hp <= 0 && T[0] === star) { down++; sub = 3; } if (r.win) { wins++; breath(); }
      if (rank(pid) === 0 && r.win && T.length < 3 && battles > 2) G.addMon(G.makeMon(w.sp, foe.lv));
      if (!G.teamAlive()) { wipes++; G.healAll(); } else if (T[0].hp < G.statsOf(T[0]).hp * 0.3) G.healAll();
    }
  }
  front(star); return { battles, wins, wipes, down: (100 * down) / Math.max(1, own) };
}
const boss = (pid, o = {}) => { G.healAll(); const B = bossOf(pid); return fight([guardian(pid)], 'boss', Object.assign({ pot: true, bossHp: B.hp || 1 }, o)); };
const mode = process.argv[2] || 'guard', A = process.argv.slice(3);

if (mode === 'guard') {
  const N = +A[0] || 20, K = +A[1] || 8, places = (A[2] ? A[2].split(',') : ALL);
  console.log(`guardian win %, mean±SD over ${K} seeds of ${N} teams (each cell ${N * K} fights; pure sampling SD at 50% = ${(50 / Math.sqrt(N)).toFixed(0)}); columns moss / tide / flame starter; beginner = trained team, 40% random moves, late potions, switches at random; 15% under = level gap in proportion to the guardian's level`);
  console.log(pad('place', 16) + ['trained', 'beginner', '2 under', '4 under', '6 under', '15% under'].map((x) => pad(x, 24)).join('') + 'battles  minutes  turns  wild win%');
  for (const pid of places) {
    const B = bossOf(pid), pi = rank(pid); let line = pad(`${pid} Lv${B.lv}`, 16); const bt = [], mn = [], tn = [], ww = [];
    for (const u0 of [0, 'novice', 2, 4, 6, 'part']) { const nov = u0 === 'novice', under = nov ? 0 : u0 === 'part' ? Math.round(B.lv * 0.15) : u0, cells = [];
      for (const s of STARTERS) { const rs = [];
        for (let k = 0; k < K; k++) { seed(1000 * (k + 1) + pi * 17 + under); let w = 0;
          for (let r = 0; r < N; r++) {
            G.S = G.newState(); STORY.slice(0, pi).forEach((q) => { G.S.flags['boss_' + q] = 1; }); G.S.bag = bagFor(pid);
            const lv = under ? Math.max(3, B.lv - under) : enterLv(pid); G.S.team = teamFor(s, pid, lv); if (under && pi === 0) G.S.team.push(G.makeMon('plain_1a', lv)); 
            if (!under) { clock.t = 0; const t = train(pid); if (!nov) { bt.push(t.battles); ww.push((100 * t.wins) / t.battles); } }
            const q = boss(pid, nov ? { pol: 'novice' } : {}); if (!u0) { mn.push(clock.t / 60); tn.push(q.turns); } if (q.win) w++;
          } rs.push((100 * w) / N); } cells.push(ms(rs)); }
      line += pad(cells.join(' '), 24); }
    console.log(line + `${pad(ms(bt), 9)}${pad(ms(mn), 9)}${pad(ms(tn), 7)}${mean(ww).toFixed(0)}`);
  }
}
if (mode === 'train') { // training per starter: battles, share of wild fights in which the starter faints, always leading with A[3]=stubborn
  const N = +A[0] || 20, K = +A[1] || 6; console.log(`wild fights needed to be ready for the guardian, by starter (mean±SD over ${N * K} runs), and % of the fights it leads in which the starter faints\n` + pad('place', 10) + STARTERS.map((s) => pad(s, 24)).join(''));
  for (const pid of (A[2] ? A[2].split(',') : ALL)) console.log(pad(pid, 10) + STARTERS.map((s) => { const b = [], d = []; for (let k = 0; k < K; k++) { seed(60 * (k + 1)); for (let r = 0; r < N; r++) { G.S = G.newState(); G.S.team = teamFor(s, pid, enterLv(pid)); const t = train(pid, { stubborn: A[3] === 'stubborn' }); b.push(t.battles); d.push(t.down); } } return pad(`${ms(b)} · ${mean(d).toFixed(0)}% down`, 24); }).join('')); }
if (mode === 'tune') { // tune <place> <N> <atk,..> <hp,..> <def,..>: mean over starters, and the worst starter, for each combination
  const [pid, n, ...ls] = A, N = +n, B = bossOf(pid), old = [B.atk, B.hp, B.def], [at, hp, df] = [0, 1, 2].map((i) => (ls[i] && ls[i] !== '-' ? ls[i].split(',').map(Number) : [old[i]])), pi = rank(pid), team = [];
  for (const u of (process.env.UNDER || '0,2,4,6').split(',').map(Number)) for (const s of STARTERS) { seed(4242 + u); for (let r = 0; r < N; r++) { G.S = G.newState(); G.S.bag = bagFor(pid); const lv = u ? Math.max(3, B.lv - u) : enterLv(pid); G.S.team = teamFor(s, pid, lv); if (u && !pi) G.S.team.push(G.makeMon('plain_1a', lv)); if (!u) train(pid); team.push([u, s, JSON.stringify(G.S)]); } }
  for (const a of at) for (const h of hp) for (const d of df) { Object.assign(B, { atk: a, hp: h, def: d }); seed(9); const w = {}; let tn = 0; for (const [u, s, j] of team) { G.S = JSON.parse(j); const q = boss(pid); if (!u) tn += q.turns; w[u + s] = (w[u + s] || 0) + (q.win ? 100 / N : 0); }
    console.log(`${pid} atk ${a} hp ${h} def ${d}: ` + (process.env.UNDER || '0,2,4,6').split(',').map(Number).map((u) => `${u ? '-' + u : 'trained'} ${STARTERS.map((s) => w[u + s].toFixed(0)).join('/')}`).join('   ') + `   turns ${(tn / 3 / N).toFixed(1)}`); }
}
if (mode === 'novice') {
  const N = +A[0] || 40, K = +A[1] || 8;
  console.log(`first place played by a beginner (40% random moves, potion only under 20%, switches at random): mean±SD over ${K} seeds of ${N}`);
  console.log(pad('starter', 10) + pad('first fight', 14) + pad('first 5 wild', 14) + pad('wild all', 12) + ['guardian: no training, starter alone', 'starter + 1 catch, 5 fights', 'team of 3, trained'].map((x) => pad(x, 38)).join(''));
  for (const s of STARTERS) { const c = [[], [], [], [], [], []];
    for (let k = 0; k < K; k++) { seed(77 * (k + 1)); const w = [0, 0, 0, 0, 0, 0], n = [0, 0, 0, 0, 0, 0], a1 = G.PLANETS.verda.areas[0]; const hit = (i, x) => { n[i]++; if (x) w[i]++; };
      for (let r = 0; r < N; r++) {
        const fresh = () => { G.S = G.newState(); G.S.team = [G.makeMon(s, 5)]; G.S.bag = { potion: 6 }; };
        fresh(); hit(3, boss('verda', { pol: 'novice' }).win);
        fresh(); for (let i = 0; i < 5; i++) { const q = G.weighted(a1.spawns), f = G.makeWild(q.sp, G.randInt(q.lvMin, q.lvMax)), win = fight([f], 'wild', { pol: 'novice' }).win; if (i === 0) hit(0, win); hit(1, win); if (win) breath(); if (!G.teamAlive()) G.healAll(); if (i === 2) G.addMon(G.makeMon(q.sp, f.lv)); }
        hit(4, boss('verda', { pol: 'novice' }).win);
        fresh(); const t = train('verda', { pol: 'novice' }); w[2] += t.wins; n[2] += t.battles; hit(5, boss('verda', { pol: 'novice' }).win);
      } w.forEach((x, i) => c[i].push((100 * x) / n[i])); }
    console.log(pad(s, 10) + pad(ms(c[0]), 14) + pad(ms(c[1]), 14) + pad(ms(c[2]), 12) + [3, 4, 5].map((i) => pad(ms(c[i]), 38)).join('')); }
}
if (mode === 'journey') {
  const K = +A[0] || 10, tot = {};
  for (const s of STARTERS) for (let k = 0; k < K; k++) { seed(31 * (k + 1)); G.S = G.newState(); G.S.team = [G.makeMon(s, 5)]; G.S.bag = { potion: 6 };
    const visit = (pid) => { const c0 = G.S.coins, l0 = G.S.team[0].lv; clock.t = 0; const bf = bagFor(pid); for (const k in bf) G.S.bag[k] = Math.max(G.S.bag[k] || 0, bf[k]); const t = train(pid); let tries = 0, q; do { q = boss(pid); clock.t += 40; tries++; } while (!q.win && tries < 9); if (q.win) G.S.flags['boss_' + pid] = 1;
      if (G.S.team.length > 5) G.S.team.sort((a, b) => b.lv - a.lv); const el = G.PLANETS[pid].el, L = Math.max(5, bossOf(pid).lv - 3), add = [G.makeMon(evolved(el + '_2a', L), L), G.YOUNG_OF[pid] && G.makeMon(G.YOUNG_OF[pid], L)].filter(Boolean); add.forEach((m) => { if (G.S.team.length < 6) G.S.team.push(m); });
      const o = tot[pid] = tot[pid] || { b: [], m: [], c: [], l: [], l0: [], tr: [], y: [] }; o.b.push(t.battles); o.m.push(clock.t / 60); o.c.push(G.S.coins - c0); o.l0.push(l0); o.l.push(G.S.team[0].lv); o.tr.push(tries); (o.first = o.first || {})[s] = ((o.first || {})[s] || 0) + (tries === 1 && q.win ? 100 / K : 0); o.y.push(G.S.team[G.S.team.length - 1].lv); };
    STORY.forEach(visit); const story = JSON.stringify(G.S); ALL.filter((p) => !STORY.includes(p)).forEach((pid) => { G.S = JSON.parse(story); const lv = enterLv(pid); G.S.team = teamFor(s, pid, lv); visit(pid); }); }
  console.log(`one continuous run per seed, 3 starters × ${K} seeds; minutes = battles on screen + ${WALK}s walking per battle (dialogue, quests, catching, menus not counted); the team is never rearranged: the first six creatures stay; outer places entered with the team of their unlock level`);
  console.log(pad('place', 10) + ['battles', 'minutes', 'lead enters', 'lead leaves', 'youngest', 'tries', 'coins', 'first try % moss/tide/flame'].map((x) => pad(x, 13)).join('')); let B = 0, M = 0, C = 0, OB = 0, OM = 0;
  for (const p of ALL) { const o = tot[p]; console.log(pad(p, 10) + [ms(o.b), ms(o.m), ms(o.l0), ms(o.l), ms(o.y), ms(o.tr, 1), ms(o.c), STARTERS.map((s) => o.first[s].toFixed(0)).join('/')].map((x) => pad(x, 13)).join('')); if (STORY.includes(p)) { B += mean(o.b); M += mean(o.m); C += mean(o.c); } else { OB += mean(o.b); OM += mean(o.m); } }
  console.log(`story: ${B.toFixed(0)} battles, ${(M / 60).toFixed(1)} h, ${C.toFixed(0)} coins from battles · six outer places: ${OB.toFixed(0)} battles, ${(OM / 60).toFixed(1)} h`);
}
if (mode === 'el') {
  const N = +A[0] || 6, L = +A[1] || 60, E = Object.keys(G.ELS); console.log(`type chart (attack: strong/weak against · defence: hurt by/resists · score = average log2 multiplier dealt minus taken over the 14 elements)`);
  const score = {}; for (const e of E) { const s = E.filter((d) => G.typeMult(e, [d]) > 1), w = E.filter((d) => G.typeMult(e, [d]) < 1), h = E.filter((a) => G.typeMult(a, [e]) > 1), r = E.filter((a) => G.typeMult(a, [e]) < 1); score[e] = (s.length - w.length - h.length + r.length) / 14; console.log(`  ${pad(e, 6)} attack ${s.length}/${w.length}  defence ${h.length}/${r.length}  score ${score[e].toFixed(2)}  strong: ${s.join(' ')} | hurt by: ${h.join(' ')}`); }
  const sum = (sp) => Object.values(G.SPECIES[sp].base).reduce((a, b) => a + b, 0), isL = (id) => /^legend/.test(id) || G.SPECIES[id].legend, ids = Object.keys(G.SPECIES);
  const stage = (id) => (isL(id) ? 'legend' : /_4x$/.test(id) ? 'guardian' : /_4a$/.test(id) ? 'young' : !G.SPECIES[id].evo ? 'final (line ' + id.split('_')[1][0] + ')' : 'stage ' + id.slice(-1)); const tb = {}; ids.forEach((id) => { const k = stage(id); (tb[k] = tb[k] || []).push([id, sum(id)]); });
  console.log('base totals per stage: ' + Object.keys(tb).sort().map((k) => `\n  ${pad(k, 16)} n=${pad(tb[k].length, 3)} ${ms(tb[k].map((x) => x[1]))}  range ${Math.min(...tb[k].map((x) => x[1]))}–${Math.max(...tb[k].map((x) => x[1]))}`).join(''));
  const F = ids.filter((id) => !G.SPECIES[id].evo && !isL(id) && !/_4x$/.test(id)), X = A[2] === 'all' ? ids.filter((id) => !G.SPECIES[id].evo && !F.includes(id)) : [], P = F.concat(X), K = 5, win = {}; P.forEach((p) => { win[p] = Array(K).fill(0); });
  const el14 = {}; let turns = 0, fights = 0;
  const mk = (sp) => { const m = G.makeMon(sp, L); m.iv = 16; m.nat = 'n0'; m.hp = G.statsOf(m).hp; return m; };
  // both sides play best damage; the player side is alternated so that nobody keeps the first seat
  const duel = (a, b) => { const x = mk(a), y = mk(b); G.S = G.newState(); G.S.team = [x]; const bt = G.Battle.create({ kind: 'trainer', foes: [y], noLink: true, noFoeLink: true, noPendant: true, linkDemo: false }); bt.start(); let n = 0; const best = (m, f) => { const v = m.moves.map((q) => expect(m, q, f)); return v.indexOf(Math.max(...v)); };
    while (!bt.over && n++ < 80) { const save = y.moves, i = best(y, x); y.moves = save[i] && expect(y, save[i], x) > 0 ? [save[i]] : save; bt.turn({ t: 'move', i: best(x, y) }); y.moves = save; } turns += bt.turnNo; fights++; return bt.result ? (bt.result.win ? 1 : 0) : 0.5; };
  for (let k = 0; k < K; k++) { seed(500 + k); for (const a of P) for (const b of F) { if (a === b) continue; let w = 0; for (let r = 0; r < N; r++) w += r % 2 ? duel(a, b) : 1 - duel(b, a); win[a][k] += w / N / (F.length - (F.includes(a) ? 1 : 0)); } }
  console.log(`\nround robin of ${F.length} final forms at Lv${L}, ${N} duels per ordered pair and seed, ${K} seeds; ${(turns / fights).toFixed(1)} turns per duel`);
  const rows = P.map((p) => [p, mean(win[p]) * 100, sd(win[p]) * 100]).sort((a, b) => b[1] - a[1]); const elR = E.map((e) => { const f = F.filter((p) => G.SPECIES[p].el[0] === e); return [e, ...[0, 1].map((q) => (q ? sd : mean)(win[f[0]].map((_, k) => 100 * mean(f.map((p) => win[p][k]))))), f.length, f.map((p) => `${p} ${(100 * mean(win[p])).toFixed(0)}`).join('  ')]; }).sort((a, b) => b[1] - a[1]);
  elR.forEach((r) => console.log(`  ${pad(r[0], 7)} ${r[1].toFixed(1)}±${r[2].toFixed(1)}   ${r[4]}`)); console.log('species: ' + rows.map((r) => `${r[0]} ${r[1].toFixed(0)}±${r[2].toFixed(1)} (${sum(r[0])})`).join(' · '));
}
if (mode === 'moves') { // value of one use, in power: hits x accuracy plus what its effects are worth
  const V = { burn: 22, poison: 22, para: 28, sleep: 34 }, val = (M) => { let p = M.pow * ((M.acc || 100) / 100); for (const f of M.fx || []) { const c = (f.ch == null ? 100 : f.ch) / 100; if (f.k === 'multi') p *= ((f.min || 2) + (f.max || 5)) / 2; else if (f.k === 'status') p += V[f.s] * c; else if (f.k === 'stage') p += (f.to === 'self' ? 1 : -1) * f.n * 16 * c; else if (f.k === 'flinch') p += 15 * c; else if (f.k === 'crit') p *= 1.09; else if (f.k === 'drain') p += M.pow * (f.pct || 50) / 200; else if (f.k === 'recoil') p -= M.pow * (f.pct || 25) / 200; } if (M.pri > 0) p += 12; return p; };
  const list = Object.values(G.MOVES).filter((m) => m.pow > 0), line = (pp) => 40 + (35 - Math.min(35, pp)) * 2.1, rows = list.map((m) => [m, val(m), val(m) - line(m.pp)]), s = sd(rows.map((r) => r[2])), a = mean(rows.map((r) => r[2]));
  console.log(`${list.length} damaging moves; value minus the line (40 at 35 uses → 103 at 5 uses): mean ${a.toFixed(1)}, SD ${s.toFixed(1)}. Beyond 1.8 SD:`); rows.filter((r) => Math.abs(r[2] - a) > 1.8 * s).sort((x, y) => y[2] - x[2]).forEach(([m, v, d]) => console.log(`  ${pad(m.id, 16)} pow ${m.pow} acc ${m.acc} uses ${m.pp} value ${v.toFixed(0)} off ${(d - a).toFixed(0)}  ${(m.fx || []).map((f) => `${f.k}${f.s || f.stat || ''}${f.n || ''}${f.ch ? '@' + f.ch : ''}`).join(' ')}`));
  const byEl = {}; rows.forEach(([m, v]) => { (byEl[m.el] = byEl[m.el] || []).push(v); }); console.log('per element: ' + Object.keys(byEl).map((e) => `${e} n${byEl[e].length} mean ${mean(byEl[e]).toFixed(0)} best ${Math.max(...byEl[e]).toFixed(0)}`).join(' · '));
}
if (mode === 'catch') {
  const per = (p, n) => { let miss = 1; for (let i = 0; i < n; i++) miss *= 1 - Math.min(1, p + 0.08 * i); return 1 - miss; };
  console.log('basic capsule: chance of one throw at full / half / 15% HP → chance within 3 throws at half HP. common ≥150, uncommon 90–149, rare <90 (rate)');
  for (const pid of ALL) { const g = { common: [], uncommon: [], rare: [] }; G.PLANETS[pid].areas.forEach((a) => a.spawns.forEach((x) => { const r = G.SPECIES[x.sp].rate || 120, k = r >= 150 ? 'common' : r >= 90 ? 'uncommon' : 'rare'; const m = G.makeWild(x.sp, Math.round((x.lvMin + x.lvMax) / 2)), mx = G.statsOf(m).hp; g[k].push([1, 0.5, 0.15].map((h) => { m.hp = mx * h; return G.catchChance(m, 1, 0); })); }));
    console.log(pad(pid, 8) + Object.keys(g).map((k) => pad(`${k}: ` + (g[k].length ? [0, 1, 2].map((i) => (100 * mean(g[k].map((x) => x[i]))).toFixed(0)).join('/') + ' → ' + (100 * mean(g[k].map((x) => per(x[1], 3)))).toFixed(0) + '%' : '-'), 32)).join('')); }
}
if (mode === 'side') {
  const N = +A[0] || 20, K = +A[1] || 5, P = G.pendants;
  const have = (pid) => P.SETS.filter((s) => s.id !== 'guest' && Object.values(G.PLANETS).some((p) => p.el === s.id && (p.outer ? rank(p.id) < rank(pid) : STORY.indexOf(p.id) < rank(pid)))), dress = (m, pid, lv) => { const h = have(pid), s = h.find((x) => G.SPECIES[m.sp].el.includes(x.id)) || h.sort((a, b) => b.tier - a.tier)[0]; if (s) m.pd = ['c', 'r', 't'].map((k) => P.make(`${s.id}_${k}`, lv)); };
  const CASES = [['plain', () => ({})], ['link', () => ({ link: 1 })], ['pend Lv3', (p) => { G.S.team.forEach((m) => dress(m, p, 3)); return { pend: 1 }; }], ['pend Lv5', (p) => { G.S.team.forEach((m) => dress(m, p, 5)); return { pend: 1 }; }], ['both Lv5', (p) => { G.S.team.forEach((m) => dress(m, p, 5)); return { pend: 1, link: 1 }; }]];
  for (const under of [0, 4]) { console.log(`\n${under ? under + ' levels under' : 'trained'}: guardian win %, 3 starters × ${K} seeds × ${N}\n` + pad('place', 9) + CASES.map((c) => pad(c[0], 11)).join('')); const tot = CASES.map(() => []);
    for (const pid of ALL) { const col = CASES.map(() => []); for (let k = 0; k < K; k++) { const w = CASES.map(() => 0); for (const s of STARTERS) { seed(900 * (k + 1) + rank(pid)); for (let r = 0; r < N; r++) { G.S = G.newState(); STORY.slice(0, rank(pid)).forEach((q) => { G.S.flags['boss_' + q] = 1; }); G.S.bag = bagFor(pid); G.S.team = teamFor(s, pid, under ? Math.max(3, bossOf(pid).lv - under) : enterLv(pid)); if (under && !rank(pid)) G.S.team.push(G.makeMon('plain_1a', bossOf(pid).lv - under)); if (!under) train(pid); const base = JSON.stringify(G.S); CASES.forEach((c, i) => { G.S = JSON.parse(base); G.S.link = { g: 0, seen: {} }; if (boss(pid, c[1](pid)).win) w[i]++; }); } } w.forEach((x, i) => col[i].push((100 * x) / (3 * N))); }
      col.forEach((c, i) => tot[i].push(mean(c))); console.log(pad(pid, 9) + col.map((c) => pad(ms(c), 11)).join('')); } console.log(pad('mean', 9) + tot.map((t) => pad(mean(t).toFixed(1), 11)).join('')); }
}
if (mode === 'tower') {
  const N = +A[0] || 30, src = fs.readFileSync(path.join(root, 'js/tower.js'), 'utf8'), lvl = /return Math\.min\(100, Math\.round\((.+?)\)\)/.exec(src)[1], coin = /const coins = (.+?);/.exec(src)[1];
  const ids = Object.keys(G.SPECIES).filter((id) => !/_4x$/.test(id)), bossIds = Object.keys(G.SPECIES).filter((id) => /_4x$/.test(id)); seed(5); console.log(`tower climbs from floor 1 with a story team, ${N} climbs per row (level formula ${lvl}, coins ${coin})`);
  for (const L of [15, 25, 35, 45, 55, 65, 80]) { const fl = [], cs = [], mi = []; for (let r = 0; r < N; r++) { G.S = G.newState(); const pi = Math.min(6, Math.floor(L / 9)); G.S.team = teamFor(STARTERS[r % 3], STORY[pi], L); G.S.bag = {}; clock.t = 0; let n = 1, c = 0; for (; n < 60; n++) { const lv = Math.min(100, Math.round(new Function('n', 'return ' + lvl)(n))), tier = n >= 18 ? 'c' : n >= 8 ? 'b' : 'a', pool = ids.filter((id) => id.endsWith(tier)); const foes = n % 10 === 0 ? [G.makeMon(G.pick(bossIds), Math.min(100, lv + 3))] : Array.from({ length: n < 5 ? 1 : n < 15 ? 2 : 3 }, () => G.makeMon(G.pick(pool), lv)); const w0 = G.S.coins; if (!fight(foes, 'tower').win) break; breath(); c += new Function('n', 'return ' + coin)(n) + G.S.coins - w0; } fl.push(n - 1); cs.push(c); mi.push(clock.t / 60); }
    console.log(`  team Lv${L}: floors ${ms(fl)}  coins ${ms(cs)}  minutes ${ms(mi)}  coins/hour ${((60 * mean(cs)) / mean(mi)).toFixed(0)}`); }
}
