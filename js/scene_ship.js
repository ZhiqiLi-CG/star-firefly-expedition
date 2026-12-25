// 星萤远征 — scene_ship.js
// Scenes: 'ship' {room} — the 萤火号 hub with five walkable rooms — and 'starmap' — pick a planet and warp to it.
(function () {
  const G = window.G;

  // ---------------------------------------------------------------- shared helpers
  const FLOOR = { x0: 60, y0: 380, x1: 900, y1: 560 };
  const WALK_SPEED = 200;
  const FONT_T = '"ZCOOL KuaiLe", "Noto Sans SC", sans-serif';
  const FONT_B = '"Noto Sans SC", sans-serif';
  const TEAL = '#7cf3dc';
  const GOLD = '#ffe27a';
  const TAU = Math.PI * 2;

  const blocking = () => !!(G.ui && G.ui.isBlocking && G.ui.isBlocking());
  const sfx = (name) => { try { G.audio.sfx(name); } catch (e) { /* audio is optional */ } };
  const setCursor = (c) => { if (G.canvas && G.canvas.style) G.canvas.style.cursor = c || ''; };
  const clamp01 = (u) => Math.max(0, Math.min(1, u));
  const easeInOut = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
  const lvText = (p) => (p && p.lv ? `Lv.${p.lv[0]}–${p.lv[1]}` : '');
  const planetColor = (p) => (p && p.color) || ((G.ELS[p && p.el] || {}).color) || TEAL;

  // Draw something from another module inside save/restore; log only the first failure so a bad frame never spams.
  let warned = false;
  function guarded(ctx, fn) {
    ctx.save();
    try { fn(); } catch (e) { if (!warned) { warned = true; console.error(e); } }
    ctx.restore();
  }

  function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function starPath(ctx, x, y, R, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r : R;
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }

  // Rounded label; returns its width.
  function pill(ctx, text, x, y, o) {
    o = o || {};
    const size = o.size || 14;
    ctx.save();
    ctx.font = `bold ${size}px ${o.font || FONT_B}`;
    const w = ctx.measureText(text).width + (o.padX || 12) * 2, h = size + (o.padY || 6) * 2;
    rr(ctx, x - w / 2, y - h / 2, w, h, h / 2);
    ctx.fillStyle = o.bg || 'rgba(8,16,40,0.82)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = o.border || 'rgba(124,243,220,0.7)';
    ctx.stroke();
    ctx.fillStyle = o.color || '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 1);
    ctx.restore();
    return w;
  }

  function drawLock(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.lineWidth = s * 0.22;
    ctx.strokeStyle = '#e4eaff';
    ctx.beginPath();
    ctx.arc(0, -s * 0.12, s * 0.4, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#e4eaff';
    rr(ctx, -s * 0.6, -s * 0.12, s * 1.2, s * 0.92, s * 0.18);
    ctx.fill();
    ctx.fillStyle = '#2a3150';
    ctx.beginPath();
    ctx.arc(0, s * 0.26, s * 0.13, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Small holographic prop icons that float above each hotspot.
  function drawIcon(ctx, kind, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#fffbe2';
    switch (kind) {
      case 'map': {
        ctx.fillStyle = TEAL;
        ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = GOLD;
        ctx.beginPath(); ctx.ellipse(0, 0, s * 1.05, s * 0.34, 0, 0, TAU); ctx.stroke();
        const a = t * 2.2;
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(Math.cos(a) * s * 1.05, Math.sin(a) * s * 0.34, 3, 0, TAU); ctx.fill();
        break;
      }
      case 'heal': {
        ctx.fillStyle = '#ff9db0';
        rr(ctx, -s * 0.26, -s * 0.8, s * 0.52, s * 1.6, 4); ctx.fill(); ctx.stroke();
        rr(ctx, -s * 0.8, -s * 0.26, s * 1.6, s * 0.52, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ff9db0';
        ctx.fillRect(-s * 0.24, -s * 0.24, s * 0.48, s * 0.48);
        break;
      }
      case 'box': { // firefly capsule
        const w = s * 0.46, h = s * 0.62;
        ctx.beginPath(); ctx.arc(0, -s * 1.02, s * 0.2, 0, TAU); ctx.stroke(); // carry ring
        ctx.fillStyle = '#c8fff2'; rr(ctx, -w, -h, w * 2, h * 2, w * 0.7); ctx.fill(); ctx.stroke(); // glass
        ctx.fillStyle = GOLD; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.22, s * 0.32, 0, 0, TAU); ctx.fill(); // the light inside
        ctx.fillStyle = TEAL;
        rr(ctx, -w * 1.15, -h * 1.22, w * 2.3, s * 0.3, 3); ctx.fill(); ctx.stroke(); rr(ctx, -w * 1.15, h * 1.22 - s * 0.3, w * 2.3, s * 0.3, 3); ctx.fill(); ctx.stroke();
        break;
      }
      case 'codex': {
        ctx.fillStyle = '#5bc6e8';
        rr(ctx, -s * 0.75, -s * 0.85, s * 1.5, s * 1.7, 4); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#eafcff';
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          const yy = -s * 0.4 + i * s * 0.38;
          ctx.beginPath(); ctx.moveTo(-s * 0.42, yy); ctx.lineTo(s * (0.42 - i * 0.15), yy); ctx.stroke();
        }
        break;
      }
      case 'shop': { // coin with a star
        ctx.fillStyle = '#f7c948';
        ctx.beginPath(); ctx.arc(0, 0, s * 0.8, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#c98a16';
        starPath(ctx, 0, 1, s * 0.46, s * 0.2); ctx.fill();
        break;
      }
      case 'tower': {
        ctx.fillStyle = '#b59cf5';
        const tiers = [[s * 0.85, s * 0.45], [s * 0.62, s * 0.45], [s * 0.4, s * 0.45]];
        let yy = s * 0.85;
        for (const [hw, h] of tiers) {
          ctx.beginPath();
          ctx.moveTo(-hw, yy); ctx.lineTo(hw, yy); ctx.lineTo(hw * 0.82, yy - h); ctx.lineTo(-hw * 0.82, yy - h);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          yy -= h;
        }
        ctx.strokeStyle = GOLD;
        ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(0, yy - s * 0.5); ctx.stroke();
        ctx.fillStyle = GOLD;
        ctx.beginPath(); ctx.moveTo(0, yy - s * 0.5); ctx.lineTo(s * 0.4, yy - s * 0.38); ctx.lineTo(0, yy - s * 0.26); ctx.fill();
        break;
      }
      case 'hatch': {
        ctx.strokeStyle = TEAL;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, s * 0.85, 0, TAU); ctx.stroke();
        const k = (t * 1.5) % 1;
        ctx.strokeStyle = GOLD;
        ctx.beginPath();
        ctx.moveTo(-s * 0.35, s * 0.35 - k * 4); ctx.lineTo(s * 0.35, -s * 0.35 - k * 4);
        ctx.moveTo(-s * 0.05, -s * 0.38 - k * 4); ctx.lineTo(s * 0.37, -s * 0.38 - k * 4); ctx.lineTo(s * 0.37, s * 0.04 - k * 4);
        ctx.stroke();
        break;
      }
      default:
        ctx.fillStyle = GOLD;
        ctx.beginPath(); ctx.arc(0, 0, s * 0.6, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  const allIds = () => (G.allPlanets ? G.allPlanets() : G.PLANET_ORDER);

  function callModule(obj, fn, label) {
    if (obj && typeof obj[fn] === 'function') obj[fn]();
    else G.ui.toast(LL(`${label}正在维护中，请稍后再来。`, `${label}: closed for maintenance. Please come back later.`));
  }

  function nextPlanet() { // the story route first; the optional outer-ring planets only once it is finished
    for (const id of allIds()) {
      const p = G.PLANETS[id];
      if (p && G.planetUnlocked(p) && !G.S.flags['boss_' + id]) return p;
    }
    return null;
  }

  const CSS = `
.shp-nav{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);display:flex;gap:6px;padding:5px 8px;border-radius:14px;
  background:rgba(7,12,32,.8);border:1px solid rgba(124,243,220,.35);box-shadow:0 0 16px rgba(124,243,220,.15)}
.shp-nav .btn{min-width:66px}
.shp-nav .btn.shp-on{background:linear-gradient(180deg,#fff2a8,#f5c542)!important;color:#1d2140!important;border-color:#fff3b0!important;
  box-shadow:0 0 12px rgba(255,226,122,.65)}
.shp-back{position:absolute;right:18px;bottom:16px}
.shp-card{display:flex;flex-direction:column;gap:10px;min-width:360px;max-width:460px}
.shp-card-top{display:flex;gap:14px;align-items:center}
.shp-pcv{width:96px;height:96px;flex:none;filter:drop-shadow(0 0 10px rgba(124,243,220,.35))}
.shp-pcv.dim{opacity:.45;filter:grayscale(.7)}
.shp-meta{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.shp-desc{margin:6px 0 0;line-height:1.6}
.shp-line{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.shp-boss{font-weight:700}
.shp-boss.done{background:#f5c542;color:#1d2140}
.shp-lockhint{padding:8px 12px;border-radius:10px;background:rgba(255,226,122,.1);border:1px dashed rgba(255,226,122,.55);color:#ffe27a}
`;
  function ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById('shp-style')) return;
    const s = document.createElement('style');
    s.id = 'shp-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  // ================================================================ SHIP
  const ROOM_ORDER = ['hangar', 'shop', 'bridge', 'medbay', 'lab'];
  const ROOM_INFO = {
    bridge: { name: LL('舰桥', 'Bridge'), sub: LL('导航与指挥中心', 'Navigation and command') },
    medbay: { name: LL('医疗舱', 'Medbay'), sub: LL('星灵修复中心', 'Lumen mending center') },
    lab: { name: LL('研究室', 'Lab'), sub: LL('星灵收容与图鉴', 'Lumen storage and Codex') },
    shop: { name: LL('补给站', 'Supply Station'), sub: LL('道具补给与矿物交易', 'Supplies and ore trading') },
    hangar: { name: LL('机库', 'Hangar'), sub: LL('出舱口与试炼之塔', 'Exit Hatch and Trial Tower') },
  };
  const CAPTAIN = LL('岑曜舰长', 'Captain Cassian');

  function healTeam() {
    G.healAll();
    G.emit('heal', {});
    sfx('heal');
    G.ui.toast(LL('修复舱启动……全队星灵已完全恢复！', 'Mending Pod running… Your whole team is fully restored!'));
    G.fx.burst(sh.p.x, sh.p.y - 30, TEAL, 18);
    G.hud.refresh();
    G.save();
  }

  // Hotspots: x,y = floor marker centre (inside FLOOR); the player walks to just below it.
  const HOTSPOTS = {
    bridge: [{ id: 'map', label: LL('星图', 'Star Map'), icon: 'map', x: 480, y: 432, act: () => G.go('starmap') }],
    medbay: [{ id: 'pod', label: LL('修复舱', 'Mending Pod'), icon: 'heal', x: 500, y: 432, act: healTeam }],
    lab: [
      { id: 'box', label: LL('星灵仓库', 'Lumen Storage'), icon: 'box', x: 360, y: 432, act: () => callModule(G.panels, 'box', LL('星灵仓库', 'Lumen Storage')) },
      { id: 'codex', label: LL('图鉴终端', 'Codex Terminal'), icon: 'codex', x: 620, y: 432, act: () => callModule(G.panels, 'codex', LL('图鉴终端', 'Codex Terminal')) },
    ],
    shop: [{ id: 'shop', label: LL('补给柜台', 'Supply Counter'), icon: 'shop', x: 480, y: 432, act: () => callModule(G.panels, 'shop', LL('补给柜台', 'Supply Counter')) }],
    hangar: [
      { id: 'tower', label: LL('试炼之塔', 'Trial Tower'), icon: 'tower', x: 330, y: 432, act: () => callModule(G.tower, 'open', LL('试炼之塔', 'Trial Tower')) },
      { id: 'hatch', label: LL('出舱口', 'Exit Hatch'), icon: 'hatch', x: 640, y: 432, act: () => G.go('starmap') },
    ],
  };

  const NPCS = {
    bridge: {
      id: 'ship_captain', name: CAPTAIN, kind: 'pilot', x: 250, y: 474,
      lines: () => {
        const np = nextPlanet();
        return [
          LL(`${G.S.name}，舰桥一切正常，引擎随时可以点火。`, `${G.S.name}. All quiet on the bridge. The engines are ready when you are.`),
          np ? LL(`根据星图，下一站推荐去「${np.name}」，推荐等级 ${lvText(np)}。`, `By the Star Map, our next stop should be ${np.name}. Recommended level: ${lvText(np)}.`)
            : LL('七颗星球的灯都亮了。想接着练，机库的试炼之塔还有更高的楼层。', 'All seven planets have their lamps lit. If you want more practice, the Trial Tower in the hangar goes higher yet.'),
          LL('走到发光的星图控制台前，就能选择目的地。', 'Step up to the glowing Star Map Console to choose a destination.'),
        ];
      },
    },
    medbay: {
      id: 'ship_nurse', name: LL('护理机 暖暖', 'Medbot Cozy'), kind: 'robot', x: 740, y: 474,
      lines: () => {
        const hurt = G.S.team.filter((m) => {
          try { return m.hp < G.statsOf(m).hp || !!m.status; } catch (e) { return false; }
        }).length;
        return hurt
          ? [LL(`滴——检测到 ${hurt} 只星灵需要照料。`, `Beep. Lumens in need of care: ${hurt}.`), LL('请站到修复舱的光圈上，体力、异常状态和技能次数都会完全恢复，而且免费哦！', 'Please stand in the ring of light at the Mending Pod. HP, status conditions and move uses will all be restored, and it is free!')]
          : [LL('滴——全员状态良好！', 'Beep. The whole team is in good shape!'), LL('受伤了随时回来，修复舱永远为你开着。', 'If anyone gets hurt, come back at any time. The Mending Pod is always on for you.')];
      },
    },
    lab: {
      id: 'ship_doctor', name: LL('苏萤博士', 'Dr. Lucerne'), kind: 'scientist', x: 800, y: 474,
      lines: () => {
        const total = Object.keys(G.SPECIES).length, seen = Object.keys(G.S.seen).length, caught = Object.keys(G.S.caught).length;
        return [
          LL(`图鉴目前记录了 ${seen}/${total} 种星灵，其中收容了 ${caught} 种。`, `The Codex has ${seen} of ${total} species so far, and you have befriended ${caught} of them.`),
          LL('队伍最多带 6 只星灵，多出来的会自动送进星灵仓库，可以在仓库终端随时调换。', 'Your team holds up to 6 Lumens. Any more go straight to Lumen Storage, and you can swap them at the storage terminal whenever you like.'),
          LL('属性相克很重要：苔克潮、潮克焰、焰克苔……出门前多带几种属性吧！', 'Elements matter a great deal: Moss beats Tide, Tide beats Flame, Flame beats Moss… Take a few different ones along when you go out!'),
        ];
      },
    },
    shop: {
      id: 'ship_merchant', name: LL('补给官 老贝', 'Quartermaster Barnaby'), kind: 'merchant', x: 720, y: 470,
      lines: () => [
        LL(`欢迎光临！你现在有 ${G.S.coins} 星币。`, `Welcome, welcome! You have ${G.S.coins} Star Coins at the moment.`),
        LL('萤光胶囊是收容星灵的必备品，出发前记得多备几个。', 'You can\'t befriend a Lumen without a Glow Capsule. Pack a few spares before you set off.'),
        LL('在星球上采到的矿石，可以拿到柜台卖给我换星币。', 'Any ore you pick up on the planets, bring it to my counter and I\'ll pay you in Star Coins.'),
      ],
    },
    hangar: {
      id: 'ship_mechanic', name: LL('机械师 小铆', 'Mechanic Rivet'), kind: 'kid', x: 150, y: 474,
      lines: () => [
        LL(`试炼之塔目前的最高纪录：第 ${(G.S.tower && G.S.tower.best) || 0} 层。`, `Highest floor anyone\'s reached in the Trial Tower so far: ${(G.S.tower && G.S.tower.best) || 0}.`),
        LL('塔是第一任领航员装的，一层收着一段旧光，里面的对手都是从前的。', 'The first navigator built that tower. Every floor keeps a bit of old light, so everyone you fight in there is from long ago.'),
        LL('塔里每层之间不会恢复体力，觉得吃力就见好就收哦。', 'You don\'t get any HP back between floors. If it gets rough, quit while you\'re ahead, okay?'),
        LL('出舱口连着星图，想出发就从那里走！', 'The Exit Hatch goes straight to the Star Map. That\'s the way out when you want to get going!'),
      ],
    },
  };

  const INTRO = () => [
    LL(`${G.S.name}，外套先挂着，船上不冷。我带你认认路。`, `${G.S.name}, hang up your coat. It\'s not cold aboard. I\'ll show you around.`),
    LL('舰桥的星图控制台能带你前往七颗星球；医疗舱的修复舱可以免费治好星灵。', 'The Star Map Console on the bridge will take you to the seven planets. The Mending Pod in the Medbay heals your Lumens, free of charge.'),
    LL('研究室管理星灵仓库和图鉴；补给站能买胶囊和药剂；机库里有出舱口和试炼之塔。', 'The lab looks after Lumen Storage and the Codex. The Supply Station sells capsules and medicine. The hangar has the Exit Hatch and the Trial Tower.'),
    LL('点击地面走动，点击发光的标记使用设施。底部导航条和两侧的舱门都能切换舱室。茶在补给站，自己倒。', 'Click the floor to walk, and click a glowing marker to use what\'s there. The bar at the bottom and the hatches on either side both lead to other rooms. Tea is in the Supply Station. Pour your own.'),
  ];

  const sh = { room: 'bridge', p: null, params: null, pending: null, hover: null, time: 0, fade: 0, click: null, introAt: null };

  function neighbours(room) {
    const i = ROOM_ORDER.indexOf(room);
    return { left: i > 0 ? ROOM_ORDER[i - 1] : null, right: i >= 0 && i < ROOM_ORDER.length - 1 ? ROOM_ORDER[i + 1] : null };
  }

  // Content modules put their own things in a room, same entries as G.worldExt in scene_world.js:
  //   G.shipExt.push((room) => [{ id, x, y, hw, h, label, mark, markColor, draw(ctx, t, hover), onClick() }])
  G.shipExt = G.shipExt || [];
  function shipEnts() {
    const out = [];
    for (const f of G.shipExt) { try { for (const e of f(sh.room) || []) if (e) out.push(e); } catch (err) { console.error(err); } }
    return out;
  }

  function shipHit(x, y) {
    for (const e of shipEnts().sort((a, b) => b.y - a.y)) {
      const hw = e.hw || 26;
      if (Math.abs(x - e.x) <= hw && y >= e.y - (e.h || 72) && y <= e.y + 12) return { kind: 'ext', ref: e, tx: e.x + (sh.p.x < e.x ? -1 : 1) * (hw + 20), ty: e.y + 4 };
    }
    for (const h of HOTSPOTS[sh.room]) {
      if (Math.abs(x - h.x) < 50 && y > h.y - 132 && y < h.y + 30) return { kind: 'hot', ref: h, tx: h.x, ty: h.y + 16 };
    }
    const n = NPCS[sh.room];
    if (n && Math.abs(x - n.x) < 30 && y > n.y - 80 && y < n.y + 10) {
      const side = sh.p.x < n.x ? -1 : 1;
      return { kind: 'npc', ref: n, tx: G.clamp(n.x + side * 52, FLOOR.x0, FLOOR.x1), ty: n.y + 4 };
    }
    const nb = neighbours(sh.room);
    if (y > 340 && y < 572) {
      if (nb.left && x < 64) return { kind: 'door', ref: { side: 'left', room: nb.left }, tx: FLOOR.x0, ty: 470 };
      if (nb.right && x > G.W - 64) return { kind: 'door', ref: { side: 'right', room: nb.right }, tx: FLOOR.x1, ty: 470 };
    }
    return null;
  }

  function walkTo(x, y, action) {
    const p = sh.p;
    p.tx = G.clamp(x, FLOOR.x0, FLOOR.x1);
    p.ty = G.clamp(y, FLOOR.y0, FLOOR.y1);
    sh.pending = action;
    sh.click = { x: p.tx, y: p.ty, t: 0 };
  }

  function trigger(a) {
    if (blocking()) return; // a panel opened meanwhile: drop the queued action
    if (a.kind === 'hot') {
      a.ref.act();
    } else if (a.kind === 'npc') {
      const n = a.ref;
      sh.p.dir = n.x >= sh.p.x ? 1 : -1;
      const lines = n.lines();
      G.emit('talk', { npc: { id: n.id, name: n.name, kind: n.kind, x: n.x, y: n.y, dialog: lines } });
      if (G.ui.dialog) G.ui.dialog(lines, { speaker: n.name });
    } else if (a.kind === 'ext') {
      sh.p.dir = a.ref.x >= sh.p.x ? 1 : -1;
      if (a.ref.onClick) a.ref.onClick();
    } else if (a.kind === 'door') {
      sfx('open');
      // walking out through the left door puts you at the right edge of the next room, and vice versa
      G.go('ship', { room: a.ref.room, side: a.ref.side === 'left' ? 'right' : 'left' });
    }
  }

  function showIntro() {
    G.setFlag('ship_intro');
    const then = G.afterWelcome; G.afterWelcome = null; // a new pilot: the captain's first briefing follows the welcome (js/quests.js)
    if (G.ui.dialog) G.ui.dialog(INTRO(), { speaker: CAPTAIN, onDone: then });
  }

  function buildNav() {
    const layer = G.ui.layer('ship');
    layer.innerHTML = '';
    const buttons = ROOM_ORDER.map((r) =>
      G.ui.el('button', {
        class: 'btn small' + (r === sh.room ? ' shp-on' : ''),
        text: ROOM_INFO[r].name,
        onclick: () => {
          if (blocking() || r === sh.room || G.scene !== ship) return;
          sfx('click');
          G.go('ship', { room: r });
        },
      })
    );
    layer.appendChild(G.ui.el('div', { class: 'shp-nav' }, buttons));
  }

  function drawDoor(ctx, side, target, t, hot) {
    const w = 46, h = 186, y = 362, x = side === 'left' ? 8 : G.W - 8 - w;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3);
    ctx.save();
    ctx.shadowColor = TEAL;
    ctx.shadowBlur = hot ? 22 : 10;
    rr(ctx, x, y, w, h, 12);
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, 'rgba(30,48,92,0.92)');
    g.addColorStop(1, 'rgba(12,20,46,0.92)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = hot ? 3 : 2;
    ctx.strokeStyle = hot ? GOLD : `rgba(124,243,220,${0.55 + 0.35 * pulse})`;
    ctx.stroke();
    // center seam + animated chevrons pointing outwards
    ctx.strokeStyle = 'rgba(124,243,220,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + w / 2, y + 10); ctx.lineTo(x + w / 2, y + h - 10); ctx.stroke();
    const dir = side === 'left' ? -1 : 1;
    for (let i = 0; i < 3; i++) {
      const k = (t * 1.2 + i / 3) % 1;
      const cx = x + w / 2 + dir * (k - 0.5) * 18, cy = y + h / 2;
      ctx.strokeStyle = `rgba(255,226,122,${Math.sin(k * Math.PI)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - dir * 5, cy - 9); ctx.lineTo(cx + dir * 4, cy); ctx.lineTo(cx - dir * 5, cy + 9);
      ctx.stroke();
    }
    ctx.restore();
    const label = side === 'left' ? `◀ ${ROOM_INFO[target].name}` : `${ROOM_INFO[target].name} ▶`;
    pill(ctx, label, side === 'left' ? x + 36 : x + w - 36, y - 16, { size: 12, color: hot ? GOLD : '#fff' });
  }

  function drawMarker(ctx, h, t, hot) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 3 + h.x * 0.01);
    ctx.save();
    // vertical light beam up to the hologram
    const bg = ctx.createLinearGradient(0, h.y - 96, 0, h.y);
    bg.addColorStop(0, 'rgba(124,243,220,0)');
    bg.addColorStop(1, `rgba(124,243,220,${hot ? 0.38 : 0.2})`);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(h.x - 26, h.y); ctx.lineTo(h.x - 12, h.y - 96); ctx.lineTo(h.x + 12, h.y - 96); ctx.lineTo(h.x + 26, h.y);
    ctx.closePath();
    ctx.fill();
    // floor glow
    ctx.translate(h.x, h.y);
    ctx.scale(1, 0.36);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 52);
    g.addColorStop(0, `rgba(255,236,130,${0.5 + 0.3 * pulse})`);
    g.addColorStop(0.55, 'rgba(110,240,210,0.25)');
    g.addColorStop(1, 'rgba(110,240,210,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, TAU); ctx.fill();
    ctx.strokeStyle = hot ? '#fff6b0' : 'rgba(140,255,225,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 30 + pulse * 4, 0, TAU); ctx.stroke();
    ctx.setLineDash([7, 9]);
    ctx.lineDashOffset = -t * 30;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 42, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawHologram(ctx, h, t, hot) {
    const y = h.y - 82 + Math.sin(t * 2 + h.x) * 4, s = hot ? 19 : 16;
    ctx.save();
    const g = ctx.createRadialGradient(h.x, y, 2, h.x, y, 34);
    g.addColorStop(0, hot ? 'rgba(255,236,140,0.55)' : 'rgba(124,243,220,0.4)');
    g.addColorStop(1, 'rgba(124,243,220,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(h.x, y, 34, 0, TAU); ctx.fill();
    ctx.restore();
    drawIcon(ctx, h.icon, h.x, y, s, t);
    pill(ctx, h.label, h.x, y - 36, { size: hot ? 15 : 14, color: hot ? GOLD : '#fff', border: hot ? GOLD : undefined });
  }

  function drawBanner(ctx) {
    const info = ROOM_INFO[sh.room];
    const k = easeInOut(clamp01(sh.time / 0.5));
    const y = 64 - (1 - k) * 40;
    ctx.save();
    ctx.globalAlpha = k;
    ctx.font = `26px ${FONT_T}`;
    const w1 = ctx.measureText(info.name).width;
    ctx.font = `13px ${FONT_B}`;
    const w2 = ctx.measureText(info.sub).width;
    const w = Math.max(w1, w2) + 70, h = 54;
    rr(ctx, G.W / 2 - w / 2, y - h / 2, w, h, 16);
    ctx.fillStyle = 'rgba(8,14,36,0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(124,243,220,0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = GOLD;
    starPath(ctx, G.W / 2 - w / 2 + 20, y - 6, 7, 3);
    ctx.fill();
    starPath(ctx, G.W / 2 + w / 2 - 20, y - 6, 7, 3);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = GOLD;
    ctx.font = `26px ${FONT_T}`;
    ctx.fillText(info.name, G.W / 2, y - 7);
    ctx.fillStyle = TEAL;
    ctx.font = `13px ${FONT_B}`;
    ctx.fillText(info.sub, G.W / 2, y + 16);
    ctx.restore();
  }

  const ship = {
    enter(params) {
      ensureStyle();
      sh.params = params;
      sh.room = ROOM_INFO[params.room] ? params.room : 'bridge';
      params.room = sh.room;
      let x = 480, y = 500, dir = 1;
      if (params.resume && typeof params.x === 'number' && typeof params.y === 'number') {
        x = G.clamp(params.x, FLOOR.x0, FLOOR.x1); y = G.clamp(params.y, FLOOR.y0, FLOOR.y1);
      } else if (params.side === 'left') {
        x = 100; y = 474;
      } else if (params.side === 'right') {
        x = 860; y = 474; dir = -1;
      }
      sh.p = { x, y, tx: x, ty: y, dir, moving: false };
      params.x = x; params.y = y;
      sh.pending = null; sh.hover = null; sh.click = null;
      sh.time = 0;
      sh.fade = params.resume ? 0 : 1;
      sh.introAt = G.S.flags.ship_intro ? null : 0.45;
      buildNav();
      G.hud.show();
      G.audio.music('ship');
    },

    exit() {
      G.ui.removeLayer('ship');
      setCursor('');
      sh.pending = null;
      sh.hover = null;
    },

    update(dt) {
      sh.time += dt;
      sh.fade = Math.max(0, sh.fade - dt * 3);
      if (sh.click) { sh.click.t += dt; if (sh.click.t > 0.6) sh.click = null; }
      if (sh.introAt != null && sh.time >= sh.introAt && !blocking()) { sh.introAt = null; showIntro(); }
      const p = sh.p, dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
      if (d > 0.5) {
        const step = Math.min(d, WALK_SPEED * dt);
        p.x += (dx / d) * step;
        p.y += (dy / d) * step;
        p.moving = true;
        if (Math.abs(dx) > 1) p.dir = dx > 0 ? 1 : -1;
      } else {
        p.x = p.tx; p.y = p.ty; p.moving = false;
        if (sh.pending) {
          const a = sh.pending;
          sh.pending = null;
          trigger(a);
          return; // trigger may have switched scenes; params are refreshed next frame
        }
      }
      sh.params.x = p.x;
      sh.params.y = p.y;
    },

    draw(ctx) {
      const t = G.t, p = sh.p, hv = sh.hover;
      guarded(ctx, () => G.drawShipRoom(ctx, sh.room, t));
      const nb = neighbours(sh.room);
      if (nb.left) drawDoor(ctx, 'left', nb.left, t, hv && hv.kind === 'door' && hv.ref.side === 'left');
      if (nb.right) drawDoor(ctx, 'right', nb.right, t, hv && hv.kind === 'door' && hv.ref.side === 'right');
      const spots = HOTSPOTS[sh.room];
      for (const h of spots) drawMarker(ctx, h, t, hv && hv.ref === h);
      // walk target ripple
      if (sh.click && !sh.pending) {
        const k = sh.click.t / 0.6;
        ctx.save();
        ctx.translate(sh.click.x, sh.click.y);
        ctx.scale(1, 0.4);
        ctx.strokeStyle = `rgba(255,226,122,${1 - k})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 8 + k * 18, 0, TAU); ctx.stroke();
        ctx.restore();
      }
      // depth-sorted sprites
      const n = NPCS[sh.room];
      const sprites = [{ y: p.y, draw: () => G.drawPlayer(ctx, p.x, p.y, { dir: p.dir, moving: p.moving, t }) }];
      if (n) sprites.push({ y: n.y, draw: () => G.drawNPC(ctx, n.kind, n.x, n.y, t) });
      const ext = shipEnts(), extHot = (e) => !!(hv && hv.kind === 'ext' && hv.ref.id === e.id);
      for (const e of ext) if (e.draw) sprites.push({ y: e.y, draw: () => e.draw(ctx, t, extHot(e)) });
      sprites.sort((a, b) => a.y - b.y);
      for (const s of sprites) guarded(ctx, s.draw);
      for (const e of ext) {
        const top = e.y - (e.h || 72) - 10;
        if (e.label) pill(ctx, e.label, e.x, top, { size: 12, color: extHot(e) ? GOLD : '#fff', border: extHot(e) ? GOLD : undefined });
        if (e.mark) pill(ctx, e.mark, e.x, top - 24 + Math.sin(t * 4) * 3, { size: 13, padX: 7, padY: 3, bg: e.markColor || '#ffd23f', color: '#1a1030', border: 'rgba(10,18,44,0.85)' });
      }
      // overlays: holograms, NPC name tag + speech mark
      for (const h of spots) drawHologram(ctx, h, t, hv && hv.ref === h);
      if (n) {
        const hot = hv && hv.ref === n;
        pill(ctx, n.name, n.x, n.y - 82, { size: 12, color: hot ? GOLD : '#fff', border: hot ? GOLD : undefined });
        const by = n.y - 106 + Math.sin(t * 3) * 2;
        ctx.save();
        ctx.fillStyle = hot ? GOLD : 'rgba(255,255,255,0.9)';
        rr(ctx, n.x - 13, by - 9, 26, 16, 7);
        ctx.fill();
        ctx.beginPath(); ctx.moveTo(n.x - 3, by + 7); ctx.lineTo(n.x + 3, by + 7); ctx.lineTo(n.x, by + 12); ctx.fill();
        ctx.fillStyle = '#1d2140';
        for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(n.x + i * 6, by - 1, 1.8, 0, TAU); ctx.fill(); }
        ctx.restore();
      }
      drawBanner(ctx);
      if (sh.fade > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(5,8,22,${sh.fade * 0.85})`;
        ctx.fillRect(0, 0, G.W, G.H);
        ctx.restore();
      }
    },

    pointer(type, x, y) {
      if (blocking()) { sh.hover = null; setCursor(''); return; }
      const hit = shipHit(x, y);
      if (type === 'move') {
        sh.hover = hit;
        setCursor(hit ? 'pointer' : '');
        return;
      }
      if (type !== 'down') return;
      if (hit) { sfx('click'); walkTo(hit.tx, hit.ty, hit); } else walkTo(x, y, null);
    },
  };

  // ================================================================ STAR MAP
  const SHIP_PARK = { x: 96, y: 520 };
  const ROUTE7 = [[210, 455], [322, 368], [452, 428], [566, 330], [690, 398], [792, 292], [872, 180]];
  // optional places, laid out around the story route; bend = how far the side route bows sideways
  const ROUTE_OUTER = { glacia: [462, 216], agon: [676, 170], mire: [250, 224], ferra: [558, 498], umbra: [742, 500], sona: [890, 400] };
  const BEND = { mire: -20, ferra: -14, umbra: 16, sona: 34 };
  const WARP_FLY = 1.0, WARP_DUR = 1.2;
  const sm = { ids: [], pos: {}, scale: {}, hover: null, warp: null, time: 0, layer: null };

  function smLayout() {
    sm.ids = G.PLANET_ORDER.filter((id) => G.PLANETS[id]);
    const n = sm.ids.length;
    sm.pos = {};
    sm.ids.forEach((id, i) => {
      let x, y;
      if (n === ROUTE7.length) { x = ROUTE7[i][0]; y = ROUTE7[i][1]; } else {
        const u = n > 1 ? i / (n - 1) : 0.5;
        x = 210 + u * 660;
        y = 455 - u * 275 + (i % 2 ? -45 : 20); // zig-zag around a rising diagonal
      }
      sm.pos[id] = { x, y, r: i === n - 1 && n >= 5 ? 36 : 30 };
    });
    allIds().filter((id) => G.PLANETS[id] && !sm.pos[id]).forEach((id, i) => {
      const q = ROUTE_OUTER[id] || [420 + i * 130, 190];
      sm.ids.push(id); sm.pos[id] = { x: q[0], y: q[1], r: 27, outer: true };
    });
    sm.ids.forEach((id) => { if (sm.scale[id] == null) sm.scale[id] = 1; });
  }

  // the star the pilot named at the end of chapter two (js/x_chapter2.js): a small lamp between the seven, with its name
  const NAMED = { x: 578, y: 226 };
  const namedStar = () => { const c = G.S.c2_state; return G.S.flags.c2_done ? (c && c.name) || LL('晚灯', 'Evenlamp') : ''; };
  const onNamed = (x, y) => !!namedStar() && Math.abs(x - NAMED.x) < 40 && y > NAMED.y - 24 && y < NAMED.y + 48;
  function drawNamed(ctx, t) {
    const name = namedStar(); if (!name) return;
    const { x, y } = NAMED, hot = sm.hover === '#named', p = 0.5 + 0.5 * Math.sin(t * 1.6);
    ctx.save();
    const g = ctx.createRadialGradient(x, y, 1, x, y, 30 + 5 * p);
    g.addColorStop(0, 'rgba(255,226,160,0.8)'); g.addColorStop(1, 'rgba(255,159,110,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 36, 0, TAU); ctx.fill();
    for (let i = 0; i < 7; i++) { // one mote from each of the seven, slowly circling
      const a = t * 0.35 + (i / 7) * TAU, q = G.PLANETS[G.PLANET_ORDER[i]];
      ctx.fillStyle = q ? planetColor(q) : GOLD; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 19, y + Math.sin(a) * 8, 1.8, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#fffbe8'; ctx.strokeStyle = hot ? GOLD : '#ff9f6e'; ctx.lineWidth = hot ? 2.4 : 1.6;
    ctx.beginPath(); ctx.arc(x, y, 6.5 + p, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(5,8,22,0.85)';
    ctx.font = `bold ${hot ? 16 : 15}px ${FONT_B}`; ctx.fillStyle = '#ffe9b0'; ctx.strokeText(name, x, y + 14); ctx.fillText(name, x, y + 14);
    ctx.font = `12px ${FONT_B}`; ctx.fillStyle = TEAL; ctx.strokeText(LL('第八盏灯', 'The Eighth Lamp'), x, y + 33); ctx.fillText(LL('第八盏灯', 'The Eighth Lamp'), x, y + 33);
    ctx.restore();
  }

  function planetAt(x, y) {
    for (const id of sm.ids) {
      const q = sm.pos[id], r = q.r * (sm.scale[id] || 1);
      if (Math.hypot(x - q.x, y - q.y) < r + 10) return id;
      if (Math.abs(x - q.x) < 44 && y > q.y + r && y < q.y + r + 40) return id; // name label
    }
    return null;
  }

  function prevPlanetName(p) {
    if (p.unlock && p.unlock.indexOf('boss_') === 0 && G.PLANETS[p.unlock.slice(5)]) return G.PLANETS[p.unlock.slice(5)].name;
    const i = G.PLANET_ORDER.indexOf(p.id);
    const prev = i > 0 && G.PLANETS[G.PLANET_ORDER[i - 1]];
    return prev ? prev.name : LL('上一颗星球', 'Previous Planet');
  }

  function bossOf(p) {
    for (const a of p.areas || []) {
      if (a.boss) return a.boss.name || ((G.SPECIES[a.boss.sp] || {}).name) || LL('星球首领', 'Planet Boss');
    }
    return LL('星球首领', 'Planet Boss');
  }

  function elChip(elId) {
    if (typeof G.ui.elChip === 'function') return G.ui.elChip(elId);
    const e = G.ELS[elId] || { name: elId };
    return G.ui.el('span', { class: 'chip el-' + elId, text: e.name });
  }

  function planetCanvas(id, dim) {
    const c = document.createElement('canvas');
    c.width = 96; c.height = 96;
    c.className = 'shp-pcv' + (dim ? ' dim' : '');
    try {
      const x = c.getContext && c.getContext('2d');
      if (x) G.drawPlanetIcon(x, id, 48, 48, 34, 0);
    } catch (e) { /* preview is decorative */ }
    return c;
  }

  function openCard(id) {
    const p = G.PLANETS[id];
    if (!p) return;
    const el = G.ui.el, unlocked = G.planetUnlocked(p), beaten = !!G.S.flags['boss_' + id];
    const areaNames = (p.areas || []).map((a) => a.name).filter(Boolean).join(' · ');
    const rows = [
      el('div', { class: 'shp-card-top' }, [
        planetCanvas(id, !unlocked),
        el('div', { class: 'col' }, [
          el('div', { class: 'shp-meta' }, [elChip(p.el), p.outer ? el('span', { class: 'chip', text: LL('外环 · 自由挑战', 'Outer Ring · Optional') }) : null, el('span', { class: 'num', text: LL(`推荐等级 ${lvText(p)}`, `Recommended ${lvText(p)}`) })]),
          el('p', { class: 'shp-desc', text: p.desc || '' }),
        ]),
      ]),
      el('div', { class: 'shp-line' }, [
        el('span', { class: 'muted', text: id === 'ferra' ? LL('船坞首领', 'Dock Boss') : LL('星球首领', 'Planet Boss') }),
        el('b', { text: unlocked ? bossOf(p) : LL('？？？', '???') }),
        el('span', { class: 'chip shp-boss' + (beaten ? ' done' : ''), text: beaten ? LL('★ 已击败', '★ Defeated') : LL('未击败', 'Not Defeated') }),
      ]),
    ];
    if (areaNames) {
      rows.push(el('div', { class: 'shp-line' }, [el('span', { class: 'muted', text: LL('探索区域', 'Areas') }), el('span', { text: unlocked ? areaNames : LL('？？？', '???') })]));
    }
    if (!unlocked) rows.push(el('div', { class: 'shp-lockhint', text: LL(`🔒 击败 ${prevPlanetName(p)} 的首领后开放`, `🔒 Opens after you defeat the boss of ${prevPlanetName(p)}`) }));
    const buttons = unlocked
      ? [
        { label: LL('出发', 'Set Off'), primary: true, onClick: (close) => { close(); startWarp(id); } },
        { label: LL('再看看', 'Not Yet'), onClick: (close) => close() },
      ]
      : [{ label: LL('知道了', 'Got It'), onClick: (close) => close() }];
    G.ui.modal({ title: p.name.charAt(0).toUpperCase() + p.name.slice(1), body: el('div', { class: 'shp-card' }, rows), buttons });
  }

  function startWarp(id) {
    const p = G.PLANETS[id];
    if (sm.warp || G.scene !== starmap) return;
    if (!p || !p.areas || !p.areas.length) { G.ui.toast(LL('这颗星球的航线数据还没有准备好。', 'The route data for this planet is not ready yet.')); return; }
    const q = sm.pos[id] || { x: G.W / 2, y: G.H / 2 };
    const dx = q.x - SHIP_PARK.x, dy = q.y - SHIP_PARK.y, L = Math.hypot(dx, dy) || 1;
    const streaks = [];
    for (let i = 0; i < 110; i++) streaks.push({ x: Math.random() * G.W, y: Math.random() * G.H, sp: G.rand(0.6, 1.4), w: G.rand(1, 2.4) });
    sm.warp = { id, t: 0, to: { x: q.x, y: q.y }, dir: { x: dx / L, y: dy / L }, streaks, trail: [], done: false };
    sm.hover = null;
    setCursor('');
    if (sm.layer) sm.layer.style.display = 'none';
    sfx('warp');
  }

  function warpShipPos(w) {
    const e = easeInOut(clamp01(w.t / WARP_FLY));
    return {
      x: SHIP_PARK.x + (w.to.x - SHIP_PARK.x) * e,
      y: SHIP_PARK.y + (w.to.y - SHIP_PARK.y) * e,
      scale: 0.75 * (1 - 0.6 * e),
    };
  }

  function drawRoute(ctx, t) {
    const pts = [{ x: SHIP_PARK.x + 30, y: SHIP_PARK.y - 14, lit: true }].concat(
      sm.ids.filter((id) => !sm.pos[id].outer).map((id) => ({ x: sm.pos[id].x, y: sm.pos[id].y, lit: G.planetUnlocked(G.PLANETS[id]) }))
    );
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
      const bulge = i % 2 ? 22 : -22;
      ctx.setLineDash(b.lit ? [2, 10] : [2, 12]);
      ctx.lineDashOffset = b.lit ? -t * 22 : 0;
      ctx.lineWidth = b.lit ? 3.2 : 2.4;
      ctx.strokeStyle = b.lit ? 'rgba(255,226,122,0.85)' : 'rgba(150,160,200,0.32)';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(mx - (dy / L) * bulge, my + (dx / L) * bulge, b.x, b.y);
      ctx.stroke();
    }
    // side branches to the outer ring, each from the planet whose guardian opens it
    for (const id of sm.ids) {
      const b = sm.pos[id], p = G.PLANETS[id], a = b.outer && p.unlock && sm.pos[p.unlock.slice(5)];
      if (!a) continue;
      const lit = G.planetUnlocked(p);
      ctx.setLineDash([7, 9]); ctx.lineDashOffset = lit ? -t * 14 : 0; ctx.lineWidth = 2;
      ctx.globalAlpha = lit ? 0.8 : 0.3; ctx.strokeStyle = lit ? planetColor(p) : '#96a0c8';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo((a.x + b.x) / 2 + (BEND[id] || 26), (a.y + b.y) / 2 - 6, b.x, b.y); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawPlanet(ctx, id, t, target) {
    const p = G.PLANETS[id], q = sm.pos[id], s = sm.scale[id] || 1, r = q.r * s;
    const unlocked = G.planetUnlocked(p), beaten = !!G.S.flags['boss_' + id], hot = sm.hover === id;
    const col = planetColor(p);
    ctx.save();
    const g = ctx.createRadialGradient(q.x, q.y, r * 0.6, q.x, q.y, r * 2);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = unlocked ? (hot ? 0.5 : 0.28) : 0.08;
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(q.x, q.y, r * 2, 0, TAU); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = unlocked ? 1 : 0.4;
    guarded(ctx, () => G.drawPlanetIcon(ctx, id, q.x, q.y, r, t));
    ctx.restore();
    if (!unlocked) {
      ctx.save();
      ctx.fillStyle = 'rgba(7,11,26,0.5)';
      ctx.beginPath(); ctx.arc(q.x, q.y, r + 1, 0, TAU); ctx.fill();
      ctx.restore();
      drawLock(ctx, q.x, q.y, 17 * s);
    }
    if (hot) {
      ctx.save();
      ctx.strokeStyle = unlocked ? GOLD : 'rgba(200,210,240,0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.lineDashOffset = -t * 20;
      ctx.beginPath(); ctx.arc(q.x, q.y, r + 9, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    if (beaten) {
      const bx = q.x + r * 0.78, by = q.y - r * 0.78;
      ctx.save();
      ctx.shadowColor = GOLD;
      ctx.shadowBlur = 10;
      ctx.fillStyle = GOLD;
      starPath(ctx, bx, by, 10, 4.5);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#7a5a10';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
    if (target && !sm.warp) {
      const ay = q.y - r - 16 + Math.sin(t * 4) * 4;
      ctx.save();
      ctx.fillStyle = GOLD;
      ctx.beginPath(); ctx.moveTo(q.x - 8, ay - 8); ctx.lineTo(q.x + 8, ay - 8); ctx.lineTo(q.x, ay + 2); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // labels
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `bold ${hot ? 16 : 15}px ${FONT_B}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(5,8,22,0.85)';
    ctx.fillStyle = unlocked ? (hot ? GOLD : '#ffffff') : '#8a92ad';
    const ly = q.y + r + 8;
    const pn = p.name.charAt(0).toUpperCase() + p.name.slice(1); // 'the Star Abyss' as a label
    ctx.strokeText(pn, q.x, ly);
    ctx.fillText(pn, q.x, ly);
    ctx.font = `12px ${FONT_B}`;
    ctx.fillStyle = unlocked ? TEAL : '#6c7390';
    const sub = (q.outer ? LL('外环 · ', '') : '') + (unlocked ? lvText(p) : q.outer ? LL(`先过${prevPlanetName(p)}`, `After ${prevPlanetName(p)}`) : LL('未开放', 'Locked'));
    ctx.strokeText(sub, q.x, ly + 20);
    ctx.fillText(sub, q.x, ly + 20);
    ctx.restore();
  }

  const starmap = {
    enter() {
      ensureStyle();
      sm.hover = null; sm.warp = null; sm.time = 0;
      smLayout();
      const layer = (sm.layer = G.ui.layer('starmap'));
      layer.innerHTML = '';
      layer.style.display = '';
      layer.appendChild(G.ui.el('button', {
        class: 'btn shp-back',
        text: LL('返回飞船', 'Back to Ship'),
        onclick: () => {
          if (blocking() || sm.warp || G.scene !== starmap) return;
          sfx('click');
          G.go('ship', { room: 'bridge' });
        },
      }));
      G.hud.show();
      G.audio.music('ship');
    },

    exit() {
      G.ui.removeLayer('starmap');
      sm.layer = null;
      sm.warp = null;
      sm.hover = null;
      setCursor('');
    },

    update(dt) {
      sm.time += dt;
      const k = Math.min(1, dt * 12);
      for (const id of sm.ids) {
        const want = sm.hover === id ? 1.18 : 1;
        sm.scale[id] += (want - sm.scale[id]) * k;
      }
      const w = sm.warp;
      if (!w) return;
      w.t += dt;
      const inten = clamp01(w.t / 0.35);
      for (const s of w.streaks) {
        s.x -= w.dir.x * 1400 * inten * s.sp * dt;
        s.y -= w.dir.y * 1400 * inten * s.sp * dt;
        if (s.x < -60) s.x += G.W + 120; else if (s.x > G.W + 60) s.x -= G.W + 120;
        if (s.y < -60) s.y += G.H + 120; else if (s.y > G.H + 60) s.y -= G.H + 120;
      }
      const sp = warpShipPos(w);
      w.trail.push({ x: sp.x, y: sp.y });
      if (w.trail.length > 18) w.trail.shift();
      if (w.t >= WARP_DUR && !w.done) {
        w.done = true;
        const p = G.PLANETS[w.id];
        G.go('world', { planet: w.id, area: p.areas[0].id });
        if (G.scene === starmap) { // world scene missing: recover instead of freezing mid-warp
          sm.warp = null;
          if (sm.layer) sm.layer.style.display = '';
        }
      }
    },

    draw(ctx) {
      const t = G.t, w = sm.warp;
      guarded(ctx, () => G.drawStarfield(ctx, t));
      if (w) {
        const inten = clamp01(w.t / 0.35);
        ctx.save();
        ctx.fillStyle = `rgba(4,6,18,${0.35 * inten})`;
        ctx.fillRect(0, 0, G.W, G.H);
        ctx.lineCap = 'round';
        const L = 20 + 180 * inten;
        for (const s of w.streaks) {
          ctx.strokeStyle = `rgba(220,240,255,${0.25 + 0.6 * inten})`;
          ctx.lineWidth = s.w;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x + w.dir.x * L * s.sp, s.y + w.dir.y * L * s.sp);
          ctx.stroke();
        }
        ctx.restore();
      }
      drawRoute(ctx, t);
      drawNamed(ctx, t);
      const target = nextPlanet();
      for (const id of sm.ids) drawPlanet(ctx, id, t, target && target.id === id);

      // the 萤火号
      if (w) {
        const sp = warpShipPos(w);
        ctx.save();
        w.trail.forEach((pt, i) => {
          const a = (i + 1) / w.trail.length;
          ctx.fillStyle = `rgba(255,230,120,${a * 0.5})`;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, 2 + a * 5, 0, TAU); ctx.fill();
        });
        ctx.restore();
        const ang = G.clamp(Math.atan2(w.dir.y, w.dir.x), -0.7, 0.7);
        guarded(ctx, () => {
          ctx.translate(sp.x, sp.y);
          ctx.rotate(ang);
          G.drawShip(ctx, 0, 0, sp.scale, t);
        });
      } else {
        const by = SHIP_PARK.y + Math.sin(t * 2) * 4;
        guarded(ctx, () => G.drawShip(ctx, SHIP_PARK.x, by, 0.75, t));
        pill(ctx, LL('萤火号', 'Firefly'), SHIP_PARK.x, SHIP_PARK.y + 52, { size: 11, color: GOLD });
      }

      // title
      if (!w) {
        ctx.save();
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.font = `30px ${FONT_T}`;
        ctx.fillStyle = GOLD;
        ctx.fillText(LL('星图导航', 'Star Map'), 26, 86);
        ctx.font = `13px ${FONT_B}`;
        ctx.fillStyle = TEAL;
        const main = sm.ids.filter((id) => !sm.pos[id].outer), outer = sm.ids.filter((id) => sm.pos[id].outer);
        const beaten = (l) => l.filter((id) => G.S.flags['boss_' + id]).length + '/' + l.length;
        ctx.fillText(LL(`点击星球查看情报 · 已击败首领 ${beaten(main)}`, `Click a planet for details · Bosses defeated: ${beaten(main)}`) + (outer.length ? LL(` · 外环 ${beaten(outer)}`, ` · Outer Ring: ${beaten(outer)}`) : ''), 28, 110);
        ctx.restore();
      }

      if (w && w.t > 0.85) {
        const a = clamp01((w.t - 0.85) / 0.35);
        ctx.save();
        ctx.fillStyle = `rgba(232,255,250,${a})`;
        ctx.fillRect(0, 0, G.W, G.H);
        ctx.restore();
      }
    },

    pointer(type, x, y) {
      if (sm.warp || blocking()) { sm.hover = null; setCursor(''); return; }
      const id = planetAt(x, y);
      if (!id && onNamed(x, y)) {
        sm.hover = '#named'; setCursor('pointer');
        if (type === 'down') { sfx('click'); G.ui.dialog([LL(`「${namedStar()}」一闪一闪，亮得很稳。`, `${namedStar()} twinkles on and off, bright and steady.`), LL('它太小，船靠不过去。想看它，去星渊的诞生之环。', 'It\'s too small for the ship to get close. To see it, go to the Ring of Birth in the Star Abyss.')], { speaker: LL('星图', 'Star Map') }); }
        return;
      }
      if (type === 'move') {
        sm.hover = id;
        setCursor(id ? 'pointer' : '');
      } else if (type === 'down' && id) {
        sm.hover = id;
        sfx('click');
        openCard(id);
      }
    },
  };

  G.scenes.ship = ship;
  G.scenes.starmap = starmap;
})();
