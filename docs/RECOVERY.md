# Recovery: what can be lost, and how to get it back

Written 2026-11-29. Read with `supabase/README.md` (how the backend is built) and `docs/RELEASING.md` (rolling the site back).

## What lives where

| Thing | Where | If it is lost |
|---|---|---|
| The game's code | GitHub (`pniessen/whisker-walk`, public) | Any clone has the full history. The site rebuilds from `main` (re-run the deploy workflow). |
| The built site | GitHub Pages | Re-run `deploy.yml`, or roll back (docs/RELEASING.md). |
| A child's progress | **Their own device** (offline-first; docs/PRIVACY.md) | Only that device has it unless Cloud save is on. |
| A cloud save, cat profiles, friend links, shared colonies | **Supabase** project `whisker-walk` (Postgres 17, us-west-2, **Pro plan**) | This is the only data the owner holds for others. Everything below is about it. |
| Crash and performance reports | Supabase (`crash_reports`, `perf_reports`) | Disposable. Never worth a restore. |
| The family word set and keys | The key is not in the repo; the word set is, but sealed (`src/seriesvault.js`; docs/COLONY-SETUP.md, `scripts/series.mjs`) | Keep your own copy of the family code. |

The cloud is a **synced copy**, not the only copy: a child with Cloud save on still has the save on the device. So losing the cloud database costs the sync and any cat made on a device that has since been wiped, not everyone's progress. That is what keeps this a "small" risk, and also why a restore of cloud data should never overwrite a newer device save without the game's own merge (the game reconciles by revision: `saves.rev`, migration 0004).

## What the device keeps (no Supabase needed)

Besides the live save, a device keeps a few raw copies beside it (`src/progbackups.js`): a save this build could not read, what the first *Load from cloud* replaced (a later load does not write over it until it is used or 30 days old), what the last *Start over* erased, what the first catch-up of the day replaced, and what the last restore replaced. Three of them have a button under the Cloud save (My cat) sheet, only while they exist: *Undo the last cloud load*, *Bring back the save from before Start over* and *Try to restore* (each asks first). The catch-up and restore copies have no button. So a parent who regrets a Start over or a cloud load can usually undo it on that same device without any backend. Each copy also records which cloud cat (save code) was linked when it was kept. Bringing a copy back on a device linked to a different cat takes the cloud link off first, so the restored save is unlinked and can never write over the other cat's cloud save; a grown-up links it again with *Load from cloud* if wanted (review 2026-12-10, finding 2). A copy of the same cat keeps the link. A copy with no cat recorded (an older one) counts as another cat. The game also asks the browser once to keep its storage when space runs short (`src/savekeep.js`). (`src/monthlysave.js` is the monthly errand's save key, not a backup.)

## What is already covered (confirm in the dashboard)

The project is on the Pro plan. As far as the documentation says (check the current Supabase pages, they change): Pro keeps **daily backups for 7 days**; **point-in-time recovery** is a paid add-on, not included. Look at: *Supabase dashboard > Database > Backups*. Write down here what you see:

- Daily backups on? **Yes.** Checked 2026-11-29 in the dashboard (Database > Backups > Scheduled backups): one "physical" backup per day, taken about 12:50 to 13:10 UTC ("around midnight of the project's region"). Eight were listed, 22 to 29 November, so retention is at least 7 days.
- Point-in-time recovery on? **No** (confirmed 2026-11-29). So the finest restore point is the last daily backup: up to about a day of changes (new saves, friend links) can be lost in a restore. It is a paid add-on whose price is well above what this game needs; the optional offline dump below (not taken regularly, see the decision there) is the second line instead. Revisit if the cloud features become something families rely on daily.
- Last restore drill: none yet (see below).
- The page notes that **Storage objects are not included** in database backups. The game keeps nothing in Supabase Storage (its tables and functions only), so this does not apply today.

That covers "someone ran a bad query yesterday". It does **not** cover: the project being deleted or suspended, the account being locked, or a backup you need that is older than the window. For those, keep your own copy (next section).

## Your own offline copy (optional; the owner has chosen not to keep one)

**Decision, 2026-11-29:** the owner does not intend to take offline dumps regularly. The accepted risk: if the Supabase project or account were lost, the cloud saves, friend links and shared colonies would be gone (devices keep their own saves, because the game is offline-first, and an empty backend can be rebuilt from `supabase/migrations`). What covers the likely problems instead is the daily backups above (about 7 days, restorable in place or into a new project). The cheap extra step is a second member on the Supabase organization, so one lost login is not the end. The script below stays in the repo for anyone who wants a copy, or for a one-off before a risky change.


`scripts/backup-cloud.sh` writes an encrypted dump **outside the repository**, to `~/whisker-walk-backups/` by default. Why outside and encrypted: this repository is public, so its workflow artifacts and logs are public too, and the data is children's saves. Never commit a dump, never attach one to an issue, never make a workflow that uploads one.

```
scripts/backup-cloud.sh --check                       # which tools you have (connects to nothing)
read -rs SUPABASE_DB_URL; export SUPABASE_DB_URL      # paste the connection string; nothing is echoed or saved in history
scripts/backup-cloud.sh                               # asks for a passphrase (openssl, built into macOS)
# or: AGE_RECIPIENT=age1... scripts/backup-cloud.sh   (an age key, if you use age); gpg is used if present and neither is set
```

- The connection string is the **database password URL** (dashboard > Project settings > Database > Connection string). It is a secret. Not the anon key: that one is public and cannot read these tables.
- You need `pg_dump` **17 or newer** (the project is on Postgres 17). Encryption needs nothing extra: the script uses `openssl`, which macOS has (`--check` confirms it supports the passphrase mode). `pg_dump` is the only thing to install, and a language package manager such as `uv` or `pip` will not give you it: the easy ways are [Postgres.app](https://postgresapp.com) (add `/Applications/Postgres.app/Contents/Versions/17/bin` to `PATH`), Homebrew's `postgresql@17`, or Docker's `postgres:17` image.
- It dumps the `public` schema (tables and functions) and skips the throwaway rate-limit counters (`ww_rate`, `ww_counts`).
- Store the result somewhere that is not this computer only (an encrypted drive, a password manager's file storage). Keep the passphrase (or `age` key) in a password manager, separate from the dump. A forgotten passphrase means an unreadable backup.
- How often: monthly is plenty for a game this size, and before any migration you apply by hand.

## Restore, three ways (smallest first)

1. **A recent mistake (inside the 7 days):** dashboard > Database > Backups > pick the day > Restore. This rolls the *whole* database back to that day, so everything written since is lost (new saves, new friend links). Do it only after you have taken a fresh dump first (above) so nothing is unrecoverable.
2. **One table or a few rows:** restore the dump into a **scratch** project (below), then copy only what you need across with SQL (`insert ... select` through `dblink`, or export and import the rows). Do not restore over the live database.
3. **The project is gone:** make a new project, then rebuild.
   1. Create the project (Postgres 17). Apply `supabase/migrations/0001` to `0012` in order in the SQL editor (the apply order, and the three-step v11 caveat, are in `supabase/README.md`; on a fresh project they can run as a batch). `0010` (co-walk rooms) stops with a clear message unless Realtime is enabled on the project, so check that first.
   2. Load the data: `pg_restore --no-owner --data-only --dbname "$NEW_DB_URL" <dump>` (decrypt first: `openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in file.dump.enc -out file.dump`, or `age -d -i key.txt file.age > file.dump`, or `gpg -d file.gpg > file.dump`). If `ww_salt` or `ww_limits` complain about existing rows, the migrations seeded them: restore with `--disable-triggers` for those tables or skip them (`-T public.ww_salt -T public.ww_limits`), the defaults are fine.
   3. Point the game at it: change the repository secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (GitHub > Settings > Secrets and variables > Actions) and re-run `deploy.yml`. The URL is also what the Content-Security-Policy allows (docs/csp.md), so the build must be remade, not just the secret changed. The iOS app bundles its own copy: rebuild and reinstall it (ios/README.md).
   4. Update `.github/workflows/keepalive.yml`'s secrets the same way (it pings the project so the free tier never pauses; harmless on Pro but keep it correct).

## The restore drill (do this once, then every few months)

A backup nobody has restored is a hope. Once:

0. The easiest drill needs no dump at all: Database > Backups > **Restore to new project (Beta)** restores one of the scheduled backups into a *new* project and leaves the live one alone. It may add a second project's cost while it exists (check the price shown before you confirm; the feature is in Beta, so the wording may change). Use it for steps 2 and 3 below; then delete the new project. The script's dump is still worth a drill of its own once, because it is the copy that survives losing the account.
1. Take a dump with the script. 
2. Create a throwaway Supabase project. Apply the twelve migrations (`0001` to `0012`). Restore the dump into it as in way 3, step 2.
3. In the SQL editor of the scratch project check: `select count(*) from saves;` and `from profiles;` roughly match the live counts; `select count(*) from pg_proc where pronamespace = 'public'::regnamespace;` is 35; every public table has row level security (`select relname from pg_class where relkind='r' and relnamespace='public'::regnamespace and not relrowsecurity;` returns nothing).
4. Delete the scratch project. Note the date and what you found in the checklist above.

I have **not** run this drill: it needs a database password and a second project, which are yours to create. The migrations and their test (`test/supabase-schema.test.js`) make step 2 possible; they do not prove a restore works.

## If you lose access

- GitHub account: the code is public and cloned wherever you have a copy; add a second owner to the repository and to the Supabase organization so one lost login is not the end.
- Supabase account: same, add a second organization member. Put the database password and the family code in a password manager that someone you trust can open.
