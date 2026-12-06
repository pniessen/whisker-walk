-- Copied from docs/supabase-v14-revoke-old-functions.sql (keep identical).
-- Whisker Walk v14: close the older game functions to PUBLIC and `authenticated`.
--
-- NOT RUN. The owner runs this by hand in the Supabase SQL editor; nothing in
-- the game or its tests touches the live database.
--
-- Why: the v7-v10 functions below were each granted to `anon` but never had
-- EXECUTE taken away from PUBLIC (Postgres's default), so a signed-in
-- (`authenticated`) caller and any other role could run them too. The game
-- only ever uses the anon key, and every one of these is still called by
-- src/cloud.js, so `anon` KEEPS execute (re-granted below, harmless if already
-- held). Only PUBLIC and `authenticated` are closed. The v11 and v10 helper
-- functions already have this (0003, 0004, 0005, 0006), and are not touched.
--
-- Safe to run twice (revoke and grant are idempotent). Changes no table, no
-- function body and no data.
--
-- UNDO (only if something breaks; this re-opens the functions):
--   grant execute on function public.<name>(<types>) to public, authenticated;
--   (the full list with types is the revoke list below)

revoke execute on function public.colony_dress(text, text, text, text) from public, authenticated;
revoke execute on function public.colony_feed(text, text, text, text, text, real, real, integer, boolean) from public, authenticated;
revoke execute on function public.colony_invite_answer(text, text, boolean) from public, authenticated;
revoke execute on function public.colony_invite_join(text, text, text) from public, authenticated;
revoke execute on function public.colony_invite_open(text, text) from public, authenticated;
revoke execute on function public.colony_sync(text, text, jsonb) from public, authenticated;
revoke execute on function public.colony_trade_answer(text, text, bigint, boolean) from public, authenticated;
revoke execute on function public.colony_trade_cancel(text, text, bigint) from public, authenticated;
revoke execute on function public.colony_trade_offer(text, text, text, text) from public, authenticated;
revoke execute on function public.delete_player(text, text) from public, authenticated;
revoke execute on function public.delete_save(text, text) from public, authenticated;
revoke execute on function public.find_by_friend_code(text) from public, authenticated;
revoke execute on function public.friendships_of(text, text) from public, authenticated;
revoke execute on function public.load_save(text, text) from public, authenticated;
revoke execute on function public.profiles_by_ids(text[]) from public, authenticated;
revoke execute on function public.record_friend_greet(text, text, text, text) from public, authenticated;
revoke execute on function public.upsert_profile(text, text, text, text, jsonb, text) from public, authenticated;
revoke execute on function public.upsert_save(text, text, jsonb, integer) from public, authenticated;

-- anon keeps what the game needs (explicit, so this file stands alone)
grant execute on function public.colony_dress(text, text, text, text) to anon;
grant execute on function public.colony_feed(text, text, text, text, text, real, real, integer, boolean) to anon;
grant execute on function public.colony_invite_answer(text, text, boolean) to anon;
grant execute on function public.colony_invite_join(text, text, text) to anon;
grant execute on function public.colony_invite_open(text, text) to anon;
grant execute on function public.colony_sync(text, text, jsonb) to anon;
grant execute on function public.colony_trade_answer(text, text, bigint, boolean) to anon;
grant execute on function public.colony_trade_cancel(text, text, bigint) to anon;
grant execute on function public.colony_trade_offer(text, text, text, text) to anon;
grant execute on function public.delete_player(text, text) to anon;
grant execute on function public.delete_save(text, text) to anon;
grant execute on function public.find_by_friend_code(text) to anon;
grant execute on function public.friendships_of(text, text) to anon;
grant execute on function public.load_save(text, text) to anon;
grant execute on function public.profiles_by_ids(text[]) to anon;
grant execute on function public.record_friend_greet(text, text, text, text) to anon;
grant execute on function public.upsert_profile(text, text, text, text, jsonb, text) to anon;
grant execute on function public.upsert_save(text, text, jsonb, integer) to anon;

notify pgrst, 'reload schema';
