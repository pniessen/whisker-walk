# Review: does `docs/SESSION-HANDOFF.md` still point at things that exist?

Checked on 2026-12-11 against `origin/main` at `d8a7ef8b3`. Every path, script, command, constant and flag the file names
was tested with `ls` or `grep`; nothing it names was run. Nothing was read from or written to Supabase. `docs/ROADMAP.md` is
left to its own review. Line numbers are those of the file before this PR's corrections.

## Result

All the files it names exist. Five statements were out of date; this PR corrects them in `docs/SESSION-HANDOFF.md`.

| Pointer (line) | Result |
|---|---|
| Deploy "tests on four machines, each running a quarter with `--shard`" (33-35) | **Wrong**: `deploy.yml` runs `shard: [1..8]`, `--shard=N/8`. Fixed to eight. |
| `AREA_GZIP_CEILING_KB = 100` (94) | **Wrong**: `scripts/buildjson.mjs:54` says 110 (raised 2026-11-28 for the Fairground). Fixed. |
| "ceiling 100 kB" in Adding an area, step 5 (123) | **Wrong**, same cause. Fixed to 110. |
| `docs/*.sql` list stops at v9 (78) | **Incomplete**: `docs/` also holds v10 to v17, and `supabase/migrations/` goes to `0012`. Pointed at the range. |
| "Every one of the 22 places has jobs" (131) | **Stale count** (`AREA_LOADERS` now has 32 keys; the file's own header says it keeps no counts). Count removed. |
| `MAIN_GZIP_CEILING_KB = 720` (93) | Exists and right (`buildjson.mjs:38`). |
| `.claude/launch.json` ports 5174, 5175, `--strictPort` (27) | Exists and right. |
| `npm test`, `test:quick`, `build:ios`, `ios:refresh`, `ios:schedule` (28-31) | Exist in `package.json`; `test/heavy.js` exists. |
| `keepalive.yml` twice a week, `profiles_by_ids` with an empty list (37-42) | Right (`cron '17 9 * * 1,4'`, body `{"p_ids": []}`). |
| `ios/refresh-lib.mjs`, `ios/README.md`, `supabase/README.md`, `docs/COLONY-SETUP.md`, `docs/GLOSSARY.md`, `docs/RECOVERY.md`, `docs/PRIVACY.md`, `docs/VISUAL-PASS.md`, `docs/review-followups-status.md`, `docs/family/`, `docs/superpowers/` (specs, plans, handoffs), `CREDITS.md`, `LICENSE`, `README.md` | Exist. |
| `src/main.js`, `src/progression.js`, `src/cloud.js`, `src/net.js`, `src/rng.js`, `src/ui/homebase.js`, `src/ui/hometabs.js`, `src/cat/`, `src/render/`, `src/world/`, and `src/game/` files `walk.js`, `netevents.js`, `clanfight.js`, `borderfight.js`, `areaload.js` | Exist. |
| `startWalkWhenReady` (`walk.js`), `AREA_LOADERS`, `AREA_ENTRY_MODULES`, `GRASS_HOOKS` (`src/world/areas.js`) | Exist. |
| `public/sw.js`, `KEEP_BUILDS` (3), `dist/precache.json` (written by `scripts/precache.mjs`), `src/roofsflag.js` | Exist and right. |
| `src/jobs/jobflag.js` `JOBS_DEFAULT_ON` (true), `src/cues.js` `cuesOn`, `src/jobs/notice.js`, `src/jobgate.js`, `src/jobs/places/`, `src/jobs/jobset.js`, `src/jobs/quiet.js`, `src/errands/`, `areaLife.jobQuiet` | Exist and right. |
| `test/frameorder.test.js`, `test/areas.test.js`, `test/lazybuild.test.js`, `test/jobskey.test.js`, `test/redeem.test.js`, `docs/jobs-blindtest.md`, `docs/PLAYTEST-SCRIPT.md` | Exist. |
| `vite.config.js` `test.dir` (54) | Moved: it is now `dir: '.'` with `include: ['test/**/*.test.js', 'src/family/private/test/**/*.test.js']` (lines 174-175). Same effect for worktrees; wording is loose (follow-up 2). |

CLAUDE.md's "Maps:" line (14-16) lists `docs/SESSION-HANDOFF.md`, `typing-plan`, `strictness-plan`, `csp`, `security-audit`,
`htmlsink-check`, `RECOVERY`, `save-format`, `RELEASING`, `security-settings`, `pin-tests` and `new-world`: all exist, and
none contradicts the handoff file.

## Checked, nothing found

- Every `.md`, `.mjs`, `.js`, `.json`, `.sh`, `.sql` and `.yml` path in the file resolves.
- The migration numbering claim (each `docs/*.sql` byte-equal to a numbered migration) was not re-run; the guard test is
  `test/supabase-schema.test.js`, which exists.
- "Live site" URL and base path were not fetched.

## Suggested follow-up jobs

1. **handoff-world-list-1211**: the "Where the big pieces live" row for `src/world/` lists eleven areas (to "pines and island,
   gorge"); the registry has 32. Rewrite the row to point at `src/world/areas.js` and `docs/new-world.md` instead of listing.
2. **handoff-test-dir-1211**: the "How work is done here" bullet says Vitest collects only from `test/` via `test.dir`, but
   `vite.config.js:174-175` reads `dir: '.'` plus an `include` of `test/**` and the private family tests. Reword the bullet to
   name `include`. Not changed here.
3. **handoff-no-numbers-1211**: the file's header promises no counts, yet it still carries ceilings (720, 110), "about 667 kB"
   start-up and "13 ranked changes". Point at `scripts/buildjson.mjs` and `test/fixtures/startup-kb.json` instead.

No test, game code, baseline or look changed by this review.
