-- Q3. Frame-time percentiles by quality tier and by device model.
-- Only 'summary' rows (one per install per day: the place walked most). 'rung' rows are setting changes, not measurements of a window.
-- median_ms is a per-window median; p95_ms a per-window p95. The percentiles below are across rows
-- (p50/p90/p99 of the per-install p95_ms, and p50 of median_ms). There is no p90 column in the table.
-- Read-only. Columns: perf_reports.kind, tier, device, median_ms, p95_ms, slow_share, created_at.
-- `device` is a model id such as iPad7,11 (a device string: do not paste outside the team). The per-install `token` is not selected.
select 'tier' as grouping, tier as bucket, count(*) as rows_n,
       percentile_cont(0.5)  within group (order by median_ms) as median_ms_p50,
       percentile_cont(0.5)  within group (order by p95_ms)    as p95_ms_p50,
       percentile_cont(0.9)  within group (order by p95_ms)    as p95_ms_p90,
       percentile_cont(0.99) within group (order by p95_ms)    as p95_ms_p99,
       avg(slow_share) as mean_slow_share
from public.perf_reports
where kind = 'summary' and median_ms is not null and p95_ms is not null
  and created_at >= now() - interval '30 days'
group by tier
union all
select 'device', device, count(*),
       percentile_cont(0.5)  within group (order by median_ms),
       percentile_cont(0.5)  within group (order by p95_ms),
       percentile_cont(0.9)  within group (order by p95_ms),
       percentile_cont(0.99) within group (order by p95_ms),
       avg(slow_share)
from public.perf_reports
where kind = 'summary' and median_ms is not null and p95_ms is not null and device <> ''
  and created_at >= now() - interval '30 days'
group by device
having count(*) >= 3          -- hide devices with too few rows to mean anything (and to avoid singling one out)
order by grouping, rows_n desc;
