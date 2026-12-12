# Review: start-up diet 6 (#848) with the Crystal headroom (#855), 2026-12-10

Read as a pair: #848 at `304804759` (`startup-diet-6`) and #855 at `e7586188c` (`crystal-headroom`), both open, both
green on their own latest commit, against `main` at `4d7c12ca4`. Line numbers are in those branches. The question: is
anything that moved to a lazy stage used before it has loaded, and what happens offline or when a chunk fetch fails?

**No defect found in loading, failure handling or offline play. Neither PR has to change for them to be safe to land.**

## Findings

Severity: **low** is rare or a cost with no visible effect; **nit** changes nothing for anyone.

| # | PR | Where | What | Smallest fix | Severity |
|---|---|---|---|---|---|
| 1 | #848 | `test/fixtures/startup-kb.json:2` | The PR records 608.65 kB with 0.5 slack, but merged with today's `main` the build is 608.9 kB: 0.25 kB is left before the headroom gate fails. A little start-up growth on `main` before it lands turns it red. | Leave the file as on `main` (625.93) and let the merge queue re-record it, lower-only, when it lands. | low |
| 2 | #848 | `test/walkcombatlazy.test.js:72` | The "not part of start-up" list leaves out `src/render/shadowfit.js`, which this PR also moved into `walkcore.js`. A new static import of it would only be caught by the size gate, and only if large enough. | Add it to `DIET6`. | nit |
| 3 | #848 | PR title | "17 kB" is against the old record. The measured saving is 15.2 kB (624.1 to 608.9). | None needed in code. | nit |

Proposed fix job names (not done here): `startup-diet-6-record-and-list` (findings 1 and 2).

## What was checked

**(a) New dynamic import, failure path and loading state.** #848 adds one: `import('../game/walkcore.js')` in
`walkExtras()` (`src/world/areas.js:36`). #855 adds none (`crystalride.js` is imported statically by the two ride chunks).

- It is part of every place's pack, so it goes through the area loader (`src/game/areaload.js`): a failed or 15 s late
  load is caught, and the failure is forgotten so the next ask tries again.
- At a start, `startWalkWhenReady` (`src/game/walk.js`) keeps home up, says "Getting ready…" after 150 ms, and on failure
  says so; online, the next Explore reloads the page, because the browser remembers a failed import. Offline it says the
  place needs the internet. A walk-on through a gate keeps her on the pause card with the same line. A prefetch that
  fails is tried again when the browser is back online.
- The retry in `src/game/avatar.js` `loadSwim` (the #748 swim backoff) is for a chunk fetched in the middle of a walk.
  Nothing in `walkcore.js` is fetched then, so it does not need one.
- **Used before loaded?** No. `startWalk` throws if the pack is not there, and binds the walkcore functions right after
  that check, before any of them is called. `freeWalk` and `takeBirthdayPhoto` are now made at the first walk's start
  instead of at boot; every caller (`endWalk`, `walkOn`, the birthday photo) needs a session, which only `startWalk`
  makes. Nothing else in `src/` imports the moved functions.
- All pack loaders in `areas.js` carry `life.walk`, including Pines, Farm, Fair and Market, which build it themselves.

**(b) Offline.** The precache list is `precache.json`, made from the whole bundle (`scripts/precache.mjs`, written by
`vite.config.js`) and cached by `public/sw.js`. In the merged build it lists 367 of the 368 files in `dist/assets/`,
including `walkcore`, `crystalride` and `guidegeo`. The one left out is the soak test hook, as before.

**(c) Recorded start-up figure.** Down, 625.93 to 608.65 kB. The 720 kB ceiling holds with 111 kB to spare. See finding 1.

**(d) `walkcombatlazy.test.js`.** Half behaviour: it loads the real Woods and den packs and checks the functions are
there. The other half reads sources to follow static imports from `main.js`; that is a static guard of the kind
`docs/pin-tests.md` says to keep. The wiring itself (start, teardown) is driven by the existing walk-lifecycle tests.
It does not test a failed `walkcore` fetch; that path is the area loader's, shared by all the walk chunks.

**(e) Budget lines.** #855 changes nothing under `scripts/`, so there is no conflict with #848 in `buildjson.mjs`. Both
merge onto `main` without conflicts.

**Crystal Cave.** `main` is at 122.0 of 122 kB (nothing spare). #848 alone leaves it at 122.0 and passes; with #855 it is
119.8. Either order works.

**#855's moved code.** The boat's old walk hooks and the shared ones in `crystalride.js` with `chain: false` answer the
same for `late`, `jump`, `pawKind`, `canBoard` and `groundSpot`.

## How it was checked

Scratch worktrees (removed afterwards): `npm run build` and `npm run headroom` on `main`, on `main` + #848, and on
`main` + #848 + #855. On the last of these, 81 related test files (walk, loader, size, start-up, Crystal, cue marks;
1,349 tests) pass with longer timeouts; at the default 30 s some heavy ones timed out on a busy machine. The ride, the offline cases and a slow connection were read in the code, not played in a browser.

| gzipped kB | `main` | + #848 | + #848 + #855 |
|---|---|---|---|
| start-up (ceiling 720) | 624.1 | 608.9 | 608.9 |
| Crystal Cave, all stages (ceiling 122) | 122.0 | 122.0 | 119.8 |
