// Keep these sample times in step with the nearest-pose lookup in js/art_sprites.js.
window.CLIP_PHASES = [0.1, 0.23, 0.30, 0.36, 0.41, 0.46, 0.53, 0.61, 0.72, 0.84];

// Local time always reaches rest, even for a late tail tip or the far claw.
// A cast opens slowly and holds. A strike unloads early, then rebounds.
function clipTurn(a, phase, cast, mir) {
  const delay = (a.d || 0) + (mir && a.alt ? 0.12 : 0);
  const t = (phase - delay) / (1 - delay);
  if (t <= 0 || t >= 1) return 0;
  const ease = (u) => u * u * (3 - 2 * u);
  const wind = a.wind ?? (cast ? 0.30 : 0.38);
  const load = cast ? 0.19 : 0.235, release = cast ? 0.46 : 0.445;
  const hold = cast ? 0.58 : 0.49, settle = cast ? 0.87 : 0.815;
  const rebound = a.rebound ?? (cast ? 0.035 : 0.075);
  let value;
  if (t < load) value = -wind * ease(t / load);
  else if (t < release) value = -wind + (1 + wind) * ease((t - load) / (release - load));
  else if (t < hold) value = 1;
  else if (t < settle) value = 1 - (1 + rebound) * ease((t - hold) / (settle - hold));
  else value = -rebound * (1 - ease((t - settle) / (1 - settle)));
  return (a.amp || 0) * value;
}

function poseParts(M, clip, phase) {
  // expand parts (mirror in z), build uniforms
  const parts = [];
  // Animation: a part tagged g:'name' turns about anim[name].piv around axis ax ('x'|'y'|'z') by amp*sin(2*pi*(f*phase)+ph).
  // Mirrored copies mirror the pivot and negate x/y turns (so wings flap together); alt:1 puts the copy half a cycle later.
  const ATK = clip === 'atk' || clip === 'cast', AN = (ATK ? M[clip] : M.anim) || {};
  const rotM = (ax, t) => { const c = Math.cos(t), s = Math.sin(t); return ax === 'x' ? [[1, 0, 0], [0, c, -s], [0, s, c]] : ax === 'y' ? [[c, 0, s], [0, 1, 0], [-s, 0, c]] : [[c, -s, 0], [s, c, 0], [0, 0, 1]]; };
  const mv = (A, v) => A.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
  const pose = (q, mir) => {
    let g = q.g; const seen = {};
    while (g && AN[g] && !seen[g]) {
      seen[g] = 1; const a = AN[g], piv = [a.piv[0], a.piv[1], mir ? -a.piv[2] : a.piv[2]];
      let t = ATK ? (a.basis || 0) + clipTurn(a, phase, clip === 'cast', mir) : (a.amp || 0) * Math.sin(6.2831853 * ((a.f || 1) * phase + (mir && a.alt ? 0.5 : 0)) + (a.ph || 0)) + (a.bias || 0);
      if (mir && a.ax !== 'z') t = -t;
      const A = rotM(a.ax || 'z', t), mvp = (v) => { const w = mv(A, [v[0] - piv[0], v[1] - piv[1], v[2] - piv[2]]); return [w[0] + piv[0], w[1] + piv[1], w[2] + piv[2]]; };
      if (q.c) q.c = mvp(q.c); if (q.a) { q.a = mvp(q.a); q.b = mvp(q.b); }
      q._A = q._A ? A.map((r, i) => [0, 1, 2].map((j) => r[0] * q._A[0][j] + r[1] * q._A[1][j] + r[2] * q._A[2][j])) : A;
      g = a.up; // chain to a parent group (e.g. tail tip rides on tail base)
    }
    return q;
  };
  for (const p of M.parts) { parts.push(pose(JSON.parse(JSON.stringify(p)), false)); if (p.m) { const q = JSON.parse(JSON.stringify(p)); if (q.c) q.c[2] = -q.c[2]; if (q.a) { q.a[2] = -q.a[2]; q.b[2] = -q.b[2]; } if (q.rot) { q.rot = [-q.rot[0], -q.rot[1], q.rot[2]]; } parts.push(pose(q, true)); } }
  return parts;
}

// runs in the page: MODEL → PNG data URL
window.renderModel = function (M, bg) {
  const N = 96, cv = document.getElementById('gl'), W = cv.width, gl = cv.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true });
  if (!gl) { console.error('no webgl2'); return null; }
  const parts = poseParts(M, window.CLIP, window.PHASE || 0);
  if (parts.length > N) console.error('too many parts', parts.length);
  const P = [0, 1, 2, 3, 4].map(() => new Float32Array(N * 4));
  const hex = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
  parts.forEach((p, i) => {
    const cone = !!p.a, paint = !!p.paint, type = (cone ? 1 : 0) + (paint ? 2 : 0), col = hex(p.col);
    if (cone) { P[0].set([...p.a, type], i * 4); P[1].set([...p.b, p.k == null ? 3 : p.k], i * 4); P[2].set([...col, p.gloss == null ? 0.35 : p.gloss], i * 4); P[3].set([p.ra, p.rb, 0, 0], i * 4); }
    else {
      const [ax, ay, az] = p.rot || [0, 0, 0], cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
      // R = Rz*Ry*Rx ; we need rows of R^T (world→local) = columns of R
      let R = [[cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx], [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx], [-sy, cy * sx, cy * cx]];
      if (p._A) { const A = p._A, R0 = R; R = A.map((r) => [0, 1, 2].map((j) => r[0] * R0[0][j] + r[1] * R0[1][j] + r[2] * R0[2][j])); }
      P[0].set([...p.c, type], i * 4); P[1].set([...p.r, p.k == null ? 3 : p.k], i * 4); P[2].set([...col, p.gloss == null ? 0.35 : p.gloss], i * 4);
      P[3].set([R[0][0], R[1][0], R[2][0], R[0][1]], i * 4); P[4].set([R[1][1], R[2][1], R[0][2], R[1][2]], i * 4);
      // third column z comp stored via cross product in shader
    }
  });
  const vs = `#version 300 es
in vec2 a; out vec2 uv; void main(){ uv=a; gl_Position=vec4(a,0.,1.); }`;
  const fs = `#version 300 es
precision highp float; in vec2 uv; layout(location=0) out vec4 o; layout(location=1) out vec4 od;
uniform vec4 P0[${N}],P1[${N}],P2[${N}],P3[${N}],P4[${N}]; uniform int n; uniform vec3 cam; uniform vec2 ctr; uniform float span; uniform vec3 inkC; uniform int mode;
float sdE(vec3 p, vec3 r){ float k0=length(p/r), k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-5); }
float sdC(vec3 p, vec3 a, vec3 b, float r1, float r2){ vec3 ba=b-a; float l2=dot(ba,ba), rr=r1-r2, a2=l2-rr*rr, il2=1./l2; vec3 pa=p-a; float y=dot(pa,ba), z=y-l2; vec3 q=pa*l2-ba*y; float x2=dot(q,q), y2=y*y*l2, z2=z*z*l2; float k=sign(rr)*rr*rr*x2; if(sign(z)*a2*z2>k) return sqrt(x2+z2)*il2-r2; if(sign(y)*a2*y2<k) return sqrt(x2+y2)*il2-r1; return (sqrt(x2*a2*il2)+y*rr)*il2-r1; }
float part(int i, vec3 p){ int t=int(P0[i].w); if(t==1||t==3) return sdC(p,P0[i].xyz,P1[i].xyz,P3[i].x,P3[i].y);
  vec3 c0=P3[i].xyz, c1=vec3(P3[i].w,P4[i].xy), c2=cross(c0,c1); vec3 q=p-P0[i].xyz; return sdE(vec3(dot(q,c0),dot(q,c1),dot(q,c2)),P1[i].xyz); }
float map(vec3 p, out vec4 col){ float d=1e5; col=vec4(0.);
  for(int i=0;i<n;i++){ int t=int(P0[i].w); if(t>=2) continue; float d2=part(i,p), k=max(P1[i].w,1e-3); float h=clamp(0.5+0.5*(d-d2)/k,0.,1.); d=mix(d,d2,h)-k*h*(1.-h); col=mix(col,P2[i],h); }
  return d; }
float mapd(vec3 p){ vec4 c; return map(p,c); }
vec3 nrm(vec3 p){ vec2 e=vec2(0.05,0.); return normalize(vec3(mapd(p+e.xyy)-mapd(p-e.xyy),mapd(p+e.yxy)-mapd(p-e.yxy),mapd(p+e.yyx)-mapd(p-e.yyx))); }
void main(){
  float yaw=cam.x, pit=cam.y; vec3 fw=vec3(sin(yaw)*cos(pit),-sin(pit),-cos(yaw)*cos(pit)); vec3 rt=normalize(cross(fw,vec3(0.,1.,0.))); vec3 up=cross(rt,fw);
  vec3 ro=vec3(ctr.x,ctr.y,0.)+rt*uv.x*span+up*uv.y*span-fw*300.; float t=0.; bool hit=false; vec4 col;
  for(int i=0;i<140;i++){ float d=map(ro+fw*t,col); if(d<0.03){hit=true;break;} t+=d*0.9; if(t>600.) break; }
  if(!hit){ o=vec4(0.); od=vec4(0.); return; }
  vec3 p=ro+fw*t, nn=nrm(p);
  // paint decals
  for(int i=0;i<n;i++){ int ty=int(P0[i].w); if(ty<2) continue; float d2=part(i,p); float w=1.-smoothstep(-0.25,0.25,d2); col=mix(col,P2[i],w); }
  vec3 L=normalize(-fw*0.55+up*0.75-rt*0.45), V=-fw;
  { float z=clamp(t/600.,0.,1.)*65535.; od=vec4(floor(z/256.)/255.,mod(floor(z),256.)/255.,0.,1.); }
  float dif=dot(nn,L);
  // clean cel shading: two flat tones split by the light direction only
  float lit=smoothstep(0.02,0.06,dif);
  vec3 shadeC=col.rgb*vec3(0.60,0.62,0.84), base=mix(shadeC,col.rgb,lit);
  o=vec4(pow(base,vec3(1./2.2)),1.);
}`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(pr)); return null; }
  gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  P.forEach((arr, i) => gl.uniform4fv(gl.getUniformLocation(pr, 'P' + i), arr));
  gl.uniform1i(gl.getUniformLocation(pr, 'n'), Math.min(parts.length, N));
  gl.uniform3f(gl.getUniformLocation(pr, 'cam'), M.yaw == null ? 0.5 : M.yaw, M.pitch == null ? 0.12 : M.pitch, 0);
  gl.uniform2f(gl.getUniformLocation(pr, 'ctr'), M.cx || 0, M.cy == null ? 50 : M.cy); gl.uniform1f(gl.getUniformLocation(pr, 'span'), (M.span || 75) + (M.pad || 0));
  gl.uniform3fv(gl.getUniformLocation(pr, 'inkC'), hex(M.line || '#141c3c'));
  const S2 = Math.round(W * (window.SS || 1)); gl.viewport(0, 0, S2, S2); gl.clearColor(0, 0, 0, 0);
  const fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  [0, 1].forEach((k) => { const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, S2, S2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, gl.TEXTURE_2D, tx, 0); });
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  const grab = (k) => { gl.readBuffer(gl.COLOR_ATTACHMENT0 + k); const px = new Uint8Array(S2 * S2 * 4); gl.readPixels(0, 0, S2, S2, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
  const colPx = grab(0), depPx = grab(1);
  const big = document.createElement('canvas'); big.width = big.height = S2; const bx = big.getContext('2d'), im = bx.createImageData(S2, S2), D = new Float32Array(S2 * S2);
  for (let y = 0; y < S2; y++) for (let x0 = 0; x0 < S2; x0++) { const i = (y * S2 + x0) * 4, j = ((S2 - 1 - y) * S2 + x0) * 4; D[y * S2 + x0] = depPx[j + 3] ? (depPx[j] * 256 + depPx[j + 1]) / 65535 * 600 : 1e4; im.data[i] = colPx[j]; im.data[i + 1] = colPx[j + 1]; im.data[i + 2] = colPx[j + 2]; im.data[i + 3] = colPx[j + 3]; }
  if (window.CLEAN_INK) cleanInk(M, S2, D, im.data);
  else {
    // ink: a pixel is line if something clearly nearer lies within R pixels (outer outline: background next to the model)
    const R = Math.max(1, Math.round(S2 / 640 * (M.lineW || 2.6))), T = M.lineDepth || 5, lc = (M.line || '#141c3c'), lr = parseInt(lc.slice(1, 3), 16), lg = parseInt(lc.slice(3, 5), 16), lb = parseInt(lc.slice(5, 7), 16);
    const offs = []; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= R * R && (dx || dy)) offs.push([dx, dy]);
    for (let y = 0; y < S2; y++) for (let x0 = 0; x0 < S2; x0++) {
      const d = D[y * S2 + x0]; let ink = false;
      for (const [dx, dy] of offs) { const xx = x0 + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= S2 || yy >= S2) continue; if (D[yy * S2 + xx] < d - T) { ink = true; break; } }
      if (ink) { const i = (y * S2 + x0) * 4; im.data[i] = lr; im.data[i + 1] = lg; im.data[i + 2] = lb; im.data[i + 3] = 255; }
    }
  }
  bx.putImageData(im, 0, 0);
  const c2 = document.createElement('canvas'); c2.width = c2.height = W; const x = c2.getContext('2d'); x.imageSmoothingQuality = 'high';
  if (bg) { const g = x.createLinearGradient(0, 0, 0, W); g.addColorStop(0, '#8fd0ff'); g.addColorStop(1, '#e6f6d6'); x.fillStyle = g; x.fillRect(0, 0, W, W); }
  x.drawImage(big, 0, 0, W, W);
  return c2.toDataURL('image/png');
};
