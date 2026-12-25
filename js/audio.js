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
  // noise that grows until dur, then stops
  function swell(dur, vol, t, ftype, f0, f1) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = ftype;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.95); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.04);
    s.connect(f); f.connect(g); g.connect(sfxBus);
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
    // 归光 (js/x_awaken.js): notes of the journey tune (F A C), kept below the battle music. The three signature moves land 1.2 s in.
    aw_full() { seq([[77, 0, 0.5], [81, 0.12, 0.5], [84, 0.24, 0.9]], 'sine', 0.1); tone(mtof(96), 0.8, 'sine', 0.03, ctx.currentTime + 0.36); },
    aw_call() { const t = ctx.currentTime; tone(260, 0.95, 'sine', 0.1, t, 1046, null, 0.6); tone(520, 0.95, 'sine', 0.04, t, 2093, null, 0.7); swell(0.95, 0.12, t, 'bandpass', 600, 4200); },
    aw_form() { const t = ctx.currentTime; tone(130, 0.5, 'sine', 0.2, t, 45); seq([[65, 0, 1.3], [72, 0.05, 1.3], [77, 0.1, 1.3], [81, 0.15, 1.3]], 'triangle', 0.07); noise(0.5, 0.1, t, 'highpass', 5000, 9000); },
    aw_set() { seq([[77, 0, 0.5], [84, 0.07, 0.7]], 'triangle', 0.1); tone(110, 0.25, 'sine', 0.14, null, 55); },
    aw_moss() { // wings of seeds, then all of them at once
      const t = ctx.currentTime;
      for (let i = 0; i < 12; i++) noise(0.08, 0.05 + i * 0.012, t + i * 0.1, 'bandpass', 900 + i * 160, 1600 + i * 200);
      seq([[65, 0, 0.3], [69, 0.2, 0.3], [72, 0.4, 0.3], [77, 0.6, 0.3], [81, 0.8, 0.4]], 'triangle', 0.1);
      noise(0.35, 0.26, t + 1.2, 'lowpass', 2600, 300); seq([[77, 1.22, 0.7], [81, 1.28, 0.7], [84, 1.34, 0.9]], 'sine', 0.07);
    },
    aw_tide() { // it comes from far away
      const t = ctx.currentTime;
      swell(1.2, 0.2, t, 'lowpass', 220, 1500); tone(58, 1.25, 'sine', 0.1, t, 110, null, 1.0);
      noise(0.8, 0.2, t + 1.2, 'lowpass', 2400, 160); tone(120, 0.5, 'sine', 0.14, t + 1.2, 42); seq([[69, 1.3, 0.9], [74, 1.38, 0.9]], 'sine', 0.05);
    },
    aw_flame() { // two short calls, and the day answers
      const t = ctx.currentTime;
      tone(560, 0.2, 'triangle', 0.12, t + 0.05, 1120); tone(700, 0.34, 'triangle', 0.12, t + 0.32, 1400); swell(0.6, 0.12, t + 0.6, 'bandpass', 500, 3600);
      seq([[65, 1.2, 1.1], [72, 1.2, 1.1], [77, 1.2, 1.1], [81, 1.24, 1.1], [84, 1.28, 1.2]], 'triangle', 0.055); noise(0.45, 0.16, t + 1.2, 'highpass', 3000, 7000); tone(140, 0.35, 'sine', 0.14, t + 1.2, 50);
    },
    aw_fade() { seq([[84, 0, 0.4], [81, 0.16, 0.4], [77, 0.32, 0.5], [72, 0.5, 0.9]], 'sine', 0.09); tone(880, 0.9, 'sine', 0.025, null, 2600, null, 0.4); },
  };

  // ---------- music ----------
  // One tune of our own runs through the whole game, in different dress for each place (the same idea as the trailer):
  // journey = F major, flute over a rolling arpeggio, light drums; battle = the relative minor, the same tune on brass over a
  // driving bass and full drums. Form A A B A, four bars each, one chord a bar, eighth-note steps (0 = rest).
  const CH = {
    maj: { A: [[53, 57, 60], [48, 52, 55], [50, 53, 57], [46, 50, 53]], B: [[46, 50, 53], [48, 52, 55], [50, 53, 57], [48, 52, 55]] },
    min: { A: [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]], B: [[46, 50, 53], [48, 52, 55], [50, 53, 57], [45, 49, 52]] },
  };
  const TU = {
    maj: { A: [[72, 0, 77, 81, 0, 79, 77, 0], [76, 0, 72, 76, 0, 79, 76, 0], [74, 0, 77, 81, 0, 84, 81, 0], [77, 0, 74, 70, 0, 74, 77, 0]],
           B: [[77, 0, 74, 77, 0, 82, 81, 0], [79, 0, 76, 79, 0, 84, 79, 0], [81, 0, 77, 81, 0, 86, 84, 0], [79, 0, 76, 72, 0, 74, 76, 0]] },
    min: { A: [[74, 0, 77, 81, 0, 79, 77, 0], [74, 0, 70, 74, 0, 77, 74, 0], [72, 0, 77, 81, 0, 84, 81, 0], [79, 0, 76, 72, 0, 76, 79, 0]],
           B: [[77, 0, 74, 77, 0, 82, 81, 0], [79, 0, 76, 79, 0, 84, 79, 0], [81, 0, 77, 81, 0, 86, 84, 0], [81, 0, 79, 76, 0, 73, 76, 0]] },
  };
  const FORM = ['A', 'A', 'B', 'A'], ARP = [0, 1, 2, 1, 0, 2, 1, 2];
  // drums: one character per eighth step of a bar
  const TRACKS = {
    title: { bpm: 76, mode: 'maj', tr: 0, lead: 'bell', pad: 1, arp: 1, bass: 'slow', drums: {} },
    ship: { bpm: 70, mode: 'maj', tr: -3, lead: 'flute', sparse: 1, pad: 1, bass: 'slow', drums: { h: '..x...x.' } },
    planet: { bpm: 104, mode: 'maj', tr: 0, lead: 'flute', arp: 2, bass: 'walk', drums: { k: 'x.......', h: '.x.x.x.x' } },
    battle: { bpm: 150, mode: 'min', tr: 0, lead: 'brass', bass: 'drive', cut: 2600, drums: { k: 'x.x.x.x.', s: '..x...x.', h: 'xxxxxxxx' } },
    boss: { bpm: 138, mode: 'min', tr: -2, lead: 'brass', oct: 1, pad: 1, bass: 'drive', cut: 3000, drums: { k: 'x.xxx.x.', s: '..x...xx', h: 'xxxxxxxx' } },
    tower: { bpm: 112, mode: 'min', tr: 2, lead: 'square', arp: 2, bass: 'walk', drums: { k: 'x...x...', s: '......x.', h: '.x.x.x.x' } },
  };
  // each place plays the journey tune in its own key and voice
  const PLACE_TR = [0, 2, -2, 3, -3, 5, -5], PLACE_LEAD = ['flute', 'bell', 'flute', 'square'];
  let level = 0; // battle only: 1 = somebody is nearly down, the band thickens

  function scheduleStep(st, t) {
    const a = st.tr, out = st.bus, sd = 60 / a.bpm / 2, V = MUSIC_VOL, T = a.tr + st.vtr;
    const bar = Math.floor(st.step / 8), pos = st.step % 8, sect = FORM[Math.floor(bar / 4) % 4];
    const ch = CH[a.mode][sect][bar % 4], row = TU[a.mode][sect][bar % 4], tn = row[pos], hot = st.fight && level > 0;
    if (tn && !(a.sparse && pos !== 0 && pos !== 3)) {
      let n = 1; while (pos + n < 8 && !row[pos + n]) n++;
      const f = mtof(tn + T), dur = n * sd, lead = st.lead;
      if (lead === 'flute') { tone(f, dur * 0.95, 'sine', V * 2.0, t, 0, out, 0.06); tone(f * 2, dur * 0.9, 'sine', V * 0.3, t, 0, out, 0.06); }
      else if (lead === 'bell') { tone(f, Math.max(dur, sd * 3), 'sine', V * 1.8, t, 0, out, 0.005); tone(f * 2.76, sd * 2, 'sine', V * 0.45, t, 0, out, 0.005); }
      else if (lead === 'brass') { tone(f / 2, dur * 0.92, 'sawtooth', V * 1.3, t, 0, out, 0.03); if (a.oct || hot) tone(f, dur * 0.92, 'sawtooth', V * 0.65, t, 0, out, 0.03); }
      else tone(f, dur * 0.8, 'square', V * 0.8, t, 0, out, 0.01);
    }
    if (a.pad && pos === 0) ch.forEach((m) => tone(mtof(m + 12 + T), sd * 8, 'sine', V * 0.7, t, 0, out, 0.3));
    if (a.arp === 2 || (a.arp === 1 && pos % 2 === 0)) tone(mtof(ch[ARP[pos]] + 24 + T), sd * 0.9, 'triangle', V * 0.6, t, 0, out, 0.006);
    const root = ch[0] - 12 + T, fifth = ch[2] - 12 + T;
    if (a.bass === 'slow') { if (pos === 0) tone(mtof(root), sd * 6, 'sine', V * 2.4, t, 0, out, 0.01); else if (pos === 4) tone(mtof(fifth), sd * 3, 'sine', V * 2.0, t, 0, out, 0.01); }
    else if (a.bass === 'walk') { if (pos % 2 === 0) tone(mtof([ch[0], ch[1], ch[2], ch[1]][pos / 2] - 12 + T), sd * 1.6, 'triangle', V * 2.4, t, 0, out, 0.01); }
    else { tone(mtof(pos % 4 === 3 ? fifth : root), sd * 0.8, 'sawtooth', V * 1.6, t, 0, out, 0.01); if (a.oct || hot) tone(mtof(root), sd * 0.4, 'sawtooth', V * 1.0, t + sd / 2, 0, out, 0.01); }
    const d = a.drums;
    if (d.k && d.k[pos] === 'x') tone(130, 0.14, 'sine', V * 4, t, 45, out);
    if (d.s && d.s[pos] === 'x') noise(0.12, V * 2.2, t, 'bandpass', 1800, 1200, out);
    if (d.h && d.h[pos] === 'x') noise(0.04, V * 1.2, t, 'highpass', 7000, 7000, out);
    if (hot) noise(0.03, V * 0.8, t + sd / 2, 'highpass', 7000, 7000, out);
    if (st.fight && bar % 4 === 3 && pos === 7) { noise(0.08, V * 1.6, t, 'bandpass', 1800, 1200, out); noise(0.08, V * 2.0, t + sd / 2, 'bandpass', 1800, 1200, out); }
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
    const [base, v] = name.split(':'), tr = TRACKS[base];
    if (!tr || !ctx) return;
    level = 0;
    const bus = ctx.createGain(); bus.gain.value = 1;
    if (tr.cut) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = tr.cut; bus.connect(lp); lp.connect(musicBus); } else bus.connect(musicBus);
    const k = +v || 0, fight = base === 'battle' || base === 'boss' || base === 'tower';
    const st = (cur = { name, tr, bus, step: 0, next: ctx.currentTime + 0.12, fight, vtr: base === 'planet' ? PLACE_TR[k % PLACE_TR.length] : 0, lead: base === 'planet' ? PLACE_LEAD[k % PLACE_LEAD.length] : tr.lead });
    // entering a fight: a short rise and a low hit, then the band comes in
    if (fight) { const t = ctx.currentTime + 0.05; noise(0.4, MUSIC_VOL * 2, t, 'bandpass', 400, 6000, bus); tone(90, 0.5, 'sine', MUSIC_VOL * 5, t + 0.4, 40, bus); st.next = t + 0.45; }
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

  function music(track, variant) {
    try {
      track = track || 'none';
      if (track !== 'none' && variant) track += ':' + variant;
      if (track === want && (!ctx || track === 'none' || (cur && cur.name === track))) return;
      want = track;
      if (!ctx) return;
      if (track === 'none' || !TRACKS[track.split(':')[0]]) { want = 'none'; stopMusic(0.4); return; }
      startMusic(track);
    } catch (e) {}
  }

  // battle screen reports how tense the fight is (0 or 1)
  function setLevel(n) { level = n ? 1 : 0; }

  function toggle() {
    G.S.sound = !soundOn();
    applyMute();
    G.save(); // the switch is kept even if the page is closed right away
    return G.S.sound;
  }

  G.audio = { unlock, sfx, music, toggle, level: setLevel };
})();
