// The 118 companion spots (js/x_follow.js) against everything else that takes clicks in their area: portals, people, ores, the
// guardian, each other; and the ground they stand on.   node tests/x_spot_check.mjs      prints every clash; exit code 1 if any
import { fileURLToPath } from 'node:url';
// runs in the page, on any save. ext: also entries other modules show right now ({id,x,y,hw,h,label} per area)
export function spotCheck(ext) {
  const c = document.createElement('canvas').getContext('2d'), F = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif', bad = [];
  const wide = (t, size) => { c.font = `${size}px ${F}`; return c.measureText(t).width; };
  const box = (n, x, y, hw, h) => ({ n, x0: x - hw, x1: x + hw, y0: y - h, y1: y + 12 }), pill = (n, t, x, y, size) => { const w = Math.max(wide(t, size), t.length * size * 0.9) + 14; return { n, x0: x - w / 2, x1: x + w / 2, y0: y - (size + 8) / 2, y1: y + (size + 8) / 2 }; };
  const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  const TALL = { moss: 84, tide: 62, flame: 54, bolt: 76, rock: 44, gale: 62, star: 30, brawl: 104, shade: 84, gear: 62, venom: 56, chime: 46, plain: 26, frost: 36 };
  const HW = { moss: 42, tide: 36, flame: 56, bolt: 42, rock: 38, gale: 62, star: 42, brawl: 40, shade: 34, gear: 32, venom: 46, chime: 38, plain: 58, frost: 42 };
  // what a spot takes at (x, y): its click box and its name, for each of its states
  const spotBoxes = (s, x, y) => { const L = []; for (const k of s.k) { const h = s.pool ? 36 : TALL[k]; L.push(box('box', x, y, s.pool ? 36 : HW[k] - 6, h), pill('label', s.n, x, y - h - 8, 12)); } if (s.nook) L.push(box('door', x, y, 34, 88), pill('door label', '隐秘角落', x, y - 96, 12)); return L; };
  const objects = (P, a) => {
    const L = []; for (const e of a.exits) { L.push(Object.assign(box('portal', e.x, e.y, 38, 92), { exit: e }), pill('portal label', e.label || (e.to === 'ship' ? '返回萤火号' : '前往 ' + P.areas.find((q) => q.id === e.to).name), e.x, e.y - 98, 14)); }
    for (const n of a.npcs) L.push(box('person ' + n.name, n.x, n.y, 26, 72), pill('name ' + n.name, n.name, n.x, n.y - 80, 12)); for (const o of a.ores || []) L.push(Object.assign(box('ore', o.x, o.y, 22, 40), { ore: o }));
    if (a.boss) { const z = ((G.SPECIES[a.boss.sp].look || {}).scale || 1) * 130; L.push(box('guardian', a.boss.x, a.boss.y, Math.max(30, z * 0.45), z + 10), pill('guardian label', `首领 · ${a.boss.name}  Lv.${a.boss.lv}`, a.boss.x, a.boss.y - z - 22, 14)); }
    for (const e of (ext && ext[a.id]) || []) { L.push(box('ext ' + e.id, e.x, e.y, e.hw, e.h)); if (e.label) L.push(pill('ext label ' + e.id, e.label, e.x, e.y - e.h - 8, 12)); } return L;
  };
  // every reason why the spot may not stand at (x, y)
  const why = (s, x, y, others) => {
    const P = G.PLANETS[s.pid], a = P.areas.find((q) => q.id === s.area), O = objects(P, a), B = spotBoxes(s, x, y), out = [], walk = a.walk || { x0: 40, y0: 320, x1: 920, y1: 570 }, N = G.terrain.get(a.id, walk).nav, from = a.exits[0];
    for (const o of O) { const b = B.find((q) => hit(q, o)); if (b) out.push(`${b.n} on ${o.n}`); }
    for (const q of others || []) if (q !== s && spotBoxes(q, q.x, q.y).some((u) => B.some((v) => hit(u, v)))) out.push('on spot ' + q.id);
    if (B.some((b) => b.x0 < 4 || b.x1 > 956)) out.push('cut off at the edge');
    // where the pilot is sent (either side) and where he may be led: reachable, and not onto a portal or an ore
    const hw = (s.pool ? 36 : Math.max(...s.k.map((k) => HW[k] - 6))) + 20, near = (p) => N.nearest(Math.max(walk.x0, Math.min(walk.x1, p)), y + 2, from), side = [near(x - hw), near(x + hw)], good = side.filter((q, i) => Math.hypot(q.x - (x + (i ? hw : -hw)), q.y - y - 2) < 30);
    if (!good.length && !s.k.includes('frost')) out.push('nowhere to stand beside it'); for (const q of side) { if (a.exits.some((e) => Math.hypot(e.x - q.x, e.y - q.y) < 44)) out.push('the pilot would stand in a portal'); if ((a.ores || []).some((e) => Math.hypot(e.x - q.x, e.y - q.y) < 31)) out.push('the pilot would take an ore'); }
    if (a.exits.some((e) => Math.hypot(e.x - x, e.y - y) < 80)) out.push('right in front of a portal');
    if (!s.pool && !s.k.includes('frost') && !N.free(x, y)) out.push('not on walkable ground'); return [...new Set(out)];
  };
  const all = Object.values(G.follow.SPOTS).flat(); for (const s of all) { const w = why(s, s.x, s.y, G.follow.SPOTS[s.area]); if (w.length) bad.push({ id: s.id, n: s.n, x: s.x, y: s.y, w }); }
  window.__why = why; return { n: all.length, bad };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { launch, PREP } = await import('./play_lib.mjs'), T = await launch(); await T.boot(PREP); const r = await T.ev(spotCheck); await T.close();
  r.bad.forEach((b) => console.log(b.id, b.n, `(${b.x}, ${b.y})`, b.w.join('; '))); console.log(`${r.n} spots checked, ${r.bad.length} with an overlap`); process.exit(r.bad.length ? 1 : 0);
}
