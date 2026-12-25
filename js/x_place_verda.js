// 翠原星 side story 「咸露水」 and the dew-catching activity 「接露」 (timing). Needs js/x_place_kit.js.
//   s 0 meet 谷雨 (verda_1) · 1 catch a cup of dew with her · 2 the bowl of leaves (verda_2) · 3 the old footprint (verda_3) ·
//     4 tell her · 5 finished
(function () {
  'use strict';
  const G = window.G, K = G.placeKit, { d } = K, ID = 'verda', TAU = Math.PI * 2;
  G.ITEMS.pl_dewtea = { name: '咸露茶', kind: 'heal', heal: 70, desc: '谷雨用带一点海味的露水煮的茶。恢复 70 点体力。' };
  const HER = '采露人 谷雨', BUG = () => G.SPECIES.moss_2a.name;
  const POS = { her: [628, 486], bowl: [428, 408], pool: [470, 526] };

  const drawHer = K.person({ skin: '#f6cfa8', hair: '#4a3a2c', hairBack: 1, c1: '#8fc46a', c2: '#4c8a4a', pants: '#e8dcc0', shoe: '#7a5a3a',
    mid(c) { d.line(c, [-8, -38, 9, -18], '#e8dcc0', 2.4); },
    hand(c, t) { d.rr(c, 7, -24, 12, 12, 3); d.ink(c, '#d8b070', 1.2); d.line(c, [8, -20, 18, -20], '#8a6236', 1); d.circ(c, 13, -25 + Math.sin(t * 2), 2.2); d.ink(c, '#c8f4ff', 1); },
    hat(c, t, y) { d.ell(c, 0, y - 5, 17, 4.6); d.ink(c, '#e8cf8a', 1.3); d.ell(c, 0, y - 8, 9, 6); d.ink(c, '#f2dfa4', 1.3); d.line(c, [-8, y - 6, 8, y - 6], '#5f9a4c', 2.2); } });
  function drawBowl(c, t) { // four broad leaves grown together into a bowl, always full
    d.shade(c, 20);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * 26, -4, s * 23, -20); c.quadraticCurveTo(s * 10, -16, 0, 0); d.ink(c, s < 0 ? '#6fb84f' : '#5aa244', 1.3); }
    d.ell(c, 0, -15, 19, 6); d.ink(c, '#3f7f3a', 1.3); d.ell(c, 0, -15, 16, 4.4); c.fillStyle = '#a8ecff'; c.fill(); d.ell(c, -5 + Math.sin(t), -16, 5, 1.3); c.fillStyle = 'rgba(255,255,255,0.8)'; c.fill();
    d.glow(c, 0, -15, 22, '150,240,255', 0.35);
  }
  function drawPool(c, t) { // a footprint as wide as a table, with the last of the sea in it
    d.ell(c, 0, -8, 36, 12); d.ink(c, '#5a6a44', 1.4); d.ell(c, 0, -7, 30, 9); c.fillStyle = d.lin(c, -30, 0, 30, 0, '#2f7fb8', '#59c3d8'); c.fill();
    for (let i = 0; i < 3; i++) { const q = (t * 0.3 + i / 3) % 1; c.globalAlpha = 0.7 * (1 - q); d.ell(c, 6, -7, 5 + q * 22, 1.6 + q * 6.4); c.strokeStyle = '#eafcff'; c.lineWidth = 1; c.stroke(); } c.globalAlpha = 1;
    for (const p of [[-31, -13], [-24, 1], [26, 1], [33, -10]]) { d.circ(c, p[0], p[1], 1.8); c.fillStyle = '#ffffff'; c.fill(); } // salt
  }

  // ---------- 接露: tap a drop when it hangs full, just before it falls ----------
  const LEAF = [0, 1, 2, 3, 4].map((i) => ({ x: 104 + i * 128, y: 96 + (i % 2) * 34 })), TOTAL = 14, FULL = 0.78;
  const PRIZE = [null, { coins: 60 }, { coins: 100, item: 'potion' }, { coins: 150, item: 'pl_dewtea' }];
  const dew = (onPass) => K.board({
    id: ID, title: '接露', how: '露珠会在叶尖慢慢长大。等它撑满、开始发亮的那一下，点它；点早了只有半滴，晚了就掉进土里。', prize: PRIZE, pass: 1, onPass,
    start: () => ({ drops: [null, null, null, null, null], next: 0.4, made: 0, full: 0, half: 0, puff: [] }),
    status: (r) => `满滴 ${r.full}　半滴 ${r.half}　还有 ${TOTAL - r.made} 滴没长出来`,
    tick(r, dt) {
      r.next -= dt;
      if (r.next <= 0 && r.made < TOTAL) { const free = r.drops.map((q, i) => (q ? -1 : i)).filter((i) => i >= 0); if (free.length > 1) { r.drops[G.pick(free)] = { k: 0, v: 1 / G.rand(1.7, 2.8) }; r.made++; r.next = G.rand(0.55, 1.05); } else r.next = 0.2; }
      r.drops.forEach((q, i) => { if (!q) return; q.k += q.v * dt; if (q.k > 1.12) { r.puff.push({ x: LEAF[i].x, y: 262, t: 0, s: '掉了', col: '#9fb0c8' }); r.drops[i] = null; } });
      r.puff.forEach((p) => { p.t += dt; }); r.puff = r.puff.filter((p) => p.t < 0.9);
      if (r.made >= TOTAL && r.drops.every((q) => !q)) { const n = r.full + r.half * 0.4, tier = n >= 10 ? 3 : n >= 6 ? 2 : n >= 2 ? 1 : 0; r.end(tier, ['竹筒底还没湿……', '小半筒，够泡一杯。', '大半筒！', '满满一筒，一滴没糟蹋！'][tier]); }
    },
    down(r, x, y) {
      const i = LEAF.findIndex((l, n) => r.drops[n] && Math.hypot(x - l.x, y - l.y - 34) < 46); if (i < 0) return;
      const ok = r.drops[i].k >= FULL; r.drops[i] = null; if (ok) r.full++; else r.half++;
      K.snd(ok ? 'chime' : 'plop'); r.puff.push({ x: LEAF[i].x, y: LEAF[i].y + 30, t: 0, s: ok ? '满滴！' : '早了', col: ok ? '#fff0a0' : '#b8dcff' });
    },
    draw(c, r, t) {
      c.fillStyle = d.lin(c, 0, 0, 0, K.H, '#bfe8d8', '#5f9f6a'); c.fillRect(0, 0, K.W, K.H);
      for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? 'rgba(60,120,70,0.35)' : 'rgba(40,100,60,0.45)'; d.ell(c, i * 30, 318 - (i % 3) * 8, 26, 34); c.fill(); }
      d.line(c, [-10, 40, 180, 58, 360, 44, 540, 62, 740, 40], K.INK, 13); d.line(c, [-10, 40, 180, 58, 360, 44, 540, 62, 740, 40], '#7a5636', 9);
      LEAF.forEach((l, i) => {
        const q = r.drops[i], bend = q ? q.k * 7 : 0; c.save(); c.translate(l.x, l.y + bend * 0.4);
        d.line(c, [-34, -46, -20, -20], '#4c8a3c', 4); c.beginPath(); c.moveTo(-40, -22); c.quadraticCurveTo(-8, -46, 0, 8 + bend); c.quadraticCurveTo(-34, 14, -40, -22); d.ink(c, d.lin(c, -36, -30, 4, 8, '#b6ec7a', '#4f9a44'), 1.8); d.line(c, [-36, -20, -14, -10, 0, 7 + bend], '#e2ffb8', 1.4);
        if (q) { const k = Math.min(1, q.k), s = 3 + k * 13, full = q.k >= FULL; if (full) d.glow(c, 0, 26, 46, '255,240,150', 0.75 + 0.2 * Math.sin(t * 20)); c.beginPath(); c.moveTo(0, 8 + bend); c.quadraticCurveTo(s * 1.25, 14 + s, s * 0.9, 16 + s * 1.5); c.arc(0, 16 + s * 1.5, s * 0.92, 0, Math.PI); c.quadraticCurveTo(-s * 1.25, 14 + s, 0, 8 + bend); d.ink(c, full ? '#fffbd0' : '#c4efff', 1.6); d.circ(c, -s * 0.34, 12 + s * 1.3, s * 0.2); c.fillStyle = '#fff'; c.fill(); }
        c.restore();
      });
      const n = Math.min(1, (r.full + r.half * 0.4) / 10); d.rr(c, 326, 248, 68, 66, 10); d.ink(c, '#d8b070', 2); d.rr(c, 334, 306 - 50 * n, 52, 50 * n + 1, 5); c.fillStyle = '#a8ecff'; c.fill();
      (r.puff || []).forEach((p) => { c.globalAlpha = 1 - p.t / 0.9; d.text(c, p.s, p.x, p.y - p.t * 26, { size: 17, b: 1, col: p.col }); c.globalAlpha = 1; });
    },
  });

  // ---------- story ----------
  function talk() {
    const s = K.step(ID);
    if (s === 0) return K.say([`${HER}|别踩那片草，露水还没收。……哎，你来得正好，张嘴。`, '她往你手心里滴了一滴露水。凉的。然后，咸的。', `${HER}|咸吧？我在翠原采了二十年露水，它从来只有一个味道，就是没有味道。`, `${HER}|这三天早上，全是咸的。茶煮出来像汤。江跃那小子天天在坪子上跑，我疑心是他的汗。`, `${HER}|你手稳不稳？陪我再接一筒，看看是一片叶子咸，还是片片都咸。`], () => { K.go(ID, 1); dew(passed); });
    if (s === 1) return K.menu(HER, '竹筒已经递过来了：「接一筒，咱们尝尝看。」', [['接露', () => dew(passed)], ['等一下']]);
    if (s === 2) return K.say([`${HER}|咸味是从苔毯林地那边滴过来的，一滴一滴，隔三步一滴。`, `${HER}|你腿快，去看看是哪儿漏了。找着了，我拿泥给它糊上。`]);
    if (s === 3) return K.say([`${HER}|往古树深处去了？那边哪来的水。`, `${HER}|你先看清楚，回头告诉我。泥我先和着。`]);
    if (s === 4) return finish();
    return K.menu(HER, G.pick(['「今早的有点淡，说明它昨晚搬得勤。」', '「江跃来道过歉。我说不是你，他还挺失望。」', '「有人问这茶怎么是咸的，我说，里头有海。」']), [['接露', () => dew()], ['回头见']]);
  }
  const passed = () => { K.go(ID, 2); K.say(['你们一人一口。片片都咸。', `${HER}|不是汗。汗没有这么干净。`, '草叶上的水珠连成一条细细的线，往苔毯林地去了。', '（去苔毯林地，找水珠的来处。）']); };
  const bowl = () => { if (K.step(ID) !== 2) return K.say(['叶碗里的露水满着，照得见树冠。', '碗沿有几粒细盐。']); K.sfx('open'); K.say(['四片叶子长在一起，围成一只碗。碗里的露水满得快要溢出来。', `碗边蹲着一只${BUG()}。它把菌伞翻过来，舀了满满一伞，顶着，走了。`, '走三步，晃出来一滴。', '伞沿上结着一圈白霜似的东西。你用指头抹了一点：是盐。', '它往古树深处去了。'], () => K.go(ID, 3)); };
  const pool = () => {
    if (K.step(ID) !== 3) return K.say([K.step(ID) > 4 ? '水面比上回高了一指。坑边多了一只竹筒，是谷雨的。' : '老脚印里的水轻轻晃着，像在喘气。']);
    K.sfx('open'); K.say(['一只很旧很旧的脚印，比桌子还宽，边上的苔都长成了绒毯。脚印里有水，是蓝的。', '你尝了尝。是海。', `那只${BUG()}走到坑边，把一伞露水小心地倒进去，趴下来看了一会儿水面，又转身往回走。来回一趟，坑里大概高了一根头发丝。`, '守林人说过，翠原从前是海。海走的那年，象群的脚印里各留了一碗。太阳晒了这么多年，别的都干了。', '没有漏。从来就没有什么地方在漏。', '是有谁怕这最后一碗海晒干，夜夜往里添水。盐，是它回去的路上沾在伞沿带走的。', '（回去告诉谷雨，先别和泥。）'], () => K.go(ID, 4));
  };
  const finish = () => K.say([`${HER}|找着了？在哪儿漏？我泥都和好了。`, `${G.S.name}|没有漏。是一只${BUG()}，在给一碗海添水。`, '她听你说完，半天没有出声。然后把那盆泥端起来，倒回了花根底下。', `${HER}|二十年，我一早起来就从这片林子往外拿。`, `${HER}|它跟我采的是同一片叶子。它是往回送的。`, `${HER}|……往后我收十滴，留三滴在叶碗里，它就少走些路。咸就咸吧。你尝尝这壶，我多放了一撮茶。`, '你尝了一口。像站在很远的海边，正好有人递来一杯热的。'], () => { G.addItem('pl_dewtea', 3); K.go(ID, 5); K.sfx('win'); G.ui.toast('得到 咸露茶×3。以后随时可以找谷雨接露。', 3600); });

  K.log(ID, '咸露水', ['翠原星·萤火降落坪：采露人谷雨尝着露水皱眉头。去和她说说话。', '陪谷雨接一筒露水，尝尝是不是每片叶子都咸。', '顺着咸水珠去苔毯林地，找到那只总是满着的叶碗。', '孢菇虫顶着一伞露水，往古树深处去了。跟过去看看。', '回萤火降落坪，把看见的告诉谷雨。', '谷雨收十滴露水，留三滴在叶碗里。'], { coins: 400, items: { potion2: 2 } }, ['m_firstcatch']);

  G.worldExt.push((pid, aid) => {
    if (pid !== ID || !G.S.started || !(K.step(ID) || G.quests.isDone('m_firstcatch'))) return [];
    const s = K.step(ID), out = [];
    if (aid === 'verda_1') out.push(K.ent('v_her', ...POS.her, 24, 74, HER, s === 0 || s === 1 || s === 4 ? '!' : null, drawHer, talk));
    if (aid === 'verda_2' && s >= 2) out.push(K.ent('v_bowl', ...POS.bowl, 24, 30, '叶碗', s === 2 ? '?' : null, drawBowl, bowl));
    if (aid === 'verda_3' && s >= 3) out.push(K.ent('v_pool', ...POS.pool, 36, 30, '老脚印', s === 3 ? '?' : null, (c, t) => { drawPool(c, t); const q = Math.sin(t * 0.7); G.drawCreature(c, 'moss_2a', -44, 4, 34, { t, flip: true, squash: q > 0.9 ? 0.1 : 0 }); }, pool));
    return out;
  });
})();
