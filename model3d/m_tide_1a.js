// tide_1a — young sea-drake (stage a, ~60 units tall): big head, short legs, swept fin ears, a gold brow blade,
// one small back fin, a heart fluke, cyan webbed paws, two cyan shoulder stripes (the line's signature marking).
// Line concept: a sea-drake whose back fin grows into a sail (1b) and then into fin-wings (1c).
// Units: forward is -x, y up (feet at 0), z towards the viewer. m:1 = mirrored in z. Same span as tide_1b / tide_1c.
(function () {
  const MAIN = '#2f7fd6', BELLY = '#e4f6ff', FIN = '#55e6f5', GOLD = '#ffd04a', INK = '#10183a';
  globalThis.MODEL = { pad: 2, yaw: 0.62, pitch: 0.14, span: 80, cy: 76, cx: 8,
    anim: { head: { piv: [-15, 33, 0], ax: 'z', amp: 0.07 }, ear: { piv: [-15, 46, 0], ax: 'z', amp: 0.16, f: 2, ph: 1, up: 'head' },
      tail: { piv: [18, 23, 0], ax: 'y', amp: 0.32, ph: 0.6 }, tail2: { piv: [28, 26, 0], ax: 'y', amp: 0.4, ph: -0.2, up: 'tail' } },
    // atk: pounce — crouch, then spring up on the hind legs with both front paws thrown at the enemy, head butting down
    atk: { torso: { piv: [14, 18, 0], ax: 'z', amp: -0.34 }, head: { piv: [-15, 33, 0], ax: 'z', amp: 0.42, d: 0.02, up: 'torso' },
      ear: { piv: [-15, 46, 0], ax: 'z', amp: -0.35, d: 0.11, up: 'head' },
      fore: { piv: [-10, 20, 6], ax: 'z', amp: -0.91, up: 'torso', d: 0.02 }, fore2: { piv: [-8, 10, 6.4], ax: 'z', amp: -0.7, d: 0.06, up: 'fore' },
      paw: { piv: [-11, 3, 6.4], ax: 'z', amp: 1.3, d: 0.06, up: 'fore2' },
      tail: { piv: [18, 23, 0], ax: 'z', amp: 0.1, up: 'torso', d: 0.05 }, tail2: { piv: [28, 26, 0], ax: 'z', amp: -0.62, d: 0.15, up: 'tail' } },
    // cast: water fling — all four paws planted, head thrown up, the tail whips over the back and flicks its fluke forward
    cast: { torso: { piv: [14, 18, 0], ax: 'z', amp: -0.09 }, fore: { piv: [-10, 20, 6], ax: 'z', amp: 0.16, up: 'torso' },
      head: { piv: [-15, 33, 0], ax: 'z', amp: -0.37, d: 0.04, up: 'torso' }, ear: { piv: [-15, 46, 0], ax: 'z', amp: 0.45, d: 0.12, up: 'head' },
      tail: { piv: [18, 23, 0], ax: 'z', amp: 0.55, d: 0.06 }, tail2: { piv: [28, 26, 0], ax: 'z', amp: 0.64, d: 0.16, up: 'tail' } },
    parts: [
    // body, neck, big head
    { g: 'torso', c: [4, 21, 0], r: [16, 8.6, 8.2], rot: [0, 0, -0.08], col: MAIN, k: 3 },
    { g: 'torso', c: [-9, 23, 0], r: [9.5, 10.5, 8.8], col: MAIN, k: 5 },
    { g: 'torso', a: [-12, 26, 0], b: [-16, 34, 0], ra: 6.4, rb: 5.6, col: MAIN, k: 4 },
    { g: 'head', c: [-19, 40, 0], r: [11, 9.6, 9.2], rot: [0, 0, -0.08], col: MAIN, k: 4 },
    { g: 'head', a: [-25, 38.5, 0], b: [-35, 36, 0], ra: 6, rb: 3.6, col: MAIN, k: 4 },
    // swept fin ears, gold brow blade, round alert eyes
    { g: 'ear', a: [-15, 46, 5], b: [-4, 58, 9], ra: 3.7, rb: 0.6, col: FIN, k: 1.5, m: 1 },
    { g: 'head', a: [-24, 48, 0], b: [-21, 57, 0], ra: 2.2, rb: 0.35, col: GOLD, k: 0.8 },
    { g: 'head', c: [-25, 41.5, 6], r: [3.6, 3.6, 2.6], col: '#ffffff', k: 0.5 },
    // one small back fin
    { g: 'torso', c: [4, 32, 0], r: [5, 6.5, 1.4], rot: [0, 0, -0.45], col: FIN, k: 1.5 },
    // short tail, heart fluke
    { g: 'tail', a: [18, 23, 0], b: [28, 26, 0], ra: 6, rb: 4, col: MAIN, k: 4 },
    { g: 'tail2', a: [28, 26, 0], b: [34, 33, 0], ra: 4, rb: 2.6, col: MAIN, k: 3 },
    { g: 'tail2', c: [37.5, 39.5, 0], r: [3.6, 7, 1.5], rot: [0, 0, -0.5], col: FIN, k: 1.5 },
    { g: 'tail2', c: [31.8, 38.2, 0], r: [3, 5.6, 1.4], rot: [0, 0, 0.45], col: FIN, k: 1.5 },
    // short legs with a knee / hock bend, webbed cyan paws
    { g: 'fore', a: [-10, 20, 6], b: [-8, 10, 6.4], ra: 4.4, rb: 2.9, col: MAIN, k: 3, m: 1 },
    { g: 'fore2', a: [-8, 10, 6.4], b: [-11, 3, 6.4], ra: 2.8, rb: 2.4, col: MAIN, k: 1.5, m: 1 },
    { g: 'paw', c: [-13, 1.7, 6.4], r: [4.2, 1.9, 3], col: FIN, k: 1.5, m: 1 },
    { c: [13, 17, 6], r: [6.5, 8, 4.8], rot: [0, 0, 0.3], col: MAIN, k: 4, m: 1 },
    { a: [15, 12, 6], b: [18.5, 6.5, 6], ra: 3, rb: 2.2, col: MAIN, k: 1.8, m: 1 },
    { a: [18.5, 6.5, 6], b: [15, 2.5, 6], ra: 2.2, rb: 2, col: MAIN, k: 1.2, m: 1 },
    { c: [12.5, 1.7, 6], r: [4.2, 1.9, 3], col: FIN, k: 1.5, m: 1 },
    // paint: underside / throat / jaw, then the legs repainted so the belly colour stays off them
    { g: 'torso', paint: 1, c: [2, 14, 0], r: [18, 4, 7], col: BELLY },
    { g: 'torso', paint: 1, c: [-16, 28, 0], r: [5.5, 11, 6.5], rot: [0, 0, 0.35], col: BELLY },
    { g: 'head', paint: 1, c: [-29, 34, 0], r: [10, 2.8, 5.5], rot: [0, 0, 0.2], col: BELLY },
    { g: 'fore', paint: 1, a: [-10, 20, 6], b: [-8, 10, 6.4], ra: 4.9, rb: 3.4, col: MAIN, m: 1 },
    { paint: 1, c: [13, 17, 6], r: [7, 8.5, 5.3], rot: [0, 0, 0.3], col: MAIN, m: 1 },
    // eye (seen side): gold iris, round pupil, one glint; nostril; shoulder stripes
    { g: 'head', paint: 1, c: [-26.6, 41.5, 8.2], r: [2.9, 3.1, 1.8], col: GOLD },
    { g: 'head', paint: 1, c: [-27.2, 41.4, 8.9], r: [1.4, 2, 1.2], col: INK },
    { g: 'head', paint: 1, c: [-27.9, 42.9, 8.9], r: [0.6, 0.6, 0.8], col: '#ffffff' },
    { g: 'head', paint: 1, c: [-35, 38, 2.4], r: [0.8, 0.6, 0.8], col: INK },
    { g: 'torso', paint: 1, a: [-3, 28, 8.8], b: [-6, 20, 9.4], ra: 1.6, rb: 1.2, col: FIN },
    { g: 'torso', paint: 1, a: [2, 28.5, 8.6], b: [-1, 20.5, 9], ra: 1.6, rb: 1.2, col: FIN },
  ] };
})();
