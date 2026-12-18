-- Lines 462-end of docs/supabase-v11-cat-login.sql (STEP 3: hop codes, hops table + four functions). Split from the source; SQL unchanged. Needs 0004 first.
-- ══ STEP 3 — hop codes ════════════════════════════════════════════════
-- What: one private table (hops), four functions (hop_open, hop_join, hop_answer, hop_poll) and two limit names
--   (hop-open, hop-miss). Nothing else is touched: no save, no profile, no function of steps 1 or 2.
-- Changes for players: "Add a device" and "I have a hop code" start to work (before this they say "not ready yet"
--   and change nothing). Needs step 1 (it uses v10's counters and the same load-miss rule). Not step 2.
-- Safe to re-run: yes (the table is "if not exists", the functions are "create or replace", the limit rows are
--   "do nothing" on conflict, so it never overwrites a limit you changed).
-- Rollback: nothing is moved or kept. Run these, in this order:
--   drop function if exists public.hop_poll(text);
--   drop function if exists public.hop_answer(text, text, boolean);
--   drop function if exists public.hop_join(text);
--   drop function if exists public.hop_open(text, text);
--   drop table if exists public.hops;
--   delete from public.ww_limits where name in ('hop-open', 'hop-miss');
--   (a hop that was open at that moment is simply gone; a device that was adding a cat is told "that code didn't work")
do $$
begin
  if to_regprocedure('public.peek_save(text,text)') is null or to_regprocedure('public.sync_save(text,text,integer,jsonb,integer)') is null then
    raise exception 'Whisker Walk v11 step 3: step 1 of docs/supabase-v11-cat-login.sql has not been run. Run step 1 first.';
  end if;
end $$;

insert into public.ww_limits (name, window_secs, per_visitor, unknown, world) values
  ('hop-open',  3600,  12,    60,    600),
  ('hop-miss',   600,  10,    50,    300),
  ('hop-miss', 86400,  40,  3600,  36000)
  on conflict (name, window_secs) do nothing;

create table if not exists public.hops(
  hop text primary key,
  code text not null unique,
  expires_at timestamptz not null,
  joiner_ticket text,
  answer text check (answer in ('yes', 'no')),
  handoff jsonb
);
alter table public.hops enable row level security;
revoke all on public.hops from public, anon, authenticated;

-- The device that has the cat asks for a hop code (and, asking again, whether anyone has typed it).
create or replace function public.hop_open(p_code text, p_secret text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  existing record;
  cur record;
  v_alpha constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_hop text;
  v_bytes bytea;
  v_n integer;
begin
  if p_code is null or length(p_code) > 64 or p_secret is null or length(p_secret) > 128 then
    return jsonb_build_object('status', 'bad');
  end if;
  if ww_over('load-miss') then return jsonb_build_object('status', 'busy'); end if;
  select * into existing from saves where code = p_code for update;
  if not found then
    perform ww_hit('load-miss');
    return jsonb_build_object('status', 'denied');
  end if;
  if existing.secret is distinct from p_secret then
    perform ww_hit('load-miss');
    return jsonb_build_object('status', 'denied');
  end if;
  delete from hops where expires_at <= now();
  -- a hop the cat said No to is over (a new one may be asked for); a Yes not yet fetched is kept
  delete from hops where code = p_code and answer = 'no';
  select x.hop, x.joiner_ticket, x.answer into cur from hops x where x.code = p_code;
  if found then
    return jsonb_build_object('status', 'ok', 'hop', cur.hop, 'waiting', cur.joiner_ticket is not null and cur.answer is null);
  end if;
  if not ww_hit('hop-open') then return jsonb_build_object('status', 'busy'); end if;
  loop
    v_hop := '';
    v_bytes := decode(md5(gen_random_uuid()::text), 'hex');
    for v_n in 0..5 loop
      v_hop := v_hop || substr(v_alpha, 1 + ((get_byte(v_bytes, 2 * v_n) * 256 + get_byte(v_bytes, 2 * v_n + 1)) % length(v_alpha)), 1);
    end loop;
    exit when not exists (select 1 from hops x where x.hop = v_hop);
  end loop;
  insert into hops (hop, code, expires_at) values (v_hop, p_code, now() + interval '10 minutes');
  return jsonb_build_object('status', 'ok', 'hop', v_hop, 'waiting', false);
end $$;

-- The new device types the six characters. This only asks: the first device still has to tap Yes.
create or replace function public.hop_join(p_hop text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_hop text := upper(btrim(coalesce(p_hop, '')));
  v_ticket text;
  r record;
begin
  if ww_over('hop-miss') then return jsonb_build_object('status', 'busy'); end if;
  if v_hop !~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$' then
    perform ww_hit('hop-miss');
    return jsonb_build_object('status', 'none');
  end if;
  delete from hops where expires_at <= now();
  select * into r from hops where hop = v_hop for update;
  if not found or r.joiner_ticket is not null then
    perform ww_hit('hop-miss');
    return jsonb_build_object('status', 'none');
  end if;
  v_ticket := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  update hops set joiner_ticket = v_ticket where hop = v_hop;
  return jsonb_build_object('status', 'ok', 'ticket', v_ticket);
end $$;

-- The first device taps Yes (p_accept) or No / Cancel. Only the cat's own secret can answer.
create or replace function public.hop_answer(p_code text, p_secret text, p_accept boolean)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare
  existing record;
  v_ticket text;
  v_hop text;
begin
  if p_code is null or length(p_code) > 64 or p_secret is null or length(p_secret) > 128 then
    return 'bad';
  end if;
  if ww_over('load-miss') then return 'busy'; end if;
  select * into existing from saves where code = p_code;
  if not found then
    perform ww_hit('load-miss');
    return 'denied';
  end if;
  if existing.secret is distinct from p_secret then
    perform ww_hit('load-miss');
    return 'denied';
  end if;
  delete from hops where expires_at <= now();
  select h.hop, h.joiner_ticket into v_hop, v_ticket from hops h where h.code = p_code for update;
  if v_hop is null then return 'none'; end if;
  if not coalesce(p_accept, false) then
    if v_ticket is null then
      delete from hops where hop = v_hop;
    else
      update hops set answer = 'no', handoff = null, expires_at = least(expires_at, now() + interval '2 minutes') where hop = v_hop;
    end if;
    return 'ok';
  end if;
  if v_ticket is null then return 'none'; end if;
  update hops
     set answer = 'yes', handoff = jsonb_build_object('code', p_code, 'secret', p_secret),
         expires_at = least(expires_at, now() + interval '2 minutes')
   where hop = v_hop;
  return 'ok';
end $$;

-- The new device asks every three seconds. The cat code and secret come back once, to this ticket only.
create or replace function public.hop_poll(p_ticket text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r record;
  v_code text;
  v_secret text;
begin
  if p_ticket is null or p_ticket !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('status', 'none');
  end if;
  delete from hops where expires_at <= now();
  select * into r from hops where joiner_ticket = p_ticket for update;
  if not found then return jsonb_build_object('status', 'none'); end if;
  if r.answer = 'yes' then
    v_code := r.handoff ->> 'code';
    v_secret := r.handoff ->> 'secret';
    delete from hops where hop = r.hop;
    return jsonb_build_object('status', 'ok', 'code', v_code, 'secret', v_secret);
  end if;
  if r.answer = 'no' then
    delete from hops where hop = r.hop;
    return jsonb_build_object('status', 'denied');
  end if;
  return jsonb_build_object('status', 'wait');
end $$;

revoke execute on function public.hop_open(text, text) from public, anon, authenticated;
revoke execute on function public.hop_join(text) from public, anon, authenticated;
revoke execute on function public.hop_answer(text, text, boolean) from public, anon, authenticated;
revoke execute on function public.hop_poll(text) from public, anon, authenticated;
grant execute on function public.hop_open(text, text) to anon;
grant execute on function public.hop_join(text) to anon;
grant execute on function public.hop_answer(text, text, boolean) to anon;
grant execute on function public.hop_poll(text) to anon;

notify pgrst, 'reload schema';
