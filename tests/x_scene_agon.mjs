// Renders 砺锋星's three backdrops straight through G.drawBackdrop and measures
// draw time next to the existing themes:   node tests/x_scene_agon.mjs   → tests/shots/scene_agon/*.png
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { launch } from './play_lib.mjs';
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), 'shots/scene_agon'); fs.mkdirSync(out, { recursive: true });
const T = await launch();
try {
  await T.boot();
  if (!(await T.ev(() => !!G.BACKDROP_ART.arena_0))) await T.page.addScriptTag({ url: '/js/scene_art_agon.js' });
  const paintMs = await T.ev(() => { const c = document.createElement('canvas'); c.width = 960; c.height = 600; const x = c.getContext('2d'); return [0, 1, 2].map((v) => { const a = performance.now(); G.drawBackdrop(x, { theme: 'arena', variant: v, seed: 1 }, 0); x.getImageData(0, 0, 1, 1); return Math.round(performance.now() - a); }); });
  const save = async (n, u) => fs.writeFileSync(path.join(out, n + '.png'), Buffer.from(u.split(',')[1], 'base64'));
  for (const v of [0, 1, 2]) for (const [i, t] of [[0, 1.5], [1, 3.4]]) await save(`arena_${v}_t${i}`, await T.ev(([v, t]) => {
    const c = document.createElement('canvas'); c.width = 960; c.height = 600; const x = c.getContext('2d'); G.drawBackdrop(x, { theme: 'arena', variant: v, seed: 1 }, t); return c.toDataURL();
  }, [v, t]));
  // creature pictures load on demand: ask for them once, then wait
  await T.ev(() => { const x = document.createElement('canvas').getContext('2d'); ['rock_1a', 'plain_1a', 'rock_4x', 'flame_1b'].forEach((s) => G.drawCreature(x, s, 0, 0, 80, { t: 2 })); }); await T.page.waitForTimeout(1500);
  // readability: portals, people, creatures and name pills on the walkable ground
  for (const v of [0, 1, 2]) await save(`arena_${v}_people`, await T.ev((v) => {
    const c = document.createElement('canvas'); c.width = 960; c.height = 600; const x = c.getContext('2d'); G.drawBackdrop(x, { theme: 'arena', variant: v, seed: 1 }, 2);
    const pill = (s, a, b) => { x.font = '13px sans-serif'; const w = x.measureText(s).width + 18; x.fillStyle = 'rgba(20,26,44,0.82)'; x.beginPath(); x.roundRect(a - w / 2, b - 11, w, 22, 11); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(s, a, b + 5); };
    [['elder', 272, 400], ['kid', 440, 520], ['pilot', 330, 376], ['robot', 600, 380]].forEach((p) => { G.drawNPC(x, p[0], p[1], p[2], 2); pill('名字 ' + p[0], p[1], p[2] - 82); });
    G.drawCreature(x, 'rock_1a', 180, 500, 80, { t: 2 }); G.drawCreature(x, 'plain_1a', 860, 470, 80, { t: 2 }); G.drawCreature(x, v === 2 ? 'rock_4x' : 'flame_1b', 720, 446, v === 2 ? 230 : 90, { t: 2 }); pill('Lv.41', 180, 412);
    return c.toDataURL();
  }, v));
  const res = await T.ev(() => {
    const c = document.createElement('canvas'); c.width = 960; c.height = 600; const x = c.getContext('2d'), out = {}, all = { arena: 0, canyon: 0, storm: 0, volcano: 0, sky: 0 };
    for (const th in all) for (const v of [0, 1, 2]) {
      const bd = { theme: th, variant: v, seed: 1 }, a = performance.now(); G.drawBackdrop(x, bd, 0); x.getImageData(0, 0, 1, 1); const first = performance.now() - a;
      const b = performance.now(); for (let i = 0; i < 60; i++) { G.drawBackdrop(x, bd, i / 30); x.getImageData(0, 0, 1, 1); } out[th + '_' + v] = { firstMs: +first.toFixed(0), frameMs: +((performance.now() - b) / 60).toFixed(2) };
    }
    return out;
  });
  // one real battle in the great ring
  await T.ev(() => { G.addMon(G.makeMon('moss_1a', 20)); G.S.started = true; G.S.flags.ship_intro = 1; G.startBattle({ kind: 'wild', foes: [G.makeMon('rock_2b', 20)], canCatch: true, canRun: true, backdrop: { theme: 'arena', variant: 2, seed: 1 }, onEnd() {} }); });
  await T.page.waitForTimeout(3500); await T.page.screenshot({ path: path.join(out, 'battle.png') });
  console.log('arena first paint ms', paintMs); for (const k in res) console.log(k, JSON.stringify(res[k])); console.log('errs', T.errs);
} finally { await T.close(); }
