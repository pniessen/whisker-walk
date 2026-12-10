# Review: PR #819, "Split builder.js, part 1: the horizon band and its edge" (2026-12-10)

**Verdict: it is a pure move. Nothing found that changes behaviour or the look.** The five findings below are all nits:
comments and one doc that did not follow the code. None of them blocks the merge.

Reviewed: head `5b0a0674d` of `filesize-builder-1`, against its base `8fc67aba`. `main` (`3336af872`) has not changed
`builder.js`, `softnormals.js`, `water.js`, `hashmath.js` or `src/types/builder.d.ts` since that base, and the PR merges into it cleanly.
Report only: no `src/` change here.

## Findings

| # | Where file:line (on the PR branch) | What is wrong | What a player sees | Severity | Status |
|---|---|---|---|---|---|
| 1 | `src/world/horizonmath.js:25` | The moved comment says "`patchT()` below owns the shaping", but `patchT` stayed in `builder.js`. | Nothing | nit | open |
| 2 | `src/world/builder.js:1294-1295` | The edited comment reads "`macroField()` (horizonmath.js) / below, sums 3 broad plane waves": "below" is no longer true. | Nothing | nit | open |
| 3 | `src/world/horizonband.js:51-52` | "spelled out in the ORGANIC CANOPY block" now points at another file without naming it (`builder.js:1096`). | Nothing | nit | open |
| 4 | `src/world/docks.js:143`, `neighborhood.js:93`, `seaside.js:481`, `src/render/dusk.js:281` | These send a reader to `builder.js` for `horizonBand`'s block or for `'horizonEdge'`. The names still resolve (re-export), but the text is now in `horizonband.js` / `horizonedge.js`. Similar shorter mentions elsewhere are still correct as names. | Nothing | nit | open |
| 5 | `docs/file-splitting.md` section 8, seam 2 | Not marked as done. The plan names `builderedges.js` and a `buildercore.js` step first; the PR instead made `horizon*.js` with `horizonmath.js` as the shared leaf. | Nothing | nit | open |

## Checked, nothing found

**1. Declarations, token by token.** Parsed `builder.js` and `softnormals.js` at `8fc67aba`, and `builder.js`, `softnormals.js` and the
five `horizon*.js` at `origin/pr819`, with `espree`. For every top-level declaration, compared the token lists (comments and the
`export` keyword ignored) with its one counterpart by name.
- 243 declared names, each with exactly one definition after the move; none new, none lost, none duplicated.
- 242 token-identical, with the same `const` / `let` / function kind. The one difference is `softenFoliageNormals`:
  `centre = null` became `centre = (null)`, the parentheses of a JSDoc cast.
- So no changed constant, argument order or default.

**2. No stale copies or rebound names.** With `eslint-scope`, took every free name in every one of those declarations and followed it
through imports and re-exports to where it is defined, before and after. 600 name bindings, all resolve to the same definition.
No moved function assigns to a module-level binding. Shared module objects (`tintScratch`, the materials and colours) are defined once.

**3. `builder.js`'s public names.** 147 exports before, the same 147 after. The three `builderHooks.x = ...` statements are still there.

**4. Order within files and at import.** Declarations keep their old relative order (only `clamp01` moved up, into `horizonmath.js`).
Module evaluation order did change (`water.js`, `softnormals.js` and `hashmath.js` now evaluate at different points, and the new
files run before `builder.js`). It does not matter here: the moved top-level code only makes `THREE.Color` values, a mapped array
and the frozen `EDGE_STYLES`, none of which draws a random number or adds to anything.

**5. Built worlds, byte for byte.** Built from both source trees, with `Math.random` replaced by `mulberry32(0x9e3779b9)` before each
case and the canvas stubbed (`test/helpers/canvas.js`):
- all 26 world modules that export `build`, with `setGrow(false)` and `setGrow(true)`;
- `horizonBand` and `edgeSpots` for all six edge styles, ring and rectangle;
- `horizonBand` as hills, skyline with side tints, rooftops, and a wet band with `shoreLip`, `headland`, `keepLow` and `nearColor`.

Recorded for each: the number and sequence of `Math.random` draws, the returned area object, and for every scene object in traversal
order its type, name, uuid, matrix, flags, `userData`, every geometry attribute's and index's bytes, material fields and instance
buffers. **All 68 cases are identical** (more than 9,000 objects, 42 cases with a band). Uuids come from `Math.random`, so equal uuids
also show that objects were made in the same order.

**6. Test pins.** `grep` of `test/` for `world/builder`: every hit is an `import` (or a comment, or the module stub list in
`frameorder.test.js`). No test reads `builder.js` as text, so none now passes vacuously. Scans over whole directories pick the new
files up by themselves. `docs/pin-tests.md` still lists `world/builder.js` beside a few tests, but they no longer read it.

**7. The repository's rules**, run on the PR's head:
- `filesize`: passes; `builder.js` 4942 -> 3166. New files 60, 286, 290, 698 and 482 lines, all under 800. The baseline entry is
  still 4942 on purpose: the merge queue lowers it.
- `cycles`: passes, 7 groups and 22 files, no new member. No new file imports `builder.js`.
- `fnlength`, `lint`, `typecheck` (0), `typecheck:nia` (17255 of 17255), `anycheck` (599, baseline 602): pass.
- Build and headroom pass: start-up 623.8 kB, world kit 59.2 of 65 kB.
- One-line annotations: the annotations in the new files are one-line. `src/types/builder.d.ts` only adds
  `HorizonBandOptions` and makes `Edge.gaps` / `Edge.props` read-only: types only.
- CI on `5b0a0674d`: `static`, `test (1)` to `(4)`, `build` and CodeQL green.

## What could not be checked

- **No pictures.** The scene data is identical, so there is no reason to expect a different picture, but nothing was rendered.
  Canvas textures are stubbed, so their pixels are not compared (the moved code paints none).
- **The built bundle was not played.** The comparison runs the source modules in Node; the production build was only built and sized.
- The private family submodule was not read.

## Suggested fix jobs

| name | files | done when |
|---|---|---|
| horizonmath-patcht-comment | `src/world/horizonmath.js` | The comment on `macroField`'s return names `patchT()` in `builder.js`. |
| builder-macrofield-comment | `src/world/builder.js` | The macro variation comment no longer says `macroField()` is "below"; line count does not grow. |
| horizonband-canopy-pointer | `src/world/horizonband.js` | The DETERMINISM note says the ORGANIC CANOPY block is in `builder.js`. |
| horizon-comment-pointers | `src/world/docks.js`, `neighborhood.js`, `seaside.js`, `src/render/dusk.js` | Each names `horizonband.js` or `horizonedge.js`; line-neutral, `filesize` passes. |
| file-splitting-builder-done | `docs/file-splitting.md` | Section 8 says seam 2 is done, and names the five files and `horizonmath.js` as the leaf. |

The first four are comment-only and fit in one small PR.
