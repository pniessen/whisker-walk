# The Temple Garden (in the game: Stillwater Garden): design and a "build it or not" verdict (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-kyoto-garden`. Docs only: nothing in `src/`, `features/` or `test/` changes. Source: the owner's brief of 2026-12-10 (a calm walled garden with a koi pond, a bamboo grove, a lantern path, a tea house and a raked-sand corner). I grepped `src`, `docs`, `features`, `test` and `scripts` on 2026-12-10 for `kyoto`, `bamboo`, `temple`, `koi`, `heron` and `stillwater`: the only hits are the Greenhouse's koi (below), a heron *word* in clan phrases (`src/clanphrases.js:135`) and a cat-code word list (`src/savecode.js:12`); no spec and no world covers it, and no heron *model* exists. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file:line named), **[J]** my judgment, **(est.)** an estimate with no measurement behind it. Pictures: `tools/verify/temple-garden/{map,pond,bamboo}.png` (gitignored, `.gitignore:76`), copied to `docs/superpowers/specs/img/temple-garden-{map,pond,bamboo}.png`; the page is `tools/verify/verify-temple-garden.html` (throwaway, also gitignored by `verify-*.html`, `.gitignore:23`). They are a flat sketch of composition and sizes plus two views with primitives and the real `buildCat()`, **not** the game's renderer or final art.

**Names.** In the game the place is **Stillwater Garden** (id `stillwater`, grepped free). "Temple" and "Kyoto" live in this doc only; section 8 says why.

## 0. Should we build it? Verdict: **build it, small, and late**

**Yes, as the smallest world on the list, in lane L8 d after the Andean terraces (section 11), behind `?stillwater=1`, and only if slice 1's pictures pass a "does it feel different from the Greenhouse's pond and the Jungle's stones?" check.** Reasons, in one read:

1. **It is the only calm world.** Every place that exists or is planned has a want in it: a thing to carry, a ride, a climb, a herd, a storm. This one asks for nothing. Its one verb is the quietest one the cat has: sitting still. The game has a place for busy children; it has none for a quiet ten minutes **[J]**.
2. **It is cheap.** A walled box about 64 x 52 m with no moving ground, no weather, no new verb, about 9 builder days (est.) and about 36,000 triangles (est.), under the Greenhouse's built 57,796 (section 3).
3. **What it adds that nothing else has** **[E]** (greps above): bamboo, a raked-sand garden, a tea house veranda, a heron. What it shares: the Greenhouse has a koi pond with lily pads, reeds and koi (`src/world/greenhouse.js:3,94`); the Jungle has a wade-across river with stepping stones (`src/world/jungle.js:3`, `src/world/jungleplan.js:64`). So the *pond* is not new; the *place around it and the mood* are.

**The case against, honestly.** (a) A koi pond plus stepping stones is two things the game already does, and a child who has seen the Greenhouse may say "that's the fish pond again". The answer is the stillness: the koi come to *her*, and the pond is the middle of a garden, not the whole of a glasshouse. (b) Replay is low, as for every story-in-a-walk: it is a place to visit, not a place to master. (c) It is not on the research ranking (`docs/research/2026-12-08-world-pack-ideas.md`), so nobody has scored Distinct or Value; my guess is Distinct 3, Value 3 **[J]**, the same band the Dune Oasis doc gives itself. If the owner wants only the best few worlds, drop this one first; nothing else depends on it.

## 1. How it differs from the Greenhouse, the Jungle and the Secret Garden

| | Greenhouse | Jungle | Secret Garden | Stillwater Garden |
|---|---|---|---|---|
| What it is | glass houses, plants, a pond with koi **[E]** `greenhouse.js:3` | a stilted lodge and a slow river **[E]** `jungle.js:3` | the owner's private walled garden (id `garden`) **[E]** `test/fixtures/area-budgets.json:40` | an open-air walled garden, no glass, no lodge |
| Water | a pond with a fountain court | a river she wades, "NO swimming" | none | a pond with a stone crossing; deep middle the stones cross |
| Mood | bright, humid, busy with plants | green, wet, a lodge supper | small, secret | still, soft light, **nothing to do but be there** |
| New things | glasshouse kit | stilts, rain | n/a | bamboo, raked sand, tea house veranda, heron |

The id `garden` already exists (the Secret Garden's own budget row), so this world cannot be called `garden`.

## 2. The footprint (picture: `map.png`)

One world, ordinary `area` budget class **[J]**, a walkable box about **64 x 52 m** inside a low tiled wall, with a painted hill horizon beyond (the Moor's `MOOR_HORIZON` pattern, `src/world/moor.js:186`) **[E]**. The size is my pick, between a small walled yard and the Moor (the Savanna doc gives the Moor's walkable box as 100 x 100 m, `2026-12-09-sunset-savanna-design.md:30`; I did not re-check that figure) **[J]**.

`docs/new-world.md` says what a new world must add (its steps, "The row" and the hand tables, sections 1-3 there) **[E]**; section 7 below lists them for this world.

**Comparable worlds, so the numbers are not invented** **[E]** `test/fixtures/area-budgets.json`:

| World | Ceiling (meshes / casters / triangles) | Built | Row |
|---|---|---|---|
| Lighthouse (headland, tower, cottage, cave) | 280 / 210 / 62,000 | 57 / 15 / 47,995 after its beauty pass | `:110` |
| Greenhouse (four glass houses, plants, pond, fountain) | 83 / 8 / 64,730 | 74 / 7 / 57,796 | `:117` |
| Secret Garden | 330 / 220 / 16,000 | 273 meshes, 12,118 triangles | `:40` |

**This world, target (est.):** about **60 meshes, 12 casters, 36,000 triangles**, then the row set at measured +12% after slice 1, which is how the Greenhouse's and Snowville's rows were set (`area-budgets.json:117,156`, their notes). A rough split **(est.)**: ground and wall 3,800, pond and bank 1,500, nine stones with moss 700, bamboo (about 160 poles in a merged tree bucket, 6-sided poles with node rings and a leaf cluster, about 90 triangles each) 14,400, fourteen lanterns 1,000, tea house and veranda 4,500, moss mounds and rocks 2,500, raked sand and its three rocks 1,500, maple and two pines 3,000, small props 3,100. The new row is *added* to `area-budgets.json` (the owner's file; never an existing row raised).

**Download:** ordinary `area` class under `AREA_GZIP_CEILING_KB = 110` (`scripts/buildjson.mjs:54`); my guess is 45 to 60 kB gz (est.), because the code is small and the geometry is procedural. Staged (`STAGED_AREAS`, `buildjson.mjs:118`) only if the first measure is over 90 kB. The Lighthouse's code is split into dozens of files (`ls src/world | grep lighthouse`), the Greenhouse's into about thirty; this world should need about fifteen (section 10).

**Start-up growth: 0.** The world loads lazily: `stillwater: () => import('./stillwater.js').then((w) => own('stillwater', w))` in `src/world/areas.js` (the Jungle's loader is at `:80`, `AREA_LOADERS` at `:91`, `AREA_ENTRY_MODULES` at `:124`) **[E]**; the only start-up touches are those registry lines and the one-line flag (section 7). Target under the 0.5 kB the job rules allow; the 720 kB ceiling is not touched.

## 3. Layout in numbered zones (picture: `map.png`)

East is +x, south is +z, metres, centre (0, 0). All positions are proposals **[J]**; slice 1 writes them as a pure `stillwaterplan.js`, as every world's plan file does.

1. **Gate court (spawn).** South wall, (0, 22). A small gravel court and a low timber gate that is only a doorway (the way home / the map). A gravel path leaves it and splits: west into the grove, east and north round the pond.
2. **The koi pond.** Centre (2, 1), about 25 x 14 m, an irregular oval with bank stones. A shallow rim (she can wade it) and a deeper middle. **Nine stepping stones** run from the south bank to the north bank at (-4, 7.6) to (3.6, -6.4), 1.8 m apart, each about 1.5 m across with a moss cap. The crossing is the picture `pond.png`. About nine koi, three colours (orange, white, gold), the Greenhouse's koi approach (section 4).
3. **The bamboo grove.** West strip, x -32 to -15, z -26 to 14: about 160 poles of three heights, left open along a winding **2 m gravel path** so no pole is ever in the way. The path leaves zone 1, bends twice and ends at a small stone bench at (-19, -19), a quiet corner with a view back over the grove (picture `bamboo.png`).
4. **The lantern path.** From the pond's north bank, north to the tea house, paved, seven stone lanterns (about 1 m high, a lit glass box in each: the only lights in the garden).
5. **The tea house and its veranda.** North-east, a plain timber house about 13 x 8.6 m with a deep south-west veranda (17 x 3 m) at one-step height, three floor cushions and a kettle that steams. **The veranda is the cat's perch**: a flat boarded rest at y 0.4, reached by a step, like a `HIGH_TOR`-style perch record (`moor.js:252`, a record with `y`, `r`, `rTop`) **[E]**. The house inside is a closed shell: no room to build. A maple stands beside it (falling leaves, section 4).
6. **The moss garden.** East, x 18 to 31, z -9 to 8: mounds of moss, five large boulders, three small stone basins. Walkable and soft-looking; it is where Moss the turtle (section 5) begins.
7. **The raked-sand corner.** South-east, x 12 to 31, z 10 to 25.5: pale sand raked in long lines, three large rocks with ripple rings round them. A stone-edged path runs along its north side. **A choice for the owner** (D3, section 12): a cat that walks on the sand leaves paw prints (the existing paw-print system, `src/render/pawprints.js`, which also knows water decks, `:2`) and the sand quietly smooths itself over about 20 s; or the sand is fenced by a low stone border she may step over but is never asked to.
8. **The heron's rock.** A flat grey rock at the pond's west bank (-10, -3.2), the heron's place (section 4).

**The wall** is a low tile-capped mud wall, 1.8 m high, with the painted hills above it: the edge is a wall she can see over from the veranda and the lookouts, not a barrier she bumps. The never-stuck sweep (section 9) is on a 1 m grid inside it.

## 4. The life (all of it works on any day; nothing needs a holiday)

- **Koi that gather where she crouches.** The koi swim slow, seeded loops (the Greenhouse's `koiMesh`, `src/world/greenhouseplants.js:551`, one animated mesh whose fish are attributes, 108 triangles for the whole school there, `area-budgets.json:121`; `KOI_Y` at `greenhouseplants.js:625`) **[E]**. New: when she is **sitting or creeping low** (the sit pose, or the creep pace, `player.stalking`, `src/errands/stalk.js:93`) within about 3 m of the bank, each koi's loop centre drifts toward the point on the water nearest her, so within about 6 s a loose ring of fish waits below her; when she stands up they drift back. It is a pure target function (tested alone); no fish ever "comes to be fed", there is no food and no counting except the job in section 6. Reduced motion holds the school still.
- **A heron.** A new, plain model (a grey, long-legged bird, about 150 triangles (est.); none exists, greps above) standing on the heron's rock. It turns its head, shifts a foot, and wades a few steps in the shallows. If she runs at it, it lifts off and lands on the far bank; it never hunts the koi (no predator behaviour in this garden, same rule as the Savanna doc) and cannot be caught or hurt **[J]**.
- **Falling leaves.** Maple leaves drift down by the tea house and tumble on the pond. The game already has this: the `leaves` ambient preset ("sparse, 40 leaves at most, slow", `src/render/ambient.js:54`, the Park's drifting leaves, `:16`) **[E]**; the Stillwater uses it unchanged, tinted red-orange, plus bamboo leaves on the grove path.
- **Bamboo sways** on the existing wind module (`src/render/wind.js`) **[E]** (the file exists; I did not read how a merged bucket hooks into it, so slice 1 checks that first).
- **Quiet extras** (cheap, same pooling as other worlds): a kettle's steam on the veranda, a stone lantern's soft glow, dragonflies skimming the pond (a pooled sprite, off on the bare rung).
- **Nothing on this list is a season, a date or a festival.** The garden is held in a permanent early-autumn afternoon; there are no cherry blossoms (a spring event) and no lantern festival (a holiday); the holiday calendar (`docs/superpowers/specs/2026-12-10-holiday-calendar-design.md`) is the place for any of that, never this world.

## 5. The cat verbs it uses: all of them already exist

**No new verb.** Each thing a child does here is one the game has:

| In the garden | Existing verb | Evidence |
|---|---|---|
| Walk the paths and the moss | walk, the sneak pace | `src/player.js` (the sneak is `stalking`, `src/errands/stalk.js:93`) |
| Cross the pond on the stones | stones as dry **decks** in the water: `onDeck`, `waterGap` (`src/world/water.js:81,118`); the water state machine says dry / wading / swimming (`src/waterstate.js:4`); the Jungle's stones are the precedent (`jungleplan.js:64`, "a line of flat stones across") | **[E]** |
| Slip off a stone | she **swims** back to a bank (the reef's swim kit: `waterstate.js` swimming band) and climbs out; nothing hurts, no fail | **[E]** |
| A slow **bamboo raft** loop round the pond | the ride kit, `SPECS.boat` (`src/world/pathride.js:21`: `vMin 0.6, vMax 2.0, loop: true`, the slowest spec the game has); "Hop off" anywhere, as every ride | **[E]** no new `SPECS` row |
| Sit by the water; look; **take a photo** | sit pose, photo mode (`src/game/photo.js`) | **[E]** |
| Hop up to the veranda | the perch and leap (`src/game/leap.js`) | **[E]** |
| Moss the turtle follows a calm cat | the "follows a slow cat" rule of the Farm's chicks (`src/farmflock.js:1-2`) | **[E]** |

[J] If the owner prefers no swimming here (the Jungle forbids it, `jungle.js:3`), the stones can be set so no deck gap is wider than a leap, and the deep middle can be made wading-depth; it costs the pond some of its look. Decision D4.

## 6. One story slice and one place job (cue language: `docs/superpowers/specs/2026-12-08-cue-language-design.md`)

**Story slice: "Moss Sees the Koi".** Moss is a small turtle who lives in the moss garden and has never been to the pond; the path is long for a turtle and a heron stands at its edge. A call ring from the moss garden asks for help (Call rings, always on in a story); the cat walks to Moss and, walking at her slow pace (the sneak), Moss follows at her heels along the lantern path (a story step gets a **Pillar** over the goal after 20 s without progress, a **Map pin** while the step is open, and one line from Moss on a second ask, as the cue-language table says for stories); at the bank the cat sits, the koi come, the heron steps aside to its rock, and Moss slides in for a short swim among the koi (the **Twinkle** is on the one thing to take, a fallen bamboo leaf she carries to the water for Moss to ride, `cue language: "a thing to take shows the same Twinkle"`). The last beat is the veranda in the late light, Moss asleep on a cushion, the lanterns lit. Nobody is chased, nothing can be lost: Moss waits where she was left and follows when the cat is near again, and the arc cannot be failed or restarted. It is **walk-scoped** (a record that lives for one walk, like the other place stories under `src/placestory/`), with its words in both word sets (`src/clanwords.js`, `src/offclanwords.js`) and none of them series words **[J]**; Moss's name is mine and is unused in `src` (grep).

**Place job: "Sit with the koi".** Sit still at the pond's bank (or on a stone) for about 3 s; the koi gather as in section 4; the job is done when fish of all three colours are within 2 m of her at the same time, which the gathering normally brings in about 10 s. No timer, no number to get, no fail, and it works the same on the first stone or on the raft. It is a job in the existing kit: `src/jobs/places/stillwater.js` (the pattern of `src/jobs/places/jungle.js`), `'stillwater'` added to `JOB_PLACES` (`src/jobs/jobflag.js:17`) **[E]**. Its cue level is the jobs column (Twinkle on the thing, Pillar after 45 s without progress, Map pin while open). A second job, a paw-print path across the raked sand (if D3 chooses printing sand), is optional and only if the measured budget allows.

## 7. The ?switch, `features/editions.json` and `features/worlds.json` (drafted; this PR adds none)

**Switch: `?stillwater=1`**, off for everyone until the owner has seen the pictures (the Treehouse's and Jungle's pattern: `src/jungleflag.js:1-4`, "behind its own switch until its release pass") **[E]**. It needs `src/stillwaterflag.js` modelled on `src/jungleflag.js` (`jungleOn`, a forced value for tests, and a URL read) and a line in `areaShown` in `src/edition.js` beside `entry.flag === 'jungle'` (`edition.js:46`) **[E]**.

**`features/editions.json`**, shaped after the Jungle's line (`features/editions.json:19`); a new place without its line fails `test/editions.test.js` (CLAUDE.md):

```json
{"id":"place-stillwater","kind":"place","desc":"Stillwater Garden (koi pond, stepping stones, bamboo grove, tea house, Moss the turtle)","area":"stillwater","switches":["?stillwater"],"default":"off until the owner has seen the pictures; then on","status":{"web":"on","ios":"on","android":"on","board":"on","family":"on","swift":"missing"},"note":"swift: not started"}
```

**`features/worlds.json`** (one row, keys in `docs/new-world.md` "The row" order, rows sorted by `id`, a blank line between rows):

```json
{
  "budget": "area",
  "flag": "stillwater",
  "gate": null,
  "id": "stillwater",
  "jobs": "src/jobs/places/stillwater.js",
  "map": { "node": "stillwater", "table": "GATE_PLACES" },
  "modules": ["src/world/stillwater.js"],
  "nameKey": "CATALOG.areas.stillwater.name",
  "region": "other",
  "storyPlace": true,
  "storyRecord": "stillwater",
  "walksKey": "stillwater"
}
```

[J] The map table and the region are open: `GATE_PLACES` and region `other` (`src/regions.js:29`, with the Moon, Reef, Crystal Cave, Snowville and Jungle) fit a place reached by its own road; a road from the Greenhouse (the other koi place, region `urban`, `regions.js:25`) is the natural link. Slice 3 decides with the owner. The hand tables `docs/new-world.md` lists then need a line each: `AREA_LOADERS` and `AREA_ENTRY_MODULES` (`areas.js`), `CATALOG.areas`, `defaultState().walks`, `STORY_PLACE_IDS`, `PLACE_STORIES`, `REGIONS`, `LAYOUT` and the place list (`worldmap.js`), `ICON` (`ui/territorymap.js`), `PLACE_WORDS`, `JOB_PLACES`, `PLACE_LOADERS`, and `public/places/stillwater.jpg` plus its thumbnail.

## 8. Cultural care

The garden borrows from a real and living tradition: Japanese temple and tea gardens. Rules, so a child (and a Japanese family) would find nothing unkind **[J]**:

- **The place is a garden, not a religion.** No shrine, no gate with a sacred meaning (no torii), no statue of a person or deity, no incense, bell-ringing, offerings or prayer, and no monk or priest. Stone lanterns, a bamboo grove, a pond and a tea house are *places to be*, which is all the brief asks for. This is why the in-game name is "Stillwater Garden" and "temple" stays in the working title only.
- **No people, so no costumes.** There is no keeper, no figure in a kimono, no "geisha", "samurai" or "ninja", no accent or pidgin in any line. The cast is a turtle and a heron.
- **No tea ceremony is acted out**, and the tea house is not turned into a toy. It is a veranda with cushions and a kettle that steams.
- **Raked sand is quiet, not a drawing board.** Real gardens of this kind are raked with care and not walked on. Hence D3: either her prints fade by themselves (the garden "forgives" her), or the sand is only to look at. I recommend the second for a first release and the first only if the owner is comfortable **[J]**.
- **No Japanese words in the game's text**, except none are planned; any fact about a real garden or its history that ever reaches a card is **from general knowledge and flagged "check against a reliable source"** first (the London doc's rule, `2026-12-09-london-design.md:5`). I have not put any such fact in this doc.
- **A real review before release.** The look is the sort of thing a person with that heritage can judge in a minute; the owner is asked whether someone he knows should see the pictures before the switch goes on (D5).
- **The wording lint and the series switch**: lines go through both word sets and the banned-word scan like every place's (slice 3).

## 9. Test plan (a walk that cannot get stuck)

Modelled on the existing never-stuck tests (`test/soakstuck.test.js`, `test/straystuck.test.js`) and the Greenhouse's contract file (`test/greenhouse.contract.test.js`, the one place new rows go: CLAUDE.md "New beauty passes add rows to the area's `*.contract.test.js`"; the world generator named in the Polder doc creates `test/stillwater.contract.test.js`) **[E]**:

1. **Pure plan file** `stillwaterplan.js`: every position with its radius. A flood on a 1 m grid inside the wall: every walkable point reaches the spawn, **and** the veranda, the bench in the grove, the heron's rock bank and the far bank (without the stones: the path round the pond) are reachable on foot. The pond's banks have a way out every 10 m (a swimmer always reaches land).
2. **Walk simulation**: a scripted cat goes spawn, pond, stones, far bank, lantern path, veranda, moss, sand, grove, spawn; no step blocked over 2 s. A second run slides off a stone and swims out.
3. **Life**: the koi's target function (a sitting cat draws the school, a standing cat releases it, never a position outside the pond); the heron stays off the stones' decks and out of the walk's collision circles; a seeded route is identical on two runs; reduced motion holds both still.
4. **Jobs and story**: "Sit with the koi" reaches `done` from any start in a scripted run; the arc walked end to end in fake time from any start; Moss never ends a walk in the water or off the map.
5. **Budget and size:** a row in `area-budgets.json`, `npm run build` then `npm run headroom`, area chunk under 110 kB gz.
6. **Pictures:** the owner's picture sheet from `tools/verify/` (the other places' pattern), a phone shot at 390 x 844 and a bare-rung shot.

## 10. Save impact (the owner approved this in principle on 2026-12-09; **this PR makes none of it**)

**One `SAVE_FORMAT` bump**, taken in slice 3 and not before. Today `SAVE_FORMAT = 10` (`src/saveformat.js:10`) **[E]**; the bump is "the next number when the slice lands" (11 if nothing else has taken it; the owner's 2026-12-10 ruling is one save step for several new world ids, so it may share a bump with the Polder's and the Terraces' ids). The keys:

1. **`walks.stillwater`** in `defaultState().walks` (`src/progsanitize.js:141`, where the others are listed; without it "the walk count becomes `NaN` for good", `docs/new-world.md`) **[E]**.
2. **`'stillwater'` in `STORY_PLACE_IDS`** (`src/placestory/save.js:22`) for Moss's story record **[E]**.
3. **The new catalogue area id `stillwater`** (`CATALOG.areas`, `src/progcatalogue.js`): `src/saveformat.js:4-6` says "catalogue content (a cat, outfit or area id) an older build would not know" is a bump on its own **[E]**.
4. The bookkeeping that follows from it: a new entry at the end of the log in `docs/save-format.md` (the log starts at `:50`, entry 10 at `:60`), written as the previous entry byte-for-byte plus the new keys (CLAUDE.md), and the key list in `test/fixtures/save-keys.json` per format.

**Not planned (each would be "save change: the owner's yes"):** a keepsake to wear or put in the den (a bamboo-leaf collar, a lantern for the den); a saved best for anything; any "Moss remembered" friendship beyond the story record. The jobs' progress rides the existing jobs record as every place's does [J: slice 2 confirms a new `JOB_PLACES` id needs no new key]. `test/fixtures/flat-trace.*.json` stay byte-identical: nothing here touches flat-ground physics. Slices 1 and 2 add no key (dev-only behind `?stillwater=1`); if the world-manifest test demands the `walks` key earlier, stop and ask the owner (the Savanna and Dune docs make the same point).

## 11. Where it sits in lane L8 d, and the slices

**Order [J]:** after the Andean terraces (`docs/superpowers/specs/2026-12-09-andean-terraces-design.md`), and after the Tulip Polder if that has already started (its own doc calls its slice plan "lane L8 d", `2026-12-10-tulip-polder-design.md:334`). Reason: Stillwater is the smallest and calmest, so it makes a good palate-cleanser after two wide, hand-built worlds, and the Polder and Terraces already carry the harder ideas (a windmill climb, a terrace). I found no lane file that fixes an L8 order: `test/fixtures/ops/lanes.md` has no L8 text (grep), so the position is my recommendation, not a recorded decision. **Building waits** for the same reason the Andean doc gives (`test/fixtures/ops/lanes.md:6` lists new worlds under "never start these (owner)", per `2026-12-09-andean-terraces-design.md:5`) **[E]**: this is a plan to be read, not a start.

Each slice is one pull request behind `?stillwater=1`, ending with a picture sheet; built from the world generator once it lands (`node scripts/newworld.mjs --id stillwater --name "Stillwater Garden"`, the Polder doc's route).

| Slice | What | Size (est.) |
|---|---|---|
| **1. Layout** | `stillwaterplan.js`, `stillwater.js` (ground, wall, pond and bank, nine stones as decks, bamboo bucket and path, lanterns, tea house and veranda as a perch, moss, sand, maple and pines, horizon), the flag, registry lines, the editions line, `worlds.json`, the budget row, the never-stuck flood and the walk simulation. **Ends with a picture sheet and the "different from the Greenhouse and Jungle" check.** No life, no jobs, no save key. | 4 days |
| **2. Life** | The koi school and its gathering, the heron, leaves, kettle steam, wind on the bamboo, the bamboo raft (`SPECS.boat`), job "Sit with the koi"; life and job tests. | 3 days |
| **3. Story** | Moss, the four beats with their cues, words in both sets, the catalog row, map, region, road, `walks.stillwater`, the story record, the story card, the one `SAVE_FORMAT` bump with its docs and fixture lines, the release editions line. | 2 days |

About **9 builder days (est.)**, the research's S band (up to 8) to low M (`world-pack-ideas.md:61`, as cited by the Andean doc). Slice 3 carries the save change and merges after HQ's review under the approved-in-principle rule (CLAUDE.md, "Pull requests and merging"); turning the switch on for everyone waits for the owner's pictures.

## 12. Attacks and answers

1. **"It is the Greenhouse's pond."** The pond is; the garden is not: no glass, no plants to name, no fountain, and a koi school that answers a sitting cat. If slice 1's pictures look like the Greenhouse, stop there and do not build slices 2 and 3.
2. **"Nothing to do."** That is the design, but a child may want something. Mitigations that stay calm: the raft, the veranda perch, the photo spot on the bench, the one job and Moss. If playtest says "boring", the first thing to add is a *second* verb-free thing to notice (a hidden frog under a lantern), never a timer.
3. **"Bamboo is 160 poles."** Merged into one bucket as the Jungle and Snowville do their trees (`area-budgets.json:156`, notes); the sway is wind-driven, so no per-pole mesh. If the measure is over, halve the far poles and let fog do the rest.
4. **"A swim in a koi pond"** could look unkind to the koi. No koi is touched or caught; the fish part and gather as she goes by.
5. **"Cultural stereotype"**: section 8; the one test of it is a human look at the pictures (D5).
6. **"Save format."** Section 10, raised openly; the owner approved it in principle, nothing is made here.
7. **"Privacy and security."** No player text, no network, no HTML interpolation, no new storage beyond the three save keys; nothing touches Supabase.
8. **"Did you verify the claims?"** Read this session: `docs/new-world.md`, the Savanna, Dune, London, Andean and Polder docs, the cue-language doc, `area-budgets.json` (rows 40, 110, 117, 156), `buildjson.mjs:54,56,118`, `areas.js` (loaders, entry modules), `edition.js:40-50`, `jungleflag.js:1-12`, `jungle.js:3`, `jungleplan.js:64`, `pathride.js:20-24`, `water.js:81,118`, `waterstate.js:1-10`, `greenhouseplants.js:551,625`, `ambient.js:16,54`, `regions.js:24-29`, `jobflag.js:17`, `saveformat.js:1-10`, `progsanitize.js:141`, `placestory/save.js:22`, `save-format.md:50-60`, `features/editions.json:19`, `features/worlds.json` (row shape). **Not verified:** the real cost of the bamboo bucket and of one heron (slice 1 measures), whether a merged bucket can hook the wind module, whether stones as `decks` behave with the swim state at a 1.8 m spacing (the Jungle's stones are on shallow water; these cross a deeper middle), what an L8 order the owner has really set, and the pictures' look in the game's own renderer (these are sketches).

## 13. Decisions for the owner

- **D1.** Build it at all, at about 9 builder days, small and last of the three in lane L8 d (default: yes, after Andean terraces and the Polder).
- **D2.** The save step (section 10): `walks.stillwater`, the story record and the area id, in one bump, possibly shared with the Polder's and Terraces' ids (approved in principle 2026-12-09; confirm it may share a bump).
- **D3.** The raked sand: prints that fade by themselves, or look-only (recommended for release 1).
- **D4.** Swimming in the pond: yes (the stones cross a deeper middle, nothing hurts) or no (wading depth only, like the Jungle).
- **D5.** Who looks at the pictures for cultural care before the switch goes on.
- **D6.** The in-game name (Stillwater Garden is mine) and Moss's name.
