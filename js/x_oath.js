// 守护者誓约: every beaten guardian can be fought again and again, under burdens the pilot chooses. Each burden is worth
// points; the best score per guardian is kept on the wall in the hangar and opens lasting rewards. Load after the core files.
// State: G.S.flags.oa_st (missing = never sworn) =
//   { best:{pid:score}, tier:{pid:0..4}, won:{pid:n}, last:{pid:{burden:tier}}, pity:{pid:n}, lum:{pid:1}, sum:n, titles:[..], worn }
// How a burden is enforced: the battle object is wrapped where it is created (opts.oath). Creatures left out are replaced by
// fainted stand-ins in the engine's own team list, forbidden actions never reach the engine, effects are written into the
// sides (stages, barrier, HP) after each turn as ordinary events, and a missed turn limit ends the fight as a loss.
(function () {
  const G = window.G, TAU = Math.PI * 2;
  const has = () => !!(G.S && G.S.flags);
  const EMPTY = { best: {}, tier: {}, won: {}, last: {}, pity: {}, lum: {}, sum: 0, titles: [], worn: '' };
  const peek = () => (has() && G.S.flags.oa_st) || EMPTY; // read only
  const st = () => {
    const f = G.S.flags, s = f.oa_st && typeof f.oa_st === 'object' ? f.oa_st : (f.oa_st = {});
    for (const k in EMPTY) if (s[k] == null || typeof s[k] !== typeof EMPTY[k]) s[k] = JSON.parse(JSON.stringify(EMPTY[k]));
    return s;
  };
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* sound off */ } };

  // ---------- guardians: read from the planet data, so places added later join by themselves ----------
  const places = () => (G.allPlanets ? G.allPlanets() : G.PLANET_ORDER).filter((p) => bossArea(p) && G.SPECIES[bossArea(p).boss.sp]);
  const bossArea = (pid) => { const p = G.PLANETS[pid]; return p && (p.areas || []).find((a) => a.boss); };
  const bossOf = (pid) => bossArea(pid).boss;
  const beaten = (pid) => has() && !!G.S.flags[bossOf(pid).flag];
  // attack and defence at equal level, found by simulation (tests/x_oath.mjs tune): [at its own level, at Lv.60 and above]
  const TRIM = { verda: [0.37, 0.64], marea: [0.45, 0.86], pyra: [0.69, 0.82], volta: [0.6, 0.79], terron: [1.16, 1.53], aeris: [0.78, 0.68], nebula: [0.72, 0.71], mire: [0.51, 0.72], ferra: [0.74, 1], glacia: [0.95, 0.94], umbra: [0.99, 0.96], agon: [0.88, 0.86], sona: [1.2, 0.98] }, HP = 1.35;
  const trim = (pid, lv) => { const lo = bossOf(pid).lv, q = TRIM[pid] || [Math.min(0.95, 0.72 + lo * 0.007), 0.95]; return q[0] + (q[1] - q[0]) * (lo >= 60 ? 0 : G.clamp((lv - lo) / (60 - lo), 0, 1)); };
  const VOICE = { // o = offers the oath · w = after a won oath · l = after a lost one · t = title for the third mark
    verda: { t: '踏苔无声', o: LL('林子记得你的脚步。这一次，让我看看你肯放下什么。', 'The woods remember your steps. This time, let me see what you are willing to put down.'), w: LL('放下得越多，站得越稳。树也是这样长的。', 'The more you put down, the steadier you stand. Trees grow that way too.'), l: LL('不急。苔藓爬过这块石头，用了三百年。', 'No hurry. The moss took three hundred years to cross this stone.') },
    marea: { t: '和声者', o: LL('同一首歌，换个难唱的调子，你还敢开口吗？', 'The same song, in a harder key. Do you still dare to open your mouth?'), w: LL('……这个音，我一个人是唱不出来的。', '... That note is one I could never have sung alone.'), l: LL('潮水退了会再来。你也是。', 'The tide goes out and comes back. So will you.') },
    pyra: { t: '借火人', o: LL('空着手来的？哼，有胆量。说吧，想让我烧掉你哪条退路。', 'Empty-handed, are you? Hah, you\'ve got nerve. Go on, then. Which way out do you want me to burn?'), w: LL('痛快！炉子好久没有这么旺了。', 'Now that\'s more like it! The furnace hasn\'t roared like this in years.'), l: LL('烧焦的只是一层皮。回炉，再来。', 'It\'s only the skin that got scorched. Back in the furnace, and try again.') },
    volta: { t: '追雷的人', o: LL('讲定了就别反悔。雷从不劈第二次同一个借口。', 'Once it\'s agreed, no going back on it. Lightning never strikes the same excuse twice.'), w: LL('你比雷声先到。', 'You got here before the thunder.'), l: LL('慢了。慢得不多。', 'Slow. Not by much.') },
    terron: { t: '与石同重', o: LL('说出来的誓，我替你刻。刻下的字，我不替你改。', 'Speak the oath and I will carve it. What I have carved, I will not change for you.'), w: LL('这一行刻得很深。风吹不平。', 'This line is cut deep. No wind will smooth it over.'), l: LL('石头不笑人。它只等。', 'Stone does not laugh at anyone. It only waits.') },
    aeris: { t: '乘风不坠', o: LL('翅膀上多挂一块石头，风才肯告诉你它有多大。', 'Hang one more stone on your wings. Only then will the wind tell you how big it is.'), w: LL('背着那么多东西，你还是飞起来了。', 'All that weight on your back, and still you flew.'), l: LL('落地也算一种飞法。拍拍羽毛。', 'Landing is a kind of flying too. Shake out your feathers.') },
    nebula: { t: '守环之友', o: LL('从前我考你，是怕你走不到这里。如今换你来考自己。', 'I used to test you because I feared you would never get this far. Now it\'s your turn to test yourself.'), w: LL('你把自己逼到了黑处，然后亮了一下。我看见了。', 'You drove yourself into the dark, and then you shone, just once. I saw it.'), l: LL('星星熄过很多次。没有人记得，因为后来都亮了。', 'The stars have gone out many times. No one remembers, because they always came back on.') },
    mire: { t: '百味皆尝', o: LL('左边说你太瘦，右边说你太急。中间这个想问：这回打算少带点什么？', 'The left one says you\'re too thin. The right one says you\'re too hasty. The middle one would like to know: what will you leave out this time?'), w: LL('（三只瓶首一起打了个嗝。看起来，是夸奖。）', '(All three pitcher heads burp at once. It seems to be a compliment.)'), l: LL('不苦。记住这个味道，下回就不怕了。', 'It isn\'t bitter. Remember the taste, and next time it won\'t scare you.') },
    ferra: { t: '持钥人', o: LL('来访登记：熟人。规程新增一条，自愿加难，后果自负。请逐项勾选。', 'Visitor log: acquaintance. New regulation: difficulty may be raised voluntarily, at own risk. Please tick each item that applies.'), w: LL('核对完毕，全部履约。第一千零一把钥匙，给你留着。', 'Check complete. All terms met. Key one thousand and one has been kept for you.'), l: LL('本次记录：未通过。备注：准许无限次重考。', 'Result on file: not passed. Note: unlimited retakes approved.') },
    glacia: { t: '并肩站着的人', o: LL('你也想背点什么试试吗？慢慢说，我站得住。', 'You\'d like to try carrying something too? Take your time and tell me. I can stand here.'), w: LL('原来有人陪着站，雪就没有那么重。', 'So the snow isn\'t as heavy when someone stands beside you.'), l: LL('躺一会儿吧。雪很软的。', 'Lie down a while. The snow is very soft.') },
    agon: { t: '第四十八声鼓', o: LL('鼓皮绷紧了。你自己说，这一场绑哪只手。', 'The drumhead is tight. You tell me which hand we tie for this bout.'), w: LL('咚！这一声，是替你敲的。', 'Boom! I struck that one for you.'), l: LL('倒下的人先行礼，再站起来。规矩就这一条。', 'Whoever falls bows first, then gets up. That\'s the only rule there is.') },
    umbra: { t: '不吹灭的灯', o: LL('你的影子刚才点了头。那么，把你想藏起来的那一样，留在幕外。', 'Your shadow nodded just now. Then leave the one thing you\'d like to hide outside the curtain.'), w: LL('嘘，听。整座天坑都在替你鼓掌，只是没有声音。', 'Hush, listen. The whole pit is applauding you. It just doesn\'t make a sound.'), l: LL('你的影子还站着呢。去，把它领回来。', 'Your shadow is still standing. Go on, bring it home.') },
    sona: { t: '第八种声音', o: LL('你的脚步里有七种声音。这回去掉几种，剩下的，要唱得更响。', 'There are seven voices in your footsteps. Take a few away this time, and let the rest sing louder.'), w: LL('学会了。今晚整片沙海都会唱你这一段。', 'I\'ve learned it. Tonight the whole sea of sand will be singing your part.'), l: LL('唱破音的那一句，我也喜欢。再来一遍。', 'I liked the line where your voice cracked, too. Once more.') },
  };
  const voice = (pid) => VOICE[pid] || { t: LL(bossOf(pid).name + '的誓友', bossOf(pid).name + '\'s Oath-Friend'), o: LL('还想再打一场？那就先告诉我，你愿意背上什么。', 'Another bout? Then tell me first what you are willing to carry.'), w: LL('说到，做到。', 'You said it. You did it.'), l: LL('誓还在石头上。随时回来。', 'The oath is still on the stone. Come back anytime.') }; const TT = (t) => ({ 踏苔无声: 'Silent on Moss', 和声者: 'Harmonizer', 借火人: 'Fire-Borrower', 追雷的人: 'Thunder-Chaser', 与石同重: 'Heavy as Stone', 乘风不坠: 'Rides the Wind', 守环之友: 'Friend of the Ring', 百味皆尝: 'Tasted Everything', 持钥人: 'Keyholder', 并肩站着的人: 'Stands Beside', 第四十八声鼓: 'Forty-Eighth Drumbeat', 不吹灭的灯: 'Unsnuffed Lamp', 第八种声音: 'The Eighth Voice', 立誓的人: 'Oathmaker', 负石而行: 'Walks with Stones', 石壁常客: 'Regular at the Wall', 群星见证: 'Witnessed by Stars', 不毁之约: 'Unbroken Vow' })[t] || t; // titles are kept in the save in Chinese; TT gives the English one where they are drawn

  // ---------- burdens ----------
  // p = points per tier · d = text per tier
  const LIST = [
    { id: 'empty', n: LL('空手', 'Empty-Handed'), p: [2], d: [LL('不能使用任何道具。', 'No items at all.')] },
    { id: 'few', n: LL('寡众', 'Outnumbered'), p: [2, 4], cap: [4, 3], d: [LL('最多派 4 只星灵。', 'Send at most 4 Lumens.'), LL('最多派 3 只星灵。', 'Send at most 3 Lumens.')] },
    { id: 'duo', n: LL('双色', 'Two Colors'), p: [3], d: [LL('出战的星灵只能来自两种属性。', 'Your Lumens may share only two elements.')] },
    { id: 'hurt', n: LL('带伤', 'Wounded'), p: [2, 4], frac: [0.75, 0.5], d: [LL('你的星灵以 75% 体力开战。', 'Your Lumens start at 75% HP.'), LL('你的星灵以 50% 体力开战。', 'Your Lumens start at 50% HP.')] },
    { id: 'kin', n: LL('同行', 'Company'), p: [2, 3], d: [LL('守护者先派出 1 位同伴。', '1 companion fights before the guardian.'), LL('守护者先派出 2 位同伴。', '2 companions fight before the guardian.')] },
    { id: 'rise', n: LL('高鸣', 'Loud Call'), p: [2, 4], k: [0.05, 0.1], d: [LL('守护者的等级提高 5%。', 'The guardian\'s level is 5% higher.'), LL('守护者的等级提高 10%。', 'The guardian\'s level is 10% higher.')] },
    { id: 'clock', n: LL('限时', 'Time Limit'), p: [2, 4], turns: [12, 8], more: 4, d: [LL('12 回合内取胜，每位同伴加 4 回合。', 'Win within 12 turns; +4 per companion.'), LL('8 回合内取胜，每位同伴加 4 回合。', 'Win within 8 turns; +4 per companion.')] },
    { id: 'echo', n: LL('异律', 'Foreign Rule'), p: [2], d: [LL('守护者借来另一颗星的规则。', 'The guardian borrows another planet\'s rule.')] },
    { id: 'blunt', n: LL('藏锋', 'Hidden Edge'), p: [2], d: [LL('你的克制招式只算普通效果。', 'Your strong matchups hit for normal damage.')] },
    { id: 'stand', n: LL('守位', 'Hold Position'), p: [1], d: [LL('星灵倒下时才能换。', 'Swap only when a Lumen is down.')] },
    { id: 'swell', n: LL('渐强', 'Crescendo'), p: [3], every: 4, d: [LL('每 4 回合，对手攻击、特攻升 1 级。', 'Every 4 turns, foe\'s Attack and Spirit +1.')] },
    { id: 'bare', n: LL('卸甲', 'Shed Armor'), p: [2], d: [LL('你的星灵登场时，双防降 1 级。', 'Your Lumens enter with Defense and Ward -1.')] },
    { id: 'mist', n: LL('迷雾', 'Mist'), p: [2], d: [LL('你的星灵登场时，命中降 1 级。', 'Your Lumens enter with Accuracy -1.')] },
  ];
  const BY = {}; LIST.forEach((x) => { BY[x.id] = x; });
  const TIER_AT = [5, 10, 15, 20], TIER_N = [LL('铜痕', 'Bronze Mark'), LL('银痕', 'Silver Mark'), LL('金痕', 'Gold Mark'), LL('辉痕', 'Radiant Mark')], TIER_C = ['#d79a62', '#cfe0ee', '#ffd451', '#fff3b8'];
  const tierOf = (n) => TIER_AT.filter((t) => n >= t).length;

  // 异律: the rule comes from one of the story planets, a different one every week and for every guardian
  const ECHO = {
    verda: [LL('回春', 'Renewed Spring'), LL('体力第一次跌破 35% 时，恢复 20% 体力。', 'The first time its HP falls below 35%, it recovers 20% HP.')], marea: [LL('潮汐', 'Tides'), LL('奇数回合攻势 ×1.2，偶数回合守势 ×1.25。', 'Its attacks deal ×1.2 on odd turns; its guard is ×1.25 on even turns.')],
    pyra: [LL('熔甲', 'Molten Mail'), LL('登场时披上相当于最大体力 15% 的甲壳。', 'It enters wearing a shell worth 15% of its max HP.')], volta: [LL('惊怒', 'Startled Fury'), LL('体力第一次跌破 40% 时，速度提高 2 级，攻击与特攻提高 1 级。', 'The first time its HP falls below 40%, Speed rises by 2 stages, Attack and Spirit by 1.')],
    terron: [LL('岩心', 'Rockheart'), LL('每回合结束时抖落身上的异常状态和能力下降。', 'At the end of each turn it shakes off status conditions and lowered stats.')], aeris: [LL('逆风', 'Headwind'), LL('受到效果拔群的伤害时，把 1/4 反弹回去（不会击倒对方）。', 'When it takes a telling hit, it returns 1/4 of the damage (this can\'t knock you out).')],
    nebula: [LL('汲光', 'Light Draw'), LL('你每倒下一只星灵，它的攻击与特攻提高 1 级。', 'Each time one of your Lumens goes down, its Attack and Spirit rise by 1 stage.')],
  };
  const mix = (n) => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return (x ^ (x >>> 16)) >>> 0; };
  const now = { date: () => Date.now() }; // replaced by the tests
  const week = () => Math.floor((Math.floor((now.date() - new Date(now.date()).getTimezoneOffset() * 6e4) / 864e5) + 3) / 7); // weeks begin on Monday
  const resonant = () => { const w = week(), a = mix(w) % LIST.length, b = (a + 1 + (mix(w + 7919) % (LIST.length - 1))) % LIST.length; return [LIST[a].id, LIST[b].id]; };
  const strSum = (s) => Array.from(s).reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7);
  const echoOf = (pid) => { const pool = Object.keys(ECHO).filter((k) => k !== pid); return pool[mix(week() * 131 + strSum(pid)) % pool.length]; };
  const scoreOf = (bur) => { const r = resonant(); let n = 0; for (const id in bur) if (BY[id] && bur[id]) n += BY[id].p[bur[id] - 1] * (r.includes(id) ? 2 : 1); return n; };
  const clean = (bur) => { const o = {}; for (const id in bur || {}) if (BY[id] && bur[id] >= 1) o[id] = Math.min(BY[id].p.length, bur[id] | 0); return o; };
  // why a burden cannot be taken now ('' = it can): a burden that would bind nothing is worth nothing
  const barred = (id, tier) => (id === 'few' && G.S.team.length <= BY.few.cap[tier - 1] ? LL(`队伍里要多于 ${BY.few.cap[tier - 1]} 只星灵，才谈得上少带。`, `You need more than ${BY.few.cap[tier - 1]} Lumens on your team before you can bring fewer.`)
    : id === 'duo' && els(G.S.team).length < 3 ? LL('你的队伍本来就不到三种属性。', 'Your team has fewer than three elements to begin with.') : '');

  // ---------- who may enter ----------
  const elsOf = (m) => [].concat((G.SPECIES[m.sp] || {}).el || []);
  const els = (team) => [...new Set(team.flatMap(elsOf))];
  const pairs = (team) => { const e = els(team), out = []; e.forEach((a, i) => { out.push([a, a]); e.slice(i + 1).forEach((b) => out.push([a, b])); }); return out; };
  const covered = (team) => !team.length || pairs(team).some((q) => team.every((m) => elsOf(m).some((e) => q.includes(e))));
  // '' when these creatures keep the oath
  function refuse(bur, uids) {
    const team = G.S.team.filter((m) => uids.includes(m.uid));
    if (!team.length) return LL('至少要有一只星灵出战。', 'At least one Lumen has to fight.');
    for (const id in bur) { const w = barred(id, bur[id]); if (w) return w; }
    if (bur.few && team.length > BY.few.cap[bur.few - 1]) return LL(`「寡众」：最多派 ${BY.few.cap[bur.few - 1]} 只星灵。`, `Outnumbered: send at most ${BY.few.cap[bur.few - 1]} Lumens.`);
    if (bur.duo && !covered(team)) return LL('「双色」：出战的星灵只能来自两种属性。', 'Two Colors: your Lumens may share only two elements.');
    return '';
  }
  // the largest group that keeps the oath, starting from the creatures already chosen
  function fit(bur, uids) {
    let team = G.S.team.filter((m) => uids.includes(m.uid));
    if (bur.duo && !covered(team)) {
      let best = [], bs = -1;
      for (const q of pairs(team)) { const t = team.filter((m) => elsOf(m).some((e) => q.includes(e))), s = t.length * 1000 + t.reduce((a, m) => a + m.lv, 0); if (s > bs) { bs = s; best = t; } }
      team = best;
    }
    if (bur.few) { const c = BY.few.cap[bur.few - 1]; if (team.length > c) { const keep = team.slice().sort((a, b) => b.lv - a.lv).slice(0, c); team = team.filter((m) => keep.includes(m)); } }
    return team.map((m) => m.uid);
  }

  // ---------- the other side ----------
  const stage = (sp, lv) => { let base = sp; for (let i = 0; i < 5; i++) { const p = Object.keys(G.SPECIES).find((k) => G.SPECIES[k].evo && G.SPECIES[k].evo.to === base); if (!p) break; base = p; } while (G.SPECIES[base].evo && lv >= G.SPECIES[base].evo.lv && G.SPECIES[G.SPECIES[base].evo.to]) base = G.SPECIES[base].evo.to; return base; };
  // the guardian matches the strongest creature sent, so a high level never buys a score
  const levelOf = (pid, bur, uids) => {
    const top = G.S.team.filter((m) => uids.includes(m.uid)).reduce((a, m) => Math.max(a, m.lv), 1), lv = Math.max(bossOf(pid).lv, top);
    return { base: lv, want: lv + (bur.rise ? Math.max(bur.rise, Math.round(lv * BY.rise.k[bur.rise - 1])) : 0) };
  };
  function foesOf(pid, bur, uids) {
    const b = bossOf(pid), L = levelOf(pid, bur, uids), lv = Math.min(100, L.want), k = trim(pid, L.base), over = 1 + 0.015 * (L.want - lv);
    const g = G.gentle(G.makeMon(b.sp, lv));
    Object.assign(g, { nick: b.name, iv: 16, nat: 'n0', atkMul: k * over, defMul: k * over }); g.hp = G.statsOf(g).hp;
    const foes = [], pool = [...new Set((bossArea(pid).spawns || []).map((s) => s.sp).filter((sp) => G.SPECIES[sp] && elsOf({ sp }).includes(G.PLANETS[pid].el)).map((sp) => stage(sp, L.base)))];
    for (let i = 0; i < (bur.kin || 0); i++) {
      const left = pool.filter((sp) => !foes.some((m) => m.sp === sp)), m = G.gentle(G.makeMon(G.pick(left.length ? left : pool.length ? pool : [b.sp]), Math.max(1, Math.round(L.base * 0.94))));
      Object.assign(m, { atkMul: 0.85, defMul: 0.8 }); m.hp = G.statsOf(m).hp; foes.push(m);
    }
    return { foes: foes.concat(g), guardian: g, hp: HP };
  }

  // battle options for G.startBattle, or null when the oath is broken before it begins
  function battleOpts(pid, bur, uids, onEnd) {
    bur = clean(bur);
    if (refuse(bur, uids)) return null;
    const f = foesOf(pid, bur, uids), a = bossArea(pid);
    const o = { pid, bur, uids: uids.slice(), score: scoreOf(bur), guardian: f.guardian, echo: bur.echo ? echoOf(pid) : '', limit: bur.clock ? BY.clock.turns[bur.clock - 1] + BY.clock.more * (bur.kin || 0) : 0 };
    return { kind: 'boss', foes: f.foes, name: bossOf(pid).name, bossHp: f.hp, canCatch: false, canRun: true, backdrop: a.backdrop, oath: o, onEnd };
  }

  // ---------- enforcement: the battle object is wrapped where it is made ----------
  let live = null; // { o, b } of the running oath, for the strip on the battle screen
  const create = G.Battle.create;
  G.Battle.create = function (opts) {
    const o = opts && opts.oath;
    if (!o) return create.apply(this, arguments);
    const team = G.S.team, bur = o.bur, inn = (m) => !!m && o.uids.includes(m.uid);
    team.forEach((m) => { if (inn(m)) { G.healMon(m); if (bur.hurt) m.hp = Math.max(1, Math.floor(m.hp * BY.hurt.frac[bur.hurt - 1])); } });
    let b;
    // same length and order as the real team, because the battle screen names creatures by their place in it
    G.S.team = team.map((m) => (inn(m) ? m : Object.assign({}, m, { hp: 0, status: null })));
    try { b = create.apply(this, arguments); } finally { G.S.team = team; }
    const core = { start: b.start, turn: b.turn, choose: b.chooseSwitch, list: b.itemList, use: b.canUseItemOn, to: b.canSwitchTo, mult: b.moveMult };
    const g = o.guardian, base = { a: g.atkMul || 1, d: g.defMul || 1 }, mem = { idx: -1, uid: null };
    const no = (text) => [{ t: 'msg', text }], F = b.f, P = b.p;
    const bump = (ev, side, stat, n) => { const v = G.clamp(side.st[stat] + n, -6, 6), d = v - side.st[stat]; if (d) { side.st[stat] = v; ev.push({ t: 'stage', side: side.key, stat, n: d }); } return d; };

    function after(ev, turned) {
      if (b.over) return settle(ev);
      const foe = F.mon, isG = foe === g, echo = isG ? o.echo : '', cry = (t) => ev.push({ t: 'msg', text: LL(`【异律·${ECHO[echo][0]}】${t}`, `[Foreign Rule · ${ECHO[echo][0]}] ${t}`) });
      const hp = (side, n, kind) => { side.mon.hp += n; ev.push({ t: 'hp', side: side.key, hp: side.mon.hp, max: b.maxHp(side.mon), amt: n, kind }); };
      if (F.idx !== mem.idx) {
        mem.idx = F.idx;
        if (echo === 'pyra') { const n = Math.floor(b.maxHp(foe) * 0.15); F.shield += n; F.shieldName = F.shieldName || LL('熔甲', 'Molten Mail'); ev.push({ t: 'shield', side: 'f', left: F.shield, gain: n, absorbed: 0 }); cry(LL(`甲壳合拢，可以多吸收 ${n} 点伤害！`, `The shell closes and can absorb ${n} more damage!`)); }
        else if (echo && echo !== 'pyra') cry(ECHO[echo][1]);
      } else if (turned && foe.hp > 0) {
        const low = foe.hp / b.maxHp(foe);
        if (echo === 'verda' && !mem.bloom && low < 0.35) { mem.bloom = 1; hp(F, Math.min(b.maxHp(foe) - foe.hp, Math.floor(b.maxHp(foe) * 0.2)), 'heal'); cry(LL('新芽从伤口里钻了出来，它恢复了体力！', 'New shoots push out of the wound, and it recovers HP!')); }
        if (echo === 'volta' && !mem.rage && low < 0.4) { mem.rage = 1; cry(LL('电光从它的眼里窜了出来！', 'Lightning leaps from its eyes!')); bump(ev, F, 'spe', 2); bump(ev, F, 'atk', 1); bump(ev, F, 'spa', 1); }
        if (echo === 'terron') {
          const bad = Object.keys(F.st).filter((k) => F.st[k] < 0);
          if (foe.status || bad.length) { if (foe.status) { foe.status = null; ev.push({ t: 'status', side: 'f', s: null }); } bad.forEach((k) => bump(ev, F, k, -F.st[k])); cry(LL('它抖了抖身子，什么都没留下。', 'It gives itself a shake, and nothing sticks.')); }
        }
        if (echo === 'aeris' && P.mon.hp > 1) { const n = Math.min(P.mon.hp - 1, Math.floor(ev.reduce((s, e) => s + (e.t === 'hit' && e.side === 'f' && e.mult > 1 ? e.amt : 0), 0) / 4)); if (n > 0) { hp(P, -n, 'recoil'); cry(LL(`风卷了回来，${G.monName(P.mon)} 受到 ${n} 点伤害！`, `The wind curls back, and ${G.monName(P.mon)} takes ${n} damage!`)); } }
        if (echo === 'nebula') { const n = ev.filter((e) => e.t === 'faint' && e.side === 'p').length; if (n) { cry(LL('它把熄下去的光收进了掌心。', 'It gathers the fallen light into its palm.')); bump(ev, F, 'atk', n); bump(ev, F, 'spa', n); } }
      }
      if (P.mon && P.mon.hp > 0 && P.mon.uid !== mem.uid) {
        mem.uid = P.mon.uid;
        const s = (bur.bare ? ['def', 'spd'] : []).concat(bur.mist ? ['acc'] : []);
        s.forEach((k) => bump(ev, P, k, -1));
        if (s.length) ev.push({ t: 'msg', text: LL(`【誓约·${[bur.bare && '卸甲', bur.mist && '迷雾'].filter(Boolean).join('、')}】${G.monName(P.mon)} 的${[bur.bare && '防御、特防', bur.mist && '命中'].filter(Boolean).join('和')}降低了！`, `[Oath · ${[bur.bare && 'Shed Armor', bur.mist && 'Mist'].filter(Boolean).join(', ')}] ${G.monName(P.mon)}'s ${!bur.bare ? 'Accuracy' : bur.mist ? 'Defense, Ward and Accuracy' : 'Defense and Ward'} fell!`) });
      }
      if (turned && bur.swell && b.turnNo % BY.swell.every === 0 && foe.hp > 0) { ev.push({ t: 'msg', text: LL(`【誓约·渐强】${G.monName(foe)} 的气势又高了一截！`, `[Oath · Crescendo] ${G.monName(foe)} grows fiercer still!`) }); bump(ev, F, 'atk', 1); bump(ev, F, 'spa', 1); }
      if (turned && o.limit) {
        const left = o.limit - b.turnNo;
        if (left <= 0) {
          ev.push({ t: 'msg', text: LL(`第 ${o.limit} 回合过去了，胜负未分。誓约没有守住……`, `Turn ${o.limit} has passed with nothing decided. The oath was not kept...`) });
          b.over = true; b.needSwitch = false; b.result = { win: false, ran: false, caught: null };
          ev.push({ t: 'end', result: b.result, how: 'lose' });
          return settle(ev);
        }
        if (left === 5 || left <= 3) ev.push({ t: 'msg', text: LL(`【誓约·限时】还剩 ${left} 回合！`, `[Oath · Time Limit] Turns left: ${left}!`) });
      }
      return ev;
    }
    // an oath never ends in the medbay: the stone closes the wounds before the screen changes
    function settle(ev) { g.atkMul = base.a; g.defMul = base.d; if (!b.result.win) team.forEach((m) => { if (inn(m)) G.healMon(m); }); return ev; }
    // 藏锋: inside a turn, any multiplier above 1 against the foe's own element list counts as 1
    function blunted(fn) {
      if (!bur.blunt) return fn();
      const tm = G.typeMult; G.typeMult = (atk, def) => { const v = tm(atk, def), f = F.mon && G.SPECIES[F.mon.sp].el; return def === f && v > 1 ? 1 : v; };
      try { return fn(); } finally { G.typeMult = tm; }
    }

    b.start = () => after(core.start(), false);
    b.turn = (act) => {
      if (b.over || b.needSwitch || !act) return core.turn(act);
      if (act.t === 'run') {
        b.over = true; b.result = { win: false, ran: true, caught: null };
        return settle([{ t: 'msg', text: LL('你按住石面，收回了誓言。', 'You press your hand to the stone and take back your oath.') }, { t: 'flee' }, { t: 'end', result: b.result, how: 'ran' }]);
      }
      if (act.t === 'item' && bur.empty) return no(LL('【誓约·空手】说好了不碰背包。', '[Oath · Empty-Handed] You swore not to touch your bag.'));
      if (act.t === 'item' && !inn(team[act.target])) return no(LL('场外的伙伴不能插手这一战。', 'Partners outside the ring can\'t take part in this one.'));
      if (act.t === 'switch' && bur.stand) return no(LL('【誓约·守位】它还站着，就不能换下。', '[Oath · Hold Position] While it still stands, it can\'t be swapped out.'));
      if (o.echo === 'marea') { const up = (b.turnNo + 1) % 2 === 1; g.atkMul = base.a * (up ? 1.2 : 1); g.defMul = base.d * (up ? 1 : 1.25); }
      const n0 = b.turnNo, ev = blunted(() => core.turn(act));
      g.atkMul = base.a; g.defMul = base.d;
      return after(ev, b.turnNo > n0);
    };
    b.chooseSwitch = (i) => { const n = P.idx, ev = core.choose(i); return P.idx !== n || !b.needSwitch ? after(ev, false) : ev; };
    b.canSwitchTo = (i) => (!bur.stand || b.needSwitch) && core.to(i);
    b.canUseItemOn = (id, mon) => !bur.empty && inn(mon) && core.use(id, mon);
    b.itemList = () => (bur.empty ? [] : core.list().map((x) => Object.assign(x, { usable: team.some((m) => b.canUseItemOn(x.id, m)) })));
    b.moveMult = (id) => { const v = core.mult(id); return bur.blunt ? Math.min(1, v) : v; };
    b.oath = o; live = { o, b };
    return b;
  };

  // ---------- rewards ----------
  const rank = (pid) => Math.max(0, G.planetRank ? G.planetRank(pid) : places().indexOf(pid));
  const tierGift = (pid, t) => { const r = rank(pid), el = G.PLANETS[pid].el; return [
    { coins: 400 + 200 * r, items: { potion2: 3, capsule2: 2 } },
    { coins: 800 + 300 * r, items: { notes: 3, remint: 1, ['ore_' + el]: 6 } },
    { coins: 1500 + 400 * r, items: { capsule3: 2, revive: 2 }, title: voice(pid).t },
    { coins: 2500 + 500 * r, items: { capsule3: 3, notes: 5, remint: 2 }, gold: 1 },
  ][t - 1]; };
  // the sum of the best scores over all guardians
  const SUMS = [
    { at: 15, title: '立誓的人', coins: 800, items: { battery: 2 } }, { at: 45, title: '负石而行', coins: 2000, items: { notes: 4, revive: 2 } },
    { at: 90, title: '石壁常客', coins: 4000, items: { capsule3: 4, remint: 2 } }, { at: 150, title: '群星见证', coins: 8000, items: { capsule3: 6, notes: 8 } },
    { at: 220, title: '不毁之约', coins: 15000, items: { capsule3: 10, notes: 12, remint: 5 } },
  ];
  const itemName = (id) => (G.ITEMS[id] ? G.ITEMS[id].name : id);
  const giftText = (g) => [g.coins && LL(`${g.coins} 星币`, `${g.coins} Star Coins`)].concat(Object.keys(g.items || {}).filter((i) => G.ITEMS[i]).map((i) => `${itemName(i)} ×${g.items[i]}`), g.title && LL(`称号「${g.title}」`, `the title "${TT(g.title)}"`), g.gold && LL('它的誓约石从此长明', 'a lasting light in its Oathstone')).filter(Boolean).join(LL('、', ', '));
  function give(g) {
    G.S.coins += g.coins || 0;
    for (const i in g.items || {}) if (G.ITEMS[i]) G.addItem(i, g.items[i]);
    if (g.title) { const s = st(); if (!s.titles.includes(g.title)) s.titles.push(g.title); if (!s.worn) s.worn = g.title; }
  }
  const total = () => places().reduce((a, p) => a + (peek().best[p] || 0), 0);

  // 辉光之约: from the second mark on, a kept oath may light up one creature of the guardian's own line
  const youngOf = (pid) => { const y = (G.YOUNG_OF && G.YOUNG_OF[pid]) || G.PLANETS[pid].el + '_4a'; return G.SPECIES[y] ? y : null; };
  const kinOf = (pid) => G.S.team.concat(G.S.box).filter((m) => m.sp === youngOf(pid) || m.sp === bossOf(pid).sp);
  const lumChance = (pid, score) => { const t = tierOf(score); return peek().lum[pid] || t < 2 || !youngOf(pid) ? 0 : Math.min(1, [0.06, 0.15, 0.3][t - 2] + 0.05 * (peek().pity[pid] || 0)); };
  function rollLight(pid, score) {
    const c = lumChance(pid, score), s = st();
    if (!c) return null;
    if (Math.random() >= c) { s.pity[pid] = (s.pity[pid] || 0) + 1; return null; }
    s.pity[pid] = 0; s.lum[pid] = 1;
    let m = kinOf(pid).filter((x) => !x.lum).sort((a, b) => b.lv - a.lv)[0], text;
    if (m) { const name = G.monName(m); m.lum = 1; m.iv = Math.max(m.iv, G.randInt(26, 31)); m.hp = G.statsOf(m).hp; text = LL(`${bossOf(pid).name}低下头，把一缕光渡给了${name}。它变成了辉光体！`, `${bossOf(pid).name} lowers its head and passes a thread of light to ${name}. It has taken on its Radiant Form!`); }
    else { m = G.makeMon(youngOf(pid), Math.max(5, bossOf(pid).lv - 3)); m.lum = 1; m.iv = G.randInt(26, 31); m.hp = G.statsOf(m).hp; const w = G.addMon(m); text = LL(`石头后面探出一只发光的幼体。${bossOf(pid).name}把「${G.monName(m)}」托付给了你！${w === 'box' ? '（队伍已满，它被送到了研究室）' : ''}`, `A glowing young one peeks out from behind the stone. ${bossOf(pid).name} entrusts ${G.monName(m)} to you!${w === 'box' ? ' (Your team is full, so it was sent to the Lab.)' : ''}`); }
    return { mon: m, text };
  }

  // books a won oath; returns what to tell the pilot
  function record(pid, bur, score) {
    const s = st(), old = s.best[pid] || 0, out = { old, score, gifts: [] };
    s.won[pid] = (s.won[pid] || 0) + 1; s.last[pid] = bur;
    if (score > old || s.best[pid] == null) { s.best[pid] = Math.max(old, score); s.bestBy = s.bestBy || {}; s.bestBy[pid] = bur; }
    for (let t = (s.tier[pid] || 0) + 1; t <= tierOf(score); t++) { const g = tierGift(pid, t); give(g); s.tier[pid] = t; out.gifts.push([TIER_N[t - 1], g]); }
    const sum = total();
    while (s.sum < SUMS.length && sum >= SUMS[s.sum].at) { const g = SUMS[s.sum++]; give(g); out.gifts.push([LL(`总分 ${g.at}`, `Total: ${g.at}`), g]); }
    out.light = rollLight(pid, score);
    return out;
  }

  // ---------- the fight from the pilot's side ----------
  function begin(pid, bur, uids) {
    bur = clean(bur);
    const why = refuse(bur, uids); if (why) { G.ui.toast(why); return false; }
    if (!beaten(pid)) return false;
    G.healAll();
    const opts = battleOpts(pid, bur, uids, (res) => ended(pid, opts.oath, res));
    st().last[pid] = bur;
    G.startBattle(opts);
    return G.sceneName === 'battle';
  }
  function ended(pid, o, res) {
    const name = bossOf(pid).name, v = voice(pid);
    G.healAll(); live = null;
    if (!res.win) { G.save(); if (!res.ran) G.ui.dialog([v.l, LL('（誓约石的光漫过来，伙伴们的伤都合上了。）', '(Light from the Oathstone washes over your partners, and their wounds close.)')], { speaker: name, onDone: () => swear(pid) }); return; }
    const r = record(pid, o.bur, o.score);
    G.save(); if (G.hud.refresh) G.hud.refresh();
    G.ui.dialog([v.w], { speaker: name, onDone: () => showResult(pid, o, r) });
  }

  // ---------- screens ----------
  const el = (...a) => G.ui.el(...a);
  let styled = false;
  function style() {
    if (styled) return; styled = true;
    const s = document.createElement('style');
    s.textContent = `
.oa-top{display:flex;gap:12px;align-items:center;margin-bottom:8px}.oa-top .info{flex:1;min-width:0;font-size:13px;line-height:1.5}
.oa-team{display:flex;gap:6px}.oa-mon{width:62px;padding:2px 0 3px;text-align:center;border-radius:10px;border:2px solid var(--line);background:var(--raise);color:var(--ink);cursor:pointer;font:11px/1.3 var(--font-body)}
.oa-mon canvas{margin:0 auto}.oa-mon.on{border-color:var(--firefly)}.oa-mon:not(.on){opacity:.42}
.oa-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.oa-b{text-align:left;padding:3px 8px 4px;border-radius:10px;border:2px solid color-mix(in srgb,var(--teal) 22%,transparent);background:var(--raise);color:var(--ink);cursor:pointer;font:12px/1.4 var(--font-body);min-height:60px;display:flex;flex-direction:column;justify-content:flex-start}
.oa-b:hover{border-color:var(--teal)}.oa-b.on{border-color:var(--firefly);background:color-mix(in srgb,var(--panel) 80%,var(--firefly))}.oa-b.no{opacity:.45;cursor:default}
.oa-b .h{display:flex;align-items:center;gap:6px;font:16px/1.3 var(--font-display);color:var(--firefly)}.oa-b .h i{margin-left:auto;font:700 12px var(--font-body);color:var(--ink)}
.oa-b .r{white-space:nowrap;font:700 11px var(--font-body);color:#1a1030;background:#9ff7e4;border-radius:6px;padding:0 5px}
.oa-sum{display:flex;align-items:center;gap:12px;margin:0 0 8px}.oa-sum b{font:28px/1 var(--font-display);color:var(--firefly);min-width:74px}
.oa-track{position:relative;flex:1;height:12px;border-radius:6px;background:rgba(255,255,255,.12)}.oa-track>div{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:linear-gradient(90deg,#3fe3cf,#ffd451)}
.oa-track span{position:absolute;top:-3px;width:3px;height:18px;border-radius:2px}
.oa-walls{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:7px}
.oa-w{padding:4px 3px 6px;text-align:center;border-radius:12px;border:2px solid var(--c,rgba(160,180,210,.25));background:var(--raise);color:var(--ink);cursor:pointer;font:12px/1.35 var(--font-body)}
.oa-w canvas{margin:0 auto}.oa-w b{display:block;font:19px/1.15 var(--font-display);color:var(--firefly)}.oa-w.no{opacity:.45;cursor:default}
.oa-dots{letter-spacing:2px;font-size:12px;line-height:1}
.oa-line{display:flex;gap:10px;align-items:baseline;padding:4px 0;font-size:13px}.oa-line b{min-width:86px;font:16px var(--font-display)}
.oa-strip{position:absolute;right:16px;top:14px;max-width:330px;padding:6px 10px;border-radius:12px;background:rgba(7,12,30,.82);border:1px solid rgba(255,212,81,.55);font-size:12px;color:#eaf3ff;text-align:right;pointer-events:auto}
.oa-strip b{font:16px var(--font-display);color:#ffd451;margin-left:8px}.oa-strip b.hot{color:#ff8a70}.oa-strip span{display:inline-block;margin:3px 0 0 5px;padding:0 6px;border-radius:7px;background:rgba(255,212,81,.16);border:1px solid rgba(255,212,81,.4);cursor:help}`;
    document.head.appendChild(s);
  }
  const btext = (pid, id, t) => (id === 'echo' ? LL(`借来「${ECHO[echoOf(pid)][0]}」：${ECHO[echoOf(pid)][1]}`, `Borrows ${ECHO[echoOf(pid)][0]}: ${ECHO[echoOf(pid)][1]}`) : BY[id].d[t - 1]);
  const dots = (pid) => { const n = peek().tier[pid] || 0; return el('div', { class: 'oa-dots' }, TIER_C.map((c, i) => el('span', { text: i < n ? '◆' : '◇', style: `color:${i < n ? c : '#6d7a99'}` }))); };
  const chance = (c) => `${Math.round(c * 100)}%`;
  const label = (id, t) => BY[id].n + (BY[id].p.length > 1 ? ['Ⅰ', 'Ⅱ'][t - 1] : '');

  // choosing burdens and companions; the choice always keeps the oath, so the button is always honest
  function swear(pid) {
    style();
    const b = bossOf(pid), res = resonant(); let bur = clean(peek().last[pid]);
    for (const id in bur) if (barred(id, bur[id])) delete bur[id];
    let uids = fit(bur, G.S.team.map((m) => m.uid));
    const box = el('div'), sayNo = (t) => { sfx('error'); G.ui.toast(t); };
    const tap = (id) => {
      const t = (bur[id] || 0) + 1, next = Object.assign({}, bur);
      if (t > BY[id].p.length) delete next[id]; else { let k = t; while (k <= BY[id].p.length && barred(id, k)) k++; if (k > BY[id].p.length) { if (!bur[id]) return sayNo(barred(id, t)); delete next[id]; } else next[id] = k; }
      const grew = bur.few || bur.duo; bur = next; sfx('click');
      uids = fit(bur, (id === 'few' || id === 'duo') && grew ? G.S.team.map((m) => m.uid) : uids); draw();
    };
    const pick = (uid) => {
      const on = uids.includes(uid), next = on ? uids.filter((u) => u !== uid) : uids.concat(uid), why = refuse(bur, next);
      if (why) return sayNo(why);
      uids = G.S.team.map((m) => m.uid).filter((u) => next.includes(u)); sfx('click'); draw();
    };
    function draw() {
      const n = scoreOf(bur), t = tierOf(n), L = levelOf(pid, bur, uids), rule = G.BOSS_RULES && G.BOSS_RULES[b.sp], mx = TIER_AT[3] + 4, best = peek().best[pid], lc = lumChance(pid, n);
      box.innerHTML = '';
      box.append(
        el('div', { class: 'oa-top' }, [
          G.ui.monIcon(b.sp, 72),
          el('div', { class: 'info' }, [
            el('div', null, [el('span', { class: 'title', style: 'font-size:18px', text: b.name }), el('span', { class: 'num oa-lv', text: LL(`  Lv.${Math.min(100, L.want)}${L.want > 100 ? ' ＋' : ''}`, `  Lv.${Math.min(100, L.want)}${L.want > 100 ? ' +' : ''}`) }), el('span', { class: 'muted', text: best == null ? LL('　还没有立过誓', ' · No oath sworn yet') : LL(`　最高 ${best} 分`, ` · Best: ${best} pts`) })]),
            rule ? el('div', { text: LL(`◆${rule.name}：${rule.desc}`, `◆${rule.name}: ${rule.desc}`) }) : null,
            el('div', { class: 'muted', text: LL('它的等级随你派出的最强星灵。', 'Its level follows the strongest Lumen you send.') }),
          ]),
          el('div', { class: 'oa-team' }, G.S.team.map((m) => el('button', { class: 'oa-mon' + (uids.includes(m.uid) ? ' on' : ''), title: G.monName(m), 'data-uid': m.uid, onclick: () => pick(m.uid) }, [G.ui.monIcon(m.sp, 40, { lum: !!m.lum, mark: G.markOf ? G.markOf(m) : null }), `Lv.${m.lv}`]))),
        ]),
        el('div', { class: 'oa-sum' }, [
          el('b', { class: 'oa-score', text: LL(`${n} 分`, `${n} pts`) }),
          el('div', { class: 'oa-track' }, [el('div', { style: `width:${Math.min(100, (100 * n) / mx)}%` })].concat(TIER_AT.map((v, i) => el('span', { title: LL(`${TIER_N[i]} ${v} 分`, `${TIER_N[i]}: ${v} pts`), style: `left:${(100 * v) / mx}%;background:${TIER_C[i]}` })))),
          el('div', { style: 'font-size:12px;min-width:210px;text-align:right', text: LL((t ? TIER_N[t - 1] : `${TIER_AT[0]} 分起留痕`) + (t < 4 && t ? `，再 ${TIER_AT[t] - n} 分到${TIER_N[t]}` : '') + (lc ? ` · 辉光之约 ${chance(lc)}` : ''), (t ? TIER_N[t - 1] : `First mark at ${TIER_AT[0]} pts`) + (t < 4 && t ? ` · ${TIER_AT[t] - n} more for ${TIER_N[t]}` : '') + (lc ? ` · Radiant Pact ${chance(lc)}` : '')) }),
        ]),
        el('div', { class: 'oa-grid' }, LIST.map((x) => {
          const k = bur[x.id] || 0, why = !k && x.p.every((_, i) => barred(x.id, i + 1)) ? barred(x.id, x.p.length) : '', two = res.includes(x.id) ? 2 : 1;
          return el('button', { class: 'oa-b' + (k ? ' on' : '') + (why ? ' no' : ''), 'data-b': x.id, onclick: () => tap(x.id) }, [
            el('div', { class: 'h' }, [k ? label(x.id, k) : x.n, two > 1 ? el('span', { class: 'r', text: '×2' }) : null, el('i', { text: k ? `+${x.p[k - 1] * two}` : LL(x.p.map((p) => p * two).join(' / ') + ' 分', x.p.map((p) => p * two).join(' / ') + ' pts') })]),
            why || btext(pid, x.id, k || 1)]);
        })));
    }
    draw();
    return G.ui.modal({ title: LL('立誓', 'Swear an Oath'), wide: true, cls: 'oa-swear', body: box, buttons: [
      { label: LL('清空', 'Clear'), small: true, onClick: () => { bur = {}; uids = G.S.team.map((m) => m.uid); draw(); } },
      { label: LL('下次再说', 'Maybe Next Time'), onClick: (c) => c() },
      { label: LL('以此为誓', 'Swear It'), primary: true, onClick: (c) => { c(); begin(pid, bur, uids); } },
    ] });
  }

  function showResult(pid, o, r) {
    style();
    const c = lumChance(pid, o.score);
    const line = (a, b, col) => el('div', { class: 'oa-line' }, [el('b', { text: a, style: `color:${col || '#ffd451'}` }), el('span', { text: b })]);
    G.ui.modal({ title: LL('誓约已守', 'Oath Kept'), cls: 'oa-result', body: el('div', null, [
      el('div', { class: 'title big', text: LL(`${o.score} 分${o.score > r.old ? '　新的最高分！' : ''}`, `${o.score} pts${o.score > r.old ? ' · New best!' : ''}`) }),
      el('div', { class: 'muted', style: 'font-size:13px;margin-bottom:6px', text: Object.keys(o.bur).map((id) => label(id, o.bur[id])).join(LL('、', ', ')) || LL('这一次没有背负什么。', 'No burdens this time.') }),
      r.gifts.map(([n, g]) => line(n, giftText(g), TIER_C[TIER_N.indexOf(n)])),
      r.light ? line(LL('辉光之约', 'Radiant Pact'), r.light.text, '#9ff7e4') : c ? line(LL('辉光之约', 'Radiant Pact'), LL(`这次没有亮起来。同样的誓，下次有 ${chance(c)} 的机会。`, `It didn't light up this time. The same oath has a ${chance(c)} chance next time.`), '#9ff7e4') : null,
      !r.gifts.length && !r.light && !c ? el('div', { class: 'muted', style: 'font-size:13px', text: tierOf(o.score) ? LL('这道痕你已经刻过了。背得更重些，石头才有新的话说。', 'You have already carved this mark. Carry more, and the stone will have something new to say.') : LL(`${TIER_AT[0]} 分起，石头上会留下第一道痕。`, `From ${TIER_AT[0]} pts, the stone will bear its first mark.`) }) : null,
    ]), buttons: [{ label: LL('再立一誓', 'Swear Another'), onClick: (x) => { x(); swear(pid); } }, { label: LL('收下', 'Accept'), primary: true, onClick: (x) => x() }] });
    sfx(r.gifts.length || r.light ? 'win' : 'coin');
  }

  // the wall in the hangar
  function board() {
    style();
    const P = places(), s = peek(), next = SUMS[s.sum || 0]; let tab = 'wall', m = null;
    const body = el('div'), tabs = el('div', { class: 'tabs' }, [['wall', LL('石壁', 'Wall')], ['week', LL('本周共鸣', 'This Week')], ['title', LL(`称号 (${s.titles.length})`, `Titles (${s.titles.length})`)]].map(([id, t]) => el('button', { class: 'tab', 'data-t': id, text: t, onclick: () => { tab = id; draw(); } })));
    const wall = () => [
      el('div', { style: 'font-size:13px;margin-bottom:7px' }, [LL(`总分 `, 'Total: '), el('b', { class: 'num oa-total', text: total() }), next ? LL(`　到 ${next.at} 分：${giftText(next)}`, ` · At ${next.at} pts: ${giftText(next)}`) : LL('　石壁上的每一份谢礼你都领过了。', ' · You have claimed every gift on the wall.')]),
      el('div', { class: 'oa-walls' }, P.map((pid) => { const ok = beaten(pid), t = s.tier[pid] || 0; return el('button', { class: 'oa-w' + (ok ? '' : ' no'), 'data-p': pid, style: t ? `--c:${TIER_C[t - 1]}` : null, onclick: () => (ok ? detail(pid, () => m.close()) : G.ui.toast(LL(`先去${G.PLANETS[pid].name}，得到它的认可。`, `Go to ${G.PLANETS[pid].name} first and win its approval.`))) }, [
        G.ui.monIcon(bossOf(pid).sp, 50, ok ? undefined : { silhouette: true }), ok ? bossOf(pid).name : LL('尚未相识', 'Not Yet Met'), el('b', { text: !ok || s.best[pid] == null ? '—' : s.best[pid] }), dots(pid)]); })),
    ];
    const weekly = () => [el('p', { text: LL('每到周一，石壁上有两个字会自己亮起来。背上它们，分数加倍。', 'Every Monday, two words on the wall light up by themselves. Carry those burdens and they score double.') })].concat(resonant().map((id) => el('div', { class: 'card', style: 'margin-bottom:8px' }, [el('div', { class: 'title', style: 'font-size:18px', text: LL(`${BY[id].n}　${BY[id].p.map((p) => p * 2).join(' / ')} 分`, `${BY[id].n} · ${BY[id].p.map((p) => p * 2).join(' / ')} pts`) }), BY[id].d.map((d) => el('div', { style: 'font-size:13px', text: d }))])),
      el('div', { class: 'muted', style: 'font-size:13px', text: LL('「异律」借来的规则也会在周一更换，每位守护者各不相同。', 'The rule borrowed for Foreign Rule also changes on Monday, and differs for each guardian.') }));
    const titles = () => (s.titles.length ? [el('p', { class: 'muted', text: LL('守护者会用你佩戴的称号叫你。', 'Guardians will call you by the title you wear.') }), el('div', { class: 'grid3' }, s.titles.map((t) => el('button', { class: 'card' + (t === s.worn ? ' sel' : ''), style: 'cursor:pointer;color:var(--ink);font:16px var(--font-display)', text: LL(t, TT(t)), onclick: () => { const q = st(); q.worn = q.worn === t ? '' : t; G.save(); sfx('click'); draw(); } })))] : [el('p', { text: LL('还没有称号。总分到 15 分，或者在一位守护者面前立下 15 分的誓，就会有第一个。', 'No titles yet. Reach a total of 15 pts, or swear a 15-pt oath before one guardian, and you will have your first.') })]);
    function draw() { tabs.querySelectorAll('.tab').forEach((x) => x.classList.toggle('on', x.dataset.t === tab)); body.innerHTML = ''; body.append(...(tab === 'wall' ? wall() : tab === 'week' ? weekly() : titles())); }
    draw();
    m = G.ui.modal({ title: LL('誓约石壁', 'Oath Wall'), wide: true, cls: 'oa-board', body: [tabs, body], buttons: [{ label: LL('关闭', 'Close'), onClick: (c) => c() }] });
    return m;
  }
  function detail(pid, leave) {
    const s = peek(), got = s.tier[pid] || 0, by = (s.bestBy || {})[pid], a = bossArea(pid), here = G.sceneName === 'world' && G.sceneParams && G.sceneParams.area === a.id;
    G.ui.modal({ title: LL(`${bossOf(pid).name}的石头`, `${bossOf(pid).name}'s Stone`), cls: 'oa-detail', body: el('div', null, [
      TIER_AT.map((v, i) => el('div', { class: 'oa-line', style: i < got ? 'opacity:.55' : '' }, [el('b', { style: `color:${TIER_C[i]}`, text: `${i < got ? '◆' : '◇'} ${TIER_N[i]} ${v}` }), el('span', { text: LL(giftText(tierGift(pid, i + 1)) + (i < got ? '（已得）' : ''), giftText(tierGift(pid, i + 1)) + (i < got ? ' (received)' : '')) })])),
      el('div', { class: 'oa-line' }, [el('b', { style: 'color:#9ff7e4', text: LL('辉光之约', 'Radiant Pact') }), el('span', { text: s.lum[pid] ? LL('它已经把光交给你了。', 'It has already given you its light.') : !youngOf(pid) ? LL('它还没有幼体可以托付。', 'It has no young to entrust to you yet.') : LL(`${TIER_AT[1]} 分以上的誓，每次守住都有机会让它这一脉的星灵变成辉光体。没亮，下次的机会就多 5%。现在是 ${[10, 15, 20].map((n) => chance(lumChance(pid, n))).join(' / ')}。`, `With an oath of ${TIER_AT[1]} pts or more, each one you keep has a chance to turn a Lumen of its line Radiant. If it doesn't light up, the next chance is 5% higher. Now: ${[10, 15, 20].map((n) => chance(lumChance(pid, n))).join(' / ')}.`) })]),
      by ? el('div', { class: 'muted', style: 'font-size:13px;margin-top:6px', text: LL(`最高 ${s.best[pid]} 分：${Object.keys(by).map((id) => label(id, by[id])).join('、') || '没有背负'}。守住过 ${s.won[pid] || 0} 次。`, `Best: ${s.best[pid]} pts (${Object.keys(by).map((id) => label(id, by[id])).join(', ') || 'no burdens'}). Oaths kept: ${s.won[pid] || 0}.`) }) : null,
    ]), buttons: [{ label: LL('返回', 'Back'), onClick: (c) => c() }, here ? null : { label: LL(`去${a.name}`, `To ${a.name}`), primary: true, onClick: (c) => { c(); if (leave) leave(); G.save(); const b = bossOf(pid); G.go('world', { planet: pid, area: a.id, x: b.x - 150, y: b.y + 20 }); } }] });
  }

  // ---------- the strip on the battle screen ----------
  let stripKey = '';
  function strip() {
    const on = live && G.sceneName === 'battle';
    if (!on) { if (stripKey) { stripKey = ''; G.ui.removeLayer('oath'); } if (G.sceneName !== 'battle') live = null; return; }
    const { o, b } = live, left = o.limit ? Math.max(0, o.limit - b.turnNo) : -1, key = o.pid + left + '/' + o.score;
    if (key === stripKey) return;
    stripKey = key; style();
    const l = G.ui.layer('oath'), scr = document.getElementById('ui-layer-battle') || document.getElementById('layer-battle'); l.innerHTML = '';
    if (scr && scr.parentNode === l.parentNode) scr.parentNode.insertBefore(l, scr); // under the pop-ups of the battle screen
    l.appendChild(el('div', { class: 'oa-strip' }, [LL(`誓约 `, 'Oath '), el('b', { text: LL(`${o.score} 分`, `${o.score} pts`) }), left >= 0 ? el('b', { class: left <= 5 ? 'hot' : '', text: LL(`剩 ${left} 回合`, `${left} turns left`) }) : null,
      el('div', null, Object.keys(o.bur).map((id) => el('span', { text: id === 'echo' ? LL(`异律·${ECHO[o.echo][0]}`, `Foreign Rule · ${ECHO[o.echo][0]}`) : label(id, o.bur[id]), title: id === 'echo' ? ECHO[o.echo][1] : BY[id].d[o.bur[id] - 1], onclick: (e) => G.ui.toast(e.target.title, 3200) })))]));
  }
  if (typeof document !== 'undefined') setInterval(() => { try { strip(); } catch (e) { console.error(e); } }, 200);

  // ---------- in the world: the guardian itself, and a stone beside it ----------
  function talk(pid) {
    const b = bossOf(pid), first = !Object.keys(peek().best).length, worn = peek().worn;
    sfx('open');
    G.ui.dialog([LL((worn ? `「${worn}」，` : '') + voice(pid).o, (worn ? `"${TT(worn)}", is it? ` : '') + voice(pid).o)].concat(first ? [{ s: LL('誓约石', 'Oathstone'), t: LL('石面上浮出一行字：背负越重，刻痕越深。说到，就要做到。', 'A line of writing surfaces on the stone: "The heavier the burden, the deeper the mark. What you say, you must do."') }] : []), { speaker: b.name, onDone: () => {
      G.ui.modal({ title: b.name, compact: true, cls: 'oa-ask', body: el('p', { text: LL(`在它面前立一个誓，再打一场。${peek().best[pid] == null ? '' : `你的最高分是 ${peek().best[pid]} 分。`}`, `Swear an oath before it and fight once more.${peek().best[pid] == null ? '' : ` Your best is ${peek().best[pid]} pts.`}`) }), buttons: [
        { label: LL('只是来看看', 'Just Looking'), onClick: (c) => c() }, { label: LL('看刻痕', 'View Marks'), onClick: (c) => { c(); style(); detail(pid); } }, { label: LL('立誓', 'Swear'), primary: true, onClick: (c) => { c(); swear(pid); } }] });
    } });
  }
  const spots = {}; let asking = false;
  // a free place beside the guardian, clear of exits, people, ores, scenery and other modules' things
  function spotOf(pid, area) {
    if (spots[area.id]) return spots[area.id];
    const b = area.boss, w = G.worldState && G.worldState(), nav = w && w.area === area && w.T && w.T.nav, taken = [];
    if (!nav) return { x: b.x + 112, y: b.y + 26 };
    [].concat(area.exits || [], area.npcs || []).forEach((q) => taken.push([q.x, q.y, 76]));
    (area.ores || []).forEach((q) => taken.push([q.x, q.y, 46]));
    (w.T.ents || []).forEach((q) => taken.push([q.x, q.y, 44]));
    if (!asking) { asking = true; try { for (const f of G.worldExt) for (const q of f(pid, area.id, area) || []) if (q && !/^(oa_|c2_boss)/.test(q.id || '')) taken.push([q.x, q.y, 70]); } catch (e) { /* another module's problem */ } asking = false; }
    let best = null, bs = -1e9;
    for (let dx = -170; dx <= 170; dx += 10) for (let dy = -60; dy <= 90; dy += 10) {
      const x = b.x + dx, y = b.y + dy, d = Math.abs(dx);
      if (d < 92 || x < 80 || x > 880 || y < 380 || y > 552 || !nav.free(x, y) || !nav.free(x - 40, y + 2) || !nav.free(x + 40, y + 2)) continue;
      const s = Math.min(0, ...taken.map((q) => Math.hypot(q[0] - x, (q[1] - y) * 1.5) - q[2])) * 5 - Math.abs(d - 112) - Math.abs(dy - 24) * 0.8 + (dx > 0 ? 4 : 0);
      if (s > bs) { bs = s; best = { x, y }; }
    }
    return (spots[area.id] = best || { x: b.x + 112, y: b.y + 26 });
  }
  function drawStone(c, x, y, t, tier, col, hov) {
    const a = 0.45 + 0.2 * Math.sin(t * 1.7), lit = tier ? TIER_C[tier - 1] : col;
    const path = (p) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); };
    c.save(); c.translate(x, y); c.lineJoin = 'round';
    c.fillStyle = 'rgba(8,10,30,0.32)'; c.beginPath(); c.ellipse(0, 0, 25, 7, 0, 0, TAU); c.fill();
    if (tier === 4 || hov) { const g = c.createRadialGradient(0, -30, 4, 0, -30, 62); g.addColorStop(0, `rgba(255,236,150,${0.7 + 0.1 * Math.sin(t * 2)})`); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.fillRect(-64, -94, 128, 128); }
    if (tier === 4) for (let i = 0; i < 6; i++) { const q = (t * 0.3 + i / 6) % 1; c.globalAlpha = Math.sin(q * Math.PI); c.fillStyle = '#fff3b8'; c.beginPath(); c.arc(Math.sin(i * 2.4 + t) * 24, -8 - q * 74, 1.8, 0, TAU); c.fill(); } // motes: this stone never goes dark
    c.globalAlpha = 1;
    c.strokeStyle = '#141c3c'; c.lineWidth = 2; // a slab split in two, the halves lean on each other
    path([[-20, -2], [-23, -34], [-14, -58], [-3, -63], [-1, -38], [-4, -20], [-2, 0]]); c.fillStyle = '#6f7b98'; c.fill(); c.stroke();
    path([[2, 0], [0, -20], [3, -38], [2, -55], [13, -49], [21, -28], [19, -1]]); c.fillStyle = '#5a6684'; c.fill(); c.stroke();
    path([[-20, -2], [-23, -34], [-14, -58], [-11, -56], [-17, -33], [-15, -2]]); c.fillStyle = 'rgba(255,255,255,0.16)'; c.fill();
    c.strokeStyle = lit; c.globalAlpha = tier ? 0.9 : a; c.lineWidth = 2.4; c.lineCap = 'round'; c.shadowColor = lit; c.shadowBlur = 8;
    c.beginPath(); c.moveTo(-1.5, -52); c.lineTo(1, -38); c.lineTo(-2, -20); c.lineTo(0, -4); c.stroke(); // the crack holds the light
    c.lineWidth = 2;
    for (let i = 0; i < 4; i++) { c.globalAlpha = i < tier ? 1 : 0.2; c.strokeStyle = i < tier ? TIER_C[i] : '#dfe8f8'; const q = i % 2 ? 1 : -1, yy = -42 + i * 9; c.beginPath(); c.moveTo(q * 6, yy); c.lineTo(q * 14, yy - 2); c.stroke(); }
    c.restore();
  }
  G.worldExt = G.worldExt || [];
  G.worldExt.push((pid, aid, area) => {
    if (asking || !has() || !area || !area.boss || !G.S.flags[area.boss.flag] || !places().includes(pid)) return null;
    const b = area.boss, q = spotOf(pid, area), sc = ((G.SPECIES[b.sp] || {}).look || {}).scale || 1, none = peek().best[pid] == null;
    return [
      { id: 'oa_boss', x: b.x, y: b.y + 0.5, hw: Math.max(30, 41 * sc), h: 92 * sc + 10, onClick: () => talk(pid) }, // half a pixel in front of the guardian: takes the click, draws nothing
      { id: 'oa_stone', x: q.x, y: q.y, hw: 24, h: 66, label: LL('誓约石', 'Oathstone'), mark: none ? '!' : null, markColor: '#9ff7e4', draw: (c, t, hov) => drawStone(c, q.x, q.y, t, peek().tier[pid] || 0, G.PLANETS[pid].color, hov), onClick: () => talk(pid) },
    ];
  });

  // ---------- on the ship: the wall ----------
  function drawWall(c, x, y, t, hov) {
    const P = places(), n = Math.min(15, P.length);
    c.save(); c.translate(x, y); c.lineJoin = 'round';
    c.fillStyle = 'rgba(6,8,24,0.35)'; c.beginPath(); c.ellipse(0, 0, 52, 8, 0, 0, TAU); c.fill();
    const g = c.createLinearGradient(0, -112, 0, 0); g.addColorStop(0, '#6b7694'); g.addColorStop(1, '#3f4862');
    c.beginPath(); [[-46, 0], [-50, -40], [-45, -92], [-22, -108], [4, -102], [30, -112], [47, -88], [50, -36], [45, 0]].forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath();
    c.fillStyle = g; c.fill(); c.strokeStyle = hov ? '#ffd451' : '#141c3c'; c.lineWidth = 2.5; c.stroke();
    c.strokeStyle = 'rgba(20,28,60,0.5)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-22, -107); c.lineTo(-17, -88); c.lineTo(-24, -76); c.moveTo(48, -40); c.lineTo(38, -34); c.lineTo(34, -20); c.stroke();
    for (let i = 0; i < n; i++) { // one mark per guardian, in its own colour, brighter with every tier
      const px = -30 + (i % 5) * 15, py = -78 + Math.floor(i / 5) * 23, tier = peek().tier[P[i]] || 0, on = beaten(P[i]);
      c.globalAlpha = on ? 1 : 0.35; c.fillStyle = '#28304a'; c.beginPath(); c.moveTo(px, py - 8); c.lineTo(px + 6, py); c.lineTo(px, py + 8); c.lineTo(px - 6, py); c.closePath(); c.fill();
      if (on) { c.globalAlpha = 0.25 + 0.18 * tier + 0.06 * Math.sin(t * 2 + i); c.fillStyle = tier >= 3 ? TIER_C[tier - 1] : G.PLANETS[P[i]].color; c.shadowColor = c.fillStyle; c.shadowBlur = tier * 4; c.beginPath(); c.moveTo(px, py - 5.5); c.lineTo(px + 4, py); c.lineTo(px, py + 5.5); c.lineTo(px - 4, py); c.closePath(); c.fill(); c.shadowBlur = 0; }
    }
    c.restore();
  }
  const WALL = { x: 485, y: 426 };
  G.shipExt = G.shipExt || [];
  G.shipExt.push((room) => (room === 'hangar' && has() && places().some(beaten) ? [{ id: 'oa_wall', x: WALL.x, y: WALL.y, hw: 48, h: 112, label: LL('誓约石壁', 'Oath Wall'), mark: Object.keys(peek().best).length ? null : '!', markColor: '#9ff7e4', draw: (c, t, hov) => drawWall(c, WALL.x, WALL.y, t, hov), onClick: board }] : null));

  // ---------- log ----------
  const marks = (t) => (has() ? places().filter((p) => (peek().tier[p] || 0) >= t).length : 0);
  const top = () => Math.max(0, ...Object.values(peek().best));
  const Q = (id, req, title, desc, goal, value, reward) => { if (!G.quests.add) return; const q = { id: 'oa_' + id, tag: LL('誓约', 'Oath'), req: [req], title, desc, value, reward }; Object.defineProperty(q, 'goal', { enumerable: true, get: () => (typeof goal === 'function' ? goal() : goal) }); G.quests.add(q); };
  Q('q1', 'm_boss_verda', LL('石头上的第一句话', 'First Words on the Stone'), LL('击败过的守护者身边，多了一块裂开的石头。回去和守护者说话，立一个誓，再赢它一场。不背负什么也可以。', 'A cracked stone has appeared beside each guardian you have beaten. Go back and speak with one, swear an oath, and win again. You don\'t have to carry any burden.'), 1, () => (Object.keys(peek().best).length ? 1 : 0), { coins: 400, items: { potion2: 2 } });
  Q('q2', 'oa_q1', LL('三道铜痕', 'Three Bronze Marks'), LL(`向三位不同的守护者各守住一个 ${TIER_AT[0]} 分以上的誓。萤火号机库的誓约石壁记着你的分数，也写着本周哪两种背负加倍。`, `Keep an oath of ${TIER_AT[0]} pts or more with three different guardians. The Oath Wall in the Firefly's hangar keeps your scores, and shows which two burdens count double this week.`), 3, () => marks(1), { coins: 1500, items: { notes: 2, revive: 1 } });
  Q('q3', 'oa_q2', LL('重一点', 'A Little Heavier'), LL(`守住一个 ${TIER_AT[1]} 分的誓。从这里开始，守护者那一脉的星灵有机会得到「辉光之约」。`, `Keep an oath of ${TIER_AT[1]} pts. From here on, Lumens of a guardian's line have a chance at the Radiant Pact.`), TIER_AT[1], () => Math.min(TIER_AT[1], top()), { coins: 2000, items: { remint: 2 } });
  Q('q4', 'oa_q3', LL('七道银痕', 'Seven Silver Marks'), LL(`在七位守护者的石头上刻下银痕（${TIER_AT[1]} 分）。外环的守护者也算。`, `Carve a Silver Mark (${TIER_AT[1]} pts) into the stones of seven guardians. Those of the Outer Ring count too.`), 7, () => marks(2), { coins: 5000, items: { capsule3: 4 } });
  Q('q5', 'oa_q3', LL('石头也会亮', 'Stones Can Shine Too'), LL(`守住一个 ${TIER_AT[3]} 分的誓，让一块誓约石从此长明。共鸣的那一周会容易些。`, `Keep an oath of ${TIER_AT[3]} pts and leave one Oathstone lit for good. It is a little easier in a week of resonance.`), TIER_AT[3], () => Math.min(TIER_AT[3], top()), { coins: 6000, items: { capsule3: 3, notes: 5 } });
  Q('q6', 'oa_q4', LL('写满的石壁', 'A Wall Written Full'), LL('在每一位守护者的石头上刻下金痕。慢慢来，石头等得起。', 'Carve a Gold Mark into the stone of every guardian. Take your time. The stones can wait.'), () => Math.max(1, places().length), () => marks(3), { coins: 20000, items: { capsule3: 10, remint: 5 } });

  // for tests and other modules: title() is the worn title ('' = none)
  G.oath = { LIST, TIER_AT, TIER_N, SUMS, ECHO, TRIM, state: peek, places, title: () => peek().worn, resonant, echoOf, scoreOf, tierOf, refuse, fit, levelOf, battleOpts, record, lumChance, total, begin, swear, board, detail, spotOf, now };
})();
