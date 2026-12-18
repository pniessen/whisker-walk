# Engineering review 5, 2026-12-05 (main at ddfdeeb), and what was done about it

> **Status 2026-12-18.** The item-by-item read of this page against `main` is `docs/reviews/2026-12-18-engineering-review-5.md` (one row per
> item, with the evidence). The four reviews of 2026-11-27 have their own table, `docs/engineering-reviews-2026-11-27-status.md`. Short
> version: A, G, H, I, K done; B, C, D, L wait for the owner; E and F half done; J open. The page below is left as written, plus the
> "Status 2026-12-17" section at its end.

A read-only review of `main` at ddfdeeb, written by a review agent and checked against the code, then a pass that
fixed what it could on branch `claude/sweet-cannon-nlsr1d`. This page is the one prioritized list for this review
and the open items of the four reviews of 2026-11-27 (`engineering-review-2026-11-27*.md`) and the security audit
(`security-audit.md`), with the state of each.

**Verdict.** Healthy: the CI gates and ratchets hold, the database is closed to direct access (every read and write
goes through vetted functions), and the CSP and the escaping scan work. The weak spot was cloud sync: the catch-up's
base outlived its link and a timed-out push could be counted twice, so counters could double and paws could drop,
and the merge then went up to every linked device. Start-up size is the other pressure (708.8 of 720 kB at ddfdeeb; 701.7 after the latest main; 619.16 on 2026-12-17, see "Status 2026-12-17" at the end).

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
| F | **#9 MED** Functions of 1,000 to 2,700 lines (`createWalkLifecycle`, `startWalk`, `init`), `progression.js` at 3,325 lines (202 on 2026-12-17) | Split `progression.js` into sanitize, catalogue and backups modules behind re-exports; table-drive `walk.js`'s per-area wiring. Large, and conflicts with the beauty passes in flight | L |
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

## Status 2026-12-17

Read from the tree at `main` on 2026-12-17 (nothing was run against the live project). Numbers that moved since this
page was written: `src/progression.js` is **202 lines** (was 3,325; the split happened, see F), and the recorded
start-up figure is **619.16 kB** in `test/fixtures/startup-kb.json` (slack 0.5; was 701.7 of 720), so about 100 kB of headroom.

| Item | Status | Evidence |
|---|---|---|
| A | **Done** | The number is `SAVE_FORMAT` (15) in `src/saveformat.js`; the rules are in `docs/save-format.md` (table at the top). |
| B | **Done in code; the live step is the owner's** | Codes come from `crypto.getRandomValues` with no `Math.random` fallback (`src/net.js:64-70`); rooms are private channels (`src/net.js:578`, `private: true`), joined through `coop_room_join`, with a host kick (`src/net.js:693`). The server side is `supabase/migrations/0010_coop_rooms_private.sql`. Whether the owner has applied 0010 to the live project cannot be seen from the tree. |
| C | **Done in the repo; applying is the owner's** | `supabase/migrations/0009_revoke_old_functions.sql` carries the revokes (18 functions, not 13). `docs/SESSION-HANDOFF.md:79` says "Owner applies it"; the tree holds no record of it being applied (the live check in `supabase/README.md` is dated 2026-11-29, before 0009). |
| D | **Changed** | `docs/PRIVACY.md` appendix item 4 (line 281) now says the public reads closed on 2026-11-17, but still calls the rooms fix "being fixed now" (0010 exists). Item 5 (line 282) still lists the network-header check as open. Item 9 (line 286) now records the region; the postal-address gap stays open. Still the owner's wording. |
| E | **Number done; the rule is not recorded** | Start-up is 619.16 kB against the 720 kB ceiling (`test/fixtures/startup-kb.json`). No per-module breakdown, and no "a re-record comes with an equal move" rule in `CLAUDE.md` (it only says to move code to a lazy stage). |
| F | **Half done** | `progression.js` is split: `src/progsanitize.js` (682 lines), `src/progcatalogue.js` (518), `src/progbackups.js` (176) and ten more `prog*.js` files, with `src/progression.js` (202) in front. Still open: `createWalkLifecycle` is 941 lines and `startWalk` 346 (`scripts/fnlength-baseline.json`, both in `src/game/walk.js`, 1,040 lines). `init` (`src/main.js:142`) measures about 298 lines, under the 300 limit, and is no longer baselined. |
| G | **Done** | `docs/save-format.md` (its opening line names items A and G). |
| H | **Done** | `.github/workflows/release.yml` has a read-only `build` job (`:20-27`, artifact upload at `:74`) and a `publish` job with `contents: write` (`:83-88`) that downloads it (`:93`) and runs no repository code. Both artifact actions are pinned by commit. A real tag run to prove it: none seen in the tree. |
| I | **Done** | `backUpUnreadable` (`src/progbackups.js:115`) keeps the first unreadable save as main and stores later ones beside it as `more`, through `nextUnreadable` (`src/savebackupring.js:19`). |
| J | **Still open** | `src/world/fetchmission.js` does not exist; `snowvillemission.js`, `treehousemission.js` and `junglemission.js` are still separate files. No bug. |
| K | **Unchanged, by design** | `src/main.js:324` loads `src/soakseam.js` on `?soak=1`; the seam is read-only and pinned by `test/soakseam.test.js`. |
| L | **Still open, the owner's** | The unticked boxes are at `docs/RELEASING.md:138-155` (iOS under the CSP, Realtime over `wss`, Safari and the service worker, the live project against the migrations). |

The "Checks" section above is the state on 2026-12-05 and was not re-run for this note.
