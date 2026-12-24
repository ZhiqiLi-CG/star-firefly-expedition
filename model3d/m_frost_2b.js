// frost_2b 六棱环 — a living lantern of ice (≈92 units, hovering): one tall cut crystal with two blades swept back from its
// crown, a dark mask with a cross-shaped, warm-lit eye, and a tilted ring of six hanging ice blades that orbits it for ever.
// The ring is its only limb: it stands on edge as a saw to strike, and levels its six points at the enemy to cast.
// Units: forward is -x, y up (ground 0), z towards the viewer.
(function () {
  const PALE = '#e9f8ff', ICE = '#a4dcf5', MID = '#6db4e8', DEEP = '#3f7fcb', DARK = '#16264f', LAMP = '#ffc65a', HOT = '#fff3c8';
  const parts = [], anim = {}, atk = {}, cast = {};
  const bone = (g, a, b, ra, rb, col, k, paint) => parts.push({ g, a, b, ra, rb, col, k, ...(paint ? { paint: 1 } : {}) });
  const rad = (deg, r, y) => { const t = deg * Math.PI / 180; return [-Math.cos(t) * r, y, Math.sin(t) * r]; }; // 0 = straight ahead

  // ---- the core: a cut crystal, short crown above, long point below ----
  const TOP = [3, 102, 0], LOW = [1, 14, 0], Y1 = 75, Y0 = 61, R1 = 16, R0 = 17.5;
  bone('core', [0, Y1, 0], TOP, R1, 0.8, ICE, 1);
  bone('core', [0, Y0, 0], [0, Y1, 0], R0, R1, ICE, 0.6);
  bone('core', [0, Y0, 0], LOW, R0, 0.8, ICE, 0.6);
  // cut faces: wedges that run into the points, light ones above, deep ones below
  for (const d of [60, 180, 300]) bone('core', rad(d, R1, Y1), TOP, 8.4, 0.3, PALE, 1, 1);
  for (const d of [0, 120, 240]) bone('core', rad(d, R0, Y0 - 3), LOW, 9.4, 0.3, MID, 1, 1);

  // ---- crest: the sprout of the seed, grown into two long blades swept back from the crown ----
  const blade = (a, b, c, r, col, tip) => { bone('crest', a, b, r * 0.5, r, col, 0.6); bone('crest', b, c, r, 0.4, col, 0.4); bone('crest', b.map((v, i) => v + (c[i] - v) * 0.55), c, r, r, tip, 1, 1); };
  blade([4, 93, 0], [15, 105, 3], [38, 120, 7], 4.6, MID, PALE);
  blade([5, 88, 0], [17, 91, 2], [36, 95, 5], 3.6, DEEP, ICE);

  // ---- mask and eye: a dark diamond cut into the front face, the lamp burning through it as a cross ----
  const FY = 69, F0 = [-17, FY, 0], mask = (b) => bone('core', F0, b, 7.5, 0.4, DARK, 1, 1);
  mask(rad(58, 16.9, FY)); mask(rad(-58, 16.9, FY)); mask([-10.6, FY + 17, 0]); mask([-13, FY - 19, 0]);
  const dec = (r, col) => parts.push({ g: 'core', paint: 1, c: [-17, FY, 0], r, col });
  dec([14, 1.9, 11], LAMP); dec([14, 12, 1.8], LAMP); dec([14, 3.2, 3.2], LAMP); dec([14, 1, 5.5], HOT); dec([14, 6, 0.9], HOT);

  // ---- the ring: every blade is built at the +x side of a level ring, then turned to its place by its own group ----
  const C = [0, 57, 0], R = 37, H = [R, 57, 0];
  const U = (s, out, tan) => [H[0] + out * s, H[1] - Math.sqrt(1 - out * out - tan * tan) * s, H[2] + tan * s];
  for (let i = 0; i < 6; i++) {
    const g = 'b' + i, th = i * Math.PI / 3, top = U(-11, 0.3, 0.2), low = U(26, 0.3, 0.2);
    bone(g, H, top, 6.6, 0.6, MID, 0.5); bone(g, H, low, 6.6, 0.4, MID, 0.5);
    const f = [H[0] - 4, H[1], H[2] - 4]; bone(g, f, low, 5.4, 0.4, DEEP, 1, 1); bone(g, f, top, 5.4, 0.4, DEEP, 1, 1);
    bone(g, U(16, 0.3, 0.2), U(27, 0.3, 0.2), 6, 6, PALE, 1, 1);
    // the hexagonal thread of ice the blades ride on
    bone('s' + i, H, [C[0] + R / 2, C[1], C[2] - R * 0.866], 1.3, 1.3, PALE, 0.4);
    anim[g] = { piv: H, ax: 'z', amp: 0.13, ph: 0, up: 's' + i };
    anim['s' + i] = { piv: C, ax: 'y', amp: 0, bias: th, up: 'r1' };
    atk['s' + i] = cast['s' + i] = { piv: C, ax: 'y', amp: 0, basis: th, up: 'r1' };
    atk[g] = { piv: H, ax: 'z', amp: 1.15, wind: 0.3, d: 0.012 * i, up: 's' + i };
    cast[g] = { piv: H, ax: 'z', amp: -0.55, wind: 0.8, d: 0.015 * i, up: 's' + i };
  }
  // Steady orbit from sine groups: one sixth of a turn per cycle (then blade i stands where i+1 stood, so the loop closes).
  // The four harmonics are the exact Fourier sum of the ramp at the eight idle frames.
  const STEP = Math.PI / 3 / 8;
  for (let k = 1; k <= 4; k++) {
    let re = 0, im = 0; for (let j = 0; j < 8; j++) { re += STEP * j * Math.cos(Math.PI * k * j / 4) / 4; im += STEP * j * Math.sin(Math.PI * k * j / 4) / 4; }
    if (k === 4) { re /= 2; im = 0; }
    anim['r' + k] = { piv: C, ax: 'y', amp: Math.hypot(re, im), ph: Math.atan2(re, im), f: k, bias: k === 1 ? STEP * 3.5 : 0, up: k < 4 ? 'r' + (k + 1) : 'tz' };
  }
  const TZ = 0.42, TX = 0.3;
  anim.tz = { piv: C, ax: 'z', amp: 0.06, ph: 1.2, bias: TZ, up: 'tx' };
  anim.tx = { piv: C, ax: 'x', amp: 0.05, ph: 0, bias: TX };
  anim.core = { piv: [0, 60, 0], ax: 'z', amp: 0.05, ph: -0.6 };
  anim.crest = { piv: [4, 92, 0], ax: 'z', amp: 0.12, ph: -1.6, up: 'core' };

  // atk: the core rears back, the ring snaps up on edge, blades out, and saws into the enemy as the body tips forward
  atk.r1 = { piv: C, ax: 'y', amp: 2.1, wind: 0.5, rebound: 0, up: 'tz' };
  atk.tz = { piv: C, ax: 'z', amp: -0.25, basis: TZ, up: 'tx' };
  atk.tx = { piv: C, ax: 'x', amp: 0.85, basis: TX, wind: 0.2, d: 0.01, up: 'lean' };
  atk.lean = { piv: [6, 20, 0], ax: 'z', amp: 0.3 };
  atk.core = { piv: [0, 45, 0], ax: 'z', amp: 0.12, d: 0.04, up: 'lean' };
  atk.crest = { piv: [4, 92, 0], ax: 'z', amp: -0.3, d: 0.08, up: 'core' };
  // cast: the ring swings out in front of the mask, all six points towards the enemy; the core leans back behind it
  cast.r1 = { piv: C, ax: 'y', amp: 1.05, rebound: 0, up: 'tz' };
  cast.tz = { piv: C, ax: 'z', amp: -1.75, basis: TZ, wind: 0.12, up: 'tx' };
  cast.tx = { piv: C, ax: 'x', amp: -0.3, basis: TX, up: 'push' };
  cast.push = { piv: [0, 250, 0], ax: 'z', amp: -0.22, up: 'turn' };
  cast.turn = { piv: [-40, 57, 0], ax: 'y', amp: -0.6 };
  cast.core = { piv: [0, 40, 0], ax: 'z', amp: -0.12, d: 0.02, up: 'back' };
  cast.back = { piv: [0, -130, 0], ax: 'z', amp: -0.1 };
  cast.crest = { piv: [4, 92, 0], ax: 'z', amp: 0.4, d: 0.06, up: 'core' };

  globalThis.MODEL = { anim, atk, cast, yaw: 1, pitch: 0.14, span: 66, cy: 62, cx: 2, pad: 10, parts };
})();
