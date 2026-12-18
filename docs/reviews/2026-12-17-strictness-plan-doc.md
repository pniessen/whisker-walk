# Review: does docs/strictness-plan.md's status block match the flags and counts on main?

Checked at `102466a45` (main, 2026-12-17). Read only: no baseline was re-recorded and no code changed. Compared the status block
(`docs/strictness-plan.md:3-7`, dated 2026-12-10) with `jsconfig.json`, `jsconfig.noimplicitany.json`,
`scripts/typecheck-baseline.json`, `scripts/typecheck-nia-baseline.json`, `package.json`, `.github/workflows/ci.yml` and
`docs/typing-plan.md`. Line numbers for `docs/strictness-plan.md` are before the correction in this PR. The count is the sum of the
values in the baseline file (509 files listed, 8,892 errors); the baseline at the last review's commit (`c704fb7a4`) sums to 11,972 in 619, which matches what the old block said.

## Status block, claim by claim

| Claim (docs/strictness-plan.md line) | Verdict | Evidence |
|---|---|---|
| 3: dated 2026-12-10 | **stale** | Now 2026-12-17; the figures below moved in between. Re-dated. |
| 3: `strictNullChecks` and the seven cheap flags of section 2 are on | true | `jsconfig.json:16, 18-24`: `strictNullChecks`, `alwaysStrict`, `strictBindCallApply`, `useUnknownInCatchVariables`, `noFallthroughCasesInSwitch`, `noImplicitReturns`, `noImplicitThis`, `strictFunctionTypes`. `strict` stays `false` (`:15`). |
| 3-4: `npm run typecheck` is at zero errors (baseline `{}`) | true | `scripts/typecheck-baseline.json` is `{}`; `package.json:31`. |
| 4: **11,972 errors in 619 files** | **wrong, corrected** | `scripts/typecheck-nia-baseline.json`: **8,892 errors in 509 files** (down 3,080 and 110 files). By place: root 4,484 in 176 files, `src/world/` 3,089 in 264, `src/ui/` 1,236 in 62, `src/game/` 82 in 6, `src/cat/` 1 in 1. |
| 4-5: ratcheted by `npm run typecheck:nia` in CI | true | `package.json:32`; `.github/workflows/ci.yml:36`. It points at `jsconfig.noimplicitany.json`, which extends the main config and adds only `noImplicitAny`. |
| 5: not on: `noImplicitAny`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess` | true, incomplete | None of the three is in `jsconfig.json`. `strictPropertyInitialization` and `strict` are also off (`:15`); section 1 says to skip the first. Left as written. |
| 5-6: sections 1-8 and the step results in section 9 are dated measurements | true | See below. |
| 6: the per-file `strictnull` guard was retired on 2026-12-01 | true | No `strictnull` script or `package.json` entry remains. |
| 7: points to the last review | true | The link now lists this review as well. |

## Section 1 flags whose verdict changed (`docs/strictness-plan.md:18-33`)

The table is a dated measurement (190 errors, 54 files, SNC at 9,080) and the block says so, so its numbers are left alone. These
"Verdict" cells read as a to-do list but are all done:

| Flag (table line) | Verdict then | Today |
|---|---|---|
| alwaysStrict (21), strictBindCallApply (22), useUnknownInCatchVariables (23), noFallthroughCasesInSwitch (24): "free, turn on" | done | `jsconfig.json:18-21` |
| noImplicitReturns (25), noImplicitThis (26), strictFunctionTypes (27): "trivial/small" | done | `jsconfig.json:22-24`; the status at `docs/strictness-plan.md:290` records the fixes |
| strictNullChecks (31): "the valuable one" | done, at zero | `jsconfig.json:16`; baseline `{}` |
| noImplicitAny (32): 46,252 errors in 1,015 files | **superseded** | 8,892 in 509 (above). Section 9 (`:294-296`) already says 44,879 once SNC was on. |
| strictPropertyInitialization (28), exactOptionalPropertyTypes (29), noUncheckedIndexedAccess (30), `strict: true` (33) | unchanged | not on, still as recommended |

## Section 9 step list

| Item | Verdict | Evidence |
|---|---|---|
| Results are recorded for steps 1, 2 and 13 only (`:346-364`) | **stale** | The baseline fell from 44,854 to 8,892 since step 1, through many merged noImplicitAny pull requests (`git log --grep=noImplicitAny` since 2026-12-10 shows six more commits, plus the `cloud-nia-*` merges). Steps 3-12 have no result paragraph and nobody recorded one; the number was kept only in the baseline file. |
| Counts per directory (`:303-320`): `src/world` 28,178, root 5,961, `src/jobs` 2,711 and so on | **stale** | Today only root, `world`, `ui`, `game` and `cat` have errors (figures above). Every other directory in that table (`family`, `trials`, `placestory`, `board`, `tv`, `foundwear`, `boot`, `people`, `coop`, `render`, `jobs`) is absent from the baseline, i.e. clean. |
| "Order" (`:327-333`): small directories first, then `render`, `ui`, `game`, `cat`, `jobs`, root, `world` last | followed | Done through `cat`, `jobs`, `render`, `coop`; `game` has 82 left, `ui` 1,236. |
| Step 4, flip the flag when the baseline is `{}` (`:334-336`) | open | The baseline is not empty. |
| 44,879 / 1,278 of 1,551 files (`:296`) | historical | The `src/` file count is now about 2,184 `.js` files (the block does not use it). |

## Follow-up jobs

1. **nia-step-results**: write the missing step 3-12 results from `git log` (or replace the numbered results with one table of the baseline total by date).
2. **nia-section9-dirs**: refresh the section 9 per-directory table from the baseline, or mark it historical like the rest.
3. **block-from-baseline**: the block's counts go stale with every merge. Consider saying "see the sum of `scripts/typecheck-nia-baseline.json`" and giving the figure only as "at date".

## Correction made in this PR (`docs/strictness-plan.md` status block only)

Date 2026-12-10 to 2026-12-17; "11,972 errors in 619 files" to "8,892 errors in 509 files"; the review link line also names this review.
Nothing outside the block changed; nothing under `src/`, `scripts/` or `test/`.
