// 普 (plain) element: neither strong nor weak against anything. The common creatures of landing zones,
// so a new pilot's first fights are fair whichever starter they picked.
(function () {
  const G = window.G;
  G.addMoves([
    { id: 'plain_headbutt', name: LL('顶撞', 'Butt Heads'), el: 'plain', cat: 'phys', pow: 60, acc: 100, pp: 25, desc: LL('低头用力顶过去。', 'Lowers its head and shoves with all its weight.'), fx: [] },
    { id: 'plain_swift', name: LL('流星步', 'Shooting Step'), el: 'plain', cat: 'spec', pow: 55, acc: 0, pp: 20, desc: LL('画出一串光点，必定命中。', 'Traces a string of light points. Never misses.'), fx: [] },
    { id: 'plain_rally', name: LL('鼓劲', 'Pep Up'), el: 'plain', cat: 'stat', pow: 0, acc: 0, pp: 15, desc: LL('给自己打气，攻击和速度提升。', 'Cheers itself on, raising its Attack and Speed.'), fx: [{ k: 'stage', stat: 'atk', n: 1, to: 'self' }, { k: 'stage', stat: 'spe', n: 1, to: 'self' }] },
    { id: 'plain_tumble', name: LL('翻滚冲撞', 'Tumble Crash'), el: 'plain', cat: 'phys', pow: 80, acc: 95, pp: 15, desc: LL('团成一团撞向对手，自己也会受到一点反冲。', 'Rolls into a ball and slams the target. The user takes a little recoil.'), fx: [{ k: 'recoil', pct: 20 }] },
    { id: 'plain_echo', name: LL('回声', 'Echo Call'), el: 'plain', cat: 'spec', pow: 70, acc: 100, pp: 15, desc: LL('把叫声叠成一道声浪。', 'Stacks its cries into a single wave of sound.'), fx: [] },
    { id: 'plain_lullaby', name: LL('摇篮曲', 'Cradle Song'), el: 'plain', cat: 'stat', pow: 0, acc: 75, pp: 10, desc: LL('哼起轻柔的调子，让对手沉睡。', 'Hums a soft tune that puts the target to sleep.'), fx: [{ k: 'status', s: 'sleep', to: 'foe' }] },
    { id: 'plain_flurry', name: LL('连环扑', 'Pounce Chain'), el: 'plain', cat: 'phys', pow: 25, acc: 95, pp: 20, desc: LL('连续扑击 2 到 4 次。', 'Pounces 2 to 4 times in a row.'), fx: [{ k: 'multi', min: 2, max: 4 }] },
    { id: 'plain_burst', name: LL('全力一击', 'All-In Blow'), el: 'plain', cat: 'phys', pow: 100, acc: 90, pp: 10, desc: LL('把全身力气集中在一击上。', 'Puts the strength of its whole body into one blow.'), fx: [] },
    { id: 'plain_chorus', name: LL('大合唱', 'Grand Chorus'), el: 'plain', cat: 'spec', pow: 95, acc: 95, pp: 10, desc: LL('嘹亮的歌声震得对手发懵，有时让对手畏缩。', 'A ringing song that leaves the target dazed. Sometimes makes it flinch.'), fx: [{ k: 'flinch', ch: 20 }] },
  ]);
  G.addSpecies([
    { id: 'plain_1a', name: LL('跃跃鼠', 'Boundling'), el: ['plain'], base: { hp: 55, atk: 50, def: 48, spa: 42, spd: 48, spe: 57 }, evo: { to: 'plain_1b', lv: 14 }, rate: 220, expY: 62,
      learn: [[1, 'c_tackle'], [1, 'c_growl'], [5, 'c_quick'], [8, 'plain_headbutt'], [11, 'plain_rally'], [15, 'plain_flurry'], [19, 'plain_tumble'], [24, 'c_rest']],
      desc: LL('降落区最常见的星灵，总是直立着张望。云白的小爪一蹬，就蹦出三个身长。', 'The most common Lumen around the landing zones, always sitting upright to look about. One kick of its cloud-white paws carries it three body lengths.'),
      look: { body: 'quad', c1: '#f1e3c4', c2: '#c9a877', c3: '#ff9d6e', ears: 'long', tail: 'short', horn: 0, wings: 'none', pattern: 'belly', eyes: 'big', aura: 'none', scale: 1 } },
    { id: 'plain_1b', name: LL('疾跃兔', 'Boundhare'), el: ['plain'], base: { hp: 75, atk: 72, def: 64, spa: 55, spd: 62, spe: 82 }, evo: { to: 'plain_1c', lv: 32 }, rate: 140, expY: 130,
      learn: [[1, 'c_tackle'], [1, 'c_quick'], [8, 'plain_headbutt'], [11, 'plain_rally'], [15, 'plain_flurry'], [19, 'plain_tumble'], [24, 'c_rest'], [28, 'c_guardbreak'], [33, 'plain_burst']],
      desc: LL('后腿又长又有力，一跳能越过半艘登陆艇。颈间的云絮围领跑起来会呼呼鼓起。', 'Its hind legs are long and strong; one leap clears half a landing craft. The cloudy ruff at its neck billows when it runs.'),
      look: { body: 'quad', c1: '#ecd9b0', c2: '#b98d55', c3: '#ff8a55', ears: 'long', tail: 'long', horn: 0, wings: 'none', pattern: 'stripes', eyes: 'big', aura: 'dust', scale: 1 } },
    { id: 'plain_1c', name: LL('云鬃跃王', 'Boundmane'), el: ['plain'], base: { hp: 100, atk: 110, def: 86, spa: 65, spd: 86, spe: 108 }, evo: null, rate: 60, expY: 205,
      learn: [[1, 'c_quick'], [1, 'plain_headbutt'], [11, 'plain_rally'], [15, 'plain_flurry'], [19, 'plain_tumble'], [24, 'c_rest'], [28, 'c_guardbreak'], [33, 'plain_burst'], [40, 'c_slam'], [46, 'plain_chorus']],
      desc: LL('靠粗壮的后腿和长尾稳稳站立，黑色弯角向后飞扬。它一跃落地，云鬃便如浪翻卷。', 'It stands steady on thick hind legs and a long tail, black horns sweeping back. When it lands from a leap, its cloud mane rolls like surf.'),
      look: { body: 'quad', c1: '#e8d2a2', c2: '#a87a44', c3: '#ff7a3d', ears: 'long', tail: 'long', horn: 1, wings: 'none', pattern: 'stripes', eyes: 'sharp', aura: 'wind', scale: 1 } },
    { id: 'plain_2a', name: LL('啾哨', 'Whistern'), el: ['plain'], base: { hp: 45, atk: 40, def: 42, spa: 62, spd: 55, spe: 61 }, evo: { to: 'plain_2b', lv: 18 }, rate: 200, expY: 64,
      learn: [[1, 'c_scratch'], [1, 'c_glare'], [6, 'plain_swift'], [10, 'c_focus'], [14, 'plain_lullaby'], [18, 'plain_echo'], [23, 'c_rest']],
      desc: LL('圆滚滚的小鸟，黄色喉囊一鼓就吹出口哨声，用来和同伴打招呼。', 'A round little bird. It puffs up its yellow throat pouch and whistles to greet its friends.'),
      look: { body: 'bird', c1: '#d9d2c3', c2: '#8f8676', c3: '#ffd34d', ears: 'none', tail: 'short', horn: 0, wings: 'small', pattern: 'belly', eyes: 'dot', aura: 'none', scale: 1 } },
    { id: 'plain_2b', name: LL('鸣筝雀', 'Zithern'), el: ['plain'], base: { hp: 72, atk: 60, def: 65, spa: 100, spd: 85, spe: 88 }, evo: null, rate: 90, expY: 170,
      learn: [[1, 'c_scratch'], [1, 'plain_swift'], [10, 'c_focus'], [14, 'plain_lullaby'], [18, 'plain_echo'], [23, 'c_rest'], [28, 'c_glare'], [34, 'plain_chorus']],
      desc: LL('身形修长，两条弯弯的尾羽像一架小竖琴。滑翔时稳如风筝，一路带起清亮的哨音。', 'Slender, with two curved tail feathers like a small harp. It glides as steady as a kite and trails a clear whistle all the way.'),
      look: { body: 'bird', c1: '#e4dccb', c2: '#7d7464', c3: '#ffc21f', ears: 'antenna', tail: 'long', horn: 0, wings: 'big', pattern: 'spots', eyes: 'big', aura: 'star', scale: 1 } },
  ]);
})();
