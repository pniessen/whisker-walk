# Review: do the counts and categories in `docs/pin-tests.md` still match the pin tests? (2026-12-17)

Checked against `main` at `674965124`. Docs only: no test, code or baseline changed.

**In short:** the file counts in the Counts block were stale and are fixed. The A/B/C split cannot be re-measured (no script) and is now
labelled as the table's own tally. The "left as text pins" examples all still exist.

## Counts, re-measured the way the doc says

Scan of `test/*.test.js` (top level, 1,308 files) for `readSource(`, `readHome(`, `readFileSync(`.

| Figure | Doc said | Now |
|---|---|---|
| files in test/ | 1075 | 1,308 |
| read source/doc text at all | 312 | 387 |
| use `readSource` (or `readHome`) | 60 | 186 (179 call `readSource(` itself) |
| use raw `readFileSync` | 282 | 256 |
| use only raw `readFileSync` | 254 | 201 |
| A / B / C / other | 62 / 92 / 146 / 12 | table rows today: 62 / 77 / 146 / 12 (297 rows) |

- The old B figure of 92 is not what the table holds (77); 312 was never the row count. The category column is a per-file heuristic
  from a script that is no longer in `scripts/`, so it was not regenerated. The table has 26 rows for files that no longer exist
  (cavelife, `housebeauty11-18`, housewingwords, `treehousebeauty11-21`, treehousecats, treehousecritters, tvclutter, tvclutter2,
  walk.safety) and about 150 reading tests with no row. Cleanup is the `pin-doc-rewrite` job in the 2026-12-10 review; still open.
- Counting through `test/**` subfolders adds only 2 files (389 read text), so the top-level figure stands.

## Examples under "Left as text pins on purpose"

All named files exist: awayfights, borderfight, clancast, clancats, fightmoves, markcontest, intruders, buildsize, fight, crystal.contract,
crystaldecor, adaptquality, dusk, cowalkstreams, foundwiring, haptics, farmjobs, groundsystems, diagnostics.sites, clanfight,
greenhouse.contract. Spot checks: `fight.test.js:214` "fight.js imports nothing"; `clanfight.test.js:1471,1488` the `// LOST:` and `// WON:`
slices; `intruders.test.js:651` the `stage` test; `greenhouse.contract.test.js:126-127` both `canHome` pins. Right, no change.
The behaviour tests named under "Converted" also all still exist.

## Multi-line annotations

217 of 2,185 `src/` files hold a multi-line tagged JSDoc block. `readSource` strips only one-line annotations, so these blocks come
back untouched and a pin on text inside one is stable. At most 121 text-reading tests name such a file (a path match, an upper bound);
none is failing. The doc now says so in one line.

## Changes made

`docs/pin-tests.md` Counts block only (one commit). Not changed: the per-file table and the rest of the doc.

## How it was checked

A throwaway Node script (outside the repo) counted the files and the multi-line blocks; table rows were tallied with awk. No suite
run is needed for a docs-only change, only the age-scan test was run (docs only: no code, so the other gates cannot change).
