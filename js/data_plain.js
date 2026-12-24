// 普 (plain) element: neither strong nor weak against anything. The common creatures of landing zones,
// so a new pilot's first fights are fair whichever starter they picked.
(function () {
  const G = window.G;
  G.addMoves([
    { id: 'plain_headbutt', name: '顶撞', el: 'plain', cat: 'phys', pow: 60, acc: 100, pp: 25, desc: '低头用力顶过去。', fx: [] },
    { id: 'plain_swift', name: '流星步', el: 'plain', cat: 'spec', pow: 55, acc: 0, pp: 20, desc: '画出一串光点，必定命中。', fx: [] },
    { id: 'plain_rally', name: '鼓劲', el: 'plain', cat: 'stat', pow: 0, acc: 0, pp: 15, desc: '给自己打气，攻击和速度提升。', fx: [{ k: 'stage', stat: 'atk', n: 1, to: 'self' }, { k: 'stage', stat: 'spe', n: 1, to: 'self' }] },
    { id: 'plain_tumble', name: '翻滚冲撞', el: 'plain', cat: 'phys', pow: 80, acc: 95, pp: 15, desc: '团成一团撞向对手，自己也会受到一点反冲。', fx: [{ k: 'recoil', pct: 20 }] },
    { id: 'plain_echo', name: '回声', el: 'plain', cat: 'spec', pow: 70, acc: 100, pp: 15, desc: '把叫声叠成一道声浪。', fx: [] },
    { id: 'plain_lullaby', name: '摇篮曲', el: 'plain', cat: 'stat', pow: 0, acc: 75, pp: 10, desc: '哼起轻柔的调子，让对手沉睡。', fx: [{ k: 'status', s: 'sleep', to: 'foe' }] },
    { id: 'plain_flurry', name: '连环扑', el: 'plain', cat: 'phys', pow: 25, acc: 95, pp: 20, desc: '连续扑击 2 到 4 次。', fx: [{ k: 'multi', min: 2, max: 4 }] },
    { id: 'plain_burst', name: '全力一击', el: 'plain', cat: 'phys', pow: 100, acc: 90, pp: 10, desc: '把全身力气集中在一击上。', fx: [] },
    { id: 'plain_chorus', name: '大合唱', el: 'plain', cat: 'spec', pow: 95, acc: 95, pp: 10, desc: '嘹亮的歌声震得对手发懵，有时让对手畏缩。', fx: [{ k: 'flinch', ch: 20 }] },
  ]);
  G.addSpecies([
    { id: 'plain_1a', name: '跃跃鼠', el: ['plain'], base: { hp: 55, atk: 50, def: 48, spa: 42, spd: 48, spe: 57 }, evo: { to: 'plain_1b', lv: 14 }, rate: 220, expY: 62,
      learn: [[1, 'c_tackle'], [1, 'c_growl'], [5, 'c_quick'], [8, 'plain_headbutt'], [11, 'plain_rally'], [15, 'plain_flurry'], [19, 'plain_tumble'], [24, 'c_rest']],
      desc: '降落区最常见的星灵，总是直立着张望。云白的小爪一蹬，就蹦出三个身长。',
      look: { body: 'quad', c1: '#f1e3c4', c2: '#c9a877', c3: '#ff9d6e', ears: 'long', tail: 'short', horn: 0, wings: 'none', pattern: 'belly', eyes: 'big', aura: 'none', scale: 1 } },
    { id: 'plain_1b', name: '疾跃兔', el: ['plain'], base: { hp: 75, atk: 72, def: 64, spa: 55, spd: 62, spe: 82 }, evo: { to: 'plain_1c', lv: 32 }, rate: 140, expY: 130,
      learn: [[1, 'c_tackle'], [1, 'c_quick'], [8, 'plain_headbutt'], [11, 'plain_rally'], [15, 'plain_flurry'], [19, 'plain_tumble'], [24, 'c_rest'], [28, 'c_guardbreak'], [33, 'plain_burst']],
      desc: '后腿又长又有力，一跳能越过半艘登陆艇。颈间的云絮围领跑起来会呼呼鼓起。',
      look: { body: 'quad', c1: '#ecd9b0', c2: '#b98d55', c3: '#ff8a55', ears: 'long', tail: 'long', horn: 0, wings: 'none', pattern: 'stripes', eyes: 'big', aura: 'dust', scale: 1 } },
    { id: 'plain_1c', name: '云鬃跃王', el: ['plain'], base: { hp: 100, atk: 110, def: 86, spa: 65, spd: 86, spe: 108 }, evo: null, rate: 60, expY: 205,
      learn: [[1, 'c_quick'], [1, 'plain_headbutt'], [11, 'plain_rally'], [15, 'plain_flurry'], [19, 'plain_tumble'], [24, 'c_rest'], [28, 'c_guardbreak'], [33, 'plain_burst'], [40, 'c_slam'], [46, 'plain_chorus']],
      desc: '靠粗壮的后腿和长尾稳稳站立，黑色弯角向后飞扬。它一跃落地，云鬃便如浪翻卷。',
      look: { body: 'quad', c1: '#e8d2a2', c2: '#a87a44', c3: '#ff7a3d', ears: 'long', tail: 'long', horn: 1, wings: 'none', pattern: 'stripes', eyes: 'sharp', aura: 'wind', scale: 1 } },
    { id: 'plain_2a', name: '啾哨', el: ['plain'], base: { hp: 45, atk: 40, def: 42, spa: 62, spd: 55, spe: 61 }, evo: { to: 'plain_2b', lv: 18 }, rate: 200, expY: 64,
      learn: [[1, 'c_scratch'], [1, 'c_glare'], [6, 'plain_swift'], [10, 'c_focus'], [14, 'plain_lullaby'], [18, 'plain_echo'], [23, 'c_rest']],
      desc: '圆滚滚的小鸟，黄色喉囊一鼓就吹出口哨声，用来和同伴打招呼。',
      look: { body: 'bird', c1: '#d9d2c3', c2: '#8f8676', c3: '#ffd34d', ears: 'none', tail: 'short', horn: 0, wings: 'small', pattern: 'belly', eyes: 'dot', aura: 'none', scale: 1 } },
    { id: 'plain_2b', name: '鸣筝雀', el: ['plain'], base: { hp: 72, atk: 60, def: 65, spa: 100, spd: 85, spe: 88 }, evo: null, rate: 90, expY: 170,
      learn: [[1, 'c_scratch'], [1, 'plain_swift'], [10, 'c_focus'], [14, 'plain_lullaby'], [18, 'plain_echo'], [23, 'c_rest'], [28, 'c_glare'], [34, 'plain_chorus']],
      desc: '身形修长，两条弯弯的尾羽像一架小竖琴。滑翔时稳如风筝，一路带起清亮的哨音。',
      look: { body: 'bird', c1: '#e4dccb', c2: '#7d7464', c3: '#ffc21f', ears: 'antenna', tail: 'long', horn: 0, wings: 'big', pattern: 'spots', eyes: 'big', aura: 'star', scale: 1 } },
  ]);
})();
