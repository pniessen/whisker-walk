-- Lines 359-459 of docs/supabase-v11-cat-login.sql (STEP 2: four-word codes, rotate_cat_code). Split from the source; SQL unchanged. Needs 0004 first. Owner runs it only after every device has the My cat sheet build.
-- ══ STEP 2 — four-word codes and changing a code ══════════════════════
-- What: upsert_save is replaced by step 1's text with ONE line changed (a new code may be the old shape,
--   WORD-WORD-WORD-00, or four words of 3 to 6 letters), rotate_cat_code is added, and one limit row.
--   sync_save needs no change: it only looks a row up, it never makes one.
-- Changes for players: new cat codes can be four words (40 bits instead of 30). Old codes keep working
--   forever. "Change my cat code" starts to work (before this it says "not ready yet" and changes nothing).
-- Safe to re-run: yes (functions are "create or replace", the limit row is "do nothing" on conflict).
-- Rollback: put step 1's upsert_save back (run the STEP 1 part of this file again), then:
--   drop function if exists public.rotate_cat_code(text, text, text, text);
--   delete from public.ww_limits where name = 'rotate';
--   (a cat code that was already changed stays changed: the new row is a normal save, and the old code
--   stays as an empty row. Nothing is moved back by this rollback. The four-word codes already made
--   keep working for loads and syncs; only making a NEW four-word code stops.)
do $$
begin
  if to_regprocedure('public.peek_save(text,text)') is null or to_regprocedure('public.sync_save(text,text,integer,jsonb,integer)') is null then
    raise exception 'Whisker Walk v11 step 2: step 1 of docs/supabase-v11-cat-login.sql has not been run. Run step 1 first.';
  end if;
end $$;

insert into public.ww_limits (name, window_secs, per_visitor, unknown, world) values
  ('rotate', 86400, 5, 20, 200)
  on conflict (name, window_secs) do nothing;

create or replace function public.upsert_save(
  p_code text, p_secret text, p_payload jsonb, p_lifetime integer
) returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare existing record;
begin
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' or p_lifetime is null then
    return 'bad';
  end if;
  if octet_length(p_payload::text) > 2097152 then return 'too-big'; end if;
  select * into existing from saves where code = p_code;
  if not found then
    if p_code is null or (p_code !~ '^[A-Z]{4,6}-[A-Z]{4,6}-[A-Z]{4,6}-[0-9]{2}$' and p_code !~ '^[A-Z]{3,6}(-[A-Z]{3,6}){3}$')
       or p_secret is null or length(p_secret) < 16 or length(p_secret) > 128
       or p_lifetime < 0 then
      return 'bad';
    end if;
    if pg_total_relation_size('public.saves') > 300 * 1024 * 1024 then return 'busy'; end if;
    if not ww_hit('new-save') then return 'busy'; end if;
    insert into saves (code, secret, payload, lifetime)
      values (p_code, p_secret, p_payload, p_lifetime);
    return 'created';
  end if;
  if existing.secret is distinct from p_secret then return 'denied'; end if;
  -- v11: a row a new build has revised (sync_save) is never written by this old call, so an
  -- old build cannot overwrite a merged save; it shows today's "cloud has newer progress" line.
  if existing.v >= 2 then return 'stale'; end if;
  if p_lifetime < existing.lifetime then return 'stale'; end if;
  update saves set payload = p_payload, lifetime = p_lifetime, updated_at = now()
    where code = p_code;
  return 'updated';
end $$;

create or replace function public.rotate_cat_code(
  p_code text, p_secret text, p_new_code text, p_new_secret text
) returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare existing record; v_cat text;
begin
  if p_code is null or length(p_code) > 64 or p_secret is null or length(p_secret) > 128
     or p_new_code is null or p_new_code = p_code
     or (p_new_code !~ '^[A-Z]{4,6}-[A-Z]{4,6}-[A-Z]{4,6}-[0-9]{2}$' and p_new_code !~ '^[A-Z]{3,6}(-[A-Z]{3,6}){3}$')
     or p_new_secret is null or length(p_new_secret) < 16 or length(p_new_secret) > 128 or p_new_secret = p_secret then
    return 'bad';
  end if;
  if ww_over('load-miss') then return 'busy'; end if;
  select * into existing from saves where code = p_code for update;
  if not found then
    perform ww_hit('load-miss');
    return 'denied';
  end if;
  if existing.secret is distinct from p_secret then
    perform ww_hit('load-miss');
    return 'denied';
  end if;
  if not ww_hit('rotate') then return 'busy'; end if;
  if exists (select 1 from saves where code = p_new_code) then return 'busy'; end if;
  -- the cat the save names: only a real player id (a cat with no profile rotates the save alone)
  v_cat := existing.payload -> 'cat' ->> 'id';
  if v_cat is not null and v_cat !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return 'bad';
  end if;
  insert into saves (code, secret, payload, lifetime, rev, v, last_seen)
    values (p_new_code, p_new_secret, existing.payload, existing.lifetime, existing.rev + 1, 2, now());
  update saves
     set secret = 'moved-' || md5(random()::text || clock_timestamp()::text), payload = '{}'::jsonb,
         rev = existing.rev + 1, v = 2, updated_at = now()
   where code = p_code;
  if v_cat is not null then
    update profiles set secret = p_new_secret where player_id = v_cat and secret = p_secret;
  end if;
  return 'ok';
end $$;

revoke execute on function public.rotate_cat_code(text, text, text, text) from public, anon, authenticated;
grant execute on function public.rotate_cat_code(text, text, text, text) to anon;
grant execute on function public.upsert_save to anon;

notify pgrst, 'reload schema';
