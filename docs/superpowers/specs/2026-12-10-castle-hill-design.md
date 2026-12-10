# Castle Hill: a ruined hilltop castle of lookout nooks and jackdaws (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-castle-hill`. Docs only: nothing in `src/`, `features/`, `scripts/` or `test/` changes. Our own invented place: no real castle, family, country or legend. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck.

Tags: **[E]** read in code or a doc this session (file named), **(est.)** an estimate, not measured, **[J]** my judgment. Pictures (not in git) are in `tools/verify/castle-hill/`: flat 2D drawings of layout and composition, not the game's renderer or final art.

## OWNER READ REQUIRED BEFORE ANY BUILD

Nothing here is approved. Please decide these first (defaults in brackets):

1. **Build it at all, and when?** Castle Hill is not on the lane plan's list of new worlds (`2026-12-09-world-build-ladder-design.md`) [E]. It overlaps the Great Wall design (towers, wall walk). [Build with changes, after the listed worlds; not in the same season as the Great Wall.]
2. **The signature:** the lookout round and the bell. [Yes. The jackdaw's treasure is dropped.]
3. **The camera cap** on high places is the same open decision as Skyreach D3 and the Great Wall D3. [Follow whatever is picked there.]
4. **The save step** (slice 3 only): a new area id and a story record. [Nothing before then; no number reserved.]
5. **The lead cat's name, Merlon.** [Yes; a merlon is a "tooth" on a castle wall.]

## 0. Verdict: **build with changes**, small, and not soon

**Yes as a small second-wave place.** Reasons:

- **A loop, not a line.** Up the path, over the drawbridge, round the walls, up to a bell, hop down and go again. No place in the game is a compact up-and-round of one building [J].
- **No new movement.** Slopes, stairs the cat walks, hops up to 1.6 m and hops down up to 3.0 m all exist (`src/traversal.js`, `src/climbing.js:28`) [E].
- **Cheap.** Stone blocks merge into a few meshes; nothing rides, swims or flies the cat.

**The changes** to the brief's wish list:

- **Signature is the lookout round, not the jackdaw's treasure.** The Rooftops already have "The Magpie's Stash": a bird that takes shiny things to a nest, and the cat gets them back (`src/placestory/roofs/rules.js`, `magpie.js`) [E]. Jackdaws here are life, not a job.
- **No beacon or lamp relay.** The Great Wall design's heart is lighting three towers in turn (`2026-12-09-great-wall-design.md`) [E]. Here the nooks are only *looked from*; one thing happens at the top, the bell.
- **No inside rooms, no moving drawbridge, no ride.** The bridge is down for good; towers are outsides with stairs; the well has a lid.
- **No second wall walk to a far place.** The loop closes on itself.

**When to say no:** if the Great Wall is built and the children tire of the wall in a week, do not build this. The two answer the same wish (be up high on old stone).

## 1. The world in one paragraph

A soft green meadow, a summer afternoon. In the middle rises a round grassy hill, and on it sits an old castle that the plants have taken back: wallflowers and ivy grow out of the stones, and the top of the wall is bumpy where blocks have tumbled into the grass long ago. A path winds up to a gatehouse whose wooden drawbridge has been down so long that daisies grow between the boards. Inside is a warm courtyard with a lidded well, an apple tree, and a gardener sweeping leaves. Stairs lead up to the wall, the wall leads round to three lookout nooks, and the tallest tower holds a bell. Jackdaws chatter in the broken corner, swallows skim the yard, and an old courtyard cat called Merlon likes company.

## 2. How it differs from the nearest places

| Place | What it is | Castle Hill instead |
|---|---|---|
| **Great Wall ridge** (designed, not built) | a 96 x 28 m long wall climbing a misty ridge, lit tower by tower [E] | a 44 x 34 m **loop** round a courtyard; sunny meadow; nothing to light; you come back to where you began |
| **Clockbend** (London design) | a river town; a clock across the water; a bus [E] | no town, water, street or clock; one small bell you ring yourself |
| **Rooftops** | leaps between roofs, balance on lines, a magpie story, a town [E] | no leaps or balancing; wide walls with parapets; stairs and short hops |
| **Skyreach** (designed) | islands in cloud, glides from pads [E] | solid ground under everything; no gliding |
| **Lighthouse Point** (shipped) | one tower, one stair to a 13.5 m gallery, sea (`src/world/lighthouseplan.js:35`) [E] | three low nooks and a loop; highest floor 9 m above the courtyard; meadow views |

**The honest overlap:** Lighthouse Point already gives "climb a tower and see", and the Great Wall design gives "walk a high wall to towers". What is new is the *round*: three views of one meadow, each showing more, ending in a sound that changes the place [J]. That is a modest difference, which is why the verdict is not a plain "build".

**Are heights the one real risk?** Not as a fall: the game has no falling (`2026-11-19-rooftops-design.md`, "No falling anywhere in the game") [E]; every raised edge is a wall unless it is a marked hop-down. The real risks are (a) **the camera**, which could look down a drop or clip into a tower, and (b) **a high spot with no obvious way down**. Section 7 handles both. Camera trouble round tight stone is, to me, the bigger one [J].

## 3. Layout (picture: `plan.png`)

North up (north is -z, east is +x). **Walkable box 96 x 84 m** (x -48..48, z -42..42), the Reef's size. Heights are above the meadow.

| Thing | Where (x, z) | Size and height | Notes |
|---|---|---|---|
| **Spawn** | (0, 36) | meadow, y 0 | the whole castle is in view, north |
| **The winding path** | (0,36) → (18,28) → (-14,20) → (0,12) | 3 m wide, about 69 m, climbs 6 m (about 1 in 11) | two bends, a bench at the second |
| **Hill** | x -24..24, z -32..8 on top | flat top, y 6 | grassy sides are the edge of the walkable ground, except the path |
| **Dry ditch** | z 8..11 along the south | 1.2 m deep, grass and flowers | walk in and out by gentle ends; no water |
| **Drawbridge** | (0, 9.5) | 3 x 5 m, flush at y 6, side rails | never moves |
| **Gatehouse** | arch at (0, 3), opening 3 m | two stubby pillars; the wall walk crosses on top | |
| **Courtyard** | x -20..20, z -28..2 | 40 x 30 m, y 6 | well (4,-10), apple tree (-9,-6), leaf piles |
| **Curtain wall** | the ring round the courtyard | walk 2 m wide at y 9, parapets 0.8 m both sides | |
| **Wall stair** | inside the south wall, west of the gate (x -12..-3) | 9 m run, 3 m rise (1 in 3) | ordinary sloping ground with a rail |
| **Nook 1, Gate Tower** | SW corner (-20, 2) | nook floor y 10.5 | one stone step up from the walk (1.5 m hop) |
| **Nook 2, Lookout Tower** | SE corner (20, 2) | nook floor y 11 | two hops of 1 m on tumbled blocks |
| **Broken corner** | NE (20, -28) | a stump, y 9 to 10 | jackdaws' nests, wallflowers |
| **The crumbled gap** | north wall, x -6..2 | walk dips to a rubble ledge at y 7.8 | hop down 1.2, hop up 1.2; a longer way round is always open (back the way she came) |
| **Nook 3, Bell Tower** | NW corner (-20, -28), 6 x 6 m | floor y 15, bell above | two stair flights of about 9 m round the outside with a landing at y 12 |
| **Hop-downs** | three marked spots on the walk | 3 m, onto a leaf pile or hay | the game's most (`DROP_MAX 3.0`) [E] |
| **Meadow edge** | all four sides | hedges, tall grass, a stream seen far off | a painted horizon card beyond |

**The round:** spawn → path → bridge → courtyard → wall stair → Gate nook → along the south wall over the arch → Lookout nook → up the east wall → past the jackdaws → north wall and the gap → Bell tower → ring → hop down or walk the west wall back. About 220 m, about 3 to 4 minutes at a trot (est.).

**One walkable height per spot** (`src/ground.js`) means no floor above a floor: tower stairs are rail "stair" crossings of at most 12 m (`CROSSING_MAX_LEN`) as Lighthouse Point does it, and the arch top is the only place the walk passes over a way through, so the arch passage is a gap in the wall's ground, drawn as an arch (slice 1 must prove this; if it cannot, the walk goes round the south wall's two halves and the arch stays open sky) [E for the rule, J for the answer].

## 4. The signature verb: **the lookout round**

*Climb to each nook, sit, look; then ring the bell at the top.*

1. **Find a nook** (a flag-sized ribbon marks it from below).
2. **Sit** there (the existing rest). The camera eases up and out, level, to a framed view (see section 7). A soft chime.
3. Each view **shows more** (picture `belltower.png` for the last):
   - **Gate nook:** the path she walked, the bridge, her spawn spot.
   - **Lookout nook:** the meadow to the east, a stream with stepping stones, hay stacks.
   - **Bell nook:** the whole courtyard, all three nooks, the hills beyond.
4. **Ring the bell** (the action button beside the rope). One warm "bong" (the game already makes a bell sound, `src/audiosounds.js`) [E]. The jackdaws fly one ring round the castle, swallows dive through the arch, the gardener looks up and waves, any stray cat trots into the yard.
5. **Come down** by a hop-down or the stairs, and go again.

The bell **always rings**, whenever she gets there: no lock, no order, no count shown. If she has sat in all three nooks this walk, the answer is bigger (the strays all come, petals drift). Nothing is saved before slice 3.

**Not a ride.** The ride kit (`2026-12-09-ride-kit-design.md`, `src/world/pathride.js:20` `SPECS`) is for things the cat sits on and travels with; the bell is a press beside a thing [E]. No `SPECS` row is added.

**On repeat visits** (the honest limit): the round is a pleasant lap, not a skill. Small variety from the walk's seed: which jackdaw sits on the bell, where Merlon naps, what the stream view holds (a heron, a kite, sheep-shaped clouds) [J].

## 5. Life

| Who | What they do | Cost |
|---|---|---|
| **Merlon**, the lead (our own; `grep -riw merlon src docs features` found nothing before this doc [E]) | an old grey cat with a white bib and one folded ear; naps on the warm well lid, walks a little ahead | a cat, like other leads |
| **Two strays** | a ginger one in the apple tree's shade, a black-and-white one on the Gate nook; both greet, neither needs rescuing | two cats |
| **Jackdaws**, 6 | hop on the walls, carry twigs to the broken corner, flap up if pounced near and settle again; never caught or harmed | a small new bird, one mesh each or pooled (est.) |
| **Swallows**, 4 | loops over the courtyard and under the arch; mud nests under the stair (Lighthouse Point already draws swallows, `lighthousedetail23.js`) [E] | pooled |
| **One gardener** | sweeps leaves into piles in the courtyard; the piles are soft to hop into and puff; she or he waves at the bell | one figure (`src/people/`) [E] |
| **A second gardener** (cut first) | waters the wall flowers at the gate | one figure |
| **Butterflies, bees at a distance** | over the wallflowers | the walk's critters |

## 6. The story: "The Supper Bell" (three steps, Merlon)

Merlon remembers that the bell used to call every cat on the hill to supper. Nobody has rung it since the jackdaws wove its rope into their nest.

| Step | What she does | Help |
|---|---|---|
| **1. Over the Bridge** | Meet Merlon at the drawbridge, walk in, sit with Merlon in the Gate nook. Merlon points at the tall tower. | call ring from Merlon; camera beat on the bell; a pillar on the nook if she waits |
| **2. A Fair Swap** | Sit in the Lookout nook and spot the jackdaws' corner. The rope's end hangs from a nest. Carry a ball of the gardener's old twine along the wall to them; they take the twine and let the rope go. | twinkle on the twine, then on the nest; map pin |
| **3. Supper** | Take the rope up the Bell Tower and ring. Jackdaws wheel, strays and the gardener come to the yard, saucers appear by the well. | pillar on the stair foot; a celebration |

Rules: one step a day is **not** required (three short steps may be one visit) [J, owner may prefer daily like the others]; nothing fails; a step waits if she leaves; both word sets; cues from `2026-12-08-cue-language-design.md`. After the story the bell stays easy to ring.

Sample lines (drafts, both sets to be written in slice 3): "The bridge is down. Come on in." / "From here you can see the way you came." / "The jackdaws like the twine better." / "Supper time!"

## 7. Safety and wording

- **No fall.** Every raised edge has a parapet collider (pressing slides her along) or is a marked hop-down onto something soft, at most 3.0 m [E]. A hop-down is a chosen press, never walked into.
- **Never stuck (a test in slice 1).** From every walkable spot at every height there is a way to the spawn by walking, stairs and hops, with no skill learned: climbs at most 1.6 m (`BASE_CLIMB_BUDGET`) [E]. Bell nook down: the stair, or hops 15 → 12.5 → 10 → 9. The gap ledge hops back up either side. The ditch has walk-out ends. The well is lidded.
- **Camera.** Today the pitch clamp is `PITCH_MAX 0.85` (`src/player.js:22`) [E]. High places want about 0.45 so a parapet sits between lens and drop; **shared decision** with Skyreach and the Great Wall. The nook views look **out**, level, never down. Reduced motion: the view is a cut, jackdaws sit.
- **Tight stone.** Nooks are open on two or three sides, 3 x 3 m at least; the existing fade for tall things between camera and cat applies to towers [J: check in slice 1 on a phone].
- **Nothing warlike or spooky:** no weapons, soldiers, armour, banners of war, cannons, dungeons, cellars, bars, ghosts, sieges, ravens-as-omens or nightfall. The castle reads as a **garden ruin**. Arrow slits are drawn as little flower windows.
- **Words:** all player text passes the banned scan of the winter and summer specs (`2026-12-09-summer-splash-design.md`): scary, dark, lost, trapped, hurt, dead, grave, haunted, fight, **plus dungeon, siege, sword**. Also avoid "ruin" in player text ("old castle") [J]. No player text into HTML.
- **No real places or family names.** "Castle Hill" is a common English place name; it is a working title, and a plainer invented one is easy (owner's pick).

## 8. Cost (all est.; slice 1 measures and re-sets)

| Area | Triangles | Meshes | Casters |
|---|---|---|---|
| Meadow, hill, path, ditch | 8,000 | 2 | 0 |
| Gatehouse and drawbridge | 2,500 | 1 | 1 |
| Curtain wall, wall stair, gap rubble | 8,000 | 1 | 1 |
| Three towers, stairs, broken corner | 9,000 | 2 | 2 |
| Courtyard (well, tree, leaf piles, benches) | 2,500 | 2 | 1 |
| Wallflowers, ivy, daisies (instanced) | 6,000 | 2 | 0 |
| Hedges and meadow trees | 5,000 | 1 | 1 |
| Horizon card and stream | 500 | 2 | 0 |
| Bell and rope | 300 | 1 | 1 |
| **Built place** | **about 42,000** | **14** | **7** |
| Life (cats, birds, gardener) | about 4,000 | 8 to 12 | 3 |

**Proposed new row** in `test/fixtures/area-budgets.json` (no other row raised): meshes 24, casters 10, triangles 48,000, re-set to measured +12% in slice 1. For scale the Park is 210 / 170 / 40,000 and the Farm 280 / 210 / 62,000 [E]. Rule of thumb: meshes are scarce, triangles nearly free (`docs/beauty-backlog.md`, `docs/VISUAL-PASS.md`) [E].

**Download:** all lazy. Area chunk about 25 to 35 kB gz, one story stage about 10 kB (staged ceilings 65 per stage, 150 in all, `scripts/buildjson.mjs`) [E]. **Start-up: under 0.2 kB** (a loader line and a switch line); recorded 625.93 kB, slack 0.5 [E].

## 9. Save id and switch (PROPOSAL; nothing applied)

- **Area id** `castlehill`, **switch** `?castlehill=1` (a dev switch in `src/devworlds.js`, as `scripts/newworld.mjs` writes it, `docs/new-world.md`) [E]. A grep of `src`, `docs`, `features` for `castlehill` found nothing before this doc. `castle` alone is avoided: the Seaside has sand castles (`src/jobs/places/seaside.js`) [E].
- **Editions line (slice 1):** `{"id":"world-castlehill","kind":"feature","switches":["?castlehill"],"default":"off; ?castlehill=1","status":{"web":"flag",…,"swift":"missing"}}`.
- **Slices 1 and 2: no save change**, no catalogue row, no map place.
- **Slice 3 (owner decides):** `walks.castlehill` in `defaultState().walks` and the story record `castlehill` in `STORY_PLACE_IDS`; the save step is "next free" at merge time (build ladder rule 3) [E]. The map circle needs room in the walk-around map chunk (the ladder notes 1.7 kB left) [E].

## 10. Slice order

| Slice | What | Size (est.) | Ends with |
|---|---|---|---|
| **0. The smallest try** | Generator run; hill, path, courtyard, a stretch of wall, the stair, **the Bell Tower only**, a ringing bell. | 3 days | pictures and a phone film: is it nice to be up there? **Stop here if not.** |
| **1. Layout** | The whole ring: gatehouse, bridge, two more nooks, the gap, hop-downs, never-stuck flood and budget row in `test/castlehill.contract.test.js`. | 3 days | picture sheet, an iPad 7 frame reading |
| **2. Life** | Merlon, strays, jackdaws, swallows, the gardener, leaf piles, the nook views and the bell's answer. | 3 days | picture sheet incl. reduced motion |
| **3. Story** | The Supper Bell, words in both sets, then (owner's say) the catalogue row, map place and save step. | 3 days | the arc walked in fake time from any start |

About **12 builder-days (est.)**. One job (a Farm-style lap or "sweep with the gardener") may follow in slice 2; none is required.

## 11. Attacks on this design

1. **"It is the Great Wall with a roof garden."** Closest to true. The answer is the loop, the courtyard life and the bell, and the advice not to build both close together.
2. **"It is the Lighthouse three times, smaller."** Partly. The Lighthouse is a story climb to one lamp; here height is gentle and sideways.
3. **"A round with nothing to win is dull on day five."** Likely so for a 9-year-old [J]. It is a calm place, not a replay engine; do not pretend otherwise.
4. **"Towers eat the camera."** The main technical risk; slice 0 exists to find out cheaply.
5. **"One height per spot kills the arch."** Section 3 names the fallback.
6. **Not verified:** the arch crossing; whether the stair rails read well round a square tower; jackdaw model cost; whether hop-ups on tumbled blocks look natural; all sizes and timings.

## Pictures (gitignored; on the build VM)

Regenerate: `node scripts/record-page.mjs --url file://$PWD/tools/verify/castle-hill/verify-castle-hill.html --out tools/verify/castle-hill --shots plan,gate,gap,bell`.

| Picture | What to judge |
|---|---|
| `plan.png` | the loop from above: does the way round read at a glance? |
| `gate.png` | from the path at cat height: does it look warm and welcoming, not warlike? |
| `gap.png` | the crumbled wall hop: is it plainly safe, with the ledge close under? |
| `bell.png` | the view from the top: is it worth the climb, and is the drop hidden by the parapet? |
