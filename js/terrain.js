// 星萤远征 terrain: what stands on the walkable ground of every area. Loaded after planets.js and the scene art, before scene_world.js.
//   G.terrain.get(areaId) → live terrain object {def, props, rare, nav, ground canvas, sprites(...)}; scene_world.js drives it.
// Layout data (LAY below), all in 960x600 scene coordinates:
//   liq    pools {id,t,x,y,rx,ry,n} and rivers {id,t,pts,w,n,z:[[x,y,rx,ry]...]} — cannot be walked, swimmers live in them
//   bridge [x0,y0,x1,y1,width]  carves a passage over liquids        ledge {id,x0,x1,y,ramp,gate}  raised shelf with one ramp
//   patch  {id,t,x,y,rx,ry,n}   grass / flower / shroom / pebble / sand / cloud / ice (walkers glide across it) / arena (carved rings) / plate (deck grating) / belt + slide {flow:[vx,vy]} carry whoever stands on them / glass / eclipse, walkable habitat       air {id,x,y,rx,ry,n}
//   ent    [kind,x,y,scale,{note,…}]   standing things; every one reacts to a click     block [x0,y0,x1,y1]  painted rocks of the backdrop
//   isle   [x,y,rx,ry] dry spot inside a liquid   pads [x0,y0,x1,y1,w]  lily pads, up once the nook is open   secret {mark,open,hint} wording of the nook
//   root   {pts,w}   hab {speciesLine: feature id}   rare [{k,x,y,n,sp:[lines]}]  (first entry also takes unlisted rare species)
(function () {
  'use strict';
  const G = window.G, TAU = Math.PI * 2, W = 960, H = 600;
  const clamp = G.clamp;

  // ---------- colour ----------
  const hx = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + [0, 1, 2].map((i) => Math.round(A[i] + (B[i] - A[i]) * k).toString(16).padStart(2, '0')).join(''); };
  const rgba = (c, a) => { const v = hx(c); return `rgba(${v[0]},${v[1]},${v[2]},${a})`; };
  const lite = (c, k) => mix(c, '#ffffff', k), dark = (c, k) => mix(c, '#000000', k);

  // ---------- palettes: one per planet; an area may tint it or override entries ----------
  const PAL = {
    verda: { tree: 'round', leaf: ['#2f7d3c', '#4faa4b', '#a5dc6a'], trunk: ['#5b3d28', '#8d6540'], rock: ['#5d6b62', '#8c9a8c', '#c3cfb9'], moss: '#6fb84f', grass: ['#2f8a3e', '#46a446', '#6cc455', '#9fdc6c'],
      flower: ['#ff9fc0', '#fff2a8', '#ffffff', '#c9a6ff'], cap: ['#e2604e', '#f0a23e', '#a874d8'], cry: ['#2f9f77', '#63dba6', '#dcffe9'], rim: '#8a7a4e', soil: '#7c6a43', bridge: 'wood', spark: '#ffe98a' },
    marea: { tree: 'palm', leaf: ['#1f8f86', '#38b9a2', '#9debc8'], trunk: ['#a5764a', '#e0b27a'], rock: ['#5a6c84', '#8a9db2', '#cfdde6'], moss: '#63c0a4', grass: ['#6f9a4c', '#93b85a', '#b9cf77', '#d9dc94'],
      flower: ['#ff8fb0', '#ffb36b', '#c79bff', '#7fe6e0'], cap: ['#ff8f8a', '#ffc27a', '#b495f0'], cry: ['#2c7fc0', '#6fc4f2', '#e4faff'], rim: '#d8b478', soil: '#cda766', bridge: 'shell', spark: '#bff6ff' },
    pyra: { tree: 'char', leaf: ['#a3341c', '#f0702c', '#ffc65a'], trunk: ['#2a1f28', '#5b4147'], rock: ['#332933', '#5d4b54', '#94797a'], moss: '#c8562c', grass: ['#6b3a34', '#9a4a34', '#d0683a', '#f2a050'],
      flower: ['#ff9a4a', '#ffd76a', '#ff6a4a', '#ffe9b0'], cap: ['#c0442c', '#ee8a3a', '#7c4a5c'], cry: ['#b83a26', '#ff8a3c', '#ffe9a0'], rim: '#4a363a', soil: '#4b383c', bridge: 'stone', spark: '#ffb347' },
    volta: { tree: 'round', leaf: ['#4f4a8c', '#7d78c4', '#c9c6f4'], trunk: ['#4a4468', '#7b749c'], rock: ['#474468', '#716e98', '#aeadd0'], moss: '#8c8ad0', grass: ['#5f62a4', '#8387cc', '#b3b8ee', '#f0dc7a'],
      flower: ['#ffe27a', '#bfe8ff', '#e3c8ff', '#ffffff'], cap: ['#7a6ad0', '#e8c04a', '#5a9ad8'], cry: ['#6a55d8', '#8fb4ff', '#fdf3b0'], rim: '#6b6894', soil: '#5a5684', bridge: 'metal', spark: '#fff08a' },
    terron: { tree: 'spire', leaf: ['#5c7d4a', '#86a85c', '#c2d484'], trunk: ['#8a4a34', '#c98254'], rock: ['#7c4a38', '#b37753', '#e6b483'], moss: '#8fa65a', grass: ['#8d7a42', '#b29a52', '#d2bb6c', '#e8d690'],
      flower: ['#f7a45a', '#ffd98a', '#e8765a', '#fff0c8'], cap: ['#b8583c', '#e09a4a', '#8a6a8c'], cry: ['#8a5ab8', '#c79af0', '#f6e4ff'], rim: '#a9764c', soil: '#96683f', bridge: 'stone', spark: '#ffe0a0' },
    aeris: { tree: 'feather', leaf: ['#3f9c8c', '#7ccfb0', '#d8f6d8'], trunk: ['#8a7460', '#c4ab8c'], rock: ['#7f93a0', '#b0c2c8', '#ecf4f2'], moss: '#8fd0a4', grass: ['#5fae78', '#86ca88', '#b5e2a4', '#eaf7d0'],
      flower: ['#ffffff', '#ffc9d8', '#bfe4ff', '#ffe9a0'], cap: ['#7fc4d8', '#f0a8b8', '#f4d488'], cry: ['#4fb4c0', '#a4ecdf', '#ffffff'], rim: '#a48f74', soil: '#9b8a6c', bridge: 'rope', spark: '#ffffff' },
    nebula: { tree: 'crystal', leaf: ['#5a3fb0', '#9a78f0', '#e4d4ff'], trunk: ['#3a2f70', '#6f5fb0'], rock: ['#2c2860', '#544c98', '#9a90dc'], moss: '#7a6ae0', grass: ['#4a4ab8', '#6f7ae8', '#9fc4ff', '#e6f0ff'],
      flower: ['#ffe9a8', '#c8a8ff', '#8fe8ff', '#ffffff'], cap: ['#8a5ae0', '#4fa8e8', '#f0b8e8'], cry: ['#5a48d8', '#a48cff', '#f4ecff'], rim: '#5b52a8', soil: '#3c3880', bridge: 'light', spark: '#fff0b0' },
    glacia: { tree: 'fir', leaf: ['#2c5b74', '#4c8aa2', '#f0fbff'], trunk: ['#3c4860', '#6d7c96'], rock: ['#4a7ba4', '#8cbcd8', '#e6f6fd'], moss: '#ffffff', grass: ['#6ba6c2', '#97cbe0', '#c6e8f4', '#f4fdff'],
      flower: ['#d4ecff', '#ffffff', '#b9c6ff', '#a4f0ea'], cap: ['#7fb4e0', '#b8d8f4', '#9a9ce0'], cry: ['#2a70bc', '#86d4f8', '#ffffff'], rim: '#b4dbee', soil: '#9cc8de', bridge: 'ice', spark: '#eafcff' },
    agon: { tree: 'pine', leaf: ['#36452f', '#5d7043', '#a9aa66'], trunk: ['#4a2a24', '#8a543c'], rock: ['#67352f', '#a5614c', '#e2ab86'], moss: '#b9854a', grass: ['#85623a', '#ae8648', '#cfac60', '#efda9a'],
      flower: ['#e8604a', '#ffd27a', '#f6efdc', '#c24a5c'], cap: ['#c2503c', '#e8a04a', '#7a4458'], cry: ['#a8382e', '#f08048', '#ffe8b8'], rim: '#8c5240', soil: '#a06a4c', bridge: 'rope', spark: '#ffdc94' },
    mire: { tree: 'mangrove', leaf: ['#2c5648', '#5f8a4e', '#b9c85a'], trunk: ['#3c2f3a', '#77606a'], rock: ['#46414f', '#756c7a', '#b5aaa8'], moss: '#8fa845', grass: ['#3f6b4a', '#6d9150', '#9fb552', '#d2d574'],
      flower: ['#d86ab8', '#e8dcb8', '#b8e05a', '#f2a8d0'], cap: ['#9a3f86', '#c86aa8', '#5d8a6a'], cry: ['#5f8f2a', '#b6e04a', '#f4ffc0'], rim: '#5a5548', soil: '#5c5a48', bridge: 'wood', spark: '#d6f27a' },
    ferra: { tree: 'mast', leaf: ['#6a4a2c', '#c98a3c', '#ffd08a'], trunk: ['#4a525e', '#8a97a6'], rock: ['#3d4652', '#74828f', '#c3cdd4'], moss: '#a8623a', grass: ['#5a6672', '#8291a0', '#a9b6c0', '#d0d8dc'],
      flower: ['#ff8a2a', '#e8ecef', '#43d6c4', '#c23f2c'], cap: ['#b87a34', '#d8a050', '#7f8f9c'], cry: ['#a8622a', '#f0a850', '#fff0c8'], rim: '#5f6b78', soil: '#59646f', bridge: 'metal', spark: '#8ff4e6', tech: 1 },
    umbra: { tree: 'glasswood', leaf: ['#1c1830', '#4a4270', '#a89fd0'], trunk: ['#1a1628', '#4c4468'], rock: ['#2e2a42', '#5a5476', '#a29cba'], moss: '#544a78', grass: ['#332d52', '#544a7c', '#7d72a4', '#b8aed0'],
      flower: ['#f6e8b0', '#cfc6ea', '#8f82c8', '#ffffff'], cap: ['#4c4078', '#7a6cb0', '#c8bce0'], cry: ['#2c2548', '#7468ac', '#f2ecd0'], rim: '#4d4668', soil: '#443e5e', bridge: 'stone', spark: '#fff0b4' },
    sona: { tree: 'bottle', leaf: ['#8a4a5c', '#d08a90', '#ffd8c8'], trunk: ['#a06a50', '#e0b08a'], rock: ['#a8685c', '#d8a088', '#ffe2c8'], moss: '#e8b48c', grass: ['#b8805c', '#d8a874', '#f0cc98', '#fff0cc'],
      flower: ['#f08aa8', '#fff2dc', '#c88a4a', '#ffc0cc'], cap: ['#d87a8a', '#f0b098', '#b8804c'], cry: ['#a8703a', '#e8b868', '#fff4d8'], rim: '#cf9478', soil: '#dba583', bridge: 'rope', spark: '#fff0c4' },
  };
  const TINT = { verda_2: ['#0f5c48', 0.24], verda_3: ['#2c2a66', 0.4], marea_2: ['#c0586c', 0.2], marea_3: ['#1c2c78', 0.45], pyra_2: ['#3a3050', 0.18], pyra_3: ['#3a2048', 0.25], volta_2: ['#1c6c88', 0.36], volta_3: ['#4a1c70', 0.3], terron_2: ['#6a3a5c', 0.22], terron_3: ['#2a3a74', 0.42], aeris_2: ['#b86a5c', 0.22], aeris_3: ['#28387c', 0.45], glacia_2: ['#2458a0', 0.16], glacia_3: ['#1c2a6c', 0.34], agon_2: ['#5a2a50', 0.18], agon_3: ['#401c3a', 0.22], mire_2: ['#3a2450', 0.2], mire_3: ['#1c3a4a', 0.24], ferra_2: ['#6a3020', 0.16], ferra_3: ['#1c2a48', 0.26], umbra_2: ['#0e3a52', 0.28], umbra_3: ['#260c30', 0.3], nebula_1: ['#12507a', 0.24], nebula_3: ['#5a1c50', 0.26], sona_2: ['#7a3048', 0.18], sona_3: ['#4a2a68', 0.2] };
  const LIQ = {
    water: { deep: '#1f7f96', mid: '#3fb7c0', light: '#c8fff2', lip: 7 }, tide: { deep: '#1a6fae', mid: '#38b4d2', light: '#dcfffb', lip: 6 }, abyss: { deep: '#07123f', mid: '#1d4a9c', light: '#7fe6ff', lip: 12, glow: '#3fb0ff' },
    lava: { deep: '#c4380f', mid: '#ff8a28', light: '#fff0a0', lip: 7, glow: '#ff7a2c' }, plasma: { deep: '#3a2c9c', mid: '#6f7cf4', light: '#fdf6b8', lip: 5, glow: '#8f9cff' },
    sky: { deep: '#5f9fd8', mid: '#a9d6f4', light: '#ffffff', lip: 20, puffs: 1 }, storm: { deep: '#1c1c50', mid: '#5a5ea8', light: '#c8d0ff', lip: 20, puffs: 1 }, ravine: { deep: '#1c0f1c', mid: '#5c3030', light: '#d99a6a', lip: 24 },
    star: { deep: '#141a5c', mid: '#3d55cc', light: '#c8f4ff', lip: 5, glow: '#6f9cff', stars: 1 }, void: { deep: '#05020f', mid: '#2a1258', light: '#d0a4ff', lip: 14, glow: '#8a4cf0', stars: 1 },
    crevasse: { deep: '#04143c', mid: '#2b7cc4', light: '#d4f6ff', lip: 22 },
    bog: { deep: '#12382f', mid: '#4a7d3c', light: '#d3ec86', lip: 6 }, hatch: { deep: '#02040c', mid: '#16244a', light: '#9fd0ff', lip: 13, stars: 1 },
    ink: { deep: '#07060f', mid: '#2a2546', light: '#d8d0f0', lip: 7 }, sink: { deep: '#6a3a3c', mid: '#c98a70', light: '#ffe6c4', lip: 16 },
  };
  function palette(id) {
    const base = PAL[id.split('_')[0]], tn = TINT[id];
    if (!tn) return base;
    const P = {}, f = (c) => mix(c, tn[0], tn[1]);
    for (const k in base) { const v = base[k]; P[k] = k === 'spark' || k === 'cry' ? v : Array.isArray(v) ? v.map(f) : v[0] === '#' ? f(v) : v; }
    return P;
  }

  // ---------- layouts ----------
  const LAY = {
    // 翠原星: brook meadow / mushroom wood with a moss shelf / root maze round the old tree
    verda_1: {
      liq: [{ id: 'r', t: 'water', n: LL('小溪', 'Brook'), pts: [[650, 314], [612, 375], [578, 446], [604, 525], [592, 606]], w: 56, fall: 1 }], bridge: [[528, 446, 634, 446, 46]],
      patch: [{ id: 'f', t: 'flower', n: LL('花海', 'Flower Sea'), x: 205, y: 515, rx: 108, ry: 34 }, { id: 'g', t: 'grass', n: LL('高草丛', 'Tall Grass'), x: 790, y: 518, rx: 100, ry: 34 }], air: [{ id: 'a', n: LL('树梢', 'Treetops'), x: 500, y: 352, rx: 90, ry: 18 }],
      ent: [['tree', 480, 352, 1], ['tree', 745, 352, 0.85], ['boulder', 415, 470, 1], ['shroom', 680, 470, 0.85], ['burrow', 385, 556, 1, { shy: 'plain_1' }]],
      hab: { plain_1: 'f', plain_2: 'a', moss_1: 'g' }, rare: [{ k: 'stump', x: 76, y: 392, n: LL('空心树桩', 'Hollow Stump') }],
    },
    verda_2: {
      liq: [{ id: 'p', t: 'water', n: LL('林间泉', 'Woodland Spring'), x: 425, y: 508, rx: 118, ry: 34, lily: 1 }], ledge: [{ id: 'l', x0: 572, x1: 770, y: 376, ramp: 606, gate: 1 }],
      patch: [{ id: 'm', t: 'shroom', n: LL('蘑菇圈', 'Mushroom Ring'), x: 195, y: 528, rx: 88, ry: 32 }, { id: 'g', t: 'grass', n: LL('蕨草丛', 'Fern Thicket'), x: 795, y: 505, rx: 100, ry: 36 }, { id: 'f', t: 'flower', n: LL('苔花坪', 'Mossflower Lawn'), x: 372, y: 408, rx: 74, ry: 22 }],
      air: [{ id: 'a', n: LL('倒木旁的空中', 'Above the Fallen Log'), x: 420, y: 356, rx: 110, ry: 16 }],
      ent: [['shroom', 515, 428, 1.25, { note: 0 }], ['shroom', 640, 462, 0.95, { note: 1 }], ['shroom', 262, 446, 0.7, { note: 2 }], ['boulder', 600, 556, 0.9], ['bloom', 130, 392, 1]],
      hab: { moss_1: 'g', moss_2: 'm', plain_1: 'f', plain_2: 'a' }, rare: [{ k: 'bush', x: 330, y: 348, n: LL('荆棘丛', 'Bramble Patch') }], chest: [728, 350],
    },
    verda_3: {
      liq: [{ id: 'p', t: 'water', n: LL('月泉', 'Moon Spring'), x: 232, y: 532, rx: 88, ry: 28, lily: 1 }], root: [{ pts: [[322, 316], [350, 362], [318, 408], [338, 446]], w: 24 }, { pts: [[520, 606], [480, 560], [508, 520], [486, 486]], w: 24 }],
      patch: [{ id: 'm', t: 'shroom', n: LL('荧光蘑菇圈', 'Glowcap Ring'), x: 436, y: 390, rx: 72, ry: 28 }, { id: 'g', t: 'grass', n: LL('夜蕨丛', 'Night Ferns'), x: 790, y: 542, rx: 105, ry: 25 }],
      ent: [['tree', 160, 366, 0.95], ['bloom', 412, 476, 1], ['shroom', 392, 552, 1], ['crystal', 900, 440, 0.9], ['boulder', 150, 480, 0.7]],
      hab: { moss_1: 'g', moss_2: 'm' }, rare: [{ k: 'stump', x: 600, y: 552, n: LL('古树空根', 'Hollow Root') }],
    },
    // 澜海星: tidal bay / lagoon reef with a coral shelf / night beach cut by a trench
    marea_1: {
      liq: [{ id: 'b', t: 'tide', n: LL('落潮湾', 'Ebb Cove'), x: 590, y: 584, rx: 185, ry: 66, z: [[590, 556, 130, 18]] }],
      patch: [{ id: 'g', t: 'grass', n: LL('沙丘草', 'Dune Grass'), x: 790, y: 455, rx: 92, ry: 28 }, { id: 's', t: 'sand', n: LL('潮痕沙地', 'Tide-Marked Sand'), x: 430, y: 455, rx: 120, ry: 26 }],
      ent: [['tree', 330, 372, 1], ['tree', 700, 372, 0.85], ['clam', 345, 540, 1], ['coral', 210, 408, 1], ['boulder', 560, 424, 1], ['burrow', 860, 530, 0.9, { shy: 'plain_1' }]],
      hab: { tide_1: 'b', tide_2: 'b', plain_1: 'g' }, rare: [{ k: 'nest', x: 545, y: 348, n: LL('浮木鸟巢', 'Driftwood Nest') }],
    },
    marea_2: {
      liq: [{ id: 'c', t: 'tide', n: LL('退潮池', 'Tide Pool'), x: 235, y: 372, rx: 106, ry: 27 }, { id: 'b', t: 'tide', n: LL('珊瑚泻湖', 'Coral Lagoon'), x: 420, y: 522, rx: 160, ry: 40 }, { id: 'h', t: 'abyss', n: LL('蓝洞', 'Blue Hole'), x: 700, y: 474, rx: 52, ry: 17 }],
      ledge: [{ id: 'l', x0: 610, x1: 830, y: 388, ramp: 646, gate: 1 }], patch: [{ id: 'f', t: 'flower', n: LL('海葵丛', 'Anemone Bed'), x: 735, y: 545, rx: 82, ry: 22 }],
      ent: [['coral', 410, 428, 1.25, { note: 0 }], ['coral', 566, 462, 0.95, { note: 1 }], ['coral', 268, 448, 0.7, { note: 2 }], ['clam', 184, 520, 1], ['boulder', 505, 396, 0.8]],
      hab: { tide_1: 'b', tide_2: 'c' }, rare: [{ k: 'liq', id: 'h', x: 700, y: 474, n: LL('蓝洞', 'Blue Hole') }], chest: [790, 360],
    },
    marea_3: {
      liq: [{ id: 'r', t: 'abyss', n: LL('深海裂沟', 'Deep-Sea Cleft'), pts: [[335, 314], [356, 385], [318, 460], [336, 535], [318, 606]], w: 82, z: [[347, 372, 20, 30], [331, 545, 20, 26]] }, { id: 'p', t: 'tide', n: LL('荧光潮池', 'Glowing Tide Pool'), x: 590, y: 556, rx: 112, ry: 26 }, { id: 'h', t: 'abyss', n: LL('月影洞', 'Moonshadow Cave'), x: 128, y: 530, rx: 50, ry: 16 }],
      bridge: [[262, 455, 384, 455, 46]], patch: [{ id: 's', t: 'pebble', n: LL('贝壳滩', 'Shell Beach'), x: 180, y: 365, rx: 70, ry: 22 }],
      ent: [['crystal', 218, 418, 0.9], ['coral', 455, 408, 1.1], ['clam', 428, 556, 1], ['bloom', 236, 545, 0.9], ['boulder', 555, 352, 0.9]],
      hab: { tide_1: 'p', tide_2: 'r' }, rare: [{ k: 'liq', id: 'h', x: 128, y: 530, n: LL('月影洞', 'Moonshadow Cave') }],
    },
    // 炽岩星: camp with vent field / lava river with two crossings and a basalt shelf / crater with a lava moat
    pyra_1: {
      patch: [{ id: 'e', t: 'grass', n: LL('余烬草地', 'Ember Meadow'), x: 250, y: 530, rx: 112, ry: 32 }, { id: 'v', t: 'pebble', n: LL('喷口群', 'Vent Field'), x: 690, y: 486, rx: 118, ry: 44 }, { id: 's', t: 'sand', n: LL('温热灰沙', 'Warm Ash Sand'), x: 500, y: 545, rx: 80, ry: 22 }],
      ent: [['vent', 640, 470, 0.9], ['vent', 735, 508, 1.1], ['vent', 724, 446, 0.75], ['tree', 470, 372, 1], ['tree', 205, 388, 0.85], ['boulder', 395, 455, 1], ['burrow', 590, 408, 0.9, { shy: 'plain_1' }]],
      hab: { flame_1: 'e', flame_2: 'v', plain_1: 's' }, rare: [{ k: 'nest', x: 620, y: 345, n: LL('暖石鸟巢', 'Warmstone Nest') }],
    },
    pyra_2: {
      liq: [{ id: 'r', t: 'lava', n: LL('熔岩河', 'Lava River'), pts: [[968, 420], [860, 402], [740, 414], [610, 434], [490, 470], [400, 530], [352, 606]], w: 50 }], bridge: [[640, 388, 652, 474, 48], [812, 364, 812, 450, 48]],
      ledge: [{ id: 'l', x0: 372, x1: 552, y: 376, ramp: 404, gate: 1 }],
      patch: [{ id: 'e', t: 'grass', n: LL('熔渣草地', 'Slag Meadow'), x: 205, y: 528, rx: 100, ry: 32 }, { id: 'v', t: 'pebble', n: LL('河畔喷口', 'Riverside Vents'), x: 640, y: 534, rx: 108, ry: 28 }],
      ent: [['crystal', 306, 432, 1.25, { note: 0 }], ['crystal', 552, 520, 0.95, { note: 1 }], ['crystal', 760, 508, 0.7, { note: 2 }], ['vent', 612, 545, 0.9], ['vent', 698, 536, 1], ['boulder', 170, 440, 0.9]],
      hab: { flame_1: 'e', flame_2a: 'v' }, rare: [{ k: 'fissure', x: 884, y: 352, n: LL('熔岩裂隙', 'Lava Fissure'), sp: ['flame_2'] }, { k: 'nest', x: 598, y: 348, n: LL('热流岩巢', 'Thermal Rock Nest'), sp: ['flame_3'] }], chest: [512, 350],
    },
    pyra_3: {
      liq: [{ id: 'r', t: 'lava', n: LL('熔岩护河', 'Lava Moat'), pts: [[556, 314], [512, 380], [506, 450], [545, 530], [640, 566], [770, 578], [860, 610]], w: 46 }, { id: 'h', t: 'water', n: LL('温泉眼', 'Hot Spring'), x: 296, y: 352, rx: 46, ry: 14 }], bridge: [[466, 447, 552, 447, 48]],
      patch: [{ id: 'e', t: 'grass', n: LL('炎心草地', 'Flameheart Meadow'), x: 205, y: 530, rx: 104, ry: 32 }, { id: 'v', t: 'pebble', n: LL('火山喷口', 'Volcano Vent'), x: 398, y: 528, rx: 82, ry: 32 }],
      ent: [['vent', 372, 520, 1], ['vent', 436, 548, 0.85], ['crystal', 410, 410, 1], ['boulder', 250, 446, 0.9], ['crystal', 900, 470, 0.9], ['tree', 70, 440, 0.85]],
      hab: { flame_1: 'e', flame_2: 'v' }, rare: [{ k: 'nest', x: 890, y: 354, n: LL('余烬高巢', 'High Ember Nest'), sp: ['flame_3'] }, { k: 'bush', x: 430, y: 346, n: LL('耐热蕨丛', 'Heatproof Ferns'), sp: ['moss_1'] }, { k: 'liq', id: 'h', x: 296, y: 352, n: LL('温泉眼', 'Hot Spring'), sp: ['tide_1'] }],
    },
    // 霆云星: harbour of lightning rods / cloud corridor split by a storm gap / tower top
    volta_1: {
      liq: [{ id: 'p', t: 'plasma', n: LL('电浆洼', 'Plasma Puddle'), x: 470, y: 538, rx: 118, ry: 29 }],
      patch: [{ id: 'y', t: 'pebble', n: LL('避雷针阵', 'Lightning Rod Array'), x: 330, y: 396, rx: 116, ry: 32 }, { id: 'g', t: 'grass', n: LL('静电苇丛', 'Static Reeds'), x: 730, y: 522, rx: 98, ry: 32 }],
      ent: [['pylon', 252, 392, 0.9], ['pylon', 332, 376, 1.05], ['pylon', 414, 400, 0.9], ['boulder', 625, 432, 1], ['puff', 856, 552, 1], ['chime', 545, 392, 1]],
      hab: { bolt_1: 'y', bolt_2: 'p', plain_1: 'g' }, rare: [{ k: 'nest', x: 778, y: 350, n: LL('铜塔鸟巢', 'Copper Tower Nest') }],
    },
    volta_2: {
      liq: [{ id: 'r', t: 'storm', n: LL('云隙', 'Cloud Gap'), pts: [[470, 314], [440, 390], [472, 470], [446, 606]], w: 78 }], bridge: [[404, 455, 524, 455, 46]], ledge: [{ id: 'l', x0: 128, x1: 340, y: 386, ramp: 304, gate: 1 }],
      patch: [{ id: 'c', t: 'cloud', n: LL('积云甲板', 'Cumulus Deck'), x: 255, y: 532, rx: 122, ry: 32 }, { id: 'y', t: 'pebble', n: LL('积云针林', 'Cumulus Needles'), x: 700, y: 406, rx: 100, ry: 34 }],
      ent: [['pylon', 640, 400, 1.2, { note: 0 }], ['pylon', 742, 376, 0.95, { note: 1 }], ['pylon', 700, 446, 0.7, { note: 2 }], ['crystal', 548, 552, 1], ['puff', 860, 466, 1], ['boulder', 396, 548, 0.7]],
      hab: { bolt_1: 'y', bolt_2: 'c' }, rare: [{ k: 'scrap', x: 760, y: 548, n: LL('磁铁废堆', 'Magnet Scrap Heap') }], chest: [172, 356],
    },
    volta_3: {
      liq: [{ id: 'p', t: 'plasma', n: LL('雷池', 'Thunder Pool'), x: 300, y: 540, rx: 120, ry: 27 }, { id: 'h', t: 'water', n: LL('雨水洼', 'Rain Puddle'), x: 872, y: 556, rx: 46, ry: 13 }],
      patch: [{ id: 'y', t: 'pebble', n: LL('塔基避雷阵', 'Spire-Base Rods'), x: 365, y: 372, rx: 104, ry: 32 }, { id: 'c', t: 'cloud', n: LL('低垂云絮', 'Low-Hanging Cloud'), x: 560, y: 556, rx: 72, ry: 18 }],
      ent: [['pylon', 292, 366, 0.95], ['pylon', 372, 350, 1.1], ['pylon', 448, 380, 0.95], ['chime', 210, 470, 1], ['boulder', 470, 498, 0.9], ['puff', 720, 555, 0.9]],
      hab: { bolt_1: 'y', bolt_2: 'p' }, rare: [{ k: 'scrap', x: 170, y: 368, n: LL('磁暴残骸', 'Magstorm Wreck'), sp: ['bolt_3'] }, { k: 'liq', id: 'h', x: 872, y: 556, n: LL('雨水洼', 'Rain Puddle'), sp: ['tide_1'] }, { k: 'stump', x: 575, y: 346, n: LL('雷击焦木', 'Lightning-Charred Tree'), sp: ['flame_1'] }],
    },
    // 嶙峋星: camp under a mesa / canyon floor split by a ravine / ruined colonnade
    terron_1: {
      ledge: [{ id: 'l', x0: 470, x1: 690, y: 384, ramp: 500, n: LL('赭石台地', 'Ochre Mesa'), zone: [628, 358, 48, 16] }], block: [[0, 482, 148, 600], [824, 506, 960, 600]],
      patch: [{ id: 's', t: 'sand', n: LL('流沙盆地', 'Quicksand Basin'), x: 330, y: 520, rx: 122, ry: 34 }, { id: 'g', t: 'grass', n: LL('枯草丛', 'Dry Grass'), x: 700, y: 532, rx: 92, ry: 28 }],
      ent: [['tree', 250, 396, 1], ['tree', 790, 458, 0.85], ['boulder', 600, 450, 1], ['burrow', 520, 548, 1, { shy: 'plain_1' }], ['echo', 410, 420, 0.9], ['boulder', 190, 540, 0.75]],
      hab: { rock_1: 'l', rock_2: 's', plain_1: 'g' }, rare: [{ k: 'nest', x: 770, y: 346, n: LL('崖下鸟巢', 'Cliff-Foot Nest') }],
    },
    terron_2: {
      liq: [{ id: 'r', t: 'ravine', n: LL('回声裂谷', 'Echo Rift'), pts: [[262, 470], [400, 456], [560, 474], [760, 456], [970, 472]], w: 42 }], bridge: [[600, 432, 606, 510, 50]], ledge: [{ id: 'l', x0: 650, x1: 870, y: 380, ramp: 686, gate: 1 }], block: [[0, 492, 168, 600], [822, 510, 960, 600]],
      patch: [{ id: 'x', t: 'pebble', n: LL('晶砾坑', 'Crystal Gravel Pit'), x: 318, y: 542, rx: 88, ry: 24, gems: 1 }, { id: 'k', t: 'pebble', n: LL('碎岩坡', 'Scree Slope'), x: 300, y: 390, rx: 92, ry: 28 }],
      ent: [['echo', 190, 400, 1.25, { note: 0 }], ['echo', 560, 408, 0.95, { note: 1 }], ['echo', 520, 548, 0.7, { note: 2 }], ['tree', 598, 350, 0.75], ['boulder', 640, 545, 1]],
      hab: { rock_1: 'k', rock_2: 'x' }, rare: [{ k: 'burrow', x: 752, y: 540, n: LL('鳞甲洞穴', 'Scale Cave') }], chest: [830, 352],
    },
    terron_3: {
      block: [[0, 540, 142, 600], [842, 546, 960, 600]],
      patch: [{ id: 's', t: 'sand', n: LL('风沙石板', 'Sandblown Slabs'), x: 500, y: 545, rx: 100, ry: 24 }, { id: 'k', t: 'pebble', n: LL('断阶乱石', 'Broken Steps'), x: 515, y: 364, rx: 78, ry: 24 }],
      ent: [['pillar', 210, 372, 1], ['pillar', 210, 508, 0.85], ['pillar', 330, 366, 0.8], ['pillar', 340, 508, 1], ['echo', 440, 424, 0.9], ['crystal', 700, 552, 1], ['boulder', 390, 556, 0.85]],
      hab: { rock_1: 'k', rock_2: 's' }, rare: [{ k: 'burrow', x: 892, y: 372, n: LL('地宫裂口', 'Undercroft Breach'), sp: ['rock_3'] }, { k: 'fissure', x: 196, y: 556, n: LL('残火坑', 'Dying Fire Pit'), sp: ['flame_1'] }, { k: 'scrap', x: 612, y: 348, n: LL('古代电机残骸', 'Ancient Dynamo Wreck'), sp: ['bolt_1'] }],
    },
    // 穹风星: dock island cut by a sky gap / three islets joined by rope bridges / summit with a wind eye
    aeris_1: {
      liq: [{ id: 'r', t: 'sky', n: LL('云海缺口', 'Cloud Sea Gap'), pts: [[728, 314], [700, 385], [728, 470], [706, 606]], w: 74 }], bridge: [[656, 447, 780, 447, 46]],
      patch: [{ id: 'f', t: 'flower', n: LL('风铃花田', 'Windbell Field'), x: 225, y: 535, rx: 118, ry: 30 }, { id: 'g', t: 'grass', n: LL('银穗草', 'Silverspike Grass'), x: 520, y: 548, rx: 98, ry: 25 }], air: [{ id: 'a', n: LL('崖边上升气流', 'Cliffside Updraft'), x: 690, y: 372, rx: 90, ry: 26 }],
      ent: [['tree', 345, 378, 1], ['tree', 560, 368, 0.85], ['chime', 440, 398, 1], ['puff', 830, 545, 1], ['boulder', 190, 398, 0.9], ['burrow', 610, 500, 0.9, { shy: 'plain_1' }]],
      hab: { gale_1: 'f', gale_2: 'a', plain_1: 'g' }, rare: [{ k: 'nest', x: 862, y: 352, n: LL('悬崖鸟巢', 'Cliff Nest') }],
    },
    aeris_2: {
      liq: [{ id: 'r', t: 'sky', n: LL('左云隙', 'Left Cloud Gap'), pts: [[290, 314], [318, 420], [286, 606]], w: 60 }, { id: 'q', t: 'sky', n: LL('右云隙', 'Right Cloud Gap'), pts: [[672, 314], [640, 430], [676, 606]], w: 60 }, { id: 'h', t: 'sky', n: LL('雾眼', 'Mist Eye'), x: 838, y: 356, rx: 50, ry: 15 }], bridge: [[262, 452, 366, 452, 46], [592, 452, 696, 452, 46]],
      ledge: [{ id: 'l', x0: 396, x1: 580, y: 382, ramp: 428, gate: 1 }], patch: [{ id: 'f', t: 'flower', n: LL('石隙花坛', 'Crevice Flowerbed'), x: 170, y: 536, rx: 82, ry: 26 }, { id: 'g', t: 'grass', n: LL('风草坪', 'Windgrass Lawn'), x: 790, y: 544, rx: 84, ry: 24 }],
      air: [{ id: 'a', n: LL('回廊风带', 'Gallery Wind Stream'), x: 480, y: 520, rx: 150, ry: 28 }],
      ent: [['chime', 175, 388, 1.2, { note: 0 }], ['chime', 420, 540, 0.95, { note: 1 }], ['chime', 745, 420, 0.72, { note: 2 }], ['puff', 545, 556, 0.9], ['tree', 120, 372, 0.85], ['bloom', 572, 500, 0.9]],
      hab: { gale_1: 'f', gale_2: 'a' }, rare: [{ k: 'liq', id: 'h', x: 838, y: 356, n: LL('雾眼', 'Mist Eye') }], chest: [540, 354],
    },
    aeris_3: {
      liq: [{ id: 'w', t: 'sky', n: LL('风眼', 'Wind\'s Eye'), x: 400, y: 362, rx: 104, ry: 26 }, { id: 'h', t: 'sky', n: LL('龙息云井', 'Dragonbreath Cloudwell'), x: 884, y: 352, rx: 46, ry: 14 }],
      patch: [{ id: 'c', t: 'cloud', n: LL('云絮甲板', 'Cloudfluff Deck'), x: 270, y: 540, rx: 130, ry: 28 }, { id: 'g', t: 'grass', n: LL('高原银草', 'Highland Silvergrass'), x: 800, y: 546, rx: 90, ry: 22 }], air: [{ id: 'a', n: LL('风眼上空', 'Above the Wind\'s Eye'), x: 400, y: 372, rx: 120, ry: 26 }],
      ent: [['tree', 215, 380, 1], ['tree', 540, 556, 0.8], ['chime', 480, 462, 1], ['puff', 110, 540, 0.9], ['boulder', 450, 540, 0.8], ['bloom', 300, 455, 1]],
      hab: { gale_1: 'c', gale_2: 'a' }, rare: [{ k: 'liq', id: 'h', x: 884, y: 352, n: LL('龙息云井', 'Dragonbreath Cloudwell'), sp: ['gale_3'] }, { k: 'bush', x: 566, y: 350, n: LL('悬空苔丛', 'Hanging Moss'), sp: ['moss_1'] }, { k: 'scrap', x: 172, y: 476, n: LL('遗落风标', 'Lost Wind Vane'), sp: ['bolt_1'] }, { k: 'burrow', x: 640, y: 552, n: LL('浮岩洞', 'Floating Rock Cave'), sp: ['rock_1'] }],
    },
    // 星渊: star shallows / mirror corridor / ring of pools
    nebula_1: {
      liq: [{ id: 's', t: 'star', n: LL('星辉浅湾', 'Starglow Shallows'), x: 470, y: 382, rx: 205, ry: 40 }],
      patch: [{ id: 'x', t: 'pebble', n: LL('星砂滩', 'Star-Sand Beach'), x: 270, y: 534, rx: 112, ry: 30, gems: 1 }, { id: 'g', t: 'grass', n: LL('星芒草', 'Starburst Grass'), x: 640, y: 540, rx: 108, ry: 28 }],
      ent: [['crystal', 440, 496, 1], ['tree', 730, 408, 0.95], ['bloom', 330, 460, 1], ['boulder', 180, 470, 1], ['burrow', 480, 560, 0.9, { shy: 'plain_1' }], ['crystal', 800, 500, 0.8]],
      hab: { star_1: 'x', star_2: 's', plain_1: 'g' }, rare: [{ k: 'nest', x: 776, y: 352, n: LL('星桥鸟巢', 'Star Bridge Nest') }],
    },
    nebula_2: {
      liq: [{ id: 's', t: 'star', n: LL('镜面星池', 'Mirror Star Pool'), x: 236, y: 388, rx: 126, ry: 32 }, { id: 'h', t: 'void', n: LL('虚隙', 'Void Gap'), x: 758, y: 478, rx: 58, ry: 18 }], ledge: [{ id: 'l', x0: 634, x1: 860, y: 386, ramp: 672, gate: 1 }],
      patch: [{ id: 'x', t: 'pebble', n: LL('碎晶阶', 'Broken Crystal Steps'), x: 270, y: 542, rx: 104, ry: 25, gems: 1 }, { id: 'g', t: 'grass', n: LL('流光草', 'Streamlight Grass'), x: 740, y: 550, rx: 84, ry: 20 }],
      ent: [['crystal', 400, 476, 1.3, { note: 0 }], ['crystal', 604, 470, 0.95, { note: 1 }], ['crystal', 500, 560, 0.7, { note: 2 }], ['bloom', 150, 462, 1], ['puff', 610, 556, 0.9], ['boulder', 400, 396, 0.7]],
      hab: { star_1: 'x', star_2: 's' }, rare: [{ k: 'liq', id: 'h', x: 758, y: 478, n: LL('虚隙', 'Void Gap') }], chest: [820, 358],
    },
    nebula_3: {
      liq: [{ id: 's', t: 'star', n: LL('诞生星池', 'Birth Star Pool'), x: 290, y: 372, rx: 116, ry: 30 }, { id: 'q', t: 'star', n: LL('倒影星池', 'Reflecting Star Pool'), x: 300, y: 548, rx: 112, ry: 25 }, { id: 'h', t: 'void', n: LL('虚渊之眼', 'Eye of the Void'), x: 882, y: 350, rx: 52, ry: 16 }, { id: 'u', t: 'tide', n: LL('月潮眼', 'Moontide Eye'), x: 560, y: 350, rx: 48, ry: 14 }],
      patch: [{ id: 'x', t: 'pebble', n: LL('环心晶原', 'Ringheart Crystals'), x: 510, y: 540, rx: 84, ry: 26, gems: 1 }],
      ent: [['crystal', 440, 412, 1.1], ['crystal', 420, 492, 0.8], ['bloom', 236, 462, 1], ['echo', 460, 352, 0.85], ['tree', 740, 556, 0.8]],
      hab: { star_1: 'x', star_2: ['s', 'q'] }, rare: [{ k: 'liq', id: 'h', x: 882, y: 350, n: LL('虚渊之眼', 'Eye of the Void'), sp: ['star_3'] }, { k: 'liq', id: 'u', x: 560, y: 350, n: LL('月潮眼', 'Moontide Eye'), sp: ['tide_1'] }, { k: 'fissure', x: 150, y: 496, n: LL('余温星核', 'Lukewarm Star Core'), sp: ['flame_1'] }, { k: 'nest', x: 640, y: 556, n: LL('星云茧巢', 'Nebula Cocoon Nest'), sp: ['gale_1'] }, { k: 'burrow', x: 880, y: 530, n: LL('陨星坑', 'Meteor Crater'), sp: ['rock_1'] }],
    },
    // 凛霜星 (outer ring): a frozen lake to glide over / ice field split by two crevasses, three singing icicles / frozen nave of ice columns
    glacia_1: {
      liq: [{ id: 'h', t: 'tide', n: LL('冰钓洞', 'Ice-Fishing Hole'), x: 566, y: 500, rx: 40, ry: 12 }],
      patch: [{ id: 'i', t: 'ice', n: LL('镜面冻湖', 'Mirror-Ice Lake'), x: 456, y: 474, rx: 232, ry: 58 }, { id: 'g', t: 'grass', n: LL('霜茅丛', 'Frosted Sedge'), x: 806, y: 524, rx: 86, ry: 30 }], air: [{ id: 'a', n: LL('冻湖上空', 'Above the Frozen Lake'), x: 330, y: 452, rx: 90, ry: 24 }],
      ent: [['tree', 336, 372, 1], ['tree', 566, 366, 0.85], ['icicle', 742, 450, 0.8], ['boulder', 196, 530, 0.9], ['burrow', 700, 556, 0.9, { shy: 'plain_1' }]],
      hab: { frost_1: 'i', frost_2: 'a', plain_1: 'g' }, rare: [{ k: 'nest', x: 452, y: 356, n: LL('雪檐鸟巢', 'Snowy Eaves Nest') }],
    },
    glacia_2: {
      liq: [{ id: 'r', t: 'crevasse', n: LL('西蓝隙', 'West Blue Cleft'), pts: [[322, 314], [366, 396], [332, 480], [358, 606]], w: 56 }, { id: 'q', t: 'crevasse', n: LL('东蓝隙', 'East Blue Cleft'), pts: [[970, 452], [860, 474], [740, 456], [630, 494], [576, 606]], w: 50 }], bridge: [[290, 446, 410, 446, 46], [792, 414, 796, 512, 48]],
      ledge: [{ id: 'l', x0: 610, x1: 830, y: 378, ramp: 646, gate: 1 }],
      patch: [{ id: 's', t: 'cloud', n: LL('新雪堆', 'Fresh Snowdrift'), x: 200, y: 540, rx: 92, ry: 24 }, { id: 'i', t: 'ice', n: LL('裂隙间的薄冰', 'Thin Ice in the Cleft'), x: 500, y: 470, rx: 76, ry: 26 }], air: [{ id: 'a', n: LL('冰拱下的寒气', 'Chill Under the Ice Arch'), x: 470, y: 392, rx: 66, ry: 18 }],
      ent: [['icicle', 224, 482, 1.25, { note: 0 }], ['icicle', 430, 412, 0.95, { note: 1 }], ['icicle', 690, 548, 0.7, { note: 2 }], ['boulder', 556, 420, 0.7], ['tree', 262, 400, 0.75]],
      hab: { frost_1: 's', frost_2: 'a' }, rare: [{ k: 'burrow', x: 782, y: 556, n: LL('冰蚀洞', 'Ice-Carved Cave') }], chest: [792, 352],
    },
    glacia_3: {
      liq: [{ id: 'r', t: 'crevasse', n: LL('沉睡冰缝', 'Sleeping Crevasse'), pts: [[356, 500], [430, 526], [510, 536], [590, 556]], w: 34 }, { id: 'u', t: 'tide', n: LL('融冰眼', 'Meltwater Eye'), x: 548, y: 352, rx: 46, ry: 13 }],
      patch: [{ id: 'i', t: 'ice', n: LL('冰堂中殿', 'Ice Hall Nave'), x: 452, y: 440, rx: 126, ry: 36 }, { id: 's', t: 'cloud', n: LL('穹顶落雪', 'Dome Snowfall'), x: 226, y: 546, rx: 100, ry: 22 }], air: [{ id: 'a', n: LL('冰柱之间', 'Among the Ice Pillars'), x: 392, y: 398, rx: 92, ry: 20 }],
      ent: [['icecol', 170, 372, 1], ['icecol', 330, 366, 0.85], ['icecol', 310, 500, 1], ['icecol', 684, 556, 0.8], ['icecol', 888, 392, 1], ['crystal', 400, 560, 0.7]],
      hab: { frost_1: 's', frost_2: 'a' }, rare: [{ k: 'burrow', x: 800, y: 556, n: LL('冰堂侧窟', 'Ice Hall Side Grotto'), sp: ['frost_3'] }, { k: 'liq', id: 'u', x: 548, y: 352, n: LL('融冰眼', 'Meltwater Eye'), sp: ['tide_1'] }, { k: 'nest', x: 440, y: 350, n: LL('倒挂冰巢', 'Hanging Ice Nest'), sp: ['gale_1'] }],
    },
    // 砺锋星 (outer ring): terrace of training posts and banners / canyon spur ringed by a gorge, three gongs / the great ring
    agon_1: {
      patch: [{ id: 'k', t: 'sand', n: LL('练步沙地', 'Footwork Sand'), x: 268, y: 516, rx: 118, ry: 34 }, { id: 'y', t: 'pebble', n: LL('桩阵', 'Post Array'), x: 610, y: 504, rx: 116, ry: 38 }, { id: 'g', t: 'grass', n: LL('崖边枯草', 'Cliff-Edge Dry Grass'), x: 806, y: 546, rx: 78, ry: 20 }],
      ent: [['post', 548, 490, 0.95], ['post', 614, 520, 1.1], ['post', 672, 484, 0.85], ['banner', 212, 384, 1], ['banner', 752, 384, 1], ['tree', 432, 372, 1], ['drum', 664, 392, 0.8], ['burrow', 440, 556, 0.9, { shy: 'plain_1' }]],
      hab: { brawl_1: 'k', brawl_2: 'y', plain_1: 'g' }, rare: [{ k: 'nest', x: 500, y: 350, n: LL('旗杆鸟巢', 'Flagpole Nest') }],
    },
    agon_2: {
      liq: [{ id: 'r', t: 'ravine', n: LL('环谷深涧', 'Ring Gorge Ravine'), pts: [[304, 314], [286, 392], [352, 474], [500, 500], [648, 474], [716, 392], [698, 314]], w: 50 }], bridge: [[250, 430, 372, 430, 46], [628, 430, 752, 430, 46]],
      ledge: [{ id: 'l', x0: 400, x1: 606, y: 376, ramp: 436, gate: 1 }],
      patch: [{ id: 's', t: 'sand', n: LL('石环沙场', 'Stone Ring Sandlot'), x: 236, y: 546, rx: 96, ry: 20 }, { id: 'g', t: 'pebble', n: LL('碎环滩', 'Broken Ring Bank'), x: 736, y: 542, rx: 96, ry: 22 }],
      ent: [['gong', 588, 444, 1.1, { note: 0 }], ['gong', 176, 480, 0.95, { note: 1 }], ['gong', 808, 484, 0.75, { note: 2 }], ['ring', 120, 384, 0.9], ['ring', 610, 552, 0.8], ['banner', 740, 372, 0.8]],
      hab: { brawl_1: 's', brawl_2: 'g' }, rare: [{ k: 'nest', x: 446, y: 556, n: LL('涧边石巢', 'Ravine Stone Nest') }], chest: [526, 350],
    },
    agon_3: {
      patch: [{ id: 'o', t: 'arena', n: LL('镇鼓擂心', 'Great Drum Center'), x: 690, y: 452, rx: 214, ry: 74 }, { id: 's', t: 'sand', n: LL('热身沙圈', 'Warm-Up Ring'), x: 236, y: 532, rx: 110, ry: 30 }, { id: 'k', t: 'pebble', n: LL('断桩堆', 'Broken Post Pile'), x: 400, y: 390, rx: 74, ry: 24 }],
      ent: [['drum', 530, 366, 1], ['drum', 896, 372, 1], ['banner', 176, 376, 1], ['banner', 440, 470, 0.9], ['post', 366, 474, 1], ['post', 420, 540, 0.85]],
      hab: { brawl_1: 's', brawl_2: 'k' }, rare: [{ k: 'nest', x: 330, y: 352, n: LL('看台高巢', 'Grandstand Nest'), sp: ['brawl_3'] }, { k: 'burrow', x: 560, y: 558, n: LL('擂台石缝', 'Arena Stone Crack'), sp: ['rock_1'] }, { k: 'fissure', x: 800, y: 556, n: LL('火盆坑', 'Brazier Pit'), sp: ['flame_1'] }],
    },
    // 腐沼星 (outer ring): stilt village, boardwalks over green water / giant puffing mushrooms, a chest on an islet behind sunken lily pads / drowned crater garden
    mire_1: {
      liq: [{ id: 'b', t: 'bog', n: LL('栈桥下的绿水', 'Green Water Under the Walkway'), pts: [[430, 314], [400, 380], [434, 450], [396, 524], [420, 606]], w: 104, z: [[402, 378, 26, 9], [402, 532, 26, 16]] }, { id: 'q', t: 'bog', n: LL('寨边支流', 'Village Creek'), pts: [[970, 462], [862, 470], [746, 486], [660, 540], [640, 606]], w: 54 }],
      bridge: [[336, 442, 510, 442, 46], [812, 432, 818, 526, 48]],
      patch: [{ id: 'g', t: 'grass', n: LL('苇丛', 'Reed Bed'), x: 200, y: 526, rx: 104, ry: 30 }, { id: 'm', t: 'shroom', n: LL('寨脚菌圈', 'Village Fungus Ring'), x: 606, y: 470, rx: 62, ry: 22 }], air: [{ id: 'a', n: LL('晾网架上', 'On the Net Racks'), x: 730, y: 420, rx: 60, ry: 16 }],
      ent: [['jar', 142, 386, 0.85], ['sporecap', 306, 372, 0.85], ['tree', 706, 372, 0.9], ['jar', 262, 462, 0.75], ['bloom', 760, 560, 0.9], ['burrow', 540, 556, 0.85, { shy: 'plain_1' }]],
      hab: { venom_1: 'b', venom_2: 'm', plain_1: 'g', plain_2: 'a', tide_2: 'q' }, rare: [{ k: 'nest', x: 800, y: 366, n: LL('桩顶旧巢', 'Old Piling Nest') }],
    },
    mire_2: {
      liq: [{ id: 'l', t: 'bog', n: LL('雾面菌湖', 'Misty Fungus Lake'), x: 668, y: 372, rx: 168, ry: 46 }, { id: 'p', t: 'bog', n: LL('蝾螈浅塘', 'Newt Pond'), x: 318, y: 548, rx: 78, ry: 18 }], isle: [702, 360, 50, 17], pads: [624, 430, 676, 368, 40],
      patch: [{ id: 'm', t: 'shroom', n: LL('巨菌脚下', 'Foot of the Giant Cap'), x: 704, y: 540, rx: 92, ry: 24 }, { id: 'g', t: 'grass', n: LL('腐叶堆', 'Leaf Litter'), x: 172, y: 512, rx: 84, ry: 24 }], air: [{ id: 'a', n: LL('孢子雾里', 'In the Spore Mist'), x: 480, y: 440, rx: 70, ry: 20 }],
      ent: [['sporecap', 322, 430, 1.1, { note: 0 }], ['sporecap', 580, 500, 0.85, { note: 1 }], ['sporecap', 786, 470, 0.62, { note: 2 }], ['tree', 458, 372, 0.9], ['jar', 296, 366, 0.8]],
      secret: { mark: '●', open: LL('三团孢子连成一片，湖底的睡莲叶一片片浮了上来！', 'Three puffs of spores join into one, and the water lily pads float up one by one from the lake bed!'), hint: LL('宝箱在湖心，水走不过去。大帽子的蘑菇有三顶，从最大的拍到最小的试试？', 'The chest sits in the middle of the lake, too far to wade. There are three big-capped mushrooms. Try patting them from the largest to the smallest?') },
      hab: { venom_1: ['p', 'l'], venom_2: 'm', moss_2: 'g' }, rare: [{ k: 'stump', x: 420, y: 452, n: LL('空心菌桩', 'Hollow Fungus Stump') }], chest: [708, 356],
    },
    mire_3: {
      liq: [{ id: 'g', t: 'bog', n: LL('沉没花园', 'Sunken Garden'), x: 760, y: 354, rx: 150, ry: 24 }, { id: 'p', t: 'bog', n: LL('陨池浅湾', 'Meteor Pool Shallows'), x: 374, y: 528, rx: 104, ry: 25 }, { id: 'u', t: 'tide', n: LL('清水眼', 'Clearwater Eye'), x: 540, y: 356, rx: 44, ry: 13 }],
      patch: [{ id: 'm', t: 'shroom', n: LL('坑沿菌圃', 'Pit-Edge Fungus Bed'), x: 446, y: 438, rx: 74, ry: 24 }, { id: 's', t: 'grass', n: LL('湿苔草甸', 'Wet Moss Meadow'), x: 176, y: 510, rx: 72, ry: 22 }],
      ent: [['sporecap', 158, 374, 0.9], ['jar', 340, 386, 0.85], ['sporecap', 440, 366, 0.7], ['tree', 616, 560, 0.75], ['bloom', 860, 480, 1]],
      hab: { venom_1: 'p', venom_2: 'm' }, rare: [{ k: 'stump', x: 800, y: 558, n: LL('倒伏菌桩', 'Fallen Fungus Trunk'), sp: ['venom_3'] }, { k: 'bush', x: 250, y: 470, n: LL('湿苔丛', 'Wet Moss Patch'), sp: ['moss_1'] }, { k: 'liq', id: 'u', x: 540, y: 356, n: LL('清水眼', 'Clearwater Eye'), sp: ['tide_1'] }],
    },
    // 锈环站 (outer ring): docking concourse with a round view window / foundry with two belts, a melt channel and three valves / the key vault
    ferra_1: {
      liq: [{ id: 'h', t: 'hatch', n: LL('破开的甲板', 'Breached Deck'), x: 432, y: 548, rx: 88, ry: 20 }],
      patch: [{ id: 'c', t: 'belt', n: LL('行李传送带', 'Luggage Belt'), x: 520, y: 466, rx: 186, ry: 19, flow: [74, 0] }, { id: 'k', t: 'plate', n: LL('检修格栅', 'Service Grating'), x: 204, y: 516, rx: 104, ry: 28 }, { id: 'w', t: 'pebble', n: LL('废料堆', 'Scrap Heap'), x: 706, y: 544, rx: 96, ry: 20 }], air: [{ id: 'a', n: LL('环廊顶灯旁', 'By the Ring Lamps'), x: 700, y: 430, rx: 76, ry: 14 }],
      ent: [['port', 372, 376, 1], ['arm', 726, 390, 0.95], ['crate', 158, 448, 0.9], ['crate', 836, 484, 0.85], ['tree', 530, 366, 0.85], ['burrow', 594, 556, 0.85, { shy: 'plain_1' }]],
      hab: { gear_1: 'k', gear_2: 'w', plain_1: 'k', plain_2: 'a', bolt_1: 'w' }, rare: [{ k: 'scrap', x: 798, y: 362, n: LL('报废分拣箱', 'Scrapped Sorting Bin') }],
    },
    ferra_2: {
      liq: [{ id: 'r', t: 'lava', n: LL('铸流槽', 'Casting Channel'), pts: [[336, 314], [356, 396], [334, 478], [352, 606]], w: 44 }], bridge: [[292, 440, 402, 440, 46]],
      ledge: [{ id: 'l', x0: 566, x1: 790, y: 376, ramp: 606, gate: 1 }],
      patch: [{ id: 'c', t: 'belt', n: LL('上料传送带', 'Loading Belt'), x: 604, y: 468, rx: 168, ry: 17, flow: [84, 0] }, { id: 'e', t: 'belt', n: LL('下料传送带', 'Unloading Belt'), x: 614, y: 534, rx: 136, ry: 17, flow: [-84, 0] }, { id: 'k', t: 'plate', n: LL('冷却格栅', 'Cooling Grate'), x: 196, y: 548, rx: 74, ry: 18 }, { id: 'w', t: 'pebble', n: LL('浇口碎料', 'Sprue Scrap'), x: 806, y: 520, rx: 44, ry: 16 }],
      ent: [['valve', 190, 484, 1, { note: 0 }], ['valve', 838, 466, 1, { note: 1 }], ['valve', 424, 560, 1, { note: 2 }], ['arm', 536, 434, 0.85], ['arm', 716, 434, 0.85], ['crate', 838, 400, 0.8]],
      secret: { mark: '▮', open: LL('三道阀门依次泄压，高台的卷帘门吱呀一声升了上去！', 'One after another, the three valves let off steam, and the shutter on the platform creaks its way up!'), hint: LL('卷帘门锁着。厅里有三个阀门，灯少的先拧，灯多的后拧？', 'The shutter is locked. There are three valves in the hall. Turn the one with fewest lights first, and the one with most lights last?') },
      hab: { gear_1: 'k', gear_2: 'w', flame_2: 'k' }, rare: [{ k: 'scrap', x: 262, y: 366, n: LL('冷掉的炉渣箱', 'Cold Slag Bin') }], chest: [752, 350],
    },
    ferra_3: {
      liq: [{ id: 'h', t: 'hatch', n: LL('漏光的舱底', 'Leaky-Light Hold'), x: 414, y: 548, rx: 76, ry: 18 }],
      patch: [{ id: 'o', t: 'arena', n: LL('库门转盘', 'Vault Door Turntable'), x: 700, y: 452, rx: 196, ry: 68 }, { id: 'k', t: 'plate', n: LL('深库格栅', 'Vault Grating'), x: 226, y: 528, rx: 96, ry: 26 }, { id: 'w', t: 'pebble', n: LL('散落的钥匙', 'Scattered Keys'), x: 414, y: 446, rx: 70, ry: 22, gems: 1 }],
      ent: [['crate', 158, 378, 0.95], ['tree', 338, 372, 0.95], ['arm', 532, 370, 1], ['arm', 898, 376, 1], ['valve', 316, 470, 0.9], ['crate', 600, 560, 0.75]],
      hab: { gear_1: 'k', gear_2: 'w' }, rare: [{ k: 'scrap', x: 806, y: 558, n: LL('锁死的维修柜', 'Jammed Repair Locker'), sp: ['gear_3'] }, { k: 'scrap', x: 640, y: 352, n: LL('电磁吊钩堆', 'Magnet Hook Pile'), sp: ['bolt_3'] }, { k: 'fissure', x: 436, y: 360, n: LL('漏热的焊缝', 'Warm Weld Seam'), sp: ['flame_1'] }],
    },
    // 幽幕星 (outer ring): lamp-lit town, every lamp can be lit / black glass trees that ring in different notes / pit under a standing eclipse
    umbra_1: {
      liq: [{ id: 'c', t: 'ink', n: LL('映灯河', 'Lamp-Mirror River'), pts: [[970, 478], [850, 474], [730, 500], [660, 548], [644, 606]], w: 50 }], bridge: [[806, 436, 812, 532, 48]],
      patch: [{ id: 'g', t: 'grass', n: LL('暮草坡', 'Duskgrass Slope'), x: 196, y: 544, rx: 104, ry: 22 }, { id: 'f', t: 'flower', n: LL('夜开花圃', 'Night-Bloom Garden'), x: 440, y: 498, rx: 86, ry: 28 }], air: [{ id: 'a', n: LL('檐角之间', 'Between the Eaves'), x: 700, y: 430, rx: 66, ry: 16 }],
      ent: [['lamp', 176, 392, 1], ['lamp', 440, 402, 1], ['lamp', 552, 452, 1], ['lamp', 738, 380, 1], ['lamp', 246, 486, 1], ['tree', 534, 364, 0.9], ['bloom', 760, 562, 0.9], ['burrow', 556, 560, 0.85, { shy: 'plain_1' }]],
      hab: { shade_1: 'g', shade_2: 'f', plain_1: 'g', plain_2: 'a', star_2: 'c' }, rare: [{ k: 'nest', x: 812, y: 352, n: LL('屋檐旧巢', 'Old Eaves Nest') }],
    },
    umbra_2: {
      liq: [{ id: 'r', t: 'ink', n: LL('照不出影的溪', 'Shadowless Brook'), pts: [[690, 314], [672, 386], [714, 456], [690, 530], [706, 606]], w: 44 }], bridge: [[652, 436, 766, 436, 46]],
      ledge: [{ id: 'l', x0: 400, x1: 616, y: 374, ramp: 442, gate: 1 }],
      patch: [{ id: 'g', t: 'grass', n: LL('影子草', 'Shadow Grass'), x: 262, y: 548, rx: 96, ry: 20 }, { id: 's', t: 'pebble', n: LL('碎玻璃滩', 'Broken Glass Bank'), x: 496, y: 520, rx: 76, ry: 22, gems: 1 }], air: [{ id: 'a', n: LL('玻璃枝下', 'Under the Glass Boughs'), x: 790, y: 540, rx: 56, ry: 16 }],
      ent: [['glass', 300, 446, 1.15, { note: 0 }], ['glass', 492, 454, 0.92, { note: 1 }], ['glass', 800, 498, 0.7, { note: 2 }], ['glass', 150, 512, 0.85, { tone: 3 }], ['glass', 842, 384, 0.95, { tone: 4 }], ['glass', 604, 466, 0.7, { tone: 3 }]],
      secret: { mark: '♪', open: LL('三声玻璃响叠成一句，坡口的黑刺缩回了地里！', 'Three notes of glass run together into one phrase, and the black spikes on the slope sink back into the ground!'), hint: LL('黑刺封住了坡口。林子里胖瘦不同的玻璃树，从最低的声音敲到最高的试试？', 'Black spikes block the slope. The glass trees in the grove are all of different widths. Try sounding them from the lowest note to the highest?') },
      hab: { shade_1: 'g', shade_2: 's', gale_1: 'a' }, rare: [{ k: 'nest', x: 756, y: 360, n: LL('玻璃枝间的茧', 'Cocoon in the Glass Boughs') }], chest: [580, 348],
    },
    umbra_3: {
      liq: [{ id: 'u', t: 'void', n: LL('无光井', 'Lightless Well'), x: 594, y: 350, rx: 46, ry: 13 }],
      patch: [{ id: 'o', t: 'eclipse', n: LL('蚀影圆场', 'Eclipse Circle'), x: 694, y: 456, rx: 206, ry: 70 }, { id: 'g', t: 'grass', n: LL('坑底影草', 'Pit-Floor Shadow Grass'), x: 230, y: 534, rx: 108, ry: 26 }, { id: 's', t: 'pebble', n: LL('坠落的碎镜', 'Fallen Mirror Shards'), x: 404, y: 444, rx: 70, ry: 22, gems: 1 }],
      ent: [['lamp', 166, 384, 1], ['lamp', 442, 508, 1], ['lamp', 896, 384, 1], ['glass', 336, 370, 0.9, { tone: 1 }], ['glass', 400, 562, 0.65, { tone: 4 }], ['pillar', 500, 362, 0.9]],
      hab: { shade_1: 'g', shade_2: 's' }, rare: [{ k: 'burrow', x: 808, y: 560, n: LL('倒悬石隙', 'Hanging Stone Crack'), sp: ['shade_3'] }, { k: 'liq', id: 'u', x: 594, y: 350, n: LL('无光井', 'Lightless Well'), sp: ['star_3'] }, { k: 'nest', x: 556, y: 560, n: LL('坑风旧巢', 'Pit-Wind Old Nest'), sp: ['gale_3'] }],
    },
    // 鸣砂星 (outer ring): dunes with wind harps and sliding sand / organ-pipe canyon, three resonant stones / bowl of fused glass
    sona_1: {
      patch: [{ id: 's', t: 'slide', n: LL('流沙坡', 'Quicksand Slope'), x: 446, y: 496, rx: 144, ry: 40, flow: [50, 5] }, { id: 'd', t: 'sand', n: LL('细沙窝', 'Fine Sand Hollow'), x: 196, y: 518, rx: 96, ry: 28 }, { id: 'g', t: 'grass', n: LL('沙蒲丛', 'Sandrush Patch'), x: 744, y: 528, rx: 90, ry: 22 }], air: [{ id: 'a', n: LL('歌丘上空', 'Above the Singing Dunes'), x: 690, y: 440, rx: 76, ry: 18 }],
      ent: [['harp', 334, 402, 1], ['harp', 708, 394, 0.85], ['harp', 150, 452, 0.75], ['reso', 640, 480, 0.75, { tone: 3 }], ['tree', 494, 368, 0.95], ['burrow', 612, 558, 0.85, { shy: 'plain_1' }]],
      hab: { chime_1: 'd', chime_2: 'g', plain_1: 'g', plain_2: 'a', rock_1: 'd' }, rare: [{ k: 'nest', x: 796, y: 364, n: LL('桅杆石上的巢', 'Mast Rock Nest') }],
    },
    sona_2: {
      liq: [{ id: 'r', t: 'sink', n: LL('落沙深缝', 'Sandfall Chasm'), pts: [[356, 314], [332, 396], [376, 474], [350, 606]], w: 46 }], bridge: [[298, 440, 416, 440, 46]],
      ledge: [{ id: 'l', x0: 600, x1: 822, y: 376, ramp: 640, gate: 1 }],
      patch: [{ id: 's', t: 'slide', n: LL('唱歌的流沙', 'Singing Quicksand'), x: 632, y: 474, rx: 104, ry: 26, flow: [50, 8] }, { id: 'd', t: 'sand', n: LL('管影下的凉沙', 'Cool Sand Under the Pipes'), x: 214, y: 542, rx: 80, ry: 22 }, { id: 'g', t: 'pebble', n: LL('断管石滩', 'Broken Pipe Bank'), x: 672, y: 548, rx: 86, ry: 20 }], air: [{ id: 'a', n: LL('风管出口', 'Windpipe Mouth'), x: 520, y: 400, rx: 50, ry: 16 }],
      ent: [['reso', 216, 476, 1.2, { note: 0 }], ['reso', 484, 448, 0.95, { note: 1 }], ['reso', 800, 472, 0.7, { note: 2 }], ['pipe', 268, 372, 0.9], ['pipe', 548, 372, 0.8], ['pipe', 872, 388, 0.9], ['harp', 568, 560, 0.7]],
      secret: { mark: '♪', open: LL('低、中、高三声相和，石管子缓缓沉进了沙里！', 'Low, middle and high fall into harmony, and the stone pipes sink slowly into the sand!'), hint: LL('石管子挡着坡口。峡谷里有三块圆石会唱歌，从最大的敲到最小的试试？', 'Stone pipes block the slope. Three round stones in the canyon can sing. Try sounding them from the largest to the smallest?') },
      hab: { chime_1: 'd', chime_2: 'g', gale_1: 'a' }, rare: [{ k: 'burrow', x: 784, y: 554, n: LL('管根石窍', 'Pipe-Root Hollow') }], chest: [786, 350],
    },
    sona_3: {
      patch: [{ id: 'o', t: 'glass', n: LL('熔玻璃盆', 'Molten Glass Basin'), x: 700, y: 454, rx: 206, ry: 70 }, { id: 'd', t: 'sand', n: LL('坑沿软沙', 'Pit-Edge Soft Sand'), x: 230, y: 532, rx: 108, ry: 26 }, { id: 'g', t: 'pebble', n: LL('碎音石滩', 'Broken-Note Bank'), x: 408, y: 444, rx: 68, ry: 22 }],
      ent: [['pipe', 166, 380, 1], ['pipe', 336, 370, 0.85], ['harp', 430, 508, 0.8], ['reso', 516, 368, 0.95, { tone: 0 }], ['reso', 898, 384, 0.8, { tone: 4 }], ['pipe', 600, 562, 0.6]],
      hab: { chime_1: 'd', chime_2: 'g' }, rare: [{ k: 'burrow', x: 806, y: 560, n: LL('羚群歇脚的岩影', 'Antelope Rest Shade'), sp: ['chime_3'] }, { k: 'nest', x: 430, y: 352, n: LL('坑壁高巢', 'High Pit-Wall Nest'), sp: ['gale_2'] }, { k: 'burrow', x: 470, y: 562, n: LL('滚石旧窝', 'Old Boulder Burrow'), sp: ['rock_3'] }],
    },
  };

  const line = (sp) => sp.slice(0, -1);
  const SWIM = /^(tide_|star_2|venom_1)/, FLY = { plain_2a: 20, plain_2b: 26, gale_1b: 14, gale_1c: 14, gale_2b: 18, gale_2c: 30, gale_3a: 14, gale_3b: 24, flame_3b: 24, bolt_2a: 8, bolt_2b: 8, bolt_2c: 10, star_3a: 10, star_3b: 10, frost_2a: 12, frost_2b: 14, frost_2c: 8, venom_3a: 16, venom_3b: 18, shade_2b: 12, shade_3a: 16, shade_3b: 22 };
  const isRare = (s) => /_3[a-c]$/.test(s.sp) || s.weight <= 10;
  const rareSpot = (L, sp) => { const i = L.rare.findIndex((r) => r.sp && (r.sp.includes(line(sp)) || r.sp.includes(sp))); return i < 0 ? 0 : i; };
  const feats = (L) => [].concat(L.liq || [], L.patch || [], L.air || [], L.ledge || []);
  const habId = (L, sp) => { let h = L.hab[sp] || L.hab[line(sp)] || (L.patch && L.patch[0].id); return Array.isArray(h) ? h : [h]; };

  // habitat names for the codex: every spawn entry gets .hab (read by js/panels.js) and .rare
  Object.values(G.PLANETS).forEach((p) => p.areas.forEach((a) => {
    const L = LAY[a.id]; if (!L) return;
    a.spawns.forEach((s) => { s.rare = isRare(s); s.hab = s.rare ? LL(L.rare[rareSpot(L, s.sp)].n + '（稀有）', L.rare[rareSpot(L, s.sp)].n + ' (Rare)') : (feats(L).find((f) => f.id === habId(L, s.sp)[0]) || {}).n || ''; });
  }));

  // ---------- geometry ----------
  function riverPts(l, R) {
    const p = l.pts, mid = [];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
      for (let j = 0; j < 8; j++) { const t = j / 8, f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); mid.push([f(0), f(1)]); }
    }
    mid.push(p[p.length - 1]);
    const A = [], B = [], n = mid.length, ph = R() * 9;
    mid.forEach((q, i) => {
      const a = mid[Math.max(0, i - 1)], b = mid[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
      const inside = (e) => e[0] > 0 && e[0] < W && e[1] > 316 && e[1] < H, tip = Math.min(inside(p[0]) ? i / 5 : 1, inside(p[p.length - 1]) ? (n - 1 - i) / 5 : 1, 1);
      const w = (l.w / 2) * (0.25 + 0.75 * Math.sqrt(tip)); // rivers that end inside the area taper off
      A.push([q[0] + nx * w * (1 + 0.09 * Math.sin(i * 0.8 + ph)), q[1] + ny * w * (1 + 0.09 * Math.sin(i * 0.8 + ph))]);
      B.push([q[0] - nx * w * (1 + 0.09 * Math.sin(i * 0.7 + ph + 2)), q[1] - ny * w * (1 + 0.09 * Math.sin(i * 0.7 + ph + 2))]);
    });
    return A.concat(B.reverse());
  }
  function blobPts(x, y, rx, ry, R, k) {
    const out = [], a = R() * 9, b = R() * 9, j = k == null ? 0.07 : k;
    for (let i = 0; i < 30; i++) { const t = (i / 30) * TAU, r = 1 + j * Math.sin(t * 3 + a) + j * 0.7 * Math.sin(t * 5 + b); out.push([x + Math.cos(t) * rx * r, y + Math.sin(t) * ry * r]); }
    return out;
  }
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const segDist = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
  function smooth(c, P, dy) { const n = P.length, o = dy || 0; c.beginPath(); c.moveTo((P[n - 1][0] + P[0][0]) / 2, (P[n - 1][1] + P[0][1]) / 2 + o); for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; c.quadraticCurveTo(p[0], p[1] + o, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + o); } c.closePath(); }

  // ---------- walking grid + A* ----------
  const CELL = 8, GW = W / CELL, GH = Math.ceil(H / CELL), SOLID = { tree: [15, 7], boulder: [25, 11], shroom: [15, 7], crystal: [21, 9], vent: [24, 10], clam: [20, 8], coral: [18, 8], chime: [13, 6], pylon: [14, 7], pillar: [20, 9], echo: [18, 8], bloom: [9, 5], stump: [26, 10], burrow: [26, 9], nest: [22, 9], scrap: [28, 10], fissure: [22, 7], bush: [24, 9], icicle: [17, 8], icecol: [22, 10], post: [10, 6], gong: [22, 7], ring: [25, 8], banner: [8, 5], drum: [24, 9], sporecap: [17, 8], jar: [21, 8], port: [34, 8], arm: [21, 9], crate: [26, 10], valve: [19, 8], lamp: [8, 5], glass: [13, 7], harp: [24, 7], reso: [23, 10], pipe: [24, 10] };
  function buildNav(T, walk) {
    const L = T.L, g = new Uint8Array(GW * GH), gateShut = T.gateShut();
    const solids = [];
    T.ents.forEach((e) => { const s = SOLID[e.k]; if (s) solids.push([e.x, e.y - 1, s[0] * e.s + 5, s[1] * e.s + 4]); });
    if (T.chest) solids.push([T.chest.x, T.chest.y, 20, 9]);
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL;
      let b = x < walk.x0 || x > walk.x1 || y < walk.y0 || y > walk.y1;
      if (!b) for (const l of T.liq) if (inPoly(l.poly, x, y) || inPoly(l.poly, x - 6, y) || inPoly(l.poly, x + 6, y) || inPoly(l.poly, x, y + 4)) { b = true; break; }
      if (b && x >= walk.x0 && x <= walk.x1 && y >= walk.y0 && y <= walk.y1) for (const q of L.bridge || []) if (segDist(x, y, q, [q[2], q[3]]) < q[4] / 2 - 3) b = false;
      if (b && L.isle && Math.hypot((x - L.isle[0]) / L.isle[2], (y - L.isle[1]) / L.isle[3]) < 1) b = false;
      if (b && L.pads && !gateShut && segDist(x, y, L.pads, [L.pads[2], L.pads[3]]) < L.pads[4] / 2 - 2) b = false;
      if (!b) for (const r of L.root || []) for (let k = 0; k < r.pts.length - 1; k++) if (segDist(x, y, r.pts[k], r.pts[k + 1]) < r.w / 2 + 5) b = true;
      if (!b) for (const q of L.block || []) if (x > q[0] && x < q[2] && y > q[1] && y < q[3]) b = true;
      if (!b) for (const q of L.ledge || []) {
        const ramp = Math.abs(x - q.ramp) < 20, side = Math.abs(x - q.x0) < 9 || Math.abs(x - q.x1) < 9;
        if (y > q.y - 5 && y < q.y + 28 && x > q.x0 - 9 && x < q.x1 + 9 && (!ramp || (gateShut && q.gate))) b = true;
        else if (y <= q.y && side) b = true;
      }
      if (!b) for (const s of solids) { const dx = (x - s[0]) / s[2], dy = (y - s[1]) / s[3]; if (dx * dx + dy * dy < 1) { b = true; break; } }
      if (b) g[j * GW + i] = 1;
    }
    // connected regions (8-neighbour without corner cutting equals 4-neighbour connectivity)
    const lab = new Int16Array(GW * GH); let n = 0;
    for (let s = 0; s < g.length; s++) if (!g[s] && !lab[s]) { n++; const q = [s]; lab[s] = n; while (q.length) { const c = q.pop(), i = c % GW; for (const d of [i > 0 ? -1 : 0, i < GW - 1 ? 1 : 0, -GW, GW]) { const k = c + d; if (d && k >= 0 && k < g.length && !g[k] && !lab[k]) { lab[k] = n; q.push(k); } } } }
    const at = (x, y) => { const i = Math.floor(x / CELL), j = Math.floor(y / CELL); return i < 0 || j < 0 || i >= GW || j >= GH ? -1 : j * GW + i; };
    const free = (x, y) => { const c = at(x, y); return c >= 0 && !g[c]; };
    // closest walkable point; `from` restricts the search to the region that contains it
    const nearest = (x, y, from) => {
      const c0 = at(x, y), L0 = from ? lab[at(from.x, from.y)] : 0;
      if (c0 >= 0 && !g[c0] && (!L0 || lab[c0] === L0)) return { x, y };
      let best = null, bd = 1e9;
      for (let c = 0; c < g.length; c++) if (!g[c] && (!L0 || lab[c] === L0)) { const px = ((c % GW) + 0.5) * CELL, py = (Math.floor(c / GW) + 0.5) * CELL, d = (px - x) * (px - x) + (py - y) * (py - y); if (d < bd) { bd = d; best = { x: px, y: py }; } }
      return best || { x, y };
    };
    const los = (a, b) => { const d = Math.hypot(b.x - a.x, b.y - a.y), m = Math.ceil(d / 3); for (let i = 0; i <= m; i++) { const k = m ? i / m : 0; if (!free(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k)) return false; } return true; };
    // ice patches: a walk that ends on one glides on in the same direction to the far edge (or to the first obstacle)
    const onIce = (x, y) => (L.patch || []).some((p) => p.t === 'ice' && Math.hypot((x - p.x) / p.rx, (y - p.y) / p.ry) < 1);
    function path(a, bRaw) {
      const out = walkPath(a, bRaw), e = out[out.length - 1];
      if (!e || !onIce(e.x, e.y)) return out;
      const s = out.length > 1 ? out[out.length - 2] : a, d = Math.hypot(e.x - s.x, e.y - s.y); if (d < 24) return out;
      const ux = (e.x - s.x) / d, uy = (e.y - s.y) / d, q = { x: e.x, y: e.y };
      for (let i = 0; i < 160 && onIce(q.x, q.y) && free(q.x + ux * 7, q.y + uy * 7); i++) { q.x += ux * 3; q.y += uy * 3; }
      if (Math.hypot(q.x - e.x, q.y - e.y) > 6) out.push(q);
      return out;
    }
    function walkPath(a, bRaw) {
      const b = nearest(bRaw.x, bRaw.y, a);
      if (los(a, b)) return [b];
      const s = at(a.x, a.y), e = at(b.x, b.y), cost = new Float32Array(g.length).fill(1e9), prev = new Int32Array(g.length).fill(-1), ex = e % GW, ey = Math.floor(e / GW);
      const heap = [], push = (c, f) => { let i = heap.length; heap.push([f, c]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
      const pop = () => { const top = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i, k = 2 * i + 1; if (k < heap.length && heap[k][0] < heap[m][0]) m = k; if (k + 1 < heap.length && heap[k + 1][0] < heap[m][0]) m = k + 1; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top[1]; };
      cost[s] = 0; push(s, 0);
      while (heap.length) {
        const c = pop(); if (c === e) break; const i = c % GW, j = Math.floor(c / GW);
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue; const x = i + di, y = j + dj; if (x < 0 || y < 0 || x >= GW || y >= GH) continue; const k = y * GW + x;
          if (g[k] || (di && dj && (g[j * GW + x] || g[y * GW + i]))) continue;
          const nc = cost[c] + (di && dj ? 1.414 : 1); if (nc < cost[k] - 1e-4) { cost[k] = nc; prev[k] = c; push(k, nc + Math.hypot(x - ex, y - ey)); }
        }
      }
      if (prev[e] < 0) return [];
      const raw = [b]; for (let c = prev[e]; c !== s && c >= 0; c = prev[c]) raw.push({ x: ((c % GW) + 0.5) * CELL, y: (Math.floor(c / GW) + 0.5) * CELL });
      raw.reverse(); const out = []; let cur = a, i = 0;
      while (i < raw.length) { let j = raw.length - 1; while (j > i && !los(cur, raw[j])) j--; out.push(raw[j]); cur = raw[j]; i = j + 1; }
      return out;
    }
    return { free, nearest, los, path, same: (a, b) => lab[at(a.x, a.y)] === lab[at(b.x, b.y)] };
  }

  // ---------- painting: small helpers ----------
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); const x = c.getContext('2d'); x.lineJoin = x.lineCap = 'round'; return [c, x]; };
  const ell = (c, x, y, rx, ry, a) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a || 0, 0, TAU); };
  const poly = (c, p) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); };
  const lin = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((k, i) => g.addColorStop(i / (s.length - 1), k)); return g; };
  const soft = (c, x, y, rx, ry, col, a) => { c.save(); c.translate(x, y); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, rgba(col, a)); g.addColorStop(0.55, rgba(col, a * 0.5)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore(); };
  const kit = (seed) => { const r = G.sceneRnd(seed), R = () => r(); R.r = (a, b) => a + (b - a) * r(); R.p = (a) => a[Math.floor(r() * a.length) % a.length]; return R; };
  const hash = (s) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const star = (c, x, y, r, col, a) => { c.save(); c.globalAlpha *= a == null ? 1 : a; c.fillStyle = col; c.beginPath(); for (let i = 0; i < 8; i++) { const k = i % 2 ? r * 0.22 : r, t = (i / 8) * TAU - Math.PI / 2; c.lineTo(x + Math.cos(t) * k, y + Math.sin(t) * k); } c.closePath(); c.fill(); c.restore(); };
  const blade = (c, x, y, h, lean, w, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x + lean * 0.3 - w * 0.3, y - h * 0.6, x + lean, y - h); c.quadraticCurveTo(x + lean * 0.3 + w * 0.4, y - h * 0.5, x + w, y); c.closePath(); c.fill(); };
  function stone(c, R, x, y, rx, ry, P, moss) { // faceted lit rock with its base at y
    const n = 9, pts = []; for (let i = 0; i < n; i++) { const t = Math.PI + (i / (n - 1)) * Math.PI, k = R.r(0.86, 1.08); pts.push([x + Math.cos(t) * rx * k, y + Math.sin(t) * ry * k]); }
    pts.push([x + rx * 0.7, y + rx * 0.16], [x - rx * 0.7, y + rx * 0.16]);
    c.fillStyle = lin(c, x - rx * 0.4, y - ry, x + rx * 0.4, y + rx * 0.1, P.rock[2], P.rock[1], P.rock[0]); poly(c, pts); c.fill();
    c.fillStyle = rgba(lite(P.rock[2], 0.3), 0.55); poly(c, [pts[2], pts[3], pts[4], [x - rx * 0.05, y - ry * 0.58], [x - rx * 0.45, y - ry * 0.45]]); c.fill();
    c.fillStyle = rgba(dark(P.rock[0], 0.35), 0.4); poly(c, [pts[6], pts[7], pts[8], pts[9], [x + rx * 0.15, y - ry * 0.1], [x + rx * 0.3, y - ry * 0.5]]); c.fill();
    c.strokeStyle = rgba(dark(P.rock[0], 0.4), 0.7); c.lineWidth = 1.4; poly(c, pts); c.stroke();
    if (moss) { c.fillStyle = P.moss; c.beginPath(); c.moveTo(pts[2][0], pts[2][1] + 3); for (let i = 3; i < 7; i++) c.lineTo(pts[i][0], pts[i][1] - 1.5); for (let i = 6; i >= 2; i--) c.quadraticCurveTo(pts[i][0] + 4, pts[i][1] + R.r(9, 15), pts[i][0] - 3, pts[i][1] + 5); c.fill(); }
  }
  function mushroom(c, x, y, s, cap, stem) {
    c.fillStyle = lin(c, x - 5 * s, 0, x + 6 * s, 0, lite(stem, 0.25), stem, dark(stem, 0.25)); c.beginPath(); c.moveTo(x - 5 * s, y); c.quadraticCurveTo(x - 3 * s, y - 12 * s, x - 4 * s, y - 24 * s); c.lineTo(x + 4 * s, y - 24 * s); c.quadraticCurveTo(x + 3 * s, y - 12 * s, x + 6 * s, y); c.closePath(); c.fill();
    c.fillStyle = dark(cap, 0.45); ell(c, x, y - 23 * s, 18 * s, 4.5 * s); c.fill();
    c.fillStyle = lin(c, x - 12 * s, y - 42 * s, x + 12 * s, y - 22 * s, lite(cap, 0.45), cap, dark(cap, 0.22)); c.beginPath(); c.moveTo(x - 20 * s, y - 23 * s); c.bezierCurveTo(x - 18 * s, y - 48 * s, x + 18 * s, y - 48 * s, x + 20 * s, y - 23 * s); c.quadraticCurveTo(x, y - 17 * s, x - 20 * s, y - 23 * s); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.8)'; [[-9, -30, 3.2], [2, -35, 3.8], [11, -28, 2.6], [-2, -26, 1.8]].forEach((d) => { ell(c, x + d[0] * s, y + d[1] * s, d[2] * s, d[2] * 0.7 * s); c.fill(); });
  }
  function shard(c, x, y, w, h, lean, C) { // one crystal prism, base centre at (x, y)
    const tx = x + lean, ty = y - h, sh = h * 0.24;
    c.fillStyle = lin(c, x, y, tx, ty, C[0], C[1], C[2]); poly(c, [[x - w, y], [tx - w, ty + sh], [tx, ty], [tx, y + 2]]); c.fill();
    c.fillStyle = lin(c, x, y, tx, ty, dark(C[0], 0.25), C[0], C[1]); poly(c, [[tx, y + 2], [tx, ty], [tx + w, ty + sh * 1.15], [x + w, y]]); c.fill();
    c.strokeStyle = rgba(C[2], 0.75); c.lineWidth = 1.1; c.beginPath(); c.moveTo(tx - w, ty + sh); c.lineTo(tx, ty); c.lineTo(tx, y); c.stroke();
  }
  function blobs(c, R, x, y, rw, rh, C, n) {
    const b = []; for (let i = 0; i < n; i++) { const a = R.r(0, TAU), d = Math.sqrt(R()), r = R.r(0.36, 0.52) * Math.min(rw, rh); b.push([x + Math.cos(a) * (rw - r) * d, y + Math.sin(a) * (rh - r) * d, r]); }
    b.sort((p, q) => p[1] - q[1]);
    [[C[0], 0, 1.06], [C[1], -0.16, 0.85], [C[2], -0.36, 0.42]].forEach(([col, o, k]) => { c.fillStyle = col; b.forEach((q) => { ell(c, q[0] + q[2] * o, q[1] + q[2] * o, q[2] * k, q[2] * k * 0.94); c.fill(); }); });
  }

  // ---------- painting: standing things. Each painter draws with its base at (0, 0). ----------
  const ART = {
    tree(c, R, P) {
      const k = P.tree;
      if (k === 'round') {
        c.fillStyle = lin(c, -8, 0, 9, 0, P.trunk[1], P.trunk[0]); c.beginPath(); c.moveTo(-13, 3); c.quadraticCurveTo(-5, -8, -5, -48); c.lineTo(6, -48); c.quadraticCurveTo(6, -8, 15, 3); c.quadraticCurveTo(0, 7, -13, 3); c.fill();
        blobs(c, R, 0, -78, 48, 37, P.leaf, 15); c.fillStyle = P.flower[0]; for (let i = 0; i < 6; i++) { ell(c, R.r(-32, 32), R.r(-96, -58), 3.2, 3.2); c.fill(); }
      } else if (k === 'palm') { // spiral-shell trunk with fan fronds
        for (let i = 0; i < 9; i++) { const y = -i * 9, x = Math.sin(i * 0.28) * 9; c.fillStyle = lin(c, x - 8, 0, x + 8, 0, P.trunk[1], P.trunk[0]); ell(c, x, y - 4, 9.5 - i * 0.5, 6.5); c.fill(); c.strokeStyle = rgba(dark(P.trunk[0], 0.3), 0.45); c.lineWidth = 1; c.stroke(); }
        for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.02 + i / 8.4), L = R.r(40, 54), x = 6, y = -82, ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L * 0.6 + 14; c.fillStyle = P.leaf[i % 3]; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * L * 0.5, y + Math.sin(a) * L - 12, ex, ey); c.quadraticCurveTo(x + Math.cos(a) * L * 0.5, y + Math.sin(a) * L * 0.4 + 5, x, y); c.fill(); }
        c.fillStyle = P.flower[1]; [[0, -78], [10, -76], [5, -72]].forEach((q) => { ell(c, q[0], q[1], 5, 5); c.fill(); });
      } else if (k === 'char') {
        const br = (x, y, a, l, w, d) => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; c.strokeStyle = P.trunk[0]; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a + 0.25) * l * 0.5, y + Math.sin(a + 0.25) * l * 0.5, ex, ey); c.stroke(); c.strokeStyle = rgba(P.leaf[1], 0.65); c.lineWidth = w * 0.16; c.stroke(); if (d) { br(ex, ey, a - R.r(0.3, 0.65), l * 0.7, w * 0.62, d - 1); br(ex, ey, a + R.r(0.3, 0.65), l * 0.66, w * 0.6, d - 1); } else for (let i = 0; i < 4; i++) { c.fillStyle = P.leaf[1 + (i % 2)]; ell(c, ex + R.r(-7, 7), ey + R.r(-6, 5), 4.2, 2.6, R.r(0, 3)); c.fill(); } };
        br(0, 2, -1.62, 42, 12, 3);
      } else if (k === 'spire') { // wind-carved stacked rock with a little green on top
        let y = 2; [[17, 16], [13, 15], [15, 14], [10, 15], [20, 13], [14, 9]].forEach(([w, h], i) => { c.fillStyle = lin(c, -w, 0, w, 0, i % 2 ? P.rock[2] : P.rock[1], i % 2 ? P.rock[1] : P.rock[0]); c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(-w - 4, y - h / 2, -w + 1, y - h); c.lineTo(w - 1, y - h); c.quadraticCurveTo(w + 4, y - h / 2, w, y); c.fill(); y -= h - 1; });
        blobs(c, R, 0, y - 1, 17, 9, P.leaf, 6);
      } else if (k === 'feather') {
        c.strokeStyle = P.trunk[0]; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 2); c.quadraticCurveTo(5, -28, 0, -52); c.stroke(); c.strokeStyle = P.trunk[1]; c.lineWidth = 2.5; c.stroke();
        for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.4, L = 58 - Math.abs(i - 3) * 6; c.save(); c.translate(0, -46); c.rotate(a + Math.PI / 2); c.fillStyle = lin(c, 0, 0, 0, -L, P.leaf[0], P.leaf[1], P.leaf[2]); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-15, -L * 0.55, 0, -L); c.quadraticCurveTo(15, -L * 0.55, 0, 0); c.fill(); c.strokeStyle = rgba('#ffffff', 0.45); c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -L + 6); c.stroke(); c.restore(); }
      } else if (k === 'fir') { // dark conifer bent under slabs of snow
        c.fillStyle = lin(c, -5, 0, 6, 0, P.trunk[1], P.trunk[0]); poly(c, [[-6, 3], [-3, -30], [4, -30], [7, 3]]); c.fill();
        [[30, -14, 30], [24, -36, 28], [18, -57, 26], [11, -77, 24]].forEach(([w, y, h], i) => {
          const o = i % 2 ? 2 : -2; c.fillStyle = lin(c, -w, 0, w, 0, P.leaf[1], P.leaf[0]); c.beginPath(); c.moveTo(o, y - h); c.lineTo(w, y); for (let j = 0; j < 6; j++) c.lineTo(w - (j + 0.5) * (w / 3), y + (j % 2 ? 0 : 7)); c.lineTo(-w, y); c.closePath(); c.fill();
          c.fillStyle = P.leaf[2]; c.beginPath(); c.moveTo(o, y - h - 1); c.quadraticCurveTo(w * 0.3, y - h * 0.5, w * 0.72, y - 7); c.quadraticCurveTo(w * 0.3, y - 13, w * 0.06, y - 8); c.quadraticCurveTo(-w * 0.35, y - 11, -w * 0.86, y - 3); c.quadraticCurveTo(-w * 0.4, y - h * 0.5, o, y - h - 1); c.fill();
        });
      } else if (k === 'pine') { // wind-trained cliff pine: one leaning trunk, flat needle clouds
        c.strokeStyle = P.trunk[0]; c.lineWidth = 11; c.beginPath(); c.moveTo(-6, 2); c.bezierCurveTo(-16, -26, 16, -40, 4, -74); c.stroke(); c.strokeStyle = P.trunk[1]; c.lineWidth = 4; c.beginPath(); c.moveTo(-8, 0); c.bezierCurveTo(-18, -26, 13, -40, 2, -74); c.stroke();
        c.strokeStyle = P.trunk[0]; c.lineWidth = 5; c.beginPath(); c.moveTo(3, -40); c.quadraticCurveTo(20, -44, 32, -52); c.moveTo(-3, -30); c.quadraticCurveTo(-18, -38, -26, -38); c.stroke();
        [[34, -55, 24, 9], [-26, -42, 20, 8], [4, -78, 32, 12]].forEach((q) => blobs(c, R, q[0], q[1], q[2], q[3], P.leaf, 10));
      } else if (k === 'mangrove') { // stands on arched roots, hung with beard moss
        c.lineCap = 'round'; [[-26, 4], [-14, 6], [12, 6], [27, 3]].forEach((q) => { c.strokeStyle = P.trunk[0]; c.lineWidth = 6; c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[0] * 0.8, -26, 0, -34); c.stroke(); c.strokeStyle = P.trunk[1]; c.lineWidth = 2; c.stroke(); });
        c.strokeStyle = P.trunk[0]; c.lineWidth = 11; c.beginPath(); c.moveTo(0, -28); c.quadraticCurveTo(-7, -50, 3, -74); c.stroke(); c.strokeStyle = P.trunk[1]; c.lineWidth = 4; c.stroke(); blobs(c, R, 0, -86, 44, 24, P.leaf, 14);
        for (let i = 0; i < 11; i++) { const x = -36 + i * 7.2, l = R.r(12, 30), y = -76 + Math.abs(x) * 0.12; c.strokeStyle = i % 2 ? P.leaf[2] : P.moss; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 2, y + l * 0.6, x - 1, y + l); c.stroke(); }
      } else if (k === 'mast') { // cable mast: lattice, insulators, one warm lamp
        c.fillStyle = P.rock[0]; poly(c, [[-17, 5], [-11, -6], [11, -6], [17, 5]]); c.fill(); c.strokeStyle = P.trunk[1]; c.lineWidth = 3; c.beginPath(); c.moveTo(-10, -4); c.lineTo(-4, -104); c.moveTo(10, -4); c.lineTo(4, -104); c.stroke(); c.lineWidth = 1.5; c.strokeStyle = P.trunk[0]; for (let y = -8; y > -98; y -= 14) { const w = 10 + y * 0.055; c.beginPath(); c.moveTo(-w, y); c.lineTo(w - 0.7, y - 14); c.moveTo(w, y); c.lineTo(-w + 0.7, y - 14); c.stroke(); }
        c.strokeStyle = P.trunk[1]; c.lineWidth = 4; c.beginPath(); c.moveTo(-28, -84); c.lineTo(28, -84); c.moveTo(-19, -64); c.lineTo(19, -64); c.stroke(); [[-26, -84], [26, -84], [-17, -64], [17, -64]].forEach((q, i) => { c.fillStyle = i % 2 ? P.leaf[1] : P.flower[2]; c.beginPath(); c.roundRect(q[0] - 3.5, q[1], 7, 11, 3); c.fill(); }); c.fillStyle = P.leaf[2]; ell(c, 0, -108, 5.5, 5.5); c.fill(); c.fillStyle = '#fff'; ell(c, -1.5, -109.5, 1.8, 1.8); c.fill();
      } else if (k === 'glasswood') { // bare town tree, pruned to a crook, a few pale paper seeds
        c.strokeStyle = P.trunk[0]; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 3); c.bezierCurveTo(-9, -30, 13, -48, 0, -78); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(3, -46); c.quadraticCurveTo(24, -56, 26, -80); c.moveTo(1, -60); c.quadraticCurveTo(-20, -64, -28, -86); c.moveTo(0, -76); c.quadraticCurveTo(4, -92, 14, -102); c.stroke(); c.strokeStyle = P.trunk[1]; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-2, 0); c.bezierCurveTo(-11, -30, 11, -48, -2, -78); c.stroke();
        [[26, -80], [-28, -86], [14, -102], [14, -58], [-15, -68]].forEach((q) => { c.strokeStyle = P.trunk[1]; c.lineWidth = 1; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[0], q[1] + 7); c.stroke(); c.fillStyle = P.flower[0]; c.beginPath(); c.moveTo(q[0], q[1] + 6); c.quadraticCurveTo(q[0] + 6, q[1] + 13, q[0], q[1] + 19); c.quadraticCurveTo(q[0] - 6, q[1] + 13, q[0], q[1] + 6); c.fill(); });
      } else if (k === 'bottle') { // swollen water-storing trunk with a tuft of rosy blades
        c.fillStyle = lin(c, -19, 0, 19, 0, lite(P.trunk[1], 0.25), P.trunk[1], P.trunk[0]); c.beginPath(); c.moveTo(-13, 5); c.bezierCurveTo(-26, -14, -21, -40, -7, -54); c.lineTo(-5, -72); c.lineTo(6, -72); c.lineTo(8, -54); c.bezierCurveTo(22, -40, 26, -14, 14, 5); c.quadraticCurveTo(0, 10, -13, 5); c.fill(); c.strokeStyle = rgba(P.trunk[0], 0.6); c.lineWidth = 1.4; for (let i = 0; i < 5; i++) { const y = -4 - i * 11; c.beginPath(); c.moveTo(-18 + i * 2.2, y); c.quadraticCurveTo(0, y + 5, 18 - i * 2.2, y); c.stroke(); }
        for (let i = 0; i < 13; i++) { const a = -Math.PI * (0.04 + (i / 12) * 0.92), l = R.r(26, 40); blade(c, 0, -70, -Math.sin(a) * l, Math.cos(a) * l, 3.4, P.leaf[i % 3]); }
      } else {
        c.strokeStyle = P.trunk[1]; c.lineWidth = 5; [[-22, -62], [2, -78], [24, -58]].forEach((q) => { c.beginPath(); c.moveTo(0, 2); c.quadraticCurveTo(q[0] * 0.2, q[1] * 0.6, q[0], q[1]); c.stroke(); });
        [[-24, -50, 26, -5], [2, -64, 36, 0], [26, -46, 25, 5], [-10, -58, 20, -3], [13, -56, 20, 3]].forEach((q) => shard(c, q[0], q[1], 7, q[2], q[3], P.leaf));
      }
    },
    boulder(c, R, P) { stone(c, R, 0, 2, 29, 35, P, P.tree === 'round' || P.tree === 'fir'); stone(c, R, 22, 6, 13, 13, P); },
    rubble(c, R, P) { [[-18, 3, 10, 8], [0, 0, 8, 6], [14, 5, 11, 9], [-3, 8, 7, 5]].forEach((q) => stone(c, R, ...q, P)); },
    shroom(c, R, P) { mushroom(c, 0, 3, 1.35, R.p(P.cap), '#f1e6d2'); mushroom(c, 21, 6, 0.55, P.cap[1], '#f1e6d2'); },
    crystal(c, R, P) { shard(c, -11, 2, 7, 34, -9, P.cry); shard(c, 13, 3, 6, 28, 9, P.cry); shard(c, 0, 5, 9, 56, 1, P.cry); shard(c, -4, 8, 5, 17, -5, P.cry); shard(c, 8, 8, 4, 14, 5, P.cry); },
    vent(c, R, P) { c.fillStyle = lin(c, 0, -20, 0, 9, P.rock[1], P.rock[0]); c.beginPath(); c.moveTo(-32, 7); c.quadraticCurveTo(-20, -4, -14, -18); c.lineTo(14, -18); c.quadraticCurveTo(20, -4, 32, 7); c.quadraticCurveTo(0, 15, -32, 7); c.fill(); c.strokeStyle = rgba('#ff9a3c', 0.8); c.lineWidth = 1.8; [[-9, -12, -16, 3], [4, -13, 3, 7], [12, -11, 20, 2]].forEach((q) => { c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[0] + 2, (q[1] + q[3]) / 2, q[2], q[3]); c.stroke(); }); c.fillStyle = '#4a1408'; ell(c, 0, -18, 14, 5); c.fill(); c.fillStyle = '#ff8a2c'; ell(c, 0, -17, 10, 3.3); c.fill(); c.fillStyle = '#ffe58a'; ell(c, 0, -16.6, 5, 1.7); c.fill(); },
    clam(c, R, P) { const C = P.flower[2]; for (const [s, y] of [[1, 0], [-1, -7]]) { c.fillStyle = lin(c, 0, y - 18 * (s < 0), 0, y + 10, lite(C, 0.5), C); c.beginPath(); c.moveTo(-24, y); for (let i = 0; i < 6; i++) c.quadraticCurveTo(-20 + i * 8, y + s * (i % 5 === 0 ? 12 : 19), -16 + i * 8, y + s * (i === 5 ? 0 : 11)); c.closePath(); c.fill(); c.strokeStyle = rgba(dark(C, 0.4), 0.55); c.lineWidth = 1.2; c.stroke(); } c.fillStyle = dark(C, 0.6); ell(c, 0, -3, 21, 3.4); c.fill(); },
    coral(c, R, P) { const f = (x, y, a, l, w, d, col) => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke(); if (d) for (const k of [-0.5, 0.05, 0.5]) f(ex, ey, a + k + R.r(-0.12, 0.12), l * 0.72, w * 0.68, d - 1, col); else { c.fillStyle = lite(col, 0.5); ell(c, ex, ey, w * 0.55, w * 0.55); c.fill(); } }; f(9, 2, -1.2, 15, 6, 2, P.flower[1]); f(-5, 4, -1.72, 23, 8, 2, P.flower[0]); stone(c, R, 0, 6, 17, 8, P); },
    chime(c, R, P) { c.strokeStyle = P.trunk[0]; c.lineWidth = 5; c.beginPath(); c.moveTo(-22, 3); c.lineTo(-19, -66); c.moveTo(22, 3); c.lineTo(19, -66); c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(-28, -64); c.quadraticCurveTo(0, -77, 28, -64); c.stroke(); c.strokeStyle = P.trunk[1]; c.lineWidth = 2; c.stroke(); },
    pylon(c, R, P) { c.fillStyle = lin(c, -12, 0, 12, 0, P.rock[2], P.rock[0]); poly(c, [[-15, 5], [-9, -9], [9, -9], [15, 5]]); c.fill(); c.fillStyle = lin(c, -5, 0, 5, 0, '#f2d28a', '#a06a34'); poly(c, [[-5, -8], [-2.5, -70], [2.5, -70], [5, -8]]); c.fill(); for (let i = 0; i < 4; i++) { c.fillStyle = lin(c, -12, 0, 12, 0, '#e8ecff', '#7c80b4'); ell(c, 0, -18 - i * 12, 12 - i * 1.6, 3.6); c.fill(); } c.fillStyle = '#ffeaa0'; ell(c, 0, -75, 6.5, 6.5); c.fill(); c.fillStyle = '#fff'; ell(c, -2, -77, 2.2, 2.2); c.fill(); },
    pillar(c, R, P) { const h = R.r(58, 92); c.fillStyle = lin(c, 0, -10, 0, 8, P.rock[2], P.rock[1]); c.fillRect(-20, -8, 40, 14); c.fillStyle = lin(c, -14, 0, 14, 0, P.rock[2], P.rock[1], P.rock[0]); poly(c, [[-14, -8], [-13, -h], [-6, -h - 7], [1, -h + 2], [8, -h - 4], [13, -h + 5], [14, -8]]); c.fill(); c.strokeStyle = rgba(dark(P.rock[0], 0.3), 0.5); c.lineWidth = 1.5; for (let x = -8; x <= 8; x += 5.3) { c.beginPath(); c.moveTo(x, -10); c.lineTo(x, -h + 7); c.stroke(); } c.fillStyle = rgba(P.cry[1], 0.8); for (let i = 0; i < 3; i++) c.fillRect(-3, -h * 0.35 - i * 9, 6, 3); },
    echo(c, R, P) { c.fillStyle = lin(c, -16, -40, 16, 0, P.rock[2], P.rock[1], P.rock[0]); c.beginPath(); c.moveTo(-19, 4); c.quadraticCurveTo(-23, -44, 0, -52); c.quadraticCurveTo(23, -44, 19, 4); c.quadraticCurveTo(0, 9, -19, 4); c.fill(); c.strokeStyle = rgba(P.cry[1], 0.95); c.lineWidth = 2; [5, 9.5, 14].forEach((r) => { ell(c, 0, -26, r, r); c.stroke(); }); c.fillStyle = P.cry[2]; ell(c, 0, -26, 2.4, 2.4); c.fill(); c.strokeStyle = rgba(dark(P.rock[0], 0.4), 0.5); c.lineWidth = 1.3; c.beginPath(); c.moveTo(-19, 4); c.quadraticCurveTo(-23, -44, 0, -52); c.quadraticCurveTo(23, -44, 19, 4); c.stroke(); },
    bloom(c, R, P) { c.strokeStyle = P.leaf[0]; c.lineWidth = 3.5; c.beginPath(); c.moveTo(0, 3); c.quadraticCurveTo(-5, -14, 0, -28); c.stroke(); c.fillStyle = P.leaf[1]; ell(c, -11, -3, 12, 4, 0.35); c.fill(); ell(c, 11, -2, 12, 4, -0.35); c.fill(); },
    stump(c, R, P) { c.fillStyle = lin(c, -26, 0, 26, 0, P.trunk[1], P.trunk[0]); c.beginPath(); c.moveTo(-36, 7); c.quadraticCurveTo(-24, -2, -23, -34); c.lineTo(-14, -40); c.lineTo(-5, -33); c.lineTo(8, -42); c.lineTo(23, -32); c.quadraticCurveTo(24, -2, 38, 7); c.quadraticCurveTo(0, 15, -36, 7); c.fill(); c.fillStyle = '#120c14'; c.beginPath(); c.moveTo(-13, 5); c.quadraticCurveTo(-15, -24, 1, -25); c.quadraticCurveTo(16, -24, 14, 5); c.closePath(); c.fill(); c.fillStyle = P.moss; [[-20, -31, 9], [2, -36, 7], [19, -30, 8]].forEach((q) => { ell(c, q[0], q[1], q[2], 4); c.fill(); }); },
    burrow(c, R, P) { stone(c, R, -22, 4, 14, 22, P); stone(c, R, 22, 4, 14, 20, P); c.fillStyle = lin(c, 0, -34, 0, 6, P.rock[1], P.rock[0]); c.beginPath(); c.moveTo(-31, 6); c.quadraticCurveTo(-26, -33, 0, -36); c.quadraticCurveTo(26, -33, 31, 6); c.closePath(); c.fill(); c.fillStyle = '#100a16'; c.beginPath(); c.moveTo(-19, 6); c.quadraticCurveTo(-17, -23, 0, -25); c.quadraticCurveTo(17, -23, 19, 6); c.closePath(); c.fill(); c.fillStyle = P.moss; ell(c, 0, -34, 15, 4); c.fill(); },
    nest(c, R, P) { stone(c, R, 0, 6, 25, 20, P); for (let i = 0; i < 26; i++) { c.strokeStyle = R.p([P.trunk[0], P.trunk[1], lite(P.trunk[1], 0.3)]); c.lineWidth = 2; const x = R.r(-24, 14); c.beginPath(); c.moveTo(x, R.r(-18, -9)); c.lineTo(x + R.r(6, 15), R.r(-21, -10)); c.stroke(); } c.fillStyle = dark(P.trunk[0], 0.5); ell(c, 0, -18, 17, 4.5); c.fill(); [[-6, '#f4ead4'], [6, '#d6ecf0']].forEach((q) => { c.fillStyle = q[1]; ell(c, q[0], -20, 5, 6); c.fill(); }); },
    scrap(c, R, P) { c.fillStyle = lin(c, 0, -36, 0, 8, '#a9b0cc', '#474b6c'); poly(c, [[-35, 7], [-27, -12], [-8, -17], [2, -31], [17, -24], [25, -8], [36, 7]]); c.fill(); c.strokeStyle = '#2c2f4c'; c.lineWidth = 1.6; c.stroke(); c.lineWidth = 6; c.strokeStyle = '#d8504a'; c.beginPath(); c.arc(-14, -17, 9, Math.PI, TAU); c.stroke(); c.lineWidth = 3; c.strokeStyle = '#e8c04a'; ell(c, 13, -7, 8, 8); c.stroke(); c.fillStyle = '#eef2ff'; c.fillRect(-26, -18, 6, 5); c.fillRect(-8, -18, 6, 5); c.fillStyle = '#12142a'; ell(c, -7, 0, 9, 6); c.fill(); },
    fissure(c, R, P) { soft(c, 0, -2, 38, 14, '#ff7a2c', 0.6); stone(c, R, -21, 5, 13, 16, P); stone(c, R, 21, 4, 12, 13, P); c.fillStyle = '#ff8a2c'; poly(c, [[-15, 4], [-7, -6], [1, -2], [8, -8], [15, 1], [6, 7], [-4, 5]]); c.fill(); c.fillStyle = '#fff0a0'; poly(c, [[-9, 2], [-3, -2], [3, 1], [9, -3], [5, 4]]); c.fill(); },
    bush(c, R, P) { blobs(c, R, 0, -15, 36, 22, P.leaf, 13); for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? P.flower[1] : P.flower[0]; const x = R.r(-28, 28), y = R.r(-28, -5); poly(c, [[x - 2, y], [x + 1, y - 7], [x + 2, y]]); c.fill(); } },
    puff(c, R, P) { blobs(c, R, 0, -15, 38, 19, [mix(P.rock[1], '#ffffff', 0.35), mix(P.rock[2], '#ffffff', 0.55), '#ffffff'], 11); },
    icicle(c, R, P) { // a frozen arch with three hanging ice tongues
      c.fillStyle = lin(c, -26, -60, 26, 4, P.rock[2], P.rock[1], P.rock[0]); c.beginPath(); c.moveTo(-27, 4); c.quadraticCurveTo(-32, -62, 0, -70); c.quadraticCurveTo(32, -62, 27, 4); c.lineTo(15, 4); c.quadraticCurveTo(18, -46, 0, -52); c.quadraticCurveTo(-18, -46, -15, 4); c.closePath(); c.fill(); c.strokeStyle = rgba(P.cry[0], 0.6); c.lineWidth = 1.3; c.stroke();
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-26, -40); c.quadraticCurveTo(-24, -66, 0, -72); c.quadraticCurveTo(24, -66, 26, -40); c.quadraticCurveTo(18, -56, 8, -58); c.quadraticCurveTo(-2, -54, -10, -58); c.quadraticCurveTo(-20, -54, -26, -40); c.fill();
      [[-9, 24, 3.4], [0, 34, 4.2], [9, 20, 3.2]].forEach(([x, h, w]) => { const y = -51 + Math.abs(x) * 0.35; c.fillStyle = lin(c, x - w, 0, x + w, 0, P.cry[2], P.cry[1], P.cry[0]); poly(c, [[x - w, y], [x + w, y], [x + w * 0.35, y + h * 0.7], [x, y + h]]); c.fill(); });
    },
    icecol(c, R, P) { // a column of the ice hall: rime foot, clear shaft with trapped bubbles, broken crown
      c.fillStyle = lin(c, -24, 0, 24, 0, '#ffffff', P.rock[1]); c.beginPath(); c.moveTo(-26, 6); c.quadraticCurveTo(-20, -10, -13, -14); c.lineTo(13, -14); c.quadraticCurveTo(20, -10, 26, 6); c.quadraticCurveTo(0, 13, -26, 6); c.fill();
      c.fillStyle = lin(c, -15, 0, 15, 0, P.cry[2], P.cry[1], P.cry[0]); poly(c, [[-14, -10], [-11, -60], [-15, -104], [-6, -112], [1, -101], [8, -116], [14, -100], [10, -58], [14, -10]]); c.fill(); c.strokeStyle = rgba(P.cry[2], 0.85); c.lineWidth = 1.4; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-8, -14); c.lineTo(-6, -60); c.lineTo(-9, -100); c.stroke(); c.strokeStyle = rgba(P.cry[0], 0.5); c.lineWidth = 1.3; c.beginPath(); c.moveTo(4, -12); c.lineTo(2, -58); c.lineTo(5, -98); c.stroke();
      for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(255,255,255,0.65)'; ell(c, R.r(-6, 8), R.r(-92, -20), 1.4, 1.9); c.fill(); }
    },
    post(c, R, P) { // training post: three arms and a leg, rope-bound where the blows land
      const w = (x0, y0, x1, y1, l) => { c.strokeStyle = dark(P.trunk[0], 0.25); c.lineWidth = l + 2.4; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = P.trunk[1]; c.lineWidth = l; c.stroke(); };
      w(0, -46, -25, -51, 5); w(0, -58, 24, -63, 5); w(0, -20, 19, -12, 6);
      c.fillStyle = lin(c, -9, 0, 9, 0, lite(P.trunk[1], 0.2), P.trunk[0]); c.beginPath(); c.roundRect(-9, -78, 18, 82, 4); c.fill(); c.strokeStyle = dark(P.trunk[0], 0.3); c.lineWidth = 1.3; c.stroke();
      w(-2, -34, 25, -37, 5);
      for (let i = 0; i < 5; i++) { c.strokeStyle = i % 2 ? '#e8d2a0' : '#c9a868'; c.lineWidth = 3; c.beginPath(); c.moveTo(-9.5, -52 + i * 3.4); c.lineTo(9.5, -53.5 + i * 3.4); c.stroke(); }
      c.fillStyle = P.flower[0]; c.fillRect(-9.5, -72, 19, 5);
    },
    gong(c, R, P) { // bronze disc in a timber frame
      c.strokeStyle = P.trunk[0]; c.lineWidth = 6; c.beginPath(); c.moveTo(-28, 4); c.lineTo(-24, -72); c.moveTo(28, 4); c.lineTo(24, -72); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(-34, -70); c.quadraticCurveTo(0, -80, 34, -70); c.stroke(); c.strokeStyle = P.trunk[1]; c.lineWidth = 2.4; c.stroke();
      c.strokeStyle = '#e8d2a0'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-10, -73); c.lineTo(-9, -54); c.moveTo(10, -73); c.lineTo(9, -54); c.stroke();
      c.fillStyle = '#7a4a1c'; ell(c, 1.5, -36, 21, 21); c.fill(); c.fillStyle = lin(c, -16, -54, 16, -18, '#f8dc8c', '#c98a34'); ell(c, 0, -37, 20, 20); c.fill(); c.strokeStyle = '#8a5420'; c.lineWidth = 1.4; [15, 10].forEach((r) => { ell(c, 0, -37, r, r); c.stroke(); }); c.fillStyle = '#ffeeb4'; ell(c, -1, -38, 5, 5); c.fill();
    },
    ring(c, R, P) { // upright ring cut from one slab
      c.fillStyle = lin(c, 0, -10, 0, 8, P.rock[1], P.rock[0]); poly(c, [[-26, 6], [-20, -9], [20, -9], [26, 6]]); c.fill();
      c.lineWidth = 16; c.strokeStyle = dark(P.rock[0], 0.3); ell(c, 1.5, -42, 25, 29); c.stroke(); c.lineWidth = 13; c.strokeStyle = lin(c, -30, -74, 30, -12, P.rock[2], P.rock[1], P.rock[0]); ell(c, 0, -43, 25, 29); c.stroke();
      c.strokeStyle = rgba(dark(P.rock[0], 0.35), 0.6); c.lineWidth = 1.5; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.2; c.beginPath(); c.moveTo(Math.cos(a) * 21, -43 + Math.sin(a) * 25); c.lineTo(Math.cos(a) * 28, -43 + Math.sin(a) * 32); c.stroke(); }
    },
    banner(c, R, P) { // tall pole; the cloth is drawn live in drawEnt
      stone(c, R, 0, 5, 11, 10, P); c.fillStyle = lin(c, -3, 0, 3, 0, P.trunk[1], P.trunk[0]); c.fillRect(-2.6, -112, 5.2, 114); c.fillStyle = '#f0c860'; ell(c, 0, -114, 4.4, 4.4); c.fill(); c.strokeStyle = P.trunk[0]; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -106); c.lineTo(26, -106); c.stroke();
    },
    drum(c, R, P) { // big barrel drum lying on a cradle, skin to the viewer
      c.strokeStyle = P.trunk[0]; c.lineWidth = 6; c.beginPath(); c.moveTo(-24, 5); c.lineTo(20, -14); c.moveTo(24, 5); c.lineTo(-20, -14); c.stroke();
      c.fillStyle = lin(c, -28, 0, 28, 0, '#c8503c', '#7a2430'); c.beginPath(); c.roundRect(-28, -64, 56, 54, 20); c.fill(); c.fillStyle = '#5c1a26'; ell(c, 0, -37, 27, 27); c.fill();
      c.fillStyle = lin(c, -14, -58, 14, -16, '#fff2d6', '#dcb888'); ell(c, 0, -37, 22.5, 22.5); c.fill(); c.strokeStyle = rgba('#b4503c', 0.8); c.lineWidth = 2.2; ell(c, 0, -37, 13, 13); c.stroke(); c.fillStyle = '#c8503c'; ell(c, 0, -37, 4.5, 4.5); c.fill();
      c.fillStyle = '#f0c860'; for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; ell(c, Math.cos(a) * 25, -37 + Math.sin(a) * 25, 1.7, 1.7); c.fill(); }
    },
    sporecap(c, R, P) { // a giant mushroom: ribbed stem with a torn skirt, wide drooping cap with breathing pores
      const C = R.p(P.cap); c.fillStyle = lin(c, -13, 0, 14, 0, '#f2ead2', '#cfc3a6', '#8a7f72'); c.beginPath(); c.moveTo(-17, 5); c.bezierCurveTo(-9, -14, -10, -40, -9, -66); c.lineTo(10, -66); c.bezierCurveTo(9, -40, 11, -12, 18, 5); c.quadraticCurveTo(0, 11, -17, 5); c.fill();
      c.strokeStyle = 'rgba(90,76,72,0.4)'; c.lineWidth = 1.2; for (const x of [-5, 0, 5]) { c.beginPath(); c.moveTo(x * 1.5, 3); c.quadraticCurveTo(x * 0.8, -30, x, -62); c.stroke(); }
      c.fillStyle = '#e6dcc0'; c.beginPath(); c.moveTo(-13, -50); for (let i = 0; i < 7; i++) c.lineTo(-13 + i * 4.4, i % 2 ? -34 : -42); c.lineTo(13, -50); c.closePath(); c.fill();
      c.fillStyle = dark(C, 0.55); ell(c, 0, -64, 34, 8); c.fill(); c.strokeStyle = rgba(lite(C, 0.4), 0.35); c.lineWidth = 1; for (let i = -7; i <= 7; i++) { c.beginPath(); c.moveTo(i * 1.4, -66); c.lineTo(i * 4.6, -60 + Math.abs(i) * -0.3); c.stroke(); }
      c.fillStyle = lin(c, -20, -104, 22, -58, lite(C, 0.5), C, dark(C, 0.35)); c.beginPath(); c.moveTo(-39, -58); c.bezierCurveTo(-38, -84, -20, -106, 2, -106); c.bezierCurveTo(24, -106, 38, -84, 39, -56); c.quadraticCurveTo(33, -64, 26, -62); c.quadraticCurveTo(18, -68, 8, -65); c.quadraticCurveTo(-2, -70, -14, -65); c.quadraticCurveTo(-26, -67, -39, -58); c.fill();
      [[-20, -80, 6, 5], [0, -92, 7, 5], [18, -78, 5.5, 5], [-3, -75, 4, 3], [29, -68, 3, 3], [-31, -68, 3, 3]].forEach((q) => { c.fillStyle = dark(C, 0.35); ell(c, q[0], q[1], q[2], q[3]); c.fill(); c.fillStyle = P.spark; ell(c, q[0], q[1] + 0.8, q[2] * 0.6, q[3] * 0.55); c.fill(); });
    },
    jar(c, R, P) { // fermenting pot under a leaf lid
      c.fillStyle = lin(c, -22, 0, 22, 0, '#b98a66', '#8a5848', '#4c2f36'); c.beginPath(); c.moveTo(-12, 5); c.bezierCurveTo(-28, -4, -26, -30, -12, -34); c.lineTo(12, -34); c.bezierCurveTo(26, -30, 28, -4, 12, 5); c.quadraticCurveTo(0, 8, -12, 5); c.fill(); c.strokeStyle = 'rgba(50,28,36,0.6)'; c.lineWidth = 1.4; c.stroke();
      c.strokeStyle = P.cry[1]; c.lineWidth = 2.4; c.beginPath(); for (let x = -20; x <= 20; x += 5) c.lineTo(x, -16 + (x % 10 ? 3 : -3)); c.stroke(); c.fillStyle = '#3a2430'; ell(c, 0, -34, 13, 4); c.fill(); c.fillStyle = P.leaf[1]; c.beginPath(); c.moveTo(-18, -34); c.quadraticCurveTo(0, -48, 19, -36); c.quadraticCurveTo(0, -30, -18, -34); c.fill(); c.strokeStyle = P.leaf[2]; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-16, -34); c.quadraticCurveTo(0, -42, 17, -36); c.stroke();
    },
    port(c, R, P) { // free-standing round view window; the sky inside is drawn live
      c.fillStyle = lin(c, 0, -14, 0, 8, P.rock[1], dark(P.rock[0], 0.2)); poly(c, [[-40, 6], [-30, -14], [30, -14], [40, 6]]); c.fill(); c.lineWidth = 13; c.strokeStyle = dark(P.rock[0], 0.35); ell(c, 1, -55, 39, 39); c.stroke(); c.lineWidth = 10; c.strokeStyle = lin(c, -40, -96, 40, -14, P.rock[2], P.rock[1], P.rock[0]); ell(c, 0, -56, 39, 39); c.stroke();
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.fillStyle = i % 3 ? '#2c333e' : P.flower[0]; ell(c, Math.cos(a) * 39, -56 + Math.sin(a) * 39, 2.4, 2.4); c.fill(); }
    },
    arm(c, R, P) { // base of a handling robot; the arm is drawn live
      c.fillStyle = lin(c, -22, 0, 22, 0, P.rock[2], P.rock[1], P.rock[0]); poly(c, [[-24, 6], [-19, -10], [19, -10], [24, 6]]); c.fill(); c.strokeStyle = '#20262f'; c.lineWidth = 1.4; c.stroke(); for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#20262f' : P.flower[0]; poly(c, [[-19 + i * 8, 1], [-13 + i * 8, 1], [-15 + i * 8, 5], [-21 + i * 8, 5]]); c.fill(); }
      c.fillStyle = lin(c, -11, 0, 11, 0, lite(P.flower[0], 0.35), P.flower[0], dark(P.flower[0], 0.4)); c.beginPath(); c.roundRect(-11, -24, 22, 16, 5); c.fill();
    },
    crate(c, R, P) { const f = (x, y, w, h, C) => { c.fillStyle = lin(c, x, y - h, x + w, y, lite(C, 0.25), C, dark(C, 0.35)); c.beginPath(); c.roundRect(x, y - h, w, h, 3); c.fill(); c.strokeStyle = dark(C, 0.6); c.lineWidth = 1.6; c.stroke(); c.strokeStyle = rgba(lite(C, 0.5), 0.7); c.lineWidth = 1.2; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(x + (w * k) / 4, y - h + 4); c.lineTo(x + (w * k) / 4, y - 4); c.stroke(); } c.fillStyle = '#f0e6cc'; c.fillRect(x + w * 0.3, y - h * 0.66, w * 0.4, h * 0.3); c.fillStyle = '#3a2f2c'; c.fillRect(x + w * 0.35, y - h * 0.58, w * 0.3, 1.6); c.fillRect(x + w * 0.35, y - h * 0.48, w * 0.2, 1.6); }; f(-28, 6, 40, 30, R.p(['#a8623a', '#5f7f86', '#8a7a3c'])); f(8, 8, 22, 20, P.rock[1]); f(-20, -23, 24, 18, P.flower[3]); },
    valve(c, R, P) { // pressure valve on a bent pipe; wheel and lights are drawn live
      c.strokeStyle = dark(P.rock[0], 0.3); c.lineWidth = 14; c.beginPath(); c.moveTo(-24, 0); c.lineTo(-10, 0); c.quadraticCurveTo(0, 0, 0, -12); c.lineTo(0, -34); c.stroke(); c.strokeStyle = P.rock[1]; c.lineWidth = 10; c.stroke(); c.strokeStyle = P.rock[2]; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-24, -3); c.lineTo(-10, -3); c.moveTo(-3, -12); c.lineTo(-3, -32); c.stroke();
      c.fillStyle = dark(P.rock[0], 0.15); c.fillRect(-27, -8, 6, 16); c.fillRect(-9, -20, 18, 5);
    },
    lamp(c, R, P) { // street lamp with a bent neck and a hexagonal glass; the light is drawn live
      c.fillStyle = lin(c, -10, 0, 10, 0, P.rock[2], P.rock[0]); poly(c, [[-10, 4], [-6, -7], [6, -7], [10, 4]]); c.fill(); c.strokeStyle = '#17132a'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -4); c.lineTo(0, -80); c.quadraticCurveTo(0, -96, 12, -92); c.stroke(); c.strokeStyle = P.rock[1]; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-1, -6); c.lineTo(-1, -80); c.quadraticCurveTo(-1, -95, 11, -92); c.stroke();
      c.strokeStyle = '#17132a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-5, -46); c.lineTo(5, -46); c.moveTo(-4, -52); c.lineTo(4, -52); c.stroke(); poly(c, [[5, -88], [19, -88], [22, -78], [17, -66], [7, -66], [2, -78]]); c.fillStyle = '#231d3a'; c.fill(); c.strokeStyle = P.rock[2]; c.lineWidth = 1.6; c.stroke(); poly(c, [[3, -88], [12, -95], [21, -88]]); c.fillStyle = '#17132a'; c.fill();
    },
    glass(c, R, P) { // a tree of black glass: faceted trunk, blade branches, pale edges
      const br = (x, y, a, l, w, d) => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l, nx = -Math.sin(a) * w, ny = Math.cos(a) * w; c.fillStyle = '#0d0a1a'; poly(c, [[x - nx, y - ny], [ex, ey], [x + nx, y + ny]]); c.fill(); c.fillStyle = lin(c, x - nx, y - ny, x + nx, y + ny, lite(P.cry[1], 0.3), '#3a3064', '#0d0a1a'); poly(c, [[x - nx, y - ny], [ex, ey], [x, y]]); c.fill(); c.strokeStyle = rgba(P.cry[2], 0.95); c.lineWidth = 1.3; c.beginPath(); c.moveTo(x - nx, y - ny); c.lineTo(ex, ey); c.stroke();
        if (d) for (const k of [-0.62, 0.58]) br(x + Math.cos(a) * l * 0.55, y + Math.sin(a) * l * 0.55, a + k + R.r(-0.16, 0.16), l * 0.62, w * 0.62, d - 1); };
      br(0, 4, -1.57 + R.r(-0.06, 0.06), 106, 9, 0); for (const q of [[-26, -2.35, 40], [-40, -0.8, 42], [-56, -2.2, 32], [-68, -0.95, 30]]) br(0, q[0], q[1], q[2], 5.5, 1); c.fillStyle = '#16122a'; poly(c, [[-14, 6], [-6, -7], [2, 6]]); c.fill(); poly(c, [[0, 7], [8, -5], [15, 6]]); c.fill();
    },
    harp(c, R, P) { // wind harp: a curved bone-white frame planted in the sand; the strings are drawn live
      const f = () => { c.beginPath(); c.moveTo(-26, 5); c.bezierCurveTo(-34, -40, -24, -86, 8, -86); c.bezierCurveTo(28, -86, 30, -66, 18, -62); c.moveTo(-24, 0); c.quadraticCurveTo(2, 8, 26, 2); }; f(); c.strokeStyle = dark(P.trunk[0], 0.35); c.lineWidth = 10; c.stroke(); f(); c.strokeStyle = lin(c, -30, 0, 26, 0, '#fff4e0', P.trunk[1], P.trunk[0]); c.lineWidth = 7; c.stroke();
      c.fillStyle = P.flower[2]; [[-29, -30], [-24, -58], [-8, -80]].forEach((q) => { ell(c, q[0], q[1], 3.2, 3.2); c.fill(); }); c.fillStyle = lite(P.soil, 0.35); ell(c, -25, 6, 13, 4.5); c.fill(); ell(c, 24, 5, 11, 4); c.fill();
    },
    reso(c, R, P) { // resonant stone: a round boulder split by a dark slot, rings worn into its face
      c.fillStyle = lin(c, -26, -44, 22, 6, P.rock[2], P.rock[1], P.rock[0]); c.beginPath(); c.moveTo(-26, 4); c.bezierCurveTo(-32, -26, -16, -46, 2, -45); c.bezierCurveTo(22, -44, 32, -22, 26, 4); c.quadraticCurveTo(0, 12, -26, 4); c.fill(); c.strokeStyle = rgba(dark(P.rock[0], 0.4), 0.6); c.lineWidth = 1.5; c.stroke();
      c.strokeStyle = rgba(P.flower[2], 0.85); c.lineWidth = 2; [8, 13.5, 19].forEach((r) => { ell(c, 0, -20, r, r * 0.95); c.stroke(); }); c.fillStyle = '#3c1c28'; ell(c, 0, -20, 3, 9); c.fill();
    },
    pipe(c, R, P) { // a cluster of organ-pipe rocks, hollow tops, a mouth cut near the foot
      [[-19, -62, 8], [17, -74, 9], [-3, -100, 11], [9, -44, 8], [-12, -34, 7]].forEach(([x, y, w], i) => { c.fillStyle = lin(c, x - w, 0, x + w, 0, P.rock[2], P.rock[1], P.rock[0]); c.beginPath(); c.moveTo(x - w - 1, 5); c.lineTo(x - w, y); c.lineTo(x + w, y); c.lineTo(x + w + 1, 5); c.quadraticCurveTo(x, 10, x - w - 1, 5); c.fill(); c.strokeStyle = rgba(dark(P.rock[0], 0.4), 0.45); c.lineWidth = 1.2; c.stroke(); c.fillStyle = lite(P.rock[2], 0.3); ell(c, x, y, w, 3.4); c.fill(); c.fillStyle = '#4a2434'; ell(c, x, y + 0.4, w * 0.66, 2.1); c.fill();
        c.strokeStyle = rgba(dark(P.rock[0], 0.25), 0.35); for (let k = y + 14; k < -6; k += 13) { c.beginPath(); c.moveTo(x - w, k); c.quadraticCurveTo(x, k + 3, x + w, k); c.stroke(); } if (i > 1) { c.fillStyle = '#4a2434'; c.beginPath(); c.moveTo(x - w * 0.5, -10); c.lineTo(x + w * 0.5, -10); c.lineTo(x + w * 0.4, -16); c.lineTo(x - w * 0.4, -16); c.fill(); } });
    },
    chest(c, R, P) { c.fillStyle = lin(c, 0, -14, 0, 6, '#c98a48', '#7c4a28'); c.fillRect(-19, -13, 38, 19); c.fillStyle = lin(c, 0, -30, 0, -12, '#f0bc6c', '#a86a34'); c.beginPath(); c.moveTo(-20, -12); c.quadraticCurveTo(-20, -30, 0, -30); c.quadraticCurveTo(20, -30, 20, -12); c.closePath(); c.fill(); c.strokeStyle = '#ffe08a'; c.lineWidth = 2.5; c.strokeRect(-19, -13, 38, 19); c.beginPath(); c.moveTo(-20, -12); c.lineTo(20, -12); c.stroke(); star(c, 0, -10, 8, '#fff6c8'); },
    chestOpen(c, R, P) { c.fillStyle = lin(c, 0, -34, 0, -14, '#a86a34', '#7c4a28'); c.beginPath(); c.moveTo(-19, -13); c.lineTo(-17, -33); c.lineTo(17, -33); c.lineTo(19, -13); c.fill(); c.fillStyle = '#2c1810'; ell(c, 0, -13, 18, 5); c.fill(); c.fillStyle = lin(c, 0, -14, 0, 6, '#c98a48', '#7c4a28'); c.fillRect(-19, -11, 38, 17); c.strokeStyle = '#ffe08a'; c.lineWidth = 2.5; c.strokeRect(-19, -11, 38, 17); },
  };

  // ---------- painting: ground ----------
  function paintLiquid(c, l, P, R) {
    const S = LIQ[l.t], pl = l.poly, xs = pl.map((p) => p[0]), ys = pl.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    c.save(); if (S.glow) { c.shadowColor = S.glow; c.shadowBlur = 26; }
    smooth(c, pl, 1); c.lineWidth = 17; c.strokeStyle = rgba(P.rim, 0.45); c.stroke(); c.shadowBlur = 0;
    c.lineWidth = 9; c.strokeStyle = P.rim; c.stroke(); smooth(c, pl, -1.5); c.lineWidth = 3; c.strokeStyle = rgba(lite(P.rim, 0.45), 0.8); c.stroke();
    smooth(c, pl); c.clip();
    const wall = l.t === 'crevasse' ? '#58b4ea' : P.rim; // blue ice walls
    c.fillStyle = lin(c, 0, y0, 0, y1, dark(wall, 0.5), dark(wall, 0.25)); c.fillRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8);
    if (S.lip > 15) { c.strokeStyle = rgba(wall, 0.55); c.lineWidth = 2; for (let k = 6; k < S.lip; k += 7) { smooth(c, pl, k); c.stroke(); } }
    smooth(c, pl, S.lip); c.fillStyle = lin(c, 0, y0, 0, y1, S.mid, mix(S.mid, S.deep, 0.65), S.deep); c.fill();
    c.save(); c.clip();
    if (S.puffs) for (let i = 0; i < (x1 - x0) * (y1 - y0) / 420; i++) { const x = R.r(x0, x1), y = R.r(y0 + S.lip, y1 + 10), r = R.r(9, 22); c.fillStyle = rgba(i % 3 ? S.light : S.mid, 0.4); ell(c, x, y, r, r * 0.55); c.fill(); }
    else if (l.t !== 'ravine') for (let i = 0; i < (x1 - x0) * (y1 - y0) / 330; i++) { const x = R.r(x0, x1), y = R.r(y0, y1), w = R.r(6, 20); c.strokeStyle = rgba(i % 3 ? S.light : S.deep, R.r(0.14, 0.42)); c.lineWidth = R.r(0.9, 2.1); c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - 2.5, x + w, y); c.stroke(); }
    else { soft(c, (x0 + x1) / 2, y1, (x1 - x0) / 2, 16, '#000000', 0.6); }
    if (l.t === 'lava') for (let i = 0; i < (x1 - x0) * (y1 - y0) / 1700; i++) { c.fillStyle = 'rgba(70,20,16,0.7)'; ell(c, R.r(x0, x1), R.r(y0, y1), R.r(4, 11), R.r(2, 4), R.r(-0.4, 0.4)); c.fill(); }
    if (S.stars) for (let i = 0; i < (x1 - x0) * (y1 - y0) / 260; i++) { c.fillStyle = rgba(R.p(['#ffffff', '#ffe9a8', S.light]), R.r(0.4, 1)); const r = R.r(0.6, 1.8); ell(c, R.r(x0, x1), R.r(y0, y1), r, r); c.fill(); }
    c.restore();
    smooth(c, pl, S.lip); c.lineWidth = 2; c.strokeStyle = rgba(S.light, 0.6); c.stroke(); c.restore();
    if (l.lily) for (let i = 0; i < 6; i++) { const a = R.r(0, TAU), x = l.x + Math.cos(a) * l.rx * 0.76, y = l.y + 4 + Math.sin(a) * l.ry * 0.6; c.fillStyle = P.grass[1 + (i % 2)]; c.beginPath(); c.moveTo(x, y); c.ellipse(x, y, 10, 4, 0, 0.5, TAU - 0.1); c.fill(); if (i % 3 === 0) { c.fillStyle = P.flower[0]; ell(c, x, y - 3, 3.6, 2.8); c.fill(); c.fillStyle = '#fff3a8'; ell(c, x, y - 3.6, 1.4, 1.1); c.fill(); } }
    if (P.tech) { smooth(c, pl, 1); c.setLineDash([9, 8]); c.lineWidth = 4; c.strokeStyle = P.flower[0]; c.stroke(); c.setLineDash([]); return; }
    const M = Math.round(pl.length * 0.5); for (let i = 0; i < M; i++) { const p = R.p(pl); if (p[1] < 324 || p[1] > 590) continue; if ((l.t === 'water' || l.t === 'bog') && p[1] > (l.y || 0)) for (let k = 0; k < 3; k++) blade(c, p[0] + R.r(-6, 6), p[1] + 4, R.r(7, 15), R.r(-4, 4), 1.4, R.p(P.grass)); else if (i % 3 === 0) stone(c, R, p[0], p[1] + 2, R.r(4, 8), R.r(4, 7), P); }
  }
  function paintBridge(c, b, P, R) {
    const L = Math.hypot(b[2] - b[0], b[3] - b[1]), a = Math.atan2(b[3] - b[1], b[2] - b[0]), w = b[4] / 2, k = P.bridge, vert = Math.abs(Math.sin(a)) > 0.7;
    const C = { wood: [P.trunk[0], P.trunk[1]], rope: ['#8a6a48', '#d8b88a'], stone: [P.rock[0], P.rock[1]], shell: ['#d8a8b0', '#fff0ea'], metal: ['#565a86', '#a4a9d4'], light: ['#6a5ae0', '#d8ccff'], ice: ['#5f9fc8', '#e6f8ff'] }[P.tech ? 'stone' : k];
    c.save(); c.translate(b[0], b[1]); c.rotate(a);
    c.fillStyle = 'rgba(5,8,20,0.3)'; c.fillRect(2, -w + (vert ? 0 : 8), L - 4, w * 2);
    const step = k === 'stone' ? 19 : 11;
    for (let x = 0; x < L - 1; x += step) { const j = R.r(-2, 2), ww = Math.min(step - 1.4, L - x); c.fillStyle = k === 'light' ? rgba(mix(C[0], C[1], R()), 0.78) : lin(c, 0, -w, 0, w, mix(C[1], '#ffffff', R.r(0, 0.22)), mix(C[0], C[1], 0.45)); c.beginPath(); c.roundRect(x, -w + j, ww, w * 2 - 2, k === 'shell' ? 5 : 2.5); c.fill(); c.strokeStyle = rgba(dark(C[0], 0.4), 0.45); c.lineWidth = 1; c.stroke(); }
    c.strokeStyle = k === 'light' ? '#efe8ff' : dark(C[0], 0.25); c.lineWidth = k === 'rope' ? 2 : 3.5;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, s * w); if (k === 'rope') for (let x = 0; x < L; x += L / 4) c.quadraticCurveTo(x + L / 8, s * w - (vert ? 0 : 2), x + L / 4, s * w - (vert ? 0 : 7)); else c.lineTo(L, s * w); c.stroke(); }
    c.restore();
    const p = (x, y) => { c.fillStyle = lin(c, x - 4, 0, x + 4, 0, C[1], C[0]); c.beginPath(); c.roundRect(x - 4, y - 15, 8, 18, 3); c.fill(); c.fillStyle = k === 'light' || k === 'metal' ? '#fff2a8' : lite(C[1], 0.3); ell(c, x, y - 15, 4.6, 3.4); c.fill(); };
    const nx = -Math.sin(a) * w, ny = Math.cos(a) * w; [[b[0] - nx, b[1] - ny], [b[2] - nx, b[3] - ny], [b[0] + nx, b[1] + ny], [b[2] + nx, b[3] + ny]].forEach((q) => p(q[0], q[1]));
  }
  function paintLedge(c, q, P, R) {
    const h = 24, top = 314, edge = []; for (let x = q.x0; x <= q.x1; x += 10) edge.push([Math.min(x, q.x1), q.y + Math.sin(x * 0.07) * 2.5]); edge.push([q.x1, q.y]);
    const G1 = P.tree === 'spire' || P.tree === 'char' || P.tree === 'crystal' || P.tree === 'glasswood' ? P.rock[1] : P.bridge === 'shell' ? '#e2b78c' : P.bridge === 'rope' ? '#cdb596' : P.tech ? P.rock[1] : P.bridge === 'metal' ? '#8a8cc4' : P.grass[1];
    soft(c, (q.x0 + q.x1) / 2, q.y + h + 2, (q.x1 - q.x0) / 2 + 24, 14, '#05060f', 0.5);
    c.fillStyle = lin(c, 0, q.y, 0, q.y + h, P.rock[1], P.rock[0], dark(P.rock[0], 0.35)); c.beginPath(); c.moveTo(q.x0 - 3, q.y - 4); edge.forEach((p) => c.lineTo(p[0], p[1])); for (let i = edge.length - 1; i >= 0; i--) c.lineTo(edge[i][0] + (i ? 0 : -3), edge[i][1] + h + Math.sin(i * 2.1) * 2); c.closePath(); c.fill();
    c.strokeStyle = rgba(dark(P.rock[0], 0.45), 0.55); c.lineWidth = 1.3; for (let i = 1; i < edge.length - 1; i += 2) { c.beginPath(); c.moveTo(edge[i][0], edge[i][1] + 5); c.lineTo(edge[i][0] + R.r(-5, 5), edge[i][1] + h - 2); c.stroke(); }
    c.save(); c.beginPath(); c.moveTo(q.x0, top + 14); c.quadraticCurveTo(q.x0, top, q.x0 + 14, top); c.lineTo(q.x1 - 14, top); c.quadraticCurveTo(q.x1, top, q.x1, top + 14); for (let i = edge.length - 1; i >= 0; i--) c.lineTo(edge[i][0], edge[i][1]); c.closePath();
    c.fillStyle = lin(c, 0, top, 0, q.y, mix(G1, P.rock[0], 0.25), G1, lite(G1, 0.18)); c.fill(); c.clip();
    for (let i = 0; i < 60; i++) { c.fillStyle = rgba(i % 2 ? lite(G1, 0.35) : dark(G1, 0.3), 0.3); ell(c, R.r(q.x0, q.x1), R.r(top, q.y), R.r(3, 10), R.r(1.2, 3)); c.fill(); } c.restore();
    c.strokeStyle = lite(G1, 0.5); c.lineWidth = 3; c.beginPath(); edge.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
    if (P.tree === 'round' || P.tree === 'feather') edge.forEach((p) => { for (let k = 0; k < 2; k++) blade(c, p[0] + R.r(-5, 5), p[1] - 1, -R.r(5, 12), R.r(-3, 3), 1.8, R.p(P.grass)); });
    // side walls: little stones; ramp: four steps
    if (P.tech) for (const x of [q.x0, q.x1]) { c.fillStyle = lin(c, x - 5, 0, x + 5, 0, P.rock[2], P.rock[1], P.rock[0]); c.beginPath(); c.roundRect(x - 5, top + 2, 10, q.y + h - top - 2, 3); c.fill(); c.fillStyle = P.flower[0]; for (let y = top + 10; y < q.y + 14; y += 16) c.fillRect(x - 5, y, 10, 5); }
    else for (const x of [q.x0, q.x1]) for (let y = top + 16; y < q.y + 4; y += 14) stone(c, R, x + R.r(-2, 2), y, 8, 9, P);
    const r = q.ramp; c.fillStyle = dark(P.rock[0], 0.2); c.fillRect(r - 25, q.y - 5, 50, h + 11); for (let i = 0; i < 4; i++) { const y = q.y - 5 + i * 8.4; c.fillStyle = lin(c, 0, y, 0, y + 8, lite(P.rock[2], 0.12), P.rock[1]); c.beginPath(); c.roundRect(r - 24 - i, y, 48 + i * 2, 7, 2.5); c.fill(); }
  }
  function paintRoot(c, q, P, R) {
    const l = { pts: q.pts, w: q.w }, pl = riverPts(l, R);
    c.save(); c.translate(4, 7); smooth(c, pl); c.fillStyle = 'rgba(4,8,18,0.35)'; c.fill(); c.restore();
    smooth(c, pl); c.fillStyle = P.trunk[0]; c.fill(); c.save(); c.clip(); smooth(c, pl, -6); c.fillStyle = P.trunk[1]; c.fill(); smooth(c, pl, -13); c.fillStyle = lite(P.trunk[1], 0.18); c.fill();
    const n = pl.length; for (let i = 2; i < n / 2 - 2; i++) { const a = pl[i], b = pl[n - 1 - i]; c.fillStyle = rgba(P.moss, 0.85); if (R() < 0.34) { ell(c, a[0] * 0.65 + b[0] * 0.35 + R.r(-4, 4), a[1] * 0.65 + b[1] * 0.35 - 3, R.r(4, 9), R.r(5, 12), 0.3); c.fill(); } else { c.strokeStyle = rgba(P.trunk[0], 0.6); c.lineWidth = 1.2; c.beginPath(); c.moveTo(a[0] * 0.7 + b[0] * 0.3, a[1] * 0.7 + b[1] * 0.3 - 5); c.lineTo(pl[i + 1][0] * 0.62 + pl[n - 2 - i][0] * 0.38, pl[i + 1][1] * 0.62 + pl[n - 2 - i][1] * 0.38 - 4); c.stroke(); } } c.restore();
    c.fillStyle = '#9ff4e0'; for (let i = 3; i < n / 2; i += 5) { ell(c, pl[i][0], pl[i][1], 1.8, 1.8); c.fill(); }
  }
  function paintIce(c, p, pl, P, R) { // clear lake ice: dark water below, snow rim, long cracks, skate marks
    c.save(); smooth(c, pl, 1); c.lineWidth = 12; c.strokeStyle = 'rgba(255,255,255,0.75)'; c.stroke(); smooth(c, pl); c.clip();
    c.fillStyle = lin(c, 0, p.y - p.ry, 0, p.y + p.ry, mix(P.cry[1], '#ffffff', 0.35), mix(P.cry[1], P.cry[0], 0.35), mix(P.cry[0], '#0c2c60', 0.25)); c.fillRect(p.x - p.rx * 1.1, p.y - p.ry * 1.1, p.rx * 2.2, p.ry * 2.2);
    for (let i = 0; i < p.rx / 9; i++) { const x = p.x + R.r(-1, 1) * p.rx, y = p.y + R.r(-1, 1) * p.ry, w = R.r(14, 46); c.fillStyle = `rgba(255,255,255,${R.r(0.08, 0.24)})`; poly(c, [[x, y], [x + w, y - w * 0.18], [x + w + 7, y - w * 0.18], [x + 9, y + 1.5]]); c.fill(); }
    for (let i = 0; i < p.rx / 22; i++) { let x = p.x + R.r(-0.8, 0.8) * p.rx, y = p.y + R.r(-0.7, 0.7) * p.ry, a = R.r(0, TAU); c.strokeStyle = 'rgba(240,252,255,0.85)'; c.lineWidth = R.r(0.8, 1.8); c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 6; j++) { a += R.r(-0.7, 0.7); x += Math.cos(a) * R.r(10, 22); y += Math.sin(a) * R.r(3, 8); c.lineTo(x, y); } c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 1; for (let i = 0; i < p.rx / 40; i++) { const x = p.x + R.r(-0.6, 0.6) * p.rx, y = p.y + R.r(-0.4, 0.4) * p.ry, w = R.r(30, 70); [0, 4].forEach((d) => { c.beginPath(); c.moveTo(x - w, y + d); c.quadraticCurveTo(x, y + d - R.r(8, 14), x + w, y + d + 3); c.stroke(); }); }
    c.restore(); for (let i = 0; i < pl.length; i++) { const q = pl[i]; if (q[1] > p.y - p.ry * 0.3 || i % 2) { c.fillStyle = i % 3 ? '#ffffff' : '#dff2fa'; ell(c, q[0] + R.r(-4, 4), q[1] + R.r(-2, 3), R.r(6, 14), R.r(2.5, 5)); c.fill(); } }
  }
  function paintArena(c, p, P, R) { // rings cut into the rock floor, worn pale in the middle
    c.save(); c.translate(p.x, p.y); c.scale(1, p.ry / p.rx); const r = p.rx;
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, rgba(lite(P.soil, 0.45), 0.75)); g.addColorStop(0.7, rgba(P.soil, 0.55)); g.addColorStop(1, rgba(P.soil, 0.1)); c.fillStyle = g; ell(c, 0, 0, r, r); c.fill();
    [0.98, 0.8, 0.44].forEach((k, i) => { c.strokeStyle = rgba(dark(P.rock[0], 0.45), 0.75); c.lineWidth = i ? 5 : 8; ell(c, 0, 3, r * k, r * k); c.stroke(); c.strokeStyle = rgba(P.rock[2], 0.85); c.lineWidth = i ? 2 : 3; ell(c, 0, -2, r * k, r * k); c.stroke(); });
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, k0 = 0.83, k1 = i % 6 ? 0.9 : 0.96; c.strokeStyle = rgba(i % 6 ? dark(P.rock[0], 0.3) : P.flower[0], 0.8); c.lineWidth = i % 6 ? 4 : 9; c.beginPath(); c.moveTo(Math.cos(a) * r * k0, Math.sin(a) * r * k0); c.lineTo(Math.cos(a) * r * k1, Math.sin(a) * r * k1); c.stroke(); }
    c.strokeStyle = rgba(dark(P.rock[0], 0.4), 0.35); c.lineWidth = 2.4; for (let i = 0; i < 14; i++) { const a = R.r(0, TAU), d = R.r(0.1, 0.72) * r, x = Math.cos(a) * d, y = Math.sin(a) * d; c.beginPath(); c.moveTo(x, y); c.lineTo(x + R.r(-22, 22), y + R.r(-26, 26)); c.stroke(); }
    c.restore();
  }
  const FLAT = ['sand', 'pebble', 'ice', 'arena', 'plate', 'belt', 'slide', 'glass', 'eclipse']; // no standing plants
  const onPatch = (p, x, y, k) => (p.t === 'belt' ? Math.abs(x - p.x) < p.rx - (k || 0) && Math.abs(y - p.y) < p.ry : Math.hypot((x - p.x) / p.rx, (y - p.y) / p.ry) < 1);
  function paintPlate(c, p, P, R) { // walk-on deck grating in a hazard-marked frame
    const x = p.x - p.rx, y = p.y - p.ry, w = p.rx * 2, h = p.ry * 2; c.save(); c.fillStyle = 'rgba(4,8,16,0.35)'; c.beginPath(); c.roundRect(x - 2, y + 3, w + 6, h + 5, 9); c.fill();
    c.beginPath(); c.roundRect(x, y, w, h, 8); c.fillStyle = lin(c, 0, y, 0, y + h, P.rock[1], P.rock[0]); c.fill(); c.strokeStyle = lite(P.rock[1], 0.3); c.lineWidth = 2; c.stroke();
    c.beginPath(); c.roundRect(x + 7, y + 6, w - 14, h - 12, 4); c.fillStyle = '#10161f'; c.fill(); c.clip(); c.strokeStyle = P.rock[1]; c.lineWidth = 2; for (let k = -h; k < w + h; k += 10) { c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + k + h * 0.9, y + h); c.moveTo(x + k + h * 0.9, y); c.lineTo(x + k, y + h); c.stroke(); }
    c.restore(); c.fillStyle = P.flower[0]; for (const q of [[x + 14, y + 3], [x + w - 14, y + 3], [x + 14, y + h - 3], [x + w - 14, y + h - 3]]) { ell(c, q[0], q[1], 2.4, 1.8); c.fill(); }
  }
  function paintBelt(c, p, P) { // frame and rollers; the moving band is drawn live
    const x = p.x - p.rx, y = p.y - p.ry, w = p.rx * 2, h = p.ry * 2; c.fillStyle = 'rgba(4,8,16,0.4)'; c.beginPath(); c.roundRect(x - 6, y + 3, w + 14, h + 12, 12); c.fill();
    c.fillStyle = lin(c, 0, y - 6, 0, y + h + 10, P.rock[2], P.rock[1], P.rock[0]); c.beginPath(); c.roundRect(x - 8, y - 6, w + 16, h + 15, 11); c.fill(); c.strokeStyle = dark(P.rock[0], 0.4); c.lineWidth = 1.5; c.stroke();
    for (let k = 0; k * 18 < w - 8; k++) { c.fillStyle = k % 2 ? P.flower[0] : '#20252e'; poly(c, [[x + k * 18 + 6, y + h + 2], [x + k * 18 + 15, y + h + 2], [x + k * 18 + 11, y + h + 7], [x + k * 18 + 2, y + h + 7]]); c.fill(); }
  }
  function paintSlide(c, p, pl, P) { // a slope of loose sand: bright crest, long flow lines
    const col = mix(P.soil, '#ffd59a', 0.6); c.save(); smooth(c, pl); c.shadowColor = col; c.shadowBlur = 16; c.fillStyle = lin(c, p.x - p.rx, p.y - p.ry, p.x + p.rx * 0.6, p.y + p.ry, lite(col, 0.45), col, dark(col, 0.22)); c.fill(); c.shadowBlur = 0; c.clip();
    c.strokeStyle = rgba(dark(col, 0.35), 0.22); c.lineWidth = 1.4; for (let i = -6; i < 7; i++) { c.beginPath(); for (let k = 0; k <= 12; k++) { const x = p.x - p.rx + (k / 12) * p.rx * 2; c.lineTo(x, p.y + i * p.ry / 5 + (x - p.x) * p.flow[1] / p.flow[0] + Math.sin(k * 0.9 + i) * 2); } c.stroke(); } c.restore();
  }
  function paintGlass(c, p, pl, P, R) { // sand fused to glass: amber depth, concentric shock rings, long cracks
    c.save(); smooth(c, pl, 2); c.lineWidth = 10; c.strokeStyle = rgba(P.rim, 0.6); c.stroke(); smooth(c, pl); c.clip();
    c.fillStyle = lin(c, 0, p.y - p.ry, 0, p.y + p.ry, '#fbf3b4', '#8fcf9c', '#1c6a68'); c.fillRect(p.x - p.rx * 1.1, p.y - p.ry * 1.1, p.rx * 2.2, p.ry * 2.2);
    [0.9, 0.7, 0.5, 0.3].forEach((k, i) => { c.strokeStyle = rgba(i % 2 ? '#fffbdc' : '#14504e', 0.4); c.lineWidth = 2.4 - i * 0.3; ell(c, p.x, p.y, p.rx * k, p.ry * k); c.stroke(); });
    for (let i = 0; i < p.rx / 8; i++) { const x = p.x + R.r(-1, 1) * p.rx, y = p.y + R.r(-1, 1) * p.ry, w = R.r(16, 50); c.fillStyle = `rgba(255,248,232,${R.r(0.08, 0.24)})`; poly(c, [[x, y], [x + w, y - w * 0.2], [x + w + 8, y - w * 0.2], [x + 10, y + 1.5]]); c.fill(); }
    c.strokeStyle = 'rgba(255,250,236,0.7)'; for (let i = 0; i < 9; i++) { let a = (i / 9) * TAU + R.r(-0.2, 0.2), x = p.x, y = p.y; c.lineWidth = R.r(0.8, 1.6); c.beginPath(); c.moveTo(x + Math.cos(a) * p.rx * 0.22, y + Math.sin(a) * p.ry * 0.22); for (let j = 0.36; j < 1; j += 0.16) { a += R.r(-0.12, 0.12); c.lineTo(p.x + Math.cos(a) * p.rx * j, p.y + Math.sin(a) * p.ry * j); } c.stroke(); } c.restore();
  }
  function paintEclipse(c, p, P) { // the shadow of the standing eclipse: a dead-black disc with a thin ring of light
    c.save(); c.translate(p.x, p.y); c.scale(1, p.ry / p.rx); const r = p.rx, g = c.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.18); g.addColorStop(0, 'rgba(5,4,12,0.9)'); g.addColorStop(0.42, 'rgba(8,6,18,0.86)'); g.addColorStop(0.56, rgba(P.spark, 0.75)); g.addColorStop(0.64, rgba(P.spark, 0.3)); g.addColorStop(1, rgba(P.spark, 0)); c.fillStyle = g; ell(c, 0, 0, r * 1.18, r * 1.18); c.fill();
    c.strokeStyle = rgba(P.flower[2], 0.28); c.lineWidth = 2; [0.72, 0.5].forEach((k) => { ell(c, 0, 0, r * k, r * k); c.stroke(); });
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; c.strokeStyle = rgba(P.flower[0], i % 4 ? 0.22 : 0.5); c.lineWidth = i % 4 ? 3 : 6; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.76); c.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85); c.stroke(); } c.restore();
  }
  function paintIsle(c, q, P, R) { // a dry hummock in the lake
    const pl = blobPts(q[0], q[1] + 2, q[2] + 9, q[3] + 9, R, 0.05); c.save(); smooth(c, pl, 6); c.fillStyle = rgba(P.rim, 0.9); c.fill(); smooth(c, pl); c.fillStyle = lin(c, 0, q[1] - q[3], 0, q[1] + q[3] + 8, lite(P.moss, 0.25), P.moss, dark(P.moss, 0.3)); c.fill(); c.restore();
    for (let i = 0; i < 26; i++) { const e = pl[i], up = e[1] < q[1]; blade(c, e[0], e[1] + 2, up ? R.r(8, 16) : R.r(4, 8), R.r(-4, 4), 1.6, R.p(P.grass)); }
  }
  function paintPatchBase(c, p, P, R) {
    if (p.t === 'plate') return paintPlate(c, p, P, R);
    if (p.t === 'belt') return paintBelt(c, p, P);
    if (p.t === 'eclipse') return paintEclipse(c, p, P);
    const pl = blobPts(p.x, p.y, p.rx, p.ry, R, p.t === 'ice' ? 0.03 : 0.06), t = p.t;
    if (t === 'ice') return paintIce(c, p, pl, P, R);
    if (t === 'arena') return paintArena(c, p, P, R);
    if (t === 'slide') return paintSlide(c, p, pl, P);
    if (t === 'glass') return paintGlass(c, p, pl, P, R);
    if (t === 'sand' || t === 'pebble') {
      const col = t === 'sand' ? lite(P.soil, 0.38) : P.soil; c.save(); smooth(c, pl); c.shadowColor = col; c.shadowBlur = 14; c.fillStyle = rgba(col, t === 'sand' ? 0.72 : 0.5); c.fill(); c.shadowBlur = 0; c.clip();
      if (t === 'sand') for (let y = p.y - p.ry; y < p.y + p.ry; y += 8) { c.strokeStyle = rgba(dark(col, 0.35), 0.38); c.lineWidth = 1.5; c.beginPath(); for (let x = p.x - p.rx; x < p.x + p.rx; x += 9) c.lineTo(x, y + Math.sin(x * 0.055 + y) * 3.2); c.stroke(); c.strokeStyle = rgba(lite(col, 0.6), 0.5); c.beginPath(); for (let x = p.x - p.rx; x < p.x + p.rx; x += 9) c.lineTo(x, y + 2 + Math.sin(x * 0.055 + y) * 3.2); c.stroke(); }
      c.restore();
      const n = t === 'sand' ? 7 : (p.rx * p.ry) / 85; const st = []; for (let i = 0; i < n; i++) { const a = R.r(0, TAU), d = Math.sqrt(R()) * (t === 'sand' ? 1 : 0.97); st.push([p.x + Math.cos(a) * p.rx * d, p.y + Math.sin(a) * p.ry * d]); } st.sort((a, b) => a[1] - b[1]);
      st.forEach((q, i) => { if (p.gems && i % 3 === 0) { shard(c, q[0], q[1], 2.6, R.r(8, 15), R.r(-3, 3), P.cry); } else stone(c, R, q[0], q[1], R.r(3, 8), R.r(3, 7), P); });
    } else { const col = t === 'cloud' ? '#ffffff' : dark(P.grass[0], 0.2); soft(c, p.x, p.y + 2, p.rx * 1.12, p.ry * 1.2, col, t === 'cloud' ? 0.65 : 0.62); }
  }
  // tall plants of a patch, grouped into depth rows so creatures can stand between them
  function patchRows(p, P, R) {
    if (FLAT.includes(p.t)) return [];
    const T = [], ring = p.t === 'shroom';
    const n = p.t === 'cloud' ? (p.rx * p.ry) / 75 : p.t === 'grass' ? (p.rx * p.ry) / 14 : (p.rx * p.ry) / 26;
    for (let i = 0; i < n; i++) { const a = R.r(0, TAU), d = Math.sqrt(R()); T.push({ x: Math.cos(a) * p.rx * d, y: Math.sin(a) * p.ry * d, k: 'g' }); }
    if (ring) for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU; T.push({ x: Math.cos(a) * p.rx * 0.95, y: Math.sin(a) * p.ry * 0.95, k: 'm' }); }
    if (p.t === 'flower') for (let i = 0; i < n * 0.55; i++) { const a = R.r(0, TAU), d = Math.sqrt(R()); T.push({ x: Math.cos(a) * p.rx * d, y: Math.sin(a) * p.ry * d, k: 'f' }); }
    const rows = [], RH = 13, top = -p.ry - 2;
    for (let y = top; y < p.ry + 2; y += RH) {
      const L = T.filter((t) => t.y >= y && t.y < y + RH).sort((a, b) => a.y - b.y); if (!L.length) continue;
      const [cv, c] = canvas(p.rx * 2 + 60, 58), ox = p.rx + 30, oy = 50 - RH;
      for (const t of L) {
        const x = ox + t.x, yy = oy + (t.y - y);
        if (p.t === 'cloud') { const r = R.r(8, 15); c.fillStyle = mix(P.rock[2], '#ffffff', 0.35); ell(c, x, yy - r * 0.35, r * 1.35, r * 0.8); c.fill(); c.fillStyle = 'rgba(255,255,255,0.9)'; ell(c, x - 2, yy - r * 0.6, r, r * 0.55); c.fill(); }
        else if (t.k === 'm') mushroom(c, x, yy + 2, R.r(0.45, 0.72), R.p(P.cap), '#efe4d0');
        else if (t.k === 'f') { const h = R.r(8, 16), col = R.p(P.flower); c.strokeStyle = P.grass[0]; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + 1, yy - h); c.stroke(); c.fillStyle = col; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ell(c, x + 1 + Math.cos(a) * 3, yy - h + Math.sin(a) * 2.2, 2.4, 1.9, a); c.fill(); } c.fillStyle = '#ffd95a'; ell(c, x + 1, yy - h, 1.5, 1.3); c.fill(); }
        else { const tall = p.t === 'grass', m = tall ? 4 : 2; for (let i = 0; i < m; i++) blade(c, x + R.r(-4, 4), yy, tall ? R.r(15, 29) : R.r(5, 10), R.r(-7, 7), tall ? 1.9 : 1.4, R.p(P.grass)); }
      }
      rows.push({ cv, x: p.x - ox, dy: oy, y: p.y + y + RH - 2, p });
    }
    return rows;
  }

  // ---------- sound: a small pitched synth for reactions (G.audio has fixed effects only) ----------
  let AC = null, noiseBuf = null;
  function snd(kind, k) {
    if (G.S && G.S.sound === false) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
      const t0 = AC.currentTime;
      const tone = (f, d, type, v, at, to) => { const o = AC.createOscillator(), g = AC.createGain(), t = t0 + (at || 0); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v || 0.1, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + 0.03); };
      const hiss = (d, v, f0, f1, at) => { if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(), t = t0 + (at || 0); s.buffer = noiseBuf; s.loop = true; b.type = 'bandpass'; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(AC.destination); s.start(t); s.stop(t + d); };
      const N = [392, 523.25, 783.99, 659.25, 880];
      if (kind === 'note') { const f = N[k || 0]; tone(f, 0.9, 'sine', 0.13); tone(f * 2.01, 0.5, 'sine', 0.05); tone(f * 3, 0.25, 'triangle', 0.025); }
      else if (kind === 'chime') [0, 3, 1, 4, 2].forEach((i, j) => tone(N[i] * 2, 0.7, 'sine', 0.05, j * 0.07));
      else if (kind === 'leaf') { hiss(0.22, 0.12, 2500, 4200); hiss(0.25, 0.1, 3000, 1800, 0.14); }
      else if (kind === 'boing') tone(180, 0.32, 'sine', 0.2, 0, 480);
      else if (kind === 'plop') { tone(520, 0.12, 'sine', 0.16, 0, 180); tone(300, 0.16, 'sine', 0.12, 0.09, 760); }
      else if (kind === 'knock') { tone(170, 0.1, 'triangle', 0.25, 0, 80); hiss(0.08, 0.2, 1200, 500); }
      else if (kind === 'crack') { hiss(0.35, 0.3, 1800, 250); tone(120, 0.3, 'triangle', 0.25, 0, 45); }
      else if (kind === 'rumble') { tone(52, 1.1, 'triangle', 0.22, 0, 90); hiss(1.1, 0.08, 120, 420); }
      else if (kind === 'erupt') { hiss(0.8, 0.3, 400, 1800); tone(90, 0.5, 'sawtooth', 0.09, 0, 240); }
      else if (kind === 'zap') { for (let i = 0; i < 4; i++) tone(700 + Math.random() * 1500, 0.05, 'square', 0.05, i * 0.045, 200); hiss(0.2, 0.12, 5000, 2500); }
      else if (kind === 'gong') { const f = [98, 147, 220][k % 3]; tone(f, 1.8, 'sine', 0.2); tone(f * 1.48, 1.3, 'sine', 0.08); tone(f * 2.76, 0.8, 'triangle', 0.04); hiss(0.12, 0.1, 900, 400); }
      else if (kind === 'drum') { tone(110, 0.45, 'sine', 0.32, 0, 48); hiss(0.06, 0.14, 500, 200); tone(110, 0.4, 'sine', 0.22, 0.22, 48); }
      else if (kind === 'glass') { const f = N[k || 0] * 1.5; tone(f, 1.5, 'sine', 0.11); tone(f * 2.76, 0.9, 'sine', 0.045); tone(f * 5.4, 0.35, 'sine', 0.02); hiss(0.05, 0.05, 6000, 4000); }
      else if (kind === 'hum') { const f = N[k || 0] / 2; tone(f, 1.4, 'triangle', 0.16); tone(f * 1.005, 1.4, 'sine', 0.1); tone(f * 1.5, 0.8, 'sine', 0.05, 0.1); }
      else if (kind === 'harp') [0, 1, 3, 2, 4].forEach((i, j) => { tone(N[i], 0.9, 'triangle', 0.06, j * 0.06); tone(N[i] * 2, 0.5, 'sine', 0.03, j * 0.06); });
      else if (kind === 'puff') { tone(150, 0.2, 'sine', 0.2, 0, 90); hiss(0.6, 0.16, 900, 300, 0.04); if (k < 3) tone(N[k], 0.6, 'sine', 0.09, 0.05); }
      else if (kind === 'servo') { tone(190, 0.3, 'sawtooth', 0.04, 0, 330); tone(330, 0.25, 'sawtooth', 0.04, 0.34, 170); hiss(0.07, 0.2, 1500, 600, 0.62); }
      else if (kind === 'valve') { hiss(0.5, 0.18, 3800, 1600, 0.12); tone(240, 0.08, 'square', 0.05); tone(300, 0.08, 'square', 0.05, 0.1); if (k < 3) tone(N[k], 0.5, 'triangle', 0.09, 0.2); }
      else if (kind === 'lamp') { hiss(0.12, 0.1, 2200, 4800); tone(660, 0.5, 'sine', 0.07, 0.06); tone(990, 0.4, 'sine', 0.04, 0.12); }
      else if (kind === 'slide') { hiss(0.5, 0.1, 5200, 2200); tone(1400, 0.35, 'sine', 0.03, 0.05, 900); }
      else if (kind === 'wind') hiss(0.7, 0.12, 500, 1500);
      else if (kind === 'open') [2, 4].forEach((i, j) => tone(N[i], 0.4, 'triangle', 0.1, j * 0.1));
      else if (kind === 'sparkle') [1, 3, 2, 4, 2].forEach((i, j) => tone(N[i] * 2, 0.5, 'sine', 0.07, j * 0.08));
    } catch (e) { /* no audio */ }
  }

  // ---------- what a click does: verb shown on hover, sound, particles, which wild creatures may hide there ----------
  const ACT = {
    tree: { v: LL('摇一摇', 'Shake'), s: 'leaf', a: 'shake', p: 'leaf', find: 'fly' }, boulder: { v: LL('敲一敲', 'Knock'), s: 'knock', a: 'jolt', p: 'chip', find: 'land', hits: 3 }, shroom: { v: LL('按一按', 'Press'), s: 'boing', a: 'squash', p: 'spore', find: 'land' },
    crystal: { v: LL('敲响它', 'Ring it'), s: 'note', a: 'ring', p: 'spark' }, vent: { v: LL('戳一下', 'Poke'), s: 'rumble', a: 'jolt', p: 'smoke', find: 'land', later: 1.1 }, clam: { v: LL('打开看看', 'Open'), s: 'open', a: 'squash', p: 'bubble' }, coral: { v: LL('碰一碰', 'Touch'), s: 'chime', a: 'shake', p: 'bubble' },
    chime: { v: LL('拨响风铃', 'Ring the chimes'), s: 'chime', a: 'ring', p: 'wind', find: 'fly' }, pylon: { v: LL('触碰导针', 'Touch the rod'), s: 'zap', a: 'ring', p: 'bolt' }, pillar: { v: LL('擦亮铭文', 'Polish the runes'), s: 'note', a: 'ring', p: 'spark' }, echo: { v: LL('喊一声', 'Shout'), s: 'note', a: 'ring', p: 'ring', find: 'land' },
    bloom: { v: LL('唤醒花苞', 'Wake the bud'), s: 'sparkle', a: 'ring', p: 'petal' }, puff: { v: LL('吹散云朵', 'Blow it away'), s: 'wind', a: 'part', p: 'puff', find: 'any' }, burrow: { v: LL('往里看看', 'Look inside'), s: 'leaf', a: 'jolt', p: 'chip' }, chest: { v: LL('打开宝箱', 'Open the chest'), s: 'open', a: 'squash', p: 'spark' },
    grass: { v: LL('拨开草丛', 'Part the grass'), s: 'leaf', a: 'shake', p: 'leaf', find: 'land' }, flower: { v: LL('拂过花丛', 'Brush the flowers'), s: 'leaf', a: 'shake', p: 'petal', find: 'land' }, cloud: { v: LL('拨开云絮', 'Part the clouds'), s: 'wind', a: 'shake', p: 'puff', find: 'any' }, pmush: { v: LL('拨开蘑菇', 'Part the mushrooms'), s: 'boing', a: 'shake', p: 'spore', find: 'land' },
    water: { v: LL('搅动水面', 'Stir the water'), s: 'plop', a: 'ripple', p: 'drop', find: 'swim' }, lava: { v: LL('丢块石子', 'Toss a pebble'), s: 'erupt', a: 'ripple', p: 'ember' }, plasma: { v: LL('搅动电浆', 'Stir the plasma'), s: 'zap', a: 'ripple', p: 'bolt', find: 'any' }, star: { v: LL('点亮星座', 'Light the stars'), s: 'sparkle', a: 'stars', p: 'spark', find: 'swim' }, gap: { v: LL('向下呼喊', 'Call down'), s: 'wind', a: 'ripple', p: 'puff' },
    icicle: { v: LL('敲响冰棱', 'Ring the icicle'), s: 'note', a: 'ring', p: 'spark' }, icecol: { v: LL('贴上去听听', 'Lean in and listen'), s: 'chime', a: 'ring', p: 'spark' }, post: { v: LL('踢一脚', 'Kick'), s: 'knock', a: 'shake', p: 'chip', find: 'land' }, gong: { v: LL('敲锣', 'Strike the gong'), s: 'gong', a: 'ring', p: 'ring' },
    ring: { v: LL('穿过石环', 'Go through'), s: 'wind', a: 'ring', p: 'ring', find: 'any' }, banner: { v: LL('抖开旗子', 'Shake it out'), s: 'wind', a: 'flap', p: 'wind' }, drum: { v: LL('擂一下', 'Drum'), s: 'drum', a: 'squash', p: 'ring', find: 'land' }, ice: { v: LL('滑过去', 'Slide across'), s: 'slide', a: 'none', p: 'spark' },
    sporecap: { v: LL('拍拍菌盖', 'Pat the cap'), s: 'puff', a: 'squash', p: 'spore', k: 2.2, find: 'any' }, jar: { v: LL('揭开坛盖', 'Lift the lid'), s: 'plop', a: 'jolt', p: 'bubble', find: 'land' }, port: { v: LL('擦擦舷窗', 'Wipe the porthole'), s: 'servo', a: 'none', p: 'spark' },
    arm: { v: LL('扳动机械臂', 'Pull the arm'), s: 'servo', a: 'none', p: 'chip', find: 'land' }, crate: { v: LL('撬撬货箱', 'Pry it open'), s: 'knock', a: 'jolt', p: 'chip', find: 'land', hits: 3 }, valve: { v: LL('拧开阀门', 'Turn the valve'), s: 'valve', a: 'none', p: 'smoke' },
    lamp: { v: LL('点灯', 'Light it'), s: 'lamp', a: 'none', p: 'spark' }, glass: { v: LL('敲敲玻璃树', 'Tap the glass'), s: 'glass', a: 'ring', p: 'spark', find: 'fly' }, harp: { v: LL('拨动风琴弦', 'Pluck the harp'), s: 'harp', a: 'none', p: 'wind', find: 'fly' },
    reso: { v: LL('敲响石头', 'Sound the stone'), s: 'hum', a: 'ring', p: 'ring' }, pipe: { v: LL('对着石管吹气', 'Blow into the pipe'), s: 'hum', a: 'none', p: 'wind', find: 'any' }, belt: { v: LL('踩上传送带', 'Step on'), s: 'servo', a: 'none', p: 'chip' }, slide: { v: LL('顺着流沙走', 'Ride the sand'), s: 'slide', a: 'none', p: 'wind' },
    rare: { v: LL('仔细瞧瞧', 'Look closer'), s: 'leaf', a: 'shake', p: 'leaf' },
  };
  const LIQACT = { water: 'water', tide: 'water', abyss: 'water', lava: 'lava', plasma: 'plasma', star: 'star', void: 'gap', sky: 'gap', storm: 'gap', ravine: 'gap', crevasse: 'gap', bog: 'water', ink: 'water', hatch: 'gap', sink: 'gap' };
  const HGT = { tree: [44, 112], boulder: [32, 40], shroom: [28, 62], crystal: [24, 58], vent: [32, 26], clam: [26, 28], coral: [28, 58], chime: [30, 78], pylon: [18, 84], pillar: [20, 92], echo: [22, 54], bloom: [20, 48], stump: [34, 42], burrow: [34, 38], nest: [28, 34], scrap: [36, 34], fissure: [32, 20], bush: [38, 38], puff: [40, 36], chest: [22, 32], icicle: [30, 70], icecol: [22, 112], post: [24, 78], gong: [32, 76], ring: [32, 78], banner: [18, 114], drum: [30, 64], sporecap: [38, 102], jar: [24, 44], port: [44, 102], arm: [34, 92], crate: [28, 44], valve: [26, 58], lamp: [16, 96], glass: [34, 104], harp: [32, 86], reso: [28, 46], pipe: [30, 100] };

  // ---------- build ----------
  const store = {}, order = [];
  function build(id, walk) {
    const L = LAY[id]; if (!L) return null;
    const P = palette(id), R = kit(hash(id));
    const T = { id, L, P, walk, ents: [], liq: [], rows: [], gateShut: () => !!(L.chest && !G.S.flags['nook_' + id]) };
    T.liq = (L.liq || []).map((l) => Object.assign({}, l, { poly: l.pts ? riverPts(l, R) : blobPts(l.x, l.y, l.rx, l.ry, R) }));
    (L.ent || []).forEach((e, i) => T.ents.push(Object.assign({ key: 'e' + i, k: e[0], act: e[0], x: e[1], y: e[2], s: e[3], seed: hash(id + i) }, e[4] || {})));
    T.rares = L.rare.map((r, i) => Object.assign({ key: 'r' + i, act: 'rare', s: 1, seed: hash(id + 'r' + i), i }, r, r.k === 'liq' ? { l: T.liq.find((l) => l.id === r.id) } : {}));
    T.rares.forEach((r) => { if (r.k !== 'liq') T.ents.push(r); });
    if (L.chest) T.chest = { key: 'chest', k: 'chest', act: 'chest', x: L.chest[0], y: L.chest[1], s: 1, seed: 5 };
    // static ground layer (transparent, drawn once over the backdrop)
    const [cv, c] = canvas(W, H);
    (L.patch || []).forEach((p) => paintPatchBase(c, p, P, R)); T.liq.forEach((l) => paintLiquid(c, l, P, R)); (L.root || []).forEach((q) => paintRoot(c, q, P, R)); (L.ledge || []).forEach((q) => paintLedge(c, q, P, R)); (L.bridge || []).forEach((b) => paintBridge(c, b, P, R)); if (L.isle) paintIsle(c, L.isle, P, R);
    T.ents.concat(T.chest || []).forEach((e) => { const h = HGT[e.k]; if (e.k !== 'puff') soft(c, e.x - 3, e.y + 3, h[0] * e.s * (e.k === 'tree' ? 0.85 : 1.15), 9 * e.s, '#05081a', 0.42); });
    T.ground = cv; (L.patch || []).forEach((p) => T.rows.push(...patchRows(p, P, R)));
    T.sprite = (k, e) => { const key = '_' + k; if (!e[key]) { const s = e.s, [a, x] = canvas(150 * s, 150 * s); x.translate(75 * s, 128 * s); x.scale(s, s); ART[k](x, kit(e.seed), P); e[key] = a; } return e[key]; };
    T.nav = buildNav(T, walk); T.rebuild = () => { T.nav = buildNav(T, walk); };
    // zones per feature id
    T.zones = {}; feats(L).forEach((f) => { T.zones[f.id] = f.z ? f.z.map((z) => ({ x: z[0], y: z[1], rx: z[2], ry: z[3] })) : f.zone ? [{ x: f.zone[0], y: f.zone[1], rx: f.zone[2], ry: f.zone[3] }] : f.rx ? [{ x: f.x, y: f.y + (T.liq.some((l) => l.id === f.id) ? 5 : 0), rx: f.rx * (T.liq.some((l) => l.id === f.id) ? 0.74 : 0.86), ry: f.ry * (T.liq.some((l) => l.id === f.id) ? 0.45 : 0.8) }] : f.pts ? f.pts.slice(1, -1).map((p) => ({ x: p[0], y: p[1], rx: f.w * 0.25, ry: 14 })) : []; });
    T.zonesOf = (sp) => habId(L, sp).flatMap((h) => T.zones[h] || []);
    T.gate = L.pads ? { x: (L.pads[0] + L.pads[2]) / 2, y: (L.pads[1] + L.pads[3]) / 2 } : L.ledge ? { x: L.ledge[0].ramp, y: L.ledge[0].y - 14 } : null; // where the nook opens
    T.flow = (x, y) => { const p = (L.patch || []).find((q) => q.flow && onPatch(q, x, y)); return p ? p.flow : null; }; // moving ground under (x, y): px/s
    T.spotOf = (sp) => T.rares[rareSpot(L, sp)];
    return T;
  }
  function get(id, walk) {
    if (!store[id]) { store[id] = build(id, walk); order.push(id); while (order.length > 4) delete store[order.shift()]; } else if (store[id]) store[id].rebuild();
    return store[id];
  }

  // which prop is under the pointer (standing things first, then water and plants)
  function hit(T, x, y) {
    let best = null, by = -1;
    for (const e of T.chest ? T.ents.concat(T.chest) : T.ents) { const h = HGT[e.k]; if (Math.abs(x - e.x) <= h[0] * e.s && y >= e.y - h[1] * e.s && y <= e.y + 10 && e.y > by) { best = e; by = e.y; } }
    if (best) return best;
    for (const q of (T.L.bridge || []).concat(T.L.pads && !T.gateShut() ? [T.L.pads] : [])) if (segDist(x, y, q, [q[2], q[3]]) < q[4] / 2) return null;
    if (T.L.isle && Math.hypot((x - T.L.isle[0]) / T.L.isle[2], (y - T.L.isle[1]) / T.L.isle[3]) < 1) return null;
    for (const l of T.liq) if (inPoly(l.poly, x, y)) { const r = T.rares.find((q) => q.l === l); return r || { key: 'l' + l.id, k: 'liq', act: LIQACT[l.t], x, y, s: 1, l }; }
    for (const p of T.L.patch || []) if (ACT[p.t === 'shroom' ? 'pmush' : p.t]) { if (onPatch(p, x, p.t === 'belt' ? y : y + 6)) return { key: 'p' + p.id, k: 'patch', act: p.t === 'shroom' ? 'pmush' : p.t, x, y, s: 1, p }; }
    return null;
  }

  // ---------- drawing (per frame) ----------
  // moving parts of the wave-two props; age = seconds since the last click, s = saved prop state
  const LIVE = {
    sporecap(c, T, e, t, age) { const q = (t * 0.22 + (e.seed % 89) / 89) % 1, k = age < 2.4 ? 1 : 0; for (let i = 0; i < (k ? 14 : 6); i++) { const f = k ? clamp(age / 2.4 - i * 0.01, 0, 1) : (q + i / 6) % 1, a = i * 2.4 + e.x; c.fillStyle = rgba(i % 3 ? T.P.spark : '#ffffff', (k ? 0.8 : 0.5) * Math.sin(f * Math.PI)); ell(c, Math.cos(a) * (14 + f * (k ? 56 : 22)), -62 - (k ? 34 : 0) * Math.sin(f * 2.4) + f * (k ? 60 : 46), 1.8, 1.8); c.fill(); } if (k) soft(c, 0, -66, 34 + age * 34, 20 + age * 18, T.P.spark, 0.4 * (1 - age / 2.4)); },
    jar(c, T, e, t) { for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3 + e.x * 0.07) % 1; c.strokeStyle = rgba(T.P.cry[1], 0.8 * (1 - q)); c.lineWidth = 1.2; ell(c, -4 + i * 4 + Math.sin(t * 2 + i) * 2, -40 - q * 16, 2 + q * 2, 2 + q * 2); c.stroke(); } },
    port(c, T, e, t, age) {
      c.save(); ell(c, 0, -56, 34, 34); c.clip(); c.fillStyle = lin(c, 0, -90, 0, -22, '#0a1030', '#1c2a5c'); c.fillRect(-36, -92, 72, 72); for (let i = 0; i < 26; i++) { const x = ((i * 37.7 + t * (1 + (i % 3))) % 76) - 38, y = -90 + ((i * 23.3) % 68); c.fillStyle = rgba('#ffffff', 0.4 + 0.5 * Math.abs(Math.sin(t + i))); ell(c, x, y, 0.7 + (i % 3) * 0.35, 0.7 + (i % 3) * 0.35); c.fill(); }
      c.fillStyle = lin(c, -20, -50, 26, 0, '#ffb070', '#a83a28', '#30101c'); ell(c, 10, -16, 34, 26); c.fill(); // the planet it circles
      if (age < 4) { const q = age / 4; for (let i = 0; i < 3; i++) { const f = clamp(q * 2.2 - i * 0.4, 0, 1); if (!f || f === 1) continue; const x = -40 + f * 84, y = -88 + i * 11 + f * 26; c.strokeStyle = lin(c, x - 24, y - 7, x, y, 'rgba(255,255,255,0)', '#fff6d8'); c.lineWidth = 2; c.beginPath(); c.moveTo(x - 24, y - 7.4); c.lineTo(x, y); c.stroke(); } }
      const w = age < 1.2 ? age / 1.2 : 1; c.fillStyle = `rgba(190,205,215,${age < 6 ? 0.22 * (1 - w) : 0.13})`; c.fillRect(-36, -92, 72, 72); c.fillStyle = 'rgba(255,255,255,0.12)'; poly(c, [[-26, -90], [-10, -90], [-32, -22], [-44, -22]]); c.fill(); c.restore();
    },
    arm(c, T, e, t, age) { // two links and a claw; a click makes it swing down, grab and return
      const q = age < 2 ? Math.sin((age / 2) * Math.PI) : 0, d = e.seed % 2 ? 1 : -1, a1 = -Math.PI / 2 + d * (0.28 + 0.1 * Math.sin(t * 0.6 + e.x) + q * 0.55), a2 = a1 + d * (1.25 + 0.12 * Math.sin(t * 0.9 + e.x) + q * 0.75), P = T.P;
      const x1 = Math.cos(a1) * 40, y1 = -20 + Math.sin(a1) * 40, x2 = x1 + Math.cos(a2) * 30, y2 = y1 + Math.sin(a2) * 30, bar = (x, y, X, Y, w, C) => { c.strokeStyle = '#20262f'; c.lineWidth = w + 2.6; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); c.strokeStyle = C; c.lineWidth = w; c.stroke(); };
      bar(0, -20, x1, y1, 9, P.flower[0]); bar(x1, y1, x2, y2, 6.5, P.rock[2]); const g = 0.5 - 0.42 * (q > 0.7 ? 1 : 0); for (const s of [-1, 1]) { const b = a2 + s * g; bar(x2, y2, x2 + Math.cos(b) * 13, y2 + Math.sin(b) * 13, 2.6, P.rock[2]); }
      for (const p of [[0, -20, 6.5], [x1, y1, 6]]) { c.fillStyle = '#20262f'; ell(c, p[0], p[1], p[2], p[2]); c.fill(); c.fillStyle = P.flower[2]; ell(c, p[0], p[1], p[2] * 0.42, p[2] * 0.42); c.fill(); }
    },
    valve(c, T, e, t, age) {
      c.save(); c.translate(0, -40); c.rotate(age < 1.2 ? age * 5.2 * (1.6 - age / 1.5) : 0); c.strokeStyle = '#6a1f16'; c.lineWidth = 6.5; ell(c, 0, 0, 15, 15); c.stroke(); c.strokeStyle = T.P.flower[3]; c.lineWidth = 4.5; c.stroke(); for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i * TAU / 4 + 0.4) * 14, Math.sin(i * TAU / 4 + 0.4) * 14); c.stroke(); } c.fillStyle = '#ffd9a0'; ell(c, 0, 0, 3.6, 3.6); c.fill(); c.restore();
      const n = e.note == null ? 0 : e.note + 1; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 9; soft(c, x, -7, 7, 7, T.P.spark, 0.7); c.fillStyle = age < 3 ? '#ffffff' : T.P.flower[2]; ell(c, x, -7, 3, 3); c.fill(); }
      if (age < 1.6) for (let i = 0; i < 4; i++) { const q = clamp(age / 1.6 - i * 0.08, 0, 1); c.fillStyle = `rgba(230,238,242,${0.5 * (1 - q)})`; ell(c, -26 - q * 26, -2 - q * 16 - i * 3, 4 + q * 12, 3 + q * 8); c.fill(); }
    },
    lamp(c, T, e, t, age, s) {
      if (!s.lit) { c.fillStyle = rgba(T.P.flower[0], 0.16 + 0.06 * Math.sin(t * 1.4 + e.x)); ell(c, 12, -76, 3, 4); c.fill(); return; }
      const k = clamp(age / 0.5, 0, 1) * (0.94 + 0.06 * Math.sin(t * 7 + e.x)); poly(c, [[6, -86], [18, -86], [20, -78], [16, -68], [8, -68], [4, -78]]); c.fillStyle = rgba('#fff0b4', 0.95 * k); c.fill(); c.save(); c.globalCompositeOperation = 'lighter'; soft(c, 12, -77, 62, 62, '#ffd98a', 0.62 * k); soft(c, 8, 4, 92, 26, '#ffcf7a', 0.5 * k); c.restore();
      for (let i = 0; i < 2; i++) { const a = t * 1.7 + i * 3; c.fillStyle = 'rgba(255,246,210,0.9)'; ell(c, 12 + Math.cos(a) * 15, -78 + Math.sin(a * 1.3) * 8, 1.5, 1.1); c.fill(); }
    },
    harp(c, T, e, t, age) { const P = T.P, amp = 0.5 + (age < 2.6 ? 5 * Math.exp(-1.8 * age) : 0); for (let i = 0; i < 7; i++) { const x0 = -26 + i * 6.4 + (i < 2 ? 1 : 0), y0 = [-34, -62, -75, -82, -84, -82, -64][i], x1 = -17 + i * 6, d = Math.sin(t * (age < 2.6 ? 34 : 2.4) + i * 1.3) * amp; c.strokeStyle = i % 2 ? P.flower[2] : '#fff8e6'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + d, (y0 + 2) / 2, x1, 3); c.stroke(); } },
    glass(c, T, e, t, age) { for (let i = 0; i < 4; i++) { const q = 0.5 + 0.5 * Math.sin(t * 1.3 + i * 1.9 + e.x), p = [[-24, -58], [25, -72], [-1, -96], [20, -52]][i]; star(c, p[0], p[1], 3 + 5 * q * (age < 2 ? 1.8 : 1), T.P.spark, 0.25 + 0.6 * q); } },
    pipe(c, T, e, t, age) { if (age < 2.2) [[-3, -100], [17, -74], [-19, -62]].forEach((p, i) => { const q = clamp(age / 2.2 - i * 0.1, 0, 1); if (!q) return; c.strokeStyle = rgba(T.P.spark, 0.85 * (1 - q)); c.lineWidth = 2; ell(c, p[0], p[1] - q * 24, 7 + q * 16, 2.5 + q * 5); c.stroke(); }); },
  };
  function drawFlow(ctx, T, p, t) { // the moving part of a belt or a sand slide
    const P = T.P, v = p.flow; ctx.save();
    if (p.t === 'belt') {
      const x = p.x - p.rx, y = p.y - p.ry, w = p.rx * 2, h = p.ry * 2, d = Math.sign(v[0]), off = ((t * v[0]) % 26 + 26) % 26; ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fillStyle = '#262c36'; ctx.fill(); ctx.clip();
      for (let k = -1; k * 26 < w + 26; k++) { const q = x + k * 26 + off; ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(q, y, 13, h); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(q, y); ctx.lineTo(q, y + h); ctx.stroke(); if (k % 3 === 0 || (k + 300) % 3 === 0) continue; }
      const o3 = ((t * v[0]) % 78 + 78) % 78; ctx.strokeStyle = rgba(P.flower[0], 0.85); ctx.lineWidth = 3.4; for (let k = -1; k * 78 < w + 78; k++) { const q = x + k * 78 + o3 + 20; ctx.beginPath(); ctx.moveTo(q - 5 * d, p.y - 8); ctx.lineTo(q + 4 * d, p.y); ctx.lineTo(q - 5 * d, p.y + 8); ctx.stroke(); }
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x, y, w, 3);
    } else {
      const L = Math.hypot(v[0], v[1]), ux = v[0] / L, uy = v[1] / L; ctx.lineWidth = 1.7;
      for (let i = 0; i < 26; i++) { const q = (t * L * 0.0042 + (i * 0.618) % 1) % 1, s = (((i * 0.377) % 1) - 0.5) * 1.7, X = (q - 0.5) * 1.9, hw = Math.sqrt(Math.max(0, 1 - s * s)); if (Math.abs(X) > hw) continue; const x = p.x + X * p.rx, y = p.y + s * p.ry + X * p.rx * uy / ux * 0.55; if (!onPatch(p, x, y)) continue; ctx.strokeStyle = rgba(i % 3 ? '#fff6e0' : dark(P.soil, 0.35), 0.75 * Math.sin(q * Math.PI)); ctx.beginPath(); ctx.moveTo(x - ux * 13, y - uy * 13); ctx.quadraticCurveTo(x, y - 2, x + ux * 9, y + uy * 9); ctx.stroke(); }
    }
    ctx.restore();
  }
  function drawPads(ctx, T, t) { // lily pads: dim shapes under water until the nook opens
    const q = T.L.pads, up = !T.gateShut(), n = 4, P = T.P; if (T._pads == null) T._pads = up ? -99 : null; if (up && T._pads == null) T._pads = t; const k = up ? clamp((t - T._pads) / 1.2, 0, 1) : 0;
    for (let i = 0; i < n; i++) { const f = (i + 0.35) / n, x = q[0] + (q[2] - q[0]) * f, y = q[1] + (q[3] - q[1]) * f + Math.sin(t * 1.5 + i) * 1.2 + (1 - k) * 5; ctx.save(); ctx.globalAlpha = 0.28 + 0.72 * k; ctx.fillStyle = 'rgba(8,30,24,0.5)'; ell(ctx, x + 1, y + 4, 21, 8.5); ctx.fill(); ctx.fillStyle = k ? lin(ctx, x - 20, y, x + 20, y, P.grass[2], P.grass[1]) : '#2d5a3a'; ctx.beginPath(); ctx.moveTo(x, y); ctx.ellipse(x, y, 21, 8.5, 0, 0.5 + i, 0.5 + i + TAU - 0.42); ctx.closePath(); ctx.fill(); ctx.strokeStyle = rgba(P.grass[3], 0.7 * (0.3 + k)); ctx.lineWidth = 1.4; ctx.stroke(); if (k && i === 1) { ctx.fillStyle = P.flower[0]; for (let j = -1; j < 2; j++) { ell(ctx, x + 9 + j * 3, y - 4, 2.4, 5, j * 0.6); ctx.fill(); } } ctx.restore(); }
  }
  // A = live reactions {key: startTime}; S = prop states {key: {at, broken}}
  function drawEnt(ctx, T, e, t, A, S, o) {
    const age = A[e.key] == null ? 99 : t - A[e.key], mode = ACT[e.act].a, fade = Math.exp(-3 * age), s = S[e.key] || {};
    const open = e.k === 'chest' && G.S.flags['nook_chest_' + T.id], broken = e.k === 'boulder' && s.broken > t;
    ctx.save(); ctx.translate(e.x, e.y);
    if (age < 3) {
      if (mode === 'shake') ctx.rotate(Math.sin(age * 26) * 0.09 * fade); else if (mode === 'jolt') ctx.translate(Math.sin(age * 60) * 3.5 * fade, 0); else if (mode === 'squash') { const q = Math.sin(age * 16) * 0.26 * Math.exp(-4 * age); ctx.scale(1 + q, 1 - q); }
    }
    if (o && o.tell && e.act === 'rare') { const q = t % 2.6; if (q < 0.7) ctx.rotate(Math.sin(q * 34) * 0.045); }
    if (e.k === 'tree' || e.k === 'bush') ctx.transform(1, 0, Math.sin(t * 1.1 + e.x) * 0.012, 1, 0, 0);
    const im = T.sprite(broken ? 'rubble' : open ? 'chestOpen' : e.k, e), z = e.s;
    if (e.k === 'puff') { const k = age < 9 ? clamp(age < 1 ? age : (9 - age), 0, 1) : 0; ctx.translate(Math.sin(t * 0.7 + e.x) * 4, Math.sin(t * 1.3 + e.x) * 2); ctx.globalAlpha *= 0.93 * (1 - k * 0.85); for (const d of k ? [-1, 1] : [0]) { ctx.save(); ctx.globalAlpha *= d ? 0.75 : 1; ctx.translate(d * k * 34, 0); ctx.drawImage(im, -75 * z, -128 * z); ctx.restore(); } }
    else ctx.drawImage(im, -75 * z, -128 * z);
    // moving parts
    ctx.scale(z, z);
    if (e.k === 'chime') { const amp = 0.05 + 0.5 * fade * (age < 3 ? 1 : 0); for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(-15 + i * 7.5, -67); ctx.rotate(Math.sin(t * (age < 3 ? 11 : 1.6) + i) * amp); ctx.fillStyle = i % 2 ? '#ffe9a8' : '#cfeef4'; ctx.beginPath(); ctx.roundRect(-2, 6, 4, 19 + (i % 3) * 6, 2); ctx.fill(); ctx.restore(); } }
    if (e.k === 'banner') { const C = T.P.flower, wind = age < 3 ? 1 + 2.2 * fade : 1, w = (y) => Math.sin(t * 2.2 * (wind > 1.2 ? 2 : 1) + y * 0.07 + e.x) * (y / 62) * 7 * wind; ctx.fillStyle = e.seed % 2 ? C[0] : C[3]; ctx.beginPath(); ctx.moveTo(3, -105); ctx.lineTo(25, -105); for (let y = 0; y <= 62; y += 8) ctx.lineTo(25 + w(y), -105 + y); ctx.lineTo(14 + w(62), -53); for (let y = 62; y >= 0; y -= 8) ctx.lineTo(3 + w(y), -105 + y); ctx.closePath(); ctx.fill(); ctx.strokeStyle = C[2]; ctx.lineWidth = 2; ell(ctx, 14 + w(24), -82, 5.5, 6.5); ctx.stroke(); }
    if (e.k === 'bloom') { const k = age < 6 ? clamp(age < 0.6 ? age / 0.6 : 6 - age, 0, 1) : 0; if (k) soft(ctx, 0, -32, 40, 40, T.P.spark, 0.55 * k); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * (0.13 + 0.42 * k); ctx.save(); ctx.translate(0, -26); ctx.rotate(a + Math.PI / 2); ctx.fillStyle = i % 2 ? T.P.flower[0] : lite(T.P.flower[0], 0.35); ell(ctx, 0, -9, 4.6, 11); ctx.fill(); ctx.restore(); } if (k) { ctx.fillStyle = T.P.spark; ell(ctx, 0, -27, 4 * k + 1, 4 * k + 1); ctx.fill(); } }
    if (e.k === 'vent') { for (let i = 0; i < 3; i++) { const q = (t * 0.33 + i / 3 + e.x * 0.1) % 1; ctx.fillStyle = `rgba(235,215,215,${0.2 * (1 - q)})`; ell(ctx, Math.sin(t + i * 2) * 5 * q, -20 - q * 34, 5 + q * 11, 4 + q * 8); ctx.fill(); } }
    if (e.k === 'pylon' && (age < 0.6 || (t * 0.4 + e.x * 0.013) % 1 < 0.05)) { ctx.strokeStyle = '#fffbd0'; ctx.lineWidth = 2; for (let k = 0; k < (age < 0.6 ? 4 : 1); k++) { ctx.beginPath(); ctx.moveTo(0, -75); let x = 0, y = -75; for (let i = 0; i < 4; i++) { x += G.rand(-13, 13); y -= G.rand(-7, 10); ctx.lineTo(x, y); } ctx.stroke(); } }
    if (LIVE[e.k]) LIVE[e.k](ctx, T, e, t, age, s);
    if (mode === 'ring' && age < 1.4) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; soft(ctx, 0, -28, 46, 46, T.P.spark, 0.65 * (1 - age / 1.4)); ctx.restore(); ctx.strokeStyle = rgba(T.P.spark, 0.9 * (1 - age / 1.4)); ctx.lineWidth = 2; ell(ctx, 0, -26, 16 + age * 46, 10 + age * 28); ctx.stroke(); }
    if (e.k === 'crystal') { const q = 0.5 + 0.5 * Math.sin(t * 1.8 + e.x); star(ctx, -2, -46, 4 + q * 3, '#ffffff', 0.35 + 0.5 * q); }
    if (e.act === 'rare' && o && o.tell) { // eyes blinking in the dark
      if (e.k === 'stump' || e.k === 'burrow' || e.k === 'scrap') { const b = t % 3.4 < 0.16 ? 0.15 : 1, q = [e.k === 'scrap' ? -7 : 0, e.k === 'scrap' ? 0 : -9]; ctx.fillStyle = '#ffe27a'; for (const d of [-4.5, 4.5]) { ell(ctx, q[0] + d, q[1], 2.3, 2.7 * b); ctx.fill(); } }
      const q = (t * 0.55) % 1; star(ctx, 15, -34 - q * 10, 8 * Math.sin(q * Math.PI), '#fff6b8');
    } else if (!(s.at > t) && e.act !== 'rare' && !broken && !open) { const q = (t * 0.16 + (e.seed % 97) / 97) % 1; if (q < 0.08) star(ctx, 8, -HGT[e.k][1] * 0.72, 7 * Math.sin((q / 0.08) * Math.PI), '#ffffff', 0.9); }
    if (o && o.hover) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; soft(ctx, 0, -HGT[e.k][1] * 0.45, HGT[e.k][0] * 1.3, HGT[e.k][1] * 0.75, '#fff0b8', 0.28); ctx.restore(); }
    ctx.restore();
  }
  function drawRow(ctx, T, r, t, A) {
    const age = A['p' + r.p.id] == null ? 99 : t - A['p' + r.p.id], sh = r.p.t === 'cloud' ? 0 : Math.sin(t * 1.4 + r.y * 0.3) * 0.05 + (age < 2 ? Math.sin(age * 24 + r.y) * 0.3 * Math.exp(-2.6 * age) : 0);
    ctx.save(); ctx.translate(r.x + (r.p.t === 'cloud' ? Math.sin(t * 0.5 + r.y) * 4 : 0), r.y); ctx.transform(1, 0, sh, 1, 0, 0); ctx.drawImage(r.cv, 0, -r.dy); ctx.restore();
  }
  function drawGround(ctx, T, t, A) {
    ctx.drawImage(T.ground, 0, 0);
    for (const p of T.L.patch || []) if (p.flow) drawFlow(ctx, T, p, t);
    if (T.L.pads) drawPads(ctx, T, t);
    for (const l of T.liq) {
      const S = LIQ[l.t], n = l.pts ? 7 : Math.max(3, Math.round(l.rx / 26)), zs = l.pts ? l.pts : null;
      ctx.lineWidth = 1.6; if (l.t === 'ravine' || l.t === 'hatch') continue;
      for (let i = 0; i < n; i++) { // travelling glints
        const q = (t * (l.t === 'lava' ? 0.14 : 0.22) + i * 0.37) % 1; let x, y;
        if (zs) { const k = q * (zs.length - 1), j = Math.min(zs.length - 2, Math.floor(k)), f = k - j; x = zs[j][0] + (zs[j + 1][0] - zs[j][0]) * f + Math.sin(i * 5) * l.w * 0.2; y = zs[j][1] + (zs[j + 1][1] - zs[j][1]) * f + 4; if (y < 322) continue; }
        else { const a = i * 2.4; x = l.x + Math.cos(a) * l.rx * 0.62 + (q - 0.5) * 22; y = l.y + 5 + Math.sin(a) * l.ry * 0.5; }
        ctx.strokeStyle = rgba(S.light, 0.7 * Math.sin(q * Math.PI)); ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.quadraticCurveTo(x, y - 2.5, x + 9, y); ctx.stroke();
      }
      const age = A['l' + l.id] == null ? 99 : t - A['l' + l.id];
      if (l.t === 'star' && age < 5) { const k = Math.min(1, age * 1.5, 5 - age), pts = [[-0.7, 0.1], [-0.42, -0.4], [-0.1, 0], [0.18, -0.45], [0.45, 0.05], [0.72, -0.25]].map((p) => [l.x + p[0] * l.rx * 0.9, l.y + 6 + p[1] * l.ry * 0.9]); ctx.strokeStyle = `rgba(255,240,180,${0.75 * k})`; ctx.lineWidth = 1.6; ctx.beginPath(); pts.forEach((p, i) => { if (i / 6 < age * 1.2) ctx.lineTo(p[0], p[1]); }); ctx.stroke(); pts.forEach((p, i) => { if (i / 6 < age * 1.2) star(ctx, p[0], p[1], 9, '#fff6c8', k); }); }
    }
  }
  function drawTellLiq(ctx, r, t) { // something circling below the surface
    const l = r.l, a = t * 0.9; ctx.save(); ctx.fillStyle = 'rgba(2,4,20,0.5)'; ell(ctx, l.x + Math.cos(a) * l.rx * 0.4, l.y + 6 + Math.sin(a) * l.ry * 0.25, 13, 4.2, Math.cos(a) * 0.3); ctx.fill();
    for (let i = 0; i < 2; i++) { const q = (t * 0.5 + i / 2) % 1; ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - q)})`; ctx.lineWidth = 1.8; ell(ctx, l.x, l.y + 5, 5 + q * l.rx * 0.6, 2 + q * l.ry * 0.55); ctx.stroke(); }
    const q = (t * 0.55) % 1; star(ctx, l.x + 14, l.y - 4 - q * 12, 9 * Math.sin(q * Math.PI), '#fff6b8'); ctx.restore();
  }
  function drawGate(ctx, T, t) {
    const q = (T.L.ledge || []).find((l) => l.gate); if (!q || !T.gateShut()) return;
    ctx.save(); ctx.translate(q.ramp, q.y + 24); const C = T.P.cry; ctx.globalAlpha = 0.95; if (!T._gate) { const [cv, c] = canvas(80, 80); c.translate(40, 70); if (T.P.tech) { c.fillStyle = lin(c, 0, -50, 0, 0, T.P.rock[2], T.P.rock[1], T.P.rock[0]); c.fillRect(-27, -52, 54, 54); c.strokeStyle = '#20262f'; c.lineWidth = 2; for (let y = -46; y < 0; y += 7) { c.beginPath(); c.moveTo(-27, y); c.lineTo(27, y); c.stroke(); } c.strokeRect(-27, -52, 54, 54); for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#20262f' : T.P.flower[0]; c.fillRect(-27 + i * 10.8, -6, 10.8, 6); } } else if (T.P.tree === 'bottle') { [[-20, 34], [-9, 48], [2, 40], [12, 54], [22, 32]].forEach(([x, h]) => { c.fillStyle = lin(c, x - 6, 0, x + 6, 0, T.P.rock[2], T.P.rock[1], T.P.rock[0]); c.fillRect(x - 6, -h, 12, h + 2); c.fillStyle = '#4a2434'; ell(c, x, -h, 6, 2.6); c.fill(); c.strokeStyle = T.P.rock[2]; c.lineWidth = 1.2; c.stroke(); }); } else [[-20, 30], [-10, 42], [0, 50], [10, 42], [20, 30]].forEach((p) => shard(c, p[0], 0, 6, p[1], p[0] * 0.15, C)); T._gate = cv; } ctx.drawImage(T._gate, -40, -70);
    ctx.globalCompositeOperation = 'lighter'; soft(ctx, 0, -20, 36, 32, C[1], 0.22 + 0.12 * Math.sin(t * 2)); ctx.restore();
  }

  // ---------- particles ----------
  const PART = { leaf: [10, (P) => P.leaf, 26, 60], chip: [8, (P) => P.rock, 220, -70], spore: [14, (P) => [P.spark, P.cap[1], '#ffffff'], -14, -34], spark: [10, (P) => [P.spark, '#ffffff', P.cry[1]], 0, -36], smoke: [8, () => ['#d8c8c8', '#a89898'], -30, -30], bubble: [12, () => ['#d8fbff', '#9fe8f4'], -40, -30], wind: [9, () => ['#ffffff', '#d8f4ff'], -4, -8], bolt: [12, () => ['#fff7b0', '#bfe0ff'], 60, -50], ring: [6, (P) => [P.spark], 0, -20], petal: [14, (P) => P.flower, 26, -36], puff: [12, () => ['#ffffff', '#dfe6ff'], -8, -8], drop: [12, () => ['#d8fbff', '#7fd8f0'], 260, -130], ember: [14, () => ['#ffd76a', '#ff7a2c'], 200, -140] };
  function burst(list, kind, x, y, P, k) {
    const q = PART[kind], cols = q[1](P), n = Math.round(q[0] * (k || 1));
    for (let i = 0; i < n; i++) list.push({ k: kind, x: x + G.rand(-20, 20) * (k > 1.5 ? 0.6 : 1), y: y + G.rand(-14, 6), vx: G.rand(-46, 46), vy: q[3] * G.rand(0.5, 1.3) * (k > 1.5 ? 1.7 : 1), g: q[2], c: G.pick(cols), t: 0, d: G.rand(0.8, 1.7), r: G.rand(2, 4.2), a: G.rand(0, 6) });
    if (list.length > 220) list.splice(0, list.length - 220);
  }
  function stepParts(list, dt) { for (let i = list.length - 1; i >= 0; i--) { const p = list[i]; p.t += dt; if (p.t > p.d) { list.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt + (p.k === 'leaf' || p.k === 'petal' ? Math.sin(p.t * 6 + p.a) * 0.9 : 0); p.y += p.vy * dt; p.vx *= 1 - dt; } }
  function drawParts(ctx, list) {
    for (const p of list) { const f = 1 - p.t / p.d; ctx.globalAlpha = Math.min(1, f * 1.8); ctx.fillStyle = p.c; if (p.k === 'spark' || p.k === 'ring' || p.k === 'bolt') star(ctx, p.x, p.y, p.r * 1.8, p.c); else { const r = p.k === 'smoke' || p.k === 'puff' ? p.r * (1.5 + p.t * 3) : p.r; if (p.k === 'smoke' || p.k === 'puff') ctx.globalAlpha *= 0.55; ell(ctx, p.x, p.y, r, p.k === 'leaf' || p.k === 'petal' ? r * 0.5 : r, p.a + p.t * 3); ctx.fill(); } }
    ctx.globalAlpha = 1;
  }

  G.terrain = { LAY, get, hit, drawEnt, drawRow, drawGround, drawTellLiq, drawGate, burst, stepParts, drawParts, snd, star, soft, ACT, HGT, FLY, isSwim: (sp) => SWIM.test(sp), line };
})();
