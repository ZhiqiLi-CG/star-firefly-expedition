// 技谱: moves recorded on thin crystal sheets, found in the world and taught to creatures (extra id 'scores').
// A sheet is never used up. Sources: hidden in areas (six ways of hiding), small favours for residents, battles against
// pilots, second victories over guardians, and three copies sold by the keeper on the ship.
// State: G.S.sc_ = { met, got: {sheetId: 1}, fav: {npcId: {n0}}, w: {areaId: wild wins}, tw: pilot battles won,
//   og: {planetId: guardian beaten again}, n: moves taught, rl: moves relearned, beat: {n: story beat told}, full }.
// A creature remembers what it was taught in mon.sc = [moveId]. Loads in node too (data and rules, no drawing).
// Read-only view for tests and other modules: G.scores.
(function () {
  const G = window.G, hasDom = typeof document !== 'undefined';
  const KEEPER = LL('裴听弦', 'Pell'), TAU = Math.PI * 2;

  // =====================================================================
  // moves: only effect kinds js/battle.js already implements
  // =====================================================================
  const st = (stat, n, to, ch) => Object.assign({ k: 'stage', stat, n, to }, ch ? { ch } : {});
  const ail = (s, to, ch) => Object.assign({ k: 'status', s, to }, ch ? { ch } : {});
  const mv = (id, name, el, cat, pow, acc, pp, desc, fx, pri) => Object.assign({ id: 'sc_' + id, name, el, cat, pow, acc, pp, desc, fx }, pri ? { pri } : {});
  G.addMoves([
    mv('breath', LL('换气', 'Catch Breath'), 'plain', 'stat', 0, 0, 10, LL('停下来深吸一口气：恢复 30% 体力，速度提升 1 级。', 'Stops and takes one deep breath: recovers 30% HP and raises Speed by 1 stage.'), [{ k: 'heal', pct: 30 }, st('spe', 1, 'self')]),
    mv('sixbeat', LL('六拍', 'Six Beats'), 'plain', 'phys', 22, 95, 15, LL('跟着拍子连打 3 到 5 下，剩下的那几拍是留给对手发愣的。', 'Strikes 3 to 5 times on the beat. The beats left over are for the foe to stand there wondering.'), [{ k: 'multi', min: 3, max: 5 }]),
    mv('late', LL('后发', 'Second Mover'), 'plain', 'phys', 95, 100, 10, LL('让对手先出手，再把力气原样还回去。总是最后行动。', 'Lets the foe go first, then hands the force straight back. Always moves last.'), [], -1),
    mv('daybreak', LL('一觉到天明', 'Sleep Till Dawn'), 'plain', 'stat', 0, 0, 5, LL('说睡就睡：体力全部恢复，自己陷入睡眠。', 'Asleep the moment it decides to be: recovers all HP, then falls asleep.'), [{ k: 'heal', pct: 100 }, ail('sleep', 'self')]),
    mv('allin', LL('孤注', 'Stake It All'), 'plain', 'spec', 125, 90, 5, LL('把手里的全押上去。之后自己的特攻大幅降低，防御降低。', 'Puts everything it holds on the table. Afterward its Spirit drops sharply and its Defense drops.'), [st('spa', -2, 'self'), st('def', -1, 'self')]),
    mv('unarmor', LL('卸甲', 'Shed Armor'), 'plain', 'stat', 0, 0, 5, LL('丢下所有护身的东西：速度大幅提升，攻击和特攻提升；防御和特防降低。', 'Throws off everything that protects it: Speed rises sharply, Attack and Spirit rise; Defense and Ward drop.'), [st('spe', 2, 'self'), st('atk', 1, 'self'), st('spa', 1, 'self'), st('def', -1, 'self'), st('spd', -1, 'self')]),
    mv('twig', LL('借枝', 'Borrowed Bough'), 'moss', 'phys', 70, 100, 15, LL('踩着弯枝弹出去，有一半机会让自己的速度提升。', 'Springs off a bent branch, with an even chance to raise its own Speed.'), [st('spe', 1, 'self', 50)]),
    mv('rootnote', LL('根音', 'Root Note'), 'moss', 'spec', 70, 100, 15, LL('从地底传上来的低音，听见的对手常常使不上劲，攻击降低。', 'A low note from deep underground. Those who hear it often go weak, and their Attack drops.'), [st('atk', -1, 'foe', 50)]),
    mv('ladle', LL('一瓢', 'One Ladleful'), 'tide', 'spec', 65, 0, 20, LL('不多不少一瓢水，泼出去从不落空。', 'One ladle of water, no more and no less. It is never spilled in vain, and never misses.'), []),
    mv('ebb', LL('退潮时', 'Ebb Pull'), 'tide', 'phys', 75, 100, 15, LL('借着往回抽的水势撞过去，有时顺便带走对手的攻击。', 'Rides the pull of the outgoing water into the foe, sometimes carrying off some of its Attack.'), [st('atk', -1, 'foe', 30)]),
    mv('wick', LL('剪烛', 'Candle Trim'), 'flame', 'spec', 70, 100, 15, LL('火苗一明一暗，晃得对手看不准，有时命中降低。', "The flame dips and flares until the foe can't judge the distance. Sometimes lowers its Accuracy."), [st('acc', -1, 'foe', 30)]),
    mv('kindling', LL('以身为薪', 'Self as Fuel'), 'flame', 'stat', 0, 0, 5, LL('把自己点着：特攻大幅提升，速度提升，同时自己灼伤。', 'Sets itself alight: Spirit rises sharply and Speed rises, but it burns itself too.'), [st('spa', 2, 'self'), st('spe', 1, 'self'), ail('burn', 'self')]),
    mv('rod', LL('引雷针', 'Lightning Pin'), 'bolt', 'phys', 70, 100, 15, LL('把一道雷钉在对手身上，有一半机会让它的防御降低。', 'Pins the foe with a single bolt, with an even chance to lower its Defense.'), [st('def', -1, 'foe', 50)]),
    mv('carpet', LL('踩静电', 'Static Scuff'), 'bolt', 'phys', 45, 100, 20, LL('蹭两下地面就冲过去。先制攻击，偶尔让对手麻痹。', 'Scuffs the ground twice and charges. Strikes first, and now and then paralyzes the foe.'), [ail('para', 'foe', 10)], 1),
    mv('ballast', LL('压舱石', 'Ballast Stone'), 'rock', 'phys', 75, 95, 15, LL('抱着一块石头砸下去，有一半机会站得更稳，防御提升。', 'Hugs a stone and comes down with it, with an even chance to stand firmer and raise its Defense.'), [st('def', 1, 'self', 50)]),
    mv('page', LL('翻页风', 'Page-Turn Wind'), 'gale', 'spec', 75, 100, 15, LL('一阵刚好能翻过一页的风。对手容易看丢下一行，有时命中降低。', 'A gust just strong enough to turn one page. The foe tends to lose its place, and sometimes its Accuracy drops.'), [st('acc', -1, 'foe', 20)]),
    mv('ferry', LL('提灯过河', 'Lantern Ferry'), 'star', 'spec', 75, 0, 15, LL('一盏灯慢慢渡过去。走得慢，但一定会到，不会落空。', "A single lamp makes its slow way across. It's in no hurry, but it always arrives, and never misses."), []),
    mv('stillwater', LL('静水', 'Still Water'), 'star', 'stat', 0, 0, 10, LL('心静得像一面水：特攻、特防和命中各提升 1 级。', 'A mind as calm as a sheet of water: raises Spirit, Ward and Accuracy by 1 stage each.'), [st('spa', 1, 'self'), st('spd', 1, 'self'), st('acc', 1, 'self')]),
    mv('thinice', LL('薄冰', 'Thin Ice'), 'frost', 'phys', 80, 90, 10, LL('踩碎脚下的冰，连人带冰一起滑过去。常常让对手速度降低。', "Breaks the ice underfoot and slides across, ice and all. Often lowers the foe's Speed."), [st('spe', -1, 'foe', 50)]),
    mv('pushhand', LL('推手', 'Soft Push'), 'brawl', 'phys', 60, 100, 15, LL('不硬碰，顺着来势一送。一定会让对手的攻击降低。', "Doesn't meet force with force, only sends it along its way. Always lowers the foe's Attack."), [st('atk', -1, 'foe')]),
    mv('tread', LL('踩影', 'Shadow Tread'), 'shade', 'phys', 70, 100, 15, LL('一脚踩住对手的影子。影子走不了，它也快不起来。', "Plants one foot on the foe's shadow. The shadow can't leave, and the foe can't go any faster than it does."), [st('spe', -1, 'foe', 50)]),
    mv('hush', LL('耳语', 'Whisper'), 'shade', 'stat', 0, 100, 15, LL('在对手耳边说了一句什么。它想了很久，特攻大幅降低。', "Says something in the foe's ear. The foe thinks about it for a long time, and its Spirit drops sharply."), [st('spa', -2, 'foe')]),
    mv('ratchet', LL('棘轮', 'Ratchet'), 'gear', 'phys', 60, 100, 15, LL('只许往前、不许往后的一击。有一半机会让自己的攻击提升。', 'A blow that can only go forward, never back. Has an even chance to raise its own Attack.'), [st('atk', 1, 'self', 50)]),
    mv('dose', LL('以毒养身', 'Venom Tonic'), 'venom', 'stat', 0, 0, 5, LL('抿一小口毒：恢复 75% 体力，自己随后中毒。', 'Takes a tiny sip of poison: recovers 75% HP, then is poisoned.'), [{ k: 'heal', pct: 75 }, ail('poison', 'self')]),
    mv('duet', LL('二重唱', 'Duet'), 'chime', 'spec', 40, 100, 12, LL('一高一低两个音，先后打中对手，常常让它特防降低。', "Two notes, one high and one low, land one after the other. Often lowers the foe's Ward."), [{ k: 'multi', min: 2, max: 2 }, st('spd', -1, 'foe', 50)]),
  ]);

  // =====================================================================
  // who can learn what
  // =====================================================================
  // body kinds, one entry per evolution line (read off the creatures' own shapes); a line can have two
  const BODY = { wing: LL('翼', 'Wing'), fin: LL('鳍', 'Fin'), claw: LL('爪', 'Claw'), horn: LL('角', 'Horn'), shell: LL('甲', 'Shell'), coil: LL('须', 'Coil') };
  const BODY_TEXT = { wing: LL('有翼', 'wings'), fin: LL('有鳍', 'fins'), claw: LL('有利爪或长臂', 'claws or long arms'), horn: LL('有角', 'horns'), shell: LL('有甲壳', 'a shell'), coil: LL('长躯或多须', 'a long body or tendrils') };
  const LINE_BODY = {
    moss_1: 'shell', moss_2: 'coil', moss_3: 'claw', moss_4: 'horn shell', tide_1: 'fin coil', tide_2: 'fin claw', tide_3: 'fin coil', tide_4: 'fin coil',
    flame_1: 'claw', flame_2: 'shell claw', flame_3: 'wing', flame_4: 'shell horn', bolt_1: 'claw', bolt_2: 'coil', bolt_3: 'shell horn', bolt_4: 'horn',
    rock_1: 'horn', rock_2: 'shell claw', rock_3: 'shell claw', rock_4: 'claw', gale_1: 'wing', gale_2: 'wing claw', gale_3: 'coil horn', gale_4: 'wing',
    star_1: 'wing claw', star_2: 'fin horn', star_3: 'coil', star_4: 'wing', plain_1: 'claw horn', plain_2: 'wing',
    frost_1: 'claw', frost_2: 'coil', frost_3: 'shell claw', frost_4: 'claw', brawl_1: 'shell claw', brawl_2: 'shell', brawl_3: 'claw', brawl_4: 'horn',
    venom_1: 'fin', venom_2: 'coil', venom_3: 'wing claw', venom_4: 'coil', gear_1: 'claw', gear_2: 'shell', gear_3: 'wing', gear_4: 'shell',
    shade_1: 'claw', shade_2: 'fin coil', shade_3: 'wing', shade_4: 'wing claw', chime_1: 'wing', chime_2: 'shell', chime_3: 'horn', chime_4: 'coil',
    legend_bell: 'coil', legend_tort: 'shell', legend_mantis: 'claw wing', legend_ray: 'wing fin',
  };
  const finalOf = (sp) => { let s = sp; for (let i = 0; i < 6; i++) { const e = G.SPECIES[s] && G.SPECIES[s].evo; if (!e || !G.SPECIES[e.to]) break; s = e.to; } return s; };
  const bodyOf = (sp) => {
    const t = LINE_BODY[sp] || LINE_BODY[sp.replace(/[a-z]$/, '')];
    if (t) return t.split(' ');
    const l = (G.SPECIES[finalOf(sp)] || {}).look || {}, out = []; // a line added later: read its drawing data
    if (l.wings === 'big') out.push('wing'); if (l.wings === 'fin' || l.body === 'fish') out.push('fin'); if (l.horn >= 2) out.push('horn'); if (/serpent|blob|orb/.test(l.body)) out.push('coil');
    return out.length ? out : ['claw'];
  };
  // everything is judged on the last form of the line, so evolving never changes the answer
  const profile = (sp) => {
    const b = G.SPECIES[finalOf(sp)].base;
    return { els: G.SPECIES[sp].el.concat(G.SPECIES[finalOf(sp)].el), body: bodyOf(sp), force: b.atk * 1.15 >= b.spa, mind: b.spa * 1.15 >= b.atk };
  };
  const linePool = (sp) => { // [[level, moveId]] of the species and of the forms it evolved from
    const out = [], seen = {}; let cur = sp;
    for (let i = 0; cur && i < 6; i++) {
      for (const [l, id] of G.SPECIES[cur].learn) if (G.MOVES[id] && !(seen[id] <= l)) seen[id] = l;
      cur = Object.keys(G.SPECIES).find((k) => G.SPECIES[k].evo && G.SPECIES[k].evo.to === cur);
    }
    for (const id in seen) out.push([seen[id], id]);
    return out.sort((a, b) => a[0] - b[0]);
  };
  const taughtNow = (mon) => (mon.sc || []).filter((id) => mon.moves.some((m) => m.id === id));
  const capOf = (mon) => (/^legend/.test(mon.sp) ? 1 : 2) + (S().full ? 1 : 0);

  // =====================================================================
  // the sheets
  // =====================================================================
  // els / body: who can learn it besides the move's own element (either one is enough); all: everybody.
  // strict: 普 creatures, who try everything, cannot learn it. lv: lowest level.
  // src: hide (area, way, at) · fav (resident) · duel (n pilot battles) · oath (n guardians beaten again) · buy (price)
  const hide = (area, way, at, o) => Object.assign({ src: 'hide', area, way, at }, o || {});
  const SHEETS = [
    { id: 'breath', lv: 6, all: 1, ...hide('verda_1', 'glint', [452, 402]), hint: LL('降落坪上，小溪这一侧，倒映着天光的不只是水。', "At the landing, on the near side of the brook. Water isn't the only thing holding the sky.") },
    { id: 'twig', lv: 12, els: ['gale', 'frost'], body: ['claw', 'wing'], ...hide('verda_2', 'shelf', [660, 350]), hint: LL('高台的晶门后面。三朵会响的蘑菇，从低敲到高。', 'Behind the crystal gate on the high ledge. Three mushrooms that ring: tap them from low to high.') },
    { id: 'ladle', lv: 14, els: ['frost', 'moss'], body: ['fin', 'coil'], ...hide('marea_1', 'mound', [470, 400]), hint: LL('栈桥旁的沙地里有一小堆踩不实的沙，多挖几下。', "In the sand by the pier there's a little mound that won't pack down. Dig a few times.") },
    { id: 'ebb', lv: 18, els: ['rock'], body: ['fin', 'shell'], ...hide('marea_3', 'hum', [468, 520]), hint: LL('海沟对岸有一处地面在响。站到旁边，别动，听它说完。', 'Across the trench, a patch of ground is humming. Stand beside it, keep still, and hear it out.') },
    { id: 'wick', lv: 20, els: ['star', 'bolt'], body: ['wing', 'coil'], ...hide('pyra_1', 'mound', [800, 420]), hint: LL('营地东头有一堆还温着的灰，多拨几下。', "At the east end of the camp is a heap of ash that's still warm. Give it a few pokes.") },
    { id: 'flame_fang', lv: 25, els: ['brawl', 'bolt'], body: ['claw'], ...hide('pyra_3', 'seal', [300, 470], { need: 'tide', shell: '#ff7a35' }), hint: LL('火山口里有一张谱烧得通红，得有潮系的伙伴替它降温。', 'In the crater, a score has burned red-hot. It needs a Tide partner to cool it.') },
    { id: 'rod', lv: 25, els: ['rock', 'gear'], body: ['horn', 'claw'], ...hide('volta_1', 'hum', [262, 436]), hint: LL('避雷港三根铜柱前的空地，雷声之间还有一个声音。站着别动，等雷停。', "In front of the three copper pillars at Rodhaven Harbor, there's another sound between the thunderclaps. Keep still and wait for the thunder to stop.") },
    { id: 'bolt_arc', lv: 28, els: ['star', 'gale'], body: ['coil', 'wing'], ...hide('volta_2', 'shelf', [240, 356]), hint: LL('积云回廊的高台上。三根铜针，从低敲到高。', 'On the high ledge of Cumulus Gallery. Three copper needles, tapped from low to high.') },
    { id: 'ballast', lv: 31, els: ['brawl', 'gear', 'tide'], body: ['shell'], ...hide('terron_1', 'mound', [420, 470]), hint: LL('赭石营中间有一堆不像自然塌下来的碎石。', "In the middle of Ochre Camp is a pile of rubble that doesn't look as if it fell there by itself.") },
    { id: 'rock_gem', lv: 36, els: ['star', 'frost', 'flame'], ...hide('terron_3', 'trail', [610, 520], { trail: [[180, 430], [430, 470]] }), hint: LL('裂层遗迹里飘着一个会躲人的音符，追它三次。', 'A shy note is drifting around Splitstone Ruins. Chase it three times.') },
    { id: 'page', lv: 38, els: ['star', 'frost', 'plain'], body: ['wing', 'coil'], ...hide('aeris_1', 'trail', [860, 410], { trail: [[330, 460], [520, 420]] }), hint: LL('云阶码头的风里夹着一个音符，它会带你过桥。', "There's a note caught in the wind at Cloudstep Dock. It will lead you over the bridge.") },
    { id: 'gale_slash', lv: 44, strict: 1, els: ['star'], body: ['wing'], ...hide('aeris_3', 'seal', [560, 420], { need: 'bolt', shell: '#ffe27a' }), hint: LL('苍穹之巅有一团不散的静电裹着什么。雷系的伙伴摸得着它。', "On Firmament Peak, a knot of static that won't disperse has something wrapped inside. A Bolt partner can touch it.") },
    { id: 'ferry', lv: 46, els: ['tide', 'chime', 'shade'], body: ['coil', 'fin'], ...hide('nebula_1', 'hum', [570, 480]), hint: LL('微光渡口，星砂与星芒草之间。站着别动，听水下。', 'Glimmer Crossing, between the star sand and the starburst grass. Keep still and listen under the water.') },
    { id: 'star_meteor', lv: 50, strict: 1, els: ['rock', 'flame'], body: ['claw', 'horn'], ...hide('nebula_2', 'shelf', [730, 356]), hint: LL('星云回廊的高台上。三簇晶石，从低敲到高。', 'On the high ledge of Nebula Gallery. Three clusters of crystal, tapped from low to high.') },
    { id: 'unarmor', lv: 54, strict: 1, body: ['claw', 'horn', 'wing'], ...hide('nebula_3', 'after', [600, 470]), hint: LL('诞生之环。要等它的主人点了头，谱才会从光里落下来。', "The Ring of Birth. The score will only drift down out of the light once the ring's owner has nodded to you.") },
    { id: 'thinice', lv: 32, els: ['tide', 'gale'], body: ['claw', 'fin'], ...hide('glacia_1', 'hum', [230, 440]), hint: LL('封冻泊场的湖岸边，冰在自言自语。站着别动，听完。', 'On the lake shore at the Frozen Berth, the ice is talking to itself. Keep still and hear it out.') },
    { id: 'frost_facet', lv: 38, strict: 1, els: ['tide', 'star'], body: ['coil'], ...hide('glacia_3', 'seal', [600, 430], { need: 'flame', shell: '#bfeaff' }), hint: LL('沉眠冰堂里有一张谱冻在冰里，焰系的伙伴焐得开。', 'In the Slumbering Ice Hall, a score is frozen into the ice. A Flame partner can thaw it.') },
    { id: 'pushhand', lv: 46, els: ['rock', 'frost'], body: ['claw', 'horn'], ...hide('agon_2', 'trail', [850, 530], { trail: [[210, 440], [500, 420]] }), hint: LL('悬环石谷里有个音符，走一步退半步。跟着它过两座桥。', "In Hanging Ring Gorge there's a note that takes one step forward and half a step back. Follow it over two bridges.") },
    { id: 'brawl_breaker', lv: 52, strict: 1, els: ['rock', 'gear'], body: ['horn', 'shell'], ...hide('agon_3', 'after', [480, 430]), hint: LL('镇鼓大擂。擂主认了输，鼓面上才会震出那一页。', 'The Great Drum Arena. Only when the champion concedes will the drumhead shake that page loose.') },
    { id: 'dose', lv: 18, els: ['moss', 'shade'], body: ['coil', 'fin'], ...hide('mire_2', 'mound', [300, 470]), hint: LL('垂盖菌林的泥里埋着东西，咕嘟咕嘟冒泡的那一堆。', 'Something is buried in the mud of Droopcap Grove. Look for the heap that bubbles.') },
    { id: 'ratchet', lv: 25, els: ['rock', 'brawl', 'bolt'], body: ['shell'], ...hide('ferra_2', 'seal', [600, 480], { need: 'bolt', shell: '#aebccb' }), hint: LL('传送铸造厅里有只锁死的铁盒，雷系的伙伴能让它转起来。', 'In the Conveyor Foundry is an iron box, locked solid. A Bolt partner can get it turning.') },
    { id: 'tread', lv: 40, els: ['frost', 'venom'], body: ['claw'], ...hide('umbra_2', 'hum', [440, 470]), hint: LL('黑玻璃林里有一处没有影子的地方。站进去，别动。', 'Somewhere in Black Glass Grove is a spot with no shadows. Step in and keep still.') },
    { id: 'shade_behind', lv: 46, strict: 1, els: ['frost', 'gale'], body: ['claw'], ...hide('umbra_3', 'after', [480, 440]), hint: LL('恒蚀天坑。等幕布拉开以后，再回头看一眼身后。', 'Ever-Eclipse Pit. Once the curtain has been drawn, take one look behind you.') },
    { id: 'duet', lv: 56, els: ['tide', 'gale', 'plain'], body: ['wing', 'coil'], ...hide('sona_2', 'trail', [760, 470], { trail: [[260, 470], [520, 430]] }), hint: LL('风管峡谷里有个落单的音，正在找另一个。追上它。', 'In Windpipe Canyon, a note on its own is looking for another. Catch up with it.') },
    { id: 'chime_resonance', lv: 62, strict: 1, els: ['star', 'moss'], body: ['coil', 'wing'], ...hide('sona_3', 'after', [480, 440]), hint: LL('鸣镜天坑。那支曲子唱完以后，坑底会留下最后一页。', 'Ringing Mirror Pit. When that song has been sung to the end, the last page will be waiting at the bottom.') },

    { id: 'moss_sprout', lv: 12, els: ['tide', 'star', 'rock'], body: ['coil'], src: 'fav', npc: 'verda_n4', task: { t: 'ore', id: 'ore_moss', n: 3 }, hint: LL('苔毯林地的研究员苏桐，在凑一份土样。', 'Alder, the researcher in Mosscarpet Woods, is putting together a soil sample.') },
    { id: 'daybreak', lv: 16, els: ['tide', 'rock', 'frost'], body: ['shell', 'fin'], src: 'fav', npc: 'marea_n4', task: { t: 'wins', n: 3 }, hint: LL('珊瑚浅滩的洛汐，三天没睡好了。', "Nerys, in Coral Shallows, hasn't had a good night's sleep in three days.") },
    { id: 'kindling', lv: 24, els: ['star', 'bolt'], body: ['wing'], src: 'fav', npc: 'pyra_n5', task: { t: 'ore', id: 'ore_flame', n: 4 }, hint: LL('炎心火山口的老工匠烬叔，炉子缺一把好料。', 'Ashby, the old smith at Flameheart Crater, is short of good fuel for the furnace.') },
    { id: 'carpet', lv: 24, els: ['flame', 'gale'], body: ['claw'], src: 'fav', npc: 'volta_n1', task: { t: 'el', el: 'rock' }, hint: LL('避雷港的闪铃，想摸一摸不带电的东西。', "Bell, at Rodhaven Harbor, would like to touch something that isn't charged.") },
    { id: 'rootnote', lv: 32, els: ['star', 'frost', 'tide'], body: ['coil'], src: 'fav', npc: 'terron_n4', task: { t: 'el', el: 'moss' }, hint: LL('回声峡谷的古砚，有一面石壁一直读不出来。', 'Slate, in Echo Canyon, has a stone wall that has never quite been read.') },
    { id: 'late', lv: 40, els: ['rock', 'brawl'], body: ['shell', 'horn'], src: 'fav', npc: 'aeris_n4', task: { t: 'wins', n: 4 }, hint: LL('浮岛长廊的衡风，想知道风什么时候会停一下。', 'Vane, on Skyisle Walk, wants to know when the wind is going to pause.') },
    { id: 'stillwater', lv: 46, els: ['tide', 'frost', 'chime'], body: ['coil'], src: 'fav', npc: 'nebula_n2', task: { t: 'colors', n: 5 }, hint: LL('微光渡口的小萤，在数天上有几种颜色。', 'Glim, at Glimmer Crossing, is counting how many colors there are in the sky.') },
    { id: 'frost_sail', lv: 36, els: ['tide', 'gale'], body: ['fin', 'claw'], src: 'fav', npc: 'glacia_n5', task: { t: 'el', el: 'flame' }, hint: LL('沉眠冰堂的守眠人白蔺，手冷了很多年。', 'Bryony, the sleepwarden of the Slumbering Ice Hall, has had cold hands for many years.') },
    { id: 'brawl_gap', lv: 48, els: ['star', 'chime', 'bolt'], body: ['coil'], src: 'fav', npc: 'agon_n5', task: { t: 'wins', n: 5 }, hint: LL('镇鼓大擂的厉青梧，在等一个肯坐下来听的人。', 'Sterling, at the Great Drum Arena, is waiting for someone willing to sit down and listen.') },
    { id: 'venom_urn', lv: 22, els: ['shade', 'moss'], body: ['coil'], src: 'fav', npc: 'mire_n4', task: { t: 'wins', n: 3 }, hint: LL('垂盖菌林的温若菇，想让林子记住你的脚步。', 'Amanita, in Droopcap Grove, would like the grove to remember your footsteps.') },
    { id: 'gear_carrier', lv: 28, els: ['bolt', 'star', 'chime'], body: ['wing'], src: 'fav', npc: 'ferra_n4', task: { t: 'ore', id: 'ore_gear', n: 4 }, hint: LL('传送铸造厅的齐问荆，在修一台还想说话的机器。', 'Quill, in the Conveyor Foundry, is mending a machine that still has something to say.') },

    { id: 'flame_wave', lv: 28, els: ['star', 'gale', 'gear'], body: ['wing'], src: 'duel', n: 5, hint: LL('和别的驾驶员交手，赢满 5 场。挑战者、竞技场都算。', 'Win 5 battles against other Pilots. Challengers and the Arena both count.') },
    { id: 'bolt_hammer', lv: 40, strict: 1, els: ['rock', 'gear', 'brawl'], body: ['shell', 'horn'], src: 'duel', n: 15, hint: LL('和别的驾驶员交手，赢满 15 场。挑战者、竞技场都算。', 'Win 15 battles against other Pilots. Challengers and the Arena both count.') },
    { id: 'star_pulse', lv: 44, els: ['bolt', 'tide', 'shade'], body: ['coil', 'wing'], src: 'oath', n: 1, hint: LL('有守护者愿意再和你打一场的时候，再赢它一次。', 'When a guardian is willing to fight you again, beat it once more.') },
    { id: 'rock_quake', lv: 48, strict: 1, els: ['brawl', 'flame', 'gear'], body: ['horn', 'shell'], src: 'oath', n: 3, hint: LL('让 3 位守护者第二次为你点头。', 'Have 3 guardians nod to you a second time.') },
    { id: 'allin', lv: 55, strict: 1, els: ['star', 'chime', 'shade'], body: ['wing', 'coil'], src: 'oath', n: 5, hint: LL('让 5 位守护者第二次为你点头。', 'Have 5 guardians nod to you a second time.') },

    { id: 'sixbeat', lv: 10, body: ['claw', 'shell', 'horn'], src: 'buy', price: 600, hint: KEEPER + LL('手里有一份抄本。', ' has a copy of this one.') },
    { id: 'hush', lv: 18, els: ['star', 'venom', 'chime'], body: ['coil', 'fin'], src: 'buy', price: 1200, after: 'boss_marea', hint: KEEPER + LL('手里有一份抄本，要等澜海星的守护者认可你。', ' has a copy, but the guardian of Marea must accept you first.') },
    { id: 'tide_wave', lv: 26, els: ['frost', 'star'], body: ['fin'], src: 'buy', price: 3000, after: 'boss_volta', hint: KEEPER + LL('手里有一份抄本，要等霆云星的守护者认可你。', ' has a copy, but the guardian of Volta must accept you first.') },
  ];
  const moveIdOf = (id) => (G.MOVES['sc_' + id] ? 'sc_' + id : id);
  const planetOfArea = (aid) => aid.replace(/_\d+$/, '');
  const planetsNow = () => (G.allPlanets ? G.allPlanets() : G.PLANET_ORDER);
  const npcPlace = (npc) => { const p = G.PLANETS[npc.replace(/_n\d+$/, '')]; if (!p) return null; for (const a of p.areas) for (const n of a.npcs || []) if (n.id === npc) return { p, a, n }; return null; };
  // a place this file does not know yet still gets one sheet: a middling move of its own element in its second area
  function extraSheets() {
    const out = [];
    for (const pid of planetsNow()) {
      const p = G.PLANETS[pid]; if (!p || SHEETS.some((s) => s.area && planetOfArea(s.area) === pid)) continue;
      const a = p.areas[1] || p.areas[0], used = (id) => SHEETS.some((s) => moveIdOf(s.id) === id);
      const m = Object.values(G.MOVES).filter((v) => v.el === p.el && v.pow >= 65 && v.pow <= 85 && !used(v.id) && v.id.startsWith(p.el + '_')).sort((x, y) => y.pow - x.pow)[0];
      if (m) out.push({ id: m.id, lv: Math.round((p.lv[0] + p.lv[1]) / 2), els: [], body: m.cat === 'phys' ? ['claw', 'horn'] : ['wing', 'coil'], ...hide(a.id, 'glint', [480, 460]), hint: LL(`${p.name}的${a.name}，有什么在地上一闪一闪。`, `Something is glinting on the ground in ${a.name}, ${p.name}.`) });
    }
    return out;
  }
  let memo = null, memoN = -1;
  function sheets() { // only what can exist in this build: the move is loaded and its place is there
    const n = Object.keys(G.MOVES).length * 100 + planetsNow().length; if (memo && memoN === n) return memo;
    memoN = n;
    memo = SHEETS.concat(extraSheets()).filter((s) => G.MOVES[moveIdOf(s.id)] && (s.src !== 'hide' || (G.PLANETS[planetOfArea(s.area)] && G.PLANETS[planetOfArea(s.area)].areas.some((a) => a.id === s.area))) && (s.src !== 'fav' || npcPlace(s.npc)));
    memo.forEach((s) => { s.move = moveIdOf(s.id); });
    return memo;
  }
  const sheet = (id) => sheets().find((s) => s.id === id) || null;

  // null = can learn; otherwise the reason, in words
  function refuse(mon, s) {
    const M = G.MOVES[s.move], p = profile(mon.sp), name = G.monName(mon);
    if (mon.moves.some((m) => m.id === s.move)) return LL(`${name}已经会这一招了。`, `${name} already knows this move.`);
    const own = linePool(finalOf(mon.sp)).find((e) => e[1] === s.move);
    if (own) return own[0] <= mon.lv ? LL('它自己就学过这一招，去「回想」里找。', 'It has learned this one on its own before. Look under "Recall".') : LL(`它到 Lv.${own[0]} 会自己领悟，不用教。`, `It will work this out by itself at Lv.${own[0]}. No need to teach it.`);
    const plain = p.els.includes('plain') && !s.strict;
    if (!s.all && !plain && !p.els.includes(M.el) && !(s.els || []).some((e) => p.els.includes(e)) && !(s.body || []).some((b) => p.body.includes(b))) return LL('身体和属性都对不上这张谱。', 'Neither its body nor its element suits this score.');
    if (M.cat === 'phys' && !p.force) return LL('这是要用力气的谱，它更擅长用灵性。', 'This score takes strength. Its gift is spirit.');
    if (M.cat === 'spec' && !p.mind) return LL('这是要用灵性的谱，它更擅长用力气。', 'This score takes spirit. Its gift is strength.');
    if (mon.lv < s.lv) return LL(`还早，要 Lv.${s.lv}。`, `Too soon. It needs Lv.${s.lv}.`);
    return null;
  }
  const overCap = (mon, forgetId) => taughtNow(mon).filter((id) => id !== forgetId).length >= capOf(mon);
  function ruleText(s) {
    if (s.all) return LL(`谁都能学 · Lv.${s.lv} 起`, `Any Lumen · Lv.${s.lv}+`);
    const M = G.MOVES[s.move], els = [M.el].concat(s.els || []).concat(s.strict ? [] : ['plain']).filter((e, i, a) => G.ELS[e] && a.indexOf(e) === i).map((e) => G.ELS[e].name).join(LL('、', ', '));
    return LL(`${els}系`, `${els}`) + ((s.body || []).length ? LL(`，或${s.body.map((b) => BODY_TEXT[b]).join('、')}的星灵`, `, or any Lumen with ${s.body.map((b) => BODY_TEXT[b]).join(' / ')}`) : '') + (M.cat === 'phys' ? LL('；靠力气', '; needs strength') : M.cat === 'spec' ? LL('；靠灵性', '; needs spirit') : '') + LL(` · Lv.${s.lv} 起`, ` · Lv.${s.lv}+`);
  }

  // =====================================================================
  // state
  // =====================================================================
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  function S() {
    let s = G.S.sc_; if (s && s._ok) return s;
    s = G.S.sc_ = obj(s); for (const k of ['got', 'fav', 'w', 'og', 'beat']) s[k] = obj(s[k]);
    for (const k of ['tw', 'n', 'rl']) s[k] = Math.max(0, Math.floor(+s[k] || 0));
    Object.defineProperty(s, '_ok', { value: 1 }); // not saved: checked once per loaded state
    return s;
  }
  const has = (id) => !!S().got[id];
  const nGot = () => sheets().filter((s) => has(s.id)).length;
  const flag = (f) => !!(G.S.flags && G.S.flags[f]);
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* no audio */ } };
  const commit = () => { if (G.quests && G.quests.evaluate) G.quests.evaluate(); G.hud && G.hud.refresh && G.hud.refresh(); G.save(); };

  // ---------- teaching ----------
  // forgetId: the move that makes room (needed when four are known)
  function teach(mon, id, forgetId) {
    const s = sheet(id); if (!s || !has(id)) return LL('这张谱还没找到。', "You haven't found this score yet.");
    const no = refuse(mon, s); if (no) return no;
    if (overCap(mon, forgetId)) return LL(`一只星灵身上最多带 ${capOf(mon)} 招谱上学来的，得换掉其中一招。`, `A Lumen can carry at most ${capOf(mon)} moves learned from scores. One of those has to go.`);
    return put(mon, s.move, forgetId, () => { mon.sc = (mon.sc || []).filter((v) => v !== s.move).concat(s.move); S().n++; });
  }
  function put(mon, moveId, forgetId, then) {
    const i = mon.moves.findIndex((m) => m.id === forgetId), entry = { id: moveId, pp: G.MOVES[moveId].pp };
    if (mon.moves.length >= 4 && i < 0) return LL('四招都满了，先选一招让它放下。', 'It already has four moves. Choose one to set down first.');
    if (i >= 0) mon.moves.splice(i, 1, entry); else mon.moves.push(entry);
    then(); G.emit('scoreTaught', { mon, move: moveId, forgot: i >= 0 ? forgetId : null }); commit(); return null;
  }
  // ---------- relearning: every move it once knew or could have known by now, and everything it was taught ----------
  const relearnList = (mon) => {
    const own = linePool(mon.sp).filter((e) => e[0] <= mon.lv).map((e) => ({ id: e[1], lv: e[0] }));
    const taught = (mon.sc || []).filter((id) => G.MOVES[id] && !own.some((o) => o.id === id)).map((id) => ({ id, sheet: 1 }));
    return own.concat(taught).filter((o) => !mon.moves.some((m) => m.id === o.id));
  };
  const relearnFee = (mon) => (S().rl ? 20 + mon.lv * 3 : 0); // the first time is free
  function relearn(mon, moveId, forgetId) {
    const e = relearnList(mon).find((o) => o.id === moveId), fee = relearnFee(mon);
    if (!e) return LL('它想不起这一招。', "It can't recall this move.");
    if (e.sheet && overCap(mon, forgetId)) return LL(`一只星灵身上最多带 ${capOf(mon)} 招谱上学来的，得换掉其中一招。`, `A Lumen can carry at most ${capOf(mon)} moves learned from scores. One of those has to go.`);
    if (G.S.coins < fee) return LL(`星币不够，要 ${fee}。`, `Not enough Star Coins. You need ${fee}.`);
    return put(mon, moveId, forgetId, () => { G.S.coins -= fee; S().rl++; });
  }
  // a move learned by levelling up never pushes out a taught one: the next candidate gives way, or the new move waits in 回想
  let growing = null;
  if (G.gainExp && G.forgetFor) {
    const gain = G.gainExp, forget = G.forgetFor;
    G.gainExp = function (mon) { const before = growing; growing = mon; try { return gain.apply(this, arguments); } finally { growing = before; } };
    G.forgetFor = function (known, newId) {
      const f = forget.apply(this, arguments), keep = growing ? taughtNow(growing) : [];
      if (!f || !keep.includes(f)) return f;
      const M = G.MOVES, rest = known.filter((id) => !keep.includes(id)), stat = rest.filter((id) => !(M[id].pow > 0)), weak = rest.filter((id) => M[id].pow > 0).sort((a, b) => M[a].pow - M[b].pow)[0];
      if (!(M[newId].pow > 0)) return stat[0] || null;
      return weak && M[weak].pow < M[newId].pow ? weak : stat[0] || null;
    };
  }

  G.scores = { SHEETS, sheets, sheet, state: S, has, refuse, ruleText, teach, relearn, relearnList, relearnFee, profile, taughtNow, capOf, linePool, finalOf };
  if (!hasDom) return;

  // =====================================================================
  // getting a sheet
  // =====================================================================
  const { el } = G.ui;
  const CAT = { phys: LL('物理', 'Physical'), spec: LL('特殊', 'Spirit'), stat: LL('变化', 'Support') };
  const blocking = () => !!(G.ui.isBlocking && G.ui.isBlocking());
  const toast = (t, ms) => G.ui.toast(t, ms);
  const say = (lines, speaker, onDone) => G.ui.dialog(lines, { speaker, onDone });
  const here = () => (G.sceneName === 'world' ? G.sceneParams.area : G.sceneName === 'ship' ? 'ship' : null);
  // run when nobody else is talking (other modules also react to the same battle or conversation); given up after a while
  function later(fn, ok) {
    let n = 0; const go = () => { if (ok && !ok()) return; if (blocking() || !here()) { if (n++ < 400) setTimeout(go, 250); return; } fn(); };
    setTimeout(go, 80);
  }
  const moveLine = (M) => LL(`${CAT[M.cat]}　威力 ${M.pow || '—'}　命中 ${M.acc || '必中'}　次数 ${M.pp}`, `${CAT[M.cat]} · Power ${M.pow || '—'} · Accuracy ${M.acc || '—'} · Uses ${M.pp}`) + (M.pri > 0 ? LL('　先制', ' · Priority') : M.pri < 0 ? LL('　后手', ' · Moves Last') : '');

  function grant(id, onDone) {
    const s = sheet(id); if (!s || has(id)) return;
    S().got[id] = 1; sfx('levelup'); commit(); G.emit('scoreFound', { id });
    const M = G.MOVES[s.move], cv = el('canvas', { width: 220, height: 220, style: 'width:110px;height:110px;flex:none' }), c = cv.getContext('2d');
    c.scale(2, 2); drawSheet(c, 55, 92, M.el, 1.4, 1.25);
    const can = G.S.team.filter((m) => !refuse(m, s));
    G.ui.modal({
      title: LL('得到一张技谱', 'You Got a Move Score'), compact: true, cls: 'sc-got',
      body: [el('div', { class: 'row', style: 'flex-wrap:nowrap;gap:14px;align-items:center' }, [cv, el('div', { class: 'col', style: 'gap:6px' }, [
        el('div', { class: 'row' }, [G.ui.elChip(M.el), el('b', { class: 'sc-name', text: M.name })]), el('div', { class: 'sc-sub', text: moveLine(M) }), el('div', { text: M.desc }),
        el('div', { class: 'sc-sub', text: LL('能学：', 'Can learn: ') + ruleText(s) }), el('div', { class: 'sc-ok', text: can.length ? LL('队伍里现在能学的：', 'On your team, ready to learn it: ') + can.map((m) => G.monName(m)).join(LL('、', ', ')) : LL('队伍里现在还没有能学它的星灵。', 'No one on your team can learn it yet.') }),
      ])]), el('div', { class: 'sc-sub', style: 'margin-top:8px', text: LL(`谱册 ${nGot()} / ${sheets().length}　在萤火号的研究室或「更多玩法 · 技谱」里传授。`, `Score Book ${nGot()} / ${sheets().length}. Teach moves in the Firefly's Lab, or under "More to Do · Move Score".`) })],
      buttons: [{ label: LL('收好', 'Put Away'), primary: true, onClick: (close) => close() }], onClose: () => { if (onDone) onDone(); },
    });
  }

  // ---------- battles: pilots, and guardians beaten a second time ----------
  let again = null;
  const guardianPlanet = (sp) => planetsNow().find((pid) => G.PLANETS[pid].areas.some((a) => a.boss && a.boss.sp === sp));
  G.on('scene', (d) => {
    if (d.name === 'battle') { const f = ((d.params || {}).foes || []).find((q) => q && /_4x$/.test(q.sp)), pid = f && /boss|trainer/.test(d.params.kind || '') ? guardianPlanet(f.sp) : null; again = pid && flag('boss_' + pid) ? pid : null; }
    spots = {}; still.t = 0;
  });
  G.on('battleEnd', (d) => {
    if (!d.win) { again = null; return; }
    const s = S(), aid = here();
    if (d.kind === 'trainer') s.tw++;
    if (d.kind === 'wild' && aid && aid !== 'ship') s.w[aid] = (s.w[aid] || 0) + 1;
    if (again) s.og[again] = 1;
    const who = again; again = null;
    const due = sheets().find((q) => !has(q.id) && ((q.src === 'duel' && d.kind === 'trainer' && s.tw >= q.n) || (q.src === 'oath' && who && Object.keys(s.og).length >= q.n)));
    if (!due) return;
    const boss = who && G.PLANETS[who].areas.find((a) => a.boss).boss.name;
    later(() => { if (has(due.id)) return; say(due.src === 'duel'
      ? [due.n < 10 ? LL('对手收起胶囊，却没有马上走。他从衣袋里摸出一片薄薄的晶片。', "Your rival puts away the capsules but doesn't leave right away, and takes a thin sliver of crystal out of a pocket.") : LL('这一次，对手是双手递过来的。', 'This time, your rival holds it out with both hands.'), due.n < 10 ? LL('「我捡了它半年，没有一只星灵肯学。你拿着吧，别让它老是闷着。」', '"I picked it up half a year ago, and not one Lumen has been willing to learn it. You take it. Don\'t leave it shut up in the dark."') : LL('「这是我师父的。他说，要给第一个让我输得心服的人。」', '"It was my teacher\'s. It\'s for the first person I lose to without a single regret. Those were the instructions."')]
      : [LL(`${boss}没有立刻离开。它低下头，朝地面轻轻一叩。`, `${boss} does not leave at once. It lowers its head and knocks lightly on the ground.`), [LL('刚才那一招落过的地方，结出了一片薄晶。它看了看你，又看了看你身边的伙伴。', 'Where that last move fell, a thin crystal has formed. It looks at you, and then at the partners beside you.'), LL('石缝里亮起一线光。它把那一页推到你脚边，像是在还一件借了很久的东西。', 'A line of light shows in a crack in the stone. It pushes the page over to your feet, like someone returning a thing borrowed long ago.'), LL('薄晶一层一层长出来，长到第五层才停。五位守护者的力道，都压在同一页上。', 'Thin crystal grows, layer upon layer, and stops only at the fifth. The strength of five guardians is pressed into one page.')][[1, 3, 5].indexOf(due.n)]], null, () => grant(due.id)); });
  });

  // =====================================================================
  // favours for residents
  // =====================================================================
  const FAV = {
    verda_n4: { ask: [LL('等一下，你口袋里那把音叉在响。裴先生肯把它给你，说明你手稳。', 'Wait a moment. That tuning fork in your pocket is ringing. If Mr. Pell gave it to you, you must have steady hands.'), LL('我这儿有一张谱，抄的是一株芽怎么把自己长回来。想换吗？给我 3 块苔纹晶，我正缺土样。', "I have a score here, copied from a sprout growing itself back. Want to trade? Bring me 3 Mosswork Crystals. I'm short on soil samples.")], wait: LL('苔纹晶还差一点。降落坪和林子里都有，闪光的就是。', 'You still need a few more Mosswork Crystals. Look for the glints, at the landing and in the woods.'), done: [LL('成色真好……这块里面还裹着半只露珠。', "What fine color… There's even half a dewdrop sealed inside this one."), LL('谱给你。它不难学，难的是相信自己会好起来。', "Here's the score. It isn't hard to learn. The hard part is believing you'll get better.")] },
    marea_n4: { ask: [LL('三天了。只要一闭眼，浅滩那边就有星灵打架。', 'Three days. Every time I close my eyes, Lumens start fighting over in the shallows.'), LL('你替我去劝劝？在这片浅滩赢 3 场，让它们累了，我也就能睡了。', "Would you go and calm them down? Win 3 battles in these shallows. Once they're tired, I can finally sleep.")], wait: LL('还在吵……我数到第一千四百只了。', "They're still at it… I've counted up to one thousand four hundred."), done: [LL('……你听。', '…Listen.'), LL('没有声音。太好了。这张谱送你，是我昨晚梦里记下来的，记完我就醒了，气得要命。', 'Not a sound. Wonderful. This score is for you. I wrote it down in a dream last night, and the moment it was finished I woke up. I was furious.')] },
    pyra_n5: { ask: [LL('我打了一辈子铁，就差一炉火，亮得能照见自己。', "A lifetime of beating iron, and I'm still one fire short: a fire bright enough to see myself in."), LL('找 4 块熔心石来，我烧给你看。', "Find me 4 Moltheart Stones, and I'll light it for you.")], wait: LL('火等料，不等人。熔心石，4 块。', "A fire waits for its fuel. It doesn't wait for people. Moltheart Stones, 4 of them."), done: [LL('看好了。……瞧见没有？最亮的那一下，烧的不是石头，是炉子自己。', "Watch closely. …Did you see? At the very brightest, it isn't the stone that's burning. It's the furnace."), LL('这一招就是这么来的。会疼。教之前，先问问它愿不愿意。', "That's where this move comes from. It hurts. Before you teach it, ask your partner whether it's willing.")] },
    volta_n1: { ask: [LL('我在这儿干了六年，摸什么都“啪”一下。门把手，饭勺，我妈。', "Six years I've worked here, and everything I touch goes snap. Doorknobs. Soup spoons. My mother."), LL('你有没有岩系的伙伴？带来让我摸一下。就一下。', 'Do you have a Rock partner? Bring one and let me touch it. Just once.')], wait: LL('岩系的，随便哪只都行。我手套都摘了。', "A Rock type, any one at all. I've already taken my gloves off."), done: [LL('……没有响。', '…No snap.'), LL('原来石头是这个温度。谢谢。这张谱是我踩了六年地毯踩出来的，归你了。', "So that's how warm a stone is. Thank you. I scuffed this score out of six years of carpet. It's yours.")] },
    terron_n4: { ask: [LL('那面石壁我读了四年，只读出一个字：根。', "Four years I've been reading that wall, and all I've got is one word: root."), LL('壁上从前长过苔。要是有苔系的星灵肯在它跟前待一会儿，也许剩下的字会自己醒。', 'There used to be moss on it. If a Moss Lumen would spend a little time in front of it, the other words might wake up by themselves.')], wait: LL('苔系的伙伴，带在队伍里就行。石壁不急，它等过更久的。', "A Moss partner. Having it on your team is enough. The wall's in no hurry. It has waited longer than this."), done: [LL('长出来了！你看，绿的地方是笔画。写的是……“地底有一个音，比我们先来”。', 'It\'s growing! Look, the green parts are the strokes. It says… "There is a note beneath the ground that came before us."'), LL('下面还附着谱。四年，原来它一直在等一点绿。', "And there's a score below it. Four years, and all it was waiting for was a bit of green.")] },
    aeris_n4: { ask: [LL('风每刮一阵，都会停一下。停多久，我算不出来。', "Between gusts, the wind always pauses. For how long, I can't work out."), LL('你在这条长廊里赢 4 场，我在旁边记。战斗的时候，风会听得比较认真。', "Win 4 battles along this walk, and I'll take notes. The wind listens more carefully when there's a battle on.")], wait: LL('还不够画一条曲线。再打几场，不用管我。', "Not enough points for a curve yet. Fight a few more, and don't mind me."), done: [LL('算出来了！它不是停，是在等。等你把力气用完，它才开始。', "I've got it! It isn't pausing, it's waiting. It waits until you've used up your strength, and then it starts."), LL('我把这个道理写成了谱。你看，不抢先也能赢，气流早就知道。', "I've written that down as a score. You see, you can win without going first. The air has always known.")] },
    nebula_n2: { ask: [LL('我在数天上有几种颜色！可是一抬头，它们就混在一起了。', "I'm counting how many colors there are in the sky! But whenever I look up, they all run together."), LL('你的伙伴颜色好分。能让 5 种不同属性的一起站给我看看吗？', "Your partners' colors are easy to tell apart. Could you have 5 different elements stand together for me?")], wait: LL('还不到 5 种。没关系，我把数到的先记在手指上。', "That's not 5 yet. It's all right, I'm keeping count on my fingers."), done: [LL('一、二、三、四、五！啊，它们站在一起的时候，水面就不晃了。', 'One, two, three, four, five! Oh, when they stand together, the water stops wobbling.'), LL('我把那个不晃的样子画下来了，送给你。你会看谱吧？那就不算画得丑。', "I drew how it looked when it wasn't wobbling. It's for you. You can read scores, right? Then it doesn't count as a bad drawing.")] },
    glacia_n5: { ask: [LL('它睡着，我就不能生火。一生火，冰会滴水，它会皱眉。', "While it sleeps, I can't light a fire. If I do, the ice drips, and it frowns."), LL('你有焰系的伙伴么？不用点火，让它站近些，我烤一烤手。', 'Do you have a Flame partner? No need for a fire. Just let it stand a little closer, so I can warm my hands.')], wait: LL('不急。冷，是可以习惯的。', "There's no hurry. Cold is something you can get used to."), done: [LL('……嗯。二十年没有这么暖过了。', "…Mm. I haven't been this warm in twenty years."), LL('它在梦里翻了个身，冰壁上裂出一道斜线。你看，像不像一面帆？我替你拓下来了。', "It turned over in its dream, and a slanting line cracked open across the ice wall. Look, isn't it like a sail? I took a rubbing for you.")] },
    agon_n5: { ask: [LL('现在的人上了擂只想着打。我教不了他们。', "People step into the ring these days with nothing but fighting on their minds. I can't teach them."), LL('去这擂台边赢 5 场，每赢一场，听一听最后那一下的回声。听懂了再来。', "Go and win 5 battles beside this arena. After each one, listen to the echo of the last blow. Come back when you've understood it.")], wait: LL('还没有。你脸上写着“赢了”，没有写“听见了”。', 'Not yet. Your face says "I won". It doesn\'t say "I heard".'), done: [LL('说说看，最后那一下是从哪儿响的？……对，从对面。力气过去了，山没有动。', "Tell me, where did the last blow sound from? …Yes. From the other side. The force passed through, and the mountain didn't move."), LL('这页谱我藏了三十年。拿去吧，它不该跟着我坐冷板凳。', "I've kept this page hidden for thirty years. Take it. It shouldn't have to sit on the bench with me.")] },
    mire_n4: { ask: [LL('菌丝认人很慢。你得在这片林子里走重一点，赢 3 场，让它们记住你。', 'The mycelium is slow with faces. Tread a little heavier in this grove and win 3 battles, so that it remembers you.'), LL('记住以后，它们会告诉你一个秘密。它们憋不住话的。', 'Once it does, it will tell you a secret. It never could keep one in.')], wait: LL('它们还在讨论你是“那个谁”还是“另一个谁”。', 'It\'s still debating whether you\'re "that one" or "the other one".'), done: [LL('通了！它们说……“请他进来坐坐，然后把门关上”。', 'I\'m through! It says… "Ask the visitor in to sit down, and then shut the door."'), LL('别怕，这是它们最高的礼节。谱在这儿，照着念就行。', "Don't be frightened, that's its very highest courtesy. Here's the score. Just read it out as written.")] },
    ferra_n4: { ask: [LL('那台机器每到整点就闪一次灯。它在发报，可是六十年没人回。', "That machine flashes its lamp once every hour, on the hour. It's sending a message, and for sixty years no one has replied."), LL('给我 4 块记忆合金锭，我给它换一根天线，听听它到底想说什么。', "Give me 4 bars of Memory Alloy, and I'll fit it with a new antenna and hear what it's been trying to say.")], wait: LL('4 块记忆合金锭。它今天又闪了一次，比昨天慢了一点。', '4 bars of Memory Alloy. It flashed again today, a little slower than yesterday.'), done: [LL('接通了。它说：“这里一切正常，请放心。” 就这一句，发了六十年。', 'It\'s connected. It said, "All is well here. Please don\'t worry." That one line, for sixty years.'), LL('我回它了。它把整段载波送给我们，说这样以后就不会丢了。', 'I replied. It has sent us the whole carrier wave, and says that this way it can never be lost.')] },
  };
  const favOf = (npc) => sheets().find((s) => s.src === 'fav' && s.npc === npc);
  function taskState(s) { // [have, need]
    const t = s.task, f = S().fav[s.npc], q = npcPlace(s.npc);
    if (t.t === 'ore') return [Math.min(t.n, G.itemCount(t.id)), t.n];
    if (t.t === 'el') return [G.S.team.some((m) => G.SPECIES[m.sp].el.includes(t.el)) ? 1 : 0, 1];
    if (t.t === 'colors') return [Math.min(t.n, new Set(G.S.team.flatMap((m) => G.SPECIES[m.sp].el)).size), t.n];
    return [Math.min(t.n, Math.max(0, (S().w[q.a.id] || 0) - (f ? f.n0 : 0))), t.n];
  }
  const taskText = (s) => { const t = s.task, q = npcPlace(s.npc); return t.t === 'ore' ? LL(`带 ${t.n} 块${G.ITEMS[t.id].name}`, `Bring ${G.ITEMS[t.id].name} ×${t.n}`) : t.t === 'el' ? LL(`让一只${G.ELS[t.el].name}系的伙伴跟着队伍`, `Keep a ${G.ELS[t.el].name} partner on your team`) : t.t === 'colors' ? LL(`让队伍里同时有 ${t.n} 种属性`, `Have ${t.n} different elements on your team at once`) : LL(`在${q.a.name}赢 ${t.n} 场野外对战`, `Win ${t.n} wild battles in ${q.a.name}`); };
  function favour(npc) {
    const s = favOf(npc), q = s && npcPlace(npc); if (!s || has(s.id) || !S().met) return;
    const F = FAV[npc], f = S().fav[npc], [a, b] = taskState(s), finish = () => {
      if (s.task.t === 'ore') G.addItem(s.task.id, -s.task.n);
      say(F.done, q.n.name, () => grant(s.id));
    };
    if (!f) say(F.ask, q.n.name, () => { S().fav[npc] = { n0: S().w[q.a.id] || 0 }; commit(); toast(LL(`技谱委托：${taskText(s)}，再回来找${q.n.name}。`, `Score request: ${taskText(s)}, then go back to ${q.n.name}.`), 3600); });
    else if (a >= b) finish();
    else say([F.wait], q.n.name);
  }
  G.on('talk', (d) => { const id = typeof d.npc === 'string' ? d.npc : d.npc && d.npc.id; if (id && FAV[id]) { const at = here(); later(() => favour(id), () => here() === at || !here()); } });

  // =====================================================================
  // hidden sheets in the areas
  // =====================================================================
  let spots = {};                     // `${sheetId}` / `${sheetId}#i` → {x, y}; worked out again on every visit
  const still = { t: 0, x: 0, y: 0, at: 0 }; // how long the player has been standing in one place
  const step = {};                    // sheetId → knocks on a mound / notes followed (this session only)
  const rise = {};                    // sheetId → time the sheet came out
  let resolving = false;

  // The written position is where the sheet should be; the real one is the closest clear ground to it, away from exits,
  // residents, ores, scenery and whatever other modules have standing there now.
  function resolve(s, want, key, area) {
    if (spots[key]) return spots[key];
    const T = G.terrain && G.terrain.get(area.id, Object.assign({ x0: 40, y0: 340, x1: 920, y1: 566 }, area.walk)); if (!T) return (spots[key] = { x: want[0], y: want[1] });
    const block = [], add = (x, y, w, h, up) => block.push([x, y, w, h, up || 0]); // half width, half depth, how far up it covers
    (area.exits || []).forEach((e) => add(e.x, e.y, 62, 40, 90)); (area.npcs || []).forEach((n) => add(n.x, n.y, 52, 26, 72)); (area.ores || []).forEach((o) => add(o.x, o.y, 40, 24, 30));
    if (area.boss) add(area.boss.x, area.boss.y, 104, 46, 150);
    T.ents.forEach((e) => { const h = G.terrain.HGT[e.k] || [20, 40]; add(e.x, e.y, h[0] * e.s + 14, 16, h[1] * e.s); }); if (T.chest) add(T.chest.x, T.chest.y, 44, 22, 40);
    (T.rares || []).forEach((r) => add(r.x, r.y, 40, 22, 30));
    const R = G.rivals; if (R) for (const list of [R.CH, R.ENC, R.CREW]) (list || []).forEach((q) => { if (q.area === area.id) add(q.x, q.y, 46, 26, 74); });
    resolving = true;
    try { for (const f of G.worldExt) for (const e of (f(planetOfArea(area.id), area.id, area) || [])) if (e && e.x > 0 && e.x < 960 && e.y > 300 && e.y < 600) add(e.x, e.y, (e.hw || 26) + 24, 28, Math.max(0, Math.min(150, e.h || 72))); } catch (e) { /* another module's list failed: the scene reports it */ } finally { resolving = false; }
    for (const k in spots) if (k !== key) add(spots[k].x, spots[k].y, 60, 30, 0);
    const N = T.nav, L = (T.L.ledge || []).find((l) => l.gate), shelf = s.way === 'shelf' && L, door = N.nearest(area.exits[0].x, area.exits[0].y);
    let best = null, bd = 1e9;
    for (let y = 340; y <= 562; y += 6) for (let x = 60; x <= 900; x += 6) {
      const d = Math.hypot(x - want[0], (y - want[1]) * 1.4); if (d >= bd || !N.free(x, y)) continue;
      if (shelf ? !(x > L.x0 + 22 && x < L.x1 - 22 && y < L.y - 8) : !N.same({ x, y }, door)) continue;
      if (!N.free(x - 18, y) || !N.free(x + 18, y) || !(N.free(x - 42, y + 2) || N.free(x + 42, y + 2))) continue;
      if (block.some((b) => Math.abs(x - b[0]) < b[2] && ((Math.abs(y - b[1]) < b[3]) || (b[1] > y && b[1] - b[4] < y - 6)))) continue;
      bd = d; best = { x, y };
    }
    return (spots[key] = best || (N.free(want[0], want[1]) ? { x: want[0], y: want[1] } : N.nearest(want[0], want[1], door)));
  }

  const me = () => ({ x: G.sceneParams.x, y: G.sceneParams.y });
  const near = (p, r) => { const m = me(); return Math.hypot(m.x - p.x, (m.y - p.y) * 1.3) < r; };
  function tickStill() { const m = me(), dt = G.clamp(G.t - still.at, 0, 0.1); still.at = G.t; if (Math.hypot(m.x - still.x, m.y - still.y) > 1 || blocking()) still.t = 0; else still.t += dt; still.x = m.x; still.y = m.y; }
  const found = (s) => grant(s.id, () => { if (s.id === 'page' && S().met) toast(LL('这一页的边角有一道旧折痕。拿给裴听弦看看吧。', "There's an old crease in the corner of this page. Take it to Pell and see."), 4200); });
  const bump = (s, p, col, txt) => { if (G.fx.burst) G.fx.burst(p.x, p.y - 12, col, 12); if (txt) G.fx.text(p.x, p.y - 46, txt, '#ffe9a8'); };

  function click(s, p) {
    const M = G.MOVES[s.move], col = G.ELS[M.el].color;
    const area = G.PLANETS[G.sceneParams.planet].areas.find((a) => a.id === s.area), nav = G.terrain.get(s.area, area.walk).nav, m = me(), at = nav.free(m.x, m.y) ? m : nav.nearest(m.x, m.y, area.exits[0]);
    if (s.way === 'shelf' && !nav.same(at, p)) { toast(LL('谱在高台上，晶门关着。附近有三件会响的东西，从低敲到高试试。', 'The score is up on the high ledge, and the crystal gate is shut. Three things nearby make a sound. Try tapping them from low to high.'), 3200); return; }
    if (!near(p, 110)) { toast(LL('够不到，得再走近一点。', 'Out of reach. Go a little closer.')); return; }
    if (s.way === 'hum' && !rise[s.id]) { toast(LL('声音就在脚下，可是一走动就听不清了。站着别动。', "The sound is right underfoot, but it's lost as soon as you move. Stand still."), 3000); return; }
    if (s.way === 'mound') {
      const n = (step[s.id] = (step[s.id] || 0) + 1); sfx('hit'); bump(s, p, col, ['', LL('有点硬……', 'A bit hard…'), LL('露出来了一角！', "There's a corner of it!"), ''][n]);
      if (n < 3) return; found(s); return;
    }
    if (s.way === 'trail') {
      const n = step[s.id] || 0; if (n < s.trail.length) { step[s.id] = n + 1; sfx('buff'); bump(s, p, col, [LL('它跳开了！', 'It hopped away!'), LL('又跑了！', 'Off it goes again!')][n]); return; }
    }
    if (s.way === 'seal') {
      const e = G.ELS[s.need], pal = G.S.team.find((m) => m.hp > 0 && G.SPECIES[m.sp].el.includes(s.need));
      if (!pal) { say([{ tide: LL('晶片烫得发红，隔着手套都拿不住。要是有潮系的伙伴替它浇一浇……', "The crystal is red-hot. You can't hold it even with gloves on. If a Tide partner were to pour some water over it…"), bolt: s.area === 'ferra_2' ? LL('铁盒没有钥匙孔，只有两个触点。要是有雷系的伙伴给它通一下电……', 'The iron box has no keyhole, only two contacts. If a Bolt partner gave it a little current…') : LL('一团静电死死裹着它，手一伸过去头发就竖起来。要是有雷系的伙伴把电引走……', 'A ball of static has it wrapped tight, and your hair stands on end when you reach for it. If a Bolt partner drew off the charge…'), flame: LL('谱冻在一整块冰里，凿会碎。要是有焰系的伙伴慢慢焐开……', 'The score is frozen in a solid block of ice. Chiseling would break it. If a Flame partner slowly thawed it out…') }[s.need] || LL(`它被什么封着。也许${e.name}系的伙伴有办法。`, `Something has it sealed. Maybe a ${e.name} partner would know what to do.`)]); return; }
      sfx('buff'); bump(s, p, e.color, G.monName(pal) + LL('！', '!'));
      say([LL(`${G.monName(pal)}走上前去，${{ tide: '含了一口水，轻轻吐在晶片上。白气散开，红色一点一点退了下去。', bolt: '伸出一只脚，搭在上面。噼啪一声，外面那层东西松开了。', flame: '把肚皮贴了上去。过了好一会儿，冰里传出很轻的一声“咔”。' }[s.need] || '帮了个忙。'}`, `${G.monName(pal)} steps forward ${{ tide: 'with a mouthful of water and breathes it out gently over the crystal. White steam drifts off, and the red fades little by little.', bolt: 'and rests one foot on top. A crackle, and whatever was around it lets go.', flame: "and presses its belly to the ice. After a good while, there's a very soft click from inside." }[s.need] || 'and lends a hand.'}`)], null, () => found(s)); return;
    }
    found(s);
  }

  G.worldExt = G.worldExt || [];
  G.worldExt.push((pid, aid, area) => {
    if (resolving || !G.S.started) return [];
    const out = []; tickStill();
    for (const s of sheets()) {
      if (s.src === 'fav' && !has(s.id) && S().met) { // a resident with a request: a small note above the head, clicks go to the resident
        const n = (area.npcs || []).find((v) => v.id === s.npc);
        if (n) { const f = S().fav[s.npc], t = f && taskState(s); out.push({ id: 'sc_fav_' + n.id, x: n.x - 18, y: n.y, hw: 0.01, h: 92, mark: f && t[0] < t[1] ? '…' : '♪', markColor: f && t[0] >= t[1] ? '#6fe3a1' : '#c9b6ff' }); }
        continue;
      }
      if (s.src !== 'hide' || s.area !== aid || has(s.id)) continue;
      if (s.way === 'after' && !flag('boss_' + pid)) continue;
      const M = G.MOVES[s.move], i = s.way === 'trail' ? Math.min(step[s.id] || 0, s.trail.length) : 0, last = s.way !== 'trail' || i >= s.trail.length;
      const p = resolve(s, last ? s.at : s.trail[i], last ? s.id : s.id + '#' + i, area), close = near(p, 130);
      if (s.way === 'hum' && !rise[s.id] && near(p, 84) && still.t > 1.8) { rise[s.id] = G.t; sfx('heal'); bump(s, p, G.ELS[M.el].color, LL('听见了！', 'There it is!')); }
      const up = s.way !== 'hum' || rise[s.id];
      out.push({ id: 'sc_' + s.id, x: p.x, y: p.y, hw: 22, h: 40, mark: close && up ? '♪' : null, markColor: G.ELS[M.el].color, draw: (c, t, hov) => drawHidden(c, s, p, i, last, t, hov || close), onClick: () => click(s, p) });
    }
    return out;
  });
  const leftIn = (aid) => sheets().filter((s) => s.src === 'hide' && s.area === aid && !has(s.id) && (s.way !== 'after' || flag('boss_' + planetOfArea(aid))));
  G.on('enterArea', (d) => {
    if (!S().met || !leftIn(d.area).length) return;
    setTimeout(() => { if (here() === d.area && leftIn(d.area).length) { sfx('ore'); toast(G.pick([LL('音叉轻轻颤了一下。这里还有一张没找到的谱。', "The tuning fork gives a slight shiver. There's still a score here you haven't found."), LL('音叉在口袋里嗡了一声：附近有谱。', 'The tuning fork hums in your pocket: a score is close by.'), LL('音叉的尖端亮了。这片地方记着一招。', 'The tips of the tuning fork light up. This place remembers a move.')]), 3200); } }, 1800);
  });

  // =====================================================================
  // drawing
  // =====================================================================
  const INK = '#2a2440';
  const P = (c, pts) => { c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); };
  const E = (c, x, y, a, b) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); };
  const glow = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };
  // the sheet: a thin leaning pane with staff lines and dots cut into it, lit from inside by its element; k = how far it is out of the ground
  function drawSheet(c, x, y, elId, t, k, size) {
    const col = (G.ELS[elId] || G.ELS.plain).color, h = 42 * k; size = size || 1;
    c.save(); c.translate(x, y); c.scale(size, size); c.lineJoin = 'round';
    E(c, 0, 0, 15, 4); c.fillStyle = 'rgba(8,8,30,0.38)'; c.fill(); glow(c, 0, -h * 0.5, 34 + 3 * Math.sin(t * 2.4), col, 0.5);
    c.beginPath(); c.rect(-40, -80, 80, 81); c.clip(); c.translate(0, 42 * (1 - Math.min(1, k)));
    const q = [[-11, 0], [-6, -40], [13, -43], [9, -3]]; P(c, [[9, -3], [13, -43], [16, -41], [12, -1]]); c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke();
    P(c, q); const g = c.createLinearGradient(-10, -42, 10, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, col); g.addColorStop(1, '#4a3f78'); c.globalAlpha *= 0.94; c.fillStyle = g; c.fill(); c.stroke();
    c.globalAlpha *= 0.85; c.strokeStyle = '#fffdf0'; c.lineWidth = 0.9; for (let i = 0; i < 4; i++) { const v = -33 + i * 7.5; c.beginPath(); c.moveTo(-6.6 - i * 0.9, v); c.lineTo(11 - i * 0.7, v - 2.6); c.stroke(); }
    c.fillStyle = '#fffdf0'; [[-3, -30], [2, -23], [6, -33], [-1, -13], [5, -16]].forEach((d) => { E(c, d[0], d[1], 1.7, 1.4); c.fill(); });
    c.restore();
  }
  function noteGlyph(c, x, y, col, s) { c.save(); c.translate(x, y); c.scale(s, s); c.lineWidth = 4; c.strokeStyle = INK; c.lineCap = 'round'; const line = () => { c.beginPath(); c.moveTo(4, 0); c.lineTo(4, -20); c.quadraticCurveTo(12, -16, 11, -8); c.stroke(); }; line(); c.beginPath(); c.ellipse(-1, 0, 6.4, 4.6, -0.4, 0, TAU); c.stroke(); c.fillStyle = col; c.fill(); c.strokeStyle = col; c.lineWidth = 2; line(); c.restore(); }
  const SOIL_WALK = { x0: 40, y0: 320, x1: 920, y1: 570 };
  function drawHidden(c, s, p, i, last, t, close) {
    const e = G.MOVES[s.move].el, col = G.ELS[e].color, tw = Math.max(0, Math.sin(t * 1.5 + p.x)) ** 6; // one slow wink every four seconds
    if (!last) { const y = p.y - 26 - Math.abs(Math.sin(t * 2.6)) * 9; E(c, p.x, p.y, 9, 2.8); c.fillStyle = 'rgba(8,8,30,0.35)'; c.fill(); glow(c, p.x, y - 6, 30, col, 0.6); noteGlyph(c, p.x, y, '#fff6d8', 1.05); return; }
    if (s.way === 'hum' && !rise[s.id]) { // only rings on the ground, clearer while the player stands still
      const a = 0.6 + (close ? 0.2 : 0) + Math.min(0.2, still.t * 0.12) * (near(p, 84) ? 1 : 0); glow(c, p.x, p.y - 2, 30, col, 0.35);
      c.save(); for (let k = 0; k < 3; k++) { const q = (t * 0.45 + k / 3) % 1; c.globalAlpha = a * (1 - q * q); E(c, p.x, p.y - 2, 6 + q * 34, 2 + q * 10); c.lineWidth = 4.5; c.strokeStyle = 'rgba(20,16,44,0.55)'; c.stroke(); c.lineWidth = 2.2; c.strokeStyle = k % 2 ? '#fff6d8' : col; c.stroke(); } c.restore(); return;
    }
    if (s.way === 'mound') {
      const n = step[s.id] || 0; if (n) drawSheet(c, p.x + 2, p.y - 6, e, t, 0.22 * n, 0.9);
      c.save(); c.translate(p.x, p.y); E(c, 0, 1, 26, 6); c.fillStyle = 'rgba(8,8,30,0.35)'; c.fill(); const G0 = (G.terrain.get(s.area, SOIL_WALK) || {}).P || {}, soil = G0.soil || '#8a7250', rock = G0.rock || ['#6a5a4a', '#9a8468', '#cbb894'];
      c.beginPath(); c.moveTo(-24, 2); c.quadraticCurveTo(-16, -14 + n * 3, 0, -15 + n * 4); c.quadraticCurveTo(17, -13 + n * 3, 24, 2); c.quadraticCurveTo(0, 7, -24, 2); c.fillStyle = soil; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
      [[-13, -3, 5], [-3, -8, 4], [9, -5, 5.4], [2, 0, 4], [17, 0, 3.4]].forEach((d, k) => { E(c, d[0], d[1] + n, d[2], d[2] * 0.66); c.fillStyle = rock[k % 3]; c.fill(); c.lineWidth = 1; c.stroke(); }); c.restore();
      G.terrain.star(c, p.x + 6, p.y - 13, 7 * tw + 2, '#ffffff', 0.35 + 0.6 * tw); return;
    }
    if (s.way === 'seal') {
      drawSheet(c, p.x, p.y, e, t, 1, 0.92); c.save(); c.translate(p.x, p.y);
      if (s.need === 'bolt' && s.area !== 'ferra_2') { c.strokeStyle = '#fff6b0'; c.lineWidth = 1.8; for (let k = 0; k < 4; k++) { const f = Math.floor(t * 8 + k * 3), a = f * 2.4; c.globalAlpha = 0.5 + 0.4 * (f % 2); c.beginPath(); c.moveTo(Math.cos(a) * 20, -20 + Math.sin(a) * 20); c.lineTo(Math.cos(a + 0.5) * 24, -20 + Math.sin(a + 0.5) * 17); c.lineTo(Math.cos(a + 0.9) * 18, -20 + Math.sin(a + 0.9) * 24); c.stroke(); } c.globalAlpha = 0.2; c.fillStyle = s.shell; E(c, 0, -20, 24, 25); c.fill(); }
      else if (s.need === 'tide') { glow(c, 0, -20, 40, '#ff5a1e', 0.6 + 0.15 * Math.sin(t * 5)); for (let k = 0; k < 3; k++) { const q = (t * 0.4 + k / 3) % 1; c.globalAlpha = 0.4 * (1 - q); c.strokeStyle = '#ffe0c0'; c.lineWidth = 2; c.beginPath(); c.moveTo(-10 + k * 10, -42 - q * 18); c.quadraticCurveTo(-4 + k * 10, -48 - q * 18, -10 + k * 10, -54 - q * 18); c.stroke(); } }
      else { P(c, [[-21, 1], [-25, -22], [-12, -47], [12, -50], [25, -24], [20, 1], [0, 5]]); c.globalAlpha = 0.5; c.fillStyle = s.shell; c.fill(); c.globalAlpha = 0.95; c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke(); c.strokeStyle = '#ffffff'; c.globalAlpha = 0.8; c.beginPath(); c.moveTo(-18, -20); c.lineTo(-9, -39); c.moveTo(13, -40); c.lineTo(19, -24); c.stroke(); if (s.area === 'ferra_2') { c.fillStyle = INK; for (const d of [-9, 9]) { E(c, d, -6, 3, 3); c.fill(); } } }
      c.restore(); return;
    }
    // glint / shelf / after / a sheet that has come out: out of the ground when near, only an edge and a wink from afar
    const age = rise[s.id] ? G.clamp((t - rise[s.id]) / 0.5, 0, 1) : 1, k = s.way === 'glint' && !close ? 0.34 : 0.95 * age;
    drawSheet(c, p.x, p.y, e, t, Math.max(0.15, k), 0.95); G.terrain.star(c, p.x + 5, p.y - 40 * k - 4, 9 * tw + 1, '#ffffff', 0.9 * tw);
  }

  // =====================================================================
  // the keeper on the ship
  // =====================================================================
  const AT = { x: 270, y: 536 }; // 研究室, between the left door and the storage terminal
  function drawKeeper(c, t) { // a tall man in a long ink-blue coat, one palm on the rack of sheets: he hears through his hand
    const x = AT.x, y = AT.y, sway = Math.sin(t * 1.1) * 0.8; c.save(); c.lineJoin = c.lineCap = 'round'; c.lineWidth = 1.6; c.strokeStyle = INK;
    // rack
    c.save(); c.translate(x - 46, y - 4); E(c, 0, 2, 30, 6); c.fillStyle = 'rgba(8,8,30,0.4)'; c.fill();
    for (const d of [-22, 22]) { c.beginPath(); c.moveTo(d, 2); c.lineTo(d * 0.86, -62); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3.4; c.strokeStyle = '#a9805a'; c.stroke(); }
    c.strokeStyle = INK; c.lineWidth = 1.6; for (const v of [-20, -48]) { c.beginPath(); c.rect(-23, v, 46, 5); c.fillStyle = '#c29a6c'; c.fill(); c.stroke(); }
    const own = sheets().filter((s) => has(s.id)).slice(-6), n = 6; for (let i = 0; i < n; i++) { const s = own[i], X = -16 + (i % 3) * 14, Y = i < 3 ? -48 : -20; if (s) drawSheet(c, X, Y, G.MOVES[s.move].el, t + i, 1, 0.48); else { c.strokeStyle = 'rgba(200,215,255,0.5)'; c.lineWidth = 1; c.setLineDash([2, 3]); P(c, [[X - 5, Y], [X - 3, Y - 18], [X + 6, Y - 19], [X + 4, Y - 1]]); c.stroke(); c.setLineDash([]); } }
    c.restore();
    c.translate(x, y); E(c, 0, 1, 17, 5); c.fillStyle = 'rgba(8,8,30,0.4)'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6;
    c.fillStyle = '#2b2a3c'; for (const d of [-8, 2]) { c.beginPath(); c.rect(d, -12, 7, 12); c.fill(); c.stroke(); }
    c.beginPath(); c.moveTo(-9, -52); c.quadraticCurveTo(-15, -26, -15 + sway, -7); c.quadraticCurveTo(0, -3, 15 + sway, -7); c.quadraticCurveTo(13, -28, 9, -52); c.closePath(); const g = c.createLinearGradient(-14, 0, 14, 0); g.addColorStop(0, '#4b5f96'); g.addColorStop(1, '#27335f'); c.fillStyle = g; c.fill(); c.stroke();
    c.strokeStyle = '#e4c878'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(1, -50); c.quadraticCurveTo(3, -28, 2 + sway, -6); c.stroke(); for (let i = 0; i < 4; i++) { E(c, -4, -42 + i * 8, 1.1, 1.1); c.fillStyle = '#e4c878'; c.fill(); }
    // arm to the rack, the other hand holds a tuning fork
    const limb = (a, b, d, e, f, h) => { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(d, e, f, h); c.strokeStyle = INK; c.lineWidth = 8.4; c.stroke(); c.strokeStyle = '#3f5088'; c.lineWidth = 5.6; c.stroke(); };
    limb(-8, -47, -18, -42, -25, -46); E(c, -27, -47, 3.4, 3.2); c.fillStyle = '#f0cda8'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.3; c.stroke();
    limb(9, -46, 17, -36, 12, -28); E(c, 11, -27, 3.4, 3.2); c.fillStyle = '#f0cda8'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.3; c.stroke();
    c.strokeStyle = '#cfe0f2'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(12, -28); c.lineTo(14, -37); c.moveTo(10.6, -47); c.lineTo(11, -39); c.quadraticCurveTo(14, -35, 17.4, -39); c.lineTo(17.6, -47); c.stroke();
    // head: grey hair tied low, eyes closed, a scar-white streak
    c.strokeStyle = INK; c.lineWidth = 1.5; c.fillStyle = '#6d7488'; c.beginPath(); c.moveTo(7, -70); c.quadraticCurveTo(15, -62, 11, -50); c.quadraticCurveTo(8, -54, 6, -60); c.closePath(); c.fill(); c.stroke();
    E(c, 0, -64, 10.4, 11.4); c.fillStyle = '#f3d3b0'; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-10.8, -62); c.quadraticCurveTo(-13, -78, 1, -78); c.quadraticCurveTo(13, -77, 10.8, -61); c.quadraticCurveTo(8, -69, 2, -71); c.quadraticCurveTo(-6, -71, -10.8, -62); c.closePath(); c.fillStyle = '#7d8498'; c.fill(); c.stroke();
    c.strokeStyle = '#f4f6ff'; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, -76); c.quadraticCurveTo(-9, -71, -9, -66); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 1.4; for (const d of [-4.6, 3.4]) { c.beginPath(); c.arc(d, -64, 2.2, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); } c.beginPath(); c.arc(-0.8, -59, 2, 0.2 * Math.PI, 0.8 * Math.PI); c.lineWidth = 1.1; c.stroke();
    c.restore();
  }

  const INTRO = [
    { s: KEEPER, t: LL('别站那么远，我听不见。……不是客气，是真的听不见。你走近，地板会告诉我。', "Don't stand so far off, I can't hear you. …I'm not being polite. I really can't hear. Come closer, and the floor will tell me.") },
    { s: KEEPER, t: LL('我以前是乐师。有一年在霆云星，一道雷落得太近，从那以后，我就用手听。', "I used to be a musician. One year, on Volta, a bolt of lightning came down too near. Since then I've listened with my hands.") },
    { s: KEEPER, t: LL('你摸摸这片晶石。一只星灵把一招用到最好的那一次，旁边的石头会记住。记下来的，叫技谱。', 'Feel this crystal. When a Lumen uses a move the best it ever will, the stone nearby remembers. What it writes down is called a move score.') },
    { s: KEEPER, t: LL('谱不会用完。属性对得上，或者身子长得像，换一只星灵也能照着学。只是别教太多，一只两招就够，多了它会忘记自己是谁。', "A score never runs out. If the element matches, or the body is built alike, another Lumen can learn from it too. Only don't teach too many. Two moves are enough for one Lumen. Any more, and it forgets who it is.") },
    { s: KEEPER, t: LL('拿着这把音叉。它颤的时候，那片地方就有谱。有的露着一角，有的要你站住了听。', "Take this tuning fork. When it shivers, there's a score in that place. Some show a corner. For others, you'll have to stand still and listen.") },
    { s: KEEPER, t: LL('先送你一样不要钱的：它们忘掉的招，我能帮着想起来。第一次不收。', "And one thing to start with that costs nothing: the moves they've forgotten, I can help them recall. The first time is free.") },
  ];
  const BEATS = [
    { n: 10, l: [LL('十张了。你把它们叠起来，对着灯看。', "That's ten. Stack them up and hold them to the lamp."), LL('看见没有？边是能对上的。这一张的缺口，正好是那一张的角。', 'Do you see? The edges meet. The notch in this one is exactly the corner of that one.'), LL('我抄了二十年，以为它们是许多张谱。原来是一张，碎了。', "Twenty years I've been copying them, and I took them for many scores. It was one, and it broke.")], r: { coins: 1500, items: { battery: 2 } } },
    { n: 20, l: [LL('我拿手摸过每一道裂口。太齐了，不是摔的，是切的。', "I've run my hands over every edge. They're too clean. It wasn't dropped. It was cut."), LL('切它的人很小心。每一刀都落在休止的地方，没有伤到一个音。', 'Whoever cut it was careful. Every cut falls on a rest. Not one note was harmed.'), LL('我想是守护者们。一整张谱要是落在谁手里，那个谁就太吵了。所以它们把它分给所有人。', 'I think it was the guardians. If one person held the whole score, that person would be far too loud. So they shared it out among everyone.')], r: { coins: 3000, items: { capsule3: 3 } } },
    { n: 30, l: [LL('我昨晚拼到半夜，手上忽然摸到了开头。', 'I was piecing it together until midnight, and all at once my hand came upon the beginning.'), LL('你猜第一个音是什么？是换气。整张谱，从吸一口气开始。', "Can you guess the first note? It's Catch Breath. The whole score begins with someone breathing in."), LL('写它的那一位，大概也会累。这么一想，我就不怕它了。', "So the one who wrote it must have gotten tired, too. When I think of that, I'm not afraid of it anymore.")], r: { coins: 5000, items: { potion3: 5, notes: 3 } } },
  ];
  const PAGE = [LL('让我摸摸。……这道折痕是我折的。', 'Let me feel it. …I made this crease.'), LL('它叫阿絮，一只穹云蛾王。我们一起走了九年。那道雷落下来的时候，它扇了一下翅膀，就一下，刚好把我翻了个身。', 'Her name was Fluff, a Cumulord. We traveled together for nine years. When that lightning came down, she beat her wings once. Only once, and just enough to turn me over.'), LL('我一直想知道，那一下它是怎么做的。石头替我记着呢。……是这样啊。这么轻。', "I've always wanted to know how she did it. And the stone had it written down for me. …So that's how. As light as this."), LL('你收着，教给会飞的。让它在别处再翻几页。', 'You keep it. Teach it to someone who flies, and let her turn a few more pages somewhere else.')];
  const FULL = [LL('……最后一张。等等，先别放下，让我把手贴上去。', "…The last one. Wait, don't put it down yet. Let me lay my hand on it."), LL('完整了。从换气开始，到落幕结束，中间没有一处是重复的。', "It's whole. It opens with a breath and closes with the curtain, and nothing in between is ever repeated."), LL('你听不见？没关系，我也听不见。可是地板在响，墙在响，这艘船在响。', "You can't hear it? That's all right, neither can I. But the floor is sounding, and the walls are, and so is this ship."), LL('有件事我说错了。我说一只星灵只该学两招。听过整首的人带着的星灵，三招也不会迷路。', 'I was wrong about one thing. I said a Lumen should learn only two moves. When its Pilot has heard the whole piece, a Lumen can carry three and still not lose its way.')];
  const beatDue = () => (!S().met ? null : has('page') && !S().beat.page ? { k: 'page', l: PAGE, r: { coins: 1000, items: { capsule3: 2 } } } : null)
    || BEATS.filter((b) => nGot() >= b.n && !S().beat[b.n]).map((b) => ({ k: b.n, l: b.l, r: b.r }))[0]
    || (nGot() >= sheets().length && !S().full ? { k: 'full', l: FULL, r: { coins: 10000, items: { capsule3: 10 } } } : null);
  function talkKeeper() {
    const s = S();
    if (!s.met) { say(INTRO, KEEPER, () => { s.met = 1; commit(); toast(LL('得到了音叉。有谱的地方，它会颤。', "You received the Tuning Fork. It shivers wherever there's a score."), 3600); open('book'); }); return; }
    const b = beatDue();
    if (b) { say(b.l, KEEPER, () => { s.beat[b.k] = 1; if (b.k === 'full') s.full = 1; G.S.coins += b.r.coins; for (const id in b.r.items) G.addItem(id, b.r.items[id]); sfx('win'); commit(); toast(LL(`获得 ${b.r.coins} 星币、${Object.entries(b.r.items).map(([id, n]) => G.ITEMS[id].name + ' ×' + n).join('、')}`, `Received ${b.r.coins} Star Coins, ${Object.entries(b.r.items).map(([id, n]) => G.ITEMS[id].name + ' ×' + n).join(', ')}`) + (b.k === 'full' ? LL('。每只星灵可以多带一招谱上学来的。', '. Each Lumen can now carry one more move learned from scores.') : ''), 4600); }); return; }
    say([G.pick([LL('手有点凉，说明你刚从外面回来。带新谱了吗？', "Your hands are a little cold, so you've just come in from outside. Any new scores?"), LL('老贝说我的架子占地方。你听听，他说话的声音是降调的。', 'Barnaby says my rack takes up too much room. Listen to that: his voice falls at the end when he says it.'), LL('学招这种事，要问星灵自己愿不愿意。你先问，再翻谱。', 'When it comes to learning a move, you have to ask the Lumen whether it wants to. Ask first, then open the score.'), LL('石头记性比人好。它不记得谁赢了，只记得那一下有多漂亮。', "Stone has a better memory than people. It doesn't remember who won, only how beautiful the move was."), LL('今天船的底噪是个稳稳的低音。小铆把引擎调得不错。', 'The ship has a good steady bass today. Rivet has the engine nicely in tune.')])], KEEPER, () => open('teach'));
  }
  G.shipExt = G.shipExt || [];
  G.shipExt.push((room) => (room === 'lab' && G.S.started && (nGot() || G.S.stats.wins > 0) ? [{ id: 'sc_keeper', x: AT.x, y: AT.y, hw: 30, h: 86, label: LL('听谱人 ', 'Score-Listener ') + KEEPER, mark: !S().met || beatDue() ? '!' : null, draw: (c, t) => drawKeeper(c, t), onClick: talkKeeper }] : []));

  // =====================================================================
  // screens: 传授 · 谱册 · 回想 · 抄本
  // =====================================================================
  const CSS = `
    .sc-wrap{display:flex;gap:10px;height:392px}.sc-col{display:flex;flex-direction:column;gap:6px;min-width:0;min-height:0}
    .sc-scroll{overflow-y:auto;scrollbar-width:thin;padding-right:4px}.sc-mons{width:148px;flex:none}.sc-mid{width:270px;flex:none}.sc-side{flex:1}.sc-side>*{flex:none}.sc-side>.row:last-child{position:sticky;bottom:0;z-index:2}
    .sc-mon,.sc-item{display:flex;align-items:center;gap:7px;padding:5px 7px;cursor:pointer;text-align:left;font:inherit;color:inherit;width:100%;box-sizing:border-box}
    .sc-mon b,.sc-name{font-weight:700}.sc-mon div{min-width:0}.sc-name{font-size:16px}.sc-sub{font-size:12px;opacity:.78;line-height:1.45}.sc-no{font-size:12px;color:#ffb3a6;line-height:1.4}.sc-ok{font-size:12px;color:#93f2bd;line-height:1.45}
    .sc-item.off{opacity:.62}.sc-item .sc-t{flex:1;min-width:0}.sc-h{font-size:12.5px;opacity:.85;margin-top:2px}
    .sc-four{display:grid;grid-template-columns:1fr 1fr;gap:6px}.sc-four .card{padding:6px 8px;cursor:pointer;text-align:left;font:inherit;color:inherit;line-height:1.4}.sc-four .card.sel{outline:2px solid #ff9d8a}
    .sc-cover{display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:12px}.sc-cover .chip{padding:1px 7px;font-size:12px}.sc-cover .new{outline:2px solid #ffe27a}.sc-cover .gone{opacity:.35;text-decoration:line-through}
    .sc-bar{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap}.sc-bar .tabs{margin:0}
    .sc-book{height:392px}.sc-group{margin:2px 0 5px;font-weight:700;color:#ffe9a8;font-size:14px}.sc-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:10px}
    .sc-cell{display:flex;gap:9px;padding:7px 9px;align-items:center;min-width:0}.sc-cell canvas{flex:none}.sc-cell.miss{opacity:.88;border-style:dashed}.sc-got .ui-modal-body{line-height:1.5}`;
  function style() { if (!document.getElementById('sc-style')) document.head.appendChild(el('style', { id: 'sc-style', text: CSS })); }
  const icon = (s, known, w) => { const cv = el('canvas', { width: w * 2, height: w * 2, style: `width:${w}px;height:${w}px` }), c = cv.getContext('2d'); c.scale((w * 2) / 60, (w * 2) / 60); if (known) drawSheet(c, 29, 52, G.MOVES[s.move].el, 1, 1, 1.05); else { c.translate(29, 52); c.setLineDash([4, 4]); c.strokeStyle = 'rgba(200,215,255,0.7)'; c.lineWidth = 1.8; P(c, [[-11, 0], [-6, -40], [14, -43], [10, -2]]); c.stroke(); c.fillStyle = 'rgba(200,215,255,0.8)'; c.font = '700 20px sans-serif'; c.textAlign = 'center'; c.fillText('?', 1, -14); } return cv; };
  const strongVs = (ids) => { const out = []; for (const e in G.ELS) if (ids.some((id) => G.MOVES[id].pow > 0 && G.MOVES[id].el && G.typeMult(G.MOVES[id].el, [e]) > 1)) out.push(e); return out; };
  // power with the same-element bonus and the average number of hits, so two moves can be compared at a glance
  const realPow = (mon, id) => { const M = G.MOVES[id], m = (M.fx || []).find((f) => f.k === 'multi'); return M.pow ? Math.round(M.pow * (m ? (m.min + m.max) / 2 : 1) * (G.SPECIES[mon.sp].el.includes(M.el) ? 1.5 : 1)) : 0; };

  const ui = { tab: 'teach', uid: null, sheet: null, move: null, forget: null, msg: '' };
  let win = null;
  function open(tab) {
    style(); if (tab) ui.tab = tab; ui.msg = ''; ui.forget = null;
    if (win) { render(); return; }
    const body = el('div');
    win = { body, m: G.ui.modal({ title: LL('技谱', 'Move Score'), wide: true, body, cls: 'sc-win', onClose: () => { win = null; } }) };
    render();
  }
  const TABS = [['teach', LL('传授', 'Teach')], ['book', LL('谱册', 'Score Book')], ['recall', LL('回想', 'Recall')], ['buy', LL('抄本', 'Copies')]];
  function render() {
    if (!win) return; const b = win.body, tops = [...b.querySelectorAll('.sc-scroll')].map((n) => n.scrollTop), was = b.dataset.tab; b.innerHTML = ''; b.dataset.tab = ui.tab;
    b.appendChild(el('div', { class: 'sc-bar' }, [
      el('div', { class: 'tabs' }, TABS.map(([k, n]) => el('button', { class: 'tab' + (ui.tab === k ? ' on' : ''), text: n, onclick: () => { ui.tab = k; ui.msg = ''; ui.forget = null; render(); } }))),
      el('div', { class: 'sc-sub', text: LL(`谱册 ${nGot()} / ${sheets().length}　星币 ${G.S.coins}`, `Score Book ${nGot()} / ${sheets().length} · Star Coins ${G.S.coins}`) })]));
    if (!G.S.team.some((m) => m.uid === ui.uid)) ui.uid = G.S.team.length ? G.S.team[0].uid : null;
    b.appendChild({ teach: teachTab, book: bookTab, recall: recallTab, buy: buyTab }[ui.tab]());
    if (was === ui.tab) [...b.querySelectorAll('.sc-scroll')].forEach((n, i) => { n.scrollTop = tops[i] || 0; });
  }
  const curMon = () => G.S.team.find((m) => m.uid === ui.uid);
  const monList = (sub) => el('div', { class: 'sc-col sc-mons sc-scroll' }, G.S.team.map((m) => el('button', { class: 'card sc-mon' + (m.uid === ui.uid ? ' sel' : ''), onclick: () => { ui.uid = m.uid; ui.forget = null; ui.move = null; ui.msg = ''; sfx('click'); render(); } }, [
    G.ui.monIcon(m.sp, 36, { lum: !!m.lum, mark: G.markOf ? G.markOf(m) : null }), el('div', null, [el('b', { text: G.monName(m) }), el('div', { class: 'sc-sub', text: sub(m) })])])));
  // the right-hand side shared by teaching and recalling: what the move does, which of the four gives way, what changes
  function sidePanel(mon, id, extra, action) {
    const M = G.MOVES[id], known = mon.moves.map((m) => m.id), full = known.length >= 4, side = el('div', { class: 'sc-col sc-side sc-scroll' });
    side.appendChild(el('div', { class: 'row' }, [G.ui.elChip(M.el), el('b', { class: 'sc-name', text: M.name }), el('span', { class: 'sc-sub', text: moveLine(M) })]));
    side.appendChild(el('div', { style: 'font-size:14px;line-height:1.5', text: M.desc })); extra.forEach((n) => n && side.appendChild(n));
    if (!action.no) {
      side.appendChild(el('div', { class: 'sc-h', text: full ? LL('选一招放下（以后可以在「回想」里找回来）', 'Choose a move to set down (you can get it back under "Recall")') : LL('还有空位，直接学就行。', "There's room. It can learn this right away.") }));
      side.appendChild(el('div', { class: 'sc-four' }, known.map((k) => { const K = G.MOVES[k], t = taughtNow(mon).includes(k); return el('button', { class: 'card' + (ui.forget === k ? ' sel' : ''), 'data-move': k, onclick: () => { ui.forget = ui.forget === k ? null : k; ui.msg = ''; sfx('click'); render(); } }, [el('div', { class: 'row', style: 'gap:5px;flex-wrap:nowrap' }, [G.ui.elChip(K.el), el('b', { text: K.name })]), el('div', { class: 'sc-sub', text: (K.pow ? LL('实际威力 ', 'Real power ') + realPow(mon, k) : LL('变化', 'Support')) + (t ? LL('　♪谱上学的', ' · ♪ from a score') : '') })]); })));
      const after = known.filter((k) => k !== ui.forget).concat(id), was = strongVs(known), now = strongVs(after), chips = [...new Set(was.concat(now))];
      side.appendChild(el('div', { class: 'sc-sub', text: M.pow ? LL(`学会后实际威力 ${realPow(mon, id)}`, `Real power once learned: ${realPow(mon, id)}`) + (ui.forget && G.MOVES[ui.forget].pow ? LL(`，换下的那招是 ${realPow(mon, ui.forget)}`, `, replacing ${realPow(mon, ui.forget)}`) : '') : '' }));
      side.appendChild(el('div', { class: 'sc-cover' }, [el('span', { text: LL('克制得住：', 'Strong against: ') }), chips.map((e) => { const n = G.ui.elChip(e); if (!was.includes(e)) n.classList.add('new'); if (!now.includes(e)) n.classList.add('gone'); return n; }), chips.length ? null : el('span', { text: LL('无', 'None') })]));
      const why = action.why(); side.appendChild(el('div', { class: 'row', style: 'margin-top:4px' }, [el('button', { class: 'btn primary', disabled: !!why || (full && !ui.forget), text: action.label, onclick: () => { const r = action.run(); if (r) { sfx('error'); ui.msg = r; } else { sfx('levelup'); ui.msg = ''; ui.forget = null; toast(LL(`${G.monName(mon)}学会了「${M.name}」！`, `${G.monName(mon)} learned ${M.name}!`), 2800); action.done(); } render(); } }), el('span', { class: 'sc-no', text: ui.msg || why || '' })]));
    } else side.appendChild(el('div', { class: 'sc-no sc-refuse', style: 'font-size:14px', text: action.no }));
    return side;
  }
  function teachTab() {
    const mon = curMon(), own = sheets().filter((s) => has(s.id)); if (!mon) return el('div', { text: LL('队伍里没有星灵。', 'There are no Lumens on your team.') });
    if (!own.length) return el('div', { class: 'muted', style: 'padding:40px;text-align:center;line-height:1.8', text: LL('还没有技谱。它们散落在各颗星球上，翻翻「谱册」，每一张都写着该往哪里找。', "No move scores yet. They're scattered across the planets. Open the Score Book: every page says where to look.") });
    own.sort((a, b) => !!refuse(mon, a) - !!refuse(mon, b)); if (!own.some((s) => s.id === ui.sheet)) ui.sheet = own[0].id;
    const s = sheet(ui.sheet), M = G.MOVES[s.move], no = refuse(mon, s);
    return el('div', { class: 'sc-wrap' }, [monList((m) => { const n = own.filter((q) => !refuse(m, q)).length; return LL(`Lv.${m.lv}　能学 ${n}`, `Lv.${m.lv} · can learn ${n}`); }),
      el('div', { class: 'sc-col sc-mid sc-scroll' }, own.map((q) => { const K = G.MOVES[q.move], r = refuse(mon, q); return el('button', { class: 'card sc-item' + (q.id === ui.sheet ? ' sel' : '') + (r ? ' off' : ''), 'data-sheet': q.id, onclick: () => { ui.sheet = q.id; ui.msg = ''; sfx('click'); render(); } }, [G.ui.elChip(K.el), el('div', { class: 'sc-t' }, [el('b', { text: K.name }), el('div', { class: r ? 'sc-no' : 'sc-ok', text: r || LL('能学', 'Can learn') })]), el('span', { class: 'sc-sub', text: K.pow ? CAT[K.cat] + ' ' + K.pow : LL('变化', 'Support') })]); })),
      sidePanel(mon, M.id, [el('div', { class: 'sc-sub', text: LL('能学：', 'Can learn: ') + ruleText(s) }), el('div', { class: 'sc-sub', text: LL(`${G.monName(mon)}：${[...new Set(profile(mon.sp).els)].map((e) => G.ELS[e].name).join('、')}系，${profile(mon.sp).body.map((k) => BODY_TEXT[k]).join('、')}，${profile(mon.sp).force && profile(mon.sp).mind ? '力气和灵性都行' : profile(mon.sp).force ? '靠力气' : '靠灵性'}。谱招 ${taughtNow(mon).length} / ${capOf(mon)}`, `${G.monName(mon)}: ${[...new Set(profile(mon.sp).els)].map((e) => G.ELS[e].name).join(', ')} · ${profile(mon.sp).body.map((k) => BODY_TEXT[k]).join(', ')} · ${profile(mon.sp).force && profile(mon.sp).mind ? 'strength and spirit alike' : profile(mon.sp).force ? 'strength' : 'spirit'}. Score moves ${taughtNow(mon).length} / ${capOf(mon)}`) })],
        { no, label: LL('传授', 'Teach'), why: () => (overCap(mon, ui.forget) ? LL(`谱上学来的已有 ${taughtNow(mon).length} 招，得换掉其中一招。`, `It already has ${taughtNow(mon).length} moves from scores. One of those has to go.`) : ''), run: () => teach(mon, s.id, ui.forget), done: () => {} })]);
  }
  function recallTab() {
    const mon = curMon(); if (!mon) return el('div', { text: LL('队伍里没有星灵。', 'There are no Lumens on your team.') });
    const list = relearnList(mon), fee = relearnFee(mon); if (!list.some((o) => o.id === ui.move)) ui.move = list.length ? list[0].id : null;
    const cur = list.find((o) => o.id === ui.move);
    return el('div', { class: 'sc-wrap' }, [monList((m) => LL(`Lv.${m.lv}　回想 ${relearnList(m).length}`, `Lv.${m.lv} · recalls ${relearnList(m).length}`)),
      el('div', { class: 'sc-col sc-mid sc-scroll' }, list.length ? list.map((o) => { const K = G.MOVES[o.id]; return el('button', { class: 'card sc-item' + (o.id === ui.move ? ' sel' : ''), 'data-recall': o.id, onclick: () => { ui.move = o.id; ui.msg = ''; sfx('click'); render(); } }, [G.ui.elChip(K.el), el('div', { class: 'sc-t' }, [el('b', { text: K.name }), el('div', { class: 'sc-sub', text: o.sheet ? LL('谱上学过', 'Learned from a score') : o.lv > 1 ? LL(`Lv.${o.lv} 学过`, `Learned at Lv.${o.lv}`) : LL('生来就会', 'Born knowing it') })]), el('span', { class: 'sc-sub', text: K.pow ? CAT[K.cat] + ' ' + K.pow : LL('变化', 'Support') })]); }) : [el('div', { class: 'muted', style: 'padding:20px;line-height:1.7', text: LL('它没有忘记过什么。', 'It has never forgotten anything.') })]),
      cur ? sidePanel(mon, cur.id, [], { label: fee ? LL(`回想（${fee} 星币）`, `Recall (${fee} Star Coins)`) : LL('回想（第一次不收）', 'Recall (first one free)'), why: () => (G.S.coins < fee ? LL('星币不够。', 'Not enough Star Coins.') : cur.sheet && overCap(mon, ui.forget) ? LL('谱上学来的已经满了，得换掉其中一招。', "It's full up on score moves. One of those has to go.") : ''), run: () => relearn(mon, cur.id, ui.forget), done: () => { ui.move = null; } }) : el('div', { class: 'sc-side' })]);
  }
  const SRC = { hide: LL('藏在各处', 'Hidden out in the world'), fav: LL('居民的谢礼', 'Thanks from the locals'), duel: LL('驾驶员所赠', 'Given by Pilots'), oath: LL('守护者所赠', 'Given by guardians'), buy: KEEPER + LL('的抄本', "'s copies") };
  const WAY = { glint: LL('露着一角', 'showing a corner'), hum: LL('要站住了听', 'stand still and listen'), mound: LL('埋着', 'buried'), trail: LL('会跑', 'runs away'), seal: LL('封着', 'sealed'), shelf: LL('高台上', 'on a high ledge'), after: LL('守护者认可之后', 'after the guardian accepts you') };
  const placeOf = (s) => (s.src === 'hide' ? G.PLANETS[planetOfArea(s.area)].areas.find((a) => a.id === s.area).name : s.src === 'fav' ? npcPlace(s.npc).a.name : SRC[s.src]);
  const groupOf = (s) => (s.src === 'hide' ? planetOfArea(s.area) : s.src === 'fav' ? npcPlace(s.npc).p.id : s.src === 'buy' ? 'z_buy' : 'z_won');
  const progress = (s) => { if (s.src === 'duel') return LL(`（${Math.min(s.n, S().tw)} / ${s.n}）`, ` (${Math.min(s.n, S().tw)} / ${s.n})`); if (s.src === 'oath') return LL(`（${Math.min(s.n, Object.keys(S().og).length)} / ${s.n}）`, ` (${Math.min(s.n, Object.keys(S().og).length)} / ${s.n})`); if (s.src === 'fav' && S().fav[s.npc]) { const q = taskState(s); return LL(`　已答应：${taskText(s)}（${q[0]} / ${q[1]}）`, ` · Promised: ${taskText(s)} (${q[0]} / ${q[1]})`); } return ''; };
  function bookTab() {
    const wrap = el('div', { class: 'sc-book sc-scroll' }), groups = planetsNow().concat('z_won', 'z_buy');
    for (const g of groups) {
      const list = sheets().filter((s) => groupOf(s) === g); if (!list.length) continue;
      const p = G.PLANETS[g], shut = p && !G.planetUnlocked(p);
      wrap.appendChild(el('div', { class: 'sc-group', text: (p ? p.name : g === 'z_won' ? LL('赢来的', 'Won') : LL('抄本', 'Copies')) + LL(`　${list.filter((s) => has(s.id)).length} / ${list.length}`, ` · ${list.filter((s) => has(s.id)).length} / ${list.length}`) + (shut ? LL('　航线还没开', ' · route not open yet') : '') }));
      wrap.appendChild(el('div', { class: 'sc-grid' }, list.map((s) => { const M = G.MOVES[s.move], ok = has(s.id); return el('div', { class: 'card sc-cell' + (ok ? '' : ' miss'), 'data-cell': s.id }, [icon(s, ok, 46), el('div', { style: 'min-width:0' }, ok
        ? [el('div', { class: 'row', style: 'gap:6px' }, [G.ui.elChip(M.el), el('b', { text: M.name }), el('span', { class: 'sc-sub', text: M.pow ? CAT[M.cat] + ' ' + M.pow : LL('变化', 'Support') })]), el('div', { class: 'sc-sub', text: ruleText(s) })]
        : [el('div', { class: 'sc-sub', text: placeOf(s) + (s.src === 'hide' ? ' · ' + WAY[s.way] : '') }), el('div', { style: 'font-size:13px;line-height:1.45', text: s.hint + progress(s) })])]); })));
    }
    return wrap;
  }
  function buyTab() {
    const list = sheets().filter((s) => s.src === 'buy');
    return el('div', { class: 'sc-col sc-scroll', style: 'height:392px' }, [el('div', { class: 'sc-sub', text: LL(`${KEEPER}：「抄本是我一笔一笔刻的，收个工钱。原谱我不卖，那是别人找到的。」`, `${KEEPER}: "I carve each copy by hand, stroke by stroke, so I charge for the work. The originals I don't sell. Other people found those."`) }), list.map((s) => {
      const M = G.MOVES[s.move], ok = has(s.id), shut = s.after && !flag(s.after), why = ok ? LL('已经有了', 'Already yours') : !S().met ? LL('先去研究室见见他', 'Go and meet him in the Lab first') : shut ? LL(`${G.PLANETS[s.after.slice(5)].name}的守护者认可你之后`, `Once the guardian of ${G.PLANETS[s.after.slice(5)].name} accepts you`) : G.S.coins < s.price ? LL('星币不够', 'Not enough Star Coins') : '';
      return el('div', { class: 'card sc-cell', 'data-buy': s.id }, [icon(s, true, 50), el('div', { style: 'flex:1;min-width:0' }, [el('div', { class: 'row', style: 'gap:6px' }, [G.ui.elChip(M.el), el('b', { class: 'sc-name', text: M.name }), el('span', { class: 'sc-sub', text: moveLine(M) })]), el('div', { style: 'font-size:13px', text: M.desc }), el('div', { class: 'sc-sub', text: LL('能学：', 'Can learn: ') + ruleText(s) })]),
        el('div', { class: 'sc-col', style: 'align-items:flex-end;flex:none' }, [el('button', { class: 'btn small primary', disabled: !!why, text: ok ? LL('已收藏', 'Collected') : LL(`${s.price} 星币`, `${s.price} Coins`), onclick: () => { if (has(s.id) || G.S.coins < s.price) return; G.S.coins -= s.price; sfx('coin'); render(); grant(s.id, render); } }), el('span', { class: 'sc-no', text: ok ? '' : why })])]);
    })]);
  }
  G.scores.open = open; G.scores.resolveIn = (aid) => { const out = {}; spots = {}; const a = G.PLANETS[planetOfArea(aid)].areas.find((v) => v.id === aid); for (const s of sheets()) if (s.area === aid) (s.trail || []).concat([s.at]).forEach((w, i, l) => { const k = i === l.length - 1 ? s.id : s.id + '#' + i; out[k] = Object.assign({ want: w }, resolve(s, w, k, a)); }); return out; };
  G.scores.spotOf = (id) => spots[id] || null; G.scores.taskState = taskState;
  G.addExtra({ id: 'scores', label: LL('技谱', 'Move Score'), open: () => open(S().met ? 'teach' : 'book') });

  // =====================================================================
  // quest log
  // =====================================================================
  if (G.quests && G.quests.add) {
    const Q = (o) => G.quests.add(Object.defineProperties({ tag: LL('技谱', 'Move Score'), goal: 1 }, Object.getOwnPropertyDescriptors(o)));
    const left = () => { const s = sheets().find((q) => !has(q.id) && q.src === 'hide' && G.planetUnlocked(G.PLANETS[planetOfArea(q.area)]) && (q.way !== 'after' || flag('boss_' + planetOfArea(q.area)))); return s ? LL(`下一张可以试试：${s.hint}`, `One to try next: ${s.hint}`) : LL('翻开「谱册」，看看剩下的提示。', 'Open the Score Book and see which hints are left.'); };
    Q({ id: 'sc_q1', req: ['m_firstwin'], title: LL('用手听的人', 'The One Who Listens by Hand'), desc: LL('萤火号的研究室里多了一架薄晶片。去和守着它的人说说话。', "There's a new rack of thin crystals in the Firefly's Lab. Go and talk to the man who looks after it."), value: () => (S().met ? 1 : 0), reward: { coins: 200 } });
    Q({ id: 'sc_q2', req: ['sc_q1'], title: LL('第一张谱', 'The First Score'), get desc() { return LL('找到一张技谱。音叉会在有谱的地方颤一下。', 'Find a move score. The tuning fork shivers where there is one. ') + left(); }, value: nGot, reward: { coins: 300 } });
    Q({ id: 'sc_q3', req: ['sc_q2'], title: LL('照着弹一遍', 'Play It Through'), desc: LL('在「技谱 · 传授」里，把一招教给合适的伙伴。学不了的，谱上会写明原因。', 'Under "Move Score · Teach", teach a move to a partner it suits. If one can\'t learn it, the score will tell you why.'), value: () => S().n, reward: { items: { battery: 1 } } });
    [[10, LL('对得上的边', 'Edges That Meet')], [20, LL('切口', 'Where It Was Cut')], [30, LL('第一个音', 'The First Note')]].forEach(([n, title], i, a) => Q({ id: 'sc_n' + n, req: [i ? 'sc_n' + a[i - 1][0] : 'sc_q2'], title, goal: n, get desc() { return nGot() >= n ? LL(`集满 ${n} 张了。拿去研究室给${KEEPER}看看。`, `You have all ${n}. Take them to ${KEEPER} in the Lab.`) : LL(`收集 ${n} 张技谱，再去研究室找${KEEPER}。`, `Collect ${n} move scores, then find ${KEEPER} in the Lab. `) + left(); }, value: () => (S().beat[n] ? n : Math.min(n - 1, nGot())), reward: { coins: 500 * (i + 1) } }));
    Q({ id: 'sc_page', get req() { return has('page') && S().met ? [] : ['sc_never']; }, title: LL('折过的一页', 'The Folded Page'), desc: LL(`「翻页风」的边角有一道旧折痕。拿去研究室给${KEEPER}摸一摸。`, `There's an old crease in the corner of Page-Turn Wind. Take it to the Lab and let ${KEEPER} feel it.`), value: () => (S().beat.page ? 1 : 0), reward: { coins: 500 } });
    Q({ id: 'sc_all', req: ['sc_n30'], title: LL('整张谱', 'The Whole Score'), get goal() { return sheets().length; }, get desc() { return nGot() >= sheets().length ? LL(`齐了。回研究室找${KEEPER}。`, `That's all of them. Go back to ${KEEPER} in the Lab.`) : LL('把散落的技谱全部找齐。', 'Find every last one of the scattered move scores. ') + left(); }, value: () => (S().full ? sheets().length : Math.min(sheets().length - 1, nGot())), reward: { coins: 5000 } });
    for (const s of SHEETS) if (s.src === 'fav') Q({ id: 'sc_f_' + s.npc, get req() { return favOf(s.npc) && (S().fav[s.npc] || has(s.id)) ? [] : ['sc_never']; }, get title() { const q = npcPlace(s.npc); return q ? q.n.name + LL('的谱', "'s Score") : LL('谱', 'Score'); }, get desc() { const q = npcPlace(s.npc); return q ? LL(`${taskText(s)}，然后回${q.p.name}的${q.a.name}找${q.n.name}。`, `${taskText(s)}, then return to ${q.n.name} in ${q.a.name}, ${q.p.name}.`) : ''; }, get goal() { return favOf(s.npc) ? taskState(s)[1] + 1 : 1; }, value: () => (has(s.id) ? taskState(s)[1] + 1 : taskState(s)[0]), reward: { coins: 200 } });
  }
})();
