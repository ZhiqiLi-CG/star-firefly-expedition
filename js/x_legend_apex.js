// 传说试炼「周天七关」: the ultimate optional challenge, leading to 周天蛟 (js/data_legend_apex.js). Load after the core files.
// After the last guardian a graduated bronze arc lies on 诞生之环; brought to the bridge it grows into a three-ringed instrument.
// Each of its seven gates is a battle with one rule of its own. Gates open one after another and stay cleared. After the seventh
// the creature itself comes down to 诞生之环 and can be met again and again until it is caught.
// State: G.S.flags.lg_apex_st (missing = not started) = { arc, seen, done, tries:{n}, met, caught, told }
//   arc 1 = the arc is on board · done = number of gates cleared (0..7) · caught 1 = it travels with the pilot
(function () {
  'use strict';
  const G = window.G, TAU = Math.PI * 2, INK = '#141c3c', SP = 'legend_apex', ECHO = 'lg_apex_echo', DOC = '苏萤博士';
  const BACK = () => { const p = G.PLANETS.nebula, a = p && p.areas.find((x) => x.id === 'nebula_3'); return a ? a.backdrop : { theme: 'nebula', variant: 2, seed: 365 }; };

  // ---------- state ----------
  const EMPTY = { done: 0, tries: {} };
  const peek = () => { const s = G.S && G.S.flags && G.S.flags.lg_apex_st; return s && typeof s === 'object' ? s : EMPTY; };
  const st = () => { const f = G.S.flags, s = f.lg_apex_st && typeof f.lg_apex_st === 'object' ? f.lg_apex_st : (f.lg_apex_st = {}); s.done = s.done || 0; s.tries = s.tries || {}; return s; };
  const open = () => !!(G.S && G.S.flags && G.S.flags.boss_nebula);
  const saved = () => { if (G.quests.evaluate) G.quests.evaluate(); G.save(); if (G.hud.refresh) G.hud.refresh(); };
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* sound off */ } };
  const say = (lines, done) => G.ui.dialog(lines, { onDone: done });
  const ring = (t) => ({ s: '环上的刻字', t }), doc = (t) => ({ s: DOC, t });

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
  const NUM = ['', '一', '二', '三', '四', '五', '六', '七'];
  const GATES = [null,
    { name: '同色', rule: '选定一个属性。上场的星灵必须都带有它，派出别的颜色，这一关立刻作废。', short: (o) => `只许${G.ELS[o.el].name}系上场`,
      reward: { coins: 1500, items: { revive: 2 } }, foes: (o) => colourFoes(o.el),
      intro: ['外环亮了起来。七色的光在环上排成一圈，等你点中其中一种。', ring('「先认颜色。认得一种，才数得清一天的光。」')],
      story: ['外环停下。第一盏灯亮了。', ring('「外环，量远近。」'), '环上浮出一条细细的线，从翠原星一路画到星渊，又绕回来。', ring('「我绕着七颗星走。走完一圈，就在外环刻一度。」'), '你数了数那些刻度。它走过的圈数，比萤火号的航行日志还长。'] },
    { name: '空手', rule: '不许使用任何道具。手一伸进背包，这一关立刻作废。', short: () => '不许使用道具',
      reward: { coins: 1800, items: { potion3: 2 } }, foes: () => ['gale_2c', 'moss_1c', 'star_2c', 'bolt_3b', 'rock_1c'].map((s) => mk(2, s)),
      intro: ['环中央的光暗了一格，像在看你背包的扣子。', ring('「带来的东西，先放下。」')],
      story: ['第二盏灯亮了。中环缓缓转了半圈。', ring('「中环，量时辰。」'), ring('「你看见的那颗星，光是很久以前出发的。走了多久，我替它记着。」'), '中环上每一格都很窄，窄得只容得下一次眨眼。它连这个也刻。'] },
    { name: '守时', rule: `必须在 ${TUNE[3].turns} 个回合之内击倒所有对手。换手和用道具也算一回合。`, short: (o, b) => `剩 ${Math.max(0, TUNE[3].turns - b.turnNo)} 回合`,
      reward: { coins: 2000, items: { battery: 3 } }, foes: () => ['rock_3b', 'tide_1c', 'star_3b', 'moss_3b'].map((s) => mk(3, s)),
      intro: ['中环上的一格忽然亮了，接着是下一格。它已经开始数了。', ring('「光不等人。」')],
      story: ['最后一格停在半路上。第三盏灯亮了。', ring('「内环，空的。」'), '你凑近去看。最里面那道环磨得发亮，一个刻度也没有。', ring('「我刻过很多回。每一回，刻痕都自己平了。」'), '它没有说内环是量什么的。'] },
    { name: '中的', rule: '每回合结束时，对手恢复四分之一体力。只有当回合用「效果拔群」的招式打中它，才能打断。', short: (o, b) => (b.lgHeal === 1 ? '上回合：打断了' : b.lgHeal === 2 ? '上回合：让它恢复了' : '用克制的招式打断恢复'),
      reward: { coins: 2200, items: { notes: 6 } }, foes: () => G.pick([['flame_1c', 'gale_1c', 'rock_1c', 'star_1c'], ['tide_2c', 'moss_2c', 'bolt_2c', 'star_2c']]).map((s) => mk(4, s)),
      intro: ['三道环错开，留出一条细缝。从缝里看过去，对面的影子正在慢慢长好。', ring('「偏一点，就等于没有打中。」')],
      story: ['第四盏灯亮了。一粒星屑从环上掉下来，落在正中。', ring('「星星会动。」'), ring('「慢得很，一个人一辈子也看不出来。可我刻的度，是照着它们刻的。」'), '你忽然发现，外环上最老的那些刻度，每一道都歪着，朝着同一边。'] },
    { name: '三人行', rule: '整场最多派出三只星灵。第四只一上场，这一关立刻作废；三只都倒下，也算输。', short: (o, b) => `已上场 ${b.lgUsed ? b.lgUsed.length : 0} / 3`,
      reward: { coins: 2500, items: { capsule3: 4 } }, foes: () => ['plain_1c', 'tide_3b', 'flame_3b', 'gale_3b'].map((s) => mk(5, s)),
      intro: ['三道环各自亮起一盏灯，剩下的都灭了。', ring('「环有三道。你也只带三个。」')],
      story: ['第五盏灯亮了。', ring('「尺子量得了山，量得了海，量不了它自己。」'), ring('「我知道我歪了，不知道歪在哪里。要找一样不会变的东西，对一对。」'), ring('「我试过灯塔，试过山，试过最亮的那颗星。都会变。」')] },
    { name: '易色', rule: `对手每 ${TUNE[6].every} 个回合换一种属性，下一种会提前告诉你。属性变了，它的招式也跟着变。`, short: (o, b) => (b.lgTint ? `${G.ELS[b.lgTint.now].name}系 · ${b.lgTint.left} 回合后变${G.ELS[b.lgTint.next].name}系` : ''),
      reward: { coins: 2800, items: { notes: 8, remint: 2 } }, foes: () => [mk(6, ECHO, '环中影')], battle: { kind: 'boss' },
      intro: ['环里游出一道长长的影子。你刚看清它的颜色，颜色就变了。', ring('「规矩会变。你呢？」')],
      story: ['影子散了，第六盏灯亮了。', ring('「从前遇到过一个飞船上的人。」'), ring('「赢了是那样，输了也是那样。答应过的事，换了多少条规矩都没有变过。」'), ring('「那一回，三道环都对准了。」'), '灯火晃了一下。', ring('「后来他老了。环又慢慢歪了。」')] },
    { name: '满刻', rule: '周天蛟本尊，全力以赴。体力每降三分之一换一道环：外环起护壁，中环敲时辰，内环褪去星光。', short: (o, b) => ['', '外环 · 每三回合重起护壁', '中环 · 每三回合敲一次时辰', '内环 · 星光已褪，只剩普系'][b.lgPhase || 1],
      reward: { coins: 5000, items: { lg_apex_cap: 3 } }, foes: () => { setEl(['star', 'plain']); const m = mk(7, ECHO, '周天蛟'); m.iv = 31; setMoves(m, LAST[1]); return [m]; }, battle: { kind: 'boss' },
      intro: ['六盏灯同时暗了下去。舰桥的窗外，有什么东西正在绕过来。很长，绕了很久。', '三道铜环从窗的一边转到另一边。环的中间，一双红色的眼睛看着你。', ring('「最后一度，我自己来量。」')],
      story: ['七盏灯全亮了。三道环越转越慢，停在同一个方向上，正对着你。', ring('「一圈天，三百六十五度，又四分之一。」'), ring('「那四分之一，从来没有人量准过。我也没有。」'), '你想起内环。空着，磨得发亮。', ring('「不是考你有多强。七条规矩，换了七回。我看的是，换到最后，你还是不是第一关那个人。」'), ring('「准了。」'), '铜弧轻轻一转，指向窗外：星渊，诞生之环。', doc('……仪器读数全部归零了。{name}，它在等你。这次好像不是要考试。')] },
  ];
  const count = (el) => G.S.team.filter(has(el)).length;

  G.ITEMS.lg_apex_cap = { name: '周天胶囊', kind: 'ball', mult: 3.6, desc: '用铜环上磨下来的碎屑做成的胶囊，外壳上刻着三百六十五道细线。商店里买不到。' };
  G.ITEMS.lg_apex_arc = { name: '半截铜弧', kind: 'story', desc: '刻满细格的铜弧。数到最后一格，末尾还多出一小段，没有刻满。' };
  G.ITEMS.lg_apex_mark = { name: '四分之一度', kind: 'story', desc: '内环上留下的一小格刻痕的拓片，格子里刻着你的名字。' };

  // ---------- log ----------
  const Q = (id, title, desc, value, reward, req) => G.quests.add({ id: 'lg_apex_' + id, tag: '周天', title, goal: 1, value: () => (value() ? 1 : 0), reward, req: [req], get desc() { return desc(); } });
  Q('q0', '没刻满的铜弧', () => '星渊·诞生之环的地上，斜插着一截刻满细格的铜弧。去看看它指着哪里。', () => peek().arc, { coins: 500 }, 'm_boss_nebula');
  for (let n = 1; n <= 7; n++) Q('q' + n, `周天七关 · 第${NUM[n]}关「${GATES[n].name}」`, () => `在萤火号舰桥的三环仪上挑战第${NUM[n]}关。${GATES[n].rule}`, () => peek().done >= n, GATES[n].reward, 'lg_apex_q' + (n - 1));
  Q('q8', '周天', () => '七盏灯都亮了。周天蛟停在星渊·诞生之环，等你把胶囊递过去。失手了它也不走，随时可以再去。', () => peek().caught, { coins: 8000, items: { lg_apex_mark: 1 } }, 'lg_apex_q7');

  // ---------- the rules inside a battle ----------
  // The engine knows nothing of the gates: every battle object started with opts.lgApex gets its public calls wrapped. A step
  // that breaks a rule is stopped before it happens (no item is lost), and the battle ends there with result.broke = the reason.
  const create = G.Battle.create;
  G.Battle.create = function (opts) { const b = create.apply(this, arguments); if (opts && opts.lgApex) guard(b, opts.lgApex); return b; };

  function guard(b, o) {
    const n = o.n, T = TUNE[n], team = G.S.team, used = (b.lgUsed = []), start = b.start, turn = b.turn, choose = b.chooseSwitch;
    const msg = (ev, t) => ev.push({ t: 'msg', text: t }), seen = () => { const m = b.active(); if (m && !used.includes(m.uid)) used.push(m.uid); };
    const allowed = (m) => (n === 1 ? has(o.el)(m) : n === 5 ? used.includes(m.uid) || used.length < 3 : true);
    const banText = () => (n === 1 ? `它身上没有${G.ELS[o.el].name}系的光` : '这是第四只了');
    function fail(ev, why) {
      const i = ev.findIndex((e) => e.t === 'needSwitch'); if (i >= 0) ev.splice(i, 1);
      b.over = true; b.needSwitch = false; b.result = { win: false, ran: true, caught: null, broke: why };
      msg(ev, `三道环猛地停住了。${why}。`); msg(ev, '这一关不算，从头再来。'); ev.push({ t: 'end', result: b.result, how: 'broke' });
      strip(null); return ev;
    }
    const heal = (ev, frac) => { const f = b.foe(), mx = b.maxHp(f), amt = Math.min(mx - f.hp, Math.floor(mx * frac)); if (amt > 0) { f.hp += amt; ev.push({ t: 'hp', side: 'f', hp: f.hp, max: mx, amt, kind: 'heal' }); } return amt; };
    const stage = (ev, side, stat, d) => { const cur = side.st[stat], nv = G.clamp(cur + d, -6, 6); if (nv !== cur) { side.st[stat] = nv; ev.push({ t: 'stage', side: side.key, stat, n: nv - cur }); } };
    const wall = (ev) => { const f = b.foe(), amt = Math.floor(b.maxHp(f) / 9); b.f.shield = amt; b.f.shieldName = '外环'; ev.push({ t: 'shield', side: 'f', left: amt, gain: amt, absorbed: 0 }); msg(ev, `外环横在身前，可以挡下 ${amt} 点伤害！`); };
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
        msg(ev, '外环静了下来，中环开始走动。嗒。嗒。');
        if (f.status) { f.status = null; ev.push({ t: 'status', side: 'f', s: null }); }
        for (const k of Object.keys(b.f.st)) if (b.f.st[k] < 0) stage(ev, b.f, k, -b.f.st[k]);
        stage(ev, b.f, 'spe', 1); msg(ev, '周天蛟身上的削弱一扫而空，速度提高了！');
      } else if (p === 3) {
        msg(ev, '三道环同时落下，露出最里面那道空白的内环。'); setEl(['plain']);
        stage(ev, b.f, 'atk', 1); stage(ev, b.f, 'spa', 1); stage(ev, b.f, 'def', -1); stage(ev, b.f, 'spd', -1);
        msg(ev, '周天蛟收起了星光，只剩普系！攻势更猛，也没有环替它挡着了。');
      }
      setMoves(f, LAST[p]); refresh(ev);
    }

    function after(ev, before) { // the rule's own move at the end of a turn
      seen();
      if (n === 1 || n === 5) { if (!b.over && b.needSwitch && !team.some((m) => m.hp > 0 && allowed(m))) return fail(ev, n === 1 ? `${G.ELS[o.el].name}系的伙伴都倒下了` : '三只都倒下了'); }
      if (n === 3 && !b.over && b.turnNo >= T.turns) return fail(ev, `${T.turns} 个回合已经数完了`);
      if (b.over) return ev;
      const cut = ev.findIndex((e) => e.t === 'needSwitch'), tail = cut >= 0 ? ev.splice(cut) : [], f = b.foe(), same = f === before && f.hp > 0;
      if (n === 4) {
        const hit = ev.some((e) => e.t === 'hit' && e.side === 'f' && e.mult > 1);
        b.lgHeal = 0;
        if (same && hit) { b.lgHeal = 1; if (f.hp < b.maxHp(f)) msg(ev, '正中要害，环的光断了一下，对手没能恢复！'); }
        else if (same) { const a = heal(ev, T.heal); if (a) { b.lgHeal = 2; msg(ev, `没有打中弱点。环转过一格，对手恢复了 ${a} 点体力！`); } }
      }
      if (n === 6 && same && --b.lgTint.left <= 0) { ti++; tint(); msg(ev, `影子换了颜色，现在是${G.ELS[b.lgTint.now].name}系！下一种：${G.ELS[b.lgTint.next].name}系。`); refresh(ev); }
      if (n === 7 && same) {
        const h = f.hp / b.maxHp(f), p = h > 2 / 3 ? 1 : h > 1 / 3 ? 2 : 3;
        if (p > b.lgPhase) phase(ev, p);
        else if (++clock % 3 === 0) {
          if (b.lgPhase === 1) wall(ev);
          else if (b.lgPhase === 2) {
            const m = b.active();
            msg(ev, '中环敲响了一个时辰。'); for (const k of Object.keys(b.p.st)) if (b.p.st[k] > 0) stage(ev, b.p, k, -b.p.st[k]);
            if (m && m.hp > 1) { const d = Math.min(m.hp - 1, Math.floor(b.maxHp(m) / 8)); m.hp -= d; ev.push({ t: 'hp', side: 'p', hp: m.hp, max: b.maxHp(m), amt: -d, kind: 'recoil' }); }
            msg(ev, `${G.monName(m)} 身上的强化都过时了，还挨了一记余震！`);
          }
        }
      }
      ev.push(...tail); return ev;
    }
    const polish = (ev) => { ev.forEach((e) => { if (e.t === 'msg') e.text = e.text.replace('成功击败了星球首领！', '三道环停了下来。').replace('挡住了去路！', '缓缓转动起来。'); }); tidy(); strip(b, o); return ev; };

    b.start = () => {
      if (n === 6) tint(); if (n === 7) { setEl(['star', 'plain']); b.lgPhase = 1; }
      const ev = start(); seen();
      if (b.over) return polish(ev);
      if (n === 1 && !allowed(b.active())) return fail(ev, banText());
      msg(ev, `【${GATES[n].name}】${GATES[n].rule}`);
      if (n === 6) msg(ev, `现在是${G.ELS[b.lgTint.now].name}系，下一种：${G.ELS[b.lgTint.next].name}系。`);
      if (n === 7) { wall(ev); refresh(ev); }
      return polish(ev);
    };
    b.turn = (act) => {
      if (b.over || b.needSwitch || !act) return turn(act);
      if (n === 2 && act.t === 'item' && G.itemCount(act.id) > 0) return fail([], '你把手伸进了背包');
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
    d.appendChild(G.ui.el('div', { class: 'lg-apex-strip', role: 'status' }, [G.ui.el('b', { text: `第${NUM[o.n]}关 · ${GATES[o.n].name}` }), G.ui.el('span', { text: GATES[o.n].short(o, b) })]));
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
    G.startBattle(Object.assign({ kind: 'trainer', foes, name: `周天七关 · ${g.name}`, canCatch: false, canRun: true, noPendant: true, backdrop: BACK(), bossHp: TUNE[n].hp, lgApex: o, onEnd: (res) => finish(n, res) }, g.battle || {}));
  }
  function finish(n, res) {
    tidy(); setEl(['star', 'plain']);
    if (res.win) {
      const s = st(), first = s.done < n;
      if (first) { s.done = n; sfx('win'); }
      saved();
      return say(first ? GATES[n].story : ['灯又亮了一遍。三道环朝你点了点头，如果环也会点头的话。']);
    }
    if (res.broke) return say([ring(`「${res.broke}。」`), '灯灭了。三道环退回原来的位置，等你再来。'], panel);
    if (res.ran) return say(['你退了出来。三道环慢慢停住，没有责怪的意思。'], panel);
    return say([ring('「差一点。差多少，我替你记着。」'), '这一关随时可以重来。前面亮过的灯，不会灭。']);
  }

  function ask(n) {
    const g = GATES[n];
    if (n === 1) return pickColour();
    G.ui.modal({
      title: `第${NUM[n]}关 · ${g.name}`, compact: true,
      body: [G.ui.el('p', { class: 'lg-apex-rule', text: g.rule }), G.ui.el('p', { class: 'muted', text: '开始之前，三环仪会让全队恢复到最好的状态。' })],
      buttons: [{ label: '再想想', onClick: (close) => { close(); panel(); } }, { label: '开始', primary: true, onClick: (close) => { close(); begin(n); } }],
    });
  }
  const begin = (n, el) => (peek().done < n && !peek().tries[n] ? say(GATES[n].intro, () => run(n, el)) : run(n, el));
  function pickColour() {
    const els = Object.keys(G.ELS).filter(count); let m = null;
    m = G.ui.modal({
      title: '第一关 · 选一种颜色', closable: true,
      body: [G.ui.el('p', { class: 'lg-apex-rule', text: GATES[1].rule }), G.ui.el('p', { class: 'muted', text: '队伍里有几只这个属性的星灵，对面就来几个对手，最多三个。开始前全队会恢复。' }),
        G.ui.el('div', { class: 'lg-apex-cols' }, els.map((e) => G.ui.el('button', { class: 'btn lg-apex-col', 'data-el': e, style: { borderColor: G.ELS[e].color }, onclick: () => { m.close(); begin(1, e); } }, [G.ui.elChip(e), G.ui.el('span', { text: `${count(e)} 只` })])))],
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
  const rewardText = (r) => [r.coins + ' 星币'].concat(Object.keys(r.items || {}).map((id) => G.ITEMS[id].name + '×' + r.items[id])).join('、');
  function panel() {
    css(); const E = G.ui.el, done = peek().done; let m = null;
    const cv = E('canvas', { width: 260, height: 240, style: 'width:130px;height:120px;flex:none' }), c = cv.getContext('2d');
    const paint = () => { if (!cv.isConnected && m) return; c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, 130, 120); drawRings(c, 65, 60, 46, G.t, done); requestAnimationFrame(paint); };
    const rows = [1, 2, 3, 4, 5, 6, 7].map((n) => {
      const g = GATES[n], ok = done >= n, now = done + 1 === n, tries = peek().tries[n] || 0, go = (f) => () => { m.close(); f(); };
      return E('div', { class: ['lg-apex-row', ok && 'ok', now && 'now', !ok && !now && 'lock'], 'data-gate': String(n) }, [
        E('span', { class: 'lg-apex-lamp', text: NUM[n] }),
        E('div', { class: 'lg-apex-tx' }, [E('b', { text: g.name }), E('span', { text: g.rule }), E('small', { text: ok ? '灯已亮 · 奖励已领取' : now ? `可以挑战${tries ? `（试过 ${tries} 次）` : ''} · 奖励：${rewardText(g.reward)}` : `先点亮第${NUM[n - 1]}盏灯 · 奖励：${rewardText(g.reward)}` })]),
        E('div', { class: 'lg-apex-btns' }, ok ? [E('button', { class: 'btn small', text: '刻字', onclick: go(() => say(g.story, panel)) }), E('button', { class: 'btn small', text: '重走', onclick: go(() => ask(n)) })]
          : now ? [E('button', { class: 'btn small primary', text: '挑战', onclick: go(() => ask(n)) })] : []),
      ]);
    });
    m = G.ui.modal({ title: '周天七关', wide: true, body: [
      E('div', { class: 'lg-apex-top' }, [cv, E('div', {}, [
        E('p', { text: peek().caught ? '三道环安静地转着。内环上多了一小格。' : done >= 7 ? '七盏灯全亮了。铜弧指着星渊·诞生之环。' : '三道铜环，七盏灯。每一关有一条自己的规矩，破了规矩就从这一关重来。' }),
        E('p', { class: 'muted', text: '关卡一道一道地开，亮过的灯不会灭。对手的等级跟着你队伍里最强的三只走。' })])]), ...rows] });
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
    say(['地上斜插着半截铜弧。弧上刻满了细密的格子，一格挨着一格。', '你数到三百六十五。末尾还剩一小段，没有刻满。', '你刚把它拔出来，它自己转了一下，稳稳指向萤火号停靠的方向。'], () => { st().arc = 1; if (!G.itemCount('lg_apex_arc')) G.addItem('lg_apex_arc', 1); sfx('coin'); G.ui.toast('获得了「半截铜弧」。把它带回舰桥看看。', 3600); saved(); });
  }
  function useStand() {
    sfx('open'); const s = st();
    if (s.seen) return panel();
    say(['铜弧一放上舰桥的空底座，就自己长了起来：一道环，两道环，三道环，一层套着一层。', doc('这是一台仪器。……不对，这是谁身上的一片。'), doc('老领航员把一圈天分成三百六十五度，又四分之一。整数好记，那四分之一谁也量不准。'), doc('外环上有七个灯座，全是灭的。旁边刻着字，你念念看？'), ring('「七关，七条规矩。过得去，我来见你。」')], () => { s.seen = 1; if (G.itemCount('lg_apex_arc')) G.addItem('lg_apex_arc', -1); saved(); panel(); });
  }
  const topLv = () => G.S.team.reduce((m, q) => Math.max(m, q.lv), 1);
  function meet() {
    const s = st(), first = !s.met; sfx('open');
    say(first ? ['诞生之环的上空，三道铜环慢慢合拢，又慢慢分开。它从环里探出头，长须垂到水面上。', ring('「你量过我七回。该我把自己交给你量了。」'), '它没有摆出架势，可三道环还在转。想靠近，总得先跟上它的步子。'] : ['它绕了一圈，又回到你面前。三道环让出一条路。'], () => G.ui.confirm('靠近周天蛟？把它的步子缓下来，再递出胶囊。失手也没关系，它不会走。', () => {
      st().met = 1; const foe = G.makeMon(SP, G.clamp(topLv(), 72, 84)); foe.iv = Math.max(foe.iv, 26); setMoves(foe, ['apex_align', 'apex_quarter', 'apex_round', 'star_nebula']); foe.hp = G.statsOf(foe).hp; G.save();
      G.startBattle({ kind: 'wild', foes: [foe], name: '周天蛟', canCatch: true, canRun: true, backdrop: BACK(), onEnd(res) {
        if (res.caught) { st().caught = 1; saved(); return say(['胶囊合上的时候，三道环一道一道套了进去，最后只剩一声很轻的「嗒」。', '舰桥传来消息：内环上多了一小格刻痕。四分之一度，不多不少。', '格子里刻着你的名字：{name}。', doc('原来那四分之一度不是误差。它在走，我们也在走，机器永远差一点。最后这一段，得有人自己走过去。')]); }
        saved();
        return say(res.win ? ['它低下头，伏在水面上歇了一会儿。三道环没有停。', '过了片刻，它又绕了回来，像是在说：再来。'] : res.ran ? ['你退后几步。它停在原处，没有走。'] : ['你在医疗舱里醒来。窗外很远的地方，三道环还停在诞生之环的上空。']);
      } });
    }));
  }
  G.worldExt = G.worldExt || []; G.shipExt = G.shipExt || [];
  G.worldExt.push((pid, aid) => {
    if (aid !== 'nebula_3' || !open()) return [];
    const s = peek();
    if (!s.arc) return [{ id: 'lg_apex_arc', x: 575, y: 442, hw: 30, h: 56, label: '半截铜弧', mark: '!', markColor: '#ffd23f', draw: (c, t, h) => drawArc(c, 575, 442, t, h), onClick: findArc }];
    if (s.done >= 7 && !s.caught) return [{ id: 'lg_apex_self', x: 600, y: 420, hw: 40, h: 278, label: '周天蛟', mark: '!', markColor: '#ffd23f', draw: (c, t) => { drawSky(c, 600, 420, t); }, onClick: meet }];
    return [];
  });
  G.shipExt.push((room) => (room === 'bridge' && open() && peek().arc ? [{ id: 'lg_apex_stand', x: 150, y: 512, hw: 40, h: peek().seen ? 116 : 52, label: peek().seen ? '三环仪' : '空底座', mark: !peek().seen || (peek().done < 7) ? '!' : null, markColor: '#ffd23f', draw: (c, t, h) => drawStand(c, 150, 512, t, h), onClick: useStand }] : []));

  G.lgApex = { GATES, TUNE, ECHO, foesFor: (n, el) => { const o = { n, el }, foes = GATES[n].foes(o); o.foe = foes[0]; return Object.assign({ kind: 'trainer', foes, bossHp: TUNE[n].hp, canRun: false, lgApex: o }, GATES[n].battle || {}); }, panel };
})();
