// 星萤远征 battle engine: pure rules, no DOM.
// G.Battle.create(opts) -> battle object. Every call that advances the battle (start / turn / chooseSwitch)
// resolves immediately (state is mutated at once) and returns an ordered list of events that battle_ui.js
// plays back. Event types:
//   msg{text} · send{side,snap} · recall{side} · use{side,move,el,cat} · miss{side} ·
//   hit{side,amt,hp,max,mult,crit,el,cat} · hp{side,hp,max,amt,kind} · status{side,s} · stage{side,stat,n} ·
//   zzz{side} · faint{side} · itemfx{side,id,active} · throw{item} · shake{n} · capture{ok} ·
//   exp{uid,active,n,frac} · lv{uid,active,lv,more} · learn{uid,active,move} · evolve{uid,active,from,to} ·
//   choose{uid,active,move} (four moves known: the player picks what to forget, js/learn_ui.js) ·
//   snap{side,snap} · coins{n} · emit{name,data} · flee{} · needSwitch{} · end{result,how} ·
//   ability{side,id,name,rule,state} (a 特性 / 首领机制 triggered; always followed by a msg) ·
//   shield{side,left,gain,absorbed} (a damage-absorbing barrier appeared / absorbed damage)
// side: 'p' (player) | 'f' (foe). snap: {uid,sp,name,lv,hp,max,status,st,els,ab,shield,rule,ruleState,(frac|foeIdx,foeCount)}.
(function () {
  const G = window.G;

  const STAT_NAMES = { atk: LL('攻击', 'Attack'), def: LL('防御', 'Defense'), spa: LL('特攻', 'Spirit'), spd: LL('特防', 'Ward'), spe: LL('速度', 'Speed'), acc: LL('命中', 'Accuracy') };
  const STATUS = {
    burn: { name: LL('灼伤', 'Burn'), color: '#f0703c', get: LL('被灼伤了！', 'was burned!') },
    poison: { name: LL('中毒', 'Poison'), color: '#b36ee6', get: LL('中毒了！', 'was poisoned!') },
    para: { name: LL('麻痹', 'Paralysis'), color: '#e8c22a', get: LL('麻痹了，可能会无法行动！', 'is paralyzed and may be unable to act!') },
    sleep: { name: LL('睡眠', 'Sleep'), color: '#7d8fb8', get: LL('睡着了！', 'fell asleep!') },
  };
  // an element that is immune to a status
  const IMMUNE = { burn: 'flame', para: 'bolt' };
  const STRUGGLE = { id: '_struggle', name: LL('拼命挣扎', 'Last Stand'), el: null, cat: 'phys', pow: 50, acc: 0, pp: 1, pri: 0, desc: '', fx: [] };
  const ACT_PRI = 7; // switch / item / run happen before any move
  const ITEM_KINDS = ['heal', 'cure', 'revive', 'pp', 'ball'];
  const BOSS_HP_MULT = (window.G && G.TUNE && G.TUNE.bossHp) || 1.3; // every foe of a kind 'boss' battle gets this much max HP (species data untouched)
  const PINCH = 1 / 3;      // "危急" threshold of the pinch abilities

  const stageMult = (n) => (n >= 0 ? (2 + n) / 2 : 2 / (2 - n));
  const accMult = (n) => (n >= 0 ? (3 + n) / 3 : 3 / (3 - n));
  const freshStages = () => ({ atk: 0, def: 0, spa: 0, spd: 0, spe: 0, acc: 0 });
  const elsOf = (mon) => {
    const e = G.SPECIES[mon.sp] && G.SPECIES[mon.sp].el;
    return Array.isArray(e) ? e : e ? [e] : [];
  };
  const expFrac = (mon) => {
    if (mon.lv >= 100) return 1;
    const lo = G.expFor(mon.lv), hi = G.expFor(mon.lv + 1);
    return G.clamp((mon.exp - lo) / (hi - lo), 0, 1);
  };
  const isDamaging = (M) => M.cat !== 'stat' && (M.pow || 0) > 0;
  // default target of an fx entry
  const fxTarget = (f) => {
    if (f.to) return f.to;
    if (f.k === 'status') return 'foe';
    if (f.k === 'stage') return f.n > 0 ? 'self' : 'foe';
    return 'self';
  };
  const up = (side) => !!(side && side.mon && side.mon.hp > 0 && !side.captured);

  // ---------------- 特性 / 首领机制: behaviour ----------------
  // Names, texts and the species -> ability map live in js/abilities.js. Here every ability id (ABILITY_FX)
  // and every guardian rule kind (RULE_FX) is a small object of optional hooks. The engine calls them at
  // fixed points through fire() / fold() / find(), so the turn logic never names a single ability.
  // A hook receives `x`, a kit bound to its holder:
  //   x.self / x.foe (sides) · x.mon · x.def (ability / rule data) · x.mem (state: abilities keep it while
  //   the holder stays out, rules for the whole battle) · x.b (battle) · x.maxHp() · x.hpFrac() · x.who(side) ·
  //   x.announce(extra) "X 的【名】发动了！extra" · x.notice(text) "【名】text" · x.stage(side, stat, n) ·
  //   x.heal(frac) · x.healTo(frac) · x.cure() · x.canInflict(side, s) · x.inflict(side, s) ·
  //   x.shield(n, label) · x.hurt(side, n, text)
  // Event hooks:    enter(x) · endTurn(x) · damaged(x) · foeFainted(x) ·
  //                 afterAttack(x, {D, M, total, mult}) (holder's damaging move landed) ·
  //                 hitBy(x, {A, M, total, mult}) (holder lost HP to a move; may run after it fainted)
  // Modifier hooks return the new value; a change counts as a trigger and is announced with `tell`
  // (string or fn(x); `quiet` suppresses it):
  //                 outPower(x, v, M) · inDamage(x, v, M, typeMult) · critRate(x, v) · accuracy(x, v) ·
  //                 priority(x, v) · endure(x, dmg)
  // Reward hooks (run on any team member at reward time; x = {mon, def}): expGain(x, n) · coinGain(x, n)
  // Guards return true to block:  blockStatus(x, s) · blockDrop(x, stat)
  // Optional state(x) -> short text shown next to a rule badge.
  const elName = (el) => (G.ELS[el] ? G.ELS[el].name : '');
  const pinch = (el) => ({
    tell: () => LL(`${elName(el)}系招式的威力提升了！`, `${elName(el)} moves hit harder now!`),
    outPower: (x, v, M) => (M.el === el && x.hpFrac() <= PINCH ? v * 1.3 : v),
  });
  const enterStage = (stat, n, onFoe) => ({
    enter(x) {
      const T = onFoe ? x.foe : x.self;
      if (!up(T)) return;
      x.announce();
      x.stage(T, stat, n);
    },
  });
  const contactStatus = (s, ch) => ({
    hitBy(x, h) {
      if (h.M.cat !== 'phys' || Math.random() * 100 >= ch || !x.canInflict(h.A, s)) return;
      x.announce();
      x.inflict(h.A, s);
    },
  });
  const regen = (frac) => ({
    endTurn(x) { if (x.hpFrac() < 1) { x.announce(); x.heal(frac); } },
  });
  const resist = (test, k, tell) => ({ tell, inDamage: (x, v, M, mult) => (test(M, mult) ? v * k : v) });
  const immune = (s) => ({ blockStatus: (x, st) => st === s });

  const ABILITY_FX = {
    spring: pinch('moss'), surge: pinch('tide'), wildfire: pinch('flame'),
    bristle: enterStage('atk', -1, true),
    quicksand: enterStage('spe', -1, true),
    galestart: enterStage('spe', 1, false),
    crystalguard: { enter(x) { x.announce(); x.shield(Math.max(1, Math.floor(x.maxHp() / 6)), LL('晶盾', 'Crystal Ward')); } },
    sleepspore: contactStatus('sleep', 25),
    emberfeather: contactStatus('burn', 30),
    staticfur: contactStatus('para', 30),
    breathlight: regen(1 / 16),
    whalesong: { endTurn(x) { if (x.mon.status && Math.random() < 0.3) { x.announce(); x.cure(); } } },
    magmashell: resist((M) => M.el === 'tide', 0.5, LL('潮系伤害减半了！', 'Tide damage is halved!')),
    everlit: immune('sleep'),
    mistbody: immune('poison'),
    sharpquill: { tell: LL('瞄准了要害！', 'It\'s aiming for the weak spot!'), critRate: (x, v) => Math.min(1, v * 2) },
    hawkeye: { tell: LL('紧紧锁定了目标！', 'It has the target locked in!'), accuracy: (x, v) => v * 1.3 },
    dash: { tell: LL('抢先行动！', 'It moves first!'), priority: (x, v) => (x.hpFrac() >= 1 ? v + 1 : v) },
    bedrock: { tell: LL('咬牙撑住了！', 'It gritted its teeth and held on!'), endure: (x, dmg) => (x.mon.hp > 1 && x.mon.hp >= x.maxHp() && dmg >= x.mon.hp ? x.mon.hp - 1 : dmg) },
    insight: { tell: LL('多领悟了一些经验！', 'It learned a little extra from that!'), expGain: (x, n) => Math.floor(n * 1.25) },
    magnet: { tell: LL('吸来了更多星币！', 'It pulled in extra Star Coins!'), coinGain: (x, n) => Math.floor(n * 1.25) },
    deeproot: Object.assign(regen(1 / 16), { blockDrop: () => true }),
    tidescale: resist((M, mult) => mult > 1, 0.75, LL('卸去了一部分冲击！', 'Some of the blow slid right off!')),
    flamevein: {
      afterAttack(x, h) {
        if (h.total <= 0 || Math.random() >= 0.2 || !x.canInflict(x.foe, 'burn')) return;
        x.announce();
        x.inflict(x.foe, 'burn');
      },
    },
    thunderclap: {
      tell: LL('雷声炸响，威力大增！', 'Thunder cracks, and the power surges!'),
      outPower: (x, v) => (x.mem.used ? v : v * 1.5),
      afterAttack(x) { x.mem.used = true; },
    },
    thickrock: resist((M) => M.cat === 'phys', 0.8, LL('物理伤害减轻了！', 'The physical blow was softened!')),
    longwind: { endTurn(x) { if (x.self.st.spe < 2) { x.announce(); x.stage(x.self, 'spe', 1); } } },
    starcrown: { enter(x) { x.announce(); x.stage(x.self, 'spd', 1); } },
  };

  const highTide = (turn) => turn % 2 === 1; // odd turns: 涨潮
  const RULE_FX = {
    rebloom: {
      damaged(x) {
        if (x.mem.done || x.hpFrac() >= x.def.below) return;
        x.mem.done = true;
        x.announce(LL('群花齐放！', 'Every flower opens at once!'));
        x.healTo(x.def.to);
      },
      state: (x) => (x.mem.done ? LL('已绽放', 'Bloomed') : LL('未发动', 'Ready')),
    },
    tides: {
      quiet: true, // the stance is announced every turn instead of on every hit
      outPower: (x, v) => (highTide(x.b.turnNo) ? v * x.def.up : v),
      inDamage: (x, v) => (highTide(x.b.turnNo) ? v : v * x.def.guard),
      enter(x) { x.notice(tideText(x, 1)); },
      endTurn(x) { x.notice(tideText(x, x.b.turnNo + 1)); },
      state: (x) => (highTide(x.b.turnNo + 1) ? LL('涨潮', 'High tide') : LL('退潮', 'Low tide')),
    },
    barrier: {
      enter(x) {
        if (x.mem.done) return;
        x.mem.done = true;
        x.shield(Math.max(1, Math.floor(x.maxHp() * x.def.frac)), x.def.label || LL('熔岩甲壳', 'Magma Carapace'));
      },
    },
    enrage: {
      damaged(x) {
        if (x.mem.done || x.hpFrac() >= x.def.below) return;
        x.mem.done = true;
        x.announce(LL('它陷入了暴怒！', 'It flew into a rage!'));
        for (const k of Object.keys(x.def.stages)) x.stage(x.self, k, x.def.stages[k]);
      },
      state: (x) => (x.mem.done ? LL('暴怒中', 'Enraged') : ''),
    },
    steadfast: {
      blockStatus: (x) => x.b.turnNo <= x.def.turns,
      blockDrop: (x) => x.b.turnNo <= x.def.turns,
      endTurn(x) { if (x.b.turnNo === x.def.turns) x.notice(LL('岩心的守护解除了，现在可以施加异常状态和削弱它了！', 'The heart of stone has let down its guard. Status conditions and stat drops will work now!')); },
      state: (x) => (x.b.turnNo < x.def.turns ? LL(`剩 ${x.def.turns - x.b.turnNo} 回合`, `${x.def.turns - x.b.turnNo} turn${x.def.turns - x.b.turnNo === 1 ? '' : 's'} left`) : LL('已解除', 'Lifted')),
    },
    reflect: {
      hitBy(x, h) {
        if (h.mult <= 1 || !up(h.A)) return;
        x.announce(LL('逆风卷了回去！', 'The headwind blows back!'));
        x.hurt(h.A, Math.max(1, Math.floor(h.total * x.def.frac)), LL(`${x.who(h.A)} 被逆风刮伤了！`, `${x.who(h.A)} was cut by the headwind!`));
      },
    },
    absorb: {
      foeFainted(x) {
        x.mem.n = (x.mem.n || 0) + 1;
        x.announce(LL('汲取了倒下伙伴的星光！', 'It drank in the starlight of a fallen partner!'));
        x.stage(x.self, x.def.stat, x.def.n);
      },
      state: (x) => (x.mem.n ? LL(`已汲取 ${x.mem.n}`, `Drained ${x.mem.n}`) : ''),
    },
  };
  function tideText(x, turn) {
    return highTide(turn)
      ? LL(`第 ${turn} 回合涨潮：它造成的伤害 ×${x.def.up}！`, `Turn ${turn}, high tide: it deals ×${x.def.up} damage!`)
      : LL(`第 ${turn} 回合退潮：它受到的伤害 ×${x.def.guard}。`, `Turn ${turn}, low tide: it takes ×${x.def.guard} damage.`);
  }
  const abilityOf = (mon) => (mon && typeof G.abilityOf === 'function' ? G.abilityOf(mon) : null);

  function create(opts) {
    opts = opts || {};
    const kind = opts.kind || 'wild';
    const b = {
      opts, kind, over: false, result: null, needSwitch: false, turnNo: 0, runTries: 0,
      defeated: [], caught: null,
    };
    let ev = [];
    let started = false; // entry hooks wait until both sides are out
    const vol = {}; // uid -> {sleep: turns left}
    const ruleMem = new Map(); // mon -> state of its guardian rule
    const mkSide = (key, team) => ({
      key, team, idx: -1, mon: null, st: freshStages(), flinch: false, captured: false, downUid: null,
      shield: 0, shieldName: '', mem: {},
    });
    const P = (b.p = mkSide('p', G.S.team));
    const F = (b.f = mkSide('f', opts.foes || []));
    let part = new Set(); // uids of player mons that fought the current foe

    // boss battles: foes get BOSS_HP_MULT max HP for this battle only; every HP number of the engine
    // (snap.max, hit/hp events, heals, thresholds) goes through maxHp() below
    const hpMul = new Map(); // mon -> multiplier
    const maxHp = (mon) => {
      const base = G.statsOf(mon).hp, k = hpMul.get(mon);
      return k ? Math.floor(base * k) : base;
    };
    if (kind === 'boss') {
      for (const f of F.team) {
        const base = G.statsOf(f).hp;
        hpMul.set(f, opts.bossHp || BOSS_HP_MULT);
        f.hp = f.hp >= base ? maxHp(f) : Math.min(maxHp(f), Math.round(f.hp * BOSS_HP_MULT));
      }
    }

    const out = (e) => { ev.push(e); return e; };
    const say = (text) => out({ t: 'msg', text });
    const take = () => { const r = ev; ev = []; return r; };
    const nm = (mon) => G.monName(mon);
    const who = (side) => {
      const n = nm(side.mon);
      if (side.key === 'p') return n;
      return kind === 'wild' ? LL('野生的' + n, 'Wild ' + n) : kind === 'boss' ? LL('首领' + n, 'Boss ' + n) : LL('对手的' + n, 'Rival ' + n);
    };
    const other = (side) => (side === P ? F : P);

    // ---------------- ability / rule plumbing ----------------
    function ruleOf(side) {
      if (side !== F || kind !== 'boss' || !side.mon || !G.BOSS_RULES) return null;
      const r = G.BOSS_RULES[side.mon.sp];
      return r && RULE_FX[r.kind] ? r : null;
    }
    // hook sources active on a side: its ability, then (guardian in a boss battle) its rule
    function sources(side) {
      const list = [];
      if (!side.mon) return list;
      const ab = abilityOf(side.mon);
      if (ab && ABILITY_FX[ab.id]) list.push({ kind: 'ab', id: ab.id, def: ab, fx: ABILITY_FX[ab.id] });
      const r = ruleOf(side);
      if (r) list.push({ kind: 'rule', id: r.kind, def: r, fx: RULE_FX[r.kind] });
      for (const f of G.battleExt || []) list.push(...(f(side, b) || []));
      return list;
    }
    function kit(side, s) {
      let mem = side.mem;
      if (s.kind === 'rule') {
        if (!ruleMem.has(side.mon)) ruleMem.set(side.mon, {});
        mem = ruleMem.get(side.mon);
      }
      return {
        b, self: side, foe: other(side), mon: side.mon, def: s.def, mem, who,
        maxHp: () => maxHp(side.mon),
        hpFrac: () => side.mon.hp / maxHp(side.mon),
        announce: (extra) => announce(side, s, extra),
        notice: (text) => notice(side, s, text),
        stage: (T, stat, n) => changeStage(T, stat, n, side),
        heal: (frac) => healBy(side, Math.max(1, Math.floor(maxHp(side.mon) * frac))),
        healTo: (frac) => healBy(side, Math.floor(maxHp(side.mon) * frac) - side.mon.hp),
        cure: () => cureStatus(side),
        canInflict: (T, st) => !statusBlock(T, st),
        inflict: (T, st) => setStatus(T, st),
        shield: (n, label) => giveShield(side, n, label),
        hurt: (T, n, text) => hurtSide(T, n, text),
      };
    }
    // run an event hook on every source of a side (holder must be standing, except for hitBy)
    function fire(side, hook, arg) {
      if (!side.mon || (hook !== 'hitBy' && !up(side))) return;
      for (const s of sources(side)) if (s.fx[hook]) s.fx[hook](kit(side, s), arg);
    }
    // pass a value through a side's modifier hooks; sources that changed it are pushed to `notes`
    function fold(side, hook, v, notes, a1, a2) {
      if (!side.mon) return v;
      for (const s of sources(side)) {
        const f = s.fx[hook];
        if (!f) continue;
        const nv = f(kit(side, s), v, a1, a2);
        if (nv !== v && notes) notes.push({ side, s });
        v = nv;
      }
      return v;
    }
    // first source whose guard hook returns true, or null
    function find(side, hook, arg) {
      if (!side.mon) return null;
      for (const s of sources(side)) if (s.fx[hook] && s.fx[hook](kit(side, s), arg)) return s;
      return null;
    }
    const stateOf = (side, s) => (s.fx.state ? s.fx.state(kit(side, s)) || '' : null);
    const tellOf = (side, s) => {
      const t = s.def.tell || s.fx.tell; // an ability may bring its own line (G.ABILITIES[id].tell)
      return typeof t === 'function' ? t(kit(side, s)) : t || '';
    };
    function abEvent(side, s) {
      out({ t: 'ability', side: side.key, id: s.id, name: s.def.name, rule: s.kind === 'rule', state: stateOf(side, s) });
    }
    function announce(side, s, extra) {
      abEvent(side, s);
      say(LL(`${who(side)} 的【${s.def.name}】发动了！${extra || ''}`, `${who(side)}'s ${s.def.name} took effect!${extra ? ' ' + extra : ''}`));
    }
    function notice(side, s, text) {
      abEvent(side, s);
      say(LL(`【${s.def.name}】${text}`, `${s.def.name}: ${text}`));
    }
    // announce modifier triggers once per move (`said` remembers what was already told)
    function announceNotes(notes, said) {
      for (const n of notes) {
        const key = n.side.key + ':' + n.s.kind + ':' + n.s.id;
        if (said) { if (said.has(key)) continue; said.add(key); }
        if (!n.s.fx.quiet) announce(n.side, n.s, tellOf(n.side, n.s));
      }
    }
    // reward-time abilities of a team mon that may not be on the field
    function rewardHook(m, hook, n) {
      const a = abilityOf(m), fx = a && ABILITY_FX[a.id];
      if (!fx || !fx[hook]) return n;
      const nv = fx[hook]({ mon: m, def: a }, n);
      if (nv !== n) {
        if (m === P.mon) out({ t: 'ability', side: 'p', id: a.id, name: a.name, rule: false, state: null });
        say(LL(`${nm(m)} 的【${a.name}】发动了！${a.tell || fx.tell || ''}`, `${nm(m)}'s ${a.name} took effect!${a.tell || fx.tell ? ' ' + (a.tell || fx.tell) : ''}`));
      }
      return nv;
    }
    const hasRewardHook = (m, hook) => { const a = abilityOf(m); return !!(a && ABILITY_FX[a.id] && ABILITY_FX[a.id][hook]); };

    // ---------------- shared effects (moves and abilities use the same paths) ----------------
    // why status `s` cannot be put on side T now: null (it can) | 'down' | 'has' | 'el' | blocking source
    function statusBlock(T, s) {
      const m = T.mon;
      if (!m || m.hp <= 0 || T.captured || !STATUS[s]) return 'down';
      if (m.status) return 'has';
      if (IMMUNE[s] && elsOf(m).includes(IMMUNE[s])) return 'el';
      return find(T, 'blockStatus', s);
    }
    function setStatus(T, s) {
      const m = T.mon;
      m.status = s;
      if (s === 'sleep') vol[m.uid] = { sleep: G.randInt(1, 3) };
      out({ t: 'status', side: T.key, s });
      say(`${who(T)} ${STATUS[s].get}`);
      return true;
    }
    function cureStatus(side) {
      const m = side.mon, s = m.status;
      if (!s) return false;
      m.status = null; delete vol[m.uid];
      out({ t: 'status', side: side.key, s: null });
      say(LL(`${who(side)} 的${STATUS[s] ? STATUS[s].name : '异常'}状态解除了！`, `${who(side)} recovered from ${STATUS[s] ? STATUS[s].name.toLowerCase() : 'its condition'}!`));
      return true;
    }
    // stat stage change; drops caused by the other side (`by`) can be blocked by a guard hook
    function changeStage(T, stat, n, by) {
      if (!T.mon || T.mon.hp <= 0 || !(stat in T.st) || !n) return false;
      if (n < 0 && by && by !== T) {
        const blk = find(T, 'blockDrop', stat);
        if (blk) { announce(T, blk, LL('能力没有被降低！', 'Its stats were not lowered!')); return false; }
      }
      const cur = T.st[stat], nv = G.clamp(cur + n, -6, 6), d = nv - cur;
      if (d === 0) { say(LL(`${who(T)} 的${STAT_NAMES[stat]}已经无法再${n > 0 ? '提高' : '降低'}了！`, `${who(T)}'s ${STAT_NAMES[stat]} can't be ${n > 0 ? 'raised' : 'lowered'} any further!`)); return false; }
      T.st[stat] = nv;
      out({ t: 'stage', side: T.key, stat, n: d });
      say(LL(`${who(T)} 的${STAT_NAMES[stat]}${Math.abs(d) >= 2 ? '大幅' : ''}${d > 0 ? '提高' : '降低'}了！`, `${who(T)}'s ${STAT_NAMES[stat]} went ${d > 0 ? 'up' : 'down'}${Math.abs(d) >= 2 ? ' a lot' : ''}!`));
      return true;
    }
    function healBy(side, want) {
      const m = side.mon, mx = maxHp(m), amt = Math.min(mx - m.hp, want);
      if (m.hp <= 0 || amt <= 0) return 0;
      m.hp += amt;
      out({ t: 'hp', side: side.key, hp: m.hp, max: mx, amt, kind: 'heal' });
      say(LL(`${who(side)} 恢复了 ${amt} 点体力！`, `${who(side)} recovered ${amt} HP!`));
      return amt;
    }
    function hurtSide(T, n, text) {
      const m = T.mon;
      if (!m || m.hp <= 0) return 0;
      const amt = Math.min(m.hp, Math.max(1, n));
      m.hp -= amt;
      out({ t: 'hp', side: T.key, hp: m.hp, max: maxHp(m), amt: -amt, kind: 'recoil' });
      if (text) say(text);
      return amt;
    }
    function giveShield(side, n, label) {
      side.shield = n; side.shieldName = label;
      out({ t: 'shield', side: side.key, left: n, gain: n, absorbed: 0 });
      say(LL(`${who(side)} 被${label}护住了，可以吸收 ${n} 点伤害！`, `${who(side)} is protected by ${label}, which can absorb ${n} damage!`));
    }
    function absorbShield(D, dmg) {
      if (!(D.shield > 0) || dmg <= 0) return dmg;
      const a = Math.min(D.shield, dmg);
      D.shield -= a;
      out({ t: 'shield', side: D.key, left: D.shield, gain: 0, absorbed: a });
      say(LL(`${D.shieldName}挡下了 ${a} 点伤害${D.shield > 0 ? '！' : '，碎裂了！'}`, `${D.shieldName} absorbed ${a} damage${D.shield > 0 ? '!' : ' and shattered!'}`));
      return dmg - a;
    }

    function snap(side) {
      const m = side.mon, ab = abilityOf(m);
      const s = {
        uid: m.uid, sp: m.sp, lum: m.lum ? 1 : 0, name: nm(m), lv: m.lv, hp: m.hp, max: maxHp(m), status: m.status, st: Object.assign({}, side.st), els: elsOf(m),
        ab: ab ? { id: ab.id, name: ab.name, desc: ab.desc } : null, shield: side.shield || 0, rule: null, ruleState: null,
      };
      const r = ruleOf(side);
      if (r) {
        s.rule = { name: r.name, desc: r.desc };
        const src = sources(side).find((x) => x.kind === 'rule');
        s.ruleState = src ? stateOf(side, src) : null;
      }
      if (side.key === 'p') s.frac = expFrac(m);
      else { s.foeIdx = side.idx; s.foeCount = side.team.length; }
      return s;
    }

    function speed(side) {
      const m = side.mon;
      return Math.floor(G.statsOf(m).spe * stageMult(side.st.spe) * (m.status === 'para' ? 0.5 : 1));
    }

    // `text`: the entry message, told before the abilities that act on entry
    function sendOut(side, i, text) {
      side.idx = i; side.mon = side.team[i]; side.st = freshStages(); side.flinch = false; side.captured = false; side.downUid = null;
      side.shield = 0; side.shieldName = ''; side.mem = {};
      const m = side.mon;
      if (m.status === 'sleep' && !(vol[m.uid] && vol[m.uid].sleep > 0)) vol[m.uid] = { sleep: G.randInt(1, 3) };
      if (side === F) {
        G.markSeen(m.sp);
        part = new Set();
        if (P.mon && P.mon.hp > 0) part.add(P.mon.uid);
      } else {
        part.add(m.uid);
      }
      out({ t: 'send', side: side.key, snap: snap(side) });
      if (text) say(text);
      if (started) fire(side, 'enter');
    }

    const nextFoeIndex = () => {
      for (let i = F.idx + 1; i < F.team.length; i++) if (F.team[i].hp > 0) return i;
      return -1;
    };
    const hasUsable = (mon) => mon.moves.some((r) => r.pp > 0 && G.MOVES[r.id]);
    const canSwitchTo = (i) => !b.over && i >= 0 && i < P.team.length && P.team[i].hp > 0 && i !== P.idx;
    const canCatch = () => !!opts.canCatch && kind === 'wild' && !!F.mon && F.mon.hp > 0 && !F.captured;
    function canUseItemOn(id, mon) {
      const it = G.ITEMS[id];
      if (!it || !mon) return false;
      if (it.kind === 'heal') return mon.hp > 0 && mon.hp < maxHp(mon);
      if (it.kind === 'cure') return mon.hp > 0 && !!mon.status;
      if (it.kind === 'revive') return mon.hp <= 0;
      if (it.kind === 'pp') return mon.moves.some((r) => G.MOVES[r.id] && r.pp < G.MOVES[r.id].pp);
      return false;
    }

    // ---------------- damage ----------------
    // pure (also used by the foe AI); `notes` collects the ability / rule sources that changed the result
    function damage(A, D, M, crit, r, notes) {
      const phys = M.cat === 'phys';
      const am = A.mon, dm = D.mon, sa = G.statsOf(am), sd = G.statsOf(dm);
      let aSt = A.st[phys ? 'atk' : 'spa'], dSt = D.st[phys ? 'def' : 'spd'];
      if (crit) { aSt = Math.max(0, aSt); dSt = Math.min(0, dSt); }
      let atk = sa[phys ? 'atk' : 'spa'] * stageMult(aSt);
      const def = Math.max(1, sd[phys ? 'def' : 'spd'] * stageMult(dSt));
      if (phys && am.status === 'burn') atk *= 0.5;
      const base = ((2 * am.lv) / 5 + 2) * (M.pow || 0) * atk / def / 50 + 2;
      const stab = M.el && elsOf(am).includes(M.el) ? 1.5 : 1;
      const mult = M.el ? G.typeMult(M.el, elsOf(dm)) : 1;
      let mod = fold(A, 'outPower', 1, notes, M);
      mod = fold(D, 'inDamage', mod, notes, M, mult);
      const dmg = Math.max(1, Math.floor(base * stab * mult * mod * (crit ? 1.5 : 1) * (r == null ? G.rand(0.85, 1) : r)));
      return { dmg, mult };
    }

    // ---------------- faint / rewards ----------------
    function faint(side) {
      const m = side.mon;
      if (side.downUid === m.uid) return;
      side.downUid = m.uid;
      m.hp = 0; m.status = null; delete vol[m.uid];
      out({ t: 'faint', side: side.key });
      say(LL(`${who(side)} 倒下了！`, `${who(side)} is down!`));
      if (side === F) foeDefeated(m);
      fire(other(side), 'foeFainted');
    }

    function foeDefeated(foe) {
      b.defeated.push(foe);
      out({ t: 'emit', name: 'defeat', data: { sp: foe.sp, kind } });
      const alive = P.team.filter((m) => part.has(m.uid) && m.hp > 0);
      if (!alive.length) return;
      const total = G.expYield(foe, kind === 'boss');
      const each = Math.max(1, Math.floor(total / alive.length));
      for (const m of alive) {
        if (m.lv >= 100) continue;
        giveExp(m, rewardHook(m, 'expGain', each));
      }
      // partners waiting on the bench learn by watching: half the experience, so a caught friend keeps up
      const bench = P.team.filter((m) => !part.has(m.uid) && m.hp > 0 && m.lv < 100);
      if (bench.length) {
        const share = Math.max(1, Math.floor(total * 0.5));
        say(LL(`后排的伙伴也分到了 ${share} 点经验值。`, `Partners in the back row earned ${share} EXP each, too.`));
        for (const m of bench) { const sp = m.sp; growth(m, sp, G.gainExp(m, share), true); }
      }
    }

    function giveExp(m, n) {
      if (m.lv >= 100) return;
      const active = m === P.mon, sp0 = m.sp, name0 = nm(m);
      const res = G.gainExp(m, n);
      const lvls = res.filter((e) => e.t === 'lv').length;
      out({ t: 'exp', uid: m.uid, active, n, frac: lvls ? 1 : expFrac(m) });
      say(LL(`${name0} 获得了 ${n} 点经验值！`, `${name0} earned ${n} EXP!`));
      growth(m, sp0, res, false);
      if (active) out({ t: 'snap', side: 'p', snap: snap(P) });
    }

    // tells what G.gainExp did: levels (a bench creature: only the last one), moves, evolution
    function growth(m, sp0, res, bench) {
      const active = m === P.mon, lvls = res.filter((e) => e.t === 'lv').length;
      let sp = sp0, seen = 0;
      const label = () => G.monName({ nick: m.nick, lum: m.lum, sp });
      for (const e of res) {
        if (e.t === 'lv') {
          seen++;
          if (bench && seen < lvls) continue;
          out({ t: 'lv', uid: m.uid, active, lv: e.lv, more: seen < lvls });
          say(LL(`${label()} 升到了 Lv.${e.lv}！`, `${label()} reached Lv.${e.lv}!`));
        } else if (e.t === 'learn') {
          const mv = G.MOVES[e.move] ? G.MOVES[e.move].name : e.move;
          out({ t: 'learn', uid: m.uid, active, move: e.move });
          if (e.forgot) {
            const fg = G.MOVES[e.forgot] ? G.MOVES[e.forgot].name : e.forgot;
            say(LL(`${label()} 忘记了「${fg}」，学会了新技能「${mv}」！`, `${label()} forgot ${fg} and learned ${mv}!`));
          } else say(LL(`${label()} 学会了新技能「${mv}」！`, `${label()} learned ${mv}!`));
        } else if (e.t === 'pend') {
          say(LL(`${label()} 想学会新技能「${G.MOVES[e.move].name}」，可是已经记住四招了。`, `${label()} wants to learn ${G.MOVES[e.move].name}, but it already knows four moves.`));
          out({ t: 'choose', uid: m.uid, active, move: e.move });
        } else if (e.t === 'evolve') {
          say(LL(`咦？${label()} 的身体闪耀起来了……`, `Hm? ${label()} has begun to shine…`));
          out({ t: 'evolve', uid: m.uid, active, from: e.from, to: e.to });
          const toName = G.SPECIES[e.to] ? G.SPECIES[e.to].name : e.to;
          say(LL(`${label()} 进化成了 ${toName}！`, `${label()} evolved into ${toName}!`));
          sp = e.to;
        }
      }
    }

    function coinReward() {
      let n = 0;
      for (const m of b.defeated) {
        if (kind === 'boss') n += 150 + m.lv * 12;
        else if (kind === 'tower') n += 10 + m.lv;
        else if (kind === 'trainer') n += 20 + m.lv * 2;
        else n += 6 + m.lv * 2 + G.randInt(0, 5);
      }
      if (n > 0) { // one coin ability counts, however many holders the team has
        const holder = P.team.find((m) => m.hp > 0 && hasRewardHook(m, 'coinGain'));
        if (holder) n = rewardHook(holder, 'coinGain', n);
      }
      return n;
    }

    function finish(how) {
      if (b.over) return;
      b.over = true;
      if (how === 'win') {
        say(kind === 'boss' ? LL('成功击败了星球首领！', 'The Planet Boss is defeated!') : LL('战斗胜利！', 'Victory!'));
        const n = coinReward();
        if (n > 0) {
          G.S.coins = (G.S.coins || 0) + n;
          out({ t: 'coins', n });
          say(LL(`获得了 ${n} 星币！`, `You received ${n} Star Coins!`));
        }
        b.result = { win: true, ran: false, caught: b.caught };
      } else if (how === 'lose') {
        say(LL('队伍里的星灵都失去了战斗能力……', 'None of the Lumens on your team can go on…'));
        b.result = { win: false, ran: false, caught: b.caught };
      } else if (how === 'caught') {
        b.result = { win: false, ran: false, caught: b.caught };
      } else {
        b.result = { win: false, ran: true, caught: null };
      }
      out({ t: 'end', result: b.result, how });
    }

    // ---------------- fx ----------------
    function applyFx(f, A, D, isStat, first) {
      const ch = f.ch == null ? 100 : f.ch;
      const roll = () => ch >= 100 || Math.random() * 100 < ch;
      switch (f.k) {
        case 'status': {
          const T = fxTarget(f) === 'self' ? A : D, m = T.mon;
          if (m.hp <= 0 || !STATUS[f.s]) return false;
          if (!roll()) { if (isStat) say(LL('但是没有效果……', 'But it had no effect…')); return false; }
          const why = statusBlock(T, f.s);
          if (why === 'has') { if (isStat) say(LL(`${who(T)} 已经处于${STATUS[m.status].name}状态了！`, `${who(T)} is already affected by ${STATUS[m.status].name.toLowerCase()}!`)); return false; }
          if (why === 'el') { if (isStat) say(LL(`${who(T)} 不会陷入${STATUS[f.s].name}状态！`, `${who(T)} can't be affected by ${STATUS[f.s].name.toLowerCase()}!`)); return false; }
          if (why && why.fx) { announce(T, why, LL(`不会陷入${STATUS[f.s].name}状态！`, `It can't be affected by ${STATUS[f.s].name.toLowerCase()}!`)); return false; }
          if (why) return false;
          return setStatus(T, f.s);
        }
        case 'stage': {
          const T = fxTarget(f) === 'self' ? A : D;
          if (T.mon.hp <= 0 || !(f.stat in T.st) || !f.n) return false;
          if (!roll()) { if (isStat) say(LL('但是没有效果……', 'But it had no effect…')); return false; }
          return changeStage(T, f.stat, f.n, A);
        }
        case 'heal': {
          const m = A.mon;
          if (m.hp <= 0) return false;
          const mx = maxHp(m), amt = Math.min(mx - m.hp, Math.max(1, Math.floor((mx * (f.pct || 50)) / 100)));
          if (amt <= 0) { if (isStat) say(LL(`${who(A)} 的体力已经是满的了！`, `${who(A)} already has full HP!`)); return false; }
          m.hp += amt;
          out({ t: 'hp', side: A.key, hp: m.hp, max: mx, amt, kind: 'heal' });
          say(LL(`${who(A)} 恢复了 ${amt} 点体力！`, `${who(A)} recovered ${amt} HP!`));
          return true;
        }
        case 'flinch': {
          if (!first || D.mon.hp <= 0) return false;
          if (roll()) D.flinch = true;
          return false;
        }
        default:
          return false; // drain / recoil / multi / crit are handled in the damage path
      }
    }

    // ---------------- one move ----------------
    function doMove(A, D, ref, first) {
      const am = A.mon, an = who(A);
      if (am.status === 'sleep') {
        const v = vol[am.uid] || (vol[am.uid] = { sleep: G.randInt(1, 3) });
        if (v.sleep > 0) {
          v.sleep--;
          out({ t: 'zzz', side: A.key });
          say(LL(`${an} 正在呼呼大睡……`, `${an} is sound asleep…`));
          return;
        }
        am.status = null; delete vol[am.uid];
        out({ t: 'status', side: A.key, s: null });
        say(LL(`${an} 醒过来了！`, `${an} woke up!`));
      }
      if (A.flinch) { A.flinch = false; say(LL(`${an} 畏缩了，无法行动！`, `${an} flinched and couldn't act!`)); return; }
      if (am.status === 'para' && Math.random() < 0.25) {
        out({ t: 'zzz', side: A.key });
        say(LL(`${an} 身体麻痹，无法行动！`, `${an} is paralyzed and couldn't act!`));
        return;
      }

      let M;
      if (ref === 'struggle' || !ref || !G.MOVES[ref.id]) {
        M = STRUGGLE;
        say(LL(`${an} 没有可以使用的技能了！`, `${an} has no moves left to use!`));
      } else {
        M = G.MOVES[ref.id];
        ref.pp = Math.max(0, ref.pp - 1);
      }
      say(LL(`${an} 使用了「${M.name}」！`, `${an} used ${M.name}!`));
      const use = out({ t: 'use', side: A.key, move: M.id, el: M.el, cat: M.cat });
      // abilities that shape this move are told between its name and its effect
      const tellFirst = (notes, said) => { const n = ev.length; announceNotes(notes, said); const add = ev.splice(n); ev.splice(ev.indexOf(use), 0, ...add); };

      const fx = M.fx || [];
      const dmgMove = isDamaging(M);
      const hitsFoe = dmgMove || fx.some((f) => (f.k === 'status' || f.k === 'stage') && fxTarget(f) === 'foe');
      if (hitsFoe && D.mon.hp <= 0) { say(LL('但是没有目标……', 'But there was no target…')); return; }
      if (hitsFoe && M.acc) {
        const base = (M.acc / 100) * accMult(A.st.acc);
        const accNotes = [];
        const chance = fold(A, 'accuracy', base, accNotes);
        const roll = Math.random();
        if (roll >= chance) {
          out({ t: 'miss', side: D.key });
          say(dmgMove ? LL(`${an} 的攻击没有命中！`, `${an}'s attack missed!`) : LL(`${an} 的「${M.name}」没有奏效！`, `${an}'s ${M.name} didn't work!`));
          return;
        }
        if (roll >= base) tellFirst(accNotes); // the ability turned a miss into a hit
      }

      if (dmgMove) {
        const dm = D.mon;
        const multi = fx.find((f) => f.k === 'multi');
        const lo = multi ? Math.max(1, multi.min || 2) : 1;
        const hits = multi ? G.randInt(lo, Math.max(lo, multi.max || 5)) : 1;
        const baseCrit = fx.some((f) => f.k === 'crit') ? 0.25 : 1 / 16;
        const said = new Set();
        let total = 0, landed = 0, mult = 1;
        for (let h = 0; h < hits && dm.hp > 0; h++) {
          const critNotes = [];
          const critRate = fold(A, 'critRate', baseCrit, critNotes);
          const cr = Math.random(), crit = cr < critRate;
          const tell = h ? announceNotes : tellFirst; // later hits: right before the hit they change
          if (crit && cr >= baseCrit) tell(critNotes, said); // the ability made this a crit
          const modNotes = [];
          const r = damage(A, D, M, crit, null, modNotes);
          tell(modNotes, said);
          mult = r.mult;
          let dmg = absorbShield(D, r.dmg);
          const endNotes = [];
          if (dmg > 0) dmg = fold(D, 'endure', Math.min(dm.hp, dmg), endNotes);
          const amt = Math.min(dm.hp, dmg);
          landed++;
          if (amt > 0) {
            dm.hp -= amt; total += amt;
            out({ t: 'hit', side: D.key, amt, hp: dm.hp, max: maxHp(dm), mult, crit, el: M.el, cat: M.cat });
          }
          if (crit) say(LL('会心一击！', 'A critical hit!'));
          announceNotes(endNotes, said);
        }
        if (landed > 1) say(LL(`一共命中了 ${landed} 次！`, `Hit ${landed} time${landed === 1 ? '' : 's'} in all!`));
        if (mult > 1) say(LL('效果拔群！', 'A telling hit!'));
        else if (mult < 1) say(LL('效果不太理想……', 'A glancing hit…'));
        for (const f of fx) applyFx(f, A, D, false, first);
        if (landed) fire(A, 'afterAttack', { D, M, total, mult });
        const dr = fx.find((f) => f.k === 'drain');
        if (dr && total > 0 && am.hp > 0) {
          const mx = maxHp(am), amt = Math.min(mx - am.hp, Math.max(1, Math.floor((total * (dr.pct || 50)) / 100)));
          if (amt > 0) {
            am.hp += amt;
            out({ t: 'hp', side: A.key, hp: am.hp, max: mx, amt, kind: 'heal' });
            say(LL(`${an} 吸取了对手的体力！`, `${an} drained its target's HP!`));
          }
        }
        let recoil = 0;
        const rc = fx.find((f) => f.k === 'recoil');
        if (rc && total > 0) recoil = Math.max(1, Math.floor((total * (rc.pct || 25)) / 100));
        if (M === STRUGGLE) recoil = Math.max(1, Math.floor(maxHp(am) / 4));
        if (recoil && am.hp > 0) {
          const amt = Math.min(am.hp, recoil);
          am.hp -= amt;
          out({ t: 'hp', side: A.key, hp: am.hp, max: maxHp(am), amt: -amt, kind: 'recoil' });
          say(LL(`${an} 受到了反作用力的伤害！`, `${an} was hurt by the recoil!`));
        }
        if (total > 0) fire(D, 'hitBy', { A, M, total, mult });
      } else {
        if (!fx.length) say(LL('但是什么也没有发生……', 'But nothing happened…'));
        for (const f of fx) applyFx(f, A, D, true, first);
      }
      fire(D, 'damaged');
      fire(A, 'damaged');
      if (D.mon.hp <= 0) faint(D);
      if (am.hp <= 0) faint(A);
    }

    // ---------------- player actions ----------------
    function useItem(id, ti) {
      const it = G.ITEMS[id];
      G.addItem(id, -1);
      if (it.kind === 'ball') return throwBall(id);
      const mon = P.team[ti], active = ti === P.idx, n = nm(mon), mx = maxHp(mon);
      say(LL(`你对 ${n} 使用了${it.name}。`, `You used ${it.name} on ${n}.`));
      out({ t: 'itemfx', side: 'p', id, active });
      if (it.kind === 'heal') {
        const amt = Math.min(mx - mon.hp, it.heal || 30);
        mon.hp += amt;
        if (active) out({ t: 'hp', side: 'p', hp: mon.hp, max: mx, amt, kind: 'heal' });
        say(LL(`${n} 恢复了 ${amt} 点体力！`, `${n} recovered ${amt} HP!`));
      } else if (it.kind === 'cure') {
        const s = mon.status;
        mon.status = null; delete vol[mon.uid];
        if (active) out({ t: 'status', side: 'p', s: null });
        say(LL(`${n} 的${STATUS[s] ? STATUS[s].name : '异常'}状态解除了！`, `${n} recovered from ${STATUS[s] ? STATUS[s].name.toLowerCase() : 'its condition'}!`));
      } else if (it.kind === 'revive') {
        mon.hp = Math.max(1, Math.floor(mx / 2)); mon.status = null;
        say(LL(`${n} 苏醒了过来！`, `${n} is back on its feet!`));
      } else if (it.kind === 'pp') {
        mon.moves.forEach((r) => { if (G.MOVES[r.id]) r.pp = G.MOVES[r.id].pp; });
        say(LL(`${n} 的技能次数全部恢复了！`, `${n}'s moves are ready to use again!`));
      }
      if (active) out({ t: 'snap', side: 'p', snap: snap(P) });
    }

    function throwBall(id) {
      const it = G.ITEMS[id], foe = F.mon, n = nm(foe);
      say(LL(`你投出了${it.name}！`, `You threw ${/^[AEIOU]/.test(it.name) ? 'an' : 'a'} ${it.name}!`));
      out({ t: 'throw', item: id });
      const p = G.catchChance(foe, it.mult || 1, b.catchFails || 0);
      const per = Math.pow(p, 1 / 3);
      let passes = 0;
      while (passes < 3 && Math.random() < per) passes++;
      const ok = passes >= 3;
      const shakes = ok ? 3 : Math.max(1, passes);
      for (let i = 1; i <= shakes; i++) out({ t: 'shake', n: i });
      out({ t: 'capture', ok, item: id });
      if (ok) {
        say(LL(`成功收容了 ${n}！`, `You befriended ${n}!`));
        const where = G.addMon(foe);
        G.S.stats.caught = (G.S.stats.caught || 0) + 1;
        if (where === 'box') say(LL(`队伍已满，${n} 被传送到了萤火号的储存舱。`, `Your team is full, so ${n} was sent to storage aboard the Firefly.`));
        out({ t: 'emit', name: 'caught', data: { mon: foe } });
        b.caught = foe; F.captured = true;
      } else {
        b.catchFails = (b.catchFails || 0) + 1;
        say(passes >= 2 ? LL('可惜！差一点就成功了！', 'Ah, so close! Just a little more!') : LL('哎呀，星灵挣脱了胶囊！', 'Oh! The Lumen slipped out of the capsule!'));
      }
    }

    function tryRun() {
      b.runTries++;
      const ps = speed(P), fs = Math.max(1, speed(F));
      const chance = ps >= fs ? 1 : Math.min(1, ((ps * 128) / fs + 30 * b.runTries) / 256);
      if (Math.random() < chance) {
        say(LL('顺利逃走了！', 'You slipped away!'));
        out({ t: 'flee' });
        finish('ran');
      } else say(LL('没能逃掉！', 'You couldn\'t get away!'));
    }

    function playerAct(action, first) {
      if (action.t === 'move') {
        const ref = hasUsable(P.mon) ? P.mon.moves[action.i] : 'struggle';
        doMove(P, F, ref, first);
      } else if (action.t === 'switch') {
        say(LL(`回来吧，${nm(P.mon)}！`, `Come back, ${nm(P.mon)}!`));
        out({ t: 'recall', side: 'p' });
        sendOut(P, action.i, LL(`去吧，${nm(P.team[action.i])}！`, `You're up, ${nm(P.team[action.i])}!`));
      } else if (action.t === 'item') {
        useItem(action.id, action.target);
      } else if (action.t === 'run') {
        tryRun();
      }
    }

    function validate(a) {
      if (a.t === 'move') {
        if (!hasUsable(P.mon)) return null; // struggle
        const ref = P.mon.moves[a.i];
        if (!ref || !G.MOVES[ref.id]) return LL('无效的技能。', 'Invalid move.');
        if (ref.pp <= 0) return LL(`「${G.MOVES[ref.id].name}」的使用次数已经用完了！`, `${G.MOVES[ref.id].name} has no uses left!`);
        return null;
      }
      if (a.t === 'switch') return canSwitchTo(a.i) ? null : LL('无法换上这只星灵。', 'You can\'t send out that Lumen.');
      if (a.t === 'item') {
        const it = G.ITEMS[a.id];
        if (!it || G.itemCount(a.id) <= 0 || !ITEM_KINDS.includes(it.kind)) return LL('背包里没有可以使用的这个道具。', 'You don\'t have that item in your bag.');
        if (it.kind === 'ball') return canCatch() ? null : LL('现在无法使用胶囊！', 'You can\'t use a capsule right now!');
        return canUseItemOn(a.id, P.team[a.target]) ? null : LL('现在使用也没有效果。', 'It would have no effect right now.');
      }
      if (a.t === 'run') return opts.canRun ? null : LL('这场战斗无法逃跑！', 'There\'s no running from this battle!');
      return LL('无效的指令。', 'Invalid command.');
    }

    // ---------------- foe AI ----------------
    function utility(M) {
      let u = 0;
      const fm = F.mon, hpFrac = fm.hp / maxHp(fm);
      for (const f of M.fx || []) {
        const to = fxTarget(f);
        if (f.k === 'status' && to === 'foe' && STATUS[f.s] && !statusBlock(P, f.s)) u = Math.max(u, f.s === 'sleep' ? 1.0 : 0.9);
        else if (f.k === 'stage' && to === 'self' && f.n > 0 && F.st[f.stat] < 2 && hpFrac > 0.5) u = Math.max(u, 0.6);
        else if (f.k === 'stage' && to === 'foe' && f.n < 0 && P.st[f.stat] > -2) u = Math.max(u, 0.5);
        else if (f.k === 'heal') u = Math.max(u, hpFrac < 0.4 ? 1.5 : hpFrac < 0.6 ? 0.6 : 0);
      }
      return u;
    }

    function chooseFoeMove() {
      const m = F.mon;
      const usable = m.moves.filter((r) => r.pp > 0 && G.MOVES[r.id]);
      if (!usable.length) return 'struggle';
      if (kind === 'wild' && Math.random() < 0.15) return G.pick(usable);
      const sc = usable.map((r) => ({ r, M: G.MOVES[r.id], s: 0, fin: false }));
      let best = 1;
      for (const o of sc) {
        if (!isDamaging(o.M)) continue;
        const multi = (o.M.fx || []).find((f) => f.k === 'multi');
        const avgHits = multi ? ((multi.min || 2) + Math.max(multi.min || 2, multi.max || 5)) / 2 : 1;
        const est = damage(F, P, o.M, false, 0.925).dmg * avgHits;
        const acc = o.M.acc ? Math.min(1, (o.M.acc / 100) * accMult(F.st.acc)) : 1;
        o.s = est * acc;
        if (est >= P.mon.hp) { o.fin = true; o.s += P.mon.hp * 2 * acc; }
        if (o.M.el && G.typeMult(o.M.el, elsOf(P.mon)) > 1) o.s *= 1.2;
        best = Math.max(best, o.s);
      }
      for (const o of sc) if (!isDamaging(o.M)) o.s = best * utility(o.M);
      const byScore = (list) => list.reduce((a, c) => (c.s > a.s ? c : a));
      const fin = sc.filter((o) => o.fin);
      if (fin.length) return byScore(fin).r;
      const sup = sc.filter((o) => !isDamaging(o.M) && o.s > 0);
      if (sup.length && Math.random() < (kind === 'boss' ? 0.25 : 0.3)) return byScore(sup).r;
      for (const o of sc) o.s *= G.rand(0.8, 1.2);
      return byScore(sc).r;
    }

    const movePri = (ref) => (ref && ref !== 'struggle' && G.MOVES[ref.id] ? G.MOVES[ref.id].pri || 0 : 0);

    // ---------------- end of turn ----------------
    function residual(order) {
      for (const side of order) {
        const m = side.mon;
        if (b.over || !m || m.hp <= 0 || side.captured) continue;
        if (m.status === 'burn' || m.status === 'poison') {
          const mx = maxHp(m);
          const amt = Math.min(m.hp, Math.max(1, Math.floor(mx / (m.status === 'burn' ? 16 : 8))));
          m.hp -= amt;
          out({ t: 'hp', side: side.key, hp: m.hp, max: mx, amt: -amt, kind: m.status });
          say(LL(`${who(side)} 受到了${m.status === 'burn' ? '灼伤' : '毒素'}的伤害！`, `${who(side)} was hurt by its ${m.status === 'burn' ? 'burn' : 'poison'}!`));
          if (m.hp <= 0) faint(side);
          else fire(side, 'damaged');
        }
      }
      // end-of-turn abilities and rules, only while both teams can still fight
      if (b.over || !P.team.some((m) => m.hp > 0) || !F.team.some((m) => m.hp > 0)) return;
      for (const side of order) if (up(side)) fire(side, 'endTurn');
    }

    function settle() {
      if (b.over) return;
      const teamAlive = P.team.some((m) => m.hp > 0);
      if (F.mon.hp <= 0 || F.captured) {
        const next = nextFoeIndex();
        if (next < 0) { finish(F.captured ? 'caught' : teamAlive ? 'win' : 'lose'); return; }
        if (!teamAlive) { finish('lose'); return; }
        const nx = F.team[next];
        sendOut(F, next, kind === 'wild' ? LL(`又一只野生的 ${nm(nx)} 出现了！`, `Another one! Wild ${nm(nx)} joins in!`) : LL(`对手派出了 ${nm(nx)}（Lv.${nx.lv}）！`, `Your rival sent out ${nm(nx)} (Lv.${nx.lv})!`));
      }
      if (P.mon.hp <= 0) {
        if (!teamAlive) { finish('lose'); return; }
        b.needSwitch = true;
        out({ t: 'needSwitch' });
      }
    }

    // ---------------- public API ----------------
    b.start = () => {
      ev = [];
      const first = P.team.findIndex((m) => m.hp > 0);
      const foeFirst = F.team.findIndex((m) => m.hp > 0);
      if (first < 0 || foeFirst < 0) {
        say(LL('无法开始战斗。', 'The battle can\'t start.'));
        b.over = true;
        b.result = { win: false, ran: true, caught: null };
        out({ t: 'end', result: b.result, how: 'ran' });
        return take();
      }
      if (kind === 'boss') say(LL(`${opts.name || '星球首领'} 挡住了去路！`, `${opts.name || 'The Planet Boss'} blocks the way!`));
      else if (kind === 'tower') say(LL(`${opts.name || '试炼之塔'}：挑战开始！`, `${opts.name || 'Trial Tower'}: the challenge begins!`));
      else if (kind === 'trainer') say(LL(`${opts.name || '对手'} 发起了挑战！`, `${opts.name || 'Your rival'} challenges you!`));
      F.idx = foeFirst - 1;
      sendOut(F, foeFirst);
      const fm = F.mon;
      if (kind === 'wild') say(LL(`野生的 ${nm(fm)}（Lv.${fm.lv}）出现了！`, `A wild ${nm(fm)} (Lv.${fm.lv}) crosses your path!`));
      else say(LL(`${kind === 'boss' ? '首领' : '对手的'} ${nm(fm)}（Lv.${fm.lv}）登场了！`, `${kind === 'boss' ? 'Boss' : 'Rival'} ${nm(fm)} (Lv.${fm.lv}) enters the field!`));
      const rule = ruleOf(F);
      if (rule) {
        const src = sources(F).find((x) => x.kind === 'rule');
        abEvent(F, src);
        say(LL(`首领机制【${rule.name}】：${rule.desc}`, `Boss Rule, ${rule.name}: ${rule.desc}`));
      }
      say(LL(`去吧，${nm(P.team[first])}！`, `You're up, ${nm(P.team[first])}!`));
      sendOut(P, first);
      started = true;
      fire(F, 'enter');
      fire(P, 'enter');
      return take();
    };

    b.turn = (action) => {
      ev = [];
      if (b.over || b.needSwitch || !action || !P.mon || !F.mon) return take();
      const err = validate(action);
      if (err) { say(err); return take(); }
      b.turnNo++;
      P.flinch = F.flinch = false;
      const foeMove = chooseFoeMove();
      const pRef = action.t === 'move' ? (hasUsable(P.mon) ? P.mon.moves[action.i] : 'struggle') : null;
      const pBase = pRef ? movePri(pRef) : ACT_PRI, fBase = movePri(foeMove);
      const pNotes = [], fNotes = [];
      const pPri = pRef ? fold(P, 'priority', pBase, pNotes) : pBase;
      const fPri = fold(F, 'priority', fBase, fNotes);
      const ps = speed(P), fs = speed(F), coin = Math.random() < 0.5;
      const goesFirst = (a, c) => (a !== c ? a > c : ps !== fs ? ps > fs : coin);
      const pFirst = goesFirst(pPri, fPri);
      if (pFirst !== goesFirst(pBase, fBase)) announceNotes(pFirst ? pNotes : fNotes); // a priority ability changed the order
      const order = pFirst ? [P, F] : [F, P];
      let first = true;
      for (const side of order) {
        if (b.over) break;
        if (side.mon.hp <= 0 || side.captured || other(side).captured) { first = false; continue; }
        if (side === P) playerAct(action, first);
        else doMove(F, P, foeMove, first);
        first = false;
      }
      P.flinch = F.flinch = false;
      if (!b.over) residual(order);
      settle();
      return take();
    };

    b.chooseSwitch = (i) => {
      ev = [];
      if (!b.needSwitch || !canSwitchTo(i)) return take();
      b.needSwitch = false;
      say(LL(`去吧，${nm(P.team[i])}！`, `You're up, ${nm(P.team[i])}!`));
      sendOut(P, i);
      return take();
    };

    // helpers for the UI
    b.active = () => P.mon;
    b.foe = () => F.mon;
    b.snap = (k) => snap(k === 'p' ? P : F);
    b.maxHp = (mon) => maxHp(mon); // includes the boss HP multiplier
    b.hasUsableMoves = () => !!P.mon && hasUsable(P.mon);
    b.canSwitchTo = canSwitchTo;
    b.canCatch = canCatch;
    b.canUseItemOn = canUseItemOn;
    b.canRun = () => !!opts.canRun;
    b.moveMult = (moveId) => {
      const M = G.MOVES[moveId];
      if (!M || !isDamaging(M) || !M.el || !F.mon) return 1;
      return G.typeMult(M.el, elsOf(F.mon));
    };
    // items usable in battle: [{id, n, item, usable}]
    b.itemList = () => Object.keys(G.S.bag)
      .filter((id) => G.ITEMS[id] && ITEM_KINDS.includes(G.ITEMS[id].kind) && G.S.bag[id] > 0)
      .map((id) => {
        const item = G.ITEMS[id];
        const usable = item.kind === 'ball' ? canCatch() : P.team.some((m) => canUseItemOn(id, m));
        return { id, n: G.S.bag[id], item, usable };
      });
    return b;
  }

  G.Battle = { create, STATUS, STAT_NAMES, STRUGGLE, IMMUNE, BOSS_HP_MULT, stageMult, accMult, elsOf, expFrac };
})();
