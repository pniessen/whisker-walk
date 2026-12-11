# Review: does docs/RECOVERY.md still describe how a lost save or backend would really be recovered?

2026-12-10. Repo-only review (nothing read from or sent to Supabase; no secrets read).

Verdict: the plan still holds, but the migration numbers were stale and the doc said nothing about the copies a device keeps. Four plain edits were made to `docs/RECOVERY.md` (listed at the end).

| # | Doc says (file:line) | Repo says (file:line) | Severity | Fix |
|---|---|---|---|---|
| 1 | Rebuild: "Apply `0001` to `0008`" (docs/RECOVERY.md:54) | Twelve migrations, `0001` to `0012` (supabase/migrations/). `0009` revokes old function grants, `0010` adds co-walk rooms, `0011`/`0012` the report gate and 180-day retention. Skipping `0009`-`0012` gives a backend the current client half-works against | High | Edited: now `0001` to `0012` |
| 2 | Drill step 2: "Apply the eight migrations" (:65) | Same twelve | Medium | Edited |
| 3 | "an empty backend can be rebuilt from `supabase/migrations`" (:31) | True for 0001-0012 in order. `cloudsave.sql.test.js` applies all of them to PGlite but only calls `peek/sync/upsert_save`. `0010` refuses to run unless `realtime.messages` exists (0010:33-34) and creates policies on it, so the new project needs Realtime on first. `supabase/README.md` itself still says "0001..0008" (Open question 2) and "Live state is unverified" (Open question 1) although its 2026-11-29 section says the opposite | Medium | RECOVERY.md edited to mention Realtime. `supabase/README.md` not touched (outside the brief); owner or a later pass should refresh its open questions |
| 4 | Drill check: `pg_proc` count "is 35" (:66) | The migrations define 42 distinct function names; live count was 35 on 2026-11-29, before `0010` (five coop functions) and the report gate. A correct restore would fail this check | Medium | NOT edited: `test/recoveryfiles.test.js` pins the text "is 35;" (doc and README agree with the 2026-11-29 live check) and a test must not be weakened. Owner/HQ: re-check the live count, then change the doc, the README and that test together |
| 5 | "17 public tables" implied by README live check | Migrations create 19 tables (adds `coop_rooms`, `coop_members`) | Low | Not in RECOVERY.md; noted for the README |
| 6 | Nothing about copies on the device (whole doc) | `src/progbackups.js:60-65` keeps five raw copies (unreadable, before-cloud, before-reset, before-restore, before-merge); `src/savebackupring.js` keeps the first unreadable save plus two later ones (`MORE_KEPT = 2`) | Medium | Edited: new "What the device keeps" section |
| 7 | Brief assumed `savekeep.js` and `monthlysave.js` are backups | `src/savekeep.js` only asks the browser for persistent storage; `src/monthlysave.js` is the monthly errand's save key (format 6), not a copy | Info | The new section says so in one line, so nobody mistakes them |
| 8 | :23 "the monthly offline dump below is the second line" | :31 says the owner decided against regular dumps; the script section is optional | Low | Edited to "optional offline dump ... not taken regularly" |
| 9 | Doc names no Settings buttons | The real labels (src/ui/settingssheet.js:15-21, 62-64): *Undo the last cloud load*, *Bring back the save from before Start over*, *Try to restore*; they sit under the Cloud save / My cat sheet. The Start over note (homebaseclick.js:181) promises the Cloud save can bring it back | Low | The new section names these; no stale label in the doc |
| 10 | Format number: doc never names one | `SAVE_FORMAT = 12` (src/saveformat.js:10). A build older than the cloud save pauses pushes and says "update the game", so after a rebuild an old device cannot overwrite newer cloud data | Info | None; worth one line in a later pass |
| 11 | Cat codes (log-in-to-my-cat) | A lost backend loses every cat code and secret; devices keep theirs and `upsert_save` re-creates the row on the next push (0004/0005). The doc does not say a family would need to press Save cat again, nor that a friend's code or a hop pairing in progress is lost | Medium | Not edited (needs a tested walk-through, not a guess). Suggest a later pass |

## Checked, nothing found

- Scripts and paths named exist: `scripts/backup-cloud.sh` (refuses to write inside a git checkout; `--check` connects to nothing), `scripts/series.mjs`, `docs/COLONY-SETUP.md`, `docs/csp.md`, `docs/RELEASING.md`, `ios/README.md`, `.github/workflows/keepalive.yml`, `deploy.yml`, `supabase/README.md`.
- `ww_salt` and `ww_limits` are seeded by `0003` (insert at lines 294 and 300), so the restore advice to skip them matches.
- `saves.rev` is added by `0004`, as line 16 says.
- The anon-key and secret handling advice contains nothing a repo reader should not see; no secret appears in the doc.
- `docs/PRIVACY.md:103` lists "Backup copies of your save, kept so a mistake can be undone". It matches what the device keeps. No change needed, none made.

## What a parent would do on the worst day

- **"I pressed Start over" or "I loaded the wrong cat":** open the Cloud save sheet; the undo button is there while the copy exists (the cloud-load copy is kept until used or 30 days). Works with no backend. Now written down.
- **"The game says my save is unreadable":** the sheet offers *Try to restore*. Same section.
- **"The cloud is gone":** each device still has its own save (offline-first), so children keep playing. The owner rebuilds with migrations 0001-0012 (Realtime on), points the repository secrets at the new project and redeploys. Families then press Save cat to re-create the cloud copy. The doc covers the first part; the last step is eleven above.
- **"The owner cannot get in":** doc's last section (second org member, password manager) still stands.

## Edits to docs/RECOVERY.md

1. Rebuild step 1: `0001` to `0008` became `0001` to `0012`, plus the Realtime note for `0010`.
2. Drill step 2: "eight migrations" became "twelve migrations (`0001` to `0012`)".
3. Line 23: "monthly offline dump" became "optional offline dump".
4. New section "What the device keeps (no Supabase needed)".

Not edited: `docs/PRIVACY.md`, `.github/SECURITY.md`, `supabase/README.md`.
