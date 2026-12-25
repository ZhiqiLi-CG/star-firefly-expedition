// No browser or renders. Check SDF poses, camera margins and both strip layouts.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const read = file => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const models = fs.readdirSync(new URL('../model3d/', import.meta.url))
  .filter(file => /^m_\w+_\d[abcx]\.js$/.test(file)).map(file => file.slice(2, -3));
assert(models.length > 0);
const ctx = vm.createContext({ window: {} }); ctx.LL = (zh) => zh; ctx.SF_LANG = 'zh';
vm.runInContext(read('model3d/client.js'), ctx);
const phases = ctx.window.CLIP_PHASES;
const { sin, cos } = Math;

// Project each solid onto the orthographic camera axes. For an ellipsoid,
// rotate the axis back into local space and take its scaled length.
function checkBounds(model, parts, label) {
  const { yaw = 0.5, pitch = 0.12, cx = 0, cy = 50, span = 75, pad = 0 } = model;
  const axes = [[cos(yaw), 0, sin(yaw)], [sin(yaw) * sin(pitch), cos(pitch), -cos(yaw) * sin(pitch)]];
  for (const part of parts) {
    if (part.paint) continue;
    for (const axis of axes) {
      const check = ([x, y, z], r) => {
        const dist = (x - cx) * axis[0] + (y - cy) * axis[1] + z * axis[2];
        assert(Math.abs(dist) + r <= span + pad, label + ' cropped ' + part.g);
      };
      if (part.a) { check(part.a, part.ra); check(part.b, part.rb); continue; }
      const v = part._A ? axis.map((_, i) => axis.reduce((a, x, j) => a + x * part._A[j][i], 0)) : axis.slice();
      for (const k of [2, 1, 0]) {
        const t = part.rot?.[k] || 0, i = (k + 1) % 3, j = (k + 2) % 3;
        [v[i], v[j]] = [v[i] * cos(t) + v[j] * sin(t), -v[i] * sin(t) + v[j] * cos(t)];
      }
      check(part.c, Math.hypot(...v.map((x, i) => x * part.r[i])));
    }
  }
}

for (const id of models) {
  const scope = {};
  vm.runInNewContext(read('model3d/m_' + id + '.js'), scope);
  const m = scope.MODEL;
  for (const clip of ['atk', 'cast']) {
    const groups = m[clip];
    for (const [name, a] of Object.entries(groups)) {
      assert(Number.isFinite(a.amp) && (!a.d || a.d <= 0.3), id + ' ' + name);
      assert(!a.up || groups[a.up], id + ' missing parent ' + a.up);
      for (const t of [0, 1]) assert.equal(ctx.clipTurn(a, t, clip === 'cast', true), 0);
    }
    for (const phase of phases) checkBounds(m, ctx.poseParts(m, clip, phase), [id, clip, phase].join(' '));
  }
}

// Record actual source rectangles selected for both old and new strips.
for (const count of [6, phases.length]) {
  const G = { ART: {}, SPRITE_META: { sample: { span: 60, cy: 55, pitch: 0.14, fr: 8, afr: count, cfr: count } },
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)) };
  class Image {
    width = 384 * (8 + count * 2);
    height = 384;
    set src(value) { this.onload(); }
  }
  vm.runInNewContext(read('js/art_sprites.js'), { window: { G }, Image });
  G.spriteWhen('sample', () => {});
  for (const clip of ['atk', 'cast']) {
    G.artClip = clip;
    for (let i = 0; i < count; i++) {
      G.artClipP = count === 6 ? (i + 1) / 7 : phases[i];
      let x;
      G.ART.sample({ drawImage(img, sx, sy, w) { assert.equal(w, 384); x = sx; } }, {});
      assert.equal(x, 384 * (8 + i + (clip === 'cast' ? count : 0)));
    }
  }
}
console.log('PASS', models.length, 'models,', models.length * 2 * phases.length, 'poses, legacy and rebuilt playback');
