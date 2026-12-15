# Review: does docs/save-format.md still match the code at format 12?

Read-only review, 2026-12-10, on `origin/main` (e5fdf60df). Nothing was run against Supabase. Checked: `docs/save-format.md`, `src/saveformat.js`, `src/progsanitize.js`, `src/catmerge.js`, `test/fixtures/save-keys.json`, `test/saveformat.test.js`, and the open PRs #584, #774, #778, #783, #853.

**Short answer:** the doc matches the code at format 12. There are no wrong claims about keys, the two numbers, the format gate or `changedAt`. There are a few small doc gaps. The real risk is the next bump: three open PRs carry the old numbers 11 and 13 and will each need a doc line.

## Findings

| # | Doc says (file:line) | Code says (file:line) | Severity | Already pinned by a test? |
|---|---|---|---|---|
| 1 | Unknown keys are "names of letters and digits (no `__proto__`)" (`docs/save-format.md:28`) | `KEY_RE = /^[A-Za-z][A-Za-z0-9]{0,31}$/`: must start with a letter, at most 32 characters (`src/saveformat.js:39`). `RETIRED_KEYS` (`clanJoining`) is never carried (`:38`), and the doc did not say so. | Low (doc wording). **Corrected in this PR.** | Partly: `test/saveformat.test.js:78` ("a bad name is dropped"). |
| 2 | Format 11 entry: "reserved for the den style packs (open PR #584), not on `main` yet" (`docs/save-format.md:61`) | `save-keys.json` has an `"11"` entry equal to format 10's. #584 (`SAVE_FORMAT = 11`) and #774 (table says `SAVE_FORMAT (11)`, `SAVE_FORMAT = 11`) are still on the old number. #853 raises to 13 on top of 12. | Medium: three PRs disagree about 11, 12 and 13, so the next bump is likely to collide. | No (nothing compares the log with the fixture). |
| 3 | Step 2 shows `"2": [ ...all keys... ]` in `test/fixtures/save-keys.json` (`docs/save-format.md:14`) | The entries sit under a `formats` object, with a sibling `_about`. Lists are sorted, so a new key lands in alphabetical position, not at the end. | Low | Partly: `test/saveformat.test.js:26` reads `fixture.formats`. |
| 4 | Rule: a new entry is "the previous one byte-for-byte plus the new keys" (`CLAUDE.md`) | True as a set on every step: formats 3 to 6 each add exactly one key (`garden`, `catRoles`, `denWishes`, `monthly`); 2 and 7 to 12 add none. As text it is not a prefix, because the lists are sorted. The test only checks each entry contains all keys of the one before (`test/saveformat.test.js:26`). It does not check that nothing extra was added, nor compare the log with the fixture. | Low | Partly (superset only). |
| 5 | `SAVE_VERSION (4)` is the only other number (`docs/save-format.md:9`) | `SAVE_VERSION_LIMIT = 4` is a second copy in `src/saveformat.js:11`. The format gate (`saveIsNewer`, `:19`) uses it. The doc does not mention it. | Low | Yes: `test/saveformat.test.js:23`. |
| 6 | "a cloud save with no `format` counts as 0" (`docs/save-format.md:37`); `cleanFormat` is not described | `cleanFormat` keeps whole numbers 0 to 1000, else 0 (`src/saveformat.js:25`); a claimed 1e9 is treated as none (`src/progsanitize.js:564`). | Low (undocumented bound) | Yes: `test/saveformat.test.js` ("a save carries it", the `1e9` case). |
| 7 | Entries 11 and 12 say "#584 holds 11: merge #584 first / renumber to 13" (`docs/save-format.md:61-62`) | #584 and #774 have not renumbered; #853 wants 13. | Medium (same cause as #2): the doc names an order that two open PRs are not following. | No |

## Checked, nothing found

- **Last log entry vs `SAVE_FORMAT`:** entry 12 (`docs/save-format.md:62`) and `SAVE_FORMAT = 12` (`src/saveformat.js:10`) agree, and so does the table at `:10`. The fixture's formats run 1 to 12 with no gaps, and the test pins `SAVE_FORMAT` to the newest.
- **Keys each entry says it added:** `garden` (3), `catRoles` (4), `denWishes` (5) and `monthly` (6) are each in the sanitizer (`src/progsanitize.js`) and appear in the fixture exactly at those formats. Entries 2 and 7 to 12 say "no new key" and the fixture shows none. `look.moreScars` (2) exists in `src/customcats.js`.
- **Files and names the log cites:** `src/gardenseeds.js`, `denwishes.js`, `monthlysave.js`, `denrecord.js`, `monthly.js`, `tunnelpairs.js` exist. `SAVE_HOLIDAYS`, `HOLIDAY_WEAR_HELD`, `HOLIDAYS_MAX = 256` (`src/foundwear/holidaywear.js:118`) and `STORY_PLACE_IDS` with `snowville` (`src/placestory/save.js:22`) exist.
- **Fixture rule on the last four entries (9 to 12):** each is format 8's list exactly; 11 and 12 equal 10, as the log says.
- **"Two numbers" table:** `SAVE_VERSION` 4 in `src/progression.js`, `SAVE_FORMAT` 12. A build writes `max(own, said)` (`src/progsanitize.js:564`). A higher `format` or `version` counts as newer (`src/saveformat.js:19`).
- **`changedAt` field list:** the doc's list matches `choiceSig` in `src/saveformat.js` field for field (equipped, area, petName, `den.placed`, mapMode, edition, wordSet, clanPick, clan, visitPrizePending, `moon.stamp`, each cat's role `on` and `quest`).
- **`changedAt` sanitizer:** a whole number from 1 Jan 2024 (`CHANGED_AT_MIN = 1704067200000`) to five minutes ahead, else 0, as the doc says.
- **`changedAt` merge:** both sides need one, a tie goes to this device (`cloudNewer` is a strict `>`, `src/catmerge.js:486`), and the merged value is the larger (`:241`).
- **Unknown-key limits:** 16 keys, 4 kB each, 16 kB in all (`src/saveformat.js:40-42`). "On a clash the later side's value stands" is pinned by `test/saveformat.test.js:104`.
- **Local newer-save guard (`keepMain`) and `syncHeld`:** both exist in `src/progression.js`. Their exact behaviour was not re-tested here.

## Open PRs that need a doc line, so the next bump does not forget it

| PR | What it does to the save format | Doc lines it needs |
|---|---|---|
| #584 Den style packs | Sets `SAVE_FORMAT = 11` and adds a `"11"` fixture entry. Main already has 11 (reserved) and 12. | Renumber to 13 and fill in entry 11's wording. Entry 12 already says "#584 must renumber to 13". |
| #774 Den packs: hide unbuilt | Also sets 11 and rewrites the table cell `SAVE_FORMAT (11)`. | Same renumber. Its table edit will conflict with main's `(12)`. |
| #853 World generator `--promote` | Raises to 13 ("one reserved-ids save step", 12 to 13). | A log entry 13. Which of #584 and #853 gets 13 must be settled first. |
| #778 Save fingerprint (`idSets`, `scripts/saveids.mjs`) | Adds `node scripts/saveids.mjs --write` as a step after the fixture entry; it edits the doc itself. | Fine as it is. After it lands, every bump also records an `idSets` entry. |
| #783 Save corpus | Adds one made-up save per `SAVE_FORMAT` under `test/fixtures/saves/corpus/`; it edits the doc. | Doc should say each bump adds a corpus file. |
| #851 Holiday calendar step | No save-format change found in its diff. | None. |

Review PRs #940, #909 and #944 reason about save steps but change no format.

## Suggested follow-up jobs

- **save-format-ladder-renumber:** settle the order of #584, #774 and #853 (11, 12 and 13 are all claimed), renumber the losers, and update log entries 11 to 13.
- **save-format-log-vs-fixture-test:** a test that every log entry in the doc names a format present in `save-keys.json` and that the last one equals `SAVE_FORMAT` (would catch findings 2 and 7).
- **save-keys-exact-add-test:** tighten the superset check so a new entry may add only keys named in the log entry for that format (finding 4).
- **save-format-doc-shape:** fix step 2's example to the `formats` object and note the lists are sorted (finding 3); mention `SAVE_VERSION_LIMIT` and the 0 to 1000 `cleanFormat` bound (findings 5 and 6).

## Change made in this PR

One doc sentence was corrected, because `KEY_RE` makes it unambiguous (finding 1): unknown keys start with a letter and are at most 32 characters, and the retired `clanJoining` is never carried. No code was changed.
