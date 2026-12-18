# Does `docs/new-world.md` still match the generator and its guard test? (2026-12-17)

Read against `scripts/newworld.mjs`, `scripts/newworld-promote.mjs`, `test/newworld.test.js`, `test/newworld.smoke.test.js`, `test/worldmanifest.test.js`, `src/reservedplaces.js` and `docs/save-format.md`. Follows `2026-12-10-new-world-doc.md`. No code, test or baseline changed.

**How it was checked:** reading, and comparing the option lists (`VALUE_OPTIONS`, `FLAG_OPTIONS`, `argProblem`) with every flag the document names. Nothing was generated or promoted.

| What the document says | Verdict | What settles it |
|---|---|---|
| Generator flags `--id --name --desc --root --dry`, `--write-golden` | matches | `VALUE_OPTIONS`, `FLAG_OPTIONS` in `newworld.mjs` |
| Generator edits list (areas, devworlds, STAGED_AREAS, manifest, editions, KNOWN_GAPS, coop table, holidayspots) and five created files | matches | `generate()` |
| "...the id in the hand lists of `worldwalk.thumbs`, `holidaylightsdecor`, `gorgelife` tests" | **stale**, removed: the generator edits none (those tests read `features/worlds.json`); the doc's own later paragraph and the script header already say so | `generate()`; header of `newworld.mjs`; `newworld-promote.mjs:102` |
| Refusals (taken id, `?switch`, quote in name); wild-region rule | matches | `generate()`; `newworld-promote.mjs:44-45`; `test/newworld.test.js` |
| `--promote` flags `--region --map --gate --icon --land --dry` | matches; `--root DIR` missing, **added** (it is in the script's usage line) | `USAGE` |
| Promote refuses an id not reserved; "save formats 13 and 14" | **stale**, now 13, 14 and 17 | `src/reservedplaces.js:6-8`; `docs/save-format.md` format 17 |
| Reserved-id list | **stale**: lacked `redrock` and `granite` (format 17), added; the other 20 equal the file | `src/reservedplaces.js` |
| Hand tables the test checks | matches: every table in `TABLES` of `test/worldmanifest.test.js` is listed, and the story, words and `STAGED_AREAS` rows are checked by that file's name, story and budget tests | `test/worldmanifest.test.js` |
| `test/newworld.test.js` golden files, `--promote testmeadow --write-golden` | matches | the test's header; `newworld.mjs` `--write-golden` branches |
| `test/newworld.smoke.test.js` description | matches (generate in memory, nia check, manifest contract and area tests) | the test's three `it`s |
| `manifest-from-today.mjs` (print, `--write`) | matches | script header, line 80 |

Not changed: the iOS and tour sections, and the "does not check" list, which this review did not re-audit beyond the 2026-12-10 pass.
