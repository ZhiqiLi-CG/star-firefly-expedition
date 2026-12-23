// 星萤远征 battle engine: pure rules, no DOM.
// G.Battle.create(opts) -> battle object. Every call that advances the battle (start / turn / chooseSwitch)
// resolves immediately (state is mutated at once) and returns an ordered list of events that battle_ui.js
// plays back. Event types:
//   msg{text} · send{side,snap} · recall{side} · use{side,move,el,cat} · miss{side} ·
//   hit{side,amt,hp,max,mult,crit,el,cat} · hp{side,hp,max,amt,kind} · status{side,s} · stage{side,stat,n} ·
//   zzz{side} · faint{side} · itemfx{side,id,active} · throw{item} · shake{n} · capture{ok} ·
//   exp{uid,active,n,frac} · lv{uid,active,lv,more} · learn{uid,active,move} · evolve{uid,active,from,to} ·
//   snap{side,snap} · coins{n} · emit{name,data} · flee{} · needSwitch{} · end{result,how}
// side: 'p' (player) | 'f' (foe).
(function () {
  const G = window.G;

  const STAT_NAMES = { atk: '攻击', def: '防御', spa: '特攻', spd: '特防', spe: '速度', acc: '命中' };
  const STATUS = {
    burn: { name: '灼伤', color: '#f0703c', get: '被灼伤了！' },
    poison: { name: '中毒', color: '#b36ee6', get: '中毒了！' },
    para: { name: '麻痹', color: '#e8c22a', get: '麻痹了，可能会无法行动！' },
    sleep: { name: '睡眠', color: '#7d8fb8', get: '睡着了！' },
  };
  // an element that is immune to a status
  const IMMUNE = { burn: 'flame', para: 'bolt' };
  const STRUGGLE = { id: '_struggle', name: '拼命挣扎', el: null, cat: 'phys', pow: 50, acc: 0, pp: 1, pri: 0, desc: '', fx: [] };
  const ACT_PRI = 7; // switch / item / run happen before any move
  const ITEM_KINDS = ['heal', 'cure', 'revive', 'pp', 'ball'];

  const stageMult = (n) => (n >= 0 ? (2 + n) / 2 : 2 / (2 - n));
  const accMult = (n) => (n >= 0 ? (3 + n) / 3 : 3 / (3 - n));
  const freshStages = () => ({ atk: 0, def: 0, spa: 0, spd: 0, spe: 0, acc: 0 });
  const elsOf = (mon) => {
    const e = G.SPECIES[mon.sp] && G.SPECIES[mon.sp].el;
    return Array.isArray(e) ? e : e ? [e] : [];
  };
  const maxHp = (mon) => G.statsOf(mon).hp;
  const expFrac = (mon) => {
    if (mon.lv >= 100) return 1;
    const lo = G.expFor(mon.lv), hi = G.expFor(mon.lv + 1);
    return G.clamp((mon.exp - lo) / (hi - lo), 0, 1);
  };
  const isDamaging = (M) => M.cat !== 'stat' && (M.pow || 0) > 0;
  // default target of an fx entry
  const fxTarget = (f) => {
    if (f.to) return f.to;
    if (f.k === 'status') return 'foe';
    if (f.k === 'stage') return f.n > 0 ? 'self' : 'foe';
    return 'self';
  };

  function create(opts) {
    opts = opts || {};
    const kind = opts.kind || 'wild';
    const b = {
      opts, kind, over: false, result: null, needSwitch: false, turnNo: 0, runTries: 0,
      defeated: [], caught: null,
    };
    let ev = [];
    const vol = {}; // uid -> {sleep: turns left}
    const mkSide = (key, team) => ({ key, team, idx: -1, mon: null, st: freshStages(), flinch: false, captured: false, downUid: null });
    const P = (b.p = mkSide('p', G.S.team));
    const F = (b.f = mkSide('f', opts.foes || []));
    let part = new Set(); // uids of player mons that fought the current foe

    const out = (e) => { ev.push(e); return e; };
    const say = (text) => out({ t: 'msg', text });
    const take = () => { const r = ev; ev = []; return r; };
    const nm = (mon) => G.monName(mon);
    const who = (side) => {
      const n = nm(side.mon);
      if (side.key === 'p') return n;
      return kind === 'wild' ? '野生的' + n : kind === 'boss' ? '首领' + n : '对手的' + n;
    };
    const other = (side) => (side === P ? F : P);

    function snap(side) {
      const m = side.mon;
      const s = { uid: m.uid, sp: m.sp, name: nm(m), lv: m.lv, hp: m.hp, max: maxHp(m), status: m.status, els: elsOf(m) };
      if (side.key === 'p') s.frac = expFrac(m);
      else { s.foeIdx = side.idx; s.foeCount = side.team.length; }
      return s;
    }

    function speed(side) {
      const m = side.mon;
      return Math.floor(G.statsOf(m).spe * stageMult(side.st.spe) * (m.status === 'para' ? 0.5 : 1));
    }

    function sendOut(side, i) {
      side.idx = i; side.mon = side.team[i]; side.st = freshStages(); side.flinch = false; side.captured = false; side.downUid = null;
      const m = side.mon;
      if (m.status === 'sleep' && !(vol[m.uid] && vol[m.uid].sleep > 0)) vol[m.uid] = { sleep: G.randInt(1, 3) };
      if (side === F) {
        G.markSeen(m.sp);
        part = new Set();
        if (P.mon && P.mon.hp > 0) part.add(P.mon.uid);
      } else {
        part.add(m.uid);
      }
      out({ t: 'send', side: side.key, snap: snap(side) });
    }

    const nextFoeIndex = () => {
      for (let i = F.idx + 1; i < F.team.length; i++) if (F.team[i].hp > 0) return i;
      return -1;
    };
    const hasUsable = (mon) => mon.moves.some((r) => r.pp > 0 && G.MOVES[r.id]);
    const canSwitchTo = (i) => !b.over && i >= 0 && i < P.team.length && P.team[i].hp > 0 && i !== P.idx;
    const canCatch = () => !!opts.canCatch && kind === 'wild' && !!F.mon && F.mon.hp > 0 && !F.captured;
    function canUseItemOn(id, mon) {
      const it = G.ITEMS[id];
      if (!it || !mon) return false;
      if (it.kind === 'heal') return mon.hp > 0 && mon.hp < maxHp(mon);
      if (it.kind === 'cure') return mon.hp > 0 && !!mon.status;
      if (it.kind === 'revive') return mon.hp <= 0;
      if (it.kind === 'pp') return mon.moves.some((r) => G.MOVES[r.id] && r.pp < G.MOVES[r.id].pp);
      return false;
    }

    // ---------------- damage ----------------
    function damage(A, D, M, crit, r) {
      const phys = M.cat === 'phys';
      const am = A.mon, dm = D.mon, sa = G.statsOf(am), sd = G.statsOf(dm);
      let aSt = A.st[phys ? 'atk' : 'spa'], dSt = D.st[phys ? 'def' : 'spd'];
      if (crit) { aSt = Math.max(0, aSt); dSt = Math.min(0, dSt); }
      let atk = sa[phys ? 'atk' : 'spa'] * stageMult(aSt);
      const def = Math.max(1, sd[phys ? 'def' : 'spd'] * stageMult(dSt));
      if (phys && am.status === 'burn') atk *= 0.5;
      const base = ((2 * am.lv) / 5 + 2) * (M.pow || 0) * atk / def / 50 + 2;
      const stab = M.el && elsOf(am).includes(M.el) ? 1.5 : 1;
      const mult = M.el ? G.typeMult(M.el, elsOf(dm)) : 1;
      const dmg = Math.max(1, Math.floor(base * stab * mult * (crit ? 1.5 : 1) * (r == null ? G.rand(0.85, 1) : r)));
      return { dmg, mult };
    }

    // ---------------- faint / rewards ----------------
    function faint(side) {
      const m = side.mon;
      if (side.downUid === m.uid) return;
      side.downUid = m.uid;
      m.hp = 0; m.status = null; delete vol[m.uid];
      out({ t: 'faint', side: side.key });
      say(`${who(side)} 倒下了！`);
      if (side === F) foeDefeated(m);
    }

    function foeDefeated(foe) {
      b.defeated.push(foe);
      out({ t: 'emit', name: 'defeat', data: { sp: foe.sp, kind } });
      const alive = P.team.filter((m) => part.has(m.uid) && m.hp > 0);
      if (!alive.length) return;
      const total = G.expYield(foe, kind === 'boss');
      const each = Math.max(1, Math.floor(total / alive.length));
      for (const m of alive) giveExp(m, each);
    }

    function giveExp(m, n) {
      if (m.lv >= 100) return;
      const active = m === P.mon;
      let sp = m.sp;
      const label = () => m.nick || (G.SPECIES[sp] ? G.SPECIES[sp].name : '星灵');
      const name0 = label();
      const res = G.gainExp(m, n);
      const lvls = res.filter((e) => e.t === 'lv').length;
      out({ t: 'exp', uid: m.uid, active, n, frac: lvls ? 1 : expFrac(m) });
      say(`${name0} 获得了 ${n} 点经验值！`);
      let seen = 0;
      for (const e of res) {
        if (e.t === 'lv') {
          seen++;
          out({ t: 'lv', uid: m.uid, active, lv: e.lv, more: seen < lvls });
          say(`${label()} 升到了 Lv.${e.lv}！`);
        } else if (e.t === 'learn') {
          const mv = G.MOVES[e.move] ? G.MOVES[e.move].name : e.move;
          out({ t: 'learn', uid: m.uid, active, move: e.move });
          if (e.forgot) {
            const fg = G.MOVES[e.forgot] ? G.MOVES[e.forgot].name : e.forgot;
            say(`${label()} 忘记了「${fg}」，学会了新技能「${mv}」！`);
          } else say(`${label()} 学会了新技能「${mv}」！`);
        } else if (e.t === 'evolve') {
          say(`咦？${label()} 的身体闪耀起来了……`);
          out({ t: 'evolve', uid: m.uid, active, from: e.from, to: e.to });
          const toName = G.SPECIES[e.to] ? G.SPECIES[e.to].name : e.to;
          say(`${label()} 进化成了 ${toName}！`);
          sp = e.to;
        }
      }
      if (active) out({ t: 'snap', side: 'p', snap: snap(P) });
    }

    function coinReward() {
      let n = 0;
      for (const m of b.defeated) {
        if (kind === 'boss') n += 150 + m.lv * 12;
        else if (kind === 'tower') n += 40 + m.lv * 6;
        else if (kind === 'trainer') n += 30 + m.lv * 5;
        else n += 6 + m.lv * 2 + G.randInt(0, 5);
      }
      return n;
    }

    function finish(how) {
      if (b.over) return;
      b.over = true;
      if (how === 'win') {
        say(kind === 'boss' ? '成功击败了星球首领！' : '战斗胜利！');
        const n = coinReward();
        if (n > 0) {
          G.S.coins = (G.S.coins || 0) + n;
          out({ t: 'coins', n });
          say(`获得了 ${n} 星币！`);
        }
        b.result = { win: true, ran: false, caught: b.caught };
      } else if (how === 'lose') {
        say('队伍里的星灵都失去了战斗能力……');
        b.result = { win: false, ran: false, caught: b.caught };
      } else if (how === 'caught') {
        b.result = { win: false, ran: false, caught: b.caught };
      } else {
        b.result = { win: false, ran: true, caught: null };
      }
      out({ t: 'end', result: b.result, how });
    }

    // ---------------- fx ----------------
    function applyFx(f, A, D, isStat, first) {
      const ch = f.ch == null ? 100 : f.ch;
      const roll = () => ch >= 100 || Math.random() * 100 < ch;
      switch (f.k) {
        case 'status': {
          const T = fxTarget(f) === 'self' ? A : D, m = T.mon;
          if (m.hp <= 0 || !STATUS[f.s]) return false;
          if (!roll()) { if (isStat) say('但是没有效果……'); return false; }
          if (m.status) { if (isStat) say(`${who(T)} 已经处于${STATUS[m.status].name}状态了！`); return false; }
          if (IMMUNE[f.s] && elsOf(m).includes(IMMUNE[f.s])) { if (isStat) say(`${who(T)} 不会陷入${STATUS[f.s].name}状态！`); return false; }
          m.status = f.s;
          if (f.s === 'sleep') vol[m.uid] = { sleep: G.randInt(1, 3) };
          out({ t: 'status', side: T.key, s: f.s });
          say(`${who(T)} ${STATUS[f.s].get}`);
          return true;
        }
        case 'stage': {
          const T = fxTarget(f) === 'self' ? A : D;
          if (T.mon.hp <= 0 || !(f.stat in T.st) || !f.n) return false;
          if (!roll()) { if (isStat) say('但是没有效果……'); return false; }
          const cur = T.st[f.stat], nv = G.clamp(cur + f.n, -6, 6), d = nv - cur;
          if (d === 0) { say(`${who(T)} 的${STAT_NAMES[f.stat]}已经无法再${f.n > 0 ? '提高' : '降低'}了！`); return false; }
          T.st[f.stat] = nv;
          out({ t: 'stage', side: T.key, stat: f.stat, n: d });
          say(`${who(T)} 的${STAT_NAMES[f.stat]}${Math.abs(d) >= 2 ? '大幅' : ''}${d > 0 ? '提高' : '降低'}了！`);
          return true;
        }
        case 'heal': {
          const m = A.mon;
          if (m.hp <= 0) return false;
          const mx = maxHp(m), amt = Math.min(mx - m.hp, Math.max(1, Math.floor((mx * (f.pct || 50)) / 100)));
          if (amt <= 0) { if (isStat) say(`${who(A)} 的体力已经是满的了！`); return false; }
          m.hp += amt;
          out({ t: 'hp', side: A.key, hp: m.hp, max: mx, amt, kind: 'heal' });
          say(`${who(A)} 恢复了 ${amt} 点体力！`);
          return true;
        }
        case 'flinch': {
          if (!first || D.mon.hp <= 0) return false;
          if (roll()) D.flinch = true;
          return false;
        }
        default:
          return false; // drain / recoil / multi / crit are handled in the damage path
      }
    }

    // ---------------- one move ----------------
    function doMove(A, D, ref, first) {
      const am = A.mon, an = who(A);
      if (am.status === 'sleep') {
        const v = vol[am.uid] || (vol[am.uid] = { sleep: G.randInt(1, 3) });
        if (v.sleep > 0) {
          v.sleep--;
          out({ t: 'zzz', side: A.key });
          say(`${an} 正在呼呼大睡……`);
          return;
        }
        am.status = null; delete vol[am.uid];
        out({ t: 'status', side: A.key, s: null });
        say(`${an} 醒过来了！`);
      }
      if (A.flinch) { A.flinch = false; say(`${an} 畏缩了，无法行动！`); return; }
      if (am.status === 'para' && Math.random() < 0.25) {
        out({ t: 'zzz', side: A.key });
        say(`${an} 身体麻痹，无法行动！`);
        return;
      }

      let M;
      if (ref === 'struggle' || !ref || !G.MOVES[ref.id]) {
        M = STRUGGLE;
        say(`${an} 没有可以使用的技能了！`);
      } else {
        M = G.MOVES[ref.id];
        ref.pp = Math.max(0, ref.pp - 1);
      }
      say(`${an} 使用了「${M.name}」！`);
      out({ t: 'use', side: A.key, move: M.id, el: M.el, cat: M.cat });

      const fx = M.fx || [];
      const dmgMove = isDamaging(M);
      const hitsFoe = dmgMove || fx.some((f) => (f.k === 'status' || f.k === 'stage') && fxTarget(f) === 'foe');
      if (hitsFoe && D.mon.hp <= 0) { say('但是没有目标……'); return; }
      if (hitsFoe && M.acc) {
        const chance = (M.acc / 100) * accMult(A.st.acc);
        if (Math.random() >= chance) {
          out({ t: 'miss', side: D.key });
          say(`${an} 的攻击没有命中！`);
          return;
        }
      }

      if (dmgMove) {
        const dm = D.mon;
        const multi = fx.find((f) => f.k === 'multi');
        const lo = multi ? Math.max(1, multi.min || 2) : 1;
        const hits = multi ? G.randInt(lo, Math.max(lo, multi.max || 5)) : 1;
        const highCrit = fx.some((f) => f.k === 'crit');
        let total = 0, landed = 0, mult = 1;
        for (let h = 0; h < hits && dm.hp > 0; h++) {
          const crit = Math.random() < (highCrit ? 0.25 : 1 / 16);
          const r = damage(A, D, M, crit);
          mult = r.mult;
          const amt = Math.min(dm.hp, r.dmg);
          dm.hp -= amt; total += amt; landed++;
          out({ t: 'hit', side: D.key, amt, hp: dm.hp, max: maxHp(dm), mult, crit, el: M.el, cat: M.cat });
          if (crit) say('会心一击！');
        }
        if (landed > 1) say(`一共命中了 ${landed} 次！`);
        if (mult > 1) say('效果拔群！');
        else if (mult < 1) say('效果不太理想……');
        for (const f of fx) applyFx(f, A, D, false, first);
        const dr = fx.find((f) => f.k === 'drain');
        if (dr && total > 0 && am.hp > 0) {
          const mx = maxHp(am), amt = Math.min(mx - am.hp, Math.max(1, Math.floor((total * (dr.pct || 50)) / 100)));
          if (amt > 0) {
            am.hp += amt;
            out({ t: 'hp', side: A.key, hp: am.hp, max: mx, amt, kind: 'heal' });
            say(`${an} 吸取了对手的体力！`);
          }
        }
        let recoil = 0;
        const rc = fx.find((f) => f.k === 'recoil');
        if (rc && total > 0) recoil = Math.max(1, Math.floor((total * (rc.pct || 25)) / 100));
        if (M === STRUGGLE) recoil = Math.max(1, Math.floor(maxHp(am) / 4));
        if (recoil && am.hp > 0) {
          const amt = Math.min(am.hp, recoil);
          am.hp -= amt;
          out({ t: 'hp', side: A.key, hp: am.hp, max: maxHp(am), amt: -amt, kind: 'recoil' });
          say(`${an} 受到了反作用力的伤害！`);
        }
      } else {
        if (!fx.length) say('但是什么也没有发生……');
        for (const f of fx) applyFx(f, A, D, true, first);
      }
      if (D.mon.hp <= 0) faint(D);
      if (am.hp <= 0) faint(A);
    }

    // ---------------- player actions ----------------
    function useItem(id, ti) {
      const it = G.ITEMS[id];
      G.addItem(id, -1);
      if (it.kind === 'ball') return throwBall(id);
      const mon = P.team[ti], active = ti === P.idx, n = nm(mon), mx = maxHp(mon);
      say(`你对 ${n} 使用了${it.name}。`);
      out({ t: 'itemfx', side: 'p', id, active });
      if (it.kind === 'heal') {
        const amt = Math.min(mx - mon.hp, it.heal || 30);
        mon.hp += amt;
        if (active) out({ t: 'hp', side: 'p', hp: mon.hp, max: mx, amt, kind: 'heal' });
        say(`${n} 恢复了 ${amt} 点体力！`);
      } else if (it.kind === 'cure') {
        const s = mon.status;
        mon.status = null; delete vol[mon.uid];
        if (active) out({ t: 'status', side: 'p', s: null });
        say(`${n} 的${STATUS[s] ? STATUS[s].name : '异常'}状态解除了！`);
      } else if (it.kind === 'revive') {
        mon.hp = Math.max(1, Math.floor(mx / 2)); mon.status = null;
        say(`${n} 苏醒了过来！`);
      } else if (it.kind === 'pp') {
        mon.moves.forEach((r) => { if (G.MOVES[r.id]) r.pp = G.MOVES[r.id].pp; });
        say(`${n} 的技能次数全部恢复了！`);
      }
      if (active) out({ t: 'snap', side: 'p', snap: snap(P) });
    }

    function throwBall(id) {
      const it = G.ITEMS[id], foe = F.mon, n = nm(foe);
      say(`你投出了${it.name}！`);
      out({ t: 'throw', item: id });
      const p = G.catchChance(foe, it.mult || 1);
      const per = Math.pow(p, 1 / 3);
      let passes = 0;
      while (passes < 3 && Math.random() < per) passes++;
      const ok = passes >= 3;
      const shakes = ok ? 3 : Math.max(1, passes);
      for (let i = 1; i <= shakes; i++) out({ t: 'shake', n: i });
      out({ t: 'capture', ok, item: id });
      if (ok) {
        say(`成功收容了 ${n}！`);
        const where = G.addMon(foe);
        G.S.stats.caught = (G.S.stats.caught || 0) + 1;
        if (where === 'box') say(`队伍已满，${n} 被传送到了萤火号的储存舱。`);
        out({ t: 'emit', name: 'caught', data: { mon: foe } });
        b.caught = foe; F.captured = true;
      } else {
        say(passes >= 2 ? '可惜！差一点就成功了！' : '哎呀，星灵挣脱了胶囊！');
      }
    }

    function tryRun() {
      b.runTries++;
      const ps = speed(P), fs = Math.max(1, speed(F));
      const chance = ps >= fs ? 1 : Math.min(1, ((ps * 128) / fs + 30 * b.runTries) / 256);
      if (Math.random() < chance) {
        say('顺利逃走了！');
        out({ t: 'flee' });
        finish('ran');
      } else say('没能逃掉！');
    }

    function playerAct(action, first) {
      if (action.t === 'move') {
        const ref = hasUsable(P.mon) ? P.mon.moves[action.i] : 'struggle';
        doMove(P, F, ref, first);
      } else if (action.t === 'switch') {
        say(`回来吧，${nm(P.mon)}！`);
        out({ t: 'recall', side: 'p' });
        sendOut(P, action.i);
        say(`去吧，${nm(P.mon)}！`);
      } else if (action.t === 'item') {
        useItem(action.id, action.target);
      } else if (action.t === 'run') {
        tryRun();
      }
    }

    function validate(a) {
      if (a.t === 'move') {
        if (!hasUsable(P.mon)) return null; // struggle
        const ref = P.mon.moves[a.i];
        if (!ref || !G.MOVES[ref.id]) return '无效的技能。';
        if (ref.pp <= 0) return `「${G.MOVES[ref.id].name}」的使用次数已经用完了！`;
        return null;
      }
      if (a.t === 'switch') return canSwitchTo(a.i) ? null : '无法换上这只星灵。';
      if (a.t === 'item') {
        const it = G.ITEMS[a.id];
        if (!it || G.itemCount(a.id) <= 0 || !ITEM_KINDS.includes(it.kind)) return '背包里没有可以使用的这个道具。';
        if (it.kind === 'ball') return canCatch() ? null : '现在无法使用胶囊！';
        return canUseItemOn(a.id, P.team[a.target]) ? null : '现在使用也没有效果。';
      }
      if (a.t === 'run') return opts.canRun ? null : '这场战斗无法逃跑！';
      return '无效的指令。';
    }

    // ---------------- foe AI ----------------
    function utility(M) {
      let u = 0;
      const fm = F.mon, pm = P.mon, hpFrac = fm.hp / maxHp(fm);
      for (const f of M.fx || []) {
        const to = fxTarget(f);
        if (f.k === 'status' && to === 'foe' && !pm.status && STATUS[f.s] &&
          !(IMMUNE[f.s] && elsOf(pm).includes(IMMUNE[f.s]))) u = Math.max(u, f.s === 'sleep' ? 1.0 : 0.9);
        else if (f.k === 'stage' && to === 'self' && f.n > 0 && F.st[f.stat] < 2 && hpFrac > 0.5) u = Math.max(u, 0.6);
        else if (f.k === 'stage' && to === 'foe' && f.n < 0 && P.st[f.stat] > -2) u = Math.max(u, 0.5);
        else if (f.k === 'heal') u = Math.max(u, hpFrac < 0.4 ? 1.5 : hpFrac < 0.6 ? 0.6 : 0);
      }
      return u;
    }

    function chooseFoeMove() {
      const m = F.mon;
      const usable = m.moves.filter((r) => r.pp > 0 && G.MOVES[r.id]);
      if (!usable.length) return 'struggle';
      if (kind === 'wild' && Math.random() < 0.15) return G.pick(usable);
      const sc = usable.map((r) => ({ r, M: G.MOVES[r.id], s: 0, fin: false }));
      let best = 1;
      for (const o of sc) {
        if (!isDamaging(o.M)) continue;
        const multi = (o.M.fx || []).find((f) => f.k === 'multi');
        const avgHits = multi ? ((multi.min || 2) + Math.max(multi.min || 2, multi.max || 5)) / 2 : 1;
        const est = damage(F, P, o.M, false, 0.925).dmg * avgHits;
        const acc = o.M.acc ? Math.min(1, (o.M.acc / 100) * accMult(F.st.acc)) : 1;
        o.s = est * acc;
        if (est >= P.mon.hp) { o.fin = true; o.s += P.mon.hp * 2 * acc; }
        if (o.M.el && G.typeMult(o.M.el, elsOf(P.mon)) > 1) o.s *= 1.2;
        best = Math.max(best, o.s);
      }
      for (const o of sc) if (!isDamaging(o.M)) o.s = best * utility(o.M);
      const byScore = (list) => list.reduce((a, c) => (c.s > a.s ? c : a));
      const fin = sc.filter((o) => o.fin);
      if (fin.length) return byScore(fin).r;
      const sup = sc.filter((o) => !isDamaging(o.M) && o.s > 0);
      if (sup.length && Math.random() < (kind === 'boss' ? 0.25 : 0.3)) return byScore(sup).r;
      for (const o of sc) o.s *= G.rand(0.8, 1.2);
      return byScore(sc).r;
    }

    const movePri = (ref) => (ref && ref !== 'struggle' && G.MOVES[ref.id] ? G.MOVES[ref.id].pri || 0 : 0);

    // ---------------- end of turn ----------------
    function residual(order) {
      for (const side of order) {
        const m = side.mon;
        if (b.over || !m || m.hp <= 0 || side.captured) continue;
        if (m.status === 'burn' || m.status === 'poison') {
          const mx = maxHp(m);
          const amt = Math.min(m.hp, Math.max(1, Math.floor(mx / (m.status === 'burn' ? 16 : 8))));
          m.hp -= amt;
          out({ t: 'hp', side: side.key, hp: m.hp, max: mx, amt: -amt, kind: m.status });
          say(`${who(side)} 受到了${m.status === 'burn' ? '灼伤' : '毒素'}的伤害！`);
          if (m.hp <= 0) faint(side);
        }
      }
    }

    function settle() {
      if (b.over) return;
      const teamAlive = P.team.some((m) => m.hp > 0);
      if (F.mon.hp <= 0 || F.captured) {
        const next = nextFoeIndex();
        if (next < 0) { finish(F.captured ? 'caught' : teamAlive ? 'win' : 'lose'); return; }
        if (!teamAlive) { finish('lose'); return; }
        sendOut(F, next);
        say(kind === 'wild' ? `又一只野生的 ${nm(F.mon)} 出现了！` : `对手派出了 ${nm(F.mon)}（Lv.${F.mon.lv}）！`);
      }
      if (P.mon.hp <= 0) {
        if (!teamAlive) { finish('lose'); return; }
        b.needSwitch = true;
        out({ t: 'needSwitch' });
      }
    }

    // ---------------- public API ----------------
    b.start = () => {
      ev = [];
      const first = P.team.findIndex((m) => m.hp > 0);
      const foeFirst = F.team.findIndex((m) => m.hp > 0);
      if (first < 0 || foeFirst < 0) {
        say('无法开始战斗。');
        b.over = true;
        b.result = { win: false, ran: true, caught: null };
        out({ t: 'end', result: b.result, how: 'ran' });
        return take();
      }
      if (kind === 'boss') say(`${opts.name || '星球首领'} 挡住了去路！`);
      else if (kind === 'tower') say(`${opts.name || '试炼之塔'}：挑战开始！`);
      else if (kind === 'trainer') say(`${opts.name || '对手'} 发起了挑战！`);
      F.idx = foeFirst - 1;
      sendOut(F, foeFirst);
      const fm = F.mon;
      if (kind === 'wild') say(`野生的 ${nm(fm)}（Lv.${fm.lv}）出现了！`);
      else say(`${kind === 'boss' ? '首领' : '对手的'} ${nm(fm)}（Lv.${fm.lv}）登场了！`);
      say(`去吧，${nm(P.team[first])}！`);
      sendOut(P, first);
      return take();
    };

    b.turn = (action) => {
      ev = [];
      if (b.over || b.needSwitch || !action || !P.mon || !F.mon) return take();
      const err = validate(action);
      if (err) { say(err); return take(); }
      b.turnNo++;
      P.flinch = F.flinch = false;
      const foeMove = chooseFoeMove();
      const pPri = action.t === 'move' ? movePri(hasUsable(P.mon) ? P.mon.moves[action.i] : 'struggle') : ACT_PRI;
      const fPri = movePri(foeMove);
      let pFirst;
      if (pPri !== fPri) pFirst = pPri > fPri;
      else {
        const a = speed(P), c = speed(F);
        pFirst = a !== c ? a > c : Math.random() < 0.5;
      }
      const order = pFirst ? [P, F] : [F, P];
      let first = true;
      for (const side of order) {
        if (b.over) break;
        if (side.mon.hp <= 0 || side.captured || other(side).captured) { first = false; continue; }
        if (side === P) playerAct(action, first);
        else doMove(F, P, foeMove, first);
        first = false;
      }
      P.flinch = F.flinch = false;
      if (!b.over) residual(order);
      settle();
      return take();
    };

    b.chooseSwitch = (i) => {
      ev = [];
      if (!b.needSwitch || !canSwitchTo(i)) return take();
      b.needSwitch = false;
      say(`去吧，${nm(P.team[i])}！`);
      sendOut(P, i);
      return take();
    };

    // helpers for the UI
    b.active = () => P.mon;
    b.foe = () => F.mon;
    b.snap = (k) => snap(k === 'p' ? P : F);
    b.hasUsableMoves = () => !!P.mon && hasUsable(P.mon);
    b.canSwitchTo = canSwitchTo;
    b.canCatch = canCatch;
    b.canUseItemOn = canUseItemOn;
    b.canRun = () => !!opts.canRun;
    b.moveMult = (moveId) => {
      const M = G.MOVES[moveId];
      if (!M || !isDamaging(M) || !M.el || !F.mon) return 1;
      return G.typeMult(M.el, elsOf(F.mon));
    };
    // items usable in battle: [{id, n, item, usable}]
    b.itemList = () => Object.keys(G.S.bag)
      .filter((id) => G.ITEMS[id] && ITEM_KINDS.includes(G.ITEMS[id].kind) && G.S.bag[id] > 0)
      .map((id) => {
        const item = G.ITEMS[id];
        const usable = item.kind === 'ball' ? canCatch() : P.team.some((m) => canUseItemOn(id, m));
        return { id, n: G.S.bag[id], item, usable };
      });
    return b;
  }

  G.Battle = { create, STATUS, STAT_NAMES, STRUGGLE, stageMult, accMult, elsOf, expFrac };
})();
