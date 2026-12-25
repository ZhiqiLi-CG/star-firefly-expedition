// 传说支线「钟潮」: the old bell keeper of 澜海星, three tide chimes, a lightning-charged bell tongue, a pane of living glass,
// and the creature that was the first bell. Needs js/data_legend_bell.js. State: G.S.flags.lg_bell_* (missing = not started).
//   lg_bell_step  0 not met · 1 chimes · 2 report · 3 fetch the tongue (volta_3) · 4 hang it (marea_3, bolt creature + battle)
//                 5 glass ingredients (aeris_1) · 6 glass cooling (3 won battles) · 7 encounter (marea_3) · 8 caught · 9 epilogue heard
//   lg_bell_seq   chimes struck in order so far · lg_bell_miss wrong orders · lg_bell_cool battles won while the glass cools
//   lg_bell_back  time (ms) at which the creature surfaces again after a lost / fled / won battle
(function () {
  const G = window.G, TAU = Math.PI * 2, INK = '#1c2440';
  const KEEPER = LL('守钟人 更婆', 'Bellkeeper Granny Knell'), BLOWER = LL('吹砂人 一苇', 'Glassblower Rush'), COOL = 3;
  const COST = { ore_gale: 3, ore_flame: 2 };
  const AWAY = { ko: 180000, flee: 40000 }; // ms until it surfaces again

  Object.assign(G.ITEMS, {
    lg_bell_score: { name: LL('旧潮谱', 'Old Tide Score'), kind: 'story', desc: LL('更婆给的半张潮谱：「月亮低头，先照见最深处；水吃了一惊，一口气跑上岸；退潮路上，才想起去看花。」', 'Half a tide score from Granny Knell: "The moon bows, and lights the deepest place first. The water takes fright and runs all the way ashore. Only on the ebb home does it think to visit the flowers."') },
    lg_bell_tongue: { name: LL('引雷铜舌', 'Thunder Clapper'), kind: 'story', desc: LL('从雷鸣塔顶的旧桅杆上摘下的铜钟舌，里头还存着三道雷。', 'A bronze clapper taken from the old mast on Thunder Spire. Three bolts of lightning are still stored inside.') },
    lg_bell_shard: { name: LL('琉璃碎片', 'Glass Shard'), kind: 'story', desc: LL('从海沟里漂上来的一片活玻璃，贴着耳朵能听见很轻的潮声。', 'A piece of living glass that drifted up from the trench. Hold it to your ear and you hear a very faint tide.') },
    lg_bell_glass: { name: LL('活琉璃', 'Living Glass'), kind: 'story', desc: LL('一苇吹出来的薄片，碰到水会自己慢慢长。正好补一道裂缝。', 'A thin pane blown by Rush. It grows by itself, slowly, when it touches water. Just right for mending a crack.') },
  });

  const CHIMES = {
    deep: { area: 'marea_3', name: LL('渊钟', 'Abyss Bell'), x: 178, y: 392, hue: '#8fb8ff', f: 196, says: LL('钟背上刻着一弯月牙，字磨得只剩一行：「月光落在我背上，我就先开口。」', 'A crescent moon is carved on the bell\'s back, and only one line of writing is left: "When moonlight falls on my back, I speak first."'), hit: LL('低低一声，像有人在水底翻了个身。沟里的水往下沉了一寸。', 'One low note, like somebody turning over at the bottom of the sea. The water in the trench sinks an inch.') },
    sand: { area: 'marea_1', name: LL('沙钟', 'Sand Bell'), x: 640, y: 402, hue: '#ffd98a', f: 294, says: LL('钟身缠着旧渔网，边上刻着：「水追着响声来。别让我第一个喊。」', 'An old fishing net is wound around the bell. Carved along the rim: "The water comes chasing the sound. Don\'t let me call out first."'), hit: LL('亮亮的一声。浪头像听懂了，唰地扑上沙滩，又停在你脚边。', 'A bright note. The waves seem to understand: they rush up the sand and stop at your feet.') },
    coral: { area: 'marea_2', name: LL('花钟', 'Flower Bell'), x: 484, y: 462, hue: '#ff9fc0', f: 392, says: LL('钟沿长满了细小的珊瑚，底下刻着：「我不急。等水回头，花才开。」', 'Tiny corals crowd the rim. Carved underneath: "I\'m in no hurry. The flowers open when the water turns back."'), hit: LL('最后一声轻得像花苞裂开。整片珊瑚一齐亮了。', 'The last note is as soft as a bud splitting open. The whole reef lights up at once.') },
  };
  const ORDER = ['deep', 'sand', 'coral'];

  // ---------- state ----------
  const F = () => (G.S && G.S.flags) || {};
  const num = (k) => Math.max(0, Math.floor(+F()['lg_bell_' + k] || 0));
  const put = (k, v) => { F()['lg_bell_' + k] = v; };
  const step = () => num('step');
  const opened = () => !!F().boss_marea;
  function setStep(n) {
    put('step', n); G.emit('flag', { flag: 'lg_bell_step' });
    G.save(); if (G.hud && G.hud.refresh) G.hud.refresh();
  }
  const have = (id) => G.itemCount(id) > 0;
  const take = (id) => { if (have(id)) G.addItem(id, -G.itemCount(id)); };
  const missing = () => Object.keys(COST).filter((id) => G.itemCount(id) < COST[id]).map((id) => `${G.ITEMS[id].name} ${G.itemCount(id)}/${COST[id]}`);
  const boltMate = () => (G.S.team || []).find((m) => m.hp > 0 && G.SPECIES[m.sp] && G.SPECIES[m.sp].el.includes('bolt'));
  (G.needMon = G.needMon || []).push(() => (step() === 4 ? [(m) => G.SPECIES[m.sp].el.includes('bolt')] : [])); // must not be released, see js/panels.js
  const bellMate = () => (G.S.team || []).find((m) => m.sp === 'legend_bell');
  function waitMs() { // a clock that was turned back must never lock the creature away
    const d = (+F().lg_bell_back || 0) - Date.now();
    return d > 0 ? Math.min(d, AWAY.ko) : 0;
  }
  const waitText = (ms) => (ms >= 60000 ? LL(`大约还要 ${Math.ceil(ms / 60000)} 分钟`, `about ${Math.ceil(ms / 60000)} min to go`) : LL('就快上来了', 'it will be up any moment'));
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* no sound */ } };

  // a struck bell: a few inharmonic partials, dull = damped and out of tune
  let ac = null;
  function ring(f, dull) {
    if (!G.S.sound) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; ac = ac || new AC();
      if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime, len = dull ? 0.35 : 2.6;
      [[1, 0.2], [2.01, 0.1], [2.76, 0.08], [5.4, 0.03]].forEach(([m, v]) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = f * m * (dull ? 0.94 : 1); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len / Math.sqrt(m)); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + len + 0.1);
      });
    } catch (e) { /* no sound */ }
  }

  // dialogue that waits until the screen is free (after a battle or a level-up panel)
  function say(lines, speaker, onDone) {
    let n = 0;
    const go = () => {
      if (G.sceneName === 'battle' || (G.ui.isBlocking && G.ui.isBlocking())) { if (n++ < 600) setTimeout(go, 200); return; }
      G.ui.dialog(lines, { speaker, onDone });
    };
    go();
  }
  const K = (t) => ({ s: KEEPER, t }), B = (t) => ({ s: BLOWER, t }), N = (t) => ({ s: '', t }), ME = (t) => ({ s: '{name}', t });
  const meFix = (ls) => ls.map((l) => (l.s === '{name}' ? { s: G.S.name || LL('巡航员', 'Wayfarer'), t: l.t } : l));
  const talk = (ls, onDone) => { say(meFix(ls), '', onDone); G.emit('talk', { npc: step() >= 5 && G.sceneParams && G.sceneParams.planet === 'aeris' ? 'lg_bell_blower' : 'lg_bell_keeper' }); };

  // ---------- 更婆 (marea_1) ----------
  function keeperClick() {
    const s = step();
    if (s === 0) {
      talk([
        K(LL('大点声。敲了六十年钟，左边这只耳朵早送给海了。', 'Speak up. Sixty years of ringing bells; the left ear went to the sea long ago.')),
        K(LL('……哦，是你把沟里那位唱歌的哄安静了。怪不得。', "…Oh. You're the one who got the singer in the trench to settle down. That explains it.")),
        ME(LL('怪不得什么？', 'Explains what?')),
        K(LL('怪不得我听见了。它一停，底下还有个声音。慢，沉，隔很久才一下。', "Why I heard it. When the singing stops, there's another sound underneath. Slow, heavy, a long wait between strokes.")),
        K(LL('我奶奶说，头一口钟不是人铸的，是人照着海里一口活的钟，偷偷学的。我一直当她哄小孩。', 'My grandmother used to say nobody cast the first bell. People copied it, on the sly, from a living bell in the sea. I always took it for a bedtime story.')),
        K(LL('滩上、珊瑚丛、海沟边，各有一口潮钟。敲对了次序，它就该应一声。', "There's a tide bell on the beach, one in the coral, one by the trench. Ring them in the right order and it ought to answer.")),
        K(LL('次序在这半张潮谱上。另外半张？被我拿去包鱼了。', "The order's on this half of the tide score. The other half? I wrapped a fish in it.")),
        N(LL('得到了「旧潮谱」。', 'You got the Old Tide Score.')),
      ], () => { if (step() === 0) { G.addItem('lg_bell_score', 1); sfx('coin'); setStep(1); } });
    } else if (s === 1) {
      const n = num('miss');
      const l = [K(LL('月亮低头，先照见最深处；水吃了一惊，一口气跑上岸；退潮路上，才想起去看花。', 'The moon bows, and lights the deepest place first. The water takes fright and runs all the way ashore. Only on the ebb home does it think to visit the flowers.')), K(LL('三口钟，一句一口。钟上也刻了字，凑近了看。', "Three bells, one line each. There's writing on the bells, too. Get up close."))];
      if (n >= 2) l.push(K(LL('还敲不对？唉。最深的是沟，水跑上来的是滩，花嘛……你自己说，哪儿有花？', 'Still not right? Dear me. The deepest place is the trench, the water runs up the beach, and as for flowers… you tell me, where are there flowers?')));
      talk(l);
    } else if (s === 2) {
      talk([
        K(LL('我听见了！两只耳朵都听见了！', 'I heard it! With both ears!')),
        K(LL('……可是不对。闷的，像隔着棉被敲。', "…But it's not right. Muffled, like a bell rung under a quilt.")),
        ME(LL('它病了？', 'Is it ill?')),
        K(LL('钟没了舌头就是这个声。活钟的舌头不是铜，是雷。它那道雷，怕是快灭了。', "That's how a bell sounds without its tongue. A living bell's tongue isn't bronze, it's lightning. And I'm afraid its lightning is nearly out.")),
        K(LL('老辈人在霆云星的塔顶留过一根引雷铜舌，挂在旧桅杆上，喂了几百年的闪电。', "The old folk left a Thunder Clapper at the top of the spire on Volta. It's been hanging from an old mast, fed on lightning, for some hundreds of years.")),
        K(LL('去「雷鸣塔顶」把它摘回来。记住，雷落下来那一下才烫手，也只有那一下它肯松。', "Go to Thunder Spire and bring it back. Mind you, it only burns at the instant the lightning lands, and that's the only instant it will let go.")),
      ], () => { if (step() === 2) setStep(3); });
    } else if (s === 3) talk([K(LL('霆云星，雷鸣塔顶，旧桅杆。', 'Volta. Thunder Spire. The old mast.')), K(LL('我？我恐高。你当守钟人为什么挑海边。', "Me? I can't stand heights. Why do you think I keep bells at the seaside?"))]);
    else if (s === 4) {
      talk([K(LL('嚯，真烫。好舌头。', "Whew, that's hot. A fine clapper.")), K(LL('可铜一进海水，雷就散了。得有只雷系的星灵守在旁边，一口一口喂着它。', "But bronze loses its lightning the moment it's in the sea. It needs a Bolt Lumen beside it, feeding it sip by sip.")), K(boltMate() ? LL('你队里那只就行。去沟边，挂到渊钟底下。', 'The one on your team will do. Go to the trench and hang it under the Abyss Bell.') : LL('你队里现在没有。带一只能站着的雷系星灵，再去沟边找渊钟。', "You haven't got one with you. Bring a Bolt Lumen that can still stand, then go find the Abyss Bell by the trench."))]);
    } else if (s === 5) {
      talk(have('lg_bell_shard') ? [
        K(LL('让我摸摸……这不是玻璃。玻璃不会自己找水。', "Let me feel… This isn't glass. Glass doesn't go looking for water.")),
        K(LL('穹风星的「云阶码头」有个吹砂子的年轻人，叫一苇。他师父的师父，给我们家补过钟。', "There's a young fellow who blows sand at Cloudstep Dock on Aeria. Name of Rush. His master's master once mended a bell for my family.")),
        K(LL('去问问他。就说更婆说的，他欠我一条鱼。', 'Go and ask him. Tell him Granny Knell sent you, and he owes me a fish.')),
      ] : [K(LL('去穹风星云阶码头，找一苇。', 'Cloudstep Dock, on Aeria. Look for Rush.'))]);
    } else if (s === 6) talk([K(LL('玻璃没凉？那就等。', "Glass hasn't cooled? Then wait.")), K(LL('海等了几百年，不差你这几场架。', 'The sea has waited hundreds of years. It can wait for a few of your scraps.'))]);
    else if (s === 7) {
      talk([K(LL('东西齐了？那别在我这儿站着。', "Got everything? Then don't stand around here with me.")), K(LL('去沟边敲渊钟。敲一下，然后别说话。', "Go to the trench and ring the Abyss Bell. Once. Then don't say a word.")), K(LL('它要是想试试你，你就让它试。输了也不要紧，潮会退，也会再来。', 'If it wants to test you, let it. Losing is no matter. The tide goes out, and it comes back.'))]);
    } else if (s === 8) {
      talk([
        K(LL('不用讲。今早的潮，一息不差。', "No need to tell me. This morning's tide was right on the beat.")),
        K(LL('我坐在这儿听了整整一个钟头。六十年，头一回没有东西要我去敲。', 'I sat here and listened for a whole hour. First time in sixty years there was nothing I had to go and ring.')),
        ME(LL('它不在海里了，潮还会准吗？', "It isn't in the sea anymore. Will the tide still keep time?")),
        K(LL('它定的是拍子。拍子起好了，海自己会数。', 'It sets the beat. Once the beat is set, the sea can count for itself.')),
        K(LL('哪天乱了，你带它回来，敲三下。这三口钟认得它。', 'If it ever slips, bring it back and ring three times. These three bells know it.')),
        K(LL('槌子我收了。这些你拿着，是我攒着换新槌子的。', "I've put the mallet away. Here, take this. I was saving it for a new one.")),
      ], () => { if (step() === 8) { sfx('win'); setStep(9); } });
    } else talk([G.pick([K(LL('今天的潮？准。我现在专心钓鱼。', "Today's tide? On time. I'm giving my full attention to fishing now.")), K(LL('带它来看过沙钟没有？钟会自己响，像狗见了主人。', 'Have you brought it to see the Sand Bell yet? It rings by itself, like a dog when its master comes home.')), K(LL('左边耳朵好像又能听见一点了。大概是海还我的。', 'I think the left ear is hearing a little again. The sea must be giving it back.'))])]);
  }

  // ---------- the three chimes ----------
  const swing = {}; // chime id → time of the last stroke
  function strike(id) {
    const c = CHIMES[id], s = num('seq');
    swing[id] = G.t;
    if (id === ORDER[s]) {
      put('seq', s + 1); ring(c.f);
      if (s + 1 < ORDER.length) { G.save(); if (G.quests.evaluate) G.quests.evaluate(); say([N(c.hit), N(LL(`（潮谱的第 ${'一二三'[s]} 句，对上了。）`, `(That matches the ${['first', 'second', 'third'][s]} line of the tide score.)`))]); return; }
      say([N(c.hit), N(LL('海面忽然静了。很久，很久。', 'The sea falls silent. For a long, long while.')), N(LL('——当。', '—Dong.')), N(LL('从很深的地方传来一声回响，哑哑的，像隔着一层棉被。', 'An echo comes from somewhere very deep, dull, as if through a quilt.')), N(LL('回贝壳栈桥告诉更婆吧。', 'Go back to Seashell Pier and tell Granny Knell.'))], '', () => { take('lg_bell_score'); if (step() === 1) setStep(2); });
      return;
    }
    ring(c.f, true); put('miss', num('miss') + 1); put('seq', id === ORDER[0] ? 1 : 0); G.save();
    say([N(id === ORDER[0] ? LL('次序乱了，前面的声音都散进浪里。好在这一声「渊钟」本就该是第一声。', 'Out of order. The earlier notes scatter into the waves. Luckily, the Abyss Bell is the one that should come first anyway.') : LL('钟声闷闷地滚出去，被浪一口吞掉。次序不对，得从头敲起。', "The note rolls out dull and a wave swallows it whole. Wrong order; you'll have to start again."))]);
  }
  function chimeClick(id) {
    const c = CHIMES[id], s = step();
    if (s === 1) {
      const el = G.ui.el, line = (t) => el('p', { style: 'margin:4px 0;line-height:1.8;text-align:center', text: t });
      const n = num('seq');
      G.ui.modal({
        title: c.name, compact: true,
        body: el('div', {}, [line(c.says), el('div', { style: 'margin:10px 0;padding:8px 10px;border-radius:10px;background:rgba(120,220,255,.08);font-size:14px' }, [
          line(LL('旧潮谱', 'Old Tide Score')), line(LL('月亮低头，先照见最深处；', 'The moon bows, and lights the deepest place first.')), line(LL('水吃了一惊，一口气跑上岸；', 'The water takes fright and runs all the way ashore.')), line(LL('退潮路上，才想起去看花。', 'Only on the ebb home does it think to visit the flowers.'))]),
        line(n ? LL(`已经对上 ${n} 声`, `${n} in the right order so far`) : LL('还没有钟声留在海面上', 'No notes linger on the water yet'))]),
        buttons: [{ label: LL('先不敲', 'Not Yet') }, { label: LL('敲钟', 'Ring'), primary: true, onClick: (close) => { close(); strike(id); } }],
      });
      return;
    }
    swing[id] = G.t;
    if (id === 'deep' && s === 4) { hangTongue(); return; }
    if (id === 'deep' && s === 7) { ring(c.f); callUp(); return; }
    ring(c.f);
    if (s >= 8 && bellMate()) {
      G.healAll(); G.emit('heal', {}); sfx('heal'); if (G.hud.refresh) G.hud.refresh();
      G.ui.toast(LL('钟潮水母轻轻应了一声，潮声漫过全队：体力恢复了！', 'Tidebell answers softly, and the sound of the tide washes over your team. HP restored!'), 3000); return;
    }
    G.ui.toast(s >= 8 ? LL('钟声稳稳地传出去，潮水应着它涨了一寸。', 'The note carries out, steady, and the tide rises an inch in answer.') : LL('余音在水面上走了一圈，又回来了。', 'The note takes a turn around the water and comes back.'), 2600);
  }

  // ---------- step 3: the old mast on the thunder tower, a small timing game ----------
  function mastClick() {
    if (step() !== 3) return;
    say([N(LL('一根歪歪的旧桅杆，顶上吊着一枚铜钟舌，被闪电烤得发亮。', 'A crooked old mast. A bronze clapper hangs from the top, baked bright by lightning.')), N(LL('电圈收拢到铜舌上的一瞬间，它才会松一扣。要松开三扣。', 'It loosens one notch only at the instant the ring of current closes on it. There are three notches.'))], '', timing);
  }
  function timing() {
    const el = G.ui.el, W = 380, H = 200, PERIOD = 1.7, HIT = 0.8, TOL = 0.1;
    const cv = el('canvas', { width: W * 2, height: H * 2, style: `width:${W}px;height:${H}px;display:block;margin:0 auto;border-radius:12px` });
    const note = el('p', { style: 'margin:8px 0 0;text-align:center;min-height:22px', text: LL('电圈与铜舌重合时，按「摘！」', 'Press "Grab!" when the ring meets the clapper') });
    const x = cv.getContext('2d'); let got = 0, t0 = performance.now(), on = true, flash = 0, bad = 0, done = false;
    const phase = () => (((performance.now() - t0) / 1000) % PERIOD) / PERIOD;
    const grab = () => {
      if (done) return;
      const p = phase();
      if (Math.abs(p - HIT) <= TOL) {
        got++; flash = 1; sfx('crit'); note.textContent = ['', LL('咔。松了一扣。', 'Click. One notch loose.'), LL('咔。还差最后一扣！', 'Click. One more to go!'), LL('松了！', "It's free!")][got]; t0 = performance.now();
        if (got >= 3) { done = true; setTimeout(() => { m.close(); gotTongue(); }, 650); }
      } else { bad = 1; sfx('error'); note.textContent = p < HIT ? LL('太早了，铜舌还是凉的，纹丝不动。', "Too early. The clapper is still cold and won't budge.") : LL('晚了一步，雷已经走了，手上一麻。', 'Too late. The lightning is gone, and your hand is numb.'); }
    };
    const m = G.ui.modal({ title: LL('摘下铜舌', 'Take Down the Clapper'), body: el('div', {}, [cv, note]), buttons: [{ label: LL('改天再来', 'Come Back Later') }, { label: LL('摘！', 'Grab!'), primary: true, onClick: grab }], onClose: () => { on = false; } });
    const tick = () => {
      if (!on || !cv.isConnected) return;
      const p = phase(), cx = W / 2, cy = 108; flash *= 0.92; bad *= 0.9;
      x.setTransform(2, 0, 0, 2, 0, 0);
      x.fillStyle = '#141b3c'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#263064'; for (const [a, b, r] of [[40, 30, 40], [110, 12, 46], [200, 16, 52], [300, 10, 50], [362, 34, 36]]) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); }
      if (flash > 0.05) { x.fillStyle = `rgba(255,240,170,${flash * 0.5})`; x.fillRect(0, 0, W, H); }
      x.strokeStyle = '#6a4d38'; x.lineWidth = 9; x.beginPath(); x.moveTo(cx - 120, 56); x.lineTo(cx + 40, 50); x.stroke();
      x.save(); x.translate(cx + (bad > 0.05 ? Math.sin(p * 90) * 4 * bad : 0), 52); tongue(x, 1.5, Math.abs(p - HIT) <= TOL); x.restore();
      const hot = Math.abs(p - HIT) <= TOL, r = 24 + 86 * (1 - p / HIT);
      x.strokeStyle = 'rgba(255,225,77,.35)'; x.lineWidth = 7; x.beginPath(); x.arc(cx, cy, 24, 0, TAU); x.stroke();
      if (r > 8) { // the closing ring of current, drawn as a jagged circle
        x.strokeStyle = hot ? '#fff6b8' : '#7fd8ff'; x.lineWidth = hot ? 4 : 2.5; x.beginPath();
        for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, q = r + (i % 2 ? 2.5 : -2.5) * (i % 40 ? 1 : 0); x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
        x.stroke();
      }
      for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(W - 62 + i * 20, H - 18, 6, 0, TAU); x.fillStyle = i < got ? '#ffe14d' : '#39457e'; x.fill(); }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function gotTongue() {
    if (step() !== 3) return;
    G.addItem('lg_bell_tongue', 1); sfx('ore'); setStep(4);
    say([N(LL('铜舌落进手里，沉甸甸的，里头有三道雷在打转。', 'The clapper drops into your hand, good and heavy. Three bolts are circling inside.')), N(LL('得到了「引雷铜舌」。', 'You got the Thunder Clapper.')), N(LL('带一只雷系星灵，把它挂到澜海星「深蓝海沟」的渊钟底下。', "Bring a Bolt Lumen and hang it under the Abyss Bell in Marea's Deepblue Trench."))]);
  }

  // ---------- step 4: hang the tongue, hold off the startled shoal ----------
  function hangTongue() {
    const mate = boltMate();
    if (!mate) { say([N(LL('铜舌一碰海风，光就暗下去一截。', 'The moment the sea wind touches the clapper, its light dims.')), N(LL('得有一只能战斗的雷系星灵在队伍里喂着它，不然一下水就散了。', "You need a Bolt Lumen on your team, fit to fight, to feed it. Otherwise the lightning will be gone as soon as it's in the water."))]); return; }
    say(meFix([
      N(LL(`你把铜舌挂到渊钟底下。${G.monName(mate)} 凑过来，把电光一点一点渡给它。`, `You hang the clapper under the Abyss Bell. ${G.monName(mate)} leans in and passes it light, a little at a time.`)),
      N(LL('铜舌亮了。沟底也跟着亮了，像有人在下面点了一盏灯。', 'The clapper lights up. So does the floor of the trench, as if someone down there had lit a lamp.')),
      N(LL('可光也惊动了别的东西。水面底下，黑影正成群地涌过来！', 'But the light has stirred up something else. Dark shapes are swarming in beneath the surface!')),
    ]), '', () => {
      const top = Math.max(...G.S.team.map((m) => m.lv)), lv = G.clamp(top - 2, 29, 44);
      G.startBattle({
        kind: 'trainer', name: LL('受惊的潮群', 'Startled Tide Pack'), canCatch: false, canRun: false, backdrop: backdrop(),
        foes: [G.makeMon('tide_3a', lv - 2), G.makeMon('tide_2b', lv - 1), G.makeMon(lv >= 30 ? 'tide_3b' : 'tide_3a', lv)],
        onEnd: (res) => setTimeout(() => {
          if (!res.win) { say([N(LL('潮群把铜舌撞得叮当乱响，好在没有掉。', "The pack sets the clapper clanging, but thankfully it doesn't fall.")), N(LL('养好精神，再去渊钟那儿守一次吧。', 'Get your strength back, then go stand guard at the Abyss Bell again.'))]); return; }
          if (step() !== 4) return;
          take('lg_bell_tongue'); G.addItem('lg_bell_shard', 1); G.markSeen('legend_bell'); setStep(5);
          ring(98);
          say(meFix([
            N(LL('潮群散了。渊钟自己响了一声。', 'The pack scatters. The Abyss Bell rings once, by itself.')),
            N(LL('水面隆起来，一口青铜色的「钟」慢慢升出海沟。它有眼睛。它在看你。', 'The water swells, and a bronze-colored bell rises slowly out of the trench. It has eyes. It is looking at you.')),
            N(LL('它头顶的琉璃穹顶里，一道细细的雷重新跳了起来。', 'Inside the glass dome on its head, a thin thread of lightning starts to beat again.')),
            N(LL('可穹顶上有一条长长的裂缝。每跳一下，就漏掉一点光。', 'But a long crack runs across the dome. With every beat, a little light leaks out.')),
            N(LL('它晃了晃钟舌，沉了下去。一片碎琉璃漂到你脚边。', 'It sways its clapper and sinks. A shard of glass drifts to your feet.')),
            N(LL('得到了「琉璃碎片」。拿去问问更婆，或者直接去穹风星打听会补琉璃的人。', 'You got the Glass Shard. Ask Granny Knell about it, or go straight to Aeria and look for someone who mends glass.')),
          ]));
        }, 0),
      });
    });
  }
  const backdrop = () => { const a = G.PLANETS.marea.areas[2]; return a.backdrop; };

  // ---------- steps 5-6: 一苇 the glassblower (aeris_1) ----------
  function blowerClick() {
    const s = step();
    if (s === 5) {
      const lack = missing();
      if (!F().lg_bell_met) {
        talk([
          B(LL('别挡风！……好了，这口气吹完了。你说。', "Out of the wind!… All right, that breath's done. Go ahead.")),
          B(LL('更婆？那条鱼我记着呢，记了四年。', "Granny Knell? I haven't forgotten the fish. Four years I haven't forgotten it.")),
          B(LL('这碎片……等等，它在往我水桶那边爬。活琉璃！师父只跟我说过，没让我见过。', "This shard… wait, it's crawling toward my water bucket. Living glass! My master told me about it. He never showed me any.")),
          B(LL('能补。要风磨出来的砂，火里化得开的芯：风蚀羽晶三颗，熔心石两颗。', "I can mend it. I'll need sand ground by the wind and a core that melts in fire: three Windworn Plumes, two Moltheart Stones.")),
          B(LL('前一样这儿满地都是，后一样得去炽岩星捡。', "The first is lying all over the place here. For the second you'll have to go to Ignea.")),
        ], () => { put('met', 1); G.save(); if (!missing().length) offer(); });
      } else if (lack.length) talk([B(LL(`还差：${lack.join('，')}。`, `Still short: ${lack.join(', ')}.`)), B(LL('羽晶就在这颗星球上，熔心石在炽岩星。不急，砂子又不会跑。', "The plumes are on this planet, the Moltheart Stones on Ignea. No rush. Sand doesn't run away."))]);
      else offer();
    } else if (s === 6) {
      const n = num('cool');
      if (n < COOL) talk([B(LL('别碰！看着凉了，里头还是一团火。', "Don't touch! It looks cool, but it's still all fire inside.")), B(LL(`活的东西得听着动静才长得结实。你去打赢几场，它在这儿就能听见。还差 ${COOL - n} 场。`, `A living thing needs some commotion to grow up sturdy. Go win a few battles; it can hear them from here. ${COOL - n} to go.`))]);
      else talk([
        B(LL('凉透了。你听——', 'Cooled right through. Listen—')), N(LL('薄薄的琉璃片里，传出一声极轻的潮响。', 'From inside the thin pane comes the faintest sound of a tide.')),
        B(LL('我吹了十年瓶子，头一回吹出一个会呼吸的。', 'Ten years of blowing bottles, and this is the first one that breathes.')), B(LL('拿去吧。告诉更婆，鱼钱两清。', "Take it. Tell Granny Knell we're even on the fish.")), N(LL('得到了「活琉璃」。去澜海星的深蓝海沟，敲响渊钟。', "You got the Living Glass. Go to Marea's Deepblue Trench and ring the Abyss Bell.")),
      ], () => { if (step() === 6) { take('lg_bell_shard'); G.addItem('lg_bell_glass', 1); sfx('coin'); setStep(7); } });
    } else talk([G.pick([B(LL('风大的时候吹薄的，风小的时候吹厚的。没风的时候？睡觉。', 'Strong wind, I blow thin. Light wind, I blow thick. No wind? I sleep.')), B(LL('听说它现在跟着你走？替我看看那道缝，还亮不亮。', 'I hear it travels with you now. Check that seam for me, would you? See if it still shines.'))])]);
  }
  function offer() {
    G.ui.confirm(LL('把 风蚀羽晶×3、熔心石×2 和琉璃碎片交给一苇？', 'Give Rush 3 Windworn Plumes, 2 Moltheart Stones and the Glass Shard?'), () => {
      if (step() !== 5 || missing().length) return;
      Object.keys(COST).forEach((id) => G.addItem(id, -COST[id]));
      put('cool', 0); setStep(6); sfx('buff');
      talk([N(LL('砂子在风里化成一团橘红的光，碎片一头扎了进去。', 'The sand melts in the wind into a ball of orange light, and the shard dives in headfirst.')), B(LL('成了一半。剩下一半是等它凉，这个我可吹不快。', "That's half of it. The other half is letting it cool, and I can't blow that any faster.")), B(LL(`你去忙你的，赢 ${COOL} 场对战再回来。它喜欢听热闹。`, `Go about your business and come back when you've won ${COOL} battles. It likes to hear a bit of noise.`))]);
    });
  }
  G.on('battleEnd', (d) => {
    if (step() !== 6 || !(d.win || d.caught) || num('cool') >= COOL) return;
    put('cool', num('cool') + 1);
    if (G.quests.evaluate) G.quests.evaluate();
    if (num('cool') >= COOL) setTimeout(() => { if (G.sceneName !== 'battle') G.ui.toast(LL('远远地，你好像听见了一声很轻的潮响。活琉璃凉好了。', 'Far off, you think you hear a very soft tide. The Living Glass has cooled.'), 3600); }, 1500);
  });

  // ---------- step 7: the encounter ----------
  const surfaced = () => step() === 7 && !!F().lg_bell_glass && waitMs() <= 0;
  function callUp() {
    if (!F().lg_bell_glass) {
      say(meFix([
        N(LL('你敲了一下，然后没有说话。', 'You ring once, and then say nothing.')), N(LL('海沟对岸，水无声地分开。它升了上来，比上次更近。', 'Across the trench, the water parts without a sound. It rises, closer than last time.')),
        N(LL('你把活琉璃托在掌心。它低下头，那一片光自己游过去，贴上了裂缝。', 'You hold out the Living Glass on your palm. It lowers its head, and the pane of light swims over by itself and settles on the crack.')),
        N(LL('缝合上了。穹顶里的雷猛地一亮，整片海都看见了。', 'The crack closes. The lightning in the dome flares, and the whole sea sees it.')),
        N(LL('它没有走。它停在对岸，钟舌轻轻摆着，像在等你过去。', "It doesn't leave. It stays on the far side, clapper swaying gently, as if waiting for you to come over.")),
      ]), '', () => { take('lg_bell_glass'); put('glass', 1); put('back', 0); ring(98); G.save(); });
      return;
    }
    const w = waitMs();
    say([N(w > 0 ? LL(`渊钟响过，水底有光闪了一下，又暗下去。它还在换气，${waitText(w)}。`, `The Abyss Bell rings. A light flickers under the water and fades again. It is still catching its breath: ${waitText(w)}.`) : LL('它已经在对岸了。钟舌一摆一摆，在等你。', 'It is already on the far side, clapper swinging to and fro, waiting for you.'))]);
  }
  function meetBell() {
    if (!surfaced()) return;
    say([N(LL('它垂下眼睛看着你。钟身里有雷声在转，不凶，像在问：', 'It lowers its eyes to you. Thunder turns inside the bell, not angry, as if asking:')), N(LL('「你敲得响我吗？」', '"Can you make me ring?"'))], '', () => {
      G.ui.confirm(LL('迎战钟潮水母？（可以收容，也可以撤退。它输了或你走了，过一阵都会再浮上来）', 'Fight Tidebell? (You can befriend it, or run. If it loses or you leave, it will surface again after a while.)'), () => {
        if (!surfaced()) return;
        const mon = G.makeMon('legend_bell', 46); mon.wild = 1; mon.iv = Math.max(mon.iv, 24); mon.defMul = 1.15; mon.hp = G.statsOf(mon).hp;
        G.startBattle({ kind: 'wild', foes: [mon], name: LL('钟潮水母', 'Tidebell'), canCatch: true, canRun: true, backdrop: backdrop(), onEnd: (res) => setTimeout(() => afterBell(res, mon), 0) });
      });
    });
  }
  function afterBell(res, mon) {
    if (step() !== 7) return;
    if (res.caught) {
      delete mon.defMul; delete res.caught.defMul; res.caught.hp = Math.min(res.caught.hp, G.statsOf(res.caught).hp);
      setStep(8); ring(98); setTimeout(() => ring(196), 900);
      say([N(LL('胶囊合上的一瞬间，三口潮钟同时响了。', 'The instant the capsule closes, all three tide bells ring at once.')), N(LL('沟里的水、滩上的水、花丛里的水，一起涨了一寸，又一起退了回去。', 'The water in the trench, on the beach and among the coral rises an inch together, and together draws back.')), N(LL('回贝壳栈桥，去看看更婆。', 'Go back to Seashell Pier and look in on Granny Knell.'))]);
      return;
    }
    put('back', Date.now() + (res.win ? AWAY.ko : AWAY.flee)); G.save();
    say(res.win ? [N(LL('它晃了晃，钟声散成一圈圈水纹，慢慢沉了下去。', 'It sways. The sound of the bell spreads out in ripples, and it slowly sinks.')), N(LL('它没有受重伤，只是累了。过几分钟，它还会浮上来。', "It isn't badly hurt, only tired. It will be up again in a few minutes."))]
      : res.ran ? [N(LL('它没有追，只是轻轻敲了一下自己，像在说：下次。', "It doesn't follow. It only rings itself once, softly, as if to say: next time."))] : [N(LL('最后听见的是一声钟响，低低的，一点也不得意。', 'The last thing you hear is a bell, low, and not the least bit smug.')), N(LL('它还在沟里。养好伤，随时可以再去。', 'It is still in the trench. Mend up, and go back whenever you like.'))]);
  }

  // ---------- drawing ----------
  const inked = (c, fill, lw) => { c.fillStyle = fill; c.fill(); c.strokeStyle = INK; c.lineWidth = lw || 1.6; c.stroke(); };
  const poly = (c, p) => { c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.closePath(); };
  const oval = (c, x, y, a, b, r) => { c.beginPath(); c.ellipse(x, y, a, b, r || 0, 0, TAU); };
  const seg = (c, x0, y0, x1, y1, w, col) => { c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = w + 2.6; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  const glow = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.globalAlpha *= a; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore(); };
  const shadow = (c, w) => { c.fillStyle = 'rgba(10,18,40,.26)'; oval(c, 0, 0, w, 4.5); c.fill(); };
  const at = (c, x, y, f) => { c.save(); c.translate(x, y); c.lineJoin = 'round'; try { f(); } finally { c.restore(); } };

  // the bronze tongue, hanging from (0,0)
  function tongue(c, s, hot) {
    c.save(); c.scale(s, s);
    if (hot) glow(c, 0, 34, 34, '#ffe98a', 0.8);
    c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 12); c.stroke();
    c.beginPath(); c.moveTo(-3, 11); c.lineTo(3, 11); c.quadraticCurveTo(4, 24, 9, 34); c.quadraticCurveTo(10, 46, 0, 47); c.quadraticCurveTo(-10, 46, -9, 34); c.quadraticCurveTo(-4, 24, -3, 11); c.closePath();
    inked(c, hot ? '#ffe14d' : '#c98a3c', 1.8);
    c.strokeStyle = hot ? '#fff8d0' : '#8a5a28'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(2, 22); c.lineTo(-3, 30); c.lineTo(3, 32); c.lineTo(-2, 41); c.stroke();
    c.restore();
  }
  // a tide chime: a curved rib of an old sea beast set in stones, a small bell hanging from its tip
  function chime(c, id, t, lit) {
    const h = CHIMES[id], dt = t - (swing[id] == null ? -99 : swing[id]), a = dt >= 0 && dt < 4 ? Math.sin(dt * 7) * 0.4 * Math.exp(-dt * 0.9) : Math.sin(t * 1.1 + h.x) * 0.03;
    shadow(c, 25);
    c.lineCap = 'round';
    for (const [w, col] of [[9, INK], [6, '#e9e2cf']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(-17, -2); c.bezierCurveTo(-27, -36, -14, -70, 14, -64); c.stroke(); }
    c.strokeStyle = '#b9ad92'; c.lineWidth = 1.4; for (const [x0, y0, x1, y1] of [[-24, -22, -19, -23], [-22, -36, -17, -35], [-16, -50, -12, -47]]) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
    oval(c, -22, -3, 8, 6); inked(c, '#7f8da6'); oval(c, -11, -2, 9, 5); inked(c, '#9aa8bd');
    c.save(); c.translate(11, -62); c.rotate(a);
    if (lit) glow(c, 0, 24, 36, h.hue, 0.55 + 0.2 * Math.sin(t * 3));
    c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 9); c.stroke();
    oval(c, 0, 40, 3.6, 4); inked(c, '#c98a3c', 1.4);
    c.beginPath(); c.moveTo(-5, 9); c.quadraticCurveTo(0, 5, 5, 9); c.quadraticCurveTo(10, 14, 10, 26); c.quadraticCurveTo(11, 33, 15, 37); c.quadraticCurveTo(0, 41, -15, 37); c.quadraticCurveTo(-11, 33, -10, 26); c.quadraticCurveTo(-10, 14, -5, 9); c.closePath();
    inked(c, '#3c8f7c', 1.8);
    c.strokeStyle = lit ? h.hue : '#d3a05a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-11.5, 32); c.quadraticCurveTo(0, 36, 11.5, 32); c.stroke();
    c.fillStyle = lit ? h.hue : '#a9d8c6'; c.strokeStyle = c.fillStyle; // its mark: moon / wave / flower
    if (id === 'deep') { c.beginPath(); c.arc(0, 21, 6, 0.5, 4.2); c.arc(3, 19, 5, 3.9, 0.9, true); c.fill(); }
    else if (id === 'sand') { c.lineWidth = 2; for (const y of [18, 24]) { c.beginPath(); c.moveTo(-6, y); c.quadraticCurveTo(-3, y - 4, 0, y); c.quadraticCurveTo(3, y + 4, 6, y); c.stroke(); } }
    else { for (let i = 0; i < 5; i++) { const q = (i / 5) * TAU - 1.57; c.beginPath(); c.arc(Math.cos(q) * 4, 21 + Math.sin(q) * 4, 2.5, 0, TAU); c.fill(); } }
    c.restore();
    if (id === 'deep' && step() === 4 && dt > 4) glow(c, 11, -34, 26, '#ffe14d', 0.25 + 0.2 * Math.sin(t * 4));
  }
  function drawKeeper(c, t) {
    const b = Math.sin(t * 1.4) * 0.7; shadow(c, 18);
    seg(c, 19, -1, 13, -52, 3, '#8a5f3e'); // her mallet stands upside down as a walking stick
    c.save(); c.translate(12.6, -56); c.rotate(-0.12); c.beginPath(); c.rect(-9, -5.5, 18, 11); inked(c, '#b98a58'); c.fillStyle = '#d95f4a'; c.fillRect(-3, -5, 6, 10); c.restore();
    c.translate(0, b);
    c.beginPath(); c.moveTo(-8, -36); c.lineTo(7, -36); c.quadraticCurveTo(14, -18, 15, 0); c.lineTo(-16, 0); c.quadraticCurveTo(-14, -18, -8, -36); c.closePath(); inked(c, '#34508a');
    c.strokeStyle = '#7fa3d8'; c.lineWidth = 1.6; for (const y of [-6, -12]) { c.beginPath(); for (let x = -13; x <= 12; x += 5) { c.moveTo(x - 2.5, y); c.quadraticCurveTo(x, y - 3.5, x + 2.5, y); } c.stroke(); }
    poly(c, [[-10, -35], [9, -35], [13, -24], [-1, -20], [-14, -24]]); inked(c, '#c9a565'); // straw shoulder cape
    c.strokeStyle = '#97763d'; c.lineWidth = 1; for (const [x0, x1] of [[-6, -9], [-1, -1], [5, 7]]) { c.beginPath(); c.moveTo(x0, -33); c.lineTo(x1, -23); c.stroke(); }
    seg(c, 9, -28, 15, -22, 4, '#34508a'); oval(c, 15.5, -21, 3, 3); inked(c, '#dcae88', 1.3);
    oval(c, 10, -41, 4.6, 5); inked(c, '#e9ebf2', 1.4); // bun
    oval(c, -1, -43, 10, 9.5); inked(c, '#dcae88');
    c.beginPath(); c.moveTo(-11, -46); c.quadraticCurveTo(-1, -40, 9, -47); c.lineTo(9, -51); c.lineTo(-11, -51); c.closePath(); inked(c, '#e9ebf2', 1.2);
    c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-8, -42); c.lineTo(-4.5, -41); c.moveTo(0.5, -41); c.lineTo(4, -42); c.moveTo(-4.5, -36.5); c.quadraticCurveTo(-2, -38, 1, -36.8); c.stroke();
    c.beginPath(); c.moveTo(-22, -47); c.quadraticCurveTo(-8, -55, -2, -65); c.quadraticCurveTo(6, -55, 20, -48); c.quadraticCurveTo(-1, -42, -22, -47); c.closePath(); inked(c, '#dcbc78', 1.8);
    c.strokeStyle = '#a98a4c'; c.lineWidth = 1.1; for (const x of [-12, -3, 7]) { c.beginPath(); c.moveTo(-2, -62); c.lineTo(x, -47); c.stroke(); }
  }
  function drawBlower(c, t) {
    const puff = 0.5 + 0.5 * Math.sin(t * 1.8); shadow(c, 17);
    c.save(); c.translate(-36, 0); shadow(c, 16); // brazier
    seg(c, -9, 0, -6, -14, 2.4, '#59627c'); seg(c, 9, 0, 6, -14, 2.4, '#59627c');
    glow(c, 0, -24, 26, '#ff9a4a', 0.5 + 0.2 * Math.sin(t * 7));
    c.beginPath(); c.moveTo(-8, -20); c.quadraticCurveTo(-9, -31, -3 + Math.sin(t * 6) * 2, -38); c.quadraticCurveTo(0, -31, 3, -34); c.quadraticCurveTo(9, -28, 8, -20); c.closePath(); inked(c, '#ff9a3c', 1.4);
    c.beginPath(); c.moveTo(-14, -21); c.lineTo(14, -21); c.quadraticCurveTo(11, -10, 0, -10); c.quadraticCurveTo(-11, -10, -14, -21); c.closePath(); inked(c, '#59627c'); c.restore();
    seg(c, -4, -2, -4, -16, 5, '#3b4668'); seg(c, 5, -2, 5, -16, 5, '#3b4668');
    c.beginPath(); c.moveTo(-9, -42); c.lineTo(8, -42); c.lineTo(11, -13); c.lineTo(-11, -13); c.closePath(); inked(c, '#efe6d6');
    c.beginPath(); c.moveTo(-6, -36); c.lineTo(6, -36); c.lineTo(9, -10); c.lineTo(-9, -10); c.closePath(); inked(c, '#a4573b', 1.4);
    // scarf in the wind
    c.beginPath(); c.moveTo(5, -45); c.quadraticCurveTo(18, -50 + Math.sin(t * 4) * 2, 28, -43 + Math.sin(t * 4 + 1) * 3); c.quadraticCurveTo(18, -42, 6, -40); c.closePath(); inked(c, '#4fb5a6', 1.4);
    oval(c, 0, -53, 9.5, 10); inked(c, '#eebf98');
    c.beginPath(); c.moveTo(-10, -55); c.quadraticCurveTo(-11, -68, 2, -67); c.quadraticCurveTo(13, -66, 11, -50); c.quadraticCurveTo(7, -53, 6, -59); c.quadraticCurveTo(-2, -57, -10, -55); c.closePath(); inked(c, '#5b3a34');
    c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(-9, -60); c.lineTo(10, -61); c.stroke(); for (const x of [-5, 2]) { oval(c, x, -61, 3.4, 3); inked(c, '#8fe0ec', 1.3); }
    c.fillStyle = INK; oval(c, -5.5, -52, 1.4, 1.8); c.fill(); oval(c, 1, -52, 1.4, 1.8); c.fill();
    seg(c, -7, -47, -34, -44, 2, '#b9c3d6'); const r = 5 + puff * 2.5; // pipe with the glowing bubble
    glow(c, -38, -44, 20, '#ffc86a', 0.6); oval(c, -36 - r * 0.7, -44, r, r * 0.92); inked(c, step() >= 6 ? '#bff3ee' : '#ffc06a', 1.4);
    seg(c, -7, -38, -16, -44, 4, '#efe6d6'); seg(c, 7, -38, -8, -43, 4, '#efe6d6');
  }
  function drawMast(c, t) {
    const zap = (t % 2.6) < 0.16; shadow(c, 24);
    seg(c, -4, 0, 5, -92, 6, '#7a5a44'); seg(c, 2, -84, 34, -80, 4, '#7a5a44'); seg(c, 3, -60, 27, -81, 2, '#7a5a44');
    oval(c, -12, -2, 9, 6); inked(c, '#59618a'); oval(c, 4, -1, 10, 5); inked(c, '#6f78a4');
    oval(c, 6, -98, 4.5, 4.5); inked(c, '#ffe14d', 1.4);
    if (zap) { glow(c, 6, -98, 40, '#fff2a0', 0.9); c.strokeStyle = '#fff6b8'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(20, -180); c.lineTo(8, -150); c.lineTo(17, -146); c.lineTo(6, -98); c.stroke(); }
    c.save(); c.translate(28, -79); c.rotate(Math.sin(t * 1.6) * 0.1); tongue(c, 0.95, (t % 2.6) < 0.7); c.restore();
  }
  function drawBell(c, t, hover) {
    for (let i = 0; i < 3; i++) { const p = (t * 0.4 + i / 3) % 1; c.strokeStyle = `rgba(150,240,235,${0.6 * (1 - p)})`; c.lineWidth = 2; oval(c, 0, 0, 24 + 52 * p, 7 + 13 * p); c.stroke(); }
    glow(c, 0, -62, 92, '#5fe0c8', hover ? 0.5 : 0.32);
    if (G.drawCreature) G.drawCreature(c, 'legend_bell', 0, -2, 92, { t });
  }

  // ---------- things in the world ----------
  G.worldExt = G.worldExt || [];
  G.worldExt.push((pid, aid) => {
    if (!opened()) return null;
    const s = step(), out = [];
    if (aid === 'marea_1') {
      out.push({ id: 'lg_bell_keeper', x: 338, y: 462, hw: 26, h: 68, label: KEEPER, mark: s === 0 || s === 2 || s === 8 ? '!' : s === 1 && num('miss') >= 2 ? '?' : s === 5 && !F().lg_bell_met ? '?' : null,
        draw: (c, t) => at(c, 338, 462, () => drawKeeper(c, t)), onClick: keeperClick });
    }
    if (s >= 1) {
      for (const id of ORDER) {
        const h = CHIMES[id]; if (h.area !== aid) continue;
        const lit = s === 1 ? num('seq') > ORDER.indexOf(id) : s >= 2;
        out.push({ id: 'lg_bell_' + id, x: h.x, y: h.y, hw: 28, h: 70, label: h.name, mark: (s === 1 && !lit) ? '♪' : id === 'deep' && (s === 4 || (s === 7 && !F().lg_bell_glass)) ? '!' : null, markColor: '#9fe8ff',
          draw: (c, t) => at(c, h.x, h.y, () => chime(c, id, t, lit)), onClick: () => chimeClick(id) });
      }
    }
    if (aid === 'marea_3' && surfaced()) out.push({ id: 'lg_bell_it', x: 806, y: 562, hw: 50, h: 158, label: LL('钟潮水母', 'Tidebell'), mark: '!', markColor: '#ffe14d', draw: (c, t, hov) => at(c, 806, 562, () => drawBell(c, t, hov)), onClick: meetBell });
    if (aid === 'volta_3' && s === 3) out.push({ id: 'lg_bell_mast', x: 836, y: 372, hw: 34, h: 104, label: LL('旧桅杆', 'Old Mast'), mark: '!', draw: (c, t) => at(c, 836, 372, () => drawMast(c, t)), onClick: mastClick });
    if (aid === 'aeris_1' && s >= 5) {
      out.push({ id: 'lg_bell_blower', x: 420, y: 492, hw: 46, h: 72, label: BLOWER, mark: s === 5 ? (missing().length && F().lg_bell_met ? null : '!') : s === 6 && num('cool') >= COOL ? '!' : null,
        draw: (c, t) => at(c, 420, 492, () => drawBlower(c, t)), onClick: blowerClick });
    }
    return out;
  });

  // ---------- quest log ----------
  const open = (pid) => !!(G.PLANETS[pid] && G.planetUnlocked(G.PLANETS[pid]));
  const QUESTS = [
    { id: 'lg_bell_1', title: LL('海里少了一声', 'A Missing Note in the Sea'), req: ['m_boss_marea'], desc: LL('澜海星的守护者安静下来以后，有位老人天天坐在「贝壳栈桥」听海。去找守钟人更婆聊聊。', "Since Marea's guardian settled down, an old woman has sat on Seashell Pier every day, listening to the sea. Go and talk to the bellkeeper, Granny Knell."), value: () => (step() >= 1 ? 1 : 0), reward: { coins: 150, items: { potion2: 1 } } },
    { id: 'lg_bell_2', title: LL('三口潮钟', 'Three Tide Bells'), goal: 3, desc: LL('栈桥的沙钟、浅滩的花钟、海沟的渊钟，要按旧潮谱的次序敲响：「月亮低头，先照见最深处；水吃了一惊，一口气跑上岸；退潮路上，才想起去看花。」', 'Ring the Sand Bell at the pier, the Flower Bell in the shallows and the Abyss Bell by the trench in the order of the Old Tide Score: "The moon bows, and lights the deepest place first. The water takes fright and runs all the way ashore. Only on the ebb home does it think to visit the flowers."'), value: () => (step() >= 2 ? 3 : Math.min(2, num('seq'))), reward: { coins: 400, items: { battery: 1 } } },
    { id: 'lg_bell_3', title: LL('塔顶的铜舌', 'The Clapper on the Spire'), get desc() { return step() < 3 ? LL('海里的回声是哑的。回贝壳栈桥告诉更婆。', 'The echo from the sea is dull. Go back to Seashell Pier and tell Granny Knell.') : LL('去霆云星「雷鸣塔顶」，从旧桅杆上摘下引雷铜舌。电圈收拢的一瞬间动手。', 'Go to Thunder Spire on Volta and take the Thunder Clapper down from the old mast. Grab it the instant the ring of current closes.') + (open('volta') ? '' : LL('（霆云星的航线还没有开通）', " (The route to Volta isn't open yet.)")); }, value: () => (step() >= 4 ? 1 : 0), reward: { coins: 800, items: { capsule2: 3 } } },
    { id: 'lg_bell_4', title: LL('带着雷下海', 'Thunder into the Sea'), desc: LL('队伍里带一只能战斗的雷系星灵，把引雷铜舌挂到澜海星「深蓝海沟」的渊钟底下，并守住它。', "With a Bolt Lumen on your team that is fit to fight, hang the Thunder Clapper under the Abyss Bell in Marea's Deepblue Trench, and defend it."), value: () => (step() >= 5 ? 1 : 0), reward: { coins: 1000, items: { revive: 2 } } },
    { id: 'lg_bell_5', title: LL('会呼吸的玻璃', 'Breathing Glass'), goal: 5, get desc() {
      const s = step();
      if (s === 6) return num('cool') >= COOL ? LL('活琉璃凉好了。去穹风星「云阶码头」找一苇取。', 'The Living Glass has cooled. Collect it from Rush at Cloudstep Dock on Aeria.') : LL(`活琉璃正在一苇那里慢慢变凉。去赢下 ${COOL} 场对战（已赢 ${num('cool')} 场），再回穹风星「云阶码头」。`, `The Living Glass is slowly cooling at Rush's. Win ${COOL} battles (${num('cool')} so far), then return to Cloudstep Dock on Aeria.`);
      return LL('海里那口活的钟，穹顶裂了。带着琉璃碎片去穹风星「云阶码头」找吹砂人一苇，准备风蚀羽晶×3、熔心石×2。', 'The living bell in the sea has a cracked dome. Take the Glass Shard to Rush the glassblower at Cloudstep Dock on Aeria, with 3 Windworn Plumes and 2 Moltheart Stones.') + (open('aeris') ? '' : LL('（穹风星的航线还没有开通）', " (The route to Aeria isn't open yet.)"));
    }, value: () => (step() >= 7 ? 5 : step() === 6 ? 1 + num('cool') : 0), reward: { coins: 1500, items: { capsule3: 3 } } },
    { id: 'lg_bell_6', title: LL('钟潮', 'Tides of the Bell'), get desc() { return F().lg_bell_glass ? LL('它在「深蓝海沟」的对岸等你。与钟潮水母一战，并用胶囊收容它。它若沉下去，过几分钟会再浮上来。', 'It is waiting for you across Deepblue Trench. Battle Tidebell and befriend it with a capsule. If it sinks, it will surface again in a few minutes.') : LL('去澜海星「深蓝海沟」，敲响渊钟，把活琉璃交给它。', "Go to Marea's Deepblue Trench, ring the Abyss Bell and give it the Living Glass."); }, value: () => (step() >= 8 ? 1 : 0), reward: { coins: 2000, items: { potion3: 2 } } },
    { id: 'lg_bell_7', title: LL('一息不差', 'Right on the Beat'), desc: LL('回「贝壳栈桥」，听听更婆怎么说今天的潮。', "Go back to Seashell Pier and hear what Granny Knell has to say about today's tide."), value: () => (step() >= 9 ? 1 : 0), reward: { coins: 3000, items: { remint: 2, notes: 5 } } },
  ];
  QUESTS.forEach((q, i) => { q.tag = LL('传说', 'Legend'); q.goal = q.goal || 1; if (i) q.req = [QUESTS[i - 1].id]; });
  // quests.js may be loaded after this file
  (function register(n) {
    if (G.quests && G.quests.add) { QUESTS.forEach((q) => G.quests.add(q)); return; }
    if (n < 200) setTimeout(() => register(n + 1), 50);
  })(0);
})();
