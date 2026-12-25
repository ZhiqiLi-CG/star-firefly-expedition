// 同行: the first creature of the team walks behind the pilot in every area, looks around, and helps. Each element gives it one
// field skill for matching spots (three or four per area, js data below); some spots need two skills in order, and every place
// has one hidden corner with a keepsake that leaves a trail behind the companion. Load after the other x_*.js modules.
// Nothing here is needed for the story and nothing raises a creature's stats.
// State: G.S.flags.fw_st (missing = not started) = { found:{spotId:1}, seen:{spotId:1}, keep:{pid:1}, used:{el:n}, bond:{uid:n},
//   sync:n, wear:pid, off:0|1, wild:{spotId:ms}, full:{pid:1}, day:{d, gift:n, eat:{uid:n}},
//   half:{spotId:steps done of a pair} }.   spotId = areaId + '#' + index
// For recording: G.follow.demo(planetId, areaId, speciesId, {auto, spot, step}) and G.follow.demoNook(planetId, speciesId).
(function () {
  'use strict';
  const G = window.G, TR = G.terrain, TAU = Math.PI * 2, clamp = G.clamp;
  const has = () => !!(G.S && G.S.flags && G.S.started);
  const EMPTY = { found: {}, seen: {}, keep: {}, used: {}, bond: {}, sync: 0, wear: '', off: 0, wild: {}, full: {}, day: {}, half: {}, ice: {} };
  const peek = () => (G.S && G.S.flags && G.S.flags.fw_st ? S() : EMPTY); // read only; does not start the state
  const S = () => {
    const f = G.S.flags, s = f.fw_st && typeof f.fw_st === 'object' ? f.fw_st : (f.fw_st = {});
    for (const k in EMPTY) if (s[k] == null || typeof s[k] !== typeof EMPTY[k]) s[k] = JSON.parse(JSON.stringify(EMPTY[k]));
    return s;
  };
  const commit = () => { G.save(); if (G.quests.evaluate) G.quests.evaluate(); if (G.hud.refresh) G.hud.refresh(); };
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* sound off */ } };
  const snd = (n, k) => { try { TR.snd(n, k); } catch (e) { /* sound off */ } };
  const world = () => (G.sceneName === 'world' && G.worldState ? G.worldState() : null);
  const hash = (s) => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const rnd = (seed) => { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const dist = (a, b, x, y) => Math.hypot(a - x, b - y);
  const later = (ms, fn) => setTimeout(() => { try { fn(); } catch (e) { console.error(e); } }, ms);

  // =====================================================================
  // field skills, one per element
  // =====================================================================
  const SKILL = {
    moss: { n: LL('催芽', 'Coax Sprouts'), c: '#7fd25c', d: LL('把睡着的藤叫醒，一口气开出花来。', 'Wakes a sleeping vine and gets it to flower all in one breath.'), w: LL('它用鼻尖碰了碰地上的枯藤，回头看你。', 'It touches the withered vine with the tip of its nose, then looks back at you.') },
    tide: { n: LL('引泉', 'Call Spring'), c: '#55c3f2', d: LL('唤起地下的水，让干掉的水盘重新喷涌。', 'Calls up water from underground, so a dry basin fills and flows again.'), w: LL('它把耳朵贴在石盘上，好像听见了底下的水。', 'It lays an ear on the stone basin, as if it can hear water underneath.') },
    flame: { n: LL('点灯', 'Light Lamps'), c: '#ff9446', d: LL('吐出一小团火，把冷掉的灯一盏一盏点亮。', 'Breathes out a small flame and relights cold lamps, one by one.'), w: LL('它盯着没点亮的灯，嘴角冒出一粒火星。', 'It stares at the unlit lamps. A spark slips from the corner of its mouth.') },
    bolt: { n: LL('唤电', 'Wake Current'), c: '#ffdc4a', d: LL('把电送进沉睡的机器，看它还记得什么。', 'Sends current into a sleeping machine, to see what it still remembers.'), w: LL('它身上的毛竖了起来，那台机器也跟着嗡了一声。', 'Its fur stands on end, and the machine gives a hum in return.') },
    rock: { n: LL('掘藏', 'Dig Up'), c: '#d0a468', d: LL('往下挖。土里总有东西在等人。', 'Digs down. There is always something in the soil, waiting for someone.'), w: LL('它在土包旁边刨了两下，停下来等你点头。', 'It scratches twice beside the mound, then stops and waits for your nod.') },
    gale: { n: LL('拨雾', 'Part Mist'), c: '#a5ecdb', d: LL('一阵长风，把挡路的雾吹到天边去。', 'One long gust blows the mist that\'s in the way clear over the horizon.'), w: LL('它朝着雾深深吸了一口气，又憋住了。', 'It takes a deep, deep breath, facing the mist, and holds it.') },
    star: { n: LL('连星', 'Link Stars'), c: '#c5a2ff', d: LL('把地上的星钉一颗颗送回天上，连成图。', 'Sends the star pegs on the ground back to the sky one at a time, and joins them into a picture.'), w: LL('它一动不动地看着地上的钉子，眼睛里也有七个亮点。', 'It gazes at the pegs in the ground without moving. There are seven bright points in its eyes, too.') },
    frost: { n: LL('凝桥', 'Ice Bridge'), c: '#a9e6ff', d: LL('让水面结成冰，走到水中央去。', 'Freezes the surface of the water, so you can walk out to the middle.'), w: LL('它在水边呵了一口气，水面立刻长出一小片霜。', 'It breathes on the water\'s edge, and a small patch of frost appears at once.') },
    brawl: { n: LL('震果', 'Shake Fruit'), c: '#f07a5c', d: LL('三记稳稳的撞击，树上的果子自己下来。', 'Three good solid bumps, and the fruit comes down by itself.'), w: LL('它绕着树走了一圈，在树干前摆好了架势。', 'It walks once around the tree, then squares up in front of the trunk.') },
    shade: { n: LL('潜影', 'Shadow Slip'), c: '#9a88dc', d: LL('融进影子，从窄缝里钻过去再回来。', 'Melts into the shadows, slips through a narrow crack, and comes back.'), w: LL('它的影子先伸进了石缝，自己还站在原地。', 'Its shadow has reached into the crack already. The rest of it is still standing here.') },
    gear: { n: LL('上弦', 'Wind Up'), c: '#b7c8d6', d: LL('给停住的机关上好发条，让它把曲子奏完。', 'Winds up a stopped mechanism so it can finish its tune.'), w: LL('它把脑袋歪过来，听了听机关里卡住的那一格。', 'It tilts its head and listens to the notch where the mechanism is stuck.') },
    venom: { n: LL('化棘', 'Melt Thorns'), c: '#cf6fc0', d: LL('用一点毒化开纠缠的刺，露出里面的东西。', 'A little poison dissolves the tangled thorns and shows what\'s inside.'), w: LL('它舔了舔那根最粗的刺，露出很满意的表情。', 'It licks the thickest thorn and looks very satisfied.') },
    chime: { n: LL('安歌', 'Soothing Song'), c: '#ffb0cc', d: LL('哼一支很软的曲子，让怕生的星灵安下心来。', 'Hums a very soft tune, to put a shy Lumen at ease.'), w: LL('它听见草窝里有很快的心跳，于是把声音放得很轻。', 'It hears a quick heartbeat in the grass, and makes its voice very small.') },
    plain: { n: LL('寻踪', 'Follow Trail'), c: '#ecd49c', d: LL('循着气味走完一串脚印，看看尽头是什么。', 'Follows a trail of prints by scent, to see what\'s at the end.'), w: LL('它低下头，鼻子贴着地面，尾巴一下子绷直了。', 'It puts its nose to the ground, and its tail goes straight as a rod.') },
  };
  const ELS = Object.keys(SKILL);
  const skillsOf = (sp) => { const e = (G.SPECIES[sp] || {}).el; return [].concat(e || []).filter((x) => SKILL[x]); };

  // =====================================================================
  // spots: [x, y, skill or 'first>second', name, what is found, hidden corner, pool of the area it lies in]
  // =====================================================================
  const RAW = {
    verda_1: [
      [880, 552, 'moss', LL('睡过头的藤拱', 'The Vine Arch That Overslept'), LL('花开的一瞬，一只蜜蜂才想起来自己是来上班的。', 'The moment the flowers opened, a bee remembered it was supposed to be at work.')],
      [770, 446, 'tide', LL('空水盘', 'The Empty Basin'), LL('水回来得很轻，先绕着盘沿走了一圈，像在认路。', 'The water comes back softly, and first goes once around the rim, as if finding its way.')],
      [226, 504, 'flame', LL('三盏降落灯', 'Three Landing Lamps'), LL('从前飞船靠它们认方向。现在，它们靠你认出自己。', 'Ships used to find their way by them. Now they have found themselves again by you.')],
      [328, 510, 'plain', LL('走失的脚印', 'The Stray Prints'), LL('脚印的主人绕了三个弯，只为了埋一颗它最喜欢的石子。', 'Whoever left these prints took three detours, all to bury a favorite pebble.')],
    ],
    verda_2: [
      [425, 508, 'frost', LL('泉心小岛', 'The Islet in the Spring'), LL('岛上只有一丛草。它从来没有被谁拜访过。', 'There is nothing on the island but a tuft of grass. No one has ever visited it before.'), 0, 'p'],
      [322, 408, 'brawl', LL('不肯松手的果树', 'The Tree That Won\'t Let Go'), LL('果子落了一地。树轻了，悄悄把腰直了起来。', 'Fruit all over the ground. The tree feels lighter, and quietly straightens its back.')],
      [166, 552, 'tide>moss', LL('渴了很久的种子', 'The Very Thirsty Seed'), LL('先给它一口水，再给它一点耐心。', 'First a drink of water. Then a little patience.')],
    ],
    verda_3: [
      [310, 498, 'rock', LL('土里的笑脸', 'The Smile in the Soil'), LL('它在底下笑了很多年，终于有人看见。', 'It has been smiling down there for years. Finally, someone has seen it.')],
      [772, 552, 'gale', LL('迷路的雾', 'The Mist That Lost Its Way'), LL('雾散以后才发现，风车一直在原地等风。', 'Once the mist was gone, there was the windmill, still waiting there for the wind.')],
      [418, 396, 'plain>moss', LL('古树的侧门', 'The Elder Tree\'s Side Door'), LL('气味停在一堵藤墙前。藤墙的后面，有风。', 'The scent stops at a wall of vines. Behind the vines, there is a breeze.'), 1],
    ],
    marea_1: [
      [166, 498, 'tide', LL('栈桥边的旧喷泉', 'The Old Fountain by the Pier'), LL('水柱里夹着一枚贝壳，又被轻轻放回了原处。', 'There was a seashell in the jet of water. It has been put gently back where it was.')],
      [844, 492, 'gale', LL('晾不干的雾', 'The Mist That Never Dries'), LL('雾一走，整座栈桥都亮堂了一点。', 'With the mist gone, the whole pier is a little brighter.')],
      [532, 492, 'plain', LL('螃蟹的横脚印', 'Sideways Crab Prints'), LL('一路横着走，走得理直气壮。', 'Sideways all the way, and entirely sure of itself.')],
    ],
    marea_2: [
      [420, 522, 'frost', LL('泻湖中央', 'The Middle of the Lagoon'), LL('冰面下，一群小鱼停下来，抬头看你的鞋底。', 'Under the ice, a school of small fish stops and looks up at the soles of your shoes.'), 0, 'b'],
      [160, 552, 'chime', LL('怕生的过客', 'The Shy Passerby'), LL('歌只唱了半段，它已经挪到了你的影子里。', 'The song is only half sung, and it has already moved into your shadow.')],
      [196, 424, 'rock>tide', LL('沙埋的水钟', 'The Water Clock in the Sand'), LL('挖出来是哑的，灌满水，它才开口报时。', 'Dug up, it said nothing. Filled with water, it told the time.')],
    ],
    marea_3: [
      [538, 432, 'flame', LL('夜滩三灯', 'Three Lamps on the Night Shore'), LL('灯亮以后，海也往前挪了一小步，想看清楚些。', 'With the lamps lit, the sea takes a small step forward for a better look.')],
      [124, 546, 'venom', LL('缠住沉锚的刺', 'Thorns Around the Sunken Anchor'), LL('刺化开了。锚叹了口气，它本来就没打算走。', 'The thorns dissolve. The anchor sighs. It never meant to leave anyway.')],
      [892, 444, 'moss>tide', LL('礁石后面的响声', 'The Sound Behind the Reef'), LL('海藤让开一道缝，缝里全是潮声。', 'The sea vines open a crack, and the crack is full of the sound of the tide.'), 1],
    ],
    pyra_1: [
      [268, 546, 'flame', LL('营地的冷灶', 'The Camp\'s Cold Stove'), LL('火一着，整个营地都闻到了三年前那顿饭。', 'The fire catches, and the whole camp smells a dinner from three years ago.')],
      [142, 528, 'rock', LL('灰堆底下', 'Under the Ash Heap'), LL('灰是热的，石像是凉的。它说这样正好。', 'The ash is hot and the statue is cool. It says that suits it nicely.')],
      [682, 420, 'brawl', LL('烤焦的果树', 'The Scorched Fruit Tree'), LL('皮焦里甜。落地的那几颗，已经自己熟了。', 'Charred outside, sweet inside. The ones on the ground have cooked themselves.')],
    ],
    pyra_2: [
      [316, 500, 'moss', LL('岩缝里的绿', 'Green in the Rock Crack'), LL('火山边上的第一抹绿，开得有点得意。', 'The first bit of green at the volcano\'s edge. It has flowered a little smugly.')],
      [532, 414, 'gear', LL('停住的报信鸟', 'The Stopped Herald Bird'), LL('发条一紧，它把六十年前的早安补上了。', 'A few turns of the spring, and it delivers a good morning sixty years late.')],
      [220, 558, 'gale>flame', LL('被烟藏起来的灯', 'The Lamps Hidden in Smoke'), LL('烟散了，灯才想起来自己原本是干什么的。', 'When the smoke cleared, the lamps remembered what they were for.')],
    ],
    pyra_3: [
      [82, 486, 'chime', LL('蜷在热石上的', 'Curled Up on the Hot Stone'), LL('它不是凶，是没听过这么软的声音。', 'It wasn\'t being fierce. It had just never heard so soft a sound.')],
      [202, 552, 'venom', LL('封住火口的荆棘', 'Thorns Across the Fire Vent'), LL('越烫的地方，刺长得越密。化开它，只要一点毒。', 'The hotter the place, the thicker the thorns. A little poison is all it takes.')],
      [874, 390, 'flame>tide', LL('一冷一热的石门', 'The Hot-and-Cold Stone Door'), LL('先烧红，再浇凉。石头也会吓一跳。', 'Heat it red, then pour on the cold. Even a stone can be startled.'), 1],
    ],
    volta_1: [
      [418, 492, 'bolt', LL('港口的旧投影', 'The Harbor\'s Old Projector'), LL('雪花点闪了两下，港口第一次看见了自己。', 'Two flickers of static, and the harbor sees itself for the first time.')],
      [748, 498, 'star', LL('领航员的星钉', 'The Navigator\'s Star Pegs'), LL('七颗钉子，刚好是回家的方向。', 'Seven pegs. They point exactly the way home.')],
      [326, 500, 'plain', LL('绕着铜塔的脚印', 'Prints Around the Copper Tower'), LL('每打一次雷，脚印就往左跳一步。', 'With every clap of thunder, the prints hop one step to the left.')],
    ],
    volta_2: [
      [850, 534, 'gear', LL('云里的八音匣', 'The Music Box in the Clouds'), LL('曲子缺了两个音，雷声正好补上。', 'The tune was missing two notes. The thunder filled them in.')],
      [322, 510, 'gale', LL('赖着不走的云', 'The Cloud That Wouldn\'t Leave'), LL('吹它三次，它才肯起身，还回头看了一眼。', 'It took three puffs to get it up, and even then it looked back.')],
      [454, 462, 'gale>bolt', LL('云遮住的信标', 'The Beacon Behind the Cloud'), LL('云一开，信标就急着把攒了很久的话全说完。', 'The moment the cloud parts, the beacon hurries to say everything it has been saving up.')],
    ],
    volta_3: [
      [424, 438, 'flame', LL('塔顶的守夜灯', 'Watch Lamps on the Spire'), LL('雷亮一瞬，灯亮一夜。', 'Lightning shines for a moment. A lamp shines all night.')],
      [154, 504, 'tide', LL('接雨的石盘', 'The Rain-Catching Basin'), LL('天上掉下来的水，也能重新往天上走一回。', 'Water that has fallen from the sky can also make the trip back up.')],
      [328, 498, 'bolt>tide', LL('避雷塔的暗格', 'The Lightning Tower\'s Secret Box'), LL('电走在前面，水跟在后面，锁自己松了口。', 'The current went first and the water followed. The lock let go by itself.'), 1],
    ],
    terron_1: [
      [796, 504, 'rock', LL('营地底下的邻居', 'The Neighbor Under the Camp'), LL('它在帐篷底下听了一整季的呼噜。', 'It has spent a whole season under the tent, listening to the snoring.')],
      [400, 546, 'brawl', LL('崖边的倔果树', 'The Stubborn Tree on the Cliff'), LL('它不是不给，是要你先开口。', 'It isn\'t refusing. It just wants you to ask first.')],
      [316, 546, 'moss', LL('干了一百年的藤', 'The Hundred-Year-Dry Vine'), LL('一百年没喝水的藤，开花只用了三秒。', 'A hundred years without water, and it took three seconds to flower.')],
    ],
    terron_2: [
      [298, 492, 'chime', LL('回声吓坏的小家伙', 'The One Scared by an Echo'), LL('它怕的是自己的回声。现在回声也唱起歌来了。', 'What scared it was its own echo. Now the echo is singing, too.')],
      [388, 480, 'shade', LL('峭壁的窄缝', 'The Narrow Crack in the Cliff'), LL('缝里比夜还黑，倒是收拾得很干净。', 'It is darker than night in there, but kept very tidy.')],
      [256, 414, 'rock>bolt', LL('矿工的广播柱', 'The Miners\' Loudspeaker'), LL('第一句话是：开饭了。', 'The first words out of it: Dinner\'s ready.')],
    ],
    terron_3: [
      [466, 498, 'plain', LL('石阶上的尘印', 'Dust Prints on the Stone Steps'), LL('它每天来这里坐一会儿，再原路回去。', 'It comes here every day, sits for a while, and goes back the same way.')],
      [892, 444, 'star', LL('守望者的星盘', 'The Watchman\'s Star Dial'), LL('千百年前的人，抬头看的也是这几颗。', 'A thousand years ago, people looked up at these same few stars.')],
      [550, 402, 'rock>flame', LL('壁画后的暗室', 'The Room Behind the Mural'), LL('灯一亮，画上的人像是都转过头来。', 'When the lamp comes on, the people in the painting all seem to turn their heads.'), 1],
    ],
    aeris_1: [
      [190, 522, 'gale', LL('码头的懒云', 'The Dock\'s Lazy Cloud'), LL('云被吹走的时候，伸了一个很长的懒腰。', 'As it was blown away, the cloud gave a long, long stretch.')],
      [148, 366, 'tide', LL('悬空的水盘', 'The Floating Basin'), LL('水往下落，风又把它托了回来。', 'The water falls, and the wind lifts it back up again.')],
      [652, 552, 'bolt', LL('旧航标', 'The Old Buoy'), LL('航标醒来第一件事，是向每一艘不在的船问好。', 'The first thing the buoy does on waking is greet every ship that isn\'t there.')],
    ],
    aeris_2: [
      [628, 462, 'moss', LL('挂在崖边的枯藤', 'The Dry Vine on the Cliff Edge'), LL('花朝着云海开，像在给谁招手。', 'The flowers open toward the sea of clouds, as if waving to someone.')],
      [208, 558, 'rock', LL('浮岛的压舱石', 'The Skyisle\'s Ballast Stone'), LL('岛没有飞走，多亏了它。', 'If the island hasn\'t flown away, this is the one to thank.')],
      [298, 462, 'gale>moss', LL('云后面的花门', 'The Flower Door Behind the Cloud'), LL('风来开窗，藤来开门。', 'The wind opens the window. The vine opens the door.')],
    ],
    aeris_3: [
      [844, 384, 'chime', LL('风里发抖的一团', 'The Bundle Shivering in the Wind'), LL('它把头埋在翅膀底下，直到听见有人哼歌。', 'It kept its head under its wing until it heard someone humming.')],
      [310, 540, 'frost', LL('天上的一汪水', 'A Pool in the Sky'), LL('离地三千丈，结了一层冰，照着更高的云。', 'Six miles up, it freezes over, and mirrors the clouds that are higher still.')],
      [202, 552, 'gale>bolt', LL('高天的铁匣', 'The Iron Casket on High'), LL('风吹开盖子，电点亮里面那一小片天。', 'The wind blows off the lid, and the current lights up the bit of sky inside.'), 1],
    ],
    nebula_1: [
      [292, 546, 'star', LL('渡口的七颗钉', 'Seven Pegs at the Crossing'), LL('钉子连成一艘船。渡口从此有船了。', 'The pegs join up into a boat. The crossing finally has one.')],
      [470, 382, 'frost', LL('浅湾里的孤岩', 'The Lone Rock in the Shallows'), LL('星光冻住的时候，会发出很细的一声。', 'When starlight freezes, it makes one very thin sound.'), 0, 's'],
      [670, 552, 'flame', LL('引渡人的灯', 'The Ferryman\'s Lamps'), LL('他们一直没有点，因为没有人问过。', 'They were never lit, because nobody ever asked.')],
    ],
    nebula_2: [
      [154, 546, 'shade', LL('镜子的背面', 'The Back of the Mirror'), LL('镜子的背面，也有一只伙伴在看你。', 'On the back of the mirror, there is a partner looking at you, too.')],
      [784, 444, 'gear', LL('数星星的机器', 'The Star-Counting Machine'), LL('它数到一半停了。现在接着数：三万零七。', 'It stopped halfway through the count. Now it goes on: thirty thousand and seven.')],
      [238, 552, 'star>flame', LL('星光点不着的灯', 'The Lamp Starlight Can\'t Light'), LL('星星递来了火种，火把它捧住了。', 'The stars passed down a spark, and the fire cupped it in both hands.')],
    ],
    nebula_3: [
      [460, 540, 'plain', LL('环上的脚印', 'Prints on the Ring'), LL('走了整整一圈，最后停在你站的地方。', 'They go all the way around and stop right where you are standing.')],
      [94, 552, 'venom', LL('缠着陨石的刺', 'Thorns on the Meteorite'), LL('刺上开过花。化开以后，只剩下香味。', 'The thorns once flowered. When they dissolve, only the scent is left.')],
      [226, 402, 'star>gale', LL('诞生之环的缺口', 'The Gap in the Ring of Birth'), LL('连上最后一颗星，风从缺口里吹了出来。', 'As the last star joins, a wind comes blowing out of the gap.'), 1],
    ],
    mire_1: [
      [274, 552, 'venom', LL('桩脚的老刺藤', 'The Old Thorns on the Piling'), LL('水寨的人绕了它二十年，都忘了可以不绕。', 'The villagers have walked around it for twenty years and forgotten they didn\'t have to.')],
      [658, 468, 'plain', LL('泥里的小圆印', 'Small Round Prints in the Mud'), LL('一只脚深，三只脚浅。它抱着什么东西。', 'One foot deep, three feet shallow. It was carrying something.')],
      [172, 492, 'gale', LL('贴着水面的瘴雾', 'The Vapor on the Water'), LL('雾底下原来有路。路也吓了一跳。', 'There was a path under the fog all along. The path was surprised as well.')],
    ],
    mire_2: [
      [754, 552, 'moss', LL('菌林里的枯拱', 'The Dry Arch in the Grove'), LL('蘑菇们往旁边让了让，给花腾地方。', 'The mushrooms shuffle aside to make room for the flowers.')],
      [250, 504, 'flame', LL('三只湿灯笼', 'Three Damp Lanterns'), LL('灯芯是潮的，火试了三回，一次也没有生气。', 'The wicks were wet. The fire tried three times, and never once lost its temper.')],
      [160, 498, 'venom>moss', LL('烂泥里的花苞', 'The Bud in the Mire'), LL('旧的烂掉，新的才有地方长。', 'The old has to rot away before the new has anywhere to grow.')],
    ],
    mire_3: [
      [374, 528, 'frost', LL('陨池里的铁疙瘩', 'The Iron Lump in the Meteor Pool'), LL('天上掉下来的东西，也会怕冷。', 'Even things that fall from the sky can feel the cold.'), 0, 'p'],
      [232, 546, 'brawl', LL('歪脖子浆果树', 'The Crooked Berry Tree'), LL('摇它一下，它把攒了整个雨季的果子都给你了。', 'One shake, and it gives you everything it saved up over the rainy season.')],
      [478, 438, 'venom>tide', LL('沉园的水闸', 'The Sluice of the Sunken Garden'), LL('锈化掉了，水醒了，园子慢慢浮上来一角。', 'The rust dissolves, the water wakes, and one corner of the garden slowly rises.'), 1],
    ],
    ferra_1: [
      [304, 480, 'gear', LL('站台的检票鸟', 'The Ticket Bird on the Platform'), LL('它给你的伙伴也打了一张票，座位是你的肩膀。', 'It punches a ticket for your partner, too. Seat: your shoulder.')],
      [418, 504, 'bolt', LL('熄掉的告示牌', 'The Dark Notice Board'), LL('告示牌亮了：欢迎回家。下面那行小字：晚点六十年。', 'The board lights up: Welcome home. In small print below: running sixty years late.')],
      [292, 558, 'rock', LL('货堆底下的石头', 'The Stone Under the Cargo'), LL('一座全是铁的站，只有它是从地上来的。', 'In a station made entirely of iron, it is the only one that came from the ground.')],
    ],
    ferra_2: [
      [550, 510, 'flame', LL('三座小炉灯', 'Three Little Stove Lamps'), LL('炉子记得每一双来烤过的手。', 'A stove remembers every pair of hands that ever warmed at it.')],
      [250, 546, 'venom', LL('咬死的锈藤', 'The Rust Vine\'s Tight Grip'), LL('锈也是一种睡着的样子。现在它醒了。', 'Rust is only another way of being asleep. Now it\'s awake.')],
      [742, 504, 'bolt>gear', LL('没有电的闹钟', 'The Alarm Clock with No Power'), LL('先给电，再上弦。它响了，隔着六十年。', 'Power first, then wind the spring. It rings, from sixty years away.')],
    ],
    ferra_3: [
      [154, 486, 'shade', LL('库门的影子', 'The Shadow of the Vault Door'), LL('门开不了。影子不归门管。', 'The door won\'t open. Shadows don\'t answer to doors.')],
      [514, 426, 'chime', LL('躲在箱子里的', 'The One Hiding in a Crate'), LL('它以为自己也是一件货。现在它知道不是。', 'It thought it was cargo as well. Now it knows it isn\'t.')],
      [268, 546, 'gear>flame', LL('千钥的第一把锁', 'The First Lock of a Thousand'), LL('转三圈，烤一烤。守库的人冬天就是这么开门的。', 'Three turns, then warm it up. That was how the vault keeper opened the door in winter.'), 1],
    ],
    glacia_1: [
      [874, 468, 'flame', LL('泊场的冻灯', 'The Berth\'s Frozen Lamps'), LL('火苗站在冰上，两边都很客气。', 'The flames stand on the ice, and both sides are very polite about it.')],
      [694, 504, 'star', LL('冰面上的星钉', 'Star Pegs in the Ice'), LL('白昼太长，星星只好先住在石头里。', 'The days are too long, so for now the stars are living in the stone.')],
      [376, 552, 'gale', LL('站着不动的雪雾', 'The Snow Mist That Stands Still'), LL('雪雾里有三架风车，一直以为自己是雪。', 'There were three windmills in the snow mist. They thought they were snow.')],
    ],
    glacia_2: [
      [238, 534, 'frost', LL('不结冰的温眼', 'The Warm Eye That Won\'t Freeze'), LL('整片冰原只有它不冻。今天破例，为你们。', 'In all this ice field, it alone never freezes. Today it makes an exception, for you two.')],
      [556, 498, 'brawl', LL('挂满冰壳的树', 'The Tree in a Shell of Ice'), LL('冰壳碎了一地，果子还是去年夏天的味道。', 'Broken ice everywhere. The fruit still tastes of last summer.')],
      [346, 450, 'flame>tide', LL('冻住的泉眼', 'The Frozen Spring'), LL('化开第一口，剩下的水自己就会走路。', 'Thaw the first mouthful, and the rest of the water can walk on its own.')],
    ],
    glacia_3: [
      [262, 558, 'moss', LL('冰堂里的藤', 'The Vine in the Ice Hall'), LL('冰底下压着春天，它只是没有听见有人叫。', 'Spring lay under the ice. It simply hadn\'t heard anyone call.')],
      [196, 510, 'gear', LL('冻僵的报时鸟', 'The Frozen Clock Bird'), LL('它报的是夏天的时辰。', 'It is telling summer time.')],
      [502, 396, 'frost>star', LL('冰堂最里面的那面墙', 'The Farthest Wall of the Ice Hall'), LL('霜花先开，星星照着霜花的样子排好。', 'The frost flowers opened first, and the stars lined up to match them.'), 1],
    ],
    umbra_1: [
      [286, 558, 'shade', LL('不属于任何人的影子', 'The Shadow That Is No One\'s'), LL('它跟着你的伙伴走了两步，又乖乖回去了。', 'It followed your partner for two steps, then went back like a good shadow.')],
      [388, 498, 'moss', LL('永远傍晚的藤', 'The Vine of Endless Dusk'), LL('它以为天快黑了，所以一直没有开。', 'It thought night was about to fall, so it never opened.')],
      [694, 462, 'bolt', LL('镇口的旧幻灯', 'The Town\'s Old Slide Projector'), LL('放出来的是正午。整条街的影子都短了一截。', 'It shows noon. Every shadow on the street gets a little shorter.')],
    ],
    umbra_2: [
      [376, 456, 'star', LL('玻璃林的星盘', 'The Glass Grove\'s Star Dial'), LL('黑玻璃里也有星星，只是方向是反的。', 'There are stars in black glass, too, only the other way around.')],
      [340, 552, 'tide', LL('没有倒影的水盘', 'The Basin with No Reflection'), LL('水满的时候，倒影也回来了。先是你，然后是它。', 'When it fills, the reflections come back. You first, then your partner.')],
      [796, 558, 'shade>flame', LL('影子守着的灯', 'The Lamp a Shadow Guards'), LL('影子让开了。它守的，原来就是这点光。', 'The shadow steps aside. This bit of light is what it was guarding all along.')],
    ],
    umbra_3: [
      [238, 552, 'chime', LL('怕光也怕黑的', 'Afraid of Light and of Dark'), LL('它在两边都待不住，于是待在了歌里。', 'It couldn\'t settle in either one, so it settled in the song.')],
      [310, 474, 'rock', LL('坑底的石像', 'The Statue in the Pit'), LL('石像背对着黑日，它是唯一不看的那个。', 'It stands with its back to the black sun, the only one not looking.')],
      [160, 474, 'shade>bolt', LL('黑日底下的门', 'The Door Under the Black Sun'), LL('影子去里面，把电闸推了上去。', 'The shadow went inside and pushed up the switch.'), 1],
    ],
    agon_1: [
      [160, 396, 'brawl', LL('第一棵沙包树', 'The First Punching Tree'), LL('练武的人都从它开始。它从来没有还过手。', 'Everyone who trains here starts with it. It has never once hit back.')],
      [280, 462, 'plain', LL('三百年的踏步印', 'Three Hundred Years of Steps'), LL('左三步，右三步，停。你的伙伴跟着走了一遍。', 'Three to the left, three to the right, stop. Your partner walks it through as well.')],
      [180, 522, 'tide', LL('洗伤口的水盘', 'The Basin for Washing Wounds'), LL('它见过的拳头，比谁都多。', 'It has seen more fists than anyone.')],
    ],
    agon_2: [
      [166, 522, 'rock', LL('垫擂台的石头', 'The Stone Under the Arena'), LL('它撑着擂台，从来没有上过场。', 'It holds the arena up, and has never once been in the ring.')],
      [720, 520, 'bolt', LL('计分的老灯柱', 'The Old Scoreboard Lamp'), LL('灯柱亮了。比分停在三百年前：平手。', 'The lamp lights up. The score stands where it did three hundred years ago: a draw.')],
      [292, 558, 'brawl>moss', LL('打不断的藤', 'The Vine No Blow Can Break'), LL('越打越结实。花是笑着开的。', 'The more it is hit, the tougher it gets. It flowers with a laugh.')],
    ],
    agon_3: [
      [352, 414, 'gale', LL('鼓声扬起的尘', 'Dust Raised by the Drums'), LL('尘土落定，风车还在替鼓声转圈。', 'The dust settles. The windmills are still turning for the drums.')],
      [336, 556, 'gear', LL('敲钟的小铁人', 'The Little Iron Bell-Ringer'), LL('它敲完最后一声，向空空的看台鞠了一躬。', 'After the last stroke, it bows to the empty stands.')],
      [244, 540, 'brawl>rock', LL('看台底下的空墙', 'The Hollow Wall Under the Stands'), LL('三拳之后，墙那边有人也敲了三下。', 'Three punches. Then, from the far side of the wall, three knocks back.'), 1],
    ],
    sona_1: [
      [502, 450, 'chime', LL('跟着跑调的', 'The One That Sings Off-Key'), LL('你们一起跑调，刚好就不算跑调。', 'Go off-key together, and it doesn\'t count as off-key.')],
      [778, 492, 'rock', LL('沙丘的骨头', 'The Bones of the Dune'), LL('沙丘唱歌的时候，它在底下打拍子。', 'When the dune sings, this is what keeps the beat underneath.')],
      [334, 546, 'shade', LL('桅杆石的影子', 'The Mast Rock\'s Shadow'), LL('影子是凉的。沙漠里最抢手的一块地方。', 'The shade is cool. It is the most wanted spot in the desert.')],
    ],
    sona_2: [
      [160, 522, 'tide', LL('听得见的水盘', 'The Basin You Can Hear'), LL('水声一出来，整条峡谷都安静了，在学。', 'At the sound of water, the whole canyon goes quiet. It is learning.')],
      [724, 516, 'venom', LL('堵住风管的刺', 'Thorns in the Wind Pipe'), LL('刺化了，风管打了个嗝，终于唱准了那个音。', 'The thorns dissolve, the pipe hiccups, and at last it gets that note right.')],
      [268, 540, 'gale>chime', LL('风沙里的歌手', 'The Singer in the Sandstorm'), LL('沙子停了，它才敢把剩下的半句唱完。', 'Not until the sand stopped did it dare to sing the other half.')],
    ],
    sona_3: [
      [280, 534, 'star', LL('玻璃坑的星钉', 'Star Pegs in the Glass Pit'), LL('星星连好了，坑底的玻璃里还有一份。', 'The stars are joined, and there is a second set in the glass at the bottom.')],
      [154, 480, 'frost', LL('会响的水洼', 'The Puddle That Rings'), LL('冻住的时候，它把最后一个音也冻在了里面。', 'When it froze, it froze its last note inside, too.')],
      [310, 456, 'chime>star', LL('沙海的耳朵', 'The Ear of the Sand Sea'), LL('先唱给它听，它才肯给你看它记下的星星。', 'Sing to it first. Then it will show you the stars it has written down.'), 1],
    ],
  };
  const HW = { moss: 42, tide: 36, flame: 56, bolt: 42, rock: 38, gale: 62, star: 42, brawl: 40, shade: 34, gear: 32, venom: 46, chime: 38, plain: 58, frost: 72 };
  const TALL = { moss: 84, tide: 62, flame: 54, bolt: 76, rock: 44, gale: 62, star: 30, brawl: 104, shade: 84, gear: 62, venom: 56, chime: 46, plain: 26, frost: 26 };
  const DUR = { moss: 3, tide: 3, flame: 3.2, bolt: 3, rock: 3, gale: 2.8, star: 3.4, frost: 3, brawl: 3, shade: 3.4, gear: 3.2, venom: 3, chime: 3.6, plain: 3.6 };
  const SPOTS = {}, BY = {}, PLACES = (G.allPlanets ? G.allPlanets() : G.PLANET_ORDER).filter((p) => RAW[p + '_1']);
  for (const aid in RAW) {
    const pid = aid.split('_')[0]; if (!G.PLANETS[pid]) continue;
    SPOTS[aid] = RAW[aid].map((r, i) => {
      const s = { id: aid + '#' + i, area: aid, pid, x: r[0], y: r[1], k: r[2].split('>'), n: r[3], line: r[4], nook: !!r[5], pool: r[6] || '', sd: hash(aid + i) };
      s.rx = 64; s.ry = 19;
      if (s.pool) { const l = TR.LAY[aid].liq.find((q) => q.id === s.pool); s.rx = l.rx; s.ry = l.ry; s.x = l.x; s.y = l.y; }
      s.hw = Math.max(...s.k.map((k) => HW[k])); return (BY[s.id] = s);
    });
  }
  const placeSpots = (pid) => [1, 2, 3].flatMap((i) => SPOTS[pid + '_' + i] || []);
  const NEED = 4; // finds in a place before its hidden corner can be noticed
  const demo = { on: false, found: {}, sp: '', lum: false, auto: false, all: false }; // recording: nothing is written to the save
  const found = (id) => (demo.on ? !!demo.found[id] : !!peek().found[id]);
  const count = (pid, nook) => placeSpots(pid).filter((s) => (nook || !s.nook) && peek().found[s.id]).length;
  const nookOpen = (pid) => demo.on || count(pid) >= NEED;
  const total = () => Object.keys(peek().found).filter((k) => BY[k]).length;

  // keepsakes: one per hidden corner; the one worn leaves a trail behind the companion
  const KEEP = {
    verda: [LL('会发芽的鞋带', 'Sprouting Shoelace'), LL('系上它的人，走过的地方会长出两片叶子，又很快缩回去。', 'Wherever its wearer walks, two leaves come up, then quickly pull back in.'), LL('嫩叶', 'young leaves')], marea: [LL('装着潮声的纽扣', 'Button of Tide-Song'), LL('贴近耳朵，能听见某一天傍晚退潮的声音。', 'Hold it to your ear, and you hear the tide going out on a certain evening.'), LL('气泡', 'bubbles')],
    pyra: [LL('不烫手的火种', 'Cool-Handed Ember'), LL('火山送给客人的火，只负责好看。', 'A volcano\'s gift to its guests. This fire is only here to look nice.'), LL('火星', 'sparks')], volta: [LL('打了结的闪电', 'Knotted Lightning'), LL('有人把一道闪电打了个结，它就再也没有劈下来。', 'Someone tied a knot in a bolt of lightning, and it never came down again.'), LL('电花', 'crackles')],
    terron: [LL('指甲大的山', 'Fingernail Mountain'), LL('一座真正的山，只是还小。底下压着一粒更小的帐篷。', 'A real mountain, just a young one. Under it there is an even smaller tent.'), LL('细沙', 'fine sand')], aeris: [LL('没落地的羽毛', 'Never-Landed Feather'), LL('松开手，它会停在原来的高度，等你。', 'Let go of it, and it stays at the same height, waiting for you.'), LL('羽毛', 'feathers')],
    nebula: [LL('掉队的小星', 'Straggler Star'), LL('它跑得慢，就干脆不追了，换了一个愿意等它的人。', 'It was slow, so it gave up the chase and found someone willing to wait for it.'), LL('星点', 'points of starlight')], mire: [LL('蘑菇的邮票', 'Mushroom Stamp'), LL('贴在哪里，哪里过几天就会收到一朵蘑菇。', 'Stick it anywhere, and in a few days a mushroom will be delivered there.'), LL('孢子', 'spores')],
    ferra: [LL('最后一颗螺丝', 'The Last Screw'), LL('全站拧完以后多出来的那一颗。没有它也不会散，可它还是一直在找位置。', 'The one left over when the whole station was finished. Nothing needs it, but it is still looking for its place.'), LL('小齿轮', 'little gears')], glacia: [LL('去年的第一片雪', 'Last Year\'s First Snow'), LL('一直没有化，因为一直有人记得。', 'It has never melted, because someone has always remembered it.'), LL('雪花', 'snowflakes')],
    agon: [LL('系歪的红绳', 'Crooked Red Cord'), LL('前代擂主第一次上场时系的，紧张得打错了结。', 'A former champion tied it on for a first bout, and was too nervous to get the knot right.'), LL('红绸', 'red silk')], umbra: [LL('借来的影子', 'Borrowed Shadow'), LL('借条上没有写归还日期。', 'There is no return date on the slip.'), LL('影丝', 'threads of shadow')], sona: [LL('半句歌', 'Half a Song'), LL('剩下的半句，要边走边想。', 'The other half you will have to think up as you walk.'), LL('音符', 'music notes')],
  };
  const LEAF = ['#4f9f3f', '#74c04c', '#a8dc6a'];

  // =====================================================================
  // drawing helpers
  // =====================================================================
  const INK = '#2a2440';
  const seg = (k, a, b) => clamp((k - a) / (b - a), 0, 1), io = (k) => k * k * (3 - 2 * k), out = (k) => 1 - (1 - k) * (1 - k);
  const pop = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2)); // overshoots a little
  const bell = (k) => Math.sin(clamp(k, 0, 1) * Math.PI);
  const lerp = (a, b, k) => a + (b - a) * k;
  const hx = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + [0, 1, 2].map((i) => Math.round(A[i] + (B[i] - A[i]) * clamp(k, 0, 1)).toString(16).padStart(2, '0')).join(''); };
  const rgba = (c, a) => { const v = hx(c); return `rgba(${v[0]},${v[1]},${v[2]},${clamp(a, 0, 1)})`; };
  const E = (c, x, y, a, b, r) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, a), Math.max(0.1, b == null ? a : b), r || 0, 0, TAU); };
  const P = (c, pts) => { c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); };
  const ink = (c, fill, w) => { c.fillStyle = fill; c.fill(); c.lineWidth = w == null ? 1.6 : w; c.strokeStyle = INK; c.stroke(); };
  const flat = (c, fill) => { c.fillStyle = fill; c.fill(); };
  const ln = (c, col, w, ...p) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const glow = (c, x, y, r, col, a, sy) => { if (a <= 0 || r <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y); c.scale(1, sy || 1); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(0.5, rgba(col, a * 0.42)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); };
  const shade = (c, x, y, a, b, al) => { E(c, x, y, a, b); flat(c, `rgba(8,10,30,${al == null ? 0.26 : al})`); };
  const leaf = (c, x, y, s, a, col) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(5, -6, 13, 0); c.quadraticCurveTo(5, 6, 0, 0); ink(c, col, 1.1 / Math.max(0.3, s)); c.restore(); };
  const flower = (c, x, y, r, col, a, k) => { if (k <= 0) return; c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k); for (let i = 0; i < 5; i++) { const q = (i / 5) * TAU; E(c, Math.cos(q) * r * 0.62, Math.sin(q) * r * 0.62, r * 0.52, r * 0.42, q); ink(c, col, 1.1); } E(c, 0, 0, r * 0.34); ink(c, '#ffd65a', 1); c.restore(); };
  const starShape = (c, x, y, r, a) => { c.beginPath(); for (let i = 0; i < 10; i++) { const q = (i / 10) * TAU - Math.PI / 2 + (a || 0), k = i % 2 ? r * 0.46 : r; c.lineTo(x + Math.cos(q) * k, y + Math.sin(q) * k); } c.closePath(); };
  const spark4 = (c, x, y, r, col, a) => { c.save(); c.globalAlpha *= a == null ? 1 : a; c.beginPath(); for (let i = 0; i < 8; i++) { const q = (i / 8) * TAU - Math.PI / 2, k = i % 2 ? r * 0.24 : r; c.lineTo(x + Math.cos(q) * k, y + Math.sin(q) * k); } c.closePath(); flat(c, col); c.restore(); };
  const cog = (c, x, y, r, a, col, n) => { n = n || 8; c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); for (let i = 0; i < n * 4; i++) { const q = (i / (n * 4)) * TAU, k = i % 4 < 2 ? r : r * 0.76; c.lineTo(Math.cos(q) * k, Math.sin(q) * k); } c.closePath(); ink(c, col, 1.3); E(c, 0, 0, r * 0.3); ink(c, '#3b4452', 1.1); c.restore(); };
  const note = (c, x, y, s, col, a) => { c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha *= a == null ? 1 : a; c.lineCap = 'round'; ln(c, INK, 4.4, [3, 0], [3, -12], [9, -9]); E(c, 0, 0, 4.6, 3.6, -0.4); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); ln(c, col, 2.2, [3, 0], [3, -12], [9, -9]); E(c, 0, 0, 4, 3, -0.4); flat(c, col); c.restore(); };
  const heart = (c, x, y, s, col, a) => { c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha *= a == null ? 1 : a; c.beginPath(); c.moveTo(0, 5); c.bezierCurveTo(-9, -2, -5, -9, 0, -4); c.bezierCurveTo(5, -9, 9, -2, 0, 5); ink(c, col, 1.3); c.restore(); };
  const fire = (c, x, y, h, t, sd) => { // three flat layers
    [['#f0562a', 1, 0.44], ['#ffa63a', 0.72, 0.32], ['#fff0a8', 0.42, 0.18]].forEach(([col, k, w], i) => { const hh = h * k * (1 + 0.1 * Math.sin(t * 11 + sd + i)), sw = Math.sin(t * 7 + sd * 2 + i) * h * 0.09; c.beginPath(); c.moveTo(x - h * w, y); c.bezierCurveTo(x - h * w * 1.25, y - hh * 0.5, x + sw - h * 0.06, y - hh * 0.62, x + sw, y - hh); c.bezierCurveTo(x + sw + h * 0.05, y - hh * 0.6, x + h * w * 1.25, y - hh * 0.5, x + h * w, y); c.quadraticCurveTo(x, y + h * 0.16, x - h * w, y); if (i === 0) ink(c, col, 1.4); else flat(c, col); });
  };
  const drop = (c, x, y, r, col, a) => { c.save(); c.globalAlpha *= a == null ? 1 : a; c.beginPath(); c.moveTo(x, y - r * 1.7); c.quadraticCurveTo(x + r * 1.2, y - r * 0.2, x + r * 0.8, y + r * 0.4); c.arc(x, y + r * 0.2, r * 0.85, 0.2, Math.PI - 0.2); c.quadraticCurveTo(x - r * 1.2, y - r * 0.2, x, y - r * 1.7); flat(c, col); c.restore(); };
  const zig = (c, x0, y0, x1, y1, amp, n, sd, col, w) => { const R = rnd(sd), p = [[x0, y0]]; for (let i = 1; i < n; i++) { const k = i / n; p.push([lerp(x0, x1, k) + (R() - 0.5) * amp, lerp(y0, y1, k) + (R() - 0.5) * amp]); } p.push([x1, y1]); c.lineJoin = 'round'; ln(c, rgba(col, 0.35), w * 3.2, ...p); ln(c, '#fffbe0', w, ...p); };

  // element icons, drawn in a circle of radius ~10; used on spots, in the cards and in the notebook
  const GLYPH = {
    moss(c) { c.beginPath(); c.moveTo(-6, 6); c.quadraticCurveTo(-7, -6, 7, -7); c.quadraticCurveTo(7, 6, -6, 6); c.fill(); ln(c, '#fff', 1.4, [-6, 6], [3, -3]); },
    tide(c) { drop(c, 0, 1.5, 5.6, c.fillStyle); }, flame(c) { c.beginPath(); c.moveTo(-5.5, 3); c.quadraticCurveTo(-6, -3, -1, -8); c.quadraticCurveTo(0, -4, 3, -5); c.quadraticCurveTo(8, 2, 3.5, 6.4); c.quadraticCurveTo(-3, 8, -5.5, 3); c.fill(); },
    bolt(c) { P(c, [[1.5, -8], [-6, 1.5], [-1, 1.5], [-2, 8], [6, -2], [1, -2]]); c.fill(); }, rock(c) { P(c, [[-8, 6], [-3, -6], [0.5, -1], [3, -4], [8, 6]]); c.fill(); },
    gale(c) { c.strokeStyle = c.fillStyle; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-7.5, -1); c.lineTo(2, -1); c.arc(2, -4, 3, Math.PI / 2, -Math.PI * 0.9, true); c.moveTo(-5, 3); c.lineTo(4.5, 3); c.arc(4.5, 5.4, 2.4, -Math.PI / 2, Math.PI * 0.8); c.stroke(); },
    star(c) { starShape(c, 0, 0.4, 7.8); c.fill(); }, frost(c) { c.strokeStyle = c.fillStyle; c.lineWidth = 2; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.save(); c.rotate((i * Math.PI) / 3); c.beginPath(); c.moveTo(0, -7.5); c.lineTo(0, 7.5); c.moveTo(-2.4, -6); c.lineTo(0, -3.8); c.lineTo(2.4, -6); c.moveTo(-2.4, 6); c.lineTo(0, 3.8); c.lineTo(2.4, 6); c.stroke(); c.restore(); } },
    brawl(c) { rr(c, -6.4, -4.8, 12.8, 10.6, 4); c.fill(); for (let i = -1; i < 2; i++) ln(c, '#fff', 1.3, [i * 3.2, -4.8], [i * 3.2, -0.4]); }, shade(c) { c.beginPath(); c.arc(-0.6, 0, 7.4, 0.7, TAU - 0.7); c.arc(3.2, 0, 5.4, TAU - 1.1, 1.1, true); c.fill(); },
    gear(c) { const f = c.fillStyle; c.beginPath(); for (let i = 0; i < 32; i++) { const q = (i / 32) * TAU, k = i % 4 < 2 ? 7.8 : 5.6; c.lineTo(Math.cos(q) * k, Math.sin(q) * k); } c.closePath(); c.fill(); E(c, 0, 0, 2.3); flat(c, '#fff'); c.fillStyle = f; }, venom(c) { E(c, -2, 2, 5); c.fill(); E(c, 4.4, -3.4, 3); c.fill(); E(c, -2.6, -5.6, 1.9); c.fill(); },
    chime(c) { c.strokeStyle = c.fillStyle; c.lineWidth = 2; ln(c, c.fillStyle, 2, [-2, 5], [-2, -6], [5.4, -7.4], [5.4, 3.4]); E(c, -4.2, 5, 2.8, 2.2); c.fill(); E(c, 3.2, 3.6, 2.8, 2.2); c.fill(); }, plain(c) { E(c, 0, 3, 4.4, 3.6); c.fill(); [[-5.4, -1.6], [-2, -5.2], [2, -5.2], [5.4, -1.6]].forEach((q) => { E(c, q[0], q[1], 1.9, 2.4); c.fill(); }); },
  };
  function icon(c, el, x, y, r, o) { // o: {off: grey, ring}
    o = o || {}; const col = o.off ? '#8d98b4' : SKILL[el].c;
    c.save(); c.translate(x, y); c.scale(r / 11, r / 11); c.lineJoin = c.lineCap = 'round';
    E(c, 0, 0, 11); c.fillStyle = o.off ? '#dfe5ef' : '#fffaf0'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = o.ring || INK; c.stroke();
    c.fillStyle = mix(col, '#1a1030', o.off ? 0.1 : 0.22); GLYPH[el](c); c.restore();
  }
  const iconEl = (el, size, o) => { const cv = G.ui.el('canvas', { width: size * 2, height: size * 2, style: `width:${size}px;height:${size}px;flex:none;vertical-align:middle` }), c = cv.getContext('2d'); icon(c, el, size, size, size - 2.5, o); return cv; };

  // =====================================================================
  // the things at the spots. draw(c, k, t, s): k = 0 untouched, 0..1 while the skill works, 1 afterwards; origin = ground centre;
  // s = { sd: seed, side: side the companion stands on (-1 / 1), P: palette of the area, pid, rx, ry, pool, beast }
  // =====================================================================
  const archPt = (w, h, u) => { // u 0..1 along the arch, left foot to right foot
    const L = u < 0.5, v = L ? u * 2 : 2 - u * 2, m = 1 - v, sx = L ? -1 : 1;
    return [sx * (m * m * m * w + 3 * m * m * v * (w + 7) + 3 * m * v * v * w * 0.62), -(3 * m * m * v * h * 0.72 + 3 * m * v * v * h + v * v * v * h) + 2 * (1 - v)];
  };
  const CONST = [ // seven points each, above the disc
    [[-44, -62], [-26, -84], [-6, -74], [12, -92], [30, -78], [46, -100], [26, -116]], [[-40, -96], [-22, -112], [0, -100], [22, -112], [40, -96], [14, -72], [-14, -72]],
    [[-46, -78], [-30, -98], [-10, -106], [14, -100], [34, -84], [10, -72], [-18, -70]], [[0, -124], [12, -100], [38, -96], [18, -80], [26, -58], [0, -72], [-26, -58]],
  ];
  const D = {
    moss(c, k, t, s) {
      const w = 36, h = 72, g = io(seg(k, 0.02, 0.5)), N = 40, pts = []; shade(c, 0, 2, 46, 8);
      for (let i = 0; i <= N; i++) pts.push(archPt(w, h, i / N));
      const pts2 = pts.map((q, i) => [q[0] * 0.9 + Math.sin(i * 0.9) * 4, q[1] * 0.93 + Math.cos(i * 0.9) * 2.5]);
      c.lineJoin = c.lineCap = 'round';
      ln(c, INK, 9.4, ...pts); ln(c, '#8c765c', 6.4, ...pts); ln(c, INK, 5, ...pts2); ln(c, '#ab9473', 2.6, ...pts2);
      if (g > 0) { // the green runs up from both feet and meets at the top
        const m = Math.floor((N / 2) * g); for (const q of [pts.slice(0, m + 1), pts.slice(N - m)]) if (q.length > 1) { ln(c, INK, 9.4, ...q); ln(c, '#4f9a45', 6.4, ...q); }
        for (const q of [pts2.slice(0, m + 1), pts2.slice(N - m)]) if (q.length > 1) { ln(c, INK, 5, ...q); ln(c, '#8fcf5e', 2.6, ...q); }
        if (g < 1) for (const q of [pts[m], pts[N - m]]) glow(c, q[0], q[1], 26, '#c8ff9a', 0.9);
      }
      for (let i = 0; i < 24; i++) { // leaves
        const u = (i + 0.5) / 24, at = Math.min(u, 1 - u) * 2, q = archPt(w + (i % 2 ? 4 : -4), h + (i % 2 ? 4 : -4), u), a = Math.atan2(q[1] + 34, q[0]) + (i % 2 ? 0 : Math.PI) + Math.sin(t * 1.6 + i) * 0.1, z = pop(seg(g, at * 0.92, at * 0.92 + 0.16));
        if (z > 0) leaf(c, q[0], q[1], z * (0.8 + (i % 3) * 0.16), a, LEAF[i % 3]); else if (k <= 0 && i % 6 === 2) leaf(c, q[0], q[1], 0.5, 1.4 + Math.sin(t + i) * 0.1, '#a58a62');
      }
      const F = s.P.flower;
      for (let i = 0; i < 9; i++) { const u = 0.08 + (i / 8) * 0.84, q = archPt(w, h, u); flower(c, q[0] + ((i * 7) % 5) - 2, q[1], 7.5 + (i % 3) * 1.6, F[i % F.length] === '#ffffff' ? '#ffd0e0' : F[i % F.length], i + Math.sin(t + i) * 0.08, pop(seg(k, 0.46 + Math.abs(i - 4) * 0.035, 0.62 + Math.abs(i - 4) * 0.035))); }
      const big = pop(seg(k, 0.66, 0.86)); if (big > 0) { for (let i = 0; i < 6; i++) { const q = (i / 6) * TAU + 0.3; leaf(c, Math.cos(q) * 8, -h + Math.sin(q) * 8, 1.2 * big, q, LEAF[1]); } flower(c, 0, -h, 16, '#ffb0c8', (1 - big) * 3 + Math.sin(t * 0.8) * 0.06, big); } else { E(c, 0, -h, 6.5, 8.5); ink(c, k > 0.4 ? '#8fcf5e' : '#9a856a', 1.4); }
      if (k > 0.66) for (let i = 0; i < 30; i++) { // burst of petals, then a slow fall that never quite stops
        const a = (i / 30) * TAU, q = k < 1 ? seg(k, 0.68, 1) : 1, sp = 40 + (i % 5) * 14; if (k < 1) { c.save(); c.globalAlpha *= 1 - q * q; E(c, Math.cos(a) * sp * out(q), -h + Math.sin(a) * sp * out(q) + q * q * 46, 4, 2.2, a + q * 5); flat(c, F[i % F.length]); c.restore(); }
        else if (i < 5) { const f = (t * 0.16 + i / 5) % 1; c.save(); c.globalAlpha *= bell(f) * 0.9; E(c, Math.sin(f * 7 + i * 2) * 26 + (i - 2) * 9, -h + f * 72, 3.6, 2, f * 8 + i); flat(c, F[i % F.length]); c.restore(); }
      }
    },
    tide(c, k, t, s) {
      const R = s.P.rock, on = seg(k, 0.14, 0.34), gey = bell(seg(k, 0.2, 0.62)), h = on * (24 + gey * 66 + Math.sin(t * 5) * 2); shade(c, 0, 4, 44, 9);
      if (on > 0) { E(c, 0, 4, 40 + on * 10 + Math.sin(t * 2) * 1.5, 9.5 + on * 2); flat(c, 'rgba(90,190,235,0.5)'); }
      P(c, [[-34, -13], [-26, 3], [26, 3], [34, -13]]); ink(c, R[1]); P(c, [[-34, -13], [-26, 3], [-10, 3], [-14, -13]]); flat(c, rgba(R[0], 0.35)); E(c, 0, -13, 36, 10.5); ink(c, R[2]); E(c, 0, -12.6, 30, 7.8); ink(c, mix(R[0], '#2a2440', 0.35), 1.2);
      if (on <= 0) { ln(c, INK, 1.2, [-18, -15], [-10, -11], [-13, -8]); ln(c, INK, 1.2, [10, -9], [17, -12], [22, -10]); leaf(c, 8, -12, 0.55, 0.4, '#a58a62'); }
      else { c.save(); E(c, 0, -12.6, 30, 7.8); c.clip(); c.fillStyle = '#3fa9dc'; c.fillRect(-32, -6 - on * 16, 64, 30); for (let i = 0; i < 3; i++) { const q = (t * 0.7 + i / 3) % 1; c.globalAlpha = (1 - q) * 0.8; E(c, 0, -12.6, 7 + q * 24, 2 + q * 6.4); c.strokeStyle = '#d8f6ff'; c.lineWidth = 1.6; c.stroke(); } c.restore(); }
      rr(c, -5, -40, 10, 28, 3); ink(c, R[1]); P(c, [[-15, -44], [-7, -36], [7, -36], [15, -44]]); ink(c, R[1]); E(c, 0, -44, 16, 4.8); ink(c, R[2]);
      if (on > 0) {
        E(c, 0, -44, 12.5, 3.2); flat(c, '#59c0ea');
        for (let i = 0; i < 12; i++) { // falling arcs from the upper bowl
          const a = (i / 12) * TAU + 0.26, rx = Math.cos(a) * 25, ry = Math.sin(a) * 7; if (Math.sin(a) < -0.85) continue; const pts = []; for (let j = 0; j <= 10; j++) { const q = j / 10; pts.push([Math.cos(a) * 13 + (rx - Math.cos(a) * 13) * q, -44 + ry * q * 0.8 - 9 * bell(q * 0.7) + 32 * q * q]); }
          c.save(); c.setLineDash([9, 4]); c.lineDashOffset = -t * 60 - i * 5; c.globalAlpha *= on; ln(c, '#eafaff', 3.4, ...pts); ln(c, '#7fd2f4', 1.7, ...pts); c.restore();
        }
        c.beginPath(); c.moveTo(-6, -44); c.quadraticCurveTo(-3, -44 - h * 0.7, -7 - gey * 9, -46 - h); c.quadraticCurveTo(0, -54 - h - gey * 10, 7 + gey * 9, -46 - h); c.quadraticCurveTo(3, -44 - h * 0.7, 6, -44); c.closePath(); ink(c, '#8fdcf8', 1.4); ln(c, '#f4fdff', 2, [0, -46], [Math.sin(t * 8), -50 - h * 0.9]);
        for (let i = 0; i < 26; i++) { const q = (t * 0.9 + i / 26) % 1, sp = (i % 2 ? 1 : -1) * (12 + (i % 7) * 8) * (0.35 + gey), y = -44 - h - 18 * (0.3 + gey) * bell(q * 0.8) + q * q * (h + 40); if (y < -4) drop(c, sp * q, y, 1.6 + (i % 3) * 0.6 + gey, i % 3 ? '#a4e4fb' : '#f2fcff', (0.35 + gey * 0.65) * (1 - q * 0.5)); }
        for (const [x, y, sd] of [[-17, -10, 0], [18, -10.5, 2]]) { const o = pop(seg(k, 0.6 + sd * 0.05, 0.84 + sd * 0.05)); if (o <= 0) continue; const yy = y + Math.sin(t * 2 + sd) * 0.8; E(c, x, yy + 2, 9 * o, 2.8 * o); ink(c, '#58ae57', 1.1); for (let i = -2; i < 3; i++) { c.save(); c.translate(x, yy); c.rotate(i * 0.5 * o); c.beginPath(); c.moveTo(0, 1); c.quadraticCurveTo(-4.4, -5, 0, -11 * o); c.quadraticCurveTo(4.4, -5, 0, 1); ink(c, i % 2 ? '#ffc2d8' : '#ff94b8', 1.1); c.restore(); } }
        const rb = seg(k, 0.55, 0.8) * (k < 1 ? 0.55 : 0.2); if (rb > 0) { c.save(); c.globalAlpha *= rb; ['#ff8f8a', '#ffd27a', '#9be88f', '#7fd2f4', '#b9a2f4'].forEach((q, i) => { c.beginPath(); c.arc(0, -16, 74 - i * 4.4, Math.PI * 1.08, Math.PI * 1.92); c.strokeStyle = q; c.lineWidth = 4.6; c.stroke(); }); c.restore(); }
      }
    },
    flame(c, k, t, s) {
      const xs = [[-44, 3], [0, -7], [44, 3]], ord = s.side > 0 ? [2, 1, 0] : [0, 1, 2], at = [0.12, 0.34, 0.56], lit = [0, 0, 0]; ord.forEach((l, i) => { lit[l] = seg(k, at[i], at[i] + 0.1); });
      const all = seg(k, 0.6, 0.85), sum = lit[0] + lit[1] + lit[2];
      if (sum > 0) { c.save(); c.scale(1, 0.34); const g = c.createRadialGradient(0, 0, 4, 0, 0, 124); g.addColorStop(0, `rgba(255,170,80,${0.16 * sum + 0.1 * all})`); g.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = g; c.fillRect(-130, -130, 260, 260); c.restore(); }
      [1, 0, 2].forEach((i) => {
        const [x, y] = xs[i], L = lit[i]; shade(c, x, y + 1, 15, 4.4); c.save(); c.translate(x, y); c.lineCap = 'round';
        for (const q of [-9, 9, 0]) { ln(c, INK, 4.6, [q, q ? 0 : 2], [q * 0.25, -20]); ln(c, '#6b6274', 2.4, [q, q ? 0 : 2], [q * 0.25, -20]); }
        P(c, [[-13, -31], [-8, -18], [8, -18], [13, -31]]); ink(c, mix('#565062', '#a8603c', L)); E(c, 0, -31, 13.4, 4.2); ink(c, mix('#3a3546', '#ffb04e', L), 1.4);
        if (L <= 0) { E(c, -3, -32, 4, 1.8); flat(c, '#6d6678'); E(c, 4, -31, 3.4, 1.6); flat(c, '#57506a'); if (k <= 0) { const q = (t * 0.22 + i * 0.4) % 1; c.globalAlpha *= bell(q) * 0.28; E(c, Math.sin(q * 6 + i) * 3, -36 - q * 20, 3 + q * 4); flat(c, '#cfd3e4'); } }
        else { const jump = 1 + bell(seg(k, at[ord.indexOf(i)], at[ord.indexOf(i)] + 0.24)) * 1.1 + bell(seg(k, 0.68, 0.92)) * 0.5; glow(c, 0, -46, 58 * L * (0.94 + 0.06 * Math.sin(t * 9 + i)), '#ff9a3c', 0.55); fire(c, 0, -30, 31 * pop(L) * jump, t, i * 2.1); }
        c.restore();
      });
      if (k > 0 && k < 0.6) { // the little flame hops from bowl to bowl
        const st = [s.side * 74, -24]; let from = st, to = null, q = 0; for (let i = 0; i < 3; i++) if (k < at[i]) { const a0 = i ? at[i - 1] : 0; q = (k - a0) / (at[i] - a0); from = i ? [xs[ord[i - 1]][0], xs[ord[i - 1]][1] - 34] : st; to = [xs[ord[i]][0], xs[ord[i]][1] - 34]; break; }
        if (to) { const x = lerp(from[0], to[0], q), y = lerp(from[1], to[1], q) - bell(q) * 46; for (let i = 6; i > 0; i--) { const p = clamp(q - i * 0.05, 0, 1); E(c, lerp(from[0], to[0], p), lerp(from[1], to[1], p) - bell(p) * 46, 7 - i); flat(c, `rgba(255,${150 + i * 10},70,${0.75 - i * 0.1})`); } glow(c, x, y, 40, '#ffb04e', 0.9); fire(c, x, y + 8, 22, t, 1); }
      }
      if (k > 0.6) for (let i = 0; i < 26; i++) { const sp = k < 1 ? 1 : 0.4, q = k < 1 ? seg(k, 0.6 + (i % 5) * 0.02, 1) : (t * 0.2 + i / 26) % 1; if (k >= 1 && i > 8) break; const x = -58 + ((i * 47) % 117) + Math.sin(t * 2 + i) * 5, y = -30 - q * (60 + (i % 6) * 14) * (0.5 + sp * 0.5); c.save(); c.globalAlpha *= bell(q) * 0.95; E(c, x, y, 1.6 + (i % 3) * 0.6); flat(c, i % 2 ? '#ffd27a' : '#ff9a4a'); c.restore(); }
    },
    bolt(c, k, t, s) {
      const on = seg(k, 0.12, 0.3), pr = pop(seg(k, 0.44, 0.72)), hot = k > 0 && k < 1, fl = Math.floor(t * 22); shade(c, 0, 3, 48, 9);
      for (const x of [-34, 34]) {
        rr(c, x - 10, -9, 20, 11, 3); ink(c, '#58627a'); rr(c, x - 3.5, -56, 7, 48, 2); ink(c, '#7d889e'); for (let i = 0; i < 5; i++) { rr(c, x - 9, -20 - i * 7.4, 18, 4.6, 2.2); ink(c, mix('#6d5a48', '#e0963a', on), 1.2); }
        if (on > 0) glow(c, x, -62, 34 * on, '#ffe35a', 0.7); E(c, x, -61, 7.4); ink(c, mix('#8b94a8', '#ffe46a', on)); if (!on) ln(c, INK, 1.1, [x - 3, -65], [x, -61], [x - 2, -58]);
      }
      P(c, [[-19, -8], [-13, 4], [13, 4], [19, -8]]); ink(c, '#4c566e'); E(c, 0, -8, 20, 6); ink(c, '#77839b'); E(c, 0, -8, 13, 3.6); ink(c, mix('#2f3850', '#9ff6ff', on), 1.1);
      if (k > 0 && k < 0.24) zig(c, s.side * 74, -24, s.side * 34, -61, 20, 7, fl, '#ffe35a', 2.6);
      if (hot && k > 0.18 && k < 0.86) { zig(c, -34, -61, 34, -61, 24, 9, fl, '#ffe35a', 2.6); if (fl % 2) zig(c, -34, -61, 34, -61, 40, 9, fl + 5, '#8fe6ff', 1.6); if (k > 0.34) { zig(c, -34, -61, 0, -10, 18, 6, fl + 9, '#ffe35a', 1.8); zig(c, 34, -61, 0, -10, 18, 6, fl + 3, '#ffe35a', 1.8); } }
      else if (k >= 1 && Math.sin(t * 1.3 + s.sd) > 0.94) zig(c, -34, -61, 34, -61, 16, 8, fl, '#ffe35a', 1.6);
      if (pr > 0) {
        const lift = -86 - pr * 6 + Math.sin(t * 1.4) * 2.5, r = 27 * pr; c.save(); c.globalAlpha *= k < 1 ? 1 : 0.86;
        const g = c.createLinearGradient(0, -10, 0, lift); g.addColorStop(0, 'rgba(150,246,255,0.62)'); g.addColorStop(1, 'rgba(150,246,255,0.05)'); P(c, [[-11, -9], [-r * 1.5, lift], [r * 1.5, lift], [11, -9]]); flat(c, g); glow(c, 0, lift, 62, '#7ff0ff', 0.4);
        c.save(); c.translate(0, lift); c.beginPath(); c.ellipse(0, 0, r * 1.62, r * 0.46, -0.2, Math.PI, TAU); c.strokeStyle = '#c8fbff'; c.lineWidth = 2; c.stroke(); c.restore();
        if (G.drawPlanetIcon) { c.save(); try { G.drawPlanetIcon(c, s.pid, 0, lift, r, t); } catch (e) { /* no icon */ } c.restore(); }
        c.save(); E(c, 0, lift, r * 1.04); c.clip(); c.fillStyle = 'rgba(160,250,255,0.17)'; c.fillRect(-40, lift - 40, 80, 80); c.fillStyle = 'rgba(215,255,255,0.28)'; for (let y = -34; y < 34; y += 5) c.fillRect(-40, lift + y + ((t * 9) % 5), 80, 1.2); c.restore();
        c.save(); c.translate(0, lift); c.beginPath(); c.ellipse(0, 0, r * 1.62, r * 0.46, -0.2, 0, Math.PI); c.strokeStyle = '#e8ffff'; c.lineWidth = 2.4; c.stroke(); for (let i = 0; i < 3; i++) { const a = t * 1.2 + i * 2.1; c.rotate(0); E(c, Math.cos(a) * r * 1.6, Math.sin(a) * r * 0.46 - Math.cos(a) * r * 0.3, 2.6); flat(c, '#ffffff'); } c.restore(); c.restore();
      }
    },
    rock(c, k, t, s) {
      const R = s.P.rock, dig = seg(k, 0, 0.5), up = pop(seg(k, 0.46, 0.8)), soil = mix(s.P.soil || '#7c6a43', '#5a4030', 0.35), jx = k > 0.4 && k < 0.8 ? Math.sin(t * 50) * 1.4 : 0; shade(c, 0, 3, 42, 9);
      E(c, 0, 1, 36, 9.5); ink(c, soil); E(c, 0, 0.4, 28, 6.4); flat(c, '#33232c');
      if (up > 0) { // what was waiting below
        c.save(); c.beginPath(); c.rect(-60, -120, 120, 122); c.clip(); c.translate(jx, (1 - up) * 66); const v = s.sd % 3, lit = seg(k, 0.76, 0.94), G1 = mix(R[0], SKILL.rock.c, 0.25 + lit * 0.75);
        if (v === 0) { rr(c, -21, -58, 42, 64, [19, 19, 6, 6]); ink(c, R[1], 1.8); rr(c, -21, -58, 13, 64, [15, 0, 0, 6]); flat(c, rgba(R[0], 0.4)); c.lineCap = 'round'; for (const q of [-8, 8]) { c.beginPath(); c.arc(q, -34, 4.4, Math.PI * 1.1, Math.PI * 1.9); c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke(); } c.beginPath(); c.arc(0, -27, 6.6, 0.25, Math.PI - 0.25); c.stroke(); for (const q of [-14, 14]) { E(c, q, -27, 3.6, 2.4); flat(c, rgba('#ff9a8a', 0.35 + lit * 0.5)); } starShape(c, 0, -47, 5.6); ink(c, G1, 1.1); }
        else if (v === 1) { [[0, -8, 24, 12], [2, -27, 18, 10.5], [-1, -43, 12.5, 8.5]].forEach((q, i) => { E(c, ...q); ink(c, R[1], 1.8); E(c, q[0] - q[2] * 0.34, q[1], q[2] * 0.42, q[3] * 0.7); flat(c, rgba(R[0], 0.3)); c.save(); c.globalAlpha *= 0.5 + lit * 0.5; ln(c, G1, 2.4, [q[0] - q[2] * 0.5, q[1] + 1], [q[0], q[1] + 3.4], [q[0] + q[2] * 0.5, q[1] + 1]); c.restore(); }); starShape(c, -1, -57, 6); ink(c, G1, 1.2); }
        else { c.beginPath(); c.moveTo(-25, 6); c.lineTo(-23, -34); c.quadraticCurveTo(-20, -60, 0, -61); c.quadraticCurveTo(20, -60, 23, -34); c.lineTo(25, 6); c.lineTo(13, 6); c.lineTo(12, -30); c.quadraticCurveTo(10, -45, 0, -46); c.quadraticCurveTo(-10, -45, -12, -30); c.lineTo(-13, 6); c.closePath(); ink(c, R[1], 1.8); const sw = Math.sin(t * 1.6) * 0.14; c.save(); c.translate(0, -46); c.rotate(sw); ln(c, INK, 1.6, [0, 0], [0, 12]); starShape(c, 0, 19, 7.4); ink(c, G1, 1.3); c.restore(); }
        if (lit > 0) glow(c, 0, -40, 46, '#ffd98a', 0.4 * (k < 1 ? 1 : 0.55 + 0.15 * Math.sin(t * 1.8))); c.restore();
      }
      const m = 1 - io(dig); // the mound goes down as it is dug away
      if (m > 0.02) { c.beginPath(); c.moveTo(-32, 2); c.quadraticCurveTo(-25, -20 * m, -7, -24 * m); c.quadraticCurveTo(7, -31 * m, 19, -17 * m); c.quadraticCurveTo(28, -10 * m, 32, 2); c.quadraticCurveTo(0, 11, -32, 2); ink(c, soil); c.beginPath(); c.moveTo(-24, 0); c.quadraticCurveTo(-18, -14 * m, -6, -18 * m); c.quadraticCurveTo(-12, -6 * m, -10, 3); c.closePath(); flat(c, 'rgba(255,240,210,0.16)'); P(c, [[1, -22 * m], [7, -33 * m], [15, -28 * m], [13, -15 * m]]); ink(c, R[2], 1.4); ln(c, INK, 1.1, [6, -27 * m], [10, -24 * m]); for (const q of [[-17, -6], [-3, -10], [20, -5]]) { E(c, q[0], q[1] * m, 2.8, 2); ink(c, R[1], 1); } }
      else { for (const q of [[-31, 1, 11, 5], [30, 2, 12, 5.4], [-15, 8, 11, 4], [17, 8.4, 11, 4]]) { E(c, ...q); ink(c, soil, 1.4); } }
      if (k > 0 && k < 0.86) for (let i = 0; i < 30; i++) { const q = (k * 5.2 + i / 30) % 1, a = -Math.PI / 2 + ((i * 37) % 100 / 100 - 0.5) * 1.9, v = 50 + (i % 6) * 13, big = k > 0.46 ? 1.25 : 1, x = Math.cos(a) * v * q * big, y = -8 + Math.sin(a) * v * q * 1.5 * big + 120 * q * q; if (y > 8) continue; c.save(); c.translate(x, y); c.rotate(q * 9 + i); rr(c, -3, -2.4, 6 + (i % 3), 5, 1.6); ink(c, i % 3 ? soil : R[1], 1); c.restore(); }
      if (k > 0.44 && k < 0.98) { const q = seg(k, 0.44, 0.98); for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; c.save(); c.globalAlpha *= (1 - q) * 0.75; E(c, Math.cos(a) * (26 + out(q) * 44), 2 - Math.sin(a) * 5 - q * 12, 11 + q * 9, 8 + q * 5); flat(c, mix(soil, '#ffffff', 0.55)); c.restore(); } }
    },
    gale(c, k, t, s) {
      const cl = io(seg(k, 0.1, 0.72)), dir = -s.side, sp = k <= 0 ? 0 : k < 1 ? 14 * bell(seg(k, 0.15, 1.4)) : 2.2; shade(c, 0, 4, 56, 10, 0.12);
      for (let i = 0; i < 6; i++) { E(c, -52 + i * 21, 6 + Math.sin(i * 1.3) * 5, 9.5, 4); ink(c, s.P.rock[2], 1.2); } // stepping stones
      [[-36, 0, 34, '#ff8f8a'], [6, -10, 44, '#ffd36a'], [42, 1, 36, '#7fd0f0']].forEach(([x, y, h, col], i) => { shade(c, x, y + 1, 8, 2.6); c.lineCap = 'round'; ln(c, INK, 4, [x, y], [x, y - h]); ln(c, '#c9a57a', 2, [x, y], [x, y - h]); c.save(); c.translate(x, y - h); c.rotate(t * sp * (i % 2 ? 1 : -1) + i + (k > 0 && k < 1 ? k * 20 : 0)); for (let j = 0; j < 4; j++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -15); c.quadraticCurveTo(12, -14, 10, -4); c.closePath(); ink(c, j % 2 ? '#fff6e4' : col, 1.3); } E(c, 0, 0, 2.6); ink(c, '#ffe9a0', 1); c.restore(); });
      if (k < 0.76) { // drifting fog, flat and layered
        const tint = mix('#e9f1f6', s.P.leaf[1], 0.16);
        for (let q = 0; q < 2; q++) for (let i = 0; i < 13; i++) { const R = ((i * 53 + s.sd) % 17) / 17, bx = -66 + (i / 12) * 132, by = -8 - (i % 3) * 13 * bell(0.12 + (i / 12) * 0.76) - R * 6 + (q ? 4 : 0), w = seg(cl, (0.5 + (bx * dir * -1) / 140) * 0.35, 0.7 + (i % 4) * 0.1), x = bx + Math.sin(t * 0.7 + i) * 4 + dir * w * w * 230, y = by + Math.cos(t * 0.6 + i * 2) * 2 - w * 46, r = (17 + R * 9) * (1 + w * 0.5); c.save(); c.globalAlpha *= (1 - w) * (q ? 0.95 : 0.9); E(c, x, y, r * (1 + w * 1.5) - (q ? 3 : 0), (r * 0.72 - (q ? 3 : 0)) * (1 - w * 0.3)); flat(c, q ? tint : mix(tint, '#52627e', 0.34)); c.restore(); }
      }
      if (k > 0.04 && k < 0.95) { c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const q = seg(k, 0.04 + i * 0.045, 0.42 + i * 0.06); if (q <= 0 || q >= 1) continue; const y = -8 - i * 9, x0 = s.side * 100, pts = []; for (let j = 0; j <= 14; j++) { const u = clamp(q * 1.35 - 0.35 + (j / 14) * 0.35, 0, 1); pts.push([x0 + dir * u * 250, y + Math.sin(u * 9 + i) * 7]); } c.save(); c.globalAlpha *= bell(q) * 0.9; ln(c, '#f4fffb', 3.4 - (i % 3) * 0.8, ...pts); if (i % 3 === 1) { const e = pts[14]; c.beginPath(); c.arc(e[0], e[1] - 8, 8, Math.PI / 2, -Math.PI * 0.7, dir > 0); c.strokeStyle = '#f4fffb'; c.lineWidth = 2.6; c.stroke(); } c.restore(); }
        for (let i = 0; i < 10; i++) { const q = (k * 2 + i / 10) % 1; c.save(); c.globalAlpha *= bell(q) * bell(k); leaf(c, s.side * 80 + dir * q * 210, -12 - ((i * 29) % 70) + Math.sin(q * 9 + i) * 8, 0.6, q * 12 + i, s.P.leaf[i % 3]); c.restore(); } }
    },
    star(c, k, t, s) {
      const R = s.P.rock, C = CONST[s.sd % 4], bob = k >= 1 ? Math.sin(t * 1.1) * 3 : 0; shade(c, 0, 3, 45, 10); E(c, 0, 0, 40, 12); ink(c, R[0]); E(c, 0, -3, 40, 12); ink(c, R[1]); E(c, 0, -3, 31, 8.6); ink(c, mix(R[0], '#1c1a4a', 0.65), 1.2);
      const base = (i) => { const a = (i / 7) * TAU + 0.5; return [Math.cos(a) * 22, -3 + Math.sin(a) * 5.8]; }, lift = (i) => io(seg(k, 0.06 + i * 0.055, 0.34 + i * 0.055)), at = (i) => { const a = base(i), q = lift(i); return [lerp(a[0], C[i][0], q) + Math.sin(q * Math.PI) * 14 * (i % 2 ? 1 : -1), lerp(a[1], C[i][1] - 6 + bob, q)]; };
      for (let i = 0; i < 7; i++) { const a = base(i); E(c, a[0], a[1], 2.8, 1.8); flat(c, k > 0 ? '#ffe9a8' : '#8b84b8'); if (k <= 0 && Math.sin(t * 2 + i * 1.7) > 0.8) spark4(c, a[0], a[1], 5, '#ffffff', 0.8); }
      if (k > 0) {
        const all = seg(k, 0.82, 0.96), nb = pop(seg(k, 0.02, 0.36)); c.save(); c.translate(0, -92 + bob); c.scale(nb, nb); const ng = c.createRadialGradient(0, 0, 6, 0, 0, 76); ng.addColorStop(0, 'rgba(30,22,84,0.92)'); ng.addColorStop(0.7, 'rgba(44,30,110,0.8)'); ng.addColorStop(1, 'rgba(70,50,150,0)'); c.save(); c.globalAlpha *= k < 1 ? 1 : 0.82; c.scale(1, 0.7); E(c, 0, 0, 76); flat(c, ng); c.restore(); for (let i = 0; i < 12; i++) { E(c, Math.cos(i * 2.4) * (14 + i * 4), Math.sin(i * 2.4) * (8 + i * 2.6), 0.8 + 0.5 * Math.sin(t * 3 + i)); flat(c, '#cfd8ff'); } c.restore(); c.save(); c.scale(1, 0.32); const g = c.createRadialGradient(0, 0, 2, 0, 0, 90); g.addColorStop(0, `rgba(190,160,255,${0.45 * seg(k, 0, 0.3)})`); g.addColorStop(1, 'rgba(150,120,255,0)'); c.fillStyle = g; c.fillRect(-90, -90, 180, 180); c.restore();
        if (all > 0) { P(c, C.map((q) => [q[0], q[1] - 6 + bob])); flat(c, `rgba(200,175,255,${all * (k < 1 ? 0.34 : 0.16)})`); glow(c, 0, -92, 90, '#b48cf0', all * (k < 1 ? 0.45 : 0.1)); }
        for (let i = 0; i < 7; i++) { const q = seg(k, 0.4 + i * 0.06, 0.47 + i * 0.06); if (q <= 0) continue; const a = at(i), b = at((i + 1) % 7), e = [lerp(a[0], b[0], q), lerp(a[1], b[1], q)]; c.lineCap = 'round'; ln(c, 'rgba(160,130,255,0.5)', 5.4, a, e); ln(c, '#fff6d8', 1.8, a, e); }
        for (let i = 0; i < 7; i++) { const a = at(i), q = lift(i); if (q <= 0) continue; if (q < 1) ln(c, 'rgba(255,240,180,0.5)', 2.4, base(i), a); const r = (6.4 + (i % 3) * 1.3) * (1 + 0.12 * Math.sin(t * 4 + i)) * (1 + bell(seg(k, 0.84, 1)) * 0.7); glow(c, a[0], a[1], r * 2.6, '#ffd98a', 0.42); starShape(c, a[0], a[1], r, t * 0.3 + i); ink(c, i % 2 ? '#fff3b8' : '#ffd76a', 1.3); }
        if (k < 1) for (let i = 0; i < 18; i++) { const q = (k * 2.2 + i / 18) % 1; spark4(c, -60 + ((i * 41) % 121), -10 - q * 120, 3 + (i % 3), '#efe4ff', bell(q) * 0.8); }
      }
    },
    frost(c, k, t, s) { // lies flat on the ground: people walk over it
      const rx = s.rx, ry = s.ry, own = !s.pool, ice = io(seg(k, 0.06, 0.78));
      if (own) { E(c, 0, 1, rx + 7, ry + 5); flat(c, mix(s.P.rim || '#8a7a4e', '#3a3040', 0.25)); E(c, 0, 0, rx + 3, ry + 2); flat(c, '#174a78'); E(c, 0, 2, rx + 1, ry); flat(c, '#3f9fd0'); c.save(); E(c, 0, 1, rx, ry); c.clip(); for (let i = 0; i < 4; i++) { const q = (t * 0.25 + i / 4) % 1; E(c, -20 + i * 14, 2 + i * 2, q * 40, q * 11); c.strokeStyle = `rgba(225,248,255,${0.6 * (1 - q)})`; c.lineWidth = 1.4; c.stroke(); } c.restore(); }
      if (ice > 0) {
        const X = s.side * rx, reach = ice * 2.15 * rx; c.save(); E(c, 0, 1, rx * 0.985, ry * 0.97); c.clip();
        c.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, r = reach * (1 + 0.05 * Math.sin(i * 5.3) + 0.04 * Math.sin(i * 2.1)); c.lineTo(X + Math.cos(a) * r, Math.sin(a) * r * (ry / rx) * 1.15); } c.closePath(); c.fillStyle = '#c9ecfb'; c.fill(); c.clip();
        const R = rnd(s.sd); for (let i = 0; i < 9; i++) { const x = (R() - 0.5) * rx * 1.9, y = (R() - 0.5) * ry * 1.8, w = 14 + R() * rx * 0.22; P(c, [[x - w, y], [x - w * 0.2, y - w * 0.2], [x + w, y - w * 0.06], [x + w * 0.4, y + w * 0.2]]); flat(c, i % 2 ? 'rgba(240,251,255,0.85)' : 'rgba(150,212,240,0.55)'); }
        c.lineCap = 'round'; for (let i = 0; i < 8; i++) { let x = (R() - 0.5) * rx * 1.7, y = (R() - 0.5) * ry * 1.6; const p = [[x, y]]; for (let j = 0; j < 4; j++) { x += (R() - 0.5) * 34; y += (R() - 0.5) * 11; p.push([x, y]); } ln(c, 'rgba(255,255,255,0.95)', 1.6, ...p); ln(c, 'rgba(90,160,205,0.5)', 0.8, ...p.map((q) => [q[0], q[1] + 1.6])); }
        c.restore(); c.save(); E(c, 0, 1, rx * 0.985, ry * 0.97); c.strokeStyle = `rgba(255,255,255,${0.9 * ice})`; c.lineWidth = 2.4; c.stroke(); c.restore();
        for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, x = Math.cos(a) * rx * 0.99, y = Math.sin(a) * ry * 0.98, q = pop(seg(ice, Math.hypot(x - X, y) / (2.2 * rx), Math.hypot(x - X, y) / (2.2 * rx) + 0.12)); if (q <= 0) continue; const h = (6 + ((i * 7) % 5) * 2.6) * q; P(c, [[x - 3.4, y + 1.5], [x - 0.5 + Math.cos(a) * 2, y - h], [x + 3.6, y + 1.5]]); ink(c, i % 2 ? '#eefaff' : '#a8def5', 1); }
        if (k < 1) for (let i = 0; i < 12; i++) { const x = X - s.side * reach * (0.92 + (i % 3) * 0.03), y = ((i / 11) - 0.5) * ry * 2; if (Math.abs(x) < rx && k < 0.8) { const h = 10 + ((i * 5) % 4) * 5; P(c, [[x - 4, y + 2], [x - s.side * 5, y - h], [x + 4, y + 2]]); ink(c, '#f4fdff', 1.1); } }
      }
      E(c, 0, 3, 29, 9); flat(c, own || s.pool ? 'rgba(20,60,90,0.35)' : '#000'); E(c, 0, 1, 27, 8.4); ink(c, s.P.rock[1], 1.4); E(c, 0, -1.4, 25, 7); ink(c, s.P.grass[2], 1.2); for (let i = 0; i < 7; i++) { const x = -18 + i * 6; ln(c, s.P.grass[i % 2 ? 3 : 1], 2, [x, -1], [x + Math.sin(t * 1.4 + i) * 1.6, -9 - (i % 3) * 2]); }
      ln(c, INK, 3.2, [-13, -2], [-13, -26]); ln(c, '#c9a57a', 1.5, [-13, -2], [-13, -26]); P(c, [[-13, -26], [2 + Math.sin(t * 3) * 1.6, -22], [-13, -17]]); ink(c, '#a9e6ff', 1.2);
    },
    brawl(c, k, t, s) {
      const L = s.P.leaf, hits = [0.14, 0.34, 0.54], F = s.P.flower[0], F2 = '#ffb43c'; let sh = 0; hits.forEach((h, i) => { const q = k < 1 ? k - h : -1; if (q > 0 && q < 0.3) sh += Math.sin(q * 90) * Math.exp(-q * 11) * (5 + i * 3); }); sh += Math.sin(t * 1.1 + s.sd) * 0.8; shade(c, 0, 3, 40, 9);
      c.beginPath(); c.moveTo(-13, 4); c.quadraticCurveTo(-5, -6, -6 + sh * 0.2, -46); c.lineTo(6 + sh * 0.2, -46); c.quadraticCurveTo(6, -8, 15, 4); c.quadraticCurveTo(0, 9, -13, 4); ink(c, s.P.trunk[1], 1.8); ln(c, rgba(INK, 0.5), 1.3, [-1, -12], [0, -26]); ln(c, rgba(INK, 0.5), 1.3, [4, -22], [3, -34]);
      const puff = [[-22, -62, 21], [21, -64, 22], [0, -52, 20], [-10, -82, 21], [13, -84, 19]]; for (const o of [2, 0]) puff.forEach((q) => { E(c, q[0] + sh * (1 + q[1] / -90), q[1] + Math.abs(sh) * 0.3, q[2] + o, (q[2] + o) * 0.9); flat(c, o ? INK : L[1]); }); puff.forEach((q) => { E(c, q[0] - 5 + sh * 1.6, q[1] - 6, q[2] * 0.62, q[2] * 0.46); flat(c, mix(L[1], L[2], 0.6)); });
      const fruit = (x, y, r, col, a) => { c.save(); c.translate(x, y); c.rotate(a || 0); E(c, 0, 0, r); ink(c, col, 1.4); E(c, -r * 0.3, 0.5, r * 0.45, r * 0.6); flat(c, 'rgba(255,255,255,0.22)'); ln(c, INK, 1.6, [0, -r], [1.4, -r - 3.4]); leaf(c, 1, -r - 2, 0.38, -0.4, LEAF[2]); c.restore(); };
      const pos = [[-30, -56], [28, -52], [-12, -46], [14, -74], [-20, -84], [6, -92], [33, -72], [-36, -70]];
      pos.forEach((q, i) => { const go = [0.16, 0.18, 0.36, 0.37, 0.38, 0.56, 0.57, 0.58][i], gold = i === 5, col = gold ? F2 : F, r = gold ? 9 : 6.6, keep = i === 3; if (k <= go || keep) { fruit(q[0] + sh * 1.8, q[1] + Math.abs(sh) * 0.4, r, col, sh * 0.05); return; }
        const u = k < 1 ? (k - go) * 3.2 : 9, gx = q[0] * 1.55 + (gold ? s.side * -26 : 0), gy = 6 + ((i * 5) % 9), H = gy - q[1], T1 = 0.42; let y, x; if (u < T1) { y = q[1] + H * (u / T1) ** 2; } else { const b = seg(u, T1, T1 + 0.4), b2 = seg(u, T1 + 0.4, T1 + 0.62); y = gy - bell(b) * H * 0.34 * (b < 1 ? 1 : 0) - bell(b2) * H * 0.1; } x = lerp(q[0], gx, seg(u, 0, T1 + 0.7)); if (y > gy - 14) shade(c, x, gy + r * 0.7, r, 2.4, 0.22); fruit(x, y - r * 0.2, r, col, seg(u, 0, 1.1) * (i % 2 ? 5 : -5)); if (gold && k > 0.86) { glow(c, x, y, 26, '#ffe08a', 0.7); spark4(c, x + 8, y - 9, 6 + Math.sin(t * 5) * 2, '#fffbe0'); } });
      hits.forEach((h, i) => { const q = seg(k, h, h + 0.13); if (q > 0 && q < 1) { const x = s.side * 9, y = -24; for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU + i; ln(c, '#fff3b8', 3 * (1 - q), [x + Math.cos(a) * (8 + q * 14), y + Math.sin(a) * (8 + q * 14)], [x + Math.cos(a) * (14 + q * 26), y + Math.sin(a) * (14 + q * 26)]); } } });
      if (k > 0.14 && k < 1) for (let i = 0; i < 22; i++) { const q = seg(k, 0.14 + (i % 3) * 0.2, 0.62 + (i % 3) * 0.2); if (q > 0 && q < 1) { c.save(); c.globalAlpha *= bell(q); leaf(c, -44 + ((i * 31) % 89) + Math.sin(q * 8 + i) * 9, -78 + ((i * 13) % 26) + q * 74, 0.62, q * 9 + i, L[i % 3]); c.restore(); } }
      if (k >= 1) for (let i = 0; i < 6; i++) { const q = puff[i % 5]; flower(c, q[0] + ((i * 11) % 19) - 9 + sh * 1.6, q[1] - 5 + ((i * 7) % 11), 5, '#fff2f6', i, 1); }
    },
    shade(c, k, t, s) {
      const R = s.P.rock, op = 0.18 + io(seg(k, 0.2, 0.38)) * 0.82, dk = mix(R[0], '#1a1530', 0.4); shade(c, 0, 3, 34, 8, 0.34); P(c, [[-30, 5], [-60, 13], [-20, 14], [22, 6]]); flat(c, 'rgba(12,8,30,0.22)');
      P(c, [[-27, 4], [-30, -34], [-22, -66], [-8, -80], [2, -78], [20, -70], [28, -40], [25, 4], [0, 8]]); ink(c, dk, 2); P(c, [[-27, 4], [-30, -34], [-22, -66], [-13, -73], [-17, -36], [-14, 5]]); flat(c, 'rgba(255,255,255,0.1)'); ln(c, INK, 1.3, [16, -66], [13, -50], [19, -38]); ln(c, INK, 1.3, [-20, -16], [-14, -22]);
      const w = 13 * op, sl = [[-1, -66], [w * 0.8, -48], [w, -26], [w * 0.7, -6], [0, 1], [-w * 0.75, -8], [-w, -30], [-w * 0.7, -50]]; c.save(); P(c, sl); ink(c, '#0c0820', 1.5); P(c, sl); c.clip();
      const g = c.createLinearGradient(0, -66, 0, 2); g.addColorStop(0, '#1c1244'); g.addColorStop(1, '#5a3aa0'); if (op > 0.3) { c.globalAlpha *= seg(op, 0.3, 0.9); c.fillStyle = g; c.fillRect(-20, -70, 40, 80); for (let i = 0; i < 9; i++) { E(c, -9 + ((i * 7) % 19), -60 + ((i * 17) % 56), 0.9 + 0.5 * Math.sin(t * 3 + i)); flat(c, '#efe6ff'); } } c.restore();
      const eye = bell(seg(k, 0.34, 0.8)); if (eye > 0.05) { const bl = Math.sin(t * 2.6) > 0.95 ? 0.15 : 1; for (const x of [-5, 5]) { glow(c, x, -38, 14, '#d8c4ff', 0.8 * eye); E(c, x, -38, 2.6 * eye, 3.8 * eye * bl); flat(c, '#fff8d8'); } }
      if (k > 0 && k < 1) { // the companion's shadow slides in and out again
        const inn = io(seg(k, 0.06, 0.26)), back = io(seg(k, 0.74, 0.92)), x = s.side * 58 * (1 - inn + back); if (inn < 1 || back > 0) { c.save(); c.globalAlpha *= 0.85; c.beginPath(); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, r = 1 + 0.12 * Math.sin(i * 2.6 + t * 8); c.lineTo(x + Math.cos(a) * 22 * r, 4 + Math.sin(a) * 6.4 * r); } c.closePath(); flat(c, '#160f2c'); for (const q of [-6, 6]) { E(c, x + q, 2.6, 2.2, 1.4); flat(c, '#fff8d8'); } c.restore(); }
        for (let i = 0; i < 14; i++) { const q = (k * 2.4 + i / 14) % 1; c.save(); c.globalAlpha *= bell(q) * bell(k) * 0.8; E(c, Math.sin(i * 2.3 + q * 4) * (10 + q * 30), -16 - ((i * 19) % 50) - q * 22, 3.6 - q * 2.4); flat(c, i % 2 ? '#7a5ac8' : '#2a1c52'); c.restore(); }
      }
      if (op > 0.5) glow(c, 0, -30, 46, '#8a5ce0', 0.32 * op + 0.06 * Math.sin(t * 2));
    },
    gear(c, k, t, s) {
      const run = seg(k, 0.1, 0.24), a = k <= 0 ? 0 : k < 1 ? k * 16 : t * 0.7, op = pop(seg(k, 0.42, 0.68)), rise = io(seg(k, 0.56, 0.78)), B1 = '#d2a24c', B2 = '#a9793a'; shade(c, 0, 3, 34, 8);
      cog(c, -27, -13, 13, a, mix('#7d8696', '#d99a4a', run), 9); cog(c, 27, -11, 10.5, -a * 1.24 + 0.2, mix('#7d8696', '#e0b45c', run), 8);
      rr(c, -20, -19, 40, 22, 4); ink(c, '#6d7f92', 1.8); rr(c, -20, -19, 40, 7, 4); ink(c, B1, 1.4); for (const x of [-12, 0, 12]) { E(c, x, -5.5, 3); ink(c, run > 0 ? '#ffe28a' : '#4c5868', 1.1); }
      c.save(); c.translate(23, -21); c.rotate(k > 0 && k < 0.45 ? k * 26 : 0); ln(c, INK, 5, [-4, 0], [7, 0]); ln(c, B1, 2.6, [-4, 0], [7, 0]); for (const y of [-5, 5]) { E(c, 9, y, 4.4, 4); ink(c, B1, 1.3); } c.restore();
      for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.62; c.save(); c.translate(x * 11, -19); c.rotate(x * (0.28 + op * 1.15)); c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(-10, -18, 0, -32); c.quadraticCurveTo(10, -18, 8, 0); c.closePath(); ink(c, i % 2 ? B2 : B1, 1.5); ln(c, 'rgba(255,244,200,0.55)', 1.4, [-3, -5], [-2, -20]); c.restore(); if (i === 1 && op > 0) glow(c, 0, -28, 40 * op, '#ffd87a', 0.55); }
      if (rise > 0) { // the clockwork bird
        const y = -22 - rise * 30 - bell(seg(k, 0.7, 1)) * 16 + (k >= 1 ? Math.sin(t * 2.2) * 1.6 : 0), fl = k < 1 ? Math.sin(t * 26) * 0.9 : Math.sin(t * 2.2) * 0.12 + 0.12; ln(c, INK, 4, [0, -20], [2, (y - 20) / 2], [0, y]); ln(c, '#b8c4d0', 2, [0, -20], [2, (y - 20) / 2], [0, y]); c.save(); c.translate(0, y);
        c.save(); c.translate(3, -9); c.rotate(-0.5 - fl); P(c, [[0, 0], [20, -12], [22, -2], [14, 5]]); ink(c, '#8fa3b5', 1.3); c.restore(); P(c, [[9, -5], [23, 2], [21, 8], [8, 1]]); ink(c, B2, 1.3); E(c, 0, -6, 12, 9.6, 0.15); ink(c, B1, 1.6); E(c, -8, -16, 7.4); ink(c, '#e4bd68', 1.5); P(c, [[-14, -17], [-22 - (k < 1 ? 2 * Math.abs(Math.sin(t * 9)) : 0), -14], [-14, -13]]); ink(c, '#f07f3c', 1.2); E(c, -10, -17.6, 2.2); ink(c, '#9ff0ff', 1); c.save(); c.translate(1, -9); c.rotate(-0.2 + fl); P(c, [[0, 0], [16, -15], [21, -5], [12, 6]]); ink(c, '#c3cfda', 1.4); c.restore(); cog(c, 2, -5, 4.6, a * 1.6, '#f0d890', 6); c.restore();
      }
      if (k > 0.55) for (let i = 0; i < 7; i++) { const q = k < 1 ? (seg(k, 0.55, 1) * 2 + i / 7) % 1 : (t * 0.2 + i / 7) % 1; if (k >= 1 && i > 1) break; note(c, (i % 2 ? 1 : -1) * (12 + q * 34 + i * 2), -46 - q * 46 + Math.sin(q * 7 + i) * 5, 0.85, ['#ffd87a', '#ff9fb8', '#9ff0ff'][i % 3], bell(q)); }
    },
    venom(c, k, t, s) {
      const m = io(seg(k, 0.12, 0.72)), rev = pop(seg(k, 0.5, 0.82)); shade(c, 0, 3, 50, 10); if (m > 0) { E(c, 0, 3, 50 * out(m), 11 * out(m)); ink(c, '#8fbf3c', 1.4); E(c, -4, 1.6, 36 * out(m), 7 * out(m)); flat(c, '#c4e868'); glow(c, 0, 0, 74 * m, '#c8f05a', k < 1 ? 0.55 : 0.26, 0.4); }
      const gw = 0.35 + rev * 0.65; for (const [x, y, h, r, col] of [[-15, -1, 24, 12, '#d070c4'], [14, 0, 20, 10, '#f09ad0'], [0, 1, 36, 16, '#b85ac0']]) { const z = gw; c.save(); c.translate(x, y); c.scale(z, z); rr(c, -3.4, -h, 6.8, h, 3); ink(c, '#f4e8d8', 1.4); c.beginPath(); c.moveTo(-r, -h + 2); c.quadraticCurveTo(-r, -h - r * 1.1, 0, -h - r * 1.1); c.quadraticCurveTo(r, -h - r * 1.1, r, -h + 2); c.quadraticCurveTo(0, -h + 6, -r, -h + 2); ink(c, k > 0.4 ? col : mix(col, '#4a3a58', 0.6), 1.6); for (const q of [[-0.5, -0.3], [0.1, -0.7], [0.5, -0.25]]) { E(c, q[0] * r, -h + q[1] * r, 2.2, 1.7); flat(c, k > 0.5 ? '#fff6c8' : 'rgba(255,246,200,0.3)'); } c.restore(); if (rev > 0) glow(c, x, y - h * z, 34 * rev, '#f0a0e4', 0.5); }
      if (m < 1) { // thorns sag, thin out and run off
        const T = [[[-46, 4], [-30, -44], [6, -52], [30, -16]], [[44, 4], [34, -40], [-4, -58], [-28, -18]], [[-36, 6], [-10, -30], [20, -36], [40, -30]], [[-20, 7], [-44, -26], [-20, -52], [14, -44]], [[26, 7], [8, -20], [-16, -28], [-42, -24]]];
        T.forEach((q, n) => { const w = clamp(m * 1.25 - n * 0.05, 0, 1), pt = (u) => { const v = 1 - u, f = (j) => v * v * v * q[0][j] + 3 * v * v * u * q[1][j] + 3 * v * u * u * q[2][j] + u * u * u * q[3][j]; return [f(0) + Math.sin(t * 1.2 + n + u * 5) * 0.8, lerp(f(1), 5, w * w * (0.4 + 0.6 * u))]; }, ps = []; for (let i = 0; i <= 14; i++) ps.push(pt(i / 14)); c.save(); c.globalAlpha *= 1 - w * w; c.lineCap = c.lineJoin = 'round'; const W = 7.4 * (1 - w * 0.55);
          for (let i = 1; i < 13; i += 2) { const a = ps[i], b = ps[i + 1], an = Math.atan2(b[1] - a[1], b[0] - a[0]) + (i % 4 === 1 ? -1.5 : 1.5), L = 10 * (1 - w); P(c, [[a[0] - Math.cos(an + 1.57) * 3, a[1] - Math.sin(an + 1.57) * 3], [a[0] + Math.cos(an) * L, a[1] + Math.sin(an) * L], [a[0] + Math.cos(an + 1.57) * 3, a[1] + Math.sin(an + 1.57) * 3]]); ink(c, mix('#6b5270', '#b8d85a', m), 1.2); }
          ln(c, INK, W + 3, ...ps); ln(c, mix(n % 2 ? '#4f3d5c' : '#5f4a66', '#a0c24a', m), W, ...ps); ln(c, 'rgba(255,255,255,0.14)', W * 0.3, ...ps.map((p) => [p[0], p[1] - W * 0.2])); if (w > 0.05 && w < 0.95) for (let i = 2; i < 14; i += 4) drop(c, ps[i][0], ps[i][1] + 5 + ((t * 40 + i * 9) % 16), 2.2, '#c4e868', 0.9); c.restore(); });
      }
      if (k > 0) for (let i = 0; i < 20; i++) { if (k >= 1 && i > 4) break; const q = k < 1 ? (k * 2.6 + i / 20) % 1 : (t * 0.24 + i / 5) % 1, r = 2.4 + (i % 4) * 1.4; c.save(); c.globalAlpha *= bell(q) * 0.95; E(c, -42 + ((i * 37) % 85) + Math.sin(q * 6 + i) * 5, 0 - q * (34 + (i % 5) * 13), r); c.fillStyle = i % 2 ? 'rgba(207,111,192,0.55)' : 'rgba(196,232,104,0.55)'; c.fill(); c.lineWidth = 1.3; c.strokeStyle = i % 2 ? '#f0b4e4' : '#ecffb0'; c.stroke(); c.restore(); }
    },
    chime(c, k, t, s) {
      const sp = s.beast, calm = io(seg(k, 0.42, 0.74)), gone = k >= 1, up = k <= 0 ? s.peek : lerp(s.peek, 1, seg(k, 0.3, 0.6)); shade(c, 0, 3, 36, 8); E(c, 0, 0, 32, 9.6); ink(c, '#6f5a3c'); E(c, 0, -1, 25, 6.6); flat(c, '#3a2c30');
      if (!gone && sp && G.drawCreature) { const shake = (1 - calm) * Math.sin(t * 46) * 1.5; c.save(); c.beginPath(); c.rect(-70, -120, 140, 122); c.clip(); const y = 2 + (1 - up) * 26 - Math.abs(Math.sin(seg(k, 0.74, 1) * Math.PI * 2)) * 10; G.drawCreature(c, sp, shake, y, 58 * (100 / Math.max(80, spH(sp))), { t: calm > 0.4 ? t : 0.01, noShadow: true, flip: s.side > 0, squash: (1 - calm) * 0.18 }); c.restore(); if (k <= 0 && up > 0.5) { ln(c, '#e8f6ff', 2, [-19, -40], [-23, -46]); ln(c, '#e8f6ff', 2, [-14, -45], [-15, -52]); } }
      c.lineCap = 'round'; for (let i = 0; i < 17; i++) { const x = -34 + i * 4.2, y = 2 + Math.sqrt(Math.max(0, 1 - (x / 34) ** 2)) * 8.4, h = 11 + ((i * 7) % 5) * 2; ln(c, INK, 4, [x, y], [x + Math.sin(t * 1.3 + i) * 1.4 + (i % 2 ? 2 : -2), y - h]); ln(c, [s.P.grass[1], s.P.grass[2], s.P.grass[3]][i % 3], 2.2, [x, y], [x + Math.sin(t * 1.3 + i) * 1.4 + (i % 2 ? 2 : -2), y - h]); }
      if (gone) for (let i = 0; i < 5; i++) flower(c, -26 + i * 13, 6 + bell(i / 4) * 4, 5, s.P.flower[i % 3], i, 1);
      if (k > 0 && k < 1) { // five lines of song from the companion to the nest, notes sliding along
        const x0 = s.side * 82, a = bell(seg(k, 0, 0.94)), L = seg(k, 0.02, 0.24), wav = (u, j) => [lerp(x0, 0, u) , -30 - bell(u) * 30 + Math.sin(u * 8 - t * 4) * 5 + (j - 2) * 5 * (0.5 + 0.5 * bell(u))]; for (let j = 0; j < 5; j++) { const p = []; for (let i = 0; i <= 24; i++) p.push(wav((i / 24) * L, j)); c.save(); c.globalAlpha *= a * 0.75; ln(c, j % 2 ? '#ffe0ea' : '#ffc0d4', 1.8, ...p); c.restore(); }
        for (let i = 0; i < 7; i++) { const u = (k * 2.1 + i / 7) % 1; if (u > L) continue; const q = wav(u, i % 5); note(c, q[0], q[1], 1.15, ['#ffd87a', '#ff9fc0', '#9ff0ff', '#c8a8ff'][i % 4], a * Math.min(1, bell(u) * 3)); }
        for (let i = 0; i < 3; i++) { const q = (k * 3 + i / 3) % 1; E(c, 0, -14, 20 + q * 52, 8 + q * 20); c.strokeStyle = `rgba(255,190,214,${(1 - q) * a * 0.8})`; c.lineWidth = 2.4; c.stroke(); } glow(c, 0, -20, 70, '#ffb0cc', 0.4 * a);
        if (k > 0.62) for (let i = 0; i < 5; i++) { const q = seg(k, 0.62 + i * 0.05, 0.9 + i * 0.02); heart(c, -18 + i * 9 + Math.sin(q * 6 + i) * 4, -46 - q * 34, 0.9 + (i % 2) * 0.35, '#ff8fb0', bell(q)); }
      }
    },
    plain(c, k, t, s) { // lies flat as well
      const d = s.side, X = (u) => d * (58 - u * 116), Y = (u) => Math.sin(u * 7) * 9 + 2, go = seg(k, 0.05, 0.62);
      for (let i = 0; i < 10; i++) { const u = i / 10, x = X(u), y = Y(u) + (i % 2 ? 3.4 : -3.4), on = k > 0 && go >= u, z = on ? 1 + bell(seg(go, u, u + 0.12)) * 0.8 : 1; if (on && k < 1) glow(c, x, y, 16, '#ffe08a', 0.55, 0.5); c.save(); c.translate(x, y); c.rotate(d * -0.1); c.scale(z, z * 0.62); c.globalAlpha *= on ? 1 : 0.5 + 0.18 * Math.sin(t * 2.4 - i * 0.7); const col = on ? '#ffd66a' : '#3d2f3c'; E(c, 0, 0, 5, 4.2); flat(c, col); for (const q of [[-5, -5.5], [0, -7.5], [5, -5.5]]) { E(c, q[0], q[1], 2.1, 2.5); flat(c, col); } c.restore(); }
      const ex = X(1), ey = Y(1), dig = seg(k, 0.6, 0.84), upk = pop(seg(k, 0.74, 0.92)), soil = mix(s.P.soil || '#7c6a43', '#5a4030', 0.35); E(c, ex, ey, 13, 5); ink(c, soil, 1.3); if (upk > 0) { c.save(); c.beginPath(); c.rect(ex - 30, ey - 60, 60, 61); c.clip(); c.translate(ex, ey + (1 - upk) * 34); ln(c, INK, 4, [0, 0], [0, -31]); ln(c, '#c9a57a', 2, [0, 0], [0, -31]); const wv = Math.sin(t * 4) * 2; c.beginPath(); c.moveTo(0, -31); c.quadraticCurveTo(9, -35 + wv, 19, -28 + wv); c.lineTo(14, -22 + wv); c.lineTo(19, -16 + wv); c.quadraticCurveTo(9, -20 + wv, 0, -15); c.closePath(); ink(c, '#ff8f6a', 1.4); c.restore(); E(c, ex, ey + 2, 14, 4.4); ink(c, soil, 1.3); }
      if (dig > 0 && dig < 1) for (let i = 0; i < 12; i++) { const q = (dig * 3 + i / 12) % 1, a = -Math.PI / 2 + (((i * 37) % 100) / 100 - 0.5) * 2; const x = ex + Math.cos(a) * 44 * q, y = ey + Math.sin(a) * 52 * q + 62 * q * q; if (y < ey + 6) { E(c, x, y, 2.6); ink(c, soil, 0.9); } }
    },
  };
  // the way into a hidden corner once it has been opened: a tall sliver of light
  function drawDoor(c, t, P, hov) {
    shade(c, 0, 3, 30, 7); glow(c, 0, -34, 78, P.spark || '#ffe98a', 0.5 + 0.08 * Math.sin(t * 2)); const arch = (w, h) => { c.beginPath(); c.moveTo(-w, 3); c.lineTo(-w, -h * 0.55); c.quadraticCurveTo(-w, -h, 0, -h); c.quadraticCurveTo(w, -h, w, -h * 0.55); c.lineTo(w, 3); c.closePath(); };
    arch(26, 82); ink(c, P.rock[1], 2); arch(17, 70); c.save(); const g = c.createLinearGradient(0, -70, 0, 3); g.addColorStop(0, '#fffbe4'); g.addColorStop(1, P.spark || '#ffe98a'); c.fillStyle = g; c.fill(); c.clip(); for (let i = 0; i < 5; i++) { const q = (t * 0.2 + i / 5) % 1; E(c, Math.sin(i * 2 + t) * 9, -q * 72, 2 + (i % 2)); flat(c, 'rgba(255,255,255,0.9)'); } c.restore(); arch(17, 70); c.lineWidth = hov ? 3 : 1.6; c.strokeStyle = hov ? '#fff' : INK; c.stroke(); starShape(c, 0, -80, 6.5, Math.sin(t) * 0.1); ink(c, '#ffd65a', 1.3);
    for (const x of [-26, 26]) for (let i = 0; i < 4; i++) leaf(c, x, -8 - i * 17, 0.7, x < 0 ? Math.PI + 0.5 - i * 0.2 : -0.5 + i * 0.2, P.leaf[i % 3]);
  }
  // the mark that is collected at every spot
  function drawStamp(c, x, y, el, t, k) {
    const b = Math.sin(t * 3) * 3; glow(c, x, y + b, 40, '#ffe9a0', 0.6 * k); c.save(); c.translate(x, y + b); c.scale(k * (1 + 0.04 * Math.sin(t * 5)), k); for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.beginPath(); c.arc(0, -12.6, 4.6, 0, TAU); flat(c, INK); } for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.beginPath(); c.arc(0, -12.6, 3.3, 0, TAU); flat(c, '#ffd65a'); } icon(c, el, 0, 0, 13); c.restore();
    for (let i = 0; i < 3; i++) { const a = t * 1.6 + i * 2.1; spark4(c, x + Math.cos(a) * 25 * k, y + b + Math.sin(a) * 15 * k, 4, '#fffbe0', 0.9 * k); }
  }

  // =====================================================================
  // the companion
  // =====================================================================
  const meta = (sp) => (G.SPRITE_META || {})[sp] || { span: 60, cy: 50, pitch: 0.14, bb: [0.1, 0.1, 0.9, 0.95] };
  const scaleOf = (sp) => { const s = G.SPECIES[sp]; return (s && s.look && s.look.scale) || 1; };
  const spH = (sp) => { const m = meta(sp); return (m.bb[3] - m.bb[1]) * m.span * 2 * scaleOf(sp); }; // drawn height at size 100
  const spW = (sp) => { const m = meta(sp); return (m.bb[2] - m.bb[0]) * m.span * 2 * scaleOf(sp); };
  const airOf = (sp) => { const m = meta(sp); return (m.span + m.cy * Math.cos(m.pitch || 0) - m.bb[3] * m.span * 2) * scaleOf(sp); }; // the sprite itself floats this high
  function bodyOf(sp) {
    const b = (G.SPECIES[sp] || {}).base || {}, fly = (TR.FLY[sp] || 0) > 0 || airOf(sp) > 12;
    const kind = fly ? 'fly' : TR.isSwim(sp) ? 'swim' : (b.def || 0) + (b.hp || 0) >= 170 && (b.spe || 60) <= 62 ? 'heavy' : (b.spe || 0) >= 95 ? 'quick' : 'walk';
    const h = spH(sp), size = clamp(68, 46 * 100 / h, 96 * 100 / h);
    return { kind, size, h: (h * size) / 100, w: (spW(sp) * size) / 100, alt: fly ? Math.max(0, Math.min(18, TR.FLY[sp] || 10) - (airOf(sp) * size) / 100) : 0 };
  }
  const lead = () => {
    if (demo.on) return demo.lead;
    if (!has() || peek().off) return null; const t = G.S.team; return t.find((m) => m.hp > 0) || t[0] || null;
  };
  const nameOf = (m) => m.nick || G.SPECIES[m.sp].name;
  const HEARTS = [3, 9, 18, 30, 45];
  const bondN = (uid) => (demo.on ? 9 : peek().bond[uid] || 0), hearts = (uid) => HEARTS.filter((v) => bondN(uid) >= v).length;
  const addBond = (uid, n) => { if (demo.on || !uid) return; const s = S(), a = hearts(uid); s.bond[uid] = (s.bond[uid] || 0) + n; if (hearts(uid) > a && R && R.pal) { emote('♥', 2.4); R.hearts = G.t; sfx('buff'); } };

  let R = null, iceArea = {}; // R: everything about the visit in progress; iceArea: pools frozen in a demo. In the game a frozen pool stays frozen: it is kept in the save, like the first half of a pair.
  const ice = (id) => !!iceArea[id] || (!demo.on && !!peek().ice[id]), stageOf = (s) => (found(s.id) ? s.k.length - 1 : Math.min(s.k.length - 1, (demo.on ? demo.step : peek().half[s.id]) || 0));
  G.on('enterArea', () => { iceArea = {}; });

  const inLiq = (T, x, y) => { let r = null; for (const l of T.liq) { const p = l.poly; let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; if (on) r = l; } return r; };
  const wet = (T, x, y) => { const l = inLiq(T, x, y); return !!(l && /water|ink/.test(l.t) && !T.nav.free(x, y)); };

  function newPal(st, m) {
    const b = bodyOf(m.sp), p = st.player, T = st.T, x = clamp(p.x - p.dir * 48, 24, 936), q = T.nav.nearest(x, p.y - 4, p);
    return Object.assign({ sp: m.sp, lum: m.lum, uid: m.uid, name: nameOf(m), x: q.x, y: q.y, dir: p.dir, trail: [], v: 0, step: 0, sq: 0, lean: 0, still: 0, next: 2, goal: null, em: null, talk: null, nap: 0, ph: hash(m.uid || m.sp) % 10, hop: 0, vis: 1, swim: 0, born: G.t }, b);
  }
  // a floating line that stays on the screen as a whole, also while it pops in at one and a half times its size
  const say = (x, y, str, col) => { const c = G.ctx; let w = str.length * 24; if (c) { c.save(); c.font = 'bold 24px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif'; w = c.measureText(str).width; c.restore(); } const h = Math.min(470, w * 0.75 + 10); G.fx.text(clamp(x, h, G.W - h), y, str, col); };
  const emote = (ch, s, el) => { if (R && R.pal) R.pal.em = { ch, el, t: G.t, s: s || 1.8 }; };
  const talk = (text, s) => { if (R && R.pal) R.pal.talk = { text, t: G.t, s: s || 2.2 + text.length * LL(0.09, 0.04) }; };
  const puff = (x, y, col, n) => { if (!R) return; for (let i = 0; i < (n || 8); i++) { const a = Math.random() * TAU, v = 20 + Math.random() * 40; R.parts.push({ k: 'puff', x, y: y - 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.4 - 12, r: 3 + Math.random() * 5, t: 0, s: 0.5 + Math.random() * 0.3, c: col || '#e8e0d0' }); } };
  const sparks = (x, y, col, n) => { if (!R) return; for (let i = 0; i < (n || 12); i++) { const a = Math.random() * TAU, v = 50 + Math.random() * 110; R.parts.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, r: 3 + Math.random() * 4, t: 0, s: 0.6 + Math.random() * 0.5, c: col || '#ffe9a0', g: 90 }); } };

  const TRAIL = { // what a worn keepsake leaves behind; drawn at the origin, q = age 0..1
    verda(c, q, i) { const h = bell(Math.min(1, q * 1.15)); ln(c, '#4f9f3f', 1.6, [0, 0], [0, -7 * h]); leaf(c, 0, -6 * h, 0.55 * h + 0.01, -0.5, LEAF[1]); leaf(c, 0, -6 * h, 0.55 * h + 0.01, Math.PI + 0.5, LEAF[2]); },
    marea(c, q) { E(c, Math.sin(q * 9) * 3, -4 - q * 26, 2 + q * 3); c.strokeStyle = '#d8f6ff'; c.lineWidth = 1.5; c.stroke(); }, pyra(c, q, i) { E(c, Math.sin(q * 7 + i) * 5, -3 - q * 28, 2.4 * (1 - q) + 0.5); flat(c, i % 2 ? '#ffd27a' : '#ff8a3c'); },
    volta(c, q, i) { if (Math.sin(q * 40 + i) > 0) zig(c, -7, -3, 8, -8, 9, 4, i * 7 + Math.floor(q * 12), '#ffe35a', 1.3); }, terron(c, q, i) { for (let j = 0; j < 4; j++) { E(c, (j - 1.5) * 4 * (1 + q), -Math.abs(Math.sin(q * 3 + j)) * 6, 1.7); flat(c, j % 2 ? '#e8c08a' : '#c08a58'); } },
    aeris(c, q, i) { c.translate(Math.sin(q * 6 + i) * 9, -16 + q * 15); c.rotate(Math.sin(q * 6 + i) * 0.7); E(c, 0, 0, 6, 2.1); ink(c, '#ffffff', 0.9); ln(c, '#9fd6d0', 0.9, [-7, 0], [5, 0]); }, nebula(c, q, i) { starShape(c, 0, -5 - q * 8, 4.6 * (1 - q * 0.6), q * 3 + i); flat(c, i % 2 ? '#ffe9a8' : '#d8c0ff'); },
    mire(c, q, i) { E(c, Math.sin(q * 5 + i) * 8, -3 - q * 20, 2.3 + (i % 2)); flat(c, i % 2 ? '#d86ab8' : '#c4e868'); }, ferra(c, q, i) { c.translate(0, -5); cog(c, 0, 0, 5.4 * bell(q * 0.9 + 0.1), q * 6 + i, i % 2 ? '#d2a24c' : '#a9b8c4', 7); },
    glacia(c, q, i) { c.translate(Math.sin(q * 5 + i) * 5, -14 + q * 13); c.rotate(q * 3); c.fillStyle = '#f4fcff'; c.scale(0.55, 0.55); GLYPH.frost(c); }, agon(c, q, i) { c.beginPath(); c.moveTo(-9, -6); for (let j = 0; j < 5; j++) c.lineTo(-9 + j * 4.5, -6 + Math.sin(q * 9 + j * 1.3) * 3); c.strokeStyle = '#f0604a'; c.lineWidth = 3; c.lineCap = 'round'; c.stroke(); },
    umbra(c, q) { E(c, 0, 0, 13 * (1 - q * 0.5), 4 * (1 - q * 0.5)); flat(c, 'rgba(32,18,64,0.75)'); E(c, -3, -1, 1.2); flat(c, '#fff8d8'); E(c, 3, -1, 1.2); flat(c, '#fff8d8'); }, sona(c, q, i) { note(c, Math.sin(q * 5 + i) * 6, -4 - q * 24, 0.65, ['#ffd87a', '#ff9fc0', '#9ff0ff'][i % 3]); },
  };

  // ---------- one step per frame ----------
  function tick(st) {
    const m = lead();
    if (!R || R.st !== st) R = { st, at: G.t, parts: [], pal: null, act: null, stamp: null, told: {}, nav: null, tn: 0, cam: 0, gift: null, giftAt: G.t + 45 + Math.random() * 50, peekK: {}, vis: {} };
    const dt = clamp(G.t - R.at, 0, 0.05); if (R.at === G.t && R.pal) return; R.at = G.t;
    nav(st);
    if (m && (!R.pal || R.pal.uid !== m.uid || R.pal.sp !== m.sp)) { const o = R.pal; R.pal = newPal(st, m); if (o) { R.pal.x = o.x; R.pal.y = o.y; puff(o.x, o.y - 20, '#ffffff', 14); } } if (!m) R.pal = null;
    for (const p of R.parts) { p.t += dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; if (p.g) p.vy += p.g * dt; } R.parts = R.parts.filter((p) => p.t < p.s);
    if (R.act) stepAct(st, dt); else if (R.pal) stepPal(st, dt);
    for (const w of st.c.wild) { // wild ones step aside from a spot, so that a click on it does not become a battle
      if (w.swim || (st.intent && st.intent.ref === w)) continue; for (const s of SPOTS[st.area.id] || []) { if (s.pool || (s.nook && !nookOpen(s.pid)) || !(live(s) || s.nook)) continue; const W2 = s.hw + 26, d = w.x - s.x, sg = d < 0 ? -1 : 1; if (Math.abs(d) > W2 || w.y < s.y - 12 || w.y > s.y + 62 + w.alt) continue; const x = w.x + sg * 60 * dt; if (w.alt > 0 || st.T.nav.free(x, w.y)) w.x = x; else w.y += 40 * dt * (st.T.nav.free(w.x, w.y + 6) ? 1 : 0); if (Math.abs(w.tx - s.x) < W2 && Math.abs(w.ty - s.y) < 62) { w.tx = w.x; w.ty = w.y; } }
    }
    if (R.stamp) stepStamp(st, dt); if (R.gift) stepGift(st);
    R.cam += ((R.act && R.act.ph !== 'go' ? 1 : 0) - R.cam) * Math.min(1, dt * 3.2); if (R.cam < 0.002) R.cam = 0;
  }
  function stamp(st) { const p = R.pal; if (p && !demo.on ? peek().wear : demo.wear) { const w = demo.wear || peek().wear; if (TRAIL[w]) R.parts.push({ k: 'trail', w, x: p.x - p.dir * 10 + Math.random() * 6 - 3, y: p.y + 1, t: 0, s: 1.3, i: ++R.tn }); } }

  function walkTo(st, p, dist, dt) { // along the crumbs; returns how far is left
    let L = 0, q = p; for (const c of p.trail) { L += Math.hypot(c.x - q.x, c.y - q.y); q = c; }
    const D = dist, left = L - D, top = p.kind === 'heavy' ? 250 : 340, k = p.kind === 'heavy' ? 2.4 : p.kind === 'quick' ? 5.5 : 4;
    const want = left > 2 ? clamp(left * k, 50, top) : 0; p.v += (want - p.v) * Math.min(1, dt * (p.kind === 'heavy' ? 4 : 9)); if (left <= 2) p.v = 0;
    let s = Math.min(p.v * dt, Math.max(0, left)), mv = 0;
    while (s > 0 && p.trail.length) { const c = p.trail[0], dx = c.x - p.x, dy = c.y - p.y, d = Math.hypot(dx, dy); if (Math.abs(dx) > 1.5) p.dir = dx > 0 ? 1 : -1; if (d <= s) { p.x = c.x; p.y = c.y; p.trail.shift(); s -= d; mv += d; } else { p.x += (dx / d) * s; p.y += (dy / d) * s; mv += s; s = 0; } }
    p.step += mv; return left;
  }
  function glide(p, x, y, dt, k, top) { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy), v = Math.min(top, d * k), s = Math.min(d, v * dt); if (d > 1) { p.x += (dx / d) * s; p.y += (dy / d) * s; } p.v = v; p.lean += (clamp(dx / 260, -0.22, 0.22) - p.lean) * Math.min(1, dt * 6); if (Math.abs(dx) > 6) p.dir = dx > 0 ? 1 : -1; p.step += s; return d; }

  function stepPal(st, dt) {
    const p = R.pal, u = st.player, T = st.T, held = st.intent && st.intent.ref && st.intent.ref.id === 'fw_pal', D = p.kind === 'heavy' ? 60 : 40 + p.w * 0.16;
    const lx = R.lx == null ? u.x : R.lx, ly = R.ly == null ? u.y : R.ly, far = Math.hypot(u.x - p.x, u.y - p.y); p.moving = false; p.lean *= 1 - Math.min(1, dt * 5);
    if (Math.hypot(u.x - lx, u.y - ly) > 5) { p.trail.push({ x: u.x, y: u.y }); R.lx = u.x; R.ly = u.y; }
    if (R.lx == null) { R.lx = u.x; R.ly = u.y; }
    const s0 = p.step;
    if (held) { p.v = 0; p.dir = u.x > p.x ? 1 : -1; p.still = 0; p.goal = null; p.trail = [{ x: u.x, y: u.y }]; p.look = 1; return; }
    if (st.moving) { if (p.goal) { p.goal = null; if (p.kind !== 'fly') p.trail = T.nav.path(T.nav.free(p.x, p.y) ? p : T.nav.nearest(p.x, p.y, u), { x: u.x, y: u.y }); } p.still = 0; if (p.nap) { p.nap = 0; emote('!', 1); p.hop = 1; } } else p.still += dt;
    if (far > 330 && p.kind !== 'fly') { const q = T.nav.nearest(u.x - u.dir * 50, u.y, u); puff(p.x, p.y - 18, '#ffffff', 10); p.x = q.x; p.y = q.y; p.trail = []; puff(p.x, p.y - 18, '#ffffff', 10); }
    // swimmers leave the bank and swim straight across when the player is on the other side
    const swims = p.kind === 'swim' && (p.swim > 0.3 || (st.moving && far > D && (wet(T, lerp(p.x, u.x, 0.35), lerp(p.y, u.y, 0.35)) || wet(T, p.x + p.dir * 14, p.y + 44)))), low = wet(T, p.x + p.dir * 8, u.y + 46) ? 46 : 0; // beside a bridge it swims below the planks
    if (p.goal) { // a little errand of its own
      const d = p.kind === 'fly' ? glide(p, p.goal.x, p.goal.y, dt, 2, 90) : (() => { const dx = p.goal.x - p.x, dy = p.goal.y - p.y, d = Math.hypot(dx, dy), s = Math.min(d, 62 * dt); if (d > 1) { p.x += (dx / d) * s; p.y += (dy / d) * s; if (Math.abs(dx) > 3) p.dir = dx > 0 ? 1 : -1; } p.step += s; return d; })();
      p.moving = d > 3; if (d <= 3) { const g = p.goal; p.goal = null; p.next = p.still + 1.6 + Math.random() * 2; p.home = 1; if (g.face != null) p.dir = g.face > p.x ? 1 : -1; if (g.done) g.done(); }
    } else if (p.kind === 'fly') { const wantX = u.x - u.dir * (D + 8), wantY = u.y - 5; if (st.moving || far > D + 34 || far < 24) { const d = glide(p, wantX, wantY, dt, p.kind === 'quick' ? 4 : 2.6, 330); p.moving = d > 8; } p.trail = []; }
    else if (swims) { p.trail = []; p.moving = glide(p, u.x - u.dir * D, u.y + low, dt, 3, 230) > 6; if (!wet(T, p.x, p.y) && T.nav.free(p.x, p.y) && (far < D + 30 || !wet(T, lerp(p.x, u.x, 0.3), lerp(p.y, u.y, 0.3)))) { p.trail = T.nav.path(p, { x: u.x, y: u.y }); } }
    else { if (st.moving) p.rest = 0; walkTo(st, p, p.rest ? 0 : D, dt); p.moving = p.v > 18; if (p.moving) p.home = 0; }
    p.swim += ((wet(T, p.x, p.y) && p.kind !== 'fly' ? 1 : 0) - p.swim) * Math.min(1, dt * 7);
    const pace = p.kind === 'heavy' ? 30 : 24;
    if (Math.floor(p.step / pace) !== Math.floor(s0 / pace)) { stamp(st); if (p.kind === 'heavy' && !p.swim) { p.sq = 0.2; for (let i = -1; i < 2; i += 2) R.parts.push({ k: 'puff', x: p.x + i * 12, y: p.y, vx: i * 26, vy: -9, r: 4.5, t: 0, s: 0.45, c: mix(T.P.soil, '#ffffff', 0.5) }); } else if (p.swim > 0.5) R.parts.push({ k: 'ring', x: p.x, y: p.y + 2, r: 12, t: 0, s: 0.7, c: '#ffffff' }); }
    p.sq *= 1 - Math.min(1, dt * 7); p.hop = Math.max(0, p.hop - dt * 1.7);
    if (!st.moving && !p.goal) idle(st, p, u, T, D); else p.look = 0;
    notice(st, p, u);
  }
  // the box of everything in the area that can be clicked: residents, exits, ores, the guardian, spots and what other modules placed
  function things(st) {
    const a = st.area, L = []; const put = (e, hw, h) => { if (e && hw >= 1) L.push([e.x - hw, e.y - h, e.x + hw, e.y + 12]); };
    a.npcs.forEach((e) => put(e, 26, 72)); a.exits.forEach((e) => put(e, 38, 92)); (a.ores || []).forEach((e) => put(e, 22, 40)); if (a.boss) put(a.boss, 50, 100);
    (SPOTS[a.id] || []).forEach((s) => { if (live(s)) put(s, s.pool ? 36 : s.hw || 26, 60); });
    for (const f of G.worldExt) if (f !== mineExt) { try { (f(st.planet.id, a.id, a) || []).forEach((e) => { if (e) put(e, e.hw || 26, e.h || 72); }); } catch (e) { /* that module reports it itself */ } }
    return L;
  }
  const covers = (p, x, y, L) => { const w = clamp(p.w * 0.42, 18, 34), top = y - p.h - 6 - p.alt; return L.some((b) => { const ox = Math.min(x + w, b[2]) - Math.max(x - w, b[0]), oy = Math.min(y, b[3]) - Math.max(top, b[1]); return ox > 8 && oy > 8; }); };
  // standing in front of (or on) something the player may want to click: a few steps to a free place beside the pilot
  function stepAside(st, p, u, T) {
    if (p.goal || p.still < 0.35 || G.t < (p.aside || 0)) return; p.aside = G.t + 0.5; const L = things(st); if (!covers(p, p.x, p.y, L)) return;
    let best = null, bd = 1e9; const ground = p.kind === 'fly' || T.nav.free(p.x, p.y);
    for (const r of [46, 64, 86, 112, 140]) for (let i = 0; i < 16; i++) {
      const q = { x: u.x + Math.cos((i / 16) * TAU) * r, y: u.y + Math.sin((i / 16) * TAU) * r * 0.6 }; if (q.x < 40 || q.x > 920 || q.y < 330 || q.y > 578 || covers(p, q.x, q.y, L)) continue;
      if (p.kind !== 'fly' && (!T.nav.free(q.x, q.y) || (ground && !T.nav.los(p, q)) || !T.nav.los(q, u))) continue;
      const d = Math.hypot(q.x - p.x, q.y - p.y) + r * 0.3; if (d < bd) { bd = d; best = q; }
    }
    if (best) { p.nap = 0; p.goal = { x: best.x, y: best.y, face: u.x, done: () => { p.trail = []; } }; } else p.aside = G.t + 3;
  }
  function idle(st, p, u, T, D) {
    stepAside(st, p, u, T); if (p.goal) return;
    if (p.still > 28 && !p.nap && !p.talk) { p.nap = 1; } if (p.nap) return;
    if (p.still < p.next) return; p.next = p.still + 2.4 + Math.random() * 3.4;
    const r = Math.random();
    if (r < 0.2) { p.dir = -p.dir; } else if (r < 0.34) { p.hop = 1; if (Math.random() < 0.5) emote('♪', 1.4); } else if (r < 0.52) { p.dir = u.x > p.x ? 1 : -1; if (Math.random() < 0.4) emote('♥', 1.3); }
    else { // goes and looks at something close by
      const c = T.ents.filter((e) => { const d = Math.hypot(e.x - u.x, e.y - u.y); return d < 150 && d > 20; }), e = c.length && Math.random() < 0.7 ? c[Math.floor(Math.random() * c.length)] : null;
      const q = e ? { x: e.x + (p.x < e.x ? -34 : 34), y: e.y + 10 } : { x: u.x + (Math.random() - 0.5) * 150, y: u.y + (Math.random() - 0.5) * 60 };
      if (Math.hypot(q.x - u.x, q.y - u.y) > 30 && q.y < 578 && q.y > 330 && (p.kind === 'fly' || (T.nav.free(p.x, p.y) && T.nav.los(p, q))) && !covers(p, q.x, q.y, things(st))) p.goal = { x: q.x, y: q.y, face: e ? e.x : null, done: () => { if (e) emote(['?', '!', '♪'][hash(e.key || e.x) % 3], 1.5); } };
    }
  }
  const usable = (s) => (found(s.id) ? null : s.k[stageOf(s)]);
  function notice(st, p, u) { // it perks up near a spot it can do something with
    const sk = skillsOf(p.sp);
    for (const s of SPOTS[st.area.id] || []) { if (s.nook && !nookOpen(s.pid)) continue; const d = Math.hypot(s.x - u.x, s.y - u.y); if (d > 150 + (s.pool ? s.rx : 0)) continue; if (!demo.on && has() && !peek().seen[s.id]) { S().seen[s.id] = 1; } const k = usable(s); if (!k || R.told[s.id + k + p.uid]) continue; R.told[s.id + k + p.uid] = 1; if (sk.includes(k)) { emote(null, 3.4, k); p.hop = 1; p.dir = s.x > p.x ? 1 : -1; talk(SKILL[k].w, 4.4); snd('chime', 2); return; } }
    if (!R.gift && G.t > R.giftAt && !demo.on && p.still > 1 && !p.nap && !R.stamp) makeGift(st, p, u);
  }

  // ---------- now and then it finds something ----------
  const today = () => { const d = new Date(), k = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, s = S(); if (s.day.d !== k) s.day = { d: k, gift: 0, eat: {}, pat: {} }; return s.day; };
  function makeGift(st, p, u) {
    if (today().gift >= 6) { R.giftAt = G.t + 9999; return; }
    for (let i = 0; i < 12; i++) { const q = { x: u.x + (Math.random() - 0.5) * 220, y: u.y + (Math.random() - 0.5) * 90 }; if (Math.hypot(q.x - u.x, q.y - u.y) < 50 || q.y < 340 || q.y > 575 || !st.T.nav.free(q.x, q.y) || (p.kind !== 'fly' && !st.T.nav.los(p, q))) continue; p.goal = { x: q.x, y: q.y, done: () => { R.gift = { t: G.t }; p.hop = 1; emote('!', 3); talk(LL('它叼着什么，等你过去看。', 'It has something in its mouth, and is waiting for you to come and see.'), 5); snd('leaf'); } }; break; }
    R.giftAt = G.t + 100 + Math.random() * 60 - hearts(p.uid) * 6;
  }
  function stepGift(st) { if (G.t - R.gift.t > 25) { R.gift = null; R.pal.trail = []; } }
  function takeGift(st) {
    const p = R.pal, d = today(), r = Math.random(), rank = G.planetRank(st.planet.id); R.gift = null; d.gift++; addBond(p.uid, 1); p.hop = 1; sparks(p.x, p.y - 30, '#ffe9a0', 10);
    if (r < 0.62) { const n = G.randInt(8, 16) + 3 * rank; G.S.coins += n; say(p.x, p.y - 70, LL(`+${n} 星币`, `+${n} Star Coins`), '#ffd23f'); sfx('coin'); } else { const id = r < 0.86 ? 'ore_' + st.planet.el : r < 0.95 ? 'potion' : 'capsule'; G.addItem(id, 1); say(p.x, p.y - 70, '+1 ' + G.ITEMS[id].name, '#ffe27a'); sfx('ore'); } talk(G.pick([LL('给你。', 'For you.'), LL('它把东西轻轻放在你脚边。', 'It sets the thing down gently at your feet.'), LL('它看着你收好，才肯走开。', 'It won\'t leave until it has seen you put it away.')]), 2.6); commit();
  }

  // =====================================================================
  // using a skill
  // =====================================================================
  const envs = {};
  function envOf(s) {
    const st = R && R.st; let e = envs[s.id];
    if (!e) { const a = (G.PLANETS[s.pid].areas || []).find((q) => q.id === s.area) || {}, l0 = (a.spawns || []).filter((q) => G.SPECIES[q.sp]), l1 = l0.filter((q) => !TR.isSwim(q.sp)), l = l1.length ? l1 : l0, rare = l.filter((q) => q.rare), b = rare[0] || l[s.sd % Math.max(1, l.length)]; e = envs[s.id] = { sd: s.sd, side: -1, pid: s.pid, rx: s.rx, ry: s.ry, pool: s.pool, beast: b ? b.sp : null, lv: b ? Math.round((b.lvMin + b.lvMax) / 2) || 5 : 5, peek: 0.4 }; }
    if (st && st.T.P) e.P = st.T.P; return e;
  }
  const chimeOut = (s) => !demo.on && found(s.id) && G.t < (R.vis['b' + s.id] || 0) + 1 || (!demo.on && found(s.id) && Date.now() - (peek().wild[s.id] || 0) < 20 * 60e3);
  const live = (s) => !found(s.id) || (s.k[s.k.length - 1] === 'frost' && !ice(s.id)) || (s.k.length === 1 && s.k[0] === 'chime' && !chimeOut(s)); // something can be done here
  const kindNow = (s) => (found(s.id) ? s.k[s.k.length - 1] : s.k[stageOf(s)]);

  function start(s, el) {
    const st = R.st, u = st.player, p = R.pal, e = envOf(s); if (!p || R.act) return; closeCard();
    let side = u.x < s.x ? 1 : -1; const gap = (s.pool || el === 'frost' ? s.rx : HW[el]) + 18, ok = (sd) => { const x = s.x + sd * gap, y = s.y + 4; return x > 26 && x < 934 && (p.kind === 'fly' || (st.T.nav.free(x, y) && Math.hypot(x - st.T.nav.nearest(x, y, u).x, 0) < 6)); };
    if (!ok(side) && ok(-side)) side = -side; let q = { x: clamp(s.x + side * gap, 26, 934), y: s.y + 4 }; if (p.kind !== 'fly') q = st.T.nav.nearest(q.x, q.y, u); if (Math.hypot(q.x - u.x, q.y - u.y) < 34) { const n = p.kind === 'fly' ? { x: clamp(q.x + side * 40, 26, 934), y: q.y - 12 } : st.T.nav.nearest(clamp(q.x + side * 40, 26, 934), q.y - 14, u); q = n; }
    e.side = q.x >= s.x ? 1 : -1; u.dir = s.x >= u.x ? 1 : -1; p.goal = null; p.nap = 0; p.em = null; p.talk = null;
    R.act = { s, el, ph: 'go', t: G.t, to: q, path: p.kind === 'fly' ? [q] : st.T.nav.path(st.T.nav.free(p.x, p.y) ? p : st.T.nav.nearest(p.x, p.y, u), q), dur: DUR[el], k: 0, beat: 1.25, hit: 0, fx: {} }; sfx('click');
  }
  const SND = { // [k, terrain sound, note]
    moss: [[0.04, 'leaf'], [0.2, 'slide'], [0.46, 'chime', 1], [0.56, 'chime', 3], [0.68, 'sparkle']], tide: [[0.08, 'hum'], [0.2, 'erupt'], [0.3, 'plop'], [0.6, 'chime', 2], [0.72, 'sparkle']], flame: [[0.02, 'puff'], [0.12, 'lamp'], [0.34, 'lamp'], [0.56, 'lamp'], [0.68, 'sparkle']],
    bolt: [[0.02, 'zap'], [0.2, 'zap'], [0.34, 'hum'], [0.46, 'servo'], [0.7, 'sparkle']], rock: [[0.02, 'knock'], [0.14, 'knock'], [0.26, 'crack'], [0.46, 'rumble'], [0.78, 'gong']], gale: [[0.02, 'wind'], [0.3, 'wind'], [0.72, 'sparkle']], star: [[0.08, 'harp', 0], [0.4, 'harp', 1], [0.5, 'harp', 2], [0.6, 'harp', 3], [0.7, 'harp', 4], [0.84, 'sparkle']],
    frost: [[0.04, 'glass'], [0.2, 'crack'], [0.44, 'glass'], [0.74, 'sparkle']], brawl: [[0.14, 'drum'], [0.34, 'drum'], [0.54, 'drum'], [0.6, 'boing'], [0.86, 'sparkle']], shade: [[0.06, 'slide'], [0.24, 'hum'], [0.76, 'slide'], [0.92, 'sparkle']], gear: [[0.03, 'servo'], [0.14, 'servo'], [0.42, 'valve'], [0.58, 'note', 2], [0.68, 'note', 4], [0.78, 'note', 1], [0.88, 'sparkle']],
    venom: [[0.08, 'plop'], [0.24, 'plop'], [0.42, 'plop'], [0.54, 'boing'], [0.76, 'sparkle']], chime: [[0.04, 'note', 0], [0.16, 'note', 2], [0.28, 'note', 4], [0.4, 'note', 3], [0.52, 'note', 1], [0.64, 'harp', 2], [0.8, 'sparkle']], plain: [[0.06, 'leaf'], [0.24, 'leaf'], [0.42, 'leaf'], [0.62, 'knock'], [0.76, 'open'], [0.9, 'sparkle']],
  };
  function stepAct(st, dt) {
    const a = R.act, p = R.pal, u = st.player, e = envOf(a.s); if (!p) { R.act = null; return; } p.sq *= 1 - Math.min(1, dt * 7); p.lean *= 1 - Math.min(1, dt * 5); p.hop = Math.max(0, p.hop - dt * 1.7); u.dir = a.s.x >= u.x ? 1 : -1;
    if (a.ph === 'go') {
      const q = a.path[0] || a.to, d = Math.hypot(q.x - p.x, q.y - p.y), v = 250 * dt; p.moving = true; p.step += v; if (Math.abs(q.x - p.x) > 3) p.dir = q.x > p.x ? 1 : -1; if (d <= v) { p.x = q.x; p.y = q.y; a.path.shift(); } else { p.x += ((q.x - p.x) / d) * v; p.y += ((q.y - p.y) / d) * v; }
      if (!a.path.length || G.t - a.t > 1.7) { if (Math.hypot(p.x - a.to.x, p.y - a.to.y) > 12) { puff(p.x, p.y - 18, '#fff', 10); p.x = a.to.x; p.y = a.to.y; } p.moving = false; p.dir = -e.side; a.ph = 'do'; a.t = G.t + 0.22; p.swim = 0; } return;
    }
    const t = G.t - a.t; a.k = clamp(t / a.dur, 0, 1);
    for (const v of SND[a.el]) if (a.k >= v[0] && !a.fx[v[0]]) { a.fx[v[0]] = 1; snd(v[1], v[2]); }
    if (a.el === 'plain') { const go = seg(a.k, 0.05, 0.62), x = a.s.x + e.side * (58 - go * 116) + e.side * 14, y = a.s.y + Math.sin(go * 7) * 9 + 3; if (a.k < 0.64) { if (!a.x0) a.x0 = [p.x, p.y]; const b = seg(a.k, 0, 0.06); p.x = lerp(a.x0[0], x, b); p.y = lerp(a.x0[1], y, b); p.dir = -e.side; p.moving = a.k > 0.04; p.step += 60 * dt; } else p.moving = false; }
    if (a.el === 'shade') p.vis = a.k < 0.06 ? 1 : a.k < 0.18 ? 1 - seg(a.k, 0.06, 0.18) : a.k < 0.9 ? 0 : seg(a.k, 0.9, 0.98); else p.vis = 1;
    if (a.el === 'brawl') { p.off = 0; [0.14, 0.34, 0.54].forEach((h) => { const q = (a.k - h + 0.09) / 0.17; if (q > 0 && q < 1) p.off = -e.side * bell(q) * (HW.brawl - 14); }); } else p.off = 0;
    if ((demo.on && demo.auto) || a.auto) { if (!a.hit && t >= a.beat - 0.02) sync(true); }
    if (!a.hit && t > a.beat + 0.3) a.hit = -1;
    if (a.k >= 1) { a.ph = 'end'; finish(a); }
  }
  function sync(auto) {
    const a = R.act; if (!a || a.ph !== 'do' || a.hit) return; const d = G.t - a.t - a.beat; if (!auto && Math.abs(d) > 0.18) { if (d < -0.6) return; a.hit = -1; sfx('miss'); a.miss = G.t; return; }
    a.hit = 1; a.hitT = G.t; snd('chime', 4); snd('sparkle'); sparks(a.s.x, a.s.y - TALL[a.el] * 0.6, '#ffe9a0', 22); sparks(a.s.x, a.s.y - TALL[a.el] * 0.6, SKILL[a.el].c, 16);
  }
  function finish(a) {
    const s = a.s, p = R.pal, st = R.st, sy = a.hit === 1, last = stageOf(s) >= s.k.length - 1, was = found(s.id), e = envOf(s); p.vis = 1; p.off = 0; { const u = st.player, N = st.T.nav, sd = s.x >= u.x ? -1 : 1, q = N.nearest(clamp(u.x + sd * 48, 26, 934), u.y - 4, u); if (p.kind === 'fly') { p.trail = []; p.goal = q; } else { p.trail = N.path(N.free(p.x, p.y) ? p : N.nearest(p.x, p.y, u), q); p.rest = 1; } } p.hop = 1; /* back to the pilot's far side, clear of what it has just done */ p.still = 0; R.lx = R.ly = null; R.act = null; emote(sy ? '♥' : '♪', 2);
    if (a.el === 'frost') { if (demo.on) iceArea[s.id] = 1; else S().ice[s.id] = 1; nav(st, true); }
    if (!demo.on) { const v = S(); v.used[a.el] = (v.used[a.el] || 0) + 1; if (sy) { v.sync++; addBond(p.uid, 1); } }
    if (a.el === 'chime' && last) letOut(s, e);
    if (!last) { if (demo.on) demo.step = stageOf(s) + 1; else S().half[s.id] = stageOf(s) + 1; const nx = s.k[stageOf(s)]; R.vis['e' + s.id] = G.t; delete R.told[s.id + nx + p.uid]; snd('open'); if (!skillsOf(p.sp).includes(nx)) talk(LL(`后面还有东西。这回要的是「${SKILL[nx].n}」。`, `There\'s more behind it. This time it needs ${SKILL[nx].n}.`), 4.5); if (!demo.on) commit(); return; }
    if (was) { if (!demo.on) commit(); return; }
    R.stamp = { s, t: G.t, sy, x: s.x, y: s.y - (a.el === 'frost' || a.el === 'plain' ? 26 : Math.min(74, TALL[a.el])), wait: a.el === 'frost' || a.el === 'gale', el: a.el }; if (R.stamp.wait && demo.on && demo.fetch) demo.fetch(s); if (R.stamp.wait) talk(a.el === 'frost' ? LL('桥好了，走上去看看。', 'The bridge is ready. Walk out and see.') : LL('路露出来了，过去看看。', 'There\'s a way through. Go and have a look.'), 3.6);
    if (!R.stamp.wait) grant(s, sy); // on the books at once; the mark only flies
  }
  function stepStamp(st, dt) {
    const q = R.stamp, u = st.player, age = G.t - q.t; if (q.wait) { if ((q.el === 'gale' ? Math.hypot(u.x - q.s.x, u.y - q.s.y) < 62 : Math.hypot(u.x - q.s.x, (u.y - q.s.y) * 1.2) < 36) && age > 0.5) { q.wait = false; q.t = G.t - 1; grant(q.s, q.sy); } return; }
    if (age < 0.9) return; const k = seg(age, 0.9, 1.5); q.fx = lerp(q.x, u.x, io(k)); q.fy = lerp(q.y, u.y - 60, io(k)) - bell(k) * 40; if (k >= 1) { sparks(u.x, u.y - 60, '#ffe9a0', 14); sfx('coin'); const done = q.after; R.stamp = null; if (done) done(); }
  }
  // what a find is worth: small change, one common item; a whole place done gives one better capsule
  function grant(s, sy) {
    if (demo.on) { demo.found[s.id] = 1; if (demo.onDone) demo.onDone(s); R.stamp && (R.stamp.after = () => showLine(s)); return; }
    const v = S(), rank = G.planetRank(s.pid), pair = s.k.length > 1, n = Math.round((20 + 12 * rank) * (pair && !s.nook ? 3 : 1) * (sy ? 1.5 : 1)); v.found[s.id] = 1; v.seen[s.id] = 1; delete v.half[s.id]; const it = s.nook ? null : pair ? ['capsule2', 1] : [[['ore_' + G.PLANETS[s.pid].el, 1], ['potion', 1], ['capsule', 1]][s.sd % 3][0], 1];
    G.S.coins += n; if (it) G.addItem(it[0], it[1]); addBond(R.pal && R.pal.uid, 1); const c = count(s.pid), first = nookOpen(s.pid) && c === NEED && !s.nook;
    R.stamp.after = () => { showLine(s); say(R.st.player.x, R.st.player.y - 96, LL(`+${n} 星币${it ? '　+1 ' + G.ITEMS[it[0]].name : ''}`, `+${n} Star Coins${it ? '  +1 ' + G.ITEMS[it[0]].name : ''}`), '#ffe27a'); if (first) later(2600, () => { const nk = placeSpots(s.pid).find((q) => q.nook), a = G.PLANETS[s.pid].areas.find((q) => q.id === nk.area); G.ui.toast(LL(`${G.PLANETS[s.pid].name}的隐秘角落有了动静：去「${a.name}」找「${nk.n}」。`, `Something stirs in the Hidden Corner of ${G.PLANETS[s.pid].name}. Go to ${a.name} and look for ${nk.n}.`), 5200); snd('harp', 3); }); };
    if (placeSpots(s.pid).every((q) => v.found[q.id]) && !v.full[s.pid]) { v.full[s.pid] = 1; G.addItem('capsule3', 1); later(3600, () => G.ui.toast(LL(`${G.PLANETS[s.pid].name}的所有角落都有你们的脚印了！获得 ${G.ITEMS.capsule3.name} ×1`, `You two have left your prints in every corner of ${G.PLANETS[s.pid].name}! Received ${G.ITEMS.capsule3.name} ×1`), 5000)); }
    commit();
  }
  function showLine(s) { if (!R) return; R.card = { s, t: G.t }; if (s.nook) later(1400, () => { if (R && R.pal && !demo.on) talk(LL('光从门后面漏出来。进去看看？', 'Light is leaking from behind the door. Go in and see?'), 4); }); }
  function letOut(s, e) { // the calmed creature stays nearby as an ordinary wild one, and does not run
    if (!e.beast) return; const st = R.st, q = st.T.nav.nearest(clamp(s.x - e.side * 30, 30, 930), s.y + 26, st.player), z = { x: q.x, y: q.y, rx: 26, ry: 8 }, def = st.area.spawns.find((v) => v.sp === e.beast) || {}, lo = Math.max(1, def.lvMin || 1), alt = TR.FLY[e.beast] || 0; R.vis['b' + s.id] = G.t;
    st.c.wild.push({ id: 'fw' + G.t, sp: e.beast, lv: G.randInt(lo, Math.max(lo, def.lvMax || lo)), x: q.x, y: q.y, tx: q.x, ty: q.y, z, alt, swim: false, lum: demo.on ? false : G.rollLum(4), wait: 5, dir: 1, spd: 26, ph: Math.random() * 9, cool: 0, born: G.t, exp: G.t + 90 }); if (!demo.on) S().wild[s.id] = Date.now(); if (!demo.on) later(500, () => talk(LL('它不跑了。想认识它的话，走过去就行。', 'It has stopped running. If you\'d like to meet it, just walk over.'), 4.2));
  }

  // ---------- walking on ice: the pool counts as ground once it is frozen ----------
  function nav(st, force) {
    const T = st.T; if (!force && R.nav === T.nav) return; const L = T.L, b0 = L.bridge, k0 = L.block, list = (SPOTS[st.area.id] || []).filter((s) => s.k.includes('frost') && !(s.nook && !nookOpen(s.pid)));
    if (list.length) {
      const br = [], bl = []; for (const s of list) { const frozen = ice(s.id) || (s.k[0] === 'frost' && stageOf(s) > 0) || (s.k.length > 1 && found(s.id)); if (s.k.length > 1 && s.k[1] === 'frost' && !stageOf(s) && !found(s.id)) continue; if (frozen) { if (s.pool) { const h = 2 * s.ry + 14; br.push([s.x - s.rx - 6, s.y, s.x + s.rx + 6, s.y, h]); } } else if (!s.pool) for (const [a, q] of [[0.98, 0.34], [0.8, 0.72], [0.45, 0.98]]) bl.push([s.x - s.rx * a - 3, s.y - s.ry * q - 3, s.x + s.rx * a + 3, s.y + s.ry * q + 3]); }
      L.bridge = (b0 || []).concat(br); L.block = (k0 || []).concat(bl); try { T.rebuild(); } finally { L.bridge = b0; L.block = k0; if (!b0) delete L.bridge; if (!k0) delete L.block; }
    }
    R.nav = T.nav; const u = st.player; if (!T.nav.free(u.x, u.y)) { const q = T.nav.nearest(u.x, u.y, st.area.exits[0]); u.x = q.x; u.y = q.y; }
  }

  // =====================================================================
  // drawing in the area
  // =====================================================================
  const FT = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif', FD = '"ZCOOL KuaiLe", ' + FT;
  function drawPal(c, t) {
    const p = R && R.pal; if (!p || p.vis <= 0.02) return; const a = R.act, busy = a && a.ph === 'do', T0 = t + p.ph, x = p.x + (p.off || 0); let y = p.y, o = { flip: p.dir > 0, t: T0, lum: p.lum, mark: G.markOf ? G.markOf(p.uid) : null, alpha: p.vis * clamp((G.t - p.born) / 0.4, 0, 1), lean: p.lean };
    const hop = bell(1 - p.hop) * (p.hop > 0 ? 1 : 0) * (p.kind === 'heavy' ? 6 : 15);
    if (busy) { if (a.el === 'brawl' || a.el === 'rock') { const hs = a.el === 'brawl' ? [0.14, 0.34, 0.54] : [0.1, 0.24, 0.38], h = hs.find((v) => a.k > v - 0.09 && a.k < v + 0.1); if (h != null) { o.clip = 'atk'; o.clipP = clamp((a.k - h + 0.09) / 0.19, 0, 0.999); } } else if (a.el !== 'plain') { const q = (G.t - a.t) / 1.5; if (q < 1) { o.clip = 'cast'; o.clipP = clamp(q, 0, 0.999); } } }
    if (p.kind === 'fly') { const alt = p.alt + 3 + Math.sin(T0 * 2.2) * 3.5; shade(c, x, y, p.w * 0.3, 4.6, 0.26 * p.vis); o.noShadow = true; y -= alt + hop; }
    else if (p.swim > 0.4) { const by = y + Math.sin(T0 * 2) * 1.6; c.save(); c.beginPath(); c.rect(x - 90, y - 150, 180, 150); c.clip(); o.noShadow = true; G.drawCreature(c, p.sp, x, by + p.h * 0.24, p.size, o); c.restore(); c.save(); c.globalAlpha = 0.8; c.beginPath(); c.ellipse(x, y, p.w * 0.42, 5, 0, 0.1, Math.PI - 0.1); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); c.restore(); return; }
    else if (p.moving) { const g = Math.sin((p.step / (p.kind === 'heavy' ? 30 : 24)) * Math.PI); y -= Math.abs(g) * (p.kind === 'heavy' ? 2.4 : p.kind === 'quick' ? 6 : 4.4); o.lean += g * 0.045; o.squash = p.sq; } else { o.squash = p.sq + (p.nap ? 0.1 + 0.03 * Math.sin(T0 * 1.6) : 0); y -= hop; }
    if (p.nap) o.t = T0 * 0.45; G.drawCreature(c, p.sp, x, y, p.size, o);
    if (p.nap) { const q = (t * 0.5) % 1; c.save(); c.globalAlpha = bell(q) * 0.95; c.font = `700 ${11 + q * 7}px ${FD}`; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = INK; c.strokeText('Z', x + 14 + q * 12, p.y - p.h - 2 - q * 18); c.fillStyle = '#dff0ff'; c.fillText('Z', x + 14 + q * 12, p.y - p.h - 2 - q * 18); c.restore(); }
    if (R.gift) { const g = p.y - p.h - 18 + Math.sin(t * 4) * 3; glow(c, x, g, 24, '#ffe9a0', 0.6); P(c, [[x - 8, g - 5], [x + 8, g - 5], [x + 10, g + 9], [x - 10, g + 9]]); ink(c, '#d8a868', 1.6); ln(c, INK, 1.6, [x - 7, g - 5], [x + 7, g - 5]); E(c, x, g - 8, 4.4, 3.4); ink(c, '#ff8f7a', 1.4); }
  }
  function drawParts(c) {
    for (const p of R.parts) { const q = p.t / p.s; c.save(); if (p.k === 'puff') { c.globalAlpha = (1 - q) * 0.7; E(c, p.x, p.y, p.r * (1 + q), p.r * (0.8 + q * 0.6)); flat(c, p.c); } else if (p.k === 'spark') spark4(c, p.x, p.y, p.r * (1 - q * 0.6), p.c, 1 - q * q); else if (p.k === 'ring') { c.globalAlpha = (1 - q) * 0.8; E(c, p.x, p.y, p.r + q * 26, (p.r + q * 26) * 0.26); c.strokeStyle = p.c; c.lineWidth = 1.8; c.stroke(); } else if (p.k === 'trail') { c.globalAlpha = Math.min(1, (1 - q) * 2.4); c.translate(p.x, p.y); TRAIL[p.w](c, q, p.i); } c.restore(); }
  }
  const pend = (s) => !!(R.stamp && R.stamp.s === s); // done, but the mark still has to be fetched
  function drawSpot(c, s, t) {
    const e = envOf(s); if (!e.P) return; const a = R.act && R.act.s === s ? R.act : null, f = found(s.id), el = a ? a.el : kindNow(s), stg = stageOf(s), em = R.vis['e' + s.id];
    let k = a ? a.k : f ? (el === 'frost' ? (ice(s.id) || s.k.length > 1 ? 1 : 0) : el === 'chime' && s.k.length === 1 ? (chimeOut(s) || demo.on ? 1 : 0) : 1) : 0; if (!a && (pend(s) || (el === 'frost' && ice(s.id)))) k = 1; if (a && a.ph === 'go') k = 0;
    c.save(); c.translate(s.x, s.y); c.lineJoin = c.lineCap = 'round';
    if (s.k.length > 1 && s.k[0] === 'frost' && (stg || f)) D.frost(c, 1, t, e);
    const age = em ? G.t - em : 9; if (!f && s.k.length > 1 && !stg && el === 'gale') { c.save(); c.translate(0, -8); c.scale(0.92, 0.92); D[s.k[1]](c, 0, t, e); c.restore(); }
    if (age < 0.8 && s.k[0] !== 'frost') { c.save(); c.globalAlpha = 1 - age / 0.8; D[s.k[0]](c, 1, t, e); c.restore(); const z = pop(seg(age, 0.1, 0.8)); if (z > 0) { c.save(); if (s.k[0] !== 'gale') c.scale(z, z); D[el](c, k, t, e); c.restore(); } } else D[el](c, k, t, e);
    c.restore();
  }
  const near = (s) => { const u = R.st.player; return Math.hypot(u.x - s.x, u.y - s.y) < 118 + (s.pool ? s.rx * 0.7 : 0); };
  function badge(c, s, t) { // what it wants, shown when the pilot is near; from far only a twinkle
    if (!live(s) || pend(s) || (R.act && R.act.s === s)) return; const el = kindNow(s), y = s.y - topOf(s); if (!(near(s) || R.hov === s.id)) { const q = (t * 0.5 + (s.sd % 10) / 10) % 1; if (q < 0.5) spark4(c, s.x + ((s.sd % 40) - 20), y + 26 + (s.sd % 9), 7 * bell(q * 2), '#fffbe0', 0.95); return; }
    const mine = R.pal && skillsOf(R.pal.sp).includes(el), by = y - 34 + Math.sin(t * 3) * 3; if (mine) glow(c, s.x, by, 30, SKILL[el].c, 0.6); icon(c, el, s.x, by, 13, { off: !mine }); if (s.k.length > 1 && !found(s.id)) for (let i = 0; i < 2; i++) { E(c, s.x - 5 + i * 10, by + 18, 2.8); ink(c, i < stageOf(s) ? '#ffd65a' : i === stageOf(s) ? '#fff' : '#8d98b4', 1.2); }
  }
  const topOf = (s) => (s.pool || kindNow(s) === 'frost' ? 36 : TALL[kindNow(s)] || 60);

  function wrap(c, text, w) { const L = []; let s = ''; for (const ch of LL(text, text.match(/\S+\s*/g) || [])) { if (c.measureText(s + ch).width > w && !'，。！？」…'.includes(ch)) { L.push(s); s = ch; } else s += ch; } if (s) L.push(s); return L; }
  function drawTalk(c, t) {
    const p = R.pal; if (!p) return; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; const air = p.kind === 'fly' ? p.alt + airOf(p.sp) * p.size / 100 + 4 : 0;
    if (p.em && G.t - p.em.t < p.em.s) { const a = G.t - p.em.t, z = pop(seg(a, 0, 0.22)) * (1 - seg(a, p.em.s - 0.2, p.em.s)), x = p.x + p.dir * -4, y = p.y - p.h - air - 20 - Math.abs(Math.sin(a * 6)) * 3 * (1 - seg(a, 0, 1)); if (!(p.talk && !p.em.el)) { c.save(); c.translate(x, y); c.scale(z, z); if (p.em.el) icon(c, p.em.el, 0, 0, 13); else { E(c, 0, 0, 12); ink(c, '#fffaf0', 2); P(c, [[-4, 10], [4, 10], [0, 16]]); flat(c, '#fffaf0'); if (p.em.ch === '♥') heart(c, 0, 1, 1.1, '#ff7f98', 1); else if (p.em.ch === '♪') note(c, -2, 5, 0.8, '#5aa8e8', 1); else { c.fillStyle = p.em.ch === '!' ? '#f0703c' : '#4a78d8'; c.font = `700 16px ${FT}`; c.fillText(p.em.ch, 0, 1); } } c.restore(); } } else p.em = null;
    if (p.talk && G.t - p.talk.t < p.talk.s) { const a = G.t - p.talk.t; c.font = `13px ${FT}`; const L = wrap(c, p.talk.text, 224), w = Math.max(...L.map((q) => c.measureText(q).width)) + 24, h = L.length * 19 + 12, x = clamp(p.x, w / 2 + 12, 948 - w / 2), up = p.em && p.em.el ? 38 : 12, y = Math.max(100, p.y - p.h - air - up - h / 2); c.globalAlpha = seg(a, 0, 0.18) * (1 - seg(a, p.talk.s - 0.3, p.talk.s)); rr(c, x - w / 2, y - h / 2, w, h, 11); ink(c, '#fffaf0', 2); if (!(p.em && p.em.el)) { const tx = clamp(p.x, x - w / 2 + 16, x + w / 2 - 16); P(c, [[tx - 6, y + h / 2 - 1.2], [tx + 6, y + h / 2 - 1.2], [tx, y + h / 2 + 8]]); flat(c, '#fffaf0'); ln(c, INK, 2, [tx - 6, y + h / 2], [tx, y + h / 2 + 8], [tx + 6, y + h / 2]); } c.fillStyle = '#2f2a4a'; L.forEach((q, i) => c.fillText(q, x, y - h / 2 + 16 + i * 19)); } else p.talk = null;
    c.restore();
  }
  function drawRing(c, a) {
    if (a.ph !== 'do') return; const t = G.t - a.t, x = a.s.x, y = a.s.y - (a.el === 'plain' || a.el === 'frost' ? 14 : TALL[a.el] * 0.48), col = SKILL[a.el].c; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
    if (!a.hit && t > 0.2) { const q = clamp(1 - (t - 0.2) / (a.beat - 0.2), -0.3, 1), r = 22 + 62 * q, al = Math.min(1, (t - 0.2) * 5); c.globalAlpha = al; E(c, x, y, 22); c.setLineDash([5, 4]); c.lineWidth = 3; c.strokeStyle = 'rgba(255,250,235,0.95)'; c.stroke(); c.setLineDash([]); if (r > 2) { E(c, x, y, r); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4; c.strokeStyle = Math.abs(t - a.beat) < 0.18 ? '#ffe35a' : col; c.stroke(); } if (!demo.on && peek().sync < 3) { c.font = `700 13px ${FT}`; c.lineWidth = 4; c.strokeStyle = INK; c.strokeText(LL('两圈合上时，点一下！', 'Click when the two rings meet!'), x, a.s.y + 36); c.fillStyle = '#fff3c4'; c.fillText(LL('两圈合上时，点一下！', 'Click when the two rings meet!'), x, a.s.y + 36); } }
    if (a.hit === 1) { const q = seg(G.t - a.hitT, 0, 0.7); if (q < 1) { c.globalAlpha = 1 - q; E(c, x, y, 22 + out(q) * 74); c.lineWidth = 9 * (1 - q) + 1; c.strokeStyle = '#ffe35a'; c.stroke(); E(c, x, y, 22 + out(q) * 44); c.lineWidth = 4 * (1 - q) + 0.5; c.strokeStyle = '#ffffff'; c.stroke(); } const z = seg(G.t - a.hitT, 0, 1.2); if (z < 1) { c.globalAlpha = 1 - z * z; c.font = `${24 * pop(seg(z, 0, 0.25)) + 1}px ${FD}`; c.lineWidth = 6; c.strokeStyle = INK; const ty = a.s.y - TALL[a.el] - 26 - z * 14; c.strokeText(LL('合拍！', 'In time!'), x, ty); c.fillStyle = '#ffe35a'; c.fillText(LL('合拍！', 'In time!'), x, ty); } }
    c.restore();
  }
  function drawFind(c) { // a strip of paper with the name of the find and its line
    const q = R.card; if (!q) return; const a = G.t - q.t, D0 = 5; if (a > D0) { R.card = null; return; } const s = q.s, z = out(seg(a, 0, 0.35)) * (1 - io(seg(a, D0 - 0.4, D0))); c.save(); c.textBaseline = 'middle'; c.font = `14px ${FT}`; const w = Math.max(300, c.measureText(s.line).width + 96), x = 480, y = 556 + (1 - z) * 60; c.globalAlpha = z; rr(c, x - w / 2, y - 27, w, 54, 14); ink(c, '#fff6e0', 2.2); rr(c, x - w / 2 + 4, y - 23, w - 8, 46, 11); c.strokeStyle = 'rgba(160,120,70,0.35)'; c.lineWidth = 1.2; c.stroke();
    if (s.k.length > 1) { icon(c, s.k[0], x - w / 2 + 24, y - 6, 12); icon(c, s.k[1], x - w / 2 + 40, y + 7, 12); } else icon(c, s.k[0], x - w / 2 + 31, y, 16); c.textAlign = 'left'; c.fillStyle = '#8a4a2a'; c.font = `17px ${FD}`; c.fillText(s.n, x - w / 2 + 62, y - 10); c.fillStyle = '#3a3150'; c.font = `14px ${FT}`; c.fillText(s.line, x - w / 2 + 62, y + 12); c.restore();
  }

  // =====================================================================
  // what the module puts into an area
  // =====================================================================
  G.worldExt = G.worldExt || [];
  const mineExt = (pid, aid) => {
    if (!has() && !demo.on) return []; if (!demo.on && peek().off) { if (R) R.pal = null; return []; }
    const list = SPOTS[aid] || [], st = world(); if (!st || st.area.id !== aid) return list.filter((s) => !s.nook || nookOpen(pid)).map((s) => ({ id: 'fw_' + s.id, x: s.x, y: s.y, hw: s.pool ? 34 : s.hw, h: 40, draw() {}, onClick() {} }));
    if (st.leaving) return []; tick(st); const out_ = [], t = G.t;
    for (const s of list) {
      if (s.nook && !nookOpen(pid) ) continue; const f = found(s.id), el = kindNow(s), flatK = el === 'frost' || el === 'plain', acting = R.act && R.act.s === s && R.cam > 0.02, e = envOf(s);
      if (el === 'chime' || s.k.includes('chime')) { const d = Math.hypot(st.player.x - s.x, st.player.y - s.y); e.peek += ((st.moving && d < 190 ? 0.12 : 0.62 + 0.2 * Math.sin(t * 0.9 + s.sd)) - e.peek) * 0.06; }
      const lab = near(s) || R.hov === s.id, nk = f && s.nook && !(R.stamp && R.stamp.s === s);
      if (nk) { out_.push({ id: 'fw_' + s.id, x: s.x, y: s.y, hw: 34, h: 88, live: true, label: lab ? KEEP[pid][0] && (peek().keep[pid] ? LL('隐秘角落', 'Hidden Corner') : LL('里面有光', 'A light inside')) : null, mark: !demo.on && !peek().keep[pid] ? '!' : null, draw: (c, tt, h) => { c.save(); c.translate(s.x, s.y); drawDoor(c, tt, e.P, h); c.restore(); R.hov = h ? s.id : R.hov === s.id ? null : R.hov; }, onClick: () => enterNook(pid) }); continue; }
      if (flatK || (s.k[0] === 'frost' && (stageOf(s) || f))) out_.push({ id: 'fw_g' + s.id, x: s.x, y: s.y - s.ry - 3, hw: -1, h: 10, draw: (c, tt) => { if (flatK) drawSpot(c, s, tt); else { c.save(); c.translate(s.x, s.y); D.frost(c, 1, tt, e); c.restore(); } } });
      const iced = el === 'frost' && ice(s.id), quiet = f && !live(s); // a frozen pool is just ground
      out_.push({ id: 'fw_' + s.id, x: s.x, y: s.y, hw: iced || pend(s) || (quiet && flatK) ? -1 : s.pool || el === 'frost' ? 36 : HW[el] - 6, h: topOf(s), live: live(s), label: lab && !acting ? s.n : null, draw: (c, tt, h) => { if (!flatK) drawSpot(c, s, tt); badge(c, s, tt); R.hov = h ? s.id : R.hov === s.id ? null : R.hov; }, onClick: () => touch(s) });
    }
    const p = R.pal; if (p) out_.push({ id: 'fw_pal', x: p.x, y: p.y + (R.act ? 0 : 0.02), hw: R.act || R.stamp || p.moving || yields(st, out_) ? -1 : clamp(p.w * 0.42, 18, 34), h: p.h + 6 + p.alt, low: true, label: null, draw: (c, tt, h) => { p.hv = h; if (h) { c.save(); E(c, p.x, p.y + 1, p.w * 0.46, 8); c.strokeStyle = '#ffe27a'; c.lineWidth = 2; c.stroke(); c.restore(); } drawPal(c, tt); }, onClick: () => (R.gift ? takeGift(st) : openCard()) });
    if (R.act) R.last = R.act.s; else if (R.cam <= 0.01) R.last = null;
    return out_;
  };
  G.worldExt.push(mineExt);
  // the companion never takes a click that was meant for something else it happens to stand in front of
  function yields(st, mine) {
    const m = G.mouse; if (!m) return false; const on = (e, hw, h) => Math.abs(m.x - e.x) <= hw && m.y >= e.y - h && m.y <= e.y + 12, a = st.area;
    return mine.some((e) => e.live && e.hw > 0 && on(e, e.hw, e.h)) || a.npcs.some((e) => on(e, 26, 72)) || a.exits.some((e) => on(e, 38, 92)) || st.c.wild.some((w) => on(w, 26, 66 + (w.alt || 0))) || !!(a.boss && on(a.boss, 50, 100));
  }
  function touch(s) {
    if (!R || R.act || !R.pal) return; if (R.stamp && R.stamp.wait) { return; } if (R.stamp) return;
    if (!live(s)) { R.card = { s, t: G.t }; R.pal.hop = 1; emote('♪', 1.2); return; }
    const el = kindNow(s); if (skillsOf(R.pal.sp).includes(el)) start(s, el); else wrongCard(s, el);
  }
  // the picture leans in while a skill is at work; clicks are mapped back, and a click then is the beat
  const W = G.scenes.world, draw0 = W.draw, ptr0 = W.pointer;
  const camAt = () => { const s = R.last || (R.act && R.act.s), z = 1 + 0.42 * io(R.cam), cx = clamp(s ? s.x : 480, 480 / z, 960 - 480 / z), cy = clamp(s ? s.y - 46 : 300, 300 / z, 600 - 300 / z); return { z, x: 480 - (480 + (cx - 480)) * z, y: 300 - cy * z }; };
  const zoomed = () => R && world() === R.st && R.cam > 0.01 && (R.act || R.last);
  function veil(c, t) { // the area goes dim, only the spot, the companion and the pilot stay lit
    const st = R.st, s = R.last, v = R.cam, u = st.player, el = R.act ? R.act.el : kindNow(s), flatK = el === 'frost' || el === 'plain'; c.save(); c.fillStyle = `rgba(12,10,44,${0.5 * v})`; c.fillRect(-300, -300, 1600, 1300); glow(c, s.x, s.y - 20, 230, SKILL[el].c, 0.3 * v, 0.62);
    const L = [{ y: flatK ? s.y - 99 : s.y, f: () => drawSpot(c, s, t) }, { y: u.y, f: () => G.drawPlayer(c, u.x, u.y, { dir: u.dir, moving: st.moving, t }) }]; if (R.pal) L.push({ y: R.pal.y, f: () => drawPal(c, t) }); c.globalAlpha = Math.min(1, v * 3); L.sort((a, b) => a.y - b.y).forEach((q) => { c.save(); q.f(); c.restore(); }); c.restore(); if (R.act) drawRing(c, R.act);
  }
  function above(c) { // over everything of the area, its labels included
    const t = G.t; if (R.last && R.cam > 0.01) veil(c, t); drawParts(c); const q = R.stamp; if (q) { const k = pop(seg(t - q.t, 0.1, 0.5)), fly = q.fx != null && !q.wait; drawStamp(c, fly ? q.fx : q.x, fly ? q.fy : q.y, q.el, t, q.wait ? k : Math.max(0.5, Math.min(1, k) * (1 - 0.4 * seg(t - q.t, 0.9, 1.5)))); } drawTalk(c, t);
  }
  W.draw = function (c) {
    const on = R && world() === R.st && (demo.on || (has() && !peek().off)), q = zoomed() ? camAt() : null; c.save(); if (q) { c.translate(q.x, q.y); c.scale(q.z, q.z); }
    try { draw0.call(W, c); if (on && world() === R.st) above(c); } finally { c.restore(); } if (on && R) drawFind(c);
  };
  // a click on a waiting mark means the mark, never a wild creature or a piece of scenery that happens to be there
  const toMark = (type, x, y) => { const c = world().c, w = c.wild, h = G.terrain.hit; c.wild = []; G.terrain.hit = () => null; try { return ptr0.call(W, type, x, y); } finally { c.wild = w; G.terrain.hit = h; } };
  W.pointer = function (type, x, y) {
    if (R && R.act && world() === R.st) { if (type === 'down' && !G.ui.isBlocking()) sync(false); return undefined; } if (type === 'down') closeCard();
    if (zoomed()) { const q = camAt(); x = (x - q.x) / q.z; y = (y - q.y) / q.z; } const m = R && world() === R.st && R.stamp; return m && m.wait && Math.hypot(x - m.x, y - m.y) < 34 ? toMark(type, m.s.x, m.s.y + 2) : ptr0.call(W, type, x, y);
  };
  G.on('scene', (e) => { closeCard(); if (e.name !== 'world') { if (R) R.act = null; } if (demo.on && !(e.params && e.params.fwDemo)) endDemo(); });

  // =====================================================================
  // cards
  // =====================================================================
  const el_ = (...a) => G.ui.el(...a);
  let card = null; function closeCard() { if (card) { card = null; G.ui.removeLayer('fw'); } }
  const hasSkill = (m, el) => skillsOf(m.sp).includes(el);
  function setLead(m) { const T = G.S.team, i = T.indexOf(m); if (i < 0) return; T.splice(i, 1); T.unshift(m); commit(); sfx('buff'); }
  // the chosen companion comes to the front and goes on with the spot the pilot had clicked
  function leadAnd(m, s, modal) {
    const st = R && R.st; let n = 0; setLead(m); modal.close();
    const go = () => { if (!R || R.st !== st) return; if (R.pal && R.pal.uid === m.uid && !G.ui.isBlocking()) { emote('!', 1.2); touch(s); } else if (n++ < 15) later(100, go); };
    later(350, go);
  }
  function wrongCard(s, el) {
    const K = SKILL[el], T = G.S.team.filter((m) => hasSkill(m, el) && m.hp > 0), home = PLACES.filter((p) => G.PLANETS[p].el === el), tired = G.S.team.some((m) => hasSkill(m, el) && m.hp <= 0);
    const modal = G.ui.modal({ title: s.n, compact: true, body: [
      el_('div', { style: 'display:flex;gap:12px;align-items:center;margin-bottom:12px' }, [iconEl(el, 46), el_('div', {}, [el_('div', { style: 'font:20px var(--font-display);color:var(--firefly)', text: K.n }), el_('div', { class: 'muted', style: 'font-size:14px', text: K.d })])]),
      s.k.length > 1 ? el_('div', { style: 'display:flex;gap:6px;align-items:center;margin-bottom:10px;font-size:13px' }, [el_('span', { class: 'muted', text: LL('这里要接着用两手：', 'This one takes two skills in a row:') }), iconEl(s.k[0], 24, { off: stageOf(s) > 0 }), el_('span', { text: '→' }), iconEl(s.k[1], 24)]) : null,
      T.length ? el_('div', { style: 'display:grid;gap:8px' }, [...T.slice(0, 3).map((m) => el_('div', { class: 'card', style: 'display:flex;align-items:center;gap:10px;padding:6px 10px' }, [G.ui.monIcon(m.sp, 46), el_('div', { style: 'flex:1', text: nameOf(m) }), el_('button', { class: 'btn small primary', text: LL('让它领路', 'Let It Lead'), onclick: () => leadAnd(m, s, modal) })])), el_('div', { class: 'muted', style: 'font-size:12.5px', text: LL('领路的伙伴排在队伍第一位，遇到战斗也会第一个上场。', 'The partner in the lead stands first on your team, and is also the first into battle.') })])
        : el_('div', { style: 'font-size:14px;line-height:1.7', html: LL(`${tired ? '会这一手的伙伴累倒了，先让它恢复一下。' : `队伍里还没有会这一手的伙伴。<b>${G.ELS[el].name}</b>属性的星灵都会` + (el === 'plain' ? '，每颗星球的着陆点附近都常见到它们。' : `，去「${home.map((p) => G.PLANETS[p].name).join('」「')}」能认识它们。`)}<br><span class="muted">不急。这里会一直等着。</span>`, `${tired ? 'Your partner with this skill is worn out. Let it recover first.' : `No one on your team has this skill yet. Any <b>${G.ELS[el].name}</b> Lumen does` + (el === 'plain' ? ', and they are often seen near the landing site of every planet.' : `. You can meet them on ${home.map((p) => G.PLANETS[p].name).join(' or ')}.`)}<br><span class="muted">No hurry. This will still be here.</span>`) }),
    ], buttons: [{ label: LL('先看看别处', 'Look Elsewhere First') }] });
    if (R && R.pal) { emote('?', 1.6); }
  }

  const SNACK = [[LL('蜜芽饼', 'Honeybud Cake'), '#e8b45a', 'moss'], [LL('海盐冻', 'Sea-Salt Jelly'), '#7fcff0', 'tide'], [LL('烤坚果', 'Roasted Nuts'), '#c88a4a', 'flame']], likes = (sp) => hash(sp) % 3;
  const SAY = {
    moss: [LL('它把脚趾埋进土里，歪着头等了一会儿，好像在问你要不要也试试。', 'It buries its toes in the soil and waits a while with its head to one side, as if asking whether you\'d like to try.'), LL('它闻了闻你的袖子，在上面找到一粒你不知道的草籽。', 'It sniffs your sleeve and finds a grass seed there you didn\'t know about.'), LL('它晒太阳的时候，会往旁边挪一点，给你留个位置。', 'When it lies in the sun, it moves over a little to leave you room.')], tide: [LL('它吐了个泡泡，泡泡里倒映着一个很小的你。', 'It blows a bubble. In the bubble is a very small you, upside down.'), LL('它的尾巴在地上画了一道水痕，刚好是一个箭头，指着你。', 'Its tail draws a wet line on the ground. It happens to be an arrow, and it points at you.'), LL('它听了听风里的潮气，说（大概是说）明天会下雨。', 'It listens to the damp in the wind and says (probably) that it will rain tomorrow.')],
    flame: [LL('它靠过来，你的手一下子就不冷了。', 'It leans in, and all at once your hands aren\'t cold.'), LL('它打了个嗝，冒出一颗火星，自己先吓了一跳。', 'It hiccups, a spark pops out, and it is the first to be startled.'), LL('它盯着远处的光看了很久。火总是认得火。', 'It looks at a far-off light for a long time. Fire always knows fire.')], bolt: [LL('你伸手，它也伸手，啪的一下。它笑得很得意。', 'You put out a hand, it puts out a paw, and there\'s a snap. It looks very pleased with itself.'), LL('它把耳朵贴在你的通讯器上，学里面的杂音。', 'It puts its ear to your communicator and practices the static.'), LL('它跑了三圈停下来，看你有没有数清楚。', 'It runs three laps and stops, to see if you were counting.')],
    rock: [LL('它捡了一块石头放在你面前，又捡了一块放在自己面前。扯平了。', 'It puts a stone in front of you, then another in front of itself. Now you\'re even.'), LL('它坐下来的时候，地面轻轻点了一下头。', 'When it sits down, the ground gives a small nod.'), LL('它什么也没说。和它待在一起，不说话也很好。', 'It doesn\'t say anything. With this one, not talking is fine.')], gale: [LL('它张开翅膀挡在你前面，等一阵风过去，又若无其事地收起来。', 'It spreads its wings in front of you until the gust is past, then folds them as if nothing had happened.'), LL('它把一片叶子吹到你头上，转过头假装在看别处。', 'It blows a leaf onto your head, then turns away and pretends to look at something else.'), LL('它停在你旁边，羽毛还在轻轻地抖，像刚从很高的地方回来。', 'It lands beside you, feathers still trembling a little, as if back from somewhere very high.')],
    star: [LL('它抬头看天，你也抬头看天。白天的星星，它也看得见。', 'It looks up at the sky, so you look up too. It can see the stars even by day.'), LL('它眼睛里的光点动了动，排成一个你认不出来的图案。', 'The points of light in its eyes shift, and settle into a pattern you don\'t recognize.'), LL('它靠着你的影子坐下。它说影子也是一种夜晚。', 'It sits down against your shadow. Shadows, it says, are a kind of night.')], frost: [LL('它呵了一口气，在空气里画了朵花，三秒钟就没了。它又画了一朵。', 'It breathes out and draws a flower in the air. Three seconds, and it\'s gone. It draws another.'), LL('它的脚印边上结着一圈霜，整整齐齐。', 'There is a rim of frost around each of its footprints, all very neat.'), LL('它把额头贴在你的手背上，凉凉的，很认真。', 'It presses its forehead to the back of your hand. Cool, and very serious.')],
    brawl: [LL('它对着空气打了一套拳，最后一下停在你鼻尖前面，咧嘴一笑。', 'It shadowboxes a whole routine, stops the last punch just short of your nose, and grins.'), LL('它捏了捏你的胳膊，叹了口气，又拍了拍你的肩。', 'It squeezes your arm, sighs, and pats you on the shoulder.'), LL('它每赢一次，都要回头看你有没有看见。', 'Every time it wins, it looks back to see whether you saw.')], shade: [LL('你转过身，它不在。你转回来，它就在你影子里。', 'You turn around, and it\'s gone. You turn back, and there it is in your shadow.'), LL('它把一枚你昨天弄丢的扣子还给了你，没有解释。', 'It gives you back a button you lost yesterday. It offers no explanation.'), LL('它不喜欢太亮的地方，可是你站在哪里，它就站在哪里。', 'It doesn\'t like bright places. But wherever you stand, it stands there too.')],
    gear: [LL('它身上有一个齿轮转得比别的快一点。你靠近的时候，它就转得更快一点。', 'One of its gears turns a little faster than the rest. When you come close, it turns faster still.'), LL('它给你播放了一段录音：是你昨天的笑声。', 'It plays you a recording: you, laughing, yesterday.'), LL('它把一颗擦得很亮的螺母滚到你脚边，又滚回去。', 'It rolls a well-polished nut to your feet, then rolls it back again.')], venom: [LL('它想摸摸你，又把手缩回去，在自己身上擦了三遍才伸过来。', 'It wants to touch you, pulls back, wipes its hand on itself three times, and tries again.'), LL('它很小心地绕开你碰过的花，怕它们不喜欢自己。', 'It walks carefully around the flowers you touched, in case they don\'t like it.'), LL('它的皮肤变了一下颜色。那个颜色，好像是高兴。', 'Its skin changes color for a moment. That color is probably happiness.')],
    chime: [LL('它哼了一小段，停下来等你。你接上了，虽然跑了调。', 'It hums a few bars and waits for you. You pick up the tune, more or less in key.'), LL('它记得你每一种脚步声。今天的这种，它最喜欢。', 'It knows every kind of footstep you have. Today\'s is its favorite.'), LL('它把耳朵凑到你胸口听了一会儿，然后跟着打起了拍子。', 'It listens at your chest for a while, then starts tapping along.')], plain: [LL('它在你脚边打了个滚，露出肚子，又很快翻了回来。', 'It rolls over at your feet, shows its belly, and quickly rolls back.'), LL('它把你闻了一遍，好像在确认今天的你还是昨天的你。', 'It sniffs you all over, as if checking that you are the same you as yesterday.'), LL('它咬着你的鞋带走了两步，意思是：往这边。', 'It takes your shoelace in its teeth and walks two steps. Meaning: this way.')],
  };
  const AT = {
    verda: [LL('草在风里往同一个方向倒，它也跟着歪了歪头。', 'The grass all leans one way in the wind. It tilts its head to match.'), LL('它在树洞前面停了很久，跟里面的谁打了个招呼。', 'It stops at the tree hollow for a long time, and says hello to somebody inside.')], marea: [LL('它追着退下去的浪跑，浪回来的时候又尖叫着跑回来。', 'It chases the wave out, then comes shrieking back when the wave does.'), LL('它把贝壳翻过来又翻过去，确认里面没有人在家。', 'It turns the shell over, and over again, to make sure no one is home.')], pyra: [LL('地是热的，它走两步就换一只脚。', 'The ground is hot. Every two steps, it changes feet.'), LL('它远远看着火山，火山也远远地冒了一口烟。', 'It watches the volcano from far away. From far away, the volcano puffs back.')],
    volta: [LL('每次打雷，它都抬头看你：不是我干的。', 'Every time it thunders, it looks up at you: That wasn\'t me.'), LL('它的影子被闪电印在墙上，比它自己大了好多倍。', 'The lightning prints its shadow on the wall, many times bigger than it is.')], terron: [LL('它朝山谷喊了一声。山谷回答得比它响，它很不服气。', 'It shouts at the valley. The valley answers louder. It is not happy about this.'), LL('它在岩壁上找到一道划痕，拿自己的爪子比了比，还差一点。', 'It finds a scratch on the cliff and holds its own claw up to it. Not quite there yet.')], aeris: [LL('它往下看了一眼云海，然后悄悄站到你的内侧来。', 'It takes one look down at the clouds, then quietly moves to the inner side of you.'), LL('风太大的时候，它咬着你的衣角。', 'When the wind gets too strong, it holds the hem of your coat in its teeth.')],
    nebula: [LL('它伸手去碰一颗星，碰到了，吓得赶紧放下。', 'It reaches out to touch a star, touches it, and puts it down in a hurry.'), LL('这里没有回声。它靠得比平时近了一点。', 'There are no echoes here. It stays a little closer than usual.')], mire: [LL('它踩进泥里，拔出来的时候响了一声。它又踩了一次。', 'It steps in the mud, and there\'s a noise when it pulls its foot out. It does it again.'), LL('蘑菇在发光，它对着蘑菇做了个鬼脸。', 'The mushrooms are glowing. It makes a face at them.')], ferra: [LL('它敲敲墙，墙里有什么也敲了敲。', 'It knocks on the wall. Something in the wall knocks, too.'), LL('旧广播沙沙响，它端正地坐好，等着下一班车。', 'The old loudspeaker crackles. It sits up straight and waits for the next train.')],
    glacia: [LL('它滑了一跤，站起来看看你，又故意滑了一跤。', 'It slips, gets up, looks at you, and slips again on purpose.'), LL('它的呼吸变成一小团云，它追着那团云跑。', 'Its breath turns into a little cloud, and it runs after the cloud.')], agon: [LL('它向空空的看台鞠了一躬，自己给自己鼓掌。', 'It bows to the empty stands and gives itself a round of applause.'), LL('鼓声一响，它的腰就挺直了。', 'At the sound of the drum, its back goes straight.')], umbra: [LL('它数了数，你们有两个人，三个影子。', 'It counts. There are two of you, and three shadows.'), LL('天一直是傍晚，它就一直没有困。', 'It has been dusk the whole time, so it hasn\'t been sleepy the whole time.')], sona: [LL('它跺了跺脚，沙子唱了个「嗡」。它乐坏了。', 'It stamps, and the sand goes "voom." It is overjoyed.'), LL('它把耳朵贴在沙丘上，示意你也来听。', 'It puts its ear to the dune, and waves you over to listen.')],
  };
  const PAT = [LL('它眯起眼睛，往你手心里顶了顶。', 'It narrows its eyes and pushes its head into your palm.'), LL('它装作没在意，身体却往这边靠了过来。', 'It acts as if it hasn\'t noticed, but the rest of it is leaning your way.'), LL('它抖了抖，又把头伸回来：再一下。', 'It shakes itself, then puts its head back: again.'), LL('它安静下来，你能感觉到它的心跳。', 'It goes quiet. You can feel its heartbeat.')], HURT = [LL('它有点累，但一看见你就站了起来。', 'It is a little tired, but it got up as soon as it saw you.'), LL('它把受伤的那一边藏到身后。先带它去歇一歇吧。', 'It keeps its hurt side turned away from you. Take it somewhere to rest first.')];
  const lastSay = {};
  function openCard() {
    if (!R || !R.pal || demo.on) return; closeCard(); const p = R.pal, m = lead(); if (!m) return; p.nap = 0; p.still = 0; sfx('open'); const pid = R.st.planet.id, lay = G.ui.layer('fw'); card = lay;
    const line = el_('div', { class: 'fw-line', style: 'font-size:14px;line-height:1.6;min-height:45px;margin:6px 0 9px' }), hs = el_('span', { style: 'letter-spacing:1px;color:#ff8fa4;font-size:14px' }), row = el_('div', { style: 'display:flex;flex-wrap:wrap;gap:6px' });
    const upd = () => { const n = hearts(m.uid); hs.textContent = '♥'.repeat(n) + '♡'.repeat(5 - n); }, tell = (s) => { line.textContent = s; };
    const main = () => { row.replaceChildren(...[[LL('说话', 'Talk'), say], [LL('摸摸', 'Pet'), pat], [LL('点心', 'Snack'), snack], [LL('领路', 'Lead the Way'), swap], [LL('小物', 'Keepsake'), wear]].map(([l, f]) => el_('button', { class: 'btn small', text: l, onclick: f }))); };
    const back = (kids) => row.replaceChildren(...kids, el_('button', { class: 'btn small', text: LL('返回', 'Back'), onclick: () => { main(); tell(LL('它看着你。', 'It looks at you.')); } }));
    function say() { const hurt = m.hp < G.statsOf(m).hp * 0.35, L = hurt ? HURT : [...SAY[skillsOf(m.sp)[0] || 'plain'], ...AT[pid], ...(skillsOf(m.sp)[1] ? SAY[skillsOf(m.sp)[1]] : [])], w = L.filter((q) => q !== lastSay[m.uid]), s = G.pick(w); lastSay[m.uid] = s; tell(s); emote(hurt ? '?' : G.pick(['♪', '!', '♥']), 1.6); p.hop = 1; snd('note', hash(m.sp) % 5); }
    function pat() { const d = today(); d.pat = d.pat || {}; if (!d.pat[m.uid]) { d.pat[m.uid] = 1; addBond(m.uid, 1); commit(); } tell(G.pick(PAT)); for (let i = 0; i < 4; i++) later(i * 110, () => { if (R) sparks(p.x + (i - 1.5) * 9, p.y - p.h, '#ff9fb4', 2); }); emote('♥', 1.8); p.sq = 0.22; snd('puff'); upd(); }
    function snack() { const d = today(), left = 3 - (d.eat[m.uid] || 0); tell(left > 0 ? LL(`要给它哪一种？每样 20 星币。${bondN(m.uid) >= 9 ? `你记得它最喜欢${SNACK[likes(m.sp)][0]}。` : ''}`, `Which one? Each costs 20 Star Coins.${bondN(m.uid) >= 9 ? ` You remember that its favorite is ${SNACK[likes(m.sp)][0]}.` : ''}`) : LL('它拍了拍肚子，今天吃饱了。', 'It pats its belly. It has had enough for today.')); back(left > 0 ? SNACK.map(([n], i) => el_('button', { class: 'btn small', text: n, disabled: G.S.coins < 20, onclick: () => { if (G.S.coins < 20) return; G.S.coins -= 20; d.eat[m.uid] = (d.eat[m.uid] || 0) + 1; const fav = i === likes(m.sp); addBond(m.uid, fav ? 3 : 1); tell(fav ? LL(`它两口就吃完了${n}，然后看着你的口袋。这是它最喜欢的！`, `It finishes the ${n} in two bites, then looks at your pocket. This is its favorite!`) : LL(`它认真地吃完了${n}，把碎屑也舔干净了。`, `It eats up the ${n} with great care, and licks up the crumbs as well.`)); emote(fav ? '♥' : '♪', 2); p.hop = 1; sfx(fav ? 'heal' : 'ore'); commit(); upd(); main(); } })) : []); }
    function swap() { const o = G.S.team.filter((q) => q !== m && q.hp > 0); tell(o.length ? LL('换谁走在你身边？领路的也会第一个上场战斗。', 'Who should walk beside you? Whoever leads is also first into battle.') : LL('现在只有它能陪你走。', 'It\'s the only one who can walk with you right now.')); back(o.map((q) => { const b = el_('button', { class: 'btn small', title: nameOf(q), 'aria-label': nameOf(q), style: 'padding:3px 8px;display:flex;align-items:center;gap:3px', onclick: () => { setLead(q); closeCard(); later(200, () => { emote('!', 1.4); if (R && R.pal) R.pal.hop = 1; }); } }, [G.ui.monIcon(q.sp, 34), ...skillsOf(q.sp).map((x) => iconEl(x, 18))]); return b; })); }
    function wear() { const v = S(), own = PLACES.filter((q) => v.keep[q]); tell(own.length ? LL('戴上一件，它走过的地方就会留下一点痕迹。', 'Put one on, and it leaves a small trace wherever it walks.') : LL('每颗星球都藏着一个隐秘角落，里面各有一件小物。先在那颗星球找到四处地方吧。', 'Every planet hides a Hidden Corner with a keepsake inside. Find four places on that planet first.')); back(own.map((q) => el_('button', { class: ['btn small', v.wear === q && 'primary'], text: KEEP[q][0], title: KEEP[q][1], onclick: () => { v.wear = v.wear === q ? '' : q; tell(v.wear ? LL(`${KEEP[q][1]}（${KEEP[q][2]}）`, `${KEEP[q][1]} (Leaves ${KEEP[q][2]})`) : LL('它把小物收好了。', 'It has put the keepsake away.')); commit(); wear2(); } }))); function wear2() { const t0 = line.textContent; wear(); tell(t0); } }
    const w = 384, x = clamp(p.x + (p.x > 520 ? -w - 44 : 44), 12, 960 - w - 12), y = clamp(p.y - 150, 96, 600 - 190);
    lay.replaceChildren(el_('div', { class: 'panel fw-card', style: `position:absolute;left:${x}px;top:${y}px;width:${w}px;padding:11px 14px 13px;box-sizing:border-box` }, [el_('div', { style: 'display:flex;align-items:center;gap:8px' }, [el_('b', { style: 'font:19px var(--font-display);color:var(--firefly)', text: nameOf(m) }), ...skillsOf(m.sp).map((q) => iconEl(q, 24)), el_('span', { class: 'muted', style: 'font-size:12px;flex:1', text: skillsOf(m.sp).map((q) => SKILL[q].n).join(' / ') }), hs, el_('button', { class: 'ui-x', style: 'position:static', 'aria-label': LL('关闭', 'Close'), text: '✕', onclick: closeCard })]), line, row])); upd(); main(); say();
  }

  // =====================================================================
  // hidden corners
  // =====================================================================
  const KD = { // the keepsakes, drawn about 40 high
    verda(c, t) { c.lineCap = 'round'; const p = [[-14, 6], [-4, -8], [6, 4], [15, -6]]; ln(c, INK, 7, ...p); ln(c, '#e8c98a', 4, ...p); [[-14, 6, 2.4], [15, -6, -0.6], [1, -2, -1.6]].forEach((q) => leaf(c, q[0], q[1], 0.9, q[2] + Math.sin(t * 2) * 0.1, LEAF[1])); },
    marea(c, t) { E(c, 0, 0, 15); ink(c, '#7fd0f0', 2); E(c, 0, 0, 10.5); ink(c, '#bfeaff', 1.4); for (const q of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { E(c, q[0], q[1], 1.7); flat(c, INK); } }, pyra(c, t) { fire(c, 0, 13, 30, t, 0); }, volta(c) { c.lineJoin = 'round'; const p = [[5, -18], [-6, -4], [4, -2], [-5, 12], [3, 18]]; ln(c, INK, 8, ...p); ln(c, '#ffe35a', 4.6, ...p); c.beginPath(); c.ellipse(0, -3, 11, 6, 0.4, 0, TAU); c.lineWidth = 6.5; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3.4; c.strokeStyle = '#ffd23a'; c.stroke(); },
    terron(c) { P(c, [[-19, 13], [-7, -9], [-2, -2], [6, -16], [19, 13]]); ink(c, '#c08a5a', 2); P(c, [[6, -16], [1.6, -7], [6, -9], [9, -6], [10.5, -7]]); ink(c, '#fff6e4', 1.3); P(c, [[-12, 13], [-8, 7], [-4, 13]]); ink(c, '#ff8f6a', 1.2); }, aeris(c, t) { c.rotate(-0.6 + Math.sin(t * 1.5) * 0.12); E(c, 0, 0, 20, 7); ink(c, '#ffffff', 2); ln(c, '#7fc4c0', 1.8, [-24, 0], [17, 0]); for (let i = -2; i < 3; i++) ln(c, '#a9dcd8', 1.2, [i * 6 - 2, 0], [i * 6 + 3, -5]); },
    nebula(c, t) { glow(c, 4, -4, 34, '#c8b0ff', 0.6); for (const [w, col] of [[3, INK], [0, '#a98cf0']]) { c.beginPath(); c.moveTo(-24 - w, 18 + w); c.quadraticCurveTo(-6, 10 + w, 2, 2 + w); c.lineTo(-2 - w, -6 - w); c.quadraticCurveTo(-14 - w, 4, -24 - w, 18 + w); c.closePath(); flat(c, col); } starShape(c, 6, -6, 13, 0.35 + Math.sin(t) * 0.12); ink(c, '#efe6ff', 2); E(c, 6, -6, 3.4); flat(c, '#c5a2ff'); }, mire(c) { c.beginPath(); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const u = -15 + j * 6, m = [[u, -17], [17, u], [-u, 17], [-17, -u]][i]; c.lineTo(m[0], m[1]); c.lineTo(m[0] + [3, -3, -3, 3][i] * (i % 2 ? 1 : 1), m[1] + [3, 3, -3, -3][i]); } c.closePath(); ink(c, '#fff6e0', 1.6); rr(c, -11, -11, 22, 22, 2); flat(c, '#8fc470'); rr(c, -2.6, 0, 5.2, 9, 2); ink(c, '#fff', 1.2); c.beginPath(); c.arc(0, 1, 8, Math.PI, 0); c.closePath(); ink(c, '#d86ab8', 1.4); },
    ferra(c, t) { rr(c, -4, -4, 8, 22, 2); ink(c, '#b8c4d0', 1.8); for (let i = 0; i < 4; i++) ln(c, INK, 1.2, [-4, 2 + i * 4], [4, i * 4]); c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(Math.cos((i / 6) * TAU) * 13, -8 + Math.sin((i / 6) * TAU) * 8); c.closePath(); ink(c, '#dfe8f0', 2); ln(c, INK, 2, [-6, -8], [6, -8]); }, glacia(c, t) { c.rotate(Math.sin(t) * 0.2); c.scale(2.1, 2.1); c.fillStyle = INK; c.lineWidth = 5; c.save(); c.scale(1.08, 1.08); GLYPH.frost(c); c.restore(); c.fillStyle = '#dff6ff'; c.scale(0.92, 0.92); GLYPH.frost(c); },
    agon(c) { for (const q of [-1, 1]) { c.beginPath(); c.ellipse(q * 9, -4, 10, 6, q * 0.5, 0, TAU); c.lineWidth = 6.5; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3.6; c.strokeStyle = '#f0503c'; c.stroke(); ln(c, INK, 6.5, [0, 0], [q * 9, 18]); ln(c, '#f0503c', 3.6, [0, 0], [q * 9, 18]); } E(c, 0, -1, 5, 4.4); ink(c, '#ff7a5a', 1.6); }, umbra(c, t) { c.beginPath(); for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; c.lineTo(Math.cos(a) * (15 + Math.sin(i * 1.3 + t * 3) * 2), Math.sin(a) * (15 + Math.cos(i * 1.7 + t * 2) * 2)); } c.closePath(); ink(c, '#33245c', 2); for (const x of [-5, 5]) { E(c, x, -1, 2.6, 3.6); flat(c, '#fff3c8'); } }, sona(c, t) { note(c, -5, 9, 1.9, '#ffb0cc', 1); },
  };
  const drawKeep = (c, pid, x, y, z, t) => { c.save(); c.translate(x, y); c.scale(z, z); c.lineJoin = c.lineCap = 'round'; KD[pid](c, t); c.restore(); };
  let nk = null;
  const enterNook = (pid) => { const u = R.st.player, m = lead(); sfx('warp'); G.go('fw_nook', { pid, x: u.x, y: u.y, m }); };
  G.scenes.fw_nook = {
    enter(p) { const A = G.PLANETS[p.pid].areas[2]; nk = { pid: p.pid, A, m: p.m, t0: G.t, took: demo.on ? 0 : peek().keep[p.pid] ? 1 : 0, tk: 0, u: { x: 250, y: 494 }, go: 470, x: p.x, y: p.y, P: TR.get(A.id, A.walk).P, env: null }; nk.env = { sd: 3, side: -1, P: nk.P, pid: p.pid, rx: 60, ry: 18, peek: 0.8 }; if (G.hud.hide) G.hud.hide(); snd('harp', 2); },
    exit() { const back = nk; nk = null; if (back && G.hud.show) G.hud.show(); }, update(dt) { const u = nk.u, d = nk.go - u.x; nk.mv = Math.abs(d) > 3; if (nk.mv) u.x += Math.sign(d) * Math.min(Math.abs(d), 170 * dt); },
    pointer(type, x, y) {
      if (!nk || type !== 'down' || G.ui.isBlocking()) return; if (x < 150 && y > 535) { const q = nk; G.go('world', { planet: q.pid, area: q.A.id, x: q.x, y: q.y, resume: true }); sfx('warp'); return; }
      if (!nk.took && Math.hypot(x - 560, y - 400) < 62) { takeKeep(); return; } nk.go = clamp(x, 170, 470);
    },
    draw(c) {
      const n = nk, t = G.t, a = t - n.t0, A = n.A, P0 = n.P, E0 = n.env; c.save(); c.translate(480, 372); c.scale(1.42, 1.42); c.translate(-520, -330); G.drawBackdrop(c, A.backdrop, t); c.restore();
      let g = c.createLinearGradient(0, 380, 0, 600); g.addColorStop(0, mix(P0.grass[1], '#1a1640', 0.25)); g.addColorStop(1, mix(P0.grass[0], '#120e30', 0.55)); c.fillStyle = 'rgba(16,12,46,0.34)'; c.fillRect(0, 0, 960, 600); c.beginPath(); c.moveTo(0, 440); c.bezierCurveTo(240, 398, 700, 404, 960, 446); c.lineTo(960, 600); c.lineTo(0, 600); c.closePath(); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = rgba(P0.grass[3], 0.5); c.stroke();
      c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = 560 + (i - 2) * 46 + Math.sin(t * 0.4 + i) * 10; g = c.createLinearGradient(0, 0, 0, 480); g.addColorStop(0, rgba(P0.spark, 0.2)); g.addColorStop(1, rgba(P0.spark, 0)); c.beginPath(); c.moveTo(x - 120, 0); c.lineTo(x - 66, 0); c.lineTo(x + 40, 470); c.lineTo(x - 46, 470); c.closePath(); c.fillStyle = g; c.fill(); } c.restore();
      const el = G.PLANETS[n.pid].el; for (const [x, y, z, sd] of [[784, 462, 1.35, 1], [350, 436, 0.9, 6]]) { c.save(); c.translate(x, y); c.scale(z, z); D[el === 'chime' ? 'gear' : el](c, 1, t + sd, Object.assign({}, E0, { sd })); c.restore(); }
      for (let i = 0; i < 16; i++) { const x = 90 + ((i * 97) % 800), y = 470 + ((i * 53) % 110), k = pop(seg(a, 0.2 + i * 0.05, 0.7 + i * 0.05)); flower(c, x, y, 6 + (i % 3) * 2, P0.flower[i % P0.flower.length], i, k); }
      shade(c, 560, 470, 74, 16, 0.4); c.beginPath(); c.moveTo(500, 470); c.quadraticCurveTo(496, 432, 526, 424); c.lineTo(596, 424); c.quadraticCurveTo(626, 432, 620, 470); c.quadraticCurveTo(560, 486, 500, 470); ink(c, P0.rock[1], 2.4); E(c, 560, 425, 40, 10); ink(c, P0.rock[2], 2); for (let i = 0; i < 5; i++) leaf(c, 506 + i * 26, 470 + (i % 2) * 5, 1.1, -1.2 + i * 0.3, P0.leaf[i % 3]);
      const q = n.took && n.tk ? seg(t - n.tk, 0, 1.4) : 0; if (!n.took || (n.tk && q < 1)) { const y = 386 + Math.sin(t * 1.8) * 5 - bell(q) * 90, x = lerp(560, n.u.x, io(q)), yy = lerp(y, 420, io(q)); glow(c, x, yy, 92, P0.spark, 0.65 + 0.1 * Math.sin(t * 3)); for (let i = 0; i < 8; i++) { const r = t * 0.5 + (i / 8) * TAU; ln(c, rgba(P0.spark, 0.5), 3, [x + Math.cos(r) * 42, yy + Math.sin(r) * 42], [x + Math.cos(r) * 58, yy + Math.sin(r) * 58]); } drawKeep(c, n.pid, x, yy, 1.5 * (1 - q * 0.6), t); } else { c.save(); c.globalAlpha = 0.35; drawKeep(c, n.pid, 560, 396, 1.1, t); c.restore(); }
      const u = n.u; if (n.m) { const b = bodyOf(n.m.sp), px = u.x - 66, z = 1.35; c.save(); c.translate(px, u.y - 6); c.scale(z, z); G.drawCreature(c, n.m.sp, 0, b.kind === 'fly' ? -b.alt - 4 + Math.sin(t * 2.2) * 3 : -Math.abs(Math.sin(t * 7)) * (n.mv ? 4 : 0), b.size, { flip: true, t, lum: n.m.lum }); c.restore(); } c.save(); c.translate(u.x, u.y); c.scale(1.35, 1.35); G.drawPlayer(c, 0, 0, { dir: 1, moving: n.mv, t }); c.restore();
      for (let i = 0; i < 26; i++) { const f = (t * (0.05 + (i % 5) * 0.012) + i * 0.137) % 1, x = ((i * 137) % 960) + Math.sin(t * 0.6 + i) * 22; glow(c, x, 580 - f * 540, 7 + (i % 3) * 3, P0.spark, bell(f) * 0.8); }
      c.fillStyle = '#0e0a26'; for (const s of [0, 1]) { c.save(); if (s) { c.translate(960, 0); c.scale(-1, 1); } c.beginPath(); c.moveTo(0, 0); c.lineTo(250, 0); c.bezierCurveTo(140, 30, 120, 90, 84, 150); c.bezierCurveTo(50, 220, 92, 300, 58, 380); c.bezierCurveTo(40, 440, 84, 500, 110, 600); c.lineTo(0, 600); c.closePath(); c.fill(); for (let i = 0; i < 7; i++) { c.save(); c.translate(100 - i * 5, 40 + i * 78); c.rotate(0.5 + Math.sin(t * 0.8 + i) * 0.06); c.beginPath(); c.moveTo(-30, 0); c.quadraticCurveTo(20, -26, 66, 4); c.quadraticCurveTo(16, 20, -30, 0); c.fill(); c.restore(); } c.restore(); }
      c.textAlign = 'center'; c.textBaseline = 'middle'; const al = out(seg(a, 0.3, 1)); c.globalAlpha = al; c.font = `28px ${FD}`; c.lineWidth = 6; c.strokeStyle = 'rgba(14,10,38,0.85)'; const ttl = LL(`${G.PLANETS[n.pid].name} · 隐秘角落`, `${G.PLANETS[n.pid].name} · Hidden Corner`); c.strokeText(ttl, 480, 64); c.fillStyle = '#fff3c4'; c.fillText(ttl, 480, 64); c.globalAlpha = 1;
      c.font = `15px ${FT}`; if (n.took && (!n.tk || q >= 1)) { const K = KEEP[n.pid], w = c.measureText(K[1]).width + 60; rr(c, 480 - w / 2, 522, w, 58, 14); ink(c, '#fff6e0', 2.2); c.fillStyle = '#8a4a2a'; c.font = `19px ${FD}`; c.fillText(K[0], 480, 540); c.fillStyle = '#3a3150'; c.font = `15px ${FT}`; c.fillText(K[1], 480, 563); } else if (!n.took) { c.lineWidth = 5; c.strokeStyle = INK; const s = LL('点一下石台上的东西', 'Click what\'s on the stone stand'); c.strokeText(s, 560, 496); c.fillStyle = '#fff'; c.fillText(s, 560, 496); }
      if (!demo.on) { rr(c, 24, 548, 104, 34, 17); ink(c, '#243a66', 2); c.fillStyle = '#eaf3ff'; c.font = `16px ${FD}`; c.fillText(LL('回到外面', 'Go Back'), 76, 566); } if (a < 0.6) { c.fillStyle = `rgba(255,250,225,${1 - a / 0.6})`; c.fillRect(0, 0, 960, 600); }
    },
  };
  function takeKeep() {
    const n = nk; if (!n || n.took) return; n.took = 1; n.tk = G.t; snd('sparkle'); snd('harp', 4); later(1300, () => sfx('levelup')); if (demo.on) return; const v = S(), c = 200 + 60 * G.planetRank(n.pid); if (v.keep[n.pid]) return; v.keep[n.pid] = 1; if (!v.wear) v.wear = n.pid; G.S.coins += c; commit(); later(1500, () => G.ui.toast(LL(`得到了「${KEEP[n.pid][0]}」和 ${c} 星币。点一下同行的伙伴，在「小物」里可以换着戴。`, `You got ${KEEP[n.pid][0]} and ${c} Star Coins. Click the partner walking with you to change what it wears, under Keepsake.`), 4600));
  }

  // =====================================================================
  // the notebook on the ship
  // =====================================================================
  const maps = {};
  function mapOf(pid, a) { // the area seen from above, small
    if (maps[a.id]) return maps[a.id]; const cv = document.createElement('canvas'); cv.width = 480; cv.height = 300; const c = cv.getContext('2d'); c.scale(0.5, 0.5); G.drawBackdrop(c, a.backdrop, 3); const w = a.walk || { x0: 40, y0: 320, x1: 920, y1: 570 }; try { const T = TR.get(a.id, w); TR.drawGround(c, T, 3, {}); for (const r of T.rows || []) TR.drawRow(c, T, r, 3, {}); for (const e of T.ents.slice().sort((p, q) => p.y - q.y)) TR.drawEnt(c, T, e, 3, {}, {}, {}); } catch (e) { console.error(e); } return (maps[a.id] = cv);
  }
  function open(pid) {
    const v = S(); pid = pid || (R && world() && R.st.planet.id) || PLACES.find((p) => placeSpots(p).some((s) => v.seen[s.id] && !v.found[s.id])) || PLACES[0];
    const box = el_('div', { class: 'fw-book' }), tabs = el_('div', { style: 'display:flex;flex-wrap:wrap;gap:5px;margin-bottom:9px' }), page = el_('div');
    const HIDDEN = LL('？？ 要等航线打开之后才能翻看', '?? Opens once you have the route there');
    const known = (p) => G.PLANETS[p].unlock == null || G.S.flags[G.PLANETS[p].unlock] || placeSpots(p).some((s) => v.seen[s.id]);
    const show = (p) => {
      pid = p; tabs.replaceChildren(...PLACES.map((q) => { const n = placeSpots(q).filter((s) => v.found[s.id]).length, N = placeSpots(q).length; return el_('button', { class: ['tab', q === p && 'active'], disabled: !known(q), style: `padding:4px 9px;font-size:13px;${q === p ? 'color:var(--firefly);border-color:var(--firefly);' : ''}`, text: known(q) ? LL(`${G.PLANETS[q].name.replace(/星$/, '')} ${n}/${N}`, `${G.PLANETS[q].name.replace(/^the /i, '')} ${n}/${N}`) : LL('？？', '??'), title: known(q) ? null : HIDDEN, onclick: () => show(q) }); }), ...(PLACES.every(known) ? [] : [el_('span', { class: 'muted', style: 'align-self:center;font-size:12px', text: HIDDEN })]));
      const L = placeSpots(p), A = G.PLANETS[p].areas.slice(0, 3), cells = A.map((a) => {
        const cv = el_('canvas', { width: 480, height: 300, style: 'width:240px;height:150px;border-radius:10px;border:2px solid var(--line);display:block' }), c = cv.getContext('2d'); c.drawImage(mapOf(p, a), 0, 0); c.fillStyle = 'rgba(12,16,50,0.2)'; c.fillRect(0, 0, 480, 300); const ss = SPOTS[a.id] || [];
        for (const s of ss) { if (s.nook && !v.found[s.id] && count(p) < NEED) continue; const f = v.found[s.id], x = s.x / 2, y = s.y / 2 - 8; if (f || v.seen[s.id] || s.nook) { if (f) glow(c, x, y, 34, '#ffe9a0', 0.8); icon(c, s.k[0], x - (s.k[1] ? 9 : 0), y, 15, { off: !f }); if (s.k[1]) icon(c, s.k[1], x + 13, y + 5, 15, { off: !f }); } }
        const un = ss.filter((s) => !v.seen[s.id] && !v.found[s.id] && !s.nook).length; return el_('div', {}, [cv, el_('div', { style: 'display:flex;justify-content:space-between;font-size:13px;margin-top:4px' }, [el_('b', { text: a.name }), el_('span', { class: 'muted', text: un ? LL(`还有 ${un} 处没走到`, `Places left: ${un}`) : `${ss.filter((s) => v.found[s.id]).length}/${ss.filter((s) => !s.nook || v.found[s.id] || count(p) >= NEED).length}` })])]);
      });
      const rows = L.filter((s) => (v.found[s.id] || v.seen[s.id]) && !s.nook).map((s) => el_('div', { style: 'display:flex;gap:7px;align-items:center;font-size:13px;min-height:25px' }, [...s.k.map((k) => iconEl(k, 21, { off: !v.found[s.id] })), el_('b', { style: 'white-space:nowrap', text: s.n }), el_('span', { class: 'muted', style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap', title: s.line, text: v.found[s.id] ? s.line : LL(`等一位会「${s.k.map((k) => SKILL[k].n).join('」「')}」的伙伴`, `Needs a partner with ${s.k.map((k) => SKILL[k].n).join(' and ')}`) })]));
      const kc = el_('canvas', { width: 104, height: 104, style: 'width:52px;height:52px;flex:none' }), k2 = kc.getContext('2d'), own = v.keep[p]; E(k2, 52, 52, 49); k2.fillStyle = own ? '#fff3d0' : '#24365f'; k2.fill(); if (own) drawKeep(k2, p, 52, 52, 1.7, 1); else { k2.fillStyle = '#6f83b4'; k2.font = `52px ${FD}`; k2.textAlign = 'center'; k2.textBaseline = 'middle'; k2.fillText(LL('？', '?'), 52, 56); }
      const nook = L.find((s) => s.nook), n4 = count(p), kt = own ? LL(`${KEEP[p][0]}：${KEEP[p][1]}`, `${KEEP[p][0]}: ${KEEP[p][1]}`) : v.found[nook.id] ? LL(`「${nook.n}」已经打开了，里面有什么在发光。`, `${nook.n} is open now. Something is glowing inside.`) : n4 >= NEED ? LL(`隐秘角落有了动静：「${nook.n}」，要先「${SKILL[nook.k[0]].n}」再「${SKILL[nook.k[1]].n}」。`, `Something stirs in the Hidden Corner: ${nook.n}. It takes ${SKILL[nook.k[0]].n} first, then ${SKILL[nook.k[1]].n}.`) : LL(`在这颗星球再找到 ${NEED - n4} 处，隐秘角落就会露出来。`, `Places still to find on this planet before its Hidden Corner appears: ${NEED - n4}.`);
      page.replaceChildren(el_('div', { style: 'display:grid;grid-template-columns:repeat(3,240px);gap:14px;justify-content:center' }, cells), el_('div', { style: 'display:flex;gap:10px;align-items:center;margin:9px 0;font-size:13.5px' }, [kc, el_('span', { text: kt })]), el_('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:2px 16px' }, rows.length ? rows.map((r) => { r.style.minWidth = 0; return r; }) : [el_('span', { class: 'muted', text: LL('这里还没有走过。带着伙伴去看看吧。', 'You haven\'t walked here yet. Bring a partner and take a look.') })]));
    };
    const off = el_('button', { class: 'btn small', text: v.off ? LL('让伙伴出来同行', 'Let Partner Walk Along') : LL('让伙伴留在胶囊里', 'Keep Partner in Capsule'), onclick: () => { v.off = v.off ? 0 : 1; off.textContent = v.off ? LL('让伙伴出来同行', 'Let Partner Walk Along') : LL('让伙伴留在胶囊里', 'Keep Partner in Capsule'); commit(); } });
    box.append(el_('div', { style: 'display:flex;align-items:center;gap:12px;margin-bottom:8px;font-size:13.5px' }, [el_('span', { style: 'flex:1', text: LL(`一起找到 ${total()} / ${Object.keys(BY).length} 处　用过 ${Object.keys(v.used).length} / ${ELS.length} 手　合拍 ${v.sync} 次　小物 ${Object.keys(v.keep).length} / ${PLACES.length}`, `Found ${total()}/${Object.keys(BY).length} · Skills ${Object.keys(v.used).length}/${ELS.length} · In time ${v.sync} · Keepsakes ${Object.keys(v.keep).length}/${PLACES.length}`) }), off]), tabs, page); show(pid); return G.ui.modal({ title: LL('同行札记', 'Companion Journal'), wide: true, body: box });
  }
  G.shipExt = G.shipExt || [];
  G.shipExt.push((room) => (room !== 'hangar' || !has() ? [] : [{ id: 'fw_book', x: 562, y: 512, hw: 26, h: 62, label: LL('同行札记', 'Companion Journal'), mark: null, onClick: () => open(), draw: (c, t, h) => {
    c.save(); c.translate(562, 512); c.lineJoin = c.lineCap = 'round'; shade(c, 0, 2, 24, 6); rr(c, -4, -30, 8, 30, 2); ink(c, '#a9793a', 1.8); rr(c, -14, -5, 28, 6, 3); ink(c, '#8a5f2c', 1.8); c.translate(0, -36 - (h ? 2 : 0)); P(c, [[-25, 6], [-22, -14], [0, -9], [0, 11]]); ink(c, '#fff6e0', 1.8); P(c, [[25, 6], [22, -14], [0, -9], [0, 11]]); ink(c, '#fffaf0', 1.8); for (let i = 0; i < 3; i++) { ln(c, '#c8b48a', 1.4, [-18, -7 + i * 5], [-5, -4 + i * 5]); } c.save(); c.translate(11, 0); c.scale(0.8, 0.8); c.fillStyle = '#f0906a'; GLYPH.plain(c); c.restore(); ln(c, '#ff7f6a', 3, [2, -9], [2, 14 + Math.sin(t * 2) * 1.5]); const q = (t * 0.35) % 1; leaf(c, -12 + q * 22, -16 - bell(q) * 12, 0.7 * bell(q) + 0.01, q * 5, LEAF[1]); c.restore();
  } }]));
  if (G.addExtra) G.addExtra({ id: 'follow', label: LL('札记', 'Journal'), open: () => open() });

  // ---------- quest entries ----------
  const nUsed = () => Object.keys(peek().used).length, nPair = () => Object.keys(peek().found).filter((k) => BY[k] && BY[k].k.length > 1 && !BY[k].nook).length, nKeep = () => Object.keys(peek().keep).length;
  if (G.quests && G.quests.add) [
    ['fw_1', LL('它好像看见了什么', 'It Seems to Have Seen Something'), LL('队伍第一位的星灵会走在你身后。很多旧东西没有坏，只是很久没见过光。看到地上有闪光的地方，就让它露一手。', 'The first Lumen on your team walks behind you. Many old things aren\'t broken. They just haven\'t seen light for a long time. Where you see a glint on the ground, let your partner show what it can do.'), 1, () => total(), { coins: 120, items: { potion: 2 } }], ['fw_2', LL('各有各的一手', 'To Each Its Own'), LL('不同属性的伙伴会不同的本事。用过 5 种。', 'Partners of different elements have different skills. Use 5 kinds.'), 5, nUsed, { coins: 300, items: { capsule2: 2 } }],
    ['fw_3', LL('两个人的主意', 'Two Heads Together'), LL('有些地方要先后用两种本事。解开 1 处。', 'Some places need two skills, one after the other. Solve 1 of them.'), 1, nPair, { coins: 260, items: { capsule2: 1 } }], ['fw_4', LL('走走停停', 'Walk a Little, Stop a Little'), LL('和伙伴一起找到 10 处地方。', 'Find 10 places with your partners.'), 10, total, { coins: 400, items: { potion2: 2 } }], ['fw_5', LL('门后面的光', 'The Light Behind the Door'), LL('找到一处隐秘角落，带回里面的小物。', 'Find a Hidden Corner and bring back the keepsake inside.'), 1, nKeep, { coins: 400, items: { cure: 2 } }],
    ['fw_6', LL('正好是时候', 'Right on Time'), LL('使用本事时和伙伴合拍 20 次。', 'Be in time with your partner 20 times when using a skill.'), 20, () => peek().sync, { coins: 500, items: { battery: 1 } }], ['fw_7', LL('十四手', 'All Fourteen'), LL('十四种本事全都用过一遍。', 'Use each of the fourteen skills at least once.'), 14, nUsed, { coins: 900, items: { capsule3: 1 } }], ['fw_8', LL('走过四十处', 'Forty Places Walked'), LL('和伙伴一起找到 40 处地方。', 'Find 40 places with your partners.'), 40, total, { coins: 1200, items: { potion3: 1 } }],
    ['fw_9', LL('十三盏门灯', 'Thirteen Door Lamps'), LL('找齐十三处隐秘角落里的小物。', 'Collect the keepsakes from all thirteen Hidden Corners.'), 13, nKeep, { coins: 2600, items: { capsule3: 2 } }], ['fw_10', LL('哪里都有我们的脚印', 'Our Prints Are Everywhere'), LL(`走遍十三颗星球的 ${Object.keys(BY).length} 处地方。`, `Visit all ${Object.keys(BY).length} places on the thirteen planets.`), Object.keys(BY).length, total, { coins: 5000, items: { capsule3: 3 } }],
  ].forEach((q, i) => G.quests.add({ id: q[0], title: q[1], desc: q[2], goal: q[3], value: q[4], reward: q[5], req: i ? ['m_launch', 'fw_1'] : ['m_launch'], tag: LL('同行', 'Walking Together') }));

  // =====================================================================
  // recording: nothing is written to the save
  // =====================================================================
  function endDemo() { demo.on = false; demo.step = 0; demo.found = {}; demo.lead = null; demo.wear = ''; demo.onDone = null; }
  // o: auto (default true) the companion starts by itself after `wait` seconds and the ring is hit; spot: 'areaId#i' or index; step: 1 = second half of a pair; wear: planet id of a keepsake; walk: the pilot walks up first
  function runDemo(pid, aid, sp, o) {
    o = Object.assign({ auto: true, wait: 1.1 }, o || {}); if (!SPOTS[aid]) aid = pid + '_1'; const L = SPOTS[aid], sk = skillsOf(sp); let s = typeof o.spot === 'string' ? BY[o.spot] : o.spot != null ? L[o.spot] : null; const st0 = (q) => (o.step ? q.k[1] : q.k[0]);
    if (!s) s = L.find((q) => sk.includes(st0(q)) && q.k.length === 1) || L.find((q) => sk.includes(st0(q))); if (!s) { console.warn('G.follow.demo: no spot for', sp, 'in', aid); return null; }
    Object.assign(demo, { on: true, found: {}, step: o.step || 0, auto: o.auto, wear: o.wear || '', onDone: o.onDone || null, lead: { sp, uid: 'demo', lum: !!o.lum, hp: 1, nick: o.nick } }); if (s.k[0] === 'frost') delete iceArea[s.id]; iceArea = {};
    const side = o.side || (s.x > 480 ? -1 : 1), gap = (s.pool || s.k.includes('frost') ? s.rx : s.hw) + 46, x = clamp(s.x + side * (gap + (o.walk ? 150 : 0)), 40, 920); G.go('world', { planet: pid, area: aid, x, y: s.y + 8, fwDemo: 1 }); demo.on = true; const st = world(); if (!st) return null; st.banner = 99; st.player.dir = -side; tick(st); if (R && R.pal) { R.pal.x = clamp(st.player.x + side * 52, 26, 934); R.pal.dir = -side; if (R.pal.kind !== 'fly') { const q = st.T.nav.nearest(R.pal.x, R.pal.y, st.player); R.pal.x = q.x; R.pal.y = q.y; } }
    const go = () => { if (world() === st && R && !R.act && R.pal) touch(s); }; if (o.auto) later(o.wait * 1000, go); demo.fetch = o.auto ? (q) => later(700, () => { if (world() === st) toMark('down', q.x, q.y + 2); }) : null;
    return { spot: s, start: go, x: s.x, y: s.y, dur: DUR[st0(s)] };
  }
  const demoNook = (pid, sp, auto) => { Object.assign(demo, { on: true, found: {}, step: 0, auto: true, lead: { sp, uid: 'demo', hp: 1 } }); G.go('fw_nook', { pid, x: 480, y: 480, m: demo.lead, fwDemo: 1 }); demo.on = true; if (auto !== false) later(2400, () => nk && takeKeep()); };

  G.follow = { SPOTS, SKILL, KEEP, PLACES, placeSpots, skillsOf, open, demo: runDemo, demoNook, endDemo, state: () => peek(), run: () => R, card: openCard, bodyOf, draw: D };
})();
