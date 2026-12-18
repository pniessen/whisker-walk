# Review: does docs/COLONY-SETUP.md list every Supabase SQL file, in the right order?

Checked at `4e63c8ead` (main, 2026-12-17). Read only: no query was run, nothing was read from or written to Supabase.
Compared `docs/COLONY-SETUP.md` with `docs/supabase-*.sql`, `supabase/migrations/0001` to `0012`, `supabase/README.md`,
`docs/supabase-README.md` and `test/supabase-schema.test.js`. Line numbers for `docs/COLONY-SETUP.md` are before this PR.
The PR adds one short pointer note to the doc (above section 1); nothing it promises to families changed.

## Verdict in one line

The page is a correct guide to colony + v7 + v8 + v9 as they stood in November, but it is **incomplete** (nothing about v10 to v17,
no mention of `supabase/migrations/`) and two of its "safe to run again" sentences are **wrong after v10**.

## Files the doc names, and the rest

| File | In doc? | Where |
|---|---|---|
| `docs/supabase-setup.sql` (v7 base) | yes | `COLONY-SETUP.md:18, 87` |
| `docs/supabase-colony.sql` | yes | `:13` |
| `docs/supabase-v8-hardening.sql` | yes | `:78-87` |
| `docs/supabase-v7-secret-fix.sql` | yes, "don't run" | `:87`; `supabase/README.md` agrees (history only) |
| `docs/supabase-v9-delete.sql` | yes | `:89-96` |
| `docs/supabase-v10-limits.sql` (0003) | **no** | rate limits per visitor, replaces six functions; `supabase/README.md` row 0003 |
| `docs/supabase-v11-cat-login.sql` (0004-0006, three steps) | **no** | its header says one step at a time, and `STATE (2026-12-08)` says all three are applied |
| `docs/supabase-v12-crash-reports.sql` (0007) | **no** | `crash_reports` |
| `docs/supabase-v13-perf-reports.sql` (0008) | **no** | `perf_reports` |
| `docs/supabase-v14-revoke-old-functions.sql` (0009) | **no** | revokes PUBLIC/authenticated execute on 18 older functions, including the colony ones (`supabase-v14...sql:21-25`) |
| `docs/supabase-v15-private-rooms.sql` (0010) | **no** | co-walk rooms; needs the colony file's `colony_authed` (`supabase-v15...sql:3-4`; `supabase/README.md` row 0010) |
| `docs/supabase-v16-telemetry.sql` (0011) | **no** | report kinds and rate limits (`supabase-v16...sql:8-25`) |
| `docs/supabase-v17-report-retention.sql` (0012) | **no** | needs 0011 (`supabase-v17...sql:8, 11-15`) |

`grep 'v1[0-7]' docs/COLONY-SETUP.md` finds nothing, as the brief says. The migrations folder holds 12 files, 0001 to 0012;
the test maps 0001-0003 and 0007-0012 to their docs sources (`test/supabase-schema.test.js:141-149`) and checks 0004-0006 against the v11 file (`:157-158`).

## Claim by claim

| Claim (doc line) | Verdict | Evidence |
|---|---|---|
| 3, 13: the owner runs `docs/supabase-colony.sql` once; "about five minutes" | true for a project at that stage | `supabase-colony.sql:1-3` |
| 16: "safe to run the file again ... doesn't touch saves, profiles, friendships" | **stale after v10** | The file is idempotent, but its last section re-creates `delete_player` (`supabase-colony.sql:584`) with the old world-wide limit; v10 replaced it (`supabase-v10-limits.sql:621`). `supabase-v10-limits.sql:129-133` and `supabase/README.md` (Apply order, last paragraph): run v10 again straight after. The sentence about data is still true: a re-run changes no rows. |
| 18: error "Run docs/supabase-setup.sql first" | true | guard `do $$` block, `supabase-colony.sql:19-30` area |
| 20: "run the security fix in section 7 as well" | **stale** | Fine as far as it goes, but after it the order continues v9, v10, v11 (three steps), v12 to v17. Not stated. |
| 24: six tables | true | `supabase-colony.sql:30,38,46,54,69,79` (`create table`); also `supabase/README.md` row 0002 |
| 25-27: nine functions plus helper `colony_authed` | true, incomplete | Nine RPCs and `colony_authed` are at `supabase-colony.sql:121-566`. The file also creates `delete_player` (`:584`), an eleventh function, not named in the check list. Harmless: the check says "nine new functions" for the `colony_` ones. |
| 74: before the file runs, the game works and the tab says sharing is off | not checked here | Game behaviour, outside this review (no code read). |
| 78-80: v8 "includes everything v7-secret-fix did" | true | `supabase/README.md` "Superseded files" |
| 83: v8 "safe to run again" | **stale after v10** | `supabase-v10-limits.sql:129-133`: re-running v8 puts back its world-wide versions; run v10 after. |
| 85: STEP B waits until every device has the newest build | not decided here | Whether STEP B has been run is not recorded in any file I read (`supabase-v8-hardening.sql:370-390` is still a comment block; `supabase/README.md` lists it as "by hand once every device has the new client"). Owner to confirm. |
| 87: "For a brand-new project, `docs/supabase-setup.sql` already has the hardened functions, run that then colony" | **incomplete** | A new project continues with v10, then everything in `supabase/README.md`. Only `supabase-v10-limits.sql:132-133` says "setup, colony, then this file". The doc stops there. |
| 87: "Don't re-run supabase-setup.sql on the live project before Step B" | true, but narrower than now | `supabase-v10-limits.sql:129` says do not re-run it at all after v10 without running v10 again. |
| 93: v9 "safe to run again" | **stale after v10** | Same reason as v8 (`supabase-v10-limits.sql:129-133`). |
| 93: v9 needs v8, stops with "Run docs/supabase-v8-hardening.sql first" | not re-verified | Header at `supabase-v9-delete.sql:6-8` agrees on the order. |
| 96: "A brand-new project doesn't need [v9]" | true | `supabase-v9-delete.sql:9-12` |
| 96: "To undo it, run the rollback lines at the end of the file" | **risk** | After v10 the rollback would also put back weaker functions; v10 is not mentioned. |
| 29-112 (two-device test, unpair, device move) | outside scope | Behaviour of the game and tables, not file order. The `delete from colony_members` and `update colony_trades` statements use tables that still exist (`supabase-colony.sql:38, 79`). |

## Order the doc should point to

The doc has no order for anything after v9. The source of truth is `supabase/README.md` "Apply order" (0001 to 0012, with the
v11 file in three steps and its own gating note) and "Order for the live database, as it happened". The doc's own order
(setup, colony, v8, v9) matches the live history in that README up to v9. `supabase/README.md` itself ends that history at
"v14 (0009) -> v16 (0010)", which mixes file versions and migration numbers; see follow-up 2.

## Checked, nothing found

- Every file name in the doc exists.
- No key, password or secret URL in the doc; the doc names none.
- `docs/supabase-README.md` (7 lines) correctly points to `supabase/README.md` and `supabase/migrations/`.
- Wording with privacy or legal weight: the doc has none that needs the owner (section 8 describes the delete button; left as is).

## Follow-up jobs (not done here)

1. **colony-setup-rewrite**: fold the doc into a short "which file next" table that mirrors `supabase/README.md`, and drop the repeated "safe to run again" sentences in favour of one rule (after v10, run v10 again).
2. **supabase-readme-live-order**: the live-order line in `supabase/README.md` ("v14 (0009) -> v16 (0010)") reads as if v15 (0010) were v16 and omits v16/v17 (0011, 0012); the table above it has them. Fix the text.
3. **owner question**: has v8 STEP B been run on the live project? The docs never say.

## Correction made in this PR (`docs/COLONY-SETUP.md` only)

One note above section 1: the page covers colony and v7 to v9 only, `supabase/README.md` and `supabase/migrations/` give the full
order, and re-running colony, v8 or v9 after v10 needs v10 run again. No other line changed.
