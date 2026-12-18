# The four engineering reviews of 2026-11-27: what is still open (checked 2026-12-17)

One row per finding of `engineering-review-2026-11-27.md` (review 1, F1-F12), `...27b.md` (2b, G1-G10), `...27c.md` (3) and
`...27d.md` (4), read against `main` on 2026-12-17. Status words: **DONE** (the fix is in the tree), **PARTLY**, **OPEN**,
**OWNER** (waits for the owner's yes), **INFO** (a measurement or a note, nothing to build). Nothing was run: each row was found
by reading or grepping the code, so "not re-opened" means the earlier note was trusted. `engineering-review-2026-12-05.md` folded
several in already; its rows are cited. The reviews' own "Suggested briefs" map to the finding ids named in them.

## Review 1 (F1-F12)

| Finding | Status today | Evidence |
|---|---|---|
| F1 failed stage download cannot retry | DONE | `.catch((e) => { loading = null; throw e; })` at `src/world/reefstages.js:15`, `crystalstages.js:16`, `moonstages.js:28`; `test/stageretry.test.js` |
| F2 stale heavy-test list | DONE (redo every few rounds) | `test/heavy.js:31-34` (reeflabshow, reefridelive, marketlive), `:73` catdrape, `:65` dencats-den, `:109` holidaywear, `:50` housegame; `scripts/heavycost.mjs`. Seconds not re-measured today |
| F3 CI cancels runs, shards wasted | DONE | `.github/workflows/deploy.yml:13-16,133-135` (per-job groups), stale checks at `:43,69` |
| F4 a new `state.*` key must survive the sanitiser | DONE | `test/savekeys.test.js:33` (`SENTINELS`) |
| F5 per-frame allocation in critters, straycats, crystallife | PARTLY | the 12-05 doc fixed the stray wander and the critter loop; `src/critters.js` still has 3 `.clone()`, `src/straycats.js` 1; `src/world/crystallife.js:64,114` build colours (build time or per frame: not traced); `_bright` scratch exists at `:432`. No allocation-counter test |
| F6 prefetch retry and data saver | PARTLY | retry on `online`: `src/game/areaload.js:22` (12-05). No `saveData` check anywhere in `src/` (moot for the big places: `src/bootprefetch.js` only fetches her own place and the den) |
| F7 absolute `JOURNAL_TYPES.slice` pins | DONE | 12-05 doc, helper batch (#19) |
| F8 platform-dependent hashes | PARTLY | `test/helpers/stablehash.js` used by 4 tests (12-05). 48 other test files still call `createHash` directly and no scan test requires the helper; whether they hash floats is not checked |
| F9 hot files (progression.js, walk.js) | DONE | `src/progression.js` 202 lines with `src/progsanitize.js`; `src/game/walk.js` 1,040 lines with `src/game/walkend.js`, `walknet.js` |
| F10 one word-table helper and one banned-word test | PARTLY | the one test exists: `test/allwords.test.js`, plus `test/alltext.test.js`. The `defineWords` helper (`src/wordtable.js`) does not exist; the scan does not need it |
| F11 53 `verify-*.html` in the root | DONE | none left in the root; pages are in `tools/verify/` |
| F12 184 worktrees | OWNER | `scripts/prune-merged-worktrees.mjs` and `test/prune-worktrees.test.js` exist; `git worktree list` shows 585 entries today; `--apply` is the owner's call |
| Sec. 2: 44 px touch targets | DONE | `test/touchlint.test.js` (KNOWN list empty) |
| Sec. 2/5: bumping `WALK_ON` strands older partners | DONE | `src/gatecross.js:35-36` (`WALK_ON = 2`, `WALK_ON_MAP = 1`: a way asks for the version it needs) |
| Sec. 3 lessons for the standing rules | INFO | not checked whether all six are in CLAUDE.md or the brief template |

## Review 2b (G1-G10)

Review 3 (`engineering-review-2026-11-27c.md:3,41`) records G1, G2, G3, G4, G5, G7, G9 and G10 as closed. Spot checks:
`test/areacoverage.test.js`, `test/savekeys.test.js`, `test/fixtures/startup-kb.json` (kb plus slack 0.5), `STAGED_AREAS` at `scripts/buildjson.mjs:118`.

| Finding | Status today | Evidence |
|---|---|---|
| G1, G2, G3, G4, G5, G7, G9, G10 | DONE | as above (G7 and G9 not re-opened) |
| G6 fetch-mission near-copies (Snowville, Treehouse, Jungle) | OPEN | no `src/world/fetchmission.js`; listed as J in the 12-05 doc |
| G8 no headroom on Reef A, Moon A, Fair | DONE | `docs/headroom.md` (Moon A 52.1 of 65, Reef A 46.7 of 65 on 2026-12-11); the Fair has stages: `src/world/fairstages.js`, `scripts/buildjson.mjs:136` (ceiling 80) |

## Review 3

| Finding | Status today | Evidence |
|---|---|---|
| P1 draw budget leaves out the walk's life | DONE | `test/lifebudget.test.js`, `test/helpers/lifebudget.js` |
| P2 worst-spot ratchet and River weight | DONE | `docs/river-worst-spot.md`; lower bounds gone and rows in `test/fixtures/area-budgets.json` (per review 4, `engineering-review-2026-11-27d.md:63`, not re-opened) |
| O1 no co-walk version handshake | DONE | `partnerOlder`, `unknownPlaceFrom`, `COOP_PROTO` in `src/game/lobby.js` (imported at `src/game/rooms.js:25`); lines in `src/coopversionwords.js:7` |
| L1 service worker page load has no timeout | DONE | `public/sw.js:89` (`NAV_TIMEOUT = 4000`), `:294-311` |
| L2 first install is unbounded parallel | DONE | `public/sw.js:90,134` (`pool(..., PRECACHE_PARALLEL)`) |
| A1 touch targets | DONE | `test/touchlint.test.js` |
| S1 scan every text file | DONE | `test/alltext.test.js` (`KNOWN_HITS` at `:55`) |
| T1 `budget.test.js` merge hotspot | DONE | rows in `test/fixtures/area-budgets.json`, `scripts/recordbudgets.mjs` |
| C1 CI runs only on push to main | DONE | `.github/workflows/ci.yml:12` runs on `pull_request`; deploy.yml has per-job groups |
| P3 per-frame allocation, `crystallife.js` first | OPEN (low) | same as F5; `src/world/crystallife.js:64,114,329` not traced to `update()` |
| Q1 six areas without a place picture | DONE | `public/places/` has jungle, moon, reef, crystal, treehouse and snowville |
| R1 privacy scan cannot run in CI | OPEN (low; the wording is the owner's) | no `privacy-scan` in `.github/` or `package.json` |
| R2 no personal data in URLs | DONE (closed in the review) | n/a |
| D1 verify pages in the root | DONE | moved to `tools/verify/` |
| D2 `FLAGS` table and prefetch list | OPEN (low) | prefetch moved to `src/bootprefetch.js`; no flag table in `src/` |
| D3 hot files | DONE | see F9 |
| K1 wall-clock timing in tests | INFO | the 18 / 15 / 7 file counts were not recounted |
| K2 re-recording churn | PARTLY | start-up pin fixed (`startup-kb.json`); journal page counts and series fixtures not re-checked |

## Review 4

| Finding | Status today | Evidence |
|---|---|---|
| B1 three downloads within 1 kB of their ceiling | DONE | `docs/headroom.md` (2026-12-11), `src/world/fairstages.js`; ceilings not raised |
| T1 stale heavy table (catdrape, dencats-den, holidaywear, housegame) | DONE | `test/heavy.js:50,65,73,109` |
| C2 CI-tail concurrency | DONE | `deploy.yml:13-16` (no workflow-level group; `deploy` alone is `cancel-in-progress: false`, `:226-228`) |
| T2 per-test timeouts for cases over 15 s | PARTLY | `test/reeflabshow.test.js:173,205` carry 120 s; `catdrape.test.js` has one; the other cases over 15 s are not listed or checked |
| T3a Seaside `toBe(34157)` | DONE | `test/budget.test.js:654` ("an upper bound, not an exact pin") |
| T3b grass tolerance ratchet (stop at 0.08) | INFO | `test/grass.test.js:832` still 0.075; no new bump seen |
| H1 area headroom (triangle-neutral only for Gorge, Woods, Pines) | OPEN (docs) | no "triangle-neutral" note in `docs/beauty-backlog.md` |
| D1 `floorbeauty.js` merge | OPEN (by design: wait for a fourth floor) | `src/world/floorbeauty.js` absent |
| D1 two `mulberry32` swaps | PARTLY | `render/ambient.js` swapped (12-05); `reeflabhull.js:10` kept on purpose; the copy at `holidaydecor.js:77` remains, not judged |
| R1 worktrees, stash, `-cloud` branches | OWNER | 585 worktrees, 4 stashes; see F12 |
| R2 pictures in the repository | INFO | `tools/verify` is 691 entries, 11 MB today (the review said 247 files, 45 MB): re-check the policy before acting |
| K1a start-up slack | DONE | `test/fixtures/startup-kb.json` (`slack`), used at `test/lazybuild.test.js:165-166` |
| K1b one fixture for "places open to two cats" | OPEN (unverified) | `src/coop/table.js`, `test/coopseam.test.js` not re-read |
| Deploy: a stale run leaves a green check and no summary line | OPEN (low) | no `GITHUB_STEP_SUMMARY` in `deploy.yml` |
| Deploy: the stale block is pasted three times | OPEN (low) | `deploy.yml:43,69` and the build job |

## Five most worthwhile still-open findings

1. **F8 / K2, raw hashes in tests**: job "stablehash-scan": a test that fails when a test file hashes floats without `test/helpers/stablehash.js`; then move the callers that need it.
2. **G6, fetch-mission**: job "fetch-mission": shared `src/world/fetchmission.js` for Snowville, Treehouse and Jungle, stage growth at most 0.2 kB each.
3. **F5 / P3, per-frame allocations**: job "alloc-count": a test that counts `Vector3` and `Color` constructions over 600 frames in critters, straycats and crystallife, then hoist what it finds.
4. **T2, slow cases**: job "slow-case-timeouts": a 120 s timeout on every single case over 15 s in a fresh JSON report (`scripts/heavycost.mjs` can print them).
5. **F12 / R1, worktrees**: owner says yes, then a job runs `prune-merged-worktrees.mjs --apply`, drops the old stashes and deletes the merged `-cloud` branches.
