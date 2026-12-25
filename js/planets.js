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
      { back: [76, 450], next: [886, 450], npcs: [[508, 444], [735, 530]], ores: [[496, 352], [812, 462], [368, 556]] },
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
          { x: land.back[0], y: land.back[1], to: 'ship', label: LL('返回萤火号', 'Back to the Firefly') },
          { x: land.next[0], y: land.next[1], to: ids[1], label: LL('前往 ' + names[1], 'To ' + names[1]) },
        ],
        npcs: [npc(0, ...land.npcs[0]), npc(1, ...land.npcs[1])],
        boss: null,
      },
      {
        id: ids[1], name: names[1], backdrop: { theme: cfg.theme, variant: 1, seed: cfg.seed + 37 },
        walk: Object.assign({}, WALK), spawns: spawnsFor(cfg, 1, ranges[1][0], ranges[1][1]), maxWild: 4,
        ores: ores(mid),
        exits: [
          { x: mid.back[0], y: mid.back[1], to: ids[0], label: LL('返回 ' + names[0], 'Back to ' + names[0]) },
          { x: mid.next[0], y: mid.next[1], to: ids[2], label: LL('前往 ' + names[2], 'To ' + names[2]) },
        ],
        npcs: [npc(2, ...mid.npcs[0]), npc(3, ...mid.npcs[1])],
        boss: null,
      },
      {
        id: ids[2], name: names[2], backdrop: { theme: cfg.theme, variant: 2, seed: cfg.seed + 71 },
        walk: Object.assign({}, WALK), spawns: spawnsFor(cfg, 2, ranges[2][0], ranges[2][1]), maxWild: 5,
        ores: ores(deep),
        exits: [{ x: deep.back[0], y: deep.back[1], to: ids[1], label: LL('返回 ' + names[1], 'Back to ' + names[1]) }],
        npcs: [npc(4, ...deep.npcs[0])],
        boss: { sp: cfg.el + '_4x', lv: cfg.boss.lv, hp: cfg.boss.hp || 1, atk: cfg.boss.atk || 1, def: cfg.boss.def || 1, x: deep.boss[0], y: deep.boss[1], name: cfg.boss.name, intro: cfg.boss.intro, flag: 'boss_' + cfg.id },
      },
    ];
    return { id: cfg.id, name: cfg.name, el: cfg.el, desc: cfg.desc, color: cfg.color, unlock: cfg.unlock, lv: cfg.lv, areas };
  }

  const PLANETS = [
    // ---------------- 翠原星 verda ----------------
    {
      id: 'verda', name: LL('翠原星', 'Verda'), el: 'moss', color: '#5fbf6b', unlock: null, lv: [2, 9], theme: 'forest', seed: 101,
      desc: LL('一颗被柔软苔毯覆盖的绿色星球，空气里飘着花粉般的微光，是新手巡航员的第一站。', "A green planet under a soft carpet of moss, its air full of drifting light as fine as pollen. Every new Wayfarer's first stop."),
      areaNames: [LL('萤火降落坪', 'Firefly Landing'), LL('苔毯林地', 'Mosscarpet Woods'), LL('古树深处', 'Elder Tree Deep')],
      boss: { lv: 8, hp: 1, atk: 0.55, def: 0.5, name: LL('千年苔王', 'Elder Moss King'), intro: [LL('沙沙……沙沙……整片林子都在颤动。', 'Rustle… rustle… The whole wood is trembling.'), LL('一只披着厚厚苔衣的巨大星灵挡在古树前。', 'A huge Lumen in a thick coat of moss stands before the ancient tree.'), LL('（它的根扎在土里，每回合都会恢复一点体力——带上修复喷雾，让伙伴们轮流上场吧。）', '(Its roots are deep in the soil, and it recovers a little HP every turn. Bring Mending Spray and let your partners take turns.)'), LL('它低声轰鸣：走太快的人，会把伙伴丢在身后。来，让我看看你回不回头。', 'It rumbles, low: Those who walk too fast leave their companions behind. Come. Let me see whether you look back.')] },
      npcs: [
        { name: LL('小满', 'Pip'), kind: 'kid', d: [LL('哇，你就是新来的巡航员吗？', 'Wow, are you the new Wayfarer?'), LL('草丛里会跳出野生星灵，点它们就能开始战斗啦！', 'Wild Lumens jump out of the grass. Click one and the battle starts!'), LL('先把它打到体力很低，再扔萤光胶囊，成功率会高很多。', 'Get its HP really low first, then throw a Glow Capsule. It works way better that way.')], gift: { item: 'capsule', n: 3 } },
        { name: LL('老驾驶员 杜衡', 'Old Pilot Burdock'), kind: 'pilot', d: [LL('萤火号的降落坪是我亲手选的地方，平整吧？', "I picked the Firefly's landing ground myself. Nice and level, eh?"), LL('地上闪光的小石头是苔纹晶，捡起来可以在商店卖钱。', 'Those shiny little stones on the ground are Mosswork Crystals. Pick them up; the shop pays for them.'), LL('星渊？没去过。我这腰，只管到降落坪。', 'The Star Abyss? Never been. My back only goes as far as the landing ground.')] },
        { name: LL('护理机 青芽', 'Medbot Sprig'), kind: 'robot', d: [LL('滴——我是青芽，负责这片林地的星灵护理。', 'Beep. I am Sprig, in charge of Lumen care for these woods.'), LL('来，靠近一点，全队修复中……', 'Come a little closer. Mending your team…'), LL('修复完成！别太勉强，受伤了随时回来找我。', "All mended! Don't push yourselves. If anyone gets hurt, come straight back to me.")], heal: true },
        { name: LL('研究员 苏桐', 'Researcher Alder'), kind: 'scientist', d: [LL('苔系星灵怕火焰，也怕疾风，但很能吸收潮水的力量。', 'Moss Lumens fear flame and gale, but they soak up the power of the tide very well.'), LL('带一只焰系或风系的伙伴，在这里会轻松不少。', "Bring a Flame or Gale partner and you'll have a much easier time here.")], gift: { item: 'potion', n: 2 } },
        { name: LL('守林长者 木昙', 'Forest Elder Hollis'), kind: 'elder', d: [LL('再往前就是古树的心脏，千年苔王就睡在那里。', 'Ahead lies the heart of the ancient tree. The Elder Moss King sleeps there.'), LL('它并不凶恶，只是想确认来者是否值得信赖。', "It isn't cruel. It only wants to know whether those who come can be trusted."), LL('带足修复喷雾，去吧，孩子。', 'Take plenty of Mending Spray. Go on, child.')], gift: { item: 'potion', n: 2 } },
      ],
    },
    // ---------------- 澜海星 marea ----------------
    {
      id: 'marea', name: LL('澜海星', 'Marea'), el: 'tide', color: '#4aa8e8', unlock: 'boss_verda', lv: [9, 16], theme: 'ocean', seed: 202,
      desc: LL('蔚蓝的海洋星球，浅滩上漂浮着发光的水母灯，潮汐每天都会改变岛屿的形状。', 'A deep blue ocean planet. Jellyfish glow like lamps over the shallows, and every day the tides redraw the islands.'),
      areaNames: [LL('贝壳栈桥', 'Seashell Pier'), LL('珊瑚浅滩', 'Coral Shallows'), LL('深蓝海沟', 'Deepblue Trench')],
      boss: { lv: 15, hp: 1.05, atk: 0.76, def: 0.7, name: LL('深海歌者', 'Singer of the Deep'), intro: [LL('海水忽然安静下来，远处传来悠长的鲸鸣般的歌声。', 'The sea goes quiet all at once. From far off comes a long song, like the call of a whale.'), LL('一只披着蓝色光纹的星灵从海沟中缓缓升起。', 'A Lumen traced with lines of blue light rises slowly from the trench.'), LL('唱到最后一个音之前，它停住了，像在等谁接。没有人接。它转过头，看见了你。', 'It stops just before the last note, as if waiting for someone to take it up. No one does. It turns its head and sees you.')] },
      npcs: [
        { name: LL('渔夫 阿潮', 'Fisherman Cobb'), kind: 'pilot', d: [LL('这座栈桥是用贝壳和旧飞船零件搭起来的。', "This pier's built out of seashells and old ship parts."), LL('潮系星灵最怕雷电，也不太喜欢苔藤缠身。', "Tide Lumens dread lightning most, and they don't care for being tangled in moss and vine either."), LL('带上雷系伙伴，水里的家伙就好对付了。', 'Bring a Bolt partner along and the ones in the water are no trouble.')], gift: { item: 'capsule', n: 3 } },
        { name: LL('小贝', 'Shelly'), kind: 'kid', d: [LL('我在沙滩上捡到好多亮晶晶的潮汐珠！', 'I found so many shiny Tidal Beads on the beach!'), LL('你要是也捡到了，可以拿去商店换钱买胶囊哦。', 'If you find some too, you can sell them at the shop and buy capsules.')] },
        { name: LL('护理机 浪花', 'Medbot Splash'), kind: 'robot', d: [LL('咕噜噜——我是浪花，会用温热的泡泡修复星灵。', 'Blub-blub. I am Splash. I mend Lumens with nice warm bubbles.'), LL('请站好，泡泡浴开始……', 'Please stand still. Bubble bath starting…'), LL('全部修复完毕，海风也很舒服吧？', "Everyone is mended. Lovely sea breeze, isn't it?")], heal: true },
        { name: LL('海洋学者 洛汐', 'Oceanographer Nerys'), kind: 'scientist', d: [LL('星灵的技能次数有限，用完了只能硬撑着打。', "A Lumen's moves have limited uses. When they run out, all it can do is struggle on."), LL('有时间的话多带几瓶修复喷雾，也备一块能量电池。', 'If you have time, pack some extra Mending Spray, and an Energy Cell too.'), LL('对了，歌者夜里总把最后一个音留给别人接。以前有应声的，这几天没有。大概是风大。', "Oh, and at night the Singer always leaves the last note for someone else. Something used to answer. Not these past few days. It's probably the wind.")], gift: { item: 'potion2', n: 1 } },
        { name: LL('灯塔守望者 海伯', 'Lightkeeper Morgan'), kind: 'elder', d: [LL('海沟里住着一位会唱歌的守护者，大家叫它深海歌者。', 'A guardian that sings lives down in the trench. Folk call it the Singer of the Deep.'), LL('它的歌声能让整片海安定下来，但对不速之客可不客气。', 'Its song can calm the whole sea, but it has no manners for uninvited guests.'), LL('准备好再下去，别被它的海浪冲昏了头。', "Be ready before you go down, and don't let its waves turn your head."), LL('说来也怪，翠原亮起来那晚，天边有粒小星暗了一点。……我的镜片该擦了。', 'Funny thing. The night Verda lit up, a small star low in the sky went a shade dimmer. …My lens must want cleaning.')], gift: { item: 'cure', n: 2 } },
      ],
    },
    // ---------------- 炽岩星 pyra ----------------
    {
      id: 'pyra', name: LL('炽岩星', 'Ignea'), el: 'flame', color: '#f0703c', unlock: 'boss_marea', lv: [16, 24], theme: 'volcano', seed: 303,
      extra: ['moss_1a', 'tide_1a'],
      desc: LL('火山密布的赤红星球，熔岩河在黑色岩原间流淌，夜晚像一条条发光的丝带。', 'A crimson planet crowded with volcanoes. Rivers of lava wind across black plains, and at night they look like glowing ribbons.'),
      areaNames: [LL('余烬营地', 'Ember Camp'), LL('熔岩河谷', 'Lava River Vale'), LL('炎心火山口', 'Flameheart Crater')],
      boss: { lv: 23, hp: 1.1, name: LL('熔炉君主', 'Furnace Monarch'), intro: [LL('脚下的岩石开始发烫，火山口喷出一道赤红的光柱。', 'The rock beneath your feet grows hot. A pillar of red light bursts from the crater.'), LL('一只浑身燃着炉火的巨大星灵缓步走来。', 'A giant Lumen, ablaze with furnace fire, comes toward you at a walk.'), LL('它胸口的炉膛只有半边亮着。它咆哮道：看什么看！半炉火，也够烫你一身汗！', 'Only half of the furnace in its chest is lit. It roars: What are you staring at! Half a fire is plenty to make you sweat!')] },
      npcs: [
        { name: LL('营地管理员 赤砂', 'Camp Steward Russet'), kind: 'pilot', d: [LL('欢迎来到余烬营地，这里的地面是温的，睡觉特别舒服。', "Welcome to Ember Camp. The ground's warm here. Best sleep you'll ever have."), LL('焰系星灵怕潮水和岩石，别让它们站在河边。', "Flame Lumens fear tide and rock. Don't leave yours standing by a river.")], gift: { item: 'potion2', n: 1 } },
        { name: LL('小炭', 'Smudge'), kind: 'kid', d: [LL('我家的星灵打喷嚏都会冒火星，可厉害了！', "When our Lumen sneezes, sparks come out! It's amazing!"), LL('被灼伤的星灵每回合会掉血，记得带净化剂哦。', "A burned Lumen loses HP every turn, so don't forget your Cleanser.")], gift: { item: 'cure', n: 1 } },
        { name: LL('护理机 暖炉', 'Medbot Hearth'), kind: 'robot', d: [LL('哔——我是暖炉，热乎乎的修复舱已就绪。', 'Beep. I am Hearth. A piping hot mending pod is ready for you.'), LL('全队进舱……修复中……', 'Everybody in… Mending…'), LL('好啦，浑身暖洋洋，再战三百回合没问题！', "There, warm all over. You're good for another three hundred rounds!")], heal: true },
        { name: LL('地质学者 玄岩', 'Geologist Flint'), kind: 'scientist', d: [LL('熔心石是火山深处凝结的矿物，能量非常稳定。', 'Moltheart Stone forms deep inside volcanoes. Its energy is remarkably stable.'), LL('河谷里偶尔能看到别的星球的小星灵，它们是被气流带来的。', 'Now and then you see little Lumens from other planets in the vale. The air currents carry them here.')], gift: { item: 'capsule2', n: 2 } },
        { name: LL('老工匠 烬叔', 'Old Smith Ashby'), kind: 'elder', d: [LL('火山口的熔炉君主守了这座山几百年。', 'The Furnace Monarch has guarded this mountain for hundreds of years.'), LL('它的招式又热又猛，潮系的伙伴会是你最好的盾牌。', 'It hits hot and hard. A Tide partner will be your best shield.'), LL('它那座炉子只烧半边。我问过另外半边呢，它打了个喷嚏，不理我。', 'That furnace of its only burns on one side. I asked about the other half once. It sneezed and ignored me.'), LL('去吧，别忘了把胶囊带够。', "Off you go, and don't forget to bring enough capsules.")], gift: { item: 'potion2', n: 2 } },
      ],
    },
    // ---------------- 霆云星 volta ----------------
    {
      id: 'volta', name: LL('霆云星', 'Volta'), el: 'bolt', color: '#f2c832', unlock: 'boss_pyra', lv: [23, 31], theme: 'storm', seed: 404,
      extra: ['tide_1a', 'flame_1a'],
      desc: LL('终年被雷云包裹的高空星球，云层之间闪烁着金色的电弧，空气里有淡淡的臭氧味。', 'A planet of the high skies, wrapped in thunderclouds all year. Golden arcs flicker between the layers, and the air smells faintly of ozone.'),
      areaNames: [LL('避雷港', 'Rodhaven Harbor'), LL('积云回廊', 'Cumulus Gallery'), LL('雷鸣塔顶', 'Thunder Spire')],
      boss: { lv: 29, hp: 1.1, atk: 0.7, def: 0.9, name: LL('雷霆领主', 'Thunder Lord'), intro: [LL('天空被一道金色的闪电劈成两半。', 'A bolt of golden lightning splits the sky in two.'), LL('一只环绕着电弧的威严星灵悬停在塔顶。', 'A majestic Lumen ringed with electric arcs hovers over the spire.'), LL('它的声音像滚雷：等听见雷声才动，就晚了。你会动得多早？', 'Its voice rolls like thunder: Wait until you hear the thunder to move, and you are too late. How early will you move?')] },
      npcs: [
        { name: LL('港务员 闪铃', 'Port Officer Bell'), kind: 'pilot', d: [LL('避雷港的铜塔每天要挨上百道闪电，所以大家都很淡定。', "Rodhaven's copper towers take a hundred-odd strikes a day, so nobody here gets worked up about it."), LL('雷系星灵最怕岩石，地面上的石头能帮它们卸电。', 'Bolt Lumens fear rock most. Stone drains the charge right out of them.')] },
        { name: LL('小霹', 'Zip'), kind: 'kid', d: [LL('嘿嘿，我的头发每次打雷都会竖起来！', 'Hee hee, my hair stands up every time it thunders!'), LL('麻痹的星灵有时候动不了，这可是翻盘的好机会。', "A paralyzed Lumen sometimes can't move. That's your chance to turn things around!")], gift: { item: 'capsule2', n: 2 } },
        { name: LL('护理机 蓄电', 'Medbot Amp'), kind: 'robot', d: [LL('嗡——我是蓄电，我的电能刚好可以用来修复。', 'Bzzz. I am Amp. My current happens to be just right for mending.'), LL('请勿触碰裸露线路……修复中……', 'Please do not touch the exposed wiring… Mending…'), LL('电量充足！你的队伍也满格了。', 'Fully charged! And so is your team.')], heal: true },
        { name: LL('气象学者 岚星', 'Meteorologist Skye'), kind: 'scientist', d: [LL('积云回廊里的风向每分钟都在变。', 'The wind in the Cumulus Gallery changes direction every minute.'), LL('蓄电矿能储存闪电的能量，市场上很抢手。', 'Storecharge Ore holds the energy of lightning. It sells fast.'), LL('多收集一些，换点好用的道具吧。', 'Gather plenty and trade it for something useful.')], gift: { item: 'battery', n: 1 } },
        { name: LL('塔守 雷伯', 'Towerkeeper Bram'), kind: 'elder', d: [LL('塔顶的雷霆领主从不主动攻击，只会回应真正想挑战它的人。', 'The Thunder Lord up on the spire never strikes first. It only answers those who truly mean to challenge it.'), LL('它的速度很快，想赢就得先学会抢先出手。', "It's fast. If you want to win, learn to get your blow in first."), LL('你听，它打雷总是连着三下，第三下短半口气。我听了一辈子，它没改过。', "Listen. Its thunder always comes in threes, and the third is half a breath short. I've listened all my life, and that's never changed.")], gift: { item: 'potion2', n: 2 } },
      ],
    },
    // ---------------- 嶙峋星 terron ----------------
    {
      id: 'terron', name: LL('嶙峋星', 'Terron'), el: 'rock', color: '#b08a5a', unlock: 'boss_volta', lv: [30, 38], theme: 'canyon', seed: 505,
      extra: ['flame_1a', 'bolt_1a'],
      desc: LL('由巨大峡谷和层叠岩柱组成的荒原星球，岩壁上藏着古老的纹路，据说记录着星灵的起源。', 'A wasteland planet of vast canyons and stacked stone pillars. Ancient patterns lie hidden on the cliffs, said to record where Lumens came from.'),
      areaNames: [LL('赭石营', 'Ochre Camp'), LL('回声峡谷', 'Echo Canyon'), LL('裂层遗迹', 'Splitstone Ruins')],
      boss: { lv: 37, hp: 1.15, atk: 1.2, def: 1.2, name: LL('岩脊巨像', 'Ridge Colossus'), intro: [LL('大地发出沉闷的低吼，遗迹的石门缓缓打开。', 'The earth gives a dull growl, and the stone gate of the ruins slowly opens.'), LL('一尊布满古老纹路的巨大星灵从岩层中站起。', 'A giant Lumen covered in ancient patterns stands up out of the rock.'), LL('它的声音像山崩：从我门前经过的，我都记着。轮到你了，落一笔重的。', 'Its voice is a landslide: I remember all who pass my door. Now it is your turn. Leave a deep mark.')] },
      npcs: [
        { name: LL('勘探队长 岩姐', 'Survey Chief Petra'), kind: 'pilot', d: [LL('赭石营是勘探队的基地，欢迎歇脚。', "Ochre Camp is the survey team's base. Rest your feet, you're welcome here."), LL('岩系星灵怕潮水和苔藤，皮厚但并非无敌。', 'Rock Lumens fear tide and moss. Thick-skinned, sure, but not unbeatable.'), LL('星星亮不亮我不管。午饭前得把这面墙挖完，不然没汤喝。', "Whether the stars are lit is no business of mine. I've got this wall to dig out before lunch, or there's no soup.")], gift: { item: 'potion2', n: 2 } },
        { name: LL('小砾', 'Grit'), kind: 'kid', d: [LL('峡谷里喊一声，要过好久才会听到回声！', 'If you shout in the canyon, it takes ages for the echo to come back!'), LL('我昨天听到的回声里，好像混进了星灵的叫声。', "I think there was a Lumen's cry mixed in with the echo I heard yesterday.")] },
        { name: LL('护理机 磐石', 'Medbot Boulder'), kind: 'robot', d: [LL('咚——我是磐石，沉稳可靠的护理机。', 'Thud. I am Boulder, a steady and dependable medbot.'), LL('请排好队，一个一个来……', 'Please line up. One at a time…'), LL('全员修复完成，稳稳当当。', 'Everyone is mended. Solid as can be.')], heal: true },
        { name: LL('考古学者 古砚', 'Archaeologist Slate'), kind: 'scientist', d: [LL('遗迹的壁画里画着一只巨大的岩系星灵，被称作守护者。', 'The murals in the ruins show an enormous Rock Lumen. They call it the guardian.'), LL('层岩核是岩壁深处的结晶，可以出售换取资金。', 'Strata Cores are crystals from deep in the cliffs. You can sell them for funds.')], gift: { item: 'capsule2', n: 2 } },
        { name: LL('拾遗老人 石伯', 'Relic Gleaner Stowe'), kind: 'elder', d: [LL('遗迹最深处就是岩脊巨像的居所。', 'The Ridge Colossus lives in the deepest part of the ruins.'), LL('它记了几千年的事，你不问，它就不说。可惜从来没有人问。', "It remembers thousands of years. If you don't ask, it won't say. A pity no one ever has."), LL('带上你最强的伙伴吧。', 'Take your strongest partners.')], gift: { item: 'revive', n: 1 } },
      ],
    },
    // ---------------- 穹风星 aeris ----------------
    {
      id: 'aeris', name: LL('穹风星', 'Aeria'), el: 'gale', color: '#8fd6c8', unlock: 'boss_terron', lv: [37, 46], theme: 'sky', seed: 606,
      extra: ['moss_1a', 'bolt_1a', 'rock_1a'],
      desc: LL('漂浮在高空的群岛星球，岛与岛之间由气流桥相连，一抬头就是望不到边的云海。', 'A planet of islands afloat in the high sky, joined by bridges of wind. Look up, and the sea of clouds has no end.'),
      areaNames: [LL('云阶码头', 'Cloudstep Dock'), LL('浮岛长廊', 'Skyisle Walk'), LL('苍穹之巅', 'Firmament Peak')],
      boss: { lv: 45, hp: 1.2, atk: 0.9, name: LL('苍穹之翼', 'Wings of the Firmament'), intro: [LL('云海忽然向两侧散开，一道青色的气旋拔地而起。', 'The sea of clouds parts, and a blue-green whirlwind shoots upward.'), LL('一只展开巨大羽翼的星灵从高天缓缓降落。', 'A Lumen with vast wings spread wide descends slowly from the heights.'), LL('它清亮地鸣叫：你是来送回信的吗？……不是啊。那就陪我飞一场。', 'Its call is clear and bright: Have you brought me a reply? …No? Then come and fly with me a while.')] },
      npcs: [
        { name: LL('码头调度 云舟', 'Dockmaster Cirrus'), kind: 'pilot', d: [LL('云阶码头每天都有飞船靠岸，今天风不大。', 'Ships put in at Cloudstep Dock every day. Not much wind today.'), LL('风系星灵不怕苔藤，但怕雷电和岩石，记住啦。', "Gale Lumens don't mind moss, but they fear lightning and rock. Remember that.")], gift: { item: 'potion2', n: 2 } },
        { name: LL('小翎', 'Plume'), kind: 'kid', d: [LL('我想有一对会飞的翅膀！', 'I want a pair of wings that really fly!'), LL('听说山顶的风里藏着很罕见的星灵，可我不敢去。', "They say there's a really rare Lumen hiding in the wind up at the peak. I don't dare go, though.")], gift: { item: 'capsule2', n: 2 } },
        { name: LL('护理机 轻羽', 'Medbot Feather'), kind: 'robot', d: [LL('呼——我是轻羽，让暖风带走你们的疲惫。', 'Whoosh. I am Feather. Let the warm breeze carry off your weariness.'), LL('请放松……修复中……', 'Please relax… Mending…'), LL('好了，现在轻得像羽毛一样。', 'There. Light as a feather.')], heal: true },
        { name: LL('气流工程师 衡风', 'Airflow Engineer Vane'), kind: 'scientist', d: [LL('风蚀羽晶会在强风中慢慢生长，每一颗都很漂亮。', 'Windworn Plumes grow slowly in strong wind. Every one of them is beautiful.'), LL('长廊里的气流桥有时会反向，所以走路要稳。', 'The wind bridges on the Skyisle Walk sometimes reverse, so mind your footing.')], gift: { item: 'battery', n: 1 } },
        { name: LL('观云老者 天泽', 'Cloudwatcher Anselm'), kind: 'elder', d: [LL('苍穹之翼栖息在最高的那座岛上。', 'The Wings of the Firmament roosts on the highest island.'), LL('它的羽翼能卷起龙卷，也能托起迷路的旅人。', 'Its wings can raise a tornado. They can also hold up a traveler who has lost the way.'), LL('从前天顶有股长风，专替大家送信。有一年风停了，听说还丢过一封。', "There used to be a long wind at the top of the sky that carried everyone's letters. One year it stopped. They say a letter was lost."), LL('请带着善意去见它。', 'Please go to it with kindness.')], gift: { item: 'potion3', n: 1 } },
      ],
    },
    // ---------------- 星渊 nebula ----------------
    {
      id: 'nebula', name: LL('星渊', 'the Star Abyss'), el: 'star', color: '#b48cf0', unlock: 'boss_aeris', lv: [45, 56], theme: 'nebula', seed: 707,
      extra: ['tide_1a', 'flame_1a', 'gale_1a', 'rock_1a'],
      desc: LL('悬浮在星云深处的神秘区域，脚下是流动的星光，传说所有星灵都从这里诞生。', 'A mysterious place adrift deep in the nebula, with starlight flowing underfoot. Legend says every Lumen was born here.'),
      areaNames: [LL('微光渡口', 'Glimmer Crossing'), LL('星云回廊', 'Nebula Gallery'), LL('诞生之环', 'Ring of Birth')],
      boss: { lv: 54, hp: 1.25, atk: 1, name: LL('星渊主宰', 'Abyss Sovereign'), intro: [LL('星光汇聚成漩涡，整片星云安静得能听见心跳。', 'Starlight gathers into a whirlpool. The nebula is so quiet you can hear your own heart.'), LL('一只披着银河的星灵缓缓睁开了眼睛。', 'A Lumen cloaked in the galaxy slowly opens its eyes.'), LL('它挪了一步，把身后的什么东西挡住了，低声说：你走了很远。看着我，不要看后面。', 'It takes one step, hiding something behind it, and says softly: You have come a long way. Look at me. Do not look behind me.')] },
      npcs: [
        { name: LL('引渡人 辰影', 'Ferryman Vesper'), kind: 'elder', d: [LL('欢迎来到星渊，巡航员。', 'Welcome to the Star Abyss, Wayfarer.'), LL('这里的每一粒星尘，都曾是某只星灵的第一声啼哭。', "Every grain of stardust here was once some Lumen's first cry.")], gift: { item: 'potion3', n: 1 } },
        { name: LL('小萤', 'Glim'), kind: 'kid', d: [LL('你看，星星在跟着我们走呢！', 'Look, the stars are walking along with us!'), LL('萤火号也是被星光指引才找到这里的吗？', 'Did starlight show the Firefly the way here, too?')], gift: { item: 'capsule3', n: 2 } },
        { name: LL('护理机 星泉', 'Medbot Starwell'), kind: 'robot', d: [LL('叮——我是星泉，用星光为你们修复。', 'Ding. I am Starwell. I will mend you with starlight.'), LL('请安静地闭上眼睛……', 'Please close your eyes, quietly…'), LL('修复完成，愿星光照亮你的旅程。', 'Mending complete. May starlight brighten your journey.')], heal: true },
        { name: LL('星图学者 观澜', 'Star Cartographer Merrin'), kind: 'scientist', d: [LL('星尘结晶是这里最珍贵的矿物，在商店里价格很高。', 'Stardust Crystal is the most precious mineral here. The shop pays very well for it.'), LL('星系星灵能克制同属星系的伙伴，也只怕它们自己。', 'Star Lumens are strong against other Star Lumens. Their own kind is what they have to fear.'), LL('带上你最信任的队伍吧。', 'Take the team you trust most.'), LL('昨晚仪器画出一道光，是往门里缩的，方向全反了。大概是受潮，我晒晒它。', "Last night my instrument drew a light shrinking back into the Gate. Entirely the wrong direction. Must be the damp. I'll set it out to dry.")], gift: { item: 'revive', n: 2 } },
        { name: LL('守环长老 无垠', 'Ring Elder Aeon'), kind: 'elder', d: [LL('诞生之环的深处，星渊主宰正在等你。', 'Deep in the Ring of Birth, the Abyss Sovereign is waiting for you.'), LL('门上那盏灯，灯罩后面破了个洞，光老往背面漏。我拿布补过三回，三回都掉了。', "The lamp on the Gate has a hole in the back of its shade, and the light keeps leaking out behind. Three times I've patched it with cloth. Three times the patch fell off."), LL('不要怕，你身边有这么多伙伴。', "Don't be afraid. Look how many companions you have beside you.")], gift: { item: 'potion3', n: 2 } },
      ],
    },
  ];

  // Outer-ring planets: optional, off the main chain. They live in G.PLANETS like the others but NOT in G.PLANET_ORDER,
  // which stays the seven-planet story route (chapter two, rivals, unlock texts and rewards count on that order and on
  // its last entry being 星渊). Code that wants every planet uses G.allPlanets().
  const OUTER = [
    // ---------------- 腐沼星 mire ----------------
    {
      id: 'mire', name: LL('腐沼星', 'Mire'), el: 'venom', color: '#b0499b', unlock: 'boss_marea', lv: [14, 22], theme: 'swamp', seed: 1010,
      visit: [['tide_2a'], ['moss_2a']], extra: ['moss_1a', 'tide_1a'],
      desc: LL('外环上一颗泡在绿水里的星球。这里什么都会烂掉，什么又都从烂掉的地方长出来，连雾都是活的。', 'A planet of the Outer Ring, steeped in green water. Everything here rots, and everything grows again from where it rotted. Even the fog is alive.'),
      areaNames: [LL('浮桩水寨', 'Stiltwater Village'), LL('垂盖菌林', 'Droopcap Grove'), LL('沉园陨池', 'Sunken Garden Pool')],
      boss: { lv: 21, hp: 1, atk: 0.72, def: 0.54, name: LL('万涎沼母', 'Miremother'), intro: [LL('池水咕嘟一声。水面的浮叶自己转了半圈，露出底下发亮的唇边。', 'The pool gives a gurgle. A floating leaf turns half a circle by itself, baring a glistening lip beneath.'), LL('三只瓶首从三个方向探出水面，盖子一开一合，像在互相商量。', 'Three pitcher heads rise from the water on three sides, lids opening and closing, as if talking it over.'), LL('左边那只嗅了嗅你，右边那只打了个嗝，中间那只开口了：不苦，也不甜……是活的。那就按活物的规矩来。', 'The left one sniffs you. The right one burps. The middle one speaks: Not bitter, not sweet… alive. Then we shall do this by the rules for living things.')] },
      npcs: [
        { name: LL('撑篙人 芦七', 'Poler Reed'), kind: 'pilot', d: [LL('慢点落脚！木板哪块响，哪块就别踩第二下。', "Easy with your feet! If a plank creaks, don't step on it twice."), LL('水是绿的，喝不得，走也走不过去。跟着栈桥，桥到哪儿，路就到哪儿。', "The water's green. Can't drink it, can't walk across it. Follow the walkway. Where it goes, the road goes."), LL('毒系怕霜，也怕星光；拿苔系去碰，那是送点心。岩系皮厚，挨得住。', "Venom fears frost and starlight. Send in a Moss Lumen and you're serving snacks. Rock's thick-skinned; it can take it.")], gift: { item: 'cure', n: 3 } },
        { name: LL('小荸荠', 'Little Chestnut'), kind: 'kid', d: [LL('我家的房子有八条腿！涨水的时候，它会自己站高一点。', 'Our house has eight legs! When the water comes up, it stands a bit taller all by itself.'), LL('奶奶说菌林里有三顶会喷粉的大帽子，要从大的拍到小的，叶子才肯浮上来。', "Granny says there are three big caps in the grove that puff powder. You have to pat them from biggest to smallest, or the leaves won't float up."), LL('我拍反了，喷了一脸，打了一天的喷嚏。阿——嚏！你看，还没好。', 'I did it backward and got a faceful. I sneezed all day. Ah—choo! See? Still going.')], gift: { item: 'capsule', n: 4 } },
        { name: LL('护理机 咕嘟', 'Medbot Gurgle'), kind: 'robot', d: [LL('咕嘟。请不要介意声音，那是我在煮解毒汤。', 'Gurgle. Please do not mind the noise. I am making antidote soup.'), LL('诊断：轻微中毒，中等潮湿，严重好奇。前两项马上处理。', 'Diagnosis: mild poisoning, moderate dampness, severe curiosity. I will treat the first two now.'), LL('处理完毕。剩下的汤我自己喝。……我没有嘴。先放着。', 'Treatment complete. I will drink the rest of the soup myself. …I have no mouth. It can wait.')], heal: true },
        { name: LL('菌学者 温若菇', 'Mycologist Amanita'), kind: 'scientist', d: [LL('别踩那片白丝！那不是蛛网，是整座林子的电话线。', "Don't step on those white threads! That's no cobweb. It's the telephone line for the whole grove."), LL('你拍一下这头的菌盖，那头的就知道你来了，还知道你几斤几两。', "Pat a cap at this end, and the ones at the far end know you've come. They know how much you weigh, too."), LL('它们在议论你呢。放心，说的都是好话——大概。', "They're talking about you now. Don't worry, it's all good things. Probably.")], gift: { item: 'potion2', n: 1 } },
        { name: LL('守池婆婆 藻娘', 'Poolkeeper Granny Alga'), kind: 'elder', d: [LL('这坑是天上掉下来的火砸的，烧了三年。后来有颗种子落进去，喝灰长大。', 'Fire fell from the sky and made this pit. It burned for three years. Then a seed dropped in and grew up drinking ash.'), LL('它有三个脑袋，一个记仇，一个贪吃，还有一个，总在夜里替沉下去的花园数花。', 'It has three heads. One holds grudges, one is greedy, and one sits up at night counting flowers for the garden that sank.'), LL('你去见它，别光防着毒。它把毒都含在自己嘴里，这池水才养得活别的东西。', "When you meet it, don't think only of the venom. It holds all of that in its own mouths, so that this pool can keep other things alive.")], gift: { item: 'revive', n: 1 } },
      ],
    },
    // ---------------- 锈环站 ferra ----------------
    {
      id: 'ferra', name: LL('锈环站', 'Rust Ring Station'), el: 'gear', color: '#8fa3b5', unlock: 'boss_pyra', lv: [22, 30], theme: 'wreck', seed: 1111,
      visit: [['bolt_1a'], ['flame_2a']], extra: ['bolt_3a', 'flame_1a'],
      desc: LL('外环上没有这颗星球——这里只有一座没人关灯的轨道船坞。人走了六十年，传送带还在转，机器学会了自己找活干。', 'There is no planet here on the Outer Ring, only an orbital shipyard where no one turned off the lights. The people left sixty years ago. The belts still run, and the machines have learned to find work for themselves.'),
      areaNames: [LL('泊环长廊', 'Docking Ring'), LL('传送铸造厅', 'Conveyor Foundry'), LL('千钥深库', 'Thousand-Key Vault')],
      boss: { lv: 29, hp: 1.12, atk: 0.85, def: 0.9, name: LL('千钥守库者', 'Keywarden'), intro: [LL('整面墙忽然转了四分之一圈。那不是墙，是一扇门；那也不是门，它有腿。', "The whole wall suddenly makes a quarter turn. It isn't a wall, it's a door. It isn't a door, either. It has legs."), LL('成百上千把钥匙在它颈边哗啦作响，巨大的表盘独眼一格一格转向你，停住。', 'Keys jangle around its neck by the hundreds. One huge dial of an eye clicks around toward you, notch by notch, and stops.'), LL('来访登记：六十年零四天，第一位。请出示通行证。……没有？那么，按规程，出示你的本事。', 'Visitor log: sixty years and four days, first entry. Present your pass. …None? Then, as per regulations, present your abilities.')] },
      npcs: [
        { name: LL('拆船人 铆三', 'Shipbreaker Hobbs'), kind: 'pilot', d: [LL('靠右走，左边那段地板去年掉下去了，现在大概绕着站在飞。', "Keep right. The floor on the left dropped out last year. It's probably in orbit around the station by now."), LL('传送带别跟它较劲。顺着走省脚力，逆着走练腿。', "Don't fight the conveyor belts. Go with them and save your feet; go against them and build your legs."), LL('械系怕水、怕雷，还怕一嗓子好听的——共鸣能把螺丝震松。', 'Gear fears water, lightning and a really good voice. Hit the right note and the screws shake loose.')], gift: { item: 'battery', n: 1 } },
        { name: LL('小垫片', 'Gasket'), kind: 'kid', d: [LL('我是在这儿捡到的！不对，是这儿捡到我的！……反正我住这儿。', 'I found this place! No, wait, this place found me! …Anyway, I live here.'), LL('看见那扇圆窗没有？多敲两下它会擦干净自己，有时候能看见流星。', 'See that round window? Knock a couple of times and it wipes itself clean. Sometimes you can see shooting stars.'), LL('铸造厅的三个阀门，灯少的先拧，灯多的后拧。拧错了它只会叹气，不会爆炸。', "There are three valves in the foundry. Turn the one with the fewest lights first and the one with the most last. If you get it wrong it only sighs. It doesn't explode.")], gift: { item: 'capsule2', n: 2 } },
        { name: LL('护理机 扳扳', 'Medbot Spanner'), kind: 'robot', d: [LL('编号八零八，保修期已过期五十九年。仍在保修。', 'Unit 808. Warranty expired fifty-nine years ago. Still honoring it.'), LL('本机原为起重机维修单元。星灵，也是一种起重机。请放松，不要拧紧自己。', 'This unit was built to repair cranes. A Lumen is a kind of crane. Please relax. Do not tighten yourselves.'), LL('维修完成，多出两颗螺丝。这是正常现象。', 'Repairs complete. Two screws left over. This is normal.')], heal: true },
        { name: LL('机械考古师 齐问荆', 'Machine Archaeologist Quill'), kind: 'scientist', d: [LL('这些机器没有疯，它们在按最后一道指令干活。', "These machines haven't gone mad. They're carrying out their last instruction."), LL('最后一道指令只有四个字：等人回来。所以传送带不敢停，灯也不敢关。', "It was only four words long: Wait for our return. So the belts don't dare stop, and the lights don't dare go out."), LL('你走过的时候，留意它们的灯。会先暗一下，再亮起来——那是在认人。', "Watch their lamps as you walk by. They dim for a moment, then brighten. They're checking whether they know you.")], gift: { item: 'notes', n: 1 } },
        { name: LL('末班站长 路守一', 'Last Stationmaster Warrick'), kind: 'elder', d: [LL('全站撤离那天，我把钥匙一把一把挂在它身上，说：替我看着，我去去就回。', "The day we evacuated, I hung the keys on it one by one and said: Look after things for me. I won't be long."), LL('我回来得太晚了。它还认得我的脚步，却不肯把门让开：规程里没有“老朋友”这一项。', 'I came back far too late. It still knows my footsteps, but it won\'t let me through. There\'s no entry in the regulations for "old friend".'), LL('你去吧。它要的是一个说得过去的理由。赢它一场，它就能下班了。', 'You go. All it needs is a reason it can put in the log. Beat it once, and it can clock out.')], gift: { item: 'potion2', n: 3 } },
      ],
    },
    // ---------------- 凛霜星 glacia ----------------
    {
      id: 'glacia', name: LL('凛霜星', 'Gelida'), el: 'frost', color: '#9fdcf5', unlock: 'boss_volta', lv: [30, 38], theme: 'ice', seed: 808,
      extra: ['tide_1a', 'gale_1a'],
      desc: LL('外环上一颗几乎不转的冰星，白昼长得像忘了结束。冰层底下封着一万年的雪，踩上去能听见它们翻身。', 'An ice planet of the Outer Ring that hardly turns; its days are so long they seem to have forgotten to end. Ten thousand years of snow lie sealed under the ice. Step on it and you can hear them roll over.'),
      areaNames: [LL('封冻泊场', 'Frozen Berth'), LL('蓝隙冰原', 'Bluecleft Icefield'), LL('沉眠冰堂', 'Slumbering Ice Hall')],
      boss: { lv: 37, hp: 1.15, atk: 1.1, def: 1.05, name: LL('长眠霜主', 'The Long Sleeper'), intro: [LL('冰堂深处传来一声很慢、很沉的呼吸，满壁的霜花随之亮了一瞬。', 'From deep in the ice hall comes a breath, very slow and very heavy. For an instant the frost flowers on every wall light up with it.'), LL('你以为是冰柱的东西动了——一头背负着整片冰林的巨兽，直起了身。', 'What you took for pillars of ice moves. A colossal beast, carrying a whole forest of ice on its back, straightens up.'), LL('它没有咆哮，只是俯身看你，白气落在你的靴尖：小小的热源啊，你是来叫醒我的，还是来陪我站一会儿的？', "It doesn't roar. It only bends to look at you, its white breath settling on the toes of your boots: Little warm thing, have you come to wake me, or to stand with me a while?")] },
      npcs: [
        { name: LL('破冰员 贺凌', 'Icebreaker Halvard'), kind: 'pilot', d: [LL('停稳了？……嗯，没压裂。算你会开。', "Set down all right? …Hm. Didn't crack the ice. You can fly, I'll give you that."), LL('湖面能走。走上去就别想着急停，它会送你到对岸。', "You can walk on the lake. Just don't expect to stop short; it'll carry you to the far shore."), LL('霜系的家伙怕火、怕石头，也怕硬拳头。别的，自己看。', 'Frost types fear fire, rock and a hard fist. The rest you can find out yourself.')], gift: { item: 'potion2', n: 2 } },
        { name: LL('小凇', 'Flurry'), kind: 'kid', d: [LL('我在湖心刻了名字！明天再去看，字会自己长出冰花来。', 'I carved my name in the middle of the lake! By tomorrow the letters will have grown ice flowers all by themselves.'), LL('你听过冰唱歌吗？前面冰原有三根冰棱，从最粗的敲到最细的，就是一首。', "Have you ever heard ice sing? There are three icicles out on the icefield. Tap them from thickest to thinnest and it's a song."), LL('我只敲对过一次，后来被姐姐喊回家吃饭了。', 'I only got it right once. Then my sister called me home for dinner.')], gift: { item: 'capsule2', n: 2 } },
        { name: LL('护理机 煨煨', 'Medbot Simmer'), kind: 'robot', d: [LL('咔、咔——预热完成。我是煨煨，全星球最暖和的机器。', 'Click, click. Preheating complete. I am Simmer, the warmest machine on the planet.'), LL('请把冻僵的伙伴放到我的盖子上，不要排队，挤一挤更暖。', 'Please set your frozen partners on my lid. No need to line up. Squeezing in is warmer.'), LL('好了。离开前请再烤一分钟手，这是规定。规定是我定的。', 'Done. Please warm your hands for one more minute before you go. That is the rule. I made the rule.')], heal: true },
        { name: LL('冰芯学者 纪霜年', 'Ice-Core Scholar Isolde'), kind: 'scientist', d: [LL('我钻了九百米冰芯。每一层雪里都有星灵的脚印，一层比一层大。', "I've drilled nine hundred meters of ice core. There are Lumen footprints in every layer of snow, and the deeper the layer, the larger they get."), LL('最深那层只有一对脚印，走到冰堂里，就再也没有出来。', 'The deepest layer has a single pair. They go into the ice hall and never come out.'), LL('凝霜晶也是那一层的东西。它不化，放在口袋里，口袋会先结冰。', "Stillfrost Gems come from that layer, too. They don't melt. Put one in your pocket and it's the pocket that freezes.")], gift: { item: 'battery', n: 2 } },
        { name: LL('守眠人 白蔺', 'Sleepwarden Bryony'), kind: 'elder', d: [LL('声音放轻些。它睡了很久，可它听得见。', 'Keep your voice down. It has slept a long time, but it can hear.'), LL('从前雪崩要埋掉山下的村子，是它站起来，用背接住的。接住以后，就一直没有放下。', 'Once, an avalanche was about to bury the village below. It stood up and caught it on its back. It has never put it down since.'), LL('冰川从前是海，它骨子里还认得雷和水草。你去吧——它只想知道，外头现在还有没有人肯替别人站着。', 'The glacier used to be sea, and in its bones it still knows lightning and waterweed. Go. It only wants to know if there is still anyone out there willing to stand for someone else.')], gift: { item: 'revive', n: 2 } },
      ],
    },
    // ---------------- 砺锋星 agon ----------------
    {
      id: 'agon', name: LL('砺锋星', 'Agon'), el: 'brawl', color: '#d9624c', unlock: 'boss_aeris', lv: [46, 54], theme: 'arena', seed: 909,
      extra: ['rock_1a', 'flame_1a'],
      desc: LL('外环上一颗满是圆环刻痕的赤色星球，从太空就能看见那些擂台。这里的星灵见面先行礼，再动手。', 'A red planet of the Outer Ring, scored all over with circles. They are arenas, and you can see them from space. Lumens here bow first, then fight.'),
      areaNames: [LL('崖畔练武台', 'Cliffside Terrace'), LL('悬环石谷', 'Hanging Ring Gorge'), LL('镇鼓大擂', 'Great Drum Arena')],
      boss: { lv: 53, hp: 1.2, atk: 1.15, def: 1.2, name: LL('擂鼓之王', 'King of Drums'), intro: [LL('咚。脚下的整座山台震了一下。', 'Boom. The whole mountain terrace shakes beneath you.'), LL('咚、咚。看台上的旗子全都朝向同一个地方——场中央那头背着巨鼓的蛮牛。', 'Boom, boom. Every flag in the stands points to one spot: the great ox at the center of the ring, a giant drum on its back.'), LL('它用角尖轻轻点地，像在行礼：不问来处，不问输赢。只问一句——鼓响之后，你还站不站得住？', 'It touches the ground with the tip of a horn, as if bowing: I do not ask where you come from, or whether you win. I ask one thing. After the drum sounds, will you still be standing?')] },
      npcs: [
        { name: LL('擂台执事 燕断', 'Arena Steward Swift'), kind: 'pilot', d: [LL('来者报名！……开玩笑的，这里不登记，只看脚印深不深。', "State your name! …Just joking. We don't keep a register. We only look at how deep your footprints are."), LL('斗系的星灵拳头硬，岩、霜、普三系挨上一下都够呛。', 'Brawl Lumens hit hard. Rock, Frost and Plain all feel it when one lands.'), LL('想占便宜就带风系和星系来。拳头打不着风，也够不着星星。', "If you want an edge, bring Gale and Star. A fist can't hit the wind, and it can't reach the stars.")], gift: { item: 'potion3', n: 1 } },
        { name: LL('小桩', 'Stump'), kind: 'kid', d: [LL('我每天踢桩三百下！桩没事，我的鞋有事。', "I kick the post three hundred times a day! The post is fine. My shoes aren't."), LL('师父说桩子不会躲，所以才最难打——它在等你先累。', "Master says a post never dodges, and that's why it's the hardest thing to beat. It's waiting for you to tire first."), LL('你也去踢一脚嘛，踢歪了我不笑你。', "Go on, give it a kick. I won't laugh if you miss.")], gift: { item: 'capsule3', n: 1 } },
        { name: LL('护理机 绷绷', 'Medbot Gauze'), kind: 'robot', d: [LL('嘀。检测到：淤青、扭伤、不服气。前两样我能修。', 'Beep. Detected: bruises, sprains, wounded pride. I can fix the first two.'), LL('请坐好，不要在修复时比划招式……说了不要比划。', 'Please sit still. No practicing moves while I mend you… I said no practicing.'), LL('修复完毕。第三样请留着，它对你有用。', 'Mending complete. Please keep the third one. You will find it useful.')], heal: true },
        { name: LL('拓印师 祁砚', 'Rubbing-Maker Corvin'), kind: 'scientist', d: [LL('嘘，我在拓这个脚印。三百年前一位高手留下的，只有半个。', "Shh, I'm taking a rubbing of this footprint. A master left it three hundred years ago. There's only half of it."), LL('另外半个在对面那道石环里。他一步跨过了整条山谷。', 'The other half is in that stone ring across the way. He crossed the whole gorge in one stride.'), LL('谷里三面锣，据说照他出拳的轻重敲——由沉到脆——高台就会让路。', 'There are three gongs in the gorge. They say if you strike them the way he threw his punches, from deep to bright, the high platform will make way.')], gift: { item: 'notes', n: 2 } },
        { name: LL('前代擂主 厉青梧', 'Former Champion Sterling'), kind: 'elder', d: [LL('我在那面鼓前站过四十七回，倒过四十七回。', 'Forty-seven times I stood before that drum, and forty-seven times I fell.'), LL('第四十八回我没有上场，坐在台下听完了整套鼓。那天我才算懂它。', "The forty-eighth time I didn't go up. I sat below and listened to the whole performance. That was the day I understood it."), LL('它敲的不是战鼓，是心跳。它的背是山石，怕潮水，也怕星光。听见自己的心跳了，就去吧。', "What it beats is no war drum. It's a heartbeat. Its back is mountain stone; it fears the tide, and starlight. When you can hear your own heart, go.")], gift: { item: 'potion3', n: 2 } },
      ],
    },
    // ---------------- 幽幕星 umbra ----------------
    {
      id: 'umbra', name: LL('幽幕星', 'Umbra'), el: 'shade', color: '#6a5d9a', unlock: 'boss_terron', lv: [38, 46], theme: 'dusk', seed: 1212,
      visit: [['star_2a'], ['gale_1a']], extra: ['star_3a', 'gale_3a'],
      desc: LL('外环上一颗永远停在傍晚的星球。太阳卡在地平线上，不肯落也不肯升，所有的影子都比主人长。', 'A planet of the Outer Ring where it is always dusk. The sun is stuck on the horizon and will neither set nor rise, and every shadow is longer than its owner.'),
      areaNames: [LL('掌灯镇', 'Lamplit Town'), LL('黑玻璃林', 'Black Glass Grove'), LL('恒蚀天坑', 'Ever-Eclipse Pit')],
      boss: { lv: 45, hp: 1.35, atk: 1.25, def: 1.25, name: LL('垂幕蝠王', 'Shroudsire'), intro: [LL('天坑里没有风，头顶的黑幕却轻轻动了一下。', 'There is no wind in the pit, yet the black curtain overhead stirs.'), LL('幕布缓缓拉开。里面没有舞台，只有一片没有星星的夜，和一只淡白色的眼睛，倒着看你。', 'Slowly the curtain opens. There is no stage behind it, only a night without stars, and one pale eye, looking at you upside down.'), LL('嘘。这里最后一盏灯是我吹灭的，不是为了怕光，是为了让你们看清自己的影子。来，让它站起来，与我说话。', 'Hush. It was I who blew out the last lamp here. Not for fear of the light, but so that you might see your own shadows clearly. Come. Let yours stand up and speak with me.')] },
      npcs: [
        { name: LL('点灯人 薄暮', 'Lamplighter Dusk'), kind: 'pilot', d: [LL('初来的？先别急着赶路，把手边的灯点上。镇上的规矩，过客点一盏，走时不必熄。', "New here? Don't rush off yet. Light the lamp beside you. It's the custom in town: every passerby lights one, and needn't put it out when they go."), LL('一条街的灯都亮了，街就醒了。醒着的街，待人总是大方些。', "When every lamp on a street is lit, the street wakes up. A street that's awake is always more generous."), LL('影系躲得开许多东西，躲不开拳头，也躲不开闪电。星系和风系，劝你留在后排。', "Shade can slip away from many things, but not from a fist, and not from lightning. Star and Gale, I'd keep in the back row.")], gift: { item: 'potion3', n: 1 } },
        { name: LL('小晌午', 'Little Noon'), kind: 'kid', d: [LL('我叫晌午！因为我从来没见过晌午，妈妈就给了我一个。', "My name's Noon! I'd never seen a noon, so Mama gave me one."), LL('我的影子比我高，我就让它走前面。它要是停下来，我也停。', "My shadow's taller than me, so I let it go in front. If it stops, I stop."), LL('玻璃林里的树会唱歌。三棵胖瘦不一样的，从最低的声音敲到最高的，坡上的刺就缩回去啦。', 'The trees in the glass grove can sing. There are three, some fat, some thin. Tap them from the lowest note to the highest and the thorns on the slope pull back.')], gift: { item: 'capsule2', n: 3 } },
        { name: LL('护理机 阿烛', 'Medbot Taper'), kind: 'robot', d: [LL('请勿移动。我的照明范围只有一米二，您的伙伴需要待在里面。', 'Please do not move. My light reaches only one point two meters, and your partners need to stay inside it.'), LL('伤口在光里会好得快一些。没有科学依据，但统计数据支持。', 'Wounds heal a little faster in the light. There is no scientific basis for this, but the statistics are in favor.'), LL('痊愈。您可以回到暗处了。我会把灯再留三分钟，以防您回头。', 'Healed. You may return to the dark. I will leave the light on for three more minutes, in case you look back.')], heal: true },
        { name: LL('听林人 卫玄瓷', 'Grove-Listener Celadon'), kind: 'scientist', d: [LL('这些树不长叶子，只长声音。每一圈年轮，都是一次有人路过。', "These trees don't grow leaves, only sound. Every ring in the trunk is a time someone passed by."), LL('我敲过最老的那棵，里头有一段脚步声，很轻，走走停停，像怕吵醒谁。', 'I tapped the oldest one. There are footsteps inside, very light, starting and stopping, as if afraid to wake someone.'), LL('后来我在自己的录音里听见了同样的脚步。那是我小时候来过。', 'Later I heard those same footsteps in my own recordings. I had come here as a child.')], gift: { item: 'notes', n: 2 } },
        { name: LL('守蚀人 晏无明', 'Eclipse Keeper Nox'), kind: 'elder', d: [LL('头顶那轮黑日，一百年没挪过。人人都说是它把光吞了。', "That black sun overhead hasn't moved in a hundred years. Everyone says it swallowed the light."), LL('其实是它张开翅膀，替这座镇子挡着一颗太亮的星。挡久了，自己就成了夜。', 'In truth it opened its wings to shield this town from a star that was too bright. It shielded us so long that it became the night.'), LL('它不坏，只是太久没人跟它说话，除了自己的影子。你带着伙伴去，热闹些。', "It isn't bad. It's only that no one has talked to it in a very long time, except its own shadow. Take your partners along. It'll be livelier.")], gift: { item: 'revive', n: 2 } },
      ],
    },
    // ---------------- 鸣砂星 sona ----------------
    {
      id: 'sona', name: LL('鸣砂星', 'Sonara'), el: 'chime', color: '#f0a9c8', unlock: 'boss_nebula', lv: [58, 66], theme: 'dune', seed: 1313,
      visit: [['rock_1a'], ['gale_1a']], extra: ['rock_3a', 'gale_2a'],
      desc: LL('外环最远处的一颗玫瑰色沙星。沙丘会唱歌，每天换一个调子；听久了你会发现，它在学你说话的声音。', "A rose-colored desert planet at the far end of the Outer Ring. The dunes sing, in a new key every day. Listen long enough and you'll find they are learning the sound of your voice."),
      areaNames: [LL('歌丘泊地', 'Singing Dune Landing'), LL('风管峡谷', 'Windpipe Canyon'), LL('鸣镜天坑', 'Ringing Mirror Pit')],
      boss: { lv: 65, hp: 1.4, atk: 1.4, def: 1.3, name: LL('鸣砂蠕龙', 'Songwyrm'), intro: [LL('玻璃坑底先响起一个音，低得只有靴底听得见。', 'First a note sounds at the bottom of the glass pit, so low that only the soles of your boots can hear it.'), LL('沙从四面八方往下淌，一道带孔的巨大身躯拱出坑底，风穿过每一个孔，每一个孔都是一句话。', 'Sand pours down from every side. A vast body, full of holes, arches up out of the pit. Wind passes through each hole, and each hole is a sentence.'), LL('走过七颗星的旅人，你的脚步里有七种声音。这一段，我还不会唱。教我。', 'Traveler of seven stars, there are seven voices in your footsteps. This passage I cannot sing yet. Teach me.')] },
      npcs: [
        { name: LL('驼铃信使 桑迟', 'Caravan Courier Tarry'), kind: 'pilot', d: [LL('熄火，熄火！你那引擎跑调了，沙丘会跟着学坏的。', "Cut the engine, cut the engine! It's out of tune, and the dunes will pick up bad habits."), LL('看见沙面往下淌的地方，站上去它就带你走。想逆着爬也行，慢一点，别恼。', "Where you see the sand running downhill, stand on it and it'll carry you. You can climb against it too. Slowly, and don't get cross."), LL('鸣系最怕两样：一样是苔，软绵绵的，把声音全吃了；一样是影，连回声都不还你。', "Chime fears two things. One is moss: so soft it eats up every sound. The other is shade: it won't even give you back an echo.")], gift: { item: 'potion3', n: 2 } },
        { name: LL('小沙哑', 'Little Rasp'), kind: 'kid', d: [LL('嘿——！你听，沙丘还给我一句“嘿”，比我的好听。', 'Heeey! Hear that? The dune gave me back a "hey", and it\'s nicer than mine.'), LL('我每天换一句话教它。昨天教的是“早点回家”，今天整片沙漠都在喊我回家。', 'I teach it a new line every day. Yesterday it was "come home early". Today the whole desert is calling me home.'), LL('峡谷里三块圆石头也会唱。大的声音低，小的声音高，从低唱到高，石管子就让路。', "There are three round stones in the canyon that sing, too. The big one's low, the little one's high. Play them from low to high and the stone pipes make way.")], gift: { item: 'capsule3', n: 2 } },
        { name: LL('护理机 哆来', 'Medbot Do-Re'), kind: 'robot', d: [LL('请张嘴，说“啊”。不是您，是您的伙伴。音高偏低，疑似疲劳。', 'Please open your mouth and say "ah". Not you. Your partner. Pitch slightly low. Fatigue suspected.'), LL('治疗方式：听一段四小节的曲子。副作用：会记住三天。', 'Treatment: listen to a tune of four bars. Side effect: it stays in your head for three days.'), LL('疗程结束。如果晚上还在哼，属于正常的好听。', 'Treatment complete. If you are still humming tonight, that is normal. It is a good tune.')], heal: true },
        { name: LL('调音师 应悬', 'Tuner Cadence'), kind: 'scientist', d: [LL('整条峡谷是一架风琴，缺了一根管子，所以永远差一个音收尾。', 'The whole canyon is a pipe organ with one pipe missing, so it is always one note short of an ending.'), LL('我量了九年，那个音不在石头里，在坑底那位的身体里。', "I measured for nine years. That note isn't in the stone. It's in the body of the one at the bottom of the pit."), LL('它每次起身，曲子才算完整。那一刻你别捂耳朵，那是这颗星球唯一一次把话说完。', "Only when it rises is the piece complete. Don't cover your ears then. It's the one time this planet gets to finish its sentence.")], gift: { item: 'battery', n: 3 } },
        { name: LL('默者 闻人寂', 'The Silent One Tacet'), kind: 'elder', d: ['……', LL('（他在沙上写字）我从前是歌者。有一天把最好的那支歌唱给了沙海，就不再需要声音了。', '(He writes in the sand.) I used to be a singer. One day I sang my best song to the sea of sand, and after that I had no more need of a voice.'), LL('（他抹平沙面，又写）它一直替我唱着。去吧，把你的那支也留给它。', '(He smooths the sand and writes again.) It has been singing for me ever since. Go. Leave it yours as well.')], gift: { item: 'potion3', n: 3 } },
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
