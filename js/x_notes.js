// 观测手记: a field journal with a page of small goals for every species. State in G.S.nt_notes.
// Goals are derived from the species data every time (habitats, evolution, moves, rate), so species added by any
// other file get a page without being listed here. Finished goals are latched in the save: later data changes never
// take a finished line away. Optional: a species may carry `where: '...'` (how to obtain it).
//   G.notes = { open(spId), progress(), title(), addWhere(spId, text), addFact(spId, goalKind, text), addLineNote(line, text) }
(function () {
  const G = window.G;
  const DOC = LL('苏萤博士', 'Dr. Lucerne');
  const clamp = G.clamp, el = (...a) => G.ui.el(...a);
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* optional */ } };
  const SP = (id) => G.SPECIES[id];
  const planets = () => (G.allPlanets ? G.allPlanets() : G.PLANET_ORDER);
  const hash = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; };
  const ELN = (e) => (G.ELS[e] ? G.ELS[e].name : e);

  // =====================================================================
  // rewards
  // =====================================================================
  const COIN = { seen: 20, own: 60, kin: 60, def: 60, weak: 50, hab: 80, full: 60, win: 80, mv: 80, evo: 120, lv: 150, bond: 100, strike: 60, watch: 60, lum: 300 };
  const TIER_K = [1, 1.2, 1.5, 2];
  const PAGE = [ // whole page, by rarity tier
    { coins: 150, items: { capsule: 3 } }, { coins: 250, items: { capsule2: 2 } },
    { coins: 450, items: { capsule2: 2, notes: 1 } }, { coins: 750, items: { capsule3: 2 } },
  ];
  const LINE = { coins: 500, items: { notes: 2 } };
  const EL_MIN = 5; // an element chapter with fewer species is still being bound: no chapter rewards yet
  const CHAPTER = [
    { at: 1 / 3, reward: { coins: 600, items: { capsule2: 3 } } },
    { at: 2 / 3, reward: { coins: 1200, items: { battery: 2, notes: 2 } } },
    { at: 1, reward: { coins: 3000, items: { capsule3: 5, remint: 2 } } },
  ];
  const EL_TITLE = {
    moss: LL('听苔人', 'Moss Listener'), tide: LL('记潮人', 'Tide Recorder'), flame: LL('守烬人', 'Ember Keeper'), bolt: LL('数雷人', 'Thunder Counter'), rock: LL('叩岩人', 'Rock Knocker'), gale: LL('逐风人', 'Wind Follower'), star: LL('牧星人', 'Star Shepherd'), frost: LL('问雪人', 'Snow Asker'),
    brawl: LL('观武人', 'Bout Watcher'), shade: LL('伴影人', 'Shadow Companion'), gear: LL('解齿人', 'Gear Solver'), venom: LL('辨毒人', 'Venom Taster'), chime: LL('采音人', 'Note Gatherer'), plain: LL('寻常知己', 'Everyday Friend'),
  };
  const RANKS = [ // titles by finished lines / pages
    ['r1', LL('见习观测员', 'Trainee Observer'), LL('写满 1 页', 'Complete 1 page'), (p) => p.pages >= 1], ['r2', LL('随船观测员', 'Ship\'s Observer'), LL('写下 100 条观测', 'Write 100 entries'), (p) => p.done >= 100],
    ['r3', LL('执笔观测员', 'Observer of Record'), LL('写满 15 页', 'Complete 15 pages'), (p) => p.pages >= 15], ['r4', LL('首席观测员', 'Chief Observer'), LL('写下 400 条观测', 'Write 400 entries'), (p) => p.done >= 400],
    ['r5', LL('萤火号博物志作者', 'Author of the Firefly\'s Natural History'), LL('写满手记的每一页', 'Complete every page of the Field Notes'), (p) => p.species > 0 && p.pages >= p.species],
  ];
  const itemName = (id) => (G.ITEMS[id] ? G.ITEMS[id].name : id);
  const rewardText = (r) => [r.coins ? r.coins + LL(' 星币', ' Star Coins') : ''].concat(Object.keys(r.items || {}).map((k) => itemName(k) + '×' + r.items[k])).filter(Boolean).join(LL('、', ', '));

  // =====================================================================
  // 苏萤's remarks, one per evolution line, shown on the page once the whole line is written
  // =====================================================================
  const LINE_NOTE = {
    moss_1: LL('我量过，芽尖摇晃的幅度和它当天晒到的太阳成正比。阴天请多陪陪它。', 'I\'ve measured it. How far the sprout sways is directly proportional to the sun it had that day. On cloudy days, please keep it company.'),
    moss_2: LL('别在它的伞下写记录。我试过三次，三次都是第二天早上才醒。', 'Don\'t take notes under its cap. I tried three times, and all three times I woke up the next morning.'),
    moss_3: LL('它的镰爪从不碰幼苗。落叶风暴过后，断的全是枯枝。', 'Its sickle claws never touch a seedling. After a leaf storm, the only things cut are dead branches.'),
    moss_4: LL('古树的年轮里有一圈特别窄。那一年，翠原星整年没有开花。', 'One ring in the old tree is unusually narrow. That was the year nothing on Verda bloomed.'),
    tide_1: LL('帆鳍的颜色我画了四十二格对照表，最后发现它只是在学我的外套。', 'I made a chart of forty-two shades to match the color of its sail. In the end I realized it was only copying my coat.'),
    tide_2: LL('它追闪光的东西，不是想吃。我丢了的那枚纽扣，它擦亮了还给我。', 'It doesn\'t chase shiny things to eat them. The button I lost, it polished and gave back to me.'),
    tide_3: LL('晨雾里两盏灯靠得很近的时候，是大的在教小的怎么提灯。', 'When two lamps drift close together in the morning mist, the big one is teaching the little one how to carry its light.'),
    tide_4: LL('它松开过一次月亮，为了接住一只掉队的幼崽。那晚的潮水迟到了一刻钟。', 'It let go of the moon once, to catch a little one that had fallen behind. That night the tide came in fifteen minutes late.'),
    flame_1: LL('尾火的温度会随心情变。最烫的时候是等人，不是生气。', 'The heat of its tail flame changes with its mood. It burns hottest when it\'s waiting for someone, not when it\'s angry.'),
    flame_2: LL('壳上的灰别替它擦。那是它给自己盖的被子。', 'Don\'t wipe the ash off its shell. That\'s the blanket it made for itself.'),
    flame_3: LL('余烬落地后还会亮十一秒。它每次都回头，看着最后一粒熄掉才走。', 'An ember glows for eleven seconds after it lands. Every time, it looks back and waits for the last one to go out before it leaves.'),
    flame_4: LL('听诊器贴上去就化了。隔着三十步我数到了心跳，一分钟四下。', 'My stethoscope melted the moment it touched. From thirty paces off I counted the heartbeat instead. Four to the minute.'),
    bolt_1: LL('落雷前它会先把针尾压低。跟着它蹲下，准没错。', 'It lowers its tail needle just before lightning strikes. When it crouches, crouch. You can\'t go wrong.'),
    bolt_2: LL('首尾相衔的时候别去打扰。那不是迎战，是在睡觉。', 'Don\'t disturb it when it\'s curled head to tail. That isn\'t a fighting stance. It\'s asleep.'),
    bolt_3: LL('船上少了的扳手、勺子和一枚勋章，都在它的角间找到了。', 'A wrench, some spoons and one medal had gone missing from the ship. I found them all between its horns.'),
    bolt_4: LL('鹿角每年落一次。落下的地方，会连着打七天的旱雷。', 'It sheds its antlers once a year. Where they fall, there is thunder without rain for seven days.'),
    rock_1: LL('它抬起的那只前蹄永远指着水源。地图错了，信它。', 'That raised front hoof always points to water. If the map says otherwise, trust the hoof.'),
    rock_2: LL('缩成卵石时别翻过来看。它会记仇，记到下一块石头风化。', 'When it\'s curled up like a pebble, don\'t turn it over to look. It holds a grudge until the next stone weathers away.'),
    rock_3: LL('隧道的弯都是绕开树根的。它自己从来不提。', 'Every bend in its tunnels goes around a tree root. It never brings this up.'),
    rock_4: LL('手里那颗星辰并不属于天上。它是从很深的井底捞上来的。', 'The star in its hand never belonged to the sky. It was fished up from the bottom of a very deep well.'),
    gale_1: LL('云团一共三朵。少一朵的时候，它是分给了更小的那只。', 'It has three little clouds. When there\'s one missing, it has given it to someone smaller.'),
    gale_2: LL('第一次俯冲前，它在风口站了九天。第十天没有起风，它自己跳了下去。', 'Before its first stoop, it stood at the wind gap for nine days. On the tenth there was no wind. It jumped anyway.'),
    gale_3: LL('它对着云海呼气，云就睡着了。对着我呼气，我也是。', 'It breathes on the sea of clouds, and the clouds fall asleep. It breathed on me. So did I.'),
    gale_4: LL('它一生只落地两次。第二次，是把雏鸟交给你的那天。', 'It lands only twice in its life. The second time is the day it hands you its chick.'),
    star_1: LL('舱壁上那些金色的脚印擦不掉。夜里关了灯看，是一张星图。', 'Those golden footprints on the cabin wall won\'t wash off. Look at them at night with the lights out, and they\'re a star map.'),
    star_2: LL('身侧的金星连成什么图案，要看它小时候追的是哪一颗流星。', 'What picture the gold stars on its side make depends on which shooting star it chased when it was small.'),
    star_3: LL('兜帽底下是空的。我问它在想什么，它把灯调暗了一点。', 'There\'s nothing under the hood. I asked what it was thinking, and it turned its lamp down a little.'),
    star_4: LL('眼斑一次只睁开一枚。它看着你的时候，星渊别处就是夜。', 'It opens only one of its eyespots at a time. While it\'s looking at you, it is night everywhere else in the Star Abyss.'),
    frost_1: LL('背棘的声音每一只都不同。雪太大的时候，它们靠这个点名。', 'No two have spines that sound the same. When the snow gets too heavy, that\'s how they call the roll.'),
    frost_2: LL('它给人点灯，从不说路通向哪里。问了几次以后，我不再问了。', 'It lights the way for people and never says where the way leads. I asked a few times. Then I stopped asking.'),
    frost_3: LL('冰堡里的房客我登记了二十六位。它们都说房租是一句晚安。', 'I\'ve registered twenty-six lodgers in the ice fort. They all say the rent is one "good night."'),
    frost_4: LL('柱子没有少。它数完以后又数了一遍，大概是想多醒一会儿。', 'No pillars are missing. It finished counting, then counted them all again. I think it wanted to stay awake a little longer.'),
    brawl_1: LL('一天一千下，我替它数过。第一千零一下是敲给我听的。', 'A thousand punches a day. I\'ve kept count for it. The thousand and first was for me.'),
    brawl_2: LL('它在尾尖系的那根草，十年没有换过。', 'It hasn\'t changed that blade of grass tied to the tip of its tail in ten years.'),
    brawl_3: LL('骨盔上的裂纹不是撞出来的。是它低头太久，太阳晒的。', 'The cracks in its bone helmet didn\'t come from ramming. It kept its head bowed too long, and the sun did that.'),
    brawl_4: LL('鼓声停下以后，它总要等对手先站起来，才肯转身。', 'When the drum stops, it always waits for its opponent to stand up first. Only then will it turn away.'),
    shade_1: LL('走在它前面时不必回头。它只是怕你一个人走夜路。', 'There\'s no need to look back when it\'s walking behind you. It just doesn\'t like you out alone in the dark.'),
    shade_2: LL('石板上那行字我抄回来读了半年，写的是「今天也没有下雨」。', 'I copied that line off the stone tablet and studied it for half a year. It says, "No rain again today."'),
    shade_3: LL('灯火往它身上靠，不是被吃掉，是想看清楚它的样子。', 'When lamplight leans toward it, the light isn\'t being eaten. It only wants a better look.'),
    shade_4: LL('我站在它的翼下抬过一次头。里面不黑，只是很远。', 'I stood under its wing once and looked up. It isn\'t dark in there. It\'s just very far away.'),
    gear_1: LL('弹簧每一千下会慢半拍。它自己知道，所以会多弹一下补上。', 'The spring runs half a beat slow every thousandth bounce. It knows, so it bounces one extra to make up for it.'),
    gear_2: LL('走丢的那节铁环，我在坞底找到了。它抱着看了一整晚，没有接回去。', 'I found the link that had gone astray, down at the bottom of the dock. It held it and looked at it all night. It never put it back on.'),
    gear_3: LL('它每晚发的报文只有一句：「灯还亮着。」', 'Every night it sends the same message, one line long: "The lamp is still lit."'),
    gear_4: LL('一千把钥匙里有一把是新的。守库者说，那是留给你的。', 'One of the thousand keys is new. The Keywarden says it\'s being kept for you.'),
    venom_1: LL('解药在左边那只囊里。它自己也常记混，所以我在左肩画了一个圈。', 'The antidote is in the left pouch. It forgets that itself, so I drew a circle on its left shoulder.'),
    venom_2: LL('三顶伞盖争论的时候，请站在中间那顶这边。', 'When the three caps start arguing, take the side of the middle one.'),
    venom_3: LL('它停过的叶子会先抖一下。第二年，长得最高的也是那一片。', 'A leaf it has rested on gives a little shiver first. The next year, that same leaf grows the tallest.'),
    venom_4: LL('第三只瓶子我终于看见了。里面是一朵没见过光的花。', 'I finally got to see the third bottle. Inside is a flower that has never seen light.'),
    chime_1: LL('它改掉的那个音，我每年都记下来。连起来是另一首曲子。', 'I write down the one note it changes every year. Put together, they make another tune.'),
    chime_2: LL('号声翻过第七道沙梁时，会有另一支号答它。它一直等到听见为止。', 'When its horn call crosses the seventh dune, another horn answers. It always waits until it hears it.'),
    chime_3: LL('铃声一乱就停步。这条规矩，在鸣砂星救过我两回。', 'If the bells fall out of step, stop walking. That rule has saved me twice on Sonara.'),
    chime_4: LL('小的那只练到第三个音，大的就在地底陪着它，重复第三个音。', 'When the little one gets as far as the third note, the big one stays with it from underground, repeating the third note.'),
    plain_1: LL('哪颗星球都有它。我问过为什么，它把耳朵转向了我们的船。', 'You find it on every planet. I asked it why, and it turned its ears toward our ship.'),
    plain_2: LL('船舱里那段没人教过的口哨，现在全船都会吹了。', 'There\'s a tune going around the cabins that no one ever taught. By now the whole crew can whistle it.'),
    legend_bell: LL('钟声停下以后，请再等一会儿。它在听有没有人答。', 'When the bell stops ringing, wait a little longer, please. It\'s listening for an answer.'),
    legend_ray: LL('第七盏灯照着星渊里面的一颗星，星图上没有它。我没有把它划掉。', 'The seventh lamp shines on a star inside the Star Abyss that isn\'t on our map. I haven\'t crossed it out.'),
    legend_mantis: LL('它低下头的那一刻，环里的火全灭了。这一页我写了很久。', 'The moment it bowed its head, all the fire in the ring went out. This page took me a long time to write.'),
    legend_tort: LL('塔里的花今年换了颜色。它走慢了一些，好让花不掉下来。', 'The flowers in the tower changed color this year. It has been walking a little slower, so they won\'t fall.'),
  };
  const FACT = {}, WHERE = {}; // additions from other files

  // =====================================================================
  // state
  // =====================================================================
  // n: counters per species {d wk sk fu ev w lv bo lu mv{} ob{} hb{}} · g: goals {k: 1 done | 2 reward taken}
  // p: pages, l: lines, e: chapters "el:i" (same 1 / 2) · t: titles earned · title: shown title · met: intro told
  function st() {
    const S = G.S;
    if (!S.nt_notes || typeof S.nt_notes !== 'object') { S.nt_notes = {}; }
    const x = S.nt_notes;
    for (const k of ['n', 'g', 'p', 'l', 'e', 't']) if (!x[k] || typeof x[k] !== 'object') x[k] = {};
    if (!x.v && S.started) { x.v = 1; credit(x); }
    return x;
  }
  const cnt = (id) => { const n = st().n; return n[id] || (n[id] = {}); };
  const peek = (id) => st().n[id] || {};
  const dirty = new Set();
  const bump = (id, k, v) => { if (!SP(id)) return; const c = cnt(id); c[k] = (c[k] || 0) + (v || 1); touch(id); };
  const mark = (id, k, sub) => { if (!SP(id)) return; const c = cnt(id); (c[k] = c[k] || {})[sub] = 1; touch(id); };
  function touch(id) { for (const x of lineOf(id)) dirty.add(x); }
  const mons = () => (G.S.team || []).concat(G.S.box || []);

  // =====================================================================
  // index of the world: who lives where, who grows into whom
  // =====================================================================
  let ix = null, ixKey = '';
  function index() {
    const key = Object.keys(G.SPECIES).length + ':' + planets().length;
    if (ix && ixKey === key) return ix;
    return reindex(key);
  }
  function reindex(key) {
    ixKey = key || Object.keys(G.SPECIES).length + ':' + planets().length;
    ix = { wild: {}, boss: {}, prev: {}, line: {}, users: {}, els: {}, order: [] };
    for (const pid of planets()) {
      const p = G.PLANETS[pid]; if (!p) continue;
      for (const a of p.areas || []) {
        for (const s of a.spawns || []) {
          const list = ix.wild[s.sp] || (ix.wild[s.sp] = []);
          if (!list.some((q) => q.area === a.id)) list.push({ planet: p, area: a.id, name: a.name, hab: s.hab || '', lv: s.lvMax || 0 });
        }
        if (a.boss) ix.boss[a.boss.sp] = { planet: p, area: a.id, name: a.name };
      }
    }
    for (const id in G.SPECIES) { const e = SP(id).evo; if (e && SP(e.to)) ix.prev[e.to] = id; }
    for (const id in G.SPECIES) if (!ix.prev[id]) { const l = []; let c = id; while (c && SP(c) && !l.includes(c)) { l.push(c); c = SP(c).evo && SP(c).evo.to; } l.forEach((q) => { ix.line[q] = l; }); }
    for (const id in G.SPECIES) if (!ix.line[id]) ix.line[id] = [id]; // malformed (circular) data: a line of its own
    for (const id in G.SPECIES) for (const [, m] of SP(id).learn || []) (ix.users[m] = ix.users[m] || new Set()).add(ix.line[id][0]);
    for (const id in G.SPECIES) { const e = (SP(id).el || [])[0] || 'plain'; (ix.els[e] = ix.els[e] || []).push(id); }
    const rank = (id) => (SP(id).legend ? 'z' : '') + id;
    for (const e in ix.els) ix.els[e].sort((a, b) => (rank(a) < rank(b) ? -1 : 1));
    for (const pid of planets()) { const e = G.PLANETS[pid] && G.PLANETS[pid].el; if (ix.els[e] && !ix.order.includes(e)) ix.order.push(e); }
    for (const e in ix.els) if (!ix.order.includes(e)) ix.order.push(e);
    return ix;
  }
  const lineOf = (id) => index().line[id] || [id];
  const later = (id) => { const l = lineOf(id); return l.slice(l.indexOf(id)); };
  const isSeen = (id) => !!(G.S.seen[id] || G.S.caught[id]);
  const known = (id) => isSeen(id) || ((SP(id).el || [])[0] === 'plain' && !SP(id).legend);

  // how a creature can be come by decides what its page asks for
  //   wild · grown (by evolution) · boss · young (entrusted) · legend · gift (stories, first partner) · trace (only later forms can be met)
  function kindOf(id) {
    const I = index(), s = SP(id);
    if (I.boss[id]) return 'boss';
    if (s.young) return 'young';
    if (s.legend) return 'legend';
    if (I.wild[id]) return 'wild';
    if (I.prev[id] && kindOf(I.prev[id]) !== 'trace') return 'grown';
    if (G.S.caught[id] || s.where || WHERE[id] || !(s.evo && SP(s.evo.to))) return 'gift';
    return 'trace';
  }
  const tierOf = (id) => { const s = SP(id), r = s.rate || 120; return s.legend || s.young || index().boss[id] ? 3 : r >= 150 ? 0 : r >= 90 ? 1 : r >= 40 ? 2 : 3; };

  // ---------- signature moves, level goal ----------
  function lvGoal(id) {
    const I = index(), p = I.prev[id], from = Math.max(p ? SP(p).evo.lv : 0, ...(I.wild[id] || []).map((w) => w.lv), SP(id).legend ? 50 : 10);
    return clamp(Math.ceil((from + 6) / 5) * 5, 15, 95);
  }
  function signature(id) {
    const s = SP(id), cap = s.evo && SP(s.evo.to) ? s.evo.lv - 1 : lvGoal(id), seen = {};
    const all = (s.learn || []).filter(([l, m]) => l <= cap && G.MOVES[m] && !seen[m] && (seen[m] = 1)).sort((a, b) => b[0] - a[0]).map((l) => l[1]);
    const own = all.filter((m) => s.el.includes(G.MOVES[m].el) && m.slice(0, 2) !== 'c_'), only = (m) => (index().users[m].size < 2 ? 0 : 1);
    own.sort((a, b) => only(a) - only(b)); // moves of this line alone come first, then the latest learnt
    return own.concat(all.filter((m) => !own.includes(m) && m.slice(0, 2) !== 'c_'), all.filter((m) => m.slice(0, 2) === 'c_')).slice(0, 2);
  }
  const strongVs = (atk) => Object.keys(G.ELS).filter((e) => G.typeMult(atk, [e]) > 1);
  const weakTo = (id) => Object.keys(G.ELS).filter((e) => G.typeMult(e, SP(id).el) > 1);
  const resists = (id) => Object.keys(G.ELS).filter((e) => G.typeMult(e, SP(id).el) < 1);
  const canStrike = (id) => (SP(id).learn || []).some(([, m]) => G.MOVES[m] && G.MOVES[m].pow > 0 && G.MOVES[m].el && strongVs(G.MOVES[m].el).length);

  // ---------- the goals of a page ----------
  // each: {k kind, n needed, v() now, t label}
  const sum = (ids, k) => ids.reduce((a, q) => a + (peek(q)[k] || 0), 0);
  const top = (ids, k) => ids.reduce((a, q) => Math.max(a, peek(q)[k] || 0), 0);
  const MAKE = {
    seen: (id) => ({ n: 1, v: () => (isSeen(id) ? 1 : 0), t: LL('亲眼见到它', 'See it with your own eyes') }),
    own: (id, K) => ({ n: 1, v: () => (G.S.caught[id] ? 1 : 0), t: K === 'grown' || K === 'boss' ? LL(`把${nameOf(index().prev[id])}养大，等它长成`, `Raise ${nameOf(index().prev[id])} until it grows into this form`) : K === 'young' ? LL('从守护者那里接过它', 'Receive it from the Guardian') : K === 'gift' ? LL('让它成为同伴', 'Make it your companion') : index().prev[id] ? LL('收容一只，或者养成一只', 'Befriend one, or raise one') : LL('收容一只', 'Befriend one') }),
    kin: (id) => ({ n: 1, v: () => (later(id).some((q) => G.S.caught[q]) ? 1 : 0), t: LL(`收容它长大后的样子（${later(id).slice(1).map(nameOf).join('或')}）`, `Befriend what it grows into (${later(id).slice(1).map(nameOf).join(' or ')})`) }),
    def: (id, K) => {
      if (K === 'trace') return { n: 5, v: () => sum(later(id), 'd'), t: LL('击倒它或它的长辈', 'Defeat it or one of its grown forms') };
      return { n: K === 'boss' ? 1 : tierOf(id) > 1 ? 3 : 5, v: () => peek(id).d || 0, t: K === 'boss' ? LL('在战斗中胜过这位守护者', 'Defeat this Guardian in battle') : LL('在对战中击倒它', 'Defeat it in battle') };
    },
    weak: (id) => ({ n: 2, v: () => peek(id).wk || 0, t: LL('用克制它的招式击中它', 'Hit it with a move it\'s weak to') }),
    hab: (id) => { const w = index().wild[id] || []; return { n: Math.min(3, w.length), v: () => w.filter((q) => (peek(id).hb || {})[q.area]).length, t: LL('在不同的栖息地与它交手', 'Battle it in different habitats') }; },
    full: (id) => ({ n: 1, v: () => peek(id).fu || 0, t: LL('不伤它分毫，满体力时收容它', 'Befriend it at full HP, without a scratch') }),
    win: (id, K) => {
      const n = K === 'wild' && tierOf(id) < 1 ? 3 : 5;
      if (K === 'trace') return { n, v: () => sum(later(id), 'w'), t: LL('让它的长辈出场并获胜', 'Win battles with one of its grown forms') };
      return K === 'young' || K === 'gift' ? { n, v: () => sum(later(id), 'w'), t: LL('让它出场并获胜（长大后也算）', 'Win battles with it (grown forms count)') } : { n, v: () => peek(id).w || 0, t: LL('让它出场并获胜', 'Win battles with it') };
    },
    mv: (id, K) => {
      const m = signature(id), any = K === 'young' || K === 'gift', from = any ? later(id) : [id];
      const nm = m.map((q) => LL(`「${G.MOVES[q].name}」`, G.MOVES[q].name));
      return { n: any ? 1 : m.length, v: () => m.filter((q) => from.some((f) => (peek(f).mv || {})[q])).length, t: any && m.length > 1 ? LL(`让它使出${nm.join('或')}`, `Have it use ${nm.join(' or ')}`) : LL(`让它使出${nm.join('和')}`, `Have it use ${nm.join(' and ')}`), moves: m };
    },
    evo: (id) => ({ n: 1, v: () => (peek(id).ev ? 1 : 0), t: LL(`看着它长成${isSeen(SP(id).evo.to) ? nameOf(SP(id).evo.to) : '下一个样子'}（Lv.${SP(id).evo.lv}）`, `Watch it grow into ${isSeen(SP(id).evo.to) ? nameOf(SP(id).evo.to) : 'its next form'} (Lv.${SP(id).evo.lv})`) }),
    lv: (id) => { const n = lvGoal(id); return { n, v: () => peek(id).lv || 0, t: LL(`陪它练到 Lv.${n}`, `Train with it to Lv.${n}`) }; },
    bond: (id, K) => {
      const n = K === 'legend' || (K === 'grown' && !SP(id).evo) ? 3 : 2, ids = K === 'young' || K === 'gift' || K === 'trace' ? later(id) : [id];
      return { n, v: () => top(ids, 'bo'), t: LL((K === 'trace' ? '在星灵小屋与它的长辈' : '在星灵小屋与它') + `达到好感 Lv.${n}`, `Reach Bond Lv.${n} with ${K === 'trace' ? 'one of its grown forms' : 'it'} in the Lumen Cabin`) };
    },
    strike: (id, K) => ({ n: 3, v: () => (K === 'young' || K === 'gift' ? sum(later(id), 'sk') : peek(id).sk || 0), t: LL('让它用克制的招式击中对手', 'Have it land moves the opponent is weak to') }),
    watch: (id) => ({ n: 2, v: () => Object.keys(peek(id).ob || {}).length, t: LL('看清它的不同招式', 'Observe its different moves') }),
    lum: (id) => ({ n: 1, v: () => (peek(id).lu ? 1 : 0), t: LL('得到它的辉光体', 'Obtain its Radiant Form'), extra: true }),
  };
  function nameOf(id) { return SP(id) ? (known(id) ? SP(id).name : LL('？？？', '???')) : LL('？？？', '???'); }
  function goalKinds(id, K) {
    const s = SP(id), next = s.evo && SP(s.evo.to), grow = next ? 'evo' : 'lv', T = tierOf(id), wide = (index().wild[id] || []).length > 1, weak = weakTo(id).length ? 'weak' : 'def';
    let l;
    if (K === 'boss') l = index().prev[id] ? ['seen', 'def', 'watch', 'own', 'win', 'mv', 'lv'] : ['seen', 'def', 'watch', weak];
    else if (K === 'young') l = ['own', 'win', 'mv', 'strike', 'bond', 'evo'];
    else if (K === 'legend') l = ['seen', 'own', 'win', 'mv', 'strike', 'bond', 'lv'];
    else if (K === 'grown') l = ['own', 'win', 'mv', 'strike', 'bond', grow];
    else if (K === 'gift') l = ['own', 'win', 'mv', 'strike', 'bond', grow];
    else if (K === 'trace') l = ['seen', 'kin', 'def', 'win', 'bond'];
    else if (T < 1) l = ['seen', 'def', 'own', wide ? 'hab' : 'full', 'win', 'mv', grow];
    else if (T < 2) l = ['seen', weak, 'own', wide ? 'hab' : 'full', 'win', 'mv', grow];
    else l = ['seen', weak, 'own', 'win', 'mv', 'bond', grow];
    if (!canStrike(id)) l = l.filter((k) => k !== 'strike');
    if (l.includes('mv') && !signature(id).length) l = l.filter((k) => k !== 'mv');
    l = l.filter((k, i) => l.indexOf(k) === i);
    if (K !== 'boss' && K !== 'trace') l.push('lum');
    return l;
  }
  function goalsOf(id) {
    const K = kindOf(id), g = st().g[id] || {};
    return goalKinds(id, K).map((k) => {
      const q = Object.assign({ k }, MAKE[k](id, K));
      q.done = g[k] || 0; q.now = q.done ? q.n : Math.min(q.n, Math.max(0, q.v()));
      return q;
    });
  }
  const goalReward = (id, k) => { const r = { coins: Math.round((COIN[k] * TIER_K[tierOf(id)]) / 10) * 10 }; if (k === 'lum') r.items = { capsule3: 1 }; return r; };

  // =====================================================================
  // what an old save already did
  // =====================================================================
  function credit(x) {
    const S = G.S, I = reindex(), c = (id) => x.n[id] || (x.n[id] = {});
    const meta = (S.quests && S.quests._m) || {}, met = Object.keys(G.SPECIES).filter(isSeen);
    const nCaught = Object.keys(S.caught || {}).filter(SP).length;
    x.old = nCaught > 1 || (S.stats && S.stats.wins > 0) ? 1 : 0;
    if (!x.old) return;
    // defeats were only counted as a total: share them evenly among the species met
    const share = met.length ? Math.floor((meta.defeats || 0) / met.length) : 0;
    for (const id of met) {
      if (share) c(id).d = share;
      const e = SP(id).evo;
      if (S.caught[id] && e && S.caught[e.to]) c(id).ev = 1;
      const areas = meta.areas || {};
      for (const w of I.wild[id] || []) if (areas[w.planet.id + '/' + w.area]) { (c(id).hb = c(id).hb || {})[w.area] = 1; break; } // met somewhere: one habitat
    }
    for (const id in I.boss) if (S.flags['boss_' + I.boss[id].planet.id]) c(id).d = Math.max(1, c(id).d || 0);
    // only the lead creature earns effort points, 1 to 3 per foe it helped to beat: half of them is a fair count of wins
    for (const m of mons()) { const n = Math.min(5, Math.floor(G.evTotal(m) / 2)); if (n) c(m.sp).w = Math.max(c(m.sp).w || 0, n); }
  }
  // facts that can be read off the creatures the player owns
  function scan() {
    const bond = (G.S.x_cabin && G.S.x_cabin.bond) || {};
    for (const m of mons()) {
      if (!SP(m.sp)) continue;
      const c = cnt(m.sp), b = bond[m.uid] && bond[m.uid].lv;
      if (m.lv > (c.lv || 0)) c.lv = m.lv;
      if (m.lum) c.lu = 1;
      if (b > (c.bo || 0)) c.bo = b;
    }
  }

  // =====================================================================
  // evaluation
  // =====================================================================
  let unclaimed = 0, prog = null;
  function evaluate(only) {
    if (!G.S || !G.S.started) return [];
    const x = st(), fresh = [], ids = only || Object.keys(G.SPECIES);
    scan();
    const lines = new Set(), els = new Set();
    for (const id of ids) {
      if (!SP(id)) continue;
      const list = goalsOf(id); let open = 0;
      for (const q of list) {
        if (!q.done && q.v() >= q.n) { (x.g[id] = x.g[id] || {})[q.k] = 1; fresh.push({ sp: id, k: q.k }); els.add(SP(id).el[0]); q.done = 1; }
        if (!q.done && !q.extra) open++;
      }
      if (!open && !x.p[id]) { x.p[id] = 1; fresh.push({ sp: id, page: 1 }); }
      if (x.p[id]) { lines.add(lineOf(id)); els.add(SP(id).el[0]); }
    }
    for (const l of lines) if (l.length > 1 && !x.l[l[0]] && l.every((q) => x.p[q])) { x.l[l[0]] = 1; fresh.push({ line: l[0] }); }
    prog = progress();
    for (const e of els) {
      const c = prog.els[e]; if (!c || c.species < EL_MIN) continue;
      CHAPTER.forEach((h, i) => { if (!x.e[e + ':' + i] && c.done >= Math.ceil(c.goals * h.at)) { x.e[e + ':' + i] = 1; fresh.push({ el: e, i }); if (i === 2 && EL_TITLE[e]) x.t[e] = 1; } });
    }
    for (const r of RANKS) if (!x.t[r[0]] && r[3](prog)) { x.t[r[0]] = 1; fresh.push({ rank: r[0] }); }
    unclaimed = pending().length;
    if (fresh.length) announce(fresh);
    return fresh;
  }
  // totals: required lines only (the 辉光体 line is a bonus)
  function progress() {
    const x = st(), I = index(), p = { goals: 0, done: 0, pages: 0, species: 0, lum: 0, els: {} };
    for (const e of I.order) {
      const c = (p.els[e] = { goals: 0, done: 0, pages: 0, species: I.els[e].length });
      for (const id of I.els[e]) {
        const g = x.g[id] || {};
        for (const k of goalKinds(id, kindOf(id))) { if (k === 'lum') { if (g.lum) p.lum++; continue; } c.goals++; if (g[k] || x.p[id]) c.done++; }
        if (x.p[id]) c.pages++;
      }
      p.goals += c.goals; p.done += c.done; p.pages += c.pages; p.species += c.species;
    }
    return p;
  }

  // ---------- rewards waiting to be taken ----------
  function pending(only) {
    const x = st(), out = [];
    for (const id in x.g) if (SP(id) && (!only || only === id)) for (const k in x.g[id]) if (x.g[id][k] === 1 && COIN[k]) out.push({ r: goalReward(id, k), take: () => { x.g[id][k] = 2; } });
    for (const id in x.p) if (x.p[id] === 1 && SP(id) && (!only || only === id)) out.push({ r: PAGE[tierOf(id)], take: () => { x.p[id] = 2; } });
    for (const id in x.l) if (x.l[id] === 1 && SP(id) && (!only || lineOf(only)[0] === id)) out.push({ r: LINE, take: () => { x.l[id] = 2; } });
    if (!only) for (const k in x.e) if (x.e[k] === 1 && CHAPTER[k.split(':')[1]]) out.push({ r: CHAPTER[k.split(':')[1]].reward, take: () => { x.e[k] = 2; } });
    return out;
  }
  function claim(only) {
    const got = { coins: 0, items: {} }, l = pending(only);
    for (const q of l) { q.take(); got.coins += q.r.coins || 0; for (const k in q.r.items || {}) got.items[k] = (got.items[k] || 0) + q.r.items[k]; }
    if (!l.length) return null;
    G.S.coins += got.coins; for (const k in got.items) G.addItem(k, got.items[k]);
    unclaimed = pending().length;
    G.save(); G.hud.refresh(); sfx('coin');
    G.ui.toast(LL('手记奖励：', 'Field Notes rewards: ') + rewardText(got), 3400);
    return got;
  }

  // one short toast for everything written in one go
  let queue = [], timer = 0, quiet = false;
  function announce(list) {
    if (quiet || !st().met) return;
    queue = queue.concat(list); clearTimeout(timer); timer = setTimeout(flush, 700);
  }
  function flush() {
    if (G.sceneName === 'battle') { timer = setTimeout(flush, 800); return; }
    const q = queue; queue = []; if (!q.length) return;
    const pages = q.filter((a) => a.page), goals = q.filter((a) => a.k), sps = goals.map((a) => a.sp).filter((s, i, l) => l.indexOf(s) === i);
    const extra = q.find((a) => a.el) || null, rank = q.filter((a) => a.rank).pop(), T = [];
    if (pages.length) T.push(pages.length === 1 ? LL(`手记：${SP(pages[0].sp).name}的一页写满了`, `Field Notes: ${SP(pages[0].sp).name}'s page is complete`) : LL(`手记：写满了 ${pages.length} 页`, `Field Notes: ${pages.length} pages completed`));
    else if (goals.length) T.push(sps.length === 1 ? LL(`手记：${nameOf(sps[0])} · 新写下 ${goals.length} 条观测`, `Field Notes: ${nameOf(sps[0])} · ${goals.length} new ${goals.length > 1 ? 'entries' : 'entry'}`) : LL(`手记：新写下 ${goals.length} 条观测`, `Field Notes: ${goals.length} new entries`));
    if (extra) T.push(LL(`手记：${ELN(extra.el)}之章 ${['三分之一', '三分之二', '全章'][extra.i]}完成`, `Field Notes: ${ELN(extra.el)} Chapter ${['one-third', 'two-thirds', 'fully'][extra.i]} complete`));
    if (rank) T.push(LL('获得称号：', 'Title earned: ') + titleName(rank.rank));
    T.slice(0, 2).forEach((t) => G.ui.toast(t, 2800));
  }

  // =====================================================================
  // observation
  // =====================================================================
  const on = (name, fn) => G.on(name, (d) => { if (G.S && G.S.started) fn(d || {}); });
  let place = null, fought = null;
  const flushDirty = () => { const l = [...dirty]; dirty.clear(); return evaluate(l); };
  on('scene', (d) => {
    if (d.name === 'battle') return;
    place = d.name === 'world' && d.params ? d.params.area : null;
    if (d.name === 'title' || d.name === 'intro') return;
    evaluate(); badge(d.name);
    const x = st();
    if (d.name === 'ship' && !x.met && !x.told && Object.keys(G.S.caught).length > 1) { x.told = 1; setTimeout(() => { if (G.sceneName === 'ship') G.ui.toast(LL('苏萤博士在研究室的书架旁摆了一本手记，去看看吧。', 'Dr. Lucerne has put out a set of Field Notes by the bookshelf in the Lab. Go and have a look.'), 3800); }, 1500); }
  });
  on('defeat', (d) => bump(d.sp, 'd'));
  on('caught', (d) => { if (d.mon) { if (d.mon.lum) bump(d.mon.sp, 'lu'); touch(d.mon.sp); } });
  on('battleEnd', (d) => {
    if (fought && fought.foes === d.foes && d.win) fought.used.forEach((id) => bump(id, 'w'));
    fought = null;
    for (const f of d.foes || []) if (f && SP(f.sp)) touch(f.sp);
    if (flushDirty().length) G.save();
  });

  // The engine returns every step of a battle as a list of events; reading that list tells which creature used what.
  const create = G.Battle.create;
  G.Battle.create = function (opts) {
    const b = create.apply(this, arguments);
    if (!G.S || !G.S.started) return b;
    const rec = (fought = { foes: b.opts.foes, used: new Set() });
    let me = null, foe = null;
    if (b.kind === 'wild' && place) for (const f of b.opts.foes || []) mark(f.sp, 'hb', place);
    const read = (ev) => {
      let use = null, counted = false;
      for (const e of ev || []) {
        if (e.t === 'send' && e.snap) { if (e.side === 'p') { me = e.snap.sp; rec.used.add(me); } else foe = e.snap.sp; }
        else if (e.t === 'use') {
          use = e.side; counted = false;
          if (e.move && G.MOVES[e.move]) { if (use === 'p') mark(me, 'mv', e.move); else mark(foe, 'ob', e.move); }
        } else if (e.t === 'hit' && e.side === 'f' && use === 'p' && e.mult > 1 && !counted) { counted = true; bump(me, 'sk'); bump(foe, 'wk'); }
      }
      return ev;
    };
    const wrap = (k, before) => { const f = b[k]; if (f) b[k] = function () { const w = before && before(); const ev = f.apply(this, arguments); try { read(ev); if (w && ev.some((e) => e.t === 'capture' && e.ok)) bump(w, 'fu'); } catch (err) { console.error(err); } return ev; }; };
    wrap('start'); wrap('chooseSwitch');
    wrap('turn', () => { const f = b.foe(); return f && f.hp >= b.maxHp(f) ? f.sp : null; });
    return b;
  };
  // every way of growing (battle, bench, training pod, expedition) goes through G.gainExp
  const gain = G.gainExp;
  G.gainExp = function (mon) {
    const r = gain.apply(this, arguments);
    if (G.S && G.S.started) for (const e of r) if (e.t === 'evolve') { bump(e.from, 'ev'); touch(e.to); }
    return r;
  };

  // =====================================================================
  // texts: one sentence per finished line, taken from what the game really does
  // =====================================================================
  const STAT = G.STAT_NAMES;
  const els = (l) => l.map(ELN).join(LL('、', ', '));
  const pick = (id, k, arr) => arr[hash(id + k) % arr.length];
  const sentences = (id) => (SP(id).desc || '').match(LL(/[^。！？]+[。！？]?/g, /.+?(?:(?<!\bDr)[.!?…]+[")]?(?=\s|$)|$)\s*/g)) || [''];
  function fact(id, k) {
    if (FACT[id] && FACT[id][k]) return FACT[id][k];
    const s = SP(id), b = s.base, keys = Object.keys(STAT).filter((q) => b[q]), hi = keys.reduce((a, q) => (b[q] > b[a] ? q : a), keys[0]), lo = keys.reduce((a, q) => (b[q] < b[a] ? q : a), keys[0]);
    const I = index(), d = sentences(id), m = signature(id).map((q) => G.MOVES[q]);
    switch (k) {
      case 'seen': return d[0];
      case 'own': return goalKinds(id, kindOf(id)).includes('seen') ? d.slice(1).join('') || d[0] : d.join('');
      case 'kin': return d.slice(1).join('') || d[0];
      case 'def': if (I.boss[id]) return LL(`认输之前，它先低了低头。破绽在${STAT[lo]}，它没有遮掩。`, `Before it gave in, it lowered its head. Its weak point is ${STAT[lo]}, and it made no effort to hide it.`); return pick(id, k, [LL(`破绽在${STAT[lo]}。只要抓得住，它撑不了太久。`, `Its weak point is ${STAT[lo]}. Get hold of that, and it won't last long.`), LL(`它的${STAT[lo]}一直没练起来，自己似乎也知道。`, `Its ${STAT[lo]} never did come along. It seems to know that itself.`), LL(`交手几次后看明白了：它最怕被人试探${STAT[lo]}。`, `It took a few battles to see it: what it dreads most is having its ${STAT[lo]} tested.`)]);
      case 'weak': { const r = resists(id); return pick(id, k, [LL(`${els(weakTo(id))}属性的招式最让它难受。`, `Hates being hit by these types most: ${els(weakTo(id))}.`), LL(`碰上${els(weakTo(id))}属性，它会先退半步。`, `Faced with these types, it backs up half a step first: ${els(weakTo(id))}.`)]) + (r.length ? LL(`${els(r)}属性的招式落在它身上，力道要减去一半。`, ` These lose half their force against it: ${els(r)}.`) : ''); }
      case 'hab': return LL(`它不止一处落脚：${(I.wild[id] || []).slice(0, 4).map((w) => (G.planetUnlocked(w.planet) ? w.name + (w.hab ? '的' + w.hab.replace('（稀有）', '') : '') : '某颗更远的星球')).filter((t, i, l) => l.indexOf(t) === i).join('、')}。`, `It keeps more than one home: ${(I.wild[id] || []).slice(0, 4).map((w) => (G.planetUnlocked(w.planet) ? w.name + (w.hab ? ` (${w.hab.replace(' (Rare)', '')})` : '') : 'a planet farther out')).filter((t, i, l) => l.indexOf(t) === i).join(', ')}.`);
      case 'full': return (s.rate || 120) >= 150 ? LL('胶囊落地时它没有躲，还凑上去闻了闻。这一种向来不怕生。', 'It didn\'t dodge when the capsule landed. It came up and sniffed it. This kind has never been shy.') : (s.rate || 120) >= 90 ? LL('它盯着胶囊看了很久，最后是自己走进去的。', 'It stared at the capsule for a long time. In the end it walked in on its own.') : LL('它让我等了很久。没有受伤的那一只，眼神是不一样的。', 'It kept me waiting a long time. The one that was never hurt has a different look in its eyes.');
      case 'win': return pick(id, k, [LL(`它最倚仗的是${STAT[hi]}，越到后面越看得出来。`, `What it leans on most is its ${STAT[hi]}, and the longer you know it, the more it shows.`), LL(`并肩几场之后确认了：论${STAT[hi]}，它很少输给同等级的对手。`, `A few battles side by side have confirmed it: in ${STAT[hi]}, it rarely loses to anyone of its level.`), LL(`它把胜负押在${STAT[hi]}上，而且很少押错。`, `It stakes everything on its ${STAT[hi]}, and it rarely bets wrong.`)]);
      case 'mv': return m.map((q) => LL(`「${q.name}」：${q.desc || ELN(q.el) + '属性的招式。'}`, `${q.name}: ${q.desc || ELN(q.el) + ' type move.'}`)).join(LL('', ' '));
      case 'evo': return pick(id, k, [LL(`Lv.${s.evo.lv} 前后，光会先从胸口亮起来。再睁开眼时，它已经是${nameOf(s.evo.to)}了。`, `Around Lv.${s.evo.lv}, the light starts in its chest. When it opens its eyes again, it is ${nameOf(s.evo.to)}.`), LL(`长成${nameOf(s.evo.to)}的那一刻很短。它先看了看自己，再回头看你。`, `The moment it became ${nameOf(s.evo.to)} was a short one. It looked at itself first, and then back at you.`), LL(`到了 Lv.${s.evo.lv}，它忽然安静下来。光散去后，站在那里的是${nameOf(s.evo.to)}。`, `At Lv.${s.evo.lv} it suddenly went quiet. When the light cleared, the one standing there was ${nameOf(s.evo.to)}.`)]);
      case 'lv': return pick(id, k, [LL(`Lv.${lvGoal(id)}。它身上已经看不出当初的样子，只有叫它名字时的反应没变。`, `Lv.${lvGoal(id)}. There's nothing left of how it looked back then. Only the way it answers to its name hasn't changed.`), LL(`练到 Lv.${lvGoal(id)} 的那天，它没有庆祝，照常走在你前面半步。`, `The day it reached Lv.${lvGoal(id)}, it didn't celebrate. It walked half a step ahead of you, same as always.`), LL(`Lv.${lvGoal(id)} 了。旧的训练记录装了半个抽屉，它每一页都踩过一脚。`, `Lv.${lvGoal(id)} now. The old training records fill half a drawer, and it has stepped on every page.`)]);
      case 'bond': { const a = G.abilityOf && G.abilityOf({ sp: id }); return a ? LL(`熟了以后，它肯让我看它的特性【${a.name}】：${a.desc}`, `Once we knew each other better, it let me see its Trait, ${a.name}: ${a.desc}`) : pick(id, k, [LL('它睡着时会朝着有人的那一边翻身。', 'In its sleep, it rolls over toward whichever side has someone there.'), LL('摸到第三下，它才肯把眼睛闭上。之后就不许停了。', 'It won\'t close its eyes until the third pat. After that, you\'re not allowed to stop.'), LL('它记得脚步声。你还没进门，它已经坐好了。', 'It remembers footsteps. Before you\'re through the door, it\'s already sitting up straight.')]); }
      case 'strike': { const v = [...new Set((s.learn || []).filter(([, q]) => G.MOVES[q] && G.MOVES[q].pow > 0 && s.el.includes(G.MOVES[q].el)).flatMap(([, q]) => strongVs(G.MOVES[q].el)))]; return v.length ? LL(`面对${els(v)}属性的对手，它会主动上前一步。`, `Against these types, it steps forward on its own: ${els(v)}.`) : LL('挑对了招式，它自己也会愣一下，然后很得意。', 'When you pick just the right move, even it looks startled for a second. Then very pleased with itself.'); }
      case 'watch': { const r = G.BOSS_RULES && G.BOSS_RULES[id]; return r ? LL(`守护者的本领叫【${r.name}】。${r.desc}`, `The Guardian's gift is called ${r.name}. ${r.desc}`) : LL('它的招式没有多余的动作，像是练过很多很多年。', 'There\'s no wasted motion in its moves. It looks like many, many years of practice.'); }
      case 'lum': return pick(id, k, [LL('换了一身颜色，脾气没有变。灯关掉以后，它自己就是灯。', 'New colors, same temper. When the lights go out, it is the light.'), LL('四十只里才有一只。同伴们并不觉得它特别，这一点我很喜欢。', 'Only one in forty has it. The others don\'t think it\'s anything special, and I like that very much.'), LL('辉光来自鳞与羽的最外一层。天生的，学不来，也藏不住。', 'The radiance comes from the outermost layer of scale and feather. It\'s born with it. It can\'t be learned, and it can\'t be hidden.')]);
      default: return '';
    }
  }
  function whereText(id) {
    const I = index(), s = SP(id), K = kindOf(id), out = [];
    if (WHERE[id] || s.where) return WHERE[id] || s.where;
    if (I.boss[id]) { const q = I.boss[id]; return (G.planetUnlocked(q.planet) ? LL(`${q.planet.name} · ${q.name}的守护者`, `Guardian of ${q.name}, ${q.planet.name}`) : LL('一颗还没有抵达的星球的守护者', 'Guardian of a planet you have yet to reach')) + (I.prev[id] ? LL('。收容不了，只能把它托付的幼体养大', '. It can\'t be befriended; raise the young one entrusted to you instead') : ''); }
    if (K === 'young') { const e = Object.keys(I.boss).find((q) => lineOf(q) === lineOf(id)), q = e && I.boss[e]; return q && G.planetUnlocked(q.planet) ? LL(`战胜${q.planet.name}的守护者之后，它会被托付给你`, `Entrusted to you once you defeat the Guardian of ${q.planet.name}`) : LL('一颗还没有抵达的星球，守护者的孩子', 'The child of a Guardian, on a planet you have yet to reach'); }
    if (K === 'legend') return LL('传说星灵。它的线索写在任务日志里', 'A Legendary Lumen. The clues are in your Quest Log');
    for (const w of I.wild[id] || []) out.push(G.planetUnlocked(w.planet) ? LL(`${w.planet.name}·${w.name}${w.hab ? '（' + w.hab.replace('（稀有）', '，稀有') + '）' : ''}`, `${w.planet.name} · ${w.name}${w.hab ? ' (' + w.hab.replace(' (Rare)', ', Rare') + ')' : ''}`) : '');
    const open = out.filter(Boolean), shut = out.length - open.length;
    if (out.length && I.prev[id]) { open.push(LL(`也可以由${nameOf(I.prev[id])}在 Lv.${SP(I.prev[id]).evo.lv} 长成`, `${nameOf(I.prev[id])} also grows into it at Lv.${SP(I.prev[id]).evo.lv}`)); if (open.length === 1) return LL('野生的住在更远的星球；', 'Wild ones live on planets farther out; ') + open[0]; }
    if (out.length) return open.join(LL('；', '; ')) + (shut ? (open.length ? LL('；', '; ') : '') + (open.length ? LL('还有更远的星球', 'and planets farther out') : LL('一颗还没有抵达的星球', 'A planet you have yet to reach')) : '');
    if (K === 'grown') return LL(`由${nameOf(I.prev[id])}在 Lv.${SP(I.prev[id]).evo.lv} 长成`, `${nameOf(I.prev[id])} grows into it at Lv.${SP(I.prev[id]).evo.lv}`);
    if (K === 'trace') return LL('野外没有人见过它。试炼之塔和竞技场里，偶尔有人带着', 'No one has ever seen it in the wild. Now and then, someone in the Trial Tower or the Arena has one along');
    return s.evo ? LL('不在野外出没。旅途中的某个人，会把它交给你', 'Not found in the wild. Someone you meet on your journey will give it to you') : LL('不在野外出没，留意旅途中的故事', 'Not found in the wild. Keep an eye out for stories along the way');
  }
  const TIP = {
    seen: LL('走近野生的它，或在对战里遇上它。', 'Walk up to a wild one, or run into one in a battle.'), hab: LL('在星球上与野生的它交手，每个区域算一处。', 'Battle wild ones on the planets. Each area counts as one habitat.'), full: LL('别出手，一开场就投胶囊。聚光胶囊更有把握。', 'Don\'t attack. Throw a capsule right at the start. A Beam Capsule gives better odds.'),
    mv: LL('忘了的招式可以在「更多玩法 · 特训」里换回来。', 'Forgotten moves can be brought back under More to Do · Training.'), bond: LL('「更多玩法 · 小屋」：把它放进队伍，抚摸、喂食、玩耍。', 'More to Do · Cabin: put it on your team, then pet it, feed it and play with it.'), weak: LL('出招前看技能按钮上的克制提示。', 'Check the matchup hint on the move button before you choose.'),
    strike: LL('挑一个被它克制的对手，用伤害招式。', 'Pick an opponent it\'s strong against, and use a damaging move.'), win: LL('战斗中它至少出场一次，并且最后获胜。', 'It has to come out at least once in the battle, and you have to win.'), lum: LL('约四十只里有一只，稀有栖息点更容易遇到。这一条是附页，不影响写满。', 'About one in forty. Easier to find at rare habitats. This entry is an extra and isn\'t needed for a complete page.'), watch: LL('多撑几个回合，它会换招。', 'Hold out a few more turns, and it will switch moves.'),
  };

  // species whose page is closest to full among those the player has met
  function nearest(n) {
    const x = st(), out = [];
    for (const id in G.SPECIES) {
      if (x.p[id] || !isSeen(id)) continue;
      const g = goalsOf(id).filter((q) => !q.extra), miss = g.filter((q) => !q.done);
      const left = miss.reduce((a, q) => a + 1 - q.now / q.n, 0);
      out.push({ id, miss, left: left + (G.S.caught[id] ? 0 : 0.5) });
    }
    return out.sort((a, b) => a.left - b.left).slice(0, n);
  }

  // =====================================================================
  // titles
  // =====================================================================
  const titleName = (k) => { const r = RANKS.find((q) => q[0] === k); return r ? r[1] : EL_TITLE[k] || ''; };
  const title = () => (G.S && G.S.nt_notes && G.S.nt_notes.title ? titleName(G.S.nt_notes.title) : '');
  function badge(scene) {
    if (!G.ui.layer) return;
    G.ui.removeLayer('nt_title');
    if ((scene || G.sceneName) !== 'ship' || !title()) return;
    css(); G.ui.layer('nt_title').appendChild(el('div', { class: 'nt-badge', text: title(), title: LL('观测手记的称号', 'Field Notes Titles') }));
  }
  function pickTitle(done) {
    const x = st(), body = el('div', { class: 'nt-titles' });
    let m;
    const opt = (k, name, how, have) => el('button', { class: 'card nt-topt' + ((x.title || '') === k ? ' sel' : '') + (have ? '' : ' dim'), disabled: have ? null : true, onclick: () => { x.title = k; G.save(); sfx('click'); m.close(); badge(); done(); } }, [el('b', { text: name }), el('span', { class: 'muted', text: how })]);
    body.appendChild(opt('', LL('不佩戴称号', 'No Title'), LL('只用自己的名字', 'Just your own name'), true));
    RANKS.forEach((r) => body.appendChild(opt(r[0], r[1], r[2], !!x.t[r[0]])));
    index().order.forEach((e) => { if (EL_TITLE[e]) body.appendChild(opt(e, EL_TITLE[e], LL(`写完「${ELN(e)}」之章`, `Finish the ${ELN(e)} Chapter`), !!x.t[e])); });
    m = G.ui.modal({ title: LL('称号', 'Title'), body });
  }

  // =====================================================================
  // the journal screen
  // =====================================================================
  let styled = false;
  function css() {
    if (styled) return; styled = true;
    document.head.appendChild(el('style', { id: 'nt-style', text: `
.nt{display:flex;flex-direction:column;gap:8px;height:478px}
.nt-top{display:flex;align-items:center;gap:10px;font-size:13px;white-space:nowrap}
.nt-top .bar{flex:1}
.nt-tabs{display:flex;gap:3px;flex:none}
.nt-tab{flex:1 1 0;min-width:0;appearance:none;border:0;border-radius:9px 9px 4px 4px;padding:5px 0 5px;cursor:pointer;color:var(--ink);background:color-mix(in srgb,var(--c) 22%,var(--panel));font:16px/1.2 var(--font-display);position:relative}
.nt-tab i{display:block;height:4px;margin:4px 6px 0;border-radius:3px;background:linear-gradient(90deg,var(--c) var(--p),rgba(0,0,0,.45) var(--p))}
.nt-tab:hover{background:color-mix(in srgb,var(--c) 40%,var(--panel))}
.nt-tab.on{background:var(--c);color:var(--space)}
.nt-tab.on i{background:linear-gradient(90deg,#fff var(--p),rgba(0,0,0,.35) var(--p))}
.nt-tab:focus-visible,.nt-row:focus-visible,.nt-ch:focus-visible{outline:3px solid var(--firefly);outline-offset:1px}
.nt-tab b,.nt-row b.dot{position:absolute;top:3px;right:4px;width:8px;height:8px;border-radius:50%;background:var(--firefly);box-shadow:0 0 6px var(--firefly)}
.nt-main{flex:1;min-height:0;display:flex;gap:10px}
.nt-left{flex:none;width:252px;display:flex;flex-direction:column;gap:6px;min-height:0}
.nt-chap{font-size:12px;padding:7px 10px;border-radius:12px;background:color-mix(in srgb,var(--c) 18%,var(--panel));border:1px solid color-mix(in srgb,var(--c) 45%,transparent)}
.nt-chap .bar{margin:5px 0 4px}.nt-chap .bar u{position:absolute;top:0;bottom:0;width:2px;background:rgba(255,255,255,.75)}
.nt-list{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:4px;padding-right:4px}
.nt-row{position:relative;flex:none;display:flex;align-items:center;gap:8px;text-align:left;appearance:none;border:2px solid transparent;border-radius:11px;padding:3px 8px 3px 4px;color:var(--ink);background:var(--raise);cursor:pointer;font:14px/1.3 var(--font-body)}
.nt-row:hover{border-color:color-mix(in srgb,var(--teal) 50%,transparent)}
.nt-row.on{border-color:var(--firefly)}
.nt-row canvas{width:40px!important;height:40px!important;flex:none;border-radius:8px;background:rgba(200,225,255,.16)}
.nt-row .nm{flex:1;min-width:0}.nt-row .nm span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nt-pips{display:flex;gap:3px;margin-top:4px}.nt-pips i{width:12px;height:5px;border-radius:3px;background:rgba(0,0,0,.5)}.nt-pips i.y{background:var(--teal)}.nt-pips i.x{background:transparent;box-shadow:inset 0 0 0 1px #c9a7ff}.nt-pips i.x.y{background:#c9a7ff}
.nt-full{font:12px/1 var(--font-display);color:var(--firefly)}
.nt-page{flex:1;min-width:0;min-height:0;overflow-y:auto;border-radius:6px 14px 14px 6px;padding:12px 16px 12px 26px;color:#3b3325;background:linear-gradient(90deg,#cdbd95 0,#efe5ca 16px,#f6eed8 40px,#f3e9cf);box-shadow:inset 0 0 26px rgba(120,90,30,.25);scrollbar-color:#a08a5a transparent!important}
.nt-hd{display:flex;gap:12px;align-items:flex-start;position:relative}
.nt-pic{flex:none;width:92px;height:92px;border-radius:4px;background:#fffaf0;box-shadow:0 2px 5px rgba(80,60,20,.35);transform:rotate(-2deg);display:flex;align-items:center;justify-content:center}
#ui .nt-hd h3.nt-name{font:24px/1.2 var(--font-display);margin:0 0 3px;color:#3b2f1a}
.nt-where{font-size:13px;line-height:1.5;margin-top:4px;color:#5c4c2c}
.nt-where b{color:#8a5a14}
.nt-stamp{position:absolute;right:0;top:0;padding:5px 9px;border:3px double #b3402f;color:#b3402f;border-radius:8px;font:17px/1.1 var(--font-display);transform:rotate(8deg);opacity:.85}
.nt-g{display:flex;gap:9px;padding:6px 0;border-top:1px dashed #cdbb8d;font-size:13.5px;line-height:1.5}
.nt-g .ck{flex:none;width:18px;height:18px;margin-top:1px;border-radius:50%;border:2px solid #a08a5a;font:700 12px/14px var(--font-body);text-align:center;color:#fff}
.nt-g.y .ck{background:#2f8f7d;border-color:#2f8f7d}.nt-g.x .ck{border-color:#8a63c9}.nt-g.x.y .ck{background:#8a63c9}
.nt-g .tx{flex:1;min-width:0}.nt-g .tx em{font-style:normal;display:block;color:#23594f}.nt-g .tx small{display:block;font-size:12px;color:#7a6840}
.nt-g.y .tx>span{color:#7a6840;font-size:12px}
.nt-g .rt{flex:none;width:86px;text-align:right;font-size:12px;color:#7a5a14}
.nt-g .mb{height:6px;margin-top:4px;border-radius:4px;background:linear-gradient(90deg,#d08a1e var(--p),#d8c9a0 var(--p))}
.nt-doc{margin-top:6px;padding:8px 10px;border-left:4px solid #b3402f;background:rgba(179,64,47,.07);font-size:13.5px;line-height:1.6}
.nt-doc span{color:#8a4a3c;font-size:12px}
.nt-pr{margin-top:6px;padding-top:7px;border-top:1px dashed #cdbb8d;font-size:12px;color:#6b5830;display:flex;align-items:center;gap:8px}
.nt-pr span{flex:1}
.nt-ov{flex:1;min-height:0;overflow-y:auto;padding-right:4px}
.nt-chs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px}
.nt-ch{appearance:none;text-align:left;cursor:pointer;border:1px solid color-mix(in srgb,var(--c) 50%,transparent);border-radius:12px;padding:7px 10px 8px;color:var(--ink);background:color-mix(in srgb,var(--c) 16%,var(--panel));font:12px/1.4 var(--font-body);position:relative}
.nt-ch:hover{background:color-mix(in srgb,var(--c) 30%,var(--panel))}
.nt-ch strong{font:20px/1.2 var(--font-display);color:color-mix(in srgb,var(--c) 70%,#fff)}
.nt-ch .hd{display:flex;justify-content:space-between;align-items:baseline}
.nt-ch .bar{height:7px;margin-top:5px}.nt-ch .fill,.nt-chap .fill{background:var(--c)}
.nt-sec{font:16px/1.3 var(--font-display);color:var(--firefly);margin:11px 0 6px}
.nt-near{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.nt-near .nt-row{align-items:flex-start;font-size:12px}
.nt-near .nm span{white-space:normal}
.nt-badge{position:absolute;left:12px;top:48px;padding:3px 12px;border-radius:999px;font:14px/1.4 var(--font-display);color:#ffe9a8;background:rgba(10,18,44,.82);border:1px solid rgba(255,212,81,.55);pointer-events:none!important}
.nt-titles{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.nt-topt{text-align:left;cursor:pointer;display:flex;flex-direction:column;font:14px/1.4 var(--font-body)}.nt-topt span{font-size:12px}.nt-topt[disabled]{cursor:default}
` }));
  }
  const col = (e) => (G.ELS[e] ? G.ELS[e].color : '#8899bb');
  const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0) + '%';
  const icon = (id, size) => G.ui.monIcon(id, size, known(id) ? {} : { silhouette: true });
  const dotFor = (id) => { const x = st(), g = x.g[id]; if (x.p[id] === 1 || x.l[lineOf(id)[0]] === 1) return true; for (const k in g) if (g[k] === 1) return true; return false; };

  let cur = { tab: 'all', sp: null };
  function open(spId) {
    if (!G.S.started) return null;
    if (spId && SP(spId)) cur = { tab: SP(spId).el[0], sp: spId };
    const x = st();
    reindex();
    quiet = !x.met; evaluate(); quiet = false;
    if (!x.met) { x.met = 1; G.save(); G.emit('flag', { flag: 'nt_met' }); return G.ui.dialog(hello(x), { speaker: DOC, onDone: () => show() }); }
    return show();
  }
  function hello(x) {
    const l = [LL('图鉴只记得它们长什么样。我想知道的是另外一些事。', 'The Codex only remembers what they look like. What I want to know is everything else.'), LL('这本手记里，每一种星灵都有一页。见过它、和它并肩过、看着它长大，每一件都能换来一行字。', 'In these Field Notes, every kind of Lumen has a page. Seeing it, fighting beside it, watching it grow up. Each of those earns you a line of writing.')];
    if (x.old) l.push(LL(`你以前做过的那些，我照着航行记录补上了：${prog.done} 条。该给的稿费一分不少，记得收。`, `I went through the flight log and filled in the things you'd already done: ${prog.done} entries. You'll be paid the full writer's fee for every one, so don't forget to collect.`));
    l.push(LL('不用急着写满。一页一页来，{name}。', 'There\'s no rush to fill it. One page at a time, {name}.'));
    return l;
  }

  function show() {
    css();
    const t0 = performance.now();
    const wrap = el('div', { class: 'nt' }), topBox = el('div', { class: 'nt-top' }), tabs = el('div', { class: 'nt-tabs' }), main = el('div', { class: 'nt-main' });
    wrap.append(topBox, tabs, main);
    const I = index();
    if (cur.tab !== 'all' && !I.els[cur.tab]) cur = { tab: 'all', sp: null };

    const go = (tab, sp) => { cur = { tab, sp: sp || null }; sfx('click'); render(); };
    function head() {
      const n = pending().length;
      topBox.replaceChildren(
        el('span', null, [LL('已写 ', 'Entries '), el('b', { class: 'num', text: prog.done }), LL(` / ${prog.goals} 条`, ` / ${prog.goals}`)]),
        el('div', { class: 'bar' }, [el('div', { class: 'fill', style: { width: pct(prog.done, prog.goals) } })]),
        el('span', null, [LL('满页 ', 'Pages '), el('b', { class: 'num', text: prog.pages }), ` / ${prog.species}`]),
        el('button', { class: 'btn small', text: title() ? LL('称号：', 'Title: ') + title() : LL('称号', 'Title'), onclick: () => pickTitle(head) }),
        el('button', { class: 'btn small primary', text: n ? LL(`收下全部稿费（${n}）`, `Collect All Fees (${n})`) : LL('稿费已收齐', 'All Fees Collected'), disabled: n ? null : true, onclick: () => { claim(); render(); } }),
      );
      const wait = {};
      for (const id in G.SPECIES) if (!wait[SP(id).el[0]] && dotFor(id)) wait[SP(id).el[0]] = 1;
      for (const k in st().e) if (st().e[k] === 1) wait[k.split(':')[0]] = 1;
      const tab = (key, label, c, p) => el('button', { class: 'nt-tab' + (cur.tab === key ? ' on' : ''), style: `--c:${c};--p:${p}`, title: key === 'all' ? LL('总览', 'Overview') : ELN(key) + LL('之章 ', ' Chapter ') + p, onclick: () => { if (cur.tab !== key) go(key); } }, [label, el('i'), wait[key] ? el('b') : null]);
      tabs.replaceChildren(tab('all', LL('总览', 'All'), '#3fe3cf', pct(prog.done, prog.goals)), ...I.order.map((e) => tab(e, ELN(e), col(e), pct(prog.els[e].done, prog.els[e].goals))));
    }
    const pips = (id) => el('div', { class: 'nt-pips' }, goalsOf(id).map((q) => el('i', { class: (q.done || (st().p[id] && !q.extra) ? 'y' : '') + (q.extra ? ' x' : '') })));

    function overview() {
      const box = el('div', { class: 'nt-ov' });
      box.appendChild(el('div', { class: 'nt-chs' }, I.order.map((e) => {
        const c = prog.els[e];
        return el('button', { class: 'nt-ch', style: '--c:' + col(e), onclick: () => go(e) }, [
          el('div', { class: 'hd' }, [el('strong', { text: ELN(e) }), el('span', { class: st().e[e + ':2'] ? 'nt-full' : '', text: st().e[e + ':2'] ? LL('全章完成', 'Complete') : LL(`满页 ${c.pages} / ${c.species}`, `Pages ${c.pages}/${c.species}`) })]),
          el('div', { class: 'muted', text: LL(`已写 ${c.done} / ${c.goals} 条`, `Entries ${c.done} / ${c.goals}`) }),
          el('div', { class: 'bar' }, [el('div', { class: 'fill', style: { width: pct(c.done, c.goals) } })]),
        ]);
      })));
      const near = nearest(6);
      box.appendChild(el('div', { class: 'nt-sec', text: near.length ? LL('快要写满的几页', 'Pages Almost Complete') : LL('还没有遇见过星灵，先去星球上走走吧', 'You haven\'t met any Lumens yet. Go for a walk on a planet first') }));
      box.appendChild(el('div', { class: 'nt-near' }, near.map((q) => el('button', { class: 'nt-row', onclick: () => go(SP(q.id).el[0], q.id) }, [
        icon(q.id, 40), el('div', { class: 'nm' }, [el('b', { text: SP(q.id).name }), el('span', { class: 'muted', text: LL('还差：', 'To do: ') + q.miss.slice(0, 2).map((g) => g.t + (g.n > 1 ? ` ${g.now}/${g.n}` : '')).join(LL('；', '; ')) + (q.miss.length > 2 ? LL(` 等 ${q.miss.length} 条`, ` and ${q.miss.length - 2} more`) : '') })]),
      ]))));
      main.replaceChildren(box);
    }

    function chapter() {
      const e = cur.tab, ids = I.els[e], c = prog.els[e], x = st();
      if (!cur.sp || !ids.includes(cur.sp)) cur.sp = ids.find((id) => dotFor(id)) || ids.find((id) => isSeen(id) && !x.p[id]) || ids[0];
      const next = CHAPTER.findIndex((h, i) => !x.e[e + ':' + i]), bound = c.species >= EL_MIN;
      const chap = el('div', { class: 'nt-chap', style: '--c:' + col(e) }, [
        el('div', null, [el('b', { text: ELN(e) + LL('之章', ' Chapter') }), LL(` ${c.done} / ${c.goals} 条 · 满 ${c.pages} / ${c.species} 页`, ` ${c.done} / ${c.goals} entries · ${c.pages} / ${c.species} pages`)]),
        el('div', { class: 'bar' }, [el('div', { class: 'fill', style: { width: pct(c.done, c.goals) } }), el('u', { style: 'left:33.3%' }), el('u', { style: 'left:66.6%' })]),
        el('div', { class: 'muted', text: !bound ? LL('这一章还在装订，暂时没有整章奖励。', 'This chapter is still being bound. No chapter rewards for now.') : next < 0 ? LL('全章写完。称号「', 'The whole chapter is written. The title "') + (EL_TITLE[e] || '') + LL('」归你。', '" is yours.') : LL(`写到 ${Math.ceil(c.goals * CHAPTER[next].at)} 条：${rewardText(CHAPTER[next].reward)}${next === 2 && EL_TITLE[e] ? '、称号「' + EL_TITLE[e] + '」' : ''}`, `At ${Math.ceil(c.goals * CHAPTER[next].at)} entries: ${rewardText(CHAPTER[next].reward)}${next === 2 && EL_TITLE[e] ? ', and the title "' + EL_TITLE[e] + '"' : ''}`) }),
      ]);
      const list = el('div', { class: 'nt-list' });
      const rows = {};
      ids.forEach((id) => {
        rows[id] = el('button', { class: 'nt-row' + (id === cur.sp ? ' on' : ''), onclick: () => { if (cur.sp === id) return; rows[cur.sp].classList.remove('on'); cur.sp = id; rows[id].classList.add('on'); sfx('click'); page.replaceChildren(...sheet(id)); page.scrollTop = 0; } }, [
          icon(id, 40), el('div', { class: 'nm' }, [el('span', { text: nameOf(id) }), pips(id)]),
          x.p[id] ? el('span', { class: 'nt-full', text: LL('满页', 'Full') }) : null, dotFor(id) ? el('b', { class: 'dot' }) : null,
        ]);
        list.appendChild(rows[id]);
      });
      const page = el('div', { class: 'nt-page' }, sheet(cur.sp));
      main.replaceChildren(el('div', { class: 'nt-left' }, [chap, list]), page);
      setTimeout(() => { const r = rows[cur.sp]; if (r && r.isConnected) list.scrollTop = Math.max(0, r.offsetTop - list.firstChild.offsetTop - 110); }, 0); // measured once the modal is on the page
    }

    // one species' page
    function sheet(id) {
      const x = st(), s = SP(id), goals = goalsOf(id), full = x.p[id], line = lineOf(id), root = line[0], n = pending(id).length, core = goals.filter((q) => !q.extra);
      const out = [el('div', { class: 'nt-hd' }, [
        el('div', { class: 'nt-pic' }, [icon(id, 84)]),
        el('div', { style: 'flex:1;min-width:0' }, [
          el('h3', { class: 'nt-name', text: nameOf(id) }), el('div', null, s.el.map((e) => G.ui.elChip(e))),
          el('div', { class: 'nt-where' }, [el('b', { text: LL('去哪里找  ', 'Where: ') }), whereText(id) + LL('。', '.')]),
        ]),
        full ? el('div', { class: 'nt-stamp', text: LL('满页', 'Complete') }) : null,
      ])];
      out.push(el('div', { style: 'height:8px' }));
      goals.forEach((q) => {
        const done = q.done || (full && !q.extra);
        out.push(el('div', { class: 'nt-g' + (done ? ' y' : '') + (q.extra ? ' x' : '') }, [
          el('div', { class: 'ck', text: done ? '✓' : '' }),
          el('div', { class: 'tx' }, [el('span', { text: (q.extra ? LL('附页 · ', 'Extra · ') : '') + q.t }), done ? el('em', { text: fact(id, q.k) }) : TIP[q.k] ? el('small', { text: TIP[q.k] }) : null]),
          el('div', { class: 'rt' }, [done ? el('span', { text: q.done === 1 ? LL('可收 ', 'Claim ') + rewardText(goalReward(id, q.k)).split(LL('、', ', '))[0] : LL('已记下', 'Noted') }) : [el('div', { text: q.n > 1 ? `${q.now} / ${q.n}` : LL('未完成', 'Not yet') }), el('div', { class: 'mb', style: '--p:' + pct(q.now, q.n) }), el('div', { text: rewardText(goalReward(id, q.k)).split(LL('、', ', '))[0] })]]),
        ]));
      });
      if (x.l[root]) out.push(el('div', { class: 'nt-doc' }, [el('span', { text: DOC + LL('的批注', '\'s note') }), el('div', { text: LINE_NOTE[line.length > 1 ? root.replace(/[a-z]$/, '') : root] || LINE_NOTE[root] || LL('这一家的几页都写满了。放在一起读，能看出它们在互相照看。', 'Every page of this family is complete. Read them side by side, and you can see them looking after one another.') })]));
      else if (full && line.length === 1 && LINE_NOTE[root]) out.push(el('div', { class: 'nt-doc' }, [el('span', { text: DOC + LL('的批注', '\'s note') }), el('div', { text: LINE_NOTE[root] })]));
      const lineTxt = line.length > 1 ? LL(`　同族 ${line.filter((q) => x.p[q]).length} / ${line.length} 页，全部写满：${rewardText(LINE)}，以及${DOC}的批注`, ` · Family pages ${line.filter((q) => x.p[q]).length} / ${line.length}, complete them all for ${rewardText(LINE)} and a note from ${DOC}`) : '';
      out.push(el('div', { class: 'nt-pr' }, [
        el('span', { text: LL(`写满这一页（${core.filter((q) => q.done || full).length} / ${core.length}）：${rewardText(PAGE[tierOf(id)])}${lineTxt}`, `Complete this page (${core.filter((q) => q.done || full).length} / ${core.length}): ${rewardText(PAGE[tierOf(id)])}${lineTxt}`) }),
        n ? el('button', { class: 'btn small primary', text: LL(`收下稿费（${n}）`, `Collect Fees (${n})`), onclick: () => { claim(id); render(); } }) : null,
      ]));
      return out;
    }
    function render() { prog = progress(); head(); if (cur.tab === 'all') overview(); else chapter(); }
    render();
    const m = G.ui.modal({ title: LL('观测手记', 'Field Notes'), body: wrap, wide: true });
    G.notes.openMs = performance.now() - t0;
    return m;
  }

  // =====================================================================
  // entries: ship, extras menu, codex (when js/panels.js offers G.codexExt), quest log
  // =====================================================================
  // reading stand with the open journal, left of the storage terminal in the lab
  function drawStand(c, t, hover) {
    c.save(); c.translate(212, 452); c.lineJoin = c.lineCap = 'round';
    c.fillStyle = 'rgba(8,6,20,0.35)'; c.beginPath(); c.ellipse(0, 0, 30, 7, 0, 0, 7); c.fill();
    const wood = c.createLinearGradient(-8, 0, 8, 0); wood.addColorStop(0, '#6b4326'); wood.addColorStop(0.5, '#9a663a'); wood.addColorStop(1, '#53331d');
    c.strokeStyle = '#2b1a10'; c.lineWidth = 1.6;
    c.fillStyle = wood; c.beginPath(); c.moveTo(-20, 0); c.quadraticCurveTo(-6, -4, -4.5, -12); c.lineTo(-4, -44); c.lineTo(4, -44); c.lineTo(4.5, -12); c.quadraticCurveTo(6, -4, 20, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#d6a13a'; c.beginPath(); c.ellipse(0, -28, 6, 2.6, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = wood; c.beginPath(); c.moveTo(-29, -42); c.lineTo(29, -42); c.lineTo(25, -60); c.lineTo(-25, -60); c.closePath(); c.fill(); c.stroke();
    const glow = 0.35 + 0.2 * Math.sin(t * 2) + (hover ? 0.3 : 0), g = c.createRadialGradient(0, -58, 2, 0, -58, 44);
    g.addColorStop(0, `rgba(255,226,140,${glow})`); g.addColorStop(1, 'rgba(255,226,140,0)'); c.fillStyle = g; c.fillRect(-46, -102, 92, 88);
    for (const s of [-1, 1]) {
      c.fillStyle = '#1f5c5a'; c.beginPath(); c.moveTo(0, -44); c.lineTo(s * 26, -46); c.lineTo(s * 23, -64); c.lineTo(0, -61); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = s < 0 ? '#f6edd2' : '#fff7e0'; c.beginPath(); c.moveTo(0, -46); c.quadraticCurveTo(s * 12, -52, s * 23, -48); c.lineTo(s * 20.5, -65); c.quadraticCurveTo(s * 11, -69, 0, -63); c.closePath(); c.fill(); c.stroke();
    }
    c.lineWidth = 1; c.strokeStyle = 'rgba(80,60,30,0.55)';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-18 + i * 0.6, -51 - i * 3.4); c.lineTo(-5, -50.6 - i * 3.4); c.stroke(); }
    c.strokeStyle = '#2f8f7d'; c.beginPath(); c.arc(11, -57, 4.4, 0.4, 5.6); c.moveTo(8, -52); c.lineTo(15, -51.4); c.stroke(); // a half-finished sketch
    c.fillStyle = '#b3402f'; c.beginPath(); c.moveTo(1, -46); c.lineTo(5, -46); c.lineTo(5, -33); c.lineTo(3, -36); c.lineTo(1, -33); c.closePath(); c.fill();
    for (let i = 0; i < 3; i++) { const a = t * 0.7 + i * 2.1; c.fillStyle = `rgba(255,236,150,${0.5 + 0.4 * Math.sin(t * 3 + i)})`; c.beginPath(); c.arc(Math.cos(a) * 24, -70 + Math.sin(a * 1.3) * 9, 1.6, 0, 7); c.fill(); }
    c.restore();
  }
  G.shipExt = G.shipExt || [];
  G.shipExt.push((room) => {
    if (room !== 'lab' || !G.S.started) return null;
    const met = G.S.nt_notes && G.S.nt_notes.met;
    return [{ id: 'nt_stand', x: 212, y: 452, hw: 30, h: 74, label: LL('观测手记', 'Field Notes'), mark: !met ? '!' : unclaimed ? LL('稿费 ', 'Fees ') + unclaimed : null, draw: drawStand, onClick: () => open() }];
  });
  G.addExtra({ id: 'notes', label: LL('手记', 'Notes'), open: () => open() });
  // js/panels.js may call every entry with the species shown (or nothing for the codex itself): {label, open(spId)}
  G.codexExt = G.codexExt || [];
  G.codexExt.push({ id: 'notes', label: LL('观测手记', 'Field Notes'), open: (spId) => open(spId) });

  const P = () => (prog && G.S.nt_notes ? prog : (prog = progress()));
  const Q = (id, t, goal, value, reward, req, desc) => { const q = { id: 'nt_' + id, tag: LL('手记', 'Notes'), title: t, goal, value, reward, req }; Object.defineProperty(q, 'desc', { enumerable: true, get: typeof desc === 'function' ? desc : () => desc }); G.quests.add(q); };
  const hint = () => { const q = nearest(1)[0]; return q ? LL(`离写满最近的一页是「${SP(q.id).name}」，还差：${q.miss.map((g) => g.t).slice(0, 2).join('；')}${q.miss.length > 2 ? '等' : ''}。`, `The page closest to completion is ${SP(q.id).name}. Still to do: ${q.miss.map((g) => g.t).slice(0, 2).join('; ')}${q.miss.length > 2 ? '; and more' : ''}.`) : LL('先去星球上，多认识几种星灵吧。', 'Go out to the planets and get to know a few more kinds of Lumen first.'); };
  Q('open', LL('空白的手记', 'The Blank Notes'), 1, () => (G.S.nt_notes && G.S.nt_notes.met ? 1 : 0), { coins: 200, items: { capsule: 3 } }, ['m_firstcatch'], LL('苏萤博士在研究室的书架旁摆了一本手记，每一种星灵都有一页。去翻开它。', 'Dr. Lucerne has put out a set of Field Notes by the bookshelf in the Lab, with a page for every kind of Lumen. Go and open it.'));
  Q('g20', LL('最初的二十行', 'The First Twenty Lines'), 20, () => P().done, { coins: 400, items: { capsule2: 2 } }, ['nt_open'], () => LL('在观测手记里写下 20 条观测。', 'Write 20 entries in the Field Notes. ') + hint());
  Q('page', LL('写满一页', 'One Full Page'), 1, () => P().pages, { coins: 500, items: { notes: 1 } }, ['nt_open'], () => LL('把任意一种星灵的手记写满。', 'Complete the page of any one kind of Lumen. ') + hint());
  Q('g100', LL('一百行', 'A Hundred Lines'), 100, () => P().done, { coins: 1200, items: { notes: 2, capsule2: 3 } }, ['nt_g20'], () => LL('在观测手记里写下 100 条观测。', 'Write 100 entries in the Field Notes. ') + hint());
  Q('p10', LL('十页手记', 'Ten Pages'), 10, () => P().pages, { coins: 1500, items: { capsule3: 2 } }, ['nt_page'], () => LL('写满 10 种星灵的手记。', 'Complete the pages of 10 kinds of Lumen. ') + hint());
  Q('chap', LL('第一章', 'Chapter One'), 1, () => Object.keys(st().e).filter((k) => /:2$/.test(k)).length, { coins: 3000, items: { remint: 2, capsule3: 3 } }, ['nt_p10'], LL('写完任意一种属性的整章观测，换一个独有的称号。', 'Write every entry in the chapter of any one element and earn a title of its own.'));
  Q('g400', LL('四百行', 'Four Hundred Lines'), 400, () => P().done, { coins: 3000, items: { capsule3: 4 } }, ['nt_g100'], () => LL('在观测手记里写下 400 条观测。', 'Write 400 entries in the Field Notes. ') + hint());
  Q('p50', LL('半部博物志', 'Half a Natural History'), 50, () => P().pages, { coins: 5000, items: { capsule3: 5, notes: 5 } }, ['nt_p10'], () => LL('写满 50 种星灵的手记。', 'Complete the pages of 50 kinds of Lumen. ') + hint());
  Q('all', LL('萤火号博物志', 'The Firefly\'s Natural History'), 1, () => { const p = P(); return p.species && p.pages >= p.species ? 1 : 0; }, { coins: 20000, items: { capsule3: 10, remint: 5 } }, ['nt_p50'], () => LL(`写满手记的每一页（现在 ${P().pages} / ${P().species}）。最后一页，博士想和你一起写。`, `Complete every page of the Field Notes (now ${P().pages} / ${P().species}). The Doctor would like to write the last page with you.`));

  G.notes = {
    open, title, goalsOf, whereText, fact, evaluate, claim, nearest, progress: () => progress(), pending: () => pending().length,
    addWhere(id, text) { WHERE[id] = text; }, addFact(id, k, text) { (FACT[id] = FACT[id] || {})[k] = text; }, addLineNote(k, text) { LINE_NOTE[k] = text; },
  };
})();
