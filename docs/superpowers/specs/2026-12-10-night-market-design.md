# The Lantern Night Market: a Taipei-inspired evening world of stalls, steam and paper lanterns (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-night-market`. Docs only: nothing in `src/`, `features/`, `scripts/` or `test/` changes. The idea is
the owner's brief: an evening night market in the spirit of Taiwan's (narrow lanes under strings of paper lanterns, steam from stalls, a quiet
temple-step corner, a rooftop of water tanks and washing), where the cat's job is to find the stall cat's lost bell. Players: a girl of 11 and a
boy of 9; gentle, no fail screen, no way to be stuck. The place is our own invention, **inspired by night markets in Taiwan and elsewhere in East
and Southeast Asia in general**: no real named market, street, temple, stall, brand or person, and no real landmark in the skyline.

Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment, **(est.)** an estimate to be measured. Facts about real
night markets are my recollection, never checked this session: **verify before anything goes on a card** (section 12).
Pictures: `tools/verify/night-market/*.png`, drawn by the throwaway page `tools/verify/night-market-mockups.html` with
`scripts/record-page.mjs` (the pictures are gitignored, `.gitignore:76`; the page is not committed). They are flat 2D paintings of composition and
sizes, **not** the game's renderer or final art.

## 0. Verdict: **build with changes**: small, always evening, tight; not first

**One-line recommendation: build it, as a small postcard-sized world (72 x 60 m), after the ladder's current head (Harvest Hollow, then the
Polder), because it is the only place that is dark, warm and tight, and its verb is a new one (follow a chime by the lanterns' glow).**

The honest check first. The brief says "no earlier doc covers it". That is true of a *world*, but the code already has two night markets, and
the design must not pretend otherwise:

| What exists | Where | What it is | What it is not |
|---|---|---|---|
| **The Market Square at night** | `src/world/marketnight.js:1-12` (beauty pass 8) **[E]** | "after dark by the real clock (or `ctx.night`, or `?force=night`) the square becomes a lantern-lit night market": blue sky, stars, moon, glowing lantern strings and light pools, a stallholder's lamp at three stalls, moths, an owl, bats, a cat on a roof. No triangle or mesh added | **a mood on an open 42 x 44 m square, reachable only between 8 pm and 5 am** (`marketnight.js:22`, `clockNight`: `h >= 20 \|\| h < 5`). A child playing at 4 pm never sees it. No lanes, no second level, no steam, no story |
| **The Docks' south bank "night market"** | `src/world/docks.js:323`, eight `marketStall`s on a quay **[E]** | a row of stalls by the canal, in daylight | a name only; it is eight stalls in the day, with awnings to climb (`docks.js:327-335`) |
| The Moon, Lighthouse, Treehouse and Greenhouse "night" files | `lighthousenight.js`, `treehousenight.js`, `greenhousenight.js` **[E]** | each is the same clock-driven grade on its own place | none is a *place that is always evening* |

So the claim "dark and tight where the Market is a day-time open square" is **half right**: the Market already goes dark after 8 pm, but it stays
**open**, and it is dark only if the child plays late. The new world's value is therefore three things the Market cannot give:

1. **Always evening, by design.** The place is a place you *go to*, the way Snowville is always winter (`docs/new-world.md` and the Polder design
   make the same argument for a season). The existing night grade (`marketnight.js`) is the **model to reuse**, not a rival.
2. **Tight and three-storeyed.** Lanes of 2.8 to 3.6 m under strings of lanterns, then awnings at 2.4 m, then a roof at 5.4 m, all in 72 x 60 m. The
   Market is one level on 42 x 44 m of cobbles; the Rooftops are a world of roofs (I did not read its street level).
3. **A listening verb.** The cat finds the bell by following a chime and the lanterns' warmth, with no arrow (section 4). The Market's cheese job is
   `listen` then `follow` (`src/jobs/places/market.js:37,45`) **[E]**, so the step kinds exist; the place is built around them.

**The changes** (what this verdict trims from the brief's list, and why):

- **Cut: a ride.** None in slice 1 to 3. The optional washing-line basket (section 4.3) waits for the ride kit
  (`docs/superpowers/specs/2026-12-09-ride-kit-design.md`, branch `ride-kit-design`, open, not merged) **[E]**. The Ride pack's three rides already
  ship free (`2026-12-09-ride-pack-design.md` section 1) **[E]**, so a new ride here is a nice-to-have, not a reason.
- **Cut: every animal-product food, every game of chance, every ritual** (section 11).
- **Cut: a real, readable script on any sign.** Signs are shapes and pictures; player text is the game's own plain English.
- **Cut first if the budget bites:** the tea house terrace and the third job (section 7).

**When to say no instead.** Do **not** build the world if the owner would rather spend about 9 builder-days on a place with *more to do*, or if slice
1's real-renderer pictures show the lanes cannot hold a readable cat and camera (section 12, attack 2). The **cheaper alternative** is "Evening in the
Market": let the child choose the existing night grade at any hour (the code has `?force=night` already, `marketnight.js:23` **[E]**), about 1 day.
That gives the dark, warm look but none of the tightness, the steam, the roof or the bell. I rate it a fair stopgap and a poor substitute; the
choice is the owner's (D1).

**Effort: about 10 builder-days (est.), M**, three slices (section 9). Weights on the scale of the Paris design's section 13.

## OWNER READ REQUIRED BEFORE ANY BUILD

Nothing in this document is approved. Before a builder starts, the owner reads and answers:

1. **D1: build it at all** (verdict above), and where it sits in the world ladder (recommended: after Hollow and the Polder; never first).
2. **D2: the save step.** The Paris and Polder designs rely on a save step the owner *approved in principle*. **Night Market has no such approval.**
   Slice 3 would add `walks.nightmarket` and a story record (section 8). By `CLAUDE.md` ("a save change he has not approved still waits for him") it
   **needs the owner's yes**, or must be batched into the "one save step for 3 world ids" he approved on 2026-12-10 (if he adds this id to it).
3. **D3: the care rules of section 11** (no animal-product food, no ritual, no real script, no real skyline). They are mine, not his; he may want
   them stricter. Real-world facts on cards need a source and, for anything cultural, a reader from that culture.
4. **D4: the lead's name** (working name **Kumquat**, a fruit, an English word, no language to get wrong).
5. **D5: the way in** (recommended: a lane from the Market's back edge, `GATEWAYS` in `src/worldmap.js`; or a teleport gate).
6. **D6: night as a floor.** The place is never darker than a measured light level (section 12, attack 1). He sees the pictures first.

## 1. What it is, in one paragraph

A small, warm, always-evening night market, drawn tight. You enter by a gate arch at the south end and walk up a short lane into a long main lane
under strings of paper lanterns, between steaming stalls of plant food: noodles with greens, bean buns, sweet potatoes, fruit on sticks, shaved ice,
tea. At the crossing is the Lantern Square, a tiny junction with a lantern tree where **Kumquat**, the stall cat, sits. Steam Lane runs north to a
set of iron stairs that climb past awnings to a roof of water tanks and washing. A side alley leads to a quiet temple-step corner: a wide step, a
bench, closed red doors, one lantern. Kumquat's bell has gone missing, and you can hear it chime, faintly, now here, now there.

## 2. How it differs from the nearest places

| | Market Square (`market.js`) | Rooftops (`roofs`) | Docks' night-market strip | Lighthouse / Treehouse night | **Lantern Night Market** |
|---|---|---|---|---|---|
| Size | 42 x 44 m **[E]** (`marketplan.js` "THE SIZE") | 92 x 96 m **[E]** (Paris design, `ROOFS_BOUNDS`) | 8 stalls on a quay | the place's own | **72 x 60 m (est.)** |
| Time | day; a night grade 8 pm to 5 am | day | day | the clock | **always evening** |
| Space | one open square, stalls around a fountain | roofs, no street level | an open quay | the place's own | **lanes 2.8 to 3.6 m wide, three levels** |
| Light | sun, plus bulbs and pools after dark | sun | sun | the clock's grade | **strings of lanterns, steam, wet-floor sheen** |
| Verb | `listen`/`follow`/`sneak`/`carry` jobs | leaps, chimney nook | climb the awnings | none new | **follow a chime by the lanterns' glow** |
| Story | six missions, a baker | pigeon and nook | none | the place's own | **Kumquat's Bell, four stages** |

**Honest overlaps, and the answer:**
- *The Market's night grade.* Reused (sky, moon and fill colours, the pooled Points, `hash01` instead of `Math.random`), **not copied**: slice 1 lifts the
  grade into a function both worlds call, only if `marketnight.js` can be called without the walk's weather pool; otherwise this world writes its own small
  fixed grade. **[Not verified]** which.
- *Awning climbing (Docks, Market).* The roof is reached by **stairs the cat walks**, with awnings as an optional shortcut by hop, as the Market's
  `stallClimb` does **[E]** (`marketnight.js:13` imports it).
- *Rooftops.* One roof of 14 x 16 m (est.) with a three-step chain, **not** a second Rooftops. It borrows the Rooftops' leap rules and nothing else.

## 3. The place (picture: `plan.png`)

North up (north is -z, east is +x, the Farm's and Polder's convention). **Walkable box 72 x 60 m (est.)**, x -36..36, z -30..30. For scale: Market
42 x 44, Docks 76 x 80 (`docks.js:420`) **[E]**.

| Thing | Where (x, z) | Size | Notes |
|---|---|---|---|
| **Spawn: the gate arch** | (0, 27), south | arch of lanterns and a painted sign (a shape) | arrival signpost is the generator's |
| **Gate Lane** | x 0, z 8..28 | 3.2 m wide | lantern makers' row on the west side (colour only, 4 stalls), tea house terrace on the east |
| **Main Lane** | z 6, x -34..34, 68 m straight | 3.6 m wide | the spine; the lane view (`lane.png`) |
| **1. Noodle Row** | Main Lane x 2..14, stalls both sides | 6 stalls a side, 1.8 m each | steam from every stall (pooled soft Points), the first thing she sees |
| **2. Lantern Square** | (-14, 6), the Main/Steam crossing | 10 x 12 m (est.) | a **lantern tree** (a pole with a ring of lanterns) and Kumquat's stall; the story's start and end |
| **Steam Lane** | x -14, z -28..28, 56 m | 3.2 m | north-south; stalls to the north, the lantern makers to the south |
| **Tea Alley** | x 16, z -19..6, then east to the temple | 2.8 m (the narrowest) | quiet: no stalls, one tea stall at the corner |
| **3. The temple step** | NE corner, x 22..34, z -26..-17 | a step 1.2 m up, 12 x 9 m | wide shallow steps, closed red doors, one lantern, a bench (`temple.png`) |
| **4. The roof** | NW block x -34..-21, z -26..-12, y 5.4 | 13 x 14 m (est.) | three water tanks, two washing lines, pipes; reached by the **iron stairs** at (-17.5, -11): lane 0, mezzanine awnings 2.4, roof 5.4 (`roof.png`) |
| **Edges** | all four sides | tenement fronts 9 m, painted lit windows, no doors | a back wall of pipes, air-conditioner boxes and shutters; **never a drop**, the lane ends in a closed stall or a gate |

**The 4 spots worth walking to:** (1) Noodle Row, (2) the Square, (3) the temple step, (4) the roof. About 185 m of lane in one loop, 3 minutes at a
trot (est.). Every lane leads to a spot or a loop; there is **no dead-end lane shorter than 6 m**.

**Two cats in 2.8 m.** Co-walk puts a second cat in the same lane. 2.8 m passes two cats of about 0.8 m with a stall counter's depth to spare; the
partner is a **ghost that does not collide** where the game already does this (**[Not verified]** whether the partner
collides). If it does, the lanes widen to 3.2 m minimum, which costs about 4 m on the plan.

**How a tight place stays readable (the main risk, attack 2):**
1. **No solid canopy.** The "roof" of the lane is lantern strings and sparse cloth panels at 5 m: the camera sees through them. (A solid awning
   canopy would hide the cat from a high camera; this is the single most important rule.)
2. **The cat is the brightest warm thing at her level**: a faint rim light (the Market's night fill already gives her "a silver rim on her fur",
   `marketnight.js:4`) **[E]**.
3. **A floor of light.** Warm light pools under every string, and a wet-floor sheen (vertex colour, no new mesh) keeps the ground lit.
4. **Junctions every 10 to 12 m** widen to 5 m, so the camera never sits in a corridor for long.

## 4. What the cat does there

### 4.1 The signature: follow the chime (picture: `chime.png`)

Kumquat's bell has been lost for a day and still **chimes faintly** when something moves it. The cat finds it **by ear and by light**:

- A **chime** (a small bell sound) plays from the bell's hiding place, louder and clearer as she nears it. The sound needs positional or distance
  volume: **[Not verified]** whether the game's audio can set a volume from a distance; the fallback is a fixed-volume tick whose *rate* rises.
- The **lanterns tell the same thing in light**, so it works **muted**: within 9 m of the cat, each lantern's glow is
  `0.15 + 0.85 * smoothstep(14, 1.5, d) * (1 on the bell's side, 0.45 behind)`, `d` being the cat-to-bell distance (a pure function; the picture shows
  14, 6 and 1.5 m). At 1.5 m the three nearest lanterns glow full, one low chime sounds, and the **find** triggers.
- **No arrow, no goal line**, the world leading by itself, which is the owner's stated aim for this tier (the owner's note of 2026-12-04: keep goal
  arrows for now, the aim being the world leading without them). **It is a hint that always helps and never punishes**: going the wrong way only gives the dim, even lane.
- It uses the game's own `listen` and `follow` step kinds (`src/jobs/places/market.js:37,45`) **[E]**; slice 2 checks whether the **beacon** fields of
  those steps (`sight`, `sound`, `fx`) carry a moving chime or a new kind is needed. **If a new step kind is needed, the signature is slice-2 scope
  and the cost rises by about 2 days.**

**Why it is a verb and not decor:** it is an activity (walk, stop, listen, turn, walk) that needs no new controls, uses the dark as a feature
(the lanterns are the interface), and reads at once on a phone with no words. **Honest limit:** it is a *find* mechanic, not a challenge; the fifth
visit rests on the jobs and the mood (attack 3).

### 4.2 The other verbs (all existing kits, no new move)

| Verb | Where | Kit |
|---|---|---|
| Walk the lanes, sit on the temple step | everywhere | the walk, the sit pose |
| Climb the stairs, hop the awnings | Steam Lane to the roof | walked stair crossings (the Lighthouse's `crossings` of kind `'stair'`, `lighthousebeauty.js:824`, quoted in the Polder design) **[E]**; the awning hops are the Market's `stallClimb` |
| Carry a thing (a covered cup, a shirt, the bell) | the jobs, the finale | `carry` (`market.js:67`: `itemKind`, `autoDrop`) **[E]** |
| Push the bell out from behind the tank | stage 3 | the push/nudge the Market's finds and the Paris design's "push" use; **[Not verified]** which exact kit |
| Look at the market from the roof | the roof | the camera; the roof's whole reward is the view |

### 4.3 A rooftop ride (optional, cut by default)

A **washing-line basket**: a basket on a pulley from the roof to Lantern Square, a path ride in the ride kit's shape (`pathride.js` + `rideleap.js`
+ the kit's glue, branch `ride-kit-design`) **[E]**. It would be a short, slow, level ride with a "Hop off" on both ends. **Not in any slice.** If the ride
kit merges and slice 2 has measured room (a ride needs about +1 mesh and +1,000 triangles, est.), it is a fourth, optional job-sized addition. The
Fairground and Docks already have rides; this world does not need one.

## 5. The arc: "Kumquat's Bell", four stages, one a day, told alone

The lead is **Kumquat**, the stall cat: round, cream with orange patches, a red collar with an empty ring where the bell hung. She is **not** a clan
cat (no clan words, no ranks) **(J)**: the picture `lane.png` shows her small ahead of the player, dotted ring round her as the game's goal marks do.
Four stages, in the game's pattern of one stage a day (the Paris and Polder designs' pattern), each one finishing in one short walk. Cues
(sight, sound, fx) and words in both word sets are slice 3's.

1. **A quiet collar.** Kumquat pads up and her collar makes no sound. A faint chime from Noodle Row. The cat follows it to a crate under a stall;
   there is only the **red ribbon** that tied the bell. (The first use of the chime.)
2. **The chime goes up.** The bell had fallen into a **washing basket** that a neighbour hauled up on a rope to the roof (a warm accident; no
   villain; nobody is blamed). The chime now comes from above. The cat climbs the stairs, past the awnings.
3. **Among the tanks.** On the roof the chime is behind the middle tank. The lanterns below glow toward it. She nudges the bell out from behind the
   tank's ladder foot; it rolls and **chimes** down the drainpipe.
4. **Home again.** The bell ends in the Square's gutter grate. She **carries** it to Kumquat; the collar rings. A **lantern wave** runs from the
   Square along every lane (a pure `showAt(k)`, as Snowville's show; **reduced motion gives the end state**), and every stall's steam puffs once.
   The postcard (once the fact is sourced, section 12) is the arc's reward.

**No fail:** a stage that is left halfway resumes where it was; the chime never moves off the path she has already walked; and the hint is always
on.

## 6. Place jobs (three, after the story; the game's own step kinds)

Checked against existing ones (the Market's six, `src/jobs/places/market.js`): **[E]** step kinds seen: `listen`, `follow`, `sneak`, `carry`.

| Job | What | Kits | Overlap |
|---|---|---|---|
| **J1. Tea for the step** | carry a covered cup from the tea stall to the bench on the temple step, where a tired porter sits (a person, resting, not a ritual) | `carry` | a simple fetch; none |
| **J2. The loose lantern** | a paper lantern has come off its string and rolls; follow it, carry it back | `listen`, `follow`, `carry` | **it is the Market's cheese chase in a new coat**: first to cut |
| **J3. Washing day** | a shirt has blown off the roof line to a lane awning: carry it back up | `carry`, stairs | none |

If the owner holds the jobs, the arc and the place stand alone. J2 is cut first (section 0).

## 7. Cost, against area budgets and the start-up ceiling

The rule is the one every design cites: **meshes (draws) are the scarce resource, triangles are nearly free** (`docs/VISUAL-PASS.md`;
`test/budget.test.js` header) **[E]**. And `docs/beauty-backlog.md`'s rule for tight places: **lanterns as colour or shader only, no new meshes**
(its rows DCK-2, FRM-2, MKT-2 do light pools as merged no-cast quads) **[E]**. A *new* world has its own row, but this design keeps to that rule.

### 7.1 How the lantern field is built (about 90 lanterns)

| Layer | What | Cost |
|---|---|---|
| Lanterns | **one `InstancedMesh`** (about 90 of a 24-triangle paper lantern), per-instance colour for the glow, like the moon's hoops and the Reef's kelp **[E]** (`area-budgets.json` moon note) | 1 mesh, about 2,200 triangles, 0 casters |
| Light pools on the floor | **one merged no-cast quad mesh** (as MKT-2/DCK-2) | 1 mesh, about 400 triangles |
| Halos and steam | **pooled `Points`** (the weather pool's `soft` and `dot` kinds, `marketnight.js:34`) **[E]** | 0 meshes |
| Windows | one painted atlas on the tenement walls (a texture) | 0 meshes |

### 7.2 The whole place (all est., measured in slice 1 and set at measured +12%, the Farm's and Market's ruling)

| Thing | Triangles | Meshes | Casters | Notes |
|---|---|---|---|---|
| Ground (lanes, steps, stairs' treads, sheen) | 6,000 | 1 | 0 | one vertex-coloured heightfield |
| Tenements, back walls, roof block, parapets | 5,500 | 1 | 1 | the paint bucket (merged) |
| Stalls (14 at about 400) and awnings | 6,500 | 1 | 1 | merged |
| Stairs, rails, pipes, air-conditioner boxes | 2,500 | 1 | 1 | merged |
| Water tanks (3), washing lines, pegged cloth | 1,800 | 1 | 1 | tanks cast, cloth does not (2 meshes if split) |
| Temple step, doors, bench, eaves | 1,400 | (bucket) | | merged |
| Tea house terrace, low tables and stools | 1,200 | (bucket) | | merged |
| Lantern tree and gate arch | 800 | (bucket) | | merged |
| Lantern strings (cord) | 600 | 1 | 0 | noCast detail |
| Potted plants, crates, baskets, bicycles | 2,200 | 1 | 0 | noCast detail |
| Far-edge cards (lit tenement silhouettes) | 400 | 1 | 0 | no real skyline |
| Lanterns (instanced), light pools | 2,600 | 2 | 0 | section 7.1 |
| **Built place** | **about 31,500** | **11** | **5** | |

**Life** (counted separately, as the other places count theirs, `test/lifebudget.test.js` for Snowville [E]): Kumquat about 450 triangles (a villager's
pattern) plus 3 to 5 people at stalls (the jointed figure, `src/people/`) **[E]**, a pigeon pair on the roof, a washing line that sways (a vertex move
or a rotation of one group). About 4,000 triangles and 6 to 8 meshes of life (est.).

**Proposed row for `test/fixtures/area-budgets.json`** (a new row; no existing row raised): **meshes 22, casters 8, triangles 46,000** (est.), until slice
1 measures and sets it at +12%. For scale: Snowville 6 / 3 / 47,400, the Jungle 9 / 4 / 55,900, the Reef 25 / 2 / 46,200, the Market 280 / 210 /
62,000 **[E]** (`area-budgets.json`). The place is **well inside** the ceilings of its neighbours.

### 7.3 Start-up cost and the 720 kB ceiling (all lazy)

| Figure | Value | Source |
|---|---|---|
| Recorded start-up | **625.93 kB**, slack 0.5 | `test/fixtures/startup-kb.json` **[E]** |
| The ceiling | **720 kB**, not for raising | `CLAUDE.md` |
| This world's start-up growth | **about 0 kB (est. under 0.2 kB)**: a loader line, an entry-module line and a manifest row; the world itself is a lazy chunk | `docs/new-world.md`, `src/world/areas.js` header **[E]** |
| Area chunk | about 35 to 50 kB gzipped (est.) | ceiling `AREA_GZIP_CEILING_KB` = 110, `scripts/buildjson.mjs:54` **[E]** |
| Staged row | the generator gives a new world `stageCeiling: 65, totalCeiling: 150` (Polder design section 8, from `newworld.mjs` on PR #560's branch) | **[Not verified]** here: `scripts/newworld.mjs` is **not on `main`** (checked) |
| `npm run headroom` | decides at slice 1 | |

**This PR itself adds zero start-up**: it is one doc (and no `src/`). The start-up figure is unchanged at 625.93 kB.

### 7.4 Frame cost on the iPad 7

The iPad 7 is graphics-bound (cpu about 7.5 ms of a 40 ms frame in the Gorge, `world-pack-ideas.md:23`, quoted in the Polder design) **[E]**. The
place helps itself: a **tight** place has few things on screen, so overdraw is low. Its risks are the **glow** (additive transparent halos overdraw)
and the steam. The lite rung drops halos to one soft sprite per string and the steam to every third puff; the bare rung keeps only the instanced
lanterns (always on). Slice 1 ends with a frame-time reading before life is built.

## 8. Save: what is needed, and whose yes (a proposal)

| Change | Slice | Status |
|---|---|---|
| **None** in slices 1 and 2: the generator's world has no catalog row, no map place, no gate, no walks key, no save change (`newworld.mjs` header, per the Polder design) | 1, 2 | no save |
| `defaultState().walks.nightmarket` (`src/progsanitize.js`; without it the walk count becomes `NaN`, `docs/new-world.md`) | 3 | **save change: the owner's yes** (D2) |
| `STORY_PLACE_IDS` entry `nightmarket` (`src/placestory/save.js:22`) and its story record | 3 | **save change: the owner's yes** (D2) |
| The Postcard Album page | 3 | derived from the story record, no field |
| Jobs progress | 2 | rides the existing jobs record (**[Not verified]** that a new `JOB_PLACES` id needs no new key) |
| A keepsake to wear or put in the den (the red ribbon, a paper lantern) | not planned | **save change: the owner's yes** |

The format number moves by the one approved change (`docs/save-format.md`). **The flat-trace fixtures (`test/fixtures/flat-trace.*.json`) stay
byte-identical** in all slices (nothing touches flat-ground physics); if one would change, stop and report. This PR changes none.

## 9. Build order: three finishable slices (each one job, one PR, behind `?nightmarket=1`, ending with a picture sheet from the real renderer)

Weights: 1 = about a day, 2 = two days, 3 = three to four (Paris's scale). Total **9**, about 10 builder-days with checks.

| Slice | What | Weight | Done when |
|---|---|---|---|
| **1. Layout** | From the world generator (`scripts/newworld.mjs` once PR #560 lands, else `docs/new-world.md` by hand): `nightmarket.js` and `nightmarketplan.js` (the pure plan), the ground, three lanes, the square, the stairs, the roof, the temple step, stalls, tenements, the **instanced lantern field** and the fixed night grade, the flag, loader, manifest row, `KNOWN_GAPS`, the editions line, the budget row. **Never-stuck flood** (`test/helpers/flood.js`), the light-floor test, the budget measure. **No save.** | **4** | walkable end to end by address; a picture sheet (the six views of this doc, real renderer, desktop and 390 x 844); flood green; a frame reading |
| **2. Life** | The chime and the lanterns' warmth (the signature, pure `warmth(d)` plus sound), Kumquat, the people at stalls, steam, pigeons, the swaying washing, sound, the three jobs, reduced motion, the lite and bare rungs | **3** | the three jobs finish on keyboard, pad and phone with the sound off; a film |
| **3. Story** | The four stages and their cues, words in both word sets, the postcard (once sourced), the story record and `walks.nightmarket` (**the owner's yes first**, D2), the map place and road, the walk simulation | **2** | a child can finish the story over four days; one iPhone run |

If the owner holds the save step, slice 3 builds the story **without** the story record (it plays but does not remember), and the rest waits.

## 10. Manifest, editions and switch (drafted; **this PR adds none**)

**Id `nightmarket`**, switch **`?nightmarket=1`** (3 to 20 lowercase letters, a dev switch in `src/devworlds.js` per the generator) **[E]**.

Slice 1 row (`features/worlds.json`, the generator's shape):

```json
{
  "budget": "staged", "flag": null, "gate": null, "id": "nightmarket", "jobs": null, "map": null,
  "modules": ["src/world/nightmarket.js"], "nameKey": null, "region": null,
  "storyPlace": false, "storyRecord": null, "walksKey": null
}
```

At release: `jobs` `"src/jobs/places/nightmarket.js"`, `map` `{ "node": "nightmarket", "table": "STREET_PLACES" }`, `region` `"urban"`
(`src/regions.js:26`, with the Market and Rooftops) **[E]**, `storyPlace` true, `storyRecord` `"nightmarket"`, `walksKey` `"nightmarket"`; then every
hand table in `docs/new-world.md` (`AREA_LOADERS`, `CATALOG.areas`, `defaultState().walks`, `STORY_PLACE_IDS`, `PLACE_STORIES`, `REGIONS`, `LAYOUT`,
`ICON`, `JOB_PLACES`, `PLACE_LOADERS`, the place pictures). `features/editions.json` gets a `world-nightmarket` flag line in slice 1 and a
`place-nightmarket` place line at release, in the shape of `place-snowville` (`features/editions.json:18`) **[E]**.

## 11. Care: what the place must never show or do

These are rules for the builder and tests where a test can see them.

| Rule | How |
|---|---|
| **No real brand, logo or chain** | every sign is a shape or a picture; the shop names are plain English the game writes; `test/htmlsink.scan.test.js` and the banned-word scan cover text |
| **No real person** | no portrait, no named character; the people are the game's generic figures |
| **No real landmark** | the far edge is lit tenement silhouettes; **no famous tower or skyline** (the Paris design's tower rule, section 4, is the model: a far shape is never a real landmark) |
| **No animal products shown as food** | the stalls sell noodles with greens, bean buns, sweet potato, corn, mushrooms, fruit on sticks, shaved ice with fruit, rice cakes and tea. **No meat, fish, egg, milk or cheese**, no fish balls, no "stinky" stall, no live-fish scoop game. (The Market's own cheese chase, `market.js`, already exists; this world adds none.) A test lists the stall menu ids and checks them against a short allow-list |
| **No game of chance or prize game** | no ring toss, shooting gallery, claw machine or lottery stall: they read as gambling to a parent |
| **No religious ritual as play** | the temple is **a step, a bench, closed doors and one lantern**: no altar, incense, offering, bowing, prayer, fortune sticks, wish-making or deity figure; **no job or story step happens there that is a ritual**. J1 brings tea to a *resting porter on a bench*, nothing more. The doors carry no figure, sign or writing |
| **No sky-lantern release** | it is a real festival act and a fire |
| **No real script** | no characters that could be misread, upside down or wrong; if the owner wants one greeting word, a native speaker checks it first |
| **A reader from the culture before release** | the whole place, the name and every card, read by someone from Taiwan or a night-market family (D3); **I cannot do that** |
| **Safe light** | slow sway only; no flicker or strobe; reduced motion gives the still grade (as `marketnight.js`: "Reduced motion has the static grade only") **[E]** |
| **Facts** | "night markets in Taiwan" as a postcard fact is **my recollection**, never checked: verify before it goes on a card |

## 12. Attacks on this design, with answers

1. **"Dark is hard to see, and the kids are 9 and 11."** Real. The place is *warm evening*, never black: a **light floor** (D6): the darkest sky, ground
   and wall colour the grade can produce has a measured luminance above a set minimum (a pure test over the grade's colours), and the cat has a rim
   light. If slice 1's pictures are too dim on an iPad, brighten the grade before adding lights.
2. **"A 2.8 m lane makes a bad camera."** The biggest risk. Answers: no solid canopy; junctions every 10 to 12 m widen to 5 m; the stairs and roof
   open up (`roof.png`). **Slice 1 ends with real-renderer pictures at desktop and 390 x 844 and a look at the camera in the narrowest lane
   (Tea Alley); if it fails there, widen the lanes (cost about 6 m on the plan) before anything else.** If it still fails, the verdict becomes
   **do not build** and the cheaper "Evening in the Market" applies.
3. **"It is a find-the-thing game: what about the fifth visit?"** Honest: the chime is best on the first four days (the arc). The fifth visit rests on
   the three jobs, the view from the roof, and the mood. It is a **calm place to walk**, a strong first visit, not a strong replay place.
4. **"The Market already goes dark."** Section 0: it does, 8 pm to 5 am, as a mood on an open square. This world is the *always-evening, tight*
   version with a verb of its own. The two can **share the grade code**, and the Market's night is unchanged.
5. **"Is the chime fair to a child who cannot hear it?"** The lanterns carry the same information in light, so it works muted and for a
   hard-of-hearing child; the **sound is the extra, not the clue**. A test: the chime's volume and the lanterns' warmth are the same function of `d`.
6. **"Two cats, one narrow lane."** Section 3: 2.8 m clears two; if the partner collides, widen to 3.2 m.
7. **"Cultural respect."** Section 11. The risk is real (a night market is a living culture, not a theme park). The design avoids the clichés of
   dragons, red-and-gold "oriental" ornament, costume and a ritual temple, keeps the temple a quiet step, and asks for a reader from the culture.
   **Not mine to settle.**
8. **"The steam and the halos are overdraw."** Section 7.4: the lite rung drops them; the instanced lanterns stay.
9. **"Did you verify?"** Read this session: `CLAUDE.md`, `docs/new-world.md`, the Paris and Polder designs, `src/world/areas.js` (head),
   `src/world/market.js` (head), `marketplan.js` ("THE SIZE"), `marketnight.js` (head), `marketdusk.js`, `docks.js:318-335`, `src/regions.js`,
   `src/jobs/places/market.js` (step kinds), `docs/beauty-backlog.md` (headings and the rule), `area-budgets.json` (rows), `startup-kb.json`,
   `scripts/buildjson.mjs` (ceiling names), `ride-kit-design` (branch, its head), and a grep of `src` and `docs` for "night market" and "taipei".
   **Not verified:** whether the game's audio can set volume from distance; whether `marketnight.js` can be called without the weather pool; whether
   the beacon fields carry a moving chime; whether the partner cat collides; the exact push kit; whether a new `JOB_PLACES` id needs a save key;
   `scripts/newworld.mjs` (not on `main`); every real-world fact about night markets and their foods.

## 13. Decisions for the owner

- **D1.** Build it (**build with changes**, about 10 days, after Hollow and the Polder), or the cheaper "Evening in the Market". Default: build.
- **D2.** The save step (`walks.nightmarket` and the story record): **his yes**, or batched into the three-id step he approved on 2026-12-10.
- **D3.** The care rules (section 11) and a reader from the culture before release.
- **D4.** The lead's name (Kumquat) and the red ribbon as a keepsake (a save change, so only with his yes).
- **D5.** The way in: a lane from the Market's back edge (recommended: a night market behind a day market) or a teleport gate.
- **D6.** The night floor: a measured minimum brightness he is happy with, after he sees the pictures.
- **D7.** The optional washing-line basket ride: **no** until the ride kit has merged.

## Pictures (gitignored; regenerate with the page)

`node scripts/record-page.mjs --url file://$PWD/tools/verify/night-market-mockups.html --out tools/verify/night-market --shots plan,lane,temple,roof,chime`
then `--size 390x844 --shots phone`. Flat primitive shapes only; the page is a local throwaway and is **not committed**.

| Picture | What to judge |
|---|---|
| `plan.png` | the layout from above: are the four spots, the three lanes and the three levels readable, and is the loop short enough for a child? |
| `lane.png` | **the lane view**: dark but readable? do the cat and Kumquat pop against the warm floor, and is 3.4 m wide enough for two cats? |
| `temple.png` | the quiet corner: calm, with no altar, incense, offering or figure; does it avoid reading as a religious stage? |
| `roof.png` | the roof: do the tanks, washing and the glowing lanterns below reward the climb, and is the bell's glint findable without an arrow? |
| `chime.png` | the signature: can you tell near from far from the lanterns' glow alone, with the sound off? |
| `phone.png` | 390 x 844: lane, lanterns, cat and Kumquat in one view with thumbs clear |
