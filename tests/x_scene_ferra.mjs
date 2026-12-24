// Renders 锈环站's three backdrops (theme 'wreck') alone, with people and labels on them, and measures their cost:
//   node tests/x_scene_ferra.mjs           → tests/shots/scene_ferra/*.png and draw times
import { run } from './x_scene_wave2.mjs';
await run({ planet: 'ferra', theme: 'wreck', file: 'scene_art_ferra.js', out: 'scene_ferra', boss: 'gear_4x', foe: 'gear_2a' });
