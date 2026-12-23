// 星萤远征 scene 'world': exploring one area of a planet — click to walk, wild 星灵, ores, exits, NPCs, guardian.
// params: {planet, area, x?, y?, resume?, from?}
(function () {
  const G = window.G;

  const SPEED = 190;            // player walk speed px/s
  const WILD_SIZE = 64;
  const BOSS_SIZE = 130;
  const BOSS_CALM_SIZE = 92;    // beaten guardian stands peacefully, smaller
  const BUMP_DIST = 30;         // wild creature touching the player
  const REACH_WILD = 40;        // player reached a clicked wild creature
  const ORE_DIST = 30;
  const EXIT_DIST = 30;
  const EXIT_ARM_DIST = 60;     // must have been this far from every exit before one can trigger
  const GRACE = 1.5;            // s after enter/resume before wild creatures can bump into the player
  const STEP_PX = 32;           // px walked per counted step
  const FONT = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
  const TITLE_FONT = '"ZCOOL KuaiLe", ' + FONT;
  const DEFAULT_WALK = { x0: 40, y0: 320, x1: 920, y1: 570 };

  // Per-area state that survives battles and area changes: key `${planetId}/${areaId}`.
  // {wild:[creature], pending:[respawnTime], ores:[{at:respawnTime}]}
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

  // random walkable point at least minD away from `from` (best effort)
  function randomWalkPos(from, minD) {
    const w = st.walk;
    let best = null, bestD = -1;
    for (let i = 0; i < 30; i++) {
      const p = { x: G.rand(w.x0 + 10, w.x1 - 10), y: G.rand(w.y0 + 6, w.y1 - 6) };
      p.x = G.clamp(p.x, w.x0, w.x1); p.y = G.clamp(p.y, w.y0, w.y1);
      let d = from ? dist(p.x, p.y, from.x, from.y) : 1e9;
      // keep clear of exits so creatures do not camp on portals
      for (const ex of st.area.exits || []) d = Math.min(d, dist(p.x, p.y, ex.x, ex.y) + 60);
      if (d >= minD) return p;
      if (d > bestD) { bestD = d; best = p; }
    }
    return best || { x: (w.x0 + w.x1) / 2, y: (w.y0 + w.y1) / 2 };
  }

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
    if (!c) c = cache[key] = { wild: [], pending: [], ores: [] };
    while (c.ores.length < n) c.ores.push({ at: 0 });
    c.ores.length = n;
    return c;
  }

  const maxWild = () => G.clamp(st.area.maxWild || 3, 0, 8);

  // ---------- wild creatures ----------
  function spawnWild(fadeIn) {
    const list = (st.area.spawns || []).filter((s) => s && G.SPECIES[s.sp]);
    if (!list.length) return false;
    const s = G.weighted(list);
    const lo = Math.max(1, s.lvMin || 1), hi = Math.max(lo, s.lvMax || lo);
    const p = randomWalkPos(st.player, 170);
    st.c.wild.push({
      id: ++wildId, sp: s.sp, lv: G.randInt(lo, hi),
      x: p.x, y: p.y, tx: p.x, ty: p.y,
      wait: G.rand(0.3, 2.2), dir: Math.random() < 0.5 ? -1 : 1,
      spd: G.rand(30, 48), ph: Math.random() * 10, cool: 0,
      born: fadeIn ? G.t : G.t - 10,
    });
    return true;
  }

  function wanderTarget(w) {
    const t = clampWalk(w.x + G.rand(-140, 140), w.y + G.rand(-70, 70));
    w.tx = t.x; w.ty = t.y;
  }

  function fleeFromPlayer(w) {
    if (!st) return;
    const dx = w.x - st.player.x || (Math.random() < 0.5 ? -1 : 1);
    const t = clampWalk(w.x + Math.sign(dx) * 140, w.y + G.rand(-40, 40));
    w.tx = t.x; w.ty = t.y; w.wait = 0;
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
      c.pending.push(G.t + G.rand(8, 15));
    }
  }

  function startWild(w) {
    if (!st || st.leaving) return;
    const c = st.c, here = st;
    st.intent = null; st.target = null;
    let mon;
    try { mon = G.makeWild(w.sp, w.lv); } catch (e) { console.error(e); removeWild(c, w); return; }
    G.startBattle({
      kind: 'wild', foes: [mon], canCatch: true, canRun: true, backdrop: st.area.backdrop,
      onEnd: (res) => {
        if (res && (res.win || res.caught)) {
          removeWild(c, w);
        } else {
          // ran away (or lost): give it a moment and let it back off
          w.cool = G.t + 4;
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
    st.target = null; st.intent = null;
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

  // ---------- hit testing ----------
  function bossSize() {
    const b = st.area.boss;
    return (G.S.flags[b.flag] ? BOSS_CALM_SIZE : BOSS_SIZE) * spScale(b.sp);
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
    if (a.boss) { const s = bossSize(); consider('boss', a.boss, a.boss.x, a.boss.y, Math.max(30, s * 0.45), s + 10); }
    for (const w of st.c.wild) { const s = WILD_SIZE * spScale(w.sp); consider('wild', w, w.x, w.y, Math.max(22, s * 0.5), s + 8); }
    return best;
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
        params, planet, area, walk: walkRect(area), c: areaCache(planet, area),
        player: { x: 0, y: 0, dir: 1 }, moving: false, target: null, intent: null, marker: null,
        grace: G.t + GRACE, armed: false, leaving: false, walked: 0, stepN: 0,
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
      params.x = p.x; params.y = p.y;

      // wild creatures: reuse after a battle, fresh on a normal visit
      const c = st.c;
      if (!params.resume) {
        c.wild = []; c.pending = [];
        for (let i = 0; i < maxWild(); i++) spawnWild(false);
      } else {
        while (c.wild.length + c.pending.length < maxWild() && spawnWild(true)) { /* top up */ }
      }

      G.hud.show();
      G.audio.music('planet');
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
          if (c.wild.length < maxWild()) spawnWild(true);
        }
      }

      updateWild(dt);

      // player movement
      st.moving = false;
      if (!blk && !st.leaving) {
        if (st.intent && st.intent.kind === 'wild') {
          const w = st.intent.ref;
          if (c.wild.includes(w)) st.target = clampWalk(w.x, w.y);
          else { st.intent = null; st.target = null; }
        }
        if (st.target) {
          const dx = st.target.x - p.x, dy = st.target.y - p.y, d = Math.hypot(dx, dy), s = SPEED * dt;
          if (d <= s) {
            p.x = st.target.x; p.y = st.target.y; st.target = null;
            st.walked += d;
          } else {
            p.x += (dx / d) * s; p.y += (dy / d) * s; st.moving = true;
            if (Math.abs(dx) > 2) p.dir = dx > 0 ? 1 : -1;
            st.walked += s;
          }
          while (st.walked >= STEP_PX) {
            st.walked -= STEP_PX; G.S.stats.steps++;
            if (++st.stepN % 3 === 0) G.audio.sfx('step');
          }
        }
        st.params.x = p.x; st.params.y = p.y;

        // reached what we were heading for
        const it = st.intent;
        if (it) {
          if (it.kind === 'wild') {
            if (dist(p.x, p.y, it.ref.x, it.ref.y) < REACH_WILD) { startWild(it.ref); return; }
          } else if (!st.target) {
            st.intent = null;
            if (it.kind === 'npc') talkNpc(it.ref);
            else if (it.kind === 'boss') talkBoss();
          }
        }
      }
      if (!st || st.leaving) return;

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

      // wild creature bumping into the player
      if (!blk && G.t >= st.grace) {
        for (const w of c.wild) {
          if (w.cool <= G.t && G.t - w.born > 0.6 && dist(p.x, p.y, w.x, w.y) < BUMP_DIST) { startWild(w); return; }
        }
      }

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
        st.intent = h; st.target = clampWalk(h.ref.x, h.ref.y);
      } else if (h && h.kind === 'npc') {
        const n = h.ref, side = p.x < n.x ? -1 : 1;
        st.intent = h; st.target = clampWalk(n.x + side * 46, n.y + 2);
      } else if (h && h.kind === 'boss') {
        const b = h.ref, side = p.x < b.x ? -1 : 1;
        st.intent = h; st.target = clampWalk(b.x + side * (bossSize() * 0.45 + 34), b.y + 4);
      } else if (h && h.kind === 'exit') {
        st.armed = true; st.target = clampWalk(h.ref.x, h.ref.y);
      } else if (h && h.kind === 'ore') {
        const o = st.area.ores[h.ref]; st.target = clampWalk(o.x, o.y);
      } else {
        st.target = clampWalk(x, y);
      }
      if (h) G.audio.sfx('click');
      st.marker = { t: 0 };
    },

    draw(ctx) {
      if (!st) {
        ctx.fillStyle = '#0a1230'; ctx.fillRect(0, 0, G.W, G.H);
        ctx.fillStyle = '#cfe8ff'; ctx.font = '20px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('这里没有可以探索的区域。', G.W / 2, G.H / 2);
        return;
      }
      const a = st.area, p = st.player, t = G.t;

      if (G.drawBackdrop) G.drawBackdrop(ctx, a.backdrop || { theme: 'forest', variant: 0, seed: 1 }, t);
      else { ctx.fillStyle = '#1b2a4a'; ctx.fillRect(0, 0, G.W, G.H); }

      drawMarker(ctx);

      // ---- depth-sorted sprites ----
      const sprites = [];
      const labels = [];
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
        const sc = spScale(w.sp), alpha = G.clamp((t - w.born) / 0.6, 0, 1);
        const walking = w.wait <= 0 && !(st.intent && st.intent.ref === w);
        sprites.push({ y: w.y, draw: () => {
          if (G.drawCreature) G.drawCreature(ctx, w.sp, w.x, w.y - (walking ? Math.abs(Math.sin((t + w.ph) * 7)) * 2 : 0), WILD_SIZE,
            { flip: w.dir > 0, t: t + w.ph, alpha });
        } });
        labels.push(() => {
          const hov = isHover('wild', w), seen = G.S.seen[w.sp] && G.SPECIES[w.sp];
          const text = hov && seen ? `${G.SPECIES[w.sp].name} Lv.${w.lv}` : `Lv.${w.lv}`;
          ctx.save(); ctx.globalAlpha = alpha;
          pill(ctx, text, w.x, w.y - WILD_SIZE * sc - 12, { size: 11, color: '#e8f4ff', border: hov ? '#ffe27a' : null });
          if (st.intent && st.intent.ref === w) bubble(ctx, w.x + 16, w.y - WILD_SIZE * sc - 32, '!', '#ff8a5c');
          ctx.restore();
        });
      }
      sprites.push({ y: p.y + 0.01, draw: () => {
        if (G.drawPlayer) G.drawPlayer(ctx, p.x, p.y, { dir: p.dir, moving: st.moving, t });
      } });

      sprites.sort((s1, s2) => s1.y - s2.y);
      for (const s of sprites) s.draw();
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
