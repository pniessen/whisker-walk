# Review: docs/security-settings.md against the workflow files, 2026-12-17

Read-only review at `origin/main` (`304692315`). Compared the doc with `.github/workflows/*.yml` and `.github/dependabot.yml`.
No box was ticked; GitHub's settings pages cannot be seen from the repo.

## Verdict: doc was close; three small fixes made

## Checked and correct
- `static`, `test`, `build` are job ids in `ci.yml` with no `name:` (`ci.yml:25`, `:46`, `:63`); `shard: [1..8]` (`:52`), `--shard=N/8` (`:60`). So `test (1)` to `test (8)` is right.
- `CodeQL`: the workflow is named `CodeQL` (`codeql.yml:1`), the job is `analyze` (`:24`). Triggers include `merge_group` (`:11`).
- `.github/dependabot.yml` exists and is weekly (Monday) for `npm` and `github-actions`.
- `release.yml` triggers on `v*` tags only and deploys nothing; `deploy.yml` uses the `github-pages` environment (`:231`).
- Paths named in the doc exist: `.github/SECURITY.md`, `docs/RECOVERY.md`, `.github/workflows/{ci,codeql,release}.yml`.

## Changed
1. Dependabot line now names the Monday schedule and both ecosystems.
2. Required-checks line no longer says `CodeQL` is a job name in `codeql.yml` (the job is `analyze`); it says `test` is an eight-shard matrix.
3. The "do not require" line now also lists `release.yml`'s `build`, `nightly-full.yml` and `keepalive.yml` (the workflows folder gained them after the doc was written).

## Only the owner can verify on github.com
- Every unticked box (secret scanning, push protection, Dependabot alerts/security updates, private vulnerability reporting, default CodeQL setup off, Actions settings, `github-pages` environment, second owner).
- That ruleset "Protect main" lists exactly `static`, `test (1)`..`test (8)`, `build`, `CodeQL`, and merge method Merge commit.
- That `CodeQL` is posted on merge-queue refs (open question from the 2026-12-10 CI review).

## Not changed
`docs/PRIVACY.md`, `.github/SECURITY.md`, any promise wording, `src/`, `test/`, `scripts/`, baselines.
