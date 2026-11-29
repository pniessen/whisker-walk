-- Q4. Frame-time percentiles by place (area), and the worst places.
-- Same population as Q3 (kind = 'summary', last 30 days). Ordered by the p90 of the per-install p95_ms, worst first.
-- Columns above 20 ms p95 are slow; the game's own step-down trigger is 20 ms (docs/VISUAL-PASS.md, src/render/adaptive.js ADAPT.slowMs).
-- Read-only. Columns: perf_reports.kind, place, tier, median_ms, p95_ms, slow_share, created_at.
select place, count(*) as rows_n,
       percentile_cont(0.5)  within group (order by median_ms) as median_ms_p50,
       percentile_cont(0.5)  within group (order by p95_ms)    as p95_ms_p50,
       percentile_cont(0.9)  within group (order by p95_ms)    as p95_ms_p90,
       percentile_cont(0.99) within group (order by p95_ms)    as p95_ms_p99,
       avg(slow_share) as mean_slow_share
from public.perf_reports
where kind = 'summary' and place <> '' and median_ms is not null and p95_ms is not null
  and created_at >= now() - interval '30 days'
group by place
having count(*) >= 3
order by p95_ms_p90 desc
limit 25;

-- The same, split by tier (worst place/tier pairs):
select place, tier, count(*) as rows_n,
       percentile_cont(0.5) within group (order by p95_ms) as p95_ms_p50,
       percentile_cont(0.9) within group (order by p95_ms) as p95_ms_p90
from public.perf_reports
where kind = 'summary' and place <> '' and p95_ms is not null
  and created_at >= now() - interval '30 days'
group by place, tier
having count(*) >= 3
order by p95_ms_p90 desc
limit 25;
