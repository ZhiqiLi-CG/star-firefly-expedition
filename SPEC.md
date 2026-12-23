# 星萤远征 (Star Firefly Expedition) — module contract

An ORIGINAL browser game: the player is a pilot of the research ship 萤火号, explores 7 planets, meets wild creatures
called 星灵, fights turn-based element battles, captures them with 萤光胶囊, levels and evolves them, beats each
planet's guardian (首领), climbs a trial tower. Everything (names, creatures, look, story, music) is our own invention:
do NOT use names, characters, creatures, places or art of any existing game, anime or franchise.
All player-facing text is Simplified Chinese. Tone: bright, friendly, for all ages.

Plain scripts, no modules, no build, no external libraries, no remote images. Every file is an IIFE that attaches to
the global `G` (defined in js/core.js — READ IT FIRST, it is the real API). Canvas is 960x600 logical px (`G.W,G.H`),
drawn every frame; DOM panels go into `#ui` (960x600 box over the canvas, same logical px; children get pointer events).
Write ONLY the file(s) assigned to you. Do not edit core.js, index.html, SPEC.md or others' files. Code against the
APIs below even though the other files do not exist yet (they are written in parallel); guard optional calls
(`G.audio.sfx && ...` is unnecessary: core has no-op stubs for audio/fx/hud/ui.toast). No alert/confirm/prompt.
Finish with `node --check <file>`. Keep the code readable, not minified. Your final reply: ≤8 lines (what you wrote, any API deviation).

## Load order
core, ui, audio, data_moss, data_tide, data_flame, data_bolt, data_rock, data_gale, data_star, planets, draw_creatures,
draw_world, battle, battle_ui, panels, quests, scene_world, scene_ship, tower; then `G.boot()` → `G.go('title')`.
Do not call other modules at file top level (only inside functions), except G.addMoves/addSpecies/addPlanet/G.on.

## Elements
ids: moss苔 tide潮 flame焰 bolt雷 rock岩 gale风 star星. `G.ELS[id] = {name,color}`. `G.typeMult(atkEl, defElsArray)`.

## Data schemas
Move: `{id, name, el, cat:'phys'|'spec'|'stat', pow (0 for stat), acc (1-100, 0 = never misses), pp, pri (default 0), desc, fx:[...]}`
fx entries (all optional, `ch` = chance %, default 100; `to`: 'foe'|'self'):
`{k:'status', s:'burn'|'poison'|'para'|'sleep', ch, to}` · `{k:'stage', stat:'atk'|'def'|'spa'|'spd'|'spe'|'acc', n:-2..2, to, ch}` ·
`{k:'heal', pct}` (self, % of max hp) · `{k:'drain', pct}` (% of damage dealt) · `{k:'recoil', pct}` · `{k:'multi', min, max}` (hits) ·
`{k:'crit'}` (high crit rate) · `{k:'flinch', ch}`.
Move ids: `<el>_<word>` e.g. `moss_whip`. Common moves every species may use (defined in data_star.js, el 'star' unless noted... they are
neutral "基础" moves with el:'star' but named plainly): `c_tackle`(撞击 phys 40), `c_scratch`(抓挠 phys 40), `c_quick`(疾闪 phys 40 pri 1),
`c_growl`(低吼 foe atk-1), `c_harden`(硬化 self def+1), `c_focus`(凝神 self spa+1), `c_slam`(猛撞 phys 80 acc 85), `c_rest`(小憩 heal 50),
`c_glare`(瞪视 foe spe-1), `c_guardbreak`(破防 foe def-1).

Species: `{id, name, el:[1 or 2 element ids], base:{hp,atk,def,spa,spd,spe}, learn:[[lv,moveId],...] ascending,
evo:{to,lv}|null, rate (capture 3-255; common 190, uncommon 120, rare 60, guardian 20), expY (40-250), desc (1-2 sentences), look:{...}}`
Species ids are FIXED per element `E`: `E_1a→E_1b→E_1c` (common line, evolves ~lv16, ~lv34), `E_2a→E_2b→E_2c` (uncommon, ~lv20, ~lv38),
`E_3a→E_3b` (rare, ~lv30), `E_4x` (planet guardian, single stage, base total ~600, cannot be found wild).
Base stat totals: stage a ≈ 290-320, b ≈ 400-430, c ≈ 510-540, 3a ≈ 350, 3b ≈ 520. Each species: 8-11 learn entries, level 1 has 2 moves.
Starters are moss_1a, tide_1a, flame_1a.

look (drives the procedural renderer, be varied!):
`{body:'blob'|'quad'|'biped'|'serpent'|'bird'|'fish'|'orb', c1 (main), c2 (secondary), c3 (accent) hex colors,
ears:'none'|'round'|'point'|'long'|'fin'|'leaf'|'antenna', tail:'none'|'short'|'long'|'flame'|'leaf'|'fin'|'bolt',
horn:0..3, wings:'none'|'small'|'big'|'fin', pattern:'none'|'spots'|'stripes'|'belly'|'crystal',
eyes:'dot'|'big'|'sharp'|'sleepy', aura:'none'|'spark'|'flame'|'bubble'|'leaf'|'dust'|'wind'|'star', scale:0.6..1.6}`

Planet ids (fixed) and their element: verda(moss) → marea(tide) → pyra(flame) → volta(bolt) → terron(rock) → aeris(gale) → nebula(star).
Chinese names: 翠原星, 澜海星, 炽岩星, 霆云星, 嶙峋星, 穹风星, 星渊. Guardian flag when beaten: `boss_<planetId>`; planet N+1 has `unlock:'boss_<previous>'`.
Planet: `{id,name,el,desc,color,unlock:flag|null, lv:[min,max], areas:[Area]}`; first area is the landing area.
Area: `{id,name, backdrop:{theme:'forest'|'ocean'|'volcano'|'storm'|'canyon'|'sky'|'nebula', variant:0|1|2, seed:int},
walk:{x0,y0,x1,y1} (walkable rect, y0>=250), spawns:[{sp,lvMin,lvMax,weight}], maxWild:3-5,
ores:[{item,x,y}], exits:[{x,y,to:areaId|'ship',label}], npcs:[{id,name,kind:'pilot'|'scientist'|'robot'|'elder'|'kid'|'merchant',x,y,dialog:[strings], gift:{item,n}|null, heal:bool}],
boss:{sp,lv,x,y,name,intro:[strings],flag}|null}`

## State (core) — G.S
`{name, coins, team:[mon≤6], box:[mon], bag:{itemId:n}, seen:{sp:1}, caught:{sp:1}, flags:{}, quests:{}, stats:{wins,caught,steps}, tower:{best}, sound, started}`
mon: `{uid, sp, lv, exp, hp, iv, moves:[{id,pp}], status:null|'burn'|'poison'|'para'|'sleep', nick}`.
Core helpers: makeMon, statsOf, monName, healMon, healAll, teamAlive, addMon, gainExp, expYield, catchChance, addItem, itemCount,
setFlag, planetUnlocked, save, load, hasSave, resetSave, on/emit, go, startBattle, endBattle, rand/randInt/pick/clamp/weighted. G.ITEMS in core.

## Events (G.emit / G.on)
'scene'{name,params} · 'battleEnd'{kind,foes,win,ran,caught} (core) · 'caught'{mon} (battle) · 'defeat'{sp,kind} (battle, per foe beaten) ·
'enterArea'{planet,area} · 'talk'{npc} · 'ore'{item} (world) · 'flag'{flag} (core) · 'buy'{item,n} · 'heal'{} (ship medbay or npc heal) · 'towerFloor'{floor}.

## Module APIs
### js/ui.js + css/style.css  (UI kit)
`G.ui.el(tag, attrs, children)` → element (attrs: class, text, html, style(obj or string), onclick, any attribute; children: array of nodes/strings).
`G.ui.toast(text, ms=2200)` · `G.ui.modal({title, body:Node|htmlString, buttons:[{label, primary, onClick(close)}], onClose, wide:bool, closable:true})` → `{close(), root, body}`;
modals stack; Esc / ✕ closes. · `G.ui.confirm(text, onYes, onNo)` · `G.ui.dialog(lines, {speaker, onDone})` — bottom dialogue box, click/space advances, typewriter effect ·
`G.ui.isBlocking()` → true while a modal or dialog is open (scenes ignore canvas pointer input when true) · `G.ui.clear()` removes all modals/dialogs ·
`G.ui.elChip(elId)` → small coloured element tag node · `G.ui.hpBar(cur,max)` → node · `G.ui.monIcon(spId, size=56)` → a <canvas> node that renders `G.drawCreature` (static frame) ·
`G.ui.layer(id)` → get-or-create a persistent absolutely-positioned full-size div inside #ui (pointer-events none; children auto) for scene-owned DOM; `G.ui.removeLayer(id)`.
CSS classes available to everyone: `.btn .btn.primary .btn.small .btn.danger .btn[disabled]`, `.panel`, `.row`, `.col`, `.grid2 .grid3 .grid4`, `.card`, `.card.sel`, `.card.dim`,
`.chip`, `.chip.el-<elId>`, `.bar` + `.bar>.fill` (+ `.bar.exp`), `.muted`, `.title`, `.big`, `.num`, `.scroll` (overflow-y auto, max-height 380px), `.badge`, `.tabs` + `.tab` + `.tab.on`.
Fonts: display "ZCOOL KuaiLe", body "Noto Sans SC" (linked in index.html). One visual world: deep-space navy with luminous teal-yellow "firefly" accent.

### js/audio.js
`G.audio.unlock()` (called by core on first pointerdown), `G.audio.sfx(name)` names: click, open, close, hit, crit, weak, miss, heal, buff, debuff, status, faint, throw, shake, catch, fail, levelup, evolve, coin, ore, step, warp, win, lose, error.
`G.audio.music(track)` tracks: title, ship, planet, battle, boss, tower, none (original procedural WebAudio loops; switching is idempotent). `G.audio.toggle()` → bool, respects/sets G.S.sound.

### js/draw_creatures.js
`G.drawCreature(ctx, spId, x, y, size, opts)` — (x,y) = feet centre, size ≈ body height in px before look.scale; opts `{flip:bool, t:seconds (idle anim), alpha, silhouette:bool (unseen codex), hurt:0..1 (flash white), squash}`.
Must render something reasonable for any look combination and for unknown spId (grey blob).

### js/draw_world.js
`G.drawBackdrop(ctx, backdrop, t)` full-canvas scenery for the 7 themes × 3 variants (seeded, deterministic, animated subtly) ·
`G.drawShipRoom(ctx, room, t)` rooms: 'bridge','medbay','lab','shop','hangar' · `G.drawStarfield(ctx, t)` ·
`G.drawPlayer(ctx, x, y, {dir:-1|1, moving:bool, t})` original pilot character (small round-helmet explorer in a yellow-teal suit with a glowing firefly lamp on the backpack), ~56px tall, (x,y)=feet ·
`G.drawNPC(ctx, kind, x, y, t)` · `G.drawOre(ctx, item, x, y, t)` · `G.drawPortal(ctx, x, y, t, label)` · `G.drawPlanetIcon(ctx, planetId, x, y, r, t)` · `G.drawShip(ctx, x, y, scale, t)` (the 萤火号, firefly-shaped ship) ·
`G.fx = {burst(x,y,color,n=12), text(x,y,str,color), update(dt), draw(ctx), clear()}` particles + floating text.

### js/battle.js (engine, no DOM) + js/battle_ui.js (scene 'battle')
Engine: `G.Battle.create(opts)` → battle object; standard rules: speed order with move priority, damage
`((2*lv/5+2)*pow*A/D/50+2) * stab1.5 * typeMult * crit1.5 * rand(0.85..1)`, stat stages -6..6, statuses (burn: -1/16 hp per turn & phys atk halved; poison: -1/8; para: speed halved, 25% skip; sleep: 1-3 turns),
struggle when no PP, simple smart-ish foe AI, switching, items (heal/cure/revive/pp/ball), run chance, capture via G.catchChance (wild only), exp to participants via G.gainExp/G.expYield, coins reward.
Scene: `G.scenes.battle` enter(opts from G.startBattle). Player's active mon bottom-left (flipped to face right), foe top-right, HP/exp bars, 4-move menu with element/PP, buttons 技能/星灵/背包/逃跑,
message log with animations (hit shake, damage numbers, faint, capsule throw + shakes), level-up / new move / evolution sequence. Marks `G.markSeen`. Emits 'defeat', 'caught'.
On finish call `G.endBattle({win,ran,caught})` exactly once (core handles returning to the previous scene and wipe-out). Uses opts.backdrop (a backdrop object) via G.drawBackdrop if given. Music 'battle' / 'boss'.

### js/panels.js
`G.hud.show()/hide()/refresh()` — top bar (height 40px): coins, buttons 队伍/背包/图鉴/任务/存档/声音. 任务 calls `G.quests.openLog()`.
`G.panels.team()` (reorder, set lead, detail, use item) · `G.panels.monDetail(mon)` (stats, moves, exp, desc, rename via inline input) · `G.panels.bag()` (use on a mon outside battle) ·
`G.panels.codex()` (all species grid, silhouette if unseen, count seen/caught) · `G.panels.box()` (swap between team and storage; team must keep ≥1) ·
`G.panels.shop()` (buy items with price, sell ores) · `G.panels.pickMon({title, filter(mon)→bool, onPick(mon,index)})` · `G.panels.useItem(itemId, mon)` → bool (applies heal/cure/revive/pp outside battle).

### js/quests.js
Scenes 'title' (logo 星萤远征, ship flying, 继续旅程 / 新的旅程) and 'intro' (short story dialogue, name entry via DOM input, choose 1 of 3 starters with preview, then `G.S.started=true; G.go('ship',{room:'bridge'})`).
Quest chain (15+ quests: first battle, first capture, beat each guardian, collect ores, codex milestones, tower floors) driven by events, stored in G.S.quests, rewards coins/items, toast on completion.
`G.quests.openLog()` modal; `G.quests.current()` → {title,desc} for HUD hint.

### js/scene_world.js — scene 'world', params `{planet, area, x?, y?, resume?}`
Click to walk inside area.walk; wild creatures (from spawns, up to maxWild) wander, clicking/touching one starts `G.startBattle({kind:'wild',foes:[G.makeMon(..)],canCatch:true,canRun:true,backdrop:area.backdrop})`;
after a won/caught battle that wild creature is removed and respawns later. Keep `params.x/params.y` updated so resume works. Ores: walk to collect (`G.addItem`, emit 'ore', respawn after 60s).
Exits: portals (to another area or 'ship' → `G.go('ship',{room:'hangar'})`). NPC: click → walk → dialog → gift once (flag `npc_<id>`) / heal. Boss: visible big creature until its flag is set; click → intro dialog → battle
`{kind:'boss',canCatch:false,canRun:false,name}`; on win `G.setFlag(flag)` + reward coins + dialog. Shows area name banner, HUD, hint of quest. Depth-sort sprites by y. Music 'planet'. Emits 'enterArea','talk','ore'.

### js/scene_ship.js — scenes 'ship' `{room}` and 'starmap'
Ship hub with 5 rooms (bridge: star-map console → 'starmap'; medbay: heal all, emit 'heal'; lab: `G.panels.box()` + codex; shop: `G.panels.shop()`; hangar: trial tower `G.tower.open()` + launch).
Player walks by click inside the room; clickable hotspots with labels; room switching by doors or a bottom nav. 'starmap': 7 planets orbiting, locked ones dimmed with the unlock hint, click → info card (name, element, level range, guardian beaten?) → 出发 →
warp animation → `G.go('world',{planet, area: firstAreaId})`. Music 'ship'.

### js/tower.js
`G.tower.open()` — 试炼之塔 modal: best floor, start. Endless floors: floor n = one battle `kind:'tower'` vs 1-3 random species at level ≈ 5+2.2n (guardian species every 10th floor), no capture, no run,
between floors choose continue (team is NOT healed, +reward coins growing) or leave; every 5 floors item reward; updates G.S.tower.best, emits 'towerFloor'.

## Extras (optional feature modules, files js/x_*.js, loaded after tower.js)
Each registers at top level `G.addExtra({id, label (2-4 Chinese chars), open()})`; a dock on the ship scene shows one button per extra which calls open().
An extra is self-contained: a G.ui.modal (wide) with its own DOM/canvas inside, built with G.ui.el and the spec CSS classes (+ one injected <style> for extras-specific rules, class names prefixed with the extra id).
Persistent data lives in `G.S.x_<id>` (plain JSON; create lazily with defaults since old saves lack it); call G.save() after changes and G.hud.refresh() after coin changes.
Animation inside a modal: own requestAnimationFrame loop that stops when the modal closes (use modal's onClose). No canvas-scene changes, no edits to other files.

## Growth additions (in core.js, added after the first modules were written)
mon gains `nat` (nature id, `G.NATURES[id] = {id,name,up,down}`; `G.natureText(mon)` → display string) and `ev` (effort points per stat, `G.evOf(mon)`, `G.evTotal(mon)`,
caps `G.EV_MAX` 252 / `G.EV_TOTAL` 510, `G.addEv(mon, stat, n)` → amount actually added, negative n removes). `G.statsOf` already applies both. Old mons may lack the fields (treat as neutral / zeros).
`G.potential(mon)` → 1..5 stars (资质) with `G.POTENTIAL_NAMES[stars]`; `G.STAT_NAMES` Chinese stat names; `G.evYield(spId)` → {stat,n} (core awards it to the first able team member on each 'defeat').
New items in G.ITEMS: `remint` (kind 'nature': reroll nature), `notes` (kind 'ev': +10 effort to a chosen stat), `reset` (kind 'evreset': clear all effort points).

## Bespoke creature art (js/art_core.js + js/art_<el>.js)
`G.ART[spId] = function (ctx, K) {...}` draws one species by hand in a normalised space (feet centre (0,0), +y down, ~100 units tall, FACING LEFT); art_core.js wraps
G.drawCreature (same signature/opts) and handles position, size, look.scale, flip, shadow, alpha, squash, silhouette and hurt-flash. See the header of js/art_core.js for the kit `K`
(K.t, K.wave, K.c colour mapper, K.lin/K.rad gradients, K.paint, K.eye, K.line, K.face). Every colour MUST go through K.c / K.lin / K.rad / K.paint so silhouette and flash work.
Render check: `node tests/sheet.mjs <el>` → tests/shots/sheet_<el>.png.

## Bespoke scene art (js/scene_art_core.js + js/scene_art_*.js)
`G.BACKDROP_ART['<theme>_<variant>'] = {paint(ctx, rnd), live(ctx, t, rnd)}` and `G.ROOM_ART['<room>'] = {...}` replace the generic backdrops / ship rooms (see the header of
js/scene_art_core.js). `paint` is rendered once into a cached 960x600 canvas; `live` runs every frame. Screenshot the real game with `node tests/shot.mjs "<js>" out.png`.
