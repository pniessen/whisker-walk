# Releasing

## What "a release" means here

There are two separate things, and only one of them is a release.

- **Deploying** happens on its own. Every push to `main` runs `.github/workflows/deploy.yml`: a stale-run gate, the
  static gate, all the test shards (unless already proven, below), build, deploy to GitHub Pages, then a smoke check of the live site. Nobody has to do anything for the
  website to update. Do not look to a tag for deploys: a tag does not deploy anything.
- **A release** is a tag on a commit of `main` that is known to be good (the deploy and its smoke check passed). The
  tag is a bookmark: it names a state you can find again, roll back to, and describe in `CHANGELOG.md`. Pushing it runs
  `.github/workflows/release.yml`, which re-runs the checks, builds, and drafts a GitHub release carrying the matching
  changelog section and a `dist.tar.gz` of the build. It never deploys.

The release workflow only ever creates a **draft**. Nothing is public until you press "Publish release".

## When a deploy skips the tests

The pull request's CI has usually just run the whole suite on the very code being deployed, so the deploy does not run
it again (owner, 2026-12-10). The `proof` job (`scripts/deploy-proof.mjs`) skips **only the test job**, and only when
all of these hold:

- the run is a push to `main`, and the pushed commit is a merge commit with two parents;
- `HEAD^1` (main before the merge) is an ancestor of `HEAD^2` (the pull request head contained main);
- `HEAD` and `HEAD^2` have the same tree;
- `static`, `test (1)` to `test (8)` and `build` all concluded success on `HEAD^2` (read with `gh api`).

Anything else runs the tests: a direct push (a revert pushed straight to `main` included), a squash or rebase merge, a pull
request that was behind `main` when merged, a missing, skipped, red or unfinished check, any error, and every manual
("Run workflow") run. Static checks, build and the smoke check are unchanged (no workflow runs `headroom`; the start-up size is held by a test and the build budgets by `npm run build`). The `proof` job's log says
which it was and why. The check list lives in the script: if the shard count changes, change `SHARDS` there too.

## Version convention

`package.json` says `0.1.0`. It is `private`, nothing is published to npm, and nothing reads that number, so it does
not mean anything. Leave it alone; do not bump it per release.

Use **calendar tags**: `vYYYY.MM.DD`, for example `v2026.11.29`. If you need a second tag on the same day, add a
counter: `v2026.11.29.1`. Why not semver: this is a game with one deployed copy and no API or library users, so
"breaking change" has no audience, and a date tells you at a glance how old a build is. The changelog heading for a
tag is the tag without the `v`: tag `v2026.11.29` reads the section `## [2026.11.29] - 2026-11-29`.

The workflow triggers on any tag starting `v`, on any commit: it does not check that the commit is on `main` or that its deploy passed, so step 1 is yours to keep. A semver tag would also work mechanically; pick one style and keep it.

## Steps

1. **Pick the commit.** It should be the tip of `main`, with its deploy run green and its smoke job passed. Start from
   an up to date checkout: `git switch main && git pull`.
2. **Run the checks locally** (the release workflow runs the same ones, but failing there leaves a tag to clean up):

       npm ci
       npm run typecheck
       npm run typecheck:nia
       npm run lint
       npm run anycheck
       npm run filesize
       npm run cycles
       npm run fnlength
       npm test
       npm run build
       npm run headroom       # size headroom after the build

   `release.yml` itself runs only `typecheck`, `lint`, `anycheck`, `npm test`, the word-set seal check
   (`scripts/series.mjs verify`), the build and the private-edition guard; the other gates are
   the ones `deploy.yml` already passed for the commit you picked.

3. **Update `CHANGELOG.md`.** Rename `## [Unreleased]` to `## [2026.11.29] - 2026-11-29` (the tag without `v`, then the
   date), and put a fresh empty `## [Unreleased]` above it. Mention anything a player would notice, especially a
   behavior change (like the Reef weather schedule shift) and anything that needs an owner action (SQL to run by hand).
   Land this on `main` through a pull request (`main` takes pull requests only) and let its deploy finish. The release workflow fails if the section for the tag is missing
   or empty.
4. **Tag that commit and push the tag:**

       git tag -a v2026.11.29 -m "v2026.11.29"
       git push origin v2026.11.29

   The tag must point at the commit with the changelog edit, not at the one before it.
5. **Watch the "Release" workflow** in the Actions tab. When it finishes, open the draft under Releases, read the notes
   and the attached `dist.tar.gz`, then publish it.
6. If the workflow failed before creating the draft, fix the cause, then either re-run the failed workflow run (same
   tag) or, if the fix needs a new commit, delete the tag (`git push origin :refs/tags/v2026.11.29`, `git tag -d
   v2026.11.29`) and tag the new commit. Never move a tag that has a published release.

## Rolling back the website

`deploy.yml` has a `workflow_dispatch` trigger and deploys the commit of the ref it is run on, so there are two ways
back. Prefer the first.

1. **Revert on main.** `git revert -m 1 <merge commit>` (or `git revert <bad commit>`) on a branch, open a revert pull
   request and merge it on green with **Create a merge commit** (`CLAUDE.md`, "Pull requests and merging"; `main` takes
   pull requests only). The normal deploy runs, the tests gate it (they are skipped only if the revert pull request's own CI passed on this exact tree, see above), the smoke check confirms the live site. Slow (a full CI run, roughly 10 to 15 minutes; `CLAUDE.md` says about 12 for a deploy)
   but it leaves `main` honest: what is on the site is what is on `main`.
2. **Re-run the deploy on an older commit.** In Actions, "Deploy to GitHub Pages", "Run workflow", and choose a branch or
   tag; or from a terminal `gh workflow run deploy.yml --ref v2026.11.28` (a tag is accepted by `--ref`).
   The whole pipeline runs for that ref, including the tests and the smoke check. Two cautions: while the site shows an
   old commit, `main` is ahead of it, and the next push to `main` deploys `main` again, undoing the rollback. And the
   stale-run gate only applies on `refs/heads/main`, so a run on a tag is never skipped as stale. Follow up with a revert
   on `main` so the two agree. The `github-pages` environment may also restrict which refs can deploy (Settings,
   Environments); if the run is rejected for the ref, add the tag pattern there or use the revert route.

An old commit's build uses today's `VITE_SUPABASE_*` secrets. If the rollback is because of a database change, the
database is not rolled back by any of this (`supabase/README.md`; SQL is run by hand).

### Reverting the per-cat skills change (cat stats step 3, PR #97)

A revert takes the code back but not the saves. The one-time per-cat conversion marks each save it has run on:
`catStatsSince` is its day written a century on (`2126-12-04`; `isConverted` in `src/catstats/held.js`, true from
`2100`). A save that carries the mark is never converted again.

While the change is reverted, the older code keeps the mark and goes on playing: skills work for every cat again, a
skill earned then is written on the walked cat's record only (one held only through a counter is written nowhere), and
the Long Leap counter can fill and show "Trial ready!". **So if the change is landed again, its mark must be new.**
With the same mark those saves would be skipped, and their other cats would lose the skills earned in between, and a
ready trial would disappear. Raise `CENTURY` to `200` and the `isConverted` threshold to `'2200'` (and the tests that
write a mark), so every save converts once more. Converting again only adds: it never lowers growth or removes a skill.

## Post-deploy smoke check

CI runs it for you at the end of every deploy (the `smoke` job). To run it by hand against the live site:

    node scripts/smoke.mjs https://pniessen.github.io/whisker-walk/ --commit "$(git rev-parse HEAD)" --retry-seconds 180

It only sends GET requests. It checks that the page serves, that every script, stylesheet and preload it names exists,
that every file in `precache.json` exists, that `sw.js` and the manifest are served, that the page, scripts, styles and manifest say nothing only the family's sealed word set may say (`scripts/bundlewords.mjs`), and with `--commit` that
`build.json` names that commit (it retries, because the Pages CDN can lag). `npm run smoke` is the same script.
Then take two minutes to play: open the site, start a walk, walk to another place.

## The iOS app is a separate track

A tag does **not** update the iPhone and iPad app. The app in `ios/` carries its own copy of the game, built with
`npm run build:ios`, signed with a free Apple ID, and it stops opening after 7 days unless refreshed. The refresh
(`npm run ios:refresh` by hand, `npm run ios:schedule` for the nightly job on the Mac) rebuilds from `main` and
reinstalls on each device. See `ios/README.md`. When a release changes anything the app depends on (the CSP, the save
format, the Supabase API), refresh the devices by hand after the release rather than waiting for the night, and check
one launches. The refresh looks up the website's deploy run for the same commit, so run it after the deploy is green.

## Checklist before merging the engineering branch

These were not proved in the sandbox where the work was done. Do them before, or immediately after, the first release.

- [ ] **iOS launch under the CSP.** The CSP meta lists `whiskerwalk://app` next to every `'self'` because `'self'` may
      not match the app's custom scheme, and that could not be tested without a device or simulator
      (`docs/csp.md`, "iOS app"). Run `npm run ios:refresh` (or `npm run build:ios` and run in the simulator), launch
      the app, and check that it gets past the splash and that Safari's Develop menu shows no CSP violations.
- [ ] **Live Supabase over `wss`.** The CSP adds the Supabase origin as both `https://HOST` and `wss://HOST`. The REST
      side was exercised against a stub, but the Realtime websocket handshake could not complete in the sandbox
      (`docs/csp.md`, "Not proved"). On the deployed site, open two browsers and start a walk together; look for
      violations in the console. Also confirm sign-in, cloud save and the cat code still work.
- [ ] **First run of the new CI.** The static gate (typecheck, lint, anycheck) before the shards is new, and so is
      `release.yml`. Watch the first `main` run all the way through to the smoke job; watch the first tag run too.
- [ ] **The Reef weather shift.** Expected, not a bug (see the changelog). Glance at the Reef on the deployed site.
- [ ] Safari/WebKit and the service worker under the CSP were also not exercised (`docs/csp.md`); open the site in
      Safari once, reload it, and go offline.
- [ ] The live Supabase project matches `supabase/migrations` (`supabase/README.md` records a read-only check on
      2026-11-29; whether 0001 to 0008 applied from scratch equals the live database is untested).
