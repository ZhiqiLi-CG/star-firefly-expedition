import { G } from './load.mjs';
console.log(Object.keys(G.SPECIES).length, Object.keys(G.MOVES).length, G.PLANET_ORDER);
for (const id of ['moss_1a','moss_1b','moss_1c','moss_2a','moss_3a','moss_3b','moss_4x']) { const s=G.SPECIES[id]; console.log(id, s.el.join('/'), Object.values(s.base).reduce((a,b)=>a+b), s.evo&&s.evo.lv, s.expY, s.rate); }
