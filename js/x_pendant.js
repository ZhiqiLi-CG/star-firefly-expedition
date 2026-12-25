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
  const SLOTS = [['c', LL('核', 'Core')], ['r', LL('环', 'Ring')], ['t', LL('尾', 'Tail')]];
  const STAT = { hp: LL('体力', 'HP'), atk: LL('攻击', 'Attack'), def: LL('防御', 'Defense'), spa: LL('特攻', 'Spirit'), spd: LL('特防', 'Ward'), spe: LL('速度', 'Speed') };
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
  const elUp = (el) => ({ tell: () => LL(`${elName(el)}系招式更有力了！`, `Its ${elName(el)} moves hit harder!`), outPower: (x, v, M) => (M.el === el ? more(v, x.def.v) : v) });
  const elDown = (el) => ({ tell: () => LL(`${elName(el)}系伤害被削弱了！`, `${elName(el)} damage was softened!`), inDamage: (x, v, M) => (M.el === el ? less(v, x.def.v) : v) });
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
    { id: 'moss', name: LL('慢芽', 'Slow Bud'), tier: 1, note: LL('长得慢的东西，不容易断。', "What grows slowly doesn't break easily."),
      c: [LL('露核坠', 'Dewcore Pendant'), 'hp', 2, 4, LL('体力低于一半时，每回合结束恢复 {v}% 体力', 'Below half HP, recovers {v}% HP at the end of each turn'), { endTurn(x) { if (x.hpFrac() < 0.5) heal(x, x.def.v); } }],
      r: [LL('藤扣环', 'Vineclasp Ring'), 'def', 20, 40, LL('被物理招式击中时，有 {v}% 几率提高 1 级防御（每次上场一次）', 'When hit by a physical move, {v}% chance to raise Defense by 1 stage (once per entry)'), { hitBy(x, h) { if (on(x.self) && h.M.cat === 'phys' && !x.mem[x.def.key] && chance(x.def.v)) { once(x); rise(x, 'def', 1); } } }],
      t: [LL('落籽尾', 'Seedfall Tail'), 'spa', 3, 6, LL('苔系招式威力 +{v}%', 'Moss move power +{v}%'), elUp('moss')],
      two: [LL('登场时恢复 3% 体力', 'Recovers 3% HP on entry'), { enter(x) { heal(x, 3); } }],
      three: [LL('体力第一次低于 30% 时，恢复 10% 体力（每场一次）', 'Recovers 10% HP the first time HP falls below 30% (once per battle)'), { damaged(x) { if (x.hpFrac() < 0.3 && oncePerBattle(x)) heal(x, 10); } }] },
    { id: 'tide', name: LL('听潮', 'Tide-Listening'), tier: 1, note: LL('把珠子贴在耳边，里面一直在涨潮。', 'Hold the bead to your ear: inside, the tide is always coming in.'),
      c: [LL('珠核坠', 'Pearlcore Pendant'), 'spd', 10, 20, LL('每回合结束时，有 {v}% 几率解除自己的异常状态', 'At the end of each turn, {v}% chance to clear its own status condition'), { endTurn(x) { if (x.mon.status && chance(x.def.v)) { x.announce(); x.cure(); } } }],
      r: [LL('回澜环', 'Backwave Ring'), 'hp', 5, 10, LL('受到的焰系伤害 -{v}%', 'Flame damage taken -{v}%'), elDown('flame')],
      t: [LL('逆流尾', 'Upstream Tail'), 'spe', 3, 6, LL('潮系招式威力 +{v}%', 'Tide move power +{v}%'), elUp('tide')],
      two: [LL('每回合结束时恢复 1.5% 体力', 'Recovers 1.5% HP at the end of each turn'), { endTurn(x) { heal(x, 1.5); } }],
      three: [LL('体力全满时，回合结束会凝出一层水膜，可吸收相当于 5% 体力的伤害', 'At full HP, forms a film of water at the end of the turn that absorbs damage equal to 5% of max HP'), { endTurn(x) { if (x.hpFrac() >= 1) shield(x, 5, LL('水膜', 'Water Film')); } }] },
    { id: 'venom', name: LL('泥灯', 'Mud Lamp'), tier: 2, note: LL('沼泽里的灯是会眨眼的。', 'In the marsh, the lamps blink.'),
      c: [LL('鼓泡坠', 'Bubble Pendant'), 'hp', 10, 18, LL('被物理招式击中时，有 {v}% 几率让对手中毒', 'When hit by a physical move, {v}% chance to poison the foe'), { hitBy(x, h) { if (h.M.cat === 'phys' && x.canInflict(h.A, 'poison') && chance(x.def.v)) { x.announce(); x.inflict(h.A, 'poison'); } } }],
      r: [LL('沉沼环', 'Sinkmire Ring'), 'spd', 5, 10, LL('对手有异常状态时，它造成的伤害 -{v}%', 'Damage taken -{v}% while the foe has a status condition'), inIf((x) => !!(x.foe.mon && x.foe.mon.status), LL('对手使不上力气！', "The foe can't put its weight into it!"))],
      t: [LL('慢毒尾', 'Slow Venom Tail'), 'spa', 4, 8, LL('毒系招式威力 +{v}%', 'Venom move power +{v}%'), elUp('venom')],
      two: [LL('不会中毒', "Can't be poisoned"), { blockStatus: (x, s) => s === 'poison' }],
      three: [LL('对手有异常状态时，自己的招式威力 +8%', 'Move power +8% while the foe has a status condition'), { tell: LL('趁它难受的时候！', "Strike while it's ailing!"), outPower: (x, v) => (x.foe.mon && x.foe.mon.status ? more(v, 8) : v) }] },
    { id: 'flame', name: LL('余火', 'Banked Fire'), tier: 2, note: LL('看着灭了，里面还红着。', "It looks dead, but it's still red inside."),
      c: [LL('熔芯坠', 'Meltcore Pendant'), 'atk', 5, 9, LL('体力低于一半时，招式威力 +{v}%', 'Move power +{v}% below half HP'), outIf((x) => x.hpFrac() < 0.5, LL('余火烧起来了！', 'The banked fire flares up!'))],
      r: [LL('炉口环', 'Furnace-Mouth Ring'), 'def', 7, 14, LL('受到的霜系伤害 -{v}%', 'Frost damage taken -{v}%'), elDown('frost')],
      t: [LL('火绒尾', 'Tinder Tail'), 'spa', 4, 8, LL('焰系招式威力 +{v}%', 'Flame move power +{v}%'), elUp('flame')],
      two: [LL('伤害招式命中时，有 8% 几率使对手灼伤', 'Damaging moves have an 8% chance to burn the foe'), { afterAttack(x, h) { if (h.total > 0 && x.canInflict(x.foe, 'burn') && chance(8)) { x.announce(); x.inflict(x.foe, 'burn'); } } }],
      three: [LL('击倒对手后，攻击与特攻中较高的一项提高 1 级（每次上场一次）', 'After downing a foe, raises the higher of Attack and Spirit by 1 stage (once per entry)'), { foeFainted(x) { if (once(x)) rise(x, best(x), 1); } }] },
    { id: 'gear', name: LL('发条', 'Clockwork'), tier: 2, note: LL('上紧了，它自己会找时候松开。', 'Wind it tight, and it picks its own moment to let go.'),
      c: [LL('簧匣坠', 'Springbox Pendant'), 'def', 6, 12, LL('上场后第 3 回合开始，受到的伤害 -{v}%，持续 2 回合', 'From the 3rd turn after entry, damage taken -{v}% for 2 turns'), inIf((x) => turnsOut(x) === 3 || turnsOut(x) === 4, LL('簧匣合上了！', 'The spring box snaps shut!'))],
      r: [LL('齿扣环', 'Cogclasp Ring'), 'atk', 4, 8, LL('械系招式威力 +{v}%', 'Gear move power +{v}%'), elUp('gear')],
      t: [LL('回弹尾', 'Rebound Tail'), 'spe', 5, 10, LL('速度不会被对手降低；招式的命中率 +{v}%', "Foes can't lower its Speed; move accuracy +{v}%"), { tell: LL('弹回了原位！', 'It sprang right back!'), blockDrop: (x, s) => s === 'spe', accuracy: (x, v) => more(v, x.def.v) }],
      two: [LL('每次上场后，第一次命中的伤害招式威力 +8%', 'The first damaging move to land after each entry has +8% power'), { tell: LL('第一下拧得最紧！', 'The first turn of the key is the tightest!'), outPower: (x, v) => (x.mem[x.def.key] ? v : more(v, 8)), afterAttack(x) { x.mem[x.def.key] = 1; } }],
      three: [LL('上场后每逢第 3 回合，招式威力 +15%', 'Move power +15% on every 3rd turn after entry'), { loud: 1, tell: LL('咔哒一声，发条到头了！', 'Click! The clockwork is fully wound!'), outPower: (x, v) => (turnsOut(x) > 0 && turnsOut(x) % 3 === 0 ? more(v, 15) : v) }] },
    { id: 'bolt', name: LL('蓄雷', 'Pent Thunder'), tier: 2, note: LL('挨一下，记一下，还一下。', 'Take a hit, note it down, pay it back.'),
      c: [LL('电池坠', 'Battery Pendant'), 'spa', 6, 12, LL('受到伤害后，下一次命中的伤害招式威力 +{v}%', 'After taking damage, the next damaging move to land has +{v}% power'), { tell: LL('把挨的打存起来还了回去！', 'It saved up the blow and paid it back!'), outPower: (x, v) => (x.mem[x.def.key] ? more(v, x.def.v) : v), afterAttack(x) { x.mem[x.def.key] = 0; }, hitBy(x) { x.mem[x.def.key] = 1; } }],
      r: [LL('绝缘环', 'Insulator Ring'), 'spd', 7, 14, LL('受到的雷系伤害 -{v}%', 'Bolt damage taken -{v}%'), elDown('bolt')],
      t: [LL('导线尾', 'Live-Wire Tail'), 'spe', 4, 8, LL('雷系招式威力 +{v}%', 'Bolt move power +{v}%'), elUp('bolt')],
      two: [LL('会心率 +4%', 'Critical rate +4%'), { loud: 1, tell: LL('火花正好打在要害上！', 'The spark lands right where it hurts!'), critRate: (x, v) => Math.min(1, v + 0.04) }],
      three: [LL('伤害招式命中时，有 12% 几率降低对手 1 级速度', "Damaging moves have a 12% chance to lower the foe's Speed by 1 stage"), { afterAttack(x, h) { if (h.total > 0 && on(x.foe) && x.foe.st.spe > -6 && chance(12)) { x.announce(); x.stage(x.foe, 'spe', -1); } } }] },
    { id: 'rock', name: LL('叠岩', 'Layered Rock'), tier: 3, note: LL('一层压一层，压的是时间。', 'Layer on layer, and what presses down is time.'),
      c: [LL('岩心坠', 'Rockcore Pendant'), 'def', 8, 15, LL('体力全满时，受到的伤害 -{v}%', 'Damage taken -{v}% at full HP'), inIf((x) => x.hpFrac() >= 1, LL('最外面那层挡住了！', 'The outermost layer held!'))],
      r: [LL('页岩环', 'Shale Ring'), 'hp', 7, 14, LL('防御和特防不会被对手降低；受到的潮系伤害 -{v}%', "Foes can't lower its Defense or Ward; Tide damage taken -{v}%"), { tell: LL('岩层纹丝不动！', "The rock doesn't budge!"), blockDrop: (x, s) => s === 'def' || s === 'spd', inDamage: (x, v, M) => (M.el === 'tide' ? less(v, x.def.v) : v) }],
      t: [LL('石锤尾', 'Stone Hammer Tail'), 'atk', 5, 10, LL('岩系招式威力 +{v}%', 'Rock move power +{v}%'), elUp('rock')],
      two: [LL('登场时披上一层石壳，可吸收相当于 5% 体力的伤害', 'Puts on a stone shell on entry that absorbs damage equal to 5% of max HP'), { enter(x) { shield(x, 5, LL('石壳', 'Stone Shell')); } }],
      three: [LL('体力高于一半时，致命的一击会留下 1 点体力（每场一次）', 'Above half HP, survives a knockout blow with 1 HP (once per battle)'), { loud: 1, tell: LL('裂了，但没有碎！', 'Cracked, but not broken!'), endure: (x, d) => (d >= x.mon.hp && x.mon.hp > 1 && x.hpFrac() > 0.5 && oncePerBattle(x) ? x.mon.hp - 1 : d) }] },
    { id: 'frost', name: LL('薄冰', 'Thin Ice'), tier: 3, note: LL('走在上面的人，都会慢下来。', 'Everyone who walks on it slows down.'),
      c: [LL('霜蕊坠', 'Frostpistil Pendant'), 'spd', 14, 24, LL('被特殊招式击中时，有 {v}% 几率降低对手 1 级速度', "When hit by a Spirit move, {v}% chance to lower the foe's Speed by 1 stage"), { hitBy(x, h) { if (h.M.cat === 'spec' && on(h.A) && h.A.st.spe > -6 && chance(x.def.v)) { x.announce(); x.stage(h.A, 'spe', -1); } } }],
      r: [LL('冰棱环', 'Icicle Ring'), 'def', 8, 16, LL('受到的焰系伤害 -{v}%', 'Flame damage taken -{v}%'), elDown('flame')],
      t: [LL('雪线尾', 'Snowline Tail'), 'spa', 5, 10, LL('霜系招式威力 +{v}%', 'Frost move power +{v}%'), elUp('frost')],
      two: [LL('不会被灼伤', "Can't be burned"), { blockStatus: (x, s) => s === 'burn' }],
      three: [LL('对手的速度被降低过时，自己的招式威力 +9%', "Move power +9% while the foe's Speed is lowered"), { tell: LL('脚下打滑的对手躲不开！', "A foe that's slipping can't dodge!"), outPower: (x, v) => (x.foe.st.spe < 0 ? more(v, 9) : v) }] },
    { id: 'gale', name: LL('顺风', 'Fair Wind'), tier: 3, note: LL('风不推人，只是不拦着。', "The wind doesn't push. It just doesn't stand in the way."),
      c: [LL('羽囊坠', 'Downpouch Pendant'), 'spe', 5, 10, LL('招式的命中率 +{v}%', 'Move accuracy +{v}%'), { loud: 1, tell: LL('风把它送到了！', 'The wind carried it home!'), accuracy: (x, v) => more(v, x.def.v) }],
      r: [LL('旋叶环', 'Whirleaf Ring'), 'spd', 6, 12, LL('受到的星系伤害 -{v}%', 'Star damage taken -{v}%'), elDown('star')],
      t: [LL('飞羽尾', 'Flight-Feather Tail'), 'atk', 5, 10, LL('风系招式威力 +{v}%', 'Gale move power +{v}%'), elUp('gale')],
      two: [LL('每次上场后的第一回合，招式先制度 +1', 'Moves gain +1 priority on the first turn after each entry'), { loud: 1, tell: LL('借着落地的风抢先一步！', 'It rides its landing wind and moves first!'), priority: (x, v) => (turnsOut(x) === 1 ? v + 1 : v) }],
      three: [LL('体力第一次低于 1/3 时，速度提高 1 级（每场一次）', 'Raises Speed by 1 stage the first time HP falls below 1/3 (once per battle)'), { damaged(x) { if (x.hpFrac() < 1 / 3 && oncePerBattle(x)) rise(x, 'spe', 1); } }] },
    { id: 'shade', name: LL('月缺', 'Waning Moon'), tier: 3, note: LL('缺的那一口，是它自己藏起来的。', 'The missing bite? It hid that itself.'),
      c: [LL('缺月坠', 'Waning Moon Pendant'), 'atk', 4, 8, LL('恢复自己造成伤害的 {v}%', 'Recovers {v}% of the damage it deals'), { afterAttack(x, h) { const f = (h.total * x.def.v) / 100 / x.maxHp(); if (h.total > 0 && x.hpFrac() < 1 && f * x.maxHp() >= 1) { if (once(x)) x.announce(); x.heal(f); } } }],
      r: [LL('暗帘环', 'Dark Drape Ring'), 'hp', 8, 14, LL('被击倒时，让对手失去相当于自己最大体力 {v}% 的体力', "When downed, the attacker loses HP equal to {v}% of the wearer's max HP"), { hitBy(x, h) { if (x.mon.hp <= 0 && on(h.A)) { x.announce(); x.hurt(h.A, Math.floor((x.maxHp() * x.def.v) / 100), LL(`${x.who(h.A)} 被暗帘裹住了！`, `${x.who(h.A)} is wrapped in the dark drape!`)); } } }],
      t: [LL('长影尾', 'Long Shadow Tail'), 'spa', 5, 10, LL('影系招式威力 +{v}%', 'Shade move power +{v}%'), elUp('shade')],
      two: [LL('对手体力不足 1/3 时，招式威力 +8%', 'Move power +8% while the foe is below 1/3 HP'), { tell: LL('影子先一步到了！', 'The shadow got there first!'), outPower: (x, v) => (x.foe.mon && x.foe.mon.hp / x.b.maxHp(x.foe.mon) < 1 / 3 ? more(v, 8) : v) }],
      three: [LL('对手有异常状态，或体力不足 1/3 时，会心率 +10%', 'Critical rate +10% while the foe has a status condition or is below 1/3 HP'), { loud: 1, tell: LL('看见了缺口！', 'It sees the gap!'), critRate: (x, v) => (x.foe.mon && (x.foe.mon.status || x.foe.mon.hp / x.b.maxHp(x.foe.mon) < 1 / 3) ? Math.min(1, v + 0.1) : v) }] },
    { id: 'brawl', name: LL('擂鼓', 'Drumbeat'), tier: 3, note: LL('第三声响的时候，没人还坐着。', 'By the third beat, nobody is still in their seat.'),
      c: [LL('鼓心坠', 'Drumheart Pendant'), 'atk', 1.5, 3, LL('每命中一次伤害招式，之后的威力 +{v}%，最多叠 3 次，下场后清零', 'Each damaging hit adds +{v}% power to later ones, up to 3 times; resets on leaving the field'), { tell: LL('鼓点越来越密！', 'The drumbeat quickens!'), outPower: (x, v) => more(v, x.def.v * Math.min(3, x.mem[x.def.key] || 0)), afterAttack(x, h) { if (h.total > 0) x.mem[x.def.key] = (x.mem[x.def.key] || 0) + 1; } }],
      r: [LL('缠手环', 'Handwrap Ring'), 'def', 8, 16, LL('攻击不会被对手降低；受到的影系伤害 -{v}%', "Foes can't lower its Attack; Shade damage taken -{v}%"), { tell: LL('缠得很紧！', 'Wrapped good and tight!'), blockDrop: (x, s) => s === 'atk', inDamage: (x, v, M) => (M.el === 'shade' ? less(v, x.def.v) : v) }],
      t: [LL('步点尾', 'Footwork Tail'), 'spe', 5, 10, LL('斗系招式威力 +{v}%', 'Brawl move power +{v}%'), elUp('brawl')],
      two: [LL('自己的体力比例低于对手时，招式威力 +6%', 'Move power +6% while it has a smaller share of HP left than the foe'), { tell: LL('越打越不服气！', 'The longer it fights, the less it will yield!'), outPower: (x, v) => (x.foe.mon && x.hpFrac() < x.foe.mon.hp / x.b.maxHp(x.foe.mon) ? more(v, 6) : v) }],
      three: [LL('击倒对手后，恢复 10% 体力', 'Recovers 10% HP after downing a foe'), { foeFainted(x) { heal(x, 10); } }] },
    { id: 'star', name: LL('星轨', 'Star Track'), tier: 4, note: LL('走过一圈，还会回来。', 'Once around, and it comes back again.'),
      c: [LL('恒星坠', 'Fixed Star Pendant'), 'spa', 5, 9, LL('效果拔群的招式威力 +{v}%', 'Telling hits deal +{v}% power'), outIf((x, M) => !!M.el && G.typeMult(M.el, foeEls(x)) > 1, LL('正中轨道！', 'Dead on its orbit!'))],
      r: [LL('行星环', 'Planet Ring'), 'hp', 6, 11, LL('受到的效果拔群的伤害 -{v}%', 'Damage taken from telling hits -{v}%'), inIf((x, M, mult) => mult > 1, LL('绕开了一部分！', 'Part of it swung wide!'))],
      t: [LL('彗星尾', 'Comet Tail'), 'spe', 6, 12, LL('星系招式威力 +{v}%', 'Star move power +{v}%'), elUp('star')],
      two: [LL('所有伤害招式威力 +4%', 'All damaging moves have +4% power'), { tell: LL('星轨亮了起来！', 'The star track lights up!'), outPower: (x, v) => more(v, 4) }],
      three: [LL('每次上场后的第一次命中，会凝出一层星幕，可吸收相当于 8% 体力的伤害', 'The first hit it lands after each entry forms a veil of stars that absorbs damage equal to 8% of max HP'), { afterAttack(x) { if (once(x)) shield(x, 8, LL('星幕', 'Star Veil')); } }] },
    { id: 'chime', name: LL('余音', 'Lingering Note'), tier: 4, note: LL('敲的人走了，声音还在。', 'The one who struck it has gone. The sound is still here.'),
      c: [LL('共鸣坠', 'Resonance Pendant'), 'spd', 25, 45, LL('每回合结束时，有 {v}% 几率让一项被降低的能力回升 1 级', 'At the end of each turn, {v}% chance to restore 1 stage of a lowered stat'), { endTurn(x) { const k = lowStat(x); if (k && chance(x.def.v)) { x.announce(); x.stage(x.self, k, 1); } } }],
      r: [LL('静音环', 'Mute Ring'), 'hp', 7, 14, LL('不会睡着；受到的鸣系伤害 -{v}%', "Can't be put to sleep; Chime damage taken -{v}%"), { tell: LL('四周忽然很安静。', 'Suddenly, everything is very quiet.'), blockStatus: (x, s) => s === 'sleep', inDamage: (x, v, M) => (M.el === 'chime' ? less(v, x.def.v) : v) }],
      t: [LL('回声尾', 'Echo Tail'), 'spa', 6, 12, LL('鸣系招式威力 +{v}%', 'Chime move power +{v}%'), elUp('chime')],
      two: [LL('连续使用同一属性的招式时，威力 +6%', 'Power +6% when using moves of the same element in a row'), { tell: LL('和上一声叠在了一起！', 'It rings on top of the last note!'), outPower: (x, v, M) => (M.el && x.mem[x.def.key] === M.el ? more(v, 6) : v), afterAttack(x, h) { x.mem[x.def.key] = h.M.el; } }],
      three: [LL('伤害招式命中后，有 20% 几率响起回声，再造成其中 25% 的伤害', 'After a damaging hit, 20% chance of an echo that deals 25% of the damage again'), { afterAttack(x, h) { if (h.total >= 4 && on(x.foe) && chance(20)) { x.announce(); x.hurt(x.foe, Math.floor(h.total * 0.25), LL(`回声又打中了 ${x.who(x.foe)}！`, `${x.who(x.foe)} is struck again by the echo!`)); } } }] },
    { id: 'guest', el: 'plain', ore: SHARD, name: LL('远客', 'Far Guest'), tier: 4, note: LL('用交过手的人留下的碎屑打成，每一枚都认得几张脸。', "Made from dust left by those you've faced. Each one knows a few faces."),
      c: [LL('行囊坠', 'Rucksack Pendant'), 'hp', 4, 8, LL('战斗中途换上场时，恢复 {v}% 体力', 'Recovers {v}% HP when switched in mid-battle'), { enter(x) { if (x.b.turnNo > 0) heal(x, x.def.v); } }],
      r: [LL('旧约环', 'Old Promise Ring'), 'def', 4, 8, LL('对战首领时，受到的伤害 -{v}%', 'Damage taken -{v}% in boss battles'), inIf((x) => x.b.kind === 'boss', LL('旧约还算数！', 'The old promise still holds!'))],
      t: [LL('归途尾', 'Homeward Tail'), 'atk', 4, 8, LL('对手等级不低于自己时，招式威力 +{v}%', 'Move power +{v}% against foes of equal or higher level'), outIf((x) => !!x.foe.mon && x.foe.mon.lv >= x.mon.lv, LL('走远路的不怕高山！', 'Long roads teach you not to mind a mountain!'))],
      two: [LL('每回合结束时，有 25% 几率解除自己的异常状态', 'At the end of each turn, 25% chance to clear its own status condition'), { endTurn(x) { if (x.mon.status && chance(25)) { x.announce(); x.cure(); } } }],
      three: [LL('队伍里只剩它还站着时，招式威力 +12%', 'Move power +12% while it is the last one standing on the team'), { tell: LL('还有我在！', "I'm still here!"), outPower: (x, v) => (x.self.team.length > 1 && x.self.team.filter((m) => m.hp > 0).length === 1 ? more(v, 12) : v) }] },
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
      if (c[k] >= 2) list.push(source(side.mem, k + '_2', S.name + LL('·双佩', ' · Pair'), 0, S.two[1]));
      if (c[k] >= 3) list.push(source(side.mem, k + '_3', S.name + LL('·成纹', ' · Full Pattern'), 0, S.three[1]));
    }
    cache.set(side.mem, list);
    return list;
  }
  (G.battleExt = G.battleExt || []).push(battleSources);

  // ================================================================ state, costs, actions
  G.ITEMS[SHARD] = { name: LL('客星屑', 'Gueststar Dust'), kind: 'pd', desc: LL('赢下像样的对手后，从场地上扫起来的亮屑。小铆拿它打「远客」星佩，也用它给高阶星佩封边。', 'Bright dust swept up after beating a worthy opponent. Rivet forges Far Guest pendants from it and uses it to seal the edges of high-level ones.'),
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
    if (G.itemCount(s.ore) < c.ore) return LL(`${G.ITEMS[s.ore].name}不够`, `Not enough ${G.ITEMS[s.ore].name}`);
    if (c.any && gritOf(s, c.ore).reduce((n, o) => n + o.n, 0) < c.any) return LL('打磨用的矿石不够', 'Not enough ore for grit');
    if (c.shard && G.itemCount(SHARD) < c.shard) return LL('客星屑不够', 'Not enough Gueststar Dust');
    if (G.S.coins < c.coins) return LL('星币不够', 'Not enough Star Coins');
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
  // Re-cutting does not repeat itself: every other side stat turns up once before any comes back, so a wanted one takes at most 4 tries.
  // p.cut = the side stats this pendant has shown in the current round (the present one included).
  const recutPool = (p) => SUBS.filter((k) => k !== pieceOf(p.id)[1] && k !== p.sub);
  const recutSeen = (p) => { const pool = recutPool(p), seen = (Array.isArray(p.cut) ? p.cut : []).filter((k) => STAT[k] && k !== pieceOf(p.id)[1]), had = seen.includes(p.sub) ? seen : seen.concat(STAT[p.sub] ? [p.sub] : []); return pool.some((k) => !had.includes(k)) ? had : (STAT[p.sub] ? [p.sub] : []); };
  const recutLeft = (p) => { const had = recutSeen(p); return recutPool(p).filter((k) => !had.includes(k)); };
  function recut(p) {
    const s = setOf(p.id); if (!pay(s, cost.recut(s))) return false;
    const had = recutSeen(p), next = G.pick(recutLeft(p)); edit(p, () => { p.sub = next; p.cut = had.concat(next); }); changed(); return true;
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
    G.addItem(SHARD, n); G.ui.toast(LL(`扫到了${G.ITEMS[SHARD].name} ×${n}`, `Swept up ${G.ITEMS[SHARD].name} ×${n}`), 2600); G.save();
  });
  G.on('towerFloor', (d) => { if (d.floor % 5 === 0 && G.S.flags.boss_verda) { G.addItem(SHARD, 1); G.ui.toast(LL(`第 ${d.floor} 层的角落里有一粒${G.ITEMS[SHARD].name}。`, `There is a grain of ${G.ITEMS[SHARD].name} in a corner of floor ${d.floor}.`), 2600); } });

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
    if (s) setTimeout(() => G.ui.toast(LL(`对手的主将佩着「${s.name}」。`, `The opponent's ace wears ${s.name} pendants.`), 2600), 900);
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
  const statLine = (p, mon) => { const lv = lvOf(p), r = mon && resonant(mon, p.id), m = mainPct(p.id, lv) * (r ? 1.25 : 1); return [el('span', { class: 'pd-main', text: LL(`${STAT[pieceOf(p.id)[1]]} +${pct(m)}%${r ? '（同系）' : ''}`, `${STAT[pieceOf(p.id)[1]]} +${pct(m)}%${r ? ' (match)' : ''}`) }), STAT[p.sub] ? el('span', { class: 'pd-sub', text: LL(`　${STAT[p.sub]} +${pct(subPct(lv))}%`, `\u2003${STAT[p.sub]} +${pct(subPct(lv))}%`) }) : null]; };
  const nameLine = (p) => el('div', { class: 'pd-name' }, [pieceOf(p.id)[0], el('span', { class: 'pd-lv', text: 'Lv.' + lvOf(p) })]);
  function costLine(s, c) {
    const it = (id, n, have) => el('span', { class: have < n ? 'no' : '', title: G.ITEMS[id].name }, [itemPic(id, 16), `${G.ITEMS[id].name} ${have}/${n}`]);
    return el('div', { class: 'pd-cost' }, [it(s.ore, c.ore, G.itemCount(s.ore)), c.shard ? it(SHARD, c.shard, G.itemCount(SHARD)) : null,
      c.any ? (() => { const h = gritOf(s, c.ore).reduce((n, o) => n + o.n, 0); return el('span', { class: h < c.any ? 'no' : '', title: LL('别的矿石都行，先用便宜的', 'Any other ore works; cheapest first'), text: LL(`任意矿石 ${h}/${c.any}`, `Any ore ${h}/${c.any}`) }); })() : null,
      el('span', { class: G.S.coins < c.coins ? 'no' : '', text: LL(`星币 ${c.coins}`, `Coins ${c.coins}`) })]);
  }
  const bonusBox = (s, n) => el('div', { class: 'pd-bon' }, [el('div', { class: n == null || n >= 2 ? 'on' : '' }, [el('b', { text: LL('双佩', 'Pair') }), s.two[0]]), el('div', { class: n == null || n >= 3 ? 'on' : '' }, [el('b', { text: LL('成纹', 'Full Pattern') }), s.three[0]])]);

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
    G.ui.modal({ title: v.single ? LL('佩戴星佩', 'Equip Pendants') : LL('小铆的星佩台', "Rivet's Pendant Forge"), wide: true, body, onClose: () => { view = prev; } });
    return v;
  }
  const fail = (t) => { sfx('error'); G.ui.toast(t); };
  function top(v) {
    const tab = (id, text) => el('button', { class: 'tab' + (v.tab === id ? ' on' : ''), text, onclick: () => { v.tab = id; v.render(); } });
    return el('div', { class: 'pd-top' }, [v.single ? el('span', { class: 'muted', text: LL('一只星灵有三个佩位：核、环、尾。同一纹样凑两枚、三枚，会有额外的效果。', 'A Lumen has three slots: Core, Ring and Tail. Two or three pendants of one pattern bring extra effects.') }) : el('div', { class: 'tabs' }, [tab('craft', LL('打制', 'Forge')), tab('keep', LL('打磨与熔炼', 'Polish & Melt')), tab('wear', LL('佩戴', 'Equip'))]),
      v.single ? null : el('div', { class: 'pd-purse' }, [el('span', { title: LL('客星屑：赢下首领和巡航员后得到', 'Gueststar Dust: earned by beating bosses and Wayfarers') }, [itemPic(SHARD, 18), String(G.itemCount(SHARD))]), el('span', { text: LL(`${G.S.coins} 星币`, `${G.S.coins} Coins`) })])]);
  }

  // ---------- tab: cut ----------
  function craftTab(v) {
    const list = sets(); if (!list.includes(v.set)) v.set = list.find((s) => !lack(s, cost.craft(s))) || list.find(reachable) || list[0];
    const s = v.set, seen = reachable(s), pl = planetOf(s), c = cost.craft(s), why = lack(s, c);
    const left = el('div', { class: 'pd-list' }, list.map((q) => { const ok = reachable(q); return el('button', { class: 'pd-it' + (q === s ? ' on' : '') + (ok ? '' : ' dim'), onclick: () => { v.set = q; sfx('click'); v.render(); } }, [icon(q.id + '_c', 32, { dim: !ok }), el('div', null, [el('b', { text: LL(`「${q.name}」`, q.name) }), el('small', { text: `${G.ITEMS[q.ore].name} ×${G.itemCount(q.ore)}` })])]); }));
    const right = el('div', { class: 'pd-list', style: 'gap:8px' }, [
      el('div', { style: 'display:flex;align-items:baseline;gap:10px;flex-wrap:wrap' }, [el('span', { class: 'title', text: LL(`「${s.name}」`, s.name) }), el('span', { class: 'muted', text: s.note })]),
      el('div', { class: 'pd-cost', style: 'flex:none' }, [el('span', { class: 'muted', text: LL('每枚用料', 'Cost each') }), costLine(s, c)]),
      seen ? null : el('div', { class: 'pd-bon', text: s.ore === SHARD ? LL('还没有客星屑。赢下首领、巡航员，或登上试炼之塔的每个第五层，就能扫到一些。', "No Gueststar Dust yet. You'll sweep some up by beating bosses and Wayfarers, or on every fifth floor of the Trial Tower.") : LL(`还没见过这种矿石。它产自${pl ? pl.name : '更远的地方'}。`, `You haven't seen this ore yet. It comes from ${pl ? pl.name : 'somewhere farther out'}.`) }),
      SLOTS.map(([k, sn]) => { const id = s.id + '_' + k, P = s[k], own = st().bag.concat(roster().flatMap((m) => (Array.isArray(m.pd) ? m.pd : []))).filter((p) => p && p.id === id).length;
        return el('div', { class: 'pd-card' }, [icon(id, 46, { dim: !seen }), el('div', { class: 'pd-tx' }, [el('div', { class: 'pd-name' }, [P[0], el('span', { class: 'muted', style: 'font-size:12px;font-weight:400;margin-left:8px', text: LL(`${sn}位${own ? ` · 已有 ${own}` : ''}`, `${sn}${own ? ` · own ${own}` : ''}`) })]), el('span', { class: 'pd-main', text: `${STAT[P[1]]} +${pct(mainPct(id, 1))}%` }), el('span', { class: 'pd-sub', text: LL('　副纹随机', '\u2003Random sub stat') }), el('div', { text: effectText(id, 1) })]),
          el('div', { class: 'pd-act' }, [btn(LL('打制', 'Forge'), () => { const p = craft(id); if (!p) return fail(lack(s, c) || LL('现在打不了', "Can't forge this right now")); v.done(LL(`打好了「${P[0]}」，副纹是${STAT[p.sub]}。`, `Forged a ${P[0]}. Sub stat: ${STAT[p.sub]}.`), 'win'); }, { primary: true, disabled: !!why, title: why })])]); }),
      bonusBox(s)]);
    return el('div', { class: 'pd-cols' }, [left, right]);
  }

  // ---------- tab: improve, re-cut, melt ----------
  function keepTab(v) {
    const all = st().bag.filter(known).map((p) => ({ p, m: null })).concat(roster().flatMap((m) => worn(m).filter(Boolean).map((p) => ({ p, m }))));
    const rank = (o) => SETS.indexOf(setOf(o.p.id)) * 10 + slotOf(o.p.id); all.sort((a, b) => !a.m - !b.m || rank(a) - rank(b) || lvOf(b.p) - lvOf(a.p));
    if (!all.length) return el('div', { class: 'pd-empty', text: LL('还没有星佩。先去「打制」打一枚吧。', 'No pendants yet. Make one in the Forge tab first.') });
    let cur = all.find((o) => o.p === v.piece); if (!cur) { cur = all[0]; v.piece = cur.p; }
    const p = cur.p, s = setOf(p.id), lv = lvOf(p), left = el('div', { class: 'pd-list' }, all.map((o) => el('button', { class: 'pd-it' + (o.p === p ? ' on' : ''), onclick: () => { v.piece = o.p; sfx('click'); v.render(); } }, [icon(o.p.id, 32), el('div', null, [el('b', null, [pieceOf(o.p.id)[0], el('span', { class: 'pd-lv', text: 'Lv.' + lvOf(o.p) })]), el('small', { text: o.m ? LL(G.monName(o.m) + ' 佩着', 'On ' + G.monName(o.m)) : LL('收着', 'In storage') })])])));
    const card = (t, d, c, label, fn, o) => el('div', { class: 'pd-card' }, [el('div', { class: 'pd-tx' }, [el('div', { class: 'pd-name', text: t }), d, c ? costLine(s, c) : null]), el('div', { class: 'pd-act' }, [btn(label, fn, Object.assign({ disabled: !!(c && lack(s, c)), title: c ? lack(s, c) : '' }, o))])]);
    const next = Object.assign({}, p, { lv: lv + 1 }), g = meltGives(p);
    const right = el('div', { class: 'pd-list', style: 'gap:8px' }, [
      el('div', { class: 'pd-card', style: 'border-color:rgba(255,227,110,.35)' }, [icon(p.id, 64), el('div', { class: 'pd-tx' }, [nameLine(p), statLine(p, cur.m), el('div', { text: effectText(p.id, lv) }), el('div', { class: 'muted', text: LL(`「${s.name}」${SLOTS[slotOf(p.id)][1]}位`, `${s.name} · ${SLOTS[slotOf(p.id)][1]}`) })])]),
      lv < MAX ? card(LL(`打磨到 Lv.${lv + 1}`, `Polish to Lv.${lv + 1}`), [statLine(next, cur.m), el('div', { text: effectText(p.id, lv + 1) })], cost.up(s, lv), LL('打磨', 'Polish'), () => (upgrade(p) ? v.done(LL(`「${pieceOf(p.id)[0]}」打磨到了 Lv.${lvOf(p)}。`, `${pieceOf(p.id)[0]} polished to Lv.${lvOf(p)}.`), 'levelup') : fail(lack(s, cost.up(s, lv)))), { primary: true }) : el('div', { class: 'pd-bon', text: LL('已经磨到头了，再磨就薄了。', 'Fully polished. Any more and it would wear thin.') }),
      card(LL('重刻副纹', 'Recut Sub Stat'), el('div', { text: LL(`现在是${STAT[p.sub] || '空的'}，会换成：${recutLeft(p).map((k) => STAT[k]).join('、')} 中的一项。出过的不会重复，主纹不变。`, `Now ${STAT[p.sub] || 'empty'}; it will become one of: ${recutLeft(p).map((k) => STAT[k]).join(', ')}. No repeats within a round; the main stat stays.`) }), cost.recut(s), LL('重刻', 'Recut'), () => (recut(p) ? v.done(LL(`副纹变成了${STAT[p.sub]}。`, `The sub stat is now ${STAT[p.sub]}.`)) : fail(lack(s, cost.recut(s))))),
      card(LL('熔掉', 'Melt'), el('div', { text: LL(`收回${G.ITEMS[s.ore].name} ×${g.ore}${g.shard ? `、客星屑 ×${g.shard}` : ''}${cur.m ? '。先从星灵身上取下来才能熔。' : ''}`, `Returns ${G.ITEMS[s.ore].name} ×${g.ore}${g.shard ? `, Gueststar Dust ×${g.shard}` : ''}${cur.m ? '. Take it off the Lumen before melting.' : ''}`) }), null, LL('熔掉', 'Melt'), () => G.ui.confirm(LL(`熔掉「${pieceOf(p.id)[0]}」Lv.${lv}？`, `Melt down ${pieceOf(p.id)[0]} Lv.${lv}?`), () => { const r = melt(p); if (r) { v.piece = null; v.done(LL('熔成了一小堆料。', 'Melted down to a small heap of material.')); } }), { danger: true, disabled: !!cur.m }),
    ]);
    return el('div', { class: 'pd-cols' }, [left, right]);
  }

  // ---------- tab: wear ----------
  function wearTab(v) {
    if (!v.mon || !roster().includes(v.mon)) v.mon = G.S.team[0];
    const m = v.mon; if (!m) return el('div', { class: 'pd-empty', text: LL('队伍里还没有星灵。', 'No Lumens on your team yet.') });
    const w = worn(m), cnt = setCount(m), mons = v.single ? [m] : G.S.team.concat((G.S.box || []).filter((b) => Array.isArray(b.pd)));
    const left = el('div', { class: 'pd-list' }, mons.map((q) => el('button', { class: 'pd-it' + (q === m ? ' on' : ''), onclick: () => { v.mon = q; sfx('click'); v.render(); } }, [G.ui.monIcon(q.sp, 36, lum(q)), el('div', null, [el('b', { text: G.monName(q) }), el('small', { text: LL(`Lv.${q.lv}　星佩 ${worn(q).filter(Boolean).length}/3`, `Lv.${q.lv}\u2003Pendants ${worn(q).filter(Boolean).length}/3`) })])])));
    const now = G.statsOf(m), base = statsOf0(m);
    const stats = el('div', { class: 'pd-stats on' }, SUBS.map((k) => el('span', null, [el('span', { class: 'muted', text: STAT[k] + ' ' }), String(now[k]), now[k] > base[k] ? el('i', { text: '+' + (now[k] - base[k]) }) : null])));
    const mid = el('div', { class: 'pd-list', style: 'gap:7px' }, [
      SLOTS.map(([, sn], i) => el('button', { class: 'pd-slot' + (v.slot === i ? ' on' : ''), onclick: () => { v.slot = i; sfx('click'); v.render(); } }, w[i] ? [icon(w[i].id, 42), el('div', { style: 'flex:1;min-width:0' }, [nameLine(w[i]), statLine(w[i], m), el('div', { text: effectText(w[i].id, lvOf(w[i])) })])] : [el('div', { class: 'pd-hole', text: sn }), el('div', { class: 'muted', text: LL(`${sn}位空着`, `${sn} slot empty`) })])),
      Object.keys(cnt).filter((k) => cnt[k] >= 2).map((k) => bonusBox(SETS.find((s) => s.id === k), cnt[k]))]);
    const i = v.slot, wants = Object.keys(cnt), cand = st().bag.filter((p) => known(p) && slotOf(p.id) === i).map((p) => ({ p, m: null })).concat(roster().filter((q) => q !== m && worn(q)[i]).map((q) => ({ p: worn(q)[i], m: q })));
    const score = (o) => (wants.includes(setOf(o.p.id).id) ? 100 : 0) + (resonant(m, o.p.id) ? 30 : 0) + setOf(o.p.id).tier * 5 + lvOf(o.p) - (o.m ? 200 : 0); cand.sort((a, b) => score(b) - score(a));
    const right = el('div', { class: 'pd-side' }, [el('div', { class: 'pd-list', style: 'flex:1;min-height:0' }, [
      el('div', { style: 'display:flex;align-items:center;justify-content:space-between;min-height:30px;flex:none' }, [el('b', { text: LL(`可以佩在${SLOTS[i][1]}位`, `For the ${SLOTS[i][1]} slot`) }), w[i] ? btn(LL('取下', 'Remove'), () => { unequip(m, i); v.done('', 'click'); }) : null]),
      cand.length ? cand.map((o) => el('button', { class: 'pd-it', onclick: () => { const from = o.m; if (equip(m, o.p)) v.done(from ? LL(`从${G.monName(from)}那里换了过来。`, `Taken over from ${G.monName(from)}.`) : '', 'buff'); } }, [icon(o.p.id, 34), el('div', null, [el('b', null, [pieceOf(o.p.id)[0], el('span', { class: 'pd-lv', text: 'Lv.' + lvOf(o.p) })]), el('small', null, [statLine(o.p, m)]), el('small', { text: effectText(o.p.id, lvOf(o.p)) }), el('small', { class: 'muted', text: LL(`「${setOf(o.p.id).name}」${o.m ? ` · ${G.monName(o.m)} 佩着` : ''}`, `${setOf(o.p.id).name}${o.m ? ` · on ${G.monName(o.m)}` : ''}`) })])]))
        : el('div', { class: 'pd-empty', text: LL(`没有别的${SLOTS[i][1]}位星佩了。去机库找小铆打一枚。`, `No other ${SLOTS[i][1]} pendants. Have Rivet forge one in the hangar.`) })]), el('div', { class: 'pd-bon' }, [stats])]);
    return el('div', { class: 'pd-cols three' }, v.single ? [el('div', { class: 'pd-list', style: 'align-items:center;text-align:center;gap:8px' }, [G.ui.monIcon(m.sp, 130, lum(m)), el('div', { class: 'title', text: G.monName(m) }), el('div', { class: 'muted', text: `Lv.${m.lv}` }), el('div', { class: 'row' }, G.SPECIES[m.sp].el.map((e) => G.ui.elChip(e))), el('div', { class: 'muted', text: LL('矿石的属性和星灵一样时，主纹会更强。', 'The main stat is stronger when the ore and the Lumen share an element.') })]), mid, right] : [left, mid, right]);
  }

  // ---------- block in the creature detail panel ----------
  (G.monDetailExt = G.monDetailExt || []).push((mon, refresh) => {
    if (!G.S.flags.boss_verda && !Array.isArray(mon.pd)) return null;
    if (!roster().includes(mon)) return null;
    style();
    const w = worn(mon), c = setCount(mon), act = Object.keys(c).filter((k) => c[k] >= 2).map((k) => { const s = SETS.find((q) => q.id === k); return LL(`「${s.name}」${c[k] >= 3 ? '成纹' : '双佩'}`, `${s.name} · ${c[k] >= 3 ? 'Full Pattern' : 'Pair'}`); });
    return el('div', null, [el('div', { class: 'sf-sec', style: 'margin-top:12px', text: LL('星佩', 'Star Pendant') }), el('div', { class: 'pd-sock' }, [w.map((p, i) => (p ? el('span', { title: LL(`${pieceOf(p.id)[0]} Lv.${lvOf(p)}：${effectText(p.id, lvOf(p))}`, `${pieceOf(p.id)[0]} Lv.${lvOf(p)}: ${effectText(p.id, lvOf(p))}`) }, [icon(p.id, 36)]) : el('div', { class: 'pd-hole', text: SLOTS[i][1] }))),
      el('span', { class: 'muted', style: 'flex:1', text: act[0] || (w.some(Boolean) ? LL('同一纹样凑两枚就有效果', 'Two of one pattern bring an effect') : LL('还没有佩戴星佩', 'No pendants equipped')) }), btn(LL('佩戴', 'Equip'), () => open({ single: true, mon, onChange: refresh }), { primary: true })])]);
  });

  // ================================================================ the bench on the ship, first visit, log
  const WHO = LL('机械师 小铆', 'Mechanic Rivet');
  function visit() {
    if (st().intro) return open();
    G.ui.dialog([LL('你可算来了！别踩那根线。', "There you are at last! Don't step on that wire."), LL('你带回来的矿石，老贝只会放秤上称。我拿一块磨了磨，结果它自己亮了。', 'That ore you bring back? All Barnaby ever does is weigh it. I ground a piece down a little, and it lit up by itself.'), LL('我给它穿了根绳，挂在货舱里那只磁铛蜥身上试了一天。它跑起来都不撞柱子了！', "I put it on a cord and hung it on the Jinglode in the cargo hold for a day. It's stopped running into pillars!"),
      LL('一只星灵能挂三枚：核挂胸口，环套手脚，尾巴上再来一枚。三枚同一种纹样的话……你自己试，我不剧透。', 'A Lumen can wear three: a core on the chest, a ring on a wrist or ankle, and one more for the tail. And if all three share a pattern… try it yourself. No spoilers.'), LL('这枚「露核坠」是我打的第一枚，边有点歪。送你了，不许笑。', "This Dewcore Pendant is the first one I ever made. The edge is a bit crooked. It's yours. No laughing.")], { speaker: WHO, onDone() {
      st().intro = 1; gain(make('moss_c', 1, 'def')); changed(); sfx('win'); G.ui.toast(LL('得到了星佩「露核坠」', 'You got a Dewcore Pendant')); open({ tab: 'wear' }); } });
  }
  G.shipExt = G.shipExt || [];
  G.shipExt.push((room) => {
    if (room !== 'hangar' || !G.S.flags.boss_verda) return [];
    const x = 232, y = 446;
    return [{ id: 'pd_forge', x, y, hw: 36, h: 76, label: LL('星佩台', 'Pendant Forge'), mark: st().intro ? null : '!', draw(c, t, hot) { c.save(); c.translate(x, y); drawForge(c, t, hot); c.restore(); }, onClick: visit }];
  });
  const total = () => sets().length * 3, madeN = () => Object.keys(st().made).filter((id) => pieceOf(id)).length;
  if (G.quests && G.quests.add) {
    const Q = (o) => G.quests.add(Object.assign({ tag: LL('支线', 'Side'), goal: 1 }, o));
    Q({ id: 'pd_1', title: LL('星佩 · 边有点歪', 'Star Pendant · A Bit Crooked'), req: ['m_boss_verda'], desc: LL('小铆在机库里支了一张新台子，说矿石不该只拿去称斤两。去看看，再给一只星灵佩上星佩。', 'Rivet has set up a new bench in the hangar and says ore deserves better than a set of scales. Take a look, then put a pendant on one of your Lumens.'), value: () => (roster().some((m) => worn(m).some(Boolean)) || st().q1 ? (st().q1 = 1) : 0), reward: { coins: 200, items: { ore_moss: 6 } } });
    Q({ id: 'pd_2', title: LL('星佩 · 三枚成纹', 'Star Pendant · Three Make a Pattern'), req: ['pd_1'], desc: LL('在机库的星佩台打制星佩，让一只星灵佩上同一纹样的核、环、尾三枚。', 'Forge pendants at the Pendant Forge in the hangar and have one Lumen wear a Core, Ring and Tail of the same pattern.'), value: () => (roster().some((m) => Object.values(setCount(m)).includes(3)) || st().q2 ? (st().q2 = 1) : 0), reward: { coins: 600, items: { [SHARD]: 2 } } });
    Q({ id: 'pd_3', title: LL('星佩 · 磨到头', 'Star Pendant · Fully Polished'), req: ['pd_2'], desc: LL('把一枚星佩打磨到 Lv.5。最后两级要用客星屑，赢下首领和巡航员就能扫到。', 'Polish a pendant to Lv.5. The last two levels need Gueststar Dust, which you sweep up by beating bosses and Wayfarers.'), value: () => (st().bag.concat(roster().flatMap(worn)).some((p) => p && p.lv >= MAX) || st().q3 ? (st().q3 = 1) : 0), reward: { coins: 1500, items: { [SHARD]: 3 } } });
    Q({ id: 'pd_4', title: LL('星佩 · 小铆的样册', "Star Pendant · Rivet's Pattern Book"), req: ['pd_2'], desc: LL('小铆想给每种星佩都留一张图样。矿石散在每一颗星球上，外环也有。', 'Rivet wants a drawing of every kind of pendant. The ore is scattered over all the planets, the Outer Ring included.'), goal: 24, value: () => Math.min(24, madeN()), reward: { coins: 5000, items: { [SHARD]: 6, capsule3: 3 } } });
  }

  G.pendants = { SETS, addSet, open, openEquip: (mon, onChange) => open({ single: true, mon, onChange }), craft, equip, unequip, upgrade, recut, recutLeft, melt, meltGives, make, gain, worn, setCount, bonus, cost, lack, pieceOf, setOf, effectText, dressFoes, sources: battleSources, paint, state: st, total, MAX };
})();
