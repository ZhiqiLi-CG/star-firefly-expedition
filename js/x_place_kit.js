// Shared helpers of the place stories js/x_place_<placeid>.js (load this file before them, after quests.js and scene_world.js).
// Nothing here is content: state, dialogue, log entries, people drawing, and the panel in which the small activities run.
//   State: G.S.flags.pl_st[placeId] = { s: story step, day, n: paid rounds today, best }   (missing = not started)
(function () {
  'use strict';
  const G = window.G, TAU = Math.PI * 2, INK = '#1c2142', FONT = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
  const DAILY = 3; // rounds per place and day that pay; more rounds are free play

  // ---------- state ----------
  const EMPTY = { s: 0 };
  const peek = (id) => (G.S && G.S.flags && G.S.flags.pl_st && G.S.flags.pl_st[id]) || EMPTY; // reading never writes to the save
  function state(id) {
    const f = G.S.flags; if (!f.pl_st || typeof f.pl_st !== 'object') f.pl_st = {};
    return f.pl_st[id] || (f.pl_st[id] = { s: 0 });
  }
  const step = (id) => peek(id).s || 0;
  function go(id, s) { state(id).s = s; G.save(); G.quests.evaluate(); G.hud.refresh(); }

  // ---------- talking and sound ----------
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* sound is optional */ } };
  const snd = (n, k) => { try { G.terrain.snd(n, k); } catch (e) { /* sound is optional */ } };
  // lines: '说话人|内容', or plain text for the narrator
  const say = (lines, onDone) => G.ui.dialog(lines.map((l) => { const i = l.indexOf('|'); return i < 0 ? { s: '', t: l } : { s: l.slice(0, i), t: l.slice(i + 1) }; }), { onDone });
  const menu = (title, text, opts) => G.ui.modal({ title, compact: true, body: G.ui.el('p', { class: 'ui-confirm-text', text }),
    buttons: opts.map(([label, fn], i) => ({ label, primary: i === 0, onClick: (close) => { close(); if (fn) fn(); } })) });
  const world = (area) => { const w = G.sceneName === 'world' && G.worldState ? G.worldState() : null; return w && (!area || w.area.id === area) ? w : null; };

  // a log entry whose text always names the next thing to do
  function log(id, title, texts, reward, req) {
    const q = { id: 'pl_' + id, title, goal: texts.length - 1, value: () => step(id), reward, req, tag: LL('支线', 'Side') };
    Object.defineProperty(q, 'desc', { enumerable: true, get: () => texts[Math.min(step(id), texts.length - 1)] });
    G.quests.add(q);
  }

  // ---------- rewards of an activity: tab[tier] = { coins, item, n } ----------
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const left = (id) => (peek(id).day === today() ? Math.max(0, DAILY - (peek(id).n || 0)) : DAILY);
  function pay(id, tier, tab) {
    const r = state(id), g = tab[tier]; if (!g) return LL('这一回没有谢礼，再试一次吧。', 'No thanks to collect this time. Give it another try.');
    if (r.day !== today()) { r.day = today(); r.n = 0; }
    if (r.n >= DAILY) return LL('今天的谢礼已经领过三回，再玩就是图个高兴。', 'You have had today\'s three gifts of thanks. From here it is just for fun.');
    r.n++; G.S.coins += g.coins || 0; if (g.item) G.addItem(g.item, g.n || 1);
    G.save(); G.hud.refresh(); sfx('coin');
    return LL(`得到 ${g.coins} 星币${g.item ? `、${G.ITEMS[g.item].name}×${g.n || 1}` : ''}（今天还有 ${DAILY - r.n} 回谢礼）`, `Got ${g.coins} Star Coins${g.item ? ` and ${G.ITEMS[g.item].name} ×${g.n || 1}` : ''} (gifts left today: ${DAILY - r.n})`);
  }

  // ---------- drawing ----------
  const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0.01, r), 0, TAU); };
  const ell = (c, x, y, a, b, q) => { c.beginPath(); c.ellipse(x, y, Math.max(0.01, a), Math.max(0.01, b), q || 0, 0, TAU); };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const lin = (c, x0, y0, x1, y1, a, b) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  const ink = (c, fill, w) => { c.fillStyle = fill; c.fill(); c.lineWidth = w || 1.3; c.strokeStyle = INK; c.stroke(); };
  const line = (c, p, col, w) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  const poly = (c, p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) (i ? c.lineTo : c.moveTo).call(c, p[i], p[i + 1]); c.closePath(); };
  const limb = (c, p, col, w) => { line(c, p, INK, w + 2.4); line(c, p, col, w); };
  const shade = (c, rx) => { c.fillStyle = 'rgba(8,10,30,0.3)'; ell(c, 0, 0, rx, rx * 0.28); c.fill(); };
  function glow(c, x, y, r, rgb, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; circ(c, x, y, r); c.fill(); c.restore(); }
  function text(c, s, x, y, o) { o = o || {}; c.font = `${o.b ? '700 ' : ''}${o.size || 14}px ${FONT}`; c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.fillStyle = o.col || '#eaf2ff'; c.fillText(s, x, y); }

  // a person about 62 px tall, feet at (0, 0). P: skin, hair, c1/c2 coat, pants, shoe, w (breadth), old (grey brows, closed smile),
  // beard, and drawing functions mid(c, t) over the coat, hand(c, t) at the right hand (12, -24), hat(c, t, headY)
  const person = (P) => (c, t) => {
    const k = P.w || 1, hy = -49.6 + Math.sin(t * 1.8) * 0.4, skin = P.skin || '#f3cba6';
    shade(c, 14 * k);
    for (const s of [-1, 1]) { rr(c, s * 3.8 * k - 2.7, -18, 5.4, 15, 2); ink(c, P.pants || '#3c4168'); rr(c, s * 4.4 * k - 4, -5, 8, 5.4, 2.4); ink(c, P.shoe || '#5a3b2c'); }
    if (P.back) P.back(c, t, hy);
    limb(c, [-9 * k, -37, -12 * k, -30, -10.6 * k, -23], P.c1, 4.6);
    c.beginPath(); c.moveTo(-8 * k, -40); c.quadraticCurveTo(0, -43, 8 * k, -40); c.quadraticCurveTo(12 * k, -38, 11 * k, -28); c.lineTo(11.6 * k, -13); c.quadraticCurveTo(0, -9.4, -11.6 * k, -13); c.lineTo(-11 * k, -28); c.quadraticCurveTo(-12 * k, -38, -8 * k, -40); c.closePath();
    ink(c, lin(c, -10, -40, 10, -12, P.c1, P.c2), 1.4);
    if (P.mid) P.mid(c, t);
    limb(c, [9 * k, -37, 12.6 * k, -31, 12, -24], P.c1, 4.6); circ(c, -10.6 * k, -22, 2.3); ink(c, skin, 1.1); circ(c, 12, -23.4, 2.3); ink(c, skin, 1.1);
    if (P.hand) P.hand(c, t);
    if (P.hairBack) { ell(c, 0, hy + 3, 11.6, 12); ink(c, P.hair); }
    for (const s of [-1, 1]) { circ(c, s * 9.6, hy + 1.4, 2.1); ink(c, skin, 1); }
    circ(c, 0, hy, 9.8); ink(c, skin, 1.4);
    if (!P.bald) { c.beginPath(); c.moveTo(-10.2, hy + 1); c.quadraticCurveTo(-12, hy - 11, 0, hy - 11); c.quadraticCurveTo(12, hy - 11, 10.2, hy + 1); c.quadraticCurveTo(7, hy - 5, 1, hy - 3); c.quadraticCurveTo(-5, hy - 6.4, -10.2, hy + 1); c.closePath(); ink(c, P.hair, 1.2); }
    const blink = t % 4.3 < 0.13;
    for (const s of [-1, 1]) {
      if (blink || P.shut) { c.beginPath(); c.arc(s * 3.7, hy + 1, 1.7, 0.1 * Math.PI, 0.9 * Math.PI); c.strokeStyle = '#271d3c'; c.lineWidth = 1.2; c.stroke(); } else { ell(c, s * 3.7, hy + 1.4, 1.3, 1.8); c.fillStyle = '#271d3c'; c.fill(); circ(c, s * 3.7 - 0.5, hy + 0.6, 0.6); c.fillStyle = '#fff'; c.fill(); }
      ell(c, s * 6, hy + 4.2, 1.9, 1); c.fillStyle = 'rgba(255,105,120,0.3)'; c.fill();
    }
    if (P.beard) { c.beginPath(); c.moveTo(-9, hy + 2); c.quadraticCurveTo(-8, hy + 13, 0, hy + 13.6); c.quadraticCurveTo(8, hy + 13, 9, hy + 2); c.quadraticCurveTo(0, hy + 7, -9, hy + 2); c.closePath(); ink(c, P.beard, 1.2); }
    else { c.beginPath(); c.arc(0, hy + 4.4, 1.7, 0.15 * Math.PI, 0.85 * Math.PI); c.strokeStyle = '#a04a4a'; c.lineWidth = 1; c.stroke(); }
    if (P.hat) P.hat(c, t, hy);
  };

  // an entry for G.worldExt; draw(c, t, hover) works in coordinates whose origin is the thing's foot
  const ent = (id, x, y, hw, h, label, mark, draw, onClick) => ({ id: 'pl_' + id, x, y, hw, h, label, mark, onClick,
    draw(c, t, hov) { c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round'; draw(c, t, hov); c.restore(); } });

  // ---------- the panel of an activity ----------
  // o: { id, title, how, start() → run, tick(run, dt), draw(c, run, t), down(run, x, y), move(run, x, y), key(run, key),
  //      status(run) → text, buttons: [[label, fn(run)]], prize: tab, pass: tier the story needs, onPass }
  // A round ends when tick / down / a button calls run.end(tier, text). The panel can be closed at any time.
  const W = 720, H = 320;
  function board(o) {
    const el = G.ui.el, cv = el('canvas', { width: W * 2, height: H * 2, 'aria-label': o.title, style: `width:${W}px;height:${H}px;display:block;margin:0 auto;border-radius:12px;touch-action:none;cursor:pointer` }), c = cv.getContext('2d');
    const info = el('div', { style: 'flex:1;min-height:40px;line-height:20px;font-size:14px;display:flex;align-items:center', text: o.how });
    const play = el('button', { class: 'btn primary small', text: LL('开始', 'Start'), onclick: () => begin() });
    const extra = (o.buttons || []).map(([label, fn]) => el('button', { class: 'btn small', text: label, disabled: true, onclick: () => { if (run && !run.over) fn(run); } }));
    let run = null, open = true, passed = false, last = performance.now();
    const demo = o.start();
    const busy = () => { extra.forEach((b) => { b.disabled = !run || run.over; }); play.style.display = run && !run.over ? 'none' : ''; };
    function begin() {
      run = o.start(); run.t = 0; run.over = false; sfx('click');
      run.end = (tier, msg) => {
        if (run.over) return; run.over = true;
        const r = state(o.id); if (tier > (r.best || 0)) r.best = tier;
        run.msg = msg; run.got = pay(o.id, tier, o.prize); if (tier) sfx('win'); else sfx('fail');
        if (o.onPass && tier >= (o.pass || 1)) passed = true;
        G.save(); play.textContent = LL('再来一次', 'Again'); info.textContent = passed ? LL('关上面板，接着说正事。', 'Close the panel and get back to business.') : o.how; busy();
      };
      api.run = run; busy();
    }
    const at = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); if (cv.setPointerCapture) { try { cv.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ } } if (run && !run.over && o.down) o.down(run, ...at(e)); });
    cv.addEventListener('pointermove', (e) => { if (run && !run.over && o.move) o.move(run, ...at(e)); });
    cv.addEventListener('pointerup', () => { if (run && !run.over && o.up) o.up(run); });
    const keys = (e) => { if (o.key && run && !run.over && o.key(run, e.key, e.type === 'keydown')) { e.preventDefault(); e.stopPropagation(); } };
    window.addEventListener('keydown', keys, true); window.addEventListener('keyup', keys, true);
    G.ui.modal({ title: o.title, wide: true, body: [el('div', { style: `display:flex;gap:10px;align-items:center;width:${W}px;margin:0 auto 8px` }, [info, ...extra, play]), cv],
      onClose: () => { open = false; api.run = null; window.removeEventListener('keydown', keys, true); window.removeEventListener('keyup', keys, true); if (passed) o.onPass(); } });
    busy();
    const loop = (now) => {
      if (!open || !cv.isConnected) { open = false; return; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (run && !run.over) { run.t += dt; if (o.tick) o.tick(run, dt); if (!run.over && o.status) { const s = o.status(run); if (info.textContent !== s) info.textContent = s; } }
      c.setTransform(2, 0, 0, 2, 0, 0); c.lineCap = c.lineJoin = 'round'; c.save(); o.draw(c, run || demo, now / 1000); c.restore();
      if (!run || run.over) {
        c.fillStyle = 'rgba(8,12,34,0.62)'; c.fillRect(0, 0, W, H);
        if (run) { text(c, run.msg, W / 2, H / 2 - 16, { size: 21, b: 1, col: '#ffe9a8' }); text(c, run.got, W / 2, H / 2 + 20, { size: 15 }); } else text(c, LL('点「开始」', 'Press "Start"'), W / 2, H / 2, { size: 21, b: 1, col: '#ffe9a8' });
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  const api = G.placeKit = { DAILY, INK, TAU, W, H, peek, state, step, go, sfx, snd, say, menu, world, log, left, pay, person, ent, board, run: null,
    d: { circ, ell, rr, lin, ink, line, poly, limb, shade, glow, text } };
})();
