// 星萤远征 extra: 每日 — 7-day check-in + 4 daily tasks (tracked via G.on events).
(function () {
  const ID = 'daily';

  // ---------- date helpers (real local day) ----------
  const pad = (n) => (n < 10 ? '0' : '') + n;
  const dstr = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => dstr(new Date());
  const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dstr(d); };
  const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = (seed) => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

  // ---------- data ----------
  const CHECKIN = [
    { coins: 150 },
    { items: { potion: 2 } },
    { coins: 250 },
    { items: { capsule: 3 } },
    { coins: 300, items: { potion2: 1 } },
    { coins: 400, items: { cure: 2 } },
    { coins: 500, items: { capsule3: 1 } },
  ];
  // ev = the event that advances the task
  const POOL = [
    { id: 'win3', ev: 'win', need: 3, text: LL('赢得 3 场战斗', 'Win 3 battles'), reward: { coins: 150 } },
    { id: 'win6', ev: 'win', need: 6, text: LL('赢得 6 场战斗', 'Win 6 battles'), reward: { coins: 300 } },
    { id: 'catch1', ev: 'caught', need: 1, text: LL('收容 1 只星灵', 'Befriend 1 Lumen'), reward: { coins: 150, items: { capsule: 1 } } },
    { id: 'catch2', ev: 'caught', need: 2, text: LL('收容 2 只星灵', 'Befriend 2 Lumens'), reward: { coins: 260, items: { capsule: 2 } } },
    { id: 'ore3', ev: 'ore', need: 3, text: LL('采集 3 块矿石', 'Collect 3 ore'), reward: { coins: 160 } },
    { id: 'heal1', ev: 'heal', need: 1, text: LL('在医疗舱修复一次队伍', 'Mend your team once in the Medbay'), reward: { coins: 80, items: { potion: 1 } } },
    { id: 'buy1', ev: 'buy', need: 1, text: LL('在商店购买 1 件物品', 'Buy 1 item from the shop'), reward: { coins: 100 } },
    { id: 'tower1', ev: 'towerFloor', need: 1, text: LL('通过试炼之塔的 1 层', 'Clear 1 floor of the Trial Tower'), reward: { coins: 220, items: { potion2: 1 } } },
    { id: 'talk3', ev: 'talk', need: 3, text: LL('与 3 位 NPC 交谈', 'Talk to 3 people'), reward: { coins: 120 } },
    { id: 'area3', ev: 'enterArea', need: 3, text: LL('进入 3 个区域', 'Enter 3 areas'), reward: { coins: 120, items: { battery: 1 } } },
  ];
  const BONUS = { coins: 600, items: { capsule2: 2, revive: 1 } };

  // ---------- state ----------
  function D() {
    let d = G.S.x_daily;
    if (!d || typeof d !== 'object') d = G.S.x_daily = {};
    if (!d.checkin) d.checkin = { last: '', streak: 0 };
    if (!d.tasks) d.tasks = { date: '', list: [], bonus: false };
    return d;
  }
  function pickTasks(date) {
    const r = rng(hashStr('firefly' + date));
    const idx = POOL.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
    const out = [], evs = {};
    for (const i of idx) { // avoid two tasks on the same event
      const p = POOL[i];
      if (evs[p.ev]) continue;
      evs[p.ev] = 1; out.push({ id: p.id, prog: 0, claimed: false, done: false });
      if (out.length === 4) break;
    }
    return out;
  }
  function ensureToday() {
    const d = D(), t = today();
    if (d.tasks.date !== t) { d.tasks = { date: t, list: pickTasks(t), bonus: false }; G.save(); }
    return d;
  }
  const poolOf = (id) => POOL.find((p) => p.id === id);
  // streak that is still alive (0 if a day was missed)
  function liveStreak(d) {
    const c = d.checkin;
    if (c.last === today() || c.last === yesterday()) return c.streak;
    return 0;
  }

  // ---------- rewards ----------
  function give(rw) {
    if (rw.coins) G.S.coins += rw.coins;
    if (rw.items) for (const k in rw.items) G.addItem(k, rw.items[k]);
    G.hud.refresh(); G.save();
    G.audio.sfx('coin');
  }
  function rwText(rw) {
    const a = [];
    if (rw.coins) a.push(LL(rw.coins + ' 星币', rw.coins + ' Star Coins'));
    if (rw.items) for (const k in rw.items) a.push((G.ITEMS[k] ? G.ITEMS[k].name : k) + '×' + rw.items[k]);
    return a.join(' + ');
  }

  // ---------- event tracking (top level) ----------
  let rerender = null; // set while the modal is open
  function bump(ev, n) {
    const d = ensureToday();
    let changed = false;
    d.tasks.list.forEach((t) => {
      const p = poolOf(t.id);
      if (!p || p.ev !== ev || t.done) return;
      t.prog = Math.min(p.need, t.prog + (n || 1)); changed = true;
      if (t.prog >= p.need) { t.done = true; G.ui.toast(LL('每日委托完成：' + p.text + '（到「每日」领取奖励）', 'Daily request done: ' + p.text + ' (claim it under Daily)')); }
    });
    if (changed) { G.save(); if (rerender) rerender(); }
  }
  G.on('battleEnd', (e) => { if (e && e.win) bump('win'); });
  G.on('caught', () => bump('caught'));
  G.on('ore', () => bump('ore'));
  G.on('heal', () => bump('heal'));
  G.on('buy', () => bump('buy'));
  G.on('towerFloor', () => bump('towerFloor'));
  G.on('talk', () => bump('talk'));
  G.on('enterArea', () => bump('enterArea'));

  // ---------- style ----------
  let styled = false;
  function injectStyle() {
    if (styled) return; styled = true;
    const s = document.createElement('style');
    s.textContent = [
      '.daily-strip{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;margin:10px 0}',
      '.daily-day{border:1px solid rgba(255,255,255,.18);border-radius:10px;padding:8px 4px;text-align:center;background:rgba(255,255,255,.05);min-height:104px;display:flex;flex-direction:column;justify-content:space-between;gap:4px}',
      '.daily-day.got{opacity:.55;border-color:#5fbf6b}',
      '.daily-day.next{border-color:#f2d24a;box-shadow:0 0 12px rgba(242,210,74,.55)}',
      '.daily-day.big{background:rgba(242,210,74,.12)}',
      '.daily-day .daily-n{font-size:13px;color:#f2d24a}',
      '.daily-day .daily-r{font-size:12px;line-height:1.4}',
      '.daily-task{display:flex;align-items:center;gap:12px;padding:10px 12px;margin-bottom:8px}',
      '.daily-task .daily-info{flex:1;min-width:0}',
      '.daily-task .bar{margin:6px 0 2px}',
      '.daily-task.claimed{opacity:.5}',
      '.daily-box{text-align:center;padding:12px}',
      '.daily-head{display:flex;justify-content:space-between;align-items:center}'
    ].join('\n');
    document.head.appendChild(s);
  }

  // ---------- UI ----------
  function open() {
    injectStyle();
    const el = G.ui.el;
    let tab = 'checkin';
    const body = el('div', {});
    let modal = null;

    function render() {
      const d = ensureToday();
      body.innerHTML = '';
      const tabs = el('div', { class: 'tabs' }, [
        el('div', { class: 'tab' + (tab === 'checkin' ? ' on' : ''), text: LL('签到', 'Check-In'), onclick: () => { tab = 'checkin'; render(); } }),
        el('div', { class: 'tab' + (tab === 'tasks' ? ' on' : ''), text: LL('每日委托', 'Daily Requests'), onclick: () => { tab = 'tasks'; render(); } }),
      ]);
      body.appendChild(tabs);
      body.appendChild(tab === 'checkin' ? renderCheckin(d) : renderTasks(d));
    }

    function renderCheckin(d) {
      const c = d.checkin, live = liveStreak(d);
      const claimedToday = c.last === today();
      // days already claimed in the current cycle
      let got = live; if (got >= 7 && !claimedToday) got = 0; // finished cycle restarts
      const nextIdx = claimedToday ? -1 : got; // 0-based
      const strip = el('div', { class: 'daily-strip' }, CHECKIN.map((rw, i) => el('div', {
        class: 'daily-day' + (i < got ? ' got' : '') + (i === nextIdx ? ' next' : '') + (i === 6 ? ' big' : ''),
      }, [
        el('div', { class: 'daily-n', text: LL('第 ' + (i + 1) + ' 天', 'Day ' + (i + 1)) }),
        el('div', { class: 'daily-r', text: rwText(rw) }),
        el('div', { class: 'muted', text: i < got ? LL('已领取', 'Claimed') : (i === nextIdx ? LL('今日可领', 'Ready') : '') }),
      ])));
      const btn = el('button', {
        class: 'btn primary', text: claimedToday ? LL('今天已签到', 'Checked in today') : LL('签到领取', 'Check in'),
        onclick: () => {
          if (c.last === today()) return;
          const alive = liveStreak(d);
          let n = alive >= 7 ? 0 : alive; // streak resets if a day was missed; new cycle after day 7
          const rw = CHECKIN[n];
          c.streak = n + 1; c.last = today();
          give(rw);
          G.ui.toast(LL('签到成功！第 ' + c.streak + ' 天：' + rwText(rw), 'Checked in! Day ' + c.streak + ': ' + rwText(rw)));
          render();
        },
      });
      if (claimedToday) btn.disabled = true;
      return el('div', {}, [
        el('div', { class: 'daily-head' }, [
          el('div', { class: 'title', text: LL('连续签到', 'Check-In Streak') }),
          el('div', { class: 'muted', text: LL('连续 ' + (claimedToday || live ? Math.min(live, 7) : 0) + ' 天 · 漏签一天将从第 1 天重新开始', 'Streak: ' + (claimedToday || live ? Math.min(live, 7) : 0) + ' · Miss a day and it starts over from day 1') }),
        ]),
        strip,
        el('div', { class: 'row', style: 'justify-content:center;margin-top:10px' }, [btn]),
      ]);
    }

    function renderTasks(d) {
      const T = d.tasks;
      const list = T.list.map((t) => {
        const p = poolOf(t.id);
        const pct = Math.round((t.prog / p.need) * 100);
        const btn = el('button', {
          class: 'btn small primary', text: t.claimed ? LL('已领取', 'Claimed') : LL('领取', 'Claim'),
          onclick: () => {
            if (!t.done || t.claimed) return;
            t.claimed = true; give(p.reward);
            G.ui.toast(LL('获得 ' + rwText(p.reward), 'Received ' + rwText(p.reward)));
            render();
          },
        });
        if (!t.done || t.claimed) btn.disabled = true;
        return el('div', { class: 'card daily-task' + (t.claimed ? ' claimed' : '') }, [
          el('div', { class: 'daily-info' }, [
            el('div', { text: p.text }),
            el('div', { class: 'bar' }, [el('div', { class: 'fill', style: 'width:' + pct + '%' })]),
            el('div', { class: 'muted', text: LL(t.prog + ' / ' + p.need + '　奖励：' + rwText(p.reward), t.prog + ' / ' + p.need + '  Reward: ' + rwText(p.reward)) }),
          ]),
          btn,
        ]);
      });
      const allClaimed = T.list.length > 0 && T.list.every((t) => t.claimed);
      const bbtn = el('button', {
        class: 'btn primary', text: T.bonus ? LL('宝箱已开启', 'Chest opened') : LL('开启宝箱', 'Open chest'),
        onclick: () => {
          if (!allClaimed || T.bonus) return;
          T.bonus = true; give(BONUS);
          G.ui.toast(LL('每日宝箱：' + rwText(BONUS), 'Daily chest: ' + rwText(BONUS)));
          render();
        },
      });
      if (!allClaimed || T.bonus) bbtn.disabled = true;
      const box = el('div', { class: 'card daily-box' }, [
        el('div', { class: 'title', text: LL('🎁 每日宝箱', '🎁 Daily Chest') }),
        el('div', { class: 'muted', text: LL('领取全部 4 个委托奖励后开启：' + rwText(BONUS), 'Opens once all 4 request rewards are claimed: ' + rwText(BONUS)) }),
        el('div', { style: 'margin-top:8px' }, [bbtn]),
      ]);
      return el('div', {}, [
        el('div', { class: 'muted', text: LL('日期 ' + T.date + ' · 每天零点刷新委托', 'Date ' + T.date + ' · New requests every midnight') }),
        el('div', { style: 'margin-top:8px' }, list),
        box,
      ]);
    }

    modal = G.ui.modal({
      title: LL('每日', 'Daily'), body, wide: true,
      buttons: [{ label: LL('关闭', 'Close'), onClick: (close) => close() }],
      onClose: () => { rerender = null; },
    });
    rerender = render;
    render();
    G.audio.sfx('open');
  }

  G.addExtra({ id: ID, label: LL('每日', 'Daily'), open });
})();
