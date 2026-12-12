# Whisker Walk backend (Supabase): schema and security rules

This directory makes the database reviewable and reproducible. Nothing here is
ever run against the live project by CI, the game or any tool: the owner runs
SQL by hand in the Supabase SQL editor. The test `test/supabase-schema.test.js`
checks these files as text. `test/cloudsave.sql.test.js` applies every migration,
in order, to a throwaway in-process Postgres (PGlite, no server, no network) and
calls `peek_save`, `sync_save` and `upsert_save`; the other functions
(`rotate_cat_code`, hops, rooms, reports) are not called by it.

The files in `migrations/` and `history/` are **copies** of `docs/supabase-*.sql`.
The originals stay where they are (code comments and `.github/workflows/keepalive.yml`
cite them by path). If an original changes, re-copy it; the test fails if a
migration drifts from its source.

## Apply order (a NEW project)

| # | File | Source | What it does |
|---|------|--------|--------------|
| 0001 | `0001_setup_v7_v8_saves_profiles.sql` | `docs/supabase-setup.sql` | Tables `saves`, `profiles`, `friendships`, `ww_rate`. All four locked (RLS on, anon revoked). Rate-limit helpers `ww_rate_hit/over`. RPCs `upsert_save`, `load_save`, `upsert_profile`, `record_friend_greet`, `profiles_by_ids`, `find_by_friend_code`, `friendships_of`, `delete_save`. It is the v7 schema with the v7 secret fix and all of v8 (incl. STEP B) already folded in. |
| 0002 | `0002_colony.sql` | `docs/supabase-colony.sql` | Six private `colony_*` tables, `colony_authed` helper, nine colony RPCs, `delete_player`. Refuses to run unless `profiles` exists. |
| 0003 | `0003_limits_v10.sql` | `docs/supabase-v10-limits.sql` | Per-visitor rate limits: tables `ww_salt`, `ww_limits`, `ww_counts`, `ww_cleanup_state`; helpers `ww_visitor/over/hit`; **replaces** `upsert_save`, `load_save`, `upsert_profile`, `find_by_friend_code`, `delete_save`, `delete_player`; adds `ww_purge_player`, clean-up functions (installed OFF) and `ww_cleanup_tick` (anon-callable). Its STEP 0 (header probe) and STEP 5 (turn clean-up on) are inside `/* */` blocks: owner-only, by hand, not part of "Run". |
| 0004 | `0004_cat_login_v11_step1_revisions.sql` | `docs/supabase-v11-cat-login.sql`, preamble + STEP 1 | `saves.rev/last_seen/v`, `peek_save`, `sync_save`, `upsert_save` (+1 line). |
| 0005 | `0005_cat_login_v11_step2_codes.sql` | same file, STEP 2 | Four-word cat codes, `rotate_cat_code`, `upsert_save` again. Needs 0004. |
| 0006 | `0006_cat_login_v11_step3_hops.sql` | same file, STEP 3 | Table `hops`, `hop_open/join/answer/poll`. Needs 0004. |
| 0007 | `0007_crash_reports_v12.sql` | `docs/supabase-v12-crash-reports.sql` | Table `crash_reports`, anon INSERT only. |
| 0008 | `0008_perf_reports_v13.sql` | `docs/supabase-v13-perf-reports.sql` | Table `perf_reports`, anon INSERT only. |
| 0009 | `0009_revoke_old_functions.sql` | `docs/supabase-v14-revoke-old-functions.sql` | 18 older functions: EXECUTE revoked from PUBLIC and `authenticated`; anon keeps it. |
| 0010 | `0010_coop_rooms_private.sql` | `docs/supabase-v15-private-rooms.sql` | Private co-walk rooms: tables `coop_rooms`, `coop_members` (locked), RPCs `coop_room_open/join/kick/leave`, `coop_topic_ok`, and Realtime authorization policies on `realtime.messages` (private channels only). Needs 0001 (profiles, rate limits) and 0002 (`colony_authed`). Applied live 2026-12-06 (as v15_private_rooms). |
| 0011 | `0011_telemetry_v16.sql` | `docs/supabase-v16-telemetry.sql` | `product` on `crash_reports` and `perf_reports`; perf kinds `session`, `walk`, `warn`, `use`, `step`; one bounded flat `detail` jsonb; per-visitor rate limits on both tables (`ww_report_gate` trigger on the v10 counters). anon stays INSERT only. See `docs/telemetry.md`. Applied live 2026-12-06 (as v16_telemetry). |
| 0012 | `0012_report_retention_v17.sql` | `docs/supabase-v17-report-retention.sql` | Reports kept 180 days: the v16 gate also deletes `crash_reports` and `perf_reports` rows older than 180 days on about 1 insert in 200. Applied live 2026-12-06 (as v17_report_retention). |

### Why `docs/supabase-v11-cat-login.sql` is split in three

Its own header says "run one step at a time" (step 2 only after every device has
the *My cat* sheet build; step 3 last). The migrations cut the file at its
`══ STEP` lines; the SQL is unchanged. 0004 carries the file's preamble and
runbook. **Do not** apply 0004 to 0006 in a batch on the live project without
reading the gating notes in 0004's header. (A fresh project has no old
clients, so a batch is fine there.) The test proves the three parts add up to
the source, ignoring blank lines.

### Superseded files: `history/`

| File | Status |
|------|--------|
| `history/v7_secret_fix.sql` | Folded into 0001. Running it after v8 puts weaker functions back. Rollback tool only. |
| `history/v8_hardening.sql` | The upgrade path for the pre-v8 **live** database. 0001 already equals it, STEP B included. STEP B (revoke public reads of `profiles` and `friendships`) is a commented block to run by hand once every device has the new client. |
| `history/v9_delete.sql` | Adds `delete_save` / `delete_player`; 0001 and 0002 already have both, word for word. |

Do **not** apply `history/` to a new project. Order for the live database, as
it happened: setup (v7) -> colony -> v7 fix (optional) -> v8 -> STEP B -> v9 ->
v10 -> v11 steps -> v12 -> v13 -> v14 (0009) -> v16 (0010). After v10, re-running 0001, 0002, v8 or v9
re-installs the old world-wide-limit versions of six functions: run 0003 again
straight after (v10 section D says this).

Which script supersedes which (a function's last definition wins):
`upsert_save`: 0001 -> 0003 -> 0004 -> 0005. `load_save`, `upsert_profile`,
`find_by_friend_code`, `delete_save`, `delete_player`: 0001/0002 -> 0003.

## What the public (anon) key can do

The game ships `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`. That key is
public; the security model is "RLS on, no policies, no table grants; every
operation is a SECURITY DEFINER function that checks a per-device secret".

**Tables (final state, asserted by the test):**

| Table | anon |
|-------|------|
| `crash_reports`, `perf_reports` | INSERT only (RLS policy `for insert to anon with check (true)`; column CHECKs bound each row). No select/update/delete. Maintainer reads with the service key. |
| every other table (`saves`, `profiles`, `friendships`, `ww_*`, `colony*`, `hops`) | nothing |

**Functions callable by anon** (secret = capability held by the device):

- Saves: `upsert_save`, `load_save`, `peek_save`, `sync_save`, `rotate_cat_code`, `delete_save` (code + secret; `load_save` is code only, rate limited per visitor).
- Hops (new device pairing): `hop_open`, `hop_answer` (cat secret), `hop_join` (6-char hop code), `hop_poll` (ticket; the only call that ever returns a code + secret, once).
- Profiles/friends: `upsert_profile`, `record_friend_greet`, `friendships_of` (id + secret), `profiles_by_ids` (public columns for given ids), `find_by_friend_code` (prefix lookup, rate limited), `delete_player`.
- Colony: `colony_invite_open/join/answer`, `colony_sync`, `colony_feed`, `colony_dress`, `colony_trade_offer/answer/cancel` (all check the secret).
- `ww_cleanup_tick()`: anon-callable by design (no secret, no argument). It does a counter sweep at most every 5 minutes and, only if the owner has switched clean-up on, the real clean-up at most every 20 hours.

Everything else (`ww_rate_*`, `ww_hit/over/visitor`, `colony_authed`, `ww_purge_player`, `ww_cleanup*`, `ww_counts_sweep`) has EXECUTE revoked from PUBLIC, anon and authenticated.

Client entry points: `src/cloud.js` (all RPCs), `src/crashlog.js`, `src/perfupload.js` (inserts). `src/cloud.js` also has a legacy `select('profiles'|'friendships')` fallback, used only when an RPC is missing; after 0001 it would get a permission error (intended).

## Keep-alive dependency

`.github/workflows/keepalive.yml` POSTs `/rest/v1/rpc/profiles_by_ids` with
`{"p_ids": []}` twice a week and expects HTTP 200 and `[]`. It is in 0001. It
must stay: anon-executable, `stable`, and free of rate-limit calls and writes
(the test checks these). If it is dropped or renamed the job fails with 404.

## Not covered / open questions

1. **Live state is unverified.** No live project was touched. Whether the live database has run v10-v13, and whether STEP B has run, is not known from the repo. The repo says v12 and v13 are "NOT RUN" (owner runs by hand); v11 says "this file is text: nothing has run it". If those are not yet run on the live project, the client's `rotate_cat_code`, `hop_*`, `peek/sync_save` and the report inserts fail quietly (by design).
2. **Does 0001..0008 applied in one go equal the live database?** Plausible but untested; needs a throwaway Supabase project or local `supabase start` + `supabase db reset`. The `supabase/` dir has no `config.toml` yet, so the CLI cannot use it as is.
3. The migrations contain `notify pgrst, 'reload schema'` and idempotent `if not exists` guards, so re-applying is safe, but they were written for the SQL editor, not for the CLI's migration table.
4. `ww_cleanup_tick` is callable by anyone with the anon key. Impact is bounded (see above) and the clean-up is OFF; worth knowing before the owner enables it.
5. `perf_reports` / `crash_reports` have no server-side rate limit (the SQL comments say so). Anyone with the anon key can insert rows (each bounded by CHECKs). Storage growth, not data exposure.
6. Realtime rooms (co-walk) use Supabase Realtime channels, not these tables; their rules are outside this directory.

## Live project check (2026-11-29, project `whisker-walk`, read-only)

Checked with the Supabase tools; nothing was changed.

- **Applied:** the migrations list shows `v12_crash_reports` and `v13_perf_reports` (applied 2026-11-28). The v11
  functions (`peek_save`, `sync_save`, `rotate_cat_code`, `hop_open`/`hop_join`/`hop_poll`/`hop_answer`) exist, so
  v11 steps 1 to 3 have been run. The "NOT RUN" / "nothing has run it" lines in the headers of the original
  `docs/supabase-v11-*.sql`, `v12` and `v13` files are out of date. Do not re-run them.
- **Tables:** all 17 public tables have row level security on. The only policies are the two insert-only ones on
  `crash_reports` and `perf_reports`; `anon` holds INSERT on those two and nothing on any other table.
- **Functions:** all 35 public functions are `security definer` with `search_path = public, pg_temp`. Exactly 26 are
  executable by `anon`, the set `test/supabase-schema.test.js` pins. The nine internals (`colony_authed`,
  `ww_cleanup`, `ww_counts_sweep`, `ww_hit`, `ww_over`, `ww_purge_player`, `ww_rate_hit`, `ww_rate_over`,
  `ww_visitor`) are not executable by `anon` or PUBLIC.
- **Security advisor:** no errors. The 15 INFO notes are the tables with RLS and no policy (deny all, by design: the
  game only reaches data through the functions). The WARN notes list the 26 `anon`-callable definer functions, which
  is the design.
- **One tidy-up that is not part of any script:** 13 of the older functions (`colony_*`, `delete_*`, `find_by_friend_code`,
  `friendships_of`, `load_save`, `profiles_by_ids`, `record_friend_greet`, `upsert_*`) are also executable by PUBLIC,
  so by the `authenticated` role too (the advisor's second WARN). The game never signs in with Supabase Auth, so
  nothing uses it. `revoke execute on function ... from public` (keeping the `anon` grant) would close it; the
  newer functions already do this. Not done here.
