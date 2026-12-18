# Review: does docs/save-format.md still match the code at format 17?

Read-only review, 2026-12-17, on `origin/main` (65f2102bb). Follow-up to `docs/reviews/2026-12-10-save-format-doc.md` (format 12) and `docs/reviews/2026-12-10-save-guard.md`. Nothing was run against Supabase; no code, test, fixture or baseline was changed.

**Short answer:** the code claims in the doc were right. The doc was stale in its numbers and in talk of open PRs that have since landed. Six prose lines were fixed.

## Findings

| # | Doc said | Code says | Severity | Fixed? |
|---|---|---|---|---|
| 1 | Table: `SAVE_FORMAT` (15) | `SAVE_FORMAT = 17` (`src/saveformat.js:10`) | Medium (the headline number was two behind) | Yes |
| 2 | Entry 16: "stops it writing over a format-15 cloud save"; no date | Den packs were renumbered 15 to 16 on 2026-12-15 (f4b687394); the gate compares to the build's own number, so it is format 16 | Medium | Yes (wording and date) |
| 3 | Entry 11: "reserved for the den packs (open PR #584), not on `main` yet" | No build wrote 11; the packs took 16. `save-keys.json` "11" equals 10's; `corpus/format-11.json` exists | Low | Yes |
| 4 | Entries 12, 13 and 14: "#584 must renumber", "now take 16" | #584 landed as 16 | Low | Yes (past tense) |
| 5 | Entry 15: "The fingerprint test (#778) re-records after this" | No `scripts/saveids.mjs` or fingerprint test is in the tree | Low | Yes (sentence removed) |
| 6 | Entry 17 lists `placeStories`, `unlocked.areas`, `jobs.last` only | `KNOWN_AREA_IDS` (which includes `RESERVED_PLACE_IDS`) also gates `race.area`, `gifts[].area` and `HOLIDAY_AREAS` (`src/progcatalogue.js:492-495`, `src/progfields.js:118,268`, `src/proggifts.js:87`), as entry 14 already said | Low | Yes |

## Checked, nothing found

- **Log has every number 1 to 17, no gaps.** Entry 15 is present. `save-keys.json` has formats 1 to 17; the corpus has `format-01` to `format-17`.
- **Keys per entry vs the fixture:** only 3 (`garden`), 4 (`catRoles`), 5 (`denWishes`) and 6 (`monthly`) add a top-level key; 2 and 7 to 17 add none, as the log says (computed from the fixture).
- **Entry 14's ids:** the seventeen ids (`lake` ... `windisle`) are in `RESERVED_PLACE_IDS` exactly as named, after 13's `hollow`, `bonebrook`, `lakefen`. **Entry 17's** `redrock` and `granite` are there too (22 ids in all). `walks.<id>` starts at 0 for each (`src/progsanitize.js:142`); `placeStories` takes them through `STORY_PLACE_IDS` (`src/placestory/save.js:24`); `unlocked.areas` filters on `KNOWN_AREA_IDS` (`src/progsanitize.js:488`); `jobs.last` uses them (`src/jobs/jobsave.js:9`). They are dark: `isDarkPlace` is for ids with no catalog row.
- **Format gate:** a fresh save writes `format: SAVE_FORMAT` (`src/progsanitize.js:120`); a load writes `max(SAVE_FORMAT, cleanFormat(parsed.format))` (`:564`). `cleanFormat` keeps whole numbers 0 to 1000, else 0. `saveIsNewer` is true for a higher `format` or a `version` above `SAVE_VERSION_LIMIT` (4). All as "What the number does" says.
- **Unknown-key rules** (letter first, at most 32 characters, 16 keys, 4 kB each, 16 kB in all, `clanJoining` never carried) match `src/saveformat.js:34-52`.
- **`changedAt` field list** matches `choiceSig` (`src/saveformat.js:64`); the sanitizer range matches `cleanChangedAt`.
- Not re-run: the local `keepMain` and `syncHeld` behaviour (`src/progression.js`); the 2026-12-10 save-guard review covers it and nothing there changed.

## Uncertain

- Entry 16's date (2026-12-15) is the renumber commit, not the day the packs' work began (2026-12-09); the owner's in-principle approval date in the entry is kept as written.

## Change made in this PR

Prose only, in `docs/save-format.md`. The format number, code and tests are untouched.
