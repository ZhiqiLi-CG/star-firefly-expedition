// 裂隙巡航: a self-contained expedition mode. Three creatures enter a rift as light copies (映像), walk a branching map that is
// drawn anew every time, and collect 裂光 (boons that last for one run and feed each other). Nothing the copies gain or lose
// reaches the real creatures; the player brings home coins, items, titles and lamp colours.
// Entry: the crack in the hangar wall (G.shipExt), 更多玩法 → 裂隙 (G.extras), or G.rift.open(). G.rift.demo() opens a map mid-run.
// State: G.S.rift (missing = never entered) = { best, clears, runs, board, seen, titles, title, lamp, bottle, n, run|null }
//   run = { d, seed, mods, team (copies), bag, light, boons {id: 1|2}, map, at, path, pend, purse, st, omen, threads }
// How a fight works: for its duration G.S is a sealed copy of the save (`seal`) that holds the copies and the run's own kit; saving
// writes the real one, and whatever other modules count, unlock or pay during the fight is thrown away with the sealed copy.
// Boons, keepers and elite traits are hook objects of the same form as ABILITY_FX in js/battle.js, handed over through G.battleExt.
// The rules part (above "screens") touches no DOM, so tests/x_rift.mjs can simulate whole runs in node.
(function () {
  const G = window.G, TAU = Math.PI * 2;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* sound off */ } };
  // deterministic random numbers: the same run always holds the same map, foes and offers, also after a reload
  const rng = (seed) => { let a = (seed >>> 0) || 1; const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1)); f.pick = (l) => l[Math.floor(f() * l.length)]; f.shuffle = (l) => { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
    f.weighted = (l, w) => { let s = 0; l.forEach((x) => { s += w(x); }); let r = f() * s; for (const x of l) { r -= w(x); if (r <= 0) return x; } return l[l.length - 1]; }; return f; };
  const hash = (...a) => { let h = 2166136261; for (const c of a.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

  // ================================================================ depths
  // lv: level every copy and foe is set to · cols: columns before the keeper · atk / def: strength of ordinary foes (found by simulation)
  const DEPTHS = [
    { id: 0, name: LL('浅隙', 'Shallow Rift'), lv: 16, cols: 7, atk: 0.82, def: 0.85, k: { hp: 1.55, atk: 0.68, def: 0.85 }, c: ['#0d1a35', '#1c4a63', '#5fe0d0'], say: LL('光从头顶漏下来。这里的石头还记得外面的风。', 'Light leaks down from overhead. The stones here still remember the wind outside.'), coin: 1 },
    { id: 1, name: LL('回声层', 'Echo Strata'), lv: 28, cols: 8, atk: 0.85, def: 0.9, k: { hp: 1.7, atk: 0.77, def: 0.92 }, c: ['#1a1436', '#553a74', '#f0a9c8'], say: LL('你走一步，岩壁替你再走一步。', 'You take a step, and the rock walls take one more for you.'), coin: 1.7 },
    { id: 2, name: LL('倒影谷', 'Reflection Vale'), lv: 42, cols: 9, atk: 0.88, def: 0.95, k: { hp: 1.9, atk: 0.9, def: 1 }, c: ['#08213a', '#1f5f86', '#8fd8ff'], say: LL('谷底没有水，却映着另一片天空。', "There's no water at the bottom of the vale, and still it mirrors another sky."), coin: 2.6 },
    { id: 3, name: LL('无光带', 'Lightless Belt'), lv: 56, cols: 10, atk: 0.9, def: 1, k: { hp: 2, atk: 0.95, def: 1 }, c: ['#0b0a1c', '#2c2553', '#b48cf0'], say: LL('灯照出去三步，就被什么东西轻轻收走。', 'The lamplight goes three steps out, and then something gently takes it in.'), coin: 3.6 },
    { id: 4, name: LL('渊心', 'Abyssal Heart'), lv: 70, cols: 11, atk: 0.92, def: 1, k: { hp: 2.1, atk: 1, def: 1 }, c: ['#230d22', '#7a2f4c', '#ffb45e'], say: LL('裂隙在这里心跳。一下，很久，又一下。', "This is where the rift's heart beats. Once. A long time. Once again."), coin: 5 },
  ];
  // what the first crossing of each depth gives, once
  const FIRST = [
    { items: { potion2: 3, capsule2: 3 }, title: '第一道缝', lamp: 'moss' },
    { items: { revive: 3, notes: 2 }, title: '听回声的人', lamp: 'pink' },
    { items: { capsule3: 2, remint: 1 }, title: '踩着倒影走', lamp: 'ice' },
    { items: { battery: 3, notes: 4 }, title: '不借灯的人', lamp: 'violet' },
    { items: { capsule3: 5, remint: 2 }, title: '裂隙归人', lamp: 'ember' },
  ];
  const titleEn = (t) => ['First Crack', 'Echo Listener', 'Reflection Walker', 'Borrows No Lamp', 'Back from the Rift'][FIRST.findIndex((q) => q.title === t)] || 'Asking for Trouble', LAMPS = { gold: [LL('萤黄', 'Firefly Yellow'), '#ffd451'], moss: [LL('苔青', 'Moss Green'), '#8df08a'], pink: [LL('砂粉', 'Sand Pink'), '#ffa9cf'], ice: [LL('镜蓝', 'Mirror Blue'), '#9fe4ff'], violet: [LL('夜紫', 'Night Violet'), '#c9a2ff'], ember: [LL('烬橙', 'Ember Orange'), '#ff9a5a'], white: [LL('无色', 'Colorless'), '#ffffff'] };

  // ================================================================ families and boons
  const FAM = {
    scar: { n: LL('燃痕', 'Scorchmark'), c: '#f0703c', d: LL('让对手带上异常状态，再从那道伤口里取火。', 'Give the foe a status condition, then draw your fire from the wound.'), r: [LL('带有异常状态的对手，更容易被打中要害（会心率 +10%）。', 'Foes with a status condition are easier to hit where it counts (critical rate +10%).'), LL('每回合结束时对手若带有异常状态，你恢复 5% 体力。', 'If the foe has a status condition at the end of a turn, you recover 5% HP.')] },
    shell: { n: LL('壳潮', 'Shelltide'), c: '#4aa8e8', d: LL('攒起裂光壳：先挡，再撞，碎了也要响一声。', 'Save up Riftshell. First it blocks, then it rams, and even breaking makes a noise.'), r: [LL('裂光壳的获得量 +40%，上限提高到体力的 50%。', 'Riftshell gained +40%, and its cap rises to 50% of HP.'), LL('带着裂光壳时被打中，对手失去 6% 体力。', "When you're hit while holding a Riftshell, the foe loses 6% HP.")] },
    relay: { n: LL('换影', 'Shadeswap'), c: '#b48cf0', d: LL('不停地换谁站在前面。退下的歇着，上来的更凶。', 'Keep changing who stands in front. The one who steps back rests; the one who steps up hits harder.'), r: [LL('登场时获得 8% 裂光壳。', 'Gain an 8% Riftshell on entry.'), LL('登场后的第一击伤害再 +25%，会心率 +25%。', 'The first hit after entry deals another +25% damage, with critical rate +25%.')] },
    edge: { n: LL('薄刃', 'Thin Blade'), c: '#ff6f8e', d: LL('体力越薄，刀口越亮。', 'The thinner your HP, the brighter the blade.'), r: [LL('每击倒一只对手，本场伤害 +12%。', 'Each foe you down gives +12% damage for the rest of the battle.'), LL('体力不足一半时，会心率 +25%。', 'Below half HP, critical rate +25%.')] },
    weave: { n: LL('织色', 'Colorweave'), c: '#5fd6b4', d: LL('一种颜色接着另一种颜色，不要连着用同一种。', 'Follow one color with another. Never the same one twice running.'), r: [LL('效果拔群的招式伤害 +20%。', 'Telling hits deal +20% damage.'), LL('每次用和上一招不同属性的招式打中，恢复 5% 体力。', 'Each time you land a move of a different element from your last, recover 5% HP.')] },
    glean: { n: LL('拾光', 'Gleaning'), c: '#f2c832', d: LL('把隙光留在口袋里，口袋会变重，也会变硬。', 'Keep Glints in your pocket. A pocket gets heavier, and it gets harder.'), r: [LL('每场胜利后，站着的伙伴恢复 6% 体力。', 'After each win, partners still standing recover 6% HP.'), LL('你受到的伤害 -12%。', 'You take 12% less damage.')] },
  };
  const FAMS = Object.keys(FAM);
  // ---- small steps shared by the hooks ----
  // '\u0001': show only the floating name · '\u0002': the same, and drop the engine's next message (see `trim`)
  const tick = (x) => x.notice('\u0001');
  const up = (s) => !!(s && s.mon && s.mon.hp > 0 && !s.captured);
  const mem = (b) => b.rm || (b.rm = { els: {}, came: {}, ko: 0, last: null, same: false, carry: 0, fst: null, pass: null });
  const runOf = (b) => b.opts.rift.run;
  const has = (run, id) => run.boons[id] || 0;
  const famCount = (run, f) => Object.keys(run.boons).reduce((n, id) => n + (BY[id].f.includes(f) ? 1 : 0), 0);
  const res = (run, f) => { const n = famCount(run, f); return n >= 4 ? 2 : n >= 2 ? 1 : 0; };
  const mend = (x, k) => { if (!up(x.self) || x.hpFrac() >= 1) return; x.notice('\u0002'); x.heal(k); };
  const shell = (x, k) => { const mx = x.maxHp(), r = res(runOf(x.b), 'shell') > 0, cap = mx * (r ? 0.5 : 0.35), n = Math.floor(Math.min(cap, x.self.shield + mx * k * (r ? 1.4 : 1))); if (up(x.self) && n > x.self.shield) { x.notice('\u0002'); x.shield(n, LL('裂光壳', 'Riftshell')); } };
  // direct damage to the other side; outside an attack (`kill` false) it always leaves 1 HP, because the engine only checks for a faint after moves
  const sap = (x, k, kill, T) => { T = T || x.foe; if (!up(T)) return; const mx = x.b.maxHp(T.mon), n = Math.max(1, Math.floor(mx * k * (T === x.foe && x.b.kind === 'boss' ? 0.5 : 1))), a = kill ? n : Math.min(n, T.mon.hp - 1); if (a > 0) { tick(x); x.hurt(T, a); } };
  const give = (x, s) => { if (up(x.foe) && x.canInflict(x.foe, s)) { tick(x); x.inflict(x.foe, s); return true; } return false; };
  const roll = (p) => Math.random() * 100 < p;
  const fresh = (x) => !x.mem.hit;                                  // nothing landed yet since this one came out
  const changed = (x, M) => { const r = mem(x.b); return !!M.el && ((!!r.last && r.last !== M.el) || (fresh(x) && x.b.turnNo > 1 && has(runOf(x.b), 'z8') > 0)); };
  const hurtFoe = (x) => !!(x.foe.mon && x.foe.mon.status);
  const half = (x) => x.hpFrac() < 0.5;

  // f: families (two for the woven ones, which appear once you hold two of each) · d(a): text · v: numbers at level 1 and 2
  // p: hooks on the player's side · q: hooks on the foe's side (their `x.self` is the foe). Every hook gets the number as last argument via `mk`.
  const pct = (n) => Math.round(n * 100) + '%';
  const BOONS = [
    { id: 's1', f: ['scar'], ch: LL('绒', 'Ti'), n: LL('火绒', 'Tinder'), v: [30, 50], d: (v) => LL(`攻击打中后，有 ${v}% 几率让对手灼伤。`, `Your attacks have a ${v}% chance to burn the foe.`), p: (v) => ({ afterAttack(x) { if (roll(v)) give(x, 'burn'); } }) },
    { id: 's2', f: ['scar'], ch: LL('露', 'Bd'), n: LL('苦露', 'Bitter Dew'), v: [60, 100], d: (v) => LL(`对手登场时，有 ${v}% 几率中毒。`, `Foes have a ${v}% chance to be poisoned on entry.`), q: (v) => ({ enter(x) { if (roll(v) && x.canInflict(x.self, 'poison')) { tick(x); x.inflict(x.self, 'poison'); } } }) },
    { id: 's3', f: ['scar'], ch: LL('趁', 'Wh'), n: LL('趁热', "While It's Hot"), v: [0.25, 0.4], d: (v) => LL(`对手带有异常状态时，你的伤害 +${pct(v)}。`, `Deals +${pct(v)} damage to foes with a status condition.`), p: (v) => ({ outPower: (x, n) => (hurtFoe(x) ? n * (1 + v) : n) }) },
    { id: 's4', f: ['scar'], ch: LL('慢', 'Sb'), n: LL('慢火', 'Slow Burn'), v: [0.05, 0.08], d: (v) => LL(`对手的灼伤和中毒，每回合再多烧 ${pct(v)} 体力。`, `Burn and poison take another ${pct(v)} of the foe's HP each turn.`), p: (v) => ({ endTurn(x) { if (up(x.foe) && /burn|poison/.test(x.foe.mon.status || '')) sap(x, v); } }) },
    { id: 's5', f: ['scar'], ch: LL('传', 'Pm'), n: LL('传痕', 'Passed Mark'), v: [0.08, 0.15], d: (v) => LL(`带着异常倒下的对手，会把异常传给下一只，并让你恢复 ${pct(v)} 体力。`, `When a foe goes down with a status condition, it passes to the next one, and you recover ${pct(v)} HP.`), p: (v) => ({ foeFainted(x) { const r = mem(x.b); if (r.fst) { r.pass = r.fst; mend(x, v); } } }), q: () => ({ enter(x) { const r = mem(x.b), s = r.pass; r.pass = null; if (s && x.canInflict(x.self, s)) { tick(x); x.inflict(x.self, s); } } }) },
    { id: 's6', f: ['scar'], ch: LL('芯', 'Nw'), n: LL('麻芯', 'Numb Wick'), v: [45, 75], d: (v) => LL(`第一次打中每只对手时，有 ${v}% 几率让它麻痹。`, `Your first hit on each foe has a ${v}% chance to paralyze it.`), p: (v) => ({ afterAttack(x) { const r = mem(x.b), u = x.foe.mon.uid; if ((r.first = r.first || {})[u]) return; r.first[u] = 1; if (roll(v)) give(x, 'para'); } }) },
    { id: 's7', f: ['scar'], ch: LL('钝', 'Df'), n: LL('钝火', 'Dull Fire'), v: [0.15, 0.25], d: (v) => LL(`带有异常状态的对手，对你的伤害 -${pct(v)}。`, `Foes with a status condition deal ${pct(v)} less damage to you.`), p: (v) => ({ inDamage: (x, n) => (hurtFoe(x) ? n * (1 - v) : n) }) },

    { id: 'h1', f: ['shell'], ch: LL('薄', 'Ts'), n: LL('薄壳', 'Thin Shell'), v: [0.12, 0.2], d: (v) => LL(`登场时披上 ${pct(v)} 体力的裂光壳。`, `Put on a Riftshell worth ${pct(v)} HP on entry.`), p: (v) => ({ enter: (x) => shell(x, v) }) },
    { id: 'h2', f: ['shell'], ch: LL('息', 'Br'), n: LL('壳息', 'Shell Breath'), v: [0.05, 0.08], d: (v) => LL(`每回合结束时，长出 ${pct(v)} 体力的裂光壳。`, `Grow a Riftshell worth ${pct(v)} HP at the end of each turn.`), p: (v) => ({ endTurn: (x) => shell(x, v) }) },
    { id: 'h3', f: ['shell'], ch: LL('撞', 'Sl'), n: LL('撞壳', 'Shell Slam'), v: [0.3, 0.45], d: (v) => LL(`壳越厚撞得越重：伤害提高（壳量 ÷ 体力 ×1.5），最多 +${pct(v)}。`, `The thicker the shell, the harder it hits: bonus damage of shell ÷ HP ×1.5, up to +${pct(v)}.`), p: (v) => ({ outPower: (x, n) => n * (1 + Math.min(v, x.self.shield / x.maxHp() * 1.5)) }) },
    { id: 'h4', f: ['shell'], ch: LL('响', 'Sh'), n: LL('碎响', 'Shattersound'), v: [0.12, 0.18], d: (v) => LL(`裂光壳被打碎时，对手失去 ${pct(v)} 体力。`, `When your Riftshell shatters, the foe loses ${pct(v)} HP.`), p: (v) => ({ damaged(x) { if (x.mem.had > 0 && !x.self.shield) { x.mem.had = 0; sap(x, v, true); } } }) },
    { id: 'h5', f: ['shell'], ch: LL('泉', 'Ws'), n: LL('温泉', 'Warm Spring'), v: [0.05, 0.08], d: (v) => LL(`每回合结束时恢复 ${pct(v)} 体力；体力是满的，就变成裂光壳。`, `Recover ${pct(v)} HP at the end of each turn. At full HP, it becomes Riftshell instead.`), p: (v) => ({ endTurn(x) { if (x.hpFrac() < 1) mend(x, v); else shell(x, v); } }) },
    { id: 'h6', f: ['shell'], ch: LL('亮', 'Bs'), n: LL('亮壳', 'Bright Shell'), v: [0.1, 0.18], d: (v) => LL(`有裂光壳时：受到的伤害 -${pct(v)}，不会陷入异常，能力不会被降低。`, `While you have a Riftshell: take ${pct(v)} less damage, can't be given a status condition, and your stats can't be lowered.`), p: (v) => ({ inDamage: (x, n) => (x.self.shield > 0 ? n * (1 - v) : n), blockStatus: (x) => x.self.shield > 0, blockDrop: (x) => x.self.shield > 0 }) },

    { id: 'r1', f: ['relay'], ch: LL('棒', 'Bp'), n: LL('接棒', 'Baton Pass-On'), v: [0.35, 0.55], d: (v) => LL(`每次登场后的第一击，伤害 +${pct(v)}。`, `The first hit after each entry deals +${pct(v)} damage.`), p: (v) => ({ outPower: (x, n) => (fresh(x) ? n * (1 + v) : n) }) },
    { id: 'r2', f: ['relay'], ch: LL('让', 'Sa'), n: LL('让位', 'Step Aside'), v: [0.1, 0.16], d: (v) => LL(`主动换下的伙伴，恢复 ${pct(v)} 体力。`, `A partner you switch out recovers ${pct(v)} HP.`), p: (v) => ({ enter(x) { const m = mem(x.b).left; if (m && m.hp > 0) { m.hp = Math.min(x.b.maxHp(m), m.hp + Math.ceil(x.b.maxHp(m) * v)); tick(x); } } }) },
    { id: 'r3', f: ['relay'], ch: LL('错', 'Si'), n: LL('错身', 'Sidestep'), v: [0.5, 0.7], d: (v) => LL(`主动换上的那一回合，受到的伤害 -${pct(v)}。`, `On the turn you switch in, take ${pct(v)} less damage.`), p: (v) => ({ inDamage: (x, n) => (x.mem.in === x.b.turnNo ? n * (1 - v) : n) }) },
    { id: 'r4', f: ['relay'], ch: LL('留', 'Ls'), n: LL('留影', 'Left Shadow'), v: [0.09, 0.14], d: (v) => LL(`登场时，旧影子撞上对手：它失去 ${pct(v)} 体力。`, `On entry, an old shadow runs into the foe: it loses ${pct(v)} HP.`), p: (v) => ({ enter: (x) => sap(x, v) }) },
    { id: 'r5', f: ['relay'], ch: LL('轮', 'Or'), n: LL('轮值', 'On Rotation'), v: [0.09, 0.14], d: (v) => LL(`本场每有一位伙伴上过场，伤害 +${pct(v)}。`, `+${pct(v)} damage for each partner who has been on the field this battle.`), p: (v) => ({ outPower: (x, n) => n * (1 + v * Object.keys(mem(x.b).came).length) }) },
    { id: 'r6', f: ['relay'], ch: LL('掸', 'Do'), n: LL('掸尘', 'Dust Off'), v: [1, 2], d: (v) => LL(`登场时掸掉自己的异常状态，速度提高 ${v} 级。`, `On entry, dust off any status condition and raise Speed by ${v} stage${v > 1 ? 's' : ''}.`), p: (v) => ({ enter(x) { if (x.mon.status) x.cure(); x.notice('\u0002'); x.stage(x.self, 'spe', v); } }) },

    { id: 'e1', f: ['edge'], ch: LL('锋', 'We'), n: LL('开锋', 'Whetted Edge'), v: [0.12, 0.2], d: (v) => LL(`会心率 +${pct(v)}。`, `Critical rate +${pct(v)}.`), p: (v) => ({ critRate: (x, n) => n + v }) },
    { id: 'e2', f: ['edge'], ch: LL('冰', 'Ic'), n: LL('薄冰', 'Thin Ice'), v: [0.3, 0.45], d: (v) => LL(`体力不足一半时，伤害 +${pct(v)}。`, `Below half HP, deal +${pct(v)} damage.`), p: (v) => ({ outPower: (x, n) => (half(x) ? n * (1 + v) : n) }) },
    { id: 'e3', f: ['edge'], ch: LL('刺', 'Bb'), n: LL('倒刺', 'Backbarb'), v: [0.22, 0.35], d: (v) => LL(`伤害 +${pct(v)}，但每次打中都会失去 4% 体力（不会因此倒下）。`, `Deal +${pct(v)} damage, but lose 4% HP with every hit you land (this can't down you).`), p: (v) => ({ outPower: (x, n) => n * (1 + v), afterAttack: (x) => { const n = Math.min(x.mon.hp - 1, Math.floor(x.maxHp() * 0.04)); if (n > 0) x.hurt(x.self, n); } }) },
    { id: 'e4', f: ['edge'], ch: LL('残', 'Rl'), n: LL('残光', 'Remnant Light'), v: [0, 0.2], d: (v) => LL(`每只伙伴每场一次：本该倒下的一击，留下 1 点体力${v ? '，回合结束时恢复 20%' : ''}。`, `Once per partner per battle, a blow that should have downed it leaves 1 HP instead${v ? ', then recover 20% at the end of the turn' : ''}.`), p: (v) => ({ tell: LL('还亮着！', 'Still lit!'), endure(x, dmg) { const r = mem(x.b), k = 'e4' + x.mon.uid; if (dmg < x.mon.hp || r[k] || x.mon.hp <= 1) return dmg; r[k] = 1; return x.mon.hp - 1; }, endTurn(x) { const r = mem(x.b), k = 'e4' + x.mon.uid; if (v && r[k] === 1) { r[k] = 2; mend(x, v); } } }) },
    { id: 'e5', f: ['edge'], ch: LL('饮', 'Dr'), n: LL('饮光', 'Drink Light'), v: [0.12, 0.2], d: (v) => LL(`恢复打出伤害的 ${pct(v)}。`, `Recover ${pct(v)} of the damage you deal.`), p: (v) => ({ afterAttack(x, h) { if (h.total > 0) mend(x, Math.min(0.5, h.total * v / x.maxHp())); } }) },
    { id: 'e6', f: ['edge'], ch: LL('收', 'Fi'), n: LL('收尾', 'Finisher'), v: [0.3, 0.5], d: (v) => LL(`对手体力不足 40% 时，伤害 +${pct(v)}。`, `Deal +${pct(v)} damage to foes below 40% HP.`), p: (v) => ({ outPower: (x, n) => (up(x.foe) && x.foe.mon.hp < x.b.maxHp(x.foe.mon) * 0.4 ? n * (1 + v) : n) }) },
    { id: 'e7', f: ['edge'], ch: LL('抢', 'Fm'), n: LL('抢先', 'First Move'), v: [0, 0.18], d: (v) => LL(`体力不足一半时，总是先出手${v ? '，受到的伤害 -18%' : ''}。`, `Below half HP, always move first${v ? ' and take 18% less damage' : ''}.`), p: (v) => ({ priority: (x, n) => (half(x) ? n + 1 : n), inDamage: (x, n) => (half(x) ? n * (1 - v) : n) }) },

    { id: 'w1', f: ['weave'], ch: LL('换', 'Cc'), n: LL('换色', 'Change Colors'), v: [0.3, 0.45], d: (v) => LL(`招式的属性和上一招不同，伤害 +${pct(v)}。`, `Deal +${pct(v)} damage when a move's element differs from your last one.`), p: (v) => ({ outPower: (x, n, M) => (changed(x, M) ? n * (1 + v) : n) }) },
    { id: 'w2', f: ['weave'], ch: LL('叠', 'Lc'), n: LL('叠色', 'Layer Colors'), v: [0.12, 0.18], d: (v) => LL(`本场每用过一种属性，伤害 +${pct(v)}。`, `+${pct(v)} damage for each element you've used this battle.`), p: (v) => ({ outPower: (x, n) => n * (1 + v * Object.keys(mem(x.b).els).length) }) },
    { id: 'w3', f: ['weave'], ch: LL('借', 'Bc'), n: LL('借色', 'Borrow Colors'), v: [0.3, 0.45], d: (v) => LL(`用不属于自己的属性攻击，伤害 +${pct(v)}。`, `Deal +${pct(v)} damage with elements that aren't your own.`), p: (v) => ({ outPower: (x, n, M) => (M.el && !G.Battle.elsOf(x.mon).includes(M.el) ? n * (1 + v) : n) }) },
    { id: 'w4', f: ['weave'], ch: LL('棱', 'Fa'), n: LL('棱面', 'Facet'), v: [0.12, 0.18], d: (v) => LL(`打出效果拔群时，获得 ${pct(v)} 体力的裂光壳。`, `Landing a telling hit gives you a Riftshell worth ${pct(v)} HP.`), p: (v) => ({ afterAttack(x, h) { if (h.mult > 1) shell(x, v); } }) },
    { id: 'w5', f: ['weave'], ch: LL('墨', 'In'), n: LL('蓄墨', 'Stored Ink'), v: [0.65, 1], d: (v) => LL(`用过变化招式之后，下一次攻击伤害 +${pct(v)}。`, `After you use a Support move, your next attack deals +${pct(v)} damage.`), p: (v) => ({ outPower: (x, n) => (mem(x.b).ink ? n * (1 + v) : n) }) },
    { id: 'w6', f: ['weave'], ch: LL('褪', 'Fl'), n: LL('褪光', 'Faded Light'), v: [1.5, 1.9], d: (v) => LL(`效果不理想的招式，伤害 ×${v}。`, `Glancing hits deal ×${v} damage.`), p: (v) => ({ outPower: (x, n, M) => (M.el && x.foe.mon && G.typeMult(M.el, G.Battle.elsOf(x.foe.mon)) < 1 ? n * v : n) }) },
    { id: 'w7', f: ['weave'], ch: LL('虹', 'Ra'), n: LL('虹桥', 'Rainbow Arch'), v: [0.2, 0.3], d: (v) => LL(`每凑满三种不同属性的攻击，架起一道虹：对手失去 ${pct(v)} 体力。`, `Every three attacks of different elements raise a rainbow: the foe loses ${pct(v)} HP.`), p: (v) => ({ afterAttack(x, h) { const r = mem(x.b); r.rain = r.rain || {}; if (h.M.el) r.rain[h.M.el] = 1; if (Object.keys(r.rain).length >= 3) { r.rain = {}; sap(x, v, true); } } }) },

    { id: 'g1', f: ['glean'], ch: LL('油', 'Lo'), n: LL('灯油', 'Lamp Oil'), v: [0.4, 0.7], d: (v) => LL(`战斗得到的隙光 +${pct(v)}。`, `Battles give +${pct(v)} Glints.`) },
    { id: 'g2', f: ['glean'], ch: LL('袋', 'Hp'), n: LL('沉袋', 'Heavy Pocket'), v: [0.25, 0.4], d: (v) => LL(`口袋里每有 8 点隙光，伤害 +1%，最多 +${pct(v)}。`, `+1% damage for every 8 Glints in your pocket, up to +${pct(v)}.`), p: (v) => ({ outPower: (x, n) => n * (1 + Math.min(v, Math.floor(runOf(x.b).light / 8) / 100)) }) },
    { id: 'g3', f: ['glean'], ch: LL('灶', 'St'), n: LL('旅灶', 'Travel Stove'), v: [0.07, 0.11], d: (v) => LL(`每走一步，站着的伙伴恢复 ${pct(v)} 体力。`, `With every step, partners still standing recover ${pct(v)} HP.`) },
    { id: 'g4', f: ['glean'], ch: LL('客', 'Rc'), n: LL('熟客', 'Regular Customer'), v: [0.3, 0.45], d: (v) => LL(`行商的货便宜 ${pct(v)}。`, `The Peddler's goods cost ${pct(v)} less.`) },
    { id: 'g5', f: ['glean'], ch: LL('眼', '2L'), n: LL('多看一眼', 'Second Look'), v: [1, 2], d: (v) => LL(`挑选裂光时多一枚可选${v > 1 ? '，而且其中一枚已经磨亮' : ''}。`, `One more Riftlight to choose from${v > 1 ? ', and one of them is already polished' : ''}.`) },
    { id: 'g6', f: ['glean'], ch: LL('息', '%'), n: LL('利息', 'Interest'), v: [0.12, 0.2], d: (v) => LL(`每走一步，口袋里的隙光长出 ${pct(v)}（最多 ${v > 0.15 ? 35 : 20}）。`, `With every step, the Glints in your pocket grow by ${pct(v)} (up to ${v > 0.15 ? 35 : 20}).`) },
    { id: 'g7', f: ['glean'], ch: LL('备', 'Sp'), n: LL('备灯', 'Spare Lamp'), v: [40, 70], d: (v) => LL(`立刻得到 ${v} 点隙光和一枚唤醒晶片。`, `Get ${v} Glints and a Wake Chip right away.`), now: (run, v) => { run.light += v; addKit(run, 'revive', 1); } },

    { id: 'z1', f: ['scar', 'shell'], ch: LL('暖', 'Wa'), n: LL('暖壳', 'Warm Shell'), v: [50, 80], d: (v) => LL(`隔着裂光壳打你的对手，有 ${v}% 几率灼伤。`, `Foes that hit you through a Riftshell have a ${v}% chance to be burned.`), q: (v) => ({ afterAttack(x) { if (x.foe.mem.had > 0 && roll(v) && x.canInflict(x.self, 'burn')) { tick(x); x.inflict(x.self, 'burn'); } } }) },
    { id: 'z2', f: ['shell', 'relay'], ch: LL('遗', 'Be'), n: LL('遗壳', 'Shell Bequest'), v: [0.7, 1], d: (v) => LL(`主动换人时，裂光壳的 ${pct(v)} 留给下一位。`, `When you switch, ${pct(v)} of your Riftshell is left to the next partner.`), p: (v) => ({ enter(x) { const c = mem(x.b).carry; mem(x.b).carry = 0; const n = Math.floor(Math.min(x.maxHp() * 0.6, x.self.shield + c * v)); if (n > x.self.shield) { x.notice('\u0002'); x.shield(n, LL('裂光壳', 'Riftshell')); } } }) },
    { id: 'z3', f: ['relay', 'edge'], ch: LL('擦', 'Bu'), n: LL('擦肩', 'Brush Past'), v: [0.4, 0.7], d: (v) => LL(`登场后的第一击，会心率 +${pct(v)}。`, `The first hit after entry has +${pct(v)} critical rate.`), p: (v) => ({ critRate: (x, n) => (fresh(x) ? n + v : n) }) },
    { id: 'z4', f: ['weave', 'scar'], ch: LL('染', 'Db'), n: LL('染刃', 'Dyed Blade'), v: [35, 60], d: (v) => LL(`换了属性的攻击，有 ${v}% 几率附上灼伤、中毒或麻痹。`, `Attacks that change element have a ${v}% chance to add burn, poison or paralysis.`), p: (v) => ({ afterAttack(x, h) { if (changed(x, h.M) && roll(v)) give(x, G.pick(['burn', 'poison', 'para'])); } }) },
    { id: 'z5', f: ['edge', 'glean'], ch: LL('押', 'Lw'), n: LL('押灯', 'Lamp Wager'), v: [6, 10], d: (v) => LL(`每击倒一只对手，得到 ${v} 点隙光，恢复 ${v + 4}% 体力。`, `Each foe you down gives ${v} Glints and recovers ${v + 4}% HP.`), p: (v) => ({ foeFainted(x) { runOf(x.b).light += v; mend(x, (v + 4) / 100); } }) },
    { id: 'z6', f: ['weave', 'glean'], ch: LL('拼', 'Pa'), n: LL('拼彩', 'Patchwork'), v: [0.05, 0.08], d: (v) => LL(`队伍里每有一种属性，伤害 +${pct(v)}。`, `+${pct(v)} damage for each element on your team.`), p: (v) => ({ outPower: (x, n) => n * (1 + v * new Set(runOf(x.b).team.flatMap((m) => G.SPECIES[m.sp].el)).size) }) },
    { id: 'z7', f: ['scar', 'edge'], ch: LL('冷', 'Ce'), n: LL('冷锋', 'Cold Edge'), v: [0.25, 0.4], d: (v) => LL(`对带有异常状态的对手，会心率 +${pct(v)}。`, `Critical rate +${pct(v)} against foes with a status condition.`), p: (v) => ({ critRate: (x, n) => (hurtFoe(x) ? n + v : n) }) },
    { id: 'z8', f: ['relay', 'weave'], ch: LL('影', 'Ds'), n: LL('染影', 'Dyed Shadow'), v: [0.2, 0.35], d: (v) => LL(`登场后的第一击算作换了属性，并且伤害 +${pct(v)}。`, `The first hit after entry counts as a change of element and deals +${pct(v)} damage.`), p: (v) => ({ outPower: (x, n) => (fresh(x) && x.b.turnNo > 1 ? n * (1 + v) : n) }) },
  ];
  const BY = {}; BOONS.forEach((b) => { BY[b.id] = b; });
  const val = (id, l) => BY[id].v[l > 1 ? 1 : 0], text = (id, l) => BY[id].d(val(id, l));

  // family resonance (2 / 4 of a family) and the book-keeping every boon relies on; `core` runs last
  const RES = {
    scar: (n) => ({ critRate: (x, v) => (hurtFoe(x) ? v + 0.1 : v), endTurn(x) { if (n > 1 && hurtFoe(x)) mend(x, 0.05); } }),
    shell: (n) => ({ damaged(x) { if (n > 1 && x.mem.struck) sap(x, 0.06, true); x.mem.struck = 0; } }),
    relay: (n) => ({ enter: (x) => shell(x, 0.08), outPower: (x, v) => (n > 1 && fresh(x) ? v * 1.25 : v), critRate: (x, v) => (n > 1 && fresh(x) ? v + 0.25 : v) }),
    edge: (n) => ({ outPower: (x, v) => v * (1 + 0.12 * mem(x.b).ko), critRate: (x, v) => (n > 1 && half(x) ? v + 0.25 : v) }),
    weave: (n) => ({ outPower: (x, v, M) => (M.el && x.foe.mon && G.typeMult(M.el, G.Battle.elsOf(x.foe.mon)) > 1 ? v * 1.2 : v), afterAttack(x, h) { if (n > 1 && changed(x, h.M)) mend(x, 0.05); } }),
    glean: (n) => ({ inDamage: (x, v) => (n > 1 ? v * 0.88 : v) }),
  };
  const CORE = {
    p: { enter(x) { const r = mem(x.b); x.mem.in = x.b.turnNo; r.came[x.mon.uid] = 1; r.left = null; },
      afterAttack(x, h) { const r = mem(x.b); r.same = !!h.M.el && r.last === h.M.el; if (h.M.el) { r.last = h.M.el; r.els[h.M.el] = 1; } x.mem.hit = 1; r.ink = 0; r.fst = x.foe.mon.status || null; },
      foeFainted(x) { mem(x.b).ko++; }, endTurn(x) { mem(x.b).fst = up(x.foe) ? x.foe.mon.status : null; } },
    // the shield is read before a hit so that breaking it can be noticed after it
    f: { critRate(x, v) { if (x.foe.shield > 0) x.foe.mem.had = x.foe.shield; return v; }, afterAttack(x) { if (x.foe.mem.had > 0) x.foe.mem.struck = 1; } },
  };

  // ================================================================ elite traits, omens, keepers (hooks on the foe's side)
  const TRAITS = {
    thick: { n: LL('厚皮', 'Thick Hide'), d: LL('受到的伤害 -20%', 'Takes 20% less damage'), f: { inDamage: (x, v) => v * 0.8 } },
    hasty: { n: LL('急性', 'Impatient'), d: LL('登场时速度提高 2 级', 'Speed rises 2 stages on entry'), f: { enter(x) { x.notice('\u0002'); x.stage(x.self, 'spe', 2); } } },
    thorn: { n: LL('带刺', 'Thorny'), d: LL('把受到伤害的 12% 还给你', 'Returns 12% of the damage it takes'), f: { hitBy(x, h) { if (up(h.A)) { tick(x); x.hurt(h.A, Math.max(1, Math.min(h.A.mon.hp - 1, Math.floor(h.total * 0.12)))); } } } },
    mend: { n: LL('自愈', 'Self-Mending'), d: LL('每回合恢复 6% 体力', 'Recovers 6% HP each turn'), f: { endTurn(x) { mend(x, 0.06); } } },
    keen: { n: LL('尖牙', 'Sharp Fangs'), d: LL('造成的伤害 +18%', 'Deals 18% more damage'), f: { outPower: (x, v) => v * 1.18 } },
    glass: { n: LL('结晶', 'Crystallized'), d: LL('登场时有一层 22% 体力的护盾', 'Enters with a shield worth 22% HP'), f: { enter(x) { x.notice('\u0002'); x.shield(Math.floor(x.maxHp() * 0.22), LL('结晶', 'Crystal Coat')); } } },
  };
  const third = (n) => n % 3 === 0;
  const KEEPERS = [
    { sp: 'rift_k0', name: LL('叩门石', 'The Knocking Stone'), el: ['rock'], rule: LL('叩三下', 'Three Knocks'), d: LL('每第三个回合是重叩，伤害 ×1.7。前一回合会退后半步。', 'Every third turn is a heavy knock that deals ×1.7 damage. The turn before, it draws back half a step.'), tip: LL('重叩那回合换人、开壳，或抢先削弱它。', 'On the heavy turn, switch, raise a shell, or weaken it first.'),
      f: { outPower: (x, v) => (third(x.b.turnNo) ? v * 1.7 : v), endTurn(x) { if (third(x.b.turnNo + 1)) x.notice(LL('石门向后退了半步。下一回合是重叩！', 'The stone door draws back half a step. Next turn, the heavy knock!')); }, state: (x) => (third(x.b.turnNo + 1) ? LL('重叩', 'Heavy') : '') } },
    { sp: 'rift_k1', name: LL('学舌匣', 'The Mimic Casket'), el: ['chime'], rule: LL('学舌', 'Mimicry'), d: LL('连着用同一种属性打它，第二下起只剩 55% 伤害。', 'Hit it with the same element twice running, and from the second hit on it takes only 55% damage.'), tip: LL('交替使用不同属性的招式。', 'Alternate moves of different elements.'),
      f: { inDamage: (x, v, M) => (M.el && mem(x.b).last === M.el ? v * 0.55 : v), hitBy(x) { if (mem(x.b).same) x.notice(LL('匣子把这一招原样学了回来，几乎不疼。', 'The casket learned that move word for word. It hardly felt a thing.')); } } },
    { sp: 'rift_k2', name: LL('倒影池', 'The Reflecting Pool'), el: ['tide', 'star'], rule: LL('两面镜', 'Two Mirrors'), d: LL('单数回合映出物理招式，双数回合映出特殊招式：映出的那种伤害 -45%。', 'It mirrors Physical moves on odd turns and Spirit moves on even ones: the mirrored kind deals 45% less damage.'), tip: LL('看清是哪一面，再决定出什么招。', 'See which side is showing before you choose your move.'),
      f: { inDamage: (x, v, M) => ((x.b.turnNo % 2 === 1) === (M.cat === 'phys') ? v * 0.55 : v), endTurn(x) { x.notice((x.b.turnNo + 1) % 2 ? LL('水面翻成了物理镜。', 'The water turns over: a Physical mirror.') : LL('水面翻成了特殊镜。', 'The water turns over: a Spirit mirror.')); }, state: (x) => ((x.b.turnNo + 1) % 2 ? LL('物理镜', 'Physical mirror') : LL('特殊镜', 'Spirit mirror')) } },
    { sp: 'rift_k3', name: LL('熄灯人', 'The Lampsnuffer'), el: ['shade'], rule: LL('熄灯', 'Lights Out'), d: LL('同一只星灵连续站满三回合后，每回合失去 9% 体力（不会因此倒下）。', "A Lumen that stays out for three full turns in a row then loses 9% HP every turn (this can't down it)."), tip: LL('轮流上场，别让一盏灯烧太久。', "Take turns out front. Don't let one lamp burn too long."),
      f: { endTurn(x) { const T = x.foe; if (up(T) && x.b.turnNo - (T.mem.in || 0) >= 3) { if (!T.mem.dark) { T.mem.dark = 1; x.notice(LL('它朝你的灯伸出了手。换一位伙伴吧。', 'It reaches out a hand toward your lamp. Time to switch partners.')); } sap(x, 0.18, false); } } } },
    { sp: 'rift_k4', name: LL('裂隙之心', 'Heart of the Rift'), el: ['star', 'shade'], rule: LL('三重心跳', 'Three Heartbeats'), d: LL('体力跌破三分之二和三分之一时各心跳一次：长出 14% 的护盾，特攻提高 1 级。', 'Its heart beats once when HP falls below two thirds, and again below one third: it grows a 14% shield and raises Spirit by 1 stage.'), tip: LL('把最重的一击留到护盾长出来之后。', 'Save your heaviest blow until the shield has grown.'),
      f: { damaged(x) { const r = mem(x.b), n = x.hpFrac() < 1 / 3 ? 2 : x.hpFrac() < 2 / 3 ? 1 : 0; if (n > (r.beat || 0)) { r.beat = n; x.notice(n > 1 ? LL('咚。最后一层壳裂开了。', 'Thud. The last layer of shell cracks open.') : LL('咚。整条裂隙跟着跳了一下。', 'Thud. The whole rift jumps along with it.')); x.shield(Math.floor(x.maxHp() * 0.14), LL('心壳', 'Heartshell')); x.stage(x.self, 'spa', 1); } }, state: (x) => LL(`第 ${(mem(x.b).beat || 0) + 1} 拍`, `Beat ${(mem(x.b).beat || 0) + 1}`) } },
  ];
  // the keepers are not creatures of the codex: their species entries are hidden from every list (not enumerable) but found by id
  function addKeepers() {
    const base = [
      { hp: 95, atk: 105, def: 100, spa: 60, spd: 85, spe: 45 }, { hp: 95, atk: 70, def: 85, spa: 105, spd: 95, spe: 70 }, { hp: 105, atk: 80, def: 90, spa: 105, spd: 100, spe: 60 },
      { hp: 100, atk: 110, def: 85, spa: 95, spd: 85, spe: 85 }, { hp: 110, atk: 95, def: 95, spa: 115, spd: 95, spe: 75 }];
    const learn = [
      [[1, 'rock_pebble'], [1, 'rock_shard'], [1, 'c_slam'], [1, 'rock_sandblast']], [[1, 'chime_membrane'], [1, 'plain_echo'], [1, 'chime_tuneup'], [1, 'chime_strike']], [[1, 'tide_wave'], [1, 'star_pulse'], [1, 'tide_fin'], [1, 'frost_lantern']],
      [[1, 'shade_ringdark'], [1, 'shade_behind'], [1, 'shade_pilfer'], [1, 'venom_barb']], [[1, 'star_nebula'], [1, 'shade_ringdark'], [1, 'star_meteor'], [1, 'flame_lava']]];
    KEEPERS.forEach((k, i) => { if (!G.SPECIES[k.sp]) Object.defineProperty(G.SPECIES, k.sp, { enumerable: false, configurable: true, value: { id: k.sp, name: k.name, el: k.el, base: base[i], learn: learn[i], evo: null, rate: 3, expY: 1, desc: k.d, look: { scale: 1.25 }, rift: 1 } }); });
  }

  // ================================================================ run modifiers
  const MODS = [
    { id: 'fog', n: LL('厚雾', 'Thick Fog'), d: LL('对手受到的伤害 -12%', 'Foes take 12% less damage'), k: 0.2 }, { id: 'rush', n: LL('急流', 'Rapids'), d: LL('对手造成的伤害 +15%', 'Foes deal 15% more damage'), k: 0.3 },
    { id: 'cold', n: LL('冷灶', 'Cold Stove'), d: LL('歇脚处只恢复一半', 'Rest stops recover only half'), k: 0.2 }, { id: 'lost', n: LL('迷途', 'Lost Way'), d: LL('只看得清下一步的岔路', 'Only the next fork can be seen'), k: 0.1 },
    { id: 'bare', n: LL('空囊', 'Empty Pack'), d: LL('不带补给出发，行商涨价一半', 'No starting supplies; the Peddler charges half again as much'), k: 0.3 }, { id: 'pair', n: LL('双影', 'Double Shade'), d: LL('精锐多带一只，守门者带一名随从', 'Elites bring one more; the Gatekeeper brings an attendant'), k: 0.25 },
    { id: 'dim', n: LL('褪色', 'Fading'), d: LL('挑选裂光时少一枚可选', 'One fewer Riftlight to choose from'), k: 0.1 },
  ];
  const MB = {}; MODS.forEach((m) => { MB[m.id] = m; });
  const mod = (run, id) => run.mods.includes(id), mul = (run) => 1 + run.mods.reduce((s, id) => s + MB[id].k, 0);

  // ================================================================ creatures: light copies
  const prevOf = (sp) => Object.keys(G.SPECIES).find((k) => G.SPECIES[k].evo && G.SPECIES[k].evo.to === sp);
  // the shape a creature has at level `lv`: grown up or young again
  function shapeAt(sp, lv) {
    for (let i = 0; i < 4; i++) { const p = prevOf(sp); if (p && G.SPECIES[p].evo.lv > lv) sp = p; else break; }
    for (let i = 0; i < 4; i++) { const e = G.SPECIES[sp].evo; if (e && lv >= e.lv && G.SPECIES[e.to]) sp = e.to; else break; }
    return sp;
  }
  const total = (sp) => Object.values(G.SPECIES[sp].base).reduce((a, b) => a + b, 0);
  // own colours, and the trace of a second parent (js/x_hatch.js); a copy keeps the uid of its original, a finished run its mark
  const look = (m) => ({ lum: !!m.lum, mark: m.mark || (G.markOf ? G.markOf(m.uid) : null) });
  function copyOf(mon, lv) {
    const sp = shapeAt(mon.sp, lv), cap = 60 + lv, std = G.movesAt(sp, lv);
    let ids = mon.lv > lv ? mon.moves.map((m) => m.id).filter((id) => G.MOVES[id] && G.MOVES[id].pow <= cap) : [];
    for (const id of std.slice().reverse()) if (ids.length < 4 && !ids.includes(id)) ids.push(id);
    if (!ids.some((id) => G.MOVES[id].pow > 0)) ids = std;
    const m = { uid: mon.uid, sp, lv, exp: G.expFor(lv), iv: mon.iv || 0, nat: mon.nat, ev: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, status: null, nick: mon.nick || '', moves: ids.slice(0, 4).map((id) => ({ id, pp: G.MOVES[id].pp })) };
    if (mon.lum) m.lum = 1; if (mon.ab) m.ab = mon.ab;
    if (total(sp) > 560) m.atkMul = m.defMul = 0.85; // guardians and legends hold back a little
    m.hp = G.statsOf(m).hp; return m;
  }
  // pilots with fewer than three creatures may borrow old copies kept on the ship
  const LOAN = [['moss_1a', 9101], ['bolt_2a', 9102], ['frost_1a', 9103], ['rock_2a', 9104], ['shade_1a', 9105]];
  const loaner = (i) => ({ uid: LOAN[i][1], sp: LOAN[i][0], lv: 1, iv: 15, nat: 'n0', nick: '', moves: [], loan: 1 });
  function roster() { const own = (G.S.team || []).concat(G.S.box || []).filter((m) => G.SPECIES[m.sp]); return own.length >= 3 ? own : own.concat(LOAN.map((_, i) => loaner(i)).filter((m) => G.SPECIES[m.sp])); }

  // ================================================================ map
  const KINDS = {
    fight: { n: LL('游影', 'Stray Shade'), d: LL('野生映像。赢了挑一枚裂光。', 'A wild Reflection. Win to choose a Riftlight.') }, elite: { n: LL('精锐', 'Elite'), d: LL('带着特质的强敌。赢了挑一枚磨亮的裂光。', 'A strong foe with a Quirk. Win to choose a polished Riftlight.') }, event: { n: LL('异象', 'Oddity'), d: LL('说不清会发生什么。', 'Hard to say what will happen.') },
    rest: { n: LL('歇脚处', 'Rest Stop'), d: LL('恢复体力，或磨亮一枚裂光。', 'Recover HP, or polish a Riftlight.') }, shop: { n: LL('行商', 'Peddler'), d: LL('用隙光换东西。', 'Trade Glints for things.') }, chest: { n: LL('沉光匣', 'Sunken Light Casket'), d: LL('一匣旧光，不用打架。', 'A casket of old light. No fighting required.') }, fog: { n: LL('未明', 'Unknown'), d: LL('走近了才看得清是什么。', "You'll only see what it is up close.") }, keeper: { n: LL('守门者', 'Gatekeeper'), d: LL('这一层的尽头。', 'The end of this layer.') },
  };
  const WILD = ['moss', 'tide', 'flame', 'bolt', 'rock', 'gale', 'star', 'frost', 'brawl', 'shade', 'gear', 'venom', 'chime'];
  const els = () => WILD.filter((e) => G.SPECIES[e + '_1a']);
  // map[c] = [{ k, el, y, to: [index in next column], trait? }]; edges are a monotone staircase, so threads never cross
  function genMap(seed, d) {
    const r = rng(hash(seed, 'map', d)), D = DEPTHS[d], map = [];
    for (let c = 0; c < D.cols; c++) {
      const n = c === 0 ? 3 : c === D.cols - 1 ? 2 : r.int(2, 4) + (c % 3 === 1 && r() < 0.3 ? 1 : 0), col = [];
      for (let i = 0; i < Math.min(4, n); i++) col.push({ k: 'fight', el: null, y: (i + 0.5) / Math.min(4, n) + (r() - 0.5) * 0.16 / Math.max(1, n - 1), to: [] });
      map.push(col);
    }
    map.push([{ k: 'keeper', el: KEEPERS[d].el[0], y: 0.5, to: [] }]);
    for (let c = 0; c < D.cols; c++) {
      const a = map[c].length, b = map[c + 1].length; let i = 0, j = 0; map[c][0].to.push(0);
      while (i < a - 1 || j < b - 1) {
        const both = i < a - 1 && j < b - 1, q = r();
        if (both && q < 0.55) { i++; j++; } else if (j < b - 1 && (i === a - 1 || q < 0.78)) j++; else i++;
        map[c][i].to.push(j);
      }
    }
    const parents = (c, i) => map[c - 1].filter((p) => p.to.includes(i));
    const W = { fight: 42, elite: 13, event: 18, rest: 7, shop: 9, chest: 5, fog: 7 };
    for (let c = 1; c < D.cols; c++) map[c].forEach((nd, i) => {
      if (c === D.cols - 1) { nd.k = i ? 'shop' : 'rest'; return; }
      const near = parents(c, i).map((p) => p.k), list = Object.keys(W).filter((k) => k === 'fight' || k === 'event' || (!near.includes(k) && !(k === 'elite' && c < 2) && !(k === 'rest' && (c < 2 || c === D.cols - 2)) && !(k === 'shop' && c < 2)));
      nd.k = r.weighted(list, (k) => W[k]);
    });
    // every map holds at least one elite, one trader or treasure, and one event half way
    const mid = () => { const c = r.int(2, D.cols - 2); return r.pick(map[c]); };
    for (const need of [['elite'], ['event', 'fog'], ['shop', 'chest'], ['rest']]) if (!map.slice(1, -2).flat().some((nd) => need.includes(nd.k))) { for (let t = 0; t < 20; t++) { const nd = mid(); if (nd.k === 'fight') { nd.k = need[0]; break; } } }
    map.forEach((col) => { const e = r.shuffle(els()); col.forEach((nd, i) => { if (nd.k === 'fight' || nd.k === 'elite') nd.el = e[i]; if (nd.k === 'elite') nd.trait = r.pick(Object.keys(TRAITS)); if (nd.k === 'fog') nd.real = r.weighted(['event', 'fight', 'chest', 'shop'], (k) => ({ event: 4, fight: 3, chest: 2, shop: 2 })[k]); if (nd.real === 'fight') nd.el = r.pick(els()); }); });
    return map;
  }
  const kindOf = (nd) => nd.real || nd.k;
  function foesAt(run, c, i, extra) {
    const D = DEPTHS[run.d], nd = run.map[c][i], r = rng(hash(run.seed, 'foe', c, i)), k = kindOf(nd), t = c / D.cols, out = [];
    const mk = (sp, lv, a, f) => { const u = G.S.uid, m = G.makeMon(shapeAt(sp, lv), Math.max(3, lv)); G.S.uid = u; m.iv = 10; m.nat = 'n0'; m.atkMul = a; m.defMul = f; m.hp = G.statsOf(m).hp; m.uid = 8000000 + run.seed % 10000 * 100 + c * 10 + out.length; return m; };
    if (k === 'keeper') {
      const K = D.k; if (mod(run, 'pair')) out.push(mk(r.pick(els()) + '_2a', D.lv - 1, D.atk, D.def * 0.9));
      const b = mk(KEEPERS[run.d].sp, D.lv + 2, K.atk, K.def); b.sp = KEEPERS[run.d].sp; b.moves = G.SPECIES[b.sp].learn.map(([, id]) => ({ id, pp: 30 })); b.hp = G.statsOf(b).hp; out.push(b); return out;
    }
    const el = extra && extra.el || nd.el || r.pick(els()), elite = k === 'elite' || (extra && extra.elite);
    const line = () => `${el}_${r.pick(['1a', '1a', '2a'])}`, lv = D.lv - 3 + Math.round(t * 4);
    const n = elite ? 1 + (run.d >= 2 && t > 0.5 ? 1 : 0) + (mod(run, 'pair') ? 1 : 0) : run.d === 0 ? (t > 0.4 ? 2 : 1) : t < 0.25 ? 1 : 2;
    const soft = n > 1 ? 0.86 : 1; // two foes in a row wear a team down, so each hits a little softer
    for (let j = 0; j < n; j++) out.push(mk(j === n - 1 && elite && G.SPECIES[el + '_3a'] ? el + '_3a' : line(), lv + (elite ? 1 : 0), D.atk * soft * (0.92 + 0.12 * t) * (elite ? 1.08 : 1), D.def * soft * (elite ? 1.15 : 1)));
    if (extra && extra.mirror) { out.length = 0; run.team.slice(0, 2).forEach((m) => { const e = mk(m.sp, D.lv - 1, D.atk * 0.8, D.def * 0.75); e.moves = m.moves.map((v) => ({ id: v.id, pp: G.MOVES[v.id].pp })); e.sp = m.sp; e.hp = G.statsOf(e).hp; out.push(e); }); }
    return out;
  }

  // ================================================================ state
  const EMPTY = { v: 1, best: {}, clears: {}, runs: 0, board: [], seen: {}, titles: [], title: '', lamps: ['gold'], lamp: 'gold', bottle: 0, n: { ko: 0, elite: 0, bent: 0, res: 0, mods: 0, keeper: 0 }, run: null };
  function st() {
    let s = G.S.rift; if (!s || typeof s !== 'object' || Array.isArray(s)) s = G.S.rift = clone(EMPTY);
    for (const k in EMPTY) if (s[k] === undefined || (EMPTY[k] !== null && (s[k] === null || typeof s[k] !== typeof EMPTY[k] || Array.isArray(s[k]) !== Array.isArray(EMPTY[k])))) s[k] = clone(EMPTY[k]);
    for (const k in EMPTY.n) if (!(s.n[k] >= 0)) s.n[k] = 0;
    if (!LAMPS[s.lamp]) s.lamp = 'gold';
    const r = s.run; // a run that names something unknown (older version, removed creature) is let go instead of breaking the screen
    if (r && !(DEPTHS[r.d] && Array.isArray(r.map) && Array.isArray(r.team) && r.team.length && r.team.every((m) => m && G.SPECIES[m.sp] && m.moves.every((v) => G.MOVES[v.id])) && Object.keys(r.boons || {}).every((id) => BY[id]) && (r.mods || []).every((id) => MB[id]))) s.run = null;
    return s;
  }
  const peek = () => (G.S && G.S.rift) || EMPTY;
  const cleared = (d) => (peek().clears || {})[d] || 0;
  const open4 = (d) => d === 0 || cleared(d - 1) > 0;
  const kitFor = (d) => [{ potion: 3, revive: 1 }, { potion2: 2, revive: 1 }, { potion2: 3, revive: 1 }, { potion2: 3, revive: 1, cure: 1 }, { potion2: 4, revive: 1, cure: 1 }][d];
  const addKit = (run, id, n) => { run.bag[id] = (run.bag[id] || 0) + n; if (run.bag[id] <= 0) delete run.bag[id]; };

  function newRun(d, mons, mods, seed) {
    const s = st(), D = DEPTHS[d], run = { v: 1, d, seed: seed || (Math.floor(Math.random() * 2 ** 31) || 1), mods: (mods || []).slice(), team: mons.slice(0, 3).map((m) => copyOf(m, D.lv)), bag: {}, light: 20, boons: {}, order: [], map: null, at: null, path: [], pend: null, purse: 0, omen: null, st: { fights: 0, elite: 0, ko: 0, bent: 0, steps: 0 }, k: 0 };
    if (!mod(run, 'bare')) run.bag = clone(kitFor(d));
    run.map = genMap(run.seed, d);
    if (s.bottle > 0) { run.light += s.bottle; run.gift = s.bottle; s.bottle = 0; }
    s.runs++; s.run = run; run.pend = { k: 'boon', why: 'start', offer: offer(run, 'start') };
    return run;
  }
  // ---- boon offers ----
  const canHave = (run, b) => !run.boons[b.id] && (b.f.length < 2 || b.f.every((f) => famCount(run, f) >= 2));
  function offer(run, why) {
    const r = rng(hash(run.seed, 'offer', run.k++, why)), n = 3 + (has(run, 'g5') ? 1 : 0) - (mod(run, 'dim') ? 1 : 0), out = [];
    const pool = BOONS.filter((b) => canHave(run, b) && (why !== 'start' || !/^(s5|w6|g[1456])$/.test(b.id))).map((b) => ({ id: b.id, l: 1, w: b.f.length > 1 ? 2.6 : 1 + 0.55 * Math.min(4, famCount(run, b.f[0])) }))
      .concat(Object.keys(run.boons).filter((id) => run.boons[id] === 1).map((id) => ({ id, l: 2, w: 0.45 })));
    while (out.length < n && pool.length) { const p = r.weighted(pool, (x) => x.w), fam = BY[p.id].f[0]; pool.splice(pool.indexOf(p), 1); if (out.filter((o) => BY[o.id].f[0] === fam).length >= 2) continue; out.push({ id: p.id, l: p.l }); }
    if (why === 'elite' || why === 'mirror') out.forEach((o) => { o.l = 2; }); else if (has(run, 'g5') > 1 && out[0]) out[0].l = 2;
    return out;
  }
  function take(run, id, l) {
    const s = st(), had = FAMS.map((f) => res(run, f)); if (!run.boons[id]) run.order.push(id);
    run.boons[id] = Math.max(run.boons[id] || 0, l || 1); s.seen[id] = 1; if (BY[id].now) BY[id].now(run, val(id, run.boons[id]));
    const lit = FAMS.filter((f, i) => res(run, f) > had[i]); lit.forEach((f) => { if (res(run, f) > 1) s.n.res = Math.max(s.n.res, FAMS.filter((g) => res(run, g) > 1).length); });
    return lit;
  }
  const drop = (run, id) => { delete run.boons[id]; run.order = run.order.filter((x) => x !== id); };
  const polishable = (run) => run.order.filter((id) => run.boons[id] === 1);

  // ---- team ----
  const mx = (m) => G.statsOf(m).hp;
  const healTeam = (run, k, wake) => run.team.forEach((m) => { if (m.hp > 0) m.hp = Math.min(mx(m), m.hp + Math.ceil(mx(m) * k)); else if (wake) { m.hp = Math.max(1, Math.floor(mx(m) * wake)); m.status = null; } });
  const hurtTeam = (run, k) => run.team.forEach((m) => { if (m.hp > 0) m.hp = Math.max(1, m.hp - Math.floor(mx(m) * k)); });
  const ppTeam = (run, k) => run.team.forEach((m) => m.moves.forEach((v) => { const p = G.MOVES[v.id].pp; v.pp = Math.min(p, v.pp + Math.ceil(p * k)); }));

  // ---- walking ----
  const nodeAt = (run, at) => run.map[at[0]][at[1]];
  const col = (run) => (run.at ? run.at[0] + 1 : 0);
  // { i, cost }: which nodes of the next column can be entered; a node without a thread costs 隙光 to reach
  const THREAD = 15;
  function choices(run) {
    if (run.pend || col(run) >= run.map.length) return [];
    const on = run.at ? nodeAt(run, run.at).to : run.map[0].map((_, i) => i);
    return run.map[col(run)].map((_, i) => ({ i, cost: on.includes(i) ? 0 : THREAD })).filter((q) => !q.cost || run.light >= THREAD);
  }
  function step(run, i) {
    const q = choices(run).find((x) => x.i === i); if (!q) return null;
    if (q.cost) { run.light -= q.cost; run.st.bent++; st().n.bent++; if (run.at) nodeAt(run, run.at).to.push(i); }
    run.at = [col(run), i]; run.path.push(run.at.slice()); run.st.steps++;
    if (has(run, 'g3')) healTeam(run, val('g3', run.boons.g3));
    if (has(run, 'g6')) run.light += Math.min(run.boons.g6 > 1 ? 35 : 20, Math.floor(run.light * val('g6', run.boons.g6)));
    const nd = nodeAt(run, run.at), k = kindOf(nd), r = rng(hash(run.seed, 'node', run.at));
    if (k === 'fight' || k === 'elite' || k === 'keeper') run.pend = { k: 'battle', how: k };
    else if (k === 'event') { const used = run.ev || (run.ev = []), l = EVENTS.filter((e) => !used.includes(e.id) && (!e.need || e.need(run))); const e = r.pick(l.length ? l : EVENTS.filter((x) => !x.need)); used.push(e.id); run.pend = { k: 'event', id: e.id }; }
    else if (k === 'shop') run.pend = { k: 'shop', stock: stock(run, r) };
    else if (k === 'rest') run.pend = { k: 'rest' };
    else { const id = r.pick(['potion2', 'revive', 'battery', 'potion2', 'cure']), n = 26 + r.int(0, 12) + run.d * 3; run.pend = { k: 'chest', light: n, item: id, offer: offer(run, 'chest') }; }
    return q;
  }
  // ---- traders ----
  const PRICE = { potion: 8, potion2: 14, potion3: 26, revive: 24, cure: 8, battery: 12 };
  const cost = (run, n) => Math.max(1, Math.round(n * (mod(run, 'bare') ? 1.5 : 1) * (1 - (has(run, 'g4') ? val('g4', run.boons.g4) : 0))));
  function stock(run, r) {
    const l = offer(run, 'shop').slice(0, 3).map((o, i) => ({ t: 'boon', id: o.id, l: i === 0 ? 2 : o.l, p: i === 0 || o.l > 1 ? 52 : 34 })), heal = run.d === 0 ? 'potion' : run.d < 3 ? 'potion2' : 'potion3';
    l.push({ t: 'item', id: heal, p: PRICE[heal] }, { t: 'item', id: 'revive', p: PRICE.revive }, { t: 'item', id: r.pick(['cure', 'battery', heal]), p: 10 }, { t: 'heal', p: 22 }, { t: 'polish', p: 30 });
    return l;
  }
  function buy(run, i, pick) {
    const o = run.pend && run.pend.k === 'shop' && run.pend.stock[i], p = o && cost(run, o.p); if (!o || o.sold || run.light < p) return false;
    if (o.t === 'polish') { if (!polishable(run).includes(pick)) return false; take(run, pick, 2); } else if (o.t === 'boon') take(run, o.id, o.l); else if (o.t === 'item') addKit(run, o.id, 1); else healTeam(run, 0.3);
    run.light -= p; o.sold = 1; return true;
  }
  function rest(run, how, pick) {
    if (how === 'sleep') { healTeam(run, mod(run, 'cold') ? 0.2 : 0.4, mod(run, 'cold') ? 0.2 : 0.4); run.team.forEach((m) => { m.status = null; }); ppTeam(run, 0.5); }
    else if (how === 'polish') { if (!polishable(run).includes(pick)) return false; take(run, pick, 2); } else run.light += 22;
    run.pend = null; return true;
  }
  // items of the run's own kit used on the map
  function useKit(run, id, m) {
    const it = G.ITEMS[id]; if (!run.bag[id] || !it) return false;
    if (it.kind === 'heal' && m.hp > 0 && m.hp < mx(m)) m.hp = Math.min(mx(m), m.hp + it.heal); else if (it.kind === 'cure' && m.status && m.hp > 0) m.status = null; else if (it.kind === 'revive' && m.hp <= 0) { m.hp = Math.floor(mx(m) / 2); m.status = null; }
    else if (it.kind === 'pp' && m.moves.some((v) => v.pp < G.MOVES[v.id].pp)) m.moves.forEach((v) => { v.pp = G.MOVES[v.id].pp; }); else return false;
    addKit(run, id, -1); return true;
  }

  // ================================================================ strange sights
  // each option: t (label), h (what you know beforehand), go(run, r) → text of what happened; it may set run.pend itself
  const lose1 = (run, r) => { const l = run.order; if (!l.length) return ''; const id = r.pick(l); drop(run, id); return BY[id].n; };
  const gain1 = (run, r, f, l) => { const p = BOONS.filter((b) => b.f.length === 1 && b.f[0] === f && !run.boons[b.id]); if (!p.length) { run.light += 25; return LL('隙光 +25', '25 Glints'); } const b = r.pick(p); take(run, b.id, l || 1); return LL(`裂光「${b.n}」`, `the Riftlight "${b.n}"`); };
  const polish1 = (run, r) => { const l = polishable(run); if (!l.length) { run.light += 25; return LL('没有可磨的裂光，换成了 25 点隙光', 'There was nothing to polish, so you got 25 Glints instead'); } const id = r.pick(l); take(run, id, 2); return LL(`「${BY[id].n}」磨亮了`, `"${BY[id].n}" is now polished`); };
  const EVENTS = [
    { id: 'glass', n: LL('倒流的沙漏', 'The Backward Hourglass'), d: LL('一只沙漏横在路中央。沙子从下面往上落，每落一粒，你就觉得自己年轻了一点点。', 'An hourglass lies across the road. Its sand falls from the bottom to the top, and with every grain you feel just a little younger.'), o: [
      { t: LL('把它扶正', 'Set it upright'), h: LL('全队恢复 30% 体力，失去至多 20 隙光', 'The team recovers 30% HP; lose up to 20 Glints'), go: (run) => { healTeam(run, 0.3, 0.15); run.light = Math.max(0, run.light - 20); return LL('沙子哗地落回去，走过的路好像都不算累了。口袋轻了一些。', 'The sand comes down with a rush, and the road behind you no longer seems tiring at all. Your pocket is a little lighter.'); } },
      { t: LL('看着它流完', 'Watch it run out'), h: LL('得到 32 隙光，全队失去 12% 体力', 'Get 32 Glints; the team loses 12% HP'), go: (run) => { run.light += 32; hurtTeam(run, 0.12); return LL('最后一粒沙升上去的时候，亮了很久。你们都有点腿麻。', "The last grain rose, and shone for a long while. Everyone's legs have gone a bit numb."); } }] },
    { id: 'shadow', n: LL('借火的影子', 'The Shadow Who Borrows Fire'), d: LL('一个没有主人的影子拦住你，伸出手，掌心朝上。它想借一盏灯。', 'A shadow with no owner stops you and holds out a hand, palm up. It would like to borrow a lamp.'), need: (run) => run.order.length > 1, o: [
      { t: LL('借给它', 'Lend it one'), h: LL('失去随机一枚裂光，换来一枚磨亮的（三选一）', 'Lose a random Riftlight; choose one of three polished ones in return'), go: (run, r) => { const n = lose1(run, r); run.pend = { k: 'boon', why: 'elite', offer: offer(run, 'elite') }; return LL(`「${n}」在它手里灭了。它翻了翻自己的口袋，把里面的都倒给你看。`, `"${n}" goes out in its hand. It goes through its pockets and turns everything out for you to see.`); } },
      { t: LL('摇摇头', 'Shake your head'), h: LL('得到 10 隙光', 'Get 10 Glints'), go: (run) => { run.light += 10; return LL('它鞠了一躬，把帽子里的零钱留下了。', 'It bows, and leaves you the change from its hat.'); } }] },
    { id: 'jaw', n: LL('会咬人的箱子', 'The Biting Chest'), d: LL('箱子盖一张一合，像在嚼什么。缝里漏出来的光很亮。', 'The lid opens and shuts as if it were chewing. The light leaking from the crack is very bright.'), o: [
      { t: LL('伸手去拿', 'Reach in'), h: LL('六成机会：45 隙光和一瓶凝胶；四成机会：一场精锐战', '60%: 45 Glints and a Mending Gel. 40%: an elite battle'), go: (run, r) => { if (r() < 0.6) { run.light += 45; addKit(run, 'potion2', 1); return LL('它打了个嗝，把东西全吐了出来。', 'It hiccups, and everything comes up.'); } run.pend = { k: 'battle', how: 'elite', extra: { elite: 1, el: r.pick(els()), trait: 'keen' } }; return LL('箱子合上了，然后站了起来。', 'The chest closes. Then it stands up.'); } },
      { t: LL('在盖子上放一块石头', 'Put a stone on the lid'), h: LL('得到 8 隙光', 'Get 8 Glints'), go: (run) => { run.light += 8; return LL('它嚼得很认真，没空理你。你捡走了掉在外面的一点。', "It's chewing too intently to bother with you. You pick up the bits that fell outside."); } }] },
    { id: 'camp', n: LL('没有主人的营火', 'A Campfire with No Owner'), d: LL('火还烧着，旁边摆着三只杯子。没有脚印来，也没有脚印走。', 'The fire is still burning, with three cups set beside it. No footprints lead in, and none lead out.'), o: [
      { t: LL('坐一会儿', 'Sit for a while'), h: LL('全队恢复 22% 体力', 'The team recovers 22% HP'), go: (run) => { healTeam(run, 0.22); return LL('火不问你从哪里来。', "The fire doesn't ask where you came from."); } },
      { t: LL('添一把光', 'Add some light'), h: LL('花费 20 隙光：全队恢复 40%，倒下的伙伴醒来', 'Spend 20 Glints: the team recovers 40% HP and downed partners wake'), cost: 20, go: (run) => { healTeam(run, 0.4, 0.4); return LL('火苗蹿高了，第四只杯子从暗处滚了出来。', 'The flames leap up, and a fourth cup comes rolling out of the dark.'); } },
      { t: LL('把火带走', 'Take the fire along'), h: LL('得到一枚燃痕裂光，全队失去 8% 体力', 'Get a Scorchmark Riftlight; the team loses 8% HP'), go: (run, r) => { hurtTeam(run, 0.08); const got = gain1(run, r, 'scar'); return LL(`有点烫手。得到了${got}。`, `A bit hot to hold. You got ${got}.`); } }] },
    { id: 'sign', n: LL('说反话的路牌', 'The Contrary Signpost'), d: LL('路牌上写着：「左边什么都没有。右边非常安全。」墨迹还没干，看起来写的人很得意。', 'The sign reads: "Nothing at all to the left. Perfectly safe to the right." The ink is still wet, and whoever wrote it looks to have been very pleased.'), o: [
      { t: LL('走左边', 'Go left'), h: LL('它说那里什么都没有', "It says there's nothing there"), go: (run, r) => (r() < 0.65 ? (() => { const t = polish1(run, r); return LL(`左边果然有东西。${t}。`, `There was something on the left after all. ${t}.`); })() : (hurtTeam(run, 0.1), LL('左边真的什么都没有，除了一个坑。全队失去 10% 体力。', 'There really is nothing on the left, except a hole. The team loses 10% HP.'))) },
      { t: LL('走右边', 'Go right'), h: LL('它说那里非常安全', "It says it's perfectly safe"), go: (run, r) => (r() < 0.65 ? (hurtTeam(run, 0.12), run.light += 34, LL('右边一点也不安全，不过跑的时候捡到了 34 点隙光。', "The right isn't safe in the least, but you picked up 34 Glints while running.")) : (healTeam(run, 0.25), LL('右边居然真的很安全。路牌看起来很失望。全队恢复 25% 体力。', 'The right really is perfectly safe. The signpost looks let down. The team recovers 25% HP.'))) }] },
    { id: 'lost', n: LL('掉队的小家伙', 'The Little Straggler'), d: LL('一团很小的光缩在石头后面。它说自己没有哭，只是眼睛在漏。', "A very small ball of light is huddled behind a stone. It says it isn't crying. Its eyes are just leaking."), o: [
      { t: LL('带它走一段', 'Take it with you'), h: LL('下一场战斗对手伤害 +15%，赢了得到 45 隙光', 'Foes deal +15% damage in the next battle; win to get 45 Glints'), go: (run) => { run.omen = { n: '护送', foe: 0.15, light: 45 }; return LL('它抓住了你的衣角。前面的影子们也看见了它。', 'It takes hold of your sleeve. The shadows up ahead have seen it, too.'); } },
      { t: LL('给它指路', 'Show it the way'), h: LL('全队恢复 10% 体力', 'The team recovers 10% HP'), go: (run) => { healTeam(run, 0.1); return LL('它走出三步，又跑回来抱了每个人一下。', 'It goes three steps, then runs back to hug everyone once.'); } }] },
    { id: 'pool', n: LL('三色水洼', 'Three Colored Puddles'), d: LL('三个水洼挨在一起，一个红，一个蓝，一个绿。水面上映着的都不是你。', 'Three puddles side by side, one red, one blue, one green. None of them reflects you.'), o: [
      { t: LL('碰红的', 'Touch the red'), h: LL('得到一枚薄刃裂光，全队失去 15% 体力', 'Get a Thin Blade Riftlight; the team loses 15% HP'), go: (run, r) => { hurtTeam(run, 0.15); const got = gain1(run, r, 'edge'); return LL(`水很凉，像刀背。得到了${got}。`, `The water is cold, like the back of a knife. You got ${got}.`); } },
      { t: LL('碰蓝的', 'Touch the blue'), h: LL('花费 12 隙光，得到一枚壳潮裂光', 'Spend 12 Glints; get a Shelltide Riftlight'), cost: 12, go: (run, r) => { const got = gain1(run, r, 'shell'); return LL(`水漫过手背就硬了。得到了${got}。`, `The water hardens as it closes over your hand. You got ${got}.`); } },
      { t: LL('碰绿的', 'Touch the green'), h: LL('得到一枚织色裂光，一位伙伴会中毒', 'Get a Colorweave Riftlight; one partner is poisoned'), go: (run, r) => { const m = r.pick(run.team.filter((q) => q.hp > 0)); if (!m.status) m.status = 'poison'; const got = gain1(run, r, 'weave'); return LL(`颜色顺着指尖爬上来。得到了${got}，${G.monName(m)} 中毒了。`, `The color climbs up from your fingertips. You got ${got}, and ${G.monName(m)} was poisoned.`); } }] },
    { id: 'scale', n: LL('安静的秤', 'The Quiet Scale'), d: LL('一架秤等在那里。左边空着，右边放着一小块磨石。它不说话，只是稍微歪了歪。', "A scale stands waiting. The left side is empty; on the right is a small whetstone. It doesn't speak, only tilts a little."), need: (run) => polishable(run).length > 0, o: [
      { t: LL('放上力气', 'Give strength'), h: LL('全队失去 18% 体力，磨亮一枚随机裂光', 'The team loses 18% HP; polish a random Riftlight'), go: (run, r) => { hurtTeam(run, 0.18); const got = polish1(run, r); return LL(`秤平了。${got}。`, `The scale levels. ${got}.`); } },
      { t: LL('放上隙光', 'Give Glints'), h: LL('花费 26 隙光，磨亮一枚随机裂光', 'Spend 26 Glints; polish a random Riftlight'), cost: 26, go: (run, r) => { const got = polish1(run, r); return LL(`秤平了。${got}。`, `The scale levels. ${got}.`); } },
      { t: LL('什么也不放', 'Give nothing'), h: LL('离开', 'Leave'), go: () => LL('秤又歪了回去，好像叹了口气。', 'The scale tips back again, as if with a sigh.') }] },
    { id: 'self', n: LL('走在前面的你们', 'You, Up Ahead'), d: LL('前面有三个熟悉的背影。脚步、步子大小，连拌嘴的样子都一样。其中一个回过头来。', 'Three familiar backs are walking ahead. The footsteps, the length of the stride, even the way they bicker is the same. One of them looks around.'), o: [
      { t: LL('比一场', 'Try them out'), h: LL('和自己队伍的倒影打一场，赢了挑一枚磨亮的裂光', "Fight your own team's mirror image; win to choose a polished Riftlight"), go: (run) => { run.pend = { k: 'battle', how: 'mirror', extra: { mirror: 1 } }; return LL('它们也摆好了架势，慢了你半拍。', 'They take their stance as well, half a beat after you.'); } },
      { t: LL('挥手告别', 'Wave goodbye'), h: LL('全队恢复 12% 体力', 'The team recovers 12% HP'), go: (run) => { healTeam(run, 0.12); return LL('它们也挥了挥手，这次比你快了半拍。', "They wave back, and this time they're half a beat ahead of you."); } }] },
    { id: 'toll', n: LL('打盹的收费员', 'The Dozing Toll Keeper'), d: LL('一张小桌，一个铃，一个睡着的影子。牌子上写：过路请付光。', 'A small table, a bell, and a shadow, asleep. The sign says: Toll road. Please pay in light.'), o: [
      { t: LL('按铃付钱', 'Ring and pay'), h: LL('花费 15 隙光，得到一枚拾光裂光', 'Spend 15 Glints; get a Gleaning Riftlight'), cost: 15, go: (run, r) => { const got = gain1(run, r, 'glean'); return LL(`它惊醒过来，郑重地撕给你一张票。得到了${got}。`, `It wakes with a start and solemnly tears off a ticket for you. You got ${got}.`); } },
      { t: LL('踮着脚过去', 'Tiptoe past'), h: LL('六成机会得到 24 隙光；四成机会全队失去 16% 体力', '60%: get 24 Glints. 40%: the team loses 16% HP'), go: (run, r) => (r() < 0.6 ? (run.light += 24, LL('你顺手带走了找零盒里的 24 点隙光。它翻了个身。', 'You help yourself to 24 Glints from the change box. It turns over in its sleep.')) : (hurtTeam(run, 0.16), LL('你碰倒了铃。它起床气很重。', 'You knock over the bell. It does not wake up in a good mood.'))) }] },
    { id: 'bottle', n: LL('漂来的瓶子', 'A Bottle Adrift'), d: LL('一只瓶子浮在半空，慢慢转。里面塞着一张纸条，字迹有点像你的。', "A bottle floats in midair, slowly turning. There's a note inside, in a hand that looks a little like yours."), o: [
      { t: LL('打开它', 'Open it'), h: LL('得到 20 隙光和一份补给', 'Get 20 Glints and one supply item'), go: (run, r) => { run.light += 20; const id = r.pick(['revive', 'potion2', 'battery']); addKit(run, id, 1); return LL(`纸条上写着：「用得上。」还有一份${G.ITEMS[id].name}。`, `The note says, "You'll need this." With it is one ${G.ITEMS[id].name}.`); } },
      { t: LL('塞些光进去，再放走', 'Add light, let it go'), h: LL('花费 25 隙光，下一次巡航开始时多得 50', 'Spend 25 Glints; start your next cruise with 50 more'), cost: 25, go: () => { st().bottle = Math.min(150, st().bottle + 50); return LL('瓶子晃了晃，朝你来的方向漂走了。也许是更早，也许是更晚。', 'The bottle rocks and drifts off the way you came. To somewhere earlier, perhaps. Or later.'); } }] },
    { id: 'hall', n: LL('碎掉的镜廊', 'The Broken Mirror Hall'), d: LL('满地碎镜，每一片里都有一点不同的光。踩上去的时候，它们会小声报出自己的名字。', 'The floor is all broken mirrors, each holding a slightly different light. When you step on them, they whisper their own names.'), need: (run) => polishable(run).length > 1, o: [
      { t: LL('拼起两片', 'Join two pieces'), h: LL('随机一枚裂光消失，另两枚磨亮', 'One random Riftlight vanishes; two others are polished'), go: (run, r) => { const n = lose1(run, r), a = polish1(run, r), b = polish1(run, r); return LL(`「${n}」碎进了别的光里。${a}，${b}。`, `"${n}" shatters into the other lights. ${a}. ${b}.`); } },
      { t: LL('捡一片走', 'Take a piece'), h: LL('从换影裂光里得到一枚', 'Get one Shadeswap Riftlight'), go: (run, r) => { const got = gain1(run, r, 'relay'); return LL(`碎片贴着掌心，慢慢变成了你的样子。得到了${got}。`, `The shard lies against your palm and slowly takes your shape. You got ${got}.`); } }] },
  ];
  const EV = {}; EVENTS.forEach((e) => { EV[e.id] = e; });
  function choose(run, i) {
    const e = EV[run.pend.id], o = e.o[i]; if (!o || (o.cost && run.light < o.cost)) return null;
    run.pend = null; if (o.cost) run.light -= o.cost;
    return o.go(run, rng(hash(run.seed, 'ev', run.at, i)));
  }

  // ================================================================ fights
  const BOSSES = (b) => b.opts.rift && b.opts.rift.how === 'keeper';
  function sourcesFor(side, b) {
    const R = b.opts.rift; if (!R) return [];
    const run = R.run, r = mem(b);
    if (!r.src) {
      const S = (id, n, fx, kind) => ({ kind: kind || 'rift', id: 'rift_' + id, def: { name: n }, fx: Object.assign({ quiet: true }, fx) });
      r.src = { p: [], f: [] };
      run.order.forEach((id) => { const B = BY[id], v = val(id, run.boons[id]); if (B.p) { const fx = B.p(v); r.src.p.push(S(id, B.n, fx.tell ? Object.assign({ quiet: false }, fx) : fx)); } if (B.q) r.src.f.push(S(id, B.n, B.q(v))); });
      FAMS.forEach((f) => { const n = res(run, f); if (n) r.src.p.push(S('res_' + f, FAM[f].n + LL('共鸣', ' Resonance'), RES[f](n))); });
      r.src.p.push(S('core', '', CORE.p)); r.src.f.push(S('core', '', CORE.f));
      if (R.trait) r.src.f.push(S('trait', TRAITS[R.trait].n, TRAITS[R.trait].f));
      const k = (mod(run, 'rush') ? 1.15 : 1) * (1 + (run.omen && run.omen.foe || 0)); if (k !== 1) r.src.f.push(S('rush', LL('急流', 'Rapids'), { outPower: (x, v) => v * k }));
      if (mod(run, 'fog')) r.src.f.push(S('fog', LL('厚雾', 'Thick Fog'), { inDamage: (x, v) => v * 0.88 }));
      if (R.how === 'keeper') r.key = S('keeper', KEEPERS[run.d].rule, KEEPERS[run.d].f, 'rule');
    }
    if (side.key === 'p') return r.src.p;
    return r.key && side.mon && side.mon.sp === KEEPERS[run.d].sp ? r.src.f.concat(r.key) : r.src.f;
  }
  (G.battleExt = G.battleExt || []).push(sourcesFor);
  // copies earn no experience and no coins, and boon triggers are shown as a floating name instead of a sentence
  const DROP = LL(/点经验值|分到了|领悟了一些经验|吸来了更多星币|^获得了 \d+ 星币|^裂光壳(挡下|碎)/, /earned \d+ EXP( each, too\.|!)$|learned a little extra from that|pulled in extra Star Coins|^You received \d+ Star Coins!|^Riftshell (absorbed|and shattered)/);
  function trim(ev, b) {
    const out = []; let skip = 0;
    for (const e of ev) {
      if (/^(exp|lv|learn|evolve|coins)$/.test(e.t)) continue;
      if (e.t === 'msg') {
        if (/\u0001$/.test(e.text)) continue; if (/\u0002$/.test(e.text)) { skip = 1; continue; }
        if (skip) { skip = 0; continue; } if (DROP.test(e.text)) continue;
        if (BOSSES(b)) { if (LL(/^成功击败了星球首领/, /^The Planet Boss is defeated/).test(e.text)) e.text = LL(`${KEEPERS[runOf(b).d].name}散成一地碎光，门开了。`, `${KEEPERS[runOf(b).d].name} breaks into a scatter of light, and the door stands open.`); e.text = e.text.replace(LL(/首领(?!机制)/g, /\bBoss (?!Rule,)/g), ''); }
      }
      out.push(e);
    }
    return out;
  }
  function guard(b) {
    const quiet = (f) => { const c = G.S.coins, g = G.gainExp; G.gainExp = () => []; try { return f(); } finally { G.gainExp = g; G.S.coins = c; KEEPERS.forEach((k) => { if (G.S.seen) delete G.S.seen[k.sp]; }); } };
    const run = runOf(b), r = mem(b), start = b.start, turn = b.turn, sw = b.chooseSwitch;
    // remember what each side looked like before the hit lands: shields for 碎响 / 暖壳 / 壳潮, the one who leaves for 让位 / 遗壳
    const before = () => { const m = b.p.mem; if (m) m.had = m.struck = 0; r.fst = b.f.mon && b.f.mon.status; };
    b.start = () => trim(quiet(start), b);
    b.turn = (a) => {
      const n = b.turnNo, M = a && a.t === 'move' && b.p.mon && b.p.mon.moves[a.i] && G.MOVES[b.p.mon.moves[a.i].id]; before();
      r.left = a && a.t === 'switch' ? b.p.mon : null; r.carry = a && a.t === 'switch' ? b.p.shield : 0;
      const ev = quiet(() => turn(a)); if (b.turnNo > n && M && !M.pow) r.ink = 1;
      return trim(ev, b);
    };
    b.chooseSwitch = (i) => { r.left = null; r.carry = 0; return trim(quiet(() => sw(i)), b); };
    b.rift = run; return b;
  }
  const create = G.Battle.create;
  G.Battle.create = function (opts) { const b = create.apply(this, arguments); return opts && opts.rift ? guard(b) : b; };

  function battleOpts(run) {
    const p = run.pend, nd = nodeAt(run, run.at), how = p.how, K = how === 'keeper';
    const foes = foesAt(run, run.at[0], run.at[1], p.extra);
    return { kind: K ? 'boss' : 'rift', foes, name: K ? KEEPERS[run.d].name : how === 'elite' ? LL('精锐游影', 'Elite Shade') : LL('游影', 'Stray Shade'), bossHp: K ? DEPTHS[run.d].k.hp : undefined, noPendant: true, canCatch: false, canRun: false,
      backdrop: { theme: 'rift', variant: run.d, seed: 1 }, rift: { run, how, trait: how === 'elite' ? (p.extra && p.extra.trait) || nd.trait : null } };
  }
  // what a won fight brings; returns a short record for the screen
  function won(run, ko) {
    const how = run.pend.how, D = DEPTHS[run.d], s = st(), r = rng(hash(run.seed, 'win', run.at));
    run.st.fights++; run.st.ko += ko || 1; s.n.ko += ko || 1; if (how === 'elite') { run.st.elite++; s.n.elite++; }
    let light = how === 'elite' ? 24 : how === 'mirror' ? 18 : how === 'keeper' ? 0 : 11 + r.int(0, 4); if (has(run, 'g1')) light = Math.round(light * (1 + val('g1', run.boons.g1)));
    if (run.omen) { light += run.omen.light; run.omen = null; }
    const coins = Math.round((how === 'keeper' ? 190 : how === 'elite' ? 60 : 22) * D.coin * mul(run));
    run.light += light; run.purse += coins;
    healTeam(run, 0.1 + (res(run, 'glean') ? 0.06 : 0)); ppTeam(run, 0.35);
    if (how === 'keeper') { run.pend = { k: 'end', win: 1 }; run.over = 1; } else run.pend = { k: 'boon', why: how, offer: offer(run, how), light, coins };
    return { light, coins };
  }
  const SKIP = 12;
  const skipBoon = (run) => { run.light += SKIP; run.pend = null; };
  const score = (run, win) => Math.round((run.st.steps * 10 + run.st.fights * 8 + run.st.elite * 20 + run.order.length * 4 + (win ? 120 : 0)) * (1 + run.d * 0.6) * mul(run));
  // ends the run: win (keeper beaten), leave (walked out: 80 %), otherwise lost (60 %)
  function finish(run, how) {
    const s = st(), win = how === 'win', keep = win ? 1 : how === 'leave' ? 0.8 : 0.6, coins = Math.round(run.purse * keep), sc = score(run, win), first = win && !cleared(run.d);
    const out = { how, d: run.d, coins, lost: run.purse - coins, score: sc, record: sc > (s.best[run.d] || 0), gifts: [], team: run.team.map((m) => ({ sp: m.sp, lum: m.lum, nick: m.nick, mark: look(m).mark })), boons: run.order.map((id) => [id, run.boons[id]]), mods: run.mods.slice(), st: clone(run.st), at: run.at ? run.at[0] + 1 : 0, cols: run.map.length };
    G.S.coins += coins; s.best[run.d] = Math.max(s.best[run.d] || 0, sc);
    if (win) { s.clears[run.d] = cleared(run.d) + 1; s.n.keeper++; s.n.mods = Math.max(s.n.mods, run.mods.length); }
    if (first) { const g = FIRST[run.d]; for (const id in g.items) { G.addItem(id, g.items[id]); out.gifts.push(`${G.ITEMS[id].name} ×${g.items[id]}`); } s.titles.push(g.title); if (!s.title) s.title = g.title; s.lamps.push(g.lamp); out.gifts.push(LL(`称号「${g.title}」`, `Title: ${titleEn(g.title)}`), LL(`灯色「${LAMPS[g.lamp][0]}」`, `Lamp color: ${LAMPS[g.lamp][0]}`)); if (DEPTHS[run.d + 1]) out.next = run.d + 1; }
    if (win && run.mods.length >= 4 && !s.lamps.includes('white')) { s.lamps.push('white'); s.titles.push('自找麻烦'); out.gifts.push(LL('称号「自找麻烦」', 'Title: Asking for Trouble'), LL('灯色「无色」', 'Lamp color: Colorless')); }
    s.board.push({ d: run.d, s: sc, w: win ? 1 : 0, c: out.at, n: out.cols, t: out.team, b: out.boons, m: out.mods, at: Date.now() }); s.board.sort((a, b) => b.s - a.s); s.board.length = Math.min(s.board.length, 12);
    s.run = null; return out;
  }

  // ================================================================ battles: borrowed team and kit, given back afterwards
  let swap = null, onStage = null; // swap: { real, box, run } while a fight is on; onStage: the run whose fight is on
  // `started` is off in the sealed copy: quests, medals, bonds and notes only watch a game that has started. The link gauge and the
  // links already tried belong to the run (run.lk). Shared with the real save: G.S.rift, and the sound switch.
  function seal(run) {
    const real = G.S, box = clone(Object.assign({}, real, { team: [], bag: {}, rift: null })), k = run.lk || { g: 0, seen: [] };
    box.team = run.team; box.bag = run.bag; box.rift = real.rift; box.started = false;
    const l = box.link && typeof box.link === 'object' ? box.link : (box.link = {}); l.g = k.g; if (!l.seen || typeof l.seen !== 'object') l.seen = {}; k.seen.forEach((id) => { l.seen[id] = l.seen[id] || 1; });
    swap = { real, box, run }; G.S = box;
  }
  const give2 = () => { if (!swap) return; const { real, box, run } = swap, old = (real.link && real.link.seen) || {}; run.lk = { g: box.link.g || 0, seen: Object.keys(box.link.seen || {}).filter((id) => !old[id]) }; real.sound = box.sound; if (G.S === box) G.S = real; swap = null; };
  const save0 = G.save;
  G.save = () => { if (!swap) return save0(); const s = G.S; swap.real.sound = s.sound; G.S = swap.real; try { return save0(); } finally { G.S = s; } };
  G.on('scene', (d) => { if (swap && d.name !== 'battle') give2(); });
  const end0 = G.endBattle;
  G.endBattle = (r) => { // the engine's rest after a won fight does not apply to copies, and a lost run has its own farewell
    if (!swap || !onStage) return end0(r);
    const run = onStage, go = G.go, emit = G.emit;
    run.after = clone(run.team); if (!G.teamAlive()) run.team.forEach(G.healMon); // back to the rift, not to the ship's sickbay
    G.go = (...a) => { G.go = go; give2(); return go(...a); }; // the real save is back before the next scene looks at it
    G.emit = (n, d) => (n === 'battleEnd' ? undefined : emit(n, d)); // daily tasks, bonds, medals … do not hear of it
    try { return end0(r); } finally { G.go = go; G.emit = emit; }
  };
  const commit = (run) => { if (run && !run.demo) st().run = run; G.save(); };
  function beginFight(run) {
    if (!run.team.some((m) => m.hp > 0)) { over(run, 'lost'); return; }
    run.pre = clone({ team: run.team, bag: run.bag, light: run.light }); commit(run);
    const o = battleOpts(run);
    o.onEnd = (r) => {
      onStage = null; give2(); if (run.after) { run.team = run.after; delete run.after; } delete run.pre;
      if (r && r.win) { const got = won(run, o.foes.length); commit(run); got.how = o.rift.how; if (G.sceneName !== 'rift') G.go('rift', {}); play(run, got); } else over(run, 'lost');
    };
    onStage = run; seal(run);
    G.startBattle(o);
    if (G.sceneName !== 'battle') { give2(); onStage = null; }
  }
  function over(run, how) {
    const out = run.demo ? { how, d: run.d, coins: 0, lost: 0, score: score(run, how === 'win'), gifts: [], team: run.team, boons: run.order.map((id) => [id, run.boons[id]]), mods: run.mods, st: run.st, at: run.at ? run.at[0] + 1 : 0, cols: run.map.length } : finish(run, how);
    G.save(); if (G.quests.evaluate) G.quests.evaluate(); G.go('rift', { sum: out });
  }

  // ================================================================ screens
  const E = (...a) => G.ui.el(...a);
  const FT = '"ZCOOL KuaiLe","Noto Sans SC",sans-serif', FB = '"Noto Sans SC",sans-serif';
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const mix = (a, b, k) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), f = (s) => Math.round(((x >> s) & 255) * (1 - k) + ((y >> s) & 255) * k); return '#' + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1); };
  const poly = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
  const lampCol = () => LAMPS[peek().lamp || 'gold'][1];
  const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  const V = { mode: 'lobby', run: null, sum: null, t: 0, hover: null, walk: null, flash: 0, ring: null, layer: null, d: 0, team: [], mods: [], tab: 'go', busy: false, coins: 0 };

  // ---------- pictures ----------
  // one wall of crystal: kites of two flat tones standing on a jagged edge; dir 1 grows down from the top, -1 up from the bottom
  function wall(c, w, base, amp, dir, col, seed, stepW) {
    const r = rng(seed), H = 600, y0 = dir > 0 ? 0 : H, list = [];
    for (let x = -60; x < w + 60; x += stepW * (0.55 + r() * 0.7)) list.push([x, base + amp * (0.35 + 0.65 * r()) + 26 * Math.sin(x * 0.012 + seed), stepW * (0.7 + r() * 0.9), (r() - 0.5) * 34]);
    c.fillStyle = col; c.fillRect(-60, dir > 0 ? 0 : H - base * 0.8, w + 120, base * 0.8);
    for (const [x, h, bw, lean] of list) {
      const tip = [x + lean, y0 + dir * h], a = [x - bw / 2, y0], b = [x + bw / 2, y0], k = y0 + dir * h * 0.62;
      poly(c, [a, [x - bw * 0.42, k], tip, [x + bw * 0.42, k], b]); c.fillStyle = col; c.fill();
      poly(c, [[x + bw * 0.06, y0], [x + bw * 0.02, k + dir * 8], tip, [x + bw * 0.42, k], b]); c.fillStyle = mix(col, '#05070f', 0.32); c.fill();
      poly(c, [[x - bw * 0.42, k], tip, [x + bw * 0.02, k + dir * 8]]); c.fillStyle = mix(col, '#ffffff', 0.1); c.fill();
    }
  }
  const pics = {};
  function pic(key, w, paint) { if (!pics[key]) { const c = document.createElement('canvas'); c.width = w; c.height = 600; const x = c.getContext('2d'); x.lineJoin = 'round'; paint(x); pics[key] = c; } return pics[key]; }
  function drawGorge(ctx, d, t, prog) {
    const [a, b, g] = DEPTHS[d].c;
    ctx.drawImage(pic('sky' + d, 960, (c) => {
      const s = c.createLinearGradient(0, 0, 0, 600); s.addColorStop(0, mix(a, '#04060f', 0.35)); s.addColorStop(0.46, mix(b, g, 0.22)); s.addColorStop(0.6, b); s.addColorStop(1, mix(a, '#04060f', 0.35)); c.fillStyle = s; c.fillRect(0, 0, 960, 600);
      const r = rng(77 + d); for (let i = 0; i < 90; i++) { c.fillStyle = rgba(i % 3 ? '#ffffff' : g, 0.15 + r() * 0.4); c.fillRect(r() * 960, 90 + r() * 380, 1 + r() * 1.8, 1 + r() * 1.8); }
    }), 0, 0);
    // slow curtains of light in the middle of the gorge
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) { const y = 250 + i * 14; ctx.beginPath(); for (let x = 0; x <= 960; x += 40) ctx.lineTo(x, y + Math.sin(x * 0.008 + t * 0.35 + i * 1.7) * (34 + i * 10)); for (let x = 960; x >= 0; x -= 40) ctx.lineTo(x, y + 26 + i * 8 + Math.sin(x * 0.01 - t * 0.28 + i) * (30 + i * 8)); ctx.closePath(); ctx.fillStyle = rgba(g, 0.05); ctx.fill(); }
    ctx.restore();
    const L = [[0.35, 96, 60, 58, 11], [0.6, 62, 54, 74, 23], [0.92, 22, 44, 96, 37]];
    L.forEach(([k, base, amp, w, sd], i) => { const col = mix(mix(b, a, k), '#060914', k * 0.42), img = pic('wall' + d + i, 1140, (c) => { wall(c, 1140, base, amp, 1, col, sd + d * 7, w); wall(c, 1140, base * 1.05 + 14, amp, -1, col, sd + 5 + d * 7, w); }); ctx.drawImage(img, -20 - (prog || 0) * (30 + i * 55) + Math.sin(t * 0.12 + i) * 6, 0); });
    // drifting motes
    for (let i = 0; i < 26; i++) { const x = ((i * 137 + t * (6 + (i % 5) * 4)) % 1000) - 20, y = 110 + ((i * 71) % 330) + Math.sin(t * 0.8 + i) * 12, s = 1 + (i % 3) * 0.8; ctx.globalAlpha = 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.1)); ctx.fillStyle = i % 4 ? g : '#ffffff'; ctx.fillRect(x, y, s * 1.6, s * 1.6); }
    ctx.globalAlpha = 1;
  }
  // battlefield: the same gorge with a floor of broken plates
  if (G.BACKDROP_ART) DEPTHS.forEach((D, d) => { G.BACKDROP_ART['rift_' + d] = {
    paint(c) {
      const [a, b, g] = D.c, r = rng(500 + d); drawGorge(c, d, 0, 0.4);
      const s = c.createLinearGradient(0, 330, 0, 600); s.addColorStop(0, mix(b, a, 0.35)); s.addColorStop(1, mix(a, '#04060f', 0.4)); c.fillStyle = s;
      c.beginPath(); c.moveTo(0, 345); for (let x = 0; x <= 960; x += 60) c.lineTo(x, 338 + r() * 16); c.lineTo(960, 600); c.lineTo(0, 600); c.closePath(); c.fill();
      for (let i = 0; i < 26; i++) { const y = 356 + Math.pow(r(), 1.4) * 230, k = 0.4 + (y - 340) / 200, x = r() * 960, w = (40 + r() * 60) * k, h = 9 * k; poly(c, [[x - w, y], [x - w * 0.4, y - h], [x + w * 0.7, y - h * 0.7], [x + w, y + h * 0.4], [x + w * 0.1, y + h]]); c.fillStyle = i % 3 ? mix(b, a, 0.55) : mix(b, g, 0.12); c.globalAlpha = 0.75; c.fill(); } c.globalAlpha = 1;
      c.strokeStyle = rgba(g, 0.5); c.lineWidth = 2.5; for (let i = 0; i < 5; i++) { let x = r() * 960, y = 352; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 80; y += 12 + k * 9; c.lineTo(x, y); } c.stroke(); }
    },
    live(c, t) { const g = D.c[2]; for (let i = 0; i < 20; i++) { const x = (i * 151 + Math.sin(t * 0.4 + i) * 30) % 960, y = 560 - ((t * (12 + (i % 4) * 7) + i * 63) % 460); c.globalAlpha = 0.5 * Math.sin(Math.PI * G.clamp((560 - y) / 460, 0, 1)); poly(c, [[x, y - 5], [x + 3, y], [x, y + 5], [x - 3, y]]); c.fillStyle = i % 3 ? g : '#ffffff'; c.fill(); } c.globalAlpha = 1; } }; });

  // a cut gem: family colour(s), one character, a bright edge when polished
  function drawGem(c, x, y, s, id, l, off) {
    const f = BY[id].f, A = FAM[f[0]].c, B = FAM[f[1] || f[0]].c, p = [[0, -1], [0.78, -0.52], [0.78, 0.45], [0, 1], [-0.78, 0.45], [-0.78, -0.52]].map(([u, v]) => [x + u * s, y + v * s]);
    c.save(); if (off) c.globalAlpha *= 0.3;
    if (l > 1) { c.shadowColor = A; c.shadowBlur = s * 0.6; } poly(c, p); c.fillStyle = mix(A, '#0a0f24', 0.35); c.fill(); c.shadowBlur = 0;
    poly(c, [p[0], p[5], p[4], [x, y + s * 0.3]]); c.fillStyle = A; c.fill();
    poly(c, [p[0], p[1], p[2], [x, y + s * 0.3]]); c.fillStyle = mix(B, '#0a0f24', f[1] ? 0.05 : 0.2); c.fill();
    poly(c, p.map(([u, v]) => [x + (u - x) * 0.66, y + (v - y) * 0.66])); c.fillStyle = 'rgba(10,15,36,.82)'; c.fill();
    poly(c, p); c.lineWidth = Math.max(1.2, s * (l > 1 ? 0.12 : 0.07)); c.strokeStyle = l > 1 ? '#fff3b8' : mix(A, '#ffffff', 0.35); c.stroke();
    c.fillStyle = l > 1 ? '#fff3b8' : '#f3f7ff'; c.font = `${Math.round(s * LL(0.92, 0.7))}px ${FT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(BY[id].ch, x, y + s * 0.05);
    if (l > 1) { c.fillStyle = '#fff3b8'; [[0, -1.02], [0, 1.02]].forEach(([u, v]) => { const q = [x + u * s, y + v * s], k = s * 0.16; poly(c, [[q[0], q[1] - k * 1.4], [q[0] + k, q[1]], [q[0], q[1] + k * 1.4], [q[0] - k, q[1]]]); c.fill(); }); }
    c.restore();
  }
  const cv = (w, h, draw, cls) => { const n = E('canvas', { width: w * 2, height: h * 2, class: cls || '', style: { width: w + 'px', height: h + 'px' } }), c = n.getContext('2d'); c.scale(2, 2); c.lineJoin = 'round'; c.lineCap = 'round'; draw(c); return n; };
  const gem = (id, l, s, off) => { const n = cv(s, s * 1.1, (c) => drawGem(c, s / 2, s * 0.55, s * 0.43, id, l, off), 'rf-gem'); n.dataset.id = id; return n; };

  const KC = { elite: '#ff7a63', event: '#b99cff', rest: '#ffb45e', shop: '#5fd6b4', chest: '#ffd451', fog: '#8792b8', keeper: '#ffffff' };
  const nodeCol = (nd, k) => (k === 'fight' ? G.ELS[nd.el].color : KC[k]);
  // node emblem inside a shard; everything is flat shapes
  function drawNode(c, x, y, r, nd, k, t, o) {
    const col = nodeCol(nd, k), dim = o.dim ? 0.38 : 1, rr = r * (k === 'elite' ? 1.16 : 1);
    c.save(); c.translate(x, y); c.globalAlpha *= dim;
    const n = k === 'elite' ? 8 : 6, out = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU - Math.PI / 2, q = rr * (k === 'elite' ? (i % 2 ? 0.86 : 1.2) : i % 3 ? 0.98 : 1.14); out.push([Math.cos(a) * q, Math.sin(a) * q]); }
    if (o.next) { c.save(); c.globalAlpha *= 0.35 + 0.25 * Math.sin(t * 3.4 + x); c.shadowColor = o.cost ? '#ffffff' : lampCol(); c.shadowBlur = 20; poly(c, out.map(([u, v]) => [u * 1.24, v * 1.24])); c.lineWidth = 2.4; c.strokeStyle = o.cost ? '#cfd8ff' : lampCol(); if (o.cost) c.setLineDash([4, 5]); c.stroke(); c.restore(); }
    poly(c, out); c.fillStyle = o.done ? mix('#121a38', lampCol(), 0.2) : '#121a38'; c.fill();
    c.save(); poly(c, out); c.clip(); poly(c, [[-rr * 1.3, rr * 1.3], [-rr * 1.3, -rr * 0.2], [rr * 0.7, rr * 1.3]]); c.fillStyle = rgba(col, 0.2); c.fill(); c.restore();
    poly(c, out); c.lineWidth = o.hot ? 3.4 : 2.2; c.strokeStyle = o.done ? lampCol() : col; c.stroke();
    const s = r / 20; c.scale(s, s); c.lineWidth = 2; c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    if (k === 'fight' || k === 'elite') {
      const b = Math.sin(t * 2.2 + x) * 0.8; c.beginPath(); c.moveTo(-8, 7 + b); c.quadraticCurveTo(-9, -8 + b, 0, -9 + b); c.quadraticCurveTo(9, -8 + b, 8, 7 + b); c.lineTo(4, 4 + b); c.lineTo(0, 8 + b); c.lineTo(-4, 4 + b); c.closePath(); c.fill();
      if (k === 'elite') { poly(c, [[-7, -5 + b], [-11, -13 + b], [-3, -8 + b]]); c.fill(); poly(c, [[7, -5 + b], [11, -13 + b], [3, -8 + b]]); c.fill(); }
      c.fillStyle = '#0c1230'; [-3.4, 3.4].forEach((u) => { c.beginPath(); c.ellipse(u, -2 + b, 1.7, k === 'elite' ? 1.3 : 2.4, k === 'elite' ? u * 0.12 : 0, 0, TAU); c.fill(); });
    } else if (k === 'event') { c.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.33 + t * 0.7, q = i * 0.25; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.lineWidth = 2.6; c.stroke(); }
    else if (k === 'rest') { poly(c, [[-9, 8], [9, 8], [6, 5], [-6, 5]]); c.fillStyle = '#a3703f'; c.fill(); const f = Math.sin(t * 7 + x) * 1.2; c.beginPath(); c.moveTo(0, -11 + f); c.quadraticCurveTo(8, -1, 4, 4); c.lineTo(-4, 4); c.quadraticCurveTo(-8, -2, 0, -11 + f); c.fillStyle = col; c.fill(); c.beginPath(); c.moveTo(0, -4 + f); c.quadraticCurveTo(4, 1, 1.6, 4); c.lineTo(-1.6, 4); c.quadraticCurveTo(-4, 1, 0, -4 + f); c.fillStyle = '#fff0b8'; c.fill(); }
    else if (k === 'shop') { c.beginPath(); c.moveTo(-4, -5); c.quadraticCurveTo(-13, 8, -6, 9); c.lineTo(6, 9); c.quadraticCurveTo(13, 8, 4, -5); c.closePath(); c.fill(); poly(c, [[-5, -10], [5, -10], [3, -6], [-3, -6]]); c.fill(); c.fillStyle = '#0c1230'; poly(c, [[0, -2], [3.6, 3], [0, 7], [-3.6, 3]]); c.fill(); }
    else if (k === 'chest') { c.fillRect(-9, -1, 18, 9); poly(c, [[-9, -3], [-7, -9], [7, -9], [9, -3]]); c.fill(); c.fillStyle = '#0c1230'; c.fillRect(-1.8, -1, 3.6, 5); c.globalAlpha *= 0.5 + 0.4 * Math.sin(t * 3 + x); c.fillStyle = '#fff7d0'; c.fillRect(-9, -3, 18, 1.8); }
    else if (k === 'fog') { for (let i = 0; i < 3; i++) { c.globalAlpha = dim * (0.45 + 0.5 * Math.max(0, Math.sin(t * 2.4 - i * 0.9))); c.beginPath(); c.arc(-6.5 + i * 6.5, 0, 2.3, 0, TAU); c.fill(); } }
    c.restore();
    if (k === 'elite' && !o.dim) { c.fillStyle = G.ELS[nd.el].color; c.beginPath(); c.arc(x + rr * 0.86, y + rr * 0.72, 5.5, 0, TAU); c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#0c1230'; c.stroke(); }
  }

  // ---------- map geometry ----------
  const X0 = 126, X1 = 756, KX = 868, KY = 296;
  const posOf = (run, c, i) => { if (c < 0) return { x: 58, y: 272 }; const n = run.map.length - 1; if (c >= n) return { x: KX - 34, y: KY - 26 }; return { x: X0 + (c * (X1 - X0)) / (n - 1) + (hash(run.seed, c, i) % 13) - 6, y: 122 + run.map[c][i].y * 312 }; };
  const curve = (a, b) => { const m = (b.x - a.x) * 0.5; return [a, { x: a.x + m, y: a.y }, { x: b.x - m, y: b.y }, b]; };
  const at = (q, k) => { const u = 1 - k, f = (p) => u * u * u * q[0][p] + 3 * u * u * k * q[1][p] + 3 * u * k * k * q[2][p] + k * k * k * q[3][p]; return { x: f('x'), y: f('y') }; };
  const trace = (c, q) => { c.beginPath(); c.moveTo(q[0].x, q[0].y); c.bezierCurveTo(q[1].x, q[1].y, q[2].x, q[2].y, q[3].x, q[3].y); };

  function drawMap(ctx, t) {
    const run = V.run, n = run.map.length, here = run.at ? run.at[0] : -1, w = V.walk, gone = {}, g = DEPTHS[run.d].c[2], L = lampCol();
    const steps = run.path, last = steps.length - 1; drawGorge(ctx, run.d, t, (here + 1) / n);
    // the keeper waits at the end, half in the dark; it opens its eye as you come closer
    const near = G.clamp((here + 2) / n, 0, 1), K = KEEPERS[run.d];
    ctx.save(); const halo = ctx.createRadialGradient(KX, KY - 40, 10, KX, KY - 40, 150); halo.addColorStop(0, rgba(g, 0.5 * (0.5 + near))); halo.addColorStop(1, rgba(g, 0)); ctx.fillStyle = halo; ctx.fillRect(KX - 150, KY - 190, 300, 300); ctx.restore();
    G.drawCreature(ctx, K.sp, KX, KY + 62, 124, { t, noShadow: true });
    if (near < 0.9) { ctx.save(); ctx.globalAlpha = 0.72 * (1 - near); G.drawCreature(ctx, K.sp, KX, KY + 62, 124, { t, silhouette: true, noShadow: true }); ctx.restore(); }
    steps.forEach(([c, i]) => { gone[c] = i; });
    const pick = V.busy || w ? [] : choices(run), nextCol = col(run);
    // threads
    ctx.lineCap = 'round';
    const from = (c, i, j, kind) => {
      const q = curve(posOf(run, c, i), posOf(run, c + 1, j)); trace(ctx, q);
      if (kind === 'done') { ctx.save(); ctx.shadowColor = L; ctx.shadowBlur = 14; ctx.lineWidth = 5; ctx.strokeStyle = L; ctx.stroke(); ctx.restore(); trace(ctx, q); ctx.lineWidth = 1.8; ctx.strokeStyle = '#ffffff'; ctx.stroke(); for (let m = 0; m < 2; m++) { const p = at(q, (t * 0.45 + m * 0.5 + c * 0.37) % 1); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, TAU); ctx.fill(); } }
      else if (kind === 'next') { const hot = V.hover && V.hover.c === c + 1 && V.hover.i === j; ctx.lineWidth = hot ? 5 : 3.2; ctx.strokeStyle = rgba(L, hot ? 0.95 : 0.6); ctx.setLineDash([10, 9]); ctx.lineDashOffset = -t * 34; ctx.stroke(); ctx.setLineDash([]); }
      else { ctx.lineWidth = 2; ctx.strokeStyle = kind === 'past' ? 'rgba(160,175,215,.12)' : mod(run, 'lost') && c > here ? rgba(g, 0.12) : rgba(g, 0.36); ctx.stroke(); }
    };
    run.map.forEach((cl, c) => cl.forEach((nd, i) => nd.to.forEach((j) => { if (gone[c] === i && gone[c + 1] === j) return; const nxt = c === here && gone[c] === i && !w; from(c, i, j, nxt && !run.pend ? 'next' : c < here || (c === here && gone[c] !== i) ? 'past' : ''); })));
    run.map[0].forEach((_, i) => { if (here < 0 && !run.pend && !w) from(-1, 0, i, 'next'); });
    steps.forEach(([c, i], k) => { if (k < last || !w) from(c - 1, k ? steps[k - 1][1] : 0, i, 'done'); });
    if (V.hover && V.hover.cost && run.at) { const q = curve(posOf(run, here, run.at[1]), posOf(run, V.hover.c, V.hover.i)); trace(ctx, q); ctx.lineWidth = 2.6; ctx.strokeStyle = '#cfd8ff'; ctx.setLineDash([3, 8]); ctx.lineDashOffset = -t * 20; ctx.stroke(); ctx.setLineDash([]); }
    // nodes
    run.map.forEach((cl, c) => cl.forEach((nd, i) => {
      if (c === n - 1) { if (pick.length && nextCol === c) { ctx.save(); ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 3); ctx.strokeStyle = L; ctx.lineWidth = 3; ctx.setLineDash([12, 10]); ctx.lineDashOffset = -t * 26; ctx.beginPath(); ctx.arc(KX, KY - 24, 92, 0, TAU); ctx.stroke(); ctx.restore(); } return; }
      const p = posOf(run, c, i), done = gone[c] === i, q = c === nextCol && pick.find((x) => x.i === i), hide = mod(run, 'lost') && c > here + 1 && !done, k = hide ? 'fog' : done ? kindOf(nd) : nd.k, hot = V.hover && V.hover.c === c && V.hover.i === i;
      drawNode(ctx, p.x, p.y, hot && q ? 23 : 19, nd, k, t, { done, dim: !done && c <= here, next: !!q, cost: q && q.cost, hot });
      if (q && q.cost) { ctx.font = `bold 11px ${FB}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#0c1230'; ctx.beginPath(); ctx.roundRect(p.x - 17, p.y + 24, 34, 15, 7); ctx.fill(); ctx.fillStyle = run.light >= q.cost ? '#ffe28a' : '#8f98b8'; ctx.fillText(`◆${q.cost}`, p.x, p.y + 32); }
    }));
    // the travellers: a lamp and three friends behind it on the thread
    const seg = (k) => { const c = steps[k][0], i = steps[k][1]; return curve(posOf(run, c - 1, k ? steps[k - 1][1] : 0), posOf(run, c, i)); };
    const place = (back) => { if (last < 0) return { x: 34, y: 240 }; let k = last, u = (w ? ease(Math.min(1, w.t / w.dur)) : 1) - back * 0.3; while (u < 0 && k > 0) { k--; u += 1; } return at(seg(k), Math.max(0, u)); };
    const moving = !!w, tight = (X1 - X0) / (run.map.length - 2) < 72; run.team.map((m, i) => [m, i]).reverse().forEach(([m, i]) => { const p = place(moving ? 0.35 + i * 0.5 : 0), side = moving ? { x: 0, y: 0 } : last < 0 ? { x: 0, y: 8 + i * 47 } : tight ? { x: (i - 1) * 22 - 13, y: 0 } : { x: (i - 1) * 31, y: 0 }; const y = p.y - (moving ? 4 : 19) + side.y - Math.abs(Math.sin(t * (moving ? 9 : 2.4) + i * 1.3)) * (moving ? 7 : 2.4); ctx.globalAlpha = m.hp > 0 ? 1 : 0.35; G.drawCreature(ctx, m.sp, p.x + side.x, y, (i === 1 || moving ? 41 : 36) / Math.max(0.8, (G.SPECIES[m.sp].look || {}).scale || 1), { flip: true, t, noShadow: true, ...look(m) }); ctx.globalAlpha = 1; });
    const p = place(0), ly = p.y - (moving ? 26 : 62) + Math.sin(t * 2.1) * 3; ctx.save(); const hl = ctx.createRadialGradient(p.x, ly, 1, p.x, ly, 46); hl.addColorStop(0, rgba(L, 0.75)); hl.addColorStop(1, rgba(L, 0)); ctx.fillStyle = hl; ctx.fillRect(p.x - 46, ly - 46, 92, 92); poly(ctx, [[p.x, ly - 9], [p.x + 6, ly], [p.x, ly + 9], [p.x - 6, ly]]); ctx.fillStyle = L; ctx.fill(); poly(ctx, [[p.x, ly - 4.5], [p.x + 3, ly], [p.x, ly + 4.5], [p.x - 3, ly]]); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
    if (V.ring) { const k = V.ring.t / 1.1; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k); ctx.strokeStyle = V.ring.c; ctx.lineWidth = 16 * (1 - k) + 1; ctx.beginPath(); ctx.arc(480, 262, 40 + 460 * ease(Math.min(1, k)), 0, TAU); ctx.stroke(); ctx.restore(); }
  }

  // ---------- keepers and the sights, drawn by hand ----------
  function addArt() {
    if (!G.ART) return;
    const glow = (ctx, K, x, y, r, col, a) => { if (K.mode !== 'normal') return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
    const P = (ctx, K, pts, col, lw) => { poly(ctx, pts); K.paint(K.c(col), lw == null ? 2.6 : lw); };
    const eye = (ctx, K, x, y, r, col) => { if (K.mode === 'sil') { ctx.save(); ctx.fillStyle = '#aab6e8'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.35, 0, 0, TAU); ctx.fill(); ctx.restore(); return; } glow(ctx, K, x, y, r * 3, col, 0.6); const b = K.t && (K.t * 0.3) % 3 < 0.08 ? 0.12 : 1; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.8 * b, 0, 0, TAU); ctx.fillStyle = K.c(col); ctx.fill(); ctx.beginPath(); ctx.ellipse(x - r * 0.25, y, r * 0.32, r * 0.62 * b, 0, 0, TAU); ctx.fillStyle = K.c('#171228'); ctx.fill(); };
    G.ART.rift_k0 = (ctx, K) => { // a door with nobody behind it: two leaning leaves, a ring to knock with, an eye in the gap
      const o = 5 + K.wave(1.1) * 2.5, h = K.wave(2) * 1.2;
      P(ctx, K, [[-44, 0], [-50, -60], [-36, -96], [0, -108 - h], [36, -96], [50, -60], [44, 0], [30, 0], [34, -56], [24, -82], [0, -92], [-24, -82], [-34, -56], [-30, 0]], '#7d6a5c'); P(ctx, K, [[14, -104], [36, -96], [50, -60], [44, 0], [30, 0], [34, -56], [24, -82], [8, -90]], '#5d4c48', 0);
      ctx.beginPath(); poly(ctx, [[-28, 0], [-32, -55], [-22, -80], [0, -90], [22, -80], [32, -55], [28, 0]]); ctx.fillStyle = K.c('#1a1430'); ctx.fill(); glow(ctx, K, 0, -48, 44, '#5fe0d0', 0.8); eye(ctx, K, -2, -56, 9, '#8ff5e4');
      P(ctx, K, [[-30, 0], [-34, -54], [-24, -80], [-o, -84], [-o - 3, -40], [-o, 0]], '#a08a76'); P(ctx, K, [[30, 0], [34, -54], [24, -80], [o + 4, -84], [o + 7, -40], [o + 4, 0]], '#8b7565');
      [[-24, -20], [-22, -44], [16, -26], [20, -58]].forEach(([x, y]) => { ctx.fillStyle = K.c('#5fe0d0'); ctx.fillRect(x, y, 7, 2.4); ctx.fillRect(x + 2, y + 5, 3, 2.4); });
      const s = K.wave(3) * 0.12; ctx.save(); ctx.translate(-18, -34); ctx.rotate(s); ctx.beginPath(); ctx.arc(0, 9, 8, 0, TAU); ctx.lineWidth = 4; ctx.strokeStyle = K.c('#e9c46a'); ctx.stroke(); ctx.restore(); ctx.beginPath(); ctx.arc(-18, -34, 3.6, 0, TAU); K.paint(K.c('#e9c46a'), 1.8);
      P(ctx, K, [[-52, 0], [-56, -14], [-40, -20], [-34, 0]], '#6b5a52'); P(ctx, K, [[52, 0], [57, -18], [42, -22], [35, 0]], '#54454a');
    };
    G.ART.rift_k1 = (ctx, K) => { // a music casket with a ribbon tongue; whatever you say comes out of it once more
      const b = K.wave(2.2) * 2, o = 26 + K.wave(1.3) * 4;
      P(ctx, K, [[-40, -48 - b], [40, -48 - b], [32, -74 - o * 0.6], [-32, -74 - o * 0.6]], '#7a4f8f'); P(ctx, K, [[-34, -74 - o * 0.6], [34, -74 - o * 0.6], [26, -84 - o * 0.6], [-26, -84 - o * 0.6]], '#9a67ab');
      poly(ctx, [[-38, -46 - b], [38, -46 - b], [32, -64 - b], [-32, -64 - b]]); ctx.fillStyle = K.c('#21112f'); ctx.fill(); glow(ctx, K, 0, -56, 36, '#f0a9c8', 0.7); eye(ctx, K, -14, -56 - b, 6.5, '#ffd0e4'); eye(ctx, K, 14, -56 - b, 6.5, '#ffd0e4');
      P(ctx, K, [[-46, 0], [-42, -46], [42, -46], [46, 0]], '#93609f'); P(ctx, K, [[6, 0], [4, -46], [42, -46], [46, 0]], '#744a84', 0);
      for (let i = 0; i < 7; i++) { const h = 8 + 7 * Math.abs(Math.sin(i * 1.7 + (K.t ? K.t * 2.6 : 0))); ctx.fillStyle = K.c(i % 2 ? '#f0a9c8' : '#ffe0a0'); ctx.fillRect(-32 + i * 10, -8 - h, 5, h); }
      ctx.beginPath(); ctx.moveTo(-6, -48); for (let i = 1; i <= 12; i++) ctx.lineTo(-6 - i * 6.4, -46 + i * 2.6 + Math.sin(i * 0.8 + (K.t || 0) * 4) * 5); ctx.lineWidth = 9; ctx.strokeStyle = K.line; ctx.stroke(); ctx.lineWidth = 5.4; ctx.strokeStyle = K.c('#ff8fb6'); ctx.stroke();
      [[-50, 0], [50, 0]].forEach(([x]) => P(ctx, K, [[x - 7, 0], [x - 5, -12], [x + 5, -12], [x + 7, 0]], '#e9c46a', 2));
    };
    G.ART.rift_k2 = (ctx, K) => { // a round pool that stands upright; in it hangs a face that is not yours
      const h = K.wave(1.4) * 3; ctx.save(); ctx.translate(0, -56 + h);
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + (K.t || 0) * 0.22, q = 52 + (i % 3) * 3; ctx.save(); ctx.translate(Math.cos(a) * q, Math.sin(a) * q * 0.96); ctx.rotate(a); P(ctx, K, [[-4, -7], [8, -4], [11, 3], [-3, 8]], i % 2 ? '#3f79a8' : '#5b9cc8', 2); ctx.restore(); }
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, TAU); K.paint(K.c('#174a73'), 3); ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 42, 0, TAU); ctx.clip();
      ctx.fillStyle = K.c('#8fd8ff'); ctx.fillRect(-44, -44, 88, 42 + K.wave(0.9, 1) * 2); ctx.fillStyle = K.c('#5aa9d8'); poly(ctx, [[-44, 0], [-22, -26], [-6, -6], [12, -34], [44, 0]]); ctx.fill(); ctx.fillStyle = K.c('#0f3557'); poly(ctx, [[-44, 0], [-22, 24], [-6, 7], [12, 32], [44, 0]]); ctx.fill();
      for (let i = 0; i < 4; i++) { ctx.fillStyle = K.c('#bfeaff'); const w = 20 + 12 * Math.sin((K.t || 0) * 1.6 + i); ctx.fillRect(-w / 2 + (i % 2 ? 9 : -9), 8 + i * 8, w, 1.8); }
      ctx.restore(); eye(ctx, K, -14, -8, 7, '#ffffff'); eye(ctx, K, 14, -8, 7, '#ffffff'); if (K.mode === 'normal') { ctx.globalAlpha *= 0.45; ctx.fillStyle = '#bfeaff'; [-14, 14].forEach((x) => { ctx.beginPath(); ctx.ellipse(x, 13, 7, 3, 0, 0, TAU); ctx.fill(); }); }
      ctx.restore(); P(ctx, K, [[-26, 0], [-12, -9], [12, -9], [26, 0]], '#2c5f86');
    };
    G.ART.rift_k3 = (ctx, K) => { // tall, patient, a coat full of lamps that no longer burn; it carries a snuffer on a long pole
      const s = K.wave(1.1) * 2.4;
      P(ctx, K, [[-26, 0], [-20, -52], [-12, -84 + s], [6, -92 + s], [20, -78 + s], [27, -40], [36, 0], [22, -5], [12, 0], [2, -5], [-10, 0], [-18, -5]], '#3a3066'); P(ctx, K, [[8, -4], [12, -50], [8, -90 + s], [20, -78 + s], [27, -40], [36, 0], [22, -5], [12, 0]], '#2a224e', 0);
      P(ctx, K, [[-18, -78 + s], [-6, -112 + s], [16, -106 + s], [24, -80 + s], [6, -68 + s]], '#4a3e80'); poly(ctx, [[-15, -78 + s], [-6, -98 + s], [8, -94 + s], [8, -74 + s]]); ctx.fillStyle = K.c('#0e0a20'); ctx.fill(); eye(ctx, K, -5, -84 + s, 4.4, '#d9c2ff');
      ctx.beginPath(); ctx.moveTo(-6, -58 + s); ctx.quadraticCurveTo(-28, -60, -38, -48 + s); ctx.lineWidth = 9; ctx.strokeStyle = K.line; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = K.c('#4a3e80'); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-46, -106 + s); ctx.lineWidth = 5.4; ctx.strokeStyle = K.line; ctx.stroke(); ctx.lineWidth = 2.6; ctx.strokeStyle = K.c('#b9a06a'); ctx.stroke(); P(ctx, K, [[-58, -92 + s], [-46, -116 + s], [-34, -94 + s]], '#c9ae6c', 2.2);
      [[-6, -40, 0], [14, -34, 1], [2, -18, 2], [22, -14, 3]].forEach(([x, y, i]) => { const w = Math.sin((K.t || 0) * 1.7 + i) * 1.6; ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x + w, y); ctx.lineWidth = 1.4; ctx.strokeStyle = K.c('#b9a06a'); ctx.stroke(); P(ctx, K, [[x - 4 + w, y], [x + 4 + w, y], [x + 5 + w, y + 8], [x - 5 + w, y + 8]], i === 2 ? '#e0c8ff' : '#17112e', 1.6); });
    };
    G.ART.rift_k4 = (ctx, K) => { // the heart of the rift: a split crystal that beats twice, then waits
      const u = K.t ? (K.t * 0.8) % 1.6 : 1, b = Math.max(0, Math.sin(Math.min(1, u * 5) * Math.PI)) + 0.6 * Math.max(0, Math.sin(G.clamp((u - 0.28) * 5, 0, 1) * Math.PI)), s = 1 + b * 0.05, o = 3 + b * 4;
      ctx.save(); ctx.translate(0, -58 + K.wave(1) * 3); glow(ctx, K, 0, 0, 96, '#ffb45e', 0.35 + b * 0.3);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + (K.t || 0) * (i % 2 ? 0.3 : -0.24), q = 56 + (i % 3) * 7 + b * 6; ctx.save(); ctx.translate(Math.cos(a) * q, Math.sin(a) * q * 0.72); ctx.rotate(a + (K.t || 0) * 0.5); P(ctx, K, [[-3, -9], [4, -5], [3, 8], [-4, 5]], i % 2 ? '#ff8f6a' : '#8c3a5e', 1.8); ctx.restore(); }
      ctx.scale(s, s); poly(ctx, [[-4, -44], [4, -40], [3, 46], [-3, 46]]); ctx.fillStyle = K.c('#fff0b8'); ctx.fill();
      P(ctx, K, [[-o, -30], [-18, -48], [-40, -36], [-44, -8], [-26, 20], [-o, 48], [-o - 5, 12], [-o + 2, -6]], '#c4475f'); P(ctx, K, [[-18, -48], [-40, -36], [-44, -8], [-22, -14]], '#e8697a', 0); P(ctx, K, [[-44, -8], [-22, -14], [-o - 5, 12], [-26, 20]], '#a83655', 0);
      P(ctx, K, [[o, -30], [20, -46], [40, -32], [42, -4], [24, 22], [o, 48], [o + 4, 14], [o - 2, -4]], '#8c3a5e'); P(ctx, K, [[20, -46], [40, -32], [42, -4], [22, -12]], '#a84a68', 0);
      eye(ctx, K, -20, -10, 7.5, '#ffe08a'); eye(ctx, K, 21, -10, 7.5, '#ffe08a'); ctx.restore();
    };
  }
  // small pictures for the strange sights, 190 x 190
  const SIGHT = {
    glass(c, t) { c.fillStyle = '#e9c46a'; c.fillRect(-42, -66, 84, 10); c.fillRect(-42, 56, 84, 10); poly(c, [[-32, -56], [32, -56], [5, 0], [32, 56], [-32, 56], [-5, 0]]); c.fillStyle = 'rgba(159,228,255,.25)'; c.fill(); c.strokeStyle = '#9fe4ff'; c.lineWidth = 4; c.stroke(); poly(c, [[-24, -48], [24, -48], [10, -20], [-10, -20]]); c.fillStyle = '#ffd451'; c.fill(); poly(c, [[-20, 52], [20, 52], [0, 34]]); c.fill(); for (let i = 0; i < 5; i++) c.fillRect(-1.5, 30 - ((t * 30 + i * 11) % 52), 3, 5); },
    shadow(c, t) { c.fillStyle = '#4b3f86'; c.beginPath(); c.moveTo(-40, 62); c.quadraticCurveTo(-46, -46, 0, -60); c.quadraticCurveTo(44, -46, 38, 62); c.closePath(); c.fill(); c.fillStyle = '#efe6ff'; [-12, 12].forEach((x) => { c.beginPath(); c.ellipse(x, -22, 4, 7, 0, 0, TAU); c.fill(); }); c.strokeStyle = '#4b3f86'; c.lineWidth = 12; c.beginPath(); c.moveTo(-26, 14); c.quadraticCurveTo(-58, 20, -66, 2); c.stroke(); c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 3); poly(c, [[-66, -30], [-58, -16], [-66, -2], [-74, -16]]); c.fillStyle = '#ffd451'; c.fill(); },
    jaw(c, t) { const o = 8 + 8 * Math.abs(Math.sin(t * 3)); c.fillStyle = '#ffd451'; c.fillRect(-44, -o, 88, o + 10); c.fillStyle = '#8a5a3c'; c.fillRect(-52, 6, 104, 48); poly(c, [[-52, -o], [-44, -46 - o], [44, -46 - o], [52, -o]]); c.fillStyle = '#a56f49'; c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { poly(c, [[-46 + i * 16, -o], [-34 + i * 16, -o], [-40 + i * 16, 9 - o]]); c.fill(); poly(c, [[-40 + i * 15, 6], [-28 + i * 15, 6], [-34 + i * 15, -3]]); c.fill(); } c.fillStyle = '#171228'; [-22, 22].forEach((x) => { c.beginPath(); c.arc(x, -26 - o, 5, 0, TAU); c.fill(); }); },
    camp(c, t, bare) { c.strokeStyle = '#8a5a3c'; c.lineWidth = 11; c.beginPath(); c.moveTo(-34, 50); c.lineTo(32, 34); c.moveTo(34, 50); c.lineTo(-32, 34); c.stroke(); [[30, '#f0703c', 0], [20, '#ffb45e', 1], [10, '#fff0b8', 2]].forEach(([w, col, i]) => { const f = Math.sin(t * 6 + i) * 5; c.beginPath(); c.moveTo(f, -50 + i * 24); c.quadraticCurveTo(w * 1.5, 6, w * 0.7, 34); c.lineTo(-w * 0.7, 34); c.quadraticCurveTo(-w * 1.5, 0, f, -50 + i * 24); c.fillStyle = col; c.fill(); }); if (bare) return; [[-70, 44, '#9fb4e8'], [48, 58, '#8fd8b8'], [74, 42, '#e8b48f']].forEach(([x, y, q]) => { c.strokeStyle = c.fillStyle = q; c.lineWidth = 3; poly(c, [[x - 9, y], [x + 9, y], [x + 7, y + 17], [x - 7, y + 17]]); c.fill(); c.beginPath(); c.arc(x + 10, y + 7, 5, -1.4, 1.6); c.stroke(); }); },
    sign(c, t) { c.fillStyle = '#7a5b45'; c.fillRect(-5, -40, 10, 108); c.save(); c.rotate(Math.sin(t) * 0.03); poly(c, [[-70, -40], [-54, -60], [30, -60], [30, -22], [-54, -22]]); c.fillStyle = '#c79a63'; c.fill(); poly(c, [[70, 0], [54, -18], [-30, -18], [-30, 18], [54, 18]]); c.fillStyle = '#a97e50'; c.fill(); c.fillStyle = '#4d3527'; for (let i = 0; i < 4; i++) { c.fillRect(-46 + i * 18, -46, 11, 4); c.fillRect(-20 + i * 18, -4, 11, 4); } c.restore(); },
    lost(c, t) { poly(c, [[-10, 60], [0, -16], [46, -34], [76, 60]]); c.fillStyle = '#55618f'; c.fill(); poly(c, [[30, 60], [46, -34], [76, 60]]); c.fillStyle = '#434d78'; c.fill(); const b = Math.sin(t * 4) * 2; const g = c.createRadialGradient(-30, 24, 2, -30, 24, 48); g.addColorStop(0, 'rgba(255,240,170,.8)'); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.fillRect(-80, -26, 100, 100); c.fillStyle = '#fff3b8'; c.beginPath(); c.ellipse(-30, 30 + b, 20, 22 - b, 0, 0, TAU); c.fill(); c.fillStyle = '#3a2f5c'; [-37, -23].forEach((x) => { c.beginPath(); c.ellipse(x, 26 + b, 3, 5, 0, 0, TAU); c.fill(); }); c.fillStyle = '#7fd0ff'; c.fillRect(-38, 34 + ((t * 20) % 16), 3, 5); },
    pool(c, t) { [['#e8566a', -46, 14], ['#4aa8e8', 40, 4], ['#5fd6b4', -2, 48]].forEach(([col, x, y], i) => { c.beginPath(); c.ellipse(x, y, 40, 15, 0, 0, TAU); c.fillStyle = mix(col, '#0a0f24', 0.35); c.fill(); c.beginPath(); c.ellipse(x, y - 2, 34, 11, 0, 0, TAU); c.fillStyle = col; c.fill(); const k = (t * 0.5 + i * 0.33) % 1; c.beginPath(); c.ellipse(x, y - 2, 32 * k, 10 * k, 0, 0, TAU); c.globalAlpha = 1 - k; c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); c.globalAlpha = 1; c.beginPath(); c.arc(x, y - 36 - k * 14, 4, 0, TAU); c.fill(); }); },
    scale(c, t) { const a = 0.14 + Math.sin(t * 0.8) * 0.05; c.fillStyle = '#c9ae6c'; c.fillRect(-4, -44, 8, 96); c.fillRect(-28, 52, 56, 9); c.save(); c.translate(0, -44); c.rotate(a); c.fillRect(-62, -4, 124, 8); c.restore(); [-1, 1].forEach((s) => { const x = s * 60 * Math.cos(a), y = -44 + s * 60 * Math.sin(a); c.strokeStyle = '#c9ae6c'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 18, y + 40); c.moveTo(x, y); c.lineTo(x + 18, y + 40); c.stroke(); c.beginPath(); c.arc(x, y + 40, 22, 0, Math.PI); c.fillStyle = '#e9cf8e'; c.fill(); if (s > 0) { poly(c, [[x - 10, y + 40], [x - 6, y + 26], [x + 8, y + 28], [x + 11, y + 40]]); c.fillStyle = '#8ea2d8'; c.fill(); } }); },
    self(c, t) { c.fillStyle = '#3a3272'; c.beginPath(); c.arc(0, 2, 80, 0, TAU); c.fill(); c.fillStyle = '#8f7ad0'; c.beginPath(); c.arc(0, 6, 60, 0, TAU); c.fill(); V.run.team.forEach((m, i) => { c.save(); G.drawCreature(c, m.sp, -48 + i * 48, 40 + (i % 2) * 14, 62, { silhouette: true, t: t + i, noShadow: true }); c.restore(); }); c.strokeStyle = 'rgba(180,140,240,.7)'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 54, 84, 14, 0, 0, TAU); c.stroke(); },
    toll(c, t) { c.fillStyle = '#4b3f86'; c.beginPath(); c.arc(-4, -10 + Math.sin(t * 1.6) * 2, 32, Math.PI, 0); c.lineTo(34, 28); c.lineTo(-42, 28); c.fill(); c.strokeStyle = '#efe6ff'; c.lineWidth = 3; [-16, 8].forEach((x) => { c.beginPath(); c.arc(x, -6, 5, 0, Math.PI); c.stroke(); }); c.fillStyle = '#a56f49'; c.fillRect(-66, 22, 132, 12); c.fillRect(-58, 34, 9, 32); c.fillRect(49, 34, 9, 32); c.beginPath(); c.arc(42, 22, 12, Math.PI, 0); c.fillStyle = '#ffd451'; c.fill(); c.font = `22px ${FT}`; c.fillStyle = '#cfd8ff'; const k = (t * 0.6) % 1; c.globalAlpha = 1 - k; c.fillText('z', 34 + k * 16, -36 - k * 26); },
    bottle(c, t) { c.save(); c.rotate(0.5 + Math.sin(t) * 0.12); c.fillStyle = 'rgba(141,240,190,.35)'; c.strokeStyle = '#8df0be'; c.lineWidth = 4; c.beginPath(); c.moveTo(-9, -62); c.lineTo(-9, -34); c.quadraticCurveTo(-28, -24, -28, 0); c.lineTo(-28, 50); c.lineTo(28, 50); c.lineTo(28, 0); c.quadraticCurveTo(28, -24, 9, -34); c.lineTo(9, -62); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#a56f49'; c.fillRect(-10, -74, 20, 14); c.fillStyle = '#fff3d6'; c.fillRect(-14, -10, 28, 48); c.fillStyle = '#8b7565'; for (let i = 0; i < 4; i++) c.fillRect(-9, -2 + i * 10, 18, 3); c.restore(); },
    hall(c, t) { c.scale(0.84, 0.84); c.translate(4, 2); const r = rng(9); for (let i = 0; i < 9; i++) { const x = -66 + (i % 3) * 62 + r() * 14, y = -48 + Math.floor(i / 3) * 46 + r() * 12, s = 18 + r() * 10; c.save(); c.translate(x, y); c.rotate(r() * 3); poly(c, [[-s, -s * 0.6], [s * 0.7, -s], [s, s * 0.5], [-s * 0.3, s]]); c.fillStyle = FAM[FAMS[i % 6]].c; c.globalAlpha = 0.45 + 0.4 * Math.sin(t * 2 + i * 1.4) ** 2; c.fill(); c.globalAlpha = 1; c.strokeStyle = '#eaf3ff'; c.lineWidth = 2; c.stroke(); c.restore(); } },
  };
  let anims = []; // small animated canvases inside panels: { c, draw }
  const live = (w, h, draw) => { const n = cv(w, h, () => {}); const c = n.getContext('2d'); anims.push({ n, c, w, h, draw }); return n; };

  // ---------- style ----------
  function css() {
    if (document.getElementById('rf-css')) return;
    document.head.appendChild(E('style', { id: 'rf-css', text: `
#ui-layer-rift{font-family:var(--font-body);color:#eaf0ff}
/* notices: at the end of a run bottom right; at the gate in the gap under the five depths; on the map top left, beside the titles and above the cards */
#ui:has(.rf-sum):not(:has(>.ui-back))>.ui-toasts{top:auto;bottom:10px;flex-direction:column-reverse}
#ui:has(.rf-lob):not(:has(>.ui-back))>.ui-toasts{top:404px;right:auto;left:20px;width:240px;align-items:flex-start}
#ui:has(.rf-bot):not(:has(>.ui-back))>.ui-toasts{top:58px;right:auto;left:8px;width:280px;align-items:flex-start}
#ui:has(.rf-lob,.rf-bot):not(:has(>.ui-back))>.ui-toasts>.ui-toast{font-size:13px;padding:6px 12px 6px 10px}
.rf-top{position:absolute;left:0;right:0;top:0;height:52px;display:flex;align-items:center;gap:10px;padding:0 14px;background:rgba(7,10,26,.72);border-bottom:2px solid rgba(255,255,255,.08)}
.rf-top h3{margin:0!important;font-size:24px;letter-spacing:2px;color:#fff!important}.rf-top .sp{flex:1}
.rf-pill{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 12px;border-radius:14px;background:rgba(255,255,255,.08);font-weight:700;font-size:14px;font-variant-numeric:tabular-nums;white-space:nowrap}
.rf-pill i{font-style:normal;color:#ffe28a}.rf-mod{font-size:12px;padding:0 9px;height:22px;background:rgba(255,122,99,.2);color:#ffb7a6;cursor:help}
.rf-bot{position:absolute;left:0;right:0;bottom:0;height:134px;display:flex;gap:12px;padding:10px 14px;background:rgba(7,10,26,.86);border-top:2px solid rgba(255,255,255,.1)}
.rf-team{display:flex;gap:7px}.rf-mon{width:112px;padding:5px 5px;border-radius:12px;background:#17204a;border:2px solid transparent;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:12px;text-align:center}
.rf-mon .nm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rf-mon .bar{width:100%;height:7px}.rf-mon.down{opacity:.5}.rf-mon.can{border-color:#ffd451;cursor:pointer}.rf-mon .st{font-size:11px;color:#ffb7a6}
.rf-kit{width:132px;display:flex;flex-direction:column;gap:5px}.rf-kit .h,.rf-boons .h{font-size:12px;color:#a9b6dd}.rf-kit button{display:flex;justify-content:space-between;width:100%;border:0;border-radius:9px;background:#1d2858;color:#eaf0ff;font-size:12.5px;padding:3px 9px;min-height:23px;cursor:pointer}.rf-kit button:hover,.rf-kit button.on{background:#33438a}.rf-kit button.on{box-shadow:0 0 0 2px #ffd451}
.rf-boons{flex:1;min-width:0;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 1fr;gap:6px}
.rf-fam{position:relative;border-radius:11px;padding:3px 8px 3px 11px;background:#141c40;overflow:hidden;display:flex;flex-direction:column;min-width:0}.rf-fam::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--c)}
.rf-fam.r1{background:color-mix(in srgb,var(--c) 17%,#141c40)}.rf-fam.r2{background:color-mix(in srgb,var(--c) 32%,#141c40);box-shadow:inset 0 0 0 1.5px var(--c)}
.rf-fam .t{display:flex;align-items:center;gap:4px;font-size:12px;color:var(--c);font-weight:700;cursor:help}.rf-pip{width:8px;height:8px;transform:rotate(45deg);background:rgba(255,255,255,.13);border-radius:1px}.rf-pip.on{background:var(--c)}.rf-pip.k{box-shadow:0 0 0 1.5px rgba(255,255,255,.55)}
.rf-gems{display:flex;gap:1px;flex:1;align-items:center}.rf-gem{cursor:help;flex:none}
.rf-tip{position:absolute;width:218px;padding:9px 12px;border-radius:13px;background:rgba(10,14,36,.96);border:2px solid var(--c,#5fe0d0);font-size:13px;line-height:1.5;z-index:8}.rf-tip b{font:18px var(--font-display);color:var(--c,#fff)}.rf-tip .m{color:#a9b6dd;font-size:12px}.rf-tip .go{color:#ffe28a;font-weight:700;margin-top:2px}.rf-foes{display:flex;gap:6px;align-items:center;margin:3px 0}
.rf-veil{position:absolute;inset:52px 0 134px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:rgba(6,8,22,.62);animation:rfin .25s}
@keyframes rfin{from{opacity:0}}@keyframes rfup{from{opacity:0;transform:translateY(34px) scale(.94)}}
.rf-veil:has(.rf-shop){gap:7px}.rf-veil h2{margin:0!important;font-size:28px;letter-spacing:3px;color:#fff!important}.rf-sub{font-size:14px;color:#c6d0f2;min-height:20px}.rf-sub b{color:#ffe28a}
.rf-cards{display:flex;gap:14px}.rf-card{position:relative;width:198px;min-height:262px;padding:14px 13px 11px;border:0;border-radius:18px;background:#161f48;color:#eaf0ff;font:14px/1.55 var(--font-body);display:flex;flex-direction:column;align-items:center;gap:5px;cursor:pointer;animation:rfup .42s both cubic-bezier(.2,1.2,.4,1);box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--c) 45%,transparent);transition:transform .14s,background .14s}
.rf-cards.n4 .rf-card{width:184px}.rf-cards.n5 .rf-card{width:162px;font-size:13px}.rf-card:hover,.rf-card:focus-visible{transform:translateY(-8px);background:#1f2a60;box-shadow:inset 0 0 0 3px var(--c),0 14px 30px rgba(0,0,0,.4);outline:0}
.rf-card .nm{font:23px/1.2 var(--font-display);color:#fff}.rf-card .fm{font-size:12px;font-weight:700;color:var(--c)}.rf-card .tx{flex:1;text-align:center}.rf-card .rs{width:100%;font-size:12px;color:#a9b6dd;border-top:1px solid rgba(255,255,255,.12);padding-top:6px;text-align:center}.rf-card .rs.hit{color:#ffe28a;font-weight:700}
.rf-lv{position:absolute;right:10px;top:10px;font-size:11px;font-weight:700;color:#1b1540;background:#fff3b8;border-radius:8px;padding:1px 7px}
.rf-box{width:660px;max-height:392px;padding:18px 20px;border-radius:20px;background:#131b3f;display:flex;gap:18px;animation:rfup .35s both;box-shadow:inset 0 0 0 2px rgba(255,255,255,.1)}.rf-box .r{flex:1;min-width:0;display:flex;flex-direction:column;gap:9px;justify-content:center}.rf-box p{margin:0!important;line-height:1.7;font-size:15px}.rf-art{flex:none;border-radius:16px;background:#0c1230}
.rf-opt{display:flex;flex-direction:column;gap:1px;text-align:left;width:100%;border:0;border-radius:13px;padding:8px 13px;background:#22306b;color:#fff;cursor:pointer;font:17px/1.3 var(--font-display)}.rf-opt span{font:12.5px/1.45 var(--font-body);color:#bccaf3}.rf-opt:hover:not(:disabled){background:#31438f}.rf-opt:disabled{opacity:.42;cursor:not-allowed}
.rf-shop{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;width:760px}.rf-good{border:0;border-radius:14px;background:#1a2450;color:#eaf0ff;padding:6px 9px;min-height:132px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:1px;font:12.5px/1.3 var(--font-body);cursor:pointer}.rf-good b{font:16px var(--font-display)}.rf-good .tx{flex:1;text-align:center;color:#c6d0f2}.rf-good .pr{color:#ffe28a;font-weight:700;font-size:14px}.rf-good:hover:not(:disabled){background:#2a3878}.rf-good:disabled{opacity:.4;cursor:not-allowed}
.rf-flash{position:absolute;left:0;right:0;top:188px;padding:12px 0 16px;background:rgba(6,8,22,.82);border-top:2px solid var(--c);border-bottom:2px solid var(--c);text-align:center;font:44px var(--font-display);letter-spacing:8px;color:var(--c);animation:rfres 1.7s both;z-index:9}.rf-flash div{font:15px var(--font-body);letter-spacing:1px;color:#fff;margin-top:6px}@keyframes rfres{0%{opacity:0;transform:scale(1.7)}18%{opacity:1;transform:scale(1)}78%{opacity:1}100%{opacity:0;transform:translateY(-16px)}}
.rf-fly{position:absolute;z-index:10;transition:all .55s cubic-bezier(.5,-.2,.5,1)}
#ui>.layer>.rf-tip,#ui>.layer>.rf-flash,#ui>.layer>.rf-fly,#ui>.layer>.rf-got{pointer-events:none} /* style.css gives every child of a layer its clicks back; these only show something */
.rf-got{position:absolute;left:0;right:0;top:66px;text-align:center;font:18px var(--font-display);color:#ffe28a;animation:rfres 2.2s both}
.rf-lob{position:absolute;inset:52px 0 0;display:flex;gap:12px;padding:12px 14px}.rf-lob .pane{border-radius:18px;background:rgba(12,17,42,.88);padding:11px 12px;display:flex;flex-direction:column;gap:7px;min-height:0}.rf-lob h4{margin:0!important;font-size:18px;color:#fff!important}
.rf-dep{display:flex;gap:9px;align-items:center;width:100%;text-align:left;border:0;border-radius:13px;padding:7px 10px;background:#1a2450;color:#eaf0ff;cursor:pointer;border-left:5px solid var(--c);font:12px/1.4 var(--font-body)}.rf-dep b{font:19px/1.2 var(--font-display);color:#fff;display:block}.rf-dep.on{background:#2b3a80;box-shadow:inset 0 0 0 2px var(--c)}.rf-dep:disabled{opacity:.42;cursor:not-allowed}
.rf-pick{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;overflow-y:auto;padding:2px;align-content:start}.rf-pk{border:0;border-radius:11px;background:#1a2450;color:#eaf0ff;padding:4px 2px;font:11.5px/1.3 var(--font-body);display:flex;flex-direction:column;align-items:center;cursor:pointer;min-width:0}.rf-pk .nm{max-width:100%;padding:0 2px;line-height:1.2;text-align:center;overflow-wrap:anywhere}.rf-pk.on{background:#33438a;box-shadow:inset 0 0 0 2px #ffd451}
.rf-m{display:flex;align-items:center;gap:8px;width:100%;border:0;text-align:left;border-radius:10px;padding:5px 9px;background:#1a2450;color:#eaf0ff;cursor:pointer;font:12px/1.35 var(--font-body)}.rf-m b{font:16px var(--font-display);min-width:36px}.rf-m span{flex:1}.rf-m em{font-style:normal;color:#ffe28a;font-weight:700}.rf-m.on{background:#6b2f3e;box-shadow:inset 0 0 0 2px #ff7a63}.rf-m:disabled{opacity:.42;cursor:not-allowed}
.rf-spec{display:grid;grid-template-columns:repeat(8,1fr);gap:7px}.rf-sp{display:flex;flex-direction:column;align-items:center;font-size:12px;cursor:help}
.rf-rec{display:flex;align-items:center;gap:9px;border-radius:12px;background:#1a2450;padding:5px 11px;font-size:13px}.rf-rec .sc{font:22px var(--font-display);color:#ffe28a;width:70px;text-align:right}
.rf-strip{position:absolute;right:16px;top:14px;max-width:318px;padding:7px 11px;border-radius:13px;background:rgba(8,12,32,.86);font-size:12px;line-height:1.5;text-align:right;color:#dfe7ff;pointer-events:auto}.rf-strip b{font:16px var(--font-display);color:#ffe28a}.rf-strip .g{display:flex;flex-wrap:wrap;justify-content:flex-end;margin-top:2px}
` }));
  }
  const btn = (text, on, cls, dis) => E('button', { class: 'btn small ' + (cls || ''), text, disabled: dis || null, onclick: on });
  const layer = () => V.layer || (V.layer = G.ui.layer('rift'));
  const wipe = () => { anims = []; tip(null); const l = layer(); l.innerHTML = ''; return l; };

  // ---------- tips ----------
  let tipEl = null;
  function tip(node, x, y, c) { if (tipEl) tipEl.remove(); tipEl = null; if (!node) return; tipEl = E('div', { class: 'rf-tip', style: `--c:${c || '#5fe0d0'}` }, node); layer().appendChild(tipEl); const h = tipEl.offsetHeight, w = 218; tipEl.style.left = G.clamp(x + 30 + w > 952 ? x - w - 30 : x + 30, 8, 952 - w) + 'px'; tipEl.style.top = G.clamp(y - h / 2, 56, 592 - h) + 'px'; }
  const boonTip = (id, l) => [E('div', {}, [E('b', { text: BY[id].n }), ' ', E('span', { class: 'm', text: BY[id].f.map((f) => FAM[f].n).join(' × ') + (l > 1 ? LL(' · 磨亮', ' · Polished') : '') })]), text(id, l)].concat(l < 2 ? [E('div', { class: 'm', text: LL('磨亮后：', 'Polished: ') + text(id, 2) })] : []);
  const hoverTip = (n, make, c) => { const show = () => { const r = n.getBoundingClientRect(), s = G.scale || 1, b = G.canvas.getBoundingClientRect(); tip(make(), (r.left - b.left + r.width / 2) / s, (r.top - b.top) / s - 40, c); }; n.addEventListener('pointerenter', show); n.addEventListener('pointerdown', show); n.addEventListener('pointerleave', () => tip(null)); return n; };
  const itemName = (id) => (G.ITEMS[id] ? G.ITEMS[id].name : id);
  function nodeTip(run, c, i, q) {
    const nd = run.map[c][i], done = run.path.some((p) => p[0] === c && p[1] === i), hide = mod(run, 'lost') && c > col(run) && !done, k = hide ? 'fog' : done ? kindOf(nd) : nd.k, out = [];
    out.push(E('div', { class: 'row', style: 'gap:7px' }, [E('b', { text: k === 'keeper' ? KEEPERS[run.d].name : KINDS[k].n }), nd.el && k !== 'fog' ? G.ui.elChip(nd.el) : null]));
    if (k === 'fight' || k === 'elite') { const f = foesAt(run, c, i); out.push(E('div', { class: 'rf-foes' }, f.map((m) => G.ui.monIcon(m.sp, 40)).concat(E('span', { class: 'm', text: f.map((m) => `${G.SPECIES[m.sp].name} Lv${m.lv}`).join(LL('、', ', ')) })))); }
    if (k === 'elite') out.push(E('div', { html: LL(`特质 <b style="font-size:15px;color:#ff9a86">${TRAITS[nd.trait].n}</b>　${TRAITS[nd.trait].d}`, `Quirk <b style="font-size:15px;color:#ff9a86">${TRAITS[nd.trait].n}</b>\u00a0\u00a0 ${TRAITS[nd.trait].d}`) }));
    if (k === 'keeper') { const K = KEEPERS[run.d]; out.push(E('div', { html: LL(`<b style="font-size:15px;color:#ffe28a">${K.rule}</b>　${K.d}`, `<b style="font-size:15px;color:#ffe28a">${K.rule}</b>\u00a0\u00a0 ${K.d}`) }), E('div', { class: 'm', text: K.tip })); } else out.push(E('div', { class: 'm', text: KINDS[k].d }));
    if (q) out.push(E('div', { class: 'go', text: q.cost ? LL(`没有路。花 ${q.cost} 隙光牵一条线过去`, `No path. Spend ${q.cost} Glints to string a line across`) : LL('点一下，走过去', 'Click to walk there') }));
    return out;
  }

  // ---------- the map screen ----------
  let kitSel = null;
  function hud(run) {
    const l = wipe(); V.mode = 'map'; V.run = run;
    l.appendChild(E('div', { class: 'rf-top' }, [
      E('h3', { text: DEPTHS[run.d].name }), E('span', { class: 'rf-pill', text: LL(`${Math.min(col(run), run.map.length)} / ${run.map.length} 步`, `Step ${Math.min(col(run), run.map.length)} / ${run.map.length}`) }),
      ...run.mods.map((id) => E('span', { class: 'rf-pill rf-mod', title: MB[id].d, text: MB[id].n })), run.omen ? E('span', { class: 'rf-pill rf-mod', style: 'background:rgba(255,212,81,.2);color:#ffe28a', title: LL('下一场战斗对手伤害 +15%，赢了得到 45 隙光', 'Foes deal +15% damage in the next battle; win to get 45 Glints'), text: LL('护送中', 'Escorting') }) : null,
      E('span', { class: 'sp' }), E('span', { class: 'rf-pill', title: LL('隙光：只在这次巡航里使用', 'Glints: usable only on this cruise') }, [E('i', { text: '◆' }), E('span', { class: 'rf-light', text: run.light })]), E('span', { class: 'rf-pill', title: LL('回到萤火号时带走的星币', 'Star Coins you take back to the Firefly') }, [E('i', { text: LL('星币', 'Coins') }), String(run.purse)]),
      btn(LL('怎么玩', 'Help'), help), Object.assign(btn(LL('先回萤火号，下次继续', 'Pause & Return'), pause, 'rf-pause'), { title: LL('巡航原样留着（Esc）', 'Keep this cruise as it is (Esc)') }), btn(LL('收灯离开', 'Leave'), () => leave(run), 'danger')]));
    { const top = l.querySelector('.rf-top'); if (top.scrollWidth > top.clientWidth) top.querySelector('.rf-pause').textContent = LL('先回去', 'Pause'); } // many troubles, little room
    const kit = Object.keys(run.bag).filter((id) => G.ITEMS[id]), can = (id, m) => { const it = G.ITEMS[id]; return it.kind === 'heal' ? m.hp > 0 && m.hp < mx(m) : it.kind === 'revive' ? m.hp <= 0 : it.kind === 'cure' ? m.hp > 0 && !!m.status : m.moves.some((v) => v.pp < G.MOVES[v.id].pp); };
    if (kitSel && !run.bag[kitSel]) kitSel = null;
    const team = E('div', { class: 'rf-team' }, run.team.map((m) => { const ok = kitSel && can(kitSel, m); return E('div', { class: 'rf-mon' + (m.hp > 0 ? '' : ' down') + (ok ? ' can' : ''), 'data-uid': m.uid, onclick: () => { if (ok && useKit(run, kitSel, m)) { sfx('heal'); commit(run); hud(run); resume(run); } } }, [G.ui.monIcon(m.sp, 48, look(m)), E('div', { class: 'nm', text: G.monName(m) }), G.ui.hpBar(m.hp, mx(m)), E('div', { class: 'st', style: m.status || m.hp <= 0 ? '' : 'color:#a9b6dd', text: m.hp <= 0 ? LL('倒下了', 'Down') : m.status ? G.Battle.STATUS[m.status].name : `${m.hp} / ${mx(m)}` })]); }));
    const bag = E('div', { class: 'rf-kit' }, [E('div', { class: 'h', text: kitSel ? LL('点一位伙伴使用', 'Choose a partner') : LL('补给', 'Supplies') })].concat(kit.slice(0, 4).map((id) => E('button', { class: kitSel === id ? 'on' : '', title: G.ITEMS[id].desc, onclick: () => { sfx('click'); kitSel = kitSel === id ? null : id; hud(run); resume(run); } }, [E('span', { text: itemName(id) }), E('b', { text: '×' + run.bag[id] })])), kit.length ? [] : [E('div', { class: 'h', text: LL('空空的', 'Empty') })]));
    const fams = E('div', { class: 'rf-boons' }, FAMS.map((f) => { const n = famCount(run, f), r = res(run, f), own = run.order.filter((id) => BY[id].f[0] === f), size = own.length > 4 ? 24 : 28;
      const head = hoverTip(E('div', { class: 't' }, [FAM[f].n, ...[1, 2, 3, 4].map((k) => E('span', { class: 'rf-pip' + (n >= k ? ' on' : '') + (k % 2 ? '' : ' k') }))]), () => [E('b', { text: FAM[f].n }), E('div', { text: FAM[f].d }), E('div', { class: r > 0 ? '' : 'm', text: LL('两枚：', 'Two: ') + FAM[f].r[0] }), E('div', { class: r > 1 ? '' : 'm', text: LL('四枚：', 'Four: ') + FAM[f].r[1] })], FAM[f].c);
      return E('div', { class: `rf-fam r${r}`, 'data-f': f, style: `--c:${FAM[f].c}` }, [head, E('div', { class: 'rf-gems' }, own.map((id) => hoverTip(gem(id, run.boons[id], size), () => boonTip(id, run.boons[id]), FAM[f].c)))]); }));
    l.appendChild(E('div', { class: 'rf-bot' }, [team, bag, fams])); return l;
  }
  const help = () => G.ui.modal({ title: LL('怎么在裂隙里走', 'How to Walk the Rift'), body: E('div', { class: 'col', style: 'gap:6px;line-height:1.75' }, [
    LL('沿着亮起的线，一步一步走到最右边的守门者面前。走过的路不能回头。', "Follow the lit lines, step by step, to the Gatekeeper at the far right. There's no turning back along the road."), LL('光只记得模样，所以进来的是伙伴们的映像：等级、模样都照这一层来。它们的伤和异常会一直带着走，出去以后，真正的伙伴毫发无伤。', "Light only remembers shapes, so it's your partners' Reflections that come in, with levels and forms set by the layer. Their wounds and status conditions stay with them the whole way. Outside, your real partners won't have a scratch."),
    LL('每赢一场，挑一枚裂光。裂光分六族，同族两枚、四枚会共鸣；有些裂光要两族各有两枚才会出现。', 'Choose a Riftlight after every win. They come in six families, and two or four of one family will resonate. Some appear only when you hold two each from two families.'), LL(`隙光可以在行商那里花，也可以花 ${THREAD} 点牵一条线，走到没有路的邻近节点。`, `Spend Glints at the Peddler, or spend ${THREAD} to string a line to a nearby stop no path leads to.`), LL('累了就点「先回萤火号，下次继续」，或者按 Esc：这次巡航原样留着，再点机库的裂隙就接着走。', 'When you\'re tired, press "Pause & Return" or Esc. The cruise stays just as it is, and clicking the Rift in the Hangar picks it up again.'), LL('伙伴全部倒下，巡航就结束，带回六成星币。收灯离开也会结束巡航，带回八成。', 'If all your partners go down, the cruise ends and you take back 60% of the Star Coins. If you leave, it also ends, and you take back 80%.')].map((t) => E('div', { text: '· ' + t }))), buttons: [{ label: LL('知道了', 'Got It'), primary: true, onClick: (c) => c() }] });
  // back to the ship with the run as it is; it is saved after every step, so nothing is lost and nothing is paid
  const pause = () => { if (V.land) V.land(); if (V.busy || V.mode !== 'map' || G.ui.isBlocking()) return; sfx('close'); G.save(); home(); };
  const leave = (run) => { if (V.walk) return; G.ui.confirm(LL(`现在收灯，带回 ${Math.round(run.purse * 0.8)} 星币（八成）。这次巡航就到这里？`, `Put out the lamp now and take back ${Math.round(run.purse * 0.8)} Star Coins (80%). Does this cruise end here?`), () => over(run, 'leave')); };

  // after any change: show what is waiting, or let the player choose a way
  function resume(run) { const p = run.pend; if (!p) return; ({ boon: boonView, chest: chestView, event: eventView, shop: shopView, rest: restView, battle: battleView, end: () => over(run, 'win') })[p.k](run, p); }
  function show(run) { V.hover = null; hud(run); resume(run); }
  const veil = (kids) => { const v = E('div', { class: 'rf-veil' }, kids); layer().appendChild(v); return v; };
  const clearVeil = () => layer().querySelectorAll('.rf-veil').forEach((v) => v.remove());
  function play(run, got) { show(run); if (got && got.how !== 'keeper') layer().appendChild(E('div', { class: 'rf-got', text: LL(`隙光 +${got.light}　星币 +${got.coins}`, `Glints +${got.light} · Coins +${got.coins}`) })); }

  function walkTo(i) {
    const run = V.run; if (V.walk || run.pend || G.ui.isBlocking()) return; const q = choices(run).find((x) => x.i === i); if (!q) return;
    const go = () => { const had = run.light, k0 = run.at; step(run, i); commit(run); tip(null); V.hover = null; sfx('warp'); const p = run.pend; run.pend = null; hud(run); run.pend = p; V.walk = { t: 0, dur: k0 ? 0.95 : 0.8, then: () => { V.walk = null; sfx('step'); if (p.k === 'battle') { V.flash = 1; setTimeout(() => { if (V.run === run && G.sceneName === 'rift') beginFight(run); }, 330); } else resume(run); } }; if (run.light !== had) commit(run); };
    if (q.cost) G.ui.confirm(LL(`这里没有路。花 ${q.cost} 隙光，牵一条线过去？`, `There's no path here. Spend ${q.cost} Glints to string a line across?`), go); else go();
  }

  // ---------- boons ----------
  function lightUp(run, lit) { if (!lit.length) return; const f = lit[0], r = res(run, f); V.ring = { t: 0, c: FAM[f].c }; sfx('evolve'); const n = E('div', { class: 'rf-flash', style: LL(`--c:${FAM[f].c}`, `--c:${FAM[f].c};font-size:34px;letter-spacing:2px`) }, [LL(`${FAM[f].n} · ${r > 1 ? '四重' : '二重'}共鸣`, `${FAM[f].n} · ${r > 1 ? 'Fourfold' : 'Twofold'} Resonance`), E('div', { text: FAM[f].r[r - 1] })]); layer().appendChild(n); setTimeout(() => n.remove(), 1750); }
  function boonCards(run, offer0, done) {
    const cards = offer0.map((o, k) => { const b = BY[o.id], c = FAM[b.f[0]].c, up2 = run.boons[o.id] === 1, f = b.f[0], n = famCount(run, f), nx = up2 ? 0 : n + 1;
      const card = E('button', { class: 'rf-card', 'data-id': o.id, style: `--c:${c};animation-delay:${k * 0.09}s`, onclick: () => {
        if (V.busy) return; V.busy = true; sfx('buff'); const s = G.scale || 1, B = G.canvas.getBoundingClientRect(), g = card.querySelector('.rf-gem').getBoundingClientRect(), t = layer().querySelector(`.rf-fam[data-f=${f}] .rf-gems`).getBoundingClientRect();
        const fly = gem(o.id, o.l, 74); fly.classList.add('rf-fly'); fly.style.left = (g.left - B.left) / s + 'px'; fly.style.top = (g.top - B.top) / s + 'px'; layer().appendChild(fly); clearVeil(); void fly.offsetWidth; fly.style.left = (t.left - B.left) / s + 10 + 'px'; fly.style.top = (t.top - B.top) / s - 16 + 'px'; fly.style.transform = 'scale(.42)';
        const land = () => { if (V.land !== land) return; V.land = null; V.busy = false; const lit = take(run, o.id, o.l); done(); lightUp(run, lit); }; V.land = land; setTimeout(land, 560); } }, [
        o.l > 1 ? E('span', { class: 'rf-lv', text: up2 ? LL('磨亮它', 'Polish it') : LL('磨亮', 'Polished') }) : null, gem(o.id, o.l, 74), E('div', { class: 'nm', text: b.n }), E('div', { class: 'fm', text: b.f.map((q) => FAM[q].n).join(' × ') }), E('div', { class: 'tx', text: text(o.id, o.l) }),
        E('div', { class: 'rs' + (nx === 2 || nx === 4 ? ' hit' : ''), text: up2 ? LL(`现在：${text(o.id, 1)}`, `Now: ${text(o.id, 1)}`) : nx === 2 || nx === 4 ? LL(`点亮${FAM[f].n}${nx === 4 ? '四重' : '二重'}共鸣！`, `${nx === 4 ? 'Fourfold' : 'Twofold'} ${FAM[f].n} Resonance lit!`) : LL(`${FAM[f].n} ${n} 枚 → ${nx} 枚`, `${FAM[f].n} ${n} → ${nx}`) })]); return card; });
    return E('div', { class: 'rf-cards n' + cards.length }, cards);
  }
  function boonView(run, p) {
    const done = () => { run.pend = null; commit(run); show(run); };
    veil([E('h2', { text: p.why === 'start' ? LL('带上第一枚裂光', 'Take Your First Riftlight') : p.why === 'elite' || p.why === 'mirror' ? LL('挑一枚磨亮的裂光', 'Choose a Polished Riftlight') : LL('挑一枚裂光', 'Choose a Riftlight') }), E('div', { class: 'rf-sub', html: p.why === 'start' && run.gift ? LL(`瓶子漂到了你手里：<b>隙光 +${run.gift}</b>`, `The bottle has drifted into your hands: <b>Glints +${run.gift}</b>`) : p.why === 'start' ? LL('它只属于这一次巡航。同一族的裂光聚在一起，会互相点亮。', 'It belongs to this cruise alone. Riftlights of the same family light each other up.') : '' }), boonCards(run, p.offer, done),
      btn(LL(`都不要，换 ${SKIP} 隙光`, `Skip for ${SKIP} Glints`), () => { if (V.busy) return; sfx('coin'); skipBoon(run); commit(run); show(run); })]);
  }
  function chestView(run, p) {
    if (!p.open) { veil([E('h2', { text: LL('沉光匣', 'Sunken Light Casket') }), E('div', { class: 'rf-box' }, [Object.assign(live(190, 190, (c, t) => { const g = c.createRadialGradient(0, 0, 6, 0, 0, 90); g.addColorStop(0, `rgba(255,225,130,${0.5 + 0.2 * Math.sin(t * 2)})`); g.addColorStop(1, 'rgba(255,225,130,0)'); c.fillStyle = g; c.fillRect(-95, -95, 190, 190); c.fillStyle = '#a97e50'; c.fillRect(-52, 0, 104, 48); poly(c, [[-52, -6], [-42, -44], [42, -44], [52, -6]]); c.fillStyle = '#c79a63'; c.fill(); c.fillStyle = '#fff3b8'; c.fillRect(-52, -6, 104, 6); c.fillStyle = '#ffd451'; c.fillRect(-9, -8, 18, 22); c.fillStyle = '#4d3527'; c.fillRect(-2.5, 0, 5, 9); }), { className: 'rf-art' }), E('div', { class: 'r' }, [E('p', { text: LL('匣子沉在碎石里，不知道等了多久。锁早就锈断了，盖子却关得好好的，像在替谁保管。', "The casket has sunk into the rubble, and there's no telling how long it has waited. The lock rusted through long ago, but the lid is neatly shut, as if it were keeping something for someone.") }), E('button', { class: 'rf-opt', onclick: () => { sfx('coin'); p.open = 1; run.light += p.light; addKit(run, p.item, 1); commit(run); show(run); } }, [LL('打开', 'Open'), E('span', { text: LL(`隙光 +${p.light}，${itemName(p.item)} ×1，再挑一枚裂光`, `Glints +${p.light}, ${itemName(p.item)} ×1, and choose a Riftlight`) })])])])]); return; }
    const done = () => { run.pend = null; commit(run); show(run); };
    veil([E('h2', { text: LL('匣子里的旧光', 'Old Light in the Casket') }), E('div', { class: 'rf-sub', html: LL(`<b>隙光 +${p.light}</b>　<b>${itemName(p.item)} ×1</b>`, `<b>Glints +${p.light}</b>\u00a0\u00a0 <b>${itemName(p.item)} ×1</b>`) }), boonCards(run, p.offer, done), btn(LL(`都不要，换 ${SKIP} 隙光`, `Skip for ${SKIP} Glints`), () => { if (V.busy) return; skipBoon(run); commit(run); show(run); })]);
  }

  // ---------- sights, rest, trader ----------
  function eventView(run, p) {
    const e = EV[p.id], art = Object.assign(live(190, 190, (c, t) => SIGHT[e.id](c, t)), { className: 'rf-art' });
    const say = (t) => { clearVeil(); veil([E('h2', { text: e.n }), E('div', { class: 'rf-box' }, [Object.assign(live(190, 190, (c, q) => SIGHT[e.id](c, q)), { className: 'rf-art' }), E('div', { class: 'r' }, [E('p', { text: t }), E('button', { class: 'rf-opt', text: LL('继续走', 'Walk on'), onclick: () => { sfx('click'); if (run.pend && run.pend.k === 'battle') { hud(run); beginFight(run); } else show(run); } })])])]); };
    veil([E('h2', { text: e.n }), E('div', { class: 'rf-box' }, [art, E('div', { class: 'r' }, [E('p', { text: e.d }), ...e.o.map((o, i) => E('button', { class: 'rf-opt', disabled: o.cost && run.light < o.cost ? true : null, onclick: () => { sfx('click'); const had = FAMS.map((f) => res(run, f)), t = choose(run, i); if (t == null) return; commit(run); hud(run); say(t); lightUp(run, FAMS.filter((f, k) => res(run, f) > had[k])); } }, [o.t, E('span', { text: o.h })]))])])]);
  }
  function polishPick(run, on) { let m; const l = polishable(run); m = G.ui.modal({ title: LL('磨亮哪一枚？', 'Polish which one?'), wide: true, body: E('div', { class: 'grid3 rf-pol' }, l.map((id) => E('button', { class: 'card', 'data-id': id, style: 'display:flex;gap:10px;text-align:left;cursor:pointer;align-items:center;color:inherit;font:13px/1.5 var(--font-body)', onclick: () => { m.close(); on(id); } }, [gem(id, 2, 46), E('div', {}, [E('b', { style: `color:${FAM[BY[id].f[0]].c}`, text: BY[id].n }), E('div', { text: text(id, 2) })])]))) }); }
  function restView(run) {
    const cold = mod(run, 'cold'), l = polishable(run), go = (how, id) => { if (rest(run, how, id)) { sfx(how === 'sleep' ? 'heal' : how === 'polish' ? 'evolve' : 'coin'); commit(run); show(run); } };
    veil([E('h2', { text: LL('歇脚处', 'Rest Stop') }), E('div', { class: 'rf-box' }, [Object.assign(live(190, 190, (c, t) => { SIGHT.camp(c, t, 1); run.team.forEach((m, i) => G.drawCreature(c, m.sp, [-62, 0, 62][i], [70, 82, 70][i], 34, { flip: i < 1, t: t + i, noShadow: true, ...look(m) })); }), { className: 'rf-art' }), E('div', { class: 'r' }, [E('p', { text: LL('岩壁在这里凹进去一块，正好挡风。火不大，够三个人围着。', "The rock wall curves in here, just enough to keep off the wind. The fire isn't big. It will do for three.") }),
      E('button', { class: 'rf-opt', onclick: () => go('sleep') }, [LL('睡一觉', 'Get some sleep'), E('span', { text: LL(`全队恢复 ${cold ? 20 : 40}% 体力，倒下的醒来，解除异常，技能次数恢复一半`, `The team recovers ${cold ? 20 : 40}% HP, downed partners wake, status conditions clear, and half of all move uses return`) })]),
      E('button', { class: 'rf-opt', disabled: l.length ? null : true, onclick: () => polishPick(run, (id) => go('polish', id)) }, [LL('借火磨光', 'Polish by the fire'), E('span', { text: l.length ? LL('挑一枚裂光磨亮，它的效果会变强', 'Polish one Riftlight to make its effect stronger') : LL('还没有可以磨的裂光', 'No Riftlights left to polish') })]),
      E('button', { class: 'rf-opt', onclick: () => go('light') }, [LL('守夜', 'Keep watch'), E('span', { text: LL('收集火星：隙光 +22', 'Gather sparks: Glints +22') })])])])]);
  }
  function shopView(run, p) {
    const again = () => { commit(run); show(run); };
    veil([E('h2', { style: 'font-size:24px', text: LL('行商', 'Peddler') }), E('div', { class: 'rf-sub', text: LL('「都是别人走丢的东西。别问是谁的。」', '"It\'s all things other people lost. Don\'t ask whose."') }), E('div', { class: 'rf-shop' }, p.stock.map((o, i) => { const pr = cost(run, o.p), b = o.t === 'boon', have = b && run.boons[o.id] >= o.l, no = o.sold || have || run.light < pr || (o.t === 'polish' && !polishable(run).length);
      return E('button', { class: 'rf-good', 'data-t': o.t, disabled: no ? true : null, onclick: () => { const lit = FAMS.map((f) => res(run, f)); if (o.t === 'polish') { polishPick(run, (id) => { if (buy(run, i, id)) { sfx('evolve'); again(); } }); return; } if (buy(run, i)) { sfx('coin'); again(); lightUp(run, FAMS.filter((f, k) => res(run, f) > lit[k])); } } }, [
        b ? gem(o.id, o.l, 36) : cv(36, 40, (c) => { c.translate(18, 20); c.scale(0.86, 0.86); if (o.t === 'heal') { c.scale(0.24, 0.24); SIGHT.camp(c, 1, 1); } else if (o.t === 'polish') { poly(c, [[0, -17], [5, -5], [17, 0], [5, 5], [0, 17], [-5, 5], [-17, 0], [-5, -5]]); c.fillStyle = '#fff3b8'; c.fill(); } else { const k = G.ITEMS[o.id].kind; c.fillStyle = k === 'revive' ? '#ffd451' : k === 'cure' ? '#9fe4ff' : k === 'pp' ? '#c9a2ff' : '#7fe8b0'; c.beginPath(); c.roundRect(-10, -9, 20, 25, 6); c.fill(); c.fillRect(-5, -16, 10, 6); c.fillStyle = '#0c1230'; c.fillRect(-6, 1, 12, 3); if (k === 'heal') c.fillRect(-1.5, -4, 3, 13); } }),
        E('b', { text: b ? BY[o.id].n : o.t === 'heal' ? LL('热汤', 'Hot Soup') : o.t === 'polish' ? LL('磨石', 'Whetstone') : itemName(o.id) }), E('div', { class: 'tx', text: b ? text(o.id, o.l) : o.t === 'heal' ? LL('全队恢复 30% 体力', 'The team recovers 30% HP') : o.t === 'polish' ? LL('挑一枚裂光磨亮', 'Choose a Riftlight to polish') : G.ITEMS[o.id].desc }), E('div', { class: 'pr', text: o.sold ? LL('卖掉了', 'Sold') : have ? LL('已经有了', 'Already yours') : `◆ ${pr}` })]); })), btn(LL('继续走', 'Walk On'), () => { run.pend = null; commit(run); show(run); }, 'primary')]);
  }
  // only seen after a reload in the middle of a fight: the fight starts over from its first turn
  function battleView(run) { if (run.pre) { run.team = clone(run.pre.team); run.bag = clone(run.pre.bag); run.light = run.pre.light; delete run.pre; hud(run); } veil([E('div', { class: 'rf-box', style: 'width:400px;flex-direction:column;align-items:center;gap:10px;box-sizing:border-box' }, [E('h2', { text: LL('对手还在前面', 'Your Foe Is Still Ahead') }), E('div', { class: 'rf-sub', text: LL('上一次在战斗里停下了。这一场从头开始。', 'You stopped in the middle of a battle last time. It starts over from the beginning.') }), btn(LL('迎上去', 'Face It'), () => beginFight(run), 'primary')])]); }

  // ---------- the end of a run ----------
  function sumView(o) {
    const l = wipe(); V.mode = 'sum'; V.sum = o; V.d = o.d; sfx(o.how === 'win' ? 'win' : 'close'); const head = o.how === 'win' ? LL('走出来了', 'You Walked Out') : o.how === 'leave' ? LL('收灯回家', 'Lamp Out, Homeward Bound') : LL('灯灭了，路还在', "The Lamp Is Out. The Road Isn't."), row = (a, b) => E('div', { style: 'display:flex;justify-content:space-between;gap:20px' }, [E('span', { style: 'color:#a9b6dd', text: a }), E('b', { class: 'num', text: b })]);
    l.appendChild(E('div', { class: 'rf-veil rf-sum', style: 'inset:0;background:rgba(6,8,22,.5)' }, [E('h2', { style: 'font-size:38px', text: head }), E('div', { class: 'rf-sub', text: o.how === 'win' ? LL(`${KEEPERS[o.d].name}让开了路。${DEPTHS[o.d].name}记住了你的脚步。`, `${KEEPERS[o.d].name} steps aside. ${DEPTHS[o.d].name} will remember your footsteps.`) : o.how === 'leave' ? LL('走得回来，也是本事。', 'Knowing when to walk back is a skill, too.') : LL('映像散了，真正的伙伴在萤火号上打了个喷嚏。它们都没有受伤。', 'The Reflections scatter. Aboard the Firefly, your real partners sneeze. Not one of them is hurt.') }),
      E('div', { class: 'rf-box', style: 'width:760px' }, [E('div', { style: 'width:250px;display:flex;flex-direction:column;gap:6px;font-size:14px' }, [E('div', { style: 'font:46px/1 var(--font-display);color:#ffe28a', text: o.score }), E('div', { style: 'color:#a9b6dd;margin-bottom:4px', text: o.record ? LL('新的最高记录！', 'A new best score!') : LL('巡航分数', 'Cruise score') }), row(LL('走到', 'Reached'), `${DEPTHS[o.d].name} ${o.at} / ${o.cols}`), row(LL('战斗', 'Battles'), LL(`${o.st.fights} 场（精锐 ${o.st.elite}）`, `${o.st.fights} (elite: ${o.st.elite})`)), row(LL('击倒', 'Foes downed'), o.st.ko), row(LL('牵过的线', 'Lines strung'), o.st.bent), row(LL('带回星币', 'Star Coins'), `+${o.coins}`)]),
        E('div', { class: 'r', style: 'justify-content:flex-start' }, [E('div', { style: 'display:flex;gap:6px' }, o.team.map((m) => G.ui.monIcon(m.sp, 62, look(m)))), E('div', { style: 'color:#a9b6dd;font-size:13px', text: o.boons.length ? LL(`这次的裂光（${o.boons.length}）`, `Riftlights this time (${o.boons.length})`) : LL('还没有拿到裂光', 'No Riftlights yet') }), E('div', { style: 'display:flex;flex-wrap:wrap;gap:3px' }, o.boons.map(([id, lv]) => hoverTip(gem(id, lv, 36), () => boonTip(id, lv), FAM[BY[id].f[0]].c))),
          o.gifts.length ? E('div', { style: 'color:#ffe28a;line-height:1.7', text: LL('第一次走通：', 'First time through: ') + o.gifts.join(LL('、', ', ')) }) : null, o.next != null ? E('div', { style: `color:${DEPTHS[o.next].c[2]};font-weight:700`, text: LL(`更深处打开了：${DEPTHS[o.next].name}`, `Deeper still, now open: ${DEPTHS[o.next].name}`) }) : null])]),
      E('div', { class: 'row' }, [btn(LL('再走一次', 'Go Again'), () => lobby(), 'primary'), btn(LL('回萤火号', 'To the Firefly'), home)])]));
  }
  const home = () => G.go('ship', { room: 'hangar' });

  // ---------- the gate: depth, team, trouble ----------
  function lobby(tab) {
    const s = st(), l = wipe(); V.mode = 'lobby'; V.run = null; V.tab = tab || 'go'; const rost = roster(), all = rost.map((m) => m.uid);
    V.team = V.team.filter((u) => all.includes(u)); if (!V.team.length) V.team = rost.slice(0, 3).map((m) => m.uid); if (!open4(V.d)) V.d = 0; const free = cleared(0) > 0; if (!free) V.mods = [];
    const tabs = [['go', LL('出发', 'Set Off')], ['spec', LL('裂光谱', 'Riftlights')], ['rec', LL('记录', 'Records')], ['lamp', LL('灯与称号', 'Titles')]];
    l.appendChild(E('div', { class: 'rf-top' }, [E('h3', { text: LL('裂隙巡航', 'Rift Cruise') }), s.title ? E('span', { class: 'rf-pill', style: 'color:#ffe28a', text: LL(s.title, titleEn(s.title)) }) : null, E('span', { class: 'sp' }), ...tabs.map(([id, t]) => btn(t, () => lobby(id), V.tab === id ? 'primary' : '')), E('span', { style: 'width:10px' }), btn(LL('怎么玩', 'Help'), help), btn(LL('回萤火号', 'To Ship'), home)]));
    const D = DEPTHS[V.d], box = E('div', { class: 'rf-lob' }); l.appendChild(box);
    if (V.tab === 'go') {
      box.appendChild(E('div', { class: 'pane', style: 'width:252px' }, [E('h4', { text: LL('走多深', 'How Deep?') }), ...DEPTHS.map((q, d) => E('button', { class: 'rf-dep' + (d === V.d ? ' on' : ''), 'data-d': d, style: `--c:${q.c[2]}`, disabled: open4(d) ? null : true, onclick: () => { sfx('click'); V.d = d; lobby(); } }, [E('div', {}, [E('b', { text: q.name }), open4(d) ? LL(`Lv.${q.lv} · ${q.cols + 1} 步${s.clears[d] ? ` · 走通 ${s.clears[d]} 次` : ''}`, `Lv.${q.lv} · ${q.cols + 1} steps${s.clears[d] ? ` · cleared ×${s.clears[d]}` : ''}`) : LL(`走通${DEPTHS[d - 1].name}后打开`, `Clear ${DEPTHS[d - 1].name} to open`)])])), E('div', { style: 'font-size:12.5px;color:#c6d0f2;line-height:1.6;margin-top:auto', text: D.say }), E('div', { style: 'font-size:12px;color:#a9b6dd;line-height:1.55', html: LL(`守门者 <b style="color:#ffe28a">${KEEPERS[V.d].name}</b>　${KEEPERS[V.d].d}`, `Gatekeeper <b style="color:#ffe28a">${KEEPERS[V.d].name}</b>\u00a0\u00a0 ${KEEPERS[V.d].d}`) })]));
      const chosen = V.team.map((u) => rost.find((m) => m.uid === u)).filter(Boolean);
      box.appendChild(E('div', { class: 'pane', style: 'flex:1' }, [E('h4', { text: LL(`谁一起去（${chosen.length} / 3）`, `Who's Coming? (${chosen.length} / 3)`) }), E('div', { style: 'display:flex;gap:8px;height:104px' }, [0, 1, 2].map((i) => { const m = chosen[i]; if (!m) return E('div', { class: 'rf-mon', style: 'flex:1;justify-content:center;color:#7d8abb', text: LL('空位', 'Empty') }); const c = copyOf(m, D.lv); return E('div', { class: 'rf-mon', style: 'flex:1' }, [G.ui.monIcon(c.sp, 54, look(m)), E('div', { class: 'nm', text: G.monName(c) }), E('div', { class: 'st', style: 'color:#a9b6dd', text: LL(`映像 Lv.${D.lv}`, `Reflection Lv.${D.lv}`) })]); })),
        E('div', { style: 'font-size:12px;color:#a9b6dd', text: LL('进去的是映像：等级和模样都照这一层来，太小的会长大，太大的会变回从前。', "It's their Reflections that go in. Levels and forms follow the layer: the little ones grow up, and the big ones go back to what they used to be.") }),
        E('div', { class: 'rf-pick' }, rost.map((m) => E('button', { class: 'rf-pk' + (V.team.includes(m.uid) ? ' on' : ''), 'data-uid': m.uid, onclick: () => { sfx('click'); const i = V.team.indexOf(m.uid); if (i >= 0) V.team.splice(i, 1); else { if (V.team.length >= 3) V.team.shift(); V.team.push(m.uid); } const y = box.querySelector('.rf-pick').scrollTop; const keep = V.team.slice(); lobby(); if (!keep.length) V.team = []; layer().querySelector('.rf-pick').scrollTop = y; } }, [G.ui.monIcon(m.sp, 42, look(m)), E('div', { class: 'nm', text: G.monName(m) }), E('div', { style: 'color:#a9b6dd', text: m.loan ? LL('借用', 'On loan') : 'Lv.' + m.lv })])))]));
      const k = 1 + V.mods.reduce((a, id) => a + MB[id].k, 0);
      box.appendChild(E('div', { class: 'pane', style: 'width:262px' }, [E('h4', { text: LL('自找麻烦', 'Asking for Trouble') }), E('div', { style: 'font-size:12px;color:#a9b6dd', text: free ? LL('打开得越多，星币和分数越高。', 'The more you turn on, the more Star Coins and score you earn.') : LL('走通一次浅隙后可以打开。', 'Clear the Shallow Rift once to use these.') }), ...MODS.map((m) => E('button', { class: 'rf-m' + (V.mods.includes(m.id) ? ' on' : ''), 'data-m': m.id, disabled: free ? null : true, onclick: () => { sfx('click'); V.mods = V.mods.includes(m.id) ? V.mods.filter((x) => x !== m.id) : V.mods.concat(m.id); lobby(); } }, [E('b', { text: m.n }), E('span', { text: m.d }), E('em', { text: `+${Math.round(m.k * 100)}%` })])), E('div', { style: 'margin-top:auto;text-align:center;color:#ffe28a;font:19px var(--font-display)', text: LL(`收获 ×${k.toFixed(2)}`, `Rewards ×${k.toFixed(2)}`) }),
        E('button', { class: 'btn primary rf-go', disabled: chosen.length ? null : true, text: s.run ? LL('放弃旧的，重新出发', 'Drop the Old One, Start Anew') : LL('走进裂隙', 'Enter the Rift'), onclick: () => { const run = newRun(V.d, chosen, V.mods); commit(run); sfx('warp'); V.flash = 0.7; show(run); } }), s.run ? E('button', { class: 'btn rf-cont', text: LL('继续上次的巡航', 'Resume Last Cruise'), onclick: () => show(s.run) }) : null]));
    } else if (V.tab === 'spec') {
      const n = Object.keys(s.seen).length; box.appendChild(E('div', { class: 'pane', style: 'flex:1' }, [E('h4', { text: LL(`裂光谱 ${n} / ${BOONS.length}`, `Riftlight Chart ${n} / ${BOONS.length}`) }), E('div', { class: 'scroll', style: 'max-height:470px' }, FAMS.concat('mix').map((f) => E('div', { style: 'margin-bottom:9px' }, [E('div', { style: `font-size:13px;color:${f === 'mix' ? '#eaf0ff' : FAM[f].c};margin-bottom:3px`, html: f === 'mix' ? LL('<b>交织</b>　两族各有两枚时才会出现', '<b>Interwoven</b>\u00a0\u00a0 Appear only when you hold two each from two families') : LL(`<b>${FAM[f].n}</b>　${FAM[f].d}　<span style="color:#a9b6dd">两枚：${FAM[f].r[0]}　四枚：${FAM[f].r[1]}</span>`, `<b>${FAM[f].n}</b>\u00a0\u00a0 ${FAM[f].d}\u00a0\u00a0 <span style="color:#a9b6dd">Two: ${FAM[f].r[0]}\u00a0\u00a0 Four: ${FAM[f].r[1]}</span>`) }), E('div', { class: 'rf-spec' }, BOONS.filter((b) => (f === 'mix' ? b.f.length > 1 : b.f.length < 2 && b.f[0] === f)).map((b) => { const h = s.seen[b.id]; return hoverTip(E('div', { class: 'rf-sp' }, [gem(b.id, 1, 42, !h), h ? b.n : LL('？？？', '???')]), () => (h ? boonTip(b.id, 1) : [E('b', { text: LL('还没有遇到', 'Not found yet') }), E('div', { class: 'm', text: b.f.map((q) => FAM[q].n).join(' × ') })]), FAM[b.f[0]].c); }))])))]));
    } else if (V.tab === 'rec') {
      box.appendChild(E('div', { class: 'pane', style: 'flex:1' }, [E('h4', { text: LL('走得最远的几次', 'Farthest Cruises') }), E('div', { style: 'display:flex;gap:8px;font-size:13px' }, DEPTHS.map((q, d) => E('span', { class: 'rf-pill', style: `color:${q.c[2]}`, text: `${q.name} ${s.best[d] || '—'}` }))), E('div', { class: 'scroll col', style: 'gap:6px;max-height:416px' }, s.board.length ? s.board.map((b, i) => E('div', { class: 'rf-rec' }, [E('b', { style: 'width:20px;color:#a9b6dd', text: i + 1 }), E('span', { class: 'sc', text: b.s }), E('span', { style: `width:104px;color:${DEPTHS[b.d].c[2]}`, text: `${DEPTHS[b.d].name} ${b.w ? LL('走通', 'clear') : `${b.c}/${b.n}`}` }), ...b.t.filter((m) => G.SPECIES[m.sp]).map((m) => G.ui.monIcon(m.sp, 36, look(m))), E('span', { style: 'display:flex;flex:1;flex-wrap:wrap' }, b.b.filter(([id]) => BY[id]).map(([id, lv]) => hoverTip(gem(id, lv, 23), () => boonTip(id, lv), FAM[BY[id].f[0]].c))), E('span', { style: 'color:#ffb7a6;font-size:12px;max-width:120px', text: b.m.map((id) => (MB[id] ? MB[id].n : '')).join(' ') })])) : E('div', { class: 'muted', style: 'padding:30px;text-align:center', text: LL('石壁还是干净的。走一次，就有第一行。', 'The wall is still clean. Walk once, and it will have a first line.') }))]));
    } else {
      box.appendChild(E('div', { class: 'pane', style: 'flex:1' }, [E('h4', { text: LL('灯色', 'Lamp Color') }), E('div', { style: 'font-size:13px;color:#a9b6dd', text: LL('你在裂隙里提的那盏灯，也是走过的路的颜色。', "The lamp you carry in the rift. Its color comes from the roads you've walked.") }), E('div', { class: 'row', style: 'gap:10px' }, Object.keys(LAMPS).map((id) => { const h = s.lamps.includes(id); return E('button', { class: 'rf-pk rf-lamp' + (s.lamp === id ? ' on' : ''), 'data-l': id, style: 'width:98px;padding:8px', disabled: h ? null : true, onclick: () => { s.lamp = id; G.save(); sfx('click'); lobby('lamp'); } }, [cv(44, 48, (c) => { c.translate(22, 24); c.globalAlpha = h ? 1 : 0.25; poly(c, [[0, -18], [11, 0], [0, 18], [-11, 0]]); c.fillStyle = LAMPS[id][1]; c.fill(); poly(c, [[0, -9], [5, 0], [0, 9], [-5, 0]]); c.fillStyle = '#fff'; c.fill(); }), h ? LAMPS[id][0] : id === 'white' ? LL('带四种麻烦', 'Four troubles at once') : LL(`走通${DEPTHS[FIRST.findIndex((q) => q.lamp === id)].name}`, `Clear ${DEPTHS[FIRST.findIndex((q) => q.lamp === id)].name}`)]); })),
        E('h4', { style: 'margin-top:12px!important', text: LL('称号', 'Title') }), E('div', { class: 'row' }, s.titles.length ? s.titles.map((t) => btn(LL(t, titleEn(t)), () => { s.title = t; G.save(); lobby('lamp'); }, s.title === t ? 'primary' : '')) : [E('span', { class: 'muted', text: LL('每走通一层，会得到一个。', "You'll get one for each layer you clear.") })])]));
    }
  }

  // ---------- scene ----------
  const hit = (x, y) => { const run = V.run; if (!run || V.mode !== 'map' || V.walk || run.pend) return null; const pick = choices(run), n = run.map.length - 1; if (Math.abs(x - KX) < 74 && y > 180 && y < 400) return { c: n, i: 0, ok: pick.length && col(run) === n ? { i: 0, cost: 0 } : null }; let best = null, bd = 25; run.map.forEach((cl, c) => { if (c < n) cl.forEach((_, i) => { const p = posOf(run, c, i), d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = { c, i }; } }); }); if (!best) return null; const q = best.c === col(run) && pick.find((z) => z.i === best.i); return Object.assign(best, { ok: q || null, cost: q ? q.cost : 0 }); };
  function aim(h) { const same = V.hover && h && V.hover.c === h.c && V.hover.i === h.i; if (same) return; if (!h && !V.hover) return; V.hover = h; if (G.canvas) G.canvas.style.cursor = h && h.ok ? 'pointer' : ''; if (!h) { tip(null); return; } const p = h.c === V.run.map.length - 1 ? { x: KX - 60, y: KY } : posOf(V.run, h.c, h.i), nd = V.run.map[h.c][h.i]; tip(nodeTip(V.run, h.c, h.i, h.ok), p.x, p.y, nodeCol(nd, nd.k)); }
  G.scenes.rift = {
    enter(p) { css(); V.layer = null; V.walk = null; V.busy = false; V.land = null; V.hover = null; V.ring = null; V.flash = Math.max(V.flash, 0.4); G.hud.hide(); G.audio.music('tower'); const s = st(); if (p && p.sum) { const o = p.sum; p.sum = null; sumView(o); } else if (p && p.run) { const r = p.run; p.run = null; show(r); } else if (onStage) { wipe(); V.mode = 'map'; V.run = onStage; } else if (p && p.go && s.run) show(s.run); else lobby(p && p.tab); },
    exit() { G.ui.removeLayer('rift'); V.layer = null; anims = []; tipEl = null; if (G.canvas) G.canvas.style.cursor = ''; },
    update(dt) { V.t += dt; V.flash = Math.max(0, V.flash - dt * 1.7); if (V.ring && (V.ring.t += dt) > 1.1) V.ring = null; const w = V.walk; if (w && (w.t += dt) >= w.dur) w.then();
      for (const a of anims) if (a.n.isConnected) { a.c.setTransform(2, 0, 0, 2, 0, 0); a.c.clearRect(0, 0, a.w, a.h); a.c.save(); a.c.translate(a.w / 2, a.h / 2); a.draw(a.c, V.t); a.c.restore(); } },
    draw(ctx) { const t = V.t; if (V.mode === 'map' && V.run) drawMap(ctx, t); else { drawGorge(ctx, V.d, t, 0.3); const K = KEEPERS[V.d]; if (V.mode === 'lobby' && V.tab !== 'go') { ctx.save(); ctx.globalAlpha = 0.5; G.drawCreature(ctx, K.sp, 480, 470, 260, { t, noShadow: true }); ctx.restore(); } }
      if (V.flash > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, V.flash); ctx.fillStyle = V.mode === 'map' && V.run ? DEPTHS[V.run.d].c[2] : '#eaf3ff'; ctx.fillRect(0, 0, G.W, G.H); ctx.restore(); } },
    pointer(type, x, y) { if (G.ui.isBlocking() || V.mode !== 'map') return; if (type === 'down' && V.land) V.land(); /* do not wait for the flying gem */ const h = hit(x, y); if (type === 'move') V.at = [x, y]; else if (type === 'down' && h && V.at && Math.hypot(V.at[0] - x, V.at[1] - y) < 3) V.hover = h; /* a mouse was resting there already */ if (type === 'move') aim(h); else if (type === 'down') { const same = h && V.hover && V.hover.c === h.c && V.hover.i === h.i; if (h && h.ok && same) walkTo(h.i); else aim(h); } }, // a tap without a mouse first shows what is there
    key(e) { if (e.key !== 'Escape' || e.defaultPrevented || G.ui.isBlocking()) return; if (V.mode === 'lobby') home(); else if (V.mode === 'map') pause(); },
  };

  // what is at stake, shown during a rift fight
  G.on('scene', (d) => {
    if (d.name !== 'battle' || !d.params || !d.params.rift) { if (G.ui.removeLayer) G.ui.removeLayer('riftbar'); return; }
    const R = d.params.rift, run = R.run, K = R.how === 'keeper' ? KEEPERS[run.d] : null; css();
    const big = (n, t) => E('div', {}, [E('b', { text: n }), LL('　', '\u00a0\u00a0 ') + t]);
    G.ui.layer('riftbar').appendChild(E('div', { class: 'rf-strip' }, [K ? big(K.rule, K.d) : R.trait ? big(LL('精锐 · ', 'Elite · ') + TRAITS[R.trait].n, TRAITS[R.trait].d) : big(DEPTHS[run.d].name, LL(`${run.at[0] + 1} / ${run.map.length} 步`, `Step ${run.at[0] + 1} / ${run.map.length}`)), E('div', { class: 'g' }, run.order.map((id) => { const g = gem(id, run.boons[id], 23); g.title = LL(`${BY[id].n}：${text(id, run.boons[id])}`, `${BY[id].n}: ${text(id, run.boons[id])}`); return g; }))]));
  });

  // ================================================================ ways in, log, demo
  const open = () => { if (G.sceneName === 'battle') return; G.go('rift', { go: 1 }); };
  function drawCrack(c, t, hot) { // a crack standing in the hangar's air, with the light of the shallowest depth inside
    const g = DEPTHS[0].c[2], s = Math.sin(t * 1.4) * 1.5, L = lampCol();
    const h = c.createRadialGradient(0, -50, 4, 0, -50, 62); h.addColorStop(0, rgba(g, hot ? 0.6 : 0.4)); h.addColorStop(1, rgba(g, 0)); c.fillStyle = h; c.fillRect(-62, -112, 124, 124);
    c.beginPath(); c.ellipse(0, 0, 24, 6, 0, 0, TAU); c.fillStyle = rgba(g, 0.3); c.fill();
    const o = [[2, -102], [13 + s, -76], [8, -58], [17 + s, -36], [5, 0], [-6, -14], [-14 - s, -40], [-7, -60], [-13 - s, -82]]; poly(c, o); c.fillStyle = '#0d1a35'; c.fill(); c.save(); c.clip(); poly(c, [[-20, 0], [-4, -34], [8, -20], [20, 0]]); c.fillStyle = '#1c4a63'; c.fill(); poly(c, [[-20, -110], [20, -110], [6, -70], [-6, -78]]); c.fill(); c.strokeStyle = L; c.lineWidth = 2; c.beginPath(); c.moveTo(-9, -10); c.quadraticCurveTo(8, -34, -2, -50); c.quadraticCurveTo(-8, -66, 4, -84); c.stroke(); c.restore();
    poly(c, o); c.lineWidth = hot ? 3.4 : 2.4; c.strokeStyle = hot ? '#fff' : g; c.stroke();
    for (let i = 0; i < 5; i++) { const a = t * 0.7 + i * 1.3, y = -18 - ((t * 9 + i * 19) % 80); c.save(); c.translate(Math.sin(a) * 21, y); c.rotate(a); poly(c, [[0, -4], [3, 0], [0, 4], [-3, 0]]); c.fillStyle = i % 2 ? g : L; c.fill(); c.restore(); }
  }
  const DOOR = { x: 408, y: 516 };
  (G.shipExt = G.shipExt || []).push((room) => (room === 'hangar' && G.S && G.S.flags && (G.S.flags.boss_verda || peek().runs > 0) ? [{ id: 'rf_crack', x: DOOR.x, y: DOOR.y, hw: 26, h: 106, label: LL('裂隙', 'Rift'), mark: peek().runs ? (peek().run ? '…' : null) : '!', draw(c, t, hot) { c.save(); c.translate(DOOR.x, DOOR.y); drawCrack(c, t, hot); c.restore(); }, onClick: open }] : null));
  if (G.addExtra) G.addExtra({ id: 'rift', label: LL('裂隙巡航', 'Rift Cruise'), hint: LL('走岔路，攒裂光，去见守门者', 'Pick your forks, gather Riftlights, meet the Gatekeeper'), open });
  if (G.quests && G.quests.add) {
    const Q = (id, req, title, desc, goal, value, reward) => G.quests.add({ id: 'rf_' + id, tag: LL('裂隙', 'Rift'), req: [req], title, desc, goal, value, reward }), n = () => peek().n || EMPTY.n, won1 = () => DEPTHS.filter((q) => cleared(q.id) > 0).length;
    Q('q1', 'm_boss_verda', LL('机库里的一道缝', 'A Crack in the Hangar'), LL('机库试炼之塔旁边的空气裂开了一道缝，里面像有人敲门，两下轻，一下重。挑三位伙伴的映像，走进去看看。走多远都算。', "The air beside the Trial Tower in the Hangar has split open, and it sounds as if someone inside is knocking: two light, one heavy. Choose three partners' Reflections and step in for a look. However far you get, it counts."), 1, () => Math.min(1, peek().board ? peek().board.length : 0), { coins: 300, items: { potion2: 2 } });
    Q('q2', 'rf_q1', LL('叩门', 'A Knock at the Door'), LL('走通浅隙，见到那扇没有门后的门。它每第三个回合会敲得特别重。', 'Clear the Shallow Rift and meet the door with nothing behind it. Every third turn it knocks especially hard.'), 1, () => Math.min(1, cleared(0)), { coins: 600, items: { capsule2: 3 } });
    Q('q3', 'rf_q2', LL('两种光一起响', 'Two Lights Sounding Together'), LL('在一次巡航里，让两族裂光同时达到四重共鸣。', 'In a single cruise, bring two families of Riftlight to Fourfold Resonance at the same time.'), 2, () => Math.min(2, n().res), { coins: 1500, items: { notes: 2 } });
    Q('q4', 'rf_q2', LL('自己牵的路', 'A Path of Your Own'), LL('用隙光牵五条地图上没有的线。', "Spend Glints to string five lines that aren't on the map."), 5, () => Math.min(5, n().bent), { coins: 800, items: { battery: 2 } });
    Q('q5', 'rf_q2', LL('五扇门', 'Five Doors'), LL('走通裂隙的全部五层。每走通一层，更深的一层才会打开。', 'Clear all five layers of the rift. Each one you clear opens the next one down.'), 5, won1, { coins: 6000, items: { capsule3: 4, remint: 2 } });
    Q('q6', 'rf_q5', LL('自找麻烦', 'Asking for Trouble'), LL('同时打开四种麻烦，走通任意一层。', 'Turn on four troubles at once and clear any layer.'), 4, () => Math.min(4, n().mods), { coins: 5000, items: { capsule3: 3, notes: 4 } });
  }
  // the map in the middle of a run, for recording: nothing is written to the save. demo({d, steps, boons}) all optional
  function demo(o) {
    o = o || {}; const s = st(), d = o.d == null ? 2 : o.d, keep = clone({ run: s.run, runs: s.runs, bottle: s.bottle, seen: s.seen, n: s.n });
    const run = newRun(d, (o.team || ['flame_1c', 'tide_1c', 'gale_2c']).map((sp, i) => ({ uid: 7700 + i, sp, lv: DEPTHS[d].lv, iv: 20, nat: 'n0', moves: [] })), o.mods || [], o.seed || 20414); run.demo = 1; run.pend = null;
    for (let k = 0; k < (o.steps == null ? 5 : o.steps); k++) { const q = choices(run).filter((x) => !x.cost); step(run, q[k % q.length].i); run.pend = null; run.st.fights++; }
    (o.boons || [['w1', 2], ['w2', 1], ['w4', 1], ['w7', 2], ['r1', 1], ['r4', 1], ['z8', 2], ['s1', 1], ['s3', 2], ['h1', 1], ['g2', 1]]).forEach(([id, l]) => take(run, id, l)); run.light = 86; run.purse = 412; run.bag = { potion2: 2, revive: 1 }; run.team[0].hp = Math.floor(mx(run.team[0]) * 0.92); run.team[1].hp = Math.floor(mx(run.team[1]) * 0.55); run.team[2].hp = Math.floor(mx(run.team[2]) * 0.74); run.omen = null;
    Object.assign(s, keep); if (G.ui.clear) G.ui.clear(); document.querySelectorAll('.ui-toast').forEach((n) => n.remove()); G.go('rift', { run }); return run;
  }
  addKeepers(); addArt();
  G.rift = { open, demo, state: st, DEPTHS, BOONS, KEEPERS, MODS,
    // for tests: the rules without screens, and where things are on the map screen
    _: { DEPTHS, BOONS, BY, FAMS, KEEPERS, MODS, EVENTS, TRAITS, newRun, genMap, offer, take, choices, step, choose, buy, rest, useKit, battleOpts, won, finish, skipBoon, copyOf, famCount, res, st, nodeAt, kindOf, polishable, cost, foesAt, mx, shapeAt, posOf, show, commit, V, score } };
})();
