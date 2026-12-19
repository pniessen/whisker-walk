# The Great Wall ridge: a beacon-relay world, first playable slice (design only, 2026-12-09)

Lane E7 (future world planning), job `world-plan-great-wall`. Docs only: nothing in `src/`, `test/` or `features/` changes. Source idea: `docs/research/2026-12-08-world-landmarks-pack.md:24` (section 2.1, Great Wall ridge), ranked first of the pack (`:138`, "New long walk and beacon relay; cheap triangles"). Players: two children; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a spec this session (file and line named), **[J]** my judgment. Pictures: `tools/verify/greatwall-mockups/{plan,section,phone}.png` (not in git; the pages are `plan.html`, `section.html`, `phone.html` beside them). They are flat 2D paintings that show composition, not the game's renderer or final art. Same format as `2026-12-08-aurora-bay-design.md` and `2026-12-09-skyreach-design.md`.

**Names and facts that are not mine to settle.** The local lead's name is **`[LEAD NAME]`, a placeholder**: it is chosen with a native speaker (research `:26`), and this page never invents one. Every fact about the real wall (on the postcard, section 9) is flagged **check against a reliable source**; none comes from a source I read this session.

## 1. What the first slice is, and the verdict

The research row (`landmarks-pack.md:24-33`) promises a wall that climbs a misty ridge, watchtower stairs, and a beacon relay; its own risk line is "height anxiety (keep parapets high, camera never looks straight down)" (`:31`). It names what to reuse: Rooftops leaps, Gorge ridge terrain, Snowville's light-in-turn show, the job kinds (`:30`). I checked the reuse claims:

| The research says | What the code says | Evidence |
|---|---|---|
| "Snowville light-in-turn show" is reusable | **Yes, as a pattern, not as code.** Lantern Night is a pure function of one start time: `showAt(k)` answers what everything looks like, so two cats see the same show at any frame rate and a late joiner starts at the right second. Three lanterns flare in turn (`LANTERN_AT` 2.5, 5, 7.5 s), the windows follow 0.9 s apart, 20 s in all, reduced motion holds the end state. Its numbers are Snowville's (`FIR_STAR` import), so the Wall gets its own `relayAt(k)` of the same shape. | **[E]** `src/world/snowshow.js:2-9, 12, 17-19, 26` |
| "Light the Lights" is reusable | **The idea, not the save.** Winter Lights: finishing things earns up to 3 sparks a walk, 3 sparks fully light a place. The spark kinds are a fixed list of per-place job types, and the lit map is saved per place id. The Wall's relay is a different thing (a scene, not a counter): see section 4 for exactly what is and is not reused. | **[E]** `src/holidaylights.js:1-7, 11-16`; `docs/superpowers/specs/2026-12-03-light-the-lights-design.md:58-63` |
| "Gorge ridge terrain" | A heightfield ground with named levels exists (`FLOOR`, `LOOKOUT`, `CLIFFTOP`, stairs as sloping ground); the Wall's is one long strip. | **[E]** `src/world/gorgeshape.js:42-50`, `docs/superpowers/specs/2026-11-19-rooftops-design.md:123-124` |
| "Rooftops leaps" and a high walk | Rooftops' own rules are the model for a high place: "no falling anywhere in the game", "away from a drop spot a roof edge stays a wall", "at most about 3 m per hop". The Wall copies them: **it has no leaps in the first slice** (a wall to walk, not to jump). | **[E]** `rooftops-design.md:64, 118-123` |
| Jobs: listen, carry, reach, follow | All four jobs fit **existing step kinds** (`reach`, `carry`, `follow`) plus the existing "needs two" gate; **no new job kind**. | **[E]** `src/jobs/recipe.js:8`, `src/jobs/needstwo.js:12-15` |

**Verdict: build it, as a flagged, save-free place first** (`?greatwall=1`, no catalogue row, no map circle: the Skyreach and Upstairs precedent), one wall, three towers, one garden court. It needs **no new movement** (the cat walks and climbs stairs as sloping ground), so it is the cheapest world in the landmarks pack, and its single risk is a look, not a rule: the camera and the parapets (section 5). If the owner dislikes it after pictures, it is one lazy chunk and a flag and can be deleted.

## 2. Layout: a long thin heightfield with repeating wall modules

Pictures: `plan.png` (top down), `section.png` (side), `phone.png` (what a phone sees). All numbers are **[J]** starting values for slice 1 to tune.

- **The ridge.** About **96 x 28 m**, west to east, rising from the gate to the far tower (the research's "70 to 90 m across", `landmarks-pack.md:11`, rounded up because the shape is thin). One **heightfield** ground (Snowville's `snowY` shape, `src/world/snowvilleplan.js:42`; the Gorge's `gorgeGround`): the ridge line climbs about 12 m end to end.
- **The wall deck.** A walkway **4 m wide** along the ridge line, with **parapets 1.3 m high** and 0.5 m thick on both sides, rising **3 m to 15 m over 96 m (about 7 degrees)**, with flat landings at the towers. It is made of **repeating 4 m modules** (deck, parapet, crenels, an arched drain), **one `InstancedMesh`**, about 24 modules. The research's "repeating wall modules (instanced)" (`:30`); the game already counts an instanced mesh as one geometry (the Moon's rocks, `test/fixtures/area-budgets.json`, moon note, "four InstancedMeshes of rocks"). Crenels are drawn but the **collider along each parapet is continuous**, so there is no gap to step through.
- **Four towers.** The **Gate** (spawn, x = 4 m, no beacon), **Tower 1, 2, 3** (x = 28, 55, 82 m), each about 8 x 8 m with a **stair inside** climbing 4 m to a beacon platform (5 x 5 m, parapet 1.3 m, a brazier). Stairs are sloping ground, as the Gorge and the Rooftops' fire escape do it (`rooftops-design.md:123-124`); no jump needed.
- **The garden court.** A 16 x 12 m terrace on the south shoulder beside Tower 2, **4 m below the deck**, reached by a stair at the tower's foot, with a pond, a bench and a plum tree (a look, not a fact). It is the magpie's goal (section 6).
- **The south shoulder.** A 10 m wide worn path of pines along the ridge's south side, slope kept under 10 degrees, so the place is not one corridor and a cat can leave the wall by a stair at the Gate and at Tower 2. The **north side is a steep painted slope and fog**, never walkable.
- **Distant silhouettes, flat in fog.** Two or three ridge layers and **six flat tower cut-outs** on the far skyline, in the haze colour: the same "far ridge" trick Snowville uses (a 28-peak far ridge in its own non-casting bucket, `area-budgets.json`, snowville note) and the research's own budget trick, "never build the monument whole" (`landmarks-pack.md:21`). Fog near/far set the way the Gorge does (`src/world/gorge.js:133`, `GORGE_FOG`). The far towers are what the relay finale lights (section 4).

## 3. The four jobs (as place jobs, in the game's own step kinds)

The research lists four (`landmarks-pack.md:27`). All use `STEP_KINDS` (`src/jobs/recipe.js:8`):

| Job | Steps | Notes |
|---|---|---|
| **1. Relight three beacons** | three `reach` steps, one per tower | no timer, the sky just warms to gold as each lights (research `:27`); order does not matter on foot, the stairs are always open |
| **2. Carry a scroll** | `carry` from the scroll stand at the Gate to the Tower 1 shelf, then to Tower 3 | the carry kind and `grab` flag exist (`recipe.js:85-88`); carrying does not change the stairs (stairs are ground) |
| **3. Follow the magpie** | `follow`: a magpie hops along 5 perches on the parapet to the garden court stair, then into the court | the follow mover has `follow / call / wait` modes and **waits for her**, never loses her (`src/jobs/movers.js:82`) |
| **4. Needs two: the door plate** | the existing **`gate` moment**: one cat stands on a floor plate while the other climbs past the portcullis | `MOMENTS` kind `gate`: `marks[0]` is the plate, `marks[1]` beyond the barrier (`needstwo.js:12-15`); **solo walks never see one**, and 90 s without it lets the job go on (`needstwo.js:5, 10`); behind `?needstwo=1` (`src/jobs/needstwoflag.js:1-3`) |

The portcullis only exists when two cats are walking, so a solo cat always reaches Beacon 3 (never stuck). The plate sits at the tower foot at deck level (`TWO_HEIGHT` 1 m, `needstwo.js:11`); a cat on the parapet-high beacon platform is not "on" it.

**Magpie and hares.** The magpie model already exists in the Rooftops story (`src/placestory/roofs/magpie.js:1-5`), but that story's rules are **saved** (`placestory/roofs/rules.js:1-2`). Slice 2 may reuse the *mesh* only if it can be imported without the story chunk **[not verified]**; otherwise a small new bird. Hares: Snowville has a shy hare at a burrow (`src/world/snowvillewingplan.js:36`); the Wall's hares are scenery (two, they hop away), the cheapest of the "life" items and the first to cut.

## 4. The beacon relay: reuse of Light the Lights and Lantern Night

**What the child does.** Climb a tower, press **Light** (Interact) at the brazier. The beacon flares, then **the wall's lamps light one after another toward the next tower**, as Lantern Night lights the windows in turn. After the third beacon, the **finale**: the lamps of the whole wall light from Tower 1 to Tower 3 and the **six far towers light one by one into the haze**, a sunset-gold sky, a bell chime, once. No score, no timer, no counter on screen (`phone.png` shows a "1 of 3" label; **cut it**: "nothing a child must tick off", `world-pack-ideas.md:52-57`; the lit beacons are the counter).

**Built as `relayAt(k, lit)`** (pure, no THREE, no clock, no random number, as `snowshow.js:2-9`): `k` is seconds since the last beacon was lit; `lit` is how many are lit (0 to 3); it answers the flare, each lamp's glow 0..1 (lamps 0.9 s apart, the Snowville gap, `snowshow.js:19`) and the finale's far-tower glows. Same properties: two cats from the same start time see the same relay; a NaN or negative `k` means "not started"; **reduced motion holds the end state**; every number finite for any input (`snowshow.js:26`).

**What is reused from Light the Lights, and what is not.**

| Reused | Not reused (and why) |
|---|---|
| The idea ("finishing things lights a place"), the glow look, and the bulb-in-turn feel (`holidaylights.js:1-3`) | **The sparks.** Winter Lights sparks are keyed by place id in the save, and the sanitiser keeps only ids in `CATALOG.areas` (`src/progsanitize.js:484`, `src/foundwear/holidaywear.js:124-135`). A no-catalogue place's sparks would be dropped on load, so the flagged prototype **earns none**. Its spark kinds are a hand list of place job types (`holidaylights.js:11-16`); adding `greatwalljob` is for the real world, not the slice |
| During 1 Dec to 6 Jan the wall's lamps **are** the place's Winter Lights strings (the owner's rule "all areas", `light-the-lights-design.md:123-127`), so there is no second set of bulbs | A string data row for the Wall in `src/world/holidayspots.js` waits for the world to be real |

**OWNER FLAG (a save question, not a slice-1 matter):** if the Wall becomes a real world (catalogue row), its Winter Lights thirds need `winter2026.greatwall` in an existing map (an existing field, a new key), and `state.walks.greatwall` is needed (section 8). That waits for the owner's yes.

## 5. Height rule: parapets high, the camera never looks straight down

- **Parapets 1.3 m, both sides, continuous collider.** Rooftops' stance applies: "No falling anywhere in the game", an edge "stays a wall" (`rooftops-design.md:64, 118-121`). Pressing into a parapet slides her along it (the existing collider push); there is no edge to read as a drop.
- **The camera.** Pitch is clamped to **-0.25 .. `PITCH_MAX` 0.85 rad (about 49 degrees down)** for every place (`src/player.js:22, 746, 831`). That is not "straight down", but on a wall 15 m up a long look at the slope is exactly the height anxiety the research names. The Wall wants **a lower cap, about 0.45 rad (26 degrees)** so the parapet always sits between the lens and the drop (`section.png`). This is the **same option Skyreach asks for** (`2026-12-09-skyreach-design.md` section 4, D3): one shared line, or a per-frame correction from the area's own life with no shared-file edit. **Decision for the owner (D3 below); whichever Skyreach picks, the Wall follows**, so only one of the two designs pays for it.
- **Fog hides the fall line.** The north slope is painted rock dissolving into haze; nothing is drawn below the parapet that reads as "ground a long way down" in the default camera.
- **Never-stuck on stairs.** Stairs are ordinary sloping ground with a handrail collider on the open side; the Gate stair and the court stair let her leave the wall on foot.

## 6. The arc hook, and the lead

The research's hook (`landmarks-pack.md:28`): the old beacon fires have gone cold and the night watch is far away; the cat lights the line and the whole ridge glows. The local lead is "a wall-keeper's cat with a plain, real name chosen with a native speaker" (`:26`). **The name is `[LEAD NAME]` here and is not to be filled in by a builder**: slice 3 starts by asking the owner to settle it with a native speaker. The lead must be checked against the game's own rules: not a clan name and no series word (the lint tests run per word set, as other places', `src/clanwords.js`, `src/offclanwords.js`), and a grep of `src`, `docs`, `features` for collisions first (I did not grep, because no name exists yet).

- **The story in one line [J]:** `[LEAD NAME]` keeps a wall whose three beacons went out last winter and cannot reach them alone (the stairs are many). Each beacon the cat lights, the lamps along the wall answer; the last one lights the far towers and `[LEAD NAME]` stands at the end of the ridge to watch.
- **Told in a walk, not saved.** The state lives in the area's life closure, as Aurora's arc does (`aurora-bay-design.md` section 4): "found" resets each walk. **No save key.**
- **Tone [J].** Beacons in history were a *warning* system (the research's postcard line, `:33`). The game's version is **a greeting, never an alarm**: no soldiers, no enemy, no smoke-signal drama, nothing scary (`world-pack-ideas.md:52-57`). Whether the postcard may mention that purpose is the owner's call (D5).

## 7. The `?greatwall=1` switch, and the editions line

**The switch.** `src/greatwallflag.js`, a copy of the Moon's shape (`src/moonflag.js:1-30`): `greatwallOn()` reads `?greatwall` from the address **at call time, never at import**; **OFF unless `?greatwall=1`**; a `setGreatwall(value)` for tests and `greatwallShortcut()` for the walk's dev start (the way in, `src/game/walk.js:265` is the Moon's line) and one boot prefetch line (`src/bootprefetch.js:14, 30`). No signpost, no map circle, no gate, no catalogue row: a child on a normal address never sees it. Lazy chunk: one `loaders` line in `src/world/areas.js` (`:24` onward, the Moon's, Garden's and Upstairs' lines are the models) plus its `AREA_ENTRY_MODULES` line, with the jobs recipe added to `PLACE_LOADERS` (`src/jobs/places/registry.js:5`) and `JOB_PLACES` (`src/jobs/jobflag.js:17`) in slice 2.

**Editions line** (`features/editions.json`; a new feature needs it or `test/editions.test.js` fails, CLAUDE.md "Rules"). Drafted to match the neighbouring `den-upstairs` shape (`editions.json:48`); **not added by this PR**:

```json
{"id":"place-greatwall","kind":"place","desc":"The Great Wall ridge: a wall walk, three beacon towers and a lamp relay","area":"greatwall","switches":["?greatwall"],"default":"off; ?greatwall=1 turns it on","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not started; flagged slice, no catalogue row"}
```

**Manifest.** `features/worlds.json` is one row per world (`docs/new-world.md`). A flagged place with no catalogue row follows the Upstairs: an entry in `KNOWN_GAPS` for each table it rightly has no line in, each with a written reason (`test/worldmanifest.test.js:58, 61-67`), a test-file edit done in slice 1, not here.

## 8. Save: none expected (and the flags for the owner)

**Slice 1: none.** The relight state, the scroll, the magpie and the plate are all in the walk's memory. No `walks` key (the place counts no walks: `countArea: false`, as the Garden does, `src/progrecords.js:40-41`, `worldmanifest.test.js:72`), no `STORY_PLACE_IDS` record, no sanitizer change, no journal page, no find, no outfit. `docs/save-format.md` is unchanged and **the flat-trace fixtures (`test/fixtures/flat-trace.*.json`) stay byte-identical** (the place is reachable only by its flag).

**Flags for the owner** (all would be a save change and wait for the owner's yes, CLAUDE.md "Ask the owner first", item 1):
1. **Jobs may write the save.** The job part of the saved game holds "which job each place did last, how often each job was done" (`src/jobs/jobsave.js:1`), and `last` "may now name any job place" (`:7`). If the Wall's four jobs run through the ordinary job runner in a place listed in `JOB_PLACES`, finishing one may record a new job id there. **[Not verified]**: whether the runner can run walk-scoped. Slice 2 must prove it **before** listing the Wall in `JOB_PLACES`; if it cannot, the jobs stay as walk-scoped "things to do" in the area's life (Aurora's way) until the owner decides.
   **Slice 2 result (2026-12-18, read in code, no save change needed):** the ordinary runner would write the save on a finish (`recordJobDone`, `jobsave.js`: `jobs.done[jobId]` and, for an id in `LAST_PLACES`, `jobs.last[place]`; `JOB_PLACES` listing also needs a `JOBS_KEY` bump), and it is not walk-scoped. So slice 2 keeps the two actor-free jobs (relight, carry) and the needs-two gate walk-scoped in the area's life (`greatwalljobs.js`, `greatwalllive.js`; pinned by `test/greatwalllife.test.js`): no `JOB_PLACES` line, no save, no network. Slice 3's follow-the-magpie job can stay walk-scoped the same way (D6 default).
2. **A real world** needs `defaultState().walks.greatwall` (without it the walk count "becomes `NaN` for good", `docs/new-world.md`, "The hand tables the test checks"), a possible `STORY_PLACE_IDS` entry, and its Winter Lights third (section 4).
3. Any collectable (a scroll find, a wall-keeper charm) or "`[LEAD NAME]` remembers you".

## 9. Postcard: facts, all "check against a reliable source"

The research's postcard fact (`landmarks-pack.md:33`): the wall is **many walls, built and rebuilt over centuries by different dynasties**; **beacon towers passed warnings by smoke and fire**; and the myth to correct, that it **cannot be seen from space with the naked eye**. **Each of these is the research's recollection ("my general knowledge", `:5-7`), and each must be checked against a reliable source before it goes on any card.** This page adds no facts of its own: no length, no dates, no dynasty names. Other flags for a source-and-native-speaker review, all from recollection: any magpie symbolism (I recall it is a bird of good news in Chinese tradition; **check**); any writing on a plaque or banner (**no characters are drawn unless a native speaker supplies and reviews them**); the tower and gate shapes (cat-scale and inspired, never a copy of a particular named section). Legal remarks about image rights are not advice (`landmarks-pack.md:5-7`).

## 10. Size, triangles and start-up

- **Start-up growth: 0 kB.** The recorded start-up is **625.93 kB** with 0.5 slack (`test/fixtures/startup-kb.json`); the 720 kB ceiling is untouched. Everything is a lazy chunk; the flag module and the prefetch line are well under 0.1 kB gz.
- **The chunk [J]:** plan and parts 4 kB, relay show 1.5, jobs 3, life (magpie, hares, lamps) 3, words 1.5: **about 13 kB gz**, far under `AREA_GZIP_CEILING_KB` 110 (`scripts/buildjson.mjs:54`). Not a staged world.
- **Triangles [J]:** heightfield about 5,400 (96 x 28 m on a 1 m grid), wall modules about 2,900 (24 x 120, instanced: one geometry in the budget count, 3,000 counting every instance), four towers about 3,600, garden court about 1,500, pines (about 40 x 80) 3,200, far silhouettes about 500, lamps and braziers about 600: **about 17,000 built, 19,000 with the +12% ruling the budget file uses**, in about **12 meshes, 4 casters, 4 draws**. For scale: the Garden's row is 16,000 and Snowville's 47,400 (`area-budgets.json`). A new area needs its own row in that file (the Moon's note shows the format); slice 1 measures and records. The iPad 7 is graphics-bound, and fog plus flat silhouettes keep it light; **no haze or transparent layers beyond the far ridges** (`world-pack-ideas.md:139` rates fill-rate as the costly item).

## 11. Test plan: "a walk simulation that cannot get stuck"

A new area, so new files are right (CLAUDE.md "Rules": the row-in-the-contract rule is for beauty passes): `test/greatwall.test.js` and `test/greatwallrelay.test.js`. All pure Node, no browser.

1. **The never-stuck flood** (the strongest test; `test/helpers/flood.js:1-6` is a 0.5 m four-neighbour flood from a start, `snowvilleskis.test.js` the model): from the spawn, flood the deck, the stairs, the three beacon platforms, the court and the shoulder using the area's own colliders and bounds; assert **every free point is reachable**, every beacon spot, the scroll stand and shelf, the magpie's five perches' follow spots, the plate and the court stair are free and reachable, no dead end smaller than the cat, and **the parapet line is closed** (no cell outside the deck is reachable from the deck except by a stair).
2. **A seeded random-walk bot** (200 seeds, 300 simulated seconds, random keys and Interact): after every step she is on a free spot inside the bounds and can still reach the next beacon; the relay can be triggered in any order.
3. **Parapet containment:** from each deck module, push at every heading and for 5 s at full speed: she never leaves the deck.
4. **The relay is pure:** `relayAt(k, lit)` is finite for NaN, negative, huge and fractional `k`; monotone in `k` (a lamp never dims during the show); every lamp is lit after the show; reduced motion gives the end state; the same `k` gives the same answer (Snowville's `showAt` tests are the model).
5. **Needs-two gate:** with one cat the portcullis is absent; with two, the pure rule opens on both marks held for `hold` and always lets the job go on after `TWO_GIVE_UP` (`needstwo.js:41`).
6. **Camera:** with the Wall's cap (if the shared option exists), a stream of pitch-down input never goes below it; with the Wall off `PITCH_MAX` is 0.85 exactly.
7. **Gates:** `KNOWN_GAPS` entries with reasons, the editions line, the budget row, both word sets, the htmlsink scan (no player text near HTML, no new interpolation), `typecheck`, `filesize`, `fnlength`.
8. **Pictures** at 960 x 540 and 390 x 844 from `tools/verify` (`scripts/record-page.mjs`) before slice 2 merges. **Not covered by any test:** how high it *feels* on a phone, the stair camera, and whether the parapets are tall enough for an anxious child.

## 12. Slices (weights as in `lanes.md`)

`test/fixtures/ops/lanes.md` names lane E7 ("design docs only") but **does not define a weight scale** (I read it, it holds no weight definition); I use the Skyreach page's scale (`2026-12-09-skyreach-design.md` section 11, from `aurora-bay-design.md` section 9): **1 = about a day, 2 = two days, 3 = three to four days, 4 = a week**. Each slice is one pull request behind `?greatwall=1` with a picture sheet. Total weight **9**, about the research's 11 builder-days (`landmarks-pack.md:31`).

| Slice | What | Weight | Done when |
|---|---|---|---|
| **1. Layout** | the plan file; the heightfield; the instanced wall modules; four towers and stairs; the garden court; the fog, sky and far silhouettes; the flag, loader, entry-module, manifest `KNOWN_GAPS`, editions line and budget row; the **never-stuck flood** and the parapet test (tests 1, 3, 6). Walkable, nothing lights yet | **4** | the owner can walk the whole wall by address; a picture sheet; flood green |
| **2. Life** | the beacons, `relayAt`, the lamps and the finale; the sky warming; the magpie, hares, chimes and wind; the two jobs that need no actors (relight, carry) and the needs-two gate; reduced motion; lite rung; the random-walk and relay tests (2, 4, 5); the jobs-save check of section 8 flag 1 | **3** | the relay works end to end on keyboard, pad and phone; a film |
| **3. Story** | the lead (name from the owner, native speaker), the follow-the-magpie job, the walk-scoped arc, the postcard (once sourced), the guidance nudges and words lint, one iPhone run. **Stop at the owner's yes** for anything saved (section 8) | **2** | a child can finish the story in one walk; nothing is saved |

## 13. Attacks and answers

1. **"Height anxiety."** [J] The parapet is 1.3 m with a continuous collider, the camera cap keeps the parapet between lens and drop, fog hides the slope, and there are no leaps. Judge from the phone film before slice 2.
2. **"A long thin walk is boring: a corridor."** [J] The weakest half. Answers: the south shoulder and the court make three levels, the relay turns the walk into a build-up, the magpie and hares give life; the fun-on-the-fifth-visit risk is real (one relay, then done), so the lamps' finale must be good enough to replay, and the owner's film review decides.
3. **"Can she be stuck?"** No: stairs are ground, the plate gate is absent solo and gives up at 90 s, and tests 1 to 3 prove it.
4. **"Cultural care."** [J] A wall is a national symbol: the place is inspired, never a copy; no real writing without a native speaker; facts sourced (section 9); the name set with a native speaker (section 6).
5. **"Beacons are a warning system."** Reframed as a greeting (section 6); the owner decides how the postcard says it (D5).
6. **"Co-walk."** Two cats may light different beacons; the relay is a pure function of the last start time, so a late second cat sees the right state.
7. **"Did you verify the claims?"** The files and lines cited were read this session. **Not verified:** the chunk's real size (slice 1 measures), whether the magpie mesh can be imported without the story chunk, whether jobs can run walk-scoped (section 8), gamepad and Board button fit.

## 14. Decisions for the owner

- **D1.** Build the first slice as a **flagged, save-free, no-catalogue place** (default) or wait. **Likeliest to change:** making it a real world with a map circle (needs the save keys of section 8).
- **D2.** The relay is a **pure scene** (`relayAt`) that **earns no Winter Lights sparks** in the slice (default); wiring sparks needs a catalogue row and a saved key. **Likeliest to change:** the owner may want sparks from day one.
- **D3.** The camera's lower pitch cap is **shared with Skyreach** (one decision for both). The Wall follows whatever Skyreach D3 picks; if Skyreach is never built, the Wall needs the same one-line option or the per-frame correction itself.
- **D4.** The lead's name `[LEAD NAME]` is chosen **with a native speaker**, not by a builder, before slice 3.
- **D5.** How the postcard treats beacons' real purpose (greeting-only, or the sourced warning fact told gently) and the exact facts (section 9).
- **D6.** Jobs: walk-scoped "things to do" (default if the check of section 8 flag 1 fails) or ordinary place jobs (if it passes).
