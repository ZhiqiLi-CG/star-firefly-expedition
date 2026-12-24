// Shared body of x_scene_mire.mjs and x_scene_ferra.mjs. Set QUICK=1 for the bare pictures only.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { launch, PREP } from './play_lib.mjs';
export async function run({ planet, theme, file, out: dir, boss, foe }) {
  const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, 'shots', dir); fs.mkdirSync(out, { recursive: true });
  const T = await launch();
  try {
    await T.boot(PREP);
    if (!(await T.ev((k) => !!G.BACKDROP_ART[k], theme + '_0'))) await T.page.addScriptTag({ url: '/js/' + file });
    const png = (name, url) => fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
    for (let v = 0; v < 3; v++) for (const t of [3, 14]) png(`${theme}_${v}_t${t}`, await T.ev(([th, v, t]) => { const c = document.createElement('canvas'); c.width = 960; c.height = 600; G.drawBackdrop(c.getContext('2d'), { theme: th, variant: v, seed: 1 }, t); return c.toDataURL(); }, [theme, v, t]));
    if (!process.env.QUICK) {
      await T.ev((l) => { const x = document.createElement('canvas').getContext('2d'); for (const i of l) if (G.SPECIES[i]) G.drawCreature(x, i, 90, 90, 80, { t: 0 }); }, [boss, foe, 'tide_1a', 'rock_4x', 'plain_1a', 'star_1b']); await T.page.waitForTimeout(2500); // pictures load on first use
      for (let v = 0; v < 3; v++) png(`${theme}_${v}_cast`, await T.ev(([th, v, boss, foe]) => {
        const c = document.createElement('canvas'); c.width = 960; c.height = 600; const x = c.getContext('2d'); G.drawBackdrop(x, { theme: th, variant: v, seed: 1 }, 7);
        const pill = (s, a, b) => { x.font = '14px sans-serif'; x.textAlign = 'center'; const w = x.measureText(s).width / 2 + 9; x.fillStyle = 'rgba(20,28,56,0.85)'; x.beginPath(); x.roundRect(a - w, b - 11, w * 2, 22, 10); x.fill(); x.fillStyle = '#fff'; x.fillText(s, a, b + 5); };
        for (const [k, a, b] of [['kid', 372, 410], ['elder', 250, 480], ['scientist', 600, 540]]) { G.drawNPC(x, k, a, b, 7); pill('居民', a, b - 96); }
        for (const [i, a, b, s] of [[G.SPECIES[foe] ? foe : 'tide_1a', 470, 520, 80], ['plain_1a', 800, 540, 80], ['star_1b', 330, 380, 80]].concat(v === 2 ? [[G.SPECIES[boss] ? boss : 'rock_4x', 720, 440, 190]] : [])) { G.drawCreature(x, i, a, b, s, { t: 7 }); pill('Lv.20', a, b - s - 4); }
        return c.toDataURL(); }, [theme, v, boss, foe]));
      const live = (n) => T.page.screenshot({ path: path.join(out, n + '.png') });
      if (await T.ev((p) => !!G.PLANETS[p], planet)) for (const n of [1, 2, 3]) { await T.ev(([p, n]) => { Object.keys(G.PLANETS).forEach((q) => { G.S.flags['boss_' + q] = q === p ? 0 : 1; }); G.go('world', { planet: p, area: p + '_' + n }); }, [planet, n]); await T.page.waitForTimeout(5000); await live('game_' + n); }
      else console.log('planet', planet, 'not in js/planets.js yet: in-game shots skipped');
      await T.ev((th) => G.startBattle({ kind: 'wild', foes: [G.makeWild('tide_2a', 20)], canCatch: true, canRun: true, backdrop: { theme: th, variant: 2, seed: 1 }, onEnd() {} }), theme); await T.page.waitForTimeout(4000); await live('battle');
    }
    console.table(await T.ev((th) => {
      const c = document.createElement('canvas'); c.width = 960; c.height = 600; const x = c.getContext('2d', { willReadFrequently: true }), res = {}; G.sceneArtClear();
      for (const k of [th, 'ice', 'arena', 'volcano', 'ocean']) for (let v = 0; v < 3; v++) {
        let a = performance.now(); G.drawBackdrop(x, { theme: k, variant: v, seed: 1 }, 1); x.getImageData(0, 0, 1, 1); const first = performance.now() - a;
        a = performance.now(); for (let i = 0; i < 40; i++) { G.drawBackdrop(x, { theme: k, variant: v, seed: 1 }, 2 + i / 30); x.getImageData(0, 0, 1, 1); } res[k + '_' + v] = { first: Math.round(first), frame: +((performance.now() - a) / 40).toFixed(2) };
      }
      return res;
    }, theme));
    console.log('errors:', T.errs.join(' || ') || 'none');
  } finally { await T.close(); }
}
