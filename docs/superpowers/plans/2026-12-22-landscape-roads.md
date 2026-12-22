# Landscape map, slice 4: signposts and unlocks (roads)

Spec: `docs/superpowers/specs/2026-12-21-landscape-map-design.md` section 6. Everything is behind `?landscape=1` (`landscapeOn()`), off by default.
Owns: `src/areaoffer.js`, `src/gateways.js`, `src/gatecross.js`, and the readers of `areaOffer`.

## Part A: unlocks (`src/areaoffer.js`)

- Switch off: `areaOffer` returns exactly today's `{ requires, price }`.
- Switch on, free world with a rule: a world also opens after the same number of walks in any neighbour that
  `openFrom(id, shown)` returns (road or boat, never a secret place). `shown` = the world is in `catalog.areas`
  (so an unbuilt or switched-off world is never offered).
- Backward compatible: `requires` stays one `{area, walks}`. It is the option she has met, else a hint naming the
  neighbour she can already walk in (home, or one she has walked), else today's. `options` lists all ways, today's first.
- "Stays on for good": owned stays owned and today's rule still counts, so no save field.
- Paid worlds, the town's places, secret places and tour stops get no new way in.

Tests: `test/landscape.unlock.test.js` (switch off equals today; each rule above).

## Part B: signposts (`src/gateways.js`, new `src/landscapegates.js`)

- `landscapegates.js` holds data rows (same shape as a gateway end) for road and boat pairs of `ROADS`, plus a pure
  merge `landscapeTable(base)`. No THREE import, so start-up does not grow.
- Each row stands on the side of its world where the neighbour lies on the map, 2.5 to 3.5 m inside the bounds,
  beside a path, clear of props, water, story spots and the arrival view, and reachable from the spawn.
- Where a present gate already sits on a ROADS pair, it is kept as it is.
- `liveEndsFor` merges the table only under the switch, and offers only worlds in the catalog and switched on.
- A world with no verified row is left out, not guessed. The PR lists which.

Tests: `test/landscape.gates.test.js`, table driven over every row: side, edge distance, colliders, water, story
spots, arrival, flood reach. Plus: switch off, `GATEWAY_ENDS` and `liveEndsFor` are unchanged.

## Part C: readers and roster

- `gatecross.js` shut line, `worldmap.js` `far`, `territories.js`, `progshop.js`, `bordercross.js` work with the
  unchanged single `requires`.
- Every world file in `features/worlds` is a place, a tour stop or a secret place (a test; one-line fix in
  `src/mapregions.js` if a row is missing).

## Gates

typecheck, typecheck:nia, anycheck, filesize, cycles, fnlength, lint, test:quick, build, headroom, then the full
suite once. Score files are not re-recorded in this PR.

## Risks to report

Playing together checks the host's signposts, so mismatched switch settings refuse at a new road. `options` next to
the single `requires`. Worlds without a verified signpost.
