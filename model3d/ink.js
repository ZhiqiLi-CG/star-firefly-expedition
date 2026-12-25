// Screen-space ink on the supersampled grid. Keep the colour buffer sharp:
// only coverage and the ink mask go through the low-pass filter.
function cleanInk(model, n, depth, rgba) {
  // Compensate for the soft fringe of the two coverage ramps.
  const width = Math.max(1, 0.88 * n / 640 * (model.lineW || 2.6));
  const threshold = model.lineDepth || 5;
  const ink = parseInt((model.line || '#141c3c').slice(1), 16);
  const len = n * n, mask = new Float32Array(len), stroke = new Float32Array(len);
  const clamp = v => Math.max(0, Math.min(1, v));
  for (let i = 0; i < len; i++) mask[i] = depth[i] < 1e4 ? 1 : 0;

  // Reject isolated hits before widening them. Count support over a
  // 5x5 patch so even a diagonal filament can survive.
  for (let i = 2 * n; i < len - 2 * n; i++) {
    if (!mask[i] || i % n < 2 || i % n >= n - 2) continue;
    let hits = 0;
    for (let y = i - 2 * n; y <= i + 2 * n && hits < 4; y += n)
      for (let j = y - 2; j <= y + 2; j++) hits += mask[j];
    if (hits < 4) depth[i] = 1e4;
  }
  for (let i = 0; i < len; i++) if (depth[i] === 1e4) mask[i] = 0;
  const expanded = mask.slice();

  // Seed only from adjacent samples. Fade weak depth steps instead of
  // switching an entire line on and off as a joint turns.
  const radius = Math.ceil(width + 0.5);
  function edge(a, b, dx, dy) {
    if (depth[a] > depth[b]) return edge(b, a, -dx, -dy);
    const gap = depth[b] - depth[a];
    if (gap <= threshold * 0.55) return;
    const strength = clamp((gap / threshold - 0.55) / 0.45);
    const ax = a % n, ay = (a - ax) / n;
    for (let y = Math.max(-radius, -ay); y <= Math.min(radius, n - 1 - ay); y++) {
      for (let x = Math.max(-radius, -ax); x <= Math.min(radius, n - 1 - ax); x++) {
        const j = a + y * n + x;
        // Carry the stroke over narrow cracks onto the receding surface.
        if (depth[j] <= depth[a] + threshold * 0.5) continue;
        const dist = Math.hypot(x - dx * 0.5, y - dy * 0.5);
        const field = mask[j] ? stroke : expanded;
        field[j] = Math.max(field[j], strength * clamp(width + 0.5 - dist));
      }
    }
  }
  for (let i = 0; i < len; i++) {
    if (i % n !== n - 1) edge(i, i + 1, 1, 0);
    if (i < len - n) edge(i, i + n, 0, 1);
  }

  const tmp = new Float32Array(len);
  function blur(field, sigma) {
    const r = Math.ceil(3 * sigma), k = [];
    let sum = 0;
    for (let i = -r; i <= r; i++) {
      const w = Math.exp(-0.5 * (i / sigma) ** 2);
      k.push(w); sum += w;
    }
    for (let i = 0; i < k.length; i++) k[i] /= sum;
    function pass(src, dst, stride) {
      for (let i = 0; i < len; i++) {
        const p = stride === 1 ? i % n : Math.floor(i / n);
        let v = 0;
        if (p >= r && p < n - r) {
          v = src[i] * k[r];
          for (let j = 1; j <= r; j++) v += (src[i - j * stride] + src[i + j * stride]) * k[r + j];
        } else {
          for (let j = -r; j <= r; j++)
            v += src[i + Math.max(-p, Math.min(n - 1 - p, j)) * stride] * k[j + r];
        }
        dst[i] = v;
      }
    }
    pass(field, tmp, 1);
    pass(tmp, field, n);
  }

  // Smooth the expanded silhouette independently so tiny gaps close
  // without shaving the ends off narrow spines.
  const colour = rgba.slice();
  blur(expanded, width * 0.70);
  blur(mask, width * 0.61);
  blur(stroke, width * 0.42);
  for (let i = 0; i < len; i++) {
    const alpha = clamp((expanded[i] - 0.35) / 0.28);
    if (!alpha) { rgba[i * 4 + 3] = 0; continue; }
    // Extend the local colour across subpixel concavities exposed by smoothing.
    let src = i;
    if (depth[i] === 1e4 && mask[i] > 0.32) {
      for (const j of [i - n, i + n, i - 1, i + 1]) {
        if (depth[j] < 1e4 && Math.abs(j % n - i % n) <= 1) {
          if (src !== i && Math.abs(depth[src] - depth[j]) > threshold) {
            src = i; // Leave ink between different surfaces.
            break;
          }
          src = j;
        }
      }
    }
    const fill = depth[src] === 1e4 ? 0 : clamp((mask[i] - 0.32) / 0.33);
    const line = Math.max(1 - fill, clamp((stroke[i] - 0.23) / 0.4));
    for (let c = 0; c < 3; c++) {
      const j = i * 4 + c;
      rgba[j] = colour[src * 4 + c] * (1 - line) + ((ink >> (16 - c * 8)) & 255) * line;
    }
    rgba[i * 4 + 3] = 255 * alpha;
  }
}
