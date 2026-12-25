// Sweep for covered click targets. For every area it collects what each story module places there over all of its steps and in
// every chapter state, puts the things that can stand there at the same time side by side, and asks the scene's own hit test
// (through pointer moves) how much of each one still answers. Anything under LIMIT is listed; the list should be empty.
// Left out: letters that fly about, and the giant's flower bed, whose stone rim and bed are one thing in two entries.
// node tests/x_overlap.mjs [area ...] [--all]   (--all also prints pairs between LIMIT and 70 %)
import { launch, PREP } from './play_lib.mjs';
const LIMIT = 0.5, args = process.argv.slice(2), all = args.includes('--all'), only = args.filter((a) => a[0] !== '-');
const T = await launch(); await T.boot(PREP);
const areas = (await T.ev(() => G.allPlanets().flatMap((p) => G.PLANETS[p].areas.map((a) => [p, a.id])))).filter(([, a]) => !only.length || only.includes(a));
let bad = 0;
for (const [pid, aid] of areas) {
  await T.ev(([pid, aid]) => { G.ui.clear(); G.go('world', { planet: pid, area: aid, x: 480, y: 560 }); G.fx.clear && G.fx.clear(); }, [pid, aid]); await T.page.waitForTimeout(500);
  const rows = await T.ev(([pid, aid, LIMIT, all]) => {
    const S0 = JSON.stringify(G.S), ext = G.worldExt, st = G.worldState(), W = G.scenes.world, area = st.area, CORE = G.PLANET_ORDER, OUT = G.allPlanets().filter((p) => !CORE.includes(p));
    G.ui.clear();
    // chapter states: guardians beaten, and the step of chapter two on every planet
    const states = [['start', 0, -1], ['three guardians', 3, -1], ['chapter one done', 7, -1], ['chapter two, step 0', 7, 0], ['chapter two, step 1', 7, 1], ['chapter two, step 2', 7, 2], ['chapter two, step 3', 7, 3], ['chapter two done', 7, 4]];
    const seen = new Map(); // one record per (module, thing, place): the steps and states it appears in
    for (const [name, n, c2] of states) for (let k = 0; k <= 12; k++) for (const ca of [0, 1]) {
      const S = JSON.parse(S0), f = S.flags; CORE.forEach((p, i) => { if (i < n) f['boss_' + p] = 1; else delete f['boss_' + p]; }); OUT.forEach((p) => { if (n === 7) f['boss_' + p] = 1; }); S.stats.wins = 99;
      if (c2 >= 0) { S.c2_state = { v: 1, open: 1, call: 2, p: {}, atlas: {}, phase: 0, aid: {}, won: 0, name: '晚灯' }; CORE.forEach((p) => { S.c2_state.p[p] = { s: c2, n: 0 }; }); if (c2 === 4) f.c2_done = 1; }
      S.awaken = { q: { moss: Math.min(k, 3), tide: Math.min(k, 3), flame: Math.min(k, 3) }, n: {}, got: {} };
      S.ta_tales = {}; ['v1', 'v2', 'm1', 'm2', 'p1', 'p2', 'v3', 'm3', 'p3'].forEach((id) => { S.ta_tales[id] = { s: k }; });
      f.tb_tales = {}; ['v1', 'v2', 'v3', 't1', 't2', 't3'].forEach((id) => { f.tb_tales[id] = { s: k }; });
      f.tc_s = { c: k, ca, p: k, w: k, h: k, r: k };
      f.lg_bell_step = k; f.lg_mantis_st = { step: k, mark: {} }; f.lg_ray_st = { step: k, sight: {}, part: {} }; f.lg_apex_st = { arc: k > 0 ? 1 : 0, done: Math.min(7, k), tries: {} };
      f.lg_tort_st = { step: k, fs: {}, found: [], site: aid, mv: Date.now() + 1e9, tries: 0, grow: 1, wins: 0, raid: 0, away: 0, here: ca, hv: 0 };
      G.S = S; const r = S.x_rivals || S.rv || null; if (G.rivals && G.rivals.state) { try { const q = G.rivals.state(); q.rival = Math.min(k, 8); q.crew.s = Math.min(k, 4); q.crew.met = 1; } catch (e) { /* module without that view */ } }
      ext.forEach((fn, mod) => { let L = []; try { L = fn(pid, aid, area) || []; } catch (e) { L = []; } for (const e of L) {
        if (!e || e.low || /^tc_letter|^lg_tort_base$/.test(e.id) || !e.onClick || (e.hw || 26) < 1 || (e.h || 72) < 2) continue; const key = [mod, e.id, Math.round(e.x / 6), Math.round(e.y / 6)].join('|'); let q = seen.get(key); if (!q) seen.set(key, (q = { mod, id: e.id, label: e.label || '', x: e.x, y: e.y, hw: e.hw || 26, h: e.h || 72, at: new Set(), st: new Set() })); q.at.add(name + '/' + k + '/' + ca); q.st.add(name);
      } });
    }
    G.S = JSON.parse(S0);
    const things = [...seen.values()].filter((e) => e.x > 0 && e.x < 960); st.c.wild = []; st.lab = {}; const ores = area.ores; area.ores = [];
    const HGT = G.terrain.HGT, scenery = st.T.ents.filter((q) => HGT[q.k]).map((q) => ({ id: q.k, x: q.x, y: q.y, hw: HGT[q.k][0] * 0.6 * (q.s || 1), h: HGT[q.k][1] * 0.8 * (q.s || 1) }));
    // a point of a thing counts when a click there reaches it and nothing drawn in front stands over it (people and creatures are narrower than their click box)
    const share = (e, list, kind) => { G.worldExt = [() => list]; const front = base.concat(list, scenery).filter((q) => q !== e && q.ref !== e.ref || (q !== e && !q.ref)).filter((q) => q.y > e.y + 0.5 && !same(q, e) && q.x + q.hw > e.x - e.hw && q.x - q.hw < e.x + e.hw); let hit = 0, n = 0;
      for (let y = Math.max(44, e.y - e.h + 3); y <= e.y; y += 7) for (let x = e.x - e.hw * 0.8; x <= e.x + e.hw * 0.8; x += 6) { n++; if (front.some((q) => Math.abs(x - q.x) <= q.hw * 0.8 && y >= q.y - q.h && y <= q.y)) continue; W.pointer('move', x, y); const h = st.hover; if (h && h.kind === (kind || 'ext') && (h.ref === e.ref || h.ref === e)) hit++; } return n ? hit / n : 1; };
    const same = (a, b) => Math.abs(a.x - b.x) <= 6 && Math.abs(a.y - b.y) <= 8; // laid on the same spot on purpose: the front one speaks for both
    const base = (area.npcs || []).map((n) => ({ ref: n, kind: 'npc', id: n.id, label: n.name, x: n.x, y: n.y, hw: 26, h: 72 })).concat(area.boss ? [{ ref: area.boss, kind: 'boss', id: 'boss', label: area.boss.name, x: area.boss.x, y: area.boss.y, hw: 40, h: 90 }] : [], (area.exits || []).map((x) => ({ ref: x, kind: 'exit', id: 'exit', label: x.label || x.to, x: x.x, y: x.y, hw: 38, h: 92 })));
    const out = [], say = (e, s, by, st) => out.push([Math.round(s * 100), `${e.id} ${e.label} (${Math.round(e.x)},${Math.round(e.y)})`, by, st]); const lim = all ? 0.7 : LIMIT;
    for (const b of base) { const s = share(b, [], b.kind); if (s < lim) say(b, s, 'residents, guardian or exits', 'always'); }
    for (const e of things) {
      if (base.some((b) => same(b, e))) continue;
      const s = share(e, [e]); if (s < lim) say(e, s, base.filter((b) => Math.abs(b.x - e.x) < b.hw + e.hw).map((b) => b.id + ' ' + b.label).join(' + ') || 'scenery', [...e.st][0]);
      for (const b of base) if (Math.abs(b.x - e.x) < b.hw + e.hw) { const q = share(b, [e], b.kind); if (q < lim) say(b, q, `${e.id} ${e.label} (${Math.round(e.x)},${Math.round(e.y)})`, [...e.st][0]); }
      { const L = things.filter((f) => f !== e && !same(e, f) && Math.abs(f.x - e.x) < f.hw + e.hw && [...f.at].some((a) => e.at.has(a))), at = [...e.at].map((a) => [a, L.filter((f) => f.at.has(a))]).filter((q) => q[1].length > 1); // several neighbours at once
        let worst = null; for (const [a, l] of at) { const q = share(e, [e, ...l]); if (!worst || q < worst[0]) worst = [q, l, a]; } if (worst && worst[0] < lim) say(e, worst[0], worst[1].map((f) => `${f.id} (${Math.round(f.x)},${Math.round(f.y)})`).join(' + '), worst[2]); }
      for (const f of things) {
        if (f === e || Math.abs(f.x - e.x) >= f.hw + e.hw || same(e, f)) continue; // within one module only things of the same step count; two modules move on independently of each other
        const when = f.mod === e.mod ? (f.id === e.id ? null : [...e.at].find((a) => f.at.has(a))) : [...e.st].find((a) => f.st.has(a)); if (!when) continue;
        const q = share(e, [e, f]); if (q < lim) say(e, q, `${f.id} ${f.label} (${Math.round(f.x)},${Math.round(f.y)})`, when);
      }
    }
    area.ores = ores; G.worldExt = ext; return { out, n: things.length };
  }, [pid, aid, LIMIT, all]);
  console.log(`${aid}: ${rows.n} placed things`); rows.out.sort((a, b) => a[0] - b[0]).forEach((r) => { if (r[0] < LIMIT * 100) bad++; console.log(`  ${r[0]} %  ${r[1]}   under   ${r[2]}   [${r[3]}]`); });
}
console.log(T.errs.length ? 'errs ' + T.errs.slice(0, 5).join('\n') : 'errs []'); console.log(bad ? `${bad} covered` : 'nothing covered');
await T.close(); process.exit(bad ? 1 : 0);
