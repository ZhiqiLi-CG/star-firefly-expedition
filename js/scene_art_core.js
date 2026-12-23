// Bespoke scene art. Loaded after draw_world.js; wraps G.drawBackdrop / G.drawShipRoom so that
// registered hand-painted scenes replace the generic ones.
//   G.BACKDROP_ART['<theme>_<variant>'] = { paint(ctx, rnd), live(ctx, t, rnd) }
//   G.ROOM_ART['<room>']                = { paint(ctx, rnd), live(ctx, t, rnd) }
// paint: the full static 960x600 picture, drawn ONCE into an offscreen canvas (be as rich as you like).
// live : optional, drawn every frame on top of it (keep it light: glows, drifting particles, water shimmer...).
// rnd  : deterministic PRNG factory, rnd(seed) → function returning 0..1 (never use Math.random for layout).
(function () {
  const G = window.G, baseBackdrop = G.drawBackdrop, baseRoom = G.drawShipRoom, cache = {};
  G.BACKDROP_ART = {}; G.ROOM_ART = {};
  const rnd = (G.sceneRnd = (seed) => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  const layer = (key, art) => {
    if (!cache[key]) {
      const c = document.createElement('canvas'); c.width = G.W; c.height = G.H;
      const x = c.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round';
      try { art.paint(x, rnd); } catch (e) { console.error('scene art', key, e); }
      cache[key] = c;
    }
    return cache[key];
  };
  const draw = (ctx, key, art, t) => {
    ctx.drawImage(layer(key, art), 0, 0);
    if (art.live) { ctx.save(); try { art.live(ctx, t || 0, rnd); } catch (e) { console.error('scene live', key, e); } ctx.restore(); }
  };
  G.drawBackdrop = (ctx, bd, t) => {
    const key = bd ? bd.theme + '_' + (bd.variant || 0) : '', art = G.BACKDROP_ART[key];
    return art ? draw(ctx, 'bd_' + key, art, t) : baseBackdrop(ctx, bd, t);
  };
  G.drawShipRoom = (ctx, room, t) => {
    const art = G.ROOM_ART[room];
    return art ? draw(ctx, 'room_' + room, art, t) : baseRoom(ctx, room, t);
  };
  G.sceneArtClear = () => { for (const k in cache) delete cache[k]; };
})();
