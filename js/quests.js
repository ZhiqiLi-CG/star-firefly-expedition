// 星萤远征 quests.js — title scene, intro story + starter choice, quest system (G.quests).
(function () {
  const G = window.G;

  const CAPTAIN = LL('岑曜舰长', 'Captain Cassian');
  const STARTERS = ['moss_1a', 'tide_1a', 'flame_1a'];
  const PORDER = ['verda', 'marea', 'pyra', 'volta', 'terron', 'aeris', 'nebula'];
  const PEL = { verda: 'moss', marea: 'tide', pyra: 'flame', volta: 'bolt', terron: 'rock', aeris: 'gale', nebula: 'star', glacia: 'frost', agon: 'brawl', mire: 'venom', ferra: 'gear', umbra: 'shade', sona: 'chime' };
  const ELEM_NOTE = {
    moss: LL('苔属性的星灵性情温和，耐力出众，擅长慢慢磨赢对手。', 'Moss Lumens are gentle and hardy, and good at wearing a foe down slowly.'),
    tide: LL('潮属性的星灵灵活机敏，攻守平衡，适应各种局面。', 'Tide Lumens are quick and clever, as good in attack as in defense, and at home anywhere.'),
    flame: LL('焰属性的星灵热情勇敢，火力十足，喜欢速战速决。', 'Flame Lumens are warm-hearted and brave, hit hard, and like to finish things fast.'),
  };

  // ---------- small helpers ----------
  function h(tag, props, kids) {
    const e = document.createElement(tag);
    if (props) {
      for (const k in props) {
        const v = props[k];
        if (v == null || v === false) continue;
        if (k === 'class') e.className = v;
        else if (k === 'text') e.textContent = v;
        else if (k === 'html') e.innerHTML = v;
        else if (k === 'style') { if (typeof v === 'string') e.style.cssText = v; else Object.assign(e.style, v); }
        else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
        else if (v === true) e.setAttribute(k, '');
        else e.setAttribute(k, v);
      }
    }
    for (const c of [].concat(kids == null ? [] : kids)) {
      if (c == null || c === false) continue;
      e.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    }
    return e;
  }
  const sfx = (n) => { try { G.audio.sfx(n); } catch (e) { /* ignore */ } };
  const music = (n) => { try { G.audio.music(n); } catch (e) { /* ignore */ } };
  const blocking = () => !!(G.ui && G.ui.isBlocking && G.ui.isBlocking());
  const idOf = (x) => (typeof x === 'string' ? x : (x && (x.id || x.name)) || null);
  const spName = (id) => (G.SPECIES[id] ? G.SPECIES[id].name : LL('神秘星灵', 'Mystery Lumen'));
  const layer = (id) => (G.ui && G.ui.layer ? G.ui.layer(id) : null);
  const dropLayer = (id) => { if (G.ui && G.ui.removeLayer) G.ui.removeLayer(id); };
  function unlockAudio() { try { G.audio.unlock(); } catch (e) { /* ignore */ } }

  // draw through another module, isolating its errors (logged once per function)
  const warned = {};
  function tryDraw(name, args) {
    const f = G[name];
    if (typeof f !== 'function') return false;
    const ctx = args[0];
    ctx.save();
    try { f.apply(G, args); return true; } catch (e) {
      if (!warned[name]) { warned[name] = 1; console.error(e); }
      return false;
    } finally { ctx.restore(); }
  }

  let starCache = null;
  function sky(ctx, t) {
    if (tryDraw('drawStarfield', [ctx, t])) return;
    const g = ctx.createLinearGradient(0, 0, 0, G.H);
    g.addColorStop(0, '#050918'); g.addColorStop(1, '#14204a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, G.W, G.H);
    if (!starCache) {
      starCache = [];
      for (let i = 0; i < 170; i++) starCache.push([Math.random() * G.W, Math.random() * G.H, Math.random() * 1.7 + 0.3, Math.random() * 6]);
    }
    ctx.fillStyle = '#ffffff';
    for (const s of starCache) {
      ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t * 0.7 + s[3]));
      ctx.fillRect(s[0], s[1], s[2], s[2]);
    }
    ctx.globalAlpha = 1;
  }
  function planet(ctx, id, x, y, r, t) {
    if (tryDraw('drawPlanetIcon', [ctx, id, x, y, r, t])) return;
    const col = (G.ELS[PEL[id]] || { color: '#8899bb' }).color;
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, col); g.addColorStop(1, '#0b1330');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  function ship(ctx, x, y, s, t) {
    if (tryDraw('drawShip', [ctx, x, y, s, t])) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#2b3d73'; ctx.beginPath(); ctx.ellipse(0, 0, 60, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7ff0d8'; ctx.beginPath(); ctx.ellipse(22, -6, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(-50, 4, 12 + Math.sin(t * 4) * 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function creature(ctx, sp, x, y, size, opts) {
    if (tryDraw('drawCreature', [ctx, sp, x, y, size, opts])) return;
    const s = G.SPECIES[sp], col = s && s.look ? s.look.c1 : '#8a93a8';
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y - size * 0.45, size * 0.45, size * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#10162e';
    ctx.beginPath(); ctx.arc(x - size * 0.14, y - size * 0.52, 4, 0, Math.PI * 2); ctx.arc(x + size * 0.14, y - size * 0.52, 4, 0, Math.PI * 2); ctx.fill();
  }
  function glowDot(ctx, x, y, r, color, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = a; ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // ---------- extra CSS (one <style>) ----------
  function ensureStyle() {
    if (document.getElementById('sf-quests-style')) return;
    const css = `
.tt-menu{position:absolute;left:50%;top:380px;width:290px;margin-left:-145px;display:flex;flex-direction:column;gap:12px;animation:sfRise .9s ease-out both}
.tt-btn{width:100%;font-family:"ZCOOL KuaiLe","Noto Sans SC",sans-serif;font-size:22px;letter-spacing:6px;padding:11px 10px;white-space:nowrap}
.tt-btn small{display:block;font-family:"Noto Sans SC",sans-serif;font-size:12px;letter-spacing:0;font-weight:400;opacity:.8;margin-top:3px}
.tt-foot{position:absolute;left:0;right:0;bottom:14px;text-align:center;font-size:12px;letter-spacing:1px;color:rgba(190,215,255,.55);pointer-events:none !important}
.tt-sound{position:absolute;right:16px;bottom:10px}
.tt-lang{position:absolute;right:16px;top:12px;letter-spacing:0}
@keyframes sfRise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@keyframes sfPop{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}
.intro-skip{position:absolute;right:16px;top:14px;opacity:.95}
#ui > #ui-layer-intro{z-index:120} /* above the dialogue's full-screen click area (100), so the skip button takes its own clicks */
.intro-center{position:absolute;left:0;top:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center}
.intro-box{pointer-events:auto;text-align:center;padding:22px 26px;animation:sfPop .35s ease-out both}
.intro-box .title{margin-bottom:6px}
.intro-input{display:block;margin:14px auto 8px;width:240px;box-sizing:border-box;font-size:22px;text-align:center;padding:9px 12px;border-radius:12px;border:2px solid rgba(120,240,215,.6);background:rgba(6,14,38,.88);color:#fff6c8;outline:none;font-family:"ZCOOL KuaiLe","Noto Sans SC",sans-serif;letter-spacing:2px}
.intro-input:focus{border-color:#ffe27a;box-shadow:0 0 14px rgba(255,226,122,.45)}
.st-box{width:840px;box-sizing:border-box}
.st-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin:12px 0 8px}
.st-card{cursor:pointer;padding:6px 10px 10px;transition:transform .15s,box-shadow .15s}
.st-card:hover{transform:translateY(-4px)}
.st-card.sel{box-shadow:0 0 0 2px #ffe27a,0 0 22px rgba(255,226,122,.45)}
.st-cv{display:block;width:220px;height:200px;margin:-2px auto 0}
.st-name{font-family:"ZCOOL KuaiLe","Noto Sans SC",sans-serif;font-size:24px;margin:2px 0 4px}
.st-chips{display:flex;gap:6px;justify-content:center;margin-bottom:6px}
.st-desc{font-size:13px;line-height:1.55;min-height:58px}
.st-hint{min-height:20px;font-size:14px;color:#bfeee2;margin-bottom:10px}
.q-log{width:100%}
.q-sum{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:10px}
.q-list{display:flex;flex-direction:column;gap:10px;padding-right:4px;margin-top:8px}
.q-card{padding:10px 14px;text-align:left}
.q-card.q-cur{box-shadow:0 0 0 2px rgba(255,226,122,.85)}
.q-head{display:flex;align-items:center;gap:8px}
.q-title{font-weight:700;font-size:16px;flex:1}
.q-tag{font-size:11px}
.q-tag-main{background:#ffd95a !important;color:#2a2200 !important}
.q-curmark{font-size:11px;color:#ffe27a;margin-left:6px;font-weight:400}
.q-desc{font-size:13px;margin:4px 0 6px;line-height:1.5}
.q-bar{margin:4px 0 6px}
.q-rew{font-size:12px;color:#ffe9a3}
.q-done .q-rew{color:inherit}
.q-note{text-align:center;font-size:12px;margin-top:10px}
`;
    document.head.appendChild(h('style', { id: 'sf-quests-style', text: css }));
  }

  // =====================================================================
  // Scene: title
  // =====================================================================
  const canContinue = () => G.hasSave() && !!G.S.started;
  function doContinue() {
    unlockAudio(); sfx('click');
    G.go('ship', { room: 'bridge' });
  }
  function doNew() {
    unlockAudio(); sfx('click');
    const start = () => {
      const snd = G.S.sound;
      G.resetSave();
      G.S.sound = snd;
      G.go('intro');
    };
    if (canContinue()) G.ui.confirm(LL('开始新的旅程会清除当前存档（队伍、星灵与道具都会消失），确定要重新出发吗？', 'A new journey will erase your current save (your team, Lumens and items will all be gone). Set out again?'), start);
    else start();
  }

  function buildTitleUI() {
    const L = layer('title');
    if (!L) return;
    L.innerHTML = '';
    const menu = h('div', { class: 'tt-menu' });
    if (canContinue()) {
      const total = (G.S.team || []).length + (G.S.box || []).length;
      const info = LL(`${G.S.name} · 星灵 ${total} 只 · 图鉴 ${Object.keys(G.S.caught || {}).length} 种`, `${G.S.name} · Lumens: ${total} · Codex: ${Object.keys(G.S.caught || {}).length}`);
      menu.appendChild(h('button', { class: 'btn primary tt-btn', onclick: doContinue }, [LL('继续旅程', 'Continue'), h('small', { text: info })]));
    }
    menu.appendChild(h('button', { class: 'btn tt-btn' + (canContinue() ? '' : ' primary'), onclick: doNew }, [LL('新的旅程', 'New Journey')]));
    L.appendChild(menu);

    // language switch: saves the choice and reloads the page
    const lang = h('button', { class: 'btn small tt-lang', text: window.SF_LANG === 'en' ? '中文' : 'English' });
    lang.addEventListener('click', () => window.SF_setLang(window.SF_LANG === 'en' ? 'zh' : 'en'));
    L.appendChild(lang);

    const sndLabel = () => (G.S.sound === false ? LL('♪ 声音：关', '♪ Sound: Off') : LL('♪ 声音：开', '♪ Sound: On'));
    const snd = h('button', { class: 'btn small tt-sound', text: sndLabel() });
    snd.addEventListener('click', () => {
      unlockAudio();
      try { G.audio.toggle(); } catch (e) { /* ignore */ }
      snd.textContent = sndLabel();
      music('title');
    });
    L.appendChild(snd);
    L.appendChild(h('div', { class: 'tt-foot', text: LL('原创太空星灵冒险 · 驾驶萤火号探索十三颗星球', 'An original space adventure with Lumens · Fly the Firefly to thirteen planets') }));
  }

  const TITLE_PLANETS = [
    { id: 'verda', x: 128, y: 470, r: 54 }, { id: 'marea', x: 842, y: 118, r: 32 },
    { id: 'pyra', x: 846, y: 474, r: 44 }, { id: 'nebula', x: 118, y: 108, r: 26 },
    { id: 'aeris', x: 700, y: 566, r: 18 }, { id: 'volta', x: 290, y: 556, r: 16 },
    { id: 'terron', x: 655, y: 52, r: 13 },
  ];
  const TRAIL_COLORS = ['#ffe27a', '#fff3b0', '#7ff0d8', '#b8fff0'];

  const title = {
    t: 0, dust: [], trail: [], flies: [], emit: 0,
    enter() {
      ensureStyle();
      this.t = 0; this.trail = []; this.emit = 0;
      if (!this.dust.length) {
        for (let i = 0; i < 46; i++) this.dust.push({ x: Math.random() * G.W, y: Math.random() * G.H, v: G.rand(40, 240), l: G.rand(4, 20) });
      }
      if (!this.flies.length) {
        for (let i = 0; i < 20; i++) this.flies.push({ x: Math.random() * G.W, y: G.rand(60, G.H - 40), a: Math.random() * 6.3, s: G.rand(10, 26), ph: Math.random() * 6.3 });
      }
      G.hud.hide();
      music('title');
      buildTitleUI();
    },
    exit() { dropLayer('title'); },
    shipPos() {
      const t = this.t;
      return { x: 480 + Math.sin(t * 0.45) * 46, y: 300 + Math.sin(t * 1.6) * 8 + Math.sin(t * 0.7) * 4 };
    },
    update(dt) {
      this.t += dt;
      for (const d of this.dust) {
        d.x -= d.v * dt;
        if (d.x < -30) { d.x = G.W + Math.random() * 60; d.y = Math.random() * G.H; }
      }
      for (const f of this.flies) {
        f.a += G.rand(-1.4, 1.4) * dt;
        f.x += Math.cos(f.a) * f.s * dt; f.y += Math.sin(f.a) * f.s * dt;
        if (f.x < -10) f.x = G.W + 10; if (f.x > G.W + 10) f.x = -10;
        if (f.y < 40 || f.y > G.H - 20) f.a += Math.PI;
      }
      const p = this.shipPos();
      this.emit += dt;
      while (this.emit > 0.03) {
        this.emit -= 0.03;
        this.trail.push({ x: p.x - 48, y: p.y + 6 + G.rand(-5, 5), vx: G.rand(-150, -80), vy: G.rand(-12, 12), life: 1, r: G.rand(3, 7), c: G.pick(TRAIL_COLORS) });
      }
      for (const q of this.trail) { q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt * 0.85; }
      this.trail = this.trail.filter((q) => q.life > 0);
    },
    draw(ctx) {
      const t = this.t;
      sky(ctx, G.t);

      // streaming dust gives a feeling of flight
      ctx.strokeStyle = 'rgba(190,220,255,0.35)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (const d of this.dust) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + d.l * (d.v / 160), d.y); }
      ctx.stroke();

      for (let i = 0; i < TITLE_PLANETS.length; i++) {
        const p = TITLE_PLANETS[i];
        planet(ctx, p.id, p.x + Math.sin(t * 0.2 + i) * 3, p.y + Math.sin(t * 0.35 + i * 1.7) * 4, p.r, G.t);
      }

      // wandering fireflies
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const f of this.flies) {
        const a = 0.25 + 0.75 * Math.max(0, Math.sin(t * 2.2 + f.ph));
        glowDot(ctx, f.x, f.y, 9, 'rgba(255,232,130,0.9)', a * 0.7);
        glowDot(ctx, f.x, f.y, 2.2, '#fffbe0', a);
      }
      // ship trail
      for (const q of this.trail) glowDot(ctx, q.x, q.y, q.r * (0.6 + q.life), q.c, q.life * 0.8);
      ctx.restore();

      const sp = this.shipPos();
      glowDot(ctx, sp.x, sp.y + 8, 90, 'rgba(127,240,216,0.35)', 0.5 + 0.15 * Math.sin(t * 3));
      ship(ctx, sp.x, sp.y, 1.05, G.t);

      drawLogo(ctx, t);
    },
    pointer(type, x, y) {
      if (type === 'down' && !blocking()) G.fx.burst(x, y, '#ffe27a', 10);
    },
    key(e) {
      if (e.key !== 'Enter' || blocking()) return;
      if (canContinue()) doContinue(); else doNew();
    },
  };

  function drawLogo(ctx, t) {
    const text = LL('星萤远征', 'Star Firefly Expedition'), y = 146;
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = LL('94px "ZCOOL KuaiLe", "Noto Sans SC", sans-serif', '66px "ZCOOL KuaiLe", "Noto Sans SC", sans-serif');
    const chars = Array.from(text), gap = LL(10, 2);
    const widths = chars.map((c) => ctx.measureText(c).width);
    const total = widths.reduce((a, b) => a + b, 0) + gap * (chars.length - 1);
    let x = G.W / 2 - total / 2;
    const pulse = 0.7 + 0.3 * Math.sin(t * 2);
    for (let i = 0; i < chars.length; i++) {
      const cx = x + widths[i] / 2, cy = y + Math.sin(t * 2 + i * 0.8) * 4;
      const g = ctx.createLinearGradient(0, cy - 46, 0, cy + 46);
      g.addColorStop(0, '#fffbe0'); g.addColorStop(0.45, '#ffd95a'); g.addColorStop(1, '#6ff2d6');
      // glow + outline
      ctx.shadowColor = `rgba(255,222,110,${0.85 * pulse})`; ctx.shadowBlur = 26 + 14 * pulse;
      ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = '#0b1638';
      ctx.strokeText(chars[i], cx, cy);
      ctx.shadowBlur = 10; ctx.shadowColor = 'rgba(127,240,216,0.7)';
      ctx.fillStyle = g; ctx.fillText(chars[i], cx, cy);
      x += widths[i] + gap;
    }
    ctx.shadowBlur = 0;
    // sparkles around the logo
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const a = (t * 0.6 + i * 1.05) % 6.283;
      const sx = G.W / 2 + Math.cos(a) * (total / 2 + 18), sy = y + Math.sin(a * 2) * 34;
      const tw = Math.max(0, Math.sin(t * 3 + i * 2));
      glowDot(ctx, sx, sy, 10, 'rgba(255,240,170,0.9)', tw * 0.8);
    }
    ctx.globalCompositeOperation = 'source-over';
    // subtitle
    ctx.font = '20px "Noto Sans SC", sans-serif';
    ctx.fillStyle = 'rgba(222,242,255,0.9)';
    ctx.fillText(LL('驾驶萤火号，与星灵一起点亮星渊', 'Fly the Firefly, befriend Lumens, and relight the Star Abyss'), G.W / 2, 214);
    const sw = ctx.measureText(LL('驾驶萤火号，与星灵一起点亮星渊', 'Fly the Firefly, befriend Lumens, and relight the Star Abyss')).width / 2 + 16;
    ctx.strokeStyle = 'rgba(127,240,216,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(G.W / 2 - sw - 60, 214); ctx.lineTo(G.W / 2 - sw, 214);
    ctx.moveTo(G.W / 2 + sw, 214); ctx.lineTo(G.W / 2 + sw + 60, 214);
    ctx.stroke();
    ctx.restore();
  }

  // =====================================================================
  // Scene: intro (story → name → starter)
  // =====================================================================
  const STORY = [
    LL('银河的尽头有一片光海，叫「星渊」。光海中央有一扇门，门上有一盏灯。', 'At the far end of the galaxy lies a sea of light called the Star Abyss. In the middle of it stands a gate, and on the gate there is a lamp.'),
    LL('光从那里流向七颗星球，像七条溪水。它碰到什么，就长成什么样的星灵。', 'From there the light runs down to seven planets, like seven streams. Whatever it touches, it grows into a Lumen of that kind.'),
    LL('可是不知从何时起，溪水越来越浅，七颗星球一颗接一颗暗了下去。', 'But at some point the streams began to run shallow, and one after another the seven planets went dark.'),
    LL('昨天夜里，那扇一直黑着的门，忽然从里面亮了三下。', 'Last night, that gate, which had been dark for so long, lit up from the inside. Three flashes.'),
    LL('天还没亮，老旧的研究船「萤火号」就点着了引擎。而你，正是它新来的驾驶员。', 'Before dawn, an old research ship called the Firefly had its engines running. And you are its new pilot.'),
  ];
  const CAPTAIN_HELLO = [
    LL('来了？门边有件厚外套，拿着。我是舰长，岑曜。', 'You made it. There\'s a heavy coat by the door. Take it. I\'m the captain, Cassian.'),
    { s: LL('你', 'You'), t: LL('我们去哪儿？', 'Where are we going?') }, LL('星渊。', 'The Star Abyss.'), { s: LL('你', 'You'), t: LL('去做什么？', 'What for?') }, LL('那扇门后面有人，我们去把他接回来。', 'There\'s someone behind that gate. We\'re going to bring him home.'),
    LL('路上要经过七颗星球。灯暗了，那儿的星灵都在怕。它们不是怪物，慢慢走近就行。', 'We\'ll pass seven planets on the way. Their lamps have gone dim, and the Lumens there are frightened. They aren\'t monsters. Just walk up slowly.'),
    LL('每颗星球有一位守护者，船上习惯叫「首领」。赢得它的认可，它的灯才会亮，下一段航线才看得见。', 'Every planet has a guardian. On this ship we call them bosses. Win its respect and its lamp will light, and only then can we see the next stretch of the route.'),
    LL('七盏都亮了，就到星渊了。……还没登记你的名字。', 'When all seven are lit, we\'ll be at the Star Abyss. …I still don\'t have your name on file.'),
  ];

  const intro = {
    phase: 'story', pt: 0, token: 0, previews: [], sel: -1, timers: [], confirmBtn: null, hint: null,
    enter() {
      ensureStyle();
      G.hud.hide();
      music('title');
      this.phase = 'story'; this.pt = 0; this.previews = []; this.sel = -1;
      this.token++;
      const L = layer('intro');
      if (L) {
        L.innerHTML = '';
        L.appendChild(h('button', { class: 'btn small intro-skip', id: 'sf-intro-skip', text: LL('跳过剧情 ▸', 'Skip Story ▸'), onclick: () => { sfx('click'); this.skip(); } }));
      }
      const tk = this.token;
      this.later(() => {
        G.ui.dialog(STORY, { speaker: LL('旁白', 'Narrator'), onDone: () => { if (tk === this.token && this.phase === 'story') this.later(() => this.toBridge(), 80); } });
      }, 250);
    },
    exit() {
      this.token++;
      this.timers.forEach(clearTimeout); this.timers = [];
      this.previews = [];
      dropLayer('intro');
    },
    later(fn, ms) {
      const tk = this.token;
      this.timers.push(setTimeout(() => { if (tk === this.token) fn(); }, ms));
    },
    toBridge() {
      this.phase = 'bridge'; this.pt = 0;
      sfx('warp');
      const tk = this.token;
      G.ui.dialog(CAPTAIN_HELLO, { speaker: CAPTAIN, onDone: () => { if (tk === this.token && this.phase === 'bridge') this.later(() => this.showName(), 80); } });
    },
    skip() {
      this.token++;
      if (G.ui.clear) G.ui.clear();
      this.showName();
    },
    clearPanels() {
      const L = layer('intro');
      if (!L) return null;
      L.querySelectorAll('.intro-center').forEach((n) => n.remove());
      const sk = L.querySelector('#sf-intro-skip');
      if (sk && this.phase !== 'story' && this.phase !== 'bridge') sk.remove();
      return L;
    },

    showName() {
      if (this.phase === 'name' || this.phase === 'starter' || this.phase === 'done') return;
      this.phase = 'name'; this.pt = 0;
      const L = this.clearPanels();
      if (!L) return;
      const input = h('input', { id: 'sf-name-input', class: 'intro-input', type: 'text', maxlength: LL('8', '12'), autocomplete: 'off', spellcheck: 'false' });
      input.value = LL('巡航员', 'Wayfarer');
      const ok = () => {
        const name = Array.from(input.value.trim()).slice(0, LL(8, 12)).join('') || LL('巡航员', 'Wayfarer');
        G.S.name = name;
        sfx('click');
        this.afterName(name);
      };
      ['keydown', 'keyup', 'keypress'].forEach((ev) => input.addEventListener(ev, (e) => {
        e.stopPropagation();
        if (ev === 'keydown' && e.key === 'Enter' && !e.isComposing) ok();
      }));
      const box = h('div', { class: 'panel intro-box', style: 'width:400px' }, [
        h('div', { class: 'title', text: LL('驾驶员登记', 'Pilot Registration') }),
        h('div', { class: 'muted', text: LL('请输入你的名字（最多 8 个字）', 'Enter your name (up to 12 characters)') }),
        input,
        h('div', { class: 'row', style: 'justify-content:center;margin-top:10px' }, [
          h('button', { class: 'btn primary', text: LL('确认登记', 'Sign On'), onclick: ok }),
        ]),
      ]);
      L.appendChild(h('div', { class: 'intro-center', style: 'pointer-events:none' }, [box]));
      setTimeout(() => { try { input.focus(); input.select(); } catch (e) { /* ignore */ } }, 60);
    },

    afterName(name) {
      if (this.phase !== 'name') return;
      this.phase = 'talk2';
      this.clearPanels();
      const tk = this.token;
      G.ui.dialog([
        LL(`${name}……好，我记住了。从今天起，你就是萤火号的正式驾驶员！`, `${name}… Good. I\'ll remember that. As of today, you are the Firefly\'s pilot, officially.`),
        LL('研究室里有三只刚刚苏醒的幼年星灵。它们来自不同的星球，性格也各不相同。', 'There are three young Lumens in the lab, only just awake. They come from different planets, and no two are alike.'),
        LL('去和它们打个招呼吧。你选中的那一只，会成为你的第一位搭档。', 'Go and say hello. The one you choose will be your first partner.'),
      ], { speaker: CAPTAIN, onDone: () => { if (tk === this.token) this.later(() => this.showStarters(), 80); } });
    },

    showStarters() {
      if (this.phase === 'starter' || this.phase === 'done') return;
      this.phase = 'starter'; this.pt = 0; this.sel = -1; this.previews = [];
      const L = this.clearPanels();
      if (!L) return;
      const cards = STARTERS.map((id, i) => {
        const sp = G.SPECIES[id] || { name: '???', el: [id.split('_')[0]], desc: LL('星灵数据载入中……', 'Loading Lumen data…') };
        const cv = document.createElement('canvas');
        cv.width = 440; cv.height = 400; cv.className = 'st-cv';
        const chips = (sp.el || []).map((e) => (G.ui.elChip ? G.ui.elChip(e) : h('span', { class: 'chip el-' + e, text: (G.ELS[e] || {}).name || e })));
        const card = h('div', { class: 'card st-card', onclick: () => this.select(i) }, [
          cv,
          h('div', { class: 'st-name', text: sp.name }),
          h('div', { class: 'st-chips' }, chips),
          h('div', { class: 'st-desc muted', text: sp.desc || '' }),
        ]);
        this.previews.push({ i, id, cv, ctx: cv.getContext('2d'), card, el: (sp.el || ['star'])[0] });
        return card;
      });
      this.hint = h('div', { class: 'st-hint', text: LL('点击一只星灵仔细看看，然后按下方按钮确认。', 'Click a Lumen for a closer look, then confirm with the button below.') });
      this.confirmBtn = h('button', { class: 'btn primary', text: LL('与它结伴出发', 'Set Off Together'), disabled: true, onclick: () => this.finish() });
      const box = h('div', { class: 'panel intro-box st-box' }, [
        h('div', { class: 'title', text: LL('选择你的第一位搭档', 'Choose Your First Partner') }),
        h('div', { class: 'st-cards' }, cards),
        this.hint,
        h('div', { class: 'row', style: 'justify-content:center' }, [this.confirmBtn]),
      ]);
      L.appendChild(h('div', { class: 'intro-center', style: 'pointer-events:none' }, [box]));
      sfx('open');
    },

    select(i) {
      if (this.phase !== 'starter') return;
      this.sel = i;
      sfx('click');
      this.previews.forEach((p) => p.card.classList.toggle('sel', p.i === i));
      const p = this.previews[i];
      if (this.hint) this.hint.textContent = LL(`${spName(p.id)}：${ELEM_NOTE[p.el] || '一只充满好奇心的星灵。'}`, `${spName(p.id)}: ${ELEM_NOTE[p.el] || 'A Lumen full of curiosity.'}`);
      if (this.confirmBtn) this.confirmBtn.disabled = false;
    },

    finish() {
      if (this.phase !== 'starter' || this.sel < 0) return;
      const id = STARTERS[this.sel];
      if (!G.SPECIES[id]) { G.ui.toast(LL('星灵数据尚未载入，请稍后再试。', 'Lumen data has not loaded yet. Please try again in a moment.')); return; }
      this.phase = 'done';
      const mon = G.makeMon(id, 5);
      G.addMon(mon);
      G.S.started = true;
      store(); scanEvolve();
      G.save();
      sfx('catch');
      const nm = spName(id);
      G.afterWelcome = () => tutorial(nm); // the ship's welcome comes first and then calls this (js/scene_ship.js showIntro)
      G.go('ship', { room: 'bridge' });
    },

    update(dt) { this.pt += dt; },

    draw(ctx) {
      const t = G.t;
      if (this.phase === 'story') drawStoryBackdrop(ctx, t, this.pt);
      else {
        if (!tryDraw('drawShipRoom', [ctx, 'bridge', t])) sky(ctx, t);
        tryDraw('drawPlayer', [ctx, 400, 476, { dir: 1, moving: false, t }]);
        tryDraw('drawNPC', [ctx, 'pilot', 590, 476, t]);
        if (this.phase === 'name' || this.phase === 'starter') {
          ctx.fillStyle = 'rgba(4,8,26,0.58)';
          ctx.fillRect(0, 0, G.W, G.H);
        }
      }
      // fade-in from black at each phase change
      if (this.pt < 0.6) { ctx.fillStyle = `rgba(3,6,18,${1 - this.pt / 0.6})`; ctx.fillRect(0, 0, G.W, G.H); }
      this.drawPreviews(t);
    },

    drawPreviews(t) {
      for (const p of this.previews) {
        const c = p.ctx;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, p.cv.width, p.cv.height);
        c.setTransform(2, 0, 0, 2, 0, 0);
        const sel = this.sel === p.i, X = 110, Y = 184, S = 240; // centre line, floor, box the creature is fitted to
        const col = (G.ELS[p.el] || { color: '#7ff0d8' }).color, soft = (a) => col + Math.round(a * 255).toString(16).padStart(2, '0');
        // light of its element behind it, and a lit floor
        const g = c.createRadialGradient(X, 104, 8, X, 104, 104);
        g.addColorStop(0, soft(sel ? 0.62 : 0.4)); g.addColorStop(0.6, soft(sel ? 0.24 : 0.13)); g.addColorStop(1, soft(0));
        c.fillStyle = g; c.fillRect(0, 0, 220, 200);
        c.fillStyle = soft(sel ? 0.55 : 0.32); c.beginPath(); c.ellipse(X, Y, 82, 13, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = sel ? '#ffe27a' : 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(X, Y, 72, 10.5, 0, 0, Math.PI * 2); c.stroke();
        c.save(); c.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 7; k++) { // sparks rising from the floor
          const q = (t * 0.22 + k / 7 + p.i * 0.13) % 1;
          glowDot(c, X + Math.sin(k * 2.4 + t * 0.6) * 78, Y - q * 150, 5, 'rgba(255,236,150,0.9)', Math.sin(q * Math.PI) * (sel ? 0.9 : 0.5));
        }
        c.restore();
        c.fillStyle = 'rgba(4,8,26,0.4)'; c.beginPath(); c.ellipse(X, Y, 50, 7, 0, 0, Math.PI * 2); c.fill();
        const hop = sel ? Math.abs(Math.sin(t * 4)) * 8 : 0, m = G.SPRITE_META && G.SPRITE_META[p.id], bb = m && m.bb;
        const low = bb ? (0.4 * S * (bb[3] - bb[1])) / Math.max(bb[2] - bb[0], bb[3] - bb[1]) : 0; // its feet, measured from the middle of the box
        c.save(); c.translate(X - S / 2, Y - S / 2 - low - hop);
        const ok = G.ui.drawMonFit && G.ui.drawMonFit(c, p.id, S, { t: t + p.i * 0.7 });
        c.restore();
        if (!ok) creature(c, p.id, X, Y - hop, 110, { t: t + p.i * 0.7, flip: false });
      }
    },
  };

  function drawStoryBackdrop(ctx, t, pt) {
    sky(ctx, t);
    const cx = G.W / 2, cy = 236;
    // the fading starlight of 星渊
    const fade = Math.max(0.25, 1 - pt * 0.035);
    const flick = 0.75 + 0.25 * Math.sin(t * 1.3) * Math.sin(t * 3.7);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glowDot(ctx, cx, cy, 120, 'rgba(180,140,240,0.9)', 0.55 * fade * flick);
    glowDot(ctx, cx, cy, 46, 'rgba(255,246,210,1)', 0.8 * fade * flick);
    for (let i = 0; i < 14; i++) {
      const a = i * 0.45 + t * 0.25, rr = 150 - ((t * 22 + i * 37) % 140);
      glowDot(ctx, cx + Math.cos(a) * rr * 1.6, cy + Math.sin(a) * rr * 0.6, 5, 'rgba(255,230,150,1)', 0.6 * fade);
    }
    ctx.restore();
    // seven planets on a slow ring, far ones first
    const ring = PORDER.map((id, i) => {
      const a = (i / 7) * Math.PI * 2 + t * 0.08;
      return { id, x: cx + Math.cos(a) * 340, y: cy + Math.sin(a) * 120, d: Math.sin(a) };
    }).sort((a, b) => a.d - b.d);
    for (const p of ring) {
      ctx.globalAlpha = 0.55 + 0.45 * (p.d + 1) / 2;
      planet(ctx, p.id, p.x, p.y, 20 + 12 * (p.d + 1) / 2, t);
    }
    ctx.globalAlpha = 1;
    // the ship cruising in
    const sx = 110 + Math.min(pt * 14, 240), sy = 420 + Math.sin(t * 1.5) * 6;
    ship(ctx, sx, sy, 0.62, t);
  }

  function tutorial(starterName) {
    G.ui.dialog([
      LL(`${starterName}已经加入你的队伍了！点顶部的「队伍」按钮，随时可以查看它的状态。`, `${starterName} is on your team now! The Team button at the top will show you how it\'s doing at any time.`),
      LL('舰桥上的星图控制台可以选择目的地。第一站是翠原星，那里的星灵性情温和，最适合新手。', 'The Star Map Console on the bridge sets our destination. First stop is Verda. The Lumens there are gentle, and it\'s a good place to begin.'),
      LL('在星球上点击地面就能移动，点一只野生星灵，走到它身边就会开始对战。先削弱它的体力，再丢出萤光胶囊，就有机会收容它。', 'On a planet, click the ground to walk. Click a wild Lumen, and once you reach it the battle begins. Bring its HP down first, then throw a Glow Capsule, and you may be able to befriend it.'),
      LL('受伤了就回医疗舱，补给可以在商店买到。不知道下一步做什么，就打开「任务」看看吧。出发吧，驾驶员！', 'If anyone gets hurt, come back to the Medbay. The shop has supplies. And if you don\'t know what to do next, look in Quests. Off you go, Pilot!'),
    ], {
      speaker: CAPTAIN,
      onDone: () => {
        const c = G.quests.current();
        if (c) G.ui.toast(LL(`主线任务：「${c.title}」`, `Main quest: ${c.title}`), 2800);
        G.hud.refresh();
      },
    });
  }

  G.scenes.title = title;
  G.scenes.intro = intro;

  // =====================================================================
  // Quest system
  // =====================================================================
  function store() {
    if (!G.S.quests || typeof G.S.quests !== 'object') G.S.quests = {};
    const Q = G.S.quests;
    if (!Q._m || typeof Q._m !== 'object') Q._m = {};
    const m = Q._m;
    for (const k of ['ores', 'heals', 'buys', 'defeats', 'catches', 'evolved', 'floor']) if (typeof m[k] !== 'number') m[k] = 0;
    for (const k of ['planets', 'areas', 'npcs', 'snap']) if (!m[k] || typeof m[k] !== 'object') m[k] = {};
    return Q;
  }
  const meta = () => store()._m;
  const allMons = () => (G.S.team || []).concat(G.S.box || []);
  const nCaught = () => Object.keys(G.S.caught || {}).length;
  const flagV = (f) => () => (G.S.flags && G.S.flags[f] ? 1 : 0);
  const towerV = () => Math.max((G.S.tower && G.S.tower.best) || 0, meta().floor || 0);
  const countKeys = (o) => Object.keys(o || {}).length;
  // people who live on a planet, not the ship's crew
  const isResident = (id) => Object.keys(G.PLANETS).some((p) => G.PLANETS[p].areas.some((a) => (a.npcs || []).some((n) => n.id === id)));

  const BOSS_INFO = {
    verda: { title: LL('翠原星的守护者', 'Guardian of Verda'), desc: LL('深入翠原星的林野，赢得守护星灵的认可（击败首领）。', 'Go deep into the woods of Verda and win the respect of its guardian (defeat the boss).'), reward: { coins: 800, items: { potion2: 3 } } },
    marea: { title: LL('澜海星的守护者', 'Guardian of Marea'), desc: LL('前往澜海星，在潮声之中挑战守护星灵。', 'Travel to Marea and challenge its guardian amid the sound of the tide.'), reward: { coins: 1200, items: { capsule2: 5, cure: 2 } } },
    pyra: { title: LL('炽岩星的守护者', 'Guardian of Ignea'), desc: LL('穿越翻涌的熔岩地带，接受炽岩星守护者的考验。', 'Cross the churning lava fields and face the trial of Ignea\'s guardian.'), reward: { coins: 1600, items: { potion2: 5, revive: 1 } } },
    volta: { title: LL('霆云星的守护者', 'Guardian of Volta'), desc: LL('在雷云翻滚的霆云星，挑战掌控雷光的守护星灵。', 'On Volta, under rolling thunderclouds, challenge the guardian that commands the lightning.'), reward: { coins: 2000, items: { capsule2: 8, battery: 2 } } },
    terron: { title: LL('嶙峋星的守护者', 'Guardian of Terron'), desc: LL('攀上嶙峋星的峭壁，赢得岩之守护者的信任。', 'Climb the cliffs of Terron and earn the trust of the guardian of rock.'), reward: { coins: 2500, items: { potion3: 3, revive: 2 } } },
    aeris: { title: LL('穹风星的守护者', 'Guardian of Aeria'), desc: LL('乘着上升气流登上穹风星，与风之守护者一较高下。', 'Ride the updrafts to Aeria and measure yourself against the guardian of wind.'), reward: { coins: 3000, items: { capsule3: 5, battery: 3 } } },
    nebula: { title: LL('点亮星渊', 'Light the Star Abyss'), desc: LL('抵达星渊，与最后的守护星灵对决，让星光重新流向七颗星球。', 'Reach the Star Abyss and face the last guardian, so that starlight flows to the seven planets again.'), reward: { coins: 6000, items: { capsule3: 10, potion3: 5 } } },
  };

  // optional outer-ring planets (js/planets.js, G.OUTER_PLANETS): side entries, opened by a main guardian
  const OUTER_INFO = {
    mire: { after: 'marea', visit: [LL('绿水上的灯', 'Lamps on Green Water'), LL('澜海星的潮水退去后，外环亮起一条湿漉漉的航线。去星图上选择腐沼星，走遍它的三个区域。', 'As Marea\'s tide went out, a damp-looking route lit up in the Outer Ring. Choose Mire on the Star Map and visit its three areas.'), { coins: 700, items: { cure: 2, potion2: 1 } }],
      boss: [LL('三张嘴的主人', 'Master of Three Mouths'), LL('腐沼星的沉园陨池里，万涎沼母把整池的毒含在口中。它一半是草木，焰系、风系的伙伴最能应付；苔系千万别站到它面前，再多带几瓶净化剂。', 'In the Sunken Garden Pool on Mire, Miremother holds a whole pool of poison in her mouths. She is half plant, so Flame and Gale partners handle her best. Keep Moss well away from her, and pack some extra Cleanser.'), { coins: 1500, items: { capsule2: 4, revive: 1 } }] },
    ferra: { after: 'pyra', visit: [LL('没人关的灯', 'The Lights No One Turned Off'), LL('炽岩星背面的轨道上，有一座废弃六十年的船坞还亮着灯。去星图上选择锈环站，走遍它的三个区域。', 'In orbit behind Ignea, a dock abandoned for sixty years still has its lights on. Choose Rust Ring Station on the Star Map and visit its three areas.'), { coins: 1000, items: { battery: 1, potion2: 2 } }],
      boss: [LL('替它按下下班铃', 'Ring the Closing Bell'), LL('锈环站的千钥深库前，千钥守库者还在等一张通行证。它的电路怕砂石，岩系的伙伴打得最疼；它的电专找潮系和风系，齿轮专碾苔系，这几位请留在后排。', 'At the Thousand-Key Vault on Rust Ring Station, Keywarden is still waiting for someone with a pass. Its circuits hate grit, so Rock partners hurt it most. Its electricity goes for Tide and Gale, and its gears grind up Moss: keep those in the back row.'), { coins: 2200, items: { capsule2: 6, battery: 2 } }] },
    umbra: { after: 'terron', visit: [LL('总是傍晚的镇子', 'The Town of Endless Dusk'), LL('嶙峋星的影子尽头，露出一颗停在黄昏里的星球。去星图上选择幽幕星，走遍它的三个区域。', 'Where Terron\'s shadow ends, a planet has appeared that never leaves dusk. Choose Umbra on the Star Map and visit its three areas.'), { coins: 1500, items: { potion3: 1, cure: 2 } }],
      boss: [LL('与影子说话', 'Speaking with Shadows'), LL('幽幕星的恒蚀天坑下，垂幕蝠王倒挂在不会移动的黑日里。雷系的伙伴照得见它；风系也能吹散它披着的星光，只是自己同样挨不住它的影子。', 'Down in the Ever-Eclipse Pit on Umbra, Shroudsire hangs head-down in a black sun that never moves. Bolt partners can light it up. Gale can blow away the starlight it wears, but takes its shadows just as badly.'), { coins: 3400, items: { capsule3: 4, revive: 2 } }] },
    sona: { after: 'nebula', visit: [LL('会学话的沙漠', 'The Desert That Learns to Talk'), LL('星渊亮起之后，外环最远处传来一段没唱完的曲子。去星图上选择鸣砂星，走遍它的三个区域。', 'Since the Star Abyss lit up, an unfinished tune has been drifting in from the farthest part of the Outer Ring. Choose Sonara on the Star Map and visit its three areas.'), { coins: 3000, items: { potion3: 3 } }],
      boss: [LL('把最后一个音唱完', 'Sing the Last Note'), LL('鸣砂星的鸣镜天坑底，鸣砂蠕龙在等一段它没听过的旋律。苔系能把它的声音吞掉，影系能让它听不见回声。', 'At the bottom of the Ringing Mirror Pit on Sonara, Songwyrm is waiting for a melody it has never heard. Moss can swallow its voice, and Shade can keep it from hearing its own echo.'), { coins: 7000, items: { capsule3: 8, potion3: 4 } }] },
    glacia: { after: 'volta', visit: [LL('冰封的航线', 'The Frozen Route'), LL('霆云星之外亮起了一条新航线。去星图上选择凛霜星，走遍它的三个区域。', 'A new route has lit up beyond Volta. Choose Gelida on the Star Map and visit its three areas.'), { coins: 1200, items: { potion2: 3 } }],
      boss: [LL('叫醒长眠的人', 'Wake the Long Sleeper'), LL('凛霜星的沉眠冰堂里，长眠霜主背着整片冰林站着睡。冰川是冻住的海，它身上有潮系的底子：雷系、苔系的伙伴格外管用。', 'In the Slumbering Ice Hall on Gelida, the Long Sleeper sleeps standing, a whole forest of ice on its back. A glacier is only a frozen sea, and there is Tide in its nature: Bolt and Moss partners work especially well.'), { coins: 2800, items: { capsule3: 3, revive: 2 } }] },
    agon: { after: 'aeris', visit: [LL('听见鼓声的地方', 'Where the Drums Are Heard'), LL('穹风星的风里传来鼓声，来自外环的砺锋星。去星图上选择它，走遍它的三个区域。', 'There are drums in the wind on Aeria. They come from Agon, in the Outer Ring. Choose it on the Star Map and visit its three areas.'), { coins: 1800, items: { battery: 2 } }],
      boss: [LL('鼓响之后', 'After the Drum'), LL('砺锋星的镇鼓大擂上，擂鼓之王在等一个站得住的人。它的身子一半是山石：星系、潮系、苔系的伙伴最能应付。', 'On the Great Drum Arena of Agon, the King of Drums is waiting for someone who can stay standing. Half of its body is mountain rock: Star, Tide and Moss partners handle it best.'), { coins: 4000, items: { capsule3: 5, potion3: 3 } }] },
  };

  const QUESTS = [
    // ----- main chain -----
    { id: 'm_launch', main: true, title: LL('初次着陆', 'First Landing'), desc: LL('在舰桥的星图控制台选择翠原星，降落到星球表面。', 'Choose Verda at the Star Map Console on the bridge, and land on its surface.'), goal: 1,
      value: () => (meta().planets.verda ? 1 : 0), reward: { coins: 200, items: { potion: 2 } } },
    { id: 'm_firstwin', main: true, title: LL('第一场胜利', 'First Victory'), desc: LL('和一只野生星灵切磋一场，打赢它，或者收容它。', 'Have a match with a wild Lumen. Beat it or befriend it.'), goal: 1,
      value: () => Math.max((G.S.stats && G.S.stats.wins) || 0, meta().catches || 0), reward: { items: { capsule: 3 } } },
    { id: 'm_firstcatch', main: true, title: LL('新的伙伴', 'A New Partner'), desc: LL('先削弱野生星灵的体力，再丢出萤光胶囊，收容一只星灵。', 'Bring down a wild Lumen\'s HP first, then throw a Glow Capsule to befriend it.'), goal: 1,
      value: () => meta().catches, reward: { coins: 300, items: { capsule: 5 } } },
    ...PORDER.map((pid) => ({
      id: 'm_boss_' + pid, main: true, title: BOSS_INFO[pid].title, desc: BOSS_INFO[pid].desc, goal: 1,
      value: flagV('boss_' + pid), reward: BOSS_INFO[pid].reward,
    })),

    // ----- side quests -----
    { id: 's_heal', title: LL('医疗舱报到', 'Medbay Check-In'), desc: LL('回到萤火号的医疗舱，为队伍做一次全面修复。', 'Return to the Firefly\'s Medbay and have your whole team mended.'), goal: 1,
      value: () => meta().heals, reward: { items: { potion: 2 } } },
    { id: 's_buy', title: LL('第一次采购', 'First Purchase'), desc: LL('在飞船商店购买任意一件补给。', 'Buy any one item in the ship\'s shop.'), goal: 1,
      value: () => meta().buys, reward: { coins: 150 } },
    { id: 's_talk', req: ['m_launch'], title: LL('星球上的居民', 'Planet Locals'), desc: LL('与星球上的 3 位居民聊聊天。', 'Have a chat with 3 people who live on the planets.'), goal: 3,
      value: () => Object.keys(meta().npcs).filter(isResident).length, reward: { coins: 200, items: { potion: 1 } } },
    { id: 's_ore5', req: ['m_launch'], title: LL('矿石收集者', 'Ore Collector'), desc: LL('在星球表面收集 5 块矿石，它们可以在商店卖个好价钱。', 'Pick up 5 pieces of ore on the planets. They fetch a good price at the shop.'), goal: 5,
      value: () => meta().ores, reward: { coins: 300 } },
    { id: 's_ore20', req: ['s_ore5'], title: LL('矿脉猎人', 'Vein Seeker'), desc: LL('累计收集 20 块矿石。', 'Collect 20 pieces of ore in all.'), goal: 20,
      value: () => meta().ores, reward: { coins: 800, items: { battery: 1 } } },
    { id: 's_wins10', req: ['m_firstwin'], title: LL('小试身手', 'Warming Up'), desc: LL('累计赢得 10 场对战。', 'Win 10 battles in all.'), goal: 10,
      value: () => (G.S.stats && G.S.stats.wins) || 0, reward: { items: { capsule: 5, potion: 3 } } },
    { id: 's_defeat40', req: ['s_wins10'], title: LL('身经百战', 'Battle-Seasoned'), desc: LL('在对战中累计击倒 40 只星灵。', 'Knock out 40 Lumens in battle.'), goal: 40,
      value: () => meta().defeats, reward: { coins: 1500, items: { revive: 2 } } },
    { id: 's_team6', req: ['m_firstcatch'], title: LL('满员小队', 'Full Team'), desc: LL('让队伍里同时拥有 6 只星灵。', 'Have 6 Lumens on your team at once.'), goal: 6,
      value: () => (G.S.team || []).length, reward: { coins: 500, items: { revive: 2 } } },
    { id: 's_codex10', req: ['m_firstcatch'], title: LL('图鉴·初阶', 'Codex · Novice'), desc: LL('在图鉴中登记 10 种收容过的星灵。', 'Record 10 befriended species in the Codex.'), goal: 10,
      value: nCaught, reward: { items: { capsule2: 5 } } },
    { id: 's_codex25', req: ['s_codex10'], title: LL('图鉴·进阶', 'Codex · Adept'), desc: LL('在图鉴中登记 25 种收容过的星灵。', 'Record 25 befriended species in the Codex.'), goal: 25,
      value: nCaught, reward: { coins: 2000, items: { capsule3: 3 } } },
    { id: 's_codex45', req: ['s_codex25'], title: LL('图鉴·大师', 'Codex · Master'), desc: LL('在图鉴中登记 45 种收容过的星灵。', 'Record 45 befriended species in the Codex.'), goal: 45,
      value: nCaught, reward: { coins: 6000, items: { capsule3: 10 } } },
    { id: 's_rare', req: ['m_firstcatch'], title: LL('稀有发现', 'Rare Find'), desc: LL('收容一只罕见的稀有星灵。', 'Befriend a rare Lumen.'), goal: 1,
      value: () => (Object.keys(G.S.caught || {}).some((sp) => /_3[ab]$/.test(sp)) ? 1 : 0), reward: { coins: 1000, items: { capsule3: 2 } } },
    { id: 's_element7', req: ['s_codex10'], title: LL('七色图鉴', 'Seven-Color Codex'), desc: LL('收容全部 7 种属性的星灵。', 'Befriend Lumens of all 7 elements.'), goal: 7,
      value: () => {
        const els = {};
        for (const sp of Object.keys(G.S.caught || {})) (G.SPECIES[sp] ? G.SPECIES[sp].el : []).forEach((e) => { els[e] = 1; });
        return countKeys(els);
      },
      reward: { coins: 2500, items: { potion3: 3 } } },
    { id: 's_evolve', req: ['m_firstwin'], title: LL('蜕变之光', 'Light of Change'), desc: LL('在战斗中不断成长，让一只星灵完成进化。', 'Keep growing through battle until one of your Lumens evolves.'), goal: 1,
      value: () => meta().evolved, reward: { coins: 600, items: { potion2: 3 } } },
    { id: 's_evolve_final', req: ['s_evolve'], title: LL('完全形态', 'Fully Grown'), desc: LL('培养出一只第三阶段形态的星灵。', 'Raise a Lumen to its third form.'), goal: 1,
      value: () => (allMons().some((m) => m && /_[12]c$/.test(m.sp)) ? 1 : 0), reward: { coins: 3000, items: { battery: 3 } } },
    { id: 's_explore4', req: ['m_boss_verda'], title: LL('星际漫游', 'Star Roamer'), desc: LL('驾驶萤火号造访 4 颗不同的星球。', 'Fly the Firefly to 4 different planets.'), goal: 4,
      value: () => countKeys(meta().planets), reward: { coins: 1000, items: { cure: 3 } } },
    { id: 's_areas12', req: ['m_launch'], title: LL('足迹遍布', 'Footprints Everywhere'), desc: LL('探索 12 个不同的星球区域。', 'Explore 12 different planet areas.'), goal: 12,
      value: () => countKeys(meta().areas), reward: { coins: 1500, items: { capsule2: 5 } } },
    { id: 's_tower5', req: ['m_firstwin'], title: LL('试炼·第五层', 'Trial · Floor 5'), desc: LL('在机库的试炼之塔中登上第 5 层。', 'Reach floor 5 of the Trial Tower in the hangar.'), goal: 5,
      value: towerV, reward: { coins: 600, items: { potion2: 3 } } },
    { id: 's_tower10', req: ['s_tower5'], title: LL('试炼·第十层', 'Trial · Floor 10'), desc: LL('在试炼之塔中登上第 10 层。', 'Reach floor 10 of the Trial Tower.'), goal: 10,
      value: towerV, reward: { coins: 1500, items: { revive: 2 } } },
    { id: 's_tower20', req: ['s_tower10'], title: LL('试炼·第二十层', 'Trial · Floor 20'), desc: LL('在试炼之塔中登上第 20 层，向塔顶进发！', 'Reach floor 20 of the Trial Tower. On to the top!'), goal: 20,
      value: towerV, reward: { coins: 4000, items: { capsule3: 5 } } },
  ];
  for (const pid of G.OUTER_PLANETS || []) {
    const o = OUTER_INFO[pid]; if (!o) continue;
    QUESTS.push({ id: 'o_visit_' + pid, tag: LL('外环', 'Outer Ring'), req: ['m_boss_' + o.after], title: o.visit[0], desc: o.visit[1], goal: 3,
      value: () => Object.keys(meta().areas).filter((k) => k.indexOf(pid + '/') === 0).length, reward: o.visit[2] },
    { id: 'o_boss_' + pid, tag: LL('外环', 'Outer Ring'), req: ['m_boss_' + o.after], title: o.boss[0], desc: o.boss[1], goal: 1, value: flagV('boss_' + pid), reward: o.boss[2] });
  }
  // main quests form a chain: each requires the previous one
  (function chainMains() {
    let prev = null;
    for (const q of QUESTS) {
      if (!q.main) continue;
      if (prev && !q.req) q.req = [prev.id];
      prev = q;
    }
  })();
  const QMAP = {};
  QUESTS.forEach((q) => { QMAP[q.id] = q; });

  const isDone = (id) => !!(G.S.quests && G.S.quests[id] && G.S.quests[id].done);
  const unlocked = (q) => (q.req || []).every(isDone);
  function progressOf(q) {
    let v = 0;
    try { v = Math.floor(Number(q.value()) || 0); } catch (e) { v = 0; }
    return G.clamp(v, 0, q.goal);
  }
  function rewardText(r) {
    const parts = [];
    if (r && r.coins) parts.push(LL(`${r.coins} 星币`, `${r.coins} Star Coins`));
    for (const [id, n] of Object.entries((r && r.items) || {})) if (G.ITEMS[id]) parts.push(`${G.ITEMS[id].name}×${n}`);
    return parts.join(LL('、', ', ')) || LL('无', 'none');
  }
  function grant(q) {
    const r = q.reward || {};
    if (r.coins) G.S.coins = (G.S.coins || 0) + r.coins;
    for (const [id, n] of Object.entries(r.items || {})) if (G.ITEMS[id]) G.addItem(id, n);
  }
  function currentQuest() {
    const Q = store();
    return QUESTS.find((q) => q.main && !(Q[q.id] && Q[q.id].done)) || null;
  }

  // ----- evolution detection: remember each owned mon's species by uid (kept in G.S.quests._m.snap) -----
  function evoSteps(from, to) {
    let s = from;
    for (let n = 1; n <= 4; n++) {
      const sp = G.SPECIES[s];
      if (!sp || !sp.evo) return 0;
      s = sp.evo.to;
      if (s === to) return n;
    }
    return 0;
  }
  function scanEvolve() {
    const m = meta(), live = {};
    for (const mon of allMons()) {
      if (!mon || mon.uid == null) continue;
      const old = m.snap[mon.uid];
      if (old && old !== mon.sp) m.evolved += evoSteps(old, mon.sp);
      live[mon.uid] = mon.sp;
    }
    m.snap = live;
  }

  // ----- toasts, staggered and held back during battles -----
  const toastQ = [];
  let toastBusy = false;
  function pushToast(text, sound) {
    toastQ.push({ text, sound });
    if (!toastBusy) flushToast();
  }
  function flushToast() {
    if (!toastQ.length) { toastBusy = false; return; }
    toastBusy = true;
    if (G.sceneName === 'battle' || G.sceneName === 'title' || G.sceneName === 'intro') { setTimeout(flushToast, 800); return; }
    const it = toastQ.shift();
    G.ui.toast(it.text, 3000);
    if (it.sound) sfx(it.sound);
    setTimeout(flushToast, 1700);
  }

  function ending() {
    let tries = 0;
    const go = () => {
      if (G.sceneName === 'battle' || G.sceneName === 'title' || blocking() || toastBusy) {
        if (tries++ < 180) setTimeout(go, 1000);
        return;
      }
      sfx('win');
      G.ui.dialog([
        LL(`${G.S.name}，看窗外。七颗，全亮了。`, `${G.S.name}, look out of the window. Seven of them. All lit.`),
        { s: LL('机械师 小铆', 'Mechanic Rivet'), t: LL('翠原在放花！澜海在放歌！霆云在放……算了，霆云天天放。', 'Verda\'s all in flower! Marea\'s all in song! And Volta\'s setting off… never mind, Volta does that every day.') },
        { s: LL('补给官 老贝', 'Quartermaster Barnaby'), t: LL('今晚的茶随便喝，不记账。……明天再记。', 'Tonight the tea is free. Nothing goes on the tab. …The tab resumes tomorrow.') },
        LL('你去歇着，船我来开。这一趟，你走得比谁都稳。', 'Go and get some rest. I\'ll fly her. No one could have made this trip more steadily than you did.'),
        { s: LL('旁白', 'Narrator'), t: LL('光从七个方向漫过来，漫过星渊那扇门。门口有个提着灯的人，伸手碰了碰门框。', 'Light washes in from seven directions and over the gate of the Star Abyss. In the doorway, someone holding a lamp reaches out and touches the frame.') },
        { s: LL('旁白', 'Narrator'), t: LL('门框上，结了薄薄一层霜。', 'There is a thin layer of frost on it.') },
        { s: LL('？？？', '???'), t: LL('……霜在里面。', '…The frost is on the inside.') },
      ], { speaker: LL(CAPTAIN + '（通讯）', CAPTAIN + ' (Comms)') });
    };
    setTimeout(go, 2500);
  }

  // check every unlocked quest; complete, reward and announce
  function evaluate() {
    if (!G.S || !G.S.started) return [];
    if (G.sceneName === 'title' || G.sceneName === 'intro') return [];
    const Q = store();
    const done = [];
    let changed = true, guard = 0;
    while (changed && guard++ < 40) {
      changed = false;
      for (const q of QUESTS) {
        if (Q[q.id] && Q[q.id].done) continue;
        if (!unlocked(q)) continue;
        const rec = Q[q.id] || (Q[q.id] = { p: 0, done: 0 });
        rec.p = progressOf(q);
        if (rec.p >= q.goal) {
          rec.done = 1; rec.at = Date.now();
          grant(q); done.push(q); changed = true;
        }
      }
    }
    if (done.length) {
      G.save();
      G.hud.refresh();
      for (const q of done) pushToast(LL(`任务完成「${q.title}」 获得 ${rewardText(q.reward)}`, `Quest complete: ${q.title}. Received ${rewardText(q.reward)}`), 'coin');
      if (done.some((q) => q.main)) {
        const cur = currentQuest();
        if (cur) pushToast(LL(`新的主线任务：「${cur.title}」`, `New main quest: ${cur.title}`), null);
        for (const pid of G.OUTER_PLANETS || []) if (done.some((q) => q.id === 'm_' + G.PLANETS[pid].unlock)) pushToast(LL(`外环航线出现了：「${G.PLANETS[pid].name}」，在星图上可以找到它`, `An Outer Ring route has appeared: ${G.PLANETS[pid].name}. You\'ll find it on the Star Map`), null);
        if (done.some((q) => q.id === 'm_boss_nebula')) ending();
      }
    }
    return done;
  }

  // ----- event wiring -----
  let lastCaughtUid = null;
  function onEv(name, fn) {
    G.on(name, (d) => {
      if (!G.S || !G.S.started) return;
      store();
      if (fn) fn(d || {}, meta());
      evaluate();
    });
  }
  onEv('enterArea', (d, m) => {
    const p = idOf(d.planet), a = idOf(d.area);
    if (p) m.planets[p] = 1;
    if (p || a) m.areas[(p || '?') + '/' + (a || '?')] = 1;
  });
  onEv('talk', (d, m) => {
    const id = idOf(d.npc);
    if (id && isResident(id)) m.npcs[id] = 1;
  });
  onEv('ore', (d, m) => { m.ores += 1; });
  onEv('buy', (d, m) => { m.buys += Math.max(1, d.n | 0); });
  onEv('heal', (d, m) => { m.heals += 1; });
  onEv('defeat', (d, m) => { m.defeats += 1; });
  onEv('caught', (d, m) => {
    m.catches += 1;
    if (d.mon) { lastCaughtUid = d.mon.uid; if (d.mon.uid != null) m.snap[d.mon.uid] = d.mon.sp; }
  });
  onEv('battleEnd', (d, m) => {
    // fallback if the battle module reported the capture only through battleEnd
    if (d.caught && d.caught.uid !== lastCaughtUid) {
      m.catches += 1;
      if (d.caught.uid != null) m.snap[d.caught.uid] = d.caught.sp;
    }
    lastCaughtUid = null;
    scanEvolve();
  });
  onEv('towerFloor', (d, m) => { m.floor = Math.max(m.floor || 0, d.floor | 0); });
  onEv('flag', null);
  onEv('scene', (d) => { if (d.name !== 'battle') scanEvolve(); });

  // ----- quest log modal -----
  function questCard(q, done, isCur) {
    const p = done ? q.goal : progressOf(q);
    const pct = Math.round((p / q.goal) * 100);
    const numText = done ? LL('✓ 已完成', '✓ Done') : q.goal > 1 ? `${p} / ${q.goal}` : LL('进行中', 'In Progress');
    return h('div', { class: 'card q-card' + (done ? ' dim q-done' : '') + (isCur ? ' q-cur' : '') }, [
      h('div', { class: 'q-head' }, [
        h('span', { class: 'badge q-tag' + (q.main ? ' q-tag-main' : ''), text: q.main ? LL('主线', 'Main') : (q.tag || LL('支线', 'Side')) }),
        h('span', { class: 'q-title' }, [q.title, isCur ? h('span', { class: 'q-curmark', text: LL('当前目标', 'Current Goal') }) : null]),
        h('span', { class: 'q-num num', text: numText }),
      ]),
      h('div', { class: 'q-desc muted', text: q.desc }),
      done ? null : h('div', { class: 'bar q-bar' }, [h('div', { class: 'fill', style: `width:${pct}%` })]),
      h('div', { class: 'q-rew', text: LL('奖励：' + rewardText(q.reward), 'Reward: ' + rewardText(q.reward)) }),
    ]);
  }

  function openLog() {
    ensureStyle();
    evaluate();
    sfx('open');
    const Q = store();
    const cur = currentQuest() || G.quests.current();
    const w = (q) => (cur && q.id === cur.id ? 3 : q.main ? 2 : q.tag === LL('第二章', 'Chapter Two') ? 1 : 0);
    const active = QUESTS.filter((q) => !isDone(q.id) && unlocked(q)).sort((a, b) => w(b) - w(a));
    const done = QUESTS.filter((q) => isDone(q.id)).sort((a, b) => ((Q[b.id] && Q[b.id].at) || 0) - ((Q[a.id] && Q[a.id].at) || 0));
    const locked = QUESTS.length - active.length - done.length;

    let tab = 'active';
    const list = h('div', { class: 'scroll q-list' });
    const tabA = h('button', { class: 'tab on', text: LL(`进行中 (${active.length})`, `In Progress (${active.length})`) });
    const tabD = h('button', { class: 'tab', text: LL(`已完成 (${done.length})`, `Completed (${done.length})`) });
    const render = () => {
      tabA.classList.toggle('on', tab === 'active');
      tabD.classList.toggle('on', tab === 'done');
      list.innerHTML = '';
      if (tab === 'active') {
        if (!active.length) list.appendChild(h('div', { class: 'muted q-note', text: LL('所有已解锁的任务都完成啦！', 'Every quest you\'ve unlocked is done!') }));
        active.forEach((q) => list.appendChild(questCard(q, false, cur && q.id === cur.id)));
        if (locked > 0) list.appendChild(h('div', { class: 'muted q-note', text: LL(`还有 ${locked} 个任务会随着旅程推进陆续解锁。`, `Still locked: ${locked}. They will open up as your journey goes on.`) }));
      } else {
        if (!done.length) list.appendChild(h('div', { class: 'muted q-note', text: LL('还没有完成的任务，出发去冒险吧！', 'No quests completed yet. Time to set off!') }));
        done.forEach((q) => list.appendChild(questCard(q, true, false)));
      }
      list.scrollTop = 0;
    };
    tabA.addEventListener('click', () => { if (tab !== 'active') { tab = 'active'; sfx('click'); render(); } });
    tabD.addEventListener('click', () => { if (tab !== 'done') { tab = 'done'; sfx('click'); render(); } });

    const head = h('div', { class: 'q-sum' }, [
      h('div', { class: 'tabs' }, [tabA, tabD]),
      h('div', { class: 'muted' }, [LL(`总进度 `, `Total: `), h('span', { class: 'num', text: `${done.length} / ${QUESTS.length}` })]),
    ]);
    const body = h('div', { class: 'q-log' }, [head, list]);
    render();
    G.ui.modal({
      title: LL('任务日志', 'Quest Log'), body, wide: true,
      buttons: [{ label: LL('关闭', 'Close'), onClick: (close) => close() }],
    });
  }

  // the current goal in one line, for the bar at the top of the screen
  function shortGoal(id) {
    if (id === 'm_launch') return LL('去舰桥的星图控制台，选翠原星降落', 'Star Map Console on the bridge: land on Verda');
    if (id === 'm_firstwin') return LL('点一只野生星灵，打赢它或收容它', 'Click a wild Lumen and beat or befriend it');
    if (id === 'm_firstcatch') return LL('先削弱野生星灵，再丢胶囊收容它', 'Weaken a wild Lumen, then throw a capsule');
    const pl = G.PLANETS[(/^m_boss_(.+)$/.exec(id) || [])[1]], a = pl && pl.areas.find((v) => v.boss);
    return a ? LL(`去${pl.name}「${a.name}」，赢过首领「${a.boss.name}」`, `${pl.name}, ${a.name}: win against ${a.boss.name}`) : '';
  }

  G.quests = {
    // content modules register their own log entries: { id, title, desc (string), goal, value(), reward, req: [ids], tag }
    add(q) { if (!q || !q.id || QMAP[q.id]) return; if (!q.goal) q.goal = 1; QUESTS.push(q); QMAP[q.id] = q; },
    list: QUESTS,
    get: (id) => QMAP[id] || null,
    isDone,
    progress: (id) => (QMAP[id] ? progressOf(QMAP[id]) : 0),
    evaluate,
    openLog,
    current() {
      const q = currentQuest();
      if (!q) return { title: LL('自由探索', 'Free Exploration'), desc: LL('七颗星球的星光已经恢复。去完成星灵图鉴、挑战试炼之塔吧！', 'Starlight has returned to the seven planets. Go and complete the Lumen Codex, or take on the Trial Tower!'), done: true };
      return { id: q.id, title: q.title, short: shortGoal(q.id), desc: q.desc, p: progressOf(q), goal: q.goal };
    },
  };
})();
