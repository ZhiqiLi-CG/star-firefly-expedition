// Creature sprites rendered from the 3D models (model3d/ → assets/creatures/<id>.png, manifest js/creature_sprites.js).
// Registers G.ART[id] for every sprite; load after art_core.js and creature_sprites.js. Sprites preload at script load.
(function () {
  const G = window.G, META = G.SPRITE_META || {}, store = {};
  // Nearest sampled cel, without a double outline across large pose changes.
  // Legacy strips used uniform samples at 1/7 ... 6/7.
  const phases = [0.1, 0.23, 0.30, 0.36, 0.41, 0.46, 0.53, 0.61, 0.72, 0.84];
  function poseIndex(p, count) {
    if (count !== phases.length) return G.clamp(Math.round(p * (count + 1)) - 1, 0, count - 1);
    let i = 0;
    while (i + 1 < count && 2 * p >= phases[i] + phases[i + 1]) i++;
    return i;
  }
  const tint = (img, col) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; };
  // Sprites load on first use (an animated sprite is a strip of m.fr frames, so loading all 68 up front would be heavy).
  // luminous variant: the sprite with its hues turned by a per-species angle and slightly brightened, built once
  const lumCanvas = (img, id) => {
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    let hsh = 0; for (let i = 0; i < id.length; i++) hsh = (hsh * 31 + id.charCodeAt(i)) % 997;
    const ang = (120 + (hsh % 5) * 30) * Math.PI / 180, cs = Math.cos(ang), sn = Math.sin(ang);
    const m = [0.213 + cs * 0.787 - sn * 0.213, 0.715 - cs * 0.715 - sn * 0.715, 0.072 - cs * 0.072 + sn * 0.928, 0.213 - cs * 0.213 + sn * 0.143, 0.715 + cs * 0.285 + sn * 0.140, 0.072 - cs * 0.072 - sn * 0.283, 0.213 - cs * 0.213 - sn * 0.787, 0.715 - cs * 0.715 + sn * 0.715, 0.072 + cs * 0.928 + sn * 0.072];
    try {
      const im = x.getImageData(0, 0, c.width, c.height), d = im.data;
      for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const r = d[i], g = d[i + 1], b = d[i + 2]; d[i] = (m[0] * r + m[1] * g + m[2] * b) * 1.06 + 8; d[i + 1] = (m[3] * r + m[4] * g + m[5] * b) * 1.06 + 8; d[i + 2] = (m[6] * r + m[7] * g + m[8] * b) * 1.06 + 8; }
      x.putImageData(im, 0, 0);
    } catch (err) { /* tainted canvas (file://): keep the normal colours */ }
    return c;
  };
  // The first frame alone, decoded off the main thread: a whole strip is 28 frames wide, too much for a page of small portraits.
  // Resolves to a function that runs `draw` with that frame standing in for the strip, or to null (no sprite, or files opened without a server).
  let still = null;
  G.spriteStill = async (id) => {
    const m = META[id]; if (!m || !window.createImageBitmap || !window.fetch) return null;
    try {
      const r = await fetch('assets/creatures/' + id + '.png'); if (!r.ok) return null;
      const b = await r.blob(), v = new DataView(await b.slice(16, 24).arrayBuffer()); // width and height in the PNG header
      const w = v.getUint32(0) / ((m.fr || 1) + (m.afr || 0) + (m.cfr || 0));
      const img = await createImageBitmap(b, 0, 0, Math.round(w), v.getUint32(4));
      return (draw) => { still = { id, img }; try { draw(); } finally { still = null; img.close(); } };
    } catch (e) { return null; }
  };
  const load = (id) => {
    const e = store[id]; if (e.state) return; e.state = 1; e.img = new Image();
    e.img.onload = () => { e.ready = true; e.state = 2; const w = e.wait; e.wait = []; w.forEach((f) => { try { f(); } catch (x) { console.error(x); } }); };
    e.img.onerror = () => { delete G.ART[id]; e.state = 3; };
    e.img.src = 'assets/creatures/' + id + '.png';
  };
  Object.keys(META).forEach((id) => {
    const e = store[id] = { img: null, ready: false, state: 0, sil: null, white: null, wait: [] };
    G.ART[id] = function (ctx, K) {
      if (still && still.id === id) { // one frame decoded on its own (see G.spriteStill)
        const q = META[id], d = q.span * 2;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(K.mode === 'sil' ? tint(still.img, '#141a33') : still.img, 0, 0, still.img.width, still.img.height, -q.span, -(q.span + q.cy * Math.cos(q.pitch)), d, d);
        return;
      }
      if (!e.ready) { load(id); return; }
      const m = META[id], src = K.mode === 'sil' ? (e.sil || (e.sil = tint(e.img, '#141a33'))) : K.mode === 'white' ? (e.white || (e.white = tint(e.img, '#ffffff'))) : G.artLum ? (e.lum || (e.lum = lumCanvas(e.img, id))) : e.img;
      const side = m.span * 2, top = -(m.span + m.cy * Math.cos(m.pitch)), fr = m.fr || 1, fw = src.width / (fr + (m.afr || 0) + (m.cfr || 0));
      // one-shot clip (attack / cast): its frames follow the idle frames in the strip; 'cast' falls back to 'atk'
      const clip = G.artClip === 'cast' && !m.cfr ? 'atk' : G.artClip, cn = clip === 'atk' ? m.afr : clip === 'cast' ? m.cfr : 0;
      ctx.imageSmoothingQuality = 'high';
      if (cn) {
        const p = G.clamp(G.artClipP, 0, 1);
        const start = fr + (clip === 'cast' ? (m.afr || 0) : 0);
        // Settle through the neutral cel before the idle cycle resumes.
        const k = p >= 0.94 ? 0 : start + poseIndex(p, cn);
        ctx.drawImage(src, k * fw, 0, fw, src.height, -m.span, top, side, side);
        return;
      }
      if (!K.t || !m.bb) { ctx.drawImage(src, 0, 0, fw, src.height, -m.span, top, side, side); return; }
      const bb = m.bb, y0 = top + bb[1] * side, y1 = top + bb[3] * side, h = y1 - y0, fly = y1 < -8;
      if (fr > 1) {
        // rendered motion cycle: play the frames, cross-fading neighbours so 8 frames read as smooth motion;
        // a slight breath (and a hover for creatures off the ground) is added on top
        const phase = K.idleT == null ? K.t * 0.62 + K.hash : K.idleT * 0.62;
        const f = ((phase % 1) + 1) % 1 * fr, i0 = Math.floor(f) % fr, i1 = (i0 + 1) % fr, mix = f - Math.floor(f);
        const sc = 1 + K.wave(2.1) * 0.012, bob = fly ? K.wave(1.7, 0.6) * 3 : 0, dy = top + bob - (y1 - top) * (sc - 1);
        ctx.drawImage(src, i0 * fw, 0, fw, src.height, -m.span, dy, side, side * sc);
        if (mix > 0.02) { const ga = ctx.globalAlpha; ctx.globalAlpha = ga * mix; ctx.drawImage(src, i1 * fw, 0, fw, src.height, -m.span, dy, side, side * sc); ctx.globalAlpha = ga; }
        return;
      }
      // still sprite: drawn in horizontal strips; feet stay planted while the upper body sways and breathes.
      // Creatures whose outline ends above the ground (fliers, floaters) bob up and down instead.
      const sc = 1 + K.wave(2.1) * 0.02, sway = K.wave(1.25, 1.7) * h * (fly ? 0.018 : 0.035), bob = fly ? K.wave(1.7, 0.6) * 3.5 : 0;
      const N = 16, ih = src.height, sh = ((bb[3] - bb[1]) * ih) / N, dh = (h / N) * sc;
      for (let i = 0; i < N; i++) {
        const u = 1 - (i + 0.5) / N, dx = sway * u * u + K.wave(2.7, i * 0.45) * h * 0.005 * u;
        const sy = bb[1] * ih + i * sh, ex = i < N - 1 ? 1 : 0; // one source pixel of overlap hides the seams
        ctx.drawImage(src, 0, sy, src.width, sh + ex, -m.span + dx, y1 - (N - i) * dh + bob, side, dh * (sh + ex) / sh);
      }
    };
  });
  G.spriteReady = (id) => !!(still && still.id === id) || !store[id] || store[id].ready || store[id].state === 3;
  G.spriteWhen = (id, fn) => { const e = store[id]; if (!e || e.ready) return; e.wait.push(fn); load(id); };
  G.spritesReady = () => true;
})();
