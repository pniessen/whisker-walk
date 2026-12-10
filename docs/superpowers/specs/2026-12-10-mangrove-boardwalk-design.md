# Mangrove Boardwalk: a tide-lit wooden walk through roots, crabs and herons (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-mangrove-boardwalk`. Docs only: nothing in `src/`, `features/`, `scripts/` or `test/` changes.
Overlap check (2026-12-10): `grep -ril mangrove docs/superpowers/specs ~/tripq-laptop/briefs` found nothing; the research's one wetland entry is a
night marsh of lily pads and lanterns (`docs/research/2026-12-08-world-pack-ideas.md:89-93`) and its biome-gap list names "marsh and wetland"
(`:36`) [E]. The place is our own invention, inspired by tropical mangrove shores in general: no real named place, person, reserve or brand.
Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck.

Tags: **[E]** read in code or a doc this session (file:line named), **(est.)** my estimate, not measured, **[J]** my judgment.
Pictures: `tools/verify/mangrove/*.png`, drawn by the throwaway page `tools/verify/mangrove-mockups.html` with `scripts/record-page.mjs`
(both gitignored). They are flat 2D paintings of layout and mood, not the game's renderer or final art.

## OWNER READ REQUIRED BEFORE ANY BUILD

Nothing here is built, and nothing should be until the owner has read this block and answered it.

1. **Verdict: build with changes, and only after the Tidepool Cove has been decided.** It shares the Cove's tide; building both without a shared tide module wastes a slice (D1, D2).
2. **The one new idea is the tide-chosen route**, not the look. If the owner does not want the route to change with the real hour, the place shrinks to a pretty boardwalk and the verdict becomes "do not build" (D3).
3. **A new world id is a save step** (`walks.<id>`, a story record), approved in principle for new worlds per the 2026-12-09 lane plan; this PR proposes it and changes no save (section 9).
4. **Care rules to confirm**: the water is never deeper than her belly, nobody fishes or hunts, nothing grabs her, a missed hop wades her to the nearest stair (section 4.3).
5. **Pictures** (section 11) come with the PR; judge them before the doc.

## 0. Should we build it? Verdict: **build with changes**

**Yes, if it is built second behind the Tidepool Cove, smaller than the wish list, and with the tide kept to one reading per visit.**

1. **It is a new shape of walk, not a new skin.** Every place today is walked *on ground*. Here the floor is a wooden boardwalk 1.6 m above
   mud and water, with three broken spans where she hops root to root. That is the whole reason to build it (section 4).
2. **The tide makes the route, so the same walk differs morning and evening.** `tideAt(hour)` is already a pure 0..1 function with a 12.42 h
   period (`src/world/lighthousetide.js:50,59`) [E]. Low tide: a short chain of low roots and a mud-flat ribbon to walk below the planks.
   High tide: low roots drowned, a longer chain of high roots, herons and fish at plank level. A reason to come back at a different time.
3. **It is the one place that is half land and half sea**: the River is fresh and flat, the Seaside a beach, the Docks a harbour, the
   Reef underwater (section 2).

**The changes** (what this verdict cuts or defers):

- **Cut: night.** The light is a fixed warm late afternoon that deepens to dusk as lanterns are lit by her, not by the clock. One clock
  (the tide), not two. The research's glowing night marsh (`world-pack-ideas.md:89`) keeps night.
- **Cut: fishing, crab-catching, any "collect the creatures" verb.** The crabs scuttle aside; nothing is caught (care rule, section 4.3).
- **Cut: swimming and deep water.** The deepest water is belly-deep wading (`poseWade`, `src/cat/posestates.js:574` [E]).
- **Defer: a boat.** The Docks own boats; a punt through the channels is a later slice only if the owner asks.
- **Do not build two tide worlds side by side.** If the Cove is "do not build", the Mangrove carries the tide module alone and gains about 1 day.

**When to say no.** If the owner wants a tide world and the Cove is built, the Mangrove adds boardwalk-and-hop but repeats the tide. If the
owner does not like "the route depends on the hour" (a child may arrive when the nice chain is under water and want the other), the place
has little else. Effort: **about 12 builder-days (est.)**, in four slices (section 8).

## 1. What it is, in one paragraph

A warm shore where trees stand in the sea on tall arching roots. A weathered wooden boardwalk, rail on both sides, winds out from a
sandy landing through the roots, over tidal channels, to a stilt hut with a lantern on the far side. In three places storms have
broken the planks, and she hops from root to root to the next piece. Tiny crabs wave from the mud, mudskippers hop between puddles, a
grey heron stands as still as a post, and when the day cools the lanterns along the walk want lighting and the fireflies come to the lit ones.
The water goes out and comes in with the day, and each time you visit the walk is a little different.

## 2. How it differs from the nearest places

**The River** (`src/world/river.js:1-36` [E]) is a fresh, slow willow water with reedbeds, a pond and an island: she walks the *bank* and
wades or swims the water, and the water never moves up or down. The **Tidepool Cove** plan (`~/tripq-laptop/briefs/world-plan-tidepool-cove.md`,
not yet a design on `main`) is a rocky cove whose tide reveals a ring of pools and stepping rocks, with a looking-and-helping game on rock:
the Mangrove shares its tide but is **wooden, above the water, and about a route**, not about peering into pools. The **Docks**
(`src/world/docks.js`) is a working harbour of piers, boats and crates: planks too, but dry, level and fixed, with deep harbour water
and no tide. The **Reef** (`src/world/reef.js:1-8` [E]) is the sea floor, a float-and-swim world seen from underneath. The Mangrove is
none of these: a shallow, brackish, roots-and-mud place seen from above on planks, whose floor changes by the hour, and it borrows the
Docks' plank kit rather than building a second one. The only mood overlap is the night marsh's fireflies; here they are the *reward* of
lighting lanterns at dusk, not a night world.

## 3. The place (picture: `plan.png`)

### 3.1 Size and layout (all est.)

- **Bounds about 120 x 72 m**, the walkable boardwalk about 190 m long, mud flats and root thickets either side, open sea to the east,
  dense roots and a freshwater stream to the west. Cat eye height is low: roots must be seen over, so the near roots stay under 2.2 m.
- **Five spots**: **A. the Landing** (sand, spawn, a bench, the sign); **B. the Long Walk** (the straight first stretch, bright, easy);
  **C. the Heron Bend** (a wide platform with the heron's post and a bench for a sibling); **D. the Fork** (the boardwalk splits: an
  upper loop of planks and a short low spur that is only open when the tide is out); **E. the Stilt Hut** (the far end, a lantern, a
  hammock; the story's end).
- **Three broken spans** (gaps): **G1** (after B, 3.4 m, easy: both chains), **G2** (before C, 4.6 m, wide), **G3** (D to E, 4 m,
  the longest chain). Each gap has a **low chain** of 3 roots (short hops, 1.2 to 1.6 m, dry only when `tide < 0.45`) and a **high chain** of 2 roots
  (hops 2.0 to 2.4 m, dry always). At high tide only the high chain shows; at low tide both do.
- **Rails** on both sides except at the gaps; a gap's edge has a post and a lantern bracket so the break reads as a *place to hop*, not as
  damage.

### 3.2 How the water works (see section 5 for cost)

One water plane moves in y from 0.0 (low) to +0.85 m (high); planks sit at 1.6 m, so water never reaches the boardwalk. Roots and mud
flats are static. A root's *dry or wet* is just whether its top is above the water plane, so the route is visible and fair: she can see
which roots stand clear. The mud-flat ribbon below the walkway is a gently walkable strip, reached by two stairs, present only at
low tide (below `0.3`): crabs, shells and a heron's footprints live there; at high tide the same strip is under water and fish show.

### 3.3 How the far edge is hidden

Mangrove thickets make a natural wall: a ring of tall roots and leaf canopy on the west and north, open water with a long low horizon
on the east, sea haze, and a post-and-rope fence of the boardwalk's own rail. No invisible walls she can notice.

## 4. What the cat does there

### 4.1 The signature: hop the broken span (pictures: `lowtide.png`, `hightide.png`, `roothop.png`)

At a gap she sees two chains of roots. At low tide the low chain is the short, friendly one; at high tide it is under, and the high chain
(longer hops) is the only way. The hop uses the existing jump and the existing ledge catch; the roots are walkable tops, not new physics.
The route is chosen by *reading the water*, not by any prompt, and a sibling can lead or follow.

### 4.2 The other verbs (all existing kits)

- **Wade the shallows** at the edges (`poseWade`, `src/cat/posestates.js:574` [E]): knee-to-belly deep, never deeper.
- **Sit and watch**: benches at C and E; the heron lets her come to about 2 m before stepping to the next post.
- **Light the lanterns** (the story, section 6): the existing lantern-lighting job idea (`docs/superpowers/plans/2026-12-03-job-sets.md` names
  "Light the Lights") [E: read the name only; whether it is reusable code is **not verified**].
- **Low-tide walk**: down the stair, along the mud-flat ribbon, past crab burrows and back up the other stair.

### 4.3 Care rules (a hard list)

1. No hunting and no catching. The crabs and mudskippers are *scenery that reacts*: they scuttle aside or hop away; they are not targets
   and the pounce is not offered at them. (Stalk and pounce exist as general verbs, `posestates.js`; the place registers no prey.)
2. Nothing frightening in the water: no shadows under the surface, no splash from nowhere, no teeth, no snakes, no hidden depth.
3. No fail and no stuck: a missed hop drops her into belly-deep water **under** the planks; she wades to the nearest stair and a
   plank, with a soft "up" camera, no timer, no drowning, no loss.
4. The tide never moves under her: it is read **once per visit** and eased over 10 minutes in steps of 5 minutes (so planks near her
   do not change at the instant she is on a root); a walk crossing a threshold is held until she leaves the gap.
5. No real place, person or animal sanctuary is named; no real customs.

## 5. The tide: one clock, no second (picture: `plan.png`, tide table)

- `tideAt(hour)` is pure, 1 at high and 0 at low, period 12.42 h, high at 06:12 and 18:37 [E, `lighthousetide.js:50,59`]. Reuse it by
  moving it to a leaf (`src/world/tide.js`, `lighthousetide.js` re-exports it); the Cove does the same. **Slice 1 of whichever of the two is built first
  does that move** and the second reuses it (D2). A `?tide=0..1` dev override mirrors the Lighthouse's `tide` option [E, `createLighthouseTide`'s `tide` argument].
- The place **does not own a clock**: it reads the same game hour the Lighthouse does. **Not verified**: how a generic area is handed
  the hour (the Lighthouse is given `hour` and `clock` options); slice 1 settles it.
- **Per frame**: one `water.position.y` assignment and one uniform, no allocation. Roots are not moved.
- **Tide table** (picture): the hour on x, `tideAt` on y, the low-chain and spur thresholds drawn as lines, so a family can see "after tea
  the little roots are covered".
- Edge cases: the hour jumps (device clock change) -> the water eases, never snaps while she is within 6 m; `reducedMotion` -> the
  water shows its level and does not ripple.

## 6. The arc: "The Lantern Walk" (four stages, one a day) (picture: `dusk.png`)

The keeper cat of the hut, **Brine** [J: a placeholder; check for a real person or product name before use], keeps the lanterns along the
boardwalk. The storms broke the spans and the lanterns have been dark; the fireflies have nowhere to gather.

1. **A dark walk.** Brine asks her to light the first two lanterns, on the near side (B, C). The sky warms a little.
2. **The first gap.** The third lantern is past G1; she hops it (any chain); a heron steps aside; two fireflies arrive.
3. **The low path.** The fourth is on the spur below D, open only at low tide; if the tide is high Brine says (soft text, kind) "come back when
   the water is out" and the fifth lantern at D is given a second, high way so nothing is ever locked.
4. **The hut.** The last lantern lights the hut; the fireflies fill the roots (picture `dusk.png`); Brine's hammock. A finale, no score.

Stage text is plain English, reading level of the existing place stories; one stage a day, as the other arcs do. **Story dependence on
the hour is a trap**: stage 3 must be completable at any tide (point 3), tested in slice 4.

## 7. Place jobs (two, a third optional)

- **J1. "Count the crab doors"**: walk the Long Walk and look (a sit near each of 6 burrow rows). No catching.
- **J2. "Name the heron's post"**: sit within 3 m of the heron at C at two different tide levels (a reason to come back at another hour).
- **J3 (optional, cut first): "Hop all three gaps without wading"** a soft count with no fail.
All three ride the existing place-jobs seam (`src/jobs/places/`) [E: directory exists per `docs/new-world.md`]; whether a new `JOB_PLACES` id needs a
save key is **not verified** (the Polder doc asks the same).

## 8. Slice plan: layout, then life, then story; one job each, behind `?mangrove=1`

Built from the world generator (`docs/new-world.md`, `scripts/newworld.mjs`) [E per docs]; contract rows go in `test/mangrove.contract.test.js`.

| Slice | What | Size (est.) | Ends with |
|---|---|---|---|
| **1. Layout** | Generator run; `mangroveplan.js` (every number above); ground with mud, channels and sand; the boardwalk as merged planks and rails; roots (instanced arches); the three gaps and both chains; the moving water plane; the shared `tide.js` leaf. Tests: a never-stuck flood on a 0.5 m grid at tide 0, 0.5 and 1 (each landing reaches the hut by planks and chains); water never above planks; budget row. | 4 days | the walk is complete and crossable at every tide |
| **2. Life** | Crabs, mudskippers, heron post, minnow shoals, canopy sway, birdsong ambience; wading splash; mud-flat ribbon. Pool all small creatures into one points module like the Lighthouse's (`lighthousetide.js:50-52`, pooled `DETAILS`) [E]; no per-frame allocation. | 3 days | low-tide walk and high-tide watch both read as alive |
| **3. Story** | The Lantern Walk, Brine, the lanterns, fireflies, dusk ramp driven by lanterns lit; jobs J1-J2. | 3 days | the arc is completable at any tide |
| **4. Release** | The one save step, catalog row, map place (a road from the Seaside [J: a coast leads to a coast]), editions line, pictures, J3 if room. | 2 days | on for the owner's yes |

Slices 1 and 2 need no save change (the generator adds none).

## 9. Save step (proposal only; this PR changes nothing)

- **Slices 1 to 3: none.**
- **Slice 4**: a new area id `mangrove` in `defaultState().walks` (`src/progsanitize.js`) and a story record id `mangrove` in `STORY_PLACE_IDS`
  (`src/placestory/save.js`), one `SAVE_FORMAT` step (`docs/save-format.md`: today **12** [E]; the number is whatever `main`'s is at merge plus one,
  and the build-ladder design says it belongs to whoever merges first; HQ merges). Per the owner's 2026-12-09 lane plan, a new world's area
  id and story record are approved in principle; the new save-keys entry is the previous one byte-for-byte plus the new keys.
- **Not planned (each would be a save change needing the owner's yes)**: a keepsake (a shell, a firefly jar) or a saved best.
- The tide is never saved; `test/fixtures/flat-trace.*.json` stay byte-identical (the boardwalk is a new walkable, no flat-ground physics changes).

## 10. Budget and cost (all est.; slice 1 measures, then the row is set at measured +12%, the Farm's and the Market's ruling)

Existing rows for scale (`test/fixtures/area-budgets.json`) [E]: Seaside 85 meshes / 45 casters / 34,900 triangles; River 450 / 380 / 70,000;
Docks 600 / 500 / 90,000; Reef 25 / 2 / 46,200. The Mangrove is far lighter than the River because roots are instanced.

| Part | Meshes | Casters | Triangles | How kept small |
|---|---|---|---|---|
| Ground (mud, channels, sand, vertex colour) | 3 | 0 | 6,500 | one heightfield, wet bands in vertex colour |
| Boardwalk planks, rails, posts, lamp brackets | 6 | 4 | 7,500 | merged by material, plank kit shared with the Docks |
| Roots (3 arch variants x about 90 instances) | 3 | 3 | 9,500 | `InstancedMesh`, one draw each |
| Canopy leaves (card clusters) | 2 | 0 | 3,000 | merged, vertex-shader sway |
| Gap root tops, hut, lanterns, benches | 12 | 6 | 5,500 | hand placed, merged |
| Water plane + moving foam | 2 | 0 | 600 | one plane, y by tide |
| Creatures (crabs, mudskippers, heron, fish, fireflies) | 3 | 0 | 2,500 | pooled points + a few sprites, like the Lighthouse tide module |
| Sky/haze/horizon | 3 | 0 | 800 | |
| **Total** | **about 34** | **about 13** | **about 36,000** | |
| **Proposed ceiling (measured +12%, rounded)** | **60** | **25** | **40,500** | row set in slice 1 |

- **Start-up**: **about 0 (est. under 0.2 kB)**: a lazy chunk plus a stage row (`scripts/newworld.mjs`'s shape). The recorded start-up figure is
  **625.93 kB, slack 0.5** (`test/fixtures/startup-kb.json`) [E]; the **720 kB** ceiling is not touched; every line of the world is lazy. `npm run headroom` decides.
- **Area chunk**: about 35-50 kB gz (est.), under the 110 kB area ceiling (`AREA_GZIP_CEILING_KB`, `scripts/buildjson.mjs:54` per the Polder doc [E]).
- **iPad 7**: draws under 40 (est.), graphics-bound as every place is (the 2026-11-30 reading in memory); instancing keeps the roots at 3 draws.
  Measure on a real device in slice 1; the walk's soft quality drops canopy first.

## 11. Pictures (gitignored; regenerate with the page)

`node scripts/record-page.mjs --url file://$PWD/tools/verify/mangrove-mockups.html --out tools/verify/mangrove --shots lowtide,hightide,roothop,dusk,plan`

| Picture | What to judge |
|---|---|
| `lowtide.png` | the boardwalk at low tide: mud flats, the low chain of roots standing clear, crabs: does it read as a place you can walk below and hop across? |
| `hightide.png` | the same view at high tide: the low chain under, the high chain standing clear: is the difference obvious without any text? |
| `roothop.png` | a root-hop close-up: cat mid-hop, rail posts at the gap's edge: is the span a friendly hop, not a danger? |
| `dusk.png` | dusk with fireflies at the lit lanterns: warm, kind, not dark or frightening? |
| `plan.png` | the overhead plan: five spots, three gaps with both chains, the spur, and the tide table |

## 12. Attacks on this design, with answers

1. **"Tide by the real hour is a trap: a kid arrives at the wrong time."** Both chains never close together: the high chain is always dry, the spur
   has a high way (stage 3 point). The tide changes the *route and the view*, never the *access*.
2. **"It repeats the Tidepool Cove."** Same clock, different game: a rock-pool-peering world versus a plank-and-hop world. If the owner
   judges them too alike, build only one (D2); the shared leaf makes the second cheap if wanted.
3. **"Water is frightening for children."** Never deeper than belly; no shadows, no sounds under water; wading is the existing kit.
4. **"Crabs and herons without hunting is boring."** They are the place's life, like the Seaside's gulls; the verbs are *watch*, *hop*, *light*.
5. **"Boardwalk and hop is the Docks again."** The Docks' planks are level and dry; here the floor breaks and the water decides.
6. **"Roots as hop platforms is fiddly on a phone."** Each root top is at least 1.1 m across (est.) with a ledge catch; slice 1 plays it on a phone.
7. **"A real mangrove is a protected habitat; does this misrepresent it?"** It names none and tells no facts; the story is a lantern walk. Any
   text about nature is checked with a source in slice 3.
8. **"Did you verify?"** Read this session: the Tulip Polder design, `docs/new-world.md` (header), `docs/save-format.md` (head and log), the build
   ladder design (ids and save-step rules), `lighthousetide.js:40-90`, `seasidewet.js:1-30`, `river.js:28-36`, `posestates.js:570-585`, `areas.js:1-16`,
   `area-budgets.json`, `startup-kb.json`, `world-pack-ideas.md` (marsh lines), the Cove brief. **Not verified**: cat's maximum jump length (the
   hop sizes are estimates to check in slice 1 against the jump physics), how a generic area gets the hour, whether lantern-lighting code is reusable,
   whether a `JOB_PLACES` id needs a save key, the name *Brine*.

## 13. Decisions for the owner

- **D1.** Build it (with the cuts in section 0)? Default: yes, after the Cove is decided, at about 12 days.
- **D2.** If both: Cove first then Mangrove sharing a `tide.js` leaf (recommended); or only one.
- **D3.** Is "the route changes with the real hour" wanted? If not, do not build.
- **D4.** The way in: a road from the Seaside (recommended) or a teleport gate.
- **D5.** The keeper cat's name (check first) and whether any keepsake is wanted (a save change needing his yes).
