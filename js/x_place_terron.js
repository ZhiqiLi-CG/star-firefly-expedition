// 嶙峋星 side story 「第十三碗」 and the weighing puzzle 「挑盐石」 (one of nine stones is hollow; a balance, three weighings).
// Needs js/x_place_kit.js.
//   s 0 meet 老笸 (terron_1) · 1 the row of bowls (terron_2) · 2 tell him (terron_1) · 3 wait by the bowls (terron_2) ·
//     4 find the salt stone (terron_1) · 5 set the table (terron_3) · 6 finished
(function () {
  'use strict';
  const G = window.G, K = G.placeKit, { d } = K, ID = 'terron', INK = K.INK;
  G.ITEMS.pl_stonesoup = { name: '第十三碗汤', kind: 'heal', heal: 180, desc: '赭石营的大锅汤，盐放得正好。恢复 180 点体力。' };
  const COOK = '伙夫 老笸', BOSS = '勘探队长 岩姐';
  const POS = { cook: [460, 352], pile: [716, 560], bowls: [572, 504], table: [628, 560] };

  const drawCook = K.person({ w: 1.2, skin: '#d99c6e', hair: '#6a5a52', beard: '#cfc6bc', bald: 1, c1: '#efe4cc', c2: '#b8a07c', pants: '#6a5038', shoe: '#4a3426',
    mid(c) { d.rr(c, -10, -28, 20, 16, 3); d.ink(c, '#a85a3a', 1.2); d.rr(c, -5, -24, 10, 6, 1.5); d.ink(c, '#c0704a', 0.9); },
    hand(c, t) { d.ell(c, 16, -25, 8, 3); d.ink(c, '#8a8f9c', 1.2); c.beginPath(); c.arc(16, -25, 8, 0, Math.PI); c.closePath(); d.ink(c, '#a9b0be', 1.2); const s = Math.sin(t * 2) * 2; c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(16, -30); c.quadraticCurveTo(16 + s, -35, 16, -40); c.stroke(); },
    hat(c, t, y) { d.rr(c, -9.6, y - 10, 19.2, 6, 2); d.ink(c, '#f6f1e6', 1.3); d.ell(c, 0, y - 13, 11, 6); d.ink(c, '#ffffff', 1.3); } });
  const bowl = (c, x, y, full) => { c.beginPath(); c.moveTo(x - 8, y - 6); c.quadraticCurveTo(x - 6, y + 1, x, y + 1); c.quadraticCurveTo(x + 6, y + 1, x + 8, y - 6); c.closePath(); d.ink(c, '#c98a5a', 1.2); d.ell(c, x, y - 6, 8, 2.6); d.ink(c, full ? '#e8a04a' : '#7a4e34', 1.1); };
  const drawBowls = (n) => (c, t) => { d.shade(c, 26); for (let i = 0; i < n; i++) bowl(c, -20 + i * 20, -(i % 2) * 5, i === n - 1); };
  const drawPile = (c) => { d.shade(c, 26); for (const [x, y, r, col] of [[-15, -7, 10, '#b98a5e'], [13, -7, 11, '#a57a52'], [0, -8, 11, '#c99c6e'], [-7, -20, 9, '#b48660'], [8, -20, 9, '#c4966a'], [1, -31, 7, '#b98a5e']]) { d.ell(c, x, y, r, r * 0.78); d.ink(c, col, 1.3); d.line(c, [x - r * 0.5, y - r * 0.3, x, y - r * 0.5], 'rgba(255,240,210,0.6)', 1.3); } };
  const drawTable = (set) => (c, t) => { d.shade(c, 30); d.rr(c, -27, -13, 54, 13, 5); d.ink(c, d.lin(c, 0, -13, 0, 0, '#b7b0c4', '#6a6480'), 1.5); d.ell(c, 0, -13, 27, 6.4); d.ink(c, '#cfc9d8', 1.4); if (set) { bowl(c, -10, -12, true); bowl(c, 10, -12, true); d.glow(c, 0, -16, 34, '255,200,120', 0.35 + 0.1 * Math.sin(t * 2)); } };

  // ---------- 挑盐石 ----------
  // stone.p: 0 on the ground, 1 left pan, 2 right pan. The hollow one is lighter by less than a hand can feel.
  const PRIZE = [null, { coins: 180 }, { coins: 250, item: 'ore_rock' }, { coins: 320, item: 'pl_stonesoup' }], WEIGH = 3;
  const spot = (r, i) => { // where stone i lies: on the ground in a row, or on its pan in rows of five
    const q = r.st[i]; if (!q.p) return { x: 96 + i * 66, y: 284 };
    const l = r.st.filter((v) => v.p === q.p), k = l.indexOf(q), row = Math.floor(k / 5), n = Math.min(5, l.length - row * 5);
    return { x: (q.p === 1 ? 250 : 470) + (k % 5 - (n - 1) / 2) * 30, y: 184 + (q.p === 1 ? -1 : 1) * r.tilt * 34 - row * 26 };
  };
  const weigh = (r) => {
    if (r.left <= 0) return; const L = r.st.filter((q) => q.p === 1), R = r.st.filter((q) => q.p === 2); if (!L.length || !R.length) { r.note = '两边都得放上石头，才称得出来。'; K.sfx('error'); return; }
    const sum = (l) => l.reduce((n, q) => n + (q.hollow ? 9 : 10), 0), a = sum(L), b = sum(R); r.left--; r.goal = a === b ? 0 : a > b ? -1 : 1;
    const nm = (l) => l.map((q) => q.n).join(' '); r.log.push(`${nm(L)}  ${a === b ? '＝' : a > b ? '重于' : '轻于'}  ${nm(R)}`); K.snd('knock');
    r.note = L.length !== R.length ? '两边块数不一样，多的那边当然重。下回放一样多。' : a === b ? '平的。空心的不在盘子上。' : '翘起来的那一边轻，空心的就在那边。';
  };
  const sift = (onPass) => K.board({
    id: ID, title: '挑盐石', how: '九块石头，只有一块是空心的，里头藏着盐，比别的轻一点点。点石头放上左盘、右盘、再放回地上；天平只能用三次。', prize: PRIZE, pass: 1, onPass,
    start: () => { const h = G.randInt(0, 8); return { st: Array.from({ length: 9 }, (_, i) => ({ n: i + 1, p: 0, hollow: i === h })), left: WEIGH, tilt: 0, goal: 0, log: [], note: '', pick: false }; },
    status: (r) => (r.pick ? '点一下你认定的那块石头，把它敲开。' : `天平还能用 ${r.left} 次。${r.note || '点石头：左盘 → 右盘 → 地上。'}`),
    buttons: [['称一称', weigh], ['敲开一块', (r) => { r.pick = !r.pick; }]],
    tick(r, dt) { r.tilt += (r.goal - r.tilt) * Math.min(1, dt * 5); if (r.won != null && (r.wait -= dt) <= 0) { const used = WEIGH - r.left; r.end(r.won ? (used <= 2 ? 3 : 2) : 0, r.won ? `「咔」，空心的！雪白的盐。只称了 ${used} 次。` : '实心的，震得手麻。空心的是另一块。'); } },
    down(r, x, y) {
      if (r.won != null) return; let best = -1, bd = 34; r.st.forEach((q, i) => { const s = spot(r, i), e = Math.hypot(s.x - x, s.y - 10 - y); if (e < bd) { bd = e; best = i; } }); if (best < 0) return;
      const q = r.st[best]; if (r.pick) { r.won = q.hollow; r.hit = best; r.wait = 1; K.snd('crack'); return; } q.p = (q.p + 1) % 3; r.goal = 0; r.note = ''; K.sfx('click');
    },
    draw(c, r, t) {
      c.fillStyle = d.lin(c, 0, 0, 0, K.H, '#f0c890', '#a8683e'); c.fillRect(0, 0, K.W, K.H); d.ell(c, 360, 300, 400, 40); c.fillStyle = '#8a5434'; c.fill();
      const a = r.tilt * 34, by = 92; d.poly(c, [340, 236, 380, 236, 366, by, 354, by]); d.ink(c, '#7a4a30', 2); d.line(c, [250, by - a, 470, by + a], INK, 11); d.line(c, [250, by - a, 470, by + a], '#c98a4a', 7); d.circ(c, 360, by, 9); d.ink(c, '#ffd36a', 2);
      for (const [x, dy] of [[250, -a], [470, a]]) { d.line(c, [x, by + dy, x - 74, 184 + dy], INK, 2); d.line(c, [x, by + dy, x + 74, 184 + dy], INK, 2); d.ell(c, x, 190 + dy, 82, 12); d.ink(c, '#d9b070', 2); }
      r.st.forEach((q, i) => { const s = spot(r, i), broke = r.hit === i; c.save(); c.translate(s.x, s.y); d.ell(c, 0, -10, 15, 12.6); d.ink(c, i % 2 ? '#b8a48c' : '#a8957e', 1.8); d.line(c, [-8, -15, -2, -19], 'rgba(255,255,255,0.6)', 2); if (broke) { d.ell(c, 0, -10, 8, 6.4); d.ink(c, q.hollow ? '#ffffff' : '#8a765e', 1.4); if (q.hollow) d.glow(c, 0, -10, 34, '255,255,230', 0.8); } else d.text(c, String(q.n), 0, -9, { size: 13, b: 1, col: '#2a1c14' }); if (r.pick && !broke && r.won == null) { d.ell(c, 0, -10, 19, 16); c.strokeStyle = '#fff3b0'; c.lineWidth = 2; c.stroke(); } c.restore(); });
      d.text(c, '左', 250, 222, { size: 13, b: 1, col: '#4a2a18' }); d.text(c, '右', 470, 222, { size: 13, b: 1, col: '#4a2a18' }); r.log.forEach((s, i) => d.text(c, `${i + 1}. ${s}`, 18, 24 + i * 22, { size: 13, b: 1, col: '#3a2014', align: 'left' }));
    },
  });

  // ---------- story ----------
  function talk() {
    const s = K.step(ID);
    if (s === 0) return K.say([`${COOK}|十二个人，十二只碗，我盛了三年汤，闭着眼也不会错。`, `${COOK}|这个月，天天少一碗。汤少了，碗也少了。`, `${COOK}|大伙都说是小砾。我问他，他说「我偷你汤？我还怕咸呢」。这话伤人，可是像真的。`, `${COOK}|今天早上我留了心，地上滴了一路汤，往回声峡谷去了。我这锅离不得人，你替我走一趟？`], () => K.go(ID, 1));
    if (s === 1) return K.say([`${COOK}|往回声峡谷去的。闻着味儿走就行，我汤里放了两把野葱。`]);
    if (s === 2) return K.say([`${COOK}|排成一排？一口没动？`, `${COOK}|绳结是什么样的？……双股，往里再绕一道？`, '他张了张嘴，往营地那头看了一眼，又低头去搅锅。', `${COOK}|勘探队里打这种结的，只有一个人。她天天跟我吵：不挖完没汤喝，不挖完没汤喝。`, `${COOK}|你别去问她，她准不认。今天我多盛一碗，第十三碗。你端去放在那排碗边上，等着。`], () => K.go(ID, 3));
    if (s === 3) return K.say([`${COOK}|去吧，端稳了。她来了你别笑她。`]);
    if (s === 4) return K.menu(COOK, '「盐石？后头那堆就是，岩姐背回来的，九块长得一个样。我那架天平借你，老了，一天只肯动三回。」', [['挑盐石', () => sift(found)], ['等一下']]);
    if (s === 5) return K.say([`${COOK}|两碗都盛好了，一碗你的，一碗它的。裂层遗迹，巨像脚边。`, `${COOK}|盐别放多。上了年纪的，都该吃淡点。`]);
    return K.say([G.pick([`${COOK}|现在每天十三碗。岩姐说浪费，说完自己端着就走了。`, `${COOK}|小砾现在得意了，逢人就说：不是我偷的吧！`, `${COOK}|今早碗送回来，碗底压着一小块亮晶晶的石头。它还给饭钱呢。`])]);
  }
  const row = () => {
    const s = K.step(ID);
    if (s === 1) { K.sfx('open'); return K.say(['石柱底下，碗排成一排，整整齐齐。汤都干了，一口也没有动过。', '碗沿朝着同一个方向：裂层遗迹的门。', '每只碗底下都垫着一片石头，免得放歪。最新的那只旁边，落着半截勘探绳，打着一个很特别的结。', '偷汤的人不喝汤。偷汤的人，是在请谁喝。', '（回赭石营，把绳结说给老笸听。）'], () => K.go(ID, 2)); }
    if (s === 3) { K.sfx('open'); return K.say(['你把第十三碗放在那排碗的末尾，坐到石柱后面去。', '太阳斜下来的时候，有人来了。脚步很快，走到跟前，又慢下来。', `${BOSS}|……怎么已经有一碗了？`, `${BOSS}|出来。我看见你的靴子了。`, `${BOSS}|别跟营里说。星星亮不亮，我不管。墙上那些画，我也就是挖的时候顺便看两眼。`, `${BOSS}|最后那一幅，画的是一桌饭。一个大家伙，一圈小人，都坐着。后来小人没了，就剩它一个站在那儿，站了几千年。`, `${BOSS}|……我手底下的人，干完活都得有口热汤。它干的活，比谁都重。`, `${G.S.name}|那怎么放在这儿？它在里头，看不见的。`, `${BOSS}|我一个挖墙的，进去跟它说什么？「你好，喝汤」？`, '她把绳子绕在手上，绕了一圈，又一圈。原来最凶的人，走到门口，也会不好意思。', `${BOSS}|画上那桌饭，中间有块石头，敲开了是盐，客人先尝盐，再动筷子。我背了九块回去，分不出哪块是空心的。`, `${BOSS}|你要是有闲工夫，就去挑挑。没闲工夫就算了。……尽量有。`], () => K.go(ID, 4)); }
    return K.say([s > 5 ? '石柱底下只剩一排圆圆的印子。碗都收回去了，汤现在直接送到桌上。' : '一排碗，朝着裂层遗迹的门。']);
  };
  const found = () => { K.go(ID, 5); K.say(['石头里头是空的，结着一层雪白的盐，像下过一场很小的雪。', `${COOK}|就是它！端上，都端上，趁热！`, '（去裂层遗迹，把汤摆到岩脊巨像脚边的平石头上。）']); };
  const pile = () => sift(K.step(ID) === 4 ? found : null);
  const table = () => {
    if (K.step(ID) !== 5) return K.say([G.pick(['碗是空的，擦得很干净。石桌上多了几粒渣子。', '石桌是温的。它手里那颗星，正好照着这一块。'])]);
    K.sfx('open'); K.say(['巨像脚边有一块平石头，一人来宽，边上磨得很光滑，像是很多人坐过。', '你把两碗汤摆上去，盐石放在中间。', '岩姐站在门口，抱着胳膊，说她只是来量尺寸的。', `${BOSS}|……喂。`, `${BOSS}|那个。喝汤。`, '很久没有动静。然后地面轻轻地震了一下，灰从高处簌簌地落。它举着星星的那只手，往下低了一点点。', '光照到碗里，凉了的汤又冒起热气来。', '石壁深处传来一个很慢很慢的声音，像在一笔一划地刻字：', '「某年。某日。有客。」', '「……两位。」', `${BOSS}|谁跟你两位，我量完尺寸就走。`, '她在石头边上坐下来，端起了自己那碗。'], () => { G.addItem('pl_stonesoup', 3); K.go(ID, 6); K.sfx('win'); G.ui.toast('得到 第十三碗汤×3。以后可以去赭石营的石头堆挑盐石。', 3600); });
  };

  K.log(ID, '第十三碗', ['嶙峋星·赭石营：伙夫老笸的汤，天天少一碗。去和他说说话。', '顺着汤的味道，去回声峡谷找找少掉的碗。', '回赭石营，把那个特别的绳结说给老笸听。', '端着第十三碗汤，去回声峡谷的碗边等人。', '在赭石营的石头堆里，用天平挑出空心的那块盐石。', '去裂层遗迹，把汤摆到岩脊巨像脚边的平石头上。', '赭石营现在每天盛十三碗汤。'], { coins: 1900, items: { potion2: 3, revive: 1 } }, ['m_boss_volta']);

  G.worldExt.push((pid, aid) => {
    if (pid !== ID || !G.S.started) return [];
    const s = K.step(ID), out = [];
    if (aid === 'terron_1') { out.push(K.ent('t_cook', ...POS.cook, 25, 74, COOK, s === 0 || s === 2 || s === 4 ? '!' : null, drawCook, talk)); if (s >= 4) out.push(K.ent('t_pile', ...POS.pile, 26, 40, '石头堆', null, drawPile, pile)); }
    if (aid === 'terron_2' && s >= 1) out.push(K.ent('t_bowls', ...POS.bowls, 28, 22, s > 5 ? null : '一排碗', s === 1 ? '?' : s === 3 ? '!' : null, s > 5 ? (c) => { for (let i = 0; i < 3; i++) { d.ell(c, -20 + i * 20, -3, 7, 2.6); c.strokeStyle = 'rgba(60,30,20,0.5)'; c.lineWidth = 1.4; c.stroke(); } } : drawBowls(3), row));
    if (aid === 'terron_3' && s >= 5) out.push(K.ent('t_table', ...POS.table, 28, 22, '平石头', s === 5 ? '!' : null, drawTable(s > 5), table));
    return out;
  });
})();
