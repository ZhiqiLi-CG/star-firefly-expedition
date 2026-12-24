// Renders 腐沼星's three backdrops (theme 'swamp') alone, with people and labels on them, and measures their cost:
//   node tests/x_scene_mire.mjs            → tests/shots/scene_mire/*.png and draw times
import { run } from './x_scene_wave2.mjs';
await run({ planet: 'mire', theme: 'swamp', file: 'scene_art_mire.js', out: 'scene_mire', boss: 'venom_4x', foe: 'venom_2a' });
