# The Lantern Souk: a covered-market lane of sun slats, spice heaps and a courtyard fountain (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-marrakech-souk`. Docs only: nothing in `src/`, `test/`, `scripts/` or `features/` changes. The
idea: a covered market lane in a North African old town, with stripes of sun through a slatted roof, heaps of spice and dyed wool, brass lamps, a
tiled courtyard fountain and a rooftop terrace with cats. The players are children: gentle, no fail screen, no way to be stuck. The place is our own
invention, **inspired by old-town markets in Morocco and elsewhere in North Africa**: no real named market, square, street, building, brand or
person, and no real landmark on the horizon. "Marrakech" is only this job's name and never appears in the game.

Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment, **(est.)** an estimate to be measured. Anything said about real
souks is my recollection, never checked: **verify before it goes on a card.**

## OWNER READ REQUIRED BEFORE ANY BUILD

Nothing here is approved, and nothing should be built from this document alone. Read and answer:

1. **D1. Build it at all?** Recommendation: **build with changes**, but not as a third new market in a row (section 1).
2. **D2. The cultural-care rules** (section 11), and **who reads the place before release**: you, and ideally someone who grew up with a market like
   this. Real people's homes and work are being drawn; I cannot do that read.
3. **D3. The people.** Three grown-ups in the game's plain everyday clothes with no new garment (recommended for slice 2), or also a headscarf
   option after a reader has seen it, or animals only (section 6).
4. **D4. The name.** "The Lantern Souk" (the job's title) sits close to two other lantern names: the Lantern Night Market design and Snowville's
   Lantern Night **[E]**. Alternative: "The Striped Lane". Lead cat: **Cumin**, a working name.
5. **D5. The way in:** a gate from the Market Square's edge (recommended) or a teleport gate.
6. **D6. The save step** is approved in principle for a new world id (this job's brief): one `SAVE_FORMAT` step in slice 3. Anything worn or kept
   (a blue wool collar) is **not** covered and is not planned.

## 0. Verdict: **build with changes**

**Build it for the look and one new verb, small, and after the lanes problem has been solved once.** The stripes of sun are a look no place in the
game has, and they cost almost nothing (section 4). The changes to the brief:

- **No lost kitten in a maze.** The Farm already has a lost kitten (`src/jobs/places/farmacts.js` **[E]**) and the Greece design owns the maze
  (`2026-12-10-greece-design.md` **[E]**). The verb here is **throwing the sun** with a brass tray (section 5), which only this look can carry.
- **The stripes are painted by one function, not cast by real shadows** (section 4). Real shadows would turn the lane dark.
- **No ride.** The ride kit (`2026-12-09-ride-kit-design.md`) is for path vehicles; nothing here needs one.
- **No haggling, no chase, no costume** (section 11).

**The honest weak point.** The game would have a Market Square, and designs for a Lantern Night Market (branch `world-plan-night-market`) and a
floating market (PR #971). A fourth market is a lot of market. And this one's shape (lanes, a roof reached by hops, a quiet side, a lead cat) is
close to the Night Market's. **Say no** if the owner means to build both of the other two. The **cheaper cut** is a slatted pergola with the stripe
function over one corner of the Market Square (1 to 2 days, est.): it keeps the look and loses the courtyard, roof and verb. The Market's street
triangle budget is nearly full (`test/market.test.js` header **[E]**), so even that is measured first.

## 1. Overlap check, and what only this place offers

No spec on `main` and no brief covered a souk (the brief's grep, 2026-12-10). My grep of `src` and `docs` for "souk" found nothing **[E]**.

| Place | What it is | What the Souk has that it does not |
|---|---|---|
| **Market Square** (`src/world/market.js:28` **[E]**, 42 x 44 m) | an open square in full morning sun: stalls, a fountain, a dusk look (`marketdusk.js`) | a covered lane; **shade and light as the look**; a roof above the stalls; an open courtyard as the contrast |
| **Lantern Night Market** (branch, design) | always evening, light from lanterns, follow a chime by their glow | **always day**, light from the sun through architecture; she **moves** the light, she does not follow it |
| **Floating market** (PR #971) | a canal; hopping boats | dry, walled, close |
| **Venice** (tour stop 1) | water as streets, boats, a bell | no water to cross; the fountain is something to sit by |
| **Dune Oasis** (`2026-12-09-dune-oasis-design.md` **[E]**) | open sand, a fast board slide, digging | town, not desert: narrow, slow, full of colour; no camel, no dune |
| **Rooftops** | a world of roofs; the street is never entered | one small roof **looking down into the lane** she just walked, and one plank across it |

In one line: **the only place where the light itself is striped, and where the cat can move it.**

## 2. Layout (pictures: `lane.png`, `courtyard.png`, `rooftop.png`)

North is -z. **Walkable box about 40 x 56 m (est.)**, x -20..20, z -30..26: a postcard-sized world.

| Part | Where | Size (est.) | What is there |
|---|---|---|---|
| **The gate** (spawn) | south end, z 24 | arch | arrival; the first stripe is where Cumin sleeps |
| **The lane** | x 0, z 20 to -10 | 5 m clear, 30 m long | slats at 3.6 m; shop recesses both sides: spice, dyed wool, pots, lamps (`stall.png`) |
| **The courtyard** | z -10 to -28 | 18 x 18 m | **open sky, no stripes**; an eight-sided tiled fountain; arcade on three sides; four orange trees in pots |
| **The roof** | west of the lane, 4.2 m up | 8 x 22 m | washing lines of dyed wool, cushions, jars, two or three resting cats |
| **The plank** | across the lane at z -2 | 0.9 m wide, low rails | the way to look down; her shadow falls into the stripes |

**The climb** (roof-to-lane): crate (0.9 m), jar rack (1.8), awning (2.9), roof (4.2). Every rise is 0.9 to 1.3 m, inside the Rooftops' own rule of
0.8 to 1.5 (`src/world/roofsplan.js` header, under the 1.6 a cat with no skills makes) **[E]**. Every climb has a drop back down.

**Never stuck.** The fountain's basin is a ring collider (no swimming here); roof edges are parapets and the plank has rails; walls close every side;
no dead end deeper than a shop recess.

## 3. How it feels in a minute

She comes through the gate into banded light. Spice cones glow when a band crosses them and go deep and cool between. Lamps hang at the shop
mouths. At the end the roof stops, the sky opens and water splashes. A grey cat is asleep up on the roof; there is a way up.

## 4. The hero look: one stripe, one material rule

**One pure function of world position**, shared by everything in the lane:

```
t   = fract((z + (3.6 - y) * 0.42 + x * 0.12) / 0.95)      // the slant, and the bend up the walls
lit = t < 0.46                                              // 46 per cent warm, 54 per cent cool shade
```

- **One uniform object and one `onBeforeCompile` patch** on the world's own lit materials: floor, walls, counters, goods. A test reads the same
  function in JavaScript, so the numbers live in one place. Precedents for patching a material: `src/render/water.js:1049`,
  `src/world/crystalmood.js:46` **[E]**.
- **No shadow map, no light, no texture, no extra draw.** It also looks the same on the lowest quality rung, where shadows are off
  (`src/render/quality.js:238` **[E]**).
- **Why not real slat shadows.** The rig's sun is low (19.1 degrees, `src/render/rig.js` **[E]**): 4 m walls would throw about 11 m and black out the
  lane. The Market Square met this with its shop fronts and stopped them casting (`market.js` header **[E]**). Here the shell and slats cast
  nothing; the cat and people still cast onto the floor.
- **The cat and people take the stripes too**, in the mock-up. In the game their materials are shared code: **[Not verified]** that this walk can
  patch them and put them back. If it cannot, they stay unstriped and the floor carries the look.
- **Static.** The stripes never move or flicker (comfort, and reduced motion needs no special case).
- **Readability floor:** the shade multiplier never goes below a set luminance (a pure test), and the cat keeps a rim light.

The mock-ups run this function in three.js on plain shapes, so the pattern is real; the colours, camera and models are not the game's.

## 5. The cat's verb: throwing the sun (picture: `courtyard.png`)

A **polished brass tray** on a swivel stand. Stand by it and press the action button: it tips to the next of its two or three settings and a
**round spot of sun** jumps to a fixed place in the shade. What the spot lands on wakes up: a skein of blue wool, a tile that shows a picture, a
lamp that catches and glows, a sleepy roof cat who stretches.

- **No aiming and no physics.** Each setting is a row in the plan: `(tray, setting) -> target`. Pure, easy to test, the same for both co-walkers.
- **Cheap:** a decal and a faint cone per live tray (2 meshes), no light.
- **Cannot fail:** the tray cycles for ever; a wrong setting only lights a plain wall.
- **Works muted and without words:** the spot is the pointer. No arrow.
- **Two cats** (optional, later): one holds a tray, the other sits in the spot. Not needed to finish anything.

No ride and no new movement move: walk, hop, sit and one action button (the phone's button reads "Tip", `phone.png`).

## 6. The people

**Reuse `src/people/` as it is**: the jointed figure, its near and far detail and its walk, stand and wave poses (`figure.js`, `pose.js` **[E]**), as
five places do through `withPeople` (`src/world/areas.js` **[E]**). Three grown-ups (`kind` set by hand, so the hash gives no child): a spice seller, a wool dyer, a lamp maker. They are at work
and are friendly; they never chase, shoo, or sell to her.

- **Clothes:** the existing plain tops (jumper, coat, dress) and trousers or skirt, in everyday colours. Set `hat: null` explicitly, because the
  spot hash can otherwise give a bobble hat or a sun hat (`look.js` **[E]**). **No new garment in slice 2**: no robe, fez or veil invented from
  memory.
- A real market would have many kinds of dress, including headscarves and long hooded robes worn as ordinary clothes. The figure has neither. Adding
  one is a small shared-code change worth making **only after** the reader of D2 says how it should look (D3). Giving it to nobody and giving it to
  every woman are both wrong.
- No seated pose exists on `main`; the seated-people design (PR #975) would help here and is not required.

## 7. The first story: "The Blue Skein" (four stages, walk-sized, told alone)

**Cumin** is the lamp maker's cat: sandy ginger, unhurried, always asleep in the warmest stripe.

| Stage | What happens | What she does | Reward beat |
|---|---|---|---|
| 1. The warm stripe | Cumin wakes and strolls off along the bright bands | follow to the courtyard (waiting if she lags) | the courtyard opens; the fountain |
| 2. The blue skein | the dyer's skein has rolled into a dark corner of the arcade | tip the courtyard tray; the spot finds it; carry it back | the dyer hangs it up, bright blue |
| 3. Up above | three more things are lost in shade | climb to the roof; tip the roof tray down through the slats | a tile picture, a lamp, a sleepy cat |
| 4. Late light | the lamp maker wants the courtyard glowing | set three trays so each spot lands on a lamp | the courtyard's lamps glow; Cumin curls up in the last stripe |

Stage 4 is a state, not an animation of the day: the sun does not move and nothing is timed. Left halfway, a stage is as she left it on that walk.
No clock, no score, no wrong answer.

**Jobs (three, in `src/jobs/places/souk.js`, existing step kinds `listen`, `follow`, `carry` as `src/jobs/places/market.js` **[E]**):**
J1 carry a dyed skein up to the drying line; J2 find the roof cats a patch of sun with a tray; J3 take a lamp from the maker to its hook. J1 and J3
are plain fetches: **J3 is cut first**.

## 8. Cost

**Meshes are the scarce thing and triangles are nearly free** (`docs/VISUAL-PASS.md`). Everything still is merged by material.

| Part (est.) | Triangles | Meshes |
|---|---|---|
| Ground, tiles, steps | 4,000 | 1 |
| Walls, piers, recesses, roof terrace, parapets | 6,000 | 2 |
| Slats and beams (not casting) | 900 | 1 |
| Counters and goods: spice cones, skeins, pots | 12,000 | 3 |
| Arcade, fountain, water, tiles | 8,500 | 3 |
| Orange trees, jars, washing, cushions | 3,500 | 2 |
| Lamps (instanced) and their glow | 2,000 | 2 |
| Far flat roofs | 500 | 1 |
| **Built** | **about 37,400** | **about 15** |
| Life: Cumin, roof cats, three people, tray spots | about 6,000 | about 12 |

**Proposed new row for `test/fixtures/area-budgets.json`** (no existing row raised): **meshes 30, casters 6, triangles 46,000** (est.), set from
slice 1's measurement. For scale, the Market's row is 280 / 210 / 62,000 **[E]**.

**Download:** a staged world under `scripts/buildjson.mjs`'s per-area ceilings: `AREA_GZIP_CEILING_KB` = 110, and the generator's row of 65 kB a
stage and 150 kB in all (`scripts/newworld.mjs` **[E]**). Estimate 30 to 45 kB gzipped in all (est.). **Start-up: under 0.2 kB** (the loader line and
the dev switch). The 720 kB ceiling is not touched. **A map circle has no room today:** the world map chunk measured **33.9 of 34 kB**
(`npm run build` on this branch, 2026-12-10; start-up 624.8 of 720 kB). Slice 3 cannot add one until the map is slimmed or the owner raises that
ceiling.

**Frame:** the stripe patch adds a few instructions per pixel to materials that fill most of the screen. **Take a frame-time reading on the oldest
iPad at the end of slice 1**, before building life.

## 9. Save, switch, manifest and editions (drafted; this PR adds none)

- **Id `souk`, switch `?souk=1`** (a dev switch in `src/devworlds.js`, written by the generator). Neither is taken **[E]**.
- **Slices 1 and 2: no save change.** **Slice 3:** `walks.souk` and a story record `souk`, one step: whatever `SAVE_FORMAT` on `main` is then, plus
  one (it is 12 today, `src/saveformat.js` **[E]**), following rule 3 of the build ladder. Approved in principle (D6).
- **`features/editions.json` line** (the generator writes it; shown here in the file's shape):

```json
{"id":"world-souk","kind":"place","desc":"The Lantern Souk: a covered lane of sun slats, a courtyard fountain and a roof (a new world, behind a dev switch)","area":"souk","switches":["?souk"],"default":"off; ?souk=1 turns it on","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"}}
```

- **Manifest** (`features/worlds.json`): the generator's row; at release `region` `urban`, the map node, `storyRecord` and `walksKey` `souk`, then
  every table in `docs/new-world.md`.
- The flat-trace fixtures stay byte-identical in every slice.

## 10. Place in the build ladder, and slices

`docs/superpowers/specs/2026-12-09-world-build-ladder-design.md`: one seam PR at a time, then each world in its own files. **The Souk goes after the
worlds already in flight** (Venice, Bonebrook and Aurora slices are open PRs) **and after the Lantern Night Market's slice 1 pictures, if that world
is chosen**, because that slice answers whether a roofed, narrow lane keeps the cat readable. If the Night Market is not chosen, the Souk can take
its place and answer it first.

| Slice (one job, one PR) | What | Weight | Done when |
|---|---|---|---|
| **1. Place and light** | the generator's run, plan, lane, courtyard, roof, climb, **the stripe function**, budget row. No save | **4** | walkable by address; flood test green; real-renderer pictures, desktop and 390 x 844; a frame reading |
| **2. Life and the tray** | trays, Cumin, roof cats, people, sound, three jobs, reduced motion, low rungs | **3** | the jobs finish on keyboard, pad and phone with sound off |
| **3. Story** | the four stages, words in both word sets, story record, `walks.souk`, map place | **2** | a child finishes it; the cultural read is done |

Weights as in the Paris design (1 = about a day); about 11 builder-days with checks (est.).

**Tests (slice by slice):** the stripe function (shade floor, no time input); never-stuck flood over lane, courtyard, roof and plank; the climb's
rises; every `(tray, setting)` has a target and every stage can be finished from any setting; the people have no hat; budgets; the editions line.

## 11. Cultural care

A souk is where real people work today. Draw it as a good place to be, with skill in it, not as a set for an adventure.

| Avoid | Instead |
|---|---|
| snake charmers, performing monkeys, camels or donkeys as scenery or overloaded | cats, pigeons, swallows |
| genies, magic carpets, "treasure of the desert", thieves, daggers, a chase through the stalls | a lost skein, a lamp, a nap |
| haggling gags, pushy sellers, beggars, pickpockets, dirt as local colour | people at their craft who are glad to see a cat |
| costume: fez, veils as mystery, robes as dress-up | plain clothes, and a reader before any new garment |
| a mosque, minaret or shrine as scenery to climb; the call to prayer as ambience; prayer as play | no religious building at all in the walkable place or on its skyline |
| Arabic or Amazigh script as decoration, pretend writing, "accented" English | signs are pictures; any real word is checked by someone who reads the language |
| real landmarks, named squares, copied tile masterworks | simple star-and-square tiles of our own |
| music that is a film's idea of "the East" | water, footsteps, a hammer on brass, doves, voices without words |
| meat stalls, tanning pits, caged birds | spice, wool, pottery, brass, oranges |

**Who reads it:** the owner, before slice 2's people and words are built and again before release, and ideally someone from Morocco or a family with
that background. Every postcard fact is sourced first.

## 12. Risks, with answers

1. **The stripes tire the eyes or hide the cat.** The biggest look risk. Answers: static, soft edged, shade not dark, wide bands (0.95 m), a rim
   light; the owner sees real pictures after slice 1. If it fails, widen the pitch before anything else.
2. **Slats get between camera and cat.** Not solved by a mock-up whose camera sits low. Slice 1 checks the game's camera; fallbacks are to fade the
   slats near the camera, or to draw only their ends and let the floor imply them.
3. **Too like the Night Market.** True of the plan's shape (section 0). Share the lane lessons and flood test; do not ship the two back to back.
4. **A find-the-spot verb wears thin.** Likely by the fifth visit. It is a calm place with a good first week, not a strong replay place.
5. **Getting a culture wrong.** Section 11, and the read. If no reader can be found, ship it as animals only or not at all.

**Not verified:** patching the shared cat and people materials; the game camera under slats; frame cost on an old iPad;
every real-world statement about souks.

## 13. Pictures (gitignored, in `tools/verify/souk/`)

Drawn by the throwaway `verify-souk.html` there with `scripts/record-page.mjs` (neither is committed). Plain shapes in three.js with the stripe
function of section 4; composition and light only, **not** the game's renderer or art.

| Picture | What to judge |
|---|---|
| `lane.png` | is the striped lane beautiful, and do the cats and people still read? |
| `courtyard.png` | is the relief of open sky and water felt, and is the thrown sun spot understood without words? |
| `rooftop.png` | is the roof worth the climb, and is the plank over the lane clear and safe-looking? |
| `stall.png` | spice and wool: rich without being a stereotype? are the person's plain clothes right? |
| `mapcircle.png` | at map size, does it read as a courtyard with a fountain, and not as another market? |
| `phone.png` | 390 x 844: is the cat clear in light and shade, with thumbs out of the way? |
