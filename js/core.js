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
    moss: { name: LL('苔', 'Moss'), color: '#5fbf6b' }, tide: { name: LL('潮', 'Tide'), color: '#4aa8e8' },
    flame: { name: LL('焰', 'Flame'), color: '#f0703c' }, bolt: { name: LL('雷', 'Bolt'), color: '#f2c832' },
    rock: { name: LL('岩', 'Rock'), color: '#b08a5a' }, gale: { name: LL('风', 'Gale'), color: '#8fd6c8' },
    star: { name: LL('星', 'Star'), color: '#b48cf0' },
    frost: { name: LL('霜', 'Frost'), color: '#9fdcf5' }, brawl: { name: LL('斗', 'Brawl'), color: '#d9624c' }, shade: { name: LL('影', 'Shade'), color: '#6a5d9a' },
    gear: { name: LL('械', 'Gear'), color: '#8fa3b5' }, venom: { name: LL('毒', 'Venom'), color: '#b0499b' }, chime: { name: LL('鸣', 'Chime'), color: '#f0a9c8' },
    plain: { name: LL('普', 'Plain'), color: '#cfc7b4' },
  };
  const STRONG = { moss: ['tide', 'rock', 'chime'], tide: ['flame', 'rock', 'gear'], flame: ['moss', 'gale', 'frost'], bolt: ['tide', 'gale', 'shade', 'gear'], rock: ['flame', 'bolt', 'frost'], gale: ['moss', 'star', 'brawl'], star: ['star', 'brawl', 'venom'],
    frost: ['moss', 'gale', 'venom'], brawl: ['rock', 'frost', 'plain', 'shade'], shade: ['star', 'gale', 'chime'],
    gear: ['frost', 'moss'], venom: ['moss', 'brawl'], chime: ['frost', 'gear'] };
  const WEAK = { moss: ['flame', 'gale', 'moss'], tide: ['moss', 'bolt', 'tide'], flame: ['tide', 'rock', 'flame'], bolt: ['rock', 'moss', 'bolt'], rock: ['moss', 'tide'], gale: ['bolt', 'rock'], star: [],
    frost: ['flame', 'tide', 'frost'], brawl: ['gale', 'star'], shade: ['brawl', 'bolt', 'shade'],
    gear: ['tide', 'bolt', 'gear'], venom: ['rock', 'gear', 'venom'], chime: ['rock', 'moss', 'chime'] };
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
    capsule: { name: LL('萤光胶囊', 'Glow Capsule'), kind: 'ball', mult: 1, price: 60, desc: LL('收容野生星灵的基础胶囊。', 'A basic capsule for befriending wild Lumens.') },
    capsule2: { name: LL('聚光胶囊', 'Beam Capsule'), kind: 'ball', mult: 1.6, price: 200, desc: LL('收容成功率更高。', 'A better chance of befriending.') },
    capsule3: { name: LL('极光胶囊', 'Aurora Capsule'), kind: 'ball', mult: 2.6, price: 800, desc: LL('高性能胶囊，对强大星灵也有效。', 'A high-grade capsule that works even on powerful Lumens.') },
    potion: { name: LL('修复喷雾', 'Mending Spray'), kind: 'heal', heal: 30, price: 50, desc: LL('恢复 30 点体力。', 'Restores 30 HP.') },
    potion2: { name: LL('修复凝胶', 'Mending Gel'), kind: 'heal', heal: 90, price: 150, desc: LL('恢复 90 点体力。', 'Restores 90 HP.') },
    potion3: { name: LL('全效修复舱', 'Full Mend Pod'), kind: 'heal', heal: 9999, price: 600, desc: LL('体力完全恢复。', 'Restores all HP.') },
    cure: { name: LL('净化剂', 'Cleanser'), kind: 'cure', price: 150, desc: LL('解除一切异常状态。', 'Clears any status condition.') },
    revive: { name: LL('唤醒晶片', 'Wake Chip'), kind: 'revive', price: 500, desc: LL('让倒下的星灵以一半体力苏醒。', 'Wakes a downed Lumen with half its HP.'), brief: LL('以一半体力苏醒。', 'Wakes with half HP.') },
    remint: { name: LL('性格重塑针', 'Nature Needle'), kind: 'nature', price: 1200, desc: LL('随机重塑一只星灵的性格。', "Randomly remakes one Lumen's Nature.") },
    notes: { name: LL('特训笔记', 'Training Notes'), kind: 'ev', price: 400, desc: LL('为一只星灵的指定能力增加 10 点学习力。', 'Adds 10 Training Points to one stat of your choice for one Lumen.') },
    reset: { name: LL('归零药水', 'Zeroing Tonic'), kind: 'evreset', price: 300, desc: LL('清空一只星灵的全部学习力，可重新分配。', "Clears all of one Lumen's Training Points so they can be spent again.") },
    battery: { name: LL('能量电池', 'Energy Cell'), kind: 'pp', price: 300, desc: LL('补满全部技能的使用次数。', 'Refills the uses of every move.'), brief: LL('补满技能次数。', 'Refills move uses.') },
    ore_moss: { name: LL('苔纹晶', 'Mosswork Crystal'), kind: 'ore', sell: 40, desc: LL('翠原星的矿物，可在商店出售。', 'A mineral from Verda. Can be sold at the shop.') },
    ore_tide: { name: LL('潮汐珠', 'Tidal Bead'), kind: 'ore', sell: 55, desc: LL('澜海星的矿物，可出售。', 'A mineral from Marea. Can be sold.') },
    ore_flame: { name: LL('熔心石', 'Moltheart Stone'), kind: 'ore', sell: 70, desc: LL('炽岩星的矿物，可出售。', 'A mineral from Ignea. Can be sold.') },
    ore_bolt: { name: LL('蓄电矿', 'Storecharge Ore'), kind: 'ore', sell: 85, desc: LL('霆云星的矿物，可出售。', 'A mineral from Volta. Can be sold.') },
    ore_rock: { name: LL('层岩核', 'Strata Core'), kind: 'ore', sell: 100, desc: LL('嶙峋星的矿物，可出售。', 'A mineral from Terron. Can be sold.') },
    ore_gale: { name: LL('风蚀羽晶', 'Windworn Plume'), kind: 'ore', sell: 120, desc: LL('穹风星的矿物，可出售。', 'A mineral from Aeria. Can be sold.') },
    ore_star: { name: LL('星尘结晶', 'Stardust Crystal'), kind: 'ore', sell: 200, desc: LL('星渊的稀有矿物，可出售。', 'A rare mineral from the Star Abyss. Can be sold.') },
    ore_frost: { name: LL('凝霜晶', 'Stillfrost Gem'), kind: 'ore', sell: 110, desc: LL('凛霜星的矿物，握在手里也不会化，可出售。', "A mineral from Gelida that won't melt even in your hand. Can be sold.") },
    ore_brawl: { name: LL('砺锋石', 'Whetstone Ore'), kind: 'ore', sell: 150, desc: LL('砺锋星的矿物，敲一下会嗡嗡作响，可出售。', 'A mineral from Agon that hums when you tap it. Can be sold.') },
    ore_venom: { name: LL('沼瞳脂', 'Bog-Eye Resin'), kind: 'ore', sell: 65, desc: LL('腐沼星的矿物，软的，会慢慢把气泡转向有人的一边，可出售。', 'A soft mineral from Mire. Its bubble slowly turns to face whoever is near. Can be sold.') },
    ore_gear: { name: LL('记忆合金锭', 'Memory Alloy'), kind: 'ore', sell: 80, desc: LL('锈环站的旧料，捏扁了会自己弹回齿轮的样子，可出售。', 'Old stock from Rust Ring Station. Squash it and it springs back into a gear. Can be sold.') },
    ore_shade: { name: LL('蚀月石', 'Moonbite Stone'), kind: 'ore', sell: 130, desc: LL('幽幕星的矿物，中间缺着一口，缺口里比夜还黑，可出售。', 'A mineral from Umbra with a bite missing from the middle, darker than night inside. Can be sold.') },
    ore_chime: { name: LL('回音砂晶', 'Echo Sandglass'), kind: 'ore', sell: 220, desc: LL('鸣砂星的矿物，贴在耳边能听见自己上一句话，可出售。', 'A mineral from Sonara. Hold it to your ear and you hear the last thing you said. Can be sold.') },
  };

  // ---------- state ----------
  G.newState = () => ({
    v: 1, name: LL('巡航员', 'Wayfarer'), coins: 500, team: [], box: [],
    bag: { capsule: 8, potion: 6 }, seen: {}, caught: {}, flags: {}, quests: {}, stats: { wins: 0, caught: 0, steps: 0 },
    tower: { best: 0 }, uid: 1, sound: true, started: false,
  });
  G.S = G.newState();
  G.saveNote = ''; // shown once after loading
  const KEY = 'starfirefly_save_v1';
  // another tab of the game saved after this one loaded: this tab stops saving, so it cannot write old progress over new
  let stale = false;
  try { window.addEventListener('storage', (e) => { if (e.key !== KEY || stale || e.newValue == null) return; stale = true; try { G.ui.toast(LL('另一个页面正在继续这份存档。这个页面不再保存，刷新后接着玩。', 'This save is being played in another tab. This tab has stopped saving; refresh to carry on here.'), 8000, { now: true }); } catch (x) { /* ignore */ } }); } catch (e) { /* no window in tests */ }
  G.save = () => { if (stale) return false; try { localStorage.setItem(KEY, JSON.stringify(G.S)); return true; } catch (e) { return false; } };
  // make a loaded state safe to use: drop creatures of unknown species, repair missing fields
  G.sanitize = (st) => {
    const d = G.newState(), obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
    for (const k of ['bag', 'seen', 'caught', 'flags', 'quests', 'stats', 'tower']) st[k] = Object.assign({}, d[k], obj(st[k]) || {});
    const fixMon = (m) => {
      if (!obj(m) || !G.SPECIES[m.sp]) return null;
      m.lv = G.clamp(Math.floor(+m.lv || 1), 1, 100); if (!(m.exp >= G.expFor(m.lv))) m.exp = G.expFor(m.lv);
      m.iv = G.clamp(Math.floor(+m.iv || 0), 0, 31); if (!G.NATURES[m.nat]) m.nat = 'n0';
      m.ev = Object.assign({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, obj(m.ev) || {});
      m.moves = (Array.isArray(m.moves) ? m.moves : []).filter((v) => v && G.MOVES[v.id]).slice(0, 4);
      if (!m.moves.length) m.moves = G.movesAt(m.sp, m.lv).map((id) => ({ id, pp: G.MOVES[id].pp }));
      if (!['burn', 'poison', 'para', 'sleep'].includes(m.status)) m.status = null;
      m.hp = G.clamp(Math.floor(+m.hp || 0), 0, G.statsOf(m).hp); if (!m.uid) m.uid = st.uid++;
      if (m.pend) { m.pend = (Array.isArray(m.pend) ? m.pend : []).filter((id) => G.MOVES[id] && !m.moves.some((v) => v.id === id)); if (!m.pend.length) delete m.pend; }
      delete m.wild; delete m.atkMul; delete m.defMul; return m;
    };
    st.uid = Math.max(1, Math.floor(+st.uid || 1));
    st.team = (Array.isArray(st.team) ? st.team : []).map(fixMon).filter(Boolean);
    st.box = (Array.isArray(st.box) ? st.box : []).map(fixMon).filter(Boolean);
    while (st.team.length > 6) st.box.push(st.team.pop());
    if (!st.team.length && st.box.length) st.team.push(st.box.shift());
    // the page was closed in a fight after everybody had fallen: the crew is patched up, as after a lost battle
    if (st.team.length && !st.team.some((m) => m.hp > 0)) { st.team.forEach(G.healMon); G.saveNote = LL('全队失去战斗能力，已在萤火号上修复。', 'Your whole team was down. They have been mended aboard the Firefly.'); }
    for (const k in st.bag) if (!G.ITEMS[k] || !(st.bag[k] > 0)) delete st.bag[k];
    st.coins = Math.max(0, Math.floor(+st.coins || 0)); st.name = String(st.name || d.name).slice(0, window.SF_LANG === 'en' ? 12 : 8);
    if (!st.team.length) st.started = false;
    return st;
  };
  G.load = () => {
    let raw = null; try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (raw) {
      try { const s = JSON.parse(raw); if (s && s.v === 1) { G.S = G.sanitize(Object.assign(G.newState(), s)); return true; } } catch (e) {}
      // unreadable save: keep a copy instead of silently overwriting it
      try { localStorage.setItem(KEY + '_bak', raw); localStorage.removeItem(KEY); } catch (e) {}
      G.saveNote = LL('旧存档无法读取，已另存一份备份。', 'The old save could not be read. A backup copy has been kept.');
    }
    const hot = window.claude && window.claude.hot && window.claude.hot.data;
    if (hot && hot.v === 1) { G.S = G.sanitize(Object.assign(G.newState(), hot)); return true; }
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
  // difficulty knobs (tuned by simulation, see tests/balance.mjs)
  G.TUNE = { wildAtk: 0.65, wildHp: 0.85, winRegen: 0.5, gentleLv: 12, bossHp: 1.3 };
  // natures (性格): +10% one stat, -10% another (never hp); up===down means neutral
  const NS = ['atk', 'def', 'spa', 'spd', 'spe'];
  const NAT_NAMES = [LL('憨厚', 'Earnest'), LL('勇猛', 'Fierce'), LL('莽撞', 'Reckless'), LL('刚直', 'Blunt'), LL('好斗', 'Scrappy'), LL('沉稳', 'Composed'), LL('踏实', 'Grounded'), LL('谨慎', 'Wary'), LL('固执', 'Stubborn'), LL('悠闲', 'Leisurely'), LL('机敏', 'Canny'), LL('好奇', 'Curious'), LL('认真', 'Diligent'), LL('专注', 'Focused'), LL('天马行空', 'Dreamy'), LL('温和', 'Kindly'), LL('细心', 'Attentive'), LL('文静', 'Soft-Spoken'), LL('坦率', 'Candid'), LL('淡定', 'Unfazed'), LL('急性子', 'Restless'), LL('活泼', 'Lively'), LL('顽皮', 'Mischievous'), LL('轻快', 'Breezy'), LL('随和', 'Easygoing')];
  G.NATURES = {};
  NS.forEach((up, i) => NS.forEach((down, j) => { const id = 'n' + (i * 5 + j); G.NATURES[id] = { id, name: NAT_NAMES[i * 5 + j], up, down }; }));
  G.STAT_NAMES = { hp: LL('体力', 'HP'), atk: LL('攻击', 'Attack'), def: LL('防御', 'Defense'), spa: LL('特攻', 'Spirit'), spd: LL('特防', 'Ward'), spe: LL('速度', 'Speed') };
  G.natureOf = (mon) => G.NATURES[mon.nat] || null;
  G.natureText = (mon) => { const n = G.natureOf(mon); if (!n) return LL('平和', 'Even'); return n.up === n.down ? LL(n.name + '（均衡）', n.name + ' (Balanced)') : LL(`${n.name}（${G.STAT_NAMES[n.up]}↑ ${G.STAT_NAMES[n.down]}↓）`, `${n.name} (${G.STAT_NAMES[n.up]}↑ ${G.STAT_NAMES[n.down]}↓)`); };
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
  G.POTENTIAL_NAMES = ['', LL('普通', 'Ordinary'), LL('良好', 'Good'), LL('优秀', 'Fine'), LL('卓越', 'Superb'), LL('璀璨', 'Brilliant')];
  G.statsOf = (mon) => {
    const b = G.SPECIES[mon.sp].base, L = mon.lv, iv = mon.iv || 0, e = mon.ev || {}, nat = G.NATURES[mon.nat];
    const f = (k) => {
      let v = Math.floor(((b[k] * 2 + iv + Math.floor((e[k] || 0) / 4)) * L) / 100) + 5;
      if (nat && nat.up !== nat.down) { if (nat.up === k) v = Math.floor(v * 1.1); else if (nat.down === k) v = Math.floor(v * 0.9); }
      if (mon.wild && (k === 'atk' || k === 'spa')) v = Math.max(1, Math.floor(v * G.TUNE.wildAtk));
      if (mon.atkMul && (k === 'atk' || k === 'spa')) v = Math.max(1, Math.floor(v * mon.atkMul)); // guardians tuned per planet
      if (mon.defMul && (k === 'def' || k === 'spd')) v = Math.max(1, Math.floor(v * mon.defMul));
      return v;
    };
    const hp = Math.floor(((b.hp * 2 + iv + Math.floor((e.hp || 0) / 4)) * L) / 100) + L + 10;
    return { hp: mon.wild ? Math.max(1, Math.floor(hp * G.TUNE.wildHp)) : hp, atk: f('atk'), def: f('def'), spa: f('spa'), spd: f('spd'), spe: f('spe') };
  };
  G.monName = (mon) => mon.nick || (mon.lum ? LL('辉光·', 'Radiant ') : '') + G.SPECIES[mon.sp].name;
  // Which known move makes room for a new one (ids). Returns the id to forget, or null to skip learning.
  // Keeps at least two attacking moves and never trades a stronger attack for a weaker one.
  G.forgetFor = (known, newId) => {
    if (known.length < 4) return undefined;
    const M = G.MOVES, isAtk = (id) => M[id].pow > 0, atk = known.filter(isAtk), stat = known.filter((id) => !isAtk(id));
    if (!isAtk(newId)) return stat.length ? stat[0] : atk.length > 2 ? atk.slice().sort((a, b) => M[a].pow - M[b].pow)[0] : null;
    if (stat.length && (atk.length < 3 || stat.length > 1)) return stat[0];
    const weakest = atk.slice().sort((a, b) => M[a].pow - M[b].pow)[0];
    if (weakest && M[weakest].pow < M[newId].pow) return weakest;
    return stat.length ? stat[0] : null;
  };
  G.movesAt = (spId, lv) => {
    const ids = [];
    for (const [l, id] of G.SPECIES[spId].learn) {
      if (l > lv || !G.MOVES[id] || ids.includes(id)) continue;
      const f = G.forgetFor(ids, id);
      if (f === null) continue;
      if (f !== undefined) ids.splice(ids.indexOf(f), 1);
      ids.push(id);
    }
    return ids;
  };
  G.makeMon = (spId, lv) => {
    const mon = { uid: G.S.uid++, sp: spId, lv, exp: G.expFor(lv), iv: G.randInt(0, 31), status: null, nick: '', nat: 'n' + G.randInt(0, 24), ev: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } };
    mon.moves = G.movesAt(spId, lv).map((id) => ({ id, pp: G.MOVES[id].pp }));
    mon.hp = G.statsOf(mon).hp;
    return mon;
  };
  // a wild creature met in the field: hits a little softer than a trained one, and below
  // G.TUNE.gentleLv it only knows neutral moves, so no starter is countered in its first fights
  // below G.TUNE.gentleLv a creature only uses neutral (普) moves, so nobody is countered while learning
  G.gentle = (mon) => {
    if (mon.lv < G.TUNE.gentleLv) {
      const plain = mon.moves.filter((m) => G.MOVES[m.id].el === 'plain');
      mon.moves = plain.length ? plain : [{ id: 'c_tackle', pp: G.MOVES.c_tackle ? G.MOVES.c_tackle.pp : 30 }];
    }
    return mon;
  };
  // 辉光体 (luminous variant): a rare wild individual with its own colours and a guaranteed high potential.
  // G.rollLum(k) is true with chance k/40 (k = 1 for ordinary spawns, higher at rare spots).
  G.rollLum = (k) => Math.random() < G.clamp(((G.TUNE && G.TUNE.lumRate) || 1 / 40) * (k || 1), 0, 1);
  G.makeWild = (spId, lv, opts) => {
    const mon = G.gentle(G.makeMon(spId, lv)); mon.wild = 1;
    if (opts && opts.lum) { mon.lum = 1; mon.iv = Math.max(mon.iv, G.randInt(26, 31)); }
    mon.hp = G.statsOf(mon).hp;
    return mon;
  };
  G.healMon = (mon) => { mon.hp = G.statsOf(mon).hp; mon.status = null; mon.moves.forEach((m) => { m.pp = G.MOVES[m.id].pp; }); };
  G.healAll = () => G.S.team.forEach(G.healMon);
  G.teamAlive = () => G.S.team.some((m) => m.hp > 0);
  G.markSeen = (sp) => { G.S.seen[sp] = 1; };
  // add a caught/gift mon; returns 'team' or 'box'
  G.addMon = (mon) => {
    delete mon.wild; mon.hp = Math.min(mon.hp, G.statsOf(mon).hp);
    G.S.seen[mon.sp] = 1; G.S.caught[mon.sp] = 1;
    if (G.S.team.length < 6) { G.S.team.push(mon); return 'team'; }
    G.S.box.push(mon); return 'box';
  };
  // exp yield for defeating `foe`
  G.expYield = (foe, boss) => Math.max(1, Math.floor(((G.SPECIES[foe.sp].expY || 60) * foe.lv) / 7 * (1 + foe.lv / 30) * (boss ? 1.5 : 1)));
  // gives exp, applies level ups / new moves / evolution. returns events:
  // {t:'lv',lv} {t:'learn',move,forgot:id|null} {t:'pend',move} {t:'evolve',from,to}
  // Four moves known: the new one waits in mon.pend and the player chooses (js/learn_ui.js). G.autoLearn = true (the
  // default without a page, e.g. in simulations) picks the move to forget by itself and reports 'learn' with `forgot`.
  G.autoLearn = typeof document === 'undefined';
  G.gainExp = (mon, n) => {
    const ev = []; if (mon.lv >= 100) return ev;
    mon.exp += n;
    while (mon.lv < 100 && mon.exp >= G.expFor(mon.lv + 1)) {
      const before = G.statsOf(mon).hp;
      mon.lv++; ev.push({ t: 'lv', lv: mon.lv });
      const learnNow = (spId) => {
        for (const [l, id] of G.SPECIES[spId].learn) {
          if (l === mon.lv && G.MOVES[id] && !mon.moves.some((m) => m.id === id)) {
            if (!G.autoLearn && mon.moves.length >= 4) {
              if (!(mon.pend || []).includes(id)) { mon.pend = (mon.pend || []).concat(id); ev.push({ t: 'pend', move: id }); }
              continue;
            }
            const f = G.forgetFor(mon.moves.map((m) => m.id), id);
            if (f === null) continue; // nothing worth giving up for it (the training pod can still teach it)
            if (f !== undefined) mon.moves.splice(mon.moves.findIndex((m) => m.id === f), 1);
            mon.moves.push({ id, pp: G.MOVES[id].pp }); ev.push({ t: 'learn', move: id, forgot: f || null });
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
  // Capture chance of one throw. HP term: 0.45 at full HP → 1 at 1 HP; rarity term (rate/255)^0.5 softens the
  // penalty for rarer species; creatures below the gentle level are 30% easier; a status condition gives ×1.5.
  // `fails` = failed throws already made in this battle: each adds 8 points, so a stubborn target still gives in.
  G.catchChance = (mon, ballMult, fails) => {
    const max = G.statsOf(mon).hp, rate = G.SPECIES[mon.sp].rate || 120;
    const hpF = 1 - 0.55 * G.clamp(mon.hp / max, 0, 1);
    const early = mon.lv < ((G.TUNE && G.TUNE.gentleLv) || 10) ? 1.3 : 1;
    return G.clamp(hpF * Math.pow(rate / 255, 0.5) * (ballMult || 1) * (mon.status ? 1.5 : 1) * early + 0.08 * (fails || 0), 0.05, 1);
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
    if (G.sceneName === 'battle' || battleBack) return;            // already fighting: never stack battles
    if (!G.teamAlive()) { G.ui.toast(LL('队伍里没有能战斗的星灵，先回飞船修复吧。', 'No Lumen on your team can fight. Go back to the ship and mend first.')); return; }
    battleBack = { name: G.sceneName, params: G.sceneParams, opts };
    G.go('battle', opts);
  };
  G.endBattle = (res) => {
    const b = battleBack; battleBack = null;
    if (!b) return;
    if (res.win) G.S.stats.wins++;
    // catch your breath: able team members recover part of their HP after a won or caught battle
    if (res.win || res.caught) G.S.team.forEach((m) => { if (m.hp > 0) { const mx = G.statsOf(m).hp; m.hp = Math.min(mx, m.hp + Math.ceil(mx * G.TUNE.winRegen)); m.moves.forEach((v) => { const pp = G.MOVES[v.id].pp; v.pp = Math.min(pp, v.pp + Math.ceil(pp * 0.25)); }); } });
    if (!G.teamAlive()) {
      G.healAll(); G.go('ship', { room: 'medbay' });
      G.ui.toast(LL('全队失去战斗能力，已被传送回萤火号修复。', 'Your whole team is down. You were brought back to the Firefly to mend.'));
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
    const rot = document.getElementById('rotate');
    const fit = () => {
      const vv = window.visualViewport, w = vv ? vv.width : window.innerWidth, h = vv ? vv.height : window.innerHeight;
      const s = Math.min(w / G.W, h / G.H);
      wrap.style.transform = `translate(-50%,-50%) scale(${s})`; G.scale = s;
      if (rot) rot.style.display = h > w * 1.15 && w < 700 ? 'flex' : 'none'; // phone held upright: ask to turn it
    };
    window.addEventListener('resize', fit); window.addEventListener('orientationchange', fit);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
    fit(); setTimeout(fit, 300); setTimeout(fit, 1200);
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
    // autosave: when the tab is hidden or closed, and every 30 s while playing (never mid-battle state loss: battles are not persisted)
    const auto = () => { if (G.S.started && G.sceneName !== 'title' && G.sceneName !== 'intro') G.save(); };
    window.addEventListener('pagehide', auto); document.addEventListener('visibilitychange', () => { if (document.hidden) auto(); });
    setInterval(auto, 30000);
    G.go(G.scenes.title ? 'title' : 'ship');
    if (G.saveNote) setTimeout(() => G.ui.toast(G.saveNote, 5000), 600);
  };
})();
