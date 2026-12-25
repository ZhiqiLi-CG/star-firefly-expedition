// 传说支线「缺口」: the duel ladder that leads to 蚀轮螳 (js/data_legend_mantis.js). Load after the core files.
// Burnt rings on 炽岩星, each left open on one side; the retired duelist 燕迟 explains the three conditions of the creature:
// win with one creature only, win without items (against the shadows kept in a ring), hold out to floor 15 of the tower. Every
// condition burns one arc into the pilot's card. On 星渊 a ring has been burnt again for eleven years for the one who never came: her.
// State: G.S.flags.lg_mantis_st (missing = not started) =
//   { step, mark:{area:1}, back, need, wins, tries }
//   step 0 rings · 1 three rings read · 2 met 燕迟 (solo) · 3 first arc burnt · 4 told the 2nd condition (no items) · 5 second arc (tower) ·
//        6 third arc (星渊) · 7 ring of eleven years found · 8 the duel is open · 9 caught · 10 the late bout is settled
(function () {
  const G = window.G, TAU = Math.PI * 2, INK = '#141c3c', SP = 'legend_mantis', WHO = LL('退役决斗手 燕迟', 'Retired Duelist Martine');
  const FLOOR = 15, REST_WIN = 5 * 60e3, REST_OTHER = 2 * 60e3, REST_BATTLES = 2, SOLO_MIN = 20;
  const RING = { // where the rings lie; gap = direction (degrees) of the side left open
    pyra_1: { x: 758, y: 552, r: 42, gap: 200 }, pyra_2: { x: 806, y: 552, r: 40, gap: 180 }, pyra_3: { x: 160, y: 448, r: 40, gap: 10 },
    nebula_1: { x: 96, y: 450, r: 40, gap: 0 }, nebula_2: { x: 500, y: 474, r: 62, gap: 150 },
  };

  // ---------- state ----------
  const has = () => G.S && G.S.flags;
  const st = () => {
    const f = G.S.flags, s = f.lg_mantis_st && typeof f.lg_mantis_st === 'object' ? f.lg_mantis_st : (f.lg_mantis_st = { step: 0 });
    s.mark = s.mark || {}; s.step = s.step || 0;
    return s;
  };
  const EMPTY = { step: 0, mark: {} };
  const peek = () => (has() && G.S.flags.lg_mantis_st && G.S.flags.lg_mantis_st.mark ? G.S.flags.lg_mantis_st : EMPTY); // read only
  const step = () => peek().step;
  const open = () => !!(has() && G.S.flags.boss_pyra);
  const saved = () => { if (G.quests.evaluate) G.quests.evaluate(); G.save(); if (G.hud.refresh) G.hud.refresh(); };
  const setStep = (n) => { const s = st(); if (n > s.step) s.step = n; saved(); };
  const marks = (ids) => ids.filter((a) => peek().mark[a]).length;
  const P3 = ['pyra_1', 'pyra_2', 'pyra_3'];
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* sound off */ } };
  const say = (lines, done) => G.ui.dialog(lines, { onDone: done });
  const yan = (t) => ({ s: WHO, t });
  const backdrop = () => { const p = G.sceneParams || {}, pl = G.PLANETS[p.planet], a = pl && pl.areas.find((x) => x.id === p.area); return a ? a.backdrop : { theme: 'nebula', variant: 1, seed: 744 }; };
  const topLv = () => G.S.team.reduce((m, q) => Math.max(m, q.lv), 1);
  const lead = () => G.S.team.find((m) => m.hp > 0);

  // the creature rests after a duel until some time has passed or the pilot has won a few other battles
  const wins = () => (G.S.stats && G.S.stats.wins) || 0;
  const restMs = () => { const s = peek(); return s.back && s.back > Date.now() && wins() < (s.need || 0) ? s.back - Date.now() : 0; };
  const rest = (ms) => { const s = st(); s.back = Date.now() + ms; s.need = wins() + REST_BATTLES; };

  // ---------- the card ----------
  const arcs = () => { const n = step(); return n >= 6 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0; };
  G.ITEMS.lg_mantis_card = {
    name: LL('焦边名帖', 'Scorched Card'), kind: 'story',
    get desc() { return [LL('燕迟给的硬纸名帖，四边空白。她说做到一条，边上自己会烧出一道弧。', 'A stiff paper card from Martine, blank on all four sides. For each condition you meet, she says, an arc will burn itself into the edge.'), LL('边上烧出了一道弧，摸上去还是温的。', 'One arc has burned into the edge. It is still warm to the touch.'), LL('两道弧首尾相接，只差最后一段。', 'Two arcs, joined end to end. Only the last stretch is missing.'), LL('三道弧合成了整整一圈。对着光看，纸心是黑的。', 'Three arcs have closed into a full ring. Held up to the light, the center of the paper is black.')][arcs()]; },
  };

  // ---------- log ----------
  const AREA = { pyra_1: LL('余烬营地', 'Ember Camp'), pyra_2: LL('熔岩河谷', 'Lava River Vale'), pyra_3: LL('炎心火山口', 'Flameheart Crater') };
  const Q = (n, title, desc, goal, value, reward) => G.quests.add({ id: 'lg_mantis_q' + n, tag: LL('传说', 'Legend'), req: [n === 1 ? 'm_boss_pyra' : 'lg_mantis_q' + (n - 1)], title, goal, value, reward, get desc() { return desc(); } });
  const at = (n) => () => (step() >= n ? 1 : 0);
  Q(1, LL('没有合拢的圆', 'The Unclosed Circle'), () => LL(`炽岩星的地上多了几个焦黑的圆，每个都留着一道缺口。还没看过：${P3.filter((a) => !peek().mark[a]).map((a) => AREA[a]).join('、') || '无'}。`, `Scorched circles have appeared on the ground of Ignea, each with a gap left in it. Not yet seen: ${P3.filter((a) => !peek().mark[a]).map((a) => AREA[a]).join(', ') || 'none'}.`), 3, () => (step() >= 1 ? 3 : marks(P3)), { coins: 500, items: { potion2: 2 } });
  Q(2, LL('认得那片壳的人', 'One Who Knows That Shell'), () => LL('最后一个焦环边留着一片镶橘边的黑壳。去炽岩星·余烬营地问问，那里来了一位陌生的客人。', 'By the last burnt ring lay a piece of black shell edged in orange. Ask at Ember Camp on Ignea, where a stranger has come to stay.'), 1, at(2), { coins: 300 });
  Q(3, LL('第一道弧·独刃', 'First Arc · Single Blade'), () => (step() >= 3 ? LL('名帖上烧出了第一道弧。', 'The first arc has burned into the card.') : LL('只派一只星灵，中途不换手，赢下一个等级不比它低的对手。找不到对手，就去余烬营地找燕迟的阿钝。', 'Send out one Lumen only, never switch, and beat a rival whose level is no lower than its own. If you can\'t find one, go to Ember Camp and ask Martine for Stub.')), 1, at(3), { coins: 800, items: { battery: 1 } });
  Q(4, LL('第二道弧·空手', 'Second Arc · Empty-Handed'), () => (step() < 4 ? LL('第一道弧烧出来了。回炽岩星·余烬营地，把名帖给燕迟看。', 'The first arc has burned in. Go back to Ember Camp on Ignea and show the card to Martine.') : LL('炽岩星·炎心火山口的焦环里存着三道影子。走进去打赢它们，整场不能使用任何道具。', 'The burnt ring at Flameheart Crater on Ignea holds three shades. Step in and beat them without using a single item.')), 1, at(5), { coins: 1200, items: { revive: 2 } });
  Q(5, LL('第三道弧·久立', 'Third Arc · Long Standing'), () => LL(`「站得久的，才看得见天黑。」在萤火号机库的试炼之塔，站到第 ${FLOOR} 层（现在最高 ${(G.S.tower && G.S.tower.best) || 0} 层）。`, `"Only those who stand long enough see the sky go dark." Reach floor ${FLOOR} of the Trial Tower in the Firefly's Hangar (best so far: floor ${(G.S.tower && G.S.tower.best) || 0}).`), 1, at(6), { coins: 1500, items: { potion3: 2 } });
  Q(6, LL('烧了十一遍的环', 'The Ring Burned Eleven Times'), () => (!G.S.flags.boss_aeris ? LL('三道弧合成了一圈，纸心的黑点指着星渊。先得到穹风星守护者的认可，才能飞到那里。', 'Three arcs have closed into a ring, and the black dot at its center points to the Star Abyss. You can\'t fly there until the guardian of Aeria accepts you.')
    : step() < 7 ? LL('去星渊·微光渡口，找一找那里的焦环。', 'Go to Glimmer Crossing in the Star Abyss and look for the burnt ring there.') : LL('渡口的环朝着更深处开口。去星渊·星云回廊看看，谁站在那里。', 'The ring at the crossing opens toward somewhere deeper. Go to the Nebula Gallery in the Star Abyss and see who is standing there.')), 2, () => (step() >= 8 ? 2 : step() >= 7 ? 1 : 0), { coins: 1500, items: { capsule3: 4 } });
  Q(7, LL('日蚀之约', 'The Eclipse Appointment'), () => (restMs() ? LL('蚀轮螳退出去养伤了。过几分钟，或者先去打赢两场别的战斗，再回星渊·星云回廊。', 'Coronantis has withdrawn to tend its wounds. Wait a few minutes, or win two other battles first, then return to the Nebula Gallery in the Star Abyss.') : LL('蚀轮螳在星渊·星云回廊的环里等你。胜负由你们定，肯不肯跟你走由它定：等它低头时递上胶囊。', 'Coronantis is waiting for you in the ring at the Nebula Gallery in the Star Abyss. Who wins is up to the two of you; whether it goes with you is up to it. When it lowers its head, hold out a Capsule.')), 1, at(9), { coins: 4000, items: { potion3: 2 } });
  Q(8, LL('迟到的一战', 'The Late Bout'), () => LL('燕迟还在星云回廊。她说，欠了十一年的那一场，她想还了。', 'Martine is still in the Nebula Gallery. She says she wants to settle the bout she has owed for eleven years.'), 1, at(10), { coins: 5000, items: { capsule3: 3, battery: 2 } });

  // ---------- what happens inside a battle (switches, items) ----------
  // The battle engine reports no switch or item event, so every battle object is watched from its creation.
  let log = null;
  const create = G.Battle.create;
  G.Battle.create = function (opts) {
    const b = create.apply(this, arguments), team = G.S.team, a = team.find((m) => m.hp > 0);
    const rec = (log = { opts, used: a ? [a.uid] : [], lv: a ? a.lv : 0, items: 0 });
    const seen = () => { const m = b.active(); if (m && !rec.used.includes(m.uid)) rec.used.push(m.uid); };
    const turn = b.turn, choose = b.chooseSwitch;
    b.turn = (act) => { const n = act && act.t === 'item' ? G.itemCount(act.id) : 0; const r = turn(act); if (n && G.itemCount(act.id) < n) rec.items++; seen(); return r; };
    b.chooseSwitch = (i) => { const r = choose(i); seen(); return r; };
    return b;
  };

  // first condition: one creature from start to end, against a foe of at least its level. Any battle counts.
  function solo(res) {
    if (!has() || !log || step() !== 2 || !res.win || res.caught) return;
    const top = (log.opts.foes || []).reduce((m, q) => Math.max(m, q.lv), 0);
    if (log.used.length !== 1 || top < log.lv) return;
    setStep(3); sfx('win');
    G.ui.toast(LL('焦边名帖上烧出了第一道弧。', 'The first arc has burned into the Scorched Card.'), 3600);
  }
  G.on('battleEnd', solo);
  const tower = () => {
    if (!has() || step() !== 5 || ((G.S.tower && G.S.tower.best) || 0) < FLOOR) return false;
    setStep(6); sfx('win');
    return true;
  };
  G.on('towerFloor', () => { if (tower()) G.ui.toast(LL('名帖烫了一下。三道弧合成了整整一圈。', 'The card burned hot for a moment. The three arcs have closed into a full ring.'), 3600); });

  // ---------- rings on 炽岩星 ----------
  const READ = {
    pyra_1: [LL('地上烙着一个焦黑的圆，刚好够两只星灵面对面站着。', 'A scorched circle is branded into the ground, just big enough for two Lumens to stand face to face.'), LL('圆没有合拢，一侧留着一道缺口。一串脚印从缺口走出去，步子很稳。', 'The circle does not close. There is a gap on one side, and a line of footprints leads out through it, the steps quite steady.'), LL('输的那一方，是自己走出去的。', 'Whoever lost walked out on their own feet.')],
    pyra_2: [LL('又一个焦环。边缘齐得像用圆规画的，环外的石头一块都没有烧着。', 'Another burnt ring. Its edge is as clean as if drawn with a compass, and not one stone outside it is singed.'), LL('两道交叉的划痕冲着对面那串脚印去，停在一指之外。', 'Two crossed slashes run toward the footprints on the far side, and stop a finger\'s width short.'), LL('它收住了。', 'It held back.')],
    pyra_3: [LL('这个焦环还是温的，缺口也留着。', 'This burnt ring is still warm. It has a gap too.'), LL('环里踩满了脚印，大大小小，一层压着一层。来过的对手不止一两个。', 'The ring is full of footprints, large and small, one layer over another. More than one or two rivals have come here.')],
  };
  const SHELL = [LL('缺口边压着一片黑色的硬壳，外缘镶着一线橘红，像一弯烧剩下的月亮。', 'A piece of hard black shell lies by the gap, its outer edge lined with orange-red, like what is left of a moon after a fire.'), LL('营地里来往的人多，也许有谁认得它。', 'Plenty of people pass through the camp. Maybe someone there knows what it is.')];
  function readRing(a) {
    const s = st(), first = !s.mark[a];
    s.mark[a] = 1; sfx('open');
    const all = marks(P3) === 3 && s.step === 0;
    if (first) G.save();
    say(READ[a].concat(all ? SHELL : []), () => { if (all) setStep(1); else saved(); });
  }

  // ---------- 燕迟 ----------
  const DUN = () => { const lv = Math.max(SOLO_MIN, (lead() || { lv: SOLO_MIN }).lv), m = G.makeMon(lv >= 28 ? 'rock_3b' : 'rock_3a', lv); m.nick = LL('阿钝', 'Stub'); m.atkMul = 0.85; return m; };
  function spar() {
    G.startBattle({ kind: 'trainer', foes: [DUN()], name: WHO, canCatch: false, canRun: true, backdrop: backdrop(), onEnd(res) {
      if (res.ran) return;
      const first = step() === 2;
      solo(res); // battleEnd comes after onEnd
      if (!res.win) say([yan(LL('输了就从缺口走出去，不丢人。', 'If you lose, walk out through the gap. There\'s no shame in it.')), yan(LL('把它养好，再来。阿钝哪儿也不去。', 'Get it well again, then come back. Stub isn\'t going anywhere.'))]);
      else if (!first) say([yan(LL('阿钝趴下了。它乐意，别扶。', 'Stub\'s lying down. It likes it there. Don\'t help it up.'))]);
      else if (step() === 2) say([yan(LL('赢是赢了。可你换了手。', 'You won, yes. But you switched.')), yan(LL('一只，从头打到尾。再来。', 'One Lumen, from start to finish. Again.'))]);
      else say([LL('名帖忽然烫了一下。边缘自己烧了起来，一道弧，不急不慢。', 'The card suddenly grows hot. Its edge catches light by itself: a single arc, in no hurry.'), yan(LL('嗯。没换手，没回头。', 'Mm. No switching, no looking back.')), yan(LL('过来，我跟你说第二条。', 'Come here. I\'ll tell you the second one.'))]);
    } });
  }
  const askSpar = () => G.ui.confirm(LL('让队伍最前面的星灵和阿钝打一场？阿钝的等级会和它一样。', 'Let the Lumen at the front of your team fight Stub? Stub\'s level will match its own.'), spar);
  function talkCamp() {
    const n = step();
    sfx('open');
    if (n === 1) {
      return say([
        yan(LL('你手里那片壳，是它换下来的刃。', 'That bit of shell in your hand is a blade it has shed.')),
        yan(LL('三个环你都看过了，那缺口也看见了吧？那是留给对手的路。想走，随时能走，它不追。', 'You\'ve seen all three rings, so you\'ve seen the gap, haven\'t you? That\'s the way out it leaves for its rival. You can go whenever you like. It won\'t chase you.')),
        yan(LL('它叫蚀轮螳。两条前臂，两弯黑月。合到一起的时候，天会黑一下。', 'It\'s called Coronantis. Two forearms, two black crescents. When they come together, the sky goes dark for a moment.')),
        yan(LL('别的传说见了人就躲，它反过来。它在找打得过它的人，找了很多年。', 'The other legends hide when they see people. This one does the opposite. It has been looking for someone who can beat it, for a great many years.')),
        yan(LL('要它跟你进同一个环，得先做到三条。一只对一只的胆子，不靠外物的手，站到最后的腿。', 'If you want it to step into a ring with you, you have to meet three conditions first. The nerve to fight one on one, hands that need no help, and legs that are still standing at the end.')),
        yan(LL('名帖拿着。做到一条，边上自己会烧出一道弧。别问我为什么，我当年也没问。', 'Take this card. Meet a condition, and an arc will burn itself into the edge. Don\'t ask me why. I never asked either.')),
        yan(LL('第一条：只派一只，从头打到尾，赢下一个等级不比它低的对手。', 'The first: send out one Lumen only, from start to finish, and beat a rival whose level is no lower than its own.')),
        yan(LL('找不到对手就来找我。阿钝闲得慌。', 'If you can\'t find a rival, come to me. Stub is bored stiff.')),
      ], () => { if (!G.itemCount('lg_mantis_card')) G.addItem('lg_mantis_card', 1); setStep(2); G.ui.toast(LL('获得了「焦边名帖」', 'Got the Scorched Card'), 2600); sfx('coin'); });
    }
    if (n === 2) return askSpar();
    if (n === 3) {
      return say([
        yan(LL('给我看看名帖。……嗯，这道弧烧得直，中间没停。', 'Let me see the card. ...Mm. This arc burned straight. It never stopped partway.')),
        yan(LL('第二条。炎心火山口那个环一直没凉，对吧？热的不是石头，是影子。', 'Now the second. The ring at Flameheart Crater has never cooled, has it? It isn\'t the stone that\'s hot. It\'s the shades.')),
        yan(LL('在环里输过的对手，都留了一道影子给它练手。你踩进去，影子就会站起来。三道，一道接一道。', 'Every rival who lost in that ring left a shade behind for it to practice on. Step in, and the shades will stand up. Three of them, one after another.')),
        yan(LL('打赢它们。药、晶片、电池，一样都别碰。那个环闻得出药味。', 'Beat them. Medicine, chips, cells: don\'t touch any of it. That ring can smell medicine.')),
      ], () => setStep(4));
    }
    if (n === 4) return say([yan(LL('影子在炎心火山口的环里。进去之前先把队伍养好，进去之后就别翻包了。', 'The shades are in the ring at Flameheart Crater. Get your team in shape before you step in. Once you\'re inside, leave your bag alone.')), yan(LL('想热热身也行。', 'If you want a warm-up, that\'s fine too.'))], askSpar);
    if (n === 5) return say([yan(LL('「站得久的，才看得见天黑。」……它写给你的？字还是这么难看。', '"Only those who stand long enough see the sky go dark." ...It wrote that for you? Its handwriting is as bad as ever.')), yan(LL(`你们船上那座塔，层和层之间没有歇脚的地方。站到第 ${FLOOR} 层，它就信了。`, `That tower on your ship has nowhere to rest between floors. Make it to floor ${FLOOR}, and it will believe you.`)), yan(LL('我？我当年站到二十层。腿没问题。', 'Me? I made it to the twentieth, back then. There was nothing wrong with my legs.'))], null);
    if (n === 6) return say([yan(LL('一整圈了。', 'A full ring.')), yan(LL('纸心那个黑点指着星渊。……你去吧。我还有点事。', 'That black dot in the center points to the Star Abyss. ...You go on. I have something to see to.')), LL('她把手揣回了袖子里。', 'She tucks her hands back into her sleeves.')]);
    return null;
  }

  // ---------- the shadows in the ring of pyra_3 ----------
  function shadows() {
    const lv = G.clamp(topLv() - 3, 30, 62), c = lv >= 36;
    const mk = (sp, name, d) => { const m = G.makeMon(sp, lv + d); m.nick = LL('焦影·', 'Scorched ') + name; m.atkMul = 0.9; return m; };
    const foes = [mk(c ? 'gale_2c' : 'gale_2b', LL('疾', 'Swift'), 0), mk(c ? 'rock_1c' : 'rock_1b', LL('守', 'Guard'), 0), mk(c ? 'flame_1c' : 'flame_1b', LL('攻', 'Strike'), 1)];
    G.startBattle({ kind: 'trainer', foes, name: LL('焦环里的影子', 'Shades in the Burnt Ring'), canCatch: false, canRun: true, backdrop: backdrop(), onEnd(res) {
      if (res.ran) return say([LL('你从缺口退了出来。影子没有追，慢慢沉回了地面。', 'You step back out through the gap. The shades do not follow. They sink slowly into the ground again.')]);
      if (!res.win) return say([LL('影子沉回了地面。环还热着，缺口也还开着。', 'The shades sink back into the ground. The ring is still hot, and the gap is still open.')]);
      if (log && log.items) return say([LL('最后一道影子没有退。它偏过头，看着你的背包。', 'The last shade does not withdraw. It tilts its head and looks at your bag.'), LL('名帖是凉的。用过道具，这一场不算。', 'The card is cold. You used an item, so this one doesn\'t count.')]);
      setStep(5); sfx('win');
      const high = ((G.S.tower && G.S.tower.best) || 0) >= FLOOR;
      return say([LL('三道影子依次退到缺口边，朝你低了低头，散成了灰。', 'One after another the three shades step back to the gap, bow their heads to you, and fall to ash.'), LL('名帖烫了一下，第二道弧烧了出来，末端多了一行歪歪扭扭的焦字：', 'The card burns hot for a moment. The second arc has formed, and at the end of it is a crooked line of scorched words:'), LL('「站得久的，才看得见天黑。」', '"Only those who stand long enough see the sky go dark."')].concat(high ? [LL('字还没凉，第三道弧接着烧了下去。', 'Before the words have cooled, the third arc burns on after them.'), LL('试炼之塔的高处，你早就站到过了。名帖上，一整圈。', 'You have already stood high up in the Trial Tower. On the card, a full ring.')] : [LL('一座高塔，层与层之间没有歇脚的地方。萤火号的机库里就有一座。', 'A tall tower, with nowhere to rest between floors. There is one in the Firefly\'s Hangar.')]), () => tower());
    } });
  }
  const askShadows = () => G.ui.confirm(LL('踏进焦环？三道焦影会轮番上前。这一场不能使用任何道具，用了就不算。', 'Step into the burnt ring? Three scorched shades will come at you in turn. You can\'t use any items in this battle, or it won\'t count.'), shadows);

  // ---------- 星渊 ----------
  const readShore = () => {
    sfx('open'); st().mark.nebula_1 = 1;
    say([LL('星砂上也有一个焦环，砂粒熔成了一圈黑玻璃。', 'There is a burnt ring on the star sand too. The grains have melted into a circle of black glass.'), LL('环里没有脚印。一个都没有。', 'There are no footprints in the ring. Not one.'), LL('沿着圈，叠着一道又一道的焦痕，深浅都不一样。你数了数，十一道。', 'Scorch marks lie one over another around the circle, some deep, some faint. You count them. Eleven.'), LL('有谁在这里等过，等了十一回。缺口朝着星云回廊。', 'Someone waited here, and waited eleven times. The gap faces the Nebula Gallery.')], () => setStep(7));
  };
  function truth() {
    sfx('open'); st().mark.nebula_2 = 1;
    say([
      LL('回廊中央是同样的环，同样的十一道焦痕。燕迟站在缺口外面，没有进去。', 'In the middle of the gallery is the same ring, with the same eleven scorch marks. Martine stands outside the gap. She has not gone in.'),
      yan(LL('你还是找来了。……我比你早到一刻钟。早了一刻钟，迟了十一年。', 'So you found your way here after all. ...I got here a quarter of an hour before you. A quarter of an hour early, and eleven years late.')),
      yan(LL('那年我谁都赢过，就差它。约好了，天亮，这里。', 'That year I had beaten everyone but this one. We had agreed: at daybreak, right here.')),
      yan(LL('那天早上我的手在抖，抖得握不住胶囊。我没来。然后我跟所有人说，我退役了。', 'That morning my hands were shaking. They shook so hard I couldn\'t hold a capsule. I didn\'t come. Then I told everyone I had retired.')),
      yan(LL('那天港里还有个年轻人，提着灯等船。他说他要去接着守一盏灯。他上了船，我没有。', 'There was a young man in port that day, waiting for a ship with a lamp in his hand. He said he was going to take over the keeping of a lamp. He boarded his ship. I didn\'t board mine.')),
      yan(LL('它等到天黑。第二年同一天，它又来，把环再烧一遍。往后年年都来。', 'It waited until dark. A year later, on the same day, it came back and burned the ring again. And every year after that.')),
      yan(LL('它不是记仇。它是怕我找不到地方。', 'It doesn\'t hold a grudge. It was afraid I wouldn\'t be able to find the place.')),
      LL('回廊忽然暗了一下。两弯黑月，从光里走了出来。', 'The gallery suddenly dims. Two black crescents step out of the light.'),
      yan(LL('……它在看你的名帖。去吧，进环。', '...It\'s looking at your card. Go on. Into the ring.')),
      yan(LL('它肯低头的时候，把胶囊递过去。它要是不肯，就让它走，它还会回来的。这一点，我最清楚。', 'When it\'s willing to lower its head, hold out the capsule. If it isn\'t, let it go. It will come back. I know that better than anyone.')),
    ], () => { setStep(8); sfx('open'); });
  }

  // a duel it lost leaves it hurt: each win lowers the HP it comes back with (to 60 % at the least)
  function duel() {
    const s = st(), lv = G.clamp(topLv(), 56, 66), foe = G.makeMon(SP, lv), won = s.wins || 0;
    foe.hp = Math.max(1, Math.floor(G.statsOf(foe).hp * Math.max(0.6, 1 - 0.15 * won)));
    s.tries = (s.tries || 0) + 1; G.save();
    G.startBattle({ kind: 'wild', foes: [foe], name: LL('蚀轮螳', 'Coronantis'), canCatch: true, canRun: true, backdrop: backdrop(), onEnd(res) {
      const q = st();
      if (res.caught) {
        setStep(9);
        return say([LL('胶囊里，两弯黑月合拢，又安静地分开。', 'Inside the capsule, two black crescents close together, then quietly part.'), yan(LL('它跟你走了。', 'It went with you.')), yan(LL('……好。总算有人赴约了。', '...Good. Someone kept the appointment at last.')), LL('燕迟还站在缺口外面，像是还有话要说。', 'Martine is still standing outside the gap, as if she has something more to say.')]);
      }
      if (res.win) {
        q.wins = (q.wins || 0) + 1; rest(REST_WIN); saved();
        return say([LL('蚀轮螳单膝点地，把双刃收在身后。它看了你一会儿，从缺口退了出去。', 'Coronantis goes down on one knee and folds both blades behind it. It looks at you for a while, then backs out through the gap.'), yan(LL('它认输了，可还没想好跟不跟你走。', 'It admits it lost. It just hasn\'t decided whether to go with you.')), yan(LL('去打赢两场别的，或者等上几分钟。它会带着伤回来。带着伤还来，就是有诚意。', 'Go and win two other battles, or wait a few minutes. It will come back with its wounds. Coming back wounded is how you know it means it.'))]);
      }
      rest(REST_OTHER); saved();
      return say(res.ran ? [LL('你从缺口退了出来。身后，双刃轻轻碰了一下，像是行礼。', 'You step back out through the gap. Behind you the two blades touch lightly, like a salute.')] : [LL('你在医疗舱里醒来。名帖背面多了一行焦字：', 'You wake up in the Medbay. There is a new line of scorched words on the back of the card:'), LL('「未尽。再来。」', '"Not finished. Come again."')]);
    } });
  }
  function askDuel() {
    const s = peek();
    sfx('open');
    say(s.tries ? [LL('蚀轮螳抬起一条前臂，在脚下补了一刀，环又亮了起来。', 'Coronantis raises one forearm and adds a cut at its feet. The ring lights up again.')] : [LL('蚀轮螳往后退了一步，把环里的一半让给你。', 'Coronantis takes a step back and leaves half the ring to you.'), LL('两弯黑月一高一低，停住了。它在等你先动。', 'Two black crescents, one high, one low, go still. It is waiting for you to move first.')], () => G.ui.confirm(LL('走进环里，和蚀轮螳决斗？可以随时从缺口退出。', 'Step into the ring and duel Coronantis? You can leave through the gap at any time.'), duel));
  }
  const restText = () => { const m = Math.ceil(restMs() / 60e3), k = Math.max(1, (peek().need || 0) - wins()); return LL(`砂还是烫的，它刚走不久。再等大约 ${m} 分钟，或者先打赢 ${k} 场别的战斗。`, `The sand is still hot. It hasn't been gone long. Wait about ${m} more min, or win ${k} other ${k === 1 ? 'battle' : 'battles'} first.`); };

  // ---------- the late bout ----------
  function bout() {
    const lv = G.clamp(topLv(), 56, 68);
    const mk = (sp, d, nick) => { const m = G.makeMon(sp, lv + d); if (nick) m.nick = nick; return m; };
    G.startBattle({ kind: 'trainer', foes: [mk('gale_2c', -2), mk('moss_3b', -2), mk('rock_3b', 0, LL('阿钝', 'Stub'))], name: WHO, canCatch: false, canRun: true, backdrop: backdrop(), onEnd(res) {
      if (res.ran) return say([yan(LL('不急。这回我不走。', 'No hurry. This time I\'m not leaving.'))]);
      if (!res.win) return say([yan(LL('再来。我现在有的是时间。', 'Again. I have all the time in the world now.'))]);
      if (step() >= 10) return say([yan(LL('又输了。真好。', 'Lost again. Wonderful.'))]);
      setStep(10);
      return say([yan(LL('哈……', 'Ha...')), yan(LL('你看，没抖。', 'Look at that. They\'re not shaking.')), LL('燕迟走进环里，用鞋尖把缺口那一段砂慢慢抹平，又从名帖上借了点火，把圆烧到了头。', 'Martine walks into the ring and slowly smooths the sand in the gap with the toe of her shoe. Then she borrows a little fire from the card and burns the circle all the way round.'), yan(LL('这个环，不用再等谁了。', 'This ring doesn\'t have to wait for anyone now.')), yan(LL('明年这一天我还来。带着阿钝，和你们打一场普普通通的。', 'I\'ll be back on this day next year. I\'ll bring Stub, and we\'ll have a perfectly ordinary match with you.'))]);
    } });
  }
  function talkCorridor() {
    sfx('open');
    if (step() === 8) return restMs() ? say([yan(LL('它去歇着了。', 'It\'s gone to rest.')), restText()]) : say([yan(LL('它快，也脆。别让它先把两弯月合上。', 'It\'s quick, and it\'s brittle. Don\'t let it close those two crescents first.')), yan(LL('它肯低头的时候，胶囊要稳。手别抖。', 'When it\'s willing to lower its head, hold the capsule steady. Don\'t let your hand shake.'))]);
    if (step() === 9) {
      return say([yan(LL('让我看看它。', 'Let me see it.')), LL('胶囊一亮，蚀轮螳落在环里。它看见燕迟，双刃一低，退了半步，把对面的位置空了出来。', 'The capsule lights up and Coronantis lands in the ring. When it sees Martine it lowers both blades and takes half a step back, leaving the place opposite open for her.'), yan(LL('……还是这副样子。', '...You haven\'t changed a bit.')), yan(LL('欠了十一年的那一场，我想还了。对手换成你们，行不行？', 'I\'ve owed a bout for eleven years, and I\'d like to settle it. With you as my rivals instead. Will you?'))], () => G.ui.confirm(LL('接受燕迟的决斗？她会派出三只星灵。', 'Accept Martine\'s duel? She will send out three Lumens.'), bout));
    }
    return say([yan(LL('环合上了，场子还在。再打一场？', 'The ring is closed now, but the ground is still here. Another round?'))], () => G.ui.confirm(LL('和燕迟再打一场？', 'Fight Martine again?'), bout));
  }

  // ---------- drawing ----------
  const D = Math.PI / 180;
  // a burnt ring: rings = number of old burns, hot 0..1 = how much it glows, closed = without the gap
  function drawRing(c, o, t, hot, rings, closed) {
    const { x, y, r } = o, k = 0.36, half = closed ? 0 : 24, a0 = (o.gap + half) * D, a1 = (o.gap + 360 - half) * D;
    const pulse = 0.75 + 0.25 * Math.sin(t * 2.1);
    const arc = (q) => { c.beginPath(); c.ellipse(x, y, r * q, r * q * k, 0, a0, a1); };
    c.save(); c.lineCap = 'round';
    c.fillStyle = 'rgba(16,10,22,0.30)'; c.beginPath(); c.ellipse(x, y, r, r * k, 0, 0, TAU); c.fill();
    for (let i = 0; i < rings; i++) { arc(0.62 + 0.30 * (i / Math.max(1, rings))); c.strokeStyle = `rgba(18,10,24,${0.35 + 0.3 * ((i * 7) % 3) / 2})`; c.lineWidth = 1.6; c.stroke(); }
    arc(1); c.strokeStyle = '#150d1c'; c.lineWidth = 7; c.stroke();
    // charred ticks outside the rim
    c.lineWidth = 2;
    for (let i = 0; i < 22; i++) {
      const a = a0 + ((a1 - a0) * (i + 0.5)) / 22, l = 1.1 + 0.05 * ((i * 5) % 4);
      c.beginPath(); c.moveTo(x + Math.cos(a) * r * 1.03, y + Math.sin(a) * r * k * 1.03); c.lineTo(x + Math.cos(a + 0.05) * r * l, y + Math.sin(a + 0.05) * r * k * l); c.stroke();
    }
    if (hot > 0) {
      arc(1); c.strokeStyle = '#ff7a24'; c.globalAlpha = hot * pulse; c.lineWidth = 3; c.stroke();
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35 * hot * pulse; c.lineWidth = 11; c.stroke();
      c.globalAlpha = 0.9 * hot * pulse; c.strokeStyle = '#ffd27a'; c.lineWidth = 1.1; c.stroke();
      for (let i = 0; i < 7; i++) { // sparks that rise from the rim
        const q = (t * 0.45 + i * 0.37) % 1, a = a0 + (a1 - a0) * ((i * 0.618) % 1);
        c.globalAlpha = hot * (1 - q); c.fillStyle = '#ffb04a'; c.beginPath(); c.arc(x + Math.cos(a) * r + Math.sin(t * 2 + i) * 3, y + Math.sin(a) * r * k - q * 34, 1.7 * (1 - q * 0.5), 0, TAU); c.fill();
      }
    }
    c.restore();
  }

  // 燕迟: tall and straight, long slate coat, cropped silver hair, a scarf with a burnt hem, hands in her sleeves
  function drawYan(c, x, y, t) {
    const ink = (f, w) => { c.fillStyle = f; c.fill(); c.strokeStyle = INK; c.lineWidth = w || 1.6; c.stroke(); };
    const path = (p) => { c.beginPath(); p.forEach((q, i) => (i ? (q.length === 4 ? c.quadraticCurveTo(...q) : c.lineTo(...q)) : c.moveTo(...q))); };
    const poly = (p, f, w) => { path(p); c.closePath(); ink(f, w); };
    const b = Math.sin(t * 1.6) * 0.6, wv = Math.sin(t * 2.3) * 2.2;
    c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round';
    c.fillStyle = 'rgba(8,10,30,0.26)'; c.beginPath(); c.ellipse(0, 0, 15, 4.5, 0, 0, TAU); c.fill();
    poly([[-6, -14], [-1.4, -14], [-1.6, -1], [-8, -1], [-6, -5]], '#2a2f45', 1.4); poly([[1.4, -14], [6, -14], [6.4, -5], [8.4, -1], [1.8, -1]], '#2a2f45', 1.4);
    c.translate(0, b);
    poly([[6, -45], [15, -42 + wv * 0.4, 21, -33 + wv], [25, -25 + wv, 23, -17 + wv], [18, -20 + wv, 16, -27 + wv * 0.6], [12, -36, 4, -39]], '#d9d2c4', 1.4); // scarf tail
    path([[25, -24 + wv], [25, -19 + wv, 23, -17 + wv], [19.5, -19 + wv, 17.6, -22.5 + wv]]); c.closePath(); c.fillStyle = '#2a1a20'; c.fill(); // burnt hem
    c.strokeStyle = '#ff7a24'; c.lineWidth = 1.3; path([[25, -24 + wv], [17.8, -22.6 + wv]]); c.stroke();
    poly([[-8.5, -43], [8.5, -43], [11, -30, 13, -9], [6, -6.5, 1, -8], [-1, -8], [-6, -6.5, -13, -9], [-11, -30, -8.5, -43]], '#5b6a86', 1.6); // coat
    c.strokeStyle = 'rgba(20,28,60,0.55)'; c.lineWidth = 1.3; path([[0, -40], [0, -9]]); c.stroke();
    c.fillStyle = '#8a1f45'; path([[-8.8, -24.5], [8.8, -24.5], [9.2, -21], [-9.2, -21]]); c.closePath(); c.fill();
    poly([[-9, -41], [-13.5, -37, -12.5, -28], [-8, -23, 1, -26.5], [0, -31], [-6, -30.5, -7, -35]], '#4c5a75', 1.4); // sleeves folded into each other
    poly([[9, -41], [13.5, -37, 12.5, -28], [8, -23, -1, -26.5], [0, -31], [6, -30.5, 7, -35]], '#4c5a75', 1.4);
    poly([[-8, -46], [8, -46], [10, -42, 7, -39], [0, -36.5, -7, -39], [-10, -42, -8, -46]], '#d9d2c4', 1.4); // scarf
    c.beginPath(); c.arc(0, -54, 9.6, 0, TAU); ink('#e8bd9a', 1.6); // head
    poly([[-9.8, -51], [-12, -63, -2, -65.5], [9, -67, 10.6, -57], [10.4, -53, 9.4, -50.5], [8.4, -55, 6.5, -57.5], [0, -56, -4.5, -60], [-6, -56, -8, -55.5]], '#dfe5ee', 1.5); // hair
    const blink = t % 4.2 < 0.13;
    c.strokeStyle = INK; c.lineWidth = 1.5;
    [-3.8, 3.8].forEach((e) => { if (blink) { path([[e - 1.7, -52], [e + 1.7, -52]]); c.stroke(); } else { c.fillStyle = INK; c.beginPath(); c.ellipse(e, -52, 1.25, 1.75, 0, 0, TAU); c.fill(); path([[e - 2.2, -54.2], [e + 2.2, -54.4]]); c.stroke(); } });
    c.lineWidth = 1.2; path([[-1.6, -47.6], [0.4, -47.2, 2, -47.8]]); c.stroke();
    c.strokeStyle = '#b06a4e'; c.lineWidth = 1.1; path([[5.2, -50], [7.6, -46.8]]); c.stroke(); // old scar
    c.restore();
  }

  // the creature waiting in its ring, both sides of it lit from below
  function drawFoe(c, x, y, t) {
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(x, y - 40, 4, x, y - 40, 92); g.addColorStop(0, `rgba(255,140,60,${0.26 + 0.06 * Math.sin(t * 2)})`); g.addColorStop(1, 'rgba(255,120,40,0)');
    c.fillStyle = g; c.fillRect(x - 95, y - 135, 190, 190); c.restore();
    G.drawCreature(c, SP, x, y, 104, { t });
  }

  // ---------- entries in the areas ----------
  const ring = (a, o) => { // the entry sits a little above the centre, so the ring lies under everyone standing in it
    const q = RING[a];
    return { id: 'lg_mantis_ring_' + a, x: q.x, y: q.y - 6, hw: o.click ? q.r : -1, h: 28, /* nothing to read: no click target, or it would swallow clicks on whoever stands in it */ label: o.label, mark: o.mark, markColor: '#ff9a4a', onClick: o.click, draw: (c, t) => drawRing(c, q, t, o.hot || 0, o.rings || 0, o.closed) };
  };
  const person = (x, y, mark, click) => ({ id: 'lg_mantis_yan', x, y, hw: 24, h: 70, label: WHO, mark, onClick: click, draw: (c, t) => drawYan(c, x, y, t) });

  G.worldExt.push((planet, area) => {
    if (!open()) return null;
    const n = step(), out = [], m = peek().mark;
    if (area === 'pyra_1' || area === 'pyra_2' || (area === 'pyra_3' && n !== 4)) {
      out.push(ring(area, { hot: area === 'pyra_3' ? 0.6 : 0, label: m[area] ? null : LL('焦黑的圆', 'Scorched Circle'), mark: m[area] ? null : '?', click: () => readRing(area) }));
    } else if (area === 'pyra_3') out.push(ring(area, { hot: 1, label: LL('发烫的焦环', 'Searing Burnt Ring'), mark: '!', click: askShadows }));
    if (area === 'pyra_1' && n >= 1 && n <= 6) out.push(person(616, 388, n === 1 || n === 3 ? '!' : null, talkCamp));
    if (area === 'nebula_1' && n >= 6) out.push(ring(area, { hot: n === 6 ? 0.45 : 0, rings: 11, label: n === 6 ? LL('焦黑的圆', 'Scorched Circle') : null, mark: n === 6 ? '?' : null, click: n === 6 ? readShore : null }));
    if (area === 'nebula_2' && n >= 7) {
      const away = n === 8 && restMs() > 0, foe = n === 8 && !away, q = RING.nebula_2;
      out.push(ring(area, { hot: n === 7 ? 0.6 : n >= 10 ? 0.35 : away ? 0.5 : 1, rings: 11, closed: n >= 10, label: n === 7 ? LL('烧了十一遍的环', 'Ring Burned Eleven Times') : away ? LL('还烫着的环', 'Still-Hot Ring') : null, mark: n === 7 ? '!' : null, click: n === 7 ? truth : away ? () => say([restText()]) : null }));
      if (foe) out.push({ id: 'lg_mantis_foe', x: q.x, y: q.y + 4, hw: 48, h: 112, label: LL('蚀轮螳', 'Coronantis'), mark: '!', markColor: '#ff9a4a', onClick: askDuel, draw: (c, t) => drawFoe(c, q.x, q.y + 4, t) });
      if (n >= 8 || n === 7) out.push(person(392, 536, n === 9 ? '!' : null, n === 7 ? truth : talkCorridor));
    }
    return out;
  });

  G.legendMantis = { step, restMs }; // read-only view for tests and other modules
})();
