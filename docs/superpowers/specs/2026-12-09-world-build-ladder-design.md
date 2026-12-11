# The new worlds' build ladder: save steps, ids, switches and sizes (design only, 2026-12-09; filled in 2026-12-11)

One page so that two worlds built at the same time do not collide. Docs only. The order of rows 1 to 10 is the owner's lane plan
for new worlds (2026-12-09): Hollow; then Bonebrook and Lake+Fen dusk; then Venice stop 1; then six more; two at a time once
Hollow's generator has merged. Rows 11 onward are the other designs, in alphabetical order: **their order says nothing.**

**How to read the cells.** **(proposed)** means the world's design does not say, and this page proposes a value; the cell or its
note cites where it comes from. Everything else is what the design says, or what is on `main`. A proposal is not an owner decision.

**Sources.** Worlds 1 to 4: `docs/research/2026-12-08-great-outdoors-stories-jobs.md`, `…-great-outdoors-adversarial-review.md`,
`…-world-pack-ideas.md`, `…-world-landmarks-pack.md` section 8. The rest: `docs/superpowers/specs/<date>-<name>-design.md`.
The review of all designs against this ladder: `docs/reviews/2026-12-10-world-designs-ladder.md` ("the review"). State read on
`main` at `19a90bda7`: `SAVE_FORMAT` is **14** (`src/saveformat.js`); Hollow, Aurora, Venice (slice 1 each) and Skyreach are built
behind switches (`src/devworlds.js`, `features/editions.json`); Bonebrook (#980) and Lake+Fen (#1006) are open pull requests.

## 1. Ids, switch, editions line, region and save step

**One rule fills most cells.** A world's **area id**, its manifest and `walks` key, its story record and its job-id prefix are one
word. Its switch is `?<id>=1` (a line in `src/devworlds.js`) and its editions line is `world-<id>`, which is what
`scripts/newworld.mjs` writes (rule 5), **even where the design drafts `place-<id>`**. A `place-` line comes when the world goes on
the map. Exceptions are in the notes.

**Save column.** **13** and **14** mean the id is already registered in `src/reservedplaces.js` by that format (13: #853; 14: #1000,
job `world-ids-all`, merged), so putting it on the map needs no save step. **R** means the id is **not** registered (section 4).

**Region column** (`src/regions.js`). `wild` is the Clan lands (shown as "<clan> lands" in series mode), so this page proposes
`other` for every world without clan cats whose design says `wild` (review, clash 6).

### The ladder

| # | World | Area id | Switch | Editions line | Region | Save | Design / note |
|---|---|---|---|---|---|---|---|
| 1 | Harvest Hollow | `hollow` | `?hollow` | `world-hollow` | `suburban` (proposed: an orchard beside the Farm's region) | 13 | built, slice 1 |
| 2 | Bonebrook Valley | `bonebrook` (proposed; research names the record) | `?bonebrook` (proposed) | `world-bonebrook` (proposed) | `other` (proposed) | 13 | no design doc; ids as PR #980 uses them. Fossil Gallery: its own step |
| 3 | Lake with the Fen at dusk | `lakefen` (proposed) | `?lakefen` (proposed) | `world-lakefen` (proposed) | `shore` (proposed: a lake) | 13 | no design doc; one place, as PR #1006 and the review's shape. Records `lake`, `fen` are also registered (14) |
| 4 | Venice, tour stop 1 | `venice` (proposed; research names only the record `canal`) | `?venice` | `world-venice` | `other` (proposed: tour stops, as `paris` design) | 14 (`venice`, `canal`) | built, slice 1 |
| 5 | Aurora Ice Bay | `aurora` | `?aurora` | `world-aurora` | `other` (`aurora-bay`) | **none** | built, slice 1, as its own dev world. The design (option B) made it a wing of `snowville` with `?bay`. `aurora` is **not** registered: on the map it is part of Snowville, or it needs R |
| 6 | Skyreach | `skyreach` | `?skyreach` | `place-skyreach` (shipped; leave it) | `other` (proposed) | 14 | built prototype, own flag file `skyreachflag.js` |
| 7 | Sunset Savanna (with the safari) | `savanna` | `?savanna` | `world-savanna` | `wild` in design; `other` (proposed) | 14 | `sunset-savanna` |
| 8 | Dune Oasis | `dunes` | `?dunes` | `world-dunes` | owner picks `wild` or `shore` in design; `other` (proposed) | 14 | `dune-oasis` |
| 9 | Great Wall ridge | `greatwall` | `?greatwall` | `world-greatwall` | `other` (proposed) | 14 | `great-wall` |
| 10 | Andean Terraces | `terraces` | `?terraces` | `world-terraces` | `other` (`andean-terraces`) | 14 | `andean-terraces` |

### The other designs

| # | World | Area id | Switch | Editions line | Region | Save | Design / note |
|---|---|---|---|---|---|---|---|
| 11 | Alpine Village | `alpine` | `?alpine` | `world-alpine` | `other` | R | `alpine-village`. No `walks` key in slice 1, whatever the design says |
| 12 | Arches (The Stone Windows) | `arches` | `?arches` | `world-arches` | `other` (proposed; design: owner picks) | R | `arches`. Folded into `redrock` if row 33 is taken |
| 13 | Bamboo Mist | `bamboo` | `?bamboo` | `world-bamboo` | `other` (proposed) | R | `bamboo-mist` |
| 14 | Bookshop Lane | `bookshop` | `?bookshop` | `world-bookshop` | `urban` (proposed: a town lane) | R | `bookshop-lane` |
| 15 | Canal Lock | `canallock` | `?canallock` | `world-canallock` | `suburban` | R | `canal-lock`. Not `canal` (Venice's record) |
| 16 | Castle Hill | `castlehill` | `?castlehill` | `world-castlehill` | `other` (proposed) | R | `castle-hill` |
| 17 | Cat Island | `catisland` | `?catisland` | `world-catisland` (proposed) | `shore` (proposed: an island) | R, plus `islandCats` | on branch `world-plan-cat-island` only |
| 18 | Cenote Pueblo | `cenote` | `?cenote` | `world-cenote` | `other` | R | `cenote-pueblo` |
| 19 | Chimney Valley | `chimneyvale` | `?chimneyvale` | `world-chimneyvale` | `other` (proposed; design: owner picks) | R | `cappadocia-valley`. No story record |
| 20 | Floating market | `floatingmarket` | `?floatingmarket` | `world-floatingmarket` | `other` (proposed) | R | `floating-market` |
| 21 | Fjord Harbour | `fjord` | `?fjord` | `world-fjord` | `shore` (proposed: a harbour) | 14 | `fjord-harbour` |
| 22 | Granite Valley | `granite` | `?granite` | `world-granite` | `wild` in design; `other` (proposed) | R | `yosemite` |
| 23 | Highland Loch | `glen` | `?glen` | `world-glen` | `wild` in design; `other` (proposed) | R | `scottish-highlands` |
| 24 | Hill Path | `hillpath` | `?hillpath` | `world-hillpath` | `other` (proposed) | 14 | `hill-path` |
| 25 | Kettle Basin | `kettle` | `?kettle` | `world-kettle` | `other` (proposed) | R | `geyser-basin` |
| 26 | Teaglass Quay (was Kettle Quay) | `teaglass` (proposed, section 5) | `?teaglass` | `world-teaglass` | `shore` (proposed: a harbour) | R | `istanbul-cats` (says `kettlequay`) |
| 27 | Lavender Valley | `lavender` | `?lavender` | `world-lavender` | `suburban` | R | `lavender-valley` |
| 28 | London (Clockbend) | `clockbend` | `?clockbend` | `world-clockbend` | `other` | 14 | `london` |
| 29 | Mangrove Boardwalk | `mangrove` | `?mangrove` | `world-mangrove` (proposed) | `shore` (proposed: tidal) | R | `mangrove-boardwalk` |
| 30 | Night Market | `nightmarket` | `?nightmarket` | `world-nightmarket` | `urban` | R | `night-market` |
| 31 | Night Museum | `museum` | `?museum` | `world-museum` | `other` | R | `night-museum` |
| 32 | Paris (Zinc Quays) | `paris` | `?paris` | `world-paris` | `other` | 14 | `paris` |
| 33 | Long Shadow Flats, two zones | `redrock` | `?redrock` | `world-redrock` (proposed) | `other` | R | `red-rock-desert`. Replaces rows 12 and 39 if the owner takes it |
| 34 | Pirate Cove | `piratecove` | `?piratecove` | `world-piratecove` | `shore` (proposed: a cove) | R | `pirate-cove` |
| 35 | Pyramids (Sunreed) | `sunreed` | `?sunreed` | `world-sunreed` | `other` | 14 | `pyramids` |
| 36 | Railway Halt (Hazel Halt) | `halt` | `?halt` | `world-halt` | `suburban` | R | `railway-halt` |
| 37 | Rock Canyon | `canyon` | `?canyon` | `world-canyon` | owner picks in design; `other` (proposed) | 14 | `rock-canyon` |
| 38 | Scent Meadow | `scentmeadow` | `?scentmeadow` | `world-scentmeadow` | `suburban` (proposed: a field) | R | `scent-meadow` |
| 39 | Long Shadow Flats (Southwest) | `shadowflats` | `?shadowflats` | `world-shadowflats` | `other` | R | `desert-southwest`. See row 33 |
| 40 | Silverleaf (Greece) | `silverleaf` | `?silverleaf` | `world-silverleaf` | `other` | R | `greece` |
| 41 | Star Observatory | `observatory` | `?observatory` | `world-observatory` | `other` (proposed) | R | `star-observatory` |
| 42 | Steppe | `steppe` | `?steppe` | `world-steppe` | `wild` in design; `other` (proposed) | R | `steppe` |
| 43 | Stillwater (Temple Garden) | `stillwater` | `?stillwater` | `world-stillwater` | `other` | R | `temple-garden`. Meant to be registered (section 4) |
| 44 | The Redwoods, shown as Fogwood | `redwood` | `?redwood` | `world-redwood` (proposed) | `wild` in design; `other` (proposed) | R | `redwood-fog` |
| 45 | Tidepool Cove | `tidepool` | `?tidepool` | `world-tidepool` | `shore` | R | `tidepool-cove` |
| 46 | Tinytown | `tinytown` | `?tinytown` | `world-tinytown` | `other` | R | `tinytown`. No save step of its own |
| 47 | Tulip Polder | `polder` | `?polder` | `world-polder` | `suburban` | 14 | `tulip-polder` |
| 48 | Wattle Creek | `wattle` | `?wattle` | `world-wattle` | `other` | R | `australia` |
| 49 | Western (Tumbleford) | `tumbleford` | `?tumbleford` | `world-tumbleford` | `other` | R | `western` |
| 50 | Windisle (for Easter Island) | `windisle` | `?windisle` | `world-windisle` | `shore` | 14 | `easter-island` |

**No area id of its own:** the cat ski area (`cat-ski-area`, `?skihill`; its design adds no area id or save key).

## 2. Shared files and budgets

**Seam set** (what the generator edits for every world, so what two builds will fight over): `src/world/areas.js`,
`src/devworlds.js`, `scripts/buildjson.mjs` (`STAGED_AREAS`), `features/worlds.json`, `features/editions.json`,
`src/coop/table.js`, `src/world/holidayspots.js`, `test/worldmanifest.test.js` (`KNOWN_GAPS`), `test/gorgelife.test.js`,
`test/holidaylightsdecor.test.js`, `test/worldwalk.thumbs.test.js`.

**Map set** (when a world goes on the map): `src/progcatalogue.js`, `src/regions.js`, `src/worldmap.js`,
`src/ui/territorymap.js`, `src/edition.js`, `src/clanwords.js` and `src/offclanwords.js`, `public/places/`,
`test/coopseam.test.js`. An unregistered id also touches `src/progsanitize.js`, `src/saveformat.js`,
`test/fixtures/save-keys.json` and `docs/save-format.md`.
**Story set:** `src/placestory/save.js`, `src/placestory/list.js`. **Job set:** `src/jobs/jobflag.js`,
`src/jobs/places/registry.js`, and `src/jobs/needstwo.js` for a two-cat moment.

Sizes are the designs' estimates except where marked measured. Defaults: 110 kB gz per area; a staged world 65 per stage, 150 in all.

| # | World | Shared files beyond the sets above (likely conflicts) | Lazy chunks | Place size and triangles |
|---|---|---|---|---|
| 1 | Hollow | `src/game/walk.js` (once, with the generator) | measured: 9.5 + 1.5 kB, staged | 60 x 60 m; triangles not stated |
| 2 | Bonebrook | needs-two (push, gate); den files for the gallery (not named) | measured in #980: 10.6 + 2.8 kB | 68 x 64 m (#980); about 45k |
| 3 | Lake+Fen | needs-two; a punt ride (as `src/placestory/docks/punt.js`); a dusk light | measured in #1006: 10.3 + 1.9 kB | 76 x 76 m (#1006) |
| 4 | Venice | needs-two; moving boats and a water-level change (files not named) | built, slice 1 | "near the Docks' row", measure |
| 5 | Aurora | `src/world/pathride.js` (`auroraslide`), `src/cat/animator.js` (pose hook) | built, slice 1 | 60 m slide; about 1,100 as a wing |
| 6 | Skyreach | `src/player.js` (`pitchMax`, done) | built, 4.6 kB measured | 70 x 40 m; about 2,500 |
| 7 | Savanna | none stated | 60 to 80 kB, staged if over 90 | 110 x 110 m; about 48,000 |
| 8 | Dunes | `src/world/pathride.js` (`duneboard`) | 40 to 55 kB, staged | 96 x 84 m; under 20,000 |
| 9 | Great Wall | needs-two (gate); the camera cap (rule 8) | about 13 kB | 96 x 28 m; 17 to 19k |
| 10 | Terraces | needs-two | 60 to 75 kB, staged | 80 x 72 m; about 28k |

Rows 11 to 50: the review's table 1 gives each design's size claims. It found none over the area, stage or start-up ceilings.

**Map-wide limits, measured on this checkout (`npm run build`, `npm run headroom`):** the walk-around map chunk is **27.8 of 34 kB**
(`WALKMAP_GZIP_CEILING_KB`), so **6.2 kB is left** for every new map circle and the map follow-ups together (it was 33.9 on
2026-12-10, review); the board style is 7.8 of 12 kB; start-up is 613.0 kB (ceiling 720). Hardly any design gives map circle
coordinates (`LAYOUT` in `src/worldmap.js`).

## 3. Rules that keep two builds apart

1. **Seam first, one at a time.** A world's first PR is only its generator run (seam set plus its stubs). Merge it before the next
   world's seam PR opens, or rerun the generator on the new `main`. Both runs write at the same places in the same files.
2. **Then stay in your own files.** After its seam, a world's layout, life and story slices work in `src/world/<id>*`,
   `src/jobs/places/<id>*`, `src/placestory/<id>/` and its own tests, so two worlds can run side by side.
3. **Use a registered id; where there is a save step, it belongs to whoever merges first.** A world with 13 or 14 in section 1
   never touches `SAVE_FORMAT` for its id, `walks` key or story record. **No world adds a `walks` key in slice 1.** For a real
   step: only one save-format PR sits in the merge queue at a time. Right before merging: merge `origin/main`, set `SAVE_FORMAT`
   to `main`'s plus one, add that entry to `test/fixtures/save-keys.json` (the previous one byte for byte plus any new top-level
   key), add the line to `docs/save-format.md`. **Git will not catch a double claim:** two PRs making the same edit merge cleanly,
   so treat a conflict in the `docs/save-format.md` log as a renumber. Tests say `toBeGreaterThanOrEqual(N)`, never `toBe(N)`.
4. **One map PR at a time**, with the world map chunk's size in its body.
5. **One switch per world, named for its id.** Dev-switch worlds use `src/devworlds.js`; do not also add a per-world flag file
   until the world goes on the map and needs `areaShown`. The generator also writes `world-<id>` and a `staged` budget row: keep
   both, whatever the design drafts (`test/worldmanifest.test.js` derives `budget` from `STAGED_AREAS`).
6. **Prefix shared-table keys with the world:** job ids (`greatwall-…`), two-cat moments, ride ids, catalogue ids, and `SPECS`
   rows in `src/world/pathride.js`. The unprefixed rows the designs ask for are built under these names (all proposed):

   | Design says | Build it as | Design says | Build it as |
   |---|---|---|---|
   | `slide` (Aurora) | `auroraslide` | `cap` (Polder) | `poldercap` |
   | `board` (Dunes) | `duneboard` | `barge` (Polder) | `polderbarge` |
   | `train` (Tinytown) | `tinytowntrain` | `row` (Fjord) | `fjordrow` |
   | `bus` (Clockbend) | `clockbendbus` | `narrowboat` (Canal Lock) | `canallockboat` |
   | `pony` (Western) | `tumblefordpony` | | |

   A design that reuses `SPECS.boat`, `cart` or `sled` unchanged, or keeps its spec in its own plan file, adds no row.
7. **Add your own budget row** (`test/fixtures/area-budgets.json`, `STAGED_AREAS`); never raise another place's to make room.
8. **One owner for the camera cap: `src/player.js`.** `PITCH_MAX` (0.85) is not to be changed by any world. Skyreach built the
   override: a place sets `player.pitchMax` in its own live file and puts `PITCH_MAX` back when it is left
   (`src/world/skyglidelive.js`). Great Wall, Castle Hill and Granite reuse that and keep their number in their own plan file.
9. **One owner for `src/jobs/needstwo.js`: whoever runs the merge queue (proposed).** Only one open PR edits it at a time. A
   world's job slice appends its own rows to `MOMENTS` (`<id>-…`) and nothing else. A **new kind** is one PR of its own, merged
   before the world that needs it: `row` for Fjord Harbour; a `bell` kind, if Hill Path or the Cenote wants one, is written once
   and shared (both try `calm` first).

## 4. Save steps: which ids share which

| Step | Ids it registers | State |
|---|---|---|
| 13 | `hollow`, `bonebrook`, `lakefen` | merged (#853) |
| 14 | `lake`, `fen`, `venice`, `canal`, `skyreach`, `savanna`, `dunes`, `greatwall`, `terraces`, `paris`, `clockbend`, `canyon`, `hillpath`, `polder`, `fjord`, `sunreed`, `windisle` | **merged**: #1000 (job `world-ids-all`) carries them |
| 15 | none of these: held for the den style packs (#584), per `docs/save-format.md` | not on `main` |
| **R** (proposed; number = next free when it merges) | `stillwater`, and whichever other R rows of section 1 the owner has picked to build, **all in one step** | not started; waits for the pick |

- **`stillwater` was left out.** Designs of 2026-12-10 record the owner's "one save step for 3 world ids" (Polder, Stillwater,
  Terraces). `polder` and `terraces` are in format 14; `stillwater` is not in `src/reservedplaces.js`.
- **R ids are not registered by #1000:** `alpine`, `arches`, `bamboo`, `bookshop`, `canallock`, `castlehill`, `catisland`,
  `cenote`, `chimneyvale`, `floatingmarket`, `glen`, `granite`, `halt`, `kettle`, `teaglass`, `lavender`, `mangrove`, `museum`,
  `nightmarket`, `observatory`, `piratecove`, `redrock`, `redwood`, `scentmeadow`, `shadowflats`, `silverleaf`, `steppe`,
  `stillwater`, `tidepool`, `tinytown`, `tumbleford`, `wattle` (and `aurora`, if it is not folded into Snowville).
- **Settle names before R.** A registered id is never removed.
- **Own steps asked for:** Tinytown's "S0" and the Steppe's are not needed; both join R (proposed).
- **`winter2026.<id>`** (Greece, Clockbend, Great Wall and others): format 14 already accepts a Winter Lights record for every
  registered id. An R id gets the same with its step; no extra step.
- **`islandCats`** (Cat Island) is a **new top-level key**, not an id, so it is outside the new-world approval. Proposed: Cat
  Island's first slices save nothing, and the key waits for the owner's yes and its own step.
- Story keepsakes, journal pages, finds, things to wear and the Fossil Gallery are never part of an ids step.

## 5. Names that clash

No two designs claim the same area id, story record or switch. These shown names clash. The new names are **proposals**; the design
docs are not edited here, so the builder of each world takes the name from this table once the owner agrees.

| Clash | Who keeps it | Proposed new name | Why |
|---|---|---|---|
| **Saffron** leads both Silverleaf and Tumbleford | Silverleaf (the harbour cat) | Tumbleford's lead: **Buttermilk** | a cream cat who keeps the milk bar; not used in `src/`, `docs/`, `features/` or `test/` |
| **Wisp** is Skyreach's cloud, the Night Museum's moth, and a Moor cat name prefix (`CLAN_CAT_PREFIXES`) | the Moor cats (shipped) | Skyreach's cloud: **Billow**. The moth: **Powder** | a billow is what a cloud does when she gets her puff back (the word appears only inside `src/render/clouds.js` code); a pale moth leaves powder, and the name is unused |
| **Kettle** Basin and **Kettle** Quay: a geyser field and a harbour | Kettle Basin (its vents boil like kettles) | Kettle Quay becomes **Teaglass Quay**, id `teaglass` | keeps the harbour's tea theme, and the name is unused. Its id is not registered yet, so it costs nothing to change |
| **Redwood Hollow** beside Harvest Hollow | Harvest Hollow (built) | shown name **Fogwood**, id stays `redwood` | the design's own suggestion (`redwood-fog` D2): says "foggy wood", unused elsewhere |

Other things to watch when building:

- `canal` is the Docks' water id, and `endStyle` in `src/world/waterends.js` draws a sluice gate for any water called that. Venice
  and Canal Lock must not call their water `canal` unless they want the gate.
- `hollow` is also a teleport gate's look (`src/teleport.js`), `lake` a water id in several places: different tables, no breakage.
- Keepsake names sit close to shipped ids: Carnival masks and `masquerademask`; Acorn Patch and `acorncap`, `acornsatchel`;
  glow-jar, Firefly Patch and `fireflylantern`. None is an id yet; choose ids that cannot be confused.

## 6. Open questions for the owner

1. **Step R:** which R worlds will be built, so their ids can be registered together, `stillwater` among them?
2. **The new names** in section 5: yes or no, each.
3. **Aurora Ice Bay** is built as its own dev world. Should it go on the map as a wing of Snowville (no save step) or as its own place?
4. **Red rock:** one world `redrock` in two zones (row 33), or `arches` and `shadowflats` apart?
5. **Collections and keepsakes:** does the save approval also cover Bonebrook's Fossil Gallery and the new things to wear or keep?
6. **`islandCats`:** is a new top-level save key wanted at all?
