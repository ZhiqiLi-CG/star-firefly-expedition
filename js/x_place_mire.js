// 腐沼星 side story 「走丢的房子」 and the soup round 「送汤」 (a delivery on foot: walk a little, stand a little, before the soup
// gets cold). Needs js/x_place_kit.js.
//   s 0 meet 蓼婆婆 (mire_1) · 1 three rows of prints (mire_2) · 2 the house (mire_3) · 3 tell her · 4 carry hot soup to the
//     house · 5 it came home, talk to her · 6 finished
(function () {
  'use strict';
  const G = window.G, K = G.placeKit, { d } = K, ID = 'mire', INK = K.INK;
  G.ITEMS.pl_liaosoup = { name: LL('蓼汤', 'Smartweed Soup'), kind: 'cure', desc: LL('蓼婆婆熬的解毒汤，辣得人一激灵。解除一切异常状态。', 'An antidote soup cooked by Granny Smartweed, hot enough to make you jump. Cures every status condition.') };
  const HER = LL('熬汤的 蓼婆婆', 'Soup-Maker Granny Smartweed');
  const POS = { her: [428, 458], far: [884, 374], home: [750, 428] };
  const PRINTS = [[694, 464, LL('八个圆坑，一边四个，是桩脚。', 'Eight round holes, four to a side. Stilt marks.'), LL('坑印绕着这盏菌灯转了一整圈，灯下的泥压得最深。它在这儿蹲过。', 'The prints go all the way around this mushroom lamp, and the mud is pressed deepest right under it. It crouched here.')], [660, 536, LL('又是八个坑，也绕着灯。', 'Eight holes again, and around a lamp again.'), LL('有一扇窗在泥上印了个方方的印子：它把脸贴下来，往灯底下看过。', 'A window has left a neat square in the mud. It put its face down to the ground and looked under the lamp.')], [524, 404, LL('这一圈最乱，来回踩了好几遍。', 'This ring is the messiest. It went back and forth here, over and over.'), LL('泥里掉着一只碗，擦得很干净。是从屋里滚出来的。', 'There\'s a bowl lying in the mud, scrubbed very clean. It must have rolled out of the house.')]];
  const STOPS = [[694, 464, LL('采菌人的木墩', 'Mushroom Picker\'s Stump')], [660, 536, LL('修桥人的木墩', 'Bridge Mender\'s Stump')], [524, 404, LL('守夜人的木墩', 'Night Watchman\'s Stump')]];

  const drawHer = K.person({ skin: '#e6b890', hair: '#c9c4cc', c1: '#8a5a8e', c2: '#55365e', pants: '#5a5040', shoe: '#6b4a34', w: 1.08,
    mid(c) { d.rr(c, -8, -30, 16, 17, 3); d.ink(c, '#e9dcc0', 1.2); },
    hand(c, t) { d.line(c, [12, -14, 17, -44], INK, 3.6); d.line(c, [12, -14, 17, -44], '#b98a56', 1.8); d.ell(c, 18, -46, 4.6, 3.4); d.ink(c, '#c9a070', 1.2); if (t % 3 < 1.5) { c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(18, -51); c.quadraticCurveTo(21, -56, 18, -61); c.stroke(); } },
    hat(c, t, y) { c.beginPath(); c.moveTo(-11, y - 1); c.quadraticCurveTo(-11, y - 13, 0, y - 13); c.quadraticCurveTo(11, y - 13, 11, y - 1); c.quadraticCurveTo(0, y - 8, -11, y - 1); c.closePath(); d.ink(c, '#d8703e', 1.3); d.circ(c, 0, y - 13, 2.4); d.ink(c, '#f2b45a', 1); } });
  // the house: eight stilts for legs, a round lit window, a chimney that leans to the left
  const house = (up, lit) => (c, t) => {
    const lift = up ? 22 + Math.sin(t * 1.5) * 1.5 : 9 + Math.sin(t * 1.1) * 0.7; d.shade(c, 38);
    for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1, k = i % 4, x = s * (7 + k * 8), step = up ? Math.sin(t * 4 + i * 1.7) * 2 : 0; d.limb(c, [x * 0.8, -lift - 2, x * 1.16, -lift * 0.5 - 2, x + step, -1 - (k % 2) * 3], '#7a5638', 3); }
    c.translate(0, -lift);
    d.rr(c, -28, -38, 56, 38, 4); d.ink(c, d.lin(c, -28, -38, 28, 0, '#c89a64', '#7e5638'), 1.6); for (const y of [-28, -18, -8]) d.line(c, [-26, y, 26, y], 'rgba(60,36,24,0.35)', 1);
    d.poly(c, [-17, -58, -8, -61, -8, -82, -19, -80]); d.ink(c, '#8a7a86', 1.4);
    d.poly(c, [-36, -36, -13, -66, 13, -66, 36, -36]); d.ink(c, d.lin(c, 0, -66, 0, -36, '#a5548e', '#6a2f62'), 1.6);
    d.rr(c, 8, -24, 13, 24, 2); d.ink(c, '#5a3a28', 1.2); d.circ(c, 18, -12, 1.2); c.fillStyle = '#ffd36a'; c.fill();
    if (lit) d.glow(c, -10, -20, 34, '255,205,110', 0.6); d.circ(c, -10, -20, 8.6); d.ink(c, lit ? '#ffe39a' : '#4a5a5a', 1.4); d.line(c, [-18, -20, -2, -20], INK, 1.2); d.line(c, [-10, -28, -10, -12], INK, 1.2);
    if (lit) for (let i = 0; i < 3; i++) { const q = (t * 0.4 + i / 3) % 1; d.circ(c, -14 - q * 10, -84 - q * 26, 3 + q * 5); c.fillStyle = `rgba(240,240,250,${0.35 * (1 - q)})`; c.fill(); }
  };
  const drawPrint = (c, t) => { for (let i = 0; i < 8; i++) { d.ell(c, (i % 4) * 12 - 18, i < 4 ? -8 : 0, 4.2, 2.4); d.ink(c, '#2c3a24', 1); } d.glow(c, 0, -4, 28, '200,255,150', 0.3 + 0.12 * Math.sin(t * 3)); };
  const drawStump = (full) => (c, t) => { d.shade(c, 18); d.rr(c, -15, -18, 30, 18, 4); d.ink(c, '#7a5a3c', 1.4); d.ell(c, 0, -18, 15, 5); d.ink(c, '#c9a070', 1.3); d.ell(c, 0, -21, 8, 3); d.ink(c, '#efe4cc', 1.1); if (full) { d.ell(c, 0, -21.6, 6, 1.8); c.fillStyle = '#c85a34'; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -26); c.quadraticCurveTo(3 * Math.sin(t * 2), -31, 0, -36); c.stroke(); } };

  // ---------- 送汤 ----------
  // run = { story, done: {stop: 1}, soup 0..1, heat 0..1, sway 0..1 }. Walking makes the pot sway, standing calms it; a full sway spills.
  const HEAT = 75, STORY_HEAT = 110, FILL = 1.7, CALM = 0.9, PRIZE = [null, { coins: 90 }, { coins: 140, item: 'cure' }, { coins: 200, item: 'pl_liaosoup' }];
  let run = null, lastT = 0;
  function begin(story) { run = { story, done: {}, soup: 1, heat: 1, sway: 0 }; lastT = G.t; K.sfx('open'); G.ui.toast(story ? LL('把汤端到沉园陨池，给房子闻一闻。走几步，停一停，别让锅晃起来。', 'Carry the soup to Sunken Garden Pool and let the house smell it. Walk a little, stop a little, and don\'t let the pot start swinging.') : LL('垂盖菌林有三只空木墩，趁热送到。走几步，停一停，别让锅晃起来。', 'There are three empty stumps in Droopcap Grove. Deliver while it\'s hot. Walk a little, stop a little, and don\'t let the pot start swinging.'), 4600); }
  function drop(why) { run = null; K.sfx('fail'); G.ui.toast(why, 3400); }
  function tick(w) {
    const dt = G.t > lastT ? Math.min(0.1, G.t - lastT) : 0; lastT = G.t;
    if (!run || !dt || G.ui.isBlocking()) return;
    run.sway = G.clamp(run.sway + (w.moving ? dt / FILL : -dt / CALM), 0, 1); run.heat = Math.max(0, run.heat - dt / (run.story ? STORY_HEAT : HEAT));
    if (run.sway >= 1) { run.sway = 0.35; run.soup = Math.max(0, run.soup - 0.2); K.snd('plop'); G.fx.text(w.player.x, w.player.y - 84, LL('洒了！', 'Spilled!'), '#ffb08a'); }
    if (run.soup <= 0.01) drop(LL('汤全洒了。蓼婆婆那儿还有一大锅，回去再盛。', 'The soup\'s all gone. Granny Smartweed still has a big pot of it. Go back for more.'));
    else if (run.heat <= 0) drop(LL('汤凉透了，凉汤没人喝。回蓼婆婆那儿再盛一锅吧。', 'The soup\'s gone stone cold, and nobody drinks cold soup. Go back to Granny Smartweed for a fresh pot.'));
  }
  function give(i) {
    if (!run || run.story || run.done[i]) return; run.done[i] = 1; K.snd('plop'); K.sfx('heal'); const n = Object.keys(run.done).length;
    if (n < STOPS.length) return void G.ui.toast(LL(`${STOPS[i][2]}：汤放好了（${n} / ${STOPS.length}）`, `${STOPS[i][2]}: soup delivered (${n} / ${STOPS.length})`));
    const q = run.soup, tier = q > 0.95 ? 3 : q > 0.55 ? 2 : 1, hot = Math.round(run.heat * 100); run = null;
    const r = K.state(ID); r.best = Math.max(r.best || 0, tier); const got = K.pay(ID, tier, PRIZE); K.sfx('win'); K.say([['', LL('三碗都送到了，就是碗浅了点。', 'All three bowls delivered. A bit on the shallow side, though.'), LL('三碗都送到了，碗沿上挂着一点汤。', 'All three bowls delivered, with a little soup down the sides.'), LL('三碗都送到了，满得能照见菌灯，一滴没洒。', 'All three bowls delivered, full enough to mirror the mushroom lamps. Not a drop spilled.')][tier] + (hot > 40 ? LL('揭盖的时候还烫手。', ' The bowls were still too hot to hold.') : LL('还温着。', ' They were still warm.')), got]);
  }
  G.on('scene', (e) => { if (run && e.name !== 'battle' && !(e.name === 'world' && e.params.planet === ID)) drop(LL('你端着锅走远了，汤凉在了半路上。', 'You wandered too far with the pot, and the soup went cold on the way.')); });
  (G.storyBusy = G.storyBusy || []).push(() => !!run);

  function drawPot(c, t) { // carried in front of the pilot, with the sway and what is left of the soup and the heat
    const w = K.world(); if (!w || !run) return; const p = w.player, x = p.x + p.dir * 17, tilt = Math.sin(t * 13) * run.sway * 0.4;
    c.save(); c.translate(x, p.y - 20); c.rotate(tilt); d.rr(c, -9, -8, 18, 14, 5); d.ink(c, '#4c4656', 1.4); d.ell(c, 0, -8, 9, 3); d.ink(c, '#c85a34', 1.2); c.restore();
    c.save(); c.translate(G.clamp(p.x, 70, 890), p.y - 92); d.rr(c, -56, -18, 112, 36, 9); c.fillStyle = 'rgba(8,16,40,0.86)'; c.fill(); c.strokeStyle = run.sway > 0.7 ? '#ff8a5c' : 'rgba(255,240,190,0.6)'; c.lineWidth = 1.4; c.stroke();
    [[LL('晃', 'Sway'), run.sway, run.sway > 0.7 ? '#ff7a4a' : '#ffd36a'], [LL('汤', 'Soup'), run.soup, '#e0764a'], [LL('热', 'Heat'), run.heat, '#ff9ab0']].forEach(([s, k, col], i) => { const y = -11 + i * 11; d.text(c, s, -46, y, { size: LL(10, 8), b: 1 }); d.rr(c, -36, y - 3, 84, 6, 3); c.fillStyle = 'rgba(255,255,255,0.18)'; c.fill(); if (k > 0.02) { d.rr(c, -36, y - 3, 84 * k, 6, 3); c.fillStyle = col; c.fill(); } }); c.restore();
  }

  // ---------- story ----------
  function talk() {
    const s = K.step(ID);
    if (run) return K.menu(HER, LL('「汤还在你手里呢，愣着干什么，趁热。」', '"The soup\'s still in your hands. What are you standing there for? Go, while it\'s hot."'), [[LL('这就去', 'On my way')], [LL('重新盛一锅', 'Fresh pot'), () => begin(run.story)]]);
    if (s === 0) return K.say([LL(`${HER}|你进寨子的时候，有没有跟一座房子打过照面？`, `${HER}|On your way into the village, did you happen to run into a house?`), LL(`${HER}|紫红的顶，八条腿，烟囱往左歪。左边第二条腿有点瘸，下雨天走不快。`, `${HER}|Purplish-red roof, eight legs, chimney leaning to the left. Second leg on the left has a bit of a limp. Slow in the rain.`), LL(`${HER}|寨子里的房子涨水会站高，这你知道。可我家那座，前天夜里自己走了。`, `${HER}|The houses here stand up taller when the water rises, you know that. But mine, two nights ago, just walked off.`), LL(`${HER}|我住了四十年，墙是我糊的，窗是我擦的。它连个招呼也没打。`, `${HER}|Forty years I've lived in it. I plastered those walls, I wiped those windows. It didn't so much as say goodbye.`), LL(`${HER}|……八成是嫌我老了，嫌我絮叨。你往菌林里去，要是看见脚印，就跟我说一声。我不去求它，我就是问问。`, `${HER}|…Tired of me getting old, most likely. Tired of my nagging. If you're heading into the grove and you see any prints, let me know. I won't go begging it. I'm only asking.`)], () => K.go(ID, 1));
    if (s === 1) return K.say([LL(`${HER}|八条腿，一脚一个圆坑，好认得很。`, `${HER}|Eight legs, one round hole for each. You can't mistake it.`), LL(`${HER}|垂盖菌林的泥软，留得住印子。`, `${HER}|The mud in Droopcap Grove is soft. It holds a print.`)]);
    if (s === 2) return K.say([LL(`${HER}|每盏灯底下都蹲过？它看灯做什么，它自己又不是没有灯。`, `${HER}|It crouched under every lamp? What does it want with lamps? It's got one of its own.`), LL(`${HER}|再往前就是沉园陨池了。你当心，那边水深。`, `${HER}|Sunken Garden Pool is just past there. Careful, the water's deep.`)]);
    if (s === 3) return tell();
    if (s === 4) return K.menu(HER, LL('汤在锅里滚着，辣味一直飘到桥那头。', 'The soup is at a rolling boil. You can smell the spice from the far end of the bridge.'), [[LL('端汤出发', 'Take the soup'), () => begin(true)], [LL('等一下', 'Not yet')]]);
    if (s === 5) return finish();
    return K.menu(HER, G.pick([LL('「它昨晚又站高了一截，我说不涨水，它不听。」', '"It stood up a bit taller again last night. I told it the water isn\'t rising. It won\'t listen."'), LL('「它现在每晚给我留一扇窗，我说费灯，它也不听。」', '"It leaves a window lit for me every night now. I said it\'s a waste of light. It won\'t listen to that either."'), LL('「我出门前都跟它说一声：去桥头，一会儿就回。」', '"I tell it whenever I go out now. Just to the bridge, back in a bit."')]), [[LL('帮忙送汤', 'Deliver soup'), () => begin(false)], [LL('回头见', 'See you')]]);
  }
  const look = (i) => { const r = K.state(ID); r.seen = r.seen || {}; r.seen[i] = 1; const n = Object.keys(r.seen).length; K.sfx('open'); K.say([PRINTS[i][2], PRINTS[i][3]].concat(n === 3 ? [LL('三圈脚印，三盏灯。它不像是在逃，倒像是在一家一家地敲门。', 'Three rings of prints, three lamps. It doesn\'t look like something running away. It looks like something knocking on one door after another.'), LL('最后一串往沉园陨池去了。', 'The last trail leads off toward Sunken Garden Pool.')] : []), () => { if (n === 3) K.go(ID, 2); else { G.save(); G.ui.toast(LL(`桩脚印 ${n} / 3`, `Stilt prints ${n} / 3`)); } }); };
  const meet = () => {
    const s = K.step(ID);
    if (s === 2) return K.say([LL('池边蹲着一座房子。紫红的顶，八条腿，烟囱往左歪。', 'A house is crouched by the pool. Purplish-red roof, eight legs, chimney leaning to the left.'), LL('你往前一步，它呼地站了起来，门关得紧紧的。左边第二条腿在抖。', 'You take a step forward and it heaves itself up, door shut tight. The second leg on the left is trembling.'), LL('窗还亮着。你踮起脚往里看：桌上摆着一只碗，一双筷子。被子铺好了，炉子上煨着水，水快烧干了。', 'The window is still lit. You stand on tiptoe and look in: one bowl on the table, one pair of chopsticks. The bed is made. A kettle is simmering on the stove, nearly boiled dry.'), LL('它绕到池边那盏灯前，慢慢蹲下，把窗贴过去，照了照灯底下。', 'It walks around to the lamp by the pool, slowly crouches, and brings its window down close to light the ground beneath.'), LL('没有人。它又站起来，去找下一盏。', 'Nobody there. It stands up again and goes to look for the next one.'), LL('……它没有不要谁。它是在找人。', '…It didn\'t leave anyone behind. It\'s looking for someone.'), LL('（它不肯跟陌生人走。回去问问蓼婆婆，那天夜里她在哪儿。）', '(It won\'t go with a stranger. Go back and ask Granny Smartweed where she was that night.)')], () => K.go(ID, 3));
    if (s === 3 || (s === 4 && !run)) return K.say([LL('它隔着三步看你，把门关得更紧了一点。', 'It watches you from three paces off and pulls its door a little tighter.'), s === 4 ? LL('（回浮桩水寨，从蓼婆婆那儿盛一锅热汤来。）', '(Go back to Stiltwater Village and get a pot of hot soup from Granny Smartweed.)') : LL('（回去问问蓼婆婆。）', '(Go back and ask Granny Smartweed.)')]);
    if (s === 4) { run = null; K.sfx('heal'); return K.say([LL('你把锅盖揭开一条缝。', 'You lift the lid of the pot, just a crack.'), LL('辣味飘过去。房子不动了。烟囱慢慢转过来，朝着汤，吸了长长的一口气。', 'The spicy smell drifts over. The house goes still. Slowly its chimney turns toward the soup and draws in one long, long breath.'), LL('门开了。', 'The door opens.'), LL('它迈开八条腿，一瘸一瘸，踩着你的脚印跟了上来。走得太急，屋里的碗筷叮叮当当响了一路。', 'It sets off on its eight legs, limping along in your footprints. It\'s in such a hurry that the dishes inside rattle the whole way.'), LL('过桥的时候它停下来，等你先走。', 'At the bridge it stops and waits for you to go first.')], () => { K.go(ID, 5); G.ui.toast(LL('房子回浮桩水寨去了。', 'The house has gone home to Stiltwater Village.'), 3000); }); }
  };
  const tell = () => K.say([LL(`${HER}|找着了？它在外头过得挺好吧。`, `${HER}|Found it? Having a fine time out there, I suppose.`), LL(`${G.S.name}|它在每一盏灯底下找人。屋里摆着一副碗筷，被子是铺好的。`, `${G.S.name}|It's looking for someone under every lamp. There's one bowl set out inside, and the bed is made.`), LL(`${HER}|找人？找谁？`, `${HER}|Looking for someone? Who?`), LL(`${G.S.name}|前天夜里，您在哪儿？`, `${G.S.name}|Two nights ago, where were you?`), LL(`${HER}|我？涨水嘛，我去闺女家住了三天……`, `${HER}|Me? The water was rising, so I went to my daughter's for three days…`), LL('勺子停在了锅里。', 'The ladle stops in the pot.'), LL(`${HER}|……我走的时候，没跟它说。`, `${HER}|…When I left, I didn't tell it.`), LL(`${HER}|四十年没在外头过过夜。我想着，一座房子，有什么好说的。`, `${HER}|Forty years, and I'd never spent a night away. I thought, it's a house. What's there to tell?`), LL('她转过身去，往锅里添了两把蓼草，又添了一把。汤一下子滚了起来。', 'She turns her back and drops two handfuls of smartweed into the pot, and then another. The soup boils up all at once.'), LL(`${HER}|它认得这个味儿。我腿脚过不去那座桥，你替我端过去。走几步停一停，洒了它该心疼地板了。`, `${HER}|It knows this smell. My legs won't manage that bridge, so you take it over for me. Walk a little, stop a little. If you spill it, that house will fret about its floorboards.`)], () => { K.go(ID, 4); begin(true); });
  const finish = () => K.say([LL('房子蹲在水寨边上，蹲得很低，门槛正好够一个老人不用抬腿。', 'The house is crouched at the edge of the village, so low that an old woman wouldn\'t have to lift her foot to cross the doorstep.'), LL(`${HER}|走丢了也不知道喊一声。`, `${HER}|Getting lost like that, and not so much as a shout.`), LL('烟囱冒了一小口烟。', 'The chimney lets out one small puff of smoke.'), LL(`${HER}|……是，是我走丢了。行了吧。`, `${HER}|…All right. I was the one who got lost. Happy now?`), LL('她进屋去，把炉子上那壶烧干的水拿下来，添满，又放回去。窗一下子亮了许多。', 'She goes inside, takes the dried-out kettle off the stove, fills it, and puts it back. All at once the window is a good deal brighter.'), LL(`${HER}|这罐汤你带着，路上谁中了毒，灌一口就好。`, `${HER}|Take this jar of soup with you. If anyone gets poisoned on the road, one gulp will fix it.`), LL(`${HER}|还有，你那条船，出门前也跟它说一声。`, `${HER}|And that ship of yours. Tell it before you go out, too.`)], () => { G.addItem('pl_liaosoup', 3); K.go(ID, 6); K.sfx('win'); G.ui.toast(LL('得到 蓼汤×3。以后可以帮蓼婆婆往菌林里送汤。', 'Got Smartweed Soup ×3. You can now help Granny Smartweed deliver soup to the grove.'), 3600); });

  K.log(ID, LL('走丢的房子', 'The Runaway House'), [LL('腐沼星·浮桩水寨：熬汤的蓼婆婆说，她家的房子自己走了。', 'Mire, Stiltwater Village: Granny Smartweed the soup-maker says her house got up and walked away.'), LL('去垂盖菌林找三圈桩脚印。八条腿，一脚一个圆坑。', 'Go to Droopcap Grove and find three rings of stilt prints. Eight legs, one round hole for each.'), LL('脚印往沉园陨池去了。去看看那座房子。', 'The prints lead to Sunken Garden Pool. Go and see the house.'), LL('回浮桩水寨，问问蓼婆婆那天夜里她在哪儿。', 'Go back to Stiltwater Village and ask Granny Smartweed where she was that night.'), LL('从蓼婆婆那儿端一锅热汤，送到沉园陨池的房子跟前。走几步，停一停，别洒光，也别放凉。', 'Carry a pot of hot soup from Granny Smartweed to the house at Sunken Garden Pool. Walk a little, stop a little. Don\'t spill it all, and don\'t let it go cold.'), LL('房子回来了。去浮桩水寨看看蓼婆婆。', 'The house has come home. Go to Stiltwater Village and see Granny Smartweed.'), LL('房子每晚给她留着一扇亮窗。', 'Every night, the house leaves a window lit for her.')], { coins: 900, items: { cure: 3 } }, ['m_boss_marea']);

  G.worldExt.push((pid, aid) => {
    if (pid !== ID || !G.S.started) return [];
    const w = K.world(aid), s = K.step(ID), out = []; if (w) tick(w);
    if (aid === 'mire_1') { out.push(K.ent('m_her', ...POS.her, 24, 74, HER, s === 0 || s === 3 || s === 5 || (s === 4 && !run) ? '!' : null, drawHer, talk)); if (s >= 5) out.push(K.ent('m_home', ...POS.home, 34, 96, LL('蓼婆婆家', 'Granny\'s House'), null, house(false, true), () => K.say([s === 5 ? LL('它蹲得低低的，窗朝着蓼婆婆。', 'It\'s crouched down low, its window turned toward Granny Smartweed.') : G.pick([LL('门槛上放着一双擦干净的胶鞋。', 'A pair of rubber boots, wiped clean, sits on the doorstep.'), LL('你敲了敲门。它抬起一条腿，算是回了礼。', 'You knock on the door. It lifts one leg, by way of returning the greeting.')])]))); }
    if (aid === 'mire_2') {
      if (s === 1) PRINTS.forEach((p, i) => { if (!(K.peek(ID).seen || {})[i]) out.push(K.ent('m_print' + i, p[0], p[1], 26, 24, LL('桩脚印', 'Stilt Prints'), '?', drawPrint, () => look(i))); });
      if (run && !run.story) STOPS.forEach((p, i) => out.push(K.ent('m_stop' + i, p[0], p[1], 20, 38, p[2], run.done[i] ? null : '!', drawStump(run.done[i]), () => give(i))));
    }
    if (aid === 'mire_3' && s >= 2 && s < 5) out.push(K.ent('m_house', ...POS.far, 34, 106, s === 2 ? LL('一座房子', 'A House') : LL('蓼婆婆家的房子', 'Granny\'s House'), s === 2 || (s === 4 && run) ? '!' : null, house(true, true), meet));
    if (run) out.push({ id: 'pl_m_pot', x: -200, y: 9000, hw: 0.01, h: 0.01, draw: drawPot });
    return out;
  });
  G.placeMire = () => run; // read-only view for the test
})();
