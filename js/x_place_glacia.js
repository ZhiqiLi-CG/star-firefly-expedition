// 凛霜星 side story 「第七户」 and the ice-hole activity 「守影」 (keep the lamp on a moving shadow). Needs js/x_place_kit.js.
//   s 0 meet 宋小灶 (glacia_1) · 1 three cold hearths (glacia_2) · 2 the pillars on the sleeper's back (glacia_3) · 3 tell her ·
//     4 catch a fish for the first meal (glacia_1) · 5 light the hearth (glacia_2) · 6 finished
(function () {
  'use strict';
  const G = window.G, K = G.placeKit, { d } = K, ID = 'glacia', INK = K.INK;
  G.ITEMS.pl_fishsoup = { name: '第七户鱼汤', kind: 'heal', heal: 160, desc: '新砌的灶上熬出来的鱼汤，奶白色。恢复 160 点体力。' };
  const HER = '砌炉人 宋小灶';
  const POS = { her: [596, 476], hole: [564, 540], back: [588, 356] };
  const HEARTH = [[668, 350, '半截烟囱从冰里露出头，砖缝里还黑着。朝南。', '灶台边刻着一行小字：「第三户。盐在左边罐子里，自己拿。」'], [796, 362, '又一座冷灶。锅还在，锅底冻着一层冰。', '墙上刻着：「第十二户。要走了。孩子问还回不回来，我说灶在这儿呢。」'], [732, 416, '这一座的灶沿上，刻着一条歪歪扭扭的小鱼。', '「第七户，宋。」房梁的位置空着，断口很平，是锯下来的。']];

  const drawHer = K.person({ skin: '#f5c8a4', hair: '#7a3f2c', hairBack: 1, c1: '#c8583e', c2: '#83302c', pants: '#4a5570', shoe: '#e8e2d8',
    mid(c) { d.rr(c, -8, -30, 16, 18, 2.4); d.ink(c, '#b9a48c', 1.2); for (const y of [-26, -21, -16]) d.line(c, [-7, y, 7, y], 'rgba(90,60,40,0.45)', 1); c.beginPath(); c.ellipse(0, -39, 11, 4.4, 0, 0, K.TAU); d.ink(c, '#f2e8d8', 1.2); },
    hand(c) { c.save(); c.translate(13, -25); c.rotate(-0.5); d.line(c, [0, 6, 0, -6], INK, 4.4); d.line(c, [0, 6, 0, -6], '#a8683c', 2.6); d.poly(c, [-5, -7, 5, -7, 0, -20]); d.ink(c, '#cdd6e2', 1.2); c.restore(); },
    hat(c, t, y) { d.rr(c, -11, y - 9, 22, 6, 3); d.ink(c, '#f6f0e6', 1.3); c.beginPath(); c.arc(0, y - 8, 9, Math.PI, 0); c.closePath(); d.ink(c, '#4f7ea8', 1.3); d.circ(c, 0, y - 18, 3); d.ink(c, '#f6f0e6', 1.1); } });
  const drawHole = (c, t) => { d.ell(c, 0, -8, 28, 9.6); d.ink(c, '#e8f6ff', 1.4); d.ell(c, 0, -7, 21, 6.6); d.ink(c, '#1d4f80', 1.2); const q = Math.sin(t * 0.9) * 10; d.ell(c, q, -7, 6, 1.8); c.fillStyle = 'rgba(8,24,50,0.7)'; c.fill(); d.line(c, [30, -4, 30, -26], INK, 3); d.line(c, [30, -4, 30, -26], '#b98a56', 1.6); d.poly(c, [30, -26, 42, -22, 30, -17]); d.ink(c, '#e8644a', 1); };
  const hearth = (own, lit) => (c, t) => { // a stub of a chimney over a cold hearth; the seventh one gets its chimney back
    d.shade(c, 22); d.rr(c, -19, -22, 38, 22, 3); d.ink(c, d.lin(c, 0, -22, 0, 0, '#b98468', '#6e4a48'), 1.5); d.rr(c, -9, -15, 18, 15, 5); d.ink(c, lit ? '#5a1f16' : '#262a3c', 1.2);
    if (lit) { d.glow(c, 0, -8, 46, '255,160,80', 0.6); for (const [x, h] of [[-4, 9], [0, 13], [4, 8]]) { c.beginPath(); c.moveTo(x - 3, -1); c.quadraticCurveTo(x - 3, -h * 0.6, x + Math.sin(t * 9 + x) * 1.5, -h); c.quadraticCurveTo(x + 3.4, -h * 0.5, x + 3, -1); c.closePath(); c.fillStyle = h > 10 ? '#ffd36a' : '#ff8a3c'; c.fill(); } }
    const top = lit ? -66 : own ? -34 : -38; d.rr(c, 3, top, 14, -22 - top, 1.6); d.ink(c, '#a5705a', 1.4); for (let y = top + 6; y < -24; y += 6) d.line(c, [4, y, 16, y], 'rgba(60,30,40,0.4)', 1); if (!lit) { d.ell(c, -8, -23, 10, 3); c.fillStyle = '#f4fbff'; c.fill(); d.ell(c, 10, top, 8, 2.6); c.fill(); }
    if (lit) for (let i = 0; i < 5; i++) { const q = (t * 0.22 + i / 5) % 1; d.circ(c, 10 + Math.sin(q * 5 + i) * 4, top - 4 - q * 66, 3 + q * 7); c.fillStyle = `rgba(244,248,255,${0.5 * (1 - q)})`; c.fill(); } };
  const drawBack = (c, t) => { for (let i = 0; i < 3; i++) { const q = (t * 0.25 + i / 3) % 1; c.globalAlpha = 0.7 * (1 - q); d.ell(c, 0, -6, 8 + q * 22, 3 + q * 7); c.strokeStyle = '#eafaff'; c.lineWidth = 1.6; c.stroke(); } c.globalAlpha = 1; d.poly(c, [-6, -4, 0, -26, 6, -4]); d.ink(c, '#cdeeff', 1.3); };

  // ---------- 守影: hold the lamp over a shadow under the ice until it comes up ----------
  const TIME = 45, R = 40, PRIZE = [null, { coins: 200 }, { coins: 260, item: 'ore_frost' }, { coins: 330, item: 'pl_fishsoup' }];
  const swim = (f, t) => { const a = t * f.v + f.p; return { x: 360 + 250 * Math.sin(a) * Math.cos(a * 0.37 + f.p), y: 172 + 92 * Math.sin(a * 1.31 + f.p * 2) }; };
  const newFish = (n) => ({ v: 0.5 + n * 0.13, p: Math.random() * 6.28, k: 0, n });
  const fish = (onPass) => K.board({
    id: ID, title: '守影', how: '冰底下有鱼影在游。按住灯（或移动鼠标）跟着它，光罩住它一会儿，它就会自己浮上来。一共 45 秒。', prize: PRIZE, pass: 1, onPass,
    start: () => ({ lamp: { x: 360, y: 172 }, fish: newFish(0), got: 0, pop: null }),
    status: (r) => `浮上来 ${r.got} 条　还有 ${Math.ceil(TIME - r.t)} 秒`,
    move(r, x, y) { r.lamp.x = x; r.lamp.y = y; }, down(r, x, y) { r.lamp.x = x; r.lamp.y = y; },
    tick(r, dt) {
      const q = swim(r.fish, r.t), on = Math.hypot(q.x - r.lamp.x, q.y - r.lamp.y) < R; r.on = on; r.fish.k = Math.max(0, r.fish.k + (on ? dt / 3 : -dt / 9));
      if (r.pop && (r.pop.t += dt) > 1) r.pop = null;
      if (r.fish.k >= 1) { r.got++; r.pop = { x: q.x, y: q.y, t: 0 }; K.snd('plop'); K.sfx('coin'); r.fish = newFish(r.got); }
      if (r.t >= TIME || r.got >= 6) { const n = r.got, tier = n >= 5 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0; r.end(tier, n ? `${n} 条鱼，${['', '够熬一碗汤。', '够一桌人吃。', '第二十户也有份！'][tier]}` : '鱼影散了，再守一会儿吧。'); }
    },
    draw(c, r, t) {
      c.fillStyle = d.lin(c, 0, 0, 0, K.H, '#8fcdf0', '#3f7fb4'); c.fillRect(0, 0, K.W, K.H); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.6;
      for (const p of [[0, 60, 120, 90, 190, 40], [190, 40, 260, 120, 400, 96], [720, 210, 600, 190, 520, 250], [520, 250, 430, 226, 340, 300], [60, 320, 100, 250, 40, 200]]) d.line(c, p, 'rgba(255,255,255,0.35)', 1.6);
      const f = r.fish, q = swim(f, r.t || 0), q2 = swim(f, (r.t || 0) + 0.05), a = Math.atan2(q2.y - q.y, q2.x - q.x), wag = Math.sin(t * 9) * 0.35;
      c.save(); c.translate(q.x, q.y); c.rotate(a); c.fillStyle = `rgba(10,36,74,${0.4 + 0.4 * f.k})`; d.ell(c, 0, 0, 30, 11); c.fill(); c.translate(-26, 0); c.rotate(wag); d.poly(c, [4, 0, -18, -12, -12, 0, -18, 12]); c.fill(); c.restore();
      d.glow(c, r.lamp.x, r.lamp.y, R * 1.7, '255,226,140', 0.55); d.circ(c, r.lamp.x, r.lamp.y, R); c.strokeStyle = r.on ? '#fff3b0' : 'rgba(255,255,255,0.8)'; c.lineWidth = 2.4; c.stroke();
      c.beginPath(); c.arc(r.lamp.x, r.lamp.y, R + 7, -Math.PI / 2, -Math.PI / 2 + K.TAU * Math.min(1, f.k)); c.strokeStyle = '#ffd23f'; c.lineWidth = 6; c.stroke();
      if (r.pop) { c.globalAlpha = 1 - r.pop.t; d.text(c, '浮上来了！', r.pop.x, r.pop.y - r.pop.t * 40, { size: 20, b: 1, col: '#fffbe0' }); c.globalAlpha = 1; }
    },
  });

  // ---------- story ----------
  function talk() {
    const s = K.step(ID);
    if (s === 0) return K.say([`${HER}|你看我这雪橇，够不够放一根房梁？`, '雪橇上空空的，只有一把锯，一捆绳，还有几块用棉布包好的砖。', `${HER}|山脚下从前有个村子叫暖崖，十九户。后来全搬走了，搬到有太阳的地方。我就是在太阳底下生的。`, `${HER}|我奶奶一辈子砌炉子。她走的时候拉着我说：小灶，去，把家拿回来。`, `${HER}|我想了一路，家怎么拿？墙拿不动，灶拿不动。她老说起家里那根梁，那就是梁了。`, `${HER}|我家是第七户，灶沿上刻着一条鱼。蓝隙冰原那边，你帮我找找。`], () => K.go(ID, 1));
    if (s === 1) return K.say([`${HER}|烟囱全朝南，好认。`, `${HER}|第七户，灶沿上一条鱼。我奶奶刻的，她说像，我爷爷说像鞋。`]);
    if (s === 2) return K.say([`${HER}|梁是锯走的？家家都锯了一截？`, `${HER}|十九截木头，拿去做什么了……你往冰堂里去的时候，替我留心看看。`]);
    if (s === 3) return tell();
    if (s === 4) return K.menu(HER, '她的砖已经搬上雪橇了：「开灶第一顿得是鱼。冰窟窿我凿好了，你眼神好，你来守。」', [['去守鱼', () => fish(caught)], ['等一下']]);
    if (s === 5) return K.say([`${HER}|砖我先拉过去了，灶也掏干净了。`, `${HER}|火你来点。奶奶说，新灶的头一把火，要客人点才旺。`]);
    return K.say([G.pick([`${HER}|第三户的孙子写信来了，问我砖够不够。`, `${HER}|昨晚烟囱冒烟的时候，冰堂那边打了个呼噜。真的，雪都震下来一层。`, `${HER}|奶奶那条鱼，我看了半天。……像鞋。`])]);
  }
  const caught = () => { K.go(ID, 5); K.say(['鱼在冰面上蹦了两下，宋小灶一把按住。', `${HER}|够肥！走，去第七户。我先把砖拉过去。`, '（去蓝隙冰原，点着第七户的灶。）']); };
  const hole = () => (K.step(ID) === 4 ? fish(caught) : fish());
  const look = (i) => { const r = K.state(ID); r.seen = r.seen || {}; r.seen[i] = 1; const n = Object.keys(r.seen).length; K.sfx('open'); K.say([HEARTH[i][2], HEARTH[i][3]].concat(n === 3 ? ['你又看了看另外两户。一样，每家的房梁都锯走了一截，锯得很小心，像在剪一缕头发。', '雪地上早没了脚印。可十九户人家抬着木头，总归要往同一个地方去。', '（去沉眠冰堂看看。）'] : []), () => { if (n === 3) K.go(ID, 2); else { G.save(); G.ui.toast(`冷灶 ${n} / 3`); } }); };
  const back = () => {
    if (K.step(ID) !== 2) return K.say(['它背上的冰柱在呼吸里微微地响。十九根，一根不少。']);
    K.sfx('open'); K.say(['从这里能看见长眠霜主的背。那片冰林，你数了数，十九根。', '每一根冰柱的芯子里，都冻着一截木头。', '第七根的木头上，刻着一条歪歪扭扭的小鱼。', '它在睡。喉咙里滚着很低很低的声音，你听了一会儿才听懂，是在数数。', '「……五……六……七……」', '数到七，它停了停，像是闻到了什么，又接着往下数。', '搬走的人把家锯下一截，留给了替他们挡雪的那一位。它每次醒来，先数一遍家。', '要是拿走一根，它就只能数到十八了。', '（回封冻泊场。这话不好说，可得告诉宋小灶。）'], () => K.go(ID, 3));
  };
  const tell = () => K.say([`${HER}|找着了？在哪儿？我锯子都磨好了。`, `${G.S.name}|在霜主背上。十九户，一户一根，它睡着了也在数。`, '宋小灶低头看着那把锯，看了很久，用棉布一圈一圈把它裹了起来。', `${HER}|奶奶说的是，把家拿回来。`, `${HER}|我听成了拿走。`, '她蹲下去解开那几块砖。砖是旧的，每一块背面都有个小小的「七」。', `${HER}|这是我家搬走那年带上的，她带了一辈子，临了塞给我。我还当她糊涂了，给我砖做什么。`, `${HER}|梁留在它那儿。灶，我给它砌回去。`, `${HER}|开灶第一顿得是鱼。冰窟窿就在旁边，你来守，我去和泥。`], () => K.go(ID, 4));
  const light = () => {
    if (K.step(ID) !== 5) return K.say([K.step(ID) > 5 ? G.pick(['灶火很旺，锅里咕嘟咕嘟。灶沿上新刻了一条鱼，比旧的那条还像鞋。', '烟笔直地往上走，走到很高才肯散。']) : '第七户的灶，冷的。']);
    K.sfx('heal'); K.say(['你把火递进灶膛。旧砖先冒了点潮气，然后「呼」地一声，着了。', '烟囱朝着南，吐出第一口烟。鱼汤慢慢地白了。', '蓝隙冰原上，多少年没有过烟。', '远远地，从沉眠冰堂那边传来一个很慢的声音。', '「……十七……十八……十九。都在。」', '停了好一会儿。', '「……咦。有一户，回来了。」', `${HER}|……它说的是我家。`, `${HER}|喝汤，喝汤！凉了就腥了。剩下的你带走，路上喝。`], () => { G.addItem('pl_fishsoup', 3); K.go(ID, 6); K.sfx('win'); G.ui.toast('得到 第七户鱼汤×3。以后可以去封冻泊场的冰窟窿守鱼。', 3600); });
  };

  K.log(ID, '第七户', ['凛霜星·封冻泊场：一位砌炉人拉着空雪橇，正在找一座搬空的村子。', '去蓝隙冰原，看看冰里露出的三座冷灶，找到第七户。', '每家的房梁都锯走了一截。去沉眠冰堂看看。', '回封冻泊场，把冰柱里的木头告诉宋小灶。', '开灶第一顿得是鱼。去封冻泊场的冰窟窿守一条上来。', '去蓝隙冰原，点着第七户的灶。', '暖崖村的烟囱，又有一根冒烟了。'], { coins: 1900, items: { potion2: 3, capsule2: 2 } }, ['m_boss_volta']);

  G.worldExt.push((pid, aid) => {
    if (pid !== ID || !G.S.started) return [];
    const s = K.step(ID), out = [];
    if (aid === 'glacia_1') { out.push(K.ent('g_her', ...POS.her, 24, 74, HER, s === 0 || s === 3 || s === 4 ? '!' : null, drawHer, talk)); if (s >= 4) out.push(K.ent('g_hole', ...POS.hole, 28, 28, '冰窟窿', s === 4 ? '!' : null, drawHole, hole)); }
    if (aid === 'glacia_2' && s >= 1) HEARTH.forEach((p, i) => { const todo = s === 1 && !(K.peek(ID).seen || {})[i], own = i === 2; out.push(K.ent('g_hearth' + i, p[0], p[1], 22, own && s > 5 ? 72 : 42, own && s >= 2 ? '第七户' : '冷灶', todo ? '?' : own && s === 5 ? '!' : null, hearth(own, own && s > 5), todo ? () => look(i) : own && s >= 5 ? light : () => K.say(p.slice(3)))); });
    if (aid === 'glacia_3' && s >= 2) out.push(K.ent('g_back', ...POS.back, 24, 32, '看它的背', s === 2 ? '?' : null, drawBack, back));
    return out;
  });
})();
