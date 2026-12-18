# Review: is the grown River's worst spot still the west bank by the reedbed? (2026-12-17)

Measured at `a599a0d31` (`origin/main`) the way `test/riversouth.test.js` does (`:30`, `:472-499`): `test/helpers/growbudget.js`
(`measureStreams`, `worstSpot`, `ALL_LAYERS`, 5 m grid), the River built with `?grow` on, merged and caster-swept. The numbers came
from a throw-away test file that wrote them to `/tmp`; it was deleted and nothing is committed except this page and one line in
`docs/river-worst-spot.md`. No art, range, ceiling or test was changed. `test/riversouth.test.js` passes (28 tests) on the same tree.

## Verdict

**The worst spot did not move, and no number moved: x -35, z 0, 212 meshes, 148 casters, 69,825 triangles**, identical to
2026-12-11 (`docs/reviews/2026-12-11-river-worst-spot-doc.md`). The margin under the 70,000 ceiling is still **175 triangles**. The
"Now" table of `docs/river-worst-spot.md` is therefore still right; only its "re-measured" line now names this date. The layer is
still `{ id: 'trees', show: 55, hide: 65 }` (`src/world/strips.js:39`).

## Old versus new

| | 2026-11-27 | 2026-12-11 | 2026-12-17 |
|---|---|---|---|
| worst spot | x -35, z 0 | x -35, z 0 | x -35, z 0 |
| meshes / casters | 212 / 148 | 212 / 148 | 212 / 148 |
| triangles | 69,598 | 69,825 | 69,825 |
| headroom to 70,000 | 402 | 175 | 175 |
| fixed meshes / casters / triangles | 70 / 17 / 29,021 | 70 / 17 / 28,797 | 70 / 17 / 28,797 |
| always drawn (run meshes) triangles | 468 | 874 | 874 |
| stand-ins at the spot | 4,027 | 4,087 | 4,087 |
| next-worst points | | (-40,0) 69,754; (-35,-5) 69,597; (-40,-5) 69,521 | the same three, same figures |

Ceiling (222 meshes, 155 casters, 70,000 triangles) unchanged. The per-stream rows (core trees, west trees and so on) were not
re-split this time: with fixed, always-drawn, stand-in and total all equal to 2026-12-11, they cannot have changed.

## The proposal table, re-run

| hide fine / small / trees | meshes | casters | triangles | draws | worst spot |
|---|---|---|---|---|---|
| 20 / 38 / 65 (now) | 212 | 148 | 69,825 | 360 | -35, 0 |
| 20 / 38 / 55 | 201 | 137 | 69,071 | 338 | -35, 0 |
| 20 / 38 / 50 | 193 | 129 | 68,677 | 322 | -35, 0 |
| 20 / 34 / 45 | 178 | 114 | 67,413 | 292 | -40, 0 |
| 20 / 30 / 45 | 174 | 114 | 66,494 | 288 | -40, 0 |
| 20 / 38 / 45 | 178 | 114 | 67,642 | 292 | -40, 0 |
| 20 / 38 / 40 | 167 | 103 | 66,749 | 270 | -35, 0 |
| 16 / 30 / 40 | 160 | 100 | 64,097 | 260 | -40, 0 |

Every row equals the 2026-12-11 re-run. (Show ranges are 4 m inside the fine and small hides and 10 m inside the trees hide,
as before.)

## Is "trees hide 65 to 45" still the right first step?

Yes. The cost is still the trees (131 of the 142 streamed meshes, all casters), and the trees-only change is the cheapest lever:
hide 45 with small left at 38 takes the worst spot to 178 meshes / 114 casters / 67,642 triangles (about -19% draws, 2,183
triangles of headroom instead of 175), without touching the fine or small layers. It is also the one step that is a pure range
change, so it needs no new code. Merging each tree tile's groups into one caster mesh stays the second step. Nothing has changed
that would favour a different first step.

It is **not applied here**: pop-in at the tree line needs a look from the owner's iPad (fog or the far stand-ins should cover
the gap, but nothing in a test can see it). Until then the River has 175 triangles of room, so the next addition near the west
bank will trip `test/riversouth.test.js`; that is the cue to do the iPad look.

## Not checked

"Draws = meshes + casters" is the doc's rule of thumb, not a GPU count. Nothing was run in a browser; no pictures.
