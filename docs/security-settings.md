# Security settings: what the files can't switch on

Some protections are repository **settings** on github.com, not files. Only the repository owner can turn them on.
Checked off here means "someone looked at the page and it was on"; I (the assistant that wrote the rest) cannot see or
change these from the repo, so each box is yours to tick. Page names are GitHub's as of November 2026; if one has moved,
search Settings for the words in bold.

## Turn on (Settings > Advanced Security, or "Code security")

- [ ] **Secret scanning** and **Push protection**. Free on a public repository. Push protection blocks a push that
      contains a recognised key (a GitHub token, a cloud key) before it reaches the repo, which matters because this
      repository is public. (The Supabase *anon* key is public on purpose and is not a secret; the database password
      and any `service_role` key are, and must never be committed.)
- [ ] **Dependabot alerts** and **Dependabot security updates**. `.github/dependabot.yml` already schedules weekly
      version updates (Mondays, for both `npm` and `github-actions`); these two add an alert and an immediate pull request when a dependency has a known
      vulnerability.
- [ ] **Private vulnerability reporting**. It is what `.github/SECURITY.md` tells people to use.
- [ ] **Code scanning**: this repository has its own workflow (`.github/workflows/codeql.yml`). If GitHub's *default
      setup* for CodeQL is also on, switch the default setup off so the two do not run twice.

## Branch protection for `main` (Settings > Branches > Add rule, or Rulesets)

The pull-request checks in `.github/workflows/ci.yml` only protect `main` if merging requires them.

- [ ] Require a pull request before merging (even if you approve your own, it gives the checks a place to run).
- [x] **Require status checks to pass**: `static`, `test (1)` to `test (8)` (four until 2026-12-10), `build` and `CodeQL`
      (the names: `static`, `test` with its eight-shard matrix `[1..8]`, and `build` are the job ids in `ci.yml`, which sets no `name:`;
      `CodeQL` is the check the code-scanning app posts, while the job in `codeql.yml` is called `analyze`). Done 2026-11-29 in the ruleset "Protect main",
      which also blocks force pushes and deletion of `main`. It does not require branches to be up to date.
      With the merge queue, the queue entry's run counts as "green on the latest commit", and the ruleset's merge method
      must stay **Merge commit** (CLAUDE.md, "Pull requests and merging").
- [ ] Require branches to be up to date before merging.
- [x] Block force pushes and deletion of `main` (the same ruleset).
- [ ] Do **not** add the deploy workflow's jobs as required: they run after a merge. Likewise not `release.yml`'s `build`
      (it only runs on a `v*` tag) nor the schedule-only `nightly-full.yml` and `keepalive.yml`.

Until the box is ticked, `ci.yml` still runs on every pull request and shows red or green; it just cannot stop a merge.

## Actions settings (Settings > Actions > General)

- [ ] **Workflow permissions: read repository contents** by default (the workflows ask for more where they need it).
- [ ] **Fork pull request workflows**: require approval for first-time contributors. (`ci.yml` uses `pull_request`, so
      a fork's workflow gets no secrets either way.)
- [ ] The `github-pages` environment: restrict deployment to the `main` branch. Note: a release workflow on a `v*` tag
      (`.github/workflows/release.yml`) does not deploy, so this does not block it.

## Two owners

- [ ] Add a second owner to the repository, the Supabase organization and the Apple developer account (the iOS app), so
      one lost login is not the end of the game. `docs/RECOVERY.md` explains why.
