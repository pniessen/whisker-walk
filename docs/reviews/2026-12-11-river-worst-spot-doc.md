# Review: is the grown River's worst spot still the west bank by the reedbed? (2026-12-11)

Measured at `23ea914f2` (`origin/main`) with the same helper and set-up as `docs/river-worst-spot.md` (2026-11-27):
`test/helpers/growbudget.js` (`measureStreams`, `worstSpot`, 5 m grid), the River built with `?grow` on, merged and caster-swept
as `test/riversouth.test.js` does. The numbers came from a throw-away test file that printed them; it was deleted and nothing is
committed except this page and the doc's updated "Now" table. No art, range, ceiling or test was changed. `test/riversouth.test.js`
passes (28 tests) on the same tree.

## Verdict

**The worst spot did not move: x -35, z 0, the west bank by the reedbed.** Meshes (212) and casters (148) are identical to
2026-11-27. Triangles rose by 227 (69,598 to 69,825), so the margin under the 70,000 ceiling is now **175**, down from 402. The
"Now" table was true in its shape (spot, mesh and caster counts, the per-stream rows) but off in three numbers, now corrected:
total triangles, the fixed triangles and the always-drawn figure. The proposal table's rows were re-run and have all drifted by a
few hundred triangles with the same meshes and casters, and the first rows by one spot (see below). The recommendation stands.

## Old versus new

| | 2026-11-27 | 2026-12-11 | change |
|---|---|---|---|
| worst spot | x -35, z 0 | x -35, z 0 | none |
| meshes | 212 | 212 | 0 |
| casters | 148 | 148 | 0 |
| triangles | 69,598 | 69,825 | +227 |
| est. draws (meshes + casters) | 360 | 360 | 0 |
| headroom to 70,000 triangles | 402 | 175 | -227 |
| fixed (not streamed): meshes / casters / triangles | 70 / 17 / 29,021 | 70 / 17 / 28,797 | -224 triangles |
| always drawn (run meshes) triangles | 468 | 874 | +406 |
| stand-ins at the spot (derived) | 4,027 | 4,087 | +60 |
| core trees (31 tiles): meshes / casters / triangles | 99 / 99 / 10,612 | 99 / 99 / 10,612 | none |
| west trees (8 tiles) | 32 / 32 / 3,540 | 32 / 32 / 3,540 | none |
| west small (8 tiles) | 8 / 0 / 6,294 | 8 / 0 / 6,294 | none |
| core small, merged runs (39 tiles) triangles | 2,476 | 2,461 | -15 |
| core-fine, merged runs (39 tiles) triangles | 13,160 | 13,160 | none |
| next-worst grid points | not listed | (-40, 0) 69,754; (-35, -5) 69,597; (-40, -5) 69,521 | |
| from the spawn (east) | not listed | 139 / 79 / 46,436 (test limit 63,778 / 170 meshes) | |

The ceiling (222 meshes, 155 casters, 70,000 triangles) is unchanged in `test/riversouth.test.js`.

## Why it moved the way it did

- Every streamed row is the same to the triangle except core small (-15). The trees, the draw cost, are untouched: the water
  ramp split (#1387), the bridge paws (#1159) and the water draw fixes did not change what the River streams at its busiest
  place. Their cost sits in the fixed part or elsewhere on the map.
- The fixed ground is 224 triangles lighter and the always-drawn run meshes 406 heavier (468 to 874). That is a shift between
  "fixed" and "merged runs drawn whenever any run is in range", plus the River's bank clumps (reeds and lily rafts with one
  far stand-in each, `70e69fd1e`, `40c042eeb`) and the stand-ins (+60). The net is +227. I did not split it further, as the brief
  asks for measurement only.
- Four of the seven proposal rows moved their worst spot from (-35, 0) to (-40, 0); the figures are within a few hundred triangles.

## The proposal table, re-run

Same layers as the doc (hide fine / small / trees; show 4 m, 4 m and 10 m inside each hide, as the grid is run).

| hide fine / small / trees | meshes | casters | triangles (was) | draws | worst spot |
|---|---|---|---|---|---|
| 20 / 38 / 65 (now) | 212 | 148 | 69,825 (69,598) | 360 | -35, 0 |
| 20 / 38 / 55 | 201 | 137 | 69,071 (68,844) | 338 | -35, 0 |
| 20 / 38 / 50 | 193 | 129 | 68,677 (68,450) | 322 | -35, 0 |
| 20 / 34 / 45 | 178 | 114 | 67,413 (67,166) | 292 | -40, 0 |
| 20 / 30 / 45 | 174 | 114 | 66,494 (66,282) | 288 | -40, 0 |
| 20 / 38 / 40 | 167 | 103 | 66,749 (66,522) | 270 | -35, 0 |
| 16 / 30 / 40 | 160 | 100 | 64,097 (63,885) | 260 | -40, 0 |

Meshes, casters and draws are exactly as in the doc; every triangle figure is about 210-230 higher.

## Follow-ups (not done here)

1. The headroom is 175 triangles. The next River addition near the west bank will trip `test/riversouth.test.js` (and the same
   spot in the west-strip test). Either the trees' hide range comes in (the doc's proposal, which needs an iPad look at the tree
   line) or the ceiling gets raised with a reason; neither is for a measurement job.
2. Say what makes the always-drawn figure 874, if someone wants the extra 406 back.

## Not checked

The estimate "draws = meshes + casters" is the doc's own rule of thumb, not a GPU count. Nothing was run in a browser.
