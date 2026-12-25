// 传说支线「缺口」: the duel ladder that leads to 蚀轮螳 (js/data_legend_mantis.js). Load after the core files.
// Burnt rings on 炽岩星, each left open on one side; the retired duelist 燕迟 explains the three conditions of the creature:
// win with one creature only, win without items (against the shadows kept in a ring), hold out to floor 15 of the tower. Every
// condition burns one arc into the pilot's card. On 星渊 a ring has been burnt again for eleven years for the one who never came: her.
// State: G.S.flags.lg_mantis_st (missing = not started) =
//   { step, mark:{area:1}, back, need, wins, tries }
//   step 0 rings · 1 three rings read · 2 met 燕迟 (solo) · 3 first arc burnt · 4 told the 2nd condition (no items) · 5 second arc (tower) ·
//        6 third arc (星渊) · 7 ring of eleven years found · 8 the duel is open · 9 caught · 10 the late bout is settled
(function () {
  const G = window.G, TAU = Math.PI * 2, INK = '#141c3c', SP = 'legend_mantis', WHO = '退役决斗手 燕迟';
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
    name: '焦边名帖', kind: 'story',
    get desc() { return ['燕迟给的硬纸名帖，四边空白。她说做到一条，边上自己会烧出一道弧。', '边上烧出了一道弧，摸上去还是温的。', '两道弧首尾相接，只差最后一段。', '三道弧合成了整整一圈。对着光看，纸心是黑的。'][arcs()]; },
  };

  // ---------- log ----------
  const AREA = { pyra_1: '余烬营地', pyra_2: '熔岩河谷', pyra_3: '炎心火山口' };
  const Q = (n, title, desc, goal, value, reward) => G.quests.add({ id: 'lg_mantis_q' + n, tag: '传说', req: [n === 1 ? 'm_boss_pyra' : 'lg_mantis_q' + (n - 1)], title, goal, value, reward, get desc() { return desc(); } });
  const at = (n) => () => (step() >= n ? 1 : 0);
  Q(1, '没有合拢的圆', () => `炽岩星的地上多了几个焦黑的圆，每个都留着一道缺口。还没看过：${P3.filter((a) => !peek().mark[a]).map((a) => AREA[a]).join('、') || '无'}。`, 3, () => (step() >= 1 ? 3 : marks(P3)), { coins: 500, items: { potion2: 2 } });
  Q(2, '认得那片壳的人', () => '最后一个焦环边留着一片镶橘边的黑壳。去炽岩星·余烬营地问问，那里来了一位陌生的客人。', 1, at(2), { coins: 300 });
  Q(3, '第一道弧·独刃', () => (step() >= 3 ? '名帖上烧出了第一道弧。' : '只派一只星灵，中途不换手，赢下一个等级不比它低的对手。找不到对手，就去余烬营地找燕迟的阿钝。'), 1, at(3), { coins: 800, items: { battery: 1 } });
  Q(4, '第二道弧·空手', () => (step() < 4 ? '第一道弧烧出来了。回炽岩星·余烬营地，把名帖给燕迟看。' : '炽岩星·炎心火山口的焦环里存着三道影子。走进去打赢它们，整场不能使用任何道具。'), 1, at(5), { coins: 1200, items: { revive: 2 } });
  Q(5, '第三道弧·久立', () => `「站得久的，才看得见天黑。」在萤火号机库的试炼之塔，站到第 ${FLOOR} 层（现在最高 ${(G.S.tower && G.S.tower.best) || 0} 层）。`, 1, at(6), { coins: 1500, items: { potion3: 2 } });
  Q(6, '烧了十一遍的环', () => (!G.S.flags.boss_aeris ? '三道弧合成了一圈，纸心的黑点指着星渊。先得到穹风星守护者的认可，才能飞到那里。'
    : step() < 7 ? '去星渊·微光渡口，找一找那里的焦环。' : '渡口的环朝着更深处开口。去星渊·星云回廊看看，谁站在那里。'), 2, () => (step() >= 8 ? 2 : step() >= 7 ? 1 : 0), { coins: 1500, items: { capsule3: 4 } });
  Q(7, '日蚀之约', () => (restMs() ? '蚀轮螳退出去养伤了。过几分钟，或者先去打赢两场别的战斗，再回星渊·星云回廊。' : '蚀轮螳在星渊·星云回廊的环里等你。胜负由你们定，肯不肯跟你走由它定：等它低头时递上胶囊。'), 1, at(9), { coins: 4000, items: { potion3: 2 } });
  Q(8, '迟到的一战', () => '燕迟还在星云回廊。她说，欠了十一年的那一场，她想还了。', 1, at(10), { coins: 5000, items: { capsule3: 3, battery: 2 } });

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
    G.ui.toast('焦边名帖上烧出了第一道弧。', 3600);
  }
  G.on('battleEnd', solo);
  const tower = () => {
    if (!has() || step() !== 5 || ((G.S.tower && G.S.tower.best) || 0) < FLOOR) return false;
    setStep(6); sfx('win');
    return true;
  };
  G.on('towerFloor', () => { if (tower()) G.ui.toast('名帖烫了一下。三道弧合成了整整一圈。', 3600); });

  // ---------- rings on 炽岩星 ----------
  const READ = {
    pyra_1: ['地上烙着一个焦黑的圆，刚好够两只星灵面对面站着。', '圆没有合拢，一侧留着一道缺口。一串脚印从缺口走出去，步子很稳。', '输的那一方，是自己走出去的。'],
    pyra_2: ['又一个焦环。边缘齐得像用圆规画的，环外的石头一块都没有烧着。', '两道交叉的划痕冲着对面那串脚印去，停在一指之外。', '它收住了。'],
    pyra_3: ['这个焦环还是温的，缺口也留着。', '环里踩满了脚印，大大小小，一层压着一层。来过的对手不止一两个。'],
  };
  const SHELL = ['缺口边压着一片黑色的硬壳，外缘镶着一线橘红，像一弯烧剩下的月亮。', '营地里来往的人多，也许有谁认得它。'];
  function readRing(a) {
    const s = st(), first = !s.mark[a];
    s.mark[a] = 1; sfx('open');
    const all = marks(P3) === 3 && s.step === 0;
    if (first) G.save();
    say(READ[a].concat(all ? SHELL : []), () => { if (all) setStep(1); else saved(); });
  }

  // ---------- 燕迟 ----------
  const DUN = () => { const lv = Math.max(SOLO_MIN, (lead() || { lv: SOLO_MIN }).lv), m = G.makeMon(lv >= 28 ? 'rock_3b' : 'rock_3a', lv); m.nick = '阿钝'; m.atkMul = 0.85; return m; };
  function spar() {
    G.startBattle({ kind: 'trainer', foes: [DUN()], name: WHO, canCatch: false, canRun: true, backdrop: backdrop(), onEnd(res) {
      if (res.ran) return;
      const first = step() === 2;
      solo(res); // battleEnd comes after onEnd
      if (!res.win) say([yan('输了就从缺口走出去，不丢人。'), yan('把它养好，再来。阿钝哪儿也不去。')]);
      else if (!first) say([yan('阿钝趴下了。它乐意，别扶。')]);
      else if (step() === 2) say([yan('赢是赢了。可你换了手。'), yan('一只，从头打到尾。再来。')]);
      else say(['名帖忽然烫了一下。边缘自己烧了起来，一道弧，不急不慢。', yan('嗯。没换手，没回头。'), yan('过来，我跟你说第二条。')]);
    } });
  }
  const askSpar = () => G.ui.confirm('让队伍最前面的星灵和阿钝打一场？阿钝的等级会和它一样。', spar);
  function talkCamp() {
    const n = step();
    sfx('open');
    if (n === 1) {
      return say([
        yan('你手里那片壳，是它换下来的刃。'),
        yan('三个环你都看过了，那缺口也看见了吧？那是留给对手的路。想走，随时能走，它不追。'),
        yan('它叫蚀轮螳。两条前臂，两弯黑月。合到一起的时候，天会黑一下。'),
        yan('别的传说见了人就躲，它反过来。它在找打得过它的人，找了很多年。'),
        yan('要它跟你进同一个环，得先做到三条。一只对一只的胆子，不靠外物的手，站到最后的腿。'),
        yan('名帖拿着。做到一条，边上自己会烧出一道弧。别问我为什么，我当年也没问。'),
        yan('第一条：只派一只，从头打到尾，赢下一个等级不比它低的对手。'),
        yan('找不到对手就来找我。阿钝闲得慌。'),
      ], () => { if (!G.itemCount('lg_mantis_card')) G.addItem('lg_mantis_card', 1); setStep(2); G.ui.toast('获得了「焦边名帖」', 2600); sfx('coin'); });
    }
    if (n === 2) return askSpar();
    if (n === 3) {
      return say([
        yan('给我看看名帖。……嗯，这道弧烧得直，中间没停。'),
        yan('第二条。炎心火山口那个环一直没凉，对吧？热的不是石头，是影子。'),
        yan('在环里输过的对手，都留了一道影子给它练手。你踩进去，影子就会站起来。三道，一道接一道。'),
        yan('打赢它们。药、晶片、电池，一样都别碰。那个环闻得出药味。'),
      ], () => setStep(4));
    }
    if (n === 4) return say([yan('影子在炎心火山口的环里。进去之前先把队伍养好，进去之后就别翻包了。'), yan('想热热身也行。')], askSpar);
    if (n === 5) return say([yan('「站得久的，才看得见天黑。」……它写给你的？字还是这么难看。'), yan(`你们船上那座塔，层和层之间没有歇脚的地方。站到第 ${FLOOR} 层，它就信了。`), yan('我？我当年站到二十层。腿没问题。')], null);
    if (n === 6) return say([yan('一整圈了。'), yan('纸心那个黑点指着星渊。……你去吧。我还有点事。'), '她把手揣回了袖子里。']);
    return null;
  }

  // ---------- the shadows in the ring of pyra_3 ----------
  function shadows() {
    const lv = G.clamp(topLv() - 3, 30, 62), c = lv >= 36;
    const mk = (sp, name, d) => { const m = G.makeMon(sp, lv + d); m.nick = '焦影·' + name; m.atkMul = 0.9; return m; };
    const foes = [mk(c ? 'gale_2c' : 'gale_2b', '疾', 0), mk(c ? 'rock_1c' : 'rock_1b', '守', 0), mk(c ? 'flame_1c' : 'flame_1b', '攻', 1)];
    G.startBattle({ kind: 'trainer', foes, name: '焦环里的影子', canCatch: false, canRun: true, backdrop: backdrop(), onEnd(res) {
      if (res.ran) return say(['你从缺口退了出来。影子没有追，慢慢沉回了地面。']);
      if (!res.win) return say(['影子沉回了地面。环还热着，缺口也还开着。']);
      if (log && log.items) return say(['最后一道影子没有退。它偏过头，看着你的背包。', '名帖是凉的。用过道具，这一场不算。']);
      setStep(5); sfx('win');
      const high = ((G.S.tower && G.S.tower.best) || 0) >= FLOOR;
      return say(['三道影子依次退到缺口边，朝你低了低头，散成了灰。', '名帖烫了一下，第二道弧烧了出来，末端多了一行歪歪扭扭的焦字：', '「站得久的，才看得见天黑。」'].concat(high ? ['字还没凉，第三道弧接着烧了下去。', '试炼之塔的高处，你早就站到过了。名帖上，一整圈。'] : ['一座高塔，层与层之间没有歇脚的地方。萤火号的机库里就有一座。']), () => tower());
    } });
  }
  const askShadows = () => G.ui.confirm('踏进焦环？三道焦影会轮番上前。这一场不能使用任何道具，用了就不算。', shadows);

  // ---------- 星渊 ----------
  const readShore = () => {
    sfx('open'); st().mark.nebula_1 = 1;
    say(['星砂上也有一个焦环，砂粒熔成了一圈黑玻璃。', '环里没有脚印。一个都没有。', '沿着圈，叠着一道又一道的焦痕，深浅都不一样。你数了数，十一道。', '有谁在这里等过，等了十一回。缺口朝着星云回廊。'], () => setStep(7));
  };
  function truth() {
    sfx('open'); st().mark.nebula_2 = 1;
    say([
      '回廊中央是同样的环，同样的十一道焦痕。燕迟站在缺口外面，没有进去。',
      yan('你还是找来了。……我比你早到一刻钟。早了一刻钟，迟了十一年。'),
      yan('那年我谁都赢过，就差它。约好了，天亮，这里。'),
      yan('那天早上我的手在抖，抖得握不住胶囊。我没来。然后我跟所有人说，我退役了。'),
      yan('那天港里还有个年轻人，提着灯等船。他说他要去接着守一盏灯。他上了船，我没有。'),
      yan('它等到天黑。第二年同一天，它又来，把环再烧一遍。往后年年都来。'),
      yan('它不是记仇。它是怕我找不到地方。'),
      '回廊忽然暗了一下。两弯黑月，从光里走了出来。',
      yan('……它在看你的名帖。去吧，进环。'),
      yan('它肯低头的时候，把胶囊递过去。它要是不肯，就让它走，它还会回来的。这一点，我最清楚。'),
    ], () => { setStep(8); sfx('open'); });
  }

  // a duel it lost leaves it hurt: each win lowers the HP it comes back with (to 60 % at the least)
  function duel() {
    const s = st(), lv = G.clamp(topLv(), 56, 66), foe = G.makeMon(SP, lv), won = s.wins || 0;
    foe.hp = Math.max(1, Math.floor(G.statsOf(foe).hp * Math.max(0.6, 1 - 0.15 * won)));
    s.tries = (s.tries || 0) + 1; G.save();
    G.startBattle({ kind: 'wild', foes: [foe], name: '蚀轮螳', canCatch: true, canRun: true, backdrop: backdrop(), onEnd(res) {
      const q = st();
      if (res.caught) {
        setStep(9);
        return say(['胶囊里，两弯黑月合拢，又安静地分开。', yan('它跟你走了。'), yan('……好。总算有人赴约了。'), '燕迟还站在缺口外面，像是还有话要说。']);
      }
      if (res.win) {
        q.wins = (q.wins || 0) + 1; rest(REST_WIN); saved();
        return say(['蚀轮螳单膝点地，把双刃收在身后。它看了你一会儿，从缺口退了出去。', yan('它认输了，可还没想好跟不跟你走。'), yan('去打赢两场别的，或者等上几分钟。它会带着伤回来。带着伤还来，就是有诚意。')]);
      }
      rest(REST_OTHER); saved();
      return say(res.ran ? ['你从缺口退了出来。身后，双刃轻轻碰了一下，像是行礼。'] : ['你在医疗舱里醒来。名帖背面多了一行焦字：', '「未尽。再来。」']);
    } });
  }
  function askDuel() {
    const s = peek();
    sfx('open');
    say(s.tries ? ['蚀轮螳抬起一条前臂，在脚下补了一刀，环又亮了起来。'] : ['蚀轮螳往后退了一步，把环里的一半让给你。', '两弯黑月一高一低，停住了。它在等你先动。'], () => G.ui.confirm('走进环里，和蚀轮螳决斗？可以随时从缺口退出。', duel));
  }
  const restText = () => { const m = Math.ceil(restMs() / 60e3), k = Math.max(1, (peek().need || 0) - wins()); return `砂还是烫的，它刚走不久。再等大约 ${m} 分钟，或者先打赢 ${k} 场别的战斗。`; };

  // ---------- the late bout ----------
  function bout() {
    const lv = G.clamp(topLv(), 56, 68);
    const mk = (sp, d, nick) => { const m = G.makeMon(sp, lv + d); if (nick) m.nick = nick; return m; };
    G.startBattle({ kind: 'trainer', foes: [mk('gale_2c', -2), mk('moss_3b', -2), mk('rock_3b', 0, '阿钝')], name: WHO, canCatch: false, canRun: true, backdrop: backdrop(), onEnd(res) {
      if (res.ran) return say([yan('不急。这回我不走。')]);
      if (!res.win) return say([yan('再来。我现在有的是时间。')]);
      if (step() >= 10) return say([yan('又输了。真好。')]);
      setStep(10);
      return say([yan('哈……'), yan('你看，没抖。'), '燕迟走进环里，用鞋尖把缺口那一段砂慢慢抹平，又从名帖上借了点火，把圆烧到了头。', yan('这个环，不用再等谁了。'), yan('明年这一天我还来。带着阿钝，和你们打一场普普通通的。')]);
    } });
  }
  function talkCorridor() {
    sfx('open');
    if (step() === 8) return restMs() ? say([yan('它去歇着了。'), restText()]) : say([yan('它快，也脆。别让它先把两弯月合上。'), yan('它肯低头的时候，胶囊要稳。手别抖。')]);
    if (step() === 9) {
      return say([yan('让我看看它。'), '胶囊一亮，蚀轮螳落在环里。它看见燕迟，双刃一低，退了半步，把对面的位置空了出来。', yan('……还是这副样子。'), yan('欠了十一年的那一场，我想还了。对手换成你们，行不行？')], () => G.ui.confirm('接受燕迟的决斗？她会派出三只星灵。', bout));
    }
    return say([yan('环合上了，场子还在。再打一场？')], () => G.ui.confirm('和燕迟再打一场？', bout));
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
      out.push(ring(area, { hot: area === 'pyra_3' ? 0.6 : 0, label: m[area] ? null : '焦黑的圆', mark: m[area] ? null : '?', click: () => readRing(area) }));
    } else if (area === 'pyra_3') out.push(ring(area, { hot: 1, label: '发烫的焦环', mark: '!', click: askShadows }));
    if (area === 'pyra_1' && n >= 1 && n <= 6) out.push(person(616, 388, n === 1 || n === 3 ? '!' : null, talkCamp));
    if (area === 'nebula_1' && n >= 6) out.push(ring(area, { hot: n === 6 ? 0.45 : 0, rings: 11, label: n === 6 ? '焦黑的圆' : null, mark: n === 6 ? '?' : null, click: n === 6 ? readShore : null }));
    if (area === 'nebula_2' && n >= 7) {
      const away = n === 8 && restMs() > 0, foe = n === 8 && !away, q = RING.nebula_2;
      out.push(ring(area, { hot: n === 7 ? 0.6 : n >= 10 ? 0.35 : away ? 0.5 : 1, rings: 11, closed: n >= 10, label: n === 7 ? '烧了十一遍的环' : away ? '还烫着的环' : null, mark: n === 7 ? '!' : null, click: n === 7 ? truth : away ? () => say([restText()]) : null }));
      if (foe) out.push({ id: 'lg_mantis_foe', x: q.x, y: q.y + 4, hw: 48, h: 112, label: '蚀轮螳', mark: '!', markColor: '#ff9a4a', onClick: askDuel, draw: (c, t) => drawFoe(c, q.x, q.y + 4, t) });
      if (n >= 8 || n === 7) out.push(person(392, 536, n === 9 ? '!' : null, n === 7 ? truth : talkCorridor));
    }
    return out;
  });

  G.legendMantis = { step, restMs }; // read-only view for tests and other modules
})();
