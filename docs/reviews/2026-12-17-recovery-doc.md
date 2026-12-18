# Review: does docs/RECOVERY.md still match the save-backup code and scripts?

Checked 2026-12-17 against `origin/main` at `d081ed781`. Previous review: `docs/reviews/2026-12-10-recovery-doc.md`. Read only:
no database, dump or secret was touched. `scripts/backup-cloud.sh` was run once, as `--check` only (it connects to nothing).
Line numbers for `docs/RECOVERY.md` are before the two small edits in this PR (the edits add no lines).

Verdict: the device-copy section, the script and the test file are all still real and mostly right. Two wording gaps and one
unfixed old item (the "is 35" function count) turned up.

| # | Doc line: what it says | Evidence | Verdict |
|---|---|---|---|
| 1 | :14 `scripts/series.mjs` is the tool for the family word set | Exists. Header `scripts/series.mjs:3-8` lists `init`, `code`, `seal`, `verify`, `check`; `package.json:26-28` has `series:init`, `series:code`, `series:seal`. Key file is outside the repo (`series.mjs:11`). | true |
| 2 | :14 "Not in the repo (sealed)" for the word set and keys | The key is outside the repo, but the word set is in it as ciphertext: `src/seriesvault.js` (`series.mjs:12-13`). | **imprecise**, fixed in the doc: key not in the repo, word set only sealed |
| 3 | :20 copies sit beside the live save, never in it | `src/progbackups.js:54-62`: each kind has its own key, "never inside the save, so they never reach the cloud payload". | true |
| 4 | :20 lists four copies (unreadable, before cloud load, before Start over, first catch-up of the day) | `progbackups.js:63-69` has five kinds: also `restore`, written by `restoreBackup` before every restore (`src/progpayload.js:208`). | **incomplete**, fixed in the doc |
| 5 | :20 they appear "as *Undo the last cloud load*, *Bring back the save from before Start over* and *Try to restore*" | `src/ui/settingssheet.js:15, 17, 21` has exactly those three buttons. The merge and restore copies have none (`src/ui/homecloudsheets.js:156-158` says so for restore; `settingssheet.js` has no merge row). The old sentence read as if all copies had a button. | **misleading**, fixed in the doc |
| 6 | :20 the Cloud save copy is "kept until used or 30 days old" | `src/catkey.js:86-95`: `UNDO_KEEP_MS` = 30 days only decides whether a *second* Load from cloud may overwrite the first copy (`keepsFirstPair`, used at `progpayload.js:91-94`). Nothing deletes a copy at 30 days (`removeBackup` is called only at `progression.js:92` and `progpayload.js:243`). So the copy is protected for 30 days, then replaced by the next load, otherwise it stays. | **imprecise**, reworded in the doc (no new promise: it describes the code) |
| 7 | :20 Start over keeps what it erased | `src/progression.js:164-170`; a second Start over in a row (no lifetime points) does not replace the kept copy (not stated in the doc; harmless). | true |
| 8 | :20 the first catch-up of the day keeps the copy | `progpayload.js:155-160`: one `merge` copy per UTC day; no copy, no merge. | true |
| 9 | :20 each copy records the cat (save code) linked when it was kept | `progbackups.js:98-101` (`code = linkedCode(storage)`; the cloud copy uses `keptCatCode`, `progpayload.js:94`); read back at `:90`. | true |
| 10 | :20 restoring onto a different cat takes the cloud link off first; same cat keeps it; a copy with no cat counts as another cat | `progpayload.js:217-222`: `here && b.code !== here` unlinks via `unlinkCatKey`, and restore stops (`putKeyBack`) if unlinking fails. `b.code` is null for an old copy (`progbackups.js:90`), so it differs from `here`. When the device has no link (`here` null) nothing is unlinked: nothing could be overwritten. | true |
| 11 | :20 "the game also asks the browser once to keep its storage" (`src/savekeep.js`) | `savekeep.js:35-37` asks once per page load (not once ever). It skips the ask where the browser would show a prompt (`:21-30`, Firefox and Chromium). | **imprecise** (once per page load, and only where no prompt appears); not edited, harmless |
| 12 | :20 `src/monthlysave.js` is a save key, not a backup | `monthlysave.js:1-3`: the monthly errand's `monthly` state. | true |
| 13 | :20 (not mentioned) the unreadable copy also keeps two later ones | `src/savebackupring.js:6` `MORE_KEPT = 2`; extras over 262144 characters are dropped (`:7, 27`). The doc says "a save this build could not read" only. | gap, not edited (detail) |
| 14 | :38 dump goes outside the repository, to `~/whisker-walk-backups/` | `scripts/backup-cloud.sh:36` (`BACKUP_DIR` overrides; not in the doc); refuses a folder inside a git checkout (`:38-41`). | true |
| 15 | :41 `--check` reports tools and connects to nothing | `backup-cloud.sh:22-28`. Run today on the build box: reports `pg_dump`, `pg_restore`, `age`, `gpg` missing, openssl found, exit 3 (pg_dump required). The exit code is 3 whenever pg_dump is missing, even if the rest is fine. | true |
| 16 | :42-43 set `SUPABASE_DB_URL`, run the script; "asks for a passphrase (openssl)" | `:30-33` needs `SUPABASE_DB_URL` (exit 2 if unset). Encryption order is age (only if `AGE_RECIPIENT` set and `age` installed), then **gpg if installed**, then openssl (`:50-61`). On a machine with gpg the passphrase prompt is gpg's, not openssl's. | **imprecise**: line :44 says "gpg is used if present and neither is set", which is right; the comment on :43 is only true without gpg. Not edited |
| 17 | :44 `AGE_RECIPIENT=age1...` | `backup-cloud.sh:50`. If `AGE_RECIPIENT` is set but `age` is not installed it falls through to gpg or openssl with no warning. | true, with that gap |
| 18 | :48 needs `pg_dump` 17 or newer | `:25, :34` only check that `pg_dump` exists; the version is not checked. A too-old one would fail at dump time (pg_dump refuses a newer server). | true as advice; not enforced by the script |
| 19 | :48 openssl is used, `--check` confirms passphrase mode | `openssl_ok` `:20, :24`. | true |
| 20 | :49 dumps the `public` schema, skips `ww_rate` and `ww_counts` | `:47-48`: `--schema=public`, `--exclude-table-data` for both (data only; the empty tables are still created). | true |
| 21 | :59 decrypt with `openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000` | `:55, 57, 59` same cipher and iteration count. | true |
| 22 | (not in the doc) `BACKUP_PASSPHRASE`, `BACKUP_DIR`, `ALLOW_UNENCRYPTED=1` | `backup-cloud.sh:6, 36, 63`. `ALLOW_UNENCRYPTED` writes a plain dump (with a warning). Covered by `test/recoveryfiles.test.js`. | gap, not edited |
| 23 | :58, :69 migrations `0001` to `0012` | `supabase/migrations/` has exactly `0001` to `0012`. | true |
| 24 | :70 `pg_proc` count "is 35" | Still the 2026-11-29 live figure. The migrations define 42 distinct function names (6 files also `drop function`, so the final count is not a simple subtraction). `0010` and `0011` added functions after the live check. `test/recoveryfiles.test.js:57` pins "is 35;" and `supabase/README.md:112` says 35. | **probably stale**, not edited (a test pins it). Needs the live count: owner, see below |
| 25 | :73 `test/supabase-schema.test.js` makes drill step 2 possible; does not prove a restore | Exists. It is a text scan of the migrations (layout, RLS, grants, definer functions, retention), not a restore (`:121-260, :446`). The sentence is accurate; "their test" reads as if it applied the migrations, and it does not (`cloudsave.sql.test.js` applies them to PGlite). | true, slightly generous wording; not edited |

## Edits made to `docs/RECOVERY.md` (plain wording only)

1. :14 the word set is in the repo sealed (`src/seriesvault.js`); only the key is outside it.
2. :20 the list of device copies now has all five (adds what the last restore replaced), says which three have buttons and
   that the catch-up and restore copies have none, and says what the 30 days really do (a later load does not write over the first
   copy until it is used or 30 days old).

No promise to families changed; `docs/PRIVACY.md` and `.github/SECURITY.md` were not touched.

## For the owner (not edited)

- **PRIVACY.md:103** lists "Backup copies of your save, kept so a mistake can be undone". It still fits all five copies. Whether
  it should say how long a copy lasts (most last until used or replaced; none expires at 30 days) is wording to families: your call.
- The in-game note after a Start over (`src/ui/homebaseclick.js:181`, per the 2026-12-10 review) and the *Undo the last cloud
  load* button read as if undo is always there; it is only there while the copy exists and the first-load copy can be replaced
  by a later load after 30 days. Also a promise to families; left alone.
- **Function count (row 24):** re-check live (`select count(*) from pg_proc where pronamespace = 'public'::regnamespace`), then
  change `docs/RECOVERY.md:70`, `supabase/README.md:112` and `test/recoveryfiles.test.js:56-58` together. Not done here: it needs
  a live query, and a test must not be weakened.

## Follow-up jobs

1. **recovery-function-count**: after the owner reads the live count, update the three places above together.
2. **backup-cloud-gpg-note**: say on :43 that gpg wins over openssl when installed; document `BACKUP_DIR` and `BACKUP_PASSPHRASE`.
3. **recovery-unreadable-extras**: one line that the unreadable copy keeps two later ones beside the first.
