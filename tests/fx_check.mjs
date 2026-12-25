// Coverage and timing check of the battle move effects: node tests/fx_check.mjs
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const js = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'js'), ctx = { console, addEventListener() {}, document: { addEventListener() {} }, localStorage: { getItem() {}, setItem() {} } };
ctx.window = ctx; vm.createContext(ctx); ctx.LL = (zh) => zh; ctx.SF_LANG = 'zh';
for (const f of ['core.js', ...fs.readdirSync(js).filter((x) => x.startsWith('data_')), 'move_fx.js']) vm.runInContext(fs.readFileSync(path.join(js, f), 'utf8'), ctx, { filename: f });
const { MOVES, MoveFx } = ctx.G, ids = Object.keys(MOVES), tab = Object.keys(MoveFx.TABLE), bad = [];
const P = { x: 250, y: 430, size: 150 }, F = { x: 700, y: 300, size: 130 }, sig = new Map();
const missing = ids.filter((i) => !tab.includes(i)), extra = tab.filter((i) => !MOVES[i]);
let maxO = 0, maxS = 0;
for (const id of ids) {
  const m = MOVES[id], fx = MoveFx.make(id, m.el, m.cat, P, F), lim = m.pow >= 90 ? 1.5 : 1.1;
  if (m.pow >= 90) maxS = Math.max(maxS, fx.end); else maxO = Math.max(maxO, fx.end);
  if (fx.end > lim + 1e-9) bad.push(`${id} lasts ${fx.end.toFixed(2)} s`); if (fx.hit > fx.end) bad.push(id + ' impact after the end');
  const s = m.el + JSON.stringify(MoveFx.TABLE[id]); if (sig.has(s)) bad.push(`${id} looks like ${sig.get(s)}`); sig.set(s, id);
}
const used = new Set(Object.values(MoveFx.TABLE).flatMap((r) => r.slice(4).map((l) => l[0])));
console.log(`moves ${ids.length}, in table ${ids.length - missing.length}, missing [${missing}], unknown ids [${extra}]`);
console.log(`archetypes ${Object.keys(MoveFx.ARCH).length}, used ${used.size}, unused [${Object.keys(MoveFx.ARCH).filter((a) => !used.has(a))}]`);
console.log(`longest: ordinary ${maxO.toFixed(2)} s, pow >= 90 ${maxS.toFixed(2)} s; problems [${bad.join('; ')}]`);
process.exit(missing.length || extra.length || bad.length ? 1 : 0);
