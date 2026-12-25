// 星萤远征 panels: HUD top bar + menu panels (team, detail, bag, codex, box, shop, pickers).
(function () {
  const G = window.G;

  // ---------- constants ----------
  const STATUS = {
    burn: ['灼伤', '#f0703c'], poison: ['中毒', '#b77ae6'], para: ['麻痹', '#f2c832'], sleep: ['睡眠', '#9db0c8'],
  };
  const CAT = { phys: '物理', spec: '特殊', stat: '变化' };
  const STATS = [
    ['hp', '体力', '#5fd38a'], ['atk', '攻击', '#f0703c'], ['def', '防御', '#e0b450'],
    ['spa', '特攻', '#6fb6ff'], ['spd', '特防', '#8fd6c8'], ['spe', '速度', '#f27fb4'],
  ];
  const KIND_ORDER = ['heal', 'cure', 'revive', 'pp', 'grow', 'ball', 'ore'];
  const GROW = { nature: 1, ev: 1, evreset: 1 }; // 培养 items: bag group 'grow'
  const KIND_NAME = { heal: '回复道具', cure: '状态道具', revive: '唤醒道具', pp: '能量道具', grow: '培养', ball: '收容胶囊', ore: '矿物', other: '其他' };
  const USABLE = { heal: 1, cure: 1, revive: 1, pp: 1, nature: 1, ev: 1, evreset: 1 };
  const DEFAULT_EL_ORDER = ['moss', 'tide', 'flame', 'bolt', 'rock', 'gale', 'star', 'frost', 'brawl', 'shade', 'gear', 'venom', 'chime', 'plain'];

  // ---------- small DOM helpers ----------
  // wrapper over G.ui.el that drops empty attrs/children and flattens child arrays
  function h(tag, attrs, kids) {
    const a = {};
    if (attrs) for (const k in attrs) { const v = attrs[k]; if (v === undefined || v === null || v === false) continue; a[k] = v; }
    const list = [];
    const add = (x) => {
      if (x === null || x === undefined || x === false || x === '') return;
      if (Array.isArray(x)) x.forEach(add); else list.push(typeof x === 'number' ? String(x) : x);
    };
    add(kids);
    return G.ui.el(tag, a, list);
  }
  function btn(label, fn, opt) {
    opt = opt || {};
    const cls = 'btn' + (opt.big ? '' : ' small') + (opt.primary ? ' primary' : '') + (opt.danger ? ' danger' : '') + (opt.cls ? ' ' + opt.cls : '');
    const b = h('button', {
      class: cls, title: opt.title, disabled: !!opt.disabled,
      onclick: (e) => { if (b.disabled) return; if (e && e.stopPropagation) e.stopPropagation(); fn(e); },
    }, [label]);
    b.disabled = !!opt.disabled;
    return b;
  }
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) {} };
  const toast = (t) => G.ui.toast(t);
  const pad3 = (n) => String(n).padStart(3, '0');
  const maxHp = (mon) => G.statsOf(mon).hp;
  const isSeen = (id) => !!(G.S.seen[id] || G.S.caught[id]);
  // Codex preview: species of every opened planet are shown in full (final forms included);
  // the next planet shows its final forms and guardian as a teaser. Never counts as "seen".
  function isPreview(id) {
    const sp = G.SPECIES[id]; if (!sp) return false;
    const el = sp.el && sp.el[0];
    if (el === 'plain') return true;
    const ps = Object.keys(G.PLANETS || {}).map((k) => G.PLANETS[k]);
    let next = true;
    for (const pl of ps) {
      const open = !pl.unlock || !!(G.S.flags && G.S.flags[pl.unlock]);
      if (pl.el !== el) { if (!open) next = false; continue; }
      if (open) return true;
      return next && (/_4x$/.test(id) || !sp.evo);
    }
    return false;
  }
  const canShow = (id) => isSeen(id) || isPreview(id);
  const itemName = (id) => (G.ITEMS[id] ? G.ITEMS[id].name : id);

  function rr(ctx, x, y, w, hh, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + hh - r); ctx.quadraticCurveTo(x + w, y + hh, x + w - r, y + hh);
    ctx.lineTo(x + r, y + hh); ctx.quadraticCurveTo(x, y + hh, x, y + hh - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  // hi-dpi canvas of `size` logical px
  function hiCanvas(size, cls) {
    const k = 2;
    const c = h('canvas', { class: cls || 'sf-cv' });
    c.width = size * k; c.height = size * k;
    c.style.width = size + 'px'; c.style.height = size + 'px';
    const ctx = c.getContext('2d');
    ctx.scale(k, k);
    return { c, ctx };
  }
  // creature canvas drawn by G.drawCreature (supports silhouette, which G.ui.monIcon does not)
  function creatureCanvas(spId, size, opts) {
    const { c, ctx } = hiCanvas(size, 'sf-cv');
    const sp = G.SPECIES[spId];
    const scale = G.clamp((sp && sp.look && sp.look.scale) || 1, 0.6, 1.6);
    ctx.save();
    try {
      if (G.ui.drawMonFit && G.ui.drawMonFit(ctx, spId, size, opts)) { if (G.ui.monIconRedraw) G.ui.monIconRedraw(c, ctx, spId, size, opts); }
      else if (typeof G.drawCreature === 'function') G.drawCreature(ctx, spId, size / 2, size * 0.9, (size * 0.55) / scale, Object.assign({ t: 0 }, opts || {}));
    } catch (e) { console.error(e); }
    ctx.restore();
    return c;
  }
  // Portraits for the codex grid: a card gets its picture when it comes near the visible part of the list, two at a time,
  // from the first frame only. Finished pictures are kept, so another tab or a second visit shows them at once.
  const thumbs = new Map();
  function lazyPortraits(size, list) {
    const jobs = new Map(), queue = new Set();
    let busy = 0;
    const put = (j, pic) => { j.ctx.save(); j.ctx.setTransform(1, 0, 0, 1, 0, 0); j.ctx.drawImage(pic, 0, 0); j.ctx.restore(); };
    const next = () => {
      while (busy < 2 && queue.size) {
        const j = queue.values().next().value; queue.delete(j);
        busy++;
        G.spriteStill(j.id).then((run) => new Promise((done) => requestAnimationFrame(() => {
          let pic = null;
          const draw = () => { pic = creatureCanvas(j.id, size, { silhouette: j.sil }); };
          if (run) { run(draw); thumbs.set(j.key, pic); } else draw(); // without the single frame: the usual way, drawn again when loaded
          if (run) put(j, pic); else j.c.replaceWith(pic);
          io.unobserve(j.c); jobs.delete(j.c); done();
        }))).catch((e) => console.error(e)).then(() => { busy--; next(); });
      }
    };
    const io = new IntersectionObserver((L) => {
      L.forEach((e) => { const j = jobs.get(e.target); if (!j) return; if (e.isIntersecting) queue.add(j); else queue.delete(j); });
      next();
    }, { root: list, rootMargin: '140px 0px' });
    return (id, sil) => {
      if (!(G.SPRITE_META && G.SPRITE_META[id]) || !G.spriteStill) return creatureCanvas(id, size, { silhouette: sil });
      const { c, ctx } = hiCanvas(size, 'sf-cv'), j = { id, sil, c, ctx, key: id + (sil ? '|s' : '') };
      if (thumbs.has(j.key)) put(j, thumbs.get(j.key)); else { jobs.set(c, j); io.observe(c); }
      return c;
    };
  }
  function icon(spId, size, lum, mon) {
    const mark = mon && G.markOf ? G.markOf(mon) : null; // trace of a second parent (js/x_hatch.js)
    const o = lum || mark ? { lum: !!lum, mark } : undefined; // luminous individuals show their own colours
    if (G.ui.monIcon) { try { return G.ui.monIcon(spId, size, o); } catch (e) { console.error(e); } }
    return creatureCanvas(spId, size, o);
  }

  // item pictogram, drawn in a 32x32 design space
  function itemIcon(id, size) {
    size = size || 34;
    const { c, ctx: x } = hiCanvas(size, 'sf-item-ic');
    x.scale(size / 32, size / 32);
    const it = G.ITEMS[id] || { kind: '?' };
    x.lineJoin = 'round';
    if (it.kind === 'ball') {
      const col = id === 'capsule3' ? '#b48cf0' : id === 'capsule2' ? '#4aa8e8' : '#3fe0c5';
      x.save(); x.translate(16, 16); x.rotate(-0.6);
      x.shadowColor = col; x.shadowBlur = 6;
      rr(x, -7, -12, 14, 24, 7); x.fillStyle = '#f4fbff'; x.fill();
      x.shadowBlur = 0;
      x.save(); rr(x, -7, -12, 14, 24, 7); x.clip(); x.fillStyle = col; x.fillRect(-8, -13, 16, 12); x.restore();
      x.fillStyle = '#0b1630'; x.fillRect(-7, -1.5, 14, 3);
      x.beginPath(); x.arc(0, 0, 3.2, 0, Math.PI * 2); x.fillStyle = '#ffe36e'; x.fill();
      x.strokeStyle = '#0b1630'; x.lineWidth = 1.2; x.stroke();
      x.restore();
    } else if (it.kind === 'heal') {
      const col = id === 'potion3' ? '#ffd45a' : id === 'potion2' ? '#4aa8e8' : '#5fd38a';
      rr(x, 9, 11, 14, 18, 4); x.fillStyle = col; x.fill();
      x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1; x.stroke();
      x.fillStyle = '#e8f4ff'; x.fillRect(12, 5, 8, 6); x.fillRect(20, 6, 5, 3);
      x.fillStyle = '#fff'; x.fillRect(14, 16, 4, 9); x.fillRect(11.5, 18.5, 9, 4);
    } else if (it.kind === 'cure') {
      x.beginPath(); x.moveTo(12, 5); x.lineTo(20, 5); x.lineTo(20, 13); x.lineTo(26, 26); x.quadraticCurveTo(27, 29, 23, 29);
      x.lineTo(9, 29); x.quadraticCurveTo(5, 29, 6, 26); x.lineTo(12, 13); x.closePath();
      x.fillStyle = 'rgba(232,244,255,.25)'; x.fill(); x.strokeStyle = '#e8f4ff'; x.lineWidth = 1.4; x.stroke();
      x.beginPath(); x.moveTo(9.3, 20); x.lineTo(22.7, 20); x.lineTo(26, 26); x.quadraticCurveTo(27, 29, 23, 29);
      x.lineTo(9, 29); x.quadraticCurveTo(5, 29, 6, 26); x.closePath(); x.fillStyle = '#b77ae6'; x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(14, 24, 1.5, 0, 7); x.fill();
    } else if (it.kind === 'revive') {
      x.fillStyle = '#9db0c8';
      for (let i = 0; i < 3; i++) { x.fillRect(4, 10 + i * 5, 4, 2); x.fillRect(24, 10 + i * 5, 4, 2); x.fillRect(10 + i * 5, 4, 2, 4); x.fillRect(10 + i * 5, 24, 2, 4); }
      rr(x, 8, 8, 16, 16, 3); x.fillStyle = '#26365e'; x.fill(); x.strokeStyle = '#3fe0c5'; x.lineWidth = 1.2; x.stroke();
      x.shadowColor = '#ffe36e'; x.shadowBlur = 6;
      x.beginPath(); x.arc(16, 16, 4, 0, 7); x.fillStyle = '#ffe36e'; x.fill(); x.shadowBlur = 0;
    } else if (it.kind === 'pp') {
      rr(x, 6, 9, 20, 15, 3); x.fillStyle = '#26365e'; x.fill(); x.strokeStyle = '#3fe0c5'; x.lineWidth = 1.4; x.stroke();
      x.fillStyle = '#3fe0c5'; x.fillRect(26, 13, 3, 7);
      x.beginPath(); x.moveTo(17, 11); x.lineTo(11, 17.5); x.lineTo(15.5, 17.5); x.lineTo(14, 22); x.lineTo(21, 15); x.lineTo(16.5, 15); x.closePath();
      x.fillStyle = '#ffe36e'; x.fill();
    } else if (it.kind === 'ore') {
      const el = id.replace('ore_', '');
      const col = (G.ELS[el] && G.ELS[el].color) || '#aab';
      x.shadowColor = col; x.shadowBlur = 7;
      x.beginPath(); x.moveTo(16, 3); x.lineTo(25, 12); x.lineTo(22, 28); x.lineTo(10, 28); x.lineTo(7, 12); x.closePath();
      x.fillStyle = col; x.fill(); x.shadowBlur = 0;
      x.beginPath(); x.moveTo(16, 3); x.lineTo(13, 13); x.lineTo(10, 28); x.lineTo(7, 12); x.closePath();
      x.fillStyle = 'rgba(255,255,255,.35)'; x.fill();
      x.beginPath(); x.moveTo(16, 3); x.lineTo(19, 13); x.lineTo(13, 13); x.closePath(); x.fillStyle = 'rgba(255,255,255,.55)'; x.fill();
    } else if (typeof it.icon === 'function') {
      it.icon(x); // story items bring their own painter (32x32 grid)
    } else {
      x.beginPath(); x.arc(16, 16, 11, 0, 7); x.fillStyle = '#556'; x.fill();
      x.fillStyle = '#fff'; x.font = 'bold 14px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 16, 17);
    }
    return c;
  }

  // ---------- injected styles ----------
  const CSS = `
.sf-hud{position:absolute;left:0;top:0;width:960px;height:40px;box-sizing:border-box;display:flex;align-items:center;gap:10px;padding:0 10px;
  background:linear-gradient(180deg,rgba(8,16,40,.94),rgba(10,22,52,.8));border-bottom:1px solid rgba(90,240,210,.35);
  box-shadow:0 2px 14px rgba(0,0,0,.35);pointer-events:auto;font-family:"Noto Sans SC",sans-serif;color:#e8f4ff;font-size:14px;user-select:none}
.sf-hud-id{display:flex;align-items:center;gap:7px;font-weight:700;max-width:150px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sf-hud-lamp{flex:none;width:10px;height:10px;border-radius:50%;background:radial-gradient(circle,#fffbd0,#ffe36e 45%,rgba(255,227,110,0));
  box-shadow:0 0 10px #ffe36e;animation:sfGlow 2.4s ease-in-out infinite}
@keyframes sfGlow{50%{opacity:.5;transform:scale(.75)}}
.sf-hud-coinbox{display:flex;align-items:center;gap:6px;padding:3px 11px;border-radius:12px;background:rgba(255,227,110,.12);
  border:1px solid rgba(255,227,110,.35);color:#ffe36e;font-weight:700;transition:transform .18s;white-space:nowrap}
.sf-hud-coinbox.bump{transform:scale(1.18)}
.sf-coin{flex:none;display:inline-block;width:12px;height:12px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff6b0,#f2c832 55%,#b8901a);
  box-shadow:0 0 6px rgba(242,200,50,.7)}
.sf-hud-hint{flex:1;min-width:0;height:32px;box-sizing:border-box;display:flex;align-items:center;gap:7px;padding:0 9px 0 6px;border-radius:9px;font-size:13px;cursor:pointer;transition:background-color .14s,border-color .14s}
.sf-hud-hint[hidden]{display:none}
.sf-hud-tag{flex:none;padding:0 6px;border-radius:6px;background:#ffd23f;color:#3a2600;font-size:11px;font-weight:700;line-height:18px}
.sf-hud-goal{flex:1;min-width:0;max-height:30px;line-height:15px;overflow:hidden;overflow-wrap:anywhere}
.sf-hud-go{flex:none;font-size:12px;opacity:.85}
.sf-hud-btns{display:flex;gap:4px;flex:none}
.sf-pan{min-width:0}
.sf-head{display:flex;align-items:center;gap:10px;margin-bottom:10px;flex-wrap:wrap}
.sf-sp{flex:1}
.sf-mline{display:flex;gap:10px;align-items:center;min-width:0}
.sf-minfo{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.sf-mname{font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sf-lv{font-size:12px;color:#ffe36e;margin-left:6px;font-weight:700}
.sf-chips{display:flex;gap:4px;align-items:center;flex-wrap:wrap}
.sf-hprow{display:flex;align-items:center;gap:6px}
.sf-hprow>:first-child{flex:1;min-width:40px}
.sf-hpnum{font-size:11px;min-width:56px;text-align:right}
.sf-st{display:inline-block;padding:1px 7px;border-radius:8px;font-size:11px;color:#101828;font-weight:700;line-height:16px}
.sf-acts{display:flex;gap:4px;flex-wrap:wrap;margin-top:8px}
.sf-leadb{margin-left:6px;font-size:11px}
.sf-detail{display:grid;grid-template-columns:230px 1fr;gap:16px;align-items:start}
.sf-dleft{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center}
.sf-dicon{border-radius:50%;background:radial-gradient(circle at 50% 62%,rgba(63,224,197,.22),rgba(63,224,197,0) 68%);padding:4px}
.sf-dname{font-family:"ZCOOL KuaiLe","Noto Sans SC",sans-serif;font-size:24px;line-height:1.1}
.sf-wide{width:100%}
.sf-exptxt{font-size:11px;margin-top:2px}
.sf-rename{display:flex;gap:6px;align-items:center;margin-top:6px}
.sf-input{background:rgba(0,0,0,.35);border:1px solid rgba(90,240,210,.45);border-radius:6px;color:#e8f4ff;padding:4px 8px;font:inherit;font-size:13px;width:110px;outline:none}
#ui .sf-rename .sf-input{flex:1;min-width:0;width:auto;padding:4px 8px;font-size:15px}
.sf-namehint{font-size:12px;margin-top:3px;text-align:left}.sf-namehint.over{color:#ffb08a}
.sf-input:focus{border-color:#ffe36e;box-shadow:0 0 0 2px rgba(255,227,110,.2)}
.sf-stats{display:grid;grid-template-columns:1fr 1fr;gap:5px 16px}
.sf-stat{display:grid;grid-template-columns:44px 34px 1fr 30px;align-items:center;gap:6px;font-size:13px}
.sf-stat.plain{grid-template-columns:34px 34px 1fr}
.sf-sbars{display:flex;flex-direction:column;gap:2px}
.sf-ebar{height:3px;border-radius:2px;background:rgba(255,255,255,.08);overflow:hidden}
.sf-ebar>i{display:block;height:100%;background:#3fe0c5}
.sf-enum{font-size:11px;text-align:right;opacity:.85}
.sf-nup{color:#3fe0c5;font-weight:700}.sf-ndn{color:#7a8aa8}
.sf-stars{display:inline-block;color:#ffd45a;letter-spacing:1px;white-space:nowrap;line-height:1}
.sf-stars.c{font-size:11px;margin-left:2px}.sf-stars .off{color:rgba(255,255,255,.22)}
.sf-prow{display:flex;gap:6px;align-items:center;justify-content:center;font-size:13px;flex-wrap:wrap}
.sf-evpick{display:flex;align-items:center;gap:10px;padding:6px 9px;border-radius:8px;background:rgba(255,255,255,.05);margin-bottom:6px}
.sf-evpick>b{width:40px}.sf-evpick .sf-sp{min-width:0}
.sf-sbar{height:6px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden}
.sf-sbar>i{display:block;height:100%;border-radius:3px}
.sf-sec{font-weight:700;color:#9fe9dc;margin:12px 0 6px;font-size:13px;letter-spacing:1px}
.sf-sec:first-child{margin-top:0}
.sf-move{padding:6px 9px;border-radius:8px;background:rgba(255,255,255,.05);margin-bottom:6px;border-left:3px solid var(--mc,#888)}
.sf-move-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12px}
.sf-move-name{font-weight:700;font-size:14px;margin-right:2px}
.sf-move-desc{font-size:12px;margin-top:3px}
.sf-desc{font-size:13px;line-height:1.6}
.sf-item{display:flex;align-items:center;gap:10px;padding:7px 9px;border-radius:8px;background:rgba(255,255,255,.04);margin-bottom:6px}
.sf-item-ic{flex:none}
.sf-item-main{flex:1;min-width:0}
.sf-item-name{font-weight:700}
.sf-item-desc{font-size:12px;margin-top:1px}
.sf-cnt{color:#ffe36e;font-weight:700;margin-left:6px}
.sf-note{font-size:12px;color:#9fe9dc;white-space:nowrap}
.sf-qty{display:flex;align-items:center;gap:4px;flex:none}
.sf-qty .num{min-width:26px;text-align:center}
.sf-price{color:#ffe36e;font-weight:700;white-space:nowrap;display:flex;align-items:center;gap:4px;flex:none}
.sf-cxgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(82px,1fr));gap:8px}
.sf-cx{position:relative;display:flex;flex-direction:column;align-items:center;padding:6px 2px 6px;border-radius:10px;background:rgba(255,255,255,.05);
  border:1px solid rgba(255,255,255,.08);cursor:pointer;transition:transform .12s,border-color .12s}
.sf-cx:hover{transform:translateY(-2px);border-color:rgba(90,240,210,.65)}
.sf-cx.unseen{cursor:default;opacity:.7}
.sf-cx.unseen:hover{transform:none;border-color:rgba(255,255,255,.08)}
.sf-cx-no{font-size:10px;opacity:.6;position:absolute;left:6px;top:3px}
.sf-cx-pre{position:absolute;right:4px;top:4px;padding:0 5px;border-radius:5px;font-size:11px;line-height:16px;background:#33457a;color:#cfe0ff}
.sf-cxnote{font-size:12px;margin:-4px 0 8px}
.sf-cx-name{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.sf-ball{position:absolute;right:6px;top:5px;width:8px;height:13px;border-radius:4px;border:1px solid #0b1630;
  background:radial-gradient(circle at 50% 50%,#f6fff0 0 18%,#3fe0c5 46%,#14224a 78%);box-shadow:0 0 6px rgba(63,224,197,.85)}
.sf-prog{height:6px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden;flex:1;min-width:120px}
.sf-prog>i{display:block;height:100%;background:linear-gradient(90deg,#3fe0c5,#ffe36e)}
.sf-evo{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.sf-evo-node{display:flex;flex-direction:column;align-items:center;font-size:12px}
.sf-evo-arrow{font-size:11px;color:#ffe36e;text-align:center}
.sf-box{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.sf-boxcol{background:rgba(255,255,255,.03);border-radius:10px;padding:8px;min-width:0}
.sf-brow{display:flex;align-items:center;gap:6px;padding:6px;border-radius:8px;background:rgba(255,255,255,.05);margin-bottom:6px}
.sf-brow .sf-mline{flex:1}
.sf-brow.sf-faint{opacity:.6}
.sf-bacts{display:grid;grid-template-columns:auto auto;gap:4px;flex:none}.sf-bacts>:first-child{grid-column:1/-1}
.sf-bbar{display:flex;align-items:center;gap:4px;margin-bottom:6px;font-size:12px}
.sf-bbar>span{flex:none;width:28px}
.sf-bbar .tabs{flex:1;margin:0;padding:2px;gap:1px}
.sf-bbar .tab{padding:2px 7px;font-size:12px}
.sf-keep{opacity:.5}
.sf-pick{cursor:pointer}
.sf-why{font-size:12px;margin-top:5px}
.sf-empty{padding:28px 10px;text-align:center}
`;
  function ensureStyle() {
    if (document.getElementById('sf-panels-style')) return;
    const st = document.createElement('style');
    st.id = 'sf-panels-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  // ---------- live panels: each open panel re-renders after any action ----------
  const live = [];
  function drop(entry) { const i = live.indexOf(entry); if (i >= 0) live.splice(i, 1); }
  // render(wrap, modal, rerender) fills wrap; it is called again on every refreshAll()
  function openPanel(title, render, opt) {
    opt = opt || {};
    ensureStyle();
    const wrap = h('div', { class: 'sf-pan' + (opt.cls ? ' ' + opt.cls : '') });
    const entry = { wrap, m: null, seen: false, render: null };
    entry.render = () => {
      const tops = Array.from(wrap.querySelectorAll('.scroll')).map((s) => s.scrollTop);
      wrap.innerHTML = '';
      render(wrap, entry.m, entry.render);
      Array.from(wrap.querySelectorAll('.scroll')).forEach((s, i) => { if (tops[i]) s.scrollTop = tops[i]; });
    };
    entry.m = G.ui.modal({
      title, body: wrap, wide: opt.wide !== false,
      buttons: opt.buttons || [{ label: '关闭', onClick: (close) => close() }],
      onClose: () => { drop(entry); if (opt.onClose) opt.onClose(); },
    });
    live.push(entry);
    entry.render();
    entry.seen = wrap.isConnected;
    return entry.m;
  }
  function refreshAll() {
    try { if (G.S && G.S.started) G.save(); } catch (e) { /* ignore */ } // a change made in a panel is kept even if the page is closed right away
    for (const e of live.slice()) {
      if (e.wrap.isConnected) e.seen = true;
      else if (e.seen) { drop(e); continue; }
      try { e.render(); } catch (err) { console.error(err); }
    }
    G.hud.refresh();
  }

  // ---------- shared mon widgets ----------
  function statusTag(mon) {
    if (mon.hp <= 0) return h('span', { class: 'sf-st', style: { background: '#e85d6a', color: '#fff' } }, '倒下');
    const s = mon.status && STATUS[mon.status];
    return s ? h('span', { class: 'sf-st', style: { background: s[1] } }, s[0]) : null;
  }
  function hpRow(mon) {
    const max = maxHp(mon), cur = Math.max(0, mon.hp);
    return h('div', { class: 'sf-hprow' }, [G.ui.hpBar(cur, max), h('span', { class: 'muted num sf-hpnum' }, `${cur}/${max}`)]);
  }
  function monLine(mon, size, extra) {
    const sp = G.SPECIES[mon.sp] || { el: [] };
    return h('div', { class: 'sf-mline' }, [
      icon(mon.sp, size, mon.lum, mon),
      h('div', { class: 'sf-minfo' }, [
        h('div', { class: 'sf-mname' }, [G.monName(mon), h('span', { class: 'sf-lv' }, 'Lv.' + mon.lv), extra]),
        h('div', { class: 'sf-chips' }, [(sp.el || []).map((e) => G.ui.elChip(e)), statusTag(mon), stars(mon, true)]),
        hpRow(mon),
      ]),
    ]);
  }
  // potential (资质) stars; compact = small inline indicator
  function stars(mon, compact) {
    const n = G.potential(mon), nm = (G.POTENTIAL_NAMES && G.POTENTIAL_NAMES[n]) || '';
    return h('span', { class: 'sf-stars' + (compact ? ' c' : ''), title: '资质：' + nm }, [
      '★'.repeat(n), n < 5 ? h('span', { class: 'off' }, '★'.repeat(5 - n)) : null]);
  }
  function barFill(pct, cls) {
    return h('div', { class: cls || 'bar' }, [h('div', { class: 'fill', style: { width: G.clamp(pct, 0, 100).toFixed(1) + '%' } })]);
  }

  // ---------- items outside battle ----------
  // '' when `id` can be used on `mon`, else the reason it cannot
  function useReason(id, mon) {
    const it = G.ITEMS[id];
    if (!it) return '未知道具';
    if (!mon) return '没有目标';
    if (G.itemCount(id) <= 0) return '数量不足';
    switch (it.kind) {
      case 'heal':
        if (mon.hp <= 0) return '已倒下，需要唤醒晶片';
        if (mon.hp >= maxHp(mon)) return '体力已满';
        return '';
      case 'cure': return mon.status ? '' : '没有异常状态';
      case 'revive': return mon.hp <= 0 ? '' : '没有倒下';
      case 'pp': return mon.moves.some((m) => G.MOVES[m.id] && m.pp < G.MOVES[m.id].pp) ? '' : '技能次数已满';
      case 'nature': return '';
      case 'ev': { const e = G.evOf(mon); return G.evTotal(mon) >= G.EV_TOTAL || STATS.every(([k]) => e[k] >= G.EV_MAX) ? '学习力已达上限' : ''; }
      case 'evreset': return G.evTotal(mon) > 0 ? '' : '没有可清空的学习力';
      case 'ball': return '收容胶囊只能在野外战斗中使用';
      default: return '这个道具不能在这里使用';
    }
  }
  // modal for 特训笔记: pick which stat gets +10 effort; the item is consumed inside the callback
  function evChoose(id, mon) {
    return openPanel(`特训笔记 · ${G.monName(mon)}`, (w, m) => {
      const e = G.evOf(mon), left = G.EV_TOTAL - G.evTotal(mon);
      w.appendChild(h('div', { class: 'sf-head' }, [monLine(mon, 44)]));
      w.appendChild(h('div', { class: 'muted', style: { fontSize: '12px', marginBottom: '8px' } }, `选择要增加 10 点学习力的能力 · 总学习力 ${G.evTotal(mon)}/${G.EV_TOTAL}`));
      STATS.forEach(([k, label, col]) => {
        const room = Math.max(0, Math.min(G.EV_MAX - e[k], left));
        w.appendChild(h('div', { class: 'sf-evpick' }, [
          h('b', { style: { color: col } }, label),
          h('span', { class: 'num' }, G.statsOf(mon)[k]),
          h('span', { class: 'sf-sp muted num', style: { fontSize: '12px' } }, `学习力 ${e[k]}/${G.EV_MAX} · 剩余 ${room}`),
          btn(room > 0 ? `+${Math.min(10, room)}` : '已满', () => {
            if (G.itemCount(id) <= 0) { sfx('error'); toast('数量不足'); m.close(); return; }
            const add = G.addEv(mon, k, 10);
            if (!add) { sfx('error'); toast('这项能力的学习力已满，道具未消耗'); return; }
            G.addItem(id, -1);
            mon.hp = Math.min(mon.hp, maxHp(mon));
            sfx('heal'); toast(`${G.monName(mon)} 的${label}学习力 +${add}`);
            m.close(); refreshAll();
          }, { primary: room > 0, disabled: room <= 0 }),
        ]));
      });
    }, { wide: false });
  }
  // applies the item and consumes one from the bag; returns true if it was consumed synchronously.
  // 'ev' items (特训笔记) open a stat-choice modal and consume themselves in its callback (returns false).
  function useItem(id, mon) {
    const why = useReason(id, mon);
    if (why) { sfx('error'); toast(why); return false; }
    const it = G.ITEMS[id], name = G.monName(mon), max = maxHp(mon);
    let msg = '';
    if (it.kind === 'ev') { evChoose(id, mon); return false; }
    if (it.kind === 'nature') {
      const ids = Object.keys(G.NATURES).filter((k) => k !== mon.nat);
      mon.nat = ids[Math.floor(Math.random() * ids.length)];
      mon.hp = Math.min(mon.hp, maxHp(mon));
      msg = `${name} 的性格变成了 ${G.natureText(mon)}`;
    } else if (it.kind === 'evreset') {
      const e = G.evOf(mon);
      STATS.forEach(([k]) => { e[k] = 0; });
      mon.hp = Math.min(mon.hp, maxHp(mon));
      msg = `${name} 的学习力已清零`;
    } else if (it.kind === 'heal') {
      const before = mon.hp;
      mon.hp = Math.min(max, mon.hp + (it.heal || 30));
      msg = `${name} 恢复了 ${mon.hp - before} 点体力`;
    } else if (it.kind === 'cure') {
      mon.status = null; msg = `${name} 的异常状态解除了`;
    } else if (it.kind === 'revive') {
      mon.hp = Math.max(1, Math.floor(max / 2)); mon.status = null; msg = `${name} 重新振作起来了！`;
    } else if (it.kind === 'pp') {
      mon.moves.forEach((m) => { if (G.MOVES[m.id]) m.pp = G.MOVES[m.id].pp; });
      msg = `${name} 的技能次数补满了`;
    }
    G.addItem(id, -1);
    sfx('heal'); toast(msg);
    refreshAll();
    return true;
  }
  function itemRow(id, n, right) {
    const it = G.ITEMS[id] || { name: id, desc: '' };
    return h('div', { class: 'sf-item' }, [
      itemIcon(id, 34),
      h('div', { class: 'sf-item-main' }, [
        h('div', { class: 'sf-item-name' }, [it.name, n != null ? h('span', { class: 'sf-cnt num' }, '×' + n) : null]),
        h('div', { class: 'sf-item-desc muted' }, it.desc || ''),
      ]),
      right,
    ]);
  }
  // modal: choose an item from the bag to use on `mon`
  function itemsFor(mon) {
    return openPanel(`对「${G.monName(mon)}」使用道具`, (w, m) => {
      w.appendChild(h('div', { class: 'sf-head' }, [monLine(mon, 48)]));
      const ids = Object.keys(G.S.bag).filter((id) => G.ITEMS[id] && USABLE[G.ITEMS[id].kind] && G.itemCount(id) > 0)
        .sort((a, b) => KIND_ORDER.indexOf(G.ITEMS[a].kind) - KIND_ORDER.indexOf(G.ITEMS[b].kind));
      if (!ids.length) { w.appendChild(h('div', { class: 'muted sf-empty' }, '背包里没有可用的道具，去飞船补给站看看吧。')); return; }
      const list = h('div', { class: 'scroll' });
      ids.forEach((id) => {
        const why = useReason(id, mon);
        list.appendChild(itemRow(id, G.itemCount(id), h('div', { class: 'col', style: { alignItems: 'flex-end', gap: '3px' } }, [
          btn('使用', () => { if (useItem(id, mon)) m.close(); }, { primary: !why, disabled: !!why }),
          why ? h('span', { class: 'muted sf-why' }, why) : null,
        ])));
      });
      w.appendChild(list);
    }, { wide: false });
  }

  // ---------- team ----------
  function moveInTeam(from, to) {
    const T = G.S.team;
    if (to < 0 || from === to || !T[from]) return;
    const [m] = T.splice(from, 1);
    T.splice(to, 0, m);
    if (to === 0) toast(`${G.monName(m)} 将作为首发出战`);
    refreshAll();
  }
  function team() {
    return openPanel('我的队伍', (w) => {
      const T = G.S.team;
      w.appendChild(h('div', { class: 'sf-head' }, [
        h('span', { class: 'title num' }, `${T.length} / 6 只`),
        h('span', { class: 'muted' }, '排在第一位的星灵会率先出战'),
      ]));
      if (!T.length) { w.appendChild(h('div', { class: 'muted sf-empty' }, '还没有星灵伙伴。')); return; }
      const grid = h('div', { class: 'grid2' });
      T.forEach((mon, i) => {
        grid.appendChild(h('div', { class: 'card' + (mon.hp <= 0 ? ' dim' : '') + (i === 0 ? ' sel' : '') }, [
          monLine(mon, 60, i === 0 ? h('span', { class: 'badge sf-leadb' }, '首发') : null),
          h('div', { class: 'sf-acts' }, [
            i ? btn('设为首发', () => moveInTeam(i, 0)) : null, // the first one has nowhere to go up to
            i ? btn('上移', () => moveInTeam(i, i - 1)) : null,
            btn('详情', () => monDetail(mon)),
            btn('使用道具', () => itemsFor(mon)),
          ]),
        ]));
      });
      w.appendChild(h('div', { class: 'scroll' }, [grid]));
    });
  }

  // ---------- mon detail ----------
  function monDetail(mon) {
    let pendingName = null;
    return openPanel('星灵详情', (w) => {
      if (pendingName) { const f = pendingName; pendingName = null; f(); } // drawn again while a name is being typed
      const sp = G.SPECIES[mon.sp];
      if (!sp) { w.appendChild(h('div', { class: 'muted' }, '未知的星灵。')); return; }
      const st = G.statsOf(mon);
      // left column: portrait, level, hp, exp, rename
      const atMax = mon.lv >= 100;
      const lo = G.expFor(mon.lv), hi = G.expFor(mon.lv + 1);
      const pct = atMax ? 100 : ((mon.exp - lo) / (hi - lo)) * 100;
      const inp = h('input', { id: 'sf-rename-' + mon.uid, class: 'sf-input', type: 'text', placeholder: sp.name, autocomplete: 'off', 'aria-label': '昵称，最多 8 个字' });
      inp.value = mon.nick || '';
      const nameHint = h('div', { class: 'muted sf-namehint' }, '');
      const count = (over) => { nameHint.classList.toggle('over', !!over); nameHint.textContent = over ? '最多 8 个字，多出的没有写进去' : `昵称 ${Array.from(inp.value).length} / 8 个字`; };
      const trim = () => { const c = Array.from(inp.value), over = c.length > 8; if (over) inp.value = c.slice(0, 8).join(''); count(over); };
      count();
      // a typed name is kept however the player leaves the box: 保存, Enter, another button, or closing the panel
      const keepName = () => {
        const v = Array.from(inp.value.trim()).slice(0, 8).join(''), nick = v === sp.name ? '' : v;
        if (nick === (mon.nick || '')) return;
        mon.nick = nick;
        toast(mon.nick ? `已改名为「${mon.nick}」` : `已恢复原名「${sp.name}」`);
        const nm = w.querySelector('.sf-dname'); if (nm) nm.textContent = G.monName(mon);
        if (G.S.started) G.save();
      };
      const saveName = () => { keepName(); refreshAll(); };
      pendingName = keepName;
      inp.addEventListener('blur', keepName);
      inp.addEventListener('input', (e) => { if (!e.isComposing) trim(); });
      inp.addEventListener('compositionend', trim);
      inp.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') e.stopPropagation();
        if (e.key === 'Enter') saveName();
      });
      const left = h('div', { class: 'sf-dleft' }, [
        h('div', { class: 'sf-dicon' }, [icon(mon.sp, 150, mon.lum, mon)]),
        h('div', { class: 'sf-dname' }, G.monName(mon)),
        mon.nick ? h('div', { class: 'muted' }, sp.name) : null,
        h('div', { class: 'sf-chips', style: { justifyContent: 'center' } }, [
          h('span', { class: 'sf-lv', style: { marginLeft: 0, fontSize: '14px' } }, 'Lv.' + mon.lv),
          sp.el.map((e) => G.ui.elChip(e)), statusTag(mon),
        ]),
        h('div', { class: 'sf-prow' }, [h('span', { class: 'muted' }, '资质'), stars(mon), h('span', null, (G.POTENTIAL_NAMES || [])[G.potential(mon)] || '')]),
        h('div', { class: 'sf-prow' }, [h('span', { class: 'muted' }, '性格'), h('span', null, G.natureText(mon))]),
        h('div', { class: 'sf-wide' }, [hpRow(mon)]),
        h('div', { class: 'sf-wide' }, [
          barFill(pct, 'bar exp'),
          h('div', { class: 'muted sf-exptxt' }, atMax ? '已达到最高等级' : `经验 ${mon.exp - lo}/${hi - lo} · 还需 ${hi - mon.exp} 升级`),
        ]),
        h('div', { class: 'sf-wide' }, [h('div', { class: 'sf-rename' }, [inp, btn('保存', saveName, { primary: true })]), nameHint]),
        G.lore ? G.lore.button({ mon }) : null,
      ]);

      // right column: stats, moves, description
      const right = h('div', { class: 'scroll' });
      const nat = G.natureOf ? G.natureOf(mon) : null, ev = G.evOf(mon);
      right.appendChild(h('div', { class: 'sf-sec' }, `能力 · 学习力 ${G.evTotal(mon)}/${G.EV_TOTAL}`));
      right.appendChild(h('div', { class: 'sf-stats' }, STATS.map(([k, label, col]) => {
        const up = nat && nat.up !== nat.down && nat.up === k, dn = nat && nat.up !== nat.down && nat.down === k;
        return h('div', { class: 'sf-stat', title: `种族值 ${sp.base[k]} · 学习力 ${ev[k]}/${G.EV_MAX}` }, [
          h('span', { class: up ? 'sf-nup' : dn ? 'sf-ndn' : 'muted' }, label + (up ? '↑' : dn ? '↓' : '')),
          h('span', { class: 'num ' + (up ? 'sf-nup' : dn ? 'sf-ndn' : '') }, st[k]),
          h('div', { class: 'sf-sbars' }, [
            h('div', { class: 'sf-sbar' }, [h('i', { style: { width: Math.min(100, (sp.base[k] / 160) * 100) + '%', background: col } })]),
            h('div', { class: 'sf-ebar' }, [h('i', { style: { width: Math.min(100, (ev[k] / G.EV_MAX) * 100) + '%' } })]),
          ]),
          h('span', { class: 'sf-enum num muted' }, ev[k]),
        ]);
      })));
      const ab = G.abilityOf ? G.abilityOf(mon) : null;
      if (ab) {
        right.appendChild(h('div', { class: 'sf-sec' }, '特性'));
        right.appendChild(h('div', { class: 'sf-desc' }, [h('b', { style: { color: '#ffe36e', marginRight: '8px' } }, ab.name), ab.desc]));
      }
      (G.monDetailExt || []).forEach((f) => { try { const n = f(mon, refreshAll); if (n) right.appendChild(n); } catch (e) { console.error(e); } });
      right.appendChild(h('div', { class: 'sf-sec' }, `技能 (${mon.moves.length}/4)`));
      mon.moves.forEach((mm) => {
        const mv = G.MOVES[mm.id];
        if (!mv) { right.appendChild(h('div', { class: 'sf-move muted' }, mm.id)); return; }
        const col = (G.ELS[mv.el] && G.ELS[mv.el].color) || '#888';
        right.appendChild(h('div', { class: 'sf-move', style: '--mc:' + col }, [
          h('div', { class: 'sf-move-top' }, [
            h('span', { class: 'sf-move-name' }, mv.name), G.ui.elChip(mv.el),
            h('span', { class: 'muted' }, CAT[mv.cat] || mv.cat),
            h('span', null, '威力 ' + (mv.pow ? mv.pow : '—')),
            h('span', null, '命中 ' + (mv.acc ? mv.acc : '必中')),
            h('span', { class: 'num', style: mm.pp <= 0 ? { color: '#e85d6a' } : null }, `PP ${mm.pp}/${mv.pp}`),
            mv.pri > 0 ? h('span', { class: 'badge' }, '先制') : null,
          ]),
          h('div', { class: 'muted sf-move-desc' }, mv.desc || ''),
        ]));
      });
      const next = (sp.learn || []).find(([l, id]) => l > mon.lv && G.MOVES[id] && !mon.moves.some((m) => m.id === id));
      if (next) right.appendChild(h('div', { class: 'muted', style: { fontSize: '12px' } }, `下一个技能：Lv.${next[0]} 学会「${G.MOVES[next[1]].name}」`));
      right.appendChild(h('div', { class: 'sf-sec' }, '图鉴记录'));
      right.appendChild(h('div', { class: 'sf-desc' }, sp.desc || ''));
      if (sp.evo && G.SPECIES[sp.evo.to]) {
        const to = G.SPECIES[sp.evo.to];
        right.appendChild(h('div', { class: 'muted', style: { fontSize: '12px', marginTop: '4px' } },
          `到达 Lv.${sp.evo.lv} 时会进化为「${canShow(to.id) ? to.name : '？？？'}」`));
      }
      w.appendChild(h('div', { class: 'sf-detail' }, [left, right]));
    }, { onClose: () => { if (pendingName) pendingName(); } });
  }

  // ---------- bag ----------
  function bag() {
    return openPanel('背包', (w) => {
      w.appendChild(h('div', { class: 'sf-head' }, [
        h('span', { class: 'sf-sp' }),
        h('span', { class: 'sf-price' }, [h('span', { class: 'sf-coin' }), `${G.S.coins} 星币`]),
      ]));
      const groups = {};
      Object.keys(G.S.bag).forEach((id) => {
        if (G.itemCount(id) <= 0) return;
        let k = G.ITEMS[id] ? G.ITEMS[id].kind : 'other';
        if (GROW[k]) k = 'grow';
        (groups[KIND_ORDER.includes(k) ? k : 'other'] = groups[KIND_ORDER.includes(k) ? k : 'other'] || []).push(id);
      });
      const kinds = KIND_ORDER.concat(['other']).filter((k) => groups[k]);
      if (!kinds.length) { w.appendChild(h('div', { class: 'muted sf-empty' }, '背包空空的。去星球上采集矿物，或在飞船补给站购买道具吧。')); return; }
      const list = h('div', { class: 'scroll' });
      kinds.forEach((k) => {
        list.appendChild(h('div', { class: 'sf-sec' }, KIND_NAME[k]));
        groups[k].forEach((id) => {
          const it = G.ITEMS[id] || {};
          let right = null;
          if (USABLE[it.kind]) {
            right = btn('使用', () => {
              if (!G.S.team.length) { sfx('error'); toast('队伍里没有星灵。'); return; }
              pickMon({
                title: `对谁使用「${it.name}」？`,
                filter: (m) => !useReason(id, m),
                reason: (m) => useReason(id, m),
                onPick: (m) => useItem(id, m),
              });
            }, { primary: true });
          } else if (it.kind === 'ball') {
            right = h('span', { class: 'sf-note' }, '野外战斗中使用');
          } else if (it.kind === 'ore') {
            right = h('span', { class: 'sf-note' }, `可在补给站出售 · ${it.sell || 0} 星币/个`);
          }
          list.appendChild(itemRow(id, G.itemCount(id), right));
        });
      });
      w.appendChild(list);
    });
  }

  // ---------- pick a team mon ----------
  // opts: {title, filter(mon)→bool, onPick(mon,index), reason(mon)→string (optional, why a mon is not selectable)}
  function pickMon(opts) {
    opts = opts || {};
    const filter = opts.filter || (() => true);
    return openPanel(opts.title || '选择星灵', (w, modal) => {
      const T = G.S.team;
      if (!T.length) { w.appendChild(h('div', { class: 'muted sf-empty' }, '队伍里没有星灵。')); return; }
      const grid = h('div', { class: 'grid2' });
      T.forEach((mon, i) => {
        const ok = !!filter(mon, i);
        const why = !ok && opts.reason ? opts.reason(mon, i) : '';
        grid.appendChild(h('div', {
          class: 'card sf-pick' + (ok ? '' : ' dim'),
          onclick: () => {
            if (!ok) { sfx('error'); if (why) toast(why); return; }
            modal.close();
            if (opts.onPick) opts.onPick(mon, i);
          },
        }, [monLine(mon, 52), why ? h('div', { class: 'muted sf-why' }, why) : null]));
      });
      w.appendChild(h('div', { class: 'scroll' }, [grid]));
    }, { buttons: [{ label: '取消', onClick: (close) => close() }] });
  }

  // ---------- codex ----------
  function elOrder() {
    const o = [];
    (G.allPlanets ? G.allPlanets() : G.PLANET_ORDER || []).forEach((pid) => { const p = G.PLANETS[pid]; if (p && p.el && !o.includes(p.el)) o.push(p.el); });
    DEFAULT_EL_ORDER.forEach((e) => { if (!o.includes(e)) o.push(e); });
    return o;
  }
  function sortedSpecies() {
    const order = elOrder();
    const rank = (s) => { const i = order.indexOf((s.el && s.el[0]) || ''); return i < 0 ? 99 : i; };
    return Object.values(G.SPECIES).sort((a, b) => rank(a) - rank(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  }
  function habitats(spId) {
    const out = [];
    (G.allPlanets ? G.allPlanets() : G.PLANET_ORDER || []).forEach((pid) => {
      const p = G.PLANETS[pid];
      if (!p || !p.areas) return;
      p.areas.forEach((a) => {
        const at = (a.spawns || []).find((s) => s.sp === spId); // .hab: habitat name from js/terrain.js
        if (at) out.push(`${p.name} · ${a.name}` + (at.hab ? ' · ' + at.hab : ''));
        if (a.boss && a.boss.sp === spId) out.push(`${p.name} · ${a.name}（首领）`);
      });
    });
    return out;
  }
  function evoChain(spId) {
    const prevOf = (id) => Object.keys(G.SPECIES).find((k) => G.SPECIES[k].evo && G.SPECIES[k].evo.to === id);
    let root = spId, p, guard = 0;
    while ((p = prevOf(root)) && guard++ < 6) root = p;
    const chain = [{ id: root, lv: 0 }];
    let cur = G.SPECIES[root];
    guard = 0;
    while (cur && cur.evo && G.SPECIES[cur.evo.to] && guard++ < 6) { chain.push({ id: cur.evo.to, lv: cur.evo.lv }); cur = G.SPECIES[cur.evo.to]; }
    return chain;
  }
  function rarity(sp) {
    if (/_4x$/.test(sp.id)) return '星球首领';
    const r = sp.rate || 120;
    return r >= 150 ? '常见' : r >= 90 ? '少见' : r >= 40 ? '稀有' : '传说';
  }
  function speciesInfo(spId, no) {
    const sp = G.SPECIES[spId];
    if (!sp) return;
    return openPanel('图鉴 · ' + sp.name, (w) => {
      const caught = !!G.S.caught[spId];
      const spAb = G.abilityOf ? G.abilityOf({ sp: spId }) : null;
      w.appendChild(h('div', { class: 'sf-mline', style: { alignItems: 'flex-start' } }, [
        h('div', { class: 'sf-dicon' }, [icon(spId, 120)]),
        h('div', { class: 'sf-minfo' }, [
          h('div', { class: 'muted num' }, '#' + pad3(no || 0)),
          h('div', { class: 'sf-dname' }, sp.name),
          h('div', { class: 'sf-chips' }, [sp.el.map((e) => G.ui.elChip(e)), (G.codexExt || []).map((x) => btn(x.label, () => x.open(spId))), h('span', { class: 'badge' }, rarity(sp)),
            caught ? h('span', { class: 'badge', style: { color: '#3fe0c5' } }, '已收容') : h('span', { class: 'muted', style: { fontSize: '12px' } }, isSeen(spId) ? '仅遇见' : '预告 · 尚未遇见')]),
          h('div', { class: 'sf-desc' }, sp.desc || ''),
          G.lore ? G.lore.button({ sp: spId }) : null,
          spAb ? h('div', { class: 'sf-desc', title: spAb.desc }, [h('span', { class: 'muted' }, '特性 '), h('b', { style: { color: '#ffe36e' } }, spAb.name)]) : null,
        ]),
      ]));
      const total = STATS.reduce((s, [k]) => s + (sp.base[k] || 0), 0);
      w.appendChild(h('div', { class: 'sf-sec' }, caught ? `种族能力（总和 ${total}）` : '种族能力'));
      if (caught) {
        w.appendChild(h('div', { class: 'sf-stats' }, STATS.map(([k, label, col]) => h('div', { class: 'sf-stat plain' }, [
          h('span', { class: 'muted' }, label), h('span', { class: 'num' }, sp.base[k]),
          h('div', { class: 'sf-sbar' }, [h('i', { style: { width: Math.min(100, (sp.base[k] / 160) * 100) + '%', background: col } })]),
        ]))));
      } else w.appendChild(h('div', { class: 'muted' }, '收容后可查看种族能力。'));
      const chain = evoChain(spId);
      w.appendChild(h('div', { class: 'sf-sec' }, '进化'));
      if (chain.length < 2) w.appendChild(h('div', { class: 'muted' }, '这种星灵不会进化。'));
      else {
        const row = h('div', { class: 'sf-evo' });
        chain.forEach((c, i) => {
          const s = canShow(c.id);
          if (i > 0) row.appendChild(h('div', { class: 'sf-evo-arrow' }, ['Lv.' + c.lv, h('br'), '→']));
          row.appendChild(h('div', { class: 'sf-evo-node', style: c.id === spId ? { color: '#ffe36e' } : null }, [
            s ? creatureCanvas(c.id, 56) : G.ui.monIcon(c.id, 56, { silhouette: true }), s ? G.SPECIES[c.id].name : '？？？',
          ]));
        });
        w.appendChild(row);
      }
      (G.codexInfoExt || []).forEach((f) => { try { const n = f(spId); if (n) w.appendChild(n); } catch (e) { console.error(e); } }); // extra blocks of other modules
      const hab = habitats(spId);
      w.appendChild(h('div', { class: 'sf-desc' }, '栖息地：' + (hab.length ? hab.join('；') : (chain[0].id !== spId ? '通过进化获得。' : '尚无记录。'))));
    }, { wide: false });
  }
  function codex() {
    let filterEl = 'all';
    return openPanel('星灵图鉴', (w, m, rerender) => {
      const all = sortedSpecies();
      const seenN = all.filter((s) => isSeen(s.id)).length;
      const caughtN = all.filter((s) => G.S.caught[s.id]).length;
      const n = all.length || 1;
      w.appendChild(h('div', { class: 'sf-head' }, [
        (G.codexExt || []).map((x) => btn(x.label, () => x.open())),
        h('span', null, ['已发现 ', h('b', { class: 'num' }, seenN), ` / ${all.length}`]),
        h('span', null, ['已收容 ', h('b', { class: 'num', style: { color: '#3fe0c5' } }, caughtN), ` / ${all.length}`]),
        h('div', { class: 'sf-prog', title: `收容进度 ${Math.round((caughtN / n) * 100)}%` }, [h('i', { style: { width: (caughtN / n) * 100 + '%' } })]),
      ]));
      if (all.some((s) => !isSeen(s.id) && isPreview(s.id))) w.appendChild(h('div', { class: 'muted sf-cxnote' }, '带「预告」标记的，是船上资料库里的画像：你还没有遇见它们，所以不计入「已发现」。'));
      const order = elOrder().filter((e) => all.some((s) => s.el && s.el[0] === e));
      const tab = (key, label) => h('div', {
        class: 'tab' + (filterEl === key ? ' on' : ''),
        onclick: () => { if (filterEl !== key) { filterEl = key; rerender(); } },
      }, label);
      w.appendChild(h('div', { class: 'tabs', style: { marginBottom: '10px' } }, [
        tab('all', '全部'), order.map((e) => tab(e, (G.ELS[e] ? G.ELS[e].name : e) + '系')),
      ]));
      const grid = h('div', { class: 'sf-cxgrid' }), list = h('div', { class: 'scroll' }, [grid]), portrait = lazyPortraits(64, list);
      all.forEach((sp, idx) => {
        if (filterEl !== 'all' && !(sp.el && sp.el[0] === filterEl)) return;
        const met = isSeen(sp.id), seen = met || isPreview(sp.id), caught = !!G.S.caught[sp.id];
        grid.appendChild(h('div', {
          class: 'sf-cx' + (seen ? '' : ' unseen'),
          style: seen && !met ? { opacity: 0.72 } : null,
          title: seen ? sp.name + (met ? '' : '（预告，尚未遇见）') : '尚未遇见',
          onclick: () => {
            if (!seen) { toast('再往前探索几颗星球，就能看到它的资料。'); return; }
            sfx('click');
            speciesInfo(sp.id, idx + 1);
          },
        }, [
          h('span', { class: 'sf-cx-no num' }, '#' + pad3(idx + 1)),
          caught ? h('span', { class: 'sf-ball', title: '已收容' }) : null,
          seen && !met ? h('span', { class: 'sf-cx-pre' }, '预告') : null,
          portrait(sp.id, !seen),
          h('div', { class: 'sf-cx-name' }, seen ? sp.name : '？？？'),
        ]));
      });
      if (!all.length) grid.appendChild(h('div', { class: 'muted' }, '图鉴数据尚未加载。'));
      w.appendChild(list);
    });
  }

  // ---------- box (storage) ----------
  const owned = () => G.S.team.concat(G.S.box);
  // the first partner: the first creature ever made in a journey; in odd saves without it, the oldest one of the three lines
  function starter() {
    const L = owned().filter((m) => /^(moss|tide|flame)_1/.test(m.sp)).sort((a, b) => a.uid - b.uid);
    return L[0] || null;
  }
  // why `mon` may not be released ('' = it may). G.needMon: functions of the story modules, each returns the tests
  // (mon → bool) of the creatures its current step asks for; the only one that fits has to stay.
  function keepReason(mon) {
    const T = G.S.team, sp = G.SPECIES[mon.sp], all = owned();
    if (sp && (sp.legend || /^legend_/.test(sp.id))) return '传说星灵不能放生。';
    if (sp && (sp.young || /_4[ax]$/.test(sp.id))) return '它是守护者托付给你的，只此一只，不能放生。';
    if (mon === starter()) return '它是你的第一位搭档，不能放生。';
    if (T.includes(mon)) {
      if (T.length <= 1) return '队伍里至少要留下一只星灵。';
      if (mon.hp > 0 && !T.some((m) => m !== mon && m.hp > 0)) return '队伍里至少要留下一只能战斗的星灵。';
    }
    for (const f of G.needMon || []) for (const ok of f()) if (ok(mon) && !all.some((m) => m !== mon && ok(m))) return '有一件正在做的任务需要它，现在不能放生。';
    return '';
  }
  function release(mon) {
    const no = keepReason(mon);
    if (no) { sfx('error'); toast(no); return; }
    const name = G.monName(mon), worn = (mon.pd || []).filter(Boolean).length;
    G.ui.modal({
      title: '放生星灵', compact: true,
      body: [monLine(mon, 60), h('p', { class: 'ui-confirm-text', style: { marginTop: '12px' } }, `真的要放生「${name}」吗？它会回到野外，不能再找回来。${worn ? '它戴着的星佩会收回你的袋子里。' : ''}`)],
      buttons: [
        { label: '再想想', onClick: (close) => close() },
        { label: '放生', danger: true, onClick: (close) => {
          close();
          const L = G.S.box.includes(mon) ? G.S.box : G.S.team, i = L.indexOf(mon), why = keepReason(mon);
          if (i < 0) return;
          if (why) { sfx('error'); toast(why); return; }
          if (worn && G.pendants) mon.pd.forEach((p, k) => { if (p) G.pendants.unequip(mon, k); });
          L.splice(i, 1);
          toast(`${name} 回头看了你一眼，走进了野外`);
          refreshAll();
        } },
      ],
    });
  }
  const BOX_SORT = [['new', '最近', '最近收容的在前'], ['lv', '等级', '等级高的在前'], ['el', '属性', '按属性排列']];
  let boxSort = 'new', boxEl = 'all'; // kept while the game is open
  function boxView() {
    const order = elOrder(), rank = (m) => { const i = order.indexOf(((G.SPECIES[m.sp] || {}).el || [])[0]); return i < 0 ? 99 : i; };
    const cmp = { new: () => 0, lv: (a, b) => b.lv - a.lv, el: (a, b) => rank(a) - rank(b) || b.lv - a.lv }[boxSort];
    return G.S.box.filter((m) => boxEl === 'all' || ((G.SPECIES[m.sp] || {}).el || []).includes(boxEl)).sort((a, b) => cmp(a, b) || b.uid - a.uid); // uid grows with every new creature
  }
  function box() {
    return openPanel('星灵仓库', (w, m, rerender) => {
      const T = G.S.team, B = G.S.box;
      const aliveExcept = (k) => T.some((m, j) => j !== k && m.hp > 0);
      const anyAlive = () => T.some((m) => m.hp > 0);
      const deposit = (i) => {
        const mon = T[i];
        if (!mon) return;
        if (T.length <= 1) { sfx('error'); toast('队伍里至少要留下一只星灵。'); return; }
        if (anyAlive() && !aliveExcept(i)) { sfx('error'); toast('队伍里至少要留下一只能战斗的星灵。'); return; }
        T.splice(i, 1); B.push(mon);
        toast(`${G.monName(mon)} 已存入仓库`);
        refreshAll();
      };
      const withdraw = (mon) => {
        const j = B.indexOf(mon);
        if (j < 0) return;
        if (T.length >= 6) { sfx('error'); toast('队伍已满（最多 6 只）。'); return; }
        B.splice(j, 1); T.push(mon);
        toast(`${G.monName(mon)} 加入了队伍`);
        refreshAll();
      };
      const swap = (bm) => {
        pickMon({
          title: `让「${G.monName(bm)}」替换哪只队伍星灵？`,
          onPick: (tm, ti) => {
            const j = B.indexOf(bm);
            if (j < 0 || T[ti] !== tm) return;
            if (bm.hp <= 0 && tm.hp > 0 && !aliveExcept(ti)) { sfx('error'); toast('队伍里至少要留下一只能战斗的星灵。'); return; }
            T[ti] = bm; B[j] = tm;
            sfx('click'); toast(`${G.monName(bm)} 与 ${G.monName(tm)} 交换了位置`);
            refreshAll();
          },
        });
      };
      const freeBtn = (mon) => { const no = keepReason(mon); return btn('放生', () => release(mon), { title: no, cls: no ? 'sf-keep' : '' }); };
      const row = (mon, acts) => h('div', { class: 'sf-brow' + (mon.hp <= 0 ? ' sf-faint' : '') }, [monLine(mon, 44), h('div', { class: 'sf-bacts' }, acts)]);

      const teamList = h('div', { class: 'scroll' });
      T.forEach((mon, i) => {
        const can = T.length > 1 && (!anyAlive() || aliveExcept(i));
        teamList.appendChild(row(mon, [
          btn('存入 →', () => deposit(i), { disabled: !can, title: can ? '' : '队伍至少保留一只能战斗的星灵' }),
          btn('详情', () => monDetail(mon)),
          freeBtn(mon),
        ]));
      });
      const boxList = h('div', { class: 'scroll' });
      if (!B.length) boxList.appendChild(h('div', { class: 'muted sf-empty' }, '仓库空空的。队伍满员时收容的星灵会被送到这里。'));
      const els = elOrder().filter((e) => B.some((q) => ((G.SPECIES[q.sp] || {}).el || []).includes(e)));
      if (boxEl !== 'all' && !els.includes(boxEl)) boxEl = 'all';
      const view = boxView();
      const tab = (on, label, title, set) => h('button', { class: 'tab' + (on ? ' on' : ''), title, onclick: () => { if (!on) { set(); rerender(); } } }, label);
      const bar = B.length ? [
        h('div', { class: 'sf-bbar' }, [h('span', { class: 'muted' }, '排序'), h('div', { class: 'tabs' }, BOX_SORT.map(([k, label, tip]) => tab(boxSort === k, label, tip, () => { boxSort = k; })))]),
        h('div', { class: 'sf-bbar' }, [h('span', { class: 'muted' }, '筛选'), h('div', { class: 'tabs' }, [tab(boxEl === 'all', '全部', '', () => { boxEl = 'all'; }), els.map((e) => tab(boxEl === e, G.ELS[e] ? G.ELS[e].name : e, '', () => { boxEl = e; }))])]),
      ] : null;
      view.forEach((mon) => {
        boxList.appendChild(row(mon, [
          T.length < 6 ? btn('← 加入', () => withdraw(mon), { primary: true }) : btn('⇄ 交换', () => swap(mon), { primary: true }),
          btn('详情', () => monDetail(mon)),
          freeBtn(mon),
        ]));
      });
      w.appendChild(h('div', { class: 'sf-box' }, [
        h('div', { class: 'sf-boxcol' }, [h('div', { class: 'sf-sec' }, `队伍 ${T.length}/6`), teamList]),
        h('div', { class: 'sf-boxcol' }, [h('div', { class: 'sf-sec' }, boxEl === 'all' ? `仓库 ${B.length}` : `仓库 ${view.length} / ${B.length}`), bar, boxList]),
      ]));
    });
  }

  // ---------- shop ----------
  function shop() {
    let tab = 'buy';
    const qty = {};
    const buy = (id, q) => {
      const it = G.ITEMS[id], cost = it.price * q;
      if (q < 1 || cost > G.S.coins) { sfx('error'); toast('星币不足。'); return; }
      G.S.coins -= cost;
      G.addItem(id, q);
      qty[id] = 1;
      sfx('coin'); toast(`购买了 ${it.name} ×${q}，花费 ${cost} 星币`);
      G.emit('buy', { item: id, n: q });
      G.save();
      refreshAll();
    };
    const sell = (id, n) => {
      n = Math.min(n, G.itemCount(id));
      const it = G.ITEMS[id];
      if (!it || n <= 0) { sfx('error'); return; }
      const gain = (it.sell || 0) * n;
      G.S.coins += gain;
      G.addItem(id, -n);
      sfx('coin'); toast(`卖出 ${it.name} ×${n}，获得 ${gain} 星币`);
      G.save();
      refreshAll();
    };
    return openPanel('萤火号补给站', (w, m, rerender) => {
      const coins = G.S.coins;
      const t = (key, label) => h('div', { class: 'tab' + (tab === key ? ' on' : ''), onclick: () => { if (tab !== key) { tab = key; rerender(); } } }, label);
      w.appendChild(h('div', { class: 'sf-head' }, [
        h('div', { class: 'tabs' }, [t('buy', '购买'), t('sell', '出售矿物')]),
        h('span', { class: 'sf-sp' }),
        h('span', { class: 'sf-price' }, [h('span', { class: 'sf-coin' }), `${coins} 星币`]),
      ]));
      const list = h('div', { class: 'scroll' });
      if (tab === 'buy') {
        Object.keys(G.ITEMS).filter((id) => G.ITEMS[id].price > 0 && G.ITEMS[id].kind !== 'ore').forEach((id) => {
          const it = G.ITEMS[id];
          const afford = Math.floor(coins / it.price);
          const q = G.clamp(qty[id] || 1, 1, Math.max(1, Math.min(99, afford)));
          qty[id] = q;
          const setQ = (v) => { qty[id] = v; rerender(); };
          list.appendChild(h('div', { class: 'sf-item' }, [
            itemIcon(id, 34),
            h('div', { class: 'sf-item-main' }, [
              h('div', { class: 'sf-item-name' }, [it.name, h('span', { class: 'muted', style: { fontSize: '12px', marginLeft: '8px', fontWeight: '400' } }, `持有 ${G.itemCount(id)}`)]),
              h('div', { class: 'sf-item-desc muted' }, it.desc || ''),
            ]),
            h('span', { class: 'sf-price' }, [h('span', { class: 'sf-coin' }), String(it.price)]),
            h('div', { class: 'sf-qty' }, [
              btn('−', () => setQ(q - 1), { disabled: q <= 1 }),
              h('span', { class: 'num' }, q),
              btn('+', () => setQ(q + 1), { disabled: q >= 99 || (q + 1) * it.price > coins }),
            ]),
            btn(`购买 ${q * it.price}`, () => buy(id, q), { primary: true, disabled: q * it.price > coins }),
          ]));
        });
      } else {
        const ores = Object.keys(G.S.bag).filter((id) => G.ITEMS[id] && G.ITEMS[id].kind === 'ore' && G.itemCount(id) > 0);
        if (!ores.length) list.appendChild(h('div', { class: 'muted sf-empty' }, '还没有矿物。在星球上走到发光的矿石旁就能采集。'));
        let total = 0;
        ores.forEach((id) => {
          const it = G.ITEMS[id], n = G.itemCount(id);
          total += (it.sell || 0) * n;
          list.appendChild(itemRow(id, n, h('div', { class: 'row', style: { gap: '6px', alignItems: 'center', flex: 'none' } }, [
            h('span', { class: 'sf-price' }, [h('span', { class: 'sf-coin' }), `${it.sell || 0}/个`]),
            btn('卖出 1 个', () => sell(id, 1)),
            btn(`全部卖出 +${(it.sell || 0) * n}`, () => sell(id, n), { primary: true }),
          ])));
        });
        if (ores.length > 1) {
          list.appendChild(h('div', { class: 'row', style: { justifyContent: 'flex-end', marginTop: '4px' } }, [
            btn(`一键卖出全部矿物（+${total} 星币）`, () => {
              let gain = 0;
              ores.forEach((id) => { gain += (G.ITEMS[id].sell || 0) * G.itemCount(id); G.addItem(id, -G.itemCount(id)); });
              G.S.coins += gain;
              sfx('coin'); toast(`卖出全部矿物，获得 ${gain} 星币`);
              G.save();
              refreshAll();
            }, { primary: true }),
          ]));
        }
      }
      w.appendChild(list);
    });
  }

  // ---------- HUD ----------
  const hudEls = { root: null, name: null, coins: null, coinBox: null, hint: null, sound: null };
  let hudVisible = false, lastCoins = null, hudTimer = null;
  function openQuests() { if (G.quests && G.quests.openLog) G.quests.openLog(); else toast('任务日志暂不可用'); }
  function buildHud() {
    ensureStyle();
    const layer = G.ui.layer('hud');
    if (hudEls.root && hudEls.root.parentNode) hudEls.root.parentNode.removeChild(hudEls.root);
    hudEls.name = h('span', null, '');
    hudEls.coins = h('span', { class: 'num' }, '0');
    hudEls.coinBox = h('div', { class: 'sf-hud-coinbox', title: '星币' }, [h('span', { class: 'sf-coin' }), hudEls.coins]);
    hudEls.tag = h('span', { class: 'sf-hud-tag' }, '主线'); hudEls.goal = h('span', { class: 'sf-hud-goal' }, '');
    hudEls.hint = h('div', { class: 'sf-hud-hint', role: 'button', title: '点击查看任务日志', onclick: () => { sfx('click'); openQuests(); } }, [hudEls.tag, hudEls.goal, h('span', { class: 'sf-hud-go' }, '详情 ›')]);
    hudEls.said = null;
    hudEls.sound = btn('声音', () => {
      const r = G.audio.toggle();
      const on = typeof r === 'boolean' ? r : !!G.S.sound;
      toast(on ? '声音已开启' : '声音已关闭');
      hud.refresh();
    });
    const open = (fn) => () => fn();
    hudEls.root = h('div', { class: 'sf-hud' }, [
      h('div', { class: 'sf-hud-id' }, [h('span', { class: 'sf-hud-lamp' }), hudEls.name]),
      hudEls.coinBox,
      hudEls.hint,
      h('div', { class: 'sf-hud-btns' }, [
        btn('队伍', open(team)),
        btn('背包', open(bag)),
        btn('图鉴', open(codex)),
        btn('任务', open(openQuests)),
        btn('存档', () => {
          if (G.save()) { toast('旅程进度已保存'); } else { sfx('error'); toast('保存失败：浏览器不允许本地存储'); }
        }),
        hudEls.sound,
      ]),
    ]);
    hudEls.root.style.pointerEvents = 'auto';
    layer.appendChild(hudEls.root);
    lastCoins = null;
  }
  const hud = {
    show() {
      if (!hudEls.root || !hudEls.root.isConnected) buildHud();
      hudEls.root.style.display = '';
      hudVisible = true;
      if (!hudTimer) hudTimer = setInterval(() => { if (hudVisible) hud.refresh(); }, 1000);
      hud.refresh();
    },
    hide() {
      hudVisible = false;
      if (hudEls.root) hudEls.root.style.display = 'none';
    },
    refresh() {
      if (!hudEls.root) return;
      const S = G.S;
      const name = S.name || '巡航员';
      if (hudEls.name.textContent !== name) hudEls.name.textContent = name;
      const c = String(S.coins);
      if (hudEls.coins.textContent !== c) {
        hudEls.coins.textContent = c;
        if (lastCoins !== null && lastCoins !== S.coins) {
          hudEls.coinBox.classList.add('bump');
          setTimeout(() => hudEls.coinBox && hudEls.coinBox.classList.remove('bump'), 220);
        }
      }
      lastCoins = S.coins;
      let q = null;
      try { q = G.quests && G.quests.current ? G.quests.current() : null; } catch (e) { q = null; }
      // the current goal, never cut: its short form if it has one, else title and text, and only the title if that is too long for two lines
      const g = hudEls.goal, long = q && q.title ? q.short || q.title + (q.desc ? '：' + q.desc : '') : '';
      hudEls.hint.hidden = !long;
      if (hudEls.said !== long || g.scrollHeight > g.clientHeight + 2) {
        hudEls.said = long; hudEls.tag.textContent = q && q.done ? '自由' : q && q.c2 ? '第二章' : '主线';
        g.textContent = long;
        if (g.scrollHeight > g.clientHeight + 2) g.textContent = q.title.replace(/^第二章 · /, '');
      }
      const snd = S.sound ? '声音 开' : '声音 关';
      if (hudEls.sound.textContent !== snd) hudEls.sound.textContent = snd;
    },
  };

  G.hud = hud;
  G.panels = { team, monDetail, bag, codex, box, shop, pickMon, useItem };

  // HUD visibility follows the scene; values refresh after state-changing events
  G.on('scene', (d) => {
    const n = d && d.name;
    if (n === 'title' || n === 'intro' || n === 'battle') hud.hide();
    else if (n === 'world' || n === 'ship') hud.show();
    else hud.refresh();
  });
  ['buy', 'flag', 'battleEnd', 'caught', 'ore', 'heal', 'towerFloor'].forEach((ev) => G.on(ev, () => hud.refresh()));
})();
