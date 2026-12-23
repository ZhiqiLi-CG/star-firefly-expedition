// Creature sprites rendered from the 3D models (model3d/ → assets/creatures/<id>.png, manifest js/creature_sprites.js).
// Registers G.ART[id] for every sprite; load after art_core.js and creature_sprites.js. Sprites preload at script load.
(function () {
  const G = window.G, META = G.SPRITE_META || {}, store = {};
  const tint = (img, col) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; };
  let pending = 0;
  Object.keys(META).forEach((id) => {
    const e = store[id] = { img: new Image(), ready: false, sil: null, white: null }; pending++;
    e.img.onload = () => { e.ready = true; if (--pending === 0 && G.emit) G.emit('sprites_ready'); };
    e.img.onerror = () => { delete G.ART[id]; if (--pending === 0 && G.emit) G.emit('sprites_ready'); };
    e.img.src = 'assets/creatures/' + id + '.png';
    G.ART[id] = function (ctx, K) {
      if (!e.ready) return;
      const m = META[id], src = K.mode === 'sil' ? (e.sil || (e.sil = tint(e.img, '#141a33'))) : K.mode === 'white' ? (e.white || (e.white = tint(e.img, '#ffffff'))) : e.img;
      const side = m.span * 2, top = -(m.span + m.cy * Math.cos(m.pitch));
      ctx.imageSmoothingQuality = 'high';
      if (!K.t || !m.bb) { ctx.drawImage(src, -m.span, top, side, side); return; }
      // idle motion: the sprite is drawn in horizontal strips; feet stay planted while the upper body sways and
      // breathes. Creatures whose outline ends above the ground (fliers, floaters) bob up and down instead.
      const bb = m.bb, y0 = top + bb[1] * side, y1 = top + bb[3] * side, h = y1 - y0, fly = y1 < -8;
      const sc = 1 + K.wave(2.1) * 0.02, sway = K.wave(1.25, 1.7) * h * (fly ? 0.018 : 0.035), bob = fly ? K.wave(1.7, 0.6) * 3.5 : 0;
      const N = 16, ih = src.height, sh = ((bb[3] - bb[1]) * ih) / N, dh = (h / N) * sc;
      for (let i = 0; i < N; i++) {
        const u = 1 - (i + 0.5) / N, dx = sway * u * u + K.wave(2.7, i * 0.45) * h * 0.005 * u;
        const sy = bb[1] * ih + i * sh, ex = i < N - 1 ? 1 : 0; // one source pixel of overlap hides the seams
        ctx.drawImage(src, 0, sy, src.width, sh + ex, -m.span + dx, y1 - (N - i) * dh + bob, side, dh * (sh + ex) / sh);
      }
    };
  });
  G.spritesReady = () => pending === 0;
})();
