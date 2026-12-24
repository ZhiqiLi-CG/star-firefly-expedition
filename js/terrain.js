// 星萤远征 terrain: what stands on the walkable ground of every area. Loaded after planets.js and the scene art, before scene_world.js.
//   G.terrain.get(areaId) → live terrain object {def, props, rare, nav, ground canvas, sprites(...)}; scene_world.js drives it.
// Layout data (LAY below), all in 960x600 scene coordinates:
//   liq    pools {id,t,x,y,rx,ry,n} and rivers {id,t,pts,w,n,z:[[x,y,rx,ry]...]} — cannot be walked, swimmers live in them
//   bridge [x0,y0,x1,y1,width]  carves a passage over liquids        ledge {id,x0,x1,y,ramp,gate}  raised shelf with one ramp
//   patch  {id,t,x,y,rx,ry,n}   grass / flower / shroom / pebble / sand / cloud, walkable habitat       air {id,x,y,rx,ry,n}
//   ent    [kind,x,y,scale,{note,…}]   standing things; every one reacts to a click     block [x0,y0,x1,y1]  painted rocks of the backdrop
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
  };
  const TINT = { verda_2: ['#0f5c48', 0.24], verda_3: ['#2c2a66', 0.4], marea_2: ['#c0586c', 0.2], marea_3: ['#1c2c78', 0.45], pyra_2: ['#3a3050', 0.18], pyra_3: ['#3a2048', 0.25], volta_2: ['#2c3c80', 0.2], volta_3: ['#2a2470', 0.25], terron_2: ['#6a3a5c', 0.22], terron_3: ['#3a2a68', 0.42], aeris_2: ['#b86a5c', 0.22], aeris_3: ['#28387c', 0.45] };
  const LIQ = {
    water: { deep: '#1f7f96', mid: '#3fb7c0', light: '#c8fff2', lip: 7 }, tide: { deep: '#1a6fae', mid: '#38b4d2', light: '#dcfffb', lip: 6 }, abyss: { deep: '#07123f', mid: '#1d4a9c', light: '#7fe6ff', lip: 12, glow: '#3fb0ff' },
    lava: { deep: '#c4380f', mid: '#ff8a28', light: '#fff0a0', lip: 7, glow: '#ff7a2c' }, plasma: { deep: '#3a2c9c', mid: '#6f7cf4', light: '#fdf6b8', lip: 5, glow: '#8f9cff' },
    sky: { deep: '#5f9fd8', mid: '#a9d6f4', light: '#ffffff', lip: 20, puffs: 1 }, storm: { deep: '#1c1c50', mid: '#5a5ea8', light: '#c8d0ff', lip: 20, puffs: 1 }, ravine: { deep: '#1c0f1c', mid: '#5c3030', light: '#d99a6a', lip: 24 },
    star: { deep: '#141a5c', mid: '#3d55cc', light: '#c8f4ff', lip: 5, glow: '#6f9cff', stars: 1 }, void: { deep: '#05020f', mid: '#2a1258', light: '#d0a4ff', lip: 14, glow: '#8a4cf0', stars: 1 },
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
      liq: [{ id: 'r', t: 'water', n: '小溪', pts: [[650, 314], [612, 375], [578, 446], [604, 525], [592, 606]], w: 56, fall: 1 }], bridge: [[528, 446, 634, 446, 46]],
      patch: [{ id: 'f', t: 'flower', n: '花海', x: 205, y: 515, rx: 108, ry: 34 }, { id: 'g', t: 'grass', n: '高草丛', x: 790, y: 518, rx: 100, ry: 34 }], air: [{ id: 'a', n: '树梢', x: 500, y: 352, rx: 90, ry: 18 }],
      ent: [['tree', 480, 352, 1], ['tree', 745, 352, 0.85], ['boulder', 415, 470, 1], ['shroom', 680, 470, 0.85], ['burrow', 385, 556, 1, { shy: 'plain_1' }]],
      hab: { plain_1: 'f', plain_2: 'a', moss_1: 'g' }, rare: [{ k: 'stump', x: 76, y: 392, n: '空心树桩' }],
    },
    verda_2: {
      liq: [{ id: 'p', t: 'water', n: '林间泉', x: 425, y: 508, rx: 118, ry: 34, lily: 1 }], ledge: [{ id: 'l', x0: 572, x1: 770, y: 376, ramp: 606, gate: 1 }],
      patch: [{ id: 'm', t: 'shroom', n: '蘑菇圈', x: 195, y: 528, rx: 88, ry: 32 }, { id: 'g', t: 'grass', n: '蕨草丛', x: 795, y: 505, rx: 100, ry: 36 }, { id: 'f', t: 'flower', n: '苔花坪', x: 372, y: 408, rx: 74, ry: 22 }],
      air: [{ id: 'a', n: '倒木旁的空中', x: 420, y: 356, rx: 110, ry: 16 }],
      ent: [['shroom', 515, 428, 1.25, { note: 0 }], ['shroom', 640, 462, 0.95, { note: 1 }], ['shroom', 262, 446, 0.7, { note: 2 }], ['boulder', 600, 556, 0.9], ['bloom', 130, 392, 1]],
      hab: { moss_1: 'g', moss_2: 'm', plain_1: 'f', plain_2: 'a' }, rare: [{ k: 'bush', x: 330, y: 348, n: '荆棘丛' }], chest: [728, 350],
    },
    verda_3: {
      liq: [{ id: 'p', t: 'water', n: '月泉', x: 232, y: 532, rx: 88, ry: 28, lily: 1 }], root: [{ pts: [[322, 316], [350, 362], [318, 408], [338, 446]], w: 24 }, { pts: [[520, 606], [480, 560], [508, 520], [486, 486]], w: 24 }],
      patch: [{ id: 'm', t: 'shroom', n: '荧光蘑菇圈', x: 436, y: 390, rx: 72, ry: 28 }, { id: 'g', t: 'grass', n: '夜蕨丛', x: 790, y: 542, rx: 105, ry: 25 }],
      ent: [['tree', 160, 366, 0.95], ['bloom', 412, 476, 1], ['shroom', 392, 552, 1], ['crystal', 900, 440, 0.9], ['boulder', 150, 480, 0.7]],
      hab: { moss_1: 'g', moss_2: 'm' }, rare: [{ k: 'stump', x: 600, y: 552, n: '古树空根' }],
    },
    // 澜海星: tidal bay / lagoon reef with a coral shelf / night beach cut by a trench
    marea_1: {
      liq: [{ id: 'b', t: 'tide', n: '落潮湾', x: 590, y: 584, rx: 185, ry: 66, z: [[590, 556, 130, 18]] }],
      patch: [{ id: 'g', t: 'grass', n: '沙丘草', x: 790, y: 455, rx: 92, ry: 28 }, { id: 's', t: 'sand', n: '潮痕沙地', x: 430, y: 455, rx: 120, ry: 26 }],
      ent: [['tree', 330, 372, 1], ['tree', 700, 372, 0.85], ['clam', 345, 540, 1], ['coral', 210, 408, 1], ['boulder', 560, 424, 1], ['burrow', 860, 530, 0.9, { shy: 'plain_1' }]],
      hab: { tide_1: 'b', tide_2: 'b', plain_1: 'g' }, rare: [{ k: 'nest', x: 545, y: 348, n: '浮木鸟巢' }],
    },
    marea_2: {
      liq: [{ id: 'c', t: 'tide', n: '退潮池', x: 235, y: 372, rx: 106, ry: 27 }, { id: 'b', t: 'tide', n: '珊瑚泻湖', x: 420, y: 522, rx: 160, ry: 40 }, { id: 'h', t: 'abyss', n: '蓝洞', x: 700, y: 474, rx: 52, ry: 17 }],
      ledge: [{ id: 'l', x0: 610, x1: 830, y: 388, ramp: 646, gate: 1 }], patch: [{ id: 'f', t: 'flower', n: '海葵丛', x: 735, y: 545, rx: 82, ry: 22 }],
      ent: [['coral', 410, 428, 1.25, { note: 0 }], ['coral', 566, 462, 0.95, { note: 1 }], ['coral', 268, 448, 0.7, { note: 2 }], ['clam', 184, 520, 1], ['boulder', 505, 396, 0.8]],
      hab: { tide_1: 'b', tide_2: 'c' }, rare: [{ k: 'liq', id: 'h', x: 700, y: 474, n: '蓝洞' }], chest: [790, 360],
    },
    marea_3: {
      liq: [{ id: 'r', t: 'abyss', n: '深海裂沟', pts: [[335, 314], [356, 385], [318, 460], [336, 535], [318, 606]], w: 82, z: [[347, 372, 20, 30], [331, 545, 20, 26]] }, { id: 'p', t: 'tide', n: '荧光潮池', x: 590, y: 556, rx: 112, ry: 26 }, { id: 'h', t: 'abyss', n: '月影洞', x: 128, y: 530, rx: 50, ry: 16 }],
      bridge: [[262, 455, 384, 455, 46]], patch: [{ id: 's', t: 'pebble', n: '贝壳滩', x: 180, y: 365, rx: 70, ry: 22 }],
      ent: [['crystal', 218, 418, 0.9], ['coral', 455, 408, 1.1], ['clam', 428, 556, 1], ['bloom', 236, 545, 0.9], ['boulder', 555, 352, 0.9]],
      hab: { tide_1: 'p', tide_2: 'r' }, rare: [{ k: 'liq', id: 'h', x: 128, y: 530, n: '月影洞' }],
    },
    // 炽岩星: camp with vent field / lava river with two crossings and a basalt shelf / crater with a lava moat
    pyra_1: {
      patch: [{ id: 'e', t: 'grass', n: '余烬草地', x: 250, y: 530, rx: 112, ry: 32 }, { id: 'v', t: 'pebble', n: '喷口群', x: 690, y: 486, rx: 118, ry: 44 }, { id: 's', t: 'sand', n: '温热灰沙', x: 500, y: 545, rx: 80, ry: 22 }],
      ent: [['vent', 640, 470, 0.9], ['vent', 735, 508, 1.1], ['vent', 724, 446, 0.75], ['tree', 470, 372, 1], ['tree', 205, 388, 0.85], ['boulder', 395, 455, 1], ['burrow', 590, 408, 0.9, { shy: 'plain_1' }]],
      hab: { flame_1: 'e', flame_2: 'v', plain_1: 's' }, rare: [{ k: 'nest', x: 620, y: 345, n: '暖石鸟巢' }],
    },
    pyra_2: {
      liq: [{ id: 'r', t: 'lava', n: '熔岩河', pts: [[968, 420], [860, 402], [740, 414], [610, 434], [490, 470], [400, 530], [352, 606]], w: 50 }], bridge: [[640, 388, 652, 474, 48], [812, 364, 812, 450, 48]],
      ledge: [{ id: 'l', x0: 372, x1: 552, y: 376, ramp: 404, gate: 1 }],
      patch: [{ id: 'e', t: 'grass', n: '熔渣草地', x: 205, y: 528, rx: 100, ry: 32 }, { id: 'v', t: 'pebble', n: '河畔喷口', x: 640, y: 534, rx: 108, ry: 28 }],
      ent: [['crystal', 306, 432, 1.25, { note: 0 }], ['crystal', 552, 520, 0.95, { note: 1 }], ['crystal', 760, 508, 0.7, { note: 2 }], ['vent', 612, 545, 0.9], ['vent', 698, 536, 1], ['boulder', 170, 440, 0.9]],
      hab: { flame_1: 'e', flame_2a: 'v' }, rare: [{ k: 'fissure', x: 884, y: 352, n: '熔岩裂隙', sp: ['flame_2'] }, { k: 'nest', x: 598, y: 348, n: '热流岩巢', sp: ['flame_3'] }], chest: [512, 350],
    },
    pyra_3: {
      liq: [{ id: 'r', t: 'lava', n: '熔岩护河', pts: [[556, 314], [512, 380], [506, 450], [545, 530], [640, 566], [770, 578], [860, 610]], w: 46 }, { id: 'h', t: 'water', n: '温泉眼', x: 296, y: 352, rx: 46, ry: 14 }], bridge: [[466, 447, 552, 447, 48]],
      patch: [{ id: 'e', t: 'grass', n: '炎心草地', x: 205, y: 530, rx: 104, ry: 32 }, { id: 'v', t: 'pebble', n: '火山喷口', x: 398, y: 528, rx: 82, ry: 32 }],
      ent: [['vent', 372, 520, 1], ['vent', 436, 548, 0.85], ['crystal', 410, 410, 1], ['boulder', 250, 446, 0.9], ['crystal', 900, 470, 0.9], ['tree', 70, 440, 0.85]],
      hab: { flame_1: 'e', flame_2: 'v' }, rare: [{ k: 'nest', x: 890, y: 354, n: '余烬高巢', sp: ['flame_3'] }, { k: 'bush', x: 430, y: 346, n: '耐热蕨丛', sp: ['moss_1'] }, { k: 'liq', id: 'h', x: 296, y: 352, n: '温泉眼', sp: ['tide_1'] }],
    },
    // 霆云星: harbour of lightning rods / cloud corridor split by a storm gap / tower top
    volta_1: {
      liq: [{ id: 'p', t: 'plasma', n: '电浆洼', x: 470, y: 538, rx: 118, ry: 29 }],
      patch: [{ id: 'y', t: 'pebble', n: '避雷针阵', x: 330, y: 396, rx: 116, ry: 32 }, { id: 'g', t: 'grass', n: '静电苇丛', x: 730, y: 522, rx: 98, ry: 32 }],
      ent: [['pylon', 252, 392, 0.9], ['pylon', 332, 376, 1.05], ['pylon', 414, 400, 0.9], ['boulder', 625, 432, 1], ['puff', 856, 552, 1], ['chime', 545, 392, 1]],
      hab: { bolt_1: 'y', bolt_2: 'p', plain_1: 'g' }, rare: [{ k: 'nest', x: 778, y: 350, n: '铜塔鸟巢' }],
    },
    volta_2: {
      liq: [{ id: 'r', t: 'storm', n: '云隙', pts: [[470, 314], [440, 390], [472, 470], [446, 606]], w: 78 }], bridge: [[404, 455, 524, 455, 46]], ledge: [{ id: 'l', x0: 128, x1: 340, y: 386, ramp: 304, gate: 1 }],
      patch: [{ id: 'c', t: 'cloud', n: '积云甲板', x: 255, y: 532, rx: 122, ry: 32 }, { id: 'y', t: 'pebble', n: '积云针林', x: 700, y: 406, rx: 100, ry: 34 }],
      ent: [['pylon', 640, 400, 1.2, { note: 0 }], ['pylon', 742, 376, 0.95, { note: 1 }], ['pylon', 700, 446, 0.7, { note: 2 }], ['crystal', 548, 552, 1], ['puff', 860, 466, 1], ['boulder', 396, 548, 0.7]],
      hab: { bolt_1: 'y', bolt_2: 'c' }, rare: [{ k: 'scrap', x: 760, y: 548, n: '磁铁废堆' }], chest: [172, 356],
    },
    volta_3: {
      liq: [{ id: 'p', t: 'plasma', n: '雷池', x: 300, y: 540, rx: 120, ry: 27 }, { id: 'h', t: 'water', n: '雨水洼', x: 872, y: 556, rx: 46, ry: 13 }],
      patch: [{ id: 'y', t: 'pebble', n: '塔基避雷阵', x: 365, y: 372, rx: 104, ry: 32 }, { id: 'c', t: 'cloud', n: '低垂云絮', x: 560, y: 556, rx: 72, ry: 18 }],
      ent: [['pylon', 292, 366, 0.95], ['pylon', 372, 350, 1.1], ['pylon', 448, 380, 0.95], ['chime', 210, 470, 1], ['boulder', 470, 498, 0.9], ['puff', 720, 555, 0.9]],
      hab: { bolt_1: 'y', bolt_2: 'p' }, rare: [{ k: 'scrap', x: 170, y: 368, n: '磁暴残骸', sp: ['bolt_3'] }, { k: 'liq', id: 'h', x: 872, y: 556, n: '雨水洼', sp: ['tide_1'] }, { k: 'stump', x: 575, y: 346, n: '雷击焦木', sp: ['flame_1'] }],
    },
    // 嶙峋星: camp under a mesa / canyon floor split by a ravine / ruined colonnade
    terron_1: {
      ledge: [{ id: 'l', x0: 470, x1: 690, y: 384, ramp: 500, n: '赭石台地', zone: [628, 358, 48, 16] }], block: [[0, 482, 148, 600], [824, 506, 960, 600]],
      patch: [{ id: 's', t: 'sand', n: '流沙盆地', x: 330, y: 520, rx: 122, ry: 34 }, { id: 'g', t: 'grass', n: '枯草丛', x: 700, y: 532, rx: 92, ry: 28 }],
      ent: [['tree', 250, 396, 1], ['tree', 790, 458, 0.85], ['boulder', 600, 450, 1], ['burrow', 520, 548, 1, { shy: 'plain_1' }], ['echo', 410, 420, 0.9], ['boulder', 190, 540, 0.75]],
      hab: { rock_1: 'l', rock_2: 's', plain_1: 'g' }, rare: [{ k: 'nest', x: 770, y: 346, n: '崖下鸟巢' }],
    },
    terron_2: {
      liq: [{ id: 'r', t: 'ravine', n: '回声裂谷', pts: [[262, 470], [400, 456], [560, 474], [760, 456], [970, 472]], w: 42 }], bridge: [[600, 432, 606, 510, 50]], ledge: [{ id: 'l', x0: 650, x1: 870, y: 380, ramp: 686, gate: 1 }], block: [[0, 492, 168, 600], [822, 510, 960, 600]],
      patch: [{ id: 'x', t: 'pebble', n: '晶砾坑', x: 318, y: 542, rx: 88, ry: 24, gems: 1 }, { id: 'k', t: 'pebble', n: '碎岩坡', x: 300, y: 390, rx: 92, ry: 28 }],
      ent: [['echo', 190, 400, 1.25, { note: 0 }], ['echo', 560, 408, 0.95, { note: 1 }], ['echo', 520, 548, 0.7, { note: 2 }], ['tree', 598, 350, 0.75], ['boulder', 640, 545, 1]],
      hab: { rock_1: 'k', rock_2: 'x' }, rare: [{ k: 'burrow', x: 752, y: 540, n: '鳞甲洞穴' }], chest: [830, 352],
    },
    terron_3: {
      block: [[0, 540, 142, 600], [842, 546, 960, 600]],
      patch: [{ id: 's', t: 'sand', n: '风沙石板', x: 500, y: 545, rx: 100, ry: 24 }, { id: 'k', t: 'pebble', n: '断阶乱石', x: 515, y: 364, rx: 78, ry: 24 }],
      ent: [['pillar', 210, 372, 1], ['pillar', 210, 508, 0.85], ['pillar', 330, 366, 0.8], ['pillar', 340, 508, 1], ['echo', 440, 424, 0.9], ['crystal', 700, 552, 1], ['boulder', 390, 556, 0.85]],
      hab: { rock_1: 'k', rock_2: 's' }, rare: [{ k: 'burrow', x: 892, y: 372, n: '地宫裂口', sp: ['rock_3'] }, { k: 'fissure', x: 196, y: 556, n: '残火坑', sp: ['flame_1'] }, { k: 'scrap', x: 612, y: 348, n: '古代电机残骸', sp: ['bolt_1'] }],
    },
    // 穹风星: dock island cut by a sky gap / three islets joined by rope bridges / summit with a wind eye
    aeris_1: {
      liq: [{ id: 'r', t: 'sky', n: '云海缺口', pts: [[728, 314], [700, 385], [728, 470], [706, 606]], w: 74 }], bridge: [[656, 447, 780, 447, 46]],
      patch: [{ id: 'f', t: 'flower', n: '风铃花田', x: 225, y: 535, rx: 118, ry: 30 }, { id: 'g', t: 'grass', n: '银穗草', x: 520, y: 548, rx: 98, ry: 25 }], air: [{ id: 'a', n: '崖边上升气流', x: 690, y: 372, rx: 90, ry: 26 }],
      ent: [['tree', 345, 378, 1], ['tree', 560, 368, 0.85], ['chime', 440, 398, 1], ['puff', 830, 545, 1], ['boulder', 190, 398, 0.9], ['burrow', 610, 500, 0.9, { shy: 'plain_1' }]],
      hab: { gale_1: 'f', gale_2: 'a', plain_1: 'g' }, rare: [{ k: 'nest', x: 862, y: 352, n: '悬崖鸟巢' }],
    },
    aeris_2: {
      liq: [{ id: 'r', t: 'sky', n: '左云隙', pts: [[290, 314], [318, 420], [286, 606]], w: 60 }, { id: 'q', t: 'sky', n: '右云隙', pts: [[672, 314], [640, 430], [676, 606]], w: 60 }, { id: 'h', t: 'sky', n: '雾眼', x: 838, y: 356, rx: 50, ry: 15 }], bridge: [[262, 452, 366, 452, 46], [592, 452, 696, 452, 46]],
      ledge: [{ id: 'l', x0: 396, x1: 580, y: 382, ramp: 428, gate: 1 }], patch: [{ id: 'f', t: 'flower', n: '石隙花坛', x: 170, y: 536, rx: 82, ry: 26 }, { id: 'g', t: 'grass', n: '风草坪', x: 790, y: 544, rx: 84, ry: 24 }],
      air: [{ id: 'a', n: '回廊风带', x: 480, y: 520, rx: 150, ry: 28 }],
      ent: [['chime', 175, 388, 1.2, { note: 0 }], ['chime', 420, 540, 0.95, { note: 1 }], ['chime', 745, 420, 0.72, { note: 2 }], ['puff', 545, 556, 0.9], ['tree', 120, 372, 0.85], ['bloom', 572, 500, 0.9]],
      hab: { gale_1: 'f', gale_2: 'a' }, rare: [{ k: 'liq', id: 'h', x: 838, y: 356, n: '雾眼' }], chest: [540, 354],
    },
    aeris_3: {
      liq: [{ id: 'w', t: 'sky', n: '风眼', x: 400, y: 362, rx: 104, ry: 26 }, { id: 'h', t: 'sky', n: '龙息云井', x: 884, y: 352, rx: 46, ry: 14 }],
      patch: [{ id: 'c', t: 'cloud', n: '云絮甲板', x: 270, y: 540, rx: 130, ry: 28 }, { id: 'g', t: 'grass', n: '高原银草', x: 800, y: 546, rx: 90, ry: 22 }], air: [{ id: 'a', n: '风眼上空', x: 400, y: 372, rx: 120, ry: 26 }],
      ent: [['tree', 215, 380, 1], ['tree', 540, 556, 0.8], ['chime', 480, 462, 1], ['puff', 110, 540, 0.9], ['boulder', 450, 540, 0.8], ['bloom', 300, 455, 1]],
      hab: { gale_1: 'c', gale_2: 'a' }, rare: [{ k: 'liq', id: 'h', x: 884, y: 352, n: '龙息云井', sp: ['gale_3'] }, { k: 'bush', x: 566, y: 350, n: '悬空苔丛', sp: ['moss_1'] }, { k: 'scrap', x: 172, y: 476, n: '遗落风标', sp: ['bolt_1'] }, { k: 'burrow', x: 640, y: 552, n: '浮岩洞', sp: ['rock_1'] }],
    },
    // 星渊: star shallows / mirror corridor / ring of pools
    nebula_1: {
      liq: [{ id: 's', t: 'star', n: '星辉浅湾', x: 470, y: 382, rx: 205, ry: 40 }],
      patch: [{ id: 'x', t: 'pebble', n: '星砂滩', x: 270, y: 534, rx: 112, ry: 30, gems: 1 }, { id: 'g', t: 'grass', n: '星芒草', x: 640, y: 540, rx: 108, ry: 28 }],
      ent: [['crystal', 440, 496, 1], ['tree', 730, 408, 0.95], ['bloom', 330, 460, 1], ['boulder', 180, 470, 1], ['burrow', 480, 560, 0.9, { shy: 'plain_1' }], ['crystal', 800, 500, 0.8]],
      hab: { star_1: 'x', star_2: 's', plain_1: 'g' }, rare: [{ k: 'nest', x: 776, y: 352, n: '星桥鸟巢' }],
    },
    nebula_2: {
      liq: [{ id: 's', t: 'star', n: '镜面星池', x: 236, y: 388, rx: 126, ry: 32 }, { id: 'h', t: 'void', n: '虚隙', x: 758, y: 478, rx: 58, ry: 18 }], ledge: [{ id: 'l', x0: 634, x1: 860, y: 386, ramp: 672, gate: 1 }],
      patch: [{ id: 'x', t: 'pebble', n: '碎晶阶', x: 270, y: 542, rx: 104, ry: 25, gems: 1 }, { id: 'g', t: 'grass', n: '流光草', x: 740, y: 550, rx: 84, ry: 20 }],
      ent: [['crystal', 400, 476, 1.3, { note: 0 }], ['crystal', 604, 470, 0.95, { note: 1 }], ['crystal', 500, 560, 0.7, { note: 2 }], ['bloom', 150, 462, 1], ['puff', 610, 556, 0.9], ['boulder', 400, 396, 0.7]],
      hab: { star_1: 'x', star_2: 's' }, rare: [{ k: 'liq', id: 'h', x: 758, y: 478, n: '虚隙' }], chest: [820, 358],
    },
    nebula_3: {
      liq: [{ id: 's', t: 'star', n: '诞生星池', x: 290, y: 372, rx: 116, ry: 30 }, { id: 'q', t: 'star', n: '倒影星池', x: 300, y: 548, rx: 112, ry: 25 }, { id: 'h', t: 'void', n: '虚渊之眼', x: 882, y: 350, rx: 52, ry: 16 }, { id: 'u', t: 'tide', n: '月潮眼', x: 560, y: 350, rx: 48, ry: 14 }],
      patch: [{ id: 'x', t: 'pebble', n: '环心晶原', x: 510, y: 540, rx: 84, ry: 26, gems: 1 }],
      ent: [['crystal', 440, 412, 1.1], ['crystal', 420, 492, 0.8], ['bloom', 236, 462, 1], ['echo', 460, 352, 0.85], ['tree', 740, 556, 0.8]],
      hab: { star_1: 'x', star_2: ['s', 'q'] }, rare: [{ k: 'liq', id: 'h', x: 882, y: 350, n: '虚渊之眼', sp: ['star_3'] }, { k: 'liq', id: 'u', x: 560, y: 350, n: '月潮眼', sp: ['tide_1'] }, { k: 'fissure', x: 150, y: 496, n: '余温星核', sp: ['flame_1'] }, { k: 'nest', x: 640, y: 556, n: '星云茧巢', sp: ['gale_1'] }, { k: 'burrow', x: 880, y: 530, n: '陨星坑', sp: ['rock_1'] }],
    },
  };

  const line = (sp) => sp.slice(0, -1);
  const SWIM = /^(tide_|star_2)/, FLY = { plain_2a: 20, plain_2b: 26, gale_1b: 14, gale_1c: 14, gale_2b: 18, gale_2c: 30, gale_3a: 14, gale_3b: 24, flame_3b: 24, bolt_2a: 8, bolt_2b: 8, bolt_2c: 10, star_3a: 10, star_3b: 10 };
  const isRare = (s) => /_3[a-c]$/.test(s.sp) || s.weight <= 10;
  const rareSpot = (L, sp) => { const i = L.rare.findIndex((r) => r.sp && (r.sp.includes(line(sp)) || r.sp.includes(sp))); return i < 0 ? 0 : i; };
  const feats = (L) => [].concat(L.liq || [], L.patch || [], L.air || [], L.ledge || []);
  const habId = (L, sp) => { let h = L.hab[sp] || L.hab[line(sp)] || (L.patch && L.patch[0].id); return Array.isArray(h) ? h : [h]; };

  // habitat names for the codex: every spawn entry gets .hab (read by js/panels.js) and .rare
  Object.values(G.PLANETS).forEach((p) => p.areas.forEach((a) => {
    const L = LAY[a.id]; if (!L) return;
    a.spawns.forEach((s) => { s.rare = isRare(s); s.hab = s.rare ? L.rare[rareSpot(L, s.sp)].n + '（稀有）' : (feats(L).find((f) => f.id === habId(L, s.sp)[0]) || {}).n || ''; });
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
  const CELL = 8, GW = W / CELL, GH = Math.ceil(H / CELL), SOLID = { tree: [15, 7], boulder: [25, 11], shroom: [15, 7], crystal: [21, 9], vent: [24, 10], clam: [20, 8], coral: [18, 8], chime: [13, 6], pylon: [14, 7], pillar: [20, 9], echo: [18, 8], bloom: [9, 5], stump: [26, 10], burrow: [26, 9], nest: [22, 9], scrap: [28, 10], fissure: [22, 7], bush: [24, 9] };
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
    function path(a, bRaw) {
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
      } else {
        c.strokeStyle = P.trunk[1]; c.lineWidth = 5; [[-22, -62], [2, -78], [24, -58]].forEach((q) => { c.beginPath(); c.moveTo(0, 2); c.quadraticCurveTo(q[0] * 0.2, q[1] * 0.6, q[0], q[1]); c.stroke(); });
        [[-24, -50, 26, -5], [2, -64, 36, 0], [26, -46, 25, 5], [-10, -58, 20, -3], [13, -56, 20, 3]].forEach((q) => shard(c, q[0], q[1], 7, q[2], q[3], P.leaf));
      }
    },
    boulder(c, R, P) { stone(c, R, 0, 2, 29, 35, P, P.tree === 'round'); stone(c, R, 22, 6, 13, 13, P); },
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
    c.fillStyle = lin(c, 0, y0, 0, y1, dark(P.rim, 0.5), dark(P.rim, 0.25)); c.fillRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8);
    if (S.lip > 15) { c.strokeStyle = rgba(P.rim, 0.55); c.lineWidth = 2; for (let k = 6; k < S.lip; k += 7) { smooth(c, pl, k); c.stroke(); } }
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
    const M = Math.round(pl.length * 0.5); for (let i = 0; i < M; i++) { const p = R.p(pl); if (p[1] < 324 || p[1] > 590) continue; if (l.t === 'water' && p[1] > (l.y || 0)) for (let k = 0; k < 3; k++) blade(c, p[0] + R.r(-6, 6), p[1] + 4, R.r(7, 15), R.r(-4, 4), 1.4, R.p(P.grass)); else if (i % 3 === 0) stone(c, R, p[0], p[1] + 2, R.r(4, 8), R.r(4, 7), P); }
  }
  function paintBridge(c, b, P, R) {
    const L = Math.hypot(b[2] - b[0], b[3] - b[1]), a = Math.atan2(b[3] - b[1], b[2] - b[0]), w = b[4] / 2, k = P.bridge, vert = Math.abs(Math.sin(a)) > 0.7;
    const C = { wood: [P.trunk[0], P.trunk[1]], rope: ['#8a6a48', '#d8b88a'], stone: [P.rock[0], P.rock[1]], shell: ['#d8a8b0', '#fff0ea'], metal: ['#565a86', '#a4a9d4'], light: ['#6a5ae0', '#d8ccff'] }[k];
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
    const G1 = P.tree === 'spire' || P.tree === 'char' || P.tree === 'crystal' ? P.rock[1] : P.bridge === 'shell' ? '#e2b78c' : P.bridge === 'rope' ? '#cdb596' : P.bridge === 'metal' ? '#8a8cc4' : P.grass[1];
    soft(c, (q.x0 + q.x1) / 2, q.y + h + 2, (q.x1 - q.x0) / 2 + 24, 14, '#05060f', 0.5);
    c.fillStyle = lin(c, 0, q.y, 0, q.y + h, P.rock[1], P.rock[0], dark(P.rock[0], 0.35)); c.beginPath(); c.moveTo(q.x0 - 3, q.y - 4); edge.forEach((p) => c.lineTo(p[0], p[1])); for (let i = edge.length - 1; i >= 0; i--) c.lineTo(edge[i][0] + (i ? 0 : -3), edge[i][1] + h + Math.sin(i * 2.1) * 2); c.closePath(); c.fill();
    c.strokeStyle = rgba(dark(P.rock[0], 0.45), 0.55); c.lineWidth = 1.3; for (let i = 1; i < edge.length - 1; i += 2) { c.beginPath(); c.moveTo(edge[i][0], edge[i][1] + 5); c.lineTo(edge[i][0] + R.r(-5, 5), edge[i][1] + h - 2); c.stroke(); }
    c.save(); c.beginPath(); c.moveTo(q.x0, top + 14); c.quadraticCurveTo(q.x0, top, q.x0 + 14, top); c.lineTo(q.x1 - 14, top); c.quadraticCurveTo(q.x1, top, q.x1, top + 14); for (let i = edge.length - 1; i >= 0; i--) c.lineTo(edge[i][0], edge[i][1]); c.closePath();
    c.fillStyle = lin(c, 0, top, 0, q.y, mix(G1, P.rock[0], 0.25), G1, lite(G1, 0.18)); c.fill(); c.clip();
    for (let i = 0; i < 60; i++) { c.fillStyle = rgba(i % 2 ? lite(G1, 0.35) : dark(G1, 0.3), 0.3); ell(c, R.r(q.x0, q.x1), R.r(top, q.y), R.r(3, 10), R.r(1.2, 3)); c.fill(); } c.restore();
    c.strokeStyle = lite(G1, 0.5); c.lineWidth = 3; c.beginPath(); edge.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
    if (P.tree === 'round' || P.tree === 'feather') edge.forEach((p) => { for (let k = 0; k < 2; k++) blade(c, p[0] + R.r(-5, 5), p[1] - 1, -R.r(5, 12), R.r(-3, 3), 1.8, R.p(P.grass)); });
    // side walls: little stones; ramp: four steps
    for (const x of [q.x0, q.x1]) for (let y = top + 16; y < q.y + 4; y += 14) stone(c, R, x + R.r(-2, 2), y, 8, 9, P);
    const r = q.ramp; c.fillStyle = dark(P.rock[0], 0.2); c.fillRect(r - 25, q.y - 5, 50, h + 11); for (let i = 0; i < 4; i++) { const y = q.y - 5 + i * 8.4; c.fillStyle = lin(c, 0, y, 0, y + 8, lite(P.rock[2], 0.12), P.rock[1]); c.beginPath(); c.roundRect(r - 24 - i, y, 48 + i * 2, 7, 2.5); c.fill(); }
  }
  function paintRoot(c, q, P, R) {
    const l = { pts: q.pts, w: q.w }, pl = riverPts(l, R);
    c.save(); c.translate(4, 7); smooth(c, pl); c.fillStyle = 'rgba(4,8,18,0.35)'; c.fill(); c.restore();
    smooth(c, pl); c.fillStyle = P.trunk[0]; c.fill(); c.save(); c.clip(); smooth(c, pl, -6); c.fillStyle = P.trunk[1]; c.fill(); smooth(c, pl, -13); c.fillStyle = lite(P.trunk[1], 0.18); c.fill();
    const n = pl.length; for (let i = 2; i < n / 2 - 2; i++) { const a = pl[i], b = pl[n - 1 - i]; c.fillStyle = rgba(P.moss, 0.85); if (R() < 0.34) { ell(c, a[0] * 0.65 + b[0] * 0.35 + R.r(-4, 4), a[1] * 0.65 + b[1] * 0.35 - 3, R.r(4, 9), R.r(5, 12), 0.3); c.fill(); } else { c.strokeStyle = rgba(P.trunk[0], 0.6); c.lineWidth = 1.2; c.beginPath(); c.moveTo(a[0] * 0.7 + b[0] * 0.3, a[1] * 0.7 + b[1] * 0.3 - 5); c.lineTo(pl[i + 1][0] * 0.62 + pl[n - 2 - i][0] * 0.38, pl[i + 1][1] * 0.62 + pl[n - 2 - i][1] * 0.38 - 4); c.stroke(); } } c.restore();
    c.fillStyle = '#9ff4e0'; for (let i = 3; i < n / 2; i += 5) { ell(c, pl[i][0], pl[i][1], 1.8, 1.8); c.fill(); }
  }
  function paintPatchBase(c, p, P, R) {
    const pl = blobPts(p.x, p.y, p.rx, p.ry, R, 0.06), t = p.t;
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
    if (p.t === 'sand' || p.t === 'pebble') return [];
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
      else if (kind === 'wind') hiss(0.7, 0.12, 500, 1500);
      else if (kind === 'open') [2, 4].forEach((i, j) => tone(N[i], 0.4, 'triangle', 0.1, j * 0.1));
      else if (kind === 'sparkle') [1, 3, 2, 4, 2].forEach((i, j) => tone(N[i] * 2, 0.5, 'sine', 0.07, j * 0.08));
    } catch (e) { /* no audio */ }
  }

  // ---------- what a click does: verb shown on hover, sound, particles, which wild creatures may hide there ----------
  const ACT = {
    tree: { v: '摇一摇', s: 'leaf', a: 'shake', p: 'leaf', find: 'fly' }, boulder: { v: '敲一敲', s: 'knock', a: 'jolt', p: 'chip', find: 'land', hits: 3 }, shroom: { v: '按一按', s: 'boing', a: 'squash', p: 'spore', find: 'land' },
    crystal: { v: '敲响它', s: 'note', a: 'ring', p: 'spark' }, vent: { v: '戳一下', s: 'rumble', a: 'jolt', p: 'smoke', find: 'land', later: 1.1 }, clam: { v: '打开看看', s: 'open', a: 'squash', p: 'bubble' }, coral: { v: '碰一碰', s: 'chime', a: 'shake', p: 'bubble' },
    chime: { v: '拨响风铃', s: 'chime', a: 'ring', p: 'wind', find: 'fly' }, pylon: { v: '触碰导针', s: 'zap', a: 'ring', p: 'bolt' }, pillar: { v: '擦亮铭文', s: 'note', a: 'ring', p: 'spark' }, echo: { v: '喊一声', s: 'note', a: 'ring', p: 'ring', find: 'land' },
    bloom: { v: '唤醒花苞', s: 'sparkle', a: 'ring', p: 'petal' }, puff: { v: '吹散云朵', s: 'wind', a: 'part', p: 'puff', find: 'any' }, burrow: { v: '往里看看', s: 'leaf', a: 'jolt', p: 'chip' }, chest: { v: '打开宝箱', s: 'open', a: 'squash', p: 'spark' },
    grass: { v: '拨开草丛', s: 'leaf', a: 'shake', p: 'leaf', find: 'land' }, flower: { v: '拂过花丛', s: 'leaf', a: 'shake', p: 'petal', find: 'land' }, cloud: { v: '拨开云絮', s: 'wind', a: 'shake', p: 'puff', find: 'any' }, pmush: { v: '拨开蘑菇', s: 'boing', a: 'shake', p: 'spore', find: 'land' },
    water: { v: '搅动水面', s: 'plop', a: 'ripple', p: 'drop', find: 'swim' }, lava: { v: '丢块石子', s: 'erupt', a: 'ripple', p: 'ember' }, plasma: { v: '搅动电浆', s: 'zap', a: 'ripple', p: 'bolt', find: 'any' }, star: { v: '点亮星座', s: 'sparkle', a: 'stars', p: 'spark', find: 'swim' }, gap: { v: '向下呼喊', s: 'wind', a: 'ripple', p: 'puff' },
    rare: { v: '仔细瞧瞧', s: 'leaf', a: 'shake', p: 'leaf' },
  };
  const LIQACT = { water: 'water', tide: 'water', abyss: 'water', lava: 'lava', plasma: 'plasma', star: 'star', void: 'gap', sky: 'gap', storm: 'gap', ravine: 'gap' };
  const HGT = { tree: [44, 112], boulder: [32, 40], shroom: [28, 62], crystal: [24, 58], vent: [32, 26], clam: [26, 28], coral: [28, 58], chime: [30, 78], pylon: [18, 84], pillar: [20, 92], echo: [22, 54], bloom: [20, 48], stump: [34, 42], burrow: [34, 38], nest: [28, 34], scrap: [36, 34], fissure: [32, 20], bush: [38, 38], puff: [40, 36], chest: [22, 32] };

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
    (L.patch || []).forEach((p) => paintPatchBase(c, p, P, R)); T.liq.forEach((l) => paintLiquid(c, l, P, R)); (L.root || []).forEach((q) => paintRoot(c, q, P, R)); (L.ledge || []).forEach((q) => paintLedge(c, q, P, R)); (L.bridge || []).forEach((b) => paintBridge(c, b, P, R));
    T.ents.concat(T.chest || []).forEach((e) => { const h = HGT[e.k]; if (e.k !== 'puff') soft(c, e.x - 3, e.y + 3, h[0] * e.s * (e.k === 'tree' ? 0.85 : 1.15), 9 * e.s, '#05081a', 0.42); });
    T.ground = cv; (L.patch || []).forEach((p) => T.rows.push(...patchRows(p, P, R)));
    T.sprite = (k, e) => { const key = '_' + k; if (!e[key]) { const s = e.s, [a, x] = canvas(150 * s, 150 * s); x.translate(75 * s, 128 * s); x.scale(s, s); ART[k](x, kit(e.seed), P); e[key] = a; } return e[key]; };
    T.nav = buildNav(T, walk); T.rebuild = () => { T.nav = buildNav(T, walk); };
    // zones per feature id
    T.zones = {}; feats(L).forEach((f) => { T.zones[f.id] = f.z ? f.z.map((z) => ({ x: z[0], y: z[1], rx: z[2], ry: z[3] })) : f.zone ? [{ x: f.zone[0], y: f.zone[1], rx: f.zone[2], ry: f.zone[3] }] : f.rx ? [{ x: f.x, y: f.y + (T.liq.some((l) => l.id === f.id) ? 5 : 0), rx: f.rx * (T.liq.some((l) => l.id === f.id) ? 0.74 : 0.86), ry: f.ry * (T.liq.some((l) => l.id === f.id) ? 0.45 : 0.8) }] : f.pts ? f.pts.slice(1, -1).map((p) => ({ x: p[0], y: p[1], rx: f.w * 0.25, ry: 14 })) : []; });
    T.zonesOf = (sp) => habId(L, sp).flatMap((h) => T.zones[h] || []);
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
    for (const q of T.L.bridge || []) if (segDist(x, y, q, [q[2], q[3]]) < q[4] / 2) return null;
    for (const l of T.liq) if (inPoly(l.poly, x, y)) { const r = T.rares.find((q) => q.l === l); return r || { key: 'l' + l.id, k: 'liq', act: LIQACT[l.t], x, y, s: 1, l }; }
    for (const p of T.L.patch || []) if (p.t !== 'sand' && p.t !== 'pebble') { const dx = (x - p.x) / p.rx, dy = (y + 6 - p.y) / p.ry; if (dx * dx + dy * dy < 1) return { key: 'p' + p.id, k: 'patch', act: p.t === 'shroom' ? 'pmush' : p.t, x, y, s: 1, p }; }
    return null;
  }

  // ---------- drawing (per frame) ----------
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
    if (e.k === 'bloom') { const k = age < 6 ? clamp(age < 0.6 ? age / 0.6 : 6 - age, 0, 1) : 0; if (k) soft(ctx, 0, -32, 40, 40, T.P.spark, 0.55 * k); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * (0.13 + 0.42 * k); ctx.save(); ctx.translate(0, -26); ctx.rotate(a + Math.PI / 2); ctx.fillStyle = i % 2 ? T.P.flower[0] : lite(T.P.flower[0], 0.35); ell(ctx, 0, -9, 4.6, 11); ctx.fill(); ctx.restore(); } if (k) { ctx.fillStyle = T.P.spark; ell(ctx, 0, -27, 4 * k + 1, 4 * k + 1); ctx.fill(); } }
    if (e.k === 'vent') { for (let i = 0; i < 3; i++) { const q = (t * 0.33 + i / 3 + e.x * 0.1) % 1; ctx.fillStyle = `rgba(235,215,215,${0.2 * (1 - q)})`; ell(ctx, Math.sin(t + i * 2) * 5 * q, -20 - q * 34, 5 + q * 11, 4 + q * 8); ctx.fill(); } }
    if (e.k === 'pylon' && (age < 0.6 || (t * 0.4 + e.x * 0.013) % 1 < 0.05)) { ctx.strokeStyle = '#fffbd0'; ctx.lineWidth = 2; for (let k = 0; k < (age < 0.6 ? 4 : 1); k++) { ctx.beginPath(); ctx.moveTo(0, -75); let x = 0, y = -75; for (let i = 0; i < 4; i++) { x += G.rand(-13, 13); y -= G.rand(-7, 10); ctx.lineTo(x, y); } ctx.stroke(); } }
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
    for (const l of T.liq) {
      const S = LIQ[l.t], n = l.pts ? 7 : Math.max(3, Math.round(l.rx / 26)), zs = l.pts ? l.pts : null;
      ctx.lineWidth = 1.6; if (l.t === 'ravine') continue;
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
    ctx.save(); ctx.translate(q.ramp, q.y + 24); const C = T.P.cry; ctx.globalAlpha = 0.95; if (!T._gate) { const [cv, c] = canvas(80, 80); c.translate(40, 70); [[-20, 30], [-10, 42], [0, 50], [10, 42], [20, 30]].forEach((p) => shard(c, p[0], 0, 6, p[1], p[0] * 0.15, C)); T._gate = cv; } ctx.drawImage(T._gate, -40, -70);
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
