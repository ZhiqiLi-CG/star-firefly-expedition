// 星萤远征 scene 'world': exploring one area of a planet — click to walk, wild 星灵, ores, exits, NPCs, guardian.
// Ground, obstacles, habitats and clickable scenery come from js/terrain.js (st.T); this file owns walking, creatures and rewards.
// params: {planet, area, x?, y?, resume?, from?}
(function () {
  const G = window.G, TR = G.terrain;

  const SPEED = 190;            // player walk speed px/s
  const WILD_SIZE = 64;
  const BOSS_SIZE = 130;
  const BOSS_CALM_SIZE = 92;    // beaten guardian stands peacefully, smaller
  const REACH_WILD = 40;        // player reached a clicked wild creature
  const ORE_DIST = 30;
  const EXIT_DIST = 30;
  const EXIT_ARM_DIST = 60;     // must have been this far from every exit before one can trigger
  const STEP_PX = 32;           // px walked per counted step
  const FONT = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
  const TITLE_FONT = '"ZCOOL KuaiLe", ' + FONT;
  const DEFAULT_WALK = { x0: 40, y0: 320, x1: 920, y1: 570 };

  // Per-area state that survives battles and area changes: key `${planetId}/${areaId}`.
  // {wild:[creature], pending:[respawnTime], ores:[{at:respawnTime}], props:{key:{at,broken}}, rare:{sp,lv,lum,spot,at,out}}
  // creature: z = home zone it wanders in, alt = flying height, swim = in water, rare = from the rare spot, exp = leaves at this time
  const cache = {};
  let st = null;     // live scene state (null while another scene is active)
  let wildId = 0;
  let cursor = '';

  // ---------- helpers ----------
  const blocking = () => !!(G.ui && typeof G.ui.isBlocking === 'function' && G.ui.isBlocking());
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const itemName = (id) => (G.ITEMS[id] ? G.ITEMS[id].name : id);
  const spScale = (sp) => {
    const s = G.SPECIES[sp];
    return (s && s.look && s.look.scale) || 1;
  };
  const spColor = (sp) => {
    const s = G.SPECIES[sp], el = s && s.el && s.el[0];
    return (G.ELS[el] && G.ELS[el].color) || '#ffe27a';
  };
  const toast = (t) => { if (G.ui && G.ui.toast) G.ui.toast(t); };

  function say(lines, speaker, onDone) {
    if (G.ui && typeof G.ui.dialog === 'function') G.ui.dialog(lines, { speaker, onDone });
    else if (onDone) onDone();
  }

  function setCursor(c) {
    if (c === cursor) return;
    cursor = c;
    if (G.canvas && G.canvas.style) G.canvas.style.cursor = c;
  }

  function walkRect(area) {
    const w = (area && area.walk) || DEFAULT_WALK;
    return {
      x0: Math.min(w.x0, w.x1), x1: Math.max(w.x0, w.x1),
      y0: Math.max(40, Math.min(w.y0, w.y1)), y1: Math.max(w.y0, w.y1),
    };
  }

  function clampWalk(x, y) {
    const w = st.walk;
    return { x: G.clamp(x, w.x0, w.x1), y: G.clamp(y, w.y0, w.y1) };
  }

  // walk to the reachable point closest to (x, y), around obstacles
  function goTo(x, y) {
    const c = clampWalk(x, y);
    const nav = st.T.nav, p = st.player;
    st.path = nav.path(nav.free(p.x, p.y) ? p : nav.nearest(p.x, p.y, st.area.exits[0]), c);
    st.target = st.path.length ? st.path[st.path.length - 1] : null;
  }
  function stop() { st.path = []; st.target = null; }

  function resolve(params) {
    let planet = G.PLANETS[params.planet];
    if (!planet || !planet.areas || !planet.areas.length) {
      const first = G.PLANET_ORDER.find((id) => G.PLANETS[id] && G.PLANETS[id].areas && G.PLANETS[id].areas.length);
      planet = first ? G.PLANETS[first] : null;
    }
    if (!planet) return null;
    const area = planet.areas.find((a) => a.id === params.area) || planet.areas[0];
    return { planet, area };
  }

  function areaCache(planet, area) {
    const key = planet.id + '/' + area.id;
    const n = (area.ores || []).length;
    let c = cache[key];
    if (!c) c = cache[key] = { wild: [], pending: [], ores: [], props: {}, rare: null };
    while (c.ores.length < n) c.ores.push({ at: 0 });
    c.ores.length = n;
    return c;
  }

  const maxWild = () => G.clamp(st.area.maxWild || 3, 0, 8);

  // ---------- wild creatures ----------
  const regular = (c) => c.wild.filter((w) => !w.rare && !w.exp).length;
  const canStand = (w, x, y) => w.swim || w.alt > 0 || st.T.nav.free(x, y);
  const inZone = (z) => { const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()); return { x: z.x + Math.cos(a) * z.rx * d, y: z.y + Math.sin(a) * z.ry * d }; };

  function putWild(sp, lv, zones, o) {
    const w = Object.assign({ id: ++wildId, sp, lv, x: 0, y: 0, tx: 0, ty: 0, z: null, alt: TR.FLY[sp] || 0, swim: TR.isSwim(sp), lum: false,
      wait: G.rand(0.3, 2.2), dir: Math.random() < 0.5 ? -1 : 1, spd: G.rand(30, 48), ph: Math.random() * 10, cool: 0, born: G.t }, o);
    let best = null, bd = -1; // spread out inside the habitat, away from the player and from other creatures
    for (let i = 0; i < 24; i++) {
      const z = G.pick(zones), q = inZone(z);
      if (!canStand(w, q.x, q.y)) continue;
      let d = dist(q.x, q.y, st.player.x, st.player.y);
      for (const v of st.c.wild) d = Math.min(d, dist(q.x, q.y, v.x, v.y) * 1.6);
      if (d > bd) { bd = d; best = q; w.z = z; }
    }
    if (!best) { w.z = zones[0]; best = w.swim || w.alt ? w.z : st.T.nav.nearest(w.z.x, w.z.y, st.player); }
    w.x = w.tx = best.x; w.y = w.ty = best.y;
    st.c.wild.push(w);
    return w;
  }

  const rollLv = (s) => { const lo = Math.max(1, s.lvMin || 1); return G.randInt(lo, Math.max(lo, s.lvMax || lo)); };

  function spawnWild(fadeIn) {
    const list = (st.area.spawns || []).filter((s) => s && !s.rare && G.SPECIES[s.sp]);
    if (!list.length) return false;
    const s = G.weighted(list);
    putWild(s.sp, rollLv(s), st.T.zonesOf(s.sp), { lum: G.rollLum(), born: fadeIn ? G.t : G.t - 10 });
    return true;
  }

  // the area's rare creature waits unseen at its special spot (js/terrain.js draws the tell) until the player comes close
  function rollRare() {
    const list = (st.area.spawns || []).filter((s) => s.rare && G.SPECIES[s.sp]), s = list.length ? G.weighted(list) : null;
    st.c.rare = s ? { sp: s.sp, lv: rollLv(s), lum: G.rollLum(4), spot: st.T.spotOf(s.sp).key, at: 0, out: false } : { at: Infinity };
  }
  const rareReady = () => { const r = st.c.rare; return !!(r && r.sp && !r.out && G.t >= r.at); };
  const rareSpot = () => st.T.rares.find((r) => r.key === st.c.rare.spot);

  function revealRare() {
    const r = st.c.rare, q = rareSpot(), l = q.l;
    r.out = true;
    putWild(r.sp, r.lv, [l ? { x: l.x, y: l.y + 5, rx: l.rx * 0.45, ry: l.ry * 0.35 } : { x: q.x, y: q.y + 26, rx: 30, ry: 9 }], { rare: true, lum: r.lum, wait: 1.6 });
    react(l ? 'l' + l.id : q.key, 'rare', q.x, q.y - 16, 1.6);
    G.audio.sfx('buff');
    toast(`有什么从${q.n}里出来了！`);
  }

  function wanderTarget(w) {
    w.tx = w.x; w.ty = w.y;
    let bd = -1;
    for (let i = 0; i < 6; i++) { // of a few spots, prefer the one with the most room around it
      const t = inZone(w.z);
      let d = 90 + G.rand(0, 40);
      for (const v of st.c.wild) if (v !== w) d = Math.min(d, dist(t.x, t.y, v.tx, v.ty));
      if (d > bd && (w.swim || w.alt > 0 || st.T.nav.los(w, t))) { bd = d; w.tx = t.x; w.ty = t.y; }
    }
  }

  function fleeFromPlayer(w) {
    if (!st) return;
    let bd = -1;
    for (let i = 0; i < 10; i++) {
      const t = inZone(w.z), d = dist(t.x, t.y, st.player.x, st.player.y);
      if (d > bd && (w.swim || w.alt > 0 || st.T.nav.los(w, t))) { bd = d; w.tx = t.x; w.ty = t.y; }
    }
    w.wait = 0;
  }

  function updateWild(dt) {
    const p = st.player;
    for (const w of st.c.wild) {
      if (st.intent && st.intent.ref === w) { // noticed the player approaching: stand and look
        w.dir = p.x > w.x ? 1 : -1;
        continue;
      }
      if (w.wait > 0) {
        w.wait -= dt;
        if (w.wait <= 0) wanderTarget(w);
        continue;
      }
      const dx = w.tx - w.x, dy = w.ty - w.y, d = Math.hypot(dx, dy), s = w.spd * dt;
      if (d <= s) {
        w.x = w.tx; w.y = w.ty;
        w.wait = G.rand(0.8, 3.2);
      } else {
        w.x += (dx / d) * s; w.y += (dy / d) * s;
        if (Math.abs(dx) > 1) w.dir = dx > 0 ? 1 : -1;
      }
    }
  }

  function removeWild(c, w) {
    const i = c.wild.indexOf(w);
    if (i >= 0) {
      c.wild.splice(i, 1);
      if (w.rare) c.rare = { at: G.t + G.rand(90, 150) }; // the spot stays empty for a while, then a new roll
      else if (!w.exp) c.pending.push(G.t + G.rand(8, 15));
    }
  }

  function startWild(w) {
    if (!st || st.leaving) return;
    const c = st.c, here = st;
    st.intent = null; stop();
    let mon;
    try { mon = G.makeWild(w.sp, w.lv, { lum: w.lum }); } catch (e) { console.error(e); removeWild(c, w); return; }
    G.startBattle({
      kind: 'wild', foes: [mon], canCatch: true, canRun: true, backdrop: st.area.backdrop,
      onEnd: (res) => {
        if (res && (res.win || res.caught)) {
          removeWild(c, w);
        } else {
          // ran away (or lost): give it a moment and let it back off
          w.cool = G.t + 4; if (w.exp) w.exp = G.t + 10;
          if (st && st.c === c) fleeFromPlayer(w);
        }
      },
    });
    if (st === here && G.sceneName === 'world') w.cool = G.t + 3; // battle did not start (e.g. team fainted)
  }

  // ---------- NPC / guardian ----------
  function talkNpc(npc) {
    const p = st.player, planetId = st.planet.id, areaId = st.area.id;
    p.dir = npc.x >= p.x ? 1 : -1;
    G.audio.sfx('open');
    const lines = npc.dialog && npc.dialog.length ? npc.dialog : ['你好呀，巡航员！今天也要小心探索哦。'];
    say(lines, npc.name, () => {
      const msgs = [];
      if (npc.gift && npc.gift.item && !G.S.flags['npc_' + npc.id]) {
        const n = npc.gift.n || 1;
        G.setFlag('npc_' + npc.id);
        G.addItem(npc.gift.item, n);
        msgs.push(`获得了 ${itemName(npc.gift.item)} ×${n}`);
        G.audio.sfx('coin');
      }
      if (npc.heal) {
        G.healAll();
        G.emit('heal', {});
        msgs.push('队伍里的星灵都恢复了精神！');
        G.audio.sfx('heal');
      }
      if (msgs.length) { toast(msgs.join('　')); G.hud.refresh(); }
      G.emit('talk', { npc: npc.id, name: npc.name, planet: planetId, area: areaId });
    });
  }

  const FRIENDLY = [
    '你和伙伴们的羁绊让我心服口服。这片土地就交给你守护了。',
    '风吹过的时候，我还会想起那场对决。下次再来切磋吧！',
    '更远的星球上有更强的对手，带着这份勇气出发吧。',
  ];

  function talkBoss() {
    const b = st.area.boss;
    st.player.dir = b.x >= st.player.x ? 1 : -1;
    if (G.S.flags[b.flag]) { say([G.pick(FRIENDLY)], b.name); return; }
    const intro = b.intro && b.intro.length ? b.intro : ['想要通过这里，就先让我看看你们的力量！'];
    say(intro, b.name, startBoss);
  }

  function startBoss() {
    if (!st || st.leaving) return;
    const b = st.area.boss;
    if (!G.SPECIES[b.sp]) { toast('首领似乎不在状态……'); return; }
    let mon;
    try { mon = G.gentle(G.makeMon(b.sp, b.lv)); if (b.atk && b.atk !== 1) mon.atkMul = b.atk; if (b.def && b.def !== 1) mon.defMul = b.def; if (b.name) mon.nick = b.name; } catch (e) { console.error(e); return; }
    G.startBattle({
      kind: 'boss', foes: [mon], name: b.name, bossHp: b.hp || 1, canCatch: false, canRun: false, backdrop: st.area.backdrop,
      onEnd: (res) => {
        if (!res || !res.win) return;
        G.setFlag(b.flag);
        const coins = (b.lv || 1) * 40;
        G.S.coins += coins;
        G.save(); // core saved before onEnd; persist the flag and coins
        G.hud.refresh();
        G.audio.sfx('coin');
        const next = G.PLANET_ORDER.map((id) => G.PLANETS[id]).find((p) => p && p.unlock === b.flag);
        const lines = [`${b.name}认可了你们的实力！获得 ${coins} 星币。`];
        if (next) lines.push(`通往「${next.name}」的航线已经解锁！回到萤火号，在舰桥的星图上出发吧。`);
        else if ((G.OUTER_PLANETS || []).includes(b.flag.slice(5))) lines.push('外环上又多了一盏为你亮着的灯。回萤火号看看，它似乎有什么想托付给你。');
        else lines.push('所有星球的守护首领都认可了你！去萤火号机库挑战试炼之塔，看看你们能爬多高吧。');
        say(lines, '萤火号通讯');
      },
    });
  }

  // ---------- exits / ores ----------
  function takeExit(ex) {
    const toShip = ex.to === 'ship';
    if (!G.scenes[toShip ? 'ship' : 'world']) { st.armed = false; return; }
    st.leaving = true;
    stop(); st.intent = null;
    G.audio.sfx('warp');
    G.save();
    const from = st.area.id, planet = st.planet.id;
    if (toShip) G.go('ship', { room: 'hangar' });
    else G.go('world', { planet, area: ex.to, from });
  }

  function collectOre(i) {
    const o = st.area.ores[i];
    st.c.ores[i].at = G.t + 60;
    G.addItem(o.item, 1);
    G.emit('ore', { item: o.item });
    G.fx.text(o.x, o.y - 34, '+1 ' + itemName(o.item), '#ffe27a');
    if (G.fx.burst) G.fx.burst(o.x, o.y - 12, '#ffe27a', 10);
    G.audio.sfx('ore');
  }

  const oreReady = (i) => G.t >= st.c.ores[i].at;

  // ---------- clickable scenery ----------
  // Every click shows and sounds at once; a payoff (coins, ore, a creature showing itself) is ready again only after a cool-down.
  // A creature found this way just appears for a few seconds: the player still has to click it to battle.
  const propState = (key) => st.c.props[key] || (st.c.props[key] = { at: 0, broken: 0 });

  function react(key, act, x, y, k) {
    const a = TR.ACT[act];
    if (st.anim[key] == null || G.t - st.anim[key] > 0.3) st.anim[key] = G.t;
    TR.burst(st.parts, a.p, x, y, st.T.P, k);
  }

  function findCreature(e, kind) {
    if (!kind || st.c.wild.filter((w) => w.exp).length >= 2) return false;
    const id = e.l ? e.l.id : e.p ? e.p.id : null, T = st.T;
    const pool = (st.area.spawns || []).filter((s) => {
      if (s.rare || !G.SPECIES[s.sp]) return false;
      if (id) return T.zonesOf(s.sp).some((z) => T.zones[id].includes(z));
      const fly = (TR.FLY[s.sp] || 0) >= 14, swim = TR.isSwim(s.sp);
      return kind === 'any' ? !swim : kind === 'fly' ? fly : !fly && !swim;
    });
    if (!pool.length) return false;
    const s = G.weighted(pool), q = id ? null : T.nav.nearest(e.x + (Math.random() < 0.5 ? -44 : 44), e.y + 18, st.player);
    putWild(s.sp, rollLv(s), id ? T.zones[id] : [{ x: q.x, y: q.y, rx: 34, ry: 9 }], { exp: G.t + 14, lum: G.rollLum(), wait: 1.4 });
    G.fx.text(e.x, e.y - 50, '有星灵！', '#ffe27a');
    G.audio.sfx('open');
    return true;
  }

  function payoff(e, always) {
    const s = propState(e.key), a = TR.ACT[e.act];
    if (G.t < s.at) return;
    s.at = G.t + G.rand(100, 160);
    const r = Math.random(), ore = 'ore_' + st.planet.el, x = e.x, y = e.y - 40;
    if (r < 0.36 && findCreature(e, a.find)) return;
    if (r < 0.5 || (always && r < 0.8)) { G.addItem(ore, 1); G.emit('ore', { item: ore }); G.fx.text(x, y, '+1 ' + itemName(ore), '#ffe27a'); G.audio.sfx('ore'); }
    else if (r < 0.56) { const id = G.pick(['potion', 'capsule']); G.addItem(id, 1); G.fx.text(x, y, '+1 ' + itemName(id), '#9ff4c8'); G.audio.sfx('coin'); }
    else if (r < 0.82 || always) { const n = G.randInt(8, 18) + 4 * G.planetRank(st.planet.id); G.S.coins += n; G.fx.text(x, y, `+${n} 星币`, '#ffd23f'); G.audio.sfx('coin'); }
    G.hud.refresh();
  }

  // three sounding things per middle area: struck from the lowest to the highest note they open the crystal gate of the shelf
  function strike(e) {
    if (!st.T.gateShut()) return;
    if (e.note === st.seq) st.seq++; else st.seq = e.note === 0 ? 1 : 0;
    const sec = st.T.L.secret || {};
    G.fx.text(e.x, e.y - 70 * e.s, (sec.mark || '♪').repeat(e.note + 1), st.seq ? '#ffe27a' : '#9fb4d8');
    if (st.seq < 3) return;
    G.setFlag('nook_' + st.area.id);
    st.T.rebuild();
    const g = st.T.gate;
    TR.burst(st.parts, 'spark', g.x, g.y + 14, st.T.P, 3); TR.snd('sparkle'); G.audio.sfx('levelup');
    toast(sec.open || '三个音连成了旋律，高台的晶门打开了！');
    G.save();
  }

  // street lamps stay lit (or out) until the next launch; a whole street lit at once pays the pilot back
  function lightLamp(e, s) {
    s.lit = !s.lit;
    const all = st.T.ents.filter((q) => q.k === 'lamp'), n = all.filter((q) => propState(q.key).lit).length;
    if (!s.lit) return;
    if (n < all.length) { G.fx.text(e.x, e.y - 104, `${n} / ${all.length}`, '#ffe9a8'); return; }
    if (G.t < (st.c.lampAt || 0)) return;
    st.c.lampAt = G.t + 240; TR.snd('sparkle');
    toast('这里的灯全亮了，暗处有什么轻轻放下了一份谢礼。'); payoff({ key: 'lamps', act: 'lamp', x: e.x, y: e.y - 40 }, true);
  }

  function openChest() {
    const f = 'nook_chest_' + st.area.id, e = st.T.chest;
    if (G.S.flags[f]) { G.fx.text(e.x, e.y - 40, '已经空了', '#cfe8ff'); return; }
    G.setFlag(f);
    const n = 120 + 60 * G.planetRank(st.planet.id);
    G.S.coins += n; G.addItem('capsule2', 2); G.addItem('potion2', 1);
    react('chest', 'chest', e.x, e.y - 20, 2); TR.snd('sparkle'); G.audio.sfx('coin');
    toast(`宝箱里有 ${n} 星币、${itemName('capsule2')} ×2、${itemName('potion2')} ×1！`);
    G.hud.refresh(); G.save();
  }

  function clickProp(e) {
    const a = TR.ACT[e.act], T = st.T, h = TR.HGT[e.k], s = propState(e.key);
    if (!G.S.flags.hint_props) { G.setFlag('hint_props'); toast('这里的东西点一点会有反应，偶尔还有惊喜！'); }
    if (e.k === 'chest') {
      if (T.nav.same(st.player, T.L.pads ? { x: e.x, y: e.y + 16 } : T.gate)) return; // opened on arrival
      toast((T.L.secret && T.L.secret.hint) || '晶门挡住了高台。附近有三件会发声的东西，从最低的音敲到最高的音试试？'); return;
    }
    if (e.act === 'rare') { // the tell itself: the creature shows when the player gets there
      react(e.l ? 'l' + e.l.id : e.key, e.l ? 'water' : 'rare', e.x, e.y - 14, 0.6); TR.snd(e.l ? 'plop' : 'leaf');
      if (!rareReady() || rareSpot() !== e) G.fx.text(e.x, e.y - 44, '静悄悄的……', '#cfe8ff');
      return;
    }
    if (s.broken > G.t) return;
    react(e.key, e.act, e.x, h ? e.y - h[1] * e.s * 0.55 : e.y, a.k);
    TR.snd(a.s, e.note == null ? (e.tone == null ? (e.seed || 0) % 5 : e.tone) : e.note);
    if (e.k === 'lamp') { lightLamp(e, s); return; }
    if (e.k === 'burrow') { const q = st.shy[e.key]; if (q) { q.still = 0; q.hide = 1.6; } G.fx.text(e.x, e.y - 44, '嘘……离近点，站着别动', '#cfe8ff'); return; }
    if (e.note != null) strike(e);
    if (a.hits) { // cracks after a few knocks
      s.n = (s.n || 0) + 1;
      if (s.n < a.hits) return;
      s.n = 0; s.broken = G.t + 100; s.at = 0;
      TR.snd('crack'); TR.burst(st.parts, 'chip', e.x, e.y - 14, T.P, 2.4); payoff(e, true); return;
    }
    if (a.later) { const here = st; st.tasks.push({ at: G.t + a.later, fn() { if (st !== here) return; TR.snd('erupt'); TR.burst(st.parts, 'ember', e.x, e.y - 20, T.P, 2.6); st.anim[e.key] = G.t; payoff(e); } }); return; }
    payoff(e);
  }

  // a shy creature peeks out of its burrow: it ducks while the player moves nearby and comes out if the player stands still
  function updateShy(dt) {
    const p = st.player;
    for (const e of st.T.ents) {
      if (!e.shy) continue;
      const q = st.shy[e.key] || (st.shy[e.key] = { k: 0, still: 0, hide: 0 }), s = propState(e.key);
      const def = (st.area.spawns || []).find((v) => TR.line(v.sp) === e.shy), d = dist(p.x, p.y, e.x, e.y);
      q.sp = def && def.sp; q.hide -= dt;
      const up = q.sp && G.t >= s.at && q.hide <= 0 && !(st.moving && d < 170);
      q.k = G.clamp(q.k + (up ? dt * 1.6 : -dt * 7), 0, 1);
      q.still = up && d < 150 ? q.still + dt : 0;
      if (q.still > 2) {
        q.still = 0; q.k = 0; s.at = G.t + G.rand(110, 170);
        const at = st.T.nav.nearest(e.x, e.y + 24, p);
        putWild(q.sp, rollLv(def), [{ x: at.x, y: at.y, rx: 34, ry: 9 }], { exp: G.t + 20, lum: G.rollLum(2), wait: 2 });
        G.fx.text(e.x, e.y - 46, '它出来了！', '#ffe27a'); G.audio.sfx('open');
      }
    }
  }

  // ---------- hit testing ----------
  function bossSize() {
    const b = st.area.boss;
    return (G.S.flags[b.flag] ? BOSS_CALM_SIZE : BOSS_SIZE) * spScale(b.sp);
  }

  // Content modules add their own things to an area (story characters, clue objects, hidden creatures):
  //   G.worldExt.push((planetId, areaId, area) => [{ id, x, y, hw, h, label, mark, draw(ctx, t, hover), onClick() }])
  // The list is asked for every frame, so an entry appears or disappears with the module's own state.
  G.worldExt = G.worldExt || [];
  function extEnts() {
    const out = [];
    if (!st) return out;
    for (const f of G.worldExt) { try { const l = f(st.planet.id, st.area.id, st.area) || []; for (const e of l) if (e) out.push(e); } catch (err) { console.error(err); } }
    return out;
  }
  function hitTest(x, y) {
    let best = null, bestY = -Infinity;
    const consider = (kind, ref, rx, ry, hw, h) => {
      if (Math.abs(x - rx) <= hw && y >= ry - h && y <= ry + 12 && ry > bestY) { best = { kind, ref }; bestY = ry; }
    };
    const a = st.area;
    (a.exits || []).forEach((ex) => consider('exit', ex, ex.x, ex.y, 38, 92));
    (a.ores || []).forEach((o, i) => { if (oreReady(i)) consider('ore', i, o.x, o.y, 22, 40); });
    (a.npcs || []).forEach((n) => consider('npc', n, n.x, n.y, 26, 72));
    extEnts().forEach((e) => consider('ext', e, e.x, e.y, e.hw || 26, e.h || 72));
    if (a.boss) { const s = bossSize(); consider('boss', a.boss, a.boss.x, a.boss.y, Math.max(30, s * 0.45), s + 10); }
    for (const w of st.c.wild) { const s = WILD_SIZE * spScale(w.sp); consider('wild', w, w.x, w.y, Math.max(22, s * 0.5), s + 8 + w.alt); }
    if (best) return best;
    const e = TR.hit(st.T, x, y);
    return e ? { kind: 'prop', ref: e } : null;
  }

  // ---------- scene ----------
  const scene = {
    enter(params) {
      params = params || {};
      const r = resolve(params);
      cursor = null; setCursor('');
      if (!r) { st = null; return; }
      const { planet, area } = r;
      params.planet = planet.id; params.area = area.id;
      st = {
        params, planet, area, walk: walkRect(area), c: areaCache(planet, area), T: TR.get(area.id, walkRect(area)),
        path: [], parts: [], anim: {}, tasks: [], shy: {}, seq: 0,
        player: { x: 0, y: 0, dir: 1 }, moving: false, target: null, intent: null, marker: null,
        armed: false, leaving: false, walked: 0, stepN: 0,
        banner: params.resume ? 99 : 0, hint: '', hintT: 0, hover: null,
      };
      const p = st.player, w = st.walk;

      // player placement
      if (typeof params.x === 'number' && typeof params.y === 'number') {
        const q = clampWalk(params.x, params.y); p.x = q.x; p.y = q.y;
      } else {
        const from = params.from || 'ship';
        const ex = (area.exits || []).find((e) => e.to === from);
        if (ex) {
          const cx = (w.x0 + w.x1) / 2, cy = (w.y0 + w.y1) / 2;
          let vx = cx - ex.x, vy = cy - ex.y;
          const d = Math.hypot(vx, vy) || 1; vx /= d; vy /= d;
          const q = clampWalk(ex.x + vx * 80, ex.y + vy * 80);
          p.x = q.x; p.y = q.y; p.dir = vx >= 0 ? 1 : -1;
        } else {
          p.x = w.x0 + 60; p.y = (w.y0 + w.y1) / 2;
          const q = clampWalk(p.x, p.y); p.x = q.x; p.y = q.y;
        }
      }
      const home = area.exits && area.exits[0], q0 = st.T.nav.nearest(p.x, p.y, home);
      p.x = q0.x; p.y = q0.y;
      params.x = p.x; params.y = p.y;

      // wild creatures: reuse after a battle, fresh on a normal visit
      const c = st.c;
      if (!params.resume) {
        c.wild = []; c.pending = [];
        if (c.rare) c.rare.out = false; // an unclaimed rare creature is back in hiding
        for (let i = 0; i < maxWild(); i++) spawnWild(false);
      } else {
        while (regular(c) + c.pending.length < maxWild() && spawnWild(true)) { /* top up */ }
      }

      G.hud.show();
      G.audio.music('planet', Math.max(0, G.allPlanets().indexOf(planet.id)));
      if (!params.resume) G.emit('enterArea', { planet: planet.id, area: area.id });
    },

    exit() {
      setCursor('');
      st = null;
    },

    update(dt) {
      if (!st) return;
      const p = st.player, c = st.c, blk = blocking();
      st.banner += dt;

      // respawns
      for (let i = c.pending.length - 1; i >= 0; i--) {
        if (G.t >= c.pending[i]) {
          c.pending.splice(i, 1);
          if (regular(c) < maxWild()) spawnWild(true);
        }
      }

      for (let i = c.wild.length - 1; i >= 0; i--) { // briefly shown creatures slip away again
        const w = c.wild[i];
        if (w.exp && G.t > w.exp && !(st.intent && st.intent.ref === w)) c.wild.splice(i, 1);
      }
      if (!c.rare || (!c.rare.sp && G.t >= c.rare.at)) rollRare();
      updateWild(dt);
      TR.stepParts(st.parts, dt);
      const due = st.tasks.filter((k) => G.t >= k.at);
      if (due.length) { st.tasks = st.tasks.filter((k) => G.t < k.at); due.forEach((k) => k.fn()); }

      // player movement
      st.moving = false;
      if (!blk && !st.leaving) {
        if (st.intent && st.intent.kind === 'wild' && !c.wild.includes(st.intent.ref)) { st.intent = null; stop(); }
        if (st.path.length) {
          const v = st.T.flow(p.x, p.y), q0 = st.path[0], d0 = Math.hypot(q0.x - p.x, q0.y - p.y) || 1;
          let s = Math.max(60, SPEED + (v ? (v[0] * (q0.x - p.x) + v[1] * (q0.y - p.y)) / d0 : 0)) * dt; // moving ground helps or hinders
          while (s > 0 && st.path.length) {
            const q = st.path[0], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
            if (Math.abs(dx) > 2) p.dir = dx > 0 ? 1 : -1;
            if (d <= s) { p.x = q.x; p.y = q.y; st.path.shift(); st.walked += d; s -= d; }
            else { p.x += (dx / d) * s; p.y += (dy / d) * s; st.walked += s; s = 0; st.moving = true; }
          }
          if (!st.path.length) st.target = null;
          while (st.walked >= STEP_PX) {
            st.walked -= STEP_PX; G.S.stats.steps++;
            if (++st.stepN % 3 === 0) G.audio.sfx('step');
          }
        }
        if (!st.path.length && !st.intent) { // standing on a belt or a sand slide: carried along to its end
          const v = st.T.flow(p.x, p.y), nx = v && p.x + v[0] * dt, ny = v && p.y + v[1] * dt;
          if (v && st.T.nav.free(nx, ny)) { p.x = nx; p.y = ny; }
        }
        st.params.x = p.x; st.params.y = p.y;

        // reached what we were heading for
        const it = st.intent;
        if (it) {
          if (it.kind === 'wild') {
            // swimmers and fliers over a gap are met from the nearest point that can be walked to
            if (!st.target || dist(p.x, p.y, it.ref.x, it.ref.y) < REACH_WILD) { startWild(it.ref); return; }
          } else if (!st.target) {
            st.intent = null;
            if (it.kind === 'npc') talkNpc(it.ref);
            else if (it.kind === 'ext') { try { it.ref.onClick && it.ref.onClick(); } catch (err) { console.error(err); } }
            else if (it.kind === 'boss') talkBoss();
            else if (it.kind === 'prop' && it.ref.k === 'chest' && !st.T.gateShut()) openChest();
          }
        }
      }
      if (!st || st.leaving) return;
      updateShy(dt);
      if (rareReady()) { const q = rareSpot(); if (dist(p.x, p.y, q.x, q.y) < (q.l ? q.l.rx + 34 : 56)) revealRare(); }

      // ores
      (st.area.ores || []).forEach((o, i) => {
        if (oreReady(i) && dist(p.x, p.y, o.x, o.y) < ORE_DIST) collectOre(i);
      });

      // exits
      let nearest = null, nd = Infinity;
      for (const ex of st.area.exits || []) {
        const d = dist(p.x, p.y, ex.x, ex.y);
        if (d < nd) { nd = d; nearest = ex; }
      }
      if (!st.armed && nd > EXIT_ARM_DIST) st.armed = true;
      if (st.armed && !blk && nearest && nd < EXIT_DIST) { takeExit(nearest); return; }

      // battles start only when the player clicks a wild creature and walks up to it; walking past one does nothing

      // hover cursor + quest hint
      const m = G.mouse;
      st.hover = !blk && m && m.y >= 40 ? hitTest(m.x, m.y) : null;
      setCursor(st.hover ? 'pointer' : '');
      st.hintT -= dt;
      if (st.hintT <= 0) {
        st.hintT = 0.5; st.hint = '';
        try {
          const q = G.quests && typeof G.quests.current === 'function' ? G.quests.current() : null;
          if (q && q.title) st.hint = q.title;
        } catch (e) { /* quests not ready */ }
      }
      if (st.marker) st.marker.t += dt;
    },

    pointer(type, x, y) {
      if (!st || st.leaving) return;
      if (blocking()) { setCursor(''); return; }
      if (type === 'move') { st.hover = y >= 40 ? hitTest(x, y) : null; setCursor(st.hover ? 'pointer' : ''); return; }
      if (type !== 'down' || y < 40) return;
      const p = st.player, h = hitTest(x, y);
      st.intent = null;
      if (h && h.kind === 'wild') {
        st.intent = h; goTo(h.ref.x, h.ref.y);
      } else if (h && h.kind === 'npc') {
        const n = h.ref, side = p.x < n.x ? -1 : 1;
        st.intent = h; goTo(n.x + side * 46, n.y + 2);
      } else if (h && h.kind === 'ext') {
        const n = h.ref, side = p.x < n.x ? -1 : 1;
        st.intent = h; goTo(n.x + side * ((n.hw || 26) + 20), n.y + 2);
      } else if (h && h.kind === 'boss') {
        const b = h.ref, side = p.x < b.x ? -1 : 1;
        st.intent = h; goTo(b.x + side * (bossSize() * 0.45 + 34), b.y + 4);
      } else if (h && h.kind === 'exit') {
        st.armed = true; goTo(h.ref.x, h.ref.y);
      } else if (h && h.kind === 'ore') {
        const o = st.area.ores[h.ref]; goTo(o.x, o.y);
      } else if (h && h.kind === 'prop') {
        const e = h.ref;
        if (e.k === 'patch' || e.k === 'liq') goTo(x, y); else { st.intent = h; goTo(e.x + (p.x < e.x ? -14 : 14), e.y + 24); }
        if (e.l) st.rip = { id: e.l.id, x, y };
        clickProp(e);
      } else {
        goTo(x, y);
      }
      if (h && h.kind !== 'prop') G.audio.sfx('click');
      st.marker = { t: 0 };
    },

    draw(ctx) {
      if (!st) {
        ctx.fillStyle = '#0a1230'; ctx.fillRect(0, 0, G.W, G.H);
        ctx.fillStyle = '#cfe8ff'; ctx.font = '20px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('这里没有可以探索的区域。', G.W / 2, G.H / 2);
        return;
      }
      const a = st.area, p = st.player, t = G.t, c = st.c;

      if (G.drawBackdrop) G.drawBackdrop(ctx, a.backdrop || { theme: 'forest', variant: 0, seed: 1 }, t);
      else { ctx.fillStyle = '#1b2a4a'; ctx.fillRect(0, 0, G.W, G.H); }

      TR.drawGround(ctx, st.T, t, st.anim);
      for (const l of st.T.liq) { const an = st.anim['l' + l.id]; if (an != null && t - an < 1.4) ripple(ctx, l, t - an); }
      const tell = rareReady() ? rareSpot() : null;
      if (tell && tell.l) TR.drawTellLiq(ctx, tell, t);
      drawMarker(ctx);

      // ---- depth-sorted sprites ----
      const sprites = [];
      const labels = [];
      for (const r of st.T.rows) sprites.push({ y: r.y, draw: () => TR.drawRow(ctx, st.T, r, t, st.anim) });
      for (const e of st.T.chest ? st.T.ents.concat(st.T.chest) : st.T.ents) {
        sprites.push({ y: e.y, draw: () => {
          TR.drawEnt(ctx, st.T, e, t, st.anim, c.props, { tell: tell === e, hover: st.hover && st.hover.kind === 'prop' && st.hover.ref === e });
          const q = e.shy && st.shy[e.key];
          if (q && q.k > 0.02 && G.drawCreature) {
            ctx.save(); ctx.beginPath(); ctx.ellipse(e.x, e.y - 6, 19 * e.s, 21 * e.s, 0, 0, Math.PI * 2); ctx.clip();
            G.drawCreature(ctx, q.sp, e.x, e.y + 7 + (1 - q.k) * 36, 34 * e.s, { flip: p.x > e.x, t, noShadow: true }); ctx.restore();
          }
        } });
      }
      const gate = st.T.L.ledge && st.T.L.ledge.find((l) => l.gate);
      if (gate) sprites.push({ y: gate.y + 24, draw: () => TR.drawGate(ctx, st.T, t) });
      (a.exits || []).forEach((ex) => {
        const label = ex.label || (ex.to === 'ship' ? '返回萤火号' : areaName(ex.to));
        sprites.push({ y: ex.y, draw: () => { if (G.drawPortal) G.drawPortal(ctx, ex.x, ex.y, t, label); } });
      });
      (a.ores || []).forEach((o, i) => {
        if (!oreReady(i)) return;
        const age = t - st.c.ores[i].at; // fade in after respawn
        sprites.push({ y: o.y, draw: () => {
          ctx.save(); ctx.globalAlpha = G.clamp(age / 0.6, 0, 1);
          if (G.drawOre) G.drawOre(ctx, o.item, o.x, o.y, t);
          ctx.restore();
        } });
      });
      (a.npcs || []).forEach((n) => {
        sprites.push({ y: n.y, draw: () => { if (G.drawNPC) G.drawNPC(ctx, n.kind, n.x, n.y, t); } });
        const giftLeft = n.gift && !G.S.flags['npc_' + n.id];
        labels.push(() => {
          pill(ctx, n.name, n.x, n.y - 80, { size: 12, color: '#fff7d6', border: isHover('npc', n) ? '#ffe27a' : null });
          if (giftLeft) bubble(ctx, n.x + 18, n.y - 100 + Math.sin(t * 4) * 3, '!', '#ffd23f');
          else if (n.heal) bubble(ctx, n.x + 18, n.y - 100 + Math.sin(t * 3) * 2, '+', '#6fe3a1');
        });
      });
      extEnts().forEach((e) => {
        const hov = !!(st.hover && st.hover.kind === 'ext' && st.hover.ref.id === e.id);
        sprites.push({ y: e.y, draw: () => { try { e.draw && e.draw(ctx, t, hov); } catch (err) { console.error(err); } } });
        labels.push(() => {
          const top = e.y - (e.h || 72) - 8;
          if (e.label) pill(ctx, e.label, e.x, top, { size: 12, color: '#fff7d6', border: hov ? '#ffe27a' : null });
          if (e.mark) bubble(ctx, e.x + 18, top - 20 + Math.sin(t * 4) * 3, e.mark, e.markColor || '#ffd23f');
        });
      });
      if (a.boss) {
        const b = a.boss, beaten = !!G.S.flags[b.flag], size = beaten ? BOSS_CALM_SIZE : BOSS_SIZE;
        const sc = spScale(b.sp), col = spColor(b.sp);
        sprites.push({ y: b.y, draw: () => {
          if (!beaten) drawAura(ctx, b.x, b.y, size * sc, col, t);
          if (G.drawCreature) G.drawCreature(ctx, b.sp, b.x, b.y, size, { flip: p.x > b.x, t: t * (beaten ? 0.6 : 1) });
        } });
        labels.push(() => {
          const top = b.y - size * sc - 22;
          if (beaten) pill(ctx, b.name, b.x, top, { size: 12, color: '#d9f7ea', border: isHover('boss', b) ? '#ffe27a' : null });
          else pill(ctx, `首领 · ${b.name}  Lv.${b.lv}`, b.x, top, { size: 14, bold: true, color: '#fff1c2', bg: 'rgba(60,14,30,0.78)', border: col });
        });
      }
      for (const w of st.c.wild) {
        const sc = spScale(w.sp), top = w.y - w.alt - WILD_SIZE * sc;
        const alpha = G.clamp((t - w.born) / 0.6, 0, 1) * (w.exp && !(st.intent && st.intent.ref === w) ? G.clamp((w.exp - t) / 1.2, 0, 1) : 1);
        const walking = w.wait <= 0 && !(st.intent && st.intent.ref === w);
        sprites.push({ y: w.y, draw: () => {
          if (!G.drawCreature) return;
          const o = { flip: w.dir > 0, t: t + w.ph, alpha, lum: w.lum, noShadow: w.swim || w.alt > 0 };
          if (w.lum) drawLumAura(ctx, w.x, w.y - w.alt - WILD_SIZE * sc * 0.45, WILD_SIZE * sc, t + w.ph, alpha, true);
          if (w.swim) { // the lower body stays under the surface
            const y = w.y + Math.sin((t + w.ph) * 1.8) * 1.5;
            ctx.save(); ctx.beginPath(); ctx.rect(w.x - 90, w.y - 140, 180, 140); ctx.clip();
            G.drawCreature(ctx, w.sp, w.x, y + 11, WILD_SIZE, o); ctx.restore();
            ctx.save(); ctx.globalAlpha = 0.75 * alpha; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8;
            const k = (t * 0.8 + w.ph) % 1;
            ctx.beginPath(); ctx.ellipse(w.x, w.y, 24, 4.5, 0, 0.1, Math.PI - 0.1); ctx.stroke();
            ctx.globalAlpha *= 1 - k; ctx.beginPath(); ctx.ellipse(w.x, w.y + 1, 24 + k * 16, 5 + k * 4, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
          } else {
            if (w.alt > 0) { ctx.save(); ctx.globalAlpha = 0.28 * alpha; ctx.fillStyle = '#080a1e'; ctx.beginPath(); ctx.ellipse(w.x, w.y, 19, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
            const hop = w.alt > 0 ? Math.sin((t + w.ph) * 2.2) * 3 : walking ? Math.abs(Math.sin((t + w.ph) * 7)) * 2 : 0;
            G.drawCreature(ctx, w.sp, w.x, w.y - w.alt - hop, WILD_SIZE, o);
          }
          if (w.lum) drawLumAura(ctx, w.x, w.y - w.alt - WILD_SIZE * sc * 0.45, WILD_SIZE * sc, t + w.ph, alpha, false);
        } });
        labels.push(() => {
          const hov = isHover('wild', w), seen = G.S.seen[w.sp] && G.SPECIES[w.sp];
          const text = hov && seen ? `${w.lum ? '辉光·' : ''}${G.SPECIES[w.sp].name} Lv.${w.lv}` : `Lv.${w.lv}`;
          ctx.save(); ctx.globalAlpha = alpha;
          pill(ctx, text, w.x, top - 12, { size: 11, color: w.rare ? '#ffe9a8' : '#e8f4ff', border: hov ? '#ffe27a' : w.rare ? '#c79af0' : null });
          if (st.intent && st.intent.ref === w) bubble(ctx, w.x + 16, top - 32, '!', '#ff8a5c');
          ctx.restore();
        });
      }
      sprites.push({ y: p.y + 0.01, draw: () => {
        if (G.drawPlayer) G.drawPlayer(ctx, p.x, p.y, { dir: p.dir, moving: st.moving, t });
      } });

      sprites.sort((s1, s2) => s1.y - s2.y);
      for (const s of sprites) s.draw();
      TR.drawParts(ctx, st.parts);
      if (st.hover && st.hover.kind === 'prop') {
        const e = st.hover.ref, h = TR.HGT[e.k], m = G.mouse || e;
        if (!(c.props[e.key] && c.props[e.key].broken > t)) labels.push(() => pill(ctx, TR.ACT[e.act].v, h ? e.x : m.x, h ? e.y - h[1] * e.s - 12 : m.y - 26, { size: 12, color: '#fff7d6', border: '#ffe27a' }));
      }
      for (const l of labels) l();

      drawInfo(ctx);
      drawBanner(ctx);
    },
  };

  // ---------- drawing helpers ----------
  function areaName(id) {
    const ar = st.planet.areas.find((x) => x.id === id);
    return ar ? '前往 ' + ar.name : '前往';
  }

  const isHover = (kind, ref) => !!(st.hover && st.hover.kind === kind && st.hover.ref === ref);

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function pill(ctx, text, x, y, o) {
    const size = o.size || 12;
    ctx.save();
    ctx.font = `${o.bold ? '700 ' : ''}${size}px ${FONT}`;
    const w = ctx.measureText(text).width + 14, h = size + 8;
    rr(ctx, x - w / 2, y - h / 2, w, h, h / 2);
    ctx.fillStyle = o.bg || 'rgba(8,16,40,0.72)'; ctx.fill();
    if (o.border) { ctx.strokeStyle = o.border; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.fillStyle = o.color || '#fff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  function bubble(ctx, x, y, ch, color) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(10,18,44,0.85)'; ctx.stroke();
    ctx.fillStyle = '#1a1030'; ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ch, x, y + 1);
    ctx.restore();
  }

  function drawAura(ctx, x, y, size, color, t) {
    ctx.save();
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
    const rx = size * 0.62, ry = size * 0.2;
    ctx.globalAlpha = 0.22 + 0.18 * pulse;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(x, y, rx * (1 + 0.08 * pulse), ry * (1 + 0.08 * pulse), 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    // expanding ripple
    const k = (t * 0.7) % 1;
    ctx.globalAlpha = 0.6 * (1 - k); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, rx * (1 + k * 0.6), ry * (1 + k * 0.6), 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function ripple(ctx, l, age) {
    ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    const at = st.rip && st.rip.id === l.id ? st.rip : { x: l.x || l.pts[1][0], y: l.y || l.pts[1][1] };
    for (let i = 0; i < 3; i++) { const k = age - i * 0.18; if (k < 0 || k > 1) continue; ctx.globalAlpha = 0.8 * (1 - k); ctx.beginPath(); ctx.ellipse(at.x, at.y, 6 + k * 34, 2 + k * 11, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }

  // luminous variant: a breathing halo behind and little stars circling in front, visible from across the area
  function drawLumAura(ctx, x, y, size, t, alpha, behind) {
    ctx.save(); ctx.globalAlpha = alpha;
    if (behind) { ctx.globalCompositeOperation = 'lighter'; TR.soft(ctx, x, y, size * 0.85, size * 0.8, '#ffe9a0', 0.5 + 0.18 * Math.sin(t * 2.4)); }
    else for (let i = 0; i < 6; i++) {
      const a = t * 0.9 + (i / 6) * Math.PI * 2, tw = 0.5 + 0.5 * Math.sin(t * 5 + i * 1.9);
      TR.star(ctx, x + Math.cos(a) * size * 0.62, y + Math.sin(a) * size * 0.4, 3 + tw * 5, i % 2 ? '#fff6c0' : '#bff6ff', 0.35 + tw * 0.65);
    }
    ctx.restore();
  }

  function drawMarker(ctx) {
    const m = st.marker;
    if (!m) return;
    const tgt = st.target;
    let x, y, alpha;
    if (tgt) { x = tgt.x; y = tgt.y; alpha = 1; m.x = x; m.y = y; m.done = 0; }
    else {
      if (m.x == null) return;
      m.done = (m.done || 0) + 1 / 60;
      alpha = 1 - m.done / 0.35;
      if (alpha <= 0) { st.marker = null; return; }
      x = m.x; y = m.y;
    }
    const pulse = 0.5 + 0.5 * Math.sin(G.t * 8);
    ctx.save();
    ctx.globalAlpha = alpha * 0.9;
    ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(x, y, 14 + pulse * 4, 6 + pulse * 1.6, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = alpha * 0.5;
    ctx.strokeStyle = '#7ff0d8'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(x, y, 7, 3, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function drawInfo(ctx) {
    const title = `${st.planet.name || ''} · ${st.area.name || ''}`;
    ctx.save();
    ctx.font = `700 13px ${FONT}`;
    let w = ctx.measureText(title).width;
    let hint = '';
    if (st.hint) {
      hint = '任务：' + st.hint;
      ctx.font = `12px ${FONT}`;
      w = Math.max(w, ctx.measureText(hint).width);
    }
    const h = hint ? 44 : 26;
    rr(ctx, 10, 48, w + 22, h, 10);
    ctx.fillStyle = 'rgba(8,16,40,0.62)'; ctx.fill();
    ctx.strokeStyle = 'rgba(127,240,216,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe9a8'; ctx.font = `700 13px ${FONT}`;
    ctx.fillText(title, 21, 61);
    if (hint) { ctx.fillStyle = '#bfeee3'; ctx.font = `12px ${FONT}`; ctx.fillText(hint, 21, 80); }
    ctx.restore();
  }

  function drawBanner(ctx) {
    const bt = st.banner;
    if (bt > 3.3) return;
    const alpha = bt < 0.3 ? bt / 0.3 : bt < 2.5 ? 1 : Math.max(0, 1 - (bt - 2.5) / 0.8);
    if (alpha <= 0) return;
    const cx = G.W / 2, cy = 128;
    ctx.save();
    ctx.globalAlpha = alpha;
    const g = ctx.createLinearGradient(cx - 300, 0, cx + 300, 0);
    g.addColorStop(0, 'rgba(8,16,40,0)');
    g.addColorStop(0.2, 'rgba(8,16,40,0.72)');
    g.addColorStop(0.8, 'rgba(8,16,40,0.72)');
    g.addColorStop(1, 'rgba(8,16,40,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - 300, cy - 44, 600, 88);
    ctx.fillStyle = 'rgba(255,226,122,0.8)';
    ctx.fillRect(cx - 160, cy - 44, 320, 1.5); ctx.fillRect(cx - 160, cy + 43, 320, 1.5);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `15px ${FONT}`; ctx.fillStyle = '#9fe9d8';
    ctx.fillText(st.planet.name || '', cx, cy - 22);
    ctx.font = `34px ${TITLE_FONT}`;
    ctx.shadowColor = 'rgba(255,226,122,0.7)'; ctx.shadowBlur = 14;
    ctx.fillStyle = '#fff3c4';
    ctx.fillText(st.area.name || '', cx, cy + 10);
    ctx.shadowBlur = 0;
    if (st.area.boss && !G.S.flags[st.area.boss.flag]) {
      ctx.font = `12px ${FONT}`; ctx.fillStyle = '#ffb08a';
      ctx.fillText(`守护首领「${st.area.boss.name}」就在这片区域`, cx, cy + 36);
    }
    ctx.restore();
  }

  G.scenes.world = scene;
  G.worldState = () => st; // read-only peek for tests and the demo recorder
})();
