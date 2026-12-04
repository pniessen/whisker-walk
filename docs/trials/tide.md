# Tide trial: Seaside, "Pickle and the Tide"

**TRIAL ONLY. Not for merging.** The prototype tests whether the story's one idea (rising water, two clues, a follower) works.
No story, art polish or saving.

## Pass criteria (recorded before any result)

From the draft (`docs/story-drafts/seaside.md`, "The trial build"), word for word in meaning:

1. The 9-year-old, after two practice tries, picks the safe way in 4 of the next 5 shuffled forks, and can point to both clues.
2. After a wrong run he can say what went wrong.
3. Posts and foam are still readable on a phone screen shown in black and white.
4. It runs no worse than the Seaside does today.
5. In 20 runs the cat is never stuck and the follower never walks into water, even as water rises around it.
6. A run lasts 60 to 90 seconds, and the extra shapes fit the Seaside's size limit.

If 1 fails after one redesign, drop the story (draft). A failed trial drops the story (review 4).

How each is measured here:

| # | Measure | Who can run it |
|---|---|---|
| 1 | The panel logs the first way Pickle is led onto. 2 practice forks, then 5 scored; pass is 4 right and both clues pointed to. | the child only |
| 2 | After a failed run, ask "what happened?" before saying anything. Pass: he names the weed or the foam. | the child only |
| 3 | Phone-size browser (375 x 812 and 812 x 375), canvas in black and white: both clues visible from where she chooses, without turning the camera. | screenshots here; confirm on a real phone |
| 4 | Draw calls, triangles and frame work with and without the trial, same view. Then Safari on the family's oldest iPad. | browser here; iPad by the owner |
| 5 | Automated: at least 20 seeded runs with a wandering, dashing, paddling cat; every tick the live follower is on dry ground; the cat can always reach beach and rock. | test |
| 6 | Time of a direct run, plus choosing time. Seaside triangles with the extra shapes against `test/fixtures/area-budgets.json` (34,900). | test and browser |

