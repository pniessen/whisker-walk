-- Q7. Data quality: rows near the CHECK bounds, empty columns, odd values.
-- A value at a bound often means the device clamped or truncated it, so treat the number as "at least" / "cut off".
-- Read-only. Columns used: crash_reports.message, file, line, place, build, tier, crumbs, count;
-- perf_reports.kind, time, device, memory_gb, build, place, rung, tier, median_ms, p95_ms, slow_share,
-- draws, triangles, first_frame_s, first_walk_s, token.
select 'crash_reports' as tbl, 'total rows' as check_name, count(*) as n from public.crash_reports
union all select 'crash_reports', 'message at/over 140 chars (device cut-off, table max 160)', count(*) from public.crash_reports where char_length(message) >= 140
union all select 'crash_reports', 'empty file', count(*) from public.crash_reports where file = ''
union all select 'crash_reports', 'line = 0 (unknown)', count(*) from public.crash_reports where line = 0
union all select 'crash_reports', 'empty place', count(*) from public.crash_reports where place = ''
union all select 'crash_reports', 'empty build', count(*) from public.crash_reports where build = ''
union all select 'crash_reports', 'empty tier', count(*) from public.crash_reports where tier = ''
union all select 'crash_reports', 'crumbs = 8 (full, table max 8)', count(*) from public.crash_reports where jsonb_array_length(crumbs) >= 8
union all select 'crash_reports', 'count >= 1000 (table max 1000000)', count(*) from public.crash_reports where count >= 1000
union all select 'perf_reports', 'total rows', count(*) from public.perf_reports
union all select 'perf_reports', 'kind = summary', count(*) from public.perf_reports where kind = 'summary'
union all select 'perf_reports', 'kind = rung', count(*) from public.perf_reports where kind = 'rung'
union all select 'perf_reports', 'median_ms null', count(*) from public.perf_reports where median_ms is null
union all select 'perf_reports', 'p95_ms null', count(*) from public.perf_reports where p95_ms is null
union all select 'perf_reports', 'median_ms > p95_ms (should not happen)', count(*) from public.perf_reports where median_ms > p95_ms
union all select 'perf_reports', 'median_ms or p95_ms >= 900 (max 1000)', count(*) from public.perf_reports where median_ms >= 900 or p95_ms >= 900
union all select 'perf_reports', 'median_ms = 0 or p95_ms = 0', count(*) from public.perf_reports where median_ms = 0 or p95_ms = 0
union all select 'perf_reports', 'slow_share null', count(*) from public.perf_reports where slow_share is null
union all select 'perf_reports', 'slow_share = 1 (max 1)', count(*) from public.perf_reports where slow_share >= 1
union all select 'perf_reports', 'memory_gb null', count(*) from public.perf_reports where memory_gb is null
union all select 'perf_reports', 'rung null', count(*) from public.perf_reports where rung is null
union all select 'perf_reports', 'rung = 7 (max 7)', count(*) from public.perf_reports where rung = 7
union all select 'perf_reports', 'empty device', count(*) from public.perf_reports where device = ''
union all select 'perf_reports', 'device 30+ chars (max 32)', count(*) from public.perf_reports where char_length(device) >= 30
union all select 'perf_reports', 'empty place', count(*) from public.perf_reports where place = ''
union all select 'perf_reports', 'empty build', count(*) from public.perf_reports where build = ''
union all select 'perf_reports', 'empty tier', count(*) from public.perf_reports where tier = ''
union all select 'perf_reports', 'empty time', count(*) from public.perf_reports where time = ''
union all select 'perf_reports', 'empty token', count(*) from public.perf_reports where token = ''
union all select 'perf_reports', 'draws or triangles null', count(*) from public.perf_reports where draws is null or triangles is null
union all select 'perf_reports', 'first_frame_s null (summary rows)', count(*) from public.perf_reports where kind = 'summary' and first_frame_s is null
union all select 'perf_reports', 'first_walk_s >= 80000 (max 86400)', count(*) from public.perf_reports where first_walk_s >= 80000
union all select 'perf_reports', 'first_frame_s >= 3000 (max 3600)', count(*) from public.perf_reports where first_frame_s >= 3000
union all select 'perf_reports', 'created_at in the future', count(*) from public.perf_reports where created_at > now()
order by 1, 2;
