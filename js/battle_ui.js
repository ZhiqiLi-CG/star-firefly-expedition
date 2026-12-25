// 星萤远征 battle scene (G.scenes.battle): plays the engine's event lists back with canvas animations,
// DOM status plates, a message box and the action menu. Input is locked while events play.
(function () {
  const G = window.G;

  const POS = {
    p: { x: 250, y: 430, size: 150, flip: true, rx: 125, ry: 30 },
    f: { x: 700, y: 300, size: 130, flip: false, rx: 105, ry: 24 },
  };
  const TYPE_SPEED = 62;  // chars / second
  const MSG_HOLD = 0.75;  // seconds a finished message stays before auto-advancing
  const CAPSULE_COL = { capsule: '#3fe0c5', capsule2: '#ffd84a', capsule3: '#c69cff' };

  const CSS = `
.bt-layer{font-family:"Noto Sans SC",sans-serif;color:#eef6ff}
.bt-plate{position:absolute;width:330px;padding:8px 12px 9px;border-radius:14px;box-sizing:border-box;
  background:rgba(9,16,38,.86);border:1px solid rgba(127,255,212,.35);box-shadow:0 6px 22px rgba(0,0,0,.35);
  transition:opacity .25s,transform .25s;pointer-events:none}
.bt-plate.off{opacity:0;transform:translateY(-8px)}
.bt-plate.bt-f{left:24px;top:26px}
.bt-plate.bt-p{right:24px;top:346px;width:340px}
.bt-pl-top{display:flex;align-items:center;gap:6px;white-space:nowrap}
.bt-name{font-family:"ZCOOL KuaiLe","Noto Sans SC",sans-serif;font-size:21px;letter-spacing:1px;flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
.bt-name.long{font-size:17px;letter-spacing:0;line-height:28px}
.bt-pl-top>:not(.bt-name){flex:none}
.bt-lv{font-size:13px;color:#ffe680;font-weight:700}
.bt-chips{display:inline-flex;gap:3px}
.bt-chips .chip{font-size:11px;padding:1px 6px}
.bt-st{font-size:11px;padding:1px 6px;border-radius:8px;color:#10142a;font-weight:700}
.bt-st:empty{display:none}
.bt-tag{font-size:11px;color:#ffd84a;border:1px solid rgba(255,216,74,.6);border-radius:8px;padding:0 6px}
.bt-dots{margin-left:auto;display:inline-flex;gap:4px}
.bt-dot{width:8px;height:8px;border-radius:50%;background:#ffd84a;box-shadow:0 0 6px #ffd84a}
.bt-dot.down{background:#4a5370;box-shadow:none}
.bt-hprow{display:flex;align-items:center;gap:8px;margin-top:6px}
.bt-hprow b{font-size:11px;color:#ffe680}
.bt-bar{position:relative;flex:1;height:10px;border-radius:6px;background:rgba(255,255,255,.12);overflow:hidden}
.bt-bar>.fill{position:absolute;left:0;top:0;bottom:0;border-radius:6px;transition:none}
.bt-hpnum{font-size:13px;min-width:74px;text-align:right;font-variant-numeric:tabular-nums}
.bt-exprow{display:flex;align-items:center;gap:8px;margin-top:5px}
.bt-exprow b{font-size:10px;color:#8fd6c8}
.bt-exprow .bt-bar{height:5px}
.bt-exprow .fill{background:linear-gradient(90deg,#3fe0c5,#9ff7ff)}
.bt-abrow{display:flex;align-items:center;gap:5px;margin-top:5px;white-space:nowrap;overflow:hidden}
.bt-abrow:empty{display:none}
.bt-ab,.bt-rule,.bt-shield{font-size:11px;line-height:16px;padding:0 7px;border-radius:8px;pointer-events:auto;cursor:help;user-select:none}
.bt-ab{color:#bff8ea;background:rgba(63,224,197,.14);border:1px solid rgba(127,255,212,.5)}
.bt-ab::before{content:"${LL('特性 ', 'Trait ')}";color:rgba(191,248,234,.6)}
.bt-rule{color:#ffe6a0;background:rgba(240,112,60,.2);border:1px solid rgba(255,190,90,.7);font-weight:700}
.bt-rule::before{content:"◆ ";color:#ffb347}
.bt-rule i{font-style:normal;font-weight:400;color:#ffd0a0;margin-left:4px}
.bt-shield{color:#d8f4ff;background:rgba(120,190,255,.18);border:1px solid rgba(160,215,255,.6);cursor:default}
.bt-abrow{flex-wrap:wrap}
.bt-stage{font-size:11px;line-height:16px;padding:0 5px;border-radius:8px;font-weight:700;color:#10142a;background:#7fe8c8;white-space:nowrap}
.bt-stage.down{background:#a9b8ff}
.bt-pulse{animation:btPulse .9s ease-out}
@keyframes btPulse{0%{box-shadow:0 0 0 0 rgba(255,230,120,.9);transform:scale(1.18)}100%{box-shadow:0 0 0 8px rgba(255,230,120,0);transform:scale(1)}}
.bt-bottom{position:absolute;left:12px;right:12px;bottom:10px;height:118px;display:flex;gap:10px;padding:10px;box-sizing:border-box;
  border-radius:16px;background:rgba(7,12,30,.92);border:1px solid rgba(255,226,120,.38);box-shadow:0 -4px 24px rgba(0,0,0,.35)}
.bt-msg{position:relative;flex:1;font-size:19px;line-height:1.55;padding:6px 12px;cursor:pointer;user-select:none;overflow:hidden}
.bt-more{position:absolute;right:12px;bottom:4px;color:#ffe066;font-size:14px;animation:btBlink .8s infinite}
@keyframes btBlink{50%{opacity:.15}}
.bt-menu{width:380px;display:grid;grid-template-columns:1fr 1fr;gap:8px}
.bt-menu:empty{display:none}
.bt-menu .btn{margin:0;width:100%;height:100%;min-height:0;font-size:18px;box-sizing:border-box}
.bt-bottom.wide .bt-msg{flex:0 0 250px;font-size:16px}
.bt-bottom.wide .bt-menu{flex:1;width:auto;grid-template-columns:1fr 1fr 66px;grid-template-rows:1fr 1fr}
.bt-back{grid-column:3;grid-row:1 / span 2}
.bt-mv{display:flex !important;flex-direction:column;justify-content:center;align-items:flex-start;text-align:left;padding:3px 10px !important;
  border-left:6px solid var(--c) !important;gap:2px;overflow:hidden}
.bt-mv .nm{font-size:16px;font-weight:700;white-space:nowrap}
.bt-mv .meta{display:flex;align-items:center;gap:6px;font-size:12px;opacity:.9;white-space:nowrap}
.bt-mv .meta .chip{font-size:10px;padding:0 5px}
.bt-hint{font-size:11px;font-weight:700;padding:0 5px;border-radius:6px}
.bt-hint.good{color:#1a1400;background:#ffe066}
.bt-hint.bad{color:#d7deea;background:rgba(150,165,190,.35)}
.bt-pop{position:absolute;left:50%;top:64px;transform:translateX(-50%);width:540px;max-height:392px;overflow-y:auto;padding:14px 16px;
  box-sizing:border-box;border-radius:16px;background:rgba(8,14,34,.96);border:1px solid rgba(127,255,212,.45);box-shadow:0 10px 40px rgba(0,0,0,.5);z-index:5}
/* the lists take the place of the message bar: both creatures and both plates stay in view while choosing */
#ui .bt-pop{left:12px;right:12px;top:auto;bottom:10px;transform:none;width:auto;height:118px;max-height:none;overflow:visible;padding:8px 10px;display:flex;gap:10px}
#ui .bt-pop h3{position:absolute;left:14px;bottom:100%;margin:0 0 3px;padding:2px 12px;font-size:16px;line-height:20px;border-radius:9px;background:rgba(8,14,34,.88)}
.bt-pop h3 small{font:12px "Noto Sans SC",sans-serif;color:#cfe0f5;margin-left:8px}
.bt-list{flex:1;min-width:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:5px 7px;height:100%;overflow-y:auto}
.bt-list>.muted{grid-column:1 / -1;align-self:center}
#ui .bt-pop .bt-row{margin:0;min-width:0;min-height:30px;padding:0 9px;gap:8px;overflow:hidden}
.bt-pop .bt-row .t1{font-size:14px;gap:5px;white-space:nowrap}
.bt-pop .bt-row .t2{margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bt-pop .bt-row .hpr{display:flex;align-items:center;gap:7px;margin-top:2px}.bt-pop .bt-row .hpr .bt-bar{margin:0;flex:0 0 74px}
.bt-pop .bt-row.it .info{display:flex;align-items:center;gap:8px}.bt-pop .bt-row.it .t2{flex:1;min-width:0}
.bt-odds{font-size:12px;font-weight:700;line-height:17px;padding:0 7px;border-radius:8px;color:#10142a;background:#7fe8c8}.bt-odds.mid{background:#ffe066}.bt-odds.low{background:#ff9f8f}
#ui .bt-pop .bt-popfoot{position:static;margin:0;padding:0;border:0;background:none;flex:0 0 66px;display:flex}
#ui .bt-pop .bt-popfoot .btn{width:100%;height:100%;padding:0}
/* a menu that would cost the turn wakes up in a quarter of a second: it is dim until it listens */
.bt-arm{animation:btArm var(--arm,.24s) ease-in}
@keyframes btArm{0%{opacity:.25}85%{opacity:.5}100%{opacity:1}}
.bt-msg.info{font-size:14px!important;line-height:1.45}
.bt-msg.info.long{font-size:13px!important;line-height:1.4}
.bt-info{display:block;color:#ffe680;font-size:12.5px}
.bt-pop h3{margin:0 0 10px;font-family:"ZCOOL KuaiLe","Noto Sans SC",sans-serif;font-weight:400;font-size:22px;color:#ffe680}
.bt-row{display:flex;align-items:center;gap:10px;padding:7px 10px;margin-bottom:6px;border-radius:10px;background:rgba(255,255,255,.05);
  border:1px solid transparent;cursor:pointer}
.bt-row:hover{border-color:rgba(127,255,212,.7);background:rgba(127,255,212,.08)}
.bt-row.dis{opacity:.42;cursor:default}
.bt-row.dis:hover{border-color:transparent;background:rgba(255,255,255,.05)}
.bt-row .info{flex:1;min-width:0}
.bt-row .t1{display:flex;align-items:center;gap:6px;font-size:15px;font-weight:700}
.bt-row .t2{font-size:12px;opacity:.75;margin-top:2px}
.bt-row .bt-bar{max-width:170px;height:8px;margin-top:5px}
.bt-row .cnt{font-size:16px;color:#ffe680;font-weight:700}
.bt-row canvas{flex:0 0 auto}
.bt-pop .bt-popfoot{display:flex;justify-content:flex-end;margin-top:6px}
`;

  // ---------------- module state ----------------
  let b = null, opts = {}, layer = null, dom = null, disp = null;
  let alive = false, busy = true, ended = false, menuMode = 'none';
  let timers = [], tweens = [], moveFx = [], capsule = null, evo = null, msg = null, flash = 0;
  let stars = null, hitStop = 0, poseTime = 0, menuAt = 0, trained = false;

  // ---------------- small helpers ----------------
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* ignore */ } };
  const elColor = (el) => (el && G.ELS[el] ? G.ELS[el].color : '#ffffff');
  const lerp = (a, c, k) => a + (c - a) * k;
  const easeOut = (k) => 1 - (1 - k) * (1 - k);
  const easeIn = (k) => k * k;
  const linear = (k) => k;
  const easeBack = (k) => { const s = 1.7; const x = k - 1; return 1 + x * x * ((s + 1) * x + s); };
  const bounce = (k) => {
    if (k < 1 / 2.75) return 7.5625 * k * k;
    if (k < 2 / 2.75) { k -= 1.5 / 2.75; return 7.5625 * k * k + 0.75; }
    if (k < 2.5 / 2.75) { k -= 2.25 / 2.75; return 7.5625 * k * k + 0.9375; }
    k -= 2.625 / 2.75; return 7.5625 * k * k + 0.984375;
  };
  const wait = (sec) => new Promise((res) => timers.push({ t: sec, res }));
  function tween(obj, key, to, dur, ease) {
    for (let i = tweens.length - 1; i >= 0; i--) {
      if (tweens[i].obj === obj && tweens[i].key === key) { const r = tweens[i].res; tweens.splice(i, 1); r(); }
    }
    return new Promise((res) => tweens.push({ obj, key, a: obj[key], b: to, d: Math.max(0.001, dur), t: 0, ease: ease || easeOut, res }));
  }
  function h(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function chip(elId) {
    if (G.ui.elChip) { try { return G.ui.elChip(elId); } catch (e) { /* fall through */ } }
    const c = h('span', 'chip el-' + elId, G.ELS[elId] ? G.ELS[elId].name : elId);
    c.style.background = elColor(elId); c.style.color = '#10142a';
    return c;
  }
  const markOf = (uid) => (G.markOf ? G.markOf(uid) : null); // trace of a second parent (js/x_hatch.js)
  function monIcon(sp, size, lum, mark) {
    if (G.ui.monIcon) { try { return G.ui.monIcon(sp, size, lum || mark ? { lum: !!lum, mark } : undefined); } catch (e) { /* fall through */ } }
    const c = h('div'); c.style.cssText = `width:${size}px;height:${size}px;border-radius:50%;background:${elColor((G.SPECIES[sp] || {}).el ? G.SPECIES[sp].el[0] : null)};opacity:.7`;
    return c;
  }
  const hpColor = (f) => (f > 0.5 ? '#5fe08a' : f > 0.2 ? '#f2c832' : '#f0503c');
  function hpBar(cur, max) {
    const bar = h('div', 'bar bt-bar'), fill = h('div', 'fill');
    const f = max > 0 ? G.clamp(cur / max, 0, 1) : 0;
    fill.style.width = (f * 100).toFixed(1) + '%'; fill.style.background = hpColor(f);
    bar.appendChild(fill);
    return bar;
  }
  const blankDisp = () => ({
    uid: 0, sp: null, lum: 0, name: '', lv: 1, hp: 0, max: 1, status: null, els: [], frac: 0,
    ab: null, rule: null, ruleState: null, shield: 0, st: {},
    hpShown: 0, expShown: 0, visible: false, alpha: 1, scale: 1, dx: 0, dy: 0, hurt: 0, flash: 0, shake: 0, evoHide: false,
    action: null, reaction: null, idleStart: null,
    _hp: -1, _exp: -1,
  });

  // ---------------- DOM ----------------
  function injectStyle() {
    if (document.getElementById('bt-style')) return;
    const st = document.createElement('style');
    st.id = 'bt-style'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  function getLayer() {
    if (G.ui.layer) return G.ui.layer('battle');
    const root = document.getElementById('ui') || document.body;
    let l = document.getElementById('layer-battle');
    if (!l) {
      l = h('div'); l.id = 'layer-battle';
      l.style.cssText = 'position:absolute;left:0;top:0;width:960px;height:600px;pointer-events:none';
      root.appendChild(l);
    }
    return l;
  }

  function buildPlate(side) {
    const root = h('div', `panel bt-plate bt-${side} off`);
    const top = h('div', 'bt-pl-top');
    const name = h('span', 'bt-name'), lv = h('span', 'bt-lv'), chips = h('span', 'bt-chips'), st = h('span', 'badge bt-st');
    top.append(name, lv, chips, st);
    let dots = null;
    if (side === 'f') {
      if (opts.kind === 'boss' || opts.kind === 'tower' || opts.kind === 'trainer') {
        top.appendChild(h('span', 'bt-tag', opts.kind === 'boss' ? LL('首领', 'Boss') : opts.kind === 'tower' ? LL('试炼', 'Trial') : LL('对手', 'Rival')));
      }
      dots = h('span', 'bt-dots');
      top.appendChild(dots);
    }
    const hpRow = h('div', 'bt-hprow');
    const bar = h('div', 'bar bt-bar'), fill = h('div', 'fill');
    bar.appendChild(fill);
    hpRow.append(h('b', null, 'HP'), bar);
    let hpNum = null;
    if (side === 'p') { hpNum = h('span', 'bt-hpnum num'); hpRow.appendChild(hpNum); }
    root.append(top, hpRow);
    let expFill = null;
    if (side === 'p') {
      const er = h('div', 'bt-exprow'), eb = h('div', 'bar exp bt-bar');
      expFill = h('div', 'fill'); eb.appendChild(expFill);
      er.append(h('b', null, 'EXP'), eb);
      root.appendChild(er);
    }
    // 特性 tag, 首领机制 badge (boss), barrier points; hover = title, click/tap = toast with the rule text
    const abRow = h('div', 'bt-abrow');
    const ab = tagEl('bt-ab'), rule = tagEl('bt-rule'), shield = h('span', 'bt-shield');
    root.appendChild(abRow);
    return { root, name, lv, chips, st, dots, fill, hpNum, expFill, abRow, ab, rule, shield, stage: {} };
  }
  function tagEl(cls) {
    const e = h('span', cls);
    e.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    e.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (e.dataset.tip) G.ui.toast(e.dataset.tip, 4200, { now: true });
    });
    return e;
  }
  function pulse(e) {
    if (!e) return;
    e.classList.remove('bt-pulse');
    void e.offsetWidth; // restart the animation
    e.classList.add('bt-pulse');
  }

  function buildDom() {
    layer = getLayer();
    layer.innerHTML = '';
    layer.classList.add('bt-layer');
    const plate = { f: buildPlate('f'), p: buildPlate('p') };
    const bottom = h('div', 'panel bt-bottom');
    const msgBox = h('div', 'bt-msg'), msgText = h('span'), more = h('span', 'bt-more', '▼');
    more.style.display = 'none';
    msgBox.append(msgText, more);
    msgBox.addEventListener('pointerdown', (e) => { e.stopPropagation(); advance(); });
    const menu = h('div', 'bt-menu');
    bottom.append(msgBox, menu);
    const pop = h('div', 'panel bt-pop');
    pop.style.display = 'none';
    layer.append(plate.f.root, plate.p.root, bottom, pop);
    dom = { plate, bottom, msgBox, msgText, more, menu, pop };
  }

  function renderPlate(side) {
    if (!dom) return;
    const d = disp[side], pl = dom.plate[side];
    pl.name.textContent = d.name;
    pl.lv.textContent = 'Lv.' + d.lv;
    pl.chips.innerHTML = '';
    (d.els || []).forEach((e) => pl.chips.appendChild(chip(e)));
    const S = G.Battle.STATUS[d.status];
    pl.st.textContent = S ? S.name : '';
    pl.st.style.background = S ? S.color : '';
    if (pl.dots) {
      pl.dots.innerHTML = '';
      const n = d.foeCount || 1;
      if (n > 1) for (let i = 0; i < n; i++) pl.dots.appendChild(h('span', 'bt-dot' + (i < d.foeIdx ? ' down' : '')));
    }
    pl.name.classList.remove('long'); if (pl.name.scrollWidth > pl.name.clientWidth) pl.name.classList.add('long'); // a long nickname next to two elements and a status
    renderTags(side);
    d._hp = -1; d._exp = -1;
    renderBars(side);
  }

  const STAGE = { atk: LL('攻', 'ATK'), def: LL('防', 'DEF'), spa: LL('特攻', 'SPR'), spd: LL('特防', 'WRD'), spe: LL('速', 'SPD'), acc: LL('命中', 'ACC') }; // short names on the plate
  function renderTags(side) {
    if (!dom) return;
    const d = disp[side], pl = dom.plate[side];
    const kids = [];
    if (d.rule) {
      pl.rule.textContent = d.rule.name;
      if (d.ruleState) pl.rule.appendChild(h('i', null, d.ruleState));
      const tip = LL(`首领机制【${d.rule.name}】${d.rule.desc}`, `Boss Rule: ${d.rule.name}. ${d.rule.desc}`);
      pl.rule.title = tip; pl.rule.dataset.tip = tip;
      kids.push(pl.rule);
    }
    if (d.ab) {
      pl.ab.textContent = d.ab.name;
      const tip = LL(`特性【${d.ab.name}】${d.ab.desc}`, `Trait: ${d.ab.name}. ${d.ab.desc}`);
      pl.ab.title = tip; pl.ab.dataset.tip = tip;
      kids.push(pl.ab);
    }
    if (d.shield > 0) {
      pl.shield.textContent = LL(`护盾 ${d.shield}`, `Shield ${d.shield}`);
      pl.shield.title = LL('护盾会先替它承受伤害', 'The shield takes damage first');
      kids.push(pl.shield);
    }
    // only touch the DOM when the set of tags changed, so a running pulse animation is not cut off
    for (const k of Object.keys(STAGE)) {
      const n = (d.st && d.st[k]) || 0;
      if (!n) continue;
      const s = pl.stage[k] || (pl.stage[k] = h('span', 'bt-stage'));
      s.textContent = STAGE[k] + (n > 0 ? '↑' : '↓') + Math.abs(n); s.classList.toggle('down', n < 0);
      s.title = LL(`${G.Battle.STAT_NAMES[k]}${n > 0 ? '提高' : '降低'}了 ${Math.abs(n)} 级，换下场后恢复`, `${G.Battle.STAT_NAMES[k]} ${n > 0 ? 'raised' : 'lowered'} by ${Math.abs(n)} stage${Math.abs(n) === 1 ? '' : 's'}. Resets on switching out`);
      kids.push(s);
    }
    const cur = Array.from(pl.abRow.children);
    if (cur.length !== kids.length || cur.some((c, i) => c !== kids[i])) {
      pl.abRow.innerHTML = '';
      kids.forEach((k) => pl.abRow.appendChild(k));
      if (side === 'p') { // a second row of tags lifts the plate instead of sliding under the message bar
        pl.root.style.marginTop = '';
        const over = pl.root.offsetTop + pl.root.offsetHeight - 468;
        if (over > 0) pl.root.style.marginTop = -over + 'px';
      }
    }
  }

  function renderBars(side) {
    if (!dom) return;
    const d = disp[side], pl = dom.plate[side];
    const hpR = Math.round(d.hpShown);
    if (hpR !== d._hp) {
      d._hp = hpR;
      const f = d.max > 0 ? G.clamp(d.hpShown / d.max, 0, 1) : 0;
      pl.fill.style.width = (f * 100).toFixed(1) + '%';
      pl.fill.style.background = hpColor(f);
      if (pl.hpNum) pl.hpNum.textContent = `${hpR} / ${d.max}`;
    }
    if (pl.expFill) {
      const e = Math.round(d.expShown * 400);
      if (e !== d._exp) { d._exp = e; pl.expFill.style.width = (G.clamp(d.expShown, 0, 1) * 100).toFixed(1) + '%'; }
    }
  }

  // the band thickens when a creature on the field is nearly down (an empty plate does not count)
  function tension() {
    const low = (d) => d.visible && d.max > 0 && d.hpShown / d.max < 0.3;
    try { if (G.audio.level) G.audio.level(low(disp.p) || low(disp.f)); } catch (e) { /* ignore */ }
  }
  function showPlate(side, on) { if (dom) dom.plate[side].root.classList.toggle('off', !on); }

  // ---------------- message box ----------------
  function say(text) {
    return new Promise((res) => {
      msg = { full: String(text), n: 0, done: false, hold: 0, res };
      renderMsg();
    });
  }
  function renderMsg() {
    if (!dom || !msg) return;
    dom.msgBox.classList.remove('info');
    dom.msgText.textContent = msg.full.slice(0, Math.floor(msg.n));
    dom.more.style.display = msg.done ? '' : 'none';
  }
  function setPrompt(text) {
    msg = null;
    if (!dom) return;
    dom.msgBox.classList.remove('info');
    dom.msgText.textContent = text;
    dom.more.style.display = 'none';
  }
  // Space / Enter / click: finish typing, or go to the next message
  function advance() {
    if (!msg) return;
    if (!msg.done) { msg.n = msg.full.length; msg.done = true; msg.hold = MSG_HOLD * 0.6; renderMsg(); return; }
    const r = msg.res; msg = null; r();
  }

  // ---------------- menus ----------------
  function clearMenu() {
    if (!dom) return;
    dom.menu.innerHTML = '';
    dom.bottom.classList.remove('wide');
    menuAt = performance.now();
  }
  // A choice that spends the turn and has just appeared under the cursor ignores the click meant for what was there before
  // (also the second half of a slow double click). It is drawn dim for that moment (.bt-arm). 技能 / 星灵 / 背包 answer at once.
  const ARM = 240;
  const tooSoon = (ev, ms) => { const age = performance.now() - menuAt; return ev.isTrusted && (age < (ms || ARM) || (ev.detail > 1 && age < 600)); };
  function arm(e, ms) { e.classList.remove('bt-arm'); void e.offsetWidth; e.style.setProperty('--arm', (ms || ARM) / 1000 + 's'); e.classList.add('bt-arm'); }
  function closePop() { if (dom) { dom.pop.style.display = 'none'; dom.pop.innerHTML = ''; } }
  function btn(label, cls, onClick, disabled) {
    const e = h('button', 'btn ' + (cls || ''), label);
    if (disabled) e.disabled = true;
    e.addEventListener('click', (ev) => { ev.stopPropagation(); if (!e.disabled && !(menuMode !== 'main' && tooSoon(ev))) onClick(ev); });
    return e;
  }

  function showMain() {
    if (!dom || !b) return;
    menuMode = 'main';
    closePop(); clearMenu();
    setPrompt(LL(`${G.monName(b.active())} 要怎么做？`, `What will ${G.monName(b.active())} do?`));
    dom.menu.append(
      btn(LL('技能', 'Moves'), 'primary', () => { sfx('click'); showMoves(); }),
      btn(LL('星灵', 'Lumens'), '', () => { sfx('open'); openSwitch(false); }),
      btn(LL('背包', 'Bag'), '', () => { sfx('open'); openBag(); }),
      btn(LL('逃跑', 'Run'), 'danger', (ev) => { if (tooSoon(ev, 350)) return; sfx('click'); askRun(); }, !b.canRun()),
    );
    dom.menu.classList.remove('bt-arm');
    if (b.canRun()) arm(dom.menu.lastChild, 350);
  }

  // running away takes a second, different spot: where 逃跑 was is now the way back
  function askRun() {
    if (!dom || !b) return;
    menuMode = 'run';
    closePop(); clearMenu();
    setPrompt(LL('确定逃跑？', 'Run from this battle?'));
    dom.menu.append(
      btn(LL('确定逃跑', 'Run'), 'danger', () => act({ t: 'run' })),
      btn(LL('继续战斗', 'Keep Fighting'), '', () => { sfx('close'); showMain(); }),
    );
    arm(dom.menu);
  }

  // what a move does, in the message area
  function showMove(M) {
    if (!dom || menuMode !== 'moves') return;
    msg = null; dom.more.style.display = 'none';
    dom.msgBox.classList.add('info'); dom.msgBox.classList.toggle('long', (M.desc || '').length > LL(44, 95));
    dom.msgText.textContent = '';
    dom.msgText.append(h('span', 'bt-info', LL(`${M.cat === 'phys' ? '物理' : M.cat === 'spec' ? '特殊' : '变化'} · 威力 ${M.pow || '—'} · 命中 ${M.acc || '必中'}`, `${M.cat === 'phys' ? 'Physical' : M.cat === 'spec' ? 'Spirit' : 'Support'} · Power ${M.pow || '—'} · ${M.acc ? 'Accuracy ' + M.acc : 'Never misses'}`)), M.desc || M.name);
  }

  function showMoves() {
    if (!dom || !b) return;
    menuMode = 'moves';
    closePop(); clearMenu();
    dom.bottom.classList.add('wide');
    const mon = b.active();
    if (!b.hasUsableMoves()) {
      setPrompt(LL('所有技能的次数都用完了！', 'No move has any uses left!'));
      const s = btn(LL('拼命挣扎', 'Last Stand'), 'bt-mv', () => act({ t: 'move', i: -1 }));
      s.style.setProperty('--c', '#ffffff');
      s.style.gridColumn = '1 / span 2'; s.style.gridRow = '1 / span 2';
      dom.menu.appendChild(s);
    } else {
      setPrompt(LL('选择要使用的技能（1-4）', 'Choose a move (1-4)'));
      mon.moves.forEach((ref, i) => {
        const M = G.MOVES[ref.id];
        if (!M) return;
        // mouse and keys: hovering / focusing shows the description, a click uses the move. Touch: first tap shows, second tap uses.
        let via = '';
        const e = btn('', 'bt-mv', () => {
          if (via === 'touch' && !e.classList.contains('sel')) {
            dom.menu.querySelectorAll('.bt-mv.sel').forEach((o) => o.classList.remove('sel'));
            e.classList.add('sel'); sfx('click'); showMove(M);
          } else act({ t: 'move', i });
        }, ref.pp <= 0);
        e.addEventListener('pointerdown', (ev) => { via = ev.pointerType; });
        e.addEventListener('pointerenter', (ev) => { if (ev.pointerType !== 'touch') showMove(M); });
        e.addEventListener('focus', () => { if (e.matches(':focus-visible')) showMove(M); });
        e.style.setProperty('--c', elColor(M.el));
        const nmEl = h('div', 'nm', M.name);
        const meta = h('div', 'meta');
        if (M.el && G.ELS[M.el]) meta.appendChild(chip(M.el));
        meta.appendChild(h('span', null, M.cat === 'stat' || !M.pow ? LL('变化', 'Support') : LL(`威力 ${M.pow}`, `Pow ${M.pow}`)));
        meta.appendChild(h('span', 'num', `PP ${ref.pp}/${M.pp}`));
        const mult = b.moveMult(M.id);
        if (mult > 1) meta.appendChild(h('span', 'bt-hint good', LL('克制', 'Strong')));
        else if (mult < 1) meta.appendChild(h('span', 'bt-hint bad', LL('抵抗', 'Resisted')));
        e.append(nmEl, meta);
        dom.menu.appendChild(e);
      });
    }
    const back = btn(LL('返回', 'Back'), 'small bt-back', () => { sfx('close'); showMain(); });
    dom.menu.appendChild(back);
    arm(dom.menu);
  }

  function popOpen(title, sub) {
    dom.pop.innerHTML = '';
    dom.pop.style.display = '';
    const head = h('h3', null, title);
    if (sub) head.appendChild(h('small', null, sub));
    dom.pop.appendChild(head);
    menuAt = performance.now();
    dom.list = h('div', 'bt-list');
    dom.pop.appendChild(dom.list);
    arm(dom.list);
    return dom.pop;
  }
  function popFoot(label, fn) {
    const f = h('div', 'bt-popfoot');
    f.appendChild(btn(label, 'small', fn));
    dom.pop.appendChild(f);
  }
  function monRow(mon, i, enabled, note, onPick) {
    const row = h('div', 'bt-row' + (enabled ? '' : ' dis'));
    row.appendChild(monIcon(mon.sp, 40, mon.lum, markOf(mon)));
    const info = h('div', 'info');
    const t1 = h('div', 't1');
    t1.appendChild(h('span', null, G.monName(mon)));
    t1.appendChild(h('span', 'bt-lv', 'Lv.' + mon.lv));
    const els = G.Battle.elsOf(mon);
    els.forEach((e) => t1.appendChild(chip(e)));
    const S = G.Battle.STATUS[mon.status];
    if (S) { const s = h('span', 'badge bt-st', S.name); s.style.background = S.color; t1.appendChild(s); }
    info.appendChild(t1);
    const mx = G.statsOf(mon).hp;
    const hpr = h('div', 'hpr');
    hpr.append(hpBar(mon.hp, mx), h('div', 't2', `${mon.hp} / ${mx}` + (note ? ' · ' + note : '')));
    info.appendChild(hpr);
    row.appendChild(info);
    if (enabled) row.addEventListener('click', (e) => { e.stopPropagation(); if (!tooSoon(e)) onPick(i); });
    return row;
  }

  function openSwitch(forced) {
    if (!dom || !b) return;
    menuMode = forced ? 'forced' : 'switch';
    clearMenu();
    setPrompt(forced ? LL('选择下一只出战的星灵。', 'Choose the next Lumen to step in.') : LL('要换上哪只星灵？（会消耗本回合）', 'Switch to which Lumen? (This uses your turn)'));
    popOpen(forced ? LL('派出下一只星灵', 'Send Out the Next Lumen') : LL('更换星灵', 'Switch Lumens'), forced ? '' : LL('会消耗本回合', 'Uses your turn'));
    // those that can step in come first; within each half the team order stays
    const rows = G.S.team.map((mon, i) => ({ mon, i, ok: b.canSwitchTo(i) }));
    rows.filter((r) => r.ok).concat(rows.filter((r) => !r.ok)).forEach(({ mon, i, ok }) => {
      const isActive = mon === b.active();
      const note = mon.hp <= 0 ? LL('无法战斗', 'Can\'t Fight') : isActive ? LL('战斗中', 'In battle') : '';
      dom.list.appendChild(monRow(mon, i, ok, note, (idx) => {
        if (forced) { sfx('click'); closePop(); play(b.chooseSwitch(idx)); } else act({ t: 'switch', i: idx });
      }));
    });
    if (!forced) popFoot(LL('返回', 'Back'), () => { sfx('close'); showMain(); });
  }

  // the engine's own capture formula at this moment, in words
  function odds(item) {
    const p = G.catchChance(b.foe(), item.mult || 1, b.catchFails || 0);
    return p < 0.25 ? [LL('很难', 'Unlikely'), 'low'] : p < 0.65 ? [LL('有机会', 'Fair chance'), 'mid'] : [LL('很有把握', 'Good chance'), ''];
  }
  function openBag() {
    if (!dom || !b) return;
    menuMode = 'bag';
    clearMenu();
    setPrompt(LL('要使用什么道具？', 'Use which item?'));
    popOpen(LL('背包', 'Bag'));
    const list = b.itemList();
    if (!list.length) dom.pop.appendChild(h('div', 'muted', LL('背包里没有能在战斗中使用的道具。', 'No items in your bag can be used in battle.')));
    for (const it of list) {
      const isBall = it.item.kind === 'ball';
      const row = h('div', 'bt-row it' + (it.usable ? '' : ' dis'));
      const icon = h('div');
      icon.style.cssText = `width:20px;height:20px;border-radius:50%;flex:0 0 auto;background:${isBall ? (CAPSULE_COL[it.id] || '#3fe0c5') : it.item.kind === 'revive' ? '#ffd84a' : it.item.kind === 'pp' ? '#7fb8ff' : it.item.kind === 'cure' ? '#c69cff' : '#5fe08a'};box-shadow:0 0 10px rgba(255,255,255,.25)`;
      row.appendChild(icon);
      const info = h('div', 'info');
      info.appendChild(h('div', 't1', it.item.name));
      let desc = it.item.brief || it.item.desc || ''; // the row is narrow, and a touch screen shows no hover text
      if (!it.usable) desc = isBall ? LL('这场不能用胶囊', 'No capsules in this battle') : LL('现在用不上', 'No use right now');
      if (isBall && it.usable) {
        const o = odds(it.item);
        const s = h('span', 'bt-odds ' + o[1], o[0]); s.title = LL('按对手现在的体力和状态估计的收容把握', 'Estimated from the foe\'s current HP and status');
        info.appendChild(s);
      } else info.appendChild(h('div', 't2', desc));
      row.title = it.usable ? it.item.desc || '' : desc;
      row.append(info, h('span', 'cnt', '×' + it.n));
      if (it.usable) {
        row.addEventListener('click', (e) => {
          e.stopPropagation();
          if (tooSoon(e)) return;
          if (isBall) act({ t: 'item', id: it.id });
          else { sfx('click'); openTarget(it.id); }
        });
      }
      dom.list.appendChild(row);
    }
    popFoot(LL('返回', 'Back'), () => { sfx('close'); showMain(); });
  }

  function openTarget(id) {
    menuMode = 'target';
    const item = G.ITEMS[id];
    popOpen(LL(`对谁使用${item.name}？`, `Use ${item.name} on whom?`));
    G.S.team.forEach((mon, i) => {
      const ok = b.canUseItemOn(id, mon);
      dom.list.appendChild(monRow(mon, i, ok, mon === b.active() ? LL('战斗中', 'In battle') : '', (idx) => act({ t: 'item', id, target: idx })));
    });
    popFoot(LL('返回', 'Back'), () => { sfx('close'); openBag(); });
  }

  function back() {
    sfx('close');
    if (menuMode === 'target') openBag(); else showMain();
  }

  function act(action) {
    if (busy || !b || ended) return;
    sfx('click');
    closePop(); clearMenu();
    play(b.turn(action));
  }

  // ---------------- playback ----------------
  async function play(events) {
    busy = true;
    menuMode = 'none';
    closePop(); clearMenu();
    trained = false;
    try {
      for (const e of events) {
        if (!alive) return;
        await handle(e);
      }
    } catch (err) { console.error(err); }
    if (!alive) return;
    if (trained && disp.p.visible && b.active() && b.active().hp > 0) applySnap('p', b.snap('p')); // points earned during the turn
    busy = false;
    if (b.over) finish();
    else if (b.needSwitch) openSwitch(true);
    else showMain();
  }

  async function finish() {
    if (ended) return;
    ended = true; busy = true;
    await wait(0.45);
    if (!alive) return;
    G.endBattle(b.result || { win: false, ran: true, caught: null });
  }

  async function handle(e) {
    switch (e.t) {
      case 'msg': return say(e.text);
      case 'send': return animSend(e);
      case 'recall': return animRecall(e);
      case 'use': return animUse(e);
      case 'miss': return animMiss(e);
      case 'hit': return animHit(e);
      case 'hp': return animHp(e);
      case 'status': return animStatus(e);
      case 'stage': return animStage(e);
      case 'zzz': return animZzz(e);
      case 'faint': return animFaint(e);
      case 'itemfx': return animItem(e);
      case 'throw': return animThrow(e);
      case 'shake': return animShake(e);
      case 'capture': return animCapture(e);
      case 'exp': return animExp(e);
      case 'lv': return animLv(e);
      case 'learn': sfx('buff'); return undefined;
      case 'choose': return choose(e);
      case 'evolve': return animEvolve(e);
      case 'snap': applySnap(e.side, e.side === 'p' ? freshMax(e.snap) : e.snap); return undefined;
      case 'ability': return animAbility(e);
      case 'shield': return animShield(e);
      case 'coins': sfx('coin'); try { G.hud.refresh(); } catch (er) { /* ignore */ } return undefined;
      case 'emit': G.emit(e.name, e.data); if (e.name === 'defeat') trained = true; return undefined;
      case 'flee': sfx('warp'); await tween(disp.p, 'dx', -260, 0.45, easeIn); disp.p.visible = false; return undefined;
      case 'end':
        if (e.result && e.result.win) { sfx('win'); G.fx.burst(POS.f.x, POS.f.y - 80, '#ffe066', 24); }
        else if (e.how === 'lose') sfx('lose');
        return wait(0.25);
      default: return undefined;
    }
  }

  // a beaten foe trains the lead when its defeat is played, after the engine wrote the snapshot: use the max HP of now
  function freshMax(s) {
    const m = b.active();
    if (!trained || !m || m.uid !== s.uid || m.lv !== s.lv) return s;
    const max = b.maxHp(m);
    return Object.assign({}, s, { max, hp: s.hp > 0 ? Math.min(max, s.hp + max - s.max) : s.hp });
  }
  // four moves known: the player picks the one to forget, or keeps all four
  async function choose(e) {
    const m = G.S.team.find((v) => v.uid === e.uid);
    if (!m || !G.learn) return;
    const text = await G.learn.ask(m, e.move);
    if (text) { sfx('buff'); await say(text); }
  }

  function applySnap(side, s) {
    const d = disp[side];
    Object.assign(d, s);
    d.hpShown = d.hp;
    if (side === 'p') d.expShown = s.frac || 0;
    renderPlate(side);
  }
  const center = (side) => ({ x: POS[side].x, y: POS[side].y - POS[side].size * 0.55 });

  async function animSend(e) {
    const side = e.side, d = disp[side], pos = POS[side];
    if (side === 'f') capsule = null;
    Object.assign(d, e.snap);
    d.action = d.reaction = d.idleStart = null;
    d.hpShown = d.hp;
    d.expShown = e.snap.frac || 0;
    d.visible = true; d.alpha = 0; d.scale = 0.15; d.dx = 0; d.dy = 0; d.hurt = 1; d.flash = 0; d.shake = 0;
    renderPlate(side); showPlate(side, true);
    sfx(side === 'p' ? 'open' : 'warp');
    const col = elColor(d.els[0]);
    G.fx.burst(pos.x, pos.y - pos.size * 0.4, col, 18);
    G.fx.burst(pos.x, pos.y - pos.size * 0.4, '#fff6b0', 8);
    await Promise.all([tween(d, 'alpha', 1, 0.25), tween(d, 'scale', 1, 0.42, easeBack), tween(d, 'hurt', 0, 0.55)]);
  }

  async function animRecall(e) {
    const d = disp[e.side], pos = POS[e.side];
    d.hurt = 1;
    G.fx.burst(pos.x, pos.y - pos.size * 0.4, '#fff6b0', 10);
    await Promise.all([tween(d, 'scale', 0.1, 0.3, easeIn), tween(d, 'alpha', 0, 0.3)]);
    d.visible = false; d.hurt = 0; d.scale = 1;
    showPlate(e.side, false);
  }

  // Use the sprite's opaque extent. A young creature occupies only a fraction
  // of its evolution line's square, so a fixed muzzle would float above it.
  const P_TALL = 262; // the tallest the player's creature may stand: its head stays under the foe's plate
  function sizeOf(side, sp) {
    const size = POS[side].size, m = G.SPRITE_META?.[sp];
    if (side !== 'p' || !m?.bb) return size;
    const tall = (m.cy * Math.cos(m.pitch) + m.span - 2 * m.span * m.bb[1]) * size * (G.SPECIES[sp]?.look?.scale || 1) / 100;
    return tall > P_TALL ? size * P_TALL / tall : size;
  }
  function spot(side) {
    const sp = disp[side].sp, m = G.SPRITE_META?.[sp], pos = { ...POS[side], size: sizeOf(side, sp) };
    if (!m?.bb) return { ...pos, reach: pos.size * 0.38, height: pos.size * 0.55, tall: pos.size };
    const scale = pos.size * (G.SPECIES[sp]?.look?.scale || 1) / 100;
    const top = m.cy * Math.cos(m.pitch) + m.span;
    const high = (top - 2 * m.span * m.bb[1]) * scale, low = (top - 2 * m.span * m.bb[3]) * scale;
    return { ...pos, reach: (0.5 - m.bb[0]) * 2 * m.span * scale, height: lerp(low, high, 0.52), tall: high, fly: low > scale * 8 };
  }

  const smooth = (v) => { const k = G.clamp(v, 0, 1); return k * k * (3 - 2 * k); };
  const motionPulse = (t, a, peak, b) => t < peak ? smooth((t - a) / (peak - a)) : 1 - smooth((t - peak) / (b - peak));

  async function animUse(e) {
    const side = e.side, from = spot(side), to = spot(side === 'p' ? 'f' : 'p');
    const fx = G.MoveFx.make(e.move, e.el, e.cat, from, to);
    const melee = e.cat === 'phys' && !fx.ranged;
    const gap = Math.abs(to.x - from.x);
    const reach = G.clamp(gap - from.reach - to.reach + 14, gap * 0.52, gap * 0.83);
    // Contact attacks meet their mark at impact. Throws and spells peak at launch.
    const peak = melee ? fx.hit : fx.lead, recovery = melee ? 0.38 : 0.45;
    disp[side].action = {
      t: 0, peak, recovery, melee, from, to, reach,
      clip: e.cat === 'phys' ? 'atk' : 'cast', support: e.cat === 'stat',
    };
    moveFx.push({ fx, side, t: 0 });
    await wait(fx.hit);
  }

  function motion(side) {
    const d = disp[side], dir = side === 'p' ? 1 : -1;
    let dx = d.dx, dy = d.dy, lift = 0, squash = 0, lean = 0, dust = 0, clip = '', clipP = 0;
    if (d.action) {
      const { t, peak, recovery, melee, support, from, to, reach } = d.action;
      const u = t / peak, v = (t - peak) / recovery;
      clip = d.action.clip;
      clipP = u < 1 ? 0.46 * u : 0.46 + 0.54 * v;
      const load = motionPulse(u, 0, 0.46, 0.81);
      const drive = smooth((u - 0.42) / 0.58) * (1 - smooth((v - 0.1) / 0.67));
      const land = motionPulse(v, 0.57, 0.78, 1);
      const distance = melee ? reach : support ? 0 : clip === 'atk' ? 35 : 15;
      dx += dir * (distance * drive - (melee ? 19 : 9) * load - 8 * land);
      if (melee) {
        // Finish on the target's plane. A small attacker springs higher to hit a tall foe.
        dy += (to.y - from.y) * drive;
        lift += Math.max(0, to.height - from.height) * drive;
      }
      lift += melee ? 33 * motionPulse(u, 0.43, 0.77, 1.05) + 24 * motionPulse(v, 0.03, 0.39, 0.76)
        : (support ? 16 : 9) * drive;
      squash = 0.105 * load - 0.06 * motionPulse(u, 0.55, 0.83, 1.05) + 0.075 * land;
      lean = (melee ? 0.115 : 0.065) * drive - 0.075 * load - 0.035 * land;
      if (!from.fly && melee) dust = G.clamp((v - 0.7) / 0.3, 0, 1);
    }
    if (d.reaction) {
      const { t, force } = d.reaction;
      const kick = motionPulse(t, 0, 0.095, 0.32), plant = motionPulse(t, 0.19, 0.29, 0.4);
      dx -= dir * force * (31 * kick - 4 * plant);
      lift += force * 13 * motionPulse(t, 0.02, 0.13, 0.28);
      lean -= force * 0.14 * kick;
      squash += force * (0.115 * motionPulse(t, -0.04, 0.02, 0.1) - 0.045 * kick + 0.07 * plant);
    }
    return { dx, dy: dy - lift, lift, squash, lean, dust, clip, clipP };
  }

  function landing(ctx, x, y, k) {
    ctx.save(); ctx.globalAlpha *= 0.65 * (1 - k);
    for (const dir of [-1, 1]) for (let i = 0; i < 3; i++) {
      const r = (12 - i * 2) * Math.sin(Math.PI * k);
      ctx.fillStyle = i % 2 ? '#d4b995' : '#ffe7bf';
      ctx.beginPath(); ctx.ellipse(x + dir * (26 + (34 + i * 14) * k), y - 3 - i * 6 * k, r * 1.7, r * 0.62, -dir * 0.25, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  async function animMiss(e) {
    sfx('miss');
    const c = center(e.side);
    G.fx.text(c.x + 30, c.y - 40, LL('未命中', 'Miss'), '#cfd8ff');
    const d = disp[e.side], dir = e.side === 'p' ? -1 : 1;
    await tween(d, 'dx', 28 * dir, 0.12);
    await tween(d, 'dx', 0, 0.18);
  }

  // a number colour that reads on any backdrop: the element's hue, lifted until it is bright (fx.text adds a dark outline)
  function readable(col) {
    const c = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16));
    if (c.some(Number.isNaN)) return col;
    const lum = (v) => v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11;
    let k = 0; const at = () => c.map((v) => Math.round(v + (255 - v) * k));
    while (k < 1 && lum(at()) < 185) k += 0.05;
    return `rgb(${at().join(',')})`;
  }
  async function animHit(e) {
    const d = disp[e.side], target = spot(e.side);
    const c = { x: target.x, y: target.y - target.height };
    d.hp = e.hp; d.max = e.max;
    const force = e.crit ? 1.45 : e.mult > 1 ? 1.2 : e.mult < 1 ? 0.72 : 1;
    hitStop = 0.046 * force;
    d.reaction = { t: 0, force };
    sfx(e.crit ? 'crit' : e.mult > 1 ? 'weak' : 'hit');
    const col = elColor(e.el);
    G.fx.burst(c.x, c.y, col, e.crit ? 24 : 14);
    if (e.mult > 1) G.fx.burst(c.x, c.y, '#ffffff', 8);
    G.fx.text(c.x + G.rand(-18, 18), c.y - POS[e.side].size * 0.35, (e.crit ? LL('会心一击 ', 'Critical! ') : '') + '-' + e.amt, readable(col));
    await wait(0.5);
  }

  async function animHp(e) {
    const d = disp[e.side], c = center(e.side);
    d.hp = e.hp; d.max = e.max;
    if (e.amt > 0) {
      sfx('heal');
      G.fx.burst(c.x, c.y, '#7dffb0', 14);
      G.fx.text(c.x, c.y - POS[e.side].size * 0.35, '+' + e.amt, '#7dffb0');
    } else {
      const S = G.Battle.STATUS[e.kind];
      const col = S ? S.color : '#ffb0a0';
      sfx('hit');
      d.flash = 0.35; d.shake = 0.5;
      G.fx.burst(c.x, c.y, col, 10);
      G.fx.text(c.x, c.y - POS[e.side].size * 0.35, String(e.amt), readable(col));
    }
    await wait(0.45);
  }

  async function animStatus(e) {
    const d = disp[e.side], c = center(e.side);
    d.status = e.s;
    renderPlate(e.side);
    if (e.s) {
      const S = G.Battle.STATUS[e.s];
      sfx('status');
      G.fx.burst(c.x, c.y, S.color, 16);
      G.fx.text(c.x, c.y - 50, S.name, S.color);
      d.flash = 0.3;
      await wait(0.35);
    }
  }

  async function animStage(e) {
    const c = center(e.side);
    const up = e.n > 0;
    sfx(up ? 'buff' : 'debuff');
    const d = disp[e.side];
    d.st = Object.assign({}, d.st); d.st[e.stat] = G.clamp((d.st[e.stat] || 0) + e.n, -6, 6);
    renderTags(e.side);
    const col = up ? '#7fffd4' : '#7f9cff';
    G.fx.burst(c.x, c.y + (up ? 20 : -20), col, 12);
    G.fx.text(c.x, c.y - 46, (up ? '▲ ' : '▼ ') + G.Battle.STAT_NAMES[e.stat], col);
    await tween(d, 'dy', up ? -10 : 6, 0.12);
    await tween(d, 'dy', 0, 0.16);
  }

  // a 特性 / 首领机制 triggered: pulse its tag, float its name; the engine's next msg explains it
  async function animAbility(e) {
    const d = disp[e.side], at = spot(e.side), go = motion(e.side);
    const c = { x: at.x + go.dx, y: at.y + go.dy - at.height }, top = at.y + go.dy - at.tall; // where it is now, not its platform
    if (e.rule && e.state != null) d.ruleState = e.state;
    renderTags(e.side);
    if (dom) pulse(e.rule ? dom.plate[e.side].rule : dom.plate[e.side].ab);
    sfx('buff');
    const col = e.rule ? '#ffb347' : '#9ff7e4';
    G.fx.burst(c.x, c.y - 10, col, 10);
    G.fx.text(G.clamp(c.x, 90, G.W - 90), Math.max(e.side === 'p' ? 175 : 75, top - 4), LL(`【${e.name}】`, `${e.name}`), col);
    await wait(0.12);
  }

  async function animShield(e) {
    const d = disp[e.side], c = center(e.side);
    d.shield = e.left;
    renderTags(e.side);
    if (e.gain > 0) {
      sfx('buff');
      G.fx.burst(c.x, c.y, '#a8dcff', 18);
      G.fx.text(c.x, c.y - POS[e.side].size * 0.4, LL('护盾 +', 'Shield +') + e.gain, '#a8dcff');
      await wait(0.3);
    } else if (e.absorbed > 0) {
      sfx(e.left > 0 ? 'miss' : 'crit');
      G.fx.burst(c.x, c.y, '#a8dcff', e.left > 0 ? 10 : 22);
      G.fx.text(c.x + G.rand(-14, 14), c.y - POS[e.side].size * 0.3, LL('护盾 -', 'Shield -') + e.absorbed, '#a8dcff');
      if (dom) pulse(dom.plate[e.side].shield);
      await wait(0.35);
    }
  }

  async function animZzz(e) {
    const c = center(e.side), d = disp[e.side];
    if (d.status === 'sleep') G.fx.text(c.x + 30, c.y - 40, 'Z z z', '#cfd8ff');
    else { G.fx.burst(c.x, c.y, '#f2c832', 10); d.shake = 0.6; }
    await wait(0.25);
  }

  async function animFaint(e) {
    const d = disp[e.side];
    sfx('faint');
    d.hp = 0; d.status = null;
    renderPlate(e.side);
    d.hurt = 0.6;
    await Promise.all([tween(d, 'dy', 80, 0.55, easeIn), tween(d, 'alpha', 0, 0.55, easeIn)]);
    d.visible = false; d.dy = 0; d.hurt = 0;
    showPlate(e.side, false);
  }

  async function animItem(e) {
    sfx('heal');
    if (e.active) {
      const c = center('p');
      G.fx.burst(c.x, c.y, '#7fffd4', 16);
      G.fx.burst(c.x, c.y, '#fff6b0', 8);
    }
    await wait(0.2);
  }

  async function animThrow(e) {
    sfx('throw');
    capsule = { item: e.item, k: 0, state: 'fly', drop: 0, wob: 0, open: 0, caught: false };
    await tween(capsule, 'k', 1, 0.62, linear);
    const d = disp.f, c = center('f');
    capsule.open = 1;
    d.hurt = 1;
    G.fx.burst(c.x, c.y, '#fff6b0', 20);
    await Promise.all([tween(d, 'scale', 0.05, 0.35, easeIn), tween(d, 'alpha', 0, 0.35)]);
    d.visible = false;
    capsule.open = 0;
    capsule.state = 'ground';
    await tween(capsule, 'drop', 1, 0.45, bounce);
    await wait(0.25);
  }

  async function animShake() {
    if (!capsule) return;
    sfx('shake');
    await tween(capsule, 'wob', 0.42, 0.11);
    await tween(capsule, 'wob', -0.42, 0.18);
    await tween(capsule, 'wob', 0, 0.12);
    await wait(0.38);
  }

  async function animCapture(e) {
    const c = { x: POS.f.x, y: POS.f.y - 14 };
    if (e.ok) {
      sfx('catch');
      if (capsule) capsule.caught = true;
      G.fx.burst(c.x, c.y, '#ffe066', 26);
      G.fx.burst(c.x, c.y, '#7fffd4', 14);
      G.fx.text(c.x, c.y - 40, LL('★ 收容成功 ★', '★ Befriended! ★'), '#ffe066');
      showPlate('f', false);
      await wait(0.55);
    } else {
      sfx('fail');
      const col = capsule ? CAPSULE_COL[capsule.item] || '#3fe0c5' : '#3fe0c5';
      G.fx.burst(c.x, c.y, col, 18);
      capsule = null;
      const d = disp.f;
      d.visible = true; d.hurt = 1;
      await Promise.all([tween(d, 'scale', 1, 0.32, easeBack), tween(d, 'alpha', 1, 0.2), tween(d, 'hurt', 0, 0.45)]);
    }
  }

  async function animExp(e) {
    if (e.active) tween(disp.p, 'expShown', e.frac, 0.6);
  }

  async function animLv(e) {
    sfx('levelup');
    if (e.active) {
      const d = disp.p, c = center('p');
      d.lv = e.lv;
      renderPlate('p');
      d.expShown = 0;
      tween(d, 'expShown', 0, 0.01);
      if (e.more) tween(d, 'expShown', 1, 0.35);
      G.fx.burst(c.x, c.y, '#ffe066', 18);
      G.fx.text(c.x, c.y - 60, 'Lv.' + e.lv, '#ffe066');
    }
  }

  async function animEvolve(e) {
    const d = disp.p, mon = G.S.team.find((m) => m.uid === e.uid), lum = !!(mon && mon.lum);
    if (!e.active || !d.visible) { // a creature that is not on the field: its own picture over the dimmed scene, then its new form
      evo = { uid: e.uid, from: e.from, to: e.to, t: 0, dur: 2.6, off: true, lum };
      sfx('evolve');
      await wait(2.6);
      flash = 0.6;
      G.fx.burst(OFF.x, OFF.y - 90, '#fff6b0', 30); G.fx.burst(OFF.x, OFF.y - 90, '#7fffd4', 20);
      evo.done = true;
      await wait(1.5);
      evo = null;
      return;
    }
    evo = { uid: e.uid, from: e.from, to: e.to, t: 0, dur: 2.6, lum };
    d.evoHide = true;
    sfx('evolve');
    await wait(2.6);
    flash = 0.9;
    const c = center('p');
    G.fx.burst(c.x, c.y, '#fff6b0', 30);
    G.fx.burst(c.x, c.y, '#7fffd4', 20);
    evo = null;
    d.evoHide = false;
    if (e.active) {
      d.sp = e.to;
      d.els = G.Battle.elsOf({ sp: e.to });
      if (mon) d.name = G.monName(mon);
      renderPlate('p');
    }
    await wait(0.35);
  }

  // ---------------- drawing ----------------
  function drawArena(ctx, t) {
    const W = G.W, H = G.H;
    const sky = ctx.createLinearGradient(0, 0, 0, 330);
    sky.addColorStop(0, '#070d26'); sky.addColorStop(1, '#1b2b5c');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 330);
    if (!stars) {
      stars = [];
      let s = 1234567;
      const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < 90; i++) stars.push({ x: rnd() * W, y: rnd() * 300, r: rnd() * 1.6 + 0.3, p: rnd() * 6 });
    }
    for (const st of stars) {
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.6 + st.p);
      ctx.fillStyle = '#dfe9ff';
      ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // distant ridges
    ctx.fillStyle = '#16244d';
    ctx.beginPath(); ctx.moveTo(0, 330);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 300 - Math.sin(x * 0.011) * 26 - Math.sin(x * 0.027 + 1) * 12);
    ctx.lineTo(W, 330); ctx.closePath(); ctx.fill();
    // ground
    const gr = ctx.createLinearGradient(0, 320, 0, H);
    gr.addColorStop(0, '#1a3354'); gr.addColorStop(1, '#0c1a30');
    ctx.fillStyle = gr; ctx.fillRect(0, 322, W, H - 322);
    ctx.strokeStyle = 'rgba(127,255,212,0.09)'; ctx.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const y = 330 + Math.pow(i / 8, 1.7) * 270;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    for (let i = -10; i <= 10; i++) {
      ctx.beginPath(); ctx.moveTo(W / 2 + i * 40, 322); ctx.lineTo(W / 2 + i * 190, H); ctx.stroke();
    }
    // drifting fireflies
    for (let i = 0; i < 14; i++) {
      const x = (i * 97 + t * (8 + (i % 5) * 3)) % W;
      const y = 120 + ((i * 53) % 300) + Math.sin(t * 1.3 + i) * 14;
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + i * 1.7);
      ctx.fillStyle = i % 3 ? '#fff3a0' : '#9ff7e4';
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPlatform(ctx, pos, t) {
    ctx.save();
    const g = ctx.createRadialGradient(pos.x, pos.y, 4, pos.x, pos.y, pos.rx);
    g.addColorStop(0, 'rgba(127,255,212,0.30)');
    g.addColorStop(0.7, 'rgba(60,120,140,0.22)');
    g.addColorStop(1, 'rgba(20,40,70,0.0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(pos.x, pos.y, pos.rx, pos.ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255,236,150,${0.35 + 0.12 * Math.sin(t * 2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(pos.x, pos.y, pos.rx * 0.92, pos.ry * 0.92, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(pos.x, pos.y + 2, pos.rx * 0.45, pos.ry * 0.38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawCreatureSafe(ctx, sp, x, y, size, o) {
    if (G.drawCreature) {
      try { G.drawCreature(ctx, sp, x, y, size, o); return; } catch (e) { /* fall back below */ }
    }
    const s = G.SPECIES[sp];
    ctx.save();
    ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    ctx.fillStyle = o.hurt > 0.5 ? '#ffffff' : elColor(s && s.el ? s.el[0] : null);
    ctx.beginPath(); ctx.ellipse(x, y - size * 0.45, size * 0.42, size * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawMon(ctx, side) {
    const d = disp[side], pos = { ...POS[side], size: sizeOf(side, d.sp) };
    if (!d.visible || !d.sp || d.alpha <= 0.01) return;
    if (side === 'p' && d.evoHide) return;
    const sx = Math.sin(G.t * 80) * 7 * d.shake;
    const pose = motion(side);
    const x = pos.x + pose.dx + sx, y = pos.y + pose.dy;
    const blink = d.flash > 0 && Math.sin(d.flash * 50) > -0.2 ? 1 : 0;
    const flashHit = d.reaction ? 0.82 * (1 - smooth(d.reaction.t / 0.115)) : 0;
    const hurt = G.clamp(Math.max(d.hurt, blink, flashHit), 0, 1);
    ctx.save();
    if (d.dy > 0) { ctx.beginPath(); ctx.rect(0, 0, G.W, pos.y + 6); ctx.clip(); }
    drawCreatureSafe(ctx, d.sp, x, y, pos.size * d.scale, {
      flip: pos.flip, t: poseTime, alpha: d.alpha, hurt, lum: !!d.lum, mark: side === 'p' ? markOf(d.uid) : null, groundY: y + pose.lift,
      idleT: d.idleStart == null ? null : poseTime - d.idleStart,
      clip: pose.clip, clipP: pose.clipP, squash: pose.squash, lean: pose.lean,
    });
    if (pose.dust) landing(ctx, x, y, pose.dust);
    if (d.lum && d.visible && d.alpha > 0.6 && Math.random() < 0.12) G.fx.burst(x + (Math.random() - 0.5) * pos.size * 0.8, y - Math.random() * pos.size * 0.9, '#fff3b0', 1);
    ctx.restore();
    if (d.status === 'sleep' && d.alpha > 0.5) {
      const k = (G.t * 0.7) % 1;
      ctx.save();
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = '#dfe6ff';
      ctx.font = `${14 + k * 10}px "ZCOOL KuaiLe", sans-serif`;
      ctx.fillText('z', x + pos.size * 0.3 + k * 14, y - pos.size * 0.9 - k * 26);
      ctx.restore();
    }
  }

  function drawCapsule(ctx) {
    const c = capsule;
    let x, y, rot;
    if (c.state === 'fly') {
      const k = c.k;
      x = lerp(300, POS.f.x, k);
      y = lerp(390, POS.f.y - 64, k) - Math.sin(Math.PI * k) * 170;
      rot = k * Math.PI * 5;
    } else {
      x = POS.f.x;
      y = lerp(POS.f.y - 64, POS.f.y - 12, c.drop);
      rot = c.wob;
    }
    const r = 13, top = CAPSULE_COL[c.item] || '#3fe0c5';
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot);
    if (c.open) {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
      g.addColorStop(0, 'rgba(255,250,200,0.9)'); g.addColorStop(1, 'rgba(255,250,200,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.fill();
    }
    // 萤光胶囊: a small firefly lantern — an upright glass pill with a glowing core, dark metal end caps and a carry ring
    const w = r * 0.78, hh = r * 1.25, pill = (pw, ph) => { ctx.beginPath(); ctx.moveTo(-pw, -ph + pw); ctx.arc(0, -ph + pw, pw, Math.PI, 0); ctx.lineTo(pw, ph - pw); ctx.arc(0, ph - pw, pw, 0, Math.PI); ctx.closePath(); };
    ctx.strokeStyle = '#1b2747'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -hh - 3, 3.2, 0, Math.PI * 2); ctx.stroke();
    pill(w, hh); ctx.fillStyle = 'rgba(20,34,70,0.92)'; ctx.fill();
    const gl = ctx.createRadialGradient(0, 0, 1, 0, 0, hh); gl.addColorStop(0, c.caught ? '#fff3a8' : '#f6fff0'); gl.addColorStop(0.45, top); gl.addColorStop(1, 'rgba(20,34,70,0)');
    pill(w - 1.5, hh - 1.5); ctx.fillStyle = gl; ctx.fill();
    ctx.fillStyle = '#1b2747'; ctx.fillRect(-w - 0.5, -hh + 1, w * 2 + 1, 4.2); ctx.fillRect(-w - 0.5, hh - 5.2, w * 2 + 1, 4.2);
    ctx.fillStyle = top; ctx.fillRect(-w + 2, -hh + 2.2, w * 2 - 4, 1.4); ctx.fillRect(-w + 2, hh - 3.8, w * 2 - 4, 1.4);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-w + 3.2, -hh + 8); ctx.lineTo(-w + 3.2, hh - 9); ctx.stroke();
    pill(w, hh); ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
    if (c.caught) {
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(G.t * 6);
      ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 20 + 3 * Math.sin(G.t * 6), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  const OFF = { x: 480, y: 420, size: 170 }; // where a bench creature is shown
  function drawEvolution(ctx) {
    const pos = evo.off ? OFF : { ...POS.p, size: sizeOf('p', evo.to) }, k = G.clamp(evo.t / evo.dur, 0, 1);
    const cx = pos.x, cy = pos.y - pos.size * 0.5;
    if (evo.off) {
      const names = G.SPECIES[evo.from].name + (evo.done ? ' → ' + G.SPECIES[evo.to].name : '');
      ctx.save(); ctx.globalAlpha = Math.min(1, evo.t * 4);
      ctx.fillStyle = 'rgba(6,10,30,0.72)'; ctx.fillRect(-20, -20, G.W + 40, G.H + 40);
      ctx.font = '26px "ZCOOL KuaiLe","Noto Sans SC",sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
      ctx.lineWidth = 5; ctx.strokeStyle = '#141a33'; ctx.strokeText(names, pos.x, 60); ctx.fillStyle = '#ffe680'; ctx.fillText(names, pos.x, 60);
      ctx.restore();
    }
    ctx.save();
    const glowR = 90 + 40 * k;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, glowR);
    g.addColorStop(0, `rgba(255,250,210,${0.5 + 0.4 * k})`); g.addColorStop(1, 'rgba(127,255,212,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, glowR, 0, Math.PI * 2); ctx.fill();
    // rays
    ctx.strokeStyle = `rgba(255,240,170,${0.25 + 0.35 * k})`; ctx.lineWidth = 3;
    for (let i = 0; i < 10; i++) {
      const a = i * (Math.PI / 5) + G.t * 1.5;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40);
      ctx.lineTo(cx + Math.cos(a) * (80 + 40 * k), cy + Math.sin(a) * (80 + 40 * k)); ctx.stroke();
    }
    ctx.restore();
    // alternate old / new silhouettes, faster and faster
    const phase = k * k * 26;
    const showNew = k > 0.9 || (k > 0.15 && Math.sin(phase * Math.PI) < 0);
    drawCreatureSafe(ctx, showNew ? evo.to : evo.from, pos.x, pos.y, pos.size, { flip: true, t: G.t, alpha: 1, lum: evo.lum, mark: markOf(evo.uid), hurt: evo.done ? 0 : evo.off && k < 0.15 ? k * 6 : k > 0.9 ? 1 - (k - 0.9) * 6 : 1 });
  }

  // ---------------- scene ----------------
  G.scenes.battle = {
    enter(o) {
      opts = o || {};
      hitStop = 0; poseTime = G.t;
      alive = true; ended = false; busy = true; menuMode = 'none';
      timers = []; tweens = []; moveFx = []; capsule = null; evo = null; msg = null; flash = 0;
      try { G.hud.hide(); } catch (e) { /* ignore */ }
      G.audio.music(opts.kind === 'boss' ? 'boss' : opts.kind === 'tower' ? 'tower' : 'battle');
      injectStyle();
      disp = { p: blankDisp(), f: blankDisp() };
      buildDom();
      b = G.Battle.create(opts);
      play(b.start());
    },

    exit() {
      alive = false;
      timers = []; tweens = []; moveFx = [];
      msg = null; capsule = null; evo = null;
      if (G.ui.removeLayer) { try { G.ui.removeLayer('battle'); } catch (e) { /* ignore */ } }
      if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
      layer = null; dom = null; b = null;
    },

    update(dt) {
      if (!alive) return;
      const stopped = Math.min(dt, hitStop);
      hitStop -= stopped; dt -= stopped;
      if (dt <= 0) return;
      poseTime += dt;
      for (let i = timers.length - 1; i >= 0; i--) {
        timers[i].t -= dt;
        if (timers[i].t <= 0) { const r = timers[i].res; timers.splice(i, 1); r(); }
      }
      for (let i = tweens.length - 1; i >= 0; i--) {
        const tw = tweens[i];
        tw.t += dt;
        const k = Math.min(1, tw.t / tw.d);
        tw.obj[tw.key] = tw.a + (tw.b - tw.a) * tw.ease(k);
        if (k >= 1) { tweens.splice(i, 1); tw.res(); }
      }
      for (let i = moveFx.length - 1; i >= 0; i--) if ((moveFx[i].t += dt) >= moveFx[i].fx.end) moveFx.splice(i, 1);
      if (msg) {
        if (!msg.done) {
          msg.n += dt * TYPE_SPEED * (window.SF_LANG === 'en' ? 2 : 1);
          if (msg.n >= msg.full.length) { msg.n = msg.full.length; msg.done = true; msg.hold = 0; }
          renderMsg();
        } else {
          msg.hold += dt;
          if (msg.hold >= MSG_HOLD) { const r = msg.res; msg = null; r(); }
        }
      }
      if (evo) evo.t += dt;
      if (flash > 0) flash = Math.max(0, flash - dt * 1.8);
      for (const s of ['p', 'f']) {
        const d = disp[s];
        if (d.action && (d.action.t += dt) >= d.action.peak + d.action.recovery) { d.action = null; d.idleStart = poseTime; }
        if (d.reaction && (d.reaction.t += dt) >= 0.4) d.reaction = null;
        d.flash = Math.max(0, d.flash - dt);
        d.shake = Math.max(0, d.shake - dt * 2.6);
        if (d.hpShown !== d.hp) {
          const step = Math.max(1, d.max) * 1.3 * dt;
          d.hpShown = d.hpShown < d.hp ? Math.min(d.hp, d.hpShown + step) : Math.max(d.hp, d.hpShown - step);
        }
        renderBars(s);
      }
      tension();
    },

    draw(ctx) {
      if (!disp) return;
      const t = G.t;
      ctx.save();
      for (const m of moveFx) { // camera shake at a strong move's impact, zoomed a little so no edge shows
        const s = m.fx.shake(m.t);
        if (s) { ctx.translate(G.W / 2 + s.x, G.H / 2 + s.y); ctx.scale(s.z, s.z); ctx.translate(-G.W / 2, -G.H / 2); }
      }
      // the set: painting of the place, platforms, ambient motion (js/battle_stage.js)
      let staged = false;
      if (G.BattleStage) { try { G.BattleStage.draw(ctx, opts, POS, t); staged = true; } catch (e) { console.error('battle stage', e); } }
      if (!staged) { drawArena(ctx, t); drawPlatform(ctx, POS.f, t); drawPlatform(ctx, POS.p, t); }
      for (const m of moveFx) m.fx.back(ctx, m.t);
      drawMon(ctx, 'f');
      if (capsule) drawCapsule(ctx);
      drawMon(ctx, 'p');
      if (staged) G.BattleStage.front(ctx, t);
      if (evo) drawEvolution(ctx);
      for (const m of moveFx) m.fx.draw(ctx, m.t, motion(m.side));
      ctx.restore();
      if (flash > 0) {
        ctx.save(); ctx.globalAlpha = flash * 0.8; ctx.fillStyle = '#fffbe6';
        ctx.fillRect(0, 0, G.W, G.H); ctx.restore();
      }
    },

    pointer(type) {
      if (type === 'down' && busy) advance();
    },

    key(e) {
      const k = e.key;
      if (k === ' ' || k === 'Enter') {
        if (busy) { advance(); e.preventDefault(); }
      } else if (k === 'Escape') {
        if (!busy && (menuMode === 'moves' || menuMode === 'run' || menuMode === 'switch' || menuMode === 'bag' || menuMode === 'target')) back();
      } else if (/^[1-4]$/.test(k) && !busy && menuMode === 'moves' && b) {
        const i = Number(k) - 1, ref = b.active().moves[i];
        if (b.hasUsableMoves() && ref && ref.pp > 0 && G.MOVES[ref.id]) act({ t: 'move', i });
      }
    },
  };
})();
