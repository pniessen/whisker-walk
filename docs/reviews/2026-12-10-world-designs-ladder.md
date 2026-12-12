# Review: the new-world designs against the build ladder (2026-12-10)

Job `review-world-designs-ladder-1210` (lane E1, read-only). Reads the world designs that have landed or are open since
`docs/superpowers/specs/2026-12-09-world-build-ladder-design.md` (the ladder) as one set, against the generator
(`scripts/newworld.mjs`, on `main`), `features/worlds.json`, `docs/new-world.md`, `docs/save-format.md` and a fresh build.
Nothing under `src/`, `test/`, `supabase/` or `features/` was changed.

**State read:** `main` at `2369a1d43`. `SAVE_FORMAT` is **12** (`src/saveformat.js:10`). Hollow is built (`src/devworlds.js` lists only
`hollow`; staged, 11.0 of 150 kB). `npm run build` here: start-up **624.5 kB** (recorded 625.93, ceiling 720), world map chunk
**33.9 of 34 kB** (`WALKMAP_GZIP_CEILING_KB`, `scripts/buildjson.mjs:227`).

**How it was read.** About 36 designs: the merged ones from `main`, the open ones from their `world-plan-*` branches (PRs #818 to #932).
Three were not separate worlds: the `kyoto-garden` branch is the merged Temple Garden (#804), the `petra-canyon` branch is the merged Rock
Canyon (#569), and Sunset Savanna and the safari are one world after the owner's "merge them" (#823). Eight briefs in `~/tripq-laptop/briefs/`
have **no design on origin yet** (Lavender Valley, Floating Market, Bookshop Lane, Marrakech Souk, Tidepool Cove, Himalaya, Mangrove
Boardwalk, Pirate Cove), and neither have Bonebrook, Lake+Fen or Venice stop 1 (ladder worlds 2 to 4). They are not in the tables.
Cells marked "n/r" were not read in this pass; "ns" means the design does not say. Figures are the designs' own estimates.

## 1. One row per design

"Fits" = follows the ladder's rules and the generator (dev switch in `src/devworlds.js`, editions `world-<id>`, one save step at the
map slice, prefixed shared-table names). **Y** fits, **P** partly (what is off is in the note), **N** does not.

| Design (PR) | id | switch | map spot | size claim | save keys | Fits | Note |
|---|---|---|---|---|---|---|---|
| Hollow (built, #916) | `hollow` | `?hollow` | none yet | 9.5 + 1.5 kB measured, staged | none in slice 1 | Y | the pattern the others copy |
| Aurora Ice Bay (merged design) | none, a Snowville wing | `?bay` | none | +1,100 tri; new stage ~14 kB (Snowville 124.9 of 150) | none | P | flag file `snowvillebayflag.js`; `SPECS.slide` unprefixed |
| Skyreach (merged) | `skyreach` | `?skyreach` | none (KNOWN_GAPS) | 70x40 m, ~2,500 tri, ~11 kB, not staged | none | P | own flag file; `PITCH_MAX` 0.45 |
| Sunset Savanna + safari (merged; #823 open) | `savanna` | `?savanna` | region `wild`; node ns | 110x110 m, ~48,000 tri, ~90 meshes, 60-80 kB, staged if over 90 | none expected; `walks.savanna` waits | P | `wild` shows as "Clan lands" in series mode (clash 6); safari spec `id:'safari'` in its own plan file; ~20 days |
| Dune Oasis (merged) | `dunes` | `?dunes` | `wild` or `shore`; node ns | 96x84 m, <20,000 tri, 6/2, 40-55 kB staged | `walks.dunes` in slice 1 | P | save key in slice 1, ladder says next free; `SPECS.board` -> `duneboard` |
| Great Wall (merged) | `greatwall` | `?greatwall` | none; region ns | 96x28 m, 17-19k tri, 12/4, ~13 kB, not staged | none in slices; later `walks.greatwall`, `winter2026.greatwall` | P | `PITCH_MAX`, needs-two `gate` |
| Andean Terraces (merged) | `terraces` | `?terraces` | `other`; node ns | 80x72 m, ~28k tri, 8/3, 60-75 kB staged | none (T-A); later a step | Y | cites "format 8", stale; in the owner's 3-id step |
| Hill Path (merged) | `hillpath` | `?hillpath` | none | 60x130 m, ~22k tri, 6/2, 12-18 kB | none; later `walks.hillpath` | P | own flag file; waits for a native reader |
| London / Clockbend (merged) | `clockbend` | `?clockbend` | `GATE_PLACES`, `gate:"tele"`, `other` | 88x76 m, 40,000 tri row, ~60/14, ~23 kB, staged | `walks.clockbend`, record; `winter2026` keys need owner | P | tour stop 2; `SPECS.bus` unprefixed; cites "format 8" |
| Paris / Zinc Quays (merged) | `paris` (working) | `?paris` | none at slice 1; `other` | 84x72 m, row 240/180/52,000, ~19 kB, `area` | slice 3: `walks.paris`, record | P | `area` vs generator `staged`; own flag |
| Rock Canyon (merged; = `petra-canyon` branch) | `canyon` | `?canyon` | none; "Wild lands", owner picks | 110x70 m, <25k tri, 8/2, 30-45 kB | none; later `walks.canyon` | P | flag file; `canyon-` job prefix is right |
| Tinytown (merged) | `tinytown` | `?tinytown` | `GATE_PLACES` **[1700, 340]**, via an Old House cupboard | 64x44 m, 32,000 tri row, **160 meshes / 90 casters**, 35-45 + 12 + 20 kB staged | own step "S0": `walks.tinytown`, record | P | the only design with `LAYOUT` coordinates; own save step; `SPECS.train` unprefixed |
| Greece / Silverleaf (merged) | `silverleaf` | `?silverleaf` | `GATE_PLACES`, `gate:"tele"`, `other` | 92x80 m, 37,000 tri row, 60/14, ~24 kB, `area` | `walks.silverleaf`, record, `winter2026.silverleaf` (owner) | P | tour stop; lead cat **Saffron** (clash 11) |
| Tulip Polder (merged) | `polder` | `?polder` | `STREET_PLACES`, road from the Farm, `suburban` | 120x100 m, 52,000 tri row, 20/8, 40-55 kB staged | slice 3: `walks.polder`, record | P | closest to the ladder; `SPECS.cap`, `SPECS.barge` unprefixed; in the 3-id step |
| Temple Garden / Stillwater (merged #804; = `kyoto-garden` branch) | `stillwater` | `?stillwater` | `GATE_PLACES`, `other`, `gate:null` | 64x52 m, 36,000 tri, 60/12, 45-60 kB, `area` | slice 3 + catalogue area id; may share the 3-id step | P | flag file; editions `place-` "on" yet default "off"; cites "format 10" |
| Fjord Harbour v1 (merged #690) | none; a Docks wing | `?racks` | none | +900 tri, ~+3 kB | none | N | superseded by v2; still on `main` |
| Fjord Harbour v2 (#846) | `fjord` | `?fjord` | ns (slice 3) | 55-70 kB staged; ~11k + 6k + 4.5k tri parts | slice 3, "next free" | Y | owner said build after Polder; **new Moment kind `row`** in `needstwo.js`; `SPECS.row` unprefixed |
| Pyramids / Sunreed (#842) | `sunreed` | `?sunreed` | `GATE_PLACES`, `gate:"tele"`, `other` | 88x76 m, 34,000 tri row, 40/10, ~22 kB, `area` | `walks.sunreed`, record, "approved" | P | flag file; felucca = `SPECS.boat` + stops in its own plan (fine); needs an Egyptian reader |
| Easter Island / Windisle (#849) | `windisle` | `?windisle` | `GATE_PLACES`, `shore`, balloon | 30-40 kB, 1 stage, staged; m n/r | slice 3: `walks.windisle`, record | Y | verdict is "do not build as Rapa Nui, build an invented island"; generator-shaped |
| Yosemite / Granite Valley (#840) | `granite` | `?granite` | `GATE_PLACES`, region `wild` | 110x76 m, row 8/3/**39,000**, 50-70 kB staged | slice 3: `walks.granite`, record | P | `wild` = "Clan lands" (clash 6); IP position is the owner's; ~15-18 days |
| Arches (#824) | `arches` | `?arches` | `GATE_PLACES`; `wild` or `other` (owner) | 100x80 m, row 32,000/8/3, 30-45 kB, manifest says `area` | slice 3: `walks.arches`, record | P | **same world as Desert Southwest** (clash 3); says generator "not in checkout" |
| Desert Southwest / Shadowflats (#839) | `shadowflats` | `?shadowflats` | `other`; table ns | staged, 50-70 kB; m and row n/r | slice 3: `walks.shadowflats`, record | Y | needs a Diné reviewer before slice 1; recommends merging with Arches |
| Outback Australia / Wattle Creek (#820) | `wattle` | `?wattle` | `GATE_PLACES`, `gate:"tele"`, `other` | 92x80 m, row 40/12/20,000, ~24 kB, `area` | `walks.wattle`, record; one bump | P | `place-wattle` + flag `wattle`; correctly avoids region `wild` |
| Western / Tumbleford (#818) | `tumbleford` | `?tumbleford` | `GATE_PLACES`, `gate:"tele"`, `other` | ~29 kB, `area`; m and row n/r | `walks.tumbleford`, record | P | lead cat **Saffron** (clash 11); tour stop after Venice |
| Geyser Basin / Kettle Basin (#898) | `kettle` | `?kettle` | n/r | staged row; n/r | `walks.kettle`, owner's yes | P | flag file `kettleflag.js`; name vs Kettle Quay |
| Istanbul / Kettle Quay (#892) | `kettlequay` | `?kettlequay` | n/r | rows n/r; ~7.5k tri tea garden etc. | S3: `walks.kettlequay`, record | P | flag file; asks the ladder for a row 11 |
| Night Museum (#899) | `museum` | `?museum` | none; `other`; side door on a Neighborhood street | 64x52 m, row **260/120/62,000**, ~25 kB, `area` | M3: `walks.museum`, record, "owner's yes" | N | `museumflag.js`; `place-museum`; moth **Wisp** |
| Alpine Village (#901) | `alpine` | `?alpine` | `other`, "next to Snowville and the Moon"; node ns | 96x84 m, ~24k tri, ~60/25, 45-60 kB if staged | **`walks.alpine` in slice 1** | N | flag file; slice-1 save key; "ceiling 100" is stale (110); waits for the ride kit |
| Cenote Pueblo (#868) | `cenote` | `?cenote` | `STREET_PLACES` or `GATE_PLACES` | 35-50 kB staged | slice 3: `walks.cenote`, record | Y | needs a native reader; needs-two "bell" moment (clash 10) |
| Bamboo Mist (#835) | `bamboo` | `?bamboo` | `GATE_PLACES`; region ns | 84x66 m, row 12/4/28,000, 30-40 kB staged | slice 3 in the single step | Y | the model design; depends on the Kyoto-side questions (= Stillwater) |
| Night Market (#911) | `nightmarket` | `?nightmarket` | `STREET_PLACES`, `urban`, lane from the Market | 72x60 m, row 22/8/46,000, 35-50 kB staged | slice 3: `walks.nightmarket`, record | Y | says it has no approval for the save; the lane plan covers it |
| Highland Loch (#912) | `glen` | `?glen` | `GATE_PLACES` or road from the Moor; region `wild` | ~25-35 kB, staged; m n/r | slice 3, "next free" (says 12 today) | P | `wild` = "Clan lands"; "late, reuse budget" |
| Cat Island (branch only, no PR found) | not stated (files `catisland`) | `?catisland` | ns | row **62,000/200/120**, 35 + 20 kB staged | slice 3: `walks.catisland`, record, **new top-level key `islandCats`** | N | second save shape; waits for the ride kit (design only) |
| Castle Hill (#932) | `castlehill` | `?castlehill` | ns | 25-35 kB + 10 kB story stage | slice 3, "next free" | Y | `PITCH_MAX` 0.45 is a third claimant |
| Redwood Hollow (#926) | `redwood` | `?redwood` | region `wild` "to confirm" | <30,000 tri, 7/3, 12-16 kB | slice 3: `walks.redwood`, record | Y | shown name close to Harvest Hollow; fog overlaps Bamboo Mist |
| The Steppe (#922) | `steppe` | `?steppe` | `TOWN_PLACES`, `wild`, gateway at the Moor | 300-400 x 180-240 m, row 30/14/20,000, 30-45 kB staged | slice 4: `walks.steppe`, record, "own step" if not in the 3-id step | P | save "not yet approved"; shares `herdwalk.js` with Savanna, owner unclear |

## 2. Clashes and problems

| # | Designs | Where | What goes wrong | Severity |
|---|---|---|---|---|
| 1 | every design with a map slice (about 27) | `npm run build` output "world map 33.9 kB (ceiling 34)"; ladder section 2 and open question 6 | The ladder measured 32.3 of 34 kB and left 1.7 kB for all new circles. It is now **0.1 kB**. A single map circle (`LAYOUT`, `ICON`, words) will fail `areaSizeProblems` in `scripts/buildjson.mjs:393`, so no world can pass its slice 3 until the map is slimmed or the owner raises the ceiling. No design gives `LAYOUT` coordinates except Tinytown; about 20 of them draft `GATE_PLACES` with `gate:"tele"` as a stand-in for the tour rule | high |
| 2 | all with a story or map slice, especially Tinytown, Cat Island, Dune, Steppe, Night Market, Great Wall, Greece, Clockbend | ladder rule 3 and `docs/save-format.md:61-62` | Rule 3 gives each PR one step (main + 1), so about 28 worlds mean 28 numbers if built one by one. The owner's 2026-12-10 ruling is one step for three ids (Polder, Stillwater, Terraces) and nothing else is batched. **Tinytown** wants its own "S0". **Steppe** says "its own step". **Cat Island adds a new top-level key `islandCats`** (up to 40 ids), which is outside the "area id + story record + `walks`" approval and is checked by `test/saveformat.test.js`. **Greece, Clockbend, Great Wall** name `winter2026.<id>` keys. Dune and Alpine put `walks.<id>` in slice 1, where the ladder says slice 1 has none. Four designs still say format 8 or 10 (main is 12; `docs/save-format.md` also lists 11 as reserved for open PR #584, which now conflicts) | high |
| 3 | Arches (#824) and Desert Southwest (#839); Granite (#840) agrees | Arches section 3, "merge" at line 69; Southwest "Recommend one world with two zones" | Both say they are the same world (same palette, ground, plants, animals) and should be one world with two zones. Neither the ladder nor a PR decides it. Built apart they are a fourth and fifth red-rock stop after Rock Canyon (`canyon`), Dune Oasis (`dunes`) and Pyramids (`sunreed`): five tan-and-red desert worlds with two save ids, two map circles and two art sets | high |
| 4 | Redwood Hollow, Bamboo Mist, Highland Loch (`glen`) | Redwood section 0; Highland section 0 | Three misty-green fog worlds. Redwood says the fog overlaps Bamboo Mist and that Hill Path and Bamboo are ahead of it. Highland says Moor and Pines already hold most of its nouns. One shared fog look and one at a time, or merge Redwood's trunks into one design | medium |
| 5 | Bamboo Mist, Stillwater (Temple Garden), Hill Path | Bamboo section 0; Stillwater section 7 | Bamboo, tea hut, koi or pond, boardwalk, quiet chimes: three worlds on the same calm Japanese-leaning ground. Bamboo waits on "the Kyoto-side questions", which the merged Stillwater design is. Decide which comes first and whether Hill Path's bamboo grove is the third | medium |
| 6 | Savanna, Granite, Highland Loch, Redwood, Steppe (and Dune, Canyon, Arches if the owner picks `wild`) | `src/regions.js:19`, `REGIONS` `wild` | Region `wild` is the Clan lands: `region.wild` prints "<clan suffix> lands" in series mode. Non-clan worlds filed there would read as clan territory. Wattle's design catches this and uses `other`; the others do not | medium |
| 7 | Alpine, Kettle, Kettle Quay, Museum, Stillwater, Greece, Pyramids, Wattle, Tinytown, Canyon, Hill Path, Skyreach, Savanna, Dune, Wall, Terraces, Aurora | ladder rule 5; `scripts/newworld.mjs`; `test/worldmanifest.test.js:194-197` | Each drafts its own `src/<id>flag.js` and an `areaShown` line and an editions `place-<id>` row, where rule 5 says one switch in `src/devworlds.js` and `world-<id>` until the world is on the map. Ten also say manifest `budget:"area"`, but the generator writes a `STAGED_AREAS` row and the test derives `budget` from it, so a builder must delete the generated row or the test fails. Harmless if known, a stall if not | medium |
| 8 | Aurora (`slide`), Dune (`board`), Polder (`cap`, `barge`), Clockbend (`bus`), Tinytown (`train`), Fjord (`row`) | `src/world/pathride.js` `SPECS`; ladder rule 6 | Seven unprefixed rows into one table. The ladder renames only Dune's. Names like `cap`, `bus`, `train` collide with later rides and with test names. Prefix all (`polderbarge`, `fjordrow` ...) | low |
| 9 | Skyreach, Great Wall, Castle Hill, Granite | `src/player.js` `PITCH_MAX`; Castle Hill "shared decision"; Granite section 1 | The ladder names two claimants; Castle Hill (0.45) is a third and Granite's wall view a fourth. One owner for the cap | low |
| 10 | Great Wall, Terraces, Polder, Greece, Western, Redwood, Australia, Paris, Windisle, Fjord, Cenote, Hill Path | `src/jobs/needstwo.js` `MOMENTS` | About a dozen appends to one hand table. Fjord adds a **new kind** (`row`) rather than a row. Cenote's "two hands on the bell" and Hill Path's possible `bell` kind may be the same new kind added twice. The ladder says "append only, rebase"; at this count one PR should own the table edits | low |
| 11 | Greece (Silverleaf) and Western (Tumbleford); Night Museum and Skyreach; Kettle Basin and Kettle Quay; Redwood Hollow and Harvest Hollow | Greece section 0 lead, Western section 0 lead; Museum names; ladder section 4 | Both Greece and Western call their cream lead cat **Saffron**. The Museum's moth and Skyreach's cloud are both **Wisp** (also a Moor prefix, ladder section 4). Two places are "Kettle" (`kettle`, `kettlequay`), one of them a harbour and one a geyser basin. "Redwood Hollow" sits beside "Harvest Hollow". No id clashes, but the player sees the same names | low |
| 12 | Wattle, Clockbend, Greece, Pyramids, Tumbleford, Arches; Cat Island, Alpine | Wattle section on the map; ladder question 3; ride kit PR #764 | Six designs are "tour stops after Venice" with `gate:"tele"` as a placeholder, and Venice stop 1 (and Bonebrook, Lake+Fen) have no design on origin, so the tour rule they all wait for does not exist. Cat Island and Alpine need `src/world/ridekit.js`, which is a design only | medium |
| 13 | Museum (260 meshes / 120 casters / 62,000), Cat Island (200 / 120 / 62,000), Tinytown (160 / 90), Savanna (~90 / 40, 48,000) | `test/fixtures/area-budgets.json`; `docs/VISUAL-PASS.md` section 0 | Not a test failure (new rows, none raises another's), but the game is draw-call bound and the staged worlds sit at 6 to 28 meshes (Snowville 6, Reef 25, Moon 28). Museum is billed "small" and has ten times the meshes; Cat Island and Tinytown are near it. iPad 7 is the risk, not the ceilings | low |
| 14 | Pyramids, Steppe, Night Market, Greece, Museum, Arches, Cat Island, Bamboo, Redwood, Stillwater, Alpine | each design's file/line on the generator, "format", "ceiling" | Stale text: the generator "is not on main" or "PR #560 is open" (Hollow merged as #916, `newworld.mjs` and `devworlds.js` are on `main`); "format 8/10"; "`AREA_GZIP_CEILING_KB` 100" (it is 110). A builder following "do it by hand" would miss `src/devworlds.js` and `src/coop/table.js` | low |
| 15 | Fjord v1 (`?racks`, `docks-racks`) and v2 (`fjord`, `fjord-racks`) | v1 on `main`, v2 on #846 | v1 ("do not build a world") is still the doc on `main`; v2 reverses it and keeps the racks as a job in the new world. Kettle Quay still cites v1's verdict. If anyone builds the v1 Docks wing as well, the racks exist twice | low |

## 3. Your five questions

1. **Same id, switch, map spot or region:** no two designs claim the same area id, story record or `?switch`, and none is taken by an existing switch
   (checked against `features/editions.json`, `features/worlds.json` and `src/devworlds.js`). They do claim the same *kind* of slot: about 20 want
   `GATE_PLACES` with `gate:"tele"` and no coordinates (clash 1), and five want region `wild` (clash 6). Tinytown is the only one with coordinates.
2. **Size:** no design breaks an existing per-area row, the 110 kB area ceiling, the 65/150 staged ceilings or the 720 kB start-up ceiling; every
   start-up claim is 0 to 0.5 kB (the generated seam is a loader line, an entry-module line, a `devworlds.js` line and a `coop/table.js` line). The
   one size limit that breaks is the **world map chunk** (clash 1). Mesh counts in clash 13 are a risk, not a failure.
3. **Reserved save keys, second save step:** see clash 2. Nothing is reserved by the ladder ("no number is reserved"), but Cat Island's `islandCats`,
   Tinytown's "S0", Steppe's own step, the `winter2026.<id>` keys and the slice-1 keys of Dune and Alpine are outside the one-step rule.
4. **Same world:** Arches + Desert Southwest (clash 3), Redwood / Bamboo / Highland fog (clash 4), Bamboo / Stillwater / Hill Path (clash 5), Fjord v1 and v2
   (clash 15). Kyoto Garden = Temple Garden, Petra Canyon = Rock Canyon, Savanna = safari: already one design each.
5. **Next six:** section 4.

## 4. Recommended next six builds

From the designs' own verdicts, the generator fit (column "Fits") and the owner's words (Fjord "after Tulip Polder"). Bonebrook, Lake+Fen and Venice are
first on the lane plan but have no design, so they are not ranked. The owner decides the order; this is a recommendation.

1. **Tulip Polder** (`polder`): built to the ladder, owner placed it after Hollow, in the owner's 3-id save step, 13 days.
2. **Fjord Harbour v2** (`fjord`): owner said build, after Polder; 55-70 kB staged; prefix `SPECS.row` and agree the `row` Moment kind first.
3. **Stillwater** (`stillwater`): merged design, 9 days, small, in the 3-id step; settles the "Kyoto-side questions" that Bamboo waits on.
4. **Bamboo Mist** (`bamboo`): the most generator-shaped design; builds on Stillwater's answers; about 11 days.
5. **Highland Loch** (`glen`): small (25-35 kB), reuses Moor and Pines kits; file it under `other`, not `wild`.
6. **Castle Hill** (`castlehill`): small and calm, no ride, no save before slice 3; settle `PITCH_MAX` with Skyreach first.

Hold: Arches and Shadowflats until the merge question is answered (clash 3); Alpine and Cat Island until the ride kit lands; the tour stops (Wattle, Clockbend,
Silverleaf, Sunreed, Tumbleford) until Venice stop 1 has a design; Savanna (20 days, the iPad 7 herd throwaway first); Museum and Cat Island (clash 13).
Redwood Hollow after Bamboo, on the same fog kit. None of the six can merge its map slice until clash 1 is answered.

## 5. Checked, nothing found

- Area ids, story records and `?switch` names: all unique across the set and against `features/worlds.json` (27 rows), `features/editions.json` and `src/devworlds.js`.
  Every proposed id fits the generator's `^[a-z]{3,20}$` rule (`scripts/newworld.mjs:26`), so none is refused. No proposed id is a file already in `src/world/`.
- Start-up: 624.5 kB now (recorded 625.93, ceiling 720). Thirty worlds at 0.2 to 0.3 kB each would add about 6 to 9 kB; still far under the ceiling.
- Area and stage ceilings: the largest claim is Savanna at 60-80 kB (staged if over 90) and Granite at 50-70 kB staged; none is near 110 / 65 / 150.
  Existing staged worlds (`snowville` 124.9 of 150, `crystal` 122.0 of 122.0) are untouched by any design.
- Boats on `SPECS.boat` through `withStops` in the world's own plan file (Sunreed, Silverleaf, Windisle, Savanna's `safari` record) add nothing to a shared table.
- `regions.js`: no design edits a region list in slice 1 (all use `region:null` until the map slice).
- Ids close to shipped ones: `hollow` (teleport look) and `lake` (water id) are in the ladder already; none of the new ids (`granite`, `kettle`, `museum`, `canyon`, `glen`)
  is a water id, gate look or catalogue id (`garden`, `den` are the only worlds without a map).
- The flat-trace fixtures and `test/fixtures/save-keys.json` are untouched by every slice-1 and slice-2 plan.

## 6. Suggested fix jobs

- fix job: map-chunk-room | Slim the world map chunk (33.9 of 34 kB) or get the owner's ruling on a higher ceiling, and record the cost per circle, before any map slice is queued.
- fix job: ladder-save-steps-2 | Extend ladder section 1 and rule 3 with rows for every design above: which ids share which step, "no slice-1 `walks` key", and a ruling on Cat Island's `islandCats`, Tinytown's S0 and the `winter2026.<id>` keys.
- fix job: ladder-rows-and-names | Add the missing ladder rows (ids, switches, regions, ride-row prefixes, one `PITCH_MAX` and one `needstwo.js` owner) and rename the clashing names (Saffron, Wisp, Kettle, Redwood Hollow).
- fix job: desert-merge-decision | One page that settles Arches + Desert Southwest (+ Granite) as one world with two zones or two worlds, and which of canyon, dunes, sunreed it follows.
- fix job: region-wild-guard | Add a line to `docs/new-world.md` (and a test) that a non-clan world is never filed under region `wild`.
- fix job: designs-stale-text | Update the ten stale lines (generator "not on main", format 8/10, ceiling 100, `place-` editions and `budget:"area"` against the generator's `world-<id>` and staged row) in the open design PRs before they merge.
- fix job: ride-and-tour-prereqs | Design Venice stop 1 (the tour rule and `LAYOUT` slots for `GATE_PLACES`) and land the ride kit's first slice; six tour stops and two ferry worlds wait on them.
- fix job: mesh-budget-check | Measure Museum, Cat Island and Tinytown on the iPad 7 bare rung before their rows are recorded (clash 13).
