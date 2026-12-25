// A player at the pendant forge: forge every piece of every pattern, then press 重刻 on each many times through the real buttons.
// Reports which sub stats each piece showed, how many presses the wanted stat took, and what a player with a normal purse can afford.
//   node tests/pendant_recut_walk.mjs [presses per piece]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), N = +process.argv[2] || 40;
const { launch, PREP } = await import('./play_lib.mjs');
const T = await launch(); let bad = 0; const errs = []; T.page.on('pageerror', (e) => errs.push(String(e)));
try {
  await T.boot(PREP);
  await T.ev(() => { const S = G.S; Object.keys(G.S.flags).forEach(() => {}); Object.keys(G.PLANETS).forEach((id) => { S.flags['boss_' + id] = 1; }); S.coins = 5e7; G.pendants.SETS.forEach((s) => { S.bag[s.ore] = 999; }); S.bag.pd_shard = 999; });
  await T.ev(() => G.pendants.open()); await T.page.waitForTimeout(600);
  const sets = await T.ev(() => G.pendants.SETS.map((s) => ({ id: s.id, name: s.name })));
  const press = (label, i) => T.ev(([label, i]) => { const b = [...document.querySelectorAll('.pd-card .btn')].filter((x) => x.textContent === label)[i || 0]; if (!b || b.disabled) return false; b.click(); return true; }, [label, i]);
  const tab = (t) => T.ev((t) => { [...document.querySelectorAll('.pd-top .tab')].find((x) => x.textContent === t).click(); }, t);
  for (const s of sets) {
    await tab('打制'); await T.ev((n) => { [...document.querySelectorAll('.pd-it b')].find((x) => x.textContent === `「${n}」`).closest('button').click(); }, s.name);
    for (let i = 0; i < 3; i++) if (!(await press('打制', i))) { bad++; console.log('FAIL cannot forge', s.id, i); }
    await tab('打磨与熔炼');
    for (const k of 'crt') {
      const id = s.id + '_' + k;
      const r = await T.ev(async ([id, N]) => {
        const P = G.pendants, p = G.S.pd_.bag.find((q) => q.id === id), main = P.pieceOf(id)[1], name = P.pieceOf(id)[0];
        [...document.querySelectorAll('.pd-it')].find((b) => b.querySelector('b').firstChild.textContent === name).click();
        const seen = { [p.sub]: 1 }, shown = [], seq = [p.sub]; let same = 0, firstSpa = p.sub === 'spa' ? 0 : -1;
        for (let i = 1; i <= N; i++) { const before = p.sub; const b = [...document.querySelectorAll('.pd-card .btn')].find((x) => x.textContent === '重刻'); if (!b || b.disabled) return { err: 'no button at press ' + i }; b.click(); if (p.sub === before) same++; seen[p.sub] = (seen[p.sub] || 0) + 1; seq.push(p.sub); if (p.sub === 'spa' && firstSpa < 0) firstSpa = i; const t = document.querySelector('.pd-card .pd-sub'); shown.push(t ? t.textContent.trim() : ''); }
        const label = document.querySelector('.pd-card .pd-sub').textContent; const stat = { hp: '体力', atk: '攻击', def: '防御', spa: '特攻', spd: '特防', spe: '速度' };
        const round = new Set(seq.slice(0, 5)).size === 5, hint = [...document.querySelectorAll('.pd-card .pd-tx div')].some((d) => /会换成：/.test(d.textContent)); return { main, seen, same, firstSpa, round, hint, labelOk: label.includes(stat[p.sub]), kept: G.S.pd_.bag.includes(p) };
      }, [id, N]);
      const want = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'].filter((x) => x !== r.main), miss = r.err ? ['?'] : want.filter((x) => !r.seen[x]);
      const flag = r.err || miss.length || r.same || !r.labelOk || r.seen[r.main] || !r.round || !r.hint || r.firstSpa > 4;
      if (flag) bad++;
      console.log((flag ? 'FAIL ' : 'ok   ') + id.padEnd(9) + ' main ' + r.main + '  ' + (r.err || `seen ${want.map((x) => x + ':' + (r.seen[x] || 0)).join(' ')}  first 特攻 at press ${r.main === 'spa' ? '— (main stat)' : r.firstSpa}`));
    }
  }
  // what a normal player can afford: starting purse of an ordinary mid-game save
  const purse = await T.ev(() => { const P = G.pendants; return P.SETS.map((s) => { const c = P.cost.recut(s), k = P.cost.craft(s); return `${s.name}: 打制 矿×${k.ore}${k.any ? '+杂矿×' + k.any : ''} ${k.coins}币; 重刻 矿×${c.ore} ${c.coins}币`; }); });
  console.log(purse.join('\n'));
  await T.page.screenshot({ path: path.join(root, 'tests/shots/pendant_recut.png') });
} finally { await T.close(); }
console.log('page errors', errs.length, errs.slice(0, 3)); console.log(bad ? bad + ' PROBLEM(S)' : 'all fine'); process.exit(bad ? 1 : 0);
