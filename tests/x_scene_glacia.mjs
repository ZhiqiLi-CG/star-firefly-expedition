// Renders 凛霜星's three backdrops (theme 'ice') alone, in battle light and next to the other planets' cost:
//   node tests/x_scene_glacia.mjs            → tests/shots/scene_glacia/*.png and draw times
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { launch, PREP } from './play_lib.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, 'shots/scene_glacia'); fs.mkdirSync(out, { recursive: true });
const T = await launch();
await T.boot(PREP);
if (!(await T.ev(() => !!G.BACKDROP_ART.ice_0))) await T.page.addScriptTag({ url: '/js/scene_art_glacia.js' });
const png = async (name, url) => fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
for (let v = 0; v < 3; v++) for (const t of [3, 14]) await png(`ice_${v}_t${t}`, await T.ev(([v, t]) => { const c = document.createElement('canvas'); c.width = 960; c.height = 600; G.drawBackdrop(c.getContext('2d'), { theme: 'ice', variant: v, seed: 808 }, t); return c.toDataURL(); }, [v, t]));
// the same backdrop with the real people, gates, creatures and labels on it
for (let v = 0; v < 3; v++) await png(`ice_${v}_cast`, await T.ev((v) => {
  const c = document.createElement('canvas'); c.width = 960; c.height = 600; const x = c.getContext('2d'); G.drawBackdrop(x, { theme: 'ice', variant: v, seed: 808 }, 7);
  const pill = (s, a, b) => { x.font = '14px sans-serif'; x.textAlign = 'center'; const w = x.measureText(s).width / 2 + 9; x.fillStyle = 'rgba(20,28,56,0.85)'; x.beginPath(); x.roundRect(a - w, b - 11, w * 2, 22, 10); x.fill(); x.fillStyle = '#fff'; x.fillText(s, a, b + 5); };
  for (const [k, a, b] of [['kid', 372, 410], ['elder', 250, 480], ['scientist', 600, 540]]) { G.drawNPC(x, k, a, b, 7); pill('居民', a, b - 96); }
  const sp = Object.keys(G.SPECIES); for (const [i, a, b, s] of [['tide_1a', 470, 520, 80], ['plain_1a', 800, 540, 80], [sp.includes('frost_4x') ? 'frost_4x' : 'gale_4x', 720, 440, 190], ['star_1b', 330, 380, 80]]) { G.drawCreature(x, i, a, b, s, { t: 7 }); pill('Lv.40', a, b - s - 4); }
  return c.toDataURL(); }, v));
// and inside the running game: the real areas with HUD, terrain and residents, then a battle
const live = async (n) => T.page.screenshot({ path: path.join(out, n + '.png') });
for (const n of [1, 2, 3]) { await T.ev((n) => { Object.keys(G.PLANETS).forEach((p) => { G.S.flags['boss_' + p] = p === 'glacia' ? 0 : 1; }); G.go('world', { planet: 'glacia', area: 'glacia_' + n }); }, n); await T.page.waitForTimeout(6000); await live('ingame_glacia_' + n); }
await T.ev(() => G.startBattle({ kind: 'wild', foes: [G.makeWild('tide_2a', 20)], canCatch: true, canRun: true, backdrop: { theme: 'ice', variant: 2, seed: 1 }, onEnd() {} })); await T.page.waitForTimeout(4000); await live('ingame_battle');
const ms = await T.ev(() => {
  const c = document.createElement('canvas'); c.width = 960; c.height = 600; const x = c.getContext('2d', { willReadFrequently: true }), res = {}; G.sceneArtClear();
  for (const th of ['ice', 'volcano', 'sky', 'storm', 'ocean']) for (let v = 0; v < 3; v++) {
    let a = performance.now(); G.drawBackdrop(x, { theme: th, variant: v, seed: 1 }, 1); x.getImageData(0, 0, 1, 1); const first = performance.now() - a;
    a = performance.now(); for (let i = 0; i < 40; i++) { G.drawBackdrop(x, { theme: th, variant: v, seed: 1 }, 2 + i / 30); x.getImageData(0, 0, 1, 1); } res[th + '_' + v] = { first: Math.round(first), frame: +((performance.now() - a) / 40).toFixed(2) };
  }
  return res;
});
console.table(ms); console.log('errors:', T.errs.join(' || ') || 'none'); await T.close();
