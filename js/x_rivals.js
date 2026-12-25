// 星萤远征 extra: other pilots in the world. Load after scene_world.js and quests.js (quest entries and drawing are guarded,
// so tests can also load it in node for battle simulation). All state lives in G.S.rv_ :
//   { starter, rival: encounters won 0..8, lost: {n:1}, spar: {w, at}, ch: {id: {w: wins, at: stats.wins when last beaten, met}},
//     crew: {s: steps done 0..4, met, pins: {}, paid, at, slow} }
// 1. 季临, surveyor of the 来得及号: seven encounters + one after the last guardian, team built against the player's starter
// 2. 18 optional challengers (挑战者), re-challenge after REMATCH more won battles
// 3. the salvage crew of the 漏勺号: four steps on 澜海 / 霆云 / 穹风, then allies who buy ore
(function () {
  'use strict';
  if (window.G.rivals) return; // never register twice
  const G = window.G, TAU = Math.PI * 2, INK = '#1b1730';
  const REMATCH = 8;       // won battles until a beaten challenger is ready again
  const say = (lines, speaker, onDone) => G.ui.dialog(lines, { speaker, onDone });
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* no audio */ } };
  const flag = (f) => !!(G.S.flags && G.S.flags[f]);
  const wins = () => (G.S.stats && G.S.stats.wins) || 0;

  // ---------- state ----------
  function st() {
    const o = (v) => (v && typeof v === 'object' ? v : {});
    const s = G.S.rv_ = o(G.S.rv_);
    s.rival = s.rival | 0; s.lost = o(s.lost); s.ch = o(s.ch); s.spar = o(s.spar);
    s.crew = o(s.crew); s.crew.s = s.crew.s | 0; s.crew.pins = o(s.crew.pins);
    return s;
  }

  // ---------- teams ----------
  // species of a line at a level: ['gale_2', 40] → gale_2c
  function stageAt(line, lv) { let sp = line + 'a'; while (G.SPECIES[sp].evo && lv >= G.SPECIES[sp].evo.lv) sp = G.SPECIES[sp].evo.to; return sp; }
  // from Lv.34 on pilots have trained their partners the way the player can (学习力 in HP, the better attack and speed)
  function mon(line, lv) {
    lv = G.clamp(Math.round(lv), 2, 100); const m = G.gentle(G.makeMon(stageAt(line, lv), lv));
    if (lv >= 34) { const b = G.SPECIES[m.sp].base, n = Math.min(160, (lv - 30) * 8); m.iv = Math.max(m.iv, 16); m.ev.hp = m.ev[b.atk >= b.spa ? 'atk' : 'spa'] = m.ev.spe = n; m.hp = G.statsOf(m).hp; }
    return m;
  }
  // how strong the player is now: mean level of the three best team members
  function power() { const l = G.S.team.map((m) => m.lv).sort((a, b) => b - a).slice(0, 3); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 5; }

  // the player's first partner is the first creature ever registered in the codex (the intro adds it before anything else)
  function starterEl() {
    const s = st(); if (s.starter) return s.starter;
    const own = G.S.team.concat(G.S.box).find((m) => m.uid === 1), re = /^(moss|tide|flame)_1/;
    const id = own && re.test(own.sp) ? own.sp : Object.keys(G.S.caught || {}).find((k) => re.test(k));
    s.starter = id ? id.split('_')[0] : 'moss';
    return s.starter;
  }

  // ---------- 1. the rival ----------
  const RIVAL = LL('季临', 'Tamsin');
  // the partner that answers each starter: 风 beats 苔, 雷 beats 潮, 岩 beats 焰
  const ACE = { moss: 'gale_2', tide: 'bolt_1', flame: 'rock_1' };
  // area, position, level of the ace, partners [line, level offset] in order of appearance (ACE is last), coins
  const ENC = [
    { planet: 'verda', area: 'verda_2', x: 896, y: 536, lv: 6, mates: [['plain_2', 0]], coins: 200, item: ['potion', 3], place: LL('苔毯林地', 'Mosscarpet Woods') },
    { planet: 'marea', area: 'marea_3', x: 900, y: 354, lv: 16, mates: [['plain_2', -1], ['star_3', -2]], coins: 400, item: ['capsule2', 2], place: LL('深蓝海沟', 'Deepblue Trench') },
    { planet: 'pyra', area: 'pyra_2', x: 64, y: 552, lv: 19, mates: [['plain_2', -1], ['star_3', -1]], coins: 600, item: ['potion2', 2], place: LL('熔岩河谷', 'Lava River Vale') },
    { planet: 'volta', area: 'volta_2', x: 900, y: 464, lv: 27, mates: [['plain_2', -1], ['star_3', -1], ['tide_3', -2]], coins: 900, item: ['battery', 2], place: LL('积云回廊', 'Cumulus Gallery') },
    { planet: 'terron', area: 'terron_3', x: 876, y: 352, lv: 39, mates: [['plain_2', -1], ['star_3', -1], ['tide_3', 0]], coins: 1200, item: ['revive', 2], place: LL('裂层遗迹', 'Splitstone Ruins') },
    { planet: 'aeris', area: 'aeris_2', x: 468, y: 560, lv: 45, mates: [['plain_2', -1], ['star_3', -1], ['tide_3', -1]], coins: 1600, item: ['potion3', 1], place: LL('浮岛长廊', 'Skyisle Walk') },
    { planet: 'nebula', area: 'nebula_1', x: 876, y: 464, lv: 51, mates: [['plain_2', -1], ['star_3', -1], ['tide_3', -1]], coins: 2000, item: ['potion3', 2], place: LL('微光渡口', 'Glimmer Crossing') },
    { planet: 'nebula', area: 'nebula_3', x: 218, y: 405, lv: 54, mates: [['plain_2', -1], ['tide_3', -1], ['star_3', -2], ['moss_3', -1]], coins: 4000, item: ['capsule3', 5], place: LL('诞生之环', 'Ring of Birth') },
  ];
  // pre / win: normal course of the journey.  late / lateWin: the player had already lit 星渊 before meeting her (old saves)
  const TALK = [
    { pre: [LL('别踩那条线。……我刚量完。', 'Don\'t step on that line. …I only just measured it.'), LL('季临，来得及号的测量员。七颗星球还能亮多久，归我量。', 'Tamsin, surveyor of the Time Enough. How long seven planets can stay lit, that\'s my job to measure.'), LL('翠原星，三百七十四天。写进账里的数，我从来没改过。', 'Verda, three hundred seventy-four days. I have never changed a number once it\'s in the ledger.'), LL('你是萤火号新来的驾驶员。你们想把星渊重新点亮，我这边的活，是通知大家收拾行李。', 'You\'re the Firefly\'s new Pilot. Your side wants to light the Star Abyss again. My side tells everyone to pack.'), LL('我们俩总有一个在白忙。打一场，我想知道是谁。', 'One of us is wasting our time. Fight me. I\'d like to know which.')],
      win: [LL('……刚才那一下，林子里的苔亮了。零点三秒，我掐了表。', '…Just now, when that hit landed, the moss in these woods lit up. Zero point three seconds. I timed it.'), LL('翠原星的撤离通知，我先不贴。只缓这一张。', 'Verda\'s evacuation notice. I won\'t post it yet. I\'m holding back this one, and only this one.'), LL('下一站，澜海星的海沟。你要是还没放弃，就来。', 'Next stop, the trench on Marea. If you haven\'t given up by then, come.')],
      late: [LL('别踩那条线。……我刚量完。', 'Don\'t step on that line. …I only just measured it.'), LL('季临，来得及号的测量员。星渊亮起来那天，我正在三个星区外面修船。', 'Tamsin, surveyor of the Time Enough. The day the Star Abyss lit up, I was three sectors away fixing my ship.'), LL('等我赶到，七颗星球的数全变了。我的账从第一页起就是错的。', 'By the time I got here, the numbers for all seven planets had changed. My ledger is wrong from page one.'), LL('错的账得从头对。第一页，翠原星。陪我打一场，我要看看是什么人改了我的数。', 'A wrong ledger gets checked from the top. Page one, Verda. Fight me. I want to see who changed my numbers.')],
      lateWin: [LL('翠原星，原记三百七十四天。改：不限。', 'Verda, recorded at three hundred seventy-four days. Corrected to: no limit.'), LL('……我还是头一回写这两个字。', '…That\'s the first time I\'ve ever written those words.'), LL('下一页，澜海星的海沟。你要是有空，就来。', 'Next page, the trench on Marea. Come if you have the time.')],
      lose: LL('换手慢了半拍，差的就是这半拍。我不走，线还没收完。', 'You switched half a beat late, and half a beat was all it took. I\'m not leaving. I still have line to reel in.') },
    { pre: [LL('灯塔的老人家问我，海沟还能亮几天。我说了实话，二百九十。', 'The old man at the lighthouse asked me how many days the trench has left. I told him the truth. Two hundred ninety.'), LL('他给我倒了杯茶。', 'He poured me a cup of tea.'), LL('我量过一百零三个地方，他是第一个没骂我的。', 'I\'ve measured one hundred and three places. He\'s the first person who didn\'t shout at me.'), LL('……茶喝完了。来吧，这次我多带了一位搭档。', '…Tea\'s finished. Come on, then. I brought an extra partner this time.')],
      win: [LL('二百九十，改成三百零六。', 'Two hundred ninety, corrected to three hundred six.'), LL('别误会，不是让着你。灯塔刚才又亮了一格，我得照实写。', 'Don\'t get the wrong idea, I\'m not going easy on you. The lighthouse just got one notch brighter, and I write down what I see.'), LL('去炽岩星的河谷吧。我想在那儿跟你说件事。', 'Go to the river vale on Ignea. There\'s something I want to tell you there.')],
      late: [LL('我去灯塔对账。老人家说：姑娘，那天晚上海都亮了，你怎么才来。', 'I went to the lighthouse to check my figures. The old man said: young lady, the whole sea lit up that night. What kept you?'), LL('他给我倒了杯茶。凉的。他等了好些天。', 'He poured me a cup of tea. It was cold. He\'d been waiting for days.'), LL('茶喝完了。来吧，这次我多带了一位搭档。', 'Tea\'s finished. Come on, then. I brought an extra partner this time.')],
      lateWin: [LL('澜海星，对上了。', 'Marea checks out.'), LL('去炽岩星的河谷吧。我想在那儿跟你说件事。', 'Go to the river vale on Ignea. There\'s something I want to tell you there.')],
      lose: LL('潮水是会退的，你退得太早。歇好了再来，我还有半壶茶。', 'Tides do go out, but you went out too early. Rest up and come back. I still have half a pot of tea.') },
    { pre: [LL('知道我的船为什么叫来得及号吗？', 'Do you know why my ship is called the Time Enough?'), LL('尾灯站。航线最末尾的一颗小灯塔星，你的星图上没有它。', 'Taillight Station. A little lighthouse planet at the very end of the route. It isn\'t on your star map.'), LL('它暗下去那年，站长说，再等等，会亮的。大家都信了。', 'The year it went dim, the stationmaster said, wait a little longer, it\'ll come back. Everyone believed him.'), LL('我是最后一班船上最小的那个。船开得太晚，有些星灵没来得及上来。', 'I was the youngest one on the last ship out. We left too late. Some of the Lumens never made it aboard.'), LL('所以我从来不说“再等等”。拿稳了，{name}。', 'So I never say "wait a little longer." Hold on tight, {name}.')],
      win: [LL('你打起来不像在等。你在往前走。', 'You don\'t fight like someone waiting. You fight like someone walking forward.'), LL('这两样不一样。……我得想想怎么记。', 'Those aren\'t the same thing. …I\'ll have to think about how to write that down.'), LL('霆云星见。回廊那边风大，抓紧帽子。', 'See you on Volta. It\'s windy up in the gallery, so hold on to your hat.')],
      lose: LL('你在等它先失误。它不会。回去想想，我在河边。', 'You were waiting for it to slip up first. It won\'t. Go and think that over. I\'ll be by the river.') },
    { pre: [LL('我认个错。霆云星，我算的是一百八十天。', 'I owe you a correction. For Volta, I had one hundred eighty days.'), LL('昨晚塔上的雷自己多响了三轮，我的公式里没有这一项。', 'Last night the thunder on the spire rolled three extra times, all on its own. There\'s no term for that in my formula.'), LL('重算了一夜。缺的那一项，好像是你。', 'I spent the whole night recalculating. The missing term seems to be you.'), LL('严谨的做法是，再测一次。', 'The rigorous thing to do is run the test again.')],
      win: [LL('结果重复出现了。真烦人。', 'The result repeated. How annoying.'), LL('一次是巧合，四次得给它起个名字。我先空着，等想好了再填。', 'Once is a coincidence. Four times, it needs a name. I\'ll leave it blank until I think of one.'), LL('下一次，嶙峋星的遗迹。那里有样东西，我看了很久。', 'Next time, the ruins on Terron. There\'s something there I\'ve been looking at for a long while.')],
      late: [LL('我算过，霆云星会先熄。一百八十天。', 'By my figures, Volta would go dark first. One hundred eighty days.'), LL('结果它亮得比谁都响。塔守说，点灯的人是从这条回廊走过去的。', 'Instead it\'s burning louder than any of them. The Towerkeeper says whoever lit the lamp walked right through this gallery.'), LL('我的公式里缺一项，好像是你。严谨的做法是，再测一次。', 'There\'s a term missing from my formula, and it seems to be you. The rigorous thing to do is run the test again.')],
      lose: LL('数据不够。再来一组。', 'Not enough data. One more set.') },
    { pre: [LL('看这面墙。七盏大灯，旁边还有一盏小的。', 'Look at this wall. Seven big lamps, and one small one off to the side.'), LL('是尾灯站。几千年前，就有人把它刻在这里了。', 'That\'s Taillight Station. Thousands of years ago, someone had already carved it here.'), LL('我一直以为，只剩我一个人还记得它。', 'I always thought I was the only one left who remembered it.'), LL('……先打一场吧。不打，我说不下去。', '…Let\'s fight first. I can\'t get the rest out otherwise.')],
      win: [LL('撤离署今早来催单，问我七张通知为什么一张都没贴。', 'The Evacuation Bureau sent a reminder this morning. They want to know why not one of the seven notices is up.'), LL('我回了四个字：数据有误。', 'I wrote back two words: data error.'), LL('这是我第一次写假话。……也可能是第一次写对。', 'It\'s the first time I ever put down a lie. …Or maybe the first time I got it right.')],
      lateWin: [LL('撤离署今早来函，问我那七张没贴出去的通知怎么处理。', 'The Evacuation Bureau wrote this morning. They want to know what to do with the seven notices I never posted.'), LL('我回了四个字：折成纸船。', 'I wrote back three words: fold paper boats.'), LL('他们大概觉得我疯了。随便吧。', 'They probably think I\'ve lost my mind. Let them.')],
      lose: LL('不算。你刚才在看墙，我也是。重新来。', 'Doesn\'t count. You were looking at the wall. So was I. Start over.') },
    { pre: [LL('那七张通知，我全撕了。然后一夜没睡。', 'Those seven notices. I tore them all up. Then I didn\'t sleep all night.'), LL('要是你错了，每一个没走的人，都得记在我账上。你知道那有多沉吗？', 'If you\'re wrong, everyone who stayed goes on my account. Do you know how heavy that is?'), LL('别跟我说会好的。', 'Don\'t tell me it\'ll be fine.'), LL('打给我看。用力一点。', 'Show me. And don\'t hold back.')],
      win: [LL('……够了。', '…That\'s enough.'), LL('这一笔，我们两个人一起记。错了，也一起还。', 'This entry, the two of us sign together. If it\'s wrong, we pay it back together too.'), LL('最后一站是星渊的渡口。我先去，把船停稳。', 'The last stop is the crossing at the Star Abyss. I\'ll go ahead and moor the ship.')],
      late: [LL('我昨晚把旧账翻了一遍。一百零三个地方，有九个是我亲手贴的通知。', 'Last night I went back through the old ledgers. One hundred and three places. On nine of them, I posted the notice with my own hands.'), LL('现在它们都亮着，人却不在了。你知道那有多沉吗？', 'They\'re all lit now, and the people are gone. Do you know how heavy that is?'), LL('别跟我说不怪我。打给我看。用力一点。', 'Don\'t tell me it isn\'t my fault. Show me. And don\'t hold back.')],
      lateWin: [LL('……够了。', '…That\'s enough.'), LL('我会一个一个去把他们叫回来。先记在这儿，你替我作证。', 'I\'ll go and call them home, one place at a time. I\'m writing it down here. You\'re my witness.'), LL('最后一页在星渊的渡口。我先去。', 'The last page is at the crossing by the Star Abyss. I\'ll go on ahead.')],
      lose: LL('站起来。我还没难过完呢，你不能先倒。', 'Get up. I\'m not done being sad yet, so you don\'t get to fall down first.') },
    { pre: [LL('站在这儿，能看见所有的灯。六盏稳的，一盏在抖。', 'From here you can see all the lamps. Six steady. One shaking.'), LL('星渊主宰就在里面。我量不出它，指针一直在跳。', 'The Abyss Sovereign is right inside. I can\'t get a reading on it. The needle won\'t hold still.'), LL('进去之前，跟我打一场。把我当成最坏的情况。', 'Before you go in, fight me. Treat me as the worst case.'), LL('你赢得了最坏的情况，里面不管是什么，都不算意外。', 'If you can beat the worst case, then whatever\'s in there won\'t come as a surprise.')],
      win: [LL('去吧。我在渡口把船热着。', 'Go on. I\'ll keep the ship warm at the crossing.'), LL('这次不是为了撤离。是为了接你回来。', 'Not to evacuate anyone this time. To bring you home.')],
      late: [LL('站在这儿，能看见所有的灯。七盏，都是稳的。', 'From here you can see all the lamps. Seven, and every one of them steady.'), LL('我本来该是最后一班船。结果一个乘客也没有。', 'I was supposed to be the last ship out. And I don\'t have a single passenger.'), LL('真好。……账只剩最后一页了，把它翻过去吧。', 'Good. …There\'s only one page left in the ledger. Let\'s turn it.')],
      lateWin: [LL('七颗星球，全部对上。', 'Seven planets. Every figure checks out.'), LL('去里面等我一下。最后一页，我想在亮的地方写。', 'Wait for me inside. I\'d like to write the last page somewhere bright.')],
      lose: LL('这就是最坏的情况。现在你见过它了，下一次就不怕了。', 'So that\'s the worst case. Now you\'ve met it, and next time you won\'t be afraid of it.') },
    { pre: [LL('亮了。……我看了三遍表。', 'It lit. …I checked my watch three times.'), LL('星渊的光往外走，经过七颗星球，还有一束没停。它往星图外面去了。', 'The light from the Star Abyss is heading outward. It passed all seven planets, and one beam didn\'t stop. It went on past the edge of the map.'), LL('是尾灯站的方向。', 'Toward Taillight Station.'), LL('这本账只剩一页。我不想再拿它记天数了。', 'There\'s one page left in this ledger. I don\'t want to count days on it anymore.'), LL('跟我打一场吧。什么都不量的那种。', 'Fight me. The kind where nobody measures anything.')],
      win: [LL('哈。输得真痛快。', 'Ha. Now that was a proper loss.'), LL('最后一页，我画了张图：回尾灯站的路。走丢的那些星灵，说不定也看见光了。', 'I drew a picture on the last page: the way back to Taillight Station. Those Lumens we left behind, maybe they\'ve seen the light too.'), LL('船名不改。来得及，这回是真的来得及。', 'I\'m keeping the ship\'s name. Time Enough. This time, there really is.'), LL('我会常回来。想打的时候，来这儿找我。', 'I\'ll be back often. When you feel like a fight, find me here.')],
      lose: LL('哎，我还以为今天轮到你请客。再来。', 'Oh, and here I thought it was your turn to buy me dinner. Again.') },
  ];
  const isLate = (n) => n < 7 && flag('boss_nebula');

  function rivalTeam(n, el) { // n = encounter 0..7, 8+ = sparring after the story
    const e = ENC[Math.min(n, 7)], p = power();
    // someone who trained far beyond this planet still meets a worthy match, but training always pays: she follows only part of the way
    let lv = e.lv; if (n >= 8 || isLate(n)) lv = Math.max(lv, p - 3); else if (p > lv + 4) lv = lv + (p - lv - 4) * 0.5;
    const ace = ACE[el || starterEl()];
    return e.mates.map(([l, d]) => mon(l, lv + d)).concat(mon(ace, lv));
  }
  function fight(o) { // {foes, name, onWin, onLose}
    if (!G.teamAlive()) { G.ui.toast(LL('队伍里没有能战斗的星灵，先回飞船修复吧。', 'No Lumen on your team is able to battle. Go back to the ship and mend them first.')); return; }
    const area = o.area;
    G.startBattle({ kind: 'trainer', foes: o.foes, name: o.name, canCatch: false, canRun: false, backdrop: area && area.backdrop,
      onEnd: (res) => { if (res && res.win) o.onWin(); else if (o.onLose) o.onLose(); G.save(); G.hud.refresh(); } });
  }
  function reward(coins, item) {
    G.S.coins += coins; if (item) G.addItem(item[0], item[1]);
    sfx('coin'); G.ui.toast(LL(`获得 ${coins} 星币`, `Got ${coins} Star Coins`) + (item ? LL(`、${G.ITEMS[item[0]].name}×${item[1]}`, `, ${G.ITEMS[item[0]].name} ×${item[1]}`) : ''), 3000);
  }

  function talkRival(area) {
    const s = st(), n = s.rival;
    if (n >= 8) return spar(area);
    const e = ENC[n], T = TALK[n], late = isLate(n);
    const go = () => fight({ foes: rivalTeam(n), name: LL('来得及号 ' + RIVAL, `${RIVAL} of the Time Enough`), area,
      onWin() { s.rival = n + 1; s.spar.at = wins(); reward(e.coins, e.item); say((late && T.lateWin) || T.win, RIVAL); },
      onLose() { s.lost[n] = 1; say([T.lose], RIVAL + LL('（通讯）', ' (Comms)')); } });
    if (s.lost[n]) say([{ s: RIVAL, t: LL('又见面了。', 'So we meet again. ') + [LL('线还在，我也还在。', 'The line\'s still here, and so am I.'), LL('茶给你留着。', 'I saved you some tea.'), LL('河还热着呢。', 'The river\'s still warm.'), LL('第二组数据，开始。', 'Second data set. Begin.'), LL('墙没塌，来吧。', 'The wall\'s still standing. Come on.'), LL('这回别倒。', 'Stay on your feet this time.'), LL('灯还亮着，不急。', 'The lamps are still lit. No hurry.'), LL('这页我还没写呢。', 'I haven\'t written this page yet.')][n] }], RIVAL, go);
    else say((late && T.late) || T.pre, RIVAL, go);
  }
  function spar(area) {
    const s = st(), left = (s.spar.at || 0) + REMATCH - wins();
    if (left > 0) { say([G.pick([LL('尾灯站的灯座还在。我擦了三天，今天它照出我的影子了。', 'The lamp stand at Taillight Station is still there. I polished it for three days, and today I could see my reflection in it.'), LL('灯亮了，街没有了。面包店，码头，我家，都没有了。我先扫一条路出来。', 'The lamp\'s lit, but the streets are gone. The bakery, the dock, my house. All gone. I\'m sweeping one road clear to start with.'), LL('昨天回来了一只星灵。它不认得我，但认得船。', 'A Lumen came back yesterday. It didn\'t know me, but it knew the ship.'), LL('我现在出门不带表。会迟到，但也没人催。', 'I don\'t wear a watch when I go out now. I\'m late for things, but nobody\'s rushing me.')]), LL(`星灵们要歇歇。你再赢 ${left} 场，我们就开打。`, `My Lumens need a rest. Win ${left} more and we'll fight.`)], RIVAL); return; }
    say([LL('今天不量东西，只打架。', 'No measuring today. Just fighting.')], RIVAL, () => fight({ foes: rivalTeam(8), name: LL('来得及号 ' + RIVAL, `${RIVAL} of the Time Enough`), area,
      onWin() { s.spar.w = (s.spar.w || 0) + 1; s.spar.at = wins(); reward(1200, s.spar.w % 3 === 0 ? ['capsule3', 2] : ['potion2', 1]); say([LL('好。下次换我赢。……你看，我也会说没把握的话了。', 'Good. Next time I win. …See? Now I\'m saying things I can\'t be sure of, too.')], RIVAL); },
      onLose() { say([LL('一比……算了，不记了。', 'One to… never mind. I\'m not keeping count.')], RIVAL + LL('（通讯）', ' (Comms)')); } }));
  }

  // ---------- 2. challengers ----------
  // team: [line, level]; item only for the first win; hi / win / lose lines; look: see person()
  const CH = [
    { id: 'jump', planet: 'verda', area: 'verda_1', x: 72, y: 540, name: LL('江跃', 'Skip'), role: LL('助跑爱好者', 'Running-Start Fan'), team: [['plain_1', 4], ['plain_2', 5]], item: ['potion', 2],
      hi: [LL('我不练招式，只练起跑。', 'I don\'t practice moves. I only practice the start.'), LL('跃跃鼠蹬腿，啾哨吹哨，我喊预备。齐了！', 'Boundling kicks off, Whistern whistles, and I call "Ready!" That\'s the whole team!')], win: LL('你都不助跑的吗？……学到了，原地也能赢。', 'You don\'t even take a run-up? …Noted. You can win from a standstill, too.'), lose: LL('起跑线在这儿，随时重来！', 'The starting line\'s right here. Go again whenever you like!'),
      look: { skin: 1, hair: 'spiky', hc: '#7a3b22', top: '#e8b23c', pants: '#3c4a78', trim: '#fff2d0', hat: 'band', hatc: '#e4574a', prop: 'whistle' } },
    { id: 'night', planet: 'verda', area: 'verda_3', x: 900, y: 354, name: LL('蓝瑛', 'Iolanthe'), role: LL('守夜人', 'Night Watch'), team: [['moss_2', 7], ['gale_1', 7], ['plain_2', 7]], item: ['cure', 1],
      hi: [LL('嘘。古树底下，说话要轻。', 'Shh. Keep your voice down under the old trees.'), LL('我值夜班，搭档全是催眠高手。你撑得住不打哈欠吗？', 'I work nights, and every one of my partners is an expert at putting people to sleep. Think you can last without yawning?')], win: LL('天亮了？……哦，是你的星灵太亮了。', 'Is it morning? …Oh. It\'s just your Lumens. They\'re so bright.'), lose: LL('睡一觉吧，梦里再练练。', 'Get some sleep. You can practice in your dreams.'),
      look: { skin: 0, hair: 'bob', hc: '#2c3560', top: '#3a4a86', coat: 1, pants: '#252c50', trim: '#ffd98a', hat: 'none', prop: 'lantern', sleepy: 1 } },
    { id: 'tide', planet: 'marea', area: 'marea_1', x: 148, y: 358, name: LL('简鸥', 'Larissa'), role: LL('潮汐记录员', 'Tide Recorder'), team: [['tide_2', 11], ['tide_1', 11]], item: ['potion', 3],
      hi: [LL('十一点零四分满潮，十一点零九分你走过来。', 'High tide at 11:04. At 11:09, you walked over.'), LL('满潮的五分钟里，我没输过。开始计时。', 'I\'ve never lost in the five minutes of high tide. Starting the clock.')], win: LL('十一点二十，退潮。我也该退了。', '11:20, the tide is going out. I\'d better go with it.'), lose: LL('下一次满潮，六小时十二分以后。不过我可以破例。', 'Next high tide is in six hours and twelve minutes. But I could make an exception.'),
      look: { skin: 1, hair: 'bun', hc: '#50342c', top: '#f0f4f2', pants: '#2f7f92', trim: '#ff9a7a', hat: 'visor', hatc: '#ff9a7a', prop: 'clipboard' } },
    { id: 'diver', planet: 'marea', area: 'marea_3', x: 708, y: 536, name: LL('屠泠', 'Fathom'), role: LL('深潜员', 'Deep Diver'), team: [['tide_3', 16], ['star_2', 16], ['tide_1', 15]], item: ['capsule2', 2],
      hi: [LL('（面罩里咕噜了两声）', '(Two gurgles from inside the diving helmet.)'), LL('……抱歉，忘了开扬声器。我说，海沟底下很安静，你会喜欢的。', '…Sorry, forgot to switch on the speaker. I was saying, it\'s quiet down at the bottom of the trench. You\'d like it.'), LL('下去之前，先让我看看你能憋多久。', 'Before you go down, let me see how long you can hold your breath.')], win: LL('（咕噜，咕噜，咕噜）……这是鼓掌。', '(Gurgle, gurgle, gurgle.) …That was applause.'), lose: LL('上浮要慢。先回去换口气。', 'Come up slowly. Go back and catch your breath first.'),
      look: { skin: 2, hair: 'none', top: '#c9793a', suit: 1, pants: '#8a4a26', trim: '#ffe2a0', hat: 'dive', hatc: '#d9944e', prop: 'hose', wide: 1.15 } },
    { id: 'cook', planet: 'pyra', area: 'pyra_1', x: 348, y: 536, name: LL('焦二姐', 'Sister Char'), role: LL('营地掌勺', 'Camp Cook'), team: [['flame_2', 16], ['plain_1', 16], ['flame_1', 16]], item: ['cure', 2],
      hi: [LL('今天的汤是熔岩温的，今天的对手也是。', 'Today\'s soup is served at lava temperature. So is today\'s opponent.'), LL('灼伤不算事，趁热上才是规矩！', 'A burn is nothing. Serving it hot, that\'s the rule!')], win: LL('火候输给你了。坐，给你盛一碗。', 'You\'ve got better heat control than me. Sit down, I\'ll ladle you a bowl.'), lose: LL('没熟透呢。回锅，再来！', 'Still raw in the middle. Back in the pot, and try again!'),
      look: { skin: 2, hair: 'bun', hc: '#2a1c22', top: '#b8432e', apron: '#f4e4c4', pants: '#4a2c30', trim: '#ffcf6a', hat: 'scarf', hatc: '#f0a040', prop: 'ladle', wide: 1.12 } },
    { id: 'quench', planet: 'pyra', area: 'pyra_2', x: 444, y: 544, name: LL('白戟', 'Quench'), role: LL('淬火匠', 'Tempering Smith'), team: [['flame_2', 18], ['tide_1', 18], ['flame_1', 18]], item: ['potion2', 1],
      hi: [LL('烧红，入水，再烧红。铁是这么硬的，队伍也是。', 'Heat it red, into the water, heat it red again. That\'s how iron gets hard. Teams too.'), LL('一只火，一只水，一只火。你听那声“嗤”。', 'One fire, one water, one fire. Listen for the hiss.')], win: LL('好钢。……我说的是你。', 'Good steel. …I mean you.'), lose: LL('还脆。别急，下一炉。', 'Still brittle. No rush. Next firing.'),
      look: { skin: 1, hair: 'buzz', hc: '#c8c4c0', top: '#4a5a66', apron: '#7a4a30', pants: '#2e3440', trim: '#ff8a4a', hat: 'goggles', hatc: '#ffb35a', prop: 'hammer', wide: 1.18, beard: '#c8c4c0' } },
    { id: 'ash', planet: 'pyra', area: 'pyra_3', x: 900, y: 552, name: LL('墨绡', 'Sepia'), role: LL('灰画师', 'Ash Painter'), team: [['flame_3', 23], ['star_3', 22], ['flame_2', 23]], item: ['capsule2', 2],
      hi: [LL('火山灰是最好的颜料。只是画完要赶在下一次喷发前收笔。', 'Volcanic ash makes the best paint there is. You just have to finish before the next eruption.'), LL('你的队伍颜色很多。让我取几笔。', 'Your team has a lot of colors. Let me borrow a few strokes.')], win: LL('这幅我留着。角落里那团亮的，是你。', 'I\'m keeping this one. That bright patch in the corner is you.'), lose: LL('构图乱了。退远一点再看看。', 'The composition fell apart. Step back and take another look.'),
      look: { skin: 0, hair: 'long', hc: '#d9d2de', top: '#5a4a5c', coat: 1, pants: '#33293a', trim: '#ff7a52', hat: 'none', prop: 'brush' } },
    { id: 'courier', planet: 'volta', area: 'volta_1', x: 744, y: 352, name: LL('陆八站', 'Eight-Stop Lou'), role: LL('跑电单的', 'Express Courier'), team: [['gale_2', 22], ['plain_2', 21], ['bolt_2', 22]], item: ['battery', 1],
      hi: [LL('七颗星球我都送货，外加一站图上没有的，叫尾灯站，所以叫八站。那儿没人签收，我每年还是跑一趟。', 'I deliver to all seven planets, plus one stop that\'s not on the map, Taillight Station. That makes eight, hence the name. Nobody\'s there to sign for anything, but I still make the run every year.'), LL('下一单还有四分钟。够打一场！', 'Four minutes until my next delivery. Plenty of time for a fight!')], win: LL('四分零一秒。……我第一次超时，签收吧。', 'Four minutes and one second. …My first late delivery ever. Sign here.'), lose: LL('准时送达！收件人：你，内容：一场败仗。', 'Delivered on time! Recipient: you. Contents: one defeat.'),
      look: { skin: 1, hair: 'short', hc: '#23283c', top: '#f2c832', pants: '#343a5c', trim: '#2a2f4c', hat: 'cap', hatc: '#f2c832', prop: 'parcel' } },
    { id: 'thunder', planet: 'volta', area: 'volta_2', x: 372, y: 356, name: LL('聂沉', 'Rumbold'), role: LL('听雷人', 'Thunder Listener'), team: [['bolt_3', 28], ['rock_2', 29], ['bolt_1', 28]], item: ['potion2', 1],
      hi: [LL('看见闪电，数到雷响。数了二十年，耳朵不太好了。', 'See the lightning, count until the thunder. Twenty years of that, and my ears aren\'t what they were.'), LL('所以你说什么我都听不见。直接打吧。', 'So I can\'t hear a word you\'re saying. Let\'s just fight.')], win: LL('一、二……好家伙，你比雷先到。', 'One, two… Well, I\'ll be. You got here before the thunder.'), lose: LL('一、二、三。你在第三声倒的。', 'One, two, three. You went down on three.'),
      look: { skin: 2, hair: 'curly', hc: '#8a8fa8', top: '#5a5596', coat: 1, pants: '#302e58', trim: '#ffe27a', hat: 'phones', hatc: '#e8b83c', prop: 'fork' } },
    { id: 'chess', planet: 'volta', area: 'volta_3', x: 420, y: 552, name: LL('封弈', 'Gambit'), role: LL('塔顶棋手', 'Spiretop Chess Player'), team: [['star_1', 29], ['tide_1', 29], ['bolt_2', 29]], item: ['revive', 1],
      hi: [LL('我在这儿下了三年棋，对手是闪电。它每次都落在同一格。', 'Three years I\'ve been playing chess up here against the lightning. It always lands on the same square.'), LL('你不一样，我猜不到你走哪。请。', 'You\'re different. I can\'t guess where you\'ll move. After you.')], win: LL('将军。……咦，是你在将我。', 'Check. …Oh. That\'s you checking me.'), lose: LL('这一步，你会想很久。想通了就回来。', 'You\'ll be thinking about that move for a long time. Come back when you\'ve worked it out.'),
      look: { skin: 0, hair: 'long', hc: '#1f1c2e', top: '#ece8f4', pants: '#1f1c2e', trim: '#8a7ad8', split: '#2a2740', hat: 'none', prop: 'chess', glasses: 1 } },
    { id: 'fist', planet: 'terron', area: 'terron_1', x: 636, y: 552, name: LL('鲍敦', 'Burl'), role: LL('采石工', 'Quarryman'), team: [['rock_1', 32], ['plain_1', 32], ['rock_2', 32]], item: ['potion2', 2],
      hi: [LL('我一锤下去，石头都要想一想。', 'When my hammer comes down, even the rocks stop to think.'), LL('你也可以先想一想。想好了没？', 'You can think first too, if you like. Done yet?')], win: LL('服了。石头也没你硬。', 'I give up. Even the rocks aren\'t as hard as you.'), lose: LL('哈哈！先坐这块石头上歇会儿，它不收钱。', 'Ha ha! Sit down on this rock for a bit. No charge.'),
      look: { skin: 3, hair: 'buzz', hc: '#2c2020', top: '#d08a4a', overall: '#4c5f7c', pants: '#4c5f7c', trim: '#ffe0a0', hat: 'hard', hatc: '#f4c542', prop: 'pick', wide: 1.28 } },
    { id: 'echo', planet: 'terron', area: 'terron_2', x: 874, y: 502, name: LL('莫应', 'Echo'), role: LL('回声收集者', 'Echo Collector'), team: [['star_2', 34], ['gale_1', 33], ['star_2', 35], ['gale_1', 34]], item: ['battery', 1],
      hi: [LL('你好，你好。……这里说什么都要说两遍，两遍。', 'Hello, hello. …You have to say everything twice in here, in here.'), LL('我的搭档也是成对的，成对的。', 'My partners come in pairs too, pairs too.')], win: LL('输了，输了。……这句倒不用回声。', 'I lost, I lost. …That one didn\'t need an echo.'), lose: LL('再来，再来！', 'Again, again!'),
      look: { skin: 1, hair: 'twin', hc: '#8a4a6a', top: '#c4627e', poncho: 1, pants: '#54324a', trim: '#ffd9a0', hat: 'none', prop: 'shell' } },
    { id: 'rubbing', planet: 'terron', area: 'terron_3', x: 396, y: 384, name: LL('纪拓', 'Etch'), role: LL('拓片师', 'Rubbing Maker'), team: [['moss_3', 37], ['flame_3', 38], ['rock_1', 38]], item: ['potion3', 1],
      hi: [LL('墙上刻着古代的三种战士：林中的、火中的、石中的。', 'There are three kinds of ancient warriors carved on this wall: one of the forest, one of the fire, one of the stone.'), LL('我照着样子，找齐了它们的后代。请你帮我验一验。', 'I followed the carvings and found all their descendants. Help me see if I got it right.')], win: LL('和壁画最后一格一样。来访者赢了，大家坐下吃饭。', 'Just like the last panel of the mural. The visitor wins, and everyone sits down to eat.'), lose: LL('壁画第二格：来访者倒下，又站起来。到你了。', 'Second panel of the mural: the visitor falls, and gets up again. Your turn.'),
      look: { skin: 1, hair: 'short', hc: '#5c4436', top: '#a9835a', coat: 1, pants: '#574232', trim: '#e8d6b0', hat: 'wide', hatc: '#8f6c46', prop: 'scroll', glasses: 1 } },
    { id: 'kite', planet: 'aeris', area: 'aeris_1', x: 632, y: 358, name: LL('鸢十四', 'Fourteen'), role: LL('放风筝的人', 'Kite Flyer'), team: [['gale_2', 38], ['plain_2', 38], ['gale_1', 38], ['gale_3', 38]], item: ['potion2', 2],
      hi: [LL('前十三只风筝都断了线。这只叫十四，和我同名。', 'The first thirteen kites all snapped their strings. This one\'s called Fourteen, same as me.'), LL('风往你那边吹。我可要借力了。', 'The wind\'s blowing your way. I\'m going to borrow some of it.')], win: LL('线松了……不要紧，它飞得更高了。', 'The string went slack… That\'s all right. Look, it\'s flying even higher.'), lose: LL('顺风的时候别站着不动呀。', 'Don\'t just stand there when the wind\'s behind you.'),
      look: { skin: 0, hair: 'braid', hc: '#3e6a62', top: '#e9f2ea', pants: '#5aa898', trim: '#ff8f7a', hat: 'none', prop: 'kite' } },
    { id: 'bridge', planet: 'aeris', area: 'aeris_2', x: 780, y: 360, name: LL('梁索', 'Bridger'), role: LL('修桥人', 'Bridge Mender'), team: [['bolt_3', 45], ['rock_3', 45], ['star_3', 45], ['gale_1', 46]], item: ['revive', 1],
      hi: [LL('这条桥是我修的，那条也是。断的那条不是。', 'I mended this bridge. I mended that one too. The broken one\'s not mine.'), LL('绳要两头拉紧才算桥。你拉那头，我拉这头。', 'A rope\'s only a bridge when it\'s pulled tight at both ends. You take that end, I\'ll take this one.')], win: LL('绳子没断，我先松手了。过桥吧。', 'The rope held. I let go first. Go on, cross.'), lose: LL('脚下看稳。桥不会骗人，是你急了。', 'Watch your footing. A bridge never lies to you. You rushed it.'),
      look: { skin: 2, hair: 'short', hc: '#3a2e2a', top: '#6e8ea0', overall: '#a0643c', pants: '#a0643c', trim: '#ffe9b0', hat: 'beanie', hatc: '#c9583f', prop: 'rope', beard: '#3a2e2a' } },
    { id: 'summit', planet: 'aeris', area: 'aeris_3', x: 756, y: 552, name: LL('谢峙', 'Peake'), role: LL('登顶者', 'Summiteer'), team: [['rock_2', 46], ['tide_2', 46], ['flame_1', 46], ['gale_2', 47]], item: ['potion3', 1],
      hi: [LL('我登过六颗星球的最高处。每个山顶上都有人比我先到。', 'I\'ve climbed to the highest point on six planets. On every summit, someone had got there before me.'), LL('这一次，是我先到。', 'This time, I\'m the one who got here first.')], win: LL('原来山顶不是给第一个人的，是给站得住的人。', 'So a summit doesn\'t belong to whoever gets there first. It belongs to whoever can stay standing.'), lose: LL('空气薄，慢慢喘。山不会跑。', 'The air\'s thin. Breathe slowly. The mountain isn\'t going anywhere.'),
      look: { skin: 3, hair: 'spiky', hc: '#e8e2da', top: '#d9543f', coat: 1, pants: '#3a4258', trim: '#fff0d8', hat: 'goggles', hatc: '#9fe4f0', prop: 'axe' } },
    { id: 'granny', planet: 'nebula', area: 'nebula_1', x: 812, y: 554, name: LL('桂沅', 'Granny Cassia'), role: LL('拾星婆婆', 'Star Gatherer'), team: [['star_1', 47], ['moss_1', 47], ['star_2', 47], ['plain_1', 47]], item: ['potion3', 1],
      hi: [LL('掉下来的星星，我捡回家，用热水洗洗，还能亮。', 'When a star falls down, I take it home and wash it in warm water, and it shines again.'), LL('年轻人，你走路带风，差点踩着一颗。罚你陪我打一场。', 'You walk like the wind, young one. You nearly stepped on one. For that, you owe me a fight.')], win: LL('好，好。这颗最亮的，我就不捡了，让它自己走。', 'Good, good. This brightest one I won\'t pick up. I\'ll let it walk on its own.'), lose: LL('膝盖软了吧？我七十六，还没软呢。', 'Knees gone wobbly? I\'m seventy-six, and mine haven\'t yet.'),
      look: { skin: 0, hair: 'bun', hc: '#e9e6f2', top: '#7a5cb4', robe: 1, pants: '#4a3a80', trim: '#ffe29a', hat: 'none', prop: 'basket', small: 0.92, old: 1 } },
    { id: 'page', planet: 'nebula', area: 'nebula_2', x: 896, y: 552, name: LL('零页', 'Page Zero'), role: LL('忘了名字的飞行员', 'Pilot With No Name'), team: [['tide_3', 53], ['moss_3', 53], ['bolt_3', 53], ['star_3', 54]], item: ['capsule3', 2],
      hi: [LL('我的日志第一页是空的。名字、出发地，都没写。', 'The first page of my logbook is blank. No name, no port of departure.'), LL('第二页写着：遇见谁，就和谁打一场，也许会想起来。', 'The second page says: whoever you meet, fight them. It might come back to you.'), LL('所以，请。', 'So. If you please.')], win: LL('想起来一点了。……我以前，好像也常常输得很高兴。', 'Something\'s coming back to me. …I think I used to lose a lot, and enjoy it just as much.'), lose: LL('我记下来了：今天，赢了一个很亮的人。', 'I\'ve written it down: today, beat someone very bright.'),
      look: { skin: 1, hair: 'bob', hc: '#b9c4e8', top: '#dfe4f4', suit: 1, pants: '#8a94c0', trim: '#7fe0ff', hat: 'none', prop: 'book' } },
  ];
  const chState = (id) => st().ch[id] || (st().ch[id] = { w: 0, at: 0 });
  const chLeft = (c) => { const q = st().ch[c.id]; return q && q.w ? Math.max(0, q.at + REMATCH - wins()) : 0; };
  const chOf = (pid) => CH.filter((c) => c.planet === pid);
  const chBeaten = (pid) => chOf(pid).filter((c) => (st().ch[c.id] || {}).w > 0).length;
  function chTeam(c) {
    const w = (st().ch[c.id] || {}).w || 0, top = Math.max(...c.team.map((t) => t[1]));
    // a rematch is three levels up per earlier win (at most 15), and keeps some distance below a player who has moved on
    const up = w ? Math.max(Math.min(15, 3 * w), power() - 4 - top) : 0;
    const t = c.team.map(([l, lv]) => mon(l, lv + up));
    if (w >= 2 && t.length < 4) t.splice(t.length - 1, 0, mon(G.PLANETS[c.planet].el + '_3', top + up - 1));
    return t;
  }
  const chCoins = (c) => { const base = 60 + Math.max(...c.team.map((t) => t[1])) * 22, w = (st().ch[c.id] || {}).w || 0; return w ? Math.round(base * 0.5) : base; };

  function style() {
    if (document.getElementById('rv-style')) return;
    const s = document.createElement('style'); s.id = 'rv-style';
    s.textContent = `.rv-row{display:flex;gap:16px;align-items:center}.rv-av{width:104px;height:120px;border-radius:12px;flex:none;background:linear-gradient(#1b2a58,#0c1433);border:1px solid rgba(255,226,122,.35)}
.rv-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:7px}.rv-q{line-height:1.6}.rv-team{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.rv-ico{position:relative;width:44px;height:44px}.rv-ico.sil canvas{filter:brightness(0) opacity(.7)}.rv-ico.sil:after{content:'?';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:700;color:#bfe9ff}
.rv-ore{display:flex;align-items:center;gap:10px;padding:7px 12px;margin-bottom:6px}.rv-ore span:first-child{flex:1}`;
    document.head.appendChild(s);
  }
  function talkCh(c, area) {
    const q = chState(c.id), left = chLeft(c), el = G.ui.el;
    if (left > 0) { say([c.win, LL(`我的队伍还在休整。你再赢 ${left} 场，我就能再陪你打一次。`, `My team's still resting. Win ${left} more and I can give you another match.`)], c.name); return; }
    const card = () => {
      style();
      const foes = chTeam(c), cv = el('canvas', { class: 'rv-av', width: 208, height: 240 }), x = cv.getContext('2d');
      x.scale(3.1, 3.1); person(x, c.look, 33.5, 69, 1.2);
      const item = !q.w && c.item;
      G.ui.modal({ title: LL(`挑战者 · ${c.name}`, `Challenger · ${c.name}`), body: el('div', { class: 'rv-row' }, [cv, el('div', { class: 'rv-info' }, [
        el('div', { class: 'muted', text: LL(`${c.role}　·　${G.PLANETS[c.planet].name}挑战者 ${chBeaten(c.planet)} / ${chOf(c.planet).length}`, `${c.role} · ${G.PLANETS[c.planet].name} challengers ${chBeaten(c.planet)} / ${chOf(c.planet).length}`) }),
        el('div', { class: 'rv-q', text: LL(`“${c.hi[c.hi.length - 1]}”`, `"${c.hi[c.hi.length - 1]}"`) }),
        el('div', { class: 'rv-team' }, foes.map((m) => { const i = el('div', { class: 'rv-ico' + (G.S.seen[m.sp] ? '' : ' sil') }); try { i.appendChild(G.ui.monIcon(m.sp, 44, G.S.seen[m.sp] ? undefined : { silhouette: true })); } catch (e) { /* icon not ready */ } return i; })),
        el('div', { text: LL(`${foes.length} 只星灵，最高 Lv.${Math.max(...foes.map((m) => m.lv))}${q.w ? `　（已击败 ${q.w} 次，这次更强）` : ''}`, `Lumens: ${foes.length}, up to Lv.${Math.max(...foes.map((m) => m.lv))}${q.w ? ` (beaten ${q.w}×, stronger this time)` : ''}`) }),
        el('div', { class: 'num', text: LL(`获胜奖励：${chCoins(c)} 星币`, `Reward: ${chCoins(c)} Star Coins`) + (item ? LL(`、${G.ITEMS[item[0]].name}×${item[1]}`, `, ${G.ITEMS[item[0]].name} ×${item[1]}`) : '') }),
        el('div', { class: 'muted', text: LL('自愿切磋，不影响主线。输了没有损失，会回到萤火号修复。', 'A friendly match, separate from the main story. Losing costs nothing. You\'ll go back to the Firefly to mend.') }),
      ])]), buttons: [{ label: LL('先不打', 'Not Now'), onClick: (close) => close() }, { label: LL('接受挑战', 'Accept'), primary: true, onClick: (close) => { close(); fight({ foes, name: `${c.role} ${c.name}`, area,
        onWin() { const coins = chCoins(c), first = !q.w; q.w = (q.w || 0) + 1; q.at = wins(); reward(coins, first ? c.item : null);
          const n = chBeaten(c.planet), all = chOf(c.planet).length, L = [c.win];
          if (first) L.push({ s: LL('萤火号通讯', 'Firefly Comms'), t: n === all ? LL(`${G.PLANETS[c.planet].name}的挑战者全部击败！`, `Every challenger on ${G.PLANETS[c.planet].name} defeated!`) : LL(`${G.PLANETS[c.planet].name}挑战者：${n} / ${all}`, `${G.PLANETS[c.planet].name} challengers: ${n} / ${all}`) });
          say(L, c.name); },
        onLose() { say([c.lose], c.name + LL('（通讯）', ' (Comms)')); } }); } }] });
    };
    if (q.met) card(); else { q.met = 1; say(c.hi, c.name, card); }
  }

  // ---------- 3. the salvage crew of the 漏勺号 ----------
  const LUO = LL('骆铆', 'Boss Harrow'), WEN = LL('温吞', 'Lukewarm'), TI = LL('阿嚏', 'Achoo'), N = LL('旁白', 'Narrator');
  const CREW = [
    { planet: 'marea', area: 'marea_2', x: 852, y: 552, team: [['rock_2', 11], ['flame_2', 11], ['bolt_3', 11]], coins: 500, item: ['capsule2', 2], label: LL('拆航标的三个人', 'Three People Dismantling a Buoy') },
    { planet: 'volta', area: 'volta_1', x: 660, y: 560, team: [['flame_2', 23], ['bolt_3', 23], ['rock_2', 23]], coins: 900, item: ['battery', 2], label: LL('避雷护符 · 三百一枚', 'Lightning Charms · 300 Each') },
    { planet: 'volta', area: 'volta_3', x: 756, y: 544, team: [['bolt_2', 28], ['bolt_1', 28], ['bolt_2', 29]], coins: 1200, item: ['revive', 2], label: LL('卡住的漏勺号', 'The Stuck Leaky Ladle') },
    { planet: 'aeris', area: 'aeris_1', x: 326, y: 576, team: [['gale_1', 39], ['gale_2', 39], ['gale_3', 39], ['gale_2', 39]], coins: 2000, item: ['potion3', 2], label: LL('漏勺号的大灯', 'The Leaky Ladle\'s Headlamp') },
  ];
  const PINS = [['volta_1', 420, 560], ['volta_2', 228, 536], ['volta_2', 716, 502]];
  const crewTeam = (i) => CREW[i].team.map(([l, lv]) => mon(l, lv));
  const nPins = () => Object.keys(st().crew.pins).length;
  function crewDone(i) { const c = st().crew; c.s = i + 1; c.met = 0; c.at = wins(); reward(CREW[i].coins, CREW[i].item); }

  function talkCrew(area) {
    const c = st().crew, i = c.s, again = c.met;
    if (i === 0) {
      const go = () => fight({ foes: crewTeam(0), name: LL('漏勺号 回收队', 'Leaky Ladle Salvage Crew'), area,
        onWin() { crewDone(0); say([{ s: LUO, t: LL('停停停！还你，还你！八成新的灯，十成新的拳头。', 'Stop, stop, stop! Take it, take it back! A lamp in good used condition, and fists in mint!') }, { s: WEN, t: LL('记一笔。支出：航标一座，面子一张。', 'Noted. Expenses: one buoy, one reputation.') }, { s: N, t: LL('航标插回沙里。打转的星灵排成一队，跟着光往海沟游去了。', 'The buoy goes back into the sand. The circling Lumens form a line and swim off toward the trench, following the light.') }, { s: TI, t: LL('老大，它们在跟我们挥尾巴……阿嚏！', 'Boss, they\'re waving their tails at us… Achoo!') }, { s: LUO, t: LL('走了走了。霆云星，听说那儿的铜不错。', 'Time to go, time to go. Volta. I hear the copper\'s good there.') }], LUO); },
        onLose() { say([{ s: WEN, t: LL('本次交易不成立。欢迎再来，还是这个价。', 'No deal this time. Do come again. The price stays the same.') }], WEN); } });
      if (again) return say([{ s: LUO, t: LL('还来？这灯沉得很，我们搬了一上午。', 'You again? This lamp\'s heavy. It took us all morning to shift it.') }], LUO, go);
      c.met = 1;
      return say([{ s: WEN, t: LL('潮汐航标一座，八成新，含灯芯。估价一千二……老大，有人。', 'One tidal buoy, good used condition, wick included. Estimated value, twelve hundred… Boss, we\'ve got company.') }, { s: LUO, t: LL('看什么看，没见过搬家的？漏勺号，专收没人要的东西。', 'What are you staring at? Never seen anyone move house? We\'re the Leaky Ladle. We collect things nobody wants.') }, { s: TI, t: LL('可它还亮着……阿嚏！它刚才好像叫了一声。', 'But it\'s still lit… Achoo! I think it made a noise just now.') }, { s: N, t: LL('灯被拔起来以后，浅滩里的星灵开始原地打转，找不到回海沟的路。', 'With the lamp pulled up, the Lumens in the shallows have started to swim in circles. They can\'t find their way back to the trench.') }, { s: LUO, t: LL('……你那是什么眼神。想拿回去？行，凭本事。', '…What\'s that look for? You want it back? Fine. Earn it.') }], LUO, go);
    }
    if (i === 1) {
      const go = () => fight({ foes: crewTeam(1), name: LL('漏勺号 回收队', 'Leaky Ladle Salvage Crew'), area,
        onWin() { crewDone(1); say([{ s: WEN, t: LL('护符下架。本日营业额：负三百。', 'Charms are off the shelf. Today\'s takings: minus three hundred.') }, { s: TI, t: LL('我们没想害人……就差一根导线的钱了，阿嚏！', 'We never meant to hurt anyone… We were just short the price of one wire. Achoo!') }, { s: LUO, t: LL('闭嘴。……销子都在这儿，给港口装回去吧。', 'Quiet, you. …The pins are all here. Go and put them back for the harbor.') }, { s: N, t: LL('避雷针阵重新立稳。漏勺号摇摇晃晃地升空，朝雷鸣塔顶去了。云里正在打雷。', 'The lightning rods stand firm again. The Leaky Ladle wobbles up into the air and heads for Thunder Spire. There\'s thunder in those clouds.') }], WEN); },
        onLose() { say([{ s: WEN, t: LL('证据不足，外加实力不足。慢走。', 'Insufficient evidence, and insufficient muscle. Mind how you go.') }], WEN); } });
      if (nPins() >= 3) return say([{ s: N, t: LL('你把三枚定位销排在摊子上。编号和“护符”背面的，正好连成一串。', 'You line up the three locating pins on the stall. Their numbers run in one unbroken series with the ones on the backs of the "charms."') }, { s: WEN, t: LL('……这一项，不在我的报价单里。', '…This item is not on my price list.') }, { s: LUO, t: LL('收摊！不，等等。先打完再收摊。', 'Close the stall! No, wait. Fight first, then close the stall.') }], LUO, go);
      if (again) return say([{ s: LUO, t: LL(`说了，拿证据来。${nPins() ? `就这 ${nPins()} 枚？凑齐三枚再说。` : '避雷港和积云回廊那么大，你慢慢找。'}`, `Told you, bring me evidence. ${nPins() ? `Only ${nPins()}? Come back when you have all three.` : 'Rodhaven Harbor and Cumulus Gallery are big places. Take your time looking.'}`) }], LUO);
      c.met = 1;
      return say([{ s: WEN, t: LL('避雷护符，三百一枚。戴上它，雷绕着你走。', 'Lightning charms, three hundred each. Wear one, and the lightning goes around you.') }, { s: TI, t: LL('不绕的话可以退一半……阿嚏！', 'If it doesn\'t, you get half back… Achoo!') }, { s: N, t: LL('护符背面刻着编号。这是避雷针阵的定位销，难怪港口的铜塔最近总在晃。', 'There\'s a number stamped on the back of the charm. It\'s a locating pin from the lightning rod array. No wonder the harbor\'s copper towers have been swaying lately.') }, { s: LUO, t: LL('编号？巧合。拿出证据来。另外三枚搬货的时候掉在路上了……我是说，跟我没关系。', 'A number? Coincidence. Bring me evidence. The other three fell off somewhere while we were hauling… I mean, nothing to do with me.') }, { s: N, t: LL('线索：三枚定位销掉在避雷港和积云回廊。找齐了，再回来对质。', 'Clue: three locating pins were dropped around Rodhaven Harbor and Cumulus Gallery. Find them all, then come back and confront the crew.') }], WEN);
    }
    if (i === 2) {
      const go = () => fight({ foes: crewTeam(2), name: LL('受惊的雷灵群', 'Startled Bolt Lumens'), area,
        onWin() { crewDone(2); say([{ s: N, t: LL('雷灵群散开了。舱门弹开，阿嚏抱着一只碗滚了出来。', 'The Bolt Lumens scatter. The hatch springs open, and Achoo rolls out hugging a bowl.') }, { s: TI, t: LL('碗没碎！四只都没碎！……阿嚏！', 'The bowls didn\'t break! All four, not one broken! …Achoo!') }, { s: N, t: LL('机舱的小桌上扣着四只碗。这船上只有三个人。', 'Four bowls sit upside down on the cabin\'s little table. There are only three people on this ship.') }, { s: WEN, t: LL('第四只是慢叔的。我们的舵手。两年前穹风星起大雾，他划小艇出去探路，没回来。', 'The fourth is Uncle Tarry\'s. Our helmsman. Two years ago a heavy fog came down on Aeria. He took the rowboat out to find a way through, and he never came back.') }, { s: LUO, t: LL('航标、定位销、灯芯，凑起来能造一盏大灯。雾里也看得见的那种。', 'Buoy, locating pins, lamp wick. Put them together and you\'ve got one big lamp. The kind you can see even in fog.') }, { s: LUO, t: LL('……我知道该用买的。我们没钱。', '…I know we should have bought it all. We don\'t have any money.') }], LUO, help); },
        onLose() { say([{ s: LUO, t: LL('别硬撑！去修一修再来，阿嚏那边我先跟他说话。', 'Don\'t push yourself! Go and patch up, then come back. I\'ll keep Achoo talking till then.') }], LUO + LL('（通讯）', ' (Comms)')); } });
      if (again) return say([{ s: LUO, t: LL('阿嚏还在里面。你准备好了就说。', 'Achoo\'s still in there. Say the word when you\'re ready.') }], LUO, go);
      c.met = 1;
      return say([{ s: LUO, t: LL('笑吧。笑完了搭把手。', 'Go on, laugh. When you\'re done, lend a hand.') }, { s: N, t: LL('漏勺号斜插在塔边，船尾冒着电火花。一群雷灵被漏电引来，绕着船越转越快。', 'The Leaky Ladle is wedged at an angle against the spire, sparks spitting from its stern. A swarm of Bolt Lumens, drawn by the leaking current, is circling the ship faster and faster.') }, { s: TI, t: LL('（舱门里）我没事！就是门打不开！还有点黑！……阿嚏！', '(From behind the hatch) I\'m fine! The door just won\'t open! And it\'s a bit dark! …Achoo!') }, { s: WEN, t: LL('他怕黑。这一项没有报价，请你帮帮忙。', 'He\'s afraid of the dark. There is no quote for this item. Please help him.') }], LUO, go);
    }
    if (i === 3) {
      const go = () => fight({ foes: crewTeam(3), name: LL('扑灯的风灵群', 'Lamp-Struck Gale Lumens'), area,
        onWin() { crewDone(3); const L = [{ s: N, t: LL('风停了。大灯的光柱伸进云海，一直伸到看不见的地方。', 'The wind drops. The beam of the big lamp reaches out into the sea of clouds, on and on until it\'s out of sight.') }, { s: N, t: LL('很久都没有动静。然后，很远的雾里亮了一下。三短，一长。', 'For a long time, nothing. Then, far off in the fog, a flash. Three short, one long.') }, { s: TI, t: LL('是慢叔！三短一长是……是“饭给我留着”！', 'It\'s Uncle Tarry! Three short and one long, that\'s… that\'s "save me some dinner"!') }, { s: LUO, t: LL('……这个老东西。两年了，就说这个。', '…That old so-and-so. Two years, and that\'s what he has to say.') }, { s: WEN, t: LL('碗，四只。估价：不卖。', 'Bowls, four. Estimated value: not for sale.') }];
          if (c.paid) { G.S.coins += 1200; L.push({ s: WEN, t: LL('另外，你的六百星币，连本带利一千二。漏勺号从今天起不欠账。', 'Also, your six hundred Star Coins. With interest, that\'s twelve hundred. As of today, the Leaky Ladle owes nobody anything.') }); }
          L.push({ s: LUO, t: LL('以后我们只收正经矿石。你拿来的，比商店高两成五。别跟别人说。', 'From now on we only buy honest ore. For yours, we\'ll pay twenty-five percent over the shop. Don\'t tell anyone.') }); say(L, N); },
        onLose() { say([{ s: LUO, t: LL('灯还没灭！我们先撑着，你快去快回！', 'The lamp\'s still burning! We\'ll hold on here. Be quick!') }], LUO + LL('（通讯）', ' (Comms)')); } });
      if (again) return say([{ s: LUO, t: LL('风灵还在绕。再试一次，灯我们扶着！', 'The Gale Lumens are still circling. Give it another go. We\'ll hold the lamp steady!') }], LUO, go);
      c.met = 1;
      return say([{ s: LUO, t: LL('看，大灯！这回每个零件都有来路。', 'Look, the big lamp! And we can account for every last part of it this time.') }, { s: WEN, t: c.paid ? LL('发票十一张，都按你那六百星币开的。', 'Eleven receipts, all paid out of your six hundred Star Coins.') : LL('借条十一张。港务员闪铃签的字，她说灯亮了就当还了。', 'Eleven IOUs. Bell, the Port Officer, signed for them. She says once the lamp\'s lit, we\'re even.') }, { s: TI, t: LL('合闸啦！……阿嚏！', 'Throwing the switch! …Achoo!') }, { s: N, t: LL('灯亮的一瞬间，云海里的风灵全被惊动，朝着光扑了过来。', 'The instant the lamp lights, every Gale Lumen in the sea of clouds is startled awake and comes rushing at the light.') }, { s: LUO, t: LL('别让它们撞灭了！慢叔也许正看着呢！', 'Don\'t let them knock it out! Uncle Tarry might be watching right now!') }], LUO, go);
    }
    if (!c.slow && wins() >= (c.at || 0) + 6) {
      c.slow = 1; reward(800, ['capsule3', 2]);
      return say([{ s: LL('慢叔', 'Uncle Tarry'), t: LL('……你就是，那个，帮忙点灯的？', '…So you\'re, the one, who helped, light the lamp?') }, { s: TI, t: LL('他说话就这样，你等他说完。', 'That\'s just how he talks. Let him finish.') }, { s: LL('慢叔', 'Uncle Tarry'), t: LL('雾里头，我一直，往亮的地方划。划着划着，就到了。', 'In the fog, I just kept, rowing toward, the bright part. Rowed and rowed. And here I am.') }, { s: LUO, t: LL('饭都热了三回了。', 'Dinner\'s been reheated three times.') }, { s: LL('慢叔', 'Uncle Tarry'), t: LL('谢谢你啊。', 'Thank you, you know.') }, { s: WEN, t: LL('四只碗，今天全用上了。', 'Four bowls. All in use today.') }], LL('慢叔', 'Uncle Tarry'));
    }
    return say([c.slow ? G.pick([{ s: LL('慢叔', 'Uncle Tarry'), t: LL('不急。……风，会等人的。', 'No hurry. …The wind, it waits, for people.') }, { s: WEN, t: LL('今日报价：矿石加两成五，聊天免费。', 'Today\'s rates: ore, twenty-five percent over. Chatting, free.') }, { s: LUO, t: LL('现在要搬什么，先问一声。怪了，问过的搬起来还轻些。', 'These days, before we haul anything off, we ask. Funny thing. It feels lighter when you\'ve asked.') }, { s: TI, t: LL('我现在不怕黑了！……开着灯的时候。', 'I\'m not afraid of the dark anymore! …When the light\'s on.') }]) : { s: LUO, t: LL('灯天天亮着。他划得慢，我们等得起。有矿石就拿来。', 'The lamp\'s lit every day. He rows slow, and we can wait. If you\'ve got ore, bring it over.') }], LUO, oreShop);
  }
  function help() {
    const c = st().crew;
    G.ui.modal({ title: LL('帮漏勺号一把', 'Help the Leaky Ladle'), closable: false, compact: true, body: G.ui.el('p', { class: 'ui-confirm-text', text: LL('大灯还差一批零件。你打算怎么帮？', 'The big lamp still needs a batch of parts. How will you help?') }),
      buttons: [{ label: LL('介绍他们去找港务员借', 'Ask the Port Officer'), onClick: (close) => { close(); say([{ s: LUO, t: LL('借？人家肯借给我们？……你去说？那，行。', 'Borrow? Somebody\'d lend things to us? …You\'d put in a word? Well. All right.') }, { s: WEN, t: LL('我来写借条。字我还是认得的。', 'I\'ll write the IOU. I do know my letters.') }, { s: N, t: LL('下一站：穹风星。', 'Next stop: Aeria.') }], LUO); } },
        { label: LL('出 600 星币', 'Pay 600 Coins'), primary: true, disabled: G.S.coins < 600, onClick: (close) => { close(); G.S.coins -= 600; c.paid = 1; G.save(); G.hud.refresh(); say([{ s: WEN, t: LL('六百。……收款人：漏勺号。这是我第一次写“收款人”，手有点抖。', 'Six hundred. …Payee: the Leaky Ladle. I\'ve never written "payee" for us before. My hand\'s a little shaky.') }, { s: LUO, t: LL('我记着。穹风星见，灯亮了你得在场。', 'I won\'t forget it. See you on Aeria. When that lamp goes on, you\'d better be there.') }], WEN); } }] });
  }
  function oreShop() {
    style(); const el = G.ui.el, price = (id) => Math.round(G.ITEMS[id].sell * 1.25);
    const box = el('div', {}); let m = null;
    const sell = (ids) => { let sum = 0; ids.forEach((id) => { const n = G.itemCount(id); sum += n * price(id); if (n) G.addItem(id, -n); }); if (!sum) return; G.S.coins += sum; sfx('coin'); G.ui.toast(LL(`卖出矿石，获得 ${sum} 星币`, `Sold ore for ${sum} Star Coins`)); G.save(); G.hud.refresh(); draw(); };
    function draw() {
      box.innerHTML = ''; const ids = Object.keys(G.S.bag).filter((id) => G.ITEMS[id] && G.ITEMS[id].kind === 'ore' && G.S.bag[id] > 0);
      box.appendChild(el('div', { class: 'muted', style: 'margin-bottom:8px', text: LL('漏勺号收矿，比飞船商店高两成五。', 'The Leaky Ladle buys ore at 25% over the ship\'s shop.') }));
      if (!ids.length) box.appendChild(el('div', { text: LL('背包里没有矿石。捡到了再来。', 'No ore in your bag. Come back when you\'ve picked some up.') }));
      ids.forEach((id) => box.appendChild(el('div', { class: 'card rv-ore' }, [el('span', { text: `${G.ITEMS[id].name} ×${G.S.bag[id]}` }), el('span', { class: 'num', text: LL(`${price(id)} 星币 / 块`, `${price(id)} Star Coins each`) }), el('button', { class: 'btn small', text: LL('全卖', 'Sell All'), onclick: () => sell([id]) })])));
      if (m) m.buttons[1].disabled = !ids.length;
    }
    draw();
    m = G.ui.modal({ title: LL('漏勺号 · 收矿', 'Leaky Ladle · Ore Buyers'), body: box, buttons: [{ label: LL('离开', 'Leave'), onClick: (close) => close() }, { label: LL('全部卖掉', 'Sell Everything'), primary: true, onClick: () => sell(Object.keys(G.S.bag).filter((id) => G.ITEMS[id] && G.ITEMS[id].kind === 'ore')) }] });
    draw();
  }
  function takePin(i) {
    const c = st().crew; c.pins[i] = 1; sfx('ore'); G.fx.text(PINS[i][1], PINS[i][2] - 40, LL(`定位销 ${nPins()} / 3`, `Pins ${nPins()} / 3`), '#ffe27a');
    if (nPins() >= 3) G.ui.toast(LL('三枚定位销找齐了，回避雷港和漏勺号对质！', 'That\'s all three locating pins! Go back to Rodhaven Harbor and confront the Leaky Ladle crew!'), 3200);
    G.save(); if (G.quests.evaluate) G.quests.evaluate();
  }

  // ---------- drawing ----------
  const SKIN = [['#f8dcc4', '#fff2e6', '#dfae90'], ['#efc39c', '#ffe4c8', '#cf9470'], ['#cf9266', '#efbe92', '#a46a44'], ['#94603f', '#c08a62', '#6c402a']];
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mixC = (a, b, k) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
  const li = (h, k) => mixC(h, '#ffffff', k), dk = (h, k) => mixC(h, '#0e0a24', k);
  const lin = (c, x0, y0, x1, y1, a) => { const g = c.createLinearGradient(x0, y0, x1, y1); a.forEach((v, i) => g.addColorStop(i / (a.length - 1), v)); return g; };
  const shade = (c, col, x0, y0, x1, y1) => lin(c, x0, y0, x1, y1, [li(col, 0.22), col, dk(col, 0.32)]);
  const ink = (c, f, w, s) => { c.fillStyle = f; c.fill(); c.lineWidth = w || 1.3; c.strokeStyle = s || INK; c.stroke(); };
  const P = (c, pts, open) => { // [x,y] line, [cx,cy,x,y] curve
    c.beginPath(); pts.forEach((p, i) => (i ? (p.length > 2 ? c.quadraticCurveTo(p[0], p[1], p[2], p[3]) : c.lineTo(p[0], p[1])) : c.moveTo(p[0], p[1]))); if (!open) c.closePath(); };
  const el = (c, x, y, rx, ry, r) => { c.beginPath(); c.ellipse(x, y, rx, ry == null ? rx : ry, r || 0, 0, TAU); };
  const box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const ln = (c, col, w, ...pts) => { P(c, pts, true); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  const rod = (c, col, w, ...pts) => { ln(c, INK, w + 2, ...pts); ln(c, col, w, ...pts); };
  const shadow = (c, x, y, rx, ry) => { c.save(); c.translate(x, y); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(8,10,30,.36)'); g.addColorStop(1, 'rgba(8,10,30,0)'); c.fillStyle = g; el(c, 0, 0, rx); c.fill(); c.restore(); };
  const glow = (c, x, y, r, col, a) => { const v = rgb(col), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${v},${a})`); g.addColorStop(1, `rgba(${v},0)`); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; el(c, x, y, r); c.fill(); c.restore(); };

  // a pilot built from a look description; feet at (x, y), about 62 px tall (same proportions as the residents)
  function person(c, L, x, y, t) {
    const T = t + x * 0.13 + y * 0.07, br = Math.sin(T * 1.9) * 0.55, sw = Math.sin(T * 1.3), S = SKIN[L.skin || 0], wd = L.wide || 1, k = L.small || 1;
    c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round'; shadow(c, 0, 0, 17 * wd, 5); c.scale(k, k);
    // legs, boots
    const longCoat = L.coat || L.robe;
    for (const s of [-1, 1]) { box(c, s * 4.1 * wd - 2.9, -14, 5.8, 12, 2.2); ink(c, shade(c, L.pants, -3, -14, 4, -1), 1.2); P(c, [[s * 4.3 * wd - 3.7, 0], [s * 4.3 * wd - 4, -4.8, s * 4.3 * wd, -5], [s * 4.3 * wd + 4.4, -4.6, s * 4.3 * wd + 4.5, 0]]); ink(c, dk(L.pants, 0.45), 1.2); }
    c.translate(0, br);
    if (L.hair === 'long') { P(c, [[-9.5, -48], [-13, -34, -10, -24], [0, -20, 10, -24], [13, -34, 9.5, -48]]); ink(c, shade(c, dkc(L.hc), -8, -48, 8, -24), 1.2); }
    if (L.prop === 'parcel') { box(c, -14, -40, 15, 21, 2); ink(c, shade(c, '#c08a54', -14, -40, 0, -20), 1.3); ln(c, '#f4e2b8', 1.6, [-7, -40], [-7, -19]); }
    if (L.prop === 'hose') { ln(c, INK, 5, [-8, -36], [-20, -34, -15, -16]); ln(c, '#8fb8c4', 2.8, [-8, -36], [-20, -34, -15, -16]); }
    // body
    const w = 9 * wd, hem = longCoat ? -5 : -13, fl = longCoat ? 12.5 * wd : 9 * wd;
    const body = () => P(c, [[-w + 1, -36], [0, -39, w - 1, -36], [w + 1.6, -24, fl, hem], [0, hem + 3, -fl, hem], [-w - 1.6, -24, -w + 1, -36]]);
    body(); c.fillStyle = shade(c, L.top, -10, -38, 11, -8); c.fill(); c.save(); body(); c.clip();
    if (L.split) { c.fillStyle = L.split; c.fillRect(0, -40, 20, 40); }
    if (L.overall) { c.fillStyle = shade(c, L.overall, -8, -30, 9, -10); c.fillRect(-7 * wd, -30, 14 * wd, 24); c.fillRect(-7 * wd, -38, 3.2, 10); c.fillRect(7 * wd - 3.2, -38, 3.2, 10); c.fillStyle = L.trim; for (const s of [-1, 1]) { el(c, s * 5.4 * wd, -29, 1.2); c.fill(); } }
    if (L.apron) { c.fillStyle = shade(c, L.apron, -7, -32, 8, -8); box(c, -6.6 * wd, -31, 13.2 * wd, 24, 2.5); c.fill(); c.strokeStyle = 'rgba(40,20,20,.45)'; c.lineWidth = 0.9; c.stroke(); box(c, -3.6, -20, 7.2, 4.6, 1.2); c.stroke(); }
    if (L.suit) { ln(c, L.trim, 1.4, [-w - 2, -29], [0, -25, w + 2, -29]); box(c, -4, -27, 8, 6, 1.5); ink(c, dk(L.top, 0.35), 0.9); c.fillStyle = L.trim; el(c, -1.6, -24, 1); c.fill(); c.fillStyle = '#ff7f6a'; el(c, 1.8, -24, 1); c.fill(); }
    if (!L.apron && !L.suit && !L.overall) {
      ln(c, 'rgba(14,10,36,.4)', 1, [0, -36], [0.6, -20, 0, hem + 2]); c.fillStyle = L.trim; if (longCoat) c.fillRect(-20, hem - 1.4, 40, 2); c.fillRect(-20, -19.4, 40, 2.2); box(c, -2, -20.4, 4, 4.2, 1); ink(c, '#f6d884', 0.7);
      P(c, [[-5, -38], [0, -30], [5, -38]]); c.fillStyle = L.trim; c.fill();
    }
    c.restore(); body(); c.lineWidth = 1.4; c.strokeStyle = INK; c.stroke();
    if (L.poncho) { P(c, [[-6, -38], [6, -38], [16, -28, 15, -18 + sw], [0, -13, -15, -18 - sw], [-16, -28, -6, -38]]); ink(c, shade(c, L.top, -14, -38, 14, -16), 1.4); ln(c, L.trim, 1.6, [-14.4, -21 - sw], [0, -16, 14.4, -21 + sw]); }
    // left arm rests, right arm carries the prop
    const slv = L.suit ? L.top : longCoat ? L.top : li(L.top, 0.06), hand = (hx, hy) => { el(c, hx, hy, 2.4); ink(c, S[0], 1.1); };
    if (!L.poncho) rod(c, slv, 4.4, [-w + 0.6, -33], [-w - 4.4, -26, -w - 2.4, -18.6]); hand(-w - 2.2, -17.6);
    const hx = w + 4.6, hy = -23.5; prop(c, L, hx, hy, T, sw);
    if (!L.poncho) rod(c, L.split ? L.split : slv, 4.4, [w - 0.6, -33], [w + 5, -29, hx, hy]); hand(hx, hy);
    // head
    const y0 = -46.5;
    if (L.hair === 'braid' || L.hair === 'twin') for (const s of L.hair === 'twin' ? [-1, 1] : [1]) for (let i = 0; i < 4; i++) { el(c, s * (9.4 + i * 0.7) + sw * i * 0.25, y0 + 4 + i * 5, 3 - i * 0.35, 3.1); ink(c, i === 3 ? L.trim : shade(c, L.hc, -8, y0, 8, y0 + 20), 1); }
    if (L.hat === 'dive') { diver(c, L, y0, S, T); c.restore(); return; }
    for (const s of [-1, 1]) { el(c, s * 9.7, y0 + 1.6, 2, 2.5); ink(c, S[2], 1); }
    el(c, 0, y0, 10, 9.9); const g = c.createRadialGradient(-4, y0 - 4, 0.5, 0, y0, 10.6); g.addColorStop(0, S[1]); g.addColorStop(0.55, S[0]); g.addColorStop(1, S[2]); ink(c, g, 1.4);
    face(c, L, y0, T); hair(c, L, y0, sw); hat(c, L, y0, T); c.restore();
  }
  const dkc = (h) => { const v = rgb(h).map((q) => Math.round(q * 0.78)); return '#' + v.map((q) => q.toString(16).padStart(2, '0')).join(''); };
  function face(c, L, y, T, o) {
    o = o || {}; const blink = (T % 3.7) < 0.13, e = '#271d3c', brow = L.old ? '#cfcbe0' : dk(L.hc || '#3a2a30', 0.25);
    for (const s of [-1, 1]) {
      if (L.old) { c.beginPath(); c.arc(s * 3.8, y + 2.2, 1.9, Math.PI * 1.1, Math.PI * 1.9); c.strokeStyle = e; c.lineWidth = 1.2; c.stroke(); }
      else if (blink) ln(c, e, 1.2, [s * 3.8 - 1.6, y + 1.8], [s * 3.8, y + 2.7, s * 3.8 + 1.6, y + 1.8]);
      else { el(c, s * 3.8, y + 1.5, 1.4, 1.95); c.fillStyle = o.eye || e; c.fill(); c.fillStyle = '#fff'; el(c, s * 3.8 - 0.5, y + 0.7, 0.6); c.fill(); if (L.sleepy || o.cool) { P(c, [[s * 3.8 - 2.3, y - 1], [s * 3.8 + 2.3, y - 1], [s * 3.8 + 2.3, y + 0.7], [s * 3.8 - 2.3, y + 0.7]]); c.fillStyle = SKIN[L.skin || 0][0]; c.fill(); ln(c, e, 1, [s * 3.8 - 2, y + 0.7], [s * 3.8 + 2, y + (o.cool ? 0.4 : 0.9)]); } }
      ln(c, brow, 1.1, [s * 2.2, y - (o.cool ? 2 : 2.6)], [s * 5.6, y - 3]);
      c.fillStyle = 'rgba(255,110,120,.32)'; el(c, s * 6.2, y + 4.3, 1.9, 1); c.fill();
    }
    if (L.beard) { P(c, [[-8.4, y + 1], [-8, y + 11, 0, y + 11.6], [8, y + 11, 8.4, y + 1], [4, y + 4.4, 0, y + 4], [-4, y + 4.4, -8.4, y + 1]]); ink(c, shade(c, L.beard, -8, y, 8, y + 11), 1.1); }
    ln(c, L.beard ? '#5a2a2a' : '#7c3c40', 1.1, [-1.9, y + 5.6], [0.2, y + (o.cool ? 5.9 : 7.1), 2, y + 5.4]);
    if (L.glasses) { c.strokeStyle = '#2c2540'; c.lineWidth = 1.1; for (const s of [-1, 1]) { el(c, s * 3.9, y + 1.5, 3.2, 3); c.fillStyle = 'rgba(190,235,255,.22)'; c.fill(); c.stroke(); } ln(c, '#2c2540', 1, [-0.7, y + 1.2], [0.7, y + 1.2]); }
  }
  function hair(c, L, y, sw) {
    const f = L.hc && shade(c, L.hc, -9, y - 11, 9, y + 2), h = L.hair;
    if (h === 'none' || !f) return;
    if (h === 'buzz') { P(c, [[-10, y - 1.6], [-10.4, y - 11, 0, y - 11], [10.4, y - 11, 10, y - 1.6], [7, y - 6.4, 0, y - 6.6], [-7, y - 6.4, -10, y - 1.6]]); ink(c, f, 1.2); return; }
    if (h === 'curly') { for (const [a, b, r] of [[-9.4, -1, 3.4], [9.4, -1, 3.4], [-8.4, -6.4, 4], [8.4, -6.4, 4], [-3.4, -10, 4.6], [3.8, -10, 4.6]]) { el(c, a, y + b, r); ink(c, f, 1.1); } P(c, [[-8, y - 4], [-6, y - 11, 0, y - 11], [6, y - 11, 8, y - 4], [0, y - 7, -8, y - 4]]); c.fillStyle = f; c.fill(); return; }
    if (h === 'spiky') { P(c, [[-10.4, y + 1], [-14, y - 6], [-9.4, y - 6.6], [-10.6, y - 13], [-4.6, y - 10.4], [-2, y - 17], [2, y - 11], [7.6, y - 15], [7.8, y - 8.6], [13.6, y - 7.6], [10.4, y + 1], [8, y - 3.4], [4.4, y - 1.8], [2, y - 5], [-2.4, y - 2], [-5, y - 5], [-8, y - 2]]); ink(c, f, 1.3); return; }
    if (h === 'bun') { el(c, 0, y - 13, 5.2, 4.8); ink(c, f, 1.2); ln(c, L.trim, 1.8, [-3.6, y - 10], [0, y - 9, 3.6, y - 10]); }
    const low = h === 'bob' ? 7 : 1.4;
    P(c, [[-10.2, y + low], [-13.2, y - 11.4, 0, y - 11.8], [13.2, y - 11.4, 10.2, y + low], ...(h === 'bob' ? [[7.4, y + 6.4], [8.4, y, 6.8, y - 3.4]] : [[8.6, y - 3]]), [2, y - 3.6, -1.4, y - 7], [-4, y - 3, -7.6, y - 2.4], ...(h === 'bob' ? [[-8.4, y + 1, -7.4, y + 6.4]] : [])]);
    ink(c, f, 1.3); c.beginPath(); c.arc(-3, y - 4, 6, 3.7, 4.5); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.2; c.stroke();
  }
  function hat(c, L, y, T) {
    const f = L.hatc && shade(c, L.hatc, -9, y - 14, 9, y - 3);
    switch (L.hat) {
      case 'band': ln(c, INK, 4.4, [-10, y - 4.6], [0, y - 7.4, 10, y - 4.6]); ln(c, L.hatc, 2.6, [-10, y - 4.6], [0, y - 7.4, 10, y - 4.6]); ln(c, L.hatc, 2, [10, y - 4.6], [14, y - 3 + Math.sin(T * 4), 15, y + 2]); break;
      case 'visor': P(c, [[-10.4, y - 4], [0, y - 8, 10.4, y - 4], [15, y - 1.4], [0, y - 4.6, -15, y - 1.4]]); ink(c, f, 1.2); break;
      case 'cap': P(c, [[-10.4, y - 3.6], [-10.6, y - 14, 0, y - 14], [10.6, y - 14, 10.4, y - 3.6]]); ink(c, f, 1.3); P(c, [[-10, y - 4.4], [0, y - 7, 10, y - 4.4], [14, y - 1.6], [2, y - 3.6, -10, y - 4.4]]); ink(c, L.trim, 1.2); el(c, 0, y - 10, 2.2); ink(c, L.trim, 0.9); break;
      case 'scarf': P(c, [[-10.6, y - 2.6], [-11, y - 13.4, 0, y - 13], [11, y - 13.4, 10.6, y - 2.6], [0, y - 7.4, -10.6, y - 2.6]]); ink(c, f, 1.3); c.fillStyle = 'rgba(255,255,255,.7)'; for (const q of [[-5, -9], [0, -10.6], [5, -9]]) { el(c, q[0], y + q[1], 0.9); c.fill(); } P(c, [[10, y - 4], [15, y - 7], [14, y - 1]]); ink(c, f, 1); break;
      case 'goggles': ln(c, INK, 4, [-10, y - 5], [0, y - 8, 10, y - 5]); ln(c, '#5a4438', 2.4, [-10, y - 5], [0, y - 8, 10, y - 5]); for (const s of [-1, 1]) { el(c, s * 4, y - 7, 3.7, 3.3); ink(c, '#c9b48a', 1.1); el(c, s * 4, y - 7, 2.4, 2.1); c.fillStyle = L.hatc; c.fill(); el(c, s * 4 - 0.8, y - 7.8, 0.7); c.fillStyle = '#fff'; c.fill(); } break;
      case 'phones': c.beginPath(); c.arc(0, y - 1, 11.4, Math.PI * 1.04, Math.PI * 1.96); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.strokeStyle = L.hatc; c.lineWidth = 2; c.stroke(); for (const s of [-1, 1]) { box(c, s * 11 - 2.8, y - 3, 5.6, 8.4, 2.4); ink(c, f, 1.2); } break;
      case 'hard': P(c, [[-10.6, y - 3.6], [-10.6, y - 15, 0, y - 15], [10.6, y - 15, 10.6, y - 3.6]]); ink(c, f, 1.3); ln(c, dk(L.hatc, 0.2), 1.4, [-3, y - 14.4], [-3, y - 6]); ln(c, dk(L.hatc, 0.2), 1.4, [3, y - 14.4], [3, y - 6]); P(c, [[-13, y - 3], [0, y - 7, 13, y - 3], [0, y - 4.4, -13, y - 3]]); ink(c, L.hatc, 1.2); el(c, 0, y - 9.4, 2.6); ink(c, '#fffbe0', 1); break;
      case 'wide': P(c, [[-7.8, y - 5], [-7.6, y - 15, 0, y - 14.4], [7.6, y - 15, 7.8, y - 5]]); ink(c, f, 1.3); ln(c, L.trim, 2, [-7.6, y - 7], [0, y - 5.6, 7.6, y - 7]); el(c, 0, y - 4.6, 16, 3.4); ink(c, f, 1.3); break;
      case 'beanie': P(c, [[-10.6, y - 3], [-11, y - 15.6, 0, y - 15.6], [11, y - 15.6, 10.6, y - 3]]); ink(c, f, 1.3); box(c, -11.4, y - 6.6, 22.8, 4.4, 2); ink(c, li(L.hatc, 0.25), 1.2); el(c, 0, y - 16.4, 2.8); ink(c, L.trim, 1); break;
      case 'weld': P(c, [[-9, y - 7], [-10, y - 19, 0, y - 19.4], [10, y - 19, 9, y - 7], [0, y - 10, -9, y - 7]]); ink(c, f, 1.4); box(c, -5.6, y - 16, 11.2, 4.4, 1.2); ink(c, '#1c3a34', 1); ln(c, 'rgba(160,255,220,.7)', 1, [-4, y - 14.6], [0, y - 14.6]); break;
      default:
    }
  }
  function diver(c, L, y, S, T) {
    el(c, 0, y + 9.4, 9.4, 3.4); ink(c, shade(c, L.hatc, -9, y + 6, 9, y + 13), 1.3);
    el(c, 0, y - 0.6, 13, 12.6); ink(c, shade(c, L.hatc, -10, y - 12, 10, y + 10), 1.5);
    el(c, 0, y, 8.8, 8.2); ink(c, '#17324c', 1.4); c.save(); el(c, 0, y, 8.2, 7.6); c.clip(); el(c, 0, y + 1, 7.4, 7.4); c.fillStyle = S[0]; c.fill(); face(c, { hc: '#3a2a2a', skin: L.skin }, y - 0.6, T); c.fillStyle = 'rgba(120,210,240,.25)'; c.fillRect(-10, y - 10, 20, 20); c.restore();
    c.beginPath(); c.arc(0, y, 6.6, 3.6, 4.5); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.5; c.stroke();
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.5; el(c, Math.cos(a) * 10.8, y - 0.4 + Math.sin(a) * 10.4, 1); c.fillStyle = dk(L.hatc, 0.45); c.fill(); }
    for (let i = 0; i < 3; i++) { const q = (T * 0.4 + i / 3) % 1; el(c, 12 + Math.sin(T * 2 + i) * 2, y - 8 - q * 22, 1.2 + q * 1.6); c.strokeStyle = `rgba(200,240,255,${0.8 * (1 - q)})`; c.lineWidth = 1; c.stroke(); }
  }
  function prop(c, L, x, y, T, sw) {
    const wood = '#9a6a42', steel = '#c3ccd8';
    switch (L.prop) {
      case 'whistle': ln(c, L.hatc, 1, [-4, -36], [0, -25, 4, -36]); el(c, 0.4, -28.6, 2.6, 2.2); ink(c, '#ffd65a', 1); break;
      case 'lantern': { c.save(); c.translate(x, y); c.rotate(sw * 0.12); ln(c, INK, 1.4, [0, 0], [0, 5]); box(c, -4, 5, 8, 10, 2.4); ink(c, '#ffe9a0', 1.3); box(c, -4.6, 4, 9.2, 2.6, 1); ink(c, '#6a5a8a', 1); box(c, -4.6, 14, 9.2, 2.4, 1); ink(c, '#6a5a8a', 1); c.restore(); glow(c, x, y + 10, 20 + sw * 2, '#ffd878', 0.5); break; }
      case 'clipboard': box(c, x - 5, y - 9, 11, 14, 1.4); ink(c, '#b98a58', 1.2); c.fillStyle = '#fffaf0'; c.fillRect(x - 3.4, y - 6.4, 7.8, 10); for (let i = 0; i < 3; i++) ln(c, '#4a9ab0', 0.9, [x - 2.4, y - 4 + i * 2.8], [x + 0.6, y - 5.4 + i * 2.8, x + 3.2, y - 4 + i * 2.8]); break;
      case 'ladle': rod(c, steel, 1.8, [x, y + 6], [x + 3, y - 20]); el(c, x + 4, y - 22, 5, 3.6, -0.3); ink(c, steel, 1.2); el(c, x + 4, y - 23, 3.6, 1.8, -0.3); c.fillStyle = '#ff8a3a'; c.fill(); for (let i = 0; i < 2; i++) { const q = (T * 0.5 + i / 2) % 1; ln(c, `rgba(255,240,220,${0.5 * (1 - q)})`, 1.4, [x + 3 + i * 3, y - 27 - q * 9], [x + 6 + i * 3, y - 30 - q * 9, x + 3 + i * 3, y - 34 - q * 9]); } break;
      case 'hammer': rod(c, wood, 2.4, [x, y + 9], [x + 1.4, y - 14]); box(c, x - 6, y - 21, 15, 8, 1.6); ink(c, shade(c, '#7c8796', x - 6, y - 21, x + 9, y - 13), 1.3); c.fillStyle = 'rgba(255,130,60,.8)'; c.fillRect(x + 6.6, y - 20, 1.8, 6); break;
      case 'pick': rod(c, wood, 2.4, [x, y + 12], [x + 2, y - 16]); P(c, [[x - 9, y - 11], [x, y - 22, x + 13, y - 13], [x + 2, y - 17, x - 9, y - 11]]); ink(c, steel, 1.2); break;
      case 'axe': rod(c, '#6b7a92', 2, [x, y + 13], [x + 1, y - 18]); P(c, [[x + 10, y - 14], [x + 4, y - 21, x - 6, y - 18], [x + 2, y - 17, x + 10, y - 14]]); ink(c, steel, 1.1); break;
      case 'brush': rod(c, wood, 1.8, [x - 1, y + 10], [x + 3, y - 14]); P(c, [[x + 1, y - 13], [x + 1, y - 19, x + 5, y - 24], [x + 7, y - 17, x + 5.4, y - 12.4]]); ink(c, '#4a4050', 1); for (let i = 0; i < 4; i++) { const q = (T * 0.35 + i / 4) % 1; c.fillStyle = `rgba(255,150,90,${0.7 * (1 - q)})`; el(c, x + 5 + Math.sin(T + i * 2) * 5, y - 22 - q * 14, 1.1); c.fill(); } break;
      case 'fork': rod(c, '#ffe27a', 1.8, [x, y + 5], [x, y - 8]); ln(c, INK, 3.6, [x - 3.4, y - 22], [x - 3.4, y - 7, x, y - 7], [x + 3.4, y - 7, x + 3.4, y - 22]); ln(c, '#ffe27a', 1.8, [x - 3.4, y - 22], [x - 3.4, y - 7, x, y - 7], [x + 3.4, y - 7, x + 3.4, y - 22]); { const q = (T * 0.9) % 1; c.beginPath(); c.arc(x, y - 18, 7 + q * 8, -0.7, 0.7); c.strokeStyle = `rgba(255,240,160,${0.7 * (1 - q)})`; c.lineWidth = 1.4; c.stroke(); } break;
      case 'chess': { const b = Math.sin(T * 1.7) * 1.6; P(c, [[x - 3.6, y - 5 + b], [x - 2, y - 11 + b], [x - 4, y - 14 + b], [x, y - 20 + b], [x + 4, y - 14 + b], [x + 2, y - 11 + b], [x + 3.6, y - 5 + b]]); ink(c, '#f4f0ff', 1.2); glow(c, x, y - 12 + b, 13, '#a894ff', 0.45); break; }
      case 'shell': P(c, [[x - 3, y + 3], [x - 7, y - 10, x + 3, y - 12], [x + 11, y - 11, x + 9, y - 3], [x + 4, y + 2, x - 3, y + 3]]); ink(c, shade(c, '#ffd3b0', x - 6, y - 12, x + 9, y + 3), 1.2); ln(c, '#c07a62', 1, [x + 7, y - 4], [x + 3, y - 9, x - 1, y - 4], [x + 1, y - 2, x + 3, y - 5]); break;
      case 'scroll': box(c, x - 6, y - 8, 13, 16, 1); ink(c, '#f0e2c0', 1.1); for (const d of [-8, 7]) { box(c, x - 8, y + d - 1.4, 17, 3, 1.4); ink(c, wood, 1); } ln(c, '#6a5444', 1.1, [x - 3, y + 3], [x - 3, y - 4, x + 1, y - 3], [x + 4, y - 1, x + 2, y + 3]); break;
      case 'kite': { const kx = x + 14 + sw * 3, ky = y - 44 + Math.sin(T * 1.6) * 3; ln(c, 'rgba(255,255,255,.85)', 0.9, [x, y], [x + 12, y - 16, kx, ky + 8]); P(c, [[kx, ky - 11], [kx + 8, ky - 1], [kx, ky + 12], [kx - 8, ky - 1]]); ink(c, L.trim, 1.2); P(c, [[kx, ky - 11], [kx + 8, ky - 1], [kx, ky - 1]]); c.fillStyle = '#ffe9a0'; c.fill(); P(c, [[kx, ky + 12], [kx - 8, ky - 1], [kx, ky - 1]]); c.fillStyle = '#7fd0c0'; c.fill(); ln(c, L.trim, 1.6, [kx, ky + 12], [kx + 5 + sw * 2, ky + 17, kx + 1, ky + 22]); break; }
      case 'rope': for (let i = 0; i < 3; i++) { el(c, x, y + 4 + i * 1.6, 5.4, 6.6); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.strokeStyle = '#e4c58a'; c.lineWidth = 1.6; c.stroke(); } break;
      case 'basket': P(c, [[x - 7, y + 3], [x - 5, y + 13, x, y + 13], [x + 6, y + 13, x + 8, y + 3]]); ink(c, '#b88a58', 1.3); c.beginPath(); c.arc(x + 0.5, y + 3, 7, Math.PI, 0); c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke(); c.strokeStyle = '#b88a58'; c.lineWidth = 1.4; c.stroke(); for (const [a, b] of [[-3, 2], [1.6, 0.6], [5, 2.4]]) { P(c, [[x + a, y + b - 3.4], [x + a + 1, y + b - 1], [x + a + 3.4, y + b], [x + a + 1, y + b + 1], [x + a, y + b + 3.4], [x + a - 1, y + b + 1], [x + a - 3.4, y + b], [x + a - 1, y + b - 1]]); c.fillStyle = '#fff2a8'; c.fill(); } glow(c, x + 1, y, 13 + sw, '#ffe58a', 0.5); break;
      case 'book': P(c, [[x - 8, y - 8], [x - 3, y - 11, x, y - 8], [x + 3, y - 11, x + 8, y - 8], [x + 8, y + 3], [x + 3, y, x, y + 3], [x - 3, y, x - 8, y + 3]]); ink(c, '#f8faff', 1.2); ln(c, '#8a94c0', 1, [x, y - 8], [x, y + 3]); ln(c, '#9fb0dc', 0.8, [x + 2, y - 6], [x + 6, y - 6]); ln(c, '#9fb0dc', 0.8, [x + 2, y - 3.6], [x + 5, y - 3.6]); break;
      case 'abacus': box(c, x - 6, y - 10, 13, 15, 1.4); ink(c, '#7a4a34', 1.2); c.fillStyle = '#f1e3c2'; c.fillRect(x - 4.2, y - 8.2, 9.4, 11.4); for (let i = 0; i < 3; i++) { ln(c, '#7a4a34', 0.8, [x - 4.2, y - 6 + i * 3.6], [x + 5.2, y - 6 + i * 3.6]); for (let j = 0; j < 3; j++) { el(c, x - 3 + j * 2.4 + (i === Math.floor(T) % 3 ? 1.6 : 0), y - 6 + i * 3.6, 1.1); c.fillStyle = '#d6553f'; c.fill(); } } break;
      case 'magnet': rod(c, '#8d98a8', 5, [9, -33], [x + 5, y - 6, x + 4, y + 4]); el(c, x + 5, y - 5, 3.4); ink(c, '#e0b050', 1.1); c.beginPath(); c.arc(x + 4, y + 10, 5.4, Math.PI, 0); c.strokeStyle = INK; c.lineWidth = 6.4; c.stroke(); c.strokeStyle = '#d8483c'; c.lineWidth = 4; c.stroke(); for (const s of [-1, 1]) { box(c, x + 4 + s * 5.4 - 2.4, y + 9.6, 4.8, 5, 0.8); ink(c, '#eef2f8', 1.1); } break;
      case 'wrench': rod(c, steel, 2.2, [x, y + 5], [x + 3, y - 11]); c.beginPath(); c.arc(x + 4, y - 14, 3.6, -0.6, 4.2); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.strokeStyle = steel; c.lineWidth = 2; c.stroke(); break;
      case 'oar': rod(c, wood, 2.4, [x, 0], [x + 1, y - 30]); el(c, x + 1, y - 36, 4, 9); ink(c, shade(c, '#c08a54', x - 3, y - 44, x + 5, y - 28), 1.2); break;
      default:
    }
  }

  // 季临: slate coat, saffron half-cape on one shoulder, banded surveying staff with a plumb bob, one braid, a lens on the headband
  function drawRival(c, x, y, t) {
    const T = t, br = Math.sin(T * 1.7) * 0.5, sw = Math.sin(T * 1.4), Y = '#f0a52e', C = '#39415f', H = '#1d3a44', S = SKIN[1];
    c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round';
    // the chalk line she has just measured
    c.save(); c.scale(1, 0.3); c.beginPath(); c.arc(0, 0, 40, 0.15, Math.PI - 0.15); c.strokeStyle = 'rgba(255,240,205,.75)'; c.lineWidth = 2; c.stroke();
    for (let i = 0; i <= 12; i++) { const a = 0.15 + (i / 12) * (Math.PI - 0.3), r = i % 3 ? 45 : 50; c.beginPath(); c.moveTo(Math.cos(a) * 40, Math.sin(a) * 40); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); c.stroke(); } c.restore();
    shadow(c, 0, 0, 19, 5.4); c.scale(1.06, 1.06);
    for (const s of [-1, 1]) { box(c, s * 3.8 - 2.7, -17, 5.4, 15, 2); ink(c, shade(c, '#242942', -3, -16, 4, 0), 1.2); box(c, s * 3.9 - 3.2, -9, 6.4, 8, 1.6); ink(c, shade(c, '#6a4a3c', -4, -9, 5, 0), 1.2); P(c, [[s * 4 - 3.8, 0], [s * 4 - 4, -3.6, s * 4, -3.8], [s * 4 + 4.6, -3.4, s * 4 + 4.8, 0]]); ink(c, '#33242a', 1.2); }
    c.translate(0, br);
    // coat: open below the belt, tails moving
    const coat = () => P(c, [[-8, -39], [0, -42, 8, -39], [10.4, -26, 13 + sw, -7], [8, -5, 3.6, -8], [1.6, -20], [-1.6, -20], [-3.6, -8], [-8, -5, -13 + sw * 0.6, -7], [-10.4, -26, -8, -39]]);
    coat(); ink(c, shade(c, C, -10, -40, 12, -6), 1.4); c.save(); coat(); c.clip(); ln(c, Y, 1.4, [-14, -9.4], [-8, -7.6, -3, -10.4]); ln(c, Y, 1.4, [14, -9.4], [8, -7.6, 3, -10.4]); c.restore();
    P(c, [[-4.4, -41], [0, -31], [4.4, -41]]); ink(c, '#e9e3d6', 1); c.fillStyle = '#6a4a3c'; c.fillRect(-9.6, -24, 19.2, 2.6); box(c, -2.2, -25, 4.4, 4.6, 1); ink(c, '#d9dde8', 0.9);
    // the ledger on her hip
    c.save(); c.translate(-8.6, -21.4); c.rotate(0.12 + sw * 0.03); box(c, -5, 0, 9, 11, 1.2); ink(c, '#8c3a36', 1.2); c.fillStyle = '#f6eed8'; c.fillRect(2.4, 1.4, 1.6, 8.6); ln(c, Y, 1, [-3.4, 3], [1, 3]); c.restore();
    // left arm folded across, right arm on the staff
    rod(c, C, 4.4, [-7, -36], [-13, -30, -9.4, -27], [-4, -26]); el(c, -3, -26, 2.3); ink(c, '#3c2c34', 1.1);
    const sx = 16;
    for (let i = 0; i < 9; i++) { box(c, sx - 1.7, -5 - i * 8 - br, 3.4, 8.2, 0.4); ink(c, i % 2 ? '#f6f2e8' : '#d3503c', 0.9); } P(c, [[sx - 1.7, 3 - br], [sx + 1.7, 3 - br], [sx, 5 - br]]); el(c, sx, -71 - br, 2.6); ink(c, '#d9b25a', 1.1);
    c.save(); c.translate(sx, -66 - br); c.rotate(sw * 0.16); ln(c, INK, 2, [0, 0], [7, 0]); ln(c, '#d9b25a', 1, [0, 0], [7, 0]); c.translate(7, 0); c.rotate(-sw * 0.05); ln(c, 'rgba(255,255,255,.85)', 0.8, [0, 0], [0, 15]); P(c, [[-2.4, 15], [2.4, 15], [1.8, 19], [0, 23], [-1.8, 19]]); ink(c, '#d9b25a', 1); c.restore();
    rod(c, C, 4.4, [7, -36], [13, -34, sx - 0.6, -30]); el(c, sx, -29.6, 2.4); ink(c, '#3c2c34', 1.1);
    // half-cape over the staff-side shoulder
    P(c, [[-3, -41], [4, -43.4, 9.4, -39.4], [16, -31, 13.6 + sw * 1.4, -17], [9, -19.6, 6.4 + sw, -16], [3, -30, -3, -41]]); ink(c, shade(c, Y, -2, -42, 14, -18), 1.4); ln(c, '#fff0c8', 1.1, [12.6 + sw * 1.3, -19.4], [8.8, -21.8, 6 + sw, -18.6]); el(c, -2, -39.6, 2); ink(c, '#d9dde8', 1);
    // head
    const y0 = -50;
    P(c, [[-9, y0 - 2], [-12.4, y0 + 8, -8, y0 + 10], [0, y0 + 6, 8, y0 + 9], [11, y0 + 4, 9, y0 - 2]]); ink(c, H, 1.2);
    for (let i = 0; i < 6; i++) { el(c, -10.4 - i * 0.35 + sw * i * 0.3, y0 + 5 + i * 4.6, 3 - i * 0.26, 2.9); ink(c, i === 5 ? Y : i % 2 ? '#2c5560' : '#24474f', 1); }
    el(c, 9.6, y0 + 1.6, 2, 2.5); ink(c, S[2], 1);
    el(c, 0, y0, 9.8, 9.9); const g = c.createRadialGradient(-4, y0 - 4, 0.5, 0, y0, 10.6); g.addColorStop(0, S[1]); g.addColorStop(0.55, S[0]); g.addColorStop(1, S[2]); ink(c, g, 1.4);
    face(c, { hc: H, skin: 1 }, y0, T, { cool: 1, eye: '#7a4a12' });
    P(c, [[-10.4, y0 + 5], [-14, y0 - 12, 1, y0 - 12.4], [12.6, y0 - 11.6, 10.4, y0 + 1], [8, y0 - 3], [5, y0 - 6, 1, y0 - 7.6], [-1, y0 - 2.4, -6.4, y0 - 1], [-8, y0 + 1, -7.6, y0 + 5]]); ink(c, shade(c, '#2f5f68', -10, y0 - 12, 10, y0 + 3), 1.3);
    c.beginPath(); c.arc(-3, y0 - 4, 6.6, 3.7, 4.5); c.strokeStyle = 'rgba(190,240,240,.5)'; c.lineWidth = 1.2; c.stroke();
    ln(c, INK, 3.4, [-11, y0 - 4.6], [0, y0 - 9.4, 10.6, y0 - 4.6]); ln(c, '#6a4a3c', 1.9, [-11, y0 - 4.6], [0, y0 - 9.4, 10.6, y0 - 4.6]);
    el(c, 5.4, y0 - 7.8, 3.6); ink(c, '#d9b25a', 1.1); el(c, 5.4, y0 - 7.8, 2.3); c.fillStyle = '#9fe9f4'; c.fill(); el(c, 4.6, y0 - 8.6, 0.8); c.fillStyle = '#fff'; c.fill(); if ((T % 4) < 0.5) glow(c, 5.4, y0 - 7.8, 9, '#d8fbff', 0.8 * Math.sin((T % 4) * TAU));
    c.restore();
  }

  const LOOK_LUO = { skin: 2, hair: 'curly', hc: '#6a3a34', top: '#a35432', overall: '#46505e', pants: '#46505e', trim: '#ffcf6a', hat: 'weld', hatc: '#7f8b9c', prop: 'magnet', wide: 1.26 };
  const LOOK_WEN = { skin: 0, hair: 'short', hc: '#4c5548', top: '#76805a', coat: 1, pants: '#3a3f38', trim: '#e8dcae', hat: 'none', prop: 'abacus', glasses: 1, sleepy: 1 };
  const LOOK_TI = { skin: 1, hair: 'spiky', hc: '#d08c3c', top: '#4f86a0', suit: 1, pants: '#36566c', trim: '#ffb35a', hat: 'goggles', hatc: '#9ff0dc', prop: 'wrench', small: 0.78 };
  const LOOK_SLOW = { skin: 1, hair: 'buzz', hc: '#dcd8d0', top: '#5e7690', coat: 1, pants: '#39455a', trim: '#e6d2a0', hat: 'beanie', hatc: '#4a7a80', prop: 'oar', beard: '#dcd8d0', old: 1 };
  function buoy(c, x, y, t, tilt) {
    c.save(); c.translate(x, y); shadow(c, 0, 0, 17, 5); c.rotate(tilt || 0); c.lineJoin = 'round';
    P(c, [[-13, -3], [-12, -12], [12, -12], [13, -3], [0, 2, -13, -3]]); ink(c, shade(c, '#e8674a', -12, -12, 12, 0), 1.4); c.fillStyle = '#fff4dc'; c.fillRect(-12, -9.4, 24, 3);
    ln(c, INK, 3.6, [-7, -12], [-3.4, -34]); ln(c, INK, 3.6, [7, -12], [3.4, -34]); ln(c, '#dfe6ee', 2, [-7, -12], [-3.4, -34]); ln(c, '#dfe6ee', 2, [7, -12], [3.4, -34]); ln(c, '#dfe6ee', 1.6, [-5.6, -22], [5.6, -22]);
    box(c, -5, -46, 10, 12, 3); ink(c, '#bdf4ff', 1.3); P(c, [[-6.6, -46], [0, -53], [6.6, -46]]); ink(c, '#2f6f86', 1.3); c.restore(); glow(c, x + (tilt || 0) * 40, y - 40, 24 + Math.sin(t * 3) * 4, '#9ff0ff', 0.55);
  }
  function stall(c, x, y, t) {
    c.save(); c.translate(x, y); shadow(c, 0, 0, 34, 6); for (const s of [-1, 1]) rod(c, '#8a6242', 2.6, [s * 29, 0], [s * 29, -78]);
    box(c, -32, -20, 64, 19, 2); ink(c, shade(c, '#9a6a48', -30, -20, 30, 0), 1.4); ln(c, 'rgba(40,20,20,.4)', 1, [-32, -10], [32, -10]);
    for (let i = 0; i < 6; i++) { P(c, [[-36 + i * 12, -84], [-24 + i * 12, -84], [-24 + i * 12, -72], [-30 + i * 12, -68 + Math.sin(t * 2 + i), -36 + i * 12, -72]]); ink(c, i % 2 ? '#f6e8c4' : '#6a62b0', 1.2); }
    for (let i = 0; i < 5; i++) { ln(c, INK, 1, [-20 + i * 10, -71], [-20 + i * 10, -64]); pin(c, -20 + i * 10, -55, 0.5, Math.sin(t * 2 + i) * 0.15); } c.restore();
  }
  function pin(c, x, y, k, r) { c.save(); c.translate(x, y); c.rotate(r || 0); c.scale(k, k); P(c, [[-3, -14], [3, -14], [2, 0], [0, 4], [-2, 0]]); ink(c, shade(c, '#e0a23c', -3, -14, 4, 4), 1.3 / k); box(c, -7, -19, 14, 6, 2); ink(c, '#f6cf6a', 1.3 / k); el(c, 0, -16, 1.6); c.fillStyle = '#7a4a14'; c.fill(); c.restore(); }
  function ladleShip(c, x, y, t, r, spark) { // the 漏勺号: a round pot hull full of patches with a long handle-like tail
    c.save(); c.translate(x, y); shadow(c, 0, 0, 50, 8); c.translate(0, -26); c.rotate(r); c.lineJoin = c.lineCap = 'round';
    rod(c, '#7d8898', 7, [24, -4], [44, -12, 58, -26]); el(c, 59, -28, 5.4); ink(c, '#b85a3c', 1.4);
    P(c, [[-34, -10], [-34, 22, 0, 24], [34, 22, 34, -10]]); ink(c, shade(c, '#8f9aab', -30, -10, 30, 24), 1.6); el(c, 0, -10, 34, 7); ink(c, '#66707f', 1.5);
    P(c, [[-16, -12], [-14, -30, 2, -30], [16, -30, 17, -12], [0, -8, -16, -12]]); ink(c, 'rgba(160,230,240,.75)', 1.4); ln(c, 'rgba(255,255,255,.8)', 1.6, [-9, -16], [-8, -25, 0, -26]);
    for (const q of [[-18, 4], [-6, 9], [6, 9], [18, 4], [-12, 15], [0, 18], [12, 15]]) { el(c, q[0], q[1], 2.5); ink(c, '#39424f', 1); } box(c, 14, -5, 13, 9, 1.4); ink(c, '#c98a4a', 1.1); box(c, -30, -4, 9, 8, 1.4); ink(c, '#6aa08c', 1.1); c.restore();
    if (spark) for (let i = 0; i < 4; i++) { const q = Math.floor(t * 9 + i * 3), a = Math.sin(q * 12.9) * 40, b = -20 - Math.abs(Math.sin(q * 7.3)) * 34; if ((q + i) % 3) ln(c, '#fff3a0', 1.8, [x + a, y + b], [x + a + 5, y + b + 6], [x + a - 1, y + b + 8], [x + a + 6, y + b + 16]); }
  }
  function beacon(c, x, y, t, lit) {
    c.save(); c.translate(x, y); shadow(c, 0, 0, 30, 7); c.lineJoin = c.lineCap = 'round';
    if (lit) { c.save(); c.globalCompositeOperation = 'lighter'; const a = -0.5 + Math.sin(t * 0.5) * 0.35, g = c.createLinearGradient(0, -84, Math.sin(a) * -10 + 230 * Math.cos(a), -84 + 230 * Math.sin(a)); g.addColorStop(0, 'rgba(255,238,170,.55)'); g.addColorStop(1, 'rgba(255,238,170,0)'); c.translate(0, -84); c.rotate(a); P(c, [[0, -5], [230, -34], [230, 34], [0, 5]]); c.rotate(-a); c.fillStyle = g; c.fill(); c.restore(); }
    for (const [a, b] of [[-20, -9], [20, 9], [0, 0]]) rod(c, '#8a96a8', 3, [a, 0], [b, -62]); rod(c, '#c08a54', 2.2, [-15, -18], [15, -18]); rod(c, '#6aa08c', 2.2, [-12, -38], [12, -38]);
    pin(c, -6, -26, 0.5, 0.4); pin(c, 7, -46, 0.5, -0.4); box(c, -15, -68, 30, 7, 2); ink(c, '#b85a3c', 1.3); box(c, -11, -96, 22, 28, 6); ink(c, lit ? '#fff4c0' : '#54606e', 1.5); ln(c, 'rgba(60,40,30,.6)', 1.2, [-4, -96], [-4, -68]); ln(c, 'rgba(60,40,30,.6)', 1.2, [4, -96], [4, -68]); P(c, [[-14, -96], [0, -110], [14, -96]]); ink(c, '#46505e', 1.4); c.restore();
    if (lit) glow(c, x, y - 82, 44 + Math.sin(t * 2.6) * 4, '#ffe79a', 0.8);
  }
  function drawCrew(c, i, x, y, t) {
    if (i === 0) { person(c, LOOK_WEN, x - 40, y - 6, t); buoy(c, x + 2, y - 4, t, 0.1 + Math.sin(t * 2) * 0.03); person(c, LOOK_LUO, x + 34, y - 2, t); person(c, LOOK_TI, x - 14, y + 5, t); }
    else if (i === 1) { person(c, LOOK_WEN, x - 6, y - 10, t); stall(c, x - 6, y - 4, t); person(c, LOOK_LUO, x + 46, y, t); person(c, LOOK_TI, x - 46, y + 3, t); }
    else if (i === 2) { ladleShip(c, x + 4, y - 4, t, 0.3, true); person(c, LOOK_LUO, x - 38, y + 6, t); person(c, LOOK_WEN, x + 34, y + 8, t); }
    else { beacon(c, x, y - 8, t, i > 3); person(c, LOOK_WEN, x - 38, y - 2, t); person(c, LOOK_LUO, x + 40, y, t); person(c, LOOK_TI, x - 12, y + 6, t); if (i > 3 && st().crew.slow) person(c, LOOK_SLOW, x + 74, y + 2, t); }
  }

  // ---------- world entries ----------
  G.worldExt = G.worldExt || [];
  G.worldExt.push((pid, aid, area) => {
    const s = st(), out = [];
    CH.forEach((c) => {
      if (c.area !== aid) return;
      const w = (s.ch[c.id] || {}).w, left = chLeft(c);
      out.push({ id: 'rv_ch_' + c.id, x: c.x, y: c.y, hw: 24, h: 74, label: (w ? (left ? '✓ ' : LL('再战 · ', 'Rematch · ')) : LL('挑战 · ', 'Challenge · ')) + c.name, mark: left ? '' : LL('战', 'vs'), markColor: w ? '#7fd8ff' : '#ff9d6a',
        draw: (ctx, t) => person(ctx, c.look, c.x, c.y, t), onClick: () => talkCh(c, area) });
    });
    const n = s.rival, e = ENC[Math.min(n, 7)];
    if (e.area === aid && (n !== 7 || flag('boss_nebula'))) out.push({ id: 'rv_rival', x: e.x, y: e.y, hw: 26, h: 86, label: LL('测量员 ', 'Surveyor ') + RIVAL, mark: n < 8 ? '!' : (s.spar.at || 0) + REMATCH > wins() ? '' : LL('战', 'vs'), markColor: '#f0a52e',
      draw: (ctx, t) => drawRival(ctx, e.x, e.y, t), onClick: () => talkRival(area) });
    const c = s.crew, q = CREW[Math.min(c.s, 3)];
    if (q.area === aid) out.push({ id: 'rv_crew', x: q.x, y: q.y, hw: 58, h: c.s === 0 ? 70 : c.s === 1 ? 94 : c.s === 2 ? 76 : 124, label: c.s > 3 ? LL('漏勺号 · 收矿', 'Leaky Ladle · Ore Buyers') : q.label, mark: c.s > 3 ? (!c.slow && wins() >= (c.at || 0) + 6 ? '!' : '') : c.s === 1 && c.met && nPins() < 3 ? '…' : '!', markColor: '#8fe0c0',
      draw: (ctx, t) => drawCrew(ctx, c.s, q.x, q.y, t), onClick: () => talkCrew(area) });
    if (c.s === 1 && c.met) PINS.forEach((p, i) => { if (p[0] === aid && !c.pins[i]) out.push({ id: 'rv_pin' + i, x: p[1], y: p[2], hw: 18, h: 34, label: '', mark: '', draw: (ctx, t) => { shadow(ctx, p[1], p[2], 11, 3.4); pin(ctx, p[1], p[2] - 3, 1, 0.5); glow(ctx, p[1] - 4, p[2] - 16, 16 + Math.sin(t * 4) * 4, '#ffe08a', 0.6); }, onClick: () => takePin(i) }); });
    return out;
  });

  // ---------- quest log ----------
  if (G.quests && G.quests.add) {
    const add = G.quests.add, prevBoss = (pid) => { const i = G.PLANET_ORDER.indexOf(pid); return i > 0 ? 'm_boss_' + G.PLANET_ORDER[i - 1] : 'm_launch'; };
    const RT = [[LL('量光的人', 'The Light Surveyor'), LL('翠原星的苔毯林地里，有位测量员正在地上画线。去问问她在量什么。', 'In Mosscarpet Woods on Verda, a surveyor is drawing lines on the ground. Go and ask what she\'s measuring.')], [LL('二百九十天', 'Two Hundred Ninety Days'), LL('季临在澜海星的深蓝海沟等你。她说灯塔的光有些变化。', 'Tamsin is waiting for you at Deepblue Trench on Marea. She says something about the lighthouse\'s light has changed.')], [LL('尾灯站', 'Taillight Station'), LL('季临想在炽岩星的熔岩河谷，跟你说说她的船名。', 'Tamsin would like to tell you about her ship\'s name, at Lava River Vale on Ignea.')], [LL('公式里缺的一项', 'The Missing Term'), LL('季临在霆云星的积云回廊重新计算。她需要你再打一场。', 'Tamsin is redoing her calculations in Cumulus Gallery on Volta. She needs you to fight her once more.')],
      [LL('墙上那盏小灯', 'The Little Lamp on the Wall'), LL('嶙峋星的裂层遗迹里，季临站在一面刻着灯的石壁前。', 'In Splitstone Ruins on Terron, Tamsin is standing before a wall carved with lamps.')], [LL('两个人的账', 'A Ledger for Two'), LL('季临在穹风星的浮岛长廊。她看起来一夜没睡。', 'Tamsin is at Skyisle Walk on Aeria. She looks as if she hasn\'t slept all night.')], [LL('最坏的情况', 'The Worst Case'), LL('季临把船停在了星渊的微光渡口。进去之前，她想和你打一场。', 'Tamsin has moored her ship at Glimmer Crossing in the Star Abyss. She wants to fight you before you go in.')], [LL('来得及', 'Time Enough'), LL('星渊亮了。季临在诞生之环等你，手里的账本只剩最后一页。', 'The Star Abyss is lit. Tamsin is waiting for you at the Ring of Birth, with a single page left in her ledger.')]];
    RT.forEach(([title, desc], i) => add({ id: 'rv_r' + (i + 1), title, desc, goal: 1, tag: LL('对手', 'Rival'), value: () => (st().rival > i ? 1 : 0), reward: { coins: 100 + i * 100, items: i === 7 ? { capsule3: 3 } : { potion: 2 + (i >> 1) } },
      req: (i ? ['rv_r' + i] : ['m_firstwin']).concat(i === 7 ? 'm_boss_nebula' : i ? prevBoss(ENC[i].planet) : []) }));
    const CR = [[LL('会响的浅滩', 'The Noisy Shallows'), LL('澜海星的珊瑚浅滩上，三个人正在拆一座航标，附近的星灵都迷路了。去拦住他们。', 'In Coral Shallows on Marea, three people are taking a buoy apart, and all the Lumens nearby have lost their way. Go and stop them.'), 'm_boss_verda'], [LL('避雷护符', 'Lightning Charms'), '', 'm_boss_pyra'], [LL('卡住的漏勺号', 'The Stuck Leaky Ladle'), LL('霆云星的雷鸣塔顶有求救信号。是漏勺号，它卡在塔边了。', 'There\'s a distress signal from Thunder Spire on Volta. It\'s the Leaky Ladle, stuck against the side of the tower.'), null], [LL('给雾里的人点灯', 'A Lamp for Someone in the Fog'), LL('漏勺号在穹风星的云阶码头搭了一座大灯。去看看它能不能亮。', 'The Leaky Ladle\'s crew has put up a big lamp at Cloudstep Dock on Aeria. Go and see if it will light.'), 'm_boss_terron']];
    CR.forEach(([title, desc, boss], i) => { const q = { id: 'rv_c' + (i + 1), title, goal: i === 1 ? 4 : 1, tag: LL('支线', 'Side'), reward: { coins: 300 + i * 300, items: [{ potion: 3 }, { capsule2: 3 }, { potion2: 3 }, { capsule3: 3 }][i] },
      value: () => { const c = st().crew; return i === 1 ? (c.s > 1 ? 4 : c.s === 1 ? Math.min(3, nPins()) : 0) : c.s > i ? 1 : 0; }, req: (i ? ['rv_c' + i] : []).concat(boss || []) };
    Object.defineProperty(q, 'desc', { enumerable: true, get: () => (i !== 1 ? desc : !st().crew.met && st().crew.s < 2 ? LL('霆云星的避雷港有人在卖“避雷护符”，港口的铜塔却越来越晃。去摊子上看看。', 'Someone is selling "lightning charms" at Rodhaven Harbor on Volta, while the harbor\'s copper towers sway more and more. Go and look at the stall.') : nPins() < 3 ? LL(`定位销掉在避雷港和积云回廊的地上，会发光。已找到 ${nPins()} / 3。`, `The locating pins are on the ground somewhere in Rodhaven Harbor and Cumulus Gallery. They glow. Found so far: ${nPins()} / 3.`) : LL('三枚定位销齐了。回避雷港，和漏勺号对质。', 'You have all three locating pins. Go back to Rodhaven Harbor and confront the Leaky Ladle crew.')) });
    add(q); });
    G.PLANET_ORDER.forEach((pid, i) => { const list = chOf(pid), P0 = G.PLANETS[pid], area = (c) => P0.areas.find((a) => a.id === c.area).name;
      const q = { id: 'rv_ch_' + pid, title: P0.name + LL('的挑战者', ' Challengers'), goal: list.length, tag: LL('挑战', 'Challenge'), value: () => chBeaten(pid), reward: { coins: 300 + i * 250, items: i > 4 ? { capsule3: 2 } : { capsule2: 2 } }, req: [prevBoss(pid)] };
      Object.defineProperty(q, 'desc', { enumerable: true, get: () => { const r = list.filter((c) => !(st().ch[c.id] || {}).w); return LL(`和这颗星球上的 ${list.length} 位挑战者切磋（自愿，不影响主线）。`, `Fight friendly matches with the ${list.length} challengers on this planet (optional, separate from the main story).`) + (r.length ? LL('还没赢过：', ' Still to beat: ') + r.map((c) => LL(`${c.name}（${area(c)}）`, `${c.name} (${area(c)})`)).join(LL('、', ', ')) + LL('。', '.') : ''); } });
      add(q); });
  }

  G.rivals = { ENC, CH, CREW, PINS, ACE, REMATCH, state: st, rivalTeam, chTeam, crewTeam, starterEl, chBeaten, chOf, power, person, drawRival, drawCrew, stageAt };
})();
