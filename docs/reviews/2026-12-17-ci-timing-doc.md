# Review: does `docs/ci-timing.md` still match the CI shards and the test cost tables?

Checked 2026-12-17 at `11d9890b7`. Doc line numbers are those of `docs/ci-timing.md` before this PR (148 lines, last edited
2026-12-11 in `b2982f3dd`). Prior review: `docs/reviews/2026-12-11-ci-timing-doc.md`.

## How it was checked

- **Read:** `docs/ci-timing.md`, `.github/workflows/ci.yml`, `deploy.yml`, `nightly-full.yml`, `test/heavy.js`, `scripts/heavycost.mjs`.
- **Run:** a throwaway `node` import of `test/heavy.js` (row counts, costs, every listed file against `git ls-files test`).
- **Not done (as briefed):** no cost-table re-record, no CI-log download. So the 2026-12-11 finding that `--ci` reads no per-file
  lines was **not re-tested**; it stands as last reported. The spread figures were not re-measured.

## Claims

| Claim (doc line) | Verdict | Evidence |
|---|---|---|
| `HEAVY_COST` holds 71 files (18) | **true** | `test/heavy.js:28` array has 71 rows, no duplicates. |
| 18 of them at or under 15 (18) | **true** | 18 rows with cost <= 15 in `HEAVY_COST` (`heavy.js:28-104`). |
| `MID_COST` went 181 to 168 (167 on 2026-12-11) (19) | **true** | `heavy.js:105` array has 167 rows today; none is over 15. |
| 181 rows in `MID_COST` at the afternoon table (47) | **true as history** | Dated 2026-12-10; the evening line at 19 gives the later figures. |
| `HEAVY_COST` files over about 15 s: 71 (46) | **true as history** | Count unchanged; the cost figures themselves are the evening ones. |
| `LIGHT_COST` is 1 (48) | **true** | `heavy.js:279`. |
| Units x 0.863, about 0.8 after the evening; `gorge.test.js` is 31 (49) | **true** | `heavy.js:5-6` says "about 0.8"; `gorge.test.js` is 31 in `HEAVY_COST`. |
| Every file in both tables exists | **true** | All 238 names resolve to a tracked `test/` file. |
| Files named in the "What changed" list (91-96): catdrape, dencats-den, holidaywear, housegame, crashhunt.reef/.moon, reefsealride, coopseats, coopchunk, lighthousekitten | **true** | All exist as `test/*.test.js`. |
| `treehousebeauty19` and `treehousebeauty20` (94-95) | **stale** | Neither file exists any more. Doc now says "(file since removed)". Not in either table. |
| Top-15 files (104-118) | **true as history** | All 15 names still exist (`fightcamworld.pines`, `fairshow.people` etc.). The seconds are the 2026-11-29 loaded run, so differ from today's costs (for example `fairgames` 26, `housecamera` 81 in `heavy.js`); the section says it is that run. |
| Shard count is 8 (42) | **true** | `ci.yml:52` list 1-8, `ci.yml:60` `--shard=${{ matrix.shard }}/8`; `deploy.yml:139,162`; `nightly-full.yml:22,32`. Pinned by `test/ciworkflow.test.js:48-50`. |
| `test` no longer needs `static` in `ci.yml` or `deploy.yml`; in deploy it needs `[gate, proof]` and `build` waits for `static` and `test` (83-84) | **true** | `ci.yml:43-44` comment, no `needs` on `test`; `deploy.yml:129` `needs: [gate, proof]`; `deploy.yml:167` build `needs: [static, proof, test]`. |
| "`test` now needs `[gate, static]`; `build` needs `[static, test]`" (88-90) | **stale, flagged** | Doc marks it "the first version" (83-85), and `deploy.yml:129,167` differ. Left as flagged history. |
| Critical-path note flagged out of date (142) | **true** | Shards start with `static` (`ci.yml:43-44`). |
| Minimum-seconds argument, default 20 (97-98) | **true** | `heavycost.mjs:20,152`. |
| Script names `scripts/heavycost.mjs` and its `--ci --write` form exist (24) | **true** | `heavycost.mjs:3-5` header, `:151` `--ci`. |
| `--ci` does not work on current logs (27-30) | **unchecked** | Briefed not to download logs. No change to `ci.yml` (`:60` unchanged) or `vite.config.js` reporter (`:218` is coverage only) suggests it was fixed; treat as still open. |
| Other docs named: `docs/engineering-review-2026-11-27d.md` (67) | **true** | File exists. |
| Spread tables (9-13, 55-56, 129-130) | **unchecked** | History, not re-measured. |
| "about 1240-1270 files" (44); "all 1071 test files" (123) | **true as history** | Today `git ls-files test` has 1319 `*.test.js` files; both figures are dated. |

## Fixes applied to `docs/ci-timing.md` (text only)

1. The two removed files marked "(file since removed)".
2. One line at the shard count: all three workflows use 8, and the cost tables live in `test/heavy.js` (the doc's tables are shard sums). This closes two gaps from the 2026-12-11 review.

## Checked, nothing else found

- Row counts the brief asked about (71 and 167) match.
- No children's names or ages in the doc.

## Suggested follow-ups

1. `heavycost-ci-logs` (from the 2026-12-11 review, still open): re-run `node scripts/heavycost.mjs --ci` without `--write` on a machine with `gh`, to see if per-file lines are back.
2. `ci-timing-doc-trim`: fold the "Earlier" section (65-148) into a short history note.
