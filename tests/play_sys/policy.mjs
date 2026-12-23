import { G } from './load.mjs';
export const els = (m) => G.SPECIES[m.sp].el;
const moveScore = (b, me, r) => { const M = G.MOVES[r.id]; if (!M || r.pp <= 0 || !(M.pow > 0)) return 0; const fxm = (M.fx || []).find((f) => f.k === 'multi'); return M.pow * b.moveMult(M.id) * (els(me).includes(M.el) ? 1.5 : 1) * ((M.acc || 100) / 100) * (fxm ? (fxm.min + fxm.max) / 2 : 1); };
export const atkScore = (b, m) => Math.max(0, ...m.moves.map((r) => moveScore(b, m, r)));
export function proc(evs) { for (const e of evs) if (e.t === 'emit') G.emit(e.name, e.data); }
// one decision of a sensible player: heal when low, switch if out of damaging PP, best-damage move, else any move
export function act(b, pol) {
  const me = b.active(), mx = b.maxHp(me), idx = G.S.team.indexOf(me);
  if (me.hp / mx < 0.3 && (pol.potionCap == null || (pol.potionUsed || 0) < pol.potionCap)) {
    const id = ['potion3', 'potion2', 'potion'].find((x) => G.itemCount(x) > 0 && b.canUseItemOn(x, me));
    if (id) { pol.potionUsed = (pol.potionUsed || 0) + 1; return b.turn({ t: 'item', id, target: idx }); }
  }
  if (pol.catch && b.canCatch() && pol.catch(b.foe(), b)) { const id = ['capsule3', 'capsule2', 'capsule'].find((x) => G.itemCount(x) > 0); if (id) return b.turn({ t: 'item', id }); }
  const sc = me.moves.map((r) => moveScore(b, me, r));
  if (Math.max(...sc) <= 0) { // no damaging PP: switch to a mon that has some
    let bi = -1, bs = 0; G.S.team.forEach((m, i) => { if (m.hp > 0 && i !== idx) { const s = atkScore(b, m); if (s > bs) { bs = s; bi = i; } } });
    if (bi >= 0 && b.canSwitchTo(bi)) { pol.noPPswitch = (pol.noPPswitch || 0) + 1; return b.turn({ t: 'switch', i: bi }); }
    const any = me.moves.findIndex((r) => r.pp > 0 && G.MOVES[r.id]); pol.noPP = (pol.noPP || 0) + 1;
    return b.turn({ t: 'move', i: any < 0 ? 0 : any });
  }
  return b.turn({ t: 'move', i: sc.indexOf(Math.max(...sc)) });
}
export function pickSwitch(b) { let bi = -1, bs = -1; G.S.team.forEach((m, i) => { if (m.hp <= 0) return; const s = atkScore(b, m) * G.statsOf(m).hp; if (s > bs) { bs = s; bi = i; } }); return bi; }
export function fight(opts, pol = {}) {
  const b = G.Battle.create(opts); proc(b.start()); let g = 0;
  while (!b.over && g++ < 500) { if (b.needSwitch) { proc(b.chooseSwitch(pickSwitch(b))); continue; } proc(act(b, pol)); }
  return { b, res: b.result, turns: b.turnNo, pol, stalled: g >= 500 };
}
