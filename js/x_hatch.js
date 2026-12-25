// 星萤远征 分光台 (光卵): two trusted creatures stand together in the medbay, their lights overlap and leave a 光卵. The pilot
// carries it; won battles and walking warm it until a young creature wakes that has a trace (余光) of the second parent.
//
// State:   G.S.hatch = { met, eggs: [egg], rest: { uid: wins left }, seen: { 'body|trace': times }, made, born, wins, steps }  (all optional)
//   egg  = { id, sp, lv, iv, nat, lum, be, te, k, st, mv, a: {uid,name,sp}, b: {uid,name,sp}, need, got, told }
// Creature: mon.hx = { be, te, k, st, mv, a: [name, sp], b: [name, sp] }. be / te: element of body and trace, k: kind of pair 0..2.
//          The inherited move is also kept in mon.kn, so the training cabin (js/x_train.js) can always teach it again.
// Stats:   G.statsOf is wrapped (the lean). Battle: hook objects through G.battleExt, same form as ABILITY_FX in js/battle.js.
// Look:    G.drawCreature(…, { mark: element }) draws the trace over the normal sprite; G.markOf(mon | uid) names the element.
// Entries: the stand in the medbay (G.shipExt), 更多玩法 → 光卵, the egg badge on ship and planets, 图鉴 → 余光谱, quests ht_*.
(function () {
  const G = window.G, TAU = Math.PI * 2;
  const el = (...a) => G.ui.el(...a), sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* no sound */ } };
  const STAT = { hp: LL('体力', 'HP'), atk: LL('攻击', 'Attack'), def: LL('防御', 'Defense'), spa: LL('特攻', 'Spirit'), spd: LL('特防', 'Ward'), spe: LL('速度', 'Speed') };
  const WHO = LL('护理机 暖暖', 'Medbot Cozy'), OPEN = 'boss_pyra';

  // ================================================================ numbers
  const BOND = 3;            // cabin bond level both parents need
  const REST = 8;            // won battles before a parent can stand here again
  const SLOT2 = 3;           // hatched eggs before a second one can be carried
  const STEPS = 60;          // counted steps per point of warmth
  const LV = { min: 5, max: 25 }; // the young wakes at half the level of the younger parent, inside these limits
  // kinds of pair. need: warmth, coins, lean: % on one stat, x: strength of the trait
  const KINDS = [
    { name: LL('同源', 'Same Source'), need: 20, coins: 400, lean: 3, x: 1, text: LL('两束光是同一种颜色，叠得最快。光卵醒得早，花费也少。', 'Two lights of one color overlap fastest. The Light Egg wakes early and costs less.') },
    { name: LL('相安', 'At Peace'), need: 30, coins: 600, lean: 5, x: 1, text: LL('两束光互不相扰，慢慢叠匀。孩子学得最像，能力偏向更多。', 'The two lights leave each other alone and even out slowly. The little one takes after its parent the most, with a bigger stat lean.') },
    { name: LL('相逐', 'In Pursuit'), need: 45, coins: 900, lean: 3, x: 1.5, text: LL('两束光你追我赶，叠得很慢。余光也因此更亮，效果是平常的 1.5 倍。', 'The two lights chase each other, and overlapping takes a long time. The Afterglow comes out brighter for it: 1.5 times the usual effect.') },
  ];
  const TWO = LL('双属性的伙伴，两种光都算：传下的招式是它的哪种属性，就留哪种余光（都不是就留第一种）；本体只要有一种和余光相同，就是同源。', 'For a partner with two elements, both lights count. The Afterglow follows whichever of its elements the handed-on move has (or the first, if neither), and if the Body Parent shares that element at all, they count as Same Source.');
  const ORE_N = 2;           // ores of each parent's element
  const PLAIN_COINS = 200;   // 普 has no ore of its own: coins instead

  // The name of a 余光 is where the body lives + what the trace does there: 灶边 + 听潮. 14 x 14 = 196 pairs.
  const PLACE = { moss: LL('林间', 'Woodland'), tide: LL('水底', 'Seabed'), flame: LL('灶边', 'Stoveside'), bolt: LL('塔顶', 'Spiretop'), rock: LL('石下', 'Understone'), gale: LL('风里', 'Windswept'), star: LL('星旁', 'Starside'), plain: LL('路上', 'Wayside'), frost: LL('雪夜', 'Snownight'), brawl: LL('场边', 'Ringside'), shade: LL('檐下', 'Under-Eaves'), gear: LL('轮间', 'Among-Wheels'), venom: LL('泽畔', 'Marshside'), chime: LL('沙上', 'Upon-Sand') };
  const up = (v, p) => v * (1 + p / 100), down = (v, p) => v * (1 - p / 100);
  const lvl = (x) => (x.foe.mon && x.foe.mon.lv > x.mon.lv);
  const last = (x) => x.def.key; // each trait keeps its memory under its own key (x.mem is shared with abilities and pendants)
  // trace element -> { n: name, v: base strength in %, t: text, tell, hooks }
  const TRACE = {
    moss: { n: LL('藏芽', 'Hidden Bud'), v: 3, t: LL('体力低于三分之一时，每回合结束恢复 {v}% 体力，每次上场最多两回', "Below 1/3 HP, recovers {v}% HP at the end of each turn, up to twice each time it's sent out"), endTurn(x) { const n = x.mem[last(x)] || 0; if (x.hpFrac() < 1 / 3 && n < 2) { x.mem[last(x)] = n + 1; x.announce(); x.heal(x.def.v / 100); } } },
    tide: { n: LL('听潮', 'Tide-Listening'), v: 6, t: LL('自己有异常状态时，受到的伤害 -{v}%', 'Takes {v}% less damage while it has a status condition'), tell: LL('潮声盖过了疼。', 'The sound of the tide drowns out the pain.'), inDamage: (x, v) => (x.mon.status ? down(v, x.def.v) : v) },
    flame: { n: LL('留火', 'Kept Ember'), v: 6, t: LL('体力低于三分之一时，招式威力 +{v}%', 'Below 1/3 HP, moves hit {v}% harder'), tell: LL('最后一点火还烫着！', 'The last of the fire is still hot!'), outPower: (x, v) => (x.hpFrac() < 1 / 3 ? up(v, x.def.v) : v) },
    bolt: { n: LL('数闪', 'Count Flashes'), v: 6, t: LL('每次上场，第三、第六、第九次打中对手的招式威力 +{v}%', "Each time it's sent out, its third, sixth and ninth landed moves hit {v}% harder"), tell: LL('一、二、三！', 'One, two, three!'), outPower: (x, v) => ((x.mem[last(x)] || 0) % 3 === 2 ? up(v, x.def.v) : v), afterAttack(x) { x.mem[last(x)] = (x.mem[last(x)] || 0) + 1; } },
    rock: { n: LL('记石', 'Stone Memory'), v: 6, t: LL('再次受到与上一次同属性的招式时，伤害 -{v}%', 'Takes {v}% less damage from a move of the same element as the last one that hit it'), tell: LL('这一下，它记得。', 'It remembers this one.'), inDamage: (x, v, M) => (M.el && x.mem[last(x)] === M.el ? down(v, x.def.v) : v), hitBy(x, h) { x.mem[last(x)] = h.M.el; } },
    gale: { n: LL('寄信', 'Sent Letter'), v: 6, t: LL('战斗中途换上场后，第一次打中对手的招式威力 +{v}%', 'When switched in mid-battle, its first landed move hits {v}% harder'), tell: LL('风把它送到了！', 'The wind delivered it!'), enter(x) { if (x.b.turnNo > 0) x.mem[last(x)] = 1; }, outPower: (x, v) => (x.mem[last(x)] === 1 ? up(v, x.def.v) : v), afterAttack(x) { x.mem[last(x)] = 0; } },
    star: { n: LL('望灯', 'Distant Lamp'), v: 4, t: LL('对手等级比自己高时，受到的伤害 -{v}%', 'Takes {v}% less damage from foes of a higher level'), tell: LL('远处有灯，它不慌。', "There's a lamp in the distance. It isn't worried."), inDamage: (x, v) => (lvl(x) ? down(v, x.def.v) : v) },
    plain: { n: LL('赶路', 'Long Road'), v: 4, t: LL('从战斗的第四回合起，招式威力 +{v}%', 'From the fourth turn of battle on, moves hit {v}% harder'), tell: LL('走热了！', 'It has walked itself warm!'), outPower: (x, v) => (x.b.turnNo >= 4 ? up(v, x.def.v) : v) },
    frost: { n: LL('呵气', 'Warm Breath'), v: 6, t: LL('体力全满时，受到的伤害 -{v}%', 'Takes {v}% less damage at full HP'), tell: LL('一团白气挡在前面。', 'A puff of white breath takes the edge off.'), inDamage: (x, v) => (x.hpFrac() >= 1 ? down(v, x.def.v) : v) },
    brawl: { n: LL('回礼', 'Return Gift'), v: 4, t: LL('挨过一下之后，下一次打中对手的招式威力 +{v}%', 'After taking a hit, its next landed move hits {v}% harder'), tell: LL('来而不往可不行！', 'It would be rude not to return the favor!'), hitBy(x) { x.mem[last(x)] = 1; }, outPower: (x, v) => (x.mem[last(x)] ? up(v, x.def.v) : v), afterAttack(x) { x.mem[last(x)] = 0; } },
    shade: { n: LL('乘凉', 'Cool Shade'), v: 4, t: LL('受到效果拔群的招式时，伤害 -{v}%', 'Takes {v}% less damage from telling hits'), tell: LL('影子替它接了一点。', 'Its shadow took a little of that.'), inDamage: (x, v, M, mult) => (mult > 1 ? down(v, x.def.v) : v) },
    gear: { n: LL('上弦', 'Wind Up'), v: 4, t: LL('每在场上多站一回合，招式威力 +1%，最多 +{v}%', 'Moves hit 1% harder for each turn it stays on the field, up to {v}%'), tell: LL('发条越上越紧！', 'The spring winds tighter and tighter!'), outPower: (x, v) => up(v, Math.min(x.def.v, x.mem[last(x)] || 0)), endTurn(x) { x.mem[last(x)] = (x.mem[last(x)] || 0) + 1; } },
    venom: { n: LL('养泥', 'Rich Mud'), v: 6, t: LL('对手有异常状态时，招式威力 +{v}%', 'Moves hit {v}% harder when the foe has a status condition'), tell: LL('脚下的泥更软了。', 'The mud underfoot has gone softer.'), outPower: (x, v) => (x.foe.mon && x.foe.mon.status ? up(v, x.def.v) : v) },
    chime: { n: LL('应声', 'Answering Call'), v: 4, t: LL('后排每有一位还站着的伙伴，招式威力 +1%，最多 +{v}%', 'Moves hit 1% harder for each partner still standing in the back row, up to {v}%'), tell: LL('后面有人应了一声！', 'Someone behind it answered!'), outPower: (x, v) => up(v, Math.min(x.def.v, x.self.team.filter((m) => m !== x.mon && m.hp > 0).length)) },
  };
  const ELS = Object.keys(PLACE);

  // ================================================================ rules
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
  const goodEgg = (e) => !!(obj(e) && G.SPECIES[e.sp] && TRACE[e.te] && PLACE[e.be] && KINDS[e.k] && obj(e.a) && obj(e.b));
  function st() {
    const s = obj(G.S.hatch) || (G.S.hatch = {});
    if (!Array.isArray(s.eggs)) s.eggs = [];
    if (s.eggs.some((e) => !goodEgg(e))) s.eggs = s.eggs.filter(goodEgg);
    for (const k of ['rest', 'seen']) if (!obj(s[k])) s[k] = {};
    for (const k of ['made', 'born', 'wins']) s[k] = +s[k] || 0;
    return s;
  }
  const peek = () => obj(G.S && G.S.hatch) || { eggs: [], rest: {}, seen: {} };
  const has = () => !!(G.S && G.S.started && G.S.flags && (G.S.flags[OPEN] || peek().met));
  const roster = () => (G.S.team || []).concat(G.S.box || []);
  const elsOf = (sp) => [].concat((G.SPECIES[sp] && G.SPECIES[sp].el) || []), el1 = (sp) => elsOf(sp)[0];
  // first form of an evolution line
  const PREV = {}; let prevN = 0;
  function rootOf(sp) {
    const ids = Object.keys(G.SPECIES);
    if (ids.length !== prevN) { prevN = ids.length; ids.forEach((id) => { const e = G.SPECIES[id].evo; if (e && e.to) PREV[e.to] = id; }); }
    let c = sp, n = 0; while (PREV[c] && n++ < 6) c = PREV[c]; return c;
  }
  const bondOf = (m) => { const b = G.S.x_cabin && G.S.x_cabin.bond && G.S.x_cabin.bond[m.uid]; return Math.floor((b && +b.lv) || 0); };
  // why a creature cannot stand here at all ('' = it can)
  function unfit(m) {
    const s = G.SPECIES[m.sp]; if (!s) return LL('不认识的星灵', 'Unknown Lumen');
    if (s.legend || s.rift || /^(legend|rift|rf)_/.test(m.sp)) return LL('传说，不分光', "Legend, can't share light");
    if (s.young || /_4\w$/.test(m.sp)) return LL('守护者，不分光', "Guardian, can't share light");
    if (!PLACE[el1(m.sp)]) return LL('光色认不出', 'Light color unreadable');
    return '';
  }
  function blocked(m) {
    const u = unfit(m); if (u) return u;
    if (bondOf(m) < BOND) return LL(`小屋好感 ${bondOf(m)}/${BOND}`, `Cabin Bond ${bondOf(m)}/${BOND}`);
    const r = peek().rest && peek().rest[m.uid]; if (r > 0) return LL(`歇光中，再赢 ${r} 场`, `Resting, ${r} win${r === 1 ? '' : 's'} to go`);
    return '';
  }
  const kindOf = (a, b) => (a === b ? 0 : G.typeMult(a, [b]) > 1 || G.typeMult(b, [a]) > 1 ? 2 : 1);
  const round1 = (v) => Math.round(v * 10) / 10;
  function trait(be, te, k) { const T = TRACE[te], v = round1(T.v * KINDS[k].x); return { name: LL(`${PLACE[be]}${T.n}`, `${PLACE[be]} ${T.n}`), v, text: T.t.replace('{v}', v), T }; }
  const bestStat = (sp) => { const b = G.SPECIES[sp].base; return Object.keys(STAT).reduce((a, k) => (b[k] > b[a] ? k : a), 'hp'); };
  // moves the second parent can hand on: what it knows now, and what it once knew
  const giftMoves = (b) => [...new Set(b.moves.map((m) => m.id).concat(b.sc || [], b.kn || []))].filter((id) => G.MOVES[id] && !/^_/.test(id) && id !== 'c_tackle');
  const slots = () => (peek().born >= SLOT2 ? 2 : 1);
  function costOf(be, te, k) {
    const ore = {}; let coins = KINDS[k].coins;
    [be, te].forEach((e) => { const id = 'ore_' + e; if (G.ITEMS[id]) ore[id] = (ore[id] || 0) + ORE_N; else coins += PLAIN_COINS; });
    return { coins, ore };
  }
  const lack = (c) => { for (const id in c.ore) if (G.itemCount(id) < c.ore[id]) return LL(`${G.ITEMS[id].name}不够`, `Not enough ${G.ITEMS[id].name}`); return G.S.coins < c.coins ? LL('星币不够', 'Not enough Star Coins') : ''; };
  // Two elements, both count: the trace takes the element of the handed-on move if the parent has it (otherwise the first);
  // the body answers with the same element if it has it (同源), otherwise with its first.
  function lights(a, b, mv) {
    const A = elsOf(a.sp), B = elsOf(b.sp), M = G.MOVES[mv], te = M && B.includes(M.el) ? M.el : B[0];
    return { be: A.includes(te) ? te : A[0], te };
  }
  // everything the stand can tell before the pilot decides. a: body, b: trace, mv: the move to hand on
  function preview(a, b, mv) {
    const sp = rootOf(a.sp), { be, te } = lights(a, b, mv), k = kindOf(be, te), S = G.SPECIES[sp];
    const lv = G.clamp(Math.floor(Math.min(a.lv, b.lv) / 2), LV.min, Math.min(LV.max, S.evo ? S.evo.lv - 1 : LV.max));
    const mid = Math.round(((a.iv || 0) + (b.iv || 0)) / 2);
    return { sp, be, te, k, lv, st: bestStat(b.sp), iv: [G.clamp(mid - 3, 0, 31), G.clamp(mid + 5, 0, 31)], tr: trait(be, te, k), cost: costOf(be, te, k), need: KINDS[k].need, lum: a.lum || b.lum ? 0.1 : 0.025, moves: giftMoves(b) };
  }
  function lay(a, b, mv) {
    if (!a || !b || a === b || blocked(a) || blocked(b) || st().eggs.length >= slots()) return null;
    const p = preview(a, b, mv); if (!p.moves.includes(mv) || lack(p.cost)) return null;
    G.S.coins -= p.cost.coins; for (const id in p.cost.ore) G.addItem(id, -p.cost.ore[id]);
    const s = st(), id3 = (m) => ({ uid: m.uid, name: G.monName(m), sp: m.sp });
    const egg = { id: (s.made += 1), sp: p.sp, lv: p.lv, iv: G.randInt(p.iv[0], p.iv[1]), nat: (Math.random() < 0.5 ? a : b).nat, lum: Math.random() < p.lum ? 1 : 0, be: p.be, te: p.te, k: p.k, st: p.st, mv, a: id3(a), b: id3(b), need: p.need, got: 0 };
    s.eggs.push(egg); s.rest[a.uid] = s.rest[b.uid] = REST; s.steps = G.S.stats.steps;
    G.save(); G.hud.refresh(); badge(true); return egg;
  }
  // give an egg up: its light goes back, so the parents need no rest (unless another egg of theirs is still on the way)
  function discard(egg) {
    const s = st(), i = s.eggs.indexOf(egg); if (i < 0) return false;
    s.eggs.splice(i, 1);
    for (const p of [egg.a, egg.b]) if (!s.eggs.some((e) => e.a.uid === p.uid || e.b.uid === p.uid)) delete s.rest[p.uid];
    G.save(); badge(true); return true;
  }
  const ready = (e) => e.got >= e.need;
  function warm(e, n) {
    e.got = Math.min(e.need, round1((+e.got || 0) + n));
    if (ready(e) && !e.told) { e.told = 1; G.ui.toast(LL('光卵轻轻动了三下。点左上角的光卵，把它叫醒。', 'The Light Egg stirred three times. Click it at the top left to wake it.'), 4200); sfx('buff'); }
  }
  // warmth of one won battle: 2 (1 when the foe is far below the team), +1 for a pilot, a guardian or the tower, +1 for each parent in the team
  function winWarmth(e, d) {
    const top = Math.max(1, ...G.S.team.map((m) => m.lv)), foe = Math.max(0, ...(d.foes || []).map((m) => m.lv || 0));
    return (foe && foe < top - 20 ? 1 : 2) + (d.kind && d.kind !== 'wild' ? 1 : 0) + G.S.team.filter((m) => m.uid === e.a.uid || m.uid === e.b.uid).length;
  }
  G.on('battleEnd', (d) => {
    if (!obj(G.S.hatch) || !(d.win || d.caught)) return;
    const s = st(); s.eggs.forEach((e) => warm(e, winWarmth(e, d)));
    for (const u in s.rest) if (!(--s.rest[u] > 0)) delete s.rest[u];
    if (G.S.team.some((m) => m.hx)) s.wins++;
    G.save(); badge(true);
  });
  function walk() {
    const s = obj(G.S && G.S.hatch); if (!s || !Array.isArray(s.eggs) || !s.eggs.length) return;
    const now = G.S.stats.steps || 0; if (!(s.steps <= now)) s.steps = now;
    const n = Math.floor((now - s.steps) / STEPS); if (n > 0) { s.steps += n * STEPS; st().eggs.forEach((e) => warm(e, n)); badge(true); }
  }
  function hatch(egg) {
    const s = st(), i = s.eggs.indexOf(egg); if (i < 0 || !ready(egg)) return null;
    const m = G.makeMon(egg.sp, egg.lv); m.iv = G.clamp(+egg.iv || 0, 0, 31); if (G.NATURES[egg.nat]) m.nat = egg.nat; if (egg.lum) { m.lum = 1; m.iv = Math.max(m.iv, 26); }
    m.hx = { be: egg.be, te: egg.te, k: egg.k, st: egg.st, mv: egg.mv, a: [egg.a.name, egg.a.sp], b: [egg.b.name, egg.b.sp] };
    if (G.MOVES[egg.mv]) {
      m.kn = [egg.mv];
      if (!m.moves.some((v) => v.id === egg.mv)) {
        if (m.moves.length >= 4) { const f = G.forgetFor(m.moves.map((v) => v.id), egg.mv) || m.moves[0].id; m.moves = m.moves.filter((v) => v.id !== f); m.kn.push(f); }
        m.moves.push({ id: egg.mv, pp: G.MOVES[egg.mv].pp });
      }
    }
    m.hp = G.statsOf(m).hp; s.eggs.splice(i, 1);
    const key = egg.be + '|' + egg.te, fresh = !s.seen[key], two = slots(); s.seen[key] = (s.seen[key] || 0) + 1; s.born++;
    const where = G.addMon(m); G.save(); G.hud.refresh(); badge(true);
    return { mon: m, where, fresh, slot2: slots() > two };
  }

  // ================================================================ what the young carries
  const hx = (m) => { const h = m && obj(m.hx); return h && TRACE[h.te] && PLACE[h.be] && KINDS[h.k] ? h : null; };
  const traitOf = (m) => { const h = hx(m); return h ? trait(h.be, h.te, h.k) : null; };
  const stats0 = G.statsOf;
  G.statsOf = (mon) => { const s = stats0(mon), h = mon && mon.hx && hx(mon); if (h && s[h.st]) s[h.st] += Math.max(1, Math.round((s[h.st] * KINDS[h.k].lean) / 100)); return s; };
  const cache = new WeakMap(); // side.mem is new each time a creature comes out: one source per stay on the field
  const HOOKS = ['enter', 'endTurn', 'afterAttack', 'hitBy', 'outPower', 'inDamage', 'tell'];
  const source = (side) => {
    const h = side.mon && hx(side.mon); if (!h) return null;
    let l = cache.get(side.mem); if (l) return l;
    const t = trait(h.be, h.te, h.k), mem = side.mem, fx = {}; HOOKS.forEach((k) => { if (t.T[k] !== undefined) fx[k] = t.T[k]; });
    Object.defineProperty(fx, 'quiet', { get() { if (mem.ht_said) return true; mem.ht_said = 1; return false; } }); // told once per stay
    l = [{ kind: 'gear', id: 'ht_' + h.te, def: { name: t.name, v: t.v, key: 'ht_' + h.te }, fx }]; cache.set(side.mem, l); return l;
  };
  (G.battleExt = G.battleExt || []).push(source);

  // ================================================================ the mark: a rim and a slow band of the other parent's colour
  G.markOf = (m) => { if (m != null && typeof m !== 'object') m = roster().find((q) => q.uid === m); const h = hx(m); return h ? h.te : null; };
  const draw0 = G.drawCreature, bufA = document.createElement('canvas'), bufB = document.createElement('canvas'), bufC = document.createElement('canvas');
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const mix = (h, k) => { const n = parseInt(h.slice(1), 16), f = (s) => Math.round(((n >> s) & 255) * (1 - k) + 255 * k); return '#' + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1); };
  // colours of the glow: the darkest element colours are lifted so they still read as light; 普 and 械 are grey as chips and get a hue no other trace has
  const lightOf = (e) => (e === 'shade' ? '#8f7ae0' : e === 'rock' ? '#e0a860' : e === 'venom' ? '#d25cc0' : e === 'plain' ? '#96a62a' : e === 'gear' ? '#2f8bff' : G.ELS[e].color);
  function drawMarked(ctx, sp, x, y, size, o) {
    const S = G.SPECIES[sp], M = G.SPRITE_META && G.SPRITE_META[sp], s = (size * ((S && S.look && S.look.scale) || 1)) / 100, col = lightOf(o.mark);
    const R = (M ? M.span * 1.12 : 78) * s, cy = y - (M ? M.cy * Math.cos(M.pitch) : 45) * s, T = ctx.getTransform(), t = o.t || 0;
    const k = G.clamp(Math.hypot(T.a, T.b), 0.4, Math.min(3, 300 / (2 * R))), n = Math.max(2, Math.ceil(2 * R * k)), a = o.alpha == null ? 1 : o.alpha, calm = 1 - G.clamp(o.hurt || 0, 0, 1);
    for (const b of [bufA, bufB, bufC]) { if (b.width !== n || b.height !== n) b.width = b.height = n; else { const q = b.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.clearRect(0, 0, n, n); } }
    const A = bufA.getContext('2d'), B = bufB.getContext('2d'), C = bufC.getContext('2d');
    A.setTransform(k, 0, 0, k, (R - x) * k, (R - cy) * k); draw0(A, sp, x, y, size, Object.assign({}, o, { mark: null, alpha: 1, hurt: 0, noShadow: true }));
    A.setTransform(1, 0, 0, 1, 0, 0);
    // only the part of the buffer the creature fills is copied (all of it during an attack clip, which may reach further)
    const bb = M && M.bb, at = (v) => 0.5 + (v - 0.5) / 1.12, crop = bb && !o.clip, x0 = crop ? Math.max(0, Math.floor(((o.flip ? 1 - at(bb[2]) : at(bb[0])) - 0.09) * n)) : 0, x1 = crop ? Math.min(n, Math.ceil(((o.flip ? 1 - at(bb[0]) : at(bb[2])) + 0.09) * n)) : n;
    const t0 = crop ? Math.max(0, Math.floor((at(bb[1]) - 0.12) * n)) : 0, t1 = crop ? Math.min(n, Math.ceil((at(bb[3]) + 0.06) * n)) : n, u = (2 * R) / n;
    const put = (b, dx, dy) => ctx.drawImage(b, x0, t0, x1 - x0, t1 - t0, x - R + x0 * u + dx, cy - R + t0 * u + dy, (x1 - x0) * u, (t1 - t0) * u);
    // flat copy of the outline: the rim
    B.drawImage(bufA, 0, 0); B.globalCompositeOperation = 'source-in'; B.fillStyle = col; B.fillRect(0, 0, n, n);
    ctx.save(); const breath = 0.8 + 0.2 * Math.sin(t * 1.6), r = Math.max(1.1, 2.6 * s * 0.75), ga = ctx.globalAlpha * a * calm;
    if (t) { ctx.globalAlpha = ga * 0.5 * breath; const g = ctx.createRadialGradient(x, cy, R * 0.15, x, cy, R * 0.95); g.addColorStop(0, rgba(col, 0.55)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.fillRect(x - R, cy - R, 2 * R, 2 * R); } // a small still portrait has no room for the halo
    for (const [q, w, m] of [[r * 2, 0.24, 4], [r, 0.55, 4]]) { C.globalAlpha = w; for (let i = 0; i < m; i++) C.drawImage(bufB, x0, t0, x1 - x0, t1 - t0, x0 + Math.cos(((i + 0.5) / m) * TAU) * q / u, t0 + Math.sin(((i + 0.5) / m) * TAU) * q / u, x1 - x0, t1 - t0); }
    ctx.globalAlpha = ga * breath; put(bufC, 0, 0);
    ctx.restore();
    draw0(ctx, sp, x, y, size, o);
    if (calm < 0.4) return;
    // the light sits in the lower body and rises through it in a slow band
    const y0 = (bb ? at(bb[1]) : 0.1) * n, y1 = (bb ? at(bb[3]) : 0.95) * n, h = y1 - y0, p = ((t * 0.16) % 1) * 1.5 - 0.25, band = y1 - p * h;
    A.globalCompositeOperation = 'source-in'; const L = A.createLinearGradient(0, y1, 0, y0); L.addColorStop(0, rgba(col, 0.95)); L.addColorStop(0.4, rgba(col, 0.6)); L.addColorStop(0.85, rgba(col, 0.12)); L.addColorStop(1, rgba(col, 0.05)); A.fillStyle = L; A.fillRect(0, 0, n, n);
    ctx.save(); ctx.globalAlpha *= a * calm; ctx.globalCompositeOperation = 'color'; ctx.globalAlpha *= 0.62; put(bufA, 0, 0);
    ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha *= 0.9; put(bufA, 0, 0); ctx.restore();
    if (t) { // moving pictures only: the band, and a few motes
      B.globalCompositeOperation = 'source-in'; const N = B.createLinearGradient(0, band - h * 0.16, 0, band + h * 0.16); N.addColorStop(0, rgba(mix(col, 0.5), 0)); N.addColorStop(0.5, rgba(mix(col, 0.5), 0.5)); N.addColorStop(1, rgba(mix(col, 0.5), 0)); B.fillStyle = N; B.fillRect(0, 0, n, n);
      ctx.save(); ctx.globalAlpha *= a * calm; ctx.globalCompositeOperation = 'lighter'; put(bufB, 0, 0);
      for (let i = 0; i < 4; i++) { const q = (t * 0.22 + i * 0.27) % 1, mx = x + Math.sin(i * 2.4 + t * 0.7) * R * 0.5, my = cy + R * 0.7 - q * R * 1.35; ctx.globalAlpha = a * calm * Math.sin(q * Math.PI) * 0.85; ctx.fillStyle = mix(col, 0.35); ctx.beginPath(); ctx.arc(mx, my, Math.max(0.9, 1.7 * s), 0, TAU); ctx.fill(); }
      ctx.restore();
    }
  }
  G.drawCreature = function (ctx, sp, x, y, size, o) {
    if (!o || !o.mark || o.silhouette || !G.ELS[o.mark] || !ctx || !ctx.getTransform || !(size > 0) || !G.SPECIES[sp]) return draw0(ctx, sp, x, y, size, o);
    if (G.spriteReady && !G.spriteReady(sp)) return draw0(ctx, sp, x, y, size, o);
    return drawMarked(ctx, sp, x, y, size, o);
  };
  for (const k in draw0) G.drawCreature[k] = draw0[k];
  const icon = (m, size) => G.ui.monIcon(m.sp, size, { lum: !!m.lum, mark: G.markOf(m) });

  // ================================================================ pictures: egg, stand
  function glow(c, x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  const shell = (c, r) => { c.beginPath(); c.moveTo(0, -r * 1.28); c.bezierCurveTo(r * 0.72, -r * 1.28, r, -r * 0.1, r, r * 0.22); c.bezierCurveTo(r, r * 0.84, r * 0.55, r * 1.1, 0, r * 1.1); c.bezierCurveTo(-r * 0.55, r * 1.1, -r, r * 0.84, -r, r * 0.22); c.bezierCurveTo(-r, -r * 0.1, -r * 0.72, -r * 1.28, 0, -r * 1.28); c.closePath(); };
  const CRACK = [[-0.98, 0.02], [-0.62, 0.2], [-0.4, -0.1], [-0.1, 0.16], [0.16, -0.12], [0.42, 0.18], [0.66, -0.06], [0.98, 0.1]];
  // k: warmth 0..1; crack 0..1; tilt: radians
  function drawEgg(c, x, y, r, be, te, t, k, o) {
    o = o || {}; const a = lightOf(be), b = lightOf(te), w = 0.35 + 0.65 * k;
    c.save(); c.translate(x, y); glow(c, 0, 0, r * (2 + 0.25 * Math.sin(t * 2)), b, 0.42 * w); glow(c, 0, 0, r * 1.5, a, 0.4 * w);
    c.rotate(o.tilt || 0); shell(c, r); c.save(); c.clip();
    let g = c.createLinearGradient(-r, r, r, -r * 1.2); g.addColorStop(0, mix(a, 0.15)); g.addColorStop(0.5, mix(a, 0.62)); g.addColorStop(1, mix(b, 0.3)); c.fillStyle = g; c.fillRect(-r * 1.2, -r * 1.5, r * 2.4, r * 2.8);
    for (let i = 0; i < 3; i++) { const q = -r * 0.75 + i * r * 0.68; c.beginPath(); c.moveTo(-r * 1.1, q + r * 0.3); c.bezierCurveTo(-r * 0.4, q - r * 0.35 + Math.sin(t + i) * r * 0.1, r * 0.3, q + r * 0.55, r * 1.1, q - Math.sin(t + i) * r * 0.1); c.strokeStyle = rgba(mix(b, i === 1 ? 0.1 : 0.35), 0.75); c.lineWidth = r * (0.2 - i * 0.03); c.stroke(); }
    g = c.createRadialGradient(0, r * 0.25, 0, 0, r * 0.25, r); g.addColorStop(0, `rgba(255,252,225,${0.25 + 0.6 * k * (0.75 + 0.25 * Math.sin(t * 3))})`); g.addColorStop(1, 'rgba(255,252,225,0)'); c.fillStyle = g; c.fillRect(-r * 1.2, -r * 1.5, r * 2.4, r * 2.8);
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-r * 0.4, -r * 0.62, r * 0.15, r * 0.3, 0.45, 0, TAU); c.fill();
    c.restore(); shell(c, r); c.lineWidth = Math.max(1.4, r * 0.07); c.strokeStyle = '#22304f'; c.stroke();
    if (o.crack > 0) { const n = Math.max(1, Math.ceil(o.crack * (CRACK.length - 1))); c.beginPath(); CRACK.slice(0, n + 1).forEach(([u, v], i) => (i ? c.lineTo(u * r, v * r) : c.moveTo(u * r, v * r))); c.lineJoin = 'round'; c.strokeStyle = '#fffbe0'; c.lineWidth = r * 0.14; c.stroke(); c.strokeStyle = '#7a5a2a'; c.lineWidth = r * 0.04; c.stroke(); }
    c.restore();
  }
  // a low bench with two round plates; the two beams meet above the bowl in the middle
  function drawStand(c, t, hot) {
    const INK = '#22304f', s = peek(), egg = (s.eggs || []).find(goodEgg), a = egg ? lightOf(egg.be) : '#ffd98a', b = egg ? lightOf(egg.te) : '#9ff0dc';
    c.save(); c.lineJoin = 'round'; c.beginPath(); c.ellipse(0, 3, 54, 11, 0, 0, TAU); c.fillStyle = 'rgba(10,24,34,.32)'; c.fill();
    const beam = (x, col, d) => { const g = c.createLinearGradient(x, -30, d * 4, -84); g.addColorStop(0, rgba(col, 0.65)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(x - 13, -27); c.lineTo(x + 13, -27); c.lineTo(d * -2 + 9, -88); c.lineTo(d * -2 - 9, -88); c.closePath(); c.fill(); };
    const g = c.createLinearGradient(0, -26, 0, 4); g.addColorStop(0, '#f6efe2'); g.addColorStop(1, '#c9b79c');
    c.beginPath(); c.moveTo(-46, -22); c.quadraticCurveTo(-44, 0, -28, 3); c.lineTo(28, 3); c.quadraticCurveTo(44, 0, 46, -22); c.closePath(); c.fillStyle = g; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke();
    c.fillStyle = '#e79a9a'; c.fillRect(-3, -15, 6, 14); c.fillRect(-7, -11, 14, 6);
    for (const [x, col] of [[-30, a], [30, b]]) { c.beginPath(); c.ellipse(x, -25, 19, 6.5, 0, 0, TAU); c.fillStyle = '#e9dcc0'; c.fill(); c.lineWidth = 2; c.stroke(); c.beginPath(); c.ellipse(x, -26, 12.5, 3.8, 0, 0, TAU); c.fillStyle = mix(col, 0.25); c.fill(); }
    beam(-30, a, -1); beam(30, b, 1);
    const y = -66 + Math.sin(t * 1.7) * 2.5;
    if (egg) drawEgg(c, 0, y, 13, egg.be, egg.te, t, egg.got / egg.need, { tilt: ready(egg) ? Math.sin(t * 9) * 0.12 * Math.max(0, Math.sin(t * 1.6)) : 0 });
    else { glow(c, 0, y, hot ? 30 : 23, '#fff2b8', 0.75); c.fillStyle = '#fffbe6'; c.beginPath(); c.arc(0, y, 4.5 + Math.sin(t * 2.4) * 0.8, 0, TAU); c.fill(); }
    c.restore();
  }

  // ================================================================ style
  function css() {
    if (document.getElementById('hatch-style')) return;
    document.head.appendChild(el('style', { id: 'hatch-style', text: `
.ht{display:flex;gap:12px;height:396px;font-size:13px;line-height:1.5}
.ht-list{width:222px;flex:none;display:flex;flex-direction:column;gap:5px;overflow-y:auto;padding-right:4px}
#ui .ht-it{display:flex;align-items:center;gap:8px;flex:none;width:100%;padding:5px 8px;border-radius:10px;border:1px solid rgba(124,190,220,.28);background:rgba(20,34,72,.72);color:inherit;text-align:left;font-size:13px;cursor:pointer;line-height:1.4}
#ui .ht-it:hover{border-color:#7cf3dc}#ui .ht-it.on{border-color:#ffe36e;box-shadow:0 0 0 1px #ffe36e inset}#ui .ht-it.off{opacity:.55;cursor:default}
.ht-it>div{min-width:0;flex:1}.ht-it b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ht-it small{font-size:12px;color:#a9c0dc;white-space:nowrap}.ht-it .chip{margin-right:4px}
.ht-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px}
.ht-cv{width:100%;height:132px;border-radius:12px;border:1px solid rgba(124,190,220,.35);display:block;flex:none}
.ht-stage{position:relative;flex:none}.ht-stage .btn{position:absolute;left:50%;bottom:8px;transform:translateX(-50%)}.ht-stage .btn:active{transform:translateX(-50%)}
.ht-info{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:5px;padding-right:4px}
.ht-tr{padding:7px 11px;border-radius:10px;background:rgba(14,26,58,.8);border-left:4px solid var(--c)}.ht-tr b{color:#ffe9a0;font-size:16px;margin-right:8px}
.ht-kind{display:inline-block;padding:0 8px;border-radius:9px;background:var(--c);color:#14213d;font-weight:700;font-size:12px;line-height:19px;margin-right:6px}
.ht-row{display:flex;flex-wrap:wrap;gap:4px 14px}.ht-row span b{color:#fff}
.ht-mv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
#ui .ht-mv button{display:flex;align-items:center;gap:5px;min-width:0;padding:4px 7px;border-radius:9px;border:1px solid rgba(124,190,220,.3);background:rgba(20,34,72,.72);color:inherit;font-size:13px;cursor:pointer;text-align:left}
#ui .ht-mv button span:not(.chip){white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ui .ht-mv button.on{border-color:#ffe36e;box-shadow:0 0 0 1px #ffe36e inset}.ht-mv small{margin-left:auto;color:#a9c0dc;font-size:11px;flex:none}
.ht-pay{display:flex;align-items:center;gap:10px;flex:none}.ht-pay .c{flex:1;min-width:0;font-size:12px;color:#c9d8ec}.ht-pay .bad{color:#ff9a8a}
.ht-empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:6px;color:#a9c0dc;padding:0 24px}
.ht-eggs{display:flex;gap:12px;height:396px}.ht-egg{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:7px;padding:12px 16px;border-radius:14px;border:1px solid rgba(124,190,220,.3);background:rgba(16,28,62,.72);font-size:13px;text-align:center}
.ht-egg canvas{width:176px;height:150px}.ht-egg .bar{width:100%;height:12px;flex:none}.ht-egg p{margin:0}.ht-egg{position:relative}#ui .ht-drop{position:absolute;right:10px;top:10px}
.ht-dex{display:flex;gap:14px;font-size:13px;line-height:1.55}.ht-grid{display:grid;grid-template-columns:repeat(15,26px);grid-auto-rows:25px;gap:2px;flex:none}
.ht-grid>*{display:flex;align-items:center;justify-content:center;border-radius:6px;font-size:12px}
#ui .ht-cell{padding:0;border:1px solid rgba(124,190,220,.16);background:rgba(20,34,72,.55);cursor:pointer;color:#fff6d0}#ui .ht-cell.on{border-color:#ffe36e}#ui .ht-cell:hover{border-color:#7cf3dc}
.ht-hd{color:#14213d;font-weight:700}
.ht-side{flex:1;min-width:0;display:flex;flex-direction:column;gap:7px}.ht-side p{margin:0}
.ht-scene{position:relative}.ht-scene canvas{width:100%;height:350px;border-radius:12px;display:block}
.ht-cap{position:absolute;left:0;right:0;bottom:14px;text-align:center;font:22px/1.4 var(--font-display);color:#fffbe0;text-shadow:0 2px 6px #0a1230,0 0 14px #0a1230;pointer-events:none}
.ht-res{position:absolute;right:18px;top:18px;bottom:18px;width:330px;padding:14px 18px;border-radius:14px;background:rgba(10,18,44,.86);border:1px solid rgba(255,227,110,.45);font-size:13px;line-height:1.55;display:flex;flex-direction:column;gap:7px;animation:ui-fade .4s ease-out}.ht-res h3{margin:0;font-size:21px;color:#ffe36e}.ht-res p{margin:0}
.ht-badge{position:absolute;left:10px;display:flex;gap:6px}
#ui .ht-badge button{position:relative;width:46px;height:58px;padding:0;border:0;background:none;cursor:pointer;color:#fff}.ht-badge canvas{width:46px;height:46px;display:block}.ht-badge small{position:absolute;left:0;right:0;bottom:0;text-align:center;font-size:11px;line-height:13px;font-weight:700;text-shadow:0 1px 2px #0a1230,0 0 4px #0a1230}.ht-badge .go small{color:#ffe36e}
.ht-par{display:flex;align-items:center;gap:6px}` }));
  }
  const hi = (w, h) => { const c = el('canvas', { width: w * 2, height: h * 2 }), x = c.getContext('2d'); x.scale(2, 2); return [c, x]; };
  // run a picture while it is on the page
  function live(cv, fn) { let on = false, t0 = performance.now(); const f = (now) => { if (cv.isConnected) on = true; else if (on || now - t0 > 3000) return; if (on) { try { fn((now - t0) / 1000); } catch (e) { console.error(e); return; } } requestAnimationFrame(f); }; requestAnimationFrame(f); }
  const chip = (e) => G.ui.elChip(e);
  const kindTag = (k) => el('span', { class: 'ht-kind', style: '--c:' + ['#ffe08a', '#9ff0dc', '#ffb0a0'][k], text: KINDS[k].name });
  const name = (sp) => (G.SPECIES[sp] ? G.SPECIES[sp].name : LL('？', '?'));
  const hills = (c, w, h, t, a, b) => { // the room behind both scenes: dark teal, a round window and two pools of light
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#123044'); g.addColorStop(0.68, '#1d4a58'); g.addColorStop(0.69, '#2c5f68'); g.addColorStop(1, '#1b3f4c'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(160,230,220,.12)'; c.lineWidth = 1; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(w / 2 + i * w * 0.07, h * 0.69); c.lineTo(w / 2 + i * w * 0.2, h); c.stroke(); }
    c.save(); c.beginPath(); c.arc(w / 2, h * 0.36, h * 0.33, 0, TAU); c.fillStyle = '#0a1836'; c.fill(); c.clip(); for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(255,250,220,${0.25 + 0.35 * Math.abs(Math.sin(t * 0.8 + i * 1.7))})`; c.fillRect(w / 2 - h * 0.33 + ((i * 53) % 100) / 100 * h * 0.66, h * 0.03 + ((i * 37) % 100) / 100 * h * 0.66, 1.6, 1.6); } c.restore();
    c.strokeStyle = '#c9a868'; c.lineWidth = 3; c.beginPath(); c.arc(w / 2, h * 0.36, h * 0.33, 0, TAU); c.stroke();
    if (a) glow(c, w * 0.24, h * 0.72, h * 0.62, a, 0.32); if (b) glow(c, w * 0.76, h * 0.72, h * 0.62, b, 0.32);
  };

  // ================================================================ the stand's panel
  function open(tab) {
    if (!has()) { G.ui.toast(LL('等炽岩星的守护者认可你之后，暖暖会在医疗舱支起分光台。', 'Once the guardian of Ignea has accepted you, Cozy will set up a Lightsharing Stand in the Medbay.')); return; }
    css();
    const v = { tab: tab || (st().eggs.length >= slots() ? 'eggs' : 'pair'), a: null, b: null, mv: null, top: 0 };
    const tabs = el('div', { class: 'tabs' }), box = el('div', { style: 'margin-top:8px' });
    const m = G.ui.modal({ title: LL('分光台', 'Lightsharing Stand'), wide: true, body: el('div', {}, [tabs, box]) });
    const render = () => {
      const s = st();
      tabs.replaceChildren(...[['pair', LL('叠光', 'Overlap Lights')], ['eggs', LL(`带着的光卵 ${s.eggs.length}/${slots()}`, `Light Eggs ${s.eggs.length}/${slots()}`)], ['dex', LL(`余光谱 ${Object.keys(s.seen).length}`, `Afterglow Chart ${Object.keys(s.seen).length}`)]].map(([k, n]) => el('div', { class: 'tab' + (v.tab === k ? ' on' : ''), text: n, onclick: () => { v.tab = k; render(); } })));
      box.replaceChildren(v.tab === 'pair' ? pairView(v, render, m) : v.tab === 'eggs' ? eggView(v, render, m) : dexView(v));
    };
    render(); return m;
  }
  // the move decides which light of a two-element parent stays, so it is settled first
  function withMove(v) {
    const p = preview(v.a, v.b, v.mv); if (p.moves.includes(v.mv)) return p;
    v.mv = p.moves.find((id) => G.MOVES[id].el === p.te && G.MOVES[id].pow > 0) || p.moves[0] || null; return preview(v.a, v.b, v.mv);
  }
  function pairView(v, render, modal) {
    const all = roster(); if (!all.includes(v.a)) v.a = null; if (!all.includes(v.b)) v.b = null;
    const rank = (m) => (blocked(m) ? (unfit(m) ? 0 : 10) : 100) + bondOf(m), mons = all.slice().sort((p, q) => rank(q) - rank(p) || q.lv - p.lv);
    const pick = (m) => {
      if (m === v.a) v.a = null; else if (m === v.b) v.b = null; else { const why = blocked(m); if (why) { sfx('error'); G.ui.toast(unfit(m) ? LL(`${G.monName(m)}：${why}。`, `${G.monName(m)}: ${why}.`) : bondOf(m) < BOND ? LL(`${G.monName(m)} 和你还不够熟。去「更多玩法 · 小屋」陪陪它，好感到 Lv${BOND} 再来。`, `You and ${G.monName(m)} don't know each other well enough yet. Spend time with it in "More to Do · Cabin" and come back at Bond Lv${BOND}.`) : LL(`${G.monName(m)} 刚分过光，再赢 ${peek().rest[m.uid]} 场战斗就歇好了。`, `${G.monName(m)} has just shared its light. ${peek().rest[m.uid]} more win${peek().rest[m.uid] === 1 ? '' : 's'} and it will be rested.`), 3200); return; } if (!v.a) v.a = m; else v.b = m; }
      sfx('click'); v.mv = null; render();
    };
    const list = el('div', { class: 'ht-list' }, mons.map((m) => { const why = blocked(m), on = m === v.a ? LL('本体', 'Body Parent') : m === v.b ? LL('余光', 'Afterglow') : ''; return el('button', { class: 'ht-it' + (on ? ' on' : '') + (why ? ' off' : ''), 'data-uid': m.uid, onclick: () => pick(m) }, [icon(m, 40), el('div', {}, [el('b', { text: G.monName(m) }), el('small', {}, [elsOf(m.sp).slice(0, why ? 1 : 2).map(chip), LL(`Lv.${m.lv}　`, `Lv.${m.lv}\u00a0\u00a0`), why || on || LL(`好感 ${bondOf(m)}`, `Bond ${bondOf(m)}`)])])]); }));
    list.addEventListener('scroll', () => { v.top = list.scrollTop; }); setTimeout(() => { list.scrollTop = v.top; }, 0);
    const [cv, c] = hi(536, 132), p = v.a && v.b ? withMove(v) : null; cv.className = 'ht-cv';
    const W = 536, H = 132;
    live(cv, (t) => {
      const ca = v.a && lightOf(p ? p.be : el1(v.a.sp)), cb = v.b && lightOf(p ? p.te : el1(v.b.sp)); hills(c, W, H, t, ca, cb);
      [[v.a, 0.2, LL('本体', 'Body Parent'), LL('孩子长得像它', 'gives its looks')], [v.b, 0.8, LL('余光', 'Afterglow'), LL('孩子留着它的光', 'gives its light')]].forEach(([m, q, n, d], i) => {
        const x = W * q; c.beginPath(); c.ellipse(x, 102, 56, 11, 0, 0, TAU); c.fillStyle = 'rgba(245,238,220,.9)'; c.fill(); c.strokeStyle = '#22304f'; c.lineWidth = 2; c.stroke(); c.beginPath(); c.ellipse(x, 101, 42, 7, 0, 0, TAU); c.fillStyle = m ? mix(i ? cb : ca, 0.25) : '#8fb3b8'; c.fill();
        if (m) { const M = G.SPRITE_META && G.SPRITE_META[m.sp], bb = M && M.bb, tall = bb ? (bb[3] - bb[1]) * 2 * M.span : 90, wide = bb ? (bb[2] - bb[0]) * 2 * M.span : 90, L = G.SPECIES[m.sp].look; G.drawCreature(c, m.sp, x, 102, (Math.min(86 / tall, 130 / wide) * 100) / ((L && L.scale) || 1), { flip: !i, t: t + i, lum: !!m.lum, mark: G.markOf(m), noShadow: true }); }
        c.textAlign = 'center'; c.font = '700 13px "Noto Sans SC",sans-serif'; c.lineWidth = 3; c.strokeStyle = '#0f2434'; const s = m ? LL(`${n}：${G.monName(m)}`, `${n}: ${G.monName(m)}`) : LL(`${n}（${d}）`, `${n} (${d})`); c.strokeText(s, x, 127); c.fillStyle = '#fff6d0'; c.fillText(s, x, 127);
      });
      if (p) { for (let i = 0; i < 26; i++) { const q = (t * 0.35 + i / 13) % 1, sd = i % 2 ? 1 : -1, x = W / 2 + sd * W * 0.25 * (1 - q), y = 78 - Math.sin(q * Math.PI) * 44 - q * 26 + Math.sin(i * 9 + t) * 5; c.globalAlpha = Math.sin(q * Math.PI) * 0.9; c.fillStyle = sd < 0 ? ca : cb; c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); } c.globalAlpha = 1; drawEgg(c, W / 2, 51, 18, p.be, p.te, t, 0.5); }
    });
    const swap = v.a && v.b ? el('button', { class: 'btn small ht-swap', text: LL('对调', 'Swap'), onclick: () => { [v.a, v.b] = [v.b, v.a]; v.mv = null; render(); } }) : null;
    const main = el('div', { class: 'ht-main' }, [el('div', { class: 'ht-stage' }, [cv, swap])]);
    if (!p) {
      const one = v.a || v.b, n = mons.filter((m) => !blocked(m)).length;
      main.appendChild(el('div', { class: 'ht-empty' }, [el('div', { class: 'title', text: one ? LL('再请一位站上来', 'Now ask one more to step up') : LL('请两位和你很熟的伙伴站上来', 'Ask two partners who know you well to step up') }), el('div', { text: LL('先选的是本体，后选的留下余光。放上之后，结果会先给你看，不满意就换。', "The first one you pick is the Body Parent; the second leaves its Afterglow. You'll see the result before you decide, so swap them if it isn't what you want.") }), el('div', { text: TWO }), n < 2 ? el('div', { style: 'color:#ffd98a', text: LL(`能站上来的有 ${n} 位。去「更多玩法 · 小屋」抚摸、喂食、玩耍，好感到 Lv${BOND} 就行。`, `Partners ready to step up: ${n}. Pet, feed and play with them in "More to Do · Cabin". Bond Lv${BOND} is enough.`) }) : null]));
      return el('div', { class: 'ht' }, [list, main]);
    }
    const K = KINDS[p.k], c0 = p.cost, full = st().eggs.length >= slots(), known = peek().seen[p.be + '|' + p.te], M = v.mv && G.MOVES[v.mv];
    main.appendChild(el('div', { class: 'ht-info' }, [
      el('div', { class: 'ht-tr', style: '--c:' + lightOf(p.te) }, [el('div', {}, [el('b', { text: p.tr.name }), chip(p.be), ' + ', chip(p.te), LL('　', '\u00a0\u00a0'), kindTag(p.k), known ? null : el('span', { style: 'color:#7cf3dc', text: LL('没见过的余光', 'New Afterglow') })]), el('div', { text: p.tr.text + LL('。', '.') }), el('div', { class: 'muted', style: 'font-size:12px', text: K.text })]),
      el('div', { class: 'ht-row' }, [el('span', {}, [LL('会醒来 ', 'Will wake as '), el('b', { text: `${name(p.sp)} Lv.${p.lv}` })]), el('span', {}, [`${STAT[p.st]} `, el('b', { text: `+${K.lean}%` })]), el('span', {}, [LL('潜能 ', 'Potential '), el('b', { text: LL(`${p.iv[0]}～${p.iv[1]}`, `${p.iv[0]}–${p.iv[1]}`) })]), el('span', {}, [LL('需要暖意 ', 'Warmth needed '), el('b', { text: String(p.need) })])]),
      el('div', { text: LL(`从 ${G.monName(v.b)} 那里带走一招：`, `Move handed on by ${G.monName(v.b)}: `) + (M ? LL(`${M.name}（${M.pow ? '威力 ' + M.pow : '变化'}）`, `${M.name} (${M.pow ? 'Power ' + M.pow : 'Support'})`) : LL('它没有能传下去的招式', 'it has no move to hand on')) }),
      el('div', { class: 'ht-mv' }, p.moves.map((id) => el('button', { class: id === v.mv ? 'on' : '', title: G.MOVES[id].desc || '', 'data-mv': id, onclick: () => { v.mv = id; sfx('click'); render(); } }, [chip(G.MOVES[id].el), el('span', { text: G.MOVES[id].name }), el('small', { text: G.MOVES[id].pow || LL('变', 'Sup.') })])))]));
    const why = full ? (slots() < 2 ? LL(`已经带着一颗光卵。孵出 ${SLOT2} 颗之后可以带两颗`, `You're already carrying a Light Egg. Hatch ${SLOT2} and you can carry two`) : LL('两颗光卵都还没醒', 'Neither Light Egg has woken yet')) : !M ? LL('没有能传的招式', 'No move to hand on') : lack(c0);
    const cost = Object.keys(c0.ore).map((id) => `${G.ITEMS[id].name} ${G.itemCount(id)}/${c0.ore[id]}`).concat(LL(`星币 ${c0.coins}`, `Star Coins ${c0.coins}`)).join(LL('　', '\u00a0\u00a0'));
    main.appendChild(el('div', { class: 'ht-pay' }, [el('div', { class: 'c' }, [el('div', { text: cost }), el('div', { class: why ? 'bad' : '', text: why ? why + LL('。', '.') : LL(`分过光的两位要歇 ${REST} 场胜仗。`, `Both parents then rest until you've won ${REST} battles.`) })]), el('button', { class: 'btn primary', disabled: !!why, text: LL('叠一次光', 'Overlap Lights'), onclick: () => { const e = lay(v.a, v.b, v.mv); if (!e) { sfx('error'); return; } sfx('evolve'); v.a = v.b = null; v.tab = 'eggs'; v.born = e.id; render(); G.ui.toast(LL('台子上留下了一颗光卵。带着它走吧。', 'A Light Egg has been left on the stand. Take it along with you.'), 3200); if (G.quests.evaluate) G.quests.evaluate(); } })]));
    return el('div', { class: 'ht' }, [list, main]);
  }
  function eggView(v, render, modal) {
    const s = st(), cards = [];
    for (let i = 0; i < 2; i++) {
      const e = s.eggs[i];
      if (!e) { cards.push(el('div', { class: 'ht-egg', style: 'justify-content:center;color:#a9c0dc' }, i < slots() ? [el('div', { class: 'title', text: LL('空着的提篮', 'Empty Basket') }), el('div', { text: LL('去「叠光」请两位伙伴站上来，会留下一颗光卵。', 'Ask two partners to step up under "Overlap Lights". They will leave a Light Egg.') })] : [el('div', { class: 'title', text: LL('第二只提篮', 'Second Basket') }), el('div', { text: LL(`暖暖还在编。孵出 ${SLOT2} 颗光卵后交给你（${Math.min(s.born, SLOT2)}/${SLOT2}）。`, `Cozy is still weaving it. It's yours once you've hatched ${SLOT2} Light Eggs (${Math.min(s.born, SLOT2)}/${SLOT2}).`) })])); continue; }
      const [cv, c] = hi(200, 170), k = e.got / e.need, t = trait(e.be, e.te, e.k), here = G.S.team.filter((m) => m.uid === e.a.uid || m.uid === e.b.uid).length;
      live(cv, (T) => { c.clearRect(0, 0, 200, 170); const go = ready(e); drawEgg(c, 100, 90 - (go ? Math.abs(Math.sin(T * 5)) * 4 : 0), 42, e.be, e.te, T, k, { tilt: Math.sin(T * (go ? 9 : 1.3)) * (go ? 0.1 : 0.03), crack: go ? 0.35 : 0 }); });
      cards.push(el('div', { class: 'ht-egg' }, [cv, el('div', { class: 'title', text: LL(`${name(e.sp)}的光卵`, `${name(e.sp)} Light Egg`) }), el('p', {}, [kindTag(e.k), LL(`${e.a.name} 与 ${e.b.name}`, `${e.a.name} and ${e.b.name}`)]), el('p', { class: 'muted', text: LL(`余光「${t.name}」　带着「${G.MOVES[e.mv] ? G.MOVES[e.mv].name : '？'}」`, `Afterglow: ${t.name}\u00a0\u00a0 Move: ${G.MOVES[e.mv] ? G.MOVES[e.mv].name : '?'}`) }),
        el('div', { class: 'bar' }, [el('div', { class: 'fill', style: `width:${Math.min(100, k * 100)}%` })]), el('p', {}, [LL('暖意 ', 'Warmth '), el('b', { class: 'num', text: `${Math.floor(e.got)} / ${e.need}` })]),
        ready(e) ? el('button', { class: 'btn primary', text: LL('叫醒它', 'Wake It'), onclick: () => { modal.close(); scene(e); } }) : el('p', { class: 'muted', style: 'font-size:12px', text: LL(`赢一场 +2，双亲每有一位在队伍里再 +1（现在 ${here} 位）；对手是巡航员、首领或在塔里再 +1。每走 ${STEPS} 步 +1。对手比队伍低 20 级以上，赢一场只 +1。`, `Each win gives +2, and +1 for each parent on your team (now: ${here}). Wayfarers, bosses and tower battles give another +1. Every ${STEPS} steps give +1. If the foe is 20 or more levels below your team, a win gives only +1.`) }),
        el('button', { class: 'btn small ht-drop', text: LL('不带它了', 'Leave It'), onclick: () => askDrop(e, render) })]));
    }
    return el('div', { class: 'ht-eggs' }, cards);
  }
  function askDrop(e, render) {
    G.ui.modal({ title: LL('把光还回去？', 'Give the light back?'), compact: true, body: el('p', { class: 'ui-confirm-text', text: LL(`${name(e.sp)}的光卵会散开，光回到 ${e.a.name} 和 ${e.b.name} 身上，它们不用再歇。\n攒下的暖意（${Math.floor(e.got)} / ${e.need}）没有了，花掉的矿石和星币也不退。`, `The ${name(e.sp)} Light Egg will scatter, and its light will go back to ${e.a.name} and ${e.b.name}. They won't need to rest anymore.\nThe Warmth you've gathered (${Math.floor(e.got)} / ${e.need}) will be lost, and the ore and Star Coins won't be returned.`) }), buttons: [
      { label: LL('继续带着', 'Keep Carrying It'), primary: true },
      { label: LL('还回去', 'Give It Back'), danger: true, onClick: (close) => { close(); if (discard(e)) { sfx('aw_fade'); G.ui.toast(LL('光卵散成两束光，各自回去了。', 'The Light Egg parted into two lights, and each went home.'), 3000); } render(); } }] });
  }
  function dexView(v) {
    const seen = st().seen, n = Object.keys(seen).length, box = el('div', { class: 'ht-dex' });
    const first = Object.keys(seen)[0]; if (!v.cell) v.cell = first || 'flame|tide';
    const head = (e) => el('div', { class: 'ht-hd', style: 'background:' + lightOf(e), text: G.ELS[e].name });
    const draw = () => {
      const [be, te] = v.cell.split('|'), k = kindOf(be, te), t = trait(be, te, k), ok = seen[v.cell];
      const grid = el('div', { class: 'ht-grid' }, [el('div'), ...ELS.map(head)]);
      ELS.forEach((r) => { grid.appendChild(head(r)); ELS.forEach((c) => { const key = r + '|' + c; grid.appendChild(el('button', { class: 'ht-cell' + (key === v.cell ? ' on' : ''), 'aria-label': LL(`${G.ELS[r].name} 与 ${G.ELS[c].name}`, `${G.ELS[r].name} and ${G.ELS[c].name}`), style: seen[key] ? `background:linear-gradient(135deg,${lightOf(r)},${lightOf(c)})` : '', text: seen[key] ? '✦' : '', onclick: () => { v.cell = key; sfx('click'); draw(); } })); }); });
      box.replaceChildren(grid, el('div', { class: 'ht-side' }, [el('div', { class: 'title big', text: LL(`见过的余光 ${n} / ${ELS.length * ELS.length}`, `Afterglows seen: ${n} / ${ELS.length * ELS.length}`) }), el('p', { class: 'muted', text: LL('左边一列是本体，上面一行是余光。孵出来一次，那一格就亮。', 'Rows are the Body Parent, columns the Afterglow. Hatch a pairing once and its square lights up.') }),
        el('div', { class: 'ht-tr', style: '--c:' + lightOf(te) }, [el('div', {}, [el('b', { text: t.name })]), el('div', { style: 'margin:3px 0' }, [chip(be), ' + ', chip(te), LL('　', '\u00a0\u00a0'), kindTag(k)]), el('div', { text: t.text + LL('。', '.') })]),
        el('p', { text: ok ? LL(`孵出过 ${ok} 次。`, `Times hatched: ${ok}.`) : LL('还没有孵出来过。', 'Not hatched yet.') }), el('p', { class: 'muted', text: KINDS[k].text })]));
    };
    draw(); return box;
  }
  const dex = () => { css(); G.ui.modal({ title: LL('余光谱', 'Afterglow Chart'), wide: true, body: dexView({}) }); };

  // ================================================================ waking up: three stirs, the third one shorter
  let playing = false;
  function scene(egg) {
    if (playing) return; const res = hatch(egg); if (!res) return; playing = true; css();
    const m = res.mon, h = m.hx, t0 = trait(h.be, h.te, h.k), W = 776, H = 350, [cv, c] = hi(W, H), cap = el('div', { class: 'ht-cap' }), wrap = el('div', { class: 'ht-scene' }, [cv, cap]);
    if (G.spriteWhen) G.spriteWhen(m.sp, () => {}); // load the picture while the egg still rocks
    const BEAT = [[0.7, 0.75, LL('一下。', 'Once.')], [1.9, 0.75, LL('两下。', 'Twice.')], [3.1, 0.42, LL('第三下，短了一点。', 'The third time, a little shorter.')]], OPENS = 4.1, END = 6.2; let skip = 0, done = false, beat = -1;
    const box = G.ui.modal({ title: LL('光卵醒了', 'The Light Egg Woke'), wide: true, closable: false, body: wrap, onClose: () => { playing = false; } });
    wrap.addEventListener('pointerdown', () => { if (!done) skip = Math.max(skip, 1); });
    const finish = () => {
      done = true; cap.textContent = ''; const mv = G.MOVES[h.mv];
      wrap.appendChild(el('div', { class: 'ht-res' }, [el('h3', { text: G.monName(m) }), el('p', {}, [LL(`Lv.${m.lv}　`, `Lv.${m.lv}\u00a0\u00a0`), chip(el1(m.sp)), LL(`　双亲：${h.a[0]}、${h.b[0]}`, `\u00a0\u00a0 Parents: ${h.a[0]}, ${h.b[0]}`)]), el('div', { class: 'ht-tr', style: '--c:' + lightOf(h.te) }, [el('b', { text: t0.name }), el('div', { text: t0.text + LL('。', '.') })]), el('p', { text: LL(`${STAT[h.st]} +${KINDS[h.k].lean}%，像 ${h.b[0]}。`, `${STAT[h.st]} +${KINDS[h.k].lean}%, just like ${h.b[0]}.`) }), mv ? el('p', { text: LL(`刚睁眼就会「${mv.name}」，那是 ${h.b[0]} 的招式。`, `It opened its eyes already knowing ${mv.name}, one of ${h.b[0]}'s moves.`) }) : null,
        el('p', { class: 'muted', text: (res.fresh ? LL('余光谱上亮了新的一格。', 'A new square is lit on the Afterglow Chart. ') : '') + (res.where === 'box' ? LL('队伍满了，它先去了星灵仓库。', 'Your team is full, so it went to Lumen Storage. ') : LL('它跟进了队伍。', 'It has joined your team. ')) + (res.slot2 ? LL('暖暖编好了第二只提篮，以后能带两颗光卵。', 'Cozy has finished the second basket. You can carry two Light Eggs from now on.') : '') }),
        el('div', { style: 'margin-top:auto;display:flex;gap:8px;justify-content:flex-end' }, [G.panels.monDetail ? el('button', { class: 'btn', text: LL('看看它', 'Take a Look'), onclick: () => { box.close(); G.panels.monDetail(m); } }) : null, el('button', { class: 'btn primary', text: LL('一起走吧', 'Come Along'), onclick: () => box.close() })])]));
      if (G.quests.evaluate) G.quests.evaluate();
    };
    live(cv, (T0) => {
      let t = T0; if (skip) { if (skip === 1) skip = 1 + Math.max(0, OPENS - T0); t = T0 + skip - 1; }
      hills(c, W, H, t, null, null); const cx = done || t > OPENS + 1 ? W / 2 - 190 * G.clamp((t - OPENS - 1) / 0.8, 0, 1) : W / 2, a = lightOf(h.be), b = lightOf(h.te); glow(c, cx, 190, 230, b, 0.3);
      c.beginPath(); c.ellipse(cx, 292, 120, 20, 0, 0, TAU); c.fillStyle = 'rgba(245,238,220,.92)'; c.fill(); c.strokeStyle = '#22304f'; c.lineWidth = 2.5; c.stroke(); c.beginPath(); c.ellipse(cx, 290, 92, 13, 0, 0, TAU); c.fillStyle = mix(b, 0.3); c.fill();
      let tilt = 0, crack = 0, flash = 0;
      BEAT.forEach(([at, len, s], i) => { const q = (t - at) / len; if (q >= 0) { crack = (i + 1) / 3; if (q < 1) { tilt = Math.sin(q * TAU * 2) * 0.16 * (1 - q); flash = Math.sin(q * Math.PI) * 0.5; } if (beat < i && t < OPENS) { beat = i; cap.textContent = s; sfx('shake'); } } });
      if (t < OPENS) { if (flash) glow(c, cx, 225, 150, '#fffbe0', flash); drawEgg(c, cx, 236, 48, h.be, h.te, t, 1, { tilt, crack }); }
      else {
        if (beat < 9) { beat = 9; cap.textContent = LL('迟到的光，到了。', 'The late light has arrived.'); sfx('evolve'); }
        const q = t - OPENS, M = G.SPRITE_META && G.SPRITE_META[m.sp], bb = M && M.bb, L = G.SPECIES[m.sp].look, tall = bb ? Math.max((bb[3] - bb[1]) * 2 * M.span, (bb[2] - bb[0]) * 1.6 * M.span) : 90, grow = Math.min(1, q / 0.7), e = 1 + 2.7 * Math.pow(grow - 1, 3) + 1.7 * Math.pow(grow - 1, 2);
        G.drawCreature(c, m.sp, cx, 290, Math.max(0.1, e) * (190 / tall) * 100 / ((L && L.scale) || 1), { t, lum: !!m.lum, mark: h.te, hurt: G.clamp(1 - q / 0.9, 0, 1), flip: true });
        for (let i = 0; i < 16; i++) { const ang = i * 2.4, d = 30 + q * (90 + (i % 5) * 26), y = 236 + Math.sin(ang) * d * 0.7 + q * q * 60; c.globalAlpha = Math.max(0, 1 - q / 1.5); c.save(); c.translate(cx + Math.cos(ang) * d, y); c.rotate(ang + q * 4); c.fillStyle = i % 2 ? mix(a, 0.4) : mix(b, 0.3); c.beginPath(); c.moveTo(0, -9); c.lineTo(8, 6); c.lineTo(-7, 7); c.closePath(); c.fill(); c.restore(); } c.globalAlpha = 1;
        if (q < 0.7) { c.fillStyle = `rgba(255,252,230,${0.9 * (1 - q / 0.7)})`; c.fillRect(0, 0, W, H); }
      }
      if (t > END && !done) finish();
    });
  }

  // ================================================================ badge on ship and planets
  let badgeKey = '';
  function badge(force) {
    if (!G.ui || !G.ui.layer) return; const on = (G.sceneName === 'ship' || G.sceneName === 'world') && G.S.started && peek().eggs && peek().eggs.length, eggs = on ? st().eggs : [];
    const key = eggs.length ? G.sceneName + eggs.map((e) => e.id + ':' + Math.floor(e.got)).join() : ''; if (key === badgeKey && (!key || document.getElementById('ui-layer-hatch')) && !force) return; badgeKey = key;
    if (!key) { G.ui.removeLayer('hatch'); return; }
    css(); const L = G.ui.layer('hatch');
    L.replaceChildren(el('div', { class: 'ht-badge', style: `top:${G.sceneName === 'ship' ? 48 : 134}px` }, eggs.map((e) => {
      const [cv, c] = hi(46, 46), k = Math.min(1, e.got / e.need), go = ready(e);
      live(cv, (t) => { c.clearRect(0, 0, 46, 46); c.beginPath(); c.arc(23, 23, 21, 0, TAU); c.fillStyle = 'rgba(10,18,44,.72)'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(160,200,230,.25)'; c.stroke(); c.beginPath(); c.arc(23, 23, 21, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.strokeStyle = go ? '#ffe36e' : lightOf(e.te); c.stroke(); drawEgg(c, 23, 24, 10, e.be, e.te, t, k * 0.6, { tilt: go ? Math.sin(t * 9) * 0.2 * Math.max(0, Math.sin(t * 2)) : 0 }); });
      return el('button', { class: go ? 'go' : '', title: LL(`${name(e.sp)}的光卵　暖意 ${Math.floor(e.got)}/${e.need}`, `${name(e.sp)} Light Egg · Warmth ${Math.floor(e.got)}/${e.need}`), 'aria-label': LL('光卵', 'Light Egg'), onclick: () => { if (G.ui.isBlocking()) return; if (ready(e)) scene(e); else open('eggs'); } }, [cv, el('small', { text: go ? LL('醒了', 'Awake') : `${Math.floor(e.got)}/${e.need}` })]);
    })));
  }
  G.on('scene', () => badge(true));
  setInterval(() => { try { walk(); badge(); } catch (e) { console.error(e); } }, 1000);

  // ================================================================ detail panel, stand on the ship, menu, codex, log
  (G.monDetailExt = G.monDetailExt || []).push((mon) => {
    const h = hx(mon); if (!h) return null; css(); const t = traitOf(mon), mv = G.MOVES[h.mv], par = (p, n) => el('span', { class: 'ht-par' }, [G.SPECIES[p[1]] ? G.ui.monIcon(p[1], 30) : null, el('span', {}, [`${p[0]}`, el('span', { class: 'muted', text: LL(`（${n}）`, ` (${n})`) })])]);
    return el('div', { class: 'ht-detail' }, [el('div', { class: 'sf-sec', style: 'margin-top:12px', text: LL('余光', 'Afterglow') }), el('div', { class: 'ht-tr', style: '--c:' + lightOf(h.te) + ';font-size:13px' }, [el('div', {}, [el('b', { text: t.name }), kindTag(h.k)]), el('div', { text: LL(`${t.text}。`, `${t.text}.`) }), el('div', { style: 'color:#9ff0dc', text: `${STAT[h.st]} +${KINDS[h.k].lean}%` + (mv ? LL(`　传下的招式「${mv.name}」`, `\u00a0\u00a0 Handed-on move: ${mv.name}`) : '') }), el('div', { class: 'row', style: 'margin-top:3px;gap:4px 14px' }, [LL('双亲：', 'Parents: '), par(h.a, LL('本体', 'Body Parent')), par(h.b, LL('余光', 'Afterglow'))])])]);
  });
  function visit() {
    if (peek().met) return open();
    G.ui.dialog([LL('滴——暖暖在擦台子。上次有两位伙伴并排睡在这里，读数多出来一点点。', 'Beep. Cozy was wiping down the stand. Last time, two partners slept here side by side, and the reading came out slightly too high.'), LL('不是仪器坏了。它们挨得近，两边的光叠在一起，中间就多了一小份。旧手册写：光本来是一束，靠近了会想起来。', 'The instrument is not broken. They lay close together, their lights overlapped, and there was a small share extra in the middle. The old manual says: light was one beam to begin with, and up close, it remembers.'),
      LL('多出来的那份会自己裹成一颗光卵。双亲的光一点也没少，暖暖量了三遍。', 'The extra share wraps itself up into a Light Egg. The parents lose no light at all. Cozy measured three times.'), LL('你带着它走路、打架，它就慢慢暖起来。急不得，它在路上。醒来的孩子像一位，身上又留着另一位的余光。', "Carry it as you walk and battle, and it will slowly warm. It can't be hurried; it is on its way. The little one that wakes will look like one parent and keep the Afterglow of the other."), LL('请挑两位和你很熟的伙伴。站上去的时候，请不要挤。', 'Please choose two partners who know you well. When they step onto the stand, no crowding, please.')], { speaker: WHO, onDone() { st().met = 1; G.save(); if (G.quests.evaluate) G.quests.evaluate(); open('pair'); } });
  }
  const AT = { x: 160, y: 506 };
  (G.shipExt = G.shipExt || []).push((room) => (room === 'medbay' && has() ? [{ id: 'ht_stand', x: AT.x, y: AT.y, hw: 48, h: 92, label: LL('分光台', 'Lightsharing Stand'), mark: !peek().met || (peek().eggs || []).some((e) => goodEgg(e) && ready(e)) ? '!' : null, draw: (c, t, hot) => { c.save(); c.translate(AT.x, AT.y); drawStand(c, t, hot); c.restore(); }, onClick: visit }] : []));
  if (G.addExtra) G.addExtra({ id: 'hatch', label: LL('光卵', 'Light Egg'), hint: LL('两位伙伴叠光，孵出新伙伴', 'Two partners overlap their lights and hatch a new one'), open: () => (has() ? visit() : open()) });
  (G.codexExt = G.codexExt || []).push({ id: 'hatch', label: LL('余光谱', 'Afterglow Chart'), open: dex });
  if (G.quests && G.quests.add) {
    const Q = (id, req, title, desc, goal, value, reward) => G.quests.add({ id: 'ht_' + id, tag: LL('光卵', 'Light Egg'), req: [req], title, desc, goal, value, reward }), kinds = () => Object.keys(peek().seen || {}).length;
    Q(1, 'm_boss_pyra', LL('光卵 · 请不要挤', 'Light Egg · No Crowding, Please'), LL(`暖暖在医疗舱支了一张分光台。请两位小屋好感到 Lv${BOND} 的伙伴站上去，叠出第一颗光卵。`, `Cozy has set up a Lightsharing Stand in the Medbay. Ask two partners with Cabin Bond Lv${BOND} to step up and overlap their lights into a first Light Egg.`), 1, () => Math.min(1, peek().made || 0), { coins: 300, items: { potion2: 2 } });
    Q(2, 'ht_1', LL('光卵 · 它在路上', 'Light Egg · On Its Way'), LL('带着光卵走路、打架。双亲在队伍里，它暖得更快。等它动了三下，就叫醒它。', 'Carry the Light Egg as you walk and battle. It warms faster with its parents on your team. Once it has stirred three times, wake it.'), 1, () => Math.min(1, peek().born || 0), { coins: 500, items: { capsule2: 3 } });
    Q(3, 'ht_2', LL('光卵 · 像谁多一点', 'Light Egg · Whom It Takes After'), LL('让带着余光的孩子留在队伍里，一起赢下 10 场战斗。', 'Keep a little one with an Afterglow on your team and win 10 battles together.'), 10, () => Math.min(10, peek().wins || 0), { coins: 800, items: { notes: 2 } });
    Q(4, 'ht_2', LL('光卵 · 第二只提篮', 'Light Egg · The Second Basket'), LL('孵出 3 颗光卵。暖暖正在编第二只提篮，编好就交给你。', "Hatch 3 Light Eggs. Cozy is weaving a second basket, and it's yours when it's done."), SLOT2, () => Math.min(SLOT2, peek().born || 0), { coins: 1000, items: { capsule3: 1 } });
    Q(5, 'ht_4', LL('光卵 · 十种叫法', 'Light Egg · Ten Names'), LL('在余光谱上点亮 10 格不同的余光。本体和余光对调，也算另一种。', 'Light 10 different squares on the Afterglow Chart. Swapping the Body Parent and the Afterglow counts as another one.'), 10, () => Math.min(10, kinds()), { coins: 3000, items: { capsule3: 2, remint: 2 } });
  }
  G.hatch = { KINDS, TRACE, PLACE, BOND, REST, SLOT2, STEPS, open, dex, scene, lay, hatch, discard, lightOf, preview, blocked, unfit, trait, traitOf, kindOf, warm, winWarmth, ready, slots, rootOf, state: st, source, drawEgg };
})();
