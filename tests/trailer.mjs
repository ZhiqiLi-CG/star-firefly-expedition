// Trailer recorder: node tests/trailer.mjs [--cut-only]
//   → demo/trailer_raw.webm (uncut), demo/trailer.mp4 (cut, with music), demo/trailer_shots.json
// Hard cuts on the beat (120 BPM, every shot is a whole number of beats): title, star map, ten places, the things
// a player does besides fighting (capture, mining, card game, pendants, biographies, notes, move sheets, cabin, team),
// thirteen big moves that get shorter and shorter, the codex, the end card.
// Each shot loads the page fresh and sets its state through G; choices inside a shot are real clicks.
// The music is synthesized here (own chords, own tune) and gets a low boom at every hit.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), require = createRequire(import.meta.url);
const OUT = path.join(root, 'demo'); fs.mkdirSync(OUT, { recursive: true });
const RAW = path.join(OUT, 'trailer_raw.webm'), SEGS = path.join(OUT, 'trailer_segments.json'), WAV = path.join(OUT, '.trailer_music.wav');
const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);
const BEAT = 0.5;

// ---------------------------------------------------------------- music
function music(shots, total) {
  const SR = 44100, N = Math.ceil(total * SR), L = new Float32Array(N), R = new Float32Array(N), TAU = Math.PI * 2;
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const put = (t, dur, f, pan = 0) => { const a = Math.max(0, Math.floor(t * SR)), b = Math.min(N, Math.floor((t + dur) * SR)); for (let i = a; i < b; i++) { const v = f((i - a) / SR); L[i] += v * (1 - Math.max(0, pan)); R[i] += v * (1 + Math.min(0, pan)); } };
  let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  const kick = (t, g = 1) => put(t, 0.32, (x) => Math.sin(TAU * (48 * x + 70 * (1 - Math.exp(-x * 26)) / 26)) * Math.exp(-x * 9) * 0.9 * g);
  const snare = (t, g = 1) => put(t, 0.2, (x) => (rnd() * 0.5 + Math.sin(TAU * 190 * x) * 0.3) * Math.exp(-x * 22) * 0.5 * g);
  const hat = (t, g = 1) => { let p = 0; put(t, 0.06, (x) => { const n = rnd(), v = n - p; p = n; return v * Math.exp(-x * 70) * 0.16 * g; }, 0.3); };
  const tone = (t, dur, m, g, kind, pan = 0) => { const f = hz(m); put(t, dur, (x) => {
    const rel = Math.min(1, (dur - x) / 0.04), p = TAU * f * x; let e, w;
    if (kind === 'pad') { e = Math.min(1, x / 0.08) * Math.exp(-x * 0.5); w = Math.sin(p) + 0.35 * Math.sin(2 * p + 0.3) + 0.2 * Math.sin(3 * p + 1); }
    else if (kind === 'bass') { e = Math.min(1, x / 0.008) * Math.exp(-x * 5); w = Math.sin(p) + 0.5 * Math.sin(2 * p) + 0.25 * Math.sin(3 * p); }
    else if (kind === 'flute') { e = Math.min(1, x / 0.07); const v = p + 0.9 * Math.sin(TAU * 5.2 * x) * Math.min(1, x / 0.25); w = Math.sin(v) + 0.18 * Math.sin(2 * v) + 0.06 * Math.sin(3 * v); }
    else if (kind === 'brass') { e = Math.min(1, x / 0.03) * (0.75 + 0.25 * Math.exp(-x * 4)); w = 0; for (let k = 1; k <= 7; k++) w += Math.sin(k * p) / k; w *= 0.7; }
    else if (kind === 'bell') { e = Math.exp(-x * 2.2); w = Math.sin(p) + 0.5 * Math.sin(2.76 * p) + 0.25 * Math.sin(5.4 * p); }
    else { e = Math.min(1, x / 0.005) * Math.exp(-x * 7); w = Math.sin(p) + 0.4 * Math.sin(2 * p) + 0.2 * Math.sin(3 * p); }
    return w * e * rel * g; }, pan); };
  const boom = (t) => { put(t, 0.7, (x) => (Math.sin(TAU * (36 * x + 50 * (1 - Math.exp(-x * 14)) / 14)) * 0.9 + rnd() * 0.35 * Math.exp(-x * 9)) * Math.exp(-x * 5.5) * 0.85); };
  const crash = (t, g = 1) => put(t, 1.6, (x) => rnd() * Math.exp(-x * 2.6) * 0.26 * g);
  const riser = (t, dur) => put(t, dur, (x) => { const k = x / dur; return rnd() * 0.2 * k * k + Math.sin(TAU * (110 * x + 165 * x * x / dur)) * 0.1 * k; });
  // One tune all the way through, in two dresses. Journey: F major (I – V – vi – IV), flute over a rolling arpeggio, hardly any drums.
  // Battle: the relative minor, D (i – VI – III – VII), the same tune on brass over a sixteenth-note bass and full drums.
  // Before the battle the low end drops out for a beat under a riser; the last move gets the same gap, then the biggest hit.
  const MAJ = [[53, 57, 60], [48, 52, 55], [50, 53, 57], [46, 50, 53]], MIN = [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]];
  const TMAJ = [[72, 0, 77, 81, 0, 79, 77, 0], [76, 0, 72, 76, 0, 79, 76, 0], [74, 0, 77, 81, 0, 84, 81, 0], [77, 0, 74, 70, 0, 74, 77, 0]]; // eighth notes, 0 = rest
  const TMIN = [[74, 0, 77, 81, 0, 79, 77, 0], [74, 0, 70, 74, 0, 77, 74, 0], [72, 0, 77, 81, 0, 84, 81, 0], [79, 0, 76, 72, 0, 76, 79, 0]];
  const at = (label) => shots.find((s) => s.label.startsWith(label));
  const tScene = at('场景').at, tPlay = at('玩法').at, tMove = at('招式').at, tCodex = at('图鉴').at, tEnd = at('片尾').at;
  const links = shots.filter((s) => s.label.includes('联携')), tLink = links.length ? links[0].at : tCodex;
  const fin = shots.filter((s) => s.label.startsWith('招式')).pop(), tFinal = fin.at;
  const sec = (t) => t < tScene ? 'intro' : t < tPlay ? 'travel' : t < tMove ? 'play' : t < tLink ? 'battle' : t < tCodex ? 'climax' : 'codex';
  const muted = (t) => (t >= tMove - BEAT && t < tMove) || (t >= tFinal - BEAT && t < tFinal);
  const len = (row, pos) => { let n = 1; while (pos + n < 8 && !row[pos + n]) n++; return n * BEAT / 2; };
  for (let e = 0; e * BEAT / 2 < tEnd; e++) {
    const t = e * BEAT / 2, bar = Math.floor(e / 8), pos = e % 8, s = sec(t); if (muted(t)) continue;
    const major = s === 'intro' || s === 'travel' || s === 'play' || s === 'codex', ch = (major ? MAJ : MIN)[bar % 4], row = (major ? TMAJ : TMIN)[bar % 4], tn = row[pos];
    if (pos % 2 === 0) ch.forEach((m, i) => tone(t, BEAT * 1.05, m + 12, { intro: 0.08, travel: 0.065, play: 0.045, battle: 0.045, climax: 0.06, codex: 0.075 }[s], 'pad', i === 0 ? 0 : i === 1 ? 0.4 : -0.4));
    if (s === 'intro') { if (tn && (pos === 0 || pos === 3)) tone(t, 1.4, tn, 0.07, 'bell', 0.2); }
    if (s === 'travel' || s === 'codex') {
      tone(t, 0.22, ch[[0, 1, 2, 1, 0, 2, 1, 2][pos]] + 24, 0.045, 'pluck', pos % 2 ? 0.5 : -0.5);
      if (tn) tone(t, len(row, pos) * 0.96, tn, 0.1, 'flute', 0.1);
      if (pos === 0) tone(t, 0.9, ch[0] - 12, 0.17, 'bass'); if (pos === 4) tone(t, 0.9, ch[2] - 12, 0.13, 'bass');
      if (pos === 0) kick(t, 0.5); if (pos % 2) hat(t, 0.45);
      if (s === 'codex') { if (tn) tone(t, 0.9, tn + 12, 0.035, 'bell', -0.3); if (pos === 4) kick(t, 0.45); }
    }
    if (s === 'play') {
      if (pos === 0 || pos === 3 || pos === 6) tone(t, 0.18, ch[0] - 12, 0.19, 'bass');
      if (pos % 2) ch.forEach((m, i) => tone(t, 0.12, m + 12, 0.045, 'pluck', i - 1));
      if (tn) tone(t, 0.3, tn, 0.1, 'pluck', 0.15);
      if (pos === 0 || pos === 4) kick(t, 0.8); if (pos === 2 || pos === 6) snare(t, 0.55); hat(t, pos % 2 ? 0.7 : 1);
    }
    if (s === 'battle' || s === 'climax') {
      const top = s === 'climax';
      tone(t, 0.12, ch[0] - 12, 0.17, 'bass'); tone(t + BEAT / 4, 0.12, ch[0] - (pos % 4 === 3 ? 5 : 0), 0.13, 'bass');
      if (pos % 2 === 0) kick(t, 1); if (pos === 2 || pos === 6) snare(t, 1); hat(t, 1); hat(t + BEAT / 4, 0.6);
      tone(t, 0.2, ch[[0, 1, 2, 1, 0, 2, 1, 2][pos]] + 24, 0.035, 'pluck', pos % 2 ? 0.5 : -0.5);
      if (tn) { tone(t, len(row, pos) * 0.94, tn - 12, 0.085, 'brass', -0.1); if (top) tone(t, len(row, pos) * 0.94, tn, 0.05, 'brass', 0.25); }
      if (top && pos === 0) tone(t, BEAT * 4, ch[2] + 24, 0.035, 'flute', -0.3);
      if (bar % 4 === 3 && pos === 6) for (let k = 0; k < 4; k++) snare(t + k * BEAT / 4, 0.5 + k * 0.12);
    }
  }
  crash(tScene, 0.5); riser(tMove - 2, 2); for (let k = 0; k < 4; k++) snare(tMove - BEAT + k * BEAT / 4, 0.45 + k * 0.15); crash(tMove); boom(tMove);
  for (const l of links) crash(l.at, 0.8); riser(tFinal - 1, 1); crash(tFinal);
  for (const s of shots) if (s.hit != null) boom(s.at + s.hit);
  [41, 48, 53, 57, 60, 65, 69].forEach((m, i) => tone(tEnd, total - tEnd, m, 0.09, 'pad', (i % 3 - 1) * 0.4)); tone(tEnd, 2.5, 77, 0.07, 'bell'); boom(tEnd);
  const buf = Buffer.alloc(44 + N * 4), fadeA = total - 0.9;
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { const t = i / SR, g = Math.min(1, t / 0.4) * Math.min(1, Math.max(0, (total - t) / (total - fadeA))); buf.writeInt16LE(Math.round(Math.tanh(L[i] * 1.25) * g * 30000), 44 + i * 4); buf.writeInt16LE(Math.round(Math.tanh(R[i] * 1.25) * g * 30000), 46 + i * 4); }
  fs.writeFileSync(WAV, buf);
}

// ---------------------------------------------------------------- cutting (ffmpeg)
function cutVideo() {
  const { segs } = JSON.parse(fs.readFileSync(SEGS, 'utf8')), n = segs.length;
  let t = 0; const shots = segs.map((s) => { const r = { at: +t.toFixed(2), len: +(s.b - s.a).toFixed(2), label: s.label }; if (s.hit != null) r.hit = +s.hit.toFixed(2); t += s.b - s.a; return r; });
  const total = t; music(shots, total);
  const parts = segs.map((s, i) => `[0:v]trim=start=${s.a.toFixed(3)}:end=${s.b.toFixed(3)},setpts=PTS-STARTPTS,fps=30[v${i}]`);
  const graph = parts.join(';') + ';' + segs.map((_, i) => `[v${i}]`).join('') + `concat=n=${n}:v=1:a=0,fade=t=in:st=0:d=0.4,fade=t=out:st=${(total - 0.8).toFixed(2)}:d=0.8[out]`;
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-threads', '2', '-i', RAW, '-i', WAV, '-filter_complex', graph, '-map', '[out]', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-t', total.toFixed(2), '-movflags', '+faststart', '-threads', '2', path.join(OUT, 'trailer.mp4')], { stdio: 'inherit' });
  fs.rmSync(WAV, { force: true });
  fs.writeFileSync(path.join(OUT, 'trailer_shots.json'), JSON.stringify({ total: +total.toFixed(2), shots }, null, 1));
  log('cut total', total.toFixed(1), 's'); shots.forEach((s) => log(`  ${s.at.toFixed(1).padStart(6)}s  +${s.len.toFixed(1).padStart(4)}s  ${s.label}`));
}
if (process.argv.includes('--cut-only')) { cutVideo(); process.exit(0); }

// ---------------------------------------------------------------- browser + server
const pw = require(path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'));
let chrome; const base = path.join(os.homedir(), '.cache/ms-playwright');
const walk = (d, n) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory() && n < 4) walk(p, n + 1); else if (/^(headless_shell|chrome|chrome-headless-shell)$/.test(f)) chrome = chrome || p; } };
for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) walk(path.join(base, d), 0);
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(root, u), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': MIME[path.extname(u)] || 'application/octet-stream' }); r.end(d); } }); });
await new Promise((r) => srv.listen(0, r));
const vdir = path.join(OUT, '.rec_trailer'); fs.rmSync(vdir, { recursive: true, force: true }); fs.mkdirSync(vdir, { recursive: true });
const browser = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 600 }, recordVideo: { dir: vdir, size: { width: 960, height: 600 } } });
const page = await ctx.newPage(); const T0 = Date.now(), errs = [];
page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' && !/404|ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
await page.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
const now = () => (Date.now() - T0) / 1000, segs = [], sleep = (ms) => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a);
// a shot of exactly `len` seconds starting at `a`; waits until that much has been recorded
const seg = async (label, a, len, hit) => { const b = a + len; if (now() < b + 0.15) await sleep((b + 0.15 - now()) * 1000); segs.push({ a, b, label, hit }); log(label, len.toFixed(1)); };
const url = `http://localhost:${srv.address().port}/`;
const TEAM = ['legend_apex', 'shade_1c', 'gear_1c', 'chime_1c', 'frost_1c', 'venom_3b'];
// fresh page: a started game late in the journey, quiet notices, every place open
async function fresh(team = ['star_1c']) {
  await page.goto(url); await sleep(600);
  await ev((team) => {
    G.ui.toast = () => null; G.S.started = true; G.S.flags.ship_intro = 1; G.S.team.length = 0; G.S.coins = 88888;
    for (const p of (G.allPlanets ? G.allPlanets() : [])) G.S.flags['boss_' + (p.id || p)] = 1;
    for (const id in G.SPECIES) { G.S.seen[id] = 1; G.S.caught[id] = 1; }
    for (const id in G.ITEMS || {}) if (/^ore_/.test(id)) G.S.bag[id] = 30;
    for (const sp of team) if (G.SPECIES[sp]) G.addMon(G.makeMon(sp, 60));
    const css = document.createElement('style');
    css.textContent = `#tr-end{position:absolute;inset:0;z-index:9200;pointer-events:none;opacity:0;transition:opacity .7s;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:radial-gradient(ellipse at center,rgba(6,10,30,.55),rgba(4,6,20,.9) 80%)}
#tr-end.on{opacity:1}#tr-end .t{font:900 92px "LXGW WenKai GB Lite","Noto Sans SC",sans-serif;color:#ffe27a;letter-spacing:16px;text-shadow:0 0 34px rgba(255,214,90,.85),0 5px 0 #6b4a00}
#tr-end .s{font:700 26px "LXGW WenKai GB Lite","Noto Sans SC",sans-serif;color:#bff7ec;letter-spacing:5px}#tr-end .e{font:700 18px sans-serif;color:#9fb4e8;letter-spacing:6px}
body.tr-clean .bt-hide{visibility:hidden!important}`;
    document.head.appendChild(css);
  }, team);
}
const menuUp = async () => { for (let i = 0; i < 400; i++) { if (await page.locator('.bt-menu button', { hasText: '技能' }).count()) return; await page.mouse.click(480, 520); await sleep(40); } };
// hide the message box at the bottom of the battle screen (the plates with names and health stay)
const cleanBattle = () => ev(() => { let e = document.querySelector('.bt-msg'); while (e && e.parentElement && e.parentElement.id !== 'ui' && e.parentElement.getBoundingClientRect().top > 380) e = e.parentElement; if (e) e.classList.add('bt-hide'); document.body.classList.add('tr-clean'); });

// 1 title · 2 star map
await page.goto(url); await sleep(900); await seg('标题', now(), 3);
await fresh(); await ev(() => G.go('starmap')); await sleep(900);
{ const a = now(); await page.mouse.move(300, 300); await sleep(700); await page.mouse.move(700, 260, { steps: 18 }); await seg('星图', a, 3); }

// 3 places, the cuts speed up
const PLACES = [['verda', 1, 620, 430], ['marea', 2, 560, 440], ['pyra', 3, 520, 450], ['glacia', 1, 600, 430], ['mire', 1, 620, 440], ['ferra', 1, 600, 470], ['umbra', 1, 560, 440], ['agon', 1, 600, 450], ['sona', 2, 620, 430], ['nebula', 3, 520, 450]];
for (const [i, [planet, n, x, y]] of PLACES.entries()) {
  await fresh();
  const ok = await ev(({ planet, n }) => { const p = (G.PLANETS && G.PLANETS[planet]) || (G.allPlanets ? G.allPlanets() : []).find((q) => q && q.id === planet); if (!p || !p.areas) return false; G.go('world', { planet, area: p.areas[n - 1].id }); return true; }, { planet, n });
  if (!ok) { log('no planet', planet); continue; }
  await sleep(3600); const a = now(); await page.mouse.click(x, y); await seg('场景 ' + planet + '_' + n, a, i < 4 ? 1.5 : 1);
}

// 4 what a player does besides fighting
{ // a capture, thrown with a real click in the bag
  await fresh(['tide_1c']);
  await ev(() => { const f = G.makeMon('shade_2a', 42); f.hp = Math.max(1, Math.floor(f.hp * 0.08)); G.S.bag.capsule = 9; G.startBattle({ kind: 'wild', foes: [f], canCatch: true, canRun: true, backdrop: { theme: 'dusk', variant: 1 } }); });
  await menuUp(); await sleep(400);
  try {
    await page.locator('.bt-menu button', { hasText: '背包' }).first().click(); await sleep(450);
    const a = now(); await page.locator('.bt-row', { hasText: '胶囊' }).first().click({ timeout: 3000 }); await sleep(150); await cleanBattle(); await seg('玩法 收容', a + 0.2, 3.5);
  } catch (e) { log('capture shot failed', String(e).slice(0, 80)); }
}
// the four newer ways to play, each entered at its key moment through the module's own demo entry
const DEMOS = [
  ['同行 凝桥', () => G.follow.demo('nebula', 'nebula_1', 'frost_2b'), 700, 3.5], ['同行 唤电', () => G.follow.demo('aeris', 'aeris_1', 'bolt_1c'), 700, 3],
  ['天象 云鲸过境', () => G.sky.demo('aeris', 'aeris_whale', { card: false }), 2600, 3], ['天象 坠日', () => G.sky.demo('pyra', 'pyra_twin', { card: false }), 2600, 2.5], ['天象 天海倒悬', () => G.sky.demo('marea', 'marea_sea', { card: false }), 2600, 2.5],
  ['裂隙巡航', () => G.rift.demo(), 1600, 3],
];
for (const [name, open, wait, len] of DEMOS) {
  await fresh(TEAM);
  const ok = await ev((src) => { try { (0, eval)('(' + src + ')')(); return true; } catch (e) { return String(e); } }, open.toString());
  if (ok !== true) { log('skip demo', name, ok); continue; }
  await sleep(wait); const a = now();
  if (name === '裂隙巡航') { await page.mouse.move(440, 250); await sleep(900); await page.mouse.move(600, 320, { steps: 12 }); await sleep(700); await page.mouse.move(690, 240, { steps: 12 }); }
  await seg('玩法 ' + name, a, len);
}
// the older side games, shown while being played
const PLAY = [['钻探', () => G.extras.find((x) => x.id === 'mining').open(), 2.5, /开始钻探|再来一局/], ['翻牌', () => G.extras.find((x) => x.id === 'match').open(), 2, '标准'], ['小屋', () => G.extras.find((x) => x.id === 'cabin').open(), 1.5, null]];
for (const [name, open, len, pre] of PLAY) {
  await fresh(TEAM); await ev(() => G.go('ship', { room: 'bridge' })); await sleep(500);
  const ok = await ev((src) => { try { (0, eval)('(' + src + ')')(); return true; } catch (e) { return String(e); } }, open.toString());
  if (ok !== true) { log('skip play', name, ok); continue; }
  await sleep(1100);
  for (let i = 0; i < 12; i++) { if (!(await ev(() => !!document.querySelector('.ui-dialog-wrap')))) break; await page.keyboard.press('Space'); await sleep(150); }
  if (pre) { try { await page.locator('#ui button', { hasText: pre }).filter({ visible: true }).first().click({ timeout: 2000 }); } catch (e) { log('no start button', name); } await sleep(700); }
  const spots = await ev(() => { const top = [...document.querySelectorAll('#ui .ui-back')].pop(); if (!top) return []; const out = []; for (const e of top.querySelectorAll('button, [role=button], .card, td, div')) { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); if (cs.cursor === 'pointer' && r.width >= 22 && r.width <= 150 && r.height >= 22 && r.height <= 150 && r.top > 90 && r.bottom < 540 && !/关闭|返回|离开|×|✕/.test(e.textContent || '')) out.push([r.x + r.width / 2, r.y + r.height / 2]); } return out; });
  if (name === '钻探') { const r = await ev(() => { const c = [...document.querySelectorAll('#ui canvas')].pop(); if (!c) return null; const b = c.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; }); spots.length = 0; if (r) for (const [u, v] of [[0.3, 0.3], [0.36, 0.3], [0.36, 0.42], [0.5, 0.5], [0.56, 0.5], [0.56, 0.62], [0.7, 0.4], [0.7, 0.52]]) spots.push([r[0] + r[2] * u, r[1] + r[3] * v]); }
  const a = now(), pick = name === '钻探' ? spots : spots.length ? [0.15, 0.4, 0.62, 0.85].map((k) => spots[Math.floor(spots.length * k)]) : [];
  await page.mouse.move(480, 320); for (const [x, y] of pick) { await sleep(len * 1000 / (pick.length + 1)); await page.mouse.move(x, y, { steps: 4 }); await page.mouse.click(x, y); }
  await seg('玩法 ' + name, a, len);
}

// two creatures strike together
const linkShot = async (spA, spB, foe, len) => {
  await fresh([]); const ok = await ev(({ spA, spB, foe }) => { try { G.link.demo(spA, spB, foe); return true; } catch (e) { return String(e); } }, { spA, spB, foe });
  if (ok !== true) { log('skip link', spA, spB, ok); return; }
  for (let k = 0; k < 300 && !(await ev(() => G.link.ready())); k++) await sleep(60);
  await sleep(300); await page.keyboard.press('l'); await sleep(350);
  if (!(await ev(() => !!G.link.cine()))) { try { await page.locator('.lk-row, .lk-it').filter({ visible: true }).first().click({ timeout: 2000 }); } catch (e) {} }
  let c = null; for (let k = 0; k < 80 && !c; k++) { await sleep(50); c = await ev(() => G.link.cine()); }
  if (!c) { log('no link sequence', spA, spB); return; }
  const t0 = now() - c.t, a = t0 + Math.max(0.05, c.hit + 1.0 - len); await seg(`招式 联携 ${spA}+${spB}`, a, len, t0 + c.hit - a);
};

// 5 big moves: 3 s, then 2.5 s, then 2 s each, and the last one longer
const FIGHTS = [
  ['flame_1c', null, 'moss_2c', 'volcano', 0], ['frost_1c', 'frost_longnight', 'brawl_4x', 'ice', 2], ['shade_1c', 'shade_moongulp', 'frost_3b', 'dusk', 2], ['gear_1c', 'gear_redline', 'venom_4x', 'wreck', 1],
  ['chime_1c', 'chime_finale', 'shade_4x', 'dune', 2], ['venom_3b', 'venom_thousand', 'gear_4x', 'swamp', 2], ['brawl_1c', 'brawl_verdict', 'frost_4x', 'arena', 2], ['legend_mantis', 'mantis_eclipse', 'rock_1c', 'canyon', 0],
  ['legend_ray', 'ray_curtain', 'gale_1c', 'sky', 0], ['legend_bell', 'lbell_toll', 'flame_2c', 'ocean', 0], ['legend_tort', 'tort_tread', 'bolt_1c', 'canyon', 1], ['star_4x', 'star_nova', 'chime_4x', 'nebula', 1],
  ['legend_apex', 'apex_align', 'shade_4x', 'nebula', 2],
];
for (const [i, [sp, move, foe, theme, variant]] of FIGHTS.entries()) {
  if (i === FIGHTS.length - 1) { await linkShot('chime_1c', 'tide_1c', 'flame_1c', 3.5); await linkShot('flame_1c', 'star_1c', 'gale_1c', 4); }
  await fresh([]);
  const mv = await ev(({ sp, move, foe, backdrop }) => {
    if (!G.SPECIES[sp] || !G.SPECIES[foe]) return null;
    const m = G.makeMon(sp, 80); if (move && G.MOVES[move]) m.moves = [{ id: move, pp: 40 }]; else m.moves = [m.moves.slice().sort((a, b) => (G.MOVES[b.id].pow || 0) - (G.MOVES[a.id].pow || 0))[0]];
    const id = m.moves[0].id, make = G.MoveFx.make; window.__fx = null;
    G.MOVES[id].acc = 100; // the trailer shows the move landing; this is the recording page only, game data is untouched
    G.MoveFx.make = (...a) => { const fx = make(...a); if (a[0] === id && !window.__fx) window.__fx = { t: performance.now(), hit: fx.hit, end: fx.end }; return fx; };
    G.addMon(m); const f = G.makeMon(foe, 60); f.moves = [{ id: 'c_harden', pp: 40 }];
    G.startBattle({ kind: 'wild', foes: [f], canCatch: false, canRun: false, backdrop }); return id;
  }, { sp, move, foe, backdrop: { theme, variant } });
  if (!mv) { log('skip', sp, foe); continue; }
  await menuUp(); await sleep(900);
  await page.locator('.bt-menu button', { hasText: '技能' }).first().click(); await sleep(350); await page.locator('.bt-menu .bt-mv').first().click(); await sleep(60); await cleanBattle();
  let fx = null; for (let k = 0; k < 240 && !fx; k++) { await sleep(50); fx = await ev(() => window.__fx && { el: (performance.now() - window.__fx.t) / 1000, hit: window.__fx.hit, end: window.__fx.end }); }
  if (!fx) { log('no fx', sp, mv); continue; }
  const len = i === FIGHTS.length - 1 ? 4 : i < 4 ? 3 : i < 8 ? 2.5 : 2, t0 = now() - fx.el;
  const a = t0 + Math.max(-0.25, fx.hit + 0.95 - len); // start just before the wind-up, or later when the hit would fall outside the shot
  await seg(`招式 ${sp} ${mv}`, a, len, t0 + fx.hit - a);
}

// 6 codex · 7 end card
await fresh(); await ev(() => G.go('ship', { room: 'bridge' })); await sleep(700); await ev(() => G.panels.codex()); await sleep(900);
{ const a = now(); await page.mouse.move(480, 380); await sleep(500); for (let i = 0; i < 16; i++) { await page.mouse.wheel(0, 300); await sleep(120); } await seg('图鉴', a, 3); }
await fresh(); await ev(() => { G.go('starmap'); const n = Object.keys(G.SPECIES).length, e = document.createElement('div'); e.id = 'tr-end'; e.innerHTML = `<div class="t">星萤远征</div><div class="s">${n} 种星灵 · 13 处星域 · 14 系</div><div class="e">STAR FIREFLY EXPEDITION</div>`; document.getElementById('wrap').appendChild(e); });
await sleep(900); { const a = now(); await sleep(250); await ev(() => document.getElementById('tr-end').classList.add('on')); await seg('片尾', a, 4.5); }
await page.close(); await ctx.close();
const vf = fs.readdirSync(vdir).find((f) => f.endsWith('.webm')); fs.renameSync(path.join(vdir, vf), RAW); fs.rmSync(vdir, { recursive: true, force: true });
fs.writeFileSync(SEGS, JSON.stringify({ errs, segs }, null, 1)); log('errs', JSON.stringify(errs));
await browser.close(); srv.close(); cutVideo();
