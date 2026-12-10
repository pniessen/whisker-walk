# Bamboo Mist: a misty bamboo grove of boardwalks, a stream and a tea hut (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-bamboo-mist`, ladder L8 d. Docs and three flat pictures only: nothing in `src/`, `features/`, `scripts/` or `test/` changes.
Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. The place is our own invention: no real named grove, temple, hut or brand.

Tags: **[E]** read in code, a doc or a brief this session (file:line named), **(est.)** my estimate, not measured, **[J]** my judgment.
Pictures: `tools/verify/bamboo-mist/{layout,boardwalk-dusk,tea-hut}.html`, drawn to `.png` beside them with `scripts/record-page.mjs` and the headless browser
(the `.html` pages are tracked, like `tools/verify/andean-mockups/andean-mockups.html`; the `.png` files are gitignored, `.gitignore:76`). They are flat 2D paintings of layout, mood and sizes, not the game's renderer or final art.

## 0. Should we build it? Verdict: **build with changes**, and only after the Kyoto-side questions are settled

**Check first, as the brief asked** [E, 2026-12-10]:
- `grep -rli bamboo docs/superpowers/specs` finds `2026-12-09-hill-path-design.md` and `2026-12-09-den-style-packs-design.md` only. The den one is a den prop. **Hill Path has a bamboo grove and a tea house**
  (`hill-path-design.md:42,44,54`: "One instanced stalk ... about 300 stalks, 1 draw", a visible grove beside the path and a hidden one for a search job).
- `ls ~/tripq-laptop/briefs | grep world-plan` lists `world-plan-kyoto-garden.md`, and **its brief already includes a bamboo grove and a tea house with a veranda**
  (line 3: "a koi pond with stepping stones, a bamboo grove, a stone lantern path, a tea house with a veranda, moss and a raked-sand corner").
- So bamboo and a tea house are *not* new to the ladder. **This design therefore moves its centre of gravity off "bamboo" and "tea house" and onto what neither neighbour has:
  a boardwalk over wet ground, a fog you can feel (short sight lines, soft sound), and the silent wind-chimes story.** The grove is the setting, the boardwalk is the place, the chimes are the reason.

Reasons, in one read:

1. **A different mood.** Every world so far is bright. Kyoto Garden is a *tended, walled* garden (stone, water, sand). Hill Path is a *climb* with a gate. The Great Wall and the Andean terraces are *big, high and sunlit*. Bamboo Mist is **low, wet, cool, green and quiet**, with a visible edge only 25-35 m away (est.). It is the game's one place where you cannot see far, and that is the point.
2. **It is a cheap world.** Almost all of it is one instanced stalk, flat planks over water (the water code already knows "decks", section 4) and a fog look the Jungle already sets. No ride, no climb, no new movement state.
3. **A story with no enemy and no goal arrows.** Three lost chimes, three hooks, one tune. Smaller than the other worlds' arcs on purpose.

**The changes** (what this verdict cuts from the brief's wish list, and why):
- **One bamboo kit, built once.** Hill Path and the Temple Garden both want stalks. Whichever world is built first writes `src/world/bamboo.js` (an instanced stalk plus leaf cards); the others import it. If Bamboo Mist is first, the kit is its slice 1 and the others inherit it.
- **No temple parts anywhere**: no gate, lantern, shrine, koi, raked sand, tea ceremony or sacred music. The tea hut is a plain stilt hut with a basket on its veranda (picture `tea-hut.png`). This keeps clear of the cultural-care rules Hill Path wrote down (`hill-path-design.md:20`, R6: "No sacred music or prayer sound ... No chanting, no gong, no 'temple bell' tone") and leaves that ground to the Temple Garden.
- **No people.** The hut has no keeper; the tabby is the "keeper". (The Tulip Polder and Venice designs use the same animals-only rule.)
- **No ride, no climb, no jump chain.**

**Do not build if ...** (any one):
1. the owner has not read the "OWNER READ REQUIRED" block at the end and answered D1-D4;
2. the Temple Garden and Hill Path are both built or about to be and the owner thinks "bamboo plus tea hut plus quiet" is already covered by them (D1: then this world is a re-dress of one of them, not a new world);
3. the world generator (PR #560, section 9) is not merged, or a Hollow slice 1 shows a new world still costs more than a few days;
4. Harvest Hollow, the Tulip Polder, the Fjord and the other queued worlds (`whisker-walk-world-ladder.md`: order after Hollow) would be pushed back for it: this is the cheapest and the lowest-urgency of them [J];
5. slice 1's frame reading on the owner's rig shows the fog look and the stalk bucket cost the iPad 7 more than the Jungle does (section 7.3).

**When to say no instead.** If the owner wants "calm and green" at the lowest cost, a *fog look and a stilt hut* added to the Temple Garden's grove (one more corner there) gives most of the mood for about a third of the work. That loses the boardwalk-over-water walk and the chimes story.
Effort: **about 11 builder-days (est.), S-M**, in three slices (section 11).

## 1. What it is, in one paragraph

A grove of tall green bamboo in cool fog, always a hushed, grey-green early evening. Wooden **boardwalks** wind through it over wet ground and a slow stream, with low rope rails and small planked bridges.
A heron stands on a post at a bend; frogs sit on the lily pads of a quiet pond; a little **tea hut** on stilts at the far end has an open veranda, and on it a **tabby cat sleeps in a basket**.
There are three empty posts with hooks along the walk. The wind used to make music here; the hanging chimes have gone silent because they are gone. The cat finds three, one by the stream, one by the heron and one in the tabby's basket, and hangs them. Then the wind plays.

## 2. How it differs from the nearest places (and is not a copy)

| | Temple Garden (queued) | Hill Path (designed) | Great Wall / Andean terraces (designed) | The Jungle Lodge (built) | **Bamboo Mist** |
|---|---|---|---|---|---|
| Source | `briefs/world-plan-kyoto-garden.md:3` [E] | `2026-12-09-hill-path-design.md:42-60` [E] | `2026-12-09-great-wall-design.md`, `2026-12-09-andean-terraces-design.md` [E] | `src/world/jungle.js:1-8` [E] | this doc |
| What it is | a **walled, tended** garden: koi, stepping stones, stone lanterns, raked sand | a **climb** (24 m up) with a gate, a bell pull and a hidden grove | high, sunlit, big views | a loud, warm rainforest, 88 x 76 m, rain and a rainbow | a **low, foggy boardwalk walk** through a grove |
| Ground | paving, stone, sand | a switchback path | stairs, terraces | river bed and log bridge | **planks over wet ground and a stream** |
| Weather and light | clear | pale green-grey sky | clear, high sun | warm mist, a rain shower on a repeating schedule | **fixed cool fog**, no rain, no schedule |
| Sound | water, raked-sand scratch (est.) | wind in bamboo, one plain wooden bell | wind, footsteps | birds, rain, river | **very low**: soft wind, planks, frogs, the chimes |
| Animals | koi | none named | none named | sloth, chicks | **heron, frogs, a sleeping tabby** |
| Story | not yet drawn | the gate and the bell | per design | Mossy, Rain Supper | **three silent chimes, hung one a day** |

**Honest overlaps, and the answer:**
- *Bamboo (Temple Garden, Hill Path).* Shared kit (section 0). The difference is use: theirs is a feature of a garden or a path; here it is the walls of the whole place and the fog hides where it ends.
- *Tea house / hut.* Hill Path has a tea house as its start; the Temple Garden has one with a veranda. Ours is a hut over water with a cat in it; nothing is served and no ritual is shown. If both others are built, **cut the hut to a bench-and-basket shelter** (D3).
- *Mist (Jungle).* The Jungle already has "soft green mist" (`jungle.js:4`) and its own fog look (`jungle.js:29`). Reuse that, do not rebuild it (section 4). The Jungle is *warm and loud*; here the fog is cool and the sound is low.
- *Water (Gorge, Docks).* A stream with a deck over it is the Gorge's stepping stones in another shape (`gorge.js:97-105`); the deck kind is already there (section 4).

## 3. The place (picture: `layout.png`)

### 3.1 Size and layout

North up (north is -z, east is +x, the Farm's convention, `farm.js:22` as quoted in `2026-12-10-tulip-polder-design.md:78`). **Walkable box 84 x 66 m (est.)**, x -42..42, z -33..33. For scale: the Jungle is 88 x 76 m (`jungle.js:2`) [E]; this is a little smaller, because the fog makes it feel bigger.

| Thing | Where (x, z) (est.) | Size | Notes |
|---|---|---|---|
| **Spawn** | (-34, 26), SW, at the boardwalk's foot | | arrival signpost (the generator places it) |
| **The stream** | enters at the west edge near z 5, bends east, leaves at the east edge near z 2 | 3 m wide, 0.5 m deep (wade); a lily-pad pond (r 6 m) in the SE | one water record (section 4) |
| **Main boardwalk loop** | spawn, north to the stream crossing, north-east to the fog bank, east, south to the pond and hut, back along the south | **about 250 m** of 1.2 m planks, 0.35 m above the ground | the whole place's spine; low rope rails (cosmetic) |
| **Spur to the lookout** | north off the loop at about (-14, -7), 24 m long | 1.2 m planks, ends in a 3 x 3 m platform | where the heron stands off, the quiet spot |
| **Hut boardwalk** | south-east, off the loop, 18 m | | leads to the hut |
| **1. Stream crossing and heron post** | (-14, 3) | a 6 m plank bridge on posts; the heron post 3 m upstream | stop 1 |
| **2. The grove lookout** | (-4, -24) | platform at the spur's end | stop 2 |
| **3. The fog bank** | (+14, -14) | a thick fog patch, pad of boards | stop 3; the far bamboo is hidden here |
| **4. The tea hut and the pond** | hut (+22, +26), 5 x 3.5 m deck on stilts, 3 x 2.5 m room; pond (+14, +17) | picture `tea-hut.png` | stop 4: the basket is on the veranda |
| **Chime posts A, B, C** | A (-3, -23), B (+13, +2), C (-38, 17) | a 2.4 m post with a hook | one near each of the three finds; hung in any order |
| **Edge** | all four sides | a bamboo wall, dense, 12 m tall (est.), merged | the fog is the horizon; never a visible wall |

**Path-length budget:** the loop is about 250 m and the two spurs about 70 m, so **about 320 m of boardwalk (est.)**. At a trot (about 1.25 m/s, the Polder's figure, `tulip-polder-design.md:105`) one lap is about **3.5 min**; the four stops are 60-90 m apart, so none is more than a minute from the next [J]. There are no dead ends longer than the 24 m spur and no stairs.
**Free ground:** the cat may walk off the boards into the grass, but the planks are always the clear path (wet ground is wadeable, never deep; nothing can strand her).

### 3.2 How the boardwalk is held up by the existing code

A deck over water is a thing the game already has: water footprints carry `decks` (`/** @typedef {RectDeck | StripDeck} Deck */`, `src/world/water.js:63-64`); `onDeck` (`water.js:118`) says whether a point is on one; and a **strip deck** (a diagonal bridge as one deck, `water.js:62-63`) exists so a bent board is not a staircase of rects. The boardwalk is a **list of strip decks** over a rect-shaped wet footprint, the same record the Gorge's stream uses with its stepping-stone deck (`src/world/gorge.js:97-105`). The planks you *see* are one merged mesh; the decks are the *rule* that keeps her dry and the camera calm.

### 3.3 How the far edge is hidden

- A **bamboo wall** ring of dense stalks at the box edge, 12 m (est.), in one instanced bucket (section 7).
- **Fog**: a short fog look. The default fog is `fogNear/fogFar` in `src/weather.js:99,149` [E]; the Jungle passes its own pair (`jungle.js:29`). Bamboo Mist sets **`fogNear` about 8 m and `fogFar` about 38 m (est.)**, inside the 84 x 66 box, so the wall dissolves before she can see it end.
- **A painted far layer is not needed**: nothing is visible beyond 38 m.
- The stream enters and leaves under the bamboo wall; a reed bank hides the ends.

### 3.4 How a short-sighted place stays interesting

1. **Things appear out of the fog**: the heron at 10 m, a chime at 12 m, the hut's glow at 20 m. The first thing a child sees from the spawn is the *boards going into white*.
2. **Three heights**: the plank level (0.35 m), the 1.2 m rail, the 12 m bamboo that vanishes upward.
3. **Stops with a reason**: four, each with an animal or a chime post.
4. **Low sound as the guide**: you hear the stream before you see the bridge; the chimes get *quieter* when you leave a post (section 4.1).

## 4. What the cat does there, and what is reused

| Verb | Where | Kit (file:line) |
|---|---|---|
| Walk the boards | the whole loop | plain walking, no new state |
| Wade, swim a little | the stream and pond (0.5 m, shallow) | existing wading; `shallow` on the water record (`water.js:63`) |
| Cross the plank bridge | stop 1 | strip decks (`water.js:62-64,118`) |
| Sit and look | the lookout, the hut veranda | existing rest |
| **Hang a chime** | the three posts | **press beside a thing** (the action button, the way the Hill Path's bell pull is planned, `hill-path-design.md:44`); a Twinkle on the hook, the chime a held item |
| **Be still** | the lookout | J1 (section 6) |

**Reused shared builders:**
- **Water and decks**: `createWater` (`src/render/water.js:974`) builds the water plane; `onDeck` / `shorePieces` (`src/world/water.js:118,288`) are the deck and shore rules. The Gorge (`gorge.js:1812`) and the Docks (`docks.js:4`) already call `createWater`.
- **Fog look and mist**: `weather.js:99,149` (the default look and `new THREE.Fog`); the Jungle's `fogNear/fogFar` pair and its soft green mist (`jungle.js:4,29`) for the cool-fog preset and reduced-motion behaviour ("reduced motion stands the mist still", `jungle.js:8`).
- **The heron**: the Lighthouse already has a grey heron that wades and dips its head, shown on one walk in three by a walk-seeded roll (`src/world/lighthousedetail17.js:4,17,22`, `heronEvery: 3`) [E]. Bamboo Mist's heron is the *same rig and idle* standing on a post instead of wading; slice 2 reads that file before drawing anything new.
- **Frogs**: the critter system already has a `frog` type that sits and, when bolting, hops (`src/crittermove.js:111,115,168`) [E], and the Jungle's frogs on their pads "sing a quiet" call (`junglebeauty13.js:11`). Pond frogs sit and, when she comes near, hop to the next pad: nothing new.
- **The basket**: `logBasket` and `toyBasket` are wicker builders already in the builder (`src/world/builder.js:22`, `den.js:313`) [E]. The basket is a `logBasket` look on the hut's veranda.
- **A sleeping cat**: the game's own cat rig lying down. The tabby is a **resident cat** (a rig the way the Treehouse's cats are, `src/world/treehousecats.js`), asleep; slice 2 checks which sleeping pose exists and **builds none if there is none** (a curled loaf is the cheapest, `docs/superpowers/specs/2026-12-10-tulip-polder-design.md` uses the same "check the pose" rule).
- **A path of any ride**: **none**. `src/world/pathride.js:19` stays untouched.
- **Chime sound**: `chime()` is already one of the one-shot sounds (`src/audiosounds.js:28`) [E]; a bamboo chime note is that call with a hollow, soft, short tone (a "tock-ring", **not a bell or gong**: `hill-path-design.md:20`, R6). **Reduced motion** stills the chime sway, never the sound.
- **Wind**: the Snowville wind-swell (`src/world/snowvillesound.js:10,43`) is the pattern for a hush of filtered noise that swells and falls; the grove's wind is the same shape, quieter.
- **A golden "stand still" moment**: `fairvista.js:11` ("stand still 3 s and sparkles rise ... a soft chime ... once per spot per visit, an invitation to take a photo") is the pattern J1 follows.

### 4.1 Sound ("low sound" as a design rule)

Six sounds, all quiet and all **under the footsteps' loudness (est.)**: stream hush (louder near the stream, none at the spur's end), planks (a soft tock per step on boards, a dull one on grass), wind in bamboo (a slow swell, one gust per 20-30 s, seeded by the walk), frogs (one or two near the pond), the heron (silence, then a rare dry croak, never when she is close), and the chimes (the only musical sound; each hung chime adds a note; with all three, a slow three-note figure on each gust). **No music track in the place**; the game's music setting is left alone (`src/musicthemes.js` is not touched). Volume is the bare minimum: the sounds are the game's own synth calls (`audiosounds.js`), nothing is a recording.

## 5. The arc: "The Quiet Chimes" (three stages, one a day)

**No named person.** The cast is the animals: the heron (unnamed), the frogs (unnamed) and **the hut's tabby** (a resident cat, unnamed, asleep). She has no lines; she wakes in stage 3 and stretches. A name is an owner decision (D4); any name must be checked against `src/clanwords.js` and `src/offclanwords.js` for a clash first (my first picks, "Mallow" and "Kettle", already appear in `src`, 2026-12-10).

**One line.** The grove's wind-chimes have gone silent because the three chimes have gone. The cat finds one by the stream, one by the heron, one in the tabby's basket, and hangs them on the three posts. Then the wind plays.

Cues use the cue language exactly (`2026-12-08-cue-language-design.md`, "How much help": stories get the **camera beat** on each step, the **head turn** after 10 s, the **Pillar** after 20 s or when she asks (meow), the **Map pin** while a step is open, a **Twinkle** on a thing to take or use, a **Celebration**, never gold stars, when a step is done) [E, as quoted in `tulip-polder-design.md:186-190`]. There is no speaker to ring a Call from, so **no Call rings**. Nothing here invents a new mark. Meow stays "asking for help".

| Stage | What she does (child-sized steps) | Cues |
|---|---|---|
| **1. By the Stream** | (a) Walk to the bridge. (b) A chime lies half in the reeds with a frog on it; step close and the frog hops to a pad. (c) Take the chime (Twinkle). (d) Carry it to post A (it is the nearest empty post) and hang it: **a soft first note**, the first gust brings a little sway. | camera beat on the bridge, then the reeds; Twinkle on the chime, then on the hook; Pillar on the reeds after 20 s, then on post A; Map pin on the bridge |
| **2. The Heron's Post** | (a) Go to the heron post. The heron lifts and glides to the pond (never startled into a scare: it walks off, it does not flee). (b) A chime hangs from the post's top: take it. (c) Hang it on post B. **Two notes now**, in a pair. | camera beat on the heron, then the post; Twinkle on the chime; Pillar on the post after 20 s; Map pin on the post |
| **3. The Basket** | (a) Walk to the hut. (b) The tabby sleeps on the third chime in her basket: sit by the basket. She stirs, stretches, steps out and curls on the veranda rail. (c) Take the chime. (d) Hang it on post C by the spawn. **All three:** the wind picks up, the chimes play the three-note figure, the heron comes back to its post, frogs sing and the tabby purrs. | camera beat on the basket, then the tabby; Twinkle on the chime; Celebration as the third chime sounds; Pillar on the basket after 20 s |

**Rules kept** [E, from the sibling designs]: one stage a day; nothing fails (a chime left carried, a frog scared, leaving the place: the step just waits; the chime held by the cat returns to its find spot when she leaves the place); the tabby is never woken harshly or "scared" (she stretches); no toast from the arc; words in both word sets (`src/clanwords.js`, `src/offclanwords.js`), no series words; no player text into HTML.

**After the story** the chimes stay hung and play on every later walk, with the heron back on its post and the tabby asleep on the veranda rail; the optional job opens (jobs wait for the story, `STORY_DONE_STEP` in `src/jobs/jobflag.js`, per `docs/new-world.md` "What this test does not check") [E].

## 6. Place job (one, optional)

The review found the game's job shapes worn thin: carry the small thing, follow the small animal, lead the little one home (`great-outdoors-adversarial-review.md` section 2) [E]. So no carry, no follow, no lead.

- **J1 "Be still" (`bamboo-still`)**: on the lookout platform, stand still for 6 s. The fog thins a little, the heron wades closer, a frog sings, and the chimes ring once for the walk: a photo moment (the `fairvista.js:11` "golden moment" pattern). Five stills on one walk, at the five spots (the lookout, the bridge, the fog bank, the pond, the hut), make the job's moment. A step is only a spot she reaches; a missed spot waits. **The verb is calm**, which no other job in the game asks of her. New: a pure "still for 6 s" counter, tested alone. Cut first if the budget bites; the world works without it.

Job words and the job recipe key follow `docs/new-world.md` (`JOBS_KEY`, `STORY_DONE_STEP`).

## 7. Budget: triangles, meshes, draws

The rule is VISUAL-PASS section 0: **meshes (draws) are the scarce resource, triangles are nearly free** (`docs/VISUAL-PASS.md:33`; `test/budget.test.js` header: "tight on meshes, looser on casters, loose on triangles") [E, quoted in `tulip-polder-design.md:229`].
The numbers are **est.** until slice 1 measures them and sets the row at measured +12%, the Farm's and the Market's ruling (`area-budgets.json`) [E].

### 7.1 The bamboo (many small things)

About **1,100 stalks (est.)** over 84 x 66 m with the dense wall at the edge. A stalk is a 5-sided tapering tube of about 10 triangles with node rings (a few extra), **about 12 triangles each**, plus crossed leaf cards at the tops.
**One `InstancedMesh`** for the stalks (one instanced geometry counts as one mesh in the budget file, `area-budgets.json` moon note) and **one merged non-casting mesh** for the leaf cards. Stalks beyond the fog's far plane are skipped (fog hides them, so draw them as nothing): the dense ring is the near edge.

### 7.2 The whole place

| Thing | Triangles | Meshes | Casters | Notes |
|---|---|---|---|---|
| Ground (wet ground, stream bed, pond bed, mud) | 6,000 | 1 | 0 | one vertex-coloured heightfield |
| Water (stream, pond) | 200 | 2 | 0 | `createWater` (`src/render/water.js:974`) |
| Boardwalk planks, rails, posts, 2 plank bridges, lookout, pads | 5,500 | 1 | 1 | one merged paint bucket |
| Tea hut (stilts, deck, walls, thatch, door, basket, hanging eave chime) | 2,800 | (paint bucket) | | merged into the same bucket |
| Chime posts A, B, C and three chime sets (the posts; the tubes sway) | 600 | 1 | 0 | the chime tubes as one small noCast mesh so they can sway |
| Bamboo stalks (instanced) | 12 (13,200 drawn) | 1 | 1 | one geometry; the wall and the groves |
| Leaf cards | 3,000 | 1 | 0 | noCast |
| Reeds, lily pads, ferns, moss clumps | 3,500 | 1 | 0 | noCast detail bucket |
| **Built place** | **about 21,600** (34,800 drawn) | **9** | **3** | |

**Life** (the walk's, counted separately as the other places count theirs, `test/lifebudget.test.js` for Snowville) [E]: the heron (the Lighthouse's, `lighthousedetail17.js`) about 400 triangles; **up to 6 frogs** (small, about 80 each); **the tabby** about 450 triangles (the villagers' pattern, dune design section 6); the mist wisps and fog patches are points, not meshes (the Jungle's mist, `jungle.js:4`). About 1,500 triangles and 3-5 meshes of life (est.).

**Proposed row in `test/fixtures/area-budgets.json`** (a new row; no existing row raised): **meshes 12, casters 4, triangles 28,000** (est.), until slice 1 measures. For scale: Snowville 6 / 3 / 47,400, the Jungle 9 / 4 / 55,900 (`area-budgets.json:156-163`) [E]. Draws before life: about 9 main pass, 3 shadow pass (est.).
**Triangle caps**: `docs/beauty-backlog.md` is the beauty-pass backlog and holds the "STD block" (a draw-call cap; "0 new meshes, max +1 noCast mesh") the later beauty passes follow [E]. Bamboo Mist starts well under the Jungle, so a later beauty pass has room.

### 7.3 The iPad 7

The iPad 7 is graphics-bound (cpu about 7.5 ms of a 40 ms frame in the Gorge, `world-pack-ideas.md:23` as quoted in `tulip-polder-design.md:278`) [E]. This place is kind to it in one way (a **38 m far plane**, so the GPU draws little far geometry and there is almost no overdraw beyond the fog) and risky in another: **a fog look hides stalks in the shader but not in the vertex stage**, so the instanced stalks are *culled by distance* at the cull step, not just faded. Slice 1 ends with a frame-time reading on the owner's rig before life is built (the savanna design's rule, section 5a item 4) [E]. On the bare rung the leaf cards are dropped and the stalk count halves.

## 8. Start-up and size

- **Start-up growth: about 0 (est. under 0.2 kB).** The world is a lazy chunk plus a stage: a loader line in `src/world/areas.js` (`areas.js:1-20` lists the steps), a switch line in `src/devworlds.js`, a `STAGED_AREAS` row (`scripts/buildjson.mjs:118`) [E, the generator's shape on PR #560]. The recorded start-up figure is **625.93 kB, slack 0.5** (`test/fixtures/startup-kb.json`) [E]; the 720 kB ceiling is not touched. `npm run headroom` decides.
- **Area chunk**: about 30-40 kB gz (est.), under the 110 kB area ceiling (`AREA_GZIP_CEILING_KB`, `scripts/buildjson.mjs:54`) [E]. The generator gives every new world a stage row with `stageCeiling: 65, totalCeiling: 150`; the hut, the life and the story go into the stage.
- **The shared bamboo kit** is one file in the area's chunk, not in start-up. If Hill Path and the Temple Garden also use it, it moves to a shared lazy chunk when the second world lands (a one-line change then, not now).

## 9. Manifest, editions and switch (drafted; this PR adds none)

**Id `bamboo`**, switch **`?bamboo=1`** (the generator's: 3-20 lowercase letters, a dev switch in `src/devworlds.js`).
**The generator** (`scripts/newworld.mjs`) is not on `main`: it is **PR #560, still open** (title "New world: Harvest Hollow, slice 1 ... and the world generator", checked 2026-12-10 with `gh pr view 560`). This design assumes it lands first; if not, slice 1 follows `docs/new-world.md` by hand ("Steps", "The row", "The hand tables the test checks").

**Slice 1, as the generator writes it** (`features/worlds.json`):

```json
{
  "budget": "staged", "flag": null, "gate": null, "id": "bamboo", "jobs": null, "map": null,
  "modules": ["src/world/bamboo.js"], "nameKey": null, "region": null,
  "storyPlace": false, "storyRecord": null, "walksKey": null
}
```

**At release (slice 3)**: `jobs` `"src/jobs/places/bamboo.js"` (only if J1 is built, else null), `map` `{ "node": "bamboo", "table": "GATE_PLACES" }` [J: a hidden, quiet place sits better behind a teleport gate than on a road; D2], `nameKey` `"CATALOG.areas.bamboo.name"`, `region` (a region from `src/regions.js`; the quiet-nature one with the Jungle and the Gorge [J, verify]), `storyPlace` true, `storyRecord` `"bamboo"`, `walksKey` `"bamboo"`. Then every hand table in `docs/new-world.md` "The hand tables the test checks" (`AREA_LOADERS`, `CATALOG.areas`, `defaultState().walks`, `STORY_PLACE_IDS`, `PLACE_STORIES`, `REGIONS`, `LAYOUT`, `ICON`, `JOB_PLACES`, `PLACE_LOADERS`, the place pictures).

**`features/editions.json`, slice 1** (the generator's line shape):

```json
{"id":"world-bamboo","kind":"feature","desc":"Bamboo Mist (the misty boardwalk world, slice 1: the place only)","switches":["?bamboo"],"default":"off; ?bamboo=1 starts a solo walk there (a dev switch, not in the menu)","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not built"}
```

**Slice 2** adds nothing to editions (the life is part of the same `?bamboo` flag). **At release (slice 3)** it becomes a place line in the shape of `place-snowville` and `place-jungle` (`features/editions.json:18-19`) [E]:
`{"id":"place-bamboo","kind":"place","desc":"Bamboo Mist (the quiet chimes, the boardwalk, the heron, the tea hut)","area":"bamboo","switches":["?bamboo"],"default":"off until the owner has seen the pictures; then on","status":{...,"swift":"missing"},"note":"swift: not started"}`.

## 10. Save keys

- **Slices 1 and 2: none.** The generator adds "no catalog row, no map place, no gate, no walks key, no save change" (its header).
- **Slice 3, which follows the world save step the owner has approved in principle (HQ ruling, 2026-12-09/10; this PR builds nothing)**: the **new area id** (`walks.bamboo` in `defaultState().walks`, `src/progsanitize.js`; without it "the walk count becomes NaN for good", `docs/new-world.md`), the **story record** (`'bamboo'` in `STORY_PLACE_IDS`, `src/placestory/save.js:22`) [E], and the **walk key** (`walksKey: "bamboo"`, the same `walks.bamboo`). All three ride the **single world save step** that adds the new world ids together; this world joins the list, it does not start a second format number. Its `docs/save-format.md` entry and the save-keys fixture follow the approved pattern (the previous entry byte-for-byte plus the new keys, CLAUDE.md). **Do not build it from this PR.**
- **Not planned, and each would be "save change: the owner's yes"**: a keepsake (a bamboo chime to wear or put in the den: catalogue ids an older build would not know), a saved still-count for J1, anything that remembers which chime was hung when (the arc's progress rides the story record).
- `test/fixtures/flat-trace.*.json` stay byte-identical: nothing here touches flat-ground physics.

## 11. Slice plan (lane L8 d): layout, then life, then story; one job each, behind `?bamboo=1`

Built from the world generator once PR #560 merges: `node scripts/newworld.mjs --id bamboo --name "Bamboo Mist"`. New area tests go in `test/bamboo.contract.test.js` (the generator creates it; CLAUDE.md: new rows go in the area's contract test) [E].

| Slice | Switch | Editions line | What | Size (est.) | Ends with | Owner |
|---|---|---|---|---|---|---|
| **1. Layout** | `?bamboo=1` | `world-bamboo` (section 9) | Generator run; `bambooplan.js` (every number above); ground, stream, pond; boardwalk strip decks, bridge, lookout, hut shell; the bamboo kit; fog look; chime posts (empty). Tests: a never-stuck flood on a 1 m grid (every walkable point reaches the spawn; each stop and the hut are reachable from the boards); every deck is within 3 m of a wade-out; the budget row. | 4 days | a picture sheet (spawn, the bridge, the hut, the phone view) and an iPad 7 frame reading | no |
| **2. Life** | `?bamboo=1` | none new | Heron, frogs, the sleeping tabby and her basket; the sound set (section 4.1); fog patches and the mist wisps; the chime meshes and their sway; (J1 only if the measured budget is well under the row). Tests: the heron never ends mid-air, frogs hop only on pads, the tabby's pose is idle on a free spot; the chime tone never exceeds the quiet ceiling; the bare rung. | 4 days | picture sheet incl. the bare rung and a fog/no-fog pair | no |
| **3. Story** | `?bamboo=1` (then release) | `place-bamboo` | The three stages with their cues, words in both sets, the catalog row, map (gate), region, `walks.bamboo`, the story record, the story card, the release editions line. Tests: the arc walked end to end in fake time from any start; word-set parity and the banned-word scan; the three chimes hang in any order. | 3 days | final picture sheet and phone check | the save keys follow the approved world save step; it merges after HQ's review (CLAUDE.md). Turning the switch on for everyone waits for the owner's pictures |

Total **about 11 builder-days (est.)**.

## 12. Attacks on this design, with answers

1. **"Bamboo and a tea house are already in Hill Path and the Temple Garden."** [E] True; it is why the centre of gravity moved (section 0). What is new here is the boardwalk-over-water walk, the fog as horizon and the chimes. If the owner builds both of the others first, this is the cheaper re-dress option in section 0's "say no" paragraph. Ask in D1.
2. **"A place with no far view is an empty box."** [J] The fog is the design, but an empty fog is empty. Slice 1's pictures must show something at 10 m, 20 m and 30 m from every board. If they do not, add a stop before adding props.
3. **"A story about silence in a quiet place."** [J] The sound is the reward: the place is *quiet* so that the first note matters. All three notes together is the only musical moment in the game's quietest world.
4. **"Chimes are a religious object."** Plain bamboo and wooden tubes, hung from posts; no bell, gong, prayer flag, shrine or chant; no costume; no people. The notes are a soft, hollow "tock-ring" (R6 above).
5. **"A fog look will cost frames."** Fog is shader work on the pixels that exist; the cost to watch is the stalk count, handled by distance culling and the rung (section 7.3).
6. **"A sleeping cat is the Treehouse's, or the Old House's."** She is a resident, asleep, and the only thing she does is stretch. She asks for nothing. If slice 2 finds no sleeping pose, she sits instead.
7. **"Did you verify?"** Read this session: the Tulip Polder design (all), `docs/new-world.md`, the Hill Path design (rows quoted), the Temple Garden and this job's briefs, `src/world/water.js:60-135`, `src/world/pathride.js:1-25`, `src/world/areas.js:1-40`, `scripts/buildjson.mjs` (the staged rows), `features/editions.json` (the lines named), `src/world/jungle.js` (the header), `lighthousedetail17.js` (the heron's header). **Not verified:** whether the game has a sleeping-cat pose; whether the Lighthouse heron can stand on a post; whether the fog presets cut stalk cost on the iPad 7; the region a quiet place would join; the real triangle counts (all est.); whether PR #560 will merge as it stands.

## 13. Decisions for the owner

- **D1.** Build it at all, given Hill Path and the Temple Garden both have a bamboo grove and a tea house? Default: **yes, later in the ladder** (about 11 days), after the Temple Garden's design is read, so one bamboo kit serves all three.
- **D2.** The way in: a teleport gate (recommended: a hidden place) or a road from the Jungle or the Gorge.
- **D3.** The tea hut: keep (recommended unless Hill Path's tea house and the Temple Garden's both land), or cut to a shelter with a bench and the basket.
- **D4.** The tabby's name (or none, recommended: the "hut's tabby" needs none) and whether any keepsake is wanted (each is a save change needing his yes).
- **D5.** J1 "Be still": in, or cut (recommended: cut unless slice 2 measures room).
- **D6.** The fixed light: a grey-green dusk (the pictures) or a morning mist.

## OWNER READ REQUIRED BEFORE ANY BUILD

Nothing from this document may be built (not the generator run, not a file under `src/world/`, not a `features/worlds.json` row) until the owner has read this block and answered it.

1. **Read** sections 0 (the verdict and the "Do not build if" list), 2 (how it differs from Temple Garden and Hill Path), 5 (the story) and 13 (the decisions), and **look at the three pictures** named below.
2. **Answer D1-D4 at least.** D1 decides whether the world exists; D3 decides whether it has a hut; D2 decides how a child gets there.
3. **Know what a "yes" commits**: about 11 builder-days over three slices, one shared bamboo kit written once, and, at slice 3, **new save keys (`walks.bamboo`, the `'bamboo'` story record, the walk key) that follow the world save step already approved in principle**. This PR changes no save, no database and no privacy or legal wording.
4. **Cultural care**: the owner confirms the rules in section 0 (no temple parts, no bell or gong tone, no people, plain English names) before art starts.
5. **Order**: it comes after Harvest Hollow and the other queued worlds (`whisker-walk-world-ladder.md`), and after the generator (PR #560) has landed.

## Pictures (the `.png` files are gitignored; regenerate with the pages)

`node scripts/record-page.mjs --url file://$PWD/tools/verify/bamboo-mist/layout.html --out tools/verify/bamboo-mist --shots layout` (and `boardwalk-dusk.html` with `--shots boardwalk-dusk`, `tea-hut.html` with `--shots tea-hut`). Flat primitive shapes only.

| Picture | What to judge |
|---|---|
| `tools/verify/bamboo-mist/layout.png` | the top-down map: do the four stops, the three chime posts and the 250 m loop read, and is there always something to walk to inside 60-90 m? |
| `tools/verify/bamboo-mist/boardwalk-dusk.png` | the mood: cool fog, low sight lines, a heron and a chime post coming out of the haze; does it feel quiet and different from the Jungle? |
| `tools/verify/bamboo-mist/tea-hut.png` | the hut's shape and size: plain stilt hut, open veranda, the tabby in her basket; is there anything that reads as a temple or a shrine (there must not be)? |
