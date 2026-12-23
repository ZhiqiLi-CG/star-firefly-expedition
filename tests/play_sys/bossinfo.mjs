import { G } from './load.mjs';
for (const pid of G.PLANET_ORDER) { const bs=G.PLANETS[pid].areas[2].boss; const s=G.SPECIES[bs.sp]; const m=G.makeMon(bs.sp,bs.lv); const st=G.statsOf(m);
 console.log(pid, bs.sp, s.el.join('/'), 'BST', Object.values(s.base).reduce((a,b)=>a+b), JSON.stringify(s.base), 'lv',bs.lv,'stats',JSON.stringify(st),'bossHP',Math.floor(st.hp*1.6));
 console.log('   moves', m.moves.map(r=>{const M=G.MOVES[r.id];return `${M.name}(${M.el}${M.cat[0]}${M.pow}/${M.acc})`}).join(' '));}
