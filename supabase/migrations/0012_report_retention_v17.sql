-- Copied verbatim from docs/supabase-v17-report-retention.sql (source of truth stays there; reports kept 180 days).
-- Whisker Walk v17: play and speed reports are kept 180 days (the owner's choice, 2026-12-06; docs/PRIVACY.md "How long data is kept").
--
-- Changes NO player data and touches no save, profile or colony table. Safe to run again.
-- How: the v16 report gate (ww_report_gate, a trigger on every report insert) also, on about 1 insert in 200, deletes report rows
-- older than 180 days from crash_reports and perf_reports. No scheduler is needed (pg_cron is not installed), and while nobody plays
-- nothing new arrives, so nothing old needs removing. perf_reports has an index on (kind, created_at); crash_reports is tiny.
-- Needs: 0011 (v16 telemetry: ww_report_gate). Rollback: run docs/supabase-v16-telemetry.sql's function again (it has no clean-up).

do $$
begin
  if to_regprocedure('public.ww_report_gate()') is null then
    raise exception 'Whisker Walk v17: ww_report_gate is missing. Run 0011 first.';
  end if;
end $$;

create or replace function public.ww_report_gate()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if random() < 0.005 then
    delete from public.crash_reports where created_at < now() - interval '180 days';
    delete from public.perf_reports where created_at < now() - interval '180 days';
  end if;
  if ww_hit(case when tg_table_name = 'crash_reports' then 'crash-report' else 'perf-report' end) then
    return new;
  end if;
  return null;
end $$;

revoke execute on function public.ww_report_gate() from public, anon, authenticated;
