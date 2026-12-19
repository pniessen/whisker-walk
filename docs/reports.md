# Reading the crash and performance reports

The game can upload two kinds of opt-in report to Supabase. Until this page they were write-only. This is the read side (task P3-13).

## What is collected

Since 2026-12-06 every product sends, while "Send play and speed reports" is on (one switch, `crashUpload`, **on by default** in every build, the family build included). `docs/telemetry.md` is the full contract: the `product` column, the newer `session`, `walk`, `warn`, `use` and `step` rows, the limits and the queries for them. Both tables take inserts from the public key and nothing else.

`crash_reports` (src/crashlog.js, supabase/migrations/0007): hash `id`, `kind`, `message` (already scrubbed on the device of quotes, urls, codes, emails and long numbers, at most 140 characters sent), script `file` name and `line`, `place`, `build` stamp, `tier` (a coarse quality word), `couch` and `room` flags, up to 8 `crumbs` (step names), a `count` and the `product` that sent it. At most 5 per session. The same failure from the same build is one row (`id` is the primary key).

`perf_reports` (src/perfupload.js, migrations/0008; since 0011 it also holds the `session`, `walk`, `warn`, `use` and `step` rows of `docs/telemetry.md`, which the queries and script here do not read): `kind` ('summary' once a day per install, 'rung' on a graphics-setting change, at most 10 a session; the older rows), `time` to the minute, `device` (the device model id, for example `iPad7,11`), `memory_gb`, `app` flag, `build`, `place`, `rung`, `tier`, `median_ms`, `p95_ms`, `slow_share`, `thermal`, `low_power`, `draws`, `triangles`, `first_frame_s`, `first_walk_s`, `product`, a `detail` object (only the newer kinds use it) and a `token` column (a random 32-hex value per install in old rows, empty now).

Honest notes on what could identify something:

- `device` is a hardware model string. It is shared by every owner of that model, but it is a device string: keep it inside the team.
- `token` was a random per-install value. Since 2026-12-06 it is sent empty (no ids of any kind); older rows still have one. It is not in any query's output here; Q5 only counts distinct non-empty tokens, so for newer rows its `installs` column is 0.
- `message`, `file`, `crumbs` are free-ish text, scrubbed on the device by a pattern list, not by understanding. A scrubber can miss something, so the summary script prints only a further-normalised message and never crumbs.
- No user agent, URL, name, cat data, save code or IP address is a column. (Supabase's own request logs still see an IP; see docs/PRIVACY.md, "Other services involved".)
- docs/PRIVACY.md: the draft change of 2026-12-06 (owner's approval pending) describes all of it.

## Who can read it

Only the Supabase project owner (SQL editor, or the service key). The public key has INSERT only: no select, update or delete, and there is no select policy. The queries and script here are read-only and the script touches no network.

## Pulling a summary

1. Open the Supabase SQL editor and paste a file from `supabase/queries/` (they are SELECT-only, no DDL):

   | File | Answers |
   | --- | --- |
   | 01_crash_signatures.sql | top crash signatures: counts, first/last seen, builds, top tiers |
   | 02_crashes_per_day.sql | crashes per day, last 30 days |
   | 03_perf_by_tier.sql | frame-time percentiles by tier and by device model |
   | 04_perf_by_place.sql | percentiles by place; worst places |
   | 05_reports_per_build.sql | rows per build, both tables |
   | 06_new_in_latest_build.sql | crash signatures only seen in the newest build |
   | 07_data_quality.sql | rows near CHECK bounds, nulls, odd values |
   | 05_perf_budget_by_tier.sql | speed and cost per tier and place, from `walk` rows |
   | 06_perf_cost_vs_speed.sql | p95 frame time by draw-count and pixel buckets per tier, from `walk` rows |

   Two files start with `05_` and two with `06_`, and each pair shares one "Q" number in its header. In this page "Q5" and "Q6" mean `05_reports_per_build.sql` and `06_new_in_latest_build.sql`; the two perf-budget files read `walk` rows (see `docs/telemetry.md`).

2. For the script, run `select * from public.crash_reports;` and `select * from public.perf_reports;` (add `where created_at >= now() - interval '30 days'` to keep it small), and use Export, JSON for each.
3. `node scripts/reports-summary.mjs --crashes crashes.json --perf perf.json` (either flag alone works; `--threshold 20`, `--top 10` optional). It prints top signatures (numbers, hex, ids, urls and quoted text normalised so near-duplicates group), crashes per build, percentiles per tier and per place, and flags. The old scripts/crashreports.mjs (service key, newest first) and scripts/perfreport.mjs (per-device tables; `--budget` gives a per-tier budget suggestion) still work.

Do not share the raw exports; share the summary.

## Retention

Rows older than 180 days are deleted from both tables automatically (the owner's choice, 2026-12-06; `supabase/migrations/0012_report_retention_v17.sql`, `docs/supabase-v17-report-retention.sql`). There is no scheduler: the report gate (`ww_report_gate`, a trigger on every insert into either table) does the delete on about 1 insert in 200, so nothing is removed while nobody plays. `docs/PRIVACY.md` says the same (180 days, then deleted automatically). The 90-day (crash_reports) and 180-day (perf_reports) manual deletes in the comments of migrations 0007 and 0008 are superseded: one 180-day limit covers both. `ww_cleanup` / `ww_cleanup_tick` (migration 0003) still only touch saves, profiles, friendships and colonies. `delete_player` / "Delete my online data" does not remove report rows (they hold no player id, so one family's reports cannot be picked out).

## What to look for

- A signature whose first_seen is the latest build (Q6): a regression. Several builds with the same signature: an old bug.
- A spike in Q2 right after a release.
- Places flagged by the script or at the top of Q4: p90 of the per-report p95 frame time over 20 ms. The threshold is ADAPT.slowMs in src/render/adaptive.js (where the game's own governor steps quality down, docs/VISUAL-PASS.md). docs/headroom.md is a gzip-size budget, not a frame-time one. Compare tiers: a place bad only on the low tier points to a device-class cost (docs/couch-frame-cost-2026-11-27.md).
- The table has no p90 column; "p90" means across reports of each report's p95. Fewer than 3 rows is not enough to flag, and one install repeats daily, so one device can dominate (Q5's installs count only covers older rows with a token; newer rows carry none, so it cannot tell devices apart).
- Q7: values at a bound (message 140, crumbs 8, rung 7, ms near 1000) are cut off or clamped; median above p95 or many nulls means a client bug.
