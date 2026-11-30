-- Q1. What are the most common crashes?
-- Groups crash_reports by a "signature": kind + the message with digits and hex runs collapsed + file.
-- Shows count (sum of the per-row `count`, plus the number of distinct report rows), first/last seen,
-- the builds affected and the top 5 device/quality words (`tier`).
-- Read-only. Columns: crash_reports.kind, message, file, count, created_at, build, tier.
-- `message` is already scrubbed on the device (src/crashlog.js sanitizeMessage). No ids, tokens or names are selected.
with sig as (
  select
    kind,
    left(regexp_replace(regexp_replace(message, '0x[0-9a-fA-F]+|\m[0-9a-fA-F]{8,}\M', '<hex>', 'g'), '[0-9]+', '<n>', 'g'), 100) as signature,
    file, count as occurrences, created_at, build, tier
  from public.crash_reports
),
tiers as (
  select kind, signature, file, tier, count(*) as n,
         row_number() over (partition by kind, signature, file order by count(*) desc, tier) as rk
  from sig where tier <> '' group by kind, signature, file, tier
)
select
  s.kind, s.signature, s.file,
  count(*)                          as report_rows,
  sum(s.occurrences)                as total_occurrences,
  min(s.created_at)                 as first_seen,
  max(s.created_at)                 as last_seen,
  array_agg(distinct s.build) filter (where s.build <> '') as builds,
  (select string_agg(t.tier || ' (' || t.n || ')', ', ' order by t.n desc)
     from tiers t where t.kind = s.kind and t.signature = s.signature and t.file = s.file and t.rk <= 5) as top_tiers
from sig s
group by s.kind, s.signature, s.file
order by total_occurrences desc, last_seen desc
limit 50;  -- change 50 to the N you want
