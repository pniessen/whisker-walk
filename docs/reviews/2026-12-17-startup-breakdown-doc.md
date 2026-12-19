# Review: does docs/startup-breakdown.md's "Today" line and module tables match the current build?

Measured at `79624605d` (main, 2026-12-17). Read-only on code: nothing in `src/`, the ceiling or `test/fixtures/startup-kb.json` changed.

## What was measured

`npx vite build --sourcemap --outDir /tmp/sb1217`, then a throwaway script (kept in `/tmp`, not in the repo) decoded the
entry chunk's `mappings`, summed bytes per source file and shared the chunk's gzip size in proportion (the method in the
doc's "How it was measured"). The entry chunk gzips to **619.37 kB** by that script; `npm run build` then `npm run headroom`
report start-up **619.3 kB** of the 720 kB ceiling (100.7 kB free). The record is 619.16 (slack 0.5), so it holds. The chunk
has 493 attributed modules (`(unmapped)` glue is 2.9 kB). Vite's own printed gzip for the same chunk (624.13 kB) uses a
different compressor setting and is not the gate's figure.

## New top 15 (gzip kB, estimate, good to about 0.1 kB)

| # | kB | Module |
|---|---:|---|
| 1 | 92.7 | three/build/three.core.js |
| 2 | 71.2 | three/build/three.module.js |
| 3 | 11.6 | src/clanphrases.js |
| 4 | 9.7 | src/cat/hats.js |
| 5 | 7.5 | src/cat/foundneck.js |
| 6 | 5.7 | src/game/walk.js |
| 7 | 5.3 | src/cat/animator.js |
| 8 | 5.2 | src/propsets.js |
| 9 | 5.1 | src/cat/model.js |
| 10 | 5.0 | src/ui/dressingroom.js |
| 11 | 4.3 | src/cat/tufts.js |
| 12 | 4.3 | src/colony.js |
| 13 | 4.1 | src/cat/face.js |
| 14 | 4.1 | src/cat/hen.js |
| 15 | 4.0 | src/cat/limbs.js |
three.js is 163.9 kB of the 619 (26%), up from 24% in 2026-12-06 because the repo's own code shrank around it.

## Which diets still hold

| Doc section | Verdict | Evidence |
|---|---|---|
| Moved to `sheetkit` (journal, redeem, mappan) | current | none of `journal.js`, `redeem.js`, `mappan.js` is in the chunk |
| Diet 3 (world kit) | current | `world/builder.js`, `plants.js`, `rocks.js`, `interiors.js`, `warehouselook.js` absent |
| Diet 4 (walkscenery, walksocial) | current | neither module in start-up |
| Diet 5 (walkrival, fight camera, tree fade) | current | `fightcam.js`, `treefade.js` absent |
| Diet 6 (walkcore, session field notes) | current | `walkcore.js` absent; `game/session.js` is 0.9 kB. The three left on purpose are still there: `walksession.js` 0.7, `walkareas.js` 0.5, `walkbuild.js` 0.3 |
| "Next candidates": `walk.js` still a static import of `main.js` | current | `game/walk.js` is #6 at 5.7 kB |
| "Next candidates": hats, foundneck, backitems (about 25 kB) | current, largest prize | now 9.7 + 7.5 + 3.8 = 21.0 kB, #4, #5, #18 |
| Old table row figures (e.g. homebase 19.4, progression 15.9, builder 23.4) | snapshot, long gone | homebase 1.4, progression 0.6 now; the table is a 2026-12-06 snapshot |

## Biggest modules now (beyond three.js)

1. `src/clanphrases.js` 11.6 kB (was 11.0): the word table, grew a little and is now the biggest of the repo's own modules.
2. The accessory trio (`hats`, `foundneck`, `backitems`) 21.0 kB together: still the largest single prize, needs an "accessories arrived, rebuild" seam.
3. Walk leftovers still in start-up and not listed in the doc: `game/interactprompts.js` 3.6, `game/interacthandle.js` 3.5, `game/avatar.js` 3.6, `world/areas.js` 3.4, `boot/walkframe.js` 3.0, `ui/hud.js` 3.0. A candidate for a diet 7 (about 20 kB), subject to the place ceilings noted under Diet 6.
4. `cat/posestates.js` 3.9 and `propsets.js` 5.2 (the doc listed propsets as "first walk").

Nothing here is a bug; the 619 kB is under the ceiling with 100.7 kB to spare.

## Follow-up jobs

1. **startup-diet-7-walk-leftovers**: look at moving `interactprompts`, `interacthandle`, `avatar`, `propsets` behind a walk chunk.
2. **clanphrases-split**: check whether the word table (11.6 kB) can be split by what the launch screen needs.
