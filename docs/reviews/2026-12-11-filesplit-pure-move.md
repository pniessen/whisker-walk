# Review: the open file-size pull requests really are pure moves (2026-12-11)

Read-only review. Twelve open "File size" pull requests, each promising "a pure move, nothing drawn changes", and no picture
is taken for them. Result: **all twelve are pure moves. No look change is hidden in any of them.** Two small things are worth
a follow-up (below); neither changes what is drawn today.

## How it was checked

1. **Bodies.** For each PR, `git diff -U0 --ignore-all-space` of `src/` against its merge base, then every added line was
   matched against the removed lines (whitespace collapsed, as a multiset). What is left over is the "changed lines outside
   imports" column: comments, `export` keywords, import lists, and the few lines named in the verdict. Counts in the
   "moved lines" column are the added and removed line totals of that diff (they differ by the new file headers and imports).
2. **Draw order.** The moved function bodies are identical, so the order of `Math.random()` / `mulberry32(seedFromCode(..))`
   calls inside them is identical. The call sites stayed in the same files in the same order. No module-level random call
   moved (the Gorge's seeded streams are all inside functions).
3. **Cycles and size.** `npm run cycles` and `npm run filesize` were run on every PR branch: no new import cycle, no new file over 800 lines
   (filesize only reports "a baselined file shrank", which the merge queue re-records).
4. **Source-reading tests.** Test diffs touched by the PRs only widen the file lists (fair, trials.ordinary, greenhouse, house); none was
   loosened. The affected tests and `npm run lint` were run on every branch.
5. **Triangle numbers.** The contract tests pin the triangle counts, and no PR edits a pin, so a green contract test means the numbers equal main's.
   (#1325 adds a new test pinning a hash of the brick painter's canvas operations, taken before the move.)

All twelve PRs show green CI (12 checks each). Only #1322 is not mergeable: it conflicts with main now.

## Table

| PR | files | moved lines | changed lines outside imports | draw order same? | triangle numbers same? | verdict "pure move: yes / no, because" |
|---|---|---|---|---|---|---|
| #1325 | textures.js -> texturepaint.js | 608 / 603 | 0 (only `export` added to 9 painters and `INK`) | yes (painters take `rand` as before) | n/a (canvas); new hash test passes | yes |
| #1322 | market.js -> marketstalls.js | 605 / 589 | 0 (`export` keywords; market.js keeps its own `_q`, `_s` scratch vectors, used right away) | yes | yes (market contract + market tests: 69 pass) | yes (but the PR conflicts with main: rebase) |
| #1321 | fairrides.js -> fairridescoaster.js, fairridepaint.js | 296 / 289 | 0 (`PAINT`, `ring` exported from the new paint file) | yes | yes (fair contract + fair tests: 172 pass) | yes |
| #1316 | camp.js -> camprock.js, campbake.js | 526 / 514 | 2 (see finding 1): `WOODS_LOOK.rock` / `.nest.moss` became two constants with the same values | yes | yes (camp + gorge contract: 86 pass) | yes |
| #1315 | gorge.js -> gorgecaves.js | 289 / 261 | 0 (`export` keywords; the `bareGround` cache moved with its only users) | yes (all seeds are inside functions) | yes (gorge + camp contract: 86 pass) | yes |
| #1302 | builder.js -> builderbarge.js | 209 / 195 | 1 (see finding 2): `barge` is now `makeBarge({ box, surfBox, mat })` | yes | yes (builder, docks, venice: 183 pass) | yes |
| #1344 | docksdressing.js -> docksskyline.js, docksdressingkit.js | 393 / 386 | 0 (`export`; `{ roughness... } = {}` typed `any` -> a typed shape) | yes | yes (docks contract: 33 pass) | yes |
| #1342 | greenhouseliving.js -> greenhousecurves.js | 579 / 571 | 0 (`export`; the old names are re-exported) | yes (the curves are pure) | yes (greenhouse contract: 300 pass) | yes |
| #1345 | reach.js -> reacharm.js | 289 / 281 | 3 names (see finding 3): module `let`s `PERSON`, `HAND_K`, `LEAN` became `ARM.person`, `ARM.handK`, `ARM.lean` | yes | n/a (arm maths); people.reach: 29 pass | yes |
| #1352 | roofs.js -> roofsstreet.js, roofskit.js | 917 / 893 | 4 (see finding 4): `drawStreet` gets `NORTH` and `drawTown` gets the horizon colour as arguments | yes | yes (roofs contract + trials.ordinary: 73 pass) | yes |
| #1355 | houseparts.js -> housefurniture.js, housefindparts.js, housepiece.js | 938 / 908 | 2 (`new Kit()` -> `partsKit()`, which returns `new Kit()`; two `any[][]` casts typed) | yes | yes (house contract + house + houseguards: 293 pass) | yes |
| #1346 | waterdress.js -> waterdressbank.js | 322 / 302 | 0 (`export` keywords; names re-exported) | yes | n/a (water); waterdress, lakefen, seaside contract: 52 pass | yes |

## Checked, nothing found

- No function body differs between old and new place, apart from the lines named above (all twelve diffs read line by line).
- No import cycle added (`npm run cycles`: 7 groups, 22 files, the same on all twelve branches).
- No new file over 800 lines. The only new `scripts/` entry is #1315's `src/world/gorgecaves.js: 1` in `any-baseline.json`, for the new file's own `any` (allowed; no existing entry was raised).
- No seeded generator or `Math.random` call moved to a different place in the call order; no module-level random call exists in any moved block.
- Tests that read source as text: the lists in `fair.test.js`, `trials.ordinary.test.js`, `greenhouse.contract.test.js` grew to include the new files, so the scans still cover the moved code; nothing was weakened.
- `GH_STORY_SALT` (greenhousecurves.js), `BLOCK` (roofs.js) and `_q`/`_s` (market.js) are all still defined where they are used.
- No leftover `PERSON`, `HAND_K` or `LEAN` in `src/people/` after #1345.

## Findings (none changes the look today)

1. **#1316 copies two colours.** `camprock.js` has `WOODS_ROCK = 0x8a8a80` and `WOODS_MOSS = 0x6f8f3a`, the values of `WOODS_LOOK.rock` and
   `WOODS_LOOK.nest.moss` in camp.js (it cannot import camp.js without a cycle). Equal today; if the Woods camp is retuned in
   camp.js only, a rock drawn without its own colours would silently stay the old colour.
2. **#1302 turns `barge` from a hoisted function into a `const`** bound at line ~2321 of builder.js. Nothing in builder.js calls it earlier, and
   no cycle was added, so it is safe today; a future call placed above that line would hit the temporal dead zone.
3. **#1345 folds three module variables into the exported `ARM` object**, so the solver and the driver share state through one object. Same
   values and order of writes; any new code that enumerates `ARM` would now see `person`, `handK`, `lean`.
4. **#1352 passes `NORTH` and the horizon into `drawStreet` / `drawTown`.** The call sites pass the same constants the old module read, so the colours are identical.
5. **#1322 conflicts with main** (not a purity issue): it needs a merge of `origin/main` before it can land.

## Suggested fix jobs

- `camprock-colours-one-source | src/world/camp.js, src/world/camprock.js, test/camp.contract.test.js | camprock.js has no copy of WOODS_LOOK's rock and moss values (they are passed in or live in a module both import), and a test fails if the two ever differ; triangle numbers and colours unchanged`
- `builder-barge-tdz-pin | test/builder.test.js | a small test calls `barge(0, 0)` straight after importing builder.js and gets a mesh, so a later reorder of the export is caught`
- `market-stalls-rebase | src/world/market.js, src/world/marketstalls.js | #1322 merged with current origin/main, conflicts resolved, market contract test green`
