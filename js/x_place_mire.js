// 腐沼星 side story 「走丢的房子」 and the soup round 「送汤」 (a delivery on foot: walk a little, stand a little, before the soup
// gets cold). Needs js/x_place_kit.js.
//   s 0 meet 蓼婆婆 (mire_1) · 1 three rows of prints (mire_2) · 2 the house (mire_3) · 3 tell her · 4 carry hot soup to the
//     house · 5 it came home, talk to her · 6 finished
(function () {
  'use strict';
  const G = window.G, K = G.placeKit, { d } = K, ID = 'mire', INK = K.INK;
  G.ITEMS.pl_liaosoup = { name: '蓼汤', kind: 'cure', desc: '蓼婆婆熬的解毒汤，辣得人一激灵。解除一切异常状态。' };
  const HER = '熬汤的 蓼婆婆';
  const POS = { her: [428, 458], far: [884, 374], home: [750, 428] };
  const PRINTS = [[694, 464, '八个圆坑，一边四个，是桩脚。', '坑印绕着这盏菌灯转了一整圈，灯下的泥压得最深。它在这儿蹲过。'], [660, 536, '又是八个坑，也绕着灯。', '有一扇窗在泥上印了个方方的印子：它把脸贴下来，往灯底下看过。'], [524, 404, '这一圈最乱，来回踩了好几遍。', '泥里掉着一只碗，擦得很干净。是从屋里滚出来的。']];
  const STOPS = [[694, 464, '采菌人的木墩'], [660, 536, '修桥人的木墩'], [524, 404, '守夜人的木墩']];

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
  function begin(story) { run = { story, done: {}, soup: 1, heat: 1, sway: 0 }; lastT = G.t; K.sfx('open'); G.ui.toast(story ? '把汤端到沉园陨池，给房子闻一闻。走几步，停一停，别让锅晃起来。' : '垂盖菌林有三只空木墩，趁热送到。走几步，停一停，别让锅晃起来。', 4600); }
  function drop(why) { run = null; K.sfx('fail'); G.ui.toast(why, 3400); }
  function tick(w) {
    const dt = G.t > lastT ? Math.min(0.1, G.t - lastT) : 0; lastT = G.t;
    if (!run || !dt || G.ui.isBlocking()) return;
    run.sway = G.clamp(run.sway + (w.moving ? dt / FILL : -dt / CALM), 0, 1); run.heat = Math.max(0, run.heat - dt / (run.story ? STORY_HEAT : HEAT));
    if (run.sway >= 1) { run.sway = 0.35; run.soup = Math.max(0, run.soup - 0.2); K.snd('plop'); G.fx.text(w.player.x, w.player.y - 84, '洒了！', '#ffb08a'); }
    if (run.soup <= 0.01) drop('汤全洒了。蓼婆婆那儿还有一大锅，回去再盛。');
    else if (run.heat <= 0) drop('汤凉透了，凉汤没人喝。回蓼婆婆那儿再盛一锅吧。');
  }
  function give(i) {
    if (!run || run.story || run.done[i]) return; run.done[i] = 1; K.snd('plop'); K.sfx('heal'); const n = Object.keys(run.done).length;
    if (n < STOPS.length) return void G.ui.toast(`${STOPS[i][2]}：汤放好了（${n} / ${STOPS.length}）`);
    const q = run.soup, tier = q > 0.95 ? 3 : q > 0.55 ? 2 : 1, hot = Math.round(run.heat * 100); run = null;
    const r = K.state(ID); r.best = Math.max(r.best || 0, tier); const got = K.pay(ID, tier, PRIZE); K.sfx('win'); K.say([['', '三碗都送到了，就是碗浅了点。', '三碗都送到了，碗沿上挂着一点汤。', '三碗都送到了，满得能照见菌灯，一滴没洒。'][tier] + (hot > 40 ? '揭盖的时候还烫手。' : '还温着。'), got]);
  }
  G.on('scene', (e) => { if (run && e.name !== 'battle' && !(e.name === 'world' && e.params.planet === ID)) drop('你端着锅走远了，汤凉在了半路上。'); });
  (G.storyBusy = G.storyBusy || []).push(() => !!run);

  function drawPot(c, t) { // carried in front of the pilot, with the sway and what is left of the soup and the heat
    const w = K.world(); if (!w || !run) return; const p = w.player, x = p.x + p.dir * 17, tilt = Math.sin(t * 13) * run.sway * 0.4;
    c.save(); c.translate(x, p.y - 20); c.rotate(tilt); d.rr(c, -9, -8, 18, 14, 5); d.ink(c, '#4c4656', 1.4); d.ell(c, 0, -8, 9, 3); d.ink(c, '#c85a34', 1.2); c.restore();
    c.save(); c.translate(G.clamp(p.x, 70, 890), p.y - 92); d.rr(c, -56, -18, 112, 36, 9); c.fillStyle = 'rgba(8,16,40,0.86)'; c.fill(); c.strokeStyle = run.sway > 0.7 ? '#ff8a5c' : 'rgba(255,240,190,0.6)'; c.lineWidth = 1.4; c.stroke();
    [['晃', run.sway, run.sway > 0.7 ? '#ff7a4a' : '#ffd36a'], ['汤', run.soup, '#e0764a'], ['热', run.heat, '#ff9ab0']].forEach(([s, k, col], i) => { const y = -11 + i * 11; d.text(c, s, -46, y, { size: 10, b: 1 }); d.rr(c, -36, y - 3, 84, 6, 3); c.fillStyle = 'rgba(255,255,255,0.18)'; c.fill(); if (k > 0.02) { d.rr(c, -36, y - 3, 84 * k, 6, 3); c.fillStyle = col; c.fill(); } }); c.restore();
  }

  // ---------- story ----------
  function talk() {
    const s = K.step(ID);
    if (run) return K.menu(HER, '「汤还在你手里呢，愣着干什么，趁热。」', [['这就去'], ['重新盛一锅', () => begin(run.story)]]);
    if (s === 0) return K.say([`${HER}|你进寨子的时候，有没有跟一座房子打过照面？`, `${HER}|紫红的顶，八条腿，烟囱往左歪。左边第二条腿有点瘸，下雨天走不快。`, `${HER}|寨子里的房子涨水会站高，这你知道。可我家那座，前天夜里自己走了。`, `${HER}|我住了四十年，墙是我糊的，窗是我擦的。它连个招呼也没打。`, `${HER}|……八成是嫌我老了，嫌我絮叨。你往菌林里去，要是看见脚印，就跟我说一声。我不去求它，我就是问问。`], () => K.go(ID, 1));
    if (s === 1) return K.say([`${HER}|八条腿，一脚一个圆坑，好认得很。`, `${HER}|垂盖菌林的泥软，留得住印子。`]);
    if (s === 2) return K.say([`${HER}|每盏灯底下都蹲过？它看灯做什么，它自己又不是没有灯。`, `${HER}|再往前就是沉园陨池了。你当心，那边水深。`]);
    if (s === 3) return tell();
    if (s === 4) return K.menu(HER, '汤在锅里滚着，辣味一直飘到桥那头。', [['端汤出发', () => begin(true)], ['等一下']]);
    if (s === 5) return finish();
    return K.menu(HER, G.pick(['「它昨晚又站高了一截，我说不涨水，它不听。」', '「它现在每晚给我留一扇窗，我说费灯，它也不听。」', '「我出门前都跟它说一声：去桥头，一会儿就回。」']), [['帮忙送汤', () => begin(false)], ['回头见']]);
  }
  const look = (i) => { const r = K.state(ID); r.seen = r.seen || {}; r.seen[i] = 1; const n = Object.keys(r.seen).length; K.sfx('open'); K.say([PRINTS[i][2], PRINTS[i][3]].concat(n === 3 ? ['三圈脚印，三盏灯。它不像是在逃，倒像是在一家一家地敲门。', '最后一串往沉园陨池去了。'] : []), () => { if (n === 3) K.go(ID, 2); else { G.save(); G.ui.toast(`桩脚印 ${n} / 3`); } }); };
  const meet = () => {
    const s = K.step(ID);
    if (s === 2) return K.say(['池边蹲着一座房子。紫红的顶，八条腿，烟囱往左歪。', '你往前一步，它呼地站了起来，门关得紧紧的。左边第二条腿在抖。', '窗还亮着。你踮起脚往里看：桌上摆着一只碗，一双筷子。被子铺好了，炉子上煨着水，水快烧干了。', '它绕到池边那盏灯前，慢慢蹲下，把窗贴过去，照了照灯底下。', '没有人。它又站起来，去找下一盏。', '……它没有不要谁。它是在找人。', '（它不肯跟陌生人走。回去问问蓼婆婆，那天夜里她在哪儿。）'], () => K.go(ID, 3));
    if (s === 3 || (s === 4 && !run)) return K.say(['它隔着三步看你，把门关得更紧了一点。', s === 4 ? '（回浮桩水寨，从蓼婆婆那儿盛一锅热汤来。）' : '（回去问问蓼婆婆。）']);
    if (s === 4) { run = null; K.sfx('heal'); return K.say(['你把锅盖揭开一条缝。', '辣味飘过去。房子不动了。烟囱慢慢转过来，朝着汤，吸了长长的一口气。', '门开了。', '它迈开八条腿，一瘸一瘸，踩着你的脚印跟了上来。走得太急，屋里的碗筷叮叮当当响了一路。', '过桥的时候它停下来，等你先走。'], () => { K.go(ID, 5); G.ui.toast('房子回浮桩水寨去了。', 3000); }); }
  };
  const tell = () => K.say([`${HER}|找着了？它在外头过得挺好吧。`, `${G.S.name}|它在每一盏灯底下找人。屋里摆着一副碗筷，被子是铺好的。`, `${HER}|找人？找谁？`, `${G.S.name}|前天夜里，您在哪儿？`, `${HER}|我？涨水嘛，我去闺女家住了三天……`, '勺子停在了锅里。', `${HER}|……我走的时候，没跟它说。`, `${HER}|四十年没在外头过过夜。我想着，一座房子，有什么好说的。`, '她转过身去，往锅里添了两把蓼草，又添了一把。汤一下子滚了起来。', `${HER}|它认得这个味儿。我腿脚过不去那座桥，你替我端过去。走几步停一停，洒了它该心疼地板了。`], () => { K.go(ID, 4); begin(true); });
  const finish = () => K.say(['房子蹲在水寨边上，蹲得很低，门槛正好够一个老人不用抬腿。', `${HER}|走丢了也不知道喊一声。`, '烟囱冒了一小口烟。', `${HER}|……是，是我走丢了。行了吧。`, '她进屋去，把炉子上那壶烧干的水拿下来，添满，又放回去。窗一下子亮了许多。', `${HER}|这罐汤你带着，路上谁中了毒，灌一口就好。`, `${HER}|还有，你那条船，出门前也跟它说一声。`], () => { G.addItem('pl_liaosoup', 3); K.go(ID, 6); K.sfx('win'); G.ui.toast('得到 蓼汤×3。以后可以帮蓼婆婆往菌林里送汤。', 3600); });

  K.log(ID, '走丢的房子', ['腐沼星·浮桩水寨：熬汤的蓼婆婆说，她家的房子自己走了。', '去垂盖菌林找三圈桩脚印。八条腿，一脚一个圆坑。', '脚印往沉园陨池去了。去看看那座房子。', '回浮桩水寨，问问蓼婆婆那天夜里她在哪儿。', '从蓼婆婆那儿端一锅热汤，送到沉园陨池的房子跟前。走几步，停一停，别洒光，也别放凉。', '房子回来了。去浮桩水寨看看蓼婆婆。', '房子每晚给她留着一扇亮窗。'], { coins: 900, items: { cure: 3 } }, ['m_boss_marea']);

  G.worldExt.push((pid, aid) => {
    if (pid !== ID || !G.S.started) return [];
    const w = K.world(aid), s = K.step(ID), out = []; if (w) tick(w);
    if (aid === 'mire_1') { out.push(K.ent('m_her', ...POS.her, 24, 74, HER, s === 0 || s === 3 || s === 5 || (s === 4 && !run) ? '!' : null, drawHer, talk)); if (s >= 5) out.push(K.ent('m_home', ...POS.home, 34, 96, '蓼婆婆家', null, house(false, true), () => K.say([s === 5 ? '它蹲得低低的，窗朝着蓼婆婆。' : G.pick(['门槛上放着一双擦干净的胶鞋。', '你敲了敲门。它抬起一条腿，算是回了礼。'])]))); }
    if (aid === 'mire_2') {
      if (s === 1) PRINTS.forEach((p, i) => { if (!(K.peek(ID).seen || {})[i]) out.push(K.ent('m_print' + i, p[0], p[1], 26, 24, '桩脚印', '?', drawPrint, () => look(i))); });
      if (run && !run.story) STOPS.forEach((p, i) => out.push(K.ent('m_stop' + i, p[0], p[1], 20, 38, p[2], run.done[i] ? null : '!', drawStump(run.done[i]), () => give(i))));
    }
    if (aid === 'mire_3' && s >= 2 && s < 5) out.push(K.ent('m_house', ...POS.far, 34, 106, s === 2 ? '一座房子' : '蓼婆婆家的房子', s === 2 || (s === 4 && run) ? '!' : null, house(true, true), meet));
    if (run) out.push({ id: 'pl_m_pot', x: -200, y: 9000, hw: 0.01, h: 0.01, draw: drawPot });
    return out;
  });
  G.placeMire = () => run; // read-only view for the test
})();
