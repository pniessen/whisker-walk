# Fjord Harbour: a rowing world between rock walls (design only, 2026-12-09, revised 2026-12-10)

**Revised 2026-12-10.** The first version (PR #690) recommended **not** building a world (drying racks as a fourth Docks job, rowing handed to the Lantern Canals). The owner then put the Fjord Harbour on the new-world build ladder, after Tulip Polder, and asked for the reviewer's objections to be answered. This version designs the world (the old option A). The old options B to D are in git history.

Lane E7 (future world planning). Docs and mock-ups only: nothing in `src/`, `features/`, `test/` or `scripts/` changes. Source idea: `docs/research/2026-12-08-world-landmarks-pack.md:119`. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file:line named), **[J]** my judgment, **(est.)** an estimate to be measured.

Pictures (flat shapes showing composition and sizes, not the game's renderer): `docs/superpowers/specs/img/fjord-harbour/` (listed in section 15).

**The owner has now said build.** The world goes on the ladder after Tulip Polder; the build starts when its turn comes and the world generator (PR #560) has merged. The owner approved in principle the new world's area id, story record and save keys (2026-12-09). Anything beyond those is marked **"save change: the owner's yes"** below.

## 0. Should we build it? Verdict: **build with changes**

**Build it as the place where two cats row.** The first review was right that the pitch's nouns all exist; the answer is to stop selling the nouns. What no place in the game has: a boat that goes **because paws pull oars**, in turn, along a route; water between walls with falls coming down; a path that goes behind one; a cove only a boat reaches.

The changes against the research pitch:

- **Added:** rowing as the world's signature verb, built here (4.4).
- **Dropped:** the aurora, the reindeer, lamp lighting and the scenery ferry.
- **Kept:** the drying racks, as the village's job.

**One condition [J]:** the second slice starts with a one-day rowing-feel build that a child tries. If pulling the oar is not fun, this is a pretty walk with a boat in it, and the owner should be told that before the story is built.

## 1. The objections, answered

| # | Objection | Answer | Where |
|---|---|---|---|
| 1 | Every noun already exists | The identity is rowing together plus the fjord as a place to do things. Lamps, scenery ferry, aurora and reindeer are gone | 1.1, 3, 4.4 |
| 2 | An aurora world is a night world | **The aurora is dropped.** The sky is a fixed blue hour at every clock time | 1.2 |
| 3 | No arrival | A boat from Lighthouse Point; she arrives rowing | 3.2 |
| 4 | Sámi respect | Reindeer stays dropped; made-up, animals-only village | 2 |
| 5 | Crowds the cosy-harbour slot | Table against Snowville, Lighthouse and the Docks | 1.3 |
| 6 | Fun on the fifth visit? | The tide changes the route; raids and finds vary. Honest: still the weakest point | 5.3, 12 |
| 7 | A world is 25-40k triangles | Budget by part, lazy, with the iPad 7 check | 7 |

### 1.1 The fjord is a place to do things

| Thing to do | What she does | What exists today (and the difference) |
|---|---|---|
| **Row** | pulls an oar, alone with a friend's help or with a second cat in turn | The Docks punt takes one cat straight across a canal after its story **[E]** `src/placestory/docks/punt.js:1-5`, `layout.js:27-37`. The Crystal Cave's river boat is one seat and moves by itself on a closed loop, past a 4.8 m fall **[E]** `src/world/crystalriverplan.js:29`, `crystalriverlive.js:2-9`, `pathride.js:21`. In couch play cat two can ride on the back, without steering **[E]** `src/coop/seatpillion.js:1-3`. **No ride is powered by the player's strokes** (I read these ride files; I did not read every ride) |
| **Go behind a waterfall** | climbs the shelf path to Curtain Ledge | The cave's fall is looked at from 12 m beyond the walkable edge **[E]** `crystalriverplan.js:29-30` |
| **Hear it answer** | a meow in Echo Narrows comes back twice from the far wall, with rings on the rock | The Crystal Cave's "echo" is a crystal humming after she leaves **[E]** `src/world/crystalecho.js:6`; the Gorge's Echo Cave is a name on a cave **[E]** `src/world/gorgeshape.js:161`. Meow stays "asking for help" (cue language): the echo is a side effect, never a step |
| **Find the cove** | rows behind a rock tooth; no path goes there | The jungle, reef and cave have hidden corners reached on foot or by swimming **[J]** |
| **Watch the view open** | the walls part as she rows north and the Great Fall appears | The long view is low rock and water; fog caps it at 85 m on the bare rung **[E]** `src/render/quality.js:295`, so the far card carries it there |

**Versus the Gorge.** The Gorge is high rock you **climb**: the goal is up, the floor is where you start. The fjord is water you **travel** between walls: the goal is along, the walls are scenery, sound and falls, and only one shelf path goes up, 5 m.

### 1.2 The sky: a fixed blue hour, and no aurora

**Decision: drop the aurora entirely.** Two places already have one (Snowville `src/world/snowvillelight.js:221`; Lighthouse, 1 walk in 6 and only from 21:00 to 04:00 `src/world/lighthousedetail21.js:19`, `:25`) and Aurora Ice Bay specifies a third. A fjord aurora on real night walks only is the broken promise the objection names: a child at 4 pm would never see it.

**The promise it keeps instead: it is always blue hour.** A low rose band under deep blue, warm windows in the houses. This is a shipped switch, not new tech: an area with `evening: true` gets its own dusk look on every walk and no weather rolls **[E]** `src/game/walklook.js:17-26`, `:65`, `src/game/session.js:278-281`. Lighthouse Point uses it for a golden evening (`src/world/lighthouse.js:6-7`, `:150`), Snowville for bright snow (`snowville.js:28`, `:80`). The fjord's is cool blue, so the two do not read alike **[J]**. It counts as a dusk walk only with the Glow Collar, as for those places (`session.js:278-281`), so no save effect.

**A correction to the first version:** it said the Docks' sky is near-black and called that their trick. The Docks' near-black `skyDusk` (`src/world/docks.js:483`) is used on dusk walks; by day they are overcast (`docks.js:128-131`). The always-dusk trick is `evening: true`.

### 1.3 The three nearest places (picture: `compare.png`)

| | Snowville | Lighthouse Point | Old Docks | **Fjord Harbour** |
|---|---|---|---|---|
| Look | snow village, firs, far ridge | headland, striped tower, rock pools | brick warehouses, a 7 m canal | **water between rock walls, falls** |
| Verb | walk, sled, ski | climb the tower | roof climbing, tipping things over | **row** |
| Time of day | always bright snow | always golden evening | overcast; dark on dusk walks | **always blue hour** |
| Ride | sled, skis, snowmobile | none (the far ferry is scenery) | punt, one cat, straight across | **rowboat, two cats, about 100 m** |

**Why a child would call it new [J]:** "it is the place where *we* row". The nearest competitor for that sentence is not one of these three but **Lantern Lake's planned canoe** (attack 11).

## 2. Respect

The village is **"Norway-inspired"** and made up: painted wooden houses, a boathouse, drying racks, steep rock. **The cast is animals only** (rule 8, `landmarks-pack.md:194`).

- **No Sámi content at all:** no symbols, dress, songs, sacred things, flag or stories.
- **No reindeer.** Reindeer herding is a Sámi livelihood, so a herder's reindeer would bring the culture in by the back door. (My recollection; check with a Sámi reader before any such wording reaches a player.) Snowville's rare wild reindeer is not touched.
- No real village, no real fjord's name, no flags, no church copy. Real-world words appear only on the postcard, flagged (section 10).
- The research points to a "Sámi note in section 5" (`landmarks-pack.md:121`); section 5 has general rules only (`:185-195`), which this section applies.

## 3. Layout and arrival (pictures: `layout.png`, `view.png`, `shelf.png`)

### 3.1 The plan (start values, north is -z)

**Walkable box 70 x 140 m** (x -35..35, z -70..70) (est.). For scale: Tulip Polder plans 120 x 100 (`2026-12-10-tulip-polder-design.md` 3.1) and the Docks are 76 x 80 (`docks.js:420`). The water runs north, 8 to 30 m wide.

| Spot | Where (x, z) | What is there |
|---|---|---|
| **1. The village** | south shore, z 42..68 | jetty (arrival) at (0, 45), four painted houses, boathouse, three drying racks at (15..25, 49..57), the morning boat's fish |
| **2. Echo Narrows** | z -4 | the walls pinch to 8 m of water; a meow comes back twice |
| **3. Curtain Ledge** | (-16, -26), 5 m up | the end of the shelf path, behind Curtain Fall |
| **4. Float Cove** | (21, -38) | behind a rock tooth, boat only: a small beach, an arch, glass net floats washed up |

- **Falls:** three. Thread Fall (east, z 17, thin), Curtain Fall (west, z -24), the Great Fall at the head (z -63). Sheets with moving stripes and pooled spray, the cave's way (`crystalriverparts.js`).
- **Paths:** the village meadow and shore (flat); the **shelf path** up the west wall, about 85 m, 1 in 3 or less, with two or three hops of at most 1.4 m (the no-skill budget is 1.6 up, 2.6 across, `src/climbing.js:28-31`) and a stone lip of 0.3 m or more on the water side, so she never falls.
- **Edges:** rock walls 18 to 24 m east and west (drawn past the walkable line); the Great Fall and fog north; south, a drystone wall, then a flat far card of open sea.
- **Deep water:** a shore chain of rock colliders (the cave's bank pattern, `crystalriverplan.js:19`) keeps a swimmer in the shallows. Beyond it is boat water.
- **The horizon:** two flat blue ridge layers beyond the Great Fall, in fog.

### 3.2 Arrival, and the first two minutes

**The door is Lighthouse Point.** A jetty on its strand, where a postal boat already comes in on some walks (`lighthousedetail21.js:5`), gets a small rowboat with a boarding prompt. The Docks were the other choice; they already have the punt and the grotto gate to the Crystal Cave **[E]** `src/teleport.js:123-126`. It is a gate pair like the existing ones (`TELE_ENDS`, `teleport.js:94`), with a new `jetty` look, opening after a couple of Lighthouse walks (est.).

| Time (est.) | What she sees and does | Cue |
|---|---|---|
| 0:00 | Already **in the boat**, 40 m out, the otter at one oar. Walls on both sides, the village windows ahead | camera beat on the village |
| 0:05 | The other oar lifts and glints. The action button pulls it; the boat surges. Doing nothing is fine, the boat drifts in | Twinkle on the oar |
| 0:30 | Bump at the jetty. Hop off. The otter ties up | Call rings from the otter |
| 0:45 | The racks: gulls sitting, three empty hooks, fish in a crate | Map pin once the first story step opens |
| 1:30 | Up the meadow she can see the shelf path and, behind Curtain Fall, a gleam | none: curiosity |
| 2:00 | The boat is waiting at the jetty, pointing north | the Pillar only if she asks |

On this first row an untouched boat drifts at 1 m/s, so the 40 m ends by itself in under 45 s. A later visit can skip it with "Hop off".

## 4. What she does there

Place jobs use the game's own step kinds (`src/jobs/recipe.js:8`: `listen, reach, sneak, follow, lead, carry, search, repeat, hunt, wade`). Rowing is a **ride**, not a step kind: a job reaches a boat-only spot with `reach`.

### 4.1 Job 1, "Fill the racks" (`fjord-racks`) (picture: `village.png`)

1. **carry**, three times: a fish from the morning boat's crate to an empty hook. The rack fills where she can see it.
2. **listen**: three gulls land on a rack and tug (the sight is the cue; the squawk is extra).
3. **sneak**: she creeps up; close and low, they flap off to the roof ridge, unhurt, with one indignant cry. Being seen only hops them to the next rack.
4. **Ending:** the otter shares a sprat; the gulls settle and watch.

**Gull rules (kept):** they leave unhurt, she never touches one, there is **no `hunt` step**. Which rack is raided and which side the crate is on vary by the walk's seed.

### 4.2 Job 2, "The glass floats" (`fjord-floats`)

1. **reach** Float Cove (row there; section 4.4).
2. **search**: three glass floats on the beach and in the arch, glinting.
3. **reach** the jetty again (row home); the floats go on the boathouse rail.

### 4.3 Job 3, "The dipper behind the fall" (`fjord-dipper`)

1. **follow**: a small brown bird bobs from rock to rock up the shelf path, waiting when she is far.
2. **reach** Curtain Ledge; the bird flies out through the water and she sees the view from behind it.

### 4.4 Rowing together: the `row` kind (picture: `rowing.png`)

**One boat, two thwarts, two oars.** Both cats sit; each pulls **their own oar in turn**.

- **Controls.** The action button pulls. The oar whose turn it is lifts and glints; a pull out of turn only splashes. **Holding the button** rows every one of her turns, so nobody needs timing. No stick steering: the boat follows its route.
- **Speed (est.):** two cats in rhythm 1.8 m/s; one cat pulling in a two-cat boat 1.2; nobody pulling 0.4 (a drift: **never stopped**).
- **Solo:** the otter takes the second oar. She still pulls hers. 1.2 m/s, slower than two cats.
- **The boat:** a new open-path row in `src/world/pathride.js` (`SPECS.row`, no loop, stops at the landings); stroke timing is a small pure function beside it (est. `fjordrow.js`, no THREE, no clock), tested alone.
- **Getting off:** "Hop off" sets both cats on the nearest landing; a walk that ends mid-ride sets her down there, as the punt does (`punt.js:4`).
- **Needs-two moment** (`?needstwo=1`): a fourth `Moment` kind, `row`, beside `push`, `gate` and `calm` (`src/jobs/needstwo.js:12-17`). In job 2, on a two-cat walk, six alternating strokes through the tide race at the cove's mouth shoot the boat through with a splash. Its test is "both seated, strokes alternating", not ground marks, so the 0.9 m mark radius (`needstwo.js:8`) does not apply. Solo walks never see it; 90 s and the boat goes through anyway (`needstwo.js:10`).
- **Couch co-op:** one client holds the boat and both cats, in a seat file like `src/coop/seatpillion.js` (here cat two has a paw in the ride, which pillion does not).
- **Online, not verified:** the first cat aboard owns the boat; the second sits at an offset from that cat's broadcast position and sends each stroke as a small `oar` event (event types are open strings, `src/net.js:203-212`). A spike in slice 2 proves it. If it will not feel right, online friends ride and row without turns (each stroke just adds speed).

## 5. The lead, the arc and coming back

### 5.1 The lead: Tangle, an otter

**Tangle**, our own invention: a broad, slow-spoken otter with a red neckerchief who rows the village boat and says little. Not a cat, so no clan word or rank arises. Name check: `grep -niw tangle src docs features` finds only the ordinary noun in comments (2026-12-10) **[E]**. An otter can plausibly pull an oar, which a gull or a seal cannot. (Lighthouse has a rare passing otter and Snowville skating otters; neither is a character.)

### 5.2 The arc: "The Drying Day" (four stages, one a day)

Cues follow `2026-12-08-cue-language-design.md` for **stories**: camera beat on every step, head turn after 10 s, Pillar after 20 s or on meow, Map pin while a step is open, Tangle's one line on the second ask.

| Stage | Child-sized steps | Marks |
|---|---|---|
| **1. The Second Oar** | (a) go to Tangle at the jetty (b) hop in (c) pull until the boat reaches Echo Narrows; meow and hear it answer (optional) | Call rings; Twinkle on the oar; Pillar on the narrows |
| **2. Fill Before the Frost** | (a) carry three fish to the hooks (b) shoo the gulls (job 1's steps, told as a story) | Twinkle on a fish; Pillar on the empty hook |
| **3. The Floats Are Gone** | (a) row to Float Cove (b) find three floats (c) row home | Pillar on the cove's mouth; Twinkle on each float |
| **4. The View From Behind the Water** | (a) climb the shelf path behind the dipper (b) sit on the ledge; below, Tangle rows out and slaps the water, and the walls answer | Pillar on the ledge; Celebration (never gold stars) |

Nothing fails; hopping off or leaving just leaves the step waiting. Words in both word sets; no series words; no player text in HTML.

### 5.3 A reason to come back

- **The tide changes the route** to the same cove: low tide straight through the arch; high tide round behind the rock tooth; mist by way of the bell buoy. Chosen by the **walk's seed** (as `lighthousedetail21.js:16-19` picks its rare walks), never the clock, so friends agree and a child cannot miss one by playing at the wrong hour. **The cove is open in all three.**
- Which rack the gulls raid, where the floats lie and their colours, and a rare seal on a skerry also vary by the seed.
- Two cats in rhythm is a thing to get better at, with no score.

## 6. Switch, manifest and editions (drafts; not added by this PR)

**Made with the generator** (`scripts/newworld.mjs`, which arrives with PR #560; read on branch `new-world-hollow-layout`, `docs/new-world.md` there):

```
node scripts/newworld.mjs --id fjord --name "Fjord Harbour" --desc "Fjord Harbour (a rowing world between rock walls)"
```

It writes a world reached only with `?fjord=1` (`src/devworlds.js`), with no catalog row, map place or save change. `features/worlds.json` row, as it writes it:

```json
{"budget":"staged","flag":null,"gate":null,"id":"fjord","jobs":null,"map":null,"modules":["src/world/fjord.js"],"nameKey":null,"region":null,"storyPlace":false,"storyRecord":null,"walksKey":null}
```

`features/editions.json` line:

```json
{"id":"world-fjord","kind":"feature","desc":"Fjord Harbour (a rowing world between rock walls)","switches":["?fjord"],"default":"off; ?fjord=1 starts a solo walk there (a dev switch, not in the menu)","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not built"}
```

Three things the generator's defaults do not cover: its bounds are 60 x 60 (slice 1 sets 70 x 140); it marks the place solo in `src/coop/table.js` (slice 2 turns couch co-op on); the story and map rows are slice 3's. At release the manifest row becomes `jobs: "src/jobs/places/fjord.js"`, a map node, `storyRecord: "fjord"`, `walksKey: "fjord"`.

## 7. Size, triangles, start-up and the iPad 7

A **whole world, lazily loaded**. New row in `test/fixtures/area-budgets.json` (read by `test/budget.test.js`), set from the measured build plus 12%, never over 40,000 triangles, and no other place's row raised.

| Part | Triangles (est.) | How |
|---|---|---|
| Rock walls, both sides | 11,000 | faceted, vertex-coloured, merged; no casters |
| Village (houses, boathouse, jetty, wall) | 6,000 | merged by material |
| Shelf path, ledges, cove, rock tooth | 4,500 | ground strips plus merged rock |
| Water and shore | 2,500 | `waters` footprints, no reflections |
| Racks and fish | 1,500 | merged; the job's fish are job props |
| Boat, oars, Tangle, gulls, dipper | 2,500 | a few small groups |
| Plants | 2,000 | instanced, off on LOW and LITE |
| Falls, far ridges and cards | 1,000 | flat sheets and cards |
| **Total** | **about 31,000** (ceiling about 35,000) | about 14 meshes, 4 casters (est.) |

**Chunks:** stage A `fjord.js` (walls, water, village) and stages in `STAGED_AREAS` (`scripts/buildjson.mjs`): b (boat, rowing, life) and story; 65 kB per stage, 150 in all. Estimate **55 to 70 kB gz** [J]. **Start-up:** the loader and switch lines only, about 0.1 kB (est.), under the 0.5 kB slack (`test/fixtures/startup-kb.json`, 625.93 recorded; ceiling 720). **World map:** the walk-around map chunk was 32.3 of 34 kB when the build ladder measured it (PR #751, not merged), so a new map circle needs room made first (slice 3 measures).

**iPad 7** (graphics-bound; the method is `docs/VISUAL-PASS.md`, "Measuring the iPad 7th generation": rungs 3 to 6 with the readout on). Measure from the jetty looking north (the long view), at Curtain Ledge (spray) and in the boat; compare with the Docks. **The likely cost is fill-rate, not triangles [J]:** water covers much of the screen and falls are see-through. So: opaque water, one see-through layer per fall, half the spray on LOW, none on LITE.

## 8. Save

| Item | Status |
|---|---|
| Area id `fjord`, its catalog row and `walks.fjord` | approved in principle (owner, 2026-12-09) |
| Story record `fjord` in `STORY_PLACE_IDS` (four stages) | approved in principle |
| Job ids in `jobs.done` / `jobs.last.fjord` once `fjord` is in `JOB_PLACES` | **save change: the owner's yes**, unless HQ rules it part of the area's step (`src/jobs/jobsave.js:1`, `:7`) |
| Journal pages, finds, a keepsake float, a Winter Lights third (`winter2026.fjord`) | **save change: the owner's yes**; none is designed |
| Tide, floats, racks, rowing | walk-scoped; nothing stored |

Slices 1 and 2 change no save (dev switch). The save step is slice 3's and takes the next free `SAVE_FORMAT` when it merges (`docs/save-format.md`). The flat-trace fixtures stay byte-identical.

## 9. Test plan

New rows go in `test/fjord.contract.test.js` (the generator writes it), not new files for beauty passes.

1. **Plan (pure):** bounds, houses, racks, falls, landings, shelf path; every job spot free of colliders.
2. **Never stuck:** a flood from spawn reaches every foot spot with no skills; the cove is reached only by the boat's stops; every stop has a dry landing; the shore chain is closed.
3. **Shelf path:** walked up and down (grade, lips, hops within the budget).
4. **Rowing (pure):** the same strokes give the same ride; speeds clamp; no input still arrives; hold equals perfect taps; solo with the otter finishes; hop off anywhere is a dry spot.
5. **Tide routes:** all three reach the cove for every seed; two clients with one seed agree.
6. **Needs-two `row`:** two cats open it; one cat never does; 90 s gives up.
7. **Jobs and words:** recipe validator, notice zones, jobs key, both word sets.
8. **Budgets and size:** `test/budget.test.js`, `npm run build`, `npm run headroom`.
9. **Reduced motion and lite:** no bob or spray motion; falls hold still; the ride still moves.
10. **Pictures and a child:** `tools/verify` page at 960 x 540 and 390 x 844; the rowing-feel try.

## 10. The postcard (flagged)

Both lines are my recollection; **check against a reliable source before use**:

> A fjord is a long, deep arm of the sea between steep sides, shaped by ice long ago. People near some of them have dried fish on wooden racks in the cold wind. Look for this: the racks by the jetty.

## 11. Slices (lane L8 d: one job each)

Weights are builder-days (est.), about **15**; the research said 11 (`landmarks-pack.md:124`) without a player-powered boat.

| Slice | What | Weight | Done when |
|---|---|---|---|
| **1. Layout** | the generator run (after #560 merges); the plan file; walls, water, falls, village, shelf path, cove, blue hour; tests 1 to 3 and 9; the budget row; pictures | **4** | she can walk the shore and ledge with `?fjord=1`; flood green |
| **2. Life** | **first the rowing-feel build**; the boat, otter, solo and couch rowing, then the online spike; tide routes; gulls, dipper, echo; the three jobs and `row` moment (behind the dev switch, not in `JOB_PLACES` until the save yes); tests 4 to 7; iPad 7 run | **7** | a child rows to the cove and back, alone and in two |
| **3. Story** | Tangle and "The Drying Day"; the Lighthouse jetty and arrival row; map circle, catalog row, walks key, story record (the save step); postcard; words | **4** | a child gets there from the map and finishes stage 4 |

## 12. Attacks and answers

1. **"Mind the racks is D1 again"** (old). Partly answered: the racks are now one of three jobs, not the reason to exist. Its carry-and-sneak shape is still D1's. **Still open, low weight.**
2. **"Shooing gulls is harming animals"** (old). Answered: they flap off unhurt; no `hunt`.
3. **"The fjord's nouns are built; this throws the fjord away"** (old, reversed). Answered by 1.1: rowing, behind the fall, the echo, the cove. A player could still say "pretty walls"; the rowing carries the world.
4. **"The racks crowd the Docks"** (old). Moot: nothing goes in the Docks.
5. **"A rack may crowd the market"** (old). Moot.
6. **"Fun on the fifth visit?"** Tides, varied raids and floats, getting in rhythm. **Still open** until children play it.
7. **"Why not row at the Docks?"** (old). Answered: its own world has its own boat, with no story punt to clash with.
8. **"The aurora is night-only."** Answered: dropped.
9. **"Privacy and security."** No player text, no new storage in slices 1 and 2, no Supabase; the `oar` event carries no words.
10. **"Did you verify the claims?"** Files named were read this session. **Not verified:** online two-cat rowing, chunk and triangle sizes, iPad 7 cost, whether rowing is fun, every real-world fact.
11. **"Lantern Lake has two cats in a canoe first."** The strongest attack now. The research plans a two-seat canoe there (`2026-12-08-great-outdoors-stories-jobs.md:136`); its review cut it to the punt pattern with no steering and the two cats as an optional picture (`great-outdoors-adversarial-review.md:144`, `:166`), and the Lake is ahead on the ladder. **Answer:** the Lake's canoe is a way to an island; the fjord's boat is the toy itself (turns, rhythm, routes). If the Lake ships stroke-powered rowing for two first, the Fjord loses its headline and the owner should look again. **Still open:** a decision (D4).
12. **"Turn-taking on a 9-year-old's patience."** One cat idle never stops the boat (0.4 to 1.2 m/s); holding the button needs no timing.
13. **"Cramped between walls: camera and height."** The shelf path is 5 m with a lip; the narrows are 8 m wide. The camera inside the narrows is unproven; slice 1 pictures it.
14. **"Salt water, cats and swimming."** The shore chain keeps swimmers in the shallows, so nobody is lost in deep water.

## 13. Decisions for the owner (likeliest to change first)

Settled: a world, not a Docks job; build it; area id, story record and save keys in principle.

- **D1. The names:** "Fjord Harbour" on the map, and Tangle the otter.
- **D2. Online friends:** must turn-by-turn rowing work online at release, or is couch rowing with simple online rowing enough (default: the latter if the spike is hard)?
- **D3. Job ids in the save:** list `fjord` in `JOB_PLACES` with the world's save step (default: ask at slice 3).
- **D4. Lantern Lake's canoe:** keep it a simple paddle so the rowing stays the fjord's (default), or build rowing first at the Lake and let the fjord reuse it.
- **D5. The door:** Lighthouse Point (default) or the Docks.
- **D6. World map room:** raise the walk-around map chunk's ceiling or slim it first (same question as the ladder's).

## 14. What this design does not do

No aurora, reindeer, lamp lighting, scenery ferry, human figures, real place names, scores, timers, fishing for sport, or anything that can strand a child. No code, no save change and no `features/` line in this PR.

## 15. The pictures

Rendered 2026-12-10 from `tools/verify/fjord-mockups/fjord-mockups.html` with `scripts/record-page.mjs` and the headless shell (960 x 540; `layout` 960 x 1040; `phone` 390 x 844).

| Picture | What to judge |
|---|---|
| `compare.png` | does "the place where we row" stand apart from its three neighbours? |
| `layout.png` | the size, the four spots, the shelf path and the three tide routes |
| `view.png` | the blue-hour sky and the long view from the jetty |
| `village.png` | the painted village and the rack job |
| `rowing.png` | two cats, two oars: is whose turn it is clear? |
| `shelf.png` | the path behind the waterfall (walked), against the water (rowed) |
| `phone.png` | 390 x 844: the walls, the boat and a "Row!" button under a thumb |
