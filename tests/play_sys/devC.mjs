import { serve, launch, shotDir } from './b.mjs'; import path from 'node:path';
const { srv, url } = await serve();
const shot = (p, n) => p.screenshot({ path: path.join(shotDir, n + '.png') });
const SETUP = () => { G.addMon(G.makeMon('moss_1a', 14)); G.addMon(G.makeMon('flame_2a', 11)); G.addMon(G.makeMon('tide_1a', 9)); G.S.started = true; G.S.flags.ship_intro = 1; G.S.flags.boss_verda = 1; G.S.coins = 3000; G.addItem('potion2', 3); G.addItem('capsule2', 3); G.save(); };
const devices = [
  ['1920x1080', { viewport: { width: 1920, height: 1080 } }, false],
  ['1366x768', { viewport: { width: 1366, height: 768 } }, false],
  ['960x600', { viewport: { width: 960, height: 600 } }, false],
  ['768x1024p', { viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, true],
  ['390x844p', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }, true],
  ['844x390l', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }, true],
];
const tap = async (p, touch, x, y) => (touch ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
const L2S = (p) => p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height, s: G.scale }; });
for (const [name, opts, touch] of devices) {
  const b = await launch(opts); const p = b.page; await p.goto(url); await p.waitForTimeout(700);
  const g = await p.evaluate(() => ({ iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, vv: visualViewport && [visualViewport.width, visualViewport.height, visualViewport.scale], dpr: devicePixelRatio }));
  const r = await L2S(p);
  const cx = r.l + r.w / 2, cy = r.t + r.h / 2;
  console.log(`\n### ${name}: inner ${g.iw}x${g.ih} dpr${g.dpr} vv ${JSON.stringify(g.vv)} | stage rect ${r.w.toFixed(0)}x${r.h.toFixed(0)} at (${r.l.toFixed(0)},${r.t.toFixed(0)}) scale ${r.s.toFixed(3)} | centre offset (${(cx - g.iw / 2).toFixed(1)},${(cy - g.ih / 2).toFixed(1)}) | doc scroll ${g.sw}x${g.sh} overflow=${g.sw > g.iw || g.sh > g.ih}`);
  await shot(p, `C_${name}_title`);
  // title: tap 新的旅程 / 继续 via mapped coordinates
  await p.evaluate(SETUP); await p.reload(); await p.waitForTimeout(700);
  const bt = await p.evaluate(() => [...document.querySelectorAll('#ui button')].map((x) => { const q = x.getBoundingClientRect(); return { t: x.innerText.replace(/\s+/g, ' ').slice(0, 14), x: q.x + q.width / 2, y: q.y + q.height / 2, w: q.width, h: q.height }; }));
  const cont = bt.find((x) => /继续/.test(x.t));
  await tap(p, touch, cont.x, cont.y); await p.waitForTimeout(700);
  console.log('  tap 继续旅程 →', await p.evaluate(() => G.sceneName), `(button ${cont.w.toFixed(0)}x${cont.h.toFixed(0)} css px on screen)`);
  await shot(p, `C_${name}_ship`);
  // walk in ship: tap a floor point (logical 700,500) and see player move
  const before = await p.evaluate(() => { const s = G.scene; return JSON.stringify(s.sh ? s.sh.p : null); });
  const pt = (lx, ly) => [r.l + lx * r.s, r.t + ly * r.s];
  // find hotspot '星图' by tapping it: logical (480,432)
  await tap(p, touch, ...pt(480, 440)); await p.waitForTimeout(2500);
  console.log('  tap 星图 hotspot (logical 480,440) → scene', await p.evaluate(() => G.sceneName));
  await shot(p, `C_${name}_starmap`);
  // enter world via API, walk by tap
  await p.evaluate(() => { G.ui.clear(); G.go('world', { planet: 'verda', area: 'verda_3' }); }); await p.waitForTimeout(1500);
  const pos0 = await p.evaluate(() => { const st = G.scene.state || null; return null; });
  const getP = () => p.evaluate(() => { const s = G.scene; for (const k of Object.keys(s)) { } return null; });
  await tap(p, touch, ...pt(700, 500)); await p.waitForTimeout(250); await shot(p, `C_${name}_world_tap_a`); await p.waitForTimeout(2200); await shot(p, `C_${name}_world`);
  // battle
  await p.evaluate(() => { G.ui.clear(); G.startBattle({ kind: 'wild', foes: [G.makeMon('moss_2a', 8)], canCatch: true, canRun: true, backdrop: { theme: 'forest', variant: 0, seed: 1 } }); }); await p.waitForTimeout(3500);
  await shot(p, `C_${name}_battle`);
  const bb = await p.evaluate(() => [...document.querySelectorAll('#ui button')].filter((x) => { const q = x.getBoundingClientRect(); return q.width > 2 && q.height > 2; }).map((x) => { const q = x.getBoundingClientRect(); return { t: x.innerText.replace(/\s+/g, ' ').slice(0, 10), x: q.x + q.width / 2, y: q.y + q.height / 2, w: +q.width.toFixed(0), h: +q.height.toFixed(0) }; }));
  console.log('  battle buttons:', bb.map((x) => `${x.t}(${x.w}x${x.h})`).join(' '));
  const fight = bb.find((x) => /战斗|技能|攻击/.test(x.t)) || bb[0];
  if (fight) { await tap(p, touch, fight.x, fight.y); await p.waitForTimeout(600); await shot(p, `C_${name}_battle_menu`); const bb2 = await p.evaluate(() => [...document.querySelectorAll('#ui button')].filter((x) => x.getBoundingClientRect().width > 2).map((x) => { const q = x.getBoundingClientRect(); return { t: x.innerText.replace(/\s+/g, ' ').slice(0, 12), x: q.x + q.width / 2, y: q.y + q.height / 2, w: +q.width.toFixed(0), h: +q.height.toFixed(0) }; })); console.log('  after tap', fight.t, ':', bb2.map((x) => `${x.t}(${x.w}x${x.h})`).join(' '));
    const mv = bb2.find((x) => /\d+\s*\/\s*\d+|\//.test(x.t) && !/战斗|背包|逃/.test(x.t)) || bb2[0]; if (mv) { const hp0 = await p.evaluate(() => G.scene && 0); await tap(p, touch, mv.x, mv.y); await p.waitForTimeout(2500); await shot(p, `C_${name}_battle_move`); console.log('  tapped move', mv.t, '→ foe/hp events happened? scene', await p.evaluate(() => G.sceneName)); } }
  // panel: team + bag + shop(modal) sizes vs viewport
  await p.evaluate(() => { G.ui.clear(); G.go('ship', { room: 'bridge' }); }); await p.waitForTimeout(800);
  const hudB = await p.evaluate(() => [...document.querySelectorAll('#ui button')].filter((x) => x.getBoundingClientRect().width > 2).map((x) => ({ t: x.innerText.trim().slice(0, 6), q: x.getBoundingClientRect() })).filter((x) => /队伍/.test(x.t)).map((x) => ({ x: x.q.x + x.q.width / 2, y: x.q.y + x.q.height / 2 })));
  if (hudB[0]) { await tap(p, touch, hudB[0].x, hudB[0].y); await p.waitForTimeout(700); await shot(p, `C_${name}_team_panel`); }
  const modal = await p.evaluate(() => { const m = [...document.querySelectorAll('#ui .modal, #ui .panel, #ui [class*=modal]')].filter((x) => x.getBoundingClientRect().width > 100); const q = m.map((x) => x.getBoundingClientRect()); return q.map((x) => `${x.left.toFixed(0)},${x.top.toFixed(0)} ${x.width.toFixed(0)}x${x.height.toFixed(0)}`).slice(0, 3); });
  console.log('  open panel rects (screen px):', modal.join(' | '));
  // font legibility & tap targets across UI, with panel open
  const leg = await p.evaluate(() => { const s = G.scale; let minF = 999, minEl = '', n = 0; const small = []; document.querySelectorAll('#ui *').forEach((e) => { if (!e.childNodes.length) return; const hasText = [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()); if (!hasText) return; const q = e.getBoundingClientRect(); if (q.width < 2) return; const f = parseFloat(getComputedStyle(e).fontSize) * s; n++; if (f < minF) { minF = f; minEl = e.className + ':' + e.textContent.trim().slice(0, 8); } if (f < 9) small.push(1); }); let minBtn = 999; document.querySelectorAll('#ui button').forEach((x) => { const q = x.getBoundingClientRect(); if (q.width > 2) minBtn = Math.min(minBtn, q.height); }); return { scale: +s.toFixed(3), minFontEff: +minF.toFixed(1), minEl, textEls: n, under9px: small.length, minBtnHeightScreen: +minBtn.toFixed(0) }; });
  console.log('  legibility (panel open):', JSON.stringify(leg));
  console.log('  errors:', [...new Set(b.errs)].join(' ;; ') || 'none');
  await b.close();
}
// orientation change: portrait -> landscape resize refit
{
  const b = await launch({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }); const p = b.page; await p.goto(url); await p.waitForTimeout(500);
  const a = await L2S(p); await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(500); const c = await L2S(p);
  console.log('\nrotate 390x844 → 844x390: scale', a.s.toFixed(3), '→', c.s.toFixed(3), 'stage', c.w.toFixed(0) + 'x' + c.h.toFixed(0), 'at', c.l.toFixed(0), c.t.toFixed(0)); await b.close();
}
srv.close();
