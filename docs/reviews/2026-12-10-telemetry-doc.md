# Review: does docs/telemetry.md still match what the game really sends?

2026-12-10. Read from the files only: nothing was queried or changed on Supabase. Line numbers are as on `main` before
this pull request. Features landed since the doc was last touched (the cat rounds, skateboard, play-fight, loading
screens, new worlds behind switches, holiday walks) add **no new report, column, `detail` key or step kind**; they reach
reports only as content ids in the existing `place:`, `walk` and crumb paths.

## Findings

| # | Doc says (file:line) | Code says (file:line) | Severity | Fix |
|---|---|---|---|---|
| 1 | Never a cat's name or anything typed (docs/telemetry.md:12-14; docs/PRIVACY.md:142; PRIVACY.md:104 for the local crash log) | A crash `message` is the thrown error's text, cleaned by patterns (src/crashlog.js `sanitizeMessage`). A save that fails to parse is noted with the parser's error (src/progbackups.js:170), and Chrome's error quotes about ten characters of the save each side. Tried with made-up names: with the damage right after the name, the 2-letter name "Bo" came through; "Bella" and "Fluffy" did not | Medium (needs a damaged save and a very short name, but it breaks a promise) | **Owner / privacy.** Code fix, not made here: for a `SyntaxError`, send only the error's name and position, never its snippet |
| 2 | "Rows carry content ids ... and numbers only" (:14) | Crash rows also carry `message`, free text cleaned only by pattern: unquoted words and numbers under 6 digits stay (src/crashlog.js `sanitizeMessage`). PRIVACY.md:104 says every quoted word, link, code and number is taken out | Low | **Owner:** word the bullet and PRIVACY.md:104 to match, or tighten the cleaning. Not edited (privacy wording) |
| 3 | "Off: nothing is sent" (:9; PRIVACY.md:134) | While off and before the report code has loaded, up to 60 events still wait in memory and are sent if the switch is turned on later in the same run (src/boot/devicelogs.js:68-79). A walk kept when the page was hidden (src/telemetry.js, `hidden()`) is sent at a later start even if the switch was turned off in between and on again | Low | Code fix, not made here: drop the held events and the stored walk while off. **Owner** to know about PRIVACY.md:134 |
| 4 | "the report code does not load" (:9) | `src/crashlog.js` (and `src/logsend.js` with it) always loads, to keep the on-device log (src/boot/devicelogs.js, `startDeviceLogs`). It sends nothing while off | Low | Doc corrected |
| 5 | One row per new failure; Q3 sums `failures` by build and product (:45, Q3) | `id` hashes kind, message, file, line only (src/crashlog.js:62) and is the table's primary key (docs/supabase-v12-crash-reports.sql:28). The same failure from another device, build or product (same file name) is refused, so Q3 counts first reports, not failures | Medium (misleads Engineering) | Doc note added. A real fix needs a schema or id change (owner) |
| 6 | crash `build`: "letters and digits only" (:54) | Hyphens, dots, `/` and `:` are allowed; spaces, `·` and `+` are dropped, giving `abc12342026-12-06` (src/crashlog.js:52, :94), unlike `perf_reports`' `abc1234.2026-12-06`. The two tables cannot be joined on `build`, and a dirty build loses its `+` | Low | Doc corrected. Code could use `reportBuild` |
| 7 | `btn:` counts "a walk button or its key or pad equivalent" (:133) | Only touch and pad presses are counted (src/game/interactions.js:132); keyboard keys go another way (src/game/walkkeys.js). Pad or touch presses that answer a fight challenge, zoom or open the den are not counted either. `btn:pause` also counts automatic releases (src/boot/lifecycle.js:55, :61) | Low (R&D reads low on desktop) | Doc corrected. Code fix if keyboard use matters |
| 8 | `detail` at most 40 keys, 1 kB (:78) | The web build stops at 560 characters (src/telemetry.js:29), so a long `warn` or `use` row loses its smallest counts | Low | Doc corrected |
| 9 | `prev: none` also means "the switch was off" (:87) | The stored record is not cleared while off, so the next session reads an older one (src/telemetry.js, `begin()`) | Low | Doc corrected |
| 10 | Every started job ends as one `job` row (:145) | A job open when the page is closed sends no `job` row (src/jobs/live.js:412 runs on disposal), and rows past the 40-step limit are dropped | Low | Doc corrected |
| 11 | No retention is mentioned; schema list stops at 0011 (:16, :155) | Rows older than 180 days are deleted by the report gate (supabase/migrations/0012_report_retention_v17.sql) | Low | Doc corrected. Whether 0012 is applied live was not checked |
| 12 | "The server enforces" a `build` pattern for the Swift app (:361) | The table checks length only for `build`, `place` and `tier` (docs/supabase-v13-perf-reports.sql) | Low | Doc corrected |
| 13 | docs/reports.md:46 "Nothing removes these rows" and "PRIVACY.md currently says online data is not removed automatically" | Migration 0012 removes them; PRIVACY.md now says 180 days | Low | Stale, outside this job's edit scope: fix in a docs pass |
| 14 | PRIVACY.md:139 lists what "How well it runs" sends | The `session` row also sends processor count, pixel ratio, window size, whether there is a touch screen and a device class, on every product (src/telemetry.js, `begin()`; docs/telemetry.md lists them) | Low | **Owner:** privacy wording, not edited |

## Edits made to docs/telemetry.md

1. Switch bullet: says which files do not load when off, and that `crashlog.js` always does (#4).
2. Schema list: adds `0012_report_retention_v17.sql` (#11).
3. `crash_reports`: adds that `id` is the primary key, so a repeat is refused (#5).
4. Crash `build` row: the real form (#6).
5. `detail` row: the web build's 560-character cap (#8).
6. `prev`: what `none` means (#9).
7. `btn:<name>`: touch and pad only; automatic pauses (#7).
8. `job` row: the two exceptions (#10).
9. Limits: the 180-day clean-up (#11).
10. Swift rules: `build` is checked for length only (#12).

No code changed, and no wording in PRIVACY.md or the "Never collected" bullet.

## Checked, nothing found

- Every column `reportRow` and `toPerfRow` build is in the doc; the doc names no `perf_reports` column the code or SQL lacks.
- `session` and `walk` `detail` keys match the code key for key.
- `step`: the six kinds, the fields (`STEP_FIELDS`), job help rungs 0-3, first-walk steps and trial outcomes match; the pick card's help questions still send nothing.
- `warn` keys (`note:<kind>`, `save-retry`, `sound-missing`, `sound-failed`, `picture-failed`) and `use` prefixes match; every caller passes a literal or a game id.
- Game-side limits (5 crash; 80 rows: 1 / 24 / 40 / 8 / 8; 1 summary a day, 10 rung) and server limits match the code and SQL.
- Sending: one POST, those headers, `keepalive`, no credentials, batch of 20, no retry, nothing offline or without keys.
- Product tags match `productOf`.
- The `docs/supabase-v12`, `v13` and `v16` files match migrations 0007, 0008 and 0011 apart from comments.
- No new feature sends text a player typed.

## Can any report carry a child's name, age, cat name or free text?

No report has a field for a name, an age or typed text, the game's speed and play rows are built from fixed columns and
game ids, and no new feature changes that. Nothing about age is sent. The one free-text field is a crash row's `message`
(with `crumbs` and `file`, which are built from game and script names): it is cleaned on the device by patterns, not by
understanding, so it cannot be promised free of a name. The one path found is finding 1: a damaged save read by Chrome
can leave a very short cat name in the parser's error text. Separately, the `detail` check on the server refuses spaces
and capitals but would accept a single lower-case word, and anyone holding the public key can add rows of their own, so
the protection against names rests on the game's code, not on the table.
