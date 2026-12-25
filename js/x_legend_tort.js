// 传说支线「负城而行」: tracking 负城玄龟 (legend_tort), a giant that never stays. State: G.S.flags.lg_tort_st.
//   step 0  foreshadowing: old prints on 翠原星 / 炽岩星 (any time)      1  薜荔 met: find a fresh print on each of three planets
//        2  three seeds and three tiles found, go back to her            3  bring earth of the three planets to the empty tower base
//        4  the bed is planted: water it three times (one raid)          5  in bloom: leave, it only comes when nobody waits
//        6  it stands on the old base: battle                            7  it wandered off: track it again, battle where it rests
//        8  caught, tell 薜荔                                            9  finished; the bed gives a small harvest now and then
// The wanderer is always in exactly one area (st.site) and moves on after a while unless the player is there. Other
// areas of the same planet show faint prints that point the way; the quest log names the planet and what 薜荔 made out.
(function () {
  const G = window.G, TAU = Math.PI * 2;
  const SP = 'legend_tort', LV = 42, STAY = 8 * 60e3, HARVEST = 20 * 60e3, HER = LL('薜荔', 'Ivy'), BASE = 'terron_3', CAMP = 'terron_1';

  // where the prints lie; the giant itself stands at the same place
  const SITES = {
    verda_1: { x: 746, y: 412, hint: LL('能闻到花海和溪水的味道', 'You can smell a sea of flowers and a stream') }, verda_2: { x: 746, y: 424, hint: LL('有蘑菇孢子落在花粉上', 'Mushroom spores are settling on the pollen') }, verda_3: { x: 470, y: 417, hint: LL('那里很暗，树根比人还粗', 'It\'s very dark, and the roots are thicker than a person') },
    terron_1: { x: 248, y: 471, hint: LL('风里有篷布和机油的味道，离人很近', 'The wind smells of canvas and engine oil; people are close by') }, terron_2: { x: 772, y: 428, hint: LL('每一步都有回声', 'Every step has an echo') }, terron_3: { x: 662, y: 516, hint: LL('脚下踩的是整块的旧石板', 'The ground underfoot is old, unbroken flagstone') },
    aeris_1: { x: 350, y: 425, hint: LL('听得见起重机和船帆', 'You can hear cranes and ship sails') }, aeris_2: { x: 190, y: 420, hint: LL('隔着云，走在一段一段的桥上', 'Clouds all round, and one length of bridge after another') }, aeris_3: { x: 368, y: 478, hint: LL('风大得花都贴着地开', 'The wind is so strong the flowers grow flat to the ground') },
  };
  const PLANETS = ['verda', 'terron', 'aeris'], OLD = { verda_2: [746, 424], pyra_1: [266, 457] };
  const SEED = { verda: 'lgt_seed_verda', terron: 'lgt_seed_terron', aeris: 'lgt_seed_aeris' }, SOIL = { ore_moss: 2, ore_rock: 2, ore_gale: 2 };
  Object.assign(G.ITEMS, {
    lgt_seed_verda: { name: LL('垂铃藤种', 'Bellvine Seed'), kind: 'story', desc: LL('在翠原星的巨大脚印里找到的藤种，外皮带着细绒。薜荔也许认得。', 'A vine seed found in a giant footprint on Verda, its husk covered in fine down. Ivy might recognize it.') },
    lgt_seed_terron: { name: LL('缝衣苔囊', 'Stitchmoss Pod'), kind: 'story', desc: LL('在嶙峋星的巨大脚印里找到的苔囊，能把裂开的石头一针一针缝起来。', 'A moss pod found in a giant footprint on Terron. Its moss can sew cracked stone together, stitch by stitch.') },
    lgt_seed_aeris: { name: LL('归灯花籽', 'Homelamp Seed'), kind: 'story', desc: LL('在穹风星的巨大脚印里找到的花籽，握久了，掌心会有一点光。', 'A flower seed found in a giant footprint on Aeria. Hold it long enough and a little light shows in your palm.') },
    lgt_tile: { name: LL('刻字的瓦片', 'Inscribed Tile'), kind: 'story', desc: LL('和种子落在一起的旧瓦，背面刻着字。拼起来大概是一段话。', 'An old tile that lay beside the seeds, with words carved on the back. Put together, they probably make a passage.') },
  });

  // ---------- state ----------
  const fresh = () => ({ step: 0, fs: {}, found: [], site: '', mv: 0, tries: 0, grow: 0, wins: 0, raid: 0, away: 0, here: 0, hv: 0 });
  const ST = () => { const F = G.S.flags; if (!F.lg_tort_st || typeof F.lg_tort_st !== 'object') F.lg_tort_st = fresh(); return F.lg_tort_st; };
  const open = () => !!G.S.flags.boss_terron;
  const plOf = (a) => a.split('_')[0];
  const areaOf = (a) => { const p = G.PLANETS[plOf(a)]; return p && p.areas.find((x) => x.id === a); };
  const areaName = (a) => { const r = areaOf(a); return r ? r.name : a; };
  const plName = (p) => (G.PLANETS[p] ? G.PLANETS[p].name : p);
  const say = (lines, who, done) => G.ui.dialog(lines, { speaker: who || '', onDone: done });
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) {} };
  const here = () => (G.sceneName === 'world' && G.sceneParams ? G.sceneParams.area : '');
  const itemName = (id) => (G.ITEMS[id] ? G.ITEMS[id].name : id);
  const give = (id, n) => { G.addItem(id, n); G.ui.toast(LL(`获得了 ${itemName(id)} ×${n}`, `Received ${itemName(id)} ×${n}`), 2600); };
  // log entries stay hidden until their gate is open; a gate is a finished record without a quest of its own
  const gate = (k) => { const Q = G.S.quests || (G.S.quests = {}); if (!Q['lg_tort_g' + k]) Q['lg_tort_g' + k] = { p: 1, done: 1 }; };
  function setStep(n) { const s = ST(); s.step = n; s.last = Date.now(); gate(n); G.save(); G.quests.evaluate && G.quests.evaluate(); G.hud.refresh(); }

  // ---------- the wanderer ----------
  const tracking = (s) => s.step === 1 || s.step === 7;
  function pickSite(s) {
    const ps = PLANETS.filter((p) => (s.step === 7 || !s.found.includes(p)) && G.PLANETS[p] && G.planetUnlocked(G.PLANETS[p]));
    const all = Object.keys(SITES).filter((a) => ps.includes(plOf(a)) && a !== s.site && !(s.step === 7 && a === BASE)); // the bed takes up the old base by then
    const other = all.filter((a) => plOf(a) !== plOf(s.site || '_'));
    s.site = G.pick(other.length ? other : all) || 'terron_2'; s.mv = Date.now() + STAY; s.here = 0;
  }
  function drift() { // moves on when its time is up, never under the eyes of the player and never while it rests in the open
    const s = ST();
    if (!tracking(s)) return s;
    if (!SITES[s.site]) pickSite(s);
    else if (Date.now() >= s.mv && !s.here && G.sceneName !== 'battle' && here() !== s.site) pickSite(s);
    return s;
  }
  const where = () => { const s = drift(), m = Math.max(1, Math.ceil((s.mv - Date.now()) / 60e3)); return LL(`现在它在「${plName(plOf(s.site))}」：${SITES[s.site].hint}。` + (s.here ? '它停下来了，正在那里歇脚。' : `大约 ${m} 分钟后它会再走。跟着浅脚印的方向找。`), `It's on ${plName(plOf(s.site))} now. ${SITES[s.site].hint}. ` + (s.here ? "It has stopped there to rest." : `It will move on in about ${m} min. Follow the way the faint prints point.`)); };

  // ---------- quest log ----------
  function addQuests() {
    const q = (id, need, o) => { o.id = 'lg_tort_q' + id; o.req = ['lg_tort_g' + need]; o.tag = LL('传说', 'Legend'); o.goal = o.goal || 1; G.quests.add(o); }; // o is passed on as it is: some `desc` are getters
    const past = (n) => () => (ST().step >= n ? 1 : 0);
    q(0, 'f', { title: LL('比脚架还宽的脚印', 'Prints Wider than Landing Gear'), goal: 2, reward: { coins: 200 }, desc: LL('你在路边见到一个石柱压出来的圆坑。听说翠原星的苔毯林地和炽岩星的余烬营地各有一个，去看看是不是同一位留下的。', 'By the path you came on a round pit pressed by something like a stone pillar. They say there is one in Mosscarpet Woods on Verda and one at Ember Camp on Ignea. Go and see whether the same visitor left them both.'),
      value: () => (ST().step >= 1 ? 2 : Object.keys(ST().fs).length) });
    q(1, 'o', { title: LL('赭石营的植物学者', 'The Botanist of Ochre Camp'), reward: { coins: 300 }, desc: LL('嶙峋星的赭石营来了一位植物学者，逢人就打听一种圆形的脚印。去听听她怎么说。', 'A botanist has come to Ochre Camp on Terron, asking everyone she meets about a certain round footprint. Go and hear what she has to say.'), value: past(1) });
    q(2, 1, { title: LL('走动的花园', 'The Walking Garden'), goal: 3, reward: { coins: 1200, items: { capsule2: 3 } }, get desc() { return LL('在三颗星球各找到一处新鲜的脚印，看看里面留下了什么。' + (ST().step === 1 ? where() : ''), 'Find one fresh footprint on each of three planets and see what was left inside.' + (ST().step === 1 ? ' ' + where() : '')); }, value: () => (ST().step >= 2 ? 3 : ST().found.length) });
    q(3, 2, { title: LL('瓦片上的话', 'Words on the Tiles'), reward: { coins: 500, items: { potion2: 2 } }, desc: LL('三枚种子和三片瓦都齐了。带回嶙峋星的赭石营，交给薜荔。', 'You have all three seeds and all three tiles. Take them to Ivy at Ochre Camp on Terron.'), value: past(3) });
    q(4, 3, { title: LL('三颗星球的土', 'Soil of Three Planets'), reward: { coins: 800 }, desc: LL('在嶙峋星裂层遗迹的空塔基上铺一床土：苔纹晶 ×2（翠原星）、层岩核 ×2（嶙峋星）、风蚀羽晶 ×2（穹风星）。带齐后点塔基。', 'Lay a bed of soil on the empty tower base in Terron\'s Splitstone Ruins: Mosswork Crystal ×2 (Verda), Strata Core ×2 (Terron), Windworn Plume ×2 (Aeria). Tap the base once you have them all.'), value: past(4) });
    q(5, 4, { title: LL('等它发芽', 'Waiting for Sprouts'), goal: 3, reward: { coins: 1000, items: { capsule3: 2 } }, desc: LL('给塔基上的花床浇三次水。每次浇完要等土干：出去赢两场战斗再回来。', 'Water the bed on the tower base three times. The soil has to dry in between: go and win two battles, then come back.'), value: () => (ST().step >= 5 ? 3 : ST().grow) });
    q(6, 5, { title: LL('负城而行', 'The City That Walks'), reward: { coins: 3000, items: { potion3: 2 } }, get desc() {
      const s = ST();
      if (s.step === 5) return LL('花开了。离开裂层遗迹，别守着它，过一会儿再回来。', 'The flowers are open. Leave Splitstone Ruins and don\'t stand watch. Come back in a while.');
      if (s.step === 7) return LL('它又上路了，不过认得你了。找到它的新脚印，它就会停下来等你。' + where(), "It's on the road again, but it knows you now. Find its new footprint and it will stop and wait for you. " + where());
      return LL('负城玄龟站在裂层遗迹的旧塔基上。接住它的那一脚，再用胶囊收容它。没成功也不要紧，它走不远。', 'Tortower is standing on the old tower base in Splitstone Ruins. Withstand that one step of its, then befriend it with a capsule. If it doesn\'t work out, never mind. It won\'t go far.');
    }, value: past(8) });
    q(7, 8, { title: LL('院子留在这里', 'The Garden Stays Here'), reward: { coins: 1500, items: { capsule3: 2, battery: 2 } }, desc: LL('回裂层遗迹，把负城玄龟的事告诉薜荔。', 'Return to Splitstone Ruins and tell Ivy about Tortower.'), value: past(9) });
  }

  // ---------- 薜荔 ----------
  function talkHer() {
    const s = drift(); sfx('open');
    if (s.step === 0) {
      say([
        LL('别动。……好了，你刚才差点踩到一片叶子。', 'Don\'t move. …All right. You very nearly stepped on a leaf.'),
        LL('我叫薜荔，研究植物。植物好，问它什么都不跑。', 'I\'m Ivy. I study plants. The good thing about plants is that whatever you ask them, they don\'t run away.'),
        LL('可这次的跑了。看这个，垂铃藤的花粉，三百年前就该绝种了。上个月起，我在三颗星球上都收到了新鲜的。', 'This one did. Look at this: Bellvine pollen. It should have died out three hundred years ago. Since last month I\'ve been collecting it fresh, on three planets.'),
        LL('每次都落在一个圆坑旁边。坑有这么宽，间距四步。一座花园，自己在走路。', 'It\'s always beside a round pit. About so wide, four paces apart. It\'s a garden, and it\'s walking.'),
        Object.keys(s.fs).length ? { s: G.S.name, t: LL('那种圆坑，我见过。', 'I\'ve seen a pit like that.') } : { s: G.S.name, t: LL('花园……走路？', 'A garden… walking?') },
        LL('你有船，腿也比我快。它现在在翠原、嶙峋、穹风三颗星球之间转。替我在每颗星球上找到一处新鲜的脚印。', 'You have a ship, and quicker legs than mine. Right now it\'s going round Verda, Terron and Aeria. Find me one fresh footprint on each.'),
        LL('它不会等你。去晚了，它就换了地方。看浅脚印的朝向，听我的便笺，日志里都有。', 'It won\'t wait for you. Get there late and it will have moved on. Watch which way the faint prints point, and listen to my notes. They\'re all in your log.'),
      ], HER, () => { const t = ST(); t.site = ''; setStep(1); pickSite(ST()); G.save(); });
    } else if (s.step === 1) {
      const n = s.found.length;
      say([n ? LL(`还差 ${3 - n} 颗星球。东西先收在你那儿，我要一次看全。`, `${3 - n} more planet${3 - n === 1 ? '' : 's'} to go. Hold on to what you've found; I want to see it all at once.`) : LL('还没找到？别急。它一步顶你六步，可它一天只迈几十步。', 'Nothing yet? No hurry. One of its steps is six of yours, but it only takes a few dozen a day.'), LL('刚收到的花粉。' + where(), 'Fresh pollen, just in. ' + where())], HER);
    } else if (s.step === 2) report();
    else if (s.step === 3) {
      say([LL('塔基上那圈石头，你摸摸，中间是空的。这里原来有一座塔。', 'Feel that ring of stones on the base. It\'s hollow in the middle. There was a tower here once.'), LL('土要三种掺着：苔纹晶、层岩核、风蚀羽晶，各两份。它试过每颗星球的土，单独哪一种都不行。', 'The soil has to be a mix of three: Mosswork Crystal, Strata Core and Windworn Plume, two of each. It has tried the soil of every planet, and no single one would do.')], HER);
    } else if (s.step === 4) {
      say([[LL('第一次浇水最要紧。水要慢，像倒茶。', 'The first watering matters most. Go slowly, as if you were pouring tea.')], [LL('三个绿点，各长各的，谁也不理谁。挺好。', 'Three green dots, each growing its own way and ignoring the others. Lovely.')], [LL('有个脚印停在十步外的地方，今早还没有。它来看过了。', 'There\'s a footprint ten paces off that wasn\'t there this morning. It came to have a look.')]][Math.min(2, s.grow)].concat(dry(s) ? [LL('土干了，可以浇了。', 'The soil\'s dry. You can water it.')] : [LL('土还湿着。你去忙你的，打两场再回来。', 'The soil\'s still damp. Go about your business, fight a battle or two, then come back.')]), HER);
    } else if (s.step === 5) say([LL('开了。你看，它们夜里是亮的。', 'They\'re open. Look, they glow at night.'), LL('我们别守在这儿。三百年来，每次它停下，总有人围上去撬它的石头。', 'Let\'s not stand guard here. For three hundred years, every time it stopped, someone came crowding round to pry at its stones.'), LL('走远一点，过会儿再回来。', 'Go a good way off, and come back in a while.')], HER);
    else if (s.step === 6) say([LL('……小声点。', '…Keep your voice down.'), LL('它站在原来的地方。一步都没偏。', 'It\'s standing where it used to stand. Not a step out.')], HER);
    else if (s.step === 7) say([LL('它走了，可它把花闻了一遍才走。这叫还会回来。', 'It\'s gone, but it smelled every flower before it left. That\'s what you do when you mean to come back.'), LL(where() + '这次它要是停下，就是在等你。', where() + " If it stops this time, it's waiting for you.")], HER);
    else if (s.step === 8) epilogue();
    else say(G.pick([[LL('归灯花又开了两朵。我给它们编了号，后来觉得没礼貌，又擦了。', 'Two more Homelamps have opened. I gave them numbers, then decided that was rude and rubbed them out.')], [LL('你那位朋友背上的藤该修了。别剪主枝，剪了它会记很久。', 'The vines on your friend\'s back need trimming. Don\'t cut the main stem, or it\'ll remember for a very long time.')], [LL('从前我说植物好，因为不跑。现在我想，会跑的也行。', 'I used to say plants were good because they don\'t run away. These days I think the ones that do are all right, too.')], [LL('岩羊不来啃了。我在南边给它们另种了一片。', 'The ibexes have stopped coming to nibble. I planted them a patch of their own to the south.')]]), HER);
  }
  function report() {
    say([
      LL('三枚种子，三片瓦。……你等一下，我拼一拼。', 'Three seeds, three tiles. …Wait a moment, let me piece them together.'),
      { s: LL('瓦片', 'Tile'), t: LL('「旱了第七年。井底只剩一点天。」', '"Seventh year of drought. At the bottom of the well, only a scrap of sky is left."') },
      { s: LL('瓦片', 'Tile'), t: LL('「人要搬走了。人走得动，花走不动。」', '"The people are moving away. People can walk. Flowers can\'t."') },
      { s: LL('瓦片', 'Tile'), t: LL('「昨夜，台阶下面那块大石头睁开了眼。我把最后一桶水浇给了它。今早，塔和花都不见了。」', '"Last night the big stone under the steps opened its eyes. I gave it the last bucket of water. This morning the tower and the flowers were gone."') },
      LL('……它不是驮着一座塔。它是替人家看着院子，看了三百年。', '…It isn\'t carrying a tower. It\'s minding somebody\'s garden for them, and has been for three hundred years.'),
      LL('还有这些种子。都在脚印正中央，埋得一样深。这不是掉的，是种的。', 'And these seeds. Every one in the exact center of a footprint, every one just as deep. They weren\'t dropped. They were planted.'),
      { s: G.S.name, t: LL('可是没有一颗发芽。', 'But not one of them sprouted.') },
      LL('所以它才一直走。它在试土，一颗星球一颗星球地试。花根把塔撑裂了，再不分出来一床，塔和花都保不住。', 'That\'s why it keeps walking. It\'s testing the soil, planet after planet. The roots have cracked the tower. If it can\'t split off a bed of them soon, it will lose the tower and the flowers both.'),
      LL('裂层遗迹里有一圈空塔基，考古队一直不知道上面少了什么。现在知道了。', 'There\'s an empty ring of tower stones in Splitstone Ruins. The dig team never knew what was missing from the top of it. Now we do.'),
      LL('种子你拿着。我先过去收拾，你把三颗星球的土带来。', 'You keep the seeds. I\'ll go ahead and clear the place up. You bring the soil of three planets.'),
    ], HER, () => { delete G.S.bag.lgt_tile; setStep(3); });
  }
  function epilogue() {
    say([
      LL('你带着它。我就知道，刚才那阵脚步声不是石头。', 'You\'ve brought it with you. I knew those footsteps weren\'t falling rocks.'),
      LL('我能……摸一下台阶吗？最下面那一级就行。', 'Could I… touch the steps? Just the lowest one.'),
      LL('有人在这上面磨过花剪。你看，两道印子，左撇子。', 'Someone used to sharpen garden shears on this. See the two grooves? Left-handed.'),
      LL('塔你们带走，院子留在这里。根分开了，两边都能活。', 'You two take the tower, and the garden stays here. Now that the roots are parted, both can live.'),
      LL('塔上那扇窗里亮着的是归灯花。种花的人怕自己夜里回来看不见路，就在窗口种了一盆。', 'That light in the tower window is a Homelamp. Whoever kept the garden was afraid of not seeing the path when they came home at night, so they grew one on the sill.'),
      { s: G.S.name, t: LL('它走了三百年，灯一直开着。', 'It walked for three hundred years, and the lamp was on the whole time.') },
      LL('嗯。以后它要是累了，也有地方可以停。这床花结了籽，你随时来拿。', 'Mm. And now if it ever gets tired, it has somewhere to stop. When this bed goes to seed, come and take some whenever you like.'),
    ], HER, () => { const s = ST(); s.hv = Date.now(); setStep(9); sfx('win'); });
  }

  // ---------- prints ----------
  const FIND = {
    verda: [LL('坑底积着一汪雨水，水底躺着一枚带绒毛的种子，不偏不倚，正在圆心。', 'Rainwater has pooled in the pit. Under it lies a downy seed, exactly at the center of the circle.'), LL('旁边的草全倒向一边。它在这里站了很久，像在等什么。', 'The grass around it all leans one way. It stood here a long time, as if it was waiting for something.')],
    terron: [LL('脚印压在岩层上，裂缝却被一种细密的苔缝得整整齐齐。', 'The print is pressed into layered rock, yet every crack has been neatly sewn up by a fine, close moss.'), LL('圆心里埋着一只苔囊。有人把它按进去过，用很大的力气，又很小心。', 'A moss pod is buried at the center. Something pushed it in there, with great strength and great care.')],
    aeris: [LL('脚印走到岛边就断了。你抬头：对面那座浮岛上，下一只脚印接着往前。中间隔着四十米的云。', 'The prints end at the island\'s edge. You look up: on the floating island opposite, the next one carries straight on, across forty meters of cloud.'), LL('这一只的圆心里，有一粒花籽在发光。', 'At the center of this one, a flower seed is glowing.')],
  };
  const TILE = [LL('旁边还落着一片瓦，背面有字：「旱了第七年。井底只剩一点天。」', 'A tile lies beside it, with words on the back: "Seventh year of drought. At the bottom of the well, only a scrap of sky is left."'), LL('又是一片瓦：「人要搬走了。人走得动，花走不动。」', 'Another tile: "The people are moving away. People can walk. Flowers can\'t."'), LL('第三片瓦，字刻得很急：「昨夜，台阶下面那块大石头睁开了眼……」', 'The third tile, carved in a hurry: "Last night the big stone under the steps opened its eyes…"')];
  function lookFresh(a) {
    const s = ST(), p = plOf(a); sfx('open');
    if (s.step === 7) {
      say([LL('脚印里还冒着热气。石粉正从边缘往下落。', 'The print is still steaming. Stone dust is trickling from its rim.'), LL('地面轻轻一沉。又一沉。', 'The ground dips, slightly. Then again.'), LL('你转过身，一座塔的影子正盖在你脚上。', 'You turn around. The shadow of a tower is lying across your feet.')], '', () => { ST().here = 1; G.save(); sfx('buff'); });
      return;
    }
    if (s.step !== 1 || s.found.includes(p)) return;
    say(FIND[p].concat(TILE[s.found.length]), '', () => {
      const t = ST(); if (t.step !== 1 || t.found.includes(p)) return;
      t.found.push(p); G.addItem(SEED[p], 1); G.addItem('lgt_tile', 1); sfx('coin'); G.ui.toast(LL(`获得了 ${itemName(SEED[p])}、刻字的瓦片`, `Received ${itemName(SEED[p])} and an Inscribed Tile`), 2800);
      if (t.found.length >= 3) { t.site = ''; setStep(2); }
      else { pickSite(t); G.save(); G.quests.evaluate(); say([{ s: LL(HER + '（通讯）', HER + ' (Comms)'), t: LL(`收到。它已经动身了，下一站是${plName(plOf(t.site))}。${SITES[t.site].hint}。`, `Got it. It's already on the move. Next stop, ${plName(plOf(t.site))}. ${SITES[t.site].hint}.`) }], HER); }
    });
  }
  function lookFaint(a) {
    const s = drift(); sfx('open');
    if (plOf(s.site) !== plOf(a)) { say([LL('脚印的边缘已经塌了。它离开了这颗星球。', 'The rim of the print has crumbled. It has left this planet.'), LL('日志里有薜荔最新的便笺。', 'Ivy\'s latest note is in your log.')]); return; }
    say([LL('印子很浅，边上的土已经干了。不是这里。', 'The print is faint, and the soil at its edge has dried. This isn\'t the place.'), LL(`步子朝着「${areaName(s.site)}」的方向去了。`, `The steps lead off toward ${areaName(s.site)}.`)]);
  }
  function lookOld(a) {
    const s = ST(); sfx('open');
    say(a === 'verda_2' ? [LL('一个圆坑，比登陆艇的脚架还宽。坑底的石子压得像镜子一样平。', 'A round pit, wider than the lander\'s footpads. The gravel at the bottom has been pressed as flat as a mirror.'), LL('你在旁边找到第二个，第三个。间距四步，朝着没有路的方向。', 'You find a second nearby, and a third. Four paces apart, heading where there is no path.'), LL('有四条腿的东西从这里走过去了。它背上掉下来的花瓣还没有枯。', 'Something with four legs passed through here. The petals that fell from its back haven\'t wilted yet.')]
      : [LL('又是那种圆坑。熔岩灰里压得很深，底下的灰是凉的。', 'Another of those round pits. It\'s pressed deep into the lava ash, and the ash underneath is cold.'), LL('坑边落着一小截绿藤。这颗星球上没有长得出这种藤的土。', 'A short piece of green vine lies at the edge. No soil on this planet could grow it.'), LL('你量了量，间距也是四步。是同一位。', 'You measure. Four paces apart, again. It\'s the same visitor.')], '', () => { const t = ST(); t.fs[a] = 1; gate('f'); G.save(); G.quests.evaluate(); });
  }

  // ---------- the bed on the old tower base ----------
  const NEED = 2; // battles won between two waterings
  const dry = (s) => s.grow === 0 || (G.S.stats.wins || 0) >= s.wins + NEED;
  function useBed() {
    const s = ST(); sfx('open');
    if (s.step === 3) {
      const lack = Object.keys(SOIL).filter((id) => G.itemCount(id) < SOIL[id]).map((id) => `${itemName(id)} ×${SOIL[id] - G.itemCount(id)}`);
      if (lack.length) { say([LL('一圈塔基石，中间空着，三百年没有放过东西。', 'A ring of foundation stones with nothing in the middle. It has held nothing for three hundred years.'), LL(`薜荔要的土还差：${lack.join('、')}。`, `Still needed for Ivy's soil: ${lack.join(', ')}.`)]); return; }
      G.ui.confirm(LL('把苔纹晶 ×2、层岩核 ×2、风蚀羽晶 ×2 碾碎，铺成一床土，种下三枚种子？', 'Crush Mosswork Crystal ×2, Strata Core ×2 and Windworn Plume ×2 into a bed of soil, and plant the three seeds?'), () => {
        const t = ST(); if (t.step !== 3 || Object.keys(SOIL).some((id) => G.itemCount(id) < SOIL[id])) return;
        Object.keys(SOIL).forEach((id) => G.addItem(id, -SOIL[id])); Object.values(SEED).forEach((id) => { delete G.S.bag[id]; });
        t.grow = 0; sfx('ore'); setStep(4);
        say([LL('三种颜色的土掺在一起，变成了一种你没见过的灰。', 'Mixed together, the three colors of soil turn into a gray you\'ve never seen before.'), { s: HER, t: LL('就是这个颜色。瓦片背面沾的，就是这个颜色。', 'That\'s the color. The dirt on the backs of the tiles was exactly this color.') }, { s: HER, t: LL('浇水吧，第一瓢归你。', 'Go on, water it. The first ladleful is yours.') }]);
      });
      return;
    }
    if (s.step === 4) {
      if (s.raid === 1) { raid(); return; }
      if (!dry(s)) { say([LL(`土还是湿的。再赢 ${s.wins + NEED - (G.S.stats.wins || 0)} 场战斗，回来就差不多了。`, `The soil is still wet. ${s.wins + NEED - (G.S.stats.wins || 0)} more battle win${s.wins + NEED - (G.S.stats.wins || 0) === 1 ? '' : 's'} and it should be about ready.`)]); return; }
      if (s.grow === 1 && !s.raid) { s.raid = 1; G.save(); raid(); return; }
      water(); return;
    }
    if (s.step === 5) { say([LL('归灯花开了，一盏挨着一盏。', 'The Homelamps have opened, one lamp beside another.'), LL('远处的山脊上，有一扇窗也亮着。', 'On the far ridge, a window is lit as well.'), LL('薜荔朝你摆摆手：别守着它。', 'Ivy waves you off: don\'t stand watch over it.')]); return; }
    if (s.step === 9 && Date.now() - s.hv >= HARVEST) {
      s.hv = Date.now(); sfx('coin'); const r = G.pick([['potion2', 2], ['potion3', 1], ['cure', 2], ['battery', 1], ['capsule3', 1]]); give(r[0], r[1]); G.save(); return;
    }
    say(s.step === 9 ? [LL('花谢了一轮，正在结籽。过些时候再来吧。', 'The first flowers have faded and are going to seed. Come back in a while.')] : [LL('花床静静的。每一朵都朝着它离开的方向。', 'The bed is quiet. Every flower faces the way it left.')]);
  }
  function water() {
    const s = ST(); s.grow++; s.wins = G.S.stats.wins || 0; sfx('heal'); G.save();
    if (s.grow >= 3) {
      s.away = 0; setStep(5);
      say([LL('水渗下去，花苞一个接一个松开。不是一下子全开，是一盏传给一盏。', 'The water sinks in and the buds loosen one by one. Not all at once: each lamp passes the light to the next.'), { s: HER, t: LL('归灯花。书上说它夜里开，给晚回家的人照路。', 'Homelamps. The books say they open at night, to light the way for people coming home late.') }, { s: HER, t: LL('……你看山脊那边。那扇窗，是不是也亮了？', '…Look over there, on the ridge. That window. Did it just light up, too?') }, { s: HER, t: LL('走吧，我们离远点。它只在没人守着的地方停。', 'Come on, let\'s give it room. It only stops where nobody\'s standing guard.') }]);
    } else {
      G.quests.evaluate();
      say(s.grow === 1 ? [LL('水慢慢渗下去，没有声音。', 'The water sinks in slowly, without a sound.'), { s: HER, t: LL('好了。让它自己待着。你出去打两场，回来土就干了。', 'There. Leave it be. Go and win a couple of battles, and the soil will be dry when you\'re back.') }] : [LL('被啃秃的地方又冒出了新叶。', 'New leaves have come up where the bed was nibbled bare.'), { s: HER, t: LL('缝衣苔把断茎接上了。它们三个，开始互相帮忙了。', 'The Stitchmoss has joined the broken stems. They\'ve started helping each other, the three of them.') }, { s: HER, t: LL('还差一次。', 'One more time.') }]);
    }
  }
  function raid() {
    say([LL('花床边围着两只岩羊，嘴里都嚼着嫩芽。', 'Two ibexes are standing at the bed, both chewing on tender shoots.'), { s: HER, t: LL('别怪它们。这里三百年没长过草了。', 'Don\'t blame them. Nothing green has grown here for three hundred years.') }, { s: HER, t: LL('可是再啃就没了。你去跟它们说说？', 'But if they go on, there\'ll be nothing left. Would you have a word with them?') }], '', () => {
      const foes = [G.makeWild('rock_1b', 33), G.makeWild('rock_1c', 38)];
      G.startBattle({ kind: 'wild', foes, canCatch: true, canRun: true, backdrop: (areaOf(BASE) || {}).backdrop, onEnd: (r) => {
        if (!r || !(r.win || r.caught)) { if (r && r.ran) G.ui.toast(LL('岩羊还在啃。准备好了再去赶它们。', 'The ibexes are still nibbling. Shoo them off when you\'re ready.'), 2800); return; }
        const s = ST(); s.raid = 2; G.save();
        say([LL('岩羊甩甩头，退到了石柱后面。', 'The ibexes shake their heads and withdraw behind the stone pillars.'), { s: HER, t: LL('等这床花活了，我在南边给它们也种一片。说好了。', 'Once this bed takes, I\'ll plant them a patch of their own to the south. That\'s a promise.') }, { s: HER, t: LL('还剩几根芽。快，浇水。', 'There are a few shoots left. Quick, water them.') }]);
      } });
    });
  }

  // ---------- the encounter ----------
  function meet() {
    const s = ST(), first = s.step === 6; sfx('open');
    const lines = first && !s.tries
      ? [LL('它比你想的安静。四条腿像四根柱子，落在旧塔基的四个凹槽里，严丝合缝。', 'It\'s quieter than you expected. Its four legs come down like pillars into the four hollows of the old base, a perfect fit.'), LL('它低头闻了闻花，又闻了闻你手上的土。鼻息把你的衣角吹得翻起来。', 'It lowers its head and smells the flowers, then the soil on your hands. Its breath turns up the hem of your jacket.'),
        LL('然后它抬起一条前腿。很慢，慢到你有时间想清楚要不要躲。', 'Then it lifts a foreleg. Slowly, so slowly that you have time to decide whether to dodge.'), { s: HER, t: LL('它想知道，接手的人站不站得稳。', 'It wants to know whether the one taking over can stand firm.') }]
      : first ? [LL('它还站在旧塔基上，像在等你说完上次没说完的话。', 'It\'s still standing on the old base, as if waiting for you to finish what you were saying last time.')] : [LL('塔上的藤轻轻晃着。它认出了你，把脖子放低了一点。', 'The vines on the tower sway a little. It knows you, and lowers its neck a bit.'), LL('那条前腿又抬了起来。', 'That foreleg lifts again.')];
    say(lines, '', () => G.ui.confirm(LL('接住这一脚，向负城玄龟证明自己？（可以用胶囊收容它）', 'Withstand this step and prove yourself to Tortower? (You can befriend it with a capsule)'), fight));
  }
  function fight() {
    const s = ST(), a = s.step === 6 ? BASE : s.site, mon = G.makeWild(SP, LV); mon.iv = Math.max(mon.iv, 24);
    mon.moves = ['tort_tread', 'tort_garden', 'moss_shell', 'rock_quake'].map((id) => ({ id, pp: G.MOVES[id].pp })); // both signature moves, whatever the learn list would keep
    mon.hp = G.statsOf(mon).hp;
    G.startBattle({ kind: 'wild', foes: [mon], canCatch: true, canRun: true, backdrop: (areaOf(a) || {}).backdrop, onEnd: (r) => {
      const t = ST(); if (!r) return; t.tries++;
      if (r.caught) { t.here = 0; t.site = ''; setStep(8); say([LL('胶囊合上的那一刻，地面轻轻弹了一下，像终于放下了什么。', 'As the capsule closes, the ground gives a small spring, as though it had finally put something down.'), { s: LL(HER + '（通讯）', HER + ' (Comms)'), t: LL('我听见脚步声停了。……停在你那儿了？', 'I heard the footsteps stop. …Did they stop by you?') }, { s: LL(HER + '（通讯）', HER + ' (Comms)'), t: LL('回塔基来。把它也带来。', 'Come back to the tower base. And bring it with you.') }]); return; }
      if (r.ran) { G.save(); G.ui.toast(LL('你退开几步。它没有追，也没有走。', 'You back away a few steps. It doesn\'t follow, and it doesn\'t leave.'), 2800); return; }
      t.step = 7; t.site = a; pickSite(t); gate(7); G.save(); G.quests.evaluate(); // knocked out or lost: it wanders on and can be tracked again
      say(r.win ? [LL('它晃了晃，塔上落下几片瓦。它没有倒，只是看了你很久。', 'It sways, and a few tiles drop from the tower. It doesn\'t fall. It only looks at you for a long time.'), LL('然后它转过身，一步，一步，走远了。', 'Then it turns and walks away, one step, and another, into the distance.'), { s: LL(HER + '（通讯）', HER + ' (Comms)'), t: LL('它走得不快。我收着花粉呢，看日志，再追上去。下手轻一点，它要先停下，你才接得住。', 'It isn\'t moving fast. I\'m still picking up pollen, so check your log and go after it. Go a little easier. It has to stop first before you can take it in.') }]
        : [LL('最后那一脚落在你身旁，不偏不倚，隔着一掌宽。', 'That last step lands right beside you, neatly, a hand\'s width away.'), { s: LL(HER + '（通讯）', HER + ' (Comms)'), t: LL('它让着你呢。歇好了再去追，它的方向我记在日志里了。', 'It was going easy on you. Rest up, then go after it. I\'ve put its direction in your log.') }]);
    } });
  }

  // ---------- drawing ----------
  const INK = '#1d1838';
  const ell = (c, x, y, rx, ry, r) => { c.beginPath(); c.ellipse(x, y, rx, ry, r || 0, 0, TAU); };
  const ink = (c, f, w) => { c.fillStyle = f; c.fill(); c.lineWidth = w || 1.3; c.strokeStyle = INK; c.stroke(); };
  const lin = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach((s) => g.addColorStop(s[0], s[1])); return g; };
  const glow = (c, x, y, r, rgb, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; ell(c, x, y, r, r); c.fill(); };
  const leaf = (c, x, y, r, a, col) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * 0.5, -r * 0.42, r, 0); c.quadraticCurveTo(r * 0.5, r * 0.42, 0, 0); c.closePath(); ink(c, col, 0.9); c.restore(); };
  const wrap = (x, y, fn) => (c, t, hov) => { c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round'; fn(c, t, hov); c.restore(); };

  // one round print: a pressed disc with a raised rim; k 1 = fresh, lower = worn
  function drawPrint(c, x, y, r, k) {
    c.save(); c.translate(x, y); c.globalAlpha *= 0.25 + 0.75 * k;
    ell(c, 0, 1.5, r * 1.12, r * 0.42); c.fillStyle = 'rgba(255,240,205,0.38)'; c.fill();
    ell(c, 0, 0, r, r * 0.35); c.fillStyle = lin(c, 0, -r * 0.35, 0, r * 0.35, [[0, 'rgba(24,18,44,0.78)'], [1, 'rgba(60,46,66,0.42)']]); c.fill();
    c.strokeStyle = 'rgba(20,16,40,0.7)'; c.lineWidth = 1.2; c.stroke();
    if (k > 0.6) for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, u = 1.1 + (i % 3) * 0.1; c.beginPath(); c.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.35); c.lineTo(Math.cos(a) * r * u * 1.12, Math.sin(a) * r * 0.35 * u * 1.15); c.stroke(); }
    c.restore();
  }
  const prints = (kind) => (c, t, hov) => {
    const k = kind === 'fresh' ? 1 : kind === 'old' ? 0.75 : 0.35;
    drawPrint(c, -46, -13, 16, k * 0.7); drawPrint(c, 44, -15, 15, k * 0.6); drawPrint(c, 0, 0, 29, k);
    if (kind === 'faint') return;
    leaf(c, 17, 3, 7, 0.5 + Math.sin(t) * 0.05, '#7db648'); leaf(c, -25, 5, 6, 2.4, '#4f9a4e');
    c.fillStyle = '#ff7f62'; for (const p of [[23, 7], [-19, 8], [31, -4]]) { ell(c, p[0], p[1], 2.2, 1.4, 0.4); c.fill(); }
    if (kind !== 'fresh') return;
    glow(c, 0, -3, 22 + Math.sin(t * 2.4) * 3, '255,226,140', 0.55);
    c.beginPath(); c.moveTo(0, -1); c.quadraticCurveTo(-4, -8, 0, -11); c.quadraticCurveTo(5, -7, 0, -1); ink(c, '#ffd97a', 1.1);
    for (let i = 0; i < 3; i++) { const q = (t * 0.35 + i / 3) % 1; c.globalAlpha = Math.sin(q * Math.PI) * 0.8; c.fillStyle = '#fff0b8'; ell(c, Math.sin(i * 2.3 + t) * 14, -6 - q * 26, 1.4, 1.4); c.fill(); }
  };

  // 薜荔: broad woven sun hat with a living sprig, moss-green field cape, trowel at the belt, a press-board of pinned leaves
  function drawHer(c, t) {
    const br = Math.sin(t * 1.7) * 0.5, sway = Math.sin(t * 1.1) * 1.2;
    ell(c, 0, 0, 15, 4.4); c.fillStyle = 'rgba(8,10,30,0.3)'; c.fill();
    for (const s of [-1, 1]) {
      c.beginPath(); c.rect(s * 3.9 - 2.4, -18, 4.8, 14); ink(c, '#6d5a48', 1.2);
      c.beginPath(); c.moveTo(s * 4 - 4, 0); c.lineTo(s * 4 - 3.4, -7.5); c.lineTo(s * 4 + 3.4, -7.5); c.lineTo(s * 4 + 4.4, 0); c.closePath(); ink(c, lin(c, 0, -8, 0, 0, [[0, '#a4693f'], [1, '#6a3f28']]), 1.2);
    }
    c.translate(0, br * 0.5);
    // long loose braid behind the shoulder
    c.strokeStyle = INK; c.lineWidth = 6.6; c.beginPath(); c.moveTo(7, -46); c.quadraticCurveTo(15, -36, 12.5 + sway * 0.5, -23); c.stroke(); c.strokeStyle = '#b5562f'; c.lineWidth = 4.2; c.stroke();
    ell(c, 12.5 + sway * 0.5, -21.5, 2.2, 3.4); ink(c, '#7db648', 1);
    // tunic and cape
    c.beginPath(); c.moveTo(-7, -40); c.lineTo(7, -40); c.lineTo(10, -13); c.quadraticCurveTo(0, -10.5, -10, -13); c.closePath(); ink(c, lin(c, 0, -40, 0, -12, [[0, '#f4ead0'], [1, '#d3c199']]), 1.4);
    c.beginPath(); c.rect(-9, -22.5, 18, 3); ink(c, '#8a5a36', 1); c.beginPath(); c.moveTo(-7, -20); c.lineTo(-5.6, -11.5); c.lineTo(-8.6, -11.5); c.closePath(); ink(c, '#c9d3dc', 0.9);
    c.beginPath(); c.moveTo(-6, -42); c.quadraticCurveTo(-13.5, -38, -13.5, -23 + sway * 0.4); c.quadraticCurveTo(-8, -25.5, -4.6, -23); c.quadraticCurveTo(-3.6, -33, 0, -38); c.quadraticCurveTo(3.6, -33, 5, -25); c.quadraticCurveTo(9, -27, 13, -25 + sway * 0.4); c.quadraticCurveTo(13, -38, 6, -42); c.closePath();
    ink(c, lin(c, -12, -42, 12, -22, [[0, '#6fae5c'], [1, '#2f6a4c']]), 1.4);
    ell(c, 0, -38.5, 2.2, 2.2); ink(c, '#ffc93c', 1);
    // press-board held in front, arms
    c.strokeStyle = INK; c.lineWidth = 6.4; c.beginPath(); c.moveTo(-10, -33); c.quadraticCurveTo(-11, -25, -4, -26); c.stroke(); c.strokeStyle = '#efe4c6'; c.lineWidth = 4; c.stroke();
    c.save(); c.translate(3, -27); c.rotate(-0.14); c.beginPath(); c.rect(-8, -6, 16, 12); ink(c, '#c2925c', 1.3); c.beginPath(); c.rect(-6.4, -4.6, 12.8, 9.2); c.fillStyle = '#fff8e4'; c.fill();
    leaf(c, -5, 2, 7, -0.6, '#5fa052'); leaf(c, 0.6, 3, 5.6, -1.1, '#8cc64f'); c.fillStyle = '#ff7f62'; ell(c, 4, -1.6, 1.6, 1.6); c.fill(); c.restore();
    ell(c, -4.6, -26, 2.3, 2.3); ink(c, '#e8b48e', 1); ell(c, 10.6, -24.6, 2.3, 2.3); ink(c, '#e8b48e', 1);
    // head
    const hy = -50;
    ell(c, 0, hy, 9.6, 9.6); ink(c, lin(c, -6, hy - 8, 7, hy + 9, [[0, '#ffdcbc'], [1, '#e3a47c']]), 1.4);
    c.beginPath(); c.moveTo(-9.8, hy + 3); c.quadraticCurveTo(-11, hy - 8, 0, hy - 9); c.quadraticCurveTo(11, hy - 8, 9.8, hy + 3); c.quadraticCurveTo(7, hy - 3.5, 2, hy - 4); c.quadraticCurveTo(-5, hy - 3, -9.8, hy + 3); c.closePath(); ink(c, lin(c, 0, hy - 9, 0, hy + 3, [[0, '#d9713f'], [1, '#a84a2a']]), 1.2);
    const bl = t % 4.1 < 0.13;
    c.fillStyle = '#2b2140'; c.strokeStyle = '#2b2140'; c.lineWidth = 1.1;
    for (const x of [-3.6, 3.6]) { if (bl) { c.beginPath(); c.moveTo(x - 1.6, hy + 1.6); c.lineTo(x + 1.6, hy + 1.6); c.stroke(); } else { ell(c, x, hy + 1.4, 1.5, 2); c.fill(); c.fillStyle = '#fff'; ell(c, x - 0.5, hy + 0.7, 0.55, 0.6); c.fill(); c.fillStyle = '#2b2140'; } }
    c.beginPath(); c.moveTo(-1.6, hy + 5.2); c.lineTo(1.4, hy + 5); c.stroke();
    // round field glasses
    c.strokeStyle = '#8a5a36'; c.lineWidth = 0.9; for (const x of [-3.6, 3.6]) { ell(c, x, hy + 1.4, 3, 3); c.stroke(); }
    // hat
    ell(c, 0, hy - 5.6, 19, 5.4); ink(c, lin(c, 0, hy - 11, 0, hy, [[0, '#f3d795'], [1, '#bf9350']]), 1.5);
    c.beginPath(); c.moveTo(-9.4, hy - 6.4); c.quadraticCurveTo(-8.4, hy - 17, 0, hy - 17.4); c.quadraticCurveTo(8.4, hy - 17, 9.4, hy - 6.4); c.quadraticCurveTo(0, hy - 3.6, -9.4, hy - 6.4); c.closePath(); ink(c, lin(c, -8, hy - 16, 8, hy - 6, [[0, '#fbe6ac'], [1, '#cfa35e']]), 1.4);
    c.strokeStyle = '#2f6a4c'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-9, hy - 7.4); c.quadraticCurveTo(0, hy - 4.6, 9, hy - 7.4); c.stroke();
    c.save(); c.translate(7, hy - 9); c.rotate(sway * 0.05); c.strokeStyle = '#3f7f45'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(4, -6, 9, -8); c.stroke(); leaf(c, 4, -5, 7, -1.5, '#8cc64f'); leaf(c, 8, -8, 7, -0.3, '#6fae5c'); c.restore();
  }

  // the empty tower base; the plants are a second entry, so that somebody walking over the base stands between the two
  const grown = (s) => (s.step < 4 ? -1 : s.step === 4 ? s.grow : 3);
  function drawBase(c, t, s) {
    const g = grown(s), R = 66, r = 24;
    ell(c, 0, 3, R + 5, r + 4); c.fillStyle = 'rgba(8,10,30,0.28)'; c.fill();
    ell(c, 0, 0, R, r); ink(c, lin(c, 0, -r, 0, r, [[0, '#a89a8c'], [1, '#776a70']]), 1.6);
    c.strokeStyle = 'rgba(29,24,56,0.55)'; c.lineWidth = 1.2;
    for (let i = 0; i < 14; i++) { const a = (i + 0.4) / 14 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * R, Math.sin(a) * r); c.lineTo(Math.cos(a) * R * 0.8, Math.sin(a) * r * 0.78); c.stroke(); }
    ell(c, 0, 0, R * 0.8, r * 0.78); ink(c, g < 0 ? lin(c, 0, -18, 0, 18, [[0, '#2f2a48'], [1, '#57506c']]) : lin(c, 0, -18, 0, 18, [[0, '#4a3f42'], [1, '#6f5f56']]), 1.3);
    for (const p of [[-50, -7], [50, -7], [-47, 11], [47, 11]]) { ell(c, p[0], p[1], 8.5, 3.6); ink(c, '#4c4560', 1.1); } // four sockets, as wide as its feet
    if (g < 0) return;
    c.fillStyle = 'rgba(190,220,170,0.5)'; for (let i = 0; i < 16; i++) { ell(c, Math.sin(i * 7.1) * 40, Math.cos(i * 4.7) * 11, 1.4, 0.9); c.fill(); }
  }
  function drawPlants(c, t, s) {
    const g = grown(s); if (g < 1) return;
    const spots = []; for (let i = 0; i < 13; i++) spots.push([Math.sin(i * 2.4) * (8 + i * 2.6), Math.cos(i * 2.4) * (3 + i * 0.8), i]);
    spots.sort((a, b) => a[1] - b[1]);
    const nib = s.step === 4 && s.raid === 1;
    for (const [x, y, i] of spots) {
      if (g === 1 && i % 4) continue; if (g === 2 && i % 5 === 4) continue;
      const h = (g === 1 ? 7 : g === 2 ? 13 : 21) * (nib ? 0.6 : 1) + (i % 3) * 2, sw = Math.sin(t * 1.4 + i) * (g + 0.4);
      c.strokeStyle = '#3f7f45'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 1, y - h * 0.6, x + sw, y - h); c.stroke();
      leaf(c, x, y - h * 0.45, 5 + g, -0.5 + sw * 0.03, i % 2 ? '#7db648' : '#5fa052'); leaf(c, x, y - h * 0.3, 5 + g, Math.PI + 0.5, i % 2 ? '#5fa052' : '#8cc64f');
      if (g < 3) continue;
      const lamp = 0.6 + 0.4 * Math.sin(t * 1.6 + i * 0.9), px = x + sw, py = y - h;
      glow(c, px, py - 2, 13, '255,205,110', 0.35 * lamp + 0.15);
      c.beginPath(); c.moveTo(px - 4, py); c.quadraticCurveTo(px - 4.6, py - 6, px, py - 8.4); c.quadraticCurveTo(px + 4.6, py - 6, px + 4, py); c.quadraticCurveTo(px, py + 2.4, px - 4, py); c.closePath(); ink(c, i % 3 ? '#ffc95a' : '#ff8d6a', 1);
      ell(c, px, py - 2.4, 1.5, 2.2); c.fillStyle = '#fff7d2'; c.fill();
    }
  }

  // ---------- area entries ----------
  const beast = (x, y, call) => ({ id: 'lg_tort_beast', x, y, hw: 62, h: 168, label: G.S.seen[SP] ? G.SPECIES[SP].name : LL('？？？', '???'), mark: '!', markColor: '#ffb14a', onClick: call,
    draw: (c, t) => {
      c.save(); c.globalAlpha = 0.5; c.fillStyle = 'rgba(255,214,130,0.5)'; for (let i = 0; i < 6; i++) { const q = (t * 0.16 + i / 6) % 1; c.globalAlpha = Math.sin(q * Math.PI) * 0.7; ell(c, x + Math.sin(i * 2.1 + t * 0.4) * 62, y - 20 - q * 120, 1.8, 1.8); c.fill(); } c.restore();
      G.drawCreature(c, SP, x, y, 108, { flip: !!(G.sceneParams && G.sceneParams.x > x), t: t * 0.7 });
    } });
  function entries(planet, area) {
    if (!G.S || !G.S.flags) return null;
    const s = drift(), out = [];
    if (OLD[area] && s.step === 0 && !s.fs[area]) { const [x, y] = OLD[area]; out.push({ id: 'lg_tort_old', x, y, hw: 40, h: 34, label: LL('巨大的圆坑', 'Giant Round Pit'), mark: '?', draw: wrap(x, y, prints('old')), onClick: () => lookOld(area) }); }
    if (!open()) return out;
    const her = area === (s.step < 3 ? CAMP : BASE);
    if (her) {
      const [x, y] = area === CAMP ? [806, 424] : [390, 484];
      out.push({ id: 'lg_tort_her', x, y, hw: 24, h: 74, label: LL('植物学者 ' + HER, 'Botanist ' + HER), mark: s.step === 0 || s.step === 2 || s.step === 8 ? '!' : null, draw: wrap(x, y, drawHer), onClick: talkHer });
    }
    if (tracking(s) && PLANETS.includes(planet) && SITES[area] && plOf(s.site) === planet) {
      const q = SITES[area], hit = s.site === area;
      if (hit && s.here) out.push(beast(q.x, q.y, meet));
      else out.push({ id: 'lg_tort_print', x: q.x, y: q.y, hw: 40, h: 36, label: hit ? LL('新鲜的脚印', 'Fresh Footprint') : LL('浅脚印', 'Faint Footprint'), mark: hit ? '!' : null, draw: wrap(q.x, q.y, prints(hit ? 'fresh' : 'faint')), onClick: () => (hit ? lookFresh(area) : lookFaint(area)) });
    }
    if (area === BASE && s.step >= 3) {
      const x = 510, cy = 490, y = 492, ripe = s.step === 9 && Date.now() - s.hv >= HARVEST, act = s.step === 3 || (s.step === 4 && dry(s)) || ripe;
      out.push({ id: 'lg_tort_base', x, y: 464, hw: 66, h: 4, draw: wrap(x, cy, (c, t) => drawBase(c, t, s)), onClick: useBed });
      out.push({ id: 'lg_tort_bed', x, y, hw: 66, h: 40, label: s.step === 6 ? null : s.step === 3 ? LL('空塔基', 'Empty Tower Base') : s.step === 4 && s.grow === 1 && s.raid < 2 && dry(s) ? LL('有岩羊在啃芽', 'Ibexes at the Shoots') : LL('花床', 'Flower Bed'), mark: act ? (ripe ? '+' : '!') : null, markColor: ripe ? '#6fe3a1' : null, draw: wrap(x, cy, (c, t) => drawPlants(c, t, s)), onClick: useBed });
      if (s.step === 4 && s.grow === 1 && s.raid < 2 && dry(s)) [['rock_1c', 424, 512, 62], ['rock_1b', 592, 512, 56]].forEach((g, i) => out.push({ id: 'lg_tort_goat' + i, x: g[1], y: g[2], hw: 26, h: 60, draw: (c, t) => G.drawCreature(c, g[0], g[1], g[2], g[3], { flip: !i, t: t + i }), onClick: useBed }));
      if (s.step === 6) out.push(beast(516, 500, meet));
    }
    return out;
  }
  G.worldExt = G.worldExt || [];
  G.worldExt.push((planet, area) => entries(planet, area));

  // ---------- events ----------
  function sync() {
    if (!G.S || !G.S.started) return;
    if (open()) gate('o');
    drift();
  }
  G.on('flag', sync); G.on('scene', (d) => { if (d.name === 'ship') { const s = ST(); if (s.step === 5) s.away = 1; } sync(); });
  G.on('enterArea', (d) => {
    const s = ST(); sync();
    if (s.step === 5) {
      if (d.area !== BASE) s.away = 1;
      else if (s.away) { setStep(6); setTimeout(() => { if (here() === BASE && !G.ui.isBlocking()) say([LL('空气里有潮湿的石头味。', 'The air smells of wet stone.'), LL('塔基上站着一座塔。塔下面，有东西在呼吸。', 'A tower is standing on the base. Underneath the tower, something is breathing.')]); }, 700); }
    }
  });
  addQuests();
})();
