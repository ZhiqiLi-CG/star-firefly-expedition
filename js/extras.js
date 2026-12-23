// Dock of optional features (G.extras) shown on the right edge while on the ship.
(function () {
  const G = window.G;
  const render = (name) => {
    G.ui.removeLayer && G.ui.removeLayer('extras');
    if (name !== 'ship' || !G.extras.length || !G.ui.layer) return;
    const layer = G.ui.layer('extras');
    const dock = G.ui.el('div', { style: 'position:absolute;right:8px;top:52px;display:flex;flex-direction:column;gap:6px;pointer-events:auto' },
      G.extras.map((x) => G.ui.el('button', { class: 'btn small', text: x.label, title: x.label, onclick: () => { G.audio.sfx('open'); try { x.open(); } catch (e) { console.error(e); } } })));
    layer.appendChild(dock);
  };
  G.on('scene', (e) => render(e.name));
})();
