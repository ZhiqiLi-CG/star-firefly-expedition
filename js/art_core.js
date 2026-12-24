// Bespoke creature art. Each species may register its own drawing: G.ART[spId] = function (ctx, K) {...}
// drawn in a normalised space: feet centre at (0,0), +y down, the creature about 100 units tall
// (x roughly -70..70, y -100..0; big ones may exceed), FACING LEFT. This file wraps G.drawCreature so
// that species with bespoke art use it and everything else falls back to the parametric renderer.
(function () {
  const G = window.G, base = G.drawCreature;
  G.ART = {};
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  // K: drawing kit handed to art functions
  const makeKit = (ctx, spId, t, mode, idleT) => {
    const c = mode === 'sil' ? () => '#141a33' : mode === 'white' ? () => '#ffffff' : (col) => col;
    const K = {
      t, idleT, hash: hash(spId), face: mode !== 'sil', mode, c,
      line: c('#2a2440'),
      // linear / radial gradients with mapped colours: stops = [[offset, colour], ...]
      lin(x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, c(col))); return g; },
      rad(x, y, r0, r1, stops) { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, col]) => g.addColorStop(o, c(col))); return g; },
      // fill + outline the current path
      paint(fill, lw) { ctx.fillStyle = fill; ctx.fill(); if (lw !== 0) { ctx.lineWidth = lw || 2.4; ctx.strokeStyle = K.line; ctx.stroke(); } },
      // an eye; style 'dot'|'big'|'sharp'|'sleepy'|'ring'. Skipped in silhouette.
      eye(x, y, r, style, iris) {
        if (!K.face) return;
        const blink = (K.t * 0.31 + K.hash * 7) % 3.4 < 0.09 && K.t > 0;
        ctx.save(); ctx.translate(x, y);
        if (blink || style === 'sleepy') { ctx.beginPath(); ctx.arc(0, -r * 0.2, r, 0.15 * Math.PI, 0.85 * Math.PI); ctx.lineWidth = 2; ctx.strokeStyle = K.line; ctx.stroke(); ctx.restore(); return; }
        if (style === 'dot') { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = K.line; ctx.fill(); ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.35, r * 0.35, 0, 7); ctx.fillStyle = c('#ffffff'); ctx.fill(); ctx.restore(); return; }
        ctx.beginPath(); ctx.ellipse(0, 0, r, style === 'sharp' ? r * 0.72 : r * 1.12, 0, 0, 7); ctx.fillStyle = c('#ffffff'); ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = K.line; ctx.stroke();
        ctx.beginPath(); ctx.arc(-r * 0.18, r * 0.08, r * 0.62, 0, 7); ctx.fillStyle = c(iris || '#3b3566'); ctx.fill();
        if (style === 'ring') { ctx.beginPath(); ctx.arc(-r * 0.18, r * 0.08, r * 0.3, 0, 7); ctx.fillStyle = c('#ffffff'); ctx.fill(); }
        else { ctx.beginPath(); ctx.arc(-r * 0.18, r * 0.08, r * 0.3, 0, 7); ctx.fillStyle = K.line; ctx.fill(); }
        ctx.beginPath(); ctx.arc(-r * 0.42, -r * 0.3, r * 0.24, 0, 7); ctx.fillStyle = c('#ffffff'); ctx.fill();
        if (style === 'sharp') { ctx.beginPath(); ctx.moveTo(-r * 1.2, -r * 0.95); ctx.lineTo(r * 1.1, -r * 0.45); ctx.lineWidth = 2.2; ctx.strokeStyle = K.line; ctx.stroke(); }
        ctx.restore();
      },
      // sine helper for idle motion: K.wave(speed, phase) in -1..1 (0 when t === 0 → static icons are stable)
      wave(speed, phase) { return K.t === 0 ? 0 : Math.sin(K.t * speed + (phase || 0) + K.hash * 6.28); },
    };
    return K;
  };
  G.drawCreature = function (ctx, spId, x, y, size, opts) {
    const art = G.ART[spId];
    if (!art) return base(ctx, spId, x, y, size, opts);
    const o = opts || {}, sp = G.SPECIES[spId], sc = (sp && sp.look && sp.look.scale) || 1, s = (size * sc) / 100, sq = o.squash || 0;
    ctx.save();
    try {
      ctx.globalAlpha *= o.alpha == null ? 1 : o.alpha;
      if (!o.noShadow) { ctx.beginPath(); ctx.ellipse(x, (o.groundY ?? y) + 2 * s, 34 * s, 7 * s, 0, 0, 7); ctx.fillStyle = 'rgba(8,10,30,0.28)'; ctx.fill(); }
      ctx.translate(x, y); ctx.scale((o.flip ? -1 : 1) * s * (1 + sq * 0.35), s * (1 - sq));
      // The feet are the origin. In model space the nose points left.
      if (o.lean) ctx.transform(1, 0, o.lean, 1, 0, 0);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      G.artClip = o.clip || ''; G.artClipP = o.clipP || 0; // one-shot clip ('atk' | 'cast') and its progress 0..1
      G.artLum = !!o.lum; // read by sprite art: draw the luminous variant's colours
      const pass = (mode, a) => { ctx.save(); ctx.globalAlpha *= a; try { art(ctx, makeKit(ctx, spId, o.t || 0, mode, o.idleT)); } finally { ctx.restore(); } };
      pass(o.silhouette ? 'sil' : 'normal', 1);
      if (o.hurt > 0 && !o.silhouette) pass('white', Math.min(1, o.hurt));
    } catch (e) { console.error('art', spId, e); } finally { ctx.restore(); }
  };
  for (const k in base) G.drawCreature[k] = base[k];
  G.drawCreature.base = base;
})();
