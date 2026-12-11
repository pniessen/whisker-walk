# The Canal Lock: a narrowboat towpath where the cat helps work a lock (design only, 2026-12-10)

**Verdict: build with changes.** Build it as a small place (about 12 builder-days, three slices) whose whole point is one thing no world has: the **water level changes, and the cat's route follows it**. Cut the swing bridge first if the budget bites, never steer the boat, and start slice 2 only after the lock's pure rules (section 5) are tested, because every other piece (gates, beams, the boat's height) is driven by them.

Lane E7 (future world planning), job `world-plan-canal-lock`. Docs only: nothing in `src/`, `test/`, `features/` or `scripts/` changes.
Players: two children (the repo names no ages); gentle, no fail screen, no way to be stuck.
The place is our own invention: an English-style canal in general, no real canal, lock, boat or brand. Names below (`Tansy`, `Wren`) are working names.

Tags: **[E]** read in code or a doc this session (file:line named), **(est.)** my estimate, not measured, **[J]** my judgment.
Pictures: `docs/superpowers/specs/img/canal-lock/*.png`, drawn by the throwaway page `tools/verify/canal-lock.html` with `scripts/record-page.mjs`
(the page and `tools/verify/**/*.png` are not committed). Flat 2D paintings of layout and sizes, not the game's renderer or final art.

## 0. Why build it, and why only with changes

1. **The verb is new.** Water that rises and falls under a boat, and a route that is open or shut because of it. `grep -rliE "windlass|narrowboat" src` finds nothing [E, 2026-12-10]. The only water-level idea in the repo is Venice's "high water" moment, which that design calls "a small, one-place effect" (`docs/research/2026-12-08-world-landmarks-pack.md:295`) [E]. Here it is the whole place.
2. **A rhythm, not a ride.** The cat does not row (Fjord Harbour, `2026-12-09-fjord-harbour-design.md`), does not ride a gondola from junction to junction (Venice, landmarks pack section 8), and does not wait for a tide (the brief's Mangrove Boardwalk: **I found no design for it in the repo**, `grep -ril mangrove docs` is empty, so that contrast is the brief's word, not something I checked). She *works* a machine with a helper and then the machine opens or closes her route.
3. **Almost everything is a kit that ships.** The boat as a seat she hops onto is the Docks punt's pattern (`src/placestory/docks/punt.js:1`, holds `session.perched`) [E]; the boat's path along the canal is `src/world/pathride.js` (`SPECS.cart`: open path with bumpers, `:20`) [E]; the people kit gives the lock-keeper [E: `withPeople`, `src/world/areas.js:18`]; water is `createWater` [E: `docks.js:4`].

**The changes** (what this verdict cuts from the brief's wish list):
- **Cut first if the budget bites: the swing bridge.** It is a second timing puzzle on top of the lock; the footbridge at the weir already gives a route that never waits (section 4.3). Without the swing bridge the place is still complete.
- **Cut: steering the boat.** The keeper tows it with a rope along a scripted path. The cat never drives; no new steering feel to test.
- **Cut: a second boat running at once.** One boat in the lock at a time (the second boat appears only for job J1).
- **Cut: a lock-state save.** The lock resets to "lower pound, gates as at spawn" every visit (section 10).

**When to say no instead.** If the owner would rather spend the slot on Venice, say no: Venice gives a whole city of water with a ride and a story, at 34 builder-days. The Lock is the small, quick sibling: the same "boat" nouns, a different verb. If Venice is built first, nothing here is wasted: the lock sim is a pure module either world could borrow for a "high water" moment.

## 1. What it is, in one paragraph

A quiet English-style canal on a soft grey-green morning, always a little misty. A towpath of packed earth follows the south bank. In the middle of the walk the canal climbs two and a half metres in one stone **lock**: two pairs of black-and-white gates with long **balance beams**, a post with a red **windlass** crank, and a **lock-keeper's cottage** with a garden. Painted **narrowboats** sit at the moorings, **ducks** keep the edges, and a white **swing bridge** crosses the upper pound. Tansy, the cottage cat, keeps the lock with the keeper. A boat called *Wren* waits at the bottom with a crate of lanterns for the evening party at the top, and she cannot get there alone.

## 2. How it differs from the nearest places

| | Docks | Venice-inspired canal city | Fjord Harbour | **Canal Lock** |
|---|---|---|---|---|
| Source | `src/world/docks.js` [E] | landmarks pack section 8 [E] | `2026-12-09-fjord-harbour-design.md` [E] | this doc |
| What water is | a harbour with piers; a still plane | **the streets**: boats are the ground, junction to junction | a fjord you row along | **a staircase**: one water level above another, joined by a machine |
| Water height | fixed (the Docks' `canal` water only draws a sluice gate at its end, `waterends.js:9,57`) [E] | fixed, except a one-place "high water" effect (landmarks pack `:295`) [E] | fixed | **changes under the boat, by the player's work** |
| Cat's verb | wander, jobs, the punt | hop between boats, ride the gondola, bell story | pull oars in turn | **wind the windlass with a helper, then cross when the gates are right** |
| Route | open piers | open: choose a canal at each junction | along a route, by boat | **gated: some ways are shut until the water is right** |
| Size / cost | 90,000-triangle row (`test/fixtures/area-budgets.json`) [E] | "near the Docks' size, must be measured" (`:296`) | not copied | **about 33,000 triangles (est.)** |

**Honest overlaps, and the answer.**
- *A moored boat you hop onto (Docks punt, Venice).* Same seat pattern; the new part is only that the seat's height follows the water (section 5).
- *Water you may swim in (Pines, Docks).* The canal is swimmable like any other water, with a way out every 10 m (est.), plus iron ladders in the chamber wall (section 4.2).
- *The Docks' "canal" id.* `waterends.js:57` draws a sluice gate for water whose id is exactly `canal` [E]. This world's id is `canallock`, so it does not trigger that and the lock draws its own gates.

## 3. The place (pictures: `plan.png`)

North up, the canal runs west (low) to east (high). **Walkable box about 120 x 70 m (est.)**, about the Farm's 120 m ground (as the Polder design cites it), a little shorter.

| Thing | Where (x, z) (est.) | Size | Notes |
|---|---|---|---|
| **Spawn** | (-52, 28), south-west meadow | | arrival signpost (the generator places it) |
| **Lower pound** | x -60..-8, z -8..2 | 10 m wide, water y 0 | moored boat *Wren* at x -35; reeds, ducks |
| **The lock** | x -8..+7, z -8..2 | chamber 11 x 2.6 m, rise 2.4 m, coping y +3.0 | two gate pairs (lower at x -8, upper at x +7), beams, ladders in both side walls |
| **Upper pound** | x +7..60, z -8..2 | water y +2.4 | boatyard moorings, bench; swing bridge at x +34 |
| **Towpath** | south bank, z 4, x -60..60 | 2.5 m, packed earth | ramps up on stone steps at the lock (1 in 5, about 12 m, est.) so the path climbs with the water |
| **Windlass posts** | (0, 6) on the lock-side lawn, and one at each gate end | red crank | the cat's work |
| **Lock-keeper's cottage** | (48, 14) | 9 x 6 m | garden, bench, the story's end |
| **Footbridge at the weir** | (-22, 0) | 1.5 m wide | **always open**: the way over that never waits |
| **Swing bridge** | (34, 0) | 2.5 x 10 m | closes when the boat is not passing (cut first) |
| **Edges** | pollard willows, a hawthorn hedge and a ditch on all sides | | never a wall |

**The four places worth walking to**: the lock (centre), the cottage garden (east), *Wren*'s mooring (west), the weir footbridge (south-west). Each can be seen from the next [J].

**Paths.** The towpath is the spine. A loop spawn, lock steps, cottage, swing bridge, footbridge, spawn is about 250 m, about 4 minutes at a trot (est.).

**How a flat place stays interesting.** The canal climbs (two heights, 2.4 m apart), the lock is a tall stone box, and the rail of the beams, the long boats and the ducks give moving lines across the flatness [J].

**The far edge.** Hedge and willow lines, with a painted horizon card of far fields and one church tower (the Moor's horizon pattern, `MOOR_HORIZON`, `moor.js:185`, kind `hills`) [E, quoted by the Polder design]; mist at the fog line (on the bare rung `fogFar` is capped at 85 m, `quality.js:295`) [E, quoted by the savanna design].

## 4. What the cat does there

### 4.1 The signature: work the lock (pictures: `full.png`, `empty.png`)

**Two jobs, two workers.** The *cat winds* the windlass (hold the action button at a post, a satisfying clank per turn; the crank turns, a paddle in the gate opens). The *helper pushes the beam* to swing a gate: the lock-keeper (a person from the people kit) in a solo walk, or the friend's cat in a co-walk. If the helper is a cat, the beam is pushed by it standing at the beam's end; if it is the keeper, it walks the beam round. After a short wait (3 s, est.) with no helper, the keeper always arrives, so a solo walk is never stuck.

**The five steps, in the only order the lock allows** (the pure sim, section 5, enforces it; the post's red/green tag says which step is next, never "wrong"):

| Step | Who | Takes (est.) | Water |
|---|---|---|---|
| 1. Shut the open gate | helper (beam) | 6 s | level unchanged |
| 2. Open the paddle | cat (windlass) | 4 s | starts to rise (or fall) |
| 3. Wait for the water | nobody | 15 s | rises 2.4 m |
| 4. Shut the paddle | cat | 3 s | level steady, both pounds equal |
| 5. Open the far gate | helper (beam) | 6 s | the way out is open |

So a whole rise is about 34 s of lock time, plus the boat sliding in (10 s) and out (10 s): **about 55 s per boat (est.)**.

**The route has a beat.** Her crossing rule is the whole point:
- A gate's **beam may be crossed only while that gate is shut**. Open gates swing their beams away (picture `full.png`: the upper gate is open and has no beam; `empty.png`: the lower is open and swung back).
- So with the lock **empty**, the upper beam is her way over the chamber; with it **full**, the lower beam is. During step 3 (filling) both gates are shut and both beams are crossable: **the wait is also the crossing window**, with the boat rising under her feet.
- **Interlocks (no stuck, no falls).** A gate will not start to swing while any cat or person stands on its beam; a paddle will not open while anything is in the chamber water; the windlass shows "not yet" (a tag) rather than refusing silently. She can always walk off a beam at either end.

### 4.2 Riding up with the boat (picture: `boat.png` for the look of the boat)

She may hop onto the boat's red roof from the coping or the lower towpath (the punt's hop, `src/game/rideleap.js` [E, quoted in the dune design]) and **ride the water up or down**, sitting while the boat rises 2.4 m. The seat record's `perchY` follows the water level (section 5). She hops off to the nearest free spot (`hopOffSpot`, `pathride.js` header [E]). In the chamber the walls are 3 m, so **iron ladders in the chamber walls** give her a way up from the water or the roof at *any* level: never stuck.

### 4.3 Other ways to cross, so waiting is a choice

1. **The lock beam**, when the gates are shut (above).
2. **The footbridge at the weir**, always open, a short walk from the spawn side.
3. **The swing bridge** (cut first): a hand-wheel on the bank turns it open for a passing boat and closed again; she can only cross while it is closed.

So a child who wants no waiting walks the footbridge; a child who wants the rhythm works the lock. Nothing is locked out [J].

### 4.4 Other verbs, all existing kits
Ducks to feed and follow along the edge, paw-prints in the towpath mud, a fishing heron that freezes as she passes (small critters from `src/critters.js` [E: the Farm's pond ducks come from there, quoted in the Polder design]), swimming with a way out, finds (a lost windlass crank, in the story), and the place jobs in section 6.

## 5. The tech: a pure lock sim, then everything reads it

New module `src/world/locksim.js` (name provisional), **pure**: no THREE, no clock, no random, in the family of `pathride.js` (`// ... No THREE, no clock, no random number`, `:1-3`) [E].

State `{ level, lowerGate, upperGate, lowerPaddle, upperPaddle, step }` (`level` 0 empty to 1 full; gates and paddles 0 shut to 1 open). Input per step: `{ dt, wind: 'lower'|'upper'|null, push: 'lower'|'upper'|null, beamBusy: {lower, upper}, chamberOccupied }`. Output: a **new** state (the pathride convention).

Laws the tests will pin: (1) a gate opens only when `level` is 0 (lower) or 1 (upper); (2) a paddle opens only when both gates are shut; (3) `level` moves only while a paddle is open and is monotone toward the pound it is open to; (4) nothing moves a gate while `beamBusy` of that gate is true; (5) nothing opens a paddle while `chamberOccupied`; (6) `step` never skips ahead; (7) a full wind/push script returns to the start state; (8) the same input stream always gives the same state.

Everything else is a view of it: the chamber water mesh's `y = lerp(0, 2.4, level)`, the boat's `y` (the boat is in the chamber only when its path `s` is inside the chamber), the seat's `perchY`, gate leaf angles, beam walkability (a boolean `gateShut`), and the cottage lamp. The boat's position along the canal is a `pathride` ride with a new `SPECS.narrowboat` entry (open path, bumpers, `vMax` 1.2 m/s, est.) [J: following the shape of `SPECS.cart`, `pathride.js:20`]; its height is not in the path (`posAt` is x/z only [E]) but comes from the sim. That `SPECS` entry is a one-line, no-behaviour-change addition for slice 2.

## 6. Place jobs (two, a third optional)

| Job | What | Shape |
|---|---|---|
| **J1: Right of way** | A second boat, *Pike*, waits at the top. Work the lock to bring it down. Pays the usual place-job reward | the lock, in reverse (falling), repeats the beat once |
| **J2: The lost windlass** | Three crank handles lie where boaters dropped them: in the reeds, under the swing bridge, behind the shed. Return them to the keeper's hook | a short walk-and-find, no wait |
| **J3 (optional): ducks home** | Walk the ducklings along the towpath to the pond | cut if the budget bites; the Farm and the Park already have duckling lines (`src/farmducklings.js:1`) [E] |

J1 teaches falling; the story teaches rising. Progress rides the existing jobs record [J: confirm in slice 2 that a new `JOB_PLACES` id needs no new key, as the Polder design also assumed].

## 7. The arc: "The Boat That Must Reach the Top" (Tansy, four stages, one a day)

For a young reader: short sentences, one new idea a stage, the same picture each time (the boat getting higher). Words go in both word sets, as every story does.

1. **The Boat at the Bottom.** *Wren* is stuck below the lock with lanterns for the evening party at the top. Tansy purrs at the keeper's door. Find the crank for the windlass (it is in the reeds). *Idea: the lock is a staircase for boats.* (Work only the first two steps, then stop: the gate stays shut.)
2. **Two to Turn.** The keeper helps. Wind the windlass while the keeper pushes the beam: close the lower gate, open the paddle, listen to the water. *Idea: it takes two.*
3. **Up We Go.** The water rises. Cross the beam while the boat lifts, hop onto its roof and ride up. *Idea: the water carries you.*
4. **The Top.** Open the top gate, tow *Wren* to the top moorings, and light the lanterns along the towpath. Tansy gets her supper in the cottage. *End.*

No timer, no loss: a wrong move shows a "not yet" tag. The arc is its own stage per day, like the other place stories.

## 8. Budget (all est., measured in slice 1 and set at measured +12%, the Farm's and Market's ruling, `area-budgets.json`)

| Thing | Triangles | Meshes | Notes |
|---|---|---|---|
| Ground (banks, towpath, steps, ditches) | 8,000 | 1 | one heightfield |
| Water (lower pound, chamber, upper pound) | 300 | 3 | `createWater`; the chamber one moves |
| Lock masonry, coping, ladders | 3,500 | (merged) | the paint bucket |
| Gates (4 leaves) and beams | 1,200 | 4 | turning groups, `noMerge` like the fair's rides |
| Paddles, windlass posts, hand-wheel | 400 | (merged) | |
| Narrowboat *Wren* (one moving, one moored) | 2,200 | 2 | the moving one is a group; the moored is merged |
| Swing bridge | 700 | 1 | turning group (cut first) |
| Cottage, boatyard shed | 4,000 | (merged) | |
| Footbridge, fences, bollards, lamps | 1,300 | (merged) | |
| Willows, hawthorn, reeds | 7,000 | 1 | tree bucket |
| Horizon card | 400 | 1 | |
| Wildflower and bank detail | 3,000 | 1 | noCast |
| **Built place** | **about 32,000** | **about 14** | casters about 6 |

**Life** (counted separately, as other places do): Tansy about 450, the keeper about 450 (people kit), the heron about 300, six ducks about 120 each. About 2,000 triangles and 6 to 9 meshes.

**Proposed row in `test/fixtures/area-budgets.json`** (a new row, no existing row raised): **meshes 20, casters 8, triangles 38,000**, until slice 1 measures. For scale: Snowville 6 / 3 / 47,400, the Jungle 9 / 4 / 55,900, the Docks 600 / 500 / 90,000 (est. from the files [E]). Draws: about 14 main pass, 6 shadow pass (est.). The iPad 7 is graphics-bound (`world-pack-ideas.md:23`) [E]; this is a low-overdraw place, and slice 1 ends with a frame-time reading before life is built.

**Start-up and size.**
- **Start-up growth: about 0 kB (est. under 0.2 kB).** A lazy chunk plus a stage; the only start-up-side lines are the generator's loader, switch and `STAGED_AREAS` rows. The start-up figure is 625.93 kB with slack 0.5 (`test/fixtures/startup-kb.json`) [E]; the 720 kB ceiling is not touched. `npm run headroom` decides.
- **Area chunk: about 35-45 kB gz (est.)**, under the 110 kB area ceiling (`AREA_GZIP_CEILING_KB`, `scripts/buildjson.mjs:34`, 110 kB) [E].

## 9. Switch, manifest and editions

**Id `canallock`**, switch **`?canallock=1`** (3-20 lowercase letters, a dev switch in `src/devworlds.js`, the generator's rule, `docs/new-world.md`) [E]. It does not collide with the Docks' `canal` (section 2).

Slice 1 as the generator writes it (`node scripts/newworld.mjs --id canallock --name "The Canal Lock"`, which adds the loader and entry-module lines in `src/world/areas.js:9`, the switch, a `STAGED_AREAS` row, the manifest row, the editions line and `test/canallock.contract.test.js`):

```json
{
  "budget": "staged", "flag": null, "gate": null, "id": "canallock", "jobs": null, "map": null,
  "modules": ["src/world/canallock.js"], "nameKey": null, "region": null,
  "storyPlace": false, "storyRecord": null, "walksKey": null
}
```

`features/editions.json`, slice 1 (the Hollow's line shape, `features/editions.json:18`) [E]:

```json
{"id":"world-canallock","kind":"feature","desc":"The Canal Lock (a canal with a working lock, slice 1: the place only)","switches":["?canallock"],"default":"off; ?canallock=1 starts a solo walk there (a dev switch, not in the menu)","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not built"}
```

At release it becomes a `place-canallock` line, region `"suburban"` (a rural, canal place, with the Farm, `src/regions.js:26`) [E, same reasoning as the Polder], and a map place on a road or towpath from the Farm [J].

## 10. Save keys

- **Slices 1 and 2: none.** The generator makes no walks key or story record (`newworld.mjs` header, `docs/new-world.md`).
- **The lock's state is never saved**: the lock, the boat and the windlass reset to "lower pound, boat at the mooring" every visit. No key for them, ever.
- **Slice 3 (the map, the story):** `walks.canallock` in `defaultState().walks` and a story record `canallock` in `STORY_PLACE_IDS` (`src/placestory/save.js:22`) [E, as the Polder design cites it]. That is the shape the owner approved in principle for world ids (2026-12-09).
- **How it fits the one reserved-ids save step** (`~/tripq-laptop/briefs/world-ids-all.md`, job `world-ids-all`, SAVE_FORMAT 12 to 13): that brief lists the ladder worlds (Bonebrook, Lake and Fen, Venice, Aurora, Skyreach, Savanna, Dunes, Great Wall, Terraces, Paris, London, Rock Canyon, Hill Path, Tulip Polder, Fjord Harbour, Pyramids, Easter Island, Hollow). **The Canal Lock is not on it.** Two cases: (a) if that PR is still open, add `canallock` (area id and record key) to its list before it merges; (b) if it has merged, the Lock needs either one more small registration at slice 3 (the next free format) or a place on the next batch. Both need the owner's yes only if the shape differs from the approved one. **Nothing in slices 1 and 2 waits on it.**
- **Not planned (each would be "save change: the owner's yes")**: a keepsake (a brass windlass to wear or put in the den); a saved count of locks worked.
- `test/fixtures/flat-trace.*.json` stay byte-identical: the lock does not touch flat-ground physics. The boat's seat uses the punt's perch, not the cat's walking.

## 11. Slice plan: layout, then life, then story; one job each, behind `?canallock=1`

| Slice | What | Size (est.) | Ends with |
|---|---|---|---|
| **1. Layout** | Generator run; `canallockplan.js` (every number above); ground with the two pounds and the stepped towpath; lock masonry and static gates (both pairs shut); moored boats; cottage, shed, weir footbridge; trees and horizon; `locksim.js` **pure and tested, not yet driving anything**; budget row | 4 days | a picture sheet from above, from the towpath and from the beam; a frame-time reading |
| **2. Life** | The windlass and gates driven by the sim; the helper (keeper) and the co-walk helper; the boat's `SPECS.narrowboat`, the seat with a moving `perchY`; ladders; ducks, heron; jobs J1 and J2; swing bridge (cut first) | 5 days | a short film of one full rise, with the interlocks hit on purpose |
| **3. Story** | Tansy, the four stages and their cues, both word sets, the catalogue row, map, region, road from the Farm, `walks.canallock`, the story record, the release editions line | 3 days | final pictures and a phone check; the save keys merge after HQ's review, the switch waits for the owner's pictures |

Total **about 12 builder-days (est.)**.

## 12. The tests a build would add

In `test/canallock.contract.test.js` (the generator creates it; new rows go there, CLAUDE.md) and `test/locksim.test.js`:

1. **Lock laws** (section 5, eight properties) as table tests, plus a seeded random-input run: any input stream keeps every invariant.
2. **Never-stuck flood** on a 1 m grid in each of the four settled states (empty/full, lower/upper gate open) and mid-swing: every walkable point reaches the spawn through a route that does not wait (the footbridge), and every beam, ladder, post, the cottage door and the boat's mooring is reachable at the right state.
3. **Beam walkability matches `gateShut`**: with a gate open there is no walkable surface on its beam; with it shut there is.
4. **Interlock tests**: a cat on a beam stops that gate's swing; a cat in the chamber water stops the paddle; both release when she leaves.
5. **Boat height equals water height** inside the chamber at every `level`; the seat's `perchY` follows; hop-off always finds a free spot at every level (ladder or coping).
6. **Helper fallback**: with no second player the keeper arrives within the set wait.
7. **Story arc** walked end to end in fake time from any start; **word-set parity** and the banned-word scan; **no save keys**: the slice 1 and 2 save corpus is unchanged.
8. **Budget row** (`area-budgets.json`), the manifest row (`test/worldmanifest.test.js`), and the generator's golden file untouched.
9. **Water-level view**: the chamber mesh's `y` equals `lerp(0, rise, level)` at several levels (a pure function test, no renderer).

## 13. Attacks on this design, with answers

| Attack | Answer |
|---|---|
| "Waiting is boring for children." | The wait is also the crossing window (section 4.1 step 3), the ride up is the reward, the footbridge never waits, and the steps are short (4 to 6 s of work each). |
| "The boat is moving ground, which the game does not have." | The Docks punt already carries a seated cat (`punt.js`, `session.perched`) [E]; the new part is only that the seat's height follows the water. |
| "A lock is hard to read." | The post's tag says the next step, and the picture is the explanation: two gates, never both open. |
| "It repeats Venice." | The verbs differ (section 2); and the lock is a pure module either world can borrow. |
| "The helper is a second player." | The keeper stands in for them in a solo walk, and arrives on a short timer. |
| "A cat in the chamber could drown the player's time." | The paddle will not open if anything is in the water, and ladders are always there. |

## 14. Decisions for the owner

1. Build it at all, or leave the slot to Venice? (My vote: yes, after Venice's first slice, because it is small and different.)
2. Add `canallock` to the reserved-ids save step now, or at slice 3?
3. Keep the swing bridge or cut it now? (My vote: cut first, add if budget remains.)

## What the mock-up does not show

Not the game's renderer: no lighting, mist, shadows, water shader or wind; no real cat, keeper or boat models (the cat is a flat shape); the beam is drawn as one plank where the real gate has two leaves with a beam each; no gate swing or water motion (two still states only); no 3D camera angle, no phone layout; boat and lock sizes are right to about 20 percent, not measured.

## Pictures (gitignored throwaway page; regenerate with it)

`node scripts/record-page.mjs --url file://<repo>/tools/verify/canal-lock.html --out tools/verify/canal-lock --shots full,empty,boat,plan`

| Picture | What to judge |
|---|---|
| `img/canal-lock/full.png` | the lock full: boat level with the upper pound, upper gate open, lower beam the way across; is "two heights joined by one machine" readable? |
| `img/canal-lock/empty.png` | the lock empty: boat down level with the lower pound, upper beam the way across; does it read as the same lock, a different state? |
| `img/canal-lock/boat.png` | a narrowboat from the towpath: long, low, painted; does it read as a boat she can hop onto, and is the colour right? |
| `img/canal-lock/plan.png` | the layout from above: the canal climbing west to east, the three ways across the water |
