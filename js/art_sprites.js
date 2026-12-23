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
      const br = K.wave(2.1) * 0.012, top = -(m.span + m.cy * Math.cos(m.pitch));
      ctx.save(); ctx.scale(1 - br * 0.6, 1 + br); ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, -m.span, top, m.span * 2, m.span * 2);
      ctx.restore();
    };
  });
  G.spritesReady = () => pending === 0;
})();
