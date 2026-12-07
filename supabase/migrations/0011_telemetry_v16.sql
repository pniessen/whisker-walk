-- Copied verbatim from docs/supabase-v16-telemetry.sql (source of truth stays there; product column, report kinds, bounded detail, report rate limits).
-- Whisker Walk v16: central play and speed reports from every product (docs/telemetry.md).
--
-- NOT RUN BY THE GAME. Applied once, by hand, in the Supabase SQL editor ("Run" on the whole file). Safe to run again: every
-- step checks or replaces what it adds. It changes NO player data and touches no save, profile or colony table.
--
-- What it does (the smallest change that holds everything docs/telemetry.md lists):
--   1. crash_reports and perf_reports get a `product` column: 'web', 'ios-app', 'board', 'family' or 'swift'. Rows already
--      there, and rows from builds that do not send it yet, read 'web'.
--   2. perf_reports takes five more kinds beside 'summary' and 'rung':
--        'session'  one per app start: start-up time and how the LAST session ended (clean, crash or cut short)
--        'walk'     one per walk: place, length, load time, frame speed, memory, heat, how it ended
--        'warn'     counted problems that are not crashes ({"save": 2, "audio-blocked": 1})
--        'use'      counted uses of places, sheets, buttons and jobs ({"sheet:menu": 3, "place:woods": 1})
--        'step'     one R&D row per job step, story step, first-walk step, clan pick moment or trial attempt
--      and ONE new column, `detail`: a flat JSON object of short lower-case keys and values that are numbers, true/false or
--      short lower-case ids. The check below refuses anything else (no spaces, no capitals, no nesting, at most 40 keys,
--      at most 1 kB), so a name, a code or typed text cannot be stored even by a client that tried.
--   3. A server-side rate limit per visitor (the v10 counters, ww_hit): a row over the limit is dropped silently, never an
--      error. 'crash-report': 20 an hour, 100 a day per visitor. 'perf-report': 200 an hour, 1000 a day per visitor. Both
--      with world-wide ceilings behind them. The game itself sends far less (docs/telemetry.md, "Limits").
--   4. anon keeps INSERT only on both tables: no select, update or delete, no new policy, no new grant.
--
-- Needs: 0003 (v10 limits: ww_limits, ww_hit), 0007 (crash_reports) and 0008 (perf_reports). It refuses to run otherwise.
--
-- Rollback (stops the limits and the new kinds; the new columns stay, harmless):
--   drop trigger if exists crash_reports_gate on public.crash_reports;
--   drop trigger if exists perf_reports_gate on public.perf_reports;
--   drop function if exists public.ww_report_gate();
--   alter table public.perf_reports drop constraint if exists perf_reports_kind_check;
--   alter table public.perf_reports add constraint perf_reports_kind_check check (kind in ('summary', 'rung'));
-- To stop ALL reports at once: drop policy crash_reports_insert on public.crash_reports;
--                              drop policy perf_reports_insert on public.perf_reports;
-- To remove old rows: delete from public.perf_reports where created_at < now() - interval '180 days';

do $$
begin
  if to_regclass('public.crash_reports') is null or to_regclass('public.perf_reports') is null then
    raise exception 'Whisker Walk v16: crash_reports or perf_reports is missing. Run 0007 and 0008 first.';
  end if;
  if to_regclass('public.ww_limits') is null or to_regprocedure('public.ww_hit(text)') is null then
    raise exception 'Whisker Walk v16: the v10 limits (ww_limits, ww_hit) are missing. Run 0003 first.';
  end if;
end $$;

-- 1. Which product sent the row.
alter table public.crash_reports add column if not exists product text not null default 'web';
alter table public.crash_reports drop constraint if exists crash_reports_product_check;
alter table public.crash_reports add constraint crash_reports_product_check
  check (product in ('web', 'ios-app', 'board', 'family', 'swift'));

alter table public.perf_reports add column if not exists product text not null default 'web';
alter table public.perf_reports drop constraint if exists perf_reports_product_check;
alter table public.perf_reports add constraint perf_reports_product_check
  check (product in ('web', 'ios-app', 'board', 'family', 'swift'));

-- 2. The new kinds and the one bounded detail column.
alter table public.perf_reports drop constraint if exists perf_reports_kind_check;
alter table public.perf_reports add constraint perf_reports_kind_check
  check (kind in ('summary', 'rung', 'session', 'walk', 'warn', 'use', 'step'));

alter table public.perf_reports add column if not exists detail jsonb not null default '{}'::jsonb;
alter table public.perf_reports drop constraint if exists perf_reports_detail_check;
alter table public.perf_reports add constraint perf_reports_detail_check
  check (
    jsonb_typeof(detail) = 'object'
    and pg_column_size(detail) <= 1024
    and detail::text ~ '^\{(("[a-z0-9_:.-]{1,40}": ("[a-z0-9][a-z0-9._:-]{0,39}"|-?[0-9][0-9.e+-]{0,23}|true|false))(, ("[a-z0-9_:.-]{1,40}": ("[a-z0-9][a-z0-9._:-]{0,39}"|-?[0-9][0-9.e+-]{0,23}|true|false))){0,39})?\}$'
  );

create index if not exists perf_reports_kind_day on public.perf_reports (kind, created_at desc);

-- 3. The rate limit: the v10 counters, one name per table.
insert into public.ww_limits (name, window_secs, per_visitor, unknown, world) values
  ('crash-report',  3600,   20,   500,   2000),
  ('crash-report', 86400,  100,  5000,  20000),
  ('perf-report',   3600,  200,  4000,  20000),
  ('perf-report',  86400, 1000, 40000, 200000)
  on conflict (name, window_secs) do nothing;

-- Runs as its owner (anon cannot call ww_hit itself). Over the limit: the row is skipped (NULL), which the caller sees as
-- an ordinary success, so a busy device never turns it into retries.
create or replace function public.ww_report_gate()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if ww_hit(case when tg_table_name = 'crash_reports' then 'crash-report' else 'perf-report' end) then
    return new;
  end if;
  return null;
end $$;

revoke execute on function public.ww_report_gate() from public, anon, authenticated;

drop trigger if exists crash_reports_gate on public.crash_reports;
create trigger crash_reports_gate before insert on public.crash_reports
  for each row execute function public.ww_report_gate();

drop trigger if exists perf_reports_gate on public.perf_reports;
create trigger perf_reports_gate before insert on public.perf_reports
  for each row execute function public.ww_report_gate();

-- 4. Unchanged on purpose: anon holds INSERT only, and the only policies are the two insert policies of v12 and v13.

-- VERIFY (read-only; run after the file). Expect one row:
--   product_cols 2, detail_col true, kinds_ok true, limits 4, triggers 2, gate_callable false, anon_select false
--   select
--     (select count(*) from information_schema.columns
--       where table_schema = 'public' and column_name = 'product' and table_name in ('crash_reports', 'perf_reports')) as product_cols,
--     exists (select 1 from information_schema.columns
--       where table_schema = 'public' and table_name = 'perf_reports' and column_name = 'detail') as detail_col,
--     (select pg_get_constraintdef(c.oid) like '%step%' from pg_constraint c
--       where c.conname = 'perf_reports_kind_check') as kinds_ok,
--     (select count(*) from public.ww_limits where name in ('crash-report', 'perf-report')) as limits,
--     (select count(*) from pg_trigger where tgname in ('crash_reports_gate', 'perf_reports_gate') and not tgisinternal) as triggers,
--     has_function_privilege('anon', 'public.ww_report_gate()', 'execute') as gate_callable,
--     has_table_privilege('anon', 'public.perf_reports', 'select') or has_table_privilege('anon', 'public.crash_reports', 'select') as anon_select;
