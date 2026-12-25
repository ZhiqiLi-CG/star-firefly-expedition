// 砺锋星 side story 「四十九次」 and the balance activity 「站桩」 (stay on the post while the drum shakes it). Needs js/x_place_kit.js.
//   s 0 meet 甄不退, a bout without a drum (agon_1) · 1 look for his partner (agon_2) · 2 ask him (agon_1) ·
//     3 stand on the post with the partner (agon_1) · 4 the fiftieth time (agon_3) · 5 finished
(function () {
  'use strict';
  const G = window.G, K = G.placeKit, { d } = K, ID = 'agon', INK = K.INK, SP = 'brawl_1a';
  G.ITEMS.pl_spring = { name: LL('擂台泉水', 'Arena Spring Water'), kind: 'heal', heal: 240, desc: LL('镇鼓大擂后头的泉水，很甜。恢复 240 点体力。', 'Spring water from behind the Great Drum Arena. Very sweet. Restores 240 HP.') };
  const HIM = LL('拳手 甄不退', 'Boxer Standfast'), PAL = LL('小怵', 'Jitters');
  const POS = { him: [740, 506], post: [484, 492], pal: [364, 352], ring: [460, 354], spring: [600, 354] };

  const drawHim = K.person({ w: 1.16, skin: '#d99a6c', hair: '#2a2230', c1: '#c23a34', c2: '#7a2026', pants: '#efe6d4', shoe: '#3a2a2a',
    mid(c) { d.line(c, [-6, -40, 0, -26, 6, -40], '#f4e6c4', 2.4); d.line(c, [-12, -19, 12, -19], '#2f2a3c', 4); d.line(c, [4, -18, 7, -9], '#2f2a3c', 2.6); },
    hand(c) { d.circ(c, 12, -23, 4); d.ink(c, '#f4ead8', 1.2); d.circ(c, -12.4, -22, 4); d.ink(c, '#f4ead8', 1.2); },
    hat(c, t, y) { d.line(c, [-10, y - 4, 0, y - 5.6, 10, y - 4], INK, 5); d.line(c, [-10, y - 4, 0, y - 5.6, 10, y - 4], '#ffd05a', 3); const q = Math.sin(t * 2.4) * 2; d.line(c, [-10, y - 4, -17, y - 1 + q, -21, y + 4 - q], '#ffd05a', 2.4); } });
  const drawPost = (c, t) => { d.shade(c, 17); d.rr(c, -9, -40, 18, 40, 4); d.ink(c, d.lin(c, -9, 0, 9, 0, '#b9804c', '#6e4428'), 1.6); d.ell(c, 0, -40, 9, 3.4); d.ink(c, '#e6bd84', 1.3); for (const y of [-28, -25, -10, -7]) d.line(c, [-9, y, 9, y], '#f0e2c0', 2); d.poly(c, [9, -36, 22, -32, 9, -27]); d.ink(c, '#d9483c', 1.1); };
  const drawSpring = (c, t) => { d.ell(c, 0, -8, 25, 9); d.ink(c, '#9a7a62', 1.5); d.ell(c, 0, -9, 19, 6); d.ink(c, '#6fd0e8', 1.2); for (let i = 0; i < 2; i++) { const q = (t * 0.5 + i / 2) % 1; c.globalAlpha = 1 - q; d.ell(c, 0, -9, 3 + q * 15, 1 + q * 4.6); c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.stroke(); } c.globalAlpha = 1; d.rr(c, 14, -21, 9, 8, 2); d.ink(c, '#d9a866', 1.1); };
  const pal = (shy) => (c, t) => G.drawCreature(c, SP, shy ? Math.sin(t * 34) * 0.9 : 0, 0, 52, { t, squash: shy ? 0.12 : 0 });

  // ---------- 站桩 ----------
  // r.a = lean in radians, r.v = its speed, r.dir = -1 / 0 / 1 while the player leans against it. Each drum beat pushes; which way is
  // shown by the ring that runs in from that side before the beat lands.
  const TIME = 30, BEAT = 1.25, FALL = 0.85, PRIZE = [null, { coins: 260 }, { coins: 340, item: 'ore_brawl' }, { coins: 440, item: 'pl_spring' }];
  const stand = (onPass) => K.board({
    id: ID, title: LL('站桩', 'Post Standing'), how: LL('鼓一响，桩子就晃。身子往哪边倒，就往另一边使劲：按住画面的左半边或右半边，键盘 ← → 也行。站满 30 秒算你赢。', 'The drum beats and the post sways. Whichever way you tip, push the other way: hold the left or right half of the screen, or use the ← → keys. Stay up for 30 seconds to win.'), prize: PRIZE, pass: 1, onPass,
    start: () => ({ a: 0.02, v: 0, dir: 0, beat: BEAT, side: 1 }),
    status: (r) => LL(`站了 ${r.t.toFixed(1)} 秒 / ${TIME} 秒`, `${r.t.toFixed(1)}s / ${TIME}s`),
    down(r, x) { r.dir = x < K.W / 2 ? -1 : 1; }, up(r) { r.dir = 0; },
    key(r, k, on) { const s = k === 'ArrowLeft' || k === 'a' || k === 'A' ? -1 : k === 'ArrowRight' || k === 'd' || k === 'D' ? 1 : 0; if (!s) return false; if (on) r.dir = s; else if (r.dir === s) r.dir = 0; return true; },
    tick(r, dt) {
      r.beat -= dt; if (r.beat <= 0) { r.v += r.side * (0.28 + r.t * 0.011); r.beat = BEAT; r.side = Math.random() < 0.5 ? -1 : 1; r.hit = 1; K.snd('knock'); }
      r.hit = Math.max(0, (r.hit || 0) - dt * 4); r.v += (2.6 * Math.sin(r.a) + r.dir * 3.4 - r.v * 0.5) * dt; r.a += r.v * dt;
      const fell = Math.abs(r.a) > FALL; if (fell || r.t >= TIME) { const tier = r.t >= TIME ? 3 : r.t >= 18 ? 2 : r.t >= 8 ? 1 : 0; r.end(tier, tier === 3 ? LL('鼓停了，你还站着。', 'The drum has stopped. You\'re still standing.') : LL(`站了 ${r.t.toFixed(1)} 秒。${tier ? '落地也落得挺稳。' : '桩子不会躲，它在等你先慌。'}`, `${r.t.toFixed(1)} seconds. ${tier ? 'A steady landing, too.' : 'The post waits for you to panic first.'}`)); }
    },
    draw(c, r, t) {
      c.fillStyle = d.lin(c, 0, 0, 0, K.H, '#3f2a4a', '#c8683e'); c.fillRect(0, 0, K.W, K.H); d.circ(c, 360, 150, 92); c.fillStyle = 'rgba(255,214,130,0.25)'; c.fill(); d.ell(c, 360, 316, 420, 40); c.fillStyle = '#7a3f2e'; c.fill();
      const k = 1 - r.beat / BEAT; if (r.t > 0 && k > 0.35) { const q = (k - 0.35) / 0.65, x = 360 - r.side * (330 - q * 250); c.globalAlpha = q; c.beginPath(); c.arc(x + r.side * 60, 190, 74, r.side > 0 ? Math.PI * 0.75 : -Math.PI * 0.25, r.side > 0 ? Math.PI * 1.25 : Math.PI * 0.25); c.strokeStyle = '#ffd36a'; c.lineWidth = 7; c.stroke(); d.text(c, LL('咚', 'DOOM'), x, 112, { size: 24, b: 1, col: '#ffe9a8' }); c.globalAlpha = 1; }
      d.rr(c, 342, 196, 36, 118, 6); d.ink(c, d.lin(c, 342, 0, 378, 0, '#c08850', '#6e4428'), 2.4); d.ell(c, 360, 196, 18, 6); d.ink(c, '#e6bd84', 2); for (const y of [222, 228, 268, 274]) d.line(c, [343, y, 377, y], '#f0e2c0', 3);
      c.save(); c.translate(360 + (r.hit || 0) * Math.sin(t * 60) * 3, 196); c.rotate(r.a); c.save(); c.scale(1.7, 1.7); G.drawPlayer(c, 0, 0, { dir: 1, moving: false, t }); c.restore(); G.drawCreature(c, SP, 0, -100, 46, { t, noShadow: true }); c.restore();
      const w = 300, x = 360 - w / 2; d.rr(c, x, 18, w, 12, 6); c.fillStyle = 'rgba(10,8,30,0.6)'; c.fill(); d.rr(c, x + w * 0.32, 18, w * 0.36, 12, 6); c.fillStyle = 'rgba(120,230,170,0.45)'; c.fill(); d.circ(c, 360 + G.clamp(r.a / FALL, -1, 1) * w / 2, 24, 9); d.ink(c, Math.abs(r.a) > FALL * 0.6 ? '#ff7a4a' : '#ffe27a', 2);
      for (const s of [-1, 1]) { c.globalAlpha = r.dir === s ? 1 : 0.35; d.text(c, s < 0 ? '◀' : '▶', 360 + s * 300, 200, { size: 44, col: '#fff3cc' }); } c.globalAlpha = 1;
    },
  });

  // ---------- story ----------
  function talk() {
    const s = K.step(ID);
    if (s === 0) return K.menu(HIM, LL('「甄不退，就是我。报名四十九回，四十九回鼓一响就走人。你笑吧，都笑过了。……趁现在没鼓，跟我过两招？」', '"Standfast, that\'s me. Signed up forty-nine times, and forty-nine times I walked out at the first drumbeat. Go on, laugh, everyone has. …While there\'s no drum, care to trade a few punches?"'), [[LL('过两招', 'Let\'s spar'), bout], [LL('改天', 'Another Day')]]);
    if (s === 1) return K.say([LL(`${HIM}|我那伙计叫${PAL}，一只${G.SPECIES[SP].name}，个头不大，见谁都先行礼。`, `${HIM}|My partner's called ${PAL}. A ${G.SPECIES[SP].name}. Not very big, and bows to everyone it meets.`), LL(`${HIM}|刚才远处试了一声鼓，一转头它就不见了。多半往悬环石谷去了，那边墙厚。`, `${HIM}|They tested a drum way off just now, and when I turned round it was gone. Probably made for Hanging Ring Gorge. The walls are thick there.`)]);
    if (s === 2) return ask();
    if (s === 3) return K.menu(HIM, LL(`${PAL}趴在他脚边，爪尖搭着那根独脚桩。「你带它站一回。它信得过你，你下盘稳。」`, `${PAL} lies at his feet, the tip of one claw resting on the one-legged post. "Take it up there with you once. It trusts you, and you're steady on your feet."`), [[LL('站桩', 'Post Standing'), () => stand(steady)], [LL('等一下', 'Not yet')]]);
    if (s === 4) return K.say([LL(`${HIM}|第五十回，名我报好了。`, `${HIM}|Number fifty. I've signed us up.`), LL(`${HIM}|你在镇鼓大擂等我。别站太前面，我怕我又认得你的脸，不好意思走。`, `${HIM}|Wait for me at the Great Drum Arena. Don't stand too near the front. If I spot your face again, I'll be too embarrassed to leave.`)]);
    return K.say([G.pick([LL(`${HIM}|第五十一回，我们撑过了一整段。然后一起去喝水，它喝得比我多。`, `${HIM}|Fifty-first time, we lasted a whole round. Then we went for a drink of water. It drank more than I did.`), LL(`${HIM}|有人问我改不改名。改什么，我本来就没退过。`, `${HIM}|People ask if I'm going to change my name. To what? I never did back down.`), LL(`${HIM}|${PAL}现在听见鼓，先摸一下自己胸口，再看我一眼。`, `${HIM}|When ${PAL} hears a drum now, it touches its own chest first, then looks over at me.`)])]);
  }
  function bout() {
    const w = K.world('agon_1'), mk = (sp, lv) => { const m = G.makeMon(sp, lv); m.atkMul = 0.85; return m; };
    G.startBattle({ kind: 'trainer', foes: [mk('brawl_1b', 46), mk('brawl_2b', 47)], name: HIM, canCatch: false, canRun: true, backdrop: w && w.area.backdrop, onEnd: (r) => {
      if (!r || !r.win || K.step(ID)) return; K.go(ID, 1);
      setTimeout(() => { if (K.world('agon_1')) K.say([LL(`${HIM}|痛快！你看，没有鼓，我能打。`, `${HIM}|That was good! See? Take away the drum and I can fight.`), LL('他说得没错。他的拳又稳又准，一步也没有往后让。这不像一个会逃跑的人。', 'He\'s right. His punches were steady and true, and he never gave a step. This isn\'t a man who runs.'), LL('远处的镇鼓大擂试了一声鼓。咚。', 'Far off, the Great Drum Arena tests a single beat. Doom.'), LL(`他脸色一变，第一眼看的不是鼓，是自己身后。身后空空的。`, 'The color leaves his face. The first thing he looks at isn\'t the drum. It\'s the ground behind him. There\'s nobody there.'), LL(`${HIM}|${PAL}？……坏了，又钻哪儿去了。你往悬环石谷帮我找找，它胆子小，别喊它。`, `${HIM}|${PAL}? …Oh no. Where's it squeezed itself in this time? Have a look round Hanging Ring Gorge for me. It's timid, so don't call out to it.`)]); }, 60);
    } });
  }
  const find = () => { if (K.step(ID) !== 1) return; K.sfx('open'); K.say([LL(`石环底下的阴影里，缩着一只${G.SPECIES[SP].name}，两只螯紧紧抱着自己的脑袋。`, `In the shadow under the stone ring, a ${G.SPECIES[SP].name} is curled up small, both claws clamped around its own head.`), LL('你没有喊它，在它旁边坐下来。', 'You don\'t call out. You sit down beside it.'), LL('隔着一臂远，你听见了它的心跳。咚咚咚咚咚，快得连成一片，全在追远处那面鼓。', 'From an arm\'s length away you can hear its heart. Doom-doom-doom-doom, so fast the beats run together, all of them chasing that distant drum.'), LL('过了很久，它挪过来一点，把一根红布条推到你手边。是甄不退头带上的料子，打着结，洗得发白。', 'After a long while it shuffles a little closer and pushes a strip of red cloth toward your hand. It\'s the same cloth as Standfast\'s headband, knotted, washed almost white.'), LL('布条上密密麻麻全是墨点。你数了数，四十九个。', 'The strip is crowded with dots of ink. You count them. Forty-nine.'), LL('最后一个墨点旁边写着一行很小的字：「今天也没让它看出来。」', 'Beside the last dot, in very small writing: "Didn\'t let it catch on today, either."'), LL('（回崖畔练武台，问问甄不退。）', '(Go back to the Cliffside Terrace and ask Standfast.)')], () => K.go(ID, 2)); };
  const ask = () => K.say([LL(`${G.S.name}|怕鼓的不是你。`, `${G.S.name}|You're not the one who's afraid of the drum.`), LL('他一愣，回头看了看，确定没有别人，才压低了声音。', 'He goes still. He looks behind him, makes sure there\'s no one there, and only then lowers his voice.'), LL(`${HIM}|……你小点声，别让它听见。`, `${HIM}|…Not so loud. Don't let it hear.`), LL(`${HIM}|头一回上台，鼓一响，我手搭在它背上，它的心跳得像要从壳里蹦出来。我说，哎哟我肚子疼，走了走了。`, `${HIM}|Our first time up there, the drum went, and I had my hand on its back. Its heart was going like it would jump right out of the shell. So I said, ow, my stomach, come on, we're leaving.`), LL(`${HIM}|后来每回我都有个说法。腿抽筋，忘了吃饭，锅没关火。大家笑我，我就跟着笑。它看我笑，就不抖了。`, `${HIM}|After that I had a reason every time. Leg cramp. Forgot to eat. Left the stove on. Everyone laughed at me, so I laughed too. When it saw me laughing, it stopped shaking.`), LL(`${G.S.name}|四十九回，都这么走的？`, `${G.S.name}|All forty-nine times?`), LL(`${HIM}|它要是知道是为了它，该多难受。它一直以为是我胆小，还拿螯拍我的背，安慰我。`, `${HIM}|If it knew it was for its sake, think how bad it would feel. It's always thought I was the timid one. It pats my back with its claw to cheer me up.`), LL(`${PAL}不知什么时候回来了。它站在他身后，把头轻轻抵在他的小腿上。`, `${PAL} is back; you don't know since when. It stands behind him and rests its head, very lightly, against his calf.`), LL(`${HIM}|……你听见了？多久了？`, `${HIM}|…You heard? How long have you been there?`), LL(`它抬起一只螯，指了指那根独脚桩，又指了指你。`, 'It lifts one claw and points at the one-legged post, then at you.'), LL(`${HIM}|它想练。你带它站一回吧，鼓声我来敲，我轻点。`, `${HIM}|It wants to practice. Take it up there once, will you? I'll do the drum. I'll go easy.`)], () => K.go(ID, 3));
  const steady = () => { K.go(ID, 4); K.say([LL(`你落地的时候，${PAL}还趴在你头盔上，没有抱脑袋。`, `When you land, ${PAL} is still lying on top of your helmet. It isn't holding its head.`), LL('它把一只螯按在自己胸口，听了一会儿，又按在你胸口，听了一会儿。', 'It lays one claw on its own chest and listens for a while, then lays it on yours, and listens for a while.'), LL('鼓是鼓，心是心。它好像分清楚了。', 'The drum is the drum, and a heart is a heart. It seems to have told the two apart.'), LL(`${HIM}|好。好！我这就去报第五十回。`, `${HIM}|Good. Good! I'm off to sign up for number fifty.`), LL('（去镇鼓大擂。）', '(Go to the Great Drum Arena.)')]); };
  const ring = () => {
    if (K.step(ID) !== 4) return K.say([LL(`${HIM}|打不打得过，那是后头的事。先把鼓听完。`, `${HIM}|Whether we can win is a question for later. First we hear the drum out.`)]);
    K.sfx('open'); K.say([LL(`${HIM}|来了啊。……看台上好像有人在笑。`, `${HIM}|You came. …I think somebody in the stands is laughing.`), LL(`${HIM}|没事，我习惯了。`, `${HIM}|It's fine. I'm used to it.`), LL(`鼓响了。咚。${PAL}浑身一抖。`, `The drum sounds. Doom. ${PAL} shudders from head to tail.`), LL(`他没有说肚子疼。他蹲下来，把手放在它背上：「我在呢。你听你自己的，我听我自己的。」`, 'He doesn\'t say his stomach hurts. He crouches and puts a hand on its back. "I\'m here. You listen to yours, and I\'ll listen to mine."'), LL('咚。咚。', 'Doom. Doom.'), LL('它把螯按在胸口。一下，两下。抖得没那么厉害了。', 'It lays a claw against its chest. Once. Twice. The shaking eases a little.'), LL('看台上的笑声不知什么时候停了。擂鼓之王把鼓点放得很慢，慢得像在等谁跟上。', 'At some point the laughter in the stands has stopped. The King of Drums is beating very slowly, as slowly as if waiting for someone to catch up.'), LL('一整段鼓敲完，场上那一人一虾，还站在原来的地方，一步也没退。', 'The drum plays out its whole round. Down in the ring, one man and one shrimp are standing where they started. Not a single step back.'), LL(`${HIM}|……完了？这就完了？我都没想好完了以后干什么。`, `${HIM}|…That's it? It's over? I never worked out what to do after.`), LL('看台上不知谁喊了一声：「喝水去啊！」', 'Someone up in the stands shouts, "Go and get a drink of water!"'), LL('台子后头有一眼泉。他们两个趴在边上，喝了很久。', 'There\'s a spring behind the stage. The two of them lie at its edge and drink for a long time.'), LL(`${HIM}|真甜。早知道是这个味儿，我第一回就该憋住。给，你也带上几壶。`, `${HIM}|So sweet. If I'd known it tasted like this, I'd have toughed it out the first time. Here, take a few flasks with you.`)], () => { G.addItem('pl_spring', 3); K.go(ID, 5); K.sfx('win'); G.ui.toast(LL('得到 擂台泉水×3。以后可以去崖畔练武台的独脚桩站桩。', 'Received Arena Spring Water ×3. From now on you can stand on the one-legged post at the Cliffside Terrace.'), 3600); });
  };

  K.log(ID, LL('四十九次', 'Forty-Nine Times'), [LL('砺锋星·崖畔练武台：有位拳手报名四十九回，次次鼓一响就走。去会会他。', 'Agon · Cliffside Terrace: a boxer has signed up forty-nine times and walked out at the first drumbeat every time. Go and meet him.'), LL('去悬环石谷，找甄不退的伙伴小怵。', 'Go to Hanging Ring Gorge and find Standfast\'s partner, Jitters.'), LL('回崖畔练武台，问问甄不退那四十九个墨点。', 'Return to the Cliffside Terrace and ask Standfast about the forty-nine ink dots.'), LL('带小怵在独脚桩上站一回，站过 8 秒就行。', 'Take Jitters up on the one-legged post. Staying on past 8 seconds is enough.'), LL('去镇鼓大擂，看甄不退的第五十回。', 'Go to the Great Drum Arena and see Standfast\'s fiftieth time.'), LL('鼓停了，他们两个还站着。', 'The drum has stopped, and the two of them are still standing.')], { coins: 3000, items: { potion3: 1, notes: 1 } }, ['m_boss_aeris']);

  G.worldExt.push((pid, aid) => {
    if (pid !== ID || !G.S.started) return [];
    const s = K.step(ID), out = [];
    if (aid === 'agon_1') {
      if (s !== 4) out.push(K.ent('a_him', ...POS.him, 26, 74, HIM, s === 0 || s === 2 || s === 3 ? '!' : null, (c, t) => { drawHim(c, t); if (s === 3 || s === 5) { c.translate(-38, 6); G.drawCreature(c, SP, 0, 0, 36, { t }); } }, talk));
      if (s >= 3) out.push(K.ent('a_post', ...POS.post, 18, 46, LL('独脚桩', 'One-Legged Post'), null, drawPost, () => stand(K.step(ID) === 3 ? steady : null)));
    }
    if (aid === 'agon_2' && s === 1) out.push(K.ent('a_pal', ...POS.pal, 26, 56, LL('石环下的影子', 'Shadow Under the Ring'), '?', pal(true), find));
    if (aid === 'agon_3' && s >= 4) { if (s === 4) out.push(K.ent('a_ring', ...POS.ring, 26, 74, HIM, '!', (c, t) => { drawHim(c, t); c.translate(-38, 6); G.drawCreature(c, SP, 0, 0, 36, { t }); }, ring)); else out.push(K.ent('a_spring', ...POS.spring, 25, 30, LL('台后的泉', 'Spring Behind the Stage'), null, drawSpring, () => K.say([G.pick([LL('水很甜。石沿上放着两只木碗，一大一小。', 'The water is very sweet. Two wooden bowls sit on the stone rim, one big and one small.'), LL('泉水里映着擂台的旗子，风一吹，全都碎了，又慢慢合上。', 'The arena flags are mirrored in the spring. The wind blows and they all break apart, then slowly come together again.')])]))); }
    return out;
  });
})();
