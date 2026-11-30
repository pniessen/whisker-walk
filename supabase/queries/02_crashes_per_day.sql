-- Q2. How many crashes per day over the last 30 days?
-- Row count (distinct failures first reported that day) and summed `count` (occurrences). Days with none appear as 0.
-- Read-only. Columns: crash_reports.created_at, count.
select d::date as day,
       coalesce(c.report_rows, 0)  as report_rows,
       coalesce(c.occurrences, 0)  as occurrences
from generate_series(current_date - 29, current_date, interval '1 day') as d
left join (
  select created_at::date as day, count(*) as report_rows, sum(count) as occurrences
  from public.crash_reports
  where created_at >= current_date - 29
  group by 1
) c on c.day = d::date
order by day;
