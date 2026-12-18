# Review: does docs/RELEASING.md still match the release and deploy workflows? 2026-12-17

Docs-only. Read at `102466a45` (main, 2026-12-17). Nothing was run on GitHub. `RELEASING.md` line numbers are **before** this PR's edit.
Compared with `.github/workflows/release.yml`, `deploy.yml`, `ci.yml`, `scripts/deploy-proof.mjs`, `scripts/smoke.mjs`,
`scripts/bundlewords.mjs`, `package.json`, `CLAUDE.md`. Follows `2026-12-10-releasing-doc.md`; its still-open owner items are not repeated.

## Verdict

The tag rule, the draft-only release, the proof job and the smoke claims are right. Four sentences were wrong or incomplete and are fixed in this PR (wording only).

## Claim by claim

| RELEASING.md | Claim | Verdict | Evidence |
|---|---|---|---|
| 7-9 | Push to `main` runs deploy: stale gate, static, tests (unless proven), build, deploy, smoke | true | `deploy.yml:4-5`, jobs `gate:27`, `static:52`, `proof:99`, `test:128`, `build:166`, `deploy:222`, `smoke:240` |
| 9 | A tag deploys nothing | true | `deploy.yml:3-6` has no tag trigger; `release.yml` has no deploy step |
| 10-11 | A release is a tag on a commit of `main` that deployed green | **true as a convention only** | `release.yml:12-14`: any `v*` tag on any commit starts it; no check of branch or deploy result. Wording added. |
| 12-13 | Re-runs the checks, builds, drafts a release with the changelog section and `dist.tar.gz`; never deploys | true | `release.yml:42-72`, `:96-99` |
| 15 | Only ever a **draft** | true | `release.yml:99` (`--draft --verify-tag`); the `publish` job is the only one with `contents: write` (`:83-88`) |
| 43 | Triggers on any tag starting `v` | true | `release.yml:14` (`tags: ['v*']`) |
| 38-41 | Calendar tag `vYYYY.MM.DD`, heading is the tag without `v` | true | `release.yml:44`, `:48` (also accepts `[v...]`) |
| 20 | `proof` skips **only the test job** | true | `deploy.yml:128-130` skips only `test`; `static` (`:52`) and `build` (`:166-168`) always run; `deploy`/`smoke` conditions (`:224`, `:242`) ignore `test` |
| 23 | Push to `main`, merge commit with two parents | true | `deploy-proof.mjs:40-41`, `:46-48` |
| 24 | `HEAD^1` ancestor of `HEAD^2` | true | `deploy-proof.mjs:50-54` |
| 25 | Same tree | true | `deploy-proof.mjs:55-56` |
| 26 | `static`, `test (1)`-`(8)`, `build` success on `HEAD^2`, read with `gh api` | true | `deploy-proof.mjs:15-16`, `:28-33`, `:58`. Stricter than stated: only GitHub Actions' own runs count, and every run of a name must succeed (`:29-31`). Not added. |
| 28-29 | Anything else, any error and every manual run tests | true | `deploy-proof.mjs:9`, `:40`, `:62-63`; `deploy.yml:97-98`, `:130` (empty output runs tests) |
| 31 | If the shard count changes, change `SHARDS` | true | `deploy-proof.mjs:15`; matrix `deploy.yml:139`, `ci.yml:52` |
| 30 | "Static checks, build, headroom and the smoke check are unchanged" | **wrong (headroom)** | no workflow runs `headroom` (`grep headroom .github/workflows` is empty). Start-up size is held by `test/lazybuild.test.js`, budgets by `npm run build`. Removed from the sentence. |
| 30 | The `proof` job's log says which it was and why | true | `deploy-proof.mjs:70` |
| 63-64 | `release.yml` runs only typecheck, lint, anycheck, `npm test`, build | **incomplete** | also `scripts/series.mjs verify` (`release.yml:62-64`) and the private-edition guard (`:69-70`). Added. (`release.yml:3-4` comment says "same gate as deploy.yml": stale, a code comment, left alone.) |
| 69-70 | Release fails if the changelog section is missing or empty | true | `release.yml:52-55` |
| 77-78 | Draft appears with `dist.tar.gz` | true | `release.yml:71-72`, `:99` |
| 79-81 | Re-run, or delete and re-tag | true | `release.yml:23-25` (concurrency per ref); error text says "move the tag" (`:53`), same effect |
| 85 | `deploy.yml` has `workflow_dispatch` | true | `deploy.yml:6` |
| 88-90 | Revert pull request, merge commit, tests skipped only if its own CI passed on this exact tree | true | matches `CLAUDE.md:77-81` and `deploy-proof.mjs`. A revert PR that was behind `main` runs the tests (`:50-54`). |
| 90 | "roughly 10 to 15 minutes, see `docs/ci-timing.md`" | **bad pointer** | `docs/ci-timing.md` is about test worker-seconds and has no wall-time figure for a CI run. `CLAUDE.md:79` says about 12 minutes for a deploy. Pointer replaced. |
| 94-96 | Dispatch runs the whole pipeline for that ref; stale gate only on `refs/heads/main` | true | `deploy.yml:41`, `:67`, `:147`, `:183`; `proof` answers no off `main` (`deploy-proof.mjs:41`) |
| 97-98 | `github-pages` environment may restrict refs | cannot verify | `deploy.yml:231-233` names it; the setting is not in the repo |
| 118 | CI runs the smoke job at the end of every deploy | true | `deploy.yml:240-250` |
| 120 | `node scripts/smoke.mjs URL --commit SHA --retry-seconds 180` | true | `smoke.mjs:3`, `:98-99`; `deploy.yml:250` |
| 122 | Only GET | true | `smoke.mjs:4`, `:119` |
| 122-124 | Checks page, scripts, styles, preloads, every `precache.json` file, `sw.js`, manifest, `build.json` commit with retries | true | `smoke.mjs:5-11`, `:163-182`, `:194-206`, `:213-231` |
| 123 | Scans page, scripts, styles and manifest for words only the family set may say, via `bundlewords.mjs` | true, slightly narrow | `smoke.mjs:13`, `:53-55`, `:135` also scans `precache.json` and preloads; `bundlewords.mjs:1-6` lists smoke among its users. Harmless. |
| 124 | `npm run smoke` is the same script | true | `package.json` `"smoke": "node scripts/smoke.mjs"` |

## Found but not in the doc (no change made)

1. `smoke.mjs` also requires `clan-edition.html` to answer 404 (`smoke.mjs:185-192`, "the family page must not be public"). Not mentioned in RELEASING.md; harmless to leave.
2. **Merge queue and proof (cannot verify):** `ci.yml:13` runs checks on `merge_group`. `deploy-proof.mjs` reads checks on `HEAD^2` of the commit that lands on `main`. Whether that commit carries the required check runs when the queue lands it depends on GitHub's queue settings, which are not in the repo. If it does not, the tests simply run (fails closed), so the doc stays correct, but "usually skipped" may be rarer than it reads. Worth one look at a real deploy log.
3. No tag exists (`git tag` is empty) and `CHANGELOG.md:7` is still `[Unreleased]`: the release steps remain a procedure nobody has run (same as the 2026-12-10 review).

## Revert-pull-request procedure that `CLAUDE.md:81` points to

`docs/RELEASING.md:88-91` has it: `git revert -m 1`, a pull request, merged on green with **Create a merge commit**, normal deploy, smoke. Consistent with `CLAUDE.md:75-81` and with `deploy-proof.mjs` (a direct push to `main` always runs the tests, line 48). It does not say to **watch** the revert's deploy; `CLAUDE.md:80` does. Not added.

## Items for the owner (listed, not decided)

No privacy or legal wording was touched. The 2026-12-10 owner items (the pre-release checklist, whether tag releases are still wanted, `headroom` as a gate) still stand. Related: `CLAUDE.md:35` calls `headroom` a gate but no workflow runs it.

## Changes in this PR (`docs/RELEASING.md` only)

Line 30: `headroom` removed from the "unchanged" list. Line 63-64: the word-set seal and private-edition guard added to what `release.yml` runs. Line 43: says the workflow does not check the commit is on `main`. Line 90: pointer to `docs/ci-timing.md` replaced.
