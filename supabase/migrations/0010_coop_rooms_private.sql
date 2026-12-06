-- Copied verbatim from docs/supabase-v15-private-rooms.sql (source of truth stays there; private co-walk rooms).
-- Whisker Walk v15: private co-walk rooms (engineering review 2026-12-05, item B / finding #7).
--
-- NOT RUN. The owner runs this by hand in the Supabase SQL editor; nothing in the game or its tests
-- touches the live database. Safe to re-run (idempotent). Needs the v7 setup (profiles) and the v10
-- limits (ww_rate_hit / ww_rate_over) already applied, and Realtime switched on (it is).
--
-- WHY. A typed co-walk room used to be a PUBLIC Realtime channel named after a 4-letter code made with
-- Math.random: anyone holding the public key could guess a code, see the cats' names and join. Now:
--   * the code is 6 characters from crypto.getRandomValues (the client makes it);
--   * the code is only a way to ASK. The room's channel is PRIVATE and its name is a long random
--     topic the server makes (about 244 bits) and hands out only through coop_room_join, to a caller
--     who holds a valid cat secret and the code, at most 20 wrong guesses per cat per 10 minutes;
--   * Realtime authorization (policies on realtime.messages below) lets the public key read or write a
--     private channel only while its topic is a live room's topic;
--   * the host can send a cat away (coop_room_kick): that cat is banned from the room and the topic is
--     changed, so everyone else moves to the new topic (they ask coop_room_join again) and the sent-away
--     cat cannot follow.
-- What this does NOT touch: pair rooms ('P' + a 16-character colony id the server never publishes) stay
-- on their own public channel names, and so do rooms of game builds older than this change.
--
-- Adds two private tables (RLS on, no policies, anon revoked: only the functions below read them), five
-- functions, and two policies on realtime.messages. It changes no existing table or function.

do $$
begin
  if to_regclass('public.profiles') is null then
    raise exception 'Whisker Walk: the profiles table is missing. Run docs/supabase-setup.sql first.';
  end if;
  if to_regclass('public.ww_rate') is null then
    raise exception 'Whisker Walk: the rate-limit table is missing. Run docs/supabase-setup.sql first.';
  end if;
  if to_regclass('realtime.messages') is null then
    raise exception 'Whisker Walk: realtime.messages is missing. Is Realtime enabled on this project?';
  end if;
end $$;

-- ── Tables ────────────────────────────────────────────────────────────

-- One row per open room. host_id is unique: opening a new room replaces my old one.
create table if not exists public.coop_rooms (
  code text primary key check (code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$'),
  topic text not null unique,
  host_id text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

-- Who asked in (the host first), and who was sent away (banned stays true for the room's life).
create table if not exists public.coop_members (
  code text not null references public.coop_rooms(code) on delete cascade,
  player_id text not null,
  pet_name text,
  banned boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (code, player_id)
);

alter table public.coop_rooms enable row level security;
alter table public.coop_members enable row level security;
revoke all on public.coop_rooms from anon, authenticated;
revoke all on public.coop_members from anon, authenticated;

-- ── RPCs (SECURITY DEFINER; the cat's secret is the capability) ───────

-- The host opens a room under the 6-character code the device made.
-- 'taken': the code is in use (the device makes another). The room lasts 6 hours.
create or replace function public.coop_room_open(p_player_id text, p_secret text, p_code text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_topic text := 'coop:' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not colony_authed(p_player_id, p_secret) then
    return jsonb_build_object('status', 'denied');
  end if;
  if not ww_rate_hit('coopopen:' || p_player_id, 600, 30) then
    return jsonb_build_object('status', 'busy');
  end if;
  if v_code !~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$' then
    return jsonb_build_object('status', 'bad-code');
  end if;
  -- housekeeping: every expired room, and my old one (replaced below)
  delete from coop_rooms r where r.expires_at <= now() or r.host_id = p_player_id;
  if exists (select 1 from coop_rooms r where r.code = v_code) then
    return jsonb_build_object('status', 'taken');
  end if;
  insert into coop_rooms (code, topic, host_id, expires_at)
    values (v_code, v_topic, p_player_id, now() + interval '6 hours');
  insert into coop_members (code, player_id, pet_name)
    values (v_code, p_player_id, (select pr.pet_name from profiles pr where pr.player_id = p_player_id));
  return jsonb_build_object('status', 'ok', 'topic', v_topic, 'host', true);
exception when unique_violation then
  return jsonb_build_object('status', 'taken');
end $$;

-- A typed code: ask for the room's topic. A wrong or expired code reads the same ('bad-code') and
-- counts against the cat: 20 a 10 minutes, then 'busy'. 'removed': the host sent this cat away.
create or replace function public.coop_room_join(p_player_id text, p_secret text, p_code text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_room coop_rooms%rowtype;
  v_banned boolean;
begin
  if not colony_authed(p_player_id, p_secret) then
    return jsonb_build_object('status', 'denied');
  end if;
  if ww_rate_over('coopjoin:' || p_player_id, 600, 20) then
    return jsonb_build_object('status', 'busy');
  end if;
  select * into v_room from coop_rooms r where r.code = v_code and r.expires_at > now();
  if not found then
    perform ww_rate_hit('coopjoin:' || p_player_id, 600, 20);
    return jsonb_build_object('status', 'bad-code');
  end if;
  select m.banned into v_banned from coop_members m where m.code = v_code and m.player_id = p_player_id;
  if coalesce(v_banned, false) then
    return jsonb_build_object('status', 'removed');
  end if;
  -- a bound on the table, not on the room (the game caps a room at 4 cats itself)
  if v_banned is null and (select count(*) from coop_members m where m.code = v_code) >= 16 then
    return jsonb_build_object('status', 'full');
  end if;
  insert into coop_members (code, player_id, pet_name)
    values (v_code, p_player_id, (select pr.pet_name from profiles pr where pr.player_id = p_player_id))
  on conflict (code, player_id) do nothing;
  return jsonb_build_object('status', 'ok', 'topic', v_room.topic, 'host', v_room.host_id = p_player_id);
end $$;

-- The host sends a cat away: it is banned from the room and the topic is changed. Returns the new topic.
create or replace function public.coop_room_kick(p_player_id text, p_secret text, p_code text, p_target text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_topic text := 'coop:' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not colony_authed(p_player_id, p_secret) then
    return jsonb_build_object('status', 'denied');
  end if;
  if p_target is null or p_target = p_player_id then
    return jsonb_build_object('status', 'bad-target');
  end if;
  if not exists (select 1 from coop_rooms r where r.code = v_code and r.host_id = p_player_id and r.expires_at > now()) then
    return jsonb_build_object('status', 'denied');
  end if;
  insert into coop_members (code, player_id, banned) values (v_code, p_target, true)
    on conflict (code, player_id) do update set banned = true;
  update coop_rooms r set topic = v_topic where r.code = v_code;
  return jsonb_build_object('status', 'ok', 'topic', v_topic);
end $$;

-- A cat leaves: its row goes (a banned row stays). Nothing to learn from the answer.
create or replace function public.coop_room_leave(p_player_id text, p_secret text, p_code text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not colony_authed(p_player_id, p_secret) then
    return jsonb_build_object('status', 'denied');
  end if;
  delete from coop_members m
    where m.code = upper(btrim(coalesce(p_code, ''))) and m.player_id = p_player_id and not m.banned;
  return jsonb_build_object('status', 'ok');
end $$;

-- What the Realtime policies ask: is this channel name a live room's topic? (A function, because the
-- public key itself may read neither table.) Guessing a topic means guessing 244 random bits.
create or replace function public.coop_topic_ok(p_topic text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from coop_rooms r where r.topic = p_topic and r.expires_at > now());
$$;

revoke execute on function public.coop_room_open(text, text, text) from public, anon, authenticated;
revoke execute on function public.coop_room_join(text, text, text) from public, anon, authenticated;
revoke execute on function public.coop_room_kick(text, text, text, text) from public, anon, authenticated;
revoke execute on function public.coop_room_leave(text, text, text) from public, anon, authenticated;
revoke execute on function public.coop_topic_ok(text) from public, anon, authenticated;
grant execute on function public.coop_room_open(text, text, text) to anon;
grant execute on function public.coop_room_join(text, text, text) to anon;
grant execute on function public.coop_room_kick(text, text, text, text) to anon;
grant execute on function public.coop_room_leave(text, text, text) to anon;
grant execute on function public.coop_topic_ok(text) to anon;

-- ── Realtime authorization: private channels only ─────────────────────
-- These policies apply to channels opened with { private: true } (the game does that for typed rooms).
-- Public channels (pair rooms, older builds) are not affected by them.

drop policy if exists coop_rooms_read on realtime.messages;
drop policy if exists coop_rooms_write on realtime.messages;
create policy coop_rooms_read on realtime.messages for select to anon
  using (realtime.messages.extension in ('broadcast', 'presence') and public.coop_topic_ok(realtime.topic()));
create policy coop_rooms_write on realtime.messages for insert to anon
  with check (realtime.messages.extension in ('broadcast', 'presence') and public.coop_topic_ok(realtime.topic()));

notify pgrst, 'reload schema';

/*
ROLLBACK (owner only; not run): the game then cannot open a typed room until the previous client is back.
drop policy if exists coop_rooms_read on realtime.messages;
drop policy if exists coop_rooms_write on realtime.messages;
drop function if exists public.coop_topic_ok(text);
drop function if exists public.coop_room_leave(text, text, text);
drop function if exists public.coop_room_kick(text, text, text, text);
drop function if exists public.coop_room_join(text, text, text);
drop function if exists public.coop_room_open(text, text, text);
drop table if exists public.coop_members;
drop table if exists public.coop_rooms;
*/
