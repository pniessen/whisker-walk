# Engineering review 5 (2026-12-05): which items are done on `main`

Checked 2026-12-18 against `main` at `f296804bd`, by reading and grepping the tree. Nothing was run against the live project, and no
suite was re-run for this page. One row per item of `docs/engineering-review-2026-12-05.md`: the 11 rows of "Done on this branch",
the 7 of "Helper batch", and the open items A to L. The first pass is pull request #161 (branch `claude/sweet-cannon-nlsr1d`, merged).
Items the four reviews of 2026-11-27 already settled are cited to `docs/engineering-reviews-2026-11-27-status.md`, not redone.
The 2026-12-17 read of items A to L is pull request #1541 (`review-engineering-review-5-status-1217`); this page re-checks it.

Verdict words: **DONE**, **PARTLY**, **OPEN**, **OWNER** (waits for the owner's yes or action).

## "Done on this branch" (priority 1 to 11)

| # | Item | Verdict | Evidence |
|---|---|---|---|
| 1 | #1 sync base outlived its link | DONE | `forgetSyncBase` (`src/catkey.js:27`), called when the link code or secret changes (`src/catkey.js:74`); the base carries `code` (`src/game/catsync.js:68`) |
| 2 | #2 a timed-out push counted twice | DONE | the base keeps unanswered pushes as `sent` (`src/game/catsync.js:68`) and a merge with no base when one may lie underneath (`:96-138`). Related later fixes: #747, #1025, #1027 (merged) |
| 3 | #4 Load from cloud ignored a failed undo copy / unreadable save | DONE | `NEWER_SAVE_MESSAGE` and `UNSTORED_MESSAGE` refusals in `src/game/cloudsync.js:73,284,356` |
| 4 | #5 two tabs overwrite each other | DONE | `src/othertab.js`; `test/othertab.test.js`; a follow-up, #165, merged |
| 5 | #8 `deploy.yml` skipped `cycles` and `fnlength`, no time limits | DONE | `.github/workflows/deploy.yml:92-94` (cycles, fnlength), `timeout-minutes` at `:29,56,103,132,170,244`; `test/ciworkflow.test.js` compares it with `ci.yml` |
| 6 | #14 / audit F10 iOS opened any outside navigation | DONE | `ios/WhiskerWalk/GameViewController.swift:279-280` passes `tapped:` (`.linkActivated`) and `mainFrame:` to `NavigationRule.decide`. Not compiled here (Xcode). Same as `docs/security-audit.md` row 10 |
| 7 | #16 (part) `keepalive.yml` default token | DONE | `.github/workflows/keepalive.yml:44` (`permissions: {}`), `:49` (5 minutes) |
| 8 | #17 only `.env.local` ignored | DONE | `.gitignore:11-16` (`.env`, `.env.*`, `!.env.example`) |
| 9 | #18 (part) stale docs | PARTLY | README says Node 26 (`README.md:9`); `docs/SESSION-HANDOFF.md:40` names keepalive; `docs/security-settings.md:33` lists the required checks. The `PRIVACY.md` part is item D below |
| 10 | Review 1 F6 failed prefetch never retried | PARTLY | retry on `online`: `src/game/areaload.js:21-22,63`. No `saveData` check (11-27 status, Review 1 F6) |
| 11 | Seven small fixes by a helper agent | DONE | the seven rows below |

## Helper batch

| Item | Verdict | Evidence |
|---|---|---|
| #13 / audit F3 colony names skipped the blocklist | DONE | `safeRemoteName` at `src/colony.js:436,580`; `KNOWN_FINDINGS = []` at `test/htmlsink.scan.test.js:16`; `docs/security-audit.md` row 3 |
| #11 walk teardown freed only `material.map` | DONE | `src/render/freemaps.js`, called from `src/game/walkend.js:11`; `test/docks.test.js:12,582` |
| #12 / review 1 F5 per-frame allocations | PARTLY | stray wander and critter loop fixed; `.clone()` still in `src/critters.js` and `src/straycats.js`; `crystallife.js` not traced (11-27 status, F5 and Review 3 P3) |
| #15 (client part) / audit F5 dead table-select fallbacks | DONE | `src/cloud.js` has no `select(` call left; `docs/security-audit.md` row 5 |
| Audit F4 local HTML escapers | DONE | `src/ui/holidayflair.js:10` imports `escapeHtml`; `docs/security-audit.md` row 4 |
| Review 4 D1 copies of `mulberry32` | PARTLY | `src/render/ambient.js:6` uses `rng.js`; `test/rng.test.js:3` holds the jobs copy equal. A copy at `holidaydecor.js:77` remains, not judged (11-27 status, Review 4 D1) |
| #19 / review 1 F7, F8 brittle tests | PARTLY | `test/helpers/stablehash.js`, used by 4 tests. F7 DONE; F8 PARTLY, because other tests still call `createHash` directly (11-27 status, F7 and F8) |

The two baseline lowerings in the original page (filesize `src/render/ambient.js`, fnlength `createDenShopView`) both held: neither file is
listed in `scripts/filesize-baseline.json` or `scripts/fnlength-baseline.json` today.

## Open items A to L

| Item | Verdict | Evidence |
|---|---|---|
| A #3 older build drops unknown content | DONE | `SAVE_FORMAT` in `src/saveformat.js`; rules in `docs/save-format.md` |
| B #7 co-walk rooms, 4-letter codes | OWNER (code done) | six-character private rooms with a host kick: `src/net.js:64-70,578,693`, `supabase/migrations/0010_coop_rooms_private.sql`; PR #191 says "needs migration 0010 applied first". The tree cannot show that the owner applied it |
| C #15 13 old functions still executable | OWNER (migration written) | `supabase/migrations/0009_revoke_old_functions.sql` (18 functions), PR #182; applying is the owner's |
| D #18 (part) `PRIVACY.md` appendix items 4, 5, 9 | OWNER | privacy wording; `docs/PRIVACY.md` appendix lines 281, 282, 286 still carry open parts (see #1541) |
| E #6 start-up size | PARTLY | 620.26 kB with slack 0.5 against the 720 kB ceiling (`test/fixtures/startup-kb.json`); start-up diets #267, #414, #848 merged. The "a re-record comes with an equal move" rule is not in `CLAUDE.md` |
| F #9 giant functions and `progression.js` | PARTLY | `src/progression.js` split into `prog*.js` files (202 lines); `createWalkLifecycle` (941) and `startWalk` (346) still baselined in `scripts/fnlength-baseline.json:2-3`; `src/game/walk.js` is 1,040 lines. Walk-split review: #931. 11-27 status, F9 |
| G #10 "side saved later wins" | DONE | `docs/save-format.md` |
| H #16 (part) `release.yml` write token | DONE | read-only `build` job and a `publish` job, PR #190. A real tag run as proof: none seen in the tree |
| I #4 (part) `backUpUnreadable` | DONE | `src/progbackups.js:115`, `src/savebackupring.js:19`, PR #190 |
| J Review 2b G6 shared fetch-mission module | OPEN | `src/world/fetchmission.js` does not exist (11-27 status, G6) |
| K audit F8 `?soak=1` in production | DONE (by design) | `src/soakseam.js`, `test/soakseam.test.js`; `docs/security-audit.md` row 8 stands |
| L `RELEASING.md` device and live checklist | OWNER | unticked boxes in `docs/RELEASING.md` (iOS under the CSP, Realtime over `wss`, Safari and the service worker, live project against the migrations) |

## What is left

- **Owner:** B and C (apply 0010 and 0009 to the live project, if not done), D (privacy wording), L (device and live checks).
- **Buildable:** J (fetch-mission), the rest of F (`createWalkLifecycle`, `startWalk`), the per-frame allocation count (#12), the raw `createHash` calls in tests (#19), and the start-up rule in `CLAUDE.md` (E).
- **Not re-checked:** the "Checks" section of the original page (1,359 files, 28,201 tests) is the state of 2026-12-05.
