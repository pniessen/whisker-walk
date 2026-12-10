# Review: CI on eight test machines, do the required checks, the deploy and the docs still agree? (2026-12-10)

Read-only review at `origin/main` (`f51992d5c`, after #915 "CI: run the test suite on 8 machines instead of 4", merged 2026-12-10 14:03 UTC).
Live facts come from `gh` (read-only). Not repeated from the earlier report `2026-12-10-ci-workflow.md`: its notes 1 (deploy matrix not pinned), 2 (pages scopes) and 4 (`ci.yml:8` text) still stand and are only referred to.

## Verdict: safe with notes

Nothing lets a red or missing test part through. The matrix, the two other workflows, CLAUDE.md, `docs/security-settings.md` and the live required-checks list all say eight and agree.
Three small notes: leftover "four" wording in six places (one is a comment inside the test that guards the matrix), the matrix list and the `/8` are only pinned in `ci.yml`
(not in `deploy.yml` or `nightly-full.yml`), and the cost table leaves shards 6 to 8 about 15% faster than 1 to 5 (job `#957` is already on it).

## (a) Check names and the docs

- The matrix is `shard: [1, 2, 3, 4, 5, 6, 7, 8]` (`ci.yml:51`), job `test` has no `name:` (`ci.yml:45-47`), so GitHub shows `test (1)` to `test (8)`.
  **Seen live**: `gh pr checks 957 --required` and PR #915's check rollup list exactly `static`, `build`, `CodeQL`, `test (1)`..`test (8)`; nothing else is needed or missing.
- CLAUDE.md:74 says "`static`, `test (1)` to `test (8)`, `build`, and CodeQL". Correct.
- `docs/security-settings.md:26` says `test (1)` to `test (8)` (four until 2026-12-10), `build`, `CodeQL`. Correct. (Its "Done 2026-11-29" is the date of the ruleset; the live list was updated, see (e).)
- `CONTRIBUTING.md`, `docs/build-box.md`, `docs/test-diet.md` (only as history: "CI ran `--shard=N/4`", line 5, fine), and every script: no check list that says four. `test/ciworkflow.test.js:39-41` pins `/8` in both files and the list in `ci.yml`.
- **Note 1 (stale "four" text, trivial). Where it still says four or three:**
  - `.github/workflows/ci.yml:42` "over four machines ... All four parts" (the job is eight)
  - `.github/workflows/ci.yml:8` "these three jobs: static, test, build" (earlier note 4; the ruleset also needs `CodeQL`)
  - `.github/workflows/deploy.yml:49` "before the four test shards start"
  - `docs/RELEASING.md:7-8` "static gate, four test shards"
  - `docs/SESSION-HANDOFF.md:34-35` "tests on four machines side by side, each running a quarter"
  - `test/releaseworkflow.test.js:100` comment "runs the full suite as four vitest shards"
  - Harmless to behaviour, but a reader checking "how many parts" gets two answers. **Proposed job `L5-eight-shards-words`:** docs and comments only, no test needed beyond the existing run; say "eight" or, better, "all the test shards" so it cannot go stale again.

## (b) Does `deploy.yml` run the same eight, so a red gate blocks the deploy?

- Same list and command: `deploy.yml:111` `shard: [1, 2, 3, 4, 5, 6, 7, 8]`, `deploy.yml:134` `--shard=${{ matrix.shard }}/8`; identical to `ci.yml:51, 59`. None missing, none twice: each index 1..8 appears once, and the count after the slash is 8.
- Live proof: the last deploy runs (`48586731129`, success, commit `75ac63f8`) show `test (1)`..`test (8)` all green, then `build`, `deploy`, `smoke`.
- "A red gate blocks the deploy" is intact: `build` has `needs: [static, test]` (`deploy.yml:137`), `deploy` needs `build` (`:191`), no `if: always()`. A failed matrix leg makes the whole `test` job fail (`fail-fast: false` only lets the siblings finish), so `build` is skipped. Unchanged from the earlier report.
- Each shard has its own concurrency group `ci-test-${{ matrix.shard }}-${{ github.ref }}` (`deploy.yml:106`); with eight groups instead of four this still holds, no collisions.
- **Note 2 (pin gap, low; extends the earlier note 1).** Only `ci.yml`'s list is pinned (`ciworkflow.test.js:41`). For `deploy.yml` the test only looks for the `/8` command string (`:40`), and for `nightly-full.yml` nothing looks at shards at all (`nightlyworkflow.test.js` pins Node only).
  Editing the list in either file to `[1, 2, 3, 4, 5, 6, 7]`, or the command to `/4`, stays green and silently drops or doubles part of the suite. **Proposed job `L5-shard-pin`:** a test first in `ciworkflow.test.js`: for `ci.yml`, `deploy.yml` and `nightly-full.yml`, parse the matrix list and the `/N` and assert the list is exactly `1..N` and the three files agree on N; prove it bites by running it on temp copies with a list entry dropped, and with `/4`. No workflow change needed.

## (c) Do the eight parts equal `npm test`? How do the heavy files land?

- `npm test` is `vitest run` (`package.json:16`). The shard split is **not** vitest's own: `vite.config.js:205` sets `sequence.sequencer: HeavyFirst`, whose `shard()` (`test/heavy.js:152-156`) deals files by a fixed cost table (`dealShards`, `heavy.js:108-123`), so the split depends only on the relative path and the table, never on machine, cache or file order.
- I ran `dealShards` read-only over the real file list (1266 test files, `test/**` plus `src/family/private/test/**`; `npx vitest list --filesOnly` also says 1266):
  - 8 shards: 1266 assigned, 1266 unique, none missing, none twice. Counts 158/152/159/160/160/159/159/159.
  - Table cost per shard: 628/629/629/629/629/627/627/627 (spread 0.3%). The heavy files are dealt one by one to the least-loaded shard, so the 141 s and 128 s files do not meet. Every name in `HEAVY_COST` still exists as a file (0 stale entries).
  - Same check for 4 shards: also exact (1257/1256/1256/1256), so the dealer is sound at either count.
- Real timings (ten latest all-green `ci.yml` runs on 2026-12-10, 8 shards, job durations in seconds): per-shard mean `1` 253, `2` 277, `3` 260, `4` 270, `5` 262, `6` 230, `7` 228, `8` 236.
  Shards 6 to 8 are consistently about 15% faster than 2 to 5 even though the table says they are equal, so the table's *relative* seconds are a little off (the slowest is not always the same shard: it was 4, 2, 4, 6, 7, 2, 2/3, 8, 4, 2 across the runs). Nothing is "far slower": the slowest-over-fastest ratio of the means is 1.21.
  Open PR #957 ("re-measure the test cost table so the shards finish together") is the right fix; no new job.
- `nightly-full.yml:22, 32`: same `[1..8]` and `/8`, with `WW_TEST_GRID=full` (45-minute limit, `:18`). It agrees. It is not a required check and not a deploy gate. Its pin gap is Note 2. `coverage-check` (`:34-50`) is a single job outside the matrix, unaffected.

## (d) Timeouts and cost

- Limit: 30 minutes (`ci.yml:47`, `deploy.yml:104`), 1800 s. Ten latest green runs, `test` jobs (80 job-runs): min 168 s, max 362 s (shard 2). The slowest shard of each run: 333, 349, 318, 283, 259, 322, 305, 290, 339, 362 s (mean 316 s).
  The worst job is 20% of the limit, a ratio of about 5. (Before #915 the earlier report saw 335-632 s on four shards.) The limit still stops a hang and has plenty of room.
- Spread inside one run (slowest minus fastest shard): 156, 158, 146, 101, 90, 131, 122, 85, 171, 164 s; mean 133 s. Part is the table (above), part is runner noise.
- Wall clock of the test stage is now about 5 to 6 minutes (slowest shard plus queueing), `static` 36-56 s, `build` 14-23 s. A whole `ci.yml` run is bounded by the slowest shard, not the sum.
- Cost: eight runners, about 8 x 4.4 min = 35 runner-minutes of tests per run against about 4 x 8 = 32 before, plus eight `npm ci` and cache restores instead of four, so the total is roughly 10% higher and the wait roughly halved. The repository is public and standard Linux runners are free, so no finding. Parallel jobs: a run is now ten jobs (eight shards plus `static` and `build`); GitHub's concurrent-job cap for the plan (I believe 20 for free Linux runners; not checked) means two runs at once can queue some jobs. I saw no sign of queueing in the timings (job durations only; queue time was not measured).

## (e) Branch protection / required checks

- `gh api repos/pniessen/cat-game/branches/main/protection`, `/rulesets` and `/rules/branches/main` all return **404** to this token (no admin scope), so the ruleset itself was **not run**. I could not read its raw list.
- What I could read: `gh pr checks 957 --required` returns the checks the ruleset actually demands of a PR: `CodeQL`, `build`, `static`, `test (1)`..`test (8)` (11). All exist and are green on a current PR, and no required name is missing from the matrix, so a PR cannot be blocked by a name that no job produces.
  This also shows the ruleset was updated for #915 (it requires `test (5)` to `test (8)`), so a red part 5 to 8 blocks the merge. The deploy side needs no ruleset.
- Not visible this way: whether any old name (for example a stale `test` without a number) is still in the ruleset. Since PRs merge on the current list, there is none that blocks them today. A queue ruleset would be separate (see the earlier report).

## Proposed jobs, in lane style

1. `L5-shard-pin` (Note 2): test first, parse the matrix and `/N` in ci, deploy and nightly; bite proof on temp copies. Small.
2. `L5-eight-shards-words` (Note 1): reword the six places, docs and comments only. Can ride on the earlier `L5-queue-docs` job, which touches the same `ci.yml:8` and `security-settings.md`.
3. `#957` already covers the cost table; check its result against the means above (shards 6 to 8 about 15% under).

## Not run / uncertain

- The ruleset's raw JSON and the merge-queue rules: 404 without admin, so only the effective required-check list was read.
- Concurrency-cap queueing: durations only, no queue time (`createdAt` to `startedAt`) was read for the shard jobs.
- Ten runs read, all from the same afternoon (2026-12-10 15:19-15:58 UTC); no run from a busier or slower time of day, and no run that failed a shard.
- I ran `dealShards` on the file list at `main`, not on the exact list of each CI run; files added since only change which shard they land on, not the exactness.
- Nothing was changed, re-run or cancelled.
