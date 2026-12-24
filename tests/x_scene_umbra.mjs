// Renders 幽幕星's three backdrops (theme 'dusk') alone and with a cast, and measures draw time next to other themes:
//   node tests/x_scene_umbra.mjs            → tests/shots/scene_umbra/*.png and draw times
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { launch, PREP } from './play_lib.mjs';
const TH = 'dusk', PL = 'umbra', EL = 'shade', SEED = 1010, BOSS = [640, 300];
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, 'shots/scene_' + PL); fs.mkdirSync(out, { recursive: true });
const T = await launch();
try {
  // until index.html carries the tags of this planet, serve it with them (order as in the final file)
  await T.page.route(T.url, async (r) => { const q = await r.fetch(); let h = await q.text(); const add = (after, js) => { if (!h.includes(js)) h = h.replace(`<script src="js/${after}"></script>`, (m) => `${m}\n<script src="js/${js}"></script>`); }; add('data_brawl.js', `data_${EL}.js`); add('scene_art_agon.js', `scene_art_${PL}.js`); await r.fulfill({ response: q, body: h }); });
  await T.boot(PREP);
  if (!(await T.ev((k) => !!G.BACKDROP_ART[k], TH + '_0'))) await T.page.addScriptTag({ url: `/js/scene_art_${PL}.js` });
  const png = (name, url) => fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  for (let v = 0; v < 3; v++) for (const t of [3, 14]) png(`${TH}_${v}_t${t}`, await T.ev(([TH, SEED, v, t]) => { const c = document.createElement('canvas'); c.width = 960; c.height = 600; G.drawBackdrop(c.getContext('2d'), { theme: TH, variant: v, seed: SEED }, t); return c.toDataURL(); }, [TH, SEED, v, t]));
  // the same backdrop with people, creatures and labels on it (the guardian only in area 3)
  for (let v = 0; v < 3; v++) png(`${TH}_${v}_cast`, await T.ev(([TH, SEED, EL, BOSS, v]) => {
    const c = document.createElement('canvas'); c.width = 960; c.height = 600; const x = c.getContext('2d'); G.drawBackdrop(x, { theme: TH, variant: v, seed: SEED }, 7);
    const pill = (s, a, b) => { x.font = '14px sans-serif'; x.textAlign = 'center'; const w = x.measureText(s).width / 2 + 9; x.fillStyle = 'rgba(20,28,56,0.85)'; x.beginPath(); x.roundRect(a - w, b - 11, w * 2, 22, 10); x.fill(); x.fillStyle = '#fff'; x.fillText(s, a, b + 5); };
    for (const [k, a, b] of [['kid', 372, 410], ['elder', 250, 480], ['scientist', 600, 540]]) { G.drawNPC(x, k, a, b, 7); pill('居民', a, b - 96); }
    const has = (s, d) => (G.SPECIES[s] ? s : d), L = [[has(EL + '_1a', 'tide_1a'), 470, 520, 80], ['plain_1a', 800, 540, 80], [has(EL + '_2b', 'star_1b'), 330, 380, 80]]; if (v === 2) L.push([has(EL + '_4x', 'gale_4x'), BOSS[0], BOSS[1], 210]);
    for (const [i, a, b, s] of L) { G.drawCreature(x, i, a, b, s, { t: 7 }); pill('Lv.40', a, b - s - 4); }
    return c.toDataURL(); }, [TH, SEED, EL, BOSS, v]));
  if (await T.ev((p) => !!G.PLANETS[p], PL)) for (const n of [1, 2, 3]) { // the real areas, once the planet is configured
    await T.ev(([PL, n]) => { Object.keys(G.PLANETS).forEach((p) => { G.S.flags['boss_' + p] = p === PL ? 0 : 1; }); G.go('world', { planet: PL, area: PL + '_' + n }); }, [PL, n]); await T.page.waitForTimeout(6000); await T.page.screenshot({ path: path.join(out, `ingame_${n}.png`) });
  }
  const ms = await T.ev((TH) => {
    const c = document.createElement('canvas'); c.width = 960; c.height = 600; const x = c.getContext('2d', { willReadFrequently: true }), res = {}; G.sceneArtClear();
    for (const th of [TH, 'ice', 'arena', 'volcano']) for (let v = 0; v < 3; v++) {
      let a = performance.now(); G.drawBackdrop(x, { theme: th, variant: v, seed: 1 }, 1); x.getImageData(0, 0, 1, 1); const first = performance.now() - a;
      a = performance.now(); for (let i = 0; i < 40; i++) { G.drawBackdrop(x, { theme: th, variant: v, seed: 1 }, 2 + i / 30); x.getImageData(0, 0, 1, 1); } res[th + '_' + v] = { first: Math.round(first), frame: +((performance.now() - a) / 40).toFixed(2) };
    }
    return res;
  }, TH);
  console.table(ms); console.log('errors:', T.errs.join(' || ') || 'none');
} finally { await T.close(); }
