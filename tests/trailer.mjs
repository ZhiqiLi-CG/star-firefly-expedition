// Trailer recorder and cutter for 星萤远征.
//   node tests/trailer.mjs                 record every take, then cut both films
//   node tests/trailer.mjs --only=ice,whale   record these takes again, then cut
//   node tests/trailer.mjs --cut-only [--short | --main]
//   --no-cut records only; --only=captions draws the captions again after a text change
//   → demo/trailer.mp4 (main, 60 s), demo/trailer_short.mp4 (20 s), demo/trailer_shots.json, takes in demo/.takes
// The page runs on a stepped clock: timers, animation frames and CSS animations advance 1/30 s, then the picture is taken.
// So a take is smooth and has the same timing on a busy machine. Everything seen is the real game, driven by real mouse and
// key input; the pointer is drawn into the page because a headless browser does not show one.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), require = createRequire(import.meta.url);
const OUT = path.join(root, 'demo'), TAKES = path.join(OUT, '.takes'); fs.mkdirSync(TAKES, { recursive: true });
const arg = (n) => { const a = process.argv.find((x) => x === '--' + n || x.startsWith('--' + n + '=')); return a ? a.split('=')[1] || true : null; };
const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);
const FPS = 30, BEAT = 0.5, W = 1440, H = 900, K = W / 960; // positions below are the game's own 960x600

// ---------------------------------------------------------------- music
// One tune all the way through, written for this game: F major (I – V – vi – IV) on a flute while travelling, the relative minor on
// brass over a sixteenth-note bass when it is a fight. Each shot names the dress it wants (`mood`); the tune starts again with each dress.
const LEVEL = { open: -19, journey: -18, quiet: -21, dusk: -16.5, warm: -18.5, step1: -15.5, step2: -14, climax: -10.9, ask: -20, end: -18 }; // mean loudness in dB
function music(shots, total, file) {
  const SR = 44100, N = Math.ceil(total * SR), L = new Float32Array(N), R = new Float32Array(N), TAU = Math.PI * 2, E8 = BEAT / 2;
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const put = (t, dur, f, pan = 0) => { const a = Math.max(0, Math.floor(t * SR)), b = Math.min(N, Math.floor((t + dur) * SR)); for (let i = a; i < b; i++) { const v = f((i - a) / SR); L[i] += v * (1 - Math.max(0, pan)); R[i] += v * (1 + Math.min(0, pan)); } };
  let seed = 7; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  const kick = (t, g = 1) => put(t, 0.32, (x) => Math.sin(TAU * (48 * x + 70 * (1 - Math.exp(-x * 26)) / 26)) * Math.exp(-x * 9) * 0.9 * g);
  const tom = (t, g = 1) => put(t, 0.6, (x) => Math.sin(TAU * (62 * x + 40 * (1 - Math.exp(-x * 18)) / 18)) * Math.exp(-x * 6) * 0.8 * g);
  const snare = (t, g = 1) => put(t, 0.2, (x) => (rnd() * 0.5 + Math.sin(TAU * 190 * x) * 0.3) * Math.exp(-x * 22) * 0.5 * g);
  const hat = (t, g = 1) => { let p = 0; put(t, 0.06, (x) => { const n = rnd(), v = n - p; p = n; return v * Math.exp(-x * 70) * 0.16 * g; }, 0.3); };
  const tone = (t, dur, m, g, kind, pan = 0) => { const f = hz(m); put(t, dur, (x) => {
    const rel = Math.min(1, (dur - x) / 0.04), p = TAU * f * x; let e, w;
    if (kind === 'pad') { e = Math.min(1, x / 0.08) * Math.exp(-x * 0.5); w = Math.sin(p) + 0.35 * Math.sin(2 * p + 0.3) + 0.2 * Math.sin(3 * p + 1); }
    else if (kind === 'bass') { e = Math.min(1, x / 0.008) * Math.exp(-x * 5); w = Math.sin(p) + 0.5 * Math.sin(2 * p) + 0.25 * Math.sin(3 * p); }
    else if (kind === 'flute') { e = Math.min(1, x / 0.05); const v = p + 0.9 * Math.sin(TAU * 5.2 * x) * Math.min(1, x / 0.25); w = Math.sin(v) + 0.18 * Math.sin(2 * v) + 0.06 * Math.sin(3 * v) + rnd() * 0.02; }
    else if (kind === 'brass') { e = Math.min(1, x / 0.03) * (0.75 + 0.25 * Math.exp(-x * 4)); w = 0; for (let k = 1; k <= 7; k++) w += Math.sin(k * p) / k; w *= 0.7; }
    else if (kind === 'bell') { e = Math.exp(-x * 2.2); w = Math.sin(p) + 0.5 * Math.sin(2.76 * p) + 0.25 * Math.sin(5.4 * p); }
    else { e = Math.min(1, x / 0.005) * Math.exp(-x * 7); w = Math.sin(p) + 0.4 * Math.sin(2 * p) + 0.2 * Math.sin(3 * p); }
    return w * e * rel * g; }, pan); };
  const boom = (t, g = 1) => put(t, 0.8, (x) => (Math.sin(TAU * (36 * x + 50 * (1 - Math.exp(-x * 14)) / 14)) * 0.9 + rnd() * 0.35 * Math.exp(-x * 9)) * Math.exp(-x * 5) * 0.85 * g);
  const crash = (t, g = 1) => put(t, 1.6, (x) => rnd() * Math.exp(-x * 2.6) * 0.26 * g);
  const riser = (t, dur, g = 1) => put(t, dur, (x) => { const k = x / dur; return (rnd() * 0.2 * k * k + Math.sin(TAU * (110 * x + 165 * x * x / dur)) * 0.1 * k) * g; });
  const MAJ = [[53, 57, 60], [48, 52, 55], [50, 53, 57], [46, 50, 53]], MIN = [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]];
  const TMAJ = [[72, 0, 77, 81, 0, 79, 77, 0], [76, 0, 72, 76, 0, 79, 76, 0], [74, 0, 77, 81, 0, 84, 81, 0], [77, 0, 74, 70, 0, 74, 77, 0]]; // eighth notes, 0 = rest
  const TMIN = [[74, 0, 77, 81, 0, 79, 77, 0], [74, 0, 70, 74, 0, 77, 74, 0], [72, 0, 77, 81, 0, 84, 81, 0], [79, 0, 76, 72, 0, 76, 79, 0]];
  const len = (row, pos) => { let n = 1; while (pos + n < 8 && !row[pos + n]) n++; return n * E8; };
  const secs = []; for (const s of shots) { const q = secs[secs.length - 1], minor = /dusk|step|climax/.test(s.mood); if (q && q.mood === s.mood) q.b = s.at + s.len; else secs.push({ mood: s.mood, a: s.at, b: s.at + s.len, from: q && q.minor === minor && minor && /step|climax/.test(q.mood) && /step|climax/.test(s.mood) ? q.from : s.at, minor }); }
  const hush = shots.filter((s) => s.hush).map((s) => [s.at + s.len - s.hush, s.at + s.len]), muted = (t) => hush.some(([a, b]) => t >= a - 0.01 && t < b - 0.01);
  for (const s of secs) for (let t = s.a; t < s.b - 0.01; t += E8) {
    if (muted(t)) continue; const e = Math.round((t - s.from) / E8), bar = Math.floor(e / 8), pos = e % 8, m = s.mood, ch = (s.minor ? MIN : MAJ)[bar % 4], row = (s.minor ? TMIN : TMAJ)[bar % 4], tn = row[pos], arp = ch[[0, 1, 2, 1, 0, 2, 1, 2][pos]] + 24;
    const pad = { open: 0.05, journey: 0.06, quiet: 0.055, dusk: 0.06, warm: 0.055, step1: 0.045, step2: 0.05, climax: 0.06, ask: 0.03 }[m]; if (m === 'end') continue;
    if (pos % 2 === 0) ch.forEach((n, i) => tone(t, BEAT * 1.05, n + 12, pad, 'pad', i === 0 ? 0 : i === 1 ? 0.4 : -0.4));
    if (/open|journey|quiet|ask/.test(m) && tn) tone(t, Math.min(len(row, pos) * 0.96, s.b - t), tn, m === 'ask' ? 0.13 : 0.12, 'flute', 0.1);
    if (/open|journey/.test(m)) tone(t, 0.22, arp, 0.045, 'pluck', pos % 2 ? 0.5 : -0.5);
    if (m === 'journey') { if (pos === 0) tone(t, 0.9, ch[0] - 12, 0.17, 'bass'); if (pos === 4) tone(t, 0.9, ch[2] - 12, 0.13, 'bass'); if (pos === 0 || pos === 4) kick(t, 0.45); if (pos === 2 || pos === 6) snare(t, 0.22); if (pos % 2) hat(t, 0.5); }
    if (m === 'quiet' && pos === 0) tone(t, 1.6, ch[0] + 24, 0.05, 'bell', -0.3);
    if (m === 'dusk') { if (pos === 0 || pos === 3 || pos === 6) tom(t, pos ? 0.6 : 0.95); if (pos % 2 === 0) tone(t, 0.3, ch[0] - 12, 0.15, 'bass'); tone(t, 0.2, arp - 12, 0.05, 'pluck', pos % 2 ? 0.5 : -0.5); if (tn) tone(t, len(row, pos) * 0.94, tn - 12, 0.07, 'flute', 0.1); hat(t, 0.45); }
    if (m === 'warm') { if (tn) { tone(t, 0.5, tn, 0.1, 'pluck', 0.15); tone(t, 1, tn + 12, 0.03, 'bell', -0.3); } tone(t, 0.16, arp, 0.04, 'pluck', pos % 2 ? 0.5 : -0.5); if (pos === 0 || pos === 5) tone(t, 0.5, ch[0] - 12, 0.15, 'bass'); if (pos === 0) kick(t, 0.4); }
    if (/step|climax/.test(m)) {
      const k = m === 'step1' ? 0 : m === 'step2' ? 1 : 2; tone(t, 0.12, ch[0] - 12, 0.17, 'bass'); if (k) tone(t + E8 / 2, 0.12, ch[0] - (pos % 4 === 3 ? 5 : 0), 0.13, 'bass');
      if (pos % (k ? 2 : 4) === 0) kick(t, 1); if (pos === 2 || pos === 6) snare(t, k ? 1 : 0.7); hat(t, 1); if (k) hat(t + E8 / 2, 0.6); tone(t, 0.2, arp, 0.035, 'pluck', pos % 2 ? 0.5 : -0.5);
      if (tn) { tone(t, len(row, pos) * 0.94, tn - 12, k ? 0.085 : 0.05, 'brass', -0.1); if (k > 1) tone(t, len(row, pos) * 0.94, tn, 0.05, 'brass', 0.25); } if (k > 1 && pos === 0) tone(t, BEAT * 4, ch[2] + 24, 0.035, 'flute', -0.3);
    }
  }
  // each dress to its level
  const g = secs.map((s) => { const a = Math.floor(s.a * SR), b = Math.min(N, Math.floor(s.b * SR)); if (s.mood === 'end') return 1; let q = 0, n = 0; for (let i = a; i < b; i++) { const v = L[i] * L[i] + R[i] * R[i]; if (v > 1e-7) { q += v / 2; n++; } } return 10 ** (LEVEL[s.mood] / 20) / Math.sqrt(q / Math.max(1, n)); });
  secs.forEach((s, j) => { const a = Math.floor(s.a * SR), b = Math.min(N, Math.floor(s.b * SR)); for (let i = a; i < b; i++) { const w = Math.min(1, (i - a) / (0.03 * SR)), v = j ? g[j - 1] + (g[j] - g[j - 1]) * w : g[j]; L[i] *= v; R[i] *= v; } });
  // accents: a boom on every hit, a small bell figure when something good happens, a tick on every click
  for (const s of shots) { const loud = 10 ** ((LEVEL[s.mood] + 15) / 20);
    if (s.hit != null) { boom(s.at + s.hit, Math.min(0.95, 0.62 * loud)); if (/step2|climax/.test(s.mood)) crash(s.at + s.hit, 0.6); }
    if (s.bell != null) [77, 81, 84, 89].forEach((m, i) => tone(s.at + s.bell + i * 0.07, 1.4, m, 0.075, 'bell', i % 2 ? 0.4 : -0.4));
    if (s.tick != null) put(s.at + s.tick, 0.05, (x) => Math.sin(TAU * 1500 * x) * Math.exp(-x * 90) * 0.22);
    if (s.rise) riser(s.at + s.len - (s.hush || 0) - s.rise, s.rise, 0.9); }
  const end = secs.find((s) => s.mood === 'end'); if (end) { [41, 48, 53, 57, 60, 65, 69].forEach((m, i) => tone(end.a, total - end.a, m, 0.11, 'pad', (i % 3 - 1) * 0.4)); [[72, 0], [77, 0.5], [81, 1]].forEach(([m, d]) => tone(end.a + d, d === 1 ? 1.8 : 0.5, m, 0.12, 'flute', 0.1)); tone(end.a, 2.5, 77, 0.05, 'bell'); }
  const buf = Buffer.alloc(44 + N * 4), fadeA = total - 0.9, soft = (v) => (Math.abs(v) < 0.42 ? v : Math.sign(v) * (0.42 + 0.24 * Math.tanh((Math.abs(v) - 0.42) / 0.24)));
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { const t = i / SR, f = Math.min(1, t / 0.03) * Math.min(1, Math.max(0, (total - t) / (total - fadeA))); buf.writeInt16LE(Math.round(soft(L[i]) * f * 32000), 44 + i * 4); buf.writeInt16LE(Math.round(soft(R[i]) * f * 32000), 46 + i * 4); }
  fs.writeFileSync(file, buf);
}
// ---------------------------------------------------------------- the two cuts
// t take · a where the piece starts in the take (from its marks) · n seconds · mood dress of the music · k shot number in the storyboard
// hit, bell, tick: seconds in the take where a boom, a bell figure, a click belong. Everything sits on the half-second grid (quarter seconds in the fights).
const MAIN = [
  { k: '01', name: '冰桥：水面拦路', t: 'ice', a: () => 0, n: 0.5, mood: 'open' },
  { k: '01', name: '冰桥：结冰合拢', t: 'ice', a: (m) => m.across - 1, n: 1.5, mood: 'open', bell: (m) => m.across },
  { k: '01', name: '冰桥：走上去', t: 'ice', a: (m) => m.walk - 0.2, n: 1, mood: 'open' },
  { k: '02', name: '选第一位搭档', t: 'starter', a: (m) => m.pick - 1.5, n: 2, mood: 'journey', tick: (m) => m.pick, cap: [['你会选哪只？', 0, 2, 'play', 8]] },
  { k: '03', name: '雪地遇见霜棘鼬', t: 'meet', a: (m) => m.battle - 1, n: 1, mood: 'journey', tick: (m) => m.go },
  { k: '04', name: '点招式', t: 'fight', a: (m) => m.click - 0.8, n: 1, mood: 'journey', tick: (m) => m.click },
  { k: '05', name: '命中，掉血', t: 'fight', a: (m) => m.hit - 0.5, n: 1, mood: 'journey', hit: (m) => m.hit },
  { k: '06', name: '抛出胶囊', t: 'catch', a: (m) => m.throw + 0.9, n: 1, mood: 'journey' },
  { k: '06', name: '收容成功', t: 'catch', a: (m) => m.caught - 0.35, n: 1, mood: 'journey', bell: (m) => m.caught },
  { k: '07', name: '一起到对岸', t: 'ice', a: (m) => m.walk + 0.8, n: 2.5, mood: 'journey', cap: [['带它去探路', 0.25, 2.5, 'play', 14]] },
  { k: '08', name: '星图，飞船启程', t: 'map', a: (m) => m.pick - 0.75, n: 3, mood: 'quiet', tick: (m) => m.pick, cap: [['去星渊，接个人。', 0.25, 3, 'story', 9]] },
  { k: '09', name: '雷灵唤醒旧门', t: 'gate', a: (m) => m.hit - 0.75, n: 1, mood: 'journey', bell: (m) => m.hit },
  { k: '09', name: '门开，走进去', t: 'gate', a: (m) => m.in - 0.6, n: 1.5, mood: 'journey' },
  { k: '10', name: '云鲸从头顶过去', t: 'whale', a: () => 0.2, n: 3, mood: 'journey' },
  { k: '11', name: '天海倒悬', t: 'sea', a: () => 0.3, n: 1.5, mood: 'journey' },
  { k: '12', name: '坠日', t: 'twin', a: () => 0.3, n: 2, mood: 'dusk', cap: [['天象改变战局', 0.25, 4.25, 'play', 91]] },
  { k: '13', name: '坠日下的战斗', t: 'twinfight', a: (m) => m.hit - 1.5, n: 2.5, mood: 'dusk', hit: (m) => m.hit },
  { k: '14', name: '裂隙路线，选岔路', t: 'rift', a: (m) => m.pick - 1.6, n: 2.5, mood: 'dusk', tick: (m) => m.pick, cap: [['每次路线都不同', 0.25, 4, 'play', 17]] },
  { k: '15', name: '另一次裂隙', t: 'rift2', a: () => 0.3, n: 1.5, mood: 'dusk' },
  { k: '16', name: '捧星岩崽', t: 'cub', a: (m) => m.hit - 1.1, n: 1.5, mood: 'warm', cap: [['捧星岩崽', 0, 1.5, 'name', 87]] },
  { k: '17', name: '银汉龙', t: 'star', a: (m) => m.hit - 1.1, n: 1.5, mood: 'warm', cap: [['银汉龙', 0, 1.5, 'name', 87]] },
  { k: '18', name: '千钥守库者', t: 'lock', a: (m) => m.hit - 1.45, n: 2, mood: 'warm', cap: [['千钥守库者', 0, 2, 'name', 87]] },
  { k: '19', name: '图鉴停在千钥守库者', t: 'codex', a: () => 0.35, n: 2.5, mood: 'warm', tick: (m) => m.open, cap: [['<b>140</b>只星灵', 0, 1.75, 'play', 91]] },
  { k: '20', name: '小屋', t: 'cabin', a: () => 0.2, n: 2, mood: 'warm' },
  { k: '21', name: '点快招，命中', t: 'duel1', a: (m) => m.click - 0.5, n: 0.75, mood: 'step1', tick: (m) => m.click },
  { k: '21', name: '点快招，命中', t: 'duel1', a: (m) => m.hit - 0.25, n: 0.75, mood: 'step1', hit: (m) => m.hit },
  { k: '22', name: '对手反击，我方掉血', t: 'duel1', a: (m) => m.foehit - 0.5, n: 1.5, mood: 'step1', hit: (m) => m.foehit },
  { k: '23', name: '爆炎反攻', t: 'duel2', a: (m) => m.hit - 0.75, n: 1.5, mood: 'step2', hit: (m) => m.hit, rise: 0.5 },
  { k: '24', name: '联携：两位搭档登场', t: 'link', a: (m) => m.hit - 2.5, n: 2, mood: 'climax' },
  { k: '25', name: '联携合击「坠日」', t: 'link', a: (m) => m.hit - 0.5, n: 1.5, mood: 'climax', hit: (m) => m.hit },
  { k: '26', name: '传说：周天蛟现身', t: 'legend', a: (m) => m.fx - 2, n: 2, mood: 'climax', rise: 0.75, hush: 0.5 },
  { k: '27', name: '三环合度', t: 'legend', a: (m) => m.fx, n: 3, mood: 'climax', hit: (m) => m.hit },
  { k: '28', name: '飞船独自航行', t: 'title', a: (m) => m.back - 3.5, n: 3.5, mood: 'ask', fade: 0.4, cap: [['迟到的光', 0.5, 2, 'story', 84], ['还来得及吗？', 2, 3.5, 'story', 84]] },
  { k: '29', name: '片名', t: 'title', a: (m) => m.back, n: 3.5, mood: 'end', cap: [['免费，无需下载', 0.75, 2, 'play', 74], ['点开就能玩', 2, 3.5, 'play', 74]] },
];
const SHORT = [
  { k: '01', name: '选第一位搭档', t: 'starter', a: (m) => m.pick - 1.25, n: 1.5, mood: 'journey', tick: (m) => m.pick, cap: [['你会选哪只？', 0, 1.5, 'play', 8]] },
  { k: '02', name: '它的招式命中', t: 'fight', a: (m) => m.hit - 0.75, n: 1.5, mood: 'journey', hit: (m) => m.hit },
  { k: '03', name: '收容成功', t: 'catch', a: (m) => m.throw + 1.05, n: 0.75, mood: 'journey' },
  { k: '03', name: '收容成功', t: 'catch', a: (m) => m.caught - 0.25, n: 0.75, mood: 'journey', bell: (m) => m.caught },
  { k: '04', name: '冰桥', t: 'ice', a: (m) => m.across - 1.25, n: 1.5, mood: 'journey', bell: (m) => m.across, cap: [['带它去探路', 0.25, 3, 'play', 14]] },
  { k: '04', name: '走过冰桥', t: 'ice', a: (m) => m.walk - 0.1, n: 1.5, mood: 'journey' },
  { k: '05', name: '云鲸', t: 'whale', a: () => 0.2, n: 2, mood: 'journey' },
  { k: '06', name: '图鉴', t: 'codex', a: () => 0.5, n: 2, mood: 'warm', tick: (m) => m.open, rise: 1, cap: [['<b>140</b>只星灵', 0, 1.6, 'play', 91]] },
  { k: '07', name: '联携登场', t: 'link', a: (m) => m.hit - 2.25, n: 1.5, mood: 'climax' },
  { k: '08', name: '联携合击', t: 'link', a: (m) => m.hit - 0.5, n: 1.25, mood: 'climax', hit: (m) => m.hit },
  { k: '09', name: '周天蛟：三环合度', t: 'legend', a: (m) => m.fx - 0.25, n: 2.25, mood: 'climax', hit: (m) => m.hit },
  { k: '10', name: '片名', t: 'title', a: (m) => m.back + 0.2, n: 3.5, mood: 'end', fade: 0.25, cap: [['免费，无需下载', 0.5, 2, 'play', 74], ['点开就能玩', 2, 3.5, 'play', 74]] },
];
const capFile = (text, style) => path.join(TAKES, `cap_${style}_${[...text].map((c) => c.codePointAt(0).toString(16)).join('').slice(0, 80)}.png`);
const capList = () => { const m = new Map(); for (const s of [...MAIN, ...SHORT]) for (const [text, , , style] of s.cap || []) m.set(capFile(text, style), [text, style]); return m; };
function cut(list, out) {
  let t = 0; const marks = {}, shots = list.map((s) => {
    const { marks: m, len } = marks[s.t] = marks[s.t] || JSON.parse(fs.readFileSync(path.join(TAKES, s.t + '.json'), 'utf8')), a = Math.round(Math.max(0, s.a(m)) * FPS) / FPS, rel = (f) => (f ? +Math.max(0, f(m) - a).toFixed(3) : undefined);
    if (a + s.n > len + 0.02) log(`  ${s.k} ${s.name}: the take ends ${(a + s.n - len).toFixed(2)} s too early`);
    const r = { shot: s.k, label: s.name, at: +t.toFixed(3), len: s.n, take: s.t, from: +a.toFixed(3), mood: s.mood, hit: rel(s.hit), bell: rel(s.bell), tick: rel(s.tick), hush: s.hush, rise: s.rise, fade: s.fade, caps: (s.cap || []).map(([text, b, e, style, y]) => ({ text: text.replace(/<.*?>/g, ''), from: t + b, to: t + e, style, y, file: capFile(text, style) })) }; t += s.n; return r;
  });
  const total = t, wav = path.join(TAKES, 'music.wav'); music(shots, total, wav);
  const input = [], g = []; shots.forEach((s, i) => { input.push('-ss', s.from.toFixed(3), '-t', (s.len + 0.2).toFixed(3), '-i', path.join(TAKES, s.take + '.mp4')); g.push(`[${i}:v]fps=${FPS},trim=end_frame=${Math.round((s.at + s.len) * FPS) - Math.round(s.at * FPS)},setpts=PTS-STARTPTS${s.fade ? `,fade=t=in:st=0:d=${s.fade}` : ''}[v${i}]`); });
  g.push(shots.map((_, i) => `[v${i}]`).join('') + `concat=n=${shots.length}:v=1:a=0,fade=t=in:st=0:d=0.12,fade=t=out:st=${(total - 0.5).toFixed(2)}:d=0.5[c0]`);
  let n = shots.length, c = 0; for (const s of shots) for (const q of s.caps) { input.push('-itsoffset', q.from.toFixed(3), '-loop', '1', '-framerate', String(FPS), '-t', (q.to - q.from).toFixed(3), '-i', q.file); const d = 0.18; g.push(`[${n}:v]format=rgba,fade=t=in:st=${q.from.toFixed(3)}:d=${d}:alpha=1,fade=t=out:st=${(q.to - d).toFixed(3)}:d=${d}:alpha=1[k${c}]`, `[c${c}][k${c}]overlay=eof_action=pass:x=0:y='${Math.round((q.y / 100) * H - H / 2)}+${q.style === 'story' ? 0 : 14}*pow(1-min(1,max(0,(t-${q.from.toFixed(3)})/0.25)),2)':enable='between(t,${q.from.toFixed(3)},${q.to.toFixed(3)})'[c${++c}]`); n++; }
  input.push('-i', wav);
  execFileSync('nice', ['ffmpeg', '-loglevel', 'error', '-y', ...input, '-filter_complex', g.join(';'), '-map', `[c${c}]`, '-map', `${n}:a`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '3000k', '-bufsize', '6000k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '224k', '-t', total.toFixed(2), '-movflags', '+faststart', '-threads', '6', path.join(OUT, out)], { stdio: 'inherit' });
  log(out, total.toFixed(2), 's', (fs.statSync(path.join(OUT, out)).size / 1e6).toFixed(1), 'MB'); shots.forEach((s) => log(`  ${s.at.toFixed(2).padStart(6)}  +${s.len.toFixed(2)}  ${s.shot} ${s.label}${s.caps.map((q) => `  「${q.text}」`).join('')}`));
  return { file: out, total, shots: shots.map(({ caps, ...s }) => ({ ...s, captions: caps.map(({ text, from, to }) => ({ text, from: +from.toFixed(2), to: +to.toFixed(2) })) })) };
}
function cutAll() {
  const f = path.join(OUT, 'trailer_shots.json'); let old = {}; try { old = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { /* first cut */ }
  const o = { main: old.main, short: old.short }; if (!arg('short')) o.main = cut(MAIN, 'trailer.mp4'); if (!arg('main')) o.short = cut(SHORT, 'trailer_short.mp4'); fs.writeFileSync(f, JSON.stringify(o, null, 1));
}
if (arg('cut-only')) { cutAll(); process.exit(0); }

// ---------------------------------------------------------------- browser + server
const pw = require(path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'));
let chrome; const base = path.join(os.homedir(), '.cache/ms-playwright');
const walk = (d, n) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory() && n < 4) walk(p, n + 1); else if (/^(headless_shell|chrome|chrome-headless-shell)$/.test(f)) chrome = chrome || p; } };
for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) walk(path.join(base, d), 0);
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(root, u), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': MIME[path.extname(u)] || 'application/octet-stream' }); r.end(d); } }); });
await new Promise((r) => srv.listen(0, r));
const url = `http://localhost:${srv.address().port}/`;
const browser = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H } });
await ctx.addInitScript(() => {
  const RT = window.setTimeout.bind(window), RD = Date, t0 = RD.UTC(2026, 11, 20, 12, 0, 0); let T = 0, id = 1; const tm = new Map(), rf = new Map();
  class VD extends RD { constructor(...a) { if (a.length) super(...a); else super(t0 + T); } static now() { return t0 + T; } }
  window.Date = VD; performance.now = () => T;
  window.setTimeout = (f, d = 0, ...a) => { tm.set(++id, { f: typeof f === 'function' ? f : () => (0, eval)(f), at: T + Math.max(0, +d || 0), a }); return id; };
  window.setInterval = (f, d = 0, ...a) => { const e = Math.max(4, +d || 4); tm.set(++id, { f, at: T + e, every: e, a }); return id; };
  window.clearTimeout = window.clearInterval = (i) => { tm.delete(i); };
  window.requestAnimationFrame = (f) => { rf.set(++id, f); return id; }; window.cancelAnimationFrame = (i) => { rf.delete(i); };
  let s = 20261220; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.__each = null; window.__cam = { z: 1, x: 0, y: 0 }; const yield_ = () => new Promise((r) => RT(r, 0));
  const step = async (ms) => {
    const end = T + ms;
    for (let n = 0; n < 500; n++) { let k = 0, b = null; for (const [i, e] of tm) if (e.at <= end && (!b || e.at < b.at)) { b = e; k = i; } if (!b) break; T = Math.max(T, b.at); if (b.every) b.at = T + b.every; else tm.delete(k); try { b.f(...b.a); } catch (e) { console.error(e); } for (let j = 0; j < 6; j++) await null; }
    T = end; if (window.__camGo) window.__camGo(T); if (window.__each) window.__each(); const list = [...rf.values()]; rf.clear(); for (const f of list) { try { f(T); } catch (e) { console.error(e); } }
    for (const a of document.getAnimations()) { if (!(a.timeline instanceof DocumentTimeline)) continue; if (a.__v == null) { try { a.pause(); } catch (e) { continue; } a.__v = +a.currentTime || 0; } a.__v += ms; const e = a.effect && a.effect.getComputedTiming().endTime; if (e !== Infinity && a.__v >= e) { try { a.finish(); } catch (er) {} } else a.currentTime = a.__v; }
  };
  window.__vt = { step, run: async (ms) => { const d = 1000 / 30; for (let x = 0; x < ms - 1; x += d) { await step(d); await yield_(); } }, now: () => T, seed: (n) => { s = n; } };
});
const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), errs = [];
page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' && !/404|ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
let busy = 0; page.on('request', () => busy++); page.on('requestfinished', () => busy--); page.on('requestfailed', () => busy--);
const real = (ms) => new Promise((r) => setTimeout(r, ms));
const net = async () => { for (let q = 0, i = 0; q < 3 && i < 100; i++) { await real(60); q = busy > 0 ? 0 : q + 1; } };
const ev = (f, a) => page.evaluate(f, a);

// ---------------------------------------------------------------- the camera
let take = null, mouse = { x: 480, y: 330 };
async function frame() {
  await ev(() => __vt.step(1000 / 30));
  if (!take) return;
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94 });
  if (!take.ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise((r) => take.ff.stdin.once('drain', r));
  take.n++;
}
const hold = async (sec) => { const n = Math.round(sec * FPS); if (take) for (let i = 0; i < n; i++) await frame(); else await ev((ms) => __vt.run(ms), n * 1000 / FPS); };
const roll = (name) => { const file = path.join(TAKES, name + '.mp4'); take = { name, file, n: 0, marks: {}, ff: spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '13', '-g', '15', '-pix_fmt', 'yuv420p', '-threads', '2', file], { stdio: ['pipe', 'inherit', 'inherit'] }) }; };
const mark = (k, dt = 0) => { if (take) take.marks[k] = +(take.n / FPS + dt).toFixed(3); };
const stop = async () => { const t = take; take = null; await new Promise((r) => { t.ff.on('close', r); t.ff.stdin.end(); }); fs.writeFileSync(t.file.replace('.mp4', '.json'), JSON.stringify({ len: +(t.n / FPS).toFixed(3), marks: t.marks })); log('take', t.name, (t.n / FPS).toFixed(2) + 's', JSON.stringify(t.marks)); };
const cursor = (on) => ev((on) => { let e = document.getElementById('tr-cur'); if (!e) { e = document.createElement('div'); e.id = 'tr-cur'; e.innerHTML = '<svg width="52" height="58" viewBox="0 0 38 42"><path d="M5 3 L5 31 L12.5 25 L17.5 37 L23.5 34.4 L18.4 23 L28.5 22.4 Z" fill="#fff6d8" stroke="#1a2348" stroke-width="3" stroke-linejoin="round"/></svg>'; document.body.appendChild(e); } e.style.opacity = on ? 1 : 0; }, on);
const place = async (x, y) => { mouse = { x, y }; await page.mouse.move(x * K, y * K); await ev(([x, y]) => { const e = document.getElementById('tr-cur'), m = window.__cam; if (!m.ui) { x = (x * m.z + m.x * 1.5); y = (y * m.z + m.y * 1.5); } if (e) e.style.transform = `translate(${x - 4}px,${y - 3}px)`; }, [x * K, y * K]); };
const glide = async (x, y, sec = 0.5) => { const a = mouse, n = Math.max(1, Math.round(sec * FPS)); for (let i = 1; i <= n; i++) { const k = i / n, e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; await place(a.x + (x - a.x) * e, a.y + (y - a.y) * e); await frame(); } };
const tap = async () => { await ev(([x, y]) => { const r = document.createElement('i'), m = window.__cam; if (!m.ui) { x = (x * m.z + m.x * 1.5); y = (y * m.z + m.y * 1.5); } r.className = 'tr-tap'; r.style.left = x + 'px'; r.style.top = y + 'px'; if (document.getElementById('tr-cur')) document.body.appendChild(r); setTimeout(() => r.remove(), 500); }, [mouse.x * K, mouse.y * K]); await page.mouse.down(); await page.mouse.up(); };
// middle of the first visible element that matches a selector and a text
const spot = (sel, text = '', nth = 0) => ev(({ sel, text, nth, K }) => { const L = [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(e).visibility !== 'hidden' && (e.innerText || '').includes(text); }), e = L[nth]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: (r.x + r.width / 2) / K, y: (r.y + r.height / 2) / K, w: r.width / K, h: r.height / K }; }, { sel, text, nth, K });
const until = async (f, a, max = 20) => { for (let t = 0; t < max; t += 1 / FPS) { const v = await ev(f, a); if (v) return v; await frame(); } log('  waited in vain', String(f).slice(0, 80)); return null; };
const go = async (p, sec = 0.45) => { if (!p) throw new Error('nothing to click'); await glide(p.x, p.y, sec); await tap(); };

const CSS = `#tr-cur{position:fixed;left:0;top:0;z-index:99999;pointer-events:none;filter:drop-shadow(0 3px 4px rgba(0,0,0,.45))}
.tr-tap{position:fixed;z-index:99998;width:14px;height:14px;margin:-7px;border-radius:50%;border:4px solid #ffe27a;pointer-events:none;animation:trtap .42s ease-out forwards}@keyframes trtap{to{transform:scale(4.6);opacity:0}}
.ui-toast,.ui-toasts{display:none!important}.tr-off{visibility:hidden!important}`;
// the stage canvas gets the pixels of the film instead of 960x600, so lines stay clean when the film is 1440x900
const sharp = () => ev((k) => {
  const cv = G.canvas, c = G.ctx, set = c.setTransform.bind(c), get = c.getTransform.bind(c); cv.width = 960 * k; cv.height = 600 * k; cv.style.width = '960px'; cv.style.height = '600px';
  c.setTransform = (a, b, d, e, f, g) => { if (a && typeof a === 'object') { g = a.f; f = a.e; e = a.d; d = a.c; b = a.b; a = a.a; } if (a === undefined) { a = e = 1; b = d = f = g = 0; } const m = window.__cam; set(a * k * m.z, b * k * m.z, d * k * m.z, e * k * m.z, (f * m.z + m.x) * k, (g * m.z + m.y) * k); };
  c.getTransform = () => { const m = get(), q = window.__cam, j = k * q.z; return new DOMMatrix([m.a / j, m.b / j, m.c / j, m.d / j, (m.e / k - q.x) / q.z, (m.f / k - q.y) / q.z]); }; c.resetTransform = () => c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingQuality = 'high'; set(k, 0, 0, k, 0, 0);
}, K);
// camera: look at (cx, cy) with zoom z, moving there in `sec`; `ui` takes the panels along (for shots of panels and battle plates)
const cam = (z, cx = 480, cy = 300, sec = 0, ui = false) => ev(({ z, cx, cy, sec, ui }) => {
  const m = window.__cam, a = { ...m }, cl = (v, lo) => Math.min(0, Math.max(lo, v)), b = { z, x: cl(480 - cx * z, 960 - 960 * z), y: cl(300 - cy * z, 600 - 600 * z) }, t0 = performance.now(); m.ui = ui;
  window.__camGo = (t) => { const k = sec ? Math.min(1, (t - t0) / 1000 / sec) : 1, e = k * k * (3 - 2 * k); for (const q of ['z', 'x', 'y']) m[q] = a[q] + (b[q] - a[q]) * e; const u = document.getElementById('ui'); u.style.transformOrigin = '0 0'; u.style.transform = ui ? `translate(${m.x}px,${m.y}px) scale(${m.z})` : ''; if (k >= 1) window.__camGo = null; }; window.__camGo(t0);
}, { z, cx, cy, sec, ui });
async function open(o = {}) {
  await page.goto(url); await net(); await ev(() => document.fonts && Promise.all(['ZCOOL KuaiLe', 'Noto Sans SC'].map((f) => document.fonts.load('20px "' + f + '"', '星萤远征')))).catch(() => {});
  await ev((css) => { const c = document.createElement('style'); c.textContent = css; document.head.appendChild(c); G.ui.toast = () => null; G.autoLearn = true; }, CSS);
  await sharp(); await place(480, 330); if (o.raw) { await hold(0.6); return; }
  await ev((o) => {
    G.S.started = true; for (const f of ['ship_intro'].concat(o.flags || [])) G.S.flags[f] = 1; G.S.team.length = 0; G.S.coins = 1280; G.S.name = '小萤'; G.S.bag.capsule = 9;
    if (o.late !== false) { for (const p of (G.allPlanets ? G.allPlanets() : [])) G.S.flags['boss_' + (p.id || p)] = 1; for (const id in G.SPECIES) { G.S.seen[id] = 1; G.S.caught[id] = 1; } }
    for (const [sp, lv] of o.team || [['star_1c', 60]]) G.addMon(G.makeMon(sp, lv)); G.save = () => true;
  }, o);
}
const bare = (on = true) => ev((on) => { document.getElementById('ui').style.visibility = on ? 'hidden' : ''; }, on); // world shots without the top bar and the chips
const quiet = () => ev(() => { window.__each = () => { const R = G.follow.run(); if (R && R.pal) { R.pal.talk = null; } if (R) R.card = null; }; }); // no speech bubbles, no note cards
const clearSky = (pid) => ev((pid) => { const s = G.sky.state(); for (let i = 0; i < 4000 && G.sky.now(pid); i++) s.clock += 5; }, pid); // wait for ordinary weather
const hud = (on) => ev((on) => { if (!on) G.hud.hide(); else G.hud.show(); }, on);
const settle = async (sec = 0.5) => { await hold(0.1); await net(); await hold(sec); await net(); };


// ---------------------------------------------------------------- battle helpers
const menu = async () => { for (let i = 0; i < 160; i++) { if (await spot('.bt-menu button', '技能')) return; await page.mouse.click(480 * K, 540 * K); await hold(0.1); } throw new Error('no battle menu'); };
// remember every move effect with the time it starts
const watchFx = () => ev(() => { if (!window.__mk) { const make = G.MoveFx.make; window.__mk = 1; G.MoveFx.make = (...a) => { const fx = make(...a); if (fx) window.__fx.push({ id: a[0], t: performance.now(), hit: fx.hit, end: fx.end }); return fx; }; } window.__fx = []; });
const fxOf = (id) => until((id) => { const f = window.__fx.find((q) => q.id === id); return f && { hit: f.hit, end: f.end, el: (performance.now() - f.t) / 1000 }; }, id, 14);
const battle = (o) => ev((o) => { for (const m of G.S.team) { m.hp = G.statsOf(m).hp; } if (o.moves) o.moves.forEach((l, i) => { if (l) G.S.team[i].moves = l.map((id) => ({ id, pp: G.MOVES[id].pp })); }); const f = G.makeMon(o.foe, o.flv); if (o.fmoves) f.moves = o.fmoves.map((id) => ({ id, pp: 30 })); G.startBattle({ kind: 'wild', foes: [f], canCatch: !!o.can, canRun: true, backdrop: o.bd || G.PLANETS[o.area.split('_')[0]].areas[+o.area.split('_')[1] - 1].backdrop }); }, o);
// the message box and the plates, for shots in which only the creatures matter
const strip = (plates = true) => ev((plates) => { const c = document.createElement('style'); c.id = 'tr-strip'; c.textContent = '#ui{opacity:0!important}'; if (plates) document.head.appendChild(c); }, plates);

async function skyTake(name, pid, id, pal, area, from, to, sec) {
  await open({ team: [[pal, 30]] }); await quiet(); await bare(); await ev(({ pid, area, from }) => G.go('world', { planet: pid, area: G.PLANETS[pid].areas[area].id, x: from[0], y: from[1] }), { pid, area, from }); await hold(0.2);
  await ev(({ pid, id }) => { G.sky.demo(pid, id, { card: false, stay: true }); const R = G.follow.run(); if (R) R.st.banner = 99; const w = G.sky.now(pid); if (w) G.sky.state().done[pid] = w.p.id + ':' + Math.round(w.a); }, { pid, id }); await ev(() => { const f = G.fx.text; G.fx.text = (x, y, t, ...a) => (/它出来了/.test(t) ? null : f(x, y, t, ...a)); }); await cam(1.2, 560, 300); await settle(6); roll(name); await hold(0.4); await place(to[0], to[1]); await tap(); await hold(sec); await stop();
}
async function portrait(name, sp, mv, foe, area, z = 1.75, cx = 300, cy = 330) {
  await open({ team: [[sp, 50]] }); await clearSky(area.split('_')[0]); await battle({ moves: [[mv]], foe, flv: 60, fmoves: ['c_harden'], area }); await ev((mv) => { G.MOVES[mv].acc = 100; }, mv); await watchFx(); await settle(0.3); await menu(); await hold(0.8);
  let p = await spot('.bt-menu button', '技能'); await place(p.x, p.y); await tap(); await hold(0.4); p = await spot('.bt-mv'); await place(p.x, p.y); await strip(); await cam(z, cx, cy); await hold(0.2); roll(name); await cam(z * 0.92, cx + 15, cy - 5, 1.6); await hold(0.9); await page.mouse.down(); await page.mouse.up(); const f = await fxOf(mv); mark('fx', -f.el); mark('hit', f.hit - f.el); await hold(1.4); await stop();
}

// ---------------------------------------------------------------- the takes
const TAKE = {
  // water between the pilot and the frost creature; it freezes the pond, the pilot walks over
  async ice() {
    await open({ team: [['flame_1b', 30]] }); await clearSky('verda'); await bare();
    await ev(() => G.follow.demo('verda', 'verda_2', 'frost_1a', { spot: 0, wait: 0.75, auto: true })); await ev(() => { const st = G.follow.run().st; st.c.wild.length = 0; const s = G.follow.SPOTS.verda_2[0], q = st.T.nav.nearest(s.x - s.rx - 18, s.y + 4, st.player); window.__each = () => { const R = G.follow.run(); if (!R || !R.pal) return; R.pal.talk = null; R.card = null; if (!R.act && !window.__freed) { R.pal.x = q.x; R.pal.y = q.y; R.pal.dir = 1; R.pal.trail = []; R.pal.em = null; } }; });
    await cam(1.7, 440, 470); await settle(0.1); roll('ice'); mark('start'); await cam(1.45, 432, 470, 1.4);
    await until(() => G.follow.run().act && G.follow.run().act.ph !== 'go'); mark('act'); await until(() => G.follow.run().act && G.follow.run().act.hit); mark('hit');
    await until(() => G.follow.run().act && G.follow.run().act.k > 0.62); mark('across'); await until(() => !G.follow.run().act); mark('ice'); await cam(1.75, 440, 480, 1.2);
    await ev(() => { window.__freed = 1; }); await place(286, 512); await tap(); await hold(0.2); mark('walk'); await hold(0.95); await place(270, 505); await tap(); await hold(1.2); mark('bank'); await cam(1.75, 330, 470, 1.4); await hold(0.6); await place(180, 440); await tap(); await hold(1.4); await stop();
  },
  // the three first companions on the choice screen
  async starter() {
    await open({ raw: 1 }); await cursor(true); await ev(() => { G.go('intro'); }); await settle(0.5);
    for (let i = 0; i < 80 && !(await spot('.st-card')); i++) { const inp = await page.$('#ui input'); if (inp && !(await inp.inputValue())) await inp.fill('小萤'); const p = inp ? await spot('#ui .btn.primary') || await spot('#ui button') : i % 2 ? null : await spot('#sf-intro-skip'); await place(p ? p.x : 480, p ? p.y : 520); await page.mouse.down(); await page.mouse.up(); await hold(0.3); }
    await settle(0.8); const c = [await spot('.st-card', '', 0), await spot('.st-card', '', 1), await spot('.st-card', '', 2)]; await ev(() => { document.querySelector('.st-box .title').style.visibility = 'hidden'; }); await cam(1.12, 480, 290, 0, true); const d = [await spot('.st-card', '', 0), await spot('.st-card', '', 1), await spot('.st-card', '', 2)];
    await place(d[0].x + 30, d[0].y + 40); await hold(0.3); roll('starter'); await hold(0.25); await glide(d[1].x + 30, d[1].y + 40, 0.35); await hold(0.2); await glide(d[2].x + 30, d[2].y + 40, 0.35); await hold(0.4); mark('pick'); await tap(); await hold(1); await stop(); void c;
  },
  // snow: walk up to the little frost creature, use a move, throw a capsule
  async meet() {
    await open({ team: [['flame_1b', 30]] }); await clearSky('glacia'); await cursor(true); await quiet(); await ev(() => { G.S.bag.capsule3 = 3; G.S.team[0].moves[0] = { id: 'flame_spark', pp: 25 }; G.go('world', { planet: 'glacia', area: 'glacia_1', x: 350, y: 432 }); }); await settle(3); await bare();
    await ev(() => { const st = G.follow.run().st; st.banner = 99; st.c.wild.length = 1; const w = st.c.wild[0]; Object.assign(w, { sp: 'frost_1a', lv: 30, x: 530, y: 432, tx: 530, ty: 432, wait: 9, dir: -1 }); });
    await cam(1.7, 440, 400); await place(526, 420); await hold(0.3); roll('meet'); await hold(0.2); await tap(); mark('go'); await until(() => G.sceneName === 'battle'); mark('battle'); await hold(0.5); await stop();
    await bare(false); await cam(1); await watchFx(); await menu(); await hold(0.8);
    let p = await spot('.bt-menu button', '技能'); await place(p.x - 150, p.y - 90); roll('fight'); await hold(0.2); await go(p, 0.35); mark('open'); await hold(0.35); p = await spot('.bt-mv', '火花'); await go(p, 0.4); mark('click'); const f = await fxOf('flame_spark'); mark('hit', f.hit - f.el); await hold(2); await stop();
    await menu(); await hold(0.6); console.log('  foe', await ev(() => document.getElementById('ui').innerText.replace(/\n/g, ' ').slice(0, 160))); await strip(false); p = await spot('.bt-menu button', '背包'); await place(p.x, p.y); await tap(); await hold(0.5); p = await spot('.bt-row', '极光胶囊'); await place(p.x - 60, p.y + 70); roll('catch'); await hold(0.1); await go(p, 0.4); mark('throw'); await until(() => G.sceneName !== 'battle' || /收容成功|记录|成功/.test(document.querySelector('.bt-msg') ? document.querySelector('.bt-msg').innerText : ''), null, 9); mark('caught'); await hold(1.5); await stop();
  },
  // star map, then the ship sets out
  async map() {
    await open({ team: [['flame_1b', 30]] }); await cursor(true); await ev(() => { delete G.S.flags.boss_nebula; G.go('starmap'); }); await ev(() => G.hud.hide()); await settle(1); await place(420, 400); await cam(1); roll('map'); await hold(0.3); await glide(872, 178, 0.6); await hold(0.15); mark('pick'); await tap(); await hold(0.55); const p = await spot('#ui .btn.primary', '出发'); await go(p, 0.4); mark('go'); await hold(1.9); await stop();
  },
  // lightning wakes an old door; the pilot goes in
  async gate() {
    await open({ team: [['bolt_1c', 45]] }); await clearSky('umbra'); await quiet(); await bare();
    await ev(() => { const n = G.follow.SPOTS.umbra_3.findIndex((q) => q.nook); G.follow.demo('umbra', 'umbra_3', 'bolt_1c', { spot: n, step: 1, wait: 0.2 }); G.follow.run().st.c.wild.length = 0; }); await cam(1.55, 230, 420); await settle(0.05); await until(() => G.follow.run().act && G.follow.run().act.ph !== 'go'); roll('gate'); mark('act'); await until(() => G.follow.run().act && G.follow.run().act.hit); mark('hit'); await until(() => !G.follow.run().act); mark('open'); await cam(1.9, 200, 440, 0.8); await hold(2.1); mark('door'); await place(160, 440); await tap(); await until(() => G.sceneName === 'fw_nook', null, 5); await cam(1); mark('in'); await hold(2.2); await stop();
  },
  async whale() { await skyTake('whale', 'aeris', 'aeris_whale', 'frost_1a', 0, [370, 500], [474, 508], 4.6); },
  async sea() { await skyTake('sea', 'marea', 'marea_sea', 'frost_1a', 0, [340, 480], [600, 470], 3); },
  async twin() { await skyTake('twin', 'pyra', 'pyra_twin', 'flame_1b', 0, [380, 500], [620, 490], 3); },
  // a fight below the falling sun: the fox is under half health, so its move is stronger
  async twinfight() {
    await open({ team: [['flame_1b', 20]] }); await cursor(true); await ev(() => { const m = G.S.team[0]; m.hp = Math.round(G.statsOf(m).hp * 0.42); m.moves = [{ id: 'flame_claw', pp: 20 }]; G.sky.demo('pyra', 'pyra_twin', { card: false, battle: true, foe: 'moss_1b', area: 2 }); }); await watchFx(); await settle(0.3); await menu(); await hold(1);
    let p = await spot('.bt-menu button', '技能'); await place(p.x, p.y); await tap(); await hold(0.4); p = await spot('.bt-mv'); await place(p.x - 40, p.y - 30); roll('twinfight'); await hold(0.3); await go(p, 0.3); mark('click'); const f = await fxOf('flame_claw'); mark('hit', f.hit - f.el); await hold(2.2); await stop();
  },
  async rift() {
    await open(); await cursor(true); await ev(() => G.rift.demo({ d: 0, seed: 777, steps: 2 })); await settle(1.5); let q = await ev(() => 1); void q; await place(300, 330); roll('rift'); await hold(0.2); await glide(340, 420, 0.4); await hold(0.4); await glide(340, 243, 0.5); await hold(0.35); mark('pick'); await tap(); await hold(1.6); await stop();
  },
  async rift2() { await open(); await cursor(true); await ev(() => G.rift.demo({ d: 4, seed: 5, steps: 3 })); await settle(1.5); await place(300, 330); roll('rift2'); await hold(0.2); await glide(350, 235, 0.35); await hold(0.2); await glide(317, 271, 0.35); await hold(0.8); await stop(); },
  // three portraits: the creature alone, one full attack
  async cub() { await portrait('cub', 'rock_4a', 'rock_prism', 'moss_2b', 'terron_1', 2.4, 290, 390); },
  async star() { await portrait('star', 'star_1c', 'star_flare', 'shade_2b', 'nebula_3'); },
  async lock() { await portrait('lock', 'gear_4x', 'gear_press', 'moss_3b', 'ferra_3'); },
  async codex() {
    await open(); await cursor(true); await ev(() => G.go('ship', { room: 'bridge' })); await settle(0.5); await ev(() => G.panels.codex()); await settle(0.6); await cam(1.05, 480, 300, 0, true); await place(620, 420);
    const y = await ev(() => { const L = [...document.querySelectorAll('.sf-cx')], e = L.find((q) => q.innerText.includes(G.SPECIES.gear_4x.name)); let b = e.parentElement; while (b && b.scrollHeight <= b.clientHeight + 4) b = b.parentElement; b.id = 'tr-scroll'; return Math.max(0, e.offsetTop - b.clientHeight / 2 + e.offsetHeight / 2 - (b.firstElementChild ? 0 : 0)); });
    roll('codex'); await hold(0.2); await ev((y) => { const b = document.getElementById('tr-scroll'), a = b.scrollTop, t0 = performance.now(); window.__each = () => { const k = Math.min(1, (performance.now() - t0) / 1300); b.scrollTop = a + (y - a) * (1 - (1 - k) ** 3); if (k >= 1) window.__each = null; }; }, y); await hold(1.0); const p = await ev(() => 1); void p; await hold(0.3);
    const c = await spot('.sf-cx', '千钥守库者'); await go(c, 0.35); mark('open'); await hold(0.1); await cam(1.75, 500, 170, 0.45, true); await hold(1.4); await stop();
  },
  async cabin() {
    await open({ team: [['frost_1a', 30], ['flame_1c', 50], ['star_1c', 50], ['rock_4a', 40]] }); await cursor(true); await ev(() => G.go('ship', { room: 'bridge' })); await settle(0.5); await ev(() => G.extras.find((x) => x.id === 'cabin').open()); await settle(3); await cam(1.27, 480, 268, 0, true); await place(135, 413); await tap(); await hold(0.2); const p = await spot('#ui .btn', '玩耍'); await place(p.x - 60, p.y + 10); await hold(0.1); roll('cabin'); await go(p, 0.3); await cursor(false); await cam(1.55, 420, 330, 0.8, true); await hold(4); await stop();
  },
  // one fight, step by step: quick hit, answer, wide move, then both partners together
  async duel() {
    await open({ team: [] }); await cursor(true); await ev(() => G.link.demo('flame_1c', 'star_1c', 'gale_1c')); await ev(() => { const b = G.link.battle(); G.S.team[0].moves = ['c_quick', 'flame_burst', 'flame_wave', 'flame_lava'].map((id) => ({ id, pp: G.MOVES[id].pp })); window.__b = b; }); await watchFx(); await settle(0.3); await menu(); await hold(0.9);
    await ev(() => { const f = G.sceneParams.foes[0]; f.atkMul = 0.95; f.moves = [{ id: 'gale_cyclone', pp: 30 }]; });
    let p = await spot('.bt-menu button', '技能'); await place(p.x, p.y); await tap(); await hold(0.4); p = await spot('.bt-mv', '疾闪'); await place(p.x + 80, p.y - 40); roll('duel1'); await hold(0.2); await go(p, 0.3); mark('click'); let f = await fxOf('c_quick'); mark('hit', f.hit - f.el); f = await fxOf('gale_cyclone'); mark('foe', -f.el); mark('foehit', f.hit - f.el); await hold(2.2); await stop();
    await ev(() => { G.sceneParams.foes[0].moves = [{ id: 'gale_cloudveil', pp: 30 }]; }); await menu(); await watchFx(); await hold(0.6); p = await spot('.bt-menu button', '技能'); await place(p.x, p.y); await tap(); await hold(0.4); p = await spot('.bt-mv', '爆炎'); await place(p.x, p.y); await tap(); f = await fxOf('flame_burst'); await cursor(false); roll('duel2'); mark('hit', f.hit - f.el); await hold(2.6); await stop();
    await menu(); await until(() => G.link.ready(), null, 10); await hold(0.4); await page.keyboard.press('l'); const c = await until(() => G.link.cine() && { ...G.link.cine() }, null, 6); roll('link'); mark('hit', c.hit - c.t); await hold(5); await stop();
  },
  async legend() {
    await open({ team: [['legend_apex', 80]] }); await battle({ moves: [['apex_align']], foe: 'shade_4x', flv: 62, fmoves: ['c_harden'], bd: { theme: 'nebula', variant: 2 } }); await watchFx(); await settle(0.3); await menu(); await hold(1);
    let p = await spot('.bt-menu button', '技能'); await place(p.x, p.y); await tap(); await hold(0.4); p = await spot('.bt-mv'); await place(p.x, p.y); await strip(); await cam(1.5, 250, 300); roll('legend'); await hold(0.4); await cam(1.12, 420, 290, 1.5); await hold(1.2); await page.mouse.down(); await page.mouse.up(); const f = await fxOf('apex_align'); mark('fx', -f.el); mark('hit', f.hit - f.el); await cam(1, 480, 300, 0.7); await until((h) => performance.now() / 1000 >= h, await ev((d) => performance.now() / 1000 + d, f.hit - f.el - 0.05)); await cam(1.12, 560, 240, 0.18); await hold(0.8); await cam(1, 480, 300, 1.2); await hold(2.8); await stop();
  },
  // captions, drawn in the page with the game's own fonts
  async captions() {
    await open({ raw: 1 }); await ev(() => { document.body.innerHTML = '<div id="cap"></div>'; document.documentElement.style.background = document.body.style.background = 'transparent'; const c = document.createElement('style'); c.textContent = `#cap{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;white-space:nowrap;paint-order:stroke fill}
#cap.play{font:400 76px "ZCOOL KuaiLe","Noto Sans SC";letter-spacing:5px;color:#fff6dc;-webkit-text-stroke:13px #131a3a;filter:drop-shadow(0 5px 7px rgba(0,0,0,.45))}#cap b{font-weight:400;color:#ffd451;font-size:96px;margin-right:12px}
#cap.name{font:400 58px "ZCOOL KuaiLe","Noto Sans SC";letter-spacing:9px;color:#ffe9a6;-webkit-text-stroke:11px #131a3a;filter:drop-shadow(0 4px 6px rgba(0,0,0,.45))}
#cap.story{font:500 62px "Noto Sans SC";letter-spacing:17px;color:#eef4ff;-webkit-text-stroke:5px rgba(8,12,34,.55);filter:drop-shadow(0 0 16px rgba(8,12,34,.9))}`; document.head.appendChild(c); });
    for (const [file, [text, style]] of capList()) { await ev(([t, s]) => { const e = document.getElementById('cap'); e.className = s; e.innerHTML = t; }, [text, style]); await page.screenshot({ path: file, omitBackground: true }); } log('captions', capList().size);
  },
  // the ship alone, then the camera draws back to the game's own title
  async title() { await open({ raw: 1 }); await bare(); await cam(2.5, 480, 344); await hold(2); roll('title'); await hold(0.2); await cam(2.25, 480, 357, 3.6); await hold(3.7); mark('back'); await cam(1, 480, 300, 1.2); await hold(6); await stop(); },
};
const only = arg('only'); if (typeof only === 'string' || !arg('cut-only')) for (const n of typeof only === 'string' ? only.split(',') : Object.keys(TAKE)) { try { await TAKE[n](); } catch (e) { log('take', n, 'failed:', String(e.stack || e).slice(0, 300)); if (take) await stop(); } }
log('page errors', JSON.stringify(errs)); await browser.close(); srv.close(); if (!arg('no-cut')) cutAll();
