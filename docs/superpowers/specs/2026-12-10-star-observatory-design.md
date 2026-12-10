# The Star Observatory (a hilltop dome where the cat lines up the stars): design and honest verdict (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-star-observatory`. Docs and flat picture pages only: nothing in `src/`, `test/`, `features/` or `scripts/` changes. Players: two children; gentle, no fail screen, no way to be stuck, nothing scary. Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment, **(est.)** an estimate to be measured. Form follows `2026-12-10-night-museum-design.md` and `2026-12-09-world-build-ladder-design.md`.

**Working names, not mine to settle.** "The Star Observatory", "Quill" (the keeper, an owl) and the id `observatory` are working names. `Pip` (the Moon's guide), `Wisp` and `Marlo` (other designs) are taken, so I avoided them. No real-world astronomy claim is made beyond "the sky turns round one star", which any child can check outside.

## OWNER READ REQUIRED BEFORE ANY BUILD

Nothing below is built, and no slice (section 11) may start until these are answered. Four things are yours:

1. **The verdict (D1).** Recommended: **build with changes**: small first, after the worlds ahead of it on the ladder, and **never ahead of a world with a new way of moving** (section 0). If you feel the Moon's Star Hill already gives the children their star game, **do not build**.
2. **An owl in the cast (D2).** The keeper is a talking owl, animals only, no person.
3. **The sky data (D3).** The picture uses the Moon's 44 stars, turned. Is it right that a child who has traced the Mouse on the Moon will meet "the same" Mouse here, from the ground? (I think it is the best part, section 2.)
4. **Where the hill is (D4).** Which place the hill belongs to. Proposal: its own dev-switch world (`?observatory=1`) first; on the map later, with the save step (section 9).

Everything else is a default. No save, no live database, no privacy or legal wording, no start-up growth beyond a few hundred bytes (section 10).

## 0. Verdict: **build with changes**, small, and not first

**What is genuinely new** (checked against the code, section 2): a **real instrument that is steered in the world** (a dome that turns and a tube that tilts, both visible), a **sky that turns** round a pole star with the same 44 Moon stars, and **a path of 24 lamp stones that light under her paws**. **What is reuse:** the Moon's star data and its `starSky`, the cue language's marks, the night-sky `Points`, the additive lamp pool trick of the Rooftops and the Night Museum, the generator `scripts/newworld.mjs`.

**The honest scoring.** Distinct 3 of 5 [J]: the *subject* (stars, telescope, night) is close to something the game already has (Star Hill on the Moon), and a child may say "this is the Moon's telescope again". The *verb and the place* differ (section 2), but the overlap is real, so I do not rate it 4. Value 3 [J]: a short, calm, repeatable night walk; the turning sky gives a reason to come back (a different star each lap) without a clock to beat. Effort **M, about 7 weight** (section 11).

**The verdict: build with changes.**
1. **Slice O1 is only the hill, the lamps and the dome shell** (no verb): about 3 weight, and it can be judged from pictures.
2. **One aim, two axes, fail-soft.** The verb is two numbers (bearing, elevation) set by the stick, with the cue ladder of section 4 and an assist at 45 seconds, so it cannot be failed or stuck.
3. **A bright night** (the Night Museum's rule): indigo and rose, nothing below about 35 percent lightness, no real lights, lamp pools as additive quads.
4. **Order:** after the worlds already ahead of it, and after the Night Museum if both are wanted (they share the mood, section 2); never first.
5. **The cheaper cut, if you say "not a whole world":** give the **Moon's Star Hill an Earth-side twin**: one dome and one chart table on the Moor's ridge, no spiral, no story. It keeps the verb and loses the place. A fair alternative (D1).

**Do not build** if you would rather spend the weight on a world with a new *way of moving*: the Observatory adds a new verb and a new mood but **no new way of moving**.

## 1. The world in one paragraph

On a round hill at the edge of town an old domed observatory has been dark for years. A barn owl, **Quill**, keeps it and cannot light the path up the hill by himself, because the lamp stones only wake when a cat's paws press them. The cat climbs a **spiral of 24 lamp stones**, each one lighting warm and staying lit behind her, to the dome's door. Inside the dome's yard the slit is open to a **sky that slowly turns** round one star. Quill pins a chart with a gold star on it and asks the cat to find that star: she **turns the dome and tilts the tube** until the star sits in the ring and the telescope clicks. Three stars later the last one is a small steady blink on the Moon, and the Moon's lamp blinks back. About 10 to 12 minutes (est.). Nothing chases her, nothing runs out, nothing can be lost.

## 2. How it differs from what exists

| Nearest | What it shares | Why the Observatory is not a copy |
|---|---|---|
| **The Moon's Star Hill and its star pictures** (`src/world/moonstars.js:2`, the overlay `moonscope.js`, the walk part `moonstarlive.js`; all **[E]**) | the sky, a telescope, a night mood, the star positions | The Moon is a **2D overlay that hides the 3D scene** (`moonstarlive.js:7`) where she **pins the stars of a picture in order** (a connect-the-dots on a 60 by 40 degree window, five pictures, 44 stars). It teaches *shapes*. The Observatory is **in the world**: the dome and the tube move in front of her, one star is asked for at a time, and the thing to learn is *where in the sky* (two angles), not a shape. The Moon sky is fixed; **this sky turns**. A child can do both and learn different things. **The stars are reused, not copied** (section 5). |
| **The Rooftops' telescope find** (`src/roofspages.js:7`, `ROOFS_FIND_IDS` `telescope`; `src/world/roofsfinds.js:50` perch rule; journal entry `src/journal.js:95`) **[E]** | a telescope, night | Roofs is **a find**: she perches on a crate, the moon fills the view, the journal gets a page. Nothing is aimed; it is one moment on one rooftop. The Observatory's telescope is a **steerable machine with a goal and a click**. The two coexist: Roofs' find stays as it is, and the Observatory never reuses its crate, its journal id or its find rule. |
| **The Night Museum** (branch `world-plan-night-museum`) | a bright night, additive lamp pools | The museum is **indoors** and about **tidying** (nudge it home); the Observatory is **outdoors on a hill** and about **aiming**. I take its *rules* (bright night, no real lights), not its content. If both are built, build one at a time: both are "a quiet night" and would be the same evening twice. |
| **The Geyser Basin** (branch `world-plan-geyser-basin`) | a world to wait for events in | Daytime, warm and moving against night, cold and still. No overlap. |
| **Aurora Ice Bay** (`2026-12-08-aurora-bay-design.md`) | a night sky | The Bay is a *wing of Snowville*, a place to *look* at a sky with no instrument and no verb. The Observatory is *aim*. |
| **Snowville's hill, Star Hill on the Moon** | a hill with a view | A hill is only a landform. |

## 3. Layout (picture `plan.png`)

**Size: 72 x 72 m (est.)**, round hill, bounds x -36..36, z -36..36 (x east, z south, north is -z), about 4,000 m2 walkable. Against the Reef's 96 x 84 (box to box) it is 64 percent; against Harvest Hollow's 60 x 60 [E, ladder] it is 44 percent bigger.

| Place | Where (x, z), size | What is in it |
|---|---|---|
| **Gate and start** | (0, 33), 7 m wide | a low stone arch; lamp stone 1 a few paces in |
| **The lamp path** | a spiral, 24 stones, radius 31 m down to 9 m, 1.5 turns, about 135 m | a stone every 5 to 6 m, each **lights when her paws press it and stays lit** (progress is the lamps she has lit this walk) |
| **The dome** | centre (0, -6), 18 m across, about 7 m high | a white dome with a 2 m slit, a brass ring that turns, a door facing south; the tube pokes out of the slit |
| **The ring walk** | radius 11 m round the dome, 3 m wide | where she stands to turn the dome; the cat walks it (the turning follows her, section 4) |
| **Quill's hut** | (-25, -8), 9 x 7 m | a small cottage with a lit window; Quill sits on its roof |
| **The chart table** | (27, -4), 8 m across | the star chart that shows the asked-for star, and the five Moon pictures (section 5) |
| **The mirror pond** | (-23, 16), 14 x 8 m | still water that shows a few stars; a place to sit |

**Never stuck:** the path is the only way up and has no gaps, drops or water; every furnishing is a collider kept 1.5 m clear of the path and the ring walk; the spawn (0, 33) is a clear 30 m from the dome; the hill's edge is a soft slope with a fence-and-hedge border, no cliff.

**Light** (picture `view.png`): the sky is a gradient from indigo to rose at the horizon; the 44 stars are bright on it; **lamp pools are additive floor quads, never real lights**; the hemisphere ambient keeps every surface at 35 percent lightness or above. The only truly dark shape is the dome's open slit, which is a dark blue, not black.

## 4. The signature verb: **line it up** (picture `aim.png`, and its loop)

**What a child does.** Quill pins a chart: **one gold star** on a little picture. She walks to the **telescope pier** inside the dome's ring (an Interact spot), and the view goes to the eyepiece. The **stick or arrow keys turn the dome** (left/right) **and tilt the tube** (up/down) and the real dome and tube move behind her. A soft ring sits in the middle of the eyepiece. When the star is **inside 4 degrees** of the ring's middle, it **clicks round the star**: a soft chime, the star grows, and **the clock drive holds it for 60 seconds** so she can look. Then the next star is asked for. No words are needed: the chart is a picture; the question is "is the gold star in the ring?".

**Two numbers.** The aim is a bearing and an elevation, the same pair as `starSky` returns in `src/world/moonstars.js` [E]. A lock is `angleTo(aim, star) < LOCK_DEG` where `LOCK_DEG = 4`; the same function the Moon uses can measure it (`angleTo` is exported by `moonstars.js`; the pure part would live in a new `observatoryaim.js` so no overlay code is imported). The tube's range is 10 to 75 degrees up; the Moon's stars are at 23 to 57 degrees [E, computed from `starSky` over `CONSTELLATIONS`], so every star is reachable.

**A camera note (a risk, section 12).** `PITCH_MAX` in `src/player.js:22` is 0.85 radians (48.7 degrees); the Great Wall and Skyreach designs also meet it and the ladder says to decide once (`2026-12-09-world-build-ladder-design.md`, section 4). The Observatory **does not use the walk camera for the eyepiece**: the eyepiece is its own view, so it needs **no change to `PITCH_MAX`**. How to draw it (a small second render of the sky `Points` or a 2D canvas like the Moon's) is the one thing slice O2 must prove (section 11).

**The sky turns** (picture `turns.png`). The sky is the Moon's 44 stars at "hour 0", turned about a pole star 45 degrees up at **0.2 degrees a second** (one lap in 30 minutes, **design numbers**). The picture computes it from the real data: at the start all 44 stars are at least 15 degrees up; after 5 minutes (60 degrees) 32 are; at the worst point of the lap 20 are, and the asked-for star is **always chosen from the ones that are up** (see Fail-soft). A 4-degree ring is crossed by a star in 20 seconds at that rate, so a lock can be caught by hand, and **the clock drive makes it easy to hold**.

**Cue ladder (the cue language, `docs/superpowers/specs/2026-12-08-cue-language-design.md`, marks from `src/cues.js` and `src/cuemarks.js`).** This is a **story-level** task (the most help) [J]:

| After | What she sees | Mark |
|---|---|---|
| 0 s | the chart's gold star | **Twinkle** (`CUE.take`) on the chart |
| 10 s | Quill's head turns toward the star in the sky | the head turn |
| 20 s | a soft column of light over the asked-for star in the real sky | **Pillar** (`CUE.go`) |
| a meow (asking) | rings round Quill, then a trail on the ring walk toward the way to turn | **Call rings**, then **Paw trail** (`CUE.trail`) |
| 45 s with no progress | the dome and tube **drift the last stretch themselves** and the ring clicks | an assist, no mark |

**Fail-soft rules.** (1) **A wrong aim costs nothing**: no sound, no penalty, no counter. (2) **The assist always finishes the star**: a child who does nothing still gets the lock, only later. (3) **The asked-for star is always one that is above 15 degrees** when it is asked; if the sky turns it below the slit while she is aiming, it is **replaced by the next star of that picture that is up** (never "you lost it"). (4) **Reduced motion** holds the drift and the twinkle still (`stillMotion`, `src/reducedmotion.js`), and the sky turns in steps of 10 degrees instead of smoothly. (5) **No clock to beat**; the 60 seconds of the drive are a rest, not a limit.

## 5. Where the star data comes from (reuse, not copy)

The Observatory **imports** `CONSTELLATIONS`, `starSky` and `skyDir` from `src/world/moonstars.js` (a pure module: no THREE, no canvas, no clock [E, its header]) and adds **only the turn**: a pure function that rotates a (bearing, elevation) pair about the pole star by an angle. `tools/verify/star-observatory/make.mjs` already does exactly this and its picture `turns.png` is the check. **No star is written into any new file.**

The first star Quill asks for is the first of the Mouse, then the Cat, then the Fish (the first of each picture, `pts[0]`), the order of the Moon's own bits so the story never needs the Moon's save. If the owner wants the Crown and the Paw too they are optional extras (one more lap each).

**A note the owner should know:** the header comment in `moonstars.js` says "51 stars"; the data adds up to **44** (9 + 11 + 8 + 7 + 9) [E, `STAR_COUNT` printed by the mock-up script]. The brief and that comment are stale; the design uses 44. A one-line fix to the comment is not part of this PR.

## 6. Life

All of it decorates and never asks anything of her (the decoration rule: nothing here uses the Twinkle star or the cue gold; fireflies are round and white or green).

| Creature | What it does | Cost |
|---|---|---|
| **Quill** the owl (keeper) | sits on the hut roof, turns his head to follow her, looks up when she is stuck (the cue ladder's 10 s step) | one rig, a few meshes |
| **Fireflies** | a slow cloud round the pond and the lower path, **round and white-green, never gold** | one Points |
| **Moths** | circle the lit lamp stones | 6 sprites |
| **A hedgehog with a tiny lantern** | trots slowly round the hill's edge | one small figure |
| **A shooting star** | now and then a streak; a meow "makes a wish" (a small burst, **never a four-point gold star**) | the Rooftops' shooting star technique [E, `roofssky.js`] |
| **Clouds** | one soft cloud crosses the sky; if it covers the asked-for star the Pillar still shows through, and the cloud passes in 20 seconds | a sprite |
| **The lamp stones** | each lights warm, and the ones behind her stay lit, so the path is **a picture of how far she has come** | 24 quads |

## 7. The story: three steps, told alone (walk-scoped, like the other place stories)

| Step | What she does | Reward you see and hear |
|---|---|---|
| **1. Light the path** | climb the spiral and press the lamp stones (all 24 is the goal; she needs the last one to reach the dome's door, so she cannot skip) | each stone a soft note, a rising scale; the dome's slit slides open at the top |
| **2. Catch three stars** | line up the Mouse's first star, the Cat's and the Fish's (section 5) | each star a chime; the third makes the chart table glow |
| **3. Answer the Moon** | a small steady blink shows on the Moon in the sky; she aims at it (it is the Moon, big and easy); the Moon's own lamp (the Star Hill's) blinks back | the Moon's blink matches her lamps; Quill says one warm line; she may curl up on the pond's bench |

The ending links to the Moon without needing the Moon's save: it only *looks* at the Moon.

## 8. Wording and warmth (rules the world is built to)

No scares; no fail message; no "wrong"; no timer on screen; quiet music (a slow, high bell-and-pad), the lamp notes in one scale so any order sounds right. Quill speaks in at most **one short line** per step, drawn from the word tables with a picture (so the game's word-set switch can answer: `src/clanwords.js` and `src/offclanwords.js` rows are listed in section 9). **No real star names, no fact about astronomy** is in the game text of slices O1 to O3; a "true fact" for the Postcard Album (`2026-12-10-postcard-album-design.md`) would be added later and must be checked against a reliable source first. No child names or ages anywhere.

## 9. Ids, the `?switch`, the save and the editions line

| Thing | Value | Source |
|---|---|---|
| Area id | `observatory` | free: grepped `features/*.json`, `src/world/areas.js` and `src/devworlds.js` on 2026-12-10, no hit **[E]** |
| Switch | `?observatory=1` (a dev switch, a solo walk, never in a room) | `src/devworlds.js`, `docs/new-world.md` |
| Editions line | `world-observatory` (web/ios/android/board/family `flag`, swift `missing`, note "swift: not started") | `features/editions.json:18` (Hollow's `world-hollow`) as the model |
| Budget | `staged` (a `STAGED_AREAS` row: world, plus one stage for the sky) | `scripts/buildjson.mjs`, ladder section 2 |
| Journal / catalogue ids | **none** in slices O1 to O3; later ids, if any, are prefixed `observatory-` | ladder rule 6 |
| Save | **none of its own**: no `walks` key, no story record, no journal page | see below |

**No save change of its own.** Slices O1 to O3 are walk-scoped: the lamps she has lit and the stars she has caught live in the walk and are lost when it ends. That is honest about the cost (no "came back and the path is still lit") and keeps the save at its current format. If the owner wants the path to **stay lit** across walks, or a journal page for a caught star, that needs a `walks.observatory` key and a story record: **one save step, taken with the other new worlds** (the owner's decision, 2026-12-10: one step for all world ids, `whisker-walk-world-ladder`); this PR proposes it and **applies nothing**. When the hill goes on the map it also needs the rows of the ladder's map set (`src/regions.js`, `src/worldmap.js`, `src/ui/territorymap.js`, words, `public/places/`); the map chunk has about 1.7 kB left [E, ladder section 2], so that is a **separate, later PR**, one map PR at a time (ladder rule 4).

**Shared files this build touches** (ladder rule 2: stay in your own): the seam set the generator writes once (`src/world/areas.js`, `src/devworlds.js`, `scripts/buildjson.mjs` `STAGED_AREAS`, `features/worlds.json`, `features/editions.json`, `test/worldmanifest.test.js` `KNOWN_GAPS`, and the other files the ladder lists), then `src/world/observatory*` and its test file only. **No** change to `src/player.js`, `src/cat/animator.js` or `src/world/pathride.js`.

## 10. Cost: triangles, meshes and start-up (est., to be measured)

| Part | Triangles (est.) | Meshes | Casters |
|---|---|---|---|
| Hill and ground | 3,000 | 3 | 0 |
| Dome, ring, slit, tube (moving) | 3,500 | 8 | 3 |
| 24 lamp stones and pools | 2,400 | 3 (merged) | 0 |
| Hut, chart table, pond, gate, hedge | 4,500 | 10 | 4 |
| Quill, hedgehog, moths | 2,000 | 6 | 1 |
| **Total** | **about 15,400** | **about 30** | **about 8** |

The sky is the existing night-sky `Points` (one draw call), turned by one number per frame; the 44 stars are bright points added to it (about 44 vertices). Draw calls (est.) 45 to 55, far under the Reef. Lazy chunks: **about 30 to 40 kB gzip** across a world chunk and one stage, in lazy chunks only (the default is 110 kB gz an area, 65 a stage, ladder section 2).

**Start-up growth: about 0.** Everything lives in an area chunk and a stage. The only start-up lines are a few hundred bytes (the `devworlds.js` row, one `AREA_LOADERS` row and entry-module line), as for Hollow, and the recorded start-up is 625.93 kB with 0.5 kB of slack and a 720 kB ceiling [E, `test/fixtures/startup-kb.json`, ladder]. If the rows do not fit in 0.5 kB they move to a lazy table. This PR changes none of it.

## 11. Slice order (each slice is one job, one pull request, behind `?observatory=1`, ending with a picture sheet from the real renderer)

| Slice | What | Weight (est.) | Proof it must give |
|---|---|---|---|
| **O1** | the generator run (the seam PR, alone, ladder rule 1), then the hill, the 24 lamp stones, the dome shell, hut, table, pond | 3 | pictures from the renderer; the path walk time |
| **O2** | the turning sky and the verb: the eyepiece, two axes, the lock and the clock drive, the assist | 2.5 | **the eyepiece view works without touching `PITCH_MAX`**; the lock feels easy on a phone with two thumbs |
| **O3** | life (Quill, fireflies, moths, hedgehog, shooting star, a cloud) | 1 | draw calls under the estimate |
| **O4** | the three-step story, the cue ladder wired to the cue language, the Moon's blink | 1.5 | the ladder's timings; the ending |
| **later** | map circle, a save step, a Postcard Album line | not in this plan | a separate owner decision |

**Test plan (pure Node, the Moon's and Paris' model):** `observatoryaim.js` is pure; its tests (in the new world's own `*.contract.test.js`, per the repo rule, **not** a new file per beauty pass) cover: the turn function against `moonstars.js` (turn 0 returns `starSky` exactly; 360 degrees returns the start); the lock at 3.99 and 4.01 degrees; that every star of the three pictures is reachable by the tube (10 to 75 degrees); that the asked-for star is always above 15 degrees for 1,800 seconds of lap; that the assist finishes any start position in under 8 seconds; that nothing in the observatory files writes a star position literal (a source-pin test using `readSource` from `test/helpers/readsrc.js`, annotations on one line). The existing `test/worldmanifest.test.js` and `test/editions.test.js` check the generator's rows. No new test reads the Moon's overlay.

## 12. Attacks on this design, and answers

(a) **"It is the Moon's telescope again."** The most serious one. Answer: the verb differs (aim two angles, in the world, on a turning sky, against connect-the-dots in an overlay), the place differs (a hill, a dome, a lamp path), and the data is *deliberately shared* so the Moon and the Observatory feel like one sky. But a child's first impression is "stars and a telescope", so I rated Distinct 3, not 4, and the cheaper cut (a twin on the Moor, section 0) exists for this reason.
(b) **"Aiming on a phone is fiddly."** Two axes on one stick is the Moon scope's own control (drag the sky) in a different form [E, `moonscope.js` header: drag, pinch]. The 4-degree lock, the Pillar at 20 seconds and the 45-second assist make it forgiving. Slice O2 must prove it with two thumbs; if not, the tilt is dropped and the star is always on the horizon's band (a one-axis aim).
(c) **"The sky turning below the slit leaves her with nothing."** The asked-for star is always one that is up, and is replaced, never lost (section 4).
(d) **"The eyepiece needs a camera the walk does not have."** True, and the one thing I could not verify by reading: it is why O2 is its own slice and why the cheaper cut exists. **Not verified:** that a second small render or a canvas fits the iPad 7's frame budget.
(e) **"Gold stars are decoration."** None are: the only gold mark is the Twinkle on the chart and the Pillar; fireflies are green-white and round (the decoration rule).
(f) **"Does it clash with the ladder?"** No id, record, switch or `SPECS` row is shared with any design there; the Wisp name clash does not apply (Quill is not a cat name).

## 13. Decisions for the owner

1. **D1 verdict:** build with changes (recommended), the Moor twin, or do not build.
2. **D2:** a talking owl keeper.
3. **D3:** the shared Moon stars (and the stale "51" comment to fix on its own).
4. **D4:** dev-switch first, map and save step later, with the other world ids.
5. **D5 (small):** should the path stay lit between walks? It is the only thing that needs a save.

## 14. The pictures (`tools/verify/star-observatory/`, made by `make.mjs`; the PNGs are copied to `docs/superpowers/specs/img/`)

They are flat paint, read the Moon's real star data and show composition, sizes and mood, **not the game's renderer** and not final art.

- `plan.png`: the hill from above, the 24 lamp stones, the dome and the ring walk. ![plan](img/star-observatory-plan.png)
- `view.png`: night on the hill, the open slit and tube, the Moon's five pictures faint on the sky. ![view](img/star-observatory-view.png)
- `turns.png`: the sky turned 60 degrees, with the counts. ![turns](img/star-observatory-turns.png)
- `aim.png`: the three steps of the verb and the cue ladder. ![aim](img/star-observatory-aim.png)

To remake them: `node tools/verify/star-observatory/make.mjs`.
