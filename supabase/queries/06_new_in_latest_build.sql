-- Q6. Which crash signatures appear in the latest build and in no earlier build?
-- "Latest build" = the build of the most recent crash_reports row (build stamps are free text, so "latest" is by time, not by sorting the name).
-- Signature = kind + message with digits collapsed + file (same as Q1).
-- Read-only. Columns: crash_reports.kind, message, file, count, build, created_at.
with sig as (
  select kind, left(regexp_replace(regexp_replace(message, '0x[0-9a-fA-F]+|\m[0-9a-fA-F]{8,}\M', '<hex>', 'g'), '[0-9]+', '<n>', 'g'), 100) as signature,
         file, count as occurrences, build, created_at
  from public.crash_reports
),
latest as (
  select build from public.crash_reports where build <> '' order by created_at desc limit 1
)
select s.kind, s.signature, s.file, count(*) as report_rows, sum(s.occurrences) as total_occurrences,
       min(s.created_at) as first_seen, max(s.created_at) as last_seen, (select build from latest) as latest_build
from sig s
where s.build = (select build from latest)
  and not exists (
    select 1 from sig o
    where o.kind = s.kind and o.signature = s.signature and o.file = s.file and o.build <> (select build from latest)
  )
group by s.kind, s.signature, s.file
order by total_occurrences desc;
