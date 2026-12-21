-- Q5. Performance budget by device tier and place.
-- Answers: for each tier and place combination, what are the speed metrics and cost metrics?
-- Walk rows with at least 3 samples per cell.
-- Median and p95 frame times (median_ms, p95_ms), share of slow frames (slow_share > 0.1),
-- and median cost: draws, shadow draws, triangles, and pixels (px_w * px_h * scale^2).
-- Read-only. Columns: perf_reports.kind, tier, place, median_ms, p95_ms, slow_share, detail.
select tier, place, count(*) as n,
       percentile_cont(0.5) within group (order by median_ms) as median_ms_p50,
       percentile_cont(0.95) within group (order by median_ms) as median_ms_p95,
       percentile_cont(0.5) within group (order by p95_ms) as p95_ms_p50,
       percentile_cont(0.95) within group (order by p95_ms) as p95_ms_p95,
       round(100.0 * count(*) filter (where slow_share > 0.1) / nullif(count(*), 0), 1) as slow_walks_pct,
       percentile_cont(0.5) within group (order by draws) as draws_med,
       percentile_cont(0.5) within group (order by (detail->>'shadow_draws_med')::numeric) as shadow_draws_med,
       percentile_cont(0.5) within group (order by triangles) as triangles_med,
       percentile_cont(0.5) within group (order by ((detail->>'px_w')::numeric * (detail->>'px_h')::numeric * pow((detail->>'scale')::numeric, 2))) as pixels_med
  from public.perf_reports
 where kind = 'walk' and place <> '' and median_ms is not null and p95_ms is not null
   and created_at >= now() - interval '90 days'
   and draws is not null and triangles is not null
   and detail ? 'shadow_draws_med' and detail ? 'px_w' and detail ? 'px_h' and detail ? 'scale'
 group by tier, place
having count(*) >= 3
 order by tier, place;
