// Extra: 星灵派遣 (expedition) — send storage-box mons on real-time timed missions.
(function () {
  const ID = 'expedition';
  const FULL = LL('三个派遣槽位都已占用', 'All three dispatch slots are in use');
  const DURS = [
    { ms: 3 * 60 * 1000, label: LL('3 分钟', '3 min'), coin: 1, ore: 1, cap: 0.15, pot: 0.2, exp: 1 },
    { ms: 15 * 60 * 1000, label: LL('15 分钟', '15 min'), coin: 5, ore: 3, cap: 0.4, pot: 0.5, exp: 5 },
    { ms: 60 * 60 * 1000, label: LL('60 分钟', '60 min'), coin: 22, ore: 8, cap: 0.8, pot: 0.9, exp: 22 },
  ];
  const BONUS = 1.5;

  function st() {
    const s = G.S;
    if (!s.x_expedition || !Array.isArray(s.x_expedition.slots)) s.x_expedition = { slots: [null, null, null] };
    while (s.x_expedition.slots.length < 3) s.x_expedition.slots.push(null);
    return s.x_expedition;
  }
  const pIndex = (pid) => Math.max(0, G.planetRank(pid));
  const match = (mon, planet) => !!(mon && G.SPECIES[mon.sp] && G.SPECIES[mon.sp].el.includes(planet.el));
  const isDone = (sl) => Date.now() - sl.start >= DURS[sl.dur].ms;

  function fmt(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    const p = (n) => (n < 10 ? '0' : '') + n;
    return (h ? h + ':' : '') + p(m) + ':' + p(r);
  }

  // base rewards (before element bonus) for planet index + duration index
  function base(pi, di) {
    const d = DURS[di];
    return {
      coins: Math.round((40 + 12 * pi) * d.coin),
      ore: d.ore,
      cap: d.cap,
      capItem: pi >= 5 ? 'capsule3' : pi >= 2 ? 'capsule2' : 'capsule',
      pot: d.pot,
      potItem: pi >= 5 ? 'potion3' : pi >= 2 ? 'potion2' : 'potion',
      exp: Math.round((20 + 15 * pi) * d.exp),
    };
  }

  function injectStyle() {
    if (document.getElementById('expedition-style')) return;
    const s = document.createElement('style');
    s.id = 'expedition-style';
    s.textContent = `
.expedition-wrap{display:flex;gap:14px;min-height:340px}
.expedition-col{flex:1;min-width:0}
.expedition-slot{padding:8px 10px;margin-bottom:8px;display:flex;gap:10px;align-items:center;min-height:62px}
.expedition-slot .info{flex:1;min-width:0}
.expedition-slot .bar{margin-top:4px;height:8px}
.expedition-board .scroll{max-height:330px}
.expedition-planet{padding:8px 10px;margin-bottom:8px}
.expedition-row{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}
.expedition-row .btn{flex:1;min-width:96px;font-size:12px;padding:4px 6px;line-height:1.3}
.expedition-job{display:block;flex:1;min-width:0;white-space:normal}.expedition-job b{white-space:nowrap}
.expedition-pick{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.expedition-pick .card{cursor:pointer;display:flex;gap:8px;align-items:center;padding:6px 8px}
.expedition-match{color:#ffd95a}
.expedition-full{margin-bottom:8px;padding:5px 10px;border-radius:8px;font-size:13px;color:#ffe28a;background:rgba(255,212,81,.12);border:1px solid rgba(255,212,81,.4)}
.expedition-empty{padding:26px 14px;text-align:center;line-height:1.8}
`;
    document.head.appendChild(s);
  }

  const look = (m) => ({ lum: !!m.lum, mark: G.markOf ? G.markOf(m) : null }); // own colours, and the trace of a second parent (js/x_hatch.js)
  function open() {
    injectStyle();
    const E = G.ui.el;
    const S = st();
    const wrap = E('div', { class: 'expedition-wrap' });
    let timer = null, closed = false, picking = null; // picking = {planet, dur}
    const ticks = []; // {i, textEl, fillEl}

    function slotNode(i) {
      const sl = S.slots[i];
      if (!sl) {
        return E('div', { class: 'card dim expedition-slot' }, [
          E('div', { class: 'info muted', text: LL('空闲槽位 ' + (i + 1) + ' — 在右侧任务板选择任务派遣星灵', 'Free slot ' + (i + 1) + ' — choose a job on the board to send a Lumen') }),
        ]);
      }
      const pl = G.PLANETS[sl.planet], sp = G.SPECIES[sl.mon.sp];
      const done = isDone(sl), d = DURS[sl.dur];
      const m = match(sl.mon, pl);
      const text = E('div', { class: 'muted', text: '' });
      const fill = E('div', { class: 'fill' });
      ticks.push({ i, text, fill });
      return E('div', { class: 'card expedition-slot' }, [
        G.ui.monIcon(sl.mon.sp, 46, look(sl.mon)),
        E('div', { class: 'info' }, [
          E('div', {}, [E('b', { text: G.monName(sl.mon) }), ' Lv' + sl.mon.lv + ' → ' + pl.name, E('span', { style: 'white-space:nowrap', text: LL('（', ' (') + d.label + LL('）', ')') })]),
          m ? E('span', { class: 'expedition-match', text: LL('属性契合 +50% 收获', 'Type match: +50% rewards') }) : E('span', { class: 'muted', text: sp ? '' : '' }),
          text,
          E('div', { class: 'bar' }, [fill]),
        ]),
        E('div', { class: 'col', style: 'gap:4px' }, [
          E('button', { class: 'btn small primary', text: LL('领取', 'Claim'), onclick: () => claim(i) }),
          E('button', { class: 'btn small danger', text: LL('召回', 'Recall'), onclick: () => recall(i) }),
        ]),
      ]);
    }

    function updateTicks() {
      let needRender = false;
      for (const t of ticks) {
        const sl = S.slots[t.i];
        if (!sl) continue;
        const d = DURS[sl.dur], el = Date.now() - sl.start;
        const done = el >= d.ms;
        t.text.textContent = done ? LL('任务完成，可领取！', 'Done! Ready to claim.') : LL('剩余 ', 'Time left ') + fmt(d.ms - el);
        t.fill.style.width = Math.min(100, (el / d.ms) * 100) + '%';
        if (done && !t.wasDone && t.wasDone !== undefined) needRender = true;
        t.wasDone = done;
      }
      // enable/disable 领取 buttons
      wrap.querySelectorAll('.expedition-slot').forEach((card, idx) => {
        const btn = card.querySelector('.btn.primary');
        if (!btn) return;
        const slotIdx = Number(card.getAttribute('data-i'));
        const sl = S.slots[slotIdx];
        btn.disabled = !sl || !isDone(sl);
      });
      if (needRender) render();
    }

    function recall(i) {
      const sl = S.slots[i];
      if (!sl) return;
      G.ui.confirm(LL('召回 ' + G.monName(sl.mon) + '？任务将取消且没有任何奖励。', 'Recall ' + G.monName(sl.mon) + '? The job will be canceled with no reward.'), () => {
        const cur = S.slots[i];
        if (!cur) return;
        G.S.box.push(cur.mon);
        S.slots[i] = null;
        G.audio.sfx('click');
        G.hud.refresh(); G.save();
        if (!closed) render();
      });
    }

    function claim(i) {
      const sl = S.slots[i];
      if (!sl || !isDone(sl)) return;
      const pl = G.PLANETS[sl.planet], pi = pIndex(sl.planet), b = base(pi, sl.dur);
      const bonus = match(sl.mon, pl) ? BONUS : 1;
      const coins = Math.round(b.coins * bonus * G.rand(0.9, 1.1));
      const oreN = Math.max(1, Math.round(b.ore * bonus * G.rand(0.8, 1.2)));
      const oreId = 'ore_' + pl.el;
      const parts = ['+' + coins + LL(' 星币', ' Star Coins')];
      G.S.coins += coins;
      if (G.ITEMS[oreId]) { G.addItem(oreId, oreN); parts.push(G.ITEMS[oreId].name + '×' + oreN); }
      if (Math.random() < Math.min(1, b.cap * bonus)) {
        const n = G.randInt(1, sl.dur === 2 ? 3 : 2);
        G.addItem(b.capItem, n); parts.push(G.ITEMS[b.capItem].name + '×' + n);
      }
      if (Math.random() < Math.min(1, b.pot * bonus)) {
        const n = G.randInt(1, sl.dur === 2 ? 3 : 2);
        G.addItem(b.potItem, n); parts.push(G.ITEMS[b.potItem].name + '×' + n);
      }
      const mon = sl.mon, name0 = G.monName(mon);
      const expN = Math.round(b.exp * G.rand(0.9, 1.1));
      const evs = G.gainExp(mon, expN);
      parts.push(name0 + LL(' 获得 ' + expN + ' 经验', ' gained ' + expN + ' EXP'));
      const notes = [];
      for (const ev of evs) {
        if (ev.t === 'lv') notes.push(LL('升到 Lv', 'rose to Lv') + ev.lv);
        else if (ev.t === 'learn') notes.push(LL('学会了 ', 'learned ') + (G.MOVES[ev.move] ? G.MOVES[ev.move].name : ev.move));
        else if (ev.t === 'pend') notes.push(LL('想学 ', 'wants to learn ') + (G.MOVES[ev.move] ? G.MOVES[ev.move].name : ev.move));
        else if (ev.t === 'evolve') notes.push(LL('进化：' + G.SPECIES[ev.from].name + ' → ' + G.SPECIES[ev.to].name + '！', 'evolved: ' + G.SPECIES[ev.from].name + ' → ' + G.SPECIES[ev.to].name + '!'));
      }
      G.S.box.push(mon);
      S.slots[i] = null;
      G.audio.sfx('coin');
      if (evs.some((e) => e.t === 'evolve')) G.audio.sfx('evolve');
      else if (evs.some((e) => e.t === 'lv')) G.audio.sfx('levelup');
      G.hud.refresh(); G.save();
      G.ui.toast(LL('派遣完成！', 'Dispatch complete! ') + parts.join(LL('，', ', ')) + (notes.length ? LL('。' + name0 + ' ' + notes.join('，'), '. ' + name0 + ' ' + notes.join(', ')) : ''), 4500);
      if (!closed) render();
      if (mon.pend && G.learn) G.learn.run();
    }

    function start(mon, planetId, di) {
      const idx = S.slots.findIndex((s) => !s);
      if (idx < 0) { G.ui.toast(FULL + LL('。', '.')); return; }
      const bi = G.S.box.indexOf(mon);
      if (bi < 0) return;
      G.S.box.splice(bi, 1);
      S.slots[idx] = { mon, planet: planetId, dur: di, start: Date.now() };
      G.audio.sfx('click');
      G.hud.refresh(); G.save();
      picking = null;
      render();
    }

    function boardNode() {
      const freeSlot = S.slots.some((s) => !s);
      const list = E('div', { class: 'scroll' });
      G.allPlanets().forEach((pid) => {
        const pl = G.PLANETS[pid], pi = pIndex(pid);
        const unlocked = G.planetUnlocked(pl);
        const card = E('div', { class: 'card expedition-planet' + (unlocked ? '' : ' dim') }, [
          E('div', {}, [E('b', { text: pl.name + ' ' }), G.ui.elChip(pl.el), unlocked ? '' : E('span', { class: 'muted', text: LL('  未解锁（击败上一颗星球的首领）', '  Locked (defeat the previous planet\'s Boss)') })]),
        ]);
        if (unlocked) {
          const row = E('div', { class: 'expedition-row' });
          DURS.forEach((d, di) => {
            const b = base(pi, di);
            const oreName = (G.ITEMS['ore_' + pl.el] || { name: LL('矿物', 'Minerals') }).name;
            row.appendChild(E('button', {
              class: 'btn', disabled: !freeSlot || G.S.box.length === 0 ? true : null,
              title: !freeSlot ? FULL : G.S.box.length === 0 ? LL('仓库里没有可派遣的星灵', 'No Lumens in storage to send') : null,
              html: '<span class="expedition-job"><b>' + d.label + '</b><br>' + b.coins + LL(' 星币<br>' + oreName + '×' + b.ore + '<br>经验 ' + b.exp + '<br>或有胶囊、喷雾</span>', ' Coins<br>' + oreName + '×' + b.ore + '<br>EXP ' + b.exp + '<br>Maybe Capsules, Sprays</span>'),
              onclick: () => { picking = { planet: pid, dur: di }; render(); },
            }));
          });
          card.appendChild(row);
        }
        list.appendChild(card);
      });
      return list;
    }

    function pickNode() {
      const pl = G.PLANETS[picking.planet], d = DURS[picking.dur];
      const mons = G.S.box.slice().sort((a, b) => (match(b, pl) - match(a, pl)) || (b.lv - a.lv));
      const grid = E('div', { class: 'expedition-pick' });
      mons.forEach((m) => {
        const mt = match(m, pl);
        grid.appendChild(E('div', { class: 'card' + (mt ? ' sel' : ''), onclick: () => start(m, picking.planet, picking.dur) }, [
          G.ui.monIcon(m.sp, 40, look(m)),
          E('div', {}, [
            E('div', { text: G.monName(m) + ' Lv' + m.lv }),
            mt ? E('div', { class: 'expedition-match', text: LL('契合 +50%', 'Match +50%') }) : E('div', { class: 'muted', text: LL('无加成', 'No bonus') }),
          ]),
        ]));
      });
      return E('div', {}, [
        E('div', { style: 'margin-bottom:8px' }, [
          E('b', { text: LL('选择派遣的星灵：', 'Choose a Lumen to send: ') + pl.name + ' · ' + d.label }),
          E('div', { class: 'muted', text: LL('星灵属性与星球属性（' + G.ELS[pl.el].name + '）一致时，收获 +50%。', 'A Lumen of the planet\'s own type (' + G.ELS[pl.el].name + ') brings back +50%.') }),
        ]),
        E('div', { class: 'scroll' }, [grid]),
        E('div', { style: 'margin-top:8px' }, [E('button', { class: 'btn small', text: LL('返回任务板', 'Back to Board'), onclick: () => { picking = null; render(); } })]),
      ]);
    }

    function render() {
      if (closed) return;
      ticks.length = 0;
      wrap.innerHTML = '';
      const doneN = S.slots.filter((s) => s && isDone(s)).length;
      const left = E('div', { class: 'expedition-col', style: 'flex:0 0 330px' }, [
        E('div', { style: 'margin-bottom:6px' }, [E('b', { text: LL('派遣槽位 ', 'Dispatch Slots ') }), doneN ? E('span', { class: 'badge', text: doneN + LL(' 个已完成', ' done') }) : '']),
      ]);
      for (let i = 0; i < 3; i++) {
        const n = slotNode(i);
        n.setAttribute('data-i', i);
        left.appendChild(n);
      }
      let right;
      if (picking) {
        right = E('div', { class: 'expedition-col expedition-board' }, [pickNode()]);
      } else {
        right = E('div', { class: 'expedition-col expedition-board' }, [E('div', { style: 'margin-bottom:6px' }, [E('b', { text: LL('任务板', 'Mission Board') })])]);
        if (G.S.box.length === 0 && !S.slots.some((s) => s)) {
          right.appendChild(E('div', { class: 'card expedition-empty' }, [
            E('div', { text: LL('仓库里还没有可派遣的星灵。', 'No Lumens in storage to send yet.') }),
            E('div', { class: 'muted', text: LL('队伍满 6 只之后，多收容的星灵会自动送入仓库；也可以在飞船研究室的“仓库”里把队伍中的星灵移到仓库。', 'Once your team has 6 Lumens, any more you befriend go to storage. You can also move team members there from "Storage" in the ship\'s lab.') }),
          ]));
        } else if (G.S.box.length === 0) {
          right.appendChild(E('div', { class: 'muted', text: LL('仓库已空：没有更多可派遣的星灵。', 'Storage is empty: no more Lumens to send.') }));
        }
        if (S.slots.every((s) => s)) right.appendChild(E('div', { class: 'expedition-full', text: FULL + LL('。等一队回来，或者召回一队，再派新的。', '. Wait for one to come back, or recall one, before sending another.') }));
        right.appendChild(boardNode());
      }
      wrap.appendChild(left); wrap.appendChild(right);
      updateTicks();
    }

    G.ui.modal({
      title: LL('星灵派遣', 'Lumen Dispatch'), body: wrap, wide: true,
      buttons: [{ label: LL('关闭', 'Close'), onClick: (close) => close() }],
      onClose: () => { closed = true; if (timer) clearInterval(timer); timer = null; },
    });
    render();
    timer = setInterval(() => { if (closed) { clearInterval(timer); return; } updateTicks(); }, 1000);
    const nDone = S.slots.filter((s) => s && isDone(s)).length;
    if (nDone) G.ui.toast(LL('有 ' + nDone + ' 个派遣任务已完成，快去领取奖励！', 'Dispatch jobs finished: ' + nDone + '. Come and claim the rewards!'));
  }

  G.addExtra({ id: ID, label: LL('派遣', 'Dispatch'), open });
})();
