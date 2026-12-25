// 星萤远征 learn_ui.js — four moves known and a fifth one to learn: the player chooses (G.learn).
// core.js (G.gainExp) puts the new move into mon.pend = [moveId, ...]; here it is settled:
//   G.learn.settle(mon, id, forgetId|null)  rules only: swap, or keep all four; the move that is left out goes to mon.kn (training cabin)
//   G.learn.ask(mon, id) -> Promise<text>   the question on screen; resolves with one sentence about what happened
//   G.learn.run()                           ask everything that is still open in the team and the box (after training, a dispatch, a reload)
(function () {
  const G = window.G, el = (...a) => G.ui.el(...a);
  const CAT = { phys: LL('物理', 'Physical'), spec: LL('特殊', 'Spirit'), stat: LL('变化', 'Support') };
  const name = (id) => (G.MOVES[id] ? G.MOVES[id].name : id);
  const setAside = (mon, id) => { mon.kn = (mon.kn || []).filter((v) => v !== id).concat(id); };

  function settle(mon, id, forgetId) {
    mon.pend = (mon.pend || []).filter((v) => v !== id); if (!mon.pend.length) delete mon.pend;
    const who = G.monName(mon);
    if (!G.MOVES[id] || mon.moves.some((m) => m.id === id)) return '';
    const entry = { id, pp: G.MOVES[id].pp }, i = mon.moves.findIndex((m) => m.id === forgetId);
    if (mon.moves.length < 4) { mon.moves.push(entry); return LL(`${who} 学会了新技能「${name(id)}」！`, `${who} learned ${name(id)}!`); }
    if (i < 0) { setAside(mon, id); return LL(`${who} 没有学「${name(id)}」，四招都留着。`, `${who} passed on ${name(id)} and kept all four moves.`); }
    mon.moves.splice(i, 1, entry); setAside(mon, forgetId);
    return LL(`${who} 忘记了「${name(forgetId)}」，学会了新技能「${name(id)}」！`, `${who} forgot ${name(forgetId)} and learned ${name(id)}!`);
  }

  function injectStyle() {
    if (document.getElementById('learn-style')) return;
    document.head.appendChild(el('style', { id: 'learn-style', text: `
.ln-new{display:flex;gap:12px;align-items:center}.ln-new canvas{flex:none}.ln-new .card{flex:1;min-width:0}
.ln-four{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px}
.ln-mv{display:block;width:100%;text-align:left;font:inherit;color:inherit;padding:8px 12px;box-sizing:border-box;border-left:5px solid var(--c)!important}
.ln-four .ln-mv{cursor:pointer}.ln-four .ln-mv.sel{outline:2px solid #ff9a8a;outline-offset:1px}
.ln-top{display:flex;align-items:center;gap:7px}.ln-top b{font-size:17px}.ln-num{margin-top:3px;font-size:13px;opacity:.9}.ln-desc{margin-top:2px;font-size:13px;line-height:1.45;opacity:.8}
.ln-sub{padding:9px 2px 4px;font-size:14px}` }));
  }
  function card(id, pp, tag, props) {
    const M = G.MOVES[id];
    return el(tag, Object.assign({ class: 'card ln-mv', style: `--c:${G.ELS[M.el] ? G.ELS[M.el].color : '#fff'}`, 'data-move': id }, props), [
      el('div', { class: 'ln-top' }, [G.ui.elChip(M.el), el('b', { text: M.name })]),
      el('div', { class: 'ln-num', text: LL(`${CAT[M.cat] || ''}　威力 ${M.pow || '—'}　命中 ${M.acc || '必中'}　PP ${pp == null ? '' : pp + '/'}${M.pp}`, `${CAT[M.cat] || ''}  Power ${M.pow || '—'}  ${M.acc ? 'Acc ' + M.acc : 'Never misses'}  PP ${pp == null ? '' : pp + '/'}${M.pp}`) }),
      el('div', { class: 'ln-desc', text: M.desc || '' }),
    ]);
  }

  let asking = false;
  function ask(mon, id) {
    if (!mon || !(mon.pend || []).includes(id)) return Promise.resolve('');
    if (mon.moves.length < 4 || mon.moves.some((m) => m.id === id) || !G.MOVES[id]) return Promise.resolve(settle(mon, id, null));
    injectStyle(); asking = true;
    return new Promise((res) => {
      let pick = null, win = null; const born = performance.now();
      const done = (forget) => {
        if (performance.now() - born < 350) return; // a click meant for whatever was here before
        const text = settle(mon, id, forget); asking = false; win.close(); res(text);
      };
      const cards = mon.moves.map((m) => card(m.id, m.pp, 'button', { onclick: () => {
        pick = m.id; cards.forEach((c) => c.classList.toggle('sel', c.dataset.move === pick));
        try { G.audio.sfx('click'); } catch (e) { /* no audio */ }
        const ok = win.buttons[1]; ok.disabled = false; ok.removeAttribute('disabled'); ok.textContent = LL(`忘记「${name(pick)}」，学会它`, `Forget ${name(pick)}`);
      } }));
      win = G.ui.modal({
        title: LL(`${G.monName(mon)} 想学会新技能`, `${G.monName(mon)} wants to learn a new move`), wide: true, closable: false, cls: 'ln-win',
        body: [
          el('div', { class: 'ln-new' }, [G.ui.monIcon(mon.sp, 64, { lum: !!mon.lum, mark: G.markOf ? G.markOf(mon) : null }), card(id, null, 'div')]),
          el('div', { class: 'ln-sub', text: LL('它已经记住四招了。选一招忘掉，或者四招都留着。没留下的那一招，以后可以在特训舱重新学。', 'It already knows four moves. Choose one to forget, or keep all four. Whichever move is left out can be learned again later in the Training Pod.') }),
          el('div', { class: 'ln-four' }, cards),
        ],
        buttons: [
          { label: LL('不学', 'Don\'t Learn'), onClick: () => done(null) },
          { label: LL('选一招忘掉', 'Choose a Move to Forget'), primary: true, disabled: true, onClick: () => { if (pick) done(pick); } },
        ],
      });
    });
  }

  const all = () => G.S.team.concat(G.S.box || []);
  let running = false;
  async function run() {
    if (running || asking) return;
    running = true;
    try {
      for (let m; (m = all().find((v) => v.pend && v.pend.length));) {
        const text = await ask(m, m.pend[0]);
        if (text) G.ui.toast(text, 3200);
        G.save();
      }
    } finally { running = false; }
  }
  // choices left open (page closed during the question, growth in a place without its own question) come up in a quiet moment
  let quiet = 0;
  setInterval(() => {
    if ((asking || running) && !document.querySelector('.ln-win')) asking = running = false; // the question was wiped from the screen
    const free = G.S && G.S.started && (G.sceneName === 'ship' || G.sceneName === 'world') && !G.ui.isBlocking();
    if (!free) { quiet = 0; return; }
    if (++quiet >= 3 && all().some((m) => m.pend && m.pend.length)) run();
  }, 400);
  G.learn = { settle, ask, run };
})();
