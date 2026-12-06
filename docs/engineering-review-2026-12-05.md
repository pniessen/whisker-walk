# Engineering review 5, 2026-12-05 (main at ddfdeeb), and what was done about it

A read-only review of `main` at ddfdeeb, written by a review agent and checked against the code, then a pass that
fixed what it could on branch `claude/sweet-cannon-nlsr1d`. This page is the one prioritized list for this review
and the open items of the four reviews of 2026-11-27 (`engineering-review-2026-11-27*.md`) and the security audit
(`security-audit.md`), with the state of each.

**Verdict.** Healthy: the CI gates and ratchets hold, the database is closed to direct access (every read and write
goes through vetted functions), and the CSP and the escaping scan work. The weak spot was cloud sync: the catch-up's
base outlived its link and a timed-out push could be counted twice, so counters could double and paws could drop,
and the merge then went up to every linked device. Start-up size is the other pressure (708.8 of 720 kB at ddfdeeb; 701.7 after the latest main).

Effort: S under an hour, M about half a day, L more. "Owner" means CLAUDE.md asks the owner before it merges.

## Done on this branch

| Priority | Finding | Fix | Where |
|---|---|---|---|
| 1 | **#1 HIGH** The sync base outlived the link: after unlink, a new Save to cloud, a Load from cloud or a restored backup, the next push merged against the old base (counters 2 x local - base, paws down) | The base carries its link's code; catkey.js forgets it whenever the link or the save is replaced | `src/catkey.js`, `src/game/catsync.js`, `src/game/cloudsync.js`, `src/progression.js` |
| 2 | **#2 HIGH** A push that timed out could still be stored; the next push merged the device's own payload as another device's | The base keeps unanswered pushes (revision, signature): one found in the cloud is taken as saved; one that may lie underneath means merging with no base | `src/game/catsync.js` |
| 3 | **#4 MED** Load from cloud ignored a failed undo copy and loaded saves this build cannot read (a blank cat) | Refuses an unreadable or newer save before writing; refuses without the undo copy; rolls back a failed load; the preview says "update first" | `src/progression.js`, `src/game/cloudsync.js` |
| 4 | **#5 MED** Two tabs: the stale one wrote its older copy over the other's walks | A tab that sees another tab save this player's save stops writing and shows a reload card (lazy, 0.55 kB) | `src/othertab.js` |
| 5 | **#8 MED** deploy.yml skipped `cycles` and `fnlength` and had no job time limits | Same scripts and limits as ci.yml; the test now compares the two files both ways | `.github/workflows/deploy.yml`, `test/ciworkflow.test.js` |
| 6 | **#14 LOW / audit F10** iOS handed any outside navigation, from any frame, to Safari, Mail or the phone | Only a tapped link in the main frame leaves the app (not compiled here: build in Xcode) | `ios/WhiskerWalk/` |
| 7 | **#16 LOW (part)** keepalive.yml had the default token | `permissions: {}` and a 5-minute limit | `.github/workflows/keepalive.yml` |
| 8 | **#17 LOW** only `.env.local` was ignored | Every `.env*` but `.env.example` | `.gitignore` |
| 9 | **#18 LOW (part)** stale docs | SESSION-HANDOFF (keepalive, where the SQL lives), security-settings (the ruleset's required checks, CodeQL included), README (Node 26, a dead link, the editions heading), pin-tests (dated counts) | `docs/`, `README.md` |
| 10 | **Review 1 F6** a failed prefetch was never retried | Fetched again once when the browser is back online (main had meanwhile stopped prefetching the big places, 907faca) | `src/game/areaload.js` |
| 11 | Seven small fixes by a helper agent | See "Helper batch" below | |

## Helper batch

| Finding | Fix | Where |
|---|---|---|
| **#13 LOW / audit F3** colony names from the server skipped the blocklist | `safeRemoteName` for the partner, joiner and inviter names (same fallbacks; the sanitizer's shape is unchanged, only a blocked name now reads as the fallback). `KNOWN_FINDINGS` is now `[]` | `src/colony.js` |
| **#11 LOW** walk teardown freed only `material.map`; the Market facade's emissive canvas leaked every walk | `freeMaterialMaps` frees all eleven texture slots once each, skipping shared `surface:` textures as before | `src/render/freemaps.js`, `src/game/walkend.js` |
| **#12 LOW / review 1 F5** per-frame allocations | A scratch vector in the stray wander; the critter loop walks the live list by index | `src/straycats.js`, `src/critters.js` |
| **#15 LOW (client part) / audit F5** dead table-select fallbacks that built a filter string | Removed: profiles and friendships are read through the RPCs only (RLS denies the tables) | `src/cloud.js` |
| **Audit F4** local HTML escapers | The one `escapeHtml` (same output) | `src/ui/holidayflair.js`, `src/ui/denshopview.js` |
| **Review 4 D1** copies of `mulberry32` | `render/ambient.js` uses `rng.js`'s (identical on 2,010 seeds x 50 draws). Three copies stay on purpose: two lazy chunks (an import would split start-up) and the reef lab's import boundary; a test holds the jobs copy equal | `src/render/ambient.js`, `test/rng.test.js` |
| **#19 LOW / review 1 F7, F8** brittle tests | Journal blocks found by their first id, not by position; one shared stable-hash helper for four tests | `test/progression.test.js`, `test/farmjobs.test.js`, `test/helpers/stablehash.js` |

Baselines lowered where counts fell: filesize `src/render/ambient.js` 824 to 814, fnlength `createDenShopView` 333 to 332.

## Open, and why

| Priority | Finding | Why not done here | Effort |
|---|---|---|---|
| A (done: `docs/save-format.md`) | **#3 MED** An older build (the nightly iOS bundle, a tab left open) drops content it does not know and pushes the result; choice fields can reset on the newer device | Needs a save-format number in the payload and a gate in the catch-up: a change to the save shape, so **owner** first. Suggested design: a `format` integer bumped when the catalogue or fields grow; a build that sees a higher one pauses its pushes and says "update the game"; unknown keys and ids are carried through the merge | M, owner |
| B | **#7 MED** Co-walk rooms: 4-letter codes from `Math.random` on a public Realtime channel, so a guessed code shows pet names and lets a stranger join | Private channels need Realtime authorization on the live project (a database change), and longer codes change what children type: **owner** decision. Suggested: 6 characters from `crypto.getRandomValues`, a private channel with a join token from an RPC, the host sees who joined | M, owner |
| C | **#15 LOW** 13 older database functions are still executable by PUBLIC and authenticated | A new migration with the revokes: DDL, **owner** applies it. (The dead client fallbacks it pairs with are removed, in the helper batch.) | S, owner |
| D | **#18 LOW (part)** `PRIVACY.md` appendix items 4, 5 and 9 are out of date | Privacy wording is the **owner's** promise to families | S, owner |
| E | **#6 MED** start-up was 708.8 of 720 kB after about 15 small re-records in a week (701.7 after the latest main) | A real claw-back means moving a large start-up module to a lazy stage, with a per-module size breakdown first. Rule worth adopting now: a re-record of `startup-kb.json` comes with an equal move to a lazy stage | L |
| F | **#9 MED** Functions of 1,000 to 2,700 lines (`createWalkLifecycle`, `startWalk`, `init`), `progression.js` at 3,325 lines | Split `progression.js` into sanitize, catalogue and backups modules behind re-exports; table-drive `walk.js`'s per-area wiring. Large, and conflicts with the beauty passes in flight | L |
| G (done: `docs/save-format.md`) | **#10 LOW** "the side saved later wins" compares the cloud's save time with *now*, so this device nearly always wins a choice both changed | Needs the time of the last local change, which the save does not hold: a save-shape change (**owner**), or a device-side key written on every save | S-M |
| H | **#16 LOW (part)** `release.yml` gives `contents: write` to `npm ci` and the tests | Split into a read-only build job and a publish job that downloads the build; needs the artifact actions at a version this repo has not pinned yet, and a tag run to prove it | S |
| I | **#4 (part)** `backUpUnreadable` keeps the first unreadable save and lets a second one be written over | Rare (two unreadable saves in a row); the fix touches the start-up load path | S |
| J | **Review 2b G6** shared fetch-mission module | A refactor across the job files; no bug | M |
| K | **Security audit F8** `?soak=1` works in production builds | By design: the soak boxes run production builds; the seam is read-only and pinned | - |
| L | **RELEASING.md** checklist (iOS under the CSP, Realtime over wss, Safari and the service worker, the live project against the migrations) | Device and live checks: the owner's | - |

## Checks

On the branch after the merge of main: typecheck, lint, anycheck, filesize, cycles and fnlength pass; a production
build passes its budgets, and start-up is 0.27 kB above main's figure (inside the 0.5 kB slack). Full suite (`npx vitest run`) on the merged branch: 1,359 files, 28,201 tests passed, 61 skipped, 4 failed.
Two failures were older tests that pinned the behaviour #4 changes. One expected a newer build's save to load as a
blank cat; the other expected Load from cloud to go ahead when its undo copy cannot be written. Both now assert the
new rule: refused, this device's save kept, play goes on. The other two, the start-up figure in `lazybuild.test.js`
and `privateedition.test.js`'s `familyflag` chunk, fail the same way on an unchanged build of the latest main in this
environment (701.58 against a recorded 698.78 + 0.5), so they are not from this branch, which adds 0.18 kB to
start-up. They may come from this environment's build rather than main itself (main's own deploy runs were green);
worth a look on the build box.
