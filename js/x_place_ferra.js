// 锈环站 side story 「外出」 and the wiring puzzle 「接灯」 (turn the tiles until every lamp has power). Needs js/x_place_kit.js.
//   s 0 meet 沈榫 (ferra_1) · 1 wire the switch box (ferra_2) · 2 put the ticket into the gate machine (ferra_1) ·
//     3 the register in the vault (ferra_3) · 4 tell her · 5 finished
(function () {
  'use strict';
  const G = window.G, K = G.placeKit, { d } = K, ID = 'ferra', INK = K.INK;
  G.ITEMS.pl_wick = { name: '备用灯芯', kind: 'pp', desc: '走廊灯的备用灯芯，还存着六十年前的电。补满全部技能的使用次数。' };
  const HER = '老学徒 沈榫';
  const POS = { her: [668, 512], gate: [764, 518], box: [396, 410], book: [404, 512] };

  const drawHer = K.person({ skin: '#eebf98', hair: '#d2d6dc', c1: '#4a7396', c2: '#2a4664', pants: '#38465c', shoe: '#3a3038',
    mid(c) { d.line(c, [0, -39, 0, -13], '#a8c4dc', 1.2); d.rr(c, 2, -34, 6, 6, 1); d.ink(c, '#e8a03a', 0.9); d.line(c, [-11, -20, 11, -20], '#7a4a2c', 2.6); },
    hand(c) { c.save(); c.translate(14, -26); c.rotate(-0.3); d.rr(c, -3, -9, 13, 9, 1.4); d.ink(c, '#ffe9b0', 1.1); d.line(c, [4, -8, 4, -1], '#c86a4a', 1); c.restore(); },
    hat(c, t, y) { d.line(c, [-10, y - 6, 10, y - 6], INK, 5); d.line(c, [-10, y - 6, 10, y - 6], '#6b4a34', 3); for (const s of [-1, 1]) { d.circ(c, s * 4.4, y - 7, 3.8); d.ink(c, '#7fd8d0', 1.3); } } });
  const drawGate = (on) => (c, t) => { // the ticket machine at the gate
    d.shade(c, 18); d.rr(c, -15, -52, 30, 52, 5); d.ink(c, d.lin(c, -15, -50, 15, 0, '#a9b6c4', '#54637a'), 1.6); d.rr(c, -10, -46, 20, 13, 2.5); d.ink(c, on ? '#1f5a52' : '#23283a', 1.2);
    if (on) { d.glow(c, 0, -40, 24, '120,255,200', 0.4); d.text(c, '请验票', 0, -39.4, { size: 6, b: 1, col: '#a8ffd8' }); } d.rr(c, -8, -26, 16, 4, 1.5); d.ink(c, '#1a1c2a', 1); d.circ(c, 0, -13, 3.6); d.ink(c, on && t % 1.4 < 0.8 ? '#7affc0' : '#8a4a4a', 1.1); };
  const drawBox = (on) => (c, t) => { d.shade(c, 17); d.rr(c, -17, -46, 34, 44, 3); d.ink(c, d.lin(c, -17, -46, 17, 0, '#d89a4a', '#7a4a26'), 1.6); d.rr(c, -12, -41, 24, 30, 2); d.ink(c, '#2a2636', 1.2); [['#ff7a5a', -6], ['#ffd36a', 0], ['#7affc0', 6]].forEach(([col, x], i) => { d.line(c, [x, -38, x + (i - 1) * 3, -26, x, -14], col, 1.6); }); d.circ(c, 0, -50, 3.4); d.ink(c, on || t % 1 < 0.5 ? '#ffe27a' : '#6a5a3a', 1.1); if (on) d.glow(c, 0, -50, 20, '255,220,120', 0.6); };
  const drawBook = (c, t) => { d.shade(c, 18); d.rr(c, -4, -24, 8, 24, 2); d.ink(c, '#5a6478', 1.3); d.poly(c, [-20, -28, 20, -28, 15, -40, -15, -40]); d.ink(c, '#7a889c', 1.4); d.poly(c, [-14, -30, -1, -29, -1, -38, -12, -39]); d.ink(c, '#f4ead0', 1); d.poly(c, [14, -30, 1, -29, 1, -38, 12, -39]); d.ink(c, '#efe2c0', 1); for (const y of [-36, -34, -32]) { d.line(c, [-11, y, -3, y + 0.4], '#8a7a5a', 0.7); d.line(c, [3, y + 0.4, 11, y], '#8a7a5a', 0.7); } d.glow(c, 0, -35, 24, '255,225,150', 0.25 + 0.08 * Math.sin(t * 2)); };

  // ---------- 接灯: a tree of wires over COLS x ROWS tiles; every tile has been turned, one tap turns it by a quarter ----------
  // a tile is a bit mask of its open sides: 1 up, 2 right, 4 down, 8 left
  const COLS = 7, ROWS = 4, S = 68, X0 = (K.W - COLS * S) / 2, Y0 = (K.H - ROWS * S) / 2, SIDE = [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0]], SRC = 7;
  const turn = (m) => ((m << 1) | (m >> 3)) & 15, back = (b) => ((b << 2) | (b >> 2)) & 15;
  const bits = (m) => SIDE.filter(([b]) => m & b).length;
  function lit(tiles) { // indices that have power, starting at SRC
    const on = new Set([SRC]), line = [SRC];
    while (line.length) { const i = line.pop(), x = i % COLS, y = Math.floor(i / COLS); for (const [b, dx, dy] of SIDE) { const u = x + dx, v = y + dy, j = v * COLS + u; if ((tiles[i].m & b) && u >= 0 && u < COLS && v >= 0 && v < ROWS && (tiles[j].m & back(b)) && !on.has(j)) { on.add(j); line.push(j); } } }
    return on;
  }
  function make() {
    const tiles = Array.from({ length: COLS * ROWS }, () => ({ m: 0, a: 0 })), seen = new Set([SRC]), open = [SRC];
    while (open.length) { // grow a random tree; preferring the newest tile gives long winding wires
      const k = Math.random() < 0.7 ? open.length - 1 : G.randInt(0, open.length - 1), i = open[k], x = i % COLS, y = Math.floor(i / COLS);
      const next = bits(tiles[i].m) >= 3 ? [] : SIDE.filter(([, dx, dy]) => x + dx >= 0 && x + dx < COLS && y + dy >= 0 && y + dy < ROWS && !seen.has((y + dy) * COLS + x + dx));
      if (!next.length) { open.splice(k, 1); continue; }
      const [b, dx, dy] = G.pick(next), j = (y + dy) * COLS + x + dx; tiles[i].m |= b; tiles[j].m |= back(b); seen.add(j); open.push(j);
    }
    let need = 0; tiles.forEach((q) => { const goal = q.m, n = G.randInt(0, 3); for (let i = 0; i < n; i++) q.m = turn(q.m); let k = 0, m = q.m; while (m !== goal) { m = turn(m); k++; } q.k = k; need += k; });
    if (lit(tiles).size === tiles.length) return make();
    return { tiles, need, taps: 0, on: lit(tiles), done: 0 };
  }
  const PRIZE = [null, { coins: 160 }, { coins: 220, item: 'ore_gear' }, { coins: 280, item: 'pl_wick' }];
  const wire = (onPass) => K.board({
    id: ID, title: '接灯', how: '点一块线路板，它就转四分之一圈。让每一块都接上左边的电源，走廊的灯就全亮了。', prize: PRIZE, pass: 1, onPass, start: make,
    status: (r) => `通电 ${r.on.size} / ${r.tiles.length}　转了 ${r.taps} 下（这一面最少要 ${r.need} 下）`,
    tick(r, dt) { r.tiles.forEach((q) => { q.a = Math.max(0, q.a - dt * 7); }); if (r.done && (r.done += dt) > 1.8) { const over = r.taps - r.need, tier = over <= 8 ? 3 : over <= 24 ? 2 : 1; r.end(tier, ['', '灯全亮了！', '灯全亮了，线走得挺利落。', '灯全亮了，几乎没走一步弯路！'][tier]); } },
    down(r, x, y) { const u = Math.floor((x - X0) / S), v = Math.floor((y - Y0) / S); if (r.done || u < 0 || u >= COLS || v < 0 || v >= ROWS) return; const q = r.tiles[v * COLS + u]; q.m = turn(q.m); q.a = 1; r.taps++; const n = r.on.size; r.on = lit(r.tiles); K.sfx('click'); if (r.on.size > n) K.snd('note', r.on.size % 5); if (r.on.size === r.tiles.length) { r.done = 0.01; K.snd('chime'); } },
    draw(c, r, t) {
      c.fillStyle = d.lin(c, 0, 0, 0, K.H, '#3a3246', '#1f1b2c'); c.fillRect(0, 0, K.W, K.H); for (const p of [[14, 14], [706, 14], [14, 306], [706, 306]]) { d.circ(c, p[0], p[1], 5); d.ink(c, '#8a8698', 1.4); }
      d.rr(c, X0 - 74, Y0 + S + 12, 62, 44, 8); d.ink(c, '#d89a4a', 2); d.text(c, '电源', X0 - 43, Y0 + S + 34, { size: 15, b: 1, col: '#2a1a10' }); d.line(c, [X0 - 12, Y0 + S * 1.5, X0 + 4, Y0 + S * 1.5], '#ffe27a', 7);
      r.tiles.forEach((q, i) => {
        const x = X0 + (i % COLS) * S + S / 2, y = Y0 + Math.floor(i / COLS) * S + S / 2, on = r.on.has(i), col = on ? '#ffe27a' : '#6d7a92'; c.save(); c.translate(x, y);
        d.rr(c, -S / 2 + 2, -S / 2 + 2, S - 4, S - 4, 7); c.fillStyle = on ? '#4a4030' : '#2c2a3c'; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 1.2; c.stroke();
        c.save(); c.rotate(-q.a * Math.PI / 2); for (const [b, dx, dy] of SIDE) if (q.m & b) { d.line(c, [0, 0, dx * (S / 2 - 3), dy * (S / 2 - 3)], INK, 12); d.line(c, [0, 0, dx * (S / 2 - 3), dy * (S / 2 - 3)], col, 7); } c.restore();
        if (i === SRC) { d.rr(c, -9, -9, 18, 18, 4); d.ink(c, '#d89a4a', 1.6); } else if (bits(q.m) === 1) { if (on) d.glow(c, 0, 0, 34, '255,220,120', 0.7); d.circ(c, 0, 0, 13); d.ink(c, on ? '#fff3b8' : '#454b60', 2); d.line(c, [-5, 3, -2, -4, 2, 4, 5, -3], on ? '#e08a2a' : '#7a849c', 1.6); } else { d.circ(c, 0, 0, 5); c.fillStyle = col; c.fill(); }
        c.restore();
      });
    },
  });

  // ---------- story ----------
  function talk() {
    const s = K.step(ID);
    if (s === 0) return K.say([`${HER}|你是坐船来的？……真好，还有船肯停这一站。`, '她手里捏着半张船票，边角磨得发白，字还看得清：锈环站，末班，一人。', `${HER}|六十年前撤站，船票只剩一张。姜师傅把它塞给我，说他还有个炉子没关。`, `${HER}|那年我十六，会焊两种缝。我拿着票就跑了，连头也没回。`, `${HER}|这张票不是我的。我坐了人家的位子，坐了六十年。今天我来退票。`, `${HER}|检票机在那儿，没电了。线路都在铸造厅的配电箱里，我眼睛花了，你替我接一接？`], () => K.go(ID, 1));
    if (s === 1) return K.say([`${HER}|配电箱在传送铸造厅，过了铁水桥就是，黄色的。`, `${HER}|别怕接错。姜师傅说过，线这个东西，接错了它不亮，又不咬人。`]);
    if (s === 2) return K.say([`${HER}|灯亮了！……这机器亮起来，还是那个德行，先闪两下。`, `${HER}|票你拿着，你替我塞进去。我手抖。`]);
    if (s === 3) return K.say([`${HER}|外出登记？那是千钥深库的本子，谁出门都得在上头写一笔。`, `${HER}|我没写过。那天哪有工夫写。`]);
    if (s === 4) return finish();
    return K.say([G.pick([`${HER}|我把左边那段走廊的灯换了一遍。它们认得我，先暗一下，再亮。`, `${HER}|铆三说这儿没有活干。没有活干？你看看那条焊缝，谁焊的，歪成这样。……哦，是我焊的。`, `${HER}|配电箱每天都要松几根线，这站老了，跟我一样。你有空就去拧一拧。`])]);
  }
  const box = () => (K.step(ID) === 1 ? wire(() => { K.go(ID, 2); K.say(['走廊尽头传来一声很轻的「嘀」。隔着两道门，检票机醒了。', '（回泊环长廊，把票塞进检票机。）']); }) : wire());
  const gate = () => {
    const s = K.step(ID); if (s < 2) return K.say(['屏幕是黑的。投票口擦得很亮，像是有谁一直在替它擦。']);
    if (s !== 2) return K.say([s === 3 ? '屏幕上还是那行字：「请查外出登记，三号库。」' : '屏幕上亮着一行小字：「今日到站：一人。」']);
    K.sfx('open'); K.say(['检票机|嘀。末班船票，一人。核验中……', '检票机|此票已使用。乘客已安全抵达。不予退还。', `${HER}|不是退钱。我是说，这个位子不该是我的。`, '检票机|位子没有登记错误。', '检票机|另有未办结事项一件，与该乘客有关。请查外出登记，三号库。', `${HER}|……未办结？`, '（去千钥深库，找外出登记簿。）'], () => K.go(ID, 3));
  };
  const book = () => {
    if (K.step(ID) !== 3) return K.say(['登记簿翻到最后一页。空着的地方，都留给还没回来的人。']);
    K.sfx('open'); K.say(['厚厚一本。撤站那天只用了一页，两千多个名字，每一个后头都盖着同一个章：「撤离」。', '你一行一行往下找。最后一行不是盖章，是手写的，焊工的字，一笔一划都很用力：', '「学徒沈榫。外出。」', '「走廊给她留灯。——姜渡」', '……', '别人都是撤离，只有她，是外出。', '他没有把位子让给谁。他只是替一个小孩，写了张出门条。', '灯为什么六十年没关，你好像又明白了一点。', '（回泊环长廊，告诉沈榫。）'], () => K.go(ID, 4));
  };
  const finish = () => K.say([`${HER}|查着了？欠多少，我带够了。`, `${G.S.name}|没有欠。登记簿上别人都写着撤离。您那一行，写的是外出。`, `${G.S.name}|后头还有一句：走廊给她留灯。`, '她站了很久。头顶那盏灯先暗了一下，又亮起来，比旁边的都亮。', `${HER}|外出……`, `${HER}|我十六岁出的门。这老头，也不写一句几点以前回来。`, '她把那半张票折好，放回胸口的兜里，走到检票机前，按了一下铃。', '检票机|学徒沈榫，外出归来。未办结事项：零。', `${HER}|行了，姜师傅，我回来了。哪条缝要焊？`], () => { G.addItem('pl_wick', 2); K.go(ID, 5); K.sfx('win'); G.ui.toast('得到 备用灯芯×2。以后可以去铸造厅的配电箱接灯。', 3600); });

  K.log(ID, '外出', ['锈环站·泊环长廊：来了一位拿着旧船票的老人。去和她说说话。', '去传送铸造厅，把黄色配电箱的线路接通。', '检票机醒了。回泊环长廊，替沈榫把船票塞进去。', '去千钥深库，翻一翻外出登记簿。', '回泊环长廊，把登记簿上的那一行告诉沈榫。', '走廊的灯，等到了一个外出的人。'], { coins: 1300, items: { battery: 1 } }, ['m_boss_pyra']);

  G.worldExt.push((pid, aid) => {
    if (pid !== ID || !G.S.started) return [];
    const s = K.step(ID), out = [];
    if (aid === 'ferra_1') out.push(K.ent('f_her', ...POS.her, 24, 74, HER, s === 0 || s === 4 ? '!' : null, drawHer, talk), K.ent('f_gate', ...POS.gate, 18, 56, '检票机', s === 2 ? '!' : null, drawGate(s >= 2), gate));
    if (aid === 'ferra_2' && s >= 1) out.push(K.ent('f_box', ...POS.box, 20, 54, '配电箱', s === 1 ? '!' : null, drawBox(s >= 2), box));
    if (aid === 'ferra_3' && s >= 3) out.push(K.ent('f_book', ...POS.book, 22, 44, '外出登记簿', s === 3 ? '?' : null, drawBook, book));
    return out;
  });
})();
