-- Q5. How many reports per build, for both tables?
-- Read-only. Columns: crash_reports.build, count, created_at; perf_reports.build, kind, token, p95_ms, created_at.
-- `installs` counts distinct per-install random tokens (not an id of a person or device); it is a number only, the token itself is not selected.
select 'crash' as source, build, count(*) as rows_n, sum(count) as occurrences,
       null::bigint as installs, null::numeric as p95_ms_p50,
       min(created_at) as first_seen, max(created_at) as last_seen
from public.crash_reports group by build
union all
select 'perf', build, count(*), null, count(distinct nullif(token, '')),
       percentile_cont(0.5) within group (order by p95_ms),
       min(created_at), max(created_at)
from public.perf_reports where kind = 'summary' group by build
order by source, last_seen desc;
