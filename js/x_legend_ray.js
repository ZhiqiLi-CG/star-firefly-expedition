// 传说支线「第四盏灯」: the story that leads to 巡天光鳐 (js/data_legend_ray.js). Load after the core files.
// A shadow without a cloud crosses the planets. The shadow painter 棠溪 has the pilot trace it, a stone disc tells of its
// seven lamps, the fallen fourth lamp is put together again and lit on the summit of 穹风星, and the ray comes down to it.
// State: G.S.flags.lg_ray_st = { step, sight:{area:1}, part:{shell,wick,fire}, back } (missing = not started)
//   step 0 not met · 1 tracing the shadow · 2 cloth full · 3 disc known · 4 three lamp pieces · 5 pieces complete ·
//        6 lamp in the bag · 7 lamp lit, the ray is here (or back at `back`) · 8 caught · 9 finished
(function () {
  const G = window.G, TAU = Math.PI * 2, INK = '#141c3c', SP = 'legend_ray', WHO = LL('描影师 棠溪', 'Shadow Painter Umber');
  const AWAY = 4 * 60e3; // a ray that was knocked out finishes one round before it returns

  Object.assign(G.ITEMS, {
    lg_ray_cloth: { name: LL('描影布', 'Shadowcloth'), kind: 'story', desc: LL('棠溪织的薄布，只留得住影子。站进影子里，它会自己把轮廓描下来。', 'A thin cloth Umber wove, which holds nothing but shadows. Stand inside a shadow and it traces the outline by itself.') },
    lg_ray_shell: { name: LL('坠灯的灯壳', 'Fallen Lamp Shell'), kind: 'story', desc: LL('半透明的琥珀色壳，对着光能看见细细的脉络。它是长出来的，不是造出来的。', 'A translucent amber shell. Held to the light, it shows fine veins. It was grown, not made.') },
    lg_ray_wick: { name: LL('坠灯的灯芯', 'Fallen Lamp Wick'), kind: 'story', desc: LL('一缕银白的丝，怎么折都不断。放在手心会朝着天上慢慢竖起来。', 'A strand of silver-white thread that won\'t break however you bend it. Laid on your palm, it slowly stands up and points at the sky.') },
    lg_ray_fire: { name: LL('坠灯的灯火', 'Fallen Lamp Flame'), kind: 'story', desc: LL('从雷里接下来的一粒火，不烫，只是很亮。', 'A grain of fire caught from the thunder. It isn\'t hot, only very bright.') },
    lg_ray_lamp: { name: LL('第四盏灯', 'The Fourth Lamp'), kind: 'story', desc: LL('拼好的灯。灯火还在睡，要在高处、有风的地方才会醒。', 'The lamp, put back together. Its flame is still asleep and will only wake somewhere high and windy.') },
    lg_ray_print: { name: LL('七灯影绘', 'Seven-Lamp Painting'), kind: 'story', desc: LL('棠溪画完的那幅影子。七个圆点，一个也不空。', 'The shadow Umber finished painting. Seven dots, and not one of them empty.') },
  });

  const st = () => {
    const f = G.S.flags, s = f.lg_ray_st && typeof f.lg_ray_st === 'object' ? f.lg_ray_st : (f.lg_ray_st = { step: 0 });
    s.sight = s.sight || {}; s.part = s.part || {}; s.step = s.step || 0;
    return s;
  };
  const peek = () => (G.S && G.S.flags && G.S.flags.lg_ray_st) || { step: 0, sight: {}, part: {} }; // read only, never creates state
  const open = () => !!(G.S && G.S.flags && G.S.flags.boss_verda);
  const saved = () => { G.save(); if (G.hud.refresh) G.hud.refresh(); if (G.quests.evaluate) G.quests.evaluate(); };
  const setStep = (n) => { const s = st(); if (n > s.step) s.step = n; saved(); };
  const sfx = (n) => G.audio.sfx(n);
  const tang = (t) => ({ s: WHO, t });
  const say = (lines, done) => G.ui.dialog(lines, { onDone: done });
  const ally = (el) => G.S.team.find((m) => m.hp > 0 && G.SPECIES[m.sp].el.includes(el));
  (G.needMon = G.needMon || []).push(() => { const s = peek(), is = (el) => (m) => G.SPECIES[m.sp].el.includes(el); return s.step === 4 && !s.part.shell ? [is('tide')] : s.step === 6 ? [is('gale')] : []; }); // must not be released, see js/panels.js
  const count = (o) => Object.keys(o || {}).length;
  const give = (id) => { if (!G.itemCount(id)) G.addItem(id, 1); G.ui.toast(LL(`获得了「${G.ITEMS[id].name}」`, `Got ${G.ITEMS[id].name}`), 2600); sfx('coin'); };
  const me = () => G.sceneParams || {};

  // ---------- log ----------
  const SIGHT = {
    marea_3: { where: LL('澜海星·深蓝海沟', 'Deepblue Trench on Marea'), lines: [LL('影子压过海沟的那一刻，水里的荧光全都暗了一下。', 'The moment the shadow passes over the trench, every glow in the water dims.'), LL('描影布上浮出一道长长的弧线，是翅膀的前缘。', 'A long curved line surfaces on the Shadowcloth. It is the front edge of a wing.'), LL('照这个弧度算，它展开以后，比整条海沟还宽。', 'Going by that curve, the whole creature would be wider than the trench.')] },
    pyra_2: { where: LL('炽岩星·熔岩河谷', 'Lava River Vale on Ignea'), lines: [LL('热浪停了。影子里有风，凉的，从很高的地方落下来。', 'The heat stops. There is wind inside the shadow, cool wind, falling from somewhere very high.'), LL('布上多出一排垂下来的褶子，像帘子一样，边缘还在轻轻地动。', 'A row of hanging folds appears on the cloth, like a curtain, its edge still stirring.'), LL('河面上，有绿色和粉色的光一晃就不见了。', 'Over the river, a light flickers green and pink, and is gone.')] },
    volta_2: { where: LL('霆云星·积云回廊', 'Cumulus Gallery on Volta'), lines: [LL('一道闪电劈下来，快碰到影子时，自己拐了个弯。', 'A bolt of lightning comes down and, just before it touches the shadow, turns aside by itself.'), LL('布上慢慢显出一条高高翘起的长尾，尾上挂着七个亮圆点。', 'Slowly the cloth shows a long tail, raised high, with seven bright dots hung along it.'), LL('不对，是六个。从头数，第四个是空的。', 'No, six. Counting from the front, the fourth is empty.')] },
  };
  const left = () => Object.keys(SIGHT).filter((a) => !peek().sight[a]).map((a) => SIGHT[a].where).join(LL('、', ', '));
  const PART = { shell: LL('炽岩星·炎心火山口的灯壳', 'lamp shell (Flameheart Crater, Ignea)'), wick: LL('嶙峋星·回声峡谷的灯芯', 'lamp wick (Echo Canyon, Terron)'), fire: LL('霆云星·雷鸣塔顶的灯火', 'lamp flame (Thunder Spire, Volta)') };
  const partsLeft = () => Object.keys(PART).filter((k) => !peek().part[k]).map((k) => PART[k]).join(LL('、', ', '));
  const away = () => G.clamp((peek().back || 0) - Date.now(), 0, AWAY);
  const Q = (id, req, title, desc, goal, value, reward) => G.quests.add({ id: 'lg_ray_' + id, tag: LL('传说', 'Legend'), req: [req], title, goal, value, reward, get desc() { return typeof desc === 'function' ? desc() : desc; } });
  Q('q1', 'm_boss_verda', LL('没有云的影子', 'The Shadow with No Cloud'), LL('最近常有一片巨大的影子掠过星球，天上却没有云。澜海星·贝壳栈桥来了一位描影师，去问问她。', 'Lately a huge shadow has been sweeping over the planets, with no cloud in the sky. A shadow painter has come to Seashell Pier on Marea. Go and ask her.'), 1, () => (peek().step >= 1 ? 1 : 0), { coins: 300 });
  Q('q2', 'lg_ray_q1', LL('描下影子', 'Trace the Shadow'), () => LL(`影子经过时，跟着它走，待在影子里，让描影布描下轮廓。还没描到：${left() || '无'}。`, `When the shadow passes, walk with it and stay inside, and the Shadowcloth will trace its outline. Still to trace: ${left() || 'none'}.`), 3, () => count(peek().sight), { coins: 800, items: { capsule2: 3 } });
  Q('q3', 'lg_ray_q2', LL('七灯石盘', 'Seven-Lamp Stone Dial'), () => (peek().step < 3 ? LL('描影布满了。棠溪追着影子去了嶙峋星·赭石营，把布带给她看。', 'The Shadowcloth is full. Umber has followed the shadow to Ochre Camp on Terron. Take her the cloth.') : LL('嶙峋星·裂层遗迹里有一面刻着七盏灯的石盘。照描影布上的样子，把灯点对。', 'In the Splitstone Ruins on Terron there is a stone dial carved with seven lamps. Light them to match the Shadowcloth.')), 1, () => (peek().step >= 4 ? 1 : 0), { coins: 1000, items: { potion3: 1 } });
  Q('q4', 'lg_ray_q3', LL('坠落的第四盏灯', 'The Fallen Fourth Lamp'), () => LL(`第四盏灯摔成了三份。还差：${partsLeft() || '无'}。`, `The fourth lamp broke into three pieces. Still missing: ${partsLeft() || 'none'}.`), 3, () => count(peek().part), { coins: 1500, items: { revive: 2 } });
  Q('q5', 'lg_ray_q4', LL('风里点灯', 'A Lamp Lit in the Wind'), () => (peek().step >= 6 ? LL('带一只风系伙伴，去穹风星·苍穹之巅，把第四盏灯挂上灯架，守到它亮起来。', 'Take a Gale partner to Firmament Peak on Aeria, hang the fourth lamp on its stand, and guard it until it lights.')
    : G.S.flags.boss_aeris ? LL('灯的三份都齐了。去穹风星·云阶码头，请棠溪把灯拼好。', 'You have all three pieces of the lamp. Go to Cloudstep Dock on Aeria and ask Umber to put it together.') : LL('灯的三份都齐了。棠溪在穹风星·云阶码头，不过要先得到苍穹之翼的认可，才能在山顶挂灯。', 'You have all three pieces of the lamp. Umber is at Cloudstep Dock on Aeria, but the lamp can only be hung on the summit once the Wings of the Firmament has accepted you.')), 1, () => (peek().step >= 7 ? 1 : 0), { coins: 2000, items: { capsule3: 5 } });
  Q('q6', 'lg_ray_q5', LL('巡天光鳐', 'Auroray'), () => (away() ? LL('它带着伤飞去绕圈了。灯还亮着，过几分钟再回苍穹之巅看看。', 'It has flown off, hurt, to circle the skies. The lamp is still lit. Come back to Firmament Peak in a few minutes.') : LL('它循着灯光落到了穹风星·苍穹之巅的风眼上。让它愿意与你同行。（倒下或逃走都没关系，它还会回来。）', 'It followed the light down to the Wind\'s Eye at Firmament Peak on Aeria. Win its trust, so that it will travel with you. (If you fall or it gets away, don\'t worry. It will come back.)')), 1, () => (peek().step >= 8 ? 1 : 0), { coins: 3000 });
  Q('q7', 'lg_ray_q6', LL('七个圆点', 'Seven Dots'), LL('那幅影子还差最后一笔。去穹风星·云阶码头，告诉棠溪。', 'The painting still needs its last stroke. Go to Cloudstep Dock on Aeria and tell Umber.'), 1, () => (peek().step >= 9 ? 1 : 0), { coins: 2000, items: { potion3: 3, battery: 2 } });

  // ---------- drawing ----------
  const shape = (c, pts, fill, w) => { c.beginPath(); pts.forEach((p, i) => (i ? (p.length === 4 ? c.quadraticCurveTo(...p) : c.lineTo(...p)) : c.moveTo(...p))); c.closePath(); c.fillStyle = fill; c.fill(); if (w !== 0) { c.strokeStyle = INK; c.lineWidth = w || 1.4; c.stroke(); } };
  const disc = (c, x, y, rx, ry, fill, w) => { c.beginPath(); c.ellipse(x, y, rx, ry == null ? rx : ry, 0, 0, TAU); c.fillStyle = fill; c.fill(); if (w) { c.strokeStyle = INK; c.lineWidth = w; c.stroke(); } };
  const glow = (c, x, y, r, col, a) => { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };
  const stroke = (c, pts, col, w) => { c.beginPath(); pts.forEach((p, i) => (i ? (p.length === 4 ? c.quadraticCurveTo(...p) : c.lineTo(...p)) : c.moveTo(...p))); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  const at = (fn) => (e) => (c, t, hov) => { c.save(); c.translate(e.x, e.y); c.lineJoin = c.lineCap = 'round'; fn(c, t, hov); c.restore(); };

  // 棠溪: a tall traveller under a wide ink-dark hat, plum cape, a man-high roll of cloth on her back, a long brush as a staff
  const drawTang = at((c, t) => {
    const br = Math.sin(t * 1.9) * 0.5;
    disc(c, 0, 0, 16, 4.6, 'rgba(10,14,40,0.3)');
    c.save(); c.rotate(0.2); shape(c, [[7, -10], [13, -10], [13, -66], [7, -66]], '#e9dfc6'); shape(c, [[6.2, -46], [13.8, -46], [13.8, -42], [6.2, -42]], '#b6503f', 1); shape(c, [[6.2, -20], [13.8, -20], [13.8, -16], [6.2, -16]], '#b6503f', 1); disc(c, 10, -66, 3, 1.4, '#cbbd99', 1); c.restore();
    for (const s of [-1, 1]) { shape(c, [[s * 3.6 - 2.6, -16], [s * 3.6 + 2.6, -16], [s * 3.6 + 2.4, -2], [s * 3.6 - 2.4, -2]], '#3a3550'); shape(c, [[s * 3.8 - 3, -5], [s * 3.8 + 3, -5], [s * 3.8 + 3.4, 0], [s * 3.8 - 4, 0]], '#241f38'); }
    c.translate(0, br);
    shape(c, [[-6, -40], [6, -40], [13, -26, 12.5, -13], [6, -10, 0, -12], [-6, -9, -13, -13], [-13, -26, -6, -40]], '#7a4468'); // cape
    shape(c, [[-13, -13], [-12.6, -16.5], [0, -14, 12.4, -16.5], [12.5, -13], [6, -10, 0, -12], [-6, -9, -13, -13]], '#e8b15a', 1);
    stroke(c, [[0, -39], [1.6, -27, 0.4, -14]], 'rgba(20,28,60,0.55)', 1.1);
    shape(c, [[-6.5, -41.5], [6.5, -41.5], [5, -36.5], [0, -34.5, -5, -36.5]], '#f0e3cc', 1.2); // scarf
    disc(c, 0, -47, 8, 7.6, '#f3cda8', 1.4);
    shape(c, [[-8.4, -49], [-9, -42, -6.4, -39], [-5.6, -45, -4.4, -50]], '#2b2440', 1); shape(c, [[8.4, -49], [9.4, -41, 7, -37], [5.4, -44, 4.4, -50]], '#2b2440', 1);
    const blink = t % 4.2 < 0.14; for (const s of [-1, 1]) { if (blink) stroke(c, [[s * 3.2 - 1.4, -46], [s * 3.2 + 1.4, -46]], INK, 1); else disc(c, s * 3.2, -46.2, 1.15, 1.6, INK); }
    stroke(c, [[-1.5, -42.4], [0, -41.8, 1.8, -42.6]], '#9a5a48', 0.9);
    shape(c, [[-17, -50.5], [-8, -54.5, -5.5, -60], [0, -64, 5.5, -60], [8, -54.5, 17, -50.5], [0, -46.4, -17, -50.5]], '#33305a'); // hat
    stroke(c, [[-6.6, -56.4], [0, -53.6, 6.6, -56.4]], '#e8b15a', 2);
    const w = Math.sin(t * 1.3) * 0.04; c.translate(-14, -24); c.rotate(-0.1 + w); // brush
    stroke(c, [[0, 24], [0, -20]], INK, 4); stroke(c, [[0, 23], [0, -20]], '#a9774a', 2); shape(c, [[-2.6, -20], [2.6, -20], [3.4, -26, 0, -33], [-3.4, -26, -2.6, -20]], '#20203a', 1.1); disc(c, 1, 2, 2.7, 2.7, '#f3cda8', 1.2);
  });

  // the shadow: a wide crescent with hanging fringe and a string of lamps, lying on the ground
  function drawShadow(c, x, y, dir, a, dark4) {
    c.save(); c.beginPath(); c.rect(0, 318, G.W, G.H - 318); c.clip();
    c.translate(x, y); c.scale(dir, 0.4); c.globalAlpha *= a; c.fillStyle = 'rgba(8,12,44,0.58)';
    const flap = Math.sin(G.t * 1.6) * 14;
    c.beginPath(); c.moveTo(78, -14); c.quadraticCurveTo(92, -26, 104, -18); c.quadraticCurveTo(92, -4, 92, 0); c.quadraticCurveTo(92, 4, 104, 18); c.quadraticCurveTo(92, 26, 78, 14);
    for (const s of [1, -1]) {
      const e = [[60, 90], [6, 176 + flap], [-52, 214 + flap]], p = (q) => [q[0], q[1] * s];
      const rim = [e[0], e[1], e[2]].map(p), hem = [[-34, 168 + flap], [-62, 150 + flap * 0.8], [-44, 112 + flap * 0.5], [-74, 92], [-50, 56], [-70, 34], [-40, 12]].map(p);
      if (s > 0) { c.quadraticCurveTo(...rim[0], ...rim[1]); c.quadraticCurveTo(-24, (200 + flap) * s, ...rim[2]); hem.forEach((q) => c.lineTo(...q)); }
      else { hem.reverse().forEach((q) => c.lineTo(...q)); c.lineTo(...rim[2]); c.quadraticCurveTo(-24, (200 + flap) * s, ...rim[1]); c.quadraticCurveTo(...rim[0], 78, -14); }
    }
    c.closePath(); c.fill();
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(64,220,170,0.16)'; c.lineWidth = 16; c.stroke(); c.strokeStyle = 'rgba(110,240,200,0.42)'; c.lineWidth = 3; c.stroke(); c.restore(); // the light of its curtains leaks round the edge
    const sw = (q) => Math.sin(G.t * 1.3 - q * 0.5) * q * 2.2;
    c.beginPath(); c.moveTo(-40, 8); for (let i = 0; i <= 7; i++) c.lineTo(-40 - i * 24, sw(i) + 6 - i * 0.6); for (let i = 7; i >= 0; i--) c.lineTo(-40 - i * 24, sw(i) - 6 + i * 0.6); c.closePath(); c.fill();
    for (let i = 0; i < 7; i++) {
      const lx = 20 - i * 34, ly = lx < -40 ? sw((-40 - lx) / 24) : 0;
      if (i === 3 && dark4) { c.strokeStyle = 'rgba(255,206,110,0.45)'; c.lineWidth = 2; c.beginPath(); c.ellipse(lx, ly, 6, 13, 0, 0, TAU); c.stroke(); continue; }
      glow(c, lx, ly, 34, '#ffb648', 0.55); c.fillStyle = 'rgba(255,232,170,0.95)'; c.beginPath(); c.ellipse(lx, ly, 5, 11, 0, 0, TAU); c.fill();
    }
    c.restore();
  }
  // where the shadow is now: one pass every `every` seconds, alternating direction; null between passes
  function shadowAt(t, every, dur) {
    const n = Math.floor(t / every), u = (t - n * every) / dur; if (u > 1) return null;
    const dir = n % 2 ? -1 : 1, k = dir > 0 ? u : 1 - u;
    return { x: -260 + 1480 * k, y: 452 + Math.sin(u * TAU * 0.8 + n * 2.1) * 52, dir, a: Math.min(1, u * 8, (1 - u) * 8) };
  }
  const inside = (s) => { const p = me(); return !!s && typeof p.x === 'number' && Math.abs(p.x - s.x) < 150 && Math.abs(p.y - s.y) < 58; };

  const trace = { area: '', k: 0, t: 0, note: 0 };
  function sightEnt(area) {
    return { id: 'lg_ray_shadow', x: 0, y: 1, hw: -1, h: 0, draw(c, t) {
      const s = shadowAt(t, 12, 9); if (trace.area !== area) Object.assign(trace, { area, k: 0, t });
      const dt = Math.min(0.05, Math.max(0, t - trace.t)); trace.t = t;
      if (!s) return;
      drawShadow(c, s.x, s.y, s.dir, s.a, true);
      if (inside(s) && !G.ui.isBlocking()) {
        trace.k += dt / 2.4;
        if (trace.k >= 1) { trace.k = 0; const z = st(); if (z.step !== 1 || z.sight[area]) return; z.sight[area] = 1; sfx('buff'); if (count(z.sight) >= 3) z.step = 2; saved();
          say(SIGHT[area].lines.concat(z.step === 2 ? [LL('描影布满了。棠溪说过，她会往嶙峋星的赭石营去。', 'The Shadowcloth is full. Umber said she would head for Ochre Camp on Terron.')] : []), () => G.ui.toast(z.step === 2 ? LL('描影布描满了', 'The Shadowcloth is full') : LL(`描影布 ${count(z.sight)} / 3`, `Shadowcloth ${count(z.sight)} / 3`))); }
      }
    } };
  }
  const ringEnt = (area) => { const p = me(); return { id: 'lg_ray_ring', x: p.x || 0, y: 599, hw: -1, h: 0, draw(c) { // tracing progress above the pilot
    if (trace.area !== area || trace.k <= 0.01) return; const x = p.x, y = p.y - 92;
    disc(c, x, y, 12, 12, 'rgba(12,18,48,0.8)'); c.strokeStyle = '#ffd98a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, 9, -TAU / 4, -TAU / 4 + TAU * trace.k); c.stroke();
  } }; };
  const ambientEnt = () => ({ id: 'lg_ray_amb', x: 0, y: 1, hw: -1, h: 0, draw(c, t) {
    const s = shadowAt(t + 25, 34, 9); if (!s) return; drawShadow(c, s.x, s.y, s.dir, s.a * 0.85, peek().step < 7);
    if (!peek().step && inside(s) && !G.S.flags.lg_ray_seen && !G.ui.isBlocking()) { G.setFlag('lg_ray_seen'); saved(); G.ui.toast(LL('四周忽然一暗……可是天上没有云。', 'Everything goes dark for a moment... but there isn\'t a cloud in the sky.'), 3600); }
  } });

  // ---------- 棠溪 ----------
  function talk() {
    const s = st();
    if (s.step === 0) {
      say([tang(LL('别动。你踩着它了。', 'Don\'t move. You\'re standing on it.')), LL('她蹲在地上，用一支比人还高的笔描着沙子。沙上只有半道弧线。', 'She is crouching, tracing the sand with a brush taller than she is. There is only half a curve there.'),
        tang(LL('昨晚有片影子从这儿过去。整座栈桥都黑了，我抬头看，天上干干净净。', 'A shadow went over here last night. The whole pier went dark. I looked up, and the sky was perfectly clear.')), tang(LL('我叫棠溪，画影子的。东西会摆姿势，影子不会，所以我只画影子。', 'I\'m Umber. I paint shadows. Things strike poses. Shadows don\'t. So I only paint shadows.')),
        tang(LL('可是它太大，也太快，我追不上。你有船，对吧？', 'But this one\'s too big and too fast, and I can\'t keep up. You have a ship, don\'t you?')), tang(LL('这是描影布。看见影子就跟上去，待在里面别出来，布会自己描。', 'This is Shadowcloth. When you see the shadow, get inside it and stay there. The cloth does the tracing.')),
        tang(LL('我算过它的路线：深蓝海沟，熔岩河谷，积云回廊。三处都描到，就知道它是谁了。', 'I\'ve worked out its route: Deepblue Trench, Lava River Vale, Cumulus Gallery. Trace it at all three and we\'ll know who it is.'))],
      () => { give('lg_ray_cloth'); setStep(1); });
    } else if (s.step === 1) {
      say([count(s.sight) ? tang(LL(`描到 ${count(s.sight)} 处了？给我看看。……嗯。先别猜，猜了手就会画歪。`, `${count(s.sight)} traced so far? Let me see. ... Mm. Don't guess yet. Guess, and your hand goes crooked.`)) : tang(LL('影子走得比你慢一点点。跟着它走，别站着等。', 'The shadow is just a little slower than you. Walk with it. Don\'t stand and wait.')), tang(LL('还差：' + left() + '。', 'Still to go: ' + left() + '.'))]);
    } else if (s.step === 2) {
      say([tang(LL('铺开，铺开。', 'Spread it out. Go on, spread it out.')), LL('三段影子拼在一起，刚好合成一只生灵。弧形的翼，垂下的光幕，翘在背后的长尾。', 'Put together, the three pieces of shadow make a single creature: curved wings, hanging curtains of light, a long tail raised behind it.'), tang(LL('……鳐。一只在天上飞的鳐。', '... A ray. A ray that flies in the sky.')),
        tang(LL('尾巴上七盏灯，灭了一盏。影子不会骗人，那盏灯是真的没了。', 'Seven lamps on its tail, and one is out. Shadows don\'t lie. That lamp really is gone.')), tang(LL('这营地往里走，裂层遗迹，有一面石盘，刻的也是七盏灯。考古队谁都没弄懂。', 'Farther in from this camp, in the Splitstone Ruins, there\'s a stone dial with seven lamps carved on it. The dig team never made sense of it.')), tang(LL('他们缺一张图。你手上正好有。', 'What they needed was a picture. You happen to be holding one.'))], () => setStep(3));
    } else if (s.step === 3) say([tang(LL('石盘在裂层遗迹。碰一盏灯，旁边的也会跟着变。', 'The dial is in the Splitstone Ruins. Touch one lamp and the ones beside it change too.')), tang(LL('照布上的样子点：只有第四盏是灭的。', 'Make it look like the cloth: only the fourth one is out.'))]);
    else if (s.step === 4) say([tang(LL('灯壳、灯芯、灯火。还差：' + partsLeft() + '。', 'Shell, wick, flame. Still missing: ' + partsLeft() + '.')), tang(LL('摔碎的东西，总有人想把它拼回去。我喜欢这种人。', 'When a thing breaks, there\'s always someone who wants to put it back together. I like that sort of person.'))]);
    else if (s.step === 5) {
      if (!G.S.flags.boss_aeris) { say([tang(LL('三份都齐了？好。灯我能拼，挂灯的地方却只有一处：苍穹之巅。', 'All three pieces? Good. I can put the lamp together, but there\'s only one place to hang it: Firmament Peak.')), tang(LL('山顶归苍穹之翼管。先让它点头，再来找我。', 'The summit belongs to the Wings of the Firmament. Get its nod first, then come and find me.'))]); return; }
      say([tang(LL('坐。这活儿要慢。', 'Sit down. This is slow work.')), LL('她把灯芯穿进灯壳，再用笔尖托着那粒灯火，一点一点送进去。', 'She threads the wick into the shell, then lifts the grain of flame on the tip of her brush and eases it in, a little at a time.'), LL('灯没有亮。火在里面，安安静静的，像睡着了。', 'The lamp doesn\'t light. The flame sits inside, very quiet, as if asleep.'),
        tang(LL('不是坏了。它从来没在这么低的地方待过。', 'It isn\'t broken. It has just never been anywhere this low.')), tang(LL('山顶有座旧灯架。带上会御风的伙伴，让风把它吹醒。', 'There\'s an old lamp stand on the summit. Take a partner that can handle wind, and let the wind wake it.')), tang(LL('还有，夜里的灯会招东西来。守住它。', 'One more thing. A lamp at night draws company. Guard it.'))],
      () => { ['shell', 'wick', 'fire'].forEach((k) => { delete G.S.bag['lg_ray_' + k]; }); give('lg_ray_lamp'); setStep(6); });
    } else if (s.step === 6) say([tang(LL('山顶，灯架，风系的伙伴。三样都要有。', 'The summit, the lamp stand, a Gale partner. You need all three.')), tang(LL('我就不上去了。影子要站在底下，才看得全。', 'I won\'t come up. You have to stand below a shadow to see all of it.'))]);
    else if (s.step === 7) say([tang(LL('我在这儿都看见了，山顶亮了一下，像有人推开了窗。', 'I saw it from here. A light on the summit, as if someone had pushed open a window.')), tang(LL('去见它吧。别急着扔胶囊，先让它看清楚你是谁。', 'Go and meet it. Don\'t rush to throw a capsule. Let it get a good look at you first.'))]);
    else if (s.step === 8) {
      const mon = G.S.team.concat(G.S.box).find((m) => m.sp === SP);
      say([tang(LL('它跟你走了？', 'It came with you?')), mon ? LL(`${G.monName(mon)}的影子慢慢铺满了码头，盖住她的帽子，她的笔，和她脚边的布。`, `The shadow of ${G.monName(mon)} slowly covers the dock, over her hat, her brush, and the cloth at her feet.`) : LL('她看着你的神情，没有再问。', 'She looks at your face and asks nothing more.'), tang(LL('别动。就一下。', 'Don\'t move. Just for a second.')),
        LL('她在布上落了最后一笔。第四个圆点，亮的。', 'She puts the last stroke on the cloth. The fourth dot, and it\'s lit.'), tang(LL('我画了二十年影子，第一次是影子的主人自己停下来等我。', 'Twenty years I\'ve painted shadows. This is the first time the owner of one has stopped and waited for me.')),
        tang(LL('灯架上那盏灯别取下来。它现在跟着你，七颗星球的夜，总得有人留着灯。', 'Don\'t take down the lamp on that stand. It travels with you now, and someone has to leave a light on for seven planets\' nights.')), tang(LL('这幅给你。我去找下一片了。……下一片说不定更大。', 'This one\'s for you. I\'m off to find the next. ... The next might be even bigger.'))],
      () => { delete G.S.bag.lg_ray_cloth; delete G.S.bag.lg_ray_lamp; give('lg_ray_print'); setStep(9); });
    } else say([G.pick([tang(LL('你知道吗，那盏灯晚上会朝你的船那边偏。', 'Did you know? At night that lamp leans toward your ship.')), tang(LL('我还在等下一片影子。不急，影子总会来的。', 'I\'m still waiting for the next shadow. No hurry. There\'s always another shadow.')), tang(LL('它从码头上飞过去的时候，记得让它慢一点。我想再画一张。', 'When it flies over the dock, tell it to go slowly. I\'d like to paint it once more.'))])]);
  }
  const TANG_AT = { marea_1: [664, 430], terron_1: [356, 446], aeris_1: [506, 472] };
  function tangEnt(area) {
    const s = peek().step, here = s < 2 ? 'marea_1' : s < 5 ? 'terron_1' : 'aeris_1'; if (area !== here) return null;
    const e = { id: 'lg_ray_tang', x: TANG_AT[area][0], y: TANG_AT[area][1], label: WHO, h: 72, onClick: talk };
    if (s === 0 || s === 2 || (s === 5 && G.S.flags.boss_aeris) || s === 8) e.mark = '!';
    e.draw = drawTang(e); return e;
  }

  // ---------- the stone disc ----------
  const START = [0, 1, 1, 0, 1, 0, 0], GOAL = [1, 1, 1, 0, 1, 1, 1];
  const drawDisc = at((c, t) => {
    const lit = peek().step >= 4;
    disc(c, 0, 0, 46, 13, 'rgba(10,14,40,0.3)');
    shape(c, [[-34, 0], [-38, -30, -22, -52], [0, -66, 22, -52], [38, -30, 34, 0], [0, 8, -34, 0]], '#8d7a63', 1.8);
    shape(c, [[-27, -4], [-30, -28, -17, -46], [0, -57, 17, -46], [30, -28, 27, -4], [0, 2, -27, -4]], '#6b5a4a', 1.1);
    stroke(c, [[-20, -14], [-10, -26, 0, -25], [10, -26, 20, -14]], '#c9b28c', 1.6); stroke(c, [[0, -25], [3, -40, 14, -44]], '#c9b28c', 1.4); // the carved ray
    for (let i = 0; i < 7; i++) { const a = Math.PI * (1 - i / 6), x = Math.cos(a) * 21, y = -26 - Math.sin(a) * 20, on = lit ? 1 : START[i]; disc(c, x, y, 3.1, 3.1, on ? '#ffc65a' : '#3d342f', 1); if (on) glow(c, x, y, 11, '#ffb648', 0.45 + 0.15 * Math.sin(t * 2 + i)); }
    stroke(c, [[-30, -20], [-24, -12], [-27, -5]], 'rgba(20,28,60,0.4)', 1);
  });
  function openDisc() {
    if (peek().step > 3) { say([LL('七盏灯都亮着。石盘底下的字迹很淡：', 'All seven lamps are lit. The writing under the dial is very faint:'), LL('「一灯照一星。灯在天上走，夜就不长。」', '"One lamp to watch each star. While the lamps cross the sky, no night is long."')]); return; }
    let v = START.slice(); const el = (t, css, txt) => { const e = document.createElement(t); e.style.cssText = css; if (txt) e.textContent = txt; return e; };
    const body = el('div', 'text-align:center'), row = el('div', 'display:flex;gap:12px;justify-content:center;margin:14px 0 6px'), mini = el('div', 'display:flex;gap:7px;justify-content:center;align-items:center;font-size:13px;opacity:.9');
    body.append(el('div', 'line-height:1.7', LL('石盘上嵌着七粒灯石。碰一粒，它和左右相邻的都会一起变。', 'Seven lampstones are set in the dial. Touch one, and it changes together with the ones on either side.')), row, mini);
    mini.append(el('span', '', LL('描影布上的样子', 'On the Shadowcloth')), ...GOAL.map((g) => el('span', `width:13px;height:13px;border-radius:50%;border:1.5px solid #e8b15a;background:${g ? '#ffc65a' : 'transparent'}`)));
    const lamps = v.map((_, i) => { const b = el('button', ''); b.type = 'button'; b.className = 'lg-ray-lamp'; b.setAttribute('aria-label', LL(`第${i + 1}盏灯`, `Lamp ${i + 1}`)); b.onclick = () => press(i); row.append(b); return b; });
    let over = false, m = null;
    const paint = () => lamps.forEach((b, i) => { b.style.cssText = `width:52px;height:52px;border-radius:50%;cursor:pointer;border:3px solid ${v[i] ? '#ffe6a6' : '#6b5a4a'};background:${v[i] ? 'radial-gradient(circle at 38% 34%,#fff3c4,#ffb324 62%,#c9781a)' : 'radial-gradient(circle at 38% 34%,#5a4c44,#2e2734)'};box-shadow:${v[i] ? '0 0 16px #ffb32499' : 'none'}`; });
    const press = (i) => {
      if (over) return; [i - 1, i, i + 1].forEach((j) => { if (j >= 0 && j < 7) v[j] ^= 1; }); sfx('click'); paint();
      if (v.every((a, j) => a === GOAL[j])) { over = true; sfx('levelup'); setTimeout(() => { m.close(); solved(); }, 650); }
    };
    paint();
    m = G.ui.modal({ title: LL('七灯石盘', 'Seven-Lamp Stone Dial'), body, buttons: [{ label: LL('复原', 'Reset'), onClick: () => { if (!over) { v = START.slice(); paint(); } } }, { label: LL('离开', 'Leave'), onClick: (close) => { if (!over) close(); } }] });
  }
  function solved() {
    if (peek().step !== 3) return;
    setStep(4);
    say([LL('石盘震了一下，灰从缝里簌簌落下来，露出一圈刻画。', 'The dial shudders. Dust sifts out of its seams and uncovers a ring of carvings.'), LL('一只鳐在天上绕行，走过七颗星球，每颗星球上方都留着一盏灯。', 'A ray circles in the sky, passing seven planets, and leaves a lamp above each one.'), LL('第四幅画里打着雷。一盏灯从它的尾上脱落，在半空裂成三份。', 'In the fourth picture there is thunder. One lamp falls from its tail and breaks into three in midair.'),
      LL('最后一幅画，它还在绕。只是每次飞到霆云星上空，都要停下来，低头找一会儿。', 'In the last picture it is still circling. But each time it comes over Volta, it stops, lowers its head, and searches for a while.'), LL('刻痕指出了三处落点：炎心火山口，回声峡谷，雷鸣塔顶。', 'The marks show where the pieces fell: Flameheart Crater, Echo Canyon, Thunder Spire.')]);
  }

  // ---------- the three pieces ----------
  const gotPart = (k) => { const s = st(); s.part[k] = 1; if (count(s.part) >= 3 && s.step === 4) s.step = 5; give('lg_ray_' + k); saved(); };
  const allIn = () => (peek().step === 5 ? [LL('三份都齐了。棠溪说过，下一站她去穹风星的云阶码头。', 'You have all three pieces. Umber said her next stop was Cloudstep Dock on Aeria.')] : []);
  const drawShell = at((c, t) => {
    disc(c, 0, 0, 24, 6.5, 'rgba(10,14,40,0.3)'); shape(c, [[-24, 0], [-22, -12, -9, -12], [0, -18, 10, -11], [23, -10, 24, 0], [0, 7, -24, 0]], '#4a3436');
    glow(c, 0, -18, 34, '#ff7a2e', 0.5 + 0.16 * Math.sin(t * 3));
    shape(c, [[-11, -9], [-17, -27, -5, -36], [3, -40, 8, -33], [4, -29], [12, -25], [15, -14, 9, -8], [0, -4, -11, -9]], '#ff9a3c', 1.6);
    stroke(c, [[-7, -12], [-11, -25, -2, -33]], '#ffe0a0', 1.8); stroke(c, [[2, -10], [6, -18, 4, -26]], '#d9621f', 1.2);
    for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; c.globalAlpha = 0.35 * (1 - q); disc(c, -6 + i * 7 + Math.sin(q * 6 + i) * 3, -36 - q * 26, 3 + q * 4, null, '#f4e6dc'); }
    c.globalAlpha = 1;
  });
  function takeShell() {
    const mon = ally('tide');
    if (!mon) { say([LL('灯壳半埋在岩壳里，烧得通红，手伸过去半尺就得缩回来。', 'The lamp shell is half buried in the crust, glowing red. You can\'t get your hand within half a foot of it.'), LL('泼水不行，会炸裂。得有潮系的伙伴，让它一点一点凉下来。', 'Throwing water on it would crack it. You need a Tide partner to cool it down little by little.')]); return; }
    say([LL(`${G.monName(mon)}凑近灯壳，吐出一层细细的水雾。`, `${G.monName(mon)} leans in close and breathes a fine mist over the lamp shell.`), LL('嘶的一声。红色褪成橙色，橙色褪成琥珀色。', 'It hisses. Red fades to orange, and orange to amber.'), LL('你把它从岩壳里捧出来。它还是温的，像刚离开谁的身体。', 'You lift it out of the crust. It is still warm, as if it had only just left somebody\'s body.')], () => { gotPart('shell'); const l = allIn(); if (l.length) say(l); });
  }
  const wickSp = () => { let sp = 'rock_2a'; while (G.SPECIES[sp].evo && G.SPECIES[sp].evo.lv <= 36) sp = G.SPECIES[sp].evo.to; return sp; };
  const drawWick = (e) => (c, t) => {
    G.drawCreature(c, wickSp(), e.x, e.y, 84, { t, flip: (me().x || 0) > e.x });
    const f = (me().x || 0) > e.x ? 1 : -1, x = e.x + f * 40, y = e.y - 18; c.save(); c.lineCap = 'round'; // the silver thread between its claws
    stroke(c, [[x, y], [x + f * 4, y - 14, x + Math.sin(t * 2) * 4, y - 28]], INK, 4); stroke(c, [[x, y], [x + f * 4, y - 14, x + Math.sin(t * 2) * 4, y - 28]], '#eef4ff', 2); glow(c, x, y - 24, 18, '#bcd4ff', 0.6); c.restore();
  };
  function takeWick() {
    const sp = wickSp(), nm = G.SPECIES[sp].name;
    say([LL(`一只${nm}钳着一缕银丝，在石头上磨来磨去，磨得很认真。`, `A ${nm} has a silver thread in its pincers and is grinding it against a rock, very seriously.`), LL('它大概以为那是一根特别难咬断的草。', 'It probably takes it for a blade of grass that is unusually hard to bite through.'), LL('你伸手，它往后退了一步，钳子收得更紧。', 'You hold out a hand. It takes a step back and grips tighter.')], () => G.ui.confirm(LL(`和衔着灯芯的${nm}对战？`, `Battle the ${nm} holding the lamp wick?`), () => {
      const mon = G.makeMon(sp, 36); mon.nick = LL('护食的' + nm, 'Food-Guarding ' + nm); mon.atkMul = 0.85;
      G.startBattle({ kind: 'trainer', foes: [mon], name: LL('护食的' + nm, 'Food-Guarding ' + nm), canCatch: false, canRun: true, backdrop: G.PLANETS.terron.areas[1].backdrop, onEnd(res) {
        if (!res.win) { if (!res.ran) G.ui.toast(LL('灯芯还在它钳子里。养好精神再去一趟回声峡谷吧。', 'The wick is still in its pincers. Rest up, then go back to Echo Canyon.'), 3600); return; }
        if (peek().part.wick) return;
        gotPart('wick'); say([LL(`${nm}把银丝往你脚边一推，扭头去找真正的草了。`, `${nm} pushes the silver thread toward your feet and goes off to look for real grass.`), LL('灯芯在你手心里慢慢竖起来，指着天上。', 'The wick slowly stands up in your palm, pointing at the sky.')].concat(allIn()));
      } });
    }));
  }
  const NUM = [LL('一', 'One'), LL('二', 'Two'), LL('三', 'Three'), LL('四', 'Four'), LL('五', 'Five'), LL('六', 'Six'), LL('七', 'Seven')], still = { on: false, x: 0, y: 0, n: 0, at: 0, flash: 0 };
  const drawRod = at((c, t) => {
    disc(c, 0, 0, 26, 7, 'rgba(10,14,40,0.3)'); shape(c, [[-20, 0], [-14, -9], [14, -9], [20, 0], [0, 6, -20, 0]], '#56608c'); shape(c, [[-10, -9], [-7, -20], [7, -20], [10, -9]], '#6d78a8');
    shape(c, [[-15, -28], [-11, -20], [11, -20], [15, -28], [0, -23, -15, -28]], '#d9a24a'); stroke(c, [[0, -20], [0, -58]], INK, 4.4); stroke(c, [[0, -20], [0, -58]], '#e6c078', 2.4);
    const k = still.on ? (still.n + 1) / 7 : 0.25; glow(c, 0, -60, 16 + 26 * k, '#ffe9a0', 0.55 + 0.3 * Math.sin(t * 9)); disc(c, 0, -60, 2.6 + 3 * k, null, '#fff6cf', 1);
    if (still.on) { // wait without moving: one stroke of lightning per beat
      const p = me();
      if (G.ui.isBlocking()) still.at = t;
      else if (Math.hypot(p.x - still.x, p.y - still.y) > 4) { still.on = false; G.ui.toast(LL('你一动，火就散了。再来一次。', 'You moved, and the fire scattered. Try again.')); }
      else if (t - still.at > 1.1) { still.at = t; still.flash = t; G.fx.text(p.x, p.y - 80, NUM[still.n], '#ffe9a0'); sfx('ore'); if (++still.n >= 7) { still.on = false; fireDone(); } }
    }
    const q = t - still.flash; if (still.flash && q < 0.3) { c.globalAlpha = 1 - q / 0.3; const z = [[0, -62]]; for (let i = 1; i < 9; i++) z.push([Math.sin(i * 7.7 + still.n * 3) * 22, -62 - i * 46]); stroke(c, z, '#fff3b8', 5); stroke(c, z, '#ffffff', 2); c.globalAlpha = 1; }
  });
  function takeFire() {
    if (still.on) return;
    say([LL('塔顶立着一座旧灯座，铜针的尖上停着一粒火星，忽明忽暗。', 'An old lamp stand rises at the top of the spire. A spark sits on the tip of its copper needle, now bright, now dim.'), LL('第四盏灯照看的就是这颗星球。灯落了，火却没走，一直在等雷来喂它。', 'This is the planet the fourth lamp watched over. The lamp fell, but its fire never left. It has been waiting for thunder to feed it.'), LL('灯座上刻着一行小字：「雷落七下，人不动，火自来。」', 'A small line is carved on the stand: "Seven strokes of thunder. Stand still, and the fire will come."')],
      () => G.ui.confirm(LL('站在灯座旁，等雷落七下？（倒数时不要走动）', 'Stand by the lamp stand and wait for seven strokes of thunder? (Don\'t move during the count.)'), () => { const p = me(); Object.assign(still, { on: true, x: p.x, y: p.y, n: 0, at: G.t }); G.ui.toast(LL('别动……', 'Don\'t move...'), 1500); }));
  }
  function fireDone() {
    if (peek().part.fire) return;
    sfx('levelup'); gotPart('fire');
    say([LL('第七道雷落下来，没有声音。', 'The seventh bolt comes down without a sound.'), LL('火星离开铜针，飘过来，停在你的指尖上。一点也不烫。', 'The spark leaves the needle, drifts over, and settles on your fingertip. It isn\'t hot at all.')].concat(allIn()));
  }

  // ---------- the summit ----------
  const STAND = [598, 490], drawStand = at((c, t) => {
    const s = peek().step, lit = s >= 7;
    disc(c, 0, 0, 22, 6, 'rgba(10,14,40,0.34)'); shape(c, [[-17, 0], [-12, -8], [12, -8], [17, 0], [0, 5, -17, 0]], '#7d86ac'); stroke(c, [[0, -7], [-2, -40, 0, -66], [4, -86, 20, -82]], INK, 6); stroke(c, [[0, -7], [-2, -40, 0, -66], [4, -86, 20, -82]], '#c3a162', 3.4);
    stroke(c, [[0, -50], [-11, -54, -10, -64]], INK, 4); stroke(c, [[0, -50], [-11, -54, -10, -64]], '#c3a162', 2);
    if (!lit) { c.globalAlpha = 0.5; stroke(c, [[20, -82], [21, -76]], '#e6c078', 2); c.globalAlpha = 1; return; }
    c.translate(20, -82); c.rotate(Math.sin(t * 1.4) * 0.12); glow(c, 0, 18, 62 + 5 * Math.sin(t * 2.3), '#ffb648', 0.6); stroke(c, [[0, 0], [0, 8]], INK, 2);
    shape(c, [[-4, 8], [4, 8], [13, 14, 9, 25], [5, 31, 0, 31], [-5, 31, -9, 25], [-13, 14, -4, 8]], '#ffb32c', 1.6); shape(c, [[0, 13], [5, 19, 0, 27], [-5, 19, 0, 13]], '#fff6cf', 0);
  });
  const mins = () => { const s = Math.ceil(away() / 1000); return s > 60 ? LL(`约 ${Math.ceil(s / 60)} 分钟`, `about ${Math.ceil(s / 60)} minutes`) : LL(`约 ${s} 秒`, `about ${s} seconds`); };
  function useStand() {
    const s = st().step;
    if (s >= 8) { say([LL('第四盏灯稳稳地亮着。', 'The fourth lamp burns steadily.'), LL('山下的码头、更远的航线，都能看见这一点光。', 'They can see this bit of light from the dock below, and from shipping lanes much farther out.')]); return; }
    if (s === 7) { say(away() ? [LL('灯焰一直朝着一个方向偏，慢慢地转。它在绕圈，没有走远。', 'The flame keeps leaning one way, slowly turning. It is circling. It hasn\'t gone far.'), LL(`照这个速度，${mins()}后它会再经过这里。`, `At this rate, it will pass here again in ${mins()}.`)] : [LL('灯亮着，它就在风眼上方，低头看着这点光。', 'The lamp is lit, and it hovers above the Wind\'s Eye, looking down at this bit of light.')]); return; }
    if (s < 6) { say([LL('一座旧灯架，钩子上空空的。风从钩子里穿过去，发出很轻的哨声。', 'An old lamp stand, its hook empty. The wind passes through the hook with a very soft whistle.')]); return; }
    const mon = ally('gale');
    if (!mon) { say([LL('你把灯挂上去。风太乱，灯晃来晃去，火始终不肯醒。', 'You hang the lamp. The wind is too wild. The lamp swings back and forth, and the flame won\'t wake.'), LL('得有风系的伙伴，把风理顺了才行。', 'It will take a Gale partner to smooth the wind out.')]); return; }
    say([LL(`你挂好灯，${G.monName(mon)}绕着灯架飞起一圈稳稳的风。`, `You hang the lamp, and ${G.monName(mon)} circles the stand, raising a ring of steady wind.`), LL('灯壳里亮了一下，又一下。', 'Something glows inside the shell. Then again.'), LL('云海里也亮了。一对，两对，许多对眼睛，正朝着灯光过来。', 'Something glows in the cloud sea too. One pair, two pairs, many pairs of eyes, all coming toward the light.')], () => G.ui.confirm(LL('守住灯，迎战逐光的夜群？（连续 3 只星灵）', 'Guard the lamp and face the Light-Chasing Night Pack? (3 Lumens in a row)'), () => {
      const foes = [['plain_2b', 43], ['star_1b', 44], ['gale_1c', 45]].map(([sp, lv]) => { while (G.SPECIES[sp].evo && G.SPECIES[sp].evo.lv <= lv) sp = G.SPECIES[sp].evo.to; const m = G.makeMon(sp, lv); m.atkMul = 0.85; return m; });
      G.startBattle({ kind: 'trainer', foes, name: LL('逐光的夜群', 'Light-Chasing Night Pack'), canCatch: false, canRun: true, backdrop: G.PLANETS.aeris.areas[2].backdrop, onEnd(res) {
        if (!res.win) { G.ui.toast(LL('你护着灯退了下来。灯没碎，随时可以再挂一次。', 'You shield the lamp and fall back. It isn\'t broken. You can hang it again anytime.'), 3600); return; }
        if (peek().step !== 6) return;
        delete G.S.bag.lg_ray_lamp; arrive.at = Infinity; setStep(7); sfx('buff');
        say([LL('夜群散了。灯，亮了。', 'The night pack scatters. The lamp is lit.'), LL('山顶一下子安静下来。影子先到，盖住了台阶，盖住了你。', 'The summit goes quiet all at once. The shadow comes first, over the steps, over you.'), LL('然后，影子的主人第一次落了下来。', 'Then, for the first time, the shadow\'s owner comes down.')], () => { arrive.at = G.t; setTimeout(landed, 2800); });
      } });
    }));
  }
  function landed() {
    if (G.sceneName !== 'world' || me().area !== 'aeris_3' || G.ui.isBlocking()) return;
    say([LL('极光从它的翼骨上垂着，几乎碰到云面。它看着灯，数了一遍自己的尾巴：一，二，三……', 'Aurora hangs from the bones of its wings, almost brushing the clouds. It looks at the lamp and counts along its own tail: one, two, three...'), LL('数到第四个，它停住。那一盏，也跟着亮了。', 'At the fourth it stops. And that one lights up too.'), LL('它转过头来看你。', 'It turns its head and looks at you.')]);
  }
  const arrive = { at: -99 };
  const drawRay = (e) => (c, t) => {
    const k = G.clamp((t - arrive.at) / 2.6, 0, 1), q = 1 - (1 - k) * (1 - k), y = e.y - 6 - (1 - q) * 330 + Math.sin(t * 1.1) * 4;
    c.save(); for (let i = 0; i < 3; i++) glow(c, e.x - 60 + i * 60, e.y - 70, 120, ['#2fd39a', '#38bfd8', '#ff86b8'][i], (0.2 + 0.08 * Math.sin(t * 0.9 + i * 2)) * q); c.restore();
    G.drawCreature(c, SP, e.x, y, 142, { t, flip: (me().x || 0) > e.x, noShadow: true, alpha: Math.min(1, k * 3) });
  };
  let met = false;
  function meet() {
    if (peek().step !== 7 || away()) return;
    const go = () => G.ui.confirm(LL('与巡天光鳐对战？（它的灯不灭，不会睡着；高级的胶囊更有把握）', 'Battle Auroray? (Its lamps never go out, so it can\'t be put to sleep. Better capsules give you a better chance.)'), () => {
      const mon = G.makeMon(SP, 50); mon.iv = Math.max(mon.iv, 20); mon.atkMul = 0.68; mon.defMul = 1.8; // tougher here than in the team, so there is time to weaken and catch it
      G.startBattle({ kind: 'wild', foes: [mon], name: G.SPECIES[SP].name, canCatch: true, canRun: true, backdrop: G.PLANETS.aeris.areas[2].backdrop, onEnd(res) {
        const s = st();
        if (res.caught) { delete res.caught.atkMul; delete res.caught.defMul; setStep(8); sfx('win'); say([LL('胶囊合上的时候，七盏灯在里面依次亮了一遍。', 'As the capsule closes, seven lamps light up inside it, one after another.'), LL('灯架上的第四盏灯轻轻晃了晃，像是在答应它。', 'The fourth lamp sways a little on its stand, as if answering.'), LL('山下码头那位画影子的人，一定很想知道结果。', 'Down at the dock there is a painter of shadows who will want to know how it went.')]); }
        else if (res.win) { s.back = Date.now() + AWAY; saved(); say([LL('它收起光幕，沉进云海里。', 'It folds its curtains of light and sinks into the cloud sea.'), LL('灯架上的灯没有灭，灯焰朝着它离开的方向偏过去。', 'The lamp on the stand hasn\'t gone out. Its flame leans the way it went.'), LL('它还在绕圈。过几分钟，会再回到这里。', 'It is still circling. In a few minutes it will be back here.')]); }
        else { saved(); G.ui.toast(res.ran ? LL('它没有追来，只是绕着灯又飞了一圈。', 'It doesn\'t come after you. It only flies once more around the lamp.') : LL('它把光幕收了收，落回风眼上，等你养好伤再来。', 'It draws in its curtains of light and settles back over the Wind\'s Eye, to wait until you have recovered.'), 3600); }
      } });
    });
    if (met) { go(); return; }
    met = true;
    say([LL('它低下头，长尾从背后探过来，最亮的那盏灯停在你面前，照了照你的脸。', 'It lowers its head. The long tail reaches around from behind, and the brightest lamp stops in front of you and lights your face.'), LL('光很暖。它在看：把灯还给它的，是个什么样的人。', 'The light is warm. It is looking to see what sort of person gave its lamp back.'), LL('接着它退开一步，光幕哗地展开。这也是一种问法。', 'Then it takes a step back and throws its curtains of light wide open. This, too, is a way of asking.')], go);
  }

  // ---------- area entries ----------
  const prop = (id, x, y, draw, o) => { const e = Object.assign({ id: 'lg_ray_' + id, x, y }, o); e.draw = draw(e); return e; };
  G.worldExt = G.worldExt || [];
  G.worldExt.push((planet, area) => {
    if (!open()) return [];
    const s = peek(), n = s.step, out = [tangEnt(area)];
    if (n === 1 && SIGHT[area] && !s.sight[area]) out.push(sightEnt(area), ringEnt(area));
    else if (n < 8 && planet !== 'verda' && /_2$/.test(area) || (n === 0 && area === 'marea_1')) out.push(ambientEnt());
    if (area === 'terron_3' && n >= 3) out.push(prop('disc', 580, 436, drawDisc, { hw: 38, h: 62, label: LL('七灯石盘', 'Seven-Lamp Stone Dial'), mark: n === 3 ? '?' : null, onClick: openDisc }));
    if (n === 4) {
      if (area === 'pyra_3' && !s.part.shell) out.push(prop('shell', 330, 452, drawShell, { hw: 26, h: 44, label: LL('烧红的灯壳', 'Red-Hot Lamp Shell'), mark: '?', onClick: takeShell }));
      if (area === 'terron_2' && !s.part.wick) out.push(prop('wick', 702, 428, drawWick, { hw: 40, h: 74, label: LL('衔着银丝的星灵', 'Lumen Holding a Silver Thread'), mark: '?', onClick: takeWick }));
      if (area === 'volta_3' && !s.part.fire) out.push(prop('fire', 590, 500, drawRod, { hw: 24, h: 66, label: LL('旧灯座', 'Old Lamp Stand'), mark: still.on ? null : '?', onClick: takeFire }));
    }
    if (area === 'aeris_3' && G.S.flags.boss_aeris) {
      out.push(prop('stand', ...STAND, drawStand, { hw: 24, h: 88, label: n >= 7 ? LL('第四盏灯', 'The Fourth Lamp') : LL('旧灯架', 'Old Lamp Stand'), mark: n === 6 ? '!' : null, onClick: useStand }));
      if (n === 7 && !away() && arrive.at < Infinity) out.push(prop('ray', 436, 404, drawRay, { hw: 92, h: 176, onClick: meet }), { id: 'lg_ray_name', x: 436, y: 400, hw: -1, h: 4, label: LL('巡天光鳐  Lv.50', 'Auroray  Lv.50'), mark: '!' });
    }
    return out;
  });
  G.on('enterArea', (d) => {
    still.on = false; if (arrive.at === Infinity) arrive.at = -99;
    const s = peek(); if (open() && s.step === 1 && SIGHT[d.area] && !s.sight[d.area]) setTimeout(() => { if (G.sceneName === 'world') G.ui.toast(LL('描影布在包里颤了一下。影子经过时，跟着它走，待在里面。', 'The Shadowcloth stirs in your bag. When the shadow passes, walk with it and stay inside.'), 4200); }, 1600);
  });
})();
