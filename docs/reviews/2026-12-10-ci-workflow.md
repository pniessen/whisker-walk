# Review: the CI workflow after the parallel start and the merge-queue change, 2026-12-10

Read-only review of `.github/workflows/*.yml` at `origin/main` (`d71ccd5a1`), with `gh pr diff 749` applied in the head.
Line numbers are `main`'s; in `ci.yml` and `codeql.yml` they are one higher after #749 (it adds one `merge_group:` line to each).
Live facts come from `gh` (read-only): the ruleset "Protect main" (id 28358279) and the last 100 `ci.yml` runs.

## Verdict: safe with notes

No finding lets a red or unrun gate through, and no secret is exposed. Four small notes should be fixed, and one open question
(the `CodeQL` check inside the merge queue) must be answered before the queue is turned on. Nothing here is urgent.

## (a) Required check names

The ruleset (live) requires exactly: `static`, `build`, `test (1)`..`test (4)` (integration 15368 = GitHub Actions) and `CodeQL`
(integration 57789 = the code-scanning app). `strict_required_status_checks_policy` is false. There is **no `merge_queue` rule yet**.

- `static` is `ci.yml:23`, `build` is `ci.yml:61`. Neither sets `name:`, so the check name is the job id.
- `test` is `ci.yml:44`, matrix `shard: [1, 2, 3, 4]` (`:50`), no `name:`, so GitHub shows `test (1)`..`test (4)`. Recent runs show exactly these names.
- #749 adds only a trigger (`ci.yml:13` after the patch). It changes no job, so the names are the same under `merge_group`.
- `CodeQL` is **not** a job name: the job is `analyze` (`codeql.yml:23`). `CodeQL` is the check the code-scanning app posts about a pull request's results.
  On PR #749 both `analyze` and `CodeQL` are green. Whether the code-scanning app posts a `CodeQL` check on a `gh-readonly-queue/...` ref
  is **not something I could verify** from here (see the uncertain list). If it does not, a queue entry would wait for a check that never comes and time out.
- Another workflow's job called `build` exists (`release.yml:20`) but only runs on a `v*` tag push, never on a PR or queue ref: no clash.

## (b) Can a PR reach green with `static` unrun? Can concurrency cancel a queue entry?

- `static` is a required check by itself, so removing `needs: static` (`ci.yml:42-44`) cannot let a PR merge past a red `static`.
  `static` has no `if:` (`ci.yml:23-25`), so it is never *skipped*, which matters because GitHub counts a skipped required job as passing.
  Cancelled or still running is "not success" on the latest commit, so the merge is refused.
- The cost is only wasted shard time when `static` fails; `fail-fast: false` (`:48`) lets all four shards finish. In the last 100 runs: 80 success, 8 failure, 6 cancelled, 6 still running.
- Concurrency (`ci.yml:17-19`): the group is `ci-pr-<PR number>` for a PR and `ci-pr-<ref>` otherwise. A queue entry has no `pull_request.number`, so its group is
  its own ref `refs/heads/gh-readonly-queue/main/pr-N-<sha>`, unique per entry. A new push to the PR cancels only the PR's own older run, and a push to a PR
  already in the queue removes it from the queue anyway. Same shape in `codeql.yml:18-20` (`codeql-${{ github.ref }}`). So a PR run cannot cancel a queue run, and queue entries cannot cancel each other. No finding.

## (c) Does `deploy.yml` run the same gates, and are the four test parts the same?

- Same commands: `static` (`deploy.yml:52-94`) = `ci.yml:22-39`; the four shards `npx vitest run --shard=${{ matrix.shard }}/4`, matrix `[1, 2, 3, 4]` (`deploy.yml:108-111`, `:134`; `ci.yml:47-58`);
  `build` runs `series.mjs verify`, `npm run build`, and the private-edition grep (`deploy.yml:166-180`; `ci.yml:71-75`).
- "Red blocks the deploy" holds: `build` has `needs: [static, test]` (`deploy.yml:137`) and `deploy` needs `build` (`:191`). With no `if: always()`, a failed, cancelled or skipped need skips the build and the deploy.
  `test` was loosened to `needs: gate` the same way as in ci (`:101`); the comment there says so. A stale run skips static and test together, so it cannot deploy.
- `CodeQL` is deliberately not a deploy gate (`codeql.yml:6`: "never blocks a deploy"). CLAUDE.md lists CodeQL as a *merge* requirement only; no conflict, but "a red gate blocks the deploy" does not cover CodeQL.
- **Note 1 (pin gap).** `test/ciworkflow.test.js` pins `shard: [1, 2, 3, 4]` only in `ci.yml` (`:40`). For `deploy.yml` it only checks the string `--shard=${{ matrix.shard }}/4` exists (`:39`).
  Nothing pins deploy's matrix list, nor `build: needs: [static, test]`. Editing deploy's matrix to `[1, 2, 3]` (or dropping `static` from build's `needs`) stays green in tests and silently stops running a quarter of the suite, or a gate, before deploy.
  **Proposed job `L5-deploy-gate-pin`:** test first, in `ciworkflow.test.js`: assert deploy's matrix is `[1, 2, 3, 4]`, `build` needs both `static` and `test`, `deploy` needs `build`; prove it bites by running it against a temp copy with one of them broken. No workflow change needed.

## (d) Secrets, `pull_request_target`, broad permissions

- No `pull_request_target` anywhere (grep over `.github/workflows`); `ciworkflow.test.js:17` pins it for `ci.yml`.
- `ci.yml` has `permissions: contents: read` (`:14-15`), no `secrets.` (the test at `:21` pins it), and no job overrides it. Under `merge_group` the same applies; the queue ref holds only already-reviewed PR code plus `main`.
- `secrets.` appear only in `deploy.yml:174-175` (build step on push to main), `release.yml:67-68` (tag push), `keepalive.yml:53-54, 88-89` (schedule). All are the Supabase URL and the *anon* key, public by design. None is echoed: keepalive prints the HTTP code, not the body (`:62`, `:97`), and says so (`:66-67`).
- `deploy.yml:8-11` grants `pages: write` and `id-token: write` to the *whole workflow*, so `static`, `test` and `build` (which run `npm ci` and repository scripts) hold them too. That is trusted code on `main` only, not PR code, so a PR cannot use it. **Note 2 (low):** move those two scopes to the `deploy` job (workflow default `contents: read`), with a test pinning that they appear only there. I did not check whether `configure-pages` / `upload-pages-artifact` in `build` need `pages: write`; deploy cannot be tried on a PR, so this is a careful job, not a quick one.
- `codeql.yml:26-29` gives `security-events: write` to `analyze`, which runs on PRs. Build mode is `none` (`:35`), so no PR script executes; on a fork PR GitHub downgrades the token. Fine.
- `deploy.yml:42, 68, 120, 153` put the `github.token` in a `git ls-remote` URL. GitHub masks it in logs. Fine.

## (e) Timeouts and cost

Last 100 `ci.yml` runs (`gh run list`), successful ones, wall clock: min 443 s, median 611 s, max 804 s. Jobs of three recent green runs: `test` shards 335-632 s, `static` 34-44 s, `build` 14-25 s.
The slowest shard seen (632 s) is about a third of the 30-minute limit (`ci.yml:46`; `deploy.yml:104`), and the latest ten `deploy.yml` runs took 581-743 s in total. The limit leaves about three times of room and still stops a hang. The 15-minute limits on `static` and `build` are very comfortable.
Starting the shards with `static` saves ~35-45 s per green run; it costs ~40 shard-minutes (4 x ~10) on the runs where `static` fails (8 failures in 100, not split by job). With `merge_group` added, each merged PR runs the whole suite a second time (the queue entry), roughly doubling the minutes per merge. The repo is public, so standard-runner minutes are free; no cost finding.

## (f) `nightly-full.yml` and `keepalive.yml`

- `nightly-full.yml`: `schedule` and `workflow_dispatch` only (`:7-10`), no `merge_group`, no `needs`. Same four shards with `WW_TEST_GRID=full`, Node 26 (`:29`, equal to ci). Not a required check, no secrets, read-only token. Still correct.
- `keepalive.yml`: schedule and dispatch only, `permissions: {}` (`:44`), anon key only. Untouched by either change and still correct. (Its second step writes: the clean-up tick, as the comment at `:80-85` says; the owner switched it on 2026-12-08.)
- `release.yml` (not asked, noted): runs `typecheck`, `lint`, `anycheck`, `npm test` and the build (`:58-72`), but not `typecheck:nia`, `filesize`, `cycles` or `fnlength`, which `deploy.yml` runs. A tag is cut from a `main` that already passed them, so low risk. **Note 3 (low):** `test/releaseworkflow.test.js` could pin the same list; optional.

## Other notes

- **Note 4 (stale text, trivial).** `ci.yml:8` still says branch protection should require "these three jobs: static, test, build" (the ruleset also requires `CodeQL`), and `docs/security-settings.md:25-27` does not mention a merge queue. Once the queue is on, the ruleset's merge method must be **Merge commit** (CLAUDE.md "Pull requests and merging", rule 3, forbids squash), and "green on the latest commit" should say it includes the queue entry's run. **Proposed job `L5-queue-docs`:** docs only (`ci.yml:8` comment, `docs/security-settings.md`, CLAUDE.md line), with a line in `test/ciworkflow.test.js` that the comment names the same required checks as the doc.

## Not run / uncertain

- Whether the code-scanning app reports a `CodeQL` check on a merge-queue ref (the one real open question). Check it on the first queue entry; if it never appears, the queue stalls and the fix is a ruleset change, which is the owner's.
- The ruleset has no `merge_queue` rule, so I did not see the queue settings (merge method, group size, timeout). #749 does nothing until the owner turns them on.
- I did not re-run, cancel or change any run, workflow or setting, and could not test that `merge_group` fires (only GitHub can).
- Job timings were read for three runs, plus run-level times for 100; the "ten runs" ask is met at run level only.
- Action tag pins (`@v7`, `@v5`) were not checked against the marketplace.
