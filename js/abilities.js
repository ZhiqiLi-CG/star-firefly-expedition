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
    { id: 'spring', name: '逢春', desc: '危急时新芽迸发：体力不足 1/3 时，苔系招式的威力 ×1.3。' },
    { id: 'surge', name: '怒潮', desc: '危急时浪涛翻涌：体力不足 1/3 时，潮系招式的威力 ×1.3。' },
    { id: 'wildfire', name: '燎原', desc: '危急时火势燎原：体力不足 1/3 时，焰系招式的威力 ×1.3。' },
    // 登场时
    { id: 'bristle', name: '怒鬃', desc: '登场时竖起全身硬刺，使对手的攻击降低 1 级。' },
    { id: 'quicksand', name: '流沙', desc: '登场时让对手陷进流沙，使其速度降低 1 级。' },
    { id: 'galestart', name: '风驰', desc: '登场时乘风而起，自己的速度提高 1 级。' },
    { id: 'crystalguard', name: '晶盾', desc: '登场时凝出一面晶盾，可替自己吸收相当于最大体力 1/6 的伤害。' },
    // 受到物理招式攻击时
    { id: 'sleepspore', name: '眠孢', desc: '受到物理招式攻击时，有 25% 的几率让攻击者陷入睡眠。' },
    { id: 'emberfeather', name: '烬羽', desc: '受到物理招式攻击时，有 30% 的几率使攻击者灼伤。' },
    { id: 'staticfur', name: '电绒', desc: '受到物理招式攻击时，有 30% 的几率使攻击者麻痹。' },
    // 回合结束时
    { id: 'breathlight', name: '息光', desc: '体内的微光缓缓呼吸：每回合结束时恢复最大体力的 1/16。' },
    { id: 'whalesong', name: '鲸歌', desc: '每回合结束时，有 30% 的几率用歌声治愈自己的异常状态。' },
    // 抵抗与免疫
    { id: 'magmashell', name: '熔壳', desc: '滚烫的外壳会把水汽蒸散：受到的潮系伤害减半。' },
    { id: 'everlit', name: '长明', desc: '体内的小灯从不熄灭：不会陷入睡眠状态。' },
    { id: 'mistbody', name: '雾身', desc: '身体如同一缕薄雾：不会陷入中毒状态。' },
    // 攻击相关
    { id: 'sharpquill', name: '锋翎', desc: '羽缘锋利如刀：击中要害的几率翻倍。' },
    { id: 'hawkeye', name: '鹰瞳', desc: '目光锐利，紧盯猎物：招式的命中率 ×1.3。' },
    { id: 'dash', name: '急袭', desc: '性子急，总想抢在前面：体力全满时，所用技能的先制度 +1。' },
    { id: 'bedrock', name: '磐固', desc: '体力全满时，即使受到致命的一击，也会以 1 点体力撑住。' },
    // 战斗之外的收获（结算时生效）
    { id: 'insight', name: '悟性', desc: '学什么都很快：战斗中获得的经验值 +25%。' },
    { id: 'magnet', name: '吸金', desc: '身上的磁场会吸来散落的星币：队伍里有未倒下的它时，战斗胜利获得的星币 +25%（多只不叠加）。' },
    // 首领专属
    { id: 'deeproot', name: '深根', desc: '根须深深扎进大地：能力不会被对手降低，每回合结束时恢复最大体力的 1/16。' },
    { id: 'tidescale', name: '沧鳞', desc: '层层鳞片能卸去冲击：受到效果拔群的伤害 ×0.75。' },
    { id: 'flamevein', name: '炽脉', desc: '用伤害招式击中对手时，有 20% 的几率使其灼伤。' },
    { id: 'thunderclap', name: '惊雷', desc: '每次登场后，第一次命中的伤害招式威力 ×1.5。' },
    { id: 'thickrock', name: '厚岩', desc: '岩层厚重坚实：受到的物理伤害 ×0.8。' },
    { id: 'longwind', name: '长风', desc: '每回合结束时速度提高 1 级（因此最多提高到 +2）。' },
    { id: 'starcrown', name: '星冕', desc: '登场时展开星光之冠：特防提高 1 级。' },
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
    moss_4x: { kind: 'rebloom', name: '万花回春', below: 0.4, to: 0.6,
      desc: '体力第一次跌破 40% 时群花齐放，立刻恢复到最大体力的 60%（仅一次）。' },
    tide_4x: { kind: 'tides', name: '潮汐律动', up: 1.3, guard: 0.7,
      desc: '奇数回合涨潮：它造成的伤害 ×1.3；偶数回合退潮：它受到的伤害 ×0.7。' },
    flame_4x: { kind: 'barrier', name: '熔岩甲壳', frac: 0.2,
      desc: '开战时披上熔岩甲壳，先替它吸收相当于最大体力 20% 的伤害。' },
    bolt_4x: { kind: 'enrage', name: '雷霆暴怒', below: 0.25, stages: { spe: 2, spa: 1 },
      desc: '体力第一次跌破 25% 时陷入暴怒：速度提高 2 级，特攻提高 1 级。' },
    rock_4x: { kind: 'steadfast', name: '不动岩心', turns: 3,
      desc: '前 3 回合心如磐石：不会陷入异常状态，能力也不会被对手降低。' },
    gale_4x: { kind: 'reflect', name: '逆风回旋', frac: 1 / 3,
      desc: '受到效果拔群的伤害时，把其中 1/3 化作逆风反弹给攻击者。' },
    star_4x: { kind: 'absorb', name: '群星汲光', stat: 'spe', n: 1,
      desc: '每当你的星灵倒下，它就汲取那份星光：速度提高 1 级。' },
  };
})();
