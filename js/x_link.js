// 联携: the team fights together. A gauge fills from varied play; when it is full, the creature on the field calls a team
// mate from the bench and the two make one move whose name, effect and picture depend on their elements.
// Load last of all modules that wrap G.Battle.create (after x_legend_apex.js). No shared file is changed.
//   PAIRS   the table: 68 element pairs + 「同心」 (same element) + 「并肩」 (pairs without a move of their own)
//   FX      effect words used by the table, each with its text and its rule, so the text always says what happens
//   attach  gauge, the link turn, lasting marks (through G.battleExt), late opponents
//   FIN     the big closing effects; makeSeq() plays the two-creature sequence through G.MoveFx.make
// State: G.S.link = { g: gauge kept between battles, seen: {pair: times}, met, tut } (missing = nothing yet).
(function () {
  const G = window.G, DOM = typeof document !== 'undefined';
  const ORDER = ['moss', 'tide', 'flame', 'bolt', 'rock', 'gale', 'star', 'frost', 'brawl', 'shade', 'gear', 'venom', 'chime', 'plain'];
  const FULL = 100, KEEP = 40, OPEN_FLAG = 'boss_marea', FOE_FLAG = 'boss_aeris', FOE_LV = 45;
  const elName = (e) => (G.ELS[e] ? G.ELS[e].name : LL('？', '?'));
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* sound off */ } };

  // ================================================================ the table
  // [main+second element, name, power, effects, closing effect, its settings, accent, one line (hint before, note after discovery)]
  const ROWS = [
    ['tide+moss', LL('春潮没岸', 'Spring Flood'), 80, 'regen:3 team:10', 'wave', {}, 'props:petal', LL('水涨到岸边，睡着的种子就都醒了。', 'The water climbs to the bank, and every sleeping seed wakes up.')],
    ['flame+moss', LL('野火逢春', 'Wildfire Spring'), 100, LL('burn:100 dot:余烬,3', 'burn:100 dot:Embers,3'), 'bloom', { n: 9, hot: 1 }, 'props:ember', LL('烧过的山坡，来年开得最满。', 'The hillside that burned is the one that blooms fullest next year.')],
    ['moss+rock', LL('根穿千岩', 'Rootbreaker'), 90, 'wash foe.def:-1', 'cage', { kind: 'vine' }, 'props:rock', LL('石头很硬，可是它不着急。', 'The stone is very hard, but it\'s in no hurry.')],
    ['gale+moss', LL('万叶回风', 'Leafwheel'), 85, 'haste:2', 'whirl', { debris: 'leaf' }, 'props:leaf', LL('整座林子的叶子，一齐转了个身。', 'Every leaf in the forest turns over at the same moment.')],
    ['star+moss', LL('星下发芽', 'Starlit Sprout'), 75, 'heal:30 me.spa:1', 'bloom', { n: 7, star: 1 }, 'props:star', LL('有些花只在看得见星星的地方开。', 'Some flowers only open where they can see the stars.')],
    ['frost+moss', LL('雪底春芽', 'Under the Snow'), 80, 'shield:20 cure', 'spire', { kind: 'ice' }, 'sprout', LL('雪盖得越厚，下面越暖和。', 'The thicker the snow, the warmer it is underneath.')],
    ['venom+moss', LL('幽林蚀宴', 'Gloomwood Feast'), 85, 'poison:100 drain:50', 'maw', {}, 'props:leaf', LL('林子深处摆好了宴席，客人是谁却没有说。', 'A feast is laid deep in the woods. Nobody has said who the guests are.')],
    ['chime+moss', LL('林间合唱', 'Forest Choir'), 75, 'teamcure team:12', 'chord', { kind: 'eq' }, 'props:leaf', LL('先是一声虫鸣，然后整片林子都跟着唱。', 'First a single cricket, then the whole forest joins in.')],
    ['moss+plain', LL('踏青', 'Spring Outing'), 80, 'regen:3 me.spe:1', 'ghosts', {}, 'sprout', LL('天气好的时候，跑到哪里花就开到哪里。', 'On a fine day, wherever they run, flowers open behind them.')],
    ['bolt+moss', LL('惊蛰', 'First Thunder'), 90, 'para:100 me.best:1', 'storm', {}, 'sprout', LL('第一声雷，是敲给地底下听的。', 'The first thunder of the year is a knock meant for those underground.')],
    ['flame+tide', LL('沸海蒸云', 'Boiling Sea'), 95, 'foe.acc:-1 seal:2', 'geyser', { mist: 1 }, 'cloud', LL('水火见了面，谁也没赢，满天都是白汽。', 'Fire met water. Nobody won, and the sky is full of steam.')],
    ['bolt+tide', LL('雷走千浪', 'Bolt over Waves'), 100, 'para:70', 'wave', { second: 1 }, 'bolts', LL('浪头有多远，闪电就能跑多远。', 'However far the waves go, lightning can run that far too.')],
    ['tide+rock', LL('浪磨礁', 'Reefgrinder'), 85, 'guard:3', 'wave', {}, 'props:rock', LL('礁石被磨了一万年，浪也被挡了一万年。', 'The reef has been ground down for ten thousand years. The waves have been held back for just as long.')],
    ['gale+tide', LL('海天倒悬', 'Upturned Sea'), 90, 'wash foe.spe:-1', 'whirl', { debris: 'drop', second: 1 }, 'props:drop', LL('风把海提了起来，一时分不清哪边是天。', 'The wind picks up the sea, and for a moment there\'s no telling which way is sky.')],
    ['star+tide', LL('月引潮', 'Moon\'s Pull'), 90, 'echo:45,1', 'eclipse', { moon: 1 }, 'props:drop', LL('潮水退了还会再来，月亮记着时辰。', 'The tide goes out and comes back again. The moon keeps the time.')],
    ['frost+tide', LL('冰封万里', 'Frozen Leagues'), 90, 'foe.spe:-2 slow:2', 'cage', { kind: 'ice' }, 'props:shard', LL('浪还举在半空，就不动了。', 'The waves still have their arms up, and there they stay.')],
    ['chime+tide', LL('鲸落长歌', 'Whalefall Song'), 75, 'heal:30 sleep:50', 'chord', { kind: 'staff', whale: 1 }, 'props:bubble', LL('那么大的身影，歌声却轻得像要睡着。', 'So vast a shape, and a song so soft it seems to be falling asleep.')],
    ['venom+tide', LL('黑潮', 'Black Tide'), 80, 'poison:100 foe.spd:-1', 'wave', { dark: 1 }, 'cloud', LL('海水换了颜色的那天，最好别下水。', 'On days when the sea changes color, it\'s best not to go in.')],
    ['tide+plain', LL('水仗开始', 'Water Fight'), 85, 'flinch team:8', 'rain', { prop: 'bubble', big: 'drop' }, 'props:drop', LL('夏天的规矩：先泼到人的算赢。', 'Summer rules: the first to soak somebody wins.')],
    ['flame+gale', LL('火借风势', 'Fanned Flames'), 110, 'burn:70 boost:3', 'whirl', { debris: 'ember' }, 'props:ember', LL('火苗本来很小，直到有谁在后面吹了口气。', 'It was only a small flame, until someone behind it blew.')],
    ['flame+rock', LL('熔山倾落', 'Melting Peak'), 115, 'foe.def:-1', 'geyser', { rocks: 1 }, 'props:rock', LL('山也有憋不住的时候。', 'Even mountains have times when they can\'t hold it in.')],
    ['flame+star', LL('坠日', 'Falling Sun'), 120, 'foe.spd:-1', 'comet', { kind: 'sun' }, 'rings', LL('黄昏时它总要落下来，只是今天近了点。', 'It comes down every dusk. Today it\'s just a little closer.')],
    ['flame+bolt', LL('焚雷', 'Burning Thunder'), 105, 'sure', 'beam', {}, 'bolts', LL('一道光里有两种烫法。', 'One flash of light, two ways to get burned.')],
    ['flame+brawl', LL('炉中拳', 'Furnace Fist'), 100, 'unshield me.atk:1', 'slam', { kind: 'fist' }, 'props:ember', LL('拳头先在炉子里放了一会儿。', 'The fist spent a while in the furnace first.')],
    ['gear+flame', LL('满炉', 'Full Furnace'), 95, 'boost:3', 'gears', {}, 'props:ember', LL('添一铲煤，所有的轮子都快起来。', 'One more shovel of coal, and all the wheels pick up speed.')],
    ['flame+chime', LL('篝火之夜', 'Bonfire Night'), 75, 'team:14 ward:3', 'lantern', {}, 'props:note', LL('围着火坐下，总有人先哼起歌。', 'Sit round a fire, and sooner or later someone starts humming.')],
    ['shade+flame', LL('灯下黑', 'Dark by the Lamp'), 90, 'foe.acc:-1 seal:2', 'eclipse', {}, 'props:ember', LL('最亮的地方旁边，有最黑的一小块。', 'Right next to the brightest spot there is always a small patch of the darkest.')],
    ['venom+flame', LL('毒焰', 'Green Fire'), 100, 'burn:60 punish:30', 'maw', { hot: 1 }, 'props:ember', LL('火是绿色的，旁边写着「请勿靠近」。', 'The flame is green, and the sign beside it says "Please Keep Back".')],
    ['bolt+gale', LL('云中万雷', 'Cloud of Bolts'), 100, 'haste:2', 'storm', { n: 9 }, 'props:feather', LL('云越厚，里面越热闹。', 'The thicker the cloud, the livelier it gets inside.')],
    ['bolt+star', LL('天穹放电', 'Skyspark'), 100, 'expose:3', 'orbit', {}, 'bolts', LL('星星之间也会打火花，只是很少落到地上。', 'The stars throw sparks at each other, too. They just seldom reach the ground.')],
    ['bolt+gear', LL('过载', 'Overload'), 120, 'me.spe:1 recoil:15', 'gears', {}, 'bolts', LL('仪表的指针早就过了红线，谁也没去关。', 'The needle went past the red line long ago. Nobody has gone to turn it off.')],
    ['bolt+frost', LL('冰里的闪电', 'Icebound Bolt'), 90, 'para:100 foe.spe:-1', 'spire', { kind: 'ice', second: 1 }, 'bolts', LL('冰封得住光，封不住多久。', 'Ice can hold the light in, but not for long.')],
    ['bolt+brawl', LL('雷光百裂', 'Hundred Flashes'), 23, 'multi:5', 'ghosts', { n: 10 }, 'bolts', LL('看见一拳的时候，已经挨了五拳。', 'By the time you see one punch, you\'ve taken five.')],
    ['chime+bolt', LL('惊弦', 'Startled String'), 90, 'first flinch', 'chord', { kind: 'string' }, 'bolts', LL('弦绷到最紧，只等一根手指。', 'The string is drawn as tight as it goes, waiting for a single finger.')],
    ['star+rock', LL('陨星雨', 'Meteor Rain'), 95, 'expose:3', 'rain', { prop: 'rock', big: 'rock', hot: 1 }, 'rings', LL('许愿之前，先看看它往哪儿落。', 'Before you make a wish, check where it\'s going to land.')],
    ['rock+brawl', LL('镇岳', 'Settle the Peak'), 105, 'flinch foe.atk:-1', 'slam', { kind: 'foot' }, 'props:rock', LL('跺一脚，整座山都坐正了。', 'One stamp, and the whole mountain sits up straight.')],
    ['rock+gear', LL('铸城', 'Forge a City'), 75, 'shield:25 me.def:1', 'quake', { wall: 1 }, 'props:cog', LL('一块石头，一颗铆钉，一座城。', 'One stone, one rivet, one city.')],
    ['frost+rock', LL('冻土', 'Permafrost'), 85, 'foe.def:-1 slow:3', 'quake', {}, 'props:shard', LL('脚陷进去的时候是软的，拔出来就难了。', 'Soft when your foot goes in. Getting it out is another matter.')],
    ['rock+shade', LL('山影压城', 'Mountain Shadow'), 90, 'seal:3', 'slam', { kind: 'mountain' }, 'props:moon', LL('太阳落到山后面，影子先到了。', 'The sun goes down behind the mountain, and the shadow arrives first.')],
    ['chime+rock', LL('空谷回音', 'Valley Echo'), 75, 'echo:30,2', 'chord', { kind: 'staff' }, 'props:rock', LL('喊一声，山谷会替你再喊两遍。', 'Shout once, and the valley will shout it twice more for you.')],
    ['star+gale', LL('追星', 'Starchaser'), 90, 'haste:3', 'comet', { kind: 'star' }, 'props:feather', LL('它们跑得比流星还早到一步。', 'They run so fast they get there a step before the shooting star.')],
    ['frost+gale', LL('暴雪夜', 'Blizzard Night'), 90, LL('dot:风雪,3 foe.acc:-1', 'dot:Snowstorm,3 foe.acc:-1'), 'whirl', { debris: 'snow' }, 'props:snow', LL('伸出手，看不见自己的手。', 'Hold out your hand and you can\'t see it.')],
    ['shade+gale', LL('夜行', 'Nightwalk'), 95, 'first sure', 'cross', { n: 2 }, 'props:feather', LL('门没响，灯没晃，它们已经走过去了。', 'The door made no sound, the lamp never flickered, and they\'ve already gone by.')],
    ['chime+gale', LL('风铃万盏', 'Myriad Chimes'), 75, 'ward:3 regen:3', 'lantern', { bell: 1 }, 'props:feather', LL('风一来，坏运气就被叮叮当当地赶走。', 'When the wind comes, bad luck is jingled out of the house.')],
    ['gale+brawl', LL('乘风连踢', 'Windborne Kicks'), 28, 'multi:4 me.spe:1', 'ghosts', { n: 8 }, 'props:feather', LL('脚不沾地的时候，踢得最快。', 'Kicks are fastest when your feet never touch the ground.')],
    ['gale+plain', LL('顺风', 'Fair Wind'), 80, 'relay:25', 'cross', { n: 5, flat: 1 }, 'props:feather', LL('这阵风会送下一个伙伴一程。', 'This wind will see the next partner on their way.')],
    ['shade+star', LL('全食', 'Totality'), 105, 'wash foe.spa:-1', 'eclipse', { big: 1 }, 'props:star', LL('有那么几秒，天上只剩一个圈。', 'For a few seconds, all that\'s left in the sky is a ring.')],
    ['star+chime', LL('星空奏鸣', 'Night Sky Sonata'), 85, 'me.spa:1 me.spd:1', 'chord', { kind: 'staff', stars: 1 }, 'props:star', LL('每颗星是一个音，得躺着听。', 'Every star is a note. You have to listen lying down.')],
    ['star+gear', LL('星轨校准', 'Orbit Tuning'), 90, 'focus:3', 'orbit', { brass: 1 }, 'props:cog', LL('齿轮拨过一格，星星挪了一寸。', 'The gear clicks over one notch, and the stars shift by an inch.')],
    ['frost+star', LL('极光之幕', 'Polar Curtain'), 80, 'guard:3', 'aurora', {}, 'props:star', LL('天冷到极处，夜空会自己挂上帘子。', 'When the cold can go no further, the night sky hangs its own curtains.')],
    ['star+plain', LL('许愿', 'Make a Wish'), 70, 'wish:45', 'rain', { prop: 'star', big: 'star5' }, 'props:star', LL('闭上眼数三下，愿望下一回合才到。', 'Close your eyes and count to three. The wish takes until next turn to arrive.')],
    ['shade+frost', LL('无声长夜', 'Soundless Night'), 85, 'sleep:60', 'aurora', { dark: 1 }, 'props:snow', LL('没有风，没有灯，连呼吸也慢了下来。', 'No wind, no lamps. Even breathing slows down.')],
    ['gear+frost', LL('冷轧', 'Cold Rolling'), 90, 'foe.def:-2', 'slam', { kind: 'press' }, 'props:shard', LL('钢板走过两只辊子，薄得能透光。', 'The steel goes between two rollers and comes out thin enough to let light through.')],
    ['frost+chime', LL('冰棱风琴', 'Icicle Organ'), 85, 'foe.spd:-1 echo:40,1', 'spire', { kind: 'organ' }, 'props:note', LL('屋檐下的冰棱长短不齐，正好是一个音阶。', 'The icicles under the eaves are all different lengths. Together they make a scale.')],
    ['brawl+frost', LL('破冰', 'Icebreaker'), 110, 'punish:30', 'slam', { kind: 'fist' }, 'props:shard', LL('冻住的东西最怕一拳。', 'What frozen things fear most is one good punch.')],
    ['shade+brawl', LL('影子对练', 'Shadow Sparring'), 95, 'echo:50,1', 'ghosts', { dark: 1 }, 'rings', LL('收拳之后，影子才刚出拳。', 'The fist is already back when the shadow throws its punch.')],
    ['brawl+gear', LL('千锤', 'Thousand Hammers'), 100, 'foe.def:-1 me.atk:1', 'slam', { kind: 'hammer', n: 3 }, 'props:cog', LL('打铁的人数着数，数到一千才停。', 'The smith keeps count, and doesn\'t stop until a thousand.')],
    ['brawl+chime', LL('战鼓', 'War Drums'), 80, 'boost:3', 'chord', { kind: 'drum' }, 'props:note', LL('鼓点一起，后排的脚也跟着跺。', 'Once the drums begin, feet in the back row start stamping, too.')],
    ['brawl+plain', LL('勾肩搭背', 'Arm in Arm'), 90, 'relay:15 me.atk:1', 'slam', { kind: 'paw' }, 'props:star5', LL('不讲招式，讲交情。', 'It isn\'t about technique. It\'s about friendship.')],
    ['brawl+venom', LL('醉拳', 'Tipsy Fists'), 95, 'foe.atk:-1 foe.acc:-1', 'cross', { n: 6, wob: 1 }, 'props:bubble', LL('走三步退一步，谁也猜不到下一步。', 'Three steps forward, one step back, and nobody can guess the next.')],
    ['venom+shade', LL('暗沼', 'Dark Mire'), 85, 'poison:100 seal:3', 'maw', { dark: 1 }, 'cloud', LL('水面很平，平得让人想踩一脚。', 'The water is very flat. So flat you almost want to step on it.')],
    ['shade+gear', LL('停摆', 'Stopped Clocks'), 85, 'first flinch slow:2', 'gears', { clock: 1 }, 'props:cog', LL('所有的钟同时忘了下一秒。', 'Every clock forgets the next second at the same time.')],
    ['shade+plain', LL('捉迷藏', 'Hide-and-Seek'), 75, 'foe.acc:-2', 'ghosts', { dark: 1, n: 7 }, 'props:star5', LL('数到十，回头，一个也不见。', 'Count to ten, turn around, and there\'s no one in sight.')],
    ['venom+gear', LL('腐蚀液', 'Corrosive Drip'), 85, 'foe.def:-1 foe.spd:-1 expose:2', 'rain', { prop: 'drop', big: 'bubble' }, 'props:cog', LL('漏了一滴，铁板上就多一个洞。', 'One drop leaks, and the iron plate has one more hole.')],
    ['gear+chime', LL('八音盒', 'Music Box'), 80, 'sleep:50 regen:3', 'orbit', { box: 1 }, 'props:note', LL('拧三圈发条，房间里的人就都困了。', 'Three turns of the key, and everyone in the room is sleepy.')],
    ['gear+plain', LL('修修补补', 'Patch Job'), 70, 'heal:30 pp:25', 'rain', { prop: 'cog', big: 'cog' }, 'props:plus', LL('螺丝拧紧，拍拍灰，又能跑了。', 'Tighten the screws, brush off the dust, and it runs again.')],
    ['venom+gale', LL('瘴风', 'Miasma Wind'), 85, LL('poison:100 dot:瘴气,3', 'poison:100 dot:Miasma,3'), 'whirl', { debris: 'bubble' }, 'cloud', LL('风从沼泽那边吹来，带着点甜味。', 'The wind blows in from the marsh, with a hint of something sweet.')],
    ['chime+plain', LL('即兴合奏', 'Jam Session'), 80, 'luck:2', 'chord', { kind: 'eq', rainbow: 1 }, 'props:note', LL('没有谱子，下一个音谁也不知道。', 'There\'s no score. Nobody knows what the next note is, either.')],
  ];
  const keyOf = (a, b) => [a, b].sort((x, y) => ORDER.indexOf(x) - ORDER.indexOf(y)).join('+');
  const PAIRS = {}, LIST = [];
  for (const [k, name, pow, fx, fin, o, acc, line] of ROWS) { const [m, s] = k.split('+'), key = keyOf(m, s); PAIRS[key] = { key, main: m, sec: s, name, pow, fx, fin, o, acc, line }; LIST.push(PAIRS[key]); }
  const SAME_FIN = { moss: ['bloom', { n: 8 }], tide: ['wave', {}], flame: ['geyser', { rocks: 1 }], bolt: ['storm', {}], rock: ['quake', {}], gale: ['whirl', { debris: 'feather' }], star: ['orbit', {}], frost: ['spire', { kind: 'ice' }], brawl: ['slam', { kind: 'fist' }], shade: ['cross', { n: 3 }], gear: ['gears', {}], venom: ['maw', {}], chime: ['chord', { kind: 'staff' }], plain: ['ghosts', {}] };
  const PROP = { moss: 'leaf', tide: 'drop', flame: 'ember', bolt: 'zap', rock: 'rock', gale: 'feather', star: 'star', frost: 'snow', brawl: 'star5', shade: 'moon', gear: 'cog', venom: 'bubble', chime: 'note', plain: 'plus' };
  function pairOf(ea, eb) { // the pair two elements make; every combination gives something
    if (ea === eb) return { key: 'same+' + ea, same: 1, main: ea, sec: ea, name: LL('同心', 'One Heart'), pow: 95, fx: 'own:3', fin: SAME_FIN[ea][0], o: SAME_FIN[ea][1], acc: 'props:' + PROP[ea], line: LL(`两份${elName(ea)}系的光，合成了一份。`, `Two shares of ${elName(ea)} light, made into one.`) };
    return PAIRS[keyOf(ea, eb)] || { key: 'side+' + keyOf(ea, eb), side: 1, main: ea, sec: eb, name: LL('并肩', 'Side by Side'), pow: 85, fx: 'spark:25', fin: 'beam', o: {}, acc: 'props:' + PROP[eb], line: LL('没有说好的招式，那就一起往前冲。', 'No move agreed on? Then just charge ahead together.') };
  }
  const elsOf = (sp) => { const e = G.SPECIES[sp] && G.SPECIES[sp].el; return Array.isArray(e) ? e : e ? [e] : ['plain']; };
  // first elements decide; two creatures with the same first element look for a second one
  function pairFor(spA, spB) {
    const a = elsOf(spA), b = elsOf(spB);
    if (a[0] !== b[0]) return pairOf(a[0], b[0]);
    if (b[1] && b[1] !== a[0]) return pairOf(a[0], b[1]);
    if (a[1] && a[1] !== b[0]) return pairOf(a[1], b[0]);
    return pairOf(a[0], b[0]);
  }

  // ================================================================ effect words
  const SN = { atk: LL('攻击', 'Attack'), def: LL('防御', 'Defense'), spa: LL('特攻', 'Spirit'), spd: LL('特防', 'Ward'), spe: LL('速度', 'Speed'), acc: LL('命中', 'Accuracy') };
  const stName = (s) => ({ burn: LL('灼伤', 'Burn'), poison: LL('中毒', 'Poison'), para: LL('麻痹', 'Paralysis'), sleep: LL('睡眠', 'Sleep') }[s]);
  const status = (s) => ({ say: (n) => LL(`${+n >= 100 ? '' : n + '% 几率'}使对手${stName(s)}`, `${+n >= 100 ? 'inflicts' : n + '% chance to inflict'} ${stName(s).toLowerCase()} on the target`), run: (k, n) => { if (Math.random() * 100 < +n && k.x.canInflict(k.x.foe, s)) k.x.inflict(k.x.foe, s); } });
  const lasting = (id, name, say) => ({ say, run: (k, n) => k.mark(id, name, +n) });
  const FX = {
    burn: status('burn'), poison: status('poison'), para: status('para'), sleep: status('sleep'),
    heal: { say: (n) => LL(`自己恢复 ${n}% 体力`, `restores ${n}% of own HP`), run: (k, n) => k.x.heal(+n / 100) },
    team: { say: (n) => LL(`后排伙伴各恢复 ${n}% 体力`, `restores ${n}% HP to each partner in the back row`), run: (k, n) => { let c = 0; k.bench().forEach((m) => { const mx = k.b.maxHp(m), v = Math.min(mx - m.hp, Math.ceil(mx * n / 100)); if (v > 0) { m.hp += v; c++; } }); if (c) k.x.notice(LL(`后排的 ${c} 只伙伴也恢复了一些体力。`, `${c} partner${c === 1 ? '' : 's'} in the back row recovered some HP, too.`)); } },
    cure: { say: () => LL('解除自己的异常状态', 'cures own status condition'), run: (k) => k.x.cure() },
    teamcure: { say: () => LL('解除全队的异常状态', 'cures the whole team\'s status conditions'), run: (k) => { k.x.cure(); let c = 0; k.bench().forEach((m) => { if (m.status) { m.status = null; c++; } }); if (c) k.x.notice(LL('后排伙伴的异常状态也解除了。', 'Status conditions in the back row were cured, too.')); } },
    shield: { say: (n) => LL(`立起能挡 ${n}% 体力的护盾`, `raises a shield that blocks damage up to ${n}% of max HP`), run: (k, n) => { const v = Math.floor(k.x.maxHp() * n / 100); if (v > (k.x.self.shield || 0)) k.x.shield(v, k.name); } },
    unshield: { say: () => LL('先打碎对手的护盾', 'shatters the target\'s shield first') }, // done before the hit, see turn()
    wash: { say: () => LL('抹去对手提高过的能力', 'wipes out the target\'s stat gains'), run: (k) => { const T = k.x.foe; for (const s of Object.keys(T.st)) if (T.st[s] > 0 && T.mon.hp > 0) k.x.stage(T, s, -T.st[s]); } },
    flinch: { say: () => LL('抢先命中时使对手畏缩', 'makes the target flinch if it hits first'), fx: () => ({ k: 'flinch', ch: 100 }) },
    first: { say: () => LL('必定先手', 'always goes first') },
    sure: { say: () => LL('必定命中要害', 'always lands a critical hit') },
    drain: { say: (n) => LL(`吸取造成伤害的 ${n}%`, `drains ${n}% of the damage dealt`), fx: (n) => ({ k: 'drain', pct: +n }) },
    recoil: { say: (n) => LL(`自己受到伤害 ${n}% 的反震`, `takes ${n}% of the damage as recoil`), fx: (n) => ({ k: 'recoil', pct: +n }) },
    multi: { say: (n) => LL(`连续命中 ${n} 次`, `hits ${n} times in a row`), fx: (n) => ({ k: 'multi', min: +n, max: +n }) },
    punish: { say: (n) => LL(`对手有异常状态或降低过的能力时，威力 +${n}%`, `power +${n}% if the target has a status condition or lowered stats`) },
    pp: { say: (n) => LL(`自己的技能次数各补回 ${n}%`, `restores ${n}% of the uses of each own move`), run: (k, n) => { k.x.mon.moves.forEach((r) => { const M = G.MOVES[r.id]; if (M) r.pp = Math.min(M.pp, r.pp + Math.ceil(M.pp * n / 100)); }); k.x.notice(LL('技能的使用次数补回了一些。', 'Some move uses were restored.')); } },
    spark: { say: (n) => LL(`联携槽留下 ${n}`, `leaves ${n} in the Link Gauge`), run: (k, n) => { k.L.left = +n; } },
    regen: lasting('regen', LL('生息', 'Renewal'), (n) => LL(`我方 ${n} 回合内每回合恢复 1/16 体力，换人也有效`, `your side recovers 1/16 HP each turn for ${n} turns, even after switching`)),
    guard: lasting('guard', LL('屏障', 'Barrier'), (n) => LL(`我方 ${n} 回合内受到的伤害 ×0.75`, `your side takes ×0.75 damage for ${n} turns`)),
    ward: lasting('ward', LL('清音', 'Clear Tone'), (n) => LL(`我方 ${n} 回合内不会陷入异常状态，能力不会被降低`, `for ${n} turns, your side takes no status conditions and its stats can't be lowered`)),
    haste: lasting('haste', LL('疾行', 'Haste'), (n) => LL(`我方 ${n} 回合内抢先行动`, `your side moves first for ${n} turns`)),
    boost: lasting('boost', LL('高昂', 'High Spirits'), (n) => LL(`我方 ${n} 回合内招式威力 ×1.2`, `your side's moves have ×1.2 power for ${n} turns`)),
    focus: lasting('focus', LL('瞄准', 'Aimed'), (n) => LL(`我方 ${n} 回合内更容易命中，也更容易打中要害`, `for ${n} turns, your side hits more often and lands more critical hits`)),
    seal: lasting('seal', LL('压制', 'Suppressed'), (n) => LL(`对手 ${n} 回合内造成的伤害 ×0.8`, `the rival side deals ×0.8 damage for ${n} turns`)),
    slow: lasting('slow', LL('迟滞', 'Slowed'), (n) => LL(`对手 ${n} 回合内总是后出手`, `the rival side always moves last for ${n} turns`)),
    expose: lasting('expose', LL('破绽', 'Exposed'), (n) => LL(`对手 ${n} 回合内受到的伤害 ×1.2`, `the rival side takes ×1.2 damage for ${n} turns`)),
    own: { say: (n) => LL(`我方 ${n} 回合内本系招式威力 ×1.25`, `your side's moves of this type have ×1.25 power for ${n} turns`), run: (k, n) => k.mark('own', LL('同心', 'One Heart'), +n, { el: k.pair.main }) },
    dot: { say: (w, n) => LL(`${w}缠住对手 ${n} 回合，每回合损失体力（不会因此倒下）`, `shrouds the target in ${w} for ${n} turns, costing HP each turn (never the last HP)`), run: (k, w, n) => k.mark('dot', w, +n) },
    echo: { say: (p, n) => LL(`${n > 1 ? `之后 ${n} 个` : '下一个'}回合结束时，回响再造成 ${p}% 的伤害（不会因此倒下）`, `the reverb deals ${p}% of the damage again at the end of ${n > 1 ? `each of the next ${n} turns` : 'the next turn'} (never the last HP)`), run: (k, p, n) => k.mark('echo', LL('回响', 'Reverb'), +n + 1, { v: Math.max(1, Math.floor(k.total * p / 100)), fresh: 1 }) },
    wish: { say: (n) => LL(`下一回合结束时，场上的伙伴恢复 ${n}% 体力`, `at the end of next turn, the partner in battle recovers ${n}% HP`), run: (k, n) => k.mark('wish', LL('愿望', 'Wish'), 2, { v: +n / 100, fresh: 1 }) },
    relay: { say: (n) => LL(`下一只上场的伙伴恢复 ${n}% 体力，双攻各提高 1 级`, `the next partner to enter recovers ${n}% HP, with Attack and Spirit up 1 stage each`), run: (k, n) => k.mark('relay', LL('接力', 'Relay'), 9, { v: +n / 100 }) },
    luck: { say: (n) => LL(`从六种好处里随机得到 ${n} 种`, `grants ${n} of six benefits at random`), run: (k, n) => { const pool = ['heal:25', 'team:12', 'boost:3', 'guard:3', 'haste:2', 'expose:3']; for (let i = 0; i < n; i++) run1(k, pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); } },
  };
  const parse = (s) => s.split(' ').filter(Boolean).map((w) => { const [k, v] = w.split(':'); return [k, v == null ? [] : v.split(',')]; });
  const stageWord = (k) => /^(me|foe)\.(\w+)$/.exec(k);
  function run1(k, w) {
    const [[id, a]] = parse(w), st1 = stageWord(id);
    if (st1) { const T = st1[1] === 'me' ? k.x.self : k.x.foe; if (T.mon.hp <= 0) return; let s = st1[2]; if (s === 'best') { const v = G.statsOf(T.mon); s = v.atk >= v.spa ? 'atk' : 'spa'; } k.x.stage(T, s, +a[0]); return; }
    if (FX[id].run) FX[id].run(k, ...a);
  }
  function describe(pair) {
    return LL(parse(pair.fx).map(([id, a]) => { const q = stageWord(id); if (q) { const n = +a[0]; return `${q[1] === 'me' ? '自己' : '对手'}的${q[2] === 'best' ? '攻击或特攻' : SN[q[2]]}${n > 0 ? '提高' : '降低'} ${Math.abs(n)} 级`; } return FX[id].say(...a); }).join('；') + '。', ((s) => s[0].toUpperCase() + s.slice(1))(parse(pair.fx).map(([id, a]) => { const q = stageWord(id); if (q) { const n = +a[0]; return `${n > 0 ? 'raises' : 'lowers'} ${q[1] === 'me' ? 'own' : "the target's"} ${q[2] === 'best' ? 'Attack or Spirit' : SN[q[2]]} by ${Math.abs(n)} stage${Math.abs(n) === 1 ? '' : 's'}`; } return FX[id].say(...a); }).join('; ')) + '.');
  }

  // ================================================================ state
  const st = () => { const s = G.S.link && typeof G.S.link === 'object' ? G.S.link : (G.S.link = {}); s.seen = s.seen && typeof s.seen === 'object' ? s.seen : {}; s.g = G.clamp(+s.g || 0, 0, FULL); return s; };
  const peek = () => (G.S && G.S.link && G.S.link.seen ? G.S.link : { seen: {}, g: 0 });
  const opened = () => !!(G.S && G.S.flags && G.S.flags[OPEN_FLAG]);
  const known = (key) => !!peek().seen[key];
  const found = () => LIST.filter((p) => known(p.key)).length;
  const foundEls = () => { const s = new Set(); LIST.forEach((p) => { if (known(p.key)) { s.add(p.main); s.add(p.sec); } }); return s.size; };

  // the two moves the engine sees; filled in right before a link is used. Not enumerable: lists of moves stay as they are.
  for (const s of ['p', 'f']) Object.defineProperty(G.MOVES, 'link_' + s, { enumerable: false, configurable: true, value: { id: 'link_' + s, link: s, name: LL('联携', 'Link'), el: 'plain', cat: 'spec', pow: 90, acc: 0, pp: 1, pri: 0, desc: '', fx: [], k: 1 } });
  const casts = {}; // what the screen needs to play link_p / link_f

  // ================================================================ lasting marks, through G.battleExt
  const MARK_FX = {
    regen: () => ({ endTurn(x) { if (x.hpFrac() < 1) x.heal(1 / 16); } }),
    guard: () => ({ quiet: true, inDamage: (x, v) => v * 0.75 }),
    ward: () => ({ blockStatus: () => true, blockDrop: () => true }),
    haste: () => ({ tell: LL('抢先行动！', 'It moves first!'), priority: (x, v) => v + 1 }),
    slow: () => ({ quiet: true, priority: (x, v) => v - 1 }),
    boost: () => ({ quiet: true, outPower: (x, v) => v * 1.2 }),
    own: (m) => ({ quiet: true, outPower: (x, v, M) => (M.el === m.el ? v * 1.25 : v) }),
    focus: () => ({ quiet: true, critRate: (x, v) => Math.max(v, 0.3), accuracy: (x, v) => v * 1.3 }),
    seal: () => ({ quiet: true, outPower: (x, v) => v * 0.8 }),
    expose: () => ({ quiet: true, inDamage: (x, v) => v * 1.2 }),
    dot: (m) => ({ endTurn(x) { const n = Math.min(x.mon.hp - 1, Math.max(1, Math.floor(x.maxHp() / (x.b.kind === 'boss' ? 32 : 16)))); if (n > 0) x.hurt(x.self, n, LL(`${x.who(x.self)} 被${m.name}消磨着！`, `${x.who(x.self)} is being worn down by ${m.name}!`)); } }),
    echo: (m) => ({ endTurn(x) { if (m.fresh) { m.fresh = 0; return; } const n = Math.min(x.mon.hp - 1, m.v); if (n > 0) { x.notice(LL('刚才那一击的回响，又到了一次！', 'The last blow comes round again!')); x.hurt(x.self, n, ''); } } }),
    wish: (m) => ({ endTurn(x) { if (m.fresh) { m.fresh = 0; return; } if (x.hpFrac() < 1) { x.notice(LL('愿望到了。', 'The wish has arrived.')); x.heal(m.v); } } }),
    relay: (m) => ({ enter(x) { if (x.mon.uid === m.uid || m.left <= 0) return; m.left = 0; x.notice(LL(`${x.who(x.self)} 接过了这一棒！`, `${x.who(x.self)} took up the baton!`)); x.heal(m.v); x.stage(x.self, 'atk', 1); x.stage(x.self, 'spa', 1); } }),
  };
  const GOOD = { regen: 1, guard: 1, ward: 1, haste: 1, boost: 1, own: 1, focus: 1, wish: 1, relay: 1 };
  const AT_END = { regen: 1, dot: 1, echo: 1, wish: 1 }; // these act at the end of the very turn they appear in
  const weakened = (T) => !!(T.mon.status || Object.values(T.st).some((n) => n < 0));
  function castSource(side, b) {
    const K = b.link, now = K.now[side.key];
    return { kind: 'link', id: 'lk_cast', def: { name: now.pair.name }, fx: {
      quiet: true,
      critRate: (x, v) => (now.sure ? 1 : v),
      outPower: (x, v, M) => (M.link ? v * M.k * (now.punish && weakened(x.foe) ? 1 + now.punish / 100 : 1) : v),
      afterAttack(x, h) {
        if (!h.M.link) return;
        const k = { x, b, L: K[side.key], pair: now.pair, name: now.pair.name, total: h.total, bench: () => side.team.filter((m) => m !== side.mon && m.hp > 0),
          mark(id, name, left, o) {
            const to = GOOD[id] ? side.key : side.key === 'p' ? 'f' : 'p'; if (!GOOD[id] && x.foe.mon.hp <= 0) return;
            K.marks = K.marks.filter((m) => !(m.id === id && m.side === to));
            const m = Object.assign({ id, name, left, side: to, uid: side.mon.uid, born: b.turnNo }, o); m.fx = MARK_FX[id](m); K.marks.push(m);
            if (id !== 'echo' && id !== 'dot') x.notice(LL(`${GOOD[id] === (side.key === 'p' ? 1 : 0) ? '我方' : '对手'}进入「${name}」${left < 9 && !AT_END[id] ? `，持续 ${left} 回合` : ''}。`, `${GOOD[id] === (side.key === 'p' ? 1 : 0) ? 'Your side' : 'The rival side'} is affected by ${name}${left < 9 && !AT_END[id] ? ` for ${left} turn${left === 1 ? '' : 's'}` : ''}.`));
          } };
        for (const [id, a] of parse(now.pair.fx)) run1(k, id + (a.length ? ':' + a.join(',') : ''));
      },
    } };
  }
  (G.battleExt = G.battleExt || []).push((side, b) => {
    const K = b.link; if (!K) return null;
    const out = K.marks.filter((m) => m.side === side.key && m.left > 0).map((m) => ({ kind: 'link', id: 'lk_' + m.id, def: { name: m.name }, fx: m.fx }));
    if (K.now[side.key]) out.push(castSource(side, b));
    return out;
  });

  // ================================================================ the battle: gauge and the link turn
  const alive = (m) => !!m && m.hp > 0;
  // who can be called: standing on the bench, and not called before in this battle
  const partners = (b, key) => { const S = b[key], L = b.link[key]; return S.team.map((m, i) => ({ m, i })).filter((o) => o.m !== S.mon && alive(o.m) && !L.called.has(o.m.uid)); };
  const canLink = (b, key) => !!(b.link && !b.over && b.link[key].g >= FULL && alive(b[key].mon) && partners(b, key).length);
  function bestEl(pair, a, d) { // the better of the two elements against this target
    const E = G.Battle.elsOf(d), x = G.typeMult(pair.main, E), y = G.typeMult(pair.sec, E), mine = G.Battle.elsOf(a);
    return x === y ? (mine.includes(pair.sec) && !mine.includes(pair.main) ? pair.sec : pair.main) : x > y ? pair.main : pair.sec;
  }
  function aim(b, key, mate) { // fills in the move of this side for this turn
    const S = b[key], D = b[key === 'p' ? 'f' : 'p'], pair = pairFor(S.mon.sp, mate.sp), M = G.MOVES['link_' + key], s = G.statsOf(S.mon), fx = parse(pair.fx), word = (w) => fx.find((f) => f[0] === w);
    const el = bestEl(pair, S.mon, D.mon), stab = G.Battle.elsOf(S.mon).includes(el) ? 1 : 1.5; // both elements count as the caller's own
    M.name = pair.name; M.el = el; M.cat = s.atk > s.spa ? 'phys' : 'spec'; M.pow = pair.pow; M.pri = b.opts.linkFirst ? 9 : word('first') ? 2 : 0;
    M.k = stab * (0.85 + 0.21 * G.clamp(mate.lv / S.mon.lv, 0, 1.2)) * (key === 'f' ? 0.8 : 1); // a partner of the same level: ×1.06
    M.fx = fx.filter((f) => FX[f[0]] && FX[f[0]].fx).map((f) => FX[f[0]].fx(...f[1]));
    const mk = (m) => (key === 'p' && G.markOf ? G.markOf(m.uid) : null); // trace of a second parent (js/x_hatch.js)
    casts['link_' + key] = { ma: mk(S.mon), mb: mk(mate), side: key, pair, a: S.mon.sp, la: !!S.mon.lum, b: mate.sp, lb: !!mate.lum, na: G.monName(S.mon), nb: G.monName(mate), foe: D.mon.sp, seen: key === 'p' ? peek().seen[pair.key] || 0 : 1 };
    b.link.now[key] = { pair, sure: !!word('sure'), punish: word('punish') ? +word('punish')[1][0] : 0 };
    if (word('unshield') && D.shield > 0) b.link.now[key].broke = D.shield;
    return pair;
  }
  // points for one player action, read from what really happened (the event list)
  function earn(b, act, ev, before) {
    const L = b.link.p, got = [], add = (why, n) => got.push([why, n]);
    const use = ev.find((e) => e.t === 'use' && e.side === 'p');
    if (act.t === 'move' && use) {
      const M = G.MOVES[use.move], again = L.last === use.move;
      if (again) { L.rep++; add(LL('重复', 'Repeat'), Math.max(2, 7 - 2 * L.rep)); } else { L.rep = 0; add(LL('换招', 'New move'), 18); }
      if (M && M.el && !L.els.has(M.el)) { L.els.add(M.el); add(LL('新的系', 'New type'), 8); }
      if (M && M.cat === 'stat' && !again) add(LL('布局', 'Setup'), 6);
      if (!again && ev.some((e) => e.t === 'hit' && e.side === 'f' && e.mult > 1)) add(LL('克制', 'Strong'), 7);
      L.last = use.move;
    } else if (act.t === 'switch' && b.p.mon !== before.mon) {
      if (L.out.includes(b.p.mon.uid)) add(LL('换回', 'Return'), 5); else add(LL('轮换', 'Rotate'), 18);
      L.out = L.out.filter((u) => u !== b.p.mon.uid).concat(b.p.mon.uid).slice(-3); L.last = null; L.rep = 0;
    } else if (act.t === 'item') add(LL('照料', 'Care'), 6);
    if (ev.some((e) => e.t === 'faint' && e.side === 'p')) add(LL('不甘心', 'Resolve'), 14);
    return got;
  }
  function attach(b, opts) {
    const s = st(), foes = opts.foes || [];
    const K = (b.link = { marks: [], now: { p: null, f: null }, used: 0,
      p: { g: opts.linkDemo ? FULL : Math.min(KEEP, s.g), last: null, rep: 0, els: new Set(), out: [], called: new Set(), left: 0 },
      f: { on: false, g: 30, called: new Set(), arm: null, left: 0 } });
    K.f.on = !opts.noFoeLink && (!!opts.foeLink || (!!G.S.flags[FOE_FLAG] && (b.kind === 'trainer' || b.kind === 'tower') && foes.length >= 2 && foes.reduce((m, f) => Math.max(m, f.lv), 0) >= FOE_LV));
    if (opts.foeLink) K.f.g = 82;
    const start = b.start, turn = b.turn, choose = b.chooseSwitch;
    const gauge = (got) => ({ t: 'emit', name: 'linkGauge', data: { b, p: K.p.g, f: K.f.g, got: got || [], arm: K.f.arm ? K.f.arm.pair.name : '' } });
    b.start = () => { const ev = start(); K.p.out = b.p.mon ? [b.p.mon.uid] : []; ev.push(gauge()); return ev; };
    b.chooseSwitch = (i) => { const ev = choose(i); K.p.last = null; K.p.rep = 0; if (b.p.mon) K.p.out = K.p.out.concat(b.p.mon.uid).slice(-3); return ev; };
    b.turn = (act) => {
      if (!act || b.over || b.needSwitch) return turn(act);
      const F = b.f, before = { mon: b.p.mon, no: b.turnNo };
      let mate = null, slots = null, topUp = null, real = null;
      if (act.t === 'link') {
        const o = canLink(b, 'p') && partners(b, 'p').find((q) => q.m === act.mate || q.i === act.i);
        if (!o) return [{ t: 'msg', text: LL('现在还不能联携。', 'You can\'t link yet.') }];
        mate = o.m; aim(b, 'p', mate); slots = before.mon.moves;
        slots.lk = { id: 'link_p', pp: 1 }; // a named slot: the four move slots are never touched
        if (!b.hasUsableMoves()) { topUp = slots[0]; topUp.pp = 1; }
        act = { t: 'move', i: 'lk', link: true };
      }
      // an opponent that announced a link last turn carries it out now
      if (K.f.arm && !(F.mon === K.f.arm.mon && alive(K.f.arm.mate))) K.f.arm = null;
      const go = K.f.arm;
      if (go) { aim(b, 'f', go.mate); real = go.mon.moves; go.mon.moves = [{ id: 'link_f', pp: 1 }]; }
      const broke = K.now.p && K.now.p.broke ? F.shield : 0; if (broke) F.shield = 0;
      let ev;
      try { ev = turn(act); } finally { K.now.p = K.now.f = null; if (go) go.mon.moves = real; if (slots) delete slots.lk; if (topUp) topUp.pp = 0; }
      if (b.turnNo === before.no && !b.over) return ev; // refused: nothing happened
      let went = false; if (mate) { went = spend(b, 'p', mate, ev); if (broke && went) ev.splice(ev.findIndex((e) => e.t === 'use' && e.move === 'link_p') + 1, 0, { t: 'shield', side: 'f', left: 0, gain: 0, absorbed: broke }); else if (broke) F.shield = broke; }
      if (go) { spend(b, 'f', go.mate, ev); K.f.arm = null; }
      const got = mate ? [] : earn(b, act, ev, before);
      K.p.g = Math.min(FULL, K.p.g + got.reduce((n, q) => n + q[1], 0));
      const tail = [];
      if (b.turnNo > before.no) for (const m of K.marks) if (m.left > 0 && m.id !== 'relay' && (m.born < b.turnNo || AT_END[m.id])) { m.left--; if (m.left === 0 && m.id !== 'echo' && m.id !== 'wish' && !b.over) tail.push({ t: 'msg', text: LL(`${m.side === 'p' ? '我方' : '对手'}的「${m.name}」散去了。`, `${m.name} has worn off ${m.side === 'p' ? 'your' : 'the rival'} side.`) }); }
      K.marks = K.marks.filter((m) => m.left > 0);
      if (!b.over) foeGauge(b, ev, tail);
      const cut = ev.findIndex((e) => e.t === 'end' || e.t === 'needSwitch'); ev.splice(cut < 0 ? ev.length : cut, 0, ...tail, gauge(got));
      if (b.over) st().g = Math.round(Math.min(KEEP, K.p.g));
      return ev;
    };
    return b;
  }
  // after the turn: did the link really go off? A sleeping, numb or flinching caller keeps the gauge.
  function spend(b, key, mate, ev) {
    const id = 'link_' + key, i = ev.findIndex((e) => e.t === 'use' && e.move === id), L = b.link[key], c = casts[id], M = G.MOVES[id];
    if (i < 0) { if (key === 'f') L.g = 60; return false; }
    L.g = L.left; L.left = 0; L.called.add(mate.uid); L.last = null; if (key === 'p') b.link.used++;
    let j = i - 1; while (j >= 0 && !(ev[j].t === 'msg' && ev[j].text.includes(LL(`「${M.name}」`, `used ${M.name}!`)))) j--;
    if (j >= 0) ev[j].text = LL(`${key === 'p' ? '' : '对手的 '}${c.na} 与 ${c.nb} 联携——「${M.name}」！`, `${key === 'p' ? '' : 'Rival '}${c.na} and ${c.nb} link up: ${M.name}!`);
    if (key === 'p') {
      const S = st(), k = c.pair.key, first = !S.seen[k]; S.seen[k] = (S.seen[k] || 0) + 1;
      if (first && !c.pair.side && !(b.opts && b.opts.rift)) { // inside a rift nothing is paid or written into the book
        const coins = c.pair.same ? 60 : 150; G.S.coins += coins;
        const e = ev.findIndex((q, n) => n > i && (q.t === 'faint' || q.t === 'end' || q.t === 'use')); let at = e < 0 ? ev.length : e;
        if (e >= 0 && ev[e].t === 'use') while (at > i + 1 && ev[at - 1].t === 'msg') at--;
        ev.splice(at, 0, { t: 'msg', text: LL(`新的联携「${c.pair.name}」记进了联携谱！（${coins} 星币）`, `New link recorded in the Link Chart: ${c.pair.name}! (${coins} Star Coins)`) });
      }
    }
    return true;
  }
  function foeGauge(b, ev, tail) {
    const L = b.link.f; if (!L.on) return;
    if (L.arm && L.arm.mon !== b.f.mon) L.arm = null;
    const use = ev.find((e) => e.t === 'use' && e.side === 'f');
    if (use && use.move !== 'link_f') L.g = Math.min(FULL, L.g + 17 + (ev.some((e) => e.t === 'hit' && e.side === 'p' && e.mult > 1) ? 5 : 0));
    if (L.g < FULL || L.arm || L.called.size >= 2 || !alive(b.f.mon)) return;
    const list = partners(b, 'f').map((q) => ({ m: q.m, p: pairFor(b.f.mon.sp, q.m.sp) })).sort((x, y) => (x.p.side ? 1 : 0) - (y.p.side ? 1 : 0) || y.p.pow - x.p.pow), t = list[0]; if (!t) return;
    L.arm = { mon: b.f.mon, mate: t.m, pair: t.p };
    tail.push({ t: 'msg', text: LL(`小心！对手的 ${G.monName(b.f.mon)} 和后排的 ${G.monName(t.m)} 对上了眼神——下一回合，它们要联携「${t.p.name}」！`, `Look out! Rival ${G.monName(b.f.mon)} has caught the eye of ${G.monName(t.m)} in the back row. Next turn they'll link for ${t.p.name}!`) });
  }
  let live = null; // the battle made last
  const create = G.Battle.create;
  G.Battle.create = function (opts) {
    const b = create.apply(this, arguments);
    if (!opts || opts.noLink || !(opened() || opts.linkDemo)) return b;
    try { attach(b, opts); live = b; } catch (e) { console.error(e); }
    return b;
  };

  // ================================================================ log
  const Q = (id, req, title, desc, goal, value, reward) => { if (G.quests && G.quests.add) G.quests.add({ id: 'lk_' + id, tag: LL('联携', 'Link'), req: [req], title, desc, goal, value, reward }); };
  Q('q1', 'm_boss_marea', LL('两个名字一起喊', 'Call Both Names'), LL('战斗时换着花样出招，联携槽会涨得更快。槽满之后点「联携」，叫一位后排伙伴一起出手。舰桥的双环台上有联携谱。', 'Vary your moves in battle and the Link Gauge fills faster. When it\'s full, press "Link" and call a partner from the back row to strike with you. The Twin-Ring Stand on the bridge holds the Link Chart.'), 1, () => Math.min(1, Object.keys(peek().seen).length), { coins: 300, items: { potion2: 2 } });
  Q('q2', 'lk_q1', LL('换个搭档', 'A Different Partner'), LL('两只星灵的属性决定联携的招式。试出 5 种不同的联携。', 'The elements of the two Lumens decide the link move. Discover 5 different links.'), 5, () => Math.min(5, found()), { coins: 800, items: { battery: 1 } });
  Q('q3', 'lk_q2', LL('人人有份', 'Everyone Gets a Turn'), LL('让 14 种属性的星灵都参加过一次联携。', 'Have Lumens of all 14 elements take part in a link.'), 14, foundEls, { coins: 2000, items: { capsule3: 2 } });
  Q('q4', 'lk_q2', LL('半本联携谱', 'Half a Link Chart'), LL('试出 34 种联携。还没试过的，联携谱上写着一句提示。', 'Discover 34 links. For the ones you haven\'t tried, the chart gives a line of hint.'), 34, () => Math.min(34, found()), { coins: 4000, items: { remint: 2, notes: 3 } });
  Q('q5', 'lk_q4', LL('谁和谁都合得来', 'Good with Everyone'), LL(`把联携谱上的 ${LIST.length} 种联携全部试出来。`, `Discover all ${LIST.length} links on the Link Chart.`), LIST.length, found, { coins: 12000, items: { capsule3: 6, notes: 6 } });

  G.link = { LIST, PAIRS, FX, ORDER, FULL, KEEP, pairOf, pairFor, describe, partners, canLink, state: peek, known, found, opened };
  if (!DOM || !G.MoveFx) return;

  // ================================================================ pictures
  const { kit, ARCH, PAL } = G.MoveFx;
  const { TAU, cl, seg, mix, eo, ei, es, H, bell, rgba, glow, puff, ell, ribbon, poly, spiky, prop, sparks, zigzag, arcLine } = kit;
  const { sin, cos, min, max, abs, PI } = Math, W = '#ffffff', INK = '#141a33';
  const pal = (e) => { const p = PAL[e] || PAL.plain; return { c: p[0], c2: p[1], c3: p[2] }; };
  const FONT = '"ZCOOL KuaiLe","Noto Sans SC",sans-serif';
  const veil = (c, col, a) => { if (a > 0.01) { c.fillStyle = rgba(col, a); c.fillRect(-40, -40, G.W + 80, G.H + 80); } };
  const curve = (n, f) => { const P = []; for (let i = 0; i <= n; i++) P.push(f(i / n)); return P; };
  function ink(c, path, w, p, a) { c.lineCap = c.lineJoin = 'round'; for (const [m, col] of [[1.8, p.c2], [1, p.c], [0.36, p.c3]]) { c.strokeStyle = rgba(col, a == null ? 1 : a); c.lineWidth = w * m; path(); c.stroke(); } }
  function cog(c, x, y, R, rot, p, n) {
    n = n || 12; c.save(); c.translate(x, y); c.rotate(rot); c.lineJoin = 'round';
    c.beginPath(); for (let i = 0; i < n; i++) { const a = i * TAU / n, w = TAU / n; for (const [k, r] of [[-0.27, 0.84], [-0.17, 1], [0.17, 1], [0.27, 0.84]]) { const q = a + k * w; c.lineTo(cos(q) * R * r, sin(q) * R * r); } } c.closePath();
    c.fillStyle = p.c; c.fill(); c.strokeStyle = p.c2; c.lineWidth = max(1.6, R * 0.05); c.stroke();
    if (R > 24) for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * TAU / 6); c.beginPath(); c.moveTo(R * 0.36, -R * 0.11); c.lineTo(R * 0.68, -R * 0.2); c.arc(0, 0, R * 0.71, -0.28, 0.28); c.lineTo(R * 0.36, R * 0.11); c.closePath(); c.fillStyle = p.c2; c.fill(); c.restore(); }
    ell(c, 0, 0, R * 0.3, R * 0.3); c.fillStyle = p.c3; c.fill(); c.stroke(); ell(c, 0, 0, R * 0.12, R * 0.12); c.fillStyle = p.c2; c.fill(); c.restore();
  }
  function lamp(c, x, y, r, sw, p, bellShape) {
    c.save(); c.translate(x, y); c.rotate(sw); glow(c, 0, 0, r * 2.6, p.c, 0.6); c.lineJoin = 'round'; c.strokeStyle = p.c2; c.lineWidth = max(1.6, r * 0.1);
    if (bellShape) {
      c.beginPath(); c.moveTo(-r * 0.9, r * 0.7); c.quadraticCurveTo(-r * 0.6, r * 0.3, -r * 0.55, -r * 0.3); c.arc(0, -r * 0.3, r * 0.55, PI, 0); c.quadraticCurveTo(r * 0.6, r * 0.3, r * 0.9, r * 0.7); c.closePath(); c.fillStyle = p.c; c.fill(); c.stroke();
      c.fillStyle = p.c3; c.fillRect(-r * 0.62, r * 0.34, r * 1.24, r * 0.14); ell(c, 0, r * 0.9, r * 0.2, r * 0.2); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, r * 1.1); c.lineTo(sin(sw * 8) * 4, r * 1.9); c.stroke(); poly(c, [[-r * 0.3, r * 1.9], [r * 0.3, r * 1.9], [r * 0.24, r * 2.8], [-r * 0.24, r * 2.8]], p.c3, p.c2, 1.4);
    } else {
      ell(c, 0, 0, r * 0.95, r * 0.82); c.fillStyle = p.c; c.fill(); c.stroke(); for (const k of [0.32, 0.68]) { ell(c, 0, 0, r * k, r * 0.82); c.strokeStyle = rgba(p.c2, 0.55); c.stroke(); }
      c.fillStyle = p.c3; ell(c, 0, 0, r * 0.36, r * 0.5); c.fill(); c.fillStyle = p.c2; c.fillRect(-r * 0.42, -r * 0.98, r * 0.84, r * 0.2); c.fillRect(-r * 0.42, r * 0.78, r * 0.84, r * 0.2); c.strokeStyle = p.c2; c.beginPath(); c.moveTo(0, r); c.lineTo(0, r * 1.6); c.stroke();
    }
    c.restore();
  }
  const PR = (c, kind, x, y, r, rot, p, a) => { if (kind === 'cog') { c.save(); if (a != null) c.globalAlpha *= cl(a); cog(c, x, y, r, rot, p, 8); c.restore(); } else prop(c, kind, x, y, r, rot, p, a); };
  const env = (S, k) => ({ A: { x: S.ax, y: S.ay }, B: { x: S.x, y: S.y }, gA: S.ag, gB: S.g, sA: 150, sB: 140, M: { x: S.mx, y: S.my }, dir: S.dir, S: k || 1.4 });
  const ease3 = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const mon = (c, sp, x, y, size, o) => { try { G.drawCreature(c, sp, x, y, size, Object.assign({ noShadow: true }, o)); } catch (e) { /* no art */ } };
  // a creature fitted into a box by its own outline, centred on (x, y); flip turns it to the right
  function fit(c, sp, x, y, size, flip, o) {
    c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); c.translate(-size / 2, -size / 2);
    if (!(G.ui.drawMonFit && G.ui.drawMonFit(c, sp, size, o))) mon(c, sp, size / 2, size * 0.9, size * 0.6, o);
    c.restore();
  }
  const dust = (c, x, y, k, r, col, n) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1)) * PI, u = eo(k); puff(c, x + cos(a) * r * u, y - sin(a) * r * 0.22 * u, r * (0.12 + 0.14 * H(i, 3)) * (1 - k * 0.5) + 6, col, 0.6 * (1 - k)); } };
  const cracks = (c, x, y, k, R, p, a) => { if (k <= 0 || a <= 0) return; for (let i = 0; i < 9; i++) { const an = i * TAU / 9 + H(i, 2), P = []; for (let j = 0; j <= 5; j++) { const r = R * (j / 5) * k * (0.6 + 0.5 * H(i, 4)), q = an + (H(i * 7 + j, 5) - 0.5) * 0.5; P.push([x + cos(q) * r, y + sin(q) * r * 0.34]); } ribbon(c, P, 7, rgba(p.c2, a), (s) => 1 - s * 0.85); ribbon(c, P, 3, rgba(p.c3, a), (s) => 1 - s * 0.85); } };
  const HIT = 0.62, LAST = 1.75;
  // flat or round shock rings after the hit
  const shock = (c, S, t, o) => { const z = seg(t, HIT, HIT + (o.d || 0.65)); if (z <= 0 || z >= 1) return; const n = o.n || 3; for (let i = 0; i < n; i++) { const v = seg(z, i * (o.gap || 0.1), 1), r = eo(v) * (o.r || 420); if (v > 0) ink(c, () => ell(c, S.x, o.flat ? S.g + 8 : S.y, r, r * (o.flat ? 0.3 : 0.85)), (o.w || 14) * (1 - v), i % 2 ? S.q : S.p, 1 - v); } };

  // closing effects: (c, t, S, front). t = 0 at launch, the hit is at HIT. front = false: behind the creatures. p main, q second palette.
  const FIN = {
    bloom(c, t, S, front) {
      const { p, q, o } = S, n = o.n || 8, open = eo(seg(t, 0.02, 0.42)), close = ei(seg(t, 0.42, HIT)), blow = eo(seg(t, HIT, HIT + 0.45)), f = 1 - seg(t, HIT + 0.45, HIT + 0.95), R = 250;
      if (f <= 0) return; const pet = o.hot || o.star ? [p.c, p.c2, p.c3] : ['#ff9fce', '#a8407a', '#ffe0f0'];
      if (!front) { glow(c, S.x, S.g, R * 1.5 * open, p.c, 0.7 * f); for (let i = 0; i < 7; i++) { const a = PI + (i + 0.5) * PI / 7, L = R * 1.05 * open; ribbon(c, curve(8, (s) => [S.x + cos(a) * L * s, S.g + 10 + sin(a) * L * 0.12 * s + 34 * s * s]), 12, rgba('#2f7a45', f)); } }
      for (let l = 2; l >= 0; l--) for (let i = 0; i < n; i++) {
        const a = i / n * TAU + l * 0.36 + t * 0.3, back = sin(a) <= 0; if (back === front) continue;
        const r = R * (1 - l * 0.23) * open * (1 + blow * 0.5), li = close * (1 - blow) * 0.95 + 0.12 * l, w = r * 0.3;
        const tx = S.x + cos(a) * r * (1 - 0.62 * li), ty = S.g + sin(a) * r * 0.42 - li * r * 0.95, mx = S.x + cos(a) * r * (0.62 - 0.05 * li), my = S.g + sin(a) * r * 0.3 - li * r * 0.4, sx = -sin(a) * w, sy = cos(a) * w * 0.42 - (1 - abs(sin(a))) * w * 0.25;
        c.globalAlpha = f; c.beginPath(); c.moveTo(S.x, S.g); c.bezierCurveTo(mx + sx * 0.7, my + sy * 0.7, mx + sx * 1.6, my + sy * 1.6 - 8, tx, ty); c.bezierCurveTo(mx - sx * 1.6, my - sy * 1.6 - 8, mx - sx * 0.7, my - sy * 0.7, S.x, S.g);
        c.fillStyle = l === 2 ? pet[2] : l === 1 && o.hot ? q.c : pet[0]; c.fill(); c.strokeStyle = pet[1]; c.lineWidth = 3.4; c.lineJoin = 'round'; c.stroke();
        ribbon(c, [[mix(S.x, tx, 0.25), mix(S.g, ty, 0.25)], [mx, my - 3], [mix(S.x, tx, 0.86), mix(S.g, ty, 0.86)]], w * 0.16, l === 2 ? pet[0] : pet[2]); c.globalAlpha = 1;
      }
      if (front && blow > 0) for (let i = 0; i < 34; i++) { const a = TAU * H(i, 1), r = (110 + 330 * H(i, 2)) * blow; PR(c, o.star ? 'star' : 'petal', S.x + cos(a) * r, S.y + sin(a) * r * 0.75 + 90 * seg(t, HIT, HIT + 0.9) ** 2, 10 + 9 * H(i, 3), a + t * 5, { c: pet[0], c2: pet[1], c3: pet[2], c4: pet[0], c5: pet[1] }, f); }
    },
    spire(c, t, S, front) {
      const { p, q, o } = S, f = 1 - seg(t, HIT + 0.5, HIT + 1), m = p; if (f <= 0) return;
      const ice = o.second ? pal(S.sec) : p;
      const cr = (x, y, h, w, lean, a) => { c.save(); c.translate(x, y); c.transform(1, 0, lean, 1, 0, 0); c.globalAlpha = a; poly(c, [[-w, 6], [-w * 0.86, -h * 0.72], [-w * 0.1, -h], [w * 0.8, -h * 0.66], [w, 6]], ice.c, ice.c2, 3.4); poly(c, [[-w, 6], [-w * 0.86, -h * 0.72], [-w * 0.1, -h], [-w * 0.28, 6]], ice.c3); poly(c, [[w * 0.42, 6], [w * 0.36, -h * 0.72], [w * 0.8, -h * 0.66], [w, 6]], rgba(ice.c2, 0.6)); if (o.second) arcLine(c, zigzag(0, 0, 0, -h * 0.9, w * 0.5, Math.floor(t * 22) + Math.round(x), 7), 2.6, p, 1); c.restore(); c.globalAlpha = 1; };
      if (o.kind === 'organ') {
        if (front) { shock(c, S, t, { n: 5, r: 400 }); return; }
        for (let i = 0; i < 15; i++) { const u = eo(seg(t, i * 0.028, i * 0.028 + 0.17)), x = S.x + (i - 7) * 46 * S.dir, beat = sin(t * 30 + i) * 10 * seg(t, HIT, HIT + 0.05), h = (150 + 22 * i + beat) * u, y = S.g - 6 - abs(i - 7) * 3; if (u <= 0) continue; c.globalAlpha = f; poly(c, [[x - 19, y], [x - 19, y - h], [x, y - h - 20], [x + 19, y - h], [x + 19, y]], p.c, p.c2, 3.2); poly(c, [[x - 19, y], [x - 19, y - h], [x - 6, y - h - 14], [x - 6, y]], p.c3); poly(c, [[x - 11, y - 34], [x, y - 58], [x + 11, y - 34]], p.c2); if (t > HIT - 0.12) glow(c, x, y - h - 20, 46, q.c, 0.8 * f); c.globalAlpha = 1; }
        return;
      }
      const n = 15; for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.2, back = sin(a) <= 0.05; if (back === front) continue; const u = eo(seg(t, i * 0.026, i * 0.026 + 0.15)); if (u <= 0) continue; const k = 1 + 0.12 * ei(seg(t, HIT - 0.1, HIT)); cr(S.x + cos(a) * 190, S.g + sin(a) * 60 + 4, (110 + 170 * H(i, 2) + (back ? 90 : -30)) * u * k, 22 + 18 * H(i, 4), -cos(a) * 0.28, f); }
      if (front) { const u = eo(seg(t, HIT - 0.06, HIT + 0.05)); if (u > 0) { cr(S.x - 44, S.g + 30, 300 * u, 38, 0.14, f); cr(S.x + 52, S.g + 34, 250 * u, 34, -0.2, f); cr(S.x, S.g + 44, min(430, S.g + 20) * u, 50, 0, f); } if (t > HIT) sparks(c, S.x, S.y, t - HIT, 0.6, 30, 330, m, 3); }
    },
    cage(c, t, S, front) {
      const { p, q, o } = S, f = 1 - seg(t, HIT + 0.55, HIT + 0.95); if (f <= 0) return; const n = 14, sq = ei(seg(t, 0.44, HIT)), rx = mix(180, 74, sq), ry = mix(56, 24, sq), top = S.g - mix(300, 235, sq), ice = o.kind === 'ice';
      if (!front) glow(c, S.x, S.g, 280, p.c, 0.6 * f * seg(t, 0, 0.3));
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + sq * 0.9 + 0.1, back = sin(a) <= 0; if (back === front) continue; const u = eo(seg(t, i * 0.02, i * 0.02 + 0.2)); if (u <= 0) continue;
        const x = S.x + cos(a) * rx, y = S.g + sin(a) * ry + 8, x1 = S.x + cos(a + sq * 1.4) * rx * 0.55; c.globalAlpha = f;
        if (ice) { const h = (y - top) * u; poly(c, [[x - 17, y + 5], [mix(x, x1, 0.6) - 11, y - h * 0.7], [x1, y - h], [mix(x, x1, 0.6) + 11, y - h * 0.62], [x + 17, y + 5]], p.c, p.c2, 3.2); poly(c, [[x - 14, y], [mix(x, x1, 0.6) - 9, y - h * 0.7], [x1, y - h + 6], [x - 3, y]], p.c3); } else {
          const P = curve(22, (s) => { const z = s * u; return [mix(x, x1, z * z) + sin(z * 9 + i + t * 2) * 15 * (1 - z * 0.5), y - (y - top) * z]; }); ribbon(c, P, 17, p.c2, (s) => 1.05 - s * 0.85); ribbon(c, P, 12, p.c, (s) => 1 - s * 0.85); ribbon(c, P.map((v) => [v[0] - 3, v[1]]), 3.6, p.c3, (s) => 1 - s * 0.9);
          for (let j = 4; j < 22; j += 4) prop(c, 'leaf', P[j][0], P[j][1], 15, (j % 8 ? 0.4 : PI - 0.4) + sin(t * 4 + j) * 0.2, p);
        }
        c.globalAlpha = 1;
      }
      if (front && t > 0.4) { const z = seg(t, HIT, HIT + 0.4); for (const v of [0.3, 0.62]) ink(c, () => ell(c, S.x, mix(S.g, top, v), rx * (1.12 - v * 0.3) * (1 + z * 0.6), ry * 1.1 * (1 + z * 0.6), 0, 0, PI), 9, ice ? p : q, f * seg(t, 0.4, 0.5)); }
      if (front) { sparks(c, S.x, S.y, t - HIT, 0.55, 26, 300, ice ? p : q, 5); shock(c, S, t, { flat: 1 }); }
    },
    geyser(c, t, S, front) {
      const { p, q, o } = S; if (!front) { cracks(c, S.x, S.g + 6, eo(seg(t, 0.1, 0.5)), 260, p, 1 - seg(t, 1.1, 1.5)); return; }
      const col = o.mist ? q : p, geys = (x, g, z, d, h, w, m) => { if (z <= 0 || z >= d) return; const e = env(S, 1); e.B = { x, y: S.y }; e.gB = g; c.save(); ARCH.pillar(c, z, d, e, Object.assign({ h, w }, m)); c.restore(); };
      for (let i = 0; i < 5; i++) { const s = 0.25 + i * 0.15; geys(mix(S.ax, S.x, s), mix(S.ag, S.g, s) + 6, t - i * 0.075, 0.5, 150 + i * 26, 24 + i * 3, i % 2 ? p : col); }
      const z = t - 0.5; if (z <= 0 || z >= 1.1) return; geys(S.x - 118, S.g + 14, z, 1.1, 240, 40, col); geys(S.x + 122, S.g + 14, z, 1.1, 220, 38, col); geys(S.x, S.g + 20, z, 1.1, 330, 92, p);
      if (o.rocks) for (let i = 0; i < 18; i++) { const k = z / 1.1, vx = (H(i, 1) - 0.5) * 900; prop(c, 'rock', S.x + vx * k, S.g - 220 - 520 * k * (0.6 + 0.6 * H(i, 2)) + 1150 * k * k, 12 + 20 * H(i, 3), t * 8 + i, pal('rock'), min(seg(k, 0, 0.1), 1 - seg(k, 0.8, 1))); }
      if (o.mist) for (let i = 0; i < 26; i++) puff(c, S.x + (H(i, 1) - 0.5) * 760 * eo(z / 1.1), S.g - 60 - 330 * H(i, 2) * eo(z / 1.1), 60 + 50 * H(i, 4), W, 0.55 * bell(z / 1.1, 0.2, 0.4));
      shock(c, S, t, { flat: 1, r: 460 });
    },
    wave(c, t, S, front) {
      const { q, o } = S, p = o.second ? q : o.dark ? { c: '#5a2f7a', c2: '#23123a', c3: '#b4dc3c' } : S.p, k = es(seg(t, 0, HIT)), fall = ei(seg(t, HIT - 0.02, HIT + 0.42)), x = mix(S.dir > 0 ? -330 : G.W + 330, S.x + 34 * S.dir, k) + S.dir * fall * 300, hh = (520 * (0.55 + 0.45 * k)) * (1 - fall * 0.86);
      if (!front) { veil(c, p.c2, 0.35 * bell(t / 1.4, 0.2, 0.4)); return; }
      if (fall < 1) {
        const base = G.H + 24; c.save(); c.translate(x, base); c.scale(S.dir, hh / 430); c.globalAlpha = 1 - ei(fall);
        const body = (d, fill, line) => { c.beginPath(); c.moveTo(46 - d * 1.6, 0); c.bezierCurveTo(-70 - d, -90, -96 - d, -270, 62 - d * 1.2, -350 + d * 1.5); c.bezierCurveTo(26 - d, -440 + d * 1.6, -150, -470 + d * 2.2, -300, -350 + d * 2.4); c.bezierCurveTo(-430, -250 + d * 2, -600, -190 + d * 2, -1150, -130 + d * 1.6); c.lineTo(-1150, 40); c.lineTo(46 - d * 1.6, 40); c.closePath(); c.fillStyle = fill; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke(); } };
        body(0, p.c, p.c2); body(26, p.c2); body(50, p.c);
        for (let i = 0; i < 5; i++) ribbon(c, curve(16, (s) => [mix(-70 - i * 74, -900 - i * 30, s), mix(-290 + i * 38, -90 + i * 16, Math.pow(s, 0.7)) + sin(s * 12 - t * 16 + i) * 7]), 7 - i * 0.7, rgba(p.c3, 0.85));
        c.strokeStyle = rgba(p.c3, 0.9); c.lineWidth = 8; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(8 - i * 26, -30); c.bezierCurveTo(-88 - i * 24, -110, -104 - i * 20, -250, 24 - i * 22, -326 + i * 14); c.stroke(); c.lineWidth = 4; }
        const lip = [[62, -350], [80, -318], [60, -392], [24, -420], [-30, -442], [-90, -450], [-150, -440], [-210, -412], [-262, -376]], rad = (i) => (25 + 13 * H(i, 2)) * (1 + 0.12 * sin(t * 22 + i * 2));
        lip.forEach(([lx, ly], i) => { c.fillStyle = p.c2; ell(c, lx, ly, rad(i) + 4, rad(i) + 4); c.fill(); }); lip.forEach(([lx, ly], i) => { c.fillStyle = i % 3 && !o.dark ? W : p.c3; ell(c, lx, ly, rad(i), rad(i)); c.fill(); });
        c.restore();
        for (let i = 0; i < 16; i++) { const s = (t * 2.2 + H(i, 1)) % 1; prop(c, 'drop', x + S.dir * (40 + 120 * s) - 60 * H(i, 4), base - hh * (0.86 + 0.16 * H(i, 2)) + 130 * s * s, 6 + 6 * H(i, 3), S.dir > 0 ? 1 : 2.1, p, (1 - s) * (1 - fall)); }
      }
      const z = seg(t, HIT, HIT + 0.85); if (z > 0 && z < 1) { for (let i = 0; i < 40; i++) { const a = -PI * (0.04 + 0.92 * H(i, 7)), v = 260 + 380 * H(i, 8); prop(c, 'drop', S.x + cos(a) * v * z, S.g + sin(a) * v * 1.2 * z + 520 * z * z, 8 + 12 * H(i, 9), Math.atan2(sin(a) * 1.2 + 2 * z, cos(a)), p, 1 - z); } for (let i = 0; i < 12; i++) puff(c, S.x + (i - 5.5) * 62 * eo(z), S.g + 10 - 70 * sin(PI * z) * H(i, 2), 46 * (1 - z * 0.4), i % 2 ? W : p.c3, 0.75 * (1 - z)); }
    },
    comet(c, t, S, front) {
      const { p, q, o } = S, k = ei(seg(t, 0.04, HIT)), sun = o.kind === 'sun', x = mix(S.x - S.dir * 660, S.x, k), y = mix(-330, S.y + 10, k), r = mix(60, sun ? 128 : 78, k), an = Math.atan2(S.y + 340, S.dir * 660);
      if (!front) { veil(c, p.c2, 0.5 * bell(t / 1.5, 0.25, 0.4)); return; }
      if (t < HIT) {
        const P = curve(16, (s) => { const L = (1 - s) * 760; return [x - cos(an) * L + sin(t * 30 + s * 9) * 10 * (1 - s), y - sin(an) * L]; });
        ribbon(c, P, r * 1.5, rgba(p.c2, 0.9), (s) => s); ribbon(c, P, r * 1.15, p.c, (s) => s * s); ribbon(c, P, r * 0.75, p.c3, (s) => s * s * s); if (!sun) ribbon(c, P.map((v, i) => [v[0] + sin(i * 0.8 - t * 22) * 34, v[1] + cos(i * 0.8 - t * 22) * 22]), 16, q.c, (s) => 0.3 + s * 0.7);
        glow(c, x, y, r * 2.8, p.c, 0.9);
        if (sun) { spiky(c, x, y, 14, r * 0.95, r * 1.42, t * 3, p.c, p.c2, 5); spiky(c, x, y, 14, r * 0.85, r * 1.18, -t * 4, '#ffd24a', null); ell(c, x, y, r, r); c.fillStyle = p.c; c.fill(); c.strokeStyle = p.c2; c.lineWidth = 6; c.stroke(); ell(c, x + r * 0.12 * S.dir, y + r * 0.1, r * 0.78, r * 0.78); c.fillStyle = p.c3; c.fill(); ell(c, x + r * 0.2 * S.dir, y + r * 0.18, r * 0.48, r * 0.48); c.fillStyle = W; c.fill(); }
        else { spiky(c, x, y, 5, r * 0.62, r * 1.3, t * 7, p.c3, p.c2, 6); spiky(c, x, y, 5, r * 0.36, r * 0.8, t * 7, W); }
        for (let i = 0; i < 18; i++) { const s = (H(i, 1) + t * 1.5) % 1; PR(c, PROP[S.sec], x - cos(an) * (80 + 520 * s) + (H(i, 2) - 0.5) * 150, y - sin(an) * (80 + 520 * s) + (H(i, 3) - 0.5) * 120, 8 + 9 * H(i, 4), t * 9 + i, q, 1 - s); }
      } else { c.save(); ARCH.burst(c, t - HIT, 1, env(S, 1.35), Object.assign({ r: sun ? 210 : 165, style: sun ? 'fire' : 'nova', shape: PROP[S.main], flash: 0 }, p)); c.restore(); cracks(c, S.x, S.g + 6, eo(seg(t, HIT, HIT + 0.2)), 330, p, 1 - seg(t, HIT + 0.6, HIT + 1)); shock(c, S, t, { flat: 1, r: 520, gap: 0.13 }); }
    },
    beam(c, t, S, front) {
      if (!front) return; const { p, q } = S, u = eo(seg(t, 0.36, 0.56)), v = seg(t, HIT + 0.42, HIT + 0.72), w = 74 * (1 - v) * (0.9 + 0.1 * sin(t * 60)), ox = S.mx, oy = S.my, ch = seg(t, 0, 0.36);
      if (t < 0.5) { glow(c, ox, oy, 160 * ch, p.c, 0.9); spiky(c, ox, oy, 10, 26 * ch, 78 * ch, t * 9, q.c, p.c2, 4); ell(c, ox, oy, 34 * ch, 34 * ch); c.fillStyle = W; c.fill(); }
      if (u > 0 && w > 1) {
        const x1 = mix(ox, S.x + S.dir * 40, u), y1 = mix(oy, S.y, u), dx = x1 - ox, dy = y1 - oy, L = Math.hypot(dx, dy) || 1; c.save(); c.translate(ox, oy); c.rotate(Math.atan2(dy, dx)); c.lineCap = 'round';
        const ln = (ww, col) => { c.strokeStyle = col; c.lineWidth = ww; c.beginPath(); c.moveTo(0, 0); c.lineTo(L, 0); c.stroke(); };
        ln(w * 2.1, rgba(p.c2, 0.45)); ln(w * 1.6, p.c2); ln(w * 1.35, p.c); ln(w * 0.85, p.c3); ln(w * 0.4, W);
        for (const [m, ph] of [[p, 0], [q, PI]]) { const P = curve(40, (s) => [L * s, sin(s * 11 - t * 34 + ph) * w * 1.15 * min(1, s * 6)]); ribbon(c, P, w * 0.24, m.c2, () => 1); ribbon(c, P, w * 0.16, m.c, () => 1); ribbon(c, P, w * 0.06, m.c3, () => 1); }
        for (let i = 0; i < 4; i++) { const s = (t * 2.6 + i / 4) % 1; c.strokeStyle = rgba(i % 2 ? q.c3 : p.c3, 1 - s * 0.6); c.lineWidth = 6; ell(c, L * s, 0, 15, w * (0.9 + s * 0.6)); c.stroke(); } c.restore();
        if (t > HIT - 0.06) { spiky(c, S.x, S.y, 13, w * 0.8, w * (1.7 + 0.4 * sin(t * 50)), t * 7, p.c, p.c2, 5); spiky(c, S.x, S.y, 11, w * 0.5, w * 1.2, -t * 9, q.c, null); ell(c, S.x, S.y, w * 0.6, w * 0.6); c.fillStyle = W; c.fill(); for (let i = 0; i < 2; i++) { const r = (t * 5 + i * 0.5) % 1; ink(c, () => ell(c, S.x, S.y, 90 + r * 230, 90 + r * 170), 12 * (1 - r), i ? q : p, (1 - r) * (1 - v)); } }
      }
      sparks(c, S.x, S.y, t - HIT, 0.8, 34, 380, q, 8);
    },
    storm(c, t, S, front) {
      const { p, o } = S, f = bell(t / 1.6, 0.12, 0.3), n = o.n || 7;
      if (!front) { veil(c, '#0b1030', 0.55 * f); for (let i = 0; i < 40; i++) { const k = eo(seg(t, 0, 0.3)), sd = i % 2 ? 1 : -1; puff(c, mix(sd > 0 ? G.W + 160 : -160, (i / 40) * 1060 - 40, k), 20 + 66 * H(i, 2) + sin(t * 3 + i) * 5, 80 + 50 * H(i, 3), i % 3 ? '#2a3260' : '#5a66a8', 0.95 * f); } return; }
      const e = env(S, 1.3); for (let i = 0; i < n; i++) { const z = t - 0.12 - i * (0.42 / n); if (z > 0 && z < 0.26) { c.save(); ARCH.bolt(c, z, 0.26, Object.assign({}, e, { B: { x: S.x + (H(i, 6) - 0.5) * 760, y: S.y }, gB: S.g + (H(i, 8) - 0.4) * 130 }), Object.assign({ n: 1, w: 5, forks: 2, life: 0.26 }, p)); c.restore(); } }
      const z = t - HIT + 0.03; if (z > 0 && z < 0.75) { const a = 1 - ei(z / 0.75), sd = Math.floor(t / 0.05); for (const [dx, w] of [[-70, 9], [80, 9], [0, 22]]) arcLine(c, zigzag(S.x + dx * 2.6, -20, S.x + dx * 0.5, S.g, 44, sd + dx, 10), w * a, p, a); glow(c, S.x, S.g - 40, 300, p.c, 0.9 * a); spiky(c, S.x, S.g - 20, 13, 60, 190 * (0.6 + z), sd, rgba(W, a), rgba(p.c, a), 7); c.save(); ARCH.ring(c, z, 0.8, env(S, 1.5), Object.assign({ mode: 'zig', n: 3, r: 230, w: 11, life: 0.5 }, p)); c.restore(); }
    },
    cross(c, t, S, front) {
      const { p, q, o } = S, n = o.n || 2, f = 1 - seg(t, HIT + 0.4, HIT + 0.75); if (f <= 0) return;
      if (!front) { veil(c, '#080618', 0.55 * bell(t / 1.4, 0.1, 0.4)); return; }
      for (let i = 0; i < n; i++) {
        const t0 = n < 4 ? 0.12 + i * 0.17 : 0.06 + i * (0.42 / n), u = eo(seg(t, t0, t0 + 0.09)); if (u <= 0) continue; const an = o.flat ? (H(i, 3) - 0.5) * 0.5 : n < 4 ? [-0.62, 0.62, -0.06][i % 3] : i * 2.4 + 0.4, L = n < 4 ? 720 : 470, m = i % 2 ? q : p, big = eo(seg(t, HIT - 0.02, HIT + 0.08)), off = o.flat ? (i - (n - 1) / 2) * 62 : n < 4 ? 0 : (H(i, 5) - 0.5) * 130, bow = o.wob ? 0.5 : 0.07;
        const w = mix(9, n < 4 ? 58 : 30, big) * f, P = curve(26, (s) => { const z = mix(-1, mix(-1, 1, u), s); return [z * L, off - bow * L * (1 - z * z) + (o.wob ? sin(z * 7 + i) * 40 : 0)]; });
        c.save(); c.translate(S.x, S.y); c.scale(S.dir, 1); c.rotate(an); ribbon(c, P, w * 1.7, rgba(m.c2, 0.95)); ribbon(c, P, w * 1.15, m.c); ribbon(c, P, w * 0.6, m.c3); ribbon(c, P, w * 0.3, W); c.restore();
      }
      if (t > HIT) { sparks(c, S.x, S.y, t - HIT, 0.6, 36, 420, p, 4); spiky(c, S.x, S.y, 4, 26, 330 * eo(seg(t, HIT, HIT + 0.12)) * f, 0, rgba(W, f), rgba(p.c, f), 7); }
    },
    eclipse(c, t, S, front) {
      const { p, q, o } = S, f = 1 - seg(t, HIT + 0.6, HIT + 1.05), u = eo(seg(t, 0, 0.42)), R = (o.big ? 200 : 168) * u, x = S.x, y = min(S.y - 40, 250), blow = eo(seg(t, HIT, HIT + 0.45)); if (f <= 0) return; const m = o.moon ? { c: '#ffe9a8', c2: '#8d7fc0', c3: W } : o.big ? { c: '#ffd86a', c2: '#8a5a1a', c3: '#fff6d0' } : q;
      if (!front) {
        veil(c, o.moon ? '#101a4a' : '#05030f', 0.75 * f * u); glow(c, x, y, R * 2.3 * (1 + blow * 0.4), m.c, 0.9 * f);
        if (!o.moon) { spiky(c, x, y, 22, R * 1.05, R * (1.45 + 0.1 * sin(t * 20) + blow * 0.7), t * 0.6, rgba(m.c, f), null, 0, 0.18); spiky(c, x, y, 18, R * 1.02, R * (1.24 + blow * 0.4), -t * 0.9, rgba(m.c3, f), null, 0, 0.14); }
        c.globalAlpha = f; ell(c, x, y, R, R); c.fillStyle = o.moon ? m.c : '#07040f'; c.fill(); c.strokeStyle = m.c3; c.lineWidth = 5; c.stroke(); if (o.moon) for (const [a, b, r] of [[-0.4, -0.3, 0.2], [0.3, 0.2, 0.27], [-0.2, 0.45, 0.14], [0.45, -0.42, 0.12]]) { ell(c, x + a * R, y + b * R, r * R, r * R * 0.94); c.fillStyle = '#e8c878'; c.fill(); } c.globalAlpha = 1;
        if (!o.moon && t < HIT) for (let i = 0; i < 26; i++) { const k = (H(i, 1) + t * 1.7) % 1, a = TAU * H(i, 2), r0 = mix(640, R, ei(k)), r1 = r0 + 90 * (1 - k); ribbon(c, [r0, (r0 + r1) / 2, r1].map((r) => [x + cos(a) * r, y + sin(a) * r]), 4, rgba(i % 2 ? m.c3 : p.c, 0.8 * f)); }
        return;
      }
      if (o.moon) { const z = t - 0.34, e = env(S, 1); e.gB = S.g + 18; for (const [dx, h, w, d] of [[-190, 190, 34, 0.04], [190, 180, 34, 0.08], [-96, 240, 40, 0.12], [98, 230, 40, 0.16], [0, 300, 66, 0.22]]) { const v = z - d; if (v <= 0 || v >= 0.9) continue; e.B = { x: S.x + dx, y: S.y }; c.save(); ARCH.pillar(c, v, 0.9, e, Object.assign({ h, w }, q)); c.restore(); } shock(c, S, t, { flat: 1 }); return; }
      const z = seg(t, HIT - 0.04, HIT + 0.5), cy = y + 60; if (z > 0 && z < 1) { const a = 1 - ei(z); ribbon(c, [[x - 760, cy], [x, cy], [x + 760, cy]], 26 * a, rgba(m.c, a)); ribbon(c, [[x - 760, cy], [x, cy], [x + 760, cy]], 11 * a, rgba(W, a)); spiky(c, x, cy, 4, 24, 260 * a, 0.78, rgba(W, a), rgba(m.c, a), 5); for (let i = 0; i < 3; i++) { const r = eo(z) * (260 + i * 130); ink(c, () => ell(c, x, cy, r, r), 14 * a, i % 2 ? p : m, a); } }
      sparks(c, S.x, S.y, t - HIT, 0.8, 30, 400, m, 9);
    },
    gears(c, t, S, front) {
      const { p, q, o } = S, f = 1 - seg(t, HIT + 0.55, HIT + 0.95); if (f <= 0) return; const k = ease3(seg(t, 0, HIT));
      if (o.clock) {
        const x = S.x, y = min(S.y - 20, 260), R = 230 * eo(seg(t, 0, 0.25)), left = 1 - min(t, HIT) / HIT;
        if (!front) {
          veil(c, p.c2, 0.6 * f); c.globalAlpha = f; cog(c, x, y, R * 1.24, min(t, HIT) * 1.2, q, 24); ell(c, x, y, R, R); c.fillStyle = '#efe6cf'; c.fill(); c.strokeStyle = p.c2; c.lineWidth = 9; c.stroke();
          for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.strokeStyle = p.c2; c.lineWidth = i % 3 ? 5 : 11; c.beginPath(); c.moveTo(x + cos(a) * R * 0.8, y + sin(a) * R * 0.8); c.lineTo(x + cos(a) * R * 0.92, y + sin(a) * R * 0.92); c.stroke(); }
          for (const [a, l, w] of [[-PI / 2 + ei(left) * 5, 0.5, 20], [-PI / 2 + ei(left) * 26, 0.78, 13]]) poly(c, [[x - sin(a) * w, y + cos(a) * w], [x + cos(a) * R * l, y + sin(a) * R * l], [x + sin(a) * w, y - cos(a) * w]], p.c, p.c2, 3); ell(c, x, y, 15, 15); c.fillStyle = q.c; c.fill(); c.globalAlpha = 1;
        } else if (t > HIT - 0.03) { const z = seg(t, HIT - 0.03, HIT + 0.5), a = 1 - z; for (let i = 0; i < 9; i++) { const an = H(i, 1) * TAU, L = 280 * eo(min(1, z * 4)); arcLine(c, zigzag(x, y, x + cos(an) * L, y + sin(an) * L, 26, i, 6), 3, { c: W, c2: p.c2 }, a); } shock(c, S, t, { r: 460 }); }
        return;
      }
      if (!front) { for (const [dx, dy, r, d] of [[-300, -150, 95, 1], [250, -160, 105, -1], [0, -200, 80, 1]]) { c.globalAlpha = f * 0.9 * seg(t, 0, 0.2); cog(c, S.x + dx, S.y + dy + 40, r, t * 5 * d, { c: q.c2, c2: INK, c3: q.c }, 14); c.globalAlpha = 1; } return; }
      const back = eo(seg(t, HIT, HIT + 0.5)) * 90, R = 158, spin = t * 7 + ei(k) * 3; c.globalAlpha = f;
      cog(c, S.x - mix(560, 172, k) - back, S.y + 24, R, spin, p, 14); cog(c, S.x + mix(560, 172, k) + back, S.y + 24, R, -spin + PI / 14, q, 14); c.globalAlpha = 1;
      if (t > HIT - 0.18) for (let i = 0; i < 30; i++) { const z = (t * 3 + H(i, 1)) % 1, a = -PI / 2 + (H(i, 2) - 0.5) * 2.4, v = 380 * z; ribbon(c, [0, 22, 46].map((d) => [S.x + cos(a) * (v + d), S.y + sin(a) * (v + d) + 170 * z * z]), 5, rgba(i % 3 ? '#ffe08a' : W, (1 - z) * f)); }
      if (t > HIT) { const z = seg(t, HIT, HIT + 0.3); spiky(c, S.x, S.y + 20, 12, 60, 230 * eo(z), 0.2, rgba(W, 1 - z), rgba(q.c, 1 - z), 7); }
    },
    chord(c, t, S, front) {
      const { p, q, o } = S, f = 1 - seg(t, HIT + 0.55, HIT + 1); if (f <= 0) return; const rb = ['#ff8a7a', '#ffc46a', '#fff08a', '#8fe08a', '#7fd0f0', '#b79af0', '#f09ac8'], rings = () => shock(c, S, t, { n: 5, r: 400 });
      if (o.kind === 'eq') {
        if (front) { rings(); return; } const N = 25, w = 960 / N - 8;
        for (let i = 0; i < N; i++) { const u = eo(seg(t, i * 0.012, i * 0.012 + 0.16)), x = (i + 0.5) * 960 / N, near = Math.exp(-(((x - S.x) / 210) ** 2)), pk = 1 + 0.8 * eo(seg(t, HIT - 0.06, HIT + 0.04)) * near * (1 - seg(t, HIT + 0.1, HIT + 0.7) * 0.6), h = (90 + 90 * abs(sin(t * 13 + i * 0.9)) + 150 * near) * u * pk, m = o.rainbow ? { c: rb[i % 7], c2: '#4a3560', c3: W } : i % 2 ? q : p; c.globalAlpha = f; for (let j = 0; j * 24 < h; j++) { c.fillStyle = m.c2; c.fillRect(x - w / 2 - 2, 470 - j * 24 - 22, w + 4, 21); c.fillStyle = (j + 1) * 24 >= h ? m.c3 : m.c; c.fillRect(x - w / 2, 470 - j * 24 - 20, w, 17); } c.globalAlpha = 1; } return;
      }
      if (o.kind === 'drum') {
        const hits = [0.12, 0.36, HIT]; let sq = 0; hits.forEach((h) => { const z = t - h; if (z > 0 && z < 0.2) sq = 1 - z / 0.2; });
        if (!front) { const u = eo(seg(t, 0, 0.12)), rx = 250 * u, ry = 80 * u, y = S.g + 14 + sq * 10; c.globalAlpha = f; c.fillStyle = p.c2; c.beginPath(); c.moveTo(S.x - rx, y); c.lineTo(S.x - rx * 0.92, y + 104 * u); c.quadraticCurveTo(S.x, y + 104 * u + ry * 1.1, S.x + rx * 0.92, y + 104 * u); c.lineTo(S.x + rx, y); c.closePath(); c.fill(); for (let i = 0; i < 9; i++) { const a = PI * (i + 0.5) / 9; ribbon(c, [[S.x + cos(a) * rx, y + sin(a) * ry], [S.x + cos(a) * rx * 0.96, y + sin(a) * ry + 50 * u], [S.x + cos(a) * rx * 0.92, y + sin(a) * ry + 100 * u]], 7, q.c, () => 1); } ell(c, S.x, y, rx, ry); c.fillStyle = '#ffe9c8'; c.fill(); c.strokeStyle = p.c; c.lineWidth = 13; c.stroke(); ell(c, S.x, y, rx * 0.5, ry * 0.5); c.strokeStyle = rgba(p.c, 0.8); c.lineWidth = 7; c.stroke(); c.globalAlpha = 1; return; }
        hits.forEach((h, i) => { const z = seg(t, h, h + 0.5); if (z > 0 && z < 1) for (let j = 0; j < 2; j++) { const r = eo(z) * (250 + i * 130 + j * 70); ink(c, () => ell(c, S.x, S.g, r, r * 0.34), (10 + i * 5) * (1 - z), j ? q : p, 1 - z); } });
        for (const s of [-1, 1]) { const a = s * (0.5 + 0.7 * cl(1 - sq * 1.2)); c.save(); c.globalAlpha = f * seg(t, 0, 0.1); c.translate(S.x + s * 210, S.g - 120); c.rotate(a); c.lineCap = 'round'; c.strokeStyle = q.c2; c.lineWidth = 22; c.beginPath(); c.moveTo(0, -120); c.lineTo(-s * 14, 60); c.stroke(); c.strokeStyle = q.c3; c.lineWidth = 14; c.stroke(); ell(c, -s * 16, 70, 24, 28); c.fillStyle = p.c; c.fill(); c.strokeStyle = p.c2; c.lineWidth = 5; c.stroke(); c.restore(); } return;
      }
      if (o.kind === 'string') {
        if (!front) { veil(c, '#0c0820', 0.6 * bell(t / 1.4, 0.15, 0.4)); return; } const y = S.y + 6, pull = es(seg(t, 0.08, HIT - 0.05)) * 150, z = t - HIT + 0.05, bend = z > 0 ? sin(z * 80) * 100 * Math.exp(-z * 5) : -pull, u = eo(seg(t, 0, 0.1));
        for (let i = 0; i < 3; i++) { const P = curve(40, (s) => { const x = s * 1040 - 40, d = abs(x - S.x) / 560; return [x * u, y + (i - 1) * 26 + bend * max(0, 1 - d) * (1 - i * 0.1)]; }); ribbon(c, P, i === 1 ? 10 : 6, q.c2, () => f); ribbon(c, P, i === 1 ? 6 : 3.4, i === 1 ? q.c : p.c, () => f); ribbon(c, P, 1.8, W, () => f); }
        if (z < 0) { ell(c, S.x, y - pull, 17, 17); c.fillStyle = W; c.fill(); glow(c, S.x, y - pull, 90, q.c, 0.9); } rings(); return;
      }
      if (!front) {
        if (!o.whale) return; // a very large, slow shape behind everything
        const k = seg(t, 0, 1.5), x = S.dir > 0 ? mix(230, 760, k) : mix(730, 200, k); c.save(); c.translate(x, 215 + sin(k * 5) * 24); c.scale(S.dir * 1.25, 1.25); c.globalAlpha = bell(k, 0.2, 0.35); glow(c, 0, 0, 330, q.c, 0.5);
        c.beginPath(); c.moveTo(250, 16); c.bezierCurveTo(240, -76, 90, -104, -40, -78); c.bezierCurveTo(-150, -58, -210, -22, -262, -26); c.bezierCurveTo(-296, -30, -316, -74, -350, -80); c.bezierCurveTo(-342, -40, -330, -18, -306, -2); c.bezierCurveTo(-330, 14, -346, 34, -344, 62); c.bezierCurveTo(-310, 52, -290, 18, -256, 10); c.bezierCurveTo(-160, 40, -60, 78, 70, 80); c.bezierCurveTo(180, 82, 252, 66, 250, 16); c.closePath(); c.fillStyle = q.c2; c.fill(); c.strokeStyle = q.c; c.lineWidth = 6; c.stroke();
        c.beginPath(); c.moveTo(246, 26); c.bezierCurveTo(170, 44, 40, 40, -60, 30); c.bezierCurveTo(-20, 66, 60, 80, 90, 80); c.bezierCurveTo(190, 82, 244, 66, 246, 26); c.fillStyle = q.c3; c.fill(); c.strokeStyle = q.c2; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(220 - i * 10, 40 + i * 9); c.quadraticCurveTo(110, 58 + i * 7, 0, 44 + i * 6); c.stroke(); }
        poly(c, [[60, 60], [10, 130], [-46, 138], [6, 66]], q.c2, q.c, 5); ell(c, 176, 2, 8, 8); c.fillStyle = W; c.fill(); for (let i = 0; i < 9; i++) { ell(c, 120 - i * 38, -46 + abs(i - 3) * 5, 5, 5); c.fillStyle = p.c3; c.fill(); } c.restore(); return;
      }
      // staves that sweep from the pair to the target
      const u = eo(seg(t, 0.02, HIT)), v = ei(seg(t, HIT + 0.2, HIT + 0.8)), at = (z, d) => [mix(S.mx - S.dir * 60, S.x + S.dir * 330, z), mix(S.my, S.y - 20, min(1, z * 1.15)) + d + sin(z * 8 - t * 9) * 58 * (0.4 + 0.6 * z)];
      for (let i = 0; i < 5; i++) { const P = curve(46, (s) => { const z = mix(v, u, s); return at(z, (i - 2) * 24 * (1 + 0.3 * sin(z * 6))); }); ribbon(c, P, 7, rgba(p.c2, f), () => 1); ribbon(c, P, 4, rgba(i % 2 ? q.c : p.c, f), () => 1); }
      for (let i = 0; i < 13; i++) { const z = u * (1.05 - i * 0.075); if (z <= v) continue; const [x, y] = at(z, (H(i, 2) - 0.5) * 100); PR(c, o.stars ? 'star5' : i % 3 ? 'note' : 'note2', x, y, 17 + 11 * H(i, 3), sin(t * 8 + i) * 0.3, i % 2 ? p : q, f); } rings();
    },
    rain(c, t, S, front) {
      const { p, q, o } = S, n = 44, m = o.hot ? { c: '#ff9a5a', c2: '#7a3ab8', c3: '#ffeac0' } : p, pp = o.hot ? pal('rock') : p; if (!front) { veil(c, p.c2, 0.4 * bell(t / 1.5, 0.15, 0.4)); return; }
      for (let i = 0; i < n; i++) {
        const t0 = i * 0.012, fly = 0.22, k = (t - t0) / fly, x1 = S.x + (((i * 0.618) % 1) - 0.5) * 660, y1 = S.g + (H(i, 6) - 0.45) * 150, r = 13 + 17 * H(i, 3); if (k < 0) continue;
        if (k < 1) { const x = x1 - S.dir * 230 * (1 - k), y = mix(-80, y1, k); ribbon(c, [[x - S.dir * 92, y - 170], [x, y]], r * 0.85, rgba(m.c, 0.65), (s) => s); ribbon(c, [[x - S.dir * 60, y - 110], [x, y]], r * 0.4, rgba(m.c3, 0.9), (s) => s); PR(c, o.prop, x, y, r, o.prop === 'drop' ? 1.1 : t * 9 + i, pp); }
        else { const z = t - t0 - fly; if (z < 0.3) { c.strokeStyle = rgba(m.c3, 1 - z / 0.3); c.lineWidth = 4; ell(c, x1, y1, 8 + z * 190, (8 + z * 190) * 0.35); c.stroke(); sparks(c, x1, y1, z, 0.3, 5, 60, m, i, true); } }
      }
      const k = ei(seg(t, HIT - 0.3, HIT)); if (k > 0 && k < 1) { const x = S.x - S.dir * 300 * (1 - k), y = mix(-190, S.y, k); ribbon(c, [[x - S.dir * 210, y - 400], [x, y]], 100, rgba(m.c, 0.8), (s) => s); ribbon(c, [[x - S.dir * 150, y - 290], [x, y]], 52, rgba(m.c3, 0.95), (s) => s); glow(c, x, y, 220, m.c, 0.9); PR(c, o.big, x, y, 88, o.big === 'drop' ? 1.1 : t * 6, pp); }
      const z = seg(t, HIT, HIT + 0.7); if (z > 0 && z < 1) { spiky(c, S.x, S.y, 13, 90, 330 * eo(z), 0.3, rgba(m.c3, 1 - z), rgba(m.c, 1 - z), 8); for (let i = 0; i < 26; i++) { const a = TAU * H(i, 1), r = eo(z) * (180 + 250 * H(i, 2)); PR(c, o.prop, S.x + cos(a) * r, S.y + sin(a) * r * 0.75 + 130 * z * z, 12 + 9 * H(i, 4), a + t * 5, o.hot || i % 3 ? pp : q, 1 - z); } }
    },
    slam(c, t, S, front) {
      const { p, q, o } = S, f = 1 - seg(t, HIT + 0.45, HIT + 0.85), n = o.n || 1, hits = n > 1 ? [HIT - 0.38, HIT - 0.19, HIT] : [HIT]; if (f <= 0) return;
      if (!front) { const k = seg(t, 0, HIT); c.fillStyle = rgba('#0a0a1e', 0.5 * k * f); ell(c, S.x, S.g + 8, 210 * k, 58 * k); c.fill(); cracks(c, S.x, S.g + 8, eo(seg(t, HIT, HIT + 0.15)), 380, p, f); return; }
      let y, sq = 0; const next = hits.find((h) => t < h), prev = [...hits].reverse().find((h) => t >= h);
      if (prev != null) { const z = t - prev; sq = max(0, 1 - z / 0.16); y = next == null ? 0 : z < 0.1 ? mix(0, -190, eo(z / 0.1)) : mix(-190, 0, ei(seg(t, prev + 0.1, next))); } else y = mix(mix(-640, -430, eo(seg(t, 0, 0.25))), 0, ei(seg(t, next - 0.2, next)));
      const X = S.x, Y = S.g + 14 + y; if (next != null && t > next - 0.16) for (let i = 0; i < 7; i++) { const lx = X + (i - 3) * 60; ribbon(c, [[lx, Y - 620], [lx, Y - 470], [lx, Y - 280]], 7, rgba(i % 2 ? q.c3 : p.c3, 0.8)); }
      if (o.kind === 'press') { // two plates
        const g = mix(330, 34, ei(seg(t, 0.12, HIT))); c.globalAlpha = f; for (const s of [-1, 1]) { const yy = S.y + 10 + s * g; poly(c, [[X - 60, yy + s * 74], [X + 60, yy + s * 74], [X + 60, yy + s * 700], [X - 60, yy + s * 700]], p.c, INK, 6); poly(c, [[X - 50, yy + s * 78], [X - 18, yy + s * 78], [X - 18, yy + s * 700], [X - 50, yy + s * 700]], p.c3); poly(c, [[X - 270, yy], [X + 270, yy], [X + 270, yy + s * 74], [X - 270, yy + s * 74]], p.c2, INK, 6); poly(c, [[X - 262, yy + s * 5], [X + 262, yy + s * 5], [X + 262, yy + s * 26], [X - 262, yy + s * 26]], p.c3); c.fillStyle = p.c; for (let i = 0; i < 10; i++) { ell(c, X - 236 + i * 52, yy + s * 50, 9, 9); c.fill(); } } c.globalAlpha = 1;
      } else {
        c.save(); c.translate(X, Y); c.scale(1 + sq * 0.14, 1 - sq * 0.16); c.globalAlpha = f; c.lineJoin = c.lineCap = 'round';
        const box = (x, y0, w, h, r, fill, lw) => { c.beginPath(); c.roundRect(x, y0, w, h, r); c.fillStyle = fill; c.fill(); if (lw !== 0) { c.strokeStyle = p.c2; c.lineWidth = 7; c.stroke(); } };
        if (o.kind === 'fist') { box(-78, -720, 156, 500, 30, p.c); box(-96, -330, 192, 54, 16, q.c); box(-140, -270, 280, 226, 62, p.c); for (let i = 0; i < 4; i++) { box(-140 + i * 70, -104, 70, 104, 30, p.c); box(-126 + i * 70, -34, 42, 9, 4, p.c2, 0); } box(92, -214, 78, 140, 36, p.c); box(-140, -140, 210, 10, 4, p.c2, 0); }
        else if (o.kind === 'foot') { box(-92, -760, 184, 590, 40, p.c); box(-128, -210, 256, 146, 54, p.c); poly(c, [[-86, -330], [-20, -300], [-60, -240], [-86, -250]], p.c3); poly(c, [[30, -420], [86, -450], [86, -370]], rgba(p.c2, 0.7)); for (let i = 0; i < 4; i++) box(-138 + i * 70, -92, 66, 92, 26, i % 2 ? p.c3 : q.c); box(-100, -112, 200, 9, 4, p.c2, 0); }
        else if (o.kind === 'paw') { box(-84, -760, 168, 560, 44, p.c); ell(c, 0, -130, 150, 130); c.fillStyle = p.c; c.fill(); c.strokeStyle = p.c2; c.lineWidth = 7; c.stroke(); const pad = (x, y0, a, b) => { ell(c, x, y0, a, b); c.fillStyle = '#ffc0cc'; c.fill(); c.stroke(); }; pad(0, -98, 72, 58); for (let i = 0; i < 4; i++) pad(-99 + i * 66, -190 + abs(i - 1.5) * 22, 28, 33); }
        else if (o.kind === 'hammer') { box(-24, -760, 48, 600, 16, '#8a5a3a'); box(-190, -190, 380, 190, 26, q.c2); box(-176, -178, 352, 60, 18, q.c, 0); box(-218, -168, 62, 148, 16, q.c3); box(156, -168, 62, 148, 16, q.c3); spiky(c, 0, -80, 5, 22, 50, -PI / 2, p.c, p.c2, 5); }
        else { poly(c, [[-330, 0], [-250, -110], [-196, -140], [-120, -230], [-62, -250], [0, -340], [64, -270], [120, -240], [196, -140], [262, -110], [330, 0]], p.c, p.c2, 8); poly(c, [[0, -340], [64, -270], [120, -240], [196, -140], [262, -110], [330, 0], [70, 0], [30, -110], [56, -200]], q.c2); poly(c, [[-62, -250], [0, -340], [56, -274], [26, -258], [4, -282], [-26, -248]], p.c3, p.c2, 4); for (const [x, yy] of [[-150, -80], [-60, -150], [-210, -30]]) poly(c, [[x, yy], [x + 44, yy - 50], [x + 58, yy + 16]], rgba(p.c2, 0.45)); }
        c.restore();
      }
      hits.forEach((h, i) => { const z = seg(t, h, h + 0.55), big = i === hits.length - 1; if (z > 0 && z < 1) { const R = big ? 560 : 260; for (let j = 0; j < 2; j++) { const r = eo(z) * (R - j * 130); ink(c, () => ell(c, S.x, S.g + 10, r, r * 0.3), 16 * (1 - z), j ? q : p, 1 - z); } dust(c, S.x, S.g + 16, z, R * 0.8, big ? p.c3 : W, 11); sparks(c, S.x, S.g - 10, t - h, 0.55, 18, R * 0.7, q, i + 2, true); } });
    },
    maw(c, t, S, front) {
      const { p, q, o } = S, f = 1 - seg(t, HIT + 0.5, HIT + 0.95), k = seg(t, 0, 0.4), m = o.dark ? { c: '#6b3fa0', c2: '#1a1030', c3: p.c } : p; if (f <= 0) return;
      if (!front) { veil(c, m.c2, 0.55 * f * k); for (let i = 0; i < 34; i++) { const a = H(i, 1) * TAU, r = mix(560, 110 + 130 * H(i, 2), es(k)); puff(c, S.x + cos(a) * r, S.y - 40 + sin(a) * r * 0.75, 70 + 50 * H(i, 3), i % 3 ? m.c2 : m.c, 0.85 * f * k); } return; }
      const snap = ei(seg(t, 0.3, HIT)), re = eo(seg(t, HIT + 0.22, HIT + 0.6)), R = 170, gap = mix(190, 0, snap) + re * 120; c.save(); c.translate(S.x, S.y); c.globalAlpha = f * k;
      for (const s of [-1, 1]) {
        c.save(); c.translate(0, s * gap); c.scale(S.dir, s); c.lineJoin = 'round'; const hh = s < 0 ? 1.12 : 0.8;
        c.beginPath(); c.moveTo(-R * 1.15, -14); for (let i = 1; i <= 8; i++) { const a = PI - i * PI / 8, b = a + PI / 16; c.quadraticCurveTo(cos(b) * R * 1.42, sin(b) * R * hh * 1.3, cos(a) * R * 1.15, sin(a) * R * hh - 8); } c.quadraticCurveTo(0, 74, -R * 1.15, -14); c.closePath(); c.fillStyle = m.c2; c.fill(); c.strokeStyle = m.c; c.lineWidth = 7; c.stroke();
        const N = 9; for (let i = 0; i < N; i++) { const x = mix(-R, R, (i + (s > 0 ? 0.5 : 0)) / (N - (s > 0 ? 0 : 1))), yy = 26 * (1 - (x / R) ** 2), h = i % 3 === 1 ? 72 : 46; poly(c, [[x - 17, yy], [x - 3, yy - h], [x + 16, yy]], o.hot ? '#ffe08a' : '#f4f2e0', m.c2, 4); }
        if (s < 0) for (const e of [-1, 1]) { const ex = e * 80, ey = 104, z = 1 + 0.2 * sin(t * 26); glow(c, ex, ey, 80, m.c3, 0.95); poly(c, [[ex - 42, ey + e * 13], [ex, ey - 20 * z], [ex + 42, ey - e * 13], [ex, ey + 17 * z]], o.hot ? '#ff7a35' : m.c3, m.c2, 4); ell(c, ex, ey, 6, 14); c.fillStyle = m.c2; c.fill(); }
        c.restore();
      }
      c.restore(); c.globalAlpha = 1; if (t > HIT) { const z = seg(t, HIT, HIT + 0.3); spiky(c, S.x, S.y, 15, 90, 420 * eo(z), 0.2, rgba(W, 1 - z), rgba(m.c, 1 - z), 9); sparks(c, S.x, S.y, t - HIT, 0.7, 34, 420, o.hot ? q : p, 6); }
    },
    orbit(c, t, S, front) {
      const { p, q, o } = S, k = ei(seg(t, 0.34, HIT)), u = eo(seg(t, 0, 0.3)), x = S.x, y = S.y;
      if (t > HIT) { if (!front) return; c.save(); ARCH.burst(c, t - HIT, 1, env(S, 1.35), Object.assign({ r: 200, style: 'nova', shape: o.box ? 'note' : 'star' }, p)); c.restore(); const z = seg(t, HIT, HIT + 0.7); for (let i = 0; i < 3 && z < 1; i++) { const r = eo(z) * (300 + i * 150); ink(c, () => ell(c, x, y, r, r * 0.36, (i - 1) * 0.5), 13 * (1 - z), i % 2 ? q : p, 1 - z); } return; }
      if (!front) veil(c, '#0a0826', 0.6 * u); if (o.box && !front) cog(c, x, S.g + 10, 0.1 + 150 * u, t * 4, p, 18);
      [[0.42, 290, 0.3], [-0.5, 240, 0.34], [0.06, 350, 0.26]].forEach(([rot, R0, sq], l) => {
        const R = mix(R0 * u, 26, k), tilt = rot + k * 2; c.save(); c.translate(x, y); c.rotate(tilt); ink(c, () => ell(c, 0, 0, R, R * sq, 0, front ? 0 : PI, front ? PI : TAU), o.brass ? 13 : 5, o.brass ? q : l % 2 ? q : p, 0.95);
        if (o.brass) for (let i = 0; i < 24; i++) { const a = i * TAU / 24 + t * 2; if (sin(a) > 0 !== front) continue; c.fillStyle = q.c2; ell(c, cos(a) * R, sin(a) * R * sq, 3, 3); c.fill(); }
        for (let i = 0; i < 3; i++) {
          const a = t * (7 + l * 1.5 + k * 16) * (l % 2 ? -1 : 1) + i * TAU / 3 + l; if (sin(a) > 0 !== front) continue; const r = [31, 22, 38][(i + l) % 3] * (0.8 + 0.25 * sin(a)), m = [p, q, { c: '#ffb46a', c2: '#8a3f5a', c3: '#ffe9c0' }][(i + l) % 3]; c.save(); c.translate(cos(a) * R, sin(a) * R * sq); c.rotate(-tilt);
          if (o.box) prop(c, i % 2 ? 'note' : 'note2', 0, 0, r, sin(t * 9 + i) * 0.3, m); else { glow(c, 0, 0, r * 2.4, m.c, 0.6); c.save(); ell(c, 0, 0, r, r); c.fillStyle = m.c; c.fill(); c.clip(); c.fillStyle = m.c3; ell(c, -r * 0.35, -r * 0.4, r * 0.75, r * 0.6); c.fill(); c.fillStyle = rgba(m.c2, 0.75); ell(c, r * 0.65, r * 0.55, r, r * 0.95); c.fill(); c.restore(); c.strokeStyle = m.c2; c.lineWidth = 3; ell(c, 0, 0, r, r); c.stroke(); if ((i + l) % 3 === 2) ink(c, () => ell(c, 0, 0, r * 1.7, r * 0.45, -0.3, -0.35, PI + 0.35), 5, m); } c.restore();
        }
        c.restore();
      });
      if (front) glow(c, x, y, 60 + 220 * k, p.c3, 0.9 * k);
    },
    aurora(c, t, S, front) {
      const { p, q, o } = S, f = 1 - seg(t, HIT + 0.55, HIT + 1.05), cols = o.dark ? ['#4a3f98', '#6a5aa8', '#342a68', '#8fb6d8'] : ['#6ff0c8', '#7fc8ff', '#b98cff', '#ff9fd8']; if (f <= 0) return;
      if (!front) {
        veil(c, o.dark ? '#04040e' : '#0a1038', (o.dark ? 0.85 : 0.62) * bell(t / 1.65, 0.15, 0.3));
        for (let l = 3; l >= 0; l--) { const u = eo(seg(t, l * 0.07, l * 0.07 + 0.36)); if (u <= 0) continue; c.globalAlpha = f * 0.9; for (let i = 0; i < 48; i++) { const s = i / 48, X = (z) => Math.round(z * 1120 - 80 + sin(z * 7 + t * 2 + l * 2) * 34), x = X(s), y0 = 26 + l * 24 + sin(s * 6 + l * 1.7 + t * 1.6) * 52, h = (190 + 90 * sin(s * 13 + l + t * 2.4)) * u, g = c.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, rgba(cols[l], 0)); g.addColorStop(0.2, rgba(cols[l], 0.85)); g.addColorStop(1, rgba(cols[l], 0)); c.fillStyle = g; c.fillRect(x, y0, X((i + 1) / 48) - x, h); } c.globalAlpha = 1; }
        if (o.dark) prop(c, 'moon', S.x + 40 * S.dir, 104, 44 * eo(seg(t, 0.1, 0.4)), -0.5, { c: '#f2e9a8', c2: '#6a5aa8' }, f); return;
      }
      for (let i = 0; i < 11; i++) { const k = ei(seg(t, 0.32 + i * 0.012, HIT - 0.04 + i * 0.006)); if (k <= 0) continue; const j = i - 5, x = S.x + j * 46, v = eo(seg(t, HIT + 0.1, HIT + 0.6)), w = (15 - abs(j)) * 1.8 * (1 - v), y1 = mix(-60, S.g + 14 - abs(j) * 4, k), m = cols[i % 4], P = [[x - j * 14, -80], [x - j * 5, y1 * 0.5], [x, y1]]; c.globalAlpha = f; ribbon(c, P, w * 1.6, rgba(m, 0.5), () => 1); ribbon(c, P, w, m, (s) => 0.6 + 0.4 * s); ribbon(c, P, w * 0.34, W, () => 1); c.globalAlpha = 1; }
      const z = seg(t, HIT, HIT + 0.7); if (z > 0 && z < 1) for (let i = 0; i < 4; i++) { const r = eo(z) * (190 + i * 110); ink(c, () => ell(c, S.x, S.g + 8, r, r * 0.3), 13 * (1 - z), { c: cols[i], c2: p.c2, c3: W }, 1 - z); }
      sparks(c, S.x, S.y, t - HIT, 0.8, 28, 340, q, 5);
    },
    lantern(c, t, S, front) {
      const { p, q, o } = S, f = 1 - seg(t, HIT + 0.55, HIT + 1.05); if (f <= 0) return;
      if (!front) { veil(c, '#1a1038', 0.62 * f * seg(t, 0, 0.2)); const u = eo(seg(t, 0.3, HIT + 0.05)), blow = eo(seg(t, HIT, HIT + 0.4)); for (let i = 0; i < 16; i++) { const a = i * TAU / 16 + t * 0.5, r1 = (330 + (i % 2) * 90 + blow * 160) * u, z = 0.075, pt = (b, r) => [S.x + cos(b) * r, S.y + sin(b) * r]; poly(c, [pt(a - z * 0.4, 60), pt(a - z, r1), pt(a + z, r1), pt(a + z * 0.4, 60)], rgba(i % 2 ? p.c : p.c3, 0.42 * f)); } glow(c, S.x, S.y, 300 * u, p.c, 0.9 * f); }
      for (let i = 0; i < 30; i++) { const near = i % 3 === 0; if (near !== front) continue; const u = eo(seg(t, H(i, 5) * 0.2, 0.55)), x = 20 + ((i * 0.618) % 1) * 920 + sin(t * 2 + i) * 12, y = mix(690, 40 + 440 * H(i, 2), u) - t * 34; if (front && abs(x - S.x) < 90 && t > 0.4) continue; c.globalAlpha = f; lamp(c, x, y, (near ? 24 : 16) + 9 * H(i, 4), sin(t * 3 + i) * 0.16, i % 2 ? p : q, o.bell); c.globalAlpha = 1; }
      if (front) { const z = t - 0.46; if (z > 0 && z < 1) { const a = min(1, z * 9) * (1 - seg(z, 0.55, 1)), w = 105 * a + 1, g = c.createLinearGradient(S.x - w, 0, S.x + w, 0); g.addColorStop(0, rgba(p.c, 0)); g.addColorStop(0.25, rgba(p.c, 0.85)); g.addColorStop(0.5, rgba(W, 0.95)); g.addColorStop(0.75, rgba(p.c, 0.85)); g.addColorStop(1, rgba(p.c, 0)); c.fillStyle = g; c.fillRect(S.x - w, -30, w * 2, S.g + 46); ell(c, S.x, S.g + 14, w * 1.5, w * 0.4); c.fillStyle = rgba(p.c3, 0.9 * a); c.fill(); } shock(c, S, t, { flat: 1, r: 440 }); }
    },
    quake(c, t, S, front) {
      const { p, q, o } = S, f = 1 - seg(t, HIT + 0.6, HIT + 1); if (f <= 0) return; if (!front) cracks(c, S.x, S.g + 8, eo(seg(t, 0, 0.4)), 420, p, f);
      const n = 13; for (let i = 0; i < n; i++) {
        const a = i / n * TAU + 0.13, back = sin(a) <= 0; if (back === front) continue; const u = eo(seg(t, i * 0.02, i * 0.02 + 0.2)), sm = ei(seg(t, HIT - 0.13, HIT)), R = mix(o.wall ? 215 : 235, o.wall ? 160 : 96, sm), h = ((o.wall ? 120 : 120) + (back ? 90 : 0) + 50 * H(i, 3)) * u, x = S.x + cos(a) * R, y = S.g + sin(a) * R * 0.33 + 12, w = o.wall ? 48 : 54 + 14 * H(i, 5), lean = o.wall ? 0 : -cos(a) * mix(-0.15, 0.75, sm); if (u <= 0) continue;
        c.save(); c.translate(x, y); c.transform(1, 0, -lean, 1, 0, 0); c.globalAlpha = f; const m = o.wall && i % 2 ? q : p;
        if (o.wall) { poly(c, [[-w, 8], [-w, -h], [w, -h], [w, 8]], m.c, m.c2, 4.5); for (let r = 0; r * 30 < h - 24; r++) { c.fillStyle = r % 2 ? m.c3 : rgba(m.c2, 0.28); c.fillRect(-w + 6 + (r % 2 ? 0 : 50), -h + 10 + r * 30, 38, 20); } for (const k of [-0.75, 0, 0.75]) poly(c, [[k * w - 11, -h], [k * w - 11, -h - 20], [k * w + 11, -h - 20], [k * w + 11, -h]], m.c3, m.c2, 4); }
        else { poly(c, [[-w, 10], [-w * 0.9, -h * 0.86], [-w * 0.3, -h], [w * 0.7, -h * 0.9], [w, 10]], p.c, p.c2, 4.5); poly(c, [[-w * 0.9, -h * 0.86], [-w * 0.3, -h], [w * 0.7, -h * 0.9], [w * 0.3, -h * 0.74], [-w * 0.4, -h * 0.7]], q.c, p.c2, 3); poly(c, [[-w, 10], [-w * 0.9, -h * 0.86], [-w * 0.4, -h * 0.7], [-w * 0.45, 10]], p.c3); }
        c.restore();
      }
      if (front) { const z = seg(t, HIT, HIT + 0.7); if (z > 0 && z < 1) { dust(c, S.x, S.g + 16, z, 380, p.c3, 13); for (let i = 0; i < 26; i++) { const a = -PI * H(i, 1), v = (190 + 330 * H(i, 2)) * z; PR(c, S.main === 'frost' ? 'shard' : 'rock', S.x + cos(a) * v, S.g - 60 + sin(a) * v * 1.2 + 460 * z * z, 11 + 13 * H(i, 4), t * 8 + i, p, 1 - z); } spiky(c, S.x, S.y, 12, 70, 300 * eo(min(1, z * 2)), 0, rgba(W, 1 - z), rgba(p.c, 1 - z), 7); } }
    },
    whirl(c, t, S, front) {
      const { p, q, o } = S, f = bell(t / 1.6, 0.1, 0.25), m = o.second ? q : p;
      if (!front) { veil(c, m.c2, 0.42 * f); for (let i = 0; i < 30; i++) { const y = 20 + H(i, 1) * 560, k = (H(i, 2) + t * (1.4 + H(i, 3))) % 1, x = mix(-260, G.W + 260, S.dir > 0 ? k : 1 - k); ribbon(c, [[x - 120, y], [x, y - 7], [x + 120, y]], 4, rgba(i % 2 ? m.c3 : q.c, 0.75 * f)); } return; }
      const e = env(S, 1), big = 1 + 0.35 * eo(seg(t, HIT - 0.1, HIT + 0.1)), hh = min(430, S.g + 60); e.gB = S.g + 30; c.save(); ARCH.tornado(c, t, 1.5, e, Object.assign({ h: hh, w: 165 * big, nd: 0, move: 0.4 }, m)); c.restore();
      const cx = mix(mix(S.ax, S.x, 0.12), S.x, es(seg(t, 0, 0.4))), pp = o.debris === PROP[S.sec] ? q : o.debris === 'feather' || o.debris === PROP[S.main] ? p : q; for (let i = 0; i < 34; i++) { const s = (H(i, 3) + t * 0.5) % 1, a = t * 10 + i * 2.1, R = (60 + 190 * s) * big; if (sin(a) < -0.2 && i % 2) continue; PR(c, o.debris, cx + cos(a) * R, S.g + 20 - s * hh + sin(a) * R * 0.3, 11 + 11 * H(i, 1), a, pp, f); }
      shock(c, S, t, { flat: 1, r: 480 }); const z = seg(t, HIT, HIT + 0.5); if (z > 0 && z < 1) spiky(c, S.x, S.y, 9, 60, 260 * eo(z), t * 6, rgba(W, 0.9 * (1 - z)), rgba(m.c, 1 - z), 6);
    },
    ghosts(c, t, S, front) {
      const { p, q, o } = S, n = o.n || 9, f = 1 - seg(t, HIT + 0.3, HIT + 0.6); if (!front) { veil(c, o.dark ? '#070414' : p.c2, (o.dark ? 0.55 : 0.42) * bell(t / 1.4, 0.12, 0.35)); return; }
      for (let i = 0; i < n + 2; i++) {
        const last = i >= n, t0 = last ? HIT - 0.12 : 0.02 + i * (0.44 / n), k = seg(t, t0, t0 + 0.3); if (k <= 0 || k >= 1) continue; const a = last ? (i === n ? -0.5 : PI + 0.5) : i * 2.39 + 0.3, L = 470, s = mix(-1, 1, k < 0.45 ? eo(k / 0.45) * 0.5 : 0.5 + ei((k - 0.45) / 0.55) * 0.5), m = i % 2 ? q : p, alpha = bell(k, 0.12, 0.2), pt = (z) => [S.x + cos(a) * L * z, S.y + sin(a) * L * 0.62 * z], [x, y] = pt(s);
        const P = curve(12, (v) => pt(mix(max(-1, s - 0.85), s, v))), g = (v) => v; ribbon(c, P, last ? 48 : 30, rgba(m.c2, 0.9 * alpha), g); ribbon(c, P, last ? 32 : 20, rgba(m.c, alpha), g); ribbon(c, P, last ? 13 : 8, rgba(W, alpha), g);
        if (o.dark) glow(c, x, y, 120, m.c, 0.9 * alpha); fit(c, i % 2 ? S.b : S.a, x, y, last ? 210 : 150, cos(a) > 0, { alpha, clip: 'atk', clipP: 0.3 + 0.35 * k, silhouette: !!o.dark, t: 1, lum: i % 2 ? S.lb : S.la });
        const z = t - t0 - 0.12; if (z > 0 && z < 0.2) spiky(c, S.x + (H(i, 1) - 0.5) * 90, S.y + (H(i, 2) - 0.5) * 90, 8, 16 + z * 60, 50 + z * 330, i, rgba(W, 1 - z * 5), rgba(m.c, 1 - z * 5), 5);
      }
      if (t > HIT) { const z = seg(t, HIT, HIT + 0.45); if (z < 1) for (const [an, m] of [[-0.5, p], [0.5, q]]) { c.save(); c.translate(S.x, S.y); c.rotate(an); for (const [w, col] of [[46, m.c2], [32, m.c], [12, W]]) ribbon(c, [[-560, 0], [0, -16], [560, 0]], w * f * (1 - z), col); c.restore(); } sparks(c, S.x, S.y, t - HIT, 0.7, 34, 400, q, 7); }
    },
  };
  // the second element adds its own touch
  function accent(c, t, S, front) {
    const [k, a] = String(S.pair.acc).split(':'), q = S.q, z = seg(t, HIT, HIT + 0.95);
    if (k === 'bolts') { if (front) for (let i = 0; i < 6; i++) { const u = t - HIT + 0.2 - i * 0.07; if (u > 0 && u < 0.3) { const an = i * 1.9 + 0.4; arcLine(c, zigzag(S.x + cos(an) * 40, S.y + sin(an) * 40, S.x + cos(an) * 400, S.y + sin(an) * 270, 36, Math.floor(t / 0.05) + i, 8), 6 * (1 - u / 0.3), pal('bolt'), 1 - u / 0.3); } } return; }
    if (k === 'rings') { if (front) shock(c, S, t, { r: 470, w: 12, d: 0.75 }); return; }
    if (k === 'cloud') { if (front && z > 0 && z < 1) for (let i = 0; i < 24; i++) { const an = H(i, 1) * TAU, r = (90 + 300 * H(i, 2)) * eo(z); puff(c, S.x + cos(an) * r, S.g - 50 + sin(an) * r * 0.42 - 50 * z, 46 + 44 * H(i, 3), i % 3 ? (S.main === 'flame' ? W : S.p.c) : q.c3, 0.55 * bell(z, 0.12, 0.6)); } return; }
    if (k === 'sprout') { // small flowers come up where the hit landed
      if (z <= 0) return; const f = 1 - seg(z, 0.72, 1), cols = [['#ff9fce', '#a8407a'], ['#fff0a0', '#b0802a'], ['#b9d8ff', '#4a62b0']];
      for (let i = 0; i < 20; i++) { const an = i * 2.4, r = 70 + 290 * H(i, 2), x = S.x + cos(an) * r, y = S.g + 14 + sin(an) * r * 0.3; if (sin(an) > 0 !== front) continue; const u = eo(seg(z, 0.05 + r / 1500, 0.24 + r / 1500)), h = (34 + 34 * H(i, 4)) * u, [m, dk] = cols[i % 3]; if (u <= 0) continue; c.globalAlpha = f; ribbon(c, [[x, y], [x + 5, y - h * 0.5], [x, y - h]], 5, '#2f7a45', () => 1); c.fillStyle = m; c.strokeStyle = dk; c.lineWidth = 2; for (let j = 0; j < 5; j++) { const b = j * TAU / 5 + i; ell(c, x + cos(b) * 10 * u, y - h + sin(b) * 9 * u, 8 * u, 7 * u); c.fill(); c.stroke(); } ell(c, x, y - h, 5 * u, 5 * u); c.fillStyle = '#ffe066'; c.fill(); c.globalAlpha = 1; } return;
    }
    if (!front) return;
    if (t < HIT) { const u = seg(t, 0, HIT); for (let i = 0; i < 12; i++) { const an = i * TAU / 12 + t * 5, r = mix(330, 70, ei(u)); PR(c, a, S.x + cos(an) * r, S.y + sin(an) * r * 0.62, 11 + 5 * H(i, 2), an + t * 6, q, u * 1.4); } }
    else if (z < 1) for (let i = 0; i < 28; i++) { const an = TAU * H(i, 11), v = (150 + 360 * H(i, 12)) * eo(z); PR(c, a, S.x + cos(an) * v, S.y + sin(an) * v * 0.8 + 170 * z * z, 10 + 11 * H(i, 13), an + t * 7, q, 1 - z); }
  }

  // ---------------- the sequence ----------------
  // 0 the partner leaps in · T1 split screen with both creatures and the name · T2 two streams of light join · T3 launch · T3 + HIT the hit
  const T1 = 0.44, T2 = 1.6, T3 = 2.08;
  function stage(cast, from, to) {
    const { pair } = cast, dir = to.x > from.x ? 1 : -1, hB = to.height == null ? to.size * 0.45 : to.height, hA = from.height == null ? from.size * 0.45 : from.height;
    return { pair, main: pair.main, sec: pair.sec, o: pair.o, p: pal(pair.main), q: pair.same ? { c: pal(pair.main).c3, c2: pal(pair.main).c2, c3: W } : pal(pair.sec), a: cast.a, b: cast.b, la: cast.la, lb: cast.lb, ma: cast.ma, mb: cast.mb, foe: cast.foe, dir, cast, to, sA: from.size, sB: to.size,
      ax: from.x, ay: from.y - hA, ag: from.y, bx: from.x + dir * 128, bg: from.y + 40, mx: from.x + dir * 118, my: from.y - 112, x: to.x, y: to.y - hB, g: to.y };
  }
  const elA = (sp, pair) => { const e = elsOf(sp); return e.includes(pair.main) ? pair.main : e.includes(pair.sec) ? pair.sec : pair.main; };
  const other = (pair, e) => (e === pair.main ? pair.sec : pair.main);
  const pals = (S) => { const ea = elA(S.a, S.pair), eb = other(S.pair, ea); return [pal(ea), S.pair.same ? S.q : pal(eb), ea, eb]; };
  // creature and its flat shadow, drawn once per sequence (the split screen moves them as one picture)
  function closeUp(S, sp, lum, right, mark) {
    const id = sp + (right ? 'r' : 'l'), kept = S.pics || (S.pics = {}); if (kept[id]) return kept[id];
    const cv = document.createElement('canvas'); cv.width = cv.height = 660; const c = cv.getContext('2d'); fit(c, sp, 339, 343, 440, right, { t: 1, silhouette: true, alpha: 0.5 }); fit(c, sp, 330, 330, 440, right, { t: 1, lum, mark });
    if (!G.spriteReady || G.spriteReady(sp)) kept[id] = cv; return cv;
  }
  function panel(c, t, S) { // the split screen
    const k = t - T1, len = T2 - T1, inn = eo(seg(k, 0, 0.2)), out = ei(seg(k, len - 0.18, len)), [A, B, ea, eb] = pals(S), drift = k * 26, sh = (1 - inn) * 760 + out * 820, lean = 92, mid = 480;
    const side = (s, m, sp, lum, el, name) => {
      c.save(); c.translate(-s * sh, 0); c.save(); poly(c, [[s > 0 ? -60 : 1020, -20], [mid + lean, -20], [mid - lean, 620], [s > 0 ? -60 : 1020, 620]], m.c2); c.clip();
      for (let i = -3; i < 12; i++) { const x = i * 132 + ((k * 210 * s) % 132); poly(c, [[x, -20], [x + 60, -20], [x - 122, 620], [x - 182, 620]], rgba(m.c, i % 2 ? 0.55 : 0.32)); }
      const cx = s > 0 ? 228 : 732, cy = 262; glow(c, cx, cy, 330, m.c3, 0.75); for (let i = 0; i < 22; i++) { const a = i * TAU / 22 + k * 0.35 * s, r0 = 205 + 20 * H(i, 1); poly(c, [[cx + cos(a) * r0, cy + sin(a) * r0], [cx + cos(a - 0.035) * 620, cy + sin(a - 0.035) * 620], [cx + cos(a + 0.035) * 620, cy + sin(a + 0.035) * 620]], rgba(m.c3, 0.5)); }
      for (let i = 0; i < 12; i++) { const z = (H(i, 1) + k * 0.55) % 1; PR(c, PROP[el], cx + (H(i, 2) - 0.5) * 560, 640 - z * 720, 14 + 13 * H(i, 3), i + k * 3 * (i % 2 ? 1 : -1), m, 0.9); }
      const punch = 1 + 0.35 * (1 - eo(seg(k, 0.05, 0.26))), X = cx + s * (drift - 13); const pic = closeUp(S, sp, lum, s > 0, s > 0 ? S.ma : S.mb), pw = 660 * punch; c.drawImage(pic, X - pw / 2, cy - pw / 2, pw, pw);
      c.restore();
      c.font = `700 21px ${FONT}`; c.textAlign = s > 0 ? 'left' : 'right'; c.textBaseline = 'middle'; const nx = s > 0 ? 34 : 926, w = c.measureText(name).width; c.fillStyle = INK; c.beginPath(); c.roundRect(s > 0 ? nx - 14 : nx - w - 14, s > 0 ? 28 : 546, w + 28, 38, 12); c.fill(); c.fillStyle = m.c3; c.fillText(name, nx, s > 0 ? 48 : 566); c.restore();
    };
    side(1, A, S.a, S.la, ea, S.cast.na); side(-1, B, S.b, S.lb, eb, S.cast.nb);
    const a = inn * (1 - out); if (a < 0.02) return;
    const w = 7 + 26 * (1 - seg(k, 0.12, 0.36)) + out * 60, bar = (d0, d1, col) => poly(c, [[mid + lean + d0, -20], [mid + lean + d1, -20], [mid - lean + d1, 620], [mid - lean + d0, 620]], rgba(col, a)); bar(-w - 7, w + 7, INK); bar(-w, w, W);
    const e = 1 + 0.9 * (1 - eo(seg(k, 0.12, 0.3))); for (const [s, m, el] of [[-1, A, ea], [1, B, eb]]) { c.save(); c.globalAlpha = a * seg(k, 0.12, 0.2); c.translate(mid + 58 + s * 46 * e, 92 + s * 5); ell(c, 0, 0, 40, 40); c.fillStyle = INK; c.fill(); ell(c, 0, 0, 34, 34); c.fillStyle = m.c; c.fill(); c.strokeStyle = m.c3; c.lineWidth = 3; c.stroke(); c.fillStyle = INK; c.font = LL(`36px ${FONT}`, `20px ${FONT}`); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(elName(el), 0, 2); c.restore(); }
    // the name, one character after the other
    const N = Array.from(S.pair.name), fs = LL(N.length > 4 ? 82 : 98, (c.font = `100px ${FONT}`, Math.min(84, 78000 / c.measureText(S.pair.name).width))), step = fs * 1.04, ty = 462, bw = (LL(N.length * step / 2, c.measureText(S.pair.name).width * fs / 200) + 70) * eo(seg(k, 0.2, 0.36)), band = (y0, y1, col) => poly(c, [[480 - bw - (y0 - ty) * 0.35, y0], [480 + bw - (y0 - ty) * 0.35, y0], [480 + bw - (y1 - ty) * 0.35, y1], [480 - bw - (y1 - ty) * 0.35, y1]], col);
    c.save(); c.globalAlpha = 1 - out; band(ty - 62, ty + 62, INK); band(ty - 74, ty - 66, A.c); band(ty + 66, ty + 74, B.c); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.font = `${fs}px ${FONT}`;
    N.forEach((ch, i) => { const u = seg(k, 0.27 + i * LL(0.075, 0.3 / N.length), 0.4 + i * LL(0.075, 0.3 / N.length)); if (u <= 0) return; const s = 1 + 1.6 * (1 - eo(u)), m = i < N.length / 2 ? A : B, g = c.createLinearGradient(0, -fs / 2, 0, fs / 2); g.addColorStop(0.45, W); g.addColorStop(1, m.c); c.save(); c.globalAlpha *= min(1, u * 3); c.translate(480 + LL((i - (N.length - 1) / 2) * step, c.measureText(S.pair.name.slice(0, i)).width + (c.measureText(ch).width - c.measureText(S.pair.name).width) / 2), ty + 4); c.rotate((1 - eo(u)) * 0.3); c.scale(s, s); c.strokeStyle = m.c2; c.lineWidth = 13; c.strokeText(ch, 0, 0); c.fillStyle = g; c.fillText(ch, 0, 0); c.restore(); }); c.restore();
  }
  function mate(c, t, S) { // the partner on the field: leaps in, gathers light, strikes, leaves
    const land = 0.36, size = S.sA * 0.96, end = T3 + HIT + 0.75; if (t >= end) return; const go = seg(t, end - 0.37, end), x0 = S.dir > 0 ? -120 : G.W + 120; let x = S.bx, y = S.bg, sq = 0, lean = 0;
    if (t < land) { const k = t / land, pt = (z) => [mix(x0, S.bx, z), S.bg - sin(PI * z) * 210], P = curve(14, (s) => { const q = pt(max(0, k - 0.5 * (1 - s))); return [q[0], q[1] - size * 0.4]; }), m = pals(S)[1], g = (s) => s; [x, y] = pt(k); lean = -0.12; ribbon(c, P, 44, rgba(m.c2, 0.7), g); ribbon(c, P, 30, rgba(m.c, 0.9), g); ribbon(c, P, 11, m.c3, g); }
    else if (t < land + 0.3) { sq = 0.16 * sin(PI * seg(t, land, land + 0.16)); dust(c, S.bx, S.bg, seg(t, land, land + 0.3), 90, W, 8); }
    if (go > 0) y -= sin(PI * go * 0.5) * 120;
    const u = seg(t, T2, T3), v = seg(t, T3, T3 + 0.42); mon(c, S.b, x, y, size, { flip: S.dir > 0, t: 1 + t, alpha: 1 - go, squash: sq, lean, lum: S.lb, mark: S.mb, noShadow: false, groundY: S.bg, clip: t > T2 && v < 1 ? 'cast' : '', clipP: 0.46 * u + 0.5 * v });
  }
  function streams(c, t, S) { // each creature's light rises and they braid into one orb
    const k = seg(t, T2 - 0.05, T3), f = 1 - seg(t, T3, T3 + 0.1), [A, B] = pals(S), ox = S.mx, oy = S.my - 26;
    if (f > 0) {
      for (const [m, x, y, ph] of [[A, S.ax, S.ay, 0], [B, S.bx, S.bg - S.sA * 0.42, PI]]) { ell(c, x, y + S.sA * 0.42, 78 * eo(k), 21 * eo(k)); c.strokeStyle = rgba(m.c, f); c.lineWidth = 6; c.stroke(); for (let i = 0; i < 3; i++) { const u = eo(seg(k, i * 0.07, 0.55 + i * 0.1)), g = (s) => 0.3 + s * 0.7, P = curve(22, (s) => { const z = s * u, w = sin(PI * z) * (52 + i * 24), an = z * 7 + ph + i * 0.9 + t * 11; return [mix(x, ox, z) + cos(an) * w, mix(y, oy, z) + sin(an) * w * 0.7]; }); ribbon(c, P, 13 - i * 3, rgba(m.c2, 0.85 * f), g); ribbon(c, P, 9 - i * 2, rgba(m.c, f), g); ribbon(c, P, 3, rgba(W, f), (s) => s); } }
      const r = 54 * es(seg(k, 0.2, 1)) * (1 + 0.1 * sin(t * 50)); glow(c, ox, oy, r * 3.4, A.c, 0.8 * f); glow(c, ox, oy, r * 2.4, B.c, 0.8 * f); spiky(c, ox, oy, 9, r * 0.9, r * 1.6, t * 6, rgba(A.c, f), rgba(A.c2, f), 4); spiky(c, ox, oy, 7, r * 0.7, r * 1.3, -t * 8, rgba(B.c, f)); ell(c, ox, oy, r * 0.74, r * 0.74); c.fillStyle = rgba(W, f); c.fill();
    }
    const g = seg(t, T3, T3 + 0.2); if (g > 0 && g < 1) for (const [m, d] of [[A, -34], [B, 34]]) { const P = curve(16, (s) => { const z = mix(max(0, eo(g) - 0.45), eo(g), s); return [mix(ox, S.x, z), mix(oy, S.y, z) - sin(PI * z) * 60 + sin(z * 9 + d) * d * (1 - z)]; }); ribbon(c, P, 26 * (1 - g * 0.6), m.c2, (s) => s); ribbon(c, P, 18 * (1 - g * 0.6), m.c, (s) => s); ribbon(c, P, 7, W, (s) => s); }
  }
  const CUES = [[0, 'throw'], [0.36, 'hit'], [T1, 'open'], [T1 + 0.3, 'shake'], [T1 + 0.52, 'shake'], [T2, 'buff'], [T3, 'warp']];
  let cineT = null; // the running sequence, for the battle screen: {t, hit}
  function makeSeq(cast, from, to, opt) {
    const S = stage(cast, from, to), short = !!(opt && opt.short) || cast.seen >= 3, cut = short ? T2 - T1 : 0, w = (t) => (t > T1 ? t + cut : t), hit = T3 + HIT - cut, fin = FIN[S.pair.fin] || FIN.beam; let cue = 0;
    const layers = (c, z, front) => { c.save(); fin(c, z, S, front); c.restore(); c.save(); accent(c, z, S, front); c.restore(); };
    return {
      id: 'link', own: true, ranged: true, link: true, lead: T3 - cut, hit, end: T3 + LAST - cut, S,
      back(c, t0) { const t = w(t0); cineT = { t: t0, hit }; veil(c, '#060a20', 0.5 * min(cl(t / 0.2), cl((T3 + LAST - t) / 0.3))); if (t > T3) layers(c, t - T3, false); },
      draw(c, t0) {
        const t = w(t0), z = t - T3, f = z - HIT; if (!(opt && opt.mute)) while (cue < CUES.length && t >= CUES[cue][0]) { const q = CUES[cue++]; if (t - q[0] < 0.2) sfx(q[1]); }
        c.save(); mate(c, t, S); c.restore(); if (t >= T2 - 0.05 && t < T3 + 0.2) { c.save(); streams(c, t, S); c.restore(); }
        if (z > 0) layers(c, z, true);
        if (f >= 0 && f < 0.075) { // one drawn impact frame: rays and the target's outline
          c.save(); veil(c, S.p.c3, 1); for (let i = 0; i < 40; i++) { const a = i * TAU / 40 + H(i, 1) * 0.1, r = 150 + 90 * H(i, 2), b = 0.02 + 0.03 * H(i, 3); poly(c, [[S.x + cos(a) * r, S.y + sin(a) * r], [S.x + cos(a - b) * 1100, S.y + sin(a - b) * 1100], [S.x + cos(a + b) * 1100, S.y + sin(a + b) * 1100]], i % 3 ? INK : S.p.c2); }
          spiky(c, S.x, S.y, 15, 130, 215, 0.2, W, S.p.c, 9); if (S.foe) mon(c, S.foe, S.to.x, S.to.y, S.to.size, { flip: S.dir < 0, silhouette: true }); c.restore();
        } else if (f > 0 && f < 0.3) veil(c, S.p.c3, 0.55 * (1 - f / 0.3) ** 2);
        if (!short && t > T1 && t < T2) { c.save(); panel(c, t, S); c.restore(); }
      },
      shake(t0) { const t = w(t0) - T3 - HIT; if (t < -0.25 || t > 0.6) return null; const a = t < 0 ? 3 : 20 * (1 - t / 0.6) ** 2; return { x: sin(t * 83) * a, y: cos(t * 67) * a * 0.75, z: 1 + a / 280 }; },
    };
  }
  const make0 = G.MoveFx.make;
  G.MoveFx.make = function (id, el, cat, from, to) { return casts[id] ? makeSeq(casts[id], from, to) : make0.apply(this, arguments); };

  // ================================================================ battle screen
  const el = (...a) => G.ui.el(...a), CSS = `
#ui-layer-battle.lk-cine>*,#ui:has(#ui-layer-battle.lk-cine)>.layer>*{opacity:0!important;transition:opacity .16s;pointer-events:none!important} /* the signs of other layers (sky, rift) leave the picture as well */
.lk-row{display:flex;align-items:center;gap:8px;margin-top:5px;position:relative}.lk-row b{font-size:11px;color:#ffe680;white-space:nowrap}
.lk-bar{position:relative;flex:1;height:9px;border-radius:5px;background:rgba(255,255,255,.13);overflow:hidden}.lk-fill{height:100%;width:0;border-radius:5px;background:linear-gradient(90deg,#3fe3cf,#ffd451);transition:width .5s}
.lk-bar i{position:absolute;top:0;bottom:0;width:2px;background:rgba(9,16,38,.75)}.lk-row.full .lk-fill{background:#ffd451;animation:lkGlow .7s infinite alternate}@keyframes lkGlow{to{background:#fff6c8}}
.lk-got{position:absolute;right:0;top:-3px;display:flex;gap:4px;pointer-events:none}.lk-got span{font-size:11px;line-height:15px;padding:0 6px;border-radius:7px;background:#ffd451;color:#1a1400;font-weight:700;white-space:nowrap;animation:lkUp 1.8s both}@keyframes lkUp{0%{opacity:0;transform:translateY(8px)}15%{opacity:1;transform:none}80%{opacity:1}100%{opacity:0;transform:translateY(-8px)}}
.lk-foe .lk-fill{background:#e0607a}.lk-foe.full b{color:#ff9db0}.lk-foe.full .lk-fill{background:#ff4a6a}
.lk-go{position:absolute;right:408px;bottom:22px;width:134px;height:94px;border:0;padding:0;background:none;cursor:pointer;z-index:4;pointer-events:auto;animation:lkIn .35s cubic-bezier(.2,1.7,.5,1)}
.lk-go span{position:absolute;inset:0;clip-path:polygon(14% 0,100% 0,86% 100%,0 100%);display:grid;place-items:center;font:34px ${FONT};color:#2a1a4a;letter-spacing:4px;padding-left:4px;background:linear-gradient(90deg,var(--a) 0 50%,var(--b) 50%) bottom/100% 11px no-repeat,repeating-linear-gradient(112deg,#ffc02e 0 15px,#ffd451 15px 34px)}
.lk-tipb{position:absolute;right:378px;bottom:134px;width:212px;padding:9px 13px;border-radius:12px;background:#ffd451;color:#1a1400;font-size:14px;line-height:1.5;font-weight:700;z-index:4;pointer-events:none!important;animation:lkBob 1s infinite alternate ease-in-out}.lk-tipb::after{content:'';position:absolute;left:46%;bottom:-9px;border:solid transparent;border-width:10px 9px 0;border-top-color:#ffd451}@keyframes lkBob{to{transform:translateY(-6px)}}
.lk-go:hover span{color:#000;transform:scale(1.05)}.lk-go:focus-visible{outline:3px solid #fff}@keyframes lkIn{from{transform:scale(.3) rotate(-14deg);opacity:0}}
/* same place and size as the battle lists (js/battle_ui.js .bt-pop): both creatures stay in view while choosing */
.lk-pop{position:absolute!important;left:12px;right:12px;bottom:10px;height:118px;box-sizing:border-box;display:flex;gap:10px;padding:8px 10px!important;z-index:6;pointer-events:auto;background:rgba(8,14,34,.97)!important}
.lk-hd{position:absolute;left:14px;right:14px;bottom:100%;margin-bottom:3px;display:flex;align-items:flex-end;gap:8px;pointer-events:none}.lk-hd>*{border-radius:9px;background:rgba(8,14,34,.88);padding:2px 12px!important}.lk-pop h3{margin:0!important;font-size:16px;line-height:20px;white-space:nowrap;flex:none}.lk-pop .lk-tip{font-size:12.5px;line-height:18px;color:#dfe9f8;min-width:0}.lk-back{flex:0 0 66px;padding:0!important}
.lk-list{flex:1 1 auto;min-width:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:5px 7px;height:100%}
.lk-it{display:flex;gap:8px;align-items:center;min-width:0;min-height:0;overflow:hidden;text-align:left;font:inherit;color:inherit;padding:0 8px 0 6px;border-radius:12px;border:1.5px solid rgba(255,255,255,.12);border-left:7px solid var(--a);border-right:7px solid var(--b);background:rgba(255,255,255,.05);cursor:pointer}
.lk-it:hover,.lk-it:focus-visible{background:rgba(255,212,81,.15);outline:none}.lk-it[disabled]{opacity:.42;cursor:default}
.lk-it .tx{flex:1;min-width:0}.lk-it .n{font:18px ${FONT};color:#ffe89a;line-height:21px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lk-it .n small{font:12px "Noto Sans SC",sans-serif;color:#cfe0f5;margin-left:7px}.lk-it .d{font-size:12px;line-height:17px;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lk-list.few .lk-it .d{white-space:normal}.lk-list.few .lk-it .n small{display:block;margin:0;line-height:17px;overflow:hidden;text-overflow:ellipsis}
.lk-hint{font-size:11px;font-weight:700;padding:1px 6px;border-radius:6px;margin-left:8px;vertical-align:3px;font-family:"Noto Sans SC",sans-serif}.lk-hint.g{color:#1a1400;background:#ffe066}.lk-hint.b{background:rgba(150,165,190,.35)}
.lk-wrap{display:grid;grid-template-columns:448px minmax(0,1fr);gap:16px;font-size:13px}.lk-grid{display:grid;grid-template-columns:repeat(15,28px);gap:2px;align-content:start}
.lk-h{display:grid;place-items:center;width:28px;height:28px;border-radius:7px;font:16px ${FONT};color:#10142a}.lk-h.on{outline:2px solid #fff}
.lk-c{width:28px;height:28px;padding:0;border-radius:7px;border:1.5px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#8fa6c8;font:14px ${FONT};cursor:pointer;line-height:1}.lk-c.got{border-color:rgba(255,255,255,.55)}.lk-c.can{border:2px dashed #ffd451;color:#ffd451}.lk-c.no{display:grid;place-items:center;border-color:transparent;background:none;opacity:.35;cursor:default}
button.lk-c:hover{transform:scale(1.15)}.lk-c.on{outline:2.5px solid #ffd451}.lk-c:focus-visible{outline:2.5px solid #fff}
.lk-side{display:flex;flex-direction:column;gap:7px;min-width:0}.lk-side canvas.lk-view{width:100%;aspect-ratio:8/5;border-radius:12px;background:#0c1430;display:block}.lk-side .nm{font:27px ${FONT};color:#ffe89a;line-height:1.2}.lk-side p{margin:0!important;line-height:1.6}.lk-side .q{color:#a9cdf7}.lk-side .us{color:#ffd451}
.lk-lay{display:flex;gap:14px;align-items:center;margin-bottom:9px;font-size:13px}.lk-lay b{color:#ffe36e;font-size:16px}`;
  function style() { if (!document.getElementById('lk-style')) document.head.appendChild(el('style', { id: 'lk-style', text: CSS })); }
  const B = { b: null, row: null, foe: null, go: null, pop: null, pend: null, fast: false };
  const layer = () => document.getElementById('ui-layer-battle');
  const load = (sp) => { if (sp && G.spriteWhen) G.spriteWhen(sp, () => {}); };
  function bar(foe) {
    const fill = el('div', { class: 'lk-fill' }), r = el('div', { class: 'lk-row' + (foe ? ' lk-foe' : ''), title: foe ? LL('对手的联携槽，满了会先预告', 'The rival\'s Link Gauge. When full, a link is announced first') : LL('联携槽：换着花样出招、轮换伙伴、打中弱点都会涨；一直重复同一招涨得很慢', 'Link Gauge: fills when you vary moves, rotate partners and hit weak spots; repeating one move fills it slowly') }, [el('b', { text: LL('联携', 'Link') }), el('div', { class: 'lk-bar' }, [fill, ...[25, 50, 75].map((n) => el('i', { style: `left:${n}%` }))])]);
    r.set = (v) => { fill.style.width = G.clamp(v, 0, 100) + '%'; r.classList.toggle('full', v >= FULL); }; return r;
  }
  function mount() {
    const l = layer(), b = live; B.b = b && b.link ? b : null; B.row = B.foe = B.go = B.pop = B.pend = B.tip = null; B.fast = false; cineT = null; if (!l || !B.b) return; style();
    b.p.team.concat(b.f.team).forEach((m) => load(m.sp)); // the one on the bench may be called at any time
    const P = l.querySelector('.bt-plate.bt-p'), F = l.querySelector('.bt-plate.bt-f');
    if (P) { B.row = bar(false); P.appendChild(B.row); P.style.top = '330px'; B.row.set(b.link.p.g); }
    if (F && b.link.f.on) { B.foe = bar(true); F.appendChild(B.foe); B.foe.set(b.link.f.g); }
  }
  G.on('linkGauge', (d) => {
    if (!B.b || d.b !== B.b) return;
    if (B.row) { B.row.set(d.p); const g = d.got.filter((q) => q[1] > 0); if (g.length) { const n = el('div', { class: 'lk-got' }, g.map((q, i) => el('span', { text: `${q[0]} +${q[1]}`, style: `animation-delay:${i * 0.12}s` }))); B.row.appendChild(n); setTimeout(() => n.remove(), 2400); } }
    if (B.foe) { B.foe.set(d.f); B.foe.querySelector('b').textContent = d.arm ? LL(`将联携「${d.arm}」`, `Next: ${d.arm}`) : LL('联携', 'Link'); }
    
  });
  const menuOpen = () => { const l = layer(), m = l && l.querySelector('.bt-bottom:not(.wide) .bt-menu'); return !!(m && m.children.length === 4 && m.querySelector('.btn.primary')); };
  const shut = () => { if (B.pop) { B.pop.remove(); B.pop = null; } };
  function tick() {
    const l = layer(), b = B.b; if (!l || !b) return; const cine = !!cineT || !!B.hush; l.classList.toggle('lk-cine', cine); /* the closing effect keeps the whole screen */ const open = menuOpen(), on = !cine && open && canLink(b, 'p');
    if (on && !B.go) { const m = partners(b, 'p')[0].m, col = (x) => G.ELS[G.Battle.elsOf(x)[0]].color; B.go = el('button', { class: 'lk-go', 'aria-label': LL('联携（L）', 'Link (L)'), title: LL('联携（L）', 'Link (L)'), style: `--a:${col(b.p.mon)};--b:${col(m)}`, onclick: (ev) => { ev.stopPropagation(); press(); } }, [el('span', { text: LL('联携', 'Link') })]); l.appendChild(B.go); sfx('levelup'); if (!st().tut) { B.tip = el('div', { class: 'lk-tipb', text: LL('联携槽满了！叫一位后排伙伴，两只一起出手。', 'The Link Gauge is full! Call a partner from the back row and strike together.') }); l.appendChild(B.tip); } }
    if (!on && B.tip) { B.tip.remove(); B.tip = null; }
    if (!on && B.go) { B.go.remove(); B.go = null; } if (!open) shut();
  }
  function press() { const b = B.b; if (!b || !canLink(b, 'p')) return; st().tut = 1; if (B.tip) { B.tip.remove(); B.tip = null; } if (B.pop) { shut(); return; } const list = partners(b, 'p'); if (b.opts.linkDemo && list.length === 1) { fire(list[0].m); return; } sfx('open'); choose(b); }
  const powText = (p) => { const m = /multi:(\d)/.exec(p.fx); return LL(`威力 ${p.pow}${m ? '×' + m[1] : ''}`, `Power ${p.pow}${m ? '×' + m[1] : ''}`); };
  function choose(b) {
    const RULE = LL('占用这一回合；每位伙伴每场只应一次。伤害按两个系里更有利的那个算。', 'Uses this turn. Each partner answers once per battle. Damage uses the better of the two types.'), tip = el('div', { class: 'lk-tip', text: RULE }), hint = (e, text) => { for (const n of ['pointerenter', 'focus']) e.addEventListener(n, () => { tip.textContent = text; }); for (const n of ['pointerleave', 'blur']) e.addEventListener(n, () => { tip.textContent = RULE; }); return e; };
    const me = b.p.mon, foe = b.f.mon, rank = (m) => (m.hp <= 0 ? 2 : b.link.p.called.has(m.uid) ? 1 : 0), rows = b.p.team.filter((m) => m !== me).sort((p, q) => rank(p) - rank(q)).map((m) => {
      const p = pairFor(me.sp, m.sp), k = known(p.key) || p.side, called = b.link.p.called.has(m.uid), x = G.typeMult(bestEl(p, me, foe), G.Battle.elsOf(foe)), ea = elA(me.sp, p), eb = other(p, ea);
      const note = m.hp <= 0 ? LL('无法战斗', 'Can\'t Fight') : called ? LL('已应过', 'Called') : '', full = k ? LL(`${powText(p)}。${describe(p)}`, `${powText(p)}. ${describe(p)}`) : LL(`还没试过。${p.line}`, `Not tried yet. ${p.line}`);
      return hint(el('button', { class: 'lk-it', disabled: !(m.hp > 0 && !called), style: `--a:${G.ELS[ea].color};--b:${G.ELS[eb].color}`, onclick: (e) => { e.stopPropagation(); fire(m); } }, [G.ui.monIcon(m.sp, 40, { lum: !!m.lum, mark: G.markOf ? G.markOf(m.uid) : null }), el('div', { class: 'tx' }, [el('div', { class: 'n' }, [k ? p.name : LL('？？？', '???'), x > 1 ? el('span', { class: 'lk-hint g', text: LL('克制', 'Strong') }) : x < 1 ? el('span', { class: 'lk-hint b', text: LL('抵抗', 'Weak') }) : null, el('small', { text: `${G.monName(m)} ${note || 'Lv.' + m.lv}` })]), el('div', { class: 'd', text: full })])]), LL(`${elName(ea)}×${elName(eb)}「${k ? p.name : '？？？'}」${full}`, `${elName(ea)} × ${elName(eb)}, ${k ? p.name : '???'}: ${full}`));
    });
    B.pop = el('div', { class: 'panel lk-pop' }, [el('div', { class: 'lk-hd' }, [el('h3', { text: LL(`${G.monName(me)} 要叫谁？`, `Who should ${G.monName(me)} call?`) }), tip]), el('div', { class: 'lk-list' + (rows.length <= 3 ? ' few' : '') }, rows), el('button', { class: 'btn small lk-back', text: LL('返回', 'Back'), onclick: () => { sfx('close'); shut(); } })]);
    B.pop.addEventListener('pointerdown', (e) => e.stopPropagation()); layer().appendChild(B.pop);
  }
  // hand the link to the battle screen. battle_ui.js keeps its act() to itself, so its own move button is pressed and the turn wrapper swaps the action.
  function fire(m) {
    const l = layer(), b = B.b; if (!l || !b || !menuOpen() || !canLink(b, 'p')) return false; shut(); if (B.go) { B.go.remove(); B.go = null; }
    B.pend = m; l.querySelector('.bt-menu .btn.primary').click(); const mv = [...l.querySelectorAll('.bt-menu .bt-mv')].find((q) => !q.disabled); if (mv) mv.click(); B.pend = null; return true;
  }
  const scene = G.scenes && G.scenes.battle;
  if (scene) {
    const { enter, update, draw, key, exit, pointer } = scene;
    scene.enter = function (o) { live = null; enter.call(this, o); try { if (live) { const t = live.turn; live.turn = (a) => t(B.pend ? { t: 'link', mate: B.pend } : a); } mount(); } catch (e) { console.error(e); } };
    G.link.cine = () => !!cineT || !!B.hush; // the cut-in is on: other modules keep their own pictures off the screen
    scene.update = function (dt) { for (let i = cineT && B.fast ? 4 : 1; i > 0; i--) update.call(this, dt); try { tick(); } catch (e) { console.error(e); } if (!cineT) B.fast = false; };
    scene.draw = function (c) { cineT = null; draw.call(this, c); B.hush = !!cineT && cineT.t < cineT.hit + 0.85; if (cineT && cineT.t > cineT.hit + 0.05) cineT = null; };
    scene.pointer = function (type, x, y) { if (cineT) { if (type === 'down') B.fast = true; return; } pointer.call(this, type, x, y); }; // a click runs the sequence at four times the speed
    scene.key = function (e) { if (cineT) { if (e.key === ' ' || e.key === 'Enter') { B.fast = true; e.preventDefault(); } return; } if ((e.key === 'l' || e.key === 'L') && B.go && !G.ui.isBlocking()) { press(); return; } if (e.key === 'Escape' && B.pop) { sfx('close'); shut(); return; } key.call(this, e); };
    scene.exit = function () { exit.call(this); cineT = live = B.b = B.row = B.foe = B.go = B.pop = B.tip = null; };
  }

  // ================================================================ the book of links (ship)
  const inTeam = (p) => { const T = G.S.team; for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) if (pairFor(T[i].sp, T[j].sp).key === p.key) return [T[i], T[j]]; return null; };
  const sampleOf = (e, k) => { const own = G.S.team.concat(G.S.box || []).filter((m) => elsOf(m.sp)[0] === e)[k || 0]; return own ? own.sp : [`${e}_1c`, `${e}_2c`, `${e}_2b`].filter((s) => G.SPECIES[s])[k || 0]; };
  let raf = 0;
  function preview(cv, cast) { // the sequence again, small
    cancelAnimationFrame(raf); const c = cv.getContext('2d'), from = { x: 250, y: 430, size: 150 }, to = { x: 700, y: 300, size: 130 }, fx = cast && makeSeq(cast, from, to, { mute: true }), t0 = performance.now(); if (cast) [cast.a, cast.b, cast.foe].forEach(load);
    const loop = () => {
      if (!cv.isConnected) return; const t = (performance.now() - t0) / 1000, k = cv.width / 960; c.setTransform(k, 0, 0, k, 0, 0); const g = c.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, '#16235a'); g.addColorStop(0.55, '#2b3f7c'); g.addColorStop(0.56, '#1c3350'); g.addColorStop(1, '#0c1a30'); c.fillStyle = g; c.fillRect(0, 0, 960, 600);
      if (!fx) { c.fillStyle = 'rgba(255,255,255,.16)'; c.font = `230px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(LL('？', '?'), 480, 310); return; }
      const was = cineT; fx.back(c, t); mon(c, cast.foe, to.x, to.y, to.size, { t, noShadow: false }); mon(c, cast.a, from.x, from.y, from.size, { t, flip: true, lum: cast.la, noShadow: false }); fx.draw(c, t); cineT = was; if (t < fx.end + 0.2) raf = requestAnimationFrame(loop);
    }; loop();
  }
  function book(sel) {
    style(); const s = st(); s.met = 1; const cur = { p: sel || LIST.find((p) => known(p.key)) || LIST.find(inTeam) || LIST[0] }, grid = el('div', { class: 'lk-grid' }), side = el('div', { class: 'lk-side' }), top = el('div', { class: 'lk-lay' });
    const head = (e) => el('div', { class: 'lk-h' + (e === cur.p.main || e === cur.p.sec ? ' on' : ''), style: `background:${G.ELS[e].color}`, text: LL(elName(e), elName(e).slice(0, 2)), title: LL(elName(e) + '系', elName(e) + ' type') });
    const cell = (q, r) => {
      const x = pairOf(q, r), k = known(x.key); if (x.side) return el('div', { class: 'lk-c no', text: '·', title: LL(`${elName(q)}和${elName(r)}：并肩`, `${elName(q)} and ${elName(r)}: Side by Side`) });
      return el('button', { class: 'lk-c' + (k ? ' got' : inTeam(x) ? ' can' : '') + (x.key === cur.p.key ? ' on' : ''), title: k ? x.name : LL('未知', 'Unknown'), 'aria-label': LL(`${elName(q)}和${elName(r)}：${k ? x.name : '未知'}`, `${elName(q)} and ${elName(r)}: ${k ? x.name : 'unknown'}`), text: k ? '' : '?', style: k ? `background:linear-gradient(135deg,${G.ELS[x.main].color} 50%,${x.same ? '#fff' : G.ELS[x.sec].color} 50%)` : null, onclick: () => { cur.p = x; sfx('click'); render(); } });
    };
    function render() {
      const p = cur.p, k = known(p.key), us = inTeam(p), cv = el('canvas', { class: 'lk-view', width: 640, height: 400 });
      top.replaceChildren(el('span', {}, [LL('已记下 ', 'Recorded '), el('b', { text: `${found()} / ${LIST.length}` })]), el('span', { class: 'muted', text: LL('虚线框：现在的队伍里就有这一对。圆点：没有专属招式，会用「并肩」。', 'Dashed: a pair on your current team. Dot: no move of their own; they use Side by Side.') }));
      grid.replaceChildren(el('div'), ...ORDER.map(head)); ORDER.forEach((r, i) => { grid.appendChild(head(r)); ORDER.forEach((q, j) => grid.appendChild(j > i ? el('div') : cell(q, r))); });
      const cast = () => { const own = us && (elA(us[0].sp, p) === p.main ? us : [us[1], us[0]]), a = own ? own[0].sp : sampleOf(p.main, 0), b = own ? own[1].sp : sampleOf(p.sec, p.same ? 1 : 0); return { side: 'p', pair: p, a, b, la: own && own[0].lum, lb: own && own[1].lum, na: G.SPECIES[a].name, nb: G.SPECIES[b].name, foe: 'rock_2c', seen: 0 }; };
      side.replaceChildren(...[cv, el('div', { class: 'nm', text: k ? p.name : LL('？？？', '???') }), el('p', {}, [G.ui.elChip(p.main), ' × ', G.ui.elChip(p.sec), k ? LL(`　${powText(p)}　用过 ${s.seen[p.key]} 次`, `  ${powText(p)} · used ${s.seen[p.key]} time${s.seen[p.key] === 1 ? '' : 's'}`) : '']), el('p', { class: 'q', text: LL(`「${p.line}」`, `"${p.line}"`) }), k ? el('p', { text: describe(p) }) : el('p', { class: 'muted', text: LL('在战斗里试出来之后，这里会写上名字和效果。', 'Once you discover it in battle, its name and effects will be written here.') }), us ? el('p', { class: 'us', text: LL(`队伍里的 ${G.monName(us[0])} 和 ${G.monName(us[1])} 可以联携。`, `${G.monName(us[0])} and ${G.monName(us[1])} on your team can make this link.`) }) : null, k ? el('div', {}, [el('button', { class: 'btn small', text: LL('再看一遍', 'Watch Again'), onclick: () => preview(cv, cast()) })]) : null].filter(Boolean));
      requestAnimationFrame(() => preview(cv, k ? cast() : null));
    }
    render(); G.ui.modal({ title: LL('联携谱', 'Link Chart'), wide: true, body: el('div', {}, [top, el('div', { class: 'lk-wrap' }, [grid, side])]), onClose: () => { cancelAnimationFrame(raf); G.save(); } });
  }
  const AT = { x: 352, y: 514 };
  function drawTable(c, t, hot) { // a low table with two rings that turn through each other
    c.save(); c.translate(AT.x, AT.y); c.lineJoin = 'round'; ell(c, 0, 2, 50, 13); c.fillStyle = 'rgba(8,10,30,.35)'; c.fill(); c.beginPath(); c.moveTo(-40, -26); c.lineTo(-28, 0); c.quadraticCurveTo(0, 10, 28, 0); c.lineTo(40, -26); c.closePath(); c.fillStyle = '#2f4368'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke(); c.fillStyle = '#4a648f'; c.fillRect(-9, -20, 18, 18); ell(c, 0, -28, 42, 12); c.fillStyle = '#e9dcc0'; c.fill(); c.stroke(); ell(c, 0, -28, 31, 8); c.fillStyle = '#16284f'; c.fill(); c.stroke();
    const p = LIST[(Math.floor(t / 3) * 7) % LIST.length], a = G.ELS[p.main].color, b = G.ELS[p.sec].color, w = abs(cos(t * 1.1)) * 18 + 4; glow(c, 0, -62, hot ? 60 : 46, a, 0.55); for (const [s, m, rx] of [[-1, a, 23 - w * 0.5], [1, b, w]]) { c.strokeStyle = INK; c.lineWidth = 8; ell(c, s * 11, -62 + sin(t * 2 + s) * 2, rx, 21, s * 0.3); c.stroke(); c.strokeStyle = m; c.lineWidth = 4.6; c.stroke(); } c.restore();
  }
  function visit() { if (peek().met) { book(); return; } const who = LL('岑曜舰长', 'Captain Cassian'); G.ui.dialog([LL('桌上浮着两只圆环，转着转着就穿到了一起。', 'Two rings float above the table, turning and turning until one has passed through the other.'), { s: who, t: LL('双环台。老一辈说，光本来是一束。两只星灵站得近了，光自己会想起来。这上头记的就是那些招式。', 'The Twin-Ring Stand. The old hands say light was one beam to begin with. Stand two Lumens close together, and the light remembers by itself. The moves written on here are those.') }, { s: who, t: LL('打架别总使同一招。换着来，伙伴们看得起劲，联携槽就涨得快。满了就喊后排一声。', 'Don\'t keep throwing the same move in a fight. Mix it up. Your partners enjoy the show, and the Link Gauge fills faster. When it\'s full, give the back row a shout.') }, { s: who, t: LL('谁和谁搭会出什么，看它们的属性。谱上只留了一句提示，剩下的你自己试。', 'What a pair can do depends on their elements. The chart only leaves you a one-line hint. The rest you find out yourself.') }], { onDone: () => book() }); }
  G.shipExt = G.shipExt || [];
  G.shipExt.push((room) => (room === 'bridge' && G.S.started && opened() ? [{ id: 'lk_table', x: AT.x, y: AT.y, hw: 42, h: 90, label: LL('双环台', 'Twin-Ring Stand'), mark: peek().met ? null : '!', draw: (c, t, h) => drawTable(c, t, h), onClick: visit }] : []));
  if (G.addExtra) G.addExtra({ id: 'link', label: LL('联携', 'Link'), hint: LL('两只星灵一起出手的招式谱', 'Moves two Lumens make together'), open: () => (opened() ? visit() : G.ui.toast(LL('得到澜海星守护者的认可之后，伙伴们才学得会联携。', 'Your partners can learn to link once the guardian of Marea has acknowledged you.'))) });

  // ================================================================ recording
  // a battle with a full gauge: wait for the yellow 「联携」 button (G.link.ready()), one click plays the sequence. Uses a throwaway state and stops saving.
  function demo(spA, spB, foeSp, o) {
    o = o || {}; spA = spA || 'flame_1c'; spB = spB || 'star_1c'; foeSp = foeSp || 'rock_2c'; if (G.sceneName === 'battle') G.endBattle({ win: false, ran: true }); G.save = () => true;
    const S = (G.S = G.newState()); S.started = true; S.link = { g: 100, seen: {}, tut: 1, met: 1 }; ['ship_intro'].concat(o.flags || []).forEach((f) => { S.flags[f] = 1; });
    const mk = (sp, lv) => { const m = G.makeMon(sp, lv); m.iv = 25; m.nat = 'n0'; m.hp = G.statsOf(m).hp; return m; }; S.team = [mk(spA, 60), mk(spB, 60)];
    const P = Object.values(G.PLANETS).find((p) => p.id === o.place || p.el === elsOf(spA)[0]) || Object.values(G.PLANETS)[0];
    if (G.ui.clear) G.ui.clear(); [spA, spB, foeSp].forEach(load); if (G.sceneName !== 'ship') G.go('ship', { room: 'bridge' });
    G.startBattle({ kind: 'trainer', foes: [Object.assign(mk(foeSp, 68), { defMul: 1.8, atkMul: 0.35 })], name: LL('试演', 'Rehearsal'), canCatch: false, canRun: true, linkDemo: true, linkFirst: true, noPendant: true, backdrop: P.areas[P.areas.length - 1].backdrop });
  }
  Object.assign(G.link, { demo, book, makeSeq, FIN, sampleOf, battle: () => B.b, ready: () => !!B.go, cine: () => cineT, fire: () => { const b = B.b, l = b && partners(b, 'p'); return !!(l && l.length && fire(l[0].m)); } });
})();
