// 星萤远征 第二章「迟到的光」: opens on the ship once the last guardian (flags.boss_nebula) is beaten.
// Seven planet chains (hunt / song / defence / relay / deduction / chase / mirror), each closed by a guardian rematch,
// then the final event 「第八盏灯」 at nebula_3 and an ending scene. Load after planets, terrain, scenes and quests.
//   State: G.S.c2_state {open, call, p:{planet:{s,n,…}}, atlas, phase, aid, won, name}; flags c2_open, c2_done.
//   Chain step s: 0 talk to the giver · 1 the event · 2 report · 3 rematch · 4 finished.
(function () {
  'use strict';
  const G = window.G, TAU = Math.PI * 2, ORDER = G.PLANET_ORDER;
  const WAVES = [['verda', 'marea', 'pyra'], ['volta', 'terron', 'aeris'], ['nebula']];
  const CAP = '岑曜舰长', DOC = '苏萤博士', MEC = '机械师 小铆', SHOP = '补给官 老贝';
  const SPEED = 190; // the player's walking speed in scene_world.js, for the timed games

  // ---------- state ----------
  const blank = () => ({ v: 1, open: 0, call: 0, p: {}, atlas: {}, phase: 0, aid: {}, won: 0, name: '' });
  function C() {
    let c = G.S.c2_state;
    if (!c || typeof c !== 'object') c = G.S.c2_state = blank();
    const d = blank(); for (const k in d) if (c[k] == null) c[k] = d[k];
    for (const k in c.p) if (!ORDER.includes(k)) delete c.p[k]; // left behind in saves by an earlier version
    return c;
  }
  const active = () => !!(G.S && G.S.flags && G.S.flags.boss_nebula && G.S.c2_state && G.S.c2_state.open);
  const P = (pid) => { if (!ORDER.includes(pid)) return { s: 0, n: 0 }; const c = C(), p = c.p[pid] || (c.p[pid] = { s: 0, n: 0 }); return p; }; // the chapter lives on the seven planets only
  const waveOf = (pid) => WAVES.findIndex((w) => w.includes(pid));
  const isOpen = (pid) => active() && C().call >= waveOf(pid);
  const beaten = () => ORDER.filter((id) => (C().p[id] || {}).s >= 4).length;
  const waveDone = (i) => WAVES[i].every((id) => (C().p[id] || {}).s >= 4);
  const done = () => !!G.S.flags.c2_done;

  // ---------- small helpers ----------
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* no sound */ } };
  const snd = (k, n) => { try { G.terrain.snd(k, n); } catch (e) { /* no sound */ } };
  const blocking = () => !!(G.ui && G.ui.isBlocking && G.ui.isBlocking());
  const toast = (t, ms) => G.ui.toast(t, ms || 3200);
  const say = (lines, speaker, onDone) => G.ui.dialog(lines, { speaker, onDone });
  const later = (fn, ms) => setTimeout(() => { try { fn(); } catch (e) { console.error(e); } }, ms || 0);
  const dist = (a, b, x, y) => Math.hypot(a - x, b - y);
  const here = () => (G.sceneName === 'world' && G.sceneParams ? G.sceneParams.area : null);
  const me = () => G.sceneParams || { x: -999, y: -999 };
  const areaOf = (id) => { for (const p of ORDER) for (const a of G.PLANETS[p].areas) if (a.id === id) return a; return null; };
  const spName = (sp) => (G.SPECIES[sp] ? G.SPECIES[sp].name : sp);
  const avgLv = () => { const t = G.S.team; return t.length ? t.reduce((s, m) => s + m.lv, 0) / t.length : 1; };
  function commit() { G.save(); if (G.quests.evaluate) G.quests.evaluate(); if (G.hud.refresh) G.hud.refresh(); }
  function step(pid, s) { const p = P(pid); if (p.s < s) { p.s = s; p.n = 0; commit(); } }
  function give(coins, items) {
    if (coins) G.S.coins += coins;
    for (const id in items || {}) G.addItem(id, items[id]);
    sfx('coin'); if (G.hud.refresh) G.hud.refresh();
    return [coins ? coins + ' 星币' : ''].concat(Object.keys(items || {}).map((id) => G.ITEMS[id].name + ' ×' + items[id])).filter(Boolean).join('、');
  }
  // one battle; the callbacks run once the world scene is back
  function battle(o, onWin, onLose) {
    const a = areaOf(here()) || areaOf('nebula_3');
    G.startBattle(Object.assign({
      kind: 'trainer', canCatch: false, canRun: false, backdrop: a.backdrop,
      onEnd: (res) => { const ok = res && (res.win || res.caught); later(() => (ok ? onWin && onWin(res) : onLose && onLose(res)), 40); }, // before js/x_scores.js (80 ms) offers a sheet, so the story speaks first
    }, o));
  }

  // ---------- opponents (levels follow the number of rematches won, so any order inside a wave is fair) ----------
  const EVENT_LV = [62, 65, 68, 71, 73, 76, 79, 81], REMATCH_LV = [64, 66, 69, 72, 75, 78, 81];
  const floorLv = (base, off) => Math.min(97, Math.max(base, Math.round(avgLv() - off))); // a stronger team still meets a real opponent
  const eventLv = () => floorLv(EVENT_LV[beaten()], 3);
  function mk(sp, lv, o) { const m = G.makeMon(sp, G.clamp(Math.round(lv), 1, 100)); Object.assign(m, o || {}); m.hp = G.statsOf(m).hp; return m; }
  const TEAMS = { // escorts first, the guardian last
    verda: ['moss_2c', 'tide_3b'], marea: ['tide_2c', 'rock_2c'], pyra: ['moss_1c', 'bolt_3b'],
    volta: ['bolt_2c', 'tide_1c', 'bolt_3b'], terron: ['rock_1c', 'moss_1c', 'rock_3b'], aeris: ['gale_2c', 'bolt_1c', 'gale_3b'],
    nebula: ['star_2c', 'gale_1c', 'star_1c', 'star_3b'],
  };
  const OFFSET = { verda: -9, marea: 4, pyra: 11, volta: -3, terron: 6, aeris: -2, nebula: -4 }; // evens out how hard each guardian's rule is (tests/x_chapter2.mjs sim)
  const rematchLv = (pid) => Math.min(99, floorLv(REMATCH_LV[Math.min(6, beaten())], 2) + OFFSET[pid]);
  const guardOf = (pid) => G.PLANETS[pid].areas[2].boss;
  function rematchFoes(pid) {
    const lv = rematchLv(pid), b = guardOf(pid);
    return TEAMS[pid].map((sp) => mk(sp, lv - 1)).concat(mk(b.sp, lv + 1, { nick: b.name, iv: 31 }));
  }
  const REMATCH_HP = 1.3;
  const poolOf = (pid) => { const e = G.PLANETS[pid].el; return [e + '_1c', e + '_2c', e + '_3b'].filter((s) => G.SPECIES[s]); };
  const EXTRA = { verda: ['plain_1c'], marea: ['rock_2c'], pyra: ['moss_1c', 'rock_1c'], volta: ['flame_1c'], terron: ['bolt_3b'], aeris: ['bolt_2c'], nebula: ['tide_1c', 'gale_3b'] };
  const evt = (pid, n, atk) => { const pool = poolOf(pid).concat(EXTRA[pid].filter((s) => G.SPECIES[s])), out = []; while (out.length < n) { const sp = G.pick(pool); if (!out.some((m) => m.sp === sp) || out.length >= pool.length) out.push(mk(sp, eventLv() + G.randInt(-1, 1), { atkMul: atk || 1 })); } return out; };
  function mirrorFoes(right) {
    const t = G.S.team.slice().sort((a, b) => a.lv - b.lv), keep = Math.max(Math.min(2, t.length), t.length - (right || 0));
    return t.slice(0, keep).map((m) => {
      const c = JSON.parse(JSON.stringify(m)); c.uid = G.S.uid++; c.nick = '昨日·' + (m.nick || spName(m.sp)); c.status = null; c.lv = Math.min(100, m.lv + 3); c.exp = G.expFor(c.lv);
      c.moves.forEach((v) => { v.pp = G.MOVES[v.id].pp; }); c.hp = G.statsOf(c).hp; return c;
    });
  }
  const AID = {
    verda: ['千年苔王', '全队恢复一半体力'], marea: ['深海歌者', '解除异常并补满技能次数'], pyra: ['熔炉君主', '下一场对手的攻势减弱两成'],
    volta: ['雷霆领主', '下一场对手开战时已失去两成体力'], terron: ['岩脊巨像', '下一场对手的防御降低两成'], aeris: ['苍穹之翼', '唤醒所有倒下的伙伴（四成体力）'], nebula: ['星渊主宰', '领头的伙伴完全恢复'],
  };
  function finalFoes(phase, aid) {
    const lv = floorLv(82, 3);
    let f, o;
    if (phase === 0) { f = ['moss_1c', 'flame_3b', 'bolt_2c', 'star_1c'].map((sp) => mk(sp, lv)); o = { kind: 'trainer', name: '七色的梦' }; }
    else if (phase === 1) { f = ['tide_4x', 'flame_4x', 'gale_4x'].map((sp) => mk(sp, lv + 1, { nick: '梦中的' + spName(sp) })); o = { kind: 'trainer', name: '守护者的梦' }; }
    else { f = [mk('star_4a', lv + 5, { nick: '无名之灯', lum: 1, iv: 31, atkMul: 1.3, defMul: 1.25 })]; o = { kind: 'boss', bossHp: 3.2, name: '第八盏灯' }; }
    f.forEach((m) => {
      if (aid === 'pyra') m.atkMul = (m.atkMul || 1) * 0.8;
      if (aid === 'terron') m.defMul = (m.defMul || 1) * 0.8;
      m.hp = G.statsOf(m).hp;
      if (aid === 'volta') m.hp = Math.round(m.hp * 0.8); // the engine scales hp below the maximum for kind 'boss'
    });
    if (phase === 2 && aid === 'volta') { o.bossHp *= 0.8; f[0].hp = G.statsOf(f[0]).hp; }
    return Object.assign({ foes: f }, o);
  }
  function applyAid(pid) {
    const T = G.S.team, max = (m) => G.statsOf(m).hp;
    if (pid === 'verda') T.forEach((m) => { if (m.hp > 0) m.hp = Math.min(max(m), m.hp + Math.ceil(max(m) / 2)); });
    if (pid === 'marea') T.forEach((m) => { m.status = null; m.moves.forEach((v) => { v.pp = G.MOVES[v.id].pp; }); });
    if (pid === 'aeris') T.forEach((m) => { if (m.hp <= 0) m.hp = Math.ceil(max(m) * 0.4); });
    if (pid === 'nebula') { const m = T.find((x) => x.hp > 0); if (m) G.healMon(m); }
  }

  // ---------- 醒光: awakened wild creatures, one per area, for the whole chapter and after it ----------
  const SPOT = { // beside the habitat patches, so ordinary wild creatures do not wander in front
    verda_1: [500, 500], verda_2: [578, 489], verda_3: [560, 447], marea_1: [690, 505], marea_2: [765, 525], marea_3: [525, 520],
    pyra_1: [255, 435], pyra_2: [360, 475], pyra_3: [432, 462], volta_1: [782, 555], volta_2: [812, 531], volta_3: [180, 550],
    terron_1: [585, 505], terron_2: [300, 425], terron_3: [360, 455], aeris_1: [554, 507], aeris_2: [500, 562], aeris_3: [510, 500],
    nebula_1: [405, 438], nebula_2: [428, 495], nebula_3: [815, 552],
  };
  const HUNT = { verda_1: [210, 455], verda_2: [374, 555], verda_3: [240, 485] }; // second creature per area during the hunt
  const awake = {}; // key → {sp, lv, lum, at}; not saved, rolled again on the next visit
  function awakeAt(key, pid) {
    const a = awake[key] || (awake[key] = { at: 0 });
    if (!a.sp && G.t >= a.at) {
      const i = ORDER.indexOf(pid), sp = G.pick(poolOf(pid).concat(EXTRA[pid].filter((s) => G.SPECIES[s] && !/^plain/.test(s))));
      Object.assign(a, { sp, lv: G.clamp(56 + i * 2 + beaten() + G.randInt(-1, 2), 55, 75), lum: G.rollLum(6), born: G.t });
    }
    return a.sp ? a : null;
  }
  function fightAwake(key, areaId, pid) {
    const a = awake[key]; if (!a || !a.sp) return;
    if (!G.S.flags.c2_hint) { G.setFlag('c2_hint'); toast('醒光星灵：比平常强，也更容易出现辉光体。可以安抚，也可以收容。', 4600); }
    const pack = key === 'verda_3+' && P('verda').s === 1, mon = G.makeWild(a.sp, a.lv, { lum: a.lum });
    mon.atkMul = 1.25; mon.hp = G.statsOf(mon).hp;
    const foes = pack ? [mon, G.makeWild('moss_1c', a.lv), G.makeWild('moss_2c', a.lv + 1)] : [mon];
    battle({ kind: 'wild', foes, canCatch: !pack, canRun: true }, () => {
      foes.forEach((m) => { delete m.atkMul; });
      delete a.sp; a.at = G.t + 75;
      const c = C(), first = !c.atlas[areaId]; c.atlas[areaId] = 1;
      if (pid === 'verda' && P('verda').s === 1) {
        const p = P('verda'); p.hunt = p.hunt || {};
        if (!p.hunt[key]) {
          p.hunt[key] = 1; p.n = Object.keys(p.hunt).length;
          toast(p.n < 6 ? `它打了个哈欠，躺下了。已经哄睡 ${p.n} / 6` : '最后一群也睡了。林子终于安静下来——去古树深处告诉木昙。', 4200);
          if (p.n >= 6) { step('verda', 2); return; }
        }
      } else if (first) toast(`醒光图录：${Object.keys(c.atlas).length} / 21`);
      commit();
    });
  }

  // ---------- drawing ----------
  const INK = '#1a1836';
  const glow = (ctx, x, y, r, col, a) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; G.terrain.soft(ctx, x, y, r, r, col, a); ctx.restore(); };
  // the mark of the late light: a dial of twelve strokes on the ground, turning backwards
  function dial(ctx, x, y, r, t, col, a) {
    ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.34); ctx.strokeStyle = col; ctx.lineCap = 'round';
    ctx.globalAlpha = (a == null ? 1 : a) * 0.5; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
    ctx.globalAlpha = (a == null ? 1 : a) * 0.95; ctx.rotate(-t * 0.5);
    for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.lineWidth = i % 3 ? 2.5 : 5; ctx.beginPath(); ctx.moveTo(r * (i % 3 ? 0.88 : 0.76), 0); ctx.lineTo(r * 1.06, 0); ctx.stroke(); }
    ctx.restore();
  }
  const shape = (ctx, pts, fill, lw) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = lw || 2; ctx.lineJoin = 'round'; ctx.stroke(); };
  const oval = (ctx, x, y, rx, ry, fill, lw) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fillStyle = fill; ctx.fill(); if (lw !== 0) { ctx.strokeStyle = INK; ctx.lineWidth = lw || 2; ctx.stroke(); } };
  const shade = (ctx, x, y, rx) => { ctx.fillStyle = 'rgba(6,8,26,.32)'; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.28, 0, 0, TAU); ctx.fill(); };
  function drawAwake(ctx, a, x, y, t, hov) {
    const k = G.clamp((t - a.born) / 0.6, 0, 1), col = a.lum ? '#ffe9a0' : '#bfe6ff', py = y + Math.sin(t * 1.3 + x) * 2;
    dial(ctx, x, y, 44, t, col, k); glow(ctx, x, y - 34, hov ? 78 : 62, col, (0.34 + 0.1 * Math.sin(t * 2.2)) * k);
    G.drawCreature(ctx, a.sp, x, py, 74, { flip: me().x > x, t: t + x, alpha: k, lum: a.lum });
    for (let i = 0; i < (a.lum ? 6 : 3); i++) { const q = (t * 0.35 + i / 3 + x * 0.01) % 1; G.terrain.star(ctx, x + Math.sin(i * 2.4 + x) * 34, y - 4 - q * 70, 5 * Math.sin(q * Math.PI), col, 0.9 * k); }
  }
  const TONES = ['#ff9f8f', '#ffd98a', '#8fe8c8', '#a9b8ff'];
  function drawBell(ctx, x, y, i, lit, t, hov) { // a listening lamp: driftwood tripod with a glass drop
    const c = TONES[i], sw = Math.sin(t * 1.4 + i) * 0.04 + (lit ? Math.sin(t * 24) * 0.05 : 0);
    shade(ctx, x, y, 20); ctx.save(); ctx.translate(x, y); ctx.strokeStyle = INK; ctx.lineCap = 'round';
    for (const [w, s] of [[6, INK], [3, '#b98b62']]) { ctx.lineWidth = w; ctx.strokeStyle = s; for (const d of [-17, 17, 2]) { ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d * 0.1, -66); ctx.stroke(); } }
    ctx.translate(0, -60); ctx.rotate(sw);
    if (lit || hov) glow(ctx, 0, 26, lit ? 70 : 40, c, lit ? 0.9 : 0.4);
    const g = ctx.createLinearGradient(-10, 0, 12, 40); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, c); g.addColorStop(1, lit ? '#ffffff' : '#3b3f78');
    ctx.beginPath(); ctx.moveTo(0, 4); ctx.bezierCurveTo(18, 20, 14, 40, 0, 40); ctx.bezierCurveTo(-14, 40, -18, 20, 0, 4); ctx.fillStyle = g; ctx.globalAlpha = 0.95; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = INK; ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('一二三四'[i], 0, 31);
    ctx.restore();
  }
  function drawRod(ctx, x, y, st, frac, t) { // st: 0 asleep, 1 next target, 2 charged
    shade(ctx, x, y, 17); const c = st === 2 ? '#fff3a0' : st === 1 ? '#8fe0ff' : '#7f86b8';
    shape(ctx, [[x - 15, y], [x - 9, y - 12], [x + 9, y - 12], [x + 15, y]], '#5a5f94'); shape(ctx, [[x - 4, y - 12], [x - 2, y - 62], [x + 2, y - 62], [x + 4, y - 12]], '#c08a4c');
    for (let i = 0; i < 3; i++) oval(ctx, x, y - 24 - i * 11, 10 - i * 2, 3.4, '#d9c08a', 1.6);
    if (st) glow(ctx, x, y - 68, 40 + Math.sin(t * 9) * 5, c, 0.8); oval(ctx, x, y - 68, 7, 7, c);
    if (st === 1 && frac != null) { ctx.save(); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,14,40,.7)'; ctx.beginPath(); ctx.arc(x, y - 68, 16, 0, TAU); ctx.stroke(); ctx.lineWidth = 3.4; ctx.strokeStyle = frac < 0.3 ? '#ff8a6a' : c; ctx.beginPath(); ctx.arc(x, y - 68, 16, -Math.PI / 2, -Math.PI / 2 + TAU * frac); ctx.stroke(); ctx.restore(); }
  }
  function drawStele(ctx, x, y, read, t, hov) {
    shade(ctx, x, y, 24); const g = ctx.createLinearGradient(x - 20, 0, x + 20, 0); g.addColorStop(0, '#e2b58c'); g.addColorStop(1, '#7a4c40');
    shape(ctx, [[x - 21, y], [x - 18, y - 52], [x - 7, y - 66], [x + 13, y - 60], [x + 20, y - 40], [x + 19, y]], g, 2.4);
    const c = read ? '#ffe7a6' : '#9fdcff'; if (!read || hov) glow(ctx, x, y - 34, 44, c, 0.45 + 0.15 * Math.sin(t * 3));
    ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 2; for (let i = 0; i < 7; i++) { const a = Math.PI * (0.12 + i * 0.127) + Math.PI; ctx.globalAlpha = read ? 1 : 0.55 + 0.45 * Math.sin(t * 2 - i); ctx.beginPath(); ctx.arc(x + Math.cos(a) * 12, y - 32 + Math.sin(a) * 13, 2.4, 0, TAU); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(x - 10, y - 20); ctx.lineTo(x + 10, y - 21); ctx.moveTo(x - 10, y - 12); ctx.lineTo(x + 5, y - 13); ctx.stroke(); ctx.restore();
  }
  function drawEighth(ctx, x, y, t, k, calm) { // the unborn star in its cradle of seven rings; k = warmth 0..1
    shade(ctx, x, y, 34); dial(ctx, x, y, 50, t, calm ? '#ffe7a6' : '#c9b4ff');
    const by = y - 58 + Math.sin(t * 1.1) * 4, r = 17 + 2 * Math.sin(t * 2);
    glow(ctx, x, by, 60 + 50 * k, calm ? '#ffe2a0' : '#b9a8ff', 0.35 + 0.45 * k);
    ORDER.forEach((id, i) => { // one mote of light per guardian that has lent its share
      if (!calm && (C().p[id] || {}).s < 4) return;
      const a = t * 0.6 + (i / 7) * TAU; G.terrain.star(ctx, x + Math.cos(a) * 40, by + Math.sin(a) * 15, 7, G.ELS[G.PLANETS[id].el].color, 0.95);
    });
    const g = ctx.createRadialGradient(x - 5, by - 6, 1, x, by, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, calm ? '#ffe9a8' : '#8f86d8'); g.addColorStop(1, calm ? '#ff9f6e' : '#2c2760');
    ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + t * 0.15, q = i % 2 ? r * 0.72 : r * 1.18; ctx.lineTo(x + Math.cos(a) * q, by + Math.sin(a) * q); } ctx.closePath(); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  }

  // ---------- 澜海星: the song of the listening lamps ----------
  // in one row, clear of the residents and high enough above the pond that no swimmer comes in front of a lamp;
  // the gap at 515–549 is where js/x_follow.js floats the sign of its companion spot
  const BELLS = [[384, 452], [438, 448], [492, 452], [584, 454]], SONG = [3, 4, 5];
  const song = { mode: 'idle', seq: [], pos: 0, at: 0, lit: -1, litTo: 0, shown: -1 };
  function ring(i) { song.lit = i; song.litTo = G.t + 0.45; snd('note', i); }
  function startSong() {
    const n = SONG[Math.min(2, P('marea').n)]; song.seq = [];
    while (song.seq.length < n) { const i = G.randInt(0, 3); if (i !== song.seq[song.seq.length - 1]) song.seq.push(i); }
    replay();
  }
  function replay() { song.mode = 'play'; song.at = G.t + 0.7; song.shown = -1; song.pos = 0; }
  function tapBell(i) {
    if (P('marea').s !== 1 || song.mode === 'play') return;
    if (song.mode === 'idle') { toast(P('marea').n === 2 ? '最后一段，海是倒着唱的：请从末尾往开头敲。' : '听好灯亮的次序，然后照着敲一遍。', 3600); startSong(); return; }
    const want = P('marea').n === 2 ? song.seq[song.seq.length - 1 - song.pos] : song.seq[song.pos];
    ring(i);
    if (i !== want) { toast('音错了，浪头退了回去。再听一遍。'); replay(); song.at = G.t + 1.6; return; }
    if (++song.pos < song.seq.length) return;
    song.mode = 'idle'; const p = P('marea'); p.n++; snd('sparkle'); commit();
    if (p.n >= 3) { step('marea', 2); toast('四盏灯一齐亮了。海沟里有谁跟着哼了一句——去问问海伯。', 4600); return; }
    toast('歌声引来了醒着的星灵！'); later(() => { if (here() === 'marea_1') battle({ foes: evt('marea', 2), name: '循声而来的浪影' }, () => toast(`第 ${p.n} 段记住了。再敲一次灯，听下一段。`)); }, 900);
  }

  // ---------- 炽岩星: five waves at the repair pod ----------
  const WAVE_N = [2, 2, 3, 2, 3];
  function pyraWave() {
    const p = P('pyra'), n = p.n; if (p.s !== 1 || here() !== 'pyra_2') return;
    battle({ foes: evt('pyra', WAVE_N[n], 0.95), name: `守夜 第 ${n + 1} 波` }, () => {
      p.n++; commit();
      if (p.n >= 5) {
        const left = p.coal; step('pyra', 2);
        const got = give(0, left ? { potion3: left } : { potion2: 1 });
        say([{ s: '护理机 暖炉', t: '第五波……退了。哔。我数了三遍，外面真的没有脚步声了。' }, { s: '护理机 暖炉', t: `剩下的炉心我改成了修复剂：${got}。你去火山口见见烬叔吧，他一晚上没合眼。` }]); return;
      }
      pyraRest();
    }, () => toast(`暖炉把门顶住了。养好伤再来，从第 ${n + 1} 波继续。`, 4600));
  }
  function pyraRest() {
    const p = P('pyra'); if (p.s !== 1) return;
    let m = null; const go = (fn) => () => { m.close(); fn && later(fn, 60); };
    const hurt = G.S.team.filter((x) => x.hp < G.statsOf(x).hp).length;
    m = G.ui.modal({
      title: `守夜 · 第 ${p.n} / 5 波之后`, closable: false,
      body: [G.ui.el('p', { text: `护罩还亮着。下一波会来 ${WAVE_N[p.n]} 只。队伍里有 ${hurt} 只星灵带伤。` }), G.ui.el('p', { class: 'muted', text: `炉心还剩 ${p.coal} 块：烧掉一块可以让暖炉修复全队；省下来的，天亮后都换成全效修复舱。` })],
      buttons: [
        { label: '先撤出去', onClick: go(() => toast('暖炉守着门等你。回来找她就能接着打。')) },
        { label: `烧一块炉心（剩 ${p.coal}）`, disabled: p.coal <= 0, onClick: go(() => { p.coal--; G.healAll(); sfx('heal'); commit(); pyraWave(); }) },
        { label: '直接迎战', primary: true, onClick: go(pyraWave) },
      ],
    });
  }

  // ---------- 霆云星: carry the old lightning from rod to rod before it fades ----------
  const RODS = [[196, 462], [470, 360], [640, 452], [514, 440], [436, 435], [236, 540]]; // clear of the lamps and the keeper of js/x_tales_b.js
  const RUNS = [[0, 1, 4], [5, 4, 1, 2], [2, 3, 1, 4, 5, 0]];
  const relay = { on: false, i: 0, until: 0, span: 1 };
  function pathTime(areaId, a, b) {
    let len = dist(a.x, a.y, b.x, b.y) * 1.3;
    try { const T = G.terrain.get(areaId, areaOf(areaId).walk), q = T.nav.path(a, b); let l = 0, c = a; for (const s of q) { l += dist(c.x, c.y, s.x, s.y); c = s; } if (q.length) len = l; } catch (e) { /* straight line estimate */ }
    return len / SPEED;
  }
  function tapRod(k) {
    const p = P('volta'); if (p.s !== 1) return;
    const run = RUNS[Math.min(2, p.n)];
    if (!relay.on) {
      if (k !== run[0]) { toast('这根桩是冷的。旧闪电停在亮着的那一根上。'); return; }
      relay.on = true; relay.i = 1; toast('电光上手了！趁它没散，跑向亮起来的引雷桩！');
    } else if (k !== run[relay.i]) { toast('不是这一根，去蓝光亮着的那根！'); return; } else relay.i++;
    snd('zap'); if (G.fx.burst) G.fx.burst(RODS[k][0], RODS[k][1] - 66, '#fff3a0', 14);
    if (relay.i >= run.length) {
      relay.on = false; p.n++; commit();
      if (p.n >= 3) { battle({ foes: evt('volta', 2), name: '追着闪电来的影子' }, () => { step('volta', 2); toast('旧闪电落了地，天上安静了。去塔顶告诉雷伯。', 4600); }, () => { p.n = 2; commit(); toast(`影子跟着闪电散了。歇好了，回「${nm('volta_1')}」把最后一道闪电再送一次。`, 5200); }); return; }
      toast(`送到了！还有 ${3 - p.n} 道闪电没落地。`); return;
    }
    const q = RODS[run[relay.i]]; relay.span = pathTime('volta_1', me(), { x: q[0] - 46, y: q[1] }) * 1.25 + 2; relay.until = G.t + relay.span;
  }

  // ---------- 嶙峋星: put the seven lights back in the order they went out ----------
  const STELES = [
    { a: 'terron_1', at: [638, 435], t: '「岩最先合眼。星最后。」' },
    { a: 'terron_2', at: [200, 480], t: '「潮熄灯的时候，前面暗了三盏，后面还亮着三盏。」' },
    { a: 'terron_2', at: [700, 500], t: '「苔与风并肩，苔先，风后。焰与雷并肩，焰先，雷后。」', guard: 1 },
    { a: 'terron_3', at: [140, 385], t: '「风回过头，看见潮还亮着。」' },
  ];
  const ANSWER = ['rock', 'moss', 'gale', 'tide', 'flame', 'bolt', 'star'];
  function readStele(i) {
    const p = P('terron'), q = STELES[i]; p.read = p.read || {};
    const show = () => { const fresh = !p.read[i]; p.read[i] = 1; p.n = Object.keys(p.read).length; snd('open'); say([q.t], '石刻', () => { if (!fresh || p.s !== 1) return; if (p.n >= 4) { step('terron', 2); toast('四块石刻读齐了，去裂层遗迹找石伯。', 4200); } else { commit(); toast(`石刻 ${p.n} / 4`); } }); };
    if (q.guard && !p.read[i]) { say(['石刻前的影子动了一下。它把这块石头当成了自己的窝。'], '旁白', () => battle({ foes: evt('terron', 2), name: '守着石刻的影子' }, show)); return; }
    show();
  }
  function orderPuzzle() {
    const p = P('terron'); if (p.s !== 2) return;
    let pick = [], m = null; const E = G.ui.el, slots = E('div', { class: 'row', style: 'gap:6px;justify-content:center;margin:10px 0' }), chips = E('div', { class: 'row', style: 'gap:8px;justify-content:center;flex-wrap:wrap' });
    const cell = (el, i) => E('div', { style: `width:52px;height:52px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:20px;border:2px solid ${el ? G.ELS[el].color : 'rgba(255,255,255,.25)'};color:${el ? G.ELS[el].color : 'rgba(255,255,255,.35)'}`, text: el ? G.ELS[el].name : String(i + 1) });
    const draw = () => {
      slots.innerHTML = ''; chips.innerHTML = ''; ANSWER.forEach((_, i) => slots.appendChild(cell(pick[i], i)));
      ['moss', 'tide', 'flame', 'bolt', 'rock', 'gale', 'star'].forEach((e) => { const b = E('button', { class: 'btn', text: G.ELS[e].name, onclick: () => { pick.push(e); snd('note', pick.length % 5); draw(); } }); b.disabled = pick.includes(e); chips.appendChild(b); });
    };
    draw();
    m = G.ui.modal({
      title: '熄灯的次序',
      body: [E('div', { class: 'muted', style: 'line-height:1.7' }, STELES.map((s) => E('div', { text: s.t }))), slots, chips],
      buttons: [{ label: '重新排', onClick: () => { pick = []; draw(); } }, {
        label: '放上石台', primary: true, onClick: () => {
          if (pick.length < 7) { toast('石台上还有空位。'); return; }
          if (pick.some((e, i) => e !== ANSWER[i])) { toast('石台纹丝不动。次序不对。'); snd('knock'); pick = []; draw(); return; }
          m.close(); snd('rumble');
          say([{ s: '拾遗老人 石伯', t: '动了……石台几千年没响过了。' }, { s: '拾遗老人 石伯', t: '你看这次序，一盏接一盏，不慌不忙。灯要是被人抢走的，哪会排队？' }, { s: '拾遗老人 石伯', t: '倒像是有人挨家挨户敲过门。去问巨像吧，它就站在你背后听着呢。' }], '', () => step('terron', 3));
        },
      }],
    });
  }

  // ---------- 穹风星: the letter moth ----------
  const PERCH = {
    aeris_1: [[135, 355], [240, 455], [375, 435], [435, 505], [540, 550], [300, 535]],
    aeris_2: [[75, 550], [195, 515], [240, 425], [495, 515], [370, 460], [720, 355], [860, 550]],
    aeris_3: [[195, 545], [330, 515], [510, 505], [150, 385], [880, 550], [405, 465]],
  };
  const moth = { area: '', i: 0, mode: 'sit', x: 0, y: 0, from: null, at: 0, until: 0, span: 1 };
  const mothArea = () => { const p = P('aeris'); return p.s === 1 ? 'aeris_' + (Math.min(2, p.n) + 1) : ''; };
  function mothTick() {
    const a = here(); if (a !== mothArea() || !a) { moth.area = ''; return; }
    const L = PERCH[a], u = me();
    if (moth.area !== a) { let b = 0; L.forEach((q, i) => { if (dist(q[0], q[1], u.x, u.y) > dist(L[b][0], L[b][1], u.x, u.y)) b = i; }); Object.assign(moth, { area: a, i: b, mode: 'sit', x: L[b][0], y: L[b][1] }); }
    if (moth.mode === 'sit' && dist(moth.x, moth.y, u.x, u.y) < 110) {
      const c = L.map((q, i) => ({ i, d: dist(q[0], q[1], u.x, u.y) })).filter((o) => o.i !== moth.i && o.d > 125).sort((p, q) => p.d - q.d).slice(0, 3), to = G.pick(c);
      Object.assign(moth, { from: [moth.x, moth.y], i: to.i, mode: 'fly', at: G.t }); snd('wind');
    } else if (moth.mode === 'fly') {
      const k = Math.min(1, (G.t - moth.at) / 0.8), q = L[moth.i]; moth.x = moth.from[0] + (q[0] - moth.from[0]) * k; moth.y = moth.from[1] + (q[1] - moth.from[1]) * k;
      if (k >= 1) { moth.mode = 'rest'; moth.span = pathTime(a, u, { x: q[0], y: q[1] }) * 1.15 + 1.2; moth.until = G.t + moth.span; }
    } else if (moth.mode === 'rest') { if (dist(moth.x, moth.y, u.x, u.y) < 60) catchMoth(); else if (G.t > moth.until) moth.mode = 'sit'; }
  }
  function catchMoth() {
    const p = P('aeris'); if (p.s !== 1 || moth.mode !== 'rest' || blocking()) return;
    moth.mode = 'gone'; moth.area = ''; p.n++; snd('sparkle'); if (G.fx.burst) G.fx.burst(moth.x, moth.y - 40, '#e8fffa', 18);
    if (p.n < 3) { commit(); toast(`抢到一角信纸（${p.n} / 3）！信蛾往「${areaOf('aeris_' + (p.n + 1)).name}」飞走了。`, 4200); return; }
    p.n = 2; toast('信蛾护着最后一角信纸，不肯松开！');
    battle({ foes: evt('aeris', 2), name: '护信的风影' }, () => { p.n = 3; step('aeris', 2); toast('三角信纸拼齐了，拿给观云老者天泽看看。', 4200); }, () => { commit(); toast(`信蛾还护着最后一角信纸。歇好了，去「${nm('aeris_3')}」再追它一次。`, 5200); });
  }
  function drawMoth(ctx, x, y, t) {
    const f = Math.abs(Math.sin(t * (moth.mode === 'fly' ? 22 : 5))), rest = moth.mode === 'rest', by = y - 44 + Math.sin(t * 3) * 4;
    shade(ctx, x, y, 13); if (rest) glow(ctx, x, by, 54, '#fff2b0', 0.7);
    ctx.save(); ctx.translate(x, by);
    for (const d of [-1, 1]) { ctx.save(); ctx.scale(d * (0.45 + 0.55 * f), 1); shape(ctx, [[2, -3], [23, -20], [29, -7], [20, 3], [24, 14], [12, 17], [2, 5]], '#d9f4ee', 1.8); ctx.strokeStyle = '#6fb9b0'; ctx.lineWidth = 1.3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(6, -4 + i * 5); ctx.lineTo(21, -10 + i * 8); ctx.stroke(); } ctx.restore(); }
    oval(ctx, 0, 2, 4.5, 12, '#f0dfb8', 1.8); shape(ctx, [[-9, 14], [9, 14], [9, 26], [-9, 26]], '#fff8e2', 1.6); ctx.beginPath(); ctx.moveTo(-9, 14); ctx.lineTo(0, 21); ctx.lineTo(9, 14); ctx.lineWidth = 1.4; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
    if (rest) { ctx.save(); ctx.strokeStyle = '#fff2b0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, by, 36, -Math.PI / 2, -Math.PI / 2 + TAU * G.clamp((moth.until - t) / moth.span, 0, 1)); ctx.stroke(); ctx.restore(); }
  }

  // ---------- 星渊: yesterday's pilot in the mirror pool ----------
  function mirrorTalk() {
    if (P('nebula').s !== 1) return;
    const S = G.S, lead = S.team[0], others = ['moss_1a', 'bolt_1a', 'gale_2a', 'star_2a', 'rock_1a'].filter((s) => s !== lead.sp);
    const Q = [
      { q: '我想不起来了。现在走在你最前面的伙伴，是谁？', ok: G.monName(lead), no: [spName(others[0]), spName(others[1])] },
      { q: '第一个认可我们的守护者，是谁？', ok: '千年苔王', no: ['深海歌者', '熔炉君主'] },
      { q: '那……我叫什么名字？', ok: S.name, no: ['萤火号', '没有名字'] },
    ];
    let right = 0;
    const ask = (i) => {
      if (i >= Q.length) {
        say([right === 3 ? '全都记得啊。那我就不用拿出全部的力气了。' : right ? `你答对了 ${right} 个。剩下的，让星灵来替我们记。` : '你都忘了吗？那就用这一仗想起来。', '来吧，今天的你。让我看看，走到明天的人是什么样子。'], '昨天的' + S.name, () => battle({ foes: mirrorFoes(right), name: '昨天的' + S.name }, () => {
          say([{ s: '昨天的' + S.name, t: '……原来是这样打的。我记下了。' }, { s: '昨天的' + S.name, t: '替我去见它一面吧。昨天的我不知道它在那里。' }], '', () => { step('nebula', 2); toast('倒影散了。去诞生之环找守环长老无垠。', 4200); });
        }, () => toast('倒影蹲在池边等你。它有的是昨天。', 4200)));
        return;
      }
      const o = Q[i], list = [o.ok].concat(o.no).sort(() => Math.random() - 0.5); let m = null;
      m = G.ui.modal({ title: '昨天的' + S.name, closable: false, body: [G.ui.el('p', { text: o.q }), G.ui.el('p', { class: 'muted', text: '每答对一题，倒影就少派出一只星灵。' })], buttons: list.map((a) => ({ label: a, onClick: () => { if (a === o.ok) { right++; snd('sparkle'); } else snd('knock'); m.close(); later(() => ask(i + 1), 60); } })) });
    };
    say(['池子里的人先抬起了头。', { s: '昨天的' + S.name, t: '你来啦。我在这儿站了一天，正好是昨天那一天。' }, { s: '昨天的' + S.name, t: '我问你三件事。你答得上来，我就相信你真是从我这里走过去的。' }], '旁白', () => ask(0));
  }

  // ---------- residents: who gives, who takes the report ----------
  const RES = {
    verda: { give: 2, take: 5, title: '一夜四十年',
      g: ['你可算回来了。看见我的降落坪没有？昨晚还是平的，今早苔藓就没过脚脖子。', '木昙去数了古树的年轮：一夜长了四十圈。这些年它欠下的春天，一口气全补上了。', '星灵也一样，吃光吃撑了，整夜睡不着，见谁冲谁。', '三片林子里一共六处。把它们打累了哄睡，别伤着。古树深处那一处是一整群，当心。'],
      w: ['脚下带转盘似的光圈的，就是睡不着的那些。每片林子两处，古树深处那边有一处是一群。'],
      r: ['都睡下了？好，好。我这把老骨头也能合眼了。', '孩子，你带回来的光没有错。只是跟在它后面，还来了一些旧的光——多年前就上路，今天才走到。', '苔王也醒着。它说有句话压了很久，要先看看你站得稳不稳。', '它这回不会让着你，还叫上了两个老朋友。备好了就去吧。'] },
    marea: { give: 1, take: 5, title: '倒着唱的海',
      g: ['嘘，你听。海在唱歌，可是从最后一句往第一句唱。', '昨晚我在栈桥上立了四盏听潮灯，灯会跟着调子亮。我手慢，记不下来。', '你去敲一敲灯：看它怎么亮，你就怎么敲。三段都对上，海就知道有人在听了。', '唱到最后一段，记得倒过来。'],
      w: ['四盏听潮灯就在栈桥这边。敲一下开始，看清楚次序再动手。最后一段要倒着敲。'],
      r: ['我在灯塔上听见了，三段都对。', '那调子我年轻时听过。歌者从不对船唱它，只在没有船的夜里，对着天上很远的一个地方唱。', '它在海沟口等你。它说，唱给谁听的，赢了它才告诉你。'] },
    pyra: { give: 1, take: 5, title: '炉边守夜',
      g: ['来得正好，搭把手！', '地底下的火一夜之间全回来了。河谷里的星灵热得发昏，看见哪儿有凉气就往哪儿挤。', '暖炉的修复舱是整个河谷唯一凉快的地方。她一个人顶着门，已经顶了大半天。', '去熔岩河谷找她。今晚估计还有五波。'],
      w: ['暖炉在熔岩河谷，她不肯自己撤。去帮帮她吧。'],
      r: ['五波都守住了？我在山口数着火把，数到天亮。', '君主今早把半座炉子的火吐了出来，烫得我胡子都卷了。它说这一半火，早年借出去过，前几天才被人还回来。', '还它的人是你吧？它想见你。这回它不站在考官的位子上。'] },
    volta: { give: 1, take: 5, title: '最后一道旧闪电',
      g: ['别抬头！……好了，过去了。', '有三道闪电在港口上空转了好几天，落不下来。雷达说它们是很多年前的闪电，那时候这儿还没有港口。', '我在地上立了引雷桩。你从亮着的那根接住电光，跑到下一根，一根一根传下去，它就能落地。', '电光在手里留不住，别磨蹭。'],
      w: ['从金光亮着的那根桩开始，蓝光亮起来就往那儿跑。散了也不要紧，重新接就是。'],
      r: ['三道都落了。塔顶这么多年，头一回听得见风声。', '你知道那是什么闪电吗？是领主跑过的脚印。它有一夜从天这头跑到那头，来回七趟，怀里揣着东西。', '揣着什么，它不肯跟我说。它说要跟跑得一样快的人说。'] },
    terron: { give: 1, take: 5, title: '熄灯的次序',
      g: ['我们挖出了怪事。遗迹里的石刻自己亮了，亮的是同一天的事。', '那天，七颗星的灯一盏一盏灭了。大家一直以为是出了灾祸，可石刻上写的是次序。', '一共四块：赭石营一块，回声峡谷两块，裂层遗迹一块。都读一遍，去遗迹里找石伯。', '峡谷南边那块被星灵占了窝，去的时候小心。'],
      w: ['石刻一共四块：这里一块，回声峡谷两块，裂层遗迹一块。发蓝光的就是没读过的。'],
      r: ['四块都读过了？来，这儿有座石台，七个槽，刚好七盏灯。', '按它们熄灯的先后放上去。石头记性好，错一个它都不认。'] },
    aeris: { give: 1, take: 5, title: '没送到的信',
      g: ['码头今天收到一封信。准确地说，是差一点收到。', '送信的是只信蛾，信封上的邮戳比这座码头还老。天顶那股长风停了那么多年，它现在才飞到，见人就躲。', '它飞一程要歇口气，歇的时候身上会亮。等它一落脚，马上追上去，别给它缓过来的工夫。', '它会一路往高处飞：码头、长廊、山顶。信纸一处能抢到一角。'],
      w: ['它一惊就飞，落脚时发亮，那就是喘气的时候。趁那一下追到它身边。'],
      r: ['让我看看……风的字迹。我年轻时替它念过信，还认得。', '「请再等一等。它快醒了。七盏灯都借给了它，等它醒来，我们会一盏一盏拿回去。不要来找，不要害怕。」', '收信人那一栏写的是：「萤火号」。', '……孩子，这封信晚到了这么多年。你去见见写信的那位吧。'] },
    nebula: { give: 1, take: 5, title: '昨天的你',
      g: ['巡航员，你又到渡口来了。昨天你也来过——我是说，昨天的你，现在还在这里。', '星云回廊的镜面星池不照今天的人了。有个影子坐在池边，长着你的脸。', '它挡住了去诞生之环的路。它没有恶意，只是不知道自己已经是昨天了。'],
      w: ['它在星云回廊的镜面星池边。去和它说说话。'],
      r: ['你见过自己了。难得，多数人见了要逃的。', '门上那盏灯，我不补了。布每天早上都在地上，叠得整整齐齐。', { s: '旁白', t: '你顺着灯罩背面漏出来的光看过去，那边什么都没有。' }, '有时候会有。', '最后一件事。主宰身后一直有样东西，它不许任何人看。这几天它用身子挡着，挡得越来越吃力。', '它在等你。它说，这一次不考你，它自己要一个答案。'] },
  };
  const npcId = (pid, n) => pid + '_n' + n;
  function residentLines(pid, id) {
    if (!isOpen(pid)) return null;
    const r = RES[pid], s = P(pid).s;
    if (id === npcId(pid, r.give)) return s === 0 ? r.g : s === 1 ? r.w : null;
    if (id === npcId(pid, r.take) && s === 2) return r.r;
    if (pid === 'pyra' && id === 'pyra_n3' && s === 1) return P('pyra').n ? ['哔。门还在，我也还在。', '先进舱，修复好了我们接着守。'] : ['哔……巡航员！别开门，热气会跑进来。', '我的护罩能挡住门，挡不住它们撞。你在外面，我在里面，好吗？', '先进舱修复。准备好了就告诉我，会来五波。我还有三块炉心，省着用。'];
    return null;
  }
  ORDER.forEach((pid) => G.PLANETS[pid].areas.forEach((a) => a.npcs.forEach((n) => {
    const d = Object.getOwnPropertyDescriptor(n, 'dialog'); let base = d && 'value' in d ? d.value : null; const old = d && d.get;
    Object.defineProperty(n, 'dialog', { configurable: true, enumerable: true, get: () => residentLines(pid, n.id) || (old ? old.call(n) : base), set: (v) => { base = v; } });
  })));
  G.on('talk', (d) => {
    const id = d.npc && d.npc.id ? d.npc.id : d.npc; if (!active() || typeof id !== 'string') return;
    for (const pid of ORDER) {
      if (id.indexOf(pid + '_n') !== 0 || !isOpen(pid)) continue;
      const r = RES[pid], p = P(pid);
      if (p.s === 0 && id === npcId(pid, r.give)) { if (pid === 'pyra') p.coal = 3; step(pid, 1); sfx('open'); toast('第二章：' + r.title); return; }
      if (pid === 'pyra' && p.s === 1 && id === 'pyra_n3') { later(pyraRest0, 60); return; }
      if (p.s === 2 && id === npcId(pid, r.take)) { if (pid === 'terron') { later(orderPuzzle, 60); return; } step(pid, 3); return; }
    }
  });
  const pyraRest0 = () => { if (P('pyra').n) pyraRest(); else G.ui.confirm('守夜开始后会连着来五波，每一波之间可以休整。现在开始吗？', pyraWave); };

  // ---------- guardian rematches ----------
  const RE = {
    verda: { i: ['你把光带回来了。林子谢你，我也谢你。', '可有一句话，我不能说给站不稳的人听。', '上回我收着力气。这回不收。'], w: ['……好。你站住了。', '那年的天不是自己黑的。是我把灯拧小的。', '疼吗？不疼。只是整片林子都怕，我又没法跟它们解释。', '别家拧没拧？不知道。我只管自己这一片。'] },
    marea: { i: ['（歌声停了。它第一次没有用唱的。）', '你学会了那首歌。那么，听听它完整的样子。'], w: ['那是一首摇篮曲。', '唱给一个还没有出生的孩子听。它很冷，我唱了很多年，它才翻了一次身。', '哄睡归我。它为什么冷，要拿什么去换，没有人告诉过我。'] },
    pyra: { i: ['你把那一半火还给我了。你以为我会高兴。', '来，打一场。打完我才知道该不该生你的气。'], w: ['哈……气消了。', '当年我分了半炉火出去。给谁，我没问。它冷得话都说不出来，问不出口。', '你要是见到它，替我摸摸看，还冰不冰手。'] },
    volta: { i: ['你接住了我的脚印。', '上次我只用了一半的速度。现在，跟上。'], w: ['……你跟上了。', '七个里头我跑得最快，所以由我去送。七份光，一夜，来回七趟。', '头一趟跑得太急，丢了一缕在路上，回头没找着。', '最后一趟，它抓住了我的角，不肯松手。它那时候，只有你的手掌那么大。'] },
    terron: { i: ['次序，你摆对了。', '石头只记事，不评理。评理的事，用力气来问。'], w: ['我先熄灯。理由很简单：我最重，最不怕黑。', '那是四十年前的事。不对，四十年零三天。', '从我门前经过的，我都刻了。门外的事，我一步也没有走过去看。', '石头的背面还刻着那夜第一道光的样子。你抄一份回去，给会看的人看。'] },
    aeris: { i: ['先报名字。……好。你读了我的信。', '风停了，信掉在半路。我每天都以为，明天就会有回音。', '陪我飞一场吧，把那些年补上。'], w: ['风又起来了。', { s: '旁白', t: '你问它：那封信，是写给我的吗？' }, '不是呀。是写给这艘船的。那时候，我还不知道你叫什么呢。', '船没收到信，所以来找光。这不是谁的错。可我该问一声的：信到了没有？'] },
    nebula: { i: ['你赢我的那一天，我把最后一盏灯还给了七颗星。', '我身后的它，过了几天就凉了下去。我没有怪你。没有人告诉过你。', '光怎么借、借给谁，只有我从头到尾都知道。它要冷多久，我也知道。我没有跟它们说。', '现在你知道了。那么回答我：你准备怎么办？'], w: ['……这就是你的回答。很重，也很暖。', '七位守护者都认你了。它们愿意再借一次，这回不熄灯，每人只借一点点。', '缺一个提灯的人。', '（它挪开了一步。诞生之环的正中，有一粒暗淡的星。）'] },
  };
  function rematch(pid) {
    const b = guardOf(pid), first = P(pid).s === 3;
    const go = () => battle({ kind: 'boss', bossHp: REMATCH_HP, foes: rematchFoes(pid), name: b.name }, () => {
      if (!first) { toast('切磋获胜！获得 ' + give(1800)); G.save(); return; }
      const i = ORDER.indexOf(pid), txt = give(3000 + i * 500, { potion3: 2, capsule3: 2 });
      say(RE[pid].w, b.name, () => {
        step(pid, 4); toast('获得 ' + txt, 3600);
        if (pid === 'nebula') later(() => say(['七粒微光从你的队伍里浮起来，绕着那颗暗星慢慢转。', '它很小，很冷，正在做一个很长的梦。', '你把耳朵贴过去。一下，很久，又一下。', { s: '测量员 季临（通讯）', t: '外环我问完了。腐沼说，重的东西分着咽。锈环说，只照走廊，别照屋子。砺锋出人，一段路换一个。' }, { s: '测量员 季临（通讯）', t: '幽幕提醒别给太亮，会伤着它。鸣砂说，光到了就应一声，它们听得见。' }, { s: '守眠人 白蔺（通讯）', t: '凛霜这里刚刚够用。这次，分不出来。' }, { s: '测量员 季临（通讯）', t: '记下了，凛霜不出。你们怎么算“刚刚够用”，教教我，别家也按这条线留。' }, { s: '漏勺号 温吞（通讯）', t: '打断一下。你们借了四十年的光，连张收据都没写？' }, { s: '测量员 季临（通讯）', t: '这次写了。每家一份，写着什么时候停。' }], '旁白'), 500);
        else if (waveDone(waveOf(pid))) later(() => say([`${G.S.name}，三位守护者都说了话。先回船上，我们把线索拼一拼。`], CAP + '（通讯）'), 900);
      });
    }, () => toast(`${b.name}收了力。没有时限，养好伤再来。`, 4200));
    if (first) say(RE[pid].i, b.name, () => G.ui.confirm(`${b.name}会带着同伴全力应战（共 ${TEAMS[pid].length + 1} 只，推荐等级 ${rematchLv(pid)} 上下）。现在开始吗？`, go));
    else G.ui.confirm(`和${b.name}再比一场？它会拿出全力。`, go);
  }

  // ---------- the final event ----------
  function finalTalk() {
    const c = C(); if (P('nebula').s < 4 || done()) return;
    if (c.won) { G.go('c2_ending'); return; }
    if (c.phase) { say(['它还在做梦。你走开的时候，梦停在原来的地方等你。'], '旁白', () => aidPick(c.phase)); return; }
    say([
      '你伸手靠近它。指尖先是冰的，然后，它抓住了你。', { s: '？？？', t: '……又是黑的吗？' }, { s: G.S.name, t: '不是。这次有人提着灯。' }, '它的心跳很慢。一下，很久，又一下。',
      { s: '星渊主宰', t: '它要醒了，可它不会醒。它攒了那么多年的光，每一缕里都是别人的一天。它在梦里分不清哪一天是自己的。' }, { s: '星渊主宰', t: '走进去，把它领出来。梦有三层。每往里走一层，可以请一位守护者帮你一把，每位只能出手一次。' },
    ], '旁白', () => G.ui.confirm('梦有三层，会连续战斗。倒下也没关系，梦会停在你走到的那一层。现在进去吗？', () => { c.aid = {}; fightDream(0, ''); }));
  }
  const DREAM = [
    ['第一层是七色的。各种各样的星灵从你身边跑过，都是它从远处看见的日子。'],
    ['第二层很高。三位守护者站在那里，比真正的它们更大——这是它小时候抬头看见的样子。'],
    ['最里面一层什么也没有。只有一只小小的星斑幼虫，蜷成一团。它听见脚步声，害怕地亮了起来。', { s: '没有名字的灯', t: '不要拿走！……这个，是我自己的！' }],
  ];
  function fightDream(ph, aid) {
    say(DREAM[ph], '旁白', () => battle(finalFoes(ph, aid), () => {
      const c = C(); c.phase = ph + 1;
      if (ph < 2) { commit(); aidPick(ph + 1); return; }
      c.won = 1; commit();
      say([{ s: '没有名字的灯', t: '……你没有拿走。' }, { s: G.S.name, t: '那是你自己的光。我只是来告诉你，天亮了。' }], '', () => G.go('c2_ending'));
    }, () => toast('你从梦里跌了出来。它还在那一层等你。', 4600)));
  }
  function aidPick(ph) {
    const c = C(); let m = null;
    if (ORDER.every((p) => c.aid[p])) c.aid = {}; // everyone has helped once: all of them may again
    const list = G.ui.el('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px' }, ORDER.map((pid) => {
      const b = G.ui.el('button', { class: 'card', style: `text-align:left;padding:9px 12px;cursor:pointer;border-left:4px solid ${G.PLANETS[pid].color};${c.aid[pid] ? 'opacity:.4' : ''}`, onclick: () => { c.aid[pid] = 1; applyAid(pid); sfx('buff'); commit(); m.close(); later(() => fightDream(ph, pid), 60); } }, [G.ui.el('div', { class: 'title', text: AID[pid][0] }), G.ui.el('div', { class: 'muted', text: c.aid[pid] ? '已经出过手了' : AID[pid][1] })]);
      b.disabled = !!c.aid[pid]; return b;
    }));
    m = G.ui.modal({ title: `梦的第 ${ph + 1} 层 · 请哪位守护者帮忙？`, wide: true, body: list, buttons: [{ label: '先出去休整', onClick: () => { m.close(); toast('梦停在这一层，随时可以回来。'); } }] });
  }

  // ---------- what stands in the areas ----------
  G.worldExt = G.worldExt || [];
  G.worldExt.push((pid, aid) => {
    if (!active() || !ORDER.includes(pid)) return [];
    const out = [], c = C(), open = isOpen(pid), p = P(pid), r = RES[pid], area = areaOf(aid);
    const star = (n, key) => { const q = area.npcs.find((v) => v.id === npcId(pid, n)); if (q) out.push({ id: 'c2_star_' + key, x: q.x - 36, y: q.y, hw: 0.01, h: 72, mark: '★', markColor: '#cdb0ff' }); };
    if (open) { if (p.s === 0) star(r.give, 'g'); if (p.s === 2) star(r.take, 't'); }
    let busy = false; // an area game is running here: the area's own awakened creature steps aside
    if (open && p.s === 1) {
      if (aid === 'verda_1' || aid === 'verda_2' || aid === 'verda_3') {
        const k = aid + '+', a = !(p.hunt || {})[k] && awakeAt(k, pid);
        if (a) out.push(beast(k, a, HUNT[aid], aid, pid, aid === 'verda_3' ? '失眠的一群' : null));
      }
      if (aid === 'marea_1') {
        BELLS.forEach((q, i) => out.push({ id: 'c2_bell' + i, x: q[0], y: q[1], hw: 22, h: 72, mark: song.mode === 'idle' ? '♪' : null, markColor: '#8fe8c8', draw: (ctx, t, hov) => drawBell(ctx, q[0], q[1], i, song.lit === i && t < song.litTo, t, hov), onClick: () => tapBell(i) })); busy = true;
      }
      if (aid === 'pyra_2') { star(3, 'pod'); out.push({ id: 'c2_dome', x: 222, y: 391.5, hw: 0.01, h: 72, draw: (ctx, t) => { ctx.save(); ctx.globalAlpha = 0.5 + 0.12 * Math.sin(t * 3); ctx.strokeStyle = '#a8ecff'; ctx.lineWidth = 2.5; ctx.fillStyle = 'rgba(140,220,255,.16)'; ctx.beginPath(); ctx.ellipse(222, 388, 46, 84, 0, Math.PI, 0); ctx.ellipse(222, 388, 46, 12, 0, 0, Math.PI); ctx.fill(); ctx.stroke(); ctx.restore(); } }); }
      if (aid === 'volta_1') {
        const run = RUNS[Math.min(2, p.n)], next = relay.on ? run[relay.i] : -1; busy = true;
        RODS.forEach((q, k) => { const s = relay.on ? (k === next ? 1 : run.indexOf(k) >= 0 && run.indexOf(k) < relay.i ? 2 : 0) : k === run[0] ? 2 : 0; out.push({ id: 'c2_rod' + k, x: q[0], y: q[1], hw: 20, h: 80, mark: s === 1 || (!relay.on && s === 2) ? '!' : null, markColor: s === 1 ? '#8fe0ff' : '#fff3a0', draw: (ctx, t) => drawRod(ctx, q[0], q[1], s, s === 1 ? G.clamp((relay.until - t) / relay.span, 0, 1) : null, t), onClick: () => tapRod(k) }); });
      }
      if (aid === mothArea() && moth.area === aid) { busy = true; out.push({ id: 'c2_moth', x: moth.x, y: moth.y, hw: 26, h: 78, mark: moth.mode === 'rest' ? '!' : null, label: moth.mode === 'fly' ? null : '信蛾', draw: (ctx, t) => drawMoth(ctx, moth.x, moth.y, t), onClick: catchMoth }); }
      if (aid === 'nebula_2') out.push({ id: 'c2_mirror', x: 335, y: 436, hw: 26, h: 78, label: '昨天的' + G.S.name, mark: '!', markColor: '#cdb0ff', draw: (ctx, t) => { dial(ctx, 335, 436, 38, t, '#cdb0ff'); ctx.save(); ctx.globalAlpha = 0.62 + 0.12 * Math.sin(t * 2); G.drawPlayer(ctx, 335, 436, { dir: me().x > 335 ? 1 : -1, moving: false, t }); ctx.restore(); glow(ctx, 335, 398, 46, '#b9a8ff', 0.35); }, onClick: mirrorTalk }); // east side of the pool; 汀 (js/x_tales_c.js) is at 250
    }
    if (open && p.s >= 1 && pid === 'terron') STELES.forEach((q, i) => { if (q.a === aid) { const rd = !!(p.read || {})[i]; out.push({ id: 'c2_stele' + i, x: q.at[0], y: q.at[1], hw: 24, h: 70, label: '石刻', mark: rd ? null : '?', markColor: '#9fdcff', draw: (ctx, t, hov) => drawStele(ctx, q.at[0], q.at[1], rd, t, hov), onClick: () => readStele(i) }); } });
    if (area.boss && (p.s === 3 || p.s >= 4)) {
      const b = area.boss; // sits one pixel in front of the guardian and takes its clicks
      if (p.s === 3 || done()) out.push({ id: 'c2_boss', x: b.x, y: b.y + 1, hw: 46, h: 92 * ((G.SPECIES[b.sp].look || {}).scale || 1) + 18, mark: p.s === 3 ? '★' : null, markColor: '#ffd23f', draw: (ctx, t) => { if (p.s === 3) dial(ctx, b.x, b.y + 2, 74, t, G.PLANETS[pid].color); }, onClick: () => rematch(pid) });
    }
    if (aid === 'nebula_3' && p.s >= 4) out.push({ id: 'c2_eighth', x: 510, y: 428, hw: 34, h: 88, label: done() ? c.name : c.won ? '第八盏灯' : '暗淡的星', mark: done() ? null : '★', markColor: '#ffd23f', draw: (ctx, t) => drawEighth(ctx, 510, 428, t, done() ? 1 : 0.15 + 0.2 * c.phase, done()),
      onClick: () => (done() ? say([G.pick([`「${c.name}」晃了晃，像是在打招呼。`, '它学会眨眼了。每眨一次，七颗星上就有人抬一次头。', '（它的光照在手背上。不冰了。）'])], c.name) : finalTalk()) });
    if (!busy) { const a = awakeAt(aid, pid), hunted = pid === 'verda' && p.s === 1 && (p.hunt || {})[aid]; if (a && !hunted) out.push(beast(aid, a, SPOT[aid], aid, pid)); }
    return out;
  });
  function beast(key, a, at, aid, pid, label) {
    const pos = at;
    return { id: 'c2_aw_' + key, x: pos[0], y: pos[1], hw: 34, h: 78, label: label || `${a.lum ? '辉光·' : ''}醒光 Lv.${a.lv}`, draw: (ctx, t, hov) => drawAwake(ctx, a, pos[0], pos[1], t, hov), onClick: () => fightAwake(key, aid, pid) };
  }

  // ---------- calls on the ship ----------
  const CALLS = [
    () => [
      { s: CAP, t: `${G.S.name}，先别卸行李。星光回来了，这是好消息。` }, { s: CAP, t: '坏消息是，回来的不止星光。七颗星同时发来了求助。' },
      { s: DOC, t: '我量了三遍。新的星光后面跟着一批旧的光，年纪和萤火号差不多大。像是在哪儿堵了很久，这几天才通。' }, { s: DOC, t: '旧光落在哪里，哪里就会把当年那一天再过一遍。我暂时叫它「迟到的光」。' },
      { s: MEC, t: '就是说……昨天会从天上掉下来？那我昨天弄丢的扳手能掉回来吗？' },
      { s: CAP, t: '先去近的三颗：翠原、澜海、炽岩。找带紫色星标的人问问情况。守护者们也醒着，它们好像有话要说。' }, { s: CAP, t: '这回别急着动手，先听它们说完。干粮在你包里，两份。' },
    ],
    () => [
      { s: DOC, t: '苔王拧小了灯，熔炉君主分出半炉火，歌者在唱摇篮曲。它们三位，谁也不知道另外两位做过什么。' }, { s: DOC, t: '研究室有本旧笔记，断在一句「七处的星光是连着的」。连起来读就通了。当年的星光不是消失了，是借出去了。' },
      { s: SHOP, t: '做买卖的都懂，借出去就有个去处。借给谁了？' }, { s: DOC, t: '不知道。七颗星的正中间有一个点，冷得不正常。以前那里不冷，是这几天才冷下来的。' },
      { s: CAP, t: '这几天……也就是我们把光还回去之后。' }, { s: CAP, t: `${G.S.name}，去霆云、嶙峋、穹风。我要知道那一天到底发生了什么。` },
    ],
    () => [
      { s: CAP, t: '那封信，我念了三遍。收信人是萤火号。' }, { s: CAP, t: '写信那年，开这艘船的还不是我。船没等到信，就自己去找光了。这一回的出航令，是我签的。' },
      { s: DOC, t: '那个冷点我查清了，是一颗还没出生的星。守护者们借光给它取暖。前些天门里亮了三下，它们以为它自己会亮了，才放心把光还给我们。' },
      { s: DOC, t: '可那三下不是它。巨像抄来的第一道光，也是三下，第三下短一点。两张图叠在一起，一模一样。' },
      { s: '雷霆领主（通讯）', t: '最后那一下……是我。头一趟跑得急，我在门口绊了一——' }, { s: '旁白', t: '通讯断了。它大概已经跑起来了。' },
      { s: DOC, t: '那缕光在门缝里卡了四十年，今年才照出来。机库那道缝，也是它绊的。' }, { s: MEC, t: '所以它根本没醒……光还被我们收走了。' },
      { s: CAP, t: '是我们。所以得由我们去。这次不取什么，去送灯。' },
    ],
  ];
  // the second half of the third call: 季临 calls when the pilot first sets foot in 星渊 after it (state c.shore: 1 = still to come, 2 = heard)
  const SHORE = () => [
      { s: '？？？（通讯）', t: '等一下。我是来得及号的测量员，季临。这次，你们数过有多少盏灯了吗？' }, { s: DOC, t: '七盏。' }, { s: '测量员 季临（通讯）', t: '四十年前，他们也是这么说的。' },
      { s: '测量员 季临（通讯）', t: '上游用剩的光，会流到最末一站，叫尾灯站。那夜连剩的也借走了。站里靠存的撑了二十九年，十一年前黑的。我是最后一班船上最小的那个。' },
      { s: '测量员 季临（通讯）', t: '他们没有算错，是少写了一行。外环还有六处，我一家一家去问：留多少，借多少，什么时候停。谁都可以说不。' },
      { s: DOC, t: '灯也不能隔着天照。上回整条光溪拐过去，大半洒在了路上。而且它在动，我们也在动，机器总差四分之一度。' }, { s: '测量员 季临（通讯）', t: '那就装进灯里，找个人提着，边走边看。到了再放。' },
      { s: CAP, t: `${G.S.name}，星渊，诞生之环。多带一件。那边冷。` },
  ];
  const shoreDue = () => { const c = G.S.c2_state; return !!(c && c.shore === 1 && !done()); };
  function callReady() { const c = G.S.c2_state; if (!G.S.flags || !G.S.flags.boss_nebula || done()) return -1; if (!c || !c.open) return 0; if (c.call < 1 && waveDone(0)) return 1; if (c.call < 2 && waveDone(1)) return 2; return -1; }
  function makeCall(i) {
    say(CALLS[i](), CAP, () => {
      const c = C(); if (i === 0) c.open = 1; else c.call = i; if (i === 2) c.shore = 1;
      if (i === 0) G.setFlag('c2_open'); commit(); sfx('win');
      toast(['第二章「迟到的光」开始了', '霆云星、嶙峋星、穹风星 有了新的消息', '前往星渊'][i], 4200);
    });
  }
  let shipAt = 0, bossAt = -99;
  G.on('scene', (d) => { shipAt = G.t; relay.on = false; if (d.name !== 'world') { song.mode = 'idle'; moth.area = ''; } });
  G.on('enterArea', () => { relay.on = false; song.mode = 'idle'; moth.area = ''; });
  G.on('flag', (d) => { if (d.flag === 'boss_nebula') bossAt = G.t; });
  function tick() {
    if (!G.S || !G.S.started) return;
    if (G.sceneName === 'ship') { // the first call waits until the main chain's own ending has been said
      const i = blocking() || G.t - shipAt < 1.2 || G.t - bossAt < 14 ? -1 : callReady();
      if (i >= 0) makeCall(i); return;
    }
    if (!active() || G.sceneName !== 'world') return;
    if (shoreDue() && /^nebula_/.test(here() || '') && !blocking() && G.t - shipAt > 1.2) { say(SHORE(), CAP, () => { C().shore = 2; commit(); }); return; }
    const a = here();
    if (a === 'marea_1' && song.mode === 'play' && G.t >= song.at && !blocking()) {
      const k = Math.floor((G.t - song.at) / 0.7);
      if (k >= song.seq.length) { song.mode = 'input'; song.pos = 0; toast(P('marea').n === 2 ? '轮到你了：倒着敲。' : '轮到你了。', 1800); } else if (k !== song.shown) { song.shown = k; ring(song.seq[k]); }
    }
    if (relay.on && G.t > relay.until) { relay.on = false; snd('zap'); toast('电光散回了云里。回到亮着的那根桩，再来一次。'); }
    if (P('aeris').s === 1 && isOpen('aeris') && !blocking()) mothTick();
  }

  // crew small talk: the ship scene hands over the very array it is about to show
  const CREW = {
    ship_captain: () => {
      if (done()) return [`${G.S.name}……不，现在该叫你「提灯人」了。`, `「${C().name}」今晚也亮着。我把当年那封信裱起来，挂在舰桥上了。`, '想去哪里都行，这回真的是自由航行。'];
      const g = goal(); return g ? ['现在要紧的是：' + g.title.replace('第二章 · ', '') + '。', g.desc] : null;
    },
    ship_doctor: () => (done() ? ['第八颗星的光谱我量了，和谁的都不一样。', '它是它自己。写论文的时候，这句话我改了七遍，最后还是这么写。'] : ['醒光星灵身上带着旧日的光，辉光体出现的机会比平常高得多。', '我想集一份「醒光图录」：二十一片区域，每一片安抚或收容一只。顺路的话帮我留意。']),
    ship_mechanic: () => (done() ? ['舰桥那盏新灯是我挂的！线走得很漂亮吧？', '扳手也找到了。原来一直在我口袋里。'] : ['迟到的光里要是有我小时候，替我告诉他，机库以后归他管。']),
    ship_merchant: () => (done() ? null : ['守护者这次可不留手。修复剂多备几瓶，亏本的买卖我不做，你输了我就亏本。']),
  };
  G.on('talk', (d) => {
    const n = d.npc; if (!active() || !n || !n.id || !CREW[n.id] || !Array.isArray(n.dialog)) return;
    const l = CREW[n.id](); if (l) n.dialog.splice(0, n.dialog.length, ...l);
  });

  // ---------- quest log ----------
  const nm = (id) => areaOf(id).name, who = (pid, n) => G.PLANETS[pid].areas.flatMap((a) => a.npcs).find((x) => x.id === npcId(pid, n)).name;
  const EVENT_DESC = {
    verda: (p) => `在翠原星的三片林子里哄睡失眠的醒光星灵（${p.n} / 6）。它们脚下有倒转的光圈，每片林子两处。`,
    marea: (p) => `在「${nm('marea_1')}」敲响听潮灯，照着亮灯的次序敲对三段（${p.n} / 3）。第三段要倒着敲。`,
    pyra: (p) => `到「${nm('pyra_2')}」找护理机暖炉，守住修复舱（${p.n} / 5 波）。`,
    volta: (p) => `在「${nm('volta_1')}」把旧闪电从一根引雷桩传到下一根，送三道落地（${p.n} / 3）。`,
    terron: (p) => `读完四块发蓝光的石刻（${p.n} / 4）：${nm('terron_1')}一块、${nm('terron_2')}两块、${nm('terron_3')}一块。`,
    aeris: (p) => `去「${nm('aeris_' + (Math.min(2, p.n) + 1))}」追信蛾（信纸 ${p.n} / 3）。它落脚发亮的时候在喘气，趁那时追到它身边。`,
    nebula: () => `在「${nm('nebula_2')}」的镜面星池边，和昨天的自己说说话。`,
  };
  const GOALS = { verda: 6, marea: 3, pyra: 5, volta: 3, terron: 4, aeris: 3, nebula: 1 };
  function chainDesc(pid) {
    const r = RES[pid], p = G.S.c2_state ? P(pid) : { s: 0, n: 0 }, pl = G.PLANETS[pid].name;
    if (p.s === 0) return `${pl}发来求助。到「${nm(pid + '_1')}」找${who(pid, r.give)}问问情况。`;
    if (p.s === 1) return EVENT_DESC[pid](p);
    return `去「${nm(pid + '_3')}」把结果告诉${who(pid, r.take)}。`;
  }
  const quest = (q) => { if (G.quests.add) G.quests.add(Object.assign({ tag: '第二章' }, q)); };
  const st = (pid) => (G.S.c2_state && G.S.c2_state.p && G.S.c2_state.p[pid]) || { s: 0, n: 0 };
  quest({ id: 'c2_open', title: '迟到的光', desc: '星光回来了，可七颗星同时发来求助。回到萤火号，听听舰长怎么说。', goal: 1, req: ['m_boss_nebula'], value: () => (G.S.flags.c2_open ? 1 : 0), reward: { coins: 1500, items: { potion3: 3 } } });
  WAVES.forEach((w, wi) => {
    const gate = wi ? 'c2_call' + wi : 'c2_open';
    if (wi) quest({ id: gate, title: wi === 1 ? '拼起来的线索' : '收信人', desc: '回到萤火号，和船员们把守护者说的话拼一拼。', goal: 1, req: WAVES[wi - 1].map((x) => 'c2_re_' + x), value: () => (G.S.c2_state && G.S.c2_state.call >= wi ? 1 : 0), reward: { coins: 2000, items: { battery: 2, revive: 2 } } });
    w.forEach((pid) => {
      const i = ORDER.indexOf(pid), q = { id: 'c2_ev_' + pid, title: RES[pid].title, goal: GOALS[pid] + 2, req: [gate], tag: '第二章', reward: { coins: 1200 + 300 * i, items: i % 2 ? { revive: 2, battery: 1 } : { potion3: 2, notes: 2 } },
        value: () => { const p = st(pid); return p.s >= 3 ? GOALS[pid] + 2 : p.s === 2 ? GOALS[pid] + 1 : p.s === 1 ? 1 + Math.min(p.n, GOALS[pid]) : 0; } };
      Object.defineProperty(q, 'desc', { enumerable: true, get: () => chainDesc(pid) });
      quest2(q);
      quest({ id: 'c2_re_' + pid, title: '重逢 · ' + guardOf(pid).name, desc: `${guardOf(pid).name}在「${nm(pid + '_3')}」等你。它会带着同伴全力应战，赢了才肯说出当年的事。`, goal: 1, req: ['c2_ev_' + pid], value: () => (st(pid).s >= 4 ? 1 : 0), reward: { coins: 1500 + 400 * i, items: { capsule3: 1 } } });
    });
  });
  function quest2(q) { if (G.quests.add) G.quests.add(q); } // keeps the live description getter
  quest({ id: 'c2_final', title: '第八盏灯', desc: `在「${nm('nebula_3')}」的正中，走进那颗暗星的梦，把它领出来。梦有三层，走到哪层就停在哪层。`, goal: 3, req: ['c2_re_nebula'], value: () => (done() ? 3 : G.S.c2_state ? Math.min(2, G.S.c2_state.phase || 0) : 0), reward: { coins: 12000, items: { capsule3: 5, potion3: 5 } } });
  quest({ id: 'c2_atlas', title: '醒光图录', desc: '替苏萤博士在全部二十一片区域里各安抚（击败）或收容一只醒光星灵。它们脚下有倒转的光圈。', goal: 21, req: ['c2_open'], value: () => (G.S.c2_state ? Object.keys(G.S.c2_state.atlas || {}).length : 0), reward: { coins: 8000, items: { remint: 3, capsule3: 5 } } });

  // the goal shown in the HUD: the planet the player is on first, then the first open chain
  function goal() {
    if (!G.S || !G.S.flags || !G.S.flags.boss_nebula || done()) return null;
    const mkq = (id) => { const q = G.quests.get && G.quests.get(id); return q ? { id, title: '第二章 · ' + q.title, desc: q.desc, p: q.value(), goal: q.goal, c2: 1 } : null; };
    if (!active()) return mkq('c2_open');
    const c = C(), at = G.sceneName === 'world' && G.sceneParams ? G.sceneParams.planet : null;
    const list = WAVES[c.call].filter((id) => P(id).s < 4), pid = list.includes(at) ? at : list[0];
    if (pid) return mkq((P(pid).s >= 3 ? 'c2_re_' : 'c2_ev_') + pid);
    return c.call < 2 ? mkq('c2_call' + (c.call + 1)) : mkq('c2_final');
  }
  if (G.quests.current) { const main = G.quests.current; G.quests.current = function () { const q = main.apply(this, arguments); return q && !q.done ? q : goal() || q; }; }

  // ---------- ending ----------
  const end = {
    t: 0, k: 0, warm: 0, name: '', token: 0,
    enter() { this.t = 0; this.k = 0; this.warm = 0; this.name = C().name || ''; G.hud.hide && G.hud.hide(); try { G.audio.music('title'); } catch (e) { /* silent */ } const tk = ++this.token; later(() => { if (tk === this.token) this.run(tk); }, 1600); },
    exit() { this.token++; if (G.ui.clear) G.ui.clear(); },
    run(tk) {
      const next = (fn, ms) => later(() => { if (tk === this.token) fn(); }, ms || 300);
      say([
        '梦散了。七位守护者各自分出一缕光，不多，刚好暖手。', '你提着灯，走完了最后那一小段路。外环有五盏灯，远远地亮了一下。', { s: '测量员 季临（通讯）', t: '十二盏，一盏没少。……它自己暖得住了。停。' }, { s: '千年苔王', t: '林子还亮着。' }, { s: '深海歌者', t: '不用唱摇篮曲了。换一首吧。' }, { s: '熔炉君主', t: '……不冰手了。' },
        { s: DOC, t: `${G.S.name}，它在看你。七颗星都有名字，它还没有。` },
      ], '旁白', () => next(() => this.ask(tk, next)));
      this.k = 1;
    },
    ask(tk, next) {
      const inp = G.ui.el('input', { type: 'text', maxlength: '6', autocomplete: 'off', id: 'c2-name', style: 'width:100%;font-size:20px;padding:8px 12px;border-radius:10px;text-align:center;box-sizing:border-box' }); inp.value = '晚灯';
      const ok = () => { const v = Array.from(inp.value.trim()).slice(0, 6).join('') || '晚灯'; m.close(); this.name = C().name = v; this.k = 2; this.nameAt = G.t; sfx('win'); snd('chime'); G.save(); next(() => this.close2(tk, next), 3400); };
      ['keydown', 'keyup', 'keypress'].forEach((ev) => inp.addEventListener(ev, (e) => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Enter' && !e.isComposing) ok(); }));
      const m = G.ui.modal({ title: '给第八颗星起个名字', closable: false, body: [G.ui.el('p', { class: 'muted', text: '最多六个字。以后的星图上都会这么写。' }), inp], buttons: [{ label: '就叫这个', primary: true, onClick: ok }] });
    },
    close2(tk, next) {
      const n = this.name;
      say([
        { s: n, t: `${n}……${n}。这个，也是我自己的？` }, { s: G.S.name, t: '是你自己的。' }, { s: MEC, t: '星图上多了一个点！我去给它接根线！' }, { s: SHOP, t: '借出去七份光，收回来一颗星。这笔账，我算了半天，没算亏。' },
        { s: CAP, t: '我欠那封信一个回音。写好了，就一句：「收到。我们会等。」' }, { s: CAP, t: `至于你，${G.S.name}。船员名册上得给你添个头衔。提灯人，怎么样？` }, { s: '测量员 季临（通讯）', t: '回程的灯油我也算进去了。回来的那份，我替你留好了。' }, '门边，一只小小的星灵踮着脚，把一盏灯挂到比自己高一点的地方。另一只在底下托着它。',
        `「${n}」从光里分出小小的一团，落进你手心。那是它梦里的自己。它想跟你去看看别人的一天。`,
      ], '旁白', () => next(() => this.finish(tk), 200));
    },
    finish() {
      if (!done()) {
        G.S.flags.c2_title = 1; G.S.flags.c2_lamp = 1;
        const m = G.makeMon('star_4a', 60); m.lum = 1; m.iv = 31; m.nick = this.name; m.hp = G.statsOf(m).hp;
        const w = G.addMon(m); G.setFlag('c2_done'); commit();
        later(() => toast(`「${this.name}」（辉光体 Lv.60）${w === 'box' ? '在研究室等你' : '加入了队伍'}！头衔：提灯人`, 5200), 900);
      }
      G.go('ship', { room: 'bridge' });
    },
    update(dt) { this.t += dt; const to = [0.12, 0.55, 1][this.k]; this.warm += (to - this.warm) * Math.min(1, dt * 0.9); },
    draw(ctx) {
      const t = this.t, w = this.warm, cx = 480, cy = 236;
      ctx.fillStyle = '#070a20'; ctx.fillRect(0, 0, G.W, G.H); if (G.drawStarfield) G.drawStarfield(ctx, G.t);
      glow(ctx, cx, cy, 120 + 190 * w, '#ffcf8a', 0.25 + 0.5 * w);
      const ringP = ORDER.map((id, i) => { const a = (i / 7) * TAU + t * 0.06; return { id, x: cx + Math.cos(a) * 345, y: cy + Math.sin(a) * 104, d: Math.sin(a) }; }).sort((a, b) => a.d - b.d);
      for (const q of ringP) { // a thread of light from every planet, with motes travelling inwards
        const col = G.PLANETS[q.id].color; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = col; ctx.globalAlpha = 0.18 + 0.3 * w; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.quadraticCurveTo((q.x + cx) / 2, (q.y + cy) / 2 - 40, cx, cy); ctx.stroke();
        for (let i = 0; i < 3; i++) { const k = (t * 0.22 + i / 3) % 1, u = 1 - k; G.terrain.star(ctx, u * u * q.x + 2 * u * k * ((q.x + cx) / 2) + k * k * cx, u * u * q.y + 2 * u * k * ((q.y + cy) / 2 - 40) + k * k * cy, 6, col, Math.sin(k * Math.PI)); } ctx.restore();
      }
      const orb = (q) => { const r = 19 + 9 * (q.d + 1) / 2; if (G.drawPlanetIcon) G.drawPlanetIcon(ctx, q.id, q.x, q.y, r, G.t); else oval(ctx, q.x, q.y, r, r, G.PLANETS[q.id].color); };
      ringP.filter((q) => q.d < 0).forEach(orb);
      const r = 12 + 30 * w; ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + t * 0.1, L = r * (2.2 + (i % 2) * 1.2) * w; const e = r + L * 1.3, g2 = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, e + 1); g2.addColorStop(0, 'rgba(255,226,160,.55)'); g2.addColorStop(1, 'rgba(255,180,110,0)'); ctx.fillStyle = g2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a - 0.2) * r * 0.9, cy + Math.sin(a - 0.2) * r * 0.9); ctx.lineTo(cx + Math.cos(a) * e, cy + Math.sin(a) * e); ctx.lineTo(cx + Math.cos(a + 0.2) * r * 0.9, cy + Math.sin(a + 0.2) * r * 0.9); ctx.fill(); } ctx.restore();
      const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 1, cx, cy, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, w > 0.4 ? '#ffe9a8' : '#a79fe6'); g.addColorStop(1, w > 0.4 ? '#ff9f6e' : '#3a3478'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
      ringP.filter((q) => q.d >= 0).forEach(orb);
      if (this.k === 2) { const a = G.clamp((G.t - this.nameAt) / 1.2, 0, 1); ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.fillStyle = '#fff4cf'; ctx.shadowColor = '#ff9f6e'; ctx.shadowBlur = 18; ctx.font = '700 40px "ZCOOL KuaiLe","Noto Sans SC",sans-serif'; ctx.fillText(this.name, cx, 74); ctx.shadowBlur = 0; ctx.font = '15px "Noto Sans SC",sans-serif'; ctx.fillStyle = '#d8d2ff'; ctx.fillText('第八盏灯', cx, 102); ctx.restore(); }
      if (t < 1.2) { ctx.fillStyle = `rgba(255,248,225,${1 - t / 1.2})`; ctx.fillRect(0, 0, G.W, G.H); }
    },
  };
  if (G.scenes) G.scenes.c2_ending = end;

  // the lasting decoration: the eighth lamp hangs on the bridge
  const LAMP = [150, 60];
  if (G.drawShipRoom) {
    const room = G.drawShipRoom;
    G.drawShipRoom = function (ctx, id, t) {
      room.apply(this, arguments);
      if (id !== 'bridge' || !G.S.flags.c2_lamp) return;
      const x = LAMP[0], sw = Math.sin(t * 0.9) * 0.05;
      ctx.save(); ctx.translate(x, 40); ctx.rotate(sw); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 62); ctx.stroke();
      glow(ctx, 0, 92, 74 + 5 * Math.sin(t * 1.7), '#ffd99a', 0.75);
      shape(ctx, [[-12, 68], [0, 60], [12, 68]], '#c99a5c'); const g = ctx.createRadialGradient(-4, 86, 1, 0, 92, 22); g.addColorStop(0, '#fff'); g.addColorStop(0.6, '#ffe3a0'); g.addColorStop(1, '#ff9f6e'); shape(ctx, [[-12, 68], [12, 68], [19, 90], [11, 112], [-11, 112], [-19, 90]], g); G.terrain.star(ctx, 0, 91, 11, '#fffbe8', 1); shape(ctx, [[-9, 112], [9, 112], [5, 119], [-5, 119]], '#c99a5c');
      ctx.restore();
    };
  }

  if (typeof document !== 'undefined') setInterval(() => { try { tick(); } catch (e) { console.error(e); } }, 50);
  // a timed game, a song or a scene about to be told: js/x_sky.js holds its banner and its events back while one of these is true
  (G.storyBusy = G.storyBusy || []).push(() => !!G.S && active() && (relay.on || song.mode !== 'idle' || (moth.area && moth.area === here() && moth.mode !== 'sit') || (shoreDue() && /^nebula_/.test(here() || ''))));
  G.chapter2 = { state: C, active, goal, rematchFoes, REMATCH_HP, evt, mirrorFoes, finalFoes, applyAid, step, beaten, WAVE_N, STELES, ANSWER, BELLS, RODS, RUNS, PERCH, SPOT, HUNT, song, relay, moth, WAVES };
})();
