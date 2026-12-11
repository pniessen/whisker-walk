# Review: does docs/reports.md still match the report scripts, queries and retention?

Checked at `ea4d36a0a` (main, 2026-12-11). Read only: no query was run, nothing was read from or written to Supabase. Compared
`docs/reports.md` with `scripts/reports-summary.mjs`, `scripts/crashreports.mjs`, `scripts/perfreport.mjs`,
`supabase/queries/01` to `07`, `docs/supabase-v12/v13/v17-*.sql`, `supabase/migrations/0003/0007/0008/0012`,
`docs/telemetry.md`, `docs/PRIVACY.md`, `src/perfupload.js`, `src/settings.js`, `src/render/adaptive.js`. Line numbers for
`docs/reports.md` are before the corrections in this PR. Small corrections to `docs/reports.md` are in the same PR.

| Claim (docs/reports.md line) | Verdict | Evidence |
|---|---|---|
| 46: "Nothing removes these rows" | **wrong** | `docs/supabase-v17-report-retention.sql:15-18` (same as `supabase/migrations/0012`): the report gate deletes rows over 180 days old from both tables on about 1 insert in 200. `docs/telemetry.md:172` says so. |
| 46: manual deletes of 90 days (crash) and 180 days (perf) are "suggested" | **stale** | The comments still exist at `0007_crash_reports_v12.sql:26` and `0008_perf_reports_v13.sql:28`, but one 180-day limit now covers both. |
| 46: "PRIVACY.md ... does not state any limit for these two tables" | **wrong** | `docs/PRIVACY.md:94` and `:244`: "180 days, then deleted automatically". |
| 46: "Consider a scheduled job (pg_cron)" | **stale** | `docs/supabase-v17-report-retention.sql:5`: pg_cron is not installed, and the gate needs no scheduler. |
| 46: `ww_cleanup` / `ww_cleanup_tick` (0003) do not mention the report tables | true | `0003_limits_v10.sql` names neither table. |
| 46: "Delete my online data" does not remove them | true | `docs/PRIVACY.md:94`: they hold no id. |
| 11: `perf_reports` `kind` is 'summary' or 'rung' | **stale** | `docs/telemetry.md:72`: also `session`, `walk`, `warn`, `use`, `step`. Line 7 points to telemetry.md, but line 11 reads as the whole list. Q3, Q4, Q5 and the script use `kind = 'summary'` only, so the newer rows are not covered by this page's tools. |
| 16 and 53: Q5 "counts distinct tokens" / "shows distinct installs" | **stale** | `docs/telemetry.md:84`: `token` is always empty now. `05_reports_per_build.sql:9` counts `distinct nullif(token,'')`, so `installs` is 0 for new rows. |
| 7: switch `crashUpload`, on by default | true | `src/settings.js:63`. |
| 9, 11: table names and columns | true | `docs/supabase-v12-crash-reports.sql`, `docs/supabase-v13-perf-reports.sql`, `0007`, `0008`. |
| 27-37: the seven query files and what each answers | true | All present; headers of Q4, Q5, Q6, Q7 match the table. |
| 39-40: `--crashes`, `--perf`, `--threshold 20`, `--top 10`; either flag alone works | true | `reports-summary.mjs:3, 193-206`. A bad `--threshold` falls back to 20 and `--top` is clamped to 1-100 (not stated; harmless). |
| 40: prints top signatures, crashes per build, percentiles per tier and place, flags | true | `formatSummary`, `reports-summary.mjs:153-182`. |
| 40: `crashreports.mjs` (service key, newest first), `perfreport.mjs` (per-device tables) still work | true | `crashreports.mjs:1-8`, `perfreport.mjs:1-4`. |
| 52: threshold 20 ms = `ADAPT.slowMs`; `headroom.md` is a size budget | true | `src/render/adaptive.js:17`. |
| 53: no p90 column; fewer than 3 rows not flagged | true | `reports-summary.mjs:24, 145`. |
| 54: Q7 bounds (140, 8, 7, ms near 1000) | true | `07_data_quality.sql:14-27`. |
| 9: 5 crash rows per session | true | `docs/telemetry.md:165`. |

## Checked, nothing found

- Every file named in the doc exists, including all seven query files and the three scripts.
- The flags and their defaults against the argument parsing in `reports-summary.mjs`.
- The 20 ms threshold, the 3-row minimum, the "p90 across reports of the p95" wording.
- "The script touches no network" and "never prints crumbs, tokens or device ids" (`reports-summary.mjs:9-13`; it reads neither).
- "Public key has INSERT only", against `docs/telemetry.md:18`.

## Follow-up jobs

1. **reports-queries-new-kinds**: add read-only queries (and a summary-script mode) for the `session`, `walk`, `warn`, `use`
   and `step` rows, or point `docs/reports.md` at the ones in `docs/telemetry.md`; today this page's tools only see `summary` rows.
2. **q5-installs-without-token**: Q5's `installs` column is 0 for every new row. Decide a replacement (nothing identifying is
   allowed, so probably drop the column and the "one device can dominate" caveat) and update the "empty token" check in
   `07_data_quality.sql:34` to match.
3. **migration-comments-retention**: the old "90 days" comment in `0007` and `docs/supabase-v12-crash-reports.sql:25` now
   disagrees with the live 180 days. Applied migrations are not edited, so only the docs copy could change; owner's call.

## Corrections made in this PR (`docs/reports.md` only)

The Retention section is rewritten to the automatic 180-day delete; line 11 notes the other row kinds; lines 16 and 53 say
Q5's installs count covers only older rows.
