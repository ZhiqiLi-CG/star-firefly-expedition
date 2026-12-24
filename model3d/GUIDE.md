# 3D creature models (model3d/)

Creatures are MODELLED in 3D and rendered with lighting to sprites. The flat 2D vector art (js/art_*.js) was
rejected by the user as "stick-figure style" (简笔画风). Reference model: `model3d/m_tide_1a.js`, its render
`model3d/out/tide_1a.png` — look at both before you start.

## File: model3d/m_<spId>.js
Sets `globalThis.MODEL = { yaw, pitch, span, cx, cy, parts: [...] }` (wrap in an IIFE, see the reference).
- Space: forward is **-x** (creature faces left), **y up** with the feet on y = 0, z towards the viewer. About 100 units tall.
- Camera: orthographic; `yaw` (default 0.62) turns the view so the face and near flank show, `pitch` 0.14 looks slightly down;
  the image is centred on (cx, cy) and spans ±`span` units (choose span/cx/cy so the whole creature fits with a small margin).
- Parts (max 96 after mirroring):
  - ellipsoid `{ c:[x,y,z], r:[rx,ry,rz], rot:[ax,ay,az], col:'#rrggbb', k, gloss, m }`
  - round cone / capsule `{ a:[x,y,z], b:[x,y,z], ra, rb, col, k, gloss, m }` (limbs, necks, tails, horns, claws)
  - `k` = smooth-blend radius with what was built before it (3 default; 5–8 = fleshy merge for torso/neck/thigh; 0.4–1.5 = crisp edge for
    horns, claws, eyeballs, plates). Colour blends across the same radius. `gloss` 0..1 (0.35 default; fins/horns/eyes 0.6–1).
  - `m: 1` mirrors the part in z (legs, ears, eyes, wings…).
  - `paint: 1` = decal: recolours the surface inside its volume without changing the shape — belly/underside, throat, iris, pupil,
    nostrils, stripes, spots, masks. Painted in list order, so pupil after iris.
  - Thin things (fins, sails, wing membranes, leaves, flames, feathers): flattened ellipsoids (one radius ≈ 2) with `rot`.
- Eyes: white eyeball ellipsoid (k≈0.6, gloss 1) slightly proud of the head on each side, a darker brow-ridge cone above it for a sharp
  look, then iris and slit/small pupil as paint. Make eyes big enough to read at 64 px (eyeball radius ≥ 4 on a 100-unit creature).

## Render and check
`BG=1 node model3d/render.mjs <spId> model3d/out/<spId>.png 640` (≈10 s, software WebGL in headless
Chromium; nothing else heavy). Without `BG=1` the background is transparent. LOOK at the PNG with the Read tool after every change.
Typical defects to fix: limbs fused into a slab (lower k, separate in z), stubby tube legs (use 2 segments with a knee/hock bend, tapered),
missing eyes/markings (decal not touching the surface — move it onto the surface), parts floating apart, creature cut off by the frame.

## Design bar (binding)
1. ORIGINAL designs only — resemble no character of any existing game, anime or cartoon.
2. Animal-based fantasy creatures (beast, drake, bird, fish, insect, deer, big cat, wolf-like, turtle, serpent…) with the element growing
   out of the body (fins, flames, crystals, leaves, lightning spines, feathers, star-crystal). No objects, tools, buildings or machines.
3. COOL, not childish (帅): athletic proportions, long neck/legs/tail, tapered and pointed forms, swept-back horns/fins, sharp eyes.
   Stage a = young and agile; b = bigger and armed with new features; c and guardians (4x) = powerful, majestic, dangerous
   (wings, crests, manes, armour grown from the body; guardians up to ~130 units tall).
4. Palette: deep saturated main + darker secondary + pale underside + one bright accent (+ optional gold/metal). Within one evolution
   line keep the palette and signature features so the line reads as one animal growing up; different lines = different animals and
   clearly different silhouettes.
5. Detail that sells a model: claws/hooves, toes, nostrils, brow ridges, belly paint, 2–4 markings, layered fins or plates. 40–90 parts.
Read js/data_<el>.js for each species' name/desc/evolution line; if a desc describes an object-like or cute concept, design the cool
animal anyway and list the names/descs that no longer fit in your report (do not edit data files).

## Rendering style (updated — the user's choice)
The renderer now draws a FLAT cel look: two flat tones per colour with a crisp shadow edge, a dark outline and inner ink lines; no
highlights, no gradients (`gloss` is ignored). So form must come from the model itself: clear separate masses, clean silhouettes,
well-placed paint decals for markings. Keep paint decals tight to the part they belong to — a big belly ellipsoid that also clips the
legs paints stray pale patches on them. Re-render your models; the look of every earlier render has changed.

## Acceptance checklist (the lead rejects models that fail any item)
1. ONE CONCEPT each: "an animal + the element + one surprising idea", sayable in a sentence. A recoloured generic pointy-eared
   quadruped has no concept. The reference sea-drake's body plan is taken — do not reuse it for another line.
2. SILHOUETTE FIRST: filled black, it must still be recognisable. Within one element the lines use different animals AND different
   stances (quadruped, biped, serpentine, flying, aquatic, insect…). Across elements too: check model3d/out/_sheet1.jpg and _sheet2.jpg
   (regenerate with `node model3d/sheet.mjs`) for look-alikes and change yours if it collides.
3. EVOLUTION = GROWTH: a → b must change size, proportions AND add a major feature; b → c is another class (wings, mane, armour, new
   stance, 1.3–1.6× the bulk). If a and b look the same at thumbnail size, b fails.
4. ELEMENT READS FROM THE FORM AND PALETTE: rock = stone plates, crystal clusters, earth colours; gale = feathers, streamers, sky colours;
   bolt = spines and zigzag markings in yellow/violet; and so on. A purple bat is not a rock creature.
5. ORIGINALITY: your own invention. Never model, approximate or recolour a character from any existing game, anime or film; if a design
   starts to look like a known character, change its animal, proportions and colours.
6. Palette of 3 colours + pale underside, kept along an evolution line.

## Style direction (latest from the user): clean, iconic monster-collecting-game design language
The user wants the general design feel of classic creature-collecting games — as a STYLE, expressed through our own original creatures:
- Simplified, iconic forms: the body is a few clear, smooth masses with clean curves; avoid forests of spikes, fins and stripes.
- Restraint: 2–3 signature features per creature, everything else removed. Fewer, larger, cleaner parts beat many small ones.
- Simple expressive eyes: moderate size, simple shape; personality comes from the eye shape (round-alert for stage a, narrower and
  confident for later stages). Heavy brow ridges only on fierce final forms.
- Clean colour blocking: large areas of one colour with crisp boundaries, at most 3 main colours + pale underside.
- Appeal curve along a line: stage a = small, nimble and likeable (still not a baby toy); stage b = teenage, bolder; stage c = imposing.
Style only — item 5 of the checklist (originality) stands: never reproduce or approximate any existing character.

## Evolution must be a big, obvious change (user complaint: "进化前后的变化不大")
Concrete rules for every line, checked side by side at thumbnail size:
- SIZE: build the stages at different real heights, not all at 100 units — stage a ≈ 55–65 units tall, stage b ≈ 80–95, stage c ≈ 110–130
  (two-stage lines: a ≈ 60, b ≈ 110). Use the SAME `span` for all stages of a line (the largest one's), so the size difference shows
  in the renders and in the game.
- PROPORTIONS: a = big head relative to body, short limbs and tail; b = longer limbs/neck/tail, leaner; c = deep chest, long powerful
  limbs, small head relative to body.
- STANCE: change it at least once along the line (e.g. four legs → rearing/upright, perched → wings spread, coiled → raised).
- NEW ANATOMY at every step, big enough to change the silhouette: b gains one major structure (horns, sail, mane, tail weapon, wing
  buds…); c gains another AND enlarges the first (full wings, crown of horns, armour plates, twin tails, flowing mane…).
- CONTINUITY: same animal, same palette, same signature marking, so the player recognises their partner grown up.
Test: shrink the three renders to 64 px, show only silhouettes — anyone must be able to order them a → b → c at a glance.

## Body-plan allocation (binding; user: "more imagination — not every animal has four legs")
Only 5 of the 23 lines may be four-legged walkers. Each line below has its body plan fixed by the lead; invent the creature inside it.
Limbless, floating, many-legged, clawed, winged and tentacled forms are wanted. All designs original.
- plain 1 (1a,1b,1c): hare-beast, four legs [done — keep].            plain 2 (2a,2b): small songbird IN FLIGHT, wings spread → long kite-tailed bird, legs tucked.
- moss 1: beetle, six legs, horn → tree-bearing giant [done — keep].  moss 2 (2a,2b,2c): LIMBLESS mushroom-capped serpent: sprout-worm → coiled snake with cap → rearing hooded serpent whose hood is a huge mushroom cap.
  moss 3 (3a,3b): thorn lizard → UPRIGHT thorn-backed biped [keep].    moss 4x: moss-covered mammoth, four legs [keep].
- tide 1: sea-drake, four legs; 1c must REAR UP on its hind legs with spread sail-fins.   tide 2: shark, swimming in the air, no legs [keep].
  tide 3 (3a,3b): gliding manta ray → huge ray with a lantern lure and long trailing tentacles, NO legs (3b is currently a quadruped — redo).
  tide 4x: coiled sea-serpent [keep].
- flame 1: fox, four legs [keep].   flame 2 (2a,2b,2c): LAVA CRAB — small crab → big-clawed crab → giant crab carrying a volcano shell; 6 walking legs + 2 pincers, eyes on stalks
  (replaces the boar-like quadrupeds).   flame 3: fire bird [keep].   flame 4x: upright frilled dragon-beast, biped [keep].
- bolt 1: upright lizard with a tail rod, biped [keep].   bolt 2 (2a,2b,2c): STORM EEL floating in the air — limbless, ribbon fins, no legs: elver → eel with fin frills → eel-dragon with a mane of lightning
  (replaces the birds — there are too many standing birds).   bolt 3: raptor → heavy biped [keep].   bolt 4x: cloud-riding serpent dragon [keep].
- rock 1: ibex, four legs; make 1b/1c grow hard (1c: massive curled crystal horns, rearing).   rock 2 (2a,2b,2c): CRYSTAL SCORPION — pebble-crab → scorpion with pincers
  → great scorpion with a crystal-cluster tail; 8 legs; stone-and-crystal colours (replaces the bat and the bird).
  rock 3 (3a,3b): PANGOLIN — curled into a rolling ball of plates → upright armoured pangolin with digging claws, biped.
  rock 4x: stone-armoured ape-bear titan standing upright, crystal shoulders, earth colours (replaces the blue quadruped).
- gale 1: caterpillar → winged insect [keep].   gale 2: hawk — vary the POSE per stage (perched → hopping with half-open wings → full flight, wings spread).
  gale 3: finned sky-serpent, limbless [keep].   gale 4x: four-winged feathered serpent-bird hovering, long streamer tails, no visible legs.
- star 1: gecko → crested biped runner [keep]; 1c: tall, long-tailed, crowned.   star 2 (2a,2b,2c): floating: star-tadpole → narwhal calf → constellation whale [2c done].
  star 3 (3a,3b): JELLYFISH-like drifter: bell with a few tentacles → tall veiled medusa with a starry mantle, no legs (replaces the floppy-eared quadruped).
  star 4x: great moth — make it grander: bigger layered wings, crown, thicker body, the final boss of the game.
If your species are marked [keep], keep the animal and work on growth and cleanliness. Otherwise rebuild to the allocated plan.

## Render load (IMPORTANT — shared login node)
Rendering is software WebGL and CPU-heavy; 30+ renders at once overloaded the machine. `render.mjs` now queues itself (max 5 renders
at a time across all agents) and previews are 420 px without supersampling — expect to wait in the queue. Rules: render ONE model
at a time, never in parallel or in background loops; think and edit several things between renders instead of re-rendering after
every small tweak; do not run `sheet.mjs` more than once per few minutes. The renderer also changed again: lines are now uniform-width
outlines (silhouette + where one part overlaps another), shading is two flat tones by light direction only.

## Idle animation (part groups)

Every creature has a looping idle motion, rendered as 8 frames over one cycle. A model declares it like this
(see `m_tide_1a.js` for a finished example):

- Tag parts with a group: `{ g: 'tail', a: [...], ... }`. Paint decals that sit on a moving part (eyes on the head,
  stripes on a wing) MUST carry the same tag, or they stay behind while the part moves.
- Declare the groups on the model: `anim: { tail: { piv: [x, y, z], ax: 'y', amp: 0.3, ph: 0.6, f: 1, up: 'body' } }`.
  The group turns about pivot `piv` around world axis `ax` ('x' | 'y' | 'z') by `amp * sin(2π·f·phase + ph) + bias` radians.
  `f` must be an integer (1 or 2) so the cycle loops. `up` names a parent group: the part turns with its own group
  first, then with the parent (tail tip on tail base, ears on head, forearm on upper arm).
- Mirrored parts (`m: 1`): the copy uses the mirrored pivot and the opposite turn for x/y axes, so wings flap together
  and tails stay symmetric. `alt: 1` puts the copy half a cycle later (alternating legs, antennae, fins).
- Axes, with forward = -x, up = y, z towards the viewer: 'z' nods/bows in the side view (head nod, tail up-down, leg
  swing); 'y' swings sideways (tail wag, head turn); 'x' rolls (wing flap for wings that extend along z, body rock).

What a good idle looks like:
- 3–6 groups. Always something large enough to read at 100 px: a tail wag, wing flap, head bob, ear/antenna flick,
  claw open-close, fin wave, floating shards orbiting, flame flicker (flame parts rocking with f: 2).
- Feet that stand on the ground do not move. Bodies of ground creatures stay put (the game adds a slight breath).
- Fliers and floaters: wings/fins/tentacles move clearly (amp 0.25–0.5); the game adds the hover.
- Keep amplitudes moderate so smooth-blended joints do not tear: head 0.05–0.10, tail 0.2–0.4 (tip more than base,
  with a phase lag of about -0.6 for a whip), ears 0.1–0.2, wings 0.25–0.5, heavy limbs ≤ 0.08.
- Put the pivot at the joint where the part meets the body, and check both extremes for gaps or parts poking through.

Preview two extremes (each ≈10 s, one at a time):
`PHASE=0.25 BG=1 node model3d/render.mjs <id> model3d/out/<id>_a.png` and the same with `PHASE=0.75` → `<id>_b.png`.
`PHASE=0` must still look like the approved still pose (use `bias` only when really needed).

## Attack clips (one-shot)

Besides `anim` (idle loop) a model declares two one-shot clips with the same group mechanism:
- `atk: {...}` — a physical strike with the creature's own weapon: tail lash, claw swipe, bite, horn thrust, wing buffet,
  pounce, stinger jab, body slam.
- `cast: {...}` — the pose for ranged / special moves: head thrown up with open jaws, wings spread, crest or horns
  tipped forward, tail raised, tentacles flared, floating pieces flung forward.
Each entry is `{ piv, ax, amp, d, up }`. Attack groups wind back by 0.38·amp, strike at 44.5%, then rebound slightly. Cast groups
open sooner and hold from 46% to 58%. Optional `wind` and `rebound` override those fractions of amplitude (use zero
for a jaw that only opens). `basis` is a fixed rotation for a paired change of axes, as on gale_4x. So the SIGN of `amp` decides the direction of the
strike (positive = the direction the snap goes; the wind-up goes the other way). `d` (0..0.3) delays a group, e.g. a
tail tip after its base, or the head after the body. Clips reuse the `g` tags of the idle animation; add tags for parts
that only move in a clip (a jaw, a whole upper body via a 'torso' group with head/arms chained to it by `up`).
Amplitudes are larger than idle (0.3–0.9) — the strike must read at 100 px — but joints must not tear.
The enemy stands to the creature's front (-x). The game adds a forward lunge of the whole sprite for `atk`.

Delays compress each local timeline so every joint settles at phase 1. The build uses eight idle frames and ten
nonuniform samples per action. Keep CLIP_PHASES in client.js and the lookup in js/art_sprites.js together. Optional
`pad` adds camera margin in model units to every frame of a rebuilt strip. The manifest includes this in span.

Preview the wind-up and the strike (one at a time):
`CLIP=atk PHASE=0.25 BG=1 node model3d/render.mjs <id> model3d/out/atk_<id>_a.png`, the same with `PHASE=0.48` → `_b.png`;
`CLIP=cast PHASE=0.48 BG=1 node model3d/render.mjs <id> model3d/out/cast_<id>.png`.
