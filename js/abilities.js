// 星萤远征 特性 (passive abilities) and 首领机制 (guardian rules): data only.
// The behaviour of every entry is implemented in js/battle.js (hook tables ABILITY_FX / RULE_FX),
// keyed by the ability id and by the rule `kind`. Everything here is keyed by species id, never by name.
// Loaded after planets.js; battle.js and the panels keep working when this file is absent.
(function () {
  const G = window.G;

  // ---------- 特性 ----------
  // G.ABILITIES[id] = {id, name, desc}
  const LIST = [
    // 危急强化：体力不足 1/3 时本系招式 ×1.3（三条初始伙伴进化线）
    { id: 'spring', name: LL('逢春', 'Springtide'), desc: LL('危急时新芽迸发：体力不足 1/3 时，苔系招式的威力 ×1.3。', 'New buds burst out in a pinch: below 1/3 HP, Moss moves deal ×1.3 power.') },
    { id: 'surge', name: LL('怒潮', 'Raging Sea'), desc: LL('危急时浪涛翻涌：体力不足 1/3 时，潮系招式的威力 ×1.3。', 'The waves rise in a pinch: below 1/3 HP, Tide moves deal ×1.3 power.') },
    { id: 'wildfire', name: LL('燎原', 'Prairie Fire'), desc: LL('危急时火势燎原：体力不足 1/3 时，焰系招式的威力 ×1.3。', 'The blaze spreads in a pinch: below 1/3 HP, Flame moves deal ×1.3 power.') },
    // 登场时
    { id: 'bristle', name: LL('怒鬃', 'Bristling Mane'), desc: LL('登场时竖起全身硬刺，使对手的攻击降低 1 级。', 'Raises every spine on entry, lowering the foe\'s Attack by 1 stage.') },
    { id: 'quicksand', name: LL('流沙', 'Sinking Sand'), desc: LL('登场时让对手陷进流沙，使其速度降低 1 级。', 'Drops the foe into shifting sand on entry, lowering its Speed by 1 stage.') },
    { id: 'galestart', name: LL('风驰', 'Windborne'), desc: LL('登场时乘风而起，自己的速度提高 1 级。', 'Rides in on the wind, raising its own Speed by 1 stage on entry.') },
    { id: 'crystalguard', name: LL('晶盾', 'Crystal Ward'), desc: LL('登场时凝出一面晶盾，可替自己吸收相当于最大体力 1/6 的伤害。', 'Forms a crystal shield on entry that absorbs damage equal to 1/6 of its max HP.') },
    // 受到物理招式攻击时
    { id: 'sleepspore', name: LL('眠孢', 'Sleepy Spores'), desc: LL('受到物理招式攻击时，有 25% 的几率让攻击者陷入睡眠。', 'When hit by a physical move, has a 25% chance to put the attacker to sleep.') },
    { id: 'emberfeather', name: LL('烬羽', 'Cinder Down'), desc: LL('受到物理招式攻击时，有 30% 的几率使攻击者灼伤。', 'When hit by a physical move, has a 30% chance to burn the attacker.') },
    { id: 'staticfur', name: LL('电绒', 'Charged Fur'), desc: LL('受到物理招式攻击时，有 30% 的几率使攻击者麻痹。', 'When hit by a physical move, has a 30% chance to paralyze the attacker.') },
    // 回合结束时
    { id: 'breathlight', name: LL('息光', 'Breathing Light'), desc: LL('体内的微光缓缓呼吸：每回合结束时恢复最大体力的 1/16。', 'The glow inside it breathes slowly: recovers 1/16 of max HP at the end of each turn.') },
    { id: 'whalesong', name: LL('鲸歌', 'Whalesong'), desc: LL('每回合结束时，有 30% 的几率用歌声治愈自己的异常状态。', 'At the end of each turn, has a 30% chance to sing away its own status condition.') },
    // 抵抗与免疫
    { id: 'magmashell', name: LL('熔壳', 'Molten Shell'), desc: LL('滚烫的外壳会把水汽蒸散：受到的潮系伤害减半。', 'Its scalding shell boils water away: takes half damage from Tide moves.') },
    { id: 'everlit', name: LL('长明', 'Everlit'), desc: LL('体内的小灯从不熄灭：不会陷入睡眠状态。', 'The little lamp inside it never goes out: cannot be put to sleep.') },
    { id: 'mistbody', name: LL('雾身', 'Mistform'), desc: LL('身体如同一缕薄雾：不会陷入中毒状态。', 'Its body is a wisp of mist: cannot be poisoned.') },
    // 攻击相关
    { id: 'sharpquill', name: LL('锋翎', 'Razor Quills'), desc: LL('羽缘锋利如刀：击中要害的几率翻倍。', 'Feather edges as sharp as knives: doubles the chance of a critical hit.') },
    { id: 'hawkeye', name: LL('鹰瞳', 'Hawk Sight'), desc: LL('目光锐利，紧盯猎物：招式的命中率 ×1.3。', 'Its keen eyes never leave the target: move accuracy ×1.3.') },
    { id: 'dash', name: LL('急袭', 'Headlong'), desc: LL('性子急，总想抢在前面：体力全满时，所用技能的先制度 +1。', 'Impatient, always wants to go first: at full HP, its moves gain +1 priority.') },
    { id: 'bedrock', name: LL('磐固', 'Bedrock'), desc: LL('体力全满时，即使受到致命的一击，也会以 1 点体力撑住。', 'At full HP, survives even a knockout blow with 1 HP left.') },
    // 战斗之外的收获（结算时生效）
    { id: 'insight', name: LL('悟性', 'Quick Study'), desc: LL('学什么都很快：战斗中获得的经验值 +25%。', 'Learns everything fast: gains 25% more EXP from battles.') },
    { id: 'magnet', name: LL('吸金', 'Coin Magnet'), desc: LL('身上的磁场会吸来散落的星币：队伍里有未倒下的它时，战斗胜利获得的星币 +25%（多只不叠加）。', 'Its magnetic field pulls in stray coins: while it is on the team and still standing, victories pay 25% more Star Coins (does not stack).') },
    // 首领专属
    { id: 'deeproot', name: LL('深根', 'Deep Roots'), desc: LL('根须深深扎进大地：能力不会被对手降低，每回合结束时恢复最大体力的 1/16。', 'Rooted deep in the earth: foes cannot lower its stats, and it recovers 1/16 of max HP at the end of each turn.') },
    { id: 'tidescale', name: LL('沧鳞', 'Sea Scales'), desc: LL('层层鳞片能卸去冲击：受到效果拔群的伤害 ×0.75。', 'Layer on layer of scales soften the blow: damage from telling hits ×0.75.') },
    { id: 'flamevein', name: LL('炽脉', 'Burning Veins'), desc: LL('用伤害招式击中对手时，有 20% 的几率使其灼伤。', 'Its damaging moves have a 20% chance to burn the foe.') },
    { id: 'thunderclap', name: LL('惊雷', 'Thunder\'s Arrival'), desc: LL('每次登场后，第一次命中的伤害招式威力 ×1.5。', 'After each entry, its first damaging move to land has ×1.5 power.') },
    { id: 'thickrock', name: LL('厚岩', 'Thick Strata'), desc: LL('岩层厚重坚实：受到的物理伤害 ×0.8。', 'Dense layers of solid rock: physical damage taken ×0.8.') },
    { id: 'longwind', name: LL('长风', 'Long Wind'), desc: LL('每回合结束时速度提高 1 级（因此最多提高到 +2）。', 'Speed rises by 1 stage at the end of each turn (up to +2 this way).') },
    { id: 'starcrown', name: LL('星冕', 'Star Crown'), desc: LL('登场时展开星光之冠：特防提高 1 级。', 'Unfolds a crown of starlight on entry, raising its Ward by 1 stage.') },
  ];
  G.ABILITIES = {};
  LIST.forEach((a) => { G.ABILITIES[a.id] = a; });

  // ---------- 各星灵的默认特性（同一进化线共享，首领各有专属；按物种 id） ----------
  // line key = `<el>_<line digit>`: 1 common (starter lines for moss/tide/flame), 2 uncommon, 3 rare
  const LINE = {
    moss_1: 'spring', moss_2: 'sleepspore', moss_3: 'bristle',
    tide_1: 'surge', tide_2: 'dash', tide_3: 'everlit',
    flame_1: 'wildfire', flame_2: 'magmashell', flame_3: 'emberfeather',
    bolt_1: 'staticfur', bolt_2: 'hawkeye', bolt_3: 'magnet',
    rock_1: 'bedrock', rock_2: 'crystalguard', rock_3: 'quicksand',
    gale_1: 'galestart', gale_2: 'sharpquill', gale_3: 'mistbody',
    star_1: 'breathlight', star_2: 'whalesong', star_3: 'insight',
  };
  const GUARDIAN = {
    moss_4x: 'deeproot', tide_4x: 'tidescale', flame_4x: 'flamevein', bolt_4x: 'thunderclap',
    rock_4x: 'thickrock', gale_4x: 'longwind', star_4x: 'starcrown',
  };
  G.SPECIES_ABILITY = {};
  ['moss', 'tide', 'flame', 'bolt', 'rock', 'gale', 'star'].forEach((el) => {
    ['1a', '1b', '1c', '2a', '2b', '2c', '3a', '3b'].forEach((s) => { G.SPECIES_ABILITY[`${el}_${s}`] = LINE[`${el}_${s[0]}`]; });
  });
  Object.assign(G.SPECIES_ABILITY, GUARDIAN);

  // ability of a mon instance: its own `ab` (a future item may change it) or its species default
  G.abilityOf = (mon) => {
    if (!mon) return null;
    if (mon.ab && G.ABILITIES[mon.ab]) return G.ABILITIES[mon.ab];
    return G.ABILITIES[G.SPECIES_ABILITY[mon.sp]] || null;
  };

  // ---------- 首领机制：只在 kind 'boss' 的首领战中生效 ----------
  // G.BOSS_RULES[spId] = {kind, name, desc, ...params}; `kind` selects the behaviour in battle.js
  G.BOSS_RULES = {
    moss_4x: { kind: 'rebloom', name: LL('万花回春', 'Myriad Bloom'), below: 0.4, to: 0.6,
      desc: LL('体力第一次跌破 40% 时群花齐放，立刻恢复到最大体力的 60%（仅一次）。', 'The first time its HP falls below 40%, every flower opens at once and it recovers to 60% of max HP (once only).') },
    tide_4x: { kind: 'tides', name: LL('潮汐律动', 'Tidal Rhythm'), up: 1.3, guard: 0.7,
      desc: LL('奇数回合涨潮：它造成的伤害 ×1.3；偶数回合退潮：它受到的伤害 ×0.7。', 'High tide on odd turns: it deals ×1.3 damage. Low tide on even turns: it takes ×0.7 damage.') },
    flame_4x: { kind: 'barrier', name: LL('熔岩甲壳', 'Magma Carapace'), frac: 0.2,
      desc: LL('开战时披上熔岩甲壳，先替它吸收相当于最大体力 20% 的伤害。', 'Starts the battle in a magma shell that absorbs damage equal to 20% of its max HP.') },
    bolt_4x: { kind: 'enrage', name: LL('雷霆暴怒', 'Thunder Fury'), below: 0.25, stages: { spe: 2, spa: 1 },
      desc: LL('体力第一次跌破 25% 时陷入暴怒：速度提高 2 级，特攻提高 1 级。', 'The first time its HP falls below 25%, it flies into a rage: Speed rises by 2 stages and Spirit by 1.') },
    rock_4x: { kind: 'steadfast', name: LL('不动岩心', 'Unmoved Heart'), turns: 3,
      desc: LL('前 3 回合心如磐石：不会陷入异常状态，能力也不会被对手降低。', 'Steady as stone for the first 3 turns: it takes no status conditions, and foes cannot lower its stats.') },
    gale_4x: { kind: 'reflect', name: LL('逆风回旋', 'Headwind Return'), frac: 1 / 3,
      desc: LL('受到效果拔群的伤害时，把其中 1/3 化作逆风反弹给攻击者。', 'When it takes a telling hit, it turns 1/3 of the damage into a headwind and sends it back at the attacker.') },
    star_4x: { kind: 'absorb', name: LL('群星汲光', 'Starlight Harvest'), stat: 'spe', n: 1,
      desc: LL('每当你的星灵倒下，它就汲取那份星光：速度提高 1 级。', 'Each time one of your Lumens falls, it drinks in that starlight: Speed rises by 1 stage.') },
  };
})();
