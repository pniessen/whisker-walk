-- Copied verbatim from docs/supabase-v18-android-product.sql (source of truth stays there; adds product 'android').
-- Whisker Walk v18: the Android app's play and speed reports are tagged product 'android' (docs/telemetry.md).
--
-- NOT RUN BY THE GAME. The owner applies it once, by hand, in the Supabase SQL editor. It MUST be applied BEFORE an Android
-- build that sends product 'android' reaches a phone: until then the database refuses those rows (unknown product).
-- Additive only: it changes NO data and touches no save, profile or colony table. Safe to run again (drop if exists, then add).
-- Needs: 0011 (v16 telemetry: the product column). Rollback: run the two constraints again without 'android'
-- (only after deleting any rows with product 'android').

alter table public.crash_reports drop constraint if exists crash_reports_product_check;
alter table public.crash_reports add constraint crash_reports_product_check
  check (product in ('web', 'ios-app', 'board', 'family', 'swift', 'android'));

alter table public.perf_reports drop constraint if exists perf_reports_product_check;
alter table public.perf_reports add constraint perf_reports_product_check
  check (product in ('web', 'ios-app', 'board', 'family', 'swift', 'android'));
