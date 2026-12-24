// 星萤远征 planets: 7 planets x 3 areas (landing / middle / deep+guardian). Data only.
(function () {
  const WALK = { x0: 40, y0: 320, x1: 920, y1: 570 };

  // Where exits, people, ores and the guardian stand, per area (land / mid / deep). Ponds, rocks, plants and
  // habitats around them are in js/terrain.js (same coordinates); keep every spot on walkable ground.
  const LAYOUT = {
    verda: [{ back: [232, 356], next: [884, 408], npcs: [[372, 396], [690, 404]], ores: [[120, 448], [470, 545], [668, 548]] },
      { back: [76, 455], next: [880, 366], npcs: [[215, 368], [690, 548]], ores: [[690, 350], [330, 556], [905, 440]] },
      { back: [80, 420], boss: [720, 445], npcs: [[245, 408]], ores: [[90, 540], [565, 510], [905, 520]] }],
    marea: [{ back: [76, 450], next: [880, 362], npcs: [[440, 372], [250, 500]], ores: [[130, 552], [640, 470], [810, 400]] },
      { back: [76, 455], next: [888, 462], npcs: [[545, 352], [628, 556]], ores: [[740, 352], [376, 362], [330, 446]] },
      { back: [76, 432], boss: [720, 445], npcs: [[470, 356]], ores: [[196, 500], [500, 486], [902, 500]] }],
    pyra: [{ back: [76, 450], next: [846, 372], npcs: [[330, 372], [500, 462]], ores: [[400, 348], [890, 470], [600, 555]] },
      { back: [76, 392], next: [884, 530], npcs: [[222, 392], [706, 352]], ores: [[466, 350], [100, 480], [486, 556]] },
      { back: [122, 362], boss: [720, 445], npcs: [[222, 400]], ores: [[90, 540], [640, 520], [620, 362]] }],
    volta: [{ back: [130, 466], next: [886, 450], npcs: [[620, 362], [560, 470]], ores: [[215, 546], [120, 352], [765, 438]] },
      { back: [76, 462], next: [880, 372], npcs: [[575, 372], [636, 540]], ores: [[224, 352], [120, 552], [785, 472]] },
      { back: [76, 440], boss: [720, 445], npcs: [[258, 424]], ores: [[100, 548], [520, 420], [904, 480]] }],
    terron: [{ back: [76, 420], next: [886, 360], npcs: [[310, 366], [470, 470]], ores: [[545, 346], [200, 460], [880, 468]] },
      { back: [76, 425], next: [470, 356], npcs: [[372, 346], [462, 520]], ores: [[776, 350], [215, 545], [905, 420]] },
      { back: [76, 440], boss: [720, 440], npcs: [[272, 400]], ores: [[140, 502], [270, 556], [900, 500]] }],
    aeris: [{ back: [76, 446], next: [886, 446], npcs: [[262, 380], [590, 440]], ores: [[90, 552], [470, 352], [800, 520]] },
      { back: [76, 450], next: [886, 450], npcs: [[508, 444], [735, 530]], ores: [[496, 352], [228, 360], [368, 556]] },
      { back: [76, 446], boss: [720, 442], npcs: [[262, 398]], ores: [[110, 352], [500, 400], [905, 500]] }],
    nebula: [{ back: [140, 366], next: [878, 388], npcs: [[232, 440], [640, 460]], ores: [[110, 545], [540, 470], [890, 530]] },
      { back: [76, 460], next: [484, 362], npcs: [[572, 400], [650, 540]], ores: [[742, 352], [90, 360], [330, 480]] },
      { back: [76, 432], boss: [720, 440], npcs: [[330, 478]], ores: [[800, 495], [600, 500], [905, 460]] }],
  };

  function spawnsFor(cfg, kind, lvMin, lvMax) {
    const e = cfg.el, list = [];
    const add = (sp, w, a, b) => list.push({ sp, lvMin: a, lvMax: b, weight: w });
    const span = lvMax - lvMin;
    // 普 (plain) creatures are the common sight of every landing zone: they counter nobody, so a
    // new pilot's first fights are fair with any starter. On the first planet they are the majority.
    const first = cfg.id === 'verda';
    const plainAt = (line, lv) => { let sp = 'plain_' + line + 'a'; while (G.SPECIES[sp] && G.SPECIES[sp].evo && lv >= G.SPECIES[sp].evo.lv + 2) sp = G.SPECIES[sp].evo.to; return sp; };
    if (kind === 0) {
      add(plainAt('1', lvMin), first ? 50 : 14, lvMin, lvMax);
      add(plainAt('2', lvMin), first ? 30 : 8, lvMin, lvMax);
      add(e + '_1a', first ? 12 : 50, lvMin, lvMin + Math.ceil(span / 2));
      add(e + '_2a', first ? 8 : 28, lvMin, lvMax);
    } else if (kind === 1) {
      if (first) { add(plainAt('1', lvMin), 22, lvMin, lvMax); add(plainAt('2', lvMin), 12, lvMin, lvMax); }
      add(e + '_1a', 30, lvMin, lvMax - 1);
      add(e + '_2a', 25, lvMin, lvMax);
      add(e + '_1b', 25, lvMin + 1, lvMax);
      add(e + '_2b', 10, lvMin + 1, lvMax);
      add(e + '_3a', 6, lvMin + 1, lvMax); // the hidden line: only at the area's rare spot (js/terrain.js)
    } else {
      add(e + '_1b', 30, lvMin, lvMax);
      add(e + '_2b', 25, lvMin, lvMax);
      add(e + '_3a', 14, lvMin, lvMax);
      (cfg.extra || []).forEach((sp) => add(sp, 10, lvMin - 2, lvMax - 2));
    }
    // a wild creature's evolution stage must fit its level: nothing evolved shows up below its evolution level
    const stageFor = (sp, lv) => {
      let base = sp; for (;;) { const prev = Object.keys(G.SPECIES).find((k) => G.SPECIES[k].evo && G.SPECIES[k].evo.to === base); if (!prev) break; base = prev; }
      let cur = base; while (G.SPECIES[cur] && G.SPECIES[cur].evo && lv >= G.SPECIES[cur].evo.lv) cur = G.SPECIES[cur].evo.to;
      return cur;
    };
    const merged = [];
    list.forEach((x) => { if (!G.SPECIES[x.sp]) return; const sp = stageFor(x.sp, x.lvMin), m = merged.find((y) => y.sp === sp); if (m) { m.weight += x.weight; m.lvMin = Math.min(m.lvMin, x.lvMin); m.lvMax = Math.max(m.lvMax, x.lvMax); } else merged.push(Object.assign({}, x, { sp })); });
    return merged;
  }

  function buildPlanet(cfg) {
    const [lo, hi] = cfg.lv, third = (hi - lo) / 3;
    const ranges = [
      [lo, Math.round(lo + third)],
      [Math.round(lo + third), Math.round(lo + 2 * third)],
      [Math.round(lo + 2 * third), hi],
    ];
    const ids = [cfg.id + '_1', cfg.id + '_2', cfg.id + '_3'];
    const names = cfg.areaNames;
    const npc = (i, x, y) => {
      const n = cfg.npcs[i];
      return { id: cfg.id + '_n' + (i + 1), name: n.name, kind: n.kind, x, y, dialog: n.d, gift: n.gift || null, heal: !!n.heal };
    };
    const ores = (lay) => lay.ores.slice(0, 3).map((p) => ({ item: 'ore_' + cfg.el, x: p[0], y: p[1] }));
    const [land, mid, deep] = LAYOUT[cfg.id];
    const areas = [
      {
        id: ids[0], name: names[0], backdrop: { theme: cfg.theme, variant: 0, seed: cfg.seed },
        walk: Object.assign({}, WALK), spawns: spawnsFor(cfg, 0, ranges[0][0], ranges[0][1]), maxWild: 3,
        ores: ores(land),
        exits: [
          { x: land.back[0], y: land.back[1], to: 'ship', label: '返回萤火号' },
          { x: land.next[0], y: land.next[1], to: ids[1], label: '前往 ' + names[1] },
        ],
        npcs: [npc(0, ...land.npcs[0]), npc(1, ...land.npcs[1])],
        boss: null,
      },
      {
        id: ids[1], name: names[1], backdrop: { theme: cfg.theme, variant: 1, seed: cfg.seed + 37 },
        walk: Object.assign({}, WALK), spawns: spawnsFor(cfg, 1, ranges[1][0], ranges[1][1]), maxWild: 4,
        ores: ores(mid),
        exits: [
          { x: mid.back[0], y: mid.back[1], to: ids[0], label: '返回 ' + names[0] },
          { x: mid.next[0], y: mid.next[1], to: ids[2], label: '前往 ' + names[2] },
        ],
        npcs: [npc(2, ...mid.npcs[0]), npc(3, ...mid.npcs[1])],
        boss: null,
      },
      {
        id: ids[2], name: names[2], backdrop: { theme: cfg.theme, variant: 2, seed: cfg.seed + 71 },
        walk: Object.assign({}, WALK), spawns: spawnsFor(cfg, 2, ranges[2][0], ranges[2][1]), maxWild: 5,
        ores: ores(deep),
        exits: [{ x: deep.back[0], y: deep.back[1], to: ids[1], label: '返回 ' + names[1] }],
        npcs: [npc(4, ...deep.npcs[0])],
        boss: { sp: cfg.el + '_4x', lv: cfg.boss.lv, hp: cfg.boss.hp || 1, atk: cfg.boss.atk || 1, def: cfg.boss.def || 1, x: deep.boss[0], y: deep.boss[1], name: cfg.boss.name, intro: cfg.boss.intro, flag: 'boss_' + cfg.id },
      },
    ];
    return { id: cfg.id, name: cfg.name, el: cfg.el, desc: cfg.desc, color: cfg.color, unlock: cfg.unlock, lv: cfg.lv, areas };
  }

  const PLANETS = [
    // ---------------- 翠原星 verda ----------------
    {
      id: 'verda', name: '翠原星', el: 'moss', color: '#5fbf6b', unlock: null, lv: [2, 9], theme: 'forest', seed: 101,
      desc: '一颗被柔软苔毯覆盖的绿色星球，空气里飘着花粉般的微光，是新手巡航员的第一站。',
      areaNames: ['萤火降落坪', '苔毯林地', '古树深处'],
      boss: { lv: 8, hp: 1, atk: 0.72, def: 0.62, name: '千年苔王', intro: ['沙沙……沙沙……整片林子都在颤动。', '一只披着厚厚苔衣的巨大星灵挡在古树前。', '（它的根扎在土里，每回合都会恢复一点体力——带上修复喷雾，让伙伴们轮流上场吧。）', '它低声轰鸣：想通过这里，先让我看看你和星灵的默契！'] },
      npcs: [
        { name: '小满', kind: 'kid', d: ['哇，你就是新来的巡航员吗？', '草丛里会跳出野生星灵，点它们就能开始战斗啦！', '先把它打到体力很低，再扔萤光胶囊，成功率会高很多。'], gift: { item: 'capsule', n: 3 } },
        { name: '老驾驶员 杜衡', kind: 'pilot', d: ['萤火号的降落坪是我亲手选的地方，平整吧？', '地上闪光的小石头是苔纹晶，捡起来可以在商店卖钱。'] },
        { name: '护理机 青芽', kind: 'robot', d: ['滴——我是青芽，负责这片林地的星灵护理。', '来，靠近一点，全队修复中……', '修复完成！别太勉强，受伤了随时回来找我。'], heal: true },
        { name: '研究员 苏桐', kind: 'scientist', d: ['苔系星灵怕火焰，也怕疾风，但很能吸收潮水的力量。', '带一只焰系或风系的伙伴，在这里会轻松不少。'], gift: { item: 'potion', n: 2 } },
        { name: '守林长者 木昙', kind: 'elder', d: ['再往前就是古树的心脏，千年苔王就睡在那里。', '它并不凶恶，只是想确认来者是否值得信赖。', '带足修复喷雾，去吧，孩子。'], gift: { item: 'potion', n: 2 } },
      ],
    },
    // ---------------- 澜海星 marea ----------------
    {
      id: 'marea', name: '澜海星', el: 'tide', color: '#4aa8e8', unlock: 'boss_verda', lv: [9, 16], theme: 'ocean', seed: 202,
      desc: '蔚蓝的海洋星球，浅滩上漂浮着发光的水母灯，潮汐每天都会改变岛屿的形状。',
      areaNames: ['贝壳栈桥', '珊瑚浅滩', '深蓝海沟'],
      boss: { lv: 15, hp: 1.05, atk: 0.9, def: 0.8, name: '深海歌者', intro: ['海水忽然安静下来，远处传来悠长的鲸鸣般的歌声。', '一只披着蓝色光纹的星灵从海沟中缓缓升起。', '它的歌声在说：翠原的朋友，让我听听你的心跳吧！'] },
      npcs: [
        { name: '渔夫 阿潮', kind: 'pilot', d: ['这座栈桥是用贝壳和旧飞船零件搭起来的。', '潮系星灵最怕雷电，也不太喜欢苔藤缠身。', '带上雷系伙伴，水里的家伙就好对付了。'], gift: { item: 'capsule', n: 3 } },
        { name: '小贝', kind: 'kid', d: ['我在沙滩上捡到好多亮晶晶的潮汐珠！', '你要是也捡到了，可以拿去商店换钱买胶囊哦。'] },
        { name: '护理机 浪花', kind: 'robot', d: ['咕噜噜——我是浪花，会用温热的泡泡修复星灵。', '请站好，泡泡浴开始……', '全部修复完毕，海风也很舒服吧？'], heal: true },
        { name: '海洋学者 洛汐', kind: 'scientist', d: ['星灵的技能次数有限，用完了只能硬撑着打。', '有时间的话多带几瓶修复喷雾，也备一块能量电池。'], gift: { item: 'potion2', n: 1 } },
        { name: '灯塔守望者 海伯', kind: 'elder', d: ['海沟里住着一位会唱歌的守护者，大家叫它深海歌者。', '它的歌声能让整片海安定下来，但对不速之客可不客气。', '准备好再下去，别被它的海浪冲昏了头。'], gift: { item: 'cure', n: 2 } },
      ],
    },
    // ---------------- 炽岩星 pyra ----------------
    {
      id: 'pyra', name: '炽岩星', el: 'flame', color: '#f0703c', unlock: 'boss_marea', lv: [16, 24], theme: 'volcano', seed: 303,
      extra: ['moss_1a', 'tide_1a'],
      desc: '火山密布的赤红星球，熔岩河在黑色岩原间流淌，夜晚像一条条发光的丝带。',
      areaNames: ['余烬营地', '熔岩河谷', '炎心火山口'],
      boss: { lv: 23, hp: 1.1, name: '熔炉君主', intro: ['脚下的岩石开始发烫，火山口喷出一道赤红的光柱。', '一只浑身燃着炉火的巨大星灵缓步走来。', '它咆哮道：能走到这里的巡航员不多，让我的火焰来考验你！'] },
      npcs: [
        { name: '营地管理员 赤砂', kind: 'pilot', d: ['欢迎来到余烬营地，这里的地面是温的，睡觉特别舒服。', '焰系星灵怕潮水和岩石，别让它们站在河边。'], gift: { item: 'potion2', n: 1 } },
        { name: '小炭', kind: 'kid', d: ['我家的星灵打喷嚏都会冒火星，可厉害了！', '被灼伤的星灵每回合会掉血，记得带净化剂哦。'], gift: { item: 'cure', n: 1 } },
        { name: '护理机 暖炉', kind: 'robot', d: ['哔——我是暖炉，热乎乎的修复舱已就绪。', '全队进舱……修复中……', '好啦，浑身暖洋洋，再战三百回合没问题！'], heal: true },
        { name: '地质学者 玄岩', kind: 'scientist', d: ['熔心石是火山深处凝结的矿物，能量非常稳定。', '河谷里偶尔能看到别的星球的小星灵，它们是被气流带来的。'], gift: { item: 'capsule2', n: 2 } },
        { name: '老工匠 烬叔', kind: 'elder', d: ['火山口的熔炉君主守了这座山几百年。', '它的招式又热又猛，潮系的伙伴会是你最好的盾牌。', '去吧，别忘了把胶囊带够。'], gift: { item: 'potion2', n: 2 } },
      ],
    },
    // ---------------- 霆云星 volta ----------------
    {
      id: 'volta', name: '霆云星', el: 'bolt', color: '#f2c832', unlock: 'boss_pyra', lv: [23, 31], theme: 'storm', seed: 404,
      extra: ['tide_1a', 'flame_1a'],
      desc: '终年被雷云包裹的高空星球，云层之间闪烁着金色的电弧，空气里有淡淡的臭氧味。',
      areaNames: ['避雷港', '积云回廊', '雷鸣塔顶'],
      boss: { lv: 29, hp: 1.1, atk: 0.75, name: '雷霆领主', intro: ['天空被一道金色的闪电劈成两半。', '一只环绕着电弧的威严星灵悬停在塔顶。', '它的声音像滚雷：渺小的巡航员，让我看看你的勇气有多亮！'] },
      npcs: [
        { name: '港务员 闪铃', kind: 'pilot', d: ['避雷港的铜塔每天要挨上百道闪电，所以大家都很淡定。', '雷系星灵最怕岩石，地面上的石头能帮它们卸电。'] },
        { name: '小霹', kind: 'kid', d: ['嘿嘿，我的头发每次打雷都会竖起来！', '麻痹的星灵有时候动不了，这可是翻盘的好机会。'], gift: { item: 'capsule2', n: 2 } },
        { name: '护理机 蓄电', kind: 'robot', d: ['嗡——我是蓄电，我的电能刚好可以用来修复。', '请勿触碰裸露线路……修复中……', '电量充足！你的队伍也满格了。'], heal: true },
        { name: '气象学者 岚星', kind: 'scientist', d: ['积云回廊里的风向每分钟都在变。', '蓄电矿能储存闪电的能量，市场上很抢手。', '多收集一些，换点好用的道具吧。'], gift: { item: 'battery', n: 1 } },
        { name: '塔守 雷伯', kind: 'elder', d: ['塔顶的雷霆领主从不主动攻击，只会回应真正想挑战它的人。', '它的速度很快，想赢就得先学会抢先出手。', '愿萤光与你同在。'], gift: { item: 'potion2', n: 2 } },
      ],
    },
    // ---------------- 嶙峋星 terron ----------------
    {
      id: 'terron', name: '嶙峋星', el: 'rock', color: '#b08a5a', unlock: 'boss_volta', lv: [30, 38], theme: 'canyon', seed: 505,
      extra: ['flame_1a', 'bolt_1a'],
      desc: '由巨大峡谷和层叠岩柱组成的荒原星球，岩壁上藏着古老的纹路，据说记录着星灵的起源。',
      areaNames: ['赭石营', '回声峡谷', '裂层遗迹'],
      boss: { lv: 37, hp: 1.15, atk: 0.85, name: '岩脊巨像', intro: ['大地发出沉闷的低吼，遗迹的石门缓缓打开。', '一尊布满古老纹路的巨大星灵从岩层中站起。', '它的声音像山崩：刚强的人我见过很多，你的信念够硬吗？'] },
      npcs: [
        { name: '勘探队长 岩姐', kind: 'pilot', d: ['赭石营是勘探队的基地，欢迎歇脚。', '岩系星灵怕潮水和苔藤，皮厚但并非无敌。'], gift: { item: 'potion2', n: 2 } },
        { name: '小砾', kind: 'kid', d: ['峡谷里喊一声，要过好久才会听到回声！', '我昨天听到的回声里，好像混进了星灵的叫声。'] },
        { name: '护理机 磐石', kind: 'robot', d: ['咚——我是磐石，沉稳可靠的护理机。', '请排好队，一个一个来……', '全员修复完成，稳稳当当。'], heal: true },
        { name: '考古学者 古砚', kind: 'scientist', d: ['遗迹的壁画里画着一只巨大的岩系星灵，被称作守护者。', '层岩核是岩壁深处的结晶，可以出售换取资金。'], gift: { item: 'capsule2', n: 2 } },
        { name: '拾遗老人 石伯', kind: 'elder', d: ['遗迹最深处就是岩脊巨像的居所。', '它站了几千年，只为等待一位真心的挑战者。', '带上你最强的伙伴吧。'], gift: { item: 'revive', n: 1 } },
      ],
    },
    // ---------------- 穹风星 aeris ----------------
    {
      id: 'aeris', name: '穹风星', el: 'gale', color: '#8fd6c8', unlock: 'boss_terron', lv: [37, 46], theme: 'sky', seed: 606,
      extra: ['moss_1a', 'bolt_1a', 'rock_1a'],
      desc: '漂浮在高空的群岛星球，岛与岛之间由气流桥相连，一抬头就是望不到边的云海。',
      areaNames: ['云阶码头', '浮岛长廊', '苍穹之巅'],
      boss: { lv: 45, hp: 1.2, atk: 0.9, name: '苍穹之翼', intro: ['云海忽然向两侧散开，一道青色的气旋拔地而起。', '一只展开巨大羽翼的星灵从高天缓缓降落。', '它清亮地鸣叫：乘风而来的人，让我看看你能飞多高！'] },
      npcs: [
        { name: '码头调度 云舟', kind: 'pilot', d: ['云阶码头每天都有飞船靠岸，今天风不大。', '风系星灵不怕苔藤，但怕雷电和岩石，记住啦。'], gift: { item: 'potion2', n: 2 } },
        { name: '小翎', kind: 'kid', d: ['我想有一对会飞的翅膀！', '听说山顶的风里藏着很罕见的星灵，可我不敢去。'], gift: { item: 'capsule2', n: 2 } },
        { name: '护理机 轻羽', kind: 'robot', d: ['呼——我是轻羽，让暖风带走你们的疲惫。', '请放松……修复中……', '好了，现在轻得像羽毛一样。'], heal: true },
        { name: '气流工程师 衡风', kind: 'scientist', d: ['风蚀羽晶会在强风中慢慢生长，每一颗都很漂亮。', '长廊里的气流桥有时会反向，所以走路要稳。'], gift: { item: 'battery', n: 1 } },
        { name: '观云老者 天泽', kind: 'elder', d: ['苍穹之翼栖息在最高的那座岛上。', '它的羽翼能卷起龙卷，也能托起迷路的旅人。', '请带着善意去见它。'], gift: { item: 'potion3', n: 1 } },
      ],
    },
    // ---------------- 星渊 nebula ----------------
    {
      id: 'nebula', name: '星渊', el: 'star', color: '#b48cf0', unlock: 'boss_aeris', lv: [45, 56], theme: 'nebula', seed: 707,
      extra: ['tide_1a', 'flame_1a', 'gale_1a', 'rock_1a'],
      desc: '悬浮在星云深处的神秘区域，脚下是流动的星光，传说所有星灵都从这里诞生。',
      areaNames: ['微光渡口', '星云回廊', '诞生之环'],
      boss: { lv: 54, hp: 1.25, atk: 0.9, name: '星渊主宰', intro: ['星光汇聚成漩涡，整片星云安静得能听见心跳。', '一只披着银河的星灵缓缓睁开了眼睛。', '它低语道：从翠原到这里，你和你的伙伴走了很远，让我见证最后的羁绊吧！'] },
      npcs: [
        { name: '引渡人 辰影', kind: 'elder', d: ['欢迎来到星渊，巡航员。', '这里的每一粒星尘，都曾是某只星灵的第一声啼哭。'], gift: { item: 'potion3', n: 1 } },
        { name: '小萤', kind: 'kid', d: ['你看，星星在跟着我们走呢！', '萤火号也是被星光指引才找到这里的吗？'], gift: { item: 'capsule3', n: 2 } },
        { name: '护理机 星泉', kind: 'robot', d: ['叮——我是星泉，用星光为你们修复。', '请安静地闭上眼睛……', '修复完成，愿星光照亮你的旅程。'], heal: true },
        { name: '星图学者 观澜', kind: 'scientist', d: ['星尘结晶是这里最珍贵的矿物，在商店里价格很高。', '星系星灵能克制同属星系的伙伴，也只怕它们自己。', '带上你最信任的队伍吧。'], gift: { item: 'revive', n: 2 } },
        { name: '守环长老 无垠', kind: 'elder', d: ['诞生之环的深处，星渊主宰正在等你。', '它是这片星云的守护者，也是你旅程的最后一道考验。', '不要怕，你身边有这么多伙伴。'], gift: { item: 'potion3', n: 2 } },
      ],
    },
  ];

  PLANETS.forEach((cfg) => G.addPlanet(buildPlanet(cfg)));
})();
