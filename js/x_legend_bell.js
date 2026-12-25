// 传说支线「钟潮」: the old bell keeper of 澜海星, three tide chimes, a lightning-charged bell tongue, a pane of living glass,
// and the creature that was the first bell. Needs js/data_legend_bell.js. State: G.S.flags.lg_bell_* (missing = not started).
//   lg_bell_step  0 not met · 1 chimes · 2 report · 3 fetch the tongue (volta_3) · 4 hang it (marea_3, bolt creature + battle)
//                 5 glass ingredients (aeris_1) · 6 glass cooling (3 won battles) · 7 encounter (marea_3) · 8 caught · 9 epilogue heard
//   lg_bell_seq   chimes struck in order so far · lg_bell_miss wrong orders · lg_bell_cool battles won while the glass cools
//   lg_bell_back  time (ms) at which the creature surfaces again after a lost / fled / won battle
(function () {
  const G = window.G, TAU = Math.PI * 2, INK = '#1c2440';
  const KEEPER = '守钟人 更婆', BLOWER = '吹砂人 一苇', COOL = 3;
  const COST = { ore_gale: 3, ore_flame: 2 };
  const AWAY = { ko: 180000, flee: 40000 }; // ms until it surfaces again

  Object.assign(G.ITEMS, {
    lg_bell_score: { name: '旧潮谱', kind: 'story', desc: '更婆给的半张潮谱：「月亮低头，先照见最深处；水吃了一惊，一口气跑上岸；退潮路上，才想起去看花。」' },
    lg_bell_tongue: { name: '引雷铜舌', kind: 'story', desc: '从雷鸣塔顶的旧桅杆上摘下的铜钟舌，里头还存着三道雷。' },
    lg_bell_shard: { name: '琉璃碎片', kind: 'story', desc: '从海沟里漂上来的一片活玻璃，贴着耳朵能听见很轻的潮声。' },
    lg_bell_glass: { name: '活琉璃', kind: 'story', desc: '一苇吹出来的薄片，碰到水会自己慢慢长。正好补一道裂缝。' },
  });

  const CHIMES = {
    deep: { area: 'marea_3', name: '渊钟', x: 178, y: 392, hue: '#8fb8ff', f: 196, says: '钟背上刻着一弯月牙，字磨得只剩一行：「月光落在我背上，我就先开口。」', hit: '低低一声，像有人在水底翻了个身。沟里的水往下沉了一寸。' },
    sand: { area: 'marea_1', name: '沙钟', x: 640, y: 402, hue: '#ffd98a', f: 294, says: '钟身缠着旧渔网，边上刻着：「水追着响声来。别让我第一个喊。」', hit: '亮亮的一声。浪头像听懂了，唰地扑上沙滩，又停在你脚边。' },
    coral: { area: 'marea_2', name: '花钟', x: 484, y: 462, hue: '#ff9fc0', f: 392, says: '钟沿长满了细小的珊瑚，底下刻着：「我不急。等水回头，花才开。」', hit: '最后一声轻得像花苞裂开。整片珊瑚一齐亮了。' },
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
  const waitText = (ms) => (ms >= 60000 ? `大约还要 ${Math.ceil(ms / 60000)} 分钟` : '就快上来了');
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
  const meFix = (ls) => ls.map((l) => (l.s === '{name}' ? { s: G.S.name || '巡航员', t: l.t } : l));
  const talk = (ls, onDone) => { say(meFix(ls), '', onDone); G.emit('talk', { npc: step() >= 5 && G.sceneParams && G.sceneParams.planet === 'aeris' ? 'lg_bell_blower' : 'lg_bell_keeper' }); };

  // ---------- 更婆 (marea_1) ----------
  function keeperClick() {
    const s = step();
    if (s === 0) {
      talk([
        K('大点声。敲了六十年钟，左边这只耳朵早送给海了。'),
        K('……哦，是你把沟里那位唱歌的哄安静了。怪不得。'),
        ME('怪不得什么？'),
        K('怪不得我听见了。它一停，底下还有个声音。慢，沉，隔很久才一下。'),
        K('我奶奶说，头一口钟不是人铸的，是人照着海里一口活的钟，偷偷学的。我一直当她哄小孩。'),
        K('滩上、珊瑚丛、海沟边，各有一口潮钟。敲对了次序，它就该应一声。'),
        K('次序在这半张潮谱上。另外半张？被我拿去包鱼了。'),
        N('得到了「旧潮谱」。'),
      ], () => { if (step() === 0) { G.addItem('lg_bell_score', 1); sfx('coin'); setStep(1); } });
    } else if (s === 1) {
      const n = num('miss');
      const l = [K('月亮低头，先照见最深处；水吃了一惊，一口气跑上岸；退潮路上，才想起去看花。'), K('三口钟，一句一口。钟上也刻了字，凑近了看。')];
      if (n >= 2) l.push(K('还敲不对？唉。最深的是沟，水跑上来的是滩，花嘛……你自己说，哪儿有花？'));
      talk(l);
    } else if (s === 2) {
      talk([
        K('我听见了！两只耳朵都听见了！'),
        K('……可是不对。闷的，像隔着棉被敲。'),
        ME('它病了？'),
        K('钟没了舌头就是这个声。活钟的舌头不是铜，是雷。它那道雷，怕是快灭了。'),
        K('老辈人在霆云星的塔顶留过一根引雷铜舌，挂在旧桅杆上，喂了几百年的闪电。'),
        K('去「雷鸣塔顶」把它摘回来。记住，雷落下来那一下才烫手，也只有那一下它肯松。'),
      ], () => { if (step() === 2) setStep(3); });
    } else if (s === 3) talk([K('霆云星，雷鸣塔顶，旧桅杆。'), K('我？我恐高。你当守钟人为什么挑海边。')]);
    else if (s === 4) {
      talk([K('嚯，真烫。好舌头。'), K('可铜一进海水，雷就散了。得有只雷系的星灵守在旁边，一口一口喂着它。'), K(boltMate() ? '你队里那只就行。去沟边，挂到渊钟底下。' : '你队里现在没有。带一只能站着的雷系星灵，再去沟边找渊钟。')]);
    } else if (s === 5) {
      talk(have('lg_bell_shard') ? [
        K('让我摸摸……这不是玻璃。玻璃不会自己找水。'),
        K('穹风星的「云阶码头」有个吹砂子的年轻人，叫一苇。他师父的师父，给我们家补过钟。'),
        K('去问问他。就说更婆说的，他欠我一条鱼。'),
      ] : [K('去穹风星云阶码头，找一苇。')]);
    } else if (s === 6) talk([K('玻璃没凉？那就等。'), K('海等了几百年，不差你这几场架。')]);
    else if (s === 7) {
      talk([K('东西齐了？那别在我这儿站着。'), K('去沟边敲渊钟。敲一下，然后别说话。'), K('它要是想试试你，你就让它试。输了也不要紧，潮会退，也会再来。')]);
    } else if (s === 8) {
      talk([
        K('不用讲。今早的潮，一息不差。'),
        K('我坐在这儿听了整整一个钟头。六十年，头一回没有东西要我去敲。'),
        ME('它不在海里了，潮还会准吗？'),
        K('它定的是拍子。拍子起好了，海自己会数。'),
        K('哪天乱了，你带它回来，敲三下。这三口钟认得它。'),
        K('槌子我收了。这些你拿着，是我攒着换新槌子的。'),
      ], () => { if (step() === 8) { sfx('win'); setStep(9); } });
    } else talk([G.pick([K('今天的潮？准。我现在专心钓鱼。'), K('带它来看过沙钟没有？钟会自己响，像狗见了主人。'), K('左边耳朵好像又能听见一点了。大概是海还我的。')])]);
  }

  // ---------- the three chimes ----------
  const swing = {}; // chime id → time of the last stroke
  function strike(id) {
    const c = CHIMES[id], s = num('seq');
    swing[id] = G.t;
    if (id === ORDER[s]) {
      put('seq', s + 1); ring(c.f);
      if (s + 1 < ORDER.length) { G.save(); if (G.quests.evaluate) G.quests.evaluate(); say([N(c.hit), N(`（潮谱的第 ${'一二三'[s]} 句，对上了。）`)]); return; }
      say([N(c.hit), N('海面忽然静了。很久，很久。'), N('——当。'), N('从很深的地方传来一声回响，哑哑的，像隔着一层棉被。'), N('回贝壳栈桥告诉更婆吧。')], '', () => { take('lg_bell_score'); if (step() === 1) setStep(2); });
      return;
    }
    ring(c.f, true); put('miss', num('miss') + 1); put('seq', id === ORDER[0] ? 1 : 0); G.save();
    say([N(id === ORDER[0] ? '次序乱了，前面的声音都散进浪里。好在这一声「渊钟」本就该是第一声。' : '钟声闷闷地滚出去，被浪一口吞掉。次序不对，得从头敲起。')]);
  }
  function chimeClick(id) {
    const c = CHIMES[id], s = step();
    if (s === 1) {
      const el = G.ui.el, line = (t) => el('p', { style: 'margin:4px 0;line-height:1.8;text-align:center', text: t });
      const n = num('seq');
      G.ui.modal({
        title: c.name, compact: true,
        body: el('div', {}, [line(c.says), el('div', { style: 'margin:10px 0;padding:8px 10px;border-radius:10px;background:rgba(120,220,255,.08);font-size:14px' }, [
          line('旧潮谱'), line('月亮低头，先照见最深处；'), line('水吃了一惊，一口气跑上岸；'), line('退潮路上，才想起去看花。')]),
        line(n ? `已经对上 ${n} 声` : '还没有钟声留在海面上')]),
        buttons: [{ label: '先不敲' }, { label: '敲钟', primary: true, onClick: (close) => { close(); strike(id); } }],
      });
      return;
    }
    swing[id] = G.t;
    if (id === 'deep' && s === 4) { hangTongue(); return; }
    if (id === 'deep' && s === 7) { ring(c.f); callUp(); return; }
    ring(c.f);
    if (s >= 8 && bellMate()) {
      G.healAll(); G.emit('heal', {}); sfx('heal'); if (G.hud.refresh) G.hud.refresh();
      G.ui.toast('钟潮水母轻轻应了一声，潮声漫过全队：体力恢复了！', 3000); return;
    }
    G.ui.toast(s >= 8 ? '钟声稳稳地传出去，潮水应着它涨了一寸。' : '余音在水面上走了一圈，又回来了。', 2600);
  }

  // ---------- step 3: the old mast on the thunder tower, a small timing game ----------
  function mastClick() {
    if (step() !== 3) return;
    say([N('一根歪歪的旧桅杆，顶上吊着一枚铜钟舌，被闪电烤得发亮。'), N('电圈收拢到铜舌上的一瞬间，它才会松一扣。要松开三扣。')], '', timing);
  }
  function timing() {
    const el = G.ui.el, W = 380, H = 200, PERIOD = 1.7, HIT = 0.8, TOL = 0.1;
    const cv = el('canvas', { width: W * 2, height: H * 2, style: `width:${W}px;height:${H}px;display:block;margin:0 auto;border-radius:12px` });
    const note = el('p', { style: 'margin:8px 0 0;text-align:center;min-height:22px', text: '电圈与铜舌重合时，按「摘！」' });
    const x = cv.getContext('2d'); let got = 0, t0 = performance.now(), on = true, flash = 0, bad = 0, done = false;
    const phase = () => (((performance.now() - t0) / 1000) % PERIOD) / PERIOD;
    const grab = () => {
      if (done) return;
      const p = phase();
      if (Math.abs(p - HIT) <= TOL) {
        got++; flash = 1; sfx('crit'); note.textContent = ['', '咔。松了一扣。', '咔。还差最后一扣！', '松了！'][got]; t0 = performance.now();
        if (got >= 3) { done = true; setTimeout(() => { m.close(); gotTongue(); }, 650); }
      } else { bad = 1; sfx('error'); note.textContent = p < HIT ? '太早了，铜舌还是凉的，纹丝不动。' : '晚了一步，雷已经走了，手上一麻。'; }
    };
    const m = G.ui.modal({ title: '摘下铜舌', body: el('div', {}, [cv, note]), buttons: [{ label: '改天再来' }, { label: '摘！', primary: true, onClick: grab }], onClose: () => { on = false; } });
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
    say([N('铜舌落进手里，沉甸甸的，里头有三道雷在打转。'), N('得到了「引雷铜舌」。'), N('带一只雷系星灵，把它挂到澜海星「深蓝海沟」的渊钟底下。')]);
  }

  // ---------- step 4: hang the tongue, hold off the startled shoal ----------
  function hangTongue() {
    const mate = boltMate();
    if (!mate) { say([N('铜舌一碰海风，光就暗下去一截。'), N('得有一只能战斗的雷系星灵在队伍里喂着它，不然一下水就散了。')]); return; }
    say(meFix([
      N(`你把铜舌挂到渊钟底下。${G.monName(mate)} 凑过来，把电光一点一点渡给它。`),
      N('铜舌亮了。沟底也跟着亮了，像有人在下面点了一盏灯。'),
      N('可光也惊动了别的东西。水面底下，黑影正成群地涌过来！'),
    ]), '', () => {
      const top = Math.max(...G.S.team.map((m) => m.lv)), lv = G.clamp(top - 2, 29, 44);
      G.startBattle({
        kind: 'trainer', name: '受惊的潮群', canCatch: false, canRun: false, backdrop: backdrop(),
        foes: [G.makeMon('tide_3a', lv - 2), G.makeMon('tide_2b', lv - 1), G.makeMon(lv >= 30 ? 'tide_3b' : 'tide_3a', lv)],
        onEnd: (res) => setTimeout(() => {
          if (!res.win) { say([N('潮群把铜舌撞得叮当乱响，好在没有掉。'), N('养好精神，再去渊钟那儿守一次吧。')]); return; }
          if (step() !== 4) return;
          take('lg_bell_tongue'); G.addItem('lg_bell_shard', 1); G.markSeen('legend_bell'); setStep(5);
          ring(98);
          say(meFix([
            N('潮群散了。渊钟自己响了一声。'),
            N('水面隆起来，一口青铜色的「钟」慢慢升出海沟。它有眼睛。它在看你。'),
            N('它头顶的琉璃穹顶里，一道细细的雷重新跳了起来。'),
            N('可穹顶上有一条长长的裂缝。每跳一下，就漏掉一点光。'),
            N('它晃了晃钟舌，沉了下去。一片碎琉璃漂到你脚边。'),
            N('得到了「琉璃碎片」。拿去问问更婆，或者直接去穹风星打听会补琉璃的人。'),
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
          B('别挡风！……好了，这口气吹完了。你说。'),
          B('更婆？那条鱼我记着呢，记了四年。'),
          B('这碎片……等等，它在往我水桶那边爬。活琉璃！师父只跟我说过，没让我见过。'),
          B('能补。要风磨出来的砂，火里化得开的芯：风蚀羽晶三颗，熔心石两颗。'),
          B('前一样这儿满地都是，后一样得去炽岩星捡。'),
        ], () => { put('met', 1); G.save(); if (!missing().length) offer(); });
      } else if (lack.length) talk([B(`还差：${lack.join('，')}。`), B('羽晶就在这颗星球上，熔心石在炽岩星。不急，砂子又不会跑。')]);
      else offer();
    } else if (s === 6) {
      const n = num('cool');
      if (n < COOL) talk([B('别碰！看着凉了，里头还是一团火。'), B(`活的东西得听着动静才长得结实。你去打赢几场，它在这儿就能听见。还差 ${COOL - n} 场。`)]);
      else talk([
        B('凉透了。你听——'), N('薄薄的琉璃片里，传出一声极轻的潮响。'),
        B('我吹了十年瓶子，头一回吹出一个会呼吸的。'), B('拿去吧。告诉更婆，鱼钱两清。'), N('得到了「活琉璃」。去澜海星的深蓝海沟，敲响渊钟。'),
      ], () => { if (step() === 6) { take('lg_bell_shard'); G.addItem('lg_bell_glass', 1); sfx('coin'); setStep(7); } });
    } else talk([G.pick([B('风大的时候吹薄的，风小的时候吹厚的。没风的时候？睡觉。'), B('听说它现在跟着你走？替我看看那道缝，还亮不亮。')])]);
  }
  function offer() {
    G.ui.confirm('把 风蚀羽晶×3、熔心石×2 和琉璃碎片交给一苇？', () => {
      if (step() !== 5 || missing().length) return;
      Object.keys(COST).forEach((id) => G.addItem(id, -COST[id]));
      put('cool', 0); setStep(6); sfx('buff');
      talk([N('砂子在风里化成一团橘红的光，碎片一头扎了进去。'), B('成了一半。剩下一半是等它凉，这个我可吹不快。'), B(`你去忙你的，赢 ${COOL} 场对战再回来。它喜欢听热闹。`)]);
    });
  }
  G.on('battleEnd', (d) => {
    if (step() !== 6 || !(d.win || d.caught) || num('cool') >= COOL) return;
    put('cool', num('cool') + 1);
    if (G.quests.evaluate) G.quests.evaluate();
    if (num('cool') >= COOL) setTimeout(() => { if (G.sceneName !== 'battle') G.ui.toast('远远地，你好像听见了一声很轻的潮响。活琉璃凉好了。', 3600); }, 1500);
  });

  // ---------- step 7: the encounter ----------
  const surfaced = () => step() === 7 && !!F().lg_bell_glass && waitMs() <= 0;
  function callUp() {
    if (!F().lg_bell_glass) {
      say(meFix([
        N('你敲了一下，然后没有说话。'), N('海沟对岸，水无声地分开。它升了上来，比上次更近。'),
        N('你把活琉璃托在掌心。它低下头，那一片光自己游过去，贴上了裂缝。'),
        N('缝合上了。穹顶里的雷猛地一亮，整片海都看见了。'),
        N('它没有走。它停在对岸，钟舌轻轻摆着，像在等你过去。'),
      ]), '', () => { take('lg_bell_glass'); put('glass', 1); put('back', 0); ring(98); G.save(); });
      return;
    }
    const w = waitMs();
    say([N(w > 0 ? `渊钟响过，水底有光闪了一下，又暗下去。它还在换气，${waitText(w)}。` : '它已经在对岸了。钟舌一摆一摆，在等你。')]);
  }
  function meetBell() {
    if (!surfaced()) return;
    say([N('它垂下眼睛看着你。钟身里有雷声在转，不凶，像在问：'), N('「你敲得响我吗？」')], '', () => {
      G.ui.confirm('迎战钟潮水母？（可以收容，也可以撤退。它输了或你走了，过一阵都会再浮上来）', () => {
        if (!surfaced()) return;
        const mon = G.makeMon('legend_bell', 46); mon.wild = 1; mon.iv = Math.max(mon.iv, 24); mon.defMul = 1.15; mon.hp = G.statsOf(mon).hp;
        G.startBattle({ kind: 'wild', foes: [mon], name: '钟潮水母', canCatch: true, canRun: true, backdrop: backdrop(), onEnd: (res) => setTimeout(() => afterBell(res, mon), 0) });
      });
    });
  }
  function afterBell(res, mon) {
    if (step() !== 7) return;
    if (res.caught) {
      delete mon.defMul; delete res.caught.defMul; res.caught.hp = Math.min(res.caught.hp, G.statsOf(res.caught).hp);
      setStep(8); ring(98); setTimeout(() => ring(196), 900);
      say([N('胶囊合上的一瞬间，三口潮钟同时响了。'), N('沟里的水、滩上的水、花丛里的水，一起涨了一寸，又一起退了回去。'), N('回贝壳栈桥，去看看更婆。')]);
      return;
    }
    put('back', Date.now() + (res.win ? AWAY.ko : AWAY.flee)); G.save();
    say(res.win ? [N('它晃了晃，钟声散成一圈圈水纹，慢慢沉了下去。'), N('它没有受重伤，只是累了。过几分钟，它还会浮上来。')]
      : res.ran ? [N('它没有追，只是轻轻敲了一下自己，像在说：下次。')] : [N('最后听见的是一声钟响，低低的，一点也不得意。'), N('它还在沟里。养好伤，随时可以再去。')]);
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
    if (aid === 'marea_3' && surfaced()) out.push({ id: 'lg_bell_it', x: 806, y: 562, hw: 50, h: 158, label: '钟潮水母', mark: '!', markColor: '#ffe14d', draw: (c, t, hov) => at(c, 806, 562, () => drawBell(c, t, hov)), onClick: meetBell });
    if (aid === 'volta_3' && s === 3) out.push({ id: 'lg_bell_mast', x: 836, y: 372, hw: 34, h: 104, label: '旧桅杆', mark: '!', draw: (c, t) => at(c, 836, 372, () => drawMast(c, t)), onClick: mastClick });
    if (aid === 'aeris_1' && s >= 5) {
      out.push({ id: 'lg_bell_blower', x: 420, y: 492, hw: 46, h: 72, label: BLOWER, mark: s === 5 ? (missing().length && F().lg_bell_met ? null : '!') : s === 6 && num('cool') >= COOL ? '!' : null,
        draw: (c, t) => at(c, 420, 492, () => drawBlower(c, t)), onClick: blowerClick });
    }
    return out;
  });

  // ---------- quest log ----------
  const open = (pid) => !!(G.PLANETS[pid] && G.planetUnlocked(G.PLANETS[pid]));
  const QUESTS = [
    { id: 'lg_bell_1', title: '海里少了一声', req: ['m_boss_marea'], desc: '澜海星的守护者安静下来以后，有位老人天天坐在「贝壳栈桥」听海。去找守钟人更婆聊聊。', value: () => (step() >= 1 ? 1 : 0), reward: { coins: 150, items: { potion2: 1 } } },
    { id: 'lg_bell_2', title: '三口潮钟', goal: 3, desc: '栈桥的沙钟、浅滩的花钟、海沟的渊钟，要按旧潮谱的次序敲响：「月亮低头，先照见最深处；水吃了一惊，一口气跑上岸；退潮路上，才想起去看花。」', value: () => (step() >= 2 ? 3 : Math.min(2, num('seq'))), reward: { coins: 400, items: { battery: 1 } } },
    { id: 'lg_bell_3', title: '塔顶的铜舌', get desc() { return step() < 3 ? '海里的回声是哑的。回贝壳栈桥告诉更婆。' : '去霆云星「雷鸣塔顶」，从旧桅杆上摘下引雷铜舌。电圈收拢的一瞬间动手。' + (open('volta') ? '' : '（霆云星的航线还没有开通）'); }, value: () => (step() >= 4 ? 1 : 0), reward: { coins: 800, items: { capsule2: 3 } } },
    { id: 'lg_bell_4', title: '带着雷下海', desc: '队伍里带一只能战斗的雷系星灵，把引雷铜舌挂到澜海星「深蓝海沟」的渊钟底下，并守住它。', value: () => (step() >= 5 ? 1 : 0), reward: { coins: 1000, items: { revive: 2 } } },
    { id: 'lg_bell_5', title: '会呼吸的玻璃', goal: 5, get desc() {
      const s = step();
      if (s === 6) return num('cool') >= COOL ? '活琉璃凉好了。去穹风星「云阶码头」找一苇取。' : `活琉璃正在一苇那里慢慢变凉。去赢下 ${COOL} 场对战（已赢 ${num('cool')} 场），再回穹风星「云阶码头」。`;
      return '海里那口活的钟，穹顶裂了。带着琉璃碎片去穹风星「云阶码头」找吹砂人一苇，准备风蚀羽晶×3、熔心石×2。' + (open('aeris') ? '' : '（穹风星的航线还没有开通）');
    }, value: () => (step() >= 7 ? 5 : step() === 6 ? 1 + num('cool') : 0), reward: { coins: 1500, items: { capsule3: 3 } } },
    { id: 'lg_bell_6', title: '钟潮', get desc() { return F().lg_bell_glass ? '它在「深蓝海沟」的对岸等你。与钟潮水母一战，并用胶囊收容它。它若沉下去，过几分钟会再浮上来。' : '去澜海星「深蓝海沟」，敲响渊钟，把活琉璃交给它。'; }, value: () => (step() >= 8 ? 1 : 0), reward: { coins: 2000, items: { potion3: 2 } } },
    { id: 'lg_bell_7', title: '一息不差', desc: '回「贝壳栈桥」，听听更婆怎么说今天的潮。', value: () => (step() >= 9 ? 1 : 0), reward: { coins: 3000, items: { remint: 2, notes: 5 } } },
  ];
  QUESTS.forEach((q, i) => { q.tag = '传说'; q.goal = q.goal || 1; if (i) q.req = [QUESTS[i - 1].id]; });
  // quests.js may be loaded after this file
  (function register(n) {
    if (G.quests && G.quests.add) { QUESTS.forEach((q) => G.quests.add(q)); return; }
    if (n < 200) setTimeout(() => register(n + 1), 50);
  })(0);
})();
