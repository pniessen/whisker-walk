# Review: PR #855, Crystal place size fix and the re-landed cue-mark change (2026-12-10)

Reviewed `crystal-headroom` at `e7586188c` against its merge base `3ec6d150c`, and again merged with `origin/main` at `3336af872`.

**Verdict: nothing found that should stop the merge.** The size saving is real, nothing arrives later than before, and #735 behaves. Two nits below; neither is something a player sees.

## Measured

| Tree | Crystal, all stages (gzip kB, ceiling 122) | Crystal A (ceiling 65) | Start-up kB (ceiling 720) |
|---|---|---|---|
| Merge base (main after the #847 revert, without #735) | 122.0 (0.0 spare) | 52.2 | 623.8 |
| PR #855 (with #735) | **119.8** (2.2 spare, still marked TIGHT) | 51.6 | 623.8 |
| Today's main without this PR (`3336af872`) | 122.0 (0.0 spare) | not read | 624.1 |
| PR #855 merged with today's main | **119.8** | 51.6 | 624.1 (the difference is main's own) |

No ceiling and no `test/fixtures/startup-kb.json` change: the PR touches nothing under `scripts/` or `test/fixtures/`.

## The four questions

**1. Is it a real trim, or shaved bytes?** Real, but by removing duplicates, not by moving code to a later stage.
- `nowWords` moved from `src/reefpages.js` to `src/world/guidegeo.js`. `reefpages` is its own chunk (the Reef and the journal load it), not part of start-up as its old comment said, so the Crystal and Moon guides were pulling the Reef's journal pages down for one function. Moon fell too (135.3 to 134.2 for all stages).
- The boat's and the cart's seat, leap, camera and walk hooks are one module, `crystalride.js`.
- `shade()` and `glowDisc()` have one copy in `crystalparts.js`.

**2. Is anything now loaded too late? No.** `src/world/areas.js:75` waits for `crystal.js` and all four stages (`crystalstages.js:15`) before the place is built. `crystalride`, `guidegeo` and `crystalparts` are static imports of those chunks, so they arrive with them; a ride cannot start before its module. If one fails to load, the whole Crystal load fails and can be retried (`loading = null`), as with any stage chunk before. `crystalride-*.js` is in the build's `precache.json`, so offline play has it. The cue chunks' own fallbacks are unchanged: with no `cuetakes.js`, `takeMarks()` gives null and the old glints stay.

**3. Does the re-landed #735 behave? Yes.** The seven files are byte-identical to the original #735 merge (`c52af48b5`).
- `twinkle()` and `move()` copy x, y, z into the sprite at once (`src/cuemarks.js:54-56`); `cuetakes.js` keeps no point. The reused points in `crystallife.js`, `reefmarlo.js` and `marketcues.js` are safe, one per mark.
- `snowvillecue.js`: the story engine keeps `goal` (still a new object each step) and `caller` (now one shared object that is Tilly's position, which is what it should read). It reads the line closure's `key` and `icon` only while that step is open.
- `lighthousecats.js`: the reused `pose` is copied into the cat's position and rotation in the same frame; nothing stores it.

**4. Why the other files are there, and was a test loosened?**

| File | Why |
|---|---|
| `reefpages.js`, `guidegeo.js` | `nowWords` moves from one to the other |
| `crystalguide.js`, `reefguide.js`, `moonguide.js`, `greenhouseguide.js` | import `nowWords` from its new home |
| `moonwords.js` | a comment naming that home |
| `crystalride.js` (new), `crystalcartlive.js`, `crystalriverlive.js` | the shared ride |
| `crystalparts.js`, `crystaldeepparts.js`, `crystalgrottoparts.js` | the shared `shade()` and `glowDisc()` |
| `crystallife.js`, `reefmarlo.js`, `marketcues.js`, `lighthousecats.js`, `lighthousecues.js`, `snowvillecue.js`, `test/cuefinds.test.js` | #735 coming back, unchanged |

No test was loosened. `test/cuefinds.test.js` only gains 22 lines (one new test); no line is removed.

## Findings

| # | Where file:line | What is wrong | What a player sees | Severity | Status |
|---|---|---|---|---|---|
| 1 | `test/cuefinds.test.js:48` | The new test is named "keep a point each", but a Twinkle copies the point as soon as it is set, so the test would also pass if the glove and bell shared one point. It checks that the marks follow their things, not what its name says. (Read from the code, not mutation-tested.) | Nothing | Nit | Open |
| 2 | `src/world/lighthousecats.js:130` | The dynamic import of `lighthousecues.js` has no `.catch`, unlike Snowville's (`snowville.js:102`). Older than this PR. | Nothing: the kitten errand runs without its cues. An unhandled rejection if the chunk fails to load | Nit (pre-existing) | Open |

## Checked, nothing found

- Ceilings and `startup-kb.json` not raised; start-up not grown.
- Boat and cart against their old code: seat position (boat 0.3 m back, cart 0), seat height, boarding and hop-off spots, rest spots for a saved walk, dwell times, ride ids, journal ids, prompt lines, dispose order, `spottable` on the cart.
- Walk hooks: the boat's `update`, `late`, `jump`, `pawKind`, `canBoard`, `groundSpot` answer as before; the cart still hands on to the boat's. That relies on the boat installing first, which `crystal.js:154` still does (`river.update` before `cart.update`), as before.
- `glowDisc()`: the two old copies had different defaults (grotto 5 rings, 20 segments; deep 4, 18), so "identical" in the PR text is not quite right. Every grotto and deep caller passes both, so nothing looks different.
- `shade()`: the two old copies did the same thing.
- `nowWords`: same body; every importer in `src/` updated; Reef story +0.2 kB, still well under 65.
- Merge with today's main: no conflict.

## Not done

The rides were not played in a browser and no pictures were taken (no look change expected).

## Suggested fix jobs

- `cuefinds-point-test | test/cuefinds.test.js | the new test fails if marketcues.js gives both marks one shared point and a Twinkle keeps a reference to it, or its name says only what it checks ("follow their things")`
- `lighthouse-cue-soft-fail | src/world/lighthousecats.js, a lighthouse cue test | a rejected import of lighthousecues.js is caught and noted, and the errand still runs`
