# The Highland Loch: a misty glen, a stone bothy and a lamb to bring home (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-scottish-highlands`. Docs only: nothing in `src/`, `test/`, `features/` or `scripts/` changes. No spec mentioned a loch, glen, bothy or the Highlands before this one (`grep -ril "loch\|bothy\|highland" docs/superpowers/specs`, 2026-12-10). The place is our own invention, inspired by Scottish glens in general: no real named loch, hill, clan or building. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck.

Tags: **[E]** read in code or a doc this session (file named), **(est.)** my estimate, not measured, **[J]** my judgment. Pictures (flat 2D paintings of layout, mood and sizes, not the game's renderer or final art): `docs/superpowers/specs/img/scottish-highlands/glen.png` (the glen from above), `bothy.png` (the bothy at dusk), `stones.png` (the stepping stones in mist). The page that paints them is `tools/verify/highland-mockups/verify-highland-mockups.html` (gitignored by `verify-*.html`), drawn with `scripts/record-page.mjs` and the headless shell.

`test/fixtures/ops/lanes.md` lists "new worlds or places" under "never start these (owner)": this doc starts nothing. **Whether to build is the owner's call**; my recommendation is below.

## 0. Verdict: **build with changes** (late, small, and only on a reuse budget)

**Recommendation [J]: build it, but late in the ladder (after Harvest Hollow and the worlds already queued), small (about 70 x 74 m), and by re-using the Moor's own pieces. If the owner wants no save step at all, the cheaper fallback is a north wing of the Moor, not a new world** (section 8).

Reasons, in one read:

1. **Most of the nouns already exist, so a copy would be a waste.** Heather, tors, a stream, stepping stones, a log bridge, a lake and a plank bridge are all in the Moor and the Pines today (section 2). A "Highland" world that only repeats them is a re-skin. The verdict is "with changes" because the changes below are the *only* reasons to build.
2. **What is genuinely new is three things, and they fit together** [J]: (a) **mist as the place's main weather**, which comes and goes on a slow cycle and *hides then reveals* a crossing; (b) a **bothy**, a small unlocked stone shelter with a peat fire, a lamp and a tidy-up custom, which is a cosy *interior-and-doorstep* place the Moor does not have (the Moor's camp and the House are the nearest); (c) a **soft, quiet palette** (pearl, rose, heather-violet) that none of the nearby worlds use.
3. **It has one clear moment.** "Light the lantern and the stones appear" (section 4) is the whole game of the place, and it is built from kits that ship (carry, follow, jump, a swim-safe deck).
4. **It is cheap if it stays small.** About 9 builder-days (est.), size S to M, no new movement state (section 6).
5. **Why not build it now.** Seven or eight worlds are already designed ahead of it, and `docs/superpowers/specs/2026-12-09-world-build-ladder-design.md` section 2 says the map chunk has **1.7 kB left** for every new circle. A world that is "the Moor again, in mist" is the first to wait.

**Cut from the pitch, and why:** *red deer you can walk up to* (far off only, section 3); *any fishing, boat or loch swimming game* (the Pines, Docks and Fjord Harbour have water play; the loch is for looking at and crossing); *a long hill climb* (the Hill Path owns climbing); *a third bridge* (two crossings are enough).

**When to say no instead.** If the owner would rather not add a world that is 60% familiar, the right answer is to *borrow only the mist*: a `dayLook` mist look for the Moor's north edge (section 8, option B). That costs about 3 builder-days and no save step.

## 1. What it is, in one paragraph

A still loch sits in a narrow glen between two heather slopes, under a soft sky. At the loch's east shore stands a small stone **bothy** (a plain shelter hut: a stove, a peat fire, a bench, a lamp on a hook). Its lantern has gone out, and a lamb has strayed over to the far side. A slow **mist** rises off the water, covers the **stepping stones** and the **footbridge**, then thins and lifts again, over a cycle of a few minutes. The cat fetches the bothy's lantern, lights it at the peat fire, and **carries it across the water**: the mist opens round the lantern, the next stones show, the lamb is found and walked home. Red deer stand far off on a ridge and never come close. The whole place is a handful of calm minutes. Nothing is dark, nothing chases, nothing can be fallen into.

## 2. What is NEW against the five nearest places (and the overlap, honestly)

Evidence tags: the Moor and Pines from `src/world/moor.js` and `src/world/pines.js`; Fjord Harbour from `docs/superpowers/specs/2026-12-09-fjord-harbour-design.md`; the Hill Path from `…-hill-path-design.md`. **"Bamboo Mist" is not a document in this repository**: I found only the Hill Path's bamboo grove and "jungle mist" look (`docs/research/2026-12-08-world-landmarks-pack.md:60-65`; `hill-path-design.md` section 2). I treat "Bamboo Mist" as that look, and say so, so the owner can correct me [J].

| Thing in the pitch | Moor | Pines | Fjord Harbour (spec) | Hill Path (spec) | Bamboo Mist look | Highland Loch |
|---|---|---|---|---|---|---|
| Heather slopes | **Yes** (open heather moor, tors, gorse) [E] `moor.js:21-27` | no (dark pines) | no | no | no | **overlap**: re-use the Moor's heather ground tint and grass hooks |
| Stepping stones | **Yes**: 14 broad stones over `river-south` [E] `moor.js:85-100` | no | no | no | no | **overlap**: re-use the builder; new place's stones sit in a *burn*, fewer (5) and bigger, and are the verb |
| A bridge | **Yes**: the fallen-log bridge [E] `moor.js:73-83` | **Yes**: plank bridge to the island [E] `pines.js:10` (`BRIDGE_DECK`) | a ferry, not a bridge | no | no | **overlap**: a short plank **footbridge**, as the Pines'; no new mover |
| A still lake / water | **Yes**: a 106 x 58 m lake with the island view [E] `moor.js:104` | **Yes**: lake and bay with the island [E] `pines.js:12-17` | **Yes**: a fjord with a ferry | no | no | **overlap on water**; new: a *small* still loch (about 40 x 26 m) with a mirror look and no swimming play |
| Water stops the cat, a deck lets it over | **Yes** (v19) [E] `moor.js:47-60` | Yes | Yes | n/a | n/a | **same rule**, and the same flood-fill test proves it (section 9) |
| Mist / haze | no | no (forest floor shafts instead) [E] `pinesshafts.js` | a harbour mist (not specified) | **Yes**: jungle mist, as a fog tint | **Yes** | **partial overlap**: new is a *moving* mist (slow cycle) that gates a verb; the technique (a place's own `scene.userData.dayLook`, `src/weather.js:135-149`; a pure slot function like `eventsAt`, `src/world/greenhouseweather.js:50`) is existing |
| A little house with a fire | **A clan camp** [E] `moor.js:10` imports `addCamp` | the same camp | a harbour hut (not specified) | a tea house | no | **new look**: a stone bothy, one room, peat fire, lamp on a hook, doorstep. The cosiness idea is the Old House's, but this is a one-room outdoor shelter |
| Far deer | a "deer track" path only [E] `moor.js:323` (no deer animals found) | no | no | a fox | no | **new**: red deer as far silhouettes on a ridge (two or three, instanced, never reachable). A reindeer appears in the Fjord research as a visitor; no rig is checked here |
| A lamb | no (a rabbit warren) | no | no | no | no | **new to the wild places**; whether the Farm has a reusable sheep rig is **not checked** (`src/world/farm.js` exists); re-use it if so, else a small new one |
| Climbing a hill | the tors | no | no | **Yes**, the whole point | no | **not done here**, on purpose |
| Dusk / cosy light | Moor has dusk | forest | harbour lamps | lanterns on the path | no | **overlap on dusk**; new: the *rose and pearl* palette and a lantern *that clears mist* |

**Plain summary of the overlap:** about **half the ground** (heather, stream, stones, bridge, water that stops a cat) is the Moor's and the Pines'; the Fjord overlaps on "northern water and a quiet village mood"; the Hill Path overlaps on "mist" and "a lit path". **What is new** is: the mist as a *mechanic* that comes and goes, the lantern that clears it, the bothy, the far deer, and the soft palette. If the owner finds that list thin, that is a reasonable "do not build" and section 8 option B is the answer.

## 3. The place (picture: `glen.png`)

**Size and shape [J].** About **70 x 74 m**: a long narrow glen, north at the top. Smaller than the Reef (96 x 84 m) and about Snowville (80 x 72 m); close to Hollow's 60 x 60 m (`world-build-ladder-design.md` section 2). The cat comes in at the **south gate** from the Moor's north edge, on a path that climbs a little then runs along the east shore.

**The ground.** One vertex-coloured heightfield, like the Reef's seabed and Snowville's `snowY` ground (the Hill Path doc, section 3): heather slopes rise 4 to 6 m on both sides (gentle, never over 12 degrees), a floor of grass and a path in the middle. Zero extra meshes.

**The loch.** An irregular shape about **40 x 26 m**, one `createWater` surface (`src/render/water.js`, as the Moor's lake) with a *calm, mirror* look: no waves, pale reflection. Its burn runs out south. Water stops a cat (v19), so the places a cat crosses are **decks**, the same trick the Moor uses (`moor.js:47-60`).

**Two dry crossings; either is enough.**
- **The stepping stones**, south, across the burn: five broad flat stones (the Moor's builder, `STONES` shape, `moor.js:85-100`), close enough that no jump is needed (a walk-over, as the Moor's) and each deck record **no wider than the visible stone** (the Moor's rule, `moor.js:89-91`).
- **The footbridge**, north, over the loch's narrow neck: a short plank deck 1.6 m wide, as the Pines' (`BRIDGE_DECK`).
Either alone reaches the whole glen; the flood-fill test (section 9) proves it.

**Placed things (allowed list, so the art stays calm).** `bothy`, `peatstack`, `lantern` (hook and carried), `bench`, `stone`, `footbridge`, `fence` (a low dry-stone wall), `sheep-lamb`, `ewe`, `deer-far`, `heather`, `rock`, `birch` (a few), `reed`. Nothing else is added without the owner.

**The bothy (picture: `bothy.png`).** One small stone hut, about **5 x 4 m**, roof of dark slabs, chimney with a thread of smoke, a plain wooden door, two lit windows. Merged, about **1,200 triangles (est.)**. The inside is one room (a bench, a stove with a **peat fire**, a lamp hook, and a "leave it ready for the next walker" cue told by a stacked peat pile and a swept floor, with **no writing needed**). Real bothies are open shelters left for walkers to use and keep tidy [J, a general fact, **to check against a reliable source before any word of it is shown**]. The game uses the *kindness* of that custom (leave it ready for the next one), not any claim about a real place.

**The far deer.** Two or three **red deer** silhouettes on the north-east ridge, **outside the walkable ground**, drawn as one instanced mesh (about 60 triangles each) with a slow head-lift animation. They never come close, never flee, never give a job. Reduced motion: they stand still.

**Mist (section 5).** Not geometry: a fog tint plus two or three low drifting cards over the loch (about 24 triangles).

## 4. The signature moment: **light the lantern and the stones appear** (picture: `stones.png`)

The verb is not new, so there is **no new movement state**. It is a **carry** (the cat takes the bothy's lantern in her mouth, as the existing carry jobs do) done **across a place where the mist is thick**.

**How it plays [J].**
1. The bothy's lantern hangs unlit. The cat takes it from the hook (carry).
2. At the **peat fire** inside the bothy she "lights" it: standing in the glow for two seconds (the existing **hold-still / calm** feel; no timer shown, no fail).
3. Carrying the lit lantern, a **soft clear circle** (about 6 m) follows her in the mist: **the next stones and the next stretch of the bridge show clearly inside it**; further ones fade into pearl.
4. She crosses by the stones (or the bridge), finds the lamb on the west shore, and **leads it back** (the follow kind, the lamb walks a little behind her, slowing, never lost).
5. At the bothy door she **hangs the lantern on the hook**: the window lights, smoke rises and the mist lifts a little. The ewe calls, the lamb goes to her.

**Why this is not a puzzle or a danger.** The mist changes only **how far she sees**, never where she can stand. Every stone is always solid (deck, section 3). The clear circle is **a help, not a gate**: with no lantern she can still cross, she just sees less. There is no way to step off (water stops the cat before she reaches a drop), no timer, no counter, no fail screen. If a child puts the lantern down halfway, nothing happens: it stays lit where it is, and the next walk it is on its hook again [J, to match how other carry items reset].

**Kit it re-uses (all existing).** Carry and follow job kinds (`src/jobs/kinds.js:61, :69`); calm standing (`needstwo.js` `calm`); a fog `dayLook` (`weather.js:135-149`); the clear circle is the one new trick. A single scene fog cannot be cleared locally, so **the mist is drawn as cards plus a light far fog, not as scene fog**, and the cards fade by distance to the lantern in a cheap per-frame loop over about **12 cards** (est.). This is the one thing to prove in slice 1 (section 10, risk R1).

## 5. The mist: a slow cycle that never goes dark

**What it does.** A pure function of the walk's clock, like `eventsAt(clock, …)` in `greenhouseweather.js:50` [E]: `mistAt(clock, {reducedMotion, dusk})` returns a density 0..1. **Floor 0.15 and ceiling 0.85**: the glen is never fully clear and never fully hidden. A full cycle takes about **180 s** (rises over 50 s, holds 40 s, lifts over 60 s, clear 30 s), with the walk's first 20 s mostly clear so a child sees the place first.

**How it looks.** Colour **pearl** (`#dfe6e8` at the far edge to `#b7c6cc` over the water in `stones.png`), warmed to rose at dusk. **Never grey-black, never darker than the day sky** (anti-goal: nothing scary). The sky does not darken as the mist thickens.

**What it is allowed to hide.** Far shores and the farther stones, **never** the nearest five stones (the fog far distance never goes under **about 18 m**, so the next five stones always show) and never the bothy's lit window.

**Reduced motion.** A single fixed thin mist (density 0.35), no cycle, no drifting cards. The lantern's clear circle still works. **Sound:** a low wind and still water; no music box; no shout.

**Precedent [E].** A morning haze that thins over the first minutes: `greenhouseweather.js:50-62` (`haze` and `steam`, both `* (1 - sm(…, HAZE_LIFT, clock))`, both zero in reduced motion). A place's own fog look: `src/weather.js:135-149`.

## 6. The other things to do (all existing kits) and the cast

- **The cat** (any cat the child chose; no Highland-specific cat). **The lamb** ("Bramble", **placeholder**), **the ewe** (a calm sheep on the east slope), **the far deer**, **a heron** at the loch edge (one, still, an ambient bird; flies off if you come near, a few seconds, never a chase). Names are **placeholders**.
- **A small place job set** (two jobs; a third optional), in `src/jobs/places/glen.js`, checked against existing ones (they must not repeat the Docks' "carry up a crane" nor the Moor's job kinds, `src/jobs/places/moor.js`):
  1. **Stack the peat** (carry): three peat blocks from a heap to the bothy's stack. Calm, short.
  2. **Follow the heron** (follow): along the shore to a quiet spot where a **lost glove-sized thing** (a "bobbin" for the lantern's wick, a plain object) lies. No chase: the heron waits.
  3. *(optional, cut first)* **Count the stones** (search): five smooth stones along the shore; touching each makes a small ripple. Cheapest to drop.
- **Needs-two moment**: none. A two-cat moment would be a *seat/gate* kind and adds a shared-file edit in `src/jobs/needstwo.js`; **recommend none** for a first release [J].

## 7. Culture and tone: what we will and will not do (flag for the owner)

This place borrows a **landscape and a mood**, not a national identity. Rules (R1 to R8), each checkable by looking at a picture or reading a table:

- **R1: Nature first.** The land, the water, the weather and the animals are the content. People are not on screen at all (a ranger or shepherd could be a *voice line on a sign*, never a figure).
- **R2: No tartan, no flags, no crests, no kilts, no bagpipes.** No plaid on any prop, collar, cap, blanket or sign. No national flag or saltire anywhere. Sound has **no bagpipe**; the music is the shared calm bed, wind and water.
- **R3: No whisky, no drink, no distillery, no pub.** The bothy has a kettle at most, no bottles, no barrels, no "dram".
- **R4: No folklore monsters.** Nothing in the loch, no water-horse, no "legend" card. The loch is **just water**, because it keeps the place unscary and avoids an old-story overlay on a real country.
- **R5: No scary light.** The mist is pearl; the dusk is rose and blue; no night version; nothing dark in the glen (section 5). No thunder in this place.
- **R6: Names.** Plain English placeholders ("the Long Loch", "Bramble", "the bothy"). **No Gaelic place or personal names** are invented here; if the owner wants any, they come from a **native speaker's** check, as the Hill Path doc asks of its names.
- **R7: Real facts are labelled.** Anything said about real bothies, real red deer or real weather is **marked "check against a reliable source"** and **not shown to a child until checked**. No fact in this doc has been checked here.
- **R8: The animals are safe.** Deer never run in fear because of the cat; the lamb is never hurt or lost for good; the heron simply leaves.

**Honest limit [J].** I am not Scottish and cannot judge a Scottish reader's view. The place avoids the common clichés (R2 to R4) on purpose; **a Scottish reader should look at the three pictures and the word list before slice 3**, the same care the Hill Path asks.

## 8. Options, and what each costs

| Option | What it is | Save step | Cost (est.) | Recommend |
|---|---|---|---|---|
| **A. Own world `glen`** | the place in this doc | yes: one area id (`walks.glen`) and one story record (`glen`), **approved in principle** (docs/new-world.md; build-ladder section 4) | about **9 builder-days, S to M** | **Yes, late** |
| **B. A north wing of the Moor** | the mist, the bothy and the lamb inside the Moor's north heather (the Moor's north is "more moor: heather hills", `moor.js:38`) | **none** (a wing like Aurora's option B, `build-ladder` section 1) | about **5 to 6 builder-days** | the fallback if the owner will not add a 60%-familiar world |
| **C. Do not build** | nothing | none | 0 | fine if the owner finds the new part too thin |

**Why A over B.** A wing makes the Moor bigger, and the Moor is already the heaviest of the wild places; its own budget would bear the cost. A separate small place keeps the Moor's budget and gives mist its own `dayLook`. B is better if **no new save step** is the priority.

## 9. Manifest, switch, editions, size, budget and save (drafted; this PR adds none)

**Id `glen`**, switch **`?glen=1`**, region **`wild`** (with the Moor and Pines, `src/regions.js:28`) [E]. The id is free (`grep -n "glen" features/worlds.json` found nothing). Do not use `loch`, which is a water id in several places (build-ladder section 4).

**Slice 1, as the generator writes it** (`features/worlds.json`, the Hollow's row shape on PR #560's branch, per the Tulip Polder doc) [E]:

```json
{
  "budget": "staged", "flag": null, "gate": null, "id": "glen", "jobs": null, "map": null,
  "modules": ["src/world/glen.js"], "nameKey": null, "region": null,
  "storyPlace": false, "storyRecord": null, "walksKey": null
}
```

**`features/editions.json`, slice 1:** `{"id":"world-glen","kind":"feature","desc":"The Highland Loch (slice 1: the place only)","switches":["?glen"],"default":"off; ?glen=1 starts a solo walk there (a dev switch, not in the menu)","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not built"}`. At release it becomes a `place-glen` line, as `place-snowville` (`features/editions.json:18`).

**At release (slice 3):** `jobs` `src/jobs/places/glen.js`; `map` `{ "node": "glen", "table": "GATE_PLACES" }` **or** a road from the Moor's north edge (`GATEWAYS`, `src/worldmap.js`): **recommend the road**, since the glen is "over the Moor's north hills" and the Moor's edge already says "north is more moor: heather hills" [J]. `nameKey` `CATALOG.areas.glen.name`, `region` `wild`, `storyPlace` true, `storyRecord` `glen`, `walksKey` `glen`. Then every hand table in `docs/new-world.md` "The hand tables the test checks" (`AREA_LOADERS`, `CATALOG.areas`, `defaultState().walks`, `STORY_PLACE_IDS`, `PLACE_STORIES`, `REGIONS`, `LAYOUT`, `ICON`, `JOB_PLACES`, `PLACE_LOADERS`, the place pictures).

**Save cost.**
- **Slices 1 and 2: none** (the generator adds no catalogue row, walks key or save change).
- **Slice 3: one step**, "next free" = `SAVE_FORMAT` on `main` at that merge plus one (today `SAVE_FORMAT` is **12**, `src/saveformat.js:10`; rule 3 of `world-build-ladder-design.md` section 3; no number is reserved). It adds **`walks.glen`** in `defaultState().walks` (`src/progsanitize.js`; without it "the walk count becomes NaN for good", `docs/new-world.md`) and **`'glen'`** in `STORY_PLACE_IDS` (`src/placestory/save.js:22`), plus the previous `save-keys` entry byte for byte plus those keys and the `docs/save-format.md` line. **Approved in principle** by the lane plan of 2026-12-09 (build-ladder section 4, last paragraph).
- **Not planned, each would be "save change: the owner's yes":** a keepsake to wear or put in the den (a "bothy lantern"), a saved "lamb is home" beyond the story record, a remembered mist state. All of them are cuttable.
- The jobs' progress rides the existing jobs record [J: confirm in slice 2 that a new `JOB_PLACES` id needs no new key]. `test/fixtures/flat-trace.*.json` stay byte-identical: nothing here touches flat-ground physics.

**Size (est., measured in slice 1 and set at measured +12%, the Farm's and Market's ruling).**

| Item | Triangles (est.) | Meshes | Draws |
|---|---|---|---|
| Ground (heightfield) | 6,000 | 1 | 1 |
| Loch and burn (one water surface) | 400 | 1 | 1 |
| Heather (instanced tufts, the Moor's helper) | 6,000 | 1 | 1 |
| Bothy (merged) | 1,200 | 1 | 1 |
| Stones (5) and footbridge | 600 | 2 | 2 |
| Rocks, birch, reeds, wall (instanced) | 4,000 | 4 | 4 |
| Lamb, ewe, heron, deer (3), lantern | 2,000 | 6 | 6 |
| Mist cards (12) | 24 | 1 | 1 |
| **Whole place** | **about 20,000** | **about 17** | **about 17** |

For comparison, Dune Oasis is under 20,000 and the Great Wall 17,000 to 19,000 (`world-build-ladder-design.md` section 2). **Lazy chunk about 25 to 35 kB gz (est.)**, one stage, under the ordinary 110 kB per area. **Start-up growth: 0** (a lazy world; only data rows in the start-up tables, each about 0.1 kB). **iPad 7:** the heather and the water are the only costs; heather is instanced as in the Moor, and the loch is one surface, so it should sit below the Moor [J, to measure in slice 1].

## 10. Slices (weights as builder-days; all behind `?glen=1`)

| Slice | What | Done when | Days (est.) |
|---|---|---|---|
| **1. Layout** | The generator seam (`scripts/newworld.mjs`), the ground, the loch, the burn, five stones and the footbridge as decks, the bothy shell and the south gate. The mist as a fixed thin fog (no cycle yet). | The flood-fill test shows either crossing reaches the whole glen; pictures; size measured; **R1: prove the lantern's clear circle** can be done with cards (below) | 3 |
| **2. Life** | The mist cycle (`mistAt`), the lantern's clear circle, the lamb, ewe, heron and far deer, the peat fire and the bothy room, sound (wind, water, a distant bleat). | A scripted walk from the gate to the bothy through every mist level, no stuck point; reduced-motion look | 3 |
| **3. Story** | "The Lantern for the Bothy" in four short stages, two place jobs, the map road, the save step (area id and story record), the editions place line. | The story ends in the lit bothy; the full gates; **HQ reviews the save step**; pictures to the owner | 3 |

**The story (slice 3), "The Lantern for the Bothy," four stages, one a day** [J]:
1. *A bleat in the mist.* The bothy's lantern is out and a lamb is calling from the far shore. (Take the lantern.)
2. *Fire and flame.* Light it at the peat fire. (Hold still by the fire.)
3. *Over the stones.* Carry it across; find Bramble; lead her back. (The signature moment.)
4. *A light in the window.* Hang the lantern; the ewe comes; the bothy is ready for the next walker. The cat gets a **small thing to keep that needs no new save key** (only the story's "done" mark).

Each stage can be played in under three minutes and is **skippable by walking away**: the place stays the same and the story waits.

**Risk R1 (the lantern's clear circle).** One scene fog cannot clear a circle round the lantern. The plan is **not** scene fog in the glen: the "mist" is **about 12 soft cards** hovering over the water, which fade by distance to the lantern, plus a very light far fog. If the cards look wrong in the real renderer, the fallback is **no clear circle**: the lantern only warms the near stones (a glow disc), and the mist cycle alone does the work. The place is still good without the circle. **Decide with a picture in slice 1.**

## 11. Test plan: a walk that cannot get stuck

- **Flood-fill** from the spawn over the walkable ground, as `test/moor.test.js` does: with the footbridge removed the whole glen is still reached by the stones, and with the stones removed by the footbridge. With both removed, the far shore is **not** reached (so the decks really are the way).
- **The mist is never dark and never hides the next five stones**: a unit test of `mistAt` (floor 0.15, ceiling 0.85, reduced motion fixed at 0.35) and a test that the fog far distance never goes under 18 m.
- **Deck width**: each deck record is no wider than its visible stone (the Moor's test rule).
- **The story** cannot be failed: every stage's step is reachable in the scripted walk with the lantern dropped at any point.
- **No scary content**: a source test that the place has none of the words or props the culture rules (section 7) forbid (`tartan`, `flag`, `whisky`, `bagpipe`, `kelpie` as a start), using `readSource` from `test/helpers/readsrc.js`. Beauty-pass rows later go in the area's `*.contract.test.js`, not a new file.

## 12. Attacks on this design, with answers

1. **"It is just the Moor in mist."** True of the ground, and the doc says so (section 2). The answer is that the *mist-as-mechanic*, the lantern and the bothy are the new part, and that option B (a Moor wing) exists for exactly that objection.
2. **"Carry-a-thing-across-water is the Docks' D2/D3."** Yes in kind (`src/jobs/places/docks.js`). What differs is *what is carried* (light, which changes what you see) and that nothing is chased. Honest rating: repetition **medium**; the story's four stages and the lamb follow are the answer.
3. **"Mist will hurt frame time or the look on the iPad 7."** Cards are cheap (12 quads); measure in slice 1. The fallback is fixed mist.
4. **"A Scottish reader may find it a cliché."** Possible. R2 to R4 remove the usual ones, and slice 3 waits for a native reader's look (section 7).
5. **"A map chunk with 1.7 kB left."** One more circle is about 0.2 to 0.3 kB (est.); not the first to run out, but a reason to build late and to sequence map PRs one at a time (build-ladder rule 4).
6. **"Real-fact risk."** Nothing real is stated to a child unchecked (R7).

## 13. Decisions for the owner

| # | Question | My recommendation and why |
|---|---|---|
| D1 | Build at all? | **Build with changes, late.** The ground is half familiar; the mist-and-lantern moment is worth one small world, but not before the queued ones. |
| D2 | Own world (A) or a Moor wing (B)? | **A**, unless "no new save step" is the priority; then **B**. |
| D3 | The id and switch | `glen` and `?glen=1`; avoid `loch`. |
| D4 | The lamb: re-use a Farm animal rig? | Look at the Farm's sheep first (not checked here); a new small rig only if none exists. |
| D5 | Names: placeholders (Bramble, the Long Loch) or ask a Scottish reader? | **Placeholders now, a reader before slice 3.** |
| D6 | A keepsake (a bothy lantern to wear or keep)? | **No** for release 1: it needs a catalogue id and a save step of its own. |
| D7 | Where is it on the map? | A **road from the Moor's north edge**, region `wild`. |

## Pictures (gitignored under `tools/verify/`; copies in `docs/superpowers/specs/img/scottish-highlands/`)

- `glen.png`: the glen from above, about 70 x 74 m, with the two crossings, the bothy, the lamb's shore and the far deer.
- `bothy.png`: the bothy at dusk, in rose and blue, with a lit window, the lantern on its hook and peat smoke.
- `stones.png`: the stepping stones in mist, with the lantern's warm circle round the cat, the far stones fading.

Regenerate: `node scripts/record-page.mjs --url file://$PWD/tools/verify/highland-mockups/verify-highland-mockups.html --out tools/verify/highland-mockups --shots glen,bothy,stones --size 960x540`.
