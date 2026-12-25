// Trailer recorder and cutter for 星萤远征.
//   node tests/trailer.mjs                 record every take, then cut both films
//   node tests/trailer.mjs --only=codex,whale   record these takes again, then cut
//   node tests/trailer.mjs --cut-only [--short | --main]
//   --no-cut records only; --only=captions draws the captions again after a text change
//   --lang=en the same two films in English → demo/trailer_en.mp4, demo/trailer_short_en.mp4, demo/trailer_shots_en.json, takes in demo/.takes/en
//   → demo/trailer.mp4 (main, 122 s), demo/trailer_short.mp4 (20 s), demo/trailer_shots.json, takes in demo/.takes
// The page runs on a stepped clock: timers, animation frames and CSS animations advance 1/30 s, then the picture is taken.
// So a take is smooth and has the same timing on a busy machine. Everything seen is the real game, driven by real mouse and
// key input; the pointer is drawn into the page because a headless browser does not show one.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here), require = createRequire(import.meta.url);
const arg = (n) => { const a = process.argv.find((x) => x === '--' + n || x.startsWith('--' + n + '=')); return a ? a.split('=')[1] || true : null; };
const EN = arg('lang') === 'en', SUF = EN ? '_en' : '', OUT = path.join(root, 'demo'), TAKES = path.join(OUT, '.takes', EN ? 'en' : ''); fs.mkdirSync(TAKES, { recursive: true });
const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);
const FPS = 30, W = 1440, H = 900, K = W / 960; // positions below are the game's own 960x600

// ---------------------------------------------------------------- music
// One piece from the first frame to the last, written for this game: one clock (BAR), F major and its relative D minor, one motif (C F A – G F).
// The picture never starts or stops the music. The score below is counted in bars and hung on the film at one point: the bar line in which
// the returned light arrives. Hits, catches and the hatching only add a sound of their own on top.
const BAR = 1.4205, Q = BAR / 4;
// block: bars, section, chords (one per bar), tune ("note/quarters", 0 = rest), lead instruments, pad, pluck, bass, drums, level in dB [from, to], fill in the last bar
const A1 = '72/1 77/1 81/2 79/1 77/3 76/1 79/1 84/2 82/1 79/3 81/1 77/1 74/2 76/1 77/3 74/1 77/1 82/2 81/1 79/3';
const A2 = '74/1 77/1 81/2 79/1 81/3 82/1 81/1 77/2 79/1 77/3 74/1 79/1 82/2 81/1 79/1 76/2 77/6 0/2';
const SCORE = {
  main: { at: ['awaken', 71], blocks: [
    { sec: '1 fight', key: 'D minor', bars: 8, ch: 'Dm Dm Bb C Dm Gm A Dm', tune: '74/1 77/1 81/2 79/1 77/3 74/1 77/1 82/2 79/1 76/3 77/1 81/1 86/2 82/1 79/3 81/1 79/1 76/1 73/1 74/4', lead: { brass: 0.085 }, pad: 0.045, pluck: 0.03, bass: 'drive', drums: 'full', db: [-15.4, -14.6] },
    { sec: '2 opening', key: 'F major', bars: 4, ch: 'F F Bb C', tune: '0/4 72/1 77/3 0/4 74/1 79/3', lead: { bell: 0.06 }, pad: 0.05, db: [-23.5, -22] },
    { sec: '2 opening', key: 'F major', bars: 8, ch: 'F F C C Dm Dm Bb C', tune: A1, lead: { flute: 0.12 }, pad: 0.05, pluck: 0.018, bass: 'long', db: [-21.6, -21] },
    { sec: '2 opening', key: 'F major', bars: 8, ch: 'Dm Dm Bb Bb Gm C F F', tune: A2, lead: { flute: 0.12, bell: 0.015 }, pad: 0.05, pluck: 0.035, bass: 'long', drums: 'soft', db: [-20.8, -20], fill: 1 },
    { sec: '3 travel', key: 'F major', bars: 8, ch: 'F F C C Dm Dm Bb C', tune: '72/1 77/1 81/1 84/1 79/1 77/1 81/2 76/1 79/1 84/1 82/1 79/3 76/1 81/1 79/1 77/1 74/1 76/1 77/2 74/1 74/1 77/1 82/1 84/1 81/1 79/3', lead: { flute: 0.12, pluck: 0.05 }, pad: 0.05, pluck: 0.045, bass: 'walk', drums: 'light', db: [-19.8, -19.3] },
    { sec: '3 travel', key: 'F major', bars: 8, ch: 'Bb C Am Dm Bb F Gm C', tune: '77/1 82/1 86/2 84/1 82/1 79/2 81/1 84/1 88/2 86/1 84/1 81/2 82/1 81/1 77/2 81/1 79/1 77/2 79/1 82/1 81/1 79/1 76/1 79/1 84/2', lead: { flute: 0.11, pluck: 0.06 }, pad: 0.055, pluck: 0.045, bass: 'walk', drums: 'travel', db: [-19, -18.6], fill: 1 },
    { sec: '3 travel', key: 'F major', bars: 8, ch: 'F F C C Dm Dm Bb C', tune: '84/1 89/1 93/2 91/1 89/3 88/1 91/1 96/2 94/1 91/3 93/1 89/1 86/2 88/1 89/3 86/1 89/1 94/2 93/1 91/3', under: A1, lead: { flute: 0.075, bell: 0.02 }, underLead: { pluck: 0.09, flute: 0.05 }, pad: 0.06, pluck: 0.04, bass: 'walk', drums: 'travel', db: [-18.5, -18] },
    { sec: '3 travel', key: 'F major', bars: 4, ch: 'Dm Dm Bb Bb', tune: '74/1 77/1 81/2 79/1 81/3 82/1 81/1 77/2 79/1 77/3', lead: { flute: 0.12, pluck: 0.05 }, pad: 0.06, pluck: 0.045, bass: 'walk', drums: 'travel', db: [-18, -17.8] },
    { sec: '3 travel', key: 'F major, turning to D minor on its dominant', bars: 2, ch: 'Gm A', tune: '79/1 82/1 79/1 77/1 76/1 73/1 76/1 81/1', lead: { flute: 0.12, brass: 0.02 }, pad: 0.065, pluck: 0.045, bass: 'walk', drums: 'travel', db: [-17.6, -16.8], fill: 1, rise: 1 },
    { sec: '4 battle', key: 'D minor', bars: 6, ch: 'Dm Dm Bb C Dm Dm', tune: '74/1 77/1 81/2 79/1 77/3 74/1 77/1 82/2 84/1 82/1 79/2 81/1 86/1 89/2 88/1 86/3', lead: { brass: 0.075, flute: 0.03 }, pad: 0.05, pluck: 0.035, bass: 'drive', drums: 'full', db: [-15.8, -15.2] },
    { sec: '4 battle', key: 'D minor, opening to F major', bars: 4, ch: 'Gm Bb C C', tune: '79/2 82/2 77/2 82/2 79/4 76/2 79/2', lead: { flute: 0.09, brass: 0.03 }, pad: 0.065, pluck: 0.05, bass: 'walk', drums: 'toms', db: [-16.4, -16.6] },
    { sec: '5 returned light', key: 'F major', bars: 2, ch: 'Bb C', tune: '77/2 82/2 79/2 84/2', lead: { flute: 0.08, bell: 0.03 }, pad: 0.07, pluck: 0.05, bass: 'long', drums: 'roll', db: [-17, -15.5], rise: 2 },
    { sec: '5 returned light', key: 'F major', bars: 6, ch: 'F C Dm Bb F F', tune: '72/1 77/1 81/2 79/1 76/1 84/2 81/1 77/1 86/2 84/1 82/1 86/1 88/1 89/6 0/2', lead: { brass: 0.085, flute: 0.07, bell: 0.02 }, octave: 1, pad: 0.07, pluck: 0.04, bass: 'drive', drums: 'full', thin: 2, db: [-11.2, -11.8] },
    { sec: '6 ending', key: 'F major', bars: 3, ch: 'Bb Gm C', tune: '74/2 77/2 82/3 79/1 76/4', lead: { flute: 0.12 }, pad: 0.05, bass: 'long', db: [-20, -21] },
    { sec: '6 ending', key: 'F major', bars: 4, ch: 'F Bb F F', tune: '72/1 77/1 81/2 79/1 77/3 77/8', lead: { flute: 0.1, bell: 0.05 }, pad: 0.07, bass: 'long', db: [-18.5, -20] },
  ] },
  short: { at: ['awaken', 9], blocks: [
    { sec: '1 travel', key: 'F major', bars: 4, ch: 'F C Dm Bb', tune: '72/1 77/1 81/2 79/1 76/1 84/2 81/1 77/1 74/2 77/1 82/1 81/1 79/1', lead: { flute: 0.12, pluck: 0.05 }, pad: 0.05, pluck: 0.045, bass: 'walk', drums: 'light', db: [-19.5, -18.5] },
    { sec: '1 travel', key: 'F major', bars: 2, ch: 'Gm C', tune: '79/1 82/1 86/2 84/1 82/1 79/2', lead: { flute: 0.11, bell: 0.03 }, pad: 0.06, pluck: 0.045, bass: 'walk', drums: 'travel', db: [-18, -17.5] },
    { sec: '2 returned light', key: 'F major', bars: 2, ch: 'Bb C', tune: '77/2 82/2 79/2 84/2', lead: { flute: 0.09, brass: 0.02 }, pad: 0.07, pluck: 0.05, bass: 'walk', drums: 'roll', db: [-16.5, -15], rise: 2 },
    { sec: '2 returned light', key: 'F major', bars: 3, ch: 'F Bb C', tune: '72/1 77/1 81/2 74/1 77/1 82/2 79/1 84/1 88/2', lead: { brass: 0.085, flute: 0.07, bell: 0.02 }, octave: 1, pad: 0.07, pluck: 0.04, bass: 'drive', drums: 'full', db: [-11.4, -11.4] },
    { sec: '3 ending', key: 'F major', bars: 4, ch: 'F Bb F F', tune: '89/4 0/1 82/1 81/1 79/1 77/8', lead: { flute: 0.1, bell: 0.05 }, pad: 0.07, bass: 'long', db: [-16.5, -19] },
  ] },
};
const CHORD = { F: [41, 53, 57, 60], C: [36, 52, 55, 60], Dm: [38, 50, 53, 57], Bb: [34, 50, 53, 58], Gm: [43, 50, 55, 58], A: [33, 49, 52, 57], Am: [45, 52, 57, 60] }; // bass, then the voices, close to each other
function music(shots, total, file, score) {
  const SR = 44100, N = Math.ceil(total * SR), L = new Float32Array(N), R = new Float32Array(N), TAU = Math.PI * 2;
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const put = (t, dur, f, pan = 0) => { const a = Math.max(0, Math.floor(t * SR)), b = Math.min(N, Math.floor((t + dur) * SR)); for (let i = a; i < b; i++) { const v = f((i - a) / SR); L[i] += v * (1 - Math.max(0, pan)); R[i] += v * (1 + Math.min(0, pan)); } };
  let seed = 7; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  const kick = (t, g = 1) => put(t, 0.32, (x) => Math.sin(TAU * (48 * x + 70 * (1 - Math.exp(-x * 26)) / 26)) * Math.exp(-x * 9) * 0.9 * g);
  const tom = (t, g = 1) => put(t, 0.6, (x) => Math.sin(TAU * (62 * x + 40 * (1 - Math.exp(-x * 18)) / 18)) * Math.exp(-x * 6) * 0.8 * g);
  const snare = (t, g = 1) => put(t, 0.2, (x) => (rnd() * 0.5 + Math.sin(TAU * 190 * x) * 0.3) * Math.exp(-x * 22) * 0.5 * g);
  const hat = (t, g = 1) => { let p = 0; put(t, 0.06, (x) => { const n = rnd(), v = n - p; p = n; return v * Math.exp(-x * 70) * 0.16 * g; }, 0.3); };
  const tone = (t, dur, m, g, kind, pan = 0) => { const f = hz(m); put(t, dur, (x) => {
    const rel = Math.min(1, (dur - x) / (kind === 'pad' ? 0.3 : 0.04)), p = TAU * f * x; let e, w;
    if (kind === 'pad') { e = Math.min(1, x / 0.22) * Math.exp(-x * 0.18); w = Math.sin(p) + 0.35 * Math.sin(2 * p + 0.3) + 0.2 * Math.sin(3 * p + 1); }
    else if (kind === 'bass') { e = Math.min(1, x / 0.008) * Math.exp(-x * 5); w = Math.sin(p) + 0.5 * Math.sin(2 * p) + 0.25 * Math.sin(3 * p); }
    else if (kind === 'flute') { e = Math.min(1, x / 0.05); const v = p + 0.9 * Math.sin(TAU * 5.2 * x) * Math.min(1, x / 0.25); w = Math.sin(v) + 0.18 * Math.sin(2 * v) + 0.06 * Math.sin(3 * v) + rnd() * 0.02; }
    else if (kind === 'brass') { e = Math.min(1, x / 0.03) * (0.75 + 0.25 * Math.exp(-x * 4)); w = 0; for (let k = 1; k <= 7; k++) w += Math.sin(k * p) / k; w *= 0.7; }
    else if (kind === 'bell') { e = Math.exp(-x * 2.2); w = Math.sin(p) + 0.5 * Math.sin(2.76 * p) + 0.25 * Math.sin(5.4 * p); }
    else { e = Math.min(1, x / 0.005) * Math.exp(-x * 7); w = Math.sin(p) + 0.4 * Math.sin(2 * p) + 0.2 * Math.sin(3 * p); }
    return w * e * rel * g; }, pan); };
  const boom = (t, g = 1) => put(t, 0.8, (x) => (Math.sin(TAU * (36 * x + 50 * (1 - Math.exp(-x * 14)) / 14)) * 0.9 + rnd() * 0.35 * Math.exp(-x * 9)) * Math.exp(-x * 5) * 0.85 * g);
  const crash = (t, g = 1) => put(t, 1.6, (x) => rnd() * Math.exp(-x * 2.6) * 0.26 * g);
  const riser = (t, dur, g = 1) => put(t, dur, (x) => { const k = x / dur; return (rnd() * 0.2 * k * k + Math.sin(TAU * (110 * x + 165 * x * x / dur)) * 0.1 * k) * g; });
  // the one clock: every note of the film is counted from bar 1
  const pin = shots.find((s) => s.take.startsWith(score.at[0])), zero = pin.at + pin.form - (score.at[1] - 1) * BAR, T = (bar, q = 0) => zero + bar * BAR + q * Q; // bar 0 = the first bar
  const hush = shots.map((s, i) => s.black && [s.at + s.len - s.hush, shots[i + 1].at - 0.03]).find(Boolean), mute = (t) => hush && t >= hush[0] && t < hush[1];
  const note = (t, ...a) => { if (t >= -0.02 && t < total && !mute(t)) tone(Math.max(0, t), ...a); }, on = (t, f, ...a) => { if (t >= 0 && t < total && !mute(t)) f(t, ...a); };
  const blocks = []; let b0 = 0; for (const b of score.blocks) { blocks.push({ ...b, b0, ch: b.ch.split(' ') }); b0 += b.bars; }
  const chordAt = (t) => { const n = (t - zero) / BAR, b = blocks.find((q) => n < q.b0 + q.bars) || blocks[blocks.length - 1]; return CHORD[b.ch[Math.max(0, Math.min(b.bars - 1, Math.floor(n - b.b0)))]]; };
  [-1.5, -1, -0.5].forEach((q, k) => on(T(0, q), tom, 0.4 + k * 0.2)); // a short pick-up into bar 1
  for (const b of blocks) {
    const sing = (tune, lead) => { let q = 0; for (const w of tune.split(' ')) { const [m, d] = w.split('/').map(Number); if (m) for (const k in lead) { const g = lead[k], t = T(b.b0, q); note(t, k === 'bell' ? 1.8 : k === 'pluck' ? 0.6 : d * Q * 0.97 + 0.03, k === 'bell' ? m + 12 : k === 'brass' ? m - 12 : m, g, k, k === 'flute' ? 0.1 : k === 'brass' ? -0.1 : -0.25); if (b.octave && k === 'brass') note(t, d * Q * 0.97, m, g * 0.55, 'brass', 0.25); } q += d; } if (q !== b.bars * 4) throw new Error(`score: ${b.sec} has ${q} quarters for ${b.bars} bars`); };
    sing(b.tune, b.lead); if (b.under) sing(b.under, b.underLead);
    b.ch.forEach((name, i) => {
      const [root, ...v] = CHORD[name], lo = root > 40 ? root : root + 12, bar = b.b0 + i, last = i === b.bars - 1, still = b.thin && i >= b.bars - b.thin, x = (p) => T(bar, p / 2), next = b.ch[i + 1] === name;
      if (i && b.ch[i - 1] === name) { /* the pad of the bar before is still sounding */ } else { let n = 1; while (b.ch[i + n] === name) n++; v.forEach((m, k) => note(x(0), n * BAR + 0.22, m + 12, b.pad, 'pad', [0, 0.4, -0.4][k])); }
      if (still) { if (i === b.bars - b.thin) { on(x(0), kick, 1); note(x(0), 2.4, lo, 0.16, 'bass'); } return; } // the chord rings, the band has stopped
      if (b.pluck) for (let p = 0; p < 8; p++) note(x(p), 0.24, v[[0, 1, 2, 1, 0, 2, 1, 2][p]] + 24, b.pluck * (p % 2 ? 0.8 : 1), 'pluck', p % 2 ? 0.5 : -0.5);
      if (b.bass === 'long') note(x(0), BAR, lo, 0.1, 'bass');
      if (b.bass === 'walk') for (const [p, up, g] of [[0, 0, 0.16], [3, 0, 0.09], [4, 7, 0.12], [6, next ? 0 : 7, 0.09]]) note(x(p), 0.5, up ? (lo < 48 ? lo + 7 : lo - 5) : lo, g, 'bass');
      if (b.bass === 'drive') for (let p = 0; p < 8; p++) note(x(p), 0.17, lo + (p === 6 ? (lo < 48 ? 7 : -5) : 0), p % 2 ? 0.12 : 0.17, 'bass');
      const D = b.drums, roll = b.fill && last;
      if (D === 'soft') { on(x(0), kick, 0.22); if (i >= 4) [2, 4, 6].forEach((p) => on(x(p), hat, 0.35)); }
      if (D === 'light') { on(x(0), kick, 0.4); on(x(4), snare, 0.12); [2, 4, 6].forEach((p) => on(x(p), hat, 0.5)); }
      if (D === 'travel') { on(x(0), kick, 0.5); on(x(5), kick, 0.28); if (!roll) on(x(4), snare, 0.26); for (let p = 1; p < 8; p++) on(x(p), hat, p % 2 ? 0.3 : 0.55); }
      if (D === 'toms') { [0, 3, 6].forEach((p, k) => on(x(p), tom, [0.9, 0.5, 0.6][k])); for (let p = 0; p < 8; p += 2) on(x(p), hat, 0.45); if (i > 1) on(x(4), snare, 0.22); }
      if (D === 'full') { [0, 3, 4].forEach((p, k) => on(x(p), kick, [1, 0.6, 0.85][k])); [2, 6].forEach((p) => on(x(p), snare, 0.85)); for (let p = 0; p < 8; p++) on(x(p), hat, p % 2 ? 0.6 : 1); }
      if (D === 'roll') { [0, 3, 4].forEach((p) => on(x(p), kick, last ? 0.7 : 0.5)); for (let p = 0; p < (last ? 7 : 8); p++) { on(x(p), tom, (last ? 0.55 : 0.3) + p * 0.04); if (last) on(x(p), snare, 0.3 + p * 0.09); on(x(p), hat, 0.5); } }
      if (roll) { [4, 5, 6, 6.5, 7, 7.5].forEach((p, k) => on(x(p), k % 2 ? snare : tom, 0.2 + k * 0.07)); [0, 1, 2, 3].forEach((k) => note(x(4 + k), 0.3, v[k % 3] + 24 + (k > 2 ? 12 : 0), 0.05, 'pluck', 0.3)); } // a fill that climbs into the next section
    });
    if (b.rise) riser(T(b.b0 + b.bars - b.rise), b.rise * BAR, 0.45 + 0.2 * b.rise);
  }
  // levels: each block is brought to its level, and the gain moves over the last bar before a block, never in a step (only the arrival of the light is quick)
  const pts = blocks.flatMap((b) => { const a = Math.max(0, Math.floor(T(b.b0) * SR)), z = Math.min(N, Math.floor(T(b.b0 + b.bars) * SR)); let q = 0, n = 0; for (let i = a; i < z; i++) { const v = L[i] * L[i] + R[i] * R[i]; if (v > 1e-7) { q += v / 2; n++; } } const own = 10 * Math.log10(q / Math.max(1, n)); return [[T(b.b0), b.db[0] - own], [T(b.b0 + b.bars) - (b.db[1] < -12 && blocks[blocks.indexOf(b) + 1]?.db[0] > -12 ? 0.05 : BAR * 0.75), b.db[1] - own]]; });
  let pi = 0; const target = (t) => { const b = blocks.find((q) => t < T(q.b0 + q.bars)) || blocks[blocks.length - 1]; return b.db[0]; };
  for (let i = 0; i < N; i++) { const t = i / SR; while (pi < pts.length - 2 && t >= pts[pi + 1][0]) pi++; const [t0, d0] = pts[pi], [t1, d1] = pts[pi + 1], k = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))); let g = 10 ** ((d0 + (d1 - d0) * k) / 20); if (hush && t > hush[0] - 0.05 && t < hush[1]) g *= Math.max(0, 1 - (t - hush[0] + 0.05) / 0.5); L[i] *= g; R[i] *= g; }
  // accents on top of the running music: a boom on every hit, a small bell figure (notes of the chord that is sounding) when something good happens, a tick on every click
  for (const s of shots) {
    for (const h of s.hit || []) { const loud = 10 ** ((target(s.at + h) + 15) / 20); boom(s.at + h, Math.min(0.95, 0.62 * loud)); if (loud > 0.9) crash(s.at + h, 0.6); }
    for (const b of s.bell || []) { const v = chordAt(s.at + b).slice(1); [v[0] + 24, v[1] + 24, v[2] + 24, v[0] + 36].forEach((m, i) => tone(s.at + b + i * 0.07, 1.4, m, 0.07, 'bell', i % 2 ? 0.4 : -0.4)); }
    for (const k of s.tick || []) put(s.at + k, 0.05, (x) => Math.sin(TAU * 1500 * x) * Math.exp(-x * 90) * 0.22); }
  const buf = Buffer.alloc(44 + N * 4), fadeA = total - 0.9, soft = (v) => (Math.abs(v) < 0.42 ? v : Math.sign(v) * (0.42 + 0.24 * Math.tanh((Math.abs(v) - 0.42) / 0.24)));
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { const t = i / SR, f = Math.min(1, t / 0.03) * Math.min(1, Math.max(0, (total - t) / (total - fadeA))); buf.writeInt16LE(Math.round(soft(L[i]) * f * 27500), 44 + i * 4); buf.writeInt16LE(Math.round(soft(R[i]) * f * 27500), 46 + i * 4); }
  fs.writeFileSync(file, buf);
  const secs = []; for (const b of blocks) { const q = secs[secs.length - 1]; if (q && q.section === b.sec) q.bars += b.bars; else secs.push({ section: b.sec, from: +T(b.b0).toFixed(3), bar: b.b0 + 1, bars: b.bars, key: b.key }); } return { bar_seconds: BAR, bpm: +(240 / BAR).toFixed(2), first_bar_at: +zero.toFixed(3), sections: secs };
}
// ---------------------------------------------------------------- the English films
// Same shots, same clock, same cut points; only the words change. Names come from the game's own glossary.
const GLOSS = EN ? JSON.parse(fs.readFileSync(path.join(root, 'tools/glossary_en.json'), 'utf8')) : {};
const tx = (zh, en) => (EN ? en : zh); // a button or a line the recorder looks for
const CAP_EN = {
  '你会选哪只？': 'Which one will you choose?', '走近它': 'Walk up to it', '先削弱': '<u>Weaken it</u>', '再收容': '<u>Befriend it</u>', '带它去探路': 'Let it scout ahead', '两束光，叠出一只新的': 'Two lights, one new Lumen', '两束光，叠出一只新的@7': '<small>Two lights, one new Lumen</small>', // beside the longer panel title
  '<b>140</b>只星灵': '<b>140</b> Lumens', '天象改变战局': 'The sky changes the battle', '下一站：星渊': 'Next stop: the Star Abyss', '迟到的光': 'The late light…', '还来得及吗？': 'Will it still be in time?', '免费，无需下载': 'Free, no download', '点开就能玩': 'Just click and play',
};
const said = (t, y) => { if (!EN) return t; const v = CAP_EN[t + '@' + y] || CAP_EN[t] || GLOSS.moves[t] || GLOSS.places[t]; if (!v) throw new Error('no English for ' + t); return v; };
// ---------------------------------------------------------------- the two cuts
// t take · a where the piece starts in the take (from its marks) · n seconds · k shot number in the storyboard
// t take · a, b where the piece starts and ends in the take (from its marks): a piece ends when its action is over and has rested
// x the way in: 'mix' a short dissolve, 'dip' through black, none = a cut · k shot number
// black: seconds of black after the piece (its last 0.45 s fade out)
// hit, bell, tick: seconds in the take where a boom, a bell figure, a click belong · cap [text, from, to (negative = before the end), style, height %]
// a move's name in the cold open: from just before it starts until just after it lands, under our creature or over the foe, in the colour of its element
const move = (name, i, style, after = 0.4) => [name, (m) => m['fx' + i] - (i === 1 ? 0.4 : 0.24), (m) => m['hit' + i] + after, 'mv-' + style, style.startsWith('our') ? 85.5 : 11];
const MAIN = [
  // the cold open: one fight, five blows, then black and silence before the title (the two pieces are one take, the join is not seen)
  { k: 'A1', name: '冷开场：周天蛟四分一度，赤脉熔王爆焰，三环合度，熔岩', t: 'duo', a: (m) => m.fx1 - 0.45, b: (m) => m.fx5 - 0.25, hit: (m) => [m.hit1, m.hit2, m.hit3, m.hit4], cap: [move('四分一度', 1, 'our-plain', 1.35), move('爆炎', 2, 'foe-flame'), move('三环合度', 3, 'our-star'), move('熔岩涌', 4, 'foe-flame', 0.65)] },
  { k: 'A2', name: '冷开场：最后一口气，引力坍缩', t: 'duo', a: (m) => m.fx5 - 0.25, b: (m) => m.hit5 + 2.45, black: 0.95, hit: (m) => m.hit5, hush: 1.6, cap: [move('引力坍缩', 5, 'our-star')] },
  { k: '01', name: '片头菜单：新的旅程', t: 'n_title', x: 'mix', a: () => 0, b: (m) => m.go + 0.5, tick: (m) => m.go },
  { k: '02', name: '接个人', t: 'n_talk', x: 'dip', a: () => 0, b: (m, l) => l },
  { k: '03', name: '选第一位搭档', t: 'starter', x: 'mix', a: () => 0, b: (m) => m.yes + 0.3, tick: (m) => m.pick, cap: [['你会选哪只？', 0.5, -0.9, 'play', 8]] },
  { k: '04', name: '舰桥，星图，选翠原星出发', t: 'n_ship', x: 'mix', a: () => 0.3, b: (m) => m.fly + 0.8, tick: (m) => m.planet },
  { k: '05', name: '着陆，走路，遇见第一只野生星灵', t: 'n_ship', x: 'mix', a: (m) => m.land + 0.1, b: (m) => m.menu, tick: (m) => m.meet, cap: [['走近它', (m) => m.there + 0.1, (m) => m.battle - 0.05, 'play', 90]] },
  { k: '06', name: '第一场战斗：技能，招式，命中', t: 'n_ship', a: (m) => m.menu, b: (m) => m.hit + 0.75, tick: (m) => m.click, hit: (m) => m.hit, cap: [['先削弱', 0.5, -0.5, 'play', 14]] },
  { k: '07', name: '背包，胶囊，收容成功', t: 'n_ship', x: 'mix', a: (m) => m.bag - 0.9, b: (m) => m.caught + 0.9, tick: (m) => m.throw, bell: (m) => m.caught - 0.7, cap: [['再收容', 0.5, 3.6, 'play', 14]] },
  { k: '08', name: '新伙伴排到队首', t: 'n_team', x: 'mix', a: () => 0, b: (m) => m.first + 1.1, tick: (m) => m.first },
  { k: '09', name: '它循着脚印刨出东西', t: 'n_dig', x: 'mix', a: (m) => m.go - 1, b: (m) => m.done + 1.1, bell: (m) => m.hit, cap: [['带它去探路', 0.5, 3.4, 'play', 14]] },
  // further on
  { k: '11', name: '云鲸从头顶过去', t: 'whale', x: 'dip', a: () => 0.1, b: () => 4.3, cap: [['穹风星', 0.6, 3.4, 'name', 88]] },
  { k: '15', name: '分光台：两位伙伴，中间一颗光卵', t: 'hatch', x: 'mix', a: () => 0.1, b: (m) => m.egg, tick: (m) => m.pair, cap: [['两束光，叠出一只新的', (m) => m.pair + 0.3, -0.3, 'play', 7]] },
  { k: '15', name: '光卵醒了', t: 'wake', x: 'mix', a: () => 0.1, b: () => 4.35, bell: () => 1.75 },
  { k: '14', name: '图鉴停在曜炎狐：最初那只小狐狸的样子一路变过来', t: 'codex', x: 'mix', a: () => 0, b: (m) => m.open + 3.2, tick: (m) => m.open, cap: [['<b>140</b>只星灵', 0.5, 2.9, 'play', 91]] },
  { k: '16', name: '坠日', t: 'twin', x: 'dip', a: () => 0.1, b: () => 3.7, cap: [['炽岩星', 0.6, 3.4, 'name', 88]] },
  { k: '17', name: '坠日下的战斗：对手的风暴，我方的热浪', t: 'duel', x: 'mix', a: (m) => m.open + 0.3, b: (m) => m.hit + 1.3, tick: (m) => m.click, hit: (m) => [m.foehit, m.hit], cap: [['天象改变战局', (m) => m.foehit + 0.7, (m) => m.foehit + 3, 'play', 92]] },
  { k: '20', name: '星图，飞往星渊', t: 'map', x: 'dip', a: () => 0.1, b: (m) => m.go + 1.2, tick: (m) => m.pick, cap: [['下一站：星渊', 0.5, -0.3, 'story', 9]] },
  { k: '21', name: '归光：四十年前出发的光', t: 'awaken', x: 'dip', a: () => 0.8, b: (m) => m.form, tick: (m) => m.press },
  { k: '21', name: '衔昼狐，把天叫亮，对手倒下', t: 'awaken', a: (m) => m.form, b: (m) => m.gone + tx(0.5, 0.467), bell: (m) => m.form + 0.05, tick: (m) => m.sig, hit: (m) => m.hit },
  { k: '22', name: '飞船独自航行', t: 'title', x: 'dip', a: () => 0.1, b: (m) => m.back - 0.1, cap: [['迟到的光', 0.6, 2.7, 'story', 84], ['还来得及吗？', 2.8, -0.1, 'story', 84]] },
  { k: '23', name: '片名', t: 'title', x: 'mix', a: (m) => m.back, b: (m) => m.back + 5.3, cap: [['免费，无需下载', 1.1, 3.15, 'play', 74], ['点开就能玩', 3.2, 5.3, 'play', 74]] },
];
const SHORT = [
  { k: '1', name: '选第一位搭档', t: 'starter', a: (m) => m.pick - 1.9, b: (m) => m.pick + 0.6, tick: (m) => m.pick, cap: [['你会选哪只？', 0.2, -0.1, 'play', 8]] },
  { k: '2', name: '它的招式命中', t: 'n_ship', x: 'mix', a: (m) => m.hit - 1.1, b: (m) => m.hit + 0.7, hit: (m) => m.hit },
  { k: '3', name: '收容成功', t: 'n_ship', x: 'mix', a: (m) => m.caught - 1.6, b: (m) => m.caught + 0.95, bell: (m) => m.caught - 0.7 },
  { k: '4', name: '光卵醒了', t: 'wake', x: 'mix', a: () => 0.45, b: () => 3.2, bell: () => 1.75, cap: [['两束光，叠出一只新的', 0.35, -0.1, 'play', 6]] },
  { k: '5', name: '归光：四十年前出发的光', t: 'awaken', x: 'mix', a: (m) => m.press - 1.15, b: (m) => m.sigmenu, tick: (m) => m.press, bell: (m) => m.form + 0.05 },
  { k: '6', name: '把天叫亮', t: 'awaken', a: (m) => m.fx + 0.25, b: (m) => m.hit + 1.5, hit: (m) => m.hit },
  { k: '7', name: '片名', t: 'title', x: 'dip', a: (m) => m.back + 0.3, b: (m) => m.back + 4.35, cap: [['免费，无需下载', 0.6, 3.9, 'play', 72], ['点开就能玩', 1.6, 3.9, 'play', 84]] },
];
const capFile = (text, style) => path.join(TAKES, `cap_${style}_${[...text].map((c) => c.codePointAt(0).toString(16)).join('').slice(0, EN ? 200 : 80)}.png`);
const capList = () => { const m = new Map(); for (const s of [...MAIN, ...SHORT]) for (const [text, , , style, y] of s.cap || []) m.set(capFile(said(text, y), style), [said(text, y), style]); return m; };
const MIX = { mix: 0.35, dip: 0.4 };
// Waits in which a finished message only stands there are shortened by a soft join: [end of the piece before, start of the piece after], from the marks.
// No action lies between them: every move, shake and hit of the take stays whole.
const SOFT = 0.2, WAITS = {
  n_ship: (m) => [[m.battle + 1.17, m.battle + 1.32], [m.battle + 2.07, m.battle + 2.27], [m.click + 0.55, m.click + 0.7], [m.throw + 0.53, m.throw + 1.18]],
  duo: (m) => [1, 2, 3, 4].map((i) => [m['hit' + i] + (i === 1 ? 1.75 : 0.95), m['fx' + (i + 1)] - 0.3]).concat([[m.hit5 + 1.2, m.hit5 + 1.75]]),
  duel: (m) => [[m.foe - tx(0.38, 0.4135), m.foe - 0.13], [m.foehit + 0.96, m.foehit + tx(1.26, 1.3265)]], // the English messages stand 1 and 2 frames longer
  awaken: (m) => [[m.sig + 0.6, m.sig + 0.75]],
};
const tightened = {};
function tight(name) { // the take without those waits, with its marks moved
  if (!WAITS[name]) return name; if (tightened[name]) return tightened[name];
  const fr = (x) => Math.round(x * FPS) / FPS, { marks, len } = JSON.parse(fs.readFileSync(path.join(TAKES, name + '.json'), 'utf8')), w = WAITS[name](marks).map((q) => q.map(fr)), out = name + '_t', g = [];
  const at = (v) => +(v - w.reduce((a, [e, b]) => a + (v >= b ? b - e + SOFT : v > e ? v - e : 0), 0)).toFixed(3), parts = [0, ...w.map((q) => q[1])].map((a, i) => [a, i < w.length ? w[i][0] : fr(len)]); let t = 0;
  g.push(`[0:v]fps=${FPS},split=${parts.length}${parts.map((_, i) => `[s${i}]`).join('')}`); parts.forEach(([a, b], i) => { g.push(`[s${i}]trim=start_frame=${Math.round(a * FPS)}:end_frame=${Math.round(b * FPS)},setpts=PTS-STARTPTS,settb=AVTB[p${i}]`); if (i) { t -= SOFT; g.push(`[${i > 1 ? 'q' + (i - 1) : 'p0'}][p${i}]xfade=transition=fade:duration=${SOFT}:offset=${t.toFixed(4)},fps=${FPS},settb=AVTB[q${i}]`); } t += b - a; });
  execFileSync('nice', ['ffmpeg', '-loglevel', 'error', '-y', '-i', path.join(TAKES, name + '.mp4'), '-filter_complex', g.join(';'), '-map', `[q${parts.length - 1}]`, '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '12', '-pix_fmt', 'yuv420p', '-threads', '6', path.join(TAKES, out + '.mp4')], { stdio: 'inherit' });
  fs.writeFileSync(path.join(TAKES, out + '.json'), JSON.stringify({ len: +t.toFixed(3), marks: Object.fromEntries(Object.entries(marks).map(([k, v]) => [k, at(v)])) })); log(`  ${name}: waits shortened by ${(len - t).toFixed(2)} s`);
  return tightened[name] = out;
}
function cut(list, out) {
  const fr = (x) => Math.round(x * FPS) / FPS, marks = {}; let t = 0; const shots = list.map((s) => ({ ...s, t: tight(s.t) })).map((s, i) => {
    let n; const { marks: m, len } = marks[s.t] = marks[s.t] || JSON.parse(fs.readFileSync(path.join(TAKES, s.t + '.json'), 'utf8')), a = fr(Math.max(0, s.a(m, len))), over = i && s.x ? fr(MIX[s.x]) : 0, at = fr(t - over), rel = (f) => (f ? [f(m)].flat().map((v) => +Math.max(0, v - a).toFixed(3)) : undefined);
    if (s.b(m, len) > len + 0.02) log(`  ${s.k} ${s.name}: the take ends ${(s.b(m, len) - len).toFixed(2)} s too early`);
    n = fr(Math.min(len, s.b(m, len)) - a); const when = (v) => at + (typeof v === 'function' ? v(m) - a : v < 0 ? n + v : v);
    const film = n; n = fr(n + (s.black || 0)); t = at + n; return { shot: s.k, label: s.name, at: +at.toFixed(3), len: n, in: s.x || 'cut', over, take: s.t, from: a, form: m.form == null ? undefined : m.form - a, hit: rel(s.hit), bell: rel(s.bell), tick: rel(s.tick), hush: s.hush, film, black: s.black, caps: (s.cap || []).map(([zh, b, e, style, y]) => [said(zh, y), b, e, style, y]).map(([text, b, e, style, y]) => ({ text: text.replace(/<.*?>/g, ''), from: when(b), to: when(e), style, y, file: capFile(text, style) })) };
  });
  const total = t, wav = path.join(TAKES, 'music.wav'), input = [], g = []; const played = music(shots, total, wav, SCORE[list === MAIN ? 'main' : 'short']);
  shots.forEach((s, i) => { input.push('-ss', s.from.toFixed(3), '-t', (s.film + 0.2).toFixed(3), '-i', path.join(TAKES, s.take + '.mp4')); g.push(`[${i}:v]fps=${FPS},trim=end_frame=${Math.round(s.film * FPS)},setpts=PTS-STARTPTS${s.black ? `,fade=t=out:st=${(s.film - 0.45).toFixed(3)}:d=0.45,tpad=stop_duration=${s.black}:color=black,trim=end_frame=${Math.round(s.len * FPS)}` : ''},settb=AVTB[v${i}]`); if (i) g.push(`[${i > 1 ? 'j' + (i - 1) : 'v0'}][v${i}]${s.over ? `xfade=transition=${s.in === 'dip' ? 'fadeblack' : 'fade'}:duration=${s.over.toFixed(4)}:offset=${s.at.toFixed(4)}` : 'concat=n=2:v=1:a=0'},fps=${FPS},settb=AVTB[j${i}]`); });
  g.push(`[j${shots.length - 1}]fade=t=in:st=0:d=0.3,fade=t=out:st=${(total - 0.7).toFixed(2)}:d=0.7[c0]`);
  let n = shots.length, c = 0; for (const s of shots) for (const q of s.caps) { input.push('-itsoffset', q.from.toFixed(3), '-loop', '1', '-framerate', String(FPS), '-t', (q.to - q.from).toFixed(3), '-i', q.file); const d = q.style.startsWith('mv-') ? 0.15 : 0.25; g.push(`[${n}:v]format=rgba,fade=t=in:st=${q.from.toFixed(3)}:d=${d}:alpha=1,fade=t=out:st=${(q.to - d - 0.05).toFixed(3)}:d=${d}:alpha=1[k${c}]`, `[c${c}][k${c}]overlay=eof_action=pass:x=0:y=${Math.round((q.y / 100) * H - H / 2)}:enable='between(t,${q.from.toFixed(3)},${(q.to - 0.05).toFixed(3)})'[c${++c}]`); n++; }
  input.push('-i', wav);
  execFileSync('nice', ['ffmpeg', '-loglevel', 'error', '-y', ...input, '-filter_complex', g.join(';'), '-map', `[c${c}]`, '-map', `${n}:a`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-maxrate', total > 60 ? '1450k' : '2750k', '-bufsize', '6000k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-t', total.toFixed(2), '-movflags', '+faststart', '-threads', '6', path.join(OUT, out)], { stdio: 'inherit' });
  log(out, total.toFixed(2), 's', (fs.statSync(path.join(OUT, out)).size / 1e6).toFixed(1), 'MB'); shots.forEach((s) => log(`  ${s.at.toFixed(2).padStart(6)}  +${s.len.toFixed(2)}  ${s.in.padEnd(3)} ${s.shot} ${s.label}${s.caps.map((q) => `  「${q.text}」${(q.to - q.from).toFixed(1)}s`).join('')}`));
  return { file: out, total, music: played, shots: shots.map(({ caps, form, ...s }) => ({ ...s, captions: caps.map(({ text, from, to }) => ({ text, from: +from.toFixed(2), to: +to.toFixed(2) })) })) };
}
function cutAll() {
  const f = path.join(OUT, `trailer_shots${SUF}.json`); let old = {}; try { old = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { /* first cut */ }
  const o = { main: old.main, short: old.short }; if (!arg('short')) o.main = cut(MAIN, `trailer${SUF}.mp4`); if (!arg('main')) o.short = cut(SHORT, `trailer_short${SUF}.mp4`); fs.writeFileSync(f, JSON.stringify(o, null, 1));
}
const undrawn = [...capList().keys()].some((f) => !fs.existsSync(f)); // a changed caption text has no picture yet: the page draws it first
if (arg('cut-only') && !undrawn) { cutAll(); process.exit(0); }

// ---------------------------------------------------------------- browser + server
const pw = require(path.join(os.homedir(), 'sunny_town/tests/node_modules/playwright-core'));
let chrome; const base = path.join(os.homedir(), '.cache/ms-playwright');
const walk = (d, n) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory() && n < 4) walk(p, n + 1); else if (/^(headless_shell|chrome|chrome-headless-shell)$/.test(f)) chrome = chrome || p; } };
for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium')).sort().reverse()) walk(path.join(base, d), 0);
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(root, u), (e, d) => { if (e) { r.writeHead(404); r.end(); } else { if (EN && u === '/js/battle_ui.js') { d = String(d); if (!d.includes('dt * TYPE_SPEED')) log('  battle message pace not found'); d = d.replace('dt * TYPE_SPEED', 'dt * TYPE_SPEED * window.__pace(msg.full)'); } r.writeHead(200, { 'content-type': MIME[path.extname(u)] || 'application/octet-stream' }); r.end(d); } }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${srv.address().port}/`;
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
// English: a battle message has two or three times the letters. In the film each one is typed in the time its Chinese line takes, so a fight keeps its length and every blow its place.
if (EN) await ctx.addInitScript((names) => {
  const zhOf = new Map(names), wrap = new Map(), seen = new Map(); let LL;
  Object.defineProperty(window, 'LL', { configurable: true, get: () => LL, set: (f) => { LL = (zh, en) => { const v = f(zh, en); if (typeof v === 'string' && typeof zh === 'string' && v !== zh) { if (v && zh.includes(v)) wrap.set(v, zh.length - v.length); else zhOf.set(v, zh); } return v; }; } });
  // letters of the Chinese line: a name or a phrase that was put into it in English is counted in Chinese too
  const count = (t, deep = 0) => { let s = zhOf.get(t), n = wrap.get(t) || 0; if (!s) return n + t.length; if (deep < 4) for (let k = 0; k < 6 && /[A-Za-z]{2}/.test(s); k++) { let best = ''; for (const q of [...zhOf.keys(), ...wrap.keys()]) if (q.length > 2 && q.length > best.length && q !== t && s.includes(q)) best = q; if (!best) break; s = s.replace(best, ''); n += count(best, deep + 1); } return n + s.length; };
  window.__pace = (t) => { if (!seen.has(t)) seen.set(t, zhOf.has(t) ? Math.max(1, t.length / count(t)) : 2.4); return seen.get(t); };
}, ['species', 'moves', 'items', 'abilities', 'places', 'people', 'elements'].flatMap((k) => Object.entries(GLOSS[k] || {}).map(([zh, en]) => [en, zh])).filter(([en]) => typeof en === 'string'));
const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), errs = [];
page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' && !/404|ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
let busy = 0; page.on('request', () => busy++); page.on('requestfinished', () => busy--); page.on('requestfailed', () => busy--);
const real = (ms) => new Promise((r) => setTimeout(r, ms));
const net = async () => { for (let q = 0, i = 0; q < 3 && i < 100; i++) { await real(60); q = busy > 0 ? 0 : q + 1; } };
const ev = (f, a) => page.evaluate(f, a);

// ---------------------------------------------------------------- the camera
let take = null, slow = 1, mouse = { x: 480, y: 330 };
async function frame() {
  await ev((ms) => __vt.step(ms), 1000 / 30 / slow);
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
// a hand: eases in and out on a slightly bent path, rests on the button before it clicks
const glide = async (x, y, sec = 0.6) => { const a = mouse, n = Math.max(1, Math.round(sec * FPS)), dx = x - a.x, dy = y - a.y, bend = 0.07 * (dx > 0 ? -1 : 1); for (let i = 1; i <= n; i++) { const k = i / n, e = k * k * k * (k * (6 * k - 15) + 10), w = Math.sin(Math.PI * e) * bend; await place(a.x + dx * e - dy * w, a.y + dy * e + dx * w); await frame(); } };
const tap = async () => { await ev(([x, y]) => { const r = document.createElement('i'), m = window.__cam; if (!m.ui) { x = (x * m.z + m.x * 1.5); y = (y * m.z + m.y * 1.5); } r.className = 'tr-tap'; r.style.left = x + 'px'; r.style.top = y + 'px'; if (document.getElementById('tr-cur')) document.body.appendChild(r); setTimeout(() => r.remove(), 500); }, [mouse.x * K, mouse.y * K]); await page.mouse.down(); await page.mouse.up(); };
// middle of the first visible element that matches a selector and a text
const spot = (sel, text = '', nth = 0) => ev(({ sel, text, nth, K }) => { const L = [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(e).visibility !== 'hidden' && (e.innerText || '').includes(text); }), e = L[nth]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: (r.x + r.width / 2) / K, y: (r.y + r.height / 2) / K, w: r.width / K, h: r.height / K }; }, { sel, text, nth, K });
const until = async (f, a, max = 20) => { for (let t = 0; t < max; t += 1 / FPS) { const v = await ev(f, a); if (v) return v; await frame(); } log('  waited in vain', String(f).slice(0, 80)); return null; };
const go = async (p, sec = 0.65, rest = 0.35) => { if (!p) throw new Error('nothing to click'); await glide(p.x, p.y, sec); await hold(rest); await tap(); };

const CSS = `#tr-cur{position:fixed;left:0;top:0;z-index:99999;pointer-events:none;filter:drop-shadow(0 3px 4px rgba(0,0,0,.45))}
.tr-tap{position:fixed;z-index:99998;width:14px;height:14px;margin:-7px;border-radius:50%;border:4px solid #ffe27a;pointer-events:none;animation:trtap .42s ease-out forwards}@keyframes trtap{to{transform:scale(4.6);opacity:0}}
@keyframes ui-pop{from{opacity:0}}.ui-toast,.ui-toasts{display:none!important}.ui-dialog-text{font-size:26px!important}.ui-dialog-name{font-size:19px!important}.tr-off,.tt-lang{visibility:hidden!important}`;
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
  await page.goto(url + (EN ? '?lang=en' : '')); await net(); await ev(() => document.fonts && Promise.all(['ZCOOL KuaiLe', 'Noto Sans SC'].map((f) => document.fonts.load('20px "' + f + '"', '星萤远征' + (window.SF_LANG === 'en' ? ' Star Firefly…’é' : ''))))).catch(() => {});
  await ev((css) => { const c = document.createElement('style'); c.textContent = css; document.head.appendChild(c); G.ui.toast = () => null; G.autoLearn = true; }, CSS);
  await sharp(); await place(480, 330); if (o.raw) { await hold(0.6); return; }
  await ev((o) => {
    G.S.started = true; for (const f of ['ship_intro'].concat(o.flags || [])) G.S.flags[f] = 1; G.S.team.length = 0; G.S.coins = 1280; G.S.name = o.name; G.S.bag.capsule = 9;
    if (o.late !== false) { for (const p of (G.allPlanets ? G.allPlanets() : [])) G.S.flags['boss_' + (p.id || p)] = 1; for (const id in G.SPECIES) { G.S.seen[id] = 1; G.S.caught[id] = 1; } }
    for (const [sp, lv] of o.team || [['star_1c', 60]]) G.addMon(G.makeMon(sp, lv)); G.save = () => true;
  }, { name: tx('小萤', 'Glim'), ...o });
}
// the game itself moves closer and dims the edges while a companion works on the ground; for the film that lean-in is held at its very start, so the picture stays still
const still = () => ev(() => { const R = G.follow.run(); let v = R.cam; Object.defineProperty(R, 'cam', { configurable: true, get: () => Math.min(v, 0.0102), set: (n) => { v = n; } }); });
const quiet = () => ev(() => { window.__each = () => { const R = G.follow.run(); if (R && R.pal) { R.pal.talk = null; } if (R) R.card = null; }; }); // no speech bubbles, no note cards
const tidy = (keep = '') => ev((keep) => { const st = G.worldState(); let v = st.lab; Object.defineProperty(st, 'lab', { configurable: true, get: () => v, set: (n) => { for (const k in n) if (!(keep && n[k].kind === keep)) n[k].a = 0; v = n; } }); }, keep);
const clearSky = (pid) => ev((pid) => { const s = G.sky.state(); for (let i = 0; i < 4000 && G.sky.now(pid); i++) s.clock += 5; }, pid); // wait for ordinary weather
const hud = (on) => ev((on) => { if (!on) G.hud.hide(); else G.hud.show(); }, on);
const bare = (on = true) => ev((on) => { document.getElementById('ui').style.visibility = on ? 'hidden' : ''; }, on); // world shots without the top bar and the chips
const settle = async (sec = 0.5) => { await hold(0.1); await net(); await hold(sec); await net(); };


// ---------------------------------------------------------------- battle helpers
const menu = async () => { for (let i = 0; i < 160; i++) { if (await spot('.bt-menu button', tx('技能', 'Moves'))) return; await page.mouse.click(480 * K, 540 * K); await hold(0.1); } throw new Error('no battle menu'); };
// remember every move effect with the time it starts
const watchFx = () => ev(() => { if (!window.__mk) { const make = G.MoveFx.make; window.__mk = 1; G.MoveFx.make = (...a) => { const fx = make(...a); if (fx) window.__fx.push({ id: a[0], t: performance.now(), hit: fx.hit, end: fx.end }); return fx; }; } window.__fx = []; });
const fxOf = (id) => until((id) => { const f = window.__fx.find((q) => q.id === id); return f && { hit: f.hit, end: f.end, el: (performance.now() - f.t) / 1000 }; }, id, 14);
const battle = (o) => ev((o) => { for (const m of G.S.team) { m.hp = G.statsOf(m).hp; } if (o.moves) o.moves.forEach((l, i) => { if (l) G.S.team[i].moves = l.map((id) => ({ id, pp: G.MOVES[id].pp })); }); const f = G.makeMon(o.foe, o.flv); if (o.fmoves) f.moves = o.fmoves.map((id) => ({ id, pp: 30 })); G.startBattle({ kind: 'wild', foes: [f], canCatch: !!o.can, canRun: true, backdrop: o.bd || G.PLANETS[o.area.split('_')[0]].areas[+o.area.split('_')[1] - 1].backdrop }); }, o);
// the message box and the plates, for shots in which only the creatures matter
const strip = (plates = true) => ev((plates) => { const c = document.createElement('style'); c.id = 'tr-strip'; c.textContent = '#ui{opacity:0!important}'; if (plates) document.head.appendChild(c); }, plates);

async function skyTake(name, pid, id, pal, area, from, to, sec) {
  await open({ team: [[pal, 30]] }); await quiet(); await bare(); if (EN) await ev(({ pid, area }) => { G.PLANETS[pid].name = G.PLANETS[pid].areas[area].name = ''; }, { pid, area }); /* the place plate is longer in English and would reach into the picture from the left */ await ev(({ pid, area, from }) => G.go('world', { planet: pid, area: G.PLANETS[pid].areas[area].id, x: from[0], y: from[1] }), { pid, area, from }); await hold(0.2);
  await ev(({ pid, id }) => { G.sky.demo(pid, id, { card: false, stay: true }); const R = G.follow.run(); if (R) R.st.banner = 99; const w = G.sky.now(pid); if (w) G.sky.state().done[pid] = w.p.id + ':' + Math.round(w.a); }, { pid, id }); await ev(() => { const f = G.fx.text; G.fx.text = (x, y, t, ...a) => (/它出来了|It came out/.test(t) ? null : f(x, y, t, ...a)); }); await tidy(); await cam(1.2, 560, 300); await settle(6); roll(name); await hold(0.4); await place(to[0], to[1]); await tap(); await hold(sec); await stop();
}

// ---------------------------------------------------------------- the takes
const TAKE = {
  // a new player, from the title screen on: one save, nothing given, the real order and the real levels
  async fresh() {
    await open({ raw: 1 }); await cursor(true); await ev(() => { G.save = () => true; G.on('scene', (e) => { if (e.name === 'battle' || e.name === 'starmap') { window.__camGo = null; Object.assign(window.__cam, { z: 1, x: 0, y: 0 }); } }); }); await settle(1.5);
    const line = () => ev(() => { const e = document.querySelector('.ui-dialog'); return e ? e.getAttribute('aria-label') : ''; }), typed = () => until(() => { const e = document.querySelector('.ui-dialog-next'); return e && e.classList.contains('on'); }, null, 5);
    const skip = async (sel, max = 80) => { for (let i = 0; i < max && !(await spot(sel)); i++) { await page.mouse.click(480 * K, 520 * K); await hold(0.15); } }; // click through what the film leaves out
    // title
    let p = await spot('.tt-btn', tx('新的旅程', 'New Journey')); await place(p.x + 190, p.y + 70); roll('n_title'); await hold(1); await go(p, 0.8); mark('go'); await hold(1); await stop();
    // the captain
    for (let i = 0; i < 80 && !/我们去哪儿|Where are we going/.test(await line()); i++) { await page.mouse.click(480 * K, 520 * K); await hold(0.12); } await cam(1.9, 495, 470); await place(700, 552); await hold(0.1); roll('n_talk'); mark('q1');
    const turn = { a1: 1.433, q2: 3.033, a2: 4.667, end: 6.9 }; // English: the lines change at the moments of the Chinese film
    for (const k of ['a1', 'q2', 'a2', 'end']) { await typed(); if (EN) log('  line', k, 'typed at', (take.n / FPS).toFixed(2)); await hold(EN ? Math.max(0, turn[k] - take.n / FPS) : k === 'end' ? 1.6 : 1.35); if (k === 'end') break; await tap(); mark(k); } await stop(); await cam(1);
    // name, then the three companions
    await skip('#sf-name-input'); await page.fill('#sf-name-input', tx('小萤', 'Glim')); p = await spot('#ui .btn.primary', tx('确认登记', 'Sign On')); await page.mouse.click(p.x * K, p.y * K); await hold(0.3); await skip('.st-card');
    await settle(0.8); await ev(() => { document.querySelector('.st-box .title').style.visibility = 'hidden'; }); await cam(1.12, 480, 300, 0, true); const d = [await spot('.st-card', '', 0), await spot('.st-card', '', 1), await spot('.st-card', '', 2)];
    await place(d[0].x - 40, d[0].y + 190); await hold(0.3); roll('starter'); await hold(0.35); for (let i = 0; i < 3; i++) { await glide(d[i].x + 40, d[i].y + 30, 0.55); await hold(i < 2 ? 0.65 : 0.45); } await tap(); mark('pick'); await hold(0.75); p = await spot('#ui .btn.primary', tx('与它结伴出发', 'Set Off Together')); await go(p, 0.6); mark('yes'); await hold(0.6); await stop(); await cam(1);
    // the ship: walk to the star map, choose the first planet
    await until(() => document.querySelector('.ui-dialog'), null, 6); for (let i = 0, q = 0; i < 90 && q < 8; i++) { if (await line()) { q = 0; await page.mouse.click(480 * K, 520 * K); } else q++; await hold(0.12); }
    await place(300, 330); await page.mouse.click(320 * K, 500 * K); await hold(1.4); await quiet(); await settle(0.4); await cam(1.12, 480, 320); await place(620, 350); roll('n_ship'); await hold(0.4); await go({ x: 480, y: 372 }); mark('go'); await until(() => G.sceneName === 'starmap', null, 5); await cam(1); mark('map'); await hold(0.8); await go({ x: 208, y: 450 }, 0.75); mark('planet'); await until(() => [...document.querySelectorAll('#ui .btn.primary')].some((b) => /出发|Set Off/.test(b.innerText)), null, 3); await hold(1.1); p = await spot('#ui .btn.primary', tx('出发', 'Set Off')); await go(p, 0.7); mark('fly');
    // the landing, a short walk, the first wild creature
    await until(() => G.sceneName === 'world', null, 8); await ev(() => { const st = G.worldState(); st.c.wild.length = 1; st.c.pending = []; Object.assign(st.c.wild[0], { sp: 'plain_1a', lv: 3, x: 520, y: 512, tx: 520, ty: 512, wait: 60, dir: -1, alt: 0 }); const w = st.c.wild[0], f = window.__each, t = G.fx.text; window.__each = () => { f(); const L = G.sceneName === 'world' && G.worldState().c.wild; if (L && L.includes(w)) { L.length = 0; L.push(w); } }; G.fx.text = (x, y, s, ...a) => (/它出来了|It came out/.test(s) ? null : t(x, y, s, ...a)); }); await tidy('wild'); await watchFx(); mark('land'); await cam(1.45, 400, 430); await hold(1.3); await glide(345, 470, 0.9); await hold(0.35); await tap(); mark('walk'); await hold(1.5); mark('there');
    await hold(0.3); await go({ x: 520, y: 492 }, 0.8, 0.45); mark('meet'); await until(() => G.sceneName === 'battle', null, 6); await cam(1); mark('battle');
    // the first battle, all of it
    let m0 = false; for (let i = 0; i < 300 && !m0; i++) { await frame(); m0 = !!(await spot('.bt-menu button', tx('技能', 'Moves'))); } mark('menu'); await hold(0.6); await go(await spot('.bt-menu button', tx('技能', 'Moves')), 0.7); mark('open'); await hold(0.7); await go(await spot('.bt-mv', tx('火花', 'Cinder Spit')), 0.6, 0.4); mark('click'); let f = await fxOf('flame_spark'); mark('hit', f.hit - f.el); m0 = false; for (let i = 0; i < 400 && !m0; i++) { await frame(); m0 = !!(await spot('.bt-menu button', tx('背包', 'Bag'))); } mark('menu2'); log('  foe', await ev(() => { const f = G.sceneParams.foes[0]; return f.hp + '/' + G.statsOf(f).hp; }));
    // the first capsule
    await hold(0.5); await go(await spot('.bt-menu button', tx('背包', 'Bag'))); mark('bag'); await hold(0.7); await go(await spot('.bt-row', tx('萤光胶囊', 'Glow Capsule')), 0.65); mark('throw'); await until(() => /收容了|挣脱|逃|befriended|slipped out/.test((document.querySelector('.bt-msg') || {}).innerText || ''), null, 12); mark('caught'); log('  ', await ev(() => document.querySelector('.bt-msg').innerText)); await hold(2); await stop();
    for (let i = 0; i < 60 && (await ev(() => G.sceneName)) !== 'world'; i++) { await page.mouse.click(480 * K, 540 * K); await hold(0.15); } await hold(0.6); for (let i = 0; i < 30 && await line(); i++) { await page.mouse.click(480 * K, 540 * K); await hold(0.15); }
    // the team: the new one goes first
    await ev(() => { const st = G.worldState(); st.c.wild.length = 0; st.c.pending = []; st.player.x = 450; st.player.y = 480; st.target = null; st.banner = 99; }); await tidy(); await hold(1.5); await settle(0.3); await cam(1.8, 370, 480); await ev(() => { window.__cam.ui = true; }); await place(560, 200); roll('n_team'); await hold(0.4); await go(await spot('#ui button', tx('队伍', 'Team')), 0.6); mark('open'); await hold(0.9); await go(await spot('.ui-back button', tx('设为首发', 'Set as Lead')), 0.7); mark('first'); await hold(1.3); await stop(); await cam(1);
    p = await spot('.ui-back button', tx('关闭', 'Close')); await page.mouse.click(p.x * K, p.y * K); await hold(1.2); await settle(0.2);
    // and it finds the way: a trail only a creature like this can follow
    await cam(1.8, 370, 480); await still(); await place(430, 440); roll('n_dig'); await hold(0.5); await go({ x: 328, y: 508 }, 0.6); mark('go'); await until(() => G.follow.run().act && G.follow.run().act.ph !== 'go', null, 8); mark('act'); await until(() => { const a = G.follow.run().act; return a && G.t - a.t >= a.beat - 0.04; }, null, 5); await tap(); await frame(); mark('hit'); await until(() => !G.follow.run().act, null, 8); mark('done'); await hold(1.6); await stop();
  },
  // star map, then the ship sets out
  async map() {
    await open({ team: [['flame_1b', 30]] }); await cursor(true); await ev(() => { delete G.S.flags.boss_nebula; G.go('starmap'); }); await ev(() => G.hud.hide()); await settle(1); await place(420, 400); await cam(1); roll('map'); await hold(0.4); await glide(872, 178, 0.8); await hold(0.35); mark('pick'); await tap(); await hold(1); const p = await spot('#ui .btn.primary', tx('出发', 'Set Off')); await go(p, 0.65); mark('go'); await hold(1.9); await stop();
  },
  async whale() { await skyTake('whale', 'aeris', 'aeris_whale', 'frost_1a', 0, [340, 500], [474, 508], 5.2); },
  async twin() { await skyTake('twin', 'pyra', 'pyra_twin', 'flame_1c', 0, [380, 500], [620, 490], 4.4); },
  async codex() {
    await open(); await cursor(true); await ev(() => G.go('ship', { room: 'bridge' })); await settle(0.5); await ev(() => G.panels.codex()); await settle(0.6); await cam(1.2, 480, 268, 0, true); await place(620, 420);
    const y = await ev(() => { const L = [...document.querySelectorAll('.sf-cx')], e = L.find((q) => q.innerText.includes(G.SPECIES.flame_1c.name)); let b = e.parentElement; while (b && b.scrollHeight <= b.clientHeight + 4) b = b.parentElement; b.id = 'tr-scroll'; const p = e.getBoundingClientRect(), q = b.getBoundingClientRect(); return Math.max(0, b.scrollTop + (p.top + p.height / 2 - q.top - q.height / 2) / 1.2); });
    for (let k = 0; k <= 10; k++) { await ev((v) => { document.getElementById('tr-scroll').scrollTop = v; }, y + k * 60); await settle(0.2); } // down the list first, so every picture is there; the film then comes back up to the three foxes
    roll('codex'); await hold(0.2); await ev((y) => { const b = document.getElementById('tr-scroll'), a = b.scrollTop, t0 = performance.now(); window.__each = () => { const k = Math.min(1, (performance.now() - t0) / 1700); b.scrollTop = a + (y - a) * (1 - (1 - k) ** 3); if (k >= 1) window.__each = null; }; }, y); await hold(2);
    const c = await spot('.sf-cx', tx('曜炎狐', 'Tinderlux')); await go(c, 0.6); mark('open'); await hold(4); await stop();
  },
  // one fight below the falling sun: the storm, then the answer
  async duel() {
    await open({ team: [] }); await cursor(true); await ev(() => { const start = G.startBattle; let o; G.startBattle = (q) => { o = q; }; G.link.demo('flame_1c', 'star_1c', 'gale_1c'); G.startBattle = start; G.sky.demo('pyra', 'pyra_twin', { card: false, area: 2 }); G.S.team[0].moves = ['c_quick', 'flame_burst', 'flame_wave', 'flame_lava'].map((id) => ({ id, pp: G.MOVES[id].pp })); const f = o.foes[0]; f.atkMul = 0.95; f.moves = [{ id: 'gale_cyclone', pp: 30 }]; o.backdrop = G.worldState().area.backdrop; Object.assign(o, { kind: 'wild', canCatch: true, name: '' }); G.startBattle(o); });
    await watchFx(); await settle(0.3); await menu(); await hold(0.9); await ev(() => __vt.seed(3)); // the storm lands, so the answer is made below half health, where this sky adds 25%
     log('  sky', await ev(() => [...document.querySelectorAll('#ui *')].filter((e) => !e.children.length && /天象|威力|Sky|\+\d+%/.test(e.innerText || '')).map((e) => e.innerText).join(' | ')));
    let p = await spot('.bt-menu button', tx('技能', 'Moves')); await place(p.x - 100, p.y - 90); roll('duel'); await hold(0.4); await go(p, 0.6, 0.3); mark('open'); await hold(0.5); await go(await spot('.bt-mv', tx('热浪', 'Swelter')), 0.6); mark('click'); let f = await fxOf('flame_wave'); mark('hit', f.hit - f.el); f = await fxOf('gale_cyclone'); mark('foe', -f.el); mark('foehit', f.hit - f.el); await hold(2.6); await stop();
  },
  // the first companion again, much later: the other half of its light arrives (years 40 to 0), it wears it and calls the day
  async awaken() {
    await open({ team: [] }); await cursor(true); await ev(() => { const start = G.startBattle; let o; G.startBattle = (q) => { o = q; }; G.awaken.demo('flame', 'shade_4x'); G.startBattle = start; const f = o.foes[0]; f.defMul = 1; f.atkMul = 0.4; f.moves = [{ id: 'c_harden', pp: 30 }]; f.hp = 70; // the end of a long fight
      o.backdrop = { theme: 'nebula', variant: 2 }; Object.assign(o, { kind: 'wild', name: '' }); G.awaken.state().seen = 1; G.startBattle(o); });
    await ev(() => { const f = G.ui.drawMonFit; G.ui.drawMonFit = (c, sp, size, o) => { if (size < 500 || size > 660) return f(c, sp, size, o); const d = (size - 500) / 2; c.save(); c.translate(d, d); try { return f(c, sp, 500, o); } finally { c.restore(); } }; }); // the picture on the name card keeps one size
    await watchFx(); await settle(0.4); await menu(); await until(() => G.awaken.ready() === 'enter', null, 8); await hold(1); await ev(() => __vt.seed(3)); await place(590, 420); roll('awaken'); mark('open'); await hold(1.1); await go(await spot('.aw-go'), 0.75, 0.4); mark('press');
    let f = await fxOf('aw_enter'); mark('arr', -f.el); mark('form', 0.95 - f.el); mark('on', f.hit - f.el); await until(() => G.awaken.ready() === 'sig', null, 12); mark('sigmenu'); await hold(0.35); await go(await spot('.aw-go'), 0.55, 0.35); mark('sig');
    f = await fxOf('aw_flame'); mark('fx', -f.el); const at = await ev((d) => performance.now() / 1000 + d, f.hit - f.el), t = (h) => until((h) => performance.now() / 1000 >= h, h); await ev(() => { const l = document.getElementById('ui'); l.style.transition = 'opacity .25s'; l.style.opacity = 0; }); await cursor(false); await t(at - 0.3); slow = 2.5; await t(at); mark('hit'); await t(at + 0.6); slow = 1; await until(() => /倒下|失去|is down/.test((document.querySelector('.bt-msg') || {}).textContent || ''), null, 6); mark('gone'); await hold(2); await stop();
  },
  // two companions share their light, the egg between them; later it wakes
  async hatch() {
    await open({ team: [['plain_1a', 24], ['flame_1b', 24], ['frost_1a', 22]] }); await cursor(true); await ev(() => { const S = G.S; S.coins = 5000; for (const i in G.ITEMS) if (i.startsWith('ore_')) S.bag[i] = 8; S.x_cabin = { bond: {} }; S.team.forEach((m) => { S.x_cabin.bond[m.uid] = { mood: 80, lv: 4, xp: 20, last: Date.now(), cd: {} }; }); G.hatch.state().met = 1; G.go('ship', { room: 'medbay' }); }); await settle(1);
    await ev(() => G.hatch.open('pair')); await settle(0.4); const uid = await ev(() => G.S.team.map((m) => m.uid)), it = (i) => spot(`.ht-it[data-uid="${uid[i]}"]`); let p = await it(0); await page.mouse.click(p.x * K, p.y * K); await hold(0.2); await cam(1.06, 480, 300, 0, true); p = await it(1); await place(p.x + 60, p.y + 120); await settle(0.4);
    roll('hatch'); await hold(0.4); await go(await it(1), 0.5, 0.3); mark('pair'); await hold(0.35); await hold(2.4); mark('egg'); await stop(); await cam(1.06, 480, 300, 0, true);
    p = await spot('#ui button', tx('叠一次光', 'Overlap Lights')); await page.mouse.click(p.x * K, p.y * K); await hold(0.6);
    log('  egg', await ev(() => JSON.stringify(G.S.hatch.eggs))); await cam(1); await ev(() => { G.ui.clear(); const e = G.S.hatch.eggs[0]; e.got = e.need; }); await settle(0.5); await cursor(false); await ev(() => { const d = G.drawCreature; let full = 0; G.drawCreature = function (c, id, x, y, size, o) { if (!o || o.hurt == null || y !== 290) return d.apply(this, arguments); const q0 = o.t; o = { ...o, t: performance.now() / 1000 }; if (!full) { const g = Math.min(1, (q0 - 4.1) / 0.7) - 1; full = size / Math.max(0.1, 1 + 2.7 * g ** 3 + 1.7 * g ** 2); } return d.call(this, c, id, x, y, full, o); }; Object.assign(G.drawCreature, d); }); // it stands in the light at its full size from the start
    // and it stays in the middle: the slide that makes room for the result card (the first clamp of a frame after 5.1 s) and the card itself wait
    await ev(() => { const raf = window.requestAnimationFrame, cl = G.clamp, t0 = performance.now(); let first = false, inside = true; G.clamp = (v, a, b) => { if (first) { first = false; return 0; } return cl(v, a, b); };
      window.requestAnimationFrame = (f) => (inside ? raf((now) => { const t = Math.min(now - t0, 6190); inside = true; first = t > 5100; try { f(t0 + t); } finally { inside = first = false; } }) : raf(f)); G.hatch.scene(G.S.hatch.eggs[0]); inside = false; }); await cam(1.06, 480, 300, 0, true); await hold(2.4); roll('wake'); mark('from'); await hold(4.6); await stop();
  },
  // the cold open: one whole fight of three turns, the same framing throughout; only the menu and message panel is hidden, the health plates stay
  async duo() {
    await open({ team: [['legend_apex', 72]] }); await clearSky('umbra'); await battle({ moves: [['apex_quarter', 'apex_align', 'star_gravity']], foe: 'flame_4x', flv: 64, fmoves: ['flame_burst'], bd: await ev(() => G.PLANETS.umbra.areas[2].backdrop) });
    await ev(() => { for (const id of ['apex_quarter', 'apex_align', 'star_gravity', 'flame_burst', 'flame_lava']) G.MOVES[id].acc = 100; G.sceneParams.foes[0].iv = 0; const c = document.createElement('style'); c.textContent = '.bt-bottom,.bt-pop{opacity:0!important}'; document.head.appendChild(c); });
    await watchFx(); await settle(0.3); await menu(); await hold(1); let n = 0; const name = (id) => ev((id) => G.MOVES[id].name, id), T = [['apex_quarter', 'flame_burst', 1.6, 1.72], ['apex_align', 'flame_lava', 1.6, 2.95], ['star_gravity', '', 0.8, 1]];
    roll('duo'); await hold(0.2);
    for (const [mine, theirs, def, atk] of T) {
      await menu(); await ev(({ theirs, def, atk }) => { const f = G.sceneParams.foes[0]; f.defMul = def; f.atkMul = atk; if (theirs) f.moves = [{ id: theirs, pp: 9 }]; }, { theirs, def, atk });
      let p = await spot('.bt-menu button', tx('技能', 'Moves')); await place(p.x, p.y); await page.mouse.down(); await page.mouse.up(); await hold(0.5); p = await spot('.bt-mv', await name(mine)); await place(p.x, p.y); await page.mouse.down(); await page.mouse.up();
      for (const id of [mine, theirs]) if (id) { const f = await fxOf(id); n++; mark('fx' + n, -f.el); mark('hit' + n, f.hit - f.el); await hold(n === 1 ? 2.2 : 1.2); log('  ', id, await ev(() => [G.S.team[0], G.sceneParams.foes[0]].map((m) => m.hp + '/' + G.statsOf(m).hp + (m.status || '')).join('  '))); }
    } await hold(3); await stop();
  },
  // captions, drawn in the page with the game's own fonts
  async captions() {
    await open({ raw: 1 }); await ev(() => { document.body.innerHTML = '<div id="cap"></div>'; document.documentElement.style.background = document.body.style.background = 'transparent'; const c = document.createElement('style'); c.textContent = `#cap{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;white-space:nowrap;paint-order:stroke fill}
#cap.play{font:400 76px "ZCOOL KuaiLe","Noto Sans SC";letter-spacing:5px;color:#fff6dc;-webkit-text-stroke:13px #131a3a;filter:drop-shadow(0 5px 7px rgba(0,0,0,.45))}#cap b{font-weight:400;color:#ffd451;font-size:96px;margin-right:12px}
#cap.name{font:400 58px "ZCOOL KuaiLe","Noto Sans SC";letter-spacing:9px;color:#ffe9a6;-webkit-text-stroke:11px #131a3a;filter:drop-shadow(0 4px 6px rgba(0,0,0,.45))}
#cap.story{font:500 62px "Noto Sans SC";letter-spacing:17px;color:#eef4ff;-webkit-text-stroke:5px rgba(8,12,34,.55);filter:drop-shadow(0 0 16px rgba(8,12,34,.9))}
#cap[class^=mv]{font:400 84px "ZCOOL KuaiLe","Noto Sans SC";letter-spacing:8px;-webkit-text-stroke:13px #131a3a;filter:drop-shadow(0 5px 7px rgba(0,0,0,.45))}#cap[class^=mv-our]{transform:translateX(-330px)}#cap[class^=mv-foe]{transform:translateX(300px)}
` + ['plain', 'star', 'flame'].map((el) => `#cap[class$=${el}]{color:color-mix(in srgb,${G.ELS[el].color} 62%,#fff)}`).join(''); document.head.appendChild(c); }); if (EN) await ev(() => { const c = document.createElement('style'); c.textContent = '#cap.play{letter-spacing:1px;font-size:70px}#cap b{margin-right:20px}#cap u{text-decoration:none;margin-left:120px}#cap small{font-size:56px;margin-left:370px}#cap.name{letter-spacing:4px;font-size:62px}#cap.story{letter-spacing:3px;font-size:58px}#cap[class^=mv]{letter-spacing:2px;font-size:78px}'; document.head.appendChild(c); });
    for (const [file, [text, style]] of capList()) { await ev(([t, s]) => { const e = document.getElementById('cap'); e.className = s; e.innerHTML = t; }, [text, style]); await page.screenshot({ path: file, omitBackground: true }); } log('captions', capList().size);
  },
  // the ship alone, then the camera draws back to the game's own title
  async title() { await open({ raw: 1 }); await bare(); if (EN) await ev(() => { const c = G.ctx, f = c.fillText; window.__line = 1; c.fillText = function (t, ...a) { if (!(window.__line && /^Fly the Firefly/.test(t))) f.call(this, t, ...a); }; }); // the letters below the line would hang into the ship's shot
    await cam(2.5, 480, 344); await hold(2); roll('title'); await hold(0.2); await cam(2.25, 480, 357, 5.2); await hold(5.2); await cam(1); await ev(() => { window.__line = 0; }); await frame(); mark('back'); await hold(6); await stop(); },
};
const only = arg('only') || (arg('cut-only') && undrawn ? 'captions' : null); if (typeof only === 'string' || !arg('cut-only')) for (const n of typeof only === 'string' ? only.split(',') : Object.keys(TAKE)) { try { await TAKE[n](); } catch (e) { log('take', n, 'failed:', String(e.stack || e).slice(0, 300)); if (take) await stop(); } }
log('page errors', JSON.stringify(errs)); await browser.close(); srv.close(); if (!arg('no-cut')) cutAll();
