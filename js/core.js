// 星萤远征 core: namespace, registries, state, mon math, scene manager. Loaded first.
(function () {
  const G = (window.G = {});
  G.W = 960; G.H = 600; G.t = 0;

  // ---------- util ----------
  G.rand = (a, b) => a + Math.random() * (b - a);
  G.randInt = (a, b) => Math.floor(G.rand(a, b + 1));
  G.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  G.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  G.weighted = (list, key = 'weight') => {
    let s = 0; for (const o of list) s += o[key] || 1;
    let r = Math.random() * s;
    for (const o of list) { r -= o[key] || 1; if (r <= 0) return o; }
    return list[list.length - 1];
  };

  // ---------- events ----------
  const handlers = {};
  G.on = (name, fn) => { (handlers[name] = handlers[name] || []).push(fn); };
  G.emit = (name, data) => { (handlers[name] || []).forEach((f) => { try { f(data || {}); } catch (e) { console.error(e); } }); };

  // ---------- elements ----------
  G.ELS = {
    moss: { name: '苔', color: '#5fbf6b' }, tide: { name: '潮', color: '#4aa8e8' },
    flame: { name: '焰', color: '#f0703c' }, bolt: { name: '雷', color: '#f2c832' },
    rock: { name: '岩', color: '#b08a5a' }, gale: { name: '风', color: '#8fd6c8' },
    star: { name: '星', color: '#b48cf0' },
  };
  const STRONG = { moss: ['tide', 'rock'], tide: ['flame', 'rock'], flame: ['moss', 'gale'], bolt: ['tide', 'gale'], rock: ['flame', 'bolt'], gale: ['moss', 'star'], star: ['star'] };
  const WEAK = { moss: ['flame', 'gale', 'moss'], tide: ['moss', 'bolt', 'tide'], flame: ['tide', 'rock', 'flame'], bolt: ['rock', 'moss', 'bolt'], rock: ['moss', 'tide'], gale: ['bolt', 'rock'], star: [] };
  // multiplier of an attack of element `atk` against a defender with elements `defEls` (array)
  G.typeMult = (atk, defEls) => {
    let m = 1;
    for (const d of defEls) { if (STRONG[atk] && STRONG[atk].includes(d)) m *= 2; else if (WEAK[atk] && WEAK[atk].includes(d)) m *= 0.5; }
    return m;
  };

  // ---------- registries ----------
  G.MOVES = {}; G.SPECIES = {}; G.PLANETS = {}; G.PLANET_ORDER = [];
  G.addMoves = (list) => list.forEach((m) => { G.MOVES[m.id] = m; });
  G.addSpecies = (list) => list.forEach((s) => { G.SPECIES[s.id] = s; });
  G.addPlanet = (p) => { G.PLANETS[p.id] = p; G.PLANET_ORDER.push(p.id); };
  G.ITEMS = {
    capsule: { name: '萤光胶囊', kind: 'ball', mult: 1, price: 100, desc: '收容野生星灵的基础胶囊。' },
    capsule2: { name: '聚光胶囊', kind: 'ball', mult: 1.6, price: 300, desc: '收容成功率更高。' },
    capsule3: { name: '极光胶囊', kind: 'ball', mult: 2.6, price: 800, desc: '高性能胶囊，对强大星灵也有效。' },
    potion: { name: '修复喷雾', kind: 'heal', heal: 30, price: 80, desc: '恢复 30 点体力。' },
    potion2: { name: '修复凝胶', kind: 'heal', heal: 90, price: 220, desc: '恢复 90 点体力。' },
    potion3: { name: '全效修复舱', kind: 'heal', heal: 9999, price: 600, desc: '体力完全恢复。' },
    cure: { name: '净化剂', kind: 'cure', price: 150, desc: '解除一切异常状态。' },
    revive: { name: '唤醒晶片', kind: 'revive', price: 500, desc: '让倒下的星灵以一半体力苏醒。' },
    remint: { name: '性格重塑针', kind: 'nature', price: 1200, desc: '随机重塑一只星灵的性格。' },
    notes: { name: '特训笔记', kind: 'ev', price: 400, desc: '为一只星灵的指定能力增加 10 点学习力。' },
    reset: { name: '归零药水', kind: 'evreset', price: 300, desc: '清空一只星灵的全部学习力，可重新分配。' },
    battery: { name: '能量电池', kind: 'pp', price: 300, desc: '补满全部技能的使用次数。' },
    ore_moss: { name: '苔纹晶', kind: 'ore', sell: 40, desc: '翠原星的矿物，可在商店出售。' },
    ore_tide: { name: '潮汐珠', kind: 'ore', sell: 55, desc: '澜海星的矿物，可出售。' },
    ore_flame: { name: '熔心石', kind: 'ore', sell: 70, desc: '炽岩星的矿物，可出售。' },
    ore_bolt: { name: '蓄电矿', kind: 'ore', sell: 85, desc: '霆云星的矿物，可出售。' },
    ore_rock: { name: '层岩核', kind: 'ore', sell: 100, desc: '嶙峋星的矿物，可出售。' },
    ore_gale: { name: '风蚀羽晶', kind: 'ore', sell: 120, desc: '穹风星的矿物，可出售。' },
    ore_star: { name: '星尘结晶', kind: 'ore', sell: 200, desc: '星渊的稀有矿物，可出售。' },
  };

  // ---------- state ----------
  G.newState = () => ({
    v: 1, name: '巡航员', coins: 500, team: [], box: [],
    bag: { capsule: 5, potion: 3 }, seen: {}, caught: {}, flags: {}, quests: {}, stats: { wins: 0, caught: 0, steps: 0 },
    tower: { best: 0 }, uid: 1, sound: true, started: false,
  });
  G.S = G.newState();
  const KEY = 'starfirefly_save_v1';
  G.save = () => { try { localStorage.setItem(KEY, JSON.stringify(G.S)); return true; } catch (e) { return false; } };
  G.load = () => {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) { G.S = Object.assign(G.newState(), s); return true; } } catch (e) {}
    const hot = window.claude && window.claude.hot && window.claude.hot.data;
    if (hot && hot.v === 1) { G.S = Object.assign(G.newState(), hot); return true; }
    return false;
  };
  G.hasSave = () => { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } };
  G.resetSave = () => { try { localStorage.removeItem(KEY); } catch (e) {} G.S = G.newState(); };
  try { window.claude && window.claude.hot && window.claude.hot.snapshot(() => G.S); } catch (e) {}

  G.addItem = (id, n = 1) => { G.S.bag[id] = (G.S.bag[id] || 0) + n; if (G.S.bag[id] <= 0) delete G.S.bag[id]; };
  G.itemCount = (id) => G.S.bag[id] || 0;
  G.setFlag = (f) => { if (!G.S.flags[f]) { G.S.flags[f] = 1; G.emit('flag', { flag: f }); } };
  G.planetUnlocked = (p) => !p.unlock || !!G.S.flags[p.unlock];

  // ---------- mon math ----------
  // mon instance: {uid, sp, lv, exp, hp, iv, moves:[{id,pp}], status:null|'burn'|'poison'|'para'|'sleep', nick}
  G.expFor = (lv) => lv * lv * lv;
  // natures (性格): +10% one stat, -10% another (never hp); up===down means neutral
  const NS = ['atk', 'def', 'spa', 'spd', 'spe'];
  const NAT_NAMES = ['憨厚', '勇猛', '莽撞', '刚直', '好斗', '沉稳', '踏实', '谨慎', '固执', '悠闲', '机敏', '好奇', '认真', '专注', '天马行空', '温和', '细心', '文静', '坦率', '淡定', '急性子', '活泼', '顽皮', '轻快', '随和'];
  G.NATURES = {};
  NS.forEach((up, i) => NS.forEach((down, j) => { const id = 'n' + (i * 5 + j); G.NATURES[id] = { id, name: NAT_NAMES[i * 5 + j], up, down }; }));
  G.STAT_NAMES = { hp: '体力', atk: '攻击', def: '防御', spa: '特攻', spd: '特防', spe: '速度' };
  G.natureOf = (mon) => G.NATURES[mon.nat] || null;
  G.natureText = (mon) => { const n = G.natureOf(mon); if (!n) return '平和'; return n.up === n.down ? n.name + '（均衡）' : `${n.name}（${G.STAT_NAMES[n.up]}↑ ${G.STAT_NAMES[n.down]}↓）`; };
  // effort points (学习力): per-stat 0..252, total ≤ 510; 4 points = +1 stat at lv100
  G.EV_MAX = 252; G.EV_TOTAL = 510;
  G.evOf = (mon) => mon.ev || (mon.ev = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
  G.evTotal = (mon) => { const e = G.evOf(mon); return e.hp + e.atk + e.def + e.spa + e.spd + e.spe; };
  G.addEv = (mon, stat, n) => {
    const e = G.evOf(mon), room = Math.min(G.EV_MAX - e[stat], G.EV_TOTAL - G.evTotal(mon)), add = G.clamp(n, -e[stat], Math.max(0, room));
    if (!add) return 0;
    const before = G.statsOf(mon).hp; e[stat] += add;
    if (mon.hp > 0) mon.hp = Math.max(1, mon.hp + G.statsOf(mon).hp - before);
    return add;
  };
  // effort yield of a defeated species: its best base stat, 1-3 points by evolution stage
  G.evYield = (spId) => {
    const sp = G.SPECIES[spId]; if (!sp) return null;
    let best = 'hp'; for (const k in sp.base) if (sp.base[k] > sp.base[best]) best = k;
    const tot = Object.values(sp.base).reduce((a, b) => a + b, 0);
    return { stat: best, n: tot >= 500 ? 3 : tot >= 380 ? 2 : 1 };
  };
  // potential rating (资质) 1..5 stars from the hidden iv 0..31
  G.potential = (mon) => { const v = mon.iv || 0; return v >= 30 ? 5 : v >= 24 ? 4 : v >= 16 ? 3 : v >= 8 ? 2 : 1; };
  G.POTENTIAL_NAMES = ['', '普通', '良好', '优秀', '卓越', '璀璨'];
  G.statsOf = (mon) => {
    const b = G.SPECIES[mon.sp].base, L = mon.lv, iv = mon.iv || 0, e = mon.ev || {}, nat = G.NATURES[mon.nat];
    const f = (k) => {
      let v = Math.floor(((b[k] * 2 + iv + Math.floor((e[k] || 0) / 4)) * L) / 100) + 5;
      if (nat && nat.up !== nat.down) { if (nat.up === k) v = Math.floor(v * 1.1); else if (nat.down === k) v = Math.floor(v * 0.9); }
      return v;
    };
    return { hp: Math.floor(((b.hp * 2 + iv + Math.floor((e.hp || 0) / 4)) * L) / 100) + L + 10, atk: f('atk'), def: f('def'), spa: f('spa'), spd: f('spd'), spe: f('spe') };
  };
  G.monName = (mon) => mon.nick || G.SPECIES[mon.sp].name;
  G.movesAt = (spId, lv) => {
    const ids = [];
    for (const [l, id] of G.SPECIES[spId].learn) if (l <= lv && G.MOVES[id] && !ids.includes(id)) ids.push(id);
    return ids.slice(-4);
  };
  G.makeMon = (spId, lv) => {
    const mon = { uid: G.S.uid++, sp: spId, lv, exp: G.expFor(lv), iv: G.randInt(0, 31), status: null, nick: '', nat: 'n' + G.randInt(0, 24), ev: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } };
    mon.moves = G.movesAt(spId, lv).map((id) => ({ id, pp: G.MOVES[id].pp }));
    mon.hp = G.statsOf(mon).hp;
    return mon;
  };
  G.healMon = (mon) => { mon.hp = G.statsOf(mon).hp; mon.status = null; mon.moves.forEach((m) => { m.pp = G.MOVES[m.id].pp; }); };
  G.healAll = () => G.S.team.forEach(G.healMon);
  G.teamAlive = () => G.S.team.some((m) => m.hp > 0);
  G.markSeen = (sp) => { G.S.seen[sp] = 1; };
  // add a caught/gift mon; returns 'team' or 'box'
  G.addMon = (mon) => {
    G.S.seen[mon.sp] = 1; G.S.caught[mon.sp] = 1;
    if (G.S.team.length < 6) { G.S.team.push(mon); return 'team'; }
    G.S.box.push(mon); return 'box';
  };
  // exp yield for defeating `foe`
  G.expYield = (foe, boss) => Math.max(1, Math.floor(((G.SPECIES[foe.sp].expY || 60) * foe.lv) / 7 * (boss ? 1.5 : 1)));
  // gives exp, applies level ups / new moves / evolution. returns events:
  // {t:'lv',lv} {t:'learn',move,forgot:id|null} {t:'evolve',from,to}
  G.gainExp = (mon, n) => {
    const ev = []; if (mon.lv >= 100) return ev;
    mon.exp += n;
    while (mon.lv < 100 && mon.exp >= G.expFor(mon.lv + 1)) {
      const before = G.statsOf(mon).hp;
      mon.lv++; ev.push({ t: 'lv', lv: mon.lv });
      const learnNow = (spId) => {
        for (const [l, id] of G.SPECIES[spId].learn) {
          if (l === mon.lv && G.MOVES[id] && !mon.moves.some((m) => m.id === id)) {
            let forgot = null;
            if (mon.moves.length >= 4) forgot = mon.moves.shift().id;
            mon.moves.push({ id, pp: G.MOVES[id].pp }); ev.push({ t: 'learn', move: id, forgot });
          }
        }
      };
      learnNow(mon.sp);
      const evo = G.SPECIES[mon.sp].evo;
      if (evo && mon.lv >= evo.lv && G.SPECIES[evo.to]) {
        ev.push({ t: 'evolve', from: mon.sp, to: evo.to });
        mon.sp = evo.to; G.S.seen[mon.sp] = 1; G.S.caught[mon.sp] = 1; learnNow(mon.sp);
      }
      if (mon.hp > 0) mon.hp += G.statsOf(mon).hp - before;
    }
    return ev;
  };
  // every foe beaten trains the first able team member's effort points
  G.on('defeat', (d) => {
    const y = G.evYield(d.sp), lead = G.S.team.find((m) => m.hp > 0);
    if (y && lead) G.addEv(lead, y.stat, y.n);
  });
  // capture probability 0..1
  G.catchChance = (mon, ballMult) => {
    const max = G.statsOf(mon).hp, rate = G.SPECIES[mon.sp].rate || 120;
    return G.clamp(((3 * max - 2 * mon.hp) / (3 * max)) * (rate / 255) * ballMult * (mon.status ? 1.5 : 1), 0.02, 1);
  };

  // ---------- stubs (later files replace these) ----------
  G.audio = { sfx() {}, music() {}, toggle() {}, unlock() {} };
  G.fx = { burst() {}, text() {}, update() {}, draw() {}, clear() {} };
  G.hud = { show() {}, hide() {}, refresh() {} };
  G.ui = { toast(t) { console.log('[toast]', t); } };
  G.panels = {}; G.quests = {}; G.tower = {};

  // ---------- extras (optional feature modules, shown as a dock on the ship) ----------
  // G.addExtra({id, label (2-4 chars), open()})
  G.extras = [];
  G.addExtra = (x) => { G.extras.push(x); };

  // ---------- scenes ----------
  // scene: {enter(params), exit(), update(dt), draw(ctx), pointer(type,x,y), key(e)}  (all optional)
  G.scenes = {}; G.scene = null; G.sceneName = ''; G.sceneParams = null;
  G.go = (name, params) => {
    const sc = G.scenes[name];
    if (!sc) { console.error('no scene', name); return; }
    if (G.scene && G.scene.exit) { try { G.scene.exit(); } catch (e) { console.error(e); } }
    G.fx.clear && G.fx.clear();
    G.scene = sc; G.sceneName = name; G.sceneParams = params || {};
    if (sc.enter) sc.enter(G.sceneParams);
    G.emit('scene', { name, params: G.sceneParams });
  };

  // ---------- battle entry / exit ----------
  // opts: {kind:'wild'|'boss'|'trainer'|'tower', foes:[mon], name, canCatch, canRun, backdrop, onEnd(res)}
  // res:  {win:bool, ran:bool, caught:mon|null}
  let battleBack = null;
  G.startBattle = (opts) => {
    if (!G.teamAlive()) { G.ui.toast('队伍里没有能战斗的星灵，先回飞船修复吧。'); return; }
    battleBack = { name: G.sceneName, params: G.sceneParams, opts };
    G.go('battle', opts);
  };
  G.endBattle = (res) => {
    const b = battleBack; battleBack = null;
    if (!b) return;
    if (res.win) G.S.stats.wins++;
    if (!G.teamAlive()) {
      G.healAll(); G.go('ship', { room: 'medbay' });
      G.ui.toast('全队失去战斗能力，已被传送回萤火号修复。');
    } else {
      G.go(b.name, Object.assign(b.params || {}, { resume: true }));
    }
    G.save();
    if (b.opts.onEnd) { try { b.opts.onEnd(res); } catch (e) { console.error(e); } }
    G.emit('battleEnd', Object.assign({ kind: b.opts.kind, foes: b.opts.foes }, res));
  };

  // ---------- boot / loop ----------
  G.boot = () => {
    const cv = (G.canvas = document.getElementById('stage')), ctx = (G.ctx = cv.getContext('2d'));
    const wrap = document.getElementById('wrap');
    const fit = () => {
      const s = Math.min(window.innerWidth / G.W, window.innerHeight / G.H);
      wrap.style.transform = `translate(-50%,-50%) scale(${s})`; G.scale = s;
    };
    window.addEventListener('resize', fit); fit();
    const pt = (type) => (e) => {
      const r = cv.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * G.W, y = ((e.clientY - r.top) / r.height) * G.H;
      G.mouse = { x, y };
      if (type === 'down') G.audio.unlock();
      if (G.scene && G.scene.pointer) { try { G.scene.pointer(type, x, y); } catch (er) { console.error(er); } }
    };
    cv.addEventListener('pointerdown', pt('down')); cv.addEventListener('pointermove', pt('move')); cv.addEventListener('pointerup', pt('up'));
    window.addEventListener('keydown', (e) => { if (G.scene && G.scene.key) G.scene.key(e); });
    G.mouse = { x: 0, y: 0 };
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; G.t += dt;
      try {
        if (G.scene && G.scene.update) G.scene.update(dt);
        G.fx.update(dt);
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, G.W, G.H);
        if (G.scene && G.scene.draw) G.scene.draw(ctx);
        G.fx.draw(ctx);
      } catch (e) { console.error(e); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    G.load();
    G.go(G.scenes.title ? 'title' : 'ship');
  };
})();
