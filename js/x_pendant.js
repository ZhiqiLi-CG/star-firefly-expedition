// 星萤远征 星佩: gear that a creature wears. Each creature has three sockets (核 / 环 / 尾); 小铆's forge in the hangar cuts
// pendants from planet ores, improves, re-cuts and melts them. Three pendants of one set give a bonus at 2 and at 3 pieces.
//
// Storage: a worn pendant lives on its creature, mon.pd = [core|null, ring|null, tail|null]; a spare one in G.S.pd_.bag.
//   pendant = { id: '<set>_<c|r|t>', lv: 1..5, sub: stat key }. Both fields are optional, so old saves simply have none.
// Stats:   G.statsOf is wrapped, so main and side stats count everywhere (panels, battles, damage).
// Effects: hook objects of the same form as ABILITY_FX in js/battle.js, handed to the engine through G.battleExt
//   (a list of (side, battle) => [{ kind, id, def: { name }, fx }], asked by sources(side)).
// Panel:   G.monDetailExt.push((mon, refresh) => node) adds the 星佩 block to the creature detail panel.
(function () {
  const G = window.G;
  const MAX = 5, SHARD = 'pd_shard';
  const SLOTS = [['c', '核'], ['r', '环'], ['t', '尾']];
  const STAT = { hp: '体力', atk: '攻击', def: '防御', spa: '特攻', spd: '特防', spe: '速度' };
  const SUBS = Object.keys(STAT);
  const MAIN = [0, 2, 2.4, 2.8, 3.2]; // main stat % at level 1, by tier; +0.4 per level
  const PRICE = [0, 150, 350, 700, 1200]; // coins for cutting, by tier
  const elName = (e) => (G.ELS[e] ? G.ELS[e].name : e);

  // ================================================================ effects
  // `x.def.v` is the pendant's number at its level, `x.def.key` keeps its memory apart from the ability's (x.mem is shared).
  const on = (side) => !!(side && side.mon && side.mon.hp > 0 && !side.captured);
  const chance = (p) => Math.random() * 100 < p;
  const once = (x, k) => { const id = x.def.key + (k || ''); if (x.mem[id]) return false; x.mem[id] = 1; return true; };          // once per stay on the field
  const battleOnce = new WeakMap();                                                                                               // battle -> set of "uid:key"
  const oncePerBattle = (x) => { let s = battleOnce.get(x.b); if (!s) battleOnce.set(x.b, (s = new Set())); const k = x.mon.uid + ':' + x.def.key; if (s.has(k)) return false; s.add(k); return true; };
  const rise = (x, stat, n) => { if (x.self.st[stat] >= 6) return; x.announce(); x.stage(x.self, stat, n); };
  const more = (v, p) => v * (1 + p / 100), less = (v, p) => v * (1 - p / 100);
  const foeEls = (x) => (x.foe.mon ? G.Battle.elsOf(x.foe.mon) : []);
  const turnsOut = (x) => x.b.turnNo - (x.mem.pd_in == null ? 0 : x.mem.pd_in); // 1 on the first turn after coming out
  // families
  const elUp = (el) => ({ tell: () => `${elName(el)}系招式更有力了！`, outPower: (x, v, M) => (M.el === el ? more(v, x.def.v) : v) });
  const elDown = (el) => ({ tell: () => `${elName(el)}系伤害被削弱了！`, inDamage: (x, v, M) => (M.el === el ? less(v, x.def.v) : v) });
  const outIf = (test, tell) => ({ tell, outPower: (x, v, M) => (test(x, M) ? more(v, x.def.v) : v) });
  const inIf = (test, tell) => ({ tell, inDamage: (x, v, M, mult) => (test(x, M, mult) ? less(v, x.def.v) : v) });
  const heal = (x, pct) => { if (x.hpFrac() < 1) { x.announce(); x.heal(pct / 100); } };
  const shield = (x, pct, label) => { const n = Math.max(1, Math.floor(x.maxHp() * pct / 100)); if (x.self.shield < n) { x.announce(); x.shield(n, label); } };
  const lowStat = (x) => ['atk', 'def', 'spa', 'spd', 'spe', 'acc'].find((k) => x.self.st[k] < 0);
  const best = (x) => { const s = G.statsOf(x.mon); return s.atk >= s.spa ? 'atk' : 'spa'; };

  // ================================================================ sets: one per kind of ore, three pendants each
  // piece: [name, main stat, value at Lv.1, value at Lv.5, text ({v} = value), hooks]; set bonus: [text, hooks] at 2 and 3 pieces
  const SETS = [];
  const addSet = (s) => { if (!SETS.some((o) => o.id === s.id)) SETS.push(Object.assign({ ore: 'ore_' + s.id }, s)); };
  [
    { id: 'moss', name: '慢芽', tier: 1, note: '长得慢的东西，不容易断。',
      c: ['露核坠', 'hp', 2, 4, '体力低于一半时，每回合结束恢复 {v}% 体力', { endTurn(x) { if (x.hpFrac() < 0.5) heal(x, x.def.v); } }],
      r: ['藤扣环', 'def', 20, 40, '被物理招式击中时，有 {v}% 几率提高 1 级防御（每次上场一次）', { hitBy(x, h) { if (on(x.self) && h.M.cat === 'phys' && !x.mem[x.def.key] && chance(x.def.v)) { once(x); rise(x, 'def', 1); } } }],
      t: ['落籽尾', 'spa', 3, 6, '苔系招式威力 +{v}%', elUp('moss')],
      two: ['登场时恢复 3% 体力', { enter(x) { heal(x, 3); } }],
      three: ['体力第一次低于 30% 时，恢复 10% 体力（每场一次）', { damaged(x) { if (x.hpFrac() < 0.3 && oncePerBattle(x)) heal(x, 10); } }] },
    { id: 'tide', name: '听潮', tier: 1, note: '把珠子贴在耳边，里面一直在涨潮。',
      c: ['珠核坠', 'spd', 10, 20, '每回合结束时，有 {v}% 几率解除自己的异常状态', { endTurn(x) { if (x.mon.status && chance(x.def.v)) { x.announce(); x.cure(); } } }],
      r: ['回澜环', 'hp', 5, 10, '受到的焰系伤害 -{v}%', elDown('flame')],
      t: ['逆流尾', 'spe', 3, 6, '潮系招式威力 +{v}%', elUp('tide')],
      two: ['每回合结束时恢复 1.5% 体力', { endTurn(x) { heal(x, 1.5); } }],
      three: ['体力全满时，回合结束会凝出一层水膜，可吸收相当于 5% 体力的伤害', { endTurn(x) { if (x.hpFrac() >= 1) shield(x, 5, '水膜'); } }] },
    { id: 'venom', name: '泥灯', tier: 2, note: '沼泽里的灯是会眨眼的。',
      c: ['鼓泡坠', 'hp', 10, 18, '被物理招式击中时，有 {v}% 几率让对手中毒', { hitBy(x, h) { if (h.M.cat === 'phys' && x.canInflict(h.A, 'poison') && chance(x.def.v)) { x.announce(); x.inflict(h.A, 'poison'); } } }],
      r: ['沉沼环', 'spd', 5, 10, '对手有异常状态时，它造成的伤害 -{v}%', inIf((x) => !!(x.foe.mon && x.foe.mon.status), '对手使不上力气！')],
      t: ['慢毒尾', 'spa', 4, 8, '毒系招式威力 +{v}%', elUp('venom')],
      two: ['不会中毒', { blockStatus: (x, s) => s === 'poison' }],
      three: ['对手有异常状态时，自己的招式威力 +8%', { tell: '趁它难受的时候！', outPower: (x, v) => (x.foe.mon && x.foe.mon.status ? more(v, 8) : v) }] },
    { id: 'flame', name: '余火', tier: 2, note: '看着灭了，里面还红着。',
      c: ['熔芯坠', 'atk', 5, 9, '体力低于一半时，招式威力 +{v}%', outIf((x) => x.hpFrac() < 0.5, '余火烧起来了！')],
      r: ['炉口环', 'def', 7, 14, '受到的霜系伤害 -{v}%', elDown('frost')],
      t: ['火绒尾', 'spa', 4, 8, '焰系招式威力 +{v}%', elUp('flame')],
      two: ['伤害招式命中时，有 8% 几率使对手灼伤', { afterAttack(x, h) { if (h.total > 0 && x.canInflict(x.foe, 'burn') && chance(8)) { x.announce(); x.inflict(x.foe, 'burn'); } } }],
      three: ['击倒对手后，攻击与特攻中较高的一项提高 1 级（每次上场一次）', { foeFainted(x) { if (once(x)) rise(x, best(x), 1); } }] },
    { id: 'gear', name: '发条', tier: 2, note: '上紧了，它自己会找时候松开。',
      c: ['簧匣坠', 'def', 6, 12, '上场后第 3 回合开始，受到的伤害 -{v}%，持续 2 回合', inIf((x) => turnsOut(x) === 3 || turnsOut(x) === 4, '簧匣合上了！')],
      r: ['齿扣环', 'atk', 4, 8, '械系招式威力 +{v}%', elUp('gear')],
      t: ['回弹尾', 'spe', 5, 10, '速度不会被对手降低；招式的命中率 +{v}%', { tell: '弹回了原位！', blockDrop: (x, s) => s === 'spe', accuracy: (x, v) => more(v, x.def.v) }],
      two: ['每次上场后，第一次命中的伤害招式威力 +8%', { tell: '第一下拧得最紧！', outPower: (x, v) => (x.mem[x.def.key] ? v : more(v, 8)), afterAttack(x) { x.mem[x.def.key] = 1; } }],
      three: ['上场后每逢第 3 回合，招式威力 +15%', { loud: 1, tell: '咔哒一声，发条到头了！', outPower: (x, v) => (turnsOut(x) > 0 && turnsOut(x) % 3 === 0 ? more(v, 15) : v) }] },
    { id: 'bolt', name: '蓄雷', tier: 2, note: '挨一下，记一下，还一下。',
      c: ['电池坠', 'spa', 6, 12, '受到伤害后，下一次命中的伤害招式威力 +{v}%', { tell: '把挨的打存起来还了回去！', outPower: (x, v) => (x.mem[x.def.key] ? more(v, x.def.v) : v), afterAttack(x) { x.mem[x.def.key] = 0; }, hitBy(x) { x.mem[x.def.key] = 1; } }],
      r: ['绝缘环', 'spd', 7, 14, '受到的雷系伤害 -{v}%', elDown('bolt')],
      t: ['导线尾', 'spe', 4, 8, '雷系招式威力 +{v}%', elUp('bolt')],
      two: ['会心率 +4%', { loud: 1, tell: '火花正好打在要害上！', critRate: (x, v) => Math.min(1, v + 0.04) }],
      three: ['伤害招式命中时，有 12% 几率降低对手 1 级速度', { afterAttack(x, h) { if (h.total > 0 && on(x.foe) && x.foe.st.spe > -6 && chance(12)) { x.announce(); x.stage(x.foe, 'spe', -1); } } }] },
    { id: 'rock', name: '叠岩', tier: 3, note: '一层压一层，压的是时间。',
      c: ['岩心坠', 'def', 8, 15, '体力全满时，受到的伤害 -{v}%', inIf((x) => x.hpFrac() >= 1, '最外面那层挡住了！')],
      r: ['页岩环', 'hp', 7, 14, '防御和特防不会被对手降低；受到的潮系伤害 -{v}%', { tell: '岩层纹丝不动！', blockDrop: (x, s) => s === 'def' || s === 'spd', inDamage: (x, v, M) => (M.el === 'tide' ? less(v, x.def.v) : v) }],
      t: ['石锤尾', 'atk', 5, 10, '岩系招式威力 +{v}%', elUp('rock')],
      two: ['登场时披上一层石壳，可吸收相当于 5% 体力的伤害', { enter(x) { shield(x, 5, '石壳'); } }],
      three: ['体力高于一半时，致命的一击会留下 1 点体力（每场一次）', { loud: 1, tell: '裂了，但没有碎！', endure: (x, d) => (d >= x.mon.hp && x.mon.hp > 1 && x.hpFrac() > 0.5 && oncePerBattle(x) ? x.mon.hp - 1 : d) }] },
    { id: 'frost', name: '薄冰', tier: 3, note: '走在上面的人，都会慢下来。',
      c: ['霜蕊坠', 'spd', 14, 24, '被特殊招式击中时，有 {v}% 几率降低对手 1 级速度', { hitBy(x, h) { if (h.M.cat === 'spec' && on(h.A) && h.A.st.spe > -6 && chance(x.def.v)) { x.announce(); x.stage(h.A, 'spe', -1); } } }],
      r: ['冰棱环', 'def', 8, 16, '受到的焰系伤害 -{v}%', elDown('flame')],
      t: ['雪线尾', 'spa', 5, 10, '霜系招式威力 +{v}%', elUp('frost')],
      two: ['不会被灼伤', { blockStatus: (x, s) => s === 'burn' }],
      three: ['对手的速度被降低过时，自己的招式威力 +9%', { tell: '脚下打滑的对手躲不开！', outPower: (x, v) => (x.foe.st.spe < 0 ? more(v, 9) : v) }] },
    { id: 'gale', name: '顺风', tier: 3, note: '风不推人，只是不拦着。',
      c: ['羽囊坠', 'spe', 5, 10, '招式的命中率 +{v}%', { loud: 1, tell: '风把它送到了！', accuracy: (x, v) => more(v, x.def.v) }],
      r: ['旋叶环', 'spd', 6, 12, '受到的星系伤害 -{v}%', elDown('star')],
      t: ['飞羽尾', 'atk', 5, 10, '风系招式威力 +{v}%', elUp('gale')],
      two: ['每次上场后的第一回合，招式先制度 +1', { loud: 1, tell: '借着落地的风抢先一步！', priority: (x, v) => (turnsOut(x) === 1 ? v + 1 : v) }],
      three: ['体力第一次低于 1/3 时，速度提高 1 级（每场一次）', { damaged(x) { if (x.hpFrac() < 1 / 3 && oncePerBattle(x)) rise(x, 'spe', 1); } }] },
    { id: 'shade', name: '月缺', tier: 3, note: '缺的那一口，是它自己藏起来的。',
      c: ['缺月坠', 'atk', 4, 8, '恢复自己造成伤害的 {v}%', { afterAttack(x, h) { const f = (h.total * x.def.v) / 100 / x.maxHp(); if (h.total > 0 && x.hpFrac() < 1 && f * x.maxHp() >= 1) { if (once(x)) x.announce(); x.heal(f); } } }],
      r: ['暗帘环', 'hp', 8, 14, '被击倒时，让对手失去相当于自己最大体力 {v}% 的体力', { hitBy(x, h) { if (x.mon.hp <= 0 && on(h.A)) { x.announce(); x.hurt(h.A, Math.floor((x.maxHp() * x.def.v) / 100), `${x.who(h.A)} 被暗帘裹住了！`); } } }],
      t: ['长影尾', 'spa', 5, 10, '影系招式威力 +{v}%', elUp('shade')],
      two: ['对手体力不足 1/3 时，招式威力 +8%', { tell: '影子先一步到了！', outPower: (x, v) => (x.foe.mon && x.foe.mon.hp / x.b.maxHp(x.foe.mon) < 1 / 3 ? more(v, 8) : v) }],
      three: ['对手有异常状态，或体力不足 1/3 时，会心率 +10%', { loud: 1, tell: '看见了缺口！', critRate: (x, v) => (x.foe.mon && (x.foe.mon.status || x.foe.mon.hp / x.b.maxHp(x.foe.mon) < 1 / 3) ? Math.min(1, v + 0.1) : v) }] },
    { id: 'brawl', name: '擂鼓', tier: 3, note: '第三声响的时候，没人还坐着。',
      c: ['鼓心坠', 'atk', 1.5, 3, '每命中一次伤害招式，之后的威力 +{v}%，最多叠 3 次，下场后清零', { tell: '鼓点越来越密！', outPower: (x, v) => more(v, x.def.v * Math.min(3, x.mem[x.def.key] || 0)), afterAttack(x, h) { if (h.total > 0) x.mem[x.def.key] = (x.mem[x.def.key] || 0) + 1; } }],
      r: ['缠手环', 'def', 8, 16, '攻击不会被对手降低；受到的影系伤害 -{v}%', { tell: '缠得很紧！', blockDrop: (x, s) => s === 'atk', inDamage: (x, v, M) => (M.el === 'shade' ? less(v, x.def.v) : v) }],
      t: ['步点尾', 'spe', 5, 10, '斗系招式威力 +{v}%', elUp('brawl')],
      two: ['自己的体力比例低于对手时，招式威力 +6%', { tell: '越打越不服气！', outPower: (x, v) => (x.foe.mon && x.hpFrac() < x.foe.mon.hp / x.b.maxHp(x.foe.mon) ? more(v, 6) : v) }],
      three: ['击倒对手后，恢复 10% 体力', { foeFainted(x) { heal(x, 10); } }] },
    { id: 'star', name: '星轨', tier: 4, note: '走过一圈，还会回来。',
      c: ['恒星坠', 'spa', 5, 9, '效果拔群的招式威力 +{v}%', outIf((x, M) => !!M.el && G.typeMult(M.el, foeEls(x)) > 1, '正中轨道！')],
      r: ['行星环', 'hp', 6, 11, '受到的效果拔群的伤害 -{v}%', inIf((x, M, mult) => mult > 1, '绕开了一部分！')],
      t: ['彗星尾', 'spe', 6, 12, '星系招式威力 +{v}%', elUp('star')],
      two: ['所有伤害招式威力 +4%', { tell: '星轨亮了起来！', outPower: (x, v) => more(v, 4) }],
      three: ['每次上场后的第一次命中，会凝出一层星幕，可吸收相当于 8% 体力的伤害', { afterAttack(x) { if (once(x)) shield(x, 8, '星幕'); } }] },
    { id: 'chime', name: '余音', tier: 4, note: '敲的人走了，声音还在。',
      c: ['共鸣坠', 'spd', 25, 45, '每回合结束时，有 {v}% 几率让一项被降低的能力回升 1 级', { endTurn(x) { const k = lowStat(x); if (k && chance(x.def.v)) { x.announce(); x.stage(x.self, k, 1); } } }],
      r: ['静音环', 'hp', 7, 14, '不会睡着；受到的鸣系伤害 -{v}%', { tell: '四周忽然很安静。', blockStatus: (x, s) => s === 'sleep', inDamage: (x, v, M) => (M.el === 'chime' ? less(v, x.def.v) : v) }],
      t: ['回声尾', 'spa', 6, 12, '鸣系招式威力 +{v}%', elUp('chime')],
      two: ['连续使用同一属性的招式时，威力 +6%', { tell: '和上一声叠在了一起！', outPower: (x, v, M) => (M.el && x.mem[x.def.key] === M.el ? more(v, 6) : v), afterAttack(x, h) { x.mem[x.def.key] = h.M.el; } }],
      three: ['伤害招式命中后，有 20% 几率响起回声，再造成其中 25% 的伤害', { afterAttack(x, h) { if (h.total >= 4 && on(x.foe) && chance(20)) { x.announce(); x.hurt(x.foe, Math.floor(h.total * 0.25), `回声又打中了 ${x.who(x.foe)}！`); } } }] },
    { id: 'guest', el: 'plain', ore: SHARD, name: '远客', tier: 4, note: '用交过手的人留下的碎屑打成，每一枚都认得几张脸。',
      c: ['行囊坠', 'hp', 4, 8, '战斗中途换上场时，恢复 {v}% 体力', { enter(x) { if (x.b.turnNo > 0) heal(x, x.def.v); } }],
      r: ['旧约环', 'def', 4, 8, '对战首领时，受到的伤害 -{v}%', inIf((x) => x.b.kind === 'boss', '旧约还算数！')],
      t: ['归途尾', 'atk', 4, 8, '对手等级不低于自己时，招式威力 +{v}%', outIf((x) => !!x.foe.mon && x.foe.mon.lv >= x.mon.lv, '走远路的不怕高山！')],
      two: ['每回合结束时，有 25% 几率解除自己的异常状态', { endTurn(x) { if (x.mon.status && chance(25)) { x.announce(); x.cure(); } } }],
      three: ['队伍里只剩它还站着时，招式威力 +12%', { tell: '还有我在！', outPower: (x, v) => (x.self.team.length > 1 && x.self.team.filter((m) => m.hp > 0).length === 1 ? more(v, 12) : v) }] },
  ].forEach(addSet);

  const setOf = (id) => SETS.find((s) => s.id === String(id).replace(/_[crt]$/, ''));
  const slotOf = (id) => SLOTS.findIndex((s) => s[0] === String(id).slice(-1));
  const elOf = (s) => s.el || s.id;
  const pieceOf = (id) => { const s = setOf(id), k = String(id).slice(-1); return s && /_[crt]$/.test(id) ? s[k] : null; };
  const known = (p) => !!(p && typeof p === 'object' && pieceOf(p.id));
  const lvOf = (p) => G.clamp(Math.floor(+p.lv || 1), 1, MAX);
  const valAt = (P, lv) => Math.round((P[2] + ((P[3] - P[2]) * (lv - 1)) / (MAX - 1)) * 10) / 10;
  const mainPct = (id, lv) => MAIN[setOf(id).tier] + 0.4 * (lv - 1);
  const subPct = (lv) => 0.8 + 0.2 * (lv - 1);
  const resonant = (mon, id) => { const sp = mon && G.SPECIES[mon.sp]; return !!sp && [].concat(sp.el).includes(elOf(setOf(id))); };
  const effectText = (id, lv) => { const P = pieceOf(id); return P[4].replace('{v}', valAt(P, lv)); };
  // worn pendants by socket; anything malformed or unknown (a later version's set) counts as empty and is left alone
  const worn = (mon) => SLOTS.map((_, i) => { const p = mon && Array.isArray(mon.pd) ? mon.pd[i] : null; return known(p) && slotOf(p.id) === i ? p : null; });
  const setCount = (mon) => { const c = {}; worn(mon).forEach((p) => { if (p) { const s = setOf(p.id).id; c[s] = (c[s] || 0) + 1; } }); return c; };

  // ================================================================ stats
  const statsOf0 = G.statsOf;
  function bonus(mon) {
    const b = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
    worn(mon).forEach((p) => {
      if (!p) return;
      const lv = lvOf(p);
      b[pieceOf(p.id)[1]] += mainPct(p.id, lv) * (resonant(mon, p.id) ? 1.25 : 1);
      if (STAT[p.sub]) b[p.sub] += subPct(lv);
    });
    return b;
  }
  G.statsOf = (mon) => {
    const s = statsOf0(mon);
    if (!mon || !Array.isArray(mon.pd)) return s;
    const b = bonus(mon);
    for (const k in b) if (b[k]) s[k] += Math.max(1, Math.round((s[k] * b[k]) / 100));
    return s;
  };
  // change what a creature wears and keep its missing HP the same
  function keepHp(mon, fn) {
    const before = G.statsOf(mon).hp; fn(); const after = G.statsOf(mon).hp;
    if (mon.hp > 0) mon.hp = G.clamp(mon.hp + after - before, 1, after);
  }

  // ================================================================ battle sources
  const HOOKS = ['enter', 'endTurn', 'damaged', 'foeFainted', 'afterAttack', 'hitBy', 'outPower', 'inDamage', 'critRate', 'accuracy', 'priority', 'endure', 'blockStatus', 'blockDrop', 'tell'];
  const cache = new WeakMap(); // side.mem is new each time a creature comes out: one source list per stay on the field
  function source(mem, id, name, v, fx) {
    const s = { kind: 'gear', id: 'pd_' + id, def: { name, v, key: 'pd_' + id }, fx: {} }, said = 'pd_said_' + id;
    HOOKS.forEach((k) => { if (fx[k] !== undefined) s.fx[k] = fx[k]; });
    // modifiers that work on almost every hit are announced the first time only (the engine reads `quiet` once per trigger)
    if (!fx.loud) Object.defineProperty(s.fx, 'quiet', { get() { if (mem[said]) return true; mem[said] = 1; return false; } });
    return s;
  }
  function battleSources(side, b) {
    if (!side.mon || !Array.isArray(side.mon.pd)) return null;
    let list = cache.get(side.mem);
    if (list) return list;
    if (side.mem.pd_in == null) side.mem.pd_in = b.turnNo;
    list = [];
    worn(side.mon).forEach((p) => { if (p) { const P = pieceOf(p.id); list.push(source(side.mem, p.id, P[0], valAt(P, lvOf(p)), P[5])); } });
    const c = setCount(side.mon);
    for (const k in c) {
      const S = SETS.find((s) => s.id === k);
      if (c[k] >= 2) list.push(source(side.mem, k + '_2', S.name + '·双佩', 0, S.two[1]));
      if (c[k] >= 3) list.push(source(side.mem, k + '_3', S.name + '·成纹', 0, S.three[1]));
    }
    cache.set(side.mem, list);
    return list;
  }
  (G.battleExt = G.battleExt || []).push(battleSources);

  // ================================================================ state, costs, actions
  G.ITEMS[SHARD] = { name: '客星屑', kind: 'pd', desc: '赢下像样的对手后，从场地上扫起来的亮屑。小铆拿它打「远客」星佩，也用它给高阶星佩封边。',
    icon(c) { [[16, 12, 8], [9, 22, 4.5], [23, 22, 5.5]].forEach(([x, y, r], i) => { c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.7, y); c.lineTo(x, y + r); c.lineTo(x - r * 0.7, y); c.closePath(); c.fillStyle = ['#ffe6a8', '#9fe9dc', '#f0a9c8'][i]; c.fill(); c.strokeStyle = '#22304f'; c.lineWidth = 1.4; c.stroke(); }); } };
  function st() {
    let s = G.S.pd_;
    if (!s || typeof s !== 'object' || Array.isArray(s)) s = G.S.pd_ = {};
    if (!Array.isArray(s.bag)) s.bag = [];
    if (!s.made || typeof s.made !== 'object') s.made = {};
    return s;
  }
  const roster = () => (G.S.team || []).concat(G.S.box || []);
  const oreIds = () => Object.keys(G.ITEMS).filter((id) => id.indexOf('ore_') === 0); // includes ores other modules add later
  const oreCount = () => oreIds().reduce((n, id) => n + G.itemCount(id), 0);
  const setReady = (s) => !!G.ITEMS[s.ore];
  const sets = () => SETS.filter(setReady).sort((a, b) => a.tier - b.tier); // stable: listed order inside a tier
  function reachable(s) { // has the pilot been able to get this ore?
    if (G.itemCount(s.ore) > 0 || SLOTS.some(([k]) => st().made[s.id + '_' + k])) return true;
    if (s.ore === SHARD) return false;
    const pl = planetOf(s);
    return !!pl && G.planetUnlocked(pl);
  }
  const planetOf = (s) => Object.keys(G.PLANETS).map((k) => G.PLANETS[k]).find((p) => p.el === elOf(s) && s.ore !== SHARD) || null;

  const cost = {
    // cutting: the set's own ore, any other ores as grit, coins
    craft: (s) => ({ ore: s.ore === SHARD ? 3 : s.tier + 2, any: 2, coins: PRICE[s.tier] }),
    // from level `lv` to the next one
    up: (s, lv) => ({ ore: s.ore === SHARD ? Math.ceil((lv + 1) / 2) : lv + 1, shard: s.ore === SHARD ? 0 : Math.max(0, lv - 2), coins: Math.round((PRICE[s.tier] * lv * 0.6) / 10) * 10 }),
    recut: (s) => ({ ore: 1, coins: Math.round(PRICE[s.tier] / 20) * 10 }),
  };
  // grit may be any ore except the set's own, unless there is enough of that one left; cheapest first
  const gritOf = (s, own) => { const l = oreIds().map((id) => ({ id, n: G.itemCount(id) - (id === s.ore ? own : 0), sell: G.ITEMS[id].sell || 0 })).filter((o) => o.n > 0); return l.sort((a, b) => (a.id === s.ore) - (b.id === s.ore) || a.sell - b.sell); };
  function lack(s, c) { // '' when payable, else what is missing
    if (G.itemCount(s.ore) < c.ore) return `${G.ITEMS[s.ore].name}不够`;
    if (c.any && gritOf(s, c.ore).reduce((n, o) => n + o.n, 0) < c.any) return '打磨用的矿石不够';
    if (c.shard && G.itemCount(SHARD) < c.shard) return '客星屑不够';
    if (G.S.coins < c.coins) return '星币不够';
    return '';
  }
  function pay(s, c) {
    if (lack(s, c)) return false;
    let left = c.any || 0;
    for (const o of gritOf(s, c.ore)) { const n = Math.min(left, o.n); if (n > 0) { G.addItem(o.id, -n); left -= n; } }
    G.addItem(s.ore, -c.ore); if (c.shard) G.addItem(SHARD, -c.shard);
    G.S.coins -= c.coins;
    return true;
  }
  const rollSub = (id, not) => G.pick(SUBS.filter((k) => k !== pieceOf(id)[1] && k !== not));
  const make = (id, lv, sub) => ({ id, lv: lv || 1, sub: sub || rollSub(id) });
  const changed = () => { G.emit('pendant', {}); if (G.hud.refresh) G.hud.refresh(); G.save(); };
  function gain(p) { st().bag.push(p); st().made[p.id] = 1; }

  function craft(id) {
    const s = setOf(id); if (!s || !pieceOf(id) || !pay(s, cost.craft(s))) return null;
    const p = make(id); gain(p); changed(); return p;
  }
  const ownerOf = (p) => roster().find((m) => Array.isArray(m.pd) && m.pd.includes(p)) || null;
  const edit = (p, fn) => { const m = ownerOf(p); if (m) keepHp(m, fn); else fn(); }; // HP follows when the pendant is being worn
  function upgrade(p) {
    const s = setOf(p.id), lv = lvOf(p); if (lv >= MAX || !pay(s, cost.up(s, lv))) return false;
    edit(p, () => { p.lv = lv + 1; }); changed(); return true;
  }
  function recut(p) {
    const s = setOf(p.id); if (!pay(s, cost.recut(s))) return false;
    edit(p, () => { p.sub = rollSub(p.id, p.sub); }); changed(); return true;
  }
  function meltGives(p) { // three quarters of the set's own ore and half of the shards spent on it
    const s = setOf(p.id); let ore = cost.craft(s).ore, shard = 0;
    for (let l = 1; l < lvOf(p); l++) { const c = cost.up(s, l); ore += c.ore; shard += c.shard; }
    return { ore: Math.floor(ore * 0.75), shard: Math.floor(shard / 2) };
  }
  function melt(p) {
    const i = st().bag.indexOf(p); if (i < 0) return null; // worn pendants have to be taken off first
    const g = meltGives(p); st().bag.splice(i, 1);
    G.addItem(setOf(p.id).ore, g.ore); if (g.shard) G.addItem(SHARD, g.shard);
    changed(); return g;
  }
  function unequip(mon, i) {
    const p = mon && Array.isArray(mon.pd) ? mon.pd[i] : null; if (!p) return false;
    keepHp(mon, () => { mon.pd[i] = null; if (!mon.pd.some(Boolean)) delete mon.pd; });
    st().bag.push(p); changed(); return true;
  }
  function equip(mon, p) {
    if (!mon || !known(p)) return false;
    const i = slotOf(p.id), from = ownerOf(p);
    if (from === mon) return true;
    if (from) unequip(from, i);
    const k = st().bag.indexOf(p); if (k < 0) return false;
    if (Array.isArray(mon.pd) && mon.pd[i]) unequip(mon, i);
    st().bag.splice(st().bag.indexOf(p), 1);
    keepHp(mon, () => { const a = Array.isArray(mon.pd) ? mon.pd : []; mon.pd = [a[0] || null, a[1] || null, a[2] || null]; mon.pd[i] = p; });
    changed(); return true;
  }

  // ================================================================ drops, and opponents that wear pendants
  G.on('battleEnd', (d) => {
    if (!d.win || !G.S.flags.boss_verda) return;
    const foes = d.foes || [], top = Math.max(0, ...foes.map((f) => f.lv)), geared = foes.some((f) => Array.isArray(f.pd));
    const n = d.kind === 'boss' ? 2 : d.kind === 'trainer' && top >= 15 ? 1 + (geared ? 1 : 0) : 0;
    if (!n) return;
    G.addItem(SHARD, n); G.ui.toast(`扫到了${G.ITEMS[SHARD].name} ×${n}`, 2600); G.save();
  });
  G.on('towerFloor', (d) => { if (d.floor % 5 === 0 && G.S.flags.boss_verda) { G.addItem(SHARD, 1); G.ui.toast(`第 ${d.floor} 层的角落里有一粒${G.ITEMS[SHARD].name}。`, 2600); } });

  // once the seven guardians are beaten, the last creature of a strong opponent wears two pendants of its element's set
  function dressFoes(opts) {
    if (!opts || opts.kind !== 'trainer' || opts.noPendant || !G.S.flags.boss_nebula) return false;
    const foe = (opts.foes || [])[opts.foes.length - 1]; if (!foe || foe.lv < 60 || foe.pd) return false;
    const s = SETS.find((o) => o.id === [].concat(G.SPECIES[foe.sp].el)[0]) || SETS.find((o) => o.id === 'guest');
    const full = foe.hp >= G.statsOf(foe).hp;
    foe.pd = [make(s.id + '_c', 2), null, make(s.id + '_t', 2)];
    if (full) foe.hp = G.statsOf(foe).hp;
    return s;
  }
  const startBattle0 = G.startBattle;
  G.startBattle = (opts) => {
    const s = G.sceneName !== 'battle' && G.teamAlive() ? dressFoes(opts) : false;
    const r = startBattle0(opts);
    if (s) setTimeout(() => G.ui.toast(`对手的主将佩着「${s.name}」。`, 2600), 900);
    return r;
  };

  // ================================================================ pictures
  const TAU = Math.PI * 2, INK = '#17223f';
  const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
  const mix = (hex, to, k) => { const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16), f = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k); return `rgb(${f(16)},${f(8)},${f(0)})`; };
  const setColor = (s) => (s.id === 'guest' ? '#ffd98a' : (G.ELS[elOf(s)] || { color: '#9ab' }).color);
  // the set's pattern, about 12 px across, centred on 0,0
  const MOTIF = {
    moss(c) { c.moveTo(0, 6); c.lineTo(0, -1); c.quadraticCurveTo(-6, -1, -6, -6); c.quadraticCurveTo(0, -6, 0, -1); c.quadraticCurveTo(1, -4, 5, -4); c.quadraticCurveTo(5, 0, 0, 1); },
    tide(c) { for (let i = -1; i < 2; i++) { c.moveTo(-6, i * 4); c.quadraticCurveTo(-3, i * 4 - 4, 0, i * 4); c.quadraticCurveTo(3, i * 4 + 4, 6, i * 4); } },
    venom(c) { [[-2, 2, 3.6], [3.4, -1.5, 2.2], [-1.5, -5, 1.4]].forEach(([x, y, r]) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }); },
    flame(c) { c.moveTo(0, -7); c.quadraticCurveTo(6, 0, 3, 5); c.quadraticCurveTo(0, 7, -3, 5); c.quadraticCurveTo(-5, 1, -1, -1); c.quadraticCurveTo(1, -3, 0, -7); },
    gear(c) { for (let i = 0; i <= 26; i++) { const a = i * 0.55, r = 0.6 + i * 0.24; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } },
    bolt(c) { c.moveTo(3, -7); c.lineTo(-3, 0); c.lineTo(3, 0); c.lineTo(-3, 7); },
    rock(c) { for (let i = 0; i < 3; i++) { const w = 3 + i * 1.6, y = -4 + i * 4; c.moveTo(-w, y); c.lineTo(w, y + (i % 2 ? -1 : 1)); } },
    frost(c) { for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3 + Math.PI / 2; c.moveTo(Math.cos(a) * 6.5, Math.sin(a) * 6.5); c.lineTo(-Math.cos(a) * 6.5, -Math.sin(a) * 6.5); } },
    gale(c) { c.moveTo(-6, 5); c.quadraticCurveTo(-2, -5, 6, -6); c.quadraticCurveTo(6, 2, -6, 5); c.moveTo(-3, 1); c.lineTo(1, 1); },
    shade(c) { c.arc(0, 0, 6, 0.7, 4.7); c.quadraticCurveTo(-3, -1, 4.6, 3.9); },
    brawl(c) { c.moveTo(-6, -3); c.lineTo(6, -3); c.moveTo(-6, 3); c.lineTo(6, 3); c.moveTo(-6, -3); c.lineTo(-2, 3); c.lineTo(2, -3); c.lineTo(6, 3); },
    star(c) { c.moveTo(2.2, 0); c.arc(0, 0, 2.2, 0, TAU); c.moveTo(6.8 * Math.cos(0.6), -6.8 * Math.sin(0.6)); c.ellipse(0, 0, 6.8, 2.6, -0.6, 0, TAU); },
    chime(c) { c.moveTo(-4, 1); c.arc(-4, 1, 0.8, 0, TAU); for (let i = 1; i < 4; i++) { c.moveTo(-4 + Math.cos(-0.8) * i * 3.2, 1 + Math.sin(-0.8) * i * 3.2); c.arc(-4, 1, i * 3.2, -0.8, 0.8); } },
    guest(c) { c.moveTo(-6, 0); c.quadraticCurveTo(-2, -7, 0, 0); c.quadraticCurveTo(2, 7, 6, 0); c.quadraticCurveTo(2, -7, 0, 0); c.quadraticCurveTo(-2, 7, -6, 0); },
  };
  function paint(c, id, o) { // 48x48 design space, centre 0,0
    const s = setOf(id), k = String(id).slice(-1), col = o && o.dim ? '#50607f' : setColor(s), hi = mix(col, '#ffffff', 0.45), lo = mix(col, '#101a38', 0.42), metal = s.tier >= 4 ? '#ffe08a' : s.tier >= 3 ? '#dfe8f5' : s.tier >= 2 ? '#d9a876' : '#a9b7cc';
    c.save(); c.lineJoin = c.lineCap = 'round'; c.lineWidth = 2; c.strokeStyle = INK;
    let mx = 0, my = 4, ms = 1;
    if (k === 'c') { // core: a cut drop under a small cap
      c.beginPath(); c.arc(0, -18, 3.4, 0, TAU); c.lineWidth = 4.6; c.stroke(); c.strokeStyle = metal; c.lineWidth = 2; c.stroke(); c.strokeStyle = INK;
      poly(c, [[0, -14], [13, 0], [9, 15], [0, 21], [-9, 15], [-13, 0]]); c.fillStyle = col; c.fill();
      poly(c, [[0, -14], [-13, 0], [-9, 15], [-5, 1]]); c.fillStyle = hi; c.fill(); poly(c, [[13, 0], [9, 15], [0, 21], [6, 3]]); c.fillStyle = lo; c.fill();
      poly(c, [[0, -14], [13, 0], [9, 15], [0, 21], [-9, 15], [-13, 0]]); c.stroke();
      poly(c, [[-6, -15], [6, -15], [4, -9], [-4, -9]]); c.fillStyle = metal; c.fill(); c.stroke(); my = 4;
    } else if (k === 'r') { // ring: a faceted band with a round plate in front
      c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.lineWidth = 11; c.stroke(); c.strokeStyle = metal; c.lineWidth = 7.5; c.stroke();
      c.strokeStyle = col; c.setLineDash([7, 5.56]); c.lineWidth = 4; c.stroke(); c.setLineDash([]); c.strokeStyle = INK; c.lineWidth = 2;
      c.beginPath(); c.arc(0, 0, 9.4, 0, TAU); c.fillStyle = lo; c.fill(); c.stroke(); my = 0; ms = 0.86;
    } else { // tail: a tilted blade plate with three streamers
      [[-7, 17, 0.7], [0, 22, 1], [7, 17, 0.7]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x * 0.6, 6); c.quadraticCurveTo(x * 1.5, 12, x, y); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.strokeStyle = x ? hi : col; c.lineWidth = 2.6; c.stroke(); });
      c.strokeStyle = INK; c.lineWidth = 2; poly(c, [[-12, -14], [12, -14], [14, 0], [0, 11], [-14, 0]]); c.fillStyle = col; c.fill(); poly(c, [[-12, -14], [0, -14], [0, 11], [-14, 0]]); c.fillStyle = hi; c.fill(); poly(c, [[-12, -14], [12, -14], [14, 0], [0, 11], [-14, 0]]); c.stroke();
      poly(c, [[-13, -20], [13, -20], [12, -14], [-12, -14]]); c.fillStyle = metal; c.fill(); c.stroke(); my = -3; ms = 0.9;
    }
    c.translate(mx, my); c.scale(ms, ms); c.beginPath(); MOTIF[s.id] ? MOTIF[s.id](c) : c.arc(0, 0, 4, 0, TAU);
    c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.strokeStyle = '#fffdf0'; c.lineWidth = 2; c.stroke();
    c.restore();
  }
  function icon(id, size, o) {
    const cv = G.ui.el('canvas', { class: 'pd-ic', width: size * 2, height: size * 2, role: 'img', 'aria-label': pieceOf(id)[0], style: { width: size, height: size } }), c = cv.getContext('2d');
    c.scale((size * 2) / 48, (size * 2) / 48); c.translate(24, 24); paint(c, id, o); return cv;
  }
  function itemPic(id, size) { // small ore / shard gem for costs
    const cv = G.ui.el('canvas', { class: 'pd-ic', width: size * 2, height: size * 2, style: { width: size, height: size } }), c = cv.getContext('2d'); c.scale(size / 16, size / 16);
    if (G.ITEMS[id] && G.ITEMS[id].icon) G.ITEMS[id].icon(c);
    else { const col = (G.ELS[id.replace('ore_', '')] || { color: '#c8d2e4' }).color; poly(c, [[16, 3], [25, 12], [22, 28], [10, 28], [7, 12]]); c.fillStyle = col; c.fill(); poly(c, [[16, 3], [13, 13], [10, 28], [7, 12]]); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; poly(c, [[16, 3], [25, 12], [22, 28], [10, 28], [7, 12]]); c.stroke(); }
    return cv;
  }
  // the cutting bench in the hangar
  function drawForge(c, t, hot) {
    c.save(); c.lineJoin = c.lineCap = 'round'; c.lineWidth = 2.2; c.strokeStyle = INK;
    c.fillStyle = 'rgba(4,8,22,.4)'; c.beginPath(); c.ellipse(0, 1, 36, 7, 0, 0, TAU); c.fill();
    [[-26, 0], [18, 0]].forEach(([x]) => { poly(c, [[x, -22], [x + 9, -22], [x + 7, 0], [x + 1, 0]]); c.fillStyle = '#44587c'; c.fill(); c.stroke(); });
    c.fillStyle = '#2f4267'; c.fillRect(-20, -20, 40, 11); c.strokeRect(-20, -20, 40, 11);
    c.fillStyle = '#c98f55'; c.fillRect(-33, -30, 66, 9); c.strokeRect(-33, -30, 66, 9); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(-31, -29, 62, 2.4);
    // grinding wheel
    c.save(); c.translate(-16, -42); c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fillStyle = '#93a5bf'; c.fill(); c.stroke(); c.rotate(t * 2.4); c.strokeStyle = '#5c6f90'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); c.beginPath(); c.moveTo(3, 0); c.lineTo(8.5, 0); c.stroke(); } c.restore();
    c.beginPath(); c.arc(-16, -42, 2.6, 0, TAU); c.fillStyle = '#ffd98a'; c.fill(); c.stroke();
    // arm holding a stone under a lamp
    c.beginPath(); c.moveTo(28, -30); c.lineTo(28, -62); c.lineTo(12, -70); c.lineWidth = 6; c.stroke(); c.strokeStyle = '#7f92b2'; c.lineWidth = 2.8; c.stroke(); c.strokeStyle = INK; c.lineWidth = 2.2;
    poly(c, [[4, -66], [18, -72], [20, -63], [8, -59]]); c.fillStyle = '#e2705a'; c.fill(); c.stroke();
    const k = 0.5 + 0.5 * Math.sin(t * 2.2), g = c.createLinearGradient(0, -60, 0, -30); g.addColorStop(0, `rgba(255,232,160,${0.55 + 0.2 * k})`); g.addColorStop(1, 'rgba(255,232,160,0.05)'); c.fillStyle = g; poly(c, [[8, -59], [19, -63], [26, -31], [-2, -31]]); c.fill();
    const cols = SETS.slice(0, 13).map(setColor), col = cols[Math.floor(t / 2.5) % cols.length];
    poly(c, [[11, -49], [18, -43], [15, -31], [7, -31], [4, -43]]); c.fillStyle = col; c.fill(); poly(c, [[11, -49], [9, -42], [7, -31], [4, -43]]); c.fillStyle = 'rgba(255,255,255,.5)'; c.fill(); poly(c, [[11, -49], [18, -43], [15, -31], [7, -31], [4, -43]]); c.stroke();
    if (hot) { c.strokeStyle = '#ffe27a'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 1, 40, 9, 0, 0, TAU); c.stroke(); }
    c.restore();
  }

  // ================================================================ screens
  const el = (t, a, k) => G.ui.el(t, a, k);
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* optional */ } };
  const lum = (m) => (m.lum ? { lum: true } : undefined);
  const btn = (text, fn, o) => el('button', Object.assign({ class: 'btn small' + (o && o.primary ? ' primary' : '') + (o && o.danger ? ' danger' : ''), text, onclick: fn }, o && o.disabled ? { disabled: true } : {}, o && o.title ? { title: o.title } : {}));
  function style() {
    if (document.getElementById('pd-style')) return;
    document.head.appendChild(el('style', { id: 'pd-style', text: `
.pd-wrap{font-size:13px;display:flex;flex-direction:column;gap:10px}
.pd-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.pd-top .tabs{margin:0}
.pd-purse{margin-left:auto;display:flex;gap:12px;align-items:center;font-weight:700;color:#ffe36e}.pd-purse span{display:inline-flex;align-items:center;gap:4px}
.pd-cols{display:grid;grid-template-columns:176px minmax(0,1fr);gap:12px;height:398px}
.pd-cols.three{grid-template-columns:176px minmax(0,1fr) 262px}
.pd-list{overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;gap:5px;padding:2px 5px 2px 2px;min-width:0;scrollbar-width:thin}
.pd-side{display:flex;flex-direction:column;gap:8px;min-width:0;min-height:0}.pd-it{flex:none;display:flex;align-items:center;gap:7px;padding:5px 8px;border-radius:9px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.045);color:inherit;font:inherit;text-align:left;cursor:pointer;min-width:0}
.pd-it:hover{border-color:rgba(90,240,210,.6)}.pd-it.on{border-color:#ffe36e;background:rgba(255,227,110,.12)}.pd-it:focus-visible{outline:2px solid #ffe36e}
.pd-it.dim{opacity:.55}.pd-it>div{min-width:0;flex:1}.pd-it b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pd-it small{font-size:11.5px;opacity:.8;display:block}
.pd-ic{flex:none}.pd-main{color:#9ff0c0;font-weight:700}.pd-sub{color:#a9cdf7}.pd-lv{color:#ffe36e;font-weight:700;font-size:12px;margin-left:5px}
.pd-card{flex:none;display:flex;gap:10px;align-items:center;padding:6px 10px;border-radius:10px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.09)}
.pd-card .pd-tx{flex:1;min-width:0;line-height:1.5}.pd-name{font-weight:700;font-size:15px}.pd-act{flex:none;display:flex;flex-direction:column;gap:4px;align-items:flex-end}
.pd-cost{display:flex;gap:8px;flex-wrap:wrap;font-size:12px;align-items:center}.pd-cost span{display:inline-flex;align-items:center;gap:2px}.pd-cost .no{color:#ff9d8f}
.pd-bon{flex:none;padding:7px 10px;border-radius:10px;border:1px dashed rgba(255,227,110,.4);line-height:1.6}.pd-bon b{color:#ffe36e;margin-right:6px}.pd-bon div{opacity:.6}.pd-bon div.on{opacity:1}
.pd-slot{flex:none;display:flex;gap:9px;align-items:center;padding:7px 9px;border-radius:10px;border:1.5px solid rgba(255,255,255,.13);background:rgba(255,255,255,.04);cursor:pointer;font:inherit;color:inherit;text-align:left;line-height:1.45}
.pd-slot.on{border-color:#ffe36e;background:rgba(255,227,110,.09)}.pd-hole{flex:none;width:42px;height:42px;border-radius:50%;border:2px dashed rgba(159,233,220,.5);display:grid;place-items:center;color:#9fe9dc;font-weight:700}
.pd-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:2px 10px;font-size:12.5px;flex:none}.pd-stats i{font-style:normal;color:#9ff0c0;margin-left:3px}
.pd-sock{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.pd-sock .pd-hole{width:32px;height:32px;font-size:12px}.pd-empty{padding:26px 8px;text-align:center;opacity:.75;line-height:1.7}
` }));
  }
  const pct = (n) => String(Math.round(n * 100) / 100);
  const statLine = (p, mon) => { const lv = lvOf(p), r = mon && resonant(mon, p.id), m = mainPct(p.id, lv) * (r ? 1.25 : 1); return [el('span', { class: 'pd-main', text: `${STAT[pieceOf(p.id)[1]]} +${pct(m)}%${r ? '（同系）' : ''}` }), STAT[p.sub] ? el('span', { class: 'pd-sub', text: `　${STAT[p.sub]} +${pct(subPct(lv))}%` }) : null]; };
  const nameLine = (p) => el('div', { class: 'pd-name' }, [pieceOf(p.id)[0], el('span', { class: 'pd-lv', text: 'Lv.' + lvOf(p) })]);
  function costLine(s, c) {
    const it = (id, n, have) => el('span', { class: have < n ? 'no' : '', title: G.ITEMS[id].name }, [itemPic(id, 16), `${G.ITEMS[id].name} ${have}/${n}`]);
    return el('div', { class: 'pd-cost' }, [it(s.ore, c.ore, G.itemCount(s.ore)), c.shard ? it(SHARD, c.shard, G.itemCount(SHARD)) : null,
      c.any ? (() => { const h = gritOf(s, c.ore).reduce((n, o) => n + o.n, 0); return el('span', { class: h < c.any ? 'no' : '', title: '别的矿石都行，先用便宜的', text: `任意矿石 ${h}/${c.any}` }); })() : null,
      el('span', { class: G.S.coins < c.coins ? 'no' : '', text: `星币 ${c.coins}` })]);
  }
  const bonusBox = (s, n) => el('div', { class: 'pd-bon' }, [el('div', { class: n == null || n >= 2 ? 'on' : '' }, [el('b', { text: '双佩' }), s.two[0]]), el('div', { class: n == null || n >= 3 ? 'on' : '' }, [el('b', { text: '成纹' }), s.three[0]])]);

  let view = null; // the open screen, redrawn after every change
  function open(o) { // {tab: 'craft'|'keep'|'wear', mon, single, onChange}
    style(); o = o || {};
    const v = { tab: o.tab || 'craft', set: null, piece: null, mon: o.mon || null, slot: o.slot || 0, single: !!o.single, onChange: o.onChange }, body = el('div', { class: 'pd-wrap' });
    if (v.single) v.tab = 'wear';
    v.render = () => {
      const tops = [...body.querySelectorAll('.pd-list')].map((l) => l.scrollTop);
      body.replaceChildren(top(v), (v.tab === 'craft' ? craftTab : v.tab === 'keep' ? keepTab : wearTab)(v));
      if (v.last === v.tab) [...body.querySelectorAll('.pd-list')].forEach((l, i) => { l.scrollTop = tops[i] || 0; });
      v.last = v.tab;
    };
    v.done = (text, snd) => { sfx(snd || 'ore'); if (text) G.ui.toast(text); v.render(); if (v.onChange) v.onChange(); };
    v.render();
    const prev = view; view = v;
    G.ui.modal({ title: v.single ? '佩戴星佩' : '小铆的星佩台', wide: true, body, onClose: () => { view = prev; } });
    return v;
  }
  const fail = (t) => { sfx('error'); G.ui.toast(t); };
  function top(v) {
    const tab = (id, text) => el('button', { class: 'tab' + (v.tab === id ? ' on' : ''), text, onclick: () => { v.tab = id; v.render(); } });
    return el('div', { class: 'pd-top' }, [v.single ? el('span', { class: 'muted', text: '一只星灵有三个佩位：核、环、尾。同一纹样凑两枚、三枚，会有额外的效果。' }) : el('div', { class: 'tabs' }, [tab('craft', '打制'), tab('keep', '打磨与熔炼'), tab('wear', '佩戴')]),
      v.single ? null : el('div', { class: 'pd-purse' }, [el('span', { title: '客星屑：赢下首领和巡航员后得到' }, [itemPic(SHARD, 18), String(G.itemCount(SHARD))]), el('span', { text: `${G.S.coins} 星币` })])]);
  }

  // ---------- tab: cut ----------
  function craftTab(v) {
    const list = sets(); if (!list.includes(v.set)) v.set = list.find((s) => !lack(s, cost.craft(s))) || list.find(reachable) || list[0];
    const s = v.set, seen = reachable(s), pl = planetOf(s), c = cost.craft(s), why = lack(s, c);
    const left = el('div', { class: 'pd-list' }, list.map((q) => { const ok = reachable(q); return el('button', { class: 'pd-it' + (q === s ? ' on' : '') + (ok ? '' : ' dim'), onclick: () => { v.set = q; sfx('click'); v.render(); } }, [icon(q.id + '_c', 32, { dim: !ok }), el('div', null, [el('b', { text: `「${q.name}」` }), el('small', { text: `${G.ITEMS[q.ore].name} ×${G.itemCount(q.ore)}` })])]); }));
    const right = el('div', { class: 'pd-list', style: 'gap:8px' }, [
      el('div', { style: 'display:flex;align-items:baseline;gap:10px;flex-wrap:wrap' }, [el('span', { class: 'title', text: `「${s.name}」` }), el('span', { class: 'muted', text: s.note })]),
      el('div', { class: 'pd-cost', style: 'flex:none' }, [el('span', { class: 'muted', text: '每枚用料' }), costLine(s, c)]),
      seen ? null : el('div', { class: 'pd-bon', text: s.ore === SHARD ? '还没有客星屑。赢下首领、巡航员，或登上试炼之塔的每个第五层，就能扫到一些。' : `还没见过这种矿石。它产自${pl ? pl.name : '更远的地方'}。` }),
      SLOTS.map(([k, sn]) => { const id = s.id + '_' + k, P = s[k], own = st().bag.concat(roster().flatMap((m) => (Array.isArray(m.pd) ? m.pd : []))).filter((p) => p && p.id === id).length;
        return el('div', { class: 'pd-card' }, [icon(id, 46, { dim: !seen }), el('div', { class: 'pd-tx' }, [el('div', { class: 'pd-name' }, [P[0], el('span', { class: 'muted', style: 'font-size:12px;font-weight:400;margin-left:8px', text: `${sn}位${own ? ` · 已有 ${own}` : ''}` })]), el('span', { class: 'pd-main', text: `${STAT[P[1]]} +${pct(mainPct(id, 1))}%` }), el('span', { class: 'pd-sub', text: '　副纹随机' }), el('div', { text: effectText(id, 1) })]),
          el('div', { class: 'pd-act' }, [btn('打制', () => { const p = craft(id); if (!p) return fail(lack(s, c) || '现在打不了'); v.done(`打好了「${P[0]}」，副纹是${STAT[p.sub]}。`, 'win'); }, { primary: true, disabled: !!why, title: why })])]); }),
      bonusBox(s)]);
    return el('div', { class: 'pd-cols' }, [left, right]);
  }

  // ---------- tab: improve, re-cut, melt ----------
  function keepTab(v) {
    const all = st().bag.filter(known).map((p) => ({ p, m: null })).concat(roster().flatMap((m) => worn(m).filter(Boolean).map((p) => ({ p, m }))));
    const rank = (o) => SETS.indexOf(setOf(o.p.id)) * 10 + slotOf(o.p.id); all.sort((a, b) => !a.m - !b.m || rank(a) - rank(b) || lvOf(b.p) - lvOf(a.p));
    if (!all.length) return el('div', { class: 'pd-empty', text: '还没有星佩。先去「打制」打一枚吧。' });
    let cur = all.find((o) => o.p === v.piece); if (!cur) { cur = all[0]; v.piece = cur.p; }
    const p = cur.p, s = setOf(p.id), lv = lvOf(p), left = el('div', { class: 'pd-list' }, all.map((o) => el('button', { class: 'pd-it' + (o.p === p ? ' on' : ''), onclick: () => { v.piece = o.p; sfx('click'); v.render(); } }, [icon(o.p.id, 32), el('div', null, [el('b', null, [pieceOf(o.p.id)[0], el('span', { class: 'pd-lv', text: 'Lv.' + lvOf(o.p) })]), el('small', { text: o.m ? G.monName(o.m) + ' 佩着' : '收着' })])])));
    const card = (t, d, c, label, fn, o) => el('div', { class: 'pd-card' }, [el('div', { class: 'pd-tx' }, [el('div', { class: 'pd-name', text: t }), d, c ? costLine(s, c) : null]), el('div', { class: 'pd-act' }, [btn(label, fn, Object.assign({ disabled: !!(c && lack(s, c)), title: c ? lack(s, c) : '' }, o))])]);
    const next = Object.assign({}, p, { lv: lv + 1 }), g = meltGives(p);
    const right = el('div', { class: 'pd-list', style: 'gap:8px' }, [
      el('div', { class: 'pd-card', style: 'border-color:rgba(255,227,110,.35)' }, [icon(p.id, 64), el('div', { class: 'pd-tx' }, [nameLine(p), statLine(p, cur.m), el('div', { text: effectText(p.id, lv) }), el('div', { class: 'muted', text: `「${s.name}」${SLOTS[slotOf(p.id)][1]}位` })])]),
      lv < MAX ? card(`打磨到 Lv.${lv + 1}`, [statLine(next, cur.m), el('div', { text: effectText(p.id, lv + 1) })], cost.up(s, lv), '打磨', () => (upgrade(p) ? v.done(`「${pieceOf(p.id)[0]}」打磨到了 Lv.${lvOf(p)}。`, 'levelup') : fail(lack(s, cost.up(s, lv)))), { primary: true }) : el('div', { class: 'pd-bon', text: '已经磨到头了，再磨就薄了。' }),
      card('重刻副纹', el('div', { text: `现在是${STAT[p.sub] || '空的'}，会换成另外一项。主纹不变。` }), cost.recut(s), '重刻', () => (recut(p) ? v.done(`副纹变成了${STAT[p.sub]}。`) : fail(lack(s, cost.recut(s))))),
      card('熔掉', el('div', { text: `收回${G.ITEMS[s.ore].name} ×${g.ore}${g.shard ? `、客星屑 ×${g.shard}` : ''}${cur.m ? '。先从星灵身上取下来才能熔。' : ''}` }), null, '熔掉', () => G.ui.confirm(`熔掉「${pieceOf(p.id)[0]}」Lv.${lv}？`, () => { const r = melt(p); if (r) { v.piece = null; v.done('熔成了一小堆料。'); } }), { danger: true, disabled: !!cur.m }),
    ]);
    return el('div', { class: 'pd-cols' }, [left, right]);
  }

  // ---------- tab: wear ----------
  function wearTab(v) {
    if (!v.mon || !roster().includes(v.mon)) v.mon = G.S.team[0];
    const m = v.mon; if (!m) return el('div', { class: 'pd-empty', text: '队伍里还没有星灵。' });
    const w = worn(m), cnt = setCount(m), mons = v.single ? [m] : G.S.team.concat((G.S.box || []).filter((b) => Array.isArray(b.pd)));
    const left = el('div', { class: 'pd-list' }, mons.map((q) => el('button', { class: 'pd-it' + (q === m ? ' on' : ''), onclick: () => { v.mon = q; sfx('click'); v.render(); } }, [G.ui.monIcon(q.sp, 36, lum(q)), el('div', null, [el('b', { text: G.monName(q) }), el('small', { text: `Lv.${q.lv}　星佩 ${worn(q).filter(Boolean).length}/3` })])])));
    const now = G.statsOf(m), base = statsOf0(m);
    const stats = el('div', { class: 'pd-stats on' }, SUBS.map((k) => el('span', null, [el('span', { class: 'muted', text: STAT[k] + ' ' }), String(now[k]), now[k] > base[k] ? el('i', { text: '+' + (now[k] - base[k]) }) : null])));
    const mid = el('div', { class: 'pd-list', style: 'gap:7px' }, [
      SLOTS.map(([, sn], i) => el('button', { class: 'pd-slot' + (v.slot === i ? ' on' : ''), onclick: () => { v.slot = i; sfx('click'); v.render(); } }, w[i] ? [icon(w[i].id, 42), el('div', { style: 'flex:1;min-width:0' }, [nameLine(w[i]), statLine(w[i], m), el('div', { text: effectText(w[i].id, lvOf(w[i])) })])] : [el('div', { class: 'pd-hole', text: sn }), el('div', { class: 'muted', text: `${sn}位空着` })])),
      Object.keys(cnt).filter((k) => cnt[k] >= 2).map((k) => bonusBox(SETS.find((s) => s.id === k), cnt[k]))]);
    const i = v.slot, wants = Object.keys(cnt), cand = st().bag.filter((p) => known(p) && slotOf(p.id) === i).map((p) => ({ p, m: null })).concat(roster().filter((q) => q !== m && worn(q)[i]).map((q) => ({ p: worn(q)[i], m: q })));
    const score = (o) => (wants.includes(setOf(o.p.id).id) ? 100 : 0) + (resonant(m, o.p.id) ? 30 : 0) + setOf(o.p.id).tier * 5 + lvOf(o.p) - (o.m ? 200 : 0); cand.sort((a, b) => score(b) - score(a));
    const right = el('div', { class: 'pd-side' }, [el('div', { class: 'pd-list', style: 'flex:1;min-height:0' }, [
      el('div', { style: 'display:flex;align-items:center;justify-content:space-between;min-height:30px;flex:none' }, [el('b', { text: `可以佩在${SLOTS[i][1]}位` }), w[i] ? btn('取下', () => { unequip(m, i); v.done('', 'click'); }) : null]),
      cand.length ? cand.map((o) => el('button', { class: 'pd-it', onclick: () => { const from = o.m; if (equip(m, o.p)) v.done(from ? `从${G.monName(from)}那里换了过来。` : '', 'buff'); } }, [icon(o.p.id, 34), el('div', null, [el('b', null, [pieceOf(o.p.id)[0], el('span', { class: 'pd-lv', text: 'Lv.' + lvOf(o.p) })]), el('small', null, [statLine(o.p, m)]), el('small', { text: effectText(o.p.id, lvOf(o.p)) }), el('small', { class: 'muted', text: `「${setOf(o.p.id).name}」${o.m ? ` · ${G.monName(o.m)} 佩着` : ''}` })])]))
        : el('div', { class: 'pd-empty', text: `没有别的${SLOTS[i][1]}位星佩了。去机库找小铆打一枚。` })]), el('div', { class: 'pd-bon' }, [stats])]);
    return el('div', { class: 'pd-cols three' }, v.single ? [el('div', { class: 'pd-list', style: 'align-items:center;text-align:center;gap:8px' }, [G.ui.monIcon(m.sp, 130, lum(m)), el('div', { class: 'title', text: G.monName(m) }), el('div', { class: 'muted', text: `Lv.${m.lv}` }), el('div', { class: 'row' }, G.SPECIES[m.sp].el.map((e) => G.ui.elChip(e))), el('div', { class: 'muted', text: '矿石的属性和星灵一样时，主纹会更强。' })]), mid, right] : [left, mid, right]);
  }

  // ---------- block in the creature detail panel ----------
  (G.monDetailExt = G.monDetailExt || []).push((mon, refresh) => {
    if (!G.S.flags.boss_verda && !Array.isArray(mon.pd)) return null;
    if (!roster().includes(mon)) return null;
    style();
    const w = worn(mon), c = setCount(mon), act = Object.keys(c).filter((k) => c[k] >= 2).map((k) => { const s = SETS.find((q) => q.id === k); return `「${s.name}」${c[k] >= 3 ? '成纹' : '双佩'}`; });
    return el('div', null, [el('div', { class: 'sf-sec', style: 'margin-top:12px', text: '星佩' }), el('div', { class: 'pd-sock' }, [w.map((p, i) => (p ? el('span', { title: `${pieceOf(p.id)[0]} Lv.${lvOf(p)}：${effectText(p.id, lvOf(p))}` }, [icon(p.id, 36)]) : el('div', { class: 'pd-hole', text: SLOTS[i][1] }))),
      el('span', { class: 'muted', style: 'flex:1', text: act[0] || (w.some(Boolean) ? '同一纹样凑两枚就有效果' : '还没有佩戴星佩') }), btn('佩戴', () => open({ single: true, mon, onChange: refresh }), { primary: true })])]);
  });

  // ================================================================ the bench on the ship, first visit, log
  const WHO = '机械师 小铆';
  function visit() {
    if (st().intro) return open();
    G.ui.dialog(['你可算来了！别踩那根线。', '你带回来的矿石，老贝只会放秤上称。我拿一块磨了磨，结果它自己亮了。', '我给它穿了根绳，挂在货舱里那只磁铛蜥身上试了一天。它跑起来都不撞柱子了！',
      '一只星灵能挂三枚：核挂胸口，环套手脚，尾巴上再来一枚。三枚同一种纹样的话……你自己试，我不剧透。', '这枚「露核坠」是我打的第一枚，边有点歪。送你了，不许笑。'], { speaker: WHO, onDone() {
      st().intro = 1; gain(make('moss_c', 1, 'def')); changed(); sfx('win'); G.ui.toast('得到了星佩「露核坠」'); open({ tab: 'wear' }); } });
  }
  G.shipExt = G.shipExt || [];
  G.shipExt.push((room) => {
    if (room !== 'hangar' || !G.S.flags.boss_verda) return [];
    const x = 232, y = 446;
    return [{ id: 'pd_forge', x, y, hw: 36, h: 76, label: '星佩台', mark: st().intro ? null : '!', draw(c, t, hot) { c.save(); c.translate(x, y); drawForge(c, t, hot); c.restore(); }, onClick: visit }];
  });
  const total = () => sets().length * 3, madeN = () => Object.keys(st().made).filter((id) => pieceOf(id)).length;
  if (G.quests && G.quests.add) {
    const Q = (o) => G.quests.add(Object.assign({ tag: '支线', goal: 1 }, o));
    Q({ id: 'pd_1', title: '星佩 · 边有点歪', req: ['m_boss_verda'], desc: '小铆在机库里支了一张新台子，说矿石不该只拿去称斤两。去看看，再给一只星灵佩上星佩。', value: () => (roster().some((m) => worn(m).some(Boolean)) || st().q1 ? (st().q1 = 1) : 0), reward: { coins: 200, items: { ore_moss: 6 } } });
    Q({ id: 'pd_2', title: '星佩 · 三枚成纹', req: ['pd_1'], desc: '在机库的星佩台打制星佩，让一只星灵佩上同一纹样的核、环、尾三枚。', value: () => (roster().some((m) => Object.values(setCount(m)).includes(3)) || st().q2 ? (st().q2 = 1) : 0), reward: { coins: 600, items: { [SHARD]: 2 } } });
    Q({ id: 'pd_3', title: '星佩 · 磨到头', req: ['pd_2'], desc: '把一枚星佩打磨到 Lv.5。最后两级要用客星屑，赢下首领和巡航员就能扫到。', value: () => (st().bag.concat(roster().flatMap(worn)).some((p) => p && p.lv >= MAX) || st().q3 ? (st().q3 = 1) : 0), reward: { coins: 1500, items: { [SHARD]: 3 } } });
    Q({ id: 'pd_4', title: '星佩 · 小铆的样册', req: ['pd_2'], desc: '小铆想给每种星佩都留一张图样。矿石散在每一颗星球上，外环也有。', goal: 24, value: () => Math.min(24, madeN()), reward: { coins: 5000, items: { [SHARD]: 6, capsule3: 3 } } });
  }

  G.pendants = { SETS, addSet, open, openEquip: (mon, onChange) => open({ single: true, mon, onChange }), craft, equip, unequip, upgrade, recut, melt, meltGives, make, gain, worn, setCount, bonus, cost, lack, pieceOf, setOf, effectText, dressFoes, sources: battleSources, paint, state: st, total, MAX };
})();
