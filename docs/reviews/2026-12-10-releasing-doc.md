# Review: does docs/RELEASING.md still describe how a release and a revert really go? 2026-12-10

Docs-only review. `RELEASING.md` line numbers are the file **before** this PR's edit. The CI-workflow facts that
`docs/reviews/2026-12-10-ci-workflow.md` already covers are not repeated. Workflow files are read at this branch's base.

## Verdict

The release mechanics (tag, draft, changelog section) and the rollback-by-dispatch route are right. Five sentences were stale and are fixed
in this PR. Three things need the owner (end of file). Nothing was run against GitHub.

## Claim by claim

| RELEASING.md | Claim | Verdict | Evidence on the other side |
|---|---|---|---|
| 7-9 | Every push to `main` runs `deploy.yml` | true | `deploy.yml:3-5` |
| 7-8 | "static gate, four test shards, build, deploy, smoke" | **stale** | eight shards (`deploy.yml:96-99`, `:111`, `:134`); a first `gate` job (`:27`) was not named. Fixed. |
| 9 | A tag deploys nothing | true | `deploy.yml` has no tag trigger; `release.yml:5` |
| 10-13 | Tag triggers `release.yml`, which re-runs checks, builds, drafts a release with changelog section and `dist.tar.gz`; never deploys | true, but "re-runs the checks" is partial | `release.yml:14`, `:72`, `:99`; it runs only typecheck, lint, anycheck, test, build (`:58-70`), not nia/filesize/cycles/fnlength (`deploy.yml:84-94`). Noted in step 2. |
| 15 | Only ever a draft | true | `release.yml:99` (`--draft`) |
| 19-20 | `package.json` is `0.1.0`, private | not rechecked (not a release fact); no CI reads it | `release.yml` uses the tag only |
| 22-27 | Calendar tags; heading is tag without `v`; workflow triggers on any `v*` | true | `release.yml:14`, `:44`, `:48` (also accepts `[v...]`) |
| 31 | Pick tip of `main` with green deploy + smoke | true | `deploy.yml:208-218` |
| 33-41 | "Run the same checks the workflow runs" and list | **stale / incomplete** | the list matches `release.yml:58-65`, but CLAUDE.md "Before you push" and `deploy.yml:82-94` also gate `typecheck:nia`, `filesize`, `cycles`, `fnlength`. Added to the list. |
| 41 | `headroom` "optional but cheap" | partly true | `scripts/headroom.mjs:1` only prints a table; the start-up limit is enforced by `test/lazybuild.test.js:154` (in `npm test`) and the build budgets by `npm run build` (`scripts/buildjson.mjs`). CLAUDE.md lists it as a gate. Comment shortened, not decided: see owner list. |
| 43-47 | Rename `[Unreleased]`; release fails if the section is empty | true | `release.yml:42-55` |
| 46 | "Commit this on `main`" | **stale** | `main` takes pull requests only (CLAUDE.md "Pull requests and merging", CI-review ruleset note). Fixed. |
| 48-53 | Tag with `git tag -a`, push; must point at the changelog commit | true | `release.yml:44-55` fails otherwise |
| 54-55 | Draft appears under Releases with `dist.tar.gz` | true | `release.yml:96-99` |
| 56-58 | Re-run or delete and re-tag | true; the workflow's own error text says "move the tag" (`release.yml:53`), the doc says delete and re-create: same effect | |
| 62 | `deploy.yml` has `workflow_dispatch` and deploys the ref it runs on | true | `deploy.yml:6` |
| 65-67 | Revert route: `git revert`, "push to `main`" | **stale** | the revert is a pull request merged on green with a merge commit, then watched (CLAUDE.md lines 77-81). Fixed. |
| 66 | Full CI run "roughly 10 to 15 minutes" | true | CI-review (e): runs 443-804 s, deploys 581-743 s; CLAUDE.md says about 12 minutes |
| 68-69 | Dispatch from Actions or `gh workflow run deploy.yml --ref TAG` | true (not run) | |
| 70 | Whole pipeline runs for that ref incl. tests and smoke | true | `deploy.yml:100-218` |
| 71-72 | Stale-run gate only applies on `refs/heads/main` | true | `deploy.yml:41`, `:67`, `:119`, `:152` |
| 71-72 | Next push to `main` deploys `main` again | true | `deploy.yml:4-5` |
| 73-74 | `github-pages` environment may restrict refs | cannot verify from here | `deploy.yml:199-201` names the environment; the setting is not in the repo |
| 76-77 | Old build uses today's `VITE_SUPABASE_*` secrets; database not rolled back | true | `deploy.yml:173-175`; `supabase/README.md` not rechecked |
| 79-90 | Cat stats mark: `catStatsSince` a century on, `isConverted` true from `2100`, raise `CENTURY` to 200 / threshold `'2200'` | true | `src/catstats/held.js:20,24,26`; `save.js:84,87`. PR number #97 not checkable offline. |
| 94-95 | CI runs the smoke job at the end of every deploy | true | `deploy.yml:208-218` |
| 96 | `node scripts/smoke.mjs URL --commit SHA --retry-seconds 180` | true | `smoke.mjs:3`, `:98-99`; CI line `deploy.yml:218` |
| 98 | Only GET | true | `smoke.mjs:4`, `:119` |
| 98-100 | Checks page, assets, precache, `sw.js`, manifest, `build.json` commit with retries | true | `smoke.mjs:5-11`, `:163-169`, `:194-202`, `:213-231` |
| 98-100 | (missing) it also scans served text for words only the family set may say | **missing**. Added. | `smoke.mjs:12-13` (comment), `:52-55`, `:135` |
| 100 | `npm run smoke` is the same script | true | `package.json:14` |
| 105-107 | iOS app: `npm run build:ios`, `ios:refresh`, `ios:schedule`, 7-day expiry | true (expiry not rechecked) | `package.json:20,29,30` |
| 110 | Refresh looks up the website's deploy run for the same commit | true | `ios/refresh-lib.mjs:150` (`CI_WORKFLOW = 'deploy.yml'`) |
| 114-130 | "Checklist before merging the engineering branch" | stale in spirit, see owner list | |
| 124-125 | "The static gate (typecheck, lint, anycheck) ... is new, and so is `release.yml`" | **stale** | the static gate has seven checks and is long in use (`deploy.yml:82-94`). Left in place: it belongs to the checklist decision below. |
| 129-130 | "0001 to 0008" migrations | **stale** | `supabase/migrations` has 12 files, up to `0012_report_retention_v17.sql`. Left: it is part of a read-only check the owner must redo. |

## Missing from RELEASING.md

1. The merge-queue score-file rule (HQ 2026-12-09): pull requests do not lower `scripts/*-baseline.json`; the queue re-records them. It matters to release
   prep only if a release commit touches them. Not added (it is HQ's rule and lives in the session brief, not in a repo doc); see owner list.
2. The merge queue itself (`ci.yml:12`, `merge_group`): a changelog or revert pull request now also gets a queue run before it lands. See the CI review (Note 4).
3. The stale-run gate and "red blocks the deploy" are described in the CI review, not here. One clause was added; no more.
4. CodeQL is a *merge* requirement but not a deploy gate (CI review (c)). Not needed for releasing.
5. No tag exists yet in this checkout (`git tag` is empty) and `CHANGELOG.md` `[Unreleased]` still describes 2026-11-28/29 work (`CHANGELOG.md:7-10`). The doc is a procedure nobody has run.

## Owner decisions (listed, not decided)

1. **Checklist (RELEASING.md 112-130).** It was written for "the engineering branch" before the first release. Either run it and delete it, or drop it. Items 3 (new CI) and 6 (migrations 0001 to 0008) are plainly out of date; items 1, 2, 4, 5 need a device or live site.
2. **Is a tag release still wanted?** No tag has ever been cut, and `main` deploys itself. If releases are no longer used, the "A release" half of the doc can be shortened.
3. **Score-file rule and `headroom` as a gate.** Whether RELEASING.md should state the HQ score-file rule, and whether `headroom` should be called required (CLAUDE.md) or optional (this doc, kept "after the build" with the word "optional" removed in this PR).

## Not checked

Nothing was run on GitHub. The `github-pages` environment settings, the ruleset and the merge-queue settings were not read. `package.json` version and the 7-day iOS expiry were not rechecked.
