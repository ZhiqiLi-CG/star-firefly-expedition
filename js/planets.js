// 星萤远征 planets: 7 main planets + 6 optional outer-ring places, 3 areas each (landing / middle / deep+guardian). Data only.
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
    glacia: [{ back: [114, 452], next: [884, 384], npcs: [[232, 380], [668, 388]], ores: [[110, 552], [452, 476], [896, 540]] },
      { back: [76, 440], next: [886, 552], npcs: [[210, 378], [470, 536]], ores: [[560, 352], [110, 556], [900, 416]] },
      { back: [76, 436], boss: [720, 445], npcs: [[246, 402]], ores: [[96, 548], [560, 492], [905, 520]] }],
    agon: [{ back: [76, 432], next: [884, 400], npcs: [[296, 388], [560, 396]], ores: [[110, 552], [420, 446], [900, 480]] },
      { back: [76, 440], next: [886, 462], npcs: [[190, 376], [810, 392]], ores: [[470, 446], [96, 552], [896, 552]] },
      { back: [76, 436], boss: [720, 445], npcs: [[258, 402]], ores: [[96, 552], [500, 500], [905, 540]] }],
    mire: [{ back: [76, 440], next: [884, 384], npcs: [[220, 384], [600, 392]], ores: [[110, 552], [540, 352], [884, 552]] },
      { back: [76, 440], next: [886, 500], npcs: [[214, 384], [470, 536]], ores: [[400, 352], [110, 556], [900, 376]] },
      { back: [76, 436], boss: [720, 445], npcs: [[246, 402]], ores: [[96, 552], [560, 504], [905, 530]] }],
    ferra: [{ back: [76, 440], next: [884, 400], npcs: [[250, 384], [600, 390]], ores: [[110, 552], [460, 352], [900, 540]] },
      { back: [76, 440], next: [886, 552], npcs: [[176, 384], [466, 404]], ores: [[470, 350], [104, 556], [900, 420]] },
      { back: [76, 436], boss: [720, 445], npcs: [[246, 402]], ores: [[96, 552], [530, 512], [905, 530]] }],
    umbra: [{ back: [76, 440], next: [884, 392], npcs: [[300, 384], [620, 392]], ores: [[96, 556], [390, 352], [890, 552]] },
      { back: [76, 440], next: [886, 460], npcs: [[210, 384], [606, 552]], ores: [[330, 352], [110, 560], [900, 372]] },
      { back: [76, 436], boss: [720, 445], npcs: [[246, 402]], ores: [[96, 552], [530, 512], [905, 530]] }],
    sona: [{ back: [76, 440], next: [884, 400], npcs: [[240, 384], [580, 392]], ores: [[110, 552], [410, 352], [900, 540]] },
      { back: [76, 440], next: [886, 552], npcs: [[200, 384], [480, 540]], ores: [[470, 350], [104, 556], [900, 446]] },
      { back: [76, 436], boss: [720, 445], npcs: [[246, 402]], ores: [[96, 552], [536, 512], [905, 530]] }],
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
    ((cfg.visit || [])[kind] || []).forEach((sp) => add(sp, 14, lvMin, lvMax)); // common guests from other planets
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
      boss: { lv: 8, hp: 1, atk: 0.55, def: 0.5, name: '千年苔王', intro: ['沙沙……沙沙……整片林子都在颤动。', '一只披着厚厚苔衣的巨大星灵挡在古树前。', '（它的根扎在土里，每回合都会恢复一点体力——带上修复喷雾，让伙伴们轮流上场吧。）', '它低声轰鸣：走太快的人，会把伙伴丢在身后。来，让我看看你回不回头。'] },
      npcs: [
        { name: '小满', kind: 'kid', d: ['哇，你就是新来的巡航员吗？', '草丛里会跳出野生星灵，点它们就能开始战斗啦！', '先把它打到体力很低，再扔萤光胶囊，成功率会高很多。'], gift: { item: 'capsule', n: 3 } },
        { name: '老驾驶员 杜衡', kind: 'pilot', d: ['萤火号的降落坪是我亲手选的地方，平整吧？', '地上闪光的小石头是苔纹晶，捡起来可以在商店卖钱。', '星渊？没去过。我这腰，只管到降落坪。'] },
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
      boss: { lv: 15, hp: 1.05, atk: 0.76, def: 0.7, name: '深海歌者', intro: ['海水忽然安静下来，远处传来悠长的鲸鸣般的歌声。', '一只披着蓝色光纹的星灵从海沟中缓缓升起。', '唱到最后一个音之前，它停住了，像在等谁接。没有人接。它转过头，看见了你。'] },
      npcs: [
        { name: '渔夫 阿潮', kind: 'pilot', d: ['这座栈桥是用贝壳和旧飞船零件搭起来的。', '潮系星灵最怕雷电，也不太喜欢苔藤缠身。', '带上雷系伙伴，水里的家伙就好对付了。'], gift: { item: 'capsule', n: 3 } },
        { name: '小贝', kind: 'kid', d: ['我在沙滩上捡到好多亮晶晶的潮汐珠！', '你要是也捡到了，可以拿去商店换钱买胶囊哦。'] },
        { name: '护理机 浪花', kind: 'robot', d: ['咕噜噜——我是浪花，会用温热的泡泡修复星灵。', '请站好，泡泡浴开始……', '全部修复完毕，海风也很舒服吧？'], heal: true },
        { name: '海洋学者 洛汐', kind: 'scientist', d: ['星灵的技能次数有限，用完了只能硬撑着打。', '有时间的话多带几瓶修复喷雾，也备一块能量电池。', '对了，歌者夜里总把最后一个音留给别人接。以前有应声的，这几天没有。大概是风大。'], gift: { item: 'potion2', n: 1 } },
        { name: '灯塔守望者 海伯', kind: 'elder', d: ['海沟里住着一位会唱歌的守护者，大家叫它深海歌者。', '它的歌声能让整片海安定下来，但对不速之客可不客气。', '准备好再下去，别被它的海浪冲昏了头。', '说来也怪，翠原亮起来那晚，天边有粒小星暗了一点。……我的镜片该擦了。'], gift: { item: 'cure', n: 2 } },
      ],
    },
    // ---------------- 炽岩星 pyra ----------------
    {
      id: 'pyra', name: '炽岩星', el: 'flame', color: '#f0703c', unlock: 'boss_marea', lv: [16, 24], theme: 'volcano', seed: 303,
      extra: ['moss_1a', 'tide_1a'],
      desc: '火山密布的赤红星球，熔岩河在黑色岩原间流淌，夜晚像一条条发光的丝带。',
      areaNames: ['余烬营地', '熔岩河谷', '炎心火山口'],
      boss: { lv: 23, hp: 1.1, name: '熔炉君主', intro: ['脚下的岩石开始发烫，火山口喷出一道赤红的光柱。', '一只浑身燃着炉火的巨大星灵缓步走来。', '它胸口的炉膛只有半边亮着。它咆哮道：看什么看！半炉火，也够烫你一身汗！'] },
      npcs: [
        { name: '营地管理员 赤砂', kind: 'pilot', d: ['欢迎来到余烬营地，这里的地面是温的，睡觉特别舒服。', '焰系星灵怕潮水和岩石，别让它们站在河边。'], gift: { item: 'potion2', n: 1 } },
        { name: '小炭', kind: 'kid', d: ['我家的星灵打喷嚏都会冒火星，可厉害了！', '被灼伤的星灵每回合会掉血，记得带净化剂哦。'], gift: { item: 'cure', n: 1 } },
        { name: '护理机 暖炉', kind: 'robot', d: ['哔——我是暖炉，热乎乎的修复舱已就绪。', '全队进舱……修复中……', '好啦，浑身暖洋洋，再战三百回合没问题！'], heal: true },
        { name: '地质学者 玄岩', kind: 'scientist', d: ['熔心石是火山深处凝结的矿物，能量非常稳定。', '河谷里偶尔能看到别的星球的小星灵，它们是被气流带来的。'], gift: { item: 'capsule2', n: 2 } },
        { name: '老工匠 烬叔', kind: 'elder', d: ['火山口的熔炉君主守了这座山几百年。', '它的招式又热又猛，潮系的伙伴会是你最好的盾牌。', '它那座炉子只烧半边。我问过另外半边呢，它打了个喷嚏，不理我。', '去吧，别忘了把胶囊带够。'], gift: { item: 'potion2', n: 2 } },
      ],
    },
    // ---------------- 霆云星 volta ----------------
    {
      id: 'volta', name: '霆云星', el: 'bolt', color: '#f2c832', unlock: 'boss_pyra', lv: [23, 31], theme: 'storm', seed: 404,
      extra: ['tide_1a', 'flame_1a'],
      desc: '终年被雷云包裹的高空星球，云层之间闪烁着金色的电弧，空气里有淡淡的臭氧味。',
      areaNames: ['避雷港', '积云回廊', '雷鸣塔顶'],
      boss: { lv: 29, hp: 1.1, atk: 0.7, def: 0.9, name: '雷霆领主', intro: ['天空被一道金色的闪电劈成两半。', '一只环绕着电弧的威严星灵悬停在塔顶。', '它的声音像滚雷：等听见雷声才动，就晚了。你会动得多早？'] },
      npcs: [
        { name: '港务员 闪铃', kind: 'pilot', d: ['避雷港的铜塔每天要挨上百道闪电，所以大家都很淡定。', '雷系星灵最怕岩石，地面上的石头能帮它们卸电。'] },
        { name: '小霹', kind: 'kid', d: ['嘿嘿，我的头发每次打雷都会竖起来！', '麻痹的星灵有时候动不了，这可是翻盘的好机会。'], gift: { item: 'capsule2', n: 2 } },
        { name: '护理机 蓄电', kind: 'robot', d: ['嗡——我是蓄电，我的电能刚好可以用来修复。', '请勿触碰裸露线路……修复中……', '电量充足！你的队伍也满格了。'], heal: true },
        { name: '气象学者 岚星', kind: 'scientist', d: ['积云回廊里的风向每分钟都在变。', '蓄电矿能储存闪电的能量，市场上很抢手。', '多收集一些，换点好用的道具吧。'], gift: { item: 'battery', n: 1 } },
        { name: '塔守 雷伯', kind: 'elder', d: ['塔顶的雷霆领主从不主动攻击，只会回应真正想挑战它的人。', '它的速度很快，想赢就得先学会抢先出手。', '你听，它打雷总是连着三下，第三下短半口气。我听了一辈子，它没改过。'], gift: { item: 'potion2', n: 2 } },
      ],
    },
    // ---------------- 嶙峋星 terron ----------------
    {
      id: 'terron', name: '嶙峋星', el: 'rock', color: '#b08a5a', unlock: 'boss_volta', lv: [30, 38], theme: 'canyon', seed: 505,
      extra: ['flame_1a', 'bolt_1a'],
      desc: '由巨大峡谷和层叠岩柱组成的荒原星球，岩壁上藏着古老的纹路，据说记录着星灵的起源。',
      areaNames: ['赭石营', '回声峡谷', '裂层遗迹'],
      boss: { lv: 37, hp: 1.15, atk: 1.2, def: 1.2, name: '岩脊巨像', intro: ['大地发出沉闷的低吼，遗迹的石门缓缓打开。', '一尊布满古老纹路的巨大星灵从岩层中站起。', '它的声音像山崩：从我门前经过的，我都记着。轮到你了，落一笔重的。'] },
      npcs: [
        { name: '勘探队长 岩姐', kind: 'pilot', d: ['赭石营是勘探队的基地，欢迎歇脚。', '岩系星灵怕潮水和苔藤，皮厚但并非无敌。', '星星亮不亮我不管。午饭前得把这面墙挖完，不然没汤喝。'], gift: { item: 'potion2', n: 2 } },
        { name: '小砾', kind: 'kid', d: ['峡谷里喊一声，要过好久才会听到回声！', '我昨天听到的回声里，好像混进了星灵的叫声。'] },
        { name: '护理机 磐石', kind: 'robot', d: ['咚——我是磐石，沉稳可靠的护理机。', '请排好队，一个一个来……', '全员修复完成，稳稳当当。'], heal: true },
        { name: '考古学者 古砚', kind: 'scientist', d: ['遗迹的壁画里画着一只巨大的岩系星灵，被称作守护者。', '层岩核是岩壁深处的结晶，可以出售换取资金。'], gift: { item: 'capsule2', n: 2 } },
        { name: '拾遗老人 石伯', kind: 'elder', d: ['遗迹最深处就是岩脊巨像的居所。', '它记了几千年的事，你不问，它就不说。可惜从来没有人问。', '带上你最强的伙伴吧。'], gift: { item: 'revive', n: 1 } },
      ],
    },
    // ---------------- 穹风星 aeris ----------------
    {
      id: 'aeris', name: '穹风星', el: 'gale', color: '#8fd6c8', unlock: 'boss_terron', lv: [37, 46], theme: 'sky', seed: 606,
      extra: ['moss_1a', 'bolt_1a', 'rock_1a'],
      desc: '漂浮在高空的群岛星球，岛与岛之间由气流桥相连，一抬头就是望不到边的云海。',
      areaNames: ['云阶码头', '浮岛长廊', '苍穹之巅'],
      boss: { lv: 45, hp: 1.2, atk: 0.9, name: '苍穹之翼', intro: ['云海忽然向两侧散开，一道青色的气旋拔地而起。', '一只展开巨大羽翼的星灵从高天缓缓降落。', '它清亮地鸣叫：你是来送回信的吗？……不是啊。那就陪我飞一场。'] },
      npcs: [
        { name: '码头调度 云舟', kind: 'pilot', d: ['云阶码头每天都有飞船靠岸，今天风不大。', '风系星灵不怕苔藤，但怕雷电和岩石，记住啦。'], gift: { item: 'potion2', n: 2 } },
        { name: '小翎', kind: 'kid', d: ['我想有一对会飞的翅膀！', '听说山顶的风里藏着很罕见的星灵，可我不敢去。'], gift: { item: 'capsule2', n: 2 } },
        { name: '护理机 轻羽', kind: 'robot', d: ['呼——我是轻羽，让暖风带走你们的疲惫。', '请放松……修复中……', '好了，现在轻得像羽毛一样。'], heal: true },
        { name: '气流工程师 衡风', kind: 'scientist', d: ['风蚀羽晶会在强风中慢慢生长，每一颗都很漂亮。', '长廊里的气流桥有时会反向，所以走路要稳。'], gift: { item: 'battery', n: 1 } },
        { name: '观云老者 天泽', kind: 'elder', d: ['苍穹之翼栖息在最高的那座岛上。', '它的羽翼能卷起龙卷，也能托起迷路的旅人。', '从前天顶有股长风，专替大家送信。有一年风停了，听说还丢过一封。', '请带着善意去见它。'], gift: { item: 'potion3', n: 1 } },
      ],
    },
    // ---------------- 星渊 nebula ----------------
    {
      id: 'nebula', name: '星渊', el: 'star', color: '#b48cf0', unlock: 'boss_aeris', lv: [45, 56], theme: 'nebula', seed: 707,
      extra: ['tide_1a', 'flame_1a', 'gale_1a', 'rock_1a'],
      desc: '悬浮在星云深处的神秘区域，脚下是流动的星光，传说所有星灵都从这里诞生。',
      areaNames: ['微光渡口', '星云回廊', '诞生之环'],
      boss: { lv: 54, hp: 1.25, atk: 1, name: '星渊主宰', intro: ['星光汇聚成漩涡，整片星云安静得能听见心跳。', '一只披着银河的星灵缓缓睁开了眼睛。', '它挪了一步，把身后的什么东西挡住了，低声说：你走了很远。看着我，不要看后面。'] },
      npcs: [
        { name: '引渡人 辰影', kind: 'elder', d: ['欢迎来到星渊，巡航员。', '这里的每一粒星尘，都曾是某只星灵的第一声啼哭。'], gift: { item: 'potion3', n: 1 } },
        { name: '小萤', kind: 'kid', d: ['你看，星星在跟着我们走呢！', '萤火号也是被星光指引才找到这里的吗？'], gift: { item: 'capsule3', n: 2 } },
        { name: '护理机 星泉', kind: 'robot', d: ['叮——我是星泉，用星光为你们修复。', '请安静地闭上眼睛……', '修复完成，愿星光照亮你的旅程。'], heal: true },
        { name: '星图学者 观澜', kind: 'scientist', d: ['星尘结晶是这里最珍贵的矿物，在商店里价格很高。', '星系星灵能克制同属星系的伙伴，也只怕它们自己。', '带上你最信任的队伍吧。', '昨晚仪器画出一道光，是往门里缩的，方向全反了。大概是受潮，我晒晒它。'], gift: { item: 'revive', n: 2 } },
        { name: '守环长老 无垠', kind: 'elder', d: ['诞生之环的深处，星渊主宰正在等你。', '门上那盏灯，灯罩后面破了个洞，光老往背面漏。我拿布补过三回，三回都掉了。', '不要怕，你身边有这么多伙伴。'], gift: { item: 'potion3', n: 2 } },
      ],
    },
  ];

  // Outer-ring planets: optional, off the main chain. They live in G.PLANETS like the others but NOT in G.PLANET_ORDER,
  // which stays the seven-planet story route (chapter two, rivals, unlock texts and rewards count on that order and on
  // its last entry being 星渊). Code that wants every planet uses G.allPlanets().
  const OUTER = [
    // ---------------- 腐沼星 mire ----------------
    {
      id: 'mire', name: '腐沼星', el: 'venom', color: '#b0499b', unlock: 'boss_marea', lv: [14, 22], theme: 'swamp', seed: 1010,
      visit: [['tide_2a'], ['moss_2a']], extra: ['moss_1a', 'tide_1a'],
      desc: '外环上一颗泡在绿水里的星球。这里什么都会烂掉，什么又都从烂掉的地方长出来，连雾都是活的。',
      areaNames: ['浮桩水寨', '垂盖菌林', '沉园陨池'],
      boss: { lv: 21, hp: 1, atk: 0.72, def: 0.54, name: '万涎沼母', intro: ['池水咕嘟一声。水面的浮叶自己转了半圈，露出底下发亮的唇边。', '三只瓶首从三个方向探出水面，盖子一开一合，像在互相商量。', '左边那只嗅了嗅你，右边那只打了个嗝，中间那只开口了：不苦，也不甜……是活的。那就按活物的规矩来。'] },
      npcs: [
        { name: '撑篙人 芦七', kind: 'pilot', d: ['慢点落脚！木板哪块响，哪块就别踩第二下。', '水是绿的，喝不得，走也走不过去。跟着栈桥，桥到哪儿，路就到哪儿。', '毒系怕霜，也怕星光；拿苔系去碰，那是送点心。岩系皮厚，挨得住。'], gift: { item: 'cure', n: 3 } },
        { name: '小荸荠', kind: 'kid', d: ['我家的房子有八条腿！涨水的时候，它会自己站高一点。', '奶奶说菌林里有三顶会喷粉的大帽子，要从大的拍到小的，叶子才肯浮上来。', '我拍反了，喷了一脸，打了一天的喷嚏。阿——嚏！你看，还没好。'], gift: { item: 'capsule', n: 4 } },
        { name: '护理机 咕嘟', kind: 'robot', d: ['咕嘟。请不要介意声音，那是我在煮解毒汤。', '诊断：轻微中毒，中等潮湿，严重好奇。前两项马上处理。', '处理完毕。剩下的汤我自己喝。……我没有嘴。先放着。'], heal: true },
        { name: '菌学者 温若菇', kind: 'scientist', d: ['别踩那片白丝！那不是蛛网，是整座林子的电话线。', '你拍一下这头的菌盖，那头的就知道你来了，还知道你几斤几两。', '它们在议论你呢。放心，说的都是好话——大概。'], gift: { item: 'potion2', n: 1 } },
        { name: '守池婆婆 藻娘', kind: 'elder', d: ['这坑是天上掉下来的火砸的，烧了三年。后来有颗种子落进去，喝灰长大。', '它有三个脑袋，一个记仇，一个贪吃，还有一个，总在夜里替沉下去的花园数花。', '你去见它，别光防着毒。它把毒都含在自己嘴里，这池水才养得活别的东西。'], gift: { item: 'revive', n: 1 } },
      ],
    },
    // ---------------- 锈环站 ferra ----------------
    {
      id: 'ferra', name: '锈环站', el: 'gear', color: '#8fa3b5', unlock: 'boss_pyra', lv: [22, 30], theme: 'wreck', seed: 1111,
      visit: [['bolt_1a'], ['flame_2a']], extra: ['bolt_3a', 'flame_1a'],
      desc: '外环上没有这颗星球——这里只有一座没人关灯的轨道船坞。人走了六十年，传送带还在转，机器学会了自己找活干。',
      areaNames: ['泊环长廊', '传送铸造厅', '千钥深库'],
      boss: { lv: 29, hp: 1.12, atk: 0.85, def: 0.9, name: '千钥守库者', intro: ['整面墙忽然转了四分之一圈。那不是墙，是一扇门；那也不是门，它有腿。', '成百上千把钥匙在它颈边哗啦作响，巨大的表盘独眼一格一格转向你，停住。', '来访登记：六十年零四天，第一位。请出示通行证。……没有？那么，按规程，出示你的本事。'] },
      npcs: [
        { name: '拆船人 铆三', kind: 'pilot', d: ['靠右走，左边那段地板去年掉下去了，现在大概绕着站在飞。', '传送带别跟它较劲。顺着走省脚力，逆着走练腿。', '械系怕水、怕雷，还怕一嗓子好听的——共鸣能把螺丝震松。'], gift: { item: 'battery', n: 1 } },
        { name: '小垫片', kind: 'kid', d: ['我是在这儿捡到的！不对，是这儿捡到我的！……反正我住这儿。', '看见那扇圆窗没有？多敲两下它会擦干净自己，有时候能看见流星。', '铸造厅的三个阀门，灯少的先拧，灯多的后拧。拧错了它只会叹气，不会爆炸。'], gift: { item: 'capsule2', n: 2 } },
        { name: '护理机 扳扳', kind: 'robot', d: ['编号八零八，保修期已过期五十九年。仍在保修。', '本机原为起重机维修单元。星灵，也是一种起重机。请放松，不要拧紧自己。', '维修完成，多出两颗螺丝。这是正常现象。'], heal: true },
        { name: '机械考古师 齐问荆', kind: 'scientist', d: ['这些机器没有疯，它们在按最后一道指令干活。', '最后一道指令只有四个字：等人回来。所以传送带不敢停，灯也不敢关。', '你走过的时候，留意它们的灯。会先暗一下，再亮起来——那是在认人。'], gift: { item: 'notes', n: 1 } },
        { name: '末班站长 路守一', kind: 'elder', d: ['全站撤离那天，我把钥匙一把一把挂在它身上，说：替我看着，我去去就回。', '我回来得太晚了。它还认得我的脚步，却不肯把门让开：规程里没有“老朋友”这一项。', '你去吧。它要的是一个说得过去的理由。赢它一场，它就能下班了。'], gift: { item: 'potion2', n: 3 } },
      ],
    },
    // ---------------- 凛霜星 glacia ----------------
    {
      id: 'glacia', name: '凛霜星', el: 'frost', color: '#9fdcf5', unlock: 'boss_volta', lv: [30, 38], theme: 'ice', seed: 808,
      extra: ['tide_1a', 'gale_1a'],
      desc: '外环上一颗几乎不转的冰星，白昼长得像忘了结束。冰层底下封着一万年的雪，踩上去能听见它们翻身。',
      areaNames: ['封冻泊场', '蓝隙冰原', '沉眠冰堂'],
      boss: { lv: 37, hp: 1.15, atk: 1.1, def: 1.05, name: '长眠霜主', intro: ['冰堂深处传来一声很慢、很沉的呼吸，满壁的霜花随之亮了一瞬。', '你以为是冰柱的东西动了——一头背负着整片冰林的巨兽，直起了身。', '它没有咆哮，只是俯身看你，白气落在你的靴尖：小小的热源啊，你是来叫醒我的，还是来陪我站一会儿的？'] },
      npcs: [
        { name: '破冰员 贺凌', kind: 'pilot', d: ['停稳了？……嗯，没压裂。算你会开。', '湖面能走。走上去就别想着急停，它会送你到对岸。', '霜系的家伙怕火、怕石头，也怕硬拳头。别的，自己看。'], gift: { item: 'potion2', n: 2 } },
        { name: '小凇', kind: 'kid', d: ['我在湖心刻了名字！明天再去看，字会自己长出冰花来。', '你听过冰唱歌吗？前面冰原有三根冰棱，从最粗的敲到最细的，就是一首。', '我只敲对过一次，后来被姐姐喊回家吃饭了。'], gift: { item: 'capsule2', n: 2 } },
        { name: '护理机 煨煨', kind: 'robot', d: ['咔、咔——预热完成。我是煨煨，全星球最暖和的机器。', '请把冻僵的伙伴放到我的盖子上，不要排队，挤一挤更暖。', '好了。离开前请再烤一分钟手，这是规定。规定是我定的。'], heal: true },
        { name: '冰芯学者 纪霜年', kind: 'scientist', d: ['我钻了九百米冰芯。每一层雪里都有星灵的脚印，一层比一层大。', '最深那层只有一对脚印，走到冰堂里，就再也没有出来。', '凝霜晶也是那一层的东西。它不化，放在口袋里，口袋会先结冰。'], gift: { item: 'battery', n: 2 } },
        { name: '守眠人 白蔺', kind: 'elder', d: ['声音放轻些。它睡了很久，可它听得见。', '从前雪崩要埋掉山下的村子，是它站起来，用背接住的。接住以后，就一直没有放下。', '冰川从前是海，它骨子里还认得雷和水草。你去吧——它只想知道，外头现在还有没有人肯替别人站着。'], gift: { item: 'revive', n: 2 } },
      ],
    },
    // ---------------- 砺锋星 agon ----------------
    {
      id: 'agon', name: '砺锋星', el: 'brawl', color: '#d9624c', unlock: 'boss_aeris', lv: [46, 54], theme: 'arena', seed: 909,
      extra: ['rock_1a', 'flame_1a'],
      desc: '外环上一颗满是圆环刻痕的赤色星球，从太空就能看见那些擂台。这里的星灵见面先行礼，再动手。',
      areaNames: ['崖畔练武台', '悬环石谷', '镇鼓大擂'],
      boss: { lv: 53, hp: 1.2, atk: 1.15, def: 1.2, name: '擂鼓之王', intro: ['咚。脚下的整座山台震了一下。', '咚、咚。看台上的旗子全都朝向同一个地方——场中央那头背着巨鼓的蛮牛。', '它用角尖轻轻点地，像在行礼：不问来处，不问输赢。只问一句——鼓响之后，你还站不站得住？'] },
      npcs: [
        { name: '擂台执事 燕断', kind: 'pilot', d: ['来者报名！……开玩笑的，这里不登记，只看脚印深不深。', '斗系的星灵拳头硬，岩、霜、普三系挨上一下都够呛。', '想占便宜就带风系和星系来。拳头打不着风，也够不着星星。'], gift: { item: 'potion3', n: 1 } },
        { name: '小桩', kind: 'kid', d: ['我每天踢桩三百下！桩没事，我的鞋有事。', '师父说桩子不会躲，所以才最难打——它在等你先累。', '你也去踢一脚嘛，踢歪了我不笑你。'], gift: { item: 'capsule3', n: 1 } },
        { name: '护理机 绷绷', kind: 'robot', d: ['嘀。检测到：淤青、扭伤、不服气。前两样我能修。', '请坐好，不要在修复时比划招式……说了不要比划。', '修复完毕。第三样请留着，它对你有用。'], heal: true },
        { name: '拓印师 祁砚', kind: 'scientist', d: ['嘘，我在拓这个脚印。三百年前一位高手留下的，只有半个。', '另外半个在对面那道石环里。他一步跨过了整条山谷。', '谷里三面锣，据说照他出拳的轻重敲——由沉到脆——高台就会让路。'], gift: { item: 'notes', n: 2 } },
        { name: '前代擂主 厉青梧', kind: 'elder', d: ['我在那面鼓前站过四十七回，倒过四十七回。', '第四十八回我没有上场，坐在台下听完了整套鼓。那天我才算懂它。', '它敲的不是战鼓，是心跳。它的背是山石，怕潮水，也怕星光。听见自己的心跳了，就去吧。'], gift: { item: 'potion3', n: 2 } },
      ],
    },
    // ---------------- 幽幕星 umbra ----------------
    {
      id: 'umbra', name: '幽幕星', el: 'shade', color: '#6a5d9a', unlock: 'boss_terron', lv: [38, 46], theme: 'dusk', seed: 1212,
      visit: [['star_2a'], ['gale_1a']], extra: ['star_3a', 'gale_3a'],
      desc: '外环上一颗永远停在傍晚的星球。太阳卡在地平线上，不肯落也不肯升，所有的影子都比主人长。',
      areaNames: ['掌灯镇', '黑玻璃林', '恒蚀天坑'],
      boss: { lv: 45, hp: 1.35, atk: 1.25, def: 1.25, name: '垂幕蝠王', intro: ['天坑里没有风，头顶的黑幕却轻轻动了一下。', '幕布缓缓拉开。里面没有舞台，只有一片没有星星的夜，和一只淡白色的眼睛，倒着看你。', '嘘。这里最后一盏灯是我吹灭的，不是为了怕光，是为了让你们看清自己的影子。来，让它站起来，与我说话。'] },
      npcs: [
        { name: '点灯人 薄暮', kind: 'pilot', d: ['初来的？先别急着赶路，把手边的灯点上。镇上的规矩，过客点一盏，走时不必熄。', '一条街的灯都亮了，街就醒了。醒着的街，待人总是大方些。', '影系躲得开许多东西，躲不开拳头，也躲不开闪电。星系和风系，劝你留在后排。'], gift: { item: 'potion3', n: 1 } },
        { name: '小晌午', kind: 'kid', d: ['我叫晌午！因为我从来没见过晌午，妈妈就给了我一个。', '我的影子比我高，我就让它走前面。它要是停下来，我也停。', '玻璃林里的树会唱歌。三棵胖瘦不一样的，从最低的声音敲到最高的，坡上的刺就缩回去啦。'], gift: { item: 'capsule2', n: 3 } },
        { name: '护理机 阿烛', kind: 'robot', d: ['请勿移动。我的照明范围只有一米二，您的伙伴需要待在里面。', '伤口在光里会好得快一些。没有科学依据，但统计数据支持。', '痊愈。您可以回到暗处了。我会把灯再留三分钟，以防您回头。'], heal: true },
        { name: '听林人 卫玄瓷', kind: 'scientist', d: ['这些树不长叶子，只长声音。每一圈年轮，都是一次有人路过。', '我敲过最老的那棵，里头有一段脚步声，很轻，走走停停，像怕吵醒谁。', '后来我在自己的录音里听见了同样的脚步。那是我小时候来过。'], gift: { item: 'notes', n: 2 } },
        { name: '守蚀人 晏无明', kind: 'elder', d: ['头顶那轮黑日，一百年没挪过。人人都说是它把光吞了。', '其实是它张开翅膀，替这座镇子挡着一颗太亮的星。挡久了，自己就成了夜。', '它不坏，只是太久没人跟它说话，除了自己的影子。你带着伙伴去，热闹些。'], gift: { item: 'revive', n: 2 } },
      ],
    },
    // ---------------- 鸣砂星 sona ----------------
    {
      id: 'sona', name: '鸣砂星', el: 'chime', color: '#f0a9c8', unlock: 'boss_nebula', lv: [58, 66], theme: 'dune', seed: 1313,
      visit: [['rock_1a'], ['gale_1a']], extra: ['rock_3a', 'gale_2a'],
      desc: '外环最远处的一颗玫瑰色沙星。沙丘会唱歌，每天换一个调子；听久了你会发现，它在学你说话的声音。',
      areaNames: ['歌丘泊地', '风管峡谷', '鸣镜天坑'],
      boss: { lv: 65, hp: 1.4, atk: 1.4, def: 1.3, name: '鸣砂蠕龙', intro: ['玻璃坑底先响起一个音，低得只有靴底听得见。', '沙从四面八方往下淌，一道带孔的巨大身躯拱出坑底，风穿过每一个孔，每一个孔都是一句话。', '走过七颗星的旅人，你的脚步里有七种声音。这一段，我还不会唱。教我。'] },
      npcs: [
        { name: '驼铃信使 桑迟', kind: 'pilot', d: ['熄火，熄火！你那引擎跑调了，沙丘会跟着学坏的。', '看见沙面往下淌的地方，站上去它就带你走。想逆着爬也行，慢一点，别恼。', '鸣系最怕两样：一样是苔，软绵绵的，把声音全吃了；一样是影，连回声都不还你。'], gift: { item: 'potion3', n: 2 } },
        { name: '小沙哑', kind: 'kid', d: ['嘿——！你听，沙丘还给我一句“嘿”，比我的好听。', '我每天换一句话教它。昨天教的是“早点回家”，今天整片沙漠都在喊我回家。', '峡谷里三块圆石头也会唱。大的声音低，小的声音高，从低唱到高，石管子就让路。'], gift: { item: 'capsule3', n: 2 } },
        { name: '护理机 哆来', kind: 'robot', d: ['请张嘴，说“啊”。不是您，是您的伙伴。音高偏低，疑似疲劳。', '治疗方式：听一段四小节的曲子。副作用：会记住三天。', '疗程结束。如果晚上还在哼，属于正常的好听。'], heal: true },
        { name: '调音师 应悬', kind: 'scientist', d: ['整条峡谷是一架风琴，缺了一根管子，所以永远差一个音收尾。', '我量了九年，那个音不在石头里，在坑底那位的身体里。', '它每次起身，曲子才算完整。那一刻你别捂耳朵，那是这颗星球唯一一次把话说完。'], gift: { item: 'battery', n: 3 } },
        { name: '默者 闻人寂', kind: 'elder', d: ['……', '（他在沙上写字）我从前是歌者。有一天把最好的那支歌唱给了沙海，就不再需要声音了。', '（他抹平沙面，又写）它一直替我唱着。去吧，把你的那支也留给它。'], gift: { item: 'potion3', n: 3 } },
      ],
    },
  ];

  PLANETS.forEach((cfg) => G.addPlanet(buildPlanet(cfg)));
  G.OUTER_PLANETS = [];
  OUTER.sort((a, b) => a.lv[0] - b.lv[0]).forEach((cfg) => { // in the order a pilot can take them on
    if (!G.SPECIES[cfg.el + '_4x']) return; // its data file (js/data_<el>.js) is not loaded: the planet does not exist yet
    const p = buildPlanet(cfg); p.outer = true; G.PLANETS[p.id] = p; G.OUTER_PLANETS.push(p.id);
  });
  G.allPlanets = () => G.PLANET_ORDER.concat(G.OUTER_PLANETS);
  // 0..6 along the story route; an outer planet ranks with the story planet that opens at the same time (scales rewards)
  G.planetRank = (id) => { const p = G.PLANETS[id]; return p && p.outer ? G.PLANET_ORDER.indexOf(p.unlock.slice(5)) + 1 : G.PLANET_ORDER.indexOf(id); };
})();
