# Review: does docs/reports.md still match the crash and performance report code and queries?

Checked 2026-12-17/18 against `origin/main` (`5e7011fd7`). Read only: no query was run, no network, nothing against Supabase.
Compared `docs/reports.md` with `src/crashlog.js`, `src/perfupload.js`, `src/settings.js`, `supabase/queries/` (all 9 files),
`scripts/reports-summary.mjs`, `scripts/crashreports.mjs`, `scripts/perfreport.mjs`, `docs/telemetry.md`. Doc line numbers are before
this PR's edits. Earlier review: `docs/reviews/2026-12-11-reports-doc.md`.

| Doc line | Claim | Verdict | Evidence |
|---|---|---|---|
| 7 | switch `crashUpload`, on by default | true | `src/settings.js:63`; read at `src/crashlog.js:235` |
| 9 | crash columns: `id`, `kind`, `message`, `file`, `line`, `place`, `build`, `tier`, `couch`, `room`, `crumbs`, `count` | **incomplete** | `toRow`, `src/crashlog.js:187-192`, also sends `product` (line 7 mentions it, the list did not). Added. |
| 9 | message at most 140 characters | true | `CRASH_MESSAGE_MAX = 140`, `src/crashlog.js:24` |
| 9 | up to 8 crumbs | true | `CRUMB_SHOWN = 8`, `src/crashlog.js:26`, used at `:108` |
| 9 | at most 5 per session | true | `CRASH_UPLOADS_PER_SESSION = 5`, `:25`; enforced `:205`. Matches `docs/telemetry.md:165` |
| 9 | same failure from same build is one row (`id` primary key) | true | `seen.has(rec.id)` `:205`; PK in migration 0007 (not re-read) |
| 11 | perf columns `kind`, `time`, `device`, `memory_gb`, `app`, `build`, `place`, `rung`, `tier`, `median_ms`, `p95_ms`, `slow_share`, `thermal`, `low_power`, `draws`, `triangles`, `first_frame_s`, `first_walk_s`, `token` | **incomplete** | `toPerfRow`, `src/perfupload.js:55-76`: also `product`; `detail` is in `docs/telemetry.md:73`. Both added. |
| 11 | rung rows at most 10 a session | true | `RUNG_ROWS_PER_SESSION = 10`, `src/perfupload.js:14` |
| 11 | summary once a day per install | true | `src/perfupload.js:5`, `dailySummary` |
| 11 | `rung` 0-7, `median_ms`/`p95_ms` to 1000 | true | `src/perfupload.js:63,66-67` |
| 11 | token is "a random 32-hex token per install" | **stale** | `src/perfupload.js:7-8`: sent empty since 2026-12-06 (line 16 of the doc already said so; line 11 now agrees). `makeToken` (`:19`) kept for old stored tokens. |
| 16 | token empty now; Q5 installs is 0 for new rows | true | `05_reports_per_build.sql:9` `count(distinct nullif(token,''))` |
| 17, 40 | summary script prints no crumbs, tokens, device ids | true | `scripts/reports-summary.mjs:9-13` |
| 27-37 | seven query files and what each answers | **incomplete** | Nine files exist. `05_perf_budget_by_tier.sql` and `06_perf_cost_vs_speed.sql` (walk rows, budget) were not listed. Added, with a note on the duplicate 05_/06_ numbers (both pairs say Q5/Q6 in their header). |
| 31-37 | existing seven descriptions | true | headers of each file line 1 |
| 39-40 | `--crashes`, `--perf`, `--threshold 20`, `--top 10` | true | `reports-summary.mjs:3` |
| 40 | `crashreports.mjs` (service key, newest first) | true | `scripts/crashreports.mjs:1-8` |
| 40 | `perfreport.mjs` (per-device tables) | **incomplete** | also `--budget` mode, `scripts/perfreport.mjs:125-133`. Added. |
| 52 | threshold 20 ms = `ADAPT.slowMs` | true | `src/render/adaptive.js:17` |
| 53, 54 | Q-numbers Q5, Q6, Q7 | true, with the numbering caveat above | |
| 46 | retention text | not re-checked against SQL (reviewed 2026-12-11); `docs/telemetry.md:184` agrees | |

## Things that may need the owner (nothing changed)

- Nothing in `docs/PRIVACY.md` was touched. Line 19 of `docs/reports.md` still says the privacy draft is "owner's approval pending"; whether that is still true is the owner's to say.

## Follow-ups (not done here)

1. Rename the two perf-budget queries to `08_`/`09_` so Q numbers are unique (the queries are read-only, but renames touch tests/docs that name them; not done in a docs-only job).
2. Still open from 2026-12-11: queries for the `session`/`walk`/`warn`/`use`/`step` kinds beyond the two budget files, and Q5's dead `installs` column.

## Corrections made (docs/reports.md only)

`product` added to both column lists, `detail` and the empty-token note added to the perf list, the two missing query files listed
with a numbering note, `perfreport.mjs --budget` mentioned.
