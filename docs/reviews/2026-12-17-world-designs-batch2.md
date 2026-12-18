# Review: the second batch of world designs against the build ladder (2026-12-17)

Job `review-world-designs-batch2-1217` (lane E7, docs only). The first review (`docs/reviews/2026-12-10-world-designs-ladder.md`, "the first
review") read about 36 designs. This one reads the **17 designs written on 2026-12-10 that it never saw as a set** (they are the "briefs with no
design yet" it lists, plus a few it only saw as branches), against `docs/superpowers/specs/2026-12-09-world-build-ladder-design.md` ("the
ladder"), `scripts/newworld.mjs`, `features/worlds.json`, `docs/new-world.md` and `src/devworlds.js`. Nothing under `src/`, `test/`,
`features/`, `scripts/` or `supabase/` was changed, and the designs themselves are untouched.

**State read:** `SAVE_FORMAT` is **17** (`src/saveformat.js:10`). `src/reservedplaces.js:5-9` registers `hollow bonebrook lakefen` (13), twenty
more ids (14: `lake fen venice canal skyreach savanna dunes greatwall terraces paris clockbend canyon hillpath polder fjord sunreed windisle`),
and `redrock granite` (17). **None of the 17 ids below is registered.** `src/devworlds.js` holds five switches (`hollow lakefen aurora venice
bonebrook`); `features/worlds.json` holds 30 ids (`aurora bonebrook crystal den docks fair farm garden gorge greenhouse hollow house jungle
lakefen lighthouse market moon moor neighborhood park pines playroom reef river roofs seaside skyreach snowville treehouse upstairs venice
woods`). The generator accepts ids matching `^[a-z]{3,20}$` (`scripts/newworld.mjs:34`). Many designs quote older state (save format 8, 10 or
12, "the generator is not on `main`"): that text is stale, not wrong in intent (see section 2, row 3).
The world map chunk was **not re-measured** here; the ladder (section 2) gives 27.8 of 34 kB (`WALKMAP_GZIP_CEILING_KB`,
`scripts/buildjson.mjs:239`) and the designs of 2026-12-10 measured 33.9. It needs a fresh `npm run build` before any map slice.

Cells: "ns" = the design does not say. Sizes and counts are the designs' own estimates. Format: *walkable box; meshes/casters/triangles;
lazy kB gz*.

## 1. One row per design

"Fits" = follows the ladder's rules (`world-<id>` editions line, one dev switch in `src/devworlds.js`, no `walks` key before the map slice,
prefixed shared names, one save step with a registered id) and the generator. **Y** fits, **P** partly (what is off is in the note), **N**
does not. The reason for each verdict has a design line or section.

| Design | id | switch | map spot | size claim | save keys | Fits | Note |
|---|---|---|---|---|---|---|---|
| Cenote Pueblo (`cenote-pueblo`) | `cenote` (`:298`) | `?cenote=1` | `STREET_PLACES` or `GATE_PLACES`, region `other` (`:312-314`) | 90x100 m; 18 / 7 / 42,000 (`:258`); 35-50 kB (`:348`) | none in slices 1-2 (`:336`); slice 3 `walks.cenote` + story record | Y | Matches ladder row 18 and rules 3 and 5. Stale: says the generator is "not on `main`" (`:298-299`). Needs a native reader first (verdict, `:18`). "Two hands on the bell" (`cenote-bell`, `:224`) may be a new needs-two kind (ladder rule 9) |
| Kettle Basin (`geyser-basin`) | `kettle` (`:108`) | `?kettle=1` | none; region "to decide" (D5, `:155`) | 96x84 m; ~20,000 tri, 6 meshes, 1 caster (§7); 35-45 kB (`:104`) | **`walks.kettle` in slice 1** (`:110`) | P | Breaks ladder rule 3 ("no world adds a `walks` key in slice 1"), and drafts a flag file `src/kettleflag.js` and `place-kettle` (`:108-114`) where rule 5 says `world-kettle` and the dev switch. Asks for one extra draw (the plume, D4). Verdict `:135`: build with changes, late |
| Silverleaf (`greece`) | `silverleaf` (`:5`) | `?silverleaf` | `GATE_PLACES`, `gate:"tele"`, region `other` (`:214-220`, `:227`) | 92x80 m (`:23`); 60 / 14 / 37,000; ~24 kB (`:201`) | slice 3 `walks.silverleaf`, record, `winter2026.silverleaf` (`:243-253`) | P | Verdict (`:7`): a *later World Tour stop after Venice*, which the tour rule `gate:"tele"` only stands in for. Lead cat **Saffron** clashes with Tumbleford (`:24`). New "thread" verb, unproven (D1, `:298`) |
| Kettle Quay (`istanbul-cats`) | `kettlequay` (`:179`); ladder renames to `teaglass` | `?kettlequay=1` | ns (S3 and the map, `:181`) | 96x84 m (`:30`); **160 / 70 / 60,000** (`:169`); 14-20 kB (`:171`) | S1-S2 none; S3 `walks.kettlequay`, "next free" (`:181`) | P | Flag module copying `snowvilleflag.js` and an `areaShown` line (`:183`), where rule 5 says dev switch. Mesh count is the highest of the batch and above Docks. Cultural read first (D1, `:5`). Asks the ladder for a row (`:186`); the ladder has it as row 26 (`teaglass`), not `kettlequay` |
| Marrakech Souk (`marrakech-souk`) | `souk` (`:183`) | `?souk=1` | none yet; release `urban`, gate from the Market Square (D5) | **40x56 m** (`:61`); 30 / 6 / 46,000 (`:169`); 30-45 kB staged (`:172-173`) | slices 1-2 none; slice 3 `walks.souk` + record `souk` (`:184`) | P | Id and switch are right for rule 5 and free. **The ladder has no row for it** (no `souk` anywhere in the ladder). Its own §0 says a fourth market is "a lot of market" and "say no" if the Night Market and floating market are both built. Notes the map chunk has no room (`:174-175`) |
| Night Market (`night-market`) | `nightmarket` | `?nightmarket=1` | `STREET_PLACES`, region `urban`, lane from the Market | 72x60 m (`:81`); 22 / 8 / 46,000 (`:236`); 35-50 kB (`:247`) | slice 3 `walks.nightmarket` + record, "the owner's yes" (D2, `:265`) | Y | Ladder row 30; generator-shaped, no flag file. Verdict `:14`: small, always evening, not first. Overlaps Market night look (`marketnight.js`, `:24`) and the Souk |
| The Steppe (`steppe`) | `steppe` (`:267`) | `?steppe=1` | `TOWN_PLACES`, region `wild`, gateway at the Moor (`:279-281`) | **300-400 x 180-240 m** (`:83`); 30 / 14 / 20,000 (`:250`); 30-45 kB (`:260`) | **slice 4** `walks.steppe` + record, "not yet approved" (`:28`) | P | Region `wild` is the Clan lands (`src/regions.js`; ladder section 1 note), so this should be `other`. Its own save step (slice 4), where the ladder (section 4) folds it into step R. A box 3-4 times the Moor needs a frame-time reading first (verdict `:33`) |
| Tumbleford (`western`) | `tumbleford` (`:5`) | `?tumbleford` | `GATE_PLACES`, `gate:"tele"`, region `other` (`:197-210`) | 90x78 m (`:24`); about 29 kB (`:184`) | slice 3 `walks.tumbleford`, record; says `SAVE_FORMAT` is 10 (`:232`) | P | World Tour stop (verdict `:7-9`), same stand-in as Silverleaf. Lead **Saffron** (`:5`), pony row `SPECS.pony` unprefixed (ladder rule 6 renames it `tumblefordpony`). Stale format number |
| Hazel Halt (`railway-halt`) | `halt` (`:113`) | `?halt=1` | none; region `suburban` at release (`:119`) | 80x48 m; ~60 meshes / 20,000 tri (`:16`); 30-45 kB, not staged (`:61`) | none of its own; joins the shared step (`:142`) | P | Fits rules 3 and 5 except it drafts `place-halt` with `budget:"area"` (`:114-119`), where the generator writes `world-halt` and a staged row. **Waits for the ride kit's first slice** (verdict `:5-7`, `:146`), which is a design only. Lowest replay (`:19`) |
| Tidepool Cove (`tidepool-cove`) | `tidepool` (`:148`) | `?tidepool` | circle at (1700, 545), road from the Lighthouse (`:154-156`), region `shore` | 56x44 m (`:36`); 80 / 30 / 40,000 (`:140`); 18-22 kB, not staged (`:141`) | none in slices; map step "next free" (`:160-161`) | Y | The only design that gives `LAYOUT` coordinates and names the generator command and the `world-tidepool` line (`:148-150`). Honest about the editions id. Shares the tide with Mangrove. States its own exit: "do not build" if it looks like Lighthouse Point (`:187`) |
| Mangrove Boardwalk (`mangrove-boardwalk`) | `mangrove` (`:174`) | `?mangrove=1` | ns | 120x72 m (`:72`); ~34 / 13 / 36,000, 35-50 kB (`:195-201`) | slices 1-3 none; slice 4 `mangrove` + record (`:172-176`) | Y | Rule 3 followed to the letter, flat-trace fixtures named safe (`:179`). Verdict `:17`: only after Tidepool is decided, because they share the tide (a shared module, D1-D2). Original verb: the tide chooses the route |
| Lavender Valley (`lavender-valley`) | `lavender` (`:245`) | `?lavender=1` | road from the Farm, region `suburban` (`:247`) | 100x90 m (`:95`); 16 / 7 / 52,000 (`:225`); 35-50 kB (`:237`) | slice 3 `walks.lavender` + record, **"`SAVE_FORMAT` 12 to 13", not approved** (`:254-258`) | P | Stale: format 12 to 13 (it is 17). Save step claimed as its own, where the ladder folds R ids together. Says "after the Polder's rows exist" (`:23`), a ladder world already built to 14 |
| Highland Loch (`scottish-highlands`) | `glen` (`:133`) | `?glen=1` | `GATE_PLACES` or a road from the Moor; region `wild` (`:147`) | 70x74 m (`:51`); ~20,000 tri, ~17 meshes (`:167`); 25-35 kB (`:169`) | slice 3 `walks.glen` + `'glen'`, "next free" (`:151`) | P | Region `wild` is Clan lands (ladder note, row 23 `other`). Builds on Moor + Pines nouns, so a "reuse budget" (verdict `:9-11`); heather and water overlap (`:38`). The ladder's proposed `other` fixes it |
| Redwood Hollow (`redwood-fog`) | `redwood` (`:140`) | `?redwood` | region "not decided", `wild` fits (`:144`, D8 `:173`) | 100x80 m (`:88`); <30,000 tri, 7 / 3 (`:134`); 12-16 kB (`:134`) | slice 3 `walks.redwood` + record `redwood` (`:138-142`) | P | Drafts `place-redwood` (`:143`) rather than `world-redwood`; says `wild` (Clan lands). Shown name "Redwood Hollow" sits beside Harvest Hollow (ladder section 5 renames it Fogwood). Cheapest build in the batch |
| Scent Meadow (`scent-meadow`) | `scentmeadow` (`:143`) | `?scentmeadow=1` | none; region `suburban` | 80x70 m (`:58`); 30-45 kB staged (`:136`) | none in slices 1-2; wants `scentmeadow` added to `RESERVED_PLACE_IDS` (`:158-162`) | Y | Generator command given, with its dry run (`:145-149`). The one design that asks the right question about the save: it names the registered-ids step as the cure. Stale: says PR #1000 is open (it is merged, 14; the id is still not in it, and format 17 added `redrock granite` only) |
| Star Observatory (`star-observatory`) | `observatory` (`:126`) | `?observatory=1` | none; own dev world first, map later (D4) | 72x72 m (`:50`); ~45-55 draws; 30-40 kB, one stage (`:150`) | **none of its own** (`:131-135`) | Y | The only design with no `walks` key and no story record. Table at `:126-133` follows rules 5 and 6 (`observatory-` prefix). Says no `player.js` change. Verdict `:18`: small and not first |
| Stillwater Garden (`temple-garden`) | `stillwater` (`:5`) | `?stillwater=1` | `GATE_PLACES`, region `other` (`:113-116`) | 64x52 m (`:30`); ~36,000 tri (`:12`); 45-60 kB (`:44`) | slice 3 with the shared step | P | **Already merged** as a design (#804) and in the first review; re-read here. Drafts `src/stillwaterflag.js` and `place-stillwater` (`:96-101`), where rule 5 says dev switch. `stillwater` is **not** registered in `reservedplaces.js` (ladder section 4) |

## 2. Clashes and problems

Ids and switches: see section 3 (they do not collide). These are the other problems.

| # | Designs | Where | What goes wrong | Severity |
|---|---|---|---|---|
| 1 | All 17 | `src/reservedplaces.js:5-9`; ladder section 4 | None of the 17 ids is registered, so each needs a save step to go on the map. The ladder's step R is one step "when the owner picks"; `redrock` and `granite` have since gone in as a separate step (format 17), so step R is already being split. Three designs (Lavender `:254`, Cenote `:338`, Tidepool `:160`) still treat the step as their own | high |
| 2 | Kettle Basin (`:110`), Steppe (`:28`, slice 4), Lavender (`:254`) | ladder rule 3 | A `walks` key in slice 1 (Kettle), an own save step (Steppe, Lavender). Rule 3: no slice-1 `walks`, one step for R ids | medium |
| 3 | Western, Lavender, Mangrove, Tidepool, Highland, Cenote, Kettle Quay | format numbers `10` / `12` / `13` in the designs vs 17 on `main` | Stale numbers, and Cenote (`:298`) and Highland say the generator is "not on `main`": it is (`scripts/newworld.mjs`, with `--promote`). A builder following the text by hand would miss `src/devworlds.js` and `src/coop/table.js` | low |
| 4 | Kettle, Kettle Quay, Stillwater, Redwood, Halt | ladder rule 5; `scripts/newworld.mjs` | Five designs draft their own `<id>flag.js` and `place-<id>`, where rule 5 says dev switch plus `world-<id>` until the map; and `budget:"area"` where the generator writes a staged row (`test/worldmanifest.test.js` derives it from `STAGED_AREAS`). A builder must delete or ignore it or the test fails | medium |
| 5 | Marrakech Souk | ladder sections 1 and 2 | **No ladder row** for `souk`. All other 16 have one (as `kettlequay` / `teaglass`, `halt`, `observatory`, ...) | low |
| 6 | Night Market, Marrakech Souk (and the floating market, ladder row 20, PR #971) | Souk `:36-40`, Night Market `:24` | Three market worlds beside the built Market Square and its night look (`marketnight.js`). The Souk's own §0 says "say no" if both others are built. Same shape: lanes, a roof by hops, a quiet side, a lead cat | medium |
| 7 | Tidepool Cove, Mangrove Boardwalk (and Fjord, Venice) | Mangrove `:17`; Tidepool `:187` | Both need a tide module. Mangrove says it must follow Tidepool. Tidepool says do not run beside another water-level world (Venice, Fjord). One shared module or build one only | medium |
| 8 | Redwood Fog, Highland Loch (and the first review's Bamboo Mist) | Redwood `:19`; Highlands `:38` | Misty-green fog worlds; Highland re-uses Moor and Pines heather, lake and stones. Redwood and Highland both put region `wild` (Clan lands) | medium |
| 9 | Silverleaf, Tumbleford (and Wattle, Sunreed, Clockbend, Arches) | Greece `:7`, `:227`; Western `:7-9` | Both are World Tour stops "after Venice's first slice" with `gate:"tele"` and `GATE_PLACES` as a stand-in, and no `LAYOUT` coordinates. Venice slice 1 is built, but the tour rule is still not written | medium |
| 10 | Kettle Quay (160 / 70 / 60,000), Marrakech Souk (30 / 6 / 46,000), Night Market (22 / 8 / 46,000), Mangrove (34 / 13) | `test/fixtures/area-budgets.json`; `docs/VISUAL-PASS.md` section 0 | Not a test failure (new rows), but Kettle Quay's 160 meshes is far above the staged worlds' 6-28 and near Docks. The others are fine. iPad 7 is the risk | low |
| 11 | Cenote, Hazel Halt | ladder rule 9 | Cenote's "two hands on the bell" and the ladder's possible `bell` Moment kind; Halt's ride row (its spec name is not stated). Whoever owns `src/jobs/needstwo.js` must also own these | low |
| 12 | Hazel Halt (and Cat Island, Alpine) | Halt `:5-7`, `:146` | Needs `src/world/ridekit.js`, a design only | medium |
| 13 | Greece, Tumbleford | `Saffron` | Same lead name. The ladder (section 5) proposes **Buttermilk** for Tumbleford | low |

## 3. Ids and switches: collisions

**Between the 17 designs: none.** The 17 ids are `cenote kettle silverleaf kettlequay souk nightmarket steppe tumbleford halt tidepool mangrove
lavender glen redwood scentmeadow observatory stillwater`; all different, and so are the 17 `?switch` names (the same words). All fit
`^[a-z]{3,20}$`. No two designs claim the same story record or `walks` key.

**With `features/worlds.json` (30 ids), `features/editions.json`, `src/devworlds.js` (5 switches) and `src/reservedplaces.js` (25 ids):
none.** `grep -w` of all 17 words (plus `teaglass`) in `src/`, `features/` and `test/fixtures/*.json` finds nothing.

**Near misses (not collisions, but worth knowing):**

- `kettle` and `kettlequay` share a word (Kettle Basin, Kettle Quay). The ladder renames the second to `teaglass` (row 26, section 5); the Kettle Quay design still says `kettlequay` throughout.
- `stillwater` is the only one of the 17 that the ladder says was "meant to be registered" (ladder section 4) and is not (`src/reservedplaces.js:5-9`).
- `redwood` (shown "Redwood Hollow") sits beside the built `hollow` ("Harvest Hollow"); ladder section 5 renames the shown name to Fogwood.
- `scentmeadow`, not `meadow`: the Park already has a point of interest `meadow` (`:143`). `glen`, not `loch`, which is a water id (Highlands `:133`). `tidepool`, not `cove`, which means the Lighthouse's beach in code (`:148`). All three are the designs' own correct choices.
- `halt`, `souk` and `glen` are short but free (`grep` above). `souk` is the only id with no ladder row.
- `Saffron` is a shown cat name on two designs (Greece, Western) and `Wisp` is a Moor name prefix the Observatory avoids (`star-observatory:5`). Those are names, not ids.

## 4. The five cheapest and most original

"Cheap" = fewest meshes and kB, no ride, no new save shape before the map. "Original" = a verb or a look no built place has. The owner decides
the order; this is a recommendation. None can merge a map slice until the map chunk question (first review, clash 1) is answered.

1. **Star Observatory** (`observatory`): the only design with **no save key of its own** (`star-observatory:131-135`); original verb (line the stars up); lazy 30-40 kB, 45-55 draws (`:150`). Say no to the Moor twin only if the Moon's Star Hill already covers it (D1).
2. **Scent Meadow** (`scentmeadow`): 80x70 m, 30-45 kB (`:136`), a new verb (nose along scent trails), generator command ready and dry-run clean (`:145-149`). Add its id to the next save step.
3. **Redwood Fog** (`redwood`, shown Fogwood): the **smallest chunk (12-16 kB, <30,000 tri, 7 meshes** at `redwood-fog:134`); a door found in a tree. Take `world-redwood` and `other`, not `wild`. Do it after one of Bamboo Mist or Hill Path settles the fog look (clash 8).
4. **Kettle Basin** (`kettle`): about 20,000 tri and 6 meshes (`geyser-basin` §7), no ride, boardwalk-safe, a rhythm verb. First drop its slice-1 `walks.kettle` (clash 2) and its flag file (clash 4).
5. **Tidepool Cove** (`tidepool`): 56x44 m, 18-22 kB and not staged (`tidepool-cove:141`), a moving shore no place has, and the one design whose map coordinates are already drafted (`:154-156`). Build before Mangrove (clash 7); keep its own "do not build if it looks like the Lighthouse" test (`:187`).

Next after these: **Cenote Pueblo** (water as the reward; waits for a native reader) and **Night Market** (tight and dark, 46,000 tri). Hold:
**Hazel Halt** (the ride kit), **Mangrove** (after Tidepool), **Silverleaf** and **Tumbleford** (the tour rule), **Marrakech Souk** (a third
market), **Kettle Quay / Teaglass** (160 meshes, cultural read), **Steppe** (frame-time reading first), **Lavender** (after the Polder),
**Highland Loch** (reuse budget; Moor already holds the nouns).

## 5. Suggested fix jobs

- fix job: ladder-row-souk | Add the missing ladder row for `souk` (Marrakech Souk) and the batch's own-step wording (Kettle `walks.kettle`, Steppe slice 4, Lavender 12 to 13) to ladder section 4 so all 17 sit in one step R.
- fix job: batch2-stale-text | Update stale lines in the designs: format 8/10/12/13 to the current number, "generator not on `main`", `place-<id>` and `budget:"area"` to `world-<id>` and the staged row (Kettle, Kettle Quay, Stillwater, Redwood, Halt), `wild` to `other` (Steppe, Highland, Redwood).
- fix job: step-r-register | Owner picks which of the five in section 4 (plus Stillwater) are built, then one save step registers them in `src/reservedplaces.js` together.
- fix job: tide-module | One shared tide module for Tidepool and Mangrove, written by whichever is built first.
