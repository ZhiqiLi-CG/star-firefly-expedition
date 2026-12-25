// 传说试炼「周天七关」: the ultimate optional challenge, leading to 周天蛟 (js/data_legend_apex.js). Load after the core files.
// After the last guardian a graduated bronze arc lies on 诞生之环; brought to the bridge it grows into a three-ringed instrument.
// Each of its seven gates is a battle with one rule of its own. Gates open one after another and stay cleared. After the seventh
// the creature itself comes down to 诞生之环 and can be met again and again until it is caught.
// State: G.S.flags.lg_apex_st (missing = not started) = { arc, seen, done, tries:{n}, met, caught, told }
//   arc 1 = the arc is on board · done = number of gates cleared (0..7) · caught 1 = it travels with the pilot
(function () {
  'use strict';
  const G = window.G, TAU = Math.PI * 2, INK = '#141c3c', SP = 'legend_apex', ECHO = 'lg_apex_echo', DOC = LL('苏萤博士', 'Dr. Lucerne');
  const BACK = () => { const p = G.PLANETS.nebula, a = p && p.areas.find((x) => x.id === 'nebula_3'); return a ? a.backdrop : { theme: 'nebula', variant: 2, seed: 365 }; };

  // ---------- state ----------
  const EMPTY = { done: 0, tries: {} };
  const peek = () => { const s = G.S && G.S.flags && G.S.flags.lg_apex_st; return s && typeof s === 'object' ? s : EMPTY; };
  const st = () => { const f = G.S.flags, s = f.lg_apex_st && typeof f.lg_apex_st === 'object' ? f.lg_apex_st : (f.lg_apex_st = {}); s.done = s.done || 0; s.tries = s.tries || {}; return s; };
  const open = () => !!(G.S && G.S.flags && G.S.flags.boss_nebula);
  const saved = () => { if (G.quests.evaluate) G.quests.evaluate(); G.save(); if (G.hud.refresh) G.hud.refresh(); };
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* sound off */ } };
  const say = (lines, done) => G.ui.dialog(lines, { onDone: done });
  const ring = (t) => ({ s: LL('环上的刻字', 'The Inscription'), t }), doc = (t) => ({ s: DOC, t });

  // ---------- its echo: the same body as the creature, with elements that a gate may change ----------
  // Kept out of Object.keys(), so the codex, the tower and the counters never meet it.
  const hide = (obj, key, get) => Object.defineProperty(obj, key, { enumerable: false, configurable: true, get });
  const echo = Object.assign({}, G.SPECIES[SP], { id: ECHO, evo: null, legend: 1 });
  hide(G.SPECIES, ECHO, () => echo);
  if (G.ART) hide(G.ART, ECHO, () => G.ART[SP]);
  if (G.SPECIES_ABILITY) hide(G.SPECIES_ABILITY, ECHO, () => G.SPECIES_ABILITY[SP]);
  const setEl = (els) => { echo.el = els; };
  const tidy = () => { // the save keeps no record of the echo: meeting it counts as seeing the creature
    const S = G.S; if (!S) return;
    if (S.seen && S.seen[ECHO]) { delete S.seen[ECHO]; S.seen[SP] = 1; }
    const nt = S.nt_notes; if (nt) for (const k of ['n', 'g', 'p', 'l']) if (nt[k]) delete nt[k][ECHO];
  };
  G.on('battleEnd', tidy);

  // ---------- opponents ----------
  // Levels follow the three strongest members of the team; above 75 they follow more slowly, so training still pays.
  const TUNE = {
    1: { off: 1, atk: 0.95 }, 2: { off: 6, atk: 1.1 }, 3: { off: 3, atk: 0.95, turns: 10 }, 4: { off: 6, atk: 1.05, heal: 0.25 },
    5: { off: 4, atk: 1 }, 6: { off: 6, atk: 1.2, hp: 3.4, every: 3 }, 7: { off: 1, atk: 0.85, hp: 1.8 },
  };
  const teamLv = () => { const t = G.S.team.map((m) => m.lv).sort((a, b) => b - a).slice(0, 3); return t.reduce((s, v) => s + v, 0) / Math.max(1, t.length); };
  const foeLv = (n) => { const a = Math.max(66, teamLv()); return G.clamp(Math.round((a > 75 ? 75 + (a - 75) * 0.8 : a) + TUNE[n].off), 60, 98); };
  const setMoves = (m, ids) => { m.moves = ids.filter((id) => G.MOVES[id]).map((id) => ({ id, pp: G.MOVES[id].pp })); };
  const mk = (n, sp, nick) => { const m = G.makeMon(sp, foeLv(n)); m.iv = 24; m.atkMul = TUNE[n].atk; if (nick) m.nick = nick; m.hp = G.statsOf(m).hp; return m; };
  const spEl = (m) => G.SPECIES[m.sp].el;
  const has = (el) => (m) => spEl(m).includes(el);
  const FINAL = () => Object.keys(G.SPECIES).filter((id) => /_(1c|2c|3b)$|^plain_2b$/.test(id) && !/^legend/.test(id));

  // first gate: as many opponents as the pilot has creatures of the chosen element (at most 3): even matches, and
  // with three of them also one the colour is good against and one that is good against the colour
  function colourFoes(el) {
    const k = G.clamp(G.S.team.filter(has(el)).length, 1, 3), pool = FINAL();
    const kind = (id) => { const e = G.SPECIES[id].el, o = G.typeMult(el, e), d = Math.max(...e.map((x) => G.typeMult(x, [el]))); return o > 1 && d <= 1 ? 'good' : d > 1 && o <= 1 ? 'bad' : o === 1 && d === 1 ? 'even' : ''; };
    const want = k === 1 ? ['even'] : k === 2 ? ['even', 'even'] : ['good', 'even', 'bad'], used = [];
    return want.map((w) => { let c = pool.filter((id) => kind(id) === w && !used.includes(id)); if (!c.length) c = pool.filter((id) => kind(id) === 'even' && !used.includes(id)); const id = G.pick(c.length ? c : pool); used.push(id); const m = mk(1, id); if (k > 2) { m.lv -= 2; m.exp = G.expFor(m.lv); m.hp = G.statsOf(m).hp; } return m; });
  }
  const TINTS = { // the sixth gate: element -> the moves of the echo while it wears it
    moss: ['moss_bloom', 'moss_megadrain', 'apex_quarter'], tide: ['tide_wave', 'tide_crash', 'apex_quarter'], flame: ['flame_wave', 'flame_charge', 'apex_quarter'],
    bolt: ['bolt_quake', 'bolt_arc', 'apex_quarter'], rock: ['rock_prism', 'rock_roll', 'apex_quarter'], gale: ['gale_slash', 'gale_whirl', 'apex_quarter'],
  };
  const LAST = { // the seventh gate: moves of the three phases
    1: ['star_nebula', 'star_pulse', 'apex_quarter'], 2: ['apex_align', 'star_orbit', 'apex_quarter', 'star_siphon'], 3: ['apex_quarter', 'plain_chorus', 'apex_align', 'apex_round'],
  };

  // ---------- the seven gates ----------
  const NUM = ['', LL('一', 'One'), LL('二', 'Two'), LL('三', 'Three'), LL('四', 'Four'), LL('五', 'Five'), LL('六', 'Six'), LL('七', 'Seven')];
  const GATES = [null,
    { name: LL('同色', 'One Color'), rule: LL('选定一个属性。上场的星灵必须都带有它，派出别的颜色，这一关立刻作废。', 'Choose one element. Every Lumen you send out must carry it. Send out any other color and the gate is void at once.'), short: (o) => LL(`只许${G.ELS[o.el].name}系上场`, `${G.ELS[o.el].name} types only`),
      reward: { coins: 1500, items: { revive: 2 } }, foes: (o) => colourFoes(o.el),
      intro: [LL('外环亮了起来。七色的光在环上排成一圈，等你点中其中一种。', 'The outer ring lights up. Lights of seven colors line up around it, waiting for you to touch one.'), ring(LL('「先认颜色。认得一种，才数得清一天的光。」', '"First, know your colors. Only when you know one can you count the light of a day."'))],
      story: [LL('外环停下。第一盏灯亮了。', 'The outer ring stops. The first lamp is lit.'), ring(LL('「外环，量远近。」', '"The outer ring measures distance."')), LL('环上浮出一条细细的线，从翠原星一路画到星渊，又绕回来。', 'A fine line rises on the ring. It runs from Verda all the way to the Star Abyss, then loops back again.'), ring(LL('「我绕着七颗星走。走完一圈，就在外环刻一度。」', '"I travel around seven stars. For each full circuit, I cut one mark in the outer ring."')), LL('你数了数那些刻度。它走过的圈数，比萤火号的航行日志还长。', 'You count the marks. It has gone around more times than the Firefly\'s logbook has entries.')] },
    { name: LL('空手', 'Empty-Handed'), rule: LL('不许使用任何道具。手一伸进背包，这一关立刻作废。', 'No items of any kind. Reach into your Bag and the gate is void at once.'), short: () => LL('不许使用道具', 'No items'),
      reward: { coins: 1800, items: { potion3: 2 } }, foes: () => ['gale_2c', 'moss_1c', 'star_2c', 'bolt_3b', 'rock_1c'].map((s) => mk(2, s)),
      intro: [LL('环中央的光暗了一格，像在看你背包的扣子。', 'The light at the center of the rings dims a notch, as if it were eyeing the buckle on your bag.'), ring(LL('「带来的东西，先放下。」', '"Whatever you brought, set it down."'))],
      story: [LL('第二盏灯亮了。中环缓缓转了半圈。', 'The second lamp is lit. The middle ring slowly makes half a turn.'), ring(LL('「中环，量时辰。」', '"The middle ring measures hours."')), ring(LL('「你看见的那颗星，光是很久以前出发的。走了多久，我替它记着。」', '"The star you see sent out its light long ago. How long it has been traveling, I keep count for it."')), LL('中环上每一格都很窄，窄得只容得下一次眨眼。它连这个也刻。', 'Every division on the middle ring is narrow, just wide enough for the blink of an eye. It marks even those.')] },
    { name: LL('守时', 'On Time'), rule: LL(`必须在 ${TUNE[3].turns} 个回合之内击倒所有对手。换手和用道具也算一回合。`, `Defeat every opponent within ${TUNE[3].turns} turns. Switching and using items each count as a turn.`), short: (o, b) => LL(`剩 ${Math.max(0, TUNE[3].turns - b.turnNo)} 回合`, `${Math.max(0, TUNE[3].turns - b.turnNo)} turns left`),
      reward: { coins: 2000, items: { battery: 3 } }, foes: () => ['rock_3b', 'tide_1c', 'star_3b', 'moss_3b'].map((s) => mk(3, s)),
      intro: [LL('中环上的一格忽然亮了，接着是下一格。它已经开始数了。', 'A division on the middle ring lights up, and then the next. It has already started counting.'), ring(LL('「光不等人。」', '"Light waits for no one."'))],
      story: [LL('最后一格停在半路上。第三盏灯亮了。', 'The last division stops halfway. The third lamp is lit.'), ring(LL('「内环，空的。」', '"The inner ring. Empty."')), LL('你凑近去看。最里面那道环磨得发亮，一个刻度也没有。', 'You lean in to look. The innermost ring is polished bright, without a single mark on it.'), ring(LL('「我刻过很多回。每一回，刻痕都自己平了。」', '"I have cut it many times. Each time, the marks smooth themselves away."')), LL('它没有说内环是量什么的。', 'It does not say what the inner ring measures.')] },
    { name: LL('中的', 'On the Mark'), rule: LL('每回合结束时，对手恢复四分之一体力。只有当回合用「效果拔群」的招式打中它，才能打断。', 'At the end of each turn, the opponent recovers a quarter of its HP. The only way to stop it is to land a telling hit that turn.'), short: (o, b) => (b.lgHeal === 1 ? LL('上回合：打断了', 'Last turn: interrupted') : b.lgHeal === 2 ? LL('上回合：让它恢复了', 'Last turn: it recovered') : LL('用克制的招式打断恢复', 'Land a telling hit to stop its recovery')),
      reward: { coins: 2200, items: { notes: 6 } }, foes: () => G.pick([['flame_1c', 'gale_1c', 'rock_1c', 'star_1c'], ['tide_2c', 'moss_2c', 'bolt_2c', 'star_2c']]).map((s) => mk(4, s)),
      intro: [LL('三道环错开，留出一条细缝。从缝里看过去，对面的影子正在慢慢长好。', 'The three rings slip out of line and leave a thin gap. Through it, you can see the shadow on the other side slowly healing.'), ring(LL('「偏一点，就等于没有打中。」', '"A little off the mark is the same as a miss."'))],
      story: [LL('第四盏灯亮了。一粒星屑从环上掉下来，落在正中。', 'The fourth lamp is lit. A grain of stardust drops from the rings and lands dead center.'), ring(LL('「星星会动。」', '"The stars move."')), ring(LL('「慢得很，一个人一辈子也看不出来。可我刻的度，是照着它们刻的。」', '"Very slowly. No one could see it in a lifetime. But the marks I cut, I cut by them."')), LL('你忽然发现，外环上最老的那些刻度，每一道都歪着，朝着同一边。', 'You suddenly notice that the oldest marks on the outer ring are all slanted, every one of them, to the same side.')] },
    { name: LL('三人行', 'Company of Three'), rule: LL('整场最多派出三只星灵。第四只一上场，这一关立刻作废；三只都倒下，也算输。', 'Send out three Lumens at most in the whole battle. If a fourth comes out, the gate is void at once. If all three go down, that is a loss too.'), short: (o, b) => LL(`已上场 ${b.lgUsed ? b.lgUsed.length : 0} / 3`, `Sent out: ${b.lgUsed ? b.lgUsed.length : 0} / 3`),
      reward: { coins: 2500, items: { capsule3: 4 } }, foes: () => ['plain_1c', 'tide_3b', 'flame_3b', 'gale_3b'].map((s) => mk(5, s)),
      intro: [LL('三道环各自亮起一盏灯，剩下的都灭了。', 'Each of the three rings lights one lamp. All the others go out.'), ring(LL('「环有三道。你也只带三个。」', '"There are three rings. You, too, bring only three."'))],
      story: [LL('第五盏灯亮了。', 'The fifth lamp is lit.'), ring(LL('「尺子量得了山，量得了海，量不了它自己。」', '"A ruler can measure mountains, and it can measure seas. It cannot measure itself."')), ring(LL('「我知道我歪了，不知道歪在哪里。要找一样不会变的东西，对一对。」', '"I know that I am off. I do not know where. I need something that never changes, to check myself against."')), ring(LL('「我试过灯塔，试过山，试过最亮的那颗星。都会变。」', '"I have tried lighthouses. I have tried mountains. I have tried the brightest star. They all change."'))] },
    { name: LL('易色', 'Shifting Colors'), rule: LL(`对手每 ${TUNE[6].every} 个回合换一种属性，下一种会提前告诉你。属性变了，它的招式也跟着变。`, `The opponent changes element every ${TUNE[6].every} turns, and you are told the next one in advance. When its element changes, its moves change too.`), short: (o, b) => (b.lgTint ? LL(`${G.ELS[b.lgTint.now].name}系 · ${b.lgTint.left} 回合后变${G.ELS[b.lgTint.next].name}系`, `${G.ELS[b.lgTint.now].name} · ${G.ELS[b.lgTint.next].name} in ${b.lgTint.left} turns`) : ''),
      reward: { coins: 2800, items: { notes: 8, remint: 2 } }, foes: () => [mk(6, ECHO, LL('环中影', 'Shade in the Rings'))], battle: { kind: 'boss' },
      intro: [LL('环里游出一道长长的影子。你刚看清它的颜色，颜色就变了。', 'A long shadow swims out of the rings. You have barely made out its color when the color changes.'), ring(LL('「规矩会变。你呢？」', '"The rules change. Do you?"'))],
      story: [LL('影子散了，第六盏灯亮了。', 'The shadow scatters. The sixth lamp is lit.'), ring(LL('「从前遇到过一个飞船上的人。」', '"I once met someone from a ship."')), ring(LL('「赢了是那样，输了也是那样。答应过的事，换了多少条规矩都没有变过。」', '"Winning, he was the same. Losing, he was the same. Whatever he had promised, no change of rules ever changed it."')), ring(LL('「那一回，三道环都对准了。」', '"That time, all three rings came true."')), LL('灯火晃了一下。', 'The lamplight wavers.'), ring(LL('「后来他老了。环又慢慢歪了。」', '"Then he grew old. And slowly the rings slipped off again."'))] },
    { name: LL('满刻', 'Full Circle'), rule: LL('周天蛟本尊，全力以赴。体力每降三分之一换一道环：外环起护壁，中环敲时辰，内环褪去星光。', 'Meridrake itself, holding nothing back. It changes rings with each third of its HP lost: the outer ring raises a barrier, the middle ring strikes the hours, and at the inner ring its starlight fades.'), short: (o, b) => ['', LL('外环 · 每三回合重起护壁', 'Outer Ring · New barrier every 3 turns'), LL('中环 · 每三回合敲一次时辰', 'Middle Ring · Strikes the hour every 3 turns'), LL('内环 · 星光已褪，只剩普系', 'Inner Ring · Starlight gone, Plain only')][b.lgPhase || 1],
      reward: { coins: 5000, items: { lg_apex_cap: 3 } }, foes: () => { setEl(['star', 'plain']); const m = mk(7, ECHO, LL('周天蛟', 'Meridrake')); m.iv = 31; setMoves(m, LAST[1]); return [m]; }, battle: { kind: 'boss' },
      intro: [LL('六盏灯同时暗了下去。舰桥的窗外，有什么东西正在绕过来。很长，绕了很久。', 'All six lamps dim at once. Outside the bridge window, something is coming around. It is very long, and it takes a very long time.'), LL('三道铜环从窗的一边转到另一边。环的中间，一双红色的眼睛看着你。', 'Three bronze rings pass from one side of the window to the other. From the middle of them, a pair of red eyes looks at you.'), ring(LL('「最后一度，我自己来量。」', '"The last degree, I will measure myself."'))],
      story: [LL('七盏灯全亮了。三道环越转越慢，停在同一个方向上，正对着你。', 'All seven lamps are lit. The three rings turn slower and slower, and come to rest on a single bearing, pointing straight at you.'), ring(LL('「一圈天，三百六十五度，又四分之一。」', '"One circuit of the sky is three hundred sixty-five degrees, and one quarter."')), ring(LL('「那四分之一，从来没有人量准过。我也没有。」', '"No one has ever measured that quarter true. Neither have I."')), LL('你想起内环。空着，磨得发亮。', 'You think of the inner ring. Empty, and polished bright.'), ring(LL('「不是考你有多强。七条规矩，换了七回。我看的是，换到最后，你还是不是第一关那个人。」', '"I was not testing how strong you are. Seven rules, changed seven times. I was watching to see whether, after the last of them, you were still the person who stood at the first gate."')), ring(LL('「准了。」', '"It is true."')), LL('铜弧轻轻一转，指向窗外：星渊，诞生之环。', 'The bronze arc turns lightly and points out the window: the Star Abyss, the Ring of Birth.'), doc(LL('……仪器读数全部归零了。{name}，它在等你。这次好像不是要考试。', '…Every instrument just went to zero. {name}, it\'s waiting for you. This time I don\'t think it\'s a test.'))] },
  ];
  const count = (el) => G.S.team.filter(has(el)).length;

  G.ITEMS.lg_apex_cap = { name: LL('周天胶囊', 'Meridian Capsule'), kind: 'ball', mult: 3.6, desc: LL('用铜环上磨下来的碎屑做成的胶囊，外壳上刻着三百六十五道细线。商店里买不到。', 'A capsule made from the filings of the bronze rings, with 365 fine lines cut into its shell. Not sold in any shop.') };
  G.ITEMS.lg_apex_arc = { name: LL('半截铜弧', 'Broken Bronze Arc'), kind: 'story', desc: LL('刻满细格的铜弧。数到最后一格，末尾还多出一小段，没有刻满。', 'A bronze arc covered in fine divisions. Count to the last one and there is still a short piece left over, not fully marked.') };
  G.ITEMS.lg_apex_mark = { name: LL('四分之一度', 'Quarter Degree'), kind: 'story', desc: LL('内环上留下的一小格刻痕的拓片，格子里刻着你的名字。', 'A rubbing of the one small division left on the inner ring. Your name is carved inside it.') };

  // ---------- log ----------
  const Q = (id, title, desc, value, reward, req) => G.quests.add({ id: 'lg_apex_' + id, tag: LL('周天', 'Meridian'), title, goal: 1, value: () => (value() ? 1 : 0), reward, req: [req], get desc() { return desc(); } });
  Q('q0', LL('没刻满的铜弧', 'The Unfinished Arc'), () => LL('星渊·诞生之环的地上，斜插着一截刻满细格的铜弧。去看看它指着哪里。', 'At the Ring of Birth in the Star Abyss, a bronze arc covered in fine divisions is stuck in the ground at a slant. Go and see what it points to.'), () => peek().arc, { coins: 500 }, 'm_boss_nebula');
  for (let n = 1; n <= 7; n++) Q('q' + n, LL(`周天七关 · 第${NUM[n]}关「${GATES[n].name}」`, `Seven Gates · Gate ${NUM[n]}: ${GATES[n].name}`), () => LL(`在萤火号舰桥的三环仪上挑战第${NUM[n]}关。${GATES[n].rule}`, `Take on Gate ${NUM[n]} at the Three-Ring Instrument on the Firefly's bridge. ${GATES[n].rule}`), () => peek().done >= n, GATES[n].reward, 'lg_apex_q' + (n - 1));
  Q('q8', LL('周天', 'Meridian'), () => LL('七盏灯都亮了。周天蛟停在星渊·诞生之环，等你把胶囊递过去。失手了它也不走，随时可以再去。', 'All seven lamps are lit. Meridrake waits at the Ring of Birth in the Star Abyss for you to hold out a capsule. It won\'t leave if you miss, so go back whenever you like.'), () => peek().caught, { coins: 8000, items: { lg_apex_mark: 1 } }, 'lg_apex_q7');

  // ---------- the rules inside a battle ----------
  // The engine knows nothing of the gates: every battle object started with opts.lgApex gets its public calls wrapped. A step
  // that breaks a rule is stopped before it happens (no item is lost), and the battle ends there with result.broke = the reason.
  const create = G.Battle.create;
  G.Battle.create = function (opts) { const b = create.apply(this, arguments); if (opts && opts.lgApex) guard(b, opts.lgApex); return b; };

  function guard(b, o) {
    const n = o.n, T = TUNE[n], team = G.S.team, used = (b.lgUsed = []), start = b.start, turn = b.turn, choose = b.chooseSwitch;
    const msg = (ev, t) => ev.push({ t: 'msg', text: t }), seen = () => { const m = b.active(); if (m && !used.includes(m.uid)) used.push(m.uid); };
    const allowed = (m) => (n === 1 ? has(o.el)(m) : n === 5 ? used.includes(m.uid) || used.length < 3 : true);
    const banText = () => (n === 1 ? LL(`它身上没有${G.ELS[o.el].name}系的光`, `It carries no ${G.ELS[o.el].name} light`) : LL('这是第四只了', 'That is the fourth'));
    function fail(ev, why) {
      const i = ev.findIndex((e) => e.t === 'needSwitch'); if (i >= 0) ev.splice(i, 1);
      b.over = true; b.needSwitch = false; b.result = { win: false, ran: true, caught: null, broke: why };
      msg(ev, LL(`三道环猛地停住了。${why}。`, `The three rings stop dead. ${why}.`)); msg(ev, LL('这一关不算，从头再来。', 'This gate doesn\'t count. Start it over.')); ev.push({ t: 'end', result: b.result, how: 'broke' });
      strip(null); return ev;
    }
    const heal = (ev, frac) => { const f = b.foe(), mx = b.maxHp(f), amt = Math.min(mx - f.hp, Math.floor(mx * frac)); if (amt > 0) { f.hp += amt; ev.push({ t: 'hp', side: 'f', hp: f.hp, max: mx, amt, kind: 'heal' }); } return amt; };
    const stage = (ev, side, stat, d) => { const cur = side.st[stat], nv = G.clamp(cur + d, -6, 6); if (nv !== cur) { side.st[stat] = nv; ev.push({ t: 'stage', side: side.key, stat, n: nv - cur }); } };
    const wall = (ev) => { const f = b.foe(), amt = Math.floor(b.maxHp(f) / 9); b.f.shield = amt; b.f.shieldName = LL('外环', 'The outer ring'); ev.push({ t: 'shield', side: 'f', left: amt, gain: amt, absorbed: 0 }); msg(ev, LL(`外环横在身前，可以挡下 ${amt} 点伤害！`, `The outer ring swings across to guard it and can absorb ${amt} damage!`)); };
    const refresh = (ev) => ev.push({ t: 'snap', side: 'f', snap: b.snap('f') });

    // sixth gate
    const order = Object.keys(TINTS).sort(() => Math.random() - 0.5);
    let ti = 0;
    const tint = () => { const el = order[ti % order.length]; setEl([el]); setMoves(b.foe() || o.foe, TINTS[el]); b.lgTint = { now: el, next: order[(ti + 1) % order.length], left: T.every }; };
    // seventh gate
    let clock = 0;
    function phase(ev, p) {
      const f = b.foe(); b.lgPhase = p; clock = 0;
      if (p === 2) {
        msg(ev, LL('外环静了下来，中环开始走动。嗒。嗒。', 'The outer ring falls still, and the middle ring begins to move. Tick. Tick.'));
        if (f.status) { f.status = null; ev.push({ t: 'status', side: 'f', s: null }); }
        for (const k of Object.keys(b.f.st)) if (b.f.st[k] < 0) stage(ev, b.f, k, -b.f.st[k]);
        stage(ev, b.f, 'spe', 1); msg(ev, LL('周天蛟身上的削弱一扫而空，速度提高了！', 'Meridrake shakes off everything that was weakening it. Its Speed rose!'));
      } else if (p === 3) {
        msg(ev, LL('三道环同时落下，露出最里面那道空白的内环。', 'All three rings drop at once, baring the blank inner ring at the very center.')); setEl(['plain']);
        stage(ev, b.f, 'atk', 1); stage(ev, b.f, 'spa', 1); stage(ev, b.f, 'def', -1); stage(ev, b.f, 'spd', -1);
        msg(ev, LL('周天蛟收起了星光，只剩普系！攻势更猛，也没有环替它挡着了。', 'Meridrake puts away its starlight. Now it is Plain type only! It hits harder, and no ring stands in its way to protect it.'));
      }
      setMoves(f, LAST[p]); refresh(ev);
    }

    function after(ev, before) { // the rule's own move at the end of a turn
      seen();
      if (n === 1 || n === 5) { if (!b.over && b.needSwitch && !team.some((m) => m.hp > 0 && allowed(m))) return fail(ev, n === 1 ? LL(`${G.ELS[o.el].name}系的伙伴都倒下了`, `Your ${G.ELS[o.el].name} partners are all down`) : LL('三只都倒下了', 'All three are down')); }
      if (n === 3 && !b.over && b.turnNo >= T.turns) return fail(ev, LL(`${T.turns} 个回合已经数完了`, `The ${T.turns} turns have been counted out`));
      if (b.over) return ev;
      const cut = ev.findIndex((e) => e.t === 'needSwitch'), tail = cut >= 0 ? ev.splice(cut) : [], f = b.foe(), same = f === before && f.hp > 0;
      if (n === 4) {
        const hit = ev.some((e) => e.t === 'hit' && e.side === 'f' && e.mult > 1);
        b.lgHeal = 0;
        if (same && hit) { b.lgHeal = 1; if (f.hp < b.maxHp(f)) msg(ev, LL('正中要害，环的光断了一下，对手没能恢复！', 'Right on the mark! The light of the rings cuts out, and the opponent can\'t recover!')); }
        else if (same) { const a = heal(ev, T.heal); if (a) { b.lgHeal = 2; msg(ev, LL(`没有打中弱点。环转过一格，对手恢复了 ${a} 点体力！`, `No weak point was hit. The rings turn one notch, and the opponent recovers ${a} HP!`)); } }
      }
      if (n === 6 && same && --b.lgTint.left <= 0) { ti++; tint(); msg(ev, LL(`影子换了颜色，现在是${G.ELS[b.lgTint.now].name}系！下一种：${G.ELS[b.lgTint.next].name}系。`, `The shadow changes color. It is now ${G.ELS[b.lgTint.now].name} type! Next: ${G.ELS[b.lgTint.next].name}.`)); refresh(ev); }
      if (n === 7 && same) {
        const h = f.hp / b.maxHp(f), p = h > 2 / 3 ? 1 : h > 1 / 3 ? 2 : 3;
        if (p > b.lgPhase) phase(ev, p);
        else if (++clock % 3 === 0) {
          if (b.lgPhase === 1) wall(ev);
          else if (b.lgPhase === 2) {
            const m = b.active();
            msg(ev, LL('中环敲响了一个时辰。', 'The middle ring strikes the hour.')); for (const k of Object.keys(b.p.st)) if (b.p.st[k] > 0) stage(ev, b.p, k, -b.p.st[k]);
            if (m && m.hp > 1) { const d = Math.min(m.hp - 1, Math.floor(b.maxHp(m) / 8)); m.hp -= d; ev.push({ t: 'hp', side: 'p', hp: m.hp, max: b.maxHp(m), amt: -d, kind: 'recoil' }); }
            msg(ev, LL(`${G.monName(m)} 身上的强化都过时了，还挨了一记余震！`, `The boosts on ${G.monName(m)} have run out of time, and the aftershock hits it too!`));
          }
        }
      }
      ev.push(...tail); return ev;
    }
    const polish = (ev) => { ev.forEach((e) => { if (e.t === 'msg') e.text = e.text.replace(LL('成功击败了星球首领！', 'The Planet Boss is defeated!'), LL('三道环停了下来。', 'The three rings come to a stop.')).replace(LL('挡住了去路！', 'blocks the way!'), LL('缓缓转动起来。', 'slowly begins to turn.')); }); tidy(); strip(b, o); return ev; };

    b.start = () => {
      if (n === 6) tint(); if (n === 7) { setEl(['star', 'plain']); b.lgPhase = 1; }
      const ev = start(); seen();
      if (b.over) return polish(ev);
      if (n === 1 && !allowed(b.active())) return fail(ev, banText());
      msg(ev, LL(`【${GATES[n].name}】${GATES[n].rule}`, `${GATES[n].name}: ${GATES[n].rule}`));
      if (n === 6) msg(ev, LL(`现在是${G.ELS[b.lgTint.now].name}系，下一种：${G.ELS[b.lgTint.next].name}系。`, `It is now ${G.ELS[b.lgTint.now].name} type. Next: ${G.ELS[b.lgTint.next].name}.`));
      if (n === 7) { wall(ev); refresh(ev); }
      return polish(ev);
    };
    b.turn = (act) => {
      if (b.over || b.needSwitch || !act) return turn(act);
      if (n === 2 && act.t === 'item' && G.itemCount(act.id) > 0) return fail([], LL('你把手伸进了背包', 'You reached into your Bag'));
      if (act.t === 'switch' && b.canSwitchTo(act.i) && !allowed(team[act.i])) return fail([], banText());
      const f = b.foe(), t0 = b.turnNo, ev = turn(act);
      return polish(b.turnNo === t0 ? ev : after(ev, f)); // a refused order (no PP …) is not a turn
    };
    b.chooseSwitch = (i) => {
      if (b.needSwitch && b.canSwitchTo(i) && !allowed(team[i])) return fail([], banText());
      const ev = choose(i); seen(); return polish(ev);
    };
  }

  // the rule stays readable during the whole fight
  function strip(b, o) {
    if (typeof document === 'undefined' || !G.ui.layer) return;
    if (!b || b.over || G.sceneName !== 'battle') { if (G.ui.removeLayer) G.ui.removeLayer('lgapex'); return; }
    const d = G.ui.layer('lgapex'); d.innerHTML = ''; d.style.pointerEvents = 'none';
    d.appendChild(G.ui.el('div', { class: 'lg-apex-strip', role: 'status' }, [G.ui.el('b', { text: LL(`第${NUM[o.n]}关 · ${GATES[o.n].name}`, `Gate ${NUM[o.n]} · ${GATES[o.n].name}`) }), G.ui.el('span', { text: GATES[o.n].short(o, b) })]));
  }
  G.on('scene', (d) => { if (d.name !== 'battle' && typeof document !== 'undefined' && G.ui.removeLayer) { G.ui.removeLayer('lgapex'); tidy(); } });

  // ---------- running a gate ----------
  function run(n, el) {
    const g = GATES[n], s = st(), o = { n, el };
    if (n === 1) { // the first to step out must already wear the colour
      const i = G.S.team.findIndex(has(el)); if (i < 0) return; if (i > 0) { const m = G.S.team.splice(i, 1)[0]; G.S.team.unshift(m); }
    }
    G.healAll(); s.tries[n] = (s.tries[n] || 0) + 1; G.save();
    const foes = g.foes(o); o.foe = foes[0];
    G.startBattle(Object.assign({ kind: 'trainer', foes, name: LL(`周天七关 · ${g.name}`, `Seven Gates · ${g.name}`), canCatch: false, canRun: true, noPendant: true, backdrop: BACK(), bossHp: TUNE[n].hp, lgApex: o, onEnd: (res) => finish(n, res) }, g.battle || {}));
  }
  function finish(n, res) {
    tidy(); setEl(['star', 'plain']);
    if (res.win) {
      const s = st(), first = s.done < n;
      if (first) { s.done = n; sfx('win'); }
      saved();
      return say(first ? GATES[n].story : [LL('灯又亮了一遍。三道环朝你点了点头，如果环也会点头的话。', 'The lamp lights up once more. The three rings nod to you, if rings can nod.')]);
    }
    if (res.broke) return say([ring(LL(`「${res.broke}。」`, `"${res.broke}."`)), LL('灯灭了。三道环退回原来的位置，等你再来。', 'The lamp goes out. The three rings return to where they were and wait for you to try again.')], panel);
    if (res.ran) return say([LL('你退了出来。三道环慢慢停住，没有责怪的意思。', 'You step back out. The three rings slowly come to a stop. There is no reproach in it.')], panel);
    return say([ring(LL('「差一点。差多少，我替你记着。」', '"Not quite. How far off you were, I will remember for you."')), LL('这一关随时可以重来。前面亮过的灯，不会灭。', 'You can try this gate again anytime. The lamps you have already lit will not go out.')]);
  }

  function ask(n) {
    const g = GATES[n];
    if (n === 1) return pickColour();
    G.ui.modal({
      title: LL(`第${NUM[n]}关 · ${g.name}`, `Gate ${NUM[n]} · ${g.name}`), compact: true,
      body: [G.ui.el('p', { class: 'lg-apex-rule', text: g.rule }), G.ui.el('p', { class: 'muted', text: LL('开始之前，三环仪会让全队恢复到最好的状态。', 'Before you begin, the Three-Ring Instrument restores your whole team to its best condition.') })],
      buttons: [{ label: LL('再想想', 'Think Again'), onClick: (close) => { close(); panel(); } }, { label: LL('开始', 'Start'), primary: true, onClick: (close) => { close(); begin(n); } }],
    });
  }
  const begin = (n, el) => (peek().done < n && !peek().tries[n] ? say(GATES[n].intro, () => run(n, el)) : run(n, el));
  function pickColour() {
    const els = Object.keys(G.ELS).filter(count); let m = null;
    m = G.ui.modal({
      title: LL('第一关 · 选一种颜色', 'Gate One · Choose a Color'), closable: true,
      body: [G.ui.el('p', { class: 'lg-apex-rule', text: GATES[1].rule }), G.ui.el('p', { class: 'muted', text: LL('队伍里有几只这个属性的星灵，对面就来几个对手，最多三个。开始前全队会恢复。', 'You will face as many opponents as you have Lumens of that element on your team, up to three. Your whole team is restored before you begin.') }),
        G.ui.el('div', { class: 'lg-apex-cols' }, els.map((e) => G.ui.el('button', { class: 'btn lg-apex-col', 'data-el': e, style: { borderColor: G.ELS[e].color }, onclick: () => { m.close(); begin(1, e); } }, [G.ui.elChip(e), G.ui.el('span', { text: LL(`${count(e)} 只`, `×${count(e)}`) })])))],
    });
  }

  // ---------- the screen of the seven gates ----------
  const CSS = `
.lg-apex-strip{position:absolute;right:20px;top:14px;display:flex;gap:10px;align-items:center;padding:6px 14px;border-radius:12px;background:rgba(14,18,44,.9);border:1.5px solid #e0a63a;color:#fff4d8;font-size:14px;white-space:nowrap}
.lg-apex-strip b{color:#ffd564}
.lg-apex-top{display:flex;gap:16px;align-items:center;margin-bottom:10px}
.lg-apex-top p{margin:0 0 6px;line-height:1.6}
.lg-apex-row{display:flex;gap:12px;align-items:center;padding:8px 12px;margin-bottom:6px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(224,166,58,.28)}
.lg-apex-row.now{border-color:#ffd564;background:rgba(224,166,58,.14)}
.lg-apex-row.lock{opacity:.55}
.lg-apex-lamp{flex:none;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;border:2px solid #8a5520;color:#cbb389;background:#1a2146}
.lg-apex-row.ok .lg-apex-lamp{background:#8ff3ff;color:#14203c;border-color:#ffd564;box-shadow:0 0 10px rgba(143,243,255,.7)}
.lg-apex-tx{flex:1;min-width:0;font-size:14px;line-height:1.5}
.lg-apex-tx b{color:#ffe6a6;font-size:16px;margin-right:8px}
.lg-apex-tx small{display:block;color:#a9b4d6;font-size:12px}
.lg-apex-btns{flex:none;display:flex;gap:6px}
.lg-apex-rule{line-height:1.7;margin:0 0 8px}
.lg-apex-cols{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.lg-apex-col{display:inline-flex!important;gap:8px;align-items:center;border-width:2px!important}`;
  function css() { if (document.getElementById('lg-apex-css')) return; const s = document.createElement('style'); s.id = 'lg-apex-css'; s.textContent = CSS; document.head.appendChild(s); }
  const rewardText = (r) => [r.coins + LL(' 星币', ' Star Coins')].concat(Object.keys(r.items || {}).map((id) => G.ITEMS[id].name + '×' + r.items[id])).join(LL('、', ', '));
  function panel() {
    css(); const E = G.ui.el, done = peek().done; let m = null;
    const cv = E('canvas', { width: 260, height: 240, style: 'width:130px;height:120px;flex:none' }), c = cv.getContext('2d');
    const paint = () => { if (!cv.isConnected && m) return; c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, 130, 120); drawRings(c, 65, 60, 46, G.t, done); requestAnimationFrame(paint); };
    const rows = [1, 2, 3, 4, 5, 6, 7].map((n) => {
      const g = GATES[n], ok = done >= n, now = done + 1 === n, tries = peek().tries[n] || 0, go = (f) => () => { m.close(); f(); };
      return E('div', { class: ['lg-apex-row', ok && 'ok', now && 'now', !ok && !now && 'lock'], 'data-gate': String(n) }, [
        E('span', { class: 'lg-apex-lamp', text: LL(NUM[n], String(n)) }),
        E('div', { class: 'lg-apex-tx' }, [E('b', { text: g.name }), E('span', { text: g.rule }), E('small', { text: ok ? LL('灯已亮 · 奖励已领取', 'Lamp lit · Reward claimed') : now ? LL(`可以挑战${tries ? `（试过 ${tries} 次）` : ''} · 奖励：${rewardText(g.reward)}`, `Ready${tries ? ` (tried ${tries}×)` : ''} · Reward: ${rewardText(g.reward)}`) : LL(`先点亮第${NUM[n - 1]}盏灯 · 奖励：${rewardText(g.reward)}`, `Light lamp ${n - 1} first · Reward: ${rewardText(g.reward)}`) })]),
        E('div', { class: 'lg-apex-btns' }, ok ? [E('button', { class: 'btn small', text: LL('刻字', 'Read'), onclick: go(() => say(g.story, panel)) }), E('button', { class: 'btn small', text: LL('重走', 'Replay'), onclick: go(() => ask(n)) })]
          : now ? [E('button', { class: 'btn small primary', text: LL('挑战', 'Enter'), onclick: go(() => ask(n)) })] : []),
      ]);
    });
    m = G.ui.modal({ title: LL('周天七关', 'Seven Gates of the Meridian'), wide: true, body: [
      E('div', { class: 'lg-apex-top' }, [cv, E('div', {}, [
        E('p', { text: peek().caught ? LL('三道环安静地转着。内环上多了一小格。', 'The three rings turn quietly. There is one small new division on the inner ring.') : done >= 7 ? LL('七盏灯全亮了。铜弧指着星渊·诞生之环。', 'All seven lamps are lit. The bronze arc points to the Ring of Birth in the Star Abyss.') : LL('三道铜环，七盏灯。每一关有一条自己的规矩，破了规矩就从这一关重来。', 'Three bronze rings, seven lamps. Each gate has a rule of its own. Break the rule and you start that gate over.') }),
        E('p', { class: 'muted', text: LL('关卡一道一道地开，亮过的灯不会灭。对手的等级跟着你队伍里最强的三只走。', 'The gates open one by one, and a lit lamp never goes out. Your opponents\' level follows the three strongest Lumens on your team.') })])]), ...rows] });
    paint();
  }

  // ---------- drawing ----------
  const ell = (c, x, y, rx, ry, a, a0, a1) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, a0 == null ? 0 : a0, a1 == null ? TAU : a1); };
  // three graduated rings rolling round a common centre; n lamps lit on the outer one
  function drawRings(c, x, y, r, t, n) {
    const R = [[1, 0.42, -0.25, 0.32, 5], [0.8, 0.5, 1.25, -0.45, 4.2], [0.58, 0.62, 0.55, 0.6, 3.6]];
    c.save(); c.lineCap = 'butt';
    const one = ([k, q, a, v, w], front) => {
      const sq = 0.2 + q * (0.62 + 0.38 * Math.sin(t * v * 1.7)), rot = a + Math.sin(t * v) * 0.3, a0 = front ? 0 : Math.PI, a1 = a0 + Math.PI;
      ell(c, x, y, r * k, r * k * sq, rot, a0, a1); c.strokeStyle = INK; c.lineWidth = w + 2.4; c.stroke(); c.strokeStyle = '#e0a63a'; c.lineWidth = w; c.stroke();
      c.strokeStyle = '#8a5520'; c.setLineDash([1.6, r * k * 0.13]); c.lineDashOffset = -t * 6 * Math.sign(v); c.lineWidth = w * 0.8; c.stroke(); c.setLineDash([]);
      return (p) => { const ex = Math.cos(p) * r * k, ey = Math.sin(p) * r * k * sq; return [x + ex * Math.cos(rot) - ey * Math.sin(rot), y + ex * Math.sin(rot) + ey * Math.cos(rot)]; };
    };
    R.forEach((q) => one(q, false));
    const g = c.createRadialGradient(x, y, 0, x, y, r * 0.42); g.addColorStop(0, n >= 7 ? 'rgba(255,255,255,1)' : 'rgba(190,240,255,.85)'); g.addColorStop(0.3, n >= 7 ? 'rgba(255,226,140,.8)' : 'rgba(110,190,255,.4)'); g.addColorStop(1, 'rgba(110,190,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 0.42, 0, TAU); c.fill();
    let at = null; R.slice().reverse().forEach((q) => { at = one(q, true); });
    for (let i = 0; i < 7; i++) { const [px, py] = at(t * 0.25 + (i / 7) * TAU), on = i < n; c.beginPath(); c.arc(px, py, r * 0.095, 0, TAU); c.fillStyle = on ? '#8ff3ff' : '#3a3150'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke(); if (on) { c.beginPath(); c.arc(px - r * 0.03, py - r * 0.03, r * 0.035, 0, TAU); c.fillStyle = '#fff'; c.fill(); } }
    c.restore();
  }
  const shade = (c, x, y, rx) => { c.fillStyle = 'rgba(6,8,26,.34)'; ell(c, x, y, rx, rx * 0.27, 0); c.fill(); };
  function drawStand(c, x, y, t, hov) {
    shade(c, x, y, 34); c.save(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 2.4;
    const poly = (p, f) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(x + q[0], y + q[1]) : c.moveTo(x + q[0], y + q[1]))); c.closePath(); c.fillStyle = f; c.fill(); c.stroke(); };
    poly([[-28, 2], [-22, -8], [22, -8], [28, 2]], '#4a3a63'); poly([[-6, -8], [-4, -34], [4, -34], [6, -8]], '#b27a2c'); poly([[-20, -40], [-15, -31], [15, -31], [20, -40], [14, -36], [-14, -36]], '#e0a63a');
    if (hov) { c.shadowColor = '#ffe39a'; c.shadowBlur = 14; }
    if (peek().seen) drawRings(c, x, y - 74, 38, t, peek().done); c.restore();
  }
  function drawArc(c, x, y, t, hov) { // half sunk in the ground, its ticks lighting up one after another
    shade(c, x, y, 26); c.save(); c.beginPath(); c.rect(x - 60, y - 90, 120, 90); c.clip();
    const cx = x + 6, cy = y - 4, r = 44, a0 = Math.PI * 1.04, a1 = Math.PI * 1.72;
    if (hov) { c.shadowColor = '#ffe39a'; c.shadowBlur = 14; }
    c.lineCap = 'round'; c.beginPath(); c.arc(cx, cy, r, a0, a1); c.strokeStyle = INK; c.lineWidth = 14; c.stroke(); c.strokeStyle = '#e0a63a'; c.lineWidth = 10; c.stroke(); c.shadowBlur = 0;
    for (let i = 0; i < 16; i++) { const a = a0 + ((a1 - a0) * (i + 0.5)) / 16, l = i % 5 ? 3 : 5, on = Math.floor(t * 5) % 22 === i; c.beginPath(); c.moveTo(cx + Math.cos(a) * (r + 4), cy + Math.sin(a) * (r + 4)); c.lineTo(cx + Math.cos(a) * (r + 4 - l), cy + Math.sin(a) * (r + 4 - l)); c.strokeStyle = on ? '#fff' : '#6d4015'; c.lineWidth = on ? 2.6 : 1.6; c.stroke(); }
    c.restore();
  }

  function drawSky(c, x, y, t) { // it stays in the air above the ring; a pale column of light marks where to stand
    shade(c, x, y, 30); const g = c.createLinearGradient(0, y - 160, 0, y); g.addColorStop(0, 'rgba(255,226,150,0)'); g.addColorStop(1, 'rgba(255,226,150,.16)'); c.fillStyle = g; c.fillRect(x - 24, y - 160, 48, 160);
    ell(c, x, y, 30, 8, 0); c.strokeStyle = 'rgba(255,226,150,.8)'; c.lineWidth = 2; c.setLineDash([3, 5]); c.lineDashOffset = -t * 8; c.stroke(); c.setLineDash([]);
    G.drawCreature(c, SP, x, y - 128, 86, { t, noShadow: true });
  }

  // ---------- places ----------
  function findArc() {
    sfx('open');
    say([LL('地上斜插着半截铜弧。弧上刻满了细密的格子，一格挨着一格。', 'Half of a bronze arc is stuck in the ground at a slant. It is covered in fine divisions, each one tight against the next.'), LL('你数到三百六十五。末尾还剩一小段，没有刻满。', 'You count to three hundred sixty-five. There is still a short piece left at the end, not fully marked.'), LL('你刚把它拔出来，它自己转了一下，稳稳指向萤火号停靠的方向。', 'The moment you pull it free, it turns by itself and points steadily toward the place where the Firefly is docked.')], () => { st().arc = 1; if (!G.itemCount('lg_apex_arc')) G.addItem('lg_apex_arc', 1); sfx('coin'); G.ui.toast(LL('获得了「半截铜弧」。把它带回舰桥看看。', 'Got the Broken Bronze Arc. Take it back to the bridge and have a look.'), 3600); saved(); });
  }
  function useStand() {
    sfx('open'); const s = st();
    if (s.seen) return panel();
    say([LL('铜弧一放上舰桥的空底座，就自己长了起来：一道环，两道环，三道环，一层套着一层。', 'As soon as the arc is set on the bridge\'s empty pedestal, it starts to grow by itself: one ring, two rings, three rings, each nested inside the next.'), doc(LL('这是一台仪器。……不对，这是谁身上的一片。', 'It\'s an instrument. …No, wait. It\'s a piece of someone.')), doc(LL('老领航员把一圈天分成三百六十五度，又四分之一。整数好记，那四分之一谁也量不准。', 'The old navigators divided the sky into three hundred sixty-five degrees and a quarter. The whole number is easy to remember. The quarter, nobody could ever measure right.')), doc(LL('外环上有七个灯座，全是灭的。旁边刻着字，你念念看？', 'There are seven lamp sockets on the outer ring, all dark. There\'s writing next to them. Read it to me?')), ring(LL('「七关，七条规矩。过得去，我来见你。」', '"Seven gates, seven rules. Pass them, and I will come to meet you."'))], () => { s.seen = 1; if (G.itemCount('lg_apex_arc')) G.addItem('lg_apex_arc', -1); saved(); panel(); });
  }
  const topLv = () => G.S.team.reduce((m, q) => Math.max(m, q.lv), 1);
  function meet() {
    const s = st(), first = !s.met; sfx('open');
    say(first ? [LL('诞生之环的上空，三道铜环慢慢合拢，又慢慢分开。它从环里探出头，长须垂到水面上。', 'Above the Ring of Birth, three bronze rings slowly close together, then slowly part. It puts its head out from among them, its long whiskers trailing down to the water.'), ring(LL('「你量过我七回。该我把自己交给你量了。」', '"Seven times you have been measured by me. Now it is my turn to be measured by you."')), LL('它没有摆出架势，可三道环还在转。想靠近，总得先跟上它的步子。', 'It doesn\'t take a fighting stance, but the three rings are still turning. To get close, you will have to match its pace first.')] : [LL('它绕了一圈，又回到你面前。三道环让出一条路。', 'It makes one circuit and comes back to face you. The three rings open a path.')], () => G.ui.confirm(LL('靠近周天蛟？把它的步子缓下来，再递出胶囊。失手也没关系，它不会走。', 'Approach Meridrake? Slow its pace, then hold out a capsule. It\'s all right if you miss. It won\'t leave.'), () => {
      st().met = 1; const foe = G.makeMon(SP, G.clamp(topLv(), 72, 84)); foe.iv = Math.max(foe.iv, 26); setMoves(foe, ['apex_align', 'apex_quarter', 'apex_round', 'star_nebula']); foe.hp = G.statsOf(foe).hp; G.save();
      G.startBattle({ kind: 'wild', foes: [foe], name: LL('周天蛟', 'Meridrake'), canCatch: true, canRun: true, backdrop: BACK(), onEnd(res) {
        if (res.caught) { st().caught = 1; saved(); return say([LL('胶囊合上的时候，三道环一道一道套了进去，最后只剩一声很轻的「嗒」。', 'As the capsule closes, the three rings fold in one after another, until all that is left is a single, very soft click.'), LL('舰桥传来消息：内环上多了一小格刻痕。四分之一度，不多不少。', 'Word comes from the bridge: there is one small new mark on the inner ring. A quarter of a degree, no more and no less.'), LL('格子里刻着你的名字：{name}。', 'Your name is carved in it: {name}.'), doc(LL('原来那四分之一度不是误差。它在走，我们也在走，机器永远差一点。最后这一段，得有人自己走过去。', 'So that quarter degree was never an error. It\'s moving, and so are we, and a machine will always be a little bit off. That last stretch, someone has to walk it themselves.'))]); }
        saved();
        return say(res.win ? [LL('它低下头，伏在水面上歇了一会儿。三道环没有停。', 'It lowers its head and rests on the water for a while. The three rings do not stop.'), LL('过了片刻，它又绕了回来，像是在说：再来。', 'A little later it comes around again, as if to say: once more.')] : res.ran ? [LL('你退后几步。它停在原处，没有走。', 'You take a few steps back. It stays where it is and doesn\'t leave.')] : [LL('你在医疗舱里醒来。窗外很远的地方，三道环还停在诞生之环的上空。', 'You wake up in the Medbay. Far off beyond the window, three rings still hang above the Ring of Birth.')]);
      } });
    }));
  }
  G.worldExt = G.worldExt || []; G.shipExt = G.shipExt || [];
  G.worldExt.push((pid, aid) => {
    if (aid !== 'nebula_3' || !open()) return [];
    const s = peek();
    if (!s.arc) return [{ id: 'lg_apex_arc', x: 575, y: 442, hw: 30, h: 56, label: LL('半截铜弧', 'Broken Bronze Arc'), mark: '!', markColor: '#ffd23f', draw: (c, t, h) => drawArc(c, 575, 442, t, h), onClick: findArc }];
    if (s.done >= 7 && !s.caught) return [{ id: 'lg_apex_self', x: 600, y: 420, hw: 40, h: 278, label: LL('周天蛟', 'Meridrake'), mark: '!', markColor: '#ffd23f', draw: (c, t) => { drawSky(c, 600, 420, t); }, onClick: meet }];
    return [];
  });
  G.shipExt.push((room) => (room === 'bridge' && open() && peek().arc ? [{ id: 'lg_apex_stand', x: 150, y: 512, hw: 40, h: peek().seen ? 116 : 52, label: peek().seen ? LL('三环仪', 'Three-Ring Instrument') : LL('空底座', 'Empty Pedestal'), mark: !peek().seen || (peek().done < 7) ? '!' : null, markColor: '#ffd23f', draw: (c, t, h) => drawStand(c, 150, 512, t, h), onClick: useStand }] : []));

  G.lgApex = { GATES, TUNE, ECHO, foesFor: (n, el) => { const o = { n, el }, foes = GATES[n].foes(o); o.foe = foes[0]; return Object.assign({ kind: 'trainer', foes, bossHp: TUNE[n].hp, canRun: false, lgApex: o }, GATES[n].battle || {}); }, panel };
})();
