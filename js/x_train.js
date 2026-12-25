// 特训舱: IV boost, move re-selection, exp training. Extra id 'train'.
(function () {
  const STAT_NAMES = { hp: LL('体力', 'HP'), atk: LL('攻击', 'Attack'), def: LL('防御', 'Defense'), spa: LL('特攻', 'Spirit'), spd: LL('特防', 'Ward'), spe: LL('速度', 'Speed') };
  const CAT_NAMES = { phys: LL('物理', 'Physical'), spec: LL('特殊', 'Spirit'), stat: LL('变化', 'Support') };
  const MAX_IV = 31;

  // ---- styles ----
  function injectStyle() {
    if (document.getElementById('train-style')) return;
    const st = document.createElement('style');
    st.id = 'train-style';
    st.textContent = `
      .train-wrap{display:flex;gap:12px;min-height:380px}
      .train-list{width:210px;flex:none;display:flex;flex-direction:column;gap:6px;max-height:420px;overflow-y:auto}
      .train-item{display:flex;align-items:center;gap:8px;padding:6px 8px;cursor:pointer}
      .train-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px}
      .train-stat{display:grid;grid-template-columns:48px 1fr 1fr 1fr;gap:4px 10px;align-items:center}
      .train-up{color:#7dffb0}
      .train-mv{display:flex;align-items:center;gap:8px;padding:6px 8px;cursor:pointer}
      .train-mv .train-desc{font-size:12px;opacity:.75}
      .train-res{font-size:13px;padding:3px 0;border-bottom:1px dashed rgba(255,255,255,.12)}
      .train-btns{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
      .train-mvbox{display:flex;flex-direction:column;gap:6px;max-height:262px;overflow-y:auto;padding-right:4px;overscroll-behavior:contain}
      .train-mvbox .train-mv{flex:none}
      .train-why{font-size:12px;color:#ff9a8a}
    `;
    document.head.appendChild(st);
  }

  // ---- helpers ----
  const sfx = (n) => { try { G.audio.sfx && G.audio.sfx(n); } catch (e) {} };
  const x = () => G.S;

  function oreList() {
    return Object.keys(G.ITEMS).filter((id) => id.indexOf('ore_') === 0)
      .map((id) => ({ id, sell: G.ITEMS[id].sell || 0, n: G.itemCount(id) }));
  }
  const oreValue = () => oreList().reduce((s, o) => s + o.sell * o.n, 0);

  // cost of raising iv from `iv` by `gain` points
  function ivCost(iv, gain) {
    let ore = 0, coins = 0;
    for (let k = 0; k < gain; k++) { ore += 40 + (iv + k) * 8; coins += 30 + (iv + k) * 6; }
    return { ore, coins };
  }
  // consume ores worth >= need, cheapest first; returns true on success
  function payOre(need) {
    const list = oreList().filter((o) => o.n > 0).sort((a, b) => a.sell - b.sell);
    let paid = 0;
    for (const o of list) {
      while (G.itemCount(o.id) > 0 && paid < need) { G.addItem(o.id, -1); paid += o.sell; }
      if (paid >= need) break;
    }
    return paid >= need;
  }

  // species ids whose evolution chain leads to spId (including itself)
  function lineOf(spId) {
    const ids = [spId];
    let cur = spId, guard = 0;
    while (guard++ < 6) {
      const prev = Object.keys(G.SPECIES).find((k) => G.SPECIES[k].evo && G.SPECIES[k].evo.to === cur);
      if (!prev || ids.includes(prev)) break;
      ids.push(prev); cur = prev;
    }
    return ids;
  }
  function movePool(mon) {
    const out = [];
    const add = (id) => { if (G.MOVES[id] && !out.includes(id)) out.push(id); };
    mon.moves.forEach((m) => add(m.id));
    (mon.sc || []).forEach(add); (mon.kn || []).forEach(add); // taught from a sheet, or known before and set aside here
    lineOf(mon.sp).forEach((sp) => {
      const s = G.SPECIES[sp];
      if (!s) return;
      for (const [l, id] of s.learn) if (l <= mon.lv) add(id);
    });
    return out;
  }

  // ---- open ----
  function open() {
    injectStyle();
    const ui = G.ui;
    const st = { uid: null, tab: 0, pick: [], pickUid: null, results: [], msg: '' };
    const body = ui.el('div', { class: 'train-wrap' });
    ui.modal({ title: LL('特训舱', 'Training Pod'), body, wide: true, buttons: [{ label: LL('离开', 'Leave'), onClick: (close) => close() }] });
    // closing by any way with an unsaved choice of moves: say that it did not take effect
    const gone = setInterval(() => { if (body.isConnected) return; clearInterval(gone); if (st.tab === 1 && st.dirty) ui.toast(LL('技能配置还没有保存，刚才的选择没有生效。', 'Your move changes weren\'t saved, so they didn\'t take effect.'), 3000); }, 200);

    const curMon = () => G.S.team.find((m) => m.uid === st.uid) || null;
    const afterChange = () => { G.hud.refresh(); G.save(); render(); };
    const fail = (t) => { sfx('error'); ui.toast(t); };

    function render() {
      body.innerHTML = '';
      if (!G.S.team.length) { body.appendChild(ui.el('div', { class: 'muted', text: LL('队伍里没有星灵。', 'There are no Lumens on your team.') })); return; }
      if (!curMon()) st.uid = G.S.team[0].uid;
      const mon = curMon();

      // left list
      const list = ui.el('div', { class: 'train-list' });
      G.S.team.forEach((m) => {
        list.appendChild(ui.el('div', {
          class: 'card train-item' + (m.uid === st.uid ? ' sel' : ''),
          onclick: () => { if (st.uid !== m.uid) { if (st.tab === 1 && st.dirty) ui.toast(LL('技能配置还没有保存，刚才的选择没有生效。', 'Your move changes weren\'t saved, so they didn\'t take effect.'), 2600); st.dirty = false; st.mvTop = 0; st.uid = m.uid; st.results = []; st.pickUid = null; sfx('click'); render(); } },
        }, [
          ui.monIcon(m.sp, 40, { lum: !!m.lum, mark: G.markOf ? G.markOf(m) : null }),
          ui.el('div', { class: 'col' }, [
            ui.el('div', { text: G.monName(m) }),
            ui.el('div', { class: 'muted', text: 'Lv.' + m.lv + LL('  潜能 ', '  Potential ') + (m.iv || 0) + '/' + MAX_IV }),
          ]),
        ]));
      });

      // right side
      const tabs = ui.el('div', { class: 'tabs' }, [LL('潜能强化', 'Potential'), LL('技能重配', 'Moves'), LL('经验特训', 'EXP')].map((n, i) =>
        ui.el('div', { class: 'tab' + (st.tab === i ? ' on' : ''), text: n, onclick: () => { if (st.tab === 1 && i !== 1 && st.dirty) ui.toast(LL('技能配置还没有保存，刚才的选择没有生效。', 'Your move changes weren\'t saved, so they didn\'t take effect.'), 2600); st.dirty = false; st.mvTop = 0; st.tab = i; sfx('click'); render(); } })));
      const panel = ui.el('div', { class: 'col', style: 'gap:8px' });
      if (st.tab === 0) buildIv(panel, mon);
      else if (st.tab === 1) buildMoves(panel, mon);
      else buildExp(panel, mon);
      const head = ui.el('div', { class: 'row', style: 'gap:8px;align-items:center' }, [
        ui.el('b', { text: G.monName(mon) }), ui.el('span', { class: 'muted', text: 'Lv.' + mon.lv }),
        ui.el('span', { class: 'muted', text: LL('持有星币 ', 'Star Coins ') + G.S.coins + LL('  矿物价值 ', '  Ore value ') + oreValue() }),
      ]);
      body.appendChild(list);
      body.appendChild(ui.el('div', { class: 'train-main' }, [head, tabs, panel]));
    }

    // ---- tab 1: iv ----
    function buildIv(panel, mon) {
      const iv = mon.iv || 0;
      panel.appendChild(ui.el('div', { class: 'muted', text: LL('消耗矿物（按价值折算，优先用低价矿）与星币，提升潜能值（上限 ' + MAX_IV + '），六项能力随之增长。', 'Spend minerals (counted by value, cheapest first) and Star Coins to raise Potential (max ' + MAX_IV + '). All six stats grow with it.') }));
      const cur = G.statsOf(mon);
      const grid = ui.el('div', { class: 'train-stat' }, [
        ui.el('span'), ui.el('span', { class: 'muted', text: LL('当前', 'Now') }), ui.el('span', { class: 'muted', text: LL('+1 后', 'At +1') }), ui.el('span', { class: 'muted', text: LL('+3 后', 'At +3') }),
      ]);
      const preview = (g) => { const c = Object.assign({}, mon, { iv: Math.min(MAX_IV, iv + g) }); return G.statsOf(c); };
      const p1 = preview(1), p3 = preview(3);
      Object.keys(STAT_NAMES).forEach((k) => {
        grid.appendChild(ui.el('span', { text: STAT_NAMES[k] }));
        grid.appendChild(ui.el('span', { class: 'num', text: String(cur[k]) }));
        grid.appendChild(ui.el('span', { class: 'num' + (p1[k] > cur[k] ? ' train-up' : ''), text: iv >= MAX_IV ? '—' : cur[k] + ' → ' + p1[k] }));
        grid.appendChild(ui.el('span', { class: 'num' + (p3[k] > cur[k] ? ' train-up' : ''), text: iv >= MAX_IV ? '—' : cur[k] + ' → ' + p3[k] }));
      });
      panel.appendChild(ui.el('div', { class: 'card' }, [ui.el('div', { text: LL('潜能值 ', 'Potential ') + iv + ' / ' + MAX_IV }), ui.el('div', { class: 'bar' }, [ui.el('div', { class: 'fill', style: 'width:' + (iv / MAX_IV * 100) + '%' })]), grid]));

      const btns = ui.el('div', { class: 'train-btns' });
      [1, 2, 3].forEach((g) => {
        const real = Math.min(g, MAX_IV - iv);
        const c = ivCost(iv, Math.max(real, 1));
        let why = '';
        if (iv >= MAX_IV) why = LL('潜能已达上限', 'Potential is at its max');
        else if (g > MAX_IV - iv) why = LL('超出上限', 'Over the limit');
        else if (oreValue() < c.ore) why = LL('矿物价值不足（需 ' + c.ore + '）', 'Not enough ore value (need ' + c.ore + ')');
        else if (G.S.coins < c.coins) why = LL('星币不足（需 ' + c.coins + '）', 'Not enough Star Coins (need ' + c.coins + ')');
        const b = ui.el('button', {
          class: 'btn primary', text: LL('强化 +' + g + '（矿 ' + c.ore + ' / 币 ' + c.coins + '）', 'Boost +' + g + ' (ore ' + c.ore + ' / coins ' + c.coins + ')'),
          onclick: () => {
            if (why) { fail(why); return; }
            const before = G.statsOf(mon);
            if (!payOre(c.ore)) { fail(LL('矿物不足', 'Not enough minerals')); return; }
            G.S.coins -= c.coins;
            mon.iv = iv + g;
            const after = G.statsOf(mon);
            if (mon.hp > 0) mon.hp = G.clamp(Math.round(mon.hp / before.hp * after.hp), 1, after.hp);
            sfx('levelup'); ui.toast(G.monName(mon) + LL(' 潜能 +' + g + '！', ' Potential +' + g + '!'));
            afterChange();
          },
        });
        if (why) b.disabled = true;
        btns.appendChild(b);
        if (why) btns.appendChild(ui.el('span', { class: 'train-why', text: why }));
      });
      panel.appendChild(btns);
    }

    // ---- tab 2: moves ----
    function buildMoves(panel, mon) {
      if (st.pickUid !== mon.uid) { st.pickUid = mon.uid; st.pick = mon.moves.map((m) => m.id); }
      const fee = 50 + mon.lv * 4;
      panel.appendChild(ui.el('div', { class: 'muted', text: LL('可选技能为该星灵及其进化前形态在当前等级能学会的全部技能。选 1~4 个，费用 ' + fee + ' 星币。', 'Choose from every move this Lumen and its earlier forms can learn by its current level. Pick 1 to 4. Cost: ' + fee + ' Star Coins.') }));
      const box = ui.el('div', { class: 'train-mvbox' });
      box.addEventListener('scroll', () => { st.mvTop = box.scrollTop; });
      movePool(mon).forEach((id) => {
        const mv = G.MOVES[id], on = st.pick.includes(id);
        const own = mon.moves.find((m) => m.id === id);
        box.appendChild(ui.el('div', {
          class: 'card train-mv' + (on ? ' sel' : ''),
          onclick: () => {
            if (on) { if (st.pick.length <= 1) { fail(LL('至少保留 1 个技能', 'Keep at least 1 move')); return; } st.pick = st.pick.filter((v) => v !== id); }
            else { if (st.pick.length >= 4) { fail(LL('已经选满 4 个：先点掉一个打勾的技能，再选这个。', 'All 4 slots are taken. Untick a move first, then choose this one.')); return; } st.pick.push(id); }
            st.mvTop = box.scrollTop; sfx('click'); render();
          },
        }, [
          ui.el('span', { class: 'badge', text: on ? '✔' : '＋' }),
          ui.elChip(mv.el),
          ui.el('div', { class: 'col', style: 'flex:1' }, [
            ui.el('div', { text: mv.name + '  ' + (CAT_NAMES[mv.cat] || '') + LL('  威力 ', '  Power ') + (mv.pow || '—') + LL('  命中 ' + (mv.acc || '必中'), (mv.acc ? '  Accuracy ' + mv.acc : '  Never misses')) + '  PP ' + mv.pp + (own ? LL('（已学）', ' (known)') : '') }),
            ui.el('div', { class: 'train-desc', text: mv.desc || '' }),
          ]),
        ]));
      });
      const same = st.pick.length === mon.moves.length && st.pick.every((id) => mon.moves.some((m) => m.id === id));
      let why = '';
      if (same) why = LL('技能没有变化', 'No changes to the moves'); else if (G.S.coins < fee) why = LL('星币不足（需 ' + fee + '）', 'Not enough Star Coins (need ' + fee + ')');
      const b = ui.el('button', {
        class: 'btn primary', text: LL('保存配置（' + st.pick.length + '/4）', 'Save Moves (' + st.pick.length + '/4)'),
        onclick: () => {
          if (why) { fail(why); return; }
          G.S.coins -= fee;
          const old = mon.moves;
          old.forEach((m) => { if (!st.pick.includes(m.id)) mon.kn = (mon.kn || []).filter((v) => v !== m.id).concat(m.id); });
          mon.moves = st.pick.map((id) => old.find((m) => m.id === id) || { id, pp: G.MOVES[id].pp });
          sfx('buff'); ui.toast(LL('技能配置已保存。', 'Moves saved.'));
          st.pickUid = null; st.dirty = false; afterChange();
        },
      });
      if (why) b.disabled = true;
      panel.appendChild(ui.el('div', { class: 'train-btns' }, [b, ui.el('span', { class: 'train-why', text: why || LL('选好后按这里保存，不保存不会生效。', 'Press Save when you\'re done, or nothing will change.') })]));
      panel.appendChild(box);
      st.dirty = !same;
      setTimeout(() => { box.scrollTop = st.mvTop || 0; }, 0);
    }

    // ---- tab 3: exp ----
    function buildExp(panel, mon) {
      // daily cap: training tops up a team, it must not replace exploring (5 sessions a day for the whole crew)
      const now = new Date(), two = (n) => String(n).padStart(2, '0'), day = now.getFullYear() + '-' + two(now.getMonth() + 1) + '-' + two(now.getDate()); // the player's own day
      const quota = (G.S.trainExp && G.S.trainExp.day === day) ? G.S.trainExp : (G.S.trainExp = { day, n: 0 });
      const left = Math.max(0, 5 - quota.n);
      panel.appendChild(ui.el('div', { class: 'muted', text: LL('花费星币进行高强度训练，获得经验。等级越高，费用越高。今日还可特训 ' + left + ' 次（每天 5 次）。', 'Pay Star Coins for intensive training and gain EXP. Higher levels cost more. Sessions left today: ' + left + ' (5 a day).') }));
      const pk = [[LL('轻量训练', 'Light'), 0.5], [LL('标准训练', 'Standard'), 2], [LL('极限训练', 'Extreme'), 6]];
      const btns = ui.el('div', { class: 'train-btns' });
      pk.forEach(([name, mult]) => {
        const amt = Math.round(3 * mon.lv * mon.lv * mult) + 20, cost = Math.ceil(amt * 0.4);
        let why = '';
        if (mon.lv >= 100) why = LL('已达最高等级', 'Already at max level'); else if (left <= 0) why = LL('今天的特训次数用完了，明天再来', 'No training sessions left today. Come back tomorrow'); else if (G.S.coins < cost) why = LL('星币不足（需 ' + cost + '）', 'Not enough Star Coins (need ' + cost + ')');
        const b = ui.el('button', {
          class: 'btn', text: name + LL('：+', ': +') + amt + LL(' 经验 / ', ' EXP / ') + cost + LL(' 币', ' coins'),
          onclick: () => {
            if (why) { fail(why); return; }
            G.S.coins -= cost; quota.n++;
            const ev = G.gainExp(mon, amt);
            const lines = [LL('获得 ', 'Gained ') + amt + LL(' 经验。', ' EXP.')];
            let big = false;
            ev.forEach((e) => {
              if (e.t === 'lv') lines.push(LL('升级！Lv.', 'Level up! Lv.') + e.lv);
              else if (e.t === 'learn') {
                const mv = G.MOVES[e.move];
                lines.push(LL('学会了「' + (mv ? mv.name : e.move) + '」' + (e.forgot && G.MOVES[e.forgot] ? '，遗忘了「' + G.MOVES[e.forgot].name + '」' : '') + '。', 'Learned ' + (mv ? mv.name : e.move) + (e.forgot && G.MOVES[e.forgot] ? ' and forgot ' + G.MOVES[e.forgot].name : '') + '.'));
              } else if (e.t === 'pend') {
                lines.push(LL('想学会「' + (G.MOVES[e.move] ? G.MOVES[e.move].name : e.move) + '」，由你决定要不要换掉一招。', 'Wants to learn ' + (G.MOVES[e.move] ? G.MOVES[e.move].name : e.move) + '. Whether it replaces a move is up to you.'));
              } else if (e.t === 'evolve') {
                big = true;
                lines.push(LL('进化！', 'Evolved! ') + G.SPECIES[e.from].name + ' → ' + G.SPECIES[e.to].name);
              }
            });
            st.results = lines.concat(st.results).slice(0, 30);
            sfx(big ? 'evolve' : ev.length ? 'levelup' : 'coin');
            afterChange();
            if (mon.pend && G.learn) G.learn.run().then(() => { if (body.isConnected) { st.pickUid = null; render(); } });
          },
        });
        if (why) b.disabled = true;
        btns.appendChild(ui.el('div', { class: 'col', style: 'gap:2px' }, [b, why ? ui.el('span', { class: 'train-why', text: why }) : '']));
      });
      panel.appendChild(btns);
      const need = mon.lv >= 100 ? 0 : G.expFor(mon.lv + 1) - mon.exp;
      panel.appendChild(ui.el('div', { class: 'muted', text: mon.lv >= 100 ? LL('已满级。', 'Already at max level.') : LL('距下一级还需 ', 'To next level: ') + need + LL(' 经验', ' EXP') }));
      const res = ui.el('div', { class: 'card scroll' }, st.results.length
        ? st.results.map((t) => ui.el('div', { class: 'train-res', text: t }))
        : [ui.el('div', { class: 'muted', text: LL('训练结果会显示在这里。', 'Training results will show up here.') })]);
      panel.appendChild(res);
    }

    render();
  }

  G.addExtra({ id: 'train', label: LL('特训', 'Train'), open });
})();
