// 星萤远征 audio: pure WebAudio synthesis (sfx + original procedural music loops). No files.
(function () {
  const G = window.G;
  let ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
  let want = 'none';        // requested track (may be requested before unlock)
  let cur = null;           // running track state
  let timer = null;
  let lastStep = 0;
  const MUSIC_VOL = 0.12, SFX_VOL = 0.3;

  const soundOn = () => !G.S || G.S.sound !== false;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // ---------- low-level voices ----------
  function tone(freq, dur, type, vol, t0, slideTo, dest, attack) {
    const t = t0 == null ? ctx.currentTime : t0;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(20, freq), t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    const a = attack || 0.008;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, a + 0.02));
    o.connect(g); g.connect(dest || sfxBus);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, t0, ftype, f0, f1, dest) {
    const t = t0 == null ? ctx.currentTime : t0;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = ftype || 'lowpass';
    f.frequency.setValueAtTime(f0 || 2000, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || sfxBus);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  // sequence of [midi, startOffset, dur]
  function seq(notes, type, vol, slide) {
    const t = ctx.currentTime;
    for (const [m, o, d] of notes) tone(mtof(m), d, type, vol, t + o, slide ? mtof(m) * slide : 0);
  }

  // ---------- sfx ----------
  const SFX = {
    click() { tone(880, 0.05, 'square', 0.25); },
    open() { seq([[72, 0, 0.08], [79, 0.06, 0.12]], 'triangle', 0.4); },
    close() { seq([[79, 0, 0.07], [72, 0.06, 0.1]], 'triangle', 0.4); },
    hit() { noise(0.14, 0.9, null, 'lowpass', 3000, 300); tone(180, 0.12, 'square', 0.35, null, 60); },
    crit() { SFX.hit(); noise(0.2, 0.6, null, 'highpass', 4000, 9000); seq([[96, 0.02, 0.18], [103, 0.08, 0.2]], 'sine', 0.35); },
    weak() { noise(0.1, 0.4, null, 'lowpass', 900, 200); tone(110, 0.14, 'triangle', 0.4, null, 70); },
    miss() { noise(0.25, 0.5, null, 'bandpass', 600, 3000); },
    heal() { seq([[72, 0, 0.14], [76, 0.08, 0.14], [79, 0.16, 0.14], [84, 0.24, 0.3]], 'sine', 0.35); },
    buff() { tone(400, 0.28, 'triangle', 0.4, null, 1000); tone(800, 0.28, 'sine', 0.2, null, 2000); },
    debuff() { tone(700, 0.3, 'sawtooth', 0.25, null, 220); },
    status() {
      const t = ctx.currentTime;
      for (let i = 0; i < 4; i++) tone(i % 2 ? 330 : 440, 0.09, 'square', 0.2, t + i * 0.08);
    },
    faint() { tone(500, 0.7, 'triangle', 0.45, null, 70); noise(0.5, 0.3, null, 'lowpass', 1500, 100); },
    throw() { noise(0.35, 0.4, null, 'bandpass', 500, 2500); tone(300, 0.35, 'sine', 0.25, null, 900); },
    shake() { tone(220, 0.06, 'square', 0.3); noise(0.06, 0.4, null, 'bandpass', 1200, 800); },
    catch() { seq([[72, 0, 0.12], [76, 0.1, 0.12], [79, 0.2, 0.12], [84, 0.3, 0.12], [79, 0.42, 0.1], [84, 0.5, 0.5]], 'triangle', 0.4); },
    fail() { noise(0.12, 0.6, null, 'lowpass', 2500, 400); tone(400, 0.35, 'sawtooth', 0.25, null, 120); },
    levelup() { seq([[67, 0, 0.12], [72, 0.1, 0.12], [76, 0.2, 0.12], [79, 0.3, 0.12], [84, 0.42, 0.45]], 'square', 0.22); },
    evolve() {
      const t = ctx.currentTime;
      for (let i = 0; i < 14; i++) tone(mtof(60 + i * 2.5), 0.25, 'sine', 0.22, t + i * 0.11);
      seq([[84, 1.6, 0.8], [88, 1.6, 0.8], [91, 1.6, 0.8]], 'triangle', 0.25);
    },
    coin() { seq([[88, 0, 0.07], [95, 0.07, 0.25]], 'square', 0.18); },
    ore() { seq([[91, 0, 0.2], [98, 0.07, 0.2], [103, 0.14, 0.3]], 'sine', 0.3); },
    step() {
      const now = performance.now();
      if (now - lastStep < 140) return; lastStep = now;
      noise(0.04, 0.12, null, 'bandpass', 400 + Math.random() * 300, 300);
    },
    warp() { tone(100, 1.4, 'sawtooth', 0.2, null, 1600); noise(1.4, 0.35, null, 'bandpass', 300, 5000); tone(200, 1.4, 'sine', 0.3, null, 3200); },
    win() { seq([[67, 0, 0.14], [67, 0.16, 0.14], [67, 0.32, 0.14], [72, 0.48, 0.3], [76, 0.8, 0.2], [79, 1.0, 0.6]], 'square', 0.2); },
    lose() { seq([[67, 0, 0.3], [64, 0.3, 0.3], [60, 0.6, 0.3], [55, 0.9, 0.7]], 'triangle', 0.4); },
    error() { tone(150, 0.12, 'sawtooth', 0.3); tone(130, 0.16, 'sawtooth', 0.3, ctx.currentTime + 0.13); },
  };

  // ---------- music ----------
  // Each track: bpm (per eighth-note step = 60/bpm/2), scale (semitone offsets), root (midi), lead (scale degrees,
  // one per eighth step, null = rest, negative/over-range degrees move octaves), bass roots (one per 8 steps),
  // bass style, drum strings (per 16 steps: k kick, s snare, h hat), waves.
  const MAJ_PENT = [0, 2, 4, 7, 9], MIN = [0, 2, 3, 5, 7, 8, 10], DOR = [0, 2, 3, 5, 7, 9, 10], MIN_PENT = [0, 3, 5, 7, 10];
  const TRACKS = {
    title: {
      bpm: 84, root: 62, scale: MAJ_PENT, leadWave: 'triangle', bassWave: 'sine', leadVol: 1, gate: 1.6,
      lead: [4, null, 5, 6, 7, null, 6, 5, 4, null, 2, null, 3, 4, null, null,
             5, null, 6, 7, 9, null, 7, 6, 5, null, 4, 2, 0, null, null, null],
      bass: [0, -2, -1, -3], bassStyle: 'slow', drums: { k: 'x...............', h: '..x...x...x...x.' },
    },
    ship: {
      bpm: 68, root: 57, scale: MAJ_PENT, leadWave: 'sine', bassWave: 'sine', leadVol: 0.9, gate: 2.4, pad: true,
      lead: [2, null, null, 4, null, 3, null, null, 1, null, null, 2, null, null, 0, null,
             4, null, null, 5, null, 4, null, 2, 3, null, 1, null, 2, null, null, null],
      bass: [-5, -3, -4, -2], bassStyle: 'slow', drums: { h: '....x.......x...' },
    },
    planet: {
      bpm: 112, root: 60, scale: DOR, leadWave: 'square', bassWave: 'triangle', leadVol: 0.55, gate: 1.1,
      lead: [0, 2, 4, null, 4, 5, 4, 2, 3, null, 2, 0, 1, null, null, null,
             4, 5, 7, null, 7, 8, 7, 5, 6, 5, 4, null, 2, null, 3, null],
      bass: [-7, -4, -5, -3], bassStyle: 'walk', drums: { k: 'x.....x...x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    },
    battle: {
      bpm: 150, root: 57, scale: MIN, leadWave: 'sawtooth', bassWave: 'sawtooth', leadVol: 0.35, gate: 0.8,
      lead: [7, null, 7, 9, 7, null, 5, 4, 5, null, 5, 7, 5, null, 4, 2,
             4, null, 4, 5, 7, null, 9, 10, 9, 7, 5, 4, 2, null, 0, null],
      bass: [-7, -7, -5, -4], bassStyle: 'drive', drums: { k: 'x...x...x...x..x', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx' },
    },
    boss: {
      bpm: 132, root: 55, scale: MIN, leadWave: 'sawtooth', bassWave: 'square', leadVol: 0.32, gate: 0.7,
      lead: [0, null, 1, 0, null, -1, 0, null, 3, null, 2, null, 1, null, -1, null,
             7, null, 8, 7, null, 5, 4, null, 3, 4, 3, 2, 1, null, 0, -1],
      bass: [-7, -6, -8, -5], bassStyle: 'drive', drums: { k: 'x..xx...x..xx...', s: '....x.......x..x', h: 'x.x.x.x.xxx.x.xx' },
    },
    tower: {
      bpm: 100, root: 59, scale: MIN_PENT, leadWave: 'square', bassWave: 'triangle', leadVol: 0.4, gate: 1.0,
      lead: [0, null, 2, null, 4, null, 2, 3, 4, null, 7, null, 6, null, 4, null,
             5, null, 4, 2, 0, null, 2, null, 4, 3, 2, 0, -1, null, 0, null],
      bass: [-5, -5, -3, -4], bassStyle: 'walk', drums: { k: 'x.......x.......', h: '..x...x...x...x.', s: '........x.......' },
    },
  };

  function degMidi(tr, d) {
    const n = tr.scale.length, oct = Math.floor(d / n), i = ((d % n) + n) % n;
    return tr.root + tr.scale[i] + oct * 12;
  }

  function scheduleStep(st, t) {
    const tr = st.tr, i = st.step, out = st.bus;
    const sd = 60 / tr.bpm / 2;
    const ld = tr.lead[i % tr.lead.length];
    if (ld != null) tone(mtof(degMidi(tr, ld) + 12), sd * tr.gate, tr.leadWave, MUSIC_VOL * 2.2 * tr.leadVol, t, 0, out, 0.012);
    // bass
    const bi = Math.floor(i / 8) % tr.bass.length, br = tr.bass[bi], bpos = i % 8, bt = tr.bassStyle;
    let bn = null, bd = sd;
    if (bt === 'slow') { if (bpos === 0) { bn = br; bd = sd * 6; } else if (bpos === 4) { bn = br + 3; bd = sd * 3; } }
    else if (bt === 'walk') { if (bpos % 2 === 0) { bn = br + [0, 2, 3, 2][bpos / 2]; bd = sd * 1.6; } }
    else { bn = bpos % 4 === 3 ? br + 2 : br; bd = sd * 0.8; }
    if (bn != null) tone(mtof(degMidi(tr, bn)), bd, tr.bassWave, MUSIC_VOL * 2.4, t, 0, out, 0.01);
    // soft pad on chord roots
    if (tr.pad && bpos === 0) {
      tone(mtof(degMidi(tr, br + 7)), sd * 8, 'sine', MUSIC_VOL * 0.9, t, 0, out, 0.4);
      tone(mtof(degMidi(tr, br + 9)), sd * 8, 'sine', MUSIC_VOL * 0.7, t, 0, out, 0.4);
    }
    // drums (strings repeat each 16 steps)
    const d = tr.drums, p = i % 16;
    if (d.k && d.k[p] === 'x') { tone(130, 0.14, 'sine', MUSIC_VOL * 4, t, 45, out); }
    if (d.s && d.s[p] === 'x') { noise(0.12, MUSIC_VOL * 2.2, t, 'bandpass', 1800, 1200, out); }
    if (d.h && d.h[p] === 'x') { noise(0.04, MUSIC_VOL * 1.2, t, 'highpass', 7000, 7000, out); }
  }

  function stopMusic(fade) {
    if (timer) { clearInterval(timer); timer = null; }
    if (cur) {
      const old = cur; cur = null;
      try {
        const t = ctx.currentTime;
        old.bus.gain.cancelScheduledValues(t);
        old.bus.gain.setValueAtTime(old.bus.gain.value, t);
        old.bus.gain.linearRampToValueAtTime(0, t + (fade || 0.25));
        setTimeout(() => { try { old.bus.disconnect(); } catch (e) {} }, 800);
      } catch (e) {}
    }
  }

  function startMusic(name) {
    stopMusic(0.3);
    const tr = TRACKS[name];
    if (!tr || !ctx) return;
    const bus = ctx.createGain(); bus.gain.value = 1; bus.connect(musicBus);
    const st = (cur = { name, tr, bus, step: 0, next: ctx.currentTime + 0.12 });
    const sd = 60 / tr.bpm / 2;
    const pump = () => {
      if (cur !== st) return;
      try {
        while (st.next < ctx.currentTime + 0.18) {
          scheduleStep(st, st.next);
          st.next += sd; st.step = (st.step + 1) % 1024;
        }
      } catch (e) {}
    };
    pump(); timer = setInterval(pump, 30);
  }

  // ---------- public API ----------
  function applyMute() {
    if (!master) return;
    try { master.gain.setTargetAtTime(soundOn() ? 1 : 0, ctx.currentTime, 0.03); } catch (e) {}
  }

  function unlock() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        master = ctx.createGain(); master.connect(ctx.destination);
        musicBus = ctx.createGain(); musicBus.gain.value = 1; musicBus.connect(master);
        sfxBus = ctx.createGain(); sfxBus.gain.value = SFX_VOL / 0.4; sfxBus.connect(master);
        const len = ctx.sampleRate;
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        master.gain.value = soundOn() ? 1 : 0;
      }
      if (ctx.state === 'suspended') ctx.resume();
      applyMute();
      if (want !== 'none' && (!cur || cur.name !== want)) startMusic(want);
    } catch (e) { /* silent */ }
  }

  function sfx(name) {
    try {
      if (!ctx || !soundOn() || ctx.state !== 'running') return;
      const f = SFX[name];
      if (f) f();
    } catch (e) {}
  }

  function music(track) {
    try {
      track = track || 'none';
      if (track === want && (!ctx || track === 'none' || (cur && cur.name === track))) return;
      want = track;
      if (!ctx) return;
      if (track === 'none' || !TRACKS[track]) { want = 'none'; stopMusic(0.4); return; }
      startMusic(track);
    } catch (e) {}
  }

  function toggle() {
    G.S.sound = !soundOn();
    applyMute();
    return G.S.sound;
  }

  G.audio = { unlock, sfx, music, toggle };
})();
