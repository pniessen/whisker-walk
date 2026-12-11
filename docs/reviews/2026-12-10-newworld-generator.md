# New-world generator review, 2026-12-10

The world generator read as a whole, before the next world is built from it: `scripts/newworld.mjs` (from open PR #560), the guard
test (open PR #800, `8308d5ce`) and `--promote` (open PR #853, `2a416050`). None of it is on `main` yet. Line numbers are at those
heads. Report only: nothing was fixed.

**How it was checked.** In a scratch worktree, #853 was merged with `main` (`1a86966d4`, clean) and then with #800 (one conflict, in
`scripts/newworld.mjs`, resolved by taking #800's side and keeping #853's reserved-id filter). On that tree I ran `--promote hollow
--dry`, then real runs of `--promote hollow` and of the generator for `bonebrook` (in the scratch tree only, thrown away afterwards),
and targeted tests on the results. `--promote` was never run in this branch's checkout.

## Findings

Severity: **high** stops the next world or changes what a child's save keeps without anyone deciding it; **medium** a red run or a
wrong result the builder has to work out; **low** rare, or only misleading.

| # | PR | Where | What is wrong | What a builder sees | Severity | Status |
|---|---|---|---|---|---|---|
| 1 | #800 with #853 | #800 `test/worldwalk.thumbs.test.js:11`; #853 `scripts/newworld.mjs:60`, `:74`; `scripts/newworld-promote.mjs:96` | The two PRs disagree. #800 takes `NO_CARD` from "rows with `walksKey` null". #853 gives a reserved dev-switch world `walksKey: id` (`hollow` today). #853 also still edits the hand lists that #800 removes (it was cut from #560, not #800), so they conflict in `scripts/newworld.mjs`. `--promote` then tells the builder to take the id out of a `NO_CARD` list that #800 deleted. | Whichever merges second conflicts. With both resolved, `worldwalk.thumbs` fails twice for `hollow` ("hollow: expected false to be true", "places with no recorded hash"), and the guard test fails too. Reproduced. `bonebrook` and `lakefen` would do the same. | high | Reproduced |
| 2 | #853 | `scripts/newworld-promote.mjs:1-6`, `docs/new-world.md:32`; `src/progsanitize.js:485`, `:552`; `src/progfields.js:118`, `:269`; `src/progcatalogue.js:490-491` | "`--promote` changes nothing in the save" is not true. Several sanitizers keep an area id only when `CATALOG.areas` has it: `area` (today's place), `race.area`, `gifts[].area` and `holidayFinds.<winter>.<id>`. Format 11 reserves only `walks`, `placeStories`, `unlocked.areas` and `jobs.last`. So a promotion widens what the sanitizer accepts, with no format bump, and the format gate does not stop an older format-11 build. | Same save, before the promotion: `area` becomes `neighborhood`, `race.area` null, the gift and the place's Winter Lights thirds are dropped. After: all four are kept. A tab left open, or an iPad not yet refreshed, can drop them and push that to the cloud. `docs/save-format.md` counts a new area id in the catalog as a bump. | high | Reproduced (sanitizer, before and after) |
| 3 | #853 | `test/newworld.test.js:160-162` | The "reserved id keeps its walk count" test generates the real id `bonebrook`, which is the second world on the ladder. | The first run of the generator for Bonebrook turns the generator's own test red: "'bonebrook' is already a world". | medium | Reproduced |
| 4 | #853 | `scripts/newworld-promote.mjs:103`; `test/newworld.test.js`, the `--promote` blocks | The fixture world is placed at the real map spot `100,90`. The test calls `promote()` while the `describe` block is being collected. | Once any real world sits within 168 of `100,90`, the whole of `test/newworld.test.js` fails to load: "--map 100,90: it overlaps 'hollow'". The golden file also has to be rewritten to move the spot. | medium | Reproduced |
| 5 | #853 | `scripts/newworld-promote.mjs:57-59`; `test/worldmap.gates.test.js:89-99` | `--map` is checked only against `LAYOUT` places and the map's edge. The map's own rule for gate places also keeps them clear of the island star and every road. A grid count found about 1 in 8 of the spots `--promote` accepts too close to the star or a road point (for example `329,334` by the star, `709,619` by a road; `--dry` accepts both). | The command accepts the spot; the full suite fails later, or, for a street place that the gate rule does not look at, the circle sits on the star or a road. | medium | From code, with a count over the real layout |
| 6 | #853 | `src/reservedplaces.js:4`; `docs/save-format.md` format 11 | Three ids are reserved for good, but the open ladder design (#751) gives Lake and Fen two story records (`lake`, `fen`), asks the owner "one place or two?", and states no area id for Bonebrook or Lake+Fen. `lakefen` is in no design. Venice's record (`canal`) is not reserved. | If the owner picks two places, or other ids, the reserved ones are dead save keys and the real world needs another save step, which `--promote` refuses to run without. | medium | For HQ or the owner to confirm before #853 merges |
| 7 | #853 | `scripts/newworld.mjs:224-241` | Unknown options are ignored, and only the exact word `--dry` means a dry run. Neither command looks for uncommitted work. | `--promote … --dry-run` (or a mistyped `--dry`) edits ten files for real. On a dirty tree the edits mix with the builder's own, and `git checkout` would lose both. | low | From code |
| 8 | #853, #800 | `docs/new-world.md:11-15`, `:32`; `scripts/newworld.mjs`, the written comments in `areas.js` and `<id>.js` | The doc's list of what the generator edits leaves out `src/coop/table.js` and `src/world/holidayspots.js`. It, and the comments the generator writes, say a dev-switch world has "no walks key": for the three reserved ids the manifest row has one and a `?<id>=1` walk is counted. `--promote` leaves those comments in the finished place. | A builder reads that `?hollow=1` saves nothing, and does not know to look at the coop row or the Winter Lights string. | low | From code |

## What a generated or promoted world still lacks (by design, listed so it is not forgotten)

`--promote` marks the place `on` in every edition in `features/editions.json`, with no way in, picture, story or jobs. `docs/new-world.md`
says to add them in the same pull request, so the promotion must not be merged on its own. Besides the tests that #853's text names,
`test/worldmap.gates.test.js` and `test/yarnspots.test.js` need work too. The gates test has a hand-written walk list: a new gate place makes it fail with "Cannot read properties of undefined
(reading 'r')" until the id is added, and neither command edits it.

**A trial promotion of `hollow`** (spot `100,830`), run on 59 map, place and word test files: 1246 passed, 15 failed in six files
(`worldmap`, `worldmap.gates`, `serieswords`, `serieswords.tutorial`, `worldwalk.thumbs`, `yarnspots`). These are the by-hand follow-ups,
plus finding 1. A full-suite run of that tree was stopped unfinished: the machine was heavily loaded and slow tests were failing
in areas the promotion does not touch.

## Checked, nothing found

- **Save step in #853:** `SAVE_FORMAT` goes 10 to 11 once; entry `"11"` in `save-keys.json` equals `"10"` and no older entry changed; the log line is there. No other open PR that touches these files was seen claiming format 11.
- **`src/progsanitize.js` and `src/jobs/jobsave.js`:** the reserved ids survive a load and a merge; today's place still has to be in the catalog.
- **Dev-switch walk for an id with no walk count:** `recordWalk` only adds when the count is already a number (`src/progrecords.js:41`), so no `NaN`.
- **Run twice:** the generator refuses a world that exists or a file that is there; `--promote` refuses "already a place" (reproduced).
- **Half-written runs:** every edit is computed before the first write; a lost anchor stops with the file's name.
- **CLAUDE.md rows:** a generated world gets its `features/editions.json` line, `features/worlds.json` row, `src/devworlds.js` switch and `STAGED_AREAS` row. No generated or edited file is in the file-size baseline.
- **Player text into HTML:** none. Names and descriptions come from the builder's command line, and quotes and backslashes are refused.
- **`readSource`:** the generated contract test imports the plan module and reads no source. The generator's own tests read files raw on purpose (they compare whole lines).
- **Golden fixtures:** no date, random number, machine path or unstable key order in them. Their one outside dependency is finding 4.
- **Id checks:** an id that is already a `?switch` or a world is refused.
- **Start-up cost:** one generated world added 0.2 kB gzipped (624.1 to 624.3 kB; recorded 625.93, ceiling 720). It passed `typecheck` and `filesize`. #853 itself is +0.2 kB over `main` (623.9 kB).

## Suggested fix jobs

| Job | Files | Done when |
|---|---|---|
| `newworld-merge-800-853` (1) | `scripts/newworld.mjs`, `scripts/newworld-promote.mjs`, `test/worldwalk.thumbs.test.js` | #853 is rebased on #800; no hand-list edits remain; a dev-switch world is left out of the card pictures by `map: null`, not `walksKey: null`; the printed steps name no deleted list; `worldwalk.thumbs` and the guard are green with `hollow` present. |
| `promote-save-areas` (2) | `src/progsanitize.js`, `src/progfields.js`, `src/progcatalogue.js`, `docs/save-format.md`, `test/saveformat.test.js` (a save change: HQ or owner first, inside format 11 while it is unmerged) | The four area-keyed records keep a reserved id through load and merge before it is in the catalog; a test sanitizes one save before and after an in-memory promotion and gets the same four values. Or the doc and the command say a promotion needs a bump, and the command refuses without one. |
| `newworld-test-fake-id` (3) | `test/newworld.test.js` | The reserved-id test adds a made-up id to the reserved list in memory (as `fixtureTree` does); the test is green after `bonebrook` is generated. |
| `promote-fixture-spot` (4) | `scripts/newworld-promote.mjs`, `test/newworld.test.js` | The fixture runs against a `LAYOUT` it controls, or picks a free spot without it showing in the golden file; placing a real world at `100,90` leaves the test green. |
| `promote-map-rule` (5) | `scripts/newworld-promote.mjs`, `test/newworld.test.js` | `--map` on the island star or a road is refused with the name of what it hits, by the same distances as `test/worldmap.gates.test.js`. |
| `reserved-ids-confirm` (6) | `src/reservedplaces.js`, `docs/save-format.md`, the ladder design (#751) | HQ or the owner has confirmed the three ids against the ladder before #853 merges, and the design states each world's area id. |
| `newworld-args` (7) | `scripts/newworld.mjs`, `test/newworld.test.js` | An unknown option stops with the usage text and writes nothing; a run that would write to files with uncommitted changes says so and stops (or needs `--force`). |
| `newworld-docs` (8) | `docs/new-world.md`, `scripts/newworld.mjs` | The doc lists every file the generator edits and says what a reserved id changes; the written comments do not say "no walks key" for one. |
