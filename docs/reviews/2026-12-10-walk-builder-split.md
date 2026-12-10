# Review of two splits: #819 (builder.js, part 1) and #791 (walk.js), 2026-12-10

Did the moved code keep its behaviour? Reviewed at #819 `5b0a067` (base `8fc67ab`) and #791 `8caf80a` (base `852968f`).
`main` was at `4d7c12c`; it had not changed any of the split files since either base. Review only: nothing under `src/` or
`test/` was changed here.

## Verdict

**Both are true moves.** No behaviour defect was found. #791 cannot merge as it stands, because its required CodeQL check
is red (finding 1).

## Findings

| # | PR | Where | What is wrong | Severity | Smallest fix |
|---|---|---|---|---|---|
| 1 | #791 | `src/game/walkstartextras.js:71` | CodeQL alert 29, `js/insecure-randomness` (high), fails the required `CodeQL` check. The flagged text is `soloSeed` in the destructuring of `w`. It is the game's walk seed (`newWalkSeed`, `Math.random`), not a secret, and the same value reached the same code in `walk.js` before; the move only made a new path for the scanner. So this reads as a false positive. | medium (blocks the merge, no player effect) | Proposed fix job **`fix-791-codeql-seed`**: reshape the hand-over so the scanner does not report it (not tried here), or dismiss alert 29 as a false positive. Dismissing changes a security record, so ask the owner. |
| 2 | #819 | `src/world/builder.js`, GROUND-PLANE MACRO VARIATION comment | The edit that points to `horizonmath.js` leaves "`macroField()` (horizonmath.js) / below, sums 3 broad plane waves". | low (comment only) | Say "`macroField()` (horizonmath.js) sums 3 broad plane waves". Not worth a job. |

## What was checked

**(a) Moved code is the same.** Compared by parsing both sides, which is stricter than `git diff --color-moved`.

- #819: all 245 top-level declarations and statements of the old `builder.js` are accounted for, none added or doubled.
  The named ones are byte-identical except `ringPts`, `buildEdge` and `horizonBand`, which differ only in one-line type
  comments. The three `builderHooks.*` statements are unchanged. `builder.js` exports the same 147 names. Every import in
  the new files binds to the same module as before. No comment block was lost (the one reworded line is finding 2).
- #791: `celebrateNewSkills`, `spawnGhosts`, `beginWalkFromHomebase`, `beginDenWalk`, `loadHolidayDecor`,
  `startWalkWhenReady`, `takeCrossing`, `endWalk`, `arrivalLines` and `cannotStart` are token-identical. `bankWalk` and
  `walkOn` have the same syntax tree (type casts added). `startWalk`, with the two `walkstartextras.js` blocks put back,
  has the same 78 statements. The only renames are `walksStarted` / `failures` to `counters.*` and `decorMod` to
  `decor.mod`. `walkOn` and `growthCardHtml` are handed over as arrows that read the current value when called, so the
  late binding is kept.

**(b) Cycles and score files.** On each branch `cycles` is ok (7 groups, 22 files). `typecheck`, `typecheck:nia`,
`anycheck`, `filesize` and `fnlength` pass. #819 changes no score file. #791 only adds seven
`typecheck-nia-baseline.json` lines for its new files. No filesize or fnlength baseline was raised.

**(c) One instance of module state.**

- #819: the old `builder.js` had no top-level `let`. Its objects (`tintScratch`, `EDGE_STYLES` and the other tables) are
  each declared once, in one new file, and `builder.js` re-exports the public ones. The seeded noise is pure
  (`hash01` of its arguments).
- #791: the closure's `let`s (`waiting`, `waitTokens`, `lastCrossing`, `unlockCheckQueued`, `decorMod`, the `create*`
  slots filled from the place's pack) live inside factories that `createWalkLifecycle` calls once. The two counters that
  several parts share are one `counters` object. The new modules hold only constants at module level, so nothing is
  duplicated per importer. The draw order of `walkRng` is unchanged (the statements are in the same order).

**(d) Side edits are only what the move needs.**

- `src/world/softnormals.js:2`: a one-line type on the `centre` default, no runtime change.
- `test/helpers/readsrc.js`: puts the new factories back into `walk.js`'s text for source pins.
- `test/offlinefirst.test.js`: reads the walk through `readSource`, and adds the new modules to the "no cloud client"
  file list.
- `test/htmlsink.allow.json`: four `file` paths follow the moved code; reasons and counts are unchanged.
- #791 also edits `den.contract`, `haptics` and `moonroverlive` tests the same way, so their "does not mention" pins still
  cover the moved code. No source pin reading `builder.js` as text was found that #819 would silently narrow.

**(e) Flat-trace fixtures** (`test/fixtures/flat-trace.*.json`): neither branch touches them.

## Both merged onto `main`

`main` has moved well past both bases (203 commits past #819's), so both were merged onto `4d7c12c` in a throwaway commit.
The merge is clean. `typecheck`, `typecheck:nia`, `anycheck`, `filesize`, `cycles`, `fnlength` and `lint` pass on the
result. The tests for the split code (`builder`, `edges`, `walk*`, `silhouette`, `flattrace` and the source-pin files, 29
files, 687 tests) pass; two timed out on a heavily loaded machine and passed when run alone with a longer limit.

## Not checked

- Neither game was run or looked at.
- The full suite and the build were not re-run on the two branches or on the merged result. Each branch's CI test and
  build checks are green on the reviewed commits.
