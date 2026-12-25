// Exhaustive click crawler for 星萤远征.
//   node tests/crawl.mjs [--save new,mid,late] [--entry <regex>] [--budget 250] [--depth 6] [--fresh] [--again] [--out <dir>] [--list] [--summary]
//   --budget 0 only checks the entry states themselves; --again walks entries that are already in the report
// From every entry state it lists each visible clickable (DOM controls + the canvas spots of the game's own tables),
// clicks it with a real mouse click, and goes on into every new state. Each path starts from a page reload with the
// prepared save, so paths are independent. Results are merged into tests/shots/crawl/report.json, one block per entry,
// so the crawl can be run in pieces. Time is sped up (scene updates repeated, timers shortened); logic is untouched.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..');
const args = process.argv.slice(2), opt = (n, d) => (args.includes('--' + n) ? args[args.indexOf('--' + n) + 1] : d), has = (n) => args.includes('--' + n);
const SAVES = opt('save', 'new,mid,late').split(','), ENTRY = new RegExp(opt('entry', '.')), BUDGET = +opt('budget', 250), DEPTH = +opt('depth', 6);
const PER_SHAPE = 2; // states of one shape (same panel, same set of button labels) that are gone into; all are clicked once

const OUT = path.resolve(opt('out', path.join(here, 'shots/crawl'))), REPORT = path.join(OUT, 'report.json'); fs.mkdirSync(OUT, { recursive: true });

// ---------------------------------------------------------------- browser
const require = createRequire(import.meta.url);
function loadPW() {
  for (const c of [path.join(here, 'node_modules/playwright-core'), path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'), 'playwright-core']) { try { return require(c); } catch (e) { /* next */ } }
  throw new Error('playwright-core not found');
}
function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const walk = (d, n) => {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f), s = fs.statSync(p);
      if (s.isFile() && /^(headless_shell|chrome-headless-shell)$/.test(f)) return p;
      if (s.isDirectory() && n < 3) { const r = walk(p, n + 1); if (r) return r; }
    }
  };
  const base = path.join(os.homedir(), '.cache/ms-playwright');
  if (fs.existsSync(base)) for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) { const r = walk(path.join(base, d), 0); if (r) return r; }
}

// ---------------------------------------------------------------- page side
const KEY = 'starfirefly_save_v1';
// runs before the game's scripts on every load
function initScript(KEY) {
  try {
    window.__prev = localStorage.getItem(KEY); // what the previous page left behind (its pagehide autosave included)
    const inj = sessionStorage.getItem('crawl_inject');
    if (inj != null) { if (inj) localStorage.setItem(KEY, inj); else localStorage.removeItem(KEY); }
  } catch (e) { /* no storage */ }
  const C = (window.__c = { toasts: [], sfx: [], mut: 0, badText: [], fx: 0 });
  const add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (t, f, o) {
    if (this instanceof Element && /^(click|pointerdown|pointerup|mousedown)$/.test(t)) this.__ck = 1;
    return add.call(this, t, f, o);
  };
  const st = window.setTimeout; window.__setTimeout = st.bind(window);
  window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / 5, ...a);
  window.requestAnimationFrame = (f) => st(() => f(performance.now()), 5); // no need to wait for the screen
  const BAD = /\bNaN\b|undefined|\bnull\b|\[object |Infinity/;
  const ft = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (s, ...a) { if (BAD.test(String(s)) && C.badText.length < 20) C.badText.push(String(s).slice(0, 80)); return ft.call(this, s, ...a); };
}

// installed once the game has booted
function installHelpers(TAB) {
  const G = window.G, C = window.__c, ui = document.getElementById('ui');
  const N = (s) => String(s || '').replace(/\s+/g, ' ').trim(), NUM = (s) => N(s).replace(/\d+(\.\d+)?/g, '#');
  C.err = []; const T0 = G.ui.toast; G.ui.toast = function (t, ...a) { C.toasts.push(String(t)); return T0.call(this, t, ...a); };
  const S0 = G.audio.sfx; G.audio.sfx = function (n, ...a) { if (n !== 'click') C.sfx.push(n); return S0 && S0.call(this, n, ...a); };
  for (const k of ['text', 'burst']) { const f = G.fx[k]; G.fx[k] = function (...a) { C.fx++; return f.apply(this, a); }; }
  for (const k in G.scenes) { // repeat the logic step so walking and battles take less wall time
    const sc = G.scenes[k], u = sc.update, d = sc.draw;
    if (u) sc.update = function () { for (let i = 0; i < (k === 'battle' ? 10 : 6) && G.scene === sc; i++) u.call(sc, 0.02); };
    if (d) sc.draw = function (x) { if (C.draw) d.call(sc, x); }; // painted only for the check of a new state and for screenshots
  }
  new MutationObserver((l) => { for (const m of l) { const e = m.target.nodeType === 1 ? m.target : m.target.parentElement; if (e && !e.closest('.ui-toasts, .sf-hud')) C.mut++; } })
    .observe(ui, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'disabled', 'src'] });

  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3) return false; const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || s.pointerEvents === 'none' || +s.opacity === 0) return false; return true; };
  const overlays = () => [...ui.querySelectorAll('.ui-back, .ui-dialog-wrap')].filter((e) => e.isConnected);
  const top = () => overlays().pop() || null;
  const scope = () => { const t = top(); return t || ui; };
  const isCk = (e) => e.tagName === 'BUTTON' || e.__ck || typeof e.onclick === 'function' || e.matches('.btn, .tab, a[href], input, textarea, select, [role=button]');
  const off = (e) => !!(e.disabled || e.classList.contains('disabled') || e.getAttribute('aria-disabled') === 'true');
  const label = (e) => N(e.innerText || e.value || e.placeholder || e.title || e.getAttribute('aria-label') || '');
  const cls = (e) => (typeof e.className === 'string' ? e.className : '').split(/\s+/).filter((c) => c && !/^(on|sel|dim|cur|active|bump|out|more|shp-on|disabled)$/.test(c)).slice(0, 3).join('.');
  function controls() {
    const sc = scope(), out = [];
    for (const e of sc.querySelectorAll('*')) {
      if (!vis(e) || e.closest('.ui-toasts') || e.id === 'stage') continue;
      const ck = isCk(e), ptr = !ck && getComputedStyle(e).cursor === 'pointer' && !(e.parentElement && getComputedStyle(e.parentElement).cursor === 'pointer');
      if (!ck && !ptr) continue;
      if (/^(ui-modal|ui-modal-body|layer|sf-hud)$/.test(e.className)) continue;
      out.push(e);
    }
    return out;
  }
  const field = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && !/^(checkbox|radio|range|button)$/.test(e.type);
  function describe() {
    const seen = {}, l = controls();
    return l.map((e) => {
      const d = { k: 'dom', t: NUM(label(e)).slice(0, 60), c: (e.tagName === 'BUTTON' ? 'B' : e.tagName) + '.' + cls(e) };
      const id = d.t + '|' + d.c; d.n = seen[id] = (seen[id] || 0) + (seen[id] == null ? 0 : 1); if (seen[id] == null) seen[id] = 0;
      d.raw = label(e).slice(0, 40); d.off = off(e); d.field = field(e) && !e.readOnly; d.ro = field(e) && e.readOnly; d.on = /(^| )(on|sel|cur|active|shp-on)( |$)/.test(e.className);
      d.btn = e.tagName === 'BUTTON' || e.classList.contains('tab') || e.classList.contains('btn');
      return d;
    });
  }
  const find = (d) => { let n = 0; for (const e of controls()) { if (NUM(label(e)).slice(0, 60) === d.t && (e.tagName === 'BUTTON' ? 'B' : e.tagName) + '.' + cls(e) === d.c) { if (n === d.n) return e; n++; } } return null; };
  const name = (e) => (e ? (e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().replace(/\s+/g, '.') : '') + ' "' + label(e).slice(0, 24) + '"') : 'nothing');
  // a point where a mouse press really lands on this element; tells what is wrong with the centre
  function aim(e) {
    // scrolling that a player can do (auto/scroll containers); hidden containers must not be scrolled
    const hid = []; for (let a = e.parentElement; a; a = a.parentElement) { const o = getComputedStyle(a), y = /hidden|clip/.test(o.overflowY), x = /hidden|clip/.test(o.overflowX); if (x || y) hid.push([a, y ? a.scrollTop : null, x ? a.scrollLeft : null]); }
    e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    for (const [a, t, l] of hid) { if (t != null) a.scrollTop = t; if (l != null) a.scrollLeft = l; }
    const r = e.getBoundingClientRect(), sc = G.scale || 1, cx = r.x + r.width / 2, cy = r.y + r.height / 2;
    const at = (x, y) => { const q = document.elementFromPoint(x, y); if (!q) return false; if (q !== e && !e.contains(q)) return false; for (let a = q; a && a !== e; a = a.parentElement) if (isCk(a)) return false; return true; };
    const res = { rect: [r.x, r.y, r.width, r.height].map((v) => Math.round(v)) };
    const W = 960 * sc, H = 600 * sc, W0 = (innerWidth - W) / 2, H0 = (innerHeight - H) / 2;
    if (r.left < W0 - 1 || r.top < H0 - 1 || r.right > W0 + W + 1 || r.bottom > H0 + H + 1) res.outside = true;
    const q = document.elementFromPoint(cx, cy);
    if (!q || (q !== e && !e.contains(q))) { res.cover = q ? name(q) : 'nothing (off screen)'; if (q && q.closest('.ui-toasts')) res.toast = true; }
    if (at(cx, cy)) return Object.assign(res, { x: cx, y: cy });
    for (const fy of [0.5, 0.2, 0.8, 0.1, 0.9, 0.35, 0.65]) for (const fx of [0.5, 0.1, 0.9, 0.3, 0.7, 0.04, 0.96]) { const x = r.x + r.width * fx, y = r.y + r.height * fy; if (at(x, y)) return Object.assign(res, { x, y }); }
    return res;
  }

  // ---- canvas spots from the game's tables
  const safe = (f, ...a) => { try { return f(...a) || []; } catch (e) { return []; } }; // the game catches and logs these itself
  function spots() {
    if (top() || G.canvas.style.pointerEvents === 'none') return [];
    const out = [], P = G.sceneParams || {}, box = (id, label, x, y, hw, h, z, kind) => out.push({ k: 'cv', id, t: label, x, y, hw, h, z, kind });
    if (G.sceneName === 'starmap') { for (const id of G.allPlanets()) { const i = G.PLANET_ORDER.indexOf(id), q = i >= 0 ? TAB.ROUTE7[i] : TAB.ROUTE_OUTER[id]; if (q) box('planet:' + id, G.PLANETS[id].name, q[0], q[1] + 20, 20, 40, 1, 'planet'); } }
    if (G.sceneName === 'ship') {
      const r = P.room; for (const f of G.shipExt || []) for (const e of safe(f, r)) if (e) box('ext:' + e.id, e.label || e.id, e.x, e.y, e.hw || 26, e.h || 72, 1000 + e.y, 'ext');
      for (const h of TAB.HOT[r] || []) box('hot:' + h.id, h.label, h.x, h.y, 40, 120, 500, 'hot');
      const n = TAB.NPC[r]; if (n) box('npc:' + n.id, n.name, n.x, n.y, 26, 72, 400, 'npc');
      const i = TAB.ROOMS.indexOf(r); if (i > 0) box('door:left', '左舱门', 30, 560, 22, 200, 1, 'door'); if (i < TAB.ROOMS.length - 1) box('door:right', '右舱门', 930, 560, 22, 200, 1, 'door');
    }
    if (G.sceneName === 'world') {
      const pl = G.PLANETS[P.planet], a = pl.areas.find((q) => q.id === P.area);
      (a.exits || []).forEach((e) => box('exit:' + e.to, '出口→' + e.to, e.x, e.y, 38, 92, 1000 + e.y, 'exit'));
      (a.ores || []).forEach((o, i) => box('ore:' + i, '矿 ' + o.item, o.x, o.y, 20, 36, 1000 + o.y, 'ore'));
      (a.npcs || []).forEach((n) => box('npc:' + n.id, n.name, n.x, n.y, 26, 72, 1000 + n.y, 'npc'));
      for (const f of G.worldExt || []) for (const e of safe(f, pl.id, a.id, a)) if (e) box('ext:' + e.id, e.label || e.id, e.x, e.y, e.hw || 26, e.h || 72, 1000 + e.y, 'ext');
      if (a.boss) box('boss', a.boss.name, a.boss.x, a.boss.y, 34, 90, 1000 + a.boss.y, 'boss');
      const T = G.terrain.get(a.id, a.walk || { x0: 40, y0: 320, x1: 920, y1: 570 });
      (T.chest ? T.ents.concat(T.chest) : T.ents).forEach((e, i) => { const h = G.terrain.HGT[e.k]; if (G.terrain.hit) { const q = G.terrain.hit(T, e.x, e.y - 8); if (q === e || h) box('prop:' + (e.key || i), '景物 ' + e.k + (e.act ? '/' + e.act : ''), e.x, e.y, 10, 24, e.y / 10, 'prop'); } });
      out.push({ k: 'cv', id: 'wild', t: '野生星灵', kind: 'wild', x: 0, y: 0, hw: 0, h: 0, z: 0 });
    }
    return out;
  }
  const onStage = (x, y) => { const r = G.canvas.getBoundingClientRect(), s = r.width / 960; const X = r.x + x * s, Y = r.y + y * s; return { X, Y, ok: document.elementFromPoint(X, Y) === G.canvas, by: document.elementFromPoint(X, Y) }; };
  function aimSpot(id) {
    const all = spots();
    if (id === 'wild') { // creatures wander and their list is private: look for a "pointer" spot that no table explains
      const cand = []; for (let y = 330; y < 575; y += 12) for (let x = 30; x < 935; x += 14) {
        if (all.some((q) => q.kind !== 'wild' && Math.abs(x - q.x) <= q.hw + 34 && y >= q.y - q.h - 60 && y <= q.y + 16)) continue;
        G.scene.pointer('move', x, y); if (G.canvas.style.cursor === 'pointer') { const o = onStage(x, y); if (o.ok) cand.push(o); }
      }
      const c = cand[cand.length >> 1]; return c ? { x: c.X, y: c.Y } : { none: true };
    }
    const s = all.find((q) => q.id === id); if (!s) return { none: true };
    const over = all.filter((q) => q !== s && q.z > s.z); let dom = null, cv = null;
    for (const fy of [0.45, 0.3, 0.6, 0.15, 0.8, 0.95, 0.02]) for (const fx of [0, -0.5, 0.5, -0.9, 0.9]) {
      const x = s.x + s.hw * fx, y = s.y - s.h * fy; if (y < 42) continue;
      const o = over.find((q) => Math.abs(x - q.x) <= q.hw && y >= q.y - q.h && y <= q.y + 12); if (o) { cv = o.t; continue; }
      const p = onStage(x, y); if (!p.ok) { if (p.by) dom = name(p.by); continue; }
      return { x: p.X, y: p.Y, domPart: dom };
    }
    return dom || cv ? { covered: dom || cv } : { none: true };
  }

  // ---- state
  const titles = () => overlays().map((e) => (e.classList.contains('ui-dialog-wrap') ? '~对话' : N((e.querySelector('.ui-modal-title') || {}).innerText) || '面板'));
  const place = () => { const P = G.sceneParams || {}; return G.sceneName + (G.sceneName === 'world' ? ':' + P.area : G.sceneName === 'ship' ? ':' + P.room : ''); };
  const stripT = (t) => NUM(t).replace(/「[^」]*」/g, '「」').replace(/ · .*/, ' · *');
  function state() {
    const ds = describe(), ts = titles(), P = place(), sp = spots();
    const filled = [...scope().querySelectorAll('input,textarea')].some((e) => !e.readOnly && e.value && !/^(checkbox|radio|range)$/.test(e.type) && e.dataset.crawl);
    const own = ts.length ? ds : ds.filter((d) => !/sf-/.test(d.c)), where = ts.length ? G.sceneName : P;
    const fine = where + '|' + ts.map(NUM).join('>') + '|' + own.map((d) => d.t + (d.off ? '-' : '') + (d.on ? '+' : '')).join(';') + (filled ? '#in' : '') + '|' + (ts.length ? '' : sp.filter((q) => q.kind !== 'prop').map((q) => q.id).join(','));
    const shape = where + '|' + ts.map(stripT).join('>') + '|' + [...new Set(own.filter((d) => d.btn).map((d) => stripT(d.t) + (d.off ? '-' : '')))].sort().join(';') + (filled ? '#in' : '') + (ts.length ? '' : '|' + sp.filter((q) => q.kind === 'ext').map((q) => q.id).join(','));
    return { place: P, titles: ts, fine, shape, controls: ds, spots: sp, dialog: !!(top() && top().classList.contains('ui-dialog-wrap')) };
  }
  const bigHash = () => { const l = [...ui.children].filter((e) => !e.classList.contains('ui-toasts') && e.id !== 'ui-layer-hud'); return l.map((e) => e.innerHTML.length + ':' + e.textContent).join('|'); };
  // wait until nothing moves: no walking, no typing, no battle animation, no change of the UI
  function settle(max) {
    return new Promise((res) => {
      const t0 = performance.now(); let last = '', calm = 0;
      const f = () => {
        const P = G.sceneParams || {}, now = performance.now() - t0;
        const sig = G.sceneName + '|' + (P.room || P.area || '') + '|' + Math.round(P.x || 0) + ',' + Math.round(P.y || 0) + '|' + bigHash();
        const lay = document.getElementById('ui-layer-starmap'), warp = G.sceneName === 'starmap' && lay && lay.style.display === 'none';
        const idleBattle = G.sceneName !== 'battle' || top() || ![...document.querySelectorAll('.bt-arm')].some((e) => e.getAnimations().length) && controls().some((e) => e.tagName === 'BUTTON' && !off(e) && !/跳过|速度|倍速|自动/.test(label(e)));
        calm = sig === last && !warp && idleBattle ? calm + 1 : 0; last = sig;
        if (calm >= 5) return res({ ms: now, ok: true });
        if (now > (G.sceneName === 'rift' ? 1200 : max)) return res({ ms: now, ok: G.sceneName === 'rift' }); // the rift map never stands still
        requestAnimationFrame(f);
      }; f();
    });
  }
  const mem = () => JSON.stringify(G.S);
  const mark = () => { C.toasts.length = 0; C.sfx.length = 0; C.mut = 0; C.fx = 0; const P = G.sceneParams || {}; C.m0 = mem(); C.h0 = bigHash(); C.p0 = place() + Math.round(P.x || 0) + ',' + Math.round(P.y || 0); C.v0 = [...ui.querySelectorAll('input,textarea,select')].map((e) => e.value + e.checked).join('|'); C.f0 = document.activeElement; };
  const delta = () => { const P = G.sceneParams || {}; return { ui: bigHash() !== C.h0 || C.mut > 0, S: mem() !== C.m0, move: place() + Math.round(P.x || 0) + ',' + Math.round(P.y || 0) !== C.p0, val: [...ui.querySelectorAll('input,textarea,select')].map((e) => e.value + e.checked).join('|') !== C.v0, toasts: C.toasts.slice(), sfx: C.sfx.slice(), fx: C.fx, m0: C.m0, m1: mem(), ls: localStorage.getItem(TAB.KEY) }; };

  // ---- audit of what is on screen now
  const BAD = /\bNaN\b|undefined|\bnull\b|\[object |Infinity/;
  function audit() {
    const f = [], sc = scope(), push = (kind, what, x) => f.push(Object.assign({ kind, what }, x));
    for (const e of controls()) {
      const o = off(e), nm = name(e), a = aim(e);
      if (a.outside) push('outside-view', nm, { info: 'rect ' + a.rect });
      if (a.cover && !a.toast && !o) push(a.x == null ? 'covered' : 'centre-covered', nm, { info: 'by ' + a.cover + ' rect ' + a.rect });
      if (o && !field(e)) {
        let why = e.title || e.getAttribute('aria-label') || '';
        if (!why) { // a reason: any short text beside it, inside the same row / card
          const p = e.parentElement, sib = p ? [...p.childNodes].filter((n) => n !== e && !(n.nodeType === 1 && isCk(n))).map((n) => N(n.textContent)).join('') : '';
          why = sib || (e.children.length > 1 && label(e).length > 5 ? label(e) : '') || (/已|满|完成|领取|上限|不足|未|用完|首发|没有/.test(label(e)) ? label(e) : '');
        }
        if (!why) push('disabled-no-reason', nm);
      }
    }
    for (const e of sc.querySelectorAll('*')) {
      if (e.closest('.ui-toasts')) continue; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
      const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); if (!own) continue;
      const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'inline') continue;
      if (BAD.test([...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' '))) push('bad-text', name(e));
      if (/^(auto|scroll)$/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 2) { push('text-overflow', name(e), { info: `sideways scroll ${e.scrollWidth}>${e.clientWidth}` }); continue; }
      if (e.scrollWidth > e.clientWidth + 5 && e.clientWidth && !(cs.textOverflow === 'ellipsis' && e.title)) push(cs.textOverflow === 'ellipsis' ? 'text-cut' : 'text-overflow', name(e), { info: `${e.scrollWidth}>${e.clientWidth}`  });
      if (/^(hidden|clip)$/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 4) push('text-overflow', name(e), { info: `height ${e.scrollHeight}>${e.clientHeight}` });
      const q = e.closest('.ui-modal'); if (q) { const m = q.getBoundingClientRect(); if (r.right > m.right + 2 || r.left < m.left - 2) push('outside-panel', name(e), { info: `right ${r.right | 0} panel ${m.right | 0}` }); }
    }
    const m = sc.querySelector && sc.querySelector('.ui-modal'); if (m) { const r = m.getBoundingClientRect(); if (r.top < -1 || r.bottom > 601 || r.left < -1 || r.right > 961) push('panel-outside', name(m).slice(0, 60), { info: [r.left, r.top, r.right, r.bottom].map(Math.round).join() }); }
    for (const t of C.badText.splice(0)) push('bad-text', 'canvas text "' + t + '"');
    for (const s of spots()) { if (s.kind === 'wild' || s.kind === 'prop') continue; const a = aimSpot(s.id); if (a.covered) push('spot-covered', s.kind + ' ' + s.t, { info: 'by ' + a.covered }); }
    return f;
  }
  function fill(mode) {
    let n = 0; for (const e of scope().querySelectorAll('input,textarea,select')) {
      if (!vis(e) || e.readOnly || /^(checkbox|radio|range|button)$/.test(e.type)) continue; n++; e.focus();
      if (e.tagName === 'SELECT') { e.selectedIndex = e.options.length - 1; } else e.value = mode === 'save' ? btoa(unescape(encodeURIComponent(JSON.stringify(G.S)))) : e.type === 'number' ? '7' : '测试名字';
      e.dataset.crawl = 1; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
    } return n;
  }
  window.__h = { state, settle, find, aim: (d) => { const e = find(d); if (!e) return { none: true }; return Object.assign(aim(e), { off: off(e), on: /(^| )(on|sel|cur|active|shp-on)( |$)/.test(e.className) }); }, aimSpot, mark, delta, audit, fill, mem,
    sanitized: (raw) => { try { return JSON.stringify(G.sanitize(Object.assign(G.newState(), JSON.parse(raw)))); } catch (e) { return null; } } };
}

// ---------------------------------------------------------------- prepared saves (evaluated in the page)
const PREP = {
  mid: () => {
    const S = (G.S = G.newState()), mk = (sp, lv, f) => { const m = G.makeMon(sp, lv); m.iv = 17; m.nat = 'n7'; if (f != null) m.hp = Math.floor(G.statsOf(m).hp * f); return m; };
    S.started = true; S.name = '测试员'; S.coins = 6000; S.stats.wins = 60; S.stats.caught = 12; S.tower.best = 6; S.trainExp = undefined;
    ['ship_intro', 'boss_verda', 'boss_marea', 'boss_pyra', 'boss_volta'].forEach((f) => { S.flags[f] = 1; });
    S.team = [mk('moss_1c', 36), mk('tide_1b', 33, 0.5), mk('flame_2b', 32), mk('bolt_1b', 31, 0), mk('rock_1a', 14)]; S.team[1].status = 'burn'; S.team[0].moves[0].pp = 1;
    S.box = [mk('plain_1a', 12), mk('gale_1a', 20), mk('moss_2b', 24)];
    S.bag = { capsule: 9, capsule2: 4, capsule3: 1, potion: 6, potion2: 3, cure: 2, revive: 2, notes: 2, remint: 1, battery: 1, ore_moss: 6, ore_tide: 5, ore_flame: 3, ore_bolt: 2 };
  },
  // quest records that a save of this progress would hold
  quests: (n) => { const ps = G.allPlanets().filter((p) => G.planetUnlocked(G.PLANETS[p])).slice(0, n), m = { ores: 30, heals: 5, buys: 9, defeats: 90, catches: 12, evolved: 4, floor: G.S.tower.best, planets: {}, areas: {}, npcs: {}, snap: {} };
    ps.forEach((p) => { m.planets[p] = 1; G.PLANETS[p].areas.forEach((a) => { m.areas[p + '/' + a.id] = 1; (a.npcs || []).forEach((q) => { m.npcs[q.id] = 1; }); }); }); G.S.quests._m = m; },
  late: () => {
    const S = (G.S = G.newState()), mk = (sp, lv, f) => { const m = G.makeMon(sp, lv); m.iv = 25; m.nat = 'n3'; if (f != null) m.hp = Math.floor(G.statsOf(m).hp * f); return m; };
    S.started = true; S.name = '满级测试巡航员'; S.coins = 250000; S.stats.wins = 400; S.stats.caught = 90; S.stats.steps = 20000; S.tower.best = 31;
    S.flags.ship_intro = 1; G.allPlanets().forEach((p) => { S.flags['boss_' + p] = 1; });
    S.team = [mk('moss_1c', 78), mk('tide_1c', 74, 0.4), mk('flame_3b', 72), mk('bolt_2c', 70, 0), mk('star_1c', 100), mk('gear_1c', 66)]; S.team[1].status = 'poison'; S.team[0].moves[0].pp = 0; S.team[4].nick = '八个字的长名字呀';
    const all = Object.keys(G.SPECIES); S.box = ['plain_1c', 'gale_1c', 'rock_2c', 'frost_1c', 'brawl_1c', 'shade_1c', 'venom_1c', 'chime_1c', 'moss_4x', 'tide_4x', 'legend_bell', 'bolt_1a', 'plain_2a'].filter((s) => G.SPECIES[s]).map((s, i) => mk(s, 40 + i * 4));
    all.forEach((s, i) => { S.seen[s] = 1; if (i % 7) S.caught[s] = 1; });
    Object.keys(G.ITEMS).forEach((k) => { if (G.ITEMS[k].price || G.ITEMS[k].sell) S.bag[k] = 12; });
  },
};
const foe = (sp, lv, hp) => `(()=>{const m=G.makeMon('${sp}',${lv});${hp ? `m.hp=${hp};` : ''}return m;})()`;
const BATTLES = {
  wild: `G.startBattle({kind:'wild',foes:[G.makeWild('plain_1a',LV)],canCatch:true,canRun:true,onEnd(){}})`,
  boss: `(()=>{const b=G.PLANETS.verda.areas[2].boss,m=G.makeMon(b.sp,b.lv);m.nick=b.name;G.startBattle({kind:'boss',foes:[m],name:b.name,bossHp:b.hp||1,canCatch:false,canRun:false,backdrop:G.PLANETS.verda.areas[2].backdrop,onEnd(){}})})()`,
  trainer: `G.startBattle({kind:'trainer',foes:[${foe('tide_1a', 6)},${foe('rock_1a', 6)}],name:'测试巡航员',canCatch:false,canRun:true,onEnd(){}})`,
  tower: `G.startBattle({kind:'tower',foes:[${foe('gale_1a', 6)}],name:'试炼之塔 第1层',canCatch:false,canRun:false,backdrop:{theme:'nebula',variant:1,seed:1},onEnd(){}})`,
  // one step from each outcome: the crawler's first clicks finish the fight
  'end-win': `G.startBattle({kind:'wild',foes:[${foe('plain_1a', 5, 1)}],canCatch:true,canRun:true,onEnd(){}})`,
  'end-lose': `(()=>{G.S.team.forEach((m,i)=>{m.hp=i?0:1});G.startBattle({kind:'wild',foes:[${foe('star_1c', 90)}],canCatch:true,canRun:true,onEnd(){}})})()`,
};

// ---------------------------------------------------------------- game tables that live inside closures
function tables() {
  const src = fs.readFileSync(path.join(root, 'js/scene_ship.js'), 'utf8');
  const grab = (name) => { const m = src.match(new RegExp(`const ${name} = (.*[\\]}]);\\n`)) || src.match(new RegExp(`const ${name} = ([\\s\\S]*?\\n  [\\]}]);\\n`)); if (!m) throw new Error('table ' + name + ' not found in scene_ship.js'); return new Function('healTeam', 'CAPTAIN', 'return ' + m[1])(() => {}, '舰长'); };
  const pos = (o) => ({ id: o.id, label: o.label, name: o.name, x: o.x, y: o.y }), HOT = grab('HOTSPOTS'), NPC = grab('NPCS');
  return { KEY, ROOMS: grab('ROOM_ORDER'), ROUTE7: grab('ROUTE7'), ROUTE_OUTER: grab('ROUTE_OUTER'), HOT: Object.fromEntries(Object.entries(HOT).map(([k, v]) => [k, v.map(pos)])), NPC: Object.fromEntries(Object.entries(NPC).map(([k, v]) => [k, pos(v)])) };
}

// ---------------------------------------------------------------- save comparison
const VOLATILE = /^(quests\._m$|link\.(seen|g|met)$|lore_state\.|uid|stats\.steps|sky\.(clock|seed|t|last)|x_achieve\.counters|nt_notes\.n$|lore\.|rift\.)/;
function flat(json) {
  const S = JSON.parse(json || '{}'), o = {};
  for (const k in S) {
    if (k === 'team' || k === 'box') {
      o[k + '.order'] = JSON.stringify(S[k].map((m) => m.uid));
      S[k].forEach((m) => { for (const f of Object.keys(m)) o[`mon${m.uid}.${f}`] = JSON.stringify(f === 'moves' ? m.moves.map((v) => v.id) : f === 'ev' ? Object.fromEntries(Object.entries(m.ev).filter(([, v]) => v)) : m[f]); });
    } else if (S[k] && typeof S[k] === 'object') for (const j in S[k]) o[k + '.' + j] = JSON.stringify(S[k][j]);
    else o[k] = JSON.stringify(S[k]);
  } return o;
}
const diff = (a, b) => { const A = flat(a), B = flat(b); return [...new Set([...Object.keys(A), ...Object.keys(B)])].filter((k) => A[k] !== B[k] && !VOLATILE.test(k)); };

// ---------------------------------------------------------------- crawler
const db = fs.existsSync(REPORT) && !has('fresh') ? JSON.parse(fs.readFileSync(REPORT, 'utf8')) : { entries: {}, findings: [], snaps: {} };
const persist = () => fs.writeFileSync(REPORT, JSON.stringify(db, null, 1));
function summary() {
  const by = {}; db.findings.forEach((f) => (by[f.kind] = by[f.kind] || []).push(f));
  console.log('\n=== coverage'); let sc = 0, cc = 0;
  for (const [k, e] of Object.entries(db.entries)) { sc += e.states; cc += e.clicks; console.log(`${k.padEnd(28)} states ${String(e.states).padStart(3)}  clicks ${String(e.clicks).padStart(4)}  left ${e.left}  lost ${e.lost}  ${e.sec}s`); }
  console.log(`total ${Object.keys(db.entries).length} entries, ${sc} states, ${cc} clicks`);
  for (const k of Object.keys(by).sort()) { console.log(`\n=== ${k}: ${by[k].length}`); by[k].forEach((f) => console.log(`#${f.id} [${f.entry}] ${f.path.join(' > ') || '(entry)'} | ${f.where} | ${f.what}${f.info ? ' | ' + f.info : ''}${f.count > 1 ? ' | x' + f.count : ''}`)); }
}
if (has('summary')) { summary(); process.exit(0); }

const TAB = tables();
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
// creature pictures are large; decoding 170 of them on every reload costs seconds, so a clear pixel stands in (--art: the real ones)
const DOT = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (/^\/assets\/creatures\/.*png$/.test(u) && !has('art')) { r.writeHead(200, { 'content-type': 'image/png' }); return r.end(DOT); } const f = path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e || !f.startsWith(root)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'max-age=3600' }); r.end(d); }); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/index.html`;
const browser = await loadPW().chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] });
const page = await (await browser.newContext({ viewport: { width: 960, height: 600 } })).newPage();
await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
await page.addInitScript(initScript, KEY);
let errs = [];
page.on('pageerror', (e) => errs.push(['page-error', (e.stack || String(e)).split('\n').slice(0, 3).join(' ').replace(/http:\/\/127[^/]*\//g, '')]));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(['console-error', m.text().split('\n').slice(0, 3).join(' ').replace(/http:\/\/127[^/]*\//g, '').slice(0, 400)]); });
page.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) errs.push(['http-error', r.status() + ' ' + new URL(r.url()).pathname]); });
page.on('dialog', (d) => { errs.push(['browser-dialog', d.type() + ' ' + d.message()]); d.accept().catch(() => {}); });
const ev = (f, a) => page.evaluate(f, a);
const settle = (ms = 5000) => ev((m) => window.__h.settle(m), ms);

let cur = { entry: '', path: [], save: '' };
async function report(kind, what, where, info, noShot) {
  const list = /^(outside|cover|centre|text|panel)/.test(kind) && !/^button|\.tab|\.btn/.test(what); // rows of one list count as one finding
  const key = kind + '|' + (list ? what.replace(/".*/, '') : what).replace(/\d+/g, '#') + '|', where1 = kind === 'not-saved-yet' ? '' : where.replace(/\d+/g, '#'), old = db.findings.find((f) => f.key === key + where1);
  if (old) { old.count++; if (!old.saves.includes(cur.save)) old.saves.push(cur.save); return old; }
  const f = { id: (db.findings.at(-1)?.id || 0) + 1, key: key + where1, kind, what, where, info, entry: cur.entry, path: cur.path.slice(), saves: [cur.save], count: 1 };
  db.findings.push(f);
  if (!noShot) { await ev(() => { window.__c.draw = 1; }); await page.waitForTimeout(120); f.shot = `${String(f.id).padStart(3, '0')}_${kind}.png`; await page.screenshot({ path: path.join(OUT, f.shot) }).catch(() => {}); await ev(() => { window.__c.draw = 0; }).catch(() => {}); }
  return f;
}
const flushErrs = async (where) => { for (const [k, m] of errs.splice(0)) await report(k, m, where); };
const whereOf = (s) => s.place + (s.titles.length ? ' / ' + s.titles.join(' > ') : '');

async function load(snap) { // fresh page with the prepared save, read by the game itself; returns what the last page had left in storage
  await ev((s) => sessionStorage.setItem('crawl_inject', s), snap || '');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.G && G.scene);
  const prev = await ev(() => window.__prev); await ev(installHelpers, TAB); return prev;
}
// dialogue boxes are read through with real clicks until they end
async function readDialogs() {
  let st = await ev(() => window.__h.state()), n = 0;
  while (st.dialog && n++ < 80) {
    if (n === 1 || n % 3 === 0) for (const f of await ev(() => window.__h.audit())) await report(f.kind, f.what, whereOf(st), f.info);
    await page.mouse.click(480, 520); await page.waitForTimeout(30); await settle(3000); st = await ev(() => window.__h.state());
  }
  if (st.dialog) await report('stuck-dialog', 'dialogue still open after 80 clicks', whereOf(st));
  return st;
}
// one step; returns {miss} | {off} | {}
async function act(d) {
  await ev(() => window.__h.mark());
  if (d.k === 'key') { await page.keyboard.press(d.t); } else if (d.k === 'fill') { await ev((m) => window.__h.fill(m), d.mode); } else {
    let a = d.k === 'cv' ? await ev((i) => window.__h.aimSpot(i), d.id) : await ev((q) => window.__h.aim(q), d);
    if (a.toast && a.x == null) { await page.waitForTimeout(800); a = await ev((q) => window.__h.aim(q), d); }
    if (a.none) return { miss: true }; if (a.x == null) return { covered: true };
    await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.up();
  }
  await page.waitForTimeout(20); const s = await settle(d.kind === 'wild' ? 9000 : 6000);
  return { slow: !s.ok };
}
const nameOf = (d) => (d.k === 'key' ? '[' + d.t + ']' : d.k === 'fill' ? '[填写' + (d.mode || '') + ']' : (d.k === 'cv' ? '◎' : '') + (d.raw || d.t || d.id || d.c).slice(0, 26));

async function crawl(saveName, snap, entry) {
  const key = saveName + '/' + entry.id, t0 = Date.now(), rec = { states: 0, clicks: 0, left: 0, lost: 0, sec: 0, leftWhy: {} };
  cur = { entry: key, path: [], save: saveName };
  const seen = (db.visited = db.visited || {}), mine = (seen[saveName] = seen[saveName] || { fine: {}, shape: {} });
  const graph = {}; const queue = []; let last = null; // last = memory of the previous path's end, compared with storage after the reload
  const goEntry = async () => {
    const prev = await load(entry.noSave ? '' : snap);
    if (last) { const l = last; last = null; if (prev) { const s = await ev((r) => window.__h.sanitized(r), prev); const lost = s ? diff(l.mem, s).filter((k) => l.changed.includes(k)) : ['(unreadable)']; if (lost.length) { const c = cur; cur = l.cur; await report('lost-after-reload', lost.map((k) => k.replace(/mon\d+/, 'mon')).filter((v, i, a) => a.indexOf(v) === i).slice(0, 6).join(', '), l.where + ' / ' + l.label, '', true); cur = c; } } }
    if (entry.go) await ev(entry.go);
    await settle(7000); let st = await readDialogs();
    for (const p of entry.pre || []) { const q = p.k ? p : (st.controls.find((c) => c.t === p.t || c.t.startsWith(p.t)) || p); const r = await act(q); if (r.miss) return null; st = await readDialogs(); }
    return st;
  };
  const visit = async (st, pathArr) => { // audit and queue a state the first time it is seen
    if (mine.fine[st.fine]) return; mine.fine[st.fine] = 1; rec.states++;
    await ev(() => new Promise((r) => { window.__c.draw = 1; window.__setTimeout(() => { window.__c.draw = 0; r(); }, 60); }));
    for (const f of await ev(() => window.__h.audit())) await report(f.kind, f.what, whereOf(st), f.info);
    const n = (mine.shape[st.shape] = (mine.shape[st.shape] || 0) + 1);
    const own = !/^(world|ship|starmap)/.test(st.place) && st.controls.some((c) => !/sf-|shp-|btn\.small|^B\.btn\.shp/.test(c.c)); // a layer of its own on top of the scene
    if (!st.titles.length && pathArr.length && st.place !== 'battle' && !own && (st.place !== entry.place || entry.panel)) return; // another entry covers this place
    if (n > PER_SHAPE) { rec.leftWhy.sameShape = (rec.leftWhy.sameShape || 0) + 1; return; }
    if (pathArr.length >= DEPTH) { rec.leftWhy.depth = (rec.leftWhy.depth || 0) + 1; rec.left++; return; }
    queue.push({ st, path: pathArr });
  };
  const s0 = await goEntry(); await flushErrs(s0 ? whereOf(s0) : key);
  if (!s0) { rec.lost++; await report('entry-missing', entry.id, key); db.entries[key] = rec; return; }
  entry.place = s0.place; entry.panel = s0.titles.length > 0; delete mine.fine[s0.fine]; mine.shape[s0.shape] = 0; await visit(s0, []);
  while (queue.length) {
    const { st, path: base } = queue.shift(), todo = [];
    const hudDone = st.titles.length === 0 && !entry.hud; // the HUD bar is walked from the bridge only
    for (const c of st.controls) if (!c.off && !c.field && !c.ro && !(hudDone && /\.(btn\.small|sf-hud)/.test(c.c) && /^(队伍|背包|图鉴|任务|存档|声音|◆|主线|第二章|自由)/.test(c.t))) todo.push(c);
    if (st.controls.some((c) => c.field) && !/#in/.test(st.fine)) { todo.push({ k: 'fill', t: 'fill', mode: '' }); if (st.controls.some((c) => /存档文本/.test(c.t))) todo.push({ k: 'fill', t: 'fill', mode: 'save' }); }
    todo.push(...st.spots); if (st.titles.length || st.place === 'battle') todo.push({ k: 'key', t: 'Escape' });
    const edges = (graph[st.fine] = { where: whereOf(st), path: base.map(nameOf), out: [], depth: st.titles.length, place: st.place, left: 0 });
    for (const d of todo) {
      if (rec.clicks >= BUDGET) { rec.left++; edges.left++; continue; }
      cur.path = base.map(nameOf); let now = await goEntry(), bad = !now;
      for (const p of base) { if (bad) break; const r = await act(p); if (r.miss || r.covered) bad = true; else now = await readDialogs(); }
      await flushErrs(now ? whereOf(now) : key);
      if (bad) { rec.lost++; edges.left++; continue; }
      cur.path = base.concat(d).map(nameOf); const r = await act(d);
      if (r.miss) { if (d.id !== 'wild') rec.lost++; edges.left++; continue; } if (r.covered) { edges.left++; continue; }
      rec.clicks++; const dl = await ev(() => window.__h.delta()), wh = whereOf(now);
      const nothing = !dl.ui && !dl.S && !dl.move && !dl.val && !dl.toasts.length && !dl.sfx.length && !dl.fx;
      if (nothing && d.k === 'dom' && !d.on && !/bt-msg/.test(d.c)) await report('dead-click', nameOf(d) + ' ' + d.c, wh);
      if (nothing && d.k === 'cv' && !['exit', 'ore'].includes(d.kind)) await report('dead-click', d.kind + ' ' + nameOf(d), wh);
      if (r.slow) await report('not-settled', nameOf(d), wh, 'still changing after the wait');
      for (const t of dl.toasts) if (/NaN|undefined|null|\[object/.test(t)) await report('bad-text', 'toast "' + t + '"', wh);
      const nx = await readDialogs(); await flushErrs(whereOf(nx));
      // saved? what this click changed against what is in storage right now, and later after the reload
      const mem1 = await ev(() => window.__h.mem()), changed = diff(dl.m0, mem1);
      if (changed.length && nx.place !== 'title') {
        const ls = await ev((k) => localStorage.getItem(k), KEY), dirty = ls ? diff(mem1, ls).filter((k) => changed.includes(k) && !/\.(hp|status)$/.test(k)) : ['(nothing stored)'];
        if (dirty.length && nx.place !== 'battle' && !/^intro/.test(nx.place)) await report('not-saved-yet', dirty.map((k) => k.replace(/mon\d+/, 'mon')).filter((v, i, a) => a.indexOf(v) === i).slice(0, 6).join(', '), wh + ' / ' + nameOf(d).replace(/\d+/g, '#'), '', true);
        last = { mem: mem1, changed, label: nameOf(d), where: wh, cur: { entry: key, path: cur.path.slice(), save: saveName } };
      }
      // a "save" button that this path had enabled, and closing threw the choice away without a word
      const save = st.controls.find((c) => /^(保存|确认|应用)/.test(c.t) && !c.off);
      if (save && base.length && !changed.length && nx.titles.length < st.titles.length && !dl.toasts.length && (d.k === 'key' || /^(关闭|离开|返回|✕|取消)/.test(d.t))) await report('draft-dropped', nameOf(save), wh, 'closed by ' + nameOf(d));
      edges.out.push(nx.fine === st.fine ? 'self' : nx.titles.length ? nx.fine : 'FREE');
      await visit(nx, base.concat(d));
      if (rec.clicks % 25 === 0) { rec.sec = Math.round((Date.now() - t0) / 1000); console.log(`  ${key} clicks ${rec.clicks} queue ${queue.length} findings ${db.findings.length}`); }
    }
  }
  if (last) await goEntry();
  // states from which no click leads back to a free scene
  const free = new Set(Object.keys(graph).filter((k) => !graph[k].depth || graph[k].left || graph[k].out.some((o) => o === 'FREE' || (o !== 'self' && !graph[o]))));
  for (let more = true; more;) { more = false; for (const k in graph) if (!free.has(k) && graph[k].out.some((o) => free.has(o))) { free.add(k); more = true; } }
  for (const k in graph) if (!free.has(k)) { cur.path = graph[k].path; await report('trap', 'no way out', graph[k].where, '', true); }
  rec.sec = Math.round((Date.now() - t0) / 1000); db.entries[key] = rec; persist();
  console.log(`${key}: states ${rec.states} clicks ${rec.clicks} left ${rec.left} lost ${rec.lost} ${JSON.stringify(rec.leftWhy)} ${rec.sec}s`);
}

// ---------------------------------------------------------------- run
try {
  await page.goto(url); await page.waitForFunction(() => window.G && G.scene);
  // the opening, played with real clicks, gives the "new" save
  if (SAVES.includes('new') && !db.snaps.new) {
    await load(''); let st = await settle(3000).then(readDialogs);
    for (let i = 0; i < 60 && st.place !== 'ship:bridge'; i++) {
      if (st.controls.some((c) => c.field) && !/#in/.test(st.fine)) { await act({ k: 'fill' }); st = await ev(() => window.__h.state()); }
      const c = st.controls.filter((q) => !q.off && !q.field && !/声音|跳过|返回|重/.test(q.t)), b = c.find((q) => /出发|确定|就是|选择|继续|下一|好/.test(q.t)) || c.find((q) => /新的旅程/.test(q.t)) || c.find((q) => /card/.test(q.c)) || c[0];
      if (b) await act(b); else { await page.mouse.click(480, 300); await settle(2000); } st = await readDialogs();
    }
    if (st.place !== 'ship:bridge') { await page.screenshot({ path: path.join(OUT, 'opening_failed.png') }); throw new Error('the opening did not reach the bridge: ' + st.fine); }
    db.snaps.new = await ev(() => { G.save(); return JSON.stringify(G.S); });
  }
  for (const s of ['mid', 'late']) if (SAVES.includes(s) && !db.snaps[s]) {
    await load(''); await ev(PREP[s]); await ev(PREP.quests, s === 'mid' ? 5 : 99); let snap = await ev(() => JSON.stringify(G.S));
    await load(snap); // let quests, stories and side modules write their first records, as they would have long ago
    for (const go of [`G.go('ship',{room:'bridge'})`, `G.go('world',{planet:'verda',area:'verda_1'})`, `G.go('ship',{room:'lab'})`, `G.go('ship',{room:'bridge'})`]) { await ev(go); for (let i = 0; i < 4; i++) { await settle(3000); await readDialogs(); await page.waitForTimeout(700); } }
    db.snaps[s] = await ev(() => { G.save(); return JSON.stringify(G.S); });
  }
  persist();
  for (const s of SAVES) {
    await load(db.snaps[s]);
    const info = await ev(() => ({ areas: G.allPlanets().filter((p) => G.planetUnlocked(G.PLANETS[p])).flatMap((p) => G.PLANETS[p].areas.map((a) => [p, a.id])), extras: G.extras.map((x) => [x.id, x.label]), lv: G.S.team[0].lv }));
    const es = [{ id: 'title', go: `G.go('title')` }]; if (s === 'new') es.push({ id: 'intro', go: `G.resetSave();G.go('intro')`, noSave: true }, { id: 'title-nosave', noSave: true });
    for (const r of TAB.ROOMS) es.push({ id: 'ship:' + r, go: `G.go('ship',{room:'${r}'})`, hud: r === 'bridge' });
    es.push({ id: 'starmap', go: `G.go('starmap')` });
    for (const [t, i] of [['队伍', 'team'], ['背包', 'bag'], ['图鉴', 'codex'], ['任务', 'quests']]) es.push({ id: 'hud:' + i, go: `G.go('ship',{room:'bridge'})`, pre: [{ t }] });
    for (const [t, i] of [['box', 'lab'], ['shop', 'shop'], ['tower', 'hangar']]) es.push({ id: 'desk:' + t, go: `G.go('ship',{room:'${i}'})`, pre: [{ k: 'cv', id: 'hot:' + t }] });
    for (const [i, l] of info.extras) es.push({ id: 'extra:' + i, go: `G.go('ship',{room:'bridge'})`, pre: [{ t: '更多玩法' }, { t: l }] });
    for (const b in BATTLES) es.push({ id: 'battle:' + b, go: `G.go('ship',{room:'hangar'});${BATTLES[b].replace('LV', Math.max(3, info.lv - 6))}` });
    for (const [p, a] of info.areas) es.push({ id: 'world:' + a, go: `G.go('world',{planet:'${p}',area:'${a}'})` });
    for (const e of es) { const k = s + '/' + e.id; if (!ENTRY.test(k)) continue; if (has('list')) { console.log(k); continue; } if (db.entries[k] && !has('again')) continue; try { await crawl(s, db.snaps[s], e); } catch (x) { console.error('ENTRY FAILED', k, cur.path.join(' > '), x); if (page.isClosed()) throw x; } }
  }
} catch (e) { console.error('CRAWL FAILED', cur.entry, cur.path.join(' > '), e); await page.screenshot({ path: path.join(OUT, 'crash.png') }).catch(() => {}); process.exitCode = 1; }
persist(); await browser.close(); server.close(); if (!has('list')) summary();
