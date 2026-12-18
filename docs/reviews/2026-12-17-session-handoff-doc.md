# Review: `docs/SESSION-HANDOFF.md`, second pass

Checked on 2026-12-17 against `origin/main` at `65f2102bb`. Every path, script and constant the file names was tested with `ls` or `grep`;
nothing was run. Nothing was read from or written to Supabase. Follows `docs/reviews/2026-12-11-sessionhandoff-doc.md`
(the first pass; no file of 2026-12-10 exists under that name).

## Result

Every path in the "big pieces" table exists, every npm script and gate the file or CLAUDE.md's gate table names is in `package.json`,
and the place list agrees with `features/editions.json` (24 web-on places, Venice on for everyone). Six statements were stale or missing; fixed in `docs/SESSION-HANDOFF.md`.

| Pointer | Result |
|---|---|
| "What the game is" lists no places and does not say Venice, cut scenes or quiet hints exist | **Fixed**: points at `features/editions.json`; names `src/scenes/` (`?scenes=1`, off by default, `scenesflag.js`) and the quiet-hints spec. |
| Run/test/build table has no gates and no save-format number | **Fixed**: one row lists the gates from CLAUDE.md; `SAVE_FORMAT` is 17 (`src/saveformat.js`). `SAVE_VERSION` stays 4 (`src/progcatalogue.js`). |
| `test.dir` bullet (follow-up 2 of 12-11) | **Fixed**: `vite.config.js` uses `test.include`; also names `.worktrees/`. |
| `src/world/` row listed eleven areas (follow-up 1 of 12-11) | **Fixed**: points at `areas.js`, `editions.json`, `docs/new-world.md`. |
| No row for scenes, jobs, errands, cues, hints | **Added** (`src/scenes/`, `src/jobs/`, `src/errands/`, `src/cues.js`, `src/hints.js` all exist). |
| "newest migration is `0012`" | Right today; reworded to say "the last file in `supabase/migrations/`" so it does not go stale. |

Checked and right: `MAIN_GZIP_CEILING_KB = 720`, `AREA_GZIP_CEILING_KB = 110` (`scripts/buildjson.mjs`), eight deploy shards, `?cues=0`, `JOBS_DEFAULT_ON`,
`docs/*.sql` v10 to v17 against migrations `0001`-`0012`, every `src/` path, `test/` file and `docs/` file named.

## Not changed (follow-up)

- Follow-up 3 of 12-11 (no numbers: the 720 and 110 ceilings, "about 667 kB" start-up, "13 ranked changes") is left; the recorded start-up is now 619.69 kB (`test/fixtures/startup-kb.json`), so "about 667 kB" is stale. Replace those with a pointer to `scripts/buildjson.mjs`.
- `docs/save-format.md` says `SAVE_FORMAT` is 15 and `SAVE_VERSION` lives in `src/progression.js`; the code says 17 and `src/progcatalogue.js` (re-exported). A separate job.

No code, test, baseline or look changed.
