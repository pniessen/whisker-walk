# Auto-fix when a PR's checks go red: design

Date: 2026-12-15. Status: draft for the owner's review. Docs only; nothing here is built yet.

## 1. Goal and non-goals

**Goal.** When one of our pull requests goes red because a required check failed, the production line tries a small, bounded fix on the PR's own branch, without waiting for an hourly HQ session to read the log and write a brief by hand. Today five PRs sat red for 8+ hours for that reason.

**Non-goals.**
- Never merge anything. The merge queue and the owner's rules are unchanged.
- Never touch the owner's three "ask first" items: the live Supabase project, the saved-game format, and privacy or legal wording. A failure that points there is reported, not fixed.
- Never weaken a test, skip a check, or raise a baseline file. Lowering a baseline is allowed only when the fixed count really fell, and the job says so.
- Never open a new pull request. The fix goes onto the existing branch.
- Never fix a red check by guessing. If the cause is not clear from the log, the job stops and says so.

## 2. Trigger: finding a red PR and deciding it is fixable

**Detection.** The intake script (on the laptop, outside this repo) already lists our open pull requests every few minutes. It treats a PR as red when its state is `BLOCKED` and at least one required check has a `failure` conclusion. Required checks are `test (1)` to `test (8)`, `static`, `build`, and CodeQL.

**Fixable, auto-fix candidates.** A real failure in the PR's own change:
- a unit or contract test that fails on the PR's head commit and passes on `main`'s base;
- `typecheck`, `typecheck:nia`, `anycheck`, `filesize`, `cycles`, `fnlength`, or `lint` failing because of a line the PR added;
- a `build` failure that names a file the PR touched.

**Not fixable, never auto-fixed:**
- **A heavy test that only timed out under load.** Intake first re-runs the failed shard once (the failed run is re-requested, not the code changed). Only a second failure of the same test on the same head counts as real.
- **CodeQL alerts** that need a judgement about intent. These go to HQ as "needs a human".
- **Any PR on the hold list** (the list intake already reads) and any "Merge train" PR.
- **Anything whose last auto-fix attempt did not move the head commit.** Once a fix attempt has run, a head that did not change means the job could not act; the PR is not tried again.
- **Failures in the deploy workflow** (`Deploy to GitHub Pages`). Those are a `main` problem, not a PR problem, and belong to HQ.

When the log does not match one of the fixable kinds, intake does nothing and writes a line that says why.

## 3. The generated brief

Intake writes one markdown brief per attempt, from a fixed template:

```
# Fix job: PR #<N> (<branch>)

Head commit when this was written: <sha>
Failing checks: <comma-separated check names>

## First lines of the real failure (colour codes removed, first 40 lines)
<40 lines from `gh run view <run-id> --log-failed`, after stripping ANSI codes
and the runner's "Runner Image" / "Operating System" boilerplate>

## Your task
1. Check out branch <branch> and fix only the cause shown above.
2. Run the gate that failed, then the full `npx vitest run` with VITEST_MAX_WORKERS=3.
3. Commit on this branch and push it. Do not open a new pull request.
4. Confirm that the head commit moved. If it did not, or you could not fix it, say so
   in your final message and stop. Do not guess.

## RULES (standing footer)
Read CLAUDE.md first. Never skip, disable or weaken a test. Never raise a baseline.
Never merge. No save-format change, no live database, no privacy or legal wording,
no new worlds or places. Frozen flat-trace fixtures (test/fixtures/flat-trace.*.json)
must stay byte-identical; if one would change, stop and report. Grep for conflict
markers before committing.
```

Reading the log: each line of the failed-run log starts with the job name and step name, then a timestamp. The first ~40 lines are runner set-up, so intake skips to the first line that carries `##[error]`, or the first `FAIL` or `Error:` line, and takes 40 lines from there. The sample run we looked at shows the raw form, including escape codes written as `^[[36;1m`, so the stripper must handle both real escape bytes and that caret form.

## 4. Limits

- **One attempt per head commit per 2 hours.** A stamp file per PR, the same pattern as the refresh job, keyed by PR number and head sha.
- **At most two attempts per PR in total.** After the second, intake stops and writes `needs a human` for HQ's hourly tick.
- **At most three auto-fix jobs queued at once** across all PRs.
- **Credit lane only, and only under the credit limit.** Jobs must be named in `api-names.txt`. If the limit is reached, intake logs "skipped: credit limit" and waits.
- **Model order:** Haiku first. If that attempt fails to move the head, one Sonnet attempt, then stop. This matches the existing "Haiku first, Sonnet if it fails twice" rule.

## 5. Safety: loops, double work, and the log

**Fix loops.** The head-commit check is the main guard. A job whose push did not move the head is counted as failed, not retried. The two-attempts cap stops a PR that keeps going red after each fix.

**Double work with the refresh job.** Refresh (for conflicting PRs) and auto-fix (for red PRs) both push to the same branch, so they must not run together on one PR. Intake checks the refresh stamp and queue first: if a refresh job is waiting or running for the PR, auto-fix waits for it. The reverse holds too: a refresh is not queued while a fix job is waiting or running. After a refresh, the head moves, so the auto-fix attempt counter for the new head starts again, but the two-attempts-per-PR total does not reset.

**Merge queue.** A PR is sent to the merge queue only when it is green on its latest head. An auto-fixed PR is therefore not merged by intake until a fresh run is green. Intake never merges a PR whose last run was red.

**What HQ sees.** Intake writes one line per decision to its log:
- `intake: #N red -> fix job NAME` when a job is queued;
- `intake: #N red -> skipped: <reason>` for every skip (hold list, timeout-only, head not moved, limit reached, credit limit);
- `intake: #N red -> needs a human` after the second attempt or for a CodeQL or deploy-workflow failure.

HQ reads these lines on its hourly tick, so a PR never sits red without a visible reason.

## 6. Rollout

1. **Dry run for one day.** Intake runs the whole decision and writes `intake: #N red -> DRY RUN would queue NAME` (or the skip reason) to the log, but queues nothing and writes no stamp. HQ compares the dry-run lines with what a human would have done.
2. **Switch on for the credit lane, Haiku only**, for two days. HQ reviews every job's head-moved result.
3. **Switch on Sonnet retry.** From then on, the design is in full use.

Each step is a single switch in intake's settings, so it can be turned off without a code change.

## 7. Open questions for the owner

1. **Hold list.** Should a PR on the hold list be skipped silently, or should intake also write `needs a human` so it is not forgotten?
2. **Re-run before fix.** Is one automatic re-run of a timed-out shard acceptable, given it costs a runner for about 15 minutes?
3. **Baseline lowering.** May a fix job lower a baseline file when its own change made the count fall, or should that always wait for HQ?
