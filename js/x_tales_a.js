// 星萤远征 居民支线 A: six small stories on 翠原星 / 澜海星 / 炽岩星 (two per planet). Load after guardian_young.js / all core files.
//   v1 会走的界石   track footprints → a stubborn little builder → a choice with two endings
//   v2 听潮的树     a riddle answered by the scenery → come back after 澜海星's guardian → a silent night-watch
//   m1 灯差三刻     two timed lamp runs → a boat with nobody in it  (m1b: the reply, delivered on 炽岩星 later)
//   m2 第四个声部   bring creatures to sing, repeat melodies → come back after 炽岩星's guardian → the concert
//   p1 一百年的灶火 catch ember moths → a friendly duel → a stove that keeps cooking
//   p2 九年没开的花 lead a stray creature across the lava valley → come back after 霆云星's guardian → an oasis
// State: G.S.ta_tales[id] = { s: step, ... } (missing = not started). Things in the areas are G.worldExt entries.
(function () {
  'use strict';
  // story rewards (no price: not sold anywhere); registered at once so that a loading save keeps them
  Object.assign(window.G.ITEMS, {
    ta_mosscap: { name: LL('苔锦胶囊', 'Mossweave Capsule'), kind: 'ball', mult: 2.2, desc: LL('织纹用苔线一针一针缝出来的胶囊，收容成功率很高。', 'A capsule Weft sewed stitch by stitch from moss thread. Very good at befriending.') },
    ta_songcap: { name: LL('歌泡胶囊', 'Songbubble Capsule'), kind: 'ball', mult: 4, desc: LL('里面封着四声部的最后一个音。几乎没有星灵会拒绝它。', 'The last note of the four voices is sealed inside. Hardly any Lumen will turn it down.') },
    ta_soup: { name: LL('百年灶汤', 'Century Stove Soup'), kind: 'heal', heal: 220, desc: LL('余烬营地那口老灶熬的热汤。恢复 220 点体力。', 'Hot soup from the old stove in Ember Camp. Restores 220 HP.') },
  });

  // works from any place in index.html: without quests.js / terrain.js yet, the rest waits until the page is parsed
  if (window.G.terrain && window.G.quests.add) init(); else document.addEventListener('DOMContentLoaded', init);

  function init() {
  const G = window.G, TR = G.terrain, TAU = Math.PI * 2, INK = '#1c2142';

  // ------------------------------------------------------------------ state
  const all = () => { if (!G.S.ta_tales || typeof G.S.ta_tales !== 'object') G.S.ta_tales = {}; return G.S.ta_tales; };
  const R = (id) => { const a = all(); if (!a[id] || typeof a[id] !== 'object') a[id] = { s: 0 }; return a[id]; };
  const step = (id) => { const r = G.S.ta_tales && G.S.ta_tales[id]; return (r && r.s) || 0; };
  const beaten = (p) => !!G.S.flags['boss_' + p];
  function go(id, n) { R(id).s = n; G.save(); if (G.quests.evaluate) G.quests.evaluate(); if (G.hud.refresh) G.hud.refresh(); }

  // ------------------------------------------------------------------ small helpers
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* no sound */ } };
  const note = (k) => { try { TR.snd('note', k); } catch (e) { /* no sound */ } };
  const world = () => (G.worldState ? G.worldState() : null);
  const blocked = () => !!(G.ui.isBlocking && G.ui.isBlocking());
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = G.clamp;
  const say = (speaker, lines, onDone) => G.ui.dialog(lines, { speaker, onDone });
  const N = (t) => ({ s: '', t }); // narration line
  const float = (x, y, t, c) => G.fx.text(clamp(x, 150, 810), y, t, c || '#ffe27a');
  function choose(title, text, opts) {
    G.ui.modal({ title, compact: true, closable: false, body: G.ui.el('p', { class: 'ui-confirm-text', text }),
      buttons: opts.map((o) => ({ label: o.label, primary: o.primary, onClick: (close) => { close(); o.go && o.go(); } })) });
  }
  function giveMon(sp, lv, nick, iv) {
    const m = G.makeMon(sp, lv); m.iv = Math.max(m.iv, iv || 24); m.nick = nick || ''; m.hp = G.statsOf(m).hp;
    const where = G.addMon(m); sfx('catch'); G.save(); G.hud.refresh();
    return where === 'box' ? LL('（队伍已满，它被送到了萤火号的研究室）', ' (Your team is full, so it was sent to the lab on the Firefly.)') : LL('（它加入了队伍）', ' (It joined your team.)');
  }
  const hasEl = (m, el) => G.SPECIES[m.sp] && G.SPECIES[m.sp].el.includes(el);
  function inWorld(area) { const w = world(); return w && w.area.id === area && G.sceneName === 'world' ? w : null; }
  // after a battle: run fn once the player stands in the area again (not when the team was carried home)
  const after = (area, fn) => setTimeout(() => { if (inWorld(area)) fn(); }, 60);
  const teamTop = () => { const l = G.S.team.map((m) => m.lv).sort((a, b) => b - a).slice(0, 3); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 1; };
  const stageAt = (sp, lv) => { while (G.SPECIES[sp].evo && lv >= G.SPECIES[sp].evo.lv) sp = G.SPECIES[sp].evo.to; return sp; };

  // ------------------------------------------------------------------ drawing kit (ink outlines, light from the upper left)
  const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0.01, r), 0, TAU); };
  const ell = (c, x, y, a, b, q) => { c.beginPath(); c.ellipse(x, y, Math.max(0.01, a), Math.max(0.01, b), q || 0, 0, TAU); };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const lin = (c, x0, y0, x1, y1, a, b, m) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); if (m) g.addColorStop(0.5, m); g.addColorStop(1, b); return g; };
  const ink = (c, fill, w, s) => { c.fillStyle = fill; c.fill(); c.lineWidth = w || 1.3; c.strokeStyle = s || INK; c.stroke(); };
  const path = (c, p, close) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) c.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); if (close !== false) c.closePath(); };
  const poly = (c, p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) (i ? c.lineTo : c.moveTo).call(c, p[i], p[i + 1]); c.closePath(); };
  const line = (c, x0, y0, x1, y1, col, w) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${clamp(a, 0, 1)})`; };
  function glow(c, x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(0.4, rgba(col, a * 0.45)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; circ(c, x, y, r); c.fill(); }
  function pool(c, x, y, rx, ry, col, a) { c.save(); c.translate(x, y); c.scale(1, ry / rx); glow(c, 0, 0, rx, col, a); c.restore(); }
  const shade = (c, x, y, rx, ry) => { c.fillStyle = 'rgba(8,10,30,0.3)'; ell(c, x, y, rx, ry); c.fill(); };
  function limb(c, p, w, col) { c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.strokeStyle = INK; c.lineWidth = w + 2.4; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
  const art = (fn) => (x, y) => (c, t, hov) => { c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round'; fn(c, t + x * 0.013, hov); c.restore(); };

  // a person about 62 px tall. P: colours + optional back / mid / front / hat drawing functions (c, T, headY)
  function person(P) {
    return art((c, T) => {
      const br = Math.sin(T * 1.8) * 0.5, k = P.w || 1, top = P.h || -40, hy = top - 9.6;
      shade(c, 0, 0, 14 * k, 4);
      if (P.back) P.back(c, T, hy);
      for (const s of [-1, 1]) {
        rr(c, s * 3.6 * k - 2.6, -19, 5.2, 16, 2.2); ink(c, P.pants || '#3c4168', 1.2);
        path(c, [s * 4.4 * k - 4, 0, s * 4.4 * k - 4, -5, s * 4.4 * k, -5, s * 4.4 * k + 4, -5, s * 4.4 * k + 4, 0]); ink(c, P.shoe || '#5a3b2c', 1.2);
      }
      c.translate(0, br * 0.5);
      const hem = P.hem || -14, f = (P.flare || 11) * k;
      path(c, [-8 * k, top, 0, top - 2.4, 8 * k, top, 11.4 * k, top + 2, 11 * k, top + 11, f, hem - 6, f, hem, 0, hem + 3.4, -f, hem, -f, hem - 6, -11 * k, top + 11, -11.4 * k, top + 2, -8 * k, top]);
      ink(c, lin(c, -11 * k, top, 12 * k, hem, P.c1, P.c2), 1.4);
      if (P.mid) P.mid(c, T, top, hem);
      const L = P.armL || [-8.6 * k, top + 3, -11.4 * k, top + 10, -10 * k, top + 17], A = P.armR || [8.6 * k, top + 3, 11.4 * k, top + 10, 10 * k, top + 17];
      for (const a of [L, A]) { limb(c, a, 4.6, P.sleeve || P.c1); circ(c, a[a.length - 2], a[a.length - 1], 2.3); ink(c, P.skin, 1.1); }
      if (P.front) P.front(c, T, hy);
      // head
      if (P.hairBack) { c.save(); P.hairBack(c, T, hy); c.restore(); }
      circ(c, -9.6, hy + 1.4, 2.1); ink(c, P.skin, 1); circ(c, 9.6, hy + 1.4, 2.1); ink(c, P.skin, 1);
      circ(c, 0, hy, 9.8);
      const g = c.createRadialGradient(-4, hy - 4.4, 0.8, 0, hy, 10.2); g.addColorStop(0, '#fff2e4'); g.addColorStop(0.5, P.skin); g.addColorStop(1, P.skinD || '#d99a76'); ink(c, g, 1.4);
      if (P.fringe !== 0) {
        path(c, [-10.3, hy + 1, -11.6, hy - 10.6, 0.6, hy - 10.8, 11, hy - 10.4, 10.3, hy + 1, 8.4, hy - 4.4, 4.6, hy - 4.8, 1, hy - 2.6, -2, hy - 5.6, -6, hy - 3.4, -10.3, hy + 1]);
        ink(c, lin(c, -9, hy - 11, 8, hy, P.hairL || P.hair, P.hair), 1.2);
      }
      const blink = T % 4.1 < 0.13;
      for (const s of [-1, 1]) {
        if (blink || P.eyes === 'shut') { c.beginPath(); c.arc(s * 3.6, hy + 0.6, 1.7, 0.1 * Math.PI, 0.9 * Math.PI); c.strokeStyle = '#271d3c'; c.lineWidth = 1.15; c.stroke(); } else {
          ell(c, s * 3.6, hy + 1, 1.3, 1.8); c.fillStyle = '#271d3c'; c.fill(); circ(c, s * 3.6 - 0.5, hy + 0.2, 0.6); c.fillStyle = '#fff'; c.fill();
        }
        ell(c, s * 6, hy + 4, 1.9, 1); c.fillStyle = 'rgba(255,105,120,0.3)'; c.fill();
        line(c, s * 2.2, hy - 2.6 + (P.brow || 0) * 0.6, s * 5.4, hy - 2.6 - (P.brow || 0) * 0.6, P.browC || P.hair, 1);
      }
      if (!P.beard) { c.beginPath(); c.arc(0, hy + 4.2, 1.5, 0.15 * Math.PI, 0.85 * Math.PI); c.strokeStyle = '#a04a4a'; c.lineWidth = 0.9; c.stroke(); } else P.beard(c, T, hy);
      if (P.hat) P.hat(c, T, hy);
    });
  }

  const WHO = {
    // 织纹: maps stitched on moss cloth; long braids, a shawl with embroidered paths
    zhiwen: person({ skin: '#f7d2b4', hair: '#5f3b2a', hairL: '#8f5f40', c1: '#f3ead2', c2: '#c5b48c', hem: -11, flare: 13, sleeve: '#7fa05a', pants: '#4f6a3e',
      mid(c, T, top, hem) { c.setLineDash([2.4, 1.8]); c.strokeStyle = '#4c8a4a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-9, hem - 3); c.quadraticCurveTo(-2, hem - 13, 3, hem - 7); c.quadraticCurveTo(7, hem - 3, 9, hem - 14); c.stroke(); c.setLineDash([]); c.fillStyle = '#d8573f'; circ(c, 9, hem - 14, 1.3); c.fill(); c.fillStyle = '#3f8fb0'; circ(c, -9, hem - 3, 1.2); c.fill(); rr(c, -5, top - 2, 10, 4, 2); ink(c, '#7fa05a', 1); },
      armR: [8.6, -37, 12.6, -31, 11, -25],
      front(c, T) { const q = Math.sin(T * 2.6) * 1.6; rr(c, 6, -30, 17, 12, 1.5); ink(c, '#8fbf6a', 1.1); c.setLineDash([2, 1.6]); c.strokeStyle = '#fff7d6'; c.lineWidth = 1; c.beginPath(); c.moveTo(8, -21); c.quadraticCurveTo(13, -29, 21, -24); c.stroke(); c.setLineDash([]); line(c, 15, -27, 19 + q, -35 + q, INK, 1.6); line(c, 15, -27, 19 + q, -35 + q, '#f4f8ff', 0.7); },
      hairBack(c, T, hy) { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { ell(c, s * (9.6 + i * 0.5) + Math.sin(T * 1.3 + i * 0.5) * 0.5, hy + 5 + i * 4, 3 - i * 0.22, 2.7); ink(c, i % 2 ? '#8f5f40' : '#6f4630', 1); } for (const s of [-1, 1]) { circ(c, s * 11.8, hy + 24.5, 1.8); ink(c, '#d8573f', 0.9); } },
      hat(c, T, hy) { c.beginPath(); c.arc(0, hy, 10.6, Math.PI * 1.13, Math.PI * 1.87); c.strokeStyle = INK; c.lineWidth = 4.4; c.stroke(); c.strokeStyle = '#7fa05a'; c.lineWidth = 2.6; c.stroke(); } }),
    // 阿檐: lives under the big mushroom and listens to wood through a long horn
    ayan: person({ skin: '#f3c8a6', hair: '#c9c2b0', hairL: '#efe9da', c1: '#7a5aa6', c2: '#46336e', hem: -9, flare: 12, sleeve: '#8f6cc0', pants: '#5a4a3c', eyes: 'shut',
      mid(c, T, top, hem) { for (const p of [[-6, -20], [4, -26], [6, -15], [-2, -13]]) { ell(c, p[0], p[1], 2, 1.5); c.fillStyle = 'rgba(255,240,214,0.75)'; c.fill(); } line(c, 0, top + 1, 0, hem + 1, 'rgba(20,14,50,0.45)', 1); },
      armR: [8.4, -37, 14.6, -40, 14.4, -47],
      front() {},
      hat(c, T, hy) {
        path(c, [-14, hy - 4.6, -13, hy - 15, 0, hy - 16, 13, hy - 15, 14, hy - 4.6, 0, hy - 8.6, -14, hy - 4.6]); ink(c, lin(c, -10, hy - 16, 10, hy - 4, '#b08ae0', '#5f4496'), 1.4);
        for (const p of [[-7, -10, 1.8], [1, -13, 2.1], [8, -9, 1.5]]) { ell(c, p[0], hy + p[1], p[2], p[2] * 0.75); c.fillStyle = '#fff1dc'; c.fill(); }
        path(c, [10.6, hy + 0.6, 18, hy + 1, 24, hy - 10, 30, hy - 5, 31, hy + 1, 21, hy + 4.6, 10.8, hy + 3.4]); ink(c, lin(c, 11, hy, 30, hy - 4, '#e0b070', '#8a5a30'), 1.2); ell(c, 27.6, hy - 4.6, 3, 6.4, -0.55); ink(c, '#3a2418', 1.1);
        const q = (T * 0.5) % 1; c.strokeStyle = `rgba(255,240,180,${0.7 * (1 - q)})`; c.lineWidth = 1.2; c.beginPath(); c.arc(30, hy - 6, 4 + q * 12, -1.1, 0.5); c.stroke();
      } }),
    // 汀兰: the lamp runner; oilskin, one bandaged ankle, a jelly lamp on a pole
    tinglan: person({ skin: '#eebd94', hair: '#13636c', hairL: '#2fa3a0', c1: '#2d4a86', c2: '#1b2c5a', hem: -17, flare: 10.4, sleeve: '#35579a', pants: '#e9e2d0', shoe: '#e2703a',
      mid(c, T, top, hem) { line(c, -10, hem - 1.6, 10, hem - 1.6, '#ff9a4a', 2); line(c, 0, top + 1, 0, hem - 3, '#ff9a4a', 1.2); path(c, [-7, top - 1, 0, top + 5, 7, top - 1, 0, top - 4, -7, top - 1]); ink(c, '#ff9a4a', 1); for (let i = 0; i < 3; i++) line(c, -6.4, -9 + i * 2, -1, -8 + i * 2, '#ffffff', 1.3); },
      armR: [8.6, -37, 13, -34, 15, -29],
      front(c, T) { line(c, 15, -4, 15, -66, INK, 3.6); line(c, 15, -4, 15, -66, '#b98a56', 1.8); const s = Math.sin(T * 2) * 1.4; line(c, 15, -65, 23 + s, -61, INK, 1.4); jelly(c, 23 + s, -52, 0.62, T, 1); },
      hairBack(c, T, hy) { path(c, [-10, hy, -14, hy + 7, -10, hy + 9, 0, hy + 12, 10, hy + 9, 14, hy + 6, 10, hy]); ink(c, '#13636c', 1.2); } }),
    // 螺叔: retired diver, brass collar, the helmet under his arm
    luoshu: person({ w: 1.12, skin: '#e0a880', skinD: '#b87450', hair: '#cfd6dc', c1: '#a8483c', c2: '#6c2830', hem: -13, flare: 11, sleeve: '#b8564a', pants: '#54604a', shoe: '#8a6a34', fringe: 0, browC: '#eef2f5',
      mid(c, T, top) { ell(c, 0, top + 0.6, 11, 4.2); ink(c, lin(c, -10, top, 10, top, '#ffe6a0', '#a8701e'), 1.3); for (const x of [-7, 0, 7]) { circ(c, x, top + 2.6 - Math.abs(x) * 0.14, 1); ink(c, '#fff4c8', 0.7); } for (let i = 0; i < 3; i++) line(c, -10, top + 9 + i * 5, 10, top + 9 + i * 5, 'rgba(255,220,190,0.28)', 1.2); },
      armR: [9.8, -37, 15, -31, 13, -22],
      front(c) { circ(c, 16.6, -21, 9.4); ink(c, lin(c, 9, -30, 25, -12, '#ffe08a', '#9a601c'), 1.4); circ(c, 18, -20.6, 5.2); ink(c, '#5b3a14', 1.1); circ(c, 18, -20.6, 4); ink(c, lin(c, 14, -25, 22, -16, '#b8f4ff', '#1f6a94'), 0.8); line(c, 15, -23, 17, -25, 'rgba(255,255,255,0.9)', 1.3); rr(c, 13, -32, 6, 3, 1); ink(c, '#c98a2c', 1); },
      beard(c, T, hy) { path(c, [-9.4, hy + 1, -10, hy + 13, 0, hy + 15.6, 10, hy + 13, 9.4, hy + 1, 5, hy + 4.6, 0, hy + 3.2, -5, hy + 4.6, -9.4, hy + 1]); ink(c, lin(c, 0, hy, 0, hy + 15, '#ffffff', '#b8c4d0'), 1.2); },
      hat(c, T, hy) { path(c, [-9.8, hy - 3.4, -9.6, hy - 13, 0, hy - 13, 9.6, hy - 13, 9.8, hy - 3.4, 0, hy - 6.6, -9.8, hy - 3.4]); ink(c, '#2f5f7a', 1.3); path(c, [-10.6, hy - 2.6, 0, hy - 6.4, 10.6, hy - 2.6, 10.8, hy - 5, 10, hy - 6, 0, hy - 9.6, -10, hy - 6]); ink(c, '#46849f', 1.1); } }),
    // 椒娘: camp cook, broad, headscarf, a ladle that has seen things
    jiaoniang: person({ w: 1.3, h: -37, skin: '#eab48a', hair: '#3a2430', hairL: '#5e3a46', c1: '#c7502f', c2: '#8a2c24', hem: -9, flare: 11.6, sleeve: '#d8683e', pants: '#4a3236',
      mid(c, T, top, hem) { path(c, [-8, top + 9, 0, top + 12, 8, top + 9, 11, hem - 6, 11, hem + 1, 0, hem + 4, -11, hem + 1, -11, hem - 6, -8, top + 9]); ink(c, lin(c, 0, top, 0, hem, '#fff4e0', '#d8bf98'), 1.2); rr(c, -4.6, top + 15, 9.2, 6, 1.6); c.strokeStyle = 'rgba(120,80,50,0.6)'; c.lineWidth = 1; c.stroke(); circ(c, 6.6, hem - 2, 1.6); c.fillStyle = 'rgba(180,90,40,0.45)'; c.fill(); },
      armR: [11, -33, 16.6, -30, 17, -37],
      front(c, T) { c.save(); c.translate(17, -37); c.rotate(0.25 + Math.sin(T * 2.2) * 0.1); line(c, 0, 5, 0, -17, INK, 3.4); line(c, 0, 5, 0, -17, '#c9d2dc', 1.7); path(c, [-5.4, -20, -5, -14, 0, -14, 5, -14, 5.4, -20]); ink(c, '#aab6c4', 1.2); c.restore(); },
      hat(c, T, hy) { path(c, [-10.6, hy - 2, -12, hy - 13, 0, hy - 13.4, 12, hy - 13, 10.6, hy - 2, 0, hy - 7.6, -10.6, hy - 2]); ink(c, lin(c, -8, hy - 13, 8, hy - 2, '#ffd36a', '#d08a2a'), 1.3); for (const x of [-6, 0, 6]) { circ(c, x, hy - 9.4 + Math.abs(x) * 0.2, 1.1); c.fillStyle = '#b8402a'; c.fill(); } path(c, [10, hy - 3, 17, hy - 4, 16, hy + 2, 12, hy + 2, 10, hy - 1]); ink(c, '#e0a040', 1.1); } }),
    // 绯砾: captain of the fire patrol; ash-white tail of hair, charred coat, the daughter flame in her lantern
    feili: person({ skin: '#d99a72', skinD: '#a8623e', hair: '#d6d2da', hairL: '#ffffff', browC: '#8a8492', brow: -1, c1: '#3a2f3e', c2: '#1c1622', hem: -8, flare: 13, sleeve: '#4a3c4c', pants: '#2c2430', shoe: '#7a2a22',
      back(c, T, hy) { path(c, [6, hy - 6, 20, hy - 8, 18 + Math.sin(T * 1.6) * 2, hy + 8, 17, hy + 20, 12, hy + 24, 13, hy + 8, 5, hy + 2]); ink(c, lin(c, 8, hy, 16, hy + 20, '#ffffff', '#f0703c'), 1.2); },
      mid(c, T, top, hem) { path(c, [-3, top, -1, top + 14, -5, hem + 1, 0, hem + 3, 5, hem + 1, 1, top + 14, 3, top], true); ink(c, '#c23a2c', 1); line(c, -11, top + 13, 11, top + 13, '#e8a03a', 2.2); rr(c, -2.4, top + 11.4, 4.8, 3.6, 0.8); ink(c, '#ffe08a', 0.8); for (let i = 0; i < 6; i++) { circ(c, -12 + i * 4.8, hem - 0.4 + Math.abs(i - 2.5) * -0.3, 0.9); c.fillStyle = Math.sin(T * 3 + i * 2) > 0 ? '#ffb45a' : '#a8402a'; c.fill(); } },
      armR: [8.6, -37, 14, -33, 17, -29],
      front(c, T) { lantern(c, 17, -28, T, step('p1') >= 4 ? 0.25 : 1); } }),
    // 砂茉: nine years of planting on a planet of cinders
    shamo: person({ skin: '#f6cda8', hair: '#a8552e', hairL: '#d88a4a', c1: '#dcc79a', c2: '#a08256', hem: -14, flare: 10.6, sleeve: '#efe0bc', pants: '#6a7a54', shoe: '#6a4a34',
      mid(c, T, top, hem) { rr(c, -7.4, top + 8, 14.8, 13, 2); ink(c, '#7f9a5c', 1.1); line(c, -5.6, top + 9, -7, top, '#5f7a44', 2); line(c, 5.6, top + 9, 7, top, '#5f7a44', 2); rr(c, -3.6, top + 12, 7.2, 5, 1); ink(c, '#94b06c', 0.8); line(c, -1, top + 12, -2.4, top + 7, '#e7b04a', 1.2); line(c, 1.4, top + 12, 2, top + 8, '#8fd06a', 1.2); },
      armR: [8.6, -37, 13.6, -31, 14, -25],
      front(c, T) { rr(c, 11, -26, 12, 9.6, 2); ink(c, lin(c, 11, -26, 23, -16, '#9fd8d0', '#3a8a88'), 1.2); line(c, 23, -20, 29, -26, INK, 3.4); line(c, 23, -20, 29, -26, '#6fb8b0', 1.6); c.beginPath(); c.arc(16, -26, 4, Math.PI, 0); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); const q = (T * 0.8) % 1; if (q < 0.7) { circ(c, 30, -25 + q * 26, 1.1); c.fillStyle = `rgba(150,230,255,${0.9 - q})`; c.fill(); } },
      hairBack(c, T, hy) { path(c, [-9, hy, -14, hy + 10, -9, hy + 13, 0, hy + 10, 9, hy + 13, 14, hy + 10, 9, hy]); ink(c, '#a8552e', 1.2); },
      hat(c, T, hy) { ell(c, 0, hy - 5.6, 18, 4.8, -0.04); ink(c, lin(c, -16, hy - 9, 16, hy - 2, '#fbeec4', '#c09a58'), 1.3); path(c, [-9, hy - 6.4, -8.6, hy - 16, 0, hy - 16.4, 8.6, hy - 16, 9, hy - 6.4, 0, hy - 4, -9, hy - 6.4]); ink(c, lin(c, -8, hy - 16, 8, hy - 5, '#fff4d0', '#cfaa66'), 1.3); c.beginPath(); c.moveTo(-9, hy - 7.4); c.quadraticCurveTo(0, hy - 4.8, 9, hy - 7.4); c.strokeStyle = '#c8543a'; c.lineWidth = 2.2; c.stroke(); } }),
    // 汀舟: 汀兰's brother, tends the fire tower on 炽岩星
    tingzhou: person({ skin: '#e2a878', hair: '#13636c', hairL: '#2fa3a0', c1: '#cdd6de', c2: '#8794a4', hem: -17, flare: 10.4, sleeve: '#e4eaf0', pants: '#7a4a34', shoe: '#33283a',
      mid(c, T, top, hem) { rr(c, -7, top + 8, 14, hem - top - 6, 2); ink(c, '#8a5438', 1.1); line(c, -5, top + 9, -6.4, top, '#8a5438', 2.2); line(c, 5, top + 9, 6.4, top, '#8a5438', 2.2); circ(c, 0, top + 14, 2); ink(c, '#ffd36a', 0.8); },
      armR: [8.6, -37, 13.4, -32, 14, -26],
      front(c) { c.save(); c.translate(14, -26); c.rotate(0.5); line(c, 0, 8, 0, -11, INK, 4); line(c, 0, 8, 0, -11, '#a8b6c8', 2.2); c.beginPath(); c.arc(0, -14, 4, 2.2, 7.2); c.strokeStyle = INK; c.lineWidth = 4.2; c.stroke(); c.strokeStyle = '#a8b6c8'; c.lineWidth = 2.2; c.stroke(); c.restore(); },
      hat(c, T, hy) { c.beginPath(); c.arc(0, hy, 10.4, Math.PI * 1.1, Math.PI * 1.9); c.strokeStyle = INK; c.lineWidth = 4.6; c.stroke(); c.strokeStyle = '#ff9a4a'; c.lineWidth = 2.8; c.stroke(); } }),
  };

  // ---- objects
  function jelly(c, x, y, s, T, on) { // a lamp jelly in a glass bell
    c.save(); c.translate(x, y); c.scale(s, s);
    if (on) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, 34, '#6fe0ff', 0.55 + 0.12 * Math.sin(T * 3)); c.restore(); }
    rr(c, -9, -11, 18, 22, 8); c.fillStyle = on ? 'rgba(200,248,255,0.4)' : 'rgba(150,170,190,0.35)'; c.fill();
    const p = Math.sin(T * 2.4) * 1.2;
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 3, 0); c.quadraticCurveTo(i * 3 + Math.sin(T * 3 + i) * 2, 4, i * 3.4, 8); c.strokeStyle = on ? '#e6fdff' : '#8898a8'; c.lineWidth = 1.2; c.stroke(); }
    path(c, [-6 - p * 0.4, 0, -6, -8 + p * 0.4, 0, -8 + p * 0.4, 6, -8 + p * 0.4, 6 + p * 0.4, 0, 0, 2.6, -6 - p * 0.4, 0]); c.fillStyle = on ? '#fdf6c8' : '#6f8092'; c.fill();
    rr(c, -9, -11, 18, 22, 8); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke(); line(c, -5.6, -6, -5.6, 2, 'rgba(255,255,255,0.8)', 1.4); rr(c, -7, -14, 14, 4, 1.6); ink(c, '#c89a5a', 1.4); rr(c, -7, 10, 14, 3.4, 1.4); ink(c, '#c89a5a', 1.4);
    c.restore();
  }
  function lantern(c, x, y, T, k) { // carried flame, blue at the heart
    line(c, x, y, x, y + 4, INK, 1.6); rr(c, x - 5.6, y + 4, 11.2, 14, 2.4); c.fillStyle = 'rgba(40,20,20,0.75)'; c.fill();
    if (k > 0) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y + 11, 22 * k, '#ff9a3c', 0.6); c.restore(); flame(c, x, y + 16, 0.42 * (0.5 + k / 2), T); }
    rr(c, x - 5.6, y + 4, 11.2, 14, 2.4); c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke(); rr(c, x - 7, y + 2.4, 14, 3, 1); ink(c, '#a8702c', 1); rr(c, x - 7, y + 17, 14, 3, 1); ink(c, '#a8702c', 1);
  }
  function flame(c, x, y, s, T) {
    c.save(); c.translate(x, y); c.scale(s, s);
    for (const [w, h, col] of [[11, 27, '#ff6a2a'], [7.6, 19, '#ffb63c'], [4.4, 11, '#fff2b0'], [2.6, 5, '#7ad0ff']]) { const q = Math.sin(T * 9 + h) * w * 0.28; path(c, [-w, -2, -w, -h * 0.6, q, -h, w, -h * 0.5, w, -2, 0, 3, -w, -2]); c.fillStyle = col; c.fill(); }
    c.restore();
  }
  // 界石: a waist-high waystone with one carved leaf-vein
  function stone(c, s, T, lit) {
    c.save(); c.scale(s, s); shade(c, 0, 0, 13, 3.6);
    path(c, [-10, 0, -12, -16, -7, -25, -2, -31, 4, -29, 11, -24, 10, 0, 0, 3, -10, 0]); ink(c, lin(c, -10, -28, 11, 0, '#dfe6d6', '#6b7a6c', '#a9b7a4'), 1.5);
    path(c, [-7, -25, -2, -31, 4, -29, 9, -27, 9.4, -21, 4, -24, 0, -20, -4, -23, -8.6, -18, -9, -22, -7, -25]); ink(c, '#6fb84f', 1);
    c.strokeStyle = lit ? '#fff2a0' : '#4d5d50'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -4); c.lineTo(0, -17); for (const k of [-7, -11, -15]) { c.moveTo(0, k); c.lineTo(-4, k - 3); c.moveTo(0, k); c.lineTo(4, k - 3); } c.stroke();
    if (lit) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, -11, 14, '#ffe88a', 0.35 + 0.2 * Math.sin(T * 3)); c.restore(); }
    c.restore();
  }
  const O = {
    socket: art((c, T) => { ell(c, 0, -1, 17, 6); ink(c, '#4a3a26', 1.5, '#2c2416'); ell(c, 1, 0.6, 12, 3.6); c.fillStyle = '#2a2014'; c.fill(); for (const p of [[-19, 2, 3], [17, 3, 3.6], [-12, 5, 2.4], [9, -7, 2.6]]) { ell(c, p[0], p[1], p[2], p[2] * 0.7); ink(c, '#8a7048', 1); } c.setLineDash([5, 4]); line(c, 16, 0, 40, -4, 'rgba(60,44,24,0.7)', 5); c.setLineDash([]); c.save(); c.globalCompositeOperation = 'lighter'; pool(c, 0, -2, 26, 9, '#fff0a0', 0.22 + 0.12 * Math.sin(T * 3)); c.restore(); }),
    nest: art((c, T) => { ell(c, 0, 0, 50, 15); ink(c, '#54783c', 1.4, '#2c4426'); ell(c, 0, 1, 42, 11); c.fillStyle = '#7fae52'; c.fill(); for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.3 + (i % 5) * 0.16; line(c, Math.cos(a) * 42 * r, Math.sin(a) * 11 * r + 2, Math.cos(a) * 42 * r + Math.sin(T + i), Math.sin(a) * 11 * r - 4, i % 2 ? '#a8d86a' : '#5c8f40', 1.6); } }),
    lamp: (on, soon) => art((c, T) => { shade(c, 0, 0, 9, 3); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-3, -30, 1, -56); c.quadraticCurveTo(4, -64, 11, -60); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#b98a56'; c.lineWidth = 2.8; c.stroke(); for (const p of [[-6, 0, 4], [5, 1, 3.4]]) { ell(c, p[0], p[1], p[2], p[2] * 0.7); ink(c, '#cfd8dc', 1.1); } line(c, 11, -60, 11, -55, INK, 1.4); jelly(c, 11, -43, 0.86, T, on && !(soon && Math.sin(T * 16) > 0.2)); }),
    boat: art((c, T, hov) => { const r = Math.sin(T * 1.4) * 0.03; c.rotate(r); ell(c, 0, 2, 46, 8); c.fillStyle = 'rgba(20,60,90,0.35)'; c.fill(); path(c, [-44, -17, -34, 4, 0, 5, 36, 4, 48, -21, 26, -11, 0, -11, -26, -11, -44, -17]); ink(c, lin(c, 0, -20, 0, 5, '#5fd0c4', '#1f6a78'), 1.6); path(c, [-44, -17, -20, -9, 0, -10, 26, -10, 48, -21, 26, -4.6, 0, -4.6, -24, -4.6, -44, -17]); ink(c, '#f3e2b8', 1.1); line(c, -34, -4, 38, -5, 'rgba(255,255,255,0.35)', 1.4); line(c, 22, -10, 22, -36, INK, 3.4); line(c, 22, -10, 22, -36, '#b98a56', 1.8); jelly(c, 22, -44, 0.6, T, 0); c.fillStyle = '#fff6da'; c.font = '700 8px "Noto Sans SC", sans-serif'; c.textAlign = 'center'; c.fillText(LL('兰舟', 'Orla Rowe'), -14, 0); path(c, [-44, -15, -58, -8, -60, 4], false); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.strokeStyle = '#d8c090'; c.lineWidth = 1.5; c.stroke(); if (hov) { c.globalCompositeOperation = 'lighter'; glow(c, 0, -10, 50, '#fff0b0', 0.2); } }),
    shell: (k, lit, dead) => art((c, T) => { // a horn shell on a driftwood stand, one colour per voice
      const col = [['#ffe9b8', '#e0a24a'], ['#c8f2ff', '#3f94cc'], ['#dcf5b8', '#5c9a44'], ['#ffd0b0', '#d8502c']][k]; shade(c, 0, 0, 13, 3.6);
      line(c, -7, 0, 0, -12, INK, 4.6); line(c, 7, 0, 0, -12, INK, 4.6); line(c, -7, 0, 0, -12, '#a88560', 2.4); line(c, 7, 0, 0, -12, '#a88560', 2.4);
      if (lit) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, -22, 42, col[0], 0.9); c.restore(); }
      c.translate(0, -22); c.rotate(-0.35 + (lit ? Math.sin(T * 30) * 0.05 : 0)); c.globalAlpha *= dead ? 0.55 : 1;
      path(c, [-13, 3, -14, -9, 0, -10, 10, -11, 19, -17, 16, -2, 8, 6, -2, 11, -13, 3]); ink(c, lin(c, -12, -9, 14, 8, dead ? '#b8bcc4' : col[0], dead ? '#6f7480' : col[1]), 1.5);
      for (const q of [[2, -10, 6, 0, 4, 8], [8, -11, 11, -4, 9, 5], [13, -14, 15, -8, 13, -1]]) { c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[2], q[3], q[4], q[5]); c.strokeStyle = 'rgba(60,40,60,0.4)'; c.lineWidth = 1.2; c.stroke(); }
      ell(c, -8, 0.6, 5, 7, 0.3); ink(c, dead ? '#4a4c56' : '#7a3a4a', 1.2);
      if (lit) for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-9, 0, 10 + i * 6 + (T * 30) % 6, Math.PI * 0.8, Math.PI * 1.25); c.strokeStyle = `rgba(255,255,255,${0.8 - i * 0.24})`; c.lineWidth = 1.8; c.stroke(); } }),
    conch: art((c, T) => { shade(c, 0, 0, 14, 4); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, -14, 40, '#7fe6ff', 0.45 + 0.2 * Math.sin(T * 2.4)); c.restore(); path(c, [-14, 0, -18, -14, -4, -20, 4, -26, 14, -32, 12, -16, 14, -6, 8, 4, -14, 0]); ink(c, lin(c, -14, -28, 14, 0, '#fdf4ff', '#7a6cc8', '#b8d4f8'), 1.6); for (const q of [[-2, -20, 4, -10, 2, 1], [6, -25, 10, -15, 9, -4]]) { c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[2], q[3], q[4], q[5]); c.strokeStyle = 'rgba(70,60,130,0.5)'; c.lineWidth = 1.3; c.stroke(); } ell(c, -8, -5, 5, 5.6, 0.4); ink(c, '#2c3f8a', 1.2); }),
    pot: (lit) => art((c, T) => { // the camp stove: a ring of black stones and one big pot
      shade(c, 0, 2, 27, 6); if (lit) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, -10, 60, '#ff9a3c', 0.5 + 0.1 * Math.sin(T * 8)); c.restore(); }
      for (const p of [[-18, -5, 7], [18, -5, 7], [-9, -9, 6], [9, -9, 6]]) { ell(c, p[0], p[1], p[2], p[2] * 0.8); ink(c, '#4a3c46', 1.3); }
      if (lit) { flame(c, -8, -2, 0.62, T); flame(c, 7, -2, 0.7, T + 1); flame(c, 0, 0, 0.85, T + 2); } else { for (const p of [[-7, -3], [0, -1], [6, -4]]) { ell(c, p[0], p[1], 5, 2.6); c.fillStyle = '#8a828a'; c.fill(); } line(c, -10, -1, 8, -6, INK, 4); line(c, -10, -1, 8, -6, '#3a2a28', 2.4); }
      path(c, [-20, -36, -23, -14, 0, -13, 23, -14, 20, -36]); ink(c, lin(c, -20, -36, 20, -14, '#7a7488', '#2a2434', '#4a4458'), 1.6); ell(c, 0, -36, 21, 5.4); ink(c, '#8c8698', 1.4); ell(c, 0, -35.4, 17, 3.8); ink(c, lit ? '#e08a3a' : '#2a2228', 1);
      if (lit) { for (let i = 0; i < 3; i++) { circ(c, -8 + i * 8, -36 + Math.sin(T * 5 + i * 2), 1.7); c.fillStyle = '#ffd89a'; c.fill(); } for (let i = 0; i < 4; i++) { const q = (T * 0.35 + i / 4) % 1; c.fillStyle = `rgba(255,246,230,${0.3 * (1 - q)})`; circ(c, Math.sin(T + i * 2) * 8, -42 - q * 40, 5 + q * 9); c.fill(); } }
      for (const p of [[-20, 1, 6], [-7, 3, 6], [7, 3, 6.4], [20, 1, 6]]) { ell(c, p[0], p[1], p[2], p[2] * 0.72); ink(c, lin(c, 0, p[1] - 4, 0, p[1] + 4, '#76636c', '#3a2c36'), 1.3); } }),
    moth: art((c, T) => { const h = -30 + Math.sin(T * 2.2) * 6; shade(c, 0, 0, 7, 2.2); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, h, 30, '#ff9a3c', 0.6); c.restore(); const f = 0.45 + 0.55 * Math.abs(Math.sin(T * 9)); for (const s of [-1, 1]) { c.save(); c.translate(0, h); c.scale(s * f, 1); path(c, [0, 0, 6, -14, 16, -12, 20, -5, 10, 0, 16, 4, 11, 10, 4, 10, 0, 2]); ink(c, lin(c, 0, -12, 16, 8, '#fff0b0', '#e8482a', '#ffa03c'), 1.2); circ(c, 11, -7, 2); c.fillStyle = '#5a1f2a'; c.fill(); c.restore(); } ell(c, 0, h, 2.4, 6); ink(c, '#4a2a34', 1); line(c, -1, h - 5, -5, h - 11, INK, 1); line(c, 1, h - 5, 5, h - 11, INK, 1); }),
    bed: (n) => art((c, T) => { // the seed bed: n = 0 bare ash, 1 the sleeper's hollow, 2 the oasis
      if (n === 2) return;
      ell(c, 0, 0, 30, 9); ink(c, '#4a3436', 1.4); ell(c, 0, -1, 25, 6.4); c.fillStyle = '#6a4c48'; c.fill();
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; ell(c, Math.cos(a) * 29, Math.sin(a) * 8.6, 4.4, 3.2); ink(c, '#8a7478', 1); }
      for (let i = 0; i < 9; i++) { const x = -20 + i * 5, y = -2 + (i % 3) * 2; line(c, x, y, x, y - 6, '#c8b48a', 1.2); poly(c, [x, y - 9, x + 7, y - 7.6, x, y - 5]); c.fillStyle = i % 2 ? '#e8d8b0' : '#c9b488'; c.fill(); }
      if (n === 1) { const g = 0.5 + 0.5 * Math.sin(T * 1.2); ell(c, 0, -3, 12, 5); ink(c, '#5c8f40', 1.1); for (const s of [-1, 1]) { path(c, [0, -6, s * 3, -14, s * 10, -14 - g, s * 8, -7, 0, -6]); ink(c, '#a8e06a', 1); } } }),
    bud: (k, col) => art((c, T) => { shade(c, 0, 0, 6, 2); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-2, -8, 0, -15); c.strokeStyle = INK; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = '#6fb84f'; c.lineWidth = 1.8; c.stroke(); if (k > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, -17, 26 * k, col, 0.6 * k); c.restore(); } for (let i = 0; i < 6; i++) { const a = (i - 2.5) * (0.12 + 0.42 * k); c.save(); c.translate(0, -14); c.rotate(a); ell(c, 0, -5.4, 2.5, 6.4); ink(c, i % 2 ? '#ffffff' : col, 0.8); c.restore(); } }),
    print: (a, face) => art((c, T) => { c.globalAlpha *= a; c.scale(1.35, 1.35); c.save(); c.globalCompositeOperation = 'lighter'; pool(c, 0, -2, 34, 12, '#d8ff8a', 0.5 + 0.15 * Math.sin(T * 4)); c.restore(); for (let i = 0; i < 3; i++) { const x = (-16 + i * 16) * face, y = i % 2 ? 4 : -4; c.fillStyle = '#faffd0'; ell(c, x, y, 3.8, 2.3); ink(c, '#faffd0', 0.9, 'rgba(60,90,20,0.8)'); for (let k = -1; k <= 1; k++) { ell(c, x + 5 * face, y + k * 2.4, 1.4, 1); c.fill(); } } c.setLineDash([4, 5]); line(c, -22 * face, 7, 22 * face, 7, 'rgba(255,250,200,0.55)', 2.4); }),
  };
  // the oasis, painted under everything
  function drawOasis(c, x, y, t) {
    c.save(); c.translate(x, y); pool(c, 0, 0, 92, 30, '#9fe070', 0.55); ell(c, 0, 2, 78, 22); c.fillStyle = 'rgba(84,140,62,0.92)'; c.fill(); ell(c, -6, 0, 62, 16); c.fillStyle = 'rgba(126,186,80,0.9)'; c.fill();
    for (let i = 0; i < 44; i++) { const a = i * 2.399, r = Math.sqrt((i + 0.5) / 44), px = Math.cos(a) * 74 * r, py = Math.sin(a) * 20 * r + 2, s = Math.sin(t * 1.3 + i) * 1.5; line(c, px, py, px + s, py - 7 - (i % 3) * 2, i % 2 ? '#a8dc6a' : '#4f8a3c', 1.8); if (i % 4 === 0) { for (let k = 0; k < 5; k++) { const b = k / 5 * TAU; circ(c, px + s + Math.cos(b) * 2.6, py - 10 + Math.sin(b) * 2.2, 1.7); c.fillStyle = i % 8 ? '#ffd0e0' : '#fff0a8'; c.fill(); } circ(c, px + s, py - 10, 1.4); c.fillStyle = '#ff9a3c'; c.fill(); } }
    c.restore();
  }
  function bar(c, x, y, w, k, col, label) {
    c.save(); rr(c, x - w / 2 - 3, y - 9, w + 6, 18, 9); c.fillStyle = 'rgba(8,16,40,0.82)'; c.fill(); c.strokeStyle = 'rgba(255,240,190,0.7)'; c.lineWidth = 1.2; c.stroke();
    if (k > 0.02) { rr(c, x - w / 2, y - 6, w * clamp(k, 0, 1), 12, 6); c.fillStyle = col; c.fill(); }
    if (label) { c.font = '700 11px "Noto Sans SC", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(8,16,40,0.85)'; c.strokeText(label, x, y + 0.5); c.fillStyle = '#fff'; c.fillText(label, x, y + 0.5); } c.restore();
  }

  // ------------------------------------------------------------------ area entries
  const who = (id, art_, x, y, label, mark, onClick, o) => Object.assign({ id: 'ta_' + id, x, y, hw: 24, h: 74, label, mark, draw: art_(x, y), onClick }, o || {});
  const thing = (id, art_, x, y, label, mark, onClick, o) => Object.assign({ id: 'ta_' + id, x, y, hw: 22, h: 40, label, mark, draw: art_(x, y), onClick }, o || {});
  // pure decoration: cannot be clicked. y decides the depth (0 = under everything, 9000 = over everything)
  const deco = (id, y, draw) => ({ id: 'ta_' + id, x: -200, y, hw: 0.01, h: 0.01, draw });
  const mon = (id, sp, x, y, size, o, e) => Object.assign({ id: 'ta_' + id, x, y, hw: Math.max(20, size * 0.42), h: size + 4, draw: (c, t) => G.drawCreature(c, sp, x, y, size, Object.assign({ t }, o || {})) }, e || {});
  const STORIES = []; // { planet, ents(area, r) → entries, tick(w, dt, area) , enter(area) }

  let lastT = -1, live = '';
  G.worldExt = G.worldExt || [];
  G.worldExt.push((pid, area) => {
    const w = world(); if (!w || !G.S.started) return [];
    if (G.t !== lastT) { const dt = clamp(G.t - lastT, 0, 0.05); lastT = G.t; for (const s of STORIES) if (s.tick && s.planet === pid) s.tick(w, dt, area); }
    const out = []; for (const s of STORIES) if (s.planet === pid) out.push(...(s.ents(area) || []).filter(Boolean)); return out;
  });
  G.on('enterArea', (d) => { live = d.area; for (const s of STORIES) if (s.enter) s.enter(d.area); });

  // a log entry whose text always names the next thing to do
  function log(id, title, texts, reward, req) {
    const q = { id: 'ta_' + id, title, goal: texts.length - 1, value: () => step(id), reward, req, tag: LL('支线', 'Side Story') };
    Object.defineProperty(q, 'desc', { enumerable: true, get: () => { const v = texts[Math.min(step(id), texts.length - 1)]; return typeof v === 'function' ? v(R(id)) : v; } });
    G.quests.add(q);
  }

  // ================================================================== v1 会走的界石
  const V1 = { sock: [[545, 452, LL('左边的坑里有几道圆圆的小爪印。', 'There are a few round little paw prints in the hollow on the left.'), LL('爪印很浅，搬石头的家伙个头不大。', 'The prints are shallow. Whoever is moving these stones isn\'t very big.')], [300, 470, LL('坑边缠着一缕撕断的苔丝。', 'A torn strand of moss is caught on the edge of the hollow.'), LL('是从背上刮下来的。它是用背顶着石头走的。', 'It was scraped off someone\'s back. That\'s how it moves the stones: it pushes with its back.')], [688, 440, LL('拖痕每隔一小段就停一下。', 'The drag marks stop every little way.'), LL('搬几步，歇一歇，再搬几步。它很吃力，可没有一次把石头摔下来。', 'A few steps, a rest, a few more steps. It was hard work, but the stone was never once dropped.')]],
    trail: [['verda_2', 480, 456], ['verda_2', 690, 436], ['verda_2', 782, 412], ['verda_3', 130, 446], ['verda_3', 290, 474], ['verda_3', 425, 452], ['verda_3', 560, 488], ['verda_3', 690, 506]], nest: [846, 478] };
  const ZW = LL('苔图师 织纹', 'Moss Mapper Weft'), V1X = [474, 458];
  function v1Talk() {
    const r = R('v1');
    if (r.s === 0) return say(ZW, [LL('你踩过的那条路，昨天还不在那儿。', 'That path you just walked on wasn\'t there yesterday.'), LL('……我不是在说胡话。你看，苔毯林地有三块界石，路就顺着它们走，我把它们一针针绣在这块苔布上。', '…I\'m not talking nonsense. Look: there are three waystones in Mosscarpet Woods, and the road follows them. I stitch them onto this moss cloth, one by one.'), LL('可它们夜里会走。我白天绣好，早上全错。', 'But at night they walk. I get it right by day, and by morning it\'s all wrong.'), LL('杜衡爷爷说是我数错了针脚。我从七岁开始绣图，没有错过一针。', 'Grandpa Burdock says I must have miscounted my stitches. I\'ve been stitching maps since I was seven, and I have never missed one.'), LL('你要往林地里去吧？帮我看一眼界石原来的位置。我只想知道，是石头错了，还是我错了。', 'You\'re headed into the woods, aren\'t you? Take a look at where the waystones used to be. I only want to know which of us is wrong, the stones or me.')], () => { go('v1', 1); G.ui.toast(LL('支线「会走的界石」：去苔毯林地找三个空石坑', 'Side Story "The Walking Waystones": find three empty hollows in Mosscarpet Woods'), 3200); });
    if (r.s === 1) return say(ZW, [LL('界石一共三块，都在苔毯林地的那条土路边上。', 'There are three waystones, all beside the dirt road in Mosscarpet Woods.'), LL('要是连坑都找不到，那就真是我错了。', 'If you can\'t even find the hollows, then it really was me.')]);
    if (r.s === 2 || r.s === 3) return say(ZW, [LL('爪印？……石头是被搬走的？', 'Paw prints? …Someone carried the stones away?'), LL('跟着印子走吧。别吓着它，会搬石头的家伙，心里一定有张自己的图。', 'Follow the prints, then. Don\'t frighten it. Anyone who moves stones must have a map of its own in mind.')]);
    if (r.s === 4) return say(ZW, [LL('你的靴子上有古树那边的土。看见了？', 'There\'s soil from the elder tree on your boots. You saw something?'), { s: G.S.name, t: LL('一只芽芽甲。它把三块界石搬去围成一圈，圈里是它的三个孩子。', 'A Budhorn. It carried the three waystones off and set them in a ring. Its three little ones are inside.') }, { s: G.S.name, t: LL('原来那条路，正好从它的窝上踩过去。', 'The old road went right over its nest.') }, LL('……从窝上过去。', '…Right over its nest.'), LL('是我画的那条线。去年夏天，我觉得那样走最好看。', 'I drew that line. Last summer, I thought the road looked best that way.'), N(LL('织纹把苔布摊开，手指停在那条绣得最直的路上。', 'Weft spreads out the moss cloth. Her finger stops on the straightest road of all.'))], v1Choose);
    if (r.s === 5) return say(ZW, r.end === 'a' ? [LL('新的路绕过了古树脚下，多走四十七步。', 'The new road goes around the foot of the elder tree. It\'s forty-seven steps longer.'), LL('去告诉它一声吧。它听不懂也没关系，它会看路。', 'Go and tell it. It\'s all right if it doesn\'t understand. It knows how to read a road.')] : [LL('石头我已经一块块滚回去了，手都磨破了。', 'I\'ve rolled the stones back, every one of them. My hands are raw.'), LL('小满在石头后面给它们铺了个新窝，就在这片坪子上。去看看它们肯不肯住下。', 'Pip made them a new nest behind the rocks, right here on the landing. Go and see if they\'ll have it.')]);
    return say(ZW, r.end === 'a' ? [LL('现在我的图上有一处空白，绣了三片小叶子。', 'There\'s a blank spot on my map now, with three little leaves stitched into it.'), LL('有人问那里是什么，我就说：是有人在住。', 'When people ask what\'s there, I tell them someone lives there.')] : [LL('路还是那条路。只是我每天早上都要去数一数，圈里的小家伙是不是还是三只。', 'The road is where it always was. But every morning I go and count, to make sure there are still three little ones in the ring.'), LL('今天是三只。昨天也是。', 'Three today. Three yesterday, too.')]);
  }
  function v1Choose() {
    choose(LL('织纹的针停住了', 'Weft\'s needle has stopped'), LL('路和窝，只能有一个留在原地。你会怎么说？', 'The road or the nest: only one of them can stay where it is. What will you say?'), [
      { label: LL('改路，让它们留下', 'Move the road, let them stay'), primary: true, go: () => say(ZW, [LL('改路……那整张图都得拆了重绣。', 'Move the road… Then the whole map has to be unpicked and stitched again.'), N(LL('她看了那条最直的线很久，然后拿起剪刀，咔嚓，剪断了第一根线。', 'She looks at that straightest line for a long time. Then she picks up her scissors and, snip, cuts the first thread.')), LL('走吧。你去跟它说，就说画图的人知道错了。', 'Go on. Tell it that the person who drew the map knows she was wrong.')], () => { R('v1').end = 'a'; go('v1', 5); }) },
      { label: LL('把窝搬到安全的地方', 'Move the nest somewhere safe'), go: () => say(ZW, [LL('那条路，采药的、送信的、迷路的都靠它。你说得对，它不能断。', 'Herb pickers, letter carriers, people who\'ve lost their way: they all depend on that road. You\'re right. It can\'t be cut.'), LL('可窝也不能就这么没了。小满！别数草了，去找你能找到的最软的苔！', 'But the nest can\'t just disappear, either. Pip! Stop counting grass and go find the softest moss you can!'), LL('石头我来滚。新窝就安在这片坪子上，天天有人看着，谁也踩不着。', 'I\'ll roll the stones. The new nest goes right here on the landing, where someone\'s watching every day and no one can step on it.')], () => { R('v1').end = 'b'; go('v1', 5); }) },
    ]);
  }
  function v1Fight() {
    say('', [LL('三块界石围成一圈。圈里有什么东西在动：三只还没有拳头大的芽芽甲，叠在一起睡觉。', 'Three waystones stand in a ring. Something is moving inside: three Budhorns, none of them as big as a fist, asleep in a heap.'), LL('搬石头的那只挡在你面前。它的背甲磨掉了一大块，腿在发抖。', 'The one that carried the stones steps in front of you. A big patch of its shell is worn away, and its legs are shaking.'), LL('它没有后退。', 'It doesn\'t back down.')], () => {
      const m = G.gentle(G.makeMon('moss_1a', 8)); m.nick = LL('搬石的芽芽甲', 'Stone-Hauling Budhorn'); m.atkMul = 0.8;
      G.startBattle({ kind: 'trainer', foes: [m], name: LL('搬石的芽芽甲', 'Stone-Hauling Budhorn'), canCatch: false, canRun: true, backdrop: inWorld('verda_3') ? world().area.backdrop : null, onEnd: (res) => {
        if (!res || !res.win) return;
        go('v1', 4);
        after('verda_3', () => say('', [LL('它倒下了，又爬起来。它没有看你，转身用背顶住一块被撞歪的界石，一点一点推回原位。', 'It falls, and gets up again. It doesn\'t look at you. It turns, sets its back against a waystone that was knocked askew, and pushes it into place, a little at a time.'), LL('圈里的小家伙醒了一只，朝你打了个喷嚏。', 'One of the little ones wakes up and sneezes at you.'), LL('你忽然明白过来：地上那条踩得发亮的土路，原本正从这个窝上穿过去。', 'All at once you understand: that dirt road, worn shiny by feet, used to run straight through this nest.'), LL('它不是在偷石头。它在修一堵墙。', 'It wasn\'t stealing stones. It was building a wall.'), LL('（把看到的告诉织纹。）', '(Tell Weft what you saw.)')]));
      } });
    });
  }
  function v1End() {
    const r = R('v1');
    if (r.end === 'a') say('', [LL('你在圈外蹲下来，指了指远处：那边新踩出来的路，已经绕开了。', 'You crouch down outside the ring and point into the distance. The newly trodden road goes around.'), LL('芽芽甲看了很久。整个下午，没有一只脚从这里踩过去。', 'The Budhorn watches for a long time. All afternoon, not one foot comes this way.'), LL('它回到圈里，用头轻轻一拱。最大的那只小家伙滚了出来，滚到你的靴子边上，抬头看你。', 'It goes back into the ring and gives a gentle nudge with its head. The biggest of the little ones rolls out, all the way to your boot, and looks up at you.'), LL('它把背上唯一一片新叶子蹭在你的手心里，跟着你走了。', 'It rubs the only new leaf on its back into your palm, and comes along with you.')], () => { const t = giveMon('moss_1a', 9, LL('小界', 'Marker'), 26); go('v1', 6); say('', [LL('芽芽甲「小界」成为了你的伙伴！' + t, 'Marker the Budhorn is now your partner!' + t)]); });
    else say('', [LL('坪子上多了一圈小石子，围得歪歪扭扭，每一颗都是小满亲手挑的。', 'There\'s a new ring of small stones on the landing, wobbly all the way around. Pip picked out every one by hand.'), LL('芽芽甲绕着新窝走了三圈，用背顶了顶最大的那颗，顶不动。它放心了。', 'The Budhorn walks around the new nest three times, then sets its back against the biggest stone. It won\'t budge. Good.'), { s: ZW, t: LL('给你。我用拆下来的苔线缝的，本来想缝成地图，缝着缝着就成了这个。', 'This is for you. I sewed it from the moss thread I unpicked. It was going to be a map, but somewhere along the way it turned into this.') }, { s: ZW, t: LL('里面很软。要是你在路上遇见没有窝的，就让它住进去。', 'It\'s very soft inside. If you meet someone on the road without a nest, let them live in it.') }], () => { G.addItem('ta_mosscap', 3); sfx('coin'); go('v1', 6); say('', [LL('获得了「苔锦胶囊」×3！', 'Received Mossweave Capsule ×3!')]); });
  }
  STORIES.push({ planet: 'verda',
    ents(area) {
      const r = R('v1'), out = [], fam = (x, y, big) => {
        const l = [thing('v1nest', O.nest, x, y, null, null, null, { hw: 0.01, h: 0.01, y: y - 9, draw: O.nest(x, y) })];
        [[-22, -2], [2, 3], [22, -3]].forEach((q, i) => { if (i === 0 && r.s === 6 && r.end === 'a') return; l.push(deco('v1k' + i, y + q[1], (c, t) => G.drawCreature(c, 'moss_1a', x + q[0], y + q[1] - Math.abs(Math.sin(t * 1.7 + i * 2)) * 2, 32, { t: t + i * 3, flip: i === 1 }))); });
        if (big) for (const [i, q] of [[0, [-52, 2]], [1, [0, -17]], [2, [52, 2]]]) l.push(deco('v1s' + i, y + q[1] - (i === 1 ? 6 : 0), (c, t) => { c.save(); c.translate(x + q[0], y + q[1]); stone(c, 0.95, t, r.s >= 5); c.restore(); }));
        return l; };
      if (area === 'verda_1') {
        out.push(who('v1who', WHO.zhiwen, V1X[0], V1X[1], ZW, r.s === 0 || r.s === 4 ? '!' : null, v1Talk));
        if (r.s >= 5 && r.end === 'b') { const x = 392, y = 507; out.push(...fam(x, y, false)); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; out.push(deco('v1p' + i, y + Math.sin(a) * 15 + 2, (c) => { ell(c, x + Math.cos(a) * 52, y + Math.sin(a) * 15, 5, 4); ink(c, '#a9b7a4', 1.2); })); }
          out.push(mon('v1mom', 'moss_1a', x + 64, y + 8, 52, { flip: false }, { label: LL('芽芽甲一家', 'The Budhorn Family'), mark: r.s === 5 ? '!' : null, onClick: () => (r.s === 5 ? v1End() : say('', [LL('三只小家伙正在练习搬石头。目前最好的成绩是半颗。', 'The three little ones are practicing hauling stones. The record so far is half a pebble.')]))})); }
      }
      if (area === 'verda_2') {
        if (r.s === 1) V1.sock.forEach((q, i) => { if (!(r.seen || {})[i]) out.push(thing('v1sock' + i, O.socket, q[0], q[1], LL('空石坑', 'Empty Hollow'), '?', () => { r.seen = r.seen || {}; r.seen[i] = 1; sfx('open'); const n = Object.keys(r.seen).length; say('', [q[2], q[3]].concat(n === 3 ? [LL('三个坑，三条拖痕，都朝着同一个方向。泥地上留着一串发亮的小爪印。', 'Three hollows, three drag marks, all heading the same way. A line of small glowing paw prints is left in the mud.'), LL('（跟着爪印走。）', '(Follow the paw prints.)')] : []), () => { if (n === 3) go('v1', 2); else G.save(); }); }, { h: 24 })); });
        if (r.s >= 5) V1.sock.forEach((q, i) => { if (r.end === 'b') out.push(thing('v1st' + i, () => (c, t) => { c.save(); c.translate(q[0], q[1]); stone(c, 1, t, true); c.restore(); }, q[0], q[1], null, null, () => say('', [LL('界石回到了原位。底下多垫了三片叶子，是织纹放的。', 'The waystone is back in its place. There are three leaves tucked underneath. Weft put them there.')]))); });
      }
      if (r.s === 2) { const k = r.k || 0; V1.trail.forEach((q, i) => { if (q[0] === area && i <= k) out.push(deco('v1t' + i, 330 + i, O.print(i === k ? 1 : 0.3, 1)(q[1], q[2]))); }); }
      if (area === 'verda_3' && r.s >= 2 && !(r.end === 'b')) {
        const [x, y] = V1.nest; if (r.s > 2 || (r.k || 0) >= 7) out.push(...fam(x, y, true), mon('v1mom', 'moss_1a', x - 62, y + 26, 60, { flip: true }, { label: r.s >= 4 ? LL('搬石的芽芽甲', 'Stone-Hauling Budhorn') : LL('石圈前的影子', 'Shape by the Stones'), mark: r.s === 3 ? '!' : r.s === 5 ? '!' : null, onClick: () => (r.s === 3 ? v1Fight() : r.s === 5 ? v1End() : say('', [r.s === 6 ? LL('它朝你点了点头，继续给界石擦灰。石圈比上次又整齐了一点。', 'It nods to you and goes back to dusting the waystones. The ring is a little neater than last time.') : LL('它盯着你，但没有再摆出架势。圈里传来细细的呼噜声。', 'It keeps its eyes on you, but it doesn\'t square up again. Tiny snores drift out of the ring.')])) }));
      }
      return out;
    },
    tick(w, dt, area) {
      const r = R('v1'); if (r.s !== 2 || blocked()) return;
      const q = V1.trail[r.k || 0]; if (!q || q[0] !== area || dist(w.player, { x: q[1], y: q[2] }) > 48) return;
      r.k = (r.k || 0) + 1; sfx('ore'); float(q[1], q[2] - 30, [LL('爪印往前去了', 'The prints go on ahead'), LL('它在这里歇过', 'It rested here'), LL('印子进了古树深处', 'Into the Elder Tree Deep'), LL('还在往里走', 'Still going in'), LL('绕过了那道老根', 'Around that old root'), LL('拖痕变深了', 'The drag marks deepen'), LL('它快搬不动了', 'It was nearly worn out'), LL('前面有石头的影子', 'Stone shapes up ahead')][r.k - 1], '#e8ffb0');
      if (r.k >= V1.trail.length) { go('v1', 3); } else G.save();
    } });
  log('v1', LL('会走的界石', 'The Walking Waystones'), [LL('降落坪上有位绣地图的姑娘，正对着一块苔布发愁。去和苔图师织纹聊聊。', 'On the landing, a young woman who stitches maps is frowning at a piece of moss cloth. Talk to Weft, the Moss Mapper.'), (r) => LL(`去「苔毯林地」的土路边，找到三个空石坑，看看界石去了哪里（${Object.keys(r.seen || {}).length}/3）。`, `Find three empty hollows beside the dirt road in Mosscarpet Woods, and see where the waystones went (${Object.keys(r.seen || {}).length}/3).`), (r) => ((r.k || 0) < 3 ? LL('跟着发亮的小爪印走：它们从「苔毯林地」的土路一直向右，通往「古树深处」。', 'Follow the small glowing paw prints. They run right along the dirt road in Mosscarpet Woods, toward the Elder Tree Deep.') : LL('爪印进了「古树深处」。继续跟着它们，走到月光照不到的地方。', 'The prints lead into the Elder Tree Deep. Keep following them, to where the moonlight doesn\'t reach.')), LL('「古树深处」最右边的晶石旁，有一圈界石。走近看看是谁搬来的。', 'There\'s a ring of waystones by the crystal at the far right of the Elder Tree Deep. Go closer and see who brought them.'), LL('回到「萤火降落坪」，把石圈里的秘密告诉织纹。', 'Return to Firefly Landing and tell Weft the secret of the stone ring.'), (r) => (r.end === 'b' ? LL('去「萤火降落坪」中间的新窝，看看芽芽甲一家。', 'Visit the Budhorn family in their new nest, in the middle of Firefly Landing.') : LL('回到「古树深处」的石圈，告诉芽芽甲：路已经改了。', 'Return to the stone ring in the Elder Tree Deep and tell the Budhorn that the road has moved.')), LL('界石不再走了。', 'The waystones don\'t walk anymore.')], { coins: 400, items: { potion2: 1 } }, ['m_launch']);

  // ================================================================== v2 听潮的树
  const AY = LL('听木人 阿檐', 'Tree-Listener Eave'), V2X = [812, 482], V2S = [380, 478];
  const V2Q = [{ n: LL('月泉', 'Moon Spring'), wants: (k) => k === 'lp', t: LL('泉水漾开一圈：「……咸的……」', 'A ring spreads across the spring: "…Salty…"') }, { n: LL('古树空根', 'Hollow Root'), wants: (k, w) => key(w, 'stump') === k, t: LL('空根里嗡的一声：「……还会涨……」', 'A hum from inside the hollow root: "…It will rise again…"') }, { n: LL('晶石', 'Crystal'), wants: (k, w) => key(w, 'crystal') === k, t: LL('晶石轻轻应道：「……再听一次……」', 'The crystal softly answers: "…To hear it once more…"') }];
  const key = (w, kind) => { const e = w.T.ents.find((v) => v.k === kind); return e ? e.key : ''; };
  let v2seen = {}, watch = 0, watchSaid = 0;
  function v2Talk() {
    const r = R('v2');
    if (r.s === 0) return say(AY, [LL('嘘。你的靴子声太大了，它刚要说话。', 'Shh. Your boots are too loud. It was just about to speak.'), LL('……你是外面来的？我叫阿檐，住在那朵大蘑菇里。我听木头。', '…You\'re from away, aren\'t you? I\'m Eave. I live in that big mushroom. I listen to wood.'), LL('古树最近在落叶。现在不是落叶的时候。我把听筒贴上去，它一直在问同一句话，可我只听得清一半。', 'The elder tree has been dropping its leaves, and it isn\'t the season for it. When I put my horn to the trunk, it keeps asking the same thing, but I can only make out half.'), LL('我不能走太远，蘑菇屋得有人守着。你替我去古树那儿问三样东西，按这个顺序：', 'I can\'t go far. Someone has to mind the mushroom house. Go to the elder tree and ask three things for me, in this order:'), LL('头一样——「我脸上有月亮，头上没有天。」', 'The first: "There is a moon on my face, and no sky over my head."'), LL('第二样——「我张着嘴等了一百年，夜里才睁开两只眼。」', 'The second: "I have waited a hundred years with my mouth open, and only at night do I open my two eyes."'), LL('第三样——「敲我一下，我替星星答应你。」', 'The third: "Knock on me, and I will answer for the stars."'), LL('它们都在古树深处站着。找到了，就碰一碰。', 'All three stand in the Elder Tree Deep. When you find them, touch them.')], () => { go('v2', 1); G.ui.toast(LL('支线「听潮的树」：谜底就在古树深处的景物里', 'Side Story "The Tide-Listening Tree": the answers are part of the scenery in the Elder Tree Deep'), 3200); });
    if (r.s === 1) return say(AY, [LL('要按顺序来。树说话是从下往上的，先是水，再是根，最后是亮的地方。', 'It has to be in order. A tree speaks from the bottom up: first the water, then the root, and last the place that shines.'), LL('一：「我脸上有月亮，头上没有天。」', 'One: "There is a moon on my face, and no sky over my head."'), LL('二：「我张着嘴等了一百年，夜里才睁开两只眼。」', 'Two: "I have waited a hundred years with my mouth open, and only at night do I open my two eyes."'), LL('三：「敲我一下，我替星星答应你。」', 'Three: "Knock on me, and I will answer for the stars."')]);
    if (r.s === 2) return say(AY, [{ s: G.S.name, t: LL('咸的……还会涨……再听一次。', 'Salty… It will rise again… To hear it once more.') }, LL('……咸的。会涨。', '…Salty. And it rises.'), N(LL('阿檐把听筒放了下来。这是你第一次看见他睁开眼睛。', 'Eave lowers his listening horn. It\'s the first time you have seen him open his eyes.')), LL('是海。翠原从前是海底，苔是后来才长上来的。它是在海里发的芽。', 'It\'s the sea. Verda used to be a seabed. The moss came later. That tree sprouted in the sea.'), LL('它不是病了。它老了，想起小时候的声音，想再听一次。', 'It isn\'t sick. It\'s old. It has remembered a sound from when it was small, and it wants to hear it once more.'), LL('可是翠原没有人见过海。这里连水都是甜的。', 'But no one on Verda has ever seen the sea. Even the water here is sweet.')], () => { go('v2', 3); v2Gate(true); });
    if (r.s === 3) return v2Gate(false);
    if (r.s === 4) return say(AY, [LL('你身上有盐的味道。……就是它？让我听听。', 'You smell of salt. …Is that it? Let me listen.'), N(LL('他把听筒贴在螺壳上，听了很久很久。', 'He puts his horn to the shell and listens for a long, long time.')), LL('原来海是这样的。它一直在走，又一直在回来。', 'So that\'s the sea. It\'s always leaving, and it\'s always coming back.'), LL('去吧，放到老树根旁边那团光里。然后别动，一步也别动。它醒得很慢。', 'Go on. Set it in the light beside the old root. Then don\'t move, not even a step. It wakes very slowly.')]);
    if (r.s === 5) return say(AY, [LL('整片林子都听见了。蘑菇们今天站得特别直。', 'The whole forest heard it. The mushrooms are standing up very straight today.'), LL('有东西从树影里出来了，对吗？去见见它。我在这儿听着。', 'Something came out of the tree\'s shadow, didn\'t it? Go and meet it. I\'ll be here, listening.')]);
    return say(AY, [LL('不落叶了。它现在每天哼同一段，涨潮，退潮。', 'The leaves have stopped falling. It hums the same tune every day now. Tide in, tide out.'), LL('我以前觉得听就够了。昨天我走到了降落坪，看了一眼天。', 'I used to think listening was enough. Yesterday I walked as far as the landing and took a look at the sky.'), LL('下次，也许走到船边上。', 'Next time, maybe I\'ll walk as far as the ship.')]);
  }
  function v2Gate(first) {
    if (beaten('marea')) say(AY, [LL('你去过海边，对吧。那里的歌者认得你了。', 'You\'ve been to the sea, haven\'t you? The singer there knows you now.'), LL('求它唱一段，装在螺壳里带回来。古树等得起，可我怕它的叶子等不起。', 'Ask it to sing a little, and bring it back in a shell. The tree can wait. I\'m not so sure about its leaves.')]);
    else say(AY, [first ? LL('等你哪天到了有海的星球，等海里会唱歌的那位认得你了……替它带一段潮声回来，好吗？', 'When you reach a planet with a sea one day, and the one who sings in it has come to know you… would you bring back a little of the tide for this tree?') : LL('还没见到海里会唱歌的那位？不急。它说「再听一次」的时候，已经等了一百年了。', 'You haven\'t met the one who sings in the sea yet? No hurry. When it said "once more," it had already waited a hundred years.'), LL('（赢得澜海星守护者的认可后，去深蓝海沟寻找能留住声音的海螺。）', '(Earn the acknowledgment of Marea\'s guardian, then go to the Deepblue Trench and look for a shell that can hold a sound.)')]);
  }
  function v2Lum() {
    say('', [LL('它的鳞片上流动着光，像水面，又像叶子。它歪着头打量你，尾巴一下一下地拍着地面，正合着潮声的拍子。', 'Light flows over its scales like the surface of water, or like leaves. It tilts its head and studies you, its tail patting the ground in time with the tide.'), LL('它想和你比试一场。', 'It wants to try its strength against yours.')], () => {
      const lv = clamp(Math.round(teamTop()) - 2, 14, 34), m = G.makeWild(stageAt('moss_3a', lv), lv, { lum: true });
      G.startBattle({ kind: 'wild', foes: [m], canCatch: true, canRun: true, backdrop: world().area.backdrop, onEnd: (res) => {
        const r = R('v2'); if (res && res.caught) r.got = 1; const met = res && (res.win || res.caught);
        if (met && r.s < 6) go('v2', 6); else G.save();
        if (met) after('verda_3', () => say('', [res.caught ? LL('树冠哗地响了一声，像有人在鼓掌。', 'The treetop gives a great rustle, like applause.') : LL('它退进树影里，回头看了你一眼。它还会再来的。', 'It backs into the shadow of the tree and looks at you once over its shoulder. It will be back.'), LL('古树根下露出一个树洞，里面传出很轻的潮声。以后累了，可以来这里坐一坐。', 'A hollow has opened under the elder tree\'s roots, and from inside comes the faint sound of a tide. When you\'re tired, you can come and sit here.')]));
      } });
    });
  }
  const V2REST = 20 * 60 * 1000;
  function v2Rest() {
    const r = R('v2'); G.healAll(); G.emit('heal', {}); sfx('heal'); G.hud.refresh();
    const ready = !r.at || Date.now() - r.at > V2REST || Date.now() < r.at;
    if (ready) { r.at = Date.now(); const it = G.pick(['potion2', 'capsule2', 'cure']); G.addItem(it, 1); G.save(); say('', [LL('你靠着树根坐下。潮声涨起来，又退下去。队伍里的星灵都恢复了精神。', 'You sit down against the root. The tide comes in and goes out again. Every Lumen on your team feels rested.'), LL(`退潮的时候，树洞里留下了一件东西：${G.ITEMS[it].name} ×1。`, `When the tide went out, it left something in the hollow: ${G.ITEMS[it].name} ×1.`)]); }
    else say('', [LL('你靠着树根坐了一会儿。潮声涨起来，又退下去。队伍里的星灵都恢复了精神。', 'You sit against the root for a while. The tide comes in and goes out again. Every Lumen on your team feels rested.')]);
  }
  STORIES.push({ planet: 'verda',
    enter() { v2seen = {}; watch = 0; watchSaid = 0; },
    ents(area) {
      const r = R('v2'), out = [];
      if (area === 'verda_2') out.push(who('v2who', WHO.ayan, V2X[0], V2X[1], AY, r.s === 0 || r.s === 2 || (r.s === 3 && beaten('marea') && !r.told) ? '!' : null, () => { v2Talk(); if (r.s === 3 && beaten('marea')) r.told = 1; }));
      if (area === 'verda_3') {
        const [x, y] = V2S;
        if (r.s >= 4) { const k = r.s > 4 ? 1 : clamp(watch / 16, 0, 1);
          out.push(deco('v2sea', 0, (c, t) => { c.save(); c.globalCompositeOperation = 'lighter'; pool(c, x, y, 70 + 60 * k, 20 + 16 * k, '#6fd8ff', 0.35 + 0.25 * k); c.restore(); for (let i = 0; i < 4; i++) { const q = (t * 0.18 + i / 4) % 1; c.strokeStyle = `rgba(190,245,255,${(0.25 + 0.6 * k) * Math.sin(q * Math.PI)})`; c.lineWidth = 2; ell(c, x, y, 20 + q * (60 + 80 * k), 6 + q * (16 + 20 * k)); c.stroke(); } }));
          for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.3, bx = x + Math.cos(a) * 66, by = y + Math.sin(a) * 25; out.push(deco('v2b' + i, by, O.bud(clamp(k * 8 - i, 0, 1), ['#8fe0ff', '#ffc0e0', '#fff0a0'][i % 3])(bx, by))); } }
        if (r.s === 4 && !r.set) out.push(thing('v2put', art((c, T) => { ell(c, 0, 0, 16, 5); c.strokeStyle = `rgba(190,245,255,${0.6 + 0.3 * Math.sin(T * 3)})`; c.lineWidth = 2; c.stroke(); }), x, y, LL('树根旁的微光', 'Glimmer by the Root'), '!', () => { r.set = 1; watch = 0; G.save(); sfx('open'); say('', [LL('你把留声螺放进光里。', 'You set the Memory Shell in the light.'), LL('很远的地方，有一片海开始涨潮。', 'Somewhere very far away, a sea begins to rise.'), LL('（待在光圈里，一步也不要动，直到古树醒来。）', '(Stay inside the ring of light and don\'t move a step until the elder tree wakes.)')]); }, { h: 36 }));
        if (r.s >= 4 && r.set) out.push(r.s === 6 ? thing('v2hole', O.conch, x, y, LL('听潮树洞', 'Tide-Listening Hollow'), null, v2Rest, { h: 36 }) : deco('v2conch', y, O.conch(x, y)));
        if (r.s === 4 && r.set) out.push(deco('v2bar', 9000, (c) => bar(c, x, y + 44, 150, watch / 16, '#7fd8ff', watch > 0 ? LL('静静守着……', 'Keeping still…') : LL('站进光圈里，别动', 'Stand still in the light'))));
        if (r.s >= 5 && !r.got) out.push(deco('v2au', 1, (c, t) => { c.save(); c.globalCompositeOperation = 'lighter'; pool(c, x - 84, y - 22, 60, 34, '#ffe9a0', 0.5 + 0.15 * Math.sin(t * 2)); c.restore(); }), mon('v2lum', stageAt('moss_3a', clamp(Math.round(teamTop()) - 2, 14, 34)), x - 84, y - 4, 72, { lum: true, flip: true }, { label: LL('树影里的光', 'Light in the Tree\'s Shadow'), mark: '!', markColor: '#fff0a0', onClick: v2Lum }));
      }
      if (area === 'marea_3') return out;
      return out;
    },
    tick(w, dt, area) {
      const r = R('v2'); if (area !== 'verda_3' || blocked()) return;
      if (r.s === 1) for (const k in w.anim) { if (v2seen[k] === w.anim[k]) continue; v2seen[k] = w.anim[k]; const i = r.k || 0, q = V2Q[i];
        if (q.wants(k, w)) { r.k = i + 1; note(i); sfx('buff'); say('', [LL(`（谜底：${q.n}）`, `(Answer: ${q.n})`), q.t].concat(i === 2 ? [LL('三句话连起来了：咸的、还会涨、再听一次。', 'The three sayings fit together: salty, it will rise again, to hear it once more.'), LL('（把它们带回去告诉阿檐。）', '(Take them back to Eave.)')] : [])); if (r.k >= 3) go('v2', 2); else G.save(); return; }
        if (V2Q.some((v, j) => j !== i && v.wants(k, w))) float(w.player.x, w.player.y - 80, i > 0 && V2Q.slice(0, i).some((v) => v.wants(k, w)) ? LL('它已经说过了', 'It has already spoken') : LL('还没轮到它开口', 'Not its turn yet'), '#cfe8ff'); }
      if (r.s === 4 && r.set) {
        const near = Math.hypot((w.player.x - V2S[0]) / 84, (w.player.y - V2S[1]) / 40) < 1;
        if (near && !w.moving) watch += dt; else { if (watch > 1.5) float(V2S[0], V2S[1] - 70, LL('花苞又合上了……', 'The buds close again…'), '#cfe8ff'); watch = Math.max(0, watch - dt * 6); watchSaid = Math.min(watchSaid, Math.floor(watch / 4)); }
        const n = Math.floor(watch / 4); if (n > watchSaid && n < 4) { watchSaid = n; note(n - 1); float(V2S[0], V2S[1] - 90, [LL('第一朵花开了', 'The first flower opens'), LL('树根在跟着哼', 'The roots hum along'), LL('叶子不落了', 'The leaves stop falling')][n - 1], '#bff4ff'); }
        if (watch >= 16) { go('v2', 5); sfx('levelup'); say('', [LL('所有的花苞同时亮了。', 'All the buds light up at once.'), LL('一百年前的海水，从古树的年轮里慢慢地流过去。落到半空的叶子停住了，又一片一片飘回枝头。', 'Seawater from a hundred years ago flows slowly through the rings of the elder tree. The falling leaves stop in midair, then drift back to their branches, one by one.'), LL('有什么被这声音叫醒了。树影里，两点光朝你走过来。', 'The sound has woken something. In the shadow of the tree, two points of light are coming toward you.')]); }
      }
    } });
  // the singer's shell stands on the shore of 深蓝海沟
  STORIES.push({ planet: 'marea', ents(area) {
    const r = R('v2'); if (area !== 'marea_3' || r.s !== 3 || !beaten('marea')) return [];
    return [thing('v2shell', O.conch, 425, 480, LL('留声螺', 'Memory Shell'), '!', () => say('', [LL('一只空海螺立在潮线上，谁碰它，它就记住谁的声音。', 'An empty seashell stands on the tide line. Whoever touches it, it remembers their voice.'), LL('你想着那棵落叶的老树，朝海沟里喊了一声。', 'You think of the old tree losing its leaves, and call out into the trench.'), { s: LL('深海歌者', 'Singer of the Deep'), t: LL('……苔下面的海？……我记得。那里曾经住着我的祖母。', '…The sea beneath the moss? …I remember it. My grandmother lived there once.') }, N(LL('它唱了很短的一段。最后一个音落进螺壳里，没有再出来。', 'It sings a very short passage. The last note falls into the shell and doesn\'t come out again.')), LL('（带着留声螺回到翠原星的古树深处。）', '(Take the Memory Shell back to the Elder Tree Deep on Verda.)')], () => { go('v2', 4); sfx('catch'); }), { h: 38 })];
  } });
  log('v2', LL('听潮的树', 'The Tide-Listening Tree'), [LL('「苔毯林地」的大蘑菇旁，有个少年闭着眼睛在听什么。去和听木人阿檐聊聊。', 'By the big mushroom in Mosscarpet Woods, a boy is listening to something with his eyes closed. Talk to Eave, the Tree-Listener.'), (r) => [LL('去「古树深处」碰一碰谜底。第一样：「我脸上有月亮，头上没有天。」', 'Go to the Elder Tree Deep and touch the answers. The first: "There is a moon on my face, and no sky over my head."'), LL('第二样：「我张着嘴等了一百年，夜里才睁开两只眼。」它也在「古树深处」。', 'The second: "I have waited a hundred years with my mouth open, and only at night do I open my two eyes." It\'s in the Elder Tree Deep, too.'), LL('第三样：「敲我一下，我替星星答应你。」它也在「古树深处」。', 'The third: "Knock on me, and I will answer for the stars." It\'s in the Elder Tree Deep, too.')][Math.min(r.k || 0, 2)], LL('把树的三句话带回「苔毯林地」，告诉阿檐。', 'Take the tree\'s three sayings back to Eave in Mosscarpet Woods.'), () => (beaten('marea') ? LL('去澜海星的「深蓝海沟」，过了贝壳桥，在海沟边上寻找留声螺。', 'Go to the Deepblue Trench on Marea, cross the shell bridge, and look for the Memory Shell at the edge of the trench.') : LL('古树想再听一次海。先赢得澜海星守护者的认可，再去「深蓝海沟」为它带一段潮声。', 'The elder tree wants to hear the sea once more. Earn the acknowledgment of Marea\'s guardian, then bring it a little of the tide from the Deepblue Trench.')), (r) => (r.set ? LL('在「古树深处」的光圈里站着别动，直到所有花苞都打开。', 'Stand still in the ring of light in the Elder Tree Deep until every bud has opened.') : LL('把留声螺放到翠原星「古树深处」的微光里。', 'Set the Memory Shell in the glimmer in Verda\'s Elder Tree Deep.')), LL('古树醒了。去见见「古树深处」树影里的那团光。', 'The elder tree is awake. Go and meet the light in the tree\'s shadow in the Elder Tree Deep.'), LL('古树又听见了海。', 'The elder tree has heard the sea again.')], { coins: 700, items: { capsule2: 3 } }, ['m_launch']);

  // ================================================================== m1 灯差三刻
  const TL = LL('送灯人 汀兰', 'Lamp Runner Orla'), M1X = [750, 406], BOAT = [448, 324];
  const LAMPS = { marea_1: [[822, 440], [735, 545], [590, 384], [500, 392], [300, 520], [180, 470], [262, 352]], marea_2: [[140, 466], [350, 420], [532, 424], [700, 424], [820, 512]] };
  let run = null; // { area, lit: [until], t, total }
  function m1Talk() {
    const r = R('m1');
    if (r.s === 0) return say(TL, [LL('别动，你踩着我的灯绳了。……好，现在可以动了。', 'Don\'t move, you\'re standing on my lamp cord. …Right, you can move now.'), LL('我是送灯人。涨潮之前，得把栈桥这一排水母灯全点上，船才找得到岸。', 'I run the lamps. Every jellyfish lamp along this pier has to be lit before the tide comes in, or the boats can\'t find the shore.'), LL('水母吃潮气才肯发光，灯差只有很短的一会儿。错过了，今晚这片海就是黑的。', 'The jellyfish only glow once they\'ve had a taste of the tide, so there\'s just a short while to do it in. Miss it, and this sea stays dark all night.'), LL('我跑了三年，一晚没落下。偏偏昨天崴了脚。', 'Three years I\'ve run them, and never missed a night. Then yesterday I had to go and twist my ankle.'), LL('你看起来挺能跑。跑到灯跟前就行，它们闻见人味儿自己会亮。', 'You look like you can run. Just get close to each lamp. They light up on their own when they smell a person.')], m1Offer);
    if (r.s === 1) return m1Offer();
    if (r.s === 2) return say(TL, [LL('珊瑚浅滩还有五盏，那边的潮急，灯亮一会儿就会灭。', 'There are five more in the Coral Shallows. The tide\'s fast over there, so a lamp only stays lit a little while.'), LL('碰亮第一盏就算开始。得让五盏同时亮着，一眨眼也行。', 'It starts when you light the first one. All five have to be lit at once, even if it\'s just for a blink.')]);
    if (r.s === 3 || r.s === 4) return say(TL, [LL('浅滩那边是不是有船靠岸了？我听见木头蹭沙子的声音。', 'Did a boat come in over at the shallows? I heard wood scraping on sand.'), LL('……你先替我去看看。我走不快。真的，就是走不快。', '…You go and look first. I can\'t walk fast. Really, that\'s all it is. I can\'t walk fast.')]);
    if (r.s === 5) return say(TL, [LL('是「兰舟」。船舷上那两个字还是我刻的，歪的。', 'It\'s the Orla Rowe. I carved that name on the side myself. It\'s crooked.'), LL('船上……有人吗？', 'Is there… anyone on board?'), { s: G.S.name, t: LL('没有人。可是有一封信。', 'No one. But there\'s a letter.') }, N(LL('她把手在衣服上擦了三遍才接过去。', 'She wipes her hands on her clothes three times before she takes it.')), { s: LL('信', 'Letter'), t: LL('兰，我没沉。我在一颗地是热的星球上修灯塔，船票要攒很久。', 'Orla, I didn\'t sink. I\'m mending a lighthouse on a planet where the ground is hot. It\'s taking a long time to save up for the fare.') }, { s: LL('信', 'Letter'), t: LL('这条浪鲨认得路。每回大潮，我就让它把船拖回去，看看灯还亮不亮。它回来要是尾巴翘着，我就知道，你还在跑。', 'This Curlfin knows the way. Every spring tide I have it tow the boat back, to see if the lamps are still lit. If it comes home with its tail up, I know you\'re still running.') }, LL('……三年。', '…Three years.'), LL('三年，我每天晚上都在想，点给谁看呢。', 'Three years, and every night I wondered who I was lighting them for.'), N(LL('她笑出了声，然后转过身去，对着海站了好一会儿。', 'She laughs out loud. Then she turns away and stands facing the sea for a good while.')), LL('拾浪，对，它叫拾浪。它该歇歇了，海这头和那头，不用它一个人跑了。', 'Comber. That\'s right, its name is Comber. It deserves a rest. It doesn\'t have to run from one end of the sea to the other all by itself anymore.'), LL('你坐船去的地方多。带上它吧，它喜欢有人记得它的路。', 'You go to a lot of places in that ship. Take it with you. It likes having someone remember its route.')],
      () => { const t = giveMon('tide_2a', 13, LL('拾浪', 'Comber'), 27); go('m1', 6); say('', [LL('浪鲨仔「拾浪」成为了你的伙伴！' + t, 'Comber the Curlfin is now your partner!' + t)]); });
    const b = R('m1b');
    if (beaten('marea') && b.s === 0 && step('m1') >= 6) return say(TL, [LL('你要去地是热的星球？……那你等等。', 'You\'re going to a planet where the ground is hot? …Then wait a moment.'), N(LL('她撕下灯油账本的最后一页，写了一行，涂掉，又写了一行。', 'She tears the last page out of the lamp oil ledger, writes a line, crosses it out, and writes another.')), LL('帮我带给他。他叫汀舟，头发跟我一个颜色。你要是看见有人在塔底下跟灯说话，就是他。', 'Take this to him for me. His name\'s Rowe, and his hair is the same color as mine. If you see someone at the foot of a tower talking to a lamp, that\'s him.')], () => go('m1b', 1));
    if (b.s === 2) return say(TL, [LL('他怎么说？', 'What did he say?'), { s: G.S.name, t: LL('他说，塔修好那天，会朝这边亮三下。', 'He says that the day the tower\'s mended, he\'ll flash it this way three times.') }, LL('三下。……你看，那边。', 'Three times. …Look. Over there.'), N(LL('海平线的上方，有一颗星星很慢地闪了三下。', 'Above the horizon, a star slowly flashes three times.')), LL('看见了。笨蛋，我看见了。', 'I see it. You idiot, I see it.')], () => { go('m1b', 3); });
    return say(TL, [b.s === 1 ? LL('信还没送到？不急。都三年了，不差这几天。', 'The letter hasn\'t got there yet? No hurry. It\'s been three years. A few more days won\'t matter.') : LL('脚好了。今晚我自己跑。', 'My foot\'s better. I\'m running them myself tonight.'), LL('灯差还是三刻，可我觉得比以前长了。', 'There\'s no more time before the tide than there ever was. It just feels longer than it used to.')]);
  }
  function m1Offer() {
    choose(LL('点灯', 'Light the Lamps'), LL(`七盏灯，限时 ${m1Time()} 秒。跑到灯跟前，它就会亮。`, `Seven lamps, ${m1Time()} seconds. Run up to a lamp and it will light.`), [{ label: LL('再等等', 'Wait a Bit') }, { label: LL('开始跑', 'Start Running'), primary: true, go: () => { if (step('m1') === 0) go('m1', 1); const w = inWorld('marea_1'); if (!w) return; run = { area: 'marea_1', lit: LAMPS.marea_1.map(() => 0), t: 0, total: m1Time() }; sfx('buff'); float(w.player.x, w.player.y - 80, LL('跑！', 'Run!'), '#ffe27a'); } }]);
  }
  const m1Time = () => 15 + 4 * Math.min(4, R('m1').miss || 0);
  const burnFor = () => 9 + 2 * Math.min(4, R('m1').miss2 || 0);
  function m1Boat() {
    const r = R('m1');
    if (r.s === 3) return say('', [LL('一条小船，自己靠了岸。船里没有人，也没有桨。', 'A small boat has come ashore on its own. There\'s no one in it, and no oars.'), LL('灯是冷的，船板上却一粒沙子都没有，像是有人常常擦它。', 'The lamp is cold, but there isn\'t a grain of sand on the boards, as if someone wipes them often.'), LL('船头的缆绳上全是细细的牙印。', 'The rope at the bow is covered in tiny tooth marks.'), LL('绳子忽然被扯了一下。水里探出一只浪鲨仔，嘴里叼着一只封了蜡的瓶子。', 'Something tugs on the rope. A Curlfin pokes its head out of the water, a wax-sealed bottle in its mouth.'), LL('你伸手去拿，它往后一缩，盯着你的口袋。', 'You reach for the bottle. It shrinks back and stares at your pocket.'), LL('（它好像在等跑腿钱：3 颗潮汐珠。澜海星的滩上到处都能捡到。）', '(It seems to be waiting for its delivery fee: 3 Tidal Beads. You can pick them up on beaches all over Marea.)')], () => { go('m1', 4); });
    if (r.s === 4) { const n = G.itemCount('ore_tide'); if (n < 3) return say('', [LL(`浪鲨仔叼着瓶子，看看你的口袋，又看看你。（需要 3 颗潮汐珠，现在有 ${n} 颗。）`, `The Curlfin holds on to the bottle and looks at your pocket, then at you. (Needs 3 Tidal Beads. You have ${n}.)`)]);
      return choose(LL('浪鲨仔盯着你的口袋', 'The Curlfin is staring at your pocket'), LL('用 3 颗潮汐珠换它嘴里的瓶子？', 'Trade 3 Tidal Beads for the bottle in its mouth?'), [{ label: LL('再想想', 'Think Again') }, { label: LL('给它', 'Give It'), primary: true, go: () => { G.addItem('ore_tide', -3); sfx('coin'); say('', [LL('浪鲨仔一颗一颗地数过去，叼起来，放进船舱最里面的小盒子。', 'The Curlfin counts the beads one at a time, picks them up, and puts them in a small box at the very back of the hold.'), LL('盒子里已经有很多颗了。它不是贪心，它是在攒船票。', 'There are already a lot of beads in the box. It isn\'t greedy. It\'s saving up for a fare.'), LL('它松开嘴，把瓶子推到你手边。瓶子里有一封信，写着「给兰」。', 'It lets go and nudges the bottle over to your hand. There\'s a letter inside, marked "For Orla."'), LL('（把信带给贝壳栈桥的汀兰。）', '(Take the letter to Orla at Seashell Pier.)')], () => go('m1', 5)); } }]); }
    return say('', [r.s === 5 ? LL('浪鲨仔把脑袋搁在船舷上，等着什么。', 'The Curlfin rests its head on the side of the boat, waiting for something.') : LL('「兰舟」系在岸边。有人在船头新挂了一盏灯。', 'The Orla Rowe is moored by the shore. Someone has hung a new lamp at the bow.')]);
  }
  STORIES.push({ planet: 'marea',
    enter() { run = null; },
    ents(area) {
      const r = R('m1'), out = [], b = R('m1b');
      if (area === 'marea_1') out.push(who('m1who', WHO.tinglan, M1X[0], M1X[1], TL, run ? null : r.s === 0 || r.s === 1 || r.s === 5 || (r.s === 6 && beaten('marea') && (b.s === 0 || b.s === 2)) ? '!' : null, () => { if (!run) m1Talk(); }));
      const L = LAMPS[area], show = L && (area === 'marea_1' ? r.s >= 1 || run : r.s >= 2);
      if (show) L.forEach((q, i) => { const done = area === 'marea_1' ? r.s >= 2 : r.s >= 3, on = done || (run && run.area === area && run.lit[i] > run.t), soon = !done && on && area === 'marea_2' && run.lit[i] - run.t < 2.5;
        out.push({ id: 'ta_m1l' + area + i, x: q[0], y: q[1], hw: 16, h: 66, label: null, mark: !done && !on && area === 'marea_2' && !run && i === 0 ? '!' : null, draw: O.lamp(on, soon)(q[0], q[1]), onClick() { if (done) float(q[0], q[1] - 76, LL('水母晃了晃，像在点头', 'The jellyfish sways, as if nodding'), '#bff4ff'); } }); });
      if (run && run.area === area) { const n = run.lit.filter((v) => v > run.t).length; out.push(deco('m1bar', 9000, (c) => (area === 'marea_1' ? bar(c, 480, 582, 300, 1 - run.t / run.total, '#6fe0ff', LL(`点亮 ${n} / ${L.length}　剩 ${Math.max(0, run.total - run.t).toFixed(1)} 秒`, `Lit ${n} / ${L.length}  ·  ${Math.max(0, run.total - run.t).toFixed(1)}s left`)) : bar(c, 480, 582, 300, n / L.length, '#6fe0ff', LL(`同时亮着 ${n} / ${L.length}`, `Lit at once: ${n} / ${L.length}`))))); }
      if (area === 'marea_2' && r.s >= 3) {
        out.push({ id: 'ta_m1boat', x: BOAT[0], y: BOAT[1], hw: 50, h: 52, label: r.s >= 6 ? LL('兰舟', 'The Orla Rowe') : LL('没有人的船', 'Empty Boat'), mark: r.s === 3 || r.s === 4 ? '!' : null, draw: O.boat(BOAT[0], BOAT[1]), onClick: m1Boat });
        if (r.s < 6) out.push(deco('m1shark', BOAT[1] - 1, (c, t) => { const x = BOAT[0] - 84, y = BOAT[1] - 20 + Math.sin(t * 1.8) * 1.5; c.save(); c.beginPath(); c.rect(x - 60, y - 90, 120, 90); c.clip(); G.drawCreature(c, 'tide_2a', x, y + 7, 56, { t, flip: true, noShadow: true }); c.restore(); ell(c, x, y, 24, 4.5); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.6; c.stroke(); }));
      }
      return out;
    },
    tick(w, dt, area) {
      const L = LAMPS[area], r = R('m1'); if (!L || blocked()) return; const p = w.player;
      if (!run && area === 'marea_2' && r.s === 2) { const i = L.findIndex((q) => dist(p, { x: q[0], y: q[1] }) < 36); if (i >= 0 && !(w._taCool > G.t)) { run = { area, lit: L.map(() => 0), t: 0 }; run.lit[i] = burnFor(); note(0); float(L[i][0], L[i][1] - 76, LL('亮了！趁它没灭，下一盏！', 'It\'s lit! Get the next one before it goes out!')); } return; }
      if (!run || run.area !== area) return;
      run.t += dt;
      L.forEach((q, i) => { if (run.lit[i] <= run.t && dist(p, { x: q[0], y: q[1] }) < 36) { run.lit[i] = area === 'marea_1' ? 1e9 : run.t + burnFor(); note(run.lit.filter((v) => v > run.t).length % 5); G.fx.burst(q[0] + 11, q[1] - 43, '#9ff0ff', 12); } });
      const n = run.lit.filter((v) => v > run.t).length;
      if (n === L.length) { run = null; sfx('levelup');
        if (area === 'marea_1') { go('m1', 2); say(TL, [LL('全亮了！你比我还快……比我快一点点。', 'They\'re all lit! You\'re faster than me… A tiny bit faster.'), LL('还差珊瑚浅滩那五盏。那边潮急，灯亮不久就灭，得让它们同时亮着。', 'That leaves the five in the Coral Shallows. The tide\'s fast there and they don\'t stay lit for long, so you need all five going at once.'), LL('为什么非得全亮？……有一条船，要全亮了才肯认这个岸。', 'Why does it have to be all of them? …There\'s a boat that won\'t know this shore unless they\'re all lit.'), LL('是我哥的船。三年前出去的。', 'My brother\'s boat. It went out three years ago.')]); }
        else { go('m1', 3); say('', [LL('五盏灯同时亮起来的那一刻，海面上有什么应了一声。', 'The moment all five lamps are lit together, something out on the water answers.'), LL('一条小船从霞光里慢慢漂了过来，在浅滩上靠了岸。', 'A small boat drifts slowly out of the evening glow and comes to rest in the shallows.'), LL('船上没有人。', 'There\'s no one on it.')]); } return; }
      if (area === 'marea_1' && run.t >= run.total) { run = null; r.miss = (r.miss || 0) + 1; sfx('fail'); G.save(); say(TL, [LL('潮上来了。没事，第一天我只点亮了两盏，还掉进海里一次。', 'The tide\'s in. Never mind. On my first day I only lit two, and I fell in the sea once as well.'), LL('先跑远的，再跑近的，或者反过来。总之别走回头路。', 'Do the far ones first and then the near ones, or the other way around. Just don\'t double back.'), LL('我把灯捂热一点，能多撑一会儿。再来？', 'I\'ll warm the lamps up a bit so they hold out longer. Go again?')]); }
      else if (area === 'marea_2' && n === 0) { run = null; w._taCool = G.t + 2; r.miss2 = (r.miss2 || 0) + 1; sfx('fail'); G.save(); G.ui.toast(LL('灯全灭了。水母们缓了口气，下次会亮得久一点。', 'The lamps have all gone out. The jellyfish have caught their breath, and will stay lit a little longer next time.'), 2600); }
    } });
  STORIES.push({ planet: 'pyra', ents(area) { // the other end of the letter
    const b = R('m1b'); if (area !== 'pyra_1' || step('m1') < 6) return [];
    const say1 = () => { if (b.s === 1) return say(LL('修塔人 汀舟', 'Tower-Mender Rowe'), [LL('别碰那根管子，烫。……塔还没好？知道，知道，在修了。', 'Don\'t touch that pipe, it\'s hot. …Is the tower done yet? I know, I know, I\'m working on it.'), { s: G.S.name, t: LL('有人托我带一页灯油账本给你。', 'Someone asked me to bring you a page from a lamp oil ledger.') }, N(LL('他读完那行字，把纸折好，又打开，又读了一遍。', 'He reads the line, folds the paper, opens it again, and reads it once more.')), LL('她写的是：「灯没灭过。你慢慢攒，别省饭钱。」', 'She wrote: "The lamps never went out. Take your time saving. Don\'t skip meals."'), LL('……这丫头，字还是歪的。', '…That girl. Her writing\'s still crooked.'), LL('你告诉她：塔修好那天，我朝她那边亮三下。让她数着。', 'Tell her this: the day the tower\'s mended, I\'ll flash it her way three times. Tell her to count.')], () => { go('m1b', 2); });
      return say(LL('修塔人 汀舟', 'Tower-Mender Rowe'), [b.s >= 2 ? LL('三下。一下是「到了」，一下是「吃了」，还有一下不告诉你。', 'Three times. One is "I got here." One is "I\'ve eaten." And the last one I\'m not telling you.') : LL('这座塔的火芯总往一边歪。……我在跟塔说话，不是跟你。', 'This tower\'s flame keeps leaning to one side. …I\'m talking to the tower, not to you.')]); };
    return [who('m1bro', WHO.tingzhou, 770, 402, LL('修塔人 汀舟', 'Tower-Mender Rowe'), b.s === 1 ? '!' : null, say1)];
  } });
  log('m1', LL('灯差三刻', 'Lamps Before the Tide'), [LL('「贝壳栈桥」的沙滩上，有个姑娘拎着水母灯，一瘸一拐地在走。去和送灯人汀兰聊聊。', 'On the beach at Seashell Pier, a girl with a jellyfish lamp is limping along. Talk to Orla, the Lamp Runner.'), LL('在「贝壳栈桥」帮汀兰赶在涨潮前点亮七盏水母灯。找她开始。', 'Help Orla light seven jellyfish lamps at Seashell Pier before the tide comes in. Talk to her to start.'), LL('去「珊瑚浅滩」，让五盏水母灯同时亮着。碰亮任意一盏就开始。', 'Go to the Coral Shallows and get all five jellyfish lamps lit at once. Touch any lamp to start.'), LL('一条没有人的小船在「珊瑚浅滩」的海边靠了岸。去看看。', 'A small boat with no one in it has come ashore in the Coral Shallows. Go and take a look.'), () => LL(`给浪鲨仔 3 颗潮汐珠，换它嘴里的瓶子（现有 ${G.itemCount('ore_tide')} 颗，在澜海星的滩上能捡到）。`, `Give the Curlfin 3 Tidal Beads for the bottle in its mouth (you have ${G.itemCount('ore_tide')}; look on the beaches of Marea).`), LL('把瓶子里的信带给「贝壳栈桥」的汀兰。', 'Take the letter in the bottle to Orla at Seashell Pier.'), LL('灯亮着，船就认得岸。', 'While the lamps are lit, the boat knows the shore.')], { coins: 700, items: { cure: 2 } }, ['m_boss_verda']);
  log('m1b', LL('朝她亮三下', 'Three Flashes for Her'), [LL('汀兰有一封回信想托你带走。去「贝壳栈桥」找她。', 'Orla has a reply she\'d like you to carry. Find her at Seashell Pier.'), LL('把账本纸带到炽岩星「余烬营地」，交给在火塔下修灯的汀舟。', 'Take the ledger page to Ember Camp on Ignea, and give it to Rowe, who is mending the lamp under the fire tower.'), LL('回到「贝壳栈桥」，把汀舟的话带给汀兰。', 'Return to Seashell Pier and give Orla Rowe\'s message.'), LL('海平线上闪了三下。', 'Three flashes above the horizon.')], { coins: 900, items: { capsule3: 2 } }, ['ta_m1', 'm_boss_marea']);

  // ================================================================== m2 第四个声部
  const LS = LL('老潜水员 螺叔', 'Old Diver Triton'), M2X = [280, 408], SH = [[436, 486], [482, 502], [582, 502], [630, 480]];
  const VOICE = [{ n: LL('高声部', 'high voice'), d: LL('会飞的，灰扑扑的，翠原遍地都是的那种小鸟', 'One of those dusty little flying birds you see all over Verda'), ok: (m) => /^plain_2/.test(m.sp) }, { n: LL('中声部', 'middle voice'), d: LL('潮系的星灵，它们天生会数拍子', 'A Tide Lumen. They\'re born knowing how to count a beat'), ok: (m) => hasEl(m, 'tide') }, { n: LL('低声部', 'low voice'), d: LL('苔系的星灵，哼起来像树根翻身', 'A Moss Lumen. When they hum, it\'s like roots turning over in their sleep'), ok: (m) => hasEl(m, 'moss') }, { n: LL('火声部', 'fire voice'), d: LL('焰系的星灵。火的声音是「噼啪」，最难合拍，也最暖和', 'A Flame Lumen. Fire goes crackle and pop, so it\'s the hardest to keep in time, and the warmest'), ok: (m) => hasEl(m, 'flame') }];
  (G.needMon = G.needMon || []).push(() => { const r = R('m2'); return r.s === 1 ? [0, 1, 2].filter((k) => !(r.v || {})[k]).map((k) => VOICE[k].ok) : r.s === 3 ? [VOICE[3].ok] : []; }); // must not be released, see js/panels.js
  let song = null; // { seq, i, mode: 'play'|'you', t, lit, round }
  const songGap = 0.62;
  function newSong(len, voices) { const s = []; while (s.length < len) { const v = G.randInt(0, voices - 1); if (s.length > 1 && s[s.length - 1] === v && s[s.length - 2] === v) continue; s.push(v); } if (voices === 4 && !s.includes(3)) s[2] = 3; return s; }
  function m2Talk() {
    const r = R('m2');
    if (r.s === 0) return say(LS, [LL('你听。……听见了没有？', 'Listen. …Do you hear it?'), LL('听不见就对了。这片海，从前是有歌的。', 'If you don\'t, you\'ve got it right. This sea used to have a song.'), LL('四个声部。船老大们不看海图，听歌认水路：高的地方是浅滩，低的地方是深沟。', 'Four voices. The old skippers never looked at a chart. They knew the channels by the song: high for the shallows, low for the deep.'), LL('星光暗下去以后，唱歌的都散了，就剩海沟里那位，一个人唱着四份的活儿。它嗓子都哑了。', 'When the starlight dimmed, the singers scattered. Now there\'s only the one in the trench, doing the work of four by itself. It\'s sung itself hoarse.'), LL('我想把合唱凑回来。壳子我都捞好了，缺嗓子。', 'I want to put the choir back together. I\'ve fished up the shells. What I need is voices.'), LL('你队伍里的星灵，借我听一声？先凑三个：高的、中的、低的。', 'Would you lend me a note from the Lumens on your team? Three to begin with: a high one, a middle one and a low one.')], () => { go('m2', 1); m2Audition(); });
    if (r.s === 1) return m2Audition();
    if (r.s === 2) return say(LS, [LL('排练三遍。壳子怎么响，你就怎么碰，一个都别抢拍。', 'We\'ll rehearse three times. However the shells sound, you touch them the same way. No jumping the beat.'), LL('碰错了没关系，海又不会跑。', 'If you get it wrong, never mind. The sea isn\'t going anywhere.')], () => m2Start(0));
    if (r.s === 3) { const has = G.S.team.some(VOICE[3].ok);
      if (!beaten('pyra')) return say(LS, [LL('三个声部齐了，可第四只壳子怎么都不响。', 'That\'s three voices, but the fourth shell won\'t make a sound, whatever I do.'), LL('第四个声部不是水里的。是火。', 'The fourth voice doesn\'t come from the water. It\'s fire.'), LL('从前每年都有一艘船，从地是热的星球载一团会唱歌的火来。海和火一起唱，水路才又深又暖。', 'Every year, a ship used to bring a singing flame from the planet where the ground is hot. When sea and fire sang together, the channels ran deep and warm.'), LL('你去那边，等山里那位君主认得你了，带一只焰系的伙伴回来。', 'Go there. When the monarch in the mountain has come to know you, bring back a Flame partner.'), LL('没见过大火的火，唱出来是虚的。（赢得炽岩星守护者的认可后再来。）', 'A flame that\'s never seen a great fire sings hollow. (Come back after earning the acknowledgment of Ignea\'s guardian.)')]);
      if (!has) return say(LS, [LL('你身上有硫磺味。见过那位君主了？好，好。', 'You smell of sulfur. You\'ve met the monarch? Good, good.'), LL('把焰系的伙伴带在队伍里，让它来碰碰第四只壳子。', 'Put a Flame partner on your team and let it touch the fourth shell.')]);
      return m2Pick(3); }
    if (r.s === 4) return say(LS, [LL('四个声部，全了。我在水底下等这一天等了十一年。', 'Four voices, all here. I waited eleven years under the water for this day.'), LL('今晚不排练了。这是真的。', 'No rehearsal tonight. This is the real thing.')], () => m2Start(3));
    return say(LS, [LL('听见了没有？……这回听见了吧。', 'Do you hear it? …You hear it this time.'), LL('昨晚有条船没点灯就进了港。船老大说，他闭着眼睛都知道哪儿深哪儿浅。', 'Last night a boat came into harbor without a lamp. The skipper said he could tell deep from shallow with his eyes closed.'), LL('想再来一遍？壳子就在那儿。', 'Want to go again? The shells are right there.')], () => choose(LL('四声部', 'Four Voices'), LL('再合一次刚才那支歌？', 'Sing that song together one more time?'), [{ label: LL('改天', 'Another Day') }, { label: LL('来', 'Let\'s Go'), primary: true, go: () => m2Start(3) }]));
  }
  function m2Audition() {
    const r = R('m2'), got = r.v || (r.v = {}), i = [0, 1, 2].find((k) => !got[k]);
    if (i == null) { go('m2', 2); return say(LS, [LL('高的，中的，低的。……你看它们，站得比船员还齐。', 'High, middle, low. …Look at them, lined up straighter than any crew.'), LL('来，排练。再找我一次，咱们就开始。', 'Right, rehearsal. Come and talk to me again, and we\'ll begin.')]); }
    if (!G.S.team.some(VOICE[i].ok)) return say(LS, [LL(`现在缺${VOICE[i].n}。${VOICE[i].d}。`, `We're short a ${VOICE[i].n}. ${VOICE[i].d}.`), LL('带在队伍里来找我就行，唱完就还你。', 'Just bring it to me on your team. You\'ll have it back as soon as it\'s sung.')]);
    m2Pick(i);
  }
  function m2Pick(i) {
    const r = R('m2'); let m;
    const list = G.S.team.filter(VOICE[i].ok).map((mon_) => G.ui.el('button', { class: 'card', style: 'display:flex;align-items:center;gap:10px;padding:8px 12px;width:100%;margin-bottom:6px;cursor:pointer;text-align:left', onclick: () => {
      m.close(); (r.v = r.v || {})[i] = mon_.sp; sfx('buff'); note(i); G.save();
      say(LS, [N([LL(`${G.monName(mon_)}对着壳子吹了一声口哨，又高又细，像一根银针。`, `${G.monName(mon_)} whistles into the shell, high and thin, like a silver needle.`), LL(`${G.monName(mon_)}低头听了听，跟着浪的节拍哼了起来。`, `${G.monName(mon_)} lowers its head to listen, then hums along with the beat of the waves.`), LL(`${G.monName(mon_)}的声音很低很低，低到沙子在跳。`, `${G.monName(mon_)}'s voice is very, very low, so low that the sand jumps.`), LL(`${G.monName(mon_)}靠近第四只壳子，「噼——啪」。灰白的壳子一下子红了。`, `${G.monName(mon_)} leans in to the fourth shell. Crackle, pop. The ash-gray shell turns red all at once.`)][i]), [LL('就是它！这么小的个子，这么亮的嗓子。', 'That\'s the one! Such a little thing, and such a bright voice.'), LL('嗯。踩得准。是块好料。', 'Mm. Right on the beat. There\'s good stuff in this one.'), LL('……我脚底板都麻了。好嗓子，老天爷，好嗓子。', '…The soles of my feet have gone numb. What a voice. Good heavens, what a voice.'), LL('响了。……它响了。', 'It sounded. …It made a sound.')][i]], () => (i === 3 ? go('m2', 4) : m2Audition()));
    } }, [G.ui.monIcon(mon_.sp, 44), G.ui.el('b', { text: G.monName(mon_) + LL('　Lv.', '  Lv.') + mon_.lv })]));
    m = G.ui.modal({ title: LL(`请谁来唱${VOICE[i].n}？`, `Who will sing the ${VOICE[i].n}?`), compact: true, body: G.ui.el('div', {}, list) });
  }
  function m2Start(round) { if (!inWorld('marea_1')) return; const v = round === 3 ? 4 : 3; song = { round, seq: newSong(round === 3 ? 6 : 3 + round, v), i: -1, mode: 'play', t: 0, lit: -1, litT: 0 }; }
  function m2Hit(k) {
    if (!song || song.mode !== 'you') { const r = R('m2'); if (k < 3 ? r.s >= 2 : r.s >= 4) { note(k); shellLit = { k, t: G.t }; } else float(SH[k][0], SH[k][1] - 50, LL('壳子还是空的', 'This shell is still empty'), '#cfe8ff'); return; }
    note(k); shellLit = { k, t: G.t };
    if (song.seq[song.i] !== k) { sfx('fail'); float(SH[k][0], SH[k][1] - 50, LL('跑调了，再听一遍', 'Off key. Listen again'), '#ffb0a0'); song.mode = 'play'; song.i = -1; song.t = -0.7; return; }
    song.i++; float(SH[k][0], SH[k][1] - 50, `${song.i} / ${song.seq.length}`, '#bff4ff');
    if (song.i < song.seq.length) return;
    const rd = song.round; sfx('levelup');
    if (rd < 2) { song = null; say(LS, [[LL('好！再长一点。', 'Good! A little longer now.'), LL('对，对，就是这样。最后一遍，五个音。', 'Yes, yes, just like that. Last one, five notes.')][rd]], () => m2Start(rd + 1)); return; }
    song = null;
    if (rd === 2) { go('m2', 3); say(LS, [LL('齐了。三个声部，一个音都没掉。', 'That\'s it. Three voices, and not a note dropped.'), LL('……可第四只壳子，还是不响。', '…But the fourth shell still won\'t sound.')], () => m2Talk()); return; }
    if (step('m2') < 5) { show = { t: 0 }; setTimeout(m2Finale, 2600); } else { show = { t: 0 }; G.healAll(); G.emit('heal', {}); G.hud.refresh(); say(LS, [LL('一个音都没掉。', 'Not a note dropped.'), N(LL('歌声从队伍里穿过去，大家都恢复了精神。', 'The song passes through your team, and everyone feels rested.'))]); }
  }
  let shellLit = { k: -1, t: -9 }, show = null;
  function m2Finale() {
    if (!inWorld('marea_1')) return; if (blocked()) { setTimeout(m2Finale, 500); return; }
    say('', [LL('最后一个音落下去。海面安静了一次呼吸那么久。', 'The last note fades. For the length of one breath, the sea is silent.'), LL('然后，海沟的方向传来了回答。', 'Then, from the direction of the trench, comes an answer.'), { s: LL('深海歌者', 'Singer of the Deep'), t: LL('……四个。……是四个。', '…Four. …There are four.') }, N(LL('远处的海面隆起来，一道巨大的影子托着月光，跟着你们的调子，从头唱了一遍。', 'Far out, the sea swells. A vast shadow lifts the moonlight on its back and sings your song through from the beginning.')), N(LL('海岸线上，一盏接一盏，早就熄了的航标自己亮了。', 'Along the coast, one after another, buoys that went dark long ago light up on their own.')), { s: LS, t: LL('十一年前我在海沟里听过半句。就为了那半句，我把头盔摘了，差点没上来。', 'Eleven years ago, down in the trench, I heard half a line of it. For that half a line I took my helmet off, and I nearly didn\'t come back up.') }, { s: LS, t: LL('今天听全了。值。', 'Today I heard the whole thing. It was worth it.') }, { s: LS, t: LL('这两只泡泡，是刚才最后那个音吹出来的。我捞东西捞了一辈子，没捞过比这更好的。拿着。', 'These two bubbles came out of that last note. I\'ve been pulling things out of the water all my life, and never anything better than this. Take them.') }], () => { if (step('m2') < 5) { G.addItem('ta_songcap', 2); sfx('coin'); go('m2', 5); say('', [LL('获得了「歌泡胶囊」×2！', 'Received Songbubble Capsule ×2!')]); } });
  }
  STORIES.push({ planet: 'marea', enter() { song = null; show = null; },
    ents(area) {
      const r = R('m2'); if (area !== 'marea_1') return []; const out = [];
      out.push(who('m2who', WHO.luoshu, M2X[0], M2X[1], LS, song || run ? null : r.s === 0 || r.s === 2 || r.s === 4 || (r.s === 1) ? (r.s === 1 ? '?' : '!') : r.s === 3 && beaten('pyra') ? '!' : null, () => { if (!song && !run) m2Talk(); }));
      if (r.s >= 1) SH.forEach((q, k) => { const lit = shellLit.k === k && G.t - shellLit.t < 0.42, v = (r.v || {})[k];
        out.push({ id: 'ta_m2s' + k, x: q[0], y: q[1], hw: 19, h: 40, label: null, draw: O.shell(k, lit, !v)(q[0], q[1]), onClick: () => m2Hit(k) });
        if (v && G.SPECIES[v]) out.push(deco('m2v' + k, q[1] - 26, (c, t) => G.drawCreature(c, v, q[0], q[1] - 38 - (lit ? 7 : Math.abs(Math.sin(t * 2 + k)) * 2), 48, { t: t + k * 2, flip: k < 2 }))); });
      if (song) out.push(deco('m2bar', 9000, (c) => bar(c, 518, 524, 220, song.mode === 'you' ? song.i / song.seq.length : 0, '#8fd8ff', song.mode === 'you' ? LL(`轮到你了：${song.i} / ${song.seq.length}`, `Your turn: ${song.i} / ${song.seq.length}`) : LL('听……', 'Listen…'))));
      if (show) out.push(deco('m2show', 0, (c, t) => { const k = clamp(show.t / 2, 0, 1) * clamp((22 - show.t) / 2, 0, 1), x = 342, y = 276 + 40 * (1 - k); c.save(); c.beginPath(); c.rect(180, 40, 320, 246); c.clip(); c.globalAlpha = 0.6 * k; G.drawCreature(c, 'tide_4x', x, y + 22, 118, { t, silhouette: true, noShadow: true }); c.globalAlpha = 1; c.globalCompositeOperation = 'lighter'; glow(c, x, y - 60, 110, '#8fe8ff', 0.5 * k); c.restore(); for (let i = 0; i < 5; i++) { const q = (t * 0.3 + i / 5) % 1; ell(c, x, 282, 30 + q * 150, 4 + q * 14); c.strokeStyle = `rgba(230,252,255,${0.7 * k * (1 - q)})`; c.lineWidth = 2; c.stroke(); } }));
      return out;
    },
    tick(w, dt, area) {
      if (area !== 'marea_1') return; if (show) { show.t += dt; if (show.t > 22) show = null; }
      if (!song || song.mode !== 'play' || blocked()) return;
      song.t += dt; if (song.t < songGap) return; song.t = 0; song.i++;
      if (song.i >= song.seq.length) { song.mode = 'you'; song.i = 0; return; }
      const k = song.seq[song.i]; shellLit = { k, t: G.t }; note(k);
    } });
  log('m2', LL('第四个声部', 'The Fourth Voice'), [LL('「贝壳栈桥」的沙滩上，有个老潜水员对着四只海螺发呆。去和螺叔聊聊。', 'On the beach at Seashell Pier, an old diver is staring at four seashells. Talk to Triton.'), (r) => { const i = [0, 1, 2].find((k) => !(r.v || {})[k]); return i == null ? LL('再去找螺叔。', 'Talk to Triton again.') : LL(`把合适的星灵放进队伍，带给「贝壳栈桥」的螺叔。还缺${VOICE[i].n}：${VOICE[i].d}。`, `Put the right Lumen on your team and bring it to Triton at Seashell Pier. Still missing: the ${VOICE[i].n}. ${VOICE[i].d}.`); }, LL('找螺叔开始排练：听清海螺响的顺序，再照样碰一遍，一共三遍。', 'Talk to Triton to start rehearsing. Listen to the order of the shells, then touch them the same way. Three rounds in all.'), () => (beaten('pyra') ? LL('带一只焰系星灵，回「贝壳栈桥」让它试试第四只海螺。', 'Bring a Flame Lumen back to Seashell Pier and let it try the fourth shell.') : LL('第四只海螺要用火来唱。赢得炽岩星守护者的认可后，带一只焰系星灵回来找螺叔。', 'The fourth shell needs fire to sing it. Earn the acknowledgment of Ignea\'s guardian, then bring a Flame Lumen back to Triton.')), LL('四个声部齐了。找螺叔，合一次完整的歌。', 'All four voices are here. Talk to Triton and sing the whole song together.'), LL('海又会唱歌了。', 'The sea can sing again.')], { coins: 1000, items: { potion2: 3 } }, ['m_boss_verda']);

  // ================================================================== p1 一百年的灶火
  const JN = LL('灶婆 椒娘', 'Stovekeeper Pepper'), FL = LL('巡火队长 绯砾', 'Fire-Watch Captain Scarlet'), P1X = [428, 498], POT = [488, 520], FLX = [706, 482];
  const MOTH = [['pyra_1', [[640, 430], [780, 470]]], ['pyra_1', [[868, 545], [736, 372]]], ['pyra_2', [[150, 470], [330, 505]]], ['pyra_2', [[590, 500], [650, 562]]], ['pyra_2', [[300, 370], [570, 392]]]];
  function p1Talk() {
    const r = R('p1');
    if (r.s === 0) return say(JN, [LL('吃饭还早，别往锅里看。', 'It\'s a long way off dinner. Stop looking in the pot.'), LL('……', '…'), LL('……你看见了，是吧。灶是冷的。', '…You saw, didn\'t you. The stove\'s cold.'), LL('这灶火一百一十三年没灭过。第一批人落地那天，就是靠它活下来的。营地里每一盏灯、每一只暖炉，火都是从这儿分出去的。', 'This fire hasn\'t gone out in a hundred and thirteen years. It kept the first people alive, the day they landed. Every lamp in camp, every hand warmer, got its fire from here.'), LL('今天早上，在我手里，灭了。', 'This morning, on my watch, it went out.'), LL('我还没敢告诉赤砂。一到晚饭，全营地就都知道了。', 'I haven\'t dared tell Russet. Come dinnertime, the whole camp will know.'), LL('有种烬蛾，专叼火芯子飞。灶灭了，它们身上兴许还有这灶里的火。帮我找五只来，行不行？它们胆小，扑空了就再追一程。', 'There\'s a kind of cinder moth that steals sparks and flies off with them. They may still be carrying some of this stove\'s fire. Find me five, will you? They\'re shy. If you miss one, go after it again.')], () => { go('p1', 1); G.ui.toast(LL('支线「一百年的灶火」：余烬营地和熔岩河谷出现了烬蛾', 'Side Story "A Hundred-Year Fire": cinder moths have appeared in Ember Camp and the Lava River Vale'), 3200); });
    if (r.s === 1) return say(JN, [LL(`烬蛾找着 ${(r.got || []).length} 只了。营地的喷口边有，河谷里也有。`, `You've found ${(r.got || []).length} of the cinder moths. There are some by the vents in camp, and some in the vale.`), LL('它们身上那点火，是我一百一十三年的老脸。', 'That bit of fire they\'re carrying is a hundred and thirteen years of my good name.')]);
    if (r.s === 2) return say(JN, [LL('五只！快，放这儿，别出气——', 'Five! Quick, put them here, and don\'t breathe…'), N(LL('五点火芯落进灶膛。火苗腾地站了起来，照亮了她的脸。', 'Five sparks drop into the stove. The flame leaps to its feet and lights up her face.')), N(LL('然后它晃了晃，又缩成了一缕烟。', 'Then it wavers, and shrinks into a thread of smoke.')), LL('……火是火。可它不认这口灶。', '…It\'s fire, all right. But it doesn\'t know this stove.'), LL('老话说，头一灶火不是点着的，是两个人赌气赌出来的。一个说点不着，一个偏要点。往后每年分火，都得先痛痛快快比一场，火才肯跟人走。', 'The old folks say the first stove fire wasn\'t lit, it was argued into being. One said it couldn\'t be done, and the other wouldn\'t have it. Ever since, before fire is shared, two people have to have a good, honest match, or it won\'t go with anyone.'), LL('二十年前，有个丫头比赢了我，把火分走了。那是最后一回。', 'Twenty years ago, a girl beat me and carried her share away. That was the last time.'), LL('她叫绯砾，在熔岩河谷巡火。……你别说是我让你去的。', 'Her name\'s Scarlet. She\'s on fire watch in the Lava River Vale. …Don\'t tell her I sent you.')], () => { G.fx.burst(POT[0], POT[1] - 20, '#ff9a3c', 20); go('p1', 3); });
    if (r.s === 3) return say(JN, [LL('见着她了？她瘦没瘦？', 'You\'ve seen her? Has she got thin?'), LL('……我就是随口一问。', '…I\'m only asking.')]);
    return say(JN, [LL('她现在每天傍晚都回来，嫌我盐放多了。', 'She comes back every evening now, and complains I put in too much salt.'), LL('盐哪里多了。二十年前也是这么放的。', 'Too much salt, my foot. It\'s what I put in twenty years ago.'), LL('灶上有汤，自己盛。', 'There\'s soup on the stove. Help yourself.')]);
  }
  function p1Pot() {
    const r = R('p1');
    if (r.s < 4) return say('', [LL('灶膛里只有灰。伸手摸一摸，还剩一点点温。', 'There\'s nothing but ash in the stove. Put your hand in, and there\'s still a little warmth.')]);
    if (r.s === 4) return say('', [N(LL('椒娘背对着灶，在切一根早就切完了的萝卜。', 'Pepper has her back to the stove. She is slicing a radish that was finished long ago.')), { s: FL, t: LL('……锅盖还是朝左放。你一点没变。', '…You still set the lid down on the left. You haven\'t changed a bit.') }, { s: JN, t: LL('你倒是变了。门牙补上了。', 'Well, you have. You got that front tooth fixed.') }, N(LL('谁也没有再说话。绯砾蹲下来，打开灯笼，用手护着，把那一点火送进灶膛。', 'Neither says any more. Scarlet crouches, opens her lantern, and, sheltering it with her hand, passes that bit of fire into the stove.')), N(LL('这一次火苗没有晃。它往左歪了歪，又往右歪了歪，像在认门。然后，稳稳地站住了。', 'This time the flame doesn\'t waver. It leans to the left, then to the right, as if finding its way around the house. Then it stands, quite steady.')), { s: FL, t: LL('那年我走，是因为你说我的火太急，做不了饭。', 'I left that year because you said my fire was too hasty to cook with.') }, { s: JN, t: LL('是急。……可今天要是不急，就赶不上晚饭了。', 'It was hasty. …But if it weren\'t hasty today, we\'d never make dinner.') }, { s: JN, t: LL('坐下。都坐下。巡航员，你也坐下，第一碗是你的。', 'Sit down. All of you, sit. You too, Wayfarer. The first bowl is yours.') }], () => { r.at = Date.now(); G.addItem('ta_soup', 2); G.healAll(); G.emit('heal', {}); sfx('levelup'); go('p1', 5); say('', [LL('老灶重新点燃了！获得了「百年灶汤」×2，队伍里的星灵都吃饱了。', 'The old stove is burning again! Received Century Stove Soup ×2, and every Lumen on your team has eaten its fill.'), LL('（以后可以常来盛汤。）', '(Come back for more soup any time.)')]); });
    G.healAll(); G.emit('heal', {}); sfx('heal'); G.hud.refresh();
    const ready = !r.at || Date.now() - r.at > 15 * 60 * 1000 || Date.now() < r.at;
    if (ready && G.itemCount('ta_soup') < 3) { r.at = Date.now(); G.addItem('ta_soup', 1); G.save(); return say('', [LL('锅里咕嘟咕嘟响。队伍里的星灵都恢复了精神。', 'The pot bubbles away. Every Lumen on your team feels rested.'), LL('椒娘往你手里塞了一碗带走的：「百年灶汤」×1。', 'Pepper pushes a bowl into your hands to take with you: Century Stove Soup ×1.')]); }
    return say('', [LL('锅里咕嘟咕嘟响。队伍里的星灵都恢复了精神。', 'The pot bubbles away. Every Lumen on your team feels rested.'), LL('（新的一锅还在熬，过一会儿再来盛。）', '(The next pot is still simmering. Come back for a bowl in a while.)')]);
  }
  function p1Fei() {
    const r = R('p1');
    if (r.s < 3) return say(FL, [LL('站住。前面那条河，昨天还没有这么宽。', 'Stop there. That river wasn\'t this wide yesterday.'), LL('走桥。看着脚下，别看火。火会让人想靠近。', 'Take the bridge. Watch your feet, not the fire. Fire makes people want to get closer.')]);
    if (r.s > 3) return say(FL, [r.s === 4 ? LL('走吧。你先，我随后就到。……我先把鞋擦一擦。', 'Go on. You first, I\'ll be right behind you. …Just let me wipe my shoes.') : LL('她盐还是放多了。', 'She still puts in too much salt.'), r.s === 4 ? LL('（回余烬营地的老灶边看看。）', '(Go and look by the old stove in Ember Camp.)') : LL('不过火候，我服。', 'But the way she handles a fire, I can\'t argue with.')]);
    say(FL, [LL('灶灭了？', 'The stove\'s gone out?'), N(LL('她手里的灯笼晃了一下。灯笼里的火，和老灶的一样，心子是蓝的。', 'The lantern in her hand sways. The fire inside is like the old stove\'s: blue at the heart.')), LL('……她让你来的？没让？那就是让了。', '…Did she send you? She didn\'t? Then she did.'), LL('她怎么不自己来。二十年，四里地。', 'Why doesn\'t she come herself. Twenty years, and it isn\'t two miles.'), LL('火可以还她。但分火有分火的规矩：痛痛快快比一场，火才认人。', 'She can have the fire back. But sharing fire has its rules: a good, honest match, or it won\'t know anyone.'), LL('她教我的。来。', 'She\'s the one who taught me that. Come on.')], () => choose(LL('分火的规矩', 'The Rules of Sharing Fire'), LL('和绯砾的三只星灵比一场？', 'Take on Scarlet\'s three Lumens?'), [{ label: LL('准备一下', 'Get Ready') }, { label: LL('来！', 'Let\'s Go!'), primary: true, go: () => {
      const lv = clamp(Math.round(teamTop()) - 1, 19, 38), team = [['flame_2a', lv - 1], ['flame_1a', lv - 1], ['flame_3a', lv]];
      G.startBattle({ kind: 'trainer', name: FL, foes: team.map(([sp, l]) => { const m = G.makeMon(stageAt(sp, l), l); m.atkMul = 0.85; return m; }), canCatch: false, canRun: true, backdrop: world().area.backdrop, onEnd: (res) => {
        if (!res || !res.win) return; go('p1', 4);
        after('pyra_2', () => say(FL, [LL('哈……哈哈。痛快。', 'Ha… hahaha. That felt good.'), LL('你刚才最后那一下，跟她当年一模一样。不讲道理。', 'That last move of yours was just like her, back in the day. No manners at all.'), N(LL('她低头看着灯笼。火苗已经朝营地的方向歪了过去。', 'She looks down at the lantern. The flame is already leaning toward the camp.')), LL('你看，它自己想回去了。', 'See? It wants to go home.'), LL('……我也回去一趟。告诉她把锅盖放好。（去余烬营地的老灶边。）', '…I\'ll go back too, just for a bit. Tell her to put that lid on straight. (Go to the old stove in Ember Camp.)')]));
      } });
    } }]));
  }
  STORIES.push({ planet: 'pyra',
    ents(area) {
      const r = R('p1'), out = [];
      if (area === 'pyra_1') {
        out.push(who('p1who', WHO.jiaoniang, P1X[0], P1X[1], JN, r.s === 0 || r.s === 2 ? '!' : null, p1Talk));
        out.push(thing('p1pot', O.pot(r.s >= 5), POT[0], POT[1], r.s >= 5 ? LL('百年老灶', 'Century Stove') : null, r.s === 4 ? '!' : null, p1Pot, { hw: 24, h: 46 }));
        if (r.s >= 4) out.push(who('p1fei', WHO.feili, 566, 520, FL, null, () => (r.s === 4 ? p1Pot() : p1Fei())));
      }
      if (area === 'pyra_2' && r.s < 4) out.push(who('p1fei', WHO.feili, FLX[0], FLX[1], FL, r.s === 3 ? '!' : null, p1Fei));
      if (r.s === 1) MOTH.forEach((m, i) => { if (m[0] !== area || (r.got || []).includes(i)) return; const hop = (r.hop || {})[i] || 0, q = m[1][hop];
        out.push(thing('p1m' + i, O.moth, q[0], q[1], LL('烬蛾', 'Cinder Moth'), null, () => {
          if (hop === 0) { (r.hop = r.hop || {})[i] = 1; G.fx.burst(q[0], q[1] - 30, '#ffb45a', 12); sfx('miss'); float(q[0], q[1] - 60, LL('扑——它飞走了', 'Whoosh, it flies off'), '#ffd8a0'); return; }
          (r.got = r.got || []).push(i); sfx('ore'); G.fx.burst(q[0], q[1] - 30, '#ffe27a', 18); float(q[0], q[1] - 60, LL(`烬蛾 ${r.got.length} / 5`, `Cinder moths ${r.got.length} / 5`));
          if (r.got.length >= 5) { go('p1', 2); say('', [LL('第五只烬蛾停在你的手套上，翅膀一开一合。五点火芯，都是蓝心子的。', 'The fifth cinder moth settles on your glove, its wings opening and closing. Five sparks, every one of them blue at the heart.'), LL('（带回余烬营地，交给椒娘。）', '(Take them back to Pepper in Ember Camp.)')]); } else G.save();
        }, { h: 52 })); });
      return out;
    } });
  log('p1', LL('一百年的灶火', 'A Hundred-Year Fire'), [LL('「余烬营地」的老灶边，厨娘用身子挡着锅，不让人看。去和灶婆椒娘聊聊。', 'By the old stove in Ember Camp, the cook is standing in front of the pot so no one can see it. Talk to Pepper, the Stovekeeper.'), (r) => { const g = r.got || [], a = MOTH.filter((m, i) => m[0] === 'pyra_1' && !g.includes(i)).length; return LL(`追上五只叼着火芯的烬蛾（${g.length}/5）。余烬营地还有 ${a} 只，熔岩河谷还有 ${5 - g.length - a} 只。它们会飞走一次，再追就好。`, `Catch five cinder moths carrying sparks (${g.length}/5). Left in Ember Camp: ${a}. Left in the Lava River Vale: ${5 - g.length - a}. Each will fly off once. Just go after it again.`); }, LL('把五只烬蛾带给「余烬营地」的椒娘。', 'Take the five cinder moths to Pepper in Ember Camp.'), LL('去「熔岩河谷」的河对岸找巡火队长绯砾，按分火的规矩比一场。', 'Find Fire-Watch Captain Scarlet across the river in the Lava River Vale, and have a match by the rules of sharing fire.'), LL('绯砾提着灯笼回来了。去「余烬营地」的老灶边看看。', 'Scarlet has come back with her lantern. Go and look by the old stove in Ember Camp.'), LL('老灶又烧起来了。', 'The old stove is burning again.')], { coins: 1200, items: { revive: 1 } }, ['m_boss_marea']);

  // ================================================================== p2 九年没开的花
  const SM = LL('种花人 砂茉', 'Flower-Grower Jessamy'), P2X = [370, 402], BED = [288, 408], P2F = [268, 474], RIVER = [[968, 420], [860, 402], [740, 414], [610, 434], [490, 470], [400, 530], [352, 606]];
  let cub = null, cubLeft = false; // escort state { x, y, area, heat, path, pt, wait }
  const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = clamp(((p.x - a[0]) * dx + (p.y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(p.x - a[0] - dx * k, p.y - a[1] - dy * k); };
  const gust = () => { const q = G.t % 9; return q < 1.2 ? 'warn' : q < 3.6 ? 'blow' : ''; };
  function p2Talk() {
    const r = R('p2');
    if (r.s === 0) return say(SM, [LL('小心脚下，那一格是第四百一十二号。', 'Mind your feet. That square is number four hundred and twelve.'), LL('……是种子的编号。我是种花的。在炽岩星种花，对，你没听错，你可以笑了，大家都笑过了。', '…That\'s a seed number. I grow flowers. On Ignea, yes, you heard me. You can laugh now. Everyone else has.'), LL('九年，试了四百多种，一棵都没活。不是土的问题，也不是热的问题。我到现在都不知道是什么问题。', 'Nine years, over four hundred kinds, and not one has lived. It isn\'t the soil, and it isn\'t the heat. I still don\'t know what it is.'), LL('昨天夜里起了大风，河谷那边有个声音，很细，像叶子在哭。', 'There was a big wind last night, and a voice over by the vale. Very thin, like a leaf crying.'), LL('炽岩星没有叶子。所以我想，是不是风又把谁家的小家伙吹来了。', 'There are no leaves on Ignea. So I wondered if the wind had blown in someone\'s little one again.'), LL('我得守着这眼泉，它一天只冒三回水。你能去看看吗？', 'I have to stay with this spring. It only rises three times a day. Could you go and look?')], () => { go('p2', 1); G.ui.toast(LL('支线「九年没开的花」：去熔岩河谷找哭声的主人', 'Side Story "Nine Years Without a Bloom": find who is crying in the Lava River Vale'), 3200); });
    if (r.s === 1 || r.s === 2) return say(SM, [r.s === 1 ? LL('哭声在熔岩河谷，靠近大晶石的那一片。', 'The crying is in the Lava River Vale, over by the big crystal.') : LL('一只芽芽甲？！带它来泉边，快。热浪起来的时候别往前赶，让它贴着你躲。', 'A Budhorn?! Bring it to the spring, quickly. When the hot wind comes up, don\'t push on. Let it shelter against you.')]);
    if (r.s === 3) return say(SM, [LL('它睡得很沉。背上掉下来好多小东西，我数了，有三十一粒。', 'It\'s fast asleep. All sorts of little things have dropped off its back. I counted thirty-one.'), LL('都是种子。……是它自己带来的。', 'They\'re seeds. …It brought them itself.'),
      beaten('volta') ? LL('雨来过了。你快来看苗床。', 'The rain has been. Come quickly, look at the seedbed.') : LL('泉水一天三回，不够。它们要一场真正的雨，可这里只有打雷的云从天边路过，从不肯下来。', 'Three risings of the spring a day isn\'t enough. They want real rain, but all we get are thunderclouds passing on the horizon, and they never come down.'), beaten('volta') ? N(LL('苗床的方向有一点绿。', 'There is a hint of green over by the seedbed.')) : LL('听说管那些云的，在一颗整天打雷的星球上。你要是见着它，替我问一声：能不能分一片云给炽岩。（赢得霆云星守护者的认可后再来。）', 'They say whoever minds those clouds lives on a planet where it thunders all day. If you ever meet it, ask it for me: could Ignea have one cloud? (Come back after earning the acknowledgment of Volta\'s guardian.)')]);
    return say(SM, [LL('第四百一十三号，开了。我把前面四百一十二个编号都擦掉了。', 'Number four hundred and thirteen has bloomed. I\'ve wiped out the other four hundred and twelve numbers.'), LL('九年里我天天问它们：你们为什么不开。', 'For nine years I asked them every day: why won\'t you bloom?'), LL('原来它们也一直在问我：有没有水，有没有伴。', 'And all that time they were asking me: is there water? Is there company?'), LL('你渴了就来坐坐。这儿现在有阴凉了。', 'Come and sit when you\'re thirsty. There\'s shade here now.')]);
  }
  function p2Find() {
    say('', [LL('晶石的影子里缩着一小团绿。一只芽芽甲，叶子全卷了起来，比一般的小得多。', 'A small ball of green is huddled in the crystal\'s shadow. It\'s a Budhorn, much smaller than most, with all its leaves curled up.'), LL('看见你，它往石头缝里又挤了挤，然后实在没力气了，只好看着你。', 'When it sees you, it squeezes further into the crack. Then it has no strength left, and can only look at you.'), LL('（它太干了，得先润一润。）', '(It\'s too dry. It needs some moisture first.)')], () => {
      const tide = G.S.team.find((m) => m.hp > 0 && hasEl(m, 'tide')), pot = ['potion', 'potion2'].find((k) => G.itemCount(k) > 0);
      const ok = (line) => { go('p2', 2); cub = { x: P2F[0], y: P2F[1], area: 'pyra_2', heat: 0, path: [], pt: 0 }; sfx('heal'); say('', [line, LL('卷着的叶子慢慢松开一片。它从石缝里爬出来，用头顶了顶你的靴子。', 'One curled leaf slowly loosens. It climbs out of the crack and bumps your boot with its head.'), LL('（带它过桥，去炎心火山口的温泉边。它走得慢；热浪刮来的时候停下来，让它贴着你。）', '(Take it over the bridge to the warm spring in Flameheart Crater. It walks slowly. When the hot wind blows, stop and let it stay close to you.)')]); };
      if (!tide && !pot) return say('', [LL('你身上没有能润湿它的东西。（带一只潮系星灵，或一瓶修复喷雾来。）', 'You have nothing to moisten it with. (Bring a Tide Lumen or a Mending Spray.)')]);
      choose(LL('怎么帮它？', 'How will you help?'), LL('它的叶子干得一碰就响。', 'Its leaves are so dry they crackle at a touch.'), [{ label: LL('先离开', 'Leave for Now') }, pot && { label: LL(`用掉 1 份${G.ITEMS[pot].name}`, `Use 1 ${G.ITEMS[pot].name}`), primary: !tide, go: () => { G.addItem(pot, -1); ok(LL('你把药液倒在手心，一点一点抹在它的叶子上。', 'You pour the medicine into your palm and dab it onto the leaves, a little at a time.')); } }, tide && { label: LL(`请${G.monName(tide)}帮忙`, `Ask ${G.monName(tide)} to help`), primary: true, go: () => ok(LL(`${G.monName(tide)}鼓起腮帮，吐出一层细细的雾。芽芽甲在雾里打了个滚。`, `${G.monName(tide)} puffs out its cheeks and breathes a very fine mist. The Budhorn rolls over in it.`)) }].filter(Boolean));
    });
  }
  function p2Arrive() {
    go('p2', 3); cub = null; sfx('levelup');
    say('', [LL('芽芽甲看见了水。它愣了一下，然后一头扎了进去，只剩两片叶子露在外面。', 'The Budhorn sees the water. It stares for a moment, then dives in headfirst, until only two leaves are showing.'), { s: SM, t: LL('……绿的。', '…It\'s green.') }, { s: SM, t: LL('我九年没见过这个颜色了。', 'I haven\'t seen that color in nine years.') }, N(LL('它喝饱了，爬上岸，绕着苗床走了一圈，在正中间刨了个坑，躺下来，睡着了。', 'When it has drunk its fill, it climbs out, walks once around the seedbed, digs a hole right in the middle, lies down, and falls asleep.')), N(LL('从它背上的苔里，抖落出一粒、两粒、好多粒小小的种子。', 'From the moss on its back, small seeds shake loose. One, two, a great many.')), { s: SM, t: LL('你别走远。不，你走吧，走多远都行。……过些日子，一定要回来看看。', 'Don\'t go far. No, go, go as far as you like. …But in a while, you have to come back and see.') }]);
  }
  function p2Bloom() {
    say('', [LL('从霆云星飘来的第一片雨云，在这里停了三天。', 'The first rain cloud to drift over from Volta stayed here for three days.'), LL('苗床不见了。泉眼四周铺着厚厚的一圈绿，开满了没有名字的小花，花心是火的颜色。', 'The seedbed is gone. A thick ring of green surrounds the spring, full of little flowers without a name, their centers the color of fire.'), LL('花丛里站起来一个身影。是那只小芽芽甲，它长大了，肩上的藤比你的手腕还粗。它低头，还是用头顶了顶你的靴子。', 'A figure stands up among the flowers. It\'s the little Budhorn. It has grown, and the vines on its shoulders are thicker than your wrist. It lowers its head and, just as before, bumps your boot.'), { s: SM, t: LL('它每天天不亮就去河谷口站着，往天上看。我想，它是在等一条船。', 'Every day before dawn it goes and stands at the mouth of the vale, looking up at the sky. I think it\'s been waiting for a ship.') }, { s: SM, t: LL('花留下，它跟你走。我们商量过了，它点了头。', 'The flowers stay, and it goes with you. We talked it over, and it nodded.') }, { s: SM, t: LL('对了，花有名字了。叫「归雨」。', 'Oh, and the flowers have a name now. They\'re called homerain.') }], () => { const t = giveMon('moss_1b', Math.max(24, Math.min(36, Math.round(teamTop()) - 3)), LL('归雨', 'Homerain'), 28); go('p2', 4); say('', [LL('藤钳甲「归雨」成为了你的伙伴！' + t, 'Homerain the Vinehorn is now your partner!' + t), LL('（绿洲会一直在这里。累了就来歇一歇。）', '(The oasis will always be here. Come and rest when you\'re tired.)')]); });
  }
  STORIES.push({ planet: 'pyra',
    enter(area) {
      const r = R('p2'); if (r.s !== 2) { cub = null; return; }
      const w = world(), near = cub && cub.near;
      if (area === 'pyra_3' && near) { cub.area = area; cub.x = w.player.x - 26; cub.y = w.player.y + 10; cub.heat = 0; cub.path = []; }
      else { if (area === 'pyra_3' || (cub && cub.area !== area)) cubLeft = true; cub = { x: P2F[0], y: P2F[1], area: 'pyra_2', heat: 0, path: [], pt: 0 }; }
      if (cubLeft && area === 'pyra_3') { cubLeft = false; setTimeout(() => G.ui.toast(LL('芽芽甲没有跟上来，它还在熔岩河谷等你。', 'The Budhorn didn\'t keep up. It\'s still waiting for you in the Lava River Vale.'), 3000), 700); }
    },
    ents(area) {
      const r = R('p2'), out = [], [bx, by] = BED;
      if (area === 'pyra_3') {
        const ready = r.s === 3 && beaten('volta');
        out.push(who('p2who', WHO.shamo, P2X[0], P2X[1], SM, r.s === 0 ? '!' : null, p2Talk));
        if (r.s >= 4) out.push(deco('p2oas', 1, (c, t) => drawOasis(c, bx, by, t)), thing('p2spot', art(() => {}), bx, by, LL('归雨绿洲', 'Homerain Oasis'), null, () => { G.healAll(); G.emit('heal', {}); sfx('heal'); G.hud.refresh(); say('', [LL('你在花丛边坐下。热风吹到这里，忽然就凉了。', 'You sit down beside the flowers. The hot wind gets this far, and suddenly it\'s cool.'), LL('队伍里的星灵都恢复了精神。', 'Every Lumen on your team feels rested.')]); }, { hw: 40, h: 26 }));
        else out.push(thing('p2bed', O.bed(r.s === 3 ? 1 : 0), bx, by, ready ? LL('冒绿的苗床', 'Greening Seedbed') : null, ready ? '!' : null, () => (ready ? p2Bloom() : say('', [r.s === 3 ? LL('小芽芽甲睡在坑里，叶子随着呼吸一开一合。', 'The little Budhorn is asleep in the hole, its leaves opening and closing as it breathes.') : LL('一小块筛得很细的灰土，插满了写着编号的小木牌。最后一块是 412。', 'A small patch of finely sifted ash, stuck full of little numbered wooden signs. The last one says 412.')])), { hw: 28, h: 22 }));
      }
      if (area === 'pyra_2' && r.s === 1) out.push(mon('p2find', 'moss_1a', P2F[0], P2F[1], 48, {}, { label: LL('细细的哭声', 'A Thin Crying Sound'), mark: '?', onClick: p2Find }));
      if (r.s === 2 && !cub) cub = { x: P2F[0], y: P2F[1], area: 'pyra_2', heat: 0, path: [], pt: 0 };
      if (r.s === 2 && cub && cub.area === area) {
        out.push({ id: 'ta_p2cub', x: cub.x, y: cub.y, hw: 0.01, h: 0.01, draw: (c, t) => { G.drawCreature(c, 'moss_1a', cub.x, cub.y - (cub.go ? Math.abs(Math.sin(t * 9)) * 3 : 0), 52, { t, flip: cub.dir > 0 }); if (area === 'pyra_2') bar(c, cub.x, cub.y - 52, 46, cub.heat / 100, cub.heat > 60 ? '#ff5a3a' : '#ffb347', ''); if (cub.near && gust() === 'blow') { ell(c, world().player.x, world().player.y - 20, 60, 46); c.strokeStyle = 'rgba(190,240,255,0.6)'; c.lineWidth = 2; c.stroke(); } } });
        const g = gust(); if (area === 'pyra_2' && g) out.push(deco('p2gust', 8000, (c, t) => { const k = g === 'warn' ? 0.35 : 1; c.save(); c.fillStyle = `rgba(255,110,40,${0.13 * k})`; c.fillRect(0, 300, 960, 300); for (let i = 0; i < 26; i++) { const y = 326 + (i * 67) % 260, x = ((t * (520 + (i % 5) * 90) + i * 211) % 1200) - 160; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 40, y - 6, x + 90, y + Math.sin(t * 5 + i) * 5); c.strokeStyle = `rgba(255,${170 + (i % 3) * 30},110,${0.5 * k})`; c.lineWidth = 2; c.stroke(); } c.restore(); bar(c, 480, 582, 260, 0, '#fff', g === 'warn' ? LL('热浪要来了，停下来！', 'Hot wind coming. Stop!') : LL('热浪！让它贴着你', 'Hot wind! Keep it close to you')); }));
      }
      return out;
    },
    tick(w, dt, area) {
      const r = R('p2'); if (r.s !== 2 || !cub || cub.area !== area || blocked()) return;
      const p = w.player, d = dist(p, cub), g = area === 'pyra_2' ? gust() : ''; cub.near = d < 150;
      cub.go = false; cub.pt -= dt;
      if (d > 46 && d < 260 && !(g === 'blow' && d > 62 && cub.heat > 80)) {
        if (cub.pt <= 0) { cub.pt = 0.35; const nv = w.T.nav; cub.path = nv.path(nv.free(cub.x, cub.y) ? cub : nv.nearest(cub.x, cub.y, p), { x: p.x, y: p.y }); }
        let s = 78 * dt; while (s > 0 && cub.path.length) { const q = cub.path[0], l = dist(cub, q); if (Math.abs(q.x - cub.x) > 1) cub.dir = q.x > cub.x ? 1 : -1; if (l <= s) { cub.x = q.x; cub.y = q.y; cub.path.shift(); s -= l; } else { cub.x += (q.x - cub.x) / l * s; cub.y += (q.y - cub.y) / l * s; s = 0; } cub.go = true; }
      } else if (d >= 260 && cub.pt <= 0) { cub.pt = 3; float(cub.x, cub.y - 60, LL('它停下来，小声叫你', 'It stops and calls to you softly'), '#d8ffb0'); }
      if (area === 'pyra_2') {
        let lava = 1e9; for (let i = 0; i < RIVER.length - 1; i++) lava = Math.min(lava, segD(cub, RIVER[i], RIVER[i + 1]));
        const safe = d < 66; let v = safe ? -14 : 3; if (lava < 62) v += 9; if (g === 'blow') v += safe ? 4 : 34; cub.heat = clamp(cub.heat + v * dt, 0, 100);
        if (cub.heat >= 100) { cub = { x: P2F[0], y: P2F[1], area, heat: 0, path: [], pt: 0 }; sfx('fail'); say('', [LL('芽芽甲卷成了一团，再也走不动了。你把它抱回晶石的影子里，等它缓过来。', 'The Budhorn has curled into a ball and can\'t take another step. You carry it back to the crystal\'s shadow and wait for it to recover.'), LL('（离它近一点；热浪刮起来就停下，让它贴着你。过桥的时候别磨蹭。）', '(Stay closer to it. When the hot wind comes up, stop and let it stay close to you. Don\'t dawdle on the bridge.)')]); }
      } else if (dist(cub, { x: BED[0], y: BED[1] }) < 74) p2Arrive();
    } });
  log('p2', LL('九年没开的花', 'Nine Years Without a Bloom'), [LL('「炎心火山口」的温泉边，有人蹲在地上给灰土浇水。去和种花人砂茉聊聊。', 'By the warm spring in Flameheart Crater, someone is crouching to water a patch of ash. Talk to Jessamy, the Flower-Grower.'), LL('去「熔岩河谷」左侧的大晶石旁，找到那个细细的哭声。', 'Go to the big crystal on the left side of the Lava River Vale and find where that thin crying is coming from.'), LL('带芽芽甲走过「熔岩河谷」的桥，到「炎心火山口」的温泉苗床边。它走得慢，热浪来时停下，让它贴着你。', 'Lead the Budhorn over the bridge in the Lava River Vale to the seedbed by the warm spring in Flameheart Crater. It walks slowly. When the hot wind comes, stop and let it stay close to you.'), () => (beaten('volta') ? LL('雨云从霆云星飘来了。回「炎心火山口」看看苗床。', 'A rain cloud has drifted over from Volta. Return to Flameheart Crater and look at the seedbed.') : LL('种子在等一场雨。赢得霆云星守护者的认可，雨云就会飘到炽岩星，到时候回来看看。', 'The seeds are waiting for rain. Earn the acknowledgment of Volta\'s guardian, and a rain cloud will drift over to Ignea. Come back and see it then.')), LL('炽岩星开了第一片花。', 'The first flowers have bloomed on Ignea.')], { coins: 1500, items: { potion3: 1 } }, ['m_boss_marea']);

  G.tales_a = { R, step, go, run: () => run, song: () => song, cub: () => cub, LAMPS, SH, MOTH, V1, BED, watch: () => watch }; // for tests
  }
})();
