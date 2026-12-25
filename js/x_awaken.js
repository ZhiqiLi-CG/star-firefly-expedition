// 归光: on the night the light was lent, a creature being born got only half of its share. The other half set out late and is
// still on the way. A fully grown starter whose light has found it can wear that light for a few turns, once per battle.
//   FORMS   the three forms: species entry (not enumerable: codex counts, pools and saves never see it), numbers, signature move, texts
//   attach  the battle rule on top of G.Battle.create: 光程 (the gauge), the change, the signature, the way back
//   fx      the arrival, the leaving, three signature effects (rows added through G.MoveFx.add)
//   quests  three short stories on the planets; the last step is a fight against the light itself
// The creature in the save is never changed: the form is laid over the battle's own snapshots and leaves with the battle.
// Load last of all modules that wrap G.Battle.create or G.scenes.battle.
// State: G.S.awaken = { q: {line: step}, n: {line: found bits}, got: {line: 1}, seen: times used } (missing = nothing yet).
(function () {
  const G = window.G, DOM = typeof document !== 'undefined';
  const OPEN = 'boss_nebula', FULL = 100, TURNS = 3;
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* sound off */ } };

  // ================================================================ the three forms
  const FORMS = {
    moss: {
      id: 'moss_1d', from: 'moss_1c', name: '乘春巨甲', out: 1.10, inn: 0.85, tell: '造成的伤害 ×1.1，受到的伤害 ×0.85',
      base: { hp: 92, atk: 86, def: 100, spa: 116, spd: 104, spe: 82 }, c: ['#8fe06a', '#17402a', '#f4ffc8', '#ffdc8c'],
      move: { id: 'aw_moss', name: '满山起飞', pow: 90, desc: '成千上万枚翅果一齐离地，落到对手身上。自己恢复四分之一体力。', brief: '威力 90，必中，自己恢复 25% 体力' },
      desc: '背上的林子学会了飞。鞘翅竖起来，底下展开四片翅果，每一片都比它自己还长。老鸟巢里那只金色的小鸟，坐到了最高的枝头。',
      story: '四十年前没赶上的那个春天，它现在一次过完。飞的时候总是很小心，怕把背上的鸟晃醒。',
      hint: '林子里有一截老树桩，第四十圈年轮细得像头发。带森冠巨甲去看看。',
    },
    tide: {
      id: 'tide_1d', from: 'tide_1c', name: '回澜龙王', out: 1.15, inn: 0.92, tell: '造成的伤害 ×1.15，受到的伤害 ×0.92',
      base: { hp: 80, atk: 74, def: 90, spa: 120, spd: 100, spe: 96 }, c: ['#4fc4ff', '#0d2660', '#e6fbff', '#ffcf45'],
      move: { id: 'aw_tide', name: '晚到的潮', pow: 100, desc: '四十年前出发的那道浪，今天到了。抹去对手提高过的能力。', brief: '威力 100，必中，抹去对手提高过的能力' },
      desc: '它压低身子，像一条不肯退的船。一整面浪从背上立起来，弯到头顶，浪尖停在那里，不落下来。',
      story: '它吼上半句，背后的浪就接下半句。海边的人听见了，会停下手里的活，等它们把话说完。',
      hint: '灯塔下的礁石上有一道旧爪痕，对着海喊，海不应。带沧汐龙王去看看。',
    },
    flame: {
      id: 'flame_1d', from: 'flame_1c', name: '衔昼狐', out: 1.18, inn: 1, tell: '造成的伤害 ×1.18',
      base: { hp: 78, atk: 94, def: 76, spa: 114, spd: 76, spe: 122 }, c: ['#ff9a3c', '#2c2350', '#fff3cf', '#ffc53a'],
      move: { id: 'aw_flame', name: '把天叫亮', pow: 100, desc: '对着天叫一声，天就亮了。一半的几率使对手灼伤。', brief: '威力 100，必中，50% 几率灼伤对手', fx: [{ k: 'status', s: 'burn', ch: 50, to: 'foe' }] },
      desc: '夜色褪到脚踝，只剩四只深色的袜子。它把一颗小太阳叼在嘴里，背后开着一圈没有合拢的光。',
      story: '它跑过的地方，天会早亮一会儿。守夜的人都认得它，见了就把灯吹灭，回家睡觉。',
      hint: '老炉子旁边有一盏点不着的门灯，擦得很亮。带曜炎狐去看看。',
    },
  };
  const LINES = Object.keys(FORMS), hide = (o, id, value) => Object.defineProperty(o, id, { enumerable: false, configurable: true, value });
  for (const k of LINES) {
    const F = FORMS[k], B = G.SPECIES[F.from]; if (!B) continue; F.line = k; F.moveId = F.move.id;
    hide(G.SPECIES, F.id, Object.assign({}, B, { id: F.id, name: F.name, base: F.base, evo: null, desc: F.desc, form: F.from }));
    if (G.SPECIES_ABILITY) hide(G.SPECIES_ABILITY, F.id, G.SPECIES_ABILITY[F.from]);
    hide(G.MOVES, F.moveId, Object.assign({ el: k, cat: 'spec', acc: 0, pp: 1, pri: 0, fx: [], aw: k }, F.move));
  }
  const byBase = (sp) => LINES.map((k) => FORMS[k]).find((F) => F.from === sp) || null, isForm = (sp) => LINES.some((k) => FORMS[k].id === sp);
  const markSeen = G.markSeen; G.markSeen = (sp) => (isForm(sp) ? undefined : markSeen(sp)); // fights of the last step are not a page of the codex

  // ================================================================ state
  const peek = () => { const s = G.S && G.S.awaken; return s && s.q && s.got && s.n ? s : { q: {}, n: {}, got: {}, seen: 0 }; };
  const st = () => { const s = G.S.awaken && typeof G.S.awaken === 'object' ? G.S.awaken : (G.S.awaken = {}); for (const k of ['q', 'n', 'got']) if (!s[k] || typeof s[k] !== 'object') s[k] = {}; s.seen = +s.seen || 0; return s; };
  const got = (k) => !!peek().got[k], opened = () => !!(G.S && G.S.flags && G.S.flags[OPEN]);
  const teamMon = (k) => (G.S.team || []).find((m) => m.sp === FORMS[k].from), owned = (k) => !!teamMon(k) || (G.S.box || []).some((m) => m && m.sp === FORMS[k].from);

  // ================================================================ the battle rule
  // 光程 fills while a creature that can take the form stands on the field, from hits given and taken, at most GAIN.cap a turn.
  const GAIN = { deal: 24, dealK: 40, take: 12, takeK: 70, cap: 50 };
  let live = null; // the battle made last
  const wearing = () => (live && live.aw && live.aw.on) || null;
  const nameOf = G.monName;
  G.monName = (mon) => { const on = wearing(); return on && on.mon === mon && !mon.nick ? (mon.lum ? '辉光·' : '') + on.F.name : nameOf(mon); };
  (G.battleExt = G.battleExt || []).push((side, b) => {
    const on = b.aw && b.aw.on && side.key === 'p' && b.aw.on.mon === side.mon ? b.aw.on : null;
    const sig = side.mon && side.mon.moves && (side.mon.moves.aw || side.mon.moves.some((r) => G.MOVES[r.id] && G.MOVES[r.id].aw));
    const out = [];
    if (on) out.push({ kind: 'awaken', id: 'aw_form', def: { name: on.F.name }, fx: { quiet: true, outPower: (x, v) => v * on.F.out, inDamage: (x, v) => v * on.F.inn } });
    if (sig) out.push({ kind: 'awaken', id: 'aw_sig', def: { name: '归光' }, fx: { quiet: true, afterAttack(x, h) { // what the signature moves do besides damage
      if (h.M.aw === 'moss' && x.hpFrac() < 1) x.heal(0.25);
      if (h.M.aw === 'tide' && x.foe.mon.hp > 0) for (const s of Object.keys(x.foe.st)) if (x.foe.st[s] > 0) x.stage(x.foe, s, -x.foe.st[s]);
    } } });
    return out;
  });
  const formFor = (b) => { const F = b.p.mon && b.p.mon.hp > 0 && byBase(b.p.mon.sp); return F && (got(F.line) || b.opts.awDemo) ? F : null; };
  const canEnter = (b) => !!(b && b.aw && !b.over && !b.needSwitch && !b.aw.used && !b.aw.on && b.aw.g >= FULL && formFor(b));
  const canSig = (b) => !!(b && b.aw && !b.over && !b.needSwitch && b.aw.on && !b.aw.on.sig && b.aw.on.mon === b.p.mon && b.p.mon.hp > 0);
  function attach(b, opts) {
    const K = (b.aw = { g: opts.awDemo ? FULL : 0, used: false, on: null }), start = b.start, turn = b.turn, choose = b.chooseSwitch, snap = b.snap;
    const dress = (s) => { if (s && K.on && s.uid === K.on.mon.uid) s.sp = K.on.F.id; return s; };
    const gauge = () => ({ t: 'emit', name: 'awGauge', data: { b, g: K.g, left: K.on ? K.on.left : 0, ok: !!formFor(b) } });
    const put = (ev, tail) => { const cut = ev.findIndex((e) => e.t === 'end' || e.t === 'needSwitch'); ev.splice(cut < 0 ? ev.length : cut, 0, ...tail); return ev; };
    b.snap = (k) => (k === 'p' ? dress(snap(k)) : snap(k));
    b.start = () => put(start(), [gauge()]);
    b.chooseSwitch = (i) => put(choose(i), [gauge()]);
    b.turn = (act) => {
      if (!act || b.over || b.needSwitch) return turn(act);
      const mon = b.p.mon;
      if (act.t === 'awaken') { // no turn is spent: the light arrives, then the player chooses what to do
        if (!canEnter(b)) return [{ t: 'msg', text: '光还没有走到。' }];
        const F = formFor(b), was = G.monName(mon), s = st(), short = s.seen >= 2; K.on = { F, mon, left: TURNS, sig: false }; K.used = true; K.g = 0; s.seen++; cast.enter = { F, lum: !!mon.lum, mark: G.markOf ? G.markOf(mon.uid) : null, short };
        return [{ t: 'msg', text: `${was} 抬起头。晚了四十年的那束光，到了。` }, { t: 'use', side: 'p', move: 'aw_enter', el: F.line, cat: 'stat' }, { t: 'snap', side: 'p', snap: b.snap('p') }, gauge()];
      }
      let slots = null, topUp = null;
      if (act.t === 'awsig') {
        if (!canSig(b)) return [{ t: 'msg', text: '现在还不行。' }];
        slots = mon.moves; slots.aw = { id: K.on.F.moveId, pp: 1 }; if (!b.hasUsableMoves()) { topUp = slots[0]; topUp.pp = 1; } act = { t: 'move', i: 'aw' }; // a named slot: the four move slots are never touched
      }
      const no = b.turnNo; let ev, uid = mon.uid;
      try { ev = turn(act); } finally { if (slots) delete slots.aw; if (topUp) topUp.pp = 0; }
      if (b.turnNo === no && !b.over) return ev; // refused: nothing happened
      const on = K.on, able = (id) => { const m = b.p.team.find((q) => q.uid === id), F = m && byBase(m.sp); return F && got(F.line); };
      let deal = 0, take = 0;
      for (const e of ev) {
        if (e.t === 'send' && e.side === 'p' && e.snap) uid = e.snap.uid;
        if (e.snap && (e.side === 'p' || e.t === 'snap')) dress(e.snap);
        if (e.t === 'use' && on && e.side === 'p' && e.move === on.F.moveId) on.sig = true;
        if (e.t === 'hit' && e.amt > 0 && !on && !K.used && able(uid)) { if (e.side === 'f') deal += (deal ? 0 : GAIN.deal) + GAIN.dealK * e.amt / e.max; else take += (take ? 0 : GAIN.take) + GAIN.takeK * e.amt / e.max; }
      }
      K.g = Math.min(FULL, K.g + Math.round(Math.min(GAIN.cap, deal + take)));
      if (on) {
        on.left--;
        if (b.over) { /* the form stays on for the closing picture */ } else if (b.p.mon !== on.mon || on.mon.hp <= 0) K.on = null;
        else if (on.left <= 0) { const n = G.monName(on.mon); K.on = null; cast.fade = { F: on.F }; put(ev, [{ t: 'use', side: 'p', move: 'aw_fade', el: on.F.line, cat: 'stat' }, { t: 'snap', side: 'p', snap: b.snap('p') }, { t: 'msg', text: `${n} 身上的光走远了，它变回了平时的样子。` }]); }
      }
      return put(ev, [gauge()]);
    };
    return b;
  }
  const cast = { enter: null, fade: null };
  const create = G.Battle.create;
  G.Battle.create = function (opts) {
    const b = create.apply(this, arguments); live = null;
    if (!opts || opts.noAwaken || !(opts.awDemo || LINES.some(got))) return b;
    try { attach(b, opts); live = b; } catch (e) { console.error(e); }
    return b;
  };
  // the opponent of the last step: the form itself at the creature's level, tougher because it stands alone; it knows its signature, once
  const TRIAL = { moss: [0.92, 1.6], tide: [1.05, 2], flame: [1.05, 2] };
  const shape = (k, lv) => { const F = FORMS[k], m = G.makeMon(F.id, lv); m.moves = m.moves.slice(0, 3).concat({ id: F.moveId, pp: 1 }); [m.atkMul, m.defMul] = TRIAL[k]; m.hp = G.statsOf(m).hp; return m; };
  G.awaken = { FORMS, FULL, TURNS, GAIN, TRIAL, shape, state: peek, got, opened, canEnter, canSig, byBase };

  // ================================================================ the three stories
  const Q = {
    moss: { title: '留给它的那棵树', at: ['verda_3', 'aeris_3', 'verda_3', 'verda_3'], need: 5, desc: ['苍林深处有一截老树桩，年轮里有一圈细得像头发。带森冠巨甲去看看。', '树倒下之前，把翅果交给了风。去穹风星的峰顶，找回落下的 5 枚。', '把翅果带回树桩那里。', '光里有个影子张开了翅膀。让森冠巨甲去会会它。'] },
    tide: { title: '没人接的下半句', at: ['marea_3', 'volta_3', 'marea_3', 'marea_3'], need: 1, desc: ['灯塔下的礁石上有一道旧爪痕。带沧汐龙王去看看。', '从前的海会应声。霆云星的雷伯什么都录，去他的塔下找找那盘带子。', '把录音带回礁石那里，替海接上下半句。', '那道浪到了。让沧汐龙王自己走过去。'] },
    flame: { title: '门口那盏灯', at: ['pyra_3', 'ferra_2', 'pyra_3', 'pyra_3'], need: 3, desc: ['老炉子旁边有一盏点不着的门灯。带曜炎狐去看看。', '火种分出去了一半。锈环站的走廊里，有 3 盏灯一直给别人留着。', '把那团小火带回门灯前。', '火升到半空，亮得像早晨。让曜炎狐去会会它。'] },
  };
  const step = (k) => peek().q[k] || 0, bits = (k) => { let n = 0; for (let v = peek().n[k] || 0; v; v >>= 1) n += v & 1; return n; };
  if (G.quests && G.quests.add) for (const k of LINES) G.quests.add({ id: 'aw_' + k, tag: '归光', req: ['m_boss_nebula'], title: Q[k].title, get desc() { return Q[k].desc[Math.min(3, step(k))]; }, goal: 4, value: () => (got(k) ? 4 : step(k)), reward: { coins: 1500, items: { potion3: 2 } } });
  if (!DOM || !G.MoveFx) return;

  // ================================================================ drawing
  const { TAU, cl, seg, mix, eo, ei, es, H, bell, rgba, glow, puff, ell, ribbon, poly, spiky, prop, sparks } = G.MoveFx.kit;
  const { sin, cos, PI, abs, min, max } = Math, INK = '#141034', W = '#ffffff', FONT = '"ZCOOL KuaiLe","Noto Sans SC",sans-serif', TEXT = '"Noto Sans SC",sans-serif';
  const veil = (c, col, a) => { if (a > 0.004) { c.fillStyle = rgba(col, a); c.fillRect(-60, -60, 1080, 720); } };
  function fit(c, sp, x, y, size, right, o) { c.save(); c.translate(x, y); if (right) c.scale(-1, 1); c.translate(-size / 2, -size / 2); G.ui.drawMonFit(c, sp, size, o); c.restore(); }
  function samara(c, x, y, r, a, sp, al) { // a winged seed; sp = how far it has spun
    c.save(); c.translate(x, y); c.rotate(a); c.scale(1, 0.25 + 0.75 * abs(cos(sp))); c.globalAlpha *= al == null ? 1 : al; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(r * 0.7, -r * 0.95, r * 2.5, -r * 0.9, r * 2.6, -r * 0.1); c.bezierCurveTo(r * 2.3, r * 0.5, r * 0.9, r * 0.35, 0, 0); c.fillStyle = '#ffdc8c'; c.fill(); c.strokeStyle = '#7a4a1c'; c.lineWidth = max(1.2, r * 0.13); c.stroke();
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(r * 0.8, -r * 0.85, r * 1.7, -r * 0.9, r * 2.4, -r * 0.45); c.strokeStyle = '#d98a35'; c.lineWidth = r * 0.24; c.stroke(); ell(c, -r * 0.1, r * 0.05, r * 0.5, r * 0.4); c.fillStyle = '#8a5a2c'; c.fill(); c.strokeStyle = '#4a2c12'; c.lineWidth = max(1, r * 0.1); c.stroke(); c.restore();
  }

  // ---------------- signature effects: a layer in front (ARCH) and one behind both creatures (BACK) ----------------
  const HIT = 1.2, BACK = {
    aw_moss(c, t, e) { // a hillside at the moment the seeds let go
      const f = bell(t / 2.1, 0.12, 0.25); veil(c, '#123a22', 0.55 * f); const g = c.createLinearGradient(0, 180, 0, 620); g.addColorStop(0, rgba('#ffe9a0', 0)); g.addColorStop(1, rgba('#c8f06a', 0.5 * f)); c.fillStyle = g; c.fillRect(-60, 160, 1080, 500);
      for (let i = 0; i < 46; i++) { const k = seg(t, 0.02 + H(i, 1) * 0.35, 1.0 + H(i, 1) * 0.5); if (k <= 0 || k >= 1) continue; const x = 960 * H(i, 2) + sin(t * 3 + i) * 26, y = mix(620, -40, k * (0.6 + 0.5 * H(i, 3))); samara(c, x, y, 5 + 5 * H(i, 4), -0.6 + sin(t * 2 + i) * 0.4, t * 16 + i, 0.85 * f); }
    },
    aw_tide(c, t) { veil(c, '#071a48', 0.5 * bell(t / 2.1, 0.15, 0.25)); const k = seg(t, 0, 0.5), f = bell(k, 0.2, 0.3); ribbon(c, [[960 - 1100 * k, 262], [1000 - 700 * k, 258], [1040 - 200 * k, 262]], 7, rgba(W, 0.95 * f), (s) => sin(PI * s)); }, // the thin line on the horizon
    aw_flame(c, t, e) { // night, then the sun comes up behind the target
      const f = bell(t / 2.1, 0.1, 0.22), k = es(seg(t, 0.3, HIT)), g = c.createLinearGradient(0, 0, 0, 470); g.addColorStop(0, rgba(k > 0.55 ? '#ff9a4a' : '#1a1440', f * 0.96)); g.addColorStop(0.55, rgba(k > 0.3 ? '#ffb45a' : '#33245e', f * 0.96)); g.addColorStop(1, rgba(k > 0.1 ? '#ffe9a8' : '#5a3a78', f * 0.96));
      veil(c, '#140f30', f * (1 - k)); c.save(); c.globalAlpha = 0.25 + 0.75 * k; c.fillStyle = g; c.fillRect(-60, -60, 1080, 720); c.restore();
      const x = e.B.x, y = mix(e.gB + 150, e.B.y, k), R = 118 + 26 * k; for (let i = 0; i < 18; i++) { const a = i * TAU / 18 + t * 0.35, r1 = R + (i % 2 ? 620 : 420) * k; poly(c, [[x + cos(a - 0.035) * R, y + sin(a - 0.035) * R], [x + cos(a - 0.075) * r1, y + sin(a - 0.075) * r1], [x + cos(a + 0.075) * r1, y + sin(a + 0.075) * r1], [x + cos(a + 0.035) * R, y + sin(a + 0.035) * R]], rgba(i % 2 ? '#fff3cf' : '#ffc53a', 0.42 * f * k)); }
      glow(c, x, y, R * 2.1, '#ffb23a', f * k); c.globalAlpha = f * min(1, k * 4); ell(c, x, y, R, R); c.fillStyle = '#ffd766'; c.fill(); ell(c, x, y, R * 0.8, R * 0.8); c.fillStyle = '#fff6d6'; c.fill(); c.globalAlpha = 1;
    },
  };
  Object.assign(G.MoveFx.ARCH, {
    aw_seeds(c, t, d, e) { // rise around the caller, gather, dive
      const X = e.B.x, Y = e.B.y, f = 1 - seg(t, d - 0.35, d);
      for (let i = 0; i < 40; i++) {
        const t0 = 0.16 * H(i, 1), k = seg(t, t0, 0.62 + t0), q = ei(seg(t, 0.62 + 0.4 * H(i, 5), HIT - 0.1 + 0.16 * H(i, 5))), a = i * 2.4 + t * 2.6, r = 70 + 190 * H(i, 2); if (k <= 0 || q >= 1) continue;
        const x1 = mix(e.A.x, 480, eo(k)) + cos(a) * r * eo(k) * 1.3, y1 = mix(e.gA, 190, eo(k)) + sin(a) * r * 0.45 * k, x = mix(x1, X + (H(i, 3) - 0.5) * 90, q), y = mix(y1, Y + (H(i, 4) - 0.5) * 100, q);
        if (q > 0) ribbon(c, [[mix(x1, x, 0.6), mix(y1, y, 0.6)], [mix(x1, x, 0.8), mix(y1, y, 0.8)], [x, y]], 6, rgba('#fff3b0', 0.8), (s) => s); samara(c, x, y, 9 + 8 * H(i, 6), q > 0 ? Math.atan2(Y - y1, X - x1) + PI : a * 0.4, t * 20 + i, 1);
      }
      const z = seg(t, HIT, HIT + 0.55); if (z > 0) {
        if (z < 1) { spiky(c, X, Y, 14, 80, 300 * eo(z), 0.2, rgba('#f4ffc8', 1 - z), rgba('#62cf6e', 1 - z), 8); for (let i = 0; i < 2; i++) { const r = eo(z) * (230 + i * 120); c.lineWidth = 12 * (1 - z); c.strokeStyle = rgba(i ? '#ffdc8c' : '#8fe06a', 1 - z); ell(c, X, e.gB + 10, r, r * 0.3); c.stroke(); } sparks(c, X, Y, t - HIT, 0.6, 26, 330, { c: '#c6ff5c', c2: '#22683a', c3: '#ffdc8c' }, 4); }
        for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 40 + 170 * H(i, 7), x = X + cos(a) * r, y = e.gB + 12 + sin(a) * r * 0.3, u = eo(seg(t, HIT + 0.12 + r / 1100, HIT + 0.4 + r / 1100)), h = (30 + 30 * H(i, 8)) * u; if (u <= 0) continue; c.globalAlpha = f; ribbon(c, [[x, y], [x + 4, y - h * 0.5], [x, y - h]], 4, '#2f7a45', () => 1); for (const s of [-1, 1]) { ell(c, x + s * 9 * u, y - h - 2, 11 * u, 5.5 * u, s * -0.5); c.fillStyle = i % 2 ? '#8fe06a' : '#c6ff5c'; c.fill(); c.strokeStyle = '#22683a'; c.lineWidth = 1.6; c.stroke(); } c.globalAlpha = 1; }
        const v = seg(t, HIT + 0.2, d); for (let i = 0; i < 12; i++) { const k = cl(v * 1.6 - i * 0.05); if (k <= 0 || k >= 1) continue; const x = mix(X, e.A.x, es(k)), y = mix(Y, e.A.y, es(k)) - sin(PI * k) * (60 + 60 * H(i, 9)); glow(c, x, y, 22, '#a8ff6a', 0.9); ell(c, x, y, 5, 5); c.fillStyle = '#f4ffc8'; c.fill(); }
      }
    },
    aw_wave(c, t, d, e) { // the wall of water crosses the field and closes over the target
      const k = seg(t, 0.32, HIT), z = seg(t, HIT, HIT + 0.6), X = mix(-260, e.B.x + 40, ei(k) * 0.4 + k * 0.6) + 60 * z, h = (150 + 260 * es(k)) * (1 - ei(z)), G0 = mix(e.gA + 40, e.gB + 46, k); if (k <= 0) return;
      if (h > 4) {
        const P = (s, lift) => { const hh = h * s, q = 1 + 0.35 * seg(k, 0.6, 1); c.beginPath(); c.moveTo(X - 1500, G0 + 420); c.lineTo(X - 1500, G0 - hh * 0.2); c.bezierCurveTo(X - 1200, G0 - hh * 0.2, X - 980, G0 - hh * 0.3, X - 760, G0 - hh * 0.35); c.bezierCurveTo(X - 480, G0 - hh * 0.45, X - 330, G0 - hh, X - 120, G0 - hh); c.bezierCurveTo(X - 10, G0 - hh, X + 70 * q, G0 - hh * 0.86, X + 84 * q, G0 - hh * 0.55 + lift); c.bezierCurveTo(X + 30, G0 - hh * 0.72 + lift, X - 60, G0 - hh * 0.66, X - 84, G0 - hh * 0.4); c.bezierCurveTo(X - 100, G0 - hh * 0.2, X - 60, G0 - 6, X + 24, G0 + 30); c.bezierCurveTo(X + 60, G0 + 60, X + 40, G0 + 200, X + 40, G0 + 420); c.closePath(); };
        P(1, 0); c.fillStyle = '#1b56b8'; c.fill(); c.strokeStyle = '#0d2660'; c.lineWidth = 6; c.stroke(); c.save(); c.clip(); c.translate(-46, 18); P(0.94, 6); c.fillStyle = '#2f8fe6'; c.fill(); c.translate(-60, 22); P(0.86, 10); c.fillStyle = '#5cd2f8'; c.fill(); c.restore();
        for (let i = 0; i < 6; i++) { const y = G0 - h * (0.12 + i * 0.12), x0 = X - 130 - i * 14, L = 420 - i * 30; ribbon(c, Array.from({ length: 9 }, (_, n) => [x0 - L + L * n / 8, y + 30 * (1 - n / 8) ** 2 - i * 8 * sin(PI * n / 16)]), 5, rgba('#e6fbff', 0.75), (q) => sin(PI * q)); }
        // foam along the crest: the blue rim of every head first, then the white, so that it reads as one mass
        const heads = Array.from({ length: 34 }, (_, i) => { const q = i / 33, x = q < 0.6 ? mix(X - 330, X - 40, q / 0.6) : mix(X - 40, X + 92, (q - 0.6) / 0.4), y = q < 0.6 ? G0 - h * mix(0.8, 1.0, sin(q / 0.6 * PI / 2)) : G0 - h * mix(0.99, 0.53, ei((q - 0.6) / 0.4)); return [x + (H(i, 1) - 0.5) * 16, y + (H(i, 2) - 0.6) * 18, (7 + 17 * q) * (0.65 + 0.7 * H(i, 3)) * (0.92 + 0.1 * sin(t * 13 + i * 2))]; });
        for (const [d2, col] of [[4, '#0d2660'], [1.5, '#a9dcf8']]) { c.fillStyle = col; for (const [x, y, R] of heads) { ell(c, x, y + (d2 < 2 ? 3 : 1), R + d2, R + d2); c.fill(); } } c.fillStyle = W; for (const [x, y, R] of heads) { ell(c, x - 1, y - 2, R, R * 0.92); c.fill(); }
      }
      if (z > 0) { const Y = e.gB; for (let i = 0; i < 30; i++) { const a = -PI * H(i, 1), v = 120 + 300 * H(i, 2), u = seg(t, HIT, HIT + 0.75), x = e.B.x + cos(a) * v * eo(u), y = Y + sin(a) * v * 1.2 * eo(u) + 420 * u * u; prop(c, 'drop', x, y, 11 + 8 * H(i, 3), Math.atan2(sin(a) + u * 2, cos(a)), { c: '#5cd2f8', c2: '#1b56b8', c3: W }, 1 - u); } for (let i = 0; i < 16; i++) { const a = i * TAU / 16, r = eo(z) * 250; puff(c, e.B.x + cos(a) * r, Y + sin(a) * r * 0.3, 54 * (1 - z * 0.4), W, 0.9 * (1 - z)); } }
    },
    aw_dawn(c, t, d, e) { // one call; the light answers
      for (let i = 0; i < 3; i++) { const k = seg(t, 0.05 + i * 0.12, 0.6 + i * 0.12); if (k <= 0 || k >= 1) continue; const r = 30 + 280 * eo(k), a = -PI / 2 + 0.5 * e.dir; c.strokeStyle = rgba(i % 2 ? '#ffc53a' : '#fff3cf', 1 - k); c.lineWidth = 11 * (1 - k) + 2; c.lineCap = 'round'; c.beginPath(); c.arc(e.A.x + 40 * e.dir, e.A.y - 40, r, a - 0.62, a + 0.62); c.stroke(); }
      const q = seg(t, HIT - 0.12, HIT + 0.5); if (q > 0 && q < 1) { const a = min(1, q * 6) * (1 - seg(q, 0.35, 1)); veil(c, '#fff3cf', 0.85 * a * (t < HIT + 0.1 ? 1 : 0.7)); }
      const z = seg(t, HIT, HIT + 0.65); if (z > 0 && z < 1) { const X = e.B.x, Y = e.B.y, w = 1 - ei(z); ribbon(c, [[-60, Y + 40], [X, Y + 40], [1020, Y + 40]], 34 * w, rgba('#ff9a3c', w)); ribbon(c, [[-60, Y + 40], [X, Y + 40], [1020, Y + 40]], 15 * w, rgba(W, w)); spiky(c, X, Y, 16, 90, 330 * eo(z), t * 0.8, rgba('#fff6d6', w), rgba('#ff7a35', w), 8); for (let i = 0; i < 26; i++) { const a = TAU * H(i, 1), r = eo(z) * (150 + 280 * H(i, 2)); prop(c, 'ember', X + cos(a) * r, Y + sin(a) * r * 0.8 - 80 * z, 9 + 8 * H(i, 3), a, { c: i % 3 ? '#ff9a3c' : '#3aa0ff', c2: '#b32a14', c3: '#fff3cf' }, 1 - z); } }
    },
  });
  const K = G.MoveFx.K; // [length, moment of the hit, shake, dim, layer]
  G.MoveFx.add({ aw_moss: [2.1, HIT, 0.9, 0, K.aw_seeds({})], aw_tide: [2.1, HIT, 1.3, 0, K.aw_wave({})], aw_flame: [2.1, HIT, 1.1, 0, K.aw_dawn({})] });

  // ---------------- the arrival ----------------
  // 0 a point of light far off, the years count down · T1 it lands: flash · panel with the new form and its name · hit: the creature on the field has changed
  let cine = null; // {t, until} while the arrival covers the screen
  const T1 = 0.95, T2 = 2.75;
  function arrival(o, from) {
    const F = o.F, [C, D, L, S2] = F.c, cut = o.short ? 0.9 : 0, hit = T2 - cut, end = hit + 0.65, ax = from.x, ay = from.y - (from.height == null ? from.size * 0.45 : from.height), w = (t) => (t > T1 + 0.6 ? t + cut : t); let cue = 0; const CUES = [[0, 'aw_call'], [T1, 'aw_form'], [T2, 'aw_set']];
    return {
      id: 'aw_enter', own: true, ranged: true, lead: hit, hit, end,
      back(c, t0) { const t = w(t0); cine = { t: t0, until: hit }; veil(c, '#04061a', 0.86 * min(cl(t / 0.25), cl((T2 + 0.55 - t) / 0.4))); },
      draw(c, t0) {
        const t = w(t0); while (cue < CUES.length && t >= CUES[cue][0]) { if (t - CUES[cue][0] < 0.25) sfx(CUES[cue][1]); cue++; }
        if (t < T1 + 0.2) { // the light on its way
          const k = ei(seg(t, 0.05, T1)), x = mix(930, ax, k), y = mix(26, ay, k), f = 1 - seg(t, T1, T1 + 0.2);
          for (let i = 0; i < 60; i++) { const z = 0.4 + 0.6 * H(i, 3); c.fillStyle = rgba(W, 0.7 * z * f * cl(t / 0.2)); ell(c, 960 * H(i, 1), 560 * H(i, 2), 1.7 * z, 1.7 * z); c.fill(); }
          const tail = (q) => [mix(930, ax, max(0, k - q)), mix(26, ay, max(0, k - q))]; ribbon(c, [tail(0.5), tail(0.25), [x, y]], 13, rgba(C, 0.8 * f), (s) => s); ribbon(c, [tail(0.35), tail(0.17), [x, y]], 5, rgba(W, f), (s) => s); glow(c, x, y, 26 + 80 * k, C, f); spiky(c, x, y, 4, 3 + 5 * k, 14 + 34 * k, t * 2, rgba(W, f));
          const yr = Math.ceil(40 * (1 - seg(t, 0.05, T1 - 0.05))); c.save(); c.globalAlpha = f * cl(t / 0.15); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = L; c.font = `92px ${FONT}`; c.fillText(String(yr), 480, 282); c.font = `700 20px ${TEXT}`; c.fillStyle = rgba(L, 0.85); c.fillText(yr ? '年前出发的光' : '到了', 480, 346); c.restore();
        }
        if (t > T1 && t < T2 + 0.3) this.panel(c, t - T1);
        for (const a of [T1, T2]) { const z = t - a; if (z > -0.07 && z < 0.26) veil(c, a === T1 ? W : L, z < 0 ? 1 + z / 0.07 : (1 - z / 0.26) ** 1.5); }
        const z = seg(t, T2, T2 + 0.6); if (z > 0 && z < 1) for (let i = 0; i < 3; i++) { const r = eo(z) * (150 + 90 * i); c.strokeStyle = rgba([W, C, S2][i], 1 - z); c.lineWidth = 11 * (1 - z); ell(c, ax, from.y + 6, r, r * 0.3); c.stroke(); }
      },
      panel(c, k) { // the new form across the whole screen
        const out = seg(k, T2 - T1, T2 - T1 + 0.05), inn = eo(cl(k / 0.3)); if (out >= 1) return; c.save(); veil(c, D, 1); const cx = 348, cy = 292;
        for (let i = 0; i < 26; i++) { const a = i * TAU / 26 + k * 0.16, r = 1000, b = 0.055; poly(c, [[cx + cos(a) * 130, cy + sin(a) * 130], [cx + cos(a - b) * r, cy + sin(a - b) * r], [cx + cos(a + b) * r, cy + sin(a + b) * r]], rgba(i % 2 ? C : S2, i % 2 ? 0.34 : 0.2)); }
        glow(c, cx, cy, 380, C, 0.85); c.lineWidth = 7; c.strokeStyle = rgba(L, 0.9); ell(c, cx, cy, 238 * inn, 238 * inn); c.stroke(); c.lineWidth = 2; ell(c, cx, cy, 256 * inn, 256 * inn); c.stroke();
        for (let i = 0; i < 26; i++) { const z = (H(i, 1) + k * (0.28 + 0.3 * H(i, 4))) % 1, x = 960 * H(i, 2) + sin(k * 2 + i) * 14, y = 640 - 720 * z; if (F.line === 'moss') samara(c, x, y, 7 + 7 * H(i, 3), i + k, k * 8 + i, 0.9); else prop(c, F.line === 'tide' ? 'drop' : 'ember', x, y, 6 + 7 * H(i, 3), -PI / 2, { c: i % 4 ? C : S2, c2: D, c3: L }, 0.9); }
        const zoom = 500 * (1 + 0.3 * (1 - inn)) + k * 16; fit(c, F.id, cx + 14, cy + 12, zoom, true, { t: 1, silhouette: true, alpha: 0.45 }); fit(c, F.id, cx, cy, zoom, true, { t: 1 + k, lum: o.lum, mark: o.mark });
        const N = Array.from(F.name), x0 = 640, p = eo(seg(k, 0.12, 0.4)); c.fillStyle = rgba('#070618', 0.86); poly(c, [[1020, 334], [1020 - 450 * p, 334], [1020 - 486 * p, 474], [1020, 474]], rgba('#070618', 0.86)); poly(c, [[1020, 326], [1020 - 448 * p, 326], [1020 - 450 * p, 334], [1020, 334]], C); poly(c, [[1020, 474], [1020 - 486 * p, 474], [1020 - 488 * p, 482], [1020, 482]], S2);
        c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineJoin = 'round'; const fs = N.length > 3 ? 72 : 88; N.forEach((ch, i) => { const q = seg(k, 0.26 + i * 0.07, 0.42 + i * 0.07); if (q <= 0) return; c.save(); c.globalAlpha = q; c.font = `${fs}px ${FONT}`; c.translate(x0 - 24 + i * fs * 1.02, 392 + 26 * (1 - eo(q))); c.fillStyle = L; c.fillText(ch, 0, 0); c.restore(); });
        c.globalAlpha = seg(k, 0.5, 0.7); c.font = `700 18px ${TEXT}`; c.fillStyle = S2; c.fillText('归光　持续三回合', x0 - 18, 448); c.restore();
      },
      shake(t0) { for (const a of [T1, T2]) { const t = w(t0) - a; if (t >= 0 && t < 0.4) { const q = 9 * (1 - t / 0.4) ** 2; return { x: sin(t * 80) * q, y: cos(t * 63) * q, z: 1 + q / 300 }; } } return null; },
    };
  }
  function leaving(o, from) { // the light rises and goes on
    const [C, , L] = o.F.c, hit = 0.45, end = 1.15, y0 = from.y, h = 230; let rung = false;
    return { id: 'aw_fade', own: true, ranged: true, lead: hit, hit, end, back() {}, shake: () => null, draw(c, t) {
      if (!rung) { rung = true; sfx('aw_fade'); }
      const a = bell(cl(t / 0.8), 0.45, 0.5), g = c.createLinearGradient(0, y0 - h, 0, y0); g.addColorStop(0, rgba(L, 0)); g.addColorStop(0.5, rgba(L, 0.95 * a)); g.addColorStop(1, rgba(C, 0.7 * a)); c.fillStyle = g; ell(c, from.x, y0 - h * 0.45, from.size * 0.62, h * 0.6); c.fill();
      for (let i = 0; i < 24; i++) { const k = seg(t, 0.2 + H(i, 1) * 0.3, 0.75 + H(i, 1) * 0.4); if (k <= 0 || k >= 1) continue; const x = from.x + (H(i, 2) - 0.5) * from.size * 1.1 + 220 * ei(k), y = y0 - 170 * H(i, 3) - 330 * ei(k); ribbon(c, [[x - 26 * k, y + 40 * k], [x - 12 * k, y + 18 * k], [x, y]], 4, rgba(C, 1 - k), (s) => s); ell(c, x, y, 3.6, 3.6); c.fillStyle = rgba(L, 1 - k * 0.6); c.fill(); }
    } };
  }
  const make0 = G.MoveFx.make;
  G.MoveFx.make = function (id, el, cat, from, to) {
    if (id === 'aw_enter' && cast.enter) return arrival(cast.enter, from);
    if (id === 'aw_fade' && cast.fade) return leaving(cast.fade, from);
    const r = make0.apply(this, arguments), on = wearing();
    if (id === 'link_p' && on && r.S) r.S.a = on.F.id; // a link made while the form is on shows the form
    if (BACK[id]) { let rung = false; const e = { A: { x: from.x, y: from.y - (from.height == null ? from.size * 0.44 : from.height) }, B: { x: to.x, y: to.y - (to.height == null ? to.size * 0.42 : to.height) }, gA: from.y, gB: to.y }; r.back = (c, t) => { const q = t - r.lead; if (q > 0 && !rung) { rung = true; sfx(id); } if (q > 0 && q < 2.1) { c.save(); BACK[id](c, q, e); c.restore(); } }; }
    return r;
  };

  // ================================================================ battle screen
  const el = (...a) => G.ui.el(...a), CSS = `
#ui-layer-battle.aw-cine>*,#ui:has(#ui-layer-battle.aw-cine)>.layer>*{opacity:0!important;transition:opacity .16s;pointer-events:none!important}
.aw-row{display:flex;align-items:center;gap:8px;margin-top:5px}.aw-row b{font-size:11px;color:#bfe6ff;white-space:nowrap}
.aw-bar{position:relative;flex:1;height:9px;border-radius:5px;background:rgba(255,255,255,.13);overflow:hidden}.aw-fill{height:100%;width:0;border-radius:5px;background:linear-gradient(90deg,#6a7cff,#eaf6ff);transition:width .5s}
.aw-row.full .aw-fill{background:#fff;animation:awGlow .8s infinite alternate}@keyframes awGlow{to{background:#9fd8ff}}.aw-row.on b{color:var(--c)}.aw-row.on .aw-fill{background:var(--c)}.aw-row.done{opacity:.5}
.aw-go{position:absolute;right:408px;bottom:22px;width:150px;height:94px;border:0;padding:0;background:none;cursor:pointer;z-index:4;pointer-events:auto;animation:awIn .4s cubic-bezier(.2,1.6,.5,1)}.aw-go.by{right:552px}
.aw-go span{position:absolute;inset:0;clip-path:polygon(0 0,86% 0,100% 100%,14% 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font:32px ${FONT};color:var(--l);background:linear-gradient(var(--c),var(--c)) top/100% 7px no-repeat,linear-gradient(var(--s),var(--s)) bottom/100% 7px no-repeat,var(--d)}
.aw-go.sig span{font-size:23px}.aw-go small{font:700 11.5px ${TEXT};color:var(--s)}.aw-go:hover span{filter:brightness(1.18)}.aw-go:focus-visible{outline:3px solid #fff}@keyframes awIn{from{transform:translateY(26px);opacity:0}}
.aw-tip{position:absolute;right:408px;bottom:132px;width:226px;padding:9px 13px;border-radius:12px;background:#eaf6ff;color:#141034;font-size:14px;line-height:1.5;font-weight:700;z-index:4;pointer-events:none}
.aw-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.aw-card{border-radius:14px;background:rgba(255,255,255,.05);border-top:4px solid var(--c);padding:10px 12px;font-size:13px;line-height:1.6}.aw-card canvas{display:block;margin:0 auto}.aw-card h4{margin:4px 0 6px;font:24px ${FONT};color:var(--c);text-align:center}.aw-card p{margin:0 0 7px!important}.aw-card .r{color:#ffe89a}
.aw-block{display:flex;gap:12px;align-items:center;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.05);border-left:4px solid var(--c);font-size:13px;line-height:1.55}.aw-block canvas{flex:none}.aw-block b{font:20px ${FONT};color:var(--c)}
.aw-beat{display:flex;justify-content:center;gap:12px;margin:12px 0;height:54px;align-items:center}.aw-beat i{display:block;height:26px;width:30px;border-radius:13px;background:rgba(255,255,255,.14)}.aw-beat i.l{width:96px}.aw-beat i.on{background:#4fc4ff}`;
  const style = () => { if (!document.getElementById('aw-style')) document.head.appendChild(el('style', { id: 'aw-style', text: CSS })); };
  const vars = (F) => `--c:${F.c[0]};--d:${F.c[1]};--l:${F.c[2]};--s:${F.c[3]}`;
  const B = { b: null, row: null, go: null, kind: '', tip: null, pend: null, fast: false, rang: false }, layer = () => document.getElementById('ui-layer-battle');
  function mount() {
    const l = layer(), b = live; Object.assign(B, { b: b && b.aw ? b : null, row: null, go: null, kind: '', tip: null, pend: null, fast: false, rang: false }); cine = null; if (!l || !B.b) return; style();
    const mine = b.p.team.map((m) => byBase(m.sp)).filter((F) => F && (got(F.line) || b.opts.awDemo)); if (!mine.length) { B.b = null; return; } mine.forEach((F) => G.spriteWhen && G.spriteWhen(F.id, () => {})); // ready before it is needed
    const P = l.querySelector('.bt-plate.bt-p'), fill = el('div', { class: 'aw-fill' }), tag = el('b', { text: '光程' }); if (!P) return;
    B.row = el('div', { class: 'aw-row', title: '光程：打中对手、挨打都会让那束光走近一点。走满之后可以「归光」，每场一次。' }, [tag, el('div', { class: 'aw-bar' }, [fill])]); P.appendChild(B.row); P.style.top = b.link ? '313px' : '330px';
    B.row.set = (d) => { const on = d.left > 0, F = on && b.aw.on ? b.aw.on.F : null; B.row.style.display = d.ok || on ? '' : 'none'; if (F) B.row.style.cssText += vars(F); B.row.classList.toggle('on', on); B.row.classList.toggle('full', !on && d.g >= FULL); B.row.classList.toggle('done', !on && b.aw.used); tag.textContent = on ? `归光 还有 ${d.left} 回合` : b.aw.used ? '光程 已用过' : '光程'; fill.style.width = (on ? (d.left / TURNS) * 100 : d.g) + '%'; };
    B.row.set({ g: b.aw.g, left: 0, ok: !!formFor(b) });
  }
  G.on('awGauge', (d) => { if (B.b && d.b === B.b && B.row) B.row.set(d); });
  const menuOpen = () => { const l = layer(), m = l && l.querySelector('.bt-bottom:not(.wide) .bt-menu'); return !!(m && m.children.length === 4 && m.querySelector('.btn.primary')); };
  const drop = () => { if (B.go) B.go.remove(); if (B.tip) B.tip.remove(); B.go = B.tip = null; B.kind = ''; };
  function tick() {
    const l = layer(), b = B.b; if (!l || !b) return; l.classList.toggle('aw-cine', !!cine);
    const link = !!(G.link && G.link.cine && G.link.cine()), open = !cine && !link && menuOpen() && !l.querySelector('.lk-pop'), kind = !open ? '' : canEnter(b) ? 'enter' : canSig(b) ? 'sig' : '';
    if (kind !== B.kind) { drop(); B.kind = kind; if (kind) { const F = kind === 'sig' ? b.aw.on.F : formFor(b), first = !peek().seen;
      B.go = el('button', { class: 'aw-go ' + kind, style: vars(F), title: kind === 'enter' ? `归光（G）：变成${F.name}，持续 ${TURNS} 回合，不占用这一回合。${F.tell}` : `${F.move.name}（G）：${F.move.brief}。只能用一次`, 'aria-label': kind === 'enter' ? '归光（G）' : F.move.name + '（G）', onclick: (ev) => { ev.stopPropagation(); press(); } }, [el('span', {}, kind === 'enter' ? ['归光', el('small', { text: '不占回合' })] : [F.move.name, el('small', { text: '只有一次' })])]); l.appendChild(B.go); if (kind === 'sig') sfx('open'); else if (!B.rang) { B.rang = true; sfx('aw_full'); } // the bell rings once, not every turn the button comes back
      if (kind === 'enter' && first) { B.tip = el('div', { class: 'aw-tip', text: '那束光走到了！点「归光」，它会变个样子，撑三个回合。' }); l.appendChild(B.tip); } } }
    if (B.go) { const by = !!l.querySelector('.lk-go'); B.go.classList.toggle('by', by); if (B.tip) B.tip.style.right = by ? '600px' : ''; /* clear of the tip of 联携 */ }
  }
  // battle_ui.js keeps its act() to itself, so its own move button is pressed and the turn wrapper swaps the action (same way as js/x_link.js)
  function press() {
    const l = layer(), b = B.b, kind = B.kind; if (!l || !b || !kind || !menuOpen() || G.ui.isBlocking()) return false; drop();
    B.pend = { t: kind === 'enter' ? 'awaken' : 'awsig' }; l.querySelector('.bt-menu .btn.primary').click(); const mv = [...l.querySelectorAll('.bt-menu .bt-mv')].find((q) => !q.disabled); if (mv) mv.click(); B.pend = null; return true;
  }
  const scene = G.scenes && G.scenes.battle;
  if (scene) {
    const { enter, update, draw, key, exit, pointer } = scene;
    scene.enter = function (o) { live = null; enter.call(this, o); try { if (live) { const t = live.turn; live.turn = (a) => t(B.pend || a); } mount(); } catch (e) { console.error(e); } };
    scene.update = function (dt) { for (let i = cine && B.fast ? 4 : 1; i > 0; i--) update.call(this, dt); try { tick(); } catch (e) { console.error(e); } if (!cine) B.fast = false; };
    scene.draw = function (c) { cine = null; draw.call(this, c); if (cine && cine.t > cine.until) cine = null; };
    scene.pointer = function (type, x, y) { if (cine) { if (type === 'down') B.fast = true; return; } pointer.call(this, type, x, y); };
    scene.key = function (e) { if (cine) { if (e.key === ' ' || e.key === 'Enter') { B.fast = true; e.preventDefault(); } return; } if ((e.key === 'g' || e.key === 'G') && B.go) { press(); return; } key.call(this, e); };
    scene.exit = function () { exit.call(this); cine = live = null; Object.assign(B, { b: null, row: null, go: null, tip: null, kind: '' }); };
  }

  // ================================================================ the stories on the planets
  const say = (lines, speaker, onDone) => G.ui.dialog(lines, { speaker, onDone }), who = (k) => { const m = teamMon(k); return m ? nameOf(m) : G.SPECIES[FORMS[k].from].name; };
  const sync = () => { G.save(); try { G.quests.evaluate(); } catch (e) { /* log not ready */ } if (G.hud) G.hud.refresh(); };
  const go = (k, n, toast) => { st().q[k] = n; sync(); sfx('levelup'); if (toast) G.ui.toast(toast, 3600); };
  function choose(title, text, opts) { const p = el('p', { class: 'ui-confirm-text', text }); return G.ui.modal({ title, body: p, compact: true, closable: false, buttons: opts.map((o) => ({ label: o[0], primary: !!o[2], onClick: (close) => { close(); if (o[1]) o[1](); } })) }); }
  const WIN = {
    moss: (n) => ['光落在它背上。四十年没长高的那棵树，抽了一截新枝。', `${n} 扇了扇新翅膀，又收了回去。林子还在地上等它。`, '想飞的时候，就飞一会儿。'],
    tide: (n) => [`浪没有拍下来。它绕到 ${n} 背后，弯下腰，像给人披上一件外套。`, { s: '灯塔守望者 海伯', t: '应了。……海应了。' }, '以后它吼上半句，身后就有下半句。'],
    flame: (n) => [`门灯亮着。天还是黑的，可 ${n} 站的那一小块地方，已经是早上了。`, { s: '老工匠 烬叔', t: '好，好。玻璃没白擦。' }, '光在它嘴里待了一会儿，自己收小了。要用的时候，再叫它。'],
  };
  function trial(k) { // the light has taken the shape the creature would have had
    const me = teamMon(k), w = G.worldState && G.worldState(); if (!me || !w) return;
    choose('迟到的光', `光变成了 ${who(k)} 本来会有的样子，站在对面。\n它想知道，这些年 ${who(k)} 是怎么过来的。`, [['先准备一下'], ['迎上去', () => {
      const m = shape(k, G.clamp(me.lv, 48, 100));
      G.startBattle({ kind: 'trainer', foes: [m], name: '迟到的光', canCatch: false, canRun: true, noFoeLink: true, backdrop: w.area.backdrop, onEnd: (r) => { if (r && r.win) { const s = st(); s.got[k] = 1; s.q[k] = 4; sync(); say(WIN[k](who(k)), '', () => reveal(k)); } } });
    }, 1]]);
  }
  function reveal(k) { const F = FORMS[k]; style(); sfx('win'); G.ui.modal({ title: '归光', compact: true, body: el('div', { class: 'aw-card', style: vars(F) + ';text-align:center' }, [pic(F, 190), el('h4', { text: F.name }), el('p', { text: F.story }), el('p', { class: 'r', text: `战斗中「光程」走满时，${G.SPECIES[F.from].name}可以归光一次，持续 ${TURNS} 回合。` })]) }); }
  // The first click needs the creature in the team; the thing in the world says so when it is not there.
  (G.needMon = G.needMon || []).push(() => (opened() ? LINES.filter((k) => !got(k)).map((k) => (m) => m.sp === FORMS[k].from) : [])); // must not be released, see js/panels.js
  const withMon = (k, f) => () => { if (teamMon(k)) f(who(k)); else say([`这里好像在等 ${G.SPECIES[FORMS[k].from].name}。带它一起来吧。`], ''); };
  const DO = {
    moss: [
      (n) => say(['一截老树桩。年轮一圈挨着一圈，唯独第四十圈，细得像一根头发。', `${n} 把角搁在那一圈上，怎么叫都不走。`, '它背上的小树林里，也有一棵树四十年没有长高。', { s: '守林长者 木昙', t: '借光那一夜，这棵树正在结果。它自己是撑不过去了，就把翅果都交给了风。' }, { s: '守林长者 木昙', t: '往穹风星去的风。后来风停了，也不知道落在哪儿。' }], '', () => go('moss', 1, `去穹风星「${areaName('aeris_3')}」，找回 5 枚翅果`)),
      null,
      (n) => say(['五枚翅果摆在树桩上。其中一枚，隐隐发着光。', `那是 ${n} 的那一份。`], '', () => choose('怎么给它？', `这束光迟了四十年。${n} 已经长大了，没有它也长大了。`, [['直接放到它背上', () => say([`${n} 把身子挪开了一点。它想先被问一句。`], '')], ['先问问它还要不要', () => say([`${n} 看看翅果，又看看树桩。`, '它在树桩边上刨了个坑，把四枚埋了进去，留下发光的那一枚。', '四枚给林子，一枚给自己。', '发光的翅果飞起来，绕着它转。光里有个影子，慢慢张开了翅膀。'], '', () => { go('moss', 3); trial('moss'); }), 1]])),
      () => trial('moss'),
    ],
    tide: [
      (n) => say(['礁石上有一道很深的爪痕。', `${n} 站上去，爪子正好合得上。它朝海里吼了一声。`, '海没有回答。它等了等，又吼了一遍。', { s: '灯塔守望者 海伯', t: '我年轻那阵，海会应的。龙吼上半句，浪接下半句。借灯那一夜以后，就没再听见过了。' }, { s: '灯塔守望者 海伯', t: '霆云星的雷伯，什么都录。你去问问他，录没录到过海。' }], '', () => go('tide', 1, `去霆云星「${areaName('volta_3')}」找那盘带子`)),
      (n) => say(['一台老录音机。带子上贴着字条：「澜海，涨潮，有来有回」。', { s: '塔守 雷伯', t: '这是我九岁那年录的。头一声是龙，后面是海在应它。' }, { s: '塔守 雷伯', t: '光有带子不行，机子的喇叭早哑了。海怎么应的，你得自己记住。' }], '', () => beats(n)),
      (n) => say([`${n} 站进那道爪痕里，吼出了上半句。`, '你敲着礁石，替海接上了下半句。', '四十年没人接的话，有人接了。', '海面安静了很久。然后，天边竖起一道浪。', '它四十年前就出发了，今天才到。'], '', () => choose('浪停在了它面前', `它比灯塔还高。${n} 回头看了你一眼。`, [['挡到它前面去', () => say([`${n} 从你身后绕了出来。它不想躲。`], '')], ['让它自己走过去', () => { go('tide', 3); trial('tide'); }, 1]])),
      () => trial('tide'),
    ],
    flame: [
      (n) => say(['老炉子旁边有一盏门灯。灯罩擦得很亮，灯芯却是冷的。', `${n} 在灯前坐下来，尾巴一动不动。`, { s: '老工匠 烬叔', t: '四十年了，点不着。我每天擦一遍，怕哪天它自己想亮，玻璃是脏的。' }, { s: '老工匠 烬叔', t: '借光那一夜，火种分出去一半。听跑船的说，锈环站的走廊里，有几盏灯一直给别人留着。' }], '', () => go('flame', 1, `去锈环站「${areaName('ferra_2')}」，看看那 3 盏灯`)),
      null,
      (n) => say(['小火苗在门灯前停住了。'], '', () => choose('它该去哪儿？', `它可以回到灯里，也可以回到 ${n} 身上。`, [['先把灯点上', () => say([`火苗晃了晃，没有动。它在等 ${n} 开口。`], '')], ['让它们自己商量', () => say([`${n} 对着火苗轻轻叫了一声。`, '火苗分成了两半。一半钻进灯里，门口亮了。', '另一半升到半空，越来越亮，亮得像早晨。'], '', () => { go('flame', 3); trial('flame'); }), 1]])),
      () => trial('flame'),
    ],
  };
  const areaName = (aid) => { const a = G.PLANETS[aid.split('_')[0]].areas.find((q) => q.id === aid); return a ? a.name : ''; };
  const AFTER = { moss: ['树桩边上冒出四棵小树苗，都朝着一个方向歪。那是风来的方向。'], tide: ['爪痕里积着一小汪海水。你侧耳听了听，里面有浪的声音。'], flame: ['门灯亮着，暖暖的。灯罩上又有了新的擦痕。'] };
  // the answer of the sea: listen, then give the same three beats back
  function beats(n) {
    style(); const SEA = [1, 0, 1], row = el('div', { class: 'aw-beat' }, SEA.map((v) => el('i', { class: v ? 'l' : '' }))), note = el('p', { class: 'ui-confirm-text', text: '听海是怎么应的，再照样敲一遍。' }); let mine = [], busy = false, over = false;
    const play = () => { if (busy || over) return; busy = true; mine = []; let t = 150; [...row.children].forEach((d) => d.classList.remove('on')); SEA.forEach((v, i) => { setTimeout(() => { row.children[i].classList.add('on'); sfx(v ? 'buff' : 'click'); }, t); t += v ? 720 : 340; }); setTimeout(() => { [...row.children].forEach((d) => d.classList.remove('on')); note.textContent = '轮到你了。'; busy = false; }, t + 200); };
    const M = G.ui.modal({ title: '海的下半句', compact: true, body: el('div', {}, [note, row]), buttons: [{ label: '再听一遍', onClick: play }, { label: '短', onClick: () => tap(0) }, { label: '长', primary: true, onClick: () => tap(1) }] });
    const tap = (v) => {
      if (busy || over) return; const i = mine.length; if (SEA[i] !== v) { mine = []; [...row.children].forEach((d) => d.classList.remove('on')); note.textContent = '不太像。再听一遍？'; sfx('miss'); return; }
      mine.push(v); row.children[i].classList.add('on'); sfx(v ? 'buff' : 'click'); if (mine.length === SEA.length) { over = true; setTimeout(() => { M.close(); say([`长，短，长。${n} 的须子跟着抖了一下。`, { s: '塔守 雷伯', t: '一个字没差。快去吧，海等这句等得够久了。' }], '', () => go('tide', 2, `回澜海星「${areaName('marea_3')}」的礁石那里`)); }, 500); }
    }; play();
  }
  const SEEDS = [[196, 512], [206, 446], [640, 372], [692, 540], [872, 560]], LAMPS = [[338, 488], [612, 392], [776, 392]];
  const NOTE = [(n) => [`灯下贴着一张字条：「晚班的，别摸黑。」`, `${n} 凑过去呵了口气，灯亮了。`], (n) => ['这盏灯的开关早坏了，坏在「开」上。', `${n} 用尾巴尖碰了碰，灯亮了。`], (n) => ['灯座上刻着一排名字，最后一个只刻了一半。', `灯亮的时候，${n} 往旁边让了让，好让光照到那个名字。`]];
  const has = (k, i) => !!((peek().n[k] || 0) & (1 << i)), mark = (k, i) => { const s = st(); s.n[k] = (s.n[k] || 0) | (1 << i); };
  function pickSeed(i) { withMon('moss', (n) => { if (has('moss', i) || step('moss') !== 1) return; mark('moss', i); sfx('ore'); sync(); const c = bits('moss'); if (c < 5) { G.ui.toast(`翅果 ${c} / 5`); return; } go('moss', 2); say(['五枚了。风停的那一夜，它们飞到一半，就落在了这里。', `${n} 一枚一枚闻过去，把它们拢到身子底下，像在孵什么。`], '', () => G.ui.toast(`带着翅果回翠原星「${areaName('verda_3')}」`, 3600)); })(); }
  function lightLamp(i) { withMon('flame', (n) => { if (has('flame', i) || step('flame') !== 1) return; say(NOTE[i](n), '', () => { if (has('flame', i)) return; mark('flame', i); sfx('buff'); sync(); if (bits('flame') < 3) { G.ui.toast(`点亮了 ${bits('flame')} / 3 盏灯`); return; } go('flame', 2); say(['三盏灯都亮了。', `走廊那头，一小团火顺着灯一盏一盏跑过来，停在 ${n} 的鼻尖上。`, '这是分出去的那一半。它替别人亮了四十年。'], '', () => G.ui.toast(`带它回「${areaName('pyra_3')}」的门灯前`, 3600)); }); })(); }

  // things in the world, feet at (0, 0)
  const LN = (c, w, col) => { c.strokeStyle = col || INK; c.lineWidth = w || 1.6; c.stroke(); };
  const THING = {
    moss(c, t, s) {
      ell(c, 0, 1, 34, 9); c.fillStyle = 'rgba(8,10,30,.3)'; c.fill(); c.beginPath(); c.moveTo(-25, -22); c.quadraticCurveTo(-25, -4, -36, 2); c.quadraticCurveTo(0, 12, 36, 2); c.quadraticCurveTo(25, -4, 25, -22); c.closePath(); c.fillStyle = '#7c5434'; c.fill(); LN(c); poly(c, [[-14, -10], [-10, 2], [-18, 3]], '#5a3a24'); ell(c, 0, -22, 25, 10); c.fillStyle = '#e8c48c'; c.fill(); LN(c);
      for (const [r, w] of [[20, 1.6], [15.5, 1.6], [11, 0.6], [6.5, 1.8], [2.5, 1.8]]) { ell(c, 0, -22, r, r * 0.4); LN(c, w, r === 11 ? '#fff6d0' : '#b07c44'); }
      if (s === 2 || s === 3) for (let i = 0; i < 5; i++) samara(c, -14 + i * 7, -26 - (i === 2 ? 5 + sin(t * 2) * 2 : 0), 4.4, -0.7, 0, 1); if (s >= 4) for (const x of [-34, -24, 27, 37]) { ribbon(c, [[x, 4], [x + 2, -6], [x + 5 + sin(t * 1.5 + x), -15]], 1.8, '#3f8a3c', () => 1); ell(c, x + 9, -17, 6, 3, -0.4); c.fillStyle = '#8fe06a'; c.fill(); LN(c, 1.2); ell(c, x, -15, 5, 2.6, 0.5); c.fill(); LN(c, 1.2); }
    },
    tide(c, t, s) {
      ell(c, 0, 2, 40, 10); c.fillStyle = 'rgba(8,10,30,.3)'; c.fill(); poly(c, [[-38, 2], [-32, -16], [-12, -24], [14, -21], [32, -13], [39, 3], [8, 9], [-20, 8]], '#5d7a94', INK, 1.7); poly(c, [[-32, -16], [-12, -24], [14, -21], [32, -13], [12, -9], [-14, -8]], '#8fb0c4', INK, 1.2); for (let i = 0; i < 3; i++) ribbon(c, [[-14 + i * 10, -20], [-17 + i * 10, -14], [-15 + i * 10, -7]], 2.4, '#1f3550', (q) => sin(PI * q) + 0.2);
      const k = (t * 0.4) % 1; c.lineWidth = 2; c.strokeStyle = rgba(W, 0.8 * (1 - k)); ell(c, 0, 5, 34 + 16 * k, 8 + 5 * k); c.stroke(); if (s >= 4) { ell(c, -4, -14, 13, 3.4); c.fillStyle = '#5cd2f8'; c.fill(); }
    },
    tape(c, t) {
      ell(c, 0, 1, 25, 7); c.fillStyle = 'rgba(8,10,30,.3)'; c.fill(); c.beginPath(); c.roundRect(-21, -31, 42, 31, 5); c.fillStyle = '#4a5078'; c.fill(); LN(c); c.beginPath(); c.roundRect(-17, -27, 34, 15, 3); c.fillStyle = '#e8dcc0'; c.fill(); LN(c, 1.2); for (const x of [-8, 8]) { ell(c, x, -19.5, 5.4, 5.4); c.fillStyle = '#2a2440'; c.fill(); c.save(); c.translate(x, -19.5); c.rotate(t * 1.6); for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); c.fillStyle = '#e8dcc0'; c.fillRect(-0.8, -4.2, 1.6, 3); } c.restore(); }
      for (let i = 0; i < 4; i++) { c.beginPath(); c.roundRect(-16 + i * 8.4, -8, 6, 4.6, 1); c.fillStyle = i === 1 ? '#ffb648' : '#9aa2d0'; c.fill(); } c.beginPath(); c.moveTo(-12, -31); c.quadraticCurveTo(0, -43, 12, -31); LN(c, 3, INK);
    },
    flame(c, t, s) {
      ell(c, 0, 1, 22, 6); c.fillStyle = 'rgba(8,10,30,.3)'; c.fill(); const lit = s >= 3; c.fillStyle = '#4a3a4e'; c.beginPath(); c.roundRect(-13, -8, 26, 8, 3); c.fill(); LN(c); c.fillRect(-2.6, -44, 5.2, 37); c.strokeRect(-2.6, -44, 5.2, 37); if (lit) glow(c, 0, -58, 54, '#ffb23a', 0.9); poly(c, [[-11, -46], [11, -46], [14, -70], [-14, -70]], lit ? '#ffe9a8' : '#a9bccb', INK, 1.7); poly(c, [[-9, -48], [-3, -48], [-5, -68], [-12, -68]], rgba(W, 0.6)); poly(c, [[-17, -70], [17, -70], [6, -81], [-6, -81]], '#c0693a', INK, 1.7); if (lit) flameAt(c, 0, -50, 8, t); else { c.beginPath(); c.moveTo(0, -48); c.lineTo(1, -56); LN(c, 2, INK); } if (s === 2) flameAt(c, 24 + sin(t * 2) * 3, -34 + cos(t * 2.6) * 3, 7, t);
    },
    lamp(c, t, on) { ell(c, 0, 1, 14, 4); c.fillStyle = 'rgba(8,10,30,.3)'; c.fill(); c.fillStyle = '#5b6478'; c.beginPath(); c.roundRect(-9, -7, 18, 7, 2); c.fill(); LN(c); c.fillRect(-2, -46, 4, 40); c.strokeRect(-2, -46, 4, 40); if (on) glow(c, 0, -53, 50, '#ffc53a', 0.9); c.beginPath(); c.arc(0, -53, 11, 0, TAU); c.fillStyle = on ? '#fff0b8' : '#6f7f95'; c.fill(); LN(c, 1.8); for (const x of [-4.5, 4.5]) { c.beginPath(); c.moveTo(x, -63); c.lineTo(x, -43); LN(c, 1.4); } if (on) flameAt(c, 0, -49, 5, t); c.fillStyle = '#5b6478'; c.beginPath(); c.roundRect(-7, -68, 14, 5, 2); c.fill(); LN(c, 1.4); },
  };
  function flameAt(c, x, y, r, t) { const w = sin(t * 9) * r * 0.2; for (const [k, col] of [[1, '#ff7a35'], [0.58, '#fff0b8']]) { c.beginPath(); c.moveTo(x - r * k, y); c.bezierCurveTo(x - r * k, y - r * 1.1 * k, x + w - r * 0.2, y - r * 1.4 * k, x + w, y - r * 2.3 * k); c.bezierCurveTo(x + w + r * 0.3, y - r * 1.3 * k, x + r * k, y - r * k, x + r * k, y); c.quadraticCurveTo(x, y + r * 0.8 * k, x - r * k, y); c.fillStyle = col; c.fill(); } }
  const SPOT = { moss: ['verda_3', 340, 384, 30, 40, '老树桩'], tide: ['marea_3', 322, 520, 34, 32, '带爪痕的礁石'], flame: ['pyra_3', 470, 390, 20, 80, '门灯'] };
  const at = (x, y, f) => (c, t, hover) => { c.save(); c.translate(x, y); if (hover) c.scale(1.06, 1.06); c.lineJoin = c.lineCap = 'round'; try { f(c, t); } finally { c.restore(); } };
  G.worldExt = G.worldExt || [];
  G.worldExt.push((pid, aid) => {
    if (!opened()) return []; const out = [];
    for (const k of LINES) {
      const s = got(k) ? 4 : step(k); if (!s && !owned(k)) continue; const [a, x, y, hw, h, label] = SPOT[k];
      if (a === aid) out.push({ id: 'aw_' + k, x, y, hw, h, label, mark: s === 1 || s === 4 ? null : '!', draw: at(x, y, (c, t) => THING[k](c, t, s)), onClick: s === 4 ? () => say(AFTER[k], '') : s === 1 ? () => say([Q[k].desc[1]], '') : withMon(k, DO[k][s]) });
      if (s !== 1) continue;
      if (k === 'moss' && aid === 'aeris_3') SEEDS.forEach(([sx, sy], i) => { if (!has('moss', i)) out.push({ id: 'aw_seed' + i, x: sx, y: sy, hw: 18, h: 28, label: '翅果', draw: at(sx, sy, (c, t) => { ell(c, 0, 1, 11, 3.4); c.fillStyle = 'rgba(8,10,30,.3)'; c.fill(); glow(c, 4, -12, 20, '#ffdc8c', 0.6 + 0.3 * sin(t * 3 + i)); samara(c, -8, -9 + sin(t * 2 + i) * 2, 8, -0.35, 0.3 * sin(t * 1.7 + i), 1); }), onClick: () => pickSeed(i) }); });
      if (k === 'tide' && aid === 'volta_3') out.push({ id: 'aw_tape', x: 606, y: 384, hw: 23, h: 42, label: '老录音机', mark: '!', draw: at(606, 384, (c, t) => THING.tape(c, t)), onClick: withMon('tide', DO.tide[1]) });
    }
    if (aid === 'ferra_2' && step('flame') >= 1) LAMPS.forEach(([x, y], i) => { const on = has('flame', i); out.push({ id: 'aw_lamp' + i, x, y, hw: 14, h: 68, label: on ? '亮着的灯' : '冷掉的灯', mark: on ? null : '!', draw: at(x, y, (c, t) => THING.lamp(c, t, on)), onClick: on ? () => say(NOTE[i](who('flame')).slice(0, 1), '') : () => lightLamp(i) }); });
    return out;
  });

  // ================================================================ codex, detail panel, the page in the menu
  function pic(F, size, dark) { if (dark) return G.ui.monIcon(F.id, size, { silhouette: true }); const r = 2, cv = el('canvas', { width: size * r, height: size * r, style: `width:${size}px;height:${size}px` }), d = () => { const c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, size, size); try { G.ui.drawMonFit(c, F.id, size, { t: 0, silhouette: !!dark }); } catch (e) { /* sprite not there yet */ } }; d(); if (G.spriteWhen) G.spriteWhen(F.id, d); return cv; }
  const lockHint = (F) => (opened() ? F.hint : '有一份光还在路上。七位守护者都认可你之后，它才找得到这里。');
  const block = (F) => { style(); const g = got(F.line); return el('div', {}, [el('div', { class: 'sf-sec', text: '归光' }), el('div', { class: 'aw-block', style: vars(F) }, [pic(F, 84, !g), el('div', {}, [el('b', { text: g ? F.name : '？？？' }), el('div', { text: g ? F.story : lockHint(F) }), g ? el('div', { class: 'muted', text: `${TURNS} 回合，${F.tell}。专属招式「${F.move.name}」：${F.move.brief}。` }) : null].filter(Boolean))])]); };
  (G.monDetailExt = G.monDetailExt || []).push((mon) => { const F = byBase(mon.sp); return F && opened() ? block(F) : null; });
  (G.codexInfoExt = G.codexInfoExt || []).push((spId) => { const F = byBase(spId); return F ? block(F) : null; });
  function page() {
    style(); G.ui.modal({ title: '归光', wide: true, body: el('div', {}, [el('p', { style: 'margin:0 0 10px;line-height:1.7', text: `借光那一夜出生的星灵，只领到一半的光。另一半迟了四十年，还在路上。找到它的星灵，战斗里打中对手或挨打都会让「光程」变长；走满之后可以归光，每场一次，持续 ${TURNS} 回合，不占用回合。` }), el('div', { class: 'aw-cards' }, LINES.map((k) => { const F = FORMS[k], g = got(k); return el('div', { class: 'aw-card', style: vars(F) }, [pic(F, 170, !g), el('h4', { text: g ? F.name : '？？？' }), el('p', { text: g ? F.desc : lockHint(F) })].concat(g ? [el('p', { class: 'r', text: F.tell }), el('p', { text: `「${F.move.name}」${F.move.brief}，归光期间只能用一次。` })] : [])); }))]) });
  }
  if (G.addExtra) G.addExtra({ id: 'awaken', label: '归光', hint: '迟到的光，和等它的三只星灵', open: () => (opened() || LINES.some(got) ? page() : G.ui.toast('有一份光还在路上。先去见过七位守护者吧。')) });

  // ================================================================ recording
  // a battle with a full 光程 (wait for G.awaken.ready(), click .aw-go). Uses a throwaway state and stops saving.
  function demo(line, foeSp, o) {
    o = o || {}; const F = FORMS[line || 'flame']; if (G.sceneName === 'battle') G.endBattle({ win: false, ran: true }); G.save = () => true; const S = (G.S = G.newState()); S.started = true; S.flags.ship_intro = 1; S.flags[OPEN] = 1; S.awaken = { q: { [F.line]: 4 }, n: {}, got: { [F.line]: 1 }, seen: 0 };
    const mk = (sp, lv) => { const m = G.makeMon(sp, lv); m.iv = 25; m.nat = 'n0'; m.hp = G.statsOf(m).hp; return m; }; S.team = [mk(F.from, 60)].concat((o.team || []).map((sp) => mk(sp, 58)));
    const P = G.PLANETS[o.place] || Object.values(G.PLANETS).find((p) => p.el === F.line); if (G.ui.clear) G.ui.clear(); if (G.sceneName !== 'ship') G.go('ship', { room: 'bridge' });
    G.startBattle({ kind: 'trainer', foes: [Object.assign(mk(foeSp || 'rock_2c', 66), { defMul: 2.2, atkMul: 0.4 })], name: '试演', canCatch: false, canRun: true, noPendant: true, noLink: true, awDemo: true, backdrop: P.areas[P.areas.length - 1].backdrop });
  }
  Object.assign(G.awaken, { demo, page, press, ready: () => !!B.go && B.kind, battle: () => B.b, cine: () => cine, trial });
})();
