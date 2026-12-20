# Review: the Sunset Savanna and Granite Valley slices (shared registry files, flags, budgets, save)

Lane E1 code review, 2026-12-18, read only. Checked against `origin/main` c5495ea0d (it already holds Savanna slices 1 to 3 and Granite slices 1 to 3).

**Difference from the brief:** all three pull requests (#1589, #1626, #1622) are already **merged**, so a merge-order dry run (`git merge-tree`)
cannot be made: nothing is left to merge, and the shared files (`features/worlds.json`, `area-budgets.json`, `scripts/buildjson.mjs`, `test/worldmanifest.test.js`)
landed through the merge train with no conflict left on `main`. This review reads the merged result.

## Findings

| # | PR | Where | What is wrong | What a player sees | Severity | Status |
|---|---|---|---|---|---|---|
| 1 | #1626 | `src/world/savannalife.js:52,111` | `dot(sp)` builds a new `THREE.Color` for every far-away animal on every frame (60 animals in all), and the same line makes two array literals per far animal (`farPos.set([...])`, `farCol.set([...])`). `update` also makes the `nearOf` and `midOf` arrays each frame, calls `H.poseAt` twice per animal, and uses `rank.splice` and `rank.includes`. | Nothing yet. A small stutter from garbage collection is possible on the oldest iPad when the herds are far away. Only behind `?savanna=1`. | low | open |
| 2 | #1622 | `src/world/granitelive.js:80-93,108-120`, `src/world/graniteliveplan.js:166` | `applyGadgets` runs each frame and `pitcherShow` returns a fresh array of cone arrays every call, even when no gag plays. `pick()` makes an `out` array and closures each time the prompt is asked for. | Nothing yet. A small steady allocation in the Granite walk, only behind `?granite=1`. | low | open |
| 3 | #1622 | `features/editions.json` (`world-granite`) | The line has no `"area":"granite"`, while `world-savanna` has `"area":"savanna"`. The manifest test passes, so nothing enforces it; the two worlds are described differently. | Nothing. | info | open |
| 4 | #1626, #1622 | `scripts/buildjson.mjs` (jobs ceiling 14.5 kB) | Granite's jobs chunk is 12.8 kB and Savanna's 10.3 kB gzipped, so Granite has 1.7 kB left. Granite's story chunk is 20.5 kB of 30. Not a failure; a watch item for the next slice. | Nothing. | info | open |

No blocker. Nothing was found that changes what a child sees or saves.

## Per PR

- **#1589 Savanna slice 1 (merged):** safe to merge on green: yes (already merged). It added the place, the `?savanna` switch (`src/savannaflag.js`, `src/devworlds.js`), the editions line and the budget row. It does not touch `SAVE_FORMAT`.
- **#1626 Savanna slice 2 (merged):** safe to merge on green: yes. Reduced motion holds the herd clock at `STILL_T`, so nothing moves. Findings 1 and 4 are not blockers.
- **#1622 Granite slice 2 (merged):** safe to merge on green: yes. Reduced motion holds the glow, mist, streaks, drone, raft bob and the gadgets' auto-play. Findings 2 to 4 are not blockers.

## Suggested merge order

Moot, since all are merged. Had they been open: #1589 first (it makes the flag file and the shared areas lines), then #1622 and #1626 in either order. Their shared
files are generated lists (`features/*.json`, the `STAGED_AREAS` rows in `scripts/buildjson.mjs`, the `KNOWN_GAPS` list in `test/worldmanifest.test.js`). They conflict by position, not by meaning: keep both rows, sorted by id.

## Checked, nothing found

- **Switches:** both worlds are behind their own switch (`?savanna=1`, `?granite=1`, `src/devworlds.js:9,11`; `savannaOn()` is true only on an explicit `=1`). Each has its `features/editions.json` line (status `flag` on every edition, swift `missing`) and a `features/worlds.json` row with `map`, `gate` and `flag` all null. Neither has a catalogue row. Both are solo places in `src/coop/table.js`.
- **Walks key:** both rows carry `walksKey` and `storyRecord`. Both ids were reserved by an earlier save step (format 17 for granite, "the ladder's remaining place ids"), so neither PR added one.
- **Save:** `SAVE_FORMAT` is 17. `src/saveformat.js` and `test/fixtures/save-keys.json` were last changed by the format-17 commits; the file lists of #1626 and #1622 contain neither.
- **Budgets:** `test/budget.test.js`, `test/worldmanifest.test.js`, both contract tests and `test/gorgelife.test.js` run on current `main`: 5 files, 322 tests, all passed. `area-budgets.json` rows: savanna 51 meshes / 8 casters / 33,700 triangles, granite 27 / 3 / 20,800, each with its measured note (+12%).
- **Build and size:** `npm run build` passed. `npm run headroom`: start-up 621.0 kB of 720 (99.0 left); neither world is among the TIGHT rows. `AREA_GZIP_CEILING_KB` is 110; both worlds are `STAGED_AREAS` rows (stage ceiling 65, total 150) and their chunks are far under.
- **Generator seams:** the loader and entry lines (`src/world/areas.js`), the switch, the `STAGED_AREAS` rows, the solo rows, the holiday-spot strings and the contract tests all have the generator's shape. No hand edit around them was found.
- **Reduced motion:** both lives take `reducedMotion` and hold still (see above).
- **Conflict markers:** none in the files read.
- `npm run test:quick` on this docs-only branch: 1256 files, 25,164 tests, all passed. `scripts/balanced-run.sh` needed an approval nobody could give, so the runs were local.

## Suggested fix jobs

- savanna-life-allocs | `src/world/savannalife.js`, `test/savanna.contract.test.js` | the far-dot colours are cached once per species, the per-frame arrays are reused (typed arrays filled by index), `poseAt` is called once per animal and its result reused; counts and triangle figures in the contract test are unchanged.
- granite-life-allocs | `src/world/granitelive.js`, `src/world/graniteliveplan.js` | `pitcherShow` fills a reused array (or the gadgets update only while a show runs), `pick()` reuses its candidate list; the Granite contract test still passes.
- granite-editions-area | `features/editions.json` | the `world-granite` line gets `"area":"granite"` like `world-savanna`; `test/editions.test.js` and the manifest test stay green.
