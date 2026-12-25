// Extra 'match' — 星灵翻翻乐: memory pair-matching mini-game.
(function () {
  const ID = 'match';
  const DIFFS = [
    { id: 'easy', label: LL('轻松 4×3', 'Easy 4×3'), cols: 4, rows: 3, base: 40 },
    { id: 'mid', label: LL('标准 4×4', 'Standard 4×4'), cols: 4, rows: 4, base: 70 },
    { id: 'hard', label: LL('挑战 6×4', 'Hard 6×4'), cols: 6, rows: 4, base: 110 },
  ];
  const DAILY_CAP = 6;
  const STAR_MULT = { 1: 0.6, 2: 0.8, 3: 1 };

  // ---------- style ----------
  const css = `
.x_match-wrap{display:flex;flex-direction:column;align-items:center;gap:10px;min-height:380px}
.x_match-bar{display:flex;gap:18px;align-items:center;justify-content:center;flex-wrap:wrap}
.x_match-bar b{color:#ffd95a}
.x_match-grid{display:grid;gap:8px;justify-content:center;perspective:900px}
.x_match-card{width:76px;height:84px;padding:0;border:none;background:none;cursor:pointer;position:relative;outline:none}
.x_match-card:focus-visible .x_match-face{box-shadow:0 0 0 3px #ffd95a}
.x_match-inner{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .45s}
.x_match-card.up .x_match-inner,.x_match-card.done .x_match-inner{transform:rotateY(180deg)}
.x_match-face{position:absolute;inset:0;border-radius:10px;backface-visibility:hidden;-webkit-backface-visibility:hidden;
  display:flex;align-items:center;justify-content:center;border:2px solid #2c4a6e;background:#12233d;overflow:hidden}
.x_match-face.front{transform:rotateY(180deg);background:radial-gradient(circle at 50% 40%,#27456b,#13243f)}
.x_match-card.done .x_match-face.front{border-color:#ffd95a;box-shadow:0 0 12px rgba(255,217,90,.55)}
.x_match-card.bad .x_match-face.front{border-color:#e0605a}
.x_match-card:hover:not(.up):not(.done) .x_match-face.back{border-color:#5fe0c8}
.x_match-card canvas{display:block;width:100%;height:100%}
.x_match-menu{display:flex;flex-direction:column;gap:10px;align-items:stretch;width:420px;max-width:100%}
.x_match-menu .btn{display:flex;justify-content:space-between;gap:16px}
.x_match-stars{font-size:34px;color:#ffd95a;letter-spacing:6px}
.x_match-stars .off{color:#3b4b66}
@media (prefers-reduced-motion: reduce){.x_match-inner{transition:none}}
`;
  function injectStyle() {
    if (document.getElementById('x_match-style')) return;
    const s = document.createElement('style');
    s.id = 'x_match-style'; s.textContent = css;
    document.head.appendChild(s);
  }

  // ---------- state ----------
  function today() {
    const d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function store() {
    let s = G.S.x_match;
    if (!s || typeof s !== 'object') s = G.S.x_match = {};
    if (!s.best) s.best = {};
    if (s.day !== today()) { s.day = today(); s.played = 0; }
    if (typeof s.played !== 'number') s.played = 0;
    return s;
  }
  function pool() {
    let ids = Object.keys(G.S.seen || {}).filter((id) => G.SPECIES[id]);
    if (ids.length < 12) {
      const extra = ['moss_1a', 'tide_1a', 'flame_1a'].concat(Object.keys(G.SPECIES).filter((id) => /_1a$/.test(id)));
      extra.forEach((id) => { if (G.SPECIES[id] && !ids.includes(id)) ids.push(id); });
    }
    if (ids.length < 12) Object.keys(G.SPECIES).forEach((id) => { if (ids.length < 12 && !ids.includes(id)) ids.push(id); });
    return ids;
  }
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function fmt(sec) {
    sec = Math.floor(sec);
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }
  const sfx = (n) => { try { G.audio.sfx && G.audio.sfx(n); } catch (e) {} };

  // ---------- drawing ----------
  function drawBack(cv) {
    const c = cv.getContext('2d'), w = cv.width, h = cv.height;
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#16305a'); bg.addColorStop(1, '#0b172c');
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    // faint stars
    c.fillStyle = 'rgba(160,220,255,.35)';
    [[8, 10], [52, 14], [14, 62], [56, 56], [30, 6], [44, 70]].forEach(([x, y]) => c.fillRect(x * w / 64, y * h / 72, 2, 2));
    const cx = w / 2, cy = h / 2 + 4;
    // glow
    const g = c.createRadialGradient(cx, cy + 6, 2, cx, cy + 6, 26);
    g.addColorStop(0, 'rgba(255,230,110,.9)'); g.addColorStop(1, 'rgba(255,230,110,0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy + 6, 26, 0, Math.PI * 2); c.fill();
    // wings
    c.fillStyle = 'rgba(95,224,200,.75)';
    c.beginPath(); c.ellipse(cx - 11, cy - 6, 12, 6, -0.6, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(cx + 11, cy - 6, 12, 6, 0.6, 0, Math.PI * 2); c.fill();
    // body
    c.fillStyle = '#243b5e';
    c.beginPath(); c.ellipse(cx, cy - 4, 5, 9, 0, 0, Math.PI * 2); c.fill();
    // lamp
    c.fillStyle = '#ffe66e';
    c.beginPath(); c.ellipse(cx, cy + 10, 8, 10, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff6c0';
    c.beginPath(); c.ellipse(cx - 2, cy + 7, 3, 4, 0, 0, Math.PI * 2); c.fill();
    // antennae
    c.strokeStyle = '#5fe0c8'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(cx - 2, cy - 12); c.quadraticCurveTo(cx - 8, cy - 22, cx - 12, cy - 22);
    c.moveTo(cx + 2, cy - 12); c.quadraticCurveTo(cx + 8, cy - 22, cx + 12, cy - 22); c.stroke();
  }
  function drawFace(cv, sp) {
    const c = cv.getContext('2d');
    c.clearRect(0, 0, cv.width, cv.height);
    try {
      if (G.drawCreature) G.drawCreature(c, sp, cv.width / 2, cv.height - 8, cv.height * 0.62, {});
      else throw 0;
    } catch (e) {
      c.fillStyle = '#9aa7bd'; c.beginPath(); c.arc(cv.width / 2, cv.height / 2, 18, 0, Math.PI * 2); c.fill();
    }
  }

  // ---------- main ----------
  function open() {
    injectStyle();
    const timers = { tick: null, flip: null };
    let closed = false;
    const body = G.ui.el('div', { class: 'x_match-wrap' });
    const m = G.ui.modal({
      title: LL('星灵翻翻乐', 'Lumen Match-Up'), body, wide: true, buttons: [],
      onClose() { closed = true; clearInterval(timers.tick); clearTimeout(timers.flip); },
    });

    function menu() {
      clearInterval(timers.tick); clearTimeout(timers.flip);
      const st = store();
      const left = Math.max(0, DAILY_CAP - st.played);
      body.innerHTML = '';
      body.appendChild(G.ui.el('div', { class: 'muted', text: LL('翻开两张相同的星灵牌即可配对，步数越少星级越高。', 'Turn over two matching Lumen cards to make a pair. Fewer moves, more stars.') }));
      body.appendChild(G.ui.el('div', {
        class: 'muted',
        text: left > 0 ? LL(`今日奖励次数：还剩 ${left} / ${DAILY_CAP}`, `Rewards left today: ${left} / ${DAILY_CAP}`) : LL(`今日 ${DAILY_CAP} 次奖励已领完，仍可继续游玩，但不再获得星币。`, `You've claimed all ${DAILY_CAP} rewards for today. You can keep playing, but you won't earn Star Coins.`),
      }));
      const box = G.ui.el('div', { class: 'x_match-menu' });
      DIFFS.forEach((d) => {
        const b = st.best[d.id];
        box.appendChild(G.ui.el('button', {
          class: 'btn primary',
          onclick: () => { sfx('click'); start(d); },
        }, [
          G.ui.el('span', { text: d.label }),
          G.ui.el('span', { class: 'muted', text: b ? LL(`最佳 ${b.moves} 步 · ${fmt(b.time)}`, `Best: ${b.moves} moves · ${fmt(b.time)}`) : LL('暂无记录', 'No record yet') }),
        ]));
      });
      body.appendChild(box);
    }

    function start(d) {
      clearInterval(timers.tick); clearTimeout(timers.flip);
      const n = d.cols * d.rows / 2;
      const ids = shuffle(pool()).slice(0, n);
      while (ids.length < n) ids.push(ids[ids.length % Math.max(1, ids.length)] || 'moss_1a'); // tiny pool safety
      const deck = shuffle(ids.concat(ids).map((sp, i) => ({ sp, i })));
      const run = { moves: 0, found: 0, streak: 0, bonus: 0, t0: 0, started: false, lock: false, first: null };
      const cards = [];

      const movesEl = G.ui.el('b', { text: '0' });
      const timeEl = G.ui.el('b', { text: '0:00' });
      const comboEl = G.ui.el('b', { text: '0' });
      const pairEl = G.ui.el('b', { text: `0/${n}` });
      body.innerHTML = '';
      body.appendChild(G.ui.el('div', { class: 'x_match-bar' }, [
        G.ui.el('span', {}, [LL('步数 ', 'Moves '), movesEl]), G.ui.el('span', {}, [LL('用时 ', 'Time '), timeEl]),
        G.ui.el('span', {}, [LL('连击 ', 'Combo '), comboEl]), G.ui.el('span', {}, [LL('配对 ', 'Pairs '), pairEl]),
        G.ui.el('button', { class: 'btn small', text: LL('返回', 'Back'), onclick: () => { sfx('click'); menu(); } }),
      ]));
      const grid = G.ui.el('div', { class: 'x_match-grid', style: `grid-template-columns:repeat(${d.cols},76px)` });
      body.appendChild(grid);

      deck.forEach((c) => {
        const back = document.createElement('canvas'); back.width = 76; back.height = 84;
        const front = document.createElement('canvas'); front.width = 76; front.height = 84;
        drawBack(back); drawFace(front, c.sp);
        const sp = G.SPECIES[c.sp];
        const btn = G.ui.el('button', { class: 'x_match-card', type: 'button', 'aria-label': LL('卡牌', 'Card') }, [
          G.ui.el('div', { class: 'x_match-inner' }, [
            G.ui.el('div', { class: 'x_match-face back' }, [back]),
            G.ui.el('div', { class: 'x_match-face front', title: sp ? sp.name : '' }, [front]),
          ]),
        ]);
        c.btn = btn; c.state = 'down';
        btn.onclick = () => flip(c);
        cards.push(c); grid.appendChild(btn);
      });

      function flip(c) {
        if (closed || run.lock || c.state !== 'down') return;
        if (!run.started) {
          run.started = true; run.t0 = Date.now();
          timers.tick = setInterval(() => { timeEl.textContent = fmt((Date.now() - run.t0) / 1000); }, 250);
        }
        sfx('click');
        c.state = 'up'; c.btn.classList.add('up');
        if (!run.first) { run.first = c; return; }
        const a = run.first, b = c; run.first = null;
        run.moves++; movesEl.textContent = run.moves;
        if (a.sp === b.sp) {
          a.state = b.state = 'done';
          [a, b].forEach((x) => { x.btn.classList.remove('up'); x.btn.classList.add('done'); });
          run.found++; run.streak++;
          if (run.streak > 1) run.bonus += 3 * (run.streak - 1);
          comboEl.textContent = run.streak; pairEl.textContent = `${run.found}/${n}`;
          sfx('coin');
          if (run.found === n) finish();
        } else {
          run.streak = 0; comboEl.textContent = 0;
          run.lock = true; sfx('error');
          a.btn.classList.add('bad'); b.btn.classList.add('bad');
          timers.flip = setTimeout(() => {
            [a, b].forEach((x) => { x.state = 'down'; x.btn.classList.remove('up', 'bad'); });
            run.lock = false;
          }, 800);
        }
      }

      function finish() {
        clearInterval(timers.tick);
        const secs = (Date.now() - run.t0) / 1000;
        const st = store();
        const stars = run.moves <= n * 1.5 ? 3 : run.moves <= n * 2.3 ? 2 : 1;
        const rewarded = st.played < DAILY_CAP;
        let coins = 0;
        if (rewarded) {
          coins = Math.round(d.base * STAR_MULT[stars] + Math.min(30, run.bonus));
          coins = G.clamp(coins, 30, 200);
          G.S.coins += coins; st.played++;
        }
        const old = st.best[d.id];
        const record = !old || run.moves < old.moves || (run.moves === old.moves && secs < old.time);
        if (record) st.best[d.id] = { moves: run.moves, time: Math.round(secs * 10) / 10 };
        G.save(); G.hud.refresh();
        sfx(stars >= 2 ? 'levelup' : 'coin');
        setTimeout(() => {
          if (closed) return;
          body.innerHTML = '';
          body.appendChild(G.ui.el('div', { class: 'title', text: LL('全部配对成功！', 'All pairs matched!') }));
          body.appendChild(G.ui.el('div', { class: 'x_match-stars' },
            [1, 2, 3].map((k) => G.ui.el('span', { class: k <= stars ? '' : 'off', text: '★' }))));
          body.appendChild(G.ui.el('div', { text: LL(`${d.label} · ${run.moves} 步 · 用时 ${fmt(secs)} · 连击奖励 ${Math.min(30, run.bonus)}`, `${d.label} · ${run.moves} moves · Time ${fmt(secs)} · Combo bonus ${Math.min(30, run.bonus)}`) }));
          body.appendChild(G.ui.el('div', rewarded
            ? { class: 'big', html: LL(`获得星币 <b style="color:#ffd95a">+${coins}</b>（今日第 ${st.played}/${DAILY_CAP} 次奖励）`, `Earned <b style="color:#ffd95a">+${coins}</b> Star Coins (reward ${st.played}/${DAILY_CAP} today)`) }
            : { class: 'muted', text: LL(`今日 ${DAILY_CAP} 次奖励已领完，本局仅供娱乐，不再获得星币。`, `You've claimed all ${DAILY_CAP} rewards for today. This round was just for fun, with no Star Coins.`) }));
          if (record) body.appendChild(G.ui.el('div', { class: 'badge', text: LL('新纪录！', 'New Record!') }));
          body.appendChild(G.ui.el('div', { class: 'row' }, [
            G.ui.el('button', { class: 'btn primary', text: LL('再玩一次', 'Play Again'), onclick: () => { sfx('click'); start(d); } }),
            G.ui.el('button', { class: 'btn', text: LL('选择难度', 'Difficulty'), onclick: () => { sfx('click'); menu(); } }),
          ]));
        }, 700);
      }
    }

    menu();
  }

  G.addExtra({ id: ID, label: LL('翻牌', 'Card Flip'), open });
})();
