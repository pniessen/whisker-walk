# Tinytown, the train-table world (design, 2026-12-08)

Status: DESIGN for the owner; nothing built. Lane E7 (future world planning). Source: idea 6 of `docs/research/2026-12-08-world-pack-ideas.md`
("Tinytown (the train table)", scores Distinct 5, Value 4, Effort M). Written in the shape of `docs/superpowers/specs/2026-11-28-viking-boat-design.md`.
Players: a girl of 11 and a boy of 9. Yardstick (owner): a game, not a toy box: things to do, problems, rewards, reasons to return.

**Tags.** A number is either read from a file (the file is named) or marked **(est.)**: my estimate, to be replaced by a measurement in the slice named.
Two corrections to the research note, found while reading the code: (1) the Viking boat is a *pendulum* (`src/fairsim.js`), it does not follow a path;
the path-following code is `src/world/pathride.js` (the boat, cart and sled rides: a polyline, a loop flag, **stops with a dwell**, and a hop-off from
precomputed free spots), and Tinytown reuses *that*; the Viking boat's part is only its boarding rule and its one-page shape. (2) "No save change" is not
quite true: every world needs a `walks` key (section 12).

## 1. What it is

The cat has shrunk to the size of a toy and stands on a giant train table: a green felt baize with a wooden rim and a toy picket fence, little painted
houses the size of a cat's den, a station at each side of a looping railway, a toy forest, a pond with a bridge, and two hills with tunnels. The sky is the room's
**ceiling** (pale, warm, with one big round lamp for a sun) and the horizon is the **table edge**: the rim, then a dim room far below. Everything is bright, clean, flat-painted
and a little wobbly, like a toy-shop window. No frowns, no dark corners, nothing that can hurt her.

Pictures (a throwaway page, flat toy primitives; **the real look is the slices' job**): `tools/verify/tinytown-mockups/` (section 15).

## 2. Layout (the plan)

North is -z, east is +x, as everywhere (`src/world/snowvilleplan.js`). The table is the place's `TINYTOWN_BOUNDS` (a `*plan.js` constant, like `SNOWVILLE_BOUNDS`).

| Thing | Number | Source |
|---|---|---|
| Table (walkable) | x -32 to 32, z -22 to 22: **64 x 44 m** | (est.). Places run 64 x 64 (Treehouse), 72 x 64 (Crystal), 80 x 72 (Snowville, Greenhouse), 84 x 96 (Reef) in `src/world/*plan.js`. A 64 x 44 table is the smallest world after the Market (42 x 44), right for "tiny" and cheap. |
| Rim and picket | rim wall 1.6 m (a collider; a test checks it is above the leap's reach), toy picket on top for the look | (est.) |
| Loop | an ellipse about the middle, 24 m east-west x 14 m north-south, **about 121 m** round (Ramanujan) | computed; the loop leaves 8 m of felt to the rim |
| Stations (4) | **Depot** (west, Clack lives here) at (-24, 0); **Town** (north) at (0, -14); **Forest Halt** (east) at (24, 0); **Lakeside** (south) at (0, 14) | (est.) |
| Switch (the points) | **J1** at (-20.8, -7) splits the line; **J2** at (20.8, -7) joins it. *Long way:* Depot, Town, J2. *Short way:* a chord through the Hill tunnel (5 points, 41.6 m between J1 and J2), skipping Town. The train follows whichever way the lever is set. | (est.); `pathride.js` has no branch, so the two routes are two closed polylines sharing a stem (section 4) |
| Tunnels (2) | **Hill tunnel** on the short way (hill centre (0, -1.5), 14 m wide, 2.9 m tall); **Mill Hill tunnel** on the loop at (17.4, 9.9) (10 m wide) | (est.) |
| Toy forest | about 60 cone-on-a-stick trees, 0.8 to 1.5 m, filling the east third (x 10 to 30); a felt path through it; a hollow log | (est.) |
| Town | 14 toy houses, 2.2 x 1.7 m, four colours, pyramid roofs; a pond 12 m wide south of the hill with a plank bridge | (est.) |
| Station size | platform 8 x 3 m, deck 0.5 m (the cat steps up; compare `STATION.deckY` 0.85 for the coaster in `fairrides.js`); a hall; a **flat roof at 3.1 m the cat can climb to by toy steps** (the photo spot) | (est.) |
| Track | gauge 0.9 m (cat-wide; `COASTER.gauge` is 0.42 half-gauge), sleepers 1.5 x 0.3 m every 0.7 m. The cat can walk on and across the rails: they are decoration, never a wall. | (est.) |
| The ceiling lamp | one emissive disc far above the table's north-east, the "sun"; the directional light comes from it | (est.) |

Rule: **everything is reachable on foot.** The train is the fun way round, never a gate (anti-goal: nothing locked behind a ride). The felt is open between the stations; houses and trees have circle colliders, the track none.

## 3. The look (flat toy shapes, cheap by design)

Boxes, cones, cylinders and a few spheres in four to six bright flat paints (the toy palette of `RIDE_PAINT` in `fairrides.js` is reused: red, cream, gold, sky, green, wood). No textures beyond the felt's grain.
**Sky:** `src/render/sky.js` draws a vertical gradient: ceiling cream above, wall peach at the horizon, a dim room floor below the rim. **Light:** a warm key from the lamp (shadows on, like other areas, using `createShadowFit`), a hemisphere fill. It never gets dark (the Lighthouse's rule; the iPad 7 is graphics-bound, so no night mode, no fog, no transparency; see attacks).
Reduced motion changes nothing here (the look is still); it changes only the camera sway (section 5).

## 4. The ride (the train)

Reuse: `src/world/pathride.js` for the sim (a **new row `train` in `SPECS`**: loop true, bumpers false, vMin 1.6, vMax 3.2 m/s (est.; between the cart's 3.0 and the sled's 8), laneHalf 0, stops = the four stations with dwell 8 s (est.)), the **Viking boat's boarding** (the action/jump press at a stage, taken seats, "only boarded while it stands or has all but stopped", `jumpTarget` in `src/fairsim.js`), the **sled's camera carry** (`src/world/snowvillesledlive.js`, `SEAT_FRAME`), and `src/game/rideleap.js` (the leap onto the seat and `createCameraHandback`).
New: the two-route loop and the lever. Pure rules in `src/tinytownsim.js` (no THREE, like `fairsim.js`): a route is a closed polyline; the lever picks route A (long) or B (short) **at J1 only while the train is not between J1 and J2**, so a train is never rerouted under itself.

- **Shared clock.** Like the Fairground rides, the train runs on the walk's shared clock, so a couch partner sees the same train. It dwells 8 s at each station, so there is always a train to meet within about 20 s of walking up (lap: 121 m at 2.4 m/s about 50 s + 4 x 8 s dwell = about 82 s (est.); the short way is 41.6 m + the loop minus Town's arc).
- **Getting on.** Walk up to the platform, press the action (jump) button. The paw hint shows. Two seats (benches, front and back); a partner gets the other; a taken seat is never offered.
- **Choose a station.** While aboard, a **ride card** shows four picture buttons (a house for Depot, a tower block for Town, a tree for Forest Halt, a wave for Lakeside; 64 px each, no words), the next stop lit. Tapping another (D-pad left/right on a pad, a key on keyboard) sets the destination; the train runs there and stops. With no choice it goes on to the next station. Mock-up: picture 7.
- **A "stop" is always available** (the brief's rule). The big red **STOP** button (and the same action press the ride card also shows) eases the train to a halt in **at most 2 s (est.)** wherever it is, and the cat is set down on free felt beside the track (the sled's `hopOffSpot`: precomputed free spots along the line, never on a rail or in a tunnel). A tunnel stop rolls on to the tunnel mouth first (at most 3 s, est.). A test floods every point of the lap and the short way, as the sled's does. **No fail screen, no timer, nothing to lose.**
- **Getting off at a station.** Any dwell: the action press hops onto the platform. If she does nothing, the train waits its dwell and **goes on without her only if she is not aboard**; an aboard cat keeps riding (she can always press STOP).
- **Camera on a moving ride** (the risk named in the research): reuse the sled's carry: the camera moves by the cat's own movement (so it never lags), pulled out 40% and up 0.45 m (`SEAT_FRAME`), eased in at 2.4 per second, **looking along the line 1.5 to 2.5 m ahead** (`lead`, scaled by speed; est. for the train), never rolling, never swinging sideways. At the points the camera keeps its heading (no jump when the route changes). **Tunnels:** the hill's lid is hidden (`visible = false`, so no transparency) while the camera is inside the tunnel's zone; she rides through the open tunnel bed lit by a small lamp strip. Reduced motion: the carry is the same but `camEase` is halved and the look-ahead lead is 0 (steady).
- **Leaving the table.** The train never leaves its two polylines; the rim is a wall; nothing falls off the edge (no fall rule exists, none is told).
- **Reward.** First ride in a walk: one friendly line (`All aboard! Clack's little train is running.`), once through the walk-toast gate. Paws follow the Viking boat's rule: a lap ridden with her cat aboard (a stop-to-stop ride of at least 60 m, est.) pays a small award (6 paws, the boat's `AWARDS.boatride`; (est.) the same) for the first 2 rides of a walk, keyed in the discovery log. No new save key (the boat's own pattern: an `AWARDS` tally).
- **Sound.** Existing audio helpers only: a soft `creak`-like clack on each rail joint, a bell at each stop, the whoosh as it enters a tunnel; quieter with distance, silent past 16 m (the boat's rule). No new files.

## 5. The life (what moves when nothing is happening)

Cheap and flat, so the table feels played with: a toy crossing barrier that dips as the train passes, signal arms that swing, **toy passengers** (cone-and-ball pegs) waiting at stations and wobbling, a toy windmill on Mill Hill, bunting on the Town hall, a wind-up mouse that scuttles along the felt on a short loop (a critter on the wild-animal pattern, not a hazard), the pond's boat bobbing on a sine. **Clack** (the wind-up engine) stands by the Depot. All of it is a handful of posed Groups driven by the shared clock.

## 6. The arc: Clack's Grand Opening (seven beats)

Cues follow `docs/superpowers/specs/2026-12-08-cue-language-design.md`: a thing to take is a **Twinkle**; the place a step wants is the **Pillar** (at most one in view); a caller is **Call rings**; the open step has the **Map pin**. A story gets the *most* help: camera beat on the goal when a step opens, head turn after 10 s, Pillar after 20 s without progress (progress = 3 m closer or a step event), one line from a character on a second ask, the asking action is *meow* (V key, meow button, pad button). The first-time rule applies. **No text-led step:** every step is found from where the last ended by a character, a sound or a picture (PR #66's standard, cited in the great-outdoors review section 8). Clack never speaks: he **clacks** (a rhythm that slows as he runs down) and shows **picture bubbles** (a key, a lump of coal, a flag).

| # | Beat | What the child does (child-sized) | How she knows (cue) |
|---|---|---|---|
| 1 | **Clack runs down** | Arrives at the Depot. Clack is slowing in the middle of the felt; he stops. Walk up to him. | Call rings from Clack with his slowing clack; camera beat on him; Pillar after 20 s. A picture bubble: a key. |
| 2 | **The key** | Find the big brass key. It rolled into the **toy forest** (by the hollow log: one fixed spot, since the story is not a hunt). She may walk or ride Forest Halt's train. | The key's Twinkle shows from about 20 m; Pillar on Forest Halt's side after 20 s; the paw-trail on a meow. |
| 3 | **Wind him** | Carry the key back and **hold the action by Clack's back**: the key turns, tick tick tick; his wheels spin, he shuffles, steam puffs, then he coughs and stops: cold boiler. | Pillar on Clack; bubble: a lump of coal. |
| 4 | **Three coal-nuggets** | Fetch three black nuggets one at a time to the Depot's coal bunker: one in the **tipper truck at Town**, one **under the pond bridge** at Lakeside, one in a **tunnel's side niche** (Mill Hill). Any order. The bunker shows 1, 2, 3 lit. | Twinkle on each nugget; the bunker's glow grows; Map pin on the next nugget's place when she asks. The count lives in the story record's `flags` bits (3 bits). |
| 5 | **The signal flag** | Clack puffs, runs, but the signal at J1 is bare: the flag blew onto the **Town station roof**. She climbs the toy steps (the stair-climb rules, `docs/superpowers/specs/2026-12-07-cat-gait-design.md` and the merged stair climb) and carries it to the signal post. | Twinkle on the roof flag; Pillar at the steps after 20 s; the signal post is a Pillar target. |
| 6 | **Set the points** | The track forks and Clack needs the **short way**. Hop onto the lever (action at J1) to switch it; the train's chord lights. (A small teaching moment: the world answers at once, the line glows.) | Pillar at the lever; the line that will be used lights gold-white on the felt (round dots, not a four-point star). |
| 7 | **The Grand Opening Run** | Climb aboard Clack's train (the cab bench) for one lap. At each of the four stations Clack stops and **rings his bell**; she presses the action to light the **station lamp** (if she does not, Clack rings it himself after the dwell, so she is never stuck). After the fourth lamp the whole table lights, the toy people cheer, confetti falls (white and many colours, never gold stars). | Camera beat on each station as the train arrives; the lamp is a Pillar until lit. |
| End | **Clack's thanks** | Clack gives a **brass key charm** (a collar piece, prize-style, price 0, derived from story step 7, like `snowclasp` in `src/progcatalogue.js`). He stays running by the Depot for good. No death, no goodbye: a happy ending in the Hollow review's sense (great-outdoors review section 5). | |

Two-cat: both cats may help in any beat; there is no needs-two step (the review: needs-two is off by default). Both can ride the beat-7 train on its two benches, each lighting lamps on her own device.
Reading load: none. Each beat's picture bubble is a drawing. (The place stories keep their usual phrase table for the preview card and one toast line each; words are a build-slice decision under `src/placestory/`.)
Pacing: **not time-gated**, all seven beats in one session (about 15 to 20 min, est.). A reason to return is the jobs (section 7), not a wait.
Story-first gate: place jobs wait until the story is told (`jobsApply`, `STORY_DONE_STEP` in `src/jobs/jobflag.js`); the great-outdoors review flagged that this means errands only for the first days. Here the story is one session, so the gap is short; recorded in attacks.

## 7. Place jobs (three)

After the story (a row in `STORY_DONE_STEP` at step 7, like Snowville). Each is a recipe in `src/jobs/places/tinytown*.js` using only existing kinds (`src/jobs/kinds.js`: `reach`, `listen`, `carry`, `lead`, `follow`, `search`, `repeat`). Marks per the cue language (job level: camera beat on the first step only, Pillar after 45 s, a line on the third ask).

| Job | Idea | Kinds | What makes it replayable (the review's lesson: a different *question*, not a different prop) |
|---|---|---|---|
| **Passengers** (`tinytown-passenger`) | Three peg passengers wait at stations, each with a picture of where they want to go (a house, tree or wave on a ticket). Carry or ride them there. | `carry` (x3) with an optional ride | The three tickets are a different mix each day, and the **order** matters because the train's dwell and the lever shape the quickest plan; no score, but the finish line shows how many *rides* it took (a tiny planning pleasure, no loss). |
| **Set the points** (`tinytown-points`) | A little mail truck must reach Lakeside; the lever decides whether the *long* or *short* way carries it; she watches and corrects. | `reach` (lever), `listen` (hold at the signal to watch it run) | The destination changes by day, so the right lever state changes: a real choice with an immediate, visible answer. Reuses the lever from beat 6. |
| **Roof photograph** (`tinytown-photo`) | Climb to the Town station roof and take a picture of the whole table at a golden moment when the train and a wind-up mouse are both in frame. | `reach` (the roof spot), `listen` (hold 3 s for the shot) | The wait is for the world (train and mouse cross), so she sees the table run; the album gets the picture (photo mode already exists; **no new save field**). |

A fourth idea, a **collection of eight toy passengers** (each with a hat; a shelf in the den) would give a finish-line, but it needs a save field: not in this design; listed under owner questions.

## 8. Budgets

### Triangles and meshes (est. until slice 1 measures them)

`test/budget.test.js` imports each area's `build` and compares it with `test/fixtures/area-budgets.json` (meshes, casters, triangles, upper bounds; a row is added with `node scripts/recordbudgets.mjs tinytown <meshes> <casters> <triangles> [note]`). Existing rows for scale: Greenhouse 83 / 8 / 64,730, Moon 28 / 9 / 41,200, Crystal 13 / 2 / 22,200, Seaside 85 / 45 / 34,900, Park 210 / 170 / 40,000, Fair 250 / 180 / 80,000, Docks 600 / 500 / 90,000. `docs/VISUAL-PASS.md` section 0: the scene is **draw-call bound, not triangle bound**, so the scarce resource is the mesh count: instance the repeated things, merge by material.

| Part | Triangles (est.) | Draws (est.) | How |
|---|---|---|---|
| Table slab, baize, rim walls | 200 | 6 | boxes |
| Track: about 380 sleepers + rails | 8,000 | 3 | one `InstancedMesh` for the sleepers, two swept rails |
| 4 stations (hall, platform, roof, steps, sign) | 6,000 | 12 | merged per station by material (`mergeprops.js`) |
| 14 toy houses | 2,100 | 5 | merged by colour |
| Toy forest (about 60 trees) | 2,900 | 3 | two `InstancedMesh` (trunks, cones) + the hollow log |
| 2 hills and tunnel arches | 1,800 | 6 | 2 lids (hideable), 4 portals |
| Pond, bridge, windmill, bunting, barrier, signals | 2,500 | 14 | merged noCast |
| Train (engine + 2 wagons) and Clack | 3,600 | 14 | `noMerge` groups, like the rides |
| Picket fence, ceiling lamp, far room | 1,400 | 4 | one instanced fence |
| **Total** | **about 28,500** | **about 67** | |

**Proposed row `tinytown`: meshes 160, casters 90, triangles 32,000 (est.; the measured bare build plus 12 to 15% as for Seaside's row; recorded in slice 1).** The two-cat couch scene (place + both cats, the Fair's pattern) adds the cat rigs and stays far below its 99,950 ceiling (est.). On the iPad 7 (graphics-bound, `docs/VISUAL-PASS.md` and the perf notes) the table is cheap: no water shader, no transparency, no fog, no particles beyond confetti (once).

### Start-up and download

- **Start-up growth: about 0.3 kB (est.)**, the registry lines only: `AREA_LOADERS` and `AREA_ENTRY_MODULES` entries (`src/world/areas.js`), the catalog row, a `PLACE_WORDS` pair, the `LAYOUT` and `GATE_PLACES` lines, the flag file `src/tinytownflag.js`. All the world, ride, story and job code is lazy. The recorded start-up (`test/fixtures/startup-kb.json`) is 625.93 kB + 0.5 slack; the 720 kB ceiling is untouched. The `scripts/recordstartup.mjs` is run only if the registry lines push it; the rule is to stay under 0.5 kB.
- **Lazy by construction (`test/worldmanifest.test.js`, `lazyProblems` in `scripts/buildjson.mjs`):** the world module is a dynamic entry, never imported from start-up code.
- **Staged:** `budget: "staged"`, a `STAGED_AREAS` row like Reef's and Crystal's (`stageCeiling` 65 kB, `totalCeiling` 150 kB): the **landing** (layout and look, est. 35 to 45 kB gzip), stage **`tinyride`** (the sim and live wrapper, est. 12 kB), stage **`tinystory`** (the arc, the jobs and their words, est. 20 kB). The per-area ceiling is `AREA_GZIP_CEILING_KB = 110`.

## 9. How it is reached, and the manifest

How a child gets there: a **teleport gate** (`gate: "tele"`, `src/teleport.js`), like the Greenhouse and Snowville. The research's nearest neighbour is the Old House, so the proposal is **a small toy cupboard in the Old House** (a gate that opens after 2 House walks, `requires: { area: 'house', walks: 2 }`); an alternative is a toy stall at the Market (the owner's call, section 14). On the world map a `GATE_PLACES` node at **[1700, 340] (est.)**, east of the Farm and 170 below the Jungle at [1700, 170] (the map needs places at least `2 * PLACE_R` = 168 apart; `PLACE_R` is 84, `WORLD` is 1840 x 920). The slice 1 map pass confirms the no-overlap test.

The manifest row for `features/worlds.json` (to be added in slice 1, **not now**; keys in the file's order):

```json
{
  "budget": "staged",
  "flag": "tinytown",
  "gate": "tele",
  "id": "tinytown",
  "jobs": "src/jobs/places/tinytown.js",
  "map": { "node": "tinytown", "table": "GATE_PLACES" },
  "modules": ["src/world/tinytown.js"],
  "nameKey": "CATALOG.areas.tinytown.name",
  "region": "other",
  "storyPlace": true,
  "storyRecord": "tinytown",
  "walksKey": "tinytown"
}
```

(`storyPlace` true needs a row in `PLACE_STORIES`, `src/placestory/list.js`, and `storyRecord` an id in `STORY_PLACE_IDS`: see section 12. The toy passengers are the world's own pegs, so `modules` does not list `src/people/index.js` and the jobs module has no `NEEDS_PEOPLE`.)

The `features/editions.json` line (also slice 1; one line, per `test/editions.test.js`):

```json
{"id":"place-tinytown","kind":"place","desc":"Tinytown (the toy train table: Clack's story, a ridable train with a stop button, three jobs)","area":"tinytown","switches":["?tinytown"],"default":"off until the owner has seen the pictures; ?tinytown=1 turns it on","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"}}
```

Other tables `docs/new-world.md` lists, each a slice-1 line: `CATALOG.areas.tinytown` (name "Tinytown", price 0, the gate), `defaultState().walks.tinytown`, `REGIONS`, `ICON` in `src/ui/territorymap.js`, `PLACE_WORDS` (both word sets), `JOB_PLACES` and `STORY_DONE_STEP` in `src/jobs/jobflag.js`, `PLACE_LOADERS`, a `STAGED_AREAS` row, `public/places/tinytown.jpg` and `thumb/tinytown.webp` (`scripts/bake-places.mjs`), the budget row, and `areaShown` in `src/edition.js` for the flag. Not checked by any test, listed in `docs/new-world.md`: the builder, the gateway, the story card (`src/ui/storycard.js`), journal pages and prizes.

## 10. Save keys

- **Ride, jobs, photo, lever: none.** The lever and the train's position are session state (the shared clock); the ride award reuses the `AWARDS` tally pattern of the boat; the photo goes to the existing album.
- **Needed, and a save change: the owner's yes.** (a) `walks.tinytown` in `defaultState().walks` (`src/progsanitize.js`): without it the walk count is `NaN` for good (the comment at line 123 onward). (b) The arc's progress: an id `tinytown` in `STORY_PLACE_IDS` (`src/placestory/save.js`), which fits the **existing** record shape (`step` 1 to 7; `flags` three bits for the coal-nuggets); no new field. Both are an entry in `docs/save-format.md`, and per `CLAUDE.md` merge only with the owner's yes (or his in-principle approval of a "new place" format change). **Marked: save change: the owner's yes. Kept as a separate later step (S0 in section 13)**, which the other slices wait on only for *walking in*.
- The prize charm is derived from the story step (no new key), the way `snowclasp` is.

## 11. What the tests will pin (slice by slice)

`test/tinytownsim.test.js` (pure): the lever cannot reroute a train between J1 and J2; every point of the lap and the short way has a free hop-off spot; STOP halts within 2 s from any speed; boarding only while the train stands; two seats; the lap is deterministic from the clock. Contract rows (not new files) in the area's `*.contract.test.js` for the beauty and look; `test/budget.test.js` gets the `tinytown` build and row; `test/worldmanifest.test.js` and `test/editions.test.js` check the lines; flat-trace fixtures are untouched (no walk physics change).

## 12. Attacks on my own design (answered)

The great-outdoors review (`docs/research/2026-12-08-great-outdoors-adversarial-review.md`) attacked repetition, unbuildable two-player steps, sad endings, optimistic costs, night readability on the iPad, and weak guidance. Same questions here.

1. **"It is a toy box, not a game: ride round, look, leave."** The arc has a real problem (a run-down engine, a cold boiler), three different verbs (carry, wind by holding, climb), and a world change (the table lights up). The jobs add a choice. *Weakness acknowledged:* the ride itself has no goal without a job; the answer is that beats 2, 4, 6 and 7 and the passenger job all use it. If the owner finds it flat, the cheap fix is a fourth job (see 8).
2. **"Beats 2 to 5 are all fetch quests."** Four of seven beats are a carry or fetch, the review's own complaint about Great Outdoors. Mitigation: each fetch is a *different place and gesture* (forest, tipper, under the bridge, tunnel niche, roof by stairs, hold-to-wind, lever, ride-and-ring), and no two are the same job in `src/jobs/places/*`. Residual risk: stages 2 to 4 are three trips. If playtest finds them flat, **fold 3 coal-nuggets into 1** (a tipper truck of coal the train carries: the ride *is* the carry) and keep the rest.
3. **"The ride goes where the child has not chosen."** The research's risk. Answered: a ride card to choose, a STOP on screen at all times, a hop-off that always lands on free felt, nothing locked behind a ride, the train waits at stations, and it never leaves two fixed polylines. *Residual:* the ride card is a **new on-screen control** and the recent arcs rule says "no new buttons" (`docs/superpowers/specs/2026-12-07-next-arcs-design.md`). It appears **only while aboard**, like the fair's ride prompt, with no words; the owner decides (section 14).
4. **"Tunnels hide the cat; a moving camera makes phones sick."** The lid hides (no transparency), the tunnels are 10 to 14 m (about 5 s at 2.4 m/s; est.), lit by a lamp strip; the camera never rolls or swings; the speed (1.6 to 3.2 m/s) is a third of the sled's. Reduced motion halves the ease and drops the look-ahead. *Residual:* a 390 x 844 phone check in slice 2 (picture 7 is the mock-up) is the decider.
5. **"A 64 x 44 m table with a 121 m loop is dull to walk."** Walking across takes about 15 s at normal speed (est.); the loop is why a ride exists, and four stations each have something (Clack, the tipper, the bridge pond, the forest). Not a place for exploring; a place for *doing the arc*. If the owner wants a bigger table, the cost is cheap (felt and fence) and only the loop scales.
6. **"Triangles are cheap, meshes are not; 67 draws plus a train will hurt the iPad 7."** The estimate (67 draws, 28,500 triangles) is under every other area's mesh row except the very small ones; track sleepers, trees and the fence are instanced, houses merged. The estimate is *the* thing slice 1 measures first, before art; a ceiling over the row stops the slice.
7. **"A room beyond the table edge on a phone is empty."** The sky gradient plus a dim room floor is deliberately plain; the picture (5) shows rim, picket and cream ceiling. *Residual:* the "horizon" may read as a flat painted wall; the owner judges from the picture.
8. **"Only three jobs, and the best idea (a collection) needs a save change."** True; the three jobs are all genuinely new (a ride-based plan, a lever choice, a timed photo), unlike 11 of 20 in the Great Outdoors pack. The toy-passenger collection is held back on purpose: it is the review's "thing to finish and show", and costs a save field.
9. **"Jobs wait for the story, so day one has errands only."** Same finding as the review (`jobsApply`). The story is one session here, so the wait is 15 to 20 minutes, not five days.
10. **"Another place for the same cost as ten beauty passes."** M about 12 days (est.), three slices, behind a flag, owner sees pictures after slice 1. It is the most *distinct* idea of the ten (Distinct 5) and the cheapest in triangles. The research ranks it; the strategy review's partial freeze (`docs/game-strategy-review-2026-12.md`) is the owner's call, hence the flag.
11. **"The save change makes it not mergeable."** S0 is a tiny separate step; if the owner says no, the table cannot be walked (no `walks` key), so nothing user-visible lands.
12. **"Co-walk: a partner device must agree on the lever."** The lever state is on the shared clock like the train; a test pins that two devices reading the same clock see the same route. *Residual:* a lever flipped on both devices at once: last write by clock wins (the boat's rule).

## 13. Slice plan for L8 d) (each slice one job; layout, then life, then story)

Estimates in builder-days (est.), Sonnet builders with review, each slice behind `?tinytown=1`.

| Slice | What | Days (est.) | Done when |
|---|---|---|---|
| **S0** (owner's yes first) | `walks.tinytown` and the `STORY_PLACE_IDS` id; the `docs/save-format.md` entry; `test/supabase-schema.test.js` if it reads them | 0.5 | the owner says yes; merged separately |
| **S1 layout** | `src/world/tinytown.js` (+ `tinytownplan.js`, `tinytownparts.js`): the table, rim, loop, four stations, houses, hills, tunnel arches, forest, pond, sky gradient, lamp; colliders; the gate in the Old House and the map node; all the new-world table lines, the manifest row, the editions line; the `area-budgets.json` row from the measured build; pictures at 390 x 844 | 4 | `test:quick` + the full run green; budget and chunk numbers recorded; pictures to the owner |
| **S2 life** | `src/tinytownsim.js` and the live wrapper (the `train` row in `SPECS`, the two-route loop and lever, boarding, the ride card, STOP, camera carry, sound, the paws line); the small life (barrier, windmill, passengers, mouse); the three place jobs' recipes (dealt only after the story, testable by a forced recipe like Snowville's) | 5 | the sim tests above; a phone ride check; the stage chunks under their ceilings |
| **S3 story** | the seven beats in `src/placestory/tinytown/`; Clack; the cue marks per the cue language (the builder uses `src/cues.js` once it lands, else a one-line seam); the prize charm; `STORY_DONE_STEP`; the story card and glimpse | 3 | the story is finishable in order and in any beat order allowed; blind test per `docs/jobs-blindtest.md` |

Total about 12.5 builder-days (est.; the research said M, about 11). Order: S0, S1, S2, S3; S0 and S1 can run together, since S1 needs the key only to be walked.

## 14. Questions for the owner

1. **The door:** the Old House's toy cupboard (proposed) or a Market toy stall? And a **teleport gate** like the Greenhouse, or a map node reached by road?
2. **Save change S0** (a `walks` key and a story id): yes?
3. **The ride card** (four picture buttons shown only while aboard) as the "choose a station" control: allowed despite "no new buttons"?
4. **Three coal-nuggets or one** (see attack 2)?
5. **A collection of toy passengers** in the den (a later, separate save change): wanted?
6. **Default state:** behind `?tinytown=1` until the owner has seen slice 1's pictures (proposed), or on once built?

## 15. Pictures

A throwaway page, `tools/verify/verify-tinytown-mockups.html`: flat boxes, cones, cylinders and spheres only; it imports nothing from `src/`; the cat is an orange stand-in, and the cue marks (Twinkle, Pillar) are *not* drawn here. Layout numbers are this document's (est.). Read headless with `scripts/record-page.mjs` (`--shots tinytown-1-plan,...`). Outputs, gitignored, in `tools/verify/tinytown-mockups/`:

| File | Judge |
|---|---|
| `tinytown-1-plan.png` | Does the layout read: four stations, the short-way chord through the hill, the forest, the pond? Is 64 x 44 m the right size? |
| `tinytown-2-table.png` | The table from above: does it say "toy railway" at once? |
| `tinytown-3-station.png` | A station with the train in it: platform height, hall, roof (the photo spot). |
| `tinytown-4-forest.png` | The toy forest from cat height: charming, or a wall? |
| `tinytown-5-horizon.png` | Table edge and ceiling sky: does the "tiny" trick land? |
| `tinytown-6-ride.png` | The ride camera behind the cat on the bench, the STOP button, a tunnel ahead. |
| `tinytown-7-phone.png` | 390 x 844: the ride card's four picture buttons and STOP; thumb reach; is the cat visible? |
