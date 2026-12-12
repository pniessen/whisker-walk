-- Q6. Performance budget buckets: cost per tier vs p95 frame time.
-- Answers: at what draw/pixel counts does a tier exceed the speed targets (33 ms for 30 fps, 16.7 ms for 60 fps)?
-- Walk rows with at least 3 samples per bucket.
-- Two queries: one bucketed by draws, one by pixels. For each tier and bucket, the p95 frame time and row count.
-- Bucket boundaries: 0-50, 50-100, 100-200, 200-500, 500-1000, 1000+.
-- Bucket boundaries (pixels): 0-50k, 50k-100k, 100k-250k, 250k-500k, 500k+.

-- By draws
select tier,
       case when draws < 50 then '0-50'
            when draws < 100 then '50-100'
            when draws < 200 then '100-200'
            when draws < 500 then '200-500'
            when draws < 1000 then '500-1000'
            else '1000+' end as draws_bucket,
       count(*) as n,
       percentile_cont(0.95) within group (order by p95_ms) as p95_ms_p95
  from public.perf_reports
 where kind = 'walk' and median_ms is not null and p95_ms is not null and draws is not null
   and created_at >= now() - interval '90 days'
 group by tier, draws_bucket
having count(*) >= 3
 order by tier, (case when draws_bucket = '0-50' then 1
                      when draws_bucket = '50-100' then 2
                      when draws_bucket = '100-200' then 3
                      when draws_bucket = '200-500' then 4
                      when draws_bucket = '500-1000' then 5
                      when draws_bucket = '1000+' then 6 end);

-- By pixels
select tier,
       case when pixels < 50000 then '0-50k'
            when pixels < 100000 then '50k-100k'
            when pixels < 250000 then '100k-250k'
            when pixels < 500000 then '250k-500k'
            else '500k+' end as pixels_bucket,
       count(*) as n,
       percentile_cont(0.95) within group (order by p95_ms) as p95_ms_p95
  from (select *, (detail->>'px_w')::numeric * (detail->>'px_h')::numeric * pow((detail->>'scale')::numeric, 2) as pixels
          from public.perf_reports
         where kind = 'walk' and median_ms is not null and p95_ms is not null
           and created_at >= now() - interval '90 days'
           and detail ? 'px_w' and detail ? 'px_h' and detail ? 'scale') sub
 group by tier, pixels_bucket
having count(*) >= 3
 order by tier, (case when pixels_bucket = '0-50k' then 1
                      when pixels_bucket = '50k-100k' then 2
                      when pixels_bucket = '100k-250k' then 3
                      when pixels_bucket = '250k-500k' then 4
                      when pixels_bucket = '500k+' then 5 end);
