# The new worlds' build ladder: save steps, ids, switches and sizes (design only, 2026-12-09)

One page so that two worlds built at the same time do not collide. Docs only. The order is the owner's lane plan for new worlds
(2026-12-09): Hollow; then Bonebrook and Lake+Fen dusk; then Venice stop 1; then six more; two at a time once Hollow's generator
has merged. "Not stated" means the design does not say; nothing here is filled in for it.

**Sources.** Worlds 1 to 3: `docs/research/2026-12-08-great-outdoors-stories-jobs.md`, `…-great-outdoors-adversarial-review.md`,
`…-world-pack-ideas.md`. World 4: `docs/research/2026-12-08-world-landmarks-pack.md` section 8. Worlds 5 to 10:
`docs/superpowers/specs/` (`2026-12-08-aurora-bay-design.md`, `2026-12-09-skyreach-design.md`, `…-sunset-savanna-design.md`,
`…-dune-oasis-design.md`, `…-great-wall-design.md`, `…-andean-terraces-design.md`). State read on `main` at `adf1aa7c6`:
`SAVE_FORMAT` is **10** (`src/saveformat.js`); PR #560 (Hollow, slice 1, and `scripts/newworld.mjs`) is open.

## 1. Ids, save step and switch

"Next free" means: whatever `SAVE_FORMAT` on `main` is when that PR merges, plus one (rule 3). No number is reserved.

| # | World | Area id | Story record | New catalogue ids (besides the area id) | Save step | Switch | `features/editions.json` line |
|---|---|---|---|---|---|---|---|
| 1 | Harvest Hollow | `hollow` | `hollow` | Acorn Patch, Acorn Shelf (names only, no ids) | slice 1: none. Story and map: next free | `?hollow` (built in #560) | `world-hollow` (in #560) |
| 2 | Bonebrook Valley | not stated (record is `bonebrook`) | `bonebrook` | Bone Patch; a Fossil Gallery collection (key not stated) | next free; the gallery is a further save shape | not stated | not stated |
| 3 | Lake with the Fen at dusk | not stated (records `lake`, `fen`) | `lake`; `fen` only if the Fen stays a separate place | Story Blanket, Camper's Cap, camper badge, Firefly Patch, glow-jar (names only) | next free | not stated | not stated |
| 4 | Venice stop 1 | not stated | `canal` | Glass Bell, bell-ribbon, Carnival masks (names only) | next free | not stated | not stated |
| 5 | Aurora Ice Bay | **none**: a wing of `snowville` (design's option B) | none | none | **none** | `?bay` | `snowville-bay` |
| 6 | Skyreach (prototype) | `skyreach`, no catalogue row | none | none | **none** (a real world later: next free) | `?skyreach` | `place-skyreach` |
| 7 | Sunset Savanna | `savanna` | not stated (walk-scoped; one only if progress is saved) | none | slices behind the switch: none. Map: next free | `?savanna` | `place-savanna` |
| 8 | Dune Oasis | `dunes` | none planned | none planned | next free, in slice 1 | `?dunes` | `place-dunes` |
| 9 | Great Wall ridge | `greatwall` | none in the slices | none | flagged slices: **none**. Real world: next free | `?greatwall` | `place-greatwall` |
| 10 | Andean Terraces | `terraces` | "possibly", not named | none | developer-only: none. Map: next free | `?terraces` | `place-terraces` |

Ids and records for worlds 2 to 4 come from research notes, not build-ready designs. Each needs its area id, switch and editions
line settled before its seam PR.

## 2. Shared files and budgets

**Seam set** (what the generator in #560 edits for every world, so what two builds will fight over): `src/world/areas.js`,
`src/devworlds.js` (new in #560), `scripts/buildjson.mjs` (`STAGED_AREAS`), `features/worlds.json`, `features/editions.json`,
`src/coop/table.js`, `src/world/holidayspots.js`, `test/worldmanifest.test.js` (`KNOWN_GAPS`), `test/gorgelife.test.js`,
`test/holidaylightsdecor.test.js`, `test/worldwalk.thumbs.test.js`.

**Map set** (when a world goes on the map): `src/progcatalogue.js`, `src/progsanitize.js` (`walks`), `src/regions.js`,
`src/worldmap.js`, `src/ui/territorymap.js`, `src/edition.js`, `src/clanwords.js` and `src/offclanwords.js`, `public/places/`,
`src/saveformat.js`, `test/fixtures/save-keys.json`, `docs/save-format.md`, `test/coopseam.test.js`.
**Story set:** `src/placestory/save.js`, `src/placestory/list.js`. **Job set:** `src/jobs/jobflag.js`,
`src/jobs/places/registry.js`, and `src/jobs/needstwo.js` for a two-cat moment.

Sizes are the designs' estimates except where marked measured. Defaults: 110 kB gz per area; a staged world 65 per stage, 150 in all.

| # | World | Shared files beyond the sets above (likely conflicts) | Lazy chunks | Place size and triangles |
|---|---|---|---|---|
| 1 | Hollow | `src/game/walk.js` (once, in #560) | measured in #560: 9.5 + 1.5 kB, staged | 60 x 60 m; triangles not stated |
| 2 | Bonebrook | needs-two (push, gate); den files for the gallery (not named) | 2 chunks (world, bones stage); kB not stated | size not stated; about 45k |
| 3 | Lake+Fen | needs-two; a punt ride (as `src/placestory/docks/punt.js`); a dusk light | not stated | not stated |
| 4 | Venice | needs-two; moving boats and a water-level change (files not named) | not stated | size not stated; "near the Docks' row", measure first |
| 5 | Aurora | `src/world/pathride.js` (`SPECS.slide`), `src/cat/animator.js` (pose hook), Snowville's stages | new stage `snowvillebay`, about 14 kB; Snowville is 124.9 of 150 kB (measured) | 60 m slide; about 1,100, inside Snowville's row |
| 6 | Skyreach | `src/player.js` (pitch cap), `src/bootprefetch.js`, `src/game/walk.js` unless the dev-switch list is used | about 11 kB, not staged | 70 x 40 m; about 2,500; 6 meshes |
| 7 | Savanna | `src/errands/stalk.js` or `src/critters.js` (butterfly); a new `src/jobs/places/` file | 60 to 80 kB; stages if over 90 | 110 x 110 m; about 45,000; about 90 meshes, 40 casters |
| 8 | Dune Oasis | `src/world/pathride.js` (`SPECS.board`) | 40 to 55 kB, area and three stages | 96 x 84 m; under 20,000; 6 meshes, 2 casters |
| 9 | Great Wall | `src/player.js` (the same cap as Skyreach), needs-two (gate), `src/bootprefetch.js` | about 13 kB, not staged | 96 x 28 m; 17,000 to 19,000; 12 meshes, 4 casters |
| 10 | Terraces | `src/jobs/movers.js` (the herd chain), needs-two | 60 to 75 kB, staged | 80 x 72 m; about 28,000; 8 meshes, 3 casters |

**Map-wide limits, measured on this checkout:** the walk-around map chunk is **32.3 of 34 kB** (`WALKMAP_GZIP_CEILING_KB`), so
**1.7 kB is left for every new map circle and the open map follow-ups together**; the board style is 7.7 of 12 kB; map card
pictures are about 160 of 400 kB; start-up is 622.9 kB (recorded 625.93, ceiling 720). No design gives map circle coordinates
(`LAYOUT` in `src/worldmap.js`). Regions: Savanna `wild`, Terraces `other`, Dune `wild` or `shore` (owner picks), others not stated.

## 3. Rules that keep two builds apart

1. **Seam first, one at a time.** A world's first PR is only its generator run (seam set plus its stubs). Merge it before the next
   world's seam PR opens, or rerun the generator on the new `main`. Both runs write at the same places in the same files.
2. **Then stay in your own files.** After its seam, a world's layout, life and story slices work in `src/world/<id>*`,
   `src/jobs/places/<id>*`, `src/placestory/<id>/` and its own tests, so two worlds can run side by side.
3. **The save step belongs to whoever merges first.** Only one save-format PR sits in the merge queue at a time. Right before
   merging: merge `origin/main`, set `SAVE_FORMAT` to `main`'s plus one, add that entry to `test/fixtures/save-keys.json` (the
   previous one byte for byte plus any new top-level key), add the line to `docs/save-format.md`. **Git will not catch a double
   claim:** two PRs making the same `10` to `11` edit merge cleanly in `src/saveformat.js` and in the fixture, and
   `test/saveformat.test.js` only checks top-level keys, so a new area id or `walks` key passes either way. Only the log in
   `docs/save-format.md` may conflict, so treat a conflict there as a renumber. Tests say
   `toBeGreaterThanOrEqual(N)`, never `toBe(N)`.
4. **One map PR at a time**, with the world map chunk's size in its body.
5. **One switch per world, named for its id** (Aurora's `?bay` is a wing's). Dev-switch worlds use `src/devworlds.js`; do not also
   add a per-world flag file until the world goes on the map and needs `areaShown`.
6. **Prefix shared-table keys with the world:** job ids (`greatwall-…`), `SPECS` rows, ride ids, catalogue ids.
7. **Add your own budget row** (`test/fixtures/area-budgets.json`, `STAGED_AREAS`); never raise another place's to make room.

## 4. Clashes found

No two designs claim the same area id, story record or switch, and no proposed switch is taken by an existing one. These do clash:

| Clash | What to do |
|---|---|
| **Format 10 is taken** (Snowville). Open PR #584 (den packs) also says 10 and now conflicts; the holiday calendar plan (open PR #691) schedules a holiday step as "format 10"; the Terraces design says the current format is 8 | each takes the next free number (rule 3) |
| The generator makes `?<id>`, an editions id `world-<id>` and budget `staged`; designs 6 to 10 draft their own flag file and `place-<id>`, and some say not staged | owner of the seam PR follows rule 5; edit the generated budget and editions line where the design differs |
| Skyreach and the Great Wall both need a lower camera pitch cap in `src/player.js` (`PITCH_MAX`) | decide once; Skyreach builds it, the Wall reuses it |
| Aurora and Dune Oasis both add a row to `SPECS` in `src/world/pathride.js`; Dune's is called `board`, a word the game already uses for the Board edition and a map style | call it `duneboard`; they are not scheduled side by side |
| Great Wall, Terraces, the Great Outdoors worlds and Venice all add to the hand table of two-cat moments in `src/jobs/needstwo.js` | append only; rebase the later one |
| **`Wisp`** (Skyreach's cloud, "name is free") is already a Moor cat's name prefix in both word sets (`CLAN_CAT_PREFIXES`) | pick another name or accept it before slice 3 |
| `canal` is the Docks' water id, and `endStyle` in `src/world/waterends.js` draws a sluice gate for any water called that | Venice must not call its water `canal` unless it wants the gate; `canal` as a story record is fine |
| `hollow` is also a teleport gate's look (`src/teleport.js`), `lake` a water id in several places | different tables, no breakage; noted for searches |
| Keepsake names sit close to shipped ids: Carnival masks and `masquerademask`; Acorn Patch and `acorncap`, `acornsatchel`; glow-jar, Firefly Patch and `fireflylantern` | none is an id yet; choose ids that cannot be confused |

Several designs say their save key "waits for the owner". The lane plan of 2026-12-09 approves a new world's area id, story record
and save keys in principle (one step per PR; HQ reviews and merges), which answers that for `walks` keys and records.

## 5. Open questions for the owner

1. **Aurora Ice Bay:** a wing of Snowville (the design's recommendation, no save step) or its own place on the ladder?
2. **Lake and Fen:** one place (the review's shape, one record `lake`) or two (`lake` and `fen`)?
3. **Venice:** what is the place's id and switch? The design gives only the story record `canal`.
4. **Collections and keepsakes:** does the save approval also cover Bonebrook's Fossil Gallery and the new things to wear or keep?
5. **Save steps:** one per world, or the Great Outdoors records together in one step (their research suggests together)?
6. **World map room:** with 1.7 kB left, may a builder raise the map chunk's ceiling, or must the map be slimmed first?
