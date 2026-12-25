// 星萤远征 UI kit: DOM helper, modals, confirm, dialogue box, toasts, element chips, bars, creature icons, layers.
// Everything lives inside #ui (960x600 logical px, scaled with the canvas). Replaces the core stub G.ui.
(function () {
  const G = window.G;
  const ui = {};

  const sfx = (name) => { try { if (G.audio && G.audio.sfx) G.audio.sfx(name); } catch (e) { /* audio is optional */ } };
  const safe = (fn, ...args) => { try { return fn && fn(...args); } catch (e) { console.error(e); } };
  const isField = (t) => !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  const matches = (node, sel) => { try { return !!node && !!node.matches && node.matches(sel); } catch (e) { return false; } };
  const focusEl = (node) => { try { node && node.focus && node.focus({ preventScroll: true }); } catch (e) { /* ignore */ } };
  const reducedMotion = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
  const UNITLESS = { opacity: 1, zIndex: 1, flex: 1, flexGrow: 1, flexShrink: 1, fontWeight: 1, lineHeight: 1, order: 1 };

  // ---------- root ----------
  let rootEl = null;
  function root() {
    if (rootEl && rootEl.isConnected) return rootEl;
    rootEl = document.getElementById('ui') || document.body;
    // one click sound for every enabled .btn / .tab; mouse-clicked buttons outside overlays drop focus
    // so Space/Enter keep going to the game instead of re-pressing a HUD button.
    rootEl.addEventListener('click', (e) => {
      const b = e.target && e.target.closest ? e.target.closest('.btn, .tab') : null;
      if (!b || !rootEl.contains(b)) return;
      if (b.disabled || b.hasAttribute('disabled') || b.classList.contains('disabled')) return;
      sfx('click');
      if (e.detail > 0 && !b.closest('.ui-back, .ui-dialog-wrap')) setTimeout(() => b.blur(), 0);
    }, true);
    // typing in an input inside #ui must not reach the scene's key handler
    rootEl.addEventListener('keydown', (e) => { if (isField(e.target)) e.stopPropagation(); });
    return rootEl;
  }
  ui.root = root;

  // ---------- element builder ----------
  function append(node, c) {
    if (c == null || c === false || c === true) return;
    if (Array.isArray(c)) { c.forEach((x) => append(node, x)); return; }
    node.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }

  ui.el = function el(tag, attrs, children) {
    const n = document.createElement(tag || 'div');
    if (attrs != null && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { children = attrs; attrs = null; }
    if (n.tagName === 'BUTTON' && !(attrs && 'type' in attrs)) n.type = 'button';
    if (attrs) {
      for (const k of Object.keys(attrs)) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'class' || k === 'className') n.className = Array.isArray(v) ? v.filter(Boolean).join(' ') : String(v);
        else if (k === 'text') n.textContent = String(v);
        else if (k === 'html') n.innerHTML = String(v);
        else if (k === 'style') {
          if (typeof v === 'string') n.style.cssText = v;
          else for (const s of Object.keys(v)) {
            let sv = v[s];
            if (sv == null) continue;
            if (typeof sv === 'number' && !UNITLESS[s]) sv = sv + 'px';
            if (s.includes('-')) n.style.setProperty(s, String(sv)); else n.style[s] = sv;
          }
        } else if (k.length > 2 && k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === 'value') n.value = v;
        else if (k === 'checked' || k === 'selected' || k === 'disabled') { n[k] = true; n.setAttribute(k, ''); }
        else if (v === true) n.setAttribute(k, '');
        else n.setAttribute(k, String(v));
      }
    }
    append(n, children);
    return n;
  };
  const el = ui.el;

  // ---------- overlay stack (modals + dialogs) ----------
  const stack = []; // entries: {type:'modal'|'dialog', el, panel, closable, close(), kill(), advance?()}
  let seq = 0;
  const removeEntry = (entry) => { const i = stack.indexOf(entry); if (i >= 0) stack.splice(i, 1); };
  function restoreFocus(prev, prevByKeyboard) {
    const top = stack[stack.length - 1];
    if (top) { focusEl(top.focusTarget || top.panel); return; }
    if (prevByKeyboard && prev && prev.isConnected && prev !== document.body) focusEl(prev);
    else if (document.activeElement && root().contains(document.activeElement)) document.activeElement.blur();
  }

  ui.isBlocking = () => stack.length > 0;

  // two dialogues are never open at once: one asked for during another waits here until the screen is free again
  const talkQ = [];
  const nextTalk = () => { if (!stack.length && talkQ.length) talkQ.shift()(); };

  ui.clear = () => {
    talkQ.length = 0;
    stack.splice(0).forEach((en) => safe(en.kill));
    if (document.activeElement && root().contains(document.activeElement)) document.activeElement.blur();
  };

  // ---------- modal ----------
  // o: {title, body: Node|htmlString|[nodes], buttons:[{label, primary, danger, small, disabled, onClick(close)}], onClose, wide, compact, closable=true}
  ui.modal = (o) => {
    o = o || {};
    const closable = o.closable !== false;
    const prev = document.activeElement;
    const prevByKeyboard = matches(prev, ':focus-visible');
    const titleId = 'ui-modal-title-' + (++seq);
    let closed = false;

    const body = el('div', { class: 'ui-modal-body' });
    // mark the body while more content waits below, so the css can fade its bottom edge as a scroll hint
    const more = () => { body.classList.toggle('more', body.scrollHeight - body.scrollTop - body.clientHeight > 6); dock(); };
    body.addEventListener('scroll', more, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(more).observe(body);
    if (window.MutationObserver) new MutationObserver(more).observe(body, { childList: true, subtree: true });
    setTimeout(more, 60);
    if (typeof o.body === 'string') body.innerHTML = o.body; else append(body, o.body);

    const head = (o.title || closable) ? el('div', { class: 'ui-modal-head' }, [
      el('h2', { class: 'ui-modal-title', id: titleId, text: o.title || '' }),
      closable ? el('button', { class: 'ui-x', 'aria-label': LL('关闭', 'Close'), title: LL('关闭（Esc）', 'Close (Esc)'), text: '✕', onclick: () => close() }) : null,
    ]) : null;

    const buttons = (o.buttons || []).filter(Boolean).map((b) => el('button', {
      class: ['btn', b.primary && 'primary', b.danger && 'danger', b.small && 'small', b.cls],
      disabled: !!b.disabled,
      text: b.label,
      onclick: () => { if (closed) return; if (b.onClick) safe(b.onClick, close); else close(); },
    }));
    const foot = buttons.length ? el('div', { class: 'ui-modal-foot' }, buttons) : null;

    const panel = el('div', {
      class: ['ui-modal', 'panel', o.wide && 'wide', o.compact && 'compact', o.cls],
      role: 'dialog', 'aria-modal': 'true',
      'aria-labelledby': o.title ? titleId : null, 'aria-label': o.title ? null : LL('面板', 'Panel'),
      tabindex: '-1',
    }, [head, body, foot]);
    const back = el('div', { class: 'ui-back' }, [panel]);

    const entry = {
      type: 'modal', el: back, panel, closable,
      close: () => close(),
      kill: () => { closed = true; back.remove(); },
    };
    function close() {
      if (closed) return;
      closed = true;
      removeEntry(entry);
      back.remove();
      sfx('close');
      restoreFocus(prev, prevByKeyboard);
      if (o.onClose) safe(o.onClose);
      dock(); nextTalk();
    }

    stack.push(entry);
    root().appendChild(back);
    sfx('open');
    const field = body.querySelector('input:not([type=hidden]), textarea, select');
    focusEl(field || panel);
    return { close, root: panel, body, back, buttons };
  };

  // ---------- confirm ----------
  ui.confirm = (text, onYes, onNo) => {
    let decided = false;
    const decide = (yes, close) => {
      if (decided) return;
      decided = true;
      if (close) close();
      safe(yes ? onYes : onNo);
    };
    return ui.modal({
      title: LL('请确认', 'Confirm'), compact: true,
      body: el('p', { class: 'ui-confirm-text', text: String(text == null ? '' : text) }),
      buttons: [
        { label: LL('取消', 'Cancel'), onClick: (close) => decide(false, close) },
        { label: LL('确定', 'OK'), primary: true, onClick: (close) => decide(true, close) },
      ],
      onClose: () => decide(false, null),
    });
  };

  // ---------- dialogue box ----------
  // lines: [string | {speaker|s, text|t}], opts: {speaker, onDone, speed (chars/s)}
  ui.dialog = (lines, opts) => {
    opts = opts || {};
    if (!Array.isArray(lines)) lines = lines == null ? [] : [lines];
    lines = lines.filter((l) => l != null && l !== '');
    const onDone = opts.onDone;
    if (!lines.length) {
      if (onDone) setTimeout(() => safe(onDone), 0);
      return { close() {}, advance() {}, root: null };
    }
    if (stack.some((en) => en.type === 'dialog')) {
      let live = null;
      const open = () => { live = ui.dialog(lines, opts); };
      talkQ.push(open);
      return {
        close(callDone) { if (live) { live.close(callDone); return; } const i = talkQ.indexOf(open); if (i >= 0) { talkQ.splice(i, 1); if (callDone) safe(onDone); } },
        advance() { if (live) live.advance(); },
        get root() { return live && live.root; },
      };
    }

    const prev = document.activeElement;
    const prevByKeyboard = matches(prev, ':focus-visible');
    const cps = (opts.speed || 38) * (window.SF_LANG === 'en' ? 2 : 1); // an English line has about twice the letters
    const instant = reducedMotion();

    const nameTab = el('div', { class: 'ui-dialog-name' });
    const textNode = document.createTextNode('');
    const textEl = el('div', { class: 'ui-dialog-text' }, [textNode]);
    const nextMark = el('div', { class: 'ui-dialog-next', 'aria-hidden': 'true', text: '▼' });
    const box = el('div', { class: 'ui-dialog', role: 'dialog', 'aria-modal': 'true' }, [nameTab, textEl, nextMark]);
    const wrap = el('div', { class: 'ui-dialog-wrap', tabindex: '-1' }, [box]);

    let index = 0, chars = [], shown = 0, typing = false, timer = null, closed = false;

    const norm = (line) => {
      let speaker = opts.speaker || '', text = line;
      if (typeof line === 'object') {
        speaker = line.speaker != null ? line.speaker : (line.s != null ? line.s : speaker);
        text = line.text != null ? line.text : (line.t != null ? line.t : '');
      }
      const playerName = (G.S && G.S.name) || '';
      return { speaker: String(speaker || ''), text: String(text).replace(/\{name\}/g, playerName) };
    };
    const delayFor = (c) => {
      const base = 1000 / cps;
      if ('。！？!?…'.includes(c)) return base * 6;
      if ('，、,;；：:'.includes(c)) return base * 3;
      return base;
    };
    function tick() {
      if (closed) return;
      if (shown >= chars.length) { typing = false; nextMark.classList.add('on'); return; }
      const c = chars[shown++];
      textNode.appendData(c);
      timer = setTimeout(tick, delayFor(c));
    }
    function showLine() {
      const { speaker, text } = norm(lines[index]);
      nameTab.textContent = speaker;
      nameTab.hidden = !speaker;
      box.classList.toggle('named', !!speaker);
      box.setAttribute('aria-label', (speaker ? speaker + LL('：', ': ') : '') + text);
      chars = Array.from(text);
      shown = 0;
      textNode.data = '';
      nextMark.classList.remove('on');
      textEl.scrollTop = 0;
      if (instant) { textNode.data = text; shown = chars.length; typing = false; nextMark.classList.add('on'); return; }
      typing = true;
      tick();
    }
    function finish(callDone) {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      removeEntry(entry);
      wrap.remove();
      restoreFocus(prev, prevByKeyboard);
      if (callDone && onDone) safe(onDone);
      nextTalk();
    }
    function advance() {
      if (closed) return;
      if (typing) { // first press completes the current line
        clearTimeout(timer);
        textNode.data = chars.join('');
        shown = chars.length;
        typing = false;
        nextMark.classList.add('on');
        return;
      }
      sfx('click');
      index++;
      if (index >= lines.length) finish(true); else showLine();
    }

    const entry = {
      type: 'dialog', el: wrap, panel: wrap, advance,
      close: () => finish(false),
      kill: () => { closed = true; clearTimeout(timer); wrap.remove(); },
    };
    wrap.addEventListener('click', (e) => { e.preventDefault(); advance(); });

    stack.push(entry);
    root().appendChild(wrap);
    focusEl(wrap);
    showLine();
    return { close: (callDone) => finish(!!callDone), advance, root: box };
  };

  // global keys: Esc closes the top modal, Space/Enter advance the top dialog, Tab stays inside the top overlay
  window.addEventListener('keydown', (e) => {
    const top = stack[stack.length - 1];
    if (!top) return;
    if (e.key === 'Escape' || e.key === 'Esc') {
      e.preventDefault(); e.stopPropagation();
      if (top.type === 'modal' && top.closable && !e.repeat) top.close();
      return;
    }
    if (e.key === 'Tab') {
      const items = Array.from(top.panel.querySelectorAll(FOCUSABLE)).filter((x) => !x.disabled && x.getClientRects().length);
      if (!items.length) { e.preventDefault(); focusEl(top.panel); return; }
      const i = items.indexOf(document.activeElement);
      if (e.shiftKey ? i <= 0 : (i === -1 || i === items.length - 1)) {
        e.preventDefault();
        focusEl(e.shiftKey ? items[items.length - 1] : items[0]);
      }
      return;
    }
    if (top.type === 'dialog' && (e.key === 'Enter' || e.key === ' ' || e.code === 'Space') && !isField(e.target)) {
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) top.advance();
    }
  }, true);

  // ---------- toasts ----------
  let toastBox = null;
  // notices raised during a battle wait until it is over, so they never cover the fight; { now: true } shows at once
  const held = [], waiting = [];
  const fighting = () => G.sceneName === 'battle';
  // while a panel is open, or the full-screen rift pages, there is room for one notice only
  const room = () => (stack.some((en) => en.type === 'modal') || document.querySelector('#ui .rf-lob, #ui .rf-bot') ? 1 : 2);
  const pump = () => { while (waiting.length && !fighting() && (!toastBox || toastBox.children.length < room())) waiting.shift()(); };
  // With a panel open the notice goes where no panel has a button: above the panel, or, if the panel fills the screen,
  // on its title bar between the title and the close button.
  function dock() {
    const t = toastBox && toastBox.isConnected && toastBox.lastChild, en = stack.filter((q) => q.type === 'modal').pop();
    if (!t || !en) return;
    const box = root().getBoundingClientRect(), k = box.width / G.W || 1, at = (n) => { const r = n.getBoundingClientRect(); return { l: (r.left - box.left) / k, t: (r.top - box.top) / k, r: (r.right - box.left) / k, b: (r.bottom - box.top) / k }; };
    const p = { t: en.panel.offsetTop }, title = en.panel.querySelector('.ui-modal-title'), x = en.panel.querySelector('.ui-x'), set = (l, w) => { toastBox.style.setProperty('--dock-x', l + 'px'); toastBox.style.setProperty('--dock-w', w + 'px'); };
    set(200, 560);
    let y = p.t - t.offsetHeight - 8;
    if (y < 4 && title) {
      const g = document.createRange(); g.selectNodeContents(title);
      const l = title.textContent ? at(g).r + 14 : at(en.panel).l + 20, r = (x ? at(x).l : at(en.panel).r) - 10, h = en.panel.querySelector('.ui-modal-head');
      set(l, Math.max(180, r - l)); y = p.t + h.offsetTop + h.offsetHeight / 2 - t.offsetHeight / 2;
    }
    toastBox.style.setProperty('--dock-y', Math.max(4, y) + 'px');
  }
  // after the battle: what was already waiting, then what the battle held back (the newest eight), two at a time
  if (G.on) G.on('scene', (e) => {
    if (e.name === 'battle') return;
    setTimeout(() => { if (fighting()) return; held.splice(0).forEach(([t, m]) => ui.toast(t, m, { queue: true })); pump(); }, 500);
  });
  ui.toast = (text, ms, opts) => {
    const now = !!(opts && opts.now);
    if (fighting() && !now) { held.push([text, ms]); if (held.length > 8) held.shift(); return null; }
    const dur = ms == null ? 2200 : ms;
    if (!toastBox || !toastBox.isConnected) {
      toastBox = el('div', { class: 'ui-toasts', role: 'status', 'aria-live': 'polite' });
      root().appendChild(toastBox);
    }
    const t = el('div', { class: 'ui-toast', text: String(text == null ? '' : text) });
    // at most two on screen; the rest wait their turn (the newest twelve are kept)
    const show = () => {
      t._at = Date.now(); toastBox.appendChild(t); dock();
      setTimeout(() => {
        t.classList.add('out');
        setTimeout(() => { t.remove(); pump(); }, 280);
      }, dur);
    };
    // two at a time; a newer notice pushes out one that has already been read for a moment, so a reply to a click shows at once
    if (toastBox.children.length >= room()) { const o = toastBox.firstChild; if (o && ((Date.now() - (o._at || 0) > 700 && !waiting.length && !(opts && opts.queue)) || (now && fighting()))) { o.remove(); show(); } else { waiting.push(show); while (waiting.length > 12) waiting.shift(); } } else show();
    return t;
  };

  // ---------- small widgets ----------
  ui.elChip = (elId) => {
    const e = G.ELS && G.ELS[elId];
    return el('span', {
      class: 'chip el-' + (e ? elId : 'none'),
      text: e ? e.name : '?',
      title: e ? e.name + LL('属性', ' type') : LL('未知属性', 'Unknown type'),
    });
  };

  // HP bar; the node also gets .set(cur, max) for live updates
  ui.hpBar = (cur, max) => {
    const fill = el('div', { class: 'fill' });
    const bar = el('div', { class: 'bar hp', role: 'meter', 'aria-valuemin': '0' }, [fill]);
    bar.set = (c, m) => {
      const mx = Math.max(0, Number(m) || 0), cv = Math.max(0, Number(c) || 0);
      const r = mx > 0 ? G.clamp(cv / mx, 0, 1) : 0;
      fill.style.width = (r * 100).toFixed(1) + '%';
      bar.classList.toggle('mid', r <= 0.5 && r > 0.2);
      bar.classList.toggle('low', r <= 0.2);
      bar.setAttribute('aria-valuemax', String(mx));
      bar.setAttribute('aria-valuenow', String(Math.ceil(cv)));
      bar.title = LL('体力 ', 'HP ') + Math.ceil(cv) + ' / ' + mx;
    };
    bar.set(cur, max);
    return bar;
  };

  // sprite art: fit the creature's own outline to a size x size box, centred, so small first stages are not tiny.
  // Returns false when the species has no sprite (caller draws the old way).
  ui.drawMonFit = (ctx, spId, size, opts) => {
    const sm = G.SPRITE_META && G.SPRITE_META[spId], sp = G.SPECIES && G.SPECIES[spId];
    if (!(sm && sm.bb && G.ART && G.ART[spId])) return false;
    const side = sm.span * 2, top = -(sm.span + sm.cy * Math.cos(sm.pitch)), b = sm.bb;
    const s = (size * 0.8) / (Math.max(b[2] - b[0], b[3] - b[1]) * side);
    const ux = -sm.span + ((b[0] + b[2]) / 2) * side, uy = top + ((b[1] + b[3]) / 2) * side;
    G.drawCreature(ctx, spId, size / 2 - ux * s, size / 2 - uy * s, (s * 100) / ((sp && sp.look && sp.look.scale) || 1), Object.assign({ t: 0, noShadow: true }, opts || {}));
    return true;
  };
  // icons made before the sprites finished loading are drawn again once they have
  const redraw = (cv, ctx, spId, size, opts) => {
    if (!G.spriteWhen || G.spriteReady(spId)) return;
    G.spriteWhen(spId, () => { ctx.clearRect(0, 0, size, size); ctx.save(); try { ui.drawMonFit(ctx, spId, size, opts); } finally { ctx.restore(); } });
  };
  ui.monIconRedraw = redraw;
  // A creature not met yet is only an outline: its first frame is enough (G.spriteStill), two at a time, and each picture is kept.
  const outlines = new Map(), outlineQ = [];
  let outlineBusy = 0;
  const nextOutline = () => {
    while (outlineBusy < 2 && outlineQ.length) {
      const o = outlineQ.shift(); outlineBusy++;
      const paint = () => {
        const pic = el('canvas', { width: o.size * 2, height: o.size * 2 }), c = pic.getContext('2d');
        c.setTransform(2, 0, 0, 2, 0, 0); ui.drawMonFit(c, o.id, o.size, { silhouette: true });
        o.pic = pic; o.wait.splice(0).forEach((f) => f(pic));
      };
      G.spriteStill(o.id).then((run) => { if (run) run(paint); else if (G.spriteReady(o.id)) paint(); else G.spriteWhen(o.id, paint); })
        .catch((e) => console.error(e)).then(() => { outlineBusy--; nextOutline(); });
    }
  };
  const outline = (ctx, id, size) => {
    const key = id + '|' + size, put = (pic) => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(pic, 0, 0); ctx.restore(); };
    let o = outlines.get(key);
    if (o && o.pic) { put(o.pic); return; }
    if (!o) { outlines.set(key, (o = { id, size, pic: null, wait: [] })); outlineQ.push(o); }
    o.wait.push(put); nextOutline();
  };

  // static creature portrait on a <canvas>; opts are passed to G.drawCreature (e.g. {silhouette:true})
  ui.monIcon = (spId, size, opts) => {
    size = size || 56;
    opts = opts || {};
    const dpr = 2;
    const sp = G.SPECIES && G.SPECIES[spId];
    const cv = el('canvas', {
      class: 'mon-icon', width: size * dpr, height: size * dpr,
      role: 'img', 'aria-label': sp && !opts.silhouette ? sp.name : LL('未知星灵', 'Unknown Lumen'),
      style: { width: size + 'px', height: size + 'px' },
    });
    const ctx = cv.getContext('2d');
    if (!ctx) return cv;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (opts.silhouette && G.spriteStill && G.SPRITE_META && G.SPRITE_META[spId] && !G.spriteReady(spId)) { outline(ctx, spId, size); return cv; }
    if (typeof G.drawCreature === 'function') {
      const scale = G.clamp((sp && sp.look && sp.look.scale) || 1, 0.6, 1.6);
      ctx.save();
      try {
        if (ui.drawMonFit(ctx, spId, size, opts)) { ctx.restore(); if (redraw) redraw(cv, ctx, spId, size, opts); return cv; }
        G.drawCreature(ctx, spId, size / 2, size * 0.9, (size * 0.55) / scale, Object.assign({ t: 0 }, opts));
        ctx.restore();
        return cv;
      } catch (e) {
        console.error(e);
        ctx.restore();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, size, size);
      }
    }
    // placeholder while the renderer is missing
    ctx.fillStyle = '#1d2c55';
    ctx.strokeStyle = '#3fe3cf';
    ctx.lineWidth = Math.max(1.5, size / 28);
    ctx.beginPath();
    ctx.arc(size / 2, size * 0.55, size * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd451';
    ctx.font = `${Math.round(size * 0.32)}px "ZCOOL KuaiLe", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', size / 2, size * 0.56);
    return cv;
  };

  // ---------- persistent scene layers ----------
  ui.layer = (id) => {
    const key = 'ui-layer-' + id;
    let d = document.getElementById(key);
    if (!d) {
      d = el('div', { id: key, class: 'layer', 'data-layer': id });
      root().appendChild(d);
    }
    return d;
  };
  ui.removeLayer = (id) => {
    const d = document.getElementById('ui-layer-' + id);
    if (d) d.remove();
  };

  G.ui = ui;
})();
